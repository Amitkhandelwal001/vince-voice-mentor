import type { Metadata } from 'next';
import Link from 'next/link';
import { SignIn } from '@clerk/nextjs';
import { Notice } from '@/components/site/notice';
import { SiteHeader } from '@/components/site/site-header';
import { Button } from '@/components/ui/button';
import { isClerkConfigured, isDevUser } from '@/lib/clerk-config';

export const metadata: Metadata = { title: 'Sign in' };

// Depends on who is asking and on the keys, so it must never be built ahead of time.
export const dynamic = 'force-dynamic';

export default function SignInPage() {
  return (
    <>
      <SiteHeader />
      {isClerkConfigured ? (
        <main className="flex justify-center px-4 py-12 sm:py-16">
          {/* New visitors can create an account in the same form. */}
          <SignIn withSignUp />
        </main>
      ) : isDevUser ? (
        <Notice title="You’re the local test user">
          <p>
            Sign-in turns on once you add your Clerk keys to{' '}
            <code className="font-mono text-[0.9em]">web/.env.local</code> and restart.
          </p>
          <Button asChild variant="outline">
            <Link href="/practice">Go to practice</Link>
          </Button>
        </Notice>
      ) : (
        <Notice title="Sign-in isn’t available right now">
          <p>We’re working on it. Please try again in a while.</p>
        </Notice>
      )}
    </>
  );
}
