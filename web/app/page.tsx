import type { ReactNode } from 'react';
import Link from 'next/link';
import { AskForAnswer } from '@/components/landing/ask-for-answer';
import { CallStory } from '@/components/landing/call-story';
import { Closing } from '@/components/landing/closing';
import { Hero } from '@/components/landing/hero';
import { Questions } from '@/components/landing/questions';
import { SampleCheck } from '@/components/landing/sample-check';
import { WhatYouGet } from '@/components/landing/what-you-get';
import { SiteHeader } from '@/components/site/site-header';
import { Button } from '@/components/ui/button';
import { APP_NAME } from '@/lib/brand';
import { DIFFICULTIES, PROBLEMS, problemsOf } from '@/lib/problems';
import { LANGUAGES } from '@/lib/review';

const EXCHANGES = [
  {
    you: '“Just tell me the line.”',
    mentor: 'Shows one line in your editor. Press Tab to take it, or Esc to leave it.',
  },
  {
    you: '“Open a harder one.”',
    mentor: 'Opens another problem. You can ask for a level or a topic.',
  },
  {
    you: '“Wait, stop.”',
    mentor: 'Stops talking and listens. You can interrupt whenever you like.',
  },
  {
    you: 'Nothing, for a while',
    mentor: 'Checks in with one small nudge about the code in front of you.',
  },
  {
    you: 'A question in Hindi',
    mentor: 'Understands it, and answers in simple English.',
  },
];

function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
      {children}
    </h2>
  );
}

function StartButton() {
  return (
    <Button asChild className="mt-8 h-12 bg-black px-6 text-base text-white hover:bg-black/85">
      <Link href="/practice">Start practising</Link>
    </Button>
  );
}

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero>
          <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance sm:text-6xl lg:text-7xl">
            Stuck? Say it out loud.
          </h1>
          <p className="text-voice-quiet mt-6 max-w-md text-lg leading-relaxed text-pretty">
            {APP_NAME} is a coding mentor on a voice call. It reads your code while you talk and
            gives you the smallest hint that gets you moving. It won’t give you the answer.
          </p>
          <StartButton />
        </Hero>

        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <section className="pt-16 sm:pt-28">
            <Heading>One call, from start to finish</Heading>
            <p className="text-muted-foreground mt-4 max-w-prose text-pretty sm:text-lg">
              This function counts the vowels in a text. It gets one word wrong.
            </p>
            <CallStory />
          </section>

          <section className="py-16 sm:py-28">
            <Heading>Say it any way you like</Heading>
            <dl className="mt-8 sm:mt-12">
              {EXCHANGES.map(({ you, mentor }) => (
                <div
                  key={you}
                  className="border-border grid gap-1 border-t py-5 sm:grid-cols-[5fr_6fr] sm:gap-14"
                >
                  <dt className="text-voice-ink font-semibold sm:text-xl">{you}</dt>
                  <dd className="text-muted-foreground text-pretty sm:text-xl">{mentor}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <AskForAnswer />

        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <section className="grid items-center gap-10 py-16 sm:py-28 lg:grid-cols-[5fr_6fr] lg:gap-14">
            <div>
              <Heading>Bring your own code, too</Heading>
              <p className="text-muted-foreground mt-5 max-w-md text-pretty sm:text-lg">
                Paste a function in any of {LANGUAGES.length} languages. {APP_NAME} checks what it
                gets right, what breaks it, and what could be faster.
              </p>
              <p className="text-muted-foreground mt-4 max-w-md text-pretty sm:text-lg">
                Before anything is sent, the page looks for passwords and keys. If it finds one, it
                stops you.
              </p>
              <Button asChild variant="outline" className="mt-8 h-11 px-5 text-base">
                <Link href="/review">Check your code</Link>
              </Button>
            </div>
            <SampleCheck />
          </section>

          <section className="border-border border-t py-16 sm:py-28">
            <Heading>What you get with an account</Heading>
            <WhatYouGet />
          </section>

          <section className="border-border border-t py-16 sm:py-28">
            <Heading>Pick one of {PROBLEMS.length} problems</Heading>
            <p className="text-muted-foreground mt-4 max-w-prose text-pretty sm:text-lg">
              Ten at each level, all in JavaScript, with tests you can run as often as you like.
            </p>
            <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
              {DIFFICULTIES.map((difficulty) => (
                <div key={difficulty}>
                  <div aria-hidden className="grow-right bg-voice h-1" />
                  <h3 className="font-display pt-4 text-2xl font-bold">{difficulty}</h3>
                  <ul className="border-border mt-3 border-b">
                    {problemsOf(difficulty).map((p) => (
                      <li key={p.id} className="border-border border-t">
                        <Link
                          href={`/practice?problem=${p.id}`}
                          className="group before:bg-voice relative block py-2.5 transition-[padding] duration-200 before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:origin-bottom before:scale-y-0 before:rounded-full before:transition-transform before:duration-200 hover:pl-4 hover:before:scale-y-100 focus-visible:pl-4 focus-visible:before:scale-y-100"
                        >
                          <span className="block leading-snug">{p.title}</span>
                          <span className="text-muted-foreground text-sm">{p.topic}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="border-border grid gap-x-14 border-t py-16 sm:py-28 lg:grid-cols-[5fr_6fr]">
            <Heading>Before you ask</Heading>
            <Questions />
          </section>
        </div>

        <Closing>
          <h2 className="font-display text-5xl leading-[0.92] font-extrabold tracking-tight text-balance sm:text-7xl lg:text-8xl">
            You already know more than you think.
          </h2>
          <p className="text-voice-quiet mt-6 max-w-md text-lg text-pretty">
            Say what you’ve got so far. {APP_NAME} takes it from there, one question at a time.
          </p>
          <StartButton />
        </Closing>
      </main>

      <footer className="text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-8 gap-y-2 px-4 py-6 text-sm sm:px-6">
          <p>
            Based on{' '}
            <a
              href="https://github.com/hiteshchoudhary/leetcode-livekit-voice-agent"
              className="hover:text-foreground underline underline-offset-4"
            >
              an open project by Hitesh Choudhary
            </a>
          </p>
          <p>Voice by LiveKit Agents</p>
        </div>
      </footer>
    </>
  );
}
