Wallzz PWA v1.4.0 - deploy
1) Upload ALL files (index.html, manifest.webmanifest, sw.js, icons/, screenshots/) to the same folder on an HTTPS host.
2) Open index.html once online; the install button / browser install prompt then appears.
3) Set APP_URL (search "APP_URL" in index.html) to your real address so shared links are correct.
4) Ads: paste your panel snippet into ADS.slots.b.html (banner) and ADS.slots.md.html (300x250). Tokens: {{id}} {{w}} {{h}}.

5) Desktop: Chrome/Edge show the install offer (in-page banner + address-bar icon + Settings entry). Safari on Mac: File > Add to Dock. Firefox desktop does not support installing web apps.

6) Settings now live at the bottom of the "Me" page. Purchase restore and demo subscription states are in the account-management sheet (gear icon on the subscription card / Wallzz+ banner). The last item of the "Me" page is Logout (or Login when signed out).

7) Version: change it in two places when you release - APP_VER in index.html (search "APP_VER") and VER in sw.js. Users can tap Me > Check for updates; a changed sw.js triggers the 'new version ready' prompt.

8) Content: put images in wallpapers/<category>/<type>/ and run  python3 tools/build-catalog.py  (guide in Persian: wallpapers/README-fa.txt).
   It writes data/catalog.json (+ thumbs/). Categories/authors/collections are edited in data/meta.json.
   data/schema.sql is the standard database schema for the online step (Postgres/Supabase). The app reads through the DB object in index.html (provider 'static' now, 'supabase' later).
9) Install diagnostics: Me > Install Wallzz on device shows a checklist (HTTPS, manifest, icons, service worker, install event).

10) v1.3.0: new search flow (tap the home search field -> search page with history -> results page with type tabs, related chips and creators),
    content-preferences page (Me > favorite categories), and the 3D Wallzz+ promo banner on the Me page.
    Search history is stored in S.sh (localStorage, max 12 items).

11) v1.3.1: Me page cleanup (profile header, merged sections, timer icon, toast icon mapping, Persian version digits).
12) v1.3.2: fixed home search field overlapping the tabs (CSS class clash).
13) v1.3.3: Me page sections reordered (Wallpaper, App, Help); logout moved into App.
14) v1.3.4: profile photo upload (Me > Edit profile; shown in the Me tab of the nav bar when logged in), auto-change labels follow theme colors, and the auto-change sheet reopens after "preview next wallpaper".
15) v1.3.5: English language added (Me > App > Language). Persian stays the default. English strings live in the I18N block of index.html (dictionary + rules); the UI flips to LTR automatically.

16) v1.4.0: Wallzz Admin is part of the package and the app reads what it publishes.
    - admin.html sits next to index.html (open  https://your-site/admin.html , or index.html#admin once to get an "Admin panel" row in Me > App on that device).
    - Workflow: edit in the admin -> "Preview in app" (index.html?preview=1, shows your unpublished changes, saves nothing) -> "Export for the app (.zip)" -> unzip next to index.html, replacing content.js and media/.
    - The app loads content.js first (wallpapers, categories, authors, collections, Wallzz+ plan texts, ad snippets, app URL, notifications). If content.js has no complete wallpapers it falls back to data/catalog.json, then to the built-in demo.
    - admin-backup.json next to admin.html is loaded the first time the admin opens in a browser (metadata only - the backup has no images, so re-add the images; those wallpapers show a red "!" until then).
    - The admin keeps its data in the browser it runs in (IndexedDB). Use Publish & backup > Export regularly; the zip is also the backup.
17) Notifications (new): admin > Notifications. Each item: title, message, style, what it opens (wallpaper / category / Wallzz+ / web address), audience (everyone / free / Wallzz+), show-from (future = scheduled) and hide-after times, optional system notification.
    - In the app: bell on the home page (badge = unread), list at Me > App > Notifications, toast for new items while the app is open, checked on open, on return to the app and every 10 minutes.
    - System notifications: the user turns them on in the Notifications page. They appear when the app/service worker notices a new item (app in background, or Periodic Background Sync on installed Chromium apps).
      Delivery while the app is fully closed on every device needs a Web Push server; sw.js already has a 'push' handler (payload {title,body,id}) for that step.
    - Read/dismissed state is per device (S.nr in localStorage).

18) v1.4.1: fixed flashing when sliding wallpapers in the viewer (the carousel is now updated in place instead of re-created) and the flicker of the home type tabs / green line (tab strip is kept between tab changes).
19) v1.4.2: logout row text uses the normal text color (icon stays red); "Check for updates" keeps its label (result is a toast only); "Favorite categories" row renamed "Content preferences"; content preferences now lets users type up to 5 custom categories and sends them with the preferences (stored in S.psug; TODO(backend) POST /api/category-suggestions).
20) v1.4.3: login page has only "Sign in with Google" (official G logo) with a Skip link under it.
21) v1.4.4: automatic wallpaper change is announced as a system notification ("A new wallpaper is ready", tap opens the next wallpaper). The page tracks the due time (S.auto.due) and tells sw.js, which also checks on Periodic Background Sync (installed Chromium apps; the browser decides the real interval). After install (appinstalled event, or the first launch of the installed app while permission is still undecided) the app asks for notification permission; turning on auto change also asks. Same on/off switch as other system notifications (Notifications page).

19) v1.4.5: Me page - notifications are now a bell icon (no label) at the left end of the profile header (also when logged out); "Content preferences" and "Downloads" swapped; "Help & support" now sits above "App". Auto-change sheet texts re-aligned (title, rows, section headings, segmented buttons, empty hints).
    Back button (Android/tablets/iOS swipe): Back closes the top layer first (tour > sheet > wallpaper viewer > sub-page > open category/collection > other tab -> home). On the home screen the first Back shows "press back again to exit" and a second Back right after really leaves. Logic: BK in index.html.

20) v1.4.6: wallpaper viewer header shows the wallpaper title (tap the round thumbnail to open the publisher; collections still show the publisher). Splash: flat black, no glow/shimmer, text appears sooner, shown ~0.7s longer.

21) v1.4.7: update + notification check run during the splash. A newer version (new sw.js) is downloaded, activated and applied (one automatic reload, guarded against loops) while the splash shows 'Updating...'; the content.js notification list is fetched in the same window and the new-notification toast appears right after the splash. Splash waits at most 4 s for these checks. Resume splash (installed app, away >10 min) does the same.

