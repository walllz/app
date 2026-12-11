/**
 * API version registry. The only place that says which versions exist and what state they are in.
 *
 *   status: 'current'     - the version new clients should use
 *           'deprecated'  - works; responses carry Deprecation and Sunset
 *           'sunset'      - removed; answers 410 Gone with the successor
 *
 * Policy (see docs/STEP4-versioning.md):
 *   - A version is frozen once released. Its spec lives in api/versions/<v>.openapi.json and
 *     `npm run check:compat` fails on any breaking change against it.
 *   - Breaking change = new major version. Additive change (new optional field or parameter,
 *     new endpoint) stays in the same version.
 *   - A deprecated version is supported for at least 6 months after `sunset` is announced.
 */
export const VERSIONS = {
  v1: { status: 'current', released: '2026-12-11' },
};

export const CURRENT = Object.keys(VERSIONS).find((v) => VERSIONS[v].status === 'current');

export function versionStatus(v) {
  return VERSIONS[v]?.status ?? null;
}

export function listVersions() {
  return Object.entries(VERSIONS).map(([id, v]) => ({ id, ...v }));
}
