/**
 * Where full-width ads go in a card grid: after a complete row of cards.
 * Mirrors `planAds` in app.js (v1.9.111). counts: card index for each ad,
 * total: number of cards, cols: columns in the grid.
 */
export function planAds(counts, total, cols) {
  const out = [];
  let P = 0;
  for (let c of counts) {
    c = Math.max(c, P);
    const s = c - P;
    let d = c;
    if (cols > 1 && s % cols !== 0) {
      const up = P + Math.ceil(s / cols) * cols;
      const down = P + Math.floor(s / cols) * cols;
      d = up <= total ? up : down > P ? down : c;
    }
    out.push(d);
    P = d;
  }
  return out;
}
