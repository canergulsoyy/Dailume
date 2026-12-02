import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LevelBadge } from '../../components/LevelBadge';
import { useTheme } from '../../components/theme';
import { Chip, EmptyState, ErrorState, IconName, LoadingState, Text } from '../../components/ui';
import { useFocusData } from '../../features/app/useFocusData';
import { CefrLevel, Dialog, LEVEL_LABEL } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';

const ITEM = 96;

/** Diyalog listesi (PLAN 5.5): seviye ve kategoriye göre filtre; sahne ikonu, süre, seviye. */
export default function DialogsScreen() {
  const t = useTheme();
  const router = useRouter();
  const [level, setLevel] = useState<CefrLevel | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const { data, error, loading, reload } = useFocusData((s) => {
    const dialogs = s.content.getDialogs();
    const categories = s.content.getCategories();
    return {
      dialogs,
      categories: categories.filter((c) => dialogs.some((d) => d.categoryId === c.id)),
      icons: Object.fromEntries(categories.map((c) => [c.id, c.icon])) as Record<string, string>,
      completed: new Set(s.user.getCompletedDialogIds()),
    };
  });

  const filtered = useMemo(
    () => (data?.dialogs ?? []).filter((d) => (!level || d.level === level) && (!category || d.categoryId === category)),
    [data, level, category],
  );
  const levels = useMemo(() => [...new Set((data?.dialogs ?? []).map((d) => d.level))], [data]);
  const open = useCallback((id: string) => router.push({ pathname: '/dialog/[id]', params: { id } }), [router]);
  const renderItem = useCallback(
    ({ item }: { item: Dialog }) => <DialogRow dialog={item} icon={data?.icons[item.categoryId] ?? 'chatbubbles-outline'} done={!!data?.completed.has(item.id)} onPress={open} />,
    [data, open],
  );

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState onRetry={reload} />;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <FlatList
        data={filtered}
        keyExtractor={(d) => d.id}
        renderItem={renderItem}
        getItemLayout={(_, i) => ({ length: ITEM + t.space.sm, offset: (ITEM + t.space.sm) * i, index: i })}
        ItemSeparatorComponent={() => <View style={{ height: t.space.sm }} />}
        contentContainerStyle={{ padding: t.space.lg }}
        ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title={tr.dialogs.empty} />}
        ListHeaderComponent={
          <View style={{ gap: t.space.md, marginBottom: t.space.lg }}>
            <Text variant="title1" accessibilityRole="header">
              {tr.dialogs.title}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.space.sm }}>
              <Chip label={tr.dialogs.all} selected={!level} onPress={() => setLevel(null)} />
              {levels.map((l) => (
                <Chip key={l} label={LEVEL_LABEL[l]} selected={level === l} onPress={() => setLevel(level === l ? null : l)} />
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.space.sm }}>
              <Chip label={tr.dialogs.all} selected={!category} onPress={() => setCategory(null)} />
              {data.categories.map((c) => (
                <Chip key={c.id} label={c.nameTr} icon={c.icon as IconName} selected={category === c.id} onPress={() => setCategory(category === c.id ? null : c.id)} />
              ))}
            </ScrollView>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const DialogRow = memo(function DialogRow({ dialog, icon, done, onPress }: { dialog: Dialog; icon: string; done: boolean; onPress: (id: string) => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dialog.titleTr}, ${tr.common.seconds(dialog.durationSec)}, ${LEVEL_LABEL[dialog.level]}${done ? `, ${tr.dialogs.completed}` : ''}`}
      onPress={() => onPress(dialog.id)}
      style={({ pressed }) => ({
        height: ITEM,
        borderRadius: t.radius.lg,
        backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.md,
        paddingHorizontal: t.space.lg,
      })}
    >
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon as IconName} size={26} color={t.colors.accentText} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="headline" numberOfLines={1}>
          {dialog.titleTr}
        </Text>
        <Text variant="footnote" color="textSecondary" numberOfLines={1}>
          {dialog.scene}
        </Text>
        <View style={{ flexDirection: 'row', gap: t.space.sm, alignItems: 'center' }}>
          <LevelBadge level={dialog.level} />
          <Text variant="caption" color="textMuted">
            {tr.common.seconds(dialog.durationSec)}
          </Text>
        </View>
      </View>
      {done ? <Ionicons name="checkmark-circle" size={24} color={t.colors.success} accessibilityLabel={tr.dialogs.completed} /> : <Ionicons name="play-circle-outline" size={28} color={t.colors.accentText} />}
    </Pressable>
  );
});
