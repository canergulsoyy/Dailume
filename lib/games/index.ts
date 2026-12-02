import { addDays, DayKey } from '../core/date';
import { createRng, Rng, shuffle } from '../core/random';
import { Word } from '../core/types';
import { completeGenerator } from './generators/complete';
import { gapGenerator } from './generators/gap';
import { listenGenerator, meaningGenerator } from './generators/listen';
import { matchGenerator } from './generators/match';
import { ChoiceQuestion, GameContext, GameType, Question, QuestionGenerator } from './types';

export * from './types';
export { isCorrectOrder } from './generators/complete';

export const GENERATORS: Record<Exclude<GameType, 'quick'>, QuestionGenerator> = {
  match: matchGenerator,
  gap: gapGenerator,
  listen: listenGenerator,
  complete: completeGenerator,
};

export const QUESTIONS_PER_GAME: Record<GameType, number> = {
  match: 3, // 3 tur x 5 çift, toplam 60 sn
  gap: 10,
  listen: 10,
  complete: 6,
  quick: 5,
};

export const MATCH_SECONDS = 60;
export const MATCH_PENALTY_SECONDS = 2;
export const QUICK_SECONDS = 60;

/** Hızlı alıştırma: 5 soruluk karışık mini tur (anlam, boşluk, dinle). */
export function generateQuick(ctx: GameContext, rng: Rng): ChoiceQuestion[] {
  const gens = [meaningGenerator, gapGenerator, listenGenerator];
  const out: ChoiceQuestion[] = [];
  const used = new Set<string>();
  let i = 0;
  let guard = 0;
  while (out.length < QUESTIONS_PER_GAME.quick && guard < 30) {
    guard++;
    const gen = gens[i % gens.length];
    i++;
    const pool = ctx.pool.filter((w) => !used.has(w.id));
    const [q] = gen.generate({ ...ctx, pool }, 1, rng) as ChoiceQuestion[];
    if (q) {
      used.add(q.wordId);
      out.push(q);
    } else if (pool.length === 0) break;
  }
  return out;
}

export function generateGame(type: GameType, ctx: GameContext, seed: string): Question[] {
  const rng = createRng(seed);
  if (type === 'quick') return generateQuick(ctx, rng);
  const gen = GENERATORS[type];
  return gen.generate(ctx, QUESTIONS_PER_GAME[type], rng);
}

/**
 * Oyun kelimeleri öncelik sırası (PLAN 5.7):
 * zamanı gelmiş tekrarlar -> son 7 günde öğrenilenler -> seçili kategori.
 */
export function selectGameWords(input: {
  due: Word[];
  recent: { word: Word; firstSeen: DayKey }[];
  category: Word[];
  today: DayKey;
  limit: number;
  rng: Rng;
}): Word[] {
  const since = addDays(input.today, -7);
  const recent = input.recent.filter((r) => r.firstSeen >= since).map((r) => r.word);
  const out: Word[] = [];
  const seen = new Set<string>();
  for (const list of [input.due, shuffle(recent, input.rng), shuffle(input.category, input.rng)]) {
    for (const w of list) {
      if (out.length >= input.limit) return out;
      if (seen.has(w.id)) continue;
      seen.add(w.id);
      out.push(w);
    }
  }
  return out;
}

/** Oyun sonucundan XP (PLAN 5.9: oyun doğru cevabı 2 XP). */
export function gameXp(correct: number): number {
  return correct * 2;
}

/** Eşleştirme skoru: doğru eşleşme 10 puan x kombo çarpanı (en fazla 5). */
export function matchPoints(combo: number): number {
  return 10 * Math.min(5, Math.max(1, combo));
}
