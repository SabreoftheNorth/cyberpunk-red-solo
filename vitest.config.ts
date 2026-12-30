import { defineConfig } from 'vitest/config';

import { sourceAliases } from './build.config.ts';

export default defineConfig({
  resolve: {
    alias: sourceAliases,
  },

  test: {
    environment: 'node',

    include: [
      'src/**/*.test.ts',
      'src/**/*.test.tsx',
      'tests/**/*.test.ts',
      'tests/**/*.test.tsx',
    ],

    exclude: ['**/node_modules/**', '**/dist/**', '**/references/**'],

    globals: false,
    clearMocks: true,
    restoreMocks: true,
    mockReset: true,

    passWithNoTests: false,

    testTimeout: 5000,
  },
});
