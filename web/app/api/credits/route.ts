import { NextResponse } from 'next/server';
import { getUserId } from '@/lib/auth';
import { getBalance } from '@/lib/credits';

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  return NextResponse.json(
    { balance: await getBalance(userId) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
