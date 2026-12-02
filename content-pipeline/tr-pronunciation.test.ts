import { toTrPronunciation, tokenizeIpa } from './tr-pronunciation';

// PLAN 4.3: girdi ABD IPA'sı, çıktı heceli ve vurgulu hecesi BÜYÜK harfli Türkçe okunuş.
const CASES: [headword: string, ipa: string, expected: string][] = [
  ['think', 'θɪŋk', 'tink'],
  ['this', 'ðɪs', 'dis'],
  ['cat', 'kæt', 'ket'],
  ['cup', 'kʌp', 'kap'],
  ['about', 'əˈbaʊt', 'ı-BAUT'],
  ['bird', 'bɝd', 'börd'],
  ['water', 'ˈwɔtɚ', 'VO-tır'],
  ['shop', 'ʃɑp', 'şap'],
  ['chair', 'tʃɛɹ', 'çeır'],
  ['job', 'dʒɑb', 'cab'],
  ['sing', 'sɪŋ', 'sing'],
  ['see', 'siː', 'sii'],
  ['food', 'fuːd', 'fuud'],
  ['day', 'deɪ', 'dey'],
  ['go', 'ɡoʊ', 'gou'],
  ['converse', 'kənˈvɝs', 'kın-VÖRS'],
  ['now', 'naʊ', 'nav'],
  ['house', 'haʊs', 'haus'],
  ['hello', 'həˈloʊ', 'hı-LOU'],
  ['family', 'ˈfæməli', 'FE-mı-li'],
  ['apple', 'ˈæpəl', 'E-pıl'],
  ['teacher', 'ˈtiːtʃɚ', 'Tİİ-çır'],
  ['yes', 'jɛs', 'yes'],
  ['boy', 'bɔɪ', 'boy'],
  ['thanks', 'θæŋks', 'tenks'],
  ['orange', 'ˈɔɹɪndʒ', 'O-rinc'],
  ['computer', 'kəmˈpjuːtɚ', 'kım-PYUU-tır'],
  ['breakfast', 'ˈbɹɛkfəst', 'BREK-fıst'],
  ['vision', 'ˈvɪʒən', 'Vİ-jın'],
  ['good', 'ɡʊd', 'gud'],
  ['morning', 'ˈmɔɹnɪŋ', 'MOR-ning'],
  ['banana', 'bəˈnænə', 'bı-NE-nı'],
  ['mother', 'ˈmʌðɚ', 'MA-dır'],
  ['eight', 'eɪt', 'eyt'],
  ['hungry', 'ˈhʌŋɡɹi', 'HAN-gri'],
];

describe('toTrPronunciation', () => {
  it.each(CASES)('%s /%s/ -> %s', (headword, ipa, expected) => {
    expect(toTrPronunciation(ipa, headword, {})).toBe(expected);
  });

  it('slash ve köşeli parantezleri yok sayar', () => {
    expect(toTrPronunciation('/kæt/', 'cat', {})).toBe('ket');
    expect(toTrPronunciation('[kæt]', 'cat', {})).toBe('ket');
  });

  it('bağ çizgili afrikatları (t͡ʃ) tek ses sayar', () => {
    expect(toTrPronunciation('t͡ʃɛɹ', 'chair', {})).toBe('çeır');
  });

  it('istisna sözlüğü kurala üstün gelir', () => {
    expect(toTrPronunciation('ˈkɝnəl', 'colonel', { colonel: 'KÖR-nıl' })).toBe('KÖR-nıl');
  });

  it('ikincil vurguyu büyük harf yapmaz', () => {
    expect(toTrPronunciation('ˌʌndɚˈstænd', 'understand', {})).toBe('an-dır-STEND');
  });

  it('tanınmayan sembolde hata fırlatır', () => {
    expect(() => tokenizeIpa('k☃t')).toThrow(/Bilinmeyen IPA/);
  });
});
