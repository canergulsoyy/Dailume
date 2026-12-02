import { tr } from '../i18n/tr';
import { dayKey, daysBetween } from './date';

/** "Sonraki tekrar: 3 gün sonra" gibi göreli gelecek zaman (PLAN 5.4). */
export function relativeFuture(target: Date, now: Date): string {
  const ms = target.getTime() - now.getTime();
  if (ms <= 60_000) return tr.relative.now;
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return tr.relative.minutes(minutes);
  const hours = Math.round(minutes / 60);
  const days = daysBetween(dayKey(now), dayKey(target));
  if (days === 0) return hours < 24 ? tr.relative.hours(hours) : tr.relative.today;
  if (days === 1) return tr.relative.tomorrow;
  if (days < 45) return tr.relative.days(days);
  return tr.relative.months(Math.round(days / 30));
}

/** Rating butonları için kısa aralık etiketi: "1 dk", "3 sa", "3 g", "2 ay" */
export function shortInterval(target: Date, now: Date): string {
  const minutes = Math.max(1, Math.round((target.getTime() - now.getTime()) / 60_000));
  if (minutes < 60) return `${minutes} dk`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} sa`;
  const days = Math.round(hours / 24);
  if (days < 45) return `${days} g`;
  return `${Math.round(days / 30)} ay`;
}

export function greeting(now: Date): string {
  const h = now.getHours();
  if (h < 12) return tr.today.greetingMorning;
  if (h < 18) return tr.today.greetingDay;
  return tr.today.greetingEvening;
}

const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

export function formatDateTr(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
