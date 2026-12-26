import { EASY } from './easy.ts';
import { HARD } from './hard.ts';
import { MEDIUM } from './medium.ts';
import type { Difficulty, Problem } from './types.ts';

export type { BigTestCase, CompareMode, Difficulty, Problem, TestCase } from './types.ts';

export const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];

/** All problems, from the easiest to the hardest. */
export const PROBLEMS: Problem[] = [...EASY, ...MEDIUM, ...HARD];

export const problemsOf = (difficulty: Difficulty) =>
  PROBLEMS.filter((p) => p.difficulty === difficulty);

export function getProblem(id: string): Problem {
  return PROBLEMS.find((p) => p.id === id) ?? PROBLEMS[0];
}
