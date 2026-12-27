// Checks the settings of the live site before you deploy: `pnpm deploy:check`.
// It reads .env.deploy, connects to each service, and never prints a value.
import { RoomServiceClient } from 'livekit-server-sdk';
import { readdirSync } from 'node:fs';
import pg from 'pg';

const FILE = process.env.ENV_FILE ?? '.env.deploy';
// Start clean, so a variable that is set in the terminal can't hide a missing one.
const NAMES = [
  'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
  'CLERK_SECRET_KEY',
  'DATABASE_URL',
  'DATABASE_URL_UNPOOLED',
  'LIVEKIT_URL',
  'LIVEKIT_API_KEY',
  'LIVEKIT_API_SECRET',
  'AGENT_NAME',
  'AGENT_SHARED_SECRET',
  'OPENAI_API_KEY',
];
const OPTIONAL = ['AUTHORIZED_ORIGINS', 'OPENAI_MODEL'];
for (const name of [...NAMES, ...OPTIONAL]) delete process.env[name];
try {
  process.loadEnvFile(FILE);
} catch {
  console.error(`${FILE} is missing. Copy .env.deploy.example to it and fill it in.`);
  process.exit(1);
}
const env = process.env;

let failed = 0;
async function check(name, test) {
  let problem;
  try {
    problem = await test();
  } catch (error) {
    // A connection error can hold the address, so only its code is shown.
    problem = `could not connect (${error.code ?? error.status ?? error.name})`;
  }
  if (problem) failed++;
  console.log(problem ? `✗ ${name}: ${problem}` : `✓ ${name}`);
}
const getJson = async (url, options) => {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10_000) });
  return {
    ok: response.ok,
    status: response.status,
    body: await response.json().catch(() => null),
  };
};

await check('Every value is filled in', () => {
  const empty = NAMES.filter((name) => !env[name]);
  return empty.length > 0 && `empty: ${empty.join(', ')}`;
});

const isDemo = env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_');
if (isDemo) console.log('Development keys of Clerk: fine for a demo with up to 100 users.');

await check('Both Clerk keys are of one kind, and from the same application', async () => {
  const publishable = env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';
  const secret = env.CLERK_SECRET_KEY ?? '';
  const kind = isDemo ? 'test' : 'live';
  if (!publishable.startsWith(`pk_${kind}_`)) return 'the publishable key must start with pk_live_';
  if (!secret.startsWith(`sk_${kind}_`)) return `the secret key must start with sk_${kind}_`;
  const host = Buffer.from(publishable.slice(8), 'base64').toString().replace(/\$$/, '');
  const [own, api] = await Promise.all([
    getJson(`https://${host}/.well-known/jwks.json`),
    getJson('https://api.clerk.com/v1/jwks', { headers: { Authorization: `Bearer ${secret}` } }),
  ]);
  if (!api.ok) return 'Clerk refused the secret key';
  if (!own.ok) return 'the Clerk domain doesn’t answer yet. Check its DNS records in Clerk';
  if (own.body?.keys?.[0]?.kid !== api.body?.keys?.[0]?.kid) return 'the two keys don’t match';
});

await check('The site’s address is complete', () => {
  if (isDemo && !env.AUTHORIZED_ORIGINS) return;
  const bad = (env.AUTHORIZED_ORIGINS ?? '').split(',').filter((origin) => {
    const url = URL.canParse(origin.trim()) ? new URL(origin.trim()) : null;
    return url?.protocol !== 'https:' || url.origin !== origin.trim();
  });
  return bad.length > 0 && 'write it like https://example.com, with no slash at the end';
});

const migrations = readdirSync('prisma/migrations', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
for (const [name, label] of [
  ['DATABASE_URL_UNPOOLED', 'The database answers, and its tables are up to date'],
  ['DATABASE_URL', 'The site’s own database address works, and is the same database'],
]) {
  await check(label, async () => {
    if (!env[name]) return `${name} is empty`;
    if (/@(localhost|127\.0\.0\.1)[:/]/.test(env[name])) return `${name} is on this computer`;
    if (name === 'DATABASE_URL_UNPOOLED' && /-pooler\./.test(env[name])) {
      return 'this is the pooled address: use the direct one';
    }
    const db = new pg.Client({ connectionString: env[name], connectionTimeoutMillis: 10_000 });
    await db.connect();
    try {
      const { rows } = await db.query("SELECT to_regclass('_prisma_migrations') AS found");
      if (!rows[0].found) return 'it has no tables yet. Run: pnpm db:deploy:live';
      const done = await db.query(
        'SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL'
      );
      const names = new Set(done.rows.map((row) => row.migration_name));
      const waiting = migrations.filter((migration) => !names.has(migration));
      if (waiting.length > 0) return `${waiting.length} migration(s) to run: pnpm db:deploy:live`;
    } finally {
      await db.end();
    }
  });
}

await check('LiveKit accepts the keys', async () => {
  if (!/^wss:\/\//.test(env.LIVEKIT_URL ?? '')) return 'LIVEKIT_URL must start with wss://';
  const url = env.LIVEKIT_URL.replace(/^wss/, 'https');
  await new RoomServiceClient(url, env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET).listRooms();
});

await check('OpenAI accepts the key for the text chat', async () => {
  const { ok, status } = await getJson('https://api.openai.com/v1/models', {
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
  });
  if (!ok) return `OpenAI refused the key (${status})`;
});

await check('The agent’s secret is long enough, and not the one for development', () => {
  const secret = env.AGENT_SHARED_SECRET ?? '';
  if (secret.length < 32) return 'make one with: openssl rand -hex 32';
  delete env.AGENT_SHARED_SECRET;
  try {
    process.loadEnvFile('.env.local');
  } catch {
    return;
  }
  if (env.AGENT_SHARED_SECRET === secret) return 'make a new one with: openssl rand -hex 32';
});

console.log(failed ? `\n${failed} to fix` : '\nReady to deploy');
process.exitCode = failed ? 1 : 0;
