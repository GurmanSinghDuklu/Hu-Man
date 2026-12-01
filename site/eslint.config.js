// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    ignores: [
      'dist/**',
      '.wrangler/**',
      '.og-build/**',
      '.astro/**',
      'node_modules/**',
      'reports/**',
      'public/concepts/**',
      'public/print/**',
      'public/cv/**',
    ],
  },
);
