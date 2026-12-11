/**
 * Small validators for query strings, bodies and response shapes.
 * No dependencies. Every rule here is also written into the OpenAPI document,
 * so the spec and the server cannot drift apart without a failing test.
 */
const SLUG = /^[A-Za-z0-9_-]{1,80}$/;

export const PATTERNS = { slug: SLUG };

/* query: [{name, type:'slug'|'int'|'string', min, max, default, required, pattern, description}] */
export function parseQuery(params, specs) {
  const out = {};
  const errors = [];
  const known = new Set(specs.map((s) => s.name));
  for (const key of params.keys()) {
    if (!known.has(key)) errors.push({ field: key, message: 'unknown parameter' });
  }
  for (const s of specs) {
    const raw = params.get(s.name);
    if (raw === null || raw === '') {
      if (s.required) errors.push({ field: s.name, message: 'required' });
      else if (s.default !== undefined) out[s.name] = s.default;
      else out[s.name] = null;
      continue;
    }
    if (s.type === 'int') {
      if (!/^-?\d+$/.test(raw)) {
        errors.push({ field: s.name, message: 'must be an integer' });
        continue;
      }
      const n = Number(raw);
      if (s.min !== undefined && n < s.min) errors.push({ field: s.name, message: `must be >= ${s.min}` });
      else if (s.max !== undefined && n > s.max) errors.push({ field: s.name, message: `must be <= ${s.max}` });
      else out[s.name] = n;
    } else if (s.type === 'slug') {
      if (!SLUG.test(raw)) errors.push({ field: s.name, message: 'must be 1-80 letters, digits, "-" or "_"' });
      else out[s.name] = raw;
    } else if (s.type === 'https-url') {
      if (raw.length > 1000 || !/^https:\/\/[^\s]+$/.test(raw)) errors.push({ field: s.name, message: 'must be an https URL up to 1000 characters' });
      else out[s.name] = raw;
    } else {
      if (s.max !== undefined && raw.length > s.max) errors.push({ field: s.name, message: `must be at most ${s.max} characters` });
      else out[s.name] = raw;
    }
  }
  return { value: out, errors };
}

/* body: a JSON Schema subset used for request bodies and response shapes */
export function checkShape(schema, value, path = '$') {
  const errors = [];
  const t = schema.type;
  if (t === 'object') {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return [`${path} must be an object`];
    for (const k of schema.required || []) if (!(k in value)) errors.push(`${path}.${k} is required`);
    for (const [k, sub] of Object.entries(schema.properties || {})) {
      if (k in value && value[k] !== null) errors.push(...checkShape(sub, value[k], `${path}.${k}`));
    }
    return errors;
  }
  if (t === 'array') {
    if (!Array.isArray(value)) return [`${path} must be an array`];
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${path} has more than ${schema.maxItems} items`);
    if (schema.items) value.forEach((v, i) => errors.push(...checkShape(schema.items, v, `${path}[${i}]`)));
    return errors;
  }
  if (t === 'string') {
    if (typeof value !== 'string') return [`${path} must be a string`];
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(`${path} is longer than ${schema.maxLength}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path} has an invalid format`);
    if (schema.enum && !schema.enum.includes(value)) errors.push(`${path} must be one of ${schema.enum.join(', ')}`);
    return errors;
  }
  if (t === 'integer') return Number.isInteger(value) ? [] : [`${path} must be an integer`];
  if (t === 'number') return typeof value === 'number' ? [] : [`${path} must be a number`];
  if (t === 'boolean') return typeof value === 'boolean' ? [] : [`${path} must be a boolean`];
  return errors;
}
