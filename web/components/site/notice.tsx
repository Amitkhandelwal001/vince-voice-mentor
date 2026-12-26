import type { ReactNode } from 'react';

/** A full-page message, for when a page can't show its usual content. */
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-24">
      <h1 className="font-display text-4xl leading-tight font-extrabold tracking-tight text-balance">
        {title}
      </h1>
      <div className="text-muted-foreground mt-4 space-y-4 text-pretty sm:text-lg">{children}</div>
    </main>
  );
}
