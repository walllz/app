# Step 3: split app.js into core / features / services (first slice)

Status: **started, not wired in.** Same pattern as `arch-step2`: new modules are
added and tested, `app.js` keeps its own copies until each feature moves over.

## Why this is a slice, not the whole step

`app.js` is about 1,530 lines (257 KB) in one classic script. Most of it shares
mutable globals: `S` (saved state), `ui` (screen state), `walls`, `cur`, `MEDIA`,
`ADS`, and `render()`. Moving those without a real browser and a phone would be
a blind rewrite. The plan is to move the pure parts first, prove them equal to
the originals, then move each feature with its state, one at a time.

## Done in this slice

| File | Contents | Original in app.js |
|---|---|---|
| `src/core/escape.js` | `esc`, `san` | lines 4, 1245 |
| `src/core/text.js` | `norm` | line 320 |
| `src/core/random.js` | `rng`, `wuid` | lines 75, 127 |
| `src/core/version.js` | `vcmp` | line 550 |
| `src/core/merge.js` | `m3` (cloud sync 3-way merge) | line 1318 |
| `src/core/query-guard.js` | `UU`, `uq`, `inl` (UUID-only filter values) | lines 1320 |
| `src/core/format.js` | `fsz` (takes `fa` as a parameter), `sumv` | lines 293, 294 |
| `src/core/grid-ads.js` | `planAds` (ad slots snap to full rows) | lines 1505-1509 |

Each function is the same code as before, with no globals. `fsz` gets the digit
formatter `fa` as an argument instead of reading it from a global.

## How it is verified

`tests/core-pure.test.mjs` (8 tests) reads the original declarations from
`app.js`, evaluates them, and compares their output with the new modules on
sample inputs. If someone edits one side only, the test fails. A deliberate
change to the ad rounding in `grid-ads.js` was checked: the test catches it.

`npm test`: 198 pass, 0 fail, 3 skipped (the esbuild-dependent tests).

Not verified: running the app in a browser or on a phone. Nothing in `app.js`
was changed in this slice, so the running app is the same as before.

## Slice 2: notifications rules

`src/features/notifications/logic.js` holds the pure rules of `NT` (app.js lines
145-180): `notifType`, `normalizeNotifications`, `visibleNotifications`,
`unreadCount`, `planSync`, `agoLabel`, `notificationCard`. The clock (`now`),
the saved state (`nr`), `premium`, `fa`, `ic` and `esc` are passed in.

`planSync` returns the next `nr` and a mode (`init`, `fresh`, `none`) without
changing its input. The caller still does the side effects (save, toast, ring,
system notification, service-worker message). Not moved yet: `open`, `page`,
`poll`, `toggleSys`, `readAll`, `del`, because they call `render`, `ui`, `go`
and the DOM.

`tests/notifications-logic.test.mjs` (7 tests) evaluates the original `NT` from
app.js with a frozen clock and stubbed globals, then compares: type list,
stored list, visible/unread for free and premium users over 4 saved states,
the full sync result (state, toast, save, ring), `ago` in both languages, and
card markup. Five deliberate changes (14-day rule, audience rule, and the
minute / hour / day boundaries of `ago`) were each caught; the first test data
missed two of them, so edge cases were added.

## Slice 3: catalog model

`src/features/catalog/model.js` has `sanCat`, `buildCatalogModel(catalog, {fa,
isOwn})` and `pruneState(S, model)`. `applyCatalog` in app.js reads a catalog and
writes ten globals plus the saved state; the new code returns the same result
as plain data: walls, media, category covers, categories, authors (names, slugs,
verified flags), collections, and the English category names to register.
`pruneState` returns a new state without removed wallpapers, collections and
categories. `buildCatalogModel` returns null (like `applyCatalog` returning
false) for an empty or invalid catalog.

`tests/catalog-model.test.mjs` (7 tests) runs the original with stubbed globals
and compares every global, the state after pruning, the save count and the
English-name calls, on a messy cloud catalog, the shipped fixture, a catalog with
no authors and an unknown category, invalid inputs, and the shipped
`data/catalog.json` (0 wallpapers today, so both reject it). Eight deliberate
changes were each caught. Because the shipped catalog is empty, the comparison
on real content still has to be repeated once content is published.

Not moved: `loadAll`, `applySettings`, `adminToCatalog` and `DB`, which use the
network, IndexedDB and `window`.

Line numbers in this document are as of 1.9.148; 1.9.149 adds one line to
`WHATS`, so lines after 548 are one lower than listed.

## Slice 4: Wallzz+ and birthday gift

`src/features/premium/rules.js`: `isPremium`, `daysLeft`, `isActive`, `hasGift`,
`isAdFree`, `birthdayIn`, `purchaseSub`, `isPlanChange`, plus `subCardHtml`,
`giftCardHtml` and `birthdayBannerHtml`. `now` (ms), the saved state and the
markup helpers (`ic`, `fa`, `esc`, `dstr`) are arguments.

`tests/premium-rules.test.mjs` (6 tests) compares each function with the
original in app.js under a frozen clock, over 72 saved states and many birthdays
(today, tomorrow, yesterday, year wrap, 29 February). Edge values that matter:
a plan ending exactly now, exactly 7 days left (the "ending soon" line), a gift
ending exactly now. Ten deliberate changes were each caught. The first version
of the test data missed the "gift ends exactly now" case; it was added.

Not moved: `buy`, `celebrate` and the claim handler (timers, DOM, `render`).

## Next slices (in order, each with its own test and phone check)

1. **Wire slices 1-4 into app.js**: make `applyCatalog`, `NT`, `prem`/`active`/
   `left` and the cards call the modules. Needs a browser and phone check, and
   needs app.js to load the modules (it is a classic script today, so this
   means a small loader or a build step; decide that first).
2. **Cloud sync** (`SYNC`, lines 1304-1400): `m3` is already moved. Next is the
   `applySet` / `pick` / `mine` shape, using `user.service.js`.
3. **Viewer** (`detail`, the gesture and full-screen code, lines 467-830): last
   and largest. It depends on `ui`, the DOM and the animation state, so it needs
   the most manual testing.

## Rules for each slice

- Copy the code, do not rewrite it. Behaviour must match the original.
- Add an equivalence test against the original in `app.js` (see
  `tests/core-pure.test.mjs`) before the original is removed.
- Do not remove the original in the same change that adds the module. Remove it
  in a later release, after a phone check.
- Add the new test file to the `test` script in `package.json`.
