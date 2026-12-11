#!/usr/bin/env node
// Compares the current OpenAPI document with the frozen snapshot of a released version.
//   node tools/api-compat.mjs                 every api/versions/<v>.openapi.json vs the live routes of <v>
//   node tools/api-compat.mjs base.json cand.json   compare two files
// Exit 1 on any breaking change. Additive changes are listed but allowed.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];

/** returns { breaking: string[], additive: string[] } */
export function compare(base, cand) {
  const breaking = [];
  const additive = [];

  for (const [path, bItem] of Object.entries(base.paths || {})) {
    const cItem = cand.paths?.[path];
    if (!cItem) {
      breaking.push(`removed path ${path}`);
      continue;
    }
    for (const m of METHODS) {
      if (!bItem[m]) continue;
      const bOp = bItem[m];
      const cOp = cItem[m];
      const where = `${m.toUpperCase()} ${path}`;
      if (!cOp) {
        breaking.push(`removed operation ${where}`);
        continue;
      }
      if (cOp.deprecated && !bOp.deprecated) additive.push(`${where} is now deprecated (sunset ${cOp['x-sunset'] ?? 'not set'})`);
      compareParams(bOp, cOp, where, breaking, additive);
      compareBody(bOp, cOp, where, breaking, additive);
      compareResponses(bOp, cOp, where, breaking, additive);
    }
    for (const m of METHODS) if (cItem[m] && !bItem[m]) additive.push(`new operation ${m.toUpperCase()} ${path}`);
  }
  for (const path of Object.keys(cand.paths || {})) if (!base.paths?.[path]) additive.push(`new path ${path}`);
  return { breaking, additive };
}

function compareParams(bOp, cOp, where, breaking, additive) {
  const key = (p) => `${p.in}:${p.name}`;
  const bMap = new Map((bOp.parameters || []).map((p) => [key(p), p]));
  const cMap = new Map((cOp.parameters || []).map((p) => [key(p), p]));
  for (const [k, bp] of bMap) {
    const cp = cMap.get(k);
    if (!cp) {
      breaking.push(`${where}: removed ${k}`);
      continue;
    }
    if (!bp.required && cp.required) breaking.push(`${where}: ${k} became required`);
    if (JSON.stringify(bp.schema) !== JSON.stringify(cp.schema)) {
      const b = bp.schema || {}, c = cp.schema || {};
      if (b.type && c.type && b.type !== c.type) breaking.push(`${where}: ${k} type ${b.type} -> ${c.type}`);
      if (b.maximum !== undefined && (c.maximum === undefined || c.maximum < b.maximum)) breaking.push(`${where}: ${k} maximum ${b.maximum} -> ${c.maximum ?? 'none'} (narrower)`);
      if (b.minimum !== undefined && (c.minimum === undefined || c.minimum > b.minimum)) breaking.push(`${where}: ${k} minimum ${b.minimum} -> ${c.minimum ?? 'none'} (narrower)`);
      if (b.pattern && b.pattern !== c.pattern) breaking.push(`${where}: ${k} pattern changed`);
      if (b.maxLength !== undefined && (c.maxLength === undefined || c.maxLength < b.maxLength)) breaking.push(`${where}: ${k} maxLength narrower`);
      if (b.enum && (!c.enum || b.enum.some((v) => !c.enum.includes(v)))) breaking.push(`${where}: ${k} enum narrower`);
    }
  }
  for (const [k, cp] of cMap) {
    if (!bMap.has(k)) {
      if (cp.required) breaking.push(`${where}: new required ${k}`);
      else additive.push(`${where}: new optional ${k}`);
    }
  }
}

function compareBody(bOp, cOp, where, breaking, additive) {
  const bS = bOp.requestBody?.content?.['application/json']?.schema;
  const cS = cOp.requestBody?.content?.['application/json']?.schema;
  if (bS && !cS) return breaking.push(`${where}: request body removed`);
  if (!bS && cS) return additive.push(`${where}: request body added`);
  if (!bS) return;
  if (cOp.requestBody?.required && !bOp.requestBody?.required) breaking.push(`${where}: request body became required`);
  diffSchema(bS, cS, `${where} request`, breaking, additive, 'request');
}

