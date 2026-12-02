import { DefaultScheduler, Rating as FsrsRating, State as FsrsState } from 'ts-fsrs';
import { Rating, ReviewSource, SrsState, WordProgress } from '../core/types';

/**
 * ts-fsrs (v6, FSRS-7) sarmalayıcı (PLAN 5.6).
 *
 * - Tekrar oturumu (source = review | app) her zaman SRS'i günceller.
 * - Oyun / widget / bildirim cevapları düşük ağırlıklı sinyaldir: yalnızca kelimenin
 *   zamanı gelmişse uygulanır; doğru = İyi, yanlış = Tekrar.
 */

export const LEARNED_STABILITY_DAYS = 21;
export const HARD_WORD_AGAIN_COUNT = 5;
export const MAX_SESSION_CARDS = 20;

const LOW_WEIGHT_SOURCES: ReviewSource[] = ['game', 'widget', 'notification'];

const RATING_TO_FSRS: Record<Rating, number> = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
  easy: FsrsRating.Easy,
};

const STATE_FROM_FSRS: Record<number, SrsState> = {
  [FsrsState.New]: 'new',
  [FsrsState.Learning]: 'learning',
  [FsrsState.Review]: 'review',
  [FsrsState.Relearning]: 'relearning',
};
const STATE_TO_FSRS: Record<SrsState, FsrsState> = {
  new: FsrsState.New,
  learning: FsrsState.Learning,
  review: FsrsState.Review,
  relearning: FsrsState.Relearning,
};

type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>;
type ReviewInput = Parameters<Scheduler['review']>[0];
type FsrsCard = ReviewInput['card'] & { stabilityFast: number };
type Grade = ReviewInput['grade'];

export interface RateResult {
  progress: WordProgress;
  /** SRS gerçekten güncellendi mi (düşük ağırlık kuralı nedeniyle atlanmış olabilir) */
  applied: boolean;
  becameLearned: boolean;
}

export interface SrsEngine {
  newProgress(wordId: string, now: Date): WordProgress;
  rate(progress: WordProgress, rating: Rating, now: Date, source: ReviewSource): RateResult;
  /** Doğru/yanlış sinyalinden (oyun, widget, bildirim) rating üretir ve uygular. */
  signal(progress: WordProgress, correct: boolean, now: Date, source: ReviewSource): RateResult;
  /** Her rating için bir sonraki tekrar tarihi (butonlarda gösterilebilir). */
  preview(progress: WordProgress, now: Date): Record<Rating, Date>;
}

export function isDue(p: WordProgress, now: Date): boolean {
  return p.due !== null && new Date(p.due).getTime() <= now.getTime();
}

/** "Öğrenildi" tanımı (PLAN 5.8): state = review ve stability ≥ 21 gün. */
export function isLearned(p: Pick<WordProgress, 'state' | 'stability'>): boolean {
  return p.state === 'review' && p.stability >= LEARNED_STABILITY_DAYS;
}

export function isHardWord(againCount: number): boolean {
  return againCount >= HARD_WORD_AGAIN_COUNT;
}

function toCard(scheduler: Scheduler, p: WordProgress, now: Date): FsrsCard {
  const base = scheduler.newCard({ now }) as unknown as FsrsCard;
  if (p.state === 'new' && p.reps === 0) return { ...base, dueAt: p.due ? new Date(p.due) : now, cardId: p.wordId };
  return {
    ...base,
    cardId: p.wordId,
    state: STATE_TO_FSRS[p.state],
    scheduleStatus: p.state === 'relearning' ? 'relearning' : p.state,
    stability: p.stability,
    stabilityFast: p.stabilityFast,
    difficulty: p.difficulty,
    dueAt: p.due ? new Date(p.due) : now,
    lastReviewAt: p.lastReview ? new Date(p.lastReview) : null,
    reps: p.reps,
    lapses: p.lapses,
    scheduledDays: p.scheduledDays,
    learningStep: p.learningStep,
  } as FsrsCard;
}

function fromCard(prev: WordProgress, c: FsrsCard, now: Date): WordProgress {
  const state = STATE_FROM_FSRS[c.state as number] ?? 'learning';
  const next: WordProgress = {
    ...prev,
    state,
    due: c.dueAt.toISOString(),
    stability: c.stability,
    stabilityFast: c.stabilityFast,
    difficulty: c.difficulty,
    reps: c.reps,
    lapses: c.lapses,
    scheduledDays: c.scheduledDays,
    learningStep: c.learningStep ?? 0,
    lastReview: now.toISOString(),
    firstSeen: prev.firstSeen ?? now.toISOString(),
  };
  if (isLearned(next) && !prev.masteredAt) next.masteredAt = now.toISOString();
  if (!isLearned(next)) next.masteredAt = null;
  return next;
}

export async function createSrsEngine(): Promise<SrsEngine> {
  const scheduler = await DefaultScheduler({ enableFuzz: false, desiredRetention: 0.9 });

  const newProgress = (wordId: string, now: Date): WordProgress => ({
    wordId,
    state: 'new',
    due: now.toISOString(),
    stability: 0,
    stabilityFast: 0,
    difficulty: 0,
    reps: 0,
    lapses: 0,
    learningStep: 0,
    scheduledDays: 0,
    lastReview: null,
    firstSeen: now.toISOString(),
    masteredAt: null,
  });

  const rate = (progress: WordProgress, rating: Rating, now: Date, source: ReviewSource): RateResult => {
    if (LOW_WEIGHT_SOURCES.includes(source) && !isDue(progress, now)) {
      return { progress, applied: false, becameLearned: false };
    }
    const card = toCard(scheduler, progress, now);
    const { card: next } = scheduler.review({ card, grade: RATING_TO_FSRS[rating] as Grade, now });
    const updated = fromCard(progress, next as unknown as FsrsCard, now);
    return { progress: updated, applied: true, becameLearned: !progress.masteredAt && !!updated.masteredAt };
  };

  return {
    newProgress,
    rate,
    signal: (progress, correct, now, source) => rate(progress, correct ? 'good' : 'again', now, source),
    preview(progress, now) {
      const card = toCard(scheduler, progress, now);
      const out = {} as Record<Rating, Date>;
      (Object.keys(RATING_TO_FSRS) as Rating[]).forEach((r) => {
        const { card: c } = scheduler.review({ card, grade: RATING_TO_FSRS[r] as Grade, now });
        out[r] = (c as unknown as FsrsCard).dueAt;
      });
      return out;
    },
  };
}

/** Tekrar kuyruğu sırası: en çok gecikenden başla, en fazla 20 kart. */
export function buildReviewQueue(progress: WordProgress[], now: Date, limit = MAX_SESSION_CARDS): WordProgress[] {
  return progress
    .filter((p) => isDue(p, now))
    .sort((a, b) => new Date(a.due!).getTime() - new Date(b.due!).getTime() || a.wordId.localeCompare(b.wordId))
    .slice(0, limit);
}
