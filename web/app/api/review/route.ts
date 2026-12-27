import { NextResponse } from 'next/server';
import { getUserId } from '@/lib/auth';
import { countUse } from '@/lib/daily-limit';
import { NotAsked, askForJson } from '@/lib/inference';
import { MAX_REVIEW_CHARS, REVIEWS_PER_DAY } from '@/lib/limits';
import { LANGUAGES, numberedCode } from '@/lib/review';
import { REVIEW_INSTRUCTIONS, REVIEW_SCHEMA, parseReview } from '@/lib/review-model';
import { findSecrets } from '@/lib/secrets';

export const maxDuration = 60;

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Checks a student's own code. The code is sent to the model, and never stored or logged. */
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) return refuse('signed-out', 401);

  const { code, language, notSecret } = (await request.json().catch(() => null)) ?? {};
  const label = LANGUAGES.find((l) => l.id === language)?.label;
  if (typeof code !== 'string' || !code.trim() || !label) return refuse('invalid', 400);
  if (code.length > MAX_REVIEW_CHARS) return refuse('too-long', 413);
  // The page checks this too, before it sends the code. This is for changed pages.
  if (findSecrets(code).some((s) => s.certain || notSecret !== true)) return refuse('secret', 422);
  if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) {
    return refuse('unavailable', 503);
  }

  const use = await countUse(userId, 'REVIEW', REVIEWS_PER_DAY);
  if (typeof use === 'string') return refuse(use, 429);

  try {
    const answer = await askForJson(
      REVIEW_INSTRUCTIONS,
      `Language: ${label}\n${numberedCode(code)}`,
      REVIEW_SCHEMA
    );
    const review = parseReview(answer, code.split('\n').length);
    if (review === 'not-code') return refuse('not-code', 422);
    if (!review) throw new Error('The answer has missing parts');
    return NextResponse.json(review, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Code review failed:', error instanceof Error ? error.message : 'unknown');
    // An answer that we can't use still counts: it cost the same, and the code can cause it.
    if (error instanceof NotAsked) await use.undo();
    return refuse('failed', 502);
  }
}