22) v1.4.8: Back button - the history guard entry is now pushed after the first real touch/click (Chrome skips history entries created without user interaction, which made Back leave the app at once). First Back on home shows "press back again to exit", a second Back within ~2.7 s leaves.
    Me page - "Replay the tour" now sits above "FAQ". Account sheet - "Restore purchase" sits right under "See Wallzz+ offer"; the "Account & purchases" label, the "Demo" section and the "Wallzz demo version..." note were removed.
    Demo: a refresh button next to the gear on the Wallzz+ / subscription card cycles the four scenarios (no subscription -> active -> ending soon -> expired).

23) v1.4.9: toast "Added to favorites" uses a filled heart and action toasts stay on one line; pull-down-to-refresh (custom, native browser refresh disabled) re-fetches the content and re-renders only the current page; Edit profile - green badge on the photo removed, the pick-photo button icon is green; device info under the app version is smaller (11px).

24) v1.5.0: wallpaper viewer - wider gap between the main wallpaper and its neighbours (26px), banner ad under the control buttons (hidden for Wallzz+). "More" sheet - order is now preview buttons, Add to collection, description, then tags (smaller) next to Report; the wallpaper ID moved to the end of the report sheet. Fixed taps on "New collection" being swallowed by a toast that sat on top of the sheet (toasts ignore touches while a sheet is open).

25) v1.5.1: sharing a collection now sends a deep link (#col-<index>-<title>) that opens that exact collection page (route() matches the title first, then the index).

26) v1.5.2: Edit profile - the email field is empty and optional unless the user signed in with Google; for Google accounts it shows the account email read-only. Non-Google logins no longer get a placeholder email.

27) v1.5.3: wallpaper viewer - a 'Preview' button now sits beside 'Set wallpaper' in the floating buttons (shown on a single tap on the image). Tapping it opens a small sheet to choose lock-screen or home-screen preview. The two preview buttons were removed from the 3-dot (More) sheet, and 'Add to collection' moved to the bottom of that sheet so the content (title, description, tags, report) sits higher.

28) v1.5.4: Content preferences now really change what is shown. Wallpapers in the chosen categories (or matching the user's own typed categories by title/tag/author) come first in the Home feed (every type tab) and in search results; one non-preferred item is mixed in after every 4 preferred ones so discovery continues. The Home 'Popular' heading becomes 'For you' when preferences exist; the collections row and category lists put matching ones first; the automatic wallpaper picks 80% of the time from preferred ones when its source is 'All wallpapers'. The Popular tab stays a pure likes ranking.

29) v1.5.5: Set-wallpaper sheet - closing note removed. Preview sheet - home first, then lock. The floating buttons over the wallpaper (Set wallpaper / Preview) and the navigation bar now use a frosted-glass (translucent + backdrop blur) look.

30) v1.5.6: Viewer - 16px more space above and below the big wallpaper; the Preview floating button is an eye icon only; the notification bell shows a small red bullet (instead of a number) whenever there are unread notifications (home bar and Me page); the system-notifications on/off row was removed from the notifications page.

31) v1.5.7: Navigation - the profile photo in the 'Me' tab is smaller (20px) with a 2px margin on every side so it matches the other nav icons.

32) v1.5.8: Navigation - darker frosted glass (dark theme: near-black translucent; light theme: a darker gray tint) and the selected tab is a darker glass pill with a soft inner highlight.

33) v1.5.9: Toasts - the action button (e.g. 'Add to collection', 'View', 'Try again') now works reliably on touch screens: the swipe-to-dismiss gesture no longer captures a normal tap (higher movement threshold, bigger tap area, action toasts stay 5s). Toasts also got a very light glass look (90% opaque + soft blur).

34) v1.5.10: 'Set wallpaper' floating button is now white frosted glass (dark text). The selected navigation tab is a light, more transparent glass pill with no stroke and no black fill.

35) v1.5.11: Updates are automatic. When a new version is found (at start, or when the app returns to the foreground - checked at most every 5 minutes) it is applied by itself and the page reloads as soon as nothing is being typed, viewed or edited. The 'new version ready - update' toast is gone; the manual 'Check for updates' row in the Me page stays. A guard prevents more than one automatic reload per 30 s.

36) v1.5.12: Fix - wallpapers flickered while sliding in the viewer. The frosted-glass blur layers (toast, floating buttons, navigation) kept re-blurring the moving pictures even when invisible; the blur now exists only while the toast/buttons are actually shown, and the navigation blur is off while the viewer is open.

37) v1.6.4 (was numbered 1.5.13): Navigation on phones is now a floating Telegram-style bar: 12px away from the left, right and bottom edges, fully rounded corners with a soft shadow; page content, toasts and the install banner were lifted to clear it. The desktop side navigation is unchanged.

Version numbering was reset from 1.5.13 to 1.6.4 (APP_VER in index.html and VER in sw.js must always match).

38) v1.6.5: Toasts - the icon colour now follows the meaning of the message (data-tone on #toast; mapping in tTone(), colours at the end of the CSS block): green = done, red = error/delete, amber = warning (logout, report, lock, offline), blue = info (notifications, tour, update/restore), pink = added to favorites, gold = Wallzz+, purple = gift, grey = turned off / removed from favorites. New icons: wifion ("back online", no slash) and info; new-notification / new-wallpaper toasts use the bell; the exit hint uses info; birthday uses the gift.
    Auto wallpaper change sheet - changes are now a draft: nothing is applied until "Save" (bottom of the form, next to "Cancel"). Cancel / closing the sheet discards the draft; "Preview next wallpaper" uses the draft and reopens the sheet with it. Save is disabled until something changed.
    "Wi-Fi only" is OFF by default (a one-time reset for existing devices, S.auto.wv). When ON, the automatic change waits while the browser reports a cellular connection (page tick + sw.js periodic check); if the browser cannot report the connection type it is treated as allowed.

39) v1.6.6: Navigation - the frame under the selected tab is now one persistent element (.npill, black at 15% opacity in every theme) that slides smoothly from tab to tab (and re-fits without animation on resize / rotation / language change). The old per-button background of the selected tab was removed. Logic: navPill() in index.html; honours prefers-reduced-motion.

40) v1.6.7: Navigation - the selected-tab frame opacity raised from 15% to 35% (black, .npill in the CSS block).

41) v1.6.8: Navigation (phones) - the floating bar's ends are stretched sideways (elliptical corners 60px/33px) and it has 14px side padding, so the selected-tab frame of the first/last tab stays inside the curve.

42) v1.6.9: Navigation (phones) - the stretched elliptical ends from 1.6.8 were reverted; the floating bar is back to its 1.6.7 shape (30px corners, 6px padding). The sliding selected-tab frame (35% black) stays.

