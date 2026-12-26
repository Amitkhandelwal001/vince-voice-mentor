'use client';

import Link from 'next/link';
import { Show, UserButton } from '@clerk/nextjs';
import { Button } from '@/components/ui/button';
import { SIGN_IN_PATH, hasPublishableKey } from '@/lib/clerk-config';

export function AccountMenu() {
  if (!hasPublishableKey) {
    return process.env.NODE_ENV === 'development' ? (
      <span className="text-muted-foreground hidden text-sm sm:inline">Local test user</span>
    ) : null;
  }

  return (
    <>
      <Show when="signed-out">
        <Button asChild variant="outline" size="sm">
          <Link href={SIGN_IN_PATH}>Sign in</Link>
        </Button>
      </Show>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </>
  );
}
