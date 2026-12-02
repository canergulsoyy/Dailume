import { Dialog, PartOfSpeech, Sentence, Word, WordSense } from '../lib/core/types';

export function makeWord(i: number, over: Partial<Word> = {}): Word {
  return {
    id: `w${String(i).padStart(4, '0')}`,
    headword: `word${i}`,
    pos: (['noun', 'verb', 'adjective'] as PartOfSpeech[])[i % 3],
    level: 'preA1',
    categoryId: `c${i % 3}`,
    frequencyRank: i,
    ipaUs: 'wɝd',
    ipaUk: 'wɜːd',
    trPronunciation: 'vörd',
    meaningTr: `anlam${i}`,
    meaningEn: `meaning ${i}`,
    notesTr: null,
    audioUs: null,
    audioUk: null,
    ...over,
  };
}

export function makeWords(n: number, start = 1): Word[] {
  return Array.from({ length: n }, (_, k) => makeWord(start + k));
}

export function sensesFor(words: Word[]): Record<string, WordSense[]> {
  return Object.fromEntries(
    words.map((w) => [
      w.id,
      [{ id: `${w.id}-s1`, wordId: w.id, meaningTr: w.meaningTr, exampleEn: `I like the ${w.headword} a lot.`, exampleTr: `${w.meaningTr} severim.`, order: 1 }],
    ]),
  );
}

export function makeSentence(i: number, wordIds: string[], text = 'I drink tea every morning.'): Sentence {
  return { id: `s${i}`, textEn: text, textTr: 'Her sabah çay içerim.', trPronunciation: '', level: 'preA1', audio: null, wordIds };
}

export function makeDialog(i: number): Dialog {
  return { id: `d${i}`, titleTr: `Diyalog ${i}`, scene: 'cafe', level: 'preA1', categoryId: 'c0', durationSec: 40, audio: null };
}
