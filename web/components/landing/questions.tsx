import { PlusIcon } from '@phosphor-icons/react/dist/ssr';
import { APP_NAME } from '@/lib/brand';
import { CHAT_MESSAGES_PER_DAY } from '@/lib/limits';
import { LANGUAGES } from '@/lib/review';

const QUESTIONS = [
  {
    q: 'Will it ever give me the whole answer?',
    a: 'No. The most you get is one line of code at a time. In the text chat you also have to write a line yourself before you get the next one.',
  },
  {
    q: 'Do I need a microphone?',
    a: `It’s best with one. If your browser blocks it, you can type to ${APP_NAME} on the same call.`,
  },
  {
    q: 'What happens when my minutes run out?',
    a: `The call turns into a text chat, on the same page. ${APP_NAME} still sees your code, and you can send ${CHAT_MESSAGES_PER_DAY} messages a day.`,
  },
  {
    q: 'Why do I see no minutes, or so few?',
    a: `This is a demo on small plans, and all visitors share its call minutes. When they’re gone for the day, everybody gets the text chat.`,
  },
  {
    q: 'Which languages can I use?',
    a: `The practice problems are in JavaScript. Under “My code” you can check ${LANGUAGES.length} languages. Tests only run for JavaScript there.`,
  },
  {
    q: 'Can I speak Hindi?',
    a: `Yes, or a mix of Hindi and English. ${APP_NAME} understands both, and answers in simple English.`,
  },
  {
    q: 'What do you keep?',
    a: 'Your code for the practice problems, so that you can go on later. Calls aren’t recorded, and code that you paste under “My code” isn’t saved.',
  },
];

export function Questions() {
  return (
    <div className="mt-8">
      {QUESTIONS.map(({ q, a }) => (
        <details key={q} className="faq border-border group border-t last:border-b">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-semibold sm:text-lg [&::-webkit-details-marker]:hidden">
            {q}
            <PlusIcon
              aria-hidden
              weight="bold"
              className="text-voice-ink size-5 shrink-0 transition-transform duration-200 group-open:rotate-45"
            />
          </summary>
          <p className="text-muted-foreground max-w-prose pb-6 text-pretty sm:text-lg">{a}</p>
        </details>
      ))}
    </div>
  );
}
