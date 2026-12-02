import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * İçerik veritabanı (content.db) — salt okunur, uygulamayla gelir (PLAN 3.2).
 * content-pipeline tarafından üretilir; uygulama yalnızca okur.
 * ID'ler içerik sürümleri arasında sabittir (kullanıcı ilerlemesi word_id ile bağlanır).
 */

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameTr: text('name_tr').notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  order: integer('order').notNull(),
  levelMin: text('level_min').notNull(),
});

export const words = sqliteTable(
  'words',
  {
    id: text('id').primaryKey(),
    headword: text('headword').notNull(),
    pos: text('pos').notNull(),
    level: text('level').notNull(),
    categoryId: text('category_id').notNull(),
    frequencyRank: integer('frequency_rank').notNull(),
    ipaUs: text('ipa_us').notNull(),
    ipaUk: text('ipa_uk').notNull(),
    trPronunciation: text('tr_pronunciation').notNull(),
    meaningTr: text('meaning_tr').notNull(),
    meaningEn: text('meaning_en').notNull(),
    notesTr: text('notes_tr'),
    audioUs: text('audio_us'),
    audioUk: text('audio_uk'),
  },
  (t) => [index('words_level_idx').on(t.level, t.frequencyRank), index('words_category_idx').on(t.categoryId)],
);

export const wordSenses = sqliteTable(
  'word_senses',
  {
    id: text('id').primaryKey(),
    wordId: text('word_id').notNull(),
    meaningTr: text('meaning_tr').notNull(),
    exampleEn: text('example_en').notNull(),
    exampleTr: text('example_tr').notNull(),
    order: integer('order').notNull(),
  },
  (t) => [index('senses_word_idx').on(t.wordId)],
);

export const sentences = sqliteTable('sentences', {
  id: text('id').primaryKey(),
  textEn: text('text_en').notNull(),
  textTr: text('text_tr').notNull(),
  trPronunciation: text('tr_pronunciation').notNull(),
  level: text('level').notNull(),
  audio: text('audio'),
  /** JSON dizi */
  wordIds: text('word_ids').notNull(),
  /** JSON dizi: cümle tamamlama için alternatif doğru sıralar */
  altEn: text('alt_en'),
});

export const dialogs = sqliteTable('dialogs', {
  id: text('id').primaryKey(),
  titleTr: text('title_tr').notNull(),
  scene: text('scene').notNull(),
  level: text('level').notNull(),
  categoryId: text('category_id').notNull(),
  durationSec: integer('duration_sec').notNull(),
  audio: text('audio'),
});

export const dialogLines = sqliteTable(
  'dialog_lines',
  {
    id: text('id').primaryKey(),
    dialogId: text('dialog_id').notNull(),
    order: integer('order').notNull(),
    speaker: text('speaker').notNull(),
    textEn: text('text_en').notNull(),
    textTr: text('text_tr').notNull(),
    trPronunciation: text('tr_pronunciation').notNull(),
    audio: text('audio'),
    startMs: integer('start_ms'),
    endMs: integer('end_ms'),
  },
  (t) => [index('lines_dialog_idx').on(t.dialogId, t.order)],
);

/** Diyalog sonu 3 soruluk dinleme anlama testi (PLAN 5.5). */
export const dialogQuestions = sqliteTable('dialog_questions', {
  id: text('id').primaryKey(),
  dialogId: text('dialog_id').notNull(),
  order: integer('order').notNull(),
  promptTr: text('prompt_tr').notNull(),
  /** JSON dizi */
  options: text('options').notNull(),
  answerIndex: integer('answer_index').notNull(),
});

export const badgesDef = sqliteTable('badges_def', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameTr: text('name_tr').notNull(),
  descriptionTr: text('description_tr').notNull(),
  ruleJson: text('rule_json').notNull(),
  icon: text('icon').notNull(),
});

export const contentMeta = sqliteTable('content_meta', {
  version: integer('version').notNull(),
  builtAt: text('built_at').notNull(),
});

export const contentSchema = {
  categories,
  words,
  wordSenses,
  sentences,
  dialogs,
  dialogLines,
  dialogQuestions,
  badgesDef,
  contentMeta,
};
