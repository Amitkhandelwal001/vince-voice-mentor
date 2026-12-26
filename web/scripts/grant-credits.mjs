// Gives minutes to a user, or takes them back with a negative number:
//   pnpm credits:grant someone@example.com 30 "Helped with testing"
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { loadEnv } from './load-env.mjs';

const [who, amount, note] = process.argv.slice(2);
const change = Number(amount);
if (!who || !Number.isInteger(change) || change === 0 || Math.abs(change) > 10_000) {
  console.error('Usage: pnpm credits:grant <email or user ID> <minutes> ["note"]');
  process.exit(1);
}

loadEnv();
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query('BEGIN');
  // The same lock as web/lib/credits.ts, so a running call can't change the balance now.
  const users = await db.query(
    'SELECT id, email FROM users WHERE id = $1 OR lower(email) = lower($1) FOR UPDATE',
    [who]
  );
  if (users.rows.length !== 1) {
    throw new Error(
      users.rows.length ? 'Several users match. Use the user ID.' : `No user matches "${who}"`
    );
  }
  const [user] = users.rows;
  const sum =
    'SELECT coalesce(sum(change), 0)::int AS balance FROM credit_ledger WHERE user_id = $1';
  const before = (await db.query(sum, [user.id])).rows[0].balance;
  if (before + change < 0) throw new Error(`The balance is ${before}, so it would go below zero`);

  await db.query(
    `INSERT INTO credit_ledger (user_id, change, reason, unique_key, note)
     VALUES ($1, $2, 'ADMIN_GRANT', $3, $4)`,
    [user.id, change, `grant:${randomUUID()}`, note ?? null]
  );
  await db.query('COMMIT');
  console.log(`${user.email ?? user.id}: ${before} → ${before + change} minutes`);
} catch (error) {
  await db.query('ROLLBACK');
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
