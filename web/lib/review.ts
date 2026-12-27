import { MAX_REVIEW_CHARS } from './limits.ts';
import type { RunSummary } from './runner.ts';

/** The result of a check of a student's own code. Shared by the server and the browser. */

export const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', ext: '.js' },
  { id: 'typescript', label: 'TypeScript', ext: '.ts' },
  { id: 'python', label: 'Python', ext: '.py' },
  { id: 'java', label: 'Java', ext: '.java' },
  { id: 'cpp', label: 'C++', ext: '.cpp' },
  { id: 'c', label: 'C', ext: '.c' },
  { id: 'csharp', label: 'C#', ext: '.cs' },
  { id: 'go', label: 'Go', ext: '.go' },
  { id: 'rust', label: 'Rust', ext: '.rs' },
  { id: 'php', label: 'PHP', ext: '.php' },
  { id: 'ruby', label: 'Ruby', ext: '.rb' },
  { id: 'kotlin', label: 'Kotlin', ext: '.kt' },
  { id: 'swift', label: 'Swift', ext: '.swift' },
  { id: 'sql', label: 'SQL', ext: '.sql' },
  { id: 'html', label: 'HTML', ext: '.html' },
  { id: 'css', label: 'CSS', ext: '.css' },
] as const;
export type LanguageId = (typeof LANGUAGES)[number]['id'];

const LANGUAGE_SIGNS: [LanguageId, RegExp][] = [
  ['php', /<\?php/],
  ['html', /<!doctype html|<html|<\/(?:div|body|head)>/i],
  ['cpp', /#include\s*<(?:iostream|vector|string|map|algorithm)>|\bstd::/],
  ['c', /#include\s*[<"]/],
  ['java', /\bpublic\s+(?:static|class)\b|System\.out\./],
  ['csharp', /\busing System\b|Console\.Write|\bnamespace\s+\w/],
  ['go', /^package\s+\w+|\bfunc\s+(?:\(|\w+\()/m],
  ['rust', /\bfn\s+\w+|\blet\s+mut\b|println!/],
  ['kotlin', /\bfun\s+\w+\s*\(/],
  ['swift', /\bfunc\s+\w+.*->|\bguard\s+let\b|import\s+(?:Foundation|SwiftUI)/],
  [
    'python',
    /^\s*(?:def|class)\s+\w+.*:\s*(?:#.*)?$|^\s*(?:elif\b|from\s+\w+\s+import\b)|\bprint\(.*\)\s*$/m,
  ],
  ['ruby', /^[ \t]*def\s+\w+[^:\n]*\n(?:.*\n)*?[ \t]*end[ \t]*$/m],
  ['sql', /^\s*(?:select\s.+\sfrom|insert\s+into|create\s+table|update\s+\w+\s+set)\b/im],
  [
    'typescript',
    /\binterface\s+\w+\s*\{|\btype\s+\w+\s*=|[(,]\s*\w+\??:\s*(?:string|number|boolean|any)\b/,
  ],
  ['css', /^\s*[.#@]?[\w-]+[^{;=()]*\{\s*[\w-]+\s*:[^{}]*;/m],
];

/** A first guess for the language menu. The student can change it. */
export function guessLanguage(code: string): LanguageId {
  // The page asks on every change, and no more than this can be checked anyway.
  const start = code.slice(0, MAX_REVIEW_CHARS);
  return LANGUAGE_SIGNS.find(([, sign]) => sign.test(start))?.[0] ?? 'javascript';
}

/** One thing the code should do, and whether it does. */
export interface Behaviour {
  what: string;
  works: boolean;
  /** For one that fails: an input and what happens. */
  why: string;
  line: number | null;
}

export interface CodeProblem {
  title: string;
  severity: 'serious' | 'small';
  line: number | null;
  detail: string;
  hint: string;
}

/** The same four questions for every piece of code, so results can be compared. */
export const OPTIMIZATION_CHECKS = {
  speed: 'As fast as it needs to be',
  memory: 'Uses no more memory than needed',
  repetition: 'Does no work twice',
  simplicity: 'Has no needless code',
} as const;
export type OptimizationCheck = keyof typeof OPTIMIZATION_CHECKS;

export interface CodeTest {
  name: string;
  args: unknown[];
  expected: unknown;
}

export interface CodeReview {
  summary: string;
  behaviours: Behaviour[];
  problems: CodeProblem[];
  optimization: { check: OptimizationCheck; good: boolean; note: string }[];
  /** Tests for one function. Null when no function can be tested by itself. */
  tests: { functionName: string; cases: CodeTest[] } | null;
}

/** The code as every model gets it. */
export const numberedCode = (code: string) =>
  `<code>\n${code
    .split('\n')
    .map((line, i) => `${i + 1}| ${line}`)
    .join('\n')}\n</code>`;

/** The result in words, for the mentor to talk about. */
export function describeReview(review: CodeReview, run: RunSummary | null): string {
  const at = (line: number | null) => (line ? ` (line ${line})` : '');
  return [
    review.summary,
    ...review.problems.map((p) => `${p.severity} problem${at(p.line)}: ${p.title}. ${p.detail}`),
    ...review.behaviours.filter((b) => !b.works).map((b) => `Doesn't work: ${b.what}. ${b.why}`),
    ...review.optimization
      .filter((o) => !o.good)
      .map((o) => `Could be better, "${OPTIMIZATION_CHECKS[o.check]}": ${o.note}`),
    run && !run.fatalError ? `Tests: ${run.passed} of ${run.total} passed.` : 'Tests did not run.',
  ].join('\n');
}

/** Import and export only work in a module file. Returns null if the code can't run alone. */
export function toRunnableScript(code: string): string | null {
  if (/^\s*import[\s{*"']|\brequire\s*\(/m.test(code)) return null;
  return code
    .replace(/^([ \t]*)export\s+default\s+(?=(?:async\s+)?function\s+\w|class\s+\w)/gm, '$1')
    .replace(/^([ \t]*)export\s+(?=(?:async\s+)?function|class|const|let|var)/gm, '$1')
    .replace(
      /^[ \t]*(?:export[ \t]+(?:default[ \t]+\w+|\{[^}\n]*\})|module\.exports[ \t]*=.*)[ \t]*;?[ \t]*$/gm,
      ''
    );
}
