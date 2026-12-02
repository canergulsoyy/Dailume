import { defineConfig } from 'drizzle-kit';

// Kullanıcı DB'si migration'ları (expo-sqlite sürücüsü). İçerik DB'si migration kullanmaz,
// content-pipeline tarafından sıfırdan derlenir.
export default defineConfig({
  schema: './db/user.schema.ts',
  out: './db/migrations/user',
  dialect: 'sqlite',
  driver: 'expo',
});
