import 'server-only';
import { db, lockUser } from '@/lib/db';
import type { UseKind } from '@/lib/generated/prisma/enums';
import { ensureUser } from '@/lib/users';

/**
 * Counts one use, unless the user has had `limit` of this kind in the last 24 hours.
 * Returns null then. Call `undo` if the use came to nothing.
 */
export async function countUse(userId: string, kind: UseKind, limit: number) {
  await ensureUser(userId);
  const [use] = await db().$transaction(async (tx) => {
    // One at a time, so that many requests at once can't slip past the limit. It has to be a
    // statement of its own: the next one then sees what the request before it has added.
    await lockUser(tx, userId);
    return tx.$queryRaw<{ id: bigint }[]>`
      INSERT INTO daily_uses (user_id, kind)
      SELECT ${userId}, ${kind}::"UseKind"
      WHERE (
        SELECT count(*) FROM daily_uses
        WHERE user_id = ${userId} AND kind = ${kind}::"UseKind"
          AND created_at >= now() - interval '24 hours'
      ) < ${limit}
      RETURNING id`;
  });
  if (!use) return null;
  return { undo: () => db().dailyUse.deleteMany({ where: { id: use.id } }) };
}
