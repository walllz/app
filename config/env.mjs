/**
 * Loads and validates configuration. Pure functions, no I/O except reading process.env
 * when called without an explicit `source` object (tests always pass one).
 *
 * Scopes decide what may leave the server:
 *   client -> only kind 'public' variables, for cloud-config.js
 *   server -> public + server + secret variables (Edge Functions, scripts)
 *   build  -> build + public
 *   ci     -> ci + public
 */
import { VARS, BY_NAME, ENVIRONMENTS } from './env.schema.mjs';

export class ConfigError extends Error {
  constructor(problems) {
    super('Configuration is invalid:\n  - ' + problems.join('\n  - '));
    this.name = 'ConfigError';
    this.problems = problems;
  }
}

const SCOPE_KINDS = {
  client: ['public'],
  server: ['public', 'server', 'secret'],
  build: ['build', 'public'],
  ci: ['ci', 'public'],
};

const FORMATS = {
  'https-url': (v) => /^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(v) && v.length <= 300,
  'https-origin-list': (v) => v.split(',').map((s) => s.trim()).every((o) => /^https:\/\/[^\s/]+$/.test(o)),
  'publishable-key': (v) => /^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(v) || isAnonJwt(v),
  'secret-key': (v) => /^sb_secret_[A-Za-z0-9_-]{10,}$/.test(v) || isServiceRoleJwt(v),
  base64url: (v) => /^[A-Za-z0-9_-]{20,}$/.test(v),
  'mailto-or-https': (v) => /^mailto:[^\s@]+@[^\s@]+$/.test(v) || /^https:\/\/[^\s]+$/.test(v),
  'min-32-chars': (v) => v.length >= 32,
  'postgres-url': (v) => /^postgres(ql)?:\/\/[^\s]+$/.test(v),
  version: (v) => /^\d+\.\d+\.\d+$/.test(v),
};

function jwtPayload(v) {
  const parts = String(v).split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  } catch (e) {
    return null;
  }
}
export const isServiceRoleJwt = (v) => jwtPayload(v)?.role === 'service_role';
export const isAnonJwt = (v) => jwtPayload(v)?.role === 'anon';

/** true when a value looks like a credential that must never reach the browser */
export function looksSecret(v) {
  return /^sb_secret_/.test(v) || isServiceRoleJwt(v);
}

/**
 * source: object of raw values (e.g. process.env). Returns { env, values, warnings }.
 * Throws ConfigError listing every problem at once.
 */
export function loadConfig({ source, environment, scope = 'server' }) {
  const problems = [];
  const warnings = [];
  const env = environment || source.WALLZZ_ENV || 'development';
  if (!ENVIRONMENTS.includes(env)) problems.push(`WALLZZ_ENV must be one of ${ENVIRONMENTS.join(', ')} (got "${env}")`);
  const kinds = SCOPE_KINDS[scope];
  if (!kinds) throw new Error(`unknown scope ${scope}`);

  const values = {};
  for (const v of VARS) {
    if (v.kind === 'build' && v.name !== 'WALLZZ_ENV' && !kinds.includes('build')) continue;
    let raw = source[v.name];
    let usedName = v.name;
    if ((raw === undefined || raw === '') && v.legacy) {
      const alt = v.legacy.find((l) => source[l] !== undefined && source[l] !== '');
      if (alt) {
        raw = source[alt];
        usedName = alt;
        warnings.push(`${alt} is a legacy name; rename it to ${v.name}`);
      }
    }
    const inScope = kinds.includes(v.kind);
    const isRequired = !!(v.required && v.required[env]) && !v.provided;
    if (raw === undefined || raw === '') {
      if (isRequired && inScope) problems.push(`${v.name} is required in ${env}`);
      if (v.default !== undefined && inScope) values[v.name] = v.default;
      continue;
    }
    if (!inScope) {
      // a secret or server value is present in the source but out of scope: never returned, only reported
      if (scope === 'client' && v.kind !== 'build' && v.kind !== 'ci') warnings.push(`${v.name} is set but is not part of client output (kind "${v.kind}")`);
      continue;
    }
    if (v.enum && !v.enum.includes(raw)) problems.push(`${v.name} must be one of ${v.enum.join(', ')}`);
    if (v.format && FORMATS[v.format] && !FORMATS[v.format](raw)) problems.push(`${v.name} has an invalid format (${v.format})`);
    if (v.kind === 'public' && looksSecret(raw)) problems.push(`${v.name} contains a secret key; only the publishable key may be public`);
    if (v.name === 'WALLZZ_SUPABASE_PUBLISHABLE_KEY' && isServiceRoleJwt(raw)) problems.push('WALLZZ_SUPABASE_PUBLISHABLE_KEY is a service_role key');
    values[v.name] = raw;
    void usedName;
  }

  if (problems.length) throw new ConfigError(problems);
  return { env, values, warnings };
}

/** the object written to cloud-config.js: public variables only */
export function clientConfig(loaded) {
  return {
    url: loaded.values.WALLZZ_SUPABASE_URL || '',
    anonKey: loaded.values.WALLZZ_SUPABASE_PUBLISHABLE_KEY || '',
    vapidKey: loaded.values.WALLZZ_VAPID_PUBLIC_KEY || '',
    appUrl: loaded.values.WALLZZ_APP_URL || '',
    env: loaded.env,
  };
}
