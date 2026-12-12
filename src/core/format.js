/**
 * Byte sizes and sums. `fa` (locale digits) is injected, so this stays pure.
 * Mirrors `fsz` and `sumv` in app.js.
 */
export const fsz = (b, fa) =>
  b < 1024
    ? fa(b) + ' بایت'
    : b < 1048576
      ? fa(+(b / 1024).toFixed(1)) + ' کیلوبایت'
      : fa(+(b / 1048576).toFixed(2)) + ' مگابایت';

export const sumv = (o) => Object.values(o).reduce((a, b) => a + b, 0);
