/**
 * Error responses in RFC 9457 "problem details" form.
 *   Content-Type: application/problem+json
 * Only the problem type, title, status and a short detail are sent to clients.
 * Database messages and stack traces never leave the server.
 */
import { AppError } from '../src/services/errors.js';

const BASE = 'https://wallzz.ir/problems/';

const TITLES = {
  'bad-request': 'Invalid request',
  unauthorized: 'Sign-in required',
  forbidden: 'Not allowed',
  'not-found': 'Not found',
  'method-not-allowed': 'Method not allowed',
  'unsupported-media-type': 'Unsupported media type',
  'unknown-version': 'Unknown API version',
  gone: 'Version no longer available',
  'too-many-requests': 'Too many requests',
  'upstream-error': 'Backend error',
  unavailable: 'Service unavailable',
  internal: 'Internal error',
};

export function problem(code, status, detail, extra = {}) {
  return {
    status,
    headers: { 'Content-Type': 'application/problem+json; charset=utf-8', 'Cache-Control': 'no-store' },
    body: { type: BASE + code, title: TITLES[code] || code, status, detail, ...extra },
  };
}

/* maps the backend error kinds (src/services/errors.js) to HTTP */
export function fromError(err, path) {
  if (err instanceof AppError) {
    if (err.status === 429) return problem('too-many-requests', 429, 'Try again later.');
    switch (err.kind) {
      case 'auth':
        return problem('unauthorized', 401, 'Sign in again and retry.');
      case 'notfound':
        return problem('not-found', 404, 'Resource not found.', { instance: path });
      case 'client':
        return problem('bad-request', 400, 'The backend rejected the request.');
      case 'network':
        return problem('unavailable', 503, 'Backend is not reachable. Retry shortly.');
      case 'server':
        return problem('upstream-error', 502, 'Backend failed. Retry shortly.');
      default:
        break;
    }
  }
  return problem('internal', 500, 'Unexpected error.');
}
