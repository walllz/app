import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
const sql = readFileSync(new URL('../supabase/migrations/025_notif_switch.sql', import.meta.url), 'utf8');

test('app: user switch is only read through sysOn(), which checks the admin switch first', () => {
  assert.match(app, /function sysOn\(\)\{return NCFG\.on!==false&&S\.nr\.sys!==false\}/);
  assert.equal((app.match(/S\.nr\.sys!==false/g) || []).length, 1);
  assert.equal((app.match(/S\.nr\.sys===false/g) || []).length, 0);
});

test('app: settings are an icon in the notifications header; the reminder option is gone', () => {
  assert.match(app, /hdr\('اعلان\u200cها',mark\)/);
  assert.ok(!app.includes('gear()'), 'the notification settings are no longer on the notifications page (v1.9.230)');
  assert.ok(!app.includes('lotog'));
  assert.ok(!/NW\.rows\(\)/.test(app));
  assert.match(app, /s\.type==='nset'\)b=NW\.sheetHtml\(\)/);
});

test('app: admin setting is read from the saved copy first and from the catalog', () => {
  assert.match(app, /NCFG\.on=!\(c&&c\.notif&&c\.notif\.on===false\)/);
  assert.match(app, /notif:c\.notif\|\|null/);
});

test('admin: master switch is saved, exported, imported and published', () => {
  assert.match(admin, /id="notifon"/);
  assert.match(admin, /notif:\{on:C\.notif\.on!==false\}/);
  assert.match(admin, /key:'notif',value:\{on:C\.notif\.on!==false\}/);
  assert.match(admin, /notif:\{on:!\(set\.notif&&set\.notif\.on===false\)\}/);
});

test('database: migration 025 returns notif from catalog_light()', () => {
  assert.match(sql, /'notif',\s+coalesce\(\(select value from app_settings where key = 'notif'\)/);
  assert.match(sql, /create or replace function catalog_light\(\)/);
});
