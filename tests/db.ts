import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import { contentSchema } from '../db/content.schema';
import { createContentRepository } from '../db/repositories/content';
import { createUserRepository } from '../db/repositories/user';
import { ContentDb, UserDb } from '../db/types';
import { userSchema } from '../db/user.schema';
import { writeContentDb } from '../content-pipeline/db-writer';
import { listAudioFiles, loadSources } from '../content-pipeline/load';
import { transform } from '../content-pipeline/transform';

/** Gerçek pilot içerikten bellek içi content.db + migration'lı boş user.db. */
export function createTestDatabases() {
  const result = transform(loadSources(), { includeDrafts: true, audioFiles: listAudioFiles() });
  const { db: contentRaw } = writeContentDb(':memory:', result, 1);
  const content = drizzle(contentRaw.$client, { schema: contentSchema }) as unknown as ContentDb;

  const userSqlite = new Database(':memory:');
  const userDrizzle = drizzle(userSqlite, { schema: userSchema });
  migrate(userDrizzle, { migrationsFolder: path.resolve(__dirname, '..', 'db', 'migrations', 'user') });
  const user = userDrizzle as unknown as UserDb;

  return {
    content,
    user,
    contentRepo: createContentRepository(content),
    userRepo: createUserRepository(user),
  };
}
