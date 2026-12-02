import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../components/theme';
import { Button, EmptyState, IconButton, Text } from '../../components/ui';
import { WordDetail } from '../../components/WordDetail';
import { announce } from '../../features/badges/toast';
import { servicesSync } from '../../features/app/services';
import * as audio from '../../lib/audio';
import { ReviewSource, Word } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';
import { useSettings } from '../../features/settings/store';

/**
 * Detaylı kelime kartı ekranı (PLAN 5.4). Kaydırarak sonraki kelimeye geçilir (yatay sayfalama);
 * hareketin buton alternatifi olarak başlıkta önceki/sonraki butonları vardır.
 * Parametreler: id, ids (virgüllü liste, kaydırma sırası), src (widget|notification|app).
 */
export default function WordScreen() {
  const t = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id: string; ids?: string; src?: string }>();
  const s = servicesSync();
  const source: ReviewSource = params.src === 'widget' || params.src === 'notification' ? params.src : 'app';
  const autoPlay = useSettings((x) => x.autoPlayAudio);
  const accent = useSettings((x) => x.audioAccent);

  const words = useMemo<Word[]>(() => {
    const ids = params.ids ? params.ids.split(',') : [params.id];
    const list = s.content.getWordsByIds(ids);
    return list.length ? list : s.content.getWordsByIds([params.id]);
  }, [params.id, params.ids, s]);

  const initialIndex = Math.max(0, words.findIndex((w) => w.id === params.id));
  const [index, setIndex] = useState(initialIndex);
  const [refreshKey, setRefreshKey] = useState(0);
  const listRef = useRef<FlatList<Word>>(null);
  const opened = useRef(new Set<string>());
  const current = words[index];

  // 2. Anla: kart görüntülendiğinde word_opened (+ ilk kez ise yeni kelime XP'si)
  useEffect(() => {
    if (!current || opened.current.has(current.id)) return;
    opened.current.add(current.id);
    announce(s.learning.openWord(current.id, opened.current.size === 1 ? source : 'app'));
    setRefreshKey((k) => k + 1);
    if (autoPlay) audio.play({ path: accent === 'uk' ? current.audioUk : current.audioUs, text: current.headword, accent });
  }, [current, s, source, autoPlay, accent]);

  useEffect(() => () => void audio.stop(), []);

  const onViewable = useCallback(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems[0];
    if (first?.index != null) setIndex(first.index);
  }, []);

  const goTo = useCallback(
    (i: number) => {
      if (i < 0 || i >= words.length) return;
      listRef.current?.scrollToIndex({ index: i, animated: !t.reduceMotion });
      setIndex(i);
    },
    [words.length, t.reduceMotion],
  );

  const renderItem = useCallback(
    ({ item }: { item: Word }) => (
      <ScrollView style={{ width }} contentContainerStyle={{ padding: t.space.lg, paddingBottom: t.space.xxxl }}>
        <WordDetail word={item} refreshKey={refreshKey} />
      </ScrollView>
    ),
    [width, t.space, refreshKey],
  );

  if (!current) {
    return <EmptyState icon="search-outline" title={tr.word.notFound} action={{ label: tr.common.back, onPress: () => router.back() }} />;
  }

  // Zamanı gelmişse zaten tekrar oturumunda sorulacak; değilse kullanıcı öne çekebilir.
  const inQueue = s.learning.isQueuedForReview(current.id);

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen
        options={{
          headerTitle: words.length > 1 ? tr.common.of(index + 1, words.length) : '',
          headerRight: () =>
            words.length > 1 ? (
              <View style={{ flexDirection: 'row' }}>
                <IconButton icon="chevron-back" label={tr.word.prevWord} onPress={() => goTo(index - 1)} disabled={index === 0} />
                <IconButton icon="chevron-forward" label={tr.word.nextWord} onPress={() => goTo(index + 1)} disabled={index === words.length - 1} />
              </View>
            ) : null,
        }}
      />
      <FlatList
        ref={listRef}
        data={words}
        horizontal
        pagingEnabled
        initialScrollIndex={initialIndex}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={(w) => w.id}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
      />
      {/* Birincil eylemler başparmak bölgesinde */}
      <View style={{ flexDirection: 'row', gap: t.space.md, padding: t.space.lg, paddingTop: t.space.sm, borderTopWidth: 0.5, borderTopColor: t.colors.border }}>
        <Button
          label={inQueue ? tr.word.inReview : tr.word.addToReview}
          variant="secondary"
          icon="repeat"
          style={{ flex: 1 }}
          disabled={inQueue}
          onPress={() => {
            s.learning.addToReview(current.id);
            setRefreshKey((k) => k + 1);
          }}
        />
        <Button
          label={tr.word.learned}
          icon="checkmark"
          style={{ flex: 1 }}
          hapticStyle="success"
          onPress={() => {
            announce(s.learning.markLearned(current.id));
            setRefreshKey((k) => k + 1);
            if (index < words.length - 1) goTo(index + 1);
          }}
        />
      </View>
      {words.length > 1 ? (
        <Text variant="caption" color="textMuted" align="center" style={{ paddingBottom: t.space.xs }}>
          {tr.word.nextWord} →
        </Text>
      ) : null}
    </SafeAreaView>
  );
}
