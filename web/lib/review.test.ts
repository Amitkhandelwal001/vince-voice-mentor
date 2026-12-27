import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseReview } from './review-model.ts';
import { guessLanguage, toRunnableScript } from './review.ts';

const check = { good: true, note: 'ok' };
const GOOD = {
  is_code: true,
  summary: 'Adds numbers.',
  behaviours: [{ what: 'Adds', works: true, why: '', line: null }],
  problems: [],
  optimization: { speed: check, memory: check, repetition: check, simplicity: check },
  test_function: 'add',
  tests: [{ name: 'small', args_json: '[1,2]', expected_json: '3' }],
};
const parse = (change: object) => {
  const review = parseReview({ ...GOOD, ...change }, 10);
  assert.ok(review && review !== 'not-code');
  return review;
};

test('reads a complete answer', () => {
  assert.deepEqual(parse({}).tests, {
    functionName: 'add',
    cases: [{ name: 'small', args: [1, 2], expected: 3 }],
  });
});
test('refuses an answer with missing parts', () => {
  for (const change of [{ summary: '' }, { behaviours: [] }, { optimization: null }]) {
    assert.equal(parseReview({ ...GOOD, ...change }, 10), null);
  }
  assert.equal(parseReview('text', 10), null);
  assert.equal(parseReview({ ...GOOD, is_code: false }, 10), 'not-code');
});
test('drops lines that the code doesn’t have, and puts serious problems first', () => {
  const problem = { detail: '', hint: '' };
  const { problems } = parse({
    problems: [
      { ...problem, title: 'a', severity: 'small', line: 99 },
      { ...problem, title: 'b', severity: 'serious', line: 3 },
      { ...problem, title: '', severity: 'serious', line: 1 },
    ],
  });
  assert.deepEqual(
    problems.map(({ title, line }) => [title, line]),
    [
      ['b', 3],
      ['a', null],
    ]
  );
});
test('never lets a function name carry code', () => {
  for (const name of ['add;alert(1)', 'a.b', 'fetch("x")', '', null, 'a b']) {
    assert.equal(parse({ test_function: name }).tests, null);
  }
});
test('drops tests that are not JSON', () => {
  const tests = [
    { name: 'x', args_json: '[1', expected_json: '1' },
    { name: 'y', args_json: '5', expected_json: '1' },
  ];
  assert.equal(parse({ tests }).tests, null);
});
test('makes module code runnable, and gives up on imports', () => {
  const run = (code: string, name: string) =>
    new Function(`${toRunnableScript(code)}\n;return ${name}(2)`)();
  assert.equal(run('export function f(n) { return n * 2; }', 'f'), 4);
  assert.equal(run('export default function f(n) { return n * 2; }', 'f'), 4);
  assert.equal(run('const f = (n) => n * 2;\nexport default f;', 'f'), 4);
  assert.equal(run('const f = (n) => n * 2;\nexport { f };', 'f'), 4);
  assert.equal(run('function f(n) { return n * 2; }\nmodule.exports = { f };', 'f'), 4);
  assert.equal(toRunnableScript('import x from "y";\nfunction f() {}'), null);
  assert.equal(toRunnableScript('const fs = require("fs");'), null);
});
test('keeps the line numbers when it makes code runnable', () => {
  const code = 'function f() {}\n\nexport default f;\n\nfunction g() {}\n';
  assert.equal(toRunnableScript(code)?.split('\n').length, code.split('\n').length);
});
test('guesses the language', () => {
  const samples = {
    javascript: 'const add = (a, b) => a + b;',
    typescript: 'function add(a: number, b: number) { return a + b; }',
    python: 'def add(a, b):\n    return a + b',
    java: 'public class Main { }',
    cpp: '#include <iostream>\nint main() {}',
    c: '#include <stdio.h>\nint main() {}',
    go: 'package main\nfunc main() {}',
    rust: 'fn main() { let mut x = 1; }',
    php: '<?php echo 1;',
    sql: 'SELECT name FROM users WHERE id = 1',
    html: '<html><body></body></html>',
    css: '.card { color: red; }',
    ruby: 'def add(a, b)\n  a + b\nend',
  };
  for (const [language, code] of Object.entries(samples))
    assert.equal(guessLanguage(code), language);
  assert.equal(guessLanguage('class Cart\n  def total\n    1\n  end\nend'), 'ruby');
});
test('guesses quickly, however much is pasted', () => {
  const start = Date.now();
  guessLanguage(Array.from({ length: 20_000 }, (_, i) => `def v${i} = load(${i})`).join('\n'));
  guessLanguage('plain words without any code in them\n'.repeat(20_000));
  assert.ok(Date.now() - start < 300);
});
