/**
 * One wrapper for every Supabase Edge Function that is not the REST router (send-push, future ones).
 * It gives them what api/router.mjs already has: a request id, one access line, one error line,
 * and an answer that never contains internal text.
 *
 *   Deno.serve(guardEdge(async (req, { log, requestId }) => {
 *     if (!ok) throw new PublicError(400, 'notification not found');   // safe text, sent to the client
 *     ...
 *     return Response.json({ sent: 3 });
 *   }, { service: 'send-push', logger }));
 *
 * Anything else that is thrown becomes 500 {"error":"Unexpected error.","request_id":"..."}; the cause
 * goes to the log only (scrubbed, stack outside production).
 * Runs in Deno and Node 18+ (web-standard Request / Response, crypto.randomUUID).
 */
import { createLogger } from './logger.mjs';
import { REQUEST_ID_RE } from './redact.mjs';

/** an error whose message is meant for the client: status and text are sent as they are */
export class PublicError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'PublicError';
    this.status = status;
  }
}

export function guardEdge(handler, { service, logger = createLogger({ service, level: 'info' }), publicMessage = 'Unexpected error.' } = {}) {
  if (!service) throw new Error('guardEdge: service is required');
  return async function guarded(req) {
    const incoming = req.headers && req.headers.get && req.headers.get('x-request-id');
    const requestId = incoming && REQUEST_ID_RE.test(incoming) ? incoming : globalThis.crypto.randomUUID();
    const log = logger.child({ request_id: requestId });
    const started = Date.now();
    let res;
    let failure = null;
    try {
      res = await handler(req, { log, requestId });
      if (!(res instanceof Response)) throw new Error('handler did not return a Response');
    } catch (err) {
      if (err instanceof PublicError) {
        res = jsonResponse(err.status, { error: err.message, request_id: requestId });
      } else {
        failure = err;
        res = jsonResponse(500, { error: publicMessage, request_id: requestId });
      }
    }
    const headers = new Headers(res.headers);
    headers.set('X-Request-Id', requestId);
    const out = new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    const fields = { method: req.method, status: out.status, duration_ms: Date.now() - started };
    if (failure) log.error(`${service}.failed`, { ...fields, error: failure });
    else log.info('http.request', fields);
    return out;
  };
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
