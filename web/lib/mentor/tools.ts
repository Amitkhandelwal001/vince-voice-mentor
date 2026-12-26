import type { FunctionTool } from 'openai/resources/responses/responses';
import { PROBLEMS } from '../problems/index.ts';
import { type Guard, refuseLine } from './guard.ts';
import type { ChatEvent, EditorForChat } from './protocol.ts';

const tool = (
  name: string,
  description: string,
  properties: Record<string, unknown>
): FunctionTool => ({
  type: 'function',
  name,
  description,
  strict: true,
  parameters: {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  },
});

const line = { type: 'integer', description: 'A line number from the editor block.' };

const HIGHLIGHT_LINE = tool(
  'highlight_line',
  'Mark a line in the student’s editor, with a very short note.',
  {
    line,
    note: { type: 'string', description: 'At most eight words. Never the fix itself.' },
  }
);

const SUGGEST_LINE = tool(
  'suggest_line',
  'Show exactly one line of code in the editor, which they take with Tab.',
  {
    line: {
      ...line,
      description: 'Where it belongs. A blank line is filled; otherwise it goes below this line.',
    },
    code: { type: 'string', description: 'One line, in the language of their code. No comments.' },
  }
);

const OPEN_PROBLEM = tool('open_problem', 'Open another practice problem.', {
  problem_id: {
    type: 'string',
    enum: PROBLEMS.map((p) => p.id),
    description: PROBLEMS.map((p) => `${p.id}: ${p.title} (${p.difficulty})`).join('; '),
  },
});

/** Without `mayGiveLine` the model doesn't even have the tool for it. */
export const toolsFor = (editor: EditorForChat, mayGiveLine: boolean): FunctionTool[] => [
  HIGHLIGHT_LINE,
  ...(mayGiveLine ? [SUGGEST_LINE] : []),
  ...(editor.kind === 'problem' ? [OPEN_PROBLEM] : []),
];

export interface ToolResult {
  /** What the browser has to do, if the call was right. */
  event?: ChatEvent;
  /** What the model hears back. */
  output: string;
}

/** Checks a call by the model. The browser does the work, so nothing can fail after this. */
export function runTool(
  name: string,
  json: string,
  editor: EditorForChat,
  guard: Guard
): ToolResult {
  let args: Record<string, unknown>;
  try {
    args = Object(JSON.parse(json));
  } catch {
    return { output: 'The arguments were not JSON.' };
  }
  const at = Number(args.line);
  const lineExists = Number.isInteger(at) && at >= 1 && at <= editor.code.split('\n').length;

  switch (name) {
    case 'highlight_line': {
      if (!lineExists) return { output: 'That line does not exist.' };
      const note = String(args.note ?? '').slice(0, 120);
      return {
        event: { type: 'highlight', line: at, note: guard.isClean(note) ? note : '' },
        output: 'The line is marked.',
      };
    }
    case 'suggest_line': {
      const code = String(args.code ?? '')
        .replace(/^\n+/, '')
        .split('\n')[0]
        .trimEnd();
      if (!lineExists) return { output: 'That line does not exist.' };
      if (!code) return { output: 'The line was empty.' };
      if (!guard.mayGiveLine) return { output: 'No more lines now. Let them try this one first.' };
      const refusal = refuseLine(code, editor.code);
      if (refusal) return { output: refusal };
      guard.giveLine(code);
      return {
        event: { type: 'suggest', line: at, code },
        output: 'The line is shown in their editor, and Tab takes it.',
      };
    }
    case 'open_problem': {
      const problem = PROBLEMS.find((p) => p.id === args.problem_id);
      if (!problem || editor.kind !== 'problem') return { output: 'That problem does not exist.' };
      return {
        event: { type: 'open', problemId: problem.id },
        output: `Opened: ${problem.title}. ${problem.description} Ask them to say it in their own words.`,
      };
    }
    default:
      return { output: 'There is no such tool.' };
  }
}
