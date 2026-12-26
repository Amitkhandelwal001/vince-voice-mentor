import type { Metadata } from 'next';
import { Dashboard } from '@/components/dashboard/dashboard';
import { CreditBalance } from '@/components/site/credit-balance';
import { DatabaseSetupNotice } from '@/components/site/database-setup-notice';
import { SiteHeader } from '@/components/site/site-header';
import { loadWork } from '@/lib/attempts';
import { requireUserId } from '@/lib/auth';
import { isDatabaseConfigured } from '@/lib/db';
import { isChatReady } from '@/lib/services';

export const metadata: Metadata = { title: 'Your progress' };

// Depends on who is asking and on the keys, so it must never be built ahead of time.
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const userId = await requireUserId();
  if (!isDatabaseConfigured()) return <DatabaseSetupNotice />;

  const work = await loadWork(userId);
  return (
    <>
      <SiteHeader>
        <CreditBalance balance={work.balance} />
      </SiteHeader>
      <Dashboard work={work} chatReady={isChatReady()} />
    </>
  );
}
