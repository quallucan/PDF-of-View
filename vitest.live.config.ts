import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['tests/live/providers.test.ts', 'tests/live/analysis.test.ts'],
    passWithNoTests: false,
    fileParallelism: false,
    testTimeout: 90000,
    hookTimeout: 30000,
    pool: 'forks',
    maxWorkers: 1,
  },
});
