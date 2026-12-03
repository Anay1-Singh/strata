import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['dist/']),
  js.configs.recommended,
  {
    files: ['src/main.js'],
    languageOptions: {
      globals: { document: 'readonly', window: 'readonly', URL: 'readonly' },
    },
  },
]);
