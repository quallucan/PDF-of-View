import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: [...configDefaults.exclude, 'tests/live/**'], // Explicit suite; B08 remains blocked without live evidence.
    passWithNoTests: false,
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 15000,
    pool: 'forks',
    maxWorkers: 1,
  },
});
