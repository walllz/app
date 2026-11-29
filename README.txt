Walls PWA - deploy
1) Upload ALL files (index.html, manifest.webmanifest, sw.js, icons/, screenshots/) to the same folder on an HTTPS host.
2) Open index.html once online; the install button / browser install prompt then appears.
3) Set APP_URL (search "APP_URL" in index.html) to your real address so shared links are correct.
4) Ads: paste your panel snippet into ADS.slots.b.html (banner) and ADS.slots.md.html (300x250). Tokens: {{id}} {{w}} {{h}}.

5) Desktop: Chrome/Edge show the install offer (in-page banner + address-bar icon + Settings entry). Safari on Mac: File > Add to Dock. Firefox desktop does not support installing web apps.

6) Settings now live at the bottom of the "Me" page. Purchase restore and demo subscription states are in the account-management sheet (gear icon on the subscription card / Walls+ banner). The last item of the "Me" page is Logout (or Login when signed out).

7) Version: change it in two places when you release - APP_VER in index.html (search "APP_VER") and VER in sw.js. Users can tap Me > Check for updates; a changed sw.js triggers the 'new version ready' prompt.

8) Content: put images in wallpapers/<category>/<type>/ and run  python3 tools/build-catalog.py  (guide in Persian: wallpapers/README-fa.txt).
   It writes data/catalog.json (+ thumbs/). Categories/authors/collections are edited in data/meta.json.
   data/schema.sql is the standard database schema for the online step (Postgres/Supabase). The app reads through the DB object in index.html (provider 'static' now, 'supabase' later).
9) Install diagnostics: Me > Install Walls on device shows a checklist (HTTPS, manifest, icons, service worker, install event).

10) v1.3.0: new search flow (tap the home search field -> search page with history -> results page with type tabs, related chips and creators),
    content-preferences page (Me > favorite categories), and the 3D Walls+ promo banner on the Me page.
    Search history is stored in S.sh (localStorage, max 12 items).

11) v1.3.1: Me page cleanup (profile header, merged sections, timer icon, toast icon mapping, Persian version digits).
12) v1.3.2: fixed home search field overlapping the tabs (CSS class clash).
13) v1.3.3: Me page sections reordered (Wallpaper, App, Help); logout moved into App.
14) v1.3.4: profile photo upload (Me > Edit profile; shown in the Me tab of the nav bar when logged in), auto-change labels follow theme colors, and the auto-change sheet reopens after "preview next wallpaper".
15) v1.3.5: English language added (Me > App > Language). Persian stays the default. English strings live in the I18N block of index.html (dictionary + rules); the UI flips to LTR automatically.
