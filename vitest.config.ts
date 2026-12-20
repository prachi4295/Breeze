import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './apps/web/src'),
    },
  },
  test: {
    environment: 'node',
    include: [
      'packages/shared/src/**/*.test.ts',
      'backend/src/**/*.test.ts',
      'apps/web/src/**/*.test.{ts,tsx}',
    ],
    globals: false,
  },
});
