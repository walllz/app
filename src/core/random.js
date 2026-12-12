/**
 * Seeded pseudo-random numbers (mulberry32) and the stable per-wallpaper id.
 * Mirrors `rng` and `wuid` in app.js. Same seed, same sequence, on every device.
 */
export const rng = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const wuid = (w) => {
  const r = rng(w.seed * 7 + 3);
  const h = (n) => Math.floor(r() * 16 ** n).toString(16).padStart(n, '0');
  return h(8) + '-' + h(4) + '-' + h(4) + '-' + h(4);
};
