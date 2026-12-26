export type Difficulty = 'Easy' | 'Medium' | 'Hard';

/**
 * How a result is compared with the expected value. `anyOrder` ignores the order of the
 * outer list; `anyOrderDeep` also ignores the order inside each of its lists.
 */
export type CompareMode = 'exact' | 'sortedArray' | 'anyOrder' | 'anyOrderDeep';

export interface TestCase {
  args: unknown[];
  expected: unknown;
}

/** A test with a big input. It is made when the tests run, so it costs nothing before. */
export interface BigTestCase {
  /** Shown instead of the input. */
  label: string;
  make: () => TestCase;
}

export interface Problem {
  id: string;
  title: string;
  difficulty: Difficulty;
  topic: string;
  functionName: string;
  description: string;
  examples: { input: string; output: string; explanation?: string }[];
  constraints: string[];
  /** A question to think about once all tests pass. */
  challenge: string;
  starterCode: string;
  compare: CompareMode;
  tests: (TestCase | BigTestCase)[];
}
