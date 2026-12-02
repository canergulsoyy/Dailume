/**
 * IPA (ABD) -> yaklaşık Türkçe okunuş (PLAN 4.3).
 * Kural tabanlıdır; istisnalar overrides.json içinde elle tanımlanır.
 * Çıktı: heceler '-' ile ayrılır, birincil vurgulu hece BÜYÜK harflidir
 * (tek heceli kelimelerde büyük harf kullanılmaz).
 */

type Kind = 'vowel' | 'consonant';
interface Token {
  ipa: string;
  kind: Kind;
}
type Stress = 'primary' | 'secondary' | 'none';
interface Chunk {
  stress: Stress;
  tokens: Token[];
}

// En uzun eşleşme önce gelmeli.
const VOWELS = [
  'eɪ', 'aɪ', 'oʊ', 'aʊ', 'ɔɪ', 'əʊ', 'ɪə', 'eə', 'ʊə',
  'iː', 'uː', 'ɑː', 'ɔː', 'ɜː',
  'i', 'ɪ', 'e', 'ɛ', 'æ', 'a', 'ɑ', 'ɒ', 'ɔ', 'o', 'ʊ', 'u', 'ʌ', 'ə', 'ɚ', 'ɝ', 'ɜ', 'ɐ', 'ᵻ', 'ɘ', 'ɵ',
];
const CONSONANTS = [
  'tʃ', 'dʒ',
  'p', 'b', 't', 'd', 'k', 'ɡ', 'g', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ', 'h', 'x',
  'm', 'n', 'ŋ', 'l', 'ɫ', 'r', 'ɹ', 'ɾ', 'j', 'w', 'ʔ',
];

const VOWEL_MAP: Record<string, string> = {
  'eɪ': 'ey', 'aɪ': 'ay', 'oʊ': 'ou', 'əʊ': 'ou', 'ɔɪ': 'oy',
  'ɪə': 'iı', 'eə': 'eı', 'ʊə': 'uı',
  'iː': 'ii', 'uː': 'uu', 'ɑː': 'a', 'ɔː': 'o', 'ɜː': 'ö',
  i: 'i', ɪ: 'i', e: 'e', ɛ: 'e', æ: 'e', a: 'a', ɑ: 'a', ɒ: 'o', ɔ: 'o', o: 'o',
  ʊ: 'u', u: 'u', ʌ: 'a', ə: 'ı', ɚ: 'ır', ɝ: 'ör', ɜ: 'ö', ɐ: 'a', ᵻ: 'ı', ɘ: 'ı', ɵ: 'o',
};
const CONSONANT_MAP: Record<string, string> = {
  tʃ: 'ç', dʒ: 'c',
  p: 'p', b: 'b', t: 't', d: 'd', k: 'k', ɡ: 'g', g: 'g', f: 'f', v: 'v', θ: 't', ð: 'd',
  s: 's', z: 'z', ʃ: 'ş', ʒ: 'j', h: 'h', x: 'h', m: 'm', n: 'n', l: 'l', ɫ: 'l',
  r: 'r', ɹ: 'r', ɾ: 't', j: 'y', w: 'v', ʔ: '',
};

const STRESS_PRIMARY = 'ˈ';
const STRESS_SECONDARY = 'ˌ';

