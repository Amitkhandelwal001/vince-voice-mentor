import 'server-only';
import { type Tx, db, lockLimits } from '@/lib/db';
import type { CallEnd } from '@/lib/generated/prisma/enums';
import { SITE_LIMITS } from '@/lib/site-limits';

/**
 * The minutes that a user can still talk, and those spent on calls so far. When the site has
 * fewer minutes left for everybody than the user has, the smaller number counts. So calls end,
 * and the pages switch to the text chat, in the same way for both reasons.
 */
export async function getMinutes(
  userId: string,
  client: Tx = db()
): Promise<{ balance: number; used: number }> {
  const [{ own, used, day, month }] = await client.$queryRaw<
    { own: number; used: number; day: number; month: number }[]
  >`
    SELECT
      coalesce(sum(change) FILTER (WHERE user_id = ${userId}), 0)::int AS own,
      (count(*) FILTER (WHERE user_id = ${userId} AND reason = 'VOICE_MINUTE'))::int AS used,
      (count(*) FILTER (
        WHERE reason = 'VOICE_MINUTE' AND created_at >= now() - interval '24 hours'
      ))::int AS day,
      (count(*) FILTER (
        WHERE reason = 'VOICE_MINUTE' AND created_at >= now() - interval '30 days'
      ))::int AS month
    FROM credit_ledger
    WHERE user_id = ${userId} OR created_at >= now() - interval '30 days'`;
  const site = Math.min(SITE_LIMITS.VOICE.day - day, SITE_LIMITS.VOICE.month - month);
  return { balance: Math.min(own, Math.max(0, site)), used };
}

export const getBalance = async (userId: string) => (await getMinutes(userId)).balance;

export type ChargeResult =
  | { action: 'continue'; balance: number; minutesCharged: number }
  | { action: 'stop'; reason: CallEnd; balance: number };

export class ChargeError extends Error {}

/**
 * Charges the start of one minute of a call, and says if the call may go on. Asking
 * again for a minute that is already paid changes nothing, so the agent can retry.
 */
export async function chargeMinute(
  userId: string,
  roomName: string,
  minute: number
): Promise<ChargeResult> {
  return db().$transaction(async (tx) => {
    if (!(await lockLimits(tx, userId))) throw new ChargeError('Unknown user');

    let call = await tx.voiceSession.findUnique({ where: { roomName } });
    if (call && call.userId !== userId) throw new ChargeError('This room has another user');

    const { balance } = await getMinutes(userId, tx);
    if (call?.endedAt) return { action: 'stop', reason: call.endReason ?? 'ERROR', balance };

    const charged = call?.minutesCharged ?? 0;
    if (minute <= charged) return { action: 'continue', balance, minutesCharged: charged };
    if (minute !== charged + 1) throw new ChargeError('A minute was skipped');

    if (balance < 1) {
      if (call) {
        await tx.voiceSession.update({
          where: { id: call.id },
          data: { endedAt: new Date(), endReason: 'NO_CREDITS' },
        });
      }
      return { action: 'stop', reason: 'NO_CREDITS', balance };
    }

    if (call) {
      await tx.voiceSession.update({
        where: { id: call.id },
        data: { minutesCharged: minute },
      });
    } else {
      // One call at a time. An older call, for example in a forgotten tab, stops at its
      // next minute instead of using up the same credits.
      await tx.voiceSession.updateMany({
        where: { userId, endedAt: null },
        data: { endedAt: new Date(), endReason: 'REPLACED' },
      });
      call = await tx.voiceSession.create({
        data: { userId, roomName, minutesCharged: minute },
      });
    }

    await tx.creditEntry.create({
      data: {
        userId,
        change: -1,
        reason: 'VOICE_MINUTE',
        sessionId: call.id,
        uniqueKey: `voice:${call.id}:${minute}`,
      },
    });
    return { action: 'continue', balance: balance - 1, minutesCharged: minute };
  });
}

/** Marks a call as over. A call that has already ended keeps its first reason. */
export async function endCall(roomName: string, reason: CallEnd) {
  await db().voiceSession.updateMany({
    where: { roomName, endedAt: null },
    data: { endedAt: new Date(), endReason: reason },
  });
}
