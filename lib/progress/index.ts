import { addDays, daysBetween, DayKey, weekdayMondayFirst } from '../core/date';
import { DailyStat, Streak } from '../core/types';

/** XP değerleri (PLAN 5.9) */
export const XP = {
  newWord: 10,
  correctReview: 5,
  gameCorrect: 2,
  dialogComplete: 15,
} as const;

export const FREEZE_EVERY_DAYS = 7;
export const MAX_FREEZES = 2;

export const EMPTY_STREAK: Streak = { current: 0, longest: 0, lastActiveDate: null, freezes: 0 };

/**
 * Bir günde aktivite kaydedildiğinde seriyi günceller.
 * - Aynı gün: değişiklik yok
 * - Dün aktifti: +1
 * - Aradaki kaçırılan günler dondurma hakkıyla kapatılabiliyorsa: haklar düşer, +1
 * - Aksi halde: seri 1'den başlar
 * Her 7 günlük seride 1 dondurma hakkı kazanılır (en fazla 2 birikir).
 */
export function registerActivity(streak: Streak, today: DayKey): Streak {
  if (streak.lastActiveDate === today) return streak;
  let current: number;
  let freezes = streak.freezes;
  if (!streak.lastActiveDate) {
    current = 1;
  } else {
    const gap = daysBetween(streak.lastActiveDate, today);
    if (gap <= 0) return streak; // saat geri alınmış; yok say
    const missed = gap - 1;
    if (missed === 0) current = streak.current + 1;
    else if (missed <= freezes && streak.current > 0) {
      freezes -= missed;
      current = streak.current + 1;
    } else current = 1;
  }
  if (current > 0 && current % FREEZE_EVERY_DAYS === 0) freezes = Math.min(MAX_FREEZES, freezes + 1);
  return { current, longest: Math.max(streak.longest, current), lastActiveDate: today, freezes };
}

/** Bugün görüntülenecek seri: kopmuşsa (ve dondurma yetmiyorsa) 0 gösterilir. */
export function displayStreak(streak: Streak, today: DayKey): number {
  if (!streak.lastActiveDate) return 0;
  const gap = daysBetween(streak.lastActiveDate, today);
  if (gap <= 1) return streak.current;
  return gap - 1 <= streak.freezes ? streak.current : 0;
}

export interface GoalTargets {
  newWords: number;
  reviews: number;
  minutes: number;
}

/** Günlük hedef ilerlemesi 0..1 (yeni kelime %50, tekrar %30, dakika %20). */
export function goalProgress(stat: Pick<DailyStat, 'newWords' | 'reviews' | 'minutes'>, t: GoalTargets): {
  total: number;
  newWords: number;
  reviews: number;
  minutes: number;
} {
  const f = (v: number, target: number) => (target <= 0 ? 1 : Math.min(1, v / target));
  const nw = f(stat.newWords, t.newWords);
  const rv = f(stat.reviews, t.reviews);
  const mn = f(stat.minutes, t.minutes);
  const total = t.reviews <= 0 ? nw * 0.7 + mn * 0.3 : nw * 0.5 + rv * 0.3 + mn * 0.2;
  return { total: Math.min(1, total), newWords: nw, reviews: rv, minutes: mn };
}

export function isGoalMet(stat: Pick<DailyStat, 'newWords' | 'reviews' | 'minutes'>, t: GoalTargets): boolean {
  return goalProgress(stat, t).total >= 0.999;
}

export interface HeatCell {
  date: DayKey;
  xp: number;
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
}

/** 12 haftalık ısı haritası: sütun = hafta (Pazartesi başlangıçlı), satır = gün. */
export function buildHeatmap(stats: DailyStat[], today: DayKey, weeks = 12): HeatCell[][] {
  const byDate = new Map(stats.map((s) => [s.date, s.xp]));
  const todayWeekday = weekdayMondayFirst(today);
  const firstMonday = addDays(today, -todayWeekday - (weeks - 1) * 7);
  const max = Math.max(1, ...stats.map((s) => s.xp));
  const columns: HeatCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(firstMonday, w * 7 + d);
      const xp = byDate.get(date) ?? 0;
      const future = daysBetween(today, date) > 0;
      const ratio = xp / max;
      const level = (xp <= 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.75 ? 3 : 4) as HeatCell['level'];
      col.push({ date, xp, level, future });
    }
    columns.push(col);
  }
  return columns;
}

/** Bu haftanın (Pzt–Paz) günlük XP'leri. */
export function weeklyBars(stats: DailyStat[], today: DayKey): { date: DayKey; xp: number }[] {
  const monday = addDays(today, -weekdayMondayFirst(today));
  const byDate = new Map(stats.map((s) => [s.date, s.xp]));
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return { date, xp: byDate.get(date) ?? 0 };
  });
}

/** Haftada en az 4 gün aktif mi? (kuzey yıldızı metriği, PLAN 8.2) */
export function activeDaysInWeek(stats: DailyStat[], today: DayKey): number {
  return weeklyBars(stats, today).filter((d) => d.xp > 0).length;
}
