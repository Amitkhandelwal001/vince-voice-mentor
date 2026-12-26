import { getProblem } from '../problems/index.ts';
import { numberedCode } from '../review.ts';
import type { CompactRun, EditorForChat } from './protocol.ts';

/** The mentor's private notes on one problem. Written in agent/src/problems.py. */
export interface Notes {
  insight: string;
  pitfalls: string[];
  hints: string[];
  optimal: string;
}

function describeRun(run: CompactRun | null): string {
  if (!run) return 'Tests not run yet, or not since the page was opened.';
  if (run.fatalError) return `The last run could not finish: ${run.fatalError}`;
  const failures = run.failures.map(
    (f) =>
      `  input (${f.input}) expected ${f.expected}, got ${f.error ? `error ${f.error}` : f.actual}`
  );
  return [`Last run: ${run.passed}/${run.total} tests passed.`, ...failures].join('\n');
}

function describeCode({ code, cursorLine }: EditorForChat): string {
  if (!code.trim()) return 'The editor is empty, or its code is hidden.';
  return `Student code, cursor on line ${cursorLine}:\n${numberedCode(code)}`;
}

function describeSubject(editor: EditorForChat, notes: Record<string, Notes>): string[] {
  if (editor.kind === 'own') {
    return [
      `The student is showing you their own ${editor.language} code, not a practice problem.`,
      `Result of the automatic check:\n${editor.review || 'Not checked yet.'}`,
    ];
  }
  const problem = getProblem(editor.problemId);
  const { insight, pitfalls, hints, optimal } = notes[problem.id];
  return [
    `Practice problem: ${problem.title} (${problem.difficulty}).`,
    `Statement: ${problem.description}`,
    'Private mentor notes, never quote them:',
    `  Key insight: ${insight}`,
    `  Usual mistakes: ${pitfalls.join('; ')}`,
    `  Hint ladder: ${hints.join(' | ')}`,
    `  Optimal: ${optimal}`,
  ];
}

/**
 * The live editor in words, for one answer. The voice mentor gets the same facts from
 * EditorState.context_block in agent/src/agent.py.
 */
export function describeEditor(
  editor: EditorForChat,
  notes: Record<string, Notes>,
  lines: { given: string[]; mayGive: boolean } = { given: [], mayGive: true }
): string {
  return [
    '[Live editor, private context, not written by the student]',
    ...describeSubject(editor, notes),
    describeCode(editor),
    describeRun(editor.lastRun),
    lines.given.length > 0 ? `Lines you have given in this chat:\n${lines.given.join('\n')}` : '',
    lines.mayGive
      ? ''
      : 'You can’t give a line now: the student has to write one themselves first. If they ask for it, say so kindly, and give a hint in words.',
    'Answer in English only, whatever language the student used. Hints only, never the solution.',
  ]
    .filter(Boolean)
    .join('\n');
}
