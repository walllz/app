// Pure helpers for release versions. Used by tools/check-release.mjs and tools/changelog.mjs.
export const TAG_RE = /^v(\d+)\.(\d+)\.(\d+)$/;

export function parseTag(tag) {
  const m = String(tag || '').match(TAG_RE);
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +m[3], version: `${m[1]}.${m[2]}.${m[3]}` };
}

/** compare two "X.Y.Z" strings: negative, 0, positive */
export function cmp(a, b) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/** the next version for a conventional-commit set: breaking -> major, feat -> minor, else patch */
export function nextVersion(current, commits) {
  const [ma, mi, pa] = current.split('.').map(Number);
  if (commits.some((c) => c.breaking)) return `${ma + 1}.0.0`;
  if (commits.some((c) => c.type === 'feat')) return `${ma}.${mi + 1}.0`;
  return `${ma}.${mi}.${pa + 1}`;
}
