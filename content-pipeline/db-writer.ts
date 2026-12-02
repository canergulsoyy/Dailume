import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import * as schema from '../db/content.schema';
import type { TransformResult } from './transform';

export const CONTENT_MIGRATIONS = path.resolve(__dirname, '..', 'db', 'migrations', 'content');

/** Dönüştürülmüş satırları bir SQLite dosyasına (veya ':memory:') yazar. */
export function writeContentDb(file: string, result: TransformResult, version: number) {
  const sqlite = new Database(file);
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: CONTENT_MIGRATIONS });
  const insertAll = <T extends Record<string, unknown>>(table: Parameters<typeof db.insert>[0], rows: T[]) => {
    for (let i = 0; i < rows.length; i += 200) {
            db.insert(table).values(rows.slice(i, i + 200) as any).run();
    }
  };
  sqlite.transaction(() => {
    const r = result.rows;
    insertAll(schema.categories, r.categories);
    insertAll(schema.words, r.words);
    insertAll(schema.wordSenses, r.wordSenses);
    insertAll(schema.sentences, r.sentences);
    insertAll(schema.dialogs, r.dialogs);
    insertAll(schema.dialogLines, r.dialogLines);
    insertAll(schema.dialogQuestions, r.dialogQuestions);
    insertAll(schema.badgesDef, r.badgesDef);
    db.insert(schema.contentMeta).values({ version, builtAt: new Date().toISOString() }).run();
  })();
  // Drizzle'ın migration kayıt tablosu uygulamada gerekmez.
  sqlite.exec('DROP TABLE IF EXISTS __drizzle_migrations');
  return { sqlite, db };
}
