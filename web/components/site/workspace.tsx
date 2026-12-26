'use client';

import type { ReactNode } from 'react';
import { CallTimer } from '@/components/call/call-timer';
import { CreditBalance } from '@/components/site/credit-balance';
import { SiteHeader } from '@/components/site/site-header';
import { APP_NAME } from '@/lib/brand';
import { cn } from '@/lib/shadcn/utils';

export type WorkspaceView = 'info' | 'code' | 'mentor';

interface WorkspaceProps {
  /** Name of the left panel, for the tabs on small screens. */
  infoLabel: string;
  info: ReactNode;
  code: ReactNode;
  mentor: ReactNode;
  view: WorkspaceView;
  onViewChange: (view: WorkspaceView) => void;
  balance: number;
  onCall: boolean;
}

/** Three panels side by side. Below the `lg` breakpoint, one at a time with tabs. */
export function Workspace({
  infoLabel,
  info,
  code,
  mentor,
  view,
  onViewChange,
  balance,
  onCall,
}: WorkspaceProps) {
  const views = [
    { id: 'info', label: infoLabel },
    { id: 'code', label: 'Code' },
    { id: 'mentor', label: APP_NAME },
  ] as const;
  const panel = (id: WorkspaceView) => cn('min-h-0', view !== id && 'hidden lg:block');

  return (
    <div className="grid h-svh grid-rows-[auto_auto_minmax(0,1fr)]">
      <SiteHeader>
        {onCall && <CallTimer />}
        <CreditBalance balance={balance} onCall={onCall} />
      </SiteHeader>

      <div role="group" aria-label="Panels" className="border-border flex border-b lg:hidden">
        {views.map(({ id, label }) => (
          <button
            key={id}
            aria-pressed={view === id}
            onClick={() => onViewChange(id)}
            className={cn(
              '-mb-px flex-1 border-b-2 py-2.5 text-sm transition-colors',
              view === id
                ? 'border-voice font-semibold'
                : 'text-muted-foreground border-transparent'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <main className="row-start-3 grid min-h-0 grid-cols-1 lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)_minmax(18rem,22rem)]">
        <div className={panel('info')}>{info}</div>
        <section
          aria-label="Your code"
          className={cn(
            'bg-card border-border min-h-0 min-w-0 lg:block lg:border-x',
            view === 'code' ? 'block' : 'hidden'
          )}
        >
          {code}
        </section>
        <aside aria-label={APP_NAME} className={panel('mentor')}>
          {mentor}
        </aside>
      </main>
    </div>
  );
}
