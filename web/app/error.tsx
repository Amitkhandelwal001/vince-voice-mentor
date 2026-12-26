'use client';

import { useEffect } from 'react';
import { Notice } from '@/components/site/notice';
import { SiteHeader } from '@/components/site/site-header';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <>
      <SiteHeader />
      <Notice title="This page didn’t load">
        <p>We couldn’t get your saved work. Nothing is lost: try again in a moment.</p>
        <Button variant="outline" onClick={reset}>
          Try again
        </Button>
      </Notice>
    </>
  );
}
