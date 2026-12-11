# Step 7 — Error handling and centralised logging

Version: arch-step7 v0.7.0 (cumulative: steps 1–7). Limits 2 and 3 below are closed in `STEP7b-central-errors.md` (v0.7.1).

## 1. What was wrong

1. **The API had no request identity.** A failing request could not be matched to a log line, and the client could not quote an id to support.
2. **Edge Function `send-push` sends internal error text to clients.** `return json({ error: String(e.message) }, 500)` can expose database or library messages. The API layer (step 3) never did this; `send-push` still does.
3. **Logs had no shape.** `console.error` in the function and free text elsewhere cannot be counted, filtered or alerted on.
4. **Errors were kept in four places with no link between them**: the browser's `client_errors` table, the function logs, the CI logs, and nothing at all for the API's failed responses.

## 2. The model

Four sources, one format where it matters:

| Source | Where it goes | Format |
|---|---|---|
| REST API (`/v1/...`) | stdout of the Edge Function (Supabase function logs) | JSON lines, schema below |
| Browser (`errlog.js`) | `client_errors` table (existing, via the API's `POST /client-errors`) | table row; fingerprint for grouping |
| Edge Function `send-push` | stdout of the function | not yet JSON (app changes, section 6) |
| CI and deploys | GitHub Actions logs | plain text, failing step named |

**Log line** (one JSON object per line):

| Field | Meaning |
|---|---|
| `ts` | ISO time (UTC) |
| `level` | `debug`, `info`, `warn`, `error` |
| `service` | `api` (other services add their own name) |
| `env`, `release` | environment and release version (`WALLZZ_RELEASE`, set by the release workflow) |
| `event` | what happened: `http.request` (one per request), `api.error` (5xx), `api.backend_error` (4xx from the backend), `api.crash` |
| `request_id` | same value as the `X-Request-Id` response header and the problem body |
| `method`, `route`, `template`, `version`, `auth` | the route id and template, never the raw URL |
| `status`, `duration_ms` | the answer and how long it took |
| `error_kind`, `error_status`, `error` | the backend error kind, and `{name, message}`; stack only outside production |

**Levels.** `http.request` is `info` for every request, including 4xx. A 4xx from the backend (bad input, rate limit) is `warn`. A 5xx is `error`. The level is set with `WALLZZ_LOG_LEVEL` (default `info`).

## 3. Request identity

- Every response carries `X-Request-Id`. A client may send its own, but only if it has 8–64 characters from `A-Z a-z 0-9 . _ -`; otherwise the server generates a UUID.
- Every problem response (RFC 9457) has `request_id`. Support can ask a user for it, and it finds the line in one search.

## 4. Redaction

Nothing that leaves the process is written unscrubbed:
- e-mail addresses, JWTs, Supabase keys (`sb_publishable_`, `sb_secret_`), Bearer tokens, Iranian mobile numbers (`09…`), query strings and fragments of URLs, and long opaque strings are replaced;
- values under keys such as `authorization`, `apikey`, `password`, `token`, `secret`, `service_role` are replaced with `[redacted]`;
- request bodies and query values are **not** logged at all (the access line has the route template, not the URL);
- depth and size are capped.

The browser copy in `errlog.js` uses the same patterns. The test `drift check` (run with `WALLZZ_APP=<app folder>`) fails if they stop matching.

## 5. Error handling policy

| Situation | Client sees | Logged as |
|---|---|---|
| Bad input | 400 problem with field errors | `http.request` (info) |
| Not found | 404 problem | `http.request` (info) |
| Rate limited (DB 429) | 429 problem | `api.backend_error` (warn) |
| Backend rejected the request (4xx) | 400 problem, no database text | `api.backend_error` (warn) |
| Database or network down | 503 problem | `api.error` (error) |
| Database failure, bad shape | 502 problem | `api.error` (error) |
| Anything unexpected | 500 problem, "Unexpected error." | `api.error` or `api.crash` (error) |

The client never receives a database message, a stack trace or a token. The request id is the only link it gets.

## 6. Reporting and alerts

`tools/log-report.mjs` reads JSON lines and prints, per route: requests, 5xx count, p95 latency, and the top errors grouped by fingerprint (same event and message, digits removed). With `--max-error-rate` and `--max-p95-ms` it exits 1 on a breach, so a scheduled job can alert.

Not verified here: how the function logs are exported from Supabase (CLI, dashboard, or a log drain depend on the plan). The reporter takes any export that is JSON lines.

## 7. Results

- `npm test`: 100 passing, 1 skipped. The skipped test is the drift check; it runs when `WALLZZ_APP` points at the app. Run with the app: 17 of 17 pass against the uploaded `errlog.js`.
- New tests cover: redaction rules, sanitisation depth, request-id rules, logger levels and context, error reduction, sink failure, the request-id echo and replacement, `request_id` in problems, route templates in logs, the scrubbed database message in `api.error`, warnings for backend 4xx, no token or body in any log line, the reporter's numbers, fingerprints, thresholds, and the CLI exit code.
- A bug found while testing: rejected requests (unknown query parameter) were logged without their route. Fixed: the route is known as soon as it matches.

## 8. Limits

1. The Edge Function is not run in Deno here. The logger uses only `console`, `crypto.randomUUID` and plain JavaScript, which Deno provides, but test the function with `supabase functions serve api` and read the output once.
2. Client errors do not yet carry the API's request id. Adding it needs a change to `errlog.js` (app repository).
3. `send-push` is not changed in this package. See `docs/APP-CHANGES-step7.md`.
4. No log retention is set here. Set it according to your plan and the privacy policy (the logs contain route ids, status codes and scrubbed messages, no personal data by design).
5. No external error tracker (Sentry or similar) is integrated; the format is ready for one.
