import { applyRecords, parsePsv } from './apply-enrich';
import { checkWord, exampleContains } from './autoapprove';

const good = {
  id: 'borrow',
  headword: 'borrow',
  pos: 'verb',
  level: 'A2',
  category: 'cat-basic-verbs',
  ipa_us: 'ˈbɑɹoʊ',
  ipa_uk: 'ˈbɒrəʊ',
  meaning_tr: 'ödünç almak',
  meaning_en: 'to take something and give it back later',
  example_en: 'Can I borrow your pen?',
  example_tr: 'Kalemini ödünç alabilir miyim?',
  notes_tr: '',
};

describe('otomatik kalite kapısı', () => {
  it('geçerli kelimeyi onaylar', () => {
    expect(checkWord(good)).toEqual({ ok: true, reasons: [] });
  });

  it('boş alan, çözülemeyen IPA, kelimeyi içermeyen örnek ve fazla anlamı yakalar', () => {
    expect(checkWord({ ...good, meaning_tr: '' }).reasons).toContain('meaning_tr boş');
    expect(checkWord({ ...good, ipa_us: 'b☃r' }).reasons.join()).toMatch(/ipa_us/);
    expect(checkWord({ ...good, example_en: 'I like tea.' }).reasons).toContain('örnek kelimeyi içermiyor');
    expect(checkWord({ ...good, meaning_tr: 'a; b; c; d' }).reasons).toContain('3ten fazla anlam');
    expect(checkWord({ ...good, example_en: 'can i borrow your pen' }).reasons.length).toBe(2);
  });

  it('çekimli ve düzensiz biçimleri tanır', () => {
    expect(exampleContains('She went home early.', 'go')).toBe(true);
    expect(exampleContains('The children are playing.', 'child')).toBe(true);
    expect(exampleContains('He studied hard.', 'study')).toBe(true);
    expect(exampleContains('We stopped the car.', 'stop')).toBe(true);
    expect(exampleContains('Please turn left at the bank.', 'turn left')).toBe(true);
  });
});

describe('zenginleştirme dosyası uygulama', () => {
  it('ayrıştırır, yalnız boş alanları doldurur ve pending -> draft yapar', () => {
    const { records, errors } = parsePsv('# yorum\nborrow|ˈbɑɹoʊ|ˈbɒrəʊ|ödünç almak|to take|I borrow it.|Onu ödünç alırım.|\nbozuk|satır');
    expect(errors).toHaveLength(1);
    const rows = [{ id: 'borrow', headword: 'borrow', meaning_tr: 'elle yazılmış', ipa_us: '', status: 'pending' } as Record<string, string>];
    const { applied, unknown } = applyRecords(rows, [...records, { id: 'yok', fields: records[0].fields }]);
    expect(applied).toBe(1);
    expect(unknown).toEqual(['yok']);
    expect(rows[0]).toMatchObject({ meaning_tr: 'elle yazılmış', ipa_us: 'ˈbɑɹoʊ', status: 'draft' });
  });
});
