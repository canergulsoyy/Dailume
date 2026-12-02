import { buildTimeline, cardIndexAt, DEFAULT_ROTATION, shownCardIndices, slotMinutes } from './widget-schedule';

describe('widget zaman hesabı', () => {
  it('08:00–22:00 arası 90 dakikada bir slot üretir', () => {
    const slots = slotMinutes(DEFAULT_ROTATION);
    expect(slots[0]).toBe(480);
    expect(slots[slots.length - 1]).toBeLessThan(1320);
    expect(slots).toHaveLength(10); // 08:00, 09:30, ... 21:30
  });

  it('iOS timeline: bir gün boyunca en az 8 farklı kart gösterir (Faz 4 bitti tanımı)', () => {
    const cards = Array.from({ length: 10 }, (_, i) => `card${i}`);
    const entries = buildTimeline('2026-12-01', cards, DEFAULT_ROTATION, (c) => ({ c }));
    const distinct = new Set(entries.map((e) => e.props.c));
    expect(distinct.size).toBeGreaterThanOrEqual(8);
    expect(entries[0].date.getHours()).toBe(0);
    expect(entries.every((e, i) => i === 0 || e.date > entries[i - 1].date)).toBe(true);
  });

  it('şu andan itibaren timeline: geçerli kart şimdi, gelecek girişler sonra', () => {
    const cards = ['a', 'b', 'c', 'd'];
    const now = new Date(2026, 11, 1, 10, 0);
    const entries = buildTimeline('2026-12-01', cards, DEFAULT_ROTATION, (c) => c, now);
    expect(entries[0].date).toEqual(now);
    expect(entries[0].props).toBe('b'); // 09:30 slotu
    expect(entries.slice(1).every((e) => e.date > now)).toBe(true);
  });

  it('Android seçimi iOS timeline ile aynı kartı verir', () => {
    const cards = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const entries = buildTimeline('2026-12-01', cards, DEFAULT_ROTATION, (_c, i) => i);
    for (const e of entries) {
      const minute = e.date.getHours() * 60 + e.date.getMinutes();
      expect(cardIndexAt(minute, cards.length, DEFAULT_ROTATION)).toBe(e.props);
    }
  });

  it('kart yoksa boş', () => {
    expect(buildTimeline('2026-12-01', [], DEFAULT_ROTATION, (c) => c)).toEqual([]);
    expect(cardIndexAt(600, 0, DEFAULT_ROTATION)).toBe(-1);
  });

  it('gösterilmiş kartları zaman aralığından hesaplar (word_seen)', () => {
    const from = new Date(2026, 11, 1, 7, 0);
    const to = new Date(2026, 11, 1, 11, 0);
    // 00:00 -> 0, 08:00 -> 0, 09:30 -> 1, 11:00 -> 2 (11:00 dahil değil)
    expect(shownCardIndices('2026-12-01', 8, DEFAULT_ROTATION, from, to)).toEqual([0, 1]);
    // Başka günün aralığı yok sayılır
    expect(shownCardIndices('2026-12-02', 8, DEFAULT_ROTATION, from, to)).toEqual([]);
  });
});
