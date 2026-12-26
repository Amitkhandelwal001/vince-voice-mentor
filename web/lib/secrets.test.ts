import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findSecrets } from './secrets.ts';

// Every key here is made up, and put together from parts, so that no tool that looks for
// leaked keys mistakes this file for a leak.
const letters = 'aB3dE5gH7jK9mN1pQ3sT5vW7yZ9bC1eF3hJ5kL7n';
const CERTAIN = {
  'private key': ['-----BEGIN RSA', 'PRIVATE KEY-----'].join(' '),
  aws: `const id = "${'AKIA' + 'QWERTYUIOPASDFGH'}"`,
  github: `token: ${'ghp' + '_' + letters.slice(0, 36)}`,
  openai: `new OpenAI({ apiKey: "${'sk' + '-proj-' + letters}" })`,
  stripe: `stripe("${'sk' + '_live_' + letters.slice(0, 24)}")`,
  clerk: `CLERK=${'sk' + '_test_' + letters.slice(0, 24)}`,
  google: `key=${'AI' + 'za' + letters.slice(0, 35)}`,
  slack: `"${'xox' + 'b-123456789012-' + letters.slice(0, 20)}"`,
  jwt: `Bearer ${'ey' + 'JhbGciOiJIUzI1'}.${'ey' + 'JzdWIiOiIxMjM0'}.${letters.slice(0, 20)}`,
  'database address': `connect("postgres://admin:${'h7Kp2' + 'xQz9'}@db.host.io/app")`,
};
const POSSIBLE = {
  password: `const password = "Tr0ub4dor&3xyz";`,
  python: `API_KEY = 'q8w7e6r5t4y3u2i1'`,
  json: `"clientSecret": "9f8e7d6c5b4a3f2e"`,
  'env file': `AGENT_SHARED_SECRET=0123456789abcdef0123456789abcdef`,
  'long random string': `sign("${'9a8b7c6d5e4f' + '3a2b1c0d9e8f7a6b5c4d'}")`,
};
const HARMLESS = [
  'const apiKey = process.env.API_KEY;',
  'password = os.environ["DB_PASSWORD"]',
  'const token = "your-token-here";',
  'API_KEY=<paste your key>',
  'postgres://postgres:postgres@localhost:5432/app',
  'const url = `https://${user}:${password}@example.com`;',
  'if (password.length < 8) throw new Error("password too short");',
  'function getToken(secret) { return hash(secret); }',
  'const tokens = text.split(" ");',
  'import { something } from "@scope/a-very-long-package-name/with/a/path";',
  'const alphabet = "abcdefghijklmnopqrstuvwxyzabcdefghijklmnop";',
  'const className = "flex items-center justify-between rounded-md px-4";',
  'return nums[i] + nums[j] === target;',
];

for (const [name, line] of Object.entries(CERTAIN)) {
  test(`stops a real format: ${name}`, () => {
    assert.deepEqual(
      findSecrets(`const a = 1;\n${line}`).map(({ line, certain }) => ({ line, certain })),
      [{ line: 2, certain: true }]
    );
  });
}
for (const [name, line] of Object.entries(POSSIBLE)) {
  test(`asks about: ${name}`, () => {
    assert.equal(findSecrets(line)[0]?.certain, false);
  });
}
for (const line of HARMLESS) {
  test(`leaves alone: ${line.slice(0, 50)}`, () => assert.deepEqual(findSecrets(line), []));
}
test('never repeats the secret', () => {
  assert.ok(!JSON.stringify(findSecrets(CERTAIN.stripe)).includes(letters.slice(0, 10)));
});
test('stays fast on one huge line', () => {
  const start = Date.now();
  findSecrets('a1:'.repeat(200_000));
  assert.ok(Date.now() - start < 200);
});
