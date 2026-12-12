/**
 * Search normalisation: Arabic yeh/kaf to Persian, then lower case.
 * Mirrors `norm` in app.js.
 */
export const norm = (t) =>
  String(t).replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').toLowerCase();
