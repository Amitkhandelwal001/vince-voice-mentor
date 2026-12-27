/**
 * Proves that every problem can be solved and that its tests catch the usual mistakes.
 * Spoilers! The solutions live in this test only, and never reach the browser.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { WORKER_SOURCE, prepareTests } from '../runner.ts';
import { DIFFICULTIES, PROBLEMS, type Problem, problemsOf } from './index.ts';

type Solution = (...args: any[]) => unknown; // eslint-disable-line @typescript-eslint/no-explicit-any

const SOLUTIONS: Record<string, Solution> = {
  'fizz-buzz': (n) =>
    Array.from({ length: n }, (_, i) => {
      const x = i + 1;
      return (x % 3 ? '' : 'Fizz') + (x % 5 ? '' : 'Buzz') || String(x);
    }),
  'contains-duplicate': (nums) => new Set(nums).size !== nums.length,
  'two-sum': (nums, target) => {
    const seen = new Map();
    for (let i = 0; i < nums.length; i++) {
      if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];
      seen.set(nums[i], i);
    }
  },
  'valid-palindrome': (s) => {
    const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return clean === [...clean].reverse().join('');
  },
  'valid-anagram': (s, t) => {
    if (s.length !== t.length) return false;
    const left = new Map();
    for (const c of s) left.set(c, (left.get(c) ?? 0) + 1);
    for (const c of t) {
      if (!left.get(c)) return false;
      left.set(c, left.get(c) - 1);
    }
    return true;
  },
  'move-zeroes': (nums) => {
    let next = 0;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] !== 0) {
        [nums[next], nums[i]] = [nums[i], nums[next]];
        next++;
      }
    }
    return nums;
  },
  'best-time-stock': (prices) => {
    let low = Infinity;
    let best = 0;
    for (const p of prices) {
      low = Math.min(low, p);
      best = Math.max(best, p - low);
    }
    return best;
  },
  'valid-parentheses': (s) => {
    const open: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
    const stack: string[] = [];
    for (const c of s) {
      if (!open[c]) stack.push(c);
      else if (stack.pop() !== open[c]) return false;
    }
    return stack.length === 0;
  },
  'binary-search': (nums, target) => {
    let lo = 0;
    let hi = nums.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (nums[mid] === target) return mid;
      if (nums[mid] < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  },
  'climbing-stairs': (n) => {
    let [a, b] = [1, 1];
    for (let i = 1; i < n; i++) [a, b] = [b, a + b];
    return b;
  },
  'maximum-subarray': (nums) => {
    let best = nums[0];
    let here = 0;
    for (const n of nums) {
      here = Math.max(n, here + n);
      best = Math.max(best, here);
    }
    return best;
  },
  'product-except-self': (nums) => {
    const answer = Array(nums.length).fill(1);
    for (let i = 0, p = 1; i < nums.length; p *= nums[i++]) answer[i] = p;
    for (let i = nums.length - 1, p = 1; i >= 0; p *= nums[i--]) answer[i] *= p;
    return answer;
  },
  'group-anagrams': (words) => {
    const groups = new Map<string, string[]>();
    for (const w of words) {
      const key = [...w].sort().join('');
      groups.set(key, [...(groups.get(key) ?? []), w]);
    }
    return [...groups.values()];
  },
  'longest-substring': (s) => {
    const last = new Map();
    let start = 0;
    let best = 0;
    for (let i = 0; i < s.length; i++) {
      start = Math.max(start, (last.get(s[i]) ?? -1) + 1);
      last.set(s[i], i);
      best = Math.max(best, i - start + 1);
    }
    return best;
  },
  'merge-intervals': (intervals) => {
    intervals.sort((a: number[], b: number[]) => a[0] - b[0]);
    const out = [intervals[0]];
    for (const [s, e] of intervals.slice(1)) {
      const last = out[out.length - 1];
      if (s <= last[1]) last[1] = Math.max(last[1], e);
      else out.push([s, e]);
    }
    return out;
  },
  'container-most-water': (heights) => {
    let [l, r, best] = [0, heights.length - 1, 0];
    while (l < r) {
      best = Math.max(best, (r - l) * Math.min(heights[l], heights[r]));
      if (heights[l] < heights[r]) l++;
      else r--;
    }
    return best;
  },
  'three-sum': (nums) => {
    nums.sort((a: number, b: number) => a - b);
    const out = [];
    for (let i = 0; i < nums.length - 2; i++) {
      if (i && nums[i] === nums[i - 1]) continue;
      let [l, r] = [i + 1, nums.length - 1];
      while (l < r) {
        const sum = nums[i] + nums[l] + nums[r];
        if (sum < 0) l++;
        else if (sum > 0) r--;
        else {
          out.push([nums[i], nums[l], nums[r]]);
          while (nums[l] === nums[l + 1]) l++;
          l++;
          r--;
        }
      }
    }
    return out;
  },
  'top-k-frequent': (nums, k) => {
    const count = new Map<number, number>();
    for (const n of nums) count.set(n, (count.get(n) ?? 0) + 1);
    const buckets: number[][] = Array.from({ length: nums.length + 1 }, () => []);
    for (const [n, c] of count) buckets[c].push(n);
    return buckets.reverse().flat().slice(0, k);
  },
  'number-of-islands': (grid) => {
    let count = 0;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[0].length; c++) {
        if (!grid[r][c]) continue;
        count++;
        const todo = [[r, c]];
        while (todo.length) {
          const [y, x] = todo.pop()!;
          if (!grid[y]?.[x]) continue;
          grid[y][x] = 0;
          todo.push([y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]);
        }
      }
    }
    return count;
  },
  'coin-change': (coins, amount) => {
    const best = [0, ...Array(amount).fill(Infinity)];
    for (let a = 1; a <= amount; a++) {
      for (const c of coins) if (c <= a) best[a] = Math.min(best[a], best[a - c] + 1);
    }
    return best[amount] === Infinity ? -1 : best[amount];
  },
  'trapping-rain-water': (h) => {
    let [l, r, left, right, water] = [0, h.length - 1, 0, 0, 0];
    while (l < r) {
      if (h[l] < h[r]) {
        left = Math.max(left, h[l]);
        water += left - h[l++];
      } else {
        right = Math.max(right, h[r]);
        water += right - h[r--];
      }
    }
    return water;
  },
  'sliding-window-maximum': (nums, k) => {
    const queue: number[] = [];
    const out = [];
    let head = 0;
    for (let i = 0; i < nums.length; i++) {
      while (queue.length > head && nums[queue[queue.length - 1]] <= nums[i]) queue.pop();
      queue.push(i);
      if (queue[head] <= i - k) head++;
      if (i >= k - 1) out.push(nums[queue[head]]);
    }
    return out;
  },
  'largest-rectangle': (heights) => {
    const stack: number[] = [];
    let best = 0;
    for (let i = 0; i <= heights.length; i++) {
      while (stack.length && (heights[i] ?? 0) <= heights[stack[stack.length - 1]]) {
        const height = heights[stack.pop()!];
        best = Math.max(best, height * (i - (stack[stack.length - 1] ?? -1) - 1));
      }
      stack.push(i);
    }
    return best;
  },
  'longest-valid-parentheses': (s) => {
    const stack = [-1];
    let best = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') stack.push(i);
      else {
        stack.pop();
        if (stack.length) best = Math.max(best, i - stack[stack.length - 1]);
        else stack.push(i);
      }
    }
    return best;
  },
  'minimum-window': (s, t) => {
    const need = new Map();
    for (const c of t) need.set(c, (need.get(c) ?? 0) + 1);
    let missing = t.length;
    let start = 0;
    let best = '';
    for (let end = 0; end < s.length; end++) {
      if (need.has(s[end])) {
        if (need.get(s[end]) > 0) missing--;
        need.set(s[end], need.get(s[end]) - 1);
      }
      while (missing === 0) {
        if (!best || end - start + 1 < best.length) best = s.slice(start, end + 1);
        if (need.has(s[start])) {
          need.set(s[start], need.get(s[start]) + 1);
          if (need.get(s[start]) > 0) missing++;
        }
        start++;
      }
    }
    return best;
  },
  'first-missing-positive': (nums) => {
    for (let i = 0; i < nums.length; i++) {
      while (nums[i] > 0 && nums[i] <= nums.length && nums[nums[i] - 1] !== nums[i]) {
        const home = nums[i] - 1;
        [nums[i], nums[home]] = [nums[home], nums[i]];
      }
    }
    const i = nums.findIndex((n: number, at: number) => n !== at + 1);
    return i < 0 ? nums.length + 1 : i + 1;
  },
  'edit-distance': (from, to) => {
    let row = Array.from({ length: to.length + 1 }, (_, i) => i);
    for (let i = 1; i <= from.length; i++) {
      const next = [i];
      for (let j = 1; j <= to.length; j++) {
        next[j] =
          from[i - 1] === to[j - 1] ? row[j - 1] : 1 + Math.min(row[j - 1], row[j], next[j - 1]);
      }
      row = next;
    }
    return row[to.length];
  },
  'n-queens': (n) => {
    const [cols, down, up] = [new Set(), new Set(), new Set()];
    const place = (r: number): number => {
      if (r === n) return 1;
      let ways = 0;
      for (let c = 0; c < n; c++) {
        if (cols.has(c) || down.has(r - c) || up.has(r + c)) continue;
        (cols.add(c), down.add(r - c), up.add(r + c)); // eslint-disable-line
        ways += place(r + 1);
        (cols.delete(c), down.delete(r - c), up.delete(r + c)); // eslint-disable-line
      }
      return ways;
    };
    return place(0);
  },
  'word-ladder': (begin, end, words) => {
    const left = new Set<string>(words);
    let level: string[] = [begin];
    for (let steps = 1; level.length; steps++) {
      if (level.includes(end)) return steps;
      const next: string[] = [];
      for (const word of left) {
        const near = level.some((w) => [...w].filter((c, i) => c !== word[i]).length === 1);
        if (near) next.push(word);
      }
      for (const word of next) left.delete(word);
      level = next;
    }
    return 0;
  },
  'median-two-arrays': (a, b) => {
    if (a.length > b.length) [a, b] = [b, a];
    const half = (a.length + b.length + 1) >> 1;
    let [lo, hi] = [0, a.length];
    for (;;) {
      const i = (lo + hi) >> 1;
      const j = half - i;
      const [aLeft, aRight] = [a[i - 1] ?? -Infinity, a[i] ?? Infinity];
      const [bLeft, bRight] = [b[j - 1] ?? -Infinity, b[j] ?? Infinity];
      if (aLeft > bRight) hi = i - 1;
      else if (bLeft > aRight) lo = i + 1;
      else {
        const left = Math.max(aLeft, bLeft);
        return (a.length + b.length) % 2 ? left : (left + Math.min(aRight, bRight)) / 2;
      }
    }
  },
};

/** Common wrong answers. At least one test must fail for each. */
const MISTAKES: [id: string, mistake: string, code: Solution][] = [
  [
    'fizz-buzz',
    'checks 3 before 15',
    (n) =>
      Array.from({ length: n }, (_, i) => (++i % 3 === 0 ? 'Fizz' : i % 5 === 0 ? 'Buzz' : `${i}`)),
  ],
  [
    'fizz-buzz',
    'returns numbers',
    (n) =>
      Array.from({ length: n }, (_, i) =>
        ++i % 15 === 0 ? 'FizzBuzz' : i % 3 === 0 ? 'Fizz' : i % 5 === 0 ? 'Buzz' : i
      ),
  ],
  [
    'two-sum',
    'returns the values',
    (nums, t) => nums.filter((n: number) => nums.includes(t - n)).slice(0, 2),
  ],
  [
    'two-sum',
    'uses one number twice',
    (nums, t) => {
      for (let i = 0; i < nums.length; i++)
        for (let j = 0; j < nums.length; j++) if (nums[i] + nums[j] === t) return [i, j];
    },
  ],
  [
    'valid-palindrome',
    'keeps the symbols',
    (s) => s.toLowerCase() === [...s.toLowerCase()].reverse().join(''),
  ],
  [
    'valid-palindrome',
    'drops the digits',
    (s) => {
      const c = s.toLowerCase().replace(/[^a-z]/g, '');
      return c === [...c].reverse().join('');
    },
  ],
  [
    'valid-anagram',
    'ignores how often',
    (s, t) => [...new Set(s)].sort().join() === [...new Set(t)].sort().join(),
  ],
  ['move-zeroes', 'sorts', (nums) => [...nums].sort((a, b) => b - a)],
  ['best-time-stock', 'sells before it buys', (p) => Math.max(...p) - Math.min(...p)],
  [
    'valid-parentheses',
    'only counts',
    (s) => ['()', '[]', '{}'].every(([o, c]) => s.split(o).length === s.split(c).length),
  ],
  [
    'valid-parentheses',
    'forgets what stays open',
    (s) => {
      const m: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
      const st: string[] = [];
      for (const c of s)
        if (!m[c]) st.push(c);
        else if (st.pop() !== m[c]) return false;
      return true;
    },
  ],
  [
    'binary-search',
    'misses the last place',
    (nums, t) => {
      let lo = 0,
        hi = nums.length - 1;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (nums[m] === t) return m;
        if (nums[m] < t) lo = m + 1;
        else hi = m - 1;
      }
      return -1;
    },
  ],
  [
    'maximum-subarray',
    'starts at zero',
    (nums) => {
      let b = 0,
        h = 0;
      for (const n of nums) {
        h = Math.max(0, h + n);
        b = Math.max(b, h);
      }
      return b;
    },
  ],
  [
    'product-except-self',
    'divides',
    (nums) => {
      const p = nums.reduce((a: number, b: number) => a * b, 1);
      return nums.map((n: number) => p / n);
    },
  ],
  [
    'group-anagrams',
    'groups by the set of letters',
    (ws) => Object.values(Object.groupBy(ws as string[], (w) => [...new Set(w)].sort().join())),
  ],
  [
    'longest-substring',
    'moves the start backwards',
    (s) => {
      const l = new Map();
      let st = 0,
        b = 0;
      for (let i = 0; i < s.length; i++) {
        if (l.has(s[i])) st = l.get(s[i]) + 1;
        l.set(s[i], i);
        b = Math.max(b, i - st + 1);
      }
      return b;
    },
  ],
  [
    'merge-intervals',
    'takes the later end',
    (v) => {
      v.sort((a: number[], b: number[]) => a[0] - b[0]);
      const o = [v[0]];
      for (const [s, e] of v.slice(1)) {
        const l = o[o.length - 1];
        if (s <= l[1]) l[1] = e;
        else o.push([s, e]);
      }
      return o;
    },
  ],
  [
    'container-most-water',
    'only tries neighbours',
    (h) => Math.max(...h.slice(1).map((x: number, i: number) => Math.min(x, h[i]))),
  ],
  [
    'three-sum',
    'returns repeats',
    (n) => {
      const o = [];
      for (let i = 0; i < n.length; i++)
        for (let j = i + 1; j < n.length; j++)
          for (let k = j + 1; k < n.length; k++)
            if (n[i] + n[j] + n[k] === 0) o.push([n[i], n[j], n[k]]);
      return o;
    },
  ],
  [
    'top-k-frequent',
    'returns the largest numbers',
    (nums, k) => [...new Set(nums as number[])].sort((a, b) => b - a).slice(0, k),
  ],
  [
    'number-of-islands',
    'joins corners',
    (g) => {
      let n = 0;
      const go = (y: number, x: number) => {
        if (!g[y]?.[x]) return;
        g[y][x] = 0;
        for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) go(y + a, x + b);
      };
      g.forEach((r: number[], y: number) =>
        r.forEach((_, x) => {
          if (g[y][x]) {
            n++;
            go(y, x);
          }
        })
      );
      return n;
    },
  ],
  [
    'coin-change',
    'takes the biggest coin first',
    (cs, a) => {
      let n = 0;
      for (const c of [...cs].sort((x, y) => y - x)) {
        n += Math.floor(a / c);
        a %= c;
      }
      return a ? -1 : n;
    },
  ],
  [
    'trapping-rain-water',
    'only looks at the neighbours',
    (h) =>
      h.reduce(
        (s: number, x: number, i: number) =>
          s + Math.max(0, Math.min(h[i - 1] ?? 0, h[i + 1] ?? 0) - x),
        0
      ),
  ],
  ['largest-rectangle', 'uses a single bar', (h) => Math.max(...h.slice(0, 10))],
  [
    'longest-valid-parentheses',
    'counts pairs',
    (s) => {
      let o = 0,
        n = 0;
      for (const c of s)
        if (c === '(') o++;
        else if (o) {
          o--;
          n += 2;
        }
      return n;
    },
  ],
  [
    'minimum-window',
    'ignores how often',
    (s, t) => {
      let b = '';
      for (let i = 0; i < s.length; i++)
        for (let j = i + 1; j <= s.length; j++) {
          const p = s.slice(i, j);
          if ([...t].every((c) => p.includes(c)) && (!b || p.length < b.length)) b = p;
        }
      return b;
    },
  ],
  [
    'first-missing-positive',
    'skips repeats wrongly',
    (n) => {
      const s = [...n].filter((x) => x > 0).sort((a, b) => a - b);
      const i = s.findIndex((x, k) => x !== k + 1);
      return i < 0 ? s.length + 1 : i + 1;
    },
  ],
  [
    'edit-distance',
    'only compares places',
    (a, b) => {
      let n = Math.abs(a.length - b.length);
      for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) n++;
      return n;
    },
  ],
  [
    'n-queens',
    'forgets one diagonal',
    (n) => {
      const go = (r: number, p: number[]): number => {
        if (r === n) return 1;
        let w = 0;
        for (let c = 0; c < n; c++)
          if (!p.some((x, i) => x === c || x - c === i - r)) w += go(r + 1, [...p, c]);
        return w;
      };
      return go(0, []);
    },
  ],
  [
    'word-ladder',
    'counts steps, not words',
    (b, e, w) => {
      const n = SOLUTIONS['word-ladder'](b, e, w) as number;
      return n && n - 1;
    },
  ],
  [
    'median-two-arrays',
    'never averages',
    (a, b) => {
      const m = [...a, ...b].sort((x, y) => x - y);
      return m[m.length >> 1];
    },
  ],
];