43) v1.6.10: Popular page - the sub-title ("Most popular in the last 7 days...") now sits right under the heading, above the week/month/all-time switch.
    Home - compact header: when the real header (search bar + type tabs) scrolls out of view, a slim bar (#mh) slides in at the top and stays there with the same icons: search, the five type tabs (icons only, selected one in colour with a green underline), notification bell and Wallzz+. It overlays the page, so nothing jumps while scrolling. Logic: miniHdr()/miniPos() in index.html.

44) v1.7.0: Supabase backend. See supabase/README.md. New files: cloud-config.js, supabase-lite.js, supabase/schema.sql (replaces data/schema.sql). admin.html has a "Cloud (Supabase)" page (sign in, Publish, Pull). index.html reads the catalog from Supabase when cloud-config.js is filled, with Google sign-in and synced favorites/collections/downloads.

45) v1.7.7: Unassigned wallpapers (no category and/or author in the admin) are now shown in the app: no category -> category "سایر" (Other), no author -> "Wallzz". Only wallpapers with missing FILES stay out. Cloud users: re-run supabase/schema.sql (category_id may now be null).
    Auto wallpaper change: "change lock screen too" is OFF by default (one-time reset on existing devices, S.auto.lv); "Preview next wallpaper" opens the next wallpaper directly in the home-screen preview (tap it to return to the normal viewer).

46) v1.7.8 (admin 2.6.1): ads - the network's main script (Admin > Ads > Extra script URLs) no longer uses crossorigin=anonymous (it blocked scripts from servers without CORS headers, so banners stayed empty), a pasted <script src=...> tag is converted to its address, and banner snippets wait for the main script to load (max 6 s).

47) v1.7.9 (admin 2.7.0): ads - 'Extra script URLs' also accepts a full script block (inline code such as Yektanet's main script) besides plain addresses. Slots that are only a div (e.g. yn-bnr / ynpos-...) are placed first and the network script is started right after; if a slot appears after the script already ran, the script is run again (throttled) so the network can fill it. A fixed id (like ynpos-21806) can exist only once on a page, so a new slot with the same id takes it over from the older one.

48) v1.8.0 (was 1.7.10): ads / Wallzz+ plans now follow the admin reliably. Settings (plans, ads, app URL) are re-applied on every content refresh (pull-to-refresh, return to the app), ad slots that were already on screen are filled again when the ad settings arrive or change, and the last good settings are kept on the device so the first screen already uses them. New: open index.html?diag=1 to see where the app got its settings (cloud / content.js / data/catalog.json), the plans and ad snippets it received, the state of every ad slot, and a hint when the online catalog has no plans/ads (run supabase/schema.sql again) or the settings were never published.

49) v1.8.1: (a) Home type tabs (video / dual / 24-hour / battery) are always active; a type with no wallpapers shows its own empty state ("No battery wallpapers yet") and no longer breaks the page (the type header crashed when a listed category had no wallpapers). (b) Ad frames no longer go empty: a slot rebuilt by a page re-render receives the already filled ad content, and a slot emptied because another slot took the same fixed id (e.g. ynpos-...) is filled again when it scrolls back into view. (c) Viewer slider: neighbours (+-2) are fetched and decoded ahead, and the slides get backface-visibility:hidden to stop GPU flicker.

49) v1.8.4: logo is now flat white on black everywhere (splash, default profile avatar, Wallzz+ banner, app icons / favicon / apple-touch / maskable); all logo gradients removed. Store screenshots (manifest) re-shot in dark theme. cloud-config.js is filled with the Supabase project URL + publishable key (never put the sb_secret key in this folder).
50) v1.8.5: Wallzz+ page image mosaic: tilted more (-6deg -> -10deg, oversized so no empty corners), moves faster (~30 / 25 px/s instead of ~21 / 17), and rows are always full: the image list is repeated as needed for the screen width (also with only a few wallpapers). Speed is computed per row from the image count.
51) v1.8.6: removed the coloured glow (and the grey drop shadow) behind the main tab icons (wallpapers / video / battery / dual / 24h).
52) v1.8.7: bottom nav selected-item rectangle: opacity 35% -> 25%, white in the dark theme, black in the light theme.
53) v1.8.8: (a) Me > Check for updates: while the check runs the row says "Checking..." with a spinning icon (it waits for a new version that is still downloading, up to 8 s), then goes back to its normal label and shows the result toast. (b) Google sign-in: errors that Supabase puts in the address query (not only in the hash) are now picked up and shown as a clear message (provider not enabled, wrong Google keys, cancelled...); the raw reason is in ?diag=1 ("google sign-in") and in the console. The return address is always the page the login started on; inside a frame the login opens in the top window / a new tab (Google cannot load in a frame); the login buttons are re-enabled after Back or after 8 s instead of staying stuck on the spinner.

54) v1.8.9: (a) Home header: the notifications bell now sits next to the search field for everyone (the Wallzz+ button stays for non-premium users). The floating mini header shows only one of the two: Wallzz+ for non-premium, the bell for premium - never both. (b) Floating mini header and bottom nav now share the same transparency (78% light / 74% dark, same blur). (c) Bottom nav selected-item background: opacity 25% -> 5% (20 points less) in both themes.

55) v1.8.10: splash: the logo is exactly centred and bigger (132 -> 210 px, max 58% of the width); the name and version texts sit at the bottom edge with a gap. After the logo finishes drawing (~2 s) the splash now holds ~1.4 s before it fades (minimum splash time 2.4 s -> 3.4 s; after a long absence 1.9 s -> 2.9 s).


v1.9.1: login page - the animated Wallzz logo sits centred in the free space above the content and stays; the background is four of the app's own wallpapers at 50% opacity with a very slow zoom and soft cross-fade (9 s each); the area under the texts/buttons stays dark like the Wallzz+ page. With 'Live preview' off the background is a still picture.

----- v1.9.8: Wallzz name + PWABuilder -----
App name is now "Wallzz" (manifest name/short_name, <title>, application-name, apple-mobile-web-app-title, notification titles).
manifest.webmanifest (linked from index.html) and sw.js (registered from index.html) are the only manifest/service-worker files.
The old manifest.json (auto-generated by PWABuilder with a wrong start_url) was removed - do not upload it.
PWABuilder: host over HTTPS, open https://<your-site>/ in pwabuilder.com. Serve .webmanifest as application/manifest+json (GitHub Pages does).

----- v1.9.9 -----
Me > settings order: Live preview, Content preferences, Auto wallpaper change, Saved storage, Downloads.
Content preferences page: shorter texts (title, hint, buttons "ذخیره" / "بعداً").
First login: right after signing in (only once, and only if no preferences are saved yet) the Content preferences page opens before Home. Flag: S.pAsked in localStorage "walls:v1".

