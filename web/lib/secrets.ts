/**
 * Finds passwords, keys and tokens in code, so they are never sent anywhere. The browser
 * runs this before it sends anything, and the server runs it again. It can't find every
 * secret, so the page also asks the student to remove them.
 */
export interface SecretFinding {
  line: number;
  /** What it looks like, for a sentence such as "line 4 looks like an AWS key". */
  kind: string;
  /** True for formats that only real keys have. The rest may be a false alarm. */
  certain: boolean;
}

const KNOWN_FORMATS: [kind: string, pattern: RegExp][] = [
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY/],
  ['an AWS key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['a GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,})/],
  ['a GitLab token', /\bglpat-[\w-]{20,}/],
  ['an AI provider key', /\b(?:sk-[\w-]{20,}|hf_[A-Za-z0-9]{30,}|gsk_[A-Za-z0-9]{30,})/],
  ['a secret key', /\b(?:[sr]k_(?:live|test)_[A-Za-z0-9]{10,}|whsec_[\w+/=]{16,})/],
  ['a Google key', /\b(?:AIza[\w-]{35}|GOCSPX-[\w-]{20,})/],
  ['a Slack token', /\bxox[abeprs]-[\w-]{10,}|hooks\.slack\.com\/services\/\w+\/\w+\/\w+/],
  ['an npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['a SendGrid key', /\bSG\.[\w-]{16,}\.[\w-]{16,}/],
  ['a Telegram bot token', /\b\d{8,10}:[\w-]{35}\b/],
  ['a login token', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/],
];

const URL_WITH_PASSWORD = /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@'"`]*:([^\s@'"`/]{3,})@/i;
const NAMED_VALUE =
  /(?:passw(?:or)?d|passphrase|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|credential)\w*["'`]?\s*(?::|=>|=)\s*(["'`])([^"'`\s]{8,})\1/i;
const ENV_LINE =
  /^\s*(?:export\s+)?[A-Z][A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PASS|KEY)[A-Z0-9_]*\s*=\s*([^\s"'`#]{8,})/;
const LONG_STRING = /["'`]([A-Za-z0-9+/_=-]{32,})["'`]/g;

/** Values that people write in examples, and references to a value kept elsewhere. */
const PLACEHOLDER =
  /^(?:x+|\*+|\.+)$|\$\{|\{\{|^<|^\$|process\.env|os\.environ|getenv|your|example|placeholder|changeme|change_me|dummy|sample|redacted|removed|^password$|^postgres$|^secret$|^token$/i;

function bitsPerCharacter(text: string): number {
  const counts = new Map<string, number>();
  for (const char of text) counts.set(char, (counts.get(char) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values())
    bits -= (count / text.length) * Math.log2(count / text.length);
  return bits;
}

const looksRandom = (text: string) =>
  /\d/.test(text) && /[a-z]/i.test(text) && bitsPerCharacter(text) > 3.6;

function checkLine(text: string): Omit<SecretFinding, 'line'> | null {
  for (const [kind, pattern] of KNOWN_FORMATS) {
    if (pattern.test(text)) return { kind, certain: true };
  }
  const password = URL_WITH_PASSWORD.exec(text)?.[1];
  if (password && !PLACEHOLDER.test(password)) {
    return { kind: 'an address with a password', certain: true };
  }
  const named = NAMED_VALUE.exec(text)?.[2] ?? ENV_LINE.exec(text)?.[1];
  if (named && !PLACEHOLDER.test(named)) return { kind: 'a password or key', certain: false };
  for (const [, value] of text.matchAll(LONG_STRING)) {
    if (!PLACEHOLDER.test(value) && looksRandom(value)) return { kind: 'a key', certain: false };
  }
  return null;
}

/** One finding per line at most. The secret itself is never part of the answer. */
export function findSecrets(code: string): SecretFinding[] {
  return code.split('\n').flatMap((text, i) => {
    // Very long lines are bundled or generated code: a slice is enough to judge them.
    const found = checkLine(text.slice(0, 2000));
    return found ? [{ line: i + 1, ...found }] : [];
  });
}
