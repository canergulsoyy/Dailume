import { z } from 'zod';

/** Kaynak dosya şemaları (PLAN 4.4 adım 4: zod ile doğrulama). */

export const LEVEL = z.enum(['preA1', 'A1', 'A2', 'B1', 'B2', 'C1']);
export const STATUS = z.enum(['draft', 'approved']);
/** pending: iskelet satırı, zenginleştirme bekliyor (yalnız words.csv) */
export const POS = z.enum([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'pronoun',
  'preposition',
  'conjunction',
  'interjection',
  'determiner',
  'number',
  'phrase',
]);

const nonEmpty = z.string().trim().min(1, 'boş olamaz');
const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : null));

export const CategorySchema = z.object({
  id: nonEmpty,
  slug: nonEmpty.regex(/^[a-z0-9-]+$/, 'slug yalnızca küçük harf, rakam ve tire'),
  name_tr: nonEmpty,
  icon: nonEmpty,
  color: nonEmpty.regex(/^#[0-9A-Fa-f]{6}$/, 'renk #RRGGBB olmalı'),
  order: z.coerce.number().int().positive(),
  level_min: LEVEL,
});

export const WordSourceSchema = z.object({
  id: optional,
  headword: nonEmpty,
  pos: POS,
  level: LEVEL,
  category: nonEmpty,
  ipa_us: nonEmpty,
  ipa_uk: nonEmpty,
  meaning_tr: nonEmpty.refine((v) => v.split(';').length <= 3, 'en fazla 3 anlam (PLAN 4.1)'),
  meaning_en: nonEmpty,
  example_en: nonEmpty,
  example_tr: nonEmpty,
  notes_tr: optional,
  status: STATUS,
  tr_pronunciation: optional,
});

export const SenseSourceSchema = z.object({
  word_id: nonEmpty,
  order: z.coerce.number().int().min(2),
  meaning_tr: nonEmpty,
  example_en: nonEmpty,
  example_tr: nonEmpty,
  status: STATUS,
});

export const SentenceSourceSchema = z.object({
  id: nonEmpty,
  text_en: nonEmpty,
  text_tr: nonEmpty,
  level: LEVEL,
  alt_en: optional,
  status: STATUS,
});

export const DialogSourceSchema = z.object({
  id: nonEmpty,
  title_tr: nonEmpty,
  scene: nonEmpty,
  level: LEVEL,
  category: nonEmpty,
  status: STATUS,
  lines: z
    .array(z.object({ speaker: nonEmpty, en: nonEmpty, tr: nonEmpty, start_ms: z.number().optional(), end_ms: z.number().optional() }))
    .min(6, 'diyalog en az 6 satır')
    .max(12, 'diyalog en fazla 12 satır'),
  questions: z
    .array(z.object({ prompt_tr: nonEmpty, options: z.array(nonEmpty).min(2).max(4), answer: z.number().int().min(0) }))
    .length(3, 'diyalog sonunda 3 soru olmalı')
    .refine((qs) => qs.every((q) => q.answer < q.options.length), 'cevap indeksi şık sayısından küçük olmalı'),
});

export const BadgeRuleSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('words_learned'), count: z.number().int().positive() }),
  z.object({ type: z.literal('streak'), days: z.number().int().positive() }),
  z.object({ type: z.literal('dialogs_completed'), count: z.number().int().positive() }),
  z.object({ type: z.literal('match_fast'), maxSeconds: z.number().positive() }),
  z.object({ type: z.literal('category_mastered') }),
  z.object({
    type: z.literal('practice_time'),
    before: z.string().regex(/^\d\d:\d\d$/).optional(),
    after: z.string().regex(/^\d\d:\d\d$/).optional(),
  }),
  z.object({ type: z.literal('level_mastered'), ratio: z.number().gt(0).lte(1) }),
]);

export const BadgeSourceSchema = z.object({
  id: nonEmpty,
  slug: nonEmpty,
  name_tr: nonEmpty,
  description_tr: nonEmpty,
  icon: nonEmpty,
  rule: BadgeRuleSchema,
});

export type CategorySource = z.infer<typeof CategorySchema>;
export type WordSource = z.infer<typeof WordSourceSchema>;
export type SenseSource = z.infer<typeof SenseSourceSchema>;
export type SentenceSource = z.infer<typeof SentenceSourceSchema>;
export type DialogSource = z.infer<typeof DialogSourceSchema>;
export type BadgeSource = z.infer<typeof BadgeSourceSchema>;
