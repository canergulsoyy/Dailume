import { and, asc, count, desc, eq, gte, inArray, isNotNull, lte, sql } from 'drizzle-orm';
import { DayKey } from '../../lib/core/date';
import { uuid } from '../../lib/core/random';
import {
  CefrLevel,
  DailyStat,
  Goal,
  LearningEvent,
  Profile,
  Rating,
  ReviewLogEntry,
  ReviewSource,
  SrsState,
  Streak,
  WordProgress,
} from '../../lib/core/types';
import { DailyPack } from '../../lib/daily-pack';
import { LEARNED_STABILITY_DAYS } from '../../lib/srs';
import {
  dailyPack,
  dailyStat,
  dialogCompletion,
  favorite,
  gameSession,
  profile,
  reviewLog,
  streak,
  userBadge,
  wordProgress,
} from '../user.schema';
import { UserDb } from '../types';

/**
 * Kullanıcı verisi repository'si. DB erişimi yalnızca buradan yapılır (CLAUDE.md).
 * İstatistikler review_log'dan türetilebilir; daily_stat hızlı okuma için özet tablodur.
 */

type ProgressRow = typeof wordProgress.$inferSelect;

const toProgress = (r: ProgressRow): WordProgress => ({
  wordId: r.wordId,
  state: r.state as SrsState,
  due: r.due,
  stability: r.stability,
  stabilityFast: r.stabilityFast,
  difficulty: r.difficulty,
  reps: r.reps,
  lapses: r.lapses,
  learningStep: r.learningStep,
  scheduledDays: r.scheduledDays,
  lastReview: r.lastReview,
  firstSeen: r.firstSeen,
  masteredAt: r.masteredAt,
});

