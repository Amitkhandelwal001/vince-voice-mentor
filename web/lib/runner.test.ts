import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type RunSummary, WORKER_SOURCE } from './runner.ts';

/** Runs one test on `code`, as the worker does it. */
function run(code: string, expected: unknown) {
  let reply!: Partial<RunSummary>;
  const self = {
    onmessage: (() => {}) as (event: unknown) => void,
    postMessage: (data: Partial<RunSummary>) => (reply = data),
  };
  new Function('self', WORKER_SOURCE)(self);
  self.onmessage({
    data: { code, functionName: 'f', tests: [{ args: [], expected }], compare: 'exact' },
  });
  return { ...reply.results?.[0], fatalError: reply.fatalError };
}

test('the order of an object’s fields makes no difference', () => {
  const code = 'function f() { return [{ age: 3, name: { last: "b", first: "a" } }]; }';
  assert.equal(run(code, [{ name: { first: 'a', last: 'b' }, age: 3 }]).passed, true);
  assert.equal(run(code, [{ name: { first: 'a', last: 'c' }, age: 3 }]).passed, false);
  assert.equal(run(code, [{ name: { first: 'a', last: 'b' } }]).passed, false);
});
test('the order of a list does', () => {
  assert.equal(run('const f = () => [1, 2];', [2, 1]).passed, false);
});
test('a value that JSON can’t hold is a wrong answer, not a crash', () => {
  assert.equal(run('function f() { const a = {}; a.a = a; return a; }', { a: 1 }).passed, false);
  assert.equal(run('const f = () => 1n;', { a: 1 }).passed, false);
});
test('cuts long error messages', () => {
  const long = 'throw new Error("x".repeat(50000));';
  assert.ok(run(`function f() { ${long} }`, 1).error!.length <= 300);
  assert.ok(run(long, 1).fatalError!.length <= 330);
});
