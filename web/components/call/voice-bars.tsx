'use client';

import {
  type AgentState,
  type TrackReferenceOrPlaceholder,
  useMultibandTrackVolume,
} from '@livekit/components-react';
import { cn } from '@/lib/shadcn/utils';

const BARS = 4;

interface VoiceBarsProps {
  state: AgentState;
  audioTrack?: TrackReferenceOrPlaceholder;
}

/** The brand's four bars, moved by the mentor's voice. While it thinks, they take turns. */
export function VoiceBars({ state, audioTrack }: VoiceBarsProps) {
  const volume = useMultibandTrackVolume(audioTrack, { bands: BARS, loPass: 100, hiPass: 200 });
  const speaking = state === 'speaking';

  return (
    <div aria-hidden className="flex h-8 items-end gap-1">
      {Array.from({ length: BARS }, (_, i) => (
        <span
          key={i}
          className={cn(
            'w-1.5 rounded-full bg-current transition-[height] duration-75',
            state === 'thinking' && 'voice-bar-turn'
          )}
          style={{
            height: speaking ? `${Math.max(15, Math.min(1, volume[i] ?? 0) * 100)}%` : '15%',
            animationDelay: `${i * 120}ms`,
          }}
        />
      ))}
    </div>
  );
}
