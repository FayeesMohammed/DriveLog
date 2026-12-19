import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@driveflow/contracts': path.resolve(__dirname, 'packages/contracts/src/index.ts'),
      '@driveflow/db': path.resolve(__dirname, 'packages/db/src/index.ts'),
      '@driveflow/api': path.resolve(__dirname, 'apps/api/src/index.ts'),
      '@driveflow/web': path.resolve(__dirname, 'apps/web/src/index.ts'),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
