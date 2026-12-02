import { generateDailyPack, DailyPackInput, MAX_CARDS, MIN_CARDS, selectNewWords, shortExample } from '.';
import { makeDialog, makeSentence, makeWord, makeWords, sensesFor } from '../../tests/fixtures';

function input(over: Partial<DailyPackInput> = {}): DailyPackInput {
  const words = makeWords(40);
  return {
    date: '2026-12-01',
    dailyNewWords: 5,
    newCandidates: words.slice(10),
    dueWords: words.slice(0, 6),
    recentWords: words.slice(0, 10),
    senses: sensesFor(words),
    sentences: [makeSentence(1, ['w0001']), makeSentence(2, ['w0030'])],
    dialogs: [makeDialog(1), makeDialog(2), makeDialog(3)],
    completedDialogIds: [],
    distractorMeanings: words.map((w) => w.meaningTr),
    ...over,
  };
}

describe('generateDailyPack (PLAN 5.1)', () => {
  it('aynı gün ve aynı girdi için her zaman aynı paketi üretir', () => {
    expect(generateDailyPack(input())).toEqual(generateDailyPack(input()));
  });

  it('farklı günlerde farklı karıştırma üretir', () => {
    const a = generateDailyPack(input({ date: '2026-12-01' }));
    const b = generateDailyPack(input({ date: '2026-12-02' }));
    expect(JSON.stringify(a.cards)).not.toEqual(JSON.stringify(b.cards));
  });

  it('daily_new_words kadar yeni kelimeyi sıklık sırasıyla seçer', () => {
    const p = generateDailyPack(input());
    expect(p.newWordIds).toEqual(['w0011', 'w0012', 'w0013', 'w0014', 'w0015']);
  });

  it('en fazla 20 tekrar kelimesi alır', () => {
    const p = generateDailyPack(input({ dueWords: makeWords(30, 100) }));
    expect(p.reviewWordIds).toHaveLength(20);
  });

  it('widget için 8–12 kart üretir; kartlarda gerekli alanlar var', () => {
    const p = generateDailyPack(input());
    expect(p.cards.length).toBeGreaterThanOrEqual(MIN_CARDS);
    expect(p.cards.length).toBeLessThanOrEqual(MAX_CARDS);
    for (const c of p.cards) {
      expect(c.headword).toBeTruthy();
      expect(c.trPronunciation).toBeTruthy();
      expect(c.meaningTr).toBeTruthy();
    }
    expect(p.cards.some((c) => c.quiz)).toBe(true);
  });

  it('mini sorunun doğru şıkkı kelimenin anlamıdır', () => {
    const p = generateDailyPack(input());
    for (const c of p.cards.filter((x) => x.quiz)) {
      expect(c.quiz!.options[c.quiz!.answerIndex]).toBe(c.meaningTr);
      expect(c.quiz!.options[1 - c.quiz!.answerIndex]).not.toBe(c.meaningTr);
    }
  });

  it('az kelime varsa son öğrenilenlerle, o da yetmezse döngüyle 8 karta tamamlar', () => {
    const p = generateDailyPack(input({ newCandidates: makeWords(2, 200), dueWords: [], recentWords: [] }));
    expect(p.cards).toHaveLength(MIN_CARDS);
    const p2 = generateDailyPack(input({ newCandidates: [], dueWords: [], recentWords: [] }));
    expect(p2.cards).toHaveLength(0);
  });

  it('günün cümlesini bugünün kelimelerinden seçer', () => {
    const p = generateDailyPack(input({ dueWords: [makeWord(1)] }));
    expect(p.sentenceId).toBe('s1');
  });

  it('tamamlanmamış diyalogları tercih eder', () => {
    const p = generateDailyPack(input({ completedDialogIds: ['d1', 'd2'] }));
    expect(p.dialogId).toBe('d3');
  });
});

describe('selectNewWords', () => {
  it('odak kategorilerden dönüşümlü seçer', () => {
    const words = makeWords(12);
    const picked = selectNewWords(words, 4, ['c1', 'c2']);
    expect(picked.map((w) => w.categoryId)).toEqual(['c1', 'c2', 'c1', 'c2']);
  });
  it('odak yetmezse genel listeden tamamlar', () => {
    const words = makeWords(6);
    const picked = selectNewWords(words, 4, ['c0']);
    expect(picked).toHaveLength(4);
  });
});

describe('shortExample', () => {
  it('en kısa örneği seçer ve uzunları kısaltır', () => {
    const w = makeWord(1);
    const long = 'x'.repeat(100);
    expect(shortExample(w, [{ id: 'a', wordId: w.id, meaningTr: '', exampleEn: long, exampleTr: '', order: 1 }])).toHaveLength(70);
    expect(shortExample(w, [])).toBe('');
  });
});
