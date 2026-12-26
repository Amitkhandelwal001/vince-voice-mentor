import { createHash, timingSafeEqual } from 'node:crypto';
import 'server-only';

const MIN_SECRET_CHARS = 32;
const sha256 = (value: string) => createHash('sha256').update(value).digest();

/** True only for our own agent, which knows a secret that the browser never sees. */
export function isFromAgent(request: Request): boolean {
  const secret = process.env.AGENT_SHARED_SECRET;
  if (!secret || secret.length < MIN_SECRET_CHARS) {
    console.error(`AGENT_SHARED_SECRET must have at least ${MIN_SECRET_CHARS} characters`);
    return false;
  }
  const sent = request.headers.get('x-agent-secret') ?? '';
  return timingSafeEqual(sha256(sent), sha256(secret));
}

/** Rooms are named by app/api/token/route.ts. */
export const isRoomName = (value: unknown): value is string =>
  typeof value === 'string' && /^practice_[0-9a-f-]{36}$/.test(value);
