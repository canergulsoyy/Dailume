import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { tr } from '../../lib/i18n/tr';
import { BadgeDef, Word } from '../../lib/core/types';
import { Screen } from '../Screen';
import { useTheme } from '../theme';
import { Button, Card, EmptyState, ListRow, Text } from '../ui';

export interface GameOutcome {
  score: number;
  correct: number;
  wrong: number;
  xp: number;
  mistakes: Word[];
  /** Oyun bitişinde kazanılan rozetler (bildirim için) */
  newBadges: BadgeDef[];
}

/** Oyun sonu ekranı: skor, doğruluk, kazanılan XP, hatalı kelimeler (dokununca kelime kartı). */
export function GameResult({ outcome, onAgain }: { outcome: GameOutcome; onAgain: () => void }) {
  const t = useTheme();
  const router = useRouter();
  const total = outcome.correct + outcome.wrong;
  const accuracy = total ? Math.round((outcome.correct / total) * 100) : 0;
  return (
    <Screen
      edges={['bottom']}
      footer={
        <View style={{ flexDirection: 'row', gap: t.space.md }}>
          <Button label={tr.games.playAgain} variant="secondary" icon="refresh" style={{ flex: 1 }} onPress={onAgain} />
          <Button label={tr.games.finish} style={{ flex: 1 }} onPress={() => router.back()} />
        </View>
      }
    >
      <View style={{ alignItems: 'center', paddingVertical: t.space.xl }}>
        <EmptyState icon="trophy-outline" title={tr.games.resultTitle} />
        <View style={{ flexDirection: 'row', gap: t.space.xl, marginTop: t.space.md }}>
          <Stat label={tr.games.score} value={String(outcome.score)} />
          <Stat label={tr.games.accuracy(accuracy)} value={`${outcome.correct}/${total}`} />
          <Stat label="XP" value={tr.games.xpEarned(outcome.xp)} />
        </View>
      </View>
      <Text variant="title3" style={{ marginBottom: t.space.sm }}>
        {tr.games.mistakes}
      </Text>
      {outcome.mistakes.length === 0 ? (
        <Card>
          <Text variant="body" color="success">
            {tr.games.noMistakes}
          </Text>
        </Card>
      ) : (
        <Card padded={false}>
          {outcome.mistakes.map((w) => (
            <ListRow key={w.id} title={w.headword} subtitle={`${w.trPronunciation} · ${w.meaningTr}`} onPress={() => router.push({ pathname: '/word/[id]', params: { id: w.id } })} />
          ))}
        </Card>
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text variant="title2">{value}</Text>
      <Text variant="footnote" color="textSecondary">
        {label}
      </Text>
    </View>
  );
}
