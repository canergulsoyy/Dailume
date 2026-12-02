import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { servicesSync } from '../../features/app/services';
import * as audio from '../../lib/audio';
import { ChoiceQuestion, gameXp, QUICK_SECONDS } from '../../lib/games';
import { tr } from '../../lib/i18n/tr';
import { Word } from '../../lib/core/types';
import { AudioButton } from '../AudioButton';
import { Screen } from '../Screen';
import { useTheme } from '../theme';
import { Button, Card, haptic, ProgressBar, Text } from '../ui';
import { GameOutcome } from './GameResult';

/**
 * Çoktan seçmeli oyunlar: Boşluk doldurma (gap), Dinle-bul (listen), Hızlı alıştırma (quick; 60 sn).
 * Doğru/yanlış rengi tek başına kullanılmaz: ikon + metin de gösterilir.
 */
export function ChoiceGame({
  questions,
  timed,
  onFinish,
}: {
  questions: ChoiceQuestion[];
  timed: boolean;
  onFinish: (o: GameOutcome) => void;
}) {
  const t = useTheme();
  const s = servicesSync();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [slow, setSlow] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [remaining, setRemaining] = useState(QUICK_SECONDS);
  const stats = useRef({ correct: 0, wrong: 0, score: 0, mistakes: [] as Word[], startedAt: new Date(0), shownAt: 0 });
  const shake = useSharedValue(0);
  const q = questions[index];

  const finished = useRef(false);
  const finish = () => {
    // Süre bitişi ile son cevap aynı anda gelirse oyun iki kez kaydedilmesin
    if (finished.current) return;
    finished.current = true;
    const st = stats.current;
    const result = s.learning.finishGame({
      type: timed ? 'quick' : (questions[0]?.type ?? 'gap'),
      score: st.score,
      correct: st.correct,
      wrong: st.wrong,
      durationMs: Date.now() - st.startedAt.getTime(),
      startedAt: st.startedAt,
    });
    onFinish({ score: st.score, correct: st.correct, wrong: st.wrong, xp: gameXp(st.correct), mistakes: st.mistakes, newBadges: result.newBadges });
  };

  useEffect(() => {
    stats.current.startedAt = new Date();
  }, []);

  // Hızlı alıştırma: 60 sn sayaç
  useEffect(() => {
    if (!timed) return;
    const id = setInterval(() => setRemaining((r) => r - 1), 1000);
    return () => clearInterval(id);
  }, [timed]);
  useEffect(() => {
    if (timed && remaining <= 0) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, timed]);

  // Dinle-bul: soru açılınca sesi çal
  useEffect(() => {
    stats.current.shownAt = Date.now();
    if (q && (q.type === 'listen' || q.type === 'meaning')) {
      audio.play({ path: q.audio, text: q.prompt, accent: 'us', rate: slow ? 0.75 : 1 }).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  useEffect(() => () => void audio.stop(), []);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  if (!q) return null;

  const choose = (i: number, timestamp: number) => {
    if (picked !== null) return;
    setPicked(i);
    const correct = i === q.answerIndex;
    const st = stats.current;
    if (correct) {
      haptic.success();
      st.correct++;
      st.score += 10;
    } else {
      haptic.error();
      st.wrong++;
      const w = s.content.getWord(q.wordId);
      if (w && !st.mistakes.some((m) => m.id === w.id)) st.mistakes.push(w);
      if (!t.reduceMotion) shake.set(withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 50 }), withTiming(0, { duration: 50 })));
    }
    // Cevap süresi (dokunma anı - soru gösterim anı)
    s.learning.answerGame(q.wordId, correct, Math.max(0, timestamp - st.shownAt));
  };

  const next = () => {
    setPicked(null);
    setShowHint(false);
    if (index + 1 >= questions.length) finish();
    else setIndex(index + 1);
  };

  const title = q.type === 'gap' ? tr.games.gap : q.type === 'listen' ? tr.games.listen : tr.games.quick;

  return (
    <Screen
      edges={['bottom']}
      footer={picked !== null ? <Button label={index + 1 >= questions.length ? tr.games.finish : tr.common.next} onPress={next} /> : undefined}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: t.space.sm }}>
        <Text variant="footnote" color="textSecondary">
          {`${title} · ${tr.common.of(index + 1, questions.length)}`}
        </Text>
        {timed ? (
          <Text variant="label" color={remaining <= 10 ? 'danger' : 'textSecondary'} accessibilityLiveRegion="polite">
            {tr.common.seconds(Math.max(0, remaining))}
          </Text>
        ) : null}
      </View>
      <ProgressBar value={timed ? remaining / QUICK_SECONDS : index / questions.length} />

      <Animated.View style={[{ marginTop: t.space.xl }, shakeStyle]}>
        <Card style={{ minHeight: 160, alignItems: 'center', justifyContent: 'center', gap: t.space.md }}>
          {q.type === 'listen' ? (
            <>
              <AudioButton path={q.audio} text={q.prompt} accent="us" rate={slow ? 0.75 : 1} size="lg" variant="solid" accessibilityLabel={tr.games.replayAudio} />
              <View style={{ flexDirection: 'row', gap: t.space.sm }}>
                <Button label={tr.games.replayAudio} variant="ghost" size="md" fullWidth={false} icon="refresh" onPress={() => audio.play({ path: q.audio, text: q.prompt, accent: 'us', rate: slow ? 0.75 : 1 })} />
                <Button label={tr.games.slowMode} variant={slow ? 'secondary' : 'ghost'} size="md" fullWidth={false} icon="hourglass-outline" onPress={() => setSlow((x) => !x)} />
              </View>
            </>
          ) : q.type === 'gap' ? (
            <>
              <Text variant="title2" align="center">
                {q.prompt}
              </Text>
              <Pressable onPress={() => setShowHint((h) => !h)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text variant="callout" color={showHint ? 'textSecondary' : 'accentText'} align="center">
                  {showHint ? q.hint : tr.today.tapToReveal}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text variant="display" align="center" adjustsFontSizeToFit numberOfLines={2}>
                {q.prompt}
              </Text>
              <Text variant="title3" color="accentText">
                {q.hint}
              </Text>
            </>
          )}
        </Card>
      </Animated.View>

      <View style={{ gap: t.space.md, marginTop: t.space.xl }}>
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answerIndex;
          const state = picked === null ? 'idle' : isAnswer ? 'correct' : picked === i ? 'wrong' : 'dim';
          const bg = state === 'correct' ? t.colors.successSoft : state === 'wrong' ? t.colors.dangerSoft : t.colors.surface;
          const fg = state === 'correct' ? t.colors.success : state === 'wrong' ? t.colors.danger : t.colors.text;
          return (
            <Pressable
              key={`${opt}-${i}`}
              accessibilityRole="button"
              accessibilityState={{ disabled: picked !== null, selected: picked === i }}
              accessibilityLabel={state === 'correct' ? `${opt}, ${tr.games.correct}` : state === 'wrong' ? `${opt}, ${tr.games.wrong}` : opt}
              onPress={() => choose(i, Date.now())}
              style={({ pressed }) => ({
                minHeight: t.touch.comfortable,
                borderRadius: t.radius.md,
                paddingHorizontal: t.space.lg,
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.space.sm,
                backgroundColor: bg,
                borderWidth: 1,
                borderColor: state === 'idle' ? t.colors.border : fg,
                opacity: state === 'dim' ? 0.55 : pressed ? 0.85 : 1,
              })}
            >
              <Text variant="headline" style={{ flex: 1, color: fg }}>
                {opt}
              </Text>
              {state === 'correct' ? <Ionicons name="checkmark-circle" size={22} color={fg} /> : null}
              {state === 'wrong' ? <Ionicons name="close-circle" size={22} color={fg} /> : null}
            </Pressable>
          );
        })}
      </View>
      {picked !== null && picked !== q.answerIndex ? (
        <Text variant="callout" color="textSecondary" style={{ marginTop: t.space.md }} accessibilityLiveRegion="polite">
          {tr.games.correctAnswer(q.options[q.answerIndex])}
        </Text>
      ) : null}
    </Screen>
  );
}
