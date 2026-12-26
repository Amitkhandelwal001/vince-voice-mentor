import { Notice } from '@/components/site/notice';
import { SiteHeader } from '@/components/site/site-header';

export function DatabaseSetupNotice() {
  return (
    <>
      <SiteHeader />
      {process.env.NODE_ENV === 'development' ? (
        <Notice title="Connect a database">
          <p>
            <code className="font-mono text-[0.9em]">DATABASE_URL</code> is missing in{' '}
            <code className="font-mono text-[0.9em]">web/.env.local</code>. The README shows how to
            run a local one.
          </p>
        </Notice>
      ) : (
        <Notice title="Practice isn’t available right now">
          <p>We can’t reach your saved work. Please try again in a while.</p>
        </Notice>
      )}
    </>
  );
}
