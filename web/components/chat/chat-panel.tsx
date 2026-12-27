'use client';

import { Conversation } from '@/components/chat/conversation';
import { MessageForm } from '@/components/chat/message-form';
import { type ListedMessage, MessageList } from '@/components/chat/message-list';
import { BrandMark } from '@/components/site/brand-mark';
import { type ChatHost, useMentorChat } from '@/hooks/useMentorChat';
import { APP_NAME } from '@/lib/brand';
import { CHAT_MESSAGES_PER_DAY } from '@/lib/limits';
import { CHAT_LIMITS, type ChatError, type ChatMessage } from '@/lib/mentor/protocol';

const ERRORS: Record<ChatError, string> = {
  'signed-out': 'You’re signed out. Sign in again to go on.',
  invalid: 'Your code or message is too long to send. Make it shorter and try again.',
  secret:
    'Your code or message seems to hold a password or key, so it wasn’t sent. Remove it and try again.',
  limit: `You’ve sent today’s ${CHAT_MESSAGES_PER_DAY} messages. You can write again tomorrow.`,
  'site-limit':
    'This is a small demo, and all visitors together have used it up for now. Try again tomorrow.',
  unavailable: `${APP_NAME} can’t chat right now. Your code is safe, and the tests still run.`,
  failed: 'The answer broke off. Try again in a moment.',
};

const WELCOME: ListedMessage = {
  id: 'welcome',
  role: 'mentor',
  text: 'There are no voice minutes left right now, so let’s carry on in writing. I can still see your code and your tests. Where are you stuck?',
};

const AFTER_CALL: ListedMessage = {
  id: 'after-call',
  role: 'page',
  text: `Voice minutes used up. ${APP_NAME} answers in writing now.`,
};

interface ChatPanelProps {
  host: ChatHost;
  /** What was said on the call that has just ended, so the chat can go on from there. */
  callBefore: ChatMessage[];
}

/** The mentor in writing. It takes over when the voice minutes are used up. */
export function ChatPanel({ host, callBefore }: ChatPanelProps) {
  const { entries, busy, thinking, error, send, stop } = useMentorChat(host, callBefore);

  return (
    <Conversation
      status="Text chat"
      mark={<BrandMark tone="current" className="h-6" />}
      controls={
        <MessageForm
          placeholder={`Write to ${APP_NAME}`}
          maxLength={CHAT_LIMITS.messageChars}
          busy={busy}
          onSend={send}
          onStop={stop}
        />
      }
    >
      <MessageList
        label={`Chat with ${APP_NAME}`}
        messages={[
          ...entries.slice(0, callBefore.length),
          callBefore.length > 0 ? AFTER_CALL : WELCOME,
          ...entries.slice(callBefore.length),
        ]}
        thinking={thinking}
      >
        {error && (
          <p role="alert" className="text-fail">
            {ERRORS[error]}
          </p>
        )}
      </MessageList>
    </Conversation>
  );
}
