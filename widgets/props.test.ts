import { contrastRatio } from '../lib/theme/contrast';
import { buildWidgetProps } from './props';

const card = (i: number) => ({
  wordId: `w${i}`,
  headword: `word${i}`,
  trPronunciation: 'vörd',
  meaningTr: `anlam${i}`,
  exampleEn: 'An example.',
  isNew: true,
  quiz: { question: `word${i} ne demek?`, options: [`anlam${i}`, 'x'] as [string, string], answerIndex: 0 as const },
});

describe('widget props', () => {
  const cards = [card(1), card(2), card(3), card(4)];
  const p = buildWidgetProps({
    card: cards[1],
    cards,
    sentence: { en: 'Hi.', tr: 'Selam.' },
    streak: 3,
    goalPct: 0.456,
    variant: 'word',
    accent: 'ocean',
    useAccent: true,
  });

  it('kart alanları ve derin bağlantı', () => {
    expect(p.headword).toBe('word2');
    expect(p.url).toBe('dailume://word/w2?src=widget');
    expect(p.goalPct).toBe(46);
    expect(p.answered).toBe(-1);
    expect(p.quizOptions).toEqual(['anlam2', 'x']);
  });

  it('büyük boyut için bu karttan başlayan 3 kelime', () => {
    expect(p.topWords.map((t) => t.headword)).toEqual(['word2', 'word3', 'word4']);
  });

  it('widget metinleri hem açık hem koyu modda okunur', () => {
    for (const pal of [p.light, p.dark]) {
      expect(contrastRatio(pal.fg, pal.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(pal.muted, pal.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(pal.accent, pal.bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('kart yoksa boş durum', () => {
    const e = buildWidgetProps({ card: null, cards: [], sentence: null, streak: 0, goalPct: 0, variant: 'word', accent: 'ocean', useAccent: false });
    expect(e.headword).toBe('');
    expect(e.url).toBe('dailume://');
  });
});
