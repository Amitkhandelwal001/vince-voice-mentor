import type { Problem } from './types.ts';

export const MEDIUM: Problem[] = [
  {
    id: 'maximum-subarray',
    title: 'Maximum Subarray',
    difficulty: 'Medium',
    topic: 'Dynamic programming',
    functionName: 'maxSubArray',
    description:
      'A subarray is a part of a list with no gaps, and at least one number long.\n\nFind the subarray of `nums` with the largest sum, and return that sum.',
    examples: [
      {
        input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]',
        output: '6',
        explanation: '[4,-1,2,1] adds up to 6',
      },
      { input: 'nums = [5,4,-1,7,8]', output: '23', explanation: 'The whole list' },
      {
        input: 'nums = [-3,-2,-5]',
        output: '-2',
        explanation: 'You must take at least one number',
      },
    ],
    constraints: ['1 ≤ nums.length ≤ 10⁵', '-10⁴ ≤ nums[i] ≤ 10⁴'],
    challenge: 'Can you also return where the best subarray starts and ends?',
    starterCode: 'function maxSubArray(nums) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[1]], expected: 1 },
      { args: [[5, 4, -1, 7, 8]], expected: 23 },
      { args: [[-3, -2, -5]], expected: -2 },
      { args: [[8, -19, 5, -4, 20]], expected: 21 },
      {
        label: '100,000 ones',
        make: () => ({ args: [Array.from({ length: 100_000 }, () => 1)], expected: 100_000 }),
      },
    ],
  },
  {
    id: 'product-except-self',
    title: 'Product of Array Except Self',
    difficulty: 'Medium',
    topic: 'Prefix products',
    functionName: 'productExceptSelf',
    description:
      'Return a list `answer` where `answer[i]` is the product of all numbers in `nums` except `nums[i]`.\n\nDon’t use division, and don’t multiply everything again for each position: the list can be long.',
    examples: [
      {
        input: 'nums = [1,2,3,4]',
        output: '[24,12,8,6]',
        explanation: 'For the first number: 2 × 3 × 4 = 24',
      },
      { input: 'nums = [-1,1,0,-3,3]', output: '[0,0,9,0,0]' },
    ],
    constraints: ['2 ≤ nums.length ≤ 10⁵', '-30 ≤ nums[i] ≤ 30', 'Division isn’t allowed'],
    challenge: 'Can you do it with no extra list besides the answer?',
    starterCode: 'function productExceptSelf(nums) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { args: [[2, 3]], expected: [3, 2] },
      { args: [[0, 0, 2]], expected: [0, 0, 0] },
      { args: [[5, 1, 1]], expected: [1, 5, 5] },
      { args: [[-1, -1, -2]], expected: [2, 2, 1] },
    ],
  },
  {
    id: 'group-anagrams',
    title: 'Group Anagrams',
    difficulty: 'Medium',
    topic: 'Hash map',
    functionName: 'groupAnagrams',
    description:
      'Anagrams are words made of exactly the same letters in a different order, such as “tea” and “eat”.\n\nPut the words that are anagrams of each other into one group, and return the list of groups. The order of the groups, and of the words in a group, doesn’t matter.',
    examples: [
      {
        input: 'words = ["eat","tea","tan","ate","nat","bat"]',
        output: '[["eat","tea","ate"],["tan","nat"],["bat"]]',
      },
      { input: 'words = [""]', output: '[[""]]' },
    ],
    constraints: [
      '1 ≤ words.length ≤ 10⁴',
      '0 ≤ words[i].length ≤ 100',
      'Only small English letters',
    ],
    challenge:
      'What does your solution cost for very long words? Could you avoid sorting each one?',
    starterCode: 'function groupAnagrams(words) {\n  \n}\n',
    compare: 'anyOrderDeep',
    tests: [
      {
        args: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']],
        expected: [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']],
      },
      { args: [['']], expected: [['']] },
      { args: [['a']], expected: [['a']] },
      { args: [['ab', 'ba', 'abc']], expected: [['ab', 'ba'], ['abc']] },
      { args: [['aab', 'aba', 'abb']], expected: [['aab', 'aba'], ['abb']] },
      { args: [['x', 'x']], expected: [['x', 'x']] },
    ],
  },
  {
    id: 'longest-substring',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    topic: 'Sliding window',
    functionName: 'lengthOfLongestSubstring',
    description:
      'Given a string `s`, return the length of the longest substring that has no repeating characters.',
    examples: [
      { input: 's = "abcabcbb"', output: '3', explanation: '"abc"' },
      { input: 's = "bbbbb"', output: '1' },
      { input: 's = "pwwkew"', output: '3', explanation: '"wke"' },
    ],
    constraints: ['0 ≤ s.length ≤ 5 × 10⁴'],
    challenge: 'Can you also return the substring itself?',
    starterCode: 'function lengthOfLongestSubstring(s) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: ['abcabcbb'], expected: 3 },
      { args: ['bbbbb'], expected: 1 },
      { args: ['pwwkew'], expected: 3 },
      { args: [''], expected: 0 },
      { args: ['abba'], expected: 2 },
      { args: ['dvdf'], expected: 3 },
    ],
  },
  {
    id: 'merge-intervals',
    title: 'Merge Intervals',
    difficulty: 'Medium',
    topic: 'Sort and sweep',
    functionName: 'merge',
    description:
      'Given an array of `intervals` where `intervals[i] = [start, end]`, merge all overlapping intervals.\n\nReturn the non-overlapping intervals that cover all the input intervals, sorted by start.',
    examples: [
      { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' },
      {
        input: 'intervals = [[1,4],[4,5]]',
        output: '[[1,5]]',
        explanation: 'Touching intervals merge',
      },
    ],
    constraints: ['1 ≤ intervals.length ≤ 10⁴', 'start ≤ end'],
    challenge: 'How would you add one new interval to a list that is already merged?',
    starterCode: 'function merge(intervals) {\n  \n}\n',
    compare: 'exact',
    tests: [
      {
        args: [
          [
            [1, 3],
            [2, 6],
            [8, 10],
            [15, 18],
          ],
        ],
        expected: [
          [1, 6],
          [8, 10],
          [15, 18],
        ],
      },
      {
        args: [
          [
            [1, 4],
            [4, 5],
          ],
        ],
        expected: [[1, 5]],
      },
      {
        args: [
          [
            [1, 4],
            [0, 4],
          ],
        ],
        expected: [[0, 4]],
      },
      {
        args: [
          [
            [1, 4],
            [2, 3],
          ],
        ],
        expected: [[1, 4]],
      },
      { args: [[[5, 6]]], expected: [[5, 6]] },
    ],
  },
  {
    id: 'container-most-water',
    title: 'Container With Most Water',
    difficulty: 'Medium',
    topic: 'Two pointers',
    functionName: 'maxArea',
    description:
      '`heights[i]` is the height of a thin wall at position `i`. Pick two walls. Together with the ground they hold water.\n\nThe water is as wide as the distance between the two walls, and as high as the lower one. Return the largest amount of water that two walls can hold. The walls between them don’t matter.',
    examples: [
      {
        input: 'heights = [1,8,6,2,5,4,8,3,7]',
        output: '49',
        explanation: 'Walls 8 and 7 are 7 apart: 7 × 7 = 49',
      },
      { input: 'heights = [1,1]', output: '1' },
    ],
    constraints: ['2 ≤ heights.length ≤ 10⁵', '0 ≤ heights[i] ≤ 10⁴'],
    challenge:
      'Can you explain why you never miss the best pair, although you don’t try all of them?',
    starterCode: 'function maxArea(heights) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
      { args: [[1, 1]], expected: 1 },
      { args: [[4, 3, 2, 1, 4]], expected: 16 },
      { args: [[1, 2, 1]], expected: 2 },
      { args: [[2, 3, 4, 5, 18, 17, 6]], expected: 17 },
      {
        label: '100,000 walls, all 1 high',
        make: () => ({ args: [Array.from({ length: 100_000 }, () => 1)], expected: 99_999 }),
      },
    ],
  },
  {
    id: 'three-sum',
    title: 'Three Sum',
    difficulty: 'Medium',
    topic: 'Sorting and two pointers',
    functionName: 'threeSum',
    description:
      'Find all groups of three numbers in `nums` that add up to `0`. The three numbers must be at three different positions.\n\nDon’t return the same three values twice, even if they can be picked in several ways. The order of the groups, and of the numbers in a group, doesn’t matter.',
    examples: [
      { input: 'nums = [-1,0,1,2,-1,-4]', output: '[[-1,-1,2],[-1,0,1]]' },
      { input: 'nums = [0,1,1]', output: '[]' },
      {
        input: 'nums = [0,0,0,0]',
        output: '[[0,0,0]]',
        explanation: 'Only once, although there are four ways to pick it',
      },
    ],
    constraints: ['3 ≤ nums.length ≤ 3000', '-10⁵ ≤ nums[i] ≤ 10⁵'],
    challenge: 'How would you change it to find the three numbers whose sum is closest to 0?',
    starterCode: 'function threeSum(nums) {\n  \n}\n',
    compare: 'anyOrderDeep',
    tests: [
      {
        args: [[-1, 0, 1, 2, -1, -4]],
        expected: [
          [-1, -1, 2],
          [-1, 0, 1],
        ],
      },
      { args: [[0, 1, 1]], expected: [] },
      { args: [[0, 0, 0]], expected: [[0, 0, 0]] },
      { args: [[0, 0, 0, 0]], expected: [[0, 0, 0]] },
      {
        args: [[-2, 0, 1, 1, 2]],
        expected: [
          [-2, 0, 2],
          [-2, 1, 1],
        ],
      },
      { args: [[1, 2, -2, -1]], expected: [] },
    ],
  },
  {
    id: 'top-k-frequent',
    title: 'Top K Frequent Elements',
    difficulty: 'Medium',
    topic: 'Counting and buckets',
    functionName: 'topKFrequent',
    description:
      'Return the `k` numbers that appear most often in `nums`, in any order.\n\nThere is always exactly one right answer: no two numbers tie for the last place.',
    examples: [
      {
        input: 'nums = [1,1,1,2,2,3], k = 2',
        output: '[1,2]',
        explanation: '1 is there three times, and 2 twice',
      },
      { input: 'nums = [1], k = 1', output: '[1]' },
    ],
    constraints: ['1 ≤ nums.length ≤ 10⁵', '1 ≤ k ≤ how many different numbers there are'],
    challenge:
      'Sorting by count works. Can you avoid sorting? How often can a number appear at most?',
    starterCode: 'function topKFrequent(nums, k) {\n  \n}\n',
    compare: 'sortedArray',
    tests: [
      { args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2] },
      { args: [[1], 1], expected: [1] },
      { args: [[4, 4, 4, 6, 6, 7], 1], expected: [4] },
      { args: [[-1, -1, 2, 2, 3], 2], expected: [-1, 2] },
      { args: [[5, 5, 6, 6, 7, 7, 8], 3], expected: [5, 6, 7] },
      { args: [[10, 9, 9, 10, 10, 9, 10], 1], expected: [10] },
    ],
  },
  {
    id: 'number-of-islands',
    title: 'Number of Islands',
    difficulty: 'Medium',
    topic: 'Grid search',
    functionName: 'countIslands',
    description:
      '`grid` is a map made of rows of numbers: `1` is land and `0` is water.\n\nLand cells belong to the same island if they touch on a side: up, down, left or right. Touching at a corner isn’t enough. Return how many islands there are.',
    examples: [
      {
        input: 'grid = [[1,1,0,0],[1,1,0,0],[0,0,1,0],[0,0,0,1]]',
        output: '3',
        explanation: 'The last two cells only touch at a corner',
      },
      { input: 'grid = [[1,1,1],[1,0,1],[1,1,1]]', output: '1' },
    ],
    constraints: ['1 ≤ rows, columns ≤ 300', 'Every cell is 0 or 1'],
    challenge: 'How would you find the size of the biggest island?',
    starterCode: 'function countIslands(grid) {\n  \n}\n',
    compare: 'exact',
    tests: [
      {
        args: [
          [
            [1, 1, 0, 0],
            [1, 1, 0, 0],
            [0, 0, 1, 0],
            [0, 0, 0, 1],
          ],
        ],
        expected: 3,
      },
      { args: [[[0]]], expected: 0 },
      { args: [[[1]]], expected: 1 },
      {
        args: [
          [
            [1, 0, 1],
            [0, 1, 0],
            [1, 0, 1],
          ],
        ],
        expected: 5,
      },
      {
        args: [
          [
            [1, 1, 1],
            [1, 0, 1],
            [1, 1, 1],
          ],
        ],
        expected: 1,
      },
      { args: [[[1, 1, 0, 1, 1]]], expected: 2 },
    ],
  },
  {
    id: 'coin-change',
    title: 'Coin Change',
    difficulty: 'Medium',
    topic: 'Dynamic programming',
    functionName: 'coinChange',
    description:
      '`coins` lists the values of the coins you have, and you have as many of each as you like.\n\nReturn the smallest number of coins that add up to exactly `amount`. If it can’t be done, return `-1`.',
    examples: [
      { input: 'coins = [1,2,5], amount = 11', output: '3', explanation: '5 + 5 + 1' },
      { input: 'coins = [2], amount = 3', output: '-1' },
      {
        input: 'coins = [1,3,4], amount = 6',
        output: '2',
        explanation: '3 + 3. Taking the biggest coin first gives three: 4 + 1 + 1',
      },
    ],
    constraints: ['1 ≤ coins.length ≤ 12', '1 ≤ coins[i]', '0 ≤ amount ≤ 10⁴'],
    challenge: 'How would you also return which coins to use?',
    starterCode: 'function coinChange(coins, amount) {\n  \n}\n',
    compare: 'exact',
    tests: [
      { args: [[1, 2, 5], 11], expected: 3 },
      { args: [[2], 3], expected: -1 },
      { args: [[1], 0], expected: 0 },
      { args: [[1, 3, 4], 6], expected: 2 },
      { args: [[2, 5, 10, 1], 27], expected: 4 },
      { args: [[83, 186, 408, 419], 6249], expected: 20 },
    ],
  },
];