----- v1.9.10 -----
Bottom navigation: every label now uses the selected item's bold weight (700).

----- v1.9.11 -----
Wallpaper viewer: swipe DOWN = full-screen preview (image fills the screen, the "Set wallpaper" + eye buttons stay visible); swipe UP = back to the normal viewer.
A "پیش‌نمایش" checkbox at the top (full-screen only): ticked = hides every label/button over the image (header, set-wallpaper buttons, battery %, clock/home-screen mock-ups); unticked = they return.
Back button / hardware back leaves full screen first. Desktop: arrow down / arrow up keys. Left-right swiping between wallpapers still works in full screen.

----- v1.9.12 -----
Popular collections now have ad slots: on the "مجموعه‌های محبوب" page (after every 6th collection + one at the end) and under the collections row inside typed tabs (same as Home).
Tapping the active bottom-nav tab again returns to that tab's main page (Home: back to the "all" type tab / no category; Categories: category list; Popular: no category; Favorites: all favorites).
Popular always starts on Monthly (default range = month; entering the Popular tab resets it to Monthly).

----- v1.9.13 -----
Bottom navigation behaves the same on all five tabs: tap the active tab = back to that tab's main page (Home also clears the search box and horizontal strip positions); tap again while already on the main page = smooth scroll to top.

----- v1.9.14 -----
Search results page: the related-tag chips row and the "سازندگان" (creators) row were removed. The result tabs (all / video / dual / 24h / battery) and the wallpaper grid remain. Search matching itself is unchanged (title, tag, creator name, category).

----- v1.9.15 -----
Badges over images are smaller (20px high, 12px icons; the video play badge too). Category and collection cards (Categories page, Home rows, type-tab rows) use exactly the same badge size.

----- v1.9.16 -----
Ads: a slot takes NO space (label, close button, frame all collapsed) until its creative has really loaded (image decoded, frame loaded, AdSense "filled", or a sized widget such as the Yektanet banner). When it loads the slot expands and fades in. A broken/blocked/unfilled ad stays collapsed. A slot that was already shown keeps its space when the page re-renders. The empty "جای بنر" placeholder is no longer shown to users. In the wallpaper viewer the bottom ad area also gives up its spacing while empty.
Note: a few networks only fill slots that are visible; collapsed slots stay in the layout (width kept) so common networks still fill them - if one network does not, tell me which and I will special-case it.

----- v1.9.17 -----
Wallpaper viewer: the eye (preview) button next to "Set wallpaper" was removed. Only the Set wallpaper button floats over the image now. (Full-screen preview with the top "پیش‌نمایش" checkbox, via swipe down, stays.)

----- v1.9.18 -----
Wallpaper viewer, full-screen mode: the publisher photo (circle), the wallpaper name and the type/category tags are no longer shown in the top bar, and sliding between wallpapers (swipe, mouse wheel, arrow keys) is disabled while in full screen. Back button, the top "پیش‌نمایش" checkbox and the Set wallpaper button stay. Swipe up still leaves full screen.

----- v1.9.19 -----
Fixed the flash when sliding between wallpapers in the viewer: for a split second the bottom buttons (share / download / like / more) jumped to the top of the screen and the bottom was empty. Cause: the carousel's temporary "no transition" class was named `nt`, which collides with the global `.nt` night-layer class (position:absolute; inset:0). Renamed it to `ntr`.

----- v1.9.20 -----
No more full-page refresh: (1) Wallzz+ page - choosing a plan only moves the highlight and updates the button label (the backdrop and animations keep running). (2) Collection page - tapping the save (heart) button only toggles the heart. (3) Liking/unliking inside the wallpaper viewer no longer rebuilds the page behind it, so the list (Favorites / collection) stays stable and the viewer never jumps to another wallpaper; the page refreshes when the viewer is closed.

----- v1.9.21 -----
(1) The publisher's profile circle (wallpaper viewer header, collection page header, publisher page) now shows the app's default profile picture instead of a wallpaper image.
(2) Full-screen wallpaper preview: the back arrow becomes a close (X) icon.
(3) Full-screen preview: a swipe in ANY direction (up, down, left, right) - or an arrow key / mouse wheel on desktop - goes back out of the preview. Outside full screen nothing changed (swipe down still enters it, left/right still slides).

----- v1.9.22 -----
Wallpaper viewer: tapping "Add to collection" now also likes the wallpaper if it was not liked yet (the heart lights up right away). Removing it from a collection does not remove the like.

----- v1.9.23 -----
App name unified to "Wallzz" everywhere it is shown on its own (splash, login logo, Wallzz+ pill/banner/page logo, share titles, default publisher name, install/notification titles, English UI, admin panel). Persian sentences and multi-word Persian phrases that contain "والز" are unchanged. Internal keys (storage keys, cache names, WALLS_CLOUD / WALLS_CONTENT) are intentionally unchanged so existing data and installs keep working. Downloaded/shared image files are now named wallzz-<id>.

v1.9.23 (addition): drag to skip - the first-run tour can be flicked away in any direction (touch or mouse), and the install banner can be dragged sideways/down (same as "Not now"). Back-button double-press exit was verified unchanged: 1st Back on home shows the toast, 2nd Back exits.

----- v1.9.24 -----
Wallpaper viewer - the full-screen preview now follows the finger.
(1) Swipe DOWN: the picture grows continuously with your touch (its box is interpolated every frame, corners straighten, neighbours fade); the header, the three round buttons and the ad slide/fade away at the same pace, and the "Set wallpaper" button glides down and fades in. Release past ~40% of the pull (or flick quickly) = completes smoothly; release earlier = springs back. Logic: fxGeo / fxSet / fxAnim / fxEnd in index.html (search "v1.9.24").
(2) In full screen a swipe in ANY direction shrinks the picture back the same way (follows the finger, settles on release, then the header/buttons ease back in). The X button, the Back button and the arrow keys use the same smooth animation. prefers-reduced-motion = instant switch.
(3) The picture is moved by changing its real box (left/top/width/height) and the .fs class is switched only at the very end from the identical box, so there is no jump or flash at the hand-over.
Haptics (small vibration, same 12 ms pulse as liking): like / add-to-collection like / double-tap like; important toasts (done, saved, deleted, Wallzz+, gift, warnings = 12 ms; errors = double pulse; "removed" = lighter 8 ms; plain info and automatic toasts like "back online" stay silent); entering / leaving the full-screen preview (8 ms); pull-to-refresh trigger (8 ms); choosing a Wallzz+ plan (8 ms).
Me > App > "لرزش / Vibration" switches all of it off (S.hap). hap() / hapToast() live next to likeFx(). iOS Safari / iOS PWAs have no Vibration API, so iPhones stay silent; Android Chrome works.

