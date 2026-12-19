/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  define: {
    // Behavioural is local-only (ADR-0002). It is decided by the command, not
    // the mode or NODE_ENV: only the dev server (and Vitest, which serves) gets
    // it, and every `vite build` drops it, so no environment variable can
    // quietly publish the Stories. `npm run test:build` checks the output.
    __BEHAVIOURAL__: JSON.stringify(command === 'serve'),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
}))