function normalize(ipa: string): string {
  return ipa
    .trim()
    .replace(/^[/[]|[/\]]$/g, '')
    .replace(/[͜͡]/g, '') // bağ çizgileri
    .replace(/[̩̍]/g, '') // hece belirteçleri (n̩)
    .replace(/[ʰʷ̃ˑ]/g, '')
    .replace(/'/g, STRESS_PRIMARY)
    .replace(/[()]/g, '')
    .replace(/\s+/g, ' ');
}

export function tokenizeIpa(ipa: string): (Token | Stress | 'break')[] {
  const s = normalize(ipa);
  const out: (Token | Stress | 'break')[] = [];
  let i = 0;
  outer: while (i < s.length) {
    const ch = s[i];
    if (ch === STRESS_PRIMARY) { out.push('primary'); i++; continue; }
    if (ch === STRESS_SECONDARY) { out.push('secondary'); i++; continue; }
    if (ch === '.' || ch === ' ' || ch === '-') { out.push('break'); i++; continue; }
    for (const v of VOWELS) {
      if (s.startsWith(v, i)) {
        out.push({ ipa: v, kind: 'vowel' });
        i += v.length;
        if (s[i] === 'ː' && !v.endsWith('ː')) i++; // fazla uzunluk işareti
        continue outer;
      }
    }
    for (const c of CONSONANTS) {
      if (s.startsWith(c, i)) {
        out.push({ ipa: c, kind: 'consonant' });
        i += c.length;
        if (s[i] === 'ː') i++;
        continue outer;
      }
    }
    throw new Error(`Bilinmeyen IPA sembolü "${ch}" (${ipa})`);
  }
  return out;
}

function toChunks(items: (Token | Stress | 'break')[]): Chunk[] {
  const chunks: Chunk[] = [];
  let current: Chunk = { stress: 'none', tokens: [] };
  const flush = () => {
    if (current.tokens.length) chunks.push(current);
  };
  for (const it of items) {
    if (it === 'primary' || it === 'secondary' || it === 'none' || it === 'break') {
      flush();
      current = { stress: it === 'break' ? 'none' : it, tokens: [] };
    } else {
      current.tokens.push(it);
    }
  }
  flush();
  return chunks;
}

interface Syllable {
  tokens: Token[];
  stress: Stress;
}

/** Parça içinde: tek ünsüz sonraki heceye, iki ve fazlası bölünür (ilk ünsüz önceki hecede kalır). */
function syllabifyChunk(chunk: Chunk): Syllable[] {
  const vowelIdx = chunk.tokens.map((t, i) => (t.kind === 'vowel' ? i : -1)).filter((i) => i >= 0);
  if (vowelIdx.length === 0) return [{ tokens: chunk.tokens, stress: 'none' }];
  const boundaries: number[] = [0];
  for (let k = 1; k < vowelIdx.length; k++) {
    const prev = vowelIdx[k - 1];
    const next = vowelIdx[k];
    const between = next - prev - 1;
    boundaries.push(between <= 1 ? prev + 1 : prev + 2);
  }
  boundaries.push(chunk.tokens.length);
  const syl: Syllable[] = [];
  for (let k = 0; k < boundaries.length - 1; k++) {
    syl.push({
      tokens: chunk.tokens.slice(boundaries[k], boundaries[k + 1]),
      stress: k === 0 ? chunk.stress : 'none',
    });
  }
  return syl;
}

function syllabify(chunks: Chunk[]): Syllable[] {
  const result: Syllable[] = [];
  for (const chunk of chunks) {
    for (const s of syllabifyChunk(chunk)) {
      const hasVowel = s.tokens.some((t) => t.kind === 'vowel');
      if (!hasVowel && result.length > 0) {
        result[result.length - 1].tokens.push(...s.tokens);
      } else if (result.length > 0 && !result[result.length - 1].tokens.some((t) => t.kind === 'vowel')) {
        const prev = result.pop()!;
        result.push({ tokens: [...prev.tokens, ...s.tokens], stress: s.stress === 'none' ? prev.stress : s.stress });
      } else {
        result.push(s);
      }
    }
  }
  return result;
}

function renderSyllables(syllables: Syllable[]): string[] {
  const flat = syllables.flatMap((s, si) => s.tokens.map((t, ti) => ({ t, si, ti })));
  const parts: string[] = syllables.map(() => '');
  flat.forEach(({ t, si, ti }, idx) => {
    const next = flat[idx + 1]?.t;
    const nextInSameSyllable = next && flat[idx + 1].si === si;
    let out: string;
    if (t.kind === 'vowel') {
      out = VOWEL_MAP[t.ipa];
      // aʊ: ünsüz önünde "au", sonda/ünlü önünde "av" (about -> ı-BAUT, now -> nav)
      if (t.ipa === 'aʊ') out = next && next.kind === 'consonant' ? 'au' : 'av';
      // ɛ/e + hece sonu r: "eı" (chair -> çeır)
      if ((t.ipa === 'ɛ' || t.ipa === 'e') && next && nextInSameSyllable && (next.ipa === 'ɹ' || next.ipa === 'r')) {
        out = 'eı';
      }
    } else {
      out = CONSONANT_MAP[t.ipa];
      if (t.ipa === 'ŋ') out = next && (next.ipa === 'k' || next.ipa === 'ɡ' || next.ipa === 'g') ? 'n' : 'ng';
      // ɝ/ɚ zaten r içerir; ardından gelen r tekrar yazılmaz.
      const prev = ti > 0 ? syllables[si].tokens[ti - 1] : undefined;
      if ((t.ipa === 'ɹ' || t.ipa === 'r') && prev && (prev.ipa === 'ɝ' || prev.ipa === 'ɚ')) out = '';
    }
    parts[si] += out;
  });
  return parts;
}

export type Overrides = Record<string, string>;

export function toTrPronunciation(ipa: string, headword: string, overrides: Overrides): string {
  const key = headword.trim().toLowerCase();
  if (overrides[key]) return overrides[key];
  const syllables = syllabify(toChunks(tokenizeIpa(ipa)));
  const parts = renderSyllables(syllables);
  if (parts.length === 1) return parts[0];
  return parts
    .map((p, i) => (syllables[i].stress === 'primary' ? p.toLocaleUpperCase('tr-TR') : p))
    .join('-');
}

/** Çok kelimeli ifadeler: her kelime ayrı çevrilir. */
export function phraseToTrPronunciation(ipa: string, phrase: string, overrides: Overrides): string {
  const key = phrase.trim().toLowerCase();
  if (overrides[key]) return overrides[key];
  return ipa
    .split(/\s+/)
    .filter(Boolean)
    .map((part, i) => toTrPronunciation(part, `${phrase}#${i}`, overrides))
    .join(' ');
}
