# Step 1 — Modular and component-based architecture

Version: arch-step1 v0.1.0 (app still runs as v1.9.94; this step adds structure, not behaviour)
Scope: Wallzz PWA (`walls-pwa`), from the uploaded package `wallzz-seo-step8-duplicates-1994.zip`.

## 1. Current state (measured)

- `app.js`: 238 KB, 1364 lines, one global scope. About 109 top-level functions, all sharing mutable globals (`S`, `ui`, `cur`, `walls`, `ADS`, `NT`, `DL`, `BK`, `PLAT`, ...).
- Rendering is string templates. `render()` picks a page with a `PG` map and writes `innerHTML`.
- `index.html` (176 KB) mixes markup, CSS and an inline script that loads before `app.js`.
- Feature areas are in one file, separated only by comments such as `v1.9.44`, `v3`, `v5 runtime`. Examples: notifications (`NT`), ads (`ADS`, `AD`, `mount`, `watch`), viewer gestures (`fx*`, `vg`), sharing (`share`, `PLAT`), Wallzz+ (`celebrate`, `subCard`, `PLANS`), tour (`TS`, `tourShow`), back button (`BK`), install (`ib`, `maybeIb`).
- Shared helpers (`$`, `fa`, `esc`, `ic`, `toast`, `hap`) are called from nearly every area.

Problem: any change in one area can break another, and no area can be tested alone.

## 2. Target module map

```
src/
  core/                 no feature knowledge; usable in any project
    store.js            state container: actions, frozen state, one notify per tick
    component.js        defineComponent(): pure render(props) + delegated mount/update
    events.js           data-act delegation
  components/           reusable, pure, dependencies injected
    wall-card.js        one tile (cardH)            [extracted in this step]
    ...                 sheet, toast, ad-slot, tabs, nav, collection-row, notif-item
  features/             one folder per product area; owns its state slice and components
    home/               feed, search bar, type tabs, feed ads     [skeleton]
    popular/
    categories/
    favorites/
    viewer/             wallpaper viewer, carousel, fullscreen gestures
    me/                 profile, subscription, settings           [skeleton]
    notifications/
    premium/            Wallzz+ plans, celebration
    search/
    onboarding/         first-run tour, install banner
  platform/             browser APIs behind small interfaces
    haptics.js, share.js, install.js, back-button.js, sw-update.js
  services/             data access; the only place that knows Supabase / content.js
    catalog.js, supabase-lite.js (moved), ads.js, analytics.js (moved)
  i18n/                 fa / en dictionary (currently I18N block in index.html)
  app.js                composition root: creates store, mounts features, wires routes
```

Rules:
1. A feature may import `core/`, `components/`, `platform/`, `services/`, `i18n/`. It may not import another feature. Cross-feature actions go through the store.
2. `components/` and `core/` never read globals (`window`, `document`, `S`, `ui`). Dependencies come in as arguments.
3. Each file has one exported factory or one feature entry. Target size is under 400 lines.
4. Views are functions of state. Writes happen only through named store actions.

## 3. What this step delivers

| File | Purpose | Status |
|---|---|---|
| `src/core/store.js` | State container with frozen state and batched notify | Written, tested |
| `src/core/component.js` | Component contract (pure render + delegated events) | Written, tested |
| `src/core/events.js` | `data-act` delegation | Written, tested via `closest` logic |
| `src/components/wall-card.js` | First extracted component, from `cardH()` | Written, tested (8 cases) |
| `src/features/home/grid.js` | Grid with feed ad rule (`>=6` items, `<adCfg().a`) | Written, tested |
| `src/features/home/index.js` | Home actions and composition | Skeleton; ordering rules not moved yet |
| `src/features/me/index.js` | Me page composition | Skeleton; section renderers not moved yet |
| `tests/core.test.mjs` | Node test suite, no browser needed | 8/8 passing |

`app.js` and `index.html` are unchanged in this step, so the shipped app behaves exactly as before.

## 4. Verification status (honest)

- Node 22: `npm test` → 8 tests pass.
- The wall-card markup was derived line by line from `cardH()`. A byte-for-byte comparison with the live function has **not** been run, because `cardH()` depends on the whole `app.js` runtime. The test suite checks the same rules (class names, `--i` wrap, rank badge, play badge, split label, ad placement).
- Not yet run in a browser. Nothing is wired into `index.html` yet.

## 5. Migration plan (next steps, each one a separate version)

1. (done here) Contract, store, first component, tests.
2. Frontend/backend/database separation (step 2): move `supabase-lite.js` and the catalog reads behind `services/catalog.js`, with the same return shapes.
3. Extract leaf components with no state: toast, sheet, icon set, ad slot. Each one gets a parity test against the old output.
4. Extract features in this order, smallest first: notifications, premium, onboarding, me, search, favorites, categories, popular, home, viewer last (most gesture state).
5. Move `app.js` to a composition root. Remove globals one feature at a time.
6. Build with a bundler only if needed. Until then, native ES modules load from `app.js` with `type="module"`, which keeps the GitHub Pages deploy unchanged.

## 6. Risks

- The viewer and gesture code (`fx`, `vg`, `busy`) depends on timing and DOM positions. Move it last and test on a real device.
- `ui` and `S` are read everywhere. Moving them into a store changes every read, so the migration must be done per feature with the old global kept as a shim until the last caller is gone.
- Service worker precache list in `sw.js` must include the new files once they are loaded by the app.
