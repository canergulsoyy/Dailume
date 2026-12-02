import { Ionicons } from '@expo/vector-icons';
import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { servicesSync } from '../../features/app/services';
import * as audio from '../../lib/audio';
import { CompleteQuestion, gameXp, isCorrectOrder } from '../../lib/games';
import { tr } from '../../lib/i18n/tr';
import { Word } from '../../lib/core/types';
import { Screen } from '../Screen';
import { useTheme } from '../theme';
import { Button, Card, haptic, ProgressBar, Text } from '../ui';
import { GameOutcome } from './GameResult';

/**
 * Cümle tamamlama (PLAN 5.7): karışık kelime bloklarını sıraya diz.
 * İki etkileşim: dokun-ekle (dokununca cevaba eklenir / cevaptan çıkar) ve sürükle-bırak
 * (banktan yukarı sürükle = ekle, cevaptan aşağı sürükle = çıkar). Birden fazla doğru sıra desteklenir.
 */

const DROP_THRESHOLD = 50;

export function CompleteGame({ questions, onFinish }: { questions: CompleteQuestion[]; onFinish: (o: GameOutcome) => void }) {
  const t = useTheme();
  const s = servicesSync();
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string[]>([]); // block keys
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const stats = useRef({ correct: 0, wrong: 0, score: 0, mistakes: [] as Word[], startedAt: new Date(0), shownAt: 0 });
  const q = questions[index];
  useEffect(() => {
    stats.current.startedAt = new Date();
    stats.current.shownAt = Date.now();
  }, []);
  if (!q) return null;

  const byKey = new Map(q.blocks.map((b) => [b.key, b]));
  const bank = q.blocks.filter((b) => !answer.includes(b.key));
  const add = (key: string) => {
    if (result) return;
    haptic.selection();
    setAnswer((a) => [...a, key]);
  };
  const remove = (key: string) => {
    if (result) return;
    haptic.selection();
    setAnswer((a) => a.filter((k) => k !== key));
  };

  const check = () => {
    const words = answer.map((k) => byKey.get(k)!.text);
    const ok = isCorrectOrder(words, q.accepted);
    const st = stats.current;
    setResult(ok ? 'correct' : 'wrong');
    if (ok) {
      haptic.success();
      st.correct++;
      st.score += 15;
    } else {
      haptic.error();
      st.wrong++;
    }
    // Cümledeki çalışılmış kelimelere sinyal (yalnız zamanı gelmişse SRS'e yansır)
    for (const wid of q.wordIds) {
      if (s.user.getProgress(wid)) s.learning.answerGame(wid, ok, Date.now() - st.shownAt);
      if (!ok) {
        const w = s.content.getWord(wid);
        if (w && w.headword.length > 2 && !st.mistakes.some((m) => m.id === w.id)) st.mistakes.push(w);
      }
    }
    audio.play({ path: null, text: q.accepted[0].join(' '), accent: 'us' }).catch(() => undefined);
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      const st = stats.current;
      const result = s.learning.finishGame({ type: 'complete', score: st.score, correct: st.correct, wrong: st.wrong, durationMs: Date.now() - st.startedAt.getTime(), startedAt: st.startedAt });
      onFinish({ score: st.score, correct: st.correct, wrong: st.wrong, xp: gameXp(st.correct), mistakes: st.mistakes, newBadges: result.newBadges });
      return;
    }
    setIndex(index + 1);
    setAnswer([]);
    setResult(null);
    stats.current.shownAt = Date.now();
  };

  const footer = result ? (
    <Button label={index + 1 >= questions.length ? tr.games.finish : tr.common.next} onPress={next} />
  ) : (
    <View style={{ flexDirection: 'row', gap: t.space.md }}>
      <Button label={tr.games.clear} variant="ghost" style={{ flex: 1 }} disabled={answer.length === 0} onPress={() => setAnswer([])} />
      <Button label={tr.games.check} style={{ flex: 2 }} disabled={answer.length !== q.blocks.length} onPress={check} />
    </View>
  );

  return (
    <Screen edges={['bottom']} footer={footer}>
      <Text variant="footnote" color="textSecondary">
        {`${tr.games.complete} · ${tr.common.of(index + 1, questions.length)}`}
      </Text>
      <ProgressBar value={index / questions.length} />
      <Card style={{ marginTop: t.space.lg }}>
        <Text variant="title3">{q.translationTr}</Text>
        <Text variant="footnote" color="textMuted" style={{ marginTop: 4 }}>
          {tr.games.tapToAdd}
        </Text>
      </Card>

      {/* Cevap alanı */}
      <View
        accessibilityLabel={answer.map((k) => byKey.get(k)!.text).join(' ')}
        style={{
          marginTop: t.space.lg,
          minHeight: 120,
          borderRadius: t.radius.lg,
          borderWidth: 2,
          borderStyle: 'dashed',
          borderColor: result === 'correct' ? t.colors.success : result === 'wrong' ? t.colors.danger : t.colors.border,
          padding: t.space.md,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: t.space.sm,
          alignContent: 'flex-start',
        }}
      >
        {answer.map((k) => (
          <DraggableChip key={k} text={byKey.get(k)!.text} onTap={() => remove(k)} onDrop={(dy) => dy > DROP_THRESHOLD && remove(k)} placed />
        ))}
      </View>

      {result ? (
        <View style={{ marginTop: t.space.md, flexDirection: 'row', gap: t.space.sm, alignItems: 'center' }} accessibilityLiveRegion="polite">
          <Ionicons name={result === 'correct' ? 'checkmark-circle' : 'close-circle'} size={22} color={result === 'correct' ? t.colors.success : t.colors.danger} />
          <Text variant="headline" color={result === 'correct' ? 'success' : 'danger'} style={{ flex: 1 }}>
            {result === 'correct' ? tr.games.correct : tr.games.correctAnswer(q.accepted[0].join(' '))}
          </Text>
        </View>
      ) : null}

      {/* Kelime bankası */}
      <View style={{ marginTop: t.space.xl, flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm }}>
        {bank.map((b) => (
          <DraggableChip key={b.key} text={b.text} onTap={() => add(b.key)} onDrop={(dy) => dy < -DROP_THRESHOLD && add(b.key)} />
        ))}
      </View>
    </Screen>
  );
}

const DraggableChip = memo(function DraggableChip({
  text,
  onTap,
  onDrop,
  placed,
}: {
  text: string;
  onTap: () => void;
  onDrop: (dy: number) => void;
  placed?: boolean;
}) {
  const t = useTheme();
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 8,
    onUpdate: (e) => {
      tx.value = e.translationX;
      ty.value = e.translationY;
    },
    onDeactivate: (e) => {
      onDrop(e.translationY);
      tx.value = withTiming(0, { duration: 150 });
      ty.value = withTiming(0, { duration: 150 });
    },
  });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }],
    zIndex: tx.value !== 0 || ty.value !== 0 ? 10 : 0,
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={style}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={text}
          accessibilityHint={placed ? tr.games.removeHint : tr.games.addHint}
          onPress={onTap}
          style={({ pressed }) => ({
            minHeight: 48,
            minWidth: 48,
            paddingHorizontal: t.space.md,
            borderRadius: t.radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: placed ? t.colors.accentSoft : t.colors.surface,
            borderWidth: 1,
            borderColor: placed ? t.colors.accent : t.colors.border,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Text variant="headline" color={placed ? 'accentText' : 'text'}>
            {text}
          </Text>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
});
