import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AudioButton } from '../../components/AudioButton';
import { Screen } from '../../components/Screen';
import { useTheme } from '../../components/theme';
import { Button, Card, EmptyState, haptic, ProgressBar, Text } from '../../components/ui';
import { servicesSync } from '../../features/app/services';
import { announce } from '../../features/badges/toast';
import { KEYS, readJson, writeJson } from '../../features/settings/storage';
import { dayKey } from '../../lib/core/date';
import { shortInterval } from '../../lib/core/format';
import { hashString } from '../../lib/core/random';
import { Rating, Word } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';
import { buildReviewQueue, MAX_SESSION_CARDS } from '../../lib/srs';

/**
 * Hatırla: SRS tekrar oturumu (PLAN 5.6).
 * - Ön yüz: İngilizce -> Türkçe veya Türkçe -> İngilizce (yön kelime+gün ile rastgele), ipucu yok.
 * - "Cevabı göster" sonrası Tekrar / Zor / İyi / Kolay -> ts-fsrs yeni due hesaplar.
 * - En fazla 20 kart; yarıda kalırsa kaldığı yerden devam eder (MMKV'de oturum).
 * - mode=hard: zor kelimeler listesi.
 */

interface SavedSession {
  day: string;
  mode: string;
  ids: string[];
  done: number;
}

const RATINGS: { key: Rating; label: string; variant: 'danger' | 'secondary' | 'primary' | 'success' }[] = [
  { key: 'again', label: tr.review.again, variant: 'danger' },
  { key: 'hard', label: tr.review.hard, variant: 'secondary' },
  { key: 'good', label: tr.review.good, variant: 'primary' },
  { key: 'easy', label: tr.review.easy, variant: 'success' },
];

