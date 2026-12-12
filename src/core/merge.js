/**
 * Three-way merge of two lists against their common base (cloud sync).
 * An item survives unless one side deleted it. Mirrors `m3` in app.js.
 */
export const m3 = (b, l, r) => {
  const B = new Set(b || []);
  const L = new Set(l || []);
  const R = new Set(r || []);
  const o = [];
  [...(l || []), ...(r || [])].forEach((x) => {
    if (o.includes(x)) return;
    if (!B.has(x) || (L.has(x) && R.has(x))) o.push(x);
  });
  return o;
};
