import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import type { contentSchema } from './content.schema';
import type { userSchema } from './user.schema';

/**
 * Repository'ler sürücüden bağımsızdır: uygulamada expo-sqlite, testlerde ve
 * içerik hattında better-sqlite3 (bellek içi) ile çalışır. İkisi de 'sync' moddadır.
 */
export type UserDb = BaseSQLiteDatabase<'sync', any, typeof userSchema>;
export type ContentDb = BaseSQLiteDatabase<'sync', any, typeof contentSchema>;

export interface Databases {
  content: ContentDb;
  user: UserDb;
}
