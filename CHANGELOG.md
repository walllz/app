# Changelog

## 1.9.300 - 2026-12-31
- The profile no longer gets lost. It was skipped without a word when only the temporary wallpaper list was there, a failed first read let a later save be overwritten, and signing out dropped what was not sent yet. Edited fields are now kept until the server has them; reads are repeated.
- Signing out first sends unsaved changes and asks when that fails. A save the account did not take is shown with its code.
- The sign-in guard has its own flag (`BOOT.login`); in 1.9.299 it shared `BOOT.hold` with the catalog.
- New migration 042 (rights for a user's own tables, safe to re-run).

## 1.9.299 - 2026-12-31

- Bazaar sign-in worked only on the second try right after an update: the page reloaded for the new version while the one-time code was being used. Nothing reloads the page now until sign-in has ended, and "Signing in…" is shown.
- Buying Wallzz+ goes through BazaarPay, Bazaar's payment service for TWA apps. The old `bazaar://in_app` link does not work in a TWA. The server opens the checkout, checks and commits the payment. Needs migration 041, a new deploy of `bazaar-verify` and the secret `BAZAARPAY_DESTINATION`. No automatic renewal; renewing early adds the days.
- Bazaar name and photo are used when Bazaar sends them (new deploy of `bazaar-login`; its log lists the field names).
- Edit profile: "optional" beside Email only while it is empty; nothing beside the birth date label.

## 1.9.298 - 2026-12-31

- The default account name ("کاربر والز") is shown as "Wallzz user" in English, also in the edit form and the birthday banner. Bazaar sends only an account id: no name, photo or email.
- Edit profile: "optional" has no parentheses.

## 1.9.297 - 2026-12-31

- Bazaar sign-in: the server says why it failed (`reason`), the app shows it as a code, and `GET ?check=1` tests the setup. Needs a new deploy of `bazaar-login`.
- Edit profile: Persian birth date lists (Solar Hijri), the date across from its label, "(optional)" across from Email, icons beside the account values.
- "اولویت دلخواه" is now "دسته‌های انتخابی" (Selected categories); its page has one title with the note right under it.
- Selected categories: the "Add" button is off until the text box is tapped.

## 1.9.296 - 2026-12-31

- Me page: the signed-out button says "ورود به حساب".

## 1.9.295 - 2026-12-31

- Data saver: off shows only what it does; on shows the current connection and whether suggestions come.

## 1.9.294 - 2026-12-31

- Background change suggestion: the default interval is every 6 hours. People who have it on keep their own choice.

## 1.9.293 - 2026-12-31

- Background change suggestion: "Wi-Fi only" is now "Data saver" with a short note and the current connection; the next-suggestion line has the same size as that note; the lock screen option (it had no effect) is removed.

## 1.9.292 - 2026-12-31

- Login page: more space between the heading and the Bazaar button; the Bazaar symbol is a line icon like the app's own. Preferred content: clearer note.

## 1.9.291 - 2026-12-31

- Preferred content: shorter title and note.

## 1.9.290 - 2026-12-31

- Edit profile: the newsletter switch is gone. Adding an email starts the newsletter, removing it stops it; the unsubscribe link inside each email stops it any time. Terms, privacy, help and the unsubscribe page say so.
- Login page: the Bazaar button uses Bazaar's green and symbol, "continue without account" is white, and the dark shade at the bottom is shorter.
- Fixed: saving the profile after unsubscribing from an email could subscribe the address again.

## 1.9.289 - 2026-12-31

- Edit profile: shows the sign-in method and the Wallzz+ state; Save is active only after a change; the newsletter choice needs an email.
- "والپیپر روز" is now "پیشنهاد روز" (English: "Pick of the day").
- Icon shortcuts are English when the app language is English (manifest-en.webmanifest, same app id).
- Purchase: the Bazaar link is sent as an Android intent to the Bazaar app; a clear message appears when it does not open.
- Fixed: the email typed in the profile is synced with the account. Before, it was lost after signing in again and could be erased on the server.
- Fixed: a photo removed on one device is removed on the others; a birth date before 1900 is refused (the server rejects it).

## 1.9.288 - 2026-12-31

- Continue without an account: the app stays signed out (no local guest profile); old guest profiles are dropped.
- Me: the signed-out header looks like the signed-in one (Wallzz logo, "Guest", sign-in button).
- Migration 040: explicit service_role access to the Bazaar tables, needed by bazaar-login and bazaar-verify.

## 1.9.287 - 2026-12-31

- Sign-in: only Sign in with Bazaar. The phone number and SMS code form is removed from the app.

## 1.9.286 - 2026-12-31

- Me: the blog link is removed (the blog itself stays on the site).
- Sign in with Bazaar: bazaar-login function, migration 039. It replaces the phone form as soon as the function has its keys.
- Privacy Policy and Terms: sign-in is described as Sign in with Bazaar, with what is stored.
- Wallzz+ page: the buy button says "ادامه" (Continue).
- Wallzz+ status comes only from a purchase confirmed by the server; the old demo switch on the Me banner is removed.
- Auto-renewal state is read from Bazaar; restore purchase works.
- Fixed: a Bazaar settings or database error no longer discards a valid receipt.
- assetlinks.json is the same file that is live on wallzz.ir (signing fingerprint and Bazaar check_validation).

## 1.9.285 - 2026-12-26

- Cafe Bazaar purchases (TWA): bazaar-pay.js, bazaar-verify function, migration 038.

## Admin 3.4.0 - 2026-12-26

- Article editor: toolbar, templates, links, images, gallery, video, button, wallpaper card, ads, live preview, full screen.
- Blog pages render the same blocks; new banner place "Blog article".

## Admin 3.3.0

- Delete, remove, reset and replace confirmations use an in-page dialog with a named action button.

## Admin 3.2.0

- HAPIX Design System OS / UX Writing OS pass: three-layer tokens, AA contrast, announced and longer-lived messages, primary action in the page header, text label beside the media source icon, one term for article, clearer buttons and empty states.

## Admin 3.1.0

- Cleaner, minimal admin interface; blog page split into tabs; help text collapsed to one line.

## Admin 3.0.0

- Outbox: saves, publishing and social shares wait for the connection and are sent automatically.
- Autopilot (on by default, configurable): weekly drafts, SEO completion, publishing calendar; auto-scheduling is off until enabled.

## Admin 2.99.1

- Fixed: the admin panel did not start (editorial script tags had been inserted inside a JavaScript string).
- Automatic Latin slug, one-press completion, search preview, topic clusters, extra writing tips, draft autopilot (never publishes).
- Site build: topic hub pages, h3 and lists, publisher/image in article data.

## 1.9.284 - 2026-12-26

- Update the app shell version for editorial workflow and generated blog links.

## Admin 2.99.0

- Recover local drafts and detect concurrent edits.
- Add SEO scoring, related links, approved scheduling and social action details.

## 1.9.283 - 2026-12-26

- Link the Wallzz blog from the account screen and cache blog pages separately from the app shell.

## Admin 2.98.0

- Add editorial drafts, SEO checks, category-based topic suggestions and approved Mastodon actions.
- Generate published blog pages and include them in the sitemap.

## Admin 2.97.0

- Video cards play on screen only (max 3–6 at once, preview file first); Stop/Play button, remembered.
- Cards show total file size and where the main file is read from (database / this computer / online link).
- Wallpaper filters rebuilt on one registry with live counts; less used ones under More filters.
- Cleaner card layout.

## App 1.9.282

- Video download saves the video file itself.
- Snackbar buttons: "باز کردن" opens the system share sheet with the file; "مشاهده" closes the viewer first.

## App 1.9.281

- Background suggestion sheet: "پس‌زمینه" wording, type filter (only types with content), next background opens real full screen.

## Admin 2.96.0 / App 1.9.280

- Smart background suggestion: connection status merged into the Wi-Fi only row.
- Collections hold still wallpapers only; no collection row on video/24h/dual/battery tabs.
- Video category cards: same badge on every card; video cover selectable in admin > Categories.

## Admin 2.95.0 / App 1.9.279

- Fixed: database updates (PATCH) were sent without a JSON Content-Type and rejected, so web page settings and colours were not saved.

## Admin 2.94.0

- Wallpaper Details: add or remove the wallpaper from curated and colour collections.

## App 1.9.278

- Me: Downloads above Saved storage; preference count includes custom items; extra space removed on Preferred content.
- For you: shuffled instead of ranked by popularity.

## App 1.9.277

- Home mini header shows only the type tabs that have wallpapers.

## App 1.9.276

- Splash: app name above the progress bar, logo centred.
- Home type tabs: categories and collections show only that type, inside too.

## Admin 2.93.0

- Errors moved into Speed & errors, and Where people leave into Visitors, as tabs.

## Admin 2.92.0

- Overview numbers, table cells, quality notes and checklist lines open the matching list; the wallpapers page shows the active filters.

## Admin 2.91.0

- Bulk add: a chosen type (image, video, dual, 24-hour, battery) applies to the whole group, in the Bulk window and the drop window.

## App 1.9.275

- Fixed: start could stay on grey placeholders. A slow start no longer deletes the cached app; retry message at 8 s, one automatic retry at 25 s; analytics and RUM load after app.js.

## App 1.9.274 · Admin 2.90.0

- Replacing a published picture keeps its file address (cloud and folder), its title and its web page texts.
- App: cached pictures are re-checked, so a replaced one shows up.

## Admin 2.89.0

- Save to folder: media/ is matched to the panel (folders of removed wallpapers and empty folders are deleted after confirmation; counts are reported).
- Image addresses are kept: existing thumbnail names are reused, and old online thumbnails of an unchanged picture are no longer deleted.

## Admin 2.88.1

- Web page settings error: shows the real cause and technical detail; `035_wallpaper_page.sql` now reloads the API schema.

## Admin 2.88.0

- Each wallpaper’s web page tags, title, description and meta tags are filled automatically (editor, Publish, Save to folder); edited fields are kept.
- Fixed: the exported content and folder-written pages now carry the web page settings.

## Admin 2.87.0

- Fixed: the panel stayed empty while the database was slow or unreachable.

## Admin 2.86.0

- Fixed: measured wallpaper colours often never reached the database. They are now synced both ways on open, Publish and Measure; video colours fall back to the cover.

## Admin 2.85.0

- Save to folder syncs web pages and sitemap: existing kept, missing created, deleted removed.
- Publish also stores a full admin backup in private_settings; browser storage is requested as persistent.

## Admin 2.84.0 / App 1.9.273

- Overview: page addresses, sitemap link and rebuild (also runs after Publish).
- Colour collections get their own /color/<key>/ page; content.js builds use stable collection addresses.

## Admin 2.83.0

- Wallpaper editor in three tabs (images, details, web page) with a fixed header and Save bar.
- Web page tab: tags, title, description, hide from search engines, banner (default / none / own), extra meta tags. Run `035_wallpaper_page.sql`.

## App 1.9.272

- English mode: collections without an English name are named after their categories; saved colour collections show their English name.

## App 1.9.271

- Popular: ordered by server numbers only (same on every device); 30 items.
- Live preview off stops thumbnails only; the enlarged wallpaper still plays.

## App 1.9.270

- Background suggestion: shows the next time (day, clock, time left).
- Source: two options; collections are multi-select chips inside favourites, "All" by default.
- Wi-Fi only: detects the connection type where the browser reports it, shows the current state, reacts to changes; disabled where it cannot be detected.

## App 1.9.269

- Me > recent activity: video cards play when live preview is on (still when it is off).

## App 1.9.268

- Me: "background change suggestion" moved above "preferred content".
- Preferred content: chosen categories come first in the feed, category rows and collections; all others follow at the end.

## App 1.9.267

- Phones (not tablets) stay portrait: orientation lock where supported, otherwise a "turn your phone upright" cover.
- Tablets and computers: the enlarged wallpaper and the lock/home preview use a 9:16 frame, so the crop no longer follows the screen.

## Admin 2.82.0 / App 1.9.266

- Notifications page lists every automatic notification; Persian and English texts are editable and used by the app.

## App 1.9.265

- Me: Live preview moved below Downloads; turning it off freezes all cards and videos.
- Edit profile: birthday moved below e-mail. Preferred content: profile-style header and pinned buttons.

## Admin 2.81.0

- Fixed: opening the admin could replace local collections and colour data with an incomplete online copy. Earlier versions can now be restored from the Collections page.
- App in English: missing interface texts translated, update notes no longer shown in Persian.
- Overview lists items without an English name.

## Admin 2.80.0 (fuller content report and filters)

- Overview: filterable content report (quality, resolution, file size, shape, type, author, problems, lowest scores) with collection and category tables. Numbers open the matching wallpapers.
- Wallpapers: new filters for collection, author, resolution, file size, shape and condition.

## Admin 2.74.0 (complete Analytics from the database)

- Analytics now shows wallpaper views, downloads and favourites (totals, per day, top wallpapers, by category), users (registered, new, phone, signed in), notification devices, newsletter, collections, active plans, requested categories and user reports. Run `supabase/migrations/033_admin_insights.sql` after 032.

## Admin 2.79.0 (silent, sharper video compression)

- All videos are stored without audio; WebCodecs conversion (vendor/mediabunny 1.66.5, MPL-2.0). "Optimize videos" also converts existing ones.

## Admin 2.78.0 / app 1.9.263 (video optimisation)

- New videos are compressed (max 1080x1920) and get a 360 px preview; "Optimize videos" makes previews for existing ones.
- Card grids play the preview; the viewer and downloads use the main file.
- Run `supabase/migrations/034_video_preview.sql` before publishing.

## Admin 2.77.0 (covers in statistics)

- Thumbnails beside categories, authors, types and reported items in Overview, Analytics and the audit log.

## Admin 2.76.0 (grouped analytics)

- Analytics has five tabs: Summary, Wallpapers, Devices, Users & plans, Requests & reports, with new charts.

## Admin 2.75.0 (overview infographics)

- Content health, wallpapers by type, category and author; views to downloads and most downloaded; stat tiles open their page.

## 1.9.262 (notifications)

- Status bar badge is a transparent monochrome icon (icons/badge-96.png).
- *.github.io mirrors no longer send notifications.

## 1.9.261 (login, video badge, theme)

- Login: removed "See new features first"; guest button and terms sentence are English in English mode.
- Video badge on every wallpaper grid and in Recent activity.
- Me: removed the Auto theme button.

## 1.9.260 (real, fixed popularity)

- Popular lists are never shuffled any more. Each range (7 days, 30 days, all time) is ordered by favourites x5 + downloads x3 + views of the enlarged wallpaper x1 in that range.
- Views and downloads are counted per wallpaper, anonymously, once per address per day (`track_wallpaper`). Run `supabase/migrations/032_popularity.sql` after 031.
- The download numbers shown in the app are the real counts (they were estimates made from likes).

## 1.9.259 / Admin 2.73.0 (SMS settings in the dashboard)

- Admin > Cloud has an **SMS login (IPPanel)** card: API key, sender number and pattern code are saved in the database (table `private_settings`, admins only; run `supabase/migrations/031_private_settings.sql` once). The `send-sms` function reads them from there and falls back to the `IPPANEL_*` secrets. The key is never put in the app files.
- `send-sms` logs why the provider call failed (timeout or network) and trims stray spaces in the values. Redeploy it: `supabase functions deploy send-sms --no-verify-jwt`.

## 1.9.259
- Video cover fallback in the app (first frame of the video); admin 2.72.0: every video gets an automatic, replaceable cover.

## 1.9.258
- The "Other" category (unknown or named Other/سایر) has no card, chip or label.

## 1.9.257
- Theme: the "Auto" button is removed; the first run follows the device, then dark/light only.

## 1.9.256
- Account sync: each table is sent independently.

## 1.9.255
- SMS sign-in errors show the status and server reason.

## 1.9.254
- Phone sign-in (SMS code, Supabase Auth, IPPanel hook) replaces Google sign-in on the login screen. Server setup: PHONE-LOGIN-FA.md.

## App 1.9.253 / Admin 2.71.1 - 2026-12-20 (score number colour)

- The number on the **image score badge** (wallpaper cards, cover pickers) is white in the light theme and black in the dark theme, like the page background. The badge colour (green / orange / red) and its ring are unchanged.

## App 1.9.253 / Admin 2.71.0 - 2026-12-20 (icons in the menus and on the buttons)

- Every item of the **sidebar** menu has a line icon now (overview, wallpapers, categories, collections, authors, notifications, newsletter, ads, plans, analytics, visitors, exits, ads & Wallzz+, speed, errors, audit log, publish & backup). The Save to folder and Publish to Supabase buttons use the same icons instead of emoji.
- **Buttons get icons by themselves**: Publish, Cancel / Close, Save / Confirm, Delete, Duplicate, Refresh, Export, Import, Preview, Sign in / Sign out, Pull, Open ... The icon is chosen from the button's action or its words (English or Persian). A button whose label already starts with a symbol (+, ✎, 🗑, ▲ ...) is left as it is, and no label text is changed, so translation works as before.
- No change to what any button does. No database migration; the app is unchanged.

## App 1.9.253 / Admin 2.70.0 - 2026-12-20 (old cloud files are cleaned up; AVIF for existing wallpapers is automatic)

- **Publish (Supabase) removes what it replaces.** When a wallpaper's picture or thumbnail is replaced, the old picture and the old thumbnail sizes (WebP 360/720/1080 and their AVIF twins) are deleted from the cloud storage after the new ones are registered. A file that the new version still uses is never deleted, and if the delete fails the wallpaper is still published (a warning is shown).
- **A deleted wallpaper** (one you deleted yourself here) now also loses its files in the cloud storage, not just its database row.
- **AVIF for existing wallpapers is automatic.** As soon as the AVIF encoder loads (needs WebAssembly and `vendor/avif/`), every wallpaper that has no AVIF is listed as a change and gets WebP + AVIF thumbnails on the next Publish; the confirmation window says how many. This happens once per wallpaper. The "Add AVIF to existing wallpapers" button is gone. If AVIF cannot be made for a wallpaper, it is marked and not tried again on every Publish (replacing its picture resets the mark).
- No database migration. The app is unchanged.

## App 1.9.253 / Admin 2.69.0 - 2026-12-20 (Publish skips what did not change; warm / cool removed; better pink)

- **Publish to Supabase** no longer re-checks everything every time. The step "dominant colour of earlier wallpapers" used to read the whole list of online wallpapers on every Publish and retry each wallpaper whose colour could not be measured; now it reads nothing when there is nothing to measure, and a wallpaper that could not be measured is marked and not tried again (it is tried again when its picture is replaced, or with "Measure colours").
- Steps that had nothing to do now end with a **grey tick (✔️)** and the text "no change"; steps that sent something keep the **green tick (✅)**. The final report uses the same marks. (Save to folder uses the same checklist, so it shows the same grey tick.)
- The **warm** and **cool** smart collections are removed, with their detection code (services/color.js: the moods and their emoji). The admin forgets everything stored for them (names, order, cover, wallpapers, colour); the next Publish deletes the two collections online. The neutral mood is unchanged.
- **Pink** is its own colour collection (name "صورتی", emoji 🩷, pink colour code). Detection is better: a light rose / baby pink (bright, hue near red) and a deep magenta-pink are now pink instead of red or purple.
- No database migration.

## App 1.9.252 / Admin 2.68.0 - 2026-12-19 (Visitors page in plain words)

- The **Visitors** page is rewritten so that every number is explained. Each card has a short sentence under it (for example "of every 100 visitors, about 14 return the next day"), the names are simpler, and a **glossary** and a **"how are these numbers counted"** note sit at the bottom.
- New **Summary in plain words** card: it reads the numbers and tells you the trend (last 7 days against the 7 before), the next-day and 7-day return, regular use, unusual peaks or very quiet days (with a pointer to Speed & errors), the busiest and quietest day, the busiest weekday, what visitors do and the device split. Green = good, orange = look at it, blue = for information. The thresholds are rough rules of thumb and the page says so.
- More complete report: visitors yesterday / today so far / average per day with change, different visitors this month, return rates, regular use; charts for visitors per day, next-day return per day, **busiest weekdays** and **devices**; a **What people do** table (opens, wallpapers looked at, downloads, set as wallpaper, likes, shares, searches, installs, with the average per visitor); a day-by-day table with change against the day before.
- More correct numbers: return rates now only use days whose follow-up days are over (yesterday and last week are "not final yet"); today is shown separately and left out of averages; days without visitors count as 0 in charts and averages; regular use (stickiness) compares the same days as the month's visitor count.
- The period list is now 7 / 14 / 30 days (the visit codes are deleted after 35 days, so 90 days could never show more).
- No database migration (same functions: visit_summary, visit_month_to_date, analytics_summary); the app is unchanged.

## App 1.9.252 / Admin 2.67.2 - 2026-12-19 (Save to folder writes only what changed)

- **Save to folder** now compares with what is already in the app folder and writes only the difference. A media file whose bytes are the same is skipped, and `content.js` is skipped when only its "generated" time differs. The report lists the files written and one line with the count of unchanged files.
- **Thumbnails** (WebP + AVIF) are no longer rebuilt for pictures that did not change: they are reused when the picture is the same and the thumbnail files are still in the folder. A new or replaced picture, a deleted thumbnail or a missing AVIF set is rebuilt as before. The first save after this update still builds them once.
- A small record in this browser only speeds the check up. The folder itself is always checked, so a missing or edited file is just written again; if a write fails, that item is not remembered and is retried next time.
- The .zip export and Publish (Supabase) are unchanged. No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.67.1 - 2026-12-19 (wallpapers page: clearer score badge, filters first)

- The **quality score badge** on wallpaper cards is easier to read: darker green / amber / red backgrounds, bold white number, a thin white ring and a soft shadow so it stands out on any picture. The same colours are used in the quality panel.
- **Wallpapers page:** the **All / Unassigned (/ Missing files)** chips now sit inside the **Filters** frame, and **Filters** come before **Add** (above it when the frames stack, first when side by side).
- No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.67.0 - 2026-12-19 (drop a folder: check, separate, decide)

- Drop images **or a whole folder** (any depth) anywhere on the Wallpapers page, or press the new **Add a folder…** button. The admin first **checks every file** against the library and against the other files in the same drop, then shows a list instead of asking one duplicate at a time.
- Each file gets a status: **New**, **Identical**, **Better quality**, **Lower quality**, **Same quality**, **Possible duplicate** (same size or only the same name) or **Duplicate in this drop**. Existing and new pictures are shown side by side with scores. If two files of the drop are the same picture, the better one is kept and the other is skipped.
- Every row has its own action: **Add as new**, **Replace the existing one** or **Skip**, pre-set from the result (new: add; better: replace; identical, lower or same quality: skip). Filter buttons (All / New / Better / Lower / Duplicates / Possible) and a "set all shown files to…" control make big drops quick. A live summary shows how many will be added, replaced and skipped. Nothing changes until **Apply**.
- New files can get a category and author for all at once; the category is guessed from the file name or the folder name. Replacing only swaps the matched picture (a dual or 24-hour wallpaper keeps its other picture) and keeps id, title, category, author and popularity.
- Dropping a folder on the Bulk upload window works too. Dropping files on an open window (editor, setup card) no longer opens this list by mistake.
- No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.66.0 - 2026-12-19 (replace with a higher-quality image)

- When an uploaded file is a duplicate of a wallpaper, the admin now **compares quality**: the quality score of the original uploads, then the pixel count. The duplicate window shows both sides (score, size in pixels, file size) with a verdict: higher quality / lower quality / about the same. The recommended button is highlighted; replacing keeps the wallpaper's id, title, category, author and popularity and only swaps the files.
- New setting **Duplicates** in Bulk upload (remembered in this browser): **Ask me each time**, **Automatic** (a same or look-alike picture replaces the old one when the new file is better and is skipped when it is not) or **Always skip** a same or look-alike picture. Weak matches (same file size or name only) and duplicates inside the same upload are always asked.
- **Find duplicates…** now lists the best-quality wallpaper of each group first (suggested to keep) and shows each one's score.
- No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.65.0 - 2026-12-19 (choose what to import)

- **Import a previous export** now opens a review window first. It lists what the file contains with counts (wallpapers, categories, collections, colour collections, authors, notifications, Wallzz+ plans, ads, app address and notifications switch). Tick or untick each part, then press **Import selected**.
- Only the ticked parts are replaced; everything else stays untouched. Parts that are empty in the file are greyed out.
- Warnings appear when the choice would leave wallpapers pointing at categories or authors that will not exist.
- Works for the .zip, content.js and drag-and-drop. The window closes on an outside click only if nothing was ticked or unticked.
- No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.64.0 - 2026-12-19 (Publish to Supabase in the sidebar, with a confirmation)

- New sidebar button **Publish to Supabase** under **Save to folder**; the number on it is how many changes are waiting.
- **Publish** (this button, and "Publish changes" on the Publish, backup & Supabase page) first opens a **confirmation with a summary**: per group (authors, categories, collections, wallpapers, notifications) how many are new / edited / deleted with their names, app settings changed, how many new files will be uploaded, incomplete wallpapers that will be skipped, and a red warning when something will be deleted from the cloud. Nothing is sent until you press **Publish**; **Cancel** (or Esc) leaves everything as it was. This replaces the old plain deletion question.
- Fixed: "Send all collections again" failed at once with a script error (a list was used before it was created).
- No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.63.0 - 2026-12-19 (icon-only sidebar tools)

- The sidebar buttons **Theme**, **Language** and **Preview in app** are now three small icon buttons in one row under "Save to folder" (sun / moon / half circle for the theme, globe, phone). Names show as a tooltip; the click behaviour is unchanged.
- No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.62.0 - 2026-12-19 (picture preview beside wallpaper names)

- A small **picture preview** now sits beside a wallpaper's name wherever the admin only showed the name: the "is missing files" list on the Overview, the most-favourited / most-downloaded rows on the Overview and Analytics (charts and ranking table), notifications that open a wallpaper, the Errors page (when the failing file belongs to a wallpaper), and the Audit log (wallpaper rows). Hover (or tap) the preview to see it bigger.
- Pickers that already show pictures (covers, collection wallpapers, notification link, duplicates) are unchanged. The preview uses the stored image (local file or cloud address) and is left out when no image exists.
- No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.61.0 - 2026-12-19 (Save to folder shows a step report)

- **Save to folder** now opens a live checklist window like **Publish changes** (Supabase): folder access, preparation and browser save, colour measuring, building content.js and the wallpaper files (one line per wallpaper), writing files (progress per file), cleaning unused files (still asks first), final report. Each step shows its own count of saved / warnings / skipped / errors.
- A problem in one file or wallpaper no longer stops the whole save: it is listed in the report with a plain Persian reason and the next ones continue. Failed files can be tried again with **Try again**; **Copy report** copies the full text.
- Files in `media/` are written first, and `content.js` and `admin-backup.json` last, so the app never points to a file that is not there yet.
- Nothing is deleted from `media/` when some file could not be read or written; the report says why.
- The .zip export uses the same build code (no window). Publish (Supabase) is unchanged. No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.60.0 - 2026-12-19 (System menu merged into Analytics)

- The sidebar group **System** is gone. Its pages (**Speed & errors**, **Errors**, **Audit log**) now sit inside the **Analytics** group, after Analytics, Visitors, Where people leave and Ads & Wallzz+. The group opens as one list and keeps its dot when the current page is inside it.
- Pages, data and links are unchanged. No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.59.0 - 2026-12-19 (menu merge, colour filter move, charts)

- **Colour filter & colour collections** switch moved from Publish & backup to the **Collections** page (a card of its own under "+ New collection"; the old duplicate checkbox in that bar is gone).
- **Publish & backup and Cloud (Supabase) are one menu item**, "Publish, backup & Supabase": the cloud part first, then the backup / app files part. Old links to the Publish page open it.
- **Charts** (plain inline SVG, no library, follow the light/dark theme) on Analytics (KPI tiles, donuts by device, download-rate bars, most favourited / downloaded), Speed & errors (web.dev good/needs work/poor bars per metric and device, errors per 1000 visits by version), Where people leave (stacked bars by screen and device, device donut), Ads & Wallzz+ (ad views by screen/device, speed with and without ads, Wallzz+ views and buy-tap rate) and Visitors (daily active line, next-day return line). The old tables are still there under "Show the tables".
- **Overview** now shows live app numbers when signed in to the cloud: daily / monthly visitors, views, downloads, ad views, buy taps, errors per 1000 visits of the latest version, a daily-visitors chart, most favourited wallpapers and top exit screens (last 7 days; loaded after the page draws and kept 90 seconds).
- Persian added for all new texts. No database migration; the app is unchanged.

## App 1.9.252 / Admin 2.58.0 - 2026-12-19 (text check: Persian and English)

- Fixed: the Publish page showed the raw code `'+ADMIN_VER+'` instead of the version number.
- Fixed: two translation rules never matched (“is missing: …” on the overview and “Working… n/m” in bulk work), so those messages stayed in English.
- Persian added for what was still English: Newsletter, Visitors, Speed & errors, Where people leave and Ads & Wallzz+ pages (headings, tables, explanations, setup hints), the Cloud and Publish page paragraphs, the Wallpapers, Categories, Collections and Plans page texts, “Sign in first”, and about 25 toasts, confirmations and tooltips (crop, measuring, AVIF, push, delete, queued…).
- Persian wording: the Collections page text changed earlier is translated again (it had lost its translation); Latin “position” and “المنت” replaced by Persian words, one informal imperative made polite, “پیوند” → “لینک” like everywhere else, “لینک تصویر” → “لینک والپیپر”, a stray “)” in the lost-files message removed, digits in three banner-size lines made Persian, small fixes (“همین حالا”, “پاک کردن انتخاب”, “تشخیص خودکار دسته‌ها”, “ورودی‌های فایل حذف شد”).
- English: Favorites → Favourites (the admin uses British spelling: colour, grey), E-mail → Email, the stale “v2.12.0” in the page title removed (the title is set from the version).
- The “Not measured” tooltip on a wallpaper card is translated.