----- v1.9.25 -----
Wallzz+ colour: every gold accent of Wallzz+ now uses the Wallzz+ colour gradient (the same one as the "+" in the logo) - header Wallzz+ button border + crown icon, mini-header crown button, subscription card crown, "pro" toast icon, VIP avatar ring + crown badge, first bullet of the Wallzz+ page. Defined once as --wpg (CSS) and #wpg (SVG stroke) in index.html.
Navigation: the profile photo of the "Me" tab has a gradient ring while the tab is active; when inactive the ring is white (dark theme) / black (light theme) like the other items.

----- v1.9.26 -----
TWA / PWABuilder: added .well-known/assetlinks.json (fill in package name + SHA-256), .nojekyll (so GitHub Pages serves .well-known) and TWA-FA.txt (Persian guide). This removes the Chrome address bar at the top of the Android APK once Digital Asset Links verify. No app code changes.

----- v1.9.27 -----
Wallpapers page: the "دسته‌بندی‌ها" heading with its arrow is removed; only the category cards row remains. Double-tap-to-like now works only in the normal viewer, not in full screen.

----- v1.9.28 -----
Restore purchase moved from the subscription-management sheet (gear on the Wallzz+ card) to the bottom of the Wallzz+ page, next to Terms of use and Privacy. FAQ text updated (fa + en).

----- v1.9.29 -----
- A wallpaper can belong to several categories (it shows in every one of them: category page, home filter, search, collections by category).
- Category cards use the cover wallpaper chosen in the admin (first wallpaper of the category when none is chosen).
- Cloud: run supabase/schema.sql once more (adds wallpaper_categories and categories.cover_wallpaper_id; catalog_json returns "categories" per wallpaper and "cover" per category).

----- v1.9.30 -----
- Getting a Wallzz+ plan (new or changed) now shows a full-screen animated celebration (crown, rings, confetti, benefits) instead of the small toast. Close: X, button, tap outside, swipe, Esc or system Back. Motion is skipped when the device asks for reduced motion.

----- v1.9.31 -----
- The wallpaper viewer shows a small, thin line under the title telling which section it was opened from (For you, Popular + range, Favorites + collection name, Collection, Downloads, Category, Search results, Recent activity, Notification, Next wallpaper).

----- v1.9.32 -----
- On the type pages (24-hour, Dual, Battery, Video) the section heading above the wallpaper grid now shows the type's own title instead of "Popular".

----- v1.9.33 -----
- A wallpaper grid that starts directly under the type tabs (home search results) now has the same 12px top gap as the Video tab.

----- v1.9.34 -----
- Search results page: the type tabs now use the same order, icons and titles as the home type tabs (Wallpapers, Video, Battery, Dual, 24-hour) in Persian and English. The Dual tab no longer shows "Couples" in English.

----- v1.9.42 -----
- Me page: the Wallzz+ promo banner and the subscription card are hidden while the user is logged out.
- Tapping the buy button while logged out shows the "log in first" toast and then opens the login page by itself. After a successful login (demo or Google) the user lands back on the Wallzz+ page (flag kept in sessionStorage for 10 minutes so it survives the Google redirect).
- App-icon shortcut renamed "Wallpaper of the day" (manifest url ./index.html#today). It opens the viewer with two swipeable wallpapers: the wallpaper of the day (picked by date from all wallpapers, same for everyone, changes at local midnight) and one random wallpaper from the user's content preferences (random from all wallpapers when no preferences). The viewer label shows "Wallpaper of the day" / "For you". #next is unchanged and still used by the auto-change notification. Already-installed apps get the new shortcut when Chrome refreshes the manifest (or after reinstall).

----- v1.9.43 -----
- Me page header (profile header when logged in, "Me" title row when logged out) now has 20px space above and below instead of touching the edges.

----- v1.9.44 -----
- Collections lists now share the layout of the "Popular collections" page (vertical rows: thumbnail, name, counts, creator): the creator page's collections and the saved collections on the Favorites page. The home page keeps its horizontal preview row, which opens the full list. One shared row builder (cli) is used by all lists.

----- v1.9.45 -----
- Edit profile: the Cancel / Save buttons are pinned to the bottom of the screen (they no longer scroll away), the bottom menu is hidden on this page like on the other full-screen forms, and the confirm button is now called "Save" (FAQ text updated, fa + en).

----- v1.9.46 -----
- Unread notifications now have a calm, continuous motion: the bell icon sways softly every ~6 s, the red badge breathes (soft ring), and the unread dot on notification cards pulses slowly. Everything stops when there is nothing unread, and is switched off for "reduce motion" devices.


21) v1.9.51: dynamic fixed-size banners. The admin (v2.11.0) can publish any number of banners, each with its own size, device (phone <768px / tablet 768-1023px / desktop >=1024px / any) and places (lists, viewer, home). The app picks the banner for the current device and place; with no match it uses the default b / md banners exactly as before. Fixed-size banners are scaled down only when wider than the screen.

22) v1.9.52: bottom nav - the Me tab's photo now has the same 22px box as the icons (label no longer sits lower); unselected photo has a white outline.

23) v1.9.53: auto wallpaper change - the next wallpaper is chosen ahead of time (S.auto.nid) and sent to the service worker. At the due time the system notification says the new wallpaper is ready, names it, shows its image (when it is a normal image URL) and has a Download button; tapping the notification opens that wallpaper in the viewer, tapping Download opens it and downloads it at once (#dl-<id>). Browsers cannot set the wallpaper by themselves, so the final Set wallpaper step stays in the viewer.

24) v1.9.54: auto-change notification sender order - a real Web Push with {t:'auto'} is shown at once; if no push arrives, Periodic Background Sync (re-registered whenever auto change is on, asks for the shortest interval the browser allows) sends it after the due time. Both move the due time on, so it is never sent twice. The app does not create a push subscription yet: that needs a push server (VAPID keys).

25) v1.9.55: SEO. index.html now has a keyword title and description (Persian, switched to English when the app language is English), canonical, robots, Open Graph / Twitter card, JSON-LD (WebSite + WebApplication), font preconnect and a <noscript> fallback with the categories. admin.html is noindex. New robots.txt (blocks admin.html, admin-backup.json, supabase/, tools/) and sitemap.xml. The site address https://walllz.github.io/ is used in canonical, og:url, og:image, robots.txt and sitemap.xml: replace it with your real domain (search "walllz.github.io").

26) v1.9.56: deleting a Favorites collection now has a checkbox "remove the wallpapers from Favorites too" (off by default). When on, the collection's wallpapers are also removed from Favorites and from the other collections.