function compareResponses(bOp, cOp, where, breaking, additive) {
  for (const code of Object.keys(bOp.responses || {})) {
    if (!cOp.responses?.[code]) {
      breaking.push(`${where}: response ${code} removed`);
      continue;
    }
    const bS = bOp.responses[code].content?.['application/json']?.schema;
    const cS = cOp.responses[code].content?.['application/json']?.schema;
    if (bS && cS) diffSchema(bS, cS, `${where} response ${code}`, breaking, additive, 'response');
  }
  for (const code of Object.keys(cOp.responses || {})) if (!bOp.responses?.[code]) additive.push(`${where}: response ${code} added`);
}

/* direction 'request': new required fields break clients; 'response': removed or retyped fields break clients */
function diffSchema(b, c, where, breaking, additive, direction, depth = 0) {
  if (!b || !c || depth > 8) return;
  if (b.$ref || c.$ref) {
    if (b.$ref !== c.$ref) additive.push(`${where}: schema reference changed (review manually)`);
    return;
  }
  if (b.type && c.type && b.type !== c.type) {
    breaking.push(`${where}: type ${b.type} -> ${c.type}`);
    return;
  }
  if (b.type === 'object' || b.properties) {
    const bp = b.properties || {}, cp = c.properties || {};
    const bReq = new Set(b.required || []), cReq = new Set(c.required || []);
    for (const k of Object.keys(bp)) {
      if (!cp[k]) {
        breaking.push(`${where}: field ${k} removed`);
        continue;
      }
      if (direction === 'request' && !bReq.has(k) && cReq.has(k)) breaking.push(`${where}: field ${k} became required`);
      diffSchema(bp[k], cp[k], `${where}.${k}`, breaking, additive, direction, depth + 1);
    }
    if (direction === 'response') for (const k of cReq) if (!bReq.has(k) && !bp[k]) additive.push(`${where}: new required field ${k}`);
    for (const k of Object.keys(cp)) if (!bp[k]) {
      if (direction === 'request' && cReq.has(k)) breaking.push(`${where}: new required field ${k}`);
      else additive.push(`${where}: new field ${k}`);
    }
  }
  if (b.type === 'array' && b.items) diffSchema(b.items, c.items, `${where}[]`, breaking, additive, direction, depth + 1);
  if (b.enum && c.enum) {
    if (direction === 'request' && b.enum.some((v) => !c.enum.includes(v))) breaking.push(`${where}: enum narrower`);
  }
}

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

/* every frozen snapshot must still be satisfied by the live routes of that version */
export async function checkAllFrozen({ dir = join(root, 'api', 'versions'), build }) {
  const results = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.openapi.json')).sort()) {
    const version = f.replace('.openapi.json', '');
    const base = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const live = build(version);
    results.push({ version, ...compare(base, live) });
  }
  return results;
}

async function cli() {
  const { buildSpec } = await import('./gen-openapi.mjs');
  const args = process.argv.slice(2);
  if (args.length === 2) {
    const { breaking, additive } = compare(JSON.parse(readFileSync(args[0], 'utf8')), JSON.parse(readFileSync(args[1], 'utf8')));
    return report(breaking, additive);
  }
  const results = await checkAllFrozen({ build: buildSpec });
  if (!results.length) {
    console.error('No frozen snapshots in api/versions/. Freeze a version when it is released.');
    process.exit(2);
  }
  let bad = 0;
  for (const r of results) {
    console.log(`== ${r.version}`);
    for (const b of r.breaking) console.log('BREAKING  ' + b);
    for (const a of r.additive) console.log('additive  ' + a);
    bad += r.breaking.length;
  }
  console.log(`\n${bad} breaking change(s) against frozen versions`);
  process.exit(bad ? 1 : 0);
}

function report(breaking, additive) {
  for (const b of breaking) console.log('BREAKING  ' + b);
  for (const a of additive) console.log('additive  ' + a);
  console.log(`\n${breaking.length} breaking, ${additive.length} additive`);
  process.exit(breaking.length ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) cli();
