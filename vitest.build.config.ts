import { defineConfig } from 'vitest/config'

// Seam 3: builds the site for production and inspects the output (ADR-0002).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/build/**/*.build.test.ts'],
    testTimeout: 120_000,
  },
})
