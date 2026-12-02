import { buildHeatmap, displayStreak, EMPTY_STREAK, goalProgress, isGoalMet, registerActivity, weeklyBars } from '.';

describe('seri (PLAN 5.9)', () => {
  it('ilk aktivite seriyi 1 yapar, aynı gün tekrar artırmaz', () => {
    const s1 = registerActivity(EMPTY_STREAK, '2026-12-01');
    expect(s1.current).toBe(1);
    expect(registerActivity(s1, '2026-12-01')).toBe(s1);
  });

  it('ardışık günlerde artar, en uzun seriyi tutar', () => {
    let s = EMPTY_STREAK;
    for (let d = 1; d <= 5; d++) s = registerActivity(s, `2026-12-0${d}`);
    expect(s.current).toBe(5);
    expect(s.longest).toBe(5);
  });

  it('her 7 günde 1 dondurma hakkı, en fazla 2', () => {
    let s = EMPTY_STREAK;
    for (let d = 1; d <= 28; d++) s = registerActivity(s, `2026-11-${String(d).padStart(2, '0')}`);
    expect(s.current).toBe(28);
    expect(s.freezes).toBe(2);
  });

  it('kaçırılan gün dondurma hakkıyla kapanır', () => {
    const s = { current: 7, longest: 7, lastActiveDate: '2026-12-01', freezes: 1 };
    const next = registerActivity(s, '2026-12-03');
    expect(next.current).toBe(8);
    expect(next.freezes).toBe(0);
  });

  it('hak yetmezse seri 1\'den başlar ama en uzun korunur', () => {
    const s = { current: 7, longest: 10, lastActiveDate: '2026-12-01', freezes: 1 };
    const next = registerActivity(s, '2026-12-05');
    expect(next.current).toBe(1);
    expect(next.longest).toBe(10);
  });

  it('görüntülenen seri: kopmuşsa 0', () => {
    const s = { current: 5, longest: 5, lastActiveDate: '2026-12-01', freezes: 0 };
    expect(displayStreak(s, '2026-12-02')).toBe(5);
    expect(displayStreak(s, '2026-12-03')).toBe(0);
  });
});

describe('günlük hedef', () => {
  const t = { newWords: 5, reviews: 10, minutes: 5 };
  it('hepsi tamamlanınca hedef karşılanır', () => {
    expect(isGoalMet({ newWords: 5, reviews: 10, minutes: 5 }, t)).toBe(true);
    expect(isGoalMet({ newWords: 5, reviews: 3, minutes: 5 }, t)).toBe(false);
  });
  it('tekrar hedefi yoksa yeni kelime + dakika yeter', () => {
    expect(goalProgress({ newWords: 5, reviews: 0, minutes: 5 }, { ...t, reviews: 0 }).total).toBeCloseTo(1);
  });
});

describe('ısı haritası ve haftalık çubuk', () => {
  it('12x7 hücre; bugün son sütunda; gelecek işaretli', () => {
    const grid = buildHeatmap([{ date: '2026-12-01', newWords: 1, reviews: 1, minutes: 1, xp: 50, goalMet: true }], '2026-12-01');
    expect(grid).toHaveLength(12);
    expect(grid.every((c) => c.length === 7)).toBe(true);
    const last = grid[11];
    const today = last.find((c) => c.date === '2026-12-01')!; // Salı
    expect(today.level).toBe(4);
    expect(last.filter((c) => c.future)).toHaveLength(5);
  });
  it('haftalık çubuk Pazartesiden başlar', () => {
    const bars = weeklyBars([], '2026-12-03');
    expect(bars[0].date).toBe('2026-11-30');
    expect(bars).toHaveLength(7);
  });
});
