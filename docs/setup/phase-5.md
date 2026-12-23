# Phase 5 — Owner Setup Checklist

Legend: ✅ done · ⏳ owner action · 🤖 Claude

Plan and status: [Phase 5 plan](../plan/phase-5.md).

## 5.1 Player characters
**Nothing to set up.** There are no new secrets, env vars, roles or Firebase services.

- 🤖 Merging deploys everything automatically:
  - the web app (the profile's Character section, `character` and `peerCharacter` in `GHA_START`);
  - the Firestore rules (`characterId` on the profile);
  - the Realtime Database rules (`hostCharacter` and `guestCharacter` in rooms). This uses the
    deploy role from [Phase 4 setup §2](phase-4.md#2-realtime-database-rules); if that step is
    still open, the rules run fails until the role is granted (then re-run it from Actions).
- Optional check after the deploy: open **Profile and settings** on ayvago.com, pick a character
  and reload. The choice stays marked. Games show it once the studio has added support for them,
  starting with Jetpack Rush.

## 5.1b Five characters
**Nothing to set up.** There is no data migration: profiles and rooms that still hold an alien
character read as "not chosen", and the player can pick again.

- 🤖 Merging deploys the web app and both rules files (Firestore and Realtime Database) through the
  same GitHub Actions runs as 5.1.
- Optional check after the deploy: **Profile and settings** shows five characters. A player who
  had picked an alien sees Adventurer marked.

## 5.2 Achievements, XP and levels
**Nothing to set up.** There are no new secrets, env vars, Firebase services or Firestore indexes.

- 🤖 Merging deploys everything automatically:
  - the web app (level chip, the profile's Progress section, the notes after a run);
  - the Cloud Functions (`finishSession`, `mergeGuestAccount`, `deleteMyData`, `cleanupGuests`);
  - the Firestore rules (`users/{uid}/progress/summary`, read-only for its owner and admins).
- Progress starts at zero for everyone: runs played before the deploy are not counted.
- Optional check after the deploy:
  1. Play any game for at least 20 seconds and finish it. "+… XP" and the unlocked
     achievements appear one after another at the top of the game.
  2. The level chip next to your avatar in the top bar shows your level.
  3. **Profile and settings** has a **Progress** section with your level, XP bar and badges.

## 5.6 Equal card heights
**Nothing to set up.** CSS only; merging deploys the web app.

- Optional check after the deploy: switch to the minimal or cartoon theme (theme button in the top
  bar) and look at the home shelves and a category page. Every card in a row has the same height.

## 5.7 Turkish İ in the pixel font
**Nothing to set up.** The font ships with the web app; its license (SIL OFL 1.1) is in
`apps/web/fonts/ayvago-pixel-tr/OFL.txt` and in [docs/assets/LICENSES.md](../assets/LICENSES.md).

- Optional check after the deploy: open ayvago.com in Turkish with the arcade theme. The heading
  "AYVAGO'DA YENİ" shows a full-height İ with a dot, not a short "i".

## 5.8 Landscape games go fullscreen in landscape
**Nothing to set up.** Merging deploys the web app.

- Optional check after the deploy, on an Android phone in Chrome (or the installed app), held
  upright:
  - open a landscape game (Tito's Tank, Archery, Head Soccer), press Play, then the fullscreen
    button: the screen turns to landscape at once;
  - leave fullscreen: the phone follows its own orientation again;
  - a portrait game (Sudoku) stays upright in fullscreen.

## 5.9 One-line game toolbar on phones
**Nothing to set up.** CSS and markup only; merging deploys the web app.

- Optional check after the deploy: open a game you have a best score in on a phone. The trophy, the
  score and all the buttons sit on one line under the game.

## 5.10 The game stage fits on screen
**Nothing to set up.** CSS only; merging deploys the web app.

- Optional check after the deploy: hold a phone sideways and open Tito's Tank without fullscreen.
  The whole game shows, including the FIRE button at the bottom right.

## 5.11 Three themes, Minimal by default
**Nothing to set up.** Merging deploys the web app, and the Firestore rules deploy from GitHub
Actions as usual.

- Optional check after the deploy: open ayvago.com in a private window. It shows the Minimal
  theme, light or dark like your system. A browser that had Retro selected now shows Arcade.

## 5.12 Game tables for up to four, with bots
**Nothing to set up.**
- Merging deploys the web app.
- The Realtime Database rules (`tables`, `tableMoves`) and the updated `cleanupRooms` function
  deploy from GitHub Actions as usual.
- Tables use no TURN credentials.

- Optional check once Turkish Okey is in the catalog (after its "Sync arcade catalog" PR):
  1. Open Okey and choose "Play at a table".
  2. Copy the link to a second browser; the friend takes seat 2.
  3. Add two bots and start the game; both screens show the same table.

## 5.13 Fresh start: progress reset and server-synced bests
Decision record: [ADR 0017](../adr/0017-server-best-and-fresh-start.md). There are no new secrets,
env vars, Firebase services, rules or indexes.

- 🤖 Merging deploys the web app (server best in `GHA_START`, protocol 2.4, and in the toolbar)
  and the Cloud Functions (`finishSession` returns `previous`) through GitHub Actions as usual.
- ⏳ **1. Give the deploy account Firestore data access.** Its roles only cover deploys, so the
  reset would stop with `PERMISSION_DENIED`. Google Cloud console → **Activate Cloud Shell**,
  then:
  ```bash
  gcloud projects add-iam-policy-binding ayvago-prod \
    --member=serviceAccount:github-rules-deployer@ayvago-prod.iam.gserviceaccount.com \
    --role=roles/datastore.user --condition=None --quiet > /dev/null
  ```
- ⏳ **2. Merge this PR** (slice 5.13).
- ⏳ **3. Merge the studio PR that adopts protocol 2.4** in `selchook/retrophile-games` (the games use
  `config.best` instead of their own `localStorage` best), and wait for its Vercel deploy.
- ⏳ **4. Review pending score flags** in `/admin` → **Flagged scores** and decide them. Flags
  are not reset; approving one after the reset would put a pre-reset score on the new boards.
- ⏳ **5. Run "Reset progress"**: GitHub → **Actions → Reset progress → Run workflow**.
  1. First a dry run: `confirm` = `RESET ALL PROGRESS`, **dry_run** ticked (the default). It
     deletes nothing; the run's summary lists how many documents each category holds. Read the
     counts.
  2. Then the reset: `confirm` = `RESET ALL PROGRESS`, **dry_run** unticked. It backs up first,
     then deletes leaderboards, play stats, XP, levels and achievements, the account copies of
     best scores and score sessions. Profiles, favorites, votes, game counters, rankings,
     usernames, roles and bans stay.
  - The job refuses to start unless `confirm` is exactly that phrase, for dry runs too.
- ⏳ **6. The backup** is the artifact `progress-backup-<run id>-reset` on the run's page, kept for
  **90 days**. It is one JSON file (Timestamps as ISO strings) and holds player names and scores,
  so download it only when needed. There is no restore script; ask Claude to write one if a
  restore is ever needed.
- Optional check after the reset: open a game you had a best score in. The toolbar shows no best,
  the leaderboard is empty, and the header shows level 1. Finish a run, then a better one: only
  the second shows "Personal best!".

## Games origin moved to ayvago-games-nine.vercel.app
The studio now deploys from a new Vercel project under the ayvagogames account
(`https://ayvago-games-nine.vercel.app`, [ADR 0007](../adr/0007-ayvago-arcade.md)).
- 🤖 The studio regenerated its manifests and catalog with the new origin; the "Sync arcade
  catalog" PR brings `ARCADE_ORIGIN` here. The catalog test reads `ARCADE_ORIGIN`, so it follows.
- ⏳ After the sync PR is merged, open one game on ayvago.com and check that it loads.
- ⏳ Once the new projects work, disconnect or delete the old Vercel projects (`ayvago-games`,
  `ayvago-web` under the previous account) so each push deploys only once.

## 5.14 One sound switch
**Nothing to set up.** Merge this PR, then the studio PR that adopts adapter 2.5.0.

## 5.15 Difficulty: easy runs are practice
**Nothing to set up** beyond merging this PR: merging deploys the web app and the Cloud
Functions (`finishSession` accepts `practice`) through GitHub Actions as usual. No rules,
indexes or secrets change.
- ⏳ Then merge the studio PR in `selchook/retrophile-games` that adopts adapter 2.6.0 and adds the
  Easy / Normal choice to the games' menus. Until it is merged, every run is Normal and ranked,
  as before.

## 5.16 Players and plays report
**Nothing to set up** beyond merging this PR: merging deploys the web app, and the "Deploy Cloud
Functions" workflow publishes the new `getPlayReport` function (the change touches
`firebase/functions/**` and `packages/shared/src/**`). No rules, indexes, secrets or roles change.

To open the report:
1. Sign in on ayvago.com with an account that has the `admin` role (granted with
   `firebase/functions/scripts/set-admin.mjs`, see the Phase 2 setup checklist).
2. Go to `/admin` (for example `https://ayvago.com/tr/admin`) and open the **Players and plays**
   tab ("Oyuncular ve oynanma").
3. Press **Run report**. It reads the live data each time (a few seconds); **Download CSV** saves
   the per-game and per-player tables.

Per-player numbers start on 2026-11-07, the day of the progress reset; the per-game all-time
columns count every run since launch.

## 5.17 Spotlight carousel: trending today
**Nothing to set up** beyond merging this PR: merging deploys the web app, and the "Deploy Cloud
Functions" workflow publishes the updated `recomputeRankings` (the change touches
`firebase/functions/**` and `packages/shared/src/**`). No rules, indexes, secrets or roles change.

- The ranking job runs every hour. Until its first run after the deploy the spotlight shows this
  week's popular games and the featured games; after it, the games played most in the last
  24 hours. The home page refreshes its copy of the rankings within the hour after that.
- Optional check after the deploy: open ayvago.com. The Spotlight is a carousel of three games
  with a "#1 Trending today" badge on the first; it moves to the next game every 5 seconds,
  stops while the mouse is over it, and on a phone it can be swiped.

## 5.18 A lobby for table games (Okey first)
Merging deploys the web app (lobby page, invite notifications, the profile's "Table invites"
switch). Two GitHub Actions runs publish the rest:
- **"Deploy Firestore and Realtime Database rules":** the new Realtime Database paths (`lobby`,
  `presence/lobbies`, `invites`, `inviteQuota`, `tables/*/visibility`) and the profile's
  `invitesOff` field. The change touches `firebase/database.rules.json` and
  `firebase/firestore.rules`.
- **"Deploy Cloud Functions":** the new **`syncLobbyTable`** trigger and the updated
  `cleanupRooms`. The change touches `firebase/functions/**` and `packages/shared/src/**`.

No secrets, env vars or indexes are needed.

- ⏳ **Once, before or right after merging: let event-triggered functions run.**
  `syncLobbyTable` is the project's first function triggered by a database event (Eventarc).
  Such functions need three roles that the scheduled and callable functions never needed. The
  Firebase CLI tries to grant them during the deploy, but the deploy account is not allowed to
  change IAM, so the "Deploy Cloud Functions" run fails with "We failed to modify the IAM
  policy" until they exist. Grant them as the project owner in Google Cloud console → **Activate
  Cloud Shell** (idempotent, safe to run twice):
  ```bash
  PROJECT=ayvago-prod
  NUMBER=566724065070
  gcloud projects add-iam-policy-binding $PROJECT \
    --member=serviceAccount:service-$NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com \
    --role=roles/iam.serviceAccountTokenCreator --condition=None --quiet > /dev/null
  for role in run.invoker eventarc.eventReceiver; do
    gcloud projects add-iam-policy-binding $PROJECT \
      --member=serviceAccount:$NUMBER-compute@developer.gserviceaccount.com \
      --role=roles/$role --condition=None --quiet > /dev/null
  done
  ```
  Then re-run **Actions → Deploy Cloud Functions → Run workflow** if the run after the merge
  failed. If the log still names a missing permission, send the error line (not the key) to
  Claude.
- **Until `syncLobbyTable` runs**, the lobby's table list stays empty. Presence, invites,
  notifications and sitting down through a link work anyway.
- Optional check after the deploy:
  1. Open `https://ayvago.com/tr/games/okey` and choose **Lobiye git**.
  2. Open the same page in a second browser (or a private window).
  3. Each sees the other under **Şu an çevrimiçi**.
  4. Press **Davet et** in one browser. It opens a table, and the other browser gets the invite
     toast with a soft sound.
  5. **Katıl** seats the second player at the table.
  6. A third browser sees the table under **Masalar** and can sit down with **Otur**.

## 5.19 Quick play, table settings and host hand-over
Nothing to set up on the platform. Merging deploys the web app, and the usual workflows publish the rest:
- **"Deploy Firestore and Realtime Database rules":** `tables/*/settings`, `startAt`, the
  hand-over rule on `hostUid`, and the new `quickPlay/{gameId}` pointer.
- **"Deploy Cloud Functions":** `syncLobbyTable` now lists the settings, and `cleanupRooms` also
  removes old quick-play pointers.

No new function, secret, env var or index is needed. (The one-time IAM step of 5.18 must be done
for `syncLobbyTable` to run.)
- ⏳ Then merge the studio PR in `selchook/retrophile-games` that copies adapter 2.7.0. The studio's
  adapter check fails until its copy matches. The same PR (or a later one) makes Okey use the
  settings, take over the bots after `GHA_HOST_CHANGE` and play a leaver's seat as a bot. Until
  then Okey keeps its own 5 hands and no turn timer, and a hand-over during a game leaves the bots
  unplayed (multiplayer spec §7c).

Optional check after the deploy:
1. Open `https://ayvago.com/tr/games/okey` in two browsers and press **Hızlı oyna** in both at about
   the same time. Both land at the same table, which counts down from 20 and starts with two bots.
2. Open a table from the lobby with **Masa aç**, pick 11 el / Rahat · 60 sn. The other browser sees
   "11 el · Hamle başına 60 sn" on the table in the lobby.
3. With two players at a table, close the host's browser. After about 15 seconds the other one
   sees "Masa sahibi ayrıldı, artık masanın sahibi sensin".

## 5.20 Leave table
**Nothing to set up.** Merging deploys the web app, and the usual **"Deploy Firestore and Realtime
Database rules"** workflow publishes the one rule change (the `tables/*/hostLeft` marker). No
function, secret, env var or index is new, and the studio needs no change.

Optional check after the deploy:
1. Open a table on `https://ayvago.com/tr/games/okey` in two browsers. In the second, press
   **Masadan ayrıl** → **Ayrıl**: it lands in the lobby, and the first browser shows the seat as
   empty.
2. Sit down again, then press **Masadan ayrıl** in the host's browser. The other browser shows
   "Masa sahibi ayrıldı, artık masanın sahibi sensin" within a second (no 15-second wait).
3. Press **Masadan ayrıl** at a table where you sit alone: the table disappears from the lobby.

## 5.21 Site-wide online status and recent players
Nothing to set up by hand. Merging deploys the web app, and the usual workflows publish the rest:
- **"Deploy Firestore and Realtime Database rules":**
  - the new `presence/site/{uid}` path and the wider invite rule (`firebase/database.rules.json`);
  - `users/{uid}/recentPlayers` (owner read) and the profile's `hideOnline` field
    (`firebase/firestore.rules`);
  - a single-field index exemption for `recentPlayers.uid` at collection-group scope
    (`firebase/firestore.indexes.json`). Firestore builds it in the background, within minutes.
    Until then, deleting an account cannot clear the player from other players' lists.
- **"Deploy Cloud Functions":**
  - the new **`recordRoomPlayers`** trigger;
  - the updated `syncLobbyTable`, `deleteMyData`, `cleanupGuests` and `mergeGuestAccount`.

  `recordRoomPlayers` is the second event-triggered (Eventarc) function. The one-time IAM
  bindings of 5.18 cover it, so no new grant is needed. If the run still fails with "We failed to
  modify the IAM policy", re-run the 5.18 Cloud Shell commands above (they are idempotent), then
  re-run the workflow.

No secrets or env vars are needed.

- ⏳ **Optional check after the deploy:**
  1. In two browsers (or one private window), play an Okey table together: one opens a table from
     the lobby, the other sits down, the host presses **Botlarla hemen başlat**.
  2. Each sees the other under **Son oynadıkların** in the lobby and on the profile page.
  3. The second browser opens only the home page and taps anywhere. In the first browser's
     profile it shows as **Çevrimiçi** with **Davet et**.
  4. **Davet et** opens a table, and the second browser gets the invite toast on the home page.
  5. In the second browser, turn off **Profil → Çevrimiçi durumu → Çevrimiçi görün**. After a
     reload the first browser shows it as **Çevrimdışı**, without the invite button.

## 5.22 Play report counts starts, online matches and abandoned runs
Nothing to set up by hand. Merging deploys the web app, and the usual workflows publish the rest:
- **"Deploy Cloud Functions":**
  - the new callable **`abandonSession`** (the game page reports runs the player left; on tab
    close it is sent as a `keepalive` request to the same URL the SDK uses, so no CORS, CSP or
    hosting change is needed);
  - the updated `startSession`, `cleanupSessions`, `syncLobbyTable`, `recordRoomPlayers`,
    `mergeGuestAccount` and `getPlayReport`. The two triggers keep their event types, so no new
    IAM grant is needed.
- **"Deploy Firestore and Realtime Database rules":** one new composite index,
  `sessions (status ASC, startedAt ASC)` in `firebase/firestore.indexes.json`, for the nightly
  expiry of unfinished sessions. Firestore builds it in the background within minutes; until
  then that step of `cleanupSessions` logs an error and the old-session cleanup still runs.
  No rule changes.

No secrets, env vars or studio changes.

- ⏳ **Before merging:** set `EXTENDED_STATS_SINCE` in `packages/shared/src/play-report.ts` to the
  day the slice is deployed (UTC). The report uses it to say from when starts per player, online
  matches and the time of left runs are counted.
- ⏳ **Optional check after the deploy:**
  1. Play a few seconds of a game on ayvago.com, then close the tab without finishing.
  2. Play an Okey table (with bots is enough).
  3. In **Yönetim paneli → Oyuncular ve oynanma**, run the report: your row shows the starts, an
     online match and some play time. The Progress report workflow lists the left run as
     `abandoned`.

## 5.23 Site footer
**Nothing to set up.** Merging deploys the web app. There are no new secrets, env vars, functions,
rules or studio changes. The footer's Contact link uses the same privacy address as the privacy
page (`NEXT_PUBLIC_PRIVACY_CONTACT`, default `ayvagogames@gmail.com`).

Optional check after the deploy: scroll to the end of any page on ayvago.com. The footer shows
"© 2026 Ayvago Games. Tüm hakları saklıdır." with **Gizlilik · Çerez tercihleri · İletişim** on
the right (stacked under it on a phone), and the side menu no longer lists Gizlilik.

## 5.24 Game card art
Nothing to configure: no secrets, env vars, functions or rules. Merging deploys the web app. Until
the studio's card art arrives, every tile looks as it does today. The one owner step is the merge
order:

- ⏳ **Merge this platform PR before the catalog sync that adds the cards.** The studio's change
  adds `card` and `card2x` to every game in `arcade-catalog.ts`. The manifest schema is strict, so
  a platform without this change rejects those manifests: that "Sync arcade catalog" PR would
  fail CI. Order:
  1. Merge this PR.
  2. Merge the studio PR. Its CI checks the manifests against its vendored copy of
     `packages/shared/src/manifest.ts`, so the studio copies the new file into
     `scripts/vendor/manifest.ts` (verbatim) in the same PR.
  3. Run **Actions → Sync arcade catalog → Run workflow** (or wait for the hourly run), then
     merge the PR it opens.
- ⏳ **Optional check after the sync is deployed:** open ayvago.com in the Minimal or Cartoon
  theme. The tiles show in-game art with a small logo instead of the cover banner. Hovering a tile
  on a computer zooms the image and shows a round play button. In the Arcade theme the tiles look
  as before.

## 5.25 Sortable admin report tables
**Nothing to set up:** no secrets, env vars, functions, rules or roles. Merging deploys the web
app.

Optional check after the deploy: open `/admin` → **Players and plays** ("Oyuncular ve oynanma"),
run the report and click a column heading (for example **Oynanma**). The rows sort by it and an
arrow marks the column; a second click reverses the order. **Download CSV** ("CSV indir") then saves the rows
in the order shown. The choice stays until the browser is closed.

## 5.26 Mobile menu drawer
**Nothing to set up.** Merging deploys the web app. There are no new secrets, env vars, functions,
rules or studio changes.

Optional check after the deploy, on a phone: open ayvago.com. The bottom tab bar is gone; tap ☰
at the left of the top bar. The menu slides in from the left with every category; tap a category,
the backdrop or ✕ to close it. On a tablet (or a computer window about 800 px wide) the left rail
shows icons; the ☰ at its top expands it, and the choice stays after a reload.

## 5.27 Most played, a bigger spotlight and thinkers' quotes
Nothing to set up by hand: no secrets, env vars, rules, indexes or studio changes. Merging deploys
the web app, and the usual **"Deploy Cloud Functions"** workflow publishes the updated
`recomputeRankings` (same schedule, no new function, no IAM change).

- After the deploy, the first hourly run reads each game's older daily counters once to build the
  all-time count (a one-time read of games × days played); later runs add one small read per game
  a day. Until that run, the **Bu hafta** and **Tüm zamanlar** tabs of "En çok oynananlar" show
  their empty message.
- ⏳ **Optional check after the deploy (wait an hour for the ranking run):**
  1. Open ayvago.com → **En çok oynananlar** in the side menu. **Bu hafta** and **Tüm zamanlar**
     list games with rank chips and "… oynanma" counts; **Senin oyunların** lists the games you
     played. The old `/tr/recent` address opens the third tab.
  2. On the home page the Öne çıkanlar carousel has ten slides with in-game art, a thin progress
     bar and thumbnails under it.
  3. On a computer, the slogan next to the logo shows a quote with its author (for example
     "Pratik her şeydir. — Periandros") after every two slogans.

## 5.28 One window in the play report
Nothing to set up by hand: no secrets, env vars, rules, indexes or studio changes. Merging deploys
the web app, and the usual **"Deploy Cloud Functions"** workflow publishes the updated
`getPlayReport` (same callable, no new function, no IAM change). The new-profile count uses the
automatic single-field index on `users.createdAt`, so no index is added.

- Until the functions deploy has run, the report keeps working: the page shows the new layout with
  the old function's numbers (the profile column still counts every profile).
- ⏳ **Optional check after the deploy:** in **Yönetim paneli → Oyuncular ve oynanma**, run the
  report. Above the tables a small line reads "7 Kasım 2026 tarihinden itibaren listelenmiştir.
  * 10 Kasım 2026 tarihinden itibaren sayılır."; there are no "Tüm zamanlar" columns, and the
  downloaded files are named `ayvago-games-from-2026-11-07-….csv` and
  `ayvago-players-from-2026-11-07-….csv`.

## 5.29 Tavla in the lobby: two-seat tables
No secrets, env vars, rules, functions or indexes are new, and nothing needs deploying by hand.
Merging deploys the web app. The order matters only for what players see:

1. ⏳ Merge the platform pull request (branch `tavla-lobby`) first. On its own it changes nothing
   visible: Tavla gets the lobby only with the studio's flag.
2. ⏳ Merge the studio pull request (`selchook/retrophile-games`, branch `backgammon-lobby`). Vercel
   deploys Backgammon v1.4.0.
3. ⏳ Merge the "Sync arcade catalog" pull request that follows (or run **Sync arcade catalog**
   from the Actions tab to open it at once). It brings `multiplayer: 2` and `tables: true` for
   Backgammon; after its deploy Tavla has the lobby.

The reverse order is safe too (an older platform ignores the flag), but then Tavla v1.4.0 runs
without the lobby until the platform is merged.

Optional check after the sync deploys:
1. Open `https://ayvago.com/tr/games/backgammon`: the box says **Masada oyna** with **Hızlı oyna**,
   **Lobiye git** and "Özel masa aç" instead of "Arkadaşınla oyna".
2. In two browsers press **Hızlı oyna** on the Tavla page at about the same time: both land at the
   same table, and the game starts by itself.
3. In the Tavla lobby, open a table and invite the other browser from the table page: the
   invitation arrives as "… seni Tavla oynamaya davet ediyor", and **Katıl** seats them.
4. A room link shared before the change (`/tr/games/backgammon/room/…`) still opens the room
   while it lasts.

## 5.30 Game logos on the player overlay
Nothing to configure: no secrets, env vars, functions or rules. Merging deploys the web app. Until
the studio's logos arrive, the overlay looks as it does today (the title as text). The one owner
step is the merge order, as with the card art (5.24):

- ⏳ **Merge this platform PR before the catalog sync that adds the logos.** The studio's change
  adds `logo: { en, tr }` to every game in `arcade-catalog.ts`. The manifest schema is strict, so
  a platform without this change rejects those manifests: that "Sync arcade catalog" PR would
  fail CI. Order:
  1. Merge this PR.
  2. Merge the studio PR. It copies the new `packages/shared/src/manifest.ts` verbatim into
     `scripts/vendor/manifest.ts`, serves the logos at `/games/<slug>/ayvago/logo-en.png` and
     `logo-tr.png`, and adds `logo` to `arcadeGame()` in the generated `arcade-catalog.ts`.
  3. Run **Actions → Sync arcade catalog → Run workflow** (or wait for the hourly run), then
     merge the PR it opens.
- ⏳ **Optional check after the sync is deployed:** open a portrait game, for example
  `https://ayvago.com/tr/games/bubble-pop`. Before **Oyna** the bottom-left of the player shows
  the game's Turkish logo instead of its name in plain letters; `/en/` shows the English logo.
  Landscape games look as before (their card already carries the logo).

## 5.31 Turkish Ö and Ü in the pixel font
Nothing to configure: merging deploys the web app with the updated font. Optional check: in the
Arcade theme, Turkish headings with Ö or Ü (for example a game named "Göktaşı Fırtınası") show
full-height capitals with the dots above.

## 5.32 Card art per language
Nothing to configure: no secrets, env vars, functions or rules. Merging deploys the web app. Until
the studio's Turkish cards arrive, the tiles look as they do today (the English card in every
language). The one owner step is the merge order, as with the logos (5.30):

- ⏳ **Merge this platform PR before the catalog sync that adds the Turkish cards.** The studio's
  change turns `card` and `card2x` of every game in `arcade-catalog.ts` into `{ en, tr }` maps. A
  platform without this change rejects those manifests: that "Sync arcade catalog" PR would fail
  CI. Order:
  1. Merge this PR.
  2. Merge the studio PR. It copies the new `packages/shared/src/manifest.ts` verbatim into
     `scripts/vendor/manifest.ts`, serves the Turkish cards at
     `/games/<slug>/ayvago/card-tr-640x360.webp` and `card-tr-1280x720.webp`, and writes
     `card: { en, tr }` and `card2x: { en, tr }` in `arcadeGame()`.
  3. Run **Actions → Sync arcade catalog → Run workflow** (or wait for the hourly run), then
     merge the PR it opens.
- ⏳ **Optional check after the sync is deployed:** open `https://ayvago.com/tr` in the Minimal or
  Cartoon theme. The logos in the tile pictures and the spotlight are Turkish; `/en` shows the
  English ones. A landscape game such as `https://ayvago.com/tr/games/mud-rally` shows the
  Turkish card behind **Oyna**.

## 5.33 Facebook sign-in
The code ships with the Facebook button hidden. Nothing changes for players until the last step
of part A. Do the parts in this order. Use your Meta (Facebook) developer account, the Firebase
console of the production project and the Vercel project of ayvago.com. `<project-id>` below is
the Firebase project id (the value of `NEXT_PUBLIC_FIREBASE_PROJECT_ID`).

### A. Facebook sign-in
1. ⏳ **Create the Meta app.** <https://developers.facebook.com/apps> → **Create app**.
   - Use case: **Authenticate and request data from users with Facebook Login**. If asked for an
     app type, choose **Consumer**.
   - App name **Ayvago**, your contact email, no business portfolio needed.
2. ⏳ **Basic settings** (App settings → Basic):
   - **App domains**: `ayvago.com`.
   - **Privacy Policy URL**: `https://ayvago.com/en/privacy`.
   - **Terms of Service URL**: `https://ayvago.com/en/terms`.
   - **User data deletion**: choose **Data deletion instructions URL** and enter
     `https://ayvago.com/en/privacy#delete-data` (the page explains Profile → Delete my account
     and removing the app in Facebook's settings; there is no deletion callback).
   - **App icon**: 1024×1024 PNG (the Ayvago app icon).
   - **Category**: **Games**.
   - Save. Copy the **App ID** and, after **Show**, the **App secret** (keep it private; it goes
     only into Firebase in step 4).
3. ⏳ **Permissions**: Use cases → Facebook Login → **Customize** → Permissions: add **email**
   (`public_profile` is there by default). Ayvago asks for nothing else. These two permissions
   need **no App Review** and no business verification for Facebook Login; if the dashboard still
   asks for something (for example a Data Use Checkup), complete it.
4. ⏳ **Enable Facebook in Firebase.** Firebase console → Authentication → **Sign-in method** →
   **Add new provider** → **Facebook** → Enable → paste the **App ID** and **App secret** → copy
   the **OAuth redirect URI** shown there (`https://<project-id>.firebaseapp.com/__/auth/handler`)
   → Save.
   - Keep Authentication → Settings → **User account linking** on **Link accounts that use the
     same email** (the default). The "continue with Google to connect Facebook" step relies on it.
5. ⏳ **Facebook Login settings** (Use cases → Facebook Login → Settings):
   - **Client OAuth login**: Yes. **Web OAuth login**: Yes. **Enforce HTTPS**: Yes.
   - **Valid OAuth Redirect URIs**: the URI copied in step 4. Add
     `https://ayvago.com/__/auth/handler` as well only when you do part B.
   - Save.
6. ⏳ **Switch the app to Live.** In the app dashboard set **App Mode** from Development to
   **Live** (it needs the privacy URL, deletion URL, icon and category from step 2). In
   Development only people with a role in the app can sign in.
7. ⏳ **Turn the button on.** Vercel → the ayvago.com project → Settings → Environment
   Variables → add `NEXT_PUBLIC_FACEBOOK_SIGN_IN` = `1` (Production, and Preview if you test
   there) → **Redeploy** the latest production deployment (`NEXT_PUBLIC_*` values are read at
   build time).
8. ⏳ **Check.** In a private window open `https://ayvago.com/en`, the account icon shows
   **Continue with Facebook** under Google. Sign in with Facebook: you land signed in, and
   Profile → **Sign-in methods** lists Facebook as Connected. Then, signed in with a Google
   account, press **Connect** next to Facebook on the profile: both show Connected. Turkish:
   `/tr` shows **Facebook ile devam et**.

To turn Facebook off again, remove the variable (or set it to `0`) and redeploy. Players who
connected Facebook keep it on their profile and can still sign in with it.

### B. Optional: sign-in popups on Safari and iOS (auth domain on ayvago.com)
Do this only if sign-in popups fail on Safari, iPhone or iPad (the popup closes and nothing
happens). It serves Firebase's sign-in page from ayvago.com itself. The order matters: the new
redirect address must be allowed everywhere before the site starts using it.

1. ⏳ Vercel → Environment Variables → add `FIREBASE_AUTH_PROXY_ORIGIN` =
   `https://<project-id>.firebaseapp.com` (Production) → Redeploy. The build log shows
   `[ayvago] Auth handler proxied to https://<project-id>.firebaseapp.com (/__/auth)`. Check that
   `https://ayvago.com/__/auth/handler` opens a blank Firebase page (not a 404 and not a redirect
   to `/en/…`).
2. ⏳ Google: <https://console.cloud.google.com/apis/credentials> (the Firebase project) →
   **OAuth 2.0 Client IDs** → **Web client (auto created by Google Service)** → add
   `https://ayvago.com` under **Authorized JavaScript origins** and
   `https://ayvago.com/__/auth/handler` under **Authorized redirect URIs** → Save.
3. ⏳ Meta: Facebook Login → Settings → **Valid OAuth Redirect URIs** → add
   `https://ayvago.com/__/auth/handler` (keep the firebaseapp.com one) → Save.
4. ⏳ Firebase console → Authentication → Settings → **Authorized domains**: make sure
   `ayvago.com` is listed (add it if not).
5. ⏳ Vercel → change `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` from `<project-id>.firebaseapp.com` to
   `ayvago.com` → Redeploy.
6. ⏳ Check Google and Facebook sign-in on desktop Chrome and on an iPhone (Safari). To undo, set
   `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` back to `<project-id>.firebaseapp.com` and redeploy; the
   proxy variable can stay.

### C. Functions deploy
- 🤖 The admin "Players and plays" report gets a Facebook column (`getPlayReport`). It reaches
  production with the functions deploy that runs by itself when this is merged to `main`
  (Actions → deploy-functions; it watches `firebase/functions` and `packages/shared`). No rules
  change.

## Checking that runs are recorded (read-only)
Actions → **Progress report** → Run workflow (optional: days, default 7). It reads Firestore with
the deploy service account and writes a table to the run summary: score sessions by status,
leaderboard entries and XP, split into guest, Google, Facebook and registered players. Numbers
only, no names or ids; nothing is changed.

## 5.34 Adaptive games
**Nothing to set up.** No secrets, env vars, functions or rules; merging deploys the web app.
Nothing changes for today's games. The studio's adaptive games (`orientation: 'any'`) arrive
through the usual "Sync arcade catalog" PR, in any order with this one.

- Optional check once an adaptive game is in the catalog: its game page on a phone shows a tall
  stage with the game in portrait; on a computer or a tablet the 16:9 stage with the game in
  landscape.

## 5.35 Portrait cover art for adaptive games
**Nothing to set up.** No secrets, env vars, functions or rules; merging deploys the web app.
The portrait cards (`assets.cardPortrait` / `cardPortrait2x`) come from the studio and arrive
through the usual "Sync arcade catalog" PR, in any order with this one: until then phones keep
today's cover.

- Optional check once the sync has landed: Relic Ruins' game page on a phone shows a tall cover
  with the game's logo at the bottom (Turkish on `/tr`); on a computer or a tablet the 16:9 card.

## 5.36 Catalog sync from a private studio
The studio repository (`selchook/retrophile-games`) is private, so the "Sync arcade catalog" workflow
can no longer read it with its own token. It reads the studio with a repository secret instead.

1. ⏳ GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** →
   Generate new token. Resource owner `selchook`, **Only select repositories**:
   `selchook/retrophile-games`. Permissions → Repository → **Contents: Read-only** (Metadata read-only
   is added by itself). Pick an expiry and note it, since the sync stops when the token expires.
2. ⏳ `selchook/retrophile` → Settings → Secrets and variables → Actions → **New repository secret**:
   name `STUDIO_READ_TOKEN`, value the token. Never paste it into chat or a file.
3. ⏳ Actions → **Sync arcade catalog** → Run workflow. It should open or update the
   "Sync arcade catalog" PR.

Without the secret the workflow falls back to its own token, which works only while the studio is
public; when it can't read the studio, the run fails with an error that points here.

## 5.37 Sitemap dates
**Nothing to set up.** No secrets, env vars, functions or rules; merging deploys the web app.

- Optional, in Google Search Console after the deploy: Sitemaps → `https://ayvago.com/sitemap.xml`
  → resubmit, so Google reads the new dates. URL Inspection → "Request indexing" for the home pages
  (`/en`, `/tr`) and the most important game pages speeds up the first crawl (about ten requests a
  day).

## 5.38 Desktop menu as an icon rail
**Nothing to set up.** No secrets, env vars, functions or rules; merging deploys the web app.

## 5.39 One menu look on tablets and phones
**Nothing to set up.** No secrets, env vars, functions or rules; merging deploys the web app.

## 5.40 Leaderboard polish
**Nothing to set up by hand.** No secrets, env vars or rule changes.

- Merging deploys everything: the web app (Vercel), the functions (`finishSession`,
  `syncLeaderboardProfile`, `mergeGuestAccount`; the "Deploy functions" workflow) and one new
  Firestore index (`entries`: `periodKey` + `score` descending; the "Deploy Firebase rules"
  workflow). The index builds in a few minutes; until then a player ranked beyond the top 100 on a
  lower-is-better game sees their rank and best without the gap line.
- Optional check after the deploy: play a ranked run on any game. Your row shows your level and
  your character (pick one on the profile page first); rows of players who have not played since
  show no level until they do. The full leaderboard page opens with the podium.

## 5.41 Badges: rarity, more badges, a better badge page
**No new secrets, env vars or Firestore indexes.** The daily job scans the progress summaries
without a filter, which needs no index.

- 🤖 Merging deploys everything automatically:
  - the web app (grouped badges with rarity on the profile, the new-badge card after a run);
  - the Cloud Functions: the new scheduled `computeAchievementStats` (every day 04:30
    Europe/Istanbul) and the updated `finishSession` (17 new achievements);
  - the Firestore rules (`stats/achievements`, public read, no client writes).
- ✅ Done by the owner: after the first functions deploy the job was run once instead of waiting
  for 04:30, so the rarity shows and the players who already qualify got the new badges. For
  reference, how to run it again: Google Cloud console →
  **Cloud Scheduler** (region europe-west1) → `firebase-schedule-computeAchievementStats-europe-west1`
  → **Force run**. Its log ("Achievement stats computed") lists the players counted and the badges
  granted. The scheduler job is created by the deploy; the Cloud Scheduler API is already on for
  the other scheduled functions.
- Until the first run the profile and the run rewards show the badges without rarity.
- Optional check: Firestore → `stats/achievements` has `players`, `counts` and `updatedAt`; on
  ayvago.com the account menu's **Badges** (the profile's Progress section) shows the groups, the rarity chips and the
  shares.

## 5.42 Menu button in the top bar
**Nothing to set up.** Merging deploys the web app.

## 5.43 Game toolbar polish and one weekly list
**Nothing to set up.** Merging deploys the web app.

## 5.44 Game tile polish
**Nothing to set up.** Merging deploys the web app.

## 5.45 Profile page polish
**Nothing to set up.** Merging deploys the web app.

## 5.46 Home page polish
**Nothing to set up.** Merging deploys the web app.

## 5.47 Category pages polish
**Nothing to set up.** Merging deploys the web app.

## 5.48 Game page polish
**Nothing to set up.** Merging deploys the web app.

## 5.49 Favorites page polish
**Nothing to set up.** Merging deploys the web app.

## 5.50 Search page polish
**Nothing to set up.** Merging deploys the web app.

## 5.51 Lobby page polish
**Nothing to set up.** Merging deploys the web app.

## 5.52 Room and table pages polish
**Nothing to set up.** Merging deploys the web app.

## 5.53 Mouse drag on the horizontal rows
**Nothing to set up.** Merging deploys the web app.

## 5.54 Sign-in and sign-up polish
**Nothing to set up.** Merging deploys the web app. The sign-in providers, the Facebook switch
(`NEXT_PUBLIC_FACEBOOK_SIGN_IN`, setup §5.33) and Firebase are unchanged.

## 5.55 Admin panel polish
**Nothing to set up.** Merging deploys the web app; no rules, functions or indexes change.

## 5.56 Account menu and settings polish
**Nothing to set up.** Merging deploys the web app; no rules, functions or indexes change.

## 5.57 Site footer polish
**Nothing to set up.** Merging deploys the web app.

## 5.58 About page polish
**Nothing to set up.** Merging deploys the web app; no rules, functions or indexes change.

## 5.59 Cartoon light is the default theme
**Nothing to set up.** Merging deploys the web app. Visitors who already picked a theme keep it.

## 5.60 Contact page polish
**Nothing to set up.** Merging deploys the web app.

## 5.61 Privacy and terms pages polish
**Nothing to set up.** Merging deploys the web app. The privacy and terms texts are unchanged.

## 5.62 Mode boards
1. ⏳ **Merge.** GitHub Actions deploys the Firestore rules (board ids are checked now) and the
   functions (`finishSession`, `reviewScoreFlag`, `closeLeaderboardSeason`, the guest merge and the
   profile sync learn mode boards) on merge, as for every rules and functions change; Vercel
   deploys the web app. No index, secret or variable changes. Check that the "Deploy Firestore and
   Realtime Database rules" and "Deploy Cloud Functions" runs are green.
2. ⏳ **Studio, after the merge** (`selchook/retrophile-games`): copy the 2.9 adapter
   (`packages/platform-adapter/src/adapter.ts`) over `src/core/ayvago/adapter.ts` verbatim (the
   studio's CI fails until it matches), list the boards in the games that need them (Last Convoy:
   Campaign / Last Stand; Putt Park: 9 holes / All 18 holes, the default board first) so
   `platform/arcade-catalog.ts` carries `boards`, and send `board` in `endGame`. Then run "Sync
   arcade catalog" here and merge its PR. Until the catalog has a game's `boards`, its runs keep
   going to its one board, as today.
3. Nothing else: existing scores stay on each game's default board; no migration.


## 5.63 Server-dealt Okey: the referee engine
**Nothing to set up.** This slice adds the Okey rules and the referee engine to
`packages/shared` with their tests; nothing deploys differently and online tables play as before.
The owner steps for the database, the callable and the studio arrive with slices B–D
([ADR 0033](../adr/0033-server-dealt-okey.md) §7).

## 5.64 Server-dealt Okey: the database node and the referee callable
1. ⏳ **Merge.** GitHub Actions deploys the Realtime Database rules (the new `tableReferee` node and
   its index) and the functions (the new `tableAct` callable; `cleanupRooms` also clears referee
   nodes) on merge, as for every rules and functions change. Check that the "Deploy Firestore and
   Realtime Database rules" and "Deploy Cloud Functions" runs are green.
2. Nothing else: no secret, variable or index outside the rules file, and nothing calls the
   function until slice C.

## 5.65 Server-dealt Okey: protocol 2.10 and the table page
1. ⏳ **Merge.** GitHub Actions deploys the functions on merge (`tableAct` now deals the next
   match after one ended and remembers which table a match belongs to), as for every functions
   change; Vercel deploys the web app. No rules, index or secret changes. Check that the "Deploy
   Cloud Functions" run is green.
2. **Leave `NEXT_PUBLIC_OKEY_REFEREE` unset for now.** The switch is off by default, and off
   nothing changes: Okey tables keep playing as today.
3. ⏳ **Studio, after the merge** (`selchook/retrophile-games`, slice D): copy the 2.10 adapter
   (`packages/platform-adapter/src/adapter.ts`) over `src/core/ayvago/adapter.ts` verbatim (the
   studio's CI fails until it matches); Okey then becomes a thin client for refereed tables.
4. ⏳ **Only once the studio's Okey speaks 2.10 and is deployed:** Vercel → the project → Settings →
   Environment Variables → add `NEXT_PUBLIC_OKEY_REFEREE` = `1` (Production, and Preview if you
   test there), then redeploy (the value is read at build time). To turn it off again, remove the
   variable and redeploy.

## 5.66 Quiet timeout claims at refereed Okey tables
1. ⏳ **Merge.** GitHub Actions deploys the functions (`tableAct` learns `at`); Vercel deploys the
   web app. No rules, index, secret or variable changes; `NEXT_PUBLIC_OKEY_REFEREE` stays on.
   Check that the "Deploy Cloud Functions" run is green.

## 5.67 A game's late timeout claim answered by the page
1. ⏳ **Merge.** Vercel deploys the web app. No functions, rules, index, secret or variable
   changes; `NEXT_PUBLIC_OKEY_REFEREE` stays on.

## 5.68 Minimal dark is the default theme
**Nothing to set up.** Merging deploys the web app. Visitors who already picked a theme keep it.

## 5.69 Landscape games play full-screen and sideways on phones
**Nothing to set up.** Merging deploys the web app.
1. ⏳ **Check on your phones after the deploy** (optional, recommended): open Backgammon (Tavla)
   and Okey on an iPhone (Safari) and an Android phone (Chrome), press Play, turn the phone
   sideways and back, use the X in the top left corner, and start an online Okey table. The
   slice was checked in emulation only.

## 5.70 The game toolbar keeps to one line at every width
**Nothing to set up.** Merging deploys the web app.

## 5.71 The root URL in the sitemap
1. ⏳ **After the deploy:** <https://search.google.com/search-console> → the `ayvago.com` property
   → **Sitemaps** → submit `https://ayvago.com/sitemap.xml` again. Within a few days URL
   inspection of a listed page (for example `https://ayvago.com/tr/games/winter-cup`) shows the
   sitemap under "Referring sitemaps". The root may appear under "Page with redirect" in the Pages
   report; that is expected.

## 5.72 Scores for endless games, kept when the player leaves
1. ⏳ **Merge.** GitHub Actions deploys the functions (`finishSession` learns progress games);
   check that the "Deploy Cloud Functions" run is green. Vercel deploys the web app. No rules,
   index, secret or variable changes.
2. ⏳ **The studio** (`selchook/retrophile-games`): Clover Farm reports its Farm Value with
   `submitScore()` and its catalog entry gets `scoring.submit: 'progress'` (with the new field in
   the studio's vendored manifest schema). The "Sync arcade catalog" PR brings it here. Until then
   Clover Farm keeps scoring on "end the day".
3. ⏳ **After both are live** (optional, recommended): play Clover Farm for a minute, raise the
   Farm Value, then leave the page; the leaderboard shows the new value. Flagged Clover Farm scores
   in the admin panel during its calibration window tell whether `maxPerSecond` needs changing.

## 5.73 Lighter, clearer pages for crawlers
**Nothing to set up for the code:** merging deploys the web app. Then, in Google Search Console
(<https://search.google.com/search-console>, the `ayvago.com` property):
1. ⏳ **Settings → Crawl stats:** check that Googlebot visits and what it gets back. Many 403, 429
   or 5xx answers mean something blocks it (step 2); almost no requests mean Google has not
   decided to crawl the site yet (step 4).
2. ⏳ **Vercel → the project → Firewall:** no Attack Challenge Mode and no rule that challenges or
   blocks bots; verified search engine bots must pass.
3. ⏳ **URL Inspection → `https://ayvago.com/en` → Test live URL:** "URL is available to Google"
   and a screenshot of the home page. Then **Request indexing** for `/en`, `/tr` and a few popular
   game pages (about ten requests a day).
4. ⏳ **Links from other sites:** a new domain is crawled sooner when other sites link to it (the
   studio's social profiles, game directories, a launch post).
5. ⏳ Check the property type: a Domain property for `ayvago.com` (or the URL prefix
   `https://ayvago.com/`, without `www`), and in Vercel `ayvago.com` itself as the primary domain.

## 5.74 Landing page with Play and Create
**Nothing to configure.**
1. ⏳ **Merge.** Vercel deploys the web app and GitHub Actions the Firestore rules (`createNotice`);
   check that the rules run is green. No secret, variable, index or function changes.
2. ⏳ **Search Console** (recommended): request indexing for `/en`, `/tr`, `/en/play` and `/tr/play`.
3. The number of players who asked to be told about Create is in the admin panel, Players tab.