export function createUserRepository(db: UserDb) {
  const nowIso = () => new Date().toISOString();

  const repo = {
    // --- Profil ---
    getProfile(): Profile | undefined {
      const r = db.select().from(profile).get();
      if (!r) return undefined;
      return {
        id: r.id,
        level: r.level as CefrLevel,
        goal: r.goal as Goal,
        dailyNewWords: r.dailyNewWords,
        focusCategoryIds: JSON.parse(r.focusCategoryIds || '[]'),
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      };
    },

    upsertProfile(p: Partial<Omit<Profile, 'id' | 'createdAt' | 'updatedAt'>>, now = new Date()): Profile {
      const existing = repo.getProfile();
      const ts = now.toISOString();
      if (!existing) {
        const created: Profile = {
          id: uuid(),
          level: p.level ?? 'preA1',
          goal: p.goal ?? 'general',
          dailyNewWords: p.dailyNewWords ?? 5,
          focusCategoryIds: p.focusCategoryIds ?? [],
          createdAt: ts,
          updatedAt: ts,
        };
        db.insert(profile)
          .values({ ...created, focusCategoryIds: JSON.stringify(created.focusCategoryIds) })
          .run();
        return created;
      }
      const merged = { ...existing, ...p, updatedAt: ts };
      db.update(profile)
        .set({
          level: merged.level,
          goal: merged.goal,
          dailyNewWords: merged.dailyNewWords,
          focusCategoryIds: JSON.stringify(merged.focusCategoryIds.slice(0, 3)),
          updatedAt: ts,
        })
        .where(eq(profile.id, existing.id))
        .run();
      return merged;
    },

    // --- Kelime ilerlemesi ---
    getProgress(wordId: string): WordProgress | undefined {
      const r = db.select().from(wordProgress).where(eq(wordProgress.wordId, wordId)).get();
      return r ? toProgress(r) : undefined;
    },

    getProgressMap(wordIds?: string[]): Map<string, WordProgress> {
      const q = db.select().from(wordProgress);
      const rows = wordIds ? q.where(inArray(wordProgress.wordId, wordIds)).all() : q.all();
      return new Map(rows.map((r) => [r.wordId, toProgress(r)]));
    },

    getAllProgress(): WordProgress[] {
      return db.select().from(wordProgress).all().map(toProgress);
    },

    saveProgress(p: WordProgress) {
      const values = { ...p, updatedAt: nowIso() };
      db.insert(wordProgress).values(values).onConflictDoUpdate({ target: wordProgress.wordId, set: values }).run();
    },

    /** Zamanı gelmiş kartlar (due <= now), en eskisi önce. */
    getDue(now: Date, limit: number): WordProgress[] {
      return db
        .select()
        .from(wordProgress)
        .where(and(isNotNull(wordProgress.due), lte(wordProgress.due, now.toISOString())))
        .orderBy(asc(wordProgress.due))
        .limit(limit)
        .all()
        .map(toProgress);
    },

    countDue(until: Date): number {
      const r = db
        .select({ n: count() })
        .from(wordProgress)
        .where(and(isNotNull(wordProgress.due), lte(wordProgress.due, until.toISOString())))
        .get();
      return r?.n ?? 0;
    },

    /** Görülmüş (ilerlemesi olan) kelime kimlikleri */
    getSeenWordIds(): Set<string> {
      return new Set(
        db
          .select({ id: wordProgress.wordId })
          .from(wordProgress)
          .all()
          .map((r) => r.id),
      );
    },

    getLearnedWordIds(): string[] {
      return db
        .select({ id: wordProgress.wordId })
        .from(wordProgress)
        .where(and(eq(wordProgress.state, 'review'), gte(wordProgress.stability, LEARNED_STABILITY_DAYS)))
        .all()
        .map((r) => r.id);
    },

    getRecentlyStarted(sinceIso: string): { wordId: string; firstSeen: string }[] {
      return db
        .select({ wordId: wordProgress.wordId, firstSeen: wordProgress.firstSeen })
        .from(wordProgress)
        .where(gte(wordProgress.firstSeen, sinceIso))
        .orderBy(desc(wordProgress.firstSeen))
        .all()
        .filter((r): r is { wordId: string; firstSeen: string } => !!r.firstSeen);
    },

    // --- Öğrenme günlüğü ---
    log(entry: {
      wordId: string;
      event: LearningEvent;
      source: ReviewSource;
      rating?: Rating | null;
      elapsedMs?: number;
      at: Date;
      day: DayKey;
    }): ReviewLogEntry {
      const row = {
        id: uuid(),
        wordId: entry.wordId,
        rating: entry.rating ?? null,
        source: entry.source,
        event: entry.event,
        elapsedMs: entry.elapsedMs ?? 0,
        reviewedAt: entry.at.toISOString(),
        day: entry.day,
      };
      db.insert(reviewLog).values(row).run();
      return row as ReviewLogEntry;
    },

    hasEventToday(wordId: string, event: LearningEvent, day: DayKey): boolean {
      const r = db
        .select({ n: count() })
        .from(reviewLog)
        .where(and(eq(reviewLog.wordId, wordId), eq(reviewLog.event, event), eq(reviewLog.day, day)))
        .get();
      return (r?.n ?? 0) > 0;
    },

    /** "Zor kelimeler": en az N kez "Tekrar" almış kelimeler. */
    getHardWordIds(minAgain: number): { wordId: string; again: number }[] {
      return db
        .select({ wordId: reviewLog.wordId, again: count() })
        .from(reviewLog)
        .where(eq(reviewLog.rating, 'again'))
        .groupBy(reviewLog.wordId)
        .having(sql`count(*) >= ${minAgain}`)
        .orderBy(desc(count()))
        .all();
    },

    countAgain(wordId: string): number {
      const r = db
        .select({ n: count() })
        .from(reviewLog)
        .where(and(eq(reviewLog.wordId, wordId), eq(reviewLog.rating, 'again')))
        .get();
      return r?.n ?? 0;
    },

    countEvents(event: LearningEvent): number {
      const r = db.select({ n: count() }).from(reviewLog).where(eq(reviewLog.event, event)).get();
      return r?.n ?? 0;
    },

    /** Alıştırma yapılan en erken/en geç yerel dakika (rozetler için) */
    practiceMinuteRange(): { earliest: number | null; latest: number | null } {
      const rows = db
        .select({ at: reviewLog.reviewedAt })
        .from(reviewLog)
        .where(inArray(reviewLog.event, ['recall_answered', 'game_answered']))
        .all();
      let earliest: number | null = null;
      let latest: number | null = null;
      for (const r of rows) {
        const d = new Date(r.at);
        const m = d.getHours() * 60 + d.getMinutes();
        earliest = earliest === null ? m : Math.min(earliest, m);
        latest = latest === null ? m : Math.max(latest, m);
      }
      return { earliest, latest };
    },

    // --- Günlük istatistik ---
    getDailyStat(date: DayKey): DailyStat {
      const r = db.select().from(dailyStat).where(eq(dailyStat.date, date)).get();
      return r
        ? { date, newWords: r.newWords, reviews: r.reviews, minutes: Math.round(r.seconds / 60), xp: r.xp, goalMet: r.goalMet }
        : { date, newWords: 0, reviews: 0, minutes: 0, xp: 0, goalMet: false };
    },

    getDailyStatsSince(date: DayKey): DailyStat[] {
      return db
        .select()
        .from(dailyStat)
        .where(gte(dailyStat.date, date))
        .orderBy(asc(dailyStat.date))
        .all()
        .map((r) => ({
          date: r.date,
          newWords: r.newWords,
          reviews: r.reviews,
          minutes: Math.round(r.seconds / 60),
          xp: r.xp,
          goalMet: r.goalMet,
        }));
    },

    addToDailyStat(date: DayKey, delta: { newWords?: number; reviews?: number; seconds?: number; xp?: number }) {
      const ts = nowIso();
      db.insert(dailyStat)
        .values({
          date,
          newWords: delta.newWords ?? 0,
          reviews: delta.reviews ?? 0,
          seconds: delta.seconds ?? 0,
          xp: delta.xp ?? 0,
          goalMet: false,
          updatedAt: ts,
        })
        .onConflictDoUpdate({
          target: dailyStat.date,
          set: {
            newWords: sql`${dailyStat.newWords} + ${delta.newWords ?? 0}`,
            reviews: sql`${dailyStat.reviews} + ${delta.reviews ?? 0}`,
            seconds: sql`${dailyStat.seconds} + ${delta.seconds ?? 0}`,
            xp: sql`${dailyStat.xp} + ${delta.xp ?? 0}`,
            updatedAt: ts,
          },
        })
        .run();
    },

    setGoalMet(date: DayKey, met: boolean) {
      db.update(dailyStat).set({ goalMet: met }).where(eq(dailyStat.date, date)).run();
    },

    totalXp(): number {
      const r = db.select({ n: sql<number>`coalesce(sum(${dailyStat.xp}), 0)` }).from(dailyStat).get();
      return Number(r?.n ?? 0);
    },

    // --- Seri ---
    getStreak(): Streak {
      const r = db.select().from(streak).where(eq(streak.id, 1)).get();
      return r
        ? { current: r.current, longest: r.longest, lastActiveDate: r.lastActiveDate, freezes: r.freezes }
        : { current: 0, longest: 0, lastActiveDate: null, freezes: 0 };
    },

    saveStreak(s: Streak) {
      const values = { id: 1, ...s, updatedAt: nowIso() };
      db.insert(streak).values(values).onConflictDoUpdate({ target: streak.id, set: values }).run();
    },

    // --- Rozetler ---
    getEarnedBadges(): { badgeId: string; earnedAt: string }[] {
      return db.select().from(userBadge).orderBy(desc(userBadge.earnedAt)).all();
    },

    awardBadges(ids: string[], at: Date) {
      for (const id of ids) {
        db.insert(userBadge).values({ badgeId: id, earnedAt: at.toISOString() }).onConflictDoNothing().run();
      }
    },

    // --- Favoriler ---
    isFavorite(wordId: string): boolean {
      return !!db.select().from(favorite).where(eq(favorite.wordId, wordId)).get();
    },

    toggleFavorite(wordId: string): boolean {
      if (repo.isFavorite(wordId)) {
        db.delete(favorite).where(eq(favorite.wordId, wordId)).run();
        return false;
      }
      db.insert(favorite).values({ wordId, createdAt: nowIso() }).run();
      return true;
    },

    getFavorites(): string[] {
      return db
        .select()
        .from(favorite)
        .orderBy(desc(favorite.createdAt))
        .all()
        .map((f) => f.wordId);
    },

    // --- Günlük paket ---
    getPack(date: DayKey): DailyPack | undefined {
      const r = db.select().from(dailyPack).where(eq(dailyPack.date, date)).get();
      if (!r) return undefined;
      return { ...JSON.parse(r.packJson), cards: JSON.parse(r.cardsJson) } as DailyPack;
    },

    savePack(pack: DailyPack, at: Date) {
      const { cards, ...rest } = pack;
      const values = { date: pack.date, cardsJson: JSON.stringify(cards), packJson: JSON.stringify(rest), generatedAt: at.toISOString() };
      db.insert(dailyPack).values(values).onConflictDoUpdate({ target: dailyPack.date, set: values }).run();
    },

    /** Eski paketleri temizle (son 14 gün tutulur). */
    prunePacks(before: DayKey) {
      db.delete(dailyPack).where(sql`${dailyPack.date} < ${before}`).run();
    },

    // --- Oyunlar ---
    saveGameSession(s: { type: string; score: number; correct: number; wrong: number; durationMs: number; startedAt: Date }) {
      db.insert(gameSession)
        .values({ id: uuid(), ...s, startedAt: s.startedAt.toISOString() })
        .run();
    },

    bestCleanMatchSeconds(): number | null {
      const r = db
        .select({ ms: sql<number | null>`min(${gameSession.durationMs})` })
        .from(gameSession)
        .where(and(eq(gameSession.type, 'match'), eq(gameSession.wrong, 0), sql`${gameSession.correct} > 0`))
        .get();
      return r?.ms == null ? null : Math.round(Number(r.ms) / 1000);
    },

    // --- Diyaloglar ---
    completeDialog(dialogId: string, quizCorrect: number, at: Date) {
      db.insert(dialogCompletion).values({ dialogId, completedAt: at.toISOString(), quizCorrect }).run();
    },

    getCompletedDialogIds(): string[] {
      return [
        ...new Set(
          db
            .select({ id: dialogCompletion.dialogId })
            .from(dialogCompletion)
            .all()
            .map((r) => r.id),
        ),
      ];
    },

    countCompletedDialogs(): number {
      const r = db.select({ n: sql<number>`count(distinct ${dialogCompletion.dialogId})` }).from(dialogCompletion).get();
      return Number(r?.n ?? 0);
    },

    transaction<T>(fn: () => T): T {
      return db.transaction(() => fn());
    },
  };
  return repo;
}

export type UserRepository = ReturnType<typeof createUserRepository>;
