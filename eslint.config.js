const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettier,
  {
    ignores: ['dist/*', 'node_modules/*', 'ios/*', 'android/*', 'db/migrations/**', 'coverage/*', '.expo/*'],
  },
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // TypeScript zaten doğrular; `export *` ile gelen enum'larda yanlış alarm veriyor.
      'import/namespace': 'off',
    },
  },
  {
    files: ['content-pipeline/**', 'scripts/**', 'tests/**', '**/*.test.ts', '**/*.test.tsx'],
    rules: { 'no-console': 'off' },
  },
]);
