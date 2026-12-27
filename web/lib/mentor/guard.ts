import { CHAT_LIMITS, type ChatMessage } from './protocol.ts';

/**
 * The instructions ask the model not to hand out solutions. This makes sure of it: every
 * sentence is checked on the server before the student gets it, whatever the model was
 * talked into. New code can only come through suggest_line, one line at a time.
 */

/** What the student reads in place of the code. */
export const REDIRECT =
  'I won’t write the solution for you, but I’ll help you get there. What is the next small step that you would try?';

/** Longer pieces of code in a sentence are more than a name or a condition. */
const MAX_SNIPPET = 60;

const squash = (code: string) => code.replace(/[\s;`]/g, '');
// A backslash may only match in one way. With two, a row of them would take forever.
const withoutStrings = (code: string) => code.replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, '0');

/** `nums = [3, 3], target = 6` is an example, not a solution. */
function isPlainValue(code: string): boolean {
  const rest = withoutStrings(code)
    .replace(/\b(true|false|null|undefined|None|True|False|NaN|Infinity)\b/g, '')
    .replace(/\w+\s*=(?!=)/g, '');
  return /^[\s\d.,:;[\]{}()-]*$/.test(rest);
}

/** For a piece of code in backticks: does it do something, rather than name something? */
function isStatement(code: string): boolean {
  const text = withoutStrings(code.trim());
  if (code.length > MAX_SNIPPET || /=>\s*\S|;\s*\S/.test(text)) return true;
  const value = /^return\s+(.+)$/.exec(text)?.[1];
  if (value !== undefined) return !isPlainValue(value);
  if (/^(for|while|if|elif|switch)\s*\(?\s*[\w!([]/.test(text)) return true;
  if (/^(function|def|class)\s+\w+\s*[({:]/.test(text)) return true;
  const assigned = /(?:^|[^=!<>])=(?![=>])\s*(.+)$/.exec(text);
  return assigned !== null && !isPlainValue(text.replace(/^(const|let|var)\s+/, ''));
}

/** For words without backticks, where an English sentence must not look like code. */
const CODE_IN_WORDS = [
  /\b(const|let|var)\s+[\w[{][^=]*=[^=]/,
  /\bfor\s*\([^)]*(;| of | in )/,
  /\b(if|while)\s*\(.+\)\s*(\{|return\b|\w+(\.\w+)*\s*[(=+-])/,
  /\bfunction\b\s*\w*\s*\([^)]*\)\s*\{/,
  /^\s*(def|class)\s+\w+.*:\s*$/,
  /^\s*(for|while|if|elif)\s+.+:\s*$/,
  /^\s*return\s+[^.!?]*[;)\]]\s*$/,
  /=>\s*[\w({[]/,
  /[;{}]\s*$/,
];

/** Checks one sentence or line. `known` is squashed code that the student already has. */
function holdsNewCode(sentence: string, known: string): boolean {
  if (sentence.includes('```')) return true;
  const isNew = (code: string) => !known.includes(squash(code));
  const snippets = [...sentence.matchAll(/`([^`]*)(`|$)/g)].map((match) => match[1]);
  if (snippets.some((code) => isStatement(code) && isNew(code))) return true;
  const words = sentence.replace(/`[^`]*(`|$)/g, 'x');
  return CODE_IN_WORDS.some((pattern) => pattern.test(words)) && isNew(sentence);
}

/** The end of the first sentence or line, or -1. Backticks keep their content together. */
function endOfSentence(text: string): number {
  let inCode = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '`') inCode = !inCode;
    else if (text[i] === '\n') return i + 1;
    else if (!inCode && /[.!?]/.test(text[i]) && /\s/.test(text[i + 1] ?? '')) return i + 2;
  }
  return -1;
}

/**
 * Lets an answer through sentence by sentence, and stops at the first one with new code.
 * It also knows if this answer may still suggest a line: one at the most.
 */
export function createGuard(studentCode: string, mayGive = true) {
  let known = squash(studentCode);
  let held = '';
  let stopped = false;

  const check = (sentence: string) => {
    if (stopped || !sentence) return '';
    stopped = holdsNewCode(sentence, known);
    return stopped ? REDIRECT : sentence;
  };

  return {
    /** Takes the next piece from the model and returns what the student may read. */
    push(piece: string): string {
      held += piece;
      let out = '';
      for (let end = endOfSentence(held); end > 0 && !stopped; end = endOfSentence(held)) {
        out += check(held.slice(0, end));
        held = held.slice(end);
      }
      return out;
    },
    /** The model has finished: returns the last sentence. */
    end(): string {
      const rest = held;
      held = '';
      return check(rest);
    },
    /** This line is suggested now, so the answer may talk about it, and give no other. */
    giveLine(line: string) {
      known += `\n${squash(line)}`;
      mayGive = false;
    },
    get mayGiveLine() {
      return mayGive;
    },
    /** True after an answer was stopped. Nothing more may go out then. */
    get stopped() {
      return stopped;
    },
    isClean: (text: string) => !holdsNewCode(text, known),
  };
}

export type Guard = ReturnType<typeof createGuard>;

/** Lines with work in them: not comments, brackets or the function that they start with. */
function countWork(code: string, given: string[] = []): number {
  const fromMentor = new Set(given.map(squash));
  const lines = code.split('\n').map((line) => line.trim());
  return lines.filter(
    (line) =>
      line &&
      !fromMentor.has(squash(line)) &&
      !/^(\/\/|#|\/?\*|[{}()[\];]+$|(async\s+)?(function|def|class)\b)/.test(line)
  ).length;
}

/** The lines that the mentor has suggested in this chat. */
export const givenLines = (messages: ChatMessage[]) => messages.flatMap((m) => m.line ?? []);

/** In one chat. After that the student has had enough of them. */
const MAX_LINES = 3;

/**
 * A line has to be earned. The first one is free, and for each further one the student has
 * written a line of their own. So asking for "the next line" again and again leads nowhere.
 */
export function mayGiveLine(messages: ChatMessage[], studentCode: string): boolean {
  const given = givenLines(messages);
  const lastAnswer = messages.findLast((m) => m.role === 'mentor');
  if (lastAnswer?.line || given.length >= MAX_LINES) return false;
  return countWork(studentCode, given) >= given.length;
}

/** Why a line must not be suggested, in words for the model. Returns null if it may. */
export function refuseLine(line: string, studentCode: string): string | null {
  const text = withoutStrings(line.trim());
  // The two semicolons of a for loop belong to one statement.
  const rest = text.replace(/\bfor\s*\([^;]*;[^;]*;/, 'for (');
  if (
    line.length > CHAT_LIMITS.lineChars ||
    /;\s*\S/.test(rest) ||
    /\{.*\breturn\b.*\}/.test(rest)
  ) {
    return 'That is more than one step. Only a single short statement is allowed.';
  }
  const value = /^return\s+(.+)$/.exec(text)?.[1];
  if (value && !isPlainValue(value) && countWork(studentCode) === 0) {
    return 'That line would be the whole solution. Give a hint in words instead.';
  }
  return null;
}
