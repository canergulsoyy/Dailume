import { levelIndex, CefrLevel } from '../lib/core/types';
import type { Issue, Sources } from './load';
import { Overrides, phraseToTrPronunciation, toTrPronunciation } from './tr-pronunciation';

/**
 * Kaynak kayıtları -> content.db satırları. Saf fonksiyon (dosya sistemi yok); testlidir.
 *
 * - Kelime kimliği: verilmemişse headword'den türetilir (sürümler arası sabit kalır).
 * - frequency_rank: dosya sırası, kategoriler arasında dönüşümlü (çeşitlilik için).
 * - Türkçe okunuş: IPA'dan kural tabanlı + overrides.json.
 * - Ses yolları yalnızca dosya gerçekten varsa yazılır; yoksa uygulama TTS yedeğine düşer.
 */

export function slugify(headword: string): string {
  return headword
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const audioPath = {
  word: (id: string, accent: 'us' | 'uk') => `words/${id}_${accent}.m4a`,
  sentence: (id: string) => `sentences/${id}.m4a`,
  dialogLine: (dialogId: string, order: number) => `dialogs/${dialogId}/${String(order).padStart(2, '0')}.m4a`,
  dialog: (dialogId: string) => `dialogs/${dialogId}/full.m4a`,
};

export interface BuildOptions {
  includeDrafts: boolean;
  audioFiles: Set<string>;
}

const keep = (status: string, o: BuildOptions) => status === 'approved' || o.includeDrafts;

/** Cümle metnini sözlük + fonksiyon kelimeleriyle yaklaşık Türkçe okunuşa çevirir. */
export function sentencePronunciation(
  text: string,
  lexicon: Map<string, string>,
  functionWords: Record<string, string>,
): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      const lead = raw.match(/^[^A-Za-z']*/)?.[0] ?? '';
      const trail = raw.match(/[^A-Za-z']*$/)?.[0] ?? '';
      const core = raw.slice(lead.length, raw.length - trail.length);
      const key = core.toLowerCase();
      const pron =
        functionWords[key] ??
        lexicon.get(key) ??
        lexicon.get(key.replace(/s$/, '')) ??
        lexicon.get(key.replace(/es$/, '')) ??
        core;
      return `${lead}${pron}${trail}`;
    })
    .join(' ');
}

/** Cümledeki sözlük kelimelerini bulur (çok kelimeli kalıplar dahil). */
export function findWordIds(text: string, entries: { id: string; headword: string }[]): string[] {
  const lower = ` ${text.toLowerCase().replace(/[.,!?;:]/g, ' ')} `;
  const ids: string[] = [];
  for (const e of entries) {
    const h = e.headword.toLowerCase();
    // Kısa kelimelerde çoğul eki yanlış eşleşme üretir ("I" + "s" = "is").
    const forms = h.length >= 3 ? [h, `${h}s`, `${h}es`] : [h];
    if (forms.some((f) => lower.includes(` ${f} `))) ids.push(e.id);
  }
  return ids;
}

export function transform(src: Sources, o: BuildOptions) {
  const issues: Issue[] = [];
  const categoryIds = new Set(src.categories.map((c) => c.id));
  const categoryLevel = new Map(src.categories.map((c) => [c.id, c.level_min as CefrLevel]));
  const overrides: Overrides = src.overrides;

  // --- Kelimeler ---
  const wordsKept = src.words.filter((w) => keep(w.status, o));
  const ids = new Set<string>();
  const byCategory = new Map<string, number>();
  const withIds = wordsKept.map((w, i) => {
    const id = w.id ?? slugify(w.headword);
    if (ids.has(id)) issues.push({ file: 'words.csv', row: w.headword, message: `yinelenen kimlik: ${id}` });
    ids.add(id);
    if (!categoryIds.has(w.category)) issues.push({ file: 'words.csv', row: w.headword, message: `bilinmeyen kategori: ${w.category}` });
    const catMin = categoryLevel.get(w.category);
    if (catMin && levelIndex(w.level) < levelIndex(catMin)) {
      issues.push({ file: 'words.csv', row: w.headword, message: `seviye (${w.level}) kategori alt sınırının (${catMin}) altında` });
    }
    const nth = byCategory.get(w.category) ?? 0;
    byCategory.set(w.category, nth + 1);
    return { w, id, nth, fileIndex: i };
  });
  // Dönüşümlü sıra: her seviye içinde kategorilerin n. kelimeleri yan yana gelir.
  const ordered = [...withIds].sort(
    (a, b) => levelIndex(a.w.level) - levelIndex(b.w.level) || a.nth - b.nth || a.fileIndex - b.fileIndex,
  );

  let pronErrors = 0;
  const wordRows = ordered.map((x, rank) => {
    const { w, id } = x;
    let tr = w.tr_pronunciation;
    if (!tr) {
      try {
        tr =
          w.pos === 'phrase' || w.headword.includes(' ')
            ? phraseToTrPronunciation(w.ipa_us, w.headword, overrides)
            : toTrPronunciation(w.ipa_us, w.headword, overrides);
      } catch (e) {
        pronErrors++;
        issues.push({ file: 'words.csv', row: w.headword, message: (e as Error).message });
        tr = w.headword;
      }
    }
    const us = audioPath.word(id, 'us');
    const uk = audioPath.word(id, 'uk');
    return {
      id,
      headword: w.headword,
      pos: w.pos,
      level: w.level,
      categoryId: w.category,
      frequencyRank: rank + 1,
      ipaUs: w.ipa_us,
      ipaUk: w.ipa_uk,
      trPronunciation: tr,
      meaningTr: w.meaning_tr.split(';').map((s) => s.trim()).join('; '),
      meaningEn: w.meaning_en,
      notesTr: w.notes_tr,
      audioUs: o.audioFiles.has(us) ? us : null,
      audioUk: o.audioFiles.has(uk) ? uk : null,
    };
  });
  const wordIdSet = new Set(wordRows.map((w) => w.id));

  // --- Anlamlar (1. anlam words.csv'den) ---
  const senseRows = [
    ...withIds.map(({ w, id }) => ({
      id: `${id}-1`,
      wordId: id,
      meaningTr: w.meaning_tr.split(';')[0].trim(),
      exampleEn: w.example_en,
      exampleTr: w.example_tr,
      order: 1,
    })),
    ...src.senses
      .filter((s) => keep(s.status, o))
      .filter((s) => {
        if (!wordIdSet.has(s.word_id)) {
          issues.push({ file: 'senses.csv', row: s.word_id, message: 'bilinmeyen kelime kimliği' });
          return false;
        }
        return true;
      })
      .map((s) => ({
        id: `${s.word_id}-${s.order}`,
        wordId: s.word_id,
        meaningTr: s.meaning_tr,
        exampleEn: s.example_en,
        exampleTr: s.example_tr,
        order: s.order,
      })),
  ];

  // --- Cümleler ---
  // Okunuş olduğu gibi kullanılır (vurgulu hece büyük harf kalır).
  const lexicon = new Map(wordRows.map((w) => [w.headword.toLowerCase(), w.trPronunciation]));
  const entries = wordRows.map((w) => ({ id: w.id, headword: w.headword }));
  const sentenceIds = new Set<string>();
  const sentenceRows = src.sentences
    .filter((s) => keep(s.status, o))
    .map((s) => {
      if (sentenceIds.has(s.id)) issues.push({ file: 'sentences.csv', row: s.id, message: 'yinelenen kimlik' });
      sentenceIds.add(s.id);
      const a = audioPath.sentence(s.id);
      return {
        id: s.id,
        textEn: s.text_en,
        textTr: s.text_tr,
        trPronunciation: sentencePronunciation(s.text_en, lexicon, src.functionWords),
        level: s.level,
        audio: o.audioFiles.has(a) ? a : null,
        wordIds: JSON.stringify(findWordIds(s.text_en, entries)),
        altEn: s.alt_en ? JSON.stringify(s.alt_en.split('|').map((x) => x.trim())) : null,
      };
    });

  // --- Diyaloglar ---
  const dialogsKept = src.dialogs.filter((d) => keep(d.status, o));
  const dialogRows = dialogsKept.map((d) => {
    if (!categoryIds.has(d.category)) issues.push({ file: `dialogs/${d.id}`, row: d.id, message: `bilinmeyen kategori: ${d.category}` });
    const full = audioPath.dialog(d.id);
    const words = d.lines.reduce((n, l) => n + l.en.split(/\s+/).length, 0);
    return {
      id: d.id,
      titleTr: d.title_tr,
      scene: d.scene,
      level: d.level,
      categoryId: d.category,
      // Ses yoksa tahmini süre: ~2.2 kelime/sn + satır arası 0.6 sn
      durationSec: Math.round(words / 2.2 + d.lines.length * 0.6),
      audio: o.audioFiles.has(full) ? full : null,
    };
  });
  const lineRows = dialogsKept.flatMap((d) =>
    d.lines.map((l, i) => {
      const a = audioPath.dialogLine(d.id, i + 1);
      return {
        id: `${d.id}-l${String(i + 1).padStart(2, '0')}`,
        dialogId: d.id,
        order: i + 1,
        speaker: l.speaker,
        textEn: l.en,
        textTr: l.tr,
        trPronunciation: sentencePronunciation(l.en, lexicon, src.functionWords),
        audio: o.audioFiles.has(a) ? a : null,
        startMs: l.start_ms ?? null,
        endMs: l.end_ms ?? null,
      };
    }),
  );
  const questionRows = dialogsKept.flatMap((d) =>
    d.questions.map((q, i) => ({
      id: `${d.id}-q${i + 1}`,
      dialogId: d.id,
      order: i + 1,
      promptTr: q.prompt_tr,
      options: JSON.stringify(q.options),
      answerIndex: q.answer,
    })),
  );

  const categoryRows = src.categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    nameTr: c.name_tr,
    icon: c.icon,
    color: c.color,
    order: c.order,
    levelMin: c.level_min,
  }));

  const badgeRows = src.badges.map((b) => ({
    id: b.id,
    slug: b.slug,
    nameTr: b.name_tr,
    descriptionTr: b.description_tr,
    icon: b.icon,
    ruleJson: JSON.stringify(b.rule),
  }));

  return {
    rows: {
      categories: categoryRows,
      words: wordRows,
      wordSenses: senseRows,
      sentences: sentenceRows,
      dialogs: dialogRows,
      dialogLines: lineRows,
      dialogQuestions: questionRows,
      badgesDef: badgeRows,
    },
    issues,
    stats: {
      words: wordRows.length,
      senses: senseRows.length,
      sentences: sentenceRows.length,
      dialogs: dialogRows.length,
      categories: categoryRows.length,
      withAudio: wordRows.filter((w) => w.audioUs).length,
      pronErrors,
      draftsIncluded: o.includeDrafts,
    },
  };
}

export type TransformResult = ReturnType<typeof transform>;
