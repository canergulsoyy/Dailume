import { createRng } from '../core/random';
import { makeSentence, makeWord, makeWords, sensesFor } from '../../tests/fixtures';
import { pickDistractors } from './distractors';
import { blankOut } from './generators/gap';
import { isCorrectOrder } from './generators/complete';
import { ChoiceQuestion, CompleteQuestion, GameContext, generateGame, MatchQuestion, selectGameWords } from '.';

const words = makeWords(30);
const ctx: GameContext = {
  pool: words.slice(0, 15),
  allWords: words,
  senses: sensesFor(words),
  sentences: [
    makeSentence(1, ['w0001'], 'I drink tea every morning.'),
    { ...makeSentence(2, ['w0002'], 'Yesterday I went home.'), altEn: ['I went home yesterday.'] },
  ],
};

describe('oyun üreticileri (PLAN 5.7)', () => {
  it('eşleştirme: 5 çift, kelimeler tekrar etmez', () => {
    const rounds = generateGame('match', ctx, 'seed') as MatchQuestion[];
    expect(rounds.length).toBeGreaterThan(0);
    for (const r of rounds) expect(r.pairs).toHaveLength(5);
    const ids = rounds.flatMap((r) => r.pairs.map((p) => p.wordId));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('boşluk doldurma: 4 şık, doğru cevap kelime, cümlede boşluk var', () => {
    const qs = generateGame('gap', ctx, 'seed') as ChoiceQuestion[];
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.prompt).toContain('___');
      const w = words.find((x) => x.id === q.wordId)!;
      expect(q.options[q.answerIndex]).toBe(w.headword);
    }
  });

  it('çeldiriciler aynı sözcük türü ve seviyeden seçilir', () => {
    const target = makeWord(1, { pos: 'verb', level: 'A1' });
    const pool = [
      ...makeWords(5, 100).map((w) => ({ ...w, pos: 'verb' as const, level: 'A1' as const })),
      ...makeWords(5, 200).map((w) => ({ ...w, pos: 'noun' as const, level: 'A1' as const })),
    ];
    const d = pickDistractors(target, pool, 3, createRng(1));
    expect(d.every((w) => w.pos === 'verb' && w.level === 'A1')).toBe(true);
  });

  it('dinle-bul: ses (veya TTS yedeği) için kelime, 4 yazılı şık', () => {
    const qs = generateGame('listen', ctx, 'seed') as ChoiceQuestion[];
    for (const q of qs) {
      expect(q.options).toHaveLength(4);
      expect(q.options[q.answerIndex]).toBe(q.prompt);
    }
  });

  it('cümle tamamlama: karışık bloklar, birden fazla doğru sıra', () => {
    const qs = generateGame('complete', ctx, 'seed') as CompleteQuestion[];
    expect(qs).toHaveLength(2);
    const q = qs.find((x) => x.sentenceId === 's2')!;
    expect(q.blocks.map((b) => b.text).join(' ')).not.toBe('Yesterday I went home.');
    expect(isCorrectOrder(['Yesterday', 'I', 'went', 'home.'], q.accepted)).toBe(true);
    expect(isCorrectOrder(['I', 'went', 'home', 'yesterday.'], q.accepted)).toBe(true);
    expect(isCorrectOrder(['home', 'I', 'went', 'yesterday.'], q.accepted)).toBe(false);
  });

  it('hızlı alıştırma: 5 karışık soru, kelime tekrar etmez', () => {
    const qs = generateGame('quick', ctx, 'seed') as ChoiceQuestion[];
    expect(qs).toHaveLength(5);
    expect(new Set(qs.map((q) => q.wordId)).size).toBe(5);
    expect(new Set(qs.map((q) => q.type)).size).toBeGreaterThan(1);
  });

  it('aynı seed aynı oyunu üretir', () => {
    expect(generateGame('gap', ctx, 'x')).toEqual(generateGame('gap', ctx, 'x'));
  });
});

describe('blankOut', () => {
  it('basit çekimleri de bulur', () => {
    expect(blankOut('She walks to school.', 'walk')).toBe('She ___ to school.');
    expect(blankOut('No match here.', 'walk')).toBeNull();
  });
});

describe('selectGameWords', () => {
  it('öncelik: zamanı gelenler -> son 7 gün -> kategori', () => {
    const due = makeWords(2, 1);
    const recent = makeWords(2, 10).map((w) => ({ word: w, firstSeen: '2026-11-30' }));
    const old = makeWords(1, 20).map((w) => ({ word: w, firstSeen: '2026-10-01' }));
    const cat = makeWords(3, 30);
    const out = selectGameWords({ due, recent: [...recent, ...old], category: cat, today: '2026-12-01', limit: 5, rng: createRng(1) });
    expect(out.slice(0, 2).map((w) => w.id)).toEqual(due.map((w) => w.id));
    expect(new Set(out.slice(2, 4).map((w) => w.id))).toEqual(new Set(recent.map((r) => r.word.id)));
    expect(out.map((w) => w.id)).not.toContain(old[0].word.id);
  });
});
