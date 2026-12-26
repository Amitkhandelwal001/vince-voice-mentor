import 'server-only';
import { type Tx, db, lockUser } from '@/lib/db';
import type { CallEnd } from '@/lib/generated/prisma/enums';

export async function getBalance(userId: string, client: Tx = db()): Promise<number> {
  const { _sum } = await client.creditEntry.aggregate({
    where: { userId },
    _sum: { change: true },
  });
  return _sum.change ?? 0;
}

/** The minutes that are left, and those spent on calls so far: both from one query. */
export async function getMinutes(userId: string): Promise<{ balance: number; used: number }> {
  const rows = await db().creditEntry.groupBy({
    by: ['reason'],
    where: { userId },
    _sum: { change: true },
  });
  const sum = (entries: typeof rows) => entries.reduce((n, r) => n + (r._sum.change ?? 0), 0);
  // Subtracting from 0 keeps an unused account at 0 instead of -0.
  return { balance: sum(rows), used: 0 - sum(rows.filter((r) => r.reason === 'VOICE_MINUTE')) };
}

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
    if (!(await lockUser(tx, userId))) throw new ChargeError('Unknown user');

    let call = await tx.voiceSession.findUnique({ where: { roomName } });
    if (call && call.userId !== userId) throw new ChargeError('This room has another user');

    const balance = await getBalance(userId, tx);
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
