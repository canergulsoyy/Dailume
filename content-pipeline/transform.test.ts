import { findWordIds, sentencePronunciation, slugify, transform } from './transform';
import type { Sources } from './load';

const baseWord = {
  id: null,
  pos: 'noun' as const,
  level: 'preA1' as const,
  category: 'cat-a',
  ipa_uk: 'x',
  meaning_en: 'm',
  example_en: 'e',
  example_tr: 't',
  notes_tr: null,
  tr_pronunciation: null,
};

function src(over: Partial<Sources> = {}): Sources {
  return {
    categories: [{ id: 'cat-a', slug: 'a', name_tr: 'A', icon: 'i', color: '#000000', order: 1, level_min: 'preA1' }],
    words: [
      { ...baseWord, headword: 'cat', ipa_us: 'kæt', meaning_tr: 'kedi', status: 'approved' },
      { ...baseWord, headword: 'water', ipa_us: 'ˈwɔtɚ', meaning_tr: 'su', status: 'draft' },
    ],
    pendingWords: [],
    senses: [],
    sentences: [{ id: 's1', text_en: 'The cat drinks water.', text_tr: 'Kedi su içer.', level: 'preA1', alt_en: null, status: 'approved' }],
    dialogs: [],
    badges: [],
    overrides: {},
    functionWords: { the: 'dı' },
    issues: [],
    ...over,
  } as Sources;
}

describe('içerik dönüştürme', () => {
  it('yalnızca onaylı kayıtları alır; --include-drafts ile taslakları da', () => {
    expect(transform(src(), { includeDrafts: false, audioFiles: new Set() }).rows.words.map((w) => w.id)).toEqual(['cat']);
    expect(transform(src(), { includeDrafts: true, audioFiles: new Set() }).rows.words).toHaveLength(2);
  });

  it('okunuşu IPA\'dan üretir ve ses yolunu yalnızca dosya varsa yazar', () => {
    const r = transform(src(), { includeDrafts: true, audioFiles: new Set(['words/cat_us.m4a']) });
    const cat = r.rows.words.find((w) => w.id === 'cat')!;
    expect(cat.trPronunciation).toBe('ket');
    expect(cat.audioUs).toBe('words/cat_us.m4a');
    expect(cat.audioUk).toBeNull();
  });

  it('yinelenen kimlik ve bilinmeyen kategori hata verir', () => {
    const s = src({
      words: [
        { ...baseWord, headword: 'cat', ipa_us: 'kæt', meaning_tr: 'kedi', status: 'approved' },
        { ...baseWord, headword: 'Cat', ipa_us: 'kæt', meaning_tr: 'kedi', status: 'approved', category: 'cat-x' },
      ] as Sources['words'],
    });
    const msgs = transform(s, { includeDrafts: false, audioFiles: new Set() }).issues.map((i) => i.message);
    expect(msgs.some((m) => m.includes('yinelenen'))).toBe(true);
    expect(msgs.some((m) => m.includes('bilinmeyen kategori'))).toBe(true);
  });

  it('cümledeki kelimeleri bulur; kısa kelimelerde yanlış çoğul eşleşmesi yok', () => {
    const entries = [
      { id: 'i', headword: 'I' },
      { id: 'cat', headword: 'cat' },
    ];
    expect(findWordIds('This is my cats.', entries)).toEqual(['cat']);
  });

  it('cümle okunuşu sözlük ve fonksiyon kelimelerini kullanır, noktalamayı korur', () => {
    const lex = new Map([['water', 'VO-tır']]);
    expect(sentencePronunciation('The water!', lex, { the: 'dı' })).toBe('dı VO-tır!');
  });

  it('slugify', () => {
    expect(slugify("o'clock")).toBe('oclock');
    expect(slugify('thank you')).toBe('thank-you');
  });
});
