import { createHash } from 'node:crypto';
import 'server-only';
import { currentUser } from '@clerk/nextjs/server';
import { isClerkConfigured } from '@/lib/clerk-config';
import { db } from '@/lib/db';
import { SIGNUP_BONUS } from '@/lib/limits';

async function getVerifiedEmail(): Promise<string | null> {
  const email = (await currentUser())?.primaryEmailAddress;
  return email?.verification?.status === 'verified' ? email.emailAddress : null;
}

/**
 * The key of the welcome bonus. It comes from the mailbox and not from the user ID, so
 * deleting an account and signing up again, or adding "+2" to the address, doesn't give
 * a second bonus. It is hashed because the ledger is kept forever.
 */
export function signupBonusKey(email: string): string {
  const [name, domain] = email.trim().toLowerCase().split('@');
  let mailbox = name.split('+')[0];
  if (domain === 'gmail.com' || domain === 'googlemail.com') mailbox = mailbox.replaceAll('.', '');
  const address = `${mailbox}@${domain === 'googlemail.com' ? 'gmail.com' : domain}`;
  return `signup:${createHash('sha256').update(address).digest('hex')}`;
}

/**
 * Users whose row is complete, so that not every request has to ask the database again. The
 * app never takes a row back: the database refuses to delete a user with ledger entries.
 */
const complete = new Set<string>();

/** Creates the user's row and welcome bonus the first time we see them. */
export async function ensureUser(id: string): Promise<void> {
  if (complete.has(id)) return;
  const existing = await db().user.findUnique({ where: { id } });
  if (existing && (existing.email || !isClerkConfigured)) {
    complete.add(id);
    return;
  }

  // Without a verified email there is no bonus yet. The next visit looks again.
  const email = isClerkConfigured ? await getVerifiedEmail() : null;
  const uniqueKey = email ? signupBonusKey(email) : isClerkConfigured ? null : `signup:${id}`;

  // The first page load can send several requests at once: both writes skip a row that
  // another request has just made.
  await db().$transaction([
    db().user.createMany({ data: { id, email }, skipDuplicates: true }),
    ...(existing && email ? [db().user.update({ where: { id }, data: { email } })] : []),
    ...(uniqueKey
      ? [
          db().creditEntry.createMany({
            data: { userId: id, change: SIGNUP_BONUS, reason: 'SIGNUP_BONUS', uniqueKey },
            skipDuplicates: true,
          }),
        ]
      : []),
  ]);
}
