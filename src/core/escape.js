/**
 * HTML escaping. Mirrors `esc` and `san` in app.js (step 3, extracted unchanged in behaviour).
 * esc: for values written into markup.
 * san: for catalog text from the admin; drops < > and turns " into a typographic quote once.
 */
export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const san = (s) =>
  s == null ? s : String(s).replace(/[<>]/g, '').replace(/"/g, '\u201d');
