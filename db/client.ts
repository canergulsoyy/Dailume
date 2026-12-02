import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { importDatabaseFromAssetAsync, openDatabaseSync } from 'expo-sqlite';
import bundled from '../assets/content/content-version.json';
import { KEYS, kv } from '../features/settings/storage';
import { contentSchema } from './content.schema';
import migrations from './migrations/user/migrations';
import { ContentDb, Databases, UserDb } from './types';
import { userSchema } from './user.schema';

/**
 * Uygulama açılışında veritabanlarını hazırlar (PLAN 3, Faz 1):
 * - content.db: assets'ten kopyalanır; paketlenen sürüm kurulu sürümden farklıysa üzerine yazılır.
 *   Kullanıcı ilerlemesi ayrı dosyada (user.db) olduğu için içerik güncellemesi ilerlemeye dokunmaz.
 * - user.db: drizzle migration'ları uygulanır.
 * React'tan bağımsızdır; arka plan görevi ve bildirim işleyici de kullanır.
 */

const CONTENT_DB = 'content.db';
const USER_DB = 'user.db';

let opening: Promise<Databases> | null = null;

async function ensureContentDb(): Promise<ContentDb> {
  const installed = Number(kv.getString(KEYS.contentVersion) ?? 0);
  const outdated = installed !== bundled.version;
  const assetId = require('../assets/content/content.db');
  await importDatabaseFromAssetAsync(CONTENT_DB, { assetId, forceOverwrite: outdated });
  let sqlite = openDatabaseSync(CONTENT_DB);
  const row = sqlite.getFirstSync<{ version: number }>('SELECT version FROM content_meta LIMIT 1');
  if (row?.version !== bundled.version) {
    // Önbellekte eski bağlantı/dosya kalmış olabilir: kapatıp yeniden içe aktar.
    sqlite.closeSync();
    await importDatabaseFromAssetAsync(CONTENT_DB, { assetId, forceOverwrite: true });
    sqlite = openDatabaseSync(CONTENT_DB, { useNewConnection: true });
  }
  kv.set(KEYS.contentVersion, bundled.version);
  return drizzle(sqlite, { schema: contentSchema }) as unknown as ContentDb;
}

async function ensureUserDb(): Promise<UserDb> {
  const sqlite = openDatabaseSync(USER_DB);
  sqlite.execSync('PRAGMA journal_mode = WAL;');
  const db = drizzle(sqlite, { schema: userSchema });
  await migrate(db, migrations);
  return db as unknown as UserDb;
}

export function openDatabases(): Promise<Databases> {
  if (!opening) {
    opening = (async () => {
      const [content, user] = await Promise.all([ensureContentDb(), ensureUserDb()]);
      return { content, user };
    })().catch((e) => {
      opening = null; // tekrar denemeye izin ver
      throw e;
    });
  }
  return opening;
}

export const contentVersion = () => bundled.version;
