import { NextResponse } from 'next/server';
import { type AttemptUpdate, saveAttempt } from '@/lib/attempts';
import { getUserId } from '@/lib/auth';
import { MAX_SAVED_CODE_CHARS } from '@/lib/limits';
import { PROBLEMS } from '@/lib/problems';

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 1000;

function parseUpdate(body: unknown): AttemptUpdate | null {
  if (typeof body !== 'object' || body === null) return null;
  const { code, run, solved } = body as Record<string, unknown>;
  // Postgres can't store a NUL character in text.
  if (typeof code !== 'string' || code.includes('\0')) return null;
  if (run === undefined) return { code, solved: solved === true };
  if (typeof run !== 'object' || run === null) return null;
  const { passed, total } = run as Record<string, unknown>;
  if (!isCount(passed) || !isCount(total) || passed > total) return null;
  return { code, run: { passed, total }, solved: solved === true };
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ problemId: string }> }
) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });

  const { problemId } = await params;
  if (!PROBLEMS.some((p) => p.id === problemId)) {
    return NextResponse.json({ error: 'Unknown problem' }, { status: 404 });
  }

  const update = parseUpdate(await request.json().catch(() => null));
  if (!update) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  if (update.code.length > MAX_SAVED_CODE_CHARS) {
    return NextResponse.json({ error: 'Code is too long' }, { status: 413 });
  }

  await saveAttempt(userId, problemId, update);
  return new NextResponse(null, { status: 204 });
}
