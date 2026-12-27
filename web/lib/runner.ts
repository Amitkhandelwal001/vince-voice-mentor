import type { Problem } from './problems';

/** The tests as the worker needs them, with the big inputs made. */
export const prepareTests = (tests: Problem['tests']) =>
  tests.map((t) => ('make' in t ? { label: t.label, ...t.make() } : t));

export interface TestResult {
  index: number;
  passed: boolean;
  input: string;
  expected: string;
  actual: string;
  error?: string;
}

export interface RunSummary {
  passed: number;
  total: number;
  results: TestResult[];
  /** Set when the code could not run at all (syntax error, timeout, missing function). */
  fatalError?: string;
}

const TIMEOUT_MS = 3000;

// The worker runs the code on its own thread, so an infinite loop can't freeze the page.
export const WORKER_SOURCE = `
self.onmessage = (e) => {
  const { code, functionName, tests, compare } = e.data;
  const fmt = (v) => { try { return JSON.stringify(v); } catch { return String(v); } };
  // For comparing: {a, b} and {b, a} are the same object.
  const sorted = (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]])) : v;
  const same = (a, b) => { if (fmt(a) === fmt(b)) return true; try { return JSON.stringify(a, sorted) === JSON.stringify(b, sorted); } catch { return false; } };
  const messageOf = (err) => { const s = err && err.message ? String(err.message) : String(err); return s.length > 300 ? s.slice(0, 297) + '…' : s; };
  // Long values are cut for the screen only: the comparison uses all of them.
  const show = (v) => { const s = fmt(v); return s && s.length > 160 ? s.slice(0, 157) + '…' : s; };
  // Two long lists can look the same after the cut. Then say where they differ.
  const showActual = (v, expected) => {
    if (show(v) !== show(expected) || !Array.isArray(v) || !Array.isArray(expected)) return show(v);
    if (v.length !== expected.length) return 'a list of ' + v.length + ' values, not ' + expected.length;
    const i = expected.findIndex((x, k) => !same(x, v[k]));
    return i < 0 ? show(v) : show(v[i]) + ' at index ' + i + ', where ' + show(expected[i]) + ' belongs';
  };
  const byText = (a, b) => { const x = fmt(a), y = fmt(b); return x < y ? -1 : x > y ? 1 : 0; };
  const norm = (v) => {
    if (!Array.isArray(v)) return v;
    if (compare === 'sortedArray') return [...v].sort((a, b) => a - b);
    if (compare === 'anyOrder') return [...v].sort(byText);
    if (compare === 'anyOrderDeep') return v.map((x) => (Array.isArray(x) ? [...x].sort(byText) : x)).sort(byText);
    return v;
  };
  let fn;
  try {
    fn = new Function(code + '\\n;return typeof ' + functionName + " === 'function' ? " + functionName + ' : undefined;')();
  } catch (err) {
    self.postMessage({ fatalError: 'Code does not compile: ' + messageOf(err) });
    return;
  }
  if (typeof fn !== 'function') {
    self.postMessage({ fatalError: 'Function ' + functionName + ' was not found. Keep the original function name.' });
    return;
  }
  const results = tests.map((t, index) => {
    const input = t.label ?? t.args.map(show).join(', ');
    try {
      const args = JSON.parse(JSON.stringify(t.args));
      const actual = fn(...args);
      const passed = same(norm(actual), norm(t.expected));
      return { index, passed, input, expected: show(t.expected), actual: actual === undefined ? 'undefined' : passed ? show(actual) : showActual(actual, t.expected) };
    } catch (err) {
      return { index, passed: false, input, expected: show(t.expected), actual: 'error', error: messageOf(err) };
    }
  });
  self.postMessage({ results });
};
`;

/**
 * The page that starts the worker. The code may come from anywhere, so this frame has no
 * origin of its own (sandbox) and no network (its policy, which the worker inherits):
 * the code can't reach the internet, our API or the student's session.
 */
const FRAME_SOURCE = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:">
<script>
  onmessage = (e) => {
    if (e.source !== parent) return;
    const worker = new Worker(URL.createObjectURL(new Blob([e.data.source], { type: 'text/javascript' })));
    const reply = (data) => parent.postMessage({ run: e.data.run, data }, '*');
    worker.onmessage = (m) => reply(m.data);
    worker.onerror = (m) => { m.preventDefault(); reply({ fatalError: m.message || 'Worker error' }); };
    worker.postMessage(e.data.job);
  };
  parent.postMessage({ ready: true }, '*');
</script>`;

/** What running a set of tests needs. Every practice problem has it. */
export type TestSet = Pick<Problem, 'functionName' | 'tests' | 'compare'>;

export function runTests(problem: TestSet, code: string): Promise<RunSummary> {
  return new Promise((resolve) => {
    const total = problem.tests.length;
    const run = crypto.randomUUID();
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.hidden = true;
    frame.srcdoc = FRAME_SOURCE;

    const finish = (summary: RunSummary) => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      // Removing the frame also stops its worker.
      frame.remove();
      resolve(summary);
    };

    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow) return;
      if (e.data?.ready) {
        const job = {
          code,
          functionName: problem.functionName,
          tests: prepareTests(problem.tests),
          compare: problem.compare,
        };
        frame.contentWindow?.postMessage({ run, source: WORKER_SOURCE, job }, '*');
        return;
      }
      if (e.data?.run !== run) return;
      const { results = [], fatalError } = e.data.data as {
        results?: TestResult[];
        fatalError?: string;
      };
      finish({ total, passed: results.filter((r) => r.passed).length, results, fatalError });
    };

    const timer = setTimeout(() => {
      finish({
        total,
        passed: 0,
        results: [],
        fatalError: `Stopped after ${TIMEOUT_MS / 1000} seconds. Either there is an infinite loop, or the code is too slow for the biggest test.`,
      });
    }, TIMEOUT_MS);

    window.addEventListener('message', onMessage);
    document.body.append(frame);
  });
}