interface Reply {
  fatalError?: string;
  results: { passed: boolean; input: string; expected: string; actual: string }[];
}

/** Runs a solution exactly as the browser does, through the code of the worker. */
function run(problem: Problem, solution: Solution) {
  let reply!: Reply;
  const self = {
    onmessage: (() => {}) as (event: unknown) => void,
    postMessage: (data: Reply) => (reply = data),
  };
  new Function('self', WORKER_SOURCE)(self);
  const helpers = `const SOLUTIONS = { 'word-ladder': ${SOLUTIONS['word-ladder']} };`;
  self.onmessage({
    data: {
      code: `${helpers} const ${problem.functionName} = ${solution};`,
      functionName: problem.functionName,
      tests: prepareTests(problem.tests),
      compare: problem.compare,
    },
  });
  assert.equal(reply.fatalError, undefined);
  return reply.results;
}

test('there are ten problems of each difficulty, in order, with different IDs', () => {
  for (const d of DIFFICULTIES) assert.equal(problemsOf(d).length, 10, d);
  assert.deepEqual(PROBLEMS, DIFFICULTIES.flatMap(problemsOf));
  assert.equal(new Set(PROBLEMS.map((p) => p.id)).size, 30);
  assert.equal(new Set(PROBLEMS.map((p) => p.title)).size, 30);
});

