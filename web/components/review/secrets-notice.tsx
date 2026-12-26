import { SiteHeader } from '@/components/site/site-header';
import { Button } from '@/components/ui/button';
import { APP_NAME } from '@/lib/brand';

/** Shown before the code screen, so the student knows what not to paste. */
export function SecretsNotice({ onAccept }: { onAccept: () => void }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-display text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
          First, take out your secrets
        </h1>
        <p className="text-muted-foreground mt-5 text-pretty sm:text-lg">
          {APP_NAME} can check any code you’ve written: how accurate it is, what’s wrong, whether it
          passes tests, and what could be faster. Before you paste it:
        </p>
        <ul className="mt-6 space-y-4 sm:text-lg">
          <li>
            <strong className="font-semibold">Remove passwords, API keys and tokens.</strong>{' '}
            <span className="text-muted-foreground">
              {APP_NAME} never needs them. Write something like{' '}
              <code className="bg-muted text-foreground rounded px-1.5 py-0.5 font-mono text-[0.85em]">
                YOUR_KEY
              </code>{' '}
              instead.
            </span>
          </li>
          <li>
            <strong className="font-semibold">Only paste code you may share.</strong>{' '}
            <span className="text-muted-foreground">
              Code from work can belong to your company. Leave out names and data of real people.
            </span>
          </li>
          <li>
            <strong className="font-semibold">Your code goes to an AI model.</strong>{' '}
            <span className="text-muted-foreground">
              It’s sent through LiveKit when you ask for a check or call {APP_NAME}, and to OpenAI
              when you write to {APP_NAME} in the chat. We don’t save it, so keep your own copy.
            </span>
          </li>
        </ul>
        <Button onClick={onAccept} className="mt-8 h-12 px-6 text-base">
          My code has no secrets
        </Button>
      </main>
    </>
  );
}
