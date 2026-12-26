import { redirect } from 'next/navigation';
import 'server-only';
import { auth } from '@clerk/nextjs/server';
import { SIGN_IN_PATH, isClerkConfigured, isDevUser } from '@/lib/clerk-config';

const DEV_USER_ID = 'dev-user';

/**
 * The signed-in user's ID, or null. Every page and route that touches a user's data
 * must call this or requireUserId itself: the middleware doesn't block anything.
 */
export async function getUserId(): Promise<string | null> {
  if (isClerkConfigured) return (await auth()).userId;
  return isDevUser ? DEV_USER_ID : null;
}

/** For pages: sends signed-out visitors to the sign-in page, then back here. */
export async function requireUserId(): Promise<string> {
  if (isClerkConfigured) {
    const { userId, redirectToSignIn } = await auth();
    return userId ?? redirectToSignIn();
  }
  return (await getUserId()) ?? redirect(SIGN_IN_PATH);
}
