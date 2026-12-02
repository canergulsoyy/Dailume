import { PLACEMENT_QUESTIONS, scorePlacement } from '.';

describe('yerleştirme testi', () => {
  it('15 soru, her birinde geçerli cevap', () => {
    expect(PLACEMENT_QUESTIONS).toHaveLength(15);
    for (const q of PLACEMENT_QUESTIONS) expect(q.answer).toBeLessThan(q.options.length);
  });
  it('hiç bilmeyen Pre-A1 başlar', () => {
    expect(scorePlacement(PLACEMENT_QUESTIONS.map(() => -1)).level).toBe('preA1');
  });
  it('yalnız Pre-A1 sorularını bilen A1 önerilir', () => {
    const a = PLACEMENT_QUESTIONS.map((q) => (q.level === 'preA1' ? q.answer : -1));
    expect(scorePlacement(a).level).toBe('A1');
  });
  it('Pre-A1 ve A1 bilen A2 önerilir', () => {
    const a = PLACEMENT_QUESTIONS.map((q) => (q.level === 'preA1' || q.level === 'A1' ? q.answer : -1));
    expect(scorePlacement(a).level).toBe('A2');
  });
  it('hepsini bilen v1 tavanı olan A2\'de kalır', () => {
    const r = scorePlacement(PLACEMENT_QUESTIONS.map((q) => q.answer));
    expect(r.level).toBe('A2');
    expect(r.correct).toBe(15);
  });
});
