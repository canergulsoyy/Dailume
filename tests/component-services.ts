import { createLearningService } from '../features/learning/service';
import type { AppServices } from '../features/app/services';
import { createSrsEngine } from '../lib/srs';
import { createTestDatabases } from './db';

/**
 * Bileşen testleri için gerçek servisler (bellek içi SQLite + gerçek pilot içerik).
 * Testlerde `jest.mock('.../features/app/services', ...)` ile servicesSync bunu döndürür.
 */
export async function createTestServices(now: () => Date = () => new Date(2026, 11, 1, 10, 0)): Promise<AppServices> {
  const dbs = createTestDatabases();
  const srs = await createSrsEngine();
  const learning = createLearningService({ content: dbs.contentRepo, user: dbs.userRepo, srs, now });
  dbs.userRepo.upsertProfile({ level: 'preA1', dailyNewWords: 5 });
  return { content: dbs.contentRepo, user: dbs.userRepo, srs, learning };
}
