/**
 * Shape checks for data that crosses the backend boundary.
 * A failed check means the backend changed or returned garbage; the caller
 * then falls back to the last good cache instead of rendering broken data.
 * Pure functions, no DOM, no network.
 */
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isArr = Array.isArray;

export function validateCatalog(c) {
  const errors = [];
  if (!isObj(c)) return { ok: false, errors: ['catalog is not an object'] };
  if (!isArr(c.wallpapers)) errors.push('wallpapers must be an array');
  if (!isArr(c.categories)) errors.push('categories must be an array');
  if (!isArr(c.authors)) errors.push('authors must be an array');
  if (!isArr(c.collections)) errors.push('collections must be an array');
  (isArr(c.wallpapers) ? c.wallpapers : []).forEach((w, i) => {
    if (!isObj(w)) return errors.push(`wallpapers[${i}] is not an object`);
    if (typeof w.id !== 'string' || !w.id) errors.push(`wallpapers[${i}].id missing`);
    if (typeof w.title !== 'string') errors.push(`wallpapers[${i}].title missing`);
    if (!['img', 'video', '24h', 'dual', 'battery'].includes(w.type)) errors.push(`wallpapers[${i}].type unknown: ${w.type}`);
    if (w.media !== undefined && !isObj(w.media)) errors.push(`wallpapers[${i}].media must be an object`);
  });
  return { ok: errors.length === 0, errors };
}

export function validateNotifications(n) {
  if (!isObj(n) || !isArr(n.notifications)) return { ok: false, errors: ['notifications must be an array'] };
  return { ok: true, errors: [] };
}

export function validateMySync(s) {
  if (!isObj(s)) return { ok: false, errors: ['my_sync result is not an object'] };
  return { ok: true, errors: [] };
}
