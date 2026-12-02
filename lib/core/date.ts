/**
 * Yerel gün hesapları. DB'de tarihler UTC ISO saklanır; "gün" kavramı cihazın
 * yerel saat dilimine göredir (PLAN 3.3). Saat her zaman parametre olarak verilir.
 */

export type DayKey = string; // 'YYYY-MM-DD' (yerel)

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export function dayKey(date: Date): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Yerel takvimde gün başlangıcı (00:00). */
export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function parseDayKey(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = parseDayKey(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/** b - a, gün cinsinden (yerel takvim; DST'den etkilenmez). */
export function daysBetween(a: DayKey, b: DayKey): number {
  const da = parseDayKey(a);
  const db = parseDayKey(b);
  const utcA = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
  const utcB = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

/** 'HH:MM' -> dakika (gün içi). */
export function parseHm(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}

export function formatHm(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** Belirli bir yerel günün belirli dakikasına denk gelen Date. */
export function atLocalMinute(key: DayKey, minuteOfDay: number): Date {
  const d = parseDayKey(key);
  d.setHours(Math.floor(minuteOfDay / 60), minuteOfDay % 60, 0, 0);
  return d;
}

export function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** Sessiz saat aralığında mı? Aralık gece yarısını geçebilir (22:30–08:00). */
export function isInQuietHours(minute: number, quietStart: number, quietEnd: number): boolean {
  if (quietStart === quietEnd) return false;
  if (quietStart < quietEnd) return minute >= quietStart && minute < quietEnd;
  return minute >= quietStart || minute < quietEnd;
}

export function weekdayMondayFirst(key: DayKey): number {
  return (parseDayKey(key).getDay() + 6) % 7;
}
