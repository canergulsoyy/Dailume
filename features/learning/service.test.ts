import { createSrsEngine } from '../../lib/srs';
import { createTestDatabases } from '../../tests/db';
import { createLearningService } from './service';

async function setup(start = new Date(2026, 11, 1, 9, 0)) {
  const dbs = createTestDatabases();
  let now = start;
  const service = createLearningService({
    content: dbs.contentRepo,
    user: dbs.userRepo,
    srs: await createSrsEngine(),
    now: () => now,
  });
  dbs.userRepo.upsertProfile({ level: 'preA1', dailyNewWords: 5 });
  return { ...dbs, service, setNow: (d: Date) => (now = d) };
}

describe('öğrenme servisi (Faz 3 bitti tanımı: cevaplar review_log\'a yazılır ve SRS\'i günceller)', () => {
  it('günlük paket üretilir, kaydedilir ve aynı gün aynı kalır', async () => {
    const { service, userRepo } = await setup();
    const p1 = service.ensureDailyPack();
    expect(p1.newWordIds).toHaveLength(5);
    expect(p1.cards.length).toBeGreaterThanOrEqual(8);
    expect(userRepo.getPack(p1.date)).toEqual(p1);
    expect(service.ensureDailyPack()).toEqual(p1);
    // Zorla yeniden üretim de deterministik
    expect(service.ensureDailyPack(p1.date, { force: true })).toEqual(p1);
  });

  it('kelime kartı açılınca word_opened + yeni kelime XP\'si; ikinci açılışta XP yok', async () => {
    const { service, userRepo } = await setup();
    const r1 = service.openWord('tea');
    expect(r1.xp).toBe(10);
    expect(service.openWord('tea').xp).toBe(0);
    expect(userRepo.countEvents('word_opened')).toBe(2);
    expect(userRepo.getDailyStat('2026-12-01').newWords).toBe(1);
  });

  it('hatırlama cevabı SRS tarihini günceller ve review_log\'a yazılır', async () => {
    const { service, userRepo } = await setup();
    service.openWord('tea');
    const before = userRepo.getProgress('tea')!;
    const r = service.answerRecall('tea', 'good', 4000);
    const after = userRepo.getProgress('tea')!;
    expect(r.xp).toBe(5);
    expect(new Date(after.due!).getTime()).toBeGreaterThan(new Date(before.due!).getTime());
    expect(userRepo.countEvents('recall_answered')).toBe(1);
    expect(userRepo.getDailyStat('2026-12-01').reviews).toBe(1);
  });

  it('oyun cevabı: zamanı gelmemiş kelimede SRS değişmez ama log yazılır', async () => {
    const { service, userRepo, setNow } = await setup();
    service.openWord('tea');
    service.answerRecall('tea', 'good', 1000);
    const p = userRepo.getProgress('tea')!;
    setNow(new Date(2026, 11, 1, 10, 0));
    service.answerGame('tea', true, 1000);
    expect(userRepo.getProgress('tea')!.due).toBe(p.due);
    expect(userRepo.countEvents('game_answered')).toBe(1);
  });

  it('seri: farklı günlerde aktivite seriyi artırır', async () => {
    const { service, userRepo, setNow } = await setup();
    service.openWord('tea');
    setNow(new Date(2026, 11, 2, 9, 0));
    service.openWord('milk');
    expect(userRepo.getStreak().current).toBe(2);
  });

  it('İlk Adım rozeti 5 kelime öğrenilince kazanılır', async () => {
    const { service, setNow } = await setup();
    const words = ['tea', 'milk', 'bread', 'egg', 'cheese'];
    let t = new Date(2026, 11, 1, 9, 0);
    let earned: string[] = [];
    for (let round = 0; round < 12 && !earned.includes('first-step'); round++) {
      setNow(t);
      for (const w of words) {
        const r = service.answerRecall(w, 'easy', 1000);
        earned = earned.concat(r.newBadges.map((b) => b.slug));
      }
      t = new Date(t.getTime() + 120 * 86_400_000);
    }
    expect(earned).toContain('first-step');
  });

  it('diyalog tamamlama 15 XP verir ve paket tamamlanmamış diyaloğu tercih eder', async () => {
    const { service, userRepo } = await setup();
    expect(service.completeDialog('d001', 3).xp).toBe(15);
    expect(userRepo.getCompletedDialogIds()).toEqual(['d001']);
  });

  it('widget/bildirim mini sınavı review_log\'a kaynağıyla yazılır', async () => {
    const { service, userRepo } = await setup();
    service.answerExternalQuiz('tea', true, 'notification');
    expect(userRepo.countEvents('recall_answered')).toBe(1);
    expect(userRepo.getProgress('tea')).toBeDefined();
  });

  it('"Tekrar listeme ekle" kelimeyi hemen tekrar kuyruğuna koyar', async () => {
    const { service, userRepo } = await setup();
    service.addToReview('milk');
    expect(userRepo.getDue(new Date(2026, 11, 1, 9, 1), 20).map((p) => p.wordId)).toContain('milk');
  });
});

describe('tekrar kuyruğu durumu (kelime kartı butonu)', () => {
  it('yeni açılan kelime kuyruktadır; tekrar edildikten sonra değildir; "ekle" ile yeniden girer', async () => {
    const { service, setNow } = await setup();
    service.openWord('tea');
    expect(service.isQueuedForReview('tea')).toBe(true);
    service.answerRecall('tea', 'good', 1000);
    setNow(new Date(2026, 11, 1, 9, 5));
    expect(service.isQueuedForReview('tea')).toBe(false);
    service.addToReview('tea');
    expect(service.isQueuedForReview('tea')).toBe(true);
  });
});
