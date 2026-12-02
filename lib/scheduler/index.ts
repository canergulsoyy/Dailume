import { addDays, atLocalMinute, daysBetween, DayKey, dayKey, isInQuietHours } from '../core/date';
import { WidgetCard } from '../daily-pack';
import { tr } from '../i18n/tr';

/**
 * Bildirim planlayıcı (PLAN 5.3). Saf fonksiyon: expo-notifications çağrıları
 * notifications/schedule.ts adaptöründedir.
 *
 * Kurallar:
 * - İleriye dönük 3 günlük plan; her açılışta ve arka plan görevinde yeniden kurulur.
 * - iOS bekleyen bildirim sınırı 64: planlayıcı IOS_SAFE_LIMIT altında kalır.
 * - Sessiz saatlerde bildirim yok.
 * - Aynı kelime aynı gün iki kez bildirilmez.
 * - 3 gün uygulama açılmazsa günde 1 bildirime iner.
 */

export type NotificationKind = 'word' | 'quiz' | 'review' | 'streak' | 'dialog';

export interface PlannerSettings {
  perDay: number; // 0–12
  quietStart: number; // dakika, ör. 22:30 => 1350
  quietEnd: number; // dakika, ör. 08:00 => 480
}

export interface DayContent {
  date: DayKey;
  cards: WidgetCard[];
  dialog: { id: string; titleTr: string; durationSec: number } | null;
}

export interface PlannerInput {
  now: Date;
  settings: PlannerSettings;
  /** Son aktif gün (uygulamanın açıldığı/çalışıldığı) */
  lastActiveDate: DayKey | null;
  /** Bugün zaten çalışıldı mı (seri bildirimi gereksiz) */
  activeToday: boolean;
  streak: number;
  /** Bugün için zamanı gelmiş tekrar sayısı; sonraki günler için tahmin */
  dueCountByDay: Record<DayKey, number>;
  /** Plan günlerinin içerikleri (bugün, +1, +2). Paket yoksa kartlar boş olabilir. */
  days: DayContent[];
}

export interface PlannedNotification {
  id: string;
  date: Date;
  kind: NotificationKind;
  title: string;
  body: string;
  url: string;
  wordId?: string;
  quiz?: { options: [string, string]; answerIndex: 0 | 1; wordId: string };
}

export const PLAN_DAYS = 3;
export const IOS_SAFE_LIMIT = 60;
export const MAX_PER_DAY = 12;
export const INACTIVE_DAYS_THRESHOLD = 3;

/** İzin verilen pencereyi (sessiz saatler dışı) perDay eşit aralığa böler. */
export function slotTimes(settings: PlannerSettings, count: number): number[] {
  if (count <= 0) return [];
  const { quietStart, quietEnd } = settings;
  // Aktif pencere: quietEnd -> quietStart (gece yarısını geçebilir)
  const windowStart = quietEnd;
  const windowLen = ((quietStart - quietEnd + 1440) % 1440) || 1440;
  const margin = Math.min(30, Math.floor(windowLen / (count * 4)));
  const usable = windowLen - margin * 2;
  const step = count === 1 ? 0 : usable / (count - 1);
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const m = count === 1 ? windowStart + Math.floor(windowLen * 0.55) : windowStart + margin + Math.round(step * i);
    out.push(m % 1440);
  }
  return out;
}

/** Bir gün için bildirim türü sırası. */
export function kindsForDay(count: number, opts: { hasDue: boolean; hasDialog: boolean; streakReminder: boolean; inactive: boolean }): NotificationKind[] {
  if (count <= 0) return [];
  if (opts.inactive || count === 1) {
    if (opts.streakReminder) return ['streak'];
    return [opts.hasDue ? 'review' : 'word'];
  }
  const kinds: NotificationKind[] = [];
  const tail: NotificationKind[] = [];
  if (opts.streakReminder) tail.push('streak'); // akşam, son slot
  const head: NotificationKind[] = ['word', 'quiz'];
  if (opts.hasDue) head.push('review');
  if (opts.hasDialog) head.push('dialog');
  const bodyCount = count - tail.length;
  const cycle: NotificationKind[] = ['word', 'quiz'];
  for (let i = 0; i < bodyCount; i++) {
    kinds.push(i < head.length ? head[i] : cycle[(i - head.length) % cycle.length]);
  }
  // Tekrar bildirimi öğleden sonraya denk gelsin: ortadaki slotlardan birine taşı.
  const ri = kinds.indexOf('review');
  if (ri >= 0 && bodyCount >= 3) {
    kinds.splice(ri, 1);
    kinds.splice(Math.floor(bodyCount / 2), 0, 'review');
  }
  return [...kinds, ...tail];
}

