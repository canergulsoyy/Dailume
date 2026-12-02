import { atLocalMinute, DayKey, dayKey } from '../core/date';

/**
 * Widget kart rotasyonu (PLAN 2.2, 5.2). iOS'ta timeline girişleri üretilir,
 * Android'de aynı formülle o anki kart seçilir; böylece iki platform aynı kartı gösterir.
 */

export interface RotationSettings {
  startMinute: number; // 08:00 => 480
  endMinute: number; // 22:00 => 1320
  intervalMinutes: number; // 90
}

export const DEFAULT_ROTATION: RotationSettings = { startMinute: 8 * 60, endMinute: 22 * 60, intervalMinutes: 90 };

/** Gün içindeki slot başlangıçları (dakika). İlk slot gece yarısından başlar ve 1. kartı gösterir. */
export function slotMinutes(s: RotationSettings): number[] {
  const out: number[] = [];
  for (let m = s.startMinute; m < s.endMinute; m += s.intervalMinutes) out.push(m);
  return out;
}

/** Verilen andaki kart indeksi. 08:00 öncesi ilk kart, 22:00 sonrası son slotun kartı. */
export function cardIndexAt(minute: number, cardCount: number, s: RotationSettings): number {
  if (cardCount <= 0) return -1;
  const slots = slotMinutes(s);
  let idx = 0;
  for (let i = 0; i < slots.length; i++) if (minute >= slots[i]) idx = i;
  return idx % cardCount;
}

export interface TimelineEntry<T> {
  date: Date;
  props: T;
}

/** iOS timeline: günün başı + her slot için bir giriş. */
export function buildTimeline<C, P>(
  day: DayKey,
  cards: C[],
  s: RotationSettings,
  toProps: (card: C, index: number) => P,
  now?: Date,
): TimelineEntry<P>[] {
  if (cards.length === 0) return [];
  const entries: TimelineEntry<P>[] = [{ date: atLocalMinute(day, 0), props: toProps(cards[0], 0) }];
  slotMinutes(s).forEach((m, i) => {
    if (m === 0) return;
    const index = i % cards.length;
    entries.push({ date: atLocalMinute(day, m), props: toProps(cards[index], index) });
  });
  if (!now) return entries;
  // Geçmiş girişlerden yalnızca şu an geçerli olanı tut.
  const past = entries.filter((e) => e.date.getTime() <= now.getTime());
  const future = entries.filter((e) => e.date.getTime() > now.getTime());
  const current = past[past.length - 1];
  return current ? [{ ...current, date: now }, ...future] : future;
}

/**
 * Widget'ta [from, to] aralığında gösterilmiş kart indeksleri (PLAN 5.2:
 * "Widget'tan görülen kelime bir sonraki açılışta word_seen olarak kaydedilir").
 * Yalnızca pakete ait gün dikkate alınır.
 */
export function shownCardIndices(day: DayKey, cardCount: number, s: RotationSettings, from: Date, to: Date): number[] {
  if (cardCount <= 0 || to.getTime() <= from.getTime()) return [];
  const dayStart = atLocalMinute(day, 0).getTime();
  const dayEnd = dayStart + 24 * 60 * 60_000;
  const a = Math.max(from.getTime(), dayStart);
  const b = Math.min(to.getTime(), dayEnd);
  if (b <= a) return [];
  const starts = [0, ...slotMinutes(s).filter((m) => m > 0)];
  const indexFor = (k: number) => (k === 0 ? 0 : (slotMinutes(s).indexOf(starts[k]) % cardCount));
  const result = new Set<number>();
  for (let k = 0; k < starts.length; k++) {
    const segStart = dayStart + starts[k] * 60_000;
    const segEnd = k + 1 < starts.length ? dayStart + starts[k + 1] * 60_000 : dayEnd;
    if (segEnd > a && segStart < b) result.add(indexFor(k));
  }
  return [...result].sort((x, y) => x - y);
}

export function currentCardIndex(now: Date, cardCount: number, s: RotationSettings): number {
  return cardIndexAt(now.getHours() * 60 + now.getMinutes(), cardCount, s);
}

export { dayKey };
