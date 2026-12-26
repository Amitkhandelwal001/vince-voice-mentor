/** Safe to import anywhere. The secret key is always undefined in the browser. */
export const hasPublishableKey = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
export const isClerkConfigured = hasPublishableKey && Boolean(process.env.CLERK_SECRET_KEY);

/**
 * With no Clerk keys at all, local development runs as a single test user. Next.js
 * sets NODE_ENV to "production" for every build, so this can't be on when deployed.
 */
export const isDevUser =
  process.env.NODE_ENV === 'development' && !hasPublishableKey && !process.env.CLERK_SECRET_KEY;

export const SIGN_IN_PATH = '/sign-in';
