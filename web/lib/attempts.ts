import 'server-only';
import { getMinutes } from '@/lib/credits';
import { db } from '@/lib/db';
import { ensureUser } from '@/lib/users';

/** One student's saved work on one problem, as the pages use it. */
export interface SavedAttempt {
  code: string;
  /** ISO date of the first run where all tests passed. */
  solvedAt: string | null;
}

export interface SavedWork {
  attempts: Record<string, SavedAttempt>;
  lastProblemId: string | null;
  /** Minutes of voice left. */
  balance: number;
  minutesUsed: number;
}

export async function loadWork(userId: string): Promise<SavedWork> {
  await ensureUser(userId);
  const [rows, minutes] = await Promise.all([
    db().attempt.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } }),
    getMinutes(userId),
  ]);
  return {
    attempts: Object.fromEntries(
      rows.map((row) => [
        row.problemId,
        { code: row.code, solvedAt: row.solvedAt?.toISOString() ?? null },
      ])
    ),
    lastProblemId: rows[0]?.problemId ?? null,
    balance: minutes.balance,
    minutesUsed: minutes.used,
  };
}

export interface AttemptUpdate {
  code: string;
  run?: { passed: number; total: number };
  solved: boolean;
}

export async function saveAttempt(
  userId: string,
  problemId: string,
  { code, run, solved }: AttemptUpdate
) {
  await ensureUser(userId);
  const data = { code, ...(run && { lastPassed: run.passed, lastTotal: run.total }) };

  await db().$transaction([
    db().attempt.upsert({
      where: { userId_problemId: { userId, problemId } },
      create: { userId, problemId, ...data },
      update: data,
    }),
    // Solved stays solved, with its first date, whatever happens to the code later.
    ...(solved
      ? [
          db().attempt.updateMany({
            where: { userId, problemId, solvedAt: null },
            data: { solvedAt: new Date() },
          }),
        ]
      : []),
  ]);
}
