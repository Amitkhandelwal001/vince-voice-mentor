import type { Problem } from './types.ts';

export const HARD: Problem[] = [
  {
    id: 'trapping-rain-water',
    title: 'Trapping Rain Water',
    difficulty: 'Hard',
    topic: 'Two pointers',
    functionName: 'trap',
    description:
      '`heights[i]` is the height of a bar that is 1 wide. The bars stand next to each other, and it rains.\n\nWater stays above a bar if there are higher bars somewhere on its left and on its right. It rises until it can flow over the lower of the two. Return how much water stays in total.',
    examples: [
      { input: 'heights = [0,1,0,2,1,0,1,3,2,1,2,1]', output: '6' },
      {
        input: 'heights = [4,2,0,3,2,5]',
        output: '9',
        explanation: '2 + 4 + 1 + 2 above the bars',
      },
      {
        input: 'heights = [1,2,3]',
        output: '0',
        explanation: 'All the water runs off to the left',
      },
    ],
    constraints: ['1 ≤ heights.length ≤ 10⁵', '0 ≤ heights[i] ≤ 10⁵'],
    challenge: 'Can you do it in one walk, with only a few variables and no extra lists?',
    starterCode: 'function trap(heights) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
      { args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
      { args: [[1, 2, 3]], expected: 0 },
      { args: [[3, 0, 3]], expected: 3 },
      { args: [[2, 0, 2, 0, 1]], expected: 3 },
      { args: [[5]], expected: 0 },
      {
        label: '100,000 bars: two walls with nothing between them',
        make: () => ({
          args: [Array.from({ length: 100_000 }, (_, i) => (i === 0 || i === 99_999 ? 1 : 0))],
          expected: 99_998,
        }),
      },
    ],
  },
  {
    id: 'sliding-window-maximum',
    title: 'Sliding Window Maximum',
    difficulty: 'Hard',
    topic: 'Monotonic queue',
    functionName: 'maxSlidingWindow',
    description:
      'A window that is `k` numbers wide slides over `nums`, from the left end to the right end, one step at a time.\n\nReturn a list with the largest number in the window at every step. The list has `nums.length - k + 1` numbers.',
    examples: [
      {
        input: 'nums = [1,3,-1,-3,5,3,6,7], k = 3',
        output: '[3,3,5,5,6,7]',
        explanation: 'The first window is [1,3,-1], and its largest number is 3',
      },
      { input: 'nums = [9,8,7,6], k = 2', output: '[9,8,7]' },
    ],
    constraints: [
      '1 ≤ k ≤ nums.length ≤ 2 × 10⁵',
      'Looking through every window again is too slow',
    ],
    challenge:
      'How often does your code touch each number at most? What does that say about its speed?',
    starterCode: 'function maxSlidingWindow(nums, k) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expected: [3, 3, 5, 5, 6, 7] },
      { args: [[1], 1], expected: [1] },
      { args: [[9, 8, 7, 6], 2], expected: [9, 8, 7] },
      { args: [[1, 2, 3, 4], 4], expected: [4] },
      { args: [[7, 7, 7], 2], expected: [7, 7] },
      { args: [[4, -2, -5, 1], 1], expected: [4, -2, -5, 1] },
      {
        label: '200,000 numbers going down, k = 100,000',
        make: () => ({
          args: [Array.from({ length: 200_000 }, (_, i) => -i), 100_000],
          expected: Array.from({ length: 100_001 }, (_, i) => -i),
        }),
      },
    ],
  },
  {
    id: 'largest-rectangle',
    title: 'Largest Rectangle in a Histogram',
    difficulty: 'Hard',
    topic: 'Monotonic stack',
    functionName: 'largestRectangle',
    description:
      '`heights` describes a bar chart: every bar is 1 wide, and they stand next to each other without gaps.\n\nReturn the area of the largest rectangle that fits inside the bars. It can go across several bars, but never higher than the lowest of them.',
    examples: [
      {
        input: 'heights = [2,1,5,6,2,3]',
        output: '10',
        explanation: 'Bars 5 and 6: 2 wide and 5 high',
      },
      { input: 'heights = [2,2,2]', output: '6' },
    ],
    constraints: ['1 ≤ heights.length ≤ 10⁵', '0 ≤ heights[i] ≤ 10⁵'],
    challenge:
      'How could you use this to find the largest rectangle of ones in a grid of 0s and 1s?',
    starterCode: 'function largestRectangle(heights) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[2, 1, 5, 6, 2, 3]], expected: 10 },
      { args: [[2, 4]], expected: 4 },
      { args: [[1]], expected: 1 },
      { args: [[2, 2, 2]], expected: 6 },
      { args: [[5, 4, 3, 2, 1]], expected: 9 },
      { args: [[1, 2, 3, 4, 5]], expected: 9 },
      { args: [[0, 3, 0]], expected: 3 },
      {
        label: '100,000 bars: 1, 2, 3, and so on',
        make: () => ({
          args: [Array.from({ length: 100_000 }, (_, i) => i + 1)],
          expected: 2_500_050_000,
        }),
      },
    ],
  },
  {
    id: 'longest-valid-parentheses',
    title: 'Longest Valid Parentheses',
    difficulty: 'Hard',
    topic: 'Stack of positions',
    functionName: 'longestValidParentheses',
    description:
      '`s` has only the characters `(` and `)`.\n\nReturn the length of the longest part of `s`, without gaps, in which every bracket is closed in the right order. If there is none, return `0`.',
    examples: [
      { input: 's = "(()"', output: '2', explanation: '"()"' },
      { input: 's = ")()())"', output: '4', explanation: '"()()"' },
      { input: 's = "()(())"', output: '6' },
    ],
    constraints: ['0 ≤ s.length ≤ 10⁵', 'Checking every part of the string is too slow'],
    challenge: 'There is a way that needs only two counters. Can you find it?',
    starterCode: 'function longestValidParentheses(s) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: ['(()'], expected: 2 },
      { args: [')()())'], expected: 4 },
      { args: [''], expected: 0 },
      { args: ['()(()'], expected: 2 },
      { args: ['()(())'], expected: 6 },
      { args: ['(((('], expected: 0 },
      { args: ['())(())'], expected: 4 },
      {
        label: '50,000 opening brackets, then 50,000 closing ones',
        make: () => ({ args: ['('.repeat(50_000) + ')'.repeat(50_000)], expected: 100_000 }),
      },
    ],
  },
  {
    id: 'minimum-window',
    title: 'Minimum Window Substring',
    difficulty: 'Hard',
    topic: 'Sliding window',
    functionName: 'minWindow',
    description:
      'Find the shortest part of the string `s`, without gaps, that contains every character of `t`. If a character is in `t` twice, it must be in that part at least twice.\n\nReturn that part, or an empty string if there is none. The tests have only one shortest answer.',
    examples: [
      {
        input: 's = "ADOBECODEBANC", t = "ABC"',
        output: '"BANC"',
      },
      {
        input: 's = "a", t = "aa"',
        output: '""',
        explanation: 't needs two, and s has only one',
      },
    ],
    constraints: ['1 ≤ s.length, t.length ≤ 10⁵', 'Capital and small letters are different'],
    challenge:
      'How do you know that the window is complete without comparing all the counts each time?',
    starterCode: 'function minWindow(s, t) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: ['ADOBECODEBANC', 'ABC'], expected: 'BANC' },
      { args: ['a', 'a'], expected: 'a' },
      { args: ['a', 'aa'], expected: '' },
      { args: ['ab', 'b'], expected: 'b' },
      { args: ['aaabbbccc', 'abc'], expected: 'abbbc' },
      { args: ['cabwefgewcwaefgcf', 'cae'], expected: 'cwae' },
      { args: ['abcaab', 'aab'], expected: 'aab' },
    ],
  },
  {
    id: 'first-missing-positive',
    title: 'First Missing Positive',
    difficulty: 'Hard',
    topic: 'Index as a marker',
    functionName: 'firstMissingPositive',
    description:
      '`nums` is a list of whole numbers in no particular order. Some can be negative, zero, very big or repeated.\n\nReturn the smallest whole number, starting from `1`, that isn’t in the list.',
    examples: [
      { input: 'nums = [1,2,0]', output: '3' },
      { input: 'nums = [3,4,-1,1]', output: '2', explanation: '1 is there, and 2 is missing' },
      { input: 'nums = [7,8,9]', output: '1' },
    ],
    constraints: ['1 ≤ nums.length ≤ 10⁵', 'Walk through the list only a few times: don’t sort it'],
    challenge: 'A set works. Can you do it with no extra memory, by using the list itself?',
    starterCode: 'function firstMissingPositive(nums) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[1, 2, 0]], expected: 3 },
      { args: [[3, 4, -1, 1]], expected: 2 },
      { args: [[7, 8, 9]], expected: 1 },
      { args: [[1]], expected: 2 },
      { args: [[2, 2]], expected: 1 },
      { args: [[1, 1, 2]], expected: 3 },
      { args: [[5, 3, 2, 1, 4]], expected: 6 },
      {
        label: 'Every number from 100,000 down to 1',
        make: () => ({
          args: [Array.from({ length: 100_000 }, (_, i) => 100_000 - i)],
          expected: 100_001,
        }),
      },
    ],
  },
  {
    id: 'edit-distance',
    title: 'Edit Distance',
    difficulty: 'Hard',
    topic: 'Dynamic programming',
    functionName: 'editDistance',
    description:
      'You can change a word in three ways: add one character, remove one character, or replace one character with another.\n\nReturn the smallest number of changes that turns the word `from` into the word `to`. Spelling checkers use this to find the word you probably meant.',
    examples: [
      {
        input: 'from = "horse", to = "ros"',
        output: '3',
        explanation: 'horse → rorse → rose → ros',
      },
      { input: 'from = "", to = "abc"', output: '3', explanation: 'Add three characters' },
      { input: 'from = "same", to = "same"', output: '0' },
    ],
    constraints: ['0 ≤ from.length, to.length ≤ 500', 'Trying every order of changes is too slow'],
    challenge:
      'Your table has a row for every character. How many rows do you really need at a time?',
    starterCode: 'function editDistance(from, to) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: ['horse', 'ros'], expected: 3 },
      { args: ['intention', 'execution'], expected: 5 },
      { args: ['', 'abc'], expected: 3 },
      { args: ['same', 'same'], expected: 0 },
      { args: ['a', 'b'], expected: 1 },
      { args: ['kitten', 'sitting'], expected: 3 },
      {
        args: ['the quick brown fox jumps over', 'a lazy dog sleeps under the tree'],
        expected: 28,
      },
    ],
  },
  {
    id: 'n-queens',
    title: 'N Queens',
    difficulty: 'Hard',
    topic: 'Backtracking',
    functionName: 'countQueens',
    description:
      'In chess, a queen attacks everything in her row, her column and both her diagonals.\n\nReturn in how many ways you can put `n` queens on a board with `n` rows and `n` columns so that no queen attacks another. Boards that are turned or mirrored count as different.',
    examples: [
      { input: 'n = 4', output: '2' },
      { input: 'n = 1', output: '1' },
      { input: 'n = 3', output: '0', explanation: 'The third queen is always attacked' },
    ],
    constraints: ['1 ≤ n ≤ 9'],
    challenge:
      'How do you check in a single step if a square is attacked, without looking at the board?',
    starterCode: 'function countQueens(n) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [1], expected: 1 },
      { args: [2], expected: 0 },
      { args: [3], expected: 0 },
      { args: [4], expected: 2 },
      { args: [5], expected: 10 },
      { args: [6], expected: 4 },
      { args: [8], expected: 92 },
      { args: [9], expected: 352 },
    ],
  },
  {
    id: 'word-ladder',
    title: 'Word Ladder',
    difficulty: 'Hard',
    topic: 'Breadth-first search',
    functionName: 'wordLadder',
    description:
      'Turn the word `begin` into the word `end`, one letter at a time. After every step the result must be a word from the list `words`. `begin` itself doesn’t have to be in the list, but `end` does.\n\nReturn how many words the shortest ladder has, counting `begin` and `end`. If there is no ladder, return `0`.',
    examples: [
      {
        input: 'begin = "hit", end = "cog", words = ["hot","dot","dog","lot","log","cog"]',
        output: '5',
        explanation: 'hit → hot → dot → dog → cog',
      },
      {
        input: 'begin = "hit", end = "cog", words = ["hot","dot","dog","lot","log"]',
        output: '0',
        explanation: '"cog" isn’t in the list',
      },
    ],
    constraints: [
      'All words have the same length, up to 10',
      '1 ≤ words.length ≤ 5000',
      'begin and end are different',
    ],
    challenge: 'What if you searched from both ends at the same time?',
    starterCode: 'function wordLadder(begin, end, words) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: ['hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log', 'cog']], expected: 5 },
      { args: ['hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log']], expected: 0 },
      { args: ['a', 'c', ['a', 'b', 'c']], expected: 2 },
      { args: ['cold', 'warm', ['cord', 'card', 'ward', 'warm', 'word', 'corm']], expected: 5 },
      {
        args: ['red', 'tax', ['ted', 'tex', 'red', 'tax', 'tad', 'den', 'rex', 'pee']],
        expected: 4,
      },
      { args: ['lead', 'gold', ['load', 'goad', 'gold']], expected: 4 },
      { args: ['cat', 'dog', ['cot', 'bat', 'dog']], expected: 0 },
    ],
  },
  {
    id: 'median-two-arrays',
    title: 'Median of Two Sorted Arrays',
    difficulty: 'Hard',
    topic: 'Binary search',
    functionName: 'findMedian',
    description:
      'The lists `a` and `b` are both sorted from small to large. Imagine them merged into one sorted list, and return its median.\n\nThe median is the number in the middle. If the merged list has an even length, it is the average of the two middle numbers.',
    examples: [
      { input: 'a = [1,3], b = [2]', output: '2', explanation: 'Merged: [1,2,3]' },
      {
        input: 'a = [1,2], b = [3,4]',
        output: '2.5',
        explanation: 'Merged: [1,2,3,4], and (2 + 3) / 2 = 2.5',
      },
    ],
    constraints: ['0 ≤ a.length, b.length ≤ 1000', 'At least one list has a number'],
    challenge: 'Merging works. Can you find the middle in about log(n) steps, without merging?',
    starterCode: 'function findMedian(a, b) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[1, 3], [2]], expected: 2 },
      {
        args: [
          [1, 2],
          [3, 4],
        ],
        expected: 2.5,
      },
      { args: [[], [1]], expected: 1 },
      { args: [[2], []], expected: 2 },
      {
        args: [
          [0, 0],
          [0, 0],
        ],
        expected: 0,
      },
      {
        args: [
          [1, 2, 3, 4, 5],
          [6, 7, 8],
        ],
        expected: 4.5,
      },
      {
        args: [
          [-5, 3, 6, 12, 15],
          [-12, -10, -6, -3, 4, 10],
        ],
        expected: 3,
      },
    ],
  },
];
