/* Guard the release wiring that needs to stay consistent across Pages, Functions and DB migrations. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const pages = read('.github/workflows/pages.yml');
const release = read('.github/workflows/release.yml');
const staging = read('.github/workflows/deploy-staging.yml');
const rollback = read('.github/workflows/rollback.yml');
const config = read('supabase/config.toml');
const schema = read('config/env.schema.mjs');

assert(pages.includes('WALLZZ_SUPABASE_URL: ${{ vars.WALLZZ_SUPABASE_URL }}'), 'Pages catalog export does not receive the production Supabase URL');
assert(pages.includes('WALLZZ_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.WALLZZ_SUPABASE_PUBLISHABLE_KEY }}'), 'Pages catalog export does not receive the publishable key');
assert(pages.includes('python3 tools/build-pages.py --from-supabase'), 'Pages no longer exports the live catalog');
assert(pages.includes('dist/data/catalog.json'), 'Pages build does not verify the offline catalog');
assert(pages.includes('tools/check-vapid-public-key.mjs'), 'Pages does not validate the public VAPID key');
for (const [name, workflow] of [['release', release], ['staging', staging]]) {
  assert(workflow.includes('WALLZZ_VAPID_PUBLIC_KEY: ${{ vars.WALLZZ_VAPID_PUBLIC_KEY }}'), `${name} workflow does not receive the public VAPID key`);
  assert(workflow.includes('VAPID_PUBLIC_KEY=$WALLZZ_VAPID_PUBLIC_KEY'), `${name} workflow does not sync the server-side public VAPID key`);
  assert(workflow.includes('SUPABASE_DB_PASSWORD: ${{ secrets.SUPABASE_DB_PASSWORD }}'), `${name} migration workflow does not receive the database password`);
  assert(workflow.includes('supabase db push --yes --remote'), `${name} workflow is not targeting the remote database explicitly`);
  assert(workflow.includes('supabase/setup-cli@v3'), `${name} workflow is not using the current Supabase setup action`);
  assert(workflow.includes('WALLZZ_MIGRATION_HISTORY_VERIFIED'), `${name} workflow does not guard legacy migration history`);
  assert(workflow.includes('tools/check-vapid-public-key.mjs'), `${name} workflow does not validate VAPID public key shape`);
  assert(!workflow.includes('VAPID_PRIVATE_KEY='), `${name} workflow must never receive the VAPID private key`);
}
assert(rollback.includes('supabase functions deploy api --remote="$PROJECT_REF" --no-verify-jwt --yes'), 'rollback function deployment is not explicit/CI-safe');
assert(release.includes('WALLZZ_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.WALLZZ_SUPABASE_PUBLISHABLE_KEY }}'), 'release must pass only the Pages publishable key to its reusable workflow');
assert(rollback.includes('WALLZZ_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.WALLZZ_SUPABASE_PUBLISHABLE_KEY }}'), 'rollback must pass only the Pages publishable key to its reusable workflow');
assert(release.includes('environment:\n      name: production\n      url: ${{ vars.PRODUCTION_API_URL }}'), 'production smoke job cannot read the production Environment URL');
assert(/\[functions\.api\][\s\S]*?verify_jwt\s*=\s*false/.test(config), 'API function verify_jwt policy is not explicit');
assert(/\[functions\.send-push\][\s\S]*?verify_jwt\s*=\s*false/.test(config), 'Push function verify_jwt policy is not explicit');
assert(schema.includes("name: 'SUPABASE_DB_PASSWORD'"), 'database password is missing from the environment schema');
console.log('release pipeline wiring passed: Pages catalog credentials, VAPID, remote migrations, and function deploy checks');
