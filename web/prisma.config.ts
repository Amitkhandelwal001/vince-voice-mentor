import { defineConfig } from 'prisma/config';
import { loadEnv } from './scripts/load-env.mjs';

// The Prisma CLI doesn't read Next.js env files by itself.
loadEnv();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    // Migrations need a direct connection: they don't work through a connection pooler.
    // Empty is fine for `prisma generate`, which doesn't connect.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '',
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL || undefined,
  },
});
