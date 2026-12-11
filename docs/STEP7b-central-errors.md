# Step 7b — One error handler for the browser and the Edge Functions

Version: arch-step7 v0.7.1 (adds to step 7; the API side of step 7 is unchanged except one CORS fix)

## 1. What step 7 left open

Step 7 covered the REST API. Its own "Limits" section named three gaps; this step closes them:

1. The browser had no single place where errors are classified, logged, reported and shown. `errlog.js` only reports; the UI decides its own message in every `catch`.
2. The request id never reached the user: the API sent `X-Request-Id`, but CORS did not allow the browser to send or read it, and `AppError` did not carry it.
3. `send-push` had a hand-written patch (APP-CHANGES-step7, item 1) instead of a shared mechanism.

## 2. What was added

| File | Purpose |
|---|---|
| `src/observability/error-center.js` | The browser's one error handler (`handle`, `install`, `guard`, `breadcrumb`) |
| `src/observability/edge-guard.mjs` | `guardEdge()` and `PublicError` for every Edge Function other than the router |
| `src/services/errors.js` | `AppError` now has `requestId` and `code`; `fromResponse` reads RFC 9457 problems and `X-Request-Id` |
| `src/services/http.js` | New `onError` hook (every failure). Observer hooks can no longer change the result of a request |
| `api/router.mjs` | CORS: `X-Request-Id` allowed in requests, `Access-Control-Expose-Headers` for `X-Request-Id`, `X-API-Version` |
| `src/services/telemetry.service.js` | `reportError` swallows its own failure |
| `tests/error-center.test.mjs` | 25 tests |

## 3. How an error travels in the browser

```
global error / unhandled rejection ─┐
http.js onError / onServerError ────┼─► center.handle(err) ─► classify ─► log line (service "web")
UI catch (center.handle(e)) ────────┘                       ├─► report row → client_errors   (only server / unknown)
                                                            └─► notice → toast (fa / en, with the request id)
```

| Kind | Severity | Reported | Message to the user |
|---|---|---|---|
| `network` | warn | no | no connection, retry |
| `auth` | warn | no | session expired, sign in |
| `notfound` | warn | no | item not found |
| `client` (429 → `ratelimit`) | warn | no | check input / too many requests |
| `server` | error | yes | server problem, retry |
| anything else (TypeError, strings…) | error | yes | generic, quote the reference |

Rules that keep the channel useful:
- **One error, one report.** The same error object handled twice (first by the transport hook, then by the UI) is logged and reported once; the UI still shows its message.
- **Repeats** with the same fingerprint (message with digits and ids removed) are reported once per 30 s. **Flood limit**: 10 reports per 60 s.
- **Noise** is dropped: `ResizeObserver loop`, cross-origin `Script error.`, `AbortError`, browser-extension frames.
- **Resource failures**: a failed `<script>` or `<link>` is reported; a failed image is only logged (wallpapers fail often, and it is not a bug).
- **The handler cannot throw** and cannot loop: a failing report channel, notice callback or `getContext` is swallowed; a handler called from inside itself is ignored; `reportError` no longer produces an unhandled rejection that would report itself again.
- **Redaction** is the same `scrubString` as the server (e-mail, JWT, keys, bearer, phone, query strings). The report row is checked in a test against `ClientError` in `api/schemas.mjs`: only known columns, within their lengths.
- **Breadcrumbs**: `center.breadcrumb('route:home')` keeps the last 20; the last 5 are appended to `stack` as `trail: …`. A long stack is cut to leave room for the trail.
- **Request id**: shown to the user as `کد پیگیری: …` / `Reference: …`, and appended to `msg` as `[req …]` so a support message finds the server line with one search. No database migration is needed for this; a dedicated column is optional (APP-CHANGES-step7, item 3).

## 4. Edge Functions

`guardEdge(handler, { service, logger })` gives `send-push` the same behaviour as the router: request id (accepted from `X-Request-Id` only if it passes the same 8–64 character rule), one `http.request` line, one `<service>.failed` error line with the scrubbed cause, and a generic `500 {"error":"Unexpected error.","request_id":…}`. For answers that are meant for the client (`notification not found`), throw `new PublicError(404, 'notification not found')`: the text is sent as is and is not logged as a failure.

## 5. Results

- `npm test`: 125 passing, 1 skipped (the drift check, needs `WALLZZ_APP`). Before this step: 100 passing.
- `check:openapi` up to date; `check:compat` 0 breaking changes (the REST contract did not change; only CORS headers).
- Bugs found by the tests while writing this step, both fixed: (1) a long stack cut off the breadcrumb trail; (2) the `Script error.` filter never matched because the error name was prepended to the text.

## 6. Limits

1. Not run in a real browser or in Deno. The logic is plain JavaScript with the DOM passed in (`install(target)`), and tested with fake targets. Test once in the browser (throw in the console, block the network) and with `supabase functions serve send-push`.
2. The app (`app.js`) is not changed here. Wiring is in `docs/APP-CHANGES-step7b.md`.
3. `errlog.js` does the same job as `error-center.js`. Run only one of them, or every error is reported twice. The step 7 drift test refers to `errlog.js` patterns; when `errlog.js` is removed, drop that test.
4. User messages exist in Persian and English only, and the `onNotice` callback decides how they look (toast, banner). Retry buttons are not built; `notice.retryable` tells the UI when to offer one.
5. A header sent from the browser to Supabase REST directly (not through the API) is not used: this step does not make the client send its own `X-Request-Id`, only read the server's.
