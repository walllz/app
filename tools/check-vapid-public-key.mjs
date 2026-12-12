#!/usr/bin/env node
// Validate a Web Push VAPID public key before placing it in browser config or Supabase secrets.
import { ECDH } from 'node:crypto';
// A P-256 uncompressed public point is 65 bytes and starts with 0x04; its base64url form is 87 chars.
export function validateVapidPublicKey(value) {
  const key = String(value ?? '').trim();
  if (!key) return { valid: true, empty: true, reason: 'not configured (Web Push stays disabled)' };
  if (!/^[A-Za-z0-9_-]+$/.test(key)) return { valid: false, reason: 'must be unpadded base64url' };
  let decoded;
  try { decoded = Buffer.from(key, 'base64url'); } catch { return { valid: false, reason: 'could not decode base64url' }; }
  if (decoded.length !== 65 || decoded[0] !== 0x04) {
    return { valid: false, reason: 'must decode to a 65-byte uncompressed P-256 public point (first byte 0x04)' };
  }
  if (decoded.toString('base64url') !== key) return { valid: false, reason: 'base64url encoding is not canonical' };
  try { ECDH.convertKey(decoded, 'prime256v1', undefined, undefined, 'uncompressed'); }
  catch { return { valid: false, reason: 'public point is not on the P-256 curve' }; }
  return { valid: true, empty: false };
}

const value = process.argv[2] ?? process.env.WALLZZ_VAPID_PUBLIC_KEY ?? '';
const result = validateVapidPublicKey(value);
if (!result.valid) {
  console.error(`Invalid WALLZZ_VAPID_PUBLIC_KEY: ${result.reason}`);
  process.exit(1);
}
console.log(result.empty ? `VAPID public key ${result.reason}.` : 'VAPID public key shape is valid (P-256, 65 bytes).');