## App 1.9.252 / Admin 2.57.0 - 2026-12-19 (wallpapers page layout, full-width tiles, media sync)

- Wallpapers page: **Add** (new, bulk upload, duplicates, select) and **Filters** (search, category, type, score) are now two separate frames, side by side when they fit and wrapped when they do not.
- Wallpapers, Categories and Collections use the whole width of the workspace (the 1200 px limit is removed there), so tiles fill each row instead of leaving empty space at the side. The wallpaper picker window is wider too.
- When a file is found in the media folder (automatic check, Find in a folder, or the media folder picker), its picture is shown on the card at once and its quality score is measured and recorded when none exists, so the card shows the score badge.

## App 1.9.252 / Admin 2.56.0 - 2026-12-19 (collections: one Edit wallpapers window; click outside closes windows)

- Collections: the "Measure all colours again" card is gone (its useful part, how to measure one collection again, is now a sentence in the page text).
- Collection cards keep only **Edit wallpapers**. It opens one window: selected wallpapers only by default (**All** shows the rest so more can be added), tap = add / take out, drag = order, ★ = cover (press again = automatic), colour collections also get **Measure again** and **Reset** there. Reset asks for confirmation. **Done** closes the window; every change is still saved at once. The old inline edit mode on the card is removed.
- Every admin window (wallpaper, notification, collection wallpapers, crop, bulk upload / review, bulk categories, delete category, cover, duplicates, media folder) closes when you click the dark area outside it, but only if nothing was changed in it; with two windows open only the top one closes. The publish window and the duplicate-image question are left as they were.
- Test `admin-collections` updated to the new window.

## App 1.9.252 - 2026-12-19 (splash once per visit, plain black; login texts)

- Splash is shown once, when the app is opened. `index.html` marks the visit in `sessionStorage` (`wz-sp`, valid 6 h) and removes the splash from any later page load of the same visit (reload after an update, language change, the boot-guard clean-up...). In that case `app.js` ends the "splash" state (`BOOT.done`, `walls:splashgone`) once the home page is ready (2.5 s at most), so the what's-new sheet, notification toasts and update handling behave as before.
- The splash that was shown again after 10+ minutes in the background (installed app) is gone; coming back only does a quiet notification check. (An app the system closed and re-opens normally still shows the splash.)
- Splash background picture removed again (plain black): `wz-splash-bg` is cleared on start, `splashPick()` and the `.sp-bg` CSS are deleted.
- Login: "امکانات تازه را زودتر ببینید" has no full stop (i18n-en.js key updated); the heading and this line sit higher (`.lgs` margin below); the terms line is 11px (from 1.9.251).
- Not tested on a device.

## App 1.9.251 - 2026-12-19 (login footer size)

- Login page: the "با ورود، شرایط استفاده را می‌پذیرید." line 12px -> 11px.

## App 1.9.250 - 2026-12-19 (Wallzz+ plus marks, splash picture)

- Wallzz+ page: the "+" marks of the feature list 1.35em -> 1.2em (stroke .5px) and the gap to the text 4px -> 7px.
- Splash background: one big picture like the login screen (same slow zoom), at 50% opacity under a light dark veil, no blur. The address is kept in localStorage `wz-splash-bg` (chosen by `splashPick()` after the catalog is ready and again 6 s after the splash is gone, from pictures already loaded on the device: `mosSeen` / `LD`, stills first, abstract first). `index.html` looks it up with `caches.match()` and only then loads it, so it can never start a download; first launch ever, or a picture no longer in the cache, stays plain black. Thumbnails are small, so the picture is soft when stretched full screen. Not tested on a device.

## App 1.9.249 / Admin 2.55.0 - 2026-12-19 (newsletter list in the database)

- New migration `029_newsletter.sql`: table `newsletter_subscribers` (one row per lower-case e-mail, `subscribed`, source, `unsub_token`, dates). Filled by `save_device_profile()` (guests and signed-in users) and by a trigger on `profiles` (Google accounts); existing profiles / device profiles are back-filled once.
- Rules: switch off = unsubscribed; changing the e-mail unsubscribes the old address; an unsubscribe done through the e-mail link is kept and a later default-on Save does not undo it (only the person turning the switch off and on again does).
- New page `unsubscribe.html?t=<token>`: a button calls `newsletter_unsubscribe(token)` (a button, so mail scanners that open links do not unsubscribe anyone); it also sets `news=false` on the profile rows. Served from the network by the service worker like terms/privacy.
- Admin: new Newsletter page (Content group): counts from `newsletter_summary()` and a CSV of active subscribers (`email, source, subscribed_at, unsubscribe_url`) from `newsletter_export()` (admins only, pages of 1000).
- Sending is not done by the app or the database: import the CSV into a mail service and put each person's `unsubscribe_url` in their mail. Not tested against a live Supabase project.

## App 1.9.248 - 2026-12-19 (profile saved to Supabase with a device id; news default on)

- Edit profile: "send Wallzz news to my email" is on by default (guest login too: `news:true`); the second line ("you can turn it off any time") is removed.
- Save now also calls `save_device_profile(p_device, p_data)` (new migration `028_device_profiles.sql`, table `device_profiles`): name, birth date, email, phone, news flag, login method, app version + a per-install random device id (`walls:devid`, UUID, kept in localStorage) + coarse device facts (platform, browser string, model if the browser reports it, screen/viewport, pixel ratio, language, time zone, standalone, touch points, cores/memory, network type). Guests are saved too (`user_id` null); a Google user gets `user_id`. The avatar picture is not sent.
- If offline or the call fails, a pending flag (`walls:devp`) is kept and the save is retried when the connection returns and 4 s after the next start.
- The table cannot be read or written directly; the function validates every field and is rate-limited (30 an hour per address, 20 an hour per device). Admins can read the rows.
- Run migration 028 in Supabase first; without it the save in the app still works and only the cloud call fails quietly (retried later).
- A different browser/profile or cleared site data on the same phone gets a new device id; the id is not derived from hardware.

## App 1.9.247 - 2026-12-19 (login terms link, smaller plan tag)

- Login page: "شرایط استفاده" in the last sentence is a link (same `data-act="legal" data-d="terms"` as the Wallzz+ page footer, opens inside the app).
- Wallzz+ page: plan tag (`.pl em`) font 11.5px -> 9.5px, padding 3px 10px -> 2px 7px, radius 6 -> 5.
- Not checked on a device.

## App 1.9.246 - 2026-12-19 (Wallzz+ page touch-ups)

- Wallzz+ page: the close (X) button no longer has a dark circle/blur behind it (`.pm:not(.lg)>.x`; the login page is unchanged).
- Logo + "even better" heading moved up a little (extra margin under the heading; the feature list and plans stay where they were).
- Feature "+" marks: 1.35em, thin text-stroke for weight, margin to the text 10px -> 4px.
- Visual change only; not checked on a device.

## App 1.9.245 - 2026-12-19 (shared link opened the home page)

