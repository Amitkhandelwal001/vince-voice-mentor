import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** For checking a deployment: 200 when the site is up and its tables can be read. */
export async function GET() {
  try {
    await db().creditEntry.findFirst({ select: { id: true } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Health check failed', error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
