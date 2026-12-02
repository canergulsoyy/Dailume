import { WordProgress } from '../core/types';
import { buildReviewQueue, createSrsEngine, isDue, isHardWord, isLearned, SrsEngine } from '.';

let srs: SrsEngine;
beforeAll(async () => {
  srs = await createSrsEngine();
});

const t0 = new Date('2026-12-01T09:00:00Z');
const plusDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

describe('SRS (PLAN 5.6)', () => {
  it('yeni ilerleme hemen zamanı gelmiş olarak başlar', () => {
    const p = srs.newProgress('w1', t0);
    expect(p.state).toBe('new');
    expect(isDue(p, t0)).toBe(true);
  });

  it('İyi cevap due tarihini ileri atar; Tekrar daha yakına', () => {
    const p = srs.newProgress('w1', t0);
    const good = srs.rate(p, 'good', t0, 'review');
    const again = srs.rate(p, 'again', t0, 'review');
    expect(good.applied).toBe(true);
    expect(new Date(good.progress.due!).getTime()).toBeGreaterThan(new Date(again.progress.due!).getTime());
    expect(good.progress.reps).toBe(1);
    expect(good.progress.lastReview).toBe(t0.toISOString());
  });

  it('Kolay > İyi > Zor > Tekrar sıralaması (önizleme)', () => {
    const p = srs.rate(srs.newProgress('w1', t0), 'good', t0, 'review').progress;
    const at = new Date(p.due!);
    const prev = srs.preview(p, at);
    expect(prev.easy.getTime()).toBeGreaterThan(prev.good.getTime());
    expect(prev.good.getTime()).toBeGreaterThan(prev.hard.getTime());
    expect(prev.hard.getTime()).toBeGreaterThan(prev.again.getTime());
  });

  it('düşük ağırlık: oyun/widget/bildirim yalnızca zamanı gelmişse uygulanır', () => {
    const p = srs.rate(srs.newProgress('w1', t0), 'good', t0, 'review').progress;
    const early = srs.signal(p, true, plusDays(t0, 0.1), 'game');
    expect(early.applied).toBe(false);
    expect(early.progress).toBe(p);
    const due = new Date(p.due!);
    const onTime = srs.signal(p, false, due, 'widget');
    expect(onTime.applied).toBe(true);
    expect(onTime.progress.lapses).toBeGreaterThanOrEqual(p.lapses);
  });

  it('tekrar oturumu zamanı gelmemiş kartı da günceller', () => {
    const p = srs.rate(srs.newProgress('w1', t0), 'good', t0, 'review').progress;
    expect(srs.rate(p, 'good', plusDays(t0, 0.1), 'review').applied).toBe(true);
  });

  it('art arda iyi cevaplarla kelime "öğrenildi" olur (state=review, stability ≥ 21)', () => {
    let p = srs.newProgress('w1', t0);
    let now = t0;
    let learnedEvent = false;
    for (let i = 0; i < 10 && !isLearned(p); i++) {
      const r = srs.rate(p, 'good', now, 'review');
      p = r.progress;
      learnedEvent = learnedEvent || r.becameLearned;
      now = new Date(p.due!);
    }
    expect(isLearned(p)).toBe(true);
    expect(p.masteredAt).not.toBeNull();
    expect(learnedEvent).toBe(true);
  });

  it('5 kez Tekrar alan kelime zor kelimedir', () => {
    expect(isHardWord(4)).toBe(false);
    expect(isHardWord(5)).toBe(true);
  });

  it('tekrar kuyruğu: en çok geciken önce, en fazla 20 kart', () => {
    const items: WordProgress[] = Array.from({ length: 30 }, (_, i) => ({
      ...srs.newProgress(`w${i}`, t0),
      due: plusDays(t0, -i).toISOString(),
    }));
    const q = buildReviewQueue([...items, { ...srs.newProgress('future', t0), due: plusDays(t0, 3).toISOString() }], t0);
    expect(q).toHaveLength(20);
    expect(q[0].wordId).toBe('w29');
    expect(q.find((x) => x.wordId === 'future')).toBeUndefined();
  });
});
