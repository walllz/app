/**
 * Every configuration variable the project reads, in one place.
 *
 * kind:
 *   public  - may appear in the browser (cloud-config.js). Safe by design; still validated.
 *   server  - used by Edge Functions or scripts on the server. Never in client output.
 *   secret  - a credential. Lives only in the platform's secret store (Supabase secrets, GitHub Environment secrets).
 *   build   - read by build scripts only.
 *   ci      - read only by CI workflows or quality scripts.
 *
 * required: per environment. legacy: old names still accepted (warned) so renames can happen in steps.
 * used: files that read the variable (checked by tools/check-env.mjs).
 */
export const ENVIRONMENTS = ['development', 'staging', 'production'];

export const VARS = [
  {
    name: 'SUPABASE_ACCESS_TOKEN',
    kind: 'secret',
    description: 'Supabase CLI token for deploying Edge Functions and migrations from CI.',
    used: ['.github/workflows/deploy-staging.yml', '.github/workflows/release.yml', '.github/workflows/rollback.yml'],
  },
  {
    name: 'SUPABASE_DB_PASSWORD',
    kind: 'secret',
    description: 'Database password used by Supabase CLI for remote migrations; set as an Environment Secret, never in the repository.',
    used: ['.github/workflows/deploy-staging.yml', '.github/workflows/release.yml'],
  },
  {
    name: 'WALLZZ_MIGRATION_HISTORY_VERIFIED',
    kind: 'ci',
    description: 'Operator attestation: supabase migration list --remote was reviewed and the legacy 3-digit migration history was verified before CI db push.',
    used: ['.github/workflows/deploy-staging.yml', '.github/workflows/release.yml'],
  },
  {
    name: 'WALLZZ_ENV',
    kind: 'build',
    enum: ENVIRONMENTS,
    default: 'development',
    description: 'Which environment this build is for.',
    used: ['tools/build-config.mjs'],
  },
  {
    name: 'WALLZZ_SUPABASE_URL',
    kind: 'public',
    required: { development: false, staging: true, production: true },
    format: 'https-url',
    description: 'Supabase project URL. Public: the browser calls it.',
    used: ['tools/build-config.mjs', 'tools/build-pages.py', 'quality/synthetic/api-latency.mjs', 'quality/load/k6-reads.js', '.github/workflows/load.yml'],
    legacy: ['SUPABASE_URL'],
  },
  {
    name: 'WALLZZ_SUPABASE_PUBLISHABLE_KEY',
    kind: 'public',
    required: { development: false, staging: true, production: true },
    format: 'publishable-key',
    description: 'Publishable key (sb_publishable_...). Public by design; RLS protects the data.',
    used: ['tools/build-config.mjs', 'tools/build-pages.py', 'quality/synthetic/api-latency.mjs', 'quality/load/k6-reads.js'],
    legacy: ['SUPABASE_KEY'],
  },
  {
    name: 'WALLZZ_VAPID_PUBLIC_KEY',
    kind: 'public',
    required: { development: false, staging: false, production: false },
    format: 'base64url',
    description: 'Web Push public VAPID key. Empty turns push off in the app.',
    used: ['config/env.mjs', 'tools/check-vapid-public-key.mjs', '.github/workflows/pages.yml', '.github/workflows/release.yml', '.github/workflows/deploy-staging.yml'],
  },
  {
    name: 'WALLZZ_APP_URL',
    kind: 'public',
    required: { development: false, staging: true, production: true },
    format: 'https-url',
    description: 'Public address of the app (used in share links and the sitemap).',
    used: ['config/env.mjs'],
  },
  {
    name: 'WALLZZ_API_ALLOWED_ORIGINS',
    kind: 'server',
    required: { development: false, staging: true, production: true },
    format: 'https-origin-list',
    default: 'https://wallzz.ir,https://walllz.github.io',
    description: 'Comma-separated origins allowed to call the REST API (CORS).',
    used: ['api/edge/index.ts'],
    legacy: ['API_ALLOWED_ORIGINS'],
  },
  {
    name: 'WALLZZ_LOG_LEVEL',
    kind: 'server',
    enum: ['debug', 'info', 'warn', 'error', 'silent'],
    default: 'info',
    description: 'Minimum level written by the API logger (see docs/STEP7-observability.md).',
    used: ['api/edge/index.ts'],
  },
  {
    name: 'WALLZZ_RELEASE',
    kind: 'server',
    format: 'version',
    description: 'Release version written into every log line (set by the deploy workflow, e.g. 1.9.94).',
    used: ['api/edge/index.ts', '.github/workflows/release.yml'],
  },
  {
    name: 'SUPABASE_URL',
    kind: 'server',
    provided: true,
    required: { development: false, staging: true, production: true },
    format: 'https-url',
    description: 'Provided by Supabase inside Edge Functions.',
    used: ['api/edge/index.ts', 'supabase/functions/send-push/index.ts'],
  },
  {
    name: 'SUPABASE_ANON_KEY',
    kind: 'server',
    provided: true,
    required: { development: false, staging: true, production: true },
    format: 'publishable-key',
    description: 'Provided by Supabase inside Edge Functions (anon / publishable).',
    used: ['api/edge/index.ts'],
  },
  {
    name: 'SUPABASE_SERVICE_ROLE_KEY',
    kind: 'secret',
    provided: true,
    required: { development: false, staging: true, production: true },
    format: 'secret-key',
    description: 'Provided by Supabase to send-push only. Bypasses RLS. Never in the client or in the repo.',
    used: ['supabase/functions/send-push/index.ts'],
  },
  {
    name: 'VAPID_PUBLIC_KEY',
    kind: 'server',
    required: { development: false, staging: true, production: true },
    format: 'base64url',
    description: 'Web Push public key, server copy (must equal WALLZZ_VAPID_PUBLIC_KEY).',
    used: ['supabase/functions/send-push/index.ts'],
  },
  {
    name: 'VAPID_PRIVATE_KEY',
    kind: 'secret',
    required: { development: false, staging: true, production: true },
    format: 'base64url',
    description: 'Web Push private key. Supabase secret only.',
    used: ['supabase/functions/send-push/index.ts'],
  },
  {
    name: 'VAPID_SUBJECT',
    kind: 'server',
    required: { development: false, staging: false, production: false },
    format: 'mailto-or-https',
    default: 'mailto:admin@wallzz.ir',
    description: 'Contact address that goes with the VAPID keys.',
    used: ['supabase/functions/send-push/index.ts'],
  },
  {
    name: 'PUSH_SECRET',
    kind: 'secret',
    required: { development: false, staging: true, production: true },
    format: 'min-32-chars',
    description: 'Shared secret for the push cron job (x-push-secret header). Supabase secret only.',
    used: ['supabase/functions/send-push/index.ts'],
  },
  {
    name: 'AUDIT_DB_URL',
    kind: 'secret',
    required: { development: false, staging: false, production: false },
    format: 'postgres-url',
    description: 'Read-only database role for the security audit workflow. GitHub secret.',
    used: ['.github/workflows/security.yml'],
  },
  {
    name: 'WZ_BASE',
    kind: 'ci',
    required: { development: false, staging: false, production: false },
    format: 'https-url',
    description: 'Base address for the end-to-end tests against a deployed site.',
    used: ['quality/e2e/playwright.config.mjs'],
  },
  {
    name: 'SITE_URL',
    kind: 'ci',
    required: { development: false, staging: false, production: false },
    format: 'https-url',
    default: 'https://wallzz.ir',
    description: 'Public site checked by the synthetic monitor.',
    used: ['quality/synthetic/api-latency.mjs'],
  },
];

/* secret names as they are stored in GitHub (Settings > Secrets). Not read as env vars by code. */
export const CI_SECRETS = [
  { name: 'STAGING_SUPABASE_URL', maps: 'WALLZZ_SUPABASE_URL', environment: 'staging', used: ['.github/workflows/load.yml'], note: 'move to the "staging" GitHub Environment under the WALLZZ_ name' },
  { name: 'STAGING_SUPABASE_KEY', maps: 'WALLZZ_SUPABASE_PUBLISHABLE_KEY', environment: 'staging', used: ['.github/workflows/load.yml'], note: 'publishable key only' },
  { name: 'SUPABASE_AUDIT_DB_URL', maps: 'AUDIT_DB_URL', environment: 'production', used: ['.github/workflows/security.yml'], note: 'read-only database role' },
];
export const CI_SECRET_NAMES = new Set(CI_SECRETS.map((s) => s.name));

export const BY_NAME = new Map(VARS.flatMap((v) => [[v.name, v], ...(v.legacy || []).map((l) => [l, v])]));
