/**
 * One error type for every backend call. The UI only checks `kind`,
 * never HTTP details or Supabase message formats.
 *   network  - no connection or request aborted (show offline state, use cache)
 *   auth     - 401/403 (ask the user to sign in again)
 *   notfound - 404 or empty RPC result where one was expected
 *   client   - other 4xx (bad input, RLS rejection, rate limit 429)
 *   server   - 5xx (retry later; reported to telemetry)
 */
export class AppError extends Error {
  constructor(kind, message, { status = 0, path = '', requestId = '', code = '' } = {}) {
    super(message || kind);
    this.name = 'AppError';
    this.kind = kind;
    this.status = status;
    this.path = path;
    /* id of the server line for this failure (X-Request-Id / problem.request_id); '' when unknown */
    this.requestId = requestId;
    /* problem type slug from the REST API (e.g. 'too-many-requests'); '' for direct Supabase calls */
    this.code = code;
  }
}

export const isAppError = (e) => e instanceof AppError;

export function fromResponse(res, text, path) {
  let msg = '';
  let requestId = '';
  let code = '';
  try {
    const j = JSON.parse(text);
    // RFC 9457 problem (our REST API): detail, request_id, type. Otherwise PostgREST / GoTrue shapes.
    msg = j.detail || j.message || j.msg || j.error_description || (typeof j.error === 'string' ? j.error : '') || '';
    if (typeof j.request_id === 'string') requestId = j.request_id;
    if (typeof j.type === 'string') code = j.type.split('/').pop();
  } catch (e) {
    /* body is not JSON */
  }
  try {
    const h = res.headers && typeof res.headers.get === 'function' ? res.headers.get('x-request-id') : '';
    if (h) requestId = h;
  } catch (e) {
    /* headers not readable (opaque response) */
  }
  const s = res.status;
  const kind = s === 401 || s === 403 ? 'auth' : s === 404 ? 'notfound' : s >= 500 ? 'server' : 'client';
  return new AppError(kind, msg || `HTTP ${s}`, { status: s, path, requestId, code });
}

export function fromNetwork(err, path) {
  return new AppError('network', (err && err.message) || 'network', { path });
}
