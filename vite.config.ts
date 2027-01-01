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
  build: {
    rolldownOptions: {
      output: {
        // React changes far less often than the content, so it is its own
        // chunk and stays cached across deploys. Motion keeps its lazy chunks.
        codeSplitting: {
          groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ }],
        },
      },
    },
    // Every page needs the whole catalogue, so the app is one ~2.5 MB chunk on purpose.
    chunkSizeWarningLimit: 3000,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
}))
