import { addDays, dayKey, isInQuietHours } from '../core/date';
import { WidgetCard } from '../daily-pack';
import { diffSchedule, IOS_SAFE_LIMIT, kindsForDay, notificationSignature, planNotifications, PlannerInput, quizCategoryFor, slotTimes } from '.';

const card = (i: number, quiz = i % 2 === 1): WidgetCard => ({
  wordId: `w${i}`,
  headword: `word${i}`,
  trPronunciation: `vörd${i}`,
  meaningTr: `anlam${i}`,
  exampleEn: '',
  isNew: true,
  quiz: quiz ? { question: `word${i} ne demek?`, options: [`anlam${i}`, 'x'], answerIndex: 0 } : null,
});

const QUIET = { quietStart: 22 * 60 + 30, quietEnd: 8 * 60 };

function input(over: Partial<PlannerInput> = {}): PlannerInput {
  const now = new Date(2026, 11, 1, 6, 0); // 06:00, sessiz saat
  const today = dayKey(now);
  return {
    now,
    settings: { perDay: 4, ...QUIET },
    lastActiveDate: today,
    activeToday: false,
    streak: 7,
    dueCountByDay: { [today]: 12 },
    days: [0, 1, 2].map((d) => ({
      date: addDays(today, d),
      cards: Array.from({ length: 10 }, (_, i) => card(i)),
      dialog: { id: 'd1', titleTr: 'Kafede sipariş', durationSec: 40 },
    })),
    ...over,
  };
}

describe('planNotifications (PLAN 5.3)', () => {
  it('ileriye dönük 3 günü planlar, günde ayarlanan sayıda', () => {
    const plan = planNotifications(input());
    expect(plan).toHaveLength(12);
    const days = new Set(plan.map((p) => dayKey(p.date)));
    expect(days.size).toBe(3);
  });

  it('sessiz saatlerde hiç bildirim yok', () => {
    for (const perDay of [1, 4, 8, 12]) {
      const plan = planNotifications(input({ settings: { perDay, ...QUIET } }));
      for (const n of plan) {
        const m = n.date.getHours() * 60 + n.date.getMinutes();
        expect(isInQuietHours(m, QUIET.quietStart, QUIET.quietEnd)).toBe(false);
      }
    }
  });

  it('gece yarısını geçen aktif pencere (sessiz 02:00–10:00) de sessiz saate düşmez', () => {
    const settings = { perDay: 6, quietStart: 120, quietEnd: 600 };
    const plan = planNotifications(input({ settings }));
    expect(plan.length).toBeGreaterThan(0);
    for (const n of plan) {
      expect(isInQuietHours(n.date.getHours() * 60 + n.date.getMinutes(), 120, 600)).toBe(false);
    }
  });

  it('aynı kelime aynı gün iki kez bildirilmez', () => {
    const plan = planNotifications(input({ settings: { perDay: 12, ...QUIET } }));
    const byDay = new Map<string, string[]>();
    for (const n of plan) {
      if (!n.wordId) continue;
      const k = dayKey(n.date);
      byDay.set(k, [...(byDay.get(k) ?? []), n.wordId]);
    }
    for (const ids of byDay.values()) expect(new Set(ids).size).toBe(ids.length);
  });

  it('kullanıcı 3 gün açmazsa günde 1 bildirime iner', () => {
    const now = new Date(2026, 11, 1, 6, 0);
    const plan = planNotifications(input({ lastActiveDate: addDays(dayKey(now), -3) }));
    expect(plan).toHaveLength(3);
    expect(plan.every((p) => p.kind === 'streak')).toBe(true);
  });

  it('iOS 64 bekleyen bildirim sınırının altında kalır', () => {
    const plan = planNotifications(input({ settings: { perDay: 12, ...QUIET } }));
    expect(plan.length).toBeLessThanOrEqual(IOS_SAFE_LIMIT);
  });

  it('geçmiş saatleri atlar', () => {
    const now = new Date(2026, 11, 1, 15, 0);
    const plan = planNotifications(input({ now }));
    expect(plan.every((p) => p.date > now)).toBe(true);
  });

  it('bugün aktifse bugün için seri bildirimi kurmaz', () => {
    const plan = planNotifications(input({ activeToday: true }));
    const today = dayKey(new Date(2026, 11, 1));
    expect(plan.filter((p) => dayKey(p.date) === today && p.kind === 'streak')).toHaveLength(0);
  });

  it('günlük 0 ise plan boş', () => {
    expect(planNotifications(input({ settings: { perDay: 0, ...QUIET } }))).toEqual([]);
  });

  it('mini sınav bildiriminde iki şık ve doğru cevap var; derin bağlantılar tanımlı', () => {
    const plan = planNotifications(input());
    const quiz = plan.find((p) => p.kind === 'quiz')!;
    expect(quiz.quiz!.options).toHaveLength(2);
    expect(quiz.body).toContain('ne demek?');
    expect(plan.find((p) => p.kind === 'review')!.url).toContain('/review/session');
    expect(plan.find((p) => p.kind === 'streak')!.url).toContain('/game/quick');
  });
});

describe('kindsForDay ve slotTimes', () => {
  it('tekrar yoksa review türü üretmez; seri bildirimi son slottadır', () => {
    const k = kindsForDay(4, { hasDue: false, hasDialog: true, streakReminder: true, inactive: false });
    expect(k).not.toContain('review');
    expect(k[k.length - 1]).toBe('streak');
  });
  it('slotlar artan sırada ve pencere içinde', () => {
    const s = slotTimes({ perDay: 5, ...QUIET }, 5);
    expect(s).toEqual([...s].sort((a, b) => a - b));
    expect(s[0]).toBeGreaterThanOrEqual(QUIET.quietEnd);
    expect(s[s.length - 1]).toBeLessThan(QUIET.quietStart);
  });
});

describe('artımlı bildirim senkronu', () => {
  it('değişmeyen bildirimler korunur, değişenler ve fazlalar yeniden kurulur', () => {
    const plan = planNotifications(input());
    const installed = Object.fromEntries(plan.map((n) => [n.id, notificationSignature(n)]));
    expect(diffSchedule(plan, installed)).toMatchObject({ cancel: [], add: [] });

    const changed = { ...plan[0], body: 'farklı' };
    const d = diffSchedule([changed, ...plan.slice(1)], { ...installed, eski: 'x' });
    expect(d.cancel.sort()).toEqual([plan[0].id, 'eski'].sort());
    expect(d.add.map((n) => n.id)).toEqual([plan[0].id]);
  });
  it('kategori kimliği bildirime ve şıklara özgü, izinli karakterler', () => {
    const plan = planNotifications(input());
    const q = plan.find((n) => n.quiz)!;
    const id = quizCategoryFor(q, (s) => s.length);
    expect(id).toMatch(/^quiz_[A-Za-z0-9_]+$/);
    const other = { ...q, quiz: { ...q.quiz!, options: ['a', 'bb'] as [string, string] } };
    expect(quizCategoryFor(other, (s) => s.length)).not.toBe(id);
  });
});
