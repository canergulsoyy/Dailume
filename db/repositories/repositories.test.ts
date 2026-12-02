import { createTestDatabases } from '../../tests/db';

describe('içerik repository (bellek içi SQLite)', () => {
  const { contentRepo } = createTestDatabases();

  it('sürüm, kategoriler ve kelimeler okunur', () => {
    expect(contentRepo.getVersion()).toBe(1);
    expect(contentRepo.getCategories()).toHaveLength(20);
    expect(contentRepo.getAllWords().length).toBeGreaterThanOrEqual(200);
  });

  it('kelime anlamları ve cümleler bağlanır', () => {
    const tea = contentRepo.getWord('tea')!;
    expect(tea.meaningTr).toBe('çay');
    expect(contentRepo.getSenses('tea')[0].exampleEn).toContain('tea');
    expect(contentRepo.getSentencesForWord('tea').map((s) => s.id)).toContain('s001');
  });

  it('diyalog satırları sırayla ve 3 soru ile gelir', () => {
    const lines = contentRepo.getDialogLines('d001');
    expect(lines.length).toBeGreaterThanOrEqual(6);
    expect(lines.map((l) => l.order)).toEqual([...lines.map((l) => l.order)].sort((a, b) => a - b));
    const qs = contentRepo.getDialogQuestions('d001');
    expect(qs).toHaveLength(3);
    expect(Array.isArray(qs[0].options)).toBe(true);
  });

  it('rozet kuralları JSON\'dan çözülür', () => {
    const defs = contentRepo.getBadgeDefs();
    expect(defs.find((b) => b.slug === 'first-step')!.rule).toEqual({ type: 'words_learned', count: 5 });
  });

  it('diyalog satırındaki kelimeden sözlük kaydı bulunur (çekimli)', () => {
    expect(contentRepo.findWordByText('cooks,')!.id).toBe('cook');
    expect(contentRepo.findWordByText('Hello!')!.id).toBe('hello');
  });
});

describe('kullanıcı repository', () => {
  it('profil oluşturulur ve güncellenir; odak kategoriler en fazla 3', () => {
    const { userRepo } = createTestDatabases();
    expect(userRepo.getProfile()).toBeUndefined();
    const p = userRepo.upsertProfile({ level: 'A1', dailyNewWords: 10 });
    expect(p.id).toMatch(/^[0-9a-f-]{36}$/);
    userRepo.upsertProfile({ focusCategoryIds: ['a', 'b', 'c', 'd'] });
    expect(userRepo.getProfile()!.focusCategoryIds).toEqual(['a', 'b', 'c']);
    expect(userRepo.getProfile()!.level).toBe('A1');
  });

  it('günlük istatistik birikir', () => {
    const { userRepo } = createTestDatabases();
    userRepo.addToDailyStat('2026-12-01', { xp: 10, newWords: 1 });
    userRepo.addToDailyStat('2026-12-01', { xp: 5, reviews: 1, seconds: 120 });
    expect(userRepo.getDailyStat('2026-12-01')).toMatchObject({ xp: 15, newWords: 1, reviews: 1, minutes: 2 });
    expect(userRepo.totalXp()).toBe(15);
  });

  it('günlük paket kaydedilir ve okunur', () => {
    const { userRepo } = createTestDatabases();
    const pack = { date: '2026-12-01', newWordIds: ['a'], reviewWordIds: [], sentenceId: null, dialogId: null, cards: [] };
    userRepo.savePack(pack, new Date());
    expect(userRepo.getPack('2026-12-01')).toEqual(pack);
  });

  it('favori aç/kapa', () => {
    const { userRepo } = createTestDatabases();
    expect(userRepo.toggleFavorite('tea')).toBe(true);
    expect(userRepo.getFavorites()).toEqual(['tea']);
    expect(userRepo.toggleFavorite('tea')).toBe(false);
  });
});