- Cause: the update check during the splash (`BOOT.upd`) reloads the page when a new version is ready. The shared link (#w-<id>) had already been consumed and removed from the address by route(), so after the reload the app started on the home page; together with the static page hop (/w/<id>/ -> /#w-<id>) that was two refreshes.
- Fix: `BOOT.upd` does not reload while a link is pending or was opened in the last minute; it hands over to `autoApply()` (waits until the viewer is closed). Not tested on a device/TWA.
- Rule: `route()` ignores a link whose wallpaper is already in the viewer, and the same link handled within 4 s, so the same picture is never opened twice in a row.
- Still one navigation from the static page to the app (/w/<id>/ -> /#w-<id>); it cannot be removed without serving the app itself at that address.

## App 1.9.244 - 2026-12-19 (share emoji, static viewer banner, login texts, plain splash)

- Share text of a wallpaper starts with 🌄 (was at the end).
- Viewer banner: the timed reload (every 5 wallpapers / 30 s, v1.9.69) is removed; the banner stays until the advertiser changes it (ADS.refresh on a new publish still re-fills it). If the viewer banner has been mounted but has not loaded, the 1.5 s timer asks the network script to scan the slot again (every 3 s, up to 5 times). Not tested against a live ad network: if the default 320x100 banner still does not show, send the snippet (and which network) so the exact cause can be found.
- Login: the favourites/downloads sentence is removed (only "امکانات تازه را زودتر ببینید." stays); the footer is "با ورود، شرایط استفاده را می‌پذیرید." (i18n-en.js updated).
- Splash background: plain black again (the 1.9.243 picture, its CSS and the `wz-splash-bg` key are removed; the key is cleared on start). Wordmark gap and smaller version text stay.

## App 1.9.243 - 2026-12-19 (login texts, splash background)

- Login: the two sentences swap places (favourites/downloads first, then new features); the footer is now only "با ورود، اخبار والز برایتان ایمیل می‌شود." (Persian and English, i18n-en.js keys updated). The "Wallzz" wordmark sits lower (`.lgw` top offset, so the logo does not move).
- Splash: wordmark 28px under the logo (was 11px); version text 10.5px (was 12px); a full-screen background like the login one: one blurred picture (14px, 50% opacity) under a dark veil. The picture URL is kept in localStorage `wz-splash-bg`, chosen after each start from pictures already loaded on the device (`mosSeen`), so the first launch ever (nothing stored) stays plain black. index.html fades it in only after it has loaded.

## App 1.9.242 - 2026-12-19 (Wallzz+ page spacing and fade)

- "Choose a plan" line 11.5px (Persian and English); feature list one size smaller (clamp 11-14px) with tighter row spacing; logo line-height 1 and no top margin on the "even better" heading; the dark fade under the mosaic is 92% at 35% (was 85% at 40%) and solid from 50% (was 56%). All scoped to `.pm:not(.lg)`, the login screen is unchanged.

## App 1.9.241 - 2026-12-19 (share text and link preview)

- Share text of a wallpaper ends with 🌄 instead of the sparkles emoji (Persian and English); the emoji in front of the link (`pre`) is gone.
- Every shared link previews `icons/og-card.png`: `page()` already ignored the `image` argument; the wallpaper page no longer queues per-wallpaper cards, and the "Link preview images" step is removed from `.github/workflows/pages.yml` (no `/share/<id>.jpg` files are built). `tools/build-share-cards.py` stays in the repo, unused. Collections, colour collections, creators, categories and the home page already used og-card.png.

## App 1.9.240 - 2026-12-19 (Wallzz+ mosaic: tilt, speed, frames, row gap)

- Tilt -10deg -> -5deg; scroll about 10% faster (row speeds 25/30 -> 27.5/33 in `mosRows`).
- Every picture has a thin faint white frame (1px outline, 34% white, 4px away, rounded like the picture). Picture spacing 16px; `.mrow` clips only horizontally so the frames are not cut.
- The two rows are 16px apart (same as the spacing in a row): top row pictures sit at the bottom of their band, second row at the top (`align-self`), so the 15% smaller pictures no longer widen the gap. `mosRows` stride/row height use 16.

## App 1.9.239 - 2026-12-19 (collections header, Wallzz+ mosaic, Me page)

- Collections page header glass 15 points stronger (`.ph.phc`: dark 70% -> 85%, light 80% -> 95%); other headers unchanged.
- Wallzz+ mosaic pictures 15% smaller (`.trk img` 85%; stride/count in `mosRows` follow). `mosPick()` builds the mosaic only from pictures whose exact thumbnail address already loaded (SEEN / IMG_OK), random among those; topped up from LD, then the rest, only if fewer than 12 qualify.
- Me page: the "notification settings" row is removed (`chunks/me.js`); the sheet is still reachable from the notifications page.
- Merged onto 1.9.238 (admin 2.54.4 unchanged).

## App 1.9.238 - 2026-12-18 (outline colour of collections follows the admin)

- Fix: after the online colour rows appeared in the list, the outline colour (collection cards and the collection page header) of several collections was wrong. A hand-made collection's automatic hue came from its position in the whole list, which the colour rows had shifted, and a colour row used a position hue instead of its own colour.
- Now the order is the admin's: the colour set by hand for that collection (`colour.hex`), otherwise the automatic one: a colour collection takes the colour it is made of, a hand-made collection takes a hue from its position among the hand-made collections only. Cards and the header use the same value.

## App 1.9.237 / Admin 2.54.4 - 2026-12-18 (online colour collections are shown in the app)

- Fix: the `colour-*` rows published by admin 2.54.4 reached Supabase but the app (1.9.236) skipped them, and it could not build the colour collections by itself in that state, so no colour collection showed. The app now shows each online `colour-<key>` row like any collection (name, English name, emoji, wallpapers and outline colour from the row).
- No duplicates: when the app can build the same colour from the wallpaper colours, its own group wins and the row is not shown. A colour switched off in the admin, or the colour switch off, hides the rows too.
- A colour row keeps the colour key (`red`, `mood:warm`) for covers, outline colour, order and wallpaper order set in the admin.

## Admin 2.54.4 / 1.9.236 - 2026-12-18 (colour collections are sent like categories)

- Cause of "collections are not detected / not sent": categories are rows of a table, so Publish saw them; automatic colour collections were only settings, so Publish had nothing to compare. Now every automatic colour collection that is switched on (and large enough) is one row of `collections` with the slug `colour-<key>` (for example `colour-red`, `colour-mood-warm`), plus its wallpapers in `collection_wallpapers`, in the order shown on the Collections page. They are part of the change detection, the checklist ("Collections (manual and automatic colour)"), "Re-send all collections" and the deletions (a collection switched off or too small is removed online).
- Pull from cloud skips the `colour-*` rows: they are rebuilt from the colour settings, never turned into hand-made collections.
- The settings step no longer lists each colour collection; the collections step does.
- App 1.9.236: online rows named `colour-*` are skipped when the app builds its home / collections lists (the app builds colour collections itself from each wallpaper's colour), so nothing appears twice. The share-page builder (`tools/build-pages.py`) now also finds them, so `/collection/colour-red/` style pages and search entries exist.

## Admin 2.54.3 / 1.9.234 - 2026-12-18 (automatic colour collections reach Supabase)

- Cause: the collections shown on the Collections page that are marked "Automatic colour" are not rows of the `collections` table. They live in `C.colour` (names, order, covers, outline colour, wallpapers added / removed, on/off) and reach the database as `app_settings.colour`. Publish and "Re-send all collections" only looked at the curated list (`C.collections`), so with no curated collection they sent nothing and Publish answered "no changes".
- "Re-send all collections" now also re-sends the app settings, which carry the colour collections.
- After saving the settings, Publish reads `app_settings.colour` back and compares it with the panel; a difference is reported and stays pending for the next Publish.
- Fix: importing a `content.js` (or an export zip without `admin-backup.json`) dropped the whole `colour` block, so the colour collections were reset. It is kept now.
- Publish now names every automatic colour collection it found (name and number of wallpapers, "off" ones marked) in the settings step, and the step's hint counts them even when nothing changed, so they are visible in the checklist instead of looking missing.

## App 1.9.235 - 2026-12-18 (pull to refresh without flicker)

- Fix: pull-to-refresh made the cards flash several times. The rest of the catalog arrived 60 wallpapers at a time and the screen was redrawn after each page, then once more at the end even when nothing had changed. Now a refresh collects every page silently, compares the final result with what is on screen and redraws once, only if something changed. Unchanged or failed refreshes leave the cards untouched. The background refresh follows the same rule.

## Admin 2.54.2 / 1.9.234 - 2026-12-18 (collections: re-send and check)

- Cloud page: new button "Re-send all collections" (Persian: ارسال دوباره‌ی همه‌ی مجموعه‌ها). It publishes every collection and its wallpapers again even when the admin sees no change, for collections that exist here but not online.
- Publish now reads the wallpapers of each collection back after saving and compares the count. A collection that came out short, or whose wallpapers were not online yet, is no longer counted as published: it stays pending and is retried by the next Publish. A collection with no wallpapers is reported (the app hides it).

## Admin 2.54.1 / 1.9.234 - 2026-12-18 (English name of collections reaches Supabase)

- Fix: the English name of a curated collection was never published. It was not part of the change detection (editing only it said "no changes to publish"), the `collections` table had no column for it and `catalog_light()` did not return it.
- New migration `027_collection_name_en.sql`: `collections.name_en` (max 120) and `catalog_light()` returns it as `titleEn` (the app already reads `titleEn`). Run it in the Supabase SQL editor after 026.
- Publish saves the English name in its own request after the collection row: without migration 027 the collection itself is still published and only a warning names the missing column.
- Pull from cloud reads `name_en` (falls back to the old select when the column is missing).

## Admin 2.54.0 / 1.9.234 - 2026-12-18 (Publish as a live checklist)

- Fix: Publish stopped at the first wallpaper with `new row for relation "wallpaper_media" violates check constraint "chk_media_url"`. A file that already had an address that was not `https://` (for example `media/x.jpg` from an imported `content.js`) was never uploaded and its address went to the database as it was. Now only a real `https://` address is kept; any other file is read (browser copy, or fetched from its relative address) and uploaded to the `wallpapers` bucket. A thumbnail with a relative address is rebuilt the same way. The MIME type is taken from the file extension when the browser does not know it, and a type the database does not accept (for example GIF) is named in the message.
- Publish now opens a live checklist (Persian) instead of one line of text. Steps run from the lightest to the heaviest: access check, authors, categories (with English names), app settings, notifications, wallpapers (upload, thumbnails, colour, save), colours of older wallpapers, category covers, collections, deletions, save of the state.
- A step or an item that fails is shown with the reason in plain Persian and the technical detail under it; the next step still runs. When one request for a whole list fails, the items are tried one by one so the bad one is named.
- Only what really went through counts as published. Failed or incomplete items stay in the "not published yet" list, so pressing Publish again retries just those. A wallpaper that depends on a category or author that failed online is reported with that reason.
- Final report with the totals and every problem, a button to copy it as text, and a button that retries what failed. Leaving the page while Publish runs asks for confirmation.
- Wallpapers that were skipped because files were missing are now listed with the missing file names (before, they were skipped silently).

## Admin 2.53.0 / 1.9.234 - 2026-12-17 (ads on the shared link pages)

- The pages a shared link opens outside the app, `/w/<id>/` (a wallpaper) and `/collection/<slug>/` (a collection), now show a banner.
- Admin > Ads: two new places, "Shared wallpaper page" (`sw`) and "Shared collection page" (`sc`), in a new group "Shared link pages". The Coverage table lists them. Without a banner of its own, the wallpaper page uses the banners of "Wallpaper viewer" (then the default viewer banner) and the collection page uses the banners of "Collection page"; the table marks this with "↩".
- `share-ads.js` (new, one small file) runs on those pages with the app's rules: device-specific banner first, then "any device"; nothing for Wallzz+ or gift users; snippet scripts removed and only a Yektanet network script loaded; the network script waits for the first touch/scroll/key or 3.5 s after load; the slot takes no space until the creative has loaded, then fades in.
- `tools/build-pages.py` reads the `ads` settings (cloud catalog or content.js), writes `share-ads.json` next to the pages and puts an empty `#wz-ad` box on the two page kinds. No banner for a place = no box, no script, and an old `share-ads.json` is removed. Category, creator and type pages are unchanged.
- `sw.js`: `share-ads.json` is network-first, so a changed banner shows at once.

## Admin 2.52.3 - 2026-12-17 (copy review with HAPIX UX Writing OS)

- Error and empty-state messages now say what to do next: file not found / folder not opened (choose the folder, allow access, try again), slug in use (choose another), author in use (move its wallpapers first), snippet empty (add the ad snippet first), no changes to publish, enter the price text, automatic copy failed (select and copy).
- Empty lists say what is missing and the action: notifications («+ اعلان جدید»), wallpapers (clear filters or press Add), collections, audit log and "no data in this period" (try a longer period). "Nothing here yet" is gone.
- Vague confirmations are specific: "Removed" is "File entries removed", "Errors deleted" is "Reported errors deleted", "Imported" is "Content imported".
- Persian: "Duplicated" no longer reads «کپی شد» (the same as "Copied"); it is now «نسخه‌ی جدید ساخته شد». Every changed message has its Persian line in the new `Object.assign(FA, ...)` block before start-up.

## 1.9.233 - 2026-12-17 (copy review with HAPIX UX Writing OS)

- Empty states say what is missing and what will appear, not "coming soon": category, type, author and "most downloaded" lists now share one line («وقتی والپیپر تازه‌ای اضافه شود، اینجا نمایش داده می‌شود.»). The category empty state also offers «نمایش همه» with a clear sentence. "مورد" and "آثار" are now "والپیپر" (one term for one thing).
- Clear-cache toast names what was cleared (viewed images, download list, or everything) instead of "پاک شد".
- Copy failure toast gives a next step: «کپی نشد؛ دوباره امتحان کنید».
- Custom category toast says what was sent: «دسته‌ی پیشنهادی شما».
- Wallzz+ button when purchase is off reads «خرید هنوز فعال نیست» (was «خرید به‌زودی»), matching the toast.
- Birthday gift card, banner and toast now use the same formal «شما» voice as the rest of the app (was «تو»: تولدت، وارد کن، بردار). The gift icon rule in `tIcon` matches the new wording. The «حذف کنید» checkbox in the delete-collection sheet follows the same voice.
- English: every changed string has its English line in `i18n-en.js`; the old keys are removed.

## 1.9.232 - 2026-12-17 (viewer header label)

- The small line under the wallpaper name in the viewer: a colour collection reads "مجموعه‌ی رنگ قرمز" (was "رنگ · قرمز") and a category reads "دسته‌بندی انتزاعی" (was "دسته‌بندی‌ها · انتزاعی"). English: "Red colour collection", "Abstract category".

## 1.9.231 - 2026-12-17 (splash)

- The splash logo is 30% smaller (210px / 58vw -> 147px / 40.6vw); the app name under it follows the logo. `tools/build-ios-splash.py` uses the same size (the PNGs in `splash/` need `python tools/build-ios-splash.py` to be regenerated).
- The status text above the progress bar ("Updating…" and the step labels) is gone; it appeared only sometimes and flashed.

## 1.9.230 - 2026-12-17 (notification settings)

- The notifications page no longer has the settings gear. "Notification settings" is a row under "App" in Settings (same sheet: system notifications, new-wallpaper news).

## 1.9.229 - 2026-12-17 (restore purchase)

- "Restore purchase" on the Wallzz+ page is shown only when the user has a purchase on record (`S.sub` or `S.premium`); everyone else no longer sees it. The FAQ text says the same.

## 1.9.228 - 2026-12-17 (share = link only, own address for every collection)

- Sharing a wallpaper no longer attaches the picture file on phones; only the link goes out, so the receiver has to open Wallzz to see it.
- Link previews of every generated page (`/w/`, `/c/`, `/a/`, `/collection/`, ...) and of `404.html` show the site card (`icons/og-card.png`) instead of the wallpaper.
- Automatic colour collections share `<site>/color/<key>/` (opens in the app via `#cc-<key>`: `404.html`, `sw.js`, `DL.hash`). A curated collection without a slug uses the same `col-<n>` address as `tools/build-pages.py`.

## 1.9.227 - 2026-12-17 (colour collection share links)

- Sharing an automatic colour collection used to share the bare site address. It now shares `<site>/#cc-<key>`, which opens that colour collection in the app. Curated collections are unchanged (`/collection/<slug>/`, or `#col-` when a collection has no slug).

## 1.9.226 - 2026-12-17 (design system)

- New design-system/ folder: three-layer tokens, component rules, audit. Static pages use it.
- New landing pages: /static/, /24h/, /live/, /duo/, /categories/.
- App: Button, Chip, Card, Skeleton, Sheet, Toast and Nav read component tokens; keyboard focus ring on Button, Chip and Card.

## 1.9.225 - 2026-12-16 (share links)

- A shared wallpaper link now opens that wallpaper even when the catalog is still loading (first visit).
- A share link (`/w/<id>/` and the like) with no static page now opens the item in the app instead of showing 404.

## Admin 2.52.2 - 2026-12-16 (crop and score when opened from disk)

- **Admin opened as file://:** crop and score offer "Choose media folder". Picking it once copies the `media/...` files into the browser. Over http nothing changes.

## Admin 2.52.1 - 2026-12-16 (cloud images: crop and score)

- **Admin > editor:** Crop / rotate and the quality score now work for wallpapers whose files are only in the cloud (URL, no local copy). Before, crop said "File not found" and the score box crashed.
- A file that cannot be downloaded shows as "Missing" in the score box instead of stopping it.

## Admin 2.52.0 + 1.9.224 - 2026-12-16 (order of the Wallzz+ plans)

- **Admin > Wallzz+ plans:** ▲ ▼ buttons set the order the plans are listed in on the app's Wallzz+ page (top to bottom). The cards and the phone preview follow it. The order is saved as a `pos` number on each plan (inside the existing `plans` setting: no database change; it travels with Publish and content.js).
- **App:** the Wallzz+ page lists the plans in that order (`PLORD`). Without `pos` on all three plans, or with repeated numbers, the default stays: lifetime, yearly, monthly. The plan that is selected when the page opens is still lifetime.

## 1.9.223 - 2026-12-16 (double tap like)

- Viewer: a slow double tap (second tap after more than 260 ms) was taken for a single tap, the picture grew to full screen and the like was lost. The wait before full screen is now 420 ms and the second tap likes by itself (the `dblclick` event is only a fallback, de-duplicated with a 600 ms guard).

## 1.9.222 - 2026-12-16 (glass)

- Removed the glass layer under the bottom navigation (`body::after`, `--nv-bg` is no longer used).
- Header glass blur 13.2px (was 12px, +10%); `--hd-bf` in `:root`.

## 1.9.221 - 2026-12-16 (header cover outline)

- Collection page: the small cover in the header has the same outline colour as the collection card (the colour set in the admin, else the automatic one). The `--c` variable was only set on the big header block, so the small cover fell back to the accent colour.

## 1.9.220 - 2026-12-16 (update check)

- **Me > Check for updates:** after `REG.update()` the app now also reads `sw.js` from the server (cache-busted, no-store) and compares its `VER` with the running version. `REG.update()` can be answered with an old `sw.js` by a host or CDN and then wrongly said "up to date". When the server version is newer and no new worker is coming, the app clears its caches and the old worker and reloads (once per 60 s, never for an equal or older version); if that was already tried it shows the "found but not installed" message with the cache-reset button.

## 1.9.219 - 2026-12-16 (login background)

- Login page: the pictures behind are dimmer (opacity .3, was .5) and blurred (14px). The zoom starts at 1.12 so the blur does not show the screen edge.

## 1.9.218 - 2026-12-16 (version bump)

- Version bumped (`sw.js`, `index.html`, what's-new note) so installed apps fetch the 1.9.214-1.9.217 changes. No code change besides the version.

## 1.9.217 - 2026-12-16 (collection header, outline colour refresh, light header, emoji size)

- **Collection page header:** at the top it shows no brand or cover; once the big collection name has scrolled under the header, the small cover and name slide into it (curated and automatic colour collections). The author button of curated collections is no longer in the header.
- **Outline colour from the admin:** the colour settings are now part of the content fingerprint (`sigOf`), and the background refresh (`BOOT.bg`) fetches fresh data instead of the saved copy, so a colour-only change redraws the collection cards.
- **Light theme:** header glass 80% of the page colour (was 70%); dark theme unchanged.
- **Collection title:** the emoji is 0.85em of the title size.
- Version bumped (`sw.js`, `index.html`) so installed apps drop the cached files of 1.9.213.

## 1.9.213 - 2026-12-16 (glass strength)

- Header glass: 70% of the page colour at the top (was 60%), still fading in a straight line to 0% at the header's bottom edge.
- Navigation glass: 31% at the bottom edge (was 36%), still fading to 0% upward.
- Only two values in `styles.css` (`--hd-bg`, `--nv-bg`).

## 1.9.212 - 2026-12-16 (collection title: emoji first, stronger header tint)

- **Collection page title:** the emoji is first in the line, then the title (curated and automatic colour collections). It has the same size and opacity as the title; the big faint emoji behind the title (1.9.208) is removed.
- **Header gradient doubled again:** 40% in light theme and 20% in dark theme (was 20% / 10%), still fading to 0.

## Admin 2.51.0 + 1.9.211 - 2026-12-16 (outline colour of collections, by hand)

- **Admin > Collections:** every collection card (curated and automatic colour) has a round colour picker for the outline colour, in place of the plain dot on automatic ones. Pick a colour and it is saved at once. A **Auto colour** button appears next to a hand-set colour and goes back to the automatic one; the automatic card's existing **Reset** also clears it, and deleting a curated collection removes its colour.
- **Automatic means what it did before:** curated = a hue from its position, automatic colour collections = the colour they are made of. Nothing is stored until you pick a colour.
- **Storage:** `colour.hex = {key: "#rrggbb"}` (key `c:<id>` for curated, the colour key for automatic: the same keys as `covers` / `order`). It goes to `content.js` and the cloud `colour` setting with the rest of the colour settings; no migration needed. The admin normalises it (valid 6-digit hex only).
- **App:** the card border, the tinted header gradient of the collection page and the colour page all use the hand-set colour when there is one (`colHex`).
- Note: the default shown in the curated picker is computed from the collection's position in the admin; the app skips collections that have no published wallpapers, so for those the shown default can differ slightly from the app's automatic hue until a colour is picked.

## 1.9.210 - 2026-12-16 (header glass 60% -> 0%, glass behind the navigation)

- **Header glass:** the tint is 60% of the page colour at the top of the header and fades in a straight line to 0% at the header's bottom edge (light and dark theme alike; it was 38% / 34% and reached 28 px below the header). The blur fades along the same line, so there is no visible edge. Applies to the page headers (`.ph`, `.cph`, `.srb`) and the compact header (`#mh`). The scroll fade-in (`--hs`) is unchanged. `--hg-ext` (0px) can extend the layer below the header again.
- **Navigation glass (new):** a full-width glass layer sits behind the floating bottom navigation. It starts at the bottom edge of the screen with no margin, reaches 104 px (+ safe area) up and fades in a straight line to 0%, with a lower strength: 36% of the page colour at the bottom (`--nv-bg`). Phone layout only; not drawn on the login / premium / search / profile pages or while the viewer is open (where the navigation is hidden).
- Only `styles.css` changed.

## 1.9.209 - 2026-12-16 (faster bottom navigation)

- **The bottom navigation transitions are about twice as fast.** Selection pill slide .6s -> .28s; tab colour / opacity .4s -> .18s; icon .5s -> .22s; the icon and label settle-in animations .55s / .5s -> .25s / .22s (label delay .1s -> .04s); bar colour / shadow .45s -> .22s.
- **Quicker curve.** `--nve` is now `cubic-bezier(.2,.8,.2,1)` (fast start, soft landing, still no overshoot). It is only used by the navigation.
- Only durations and the curve changed (`styles.css`); reduced-motion users still get no animation, and no script depends on these times.

## 1.9.208 - 2026-12-16 (collection emoji behind the title, stronger header tint)

- **Collection pages (curated and automatic colour collections):** the emoji is no longer written after the title. It is drawn big (52 px) and faint (22%) behind the title; the title keeps its place and size. Pages without an emoji are unchanged.
- **Header tint doubled:** the top gradient in the collection colour is now 20% in light theme and 10% in dark theme (was 10% / 5%), still fading to 0.
- Files: `app.js` (the two `<h1>` templates), `styles.css`.

## 1.9.207 - 2026-12-15 (ask to turn system notifications on)

- **On open, the app checks whether system notifications are on** and, when they are not, shows a sheet (5 s after start, installed app only, never over the tour, the viewer, another sheet or the login / premium pages).
- Three cases: permission *not asked yet* = the existing "turn on notifications" sheet; permission *blocked* = a sheet that explains where to allow it (phone settings > apps > Wallzz > notifications, or the browser's site settings), because the browser will not ask again; permission *granted but the in-app switch is off* = a sheet with a "turn on" button (same action as the switch on the notifications page).
- Shown at most once every 3 days (`S.nr.ask`). Not shown when the admin master switch *Notifications in the app* is off.
- Limit: a web app cannot see the phone's own per-app notification switch when the browser permission is still granted.

## 1.9.206 - 2026-12-15 (viewer banner disappeared after a few wallpapers)

- **Fixed: the banner under the big picture vanished after changing a few wallpapers.** The viewer banner is refreshed after 5 new wallpapers and 30 s. The refresh emptied the slot and waited for the ad network script to fill it again; when the network did not (it can skip a position it already served), the slot stayed collapsed (`.ad:not([data-ld])` = height 0) until the viewer was closed.
- **Now the current creative is kept aside** during a refresh. If the new one has not loaded within 7.5 s it is put back, so the banner never disappears. After one failed refresh the viewer banner is left alone for the rest of the visit (no repeated flicker).
- Only `ADS.reload` in `app.js` changed; the first load, the home 300x250 slot and the admin banners work as before.

## 1.9.205 - 2026-12-15 (tap the big picture = full screen)

- **Tap / click on the big picture in the viewer** grows it to full screen with the same animation as the swipe down (`fsGo(1)`); in full screen a tap / click shrinks it back (`fsGo(0)`). Desktop shows a zoom-in / zoom-out cursor.
- **Double tap still likes.** The grow waits 260 ms; a second click cancels it, so the double-tap like keeps working.
- **Never triggered by** a swipe or a hold (the existing `fxNoClick` guard), the buttons, the eye checkbox, the Set wallpaper button, the ad slot or the neighbour pictures (those slide). Reduced motion opens it without animation.
- The old "tap in full screen shows the Set wallpaper button" handler is removed: that button is always visible in full screen, and the handler only left it lingering after the exit.

## Admin 2.50.0 + 1.9.204 - 2026-12-15 (notification settings icon, admin master switch)

- **Settings icon.** On the notifications page the settings are no longer a block of rows under the header. A settings icon sits at the left end of the header (next to *mark all as read*) and opens a small sheet with the two options that stay: *System notifications* and *New wallpaper news*.
- **Reminder option removed.** The third option (*reminder when I have not visited for a while*) is gone from the page. The come-back reminder itself still follows *System notifications* and the admin switch.
- **Admin master switch.** Admin > Notifications has a new on/off switch *Notifications in the app*. Off: the bell (home, Me) and the notifications page are hidden for everyone (the page shows "notifications are turned off"), nothing counts as unread, and the app sends no system notification, new-wallpaper news, come-back reminder, auto-change notice or push subscription. On: each user follows their own settings.
- **Order of reading.** The app reads the admin switch first (from the saved copy at start, then from the catalog) and applies the user's own settings only while it is on: `sysOn()` = admin switch AND user switch. The service worker is told the combined value, so background notifications stop too.
- **Storage.** `app_settings.notif` = `{"on": true|false}`, also in `content.js` as `notif` and in the admin's snapshot / Pull / Publish. New migration `025_notif_switch.sql` (re-creates `catalog_light()` with one more key). Without the migration the app treats notifications as on.
- Tests: `tests/notif-switch.test.mjs` (new), master-switch case in `notifications-logic.test.mjs`. `check-migrations` now allows 025.

## 1.9.203 - 2026-12-15 (splash version)

- The splash markup in `index.html` still said v1.9.179 and was only corrected by `app.js`, so a failed start showed an old version. It now carries the release number, and `version-sync.test.js` checks it.

## 1.9.202 - 2026-12-15 (start-up crash, collection stats and colour tint)

- **Fixed a start-up crash (also present in 1.9.201 - do not deploy that build).** The home feed reads `ADS` during the first render, before it was declared, so the app stayed on the splash screen for users without Wallzz+. The declaration now comes before the first render.
- *Popular collections* cards no longer show the wallpaper and like counts.
- The collection page shows the like count under the title, next to the existing image / video counts (hidden when zero).
- The collection page has a top gradient in the colour of the card border: 10% in light theme, 5% in dark theme, fading to 0.

## 1.9.201 - 2026-12-15 (home page medium rectangle 300x250 did not show)

- **Cause.** `app.js` got the default 300x250 slot back in the home feed, but the release number stayed 1.9.194. The service worker serves `app.js?v=...` cache first, so browsers and installed apps kept the old file, which does not use the `md` snippet.
- **Fix.** Release number raised in `sw.js` and `index.html`. No change to the ad logic or the database.

## Admin 2.49.0 + 1.9.194 - 2026-12-15 (default banner only under the wallpaper preview)

- **One default banner, one new id.** The two old default slots (`b` = 320×100 and `md` = 300×250) were used in many places with the same snippet, so the same ad-network position id sat in the feeds, the home page, favourites, downloads, creator pages and the viewer at once. Now there is ONE default slot with a new id, `vw` (320×100), and it is used **only under the wallpaper preview** (viewer), below the control buttons. In the admin it is the single *Viewer banner* row under *Default*.
- **Everywhere else is empty by default.** Feeds and wallpaper lists, the *Popular collections* page, the home page (between collections and the feed), favourites, downloads, creator pages, collection pages and the other places no longer show a default ad. A place shows an ad only when the admin adds a banner for it (*Ads > + Add banner*, choose the place and device). Every custom banner already has its own id (`bn_<id>`) and its own `{{id}}` per slot, so no two places share an id any more.
- **Nothing is lost.** The old `b` snippet is moved into `vw` once when the admin loads (and the app reads `ads.b` as a fallback for content published before this release). The old `md` snippet is no longer used by the app; copy it into a custom banner for the home page if you still want it.
- Admin: the coverage table shows *Default* only for the viewer; the other places show a number when a custom banner covers them and — otherwise.

## Admin 2.48.0 + 1.9.193 - 2026-12-15 (collections: cover, display order and wallpaper order, like the categories)

- **Display order.** Every collection card in admin > Collections (curated and automatic colour together, one list) has a drag handle ⠿ and ▲▼ buttons, like the category list. The order is stored as `C.colour.order` (keys: `c:<id>` for a curated collection, the colour key such as `red` / `mood:warm` for an automatic one) and the curated list is re-sorted to match, so the cloud `sort` follows. In the app, the home row and the *Popular collections* page use this order; collections that were never placed keep the old place after the placed ones. Nothing set = the old behaviour (curated by the reader's interests, then automatic ones).
- **Cover.** A small picture button on each card (same look as the category cover button) opens a picker with the wallpapers of the collection; a wallpaper under score 60 cannot be chosen, like a category cover. *Automatic* clears the choice. The cover is shown on the home / popular cards and on the collection page header. Without a choice the app keeps its old rule: first wallpaper of a curated collection, most liked one of an automatic colour collection. Stored as `C.colour.covers` = `{key: wallpaper id}`; a cover that is no longer in the collection is ignored.
- **Order of the wallpapers inside.** *Edit wallpapers* shows the wallpapers as tiles that can be dragged onto each other (the tile that is the chosen cover carries a ★). A curated collection keeps its order in `walls` (the cloud already stores it as `position`; the cloud import now reads it back in that order, before it was sorted by wallpaper id). An automatic collection stores `C.colour.sort` = `{key: [ids]}`; in the app these wallpapers come first in that order and new ones follow by popularity. *Reset* on an automatic collection also clears its cover and order.
- **No database change.** Order, covers and automatic-collection order travel with the existing `colour` setting (content.js and the `app_settings` row `colour`); `colov()` in the app and the admin's import / publish read and write the three new fields. `services/color.js` has two small shared helpers, `arrange()` and `moveTo()`, with tests.
- A new curated collection now gets its id at once (`id`), because the order key needs it.

## Admin 2.47.0 + 1.9.192 - 2026-12-15 (smart colour collections: measure one collection, stricter colour detection)

- **Measure one collection.** Every automatic colour collection card in admin > Collections has a **Measure again** button. It reads only the wallpapers that are in that collection now (plus any wallpaper that has no colour yet), so one collection is refreshed without touching the others. Wallpapers that moved to another colour leave the group; the toast says how many left and how many joined. *Measure all colours again* stays for the whole catalog.
- **Removed wallpapers stay out.** Measuring never touches `C.colour.rm`: a wallpaper you removed from a collection is skipped by *Measure again* and is not put back by any later measuring (the app already filters with the same list).
- **Stricter colour detection (`services/color.js`).** A colour now counts only when at least 25 % of the pixels have a real colour (was 10 %) and the winning hue holds at least 18 % of the picture (`HUE_MIN_SHARE`). Otherwise the picture falls back to its most frequent colour, so a dark picture with a small coloured spot is black again. Tests updated in `tests/color.test.mjs`.
- **Needed once.** Wallpapers measured before keep their old colour until they are measured again (*Measure all colours again*, or *Measure again* on one collection).

## Admin 2.46.1 - 2026-12-15 (collections: the number of wallpapers no longer looks like it changes)

- **Report:** "pressing Edit adds a lot of wallpapers, pressing Done brings back the old number". The data did not change (checked: the count text, `C.colour.add/rm` and `C.collections[].walls` are identical before, during and after). What changed was the view: the normal card shows only the first 10 wallpapers in *Preview in the app*, edit mode lists every member (35, 100 ...).
- **Fix.** The preview strip ends with a `+N` chip when the collection has more than 10; in edit mode the strip is hidden and the member list starts with the line *N wallpapers in this collection*, so there is one view and one number.

## Admin 2.46.0 - 2026-12-15 (editing the wallpapers of collections)

- **Same editing flow for curated and automatic colour collections.** *Edit wallpapers* (now on both kinds; the curated list used to be always open) shows the wallpapers that are in the collection, each with a × remove button, and a first dashed **+ Add** card. The card opens the full list of wallpapers in a window with a count, *All* / *Selected only* and *Done*.
- **Clear selection state.** A chosen wallpaper has a thick (4 px) accent frame, a second outer ring and a check mark; an unchosen one has a thin faint frame and is dimmed to 50 %. Nothing needed in the app: the data format (`walls` of a curated collection, `add` / `rm` of a colour one) is unchanged.

## 1.9.191 - 2026-12-15 (black & white = truly grayscale)

- **Cause.** The "mono" (black & white) bucket accepted a picture when 96 % of its pixels were within 12 levels of grey, so a picture with a small coloured part, a lightly toned one, or a plain grey wallpaper could land in it; and a dark or bright grayscale photo was filed as black / white because those checks ran first.
- **Fix (`services/color.js`).** `dominant()` marks a grayscale picture with an exact grey (r=g=b) only when at least 98.5 % of the pixels are within 8 levels of grey AND the brightness has a real spread (standard deviation >= 18, so a flat grey / black / white wallpaper is not a photo). Its last step never returns an exact grey for anything else (blue is moved by 1). `bucket()` now tests `r===g===b` strictly and before the black / white checks (lightness 0.08 - 0.94), so a dark grayscale photo is black & white while near-flat extremes stay black / white.
- **Needed once.** Wallpapers measured before keep their old colour until they are measured again: admin > Collections > *Measure all colours again*. New tests in `tests/color.test.mjs`.

## 1.9.190 - 2026-12-15 (popular collections as a card grid; colour collection page = normal collection page)

- **Popular collections page.** The rows (`.cli`) are replaced by the home-page card (`.tall`) in a 3-column grid (`.tg3`, same aspect ratio and radius as the home row), curated and automatic colour collections together, an ad after every 6 cards. Each card carries the image-icon + number and heart-icon + number badge (`cstat()`); the heart counts the user's favourited wallpapers in that collection.
- **Colour collection page.** Same layout as a curated collection: header with the save heart and the more menu, cover, title, counts, `.cg` card grid (shared `cgCards()`). The "make a collection from this colour" button is removed from the page (the `colfrom` handler stays but is unused). Saving a colour collection is kept in `S.cfavc` (local only, cleared on logout) and shows in Favorites > saved collections; the menu offers share and report.

## 1.9.189 - 2026-12-15 (home rows edge to edge, popular collections page tidy-up)

- **Home rows now bleed to the screen edge.** `#hb` had `overflow-x:clip`, which cut the full-bleed `.hrow` rows 14px inside the screen (the Me page's recent row has no `#hb`, so it was fine). The rule is now `overflow-x:visible`; `main` still clips the page. Affects the categories row and the popular-collections row on every home tab.
- **Popular collections page.** The "smart colour collections" heading is gone and the cards sit in the same `.cats` grid / page margin as the Categories page (they had an extra 16px of inline padding on top of the page margin). `colourSection(true)` is the heading-less form; the Favorites page keeps the heading.
- **Tapping a smart colour collection did nothing.** The global click selector (`SEL` in `app.js`) listed `[data-col]` but not `[data-ccol]`, so a tap on a colour-collection card (home row, popular collections page) never reached the handler that opens the colour page. `[data-ccol]` is now in `SEL`; the colour page lists the collection's wallpapers again.
- **Colour detection (`services/color.js`).** (1) New colour `mono` = black & white pictures (collection name "سیاه و سفید"): `dominant()` returns the mean grey (r=g=b) for a picture with no colour, and `bucket()` reads a mid-tone grey with channels within 3 levels as `mono` (near black / near white stay black / white). (2) A colour that covers at least 10 % of the picture now wins even when black / grey / white pixels are more frequent (hue histogram weighted by chroma; before, only the most frequent 4-bit bin counted). (3) Smart groups are one per colour: no more tone splits like light / dark / vivid orange; teal, blue, purple ... stay separate colours; a muted dark orange counts as brown. Old tone keys (`red-dark`) still match, so the admin's saved edits keep working. Wallpapers measured before keep their old colour until measured again: Admin > Collections > *Measure all colours again*.
- **Smart colour cards** show an image icon + number and a heart icon + number instead of the words "والپیپر" and "علاقه‌مندی" (the full text stays in `aria-label`).

## 1.9.188 - 2026-12-15 (update installs without data/catalog.json; reset of the whole app cache)

- **Why "new version found but not installed".** The service worker precached its whole list with one `cache.addAll`, which rejects when any single file fails. `data/catalog.json` was in that list but is not part of the source archive (a deployment built without it answers 404), so the new worker never installed and the update check could only say it had found a version and not installed it. Now only the app shell is required (and retried once); `data/catalog.json`, `cloud-config.js` and `supabase-lite.js` are best effort, like the icons and fonts. Test: `quality/tests/sw-install-soft.test.js` runs the install handler with a 404 for the optional files.
- **Reset of the whole app cache.** Me > Stored space has a new button *Reset app cache* (also offered as an action on the "found but not installed" toast). After a confirmation sheet it clears the saved pictures, viewed / downloaded lists, every browser cache of the app (the notification bookkeeping cache stays), the saved catalog copy and the service worker, and reloads so a fresh worker installs the newest version. Favourites, collections, account and settings are kept. It needs internet and says so when offline.

## 1.9.187 - 2026-12-15 (home: colour collections shown with the popular collections)

- **Cause.** The "popular collections" row of the home tab was built from the curated list (`COL`) only and was left out when that list was empty. A catalog whose collections are the automatic colour ones (the admin's Collections page lists them together with the curated ones, but they are stored apart in `colour`) therefore showed no collections on the home tab.
- **Fix.** `homeColRow()` shows the curated collections first and then the automatic colour collections (`smartGroupsNow()`, same switches, names, emoji and hand-edits as before) as cards of the same shape; a tap opens the colour page. The row appears when either kind exists. The "popular collections" page lists the colour ones under the curated ones, so its header link is never empty.

## 1.9.186 - 2026-12-15 (loading: a real blurred base)

- **Audit.** The viewer already had a real blurred base (its own 360 thumbnail under the big picture, `.lq`). The grid cards did not: until the picture had decoded, a card showed a grey moving shimmer, and the "blur" was only a transition on an invisible image.
- **Cards now load over a real blur.** `.fc` gets `--bc` (the wallpaper's dominant colour, `w.dom`); until `.imok`, a layer under the picture paints that colour with two lighter / darker blobs and a real `filter: blur(22px)`. No shimmer animation on those cards. Wallpapers without a dominant colour keep the old shimmer. Weak phones (`html.lite`) get the same base without the filter.
- **Mobile memory.** Loaded images drop `will-change`, so a long grid no longer keeps one compositor layer per picture.

## 1.9.185 - 2026-12-15 (Me page: three labels renamed)

- On the Me page the section **"والپیپر"** is now **"تصویر"**, **"ترجیحات محتوا"** is **"اولویت دلخواه"** and **"تغییر خودکار والپیپر"** is **"پیشنهاد تغییر پس‌زمینه"**. The sheets these rows open, the help (FAQ) answers that point to them, and the English texts (*Preferred content*, *Background change suggestion*) follow the new names. Toasts and the privacy/terms pages keep their wording.

## 1.9.184 - 2026-12-15 (lighter, shorter header blur)

- **Header glass is half as tall and much lighter.** The blur layer under the page headers (`.ph`, `.cph`, `.srb`, `#mh`) used to reach 56px below the header and fade over 76px with a 76% / 70% tint, which read as two layers with a visible step. It now reaches 28px below the header and fades over 38px along a 20-stop smootherstep curve (no flat spots), the tint is 38% (light) / 34% (dark) and the blur is 12px (was 14px).

## 1.9.183 - 2026-12-14 (smart local notifications: new wallpapers + come-back reminder)

- **New-wallpaper notification, no server needed.** `NW` in `app.js` compares the ids of every catalog the app loads (cloud, saved copy, `content.js`, `data/catalog.json`) with the ids this device already knows (`walls:nw` in localStorage, never more than 6000). Unknown ids become "fresh": a toast ("N new wallpapers", *See*), an item in the notifications list (bell badge) and, when the app is in the background, a system notification with the first new picture. A tap (`#new`, or the in-app button) opens the sliding viewer on exactly those wallpapers and clears the count. Rules: first run learns silently; a half-loaded cloud catalog (`_partial`) is ignored; known ids are only added, so a briefly smaller catalog never makes old wallpapers new again; a switch between cloud and local source re-learns silently.
- **Come-back reminder.** The page tells the service worker when the app was last used (`{t:'life'}` -> `/__life` in the `walls-known` cache) together with the texts in the app language. Periodic Background Sync (`walls-notifs`, installed Chromium apps) shows one reminder after 3, 7, 14 and 30 days away (`checkLife`), with the number of new wallpapers when there are some. Never at night (22:00-09:00 local), never while a window of the app is visible, never twice within 12 h, nothing after the 30-day step. Opening the app closes pending reminders and resets the steps; after 3+ days away the welcome-back toast says "Welcome back! N new wallpapers".
- **Background check of new wallpapers** (`checkWalls` in `sw.js`): with a local catalog it reads `content.js` (or `data/catalog.json`) and compares ids with the baseline the page stored (`/__wids`). With Supabase it only compares `wallCount` of `catalog_light` with the count the page stored (`tot`), so it announces a number but cannot name the wallpapers; the page finds them when it is opened.
- **Switches** at the top of the notifications page: system notifications (the existing switch, now visible there), *New wallpaper alerts* and *Remind me when I have been away*. Both new switches default to on and only act when system notifications are allowed.
- A browser cannot schedule an exact local notification for a closed web app (Notification Triggers were dropped from Chrome). Background checks depend on Periodic Background Sync, which only installed Chromium apps get and which the browser runs at its own pace (roughly every 12 h or more). Where it is missing (iOS, Firefox, a browser tab) the in-app toast and bell item still appear when the app is opened.
- Pure rules: `planNewWalls`, `awayStep`, `isQuietHour` in `src/features/notifications/logic.js` with tests in `tests/notifications-logic.test.mjs`. App version 1.9.183 (`sw.js`, `index.html`, What's New entry, English strings, release-stamp test).

- **Admin 2.44.0** with app 1.9.178: (1) **Colour collections are part of the Collections page** (the separate sidebar item is gone). Each automatic colour collection has the same fields as the others: name, English name and emoji (defaults: the colour's name, its English name and a colour emoji such as 🔴; empty or equal to the default = default). They keep the *Automatic colour* mark, the on/off switch, *Edit wallpapers* and *Reset* (which now also clears the names). The names are stored in `C.colour.names` = `{key:{n,e,m}}` (only what differs from the default) and go to `content.js` (`colour.names`) and the cloud settings. The colour filter switch and *Measure colours* moved to the top of the page. (2) **Duplicate detection looks at more than the hash**: identical picture (SHA-256 of the stored copy), look-alike picture (a 64-bit difference hash, so the same photo resized or re-saved is found), same file size + same pixel size, and same file name; the dialog lists which of these matched and shows name, size and pixel size of both files. A video is compared by its video file only (its poster is just a first frame). Flat or smooth pictures are never matched by the look-alike hash. The same check now runs for files added through the review form and when a file is replaced in the wallpaper editor (a confirmation). Each stored file keeps its original size, pixel size and hash (`osize`, `w`, `h`, `ph`); older files get them once, when first compared. (3) New button **Find duplicates…** on the Wallpapers page scans the whole library, lists the groups with thumbnails, and deletes the ticked ones (one of every group is always kept; "same name too" is optional). Rules live in `services/dupes.js` (new, loaded by `admin.html`; not used by the app). Tests: `tests/dupes.test.mjs`, `tests/color.test.mjs` (names, emoji).
## 1.9.179 - 2026-12-14 (card tap opens the sliding viewer; hold the full-screen picture = eye button)

- A tap on a wallpaper card now opens the normal viewer, where the neighbouring wallpapers can be slid (the automatic grow to full screen on open was removed: `growIn()` is no longer called from the open handler). Full size is still reached by swiping down in the viewer.
- In full screen, touching and holding the picture (320 ms, finger moved less than 10 px) works like the eye button for as long as the finger stays down: header, buttons and the eye itself hide (`#dt.fh.lp`) and come back when the finger lifts or the touch is cancelled. If the eye was already on, it stays on. A move before the hold is still the swipe that shrinks the picture; after the hold starts the swipe is dropped, so lifting never leaves full screen. Callout and text selection are off on the full-screen picture.
- App version 1.9.179 (`sw.js`, `index.html`, What's New entry, release-stamp test).

## 1.9.178 - 2026-12-14 (colour collections: names and emoji)

- The app uses the admin's name and emoji for the automatic colour collections (cards, group page title, and the name of a collection saved from a colour). English mode uses the English name. Defaults are unchanged apart from the colour emoji in front of the name. `services/color.js` gained `emoji()`, `defaults()` and `names()`. App version 1.9.178 (`sw.js`, `index.html`, What's New entry).

- **Admin 2.43.0** (no app change): category covers follow the image quality score. A wallpaper scoring under 60 cannot be chosen as a cover (greyed out in the cover picker, refused from the wallpaper editor's cover tick; not measured stays allowed). The picker lists the highest scores first. With no valid choice, the cover is the highest-scoring wallpaper of the category (not measured ranks below any score; if no wallpaper has a score, the first one as before). An earlier manual choice that now scores under 60 is not used. `content.js` and the cloud get the resolved cover id.
- **Admin 2.42.0** with app 1.9.177: new page **Colour collections** (Content group). It lists the automatic colour groups (same `smartGroups` code as the app), each with an on/off switch and an *Edit wallpapers* grid to add or remove wallpapers by hand; *Reset* returns a group to automatic. Only your changes are stored, in `C.colour` = `{on, off, add, rm}`, and they go to `content.js` (`colour`), the cloud settings (publish and pull) and the admin preview. The colour on/off switch no longer wipes these changes. *Measure colours* fills in wallpapers that have no colour yet.
## 1.9.177 - 2026-12-14 (admin controls for colour collections)

- The app applies the admin's `colour` settings: groups switched off are hidden, hand-added wallpapers are included and hand-removed ones are left out, also in the group page and for saved colour collections (`inKey`). Empty groups are not shown. App version 1.9.177 (`sw.js`, `index.html`, What's New entry).

- **Admin 2.41.0**: (1) Saving to the app folder (or Export) now measures each wallpaper's dominant colour and writes it as `dom` in `content.js`; before, only the cloud publish stored it, so smart colour collections were empty with file exports. A new main image resets the colour so it is measured again. (2) "Save to folder" can now remove files from `media/` that `content.js` no longer uses (deleted wallpapers, replaced images), only after a confirmation that lists them. Only `media/<id>/<file>` is touched; wallpapers with missing files are never pruned, and nothing is offered when the library is empty. This replaces the 2.33.1 rule for folder saves only; the .zip export cannot delete anything.
## 1.9.176 - 2026-12-14 (colour collections with content.js)

- `adminToCatalog` passes each wallpaper's `dom` (dominant colour) from `content.js`, so smart colour collections and the colour filter work when the catalog comes from content.js. App version 1.9.176 (`sw.js`, `index.html`, What's New entry).

- **Admin 2.40.0** (no app change): every stored file keeps the original file name it was added with (`files[role].name`). The duplicate check matches an incoming file by that name, exactly (case-insensitive, extension included), in addition to the picture hash. The duplicate dialog shows the stored name of the existing file. Older records without a stored name fall back to the wallpaper's original name, as before.
- **Admin 2.39.0** (no app change): duplicate check when adding images. A new file is compared with the library by picture (SHA-256 of the stored copy, computed once per file and kept on its record) and by file name, and with the other files of the same batch. A match shows both pictures with three choices: keep both, keep the old one (skip the new), or replace the old one with the new (wallpaper id, categories and author kept). "Apply to all" repeats the choice for the rest of the batch. Files stored before this version get their hash on the first import. `putFile` is split into `prepFile` (resize, measure, hash) and `storeFile`.
- **Admin 2.38.0** (no app change): the admin reads every table page by page. The server returns at most 1000 rows per request, so reads with a larger `limit` silently lost the rest: media files and category links went missing for most wallpapers. `pageAll()` now pages through wallpapers, wallpaper_media, wallpaper_categories and collection_wallpapers with stable orders.
## 1.9.175 - 2026-12-14 (smart colour collections; share link preview image)

- **Colour collections are built automatically.** The collections page lists groups made from each wallpaper's dominant colour (`services/color.js`, `smartGroups`). A group needs at least 6 wallpapers (`SMART_MIN`). A colour bucket is split into tone groups (`blue-dark`, `blue-light`, `blue-soft`, `blue-vivid`) only when at least two of its tones are big enough; otherwise the whole bucket is one group. Neutral colours (black, white, gray) are never split.
- **Mood groups.** Warm (red, orange, yellow, brown, pink), cool (green, teal, blue, purple) and neutral (black, white, gray) groups are added as a second, overlapping list (`mood:warm`, ...).
- **Order.** Groups with more of the user's favourites come first, then colour groups before mood groups, then by size. Each card shows its cover (the most liked wallpaper in the group), the count and the number of favourites in it.
- **Saving a group.** "Make a collection from this colour" works with family and mood keys too. A saved colour collection follows its key, as before.
- **Colour filter unchanged.** The home colour chips still use the 12 buckets, so every wallpaper with a colour can still be filtered.
- **Share link preview (server side).** Each wallpaper page's `og:image` and `twitter:image` point to a 1200×630 JPEG card (`/share/<id>.jpg`) made by `tools/build-share-cards.py` in the Pages workflow (Pillow). Full-size originals were often several MB, portrait or AVIF, which link-preview crawlers skip. A wallpaper whose image cannot be read gets the default card.
- Tests: `tests/smart-colour.test.mjs` (families, tones, moods, grouping rules); `tests/colour-app.test.mjs` updated for the collections page.
- App version 1.9.175 (`sw.js`, `index.html`, What's New entry).

- **Admin 2.37.0** (no app change): wallpaper list shows each image's quality score at its bottom-left corner (grey dash when not measured); the Wallpapers page has a score filter (80+, 60–79, under 60, not measured); the wallpaper editor has a crop and rotate tool (aspect presets: free, 9:16, 3:4, 1:1, 16:9; rotate 90°, flip) for image files. Crop only changes the file in the edit until you save.
- **Admin 2.36.0** (no app change): Ads page. The two default banners (Banner 320×100, Medium rectangle 300×250) are now two pinned rows at the bottom of the banner table ("Default" group, shown in All devices) and open the same way as other banners; the separate "Default banners" block and its big placements table are gone (Coverage still shows where defaults apply). Feed density moved into a collapsed section. Shorter texts in the script step, the banner list and the notes. Stored data is unchanged.
- **Admin 2.35.0** (no app change): on the Wallpapers page the selection rectangle can now start anywhere on empty space (beside, below or between the cards), like an Explorer window, not only in the thin gaps between cards. The page scrolls by itself near the top / bottom edge while dragging; Ctrl / Shift adds to the selection.
- **Admin 2.34.1** (no app change): Wallpapers page has a new "Missing files" tab (like "Unassigned"). With Select you can pick several wallpapers (or Select all) and remove their lost files in one go, delete the wallpapers, or search a folder for just the selected ones.
- **Admin 2.34.0** (no app change): a stored file that cannot be found is no longer dropped silently. It is first looked up in `media/` next to admin.html; if still missing, the wallpaper is flagged and a card (Overview and Publish pages) offers: find the files in a folder, upload again from the wallpaper editor, or remove the entries yourself. Publish deletes online only the wallpapers you deleted yourself here; wallpapers that are merely absent from this browser stay online. Importing no longer clears the stored files.
- **Admin 2.33.1** (no app change): the admin never deletes media by itself any more. Saving to the app folder no longer removes files from `media/`; publishing to the cloud no longer removes replaced files from storage or media rows; saving a wallpaper no longer drops stored files of other roles. Only the explicit Delete buttons (with a confirmation) still delete.

## 1.9.174 - 2026-12-14 (Wallzz+ and login use pictures already on the device; share text)

- Wallzz+ (premium) backdrop and the login screen now use only wallpapers whose picture is already on the device: the ones shown in a list or opened before. The set is kept in the app's own state (S.ld, up to 400 ids) and fills as images load. Until something is on the device, the choice falls back to all wallpapers.
- Login screen: abstract wallpapers come first, then still images before video (the app has no pixel size, so still images stand in for quality).
- Share text is laid out on lines with an emoji each (wallpaper: title and category; collection: name). The link is passed separately.

## 1.9.173 - 2026-12-13 (terms and privacy open inside the app)

- **App**: "شرایط استفاده" and "حریم خصوصی" on the Wallzz+ page no longer open a new browser tab. They open in a full-height sheet inside the app, with a Persian / English switch and a close button; the system Back button closes it like any other sheet. The text comes from terms.html / privacy.html (cached by the service worker), so it works offline once opened. If it cannot load, a link to open the page in the browser is shown.

## 1.9.172 - 2026-12-13 (admin 2.33.0: ads page layout)

- **Admin 2.33.0**: "Ads" moved above "Wallzz+ plans" in the sidebar. The Ads page now has two clear steps: 1) the ad network script (own highlighted card with a help box, shown first because every banner depends on it) and 2) the banners as a table (title, placement type, code set or not, devices, size, status, actions, on/off switch) with a device filter, an "Active only" switch and an editor that opens under the row. Coverage moved into a collapsed section below. Only the look changed: the stored ads data (script, banners, feed density, defaults) and the app are untouched.

## 1.9.172 - 2026-12-13 (optional English texts; admin 2.32.1)

- **Admin 2.32.1**: Categories: the "Cover…" text button is gone (the cover thumbnail at the start of the row still opens the picker). Notifications: "Open a wallpaper" shows a grid of small previews instead of a text-only list; the collection picker shows a wallpaper's title on hover.
- **Admin 2.32.0**: an optional English text can be typed next to the Persian one for categories (already there), authors, collections and notifications (English title and message). Leaving it empty is fine. The values are exported in content.js (nameEn / titleEn / bodyEn).
- **App**: when the app language is English, these names and notification texts show in English if an English text exists; otherwise the Persian text stays. Only the content.js / admin preview source carries the English texts for authors, collections and notifications; the Supabase tables have no columns for them yet.

## 1.9.171 - 2026-12-13 (admin 2.31.5: sidebar groups, content from content.js)

- **Admin 2.31.5**: the file picker for the content no longer filters file types (content.js could show greyed out), and the setup card accepts a dropped file.
- **Admin 2.31.4**: an empty dashboard shows a large "Set up content" button that loads the app's content.js; the content is saved in the browser, so it stays after reopening. Import (and the button) work from every page.
- **Admin 2.31.3**: the admin no longer starts with demo categories and authors. Without data it stays empty; a dashboard still holding only those demo defaults is replaced by content.js (or emptied when content.js can't be loaded, e.g. opening admin.html by double-click).
- **Admin 2.31.2**: Import accepts the app's content.js file too (not only the admin's .zip export). Its images are read from the media folder next to admin.html.
- **Admin 2.31.1**: a dashboard that was saved empty in this browser loads the wallpapers from content.js on opening (before, only the very first run did).
- **Admin 2.31.0**: the sidebar options are grouped: Content (Wallpapers, Categories, Collections, Authors, Notifications, Wallzz+ plans, Ads), Analytics (Analytics, Where people leave, Ads & Wallzz+, Visitors), System (Speed & errors, Errors, Audit log) and Publish (Cloud, Publish & backup).
- **Admin content**: when admin-backup.json has no wallpapers, the admin starts from content.js (the app's own export), and Import does the same for zips whose backup is empty.

## 1.9.171 - 2026-12-13 (home header; admin 2.30.1)

- **Admin 2.30.1**: the tabs Analytics, Speed & errors, Where people leave, Ads & Wallzz+, Visitors, Errors and Audit log opened nothing (the overview stayed on screen). Their code had ended up inside the body of the Walls page handler (`after.walls`), so it only ran when the Walls page was drawn, and never once that handler was replaced later in the file. It now sits at the top level, right after the `after` object. Nothing else in the admin changed.
- **Home header on scroll**: when the catalog has no video / battery / dual / 24h wallpapers (no tabs), the compact header had no background. It now has the same glass as the headers of popular, favorites and categories.
- **Wallzz** is written between the search button and the bell / Wallzz+ button in that case (nothing changes when the tabs are shown).

## 1.9.170 - 2026-12-13 (spacing fixes)

- **Subscription card**: the round settings button in the card header no longer touches the progress bar (12 px between them).
- **Scroll-to-top button**: sits 12 px above the bottom navigation, measured from the real position of the bar (it used to touch it); desktop and pages without navigation are unchanged.
- The 404 page uses the look of the offline page, with a single button.

## 1.9.169 - 2026-12-13 (fix: splash stuck after an update)

- **New `boot-guard.js`**, loaded before app.js and independent of it. After an update the page could stay on the splash for ever (old and new files mixed). The guard asks the service worker in charge for its version; if it differs from the page's `APP_VER`, the versioned shell caches (`walls-<version>`) and the workers are removed and the page reloads once per browser session (online only). Photos, catalog, pages and notification data are kept.
- **Splash watchdog**: still there after 7 s = the same clean-up (once per session); after 10 s the splash is closed by force.
- `boot-guard.js` is in the service worker's CORE list. Release stamps moved to 1.9.169 (sw.js, index.html, app.js what's-new, avif-delivery test).

## 1.9.168 - 2026-12-13 (admin 2.30.0, analytics dashboard step 5)

### Visitors
- **Anonymous visit hashes.** Every analytics event also records one hash per visit: sha256 of a monthly random salt, the IP address and the browser string. Only the hash is stored. Salts of past months are deleted, so hashes of different months cannot be linked. Hashes are kept 35 days.
- **Admin page "Visitors"**: daily active visitors (last 7 full days), monthly active to date, stickiness, return rate the next day and within 7 days, and a per-day table.
- **Migration `024_visitors.sql`**: the hash, `track_event()` and two admin-only functions, `visit_summary()` and `visit_month_to_date()`. Run after 023.
- **Privacy page**: now describes the anonymous usage counts (Persian and English). It did not describe them before, and it now also says that rate-limit addresses are kept in a counter table and cleared periodically.
- Known limits: people behind one IP and browser count once; a visitor who changes IP counts again; the first day of a month cannot see returns from the end of the previous month.

## 1.9.167 - 2026-12-13 (admin 2.29.0, analytics dashboard step 4)

### Ads and Wallzz+
- **Ad views.** analytics.js counts an `ad_view` once per ad, per screen and per visit, when at least half of the ad is on screen. Only free users see ads, so only they are counted. The count has its own budget of 40 per visit.
- **Wallzz+ funnel.** `plan_view` is sent when the plan page opens; `plan_tap` when the buy button is tapped. Payment is not connected yet, so the tap shows interest only.
- **Screen-based routes.** Events now use the screen the app reports (`WZAN.screen`) instead of the URL hash, which was almost always `home`. Counts from earlier releases are not comparable per screen.
- **Migration `023_ads_plans_events.sql`**: allows `ad_view` and `plan_tap`, and re-creates `track_event()`. Run after 022.
- **Admin page "Ads & Wallzz+"**: ad views by screen and device, speed with and without ads on the latest version, and Wallzz+ page views and buy taps.
- Ad clicks and ad income are not visible to the app: the ad network's dashboard has them.

## 1.9.166 - 2026-12-13 (admin 2.28.0, analytics dashboard step 3)

### Where people leave
- **Exit event.** When the page is hidden or closed (switching apps, locking the phone, closing the tab), analytics.js sends one `exit` with the screen the visit was on. The app reports its current screen (`WZAN.screen`); no id is sent. At most 10 exits per page load.
- **Migration `022_exit_events.sql`**: allows the `exit` event in `analytics_daily` and `track_event()`. Run after 021.
- **Admin page "Where people leave"**: exits per screen, share of all exits, and split by phone, tablet and desktop.
- Known limit: a visit that is hidden several times (for example, switching apps) counts once per hide.

## Admin 2.27.0 - 2026-12-13 (analytics dashboard, step 2; app unchanged at 1.9.165)

- **Speed & errors page** in the admin: LCP, INP, CLS, FCP and TTFB by phone, tablet and desktop (p75 and share of good samples), and errors per app version next to the measured visits of that version.
- **Migration `021_quality_views.sql`**: `rum_by_device()` and `quality_by_version()`, admins only. Run after 020.
- The error rate per version is an estimate: the denominator is the speed sampler's visits (about 1 in 5), not all visits.

## Admin 2.26.0 - 2026-12-13 (analytics dashboard, step 1; app unchanged at 1.9.165)

- **Analytics page** in the admin: view-to-download rate (all, and per phone / tablet / desktop) for 7, 30 or 90 days, the most favourited wallpapers and the most downloaded wallpapers (signed-in users).
- **Migration `020_admin_ranking.sql`**: `admin_wallpaper_ranking()`, admins only. Run after 019.
- Uses only data that already exists. No new tracking, no visitor identifiers.
- Known limit: anonymous downloads are counted in the totals but cannot be split per wallpaper until a later step.

## 1.9.165 - 2026-12-13 (admin 2.25.0)

### Colour filter and colour collections
- **Dominant colour per wallpaper.** The admin measures each wallpaper's colour from its image when it is published (`services/color.js`: a 48x48 copy, most frequent colour) and stores it in `wallpapers.dominant_color` (`#rrggbb`). Wallpapers published before this release get their colour on the next Publish, using the small thumbnail first.
- **Colour bar on home.** Chips for the colours present in the current type tab, with counts. Searching hides the bar.
- **Colour collections.** The collections page lists the colours; each colour has its own page with a "make a collection from this colour" button. That collection always follows its colour (no stored list, not synced to the account, not added to favourites). Adding to a normal collection, deleting a collection and the auto-wallpaper source all handle both kinds.
- **Admin switch.** "Colour filter & colour collections" turns the whole feature off for everyone (`app_settings.colour`, returned by `catalog_light()`).

### Database
- `018_wallpaper_color.sql`: `wallpapers.dominant_color` and `catalog_json()` / `wallpaper_feed()` return `dom`.
- `019_colour_switch.sql`: the `colour` setting and `catalog_light()` returns it.
- Run both after `017`, in order.

### Tests
- `tests/color.test.mjs`, `tests/colour-app.test.mjs` (runs the real colour block of `app.js`).

## 1.9.164 - 2026-12-13 (admin 2.24.0)

### Images: AVIF first, WebP as the fallback, the original file for download and saving
- **AVIF for browsers that can decode it.** A wallpaper whose thumbnail is named `...-av-w360.webp` also has `-w360 / -w720 / -w1080.avif` files next to its WebP sizes. The app (`services/image-loader.js`) asks the browser once whether it can decode AVIF (a 16 px test image; the answer is kept in `wz-avif`) and then builds every grid, strip, tile and viewer address (`src`, `srcset`, `warm()`, the blurred placeholder) with `.avif`; all other browsers keep getting the same `.webp` addresses as before.
- **WebP is the fallback, in three places.** (1) A browser without AVIF support, or before the first answer, uses WebP. (2) A wallpaper without the `-av-` marker (everything published before this release) never gets an AVIF address. (3) An AVIF that fails to load (missing file, broken file) is swapped for its WebP twin once, before the retry button appears; three such failures switch AVIF off for the session.
- **Download and "set wallpaper" save the original.** `dl()` now fetches the file the admin uploaded (`media.main` / `full`) and saves it byte for byte with its own extension (jpg, png, webp, avif). Before, the picture was re-drawn onto a 1080x1920 canvas and re-encoded to PNG. On iOS the share-sheet file is the original too; a WebP/AVIF original is converted to PNG at its own size (at most 16 MP) because Photos only takes JPEG/PNG for sure. A failed request shows the existing retry toast instead of saving a thumbnail. Sharing a link/preview is unchanged (720x1280 JPEG).
- **Admin 2.24.0 writes AVIF.** Browsers cannot write AVIF from a canvas, so `vendor/avif/` holds a single-thread WebAssembly encoder (libavif via @jsquash/avif 2.1.1, Apache-2.0), loaded on demand from the same origin. Per wallpaper: AVIF 360/720/1080 are uploaded first, then WebP 720/1080, and the `-av-w360.webp` marker last, so a failed upload never leaves a marker without its files. The AVIF set is all-or-nothing; if the encoder cannot load (no WebAssembly, blocked) the admin behaves exactly as before (WebP only, no marker). Old siblings, AVIF included, are removed with the old thumbnail. The static export (`Save to folder` / `.zip`) writes the AVIF files as well.
- **Existing wallpapers:** a new button in Cloud, *Add AVIF to existing wallpapers (N)*, queues them; press *Publish changes* and each one gets new thumbnails (WebP + AVIF). Nothing is regenerated unless you press it.
- **Supabase:** run `supabase/migrations/017_avif_mime.sql` once (adds `image/avif` to the allowed types of the `wallpapers` bucket; `schema.sql` is updated for new projects). Without it AVIF uploads are refused by Storage and the admin reports the error.
- **CSP:** `tools/csp-build.mjs` adds `'wasm-unsafe-eval'` to `script-src` of `admin.html` only (the public pages keep the strict policy; no `unsafe-eval`).
- **Service worker:** AVIF files share the size classes of the WebP ones in the byte-budget image cache.
- `tools/check-migrations.mjs` now accepts the already existing migrations 015-017 (it failed on 015 and 016 before).
- New test `quality/tests/avif-delivery.test.js` (32 checks, including a real AVIF encode); `image-variants.test.js` updated for the new download code.
- Version stamps bumped to 1.9.164 (`index.html`, `sw.js`, Android build metadata); admin to 2.24.0.

## 1.9.163 - 2026-12-12

### Scroll-to-top button
- A round button (`#tt`, created in `app.js`) fades in above the navigation once any page has been scrolled about a screen and a half (at least 700px). A tap scrolls smoothly to the top (instantly with reduced motion), and the button fades out again near the top.
- Hidden while the viewer or a bottom sheet is open; in the corner on desktop and on pages without navigation (premium, login, search, profile).
- Version stamps bumped to 1.9.163 (`index.html`, `sw.js`, Android build metadata).

## 1.9.162 - 2026-12-12

### Header glass lighter; compact home header without tabs when only wallpapers exist
- The page-header glass layer is lighter: tint 88% -> 76% (light) and 82% -> 70% (dark).
- Compact home header (`#mh`): when no wallpaper has type video, battery, dual or 24h, the tab buttons are not drawn and the bar has no background, border or blur (class `nomts`); only the search button and the bell / Wallzz+ button remain, and the empty bar lets touches through to the page.
- Version stamps bumped to 1.9.162 (`index.html`, `sw.js`, Android build metadata).

## 1.9.161 - 2026-12-12

### Image loading: blur placeholder in the viewer for every size, tap to retry
- Viewer (big) cards now draw the blurred 360 thumbnail (class `lq`, already in memory from the grid) under the 720/1080 picture, so the card is never empty while the big file downloads. The sharp picture fades in over it; cached pictures still appear at once with no blur, and the placeholder is removed after the fade.
- The same blur-up rule now covers every size and every box: 360 and 720 in grids, strips, categories, recent and collections, and 720/1080 in the viewer.
- A picture that fails to load is no longer shown broken. Its box keeps the placeholder and shows a retry button; a tap anywhere on the box loads it again (first retry: same address; later retries add `?rt=` so a cached failure is skipped). A successful load clears the retry state.
- Version stamps bumped to 1.9.161 (`index.html`, `sw.js`, Android build metadata) so installed apps detect the update.

## 1.9.160 - 2026-12-12

### Version stamp fix (updates were not detected)
- The code already contained the 1.9.154-1.9.160 work (paged catalog, offline mode, share chunk), but `index.html` and `sw.js` still said 1.9.153. The browser saw the same service worker and the same `?v=1.9.153` URLs, so "Check for updates" answered "up to date" and old cached files kept being served.
- Bumped `APP_VER`, every `?v=` tag in `index.html`, `VER` in `sw.js` (cache name `walls-1.9.160` and the CORE list) and the Android build metadata to 1.9.160.

## 1.9.153 - 2026-12-12

### Subscription card layout
- Moved the plan label from its own row into the subscription-management button for active and ending-soon Wallzz+ cards.
- Kept the management action, renewal button, status indicator and progress bar behavior unchanged.
- Added compact button styling for narrow mobile screens and regression tests for monthly, yearly and lifetime plans.
- Updated `index.html`, `sw.js` and Android build metadata to version 1.9.153.

## 1.9.152 - 2026-12-12

### Phase 2 hardening
- Pages reusable workflow now receives only the publishable Supabase key from its callers (least-privilege secret passing); the production smoke job now has access to the production Environment URL.
- Added strict VAPID public-key validation (65-byte uncompressed P-256 point on the P-256 curve) to Pages, release and staging pipelines. Empty keys remain an explicit push-disabled mode.
- Bounded the offline starter catalog to the newest 60 wallpapers and 512 KiB of metadata; the full catalog still feeds SEO pages. First-run image warm-up considers `media.main` and caps each of four thumbnails at 450 KB.
- Added a mandatory `WALLZZ_MIGRATION_HISTORY_VERIFIED=true` operator gate before `db push`, because the existing three-digit migration filenames are legacy and differ from Supabase's documented timestamp naming convention. Existing files were not renamed without inspecting the live remote migration ledger.
- The login screen no longer fabricates a Google identity when cloud auth is unavailable; continuing without an account is a clearly identified local guest session.
- Added regression checks for VAPID key shape, reusable workflow secrets, production smoke environment access and demo-auth prevention.
- Remote migration verification, actual Supabase deploy, VAPID provisioning and live-catalog export still require owner credentials and a reachable hosted project.

## 1.9.151 - 2026-12-12

### Release readiness step 2: VAPID, migrations, API deploy and offline first-run content
- Pages CI now passes the exact production Supabase URL and publishable key to the catalog exporter; `build-pages.py` no longer relies on a stale checked-in `cloud-config.js` during the production export.
- The current public catalog is exported as `dist/data/catalog.json`. The build stops if the live catalog has no published wallpapers, preventing a blank catalog from replacing the deployed site.
- Service Worker precaches the offline catalog and copies it into the data cache. After installation it best-effort caches up to four small non-video thumbnails (with size and time limits); thumbnail network failures do not fail app installation.
- `content.js` and `admin-backup.json` no longer ship the two demo notifications (the "تست" and malformed Digikaalaa sample). Their notification arrays are empty; no real user content was fabricated.
- `WALLZZ_VAPID_PUBLIC_KEY` is now wired through Pages, production release and staging. Release workflows sync the public key to Supabase as `VAPID_PUBLIC_KEY`; the private key and `PUSH_SECRET` remain Supabase-only. Missing public key leaves Push disabled with a visible CI warning; malformed values fail the workflow.
- Updated Supabase workflows to `supabase/setup-cli@v3`, added explicit remote migration history checks and remote `db push --yes`, and require the matching `SUPABASE_DB_PASSWORD` Environment Secret.
- Added `supabase/config.toml` with explicit `api` and `send-push` function settings, verified the API wrapper/implementation path, and updated the release, staging and rollback function-deploy commands.
- Added the canonical `supabase/MIGRATIONS.md` inventory for baseline `schema.sql` and migrations 002–014, with dependencies and remote-history cautions. CI now runs `tools/check-migrations.mjs`.
- Replaced the brittle fixed decorative `alt=""` count with a semantic image-alt test; all app image templates must declare `alt`, while decorative images may remain intentionally empty.
- Added offline-first build tests and removed demo notifications from checked-in backups. Version 1.9.151 (`sw.js` VER, `index.html` APP_VER and versioned assets).
- Remote Supabase migration execution, Pages deployment, VAPID secret provisioning and real-device offline verification still require the account credentials and a deployed environment; they are not claimed as executed by this source-only update.

## 1.9.150 - 2026-12-12

### Android / release readiness fixes
- Added `android-build/build-twa.sh` and a Persian TWA build guide. The script pins Bubblewrap 1.27.0, checks the published manifest and assetlinks, requires JDK 17 + Android API 36, and blocks builds unless the generated Gradle project targets API 36.
- Added local Android build-output and signing-key ignores; keystores must stay outside the Git repository.
- Main Node suite: 223 passed, 3 skipped, 0 failed. Quality suite: 30 passed, 0 failed.
- Made `.well-known/assetlinks.json` the single canonical Digital Asset Links file and aligned it with the project's `ir.wallzz.twa` package and the fingerprint supplied in the ready file. The fingerprint still must be verified against the actual signing certificate after PWABuilder creates the signed package; Play App Signing needs its own fingerprint.
- Added the Supabase CLI entry point at `supabase/functions/api/index.ts`, delegating to the maintained `api/edge/index.ts` implementation so the existing deploy workflows can find the `api` function.
- Passed the public `WALLZZ_VAPID_PUBLIC_KEY` GitHub Actions variable into the Pages build so `cloud-config.js` can enable web push when configured. The matching server public/private keys and push secret still need to be configured in Supabase.
- Corrected the decorative-image accessibility test to expect the 18 existing decorative `alt=""` images.
- Updated setup documentation to include migration 014.
- Disabled the client-side simulated Wallzz+ purchase. Until a real payment provider and server-side purchase verification are connected, tapping a plan now reports that online payment is not available and never unlocks premium locally.
- Version 1.9.150 (`sw.js` VER, `index.html` APP_VER and versioned assets).

## Unreleased

### Architecture step 3, slice 4: Wallzz+ and birthday-gift rules (not wired in)
- New `src/features/premium/rules.js`: `isPremium`, `daysLeft`, `isActive`, `hasGift`, `isAdFree`, `birthdayIn`, `purchaseSub`, `isPlanChange`, and the markup for the status card, the gift card and the birthday banner. Same rules as `prem`, `left`, `active`, `gift`, `adfree`, `bdNext`, `subCard`, `giftCard`, `bdBan` and the plan object in `buy()`; the clock and the saved state are passed in.
- New test `tests/premium-rules.test.mjs` reads the originals from `app.js`, runs them with a frozen local-time clock and compares results over 72 saved states (free / premium, lifetime, 25 days left, exactly 7 days, just over 7, expired, ends now; gift running / ended / ending now), year-wrap, leap-day and same-day birthdays, and both date languages. Ten deliberate changes to the module were each caught.
- `app.js` is unchanged, so there is no runtime change and no version bump; this ships with the next release.

## 1.9.149 - 2026-12-12

### Architecture step 3 (first three slices): pure code moved into modules, not wired in yet
- New pure modules, each the same code as the original in `app.js` with no globals: `src/core/` (`escape`, `text`, `random`, `version`, `merge`, `query-guard`, `format`, `grid-ads`), `src/features/notifications/logic.js` (the rules of `NT`: visible list, unread count, sync plan, "time ago", card markup) and `src/features/catalog/model.js` (`sanCat`, `buildCatalogModel`, `pruneState`: what `applyCatalog` computes and writes into the globals, as a pure result).
- `app.js` still uses its own copies, so behaviour is unchanged. The only edit in `app.js` is the What's New line for this version.
- Three new test files (`core-pure`, `notifications-logic`, `catalog-model`) read the originals out of `app.js`, run them with stubbed globals and a frozen clock, and compare every result with the new modules. Deliberate changes to the modules (1 in core, 5 in notifications, 8 in catalog) were each caught by a test.
- `docs/STEP3-modules.md` lists what moved, what did not, and the order of the next slices.
- Not run in a browser or on a phone.
- Version 1.9.149 (sw.js `VER`, `APP_VER`, `?v=` tags incl. the stylesheet, README files, What's New).

## 1.9.148 - 2026-12-12

### Performance step 2: CSS minified in the deploy build
- `tools/minify-dist.mjs` now also rewrites `*.css` in `dist/` (esbuild CSS loader, whitespace + syntax minify, no target so nothing is lowered). `styles.css` goes from about 124 KB to about 110 KB (-11 %) in the deployed copy; the repository source stays readable.
- Safety: fallback declaration pairs are kept (`background:rgba(..);background:color-mix(..)`; the first value may be rewritten to the equal hex form, e.g. `#1e1e2499`), and the tool fails the build when the `@font-face` count or the set of `@keyframes` names changes. Checked on the real file: 6 `@font-face`, 89 `@keyframes`, 16 `color-mix(`, 26 `-webkit-backdrop-filter`, 62 `env(` before and after; only one `@media` was merged.
- `pages.yml` step renamed; `docs/STEP8-performance.md` updated. New test `tests/minify-css.test.mjs` (runs when `ESBUILD_DIR` points to an esbuild install; skipped otherwise).
- No app code change. What's New: one general line (the release test requires an entry).
- Version 1.9.148 (sw.js `VER`, `APP_VER`, `?v=` tags incl. the stylesheet, splash, README files).

## 1.9.147 - 2026-12-12

### Performance step 1: CSS in its own versioned file
- The whole `<style>` block of `index.html` (about 124 KB) moved, unchanged and in the same order, to `styles.css`; `index.html` links it with `<link rel="stylesheet" href="styles.css?v=1.9.147">` at the same place in `<head>`. Nothing is reordered, so the cascade (many later rules override earlier ones) is exactly as before. `index.html` went from about 197 KB to about 73 KB.
- `styles.css` is cached on its own: precached in `sw.js` CORE (`styles.css?v=`) and served cache-first when the URL has a version, like `app.js`. A release that changes only HTML no longer re-downloads the CSS, and the other way round.
- Relative `url()` paths (fonts, icons) still resolve, because `styles.css` sits in the same folder as `index.html`.
- Tests: `version-sync` now also checks the stylesheet link version, the `sw.js` CORE entry, and that no inline `<style>` came back; `img-nt-class` reads `styles.css`.
- Not done on purpose: no critical-CSS split yet (it would need a visual check on a real device) and no CSS minification (the deploy minifier only handles `.js`).
- Note: `tools/audit-assets.mjs` will now report `styles.css` against its 60 KB CSS file limit (`cssFileKb`); before, the CSS was inline and not counted.
- What's New: one general line (the release test requires an entry for the current version). `seo-alt.test.js` fails on the original 1.9.142 upload too (decorative `alt=""` count 18, expected 17): not caused by this release, left for a separate review.
- Version 1.9.147 (sw.js `VER`, `APP_VER`, `?v=` tags incl. the stylesheet, splash, README files).

## 1.9.146 - 2026-12-12

### App: lower memory in the wallpaper viewer (adaptive prefetch)
- Decoding ahead is now limited by device tier. `PF.decodes(k)`: strong devices decode the neighbours at -2, -1, +1, +2; medium devices decode only the next wallpaper (+1); weak devices decode nothing ahead of time. Before, medium devices also decoded their neighbour and every tier except weak decoded at the decode step of `warm()`. Loading (the network download) is unchanged for the tiers that already had it.
- `warm(w, k)` receives the offset so the decision is per neighbour.
- Budget of kept neighbour images (`PF.keep`): strong 16 -> 10, medium 8 -> 5, weak 4 -> 3. One decoded 1080x1920 RGBA bitmap is about 8 MB, so this is the main RAM cost.
- Day/night/lock/home variants are still prefetched only on strong devices (unchanged).
- Version 1.9.146 (sw.js `VER`, `APP_VER`, `?v=` tags, splash, README files, What's New).

## 1.9.145 - 2026-12-12

### App: header glass (softer, page-coloured)
- The header glass (`.ph`, `.cph`, `.srb`) is tinted with the page background (`--bg`, 88 % light / 82 % dark) instead of the grey-blue glass tint shared with the nav bar, which looked darker than the page. Blur is 14 px with no saturation boost. The navigation bar keeps its own glass.
- The layer now extends 56 px below the header (was 26 px) and fades out along a smoothstep curve over 76 px (it was a ~47 px stepped gradient), so there is no visible edge.
- It fades in over 56 px of scroll (was 40 px, `--hs` in app.js) and its opacity eases over .28 s (was .18 s).
- The compact header (`#mh`) uses the same page-coloured, fading layer instead of a flat bar with a hard bottom border.
- Version 1.9.145 (sw.js `VER`, `APP_VER`, `?v=` tags, splash, README files, What's New).

## 1.9.144 - 2026-12-12

### App: hold the like button to add to a collection (fix)
- The hold gesture added in 1.9.132 never actually worked: the synthetic click that runs "Add to collection" was swallowed by the listener meant to swallow the click that ends the hold, because the flag was set before the action ran. The action now runs first and the flag is set after it.
- The "swallow" flag now eats only the next click (within 5 s, and it is cleared by the next press), so a long hold no longer lets the release toggle the like.
- The hold is no longer cancelled by `pointerleave` (it fired when a mouse crossed the icon's inner elements); a move of more than 10 px, an early release or `pointercancel` still cancels it. The hold is ignored while a sheet is already open.
- Feedback while holding: the heart shrinks softly to .8 (`.lkh`, off under reduced motion). Haptic tick when the picker opens (unchanged).
- Behaviour of the action is unchanged: it likes the wallpaper if needed (1.9.22) and opens the collection picker.
- Version 1.9.144 (sw.js `VER`, `APP_VER`, `?v=` tags, splash, README files, What's New).

## 1.9.143 - 2026-12-12

### App: bottom navigation (calm / luxury / minimal / flat)
- One shared easing curve (`--nve`, cubic-bezier(.22,.61,.36,1), no overshoot) for the whole bar. The selection pill now glides in 0.6 s (was 0.45 s with a slight spring), fades in 0.35 s.
- The selected icon/avatar no longer bounces (`bnc`: lift + 1.18 scale); it settles in with a short fade from 0.88 scale (`nvi`). The selected label fades in with a 3 px rise after a 0.1 s delay (`nvl`).
- Press feedback is quieter: scale .97 + opacity .72 (was scale .95).
- Colour, border and shadow changes (e.g. theme switch) ease over 0.45 s.
- Flat look: the heavy floating shadow (0 10px 30px / .35) is replaced by a whisper-light one (0 8px 24px / .07 light, .28 dark); the selection pill is a flat tint (6.5 % black light, 8.5 % white dark).
- Unchanged: icon/label contrast (1.9.4), bold labels (1.9.10), sizes and spacing (1.9.139 / 1.9.142), glass blur.
- `prefers-reduced-motion`: all nav transitions/animations are off except a short pill fade.
- Version 1.9.143 (sw.js `VER`, `APP_VER`, `?v=` tags, splash, README files, What's New).

## 1.9.142 - 2026-12-12

### App: bottom navigation
- The selected tab's flex share is 1.7 (it was 2.1) and its padding is 6px 8px (6px 4px at 360px and below). The other items get the freed width, so the spacing between them grows by about 4 px each on a 390 px screen.

## 1.9.141 - 2026-12-12

### App: update message (What's New)
- `whatsItems()` now sorts newest first (`.sort((a,b)=>vcmp(b,a))`); it was oldest first. A user who skipped releases sees the latest version at the top and older ones below it, in descending order.
- The user-facing `WHATS` notes were rewritten as one short, general line per release (two for 1.9.137). Purely technical releases (1.9.127, 1.9.128, 1.9.129, 1.9.134, 1.9.136) have no user-facing note and are skipped by the sheet.
- Exact technical details stay only in this changelog; `WHATS` is not meant to carry them.

## 1.9.140 - 2026-12-12

### App: Wallzz+ status card
- The card no longer has a fixed 212 px height: the active and lifetime cards have no empty space (the lifetime card has no progress bar).
- The ending-soon card now shows a "Renew subscription" button (opens the plans page, like the expired card).

## 1.9.139 - 2026-12-12

### App: bottom navigation
- On mobile the bar has a standard height: items are at least 56 px tall (52 px on very narrow screens) and the bar is about 72 px (it was about 46 px).
- It is wider: screen width minus 10 px per side, up to 520 px (was minus 20 px, up to 410 px). Page bottom padding raised so content is never hidden behind it.

## 1.9.138 - 2026-12-12

### App: header glass
- The glass behind headers (`.ph`, `.cph`, `.srb`) now fades out over a long eased gradient and extends 26 px below the header, so its lower edge is completely soft instead of ending in a visible band.

### App: content preferences
- Category tags are now image cards showing the category's cover wallpaper, with a check badge when selected (3 per row).
- "Save" and "Later" sit side by side in one row (the row stays pinned to the bottom of the screen).
- "Save" is enabled even when nothing is selected; this counts as no preference, so every category is shown.
- The custom-category field is narrower (max 300 px).

## 1.9.137 - 2026-12-12

### App: refresh and admin content
- Pull to refresh now arms after about 60 px of finger travel (it needed about 96 px before, which felt like it did nothing), the indicator changes when the pull is long enough, and it never starts while the splash is showing.
- After a pull the app says what happened: content updated, already up to date, or the server could not be reached (only the saved copy is shown). Before, an unreachable server silently fell back to the saved copy.
- A refresh reads the catalog with a cache-busting request, and the service worker waits up to 12 s for it instead of falling back to the cached `content.js` / `data/*.json` after 3.5 s.
- New admin content is also loaded when the app returns to the foreground (after 2 minutes away) and every 10 minutes while it is open. This quiet refresh only changes the screen when the published content really changed and no sheet, viewer or tour is open.
- The refresh resets the cached home layout like the first load does.

### App: splash and navigation
- The splash shows the app name (Wallzz) under the logo and the version under the progress bar. The update message ("Updating...") now uses the status line above the bar instead of replacing the version.
- On mobile the label of the selected bottom-navigation tab sits beside its icon (row layout); the generic `.nl` list class no longer adds a top margin to navigation labels.

## 1.9.136 - 2026-12-12

### Stability and release checks
- Renumbered `012_rl_peek.sql` to `014_rl_peek.sql`: `012_perf_dashboard.sql` already uses migration version 012, and duplicate versions can prevent Supabase CLI from resolving the migration chain. The SQL remains idempotent; current setup guidance and tests now reference 014.
- Added a test that rejects duplicate migration version prefixes.
- Added the What's New release notes through 1.9.136 and wired the full quality-test suite into CI, including the current-release What's New check.
- Bumped the app and service-worker version to 1.9.136 so clients fetch the corrected release assets.

### Known operational check
- Before applying migrations to a real Supabase project, inspect `supabase migration list` and reconcile its recorded history. This source archive cannot establish which of the former version-012 SQL files, if either, has already been applied remotely.

## 1.9.135 - 2026-12-12

### App: navigation and headers
- The header glass now fades in progressively while scrolling, with a soft lower mask so the header content remains clear.
- On mobile, only the selected bottom-navigation item displays its text label; the other items retain their accessible labels.
- The like button disables text selection and the iOS callout while it is being held.

## 1.9.134 - 2026-12-12

### App: image and navigation styling
- Renamed the no-transition image class to `nti` and the navigation-pill class to `npt`, avoiding a collision with the `nt` day/night layer styling.

## 1.9.133 - 2026-12-12

### App: offline notice
- The offline banner now slides away after four seconds and appears again on the next loss of connection. Users can still dismiss it manually.

## 1.9.132 - 2026-12-12

### App: add a favourite to a collection
- Holding the like button in the wallpaper viewer opens the same collection picker as the add-to-collection action. Movement or an early release cancels the hold, and the ending tap is swallowed to avoid toggling the like twice.

## 1.9.130 - 2026-12-12

### App: scrolling headers
- The header glass effect follows scroll position and is recalculated when pages change, preventing a header from keeping the previous page's scroll state.

## 1.9.129 - 2026-12-12

### Performance dashboard data
- RUM now records operating-system category and device-performance tier.
- Added image and page trend metrics: image load/decode time, measurable cache-hit rate, images loaded before scrolling, and visible card count. Trend metrics are stored without a web-vitals rating.
- The RUM batch limit increased from 10 to 20 rows.

## 1.9.128 - 2026-12-12

### Release fix
- The `?v=` tags in index.html (app.js, errlog.js, analytics.js, rum.js) still pointed to 1.9.118 in earlier builds, so the page loaded a version tag the service worker did not precache. They now match VER and APP_VER.

## 1.9.127 - 2026-12-12

### Service worker: byte-based image cache
- Images are limited by bytes, not by file count. Each stored image has a row (bytes, class, last use) in an index in walls-known.
- Classes: thumbnails (-w360) are kept longest; -w720 previews next; -w1080 previews are dropped first. Inside a class the least recently used goes first (LRU).
- Budget: 20% of the origin quota, between 40 and 300 MB; cut to 30% of free space when free space is under 300 MB (navigator.storage.estimate()).
- Full-size single files (download / wallpaper source) above 4 MB are no longer stored; they are fetched from the network.
- Entries not used for 45 days are removed on activate.

## 1.9.126 - 2026-12-12

### App: adaptive prefetch in the viewer
- The device is put in one of three tiers once, from `navigator.deviceMemory`, `hardwareConcurrency`, `connection.saveData` and `connection.effectiveType` (`PF` in app.js).
- strong: as before (two neighbours each way, all day/night/lock/home variants, decoded ahead).
- medium: only the next wallpaper, main file only.
- weak, Save-Data or 2G/3G: nothing ahead; the current image loads on demand, and at most 4 prefetched images are kept (decode is skipped).

## 1.9.125 - 2026-12-12

### App: navigation bar
- The floating navigation bar is a little wider: 20 px from each screen side instead of 28 px, and at most 410 px wide instead of 380 px.

## 1.9.124 - 2026-12-12

### App: favourites
- The pencil (edit collection) button is no longer shown on the "All" tab; it appears only when a collection is selected.

## 1.9.123 - 2026-12-12

### App: subscription status card
- Every state of the card (active, ending soon, expired, lifetime) now has the same fixed height as the expired card (212 px). Content is laid out in a column inside it: header on top, the plan row + progress bar + days-left line centred, and on the expired card the text then the renew button at the bottom (text is limited to 3 lines).

## 1.9.122 - 2026-12-12

### App: subscription card
- "Subscription start" and "Next renewal" (or "Subscription end") moved off the card face into the sheet the card's button opens (account management). The card keeps the plan row, the progress bar and the days-left line.
- The sheet's one-line summary no longer repeats the end date, since the rows now show it.

## 1.9.121 - 2026-12-12

### App: headers
- Page headers (`.ph`, `.cph`, `.srb`) have no background, blur or edge line while the page is at the top.
- Once the page is scrolled (more than 6 px) the glass fades in under them (0.25 s). `html.hs` is set by a small passive scroll listener at the end of app.js.

## 1.9.120 - 2026-12-12

### App: blur-up only for a real first download
- An image is blurred while it arrives (blur-up) only when it really has to be downloaded.
- Every image address that has loaded once is remembered (`SEEN`, kept in localStorage across launches, newest 2000). Such an image, one already in memory, one that arrives within ~90 ms (cache) and viewer preloads (`warm`) are shown at once and sharp (class `nt` = no transition), never blurred again.
- Broken images are shown at once too.

## 1.9.119 - 2026-12-12

### App: splash
- All splash texts removed (app name, version, status line); only the logo and the progress bar remain.
- The progress bar fill now uses the Walls+ soft gradient (`--wpg`) with the same slow shimmer (`pgr`) as the Walls+ rings and pills.
- `SP.set` in app.js is unchanged; it simply skips the status label when the element is absent.

## 1.9.118 - 2026-12-12

### App: image loading policy
- One place decides how every card image loads (`IMGP` in app.js):
  1. Main image (the first image drawn on a page): `loading="eager"` + `fetchpriority="high"`.
  2. Other images of the first screen: `loading="lazy"` + `decoding="async"`. The first screen is 2 columns x 4 rows on a phone, 4 x 4 on tablets and 5 x 4 on wide screens.
  3. Images below the first screen (card grids): no request yet. They carry `data-src` / `data-srcset` (`data-poster` for video cards).
  4. Next scroll: an observer fills them in when they come within one screen. Visible ones load at once; the others load at most 6 at a time, nearest first (limited preload).
  5. Everything further away is not requested at all.
- Horizontal strips and small thumbnails (category cards, collection rows, recent activity, favourites) are `loading="lazy"` + `decoding="async"` and keep their `src`; the browser's lazy loading handles them. Several of them had no `loading` attribute and were fetched at once.
- The viewer is unchanged (it keeps `warm()`, which preloads at most the 4 nearest neighbours).
- Placeholders, the blur-in and the splash progress ignore an image that has no `src` yet, so a deferred image keeps its shimmer until it really loads.
- New test `quality/tests/image-policy.test.js`; `image-variants.test.js` follows the new template.

## 1.9.117 - 2026-12-12

### App: "what's new" after an update
- `APP_VER` in index.html was stuck at 1.9.113, so the sheet never matched a release. It now follows `VER`.
- The sheet opens after the splash is gone and lists every release since the last one the user saw.
- Release notes for 1.9.114 to 1.9.117 added; test `quality/tests/whatsnew.test.js`.
- README.txt rewritten for the current setup; the old text is in `docs/README-history-v1.txt`.

## 1.9.116 - 2026-12-12

### App: notifications
- The page has two tabs, All and Unread, with counts. The type chips were removed.
- Mark-all-read is an icon button without text.

## 1.9.115 - 2026-12-12

### App: splash and image fade-in
- The splash shows a progress bar and a status line fed by the real steps: update check, catalog, images of the first screen. Minimum 1.6 s, at most 6.5 s.
- Images start blurred and sharpen when decoded (the old fade ran while the image was still hidden). Cached images appear at once.

## 1.9.114 - 2026-12-12

### App: share links
- Wallpaper links are `https://wallzz.ir/w/<id>/`; collection links are `/collection/<slug>/` (a collection without a slug keeps the old hash link).
- Admin "Copy link" copies the same address.

## 1.9.113 - 2026-12-12

### Admin 2.23.0 - image quality check (admin only)
- Each wallpaper's editor shows a quality box: the source file's resolution, tier (4K / QHD / FHD / HD / Low), size, a score from 0 to 100, and the overall (lowest) score.
- Score: resolution 70 (4K) / 60 (QHD) / 52 (FHD) / 35 (HD) / up to 15 below HD; file weight 20 (penalises very strong compression, below 0.05 MB per megapixel, and very large files, above 15 MB per megapixel); phone shape 10 (portrait near 9:19.5 scores most; landscape gets 0 with a note). Videos are scored on resolution and shape.
- The source size is recorded when a file is added (bulk, review form, single file, or replaced in the editor). Wallpapers added before this version are scored from the stored copy and marked "Not recorded".
- The admin stores the app copy at most 1080×1920 (`fit()`), so a 4K source is shown in the app at FHD. The box shows both the source and the app copy.
- A title containing "4K" is flagged when the source is not 4K.
- The score is shown in the editor only. It is not published to the app or the cloud.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.112 - 2026-12-12

### Admin 2.22.0 - names of added images
- Bulk upload: "Short automatic names" is ticked by default (the checkbox was off, so the short name was only the fallback). Untick it to use the file names as display names.
- Review form (several dropped files): the display name is empty by default and gets the short automatic name unless you type one.
- The original file name is stored for every wallpaper added from bulk upload, the review form or a single dropped file. Bulk uploads of a lock + home or day + night pair store both names.
- The editor shows "Original file name" (editable). "Use as display name" copies it into the display name, without the extension.
- The original name is kept in the admin only; it is not published to the app or the cloud.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.111 - 2026-12-12

### App: ads inside card grids
- A full-width ad inside a card grid (home, categories, popular, search, creator and downloads lists) no longer splits a row. It is placed after a complete row of cards, and the cards continue below it.
- `planAds()` decides the position; `arrangeGrids()` applies it after each render and on resize (a MutationObserver and a resize listener). A banner near the end of a list moves back to the last full row.
- Inside a grid the banner has no extra vertical margin; the grid's row gap spaces it.
- Tests: `tests/grid-ads.test.mjs` (added to `npm test`).

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.110 - 2026-12-12

### App: image loading
- Images that are already in memory or in the browser / service-worker cache appear at once, without a blank frame or fade.
- Images that arrive from the network fade in smoothly when they load (0.45 s). Broken images are shown as well, so nothing stays hidden.
- Reduced-motion settings disable the fade. Implemented with an `.ld` class set by a load listener and a MutationObserver in `app.js`, and CSS in `index.html`.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.109 - 2026-12-12

### App
- Plain (image) wallpapers no longer show the live phone-screen mock-up (the 8-square icon grid and bottom bar) on their cards or in the viewer. Only dual, 24-hour, video and battery wallpapers keep their live previews.

### Admin 2.21.0
- Type can be chosen when adding and when editing: the single-wallpaper form already had it; now the multi-file review form (drop several files on the list) has a Type per file (an image can be Image, 24-hour, Dual or Battery; a video stays Video), and the Bulk upload dialog has a Type selector (Auto-detect keeps the name-based pairing).
- A 24-hour or dual wallpaper added from a single file gets its first image; the second one is added in the editor, and the wallpaper shows the usual missing-file mark until then.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.108 - 2026-12-12

### App: what's new
- After an update, the first start of the new version shows a "What's new" sheet with the changes listed in `WHATS` in `app.js`. It appears once per version. A first install only records the version and shows nothing.
- The sheet waits while a tour, a sheet or a detail page is open, so it is shown on the next quiet moment.
- English strings for the sheet are in the `RAW` dictionary of `index.html`.
- To announce a future release, add an entry for its version to `WHATS` (one line per change, user-facing wording).

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.107 - 2026-12-12

### Admin 2.20.0 - wallpaper list
- Mouse selection: drag a rectangle over empty space in the wallpaper grid to select every card it touches (Ctrl/Shift adds to the selection). Dragging over the grid in Select mode works anywhere. The selection bar then appears as before.
- Reorder by drag and drop: drag a card onto the left or right half of another card. The new order is kept in the admin (and in the exported `content.js` order). Reordering is off while Select mode is on.
- Drop files on the list to add them. One file opens the full new-wallpaper form with the file already attached (video gets its poster from the first frame). Several files open a review form with a title, category and author per file; nothing is added until you confirm.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.106 - 2026-12-12

### Me page (app)
- The "Vibration" (لرزش) setting is removed from Me > App. Haptic pulses are always on where the browser supports the Vibration API.
- "Live preview" (پیش‌نمایش زنده) is shown only when the catalog has wallpapers other than regular ones (video, 24-hour, dual or battery).

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are byte-identical to 1.9.104, so content updated in the admin keeps working with the existing images.

## 1.9.105 - 2026-12-12

### Home and cards (app)
- Wallpaper cards: the object icons (image / video / 24-hour / battery badges) and the "wallpaper / lock screen" text labels are shown only on dual (lock + home) cards. Other cards show just the thumbnail (and the play mark on videos, and the rank on Popular).
- Wallpapers tab: the "Popular collections" heading and its row are hidden when there are no collections.

### Categories (admin 2.19.0 + app)
- Every category has an English name next to its Persian one. Both are edited in the admin, exported in `content.js` (`nameEn`) and read by the app: in English mode the app shows the English name.
- Cloud: `categories.name_en` (migration `supabase/migrations/013_category_name_en.sql`, also in `schema.sql`); `catalog_json()` returns `nameEn`. Run the migration once before publishing English names; publishing without it stops with a message and changes nothing else.
- Deleting a category asks first, with a checkbox "Also delete the wallpapers of this category and their images":
  - not ticked: the category is removed; its wallpapers stay in their other categories, and a wallpaper with no category left goes to Unassigned;
  - ticked: those wallpapers and their files are deleted completely.
- The old "Move or delete its wallpapers first" block is gone.

## 1.9.104 - 2026-12-12

### SEO (checklist SEO, step 1)
- `tools/build-pages.py` reads the admin export directly: `--from-content` (default `content.js`). The app's own mapping (`adminToCatalog`) is ported as `admin_to_catalog()`, so a static build no longer needs Supabase or the placeholder `data/catalog.json`.
- Safety: a build with no wallpapers stops with exit code 1 before anything is deleted (`--allow-empty` overrides). The deploy workflow therefore fails instead of publishing an empty sitemap.
- Sitemap: above `--sitemap-max` URLs (default 45,000, below the 50,000 protocol limit) `sitemap.xml` becomes a sitemap index with `sitemap-N.xml` parts. Stale parts are removed on the next build. Image entries are unchanged.
- `--patch-index`: the `<noscript>` fallback of the deployed `index.html` lists only the category and collection pages that were actually built, with links. Crawlers and readers without JavaScript can reach every listing page from the home page. The deploy workflow passes this flag.
- Domain: `https://wallzz.ir` is used everywhere (canonical, sitemap, robots, JSON-LD, builder default). No other domain remains in shipped files; a test checks the sitemap.
- Tests: `quality/tests/seo-pages.test.js` (5 checks) runs the real builder against `quality/tests/fixtures/content-sample.js`.
- Search Console and Bing: account steps only; see `docs/SEO-WEBMASTER.md`.
- Version bumped in `index.html` and `sw.js`. No app behaviour change.

## 1.9.103 - 2026-12-12

### Architecture (checklist 8.10, code splitting and dynamic imports)
- New `chunks/me.js` (ES module, about 10 KB, about 4 KB gzipped). It holds the Me settings page, the FAQ, the auto-change sheet and the device name. It loads with `import()` the first time one of those is opened, and the URL carries the release number (`chunks/me.js?v=1.9.103`).
- `app.js` no longer defines those functions. Its callers use `WZME.*`. `render()` (`meGate()`) and `sheet()` show the skeleton while the chunk loads, then draw again. A failed load shows a retry screen (`retry` action). The chunk is precached in `sw.js` and served cache first, so it works offline after the first visit.
- Measured: `app.js` drops from 242.6 KB to 234.2 KB (about 3.4%). The rendered Me page, FAQ and auto sheet are byte-identical to 1.9.102 except for the version number.
- Not split yet: the wallpaper viewer (gesture state, kept in `app.js` on purpose), Wallzz+ celebration and purchase flow, notifications. The admin is a separate page already (`admin.html`).
- `.github/workflows/pages.yml`: `dist/chunks/*.js` are checked as ES modules (copied to `.mjs` for `node --check`), the other files as before.
- Tests: `quality/tests/code-split.test.js` (7 checks). Existing suites unchanged and passing (182 root tests, all quality tests).
- Version bumped in `index.html` (APP_VER, `?v=` tags) and `sw.js` (VER, precache, cache-first rule). No database change, no migration.

## 1.9.102 - 2026-12-12

### Security
- Content-Security-Policy as a real HTTP header (checklist Security, step 9). New Cloudflare Worker `security/cloudflare-worker.mjs` (setup in `security/README-fa.md`): for every HTML page it copies the policy that `tools/csp-build.mjs` already wrote into the page (so the script hashes cannot drift) and sends it as a header with `frame-ancestors 'none'` and `report-uri` / `report-to` added, plus `X-Frame-Options: DENY`. Every answer also gets HSTS (1 year, no includeSubDomains/preload), `nosniff`, Referrer-Policy and Permissions-Policy. `sw.js`, JSON and images get no CSP.
- Violation reports go to `POST /__csp-report` on the same Worker and are stored in `client_errors` (admin panel > Errors): no query strings, no ids, extension noise dropped, one report per violation per minute per isolate.
- Edge Functions now use `rate_counters`. `send-push`: 10 failed secrets/tokens per address in 10 minutes, then 429 before the secret is compared; correct calls are never counted. `api`: 60 writes and 600 reads per address in 10 minutes (counted in the function, because the database only sees the function's own address). Both fail open if the counters are unreachable. Shared code: `api/edge/rate-limit.mjs`.
- Migration originally introduced as `supabase/migrations/012_rl_peek.sql` (now `014_rl_peek.sql`; renumbered later because version 012 was already used): `rl_peek()` and an explicit service-role grant on `rl_hit()`.
- `tools/check-security-headers.py` also checks `frame-ancestors` and a report endpoint when a CSP header exists.
- Tests: `tests/edge-headers.test.mjs`, `tests/rate-limit.test.mjs` (16 cases). The app itself is unchanged; the version only moves so caches refresh.

## 1.9.101 - 2026-12-12

### Performance
- Wallpaper images come in three WebP sizes (360, 720 and 1080 px wide). Grid cards use `srcset` with 360/720 (`sizes` about half the screen), the full-screen viewer uses 720/1080 (`sizes` 92vw), so a phone downloads the size it shows instead of one file for everything. The full image (JPEG, up to 1080 x 1920) is kept for saving, sharing and setting the wallpaper.
- Admin 2.18.0: publishing writes `<id>/thumb-<stamp>-w360.webp`, `-w720.webp` and `-w1080.webp`. The `-w360.webp` address is stored as the thumbnail and is the marker the app looks for; the two bigger names are derived from it. File names carry the publish stamp, so a file never changes under the same address (the upload already sends `max-age=31536000`). A browser that cannot write WebP (Safari) still gets the old 360 px JPEG thumbnail.
- Old wallpapers: the first publish after this update counts every wallpaper that still has a `.jpg` thumbnail as changed and converts it (old files are deleted from storage). Wallpapers with an old thumbnail keep working in the app until then.
- Static export (`content.js` + `media/`) gets the same three sizes (`media/<id>/thumb-w360.webp` ...) and `build-catalog.py` writes `thumbs/<name>-w360|w720|w1080.webp`.
- Service worker: image cache limit 250 -> 400 files (three sizes per wallpaper).

### Fixed
- The full-screen viewer showed the 360 px thumbnail stretched to the screen when the catalog came from the cloud. It now uses the 720/1080 sizes (or the full image when there is no thumbnail).
- Saving and sharing built their picture from the thumbnail (`art(w)`), so a downloaded wallpaper could be a stretched 360 px image. `wallFile()` and `prepShare()` now read the full image, with CORS so the canvas can be exported.

### Not changed
- No SQL to run: the storage bucket already allows `image/webp` and the thumbnail keeps the `thumb` media role.
- AVIF is not produced: browsers cannot write AVIF from a canvas, so it needs a server-side step (see docs/STEP8-performance.md, 8.9).
- 24-hour and dual wallpapers still show their full images in the grid (only the primary image gets sizes).
- Tests: `quality/tests/image-variants.test.js` (13 cases, runs the real helper code from app.js).

## 1.9.100 - 2026-12-12

### Performance
- The Yektanet ad network script no longer starts with the first ad slot. It starts after the first interaction (tap, key, scroll; begun when the browser is idle so the tap is not slowed) or, for a visitor who only looks, 3.5 s after the page's load event. Slots stay collapsed until their creative loads (v1.9.16), so nothing shifts. Only the start is delayed; slot, size and refresh rules are unchanged.
- `again()` no longer starts a second run while the gate is closed; the one pending run scans every slot then on the page.

### Monitoring
- RUM rows now carry the app version and `ads` on/off, and a new metric `ADS` (ms until the ad script finished). Migration `supabase/migrations/011_rum_ads.sql` (run it before publishing this version; older clients keep working), admin function `rum_ads_impact(days)` and query D2 in `supabase/checks/monitoring-queries.sql` compare releases.
- Tests: `quality/tests/ads-defer.test.js` (runs the real gate code), two new cases in `analytics-rum.test.js`.

## 1.9.99 - 2026-12-12

### UX
- Image placeholders: every wallpaper image (grid cards, rails, collection tiles, viewer) shows the same shimmer as the first-paint skeleton until it has loaded, then fades in. The animation stops as soon as the image loads or fails, and follows prefers-reduced-motion.
- The first-paint skeleton (v1.9.95) is unchanged.

## 1.9.98 - 2026-12-11

### Security
- Wallpaper titles in `aria-label` attributes and text, and image URLs built by `art()`, are escaped before they reach the HTML (app.js).
- Regression tests: `tests/xss-guard.test.mjs`.

## 1.9.97 - 2026-12-11

### Security
- Content-Security-Policy on every page, written at build time (`tools/csp-build.mjs`): hashes for inline scripts, no `unsafe-inline` or `unsafe-eval` in script-src. The build fails on inline `on*=` handlers.
- Ad code is no longer run as inline script; only the Yektanet script address is loaded.
- `content.js` is read with JSON.parse instead of `new Function` (app and service worker).
- Admin: inline `onclick` replaced by a delegated listener.

### Performance
- JavaScript is minified in the Pages build (`tools/minify-dist.mjs`); names are not changed.

## 1.9.95 - 2026-12-11

### UX
- Skeleton loading on first paint: the empty view now shows the same skeleton as the retry state until the first render (aria-busy is cleared by render).

## 1.9.94 - 2026-12-11

### Other
- Baseline for the release process. Earlier history is in README.txt.
