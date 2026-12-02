import { ContentRepository } from '../../db/repositories/content';
import { UserRepository } from '../../db/repositories/user';
import { addDays, dayKey, DayKey, parseDayKey } from '../../lib/core/date';
import { BadgeDef, LEVELS, Rating, ReviewSource, Word } from '../../lib/core/types';
import { BadgeStats, evaluateBadges } from '../../lib/badges';
import { DailyPack, generateDailyPack } from '../../lib/daily-pack';
import { GoalTargets, isGoalMet, registerActivity, XP } from '../../lib/progress';
import { isHardWord, isLearned, SrsEngine } from '../../lib/srs';

/**
 * Öğrenme servisi: öğrenme döngüsünün (PLAN 1.1) tüm olaylarını tek yerden işler.
 * Her yazma review_log'a düşer; istatistik, seri ve rozetler buradan güncellenir.
 * React içermez — uygulama, arka plan görevi ve bildirim işleyicisi aynı servisi kullanır.
 */

export interface LearningDeps {
  content: ContentRepository;
  user: UserRepository;
  srs: SrsEngine;
  now?: () => Date;
  /** Analitik olay kancası (PLAN 8.2); kişisel veri içermez. */
  onEvent?: (name: 'word_seen' | 'recall_answered' | 'game_finished' | 'dialog_completed' | 'first_word_learned', props?: Record<string, string | number | boolean | null>) => void;
}

export interface ActionResult {
  newBadges: BadgeDef[];
  xp: number;
}

export const DAILY_MINUTES_TARGET = 5;
const NO_RESULT: ActionResult = { newBadges: [], xp: 0 };

