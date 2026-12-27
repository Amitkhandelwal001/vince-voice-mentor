import 'server-only';
import { db, lockLimits } from '@/lib/db';
import type { UseKind } from '@/lib/generated/prisma/enums';
import { SITE_LIMITS } from '@/lib/site-limits';
import { ensureUser } from '@/lib/users';

/** Whose limit is reached: the user's own, or the one for everybody together. */
export type Refusal = 'limit' | 'site-limit';

/**
 * Counts one use, unless the user has had `limit` of this kind in the last 24 hours, or all
 * users together have reached the site's limit. Call `undo` if the use came to nothing.
 */
export async function countUse(
  userId: string,
  kind: UseKind,
  limit: number
): Promise<{ undo: () => Promise<unknown> } | Refusal> {
  await ensureUser(userId);
  const site = SITE_LIMITS[kind];
  const [{ id, ownLimit }] = await db().$transaction(async (tx) => {
    // One at a time, so that many requests at once can't slip past a limit. It has to be a
    // statement of its own: the next one then sees what the request before it has added.
    await lockLimits(tx, userId);
    return tx.$queryRaw<{ id: bigint | null; ownLimit: boolean }[]>`
      WITH used AS (
        SELECT
          count(*) FILTER (
            WHERE user_id = ${userId} AND created_at >= now() - interval '24 hours'
          ) AS own,
          count(*) FILTER (WHERE created_at >= now() - interval '24 hours') AS day,
          count(*) AS month
        FROM daily_uses
        WHERE kind = ${kind}::"UseKind" AND created_at >= now() - interval '30 days'
      ), added AS (
        INSERT INTO daily_uses (user_id, kind)
        SELECT ${userId}, ${kind}::"UseKind" FROM used
        WHERE own < ${limit} AND day < ${site.day} AND month < ${site.month}
        RETURNING id
      )
      SELECT (SELECT id FROM added) AS id, own >= ${limit} AS "ownLimit" FROM used`;
  });
  if (id === null) return ownLimit ? 'limit' : 'site-limit';
  return { undo: () => db().dailyUse.deleteMany({ where: { id } }) };
}