27) v1.9.57 / admin v2.12.0: ad banners. (a) Every size now names its device (default banner size table, size presets, the places table) and each banner card shows which devices it fits on without scaling. (b) Four new places for custom banners: Categories page, Favorites page, Search results, Me page (they show only when a custom banner exists for that place and device, so nothing changes until you add one). (c) The token buttons ({{id}}, {{w}}, {{h}}) have hover tips and a "What are tokens?" help box.

28) v1.9.58: (a) Subscription cards (Wallzz+ card, expired card, promo banner): the demo-state refresh button is gone; tapping the card itself now cycles the demo state (the gear and the renew / see-offer buttons still work as before). (b) Auto wallpaper change: the "Enable" row is replaced by a switch on the same line as the title; the "A collection" source is disabled while you have no collections.

29) v1.9.59: (a) Notifications: the "Mark all as read" button now has a double-tick icon. (b) Bottom navigation: the "Favorites" tab label is shortened (Persian: علاقه‌ها; the page itself is still titled Favorites).

30) v1.9.60: Content preferences: the "selected categories are shown first" note now sits right under the title, and the "Later" button uses the same gradient as "Save".
31) v1.9.61: Favorites: an ad banner now sits above the wallpapers, right under the saved collections (when there are any). It uses the admin's "favs" banner for the device, or the default banner. The old bottom banner on this page was removed.
32) v1.9.62: Wallzz+ celebration screen: plan-change title is now "اشتراک شما بروز شد" with the line "تغییرات تازه‌تان از همین حالا فعال است."; the close X sits on the right; the big badge's shine is slower and softer; the hint under the start button was removed.
33) v1.9.63: Wallzz+ subscription card (active / ending soon): only the top-left settings button remains (the bottom renew button was removed) and its icon is pure white. The expired card is unchanged.
34) v1.9.64: Favorites > saved collections now use the same tall cover cards in a horizontal row as the popular collections on Home (was a vertical list).
35) v1.9.65: Favorites: "new collection" is now a plus chip at the end of the collection chips (the two-button row under them was removed); "edit collection" moved to an icon button in the top action bar (disabled while "All" is selected).
36) v1.9.66: The round settings button in the top corner of the Wallzz+ card is no longer shown on the purple (no subscription) card and the gray (expired) card; it stays on the active / ending-soon card.
37) v1.9.67: Terms of use page added (terms.html, English + Persian, switch at the top; ?lang=fa opens Persian). The "Terms of use" link at the bottom of the Wallzz+ page now opens it in a new tab; it is served network-first with an offline copy and never replaces the app shell in sw.js. Before publishing replace [YOUR-CONTACT-EMAIL] in terms.html (twice). The Privacy link is still a placeholder.
38) v1.9.68: Privacy policy page added (privacy.html, English + Persian, same switch as terms.html). The "Privacy" link on the Wallzz+ page now opens it in a new tab; sw.js treats it like terms.html (network first, own offline copy, never replaces the app shell). Replace [YOUR-CONTACT-EMAIL] in privacy.html (twice). If you add analytics, a payment provider or other third parties, update section 5 of privacy.html.
39) Admin v2.13.0 (app unchanged, still 1.9.68): Ads page reorganized - 1) Coverage table (place x device: how many active banners show, "any" = an Any-device banner is used, "Default" = the default banner is shown), 2) Banners grouped by device (Phone / Tablet / Desktop / Any) with a #position badge, 3) Ad network script, 4) Default banners (fallback, collapsed). Banners are stored sorted by device; inside a device the list order is the rotation order in the app (top first, up/down arrows stop at the ends). Data shape per banner: {id, name, dev, w, h, place[], html, on}; existing content.js / backups keep working.
40) Admin v2.13.1: Coverage table fix - the Favorites page already shows the default banner when no custom banner exists (the app calls AD directly there), so it now reads "Default" instead of "—" like the other three default places.
41) v1.9.69 (admin v2.14.0) - ad revenue group 2:
 a) Viewer banner refresh: while swiping in the wallpaper viewer the banner is loaded again after 5 new wallpapers AND at least 30 s since it was last loaded (not when the page is hidden, not for Wallzz+ / gift users). The slot keeps its height while the new creative loads. Check your ad network allows reloading a position this way.
 b) Feed density: first ad after 9 wallpapers, then every 15 (was every 18). Change it in Admin > Ads > Feed density (empty = defaults; stored in content.js as ads.feed {first, every}).
 c) New banner places (Admin > Ads): dl (downloads page, in the feed + short lists - replaces the default ad there), author (creator page, same), col (below a collection's wallpapers), notifs (below the notification list), setwp (under the Home / Lock / Both buttons of the Set wallpaper sheet). col / notifs / setwp show only when a banner is made for them; dl / author fall back to the default banner like the feed.
 d) The single-holder rule of the ad runtime still applies: two slots that use the same network id cannot both be filled while both are on screen, so give setwp (and every other place that can be on screen together with another one) its own position / id.
42) v1.9.70 (admin v2.15.0) - static banner sizes:
 a) The default banners no longer change size with the screen. Banner (b) is always 320x100 and Medium rectangle (md) is always 300x250 on phone, tablet and desktop (before: b went 320x100 / 468x60 / 728x90 by width). Other sizes / devices: use Admin > Ads > Custom banners (each has its own fixed size).
 b) The ad code now sits in a fixed-size clipped box (.abi). The app no longer measures the creative and no longer resizes the slot to it, so an ad network that sizes itself dynamically (Yektanet native / responsive positions included) cannot change the slot. Only when the screen is narrower than the banner is the whole box scaled down (never cut off).
 c) Admin: every code field says what it is for ("Snippet for 320x100", with the device on custom banners); the default slots show one fixed size instead of the responsive table; the Coverage table shows which default size is used; a hint appears when the code itself mentions a different size (for example 728x90 inside a 320x100 slot).
 d) IMPORTANT: sizes are fixed on the app side, but the size of a Yektanet position (ynpos-21807 = Banner, ynpos-21806 = Medium rectangle) is set in the Yektanet panel. Set 21807 to exactly 320x100 and 21806 to exactly 300x250 (or change the size in the admin to match what the panel has); anything bigger is clipped.

v1.9.71: Service worker - generated SEO pages (/w/, /c/, /a/, /collection/) are cached under their own URLs and no longer overwrite the cached app shell (index.html). Domain is now wallzz.ir. See ARCHITECTURE.md.

