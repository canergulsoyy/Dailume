import { Rng, shuffle } from '../../core/random';
import { Sentence } from '../../core/types';
import { CompleteQuestion, GameContext, QuestionGenerator } from '../types';

export const MIN_TOKENS = 3;
export const MAX_TOKENS = 9;

/** Cümleyi bloklara ayırır; noktalama son kelimeye yapışık kalır ("tea." gibi). */
export function tokenize(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

export function normalizeAnswer(tokens: string[]): string {
  return tokens
    .join(' ')
    .toLowerCase()
    .replace(/[.,!?;:"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Verilen sıra kabul edilen dizilerden biriyle eşleşiyor mu? (aynı kelime blokları birbirinin yerine geçer) */
export function isCorrectOrder(answer: string[], accepted: string[][]): boolean {
  const a = normalizeAnswer(answer);
  return accepted.some((acc) => normalizeAnswer(acc) === a);
}

/** Cümle tamamlama: karışık blokları sıraya diz. Birden fazla doğru sıra desteklenir (sentence.altEn). */
export const completeGenerator: QuestionGenerator<CompleteQuestion> = {
  type: 'complete',
  minWords: 1,
  generate(ctx: GameContext, count: number, rng: Rng) {
    const poolIds = new Set(ctx.pool.map((w) => w.id));
    const fits = (s: Sentence) => {
      const n = tokenize(s.textEn).length;
      return n >= MIN_TOKENS && n <= MAX_TOKENS;
    };
    const related = ctx.sentences.filter((s) => fits(s) && s.wordIds.some((id) => poolIds.has(id)));
    const others = ctx.sentences.filter((s) => fits(s) && !related.includes(s));
    const chosen = [...shuffle(related, rng), ...shuffle(others, rng)].slice(0, count);
    return chosen.map((s) => {
      const tokens = tokenize(s.textEn);
      let blocks = shuffle(tokens.map((text, i) => ({ key: `${i}`, text })), rng);
      // Karışık sıra doğru sırayla aynı çıkarsa bir kez daha karıştır.
      if (blocks.map((b) => b.text).join(' ') === tokens.join(' ')) blocks = [...blocks.slice(1), blocks[0]];
      return {
        type: 'complete' as const,
        sentenceId: s.id,
        wordIds: s.wordIds,
        translationTr: s.textTr,
        blocks,
        accepted: [tokens, ...(s.altEn ?? []).map(tokenize)],
      };
    });
  },
};
