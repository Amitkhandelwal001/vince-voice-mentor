'use client';

import { type ReactNode, useState } from 'react';
import { HintLadderDemo, STEPS } from '@/components/landing/hint-ladder-demo';
import { VoiceEdge } from '@/components/landing/voice-edge';

/** The words come from the page. */
export function Hero({ children }: { children: ReactNode }) {
  const [level, setLevel] = useState(0);

  return (
    <section className="bg-voice text-voice-foreground">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 pb-10 sm:px-6 sm:pt-16 lg:grid-cols-[5fr_6fr] lg:gap-14 lg:pt-20 lg:pb-14">
        <div>{children}</div>
        <HintLadderDemo level={level} onNext={() => setLevel((level + 1) % STEPS.length)} />
      </div>
      <VoiceEdge className="text-background" />
    </section>
  );
}
