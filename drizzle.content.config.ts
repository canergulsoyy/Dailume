import { defineConfig } from 'drizzle-kit';

// İçerik DB'si DDL'i: yalnızca content-pipeline (build.ts) tarafından kullanılır.
export default defineConfig({
  schema: './db/content.schema.ts',
  out: './db/migrations/content',
  dialect: 'sqlite',
});
