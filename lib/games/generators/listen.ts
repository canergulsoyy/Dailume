import { Rng } from '../../core/random';
import { pickDistractors, placeAnswer } from '../distractors';
import { ChoiceQuestion, GameContext, QuestionGenerator } from '../types';

/**
 * Dinle-bul: ses çalar, 4 yazılı şık. Ses dosyası yoksa oynatıcı expo-speech'e düşer,
 * bu yüzden ses yolu olmayan kelimeler de kullanılabilir.
 * Çeldiriciler aynı tür ve seviyeden, mümkünse benzer uzunlukta.
 */
export const listenGenerator: QuestionGenerator<ChoiceQuestion> = {
  type: 'listen',
  minWords: 4,
  generate(ctx: GameContext, count: number, rng: Rng) {
    const out: ChoiceQuestion[] = [];
    for (const w of ctx.pool) {
      if (out.length >= count) break;
      const distractors = pickDistractors(w, ctx.allWords, 3, rng).map((d) => d.headword);
      if (distractors.length < 3) continue;
      const { options, answerIndex } = placeAnswer(w.headword, distractors, rng);
      out.push({
        type: 'listen',
        wordId: w.id,
        prompt: w.headword,
        hint: w.meaningTr,
        audio: w.audioUs,
        options,
        answerIndex,
      });
    }
    return out;
  },
};

/** Anlam sorusu: kelime -> 4 Türkçe anlam (hızlı alıştırmada kullanılır). */
export const meaningGenerator: QuestionGenerator<ChoiceQuestion> = {
  type: 'quick',
  minWords: 4,
  generate(ctx: GameContext, count: number, rng: Rng) {
    const out: ChoiceQuestion[] = [];
    for (const w of ctx.pool) {
      if (out.length >= count) break;
      const distractors = pickDistractors(w, ctx.allWords, 3, rng, (x) => x.meaningTr).map((d) => d.meaningTr);
      if (distractors.length < 3) continue;
      const { options, answerIndex } = placeAnswer(w.meaningTr, distractors, rng);
      out.push({
        type: 'meaning',
        wordId: w.id,
        prompt: w.headword,
        hint: w.trPronunciation,
        audio: w.audioUs,
        options,
        answerIndex,
      });
    }
    return out;
  },
};