export function createLearningService(deps: LearningDeps) {
  const { content, user, srs } = deps;
  const now = deps.now ?? (() => new Date());
  const emit: NonNullable<LearningDeps['onEvent']> = (name, props) => {
    try {
      deps.onEvent?.(name, props);
    } catch {
      // analitik hatası öğrenmeyi etkilemez
    }
  };

  const touchActivity = (day: DayKey) => {
    const s = user.getStreak();
    const next = registerActivity(s, day);
    if (next !== s) user.saveStreak(next);
  };

  const updateGoal = (day: DayKey) => {
    const stat = user.getDailyStat(day);
    const met = isGoalMet(stat, service.goalTargets(day));
    if (met !== stat.goalMet) user.setGoalMet(day, met);
  };

  const finish = (day: DayKey, xp: number, checkBadges = true): ActionResult => {
    if (xp > 0) user.addToDailyStat(day, { xp });
    updateGoal(day);
    return { xp, newBadges: checkBadges ? service.checkBadges() : [] };
  };

  /** Kelimeyi ilk kez kullanıcıya tanıtır: SRS kaydı oluşturur. */
  const introduce = (wordId: string, at: Date, countAsNew: boolean): boolean => {
    if (user.getProgress(wordId)) return false;
    user.saveProgress(srs.newProgress(wordId, at));
    if (countAsNew) user.addToDailyStat(dayKey(at), { newWords: 1 });
    return true;
  };

  const service = {
    today: () => dayKey(now()),

    goalTargets(day: DayKey): GoalTargets {
      const profile = user.getProfile();
      const pack = user.getPack(day);
      return {
        newWords: Math.min(profile?.dailyNewWords ?? 5, pack?.newWordIds.length ?? profile?.dailyNewWords ?? 5),
        reviews: pack?.reviewWordIds.length ?? 0,
        minutes: DAILY_MINUTES_TARGET,
      };
    },

    /** Paketi üretir ama kaydetmez (bildirim planlayıcı gelecek günleri önizlemek için kullanır). */
    previewDailyPack(day: DayKey): DailyPack {
      const profile = user.getProfile();
      const level = profile?.level ?? 'preA1';
      const seen = user.getSeenWordIds();
      const levelWords = content.getWordsUpToLevel(level);
      const newCandidates = levelWords.filter((w) => !seen.has(w.id));
      const endOfDay = parseDayKey(addDays(day, 1));
      const dueWords = content.getWordsByIds(user.getDue(endOfDay, 20).map((p) => p.wordId));
      const recent = content.getWordsByIds(
        user.getRecentlyStarted(new Date(now().getTime() - 14 * 86_400_000).toISOString()).map((r) => r.wordId),
      );
      return generateDailyPack({
        date: day,
        dailyNewWords: profile?.dailyNewWords ?? 5,
        newCandidates,
        dueWords,
        recentWords: recent,
        senses: content.getAllSenses(),
        sentences: content.getSentencesUpToLevel(level),
        dialogs: content.getDialogs().filter((d) => LEVELS.indexOf(d.level) <= LEVELS.indexOf(level)),
        completedDialogIds: user.getCompletedDialogIds(),
        distractorMeanings: levelWords.map((w) => w.meaningTr),
        focusCategoryIds: profile?.focusCategoryIds ?? [],
      });
    },

    /** Günün paketini döndürür; yoksa üretip daily_pack tablosuna yazar (PLAN 5.1). */
    ensureDailyPack(day: DayKey = service.today(), opts: { force?: boolean } = {}): DailyPack {
      const existing = user.getPack(day);
      if (existing && !opts.force) return existing;
      const pack = service.previewDailyPack(day);
      user.savePack(pack, now());
      user.prunePacks(addDays(day, -14));
      return pack;
    },

    /** 1. Karşılaş: word_seen (aynı kaynaktan günde bir kez) */
    markSeen(wordId: string, source: ReviewSource, at: Date = now()): void {
      const day = dayKey(at);
      // Uygulama dışında (widget, bildirim) görülen kelime SRS'e girer; uygulama içinde
      // tanıtım kelime kartı açılınca olur (openWord, Anla aşaması).
      if (source !== 'app') introduce(wordId, at, false);
      if (!user.hasEventToday(wordId, 'word_seen', day)) {
        user.log({ wordId, event: 'word_seen', source, at, day });
        emit('word_seen', { source });
      }
    },

    /** 2. Anla: kelime kartı açıldı */
    openWord(wordId: string, source: ReviewSource = 'app'): ActionResult {
      const at = now();
      const day = dayKey(at);
      const isNew = introduce(wordId, at, true);
      user.log({ wordId, event: 'word_opened', source, at, day });
      if (source === 'widget' || source === 'notification') {
        if (!user.hasEventToday(wordId, 'word_seen', day)) user.log({ wordId, event: 'word_seen', source, at, day });
      }
      touchActivity(day);
      return finish(day, isNew ? XP.newWord : 0, isNew);
    },

    /** 3. Dinle */
    audioPlayed(wordId: string): void {
      const at = now();
      user.log({ wordId, event: 'audio_played', source: 'app', at, day: dayKey(at) });
    },

    /** 4. Hatırla: SRS oturumu cevabı */
    answerRecall(wordId: string, rating: Rating, elapsedMs: number): ActionResult {
      const at = now();
      const day = dayKey(at);
      introduce(wordId, at, false);
      const progress = user.getProgress(wordId)!;
      const r = srs.rate(progress, rating, at, 'review');
      user.transaction(() => {
        user.saveProgress(r.progress);
        user.log({ wordId, event: 'recall_answered', source: 'review', rating, elapsedMs, at, day });
        user.addToDailyStat(day, { reviews: 1, seconds: Math.min(60, Math.round(elapsedMs / 1000)) });
      });
      touchActivity(day);
      emit('recall_answered', { rating, source: 'review' });
      if (r.becameLearned && user.getLearnedWordIds().length === 1) emit('first_word_learned', { wordId });
      return finish(day, rating === 'again' ? 0 : XP.correctReview);
    },

    /** 5. Kullan: oyun cevabı (düşük ağırlıklı SRS sinyali) */
    answerGame(wordId: string, correct: boolean, elapsedMs: number, checkBadges = false): ActionResult {
      const at = now();
      const day = dayKey(at);
      const progress = user.getProgress(wordId);
      if (progress) {
        const r = srs.signal(progress, correct, at, 'game');
        if (r.applied) user.saveProgress(r.progress);
      }
      user.log({ wordId, event: 'game_answered', source: 'game', rating: correct ? 'good' : 'again', elapsedMs, at, day });
      touchActivity(day);
      return finish(day, correct ? XP.gameCorrect : 0, checkBadges);
    },

    /** Widget veya bildirim mini sınavı (uygulama açılmadan verilen cevaplar dahil) */
    answerExternalQuiz(wordId: string, correct: boolean, source: 'widget' | 'notification', at: Date = now()): ActionResult {
      const day = dayKey(at);
      introduce(wordId, at, false);
      const progress = user.getProgress(wordId)!;
      const r = srs.signal(progress, correct, at, source);
      if (r.applied) user.saveProgress(r.progress);
      user.log({ wordId, event: 'recall_answered', source, rating: correct ? 'good' : 'again', at, day });
      touchActivity(day);
      return finish(day, correct ? XP.gameCorrect : 0);
    },

    finishGame(s: { type: string; score: number; correct: number; wrong: number; durationMs: number; startedAt: Date }): ActionResult {
      user.saveGameSession(s);
      emit('game_finished', { type: s.type, correct: s.correct, wrong: s.wrong });
      const day = service.today();
      user.addToDailyStat(day, { seconds: Math.round(s.durationMs / 1000) });
      return finish(day, 0, true);
    },

    /** Kelime kartı: "Öğrendim" */
    markLearned(wordId: string): ActionResult {
      const at = now();
      const day = dayKey(at);
      const isNew = introduce(wordId, at, true);
      const r = srs.rate(user.getProgress(wordId)!, 'easy', at, 'app');
      user.saveProgress(r.progress);
      user.log({ wordId, event: 'recall_answered', source: 'app', rating: 'easy', at, day });
      touchActivity(day);
      return finish(day, isNew ? XP.newWord : 0);
    },

    /** Kelimenin tekrar zamanı gelmiş mi (tekrar oturumunda sorulacak mı)? */
    isQueuedForReview(wordId: string): boolean {
      const p = user.getProgress(wordId);
      return !!p?.due && new Date(p.due).getTime() <= now().getTime();
    },

    /** Kelime kartı: "Tekrar listeme ekle" — hemen tekrar kuyruğuna girer. */
    addToReview(wordId: string): void {
      const at = now();
      introduce(wordId, at, true);
      const p = user.getProgress(wordId)!;
      user.saveProgress({ ...p, due: at.toISOString() });
    },

    completeDialog(dialogId: string, quizCorrect: number): ActionResult {
      const at = now();
      const day = dayKey(at);
      user.completeDialog(dialogId, quizCorrect, at);
      user.log({ wordId: `dialog:${dialogId}`, event: 'dialog_completed', source: 'app', at, day });
      emit('dialog_completed', { dialogId, quizCorrect });
      touchActivity(day);
      return finish(day, XP.dialogComplete);
    },

    addPracticeTime(seconds: number): void {
      if (seconds <= 0) return;
      const day = service.today();
      user.addToDailyStat(day, { seconds: Math.round(seconds) });
      updateGoal(day);
    },

    isHard(wordId: string): boolean {
      return isHardWord(user.countAgain(wordId));
    },

    hardWords(): Word[] {
      return content.getWordsByIds(user.getHardWordIds(5).map((h) => h.wordId));
    },

    badgeStats(): BadgeStats {
      const learned = new Set(user.getLearnedWordIds());
      const all = content.getAllWords();
      const byCat = new Map<string, { total: number; learned: number }>();
      const byLevel = new Map<string, { total: number; learned: number }>();
      for (const w of all) {
        const c = byCat.get(w.categoryId) ?? { total: 0, learned: 0 };
        c.total++;
        if (learned.has(w.id)) c.learned++;
        byCat.set(w.categoryId, c);
        const l = byLevel.get(w.level) ?? { total: 0, learned: 0 };
        l.total++;
        if (learned.has(w.id)) l.learned++;
        byLevel.set(w.level, l);
      }
      const range = user.practiceMinuteRange();
      return {
        wordsLearned: learned.size,
        longestStreak: user.getStreak().longest,
        dialogsCompleted: user.countCompletedDialogs(),
        bestCleanMatchSeconds: user.bestCleanMatchSeconds(),
        masteredCategoryCount: [...byCat.values()].filter((c) => c.total > 0 && c.learned === c.total).length,
        earliestPracticeMinute: range.earliest,
        latestPracticeMinute: range.latest,
        levelRatios: Object.fromEntries([...byLevel.entries()].map(([k, v]) => [k, v.total ? v.learned / v.total : 0])),
      };
    },

    /** Rozet kurallarını değerlendirir, yenilerini kaydeder (PLAN 5.10). */
    checkBadges(): BadgeDef[] {
      const defs = content.getBadgeDefs();
      if (defs.length === 0) return [];
      const earned = user.getEarnedBadges().map((b) => b.badgeId);
      const ids = evaluateBadges(defs, service.badgeStats(), earned);
      if (ids.length === 0) return [];
      user.awardBadges(ids, now());
      return defs.filter((d) => ids.includes(d.id));
    },

    isLearned(wordId: string): boolean {
      const p = user.getProgress(wordId);
      return !!p && isLearned(p);
    },
  };

  return service;
}

export type LearningService = ReturnType<typeof createLearningService>;
export { NO_RESULT };
