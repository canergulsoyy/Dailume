import { Rng, shuffle } from '../../core/random';
import { GameContext, MatchQuestion, QuestionGenerator } from '../types';

export const PAIRS_PER_ROUND = 5;

/** Eşleştirme: 5+5 kart (İngilizce–Türkçe). Her "soru" bir turdur. */
export const matchGenerator: QuestionGenerator<MatchQuestion> = {
  type: 'match',
  minWords: PAIRS_PER_ROUND,
  generate(ctx: GameContext, count: number, rng: Rng) {
    const rounds: MatchQuestion[] = [];
    const used = new Set<string>();
    const source = ctx.pool.length >= PAIRS_PER_ROUND ? ctx.pool : [...ctx.pool, ...shuffle(ctx.allWords, rng)];
    for (let r = 0; r < count; r++) {
      const pairs: MatchQuestion['pairs'] = [];
      const meanings = new Set<string>();
      for (const w of source) {
        if (pairs.length >= PAIRS_PER_ROUND) break;
        if (used.has(w.id) || meanings.has(w.meaningTr)) continue;
        used.add(w.id);
        meanings.add(w.meaningTr);
        pairs.push({ wordId: w.id, en: w.headword, tr: w.meaningTr });
      }
      if (pairs.length < PAIRS_PER_ROUND) break;
      rounds.push({ type: 'match', pairs });
    }
    return rounds;
  },
};
