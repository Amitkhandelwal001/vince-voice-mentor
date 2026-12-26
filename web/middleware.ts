import { NextResponse } from 'next/server';
import { clerkMiddleware } from '@clerk/nextjs/server';
import { SIGN_IN_PATH, isClerkConfigured } from '@/lib/clerk-config';

// Only these sites may use a session. Without the list, a page on another subdomain of our
// domain could. It is empty in development, where any port of localhost is fine.
const authorizedParties = process.env.AUTHORIZED_ORIGINS?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

/**
 * Reads the session so that auth() works. It doesn't protect any route: each page and
 * API route checks the user itself, next to the data it returns (see lib/auth.ts).
 */
export default isClerkConfigured
  ? clerkMiddleware({
      signInUrl: SIGN_IN_PATH,
      ...(authorizedParties?.length ? { authorizedParties } : {}),
    })
  : () => NextResponse.next();

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless they are in the search params.
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
    '/__clerk/(.*)',
  ],
};
