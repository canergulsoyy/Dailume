import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Kullanıcı veritabanı (user.db) — okunur-yazılır, migration'lı (PLAN 3.3).
 * v2 bulut senkronizasyonu için: UUID kimlikler, UTC ISO tarihler, updated_at alanları.
 */

export const profile = sqliteTable('profile', {
  id: text('id').primaryKey(),
  level: text('level').notNull(),
  goal: text('goal').notNull(),
  dailyNewWords: integer('daily_new_words').notNull(),
  /** JSON dizi: odak kategoriler (en fazla 3) */
  focusCategoryIds: text('focus_category_ids').notNull().default('[]'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const wordProgress = sqliteTable(
  'word_progress',
  {
    wordId: text('word_id').primaryKey(),
    state: text('state').notNull(), // new | learning | review | relearning
    due: text('due'),
    stability: real('stability').notNull().default(0),
    stabilityFast: real('stability_fast').notNull().default(0),
    difficulty: real('difficulty').notNull().default(0),
    reps: integer('reps').notNull().default(0),
    lapses: integer('lapses').notNull().default(0),
    learningStep: integer('learning_step').notNull().default(0),
    scheduledDays: real('scheduled_days').notNull().default(0),
    lastReview: text('last_review'),
    firstSeen: text('first_seen'),
    masteredAt: text('mastered_at'),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('progress_due_idx').on(t.due), index('progress_state_idx').on(t.state)],
);

export const reviewLog = sqliteTable(
  'review_log',
  {
    id: text('id').primaryKey(),
    wordId: text('word_id').notNull(),
    /** again | hard | good | easy; yalnızca görülme/olay kayıtlarında null */
    rating: text('rating'),
    /** review | game | widget | notification | app */
    source: text('source').notNull(),
    /** word_seen | word_opened | audio_played | recall_answered | game_answered | dialog_completed */
    event: text('event').notNull(),
    elapsedMs: integer('elapsed_ms').notNull().default(0),
    reviewedAt: text('reviewed_at').notNull(),
    /** Yerel gün (YYYY-MM-DD); istatistik sorguları için */
    day: text('day').notNull(),
  },
  (t) => [index('log_word_idx').on(t.wordId), index('log_day_idx').on(t.day), index('log_event_idx').on(t.event)],
);

export const gameSession = sqliteTable('game_session', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  score: integer('score').notNull(),
  correct: integer('correct').notNull(),
  wrong: integer('wrong').notNull(),
  durationMs: integer('duration_ms').notNull(),
  startedAt: text('started_at').notNull(),
});

export const dailyStat = sqliteTable('daily_stat', {
  date: text('date').primaryKey(),
  newWords: integer('new_words').notNull().default(0),
  reviews: integer('reviews').notNull().default(0),
  /** Saniye cinsinden tutulur; ekranda dakikaya çevrilir */
  seconds: integer('seconds').notNull().default(0),
  xp: integer('xp').notNull().default(0),
  goalMet: integer('goal_met', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at').notNull(),
});

export const streak = sqliteTable('streak', {
  id: integer('id').primaryKey(), // tek satır: 1
  current: integer('current').notNull().default(0),
  longest: integer('longest').notNull().default(0),
  lastActiveDate: text('last_active_date'),
  freezes: integer('freezes').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
});

export const userBadge = sqliteTable('user_badge', {
  badgeId: text('badge_id').primaryKey(),
  earnedAt: text('earned_at').notNull(),
});

export const favorite = sqliteTable('favorite', {
  wordId: text('word_id').primaryKey(),
  createdAt: text('created_at').notNull(),
});

/** Widget ve bildirim kaynağı (PLAN 5.1) */
export const dailyPack = sqliteTable('daily_pack', {
  date: text('date').primaryKey(),
  cardsJson: text('cards_json').notNull(),
  /** Paketin geri kalanı (yeni/tekrar kimlikleri, cümle, diyalog) */
  packJson: text('pack_json').notNull(),
  generatedAt: text('generated_at').notNull(),
});

export const dialogCompletion = sqliteTable(
  'dialog_completion',
  {
    dialogId: text('dialog_id').notNull(),
    completedAt: text('completed_at').notNull(),
    quizCorrect: integer('quiz_correct').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.dialogId, t.completedAt] })],
);

export const userSchema = {
  profile,
  wordProgress,
  reviewLog,
  gameSession,
  dailyStat,
  streak,
  userBadge,
  favorite,
  dailyPack,
  dialogCompletion,
};
