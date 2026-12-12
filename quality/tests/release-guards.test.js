/* Exercise release validators with real cryptographic inputs and isolated migration inventories. */
const assert = require('assert');
const { createECDH } = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

const run = (file, args, cwd = root) => spawnSync(process.execPath, [path.join(root, file), ...args], {
  cwd, encoding: 'utf8', env: { ...process.env }
});

test('VAPID validator accepts a genuine P-256 public key and safely permits an unset key', () => {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  const publicKey = ecdh.getPublicKey('base64url');
  const valid = run('tools/check-vapid-public-key.mjs', [publicKey]);
  assert.strictEqual(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, /P-256, 65 bytes/);
  const empty = run('tools/check-vapid-public-key.mjs', ['']);
  assert.strictEqual(empty.status, 0, empty.stderr);
  assert.match(empty.stdout, /Web Push stays disabled/);
});

test('VAPID validator rejects malformed base64url and a non-curve point', () => {
  const malformed = run('tools/check-vapid-public-key.mjs', ['not-valid$']);
  assert.strictEqual(malformed.status, 1);
  assert.match(malformed.stderr, /base64url/);
  const invalidPoint = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 0)]).toString('base64url');
  const point = run('tools/check-vapid-public-key.mjs', [invalidPoint]);
  assert.strictEqual(point.status, 1);
  assert.match(point.stderr, /P-256 curve/);
});

test('migration checker rejects mixing frozen 3-digit versions with new timestamped files', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wallzz-migration-guard-'));
  try {
    const supabase = path.join(tmp, 'supabase');
    const migrations = path.join(supabase, 'migrations');
    fs.mkdirSync(migrations, { recursive: true });
    for (let n = 2; n <= 14; n++) fs.writeFileSync(path.join(migrations, `${String(n).padStart(3, '0')}_fixture.sql`), '-- fixture\n');
    fs.writeFileSync(path.join(migrations, '20261212120000_new_feature.sql'), '-- fixture\n');
    for (const file of ['MIGRATIONS.md', 'config.toml']) fs.copyFileSync(path.join(root, 'supabase', file), path.join(supabase, file));
    fs.mkdirSync(path.join(supabase, 'functions', 'api'), { recursive: true });
    fs.mkdirSync(path.join(supabase, 'functions', 'send-push'), { recursive: true });
    fs.copyFileSync(path.join(root, 'supabase/functions/api/index.ts'), path.join(supabase, 'functions/api/index.ts'));
    fs.copyFileSync(path.join(root, 'supabase/functions/send-push/index.ts'), path.join(supabase, 'functions/send-push/index.ts'));
    const impl = path.join(tmp, 'api/edge');
    fs.mkdirSync(impl, { recursive: true });
    fs.copyFileSync(path.join(root, 'api/edge/index.ts'), path.join(impl, 'index.ts'));
    const result = run('tools/check-migrations.mjs', [], tmp);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /mixed legacy 3-digit and timestamped/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

let failed = 0;
for (const [name, fn] of tests) {
  try { fn(); console.log('ok   ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + '\n     ' + error.message); }
}
console.log(failed ? `${failed} failed` : `all ${tests.length} passed`);
process.exit(failed ? 1 : 0);