export default function ReviewSession() {
  const t = useTheme();
  const router = useRouter();
  const { mode = 'due' } = useLocalSearchParams<{ mode?: string }>();
  const s = servicesSync();
  const today = dayKey(new Date());

  const [{ words, resumed }] = useState(() => {
    const saved = readJson<SavedSession | null>(KEYS.reviewSession, null);
    if (saved && saved.day === today && saved.mode === mode && saved.done < saved.ids.length) {
      return { words: s.content.getWordsByIds(saved.ids.slice(saved.done)), resumed: saved.done > 0 };
    }
    const ids =
      mode === 'hard'
        ? s.learning.hardWords().map((w) => w.id).slice(0, MAX_SESSION_CARDS)
        : buildReviewQueue(s.user.getDue(new Date(), MAX_SESSION_CARDS), new Date()).map((p) => p.wordId);
    writeJson(KEYS.reviewSession, { day: today, mode, ids, done: 0 } satisfies SavedSession);
    return { words: s.content.getWordsByIds(ids), resumed: false };
  });

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [counts, setCounts] = useState<Record<Rating, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const shownAt = useRef(0);
  const flip = useSharedValue(0);
  const word: Word | undefined = words[index];

  const direction = useMemo(() => (word ? (hashString(`${word.id}:${today}`) % 2 === 0 ? 'en' : 'tr') : 'en'), [word, today]);
  const [intervals, setIntervals] = useState<Record<Rating, string> | null>(null);

  useEffect(() => {
    shownAt.current = Date.now();
  }, [index]);

  const reveal = useCallback(() => {
    haptic.light();
    if (word) {
      const now = new Date();
      const p = s.user.getProgress(word.id) ?? s.srs.newProgress(word.id, now);
      const prev = s.srs.preview(p, now);
      setIntervals(Object.fromEntries(RATINGS.map((r) => [r.key, shortInterval(prev[r.key], now)])) as Record<Rating, string>);
    }
    setRevealed(true);
    flip.set(t.reduceMotion ? 1 : withTiming(1, { duration: 280 }));
  }, [flip, t.reduceMotion, word, s]);

  const rate = useCallback(
    (r: Rating) => {
      if (!word) return;
      if (r === 'again') haptic.error();
      else haptic.success();
      // Kart başına süre (en fazla 60 sn) günlük dakika istatistiğine eklenir.
      const result = s.learning.answerRecall(word.id, r, Math.min(60_000, Date.now() - shownAt.current));
      announce(result);
      setCounts((c) => ({ ...c, [r]: c[r] + 1 }));
      const saved = readJson<SavedSession | null>(KEYS.reviewSession, null);
      if (saved) writeJson(KEYS.reviewSession, { ...saved, done: saved.done + 1 });
      setRevealed(false);
      flip.set(0);
      setIndex((i) => i + 1);
    },
    [word, s, flip],
  );

  const frontStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { rotateY: `${flip.value * 180}deg` }], opacity: flip.value < 0.5 ? 1 : 0 }));
  const backStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { rotateY: `${180 + flip.value * 180}deg` }], opacity: flip.value >= 0.5 ? 1 : 0 }));

  if (words.length === 0) {
    return (
      <Screen scroll={false} edges={['bottom']}>
        <EmptyState icon="checkmark-done-outline" title={tr.review.empty} body={tr.review.emptyBody} action={{ label: tr.common.close, onPress: () => router.back() }} />
      </Screen>
    );
  }

  if (!word) {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return (
      <Screen scroll={false} edges={['bottom']} footer={<Button label={tr.common.done} onPress={() => router.back()} />}>
        <EmptyState icon="trophy-outline" title={tr.review.done} body={tr.review.doneBody(total)} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', padding: t.space.xl }}>
          {RATINGS.map((r) => (
            <View key={r.key} style={{ alignItems: 'center' }}>
              <Text variant="title2">{counts[r.key]}</Text>
              <Text variant="footnote" color="textSecondary">
                {r.label}
              </Text>
            </View>
          ))}
        </View>
      </Screen>
    );
  }

  const front = direction === 'en' ? word.headword : word.meaningTr;
  const footer = revealed ? (
    <View style={{ flexDirection: 'row', gap: t.space.sm }}>
      {RATINGS.map((r) => (
        <View key={r.key} style={{ flex: 1, gap: 4 }}>
          <Button label={r.label} variant={r.variant} size="lg" onPress={() => rate(r.key)} hapticStyle={null} accessibilityHint={intervals?.[r.key]} />
          <Text variant="caption" color="textMuted" align="center">
            {intervals?.[r.key] ?? ''}
          </Text>
        </View>
      ))}
    </View>
  ) : (
    <Button label={tr.review.showAnswer} onPress={reveal} hapticStyle={null} />
  );

  return (
    <Screen scroll={false} edges={['bottom']} footer={footer}>
      <View style={{ padding: t.space.lg, gap: t.space.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="footnote" color="textSecondary">
            {resumed && index === 0 ? tr.review.resume : direction === 'en' ? tr.review.promptEnToTr : tr.review.promptTrToEn}
          </Text>
          <Text variant="footnote" color="textSecondary">
            {tr.review.progress(index + 1, words.length)}
          </Text>
        </View>
        <ProgressBar value={index / words.length} />
      </View>
      <Pressable style={{ flex: 1, padding: t.space.lg }} onPress={revealed ? undefined : reveal} accessibilityRole="button" accessibilityLabel={revealed ? undefined : `${front}. ${tr.review.showAnswer}`}>
        <View style={{ flex: 1 }}>
          <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, frontStyle]} pointerEvents={revealed ? 'none' : 'auto'}>
            <Card style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text variant="display" align="center" adjustsFontSizeToFit numberOfLines={3}>
                {front}
              </Text>
            </Card>
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, backStyle]} pointerEvents={revealed ? 'auto' : 'none'}>
            <Card style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: t.space.md }}>
              <Text variant="display" align="center" adjustsFontSizeToFit numberOfLines={2}>
                {word.headword}
              </Text>
              <Text variant="title3" color="accentText">
                {word.trPronunciation}
              </Text>
              <Text variant="title2" align="center">
                {word.meaningTr}
              </Text>
              <AudioButton path={word.audioUs} text={word.headword} accent="us" size="lg" accessibilityLabel={tr.a11y.playUs(word.headword)} onPlayed={() => s.learning.audioPlayed(word.id)} />
            </Card>
          </Animated.View>
        </View>
      </Pressable>
    </Screen>
  );
}
