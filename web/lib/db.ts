import { Pool } from 'pg';
import 'server-only';
import { PrismaPg } from '@prisma/adapter-pg';
import { attachDatabasePool } from '@vercel/functions';
import { type Prisma, PrismaClient } from '@/lib/generated/prisma/client';

export const isDatabaseConfigured = () => Boolean(process.env.DATABASE_URL);

// Next.js reloads modules in development. Keeping the client on globalThis stops
// every reload from opening a new set of connections.
const globalForDb = globalThis as unknown as { prisma?: PrismaClient };

/** Connects on first use, so a build doesn't need a database. */
export function db(): PrismaClient {
  if (!globalForDb.prisma) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set');
    // A new connection to a hosted database can take a second, so keep it for a while. On
    // Vercel an idle one keeps the function running: there it closes soon.
    const idleTimeoutMillis = process.env.VERCEL ? 10_000 : 60_000;
    const pool = new Pool({ connectionString, idleTimeoutMillis });
    // On Vercel, closes idle connections before a function is paused. Does nothing elsewhere.
    attachDatabasePool(pool);
    globalForDb.prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  }
  return globalForDb.prisma;
}

export type Tx = Prisma.TransactionClient;

/** Any number that nothing else in this database uses for an advisory lock. */
const LIMITS_LOCK = 20261227;

/**
 * Makes everything that counts or spends run one after the other, until the transaction ends.
 * Without it, two calls could both see the last minute and use it, whether it is the user's
 * own or the last one for the whole site. Returns false if there is no such user.
 */
export async function lockLimits(tx: Tx, userId: string): Promise<boolean> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id, pg_advisory_xact_lock(${LIMITS_LOCK}::bigint)::text
    FROM users WHERE id = ${userId} FOR UPDATE`;
  return rows.length === 1;
}
