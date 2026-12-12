/* Prevent local demo credentials from masquerading as real sign-in in release builds. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { spawnSync } = require('child_process');
const { createECDH } = require('crypto');
const root = path.join(__dirname, '..', '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
assert(!app.includes("email:m==='google'?'you@example.com'"), 'fake Google identity must not be generated');
assert(!app.includes("وارد شدید (نسخه‌ی نمایشی)"), 'demo sign-in success text must not ship');
assert(/if\(!DB\.cloudOn\(\)\)\{toast\('ورود آنلاین/.test(app), 'online login must not fake a successful account when cloud is disabled');
assert(/method:'guest',news:false/.test(app), 'continue-without-account must use an explicit local guest profile');
assert(app.includes('ادامه بدون حساب'), 'guest path must be clear in the UI');

const validator = path.join(root, 'tools', 'check-vapid-public-key.mjs');
const ecdh = createECDH('prime256v1');
const good = ecdh.generateKeys('base64url', 'uncompressed');
const valid = spawnSync(process.execPath, [validator, good], { encoding: 'utf8' });
assert.strictEqual(valid.status, 0, `valid P-256 key rejected: ${valid.stderr}`);
const badPoint = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)]).toString('base64url');
const invalid = spawnSync(process.execPath, [validator, 'abc123'], { encoding: 'utf8' });
assert.notStrictEqual(invalid.status, 0, 'malformed VAPID key was accepted');
const invalidPoint = spawnSync(process.execPath, [validator, badPoint], { encoding: 'utf8' });
assert.notStrictEqual(invalidPoint.status, 0, 'off-curve P-256 point was accepted');
const empty = spawnSync(process.execPath, [validator, ''], { encoding: 'utf8' });
assert.strictEqual(empty.status, 0, 'empty optional key should leave Push disabled, not fail the build');
console.log('demo auth and VAPID validation passed');
