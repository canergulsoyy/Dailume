import { Rng } from '../../core/random';
import { Word, WordSense } from '../../core/types';
import { pickDistractors, placeAnswer } from '../distractors';
import { ChoiceQuestion, GameContext, QuestionGenerator } from '../types';

export const BLANK = '___';

/** Cümlede kelimeyi (ve basit çekimlerini) boşlukla değiştirir. Bulamazsa null. */
export function blankOut(sentence: string, headword: string): string | null {
  const escaped = headword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${escaped}(s|es|ed|d|ing)?\\b`, 'i');
  if (!re.test(sentence)) return null;
  return sentence.replace(re, BLANK);
}

function findExample(w: Word, senses: WordSense[] | undefined): { en: string; tr: string } | null {
  for (const s of senses ?? []) {
    if (s.exampleEn && blankOut(s.exampleEn, w.headword)) return { en: s.exampleEn, tr: s.exampleTr };
  }
  return null;
}

/** Boşluk doldurma: cümlede eksik kelime, 4 şık; çeldiriciler aynı tür ve seviyeden. */
export const gapGenerator: QuestionGenerator<ChoiceQuestion> = {
  type: 'gap',
  minWords: 4,
  generate(ctx: GameContext, count: number, rng: Rng) {
    const out: ChoiceQuestion[] = [];
    for (const w of ctx.pool) {
      if (out.length >= count) break;
      const ex = findExample(w, ctx.senses[w.id]);
      if (!ex) continue;
      const distractors = pickDistractors(w, ctx.allWords, 3, rng).map((d) => d.headword);
      if (distractors.length < 3) continue;
      const { options, answerIndex } = placeAnswer(w.headword, distractors, rng);
      out.push({
        type: 'gap',
        wordId: w.id,
        prompt: blankOut(ex.en, w.headword)!,
        hint: ex.tr,
        audio: null,
        options,
        answerIndex,
      });
    }
    return out;
  },
};
