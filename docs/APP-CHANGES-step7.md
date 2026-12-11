# Changes to the Wallzz app repository (step 7)

## 1. `supabase/functions/send-push/index.ts`: stop sending internal error text

Current code (line near the end of the handler):
```ts
  } catch (e) {
    return json({ error: String((e as any)?.message || e) }, 500);
  }
```
Replace with:
```ts
  } catch (e) {
    const requestId = crypto.randomUUID();
    // log the cause for the operator; send the client nothing but a reference
    console.error(JSON.stringify({ ts: new Date().toISOString(), level: "error", service: "send-push",
      event: "push.failed", request_id: requestId, release: Deno.env.get("WALLZZ_RELEASE") ?? "",
      error: { name: (e as any)?.name ?? "Error", message: String((e as any)?.message ?? e).slice(0, 300) } }));
    return json({ error: "Push failed. Quote this reference to the support team.", request_id: requestId }, 500);
  }
```
The `error: "notification not found ..."` and `error: "VAPID keys are not set"` responses can stay: they contain no internal details. The VAPID message is still a configuration hint; if you want it private, return `"Push is not configured."`.

## 2. Log lines from `send-push`

Each run should write one `info` line with the counts, using the same shape as the API logs, so `tools/log-report.mjs` can read both:
```ts
console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", service: "send-push",
  event: "push.run", release: Deno.env.get("WALLZZ_RELEASE") ?? "", notifications: out.length,
  sent: out.reduce((a, o) => a + o.sent, 0), failed: out.reduce((a, o) => a + o.failed, 0) }));
```
Place it just before `return json({ by, notifications: out });`.

## 3. `errlog.js` (browser): send the request id when there is one

When an API response carries `X-Request-Id`, include it in the client error row so a user's report can be matched to the server line. This needs a `request_id` column on `client_errors` (a new migration, `011_client_request_id.sql`, `alter table client_errors add column if not exists request_id text`) and a `request_id` field in `errlog.js`. Optional; do it when the API is the only backend in use (step 4 of the app plan).

## 4. Set the log level and the release in Supabase

```
supabase secrets set WALLZZ_LOG_LEVEL=info
```
`WALLZZ_RELEASE` is set by the release workflow (step 6).
