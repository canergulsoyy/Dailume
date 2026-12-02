import { Rng, shuffle } from '../core/random';
import { levelIndex, Word } from '../core/types';

/**
 * Çeldirici seçimi (PLAN 5.7: aynı sözcük türü ve seviyeden).
 * Önce aynı tür + aynı seviye, sonra aynı tür + yakın seviye, sonra herhangi biri.
 */
export function pickDistractors(target: Word, all: Word[], count: number, rng: Rng, key: (w: Word) => string = (w) => w.headword): Word[] {
  const targetKey = key(target).toLowerCase();
  const seen = new Set([targetKey]);
  const candidates = all.filter((w) => w.id !== target.id);
  const tiers = [
    candidates.filter((w) => w.pos === target.pos && w.level === target.level),
    candidates.filter((w) => w.pos === target.pos && Math.abs(levelIndex(w.level) - levelIndex(target.level)) <= 1),
    candidates.filter((w) => w.pos === target.pos),
    candidates,
  ];
  const out: Word[] = [];
  for (const tier of tiers) {
    for (const w of shuffle(tier, rng)) {
      if (out.length >= count) return out;
      const k = key(w).toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(w);
    }
  }
  return out;
}

/** Doğru cevabı rastgele konuma yerleştirir. */
export function placeAnswer(answer: string, distractors: string[], rng: Rng): { options: string[]; answerIndex: number } {
  const options = shuffle([answer, ...distractors], rng);
  return { options, answerIndex: options.indexOf(answer) };
}
