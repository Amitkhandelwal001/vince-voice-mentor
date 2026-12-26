'use client';

import { useState } from 'react';
import { Track } from 'livekit-client';
import { useChat, useMediaDeviceSelect, useTrackToggle } from '@livekit/components-react';
import {
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PhoneSlashIcon,
} from '@phosphor-icons/react/dist/ssr';
import { MessageForm } from '@/components/chat/message-form';
import { Button } from '@/components/ui/button';

/** Microphone, typing and hanging up. */
export function CallControls({ onEnd }: { onEnd: () => void }) {
  const [blocked, setBlocked] = useState(false);
  const mic = useTrackToggle({
    source: Track.Source.Microphone,
    onDeviceError: () => setBlocked(true),
  });
  const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({
    kind: 'audioinput',
  });
  // Without permission, the browser lists devices that have no name.
  const microphones = devices.filter((d) => d.label);

  const { send, isSending } = useChat();

  return (
    <div className="space-y-2.5">
      {blocked && (
        <p role="alert" className="text-fail text-xs leading-5">
          Your browser is blocking the microphone. Allow it for this site, or type instead.
        </p>
      )}
      <MessageForm
        placeholder="Or type a message"
        busy={isSending}
        onSend={(text) =>
          send(text).then(
            () => true,
            () => false
          )
        }
      />
      <div className="flex gap-2">
        <Button
          variant="secondary"
          aria-pressed={mic.enabled}
          disabled={mic.pending}
          onClick={() => {
            setBlocked(false);
            void mic.toggle();
          }}
        >
          {mic.enabled ? <MicrophoneIcon weight="fill" /> : <MicrophoneSlashIcon />}
          {mic.enabled ? 'Mute' : 'Unmute'}
        </Button>
        {mic.enabled && microphones.length > 1 && (
          <select
            aria-label="Microphone"
            value={activeDeviceId}
            onChange={(e) => void setActiveMediaDevice(e.target.value)}
            className="bg-card border-input h-9 min-w-0 flex-1 rounded-md border px-2 text-sm"
          >
            {microphones.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label}
              </option>
            ))}
          </select>
        )}
        <Button variant="destructive" className="ml-auto" onClick={onEnd}>
          <PhoneSlashIcon weight="fill" /> End call
        </Button>
      </div>
    </div>
  );
}