for (const problem of PROBLEMS) {
  test(`${problem.id}: a correct solution passes every test, quickly`, () => {
    const start = Date.now();
    const failed = run(problem, SOLUTIONS[problem.id]).filter((r) => !r.passed);
    assert.deepEqual(failed, []);
    assert.ok(Date.now() - start < 1500, 'too slow');
  });

  test(`${problem.id}: the text is complete, and its examples are true`, () => {
    const { starterCode, functionName, examples, constraints, description, challenge } = problem;
    const parameters = /^function (\w+)\(([^)]*)\) \{\n {2}\n\}\n$/.exec(starterCode);
    assert.equal(parameters?.[1], functionName);
    assert.ok(problem.tests.length >= 4 && examples.length >= 2 && constraints.length >= 1);
    assert.ok(description.length > 60 && challenge.length > 20);
    for (const { input, output } of examples) {
      const names: string[] = parameters![2].split(', ');
      const values = input.split(/(?:^|, )(\w+) = /).slice(1);
      assert.deepEqual(
        values.filter((_, i) => i % 2 === 0),
        names,
        input
      );
      if (output.includes('...')) continue;
      const args = values.filter((_, i) => i % 2 === 1).map((v) => JSON.parse(v));
      const example = { ...problem, tests: [{ args, expected: JSON.parse(output) }] };
      assert.equal(run(example, SOLUTIONS[problem.id])[0].passed, true, input);
    }
  });
}

