import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['apps/client/src/**/*.test.{ts,tsx}'],
    exclude: ['e2e/**', '**/node_modules/**'],
  },
});