v1.9.76: All headers (.ph, .cph, .srb, #mh) have one height (44px content, 8px above and below, 1px edge, plus the top safe area), their content is vertically centered, and they leave the same gap below (--hm, 8px; was 0 or 6px). Change --hm to move the content up or down for all pages.

v1.9.75: Page headers (.ph, .cph, .srb) now grow to the screen edges (no side gap): the glass background is full width while the header content keeps its place. Uses --bl and --navw at the end of the stylesheet; main has overflow-x:clip so the bleed never makes a horizontal scrollbar.

v1.9.74: Navigation and all page headers (.ph, .cph, .srb, #mh) share one glass style through the --gl-bg / --gl-bd / --gl-bf variables at the end of the stylesheet (same tint, blur(20px) saturate(1.6) and edge, light and dark). Change the look in one place.

v1.9.83 (PWA step 7 - deep links): every kind of link now ends on the right screen.
  Routes (hash): #w-<id> wallpaper, #c-<category-slug>, #a-<author-slug>, #cs-<collection-slug> (new), plus the old #col-N, #popular, #categories, #favs, #me, #notifs, #today, #n-<id>.
  DL in app.js turns any of these into a route: https://site/#w-x, https://site/w/x/ c/x/ a/x/ collection/x/ (the static pages), web+wallzz://w/x, a link shared into the app.
  Installed app: manifest has protocol_handlers (web+wallzz:// -> index.html?link=...), share_target (GET; a Wallzz link shared to the app opens it) and handle_links=preferred (desktop Chrome/Edge open site links in the app; Android WebAPK does it by itself for links inside the scope).
  launchQueue (end of app.js) routes the address the app is launched with while it is already open - launch_handler is focus-existing, so before this the home-screen shortcuts (#today, #favs, #notifs) only focused the window.
  A static page opened inside the installed app jumps to the same screen of the app (one inline line added by tools/build-pages.py: run it again and redeploy for the pages to get it).
  Offline: a /w/ /c/ /a/ /collection/ page that was never opened redirects (sw.js) into the cached app on the matching screen instead of the offline page.
  Authors and collections need their slug in the catalog (authors[].slug, collections[].slug: already in catalog_json()). iOS has no Universal Links for web apps: a link opens in Safari, where the page's 'تنظیم در اپلیکیشن' button reaches the app only if it is open; web+wallzz:// and share target are not available on iOS.

v1.9.82 (PWA step 6 - Web Push): real server push. Client: PUSH in app.js (subscribe / register with save_push_subscription / unsubscribe + delete_push_subscription) hooked into the existing consent flows only (Notifications switch, install sheet, auto change); re-registers at most weekly or when plan/language change; a changed vapidKey re-subscribes by itself. sw.js: push handler (shows the notification, or just refreshes the list when the app is open and focused), pushsubscriptionchange re-subscribes and re-registers. Server: supabase/migrations/003_push.sql (push_subscriptions + two RPCs + notifications.pushed_at), supabase/functions/send-push/index.ts (due notifications by cron, or one notification on demand; audience; removes dead subscriptions), admin button 'Send push now'. cloud-config.js got vapidKey (empty = off). Setup steps: supabase/README.md -> 'Web Push'.\n\nv1.9.81 (PWA step 5 - iOS splash): 30 launch images in splash/ (iPhone SE up to 16 Pro Max portrait; iPad mini/Air/Pro portrait + landscape), same look as the in-app splash (black, logo, 'Wallzz'). The <link rel="apple-touch-startup-image"> tags sit in index.html between <!-- ios-splash:start --> and <!-- ios-splash:end -->. Regenerate (new device, new logo) with  python3 tools/build-ios-splash.py  (needs playwright + pillow). iOS reads the tags only when the app is added to the Home Screen: existing iOS installs must remove the app and add it again. iPhone landscape has no image (iOS shows black).

v1.9.80 (PWA step 4 - service worker rewrite): sw.js core rebuilt. Five caches (shell per version, pages, data, images, notification state); install precaches CORE strictly and the rest best-effort (one missing optional file no longer blocks an update) and bypasses the HTTP cache; navigation preload on; shell/SEO/terms/privacy/data are network first with a 2.5-3.5 s timeout then the cached copy, so a slow network no longer freezes the app; fonts, icons and app.js?v= are cache first; other files are stale-while-revalidate and the refresh is kept alive with waitUntil (it used to be cut off); HTTP 4xx from the server is shown as is (only timeouts, network errors and 5xx fall back to cache); cache writes never throw on a full quota; data/content.js live in their own cache so they survive a release. Release steps unchanged: bump VER in sw.js, APP_VER and the app.js?v= tag in index.html. The notification and Background Sync code below the fetch part is untouched.

v1.9.79 (PWA step 3 - Background Sync): a report sent while offline (or when the request fails) is no longer lost. The page hands it to sw.js, which keeps it in IndexedDB ('walls-outbox') and sends it as soon as the browser has a connection, even if the app was closed (Chromium: 'sync' event, tag walls-outbox). Safari/Firefox have no Background Sync, so the same outbox is flushed when the page opens and when it comes back online. Queued rows go out with user_id=null (the service worker has no sign-in token; the reports policy allows it) and are dropped after 7 days or when the server refuses them for good (4xx). Favorites / collections / settings (SYNC) need the token, so when their upload fails the page registers 'walls-user': an open page is woken and retries at once; if the app is closed, the next open pushes the pending changes (arm(3e3) after start). Code: BGS at the end of app.js, outbox block at the end of sw.js.\n\nv1.9.78 (PWA step 2 - offline page): new offline.html (self-contained, Persian/English, light/dark, retry button, reloads by itself when the connection returns). sw.js precaches it and serves it when a navigation fails and nothing is cached: generated SEO pages (/w/, /c/, /a/, /collection/) that were never opened before, or the very first visit made offline. The app itself still opens from the cached index.html when offline. Also fixed: an error response (404/500) is no longer stored as the app shell.

v1.9.77 (PWA step 1 - manifest): manifest.webmanifest now lists icons 96/144/192/384/512, maskable 192/512 and a monochrome 512 (Android 13 themed icons), every shortcut has its own icon, and handle_links=preferred makes wallzz.ir links open in the installed app. New files: icons/icon-96.png, icon-144.png, icon-384.png, monochrome-512.png.

v1.9.73: (1) The main inline script moved out of index.html into app.js (loaded with defer as app.js?v=<version>, precached by sw.js). When you change app.js, bump the version in the script tag, in sw.js (VER and the SHELL entry) and in window.APP_VER. (2) Vazirmatn is self-hosted: fonts/ holds Arabic and Latin subsets for weights 400, 600 and 700 (SIL OFL, see fonts/OFL.txt); the Google Fonts link is gone, so privacy.html no longer mentions Google Fonts.

v1.9.72: (1) Catalog text (titles, category / author / collection names) is cleaned once in applyCatalog (sanCat): < > removed, " becomes the typographic quote, so it is safe inside HTML and attributes. (2) Pinch zoom is allowed on normal pages (viewport meta no longer forbids it); it is still blocked while the wallpaper viewer or a sheet is open. Double-tap zoom stays off (touch-action: manipulation). (3) Restore purchase now says it is not active yet instead of claiming a request was submitted. (4) sw.js caches Supabase Storage images (cache 'walls-img', CORS fetch, max 250 files, files over 4 MB skipped). (5) admin-backup.json is no longer published by the deploy workflow and is no longer listed in robots.txt; the admin falls back to its defaults when the file is absent.

v1.9.88 (quality step 1 - Lighthouse CI): new workflow .github/workflows/lighthouse.yml (pull request, push, weekly on the live site, manual), config quality/lighthouserc.cjs, summary table quality/lh-summary.py, progress file quality/README-fa.md. No app code changed; the version is bumped only to keep the release convention (APP_VER, VER, app.js?v=). pages.yml now also leaves the quality/ folder out of the published site.

v1.9.89 (quality step 2 - Error tracking): new errlog.js (loaded before app.js, precached by sw.js) sends JavaScript errors, unhandled promise rejections, failed images/scripts of our own site and Supabase, failed API calls (HTTP 5xx, from supabase-lite.js) and service-worker registration failures to the new table client_errors. Anonymous: no user id / IP / e-mail, short browser+OS name only, addresses without query/hash, tokens and e-mails scrubbed. Same error once per device per day, 5 per page load, nothing offline, on localhost, in ?preview=1, or with Do Not Track / Global Privacy Control. RUN supabase/migrations/008_error_tracking.sql (needs 006) once, then admin v2.17.0 shows grouped errors under Errors. privacy.html (EN + FA) describes the reports and the 14-day retention. Tests: node quality/tests/errlog.test.js (also run by .github/workflows/tests.yml). Release steps: VER in sw.js, APP_VER and both script tags (errlog.js?v= and app.js?v=) in index.html.

v1.9.90 (quality steps 3-9): anonymous analytics (analytics.js, migration 009), Real User Monitoring (rum.js, migration 010),
synthetic latency monitor (quality/synthetic, every 6 h), Playwright offline/cache and cross-browser tests (quality/e2e),
k6 read-path load test (quality/load, staging only), periodic security workflow (gitleaks, Semgrep, live headers, ZAP baseline,
read-only DB audits). Steps and status: quality/README-fa.md and security/README-fa.md.
Release steps: VER in sw.js, APP_VER and the ?v= tags in index.html (checked by quality/tests/version-sync.test.js).

v1.9.95: Skeleton loading on first paint. index.html now ships the skeleton (same markup as SK() in app.js) inside <main id="view">; render() replaces it and removes aria-busy. Checklist step 1 (UX / Skeleton Loading). No other behaviour changed.
v1.9.99: Image placeholders (checklist UX / Skeleton Loading, step 2). CSS shimmer on .fc/.wide/.rc until app.js marks the box .imok (load, loadeddata or error, plus a MutationObserver sweep for boxes added later). Version bumped in sw.js and index.html (APP_VER and ?v= tags).
v1.9.100: Ad network script deferred (checklist Performance / third-party scripts). app.js: adGate() opens on the first interaction (via requestIdleCallback) or AD_WAIT=3500 ms after load; load() and again() respect it. rum.js sends ver, ads and metric ADS; run supabase/migrations/011_rum_ads.sql first. Compare releases with query D2 or rum_ads_impact(14). Version bumped in sw.js and index.html.
v1.9.101: Image sizes (checklist Performance / images, step 2). Admin 2.18.0 writes thumb-<stamp>-w360|w720|w1080.webp per wallpaper; the -w360 address is the stored thumbnail and the marker. app.js: imgAttrs() gives grid cards srcset 360/720 and viewer cards 720/1080; bigUrl() makes warm() preload the size the browser picks; wallFile()/prepShare() use fullUrl(). First publish after the update converts old .jpg thumbnails (all wallpapers show as changed once). tools/build-catalog.py writes the same three sizes into thumbs/. sw.js IMG_MAX 400. No migration. Version bumped in sw.js and index.html.
v1.9.102: CSP as a header + Edge Function rate limits (checklist Security, step 9). security/cloudflare-worker.mjs + edge-headers.mjs + wrangler.toml (deploy with wrangler; needs the domain behind Cloudflare). api/edge/rate-limit.mjs is used by supabase/functions/send-push (failed-auth limit) and api/edge/index.ts (60 writes / 600 reads per 10 min). Run supabase/migrations/012_rl_peek.sql BEFORE deploying the functions. Version bumped in sw.js and index.html; app code unchanged.

v1.9.103 (code splitting, checklist 8.10): the Me page, FAQ and auto-change sheet moved out of app.js into chunks/me.js and load on first use (import() with the release number). Nothing to do on the server. Upload everything as usual; the service worker precaches the chunk. The viewer and Wallzz+ code are not split yet (see CHANGELOG.md).

v1.9.104 (SEO step 1): tools/build-pages.py can read content.js (--from-content), refuses to publish an empty catalog, splits the sitemap into an index above 45,000 URLs, and (--patch-index) fills the noscript fallback with real category and collection links. Search Console / Bing steps: docs/SEO-WEBMASTER.md.

v1.9.105: wallpaper cards show badges and labels only on dual wallpapers; the Popular collections heading is hidden when empty. Admin 2.19.0: English category names (exported as nameEn; cloud needs supabase/migrations/013_category_name_en.sql once); deleting a category asks whether to delete its wallpapers too.

v1.9.106: Me page - vibration setting removed (haptics always on); live preview row shown only when there are video, 24-hour, dual or battery wallpapers. Content files unchanged.

v1.9.107: Admin 2.20.0 - drag a rectangle to select wallpapers, drag cards to reorder, drop files on the list to add them (one file opens the form, several open a review form). Content files unchanged.

v1.9.108: after an update, the new version shows its changes once ("What's new"). Notes live in WHATS in app.js; add one entry per release.

v1.9.109: plain image cards no longer show the live mock-up. Admin 2.21.0: type can be set for images when adding (review form and bulk upload) and editing.

v1.9.110: images already seen appear at once; new images fade in when loaded.

v1.9.111: ad banners inside card grids are placed after a complete row of cards.

v1.9.112: admin 2.22.0 - short automatic names are the default for bulk upload; original file names are stored and shown in the editor.

v1.9.113: admin 2.23.0 - quality score per wallpaper in the editor (admin only).