export function planNotifications(input: PlannerInput): PlannedNotification[] {
  const { now, settings } = input;
  const perDaySetting = Math.max(0, Math.min(MAX_PER_DAY, Math.round(settings.perDay)));
  if (perDaySetting === 0) return [];
  const today = dayKey(now);
  const inactiveDays = input.lastActiveDate ? daysBetween(input.lastActiveDate, today) : 0;
  const inactive = inactiveDays >= INACTIVE_DAYS_THRESHOLD;
  const perDay = inactive ? 1 : perDaySetting;

  const result: PlannedNotification[] = [];
  for (let d = 0; d < PLAN_DAYS; d++) {
    const date = addDays(today, d);
    const content = input.days.find((x) => x.date === date) ?? { date, cards: [], dialog: null };
    const due = input.dueCountByDay[date] ?? 0;
    const slots = slotTimes(settings, perDay);
    const kinds = kindsForDay(perDay, {
      hasDue: due > 0,
      hasDialog: !!content.dialog,
      streakReminder: !(d === 0 && input.activeToday),
      inactive,
    });
    const usedWords = new Set<string>();
    let cardCursor = 0;
    const nextCard = (needQuiz: boolean): WidgetCard | undefined => {
      for (let tries = 0; tries < content.cards.length; tries++) {
        const c = content.cards[(cardCursor + tries) % content.cards.length];
        if (usedWords.has(c.wordId)) continue;
        if (needQuiz && !c.quiz) continue;
        cardCursor = (cardCursor + tries + 1) % content.cards.length;
        usedWords.add(c.wordId);
        return c;
      }
      return undefined;
    };

    slots.forEach((minute, i) => {
      if (isInQuietHours(minute, settings.quietStart, settings.quietEnd)) return;
      const at = atLocalMinute(date, minute);
      // Pencere gece yarısını geçiyorsa ertesi güne kayan slotlar
      if (settings.quietStart < settings.quietEnd && minute < settings.quietStart) at.setDate(at.getDate() + 1);
      if (at.getTime() <= now.getTime() + 60_000) return;
      const kind = kinds[i];
      const n = buildNotification(kind, { date, index: i, due, streak: input.streak, content, nextCard });
      if (n) result.push({ ...n, date: at });
    });
  }
  result.sort((a, b) => a.date.getTime() - b.date.getTime());
  return result.slice(0, IOS_SAFE_LIMIT);
}

function buildNotification(
  kind: NotificationKind,
  ctx: {
    date: DayKey;
    index: number;
    due: number;
    streak: number;
    content: DayContent;
    nextCard: (needQuiz: boolean) => WidgetCard | undefined;
  },
): Omit<PlannedNotification, 'date'> | null {
  const id = `${ctx.date}-${ctx.index}-${kind}`;
  switch (kind) {
    case 'word': {
      const c = ctx.nextCard(false);
      if (!c) return null;
      const t = tr.notifications.word(c.headword, c.trPronunciation, c.meaningTr);
      return { id, kind, ...t, url: `/word/${c.wordId}?src=notification`, wordId: c.wordId };
    }
    case 'quiz': {
      const c = ctx.nextCard(true) ?? ctx.nextCard(false);
      if (!c) return null;
      if (!c.quiz) {
        const t = tr.notifications.word(c.headword, c.trPronunciation, c.meaningTr);
        return { id, kind: 'word', ...t, url: `/word/${c.wordId}?src=notification`, wordId: c.wordId };
      }
      const t = tr.notifications.quiz(c.headword);
      return {
        id,
        kind,
        ...t,
        url: `/word/${c.wordId}?src=notification`,
        wordId: c.wordId,
        quiz: { options: c.quiz.options, answerIndex: c.quiz.answerIndex, wordId: c.wordId },
      };
    }
    case 'review': {
      if (ctx.due <= 0) return null;
      const minutes = Math.max(1, Math.round((ctx.due * 15) / 60));
      return { id, kind, ...tr.notifications.review(ctx.due, minutes), url: '/review/session?src=notification' };
    }
    case 'streak':
      return { id, kind, ...tr.notifications.streak(ctx.streak), url: '/game/quick?src=notification' };
    case 'dialog': {
      const d = ctx.content.dialog;
      if (!d) return null;
      return { id, kind, ...tr.notifications.dialog(d.titleTr, d.durationSec), url: `/dialog/${d.id}?src=notification` };
    }
  }
}

// ---------------------------------------------------------------------------
// Artımlı senkron: yalnızca değişen bildirimler iptal edilir / kurulur.
// ---------------------------------------------------------------------------

/** Bildirimin içerik + zaman imzası (değişmediyse yeniden kurulmaz). */
export function notificationSignature(n: PlannedNotification): string {
  return [n.date.getTime(), n.kind, n.title, n.body, n.url, n.quiz?.options.join('|') ?? '', n.quiz?.answerIndex ?? ''].join('§');
}

/**
 * Mini sınav kategori kimliği: bildirime ve şıklarına özgü. Böylece bildirim merkezinde bekleyen
 * eski bir bildirimin butonları, yeni planla başka şıklara dönüşmez. ':' ve '-' kullanılmaz.
 */
export function quizCategoryFor(n: PlannedNotification, hash: (s: string) => number): string {
  const opts = n.quiz ? n.quiz.options.join('|') : '';
  return `quiz_${n.id.replace(/[^A-Za-z0-9]/g, '_')}_${hash(opts).toString(36)}`;
}

export interface ScheduleDiff {
  cancel: string[];
  add: PlannedNotification[];
  keep: string[];
}

/** Planlanan ile sistemde kurulu olanı karşılaştırır. installed: kimlik -> kayıtlı imza */
export function diffSchedule(plan: PlannedNotification[], installed: Record<string, string>): ScheduleDiff {
  const wanted = new Map(plan.map((n) => [n.id, n]));
  const cancel: string[] = [];
  const keep: string[] = [];
  for (const [id, sig] of Object.entries(installed)) {
    const n = wanted.get(id);
    if (n && notificationSignature(n) === sig) keep.push(id);
    else cancel.push(id);
  }
  const keepSet = new Set(keep);
  return { cancel, keep, add: plan.filter((n) => !keepSet.has(n.id)) };
}
