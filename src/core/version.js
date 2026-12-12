/**
 * Compare dotted versions ("1.9.148"). Missing parts count as 0.
 * Mirrors `vcmp` in app.js. Returns <0, 0 or >0.
 */
export const vcmp = (a, b) => {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
};
