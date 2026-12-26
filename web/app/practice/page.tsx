import type { Metadata } from 'next';
import { CallProvider } from '@/components/call/call-provider';
import { MentorApp } from '@/components/mentor/mentor-app';
import { DatabaseSetupNotice } from '@/components/site/database-setup-notice';
import { loadWork } from '@/lib/attempts';
import { requireUserId } from '@/lib/auth';
import { isDatabaseConfigured } from '@/lib/db';
import { getProblem } from '@/lib/problems';
import { isChatReady, isVoiceReady } from '@/lib/services';

export const metadata: Metadata = { title: 'Practice' };

// Depends on who is asking and on the keys, so it must never be built ahead of time.
export const dynamic = 'force-dynamic';

interface PracticePageProps {
  searchParams: Promise<{ problem?: string | string[] }>;
}

export default async function PracticePage({ searchParams }: PracticePageProps) {
  const userId = await requireUserId();
  if (!isDatabaseConfigured()) return <DatabaseSetupNotice />;

  const [{ problem }, work] = await Promise.all([searchParams, loadWork(userId)]);
  // Without a problem in the address, pick up where the student left off.
  const requested = typeof problem === 'string' ? problem : (work.lastProblemId ?? '');

  return (
    <CallProvider>
      <MentorApp
        voiceReady={isVoiceReady()}
        chatReady={isChatReady()}
        initialProblemId={getProblem(requested).id}
        initialAttempts={work.attempts}
        initialBalance={work.balance}
      />
    </CallProvider>
  );
}
