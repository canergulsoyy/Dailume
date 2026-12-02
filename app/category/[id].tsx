import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { memo, useCallback, useMemo } from 'react';
import { Alert, FlatList, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StateBadge } from '../../components/LevelBadge';
import { ProgressRing } from '../../components/ProgressRing';
import { useTheme } from '../../components/theme';
import { Button, Chip, EmptyState, ErrorState, IconName, LoadingState, SectionHeader, Text } from '../../components/ui';
import { useFocusData } from '../../features/app/useFocusData';
import { GameType } from '../../lib/games';
import { Word, WordProgress } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';
import { isLearned } from '../../lib/srs';
import { servicesSync } from '../../features/app/services';

const ROW = 64;
const GAME_CHIPS: { type: GameType; label: string }[] = [
  { type: 'match', label: tr.games.match },
  { type: 'gap', label: tr.games.gap },
  { type: 'listen', label: tr.games.listen },
  { type: 'complete', label: tr.games.complete },
];

/**
 * Kategori detayı (PLAN 5.8): kelime listesi (durum rozetiyle), "Bu kategoriyi çalış",
 * "Bu kategoriyle oyna", kategori diyalogları, günlük paket odağı (en fazla 3).
 */
export default function CategoryScreen() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, error, loading, reload } = useFocusData(
    (s) => {
      const category = s.content.getCategory(id);
      const words = s.content.getWordsByCategory(id);
      const progress = s.user.getProgressMap(words.map((w) => w.id));
      const profile = s.user.getProfile();
      return {
        category,
        words,
        progress,
        dialogs: s.content.getDialogs({ categoryId: id }),
        focus: profile?.focusCategoryIds ?? [],
        learned: words.filter((w) => {
          const p = progress.get(w.id);
          return !!p && isLearned(p);
        }).length,
      };
    },
    [id],
  );

  const openWord = useCallback(
    (wordId: string) => router.push({ pathname: '/word/[id]', params: { id: wordId, ids: data?.words.map((w) => w.id).join(',') } }),
    [router, data],
  );
  const renderItem = useCallback(
    ({ item, index }: { item: Word; index: number }) => <WordRow word={item} progress={data?.progress.get(item.id)} divider={index > 0} onPress={openWord} />,
    [data, openWord],
  );

  const unseen = useMemo(() => (data ? data.words.filter((w) => !data.progress.has(w.id)) : []), [data]);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState onRetry={reload} />;
  if (!data.category) return <EmptyState icon="alert-circle-outline" title={tr.word.notFound} />;
  const { category } = data;
  const focused = data.focus.includes(category.id);

  const toggleFocus = () => {
    const s = servicesSync();
    if (!focused && data.focus.length >= 3) {
      Alert.alert(tr.categories.focus, tr.categories.focusLimit);
      return;
    }
    const next = focused ? data.focus.filter((f) => f !== category.id) : [...data.focus, category.id];
    s.user.upsertProfile({ focusCategoryIds: next });
    // Yarının paketi odak kategorilerden gelir; bugünkü paket sabit kalır (deterministik).
    reload();
  };

  const header = (
    <View style={{ padding: t.space.lg, gap: t.space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.lg }}>
        <ProgressRing value={data.words.length ? data.learned / data.words.length : 0} size={72} stroke={7}>
          <Ionicons name={category.icon as IconName} size={28} color={t.colors.accentText} />
        </ProgressRing>
        <View style={{ flex: 1 }}>
          <Text variant="title2" accessibilityRole="header">
            {category.nameTr}
          </Text>
          <Text variant="callout" color="textSecondary">
            {tr.categories.learnedOf(data.learned, data.words.length)}
          </Text>
        </View>
      </View>
      <Chip label={focused ? tr.categories.focusOn : tr.categories.focus} selected={focused} icon="locate" onPress={toggleFocus} />
      <Text variant="label" color="textSecondary">
        {tr.categories.play}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.space.sm }}>
        {GAME_CHIPS.map((g) => (
          <Chip key={g.type} label={g.label} selected={false} onPress={() => router.push({ pathname: '/game/[type]', params: { type: g.type, category: category.id } })} />
        ))}
      </ScrollView>
      {data.dialogs.length > 0 ? (
        <View>
          <SectionHeader title={tr.categories.dialogs} />
          {data.dialogs.map((d) => (
            <Button key={d.id} label={d.titleTr} variant="ghost" icon="chatbubbles-outline" style={{ marginBottom: t.space.sm }} onPress={() => router.push({ pathname: '/dialog/[id]', params: { id: d.id } })} />
          ))}
        </View>
      ) : null}
      <Text variant="title3">{tr.categories.words}</Text>
    </View>
  );

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen options={{ headerTitle: category.nameTr }} />
      <FlatList
        data={data.words}
        keyExtractor={(w) => w.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon="book-outline" title={tr.categories.empty} />}
        getItemLayout={undefined}
        initialNumToRender={15}
        windowSize={7}
        contentContainerStyle={{ paddingBottom: t.space.xxxl }}
      />
      {unseen.length > 0 ? (
        <View style={{ padding: t.space.lg, paddingTop: t.space.sm, borderTopWidth: 0.5, borderTopColor: t.colors.border }}>
          <Button
            label={`${tr.categories.studyNew} (${Math.min(5, unseen.length)})`}
            icon="school-outline"
            onPress={() => {
              const ids = unseen.slice(0, 5).map((w) => w.id);
              router.push({ pathname: '/word/[id]', params: { id: ids[0], ids: ids.join(',') } });
            }}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const WordRow = memo(function WordRow({ word, progress, divider, onPress }: { word: Word; progress?: WordProgress; divider: boolean; onPress: (id: string) => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${word.headword}, ${word.meaningTr}`}
      onPress={() => onPress(word.id)}
      style={({ pressed }) => ({
        minHeight: ROW,
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.md,
        paddingHorizontal: t.space.lg,
        borderTopWidth: divider ? 0.5 : 0,
        borderTopColor: t.colors.border,
        backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.background,
      })}
    >
      <View style={{ flex: 1 }}>
        <Text variant="headline">{word.headword}</Text>
        <Text variant="footnote" color="textSecondary" numberOfLines={1}>
          {`${word.trPronunciation} · ${word.meaningTr}`}
        </Text>
      </View>
      <StateBadge state={progress?.state ?? null} learned={progress ? isLearned(progress) : false} />
    </Pressable>
  );
});
