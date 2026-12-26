import type { ReactNode } from 'react';
import { VoiceEdge } from '@/components/landing/voice-edge';

/** The end of the page: orange again, and the voice rises into the black above it. */
export function Closing({ children }: { children: ReactNode }) {
  return (
    <section>
      <VoiceEdge className="text-voice" />
      <div className="bg-voice text-voice-foreground">
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-24">
          {children}
        </div>
      </div>
    </section>
  );
}