for (const [id, mistake, code] of MISTAKES) {
  test(`${id}: the tests catch a solution that ${mistake}`, () => {
    const problem = PROBLEMS.find((p) => p.id === id)!;
    // Only the small tests: the big ones are there to stop slow solutions.
    const small = { ...problem, tests: problem.tests.filter((t) => !('make' in t)) };
    assert.ok(run(small, code).some((r) => !r.passed));
  });
}

test('big inputs are shown by their label, and long values are cut', () => {
  const problem = PROBLEMS.find((p) => p.id === 'sliding-window-maximum')!;
  const big = run(problem, SOLUTIONS[problem.id]).at(-1)!;
  assert.equal(big.input, '200,000 numbers going down, k = 100,000');
  assert.ok(big.expected.length <= 160 && big.actual.length <= 160);

  const tooLong = run(problem, (nums) => nums).at(-1)!;
  assert.equal(tooLong.actual, 'a list of 200000 values, not 100001');
  const oneWrong = run(problem, (nums, k) =>
    Array.from({ length: nums.length - k + 1 }, (_, i) => (i === 500 ? 7 : -i))
  ).at(-1)!;
  assert.equal(oneWrong.actual, '7 at index 500, where -500 belongs');
});

test('the mentor has notes for exactly these problems', () => {
  const notes = readFileSync(new URL('../../../agent/src/problems.py', import.meta.url), 'utf8');
  const ids = [...notes.matchAll(/^ +id="([\w-]+)",$/gm)].map((m) => m[1]);
  assert.deepEqual(
    ids,
    PROBLEMS.map((p) => p.id)
  );
});
