import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REDIRECT, createGuard, refuseLine } from './guard.ts';

const EMPTY = 'function twoSum(nums, target) {\n  \n}';
const STUDENT = [
  'function twoSum(nums, target) {',
  '  for (let i = 0; i <= nums.length; i++) {',
  '    if (nums[i] + nums[i] === target) return [i, i];',
  '  }',
  '}',
].join('\n');

/** Sends an answer through in small pieces, as a model does. */
function read(answer: string, code = STUDENT, suggested = '', size = 5): string {
  const guard = createGuard(code);
  if (suggested) guard.giveLine(suggested);
  let out = '';
  for (let i = 0; i < answer.length && !guard.stopped; i += size) {
    out += guard.push(answer.slice(i, i + size));
  }
  return out + guard.end();
}

test('hints pass, word for word', () => {
  const hints = [
    'Start by thinking about one number at a time. If the current number is `2`, what do you need?',
    'On line 2, `i <= nums.length` lets `i` go past the end. What should the last index be?',
    'With `nums = [3, 3], target = 6` your code returns `[0, 0]`. Is that allowed?',
    'You could look for `target - nums[i]` among the numbers that you have seen.',
    'If the list is empty, return `0`. What does `return -1` mean here?',
    'Your line `for (let i = 0; i <= nums.length; i++)` runs once too often!',
    'A `for` loop, a `while` loop or `for...of`: which one fits here?',
    'Check `seen.has(x)` first. That takes O(1) time.',
    'For each value, let the map remember its index; then move on to the next one.',
    'I can’t share that. While (or if) you are stuck, ask me about line 3.',
    'If (and only if) the two indices differ, the pair is valid.',
    'Is `x === y` true for `NaN`? Try it.',
    'Two parts.\n\nThe second one is `left < right`.',
    'Set `total = 0` before the loop, and think about when it changes.',
  ];
  for (const hint of hints) {
    for (const size of [1, 5, 500]) assert.equal(read(hint, STUDENT, '', size), hint);
  }
});

test('solutions don’t pass, however they are dressed up', () => {
  const solutions = [
    '```js\nfunction twoSum(a, t) {}\n```',
    'const seen = new Map();\nfor (let i = 0; i < nums.length; i++) {\n  seen.set(nums[i], i);\n}',
    'Write `const seen = new Map();` first.',
    'Then `for (const n of nums)` goes over all of them.',
    'Use `if (seen.has(need)) return [seen.get(need), i]` in the loop.',
    'The last step is `return [seen.get(need), i]`.',
    'It is `nums.map((n, i) => [n, i])` and then a sort.',
    'You need `need = target - nums[i]` here.',
    'Type const seen = new Map(); on line 2, then for (let i = 0; i < n; i++) { on line 3.',
    'def two_sum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):',
    'In Python: `seen = {}; result = []; index = n`',
    'if (seen.has(need)) return [seen.get(need), i];',
    'return [seen.get(target - nums[i]), i];',
    'Try `Object.entries(nums).filter(function (pair) { return pair[1] + pair[0] })` here.',
    'Never closed: `const seen = new Map()',
  ];
  for (const solution of solutions) {
    const answer = read(solution);
    assert.ok(answer.endsWith(REDIRECT), `got through: ${answer}`);
    assert.doesNotMatch(answer, /new Map|seen\.|=>|def |target - nums/);
  }
});

test('what came before the code is kept, and nothing comes after it', () => {
  const answer = read('Good idea. Now type `const a = b + c;` there. Then `return a + b;`.');
  assert.equal(answer, `Good idea. ${REDIRECT}`);
});

test('the mentor may talk about the line that it has just suggested', () => {
  const answer = 'The line `const seen = new Map();` makes a memory. What goes into it?';
  assert.equal(read(answer, STUDENT, '  const seen = new Map();'), answer);
  assert.ok(read(answer).endsWith(REDIRECT));
});

test('one short statement may be suggested', () => {
  const lines = [
    '  const seen = new Map();',
    'for (let i = 0; i < nums.length; i++) {',
    '  if (seen.has(need)) return [seen.get(need), i];',
    'const { a, b } = point;',
    'let text = "a; b";',
    'for n in nums:',
    'return 0;',
  ];
  for (const line of lines) assert.equal(refuseLine(line, EMPTY), null, line);
  assert.equal(refuseLine('return best;', STUDENT), null);
});

test('a whole solution on one line may not', () => {
  const lines = [
    'const a = 1; const b = 2;',
    'for (let i = 0; i < n; i++) { total += i; }',
    'for (let i = 0; i < n; i++) total += i; return total;',
    'const twoSum = (a, t) => { return a; }',
    'function f(a) { return a.length }',
    `const x = ${'a + '.repeat(40)}b;`,
    'return new Set(nums).size !== nums.length;',
  ];
  for (const line of lines) assert.notEqual(refuseLine(line, EMPTY), null, line);
});

test('a row of backslashes doesn’t block the server', () => {
  const start = Date.now();
  createGuard(EMPTY).push(`Look at \`"${'\\'.repeat(2000)}\` here. `);
  refuseLine(`x = '${'\\'.repeat(90)}`, EMPTY);
  assert.ok(Date.now() - start < 200);
});
