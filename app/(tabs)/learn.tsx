import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { memo, useCallback } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProgressRing } from '../../components/ProgressRing';
import { useTheme } from '../../components/theme';
import { ErrorState, IconName, LoadingState, Pill, Text } from '../../components/ui';
import { useFocusData } from '../../features/app/useFocusData';
import { categoryProgress, CategoryProgress } from '../../features/progress/queries';
import { tr } from '../../lib/i18n/tr';

const ITEM_HEIGHT = 84;

/** Kategori listesi (PLAN 5.8): ikon, ad, kelime sayısı, ilerleme halkası (öğrenilen/toplam). */
export default function LearnScreen() {
  const t = useTheme();
  const router = useRouter();
  const { data, error, loading, reload } = useFocusData((s) => ({
    items: categoryProgress(s),
    focus: new Set(s.user.getProfile()?.focusCategoryIds ?? []),
  }));

  const open = useCallback((id: string) => router.push({ pathname: '/category/[id]', params: { id } }), [router]);
  const renderItem = useCallback(
    ({ item }: { item: CategoryProgress }) => <CategoryRow item={item} focused={!!data?.focus.has(item.category.id)} onPress={open} />,
    [data, open],
  );

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState onRetry={reload} />;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <FlatList
        data={data.items}
        keyExtractor={(c) => c.category.id}
        renderItem={renderItem}
        getItemLayout={(_, i) => ({ length: ITEM_HEIGHT + t.space.sm, offset: (ITEM_HEIGHT + t.space.sm) * i, index: i })}
        ItemSeparatorComponent={() => <View style={{ height: t.space.sm }} />}
        contentContainerStyle={{ padding: t.space.lg }}
        ListHeaderComponent={
          <Text variant="title1" accessibilityRole="header" style={{ marginBottom: t.space.lg }}>
            {tr.categories.title}
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const CategoryRow = memo(function CategoryRow({ item, focused, onPress }: { item: CategoryProgress; focused: boolean; onPress: (id: string) => void }) {
  const t = useTheme();
  const { category, total, learned } = item;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${category.nameTr}, ${tr.categories.learnedOf(learned, total)}${focused ? `, ${tr.categories.focusOn}` : ''}`}
      onPress={() => onPress(category.id)}
      style={({ pressed }) => ({
        height: ITEM_HEIGHT,
        borderRadius: t.radius.lg,
        backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: t.space.lg,
        gap: t.space.md,
      })}
    >
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={category.icon as IconName} size={24} color={t.colors.accentText} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="headline" numberOfLines={1}>
          {category.nameTr}
        </Text>
        <View style={{ flexDirection: 'row', gap: t.space.sm, alignItems: 'center' }}>
          <Text variant="footnote" color="textSecondary">
            {tr.categories.learnedOf(learned, total)}
          </Text>
          {focused ? <Pill label={tr.categories.focusOn} icon="locate" /> : null}
        </View>
      </View>
      <ProgressRing value={total ? learned / total : 0} size={44} stroke={5}>
        <Text variant="caption">{total ? `${Math.round((learned / total) * 100)}` : '0'}</Text>
      </ProgressRing>
    </Pressable>
  );
});
