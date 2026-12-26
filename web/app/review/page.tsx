import type { Metadata } from 'next';
import { CallProvider } from '@/components/call/call-provider';
import { ReviewApp } from '@/components/review/review-app';
import { DatabaseSetupNotice } from '@/components/site/database-setup-notice';
import { requireUserId } from '@/lib/auth';
import { getBalance } from '@/lib/credits';
import { isDatabaseConfigured } from '@/lib/db';
import { isChatReady, isVoiceReady } from '@/lib/services';
import { ensureUser } from '@/lib/users';

export const metadata: Metadata = { title: 'My code' };

// Depends on who is asking and on the keys, so it must never be built ahead of time.
export const dynamic = 'force-dynamic';

export default async function ReviewPage() {
  const userId = await requireUserId();
  if (!isDatabaseConfigured()) return <DatabaseSetupNotice />;
  await ensureUser(userId);

  return (
    <CallProvider>
      <ReviewApp
        aiReady={isVoiceReady()}
        chatReady={isChatReady()}
        initialBalance={await getBalance(userId)}
      />
    </CallProvider>
  );
}
