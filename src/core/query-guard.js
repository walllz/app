/**
 * Values that go into a PostgREST filter must be UUIDs. Anything else is
 * replaced (uq) or dropped (inl), so a tampered value cannot add filters.
 * Mirrors `UU`, `uq` and `inl` in app.js (v1.9.87).
 */
export const UU = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const uq = (s) => (UU.test(String(s)) ? String(s) : '00000000-0000-0000-0000-000000000000');
export const inl = (a) => 'in.(' + a.filter((x) => UU.test(String(x))).join(',') + ')';
