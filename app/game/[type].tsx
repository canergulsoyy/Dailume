import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ChoiceGame } from '../../components/games/ChoiceGame';
import { CompleteGame } from '../../components/games/CompleteGame';
import { GameOutcome, GameResult } from '../../components/games/GameResult';
import { MatchGame } from '../../components/games/MatchGame';
import { Screen } from '../../components/Screen';
import { EmptyState } from '../../components/ui';
import { servicesSync } from '../../features/app/services';
import { announce } from '../../features/badges/toast';
import { buildGameContext, gameSeed } from '../../features/games/context';
import { ChoiceQuestion, CompleteQuestion, GameType, generateGame, GENERATORS, MatchQuestion } from '../../lib/games';
import { tr } from '../../lib/i18n/tr';

const TITLES: Record<GameType, string> = {
  match: tr.games.match,
  gap: tr.games.gap,
  listen: tr.games.listen,
  complete: tr.games.complete,
  quick: tr.games.quick,
};

/** Oyun ekranı: match | gap | listen | complete | quick (PLAN 3.1). ?category=<id> ile kategori oyunu. */
export default function GameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type: GameType; category?: string }>();
  const type: GameType = params.type in TITLES ? params.type : 'quick';
  const [run, setRun] = useState(0);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);

  const [state, setState] = useState(() => make());

  function make() {
    const s = servicesSync();
    const seed = gameSeed();
    const ctx = buildGameContext(s, { categoryId: params.category, seed });
    const min = type === 'quick' ? 4 : GENERATORS[type].minWords;
    const questions = ctx.pool.length >= min ? generateGame(type, ctx, seed) : [];
    return { questions, seed };
  }

  const again = useCallback(() => {
    setOutcome(null);
    setState(make());
    setRun((r) => r + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = useCallback((o: GameOutcome) => {
    setOutcome(o);
    // Rozetler finishGame içinde değerlendirildi; sonuç oyun bileşeninden gelir.
    announce({ newBadges: o.newBadges, xp: o.xp });
  }, []);

  const header = <Stack.Screen options={{ headerTitle: TITLES[type] }} />;

  if (outcome) {
    return (
      <>
        {header}
        <GameResult outcome={outcome} onAgain={again} />
      </>
    );
  }
  if (state.questions.length === 0) {
    return (
      <Screen scroll={false} edges={['bottom']}>
        {header}
        <EmptyState icon="game-controller-outline" title={TITLES[type]} body={tr.games.notEnoughWords} action={{ label: tr.common.back, onPress: () => router.back() }} />
      </Screen>
    );
  }
  return (
    <>
      {header}
      {type === 'match' ? (
        <MatchGame key={run} rounds={state.questions as MatchQuestion[]} seed={state.seed} onFinish={finish} />
      ) : type === 'complete' ? (
        <CompleteGame key={run} questions={state.questions as CompleteQuestion[]} onFinish={finish} />
      ) : (
        <ChoiceGame key={run} questions={state.questions as ChoiceQuestion[]} timed={type === 'quick'} onFinish={finish} />
      )}
    </>
  );
}
