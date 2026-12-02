import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { servicesSync } from '../../features/app/services';
import { createRng, shuffle } from '../../lib/core/random';
import { Word } from '../../lib/core/types';
import { gameXp, MATCH_PENALTY_SECONDS, MATCH_SECONDS, matchPoints, MatchQuestion } from '../../lib/games';
import { tr } from '../../lib/i18n/tr';
import { Screen } from '../Screen';
import { useTheme } from '../theme';
import { haptic, Pill, ProgressBar, Text } from '../ui';
import { GameOutcome } from './GameResult';

/**
 * Eşleştirme (PLAN 5.7): 5+5 kart (İngilizce–Türkçe), 60 sn, kombo puan.
 * Yanlış eşleşmede titreşim + 2 sn ceza; süre sonunda skor ve hatalı kelimeler.
 * Etkileşim: bir karta dokun, sonra eşine dokun (hareket gerektirmez, erişilebilir).
 */

type Side = 'en' | 'tr';
interface Tile {
  key: string;
  wordId: string;
  text: string;
  side: Side;
}

export function MatchGame({ rounds, seed, onFinish }: { rounds: MatchQuestion[]; seed: string; onFinish: (o: GameOutcome) => void }) {
  const t = useTheme();
  const s = servicesSync();
  const [round, setRound] = useState(0);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(MATCH_SECONDS);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const stats = useRef({ score: 0, correct: 0, wrong: 0, mistakes: [] as Word[], startedAt: new Date(0), lastTap: 0 });
  const finished = useRef(false);
  const shake = useSharedValue(0);

  const tiles = useMemo(() => {
    const r = rounds[round];
    if (!r) return { en: [] as Tile[], tr: [] as Tile[] };
    const rng = createRng(`${seed}:${round}`);
    return {
      en: shuffle(r.pairs.map((p) => ({ key: `en:${p.wordId}`, wordId: p.wordId, text: p.en, side: 'en' as const })), rng),
      tr: shuffle(r.pairs.map((p) => ({ key: `tr:${p.wordId}`, wordId: p.wordId, text: p.tr, side: 'tr' as const })), rng),
    };
  }, [rounds, round, seed]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const st = stats.current;
    const result = s.learning.finishGame({
      type: 'match',
      score: st.score,
      correct: st.correct,
      wrong: st.wrong,
      durationMs: Date.now() - st.startedAt.getTime(),
      startedAt: st.startedAt,
    });
    onFinish({ score: st.score, correct: st.correct, wrong: st.wrong, xp: gameXp(st.correct), mistakes: st.mistakes, newBadges: result.newBadges });
  }, [s, onFinish]);

  useEffect(() => {
    stats.current.startedAt = new Date();
    stats.current.lastTap = Date.now();
    const id = setInterval(() => setRemaining((r) => r - 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (remaining <= 0) finish();
  }, [remaining, finish]);

  // Tur bitti mi?
  useEffect(() => {
    const r = rounds[round];
    if (r && matched.size === r.pairs.length) {
      const id = setTimeout(() => {
        if (round + 1 >= rounds.length) finish();
        else {
          setRound(round + 1);
          setMatched(new Set());
        }
      }, 250);
      return () => clearTimeout(id);
    }
  }, [matched, round, rounds, finish]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const tap = (tile: Tile) => {
    if (matched.has(tile.wordId)) return;
    if (!selected || selected.side === tile.side) {
      haptic.selection();
      setSelected(tile);
      return;
    }
    const st = stats.current;
    const elapsed = Date.now() - st.lastTap;
    st.lastTap = Date.now();
    if (selected.wordId === tile.wordId) {
      haptic.success();
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      st.correct++;
      st.score += matchPoints(nextCombo);
      setScore(st.score);
      setMatched((m) => new Set(m).add(tile.wordId));
      s.learning.answerGame(tile.wordId, true, elapsed);
    } else {
      haptic.error();
      setCombo(0);
      st.wrong++;
      setRemaining((r) => r - MATCH_PENALTY_SECONDS);
      setWrongKey(tile.key);
      setTimeout(() => setWrongKey(null), 400);
      if (!t.reduceMotion) shake.set(withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 50 }), withTiming(0, { duration: 50 })));
      // Hatalı: seçilen İngilizce kelime yanlış eşleştirildi
      const enWordId = selected.side === 'en' ? selected.wordId : tile.wordId;
      const w = s.content.getWord(enWordId);
      if (w && !st.mistakes.some((m) => m.id === w.id)) st.mistakes.push(w);
      s.learning.answerGame(enWordId, false, elapsed);
    }
    setSelected(null);
  };

  return (
    <Screen scroll={false} edges={['bottom']} contentStyle={{ padding: t.space.lg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: t.space.sm }}>
        <Text variant="headline">{`${tr.games.score}: ${score}`}</Text>
        {combo > 1 ? <Pill label={tr.games.combo(combo)} icon="flash" /> : null}
        <Text variant="label" color={remaining <= 10 ? 'danger' : 'textSecondary'}>
          {tr.common.seconds(Math.max(0, remaining))}
        </Text>
      </View>
      <ProgressBar value={remaining / MATCH_SECONDS} color={remaining <= 10 ? t.colors.danger : undefined} />
      <Animated.View style={[{ flex: 1, flexDirection: 'row', gap: t.space.md, marginTop: t.space.lg }, shakeStyle]}>
        {(['en', 'tr'] as const).map((side) => (
          <View key={side} style={{ flex: 1, gap: t.space.md, justifyContent: 'center' }}>
            {tiles[side].map((tile) => (
              <MatchTile
                key={tile.key}
                tile={tile}
                done={matched.has(tile.wordId)}
                selected={selected?.key === tile.key}
                wrong={wrongKey === tile.key}
                onPress={tap}
              />
            ))}
          </View>
        ))}
      </Animated.View>
    </Screen>
  );
}

const MatchTile = memo(function MatchTile({
  tile,
  done,
  selected,
  wrong,
  onPress,
}: {
  tile: Tile;
  done: boolean;
  selected: boolean;
  wrong: boolean;
  onPress: (t: Tile) => void;
}) {
  const t = useTheme();
  const bg = done ? t.colors.successSoft : wrong ? t.colors.dangerSoft : selected ? t.colors.accentSoft : t.colors.surface;
  const border = done ? t.colors.success : wrong ? t.colors.danger : selected ? t.colors.accent : t.colors.border;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: done }}
      accessibilityLabel={tile.text}
      disabled={done}
      onPress={() => onPress(tile)}
      style={({ pressed }) => ({
        minHeight: 64,
        borderRadius: t.radius.md,
        borderWidth: selected || wrong || done ? 2 : 1,
        borderColor: border,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: t.space.sm,
        opacity: done ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <Text variant={tile.side === 'en' ? 'headline' : 'callout'} align="center" numberOfLines={2} adjustsFontSizeToFit>
        {tile.text}
      </Text>
    </Pressable>
  );
});
