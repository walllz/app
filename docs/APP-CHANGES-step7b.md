# Changes to the Wallzz app repository (step 7b)

Copy `src/observability/` and `src/services/` from this package, then:

## 1. Wire the center once, where services are created

```js
import { createErrorCenter } from './src/observability/error-center.js';

const center = createErrorCenter({
  report: (row) => services.telemetry.reportError(row),     // services is created below; used lazily
  onNotice: (n) => toast(n.text, { retry: n.retryable }),    // your existing toast
  getLang: () => state.lang,                                 // 'fa' | 'en'
  getContext: () => ({
    path: location.pathname,
    app_ver: APP_VERSION,
    ua: navigator.userAgent,
    pwa: matchMedia('(display-mode: standalone)').matches,
  }),
});

const services = createServices({
  /* ...existing options... */
  onServerError: (e) => center.handle(e, { source: 'api', silent: true }), // log + report, no toast
});

center.install(window);                                      // global errors and rejections
```

## 2. Use it in every catch that shows something to the user

```js
try { data = await services.catalog.load(); }
catch (e) { center.handle(e); data = fallback; }            // classify, log, report once, show the message
```
or `const load = center.guard(() => services.catalog.load(), { fallback: null })`.
Add `center.breadcrumb('route:' + name)` on route changes and important clicks (a few per screen is enough).

## 3. Remove the duplicate

Take `errlog.js` out of `index.html` (and from the service worker cache list) when the center is in. Both would report the same error.

## 4. `send-push` (replaces item 1 and 2 of APP-CHANGES-step7)

```ts
import { guardEdge, PublicError } from "../../src/observability/edge-guard.mjs";
import { createLogger } from "../../src/observability/logger.mjs";

const logger = createLogger({ service: "send-push", env: Deno.env.get("WALLZZ_ENV") ?? "production",
  release: Deno.env.get("WALLZZ_RELEASE") ?? "", level: (Deno.env.get("WALLZZ_LOG_LEVEL") ?? "info") as any });

Deno.serve(guardEdge(async (req, { log }) => {
  /* existing body; replace  return json({ error: "notification not found ..." }, 404)  with
       throw new PublicError(404, "notification not found");
     and delete the outer try/catch that returns String(e.message) */
  log.info("push.run", { notifications: out.length, sent, failed });
  return json({ by, notifications: out });
}, { service: "send-push", logger }));
```
The function folder needs `src/observability/*.mjs` available at deploy time (the same way the `api` function imports it).

## 5. Deploy order

1. Deploy the `api` function first (CORS now allows and exposes `X-Request-Id`).
2. Ship the app with the center.
3. Deploy `send-push` with the guard.
