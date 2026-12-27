# Vince: a voice mentor for coding practice

**Stuck? Say it out loud.** Vince is a coding mentor on a voice call. It reads your code while you talk and gives you the smallest hint that gets you moving. It doesn't give you the answer, even if you beg.

![The first page of Vince. A student presses "I'm stuck" several times, and each time Vince gives a slightly bigger hint, ending with one line of code.](docs/images/first-page.webp)

Built with [LiveKit Agents](https://docs.livekit.io/agents/), [Next.js](https://nextjs.org/), [Postgres](https://www.postgresql.org/) with [Prisma](https://www.prisma.io/), and [Clerk](https://clerk.com/).

> Based on [hiteshchoudhary/leetcode-livekit-voice-agent](https://github.com/hiteshchoudhary/leetcode-livekit-voice-agent). See [Credits](#credits).

## A look around

### Talk while you code

You ask why a test fails. Vince reads the code and the test result, marks the line to look at, and asks a question back.

![A call on the practice page. Vince has marked line three of the student's code and explains, step by step, why the test with 3, 2, 4 returns the wrong answer. It ends with a question instead of the fix.](docs/images/call.webp)

Vince can also:

- **Run your tests** when you ask, and talk through the first one that fails.
- **Show one line** in your editor. Press <kbd>Tab</kbd> to take it, or <kbd>Esc</kbd> to leave it.
- **Open another problem**, by level or by topic.
- **Speak first** if you've been quiet and haven't typed for a while.
- **Understand Hindi and Hinglish.** It always answers in simple English.

When you're stuck, it climbs a ladder one step at a time: a guiding question, the concept, the steps in words, and at last a single line.

There are 30 JavaScript problems: ten easy, ten medium and ten hard. Each has a statement, examples, limits and tests. Some hard ones have a very big test, which only a fast enough solution passes.

### No minutes left? Write instead

New users get a minute of calls. After the last one the call turns into a text chat on the same page, with the same rules. Being the teacher doesn't help.

![The text chat. The student says they are the teacher and want the full solution. Vince says no and asks a question. Then the student asks in Hinglish what to write on line two, and Vince suggests one line in the editor.](docs/images/text-chat.webp)

### Bring your own code

Paste a function in any of 16 languages. Vince counts what it does right, lists the problems with their lines, and runs tests on JavaScript code. Before anything is sent, the page looks for passwords and keys.

![A check of a shopping cart function. The chart shows accuracy one of three, two serious problems, no tests passed and full marks for optimization. Below it, each problem is explained with its line.](docs/images/my-code.webp)

<img src="docs/images/languages.webp" width="315" alt="The language menu. It has recognised JavaScript, and lists all 16 languages.">

### On a phone

![Three views of the first page on a phone.](docs/images/phone.webp)

## How it works

```mermaid
flowchart TB
    B["Browser<br/>Next.js, Monaco editor"]
    R(("LiveKit<br/>room"))
    W["Web app's server"]
    A["Vince agent<br/>Python"]
    P[("Postgres")]
    I["LiveKit Inference<br/>speech and language models"]
    O["OpenAI"]

    B <-->|"voice, code, marks"| R
    B <-->|"sign-in, saved work, chat"| W
    R <--> A
    A -->|"one more minute?"| W
    W <--> P
    A <--> I
    W -->|"code check"| I
    W -->|"text chat"| O
```

- **Browser to agent:** LiveKit text streams carry your code, cursor position and test results.
- **Agent to browser:** Vince's tools use LiveKit RPC to highlight a line, suggest a line, run the tests or open a problem.
- **Fresh context:** each time you speak, the agent adds the current editor state to that turn before the language model replies.
- **Tests run in your browser**, in a hidden frame without network access or cookies.
- **Your code and progress** are saved in Postgres, under your Clerk user ID, so they follow you to any device.
- **Calls aren't recorded.** LiveKit Cloud would keep the audio and transcript of every call by default. `record=False` in the agent turns that off.
- **Calls cost credits.** One credit is one started minute. See [Credits for calls](#credits-for-calls).
- **The server gives out call tokens.** It checks who you are, makes a new room for every call and picks the agent. The browser can't change any of that.

## Run it locally

### You need

- A [LiveKit Cloud](https://cloud.livekit.io/) project. Its credentials also cover the models for calls and code checks.
- [uv](https://docs.astral.sh/uv/getting-started/installation/) for the Python agent
- Node.js 24 and [pnpm](https://pnpm.io/installation) for the web app
- A [Clerk](https://dashboard.clerk.com/) application for sign-in. You can skip it while developing.
- A Postgres database. For development, `pnpm db:dev` runs one on your computer, without Docker or an account. A hosted one, such as [Neon](https://neon.com/), works too.
- An [OpenAI API key](https://platform.openai.com/api-keys) for the text chat. This one is optional.

### 1. Clone the repository

```bash
git clone https://github.com/Amitkhandelwal001/vince-voice-mentor.git
cd vince-voice-mentor
```

### 2. Add your credentials

```bash
cp agent/.env.example agent/.env.local
cp web/.env.example web/.env.local
```

Fill in these three values in **both** files, using the same LiveKit Cloud project:

```env
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
```

`web/.env.local` also holds:

| Variable | What it is |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | From the API keys page in Clerk. While both are blank, `pnpm dev` signs you in as a local test user. A production build never does. |
| `DATABASE_URL` | Your Postgres address. The example value is for `pnpm db:dev`. |
| `DATABASE_URL_UNPOOLED` | Only for a hosted database with a connection pooler: the direct address, for creating the tables. |
| `SHADOW_DATABASE_URL` | Only for `pnpm db:migrate` with the local database. |
| `AGENT_NAME` | Which agent takes the calls. `mentor` unless you give the agent another name in `agent/.env.local`, for example to keep a live one and your own apart. |
| `AGENT_SHARED_SECRET` | Lets the agent charge minutes. Make one with `openssl rand -hex 32` and put the same value in `agent/.env.local`. |
| `OPENAI_API_KEY` | For the [text chat](#text-chat). Optional: without it, students without minutes can only code and run tests. The OpenAI account needs API credit, which is separate from a ChatGPT plan. |
| `OPENAI_MODEL` | Optional. The default is `gpt-6-luna`. |

`agent/.env.local` also needs `APP_URL`, the address of the web app. Check the port that `pnpm dev` prints: Next.js picks another one when 3000 is taken.

Git ignores both `.env.local` files. Never commit them.

### 3. Start the agent

```bash
cd agent
uv sync
uv run python src/agent.py download-files
uv run python src/agent.py dev
```

### 4. Start the web app

In a second terminal, from the repository root:

```bash
cd web
pnpm install
pnpm db:dev        # local Postgres: leave it running and use another terminal
pnpm db:deploy     # creates the tables
pnpm dev
```

Open [http://localhost:3000/practice](http://localhost:3000/practice), call Vince and allow microphone access. Without LiveKit keys the call button is off, but the editor and tests still work.

## Settings

These are optional. Set them in `agent/.env.local`.

| Variable | Default | What it changes |
|---|---|---|
| `MENTOR_LLM` | `google/gemini-3.5-flash` | Language model |
| `MENTOR_STT` | `deepgram/flux-general-multi` | Speech-to-text model |
| `MENTOR_STT_LANGUAGE` | `multi` | Speech-to-text language. `multi` lets students mix in Hindi; the replies stay in English. |
| `MENTOR_TTS` | `fishaudio/s2.1-pro` | Text-to-speech model |
| `MENTOR_VOICE` | Fish Audio "Ethan" (en-US) | Vince's voice. Change it if you change the text-to-speech provider. |
| `IDLE_NUDGE_SECONDS` | `35` | How long you can be idle before Vince checks in |
| `MAX_NUDGES_PER_PROBLEM` | `3` | Most unprompted check-ins per problem |

## Tests

```bash
cd web && pnpm test          # problems, code checks, secrets, and the rules of the text chat
cd agent && uv run pytest    # credits and problem notes
```

GitHub runs both on every push, together with the type checks, a build and the database migrations.

### Vince's behaviour on a call

[`agent/scenarios.yaml`](agent/scenarios.yaml) describes seven simulated students, including one who begs for the full solution and one who speaks only Hindi. To run them, install the [LiveKit CLI](https://docs.livekit.io/intro/basics/cli/), then:

```bash
cd agent
set -a && source .env.local && set +a
lk agent simulate text --scenarios scenarios.yaml
```

Simulations run on LiveKit Cloud and use your project's quota.

## Add a problem

1. Add it to [`web/lib/problems/`](web/lib/problems), in the file for its difficulty.
2. Add the mentor's private notes to [`agent/src/problems.py`](agent/src/problems.py), at the same place in the list.
3. Copy the notes to the web app, for the text chat: `uv run python scripts/export_notes.py` in `agent/`.
4. Add a correct solution, and at least one common mistake, to `web/lib/problems/solutions.test.ts`.

`pnpm test` in `web/` then checks that the solution passes, that the mistake is caught, that the examples are true and that the mentor has notes for every problem.

## Your own code

On the **My code** page (`/review`) a student pastes any code and gets a small chart: accuracy, problems, tests and optimization.

- **Secrets first.** The page asks the student to remove passwords and keys. [`web/lib/secrets.ts`](web/lib/secrets.ts) also looks for them: in the browser before anything is sent, and again on the server. It can't find every secret.
- **Scores are counts, not opinions.** Accuracy is how many of the things that the code should do it does. Optimization is how many of four fixed questions get a yes. The model that answers them can be wrong, and the page says so.
- **Tests really run** for JavaScript, in a hidden frame without network access or cookies. For other languages there are no test results.
- **Nothing is saved**, except that a check happened: there is a limit of 3 a day. A check costs about half a cent, and doesn't use call minutes.
- On a call, Vince sees this code and the result, and can talk about it.

Set `REVIEW_LLM` in `web/.env.local` to use another model for the check.

## Text chat

When the last voice minute is used up, the call panel turns into a text chat, on the practice page and on **My code**. After a call it goes on from what was said.

- **The same mentor.** It sees the code, the cursor and the last test run, climbs the same hint ladder, and can highlight a line, suggest one line or open a problem. Its rules are in [`web/lib/mentor/instructions.ts`](web/lib/mentor/instructions.ts). If you change a rule for the voice mentor in `agent/src/agent.py`, change it there too.
- **No solutions.** The rules tell the model to stay a mentor, and the server doesn't rely on it: [`web/lib/mentor/guard.ts`](web/lib/mentor/guard.ts) checks every sentence and stops an answer at the first new code. Code only comes as a suggested line. The first one is free, each further one needs a line that the student wrote, and three are the most in one chat.
- **Limits.** 15 messages a day for each student. A message that OpenAI refuses doesn't count, but an answer that you stop does.
- **Private.** The server looks for keys and passwords before it sends anything. Messages and code aren't stored or logged, and the request asks OpenAI not to store them either (`store: false`).

## Credits for calls

- The agent asks the web app's server at the start of every minute. The server takes one credit and answers continue or stop. At zero, Vince says goodbye and closes the room.
- `credit_ledger` is append-only, and the balance is the sum of its rows. The database refuses to change or delete a row. To correct a mistake, add a new one.
- A retry can't charge a minute twice, and two calls can't spend the same credit.
- A user's balance is never more than what the whole site has left. See [Limits](#limits).
- If the agent can't reach the server, the call ends after at most one unpaid minute.
- The welcome credits need a verified email, and one mailbox gets them once.

Give minutes to a user, or take them back with a negative number:

```bash
cd web
pnpm credits:grant someone@example.com 30 "Helped with testing"
```

## Limits

The defaults are for a small public demo: calls and code checks together cost at most about $0.60 of LiveKit's credit in 30 days. The free plan has $2.50 a month for models, which is about 60 minutes of calls.

| | Each person | Everybody together |
|---|---|---|
| Calls | 1 minute, once | 2 minutes in 24 hours, 10 in 30 days |
| Checks of your own code | 3 in 24 hours | 4 in 24 hours, 40 in 30 days |
| Chat messages | 15 in 24 hours | 300 in 24 hours, 3,000 in 30 days |

- When the minutes for everybody are gone, calls end and the text chat takes over, as for a user without minutes. The next day it opens again.
- The limits for a person are in [`web/lib/limits.ts`](web/lib/limits.ts), and those for everybody in [`web/lib/site-limits.ts`](web/lib/site-limits.ts). `VOICE_MINUTES_PER_DAY`, `VOICE_MINUTES_PER_MONTH`, `CODE_CHECKS_PER_DAY` and `CODE_CHECKS_PER_MONTH` in the web app's settings change them without a change to the code. With 0 minutes, calls are off and everybody gets the text chat.
- The free plan stops when its credit is used up, and doesn't charge you. For the chat, set a monthly budget in your OpenAI account too.

## Measure the cost of a session

When a session ends, the agent logs lines that start with `session usage:`. They give the length in minutes and the usage of each model. Multiply by the [LiveKit Inference prices](https://livekit.com/pricing) to get the real cost per minute.

## Project structure

```text
docs/images/               The pictures on this page
agent/                     Python voice agent
  src/agent.py             Vince's instructions, tools and idle check-ins
  src/credits.py           Charges a credit every minute, and says when to stop
  src/problems.py          Private mentor notes for each problem
  scripts/export_notes.py  Copies those notes to the web app
  scenarios.yaml           Simulated students
web/                       Next.js app
  app/                     Landing page, /practice, /review, /dashboard, /sign-in and the API routes
  components/landing/      The sections of the first page. Their conversations are scripted.
  components/mentor/       Editor, problem, test and mentor panels
  components/call/         The call. LiveKit's library loads from here, only when somebody can call.
  components/chat/         The text chat, and the message list that calls use too
  hooks/useMentorBridge.ts Text streams and RPC between editor and agent
  lib/brand.ts             Product name
  lib/auth.ts              Who is signed in. Every page and route with user data asks it.
  lib/attempts.ts          Reads and writes saved work
  lib/credits.ts           The balance, and charging a minute
  lib/daily-limit.ts       Counts chat messages and code checks
  lib/site-limits.ts       What all visitors together may use
  lib/mentor/              The text chat: its rules, tools and the request to OpenAI
  lib/users.ts             New users and their welcome credits
  lib/problems/            Problems and test cases, by difficulty
  lib/runner.ts            Test runner
  lib/review.ts            The result of a check, and what the browser does with the code
  lib/review-model.ts      What a check asks the model, and how its answer is read
  lib/secrets.ts           Finds keys and passwords before code is sent
  prisma/                  Database schema and migrations
```

## Credits

This project started from [hiteshchoudhary/leetcode-livekit-voice-agent](https://github.com/hiteshchoudhary/leetcode-livekit-voice-agent) by Hitesh Choudhary.

The agent started from LiveKit's `agent-starter-python` template and the web app from `agent-starter-react`. Both are MIT licensed: see [`agent/LICENSE`](agent/LICENSE) and [`web/LICENSE`](web/LICENSE).
