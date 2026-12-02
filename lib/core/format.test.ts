import { formatDateTr, relativeFuture, shortInterval } from './format';

describe('göreli zaman', () => {
  const now = new Date(2026, 11, 1, 10, 0);
  it('dakika, saat, yarın, gün, ay', () => {
    expect(relativeFuture(new Date(2026, 11, 1, 10, 10), now)).toBe('10 dakika sonra');
    expect(relativeFuture(new Date(2026, 11, 1, 13, 0), now)).toBe('3 saat sonra');
    expect(relativeFuture(new Date(2026, 11, 2, 9, 0), now)).toBe('yarın');
    expect(relativeFuture(new Date(2026, 11, 4, 9, 0), now)).toBe('3 gün sonra');
    expect(relativeFuture(new Date(2027, 2, 1, 9, 0), now)).toBe('3 ay sonra');
    expect(relativeFuture(new Date(2026, 11, 1, 9, 0), now)).toBe('şimdi');
  });
  it('kısa aralık etiketleri', () => {
    expect(shortInterval(new Date(now.getTime() + 60_000), now)).toBe('1 dk');
    expect(shortInterval(new Date(now.getTime() + 3 * 86_400_000), now)).toBe('3 g');
  });
  it('tarih', () => {
    expect(formatDateTr('2026-12-01')).toBe('1 Ara 2026');
  });
});
