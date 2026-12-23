# Phase 5 — Retention

- Status: In progress (started 2026-10-29)
- Roadmap: [§12 Phases and timeline](roadmap.md#12-phases-and-timeline) · Specs:
  [Accounts and profiles](../specs/accounts.md), [Online two-player matches](../specs/multiplayer.md),
  [Voting and ranking](../specs/voting.md), [UI and themes](../specs/ui-and-themes.md)
  · Owner steps: [Phase 5 setup](../setup/phase-5.md) · Decisions:
  [ADR 0013](../adr/0013-player-characters.md), [ADR 0014](../adr/0014-three-themes-minimal-default.md),
  [ADR 0015](../adr/0015-tables-for-four-with-bots.md), [ADR 0016](../adr/0016-achievements-and-xp.md),
  [ADR 0017](../adr/0017-server-best-and-fresh-start.md),
  [ADR 0018](../adr/0018-difficulty-easy-is-practice.md),
  [ADR 0019](../adr/0019-table-lobby-presence-invites.md),
  [ADR 0020](../adr/0020-quick-play-settings-host-handover.md),
  [ADR 0024](../adr/0024-game-card-art.md), [ADR 0025](../adr/0025-phone-menu-drawer.md),
  [ADR 0026](../adr/0026-two-seat-tables.md),
  [ADR 0028](../adr/0028-social-sign-in-providers.md),
  [ADR 0029](../adr/0029-adaptive-orientation.md) (amended in 5.35 and 5.69),
  [ADR 0030](../adr/0030-badge-rarity-and-backfill.md),
  [ADR 0033](../adr/0033-server-dealt-okey.md),
  [ADR 0036](../adr/0036-progress-scores.md)

**Done when:** a returning player finds their progress, rewards and choices (character, cosmetics)
on every device and in every game that supports them.

Phase 3 (monetization) waited while the owner asked for player characters first; it started on 2026-11-11 ([Phase 3 plan](phase-3.md)).

Legend: ✅ done · 🚧 in progress · ⏳ owner action · ⬜ not started

## Slices

| # | Slice | Status |
|---|---|---|
| 5.1 | Player characters: ten free characters picked on the profile page, sent to games in `GHA_START` (protocol 2.2), solo and online | ✅ code |
| 5.1b | Five characters: the five aliens retired, `adventurer` the default; old stored ids read as "no choice" | ✅ code |
| 5.2 | Achievements, XP and levels, badges: XP and 12 achievements awarded by `finishSession`, a level chip in the header, a Progress section on the profile, rewards shown after a run ([ADR 0016](../adr/0016-achievements-and-xp.md)) | ✅ code |
| 5.3 | Daily quests, login streaks | ⬜ |
| 5.4 | FCM web push (localized) | ⬜ |
| 5.5 | Cloud saves (`GHA.cloud`), coins and a cosmetic store | ⬜ |
| 5.6 | Equal card heights: game cards in every list and theme have the same height (owner request) | ✅ code |
| 5.7 | Turkish İ in the pixel font: "Ayvago Pixel TR" draws a full-height İ for Press Start 2P | ✅ code |
| 5.8 | Landscape games turn the phone sideways in fullscreen; portrait games unchanged (owner request) | ✅ code |
| 5.9 | Phones: the game toolbar (score, votes, favorite, share, sound, fullscreen) keeps to one line (owner request) | ✅ code |
| 5.10 | The game stage always fits on screen below the top bar (landscape phones cut off the bottom of the game) (owner request) | ✅ code |
| 5.11 | Three themes: Retro retired (Arcade covers it); new visitors get Minimal in the system's colours (owner request, [ADR 0014](../adr/0014-three-themes-minimal-default.md)) | ✅ code |
| 5.12 | Game tables for up to four players; the host fills empty seats with bots (protocol 2.3) — first game: Turkish Okey (owner request, [ADR 0015](../adr/0015-tables-for-four-with-bots.md)) | ✅ code |
| 5.13 | Fresh start: progress reset and server-synced bests. Games get the player's server best in `GHA_START` (protocol 2.4), the toolbar's personal best follows the server, and a "Reset progress" workflow clears all progress once (owner request, [ADR 0017](../adr/0017-server-best-and-fresh-start.md)) | ✅ code · ✅ reset run 2026-11-07 |
| 5.14 | One sound switch: muting in the game's own menu also mutes the toolbar's sound button and the other way round (protocol 2.5, owner request) | ✅ code |
| 5.15 | Difficulty: games report Easy or Normal in `GHA_END` (protocol 2.6); Easy runs are practice: play stats and reduced XP, never on a leaderboard (owner request, [ADR 0018](../adr/0018-difficulty-easy-is-practice.md)) | ✅ code |
| 5.16 | "Players and plays" report in the admin panel: registered and guest players, and which game each played how often, computed on demand by the admin-only `getPlayReport` function, with CSV downloads (owner request) | ✅ code |
| 5.17 | Home spotlight: a swipeable, self-advancing carousel of the three games trending today (`todayScore` from the hourly ranking job), filled up with this week's trend and the featured games (owner request) | ✅ code |
| 5.18 | A lobby for table games, Okey first: public tables to sit at, who is online, invites with a notification on every page (owner request, [ADR 0019](../adr/0019-table-lobby-presence-invites.md)) | ✅ code · ⏳ first trigger deploy |
| 5.19 | Quick play, table settings and host hand-over: one tap to a table that starts by itself, hands and turn time chosen when a table opens, another player takes over when the host leaves (protocol 2.7; owner request, [ADR 0020](../adr/0020-quick-play-settings-host-handover.md)) | ✅ code · ⏳ studio adapter 2.7 |
| 5.20 | "Leave table" button: a confirmed leave frees the seat at a waiting table, keeps it during a game (a bot plays it), closes a table its host leaves alone, and hands a host's table over at once (owner request) | ✅ code |
| 5.21 | Site-wide online status and "Recent players": presence on every page with a "Show me as online" switch, the people you played a table or room with on the lobby and the profile, invites to anyone online (owner request, [ADR 0021](../adr/0021-site-presence-recent-players.md)) | ✅ code · ⏳ deploy check |
| 5.22 | The "Players and plays" report counts started runs per player, online matches (tables and rooms, never ranked) and the play time of runs left without finishing (`abandonSession`, keepalive on tab close) (owner request, [ADR 0022](../adr/0022-started-abandoned-and-online-play.md)) | ✅ code |
| 5.23 | Site footer: a copyright line and the Privacy, Cookie preferences and Contact links at the end of every page; the side-menu and phone privacy links move into it (owner request) | ✅ code |
| 5.24 | Game card art: Minimal and Cartoon tiles show a dedicated 16:9 card image per game (optional `assets.card` / `card2x` in `ayvago.json`) instead of the store cover, with a play button on hover; Arcade unchanged (owner request, [ADR 0024](../adr/0024-game-card-art.md)) | ✅ code · ⏳ merge before the card sync |
| 5.25 | Sortable admin report tables: the "Players and plays" per-game and per-player tables and the admin Games table sort by a click on a column heading, remembered for the browser session; the CSV downloads follow the order shown (owner request) | ✅ code |
| 5.26 | Mobile menu drawer: phones get a ☰ button and a slide-in drawer with the full side menu (every category) instead of the bottom tab bar; tablets get a collapsible icon rail that remembers its state; desktop unchanged (owner request, [ADR 0025](../adr/0025-phone-menu-drawer.md)) | ✅ code |
| 5.27 | Most played, a bigger spotlight and thinkers' quotes: "Recently played" becomes a "Most played" page with This week, All time and Yours tabs; the home spotlight grows to ten slides with in-game card art, a progress bar and thumbnails; the top-bar ticker mixes in short, sourced quotes from philosophers (owner request) | ✅ code |
| 5.28 | One window in the "Players and plays" report: every number counts from 7 November 2026 (UTC); the all-time columns are gone, one small note names the window, the columns counted only from 10 November keep a `*` (owner request) | ✅ code · ⏳ functions deploy |
| 5.29 | Tavla in the lobby: the same lobby as Okey (public tables, players online, invites, recent players, quick play, private tables) for Tavla, at two-seat tables without bots; a catalog flag from the studio decides which two-player games get one (owner request, [ADR 0026](../adr/0026-two-seat-tables.md)) | ✅ code · ⏳ studio merge and catalog sync |
| 5.30 | Game logos on the player overlay: a game's own designed logo (optional `assets.logo` in `ayvago.json`, `{ en, tr? }` transparent PNGs) replaces the title text over portrait games' art before Play and while loading, in the player's language (owner request, [ADR 0024](../adr/0024-game-card-art.md#amendment-game-logo-slice-530)) | ✅ code · ⏳ merge before the logo sync |
| 5.31 | Turkish Ö and Ü in the pixel font: "Ayvago Pixel TR" also draws full-height Ö and Ü for Press Start 2P (owner request) | ✅ code |
| 5.32 | Card art per language: `assets.card` / `card2x` may be a `{ en, tr? }` map, so the logo baked into the card is Turkish on `/tr` on the Minimal and Cartoon tiles, the home spotlight and the landscape player overlay; a single ref still works (owner request, [ADR 0024](../adr/0024-game-card-art.md#amendment-card-art-per-language-slice-532)) | ✅ code · ⏳ merge before the localized-card sync |
| 5.33 | Facebook sign-in next to Google: one provider flow (guest upgrade by linking, switch and merge), the same-email case (continue with Google, then Facebook is connected), connected sign-in methods on the profile, deletion re-confirmed with the player's own provider, a feature switch, a prepared auth-domain proxy and the privacy page's data-deletion section (owner request, [ADR 0028](../adr/0028-social-sign-in-providers.md)) | ✅ code · ⏳ Meta app, Firebase provider, switch |
| 5.34 | Adaptive games: a game whose manifest says `orientation: 'any'` gets a portrait stage on phones and the 16:9 stage on desktops and tablets, by the phone rule shared with the studio; its landscape card and screenshot are treated as landscape art (owner request, [ADR 0029](../adr/0029-adaptive-orientation.md)) | ✅ code |
| 5.35 | Portrait cover art for adaptive games: optional `assets.cardPortrait` (360×640) / `cardPortrait2x` (720×1280) WebP in `ayvago.json`; on a phone the player cover of an `orientation: 'any'` game (Relic Ruins) shows that portrait card, in the player's language, filling the portrait stage; desktops and tablets keep the 16:9 card (owner request, [ADR 0029](../adr/0029-adaptive-orientation.md#amendment-portrait-card-art-slice-535)) | ✅ code · ⏳ studio art and catalog sync |
| 5.36 | Catalog sync from a private studio: the "Sync arcade catalog" workflow reads `selchook/retrophile-games` with the `STUDIO_READ_TOKEN` secret, falling back to the workflow's own token while the studio is public | ✅ code · ⏳ secret only while the studio is private |
| 5.37 | Sitemap dates: every game page carries `lastmod` (the day the game joined the catalog), every list page (home, new, most played, multiplayer, a category) the day its newest live game joined; the info pages carry none (owner request after Search Console showed most pages "Discovered – currently not indexed") | ✅ code |
| 5.38 | Desktop menu as an icon rail: the side menu rests as a 76 px column of icons and opens over the page on hover or keyboard focus; the toggle pins it open; the page and a game's stage get the width, and the player is never wider than a 16:9 stage of the screen's height (owner request, [ADR 0025, amendment](../adr/0025-phone-menu-drawer.md#amendment-desktop-icon-rail-slice-538)) | ✅ code |
| 5.39 | The menu's look on tablets and phones: the tablet rail opens over the page (no longer pushing it) and closes on a tap outside, a chosen page or Esc; the tablet rail, the desktop rail and the phone drawer share one look (76 px rail, 44 px items, the accent bar at the current page) (owner request, [ADR 0025, amendment](../adr/0025-phone-menu-drawer.md#amendment-one-menu-look-slice-539)) | ✅ code |
| 5.40 | Leaderboard polish: the level and character portrait on every row, gold, silver and bronze for the top three with a podium on the full page, and a "Your standing" card with the gap to the next rank (owner request, [ADR 0013, amendment](../adr/0013-player-characters.md#amendment-2026-12-03-level-and-character-on-board-rows-slice-540)) | ✅ code · functions deploy on merge |
| 5.41 | Badges: rarity, more badges, a better badge page: each badge's share of players and a Common / Rare / Epic / Legendary tier from a daily `computeAchievementStats` job (public `stats/achievements`), 17 new achievements (29 in all: runs 1,000, category mastery, records, levels, play time) with a daily backfill, the profile's badges grouped with the newest first, and a new-badge card after a run (owner request, [ADR 0030](../adr/0030-badge-rarity-and-backfill.md)) | ✅ code · ⏳ merge deploys the function and rules |
| 5.42 | Menu button in the top bar: on tablets and desktops the side menu's toggle sits left of the logo; larger menu items and icons (owner request) | ✅ code |
| 5.43 | Game toolbar polish and one weekly list: framed buttons with hover, press and focus states, green like / red dislike and favourite, a filled fullscreen button, a divider before the view buttons and the game's name at the left; the home page's "Popular this week" shows the Most played page's "This week" list (owner request) | ✅ code |
| 5.44 | Game tile polish (Minimal and Cartoon): larger corners, a lift with a deeper shadow and an accent edge on hover, the title in the accent colour, a ringed play button, and the tags in one row right under the title with the primary category highlighted (owner request) | ✅ code |
| 5.45 | Profile page polish: a hero with the player's character, level ring, XP bar and headline numbers, an in-page section nav (a sticky column on wide screens, five tabs on phones), personal bests with card art and "Show all", badges folded to the earned ones and the next goal, settings as label-and-control rows with switches and a segmented language control, a danger zone for deletion, and a friendlier signed-out page (owner request) | ✅ code |
| 5.46 | Home page polish: quick category chips at the top, one section header with an icon and a "See all" pill on every shelf, edge fades and framed arrows on the rows, rank numbers on "Popular this week", and a cleaner spotlight (badge with an icon in the text panel, a bigger title, a Play button on every size, prev / stop / next beside the progress bar, larger thumbnails) (owner request) | ✅ code |
| 5.47 | Category pages polish: a hero with the category icon, a game-count chip and a two-line intro with "Read more", the home page's category chips as a switcher with the current one marked, Popular / New / A–Z sorting and a "Multiplayer only" filter kept in the address, rank medals on the top three, a "More categories" strip under the grid, and friendly empty states (owner request) | ✅ code |
| 5.48 | Game page polish: the categories and players, likes and plays under the toolbar as chips, the online card and the leaderboard with the home page's section header, the written guide as cards (numbered steps, key caps on the keyboard row, icon lists, the FAQ as disclosures), tags that link to their category, "You may also like" as a shelf with "See all", and a phone order of player, online, leaderboard, guide, related games (owner request) | ✅ code |
| 5.49 | Favorites page polish: the hero's heart with a game-count chip, Recently added / A–Z / Most played sorting and a filter by the favorites' own categories kept in the address, a remove button (a filled heart) on every card with an "Undo" bar, the player's best score on the cards, "Continue playing" under the list, an empty state with three steps and popular suggestions, and the sync note as an info card with a sign-in link (owner request) | ✅ code |
| 5.50 | Search page polish: a hero with the query as its title, a result-count chip and a large field with clear and submit buttons (phones search there too), ranked matching that ignores accents and Turkish letters across titles in both languages, tags, categories and descriptions, the query marked in the result titles, "Matching categories", a category filter with counts and Best match / Popular / New / A–Z kept in the address, "Did you mean", popular searches, and "Popular this week" under empty and short results; the top-bar suggestions became an accessible combobox (owner request) | ✅ code |
| 5.51 | Lobby page polish: a hero with the game's card art, live chips (open tables, players online) and Quick play / Open a table / Private table in one row, the tables as cards (host face, seat faces with a 3/4 count, settings chips, a 44 px Sit down, the player's own table first with a pulsing "Waiting for players" line), players online and recent players with level tags and presence dots on their faces and an icon Invite button, skeletons while loading, a friendly empty state that opens a table, errors as an info card, a polite live region for new tables, and invite toasts with a countdown bar (owner request) | ✅ code |
| 5.52 | Room and table pages polish: a header with the game's card art, an eyebrow, the code and visibility as chips and framed links; the waiting card with Create / Invite / Play steps, the code as key caps, Copy link / Copy code / Share with "Copied" feedback, player cards (character, level, You / Host tags, presence) facing off with "VS" or in a seat grid, a calm waiting line; table settings as segmented controls and switch rows; a match bar over the game; friendly error cards; a polished leave dialog (owner request) | ✅ code |
| 5.53 | Mouse drag on the horizontal rows: shelves, the home spotlight and the category chip rows can be grabbed with the mouse and dragged sideways, gliding on to a snap point after release; a drag never opens the tile it ends on (owner request) | ✅ code |
| 5.54 | Sign-in and sign-up polish: one sign-in panel in the account menu, on the signed-out profile and in a guest's "Save your progress" card (signing in creates the account; what an account brings; the terms line), full-width 48 px provider buttons with an "Opening Google…" state, failures as an alert with Retry, the same-email case as two steps, and a welcome note after signing in (owner request) | ✅ code |
| 5.55 | Admin panel polish: a hero with an overview of the numbers the panel already has, an accessible tab strip with icons, a count badge and the tab kept in the address, flagged scores as review cards with game art, reason chips and Approve / Reject / Ban (asked in a dialog), a filter, thumbnails, vote icons and a sticky header on the games table, player rows with chips and a ban confirmation, App Check and ads as setting cards with status pills, skeletons, error cards with Retry, toasts and a tidy not-admin state (owner request) | ✅ code |
| 5.56 | Account menu and settings polish: the top-right account box as a pill (avatar ring, name, level ring, chevron; a soft-accent "Sign in" pill signed out) opening a header card with the XP bar and menu rows with icons (Profile, Badges, Settings, Admin, Sign out); the palette and globe buttons became one Settings popover with the theme and the language (links with `aria-current`, native names, no flags) and "All settings"; the profile's language row in the same segmented look (owner request) | ✅ code |
| 5.57 | Site footer polish: a band across the content column with the lockup, a line about Ayvago with the live game count and "English · Türkçe" as same-page links; Play, Categories and Ayvago link columns under small headings; the copyright line and "Back to top" under a thin rule; compact grids with 44 px targets on phones; Cartoon and Arcade looks (owner request) | ✅ code |
| 5.58 | About page polish: a hero with the live count, fact chips, Play now and Contact us and a collage of game card art; a stats strip from the catalog (games, categories, games to play together, characters); the sections as feature cards with icons and checked highlights; the category chips; a "Turkish favourites" shelf of the live table classics; a contact card (owner request) | ✅ code |
| 5.59 | Cartoon in light colours is the default theme for new visitors (no saved choice): the server renders `data-theme="cartoon" data-mode="light"`, a saved "system" still follows the OS, every saved choice wins ([ADR 0031](../adr/0031-cartoon-light-default.md); owner request) | ✅ code |
| 5.60 | Contact page polish: the list pages' hero with a large email card (the `PRIVACY_CONTACT` address as a `mailto:` link, a "Copy address" button with "Copied" feedback, a selection fallback and a polite live region) and "reply within a few days" / "English or Turkish" chips; five topic cards whose "Write to us" opens the mail app with a localized subject (and a short template for bugs); a bug report checklist; do-it-yourself cards for data, ad and cookie choices, theme and language, and About; still email only (owner request) | ✅ code |
| 5.61 | Privacy and terms pages polish: one shared legal layout for Privacy and Terms of use, with a hero (icon tile, title, the "Last updated" date as a chip, the intro), "At a glance" cards that restate the text and link to its sections, an "On this page" table of contents (a sticky column with the current section marked on desktops, a `<details>` list on smaller screens), the sections as cards with icon tiles, a button to the profile's "Your data", the ad choice in a settings card, a link from the terms' ads section to `/privacy#ads`, and a contact card with a mailto button and the contact page; the legal text, the anchors and the dates are unchanged (owner request) | ✅ code |
| 5.62 | Mode boards: a game may list 2–4 boards in its manifest (`boards`), each with its own weekly and all-time leaderboard, personal bests and archives; a run names its board in `GHA_END` and games get every board's best in `GHA_START` (protocol 2.9); a board switch on the game page and the full leaderboard page; the fixture game has two boards (owner request, [ADR 0032](../adr/0032-mode-boards.md)) | ✅ code · ⏳ merge deploys rules and functions, then the studio |
| 5.63 | Server-dealt Okey, part A: the Okey rules move to `packages/shared/src/okey/` as the original copy, and a pure referee engine (deal, check and apply moves, bots, away seats, turn timeouts, public and per-seat views) with tests; no behaviour change yet (owner request, [ADR 0033](../adr/0033-server-dealt-okey.md)) | ✅ code · nothing to set up |
| 5.64 | Server-dealt Okey, part B: one Realtime Database node per table, `tableReferee/{code}` (the secret state, the public view for seated players, each rack for its seat's player), written only by the new `tableAct` callable, which deals the match, applies moves, timeouts and next hands, and plays bots and away seats in one transaction; rules with emulator tests; nothing calls it yet (owner request, [ADR 0033](../adr/0033-server-dealt-okey.md)) | ✅ code · ⏳ merge deploys the database rules and the function |
| 5.65 | Server-dealt Okey, part C: protocol 2.10 (`config.table.referee`, `GHA_REFEREE_ACT` → `GHA_REFEREE_RESULT`, `GHA_REFEREE_STATE` with the public view and the player's own rack), adapter 2.10.0, the bridge and the table page (subscriptions, acts through `tableAct`, timeout claims by the page), all behind `NEXT_PUBLIC_OKEY_REFEREE` (off by default); `tableAct start` deals the next match after one ended; the fixture game shows the referee (owner request, [ADR 0033](../adr/0033-server-dealt-okey.md)) | ✅ code · ⏳ merge deploys the function; the switch waits for the studio (slice D) |
| 5.66 | Quiet timeout claims at refereed Okey tables: a `timeout` claim names the turn it means (`at`, the view's `turnStartedAt`), and a claim for a turn already played is answered as done instead of refused, so the second page's claim and the game's backup claim no longer fail (found in the live test of 5.63–5.65) | ✅ code · ⏳ merge deploys the function |
| 5.67 | A game's late timeout claim answered by the page: while the turn on the page's referee view is still inside its clock and the grace, the table page answers a `timeout` the game sends as `too-early` itself instead of calling `tableAct` (found in the live re-test of 5.66) | ✅ code · ⏳ merge deploys the web app |
| 5.68 | Minimal in dark colours is the default theme for new visitors (no saved choice): the server renders `data-theme="minimal" data-mode="dark"`, a saved "system" still follows the OS, every saved choice wins ([ADR 0034](../adr/0034-minimal-dark-default.md); owner request) | ✅ code |
| 5.69 | Landscape games play full-screen and sideways on phones: the cover's Play (and an online match's game as it opens) enters the browser's fullscreen with the landscape lock, or an in-page full-screen mode where fullscreen is missing or refused (iPhone Safari, in-app browsers); a rotate hint while the phone is upright (solo games paused under it), an exit button top left; the iframe is never remounted (owner request, [ADR 0029 amendment](../adr/0029-adaptive-orientation.md#amendment-landscape-games-fill-a-phone-slice-569)) | ✅ code |
| 5.70 | The game toolbar keeps to one line at every width: Play adds the sound button, which pushed fullscreen onto a second line (Ayvago Winter Cup, and any game with a long title, a best score or the vote pill on a mid-width screen); the buttons keep their size, the title and the score shorten, and the compact phone form now starts below 540 px (owner request) | ✅ code |
| 5.71 | The root URL `https://ayvago.com/` in the sitemap, first, and an `x-default` hreflang (the English page, as on the pages themselves) on every sitemap entry; Search Console showed "No referring sitemaps detected" for the root (owner request) | ✅ code · ⏳ resubmit the sitemap |
| 5.72 | Scores for endless games, kept when the player leaves: an optional `scoring.submit: 'progress'` in the manifest; the game reports its running score with `GHA_SCORE`, and a solo run left without `GHA_END` (a new run, Replay, another page, the tab closing with `keepalive`) is finished with the last one; `finishSession` limits the gain over the player's best instead of the running total (owner request for Clover Farm, [ADR 0036](../adr/0036-progress-scores.md)) | ✅ code · ⏳ functions deploy on merge |
| 5.73 | Lighter, clearer pages for crawlers: a shelf shows at most 16 tiles (the home page put every game on New and again on each category shelf, about 400 tiles and 2 MB of HTML), Continue playing gets its tiles without the search text, the middleware sends no hreflang `Link` header (its `x-default` named the redirecting locale-less URL), and the home pages get a descriptive title; Search Console listed every page as "Discovered – currently not indexed" for a month (owner request) | ✅ code · ⏳ request indexing |
| 5.74 | A landing page with Play and Create on `/`: a turntable of six game characters over a streaming wall of game cards, the last game one tap away, the popular and new games below; the catalogue moves to `/play`, a Play \| Create switch in the top bar, the installed app opens on `/play`, and "Tell me when it opens" for Create (owner request, [ADR 0037](../adr/0037-landing-page-play-and-create.md)) | ✅ code · ⏳ merge deploys the rules and the web app |

## 5.1 Player characters ✅

> Slice 5.1b below cut the list to five characters. This section describes 5.1 as it shipped.

The owner asked for ten characters that players choose in their profile settings. Games that use
a character, like Jetpack Rush, swap their hero for the chosen one. Decided with the owner:
- all ten are free and unlocked;
- at first only games whose art matches use them (the studio handles the games).

Contract and reasons: [ADR 0013](../adr/0013-player-characters.md).

What shipped:
- **Character list** (`packages/shared/src/characters.ts`):
  - `CHARACTER_IDS`: `alien-green` (default), `alien-blue`, `alien-pink`, `alien-yellow`,
    `alien-beige`, `adventurer`, `explorer`, `rookie`, `soldier`, `zombie`;
  - `DEFAULT_CHARACTER`, the `isCharacterId` guard and `characterPreviewPath`.
  - The previews are Kenney CC0 PNGs (144×176) in `apps/web/public/characters/`.
- **Protocol 2.2** (adapter 2.2.0, shipped in the previous commit of this branch):
  - `GHA_START.config.character`: the player's choice, left out when there is none;
  - `peerCharacter`: the other player's choice in an online match;
  - the adapter's `multiplayer.peerCharacter`.
  - `apps/web/lib/gha/bridge.ts`: `buildStartConfig` takes `character` and the seat's
    `peerCharacter`. Unknown ids and empty values are left out.
- **Profile** (`apps/web/lib/account/store.ts`):
  - `characterId` on `users/{uid}`, read with the profile and saved with `updateProfile`. Clearing
    it removes the field.
  - `chosenCharacter()` gives the game player the choice once the profile is known. It waits at
    most 2.5 s, so a slow profile never holds a game back.
- **Profile settings UI** (`components/account/character-picker.tsx` and its CSS module): a
  **Character** section under the avatar.
  - The ten previews in a 5×2 grid. It is a native radio group: Tab enters the group, the arrow
    keys move the choice, and each radio is named by its character.
  - The current choice is marked with the accent border, a tint and a check mark, so it does not
    rely on color alone.
  - Each choice is saved at once, with a status line ("Saved. You play as Zombie now.") and an
    alert when saving fails. Without a choice the line says games use their own character.
  - Names scale with the cell, so the longest word stays on one line at 360 px.
  - Text in `en.json` and `tr.json` (`profile.character*`, `profile.characters.*`); the settings
    note now mentions the character.
- **Game player** (`components/game/game-player.tsx`):
  - Solo runs send the profile's character in `GHA_START`.
  - Online matches send the seat's character and the other seat's as `peerCharacter`.
  - The player counts as connected (moves and presence start to flow) only after `GHA_START` has
    gone out. A reload while the character is being read sends nothing to the old window.
- **Online rooms** (`lib/netcode/rooms.ts`, `components/game/room-view.tsx`):
  - The host's character is stored as `hostCharacter` when the room is created. The guest's is
    stored as `guestCharacter` with the seat claim.
  - A player who rejoins after choosing another character updates their own seat.
- **Rules:**
  - Firestore: `characterId` is one of the ten ids or absent. The owner may set or remove it,
    guests included; banned players and other users may not. It cannot be set at profile
    creation.
  - Realtime Database: `hostCharacter` and `guestCharacter` must be one of the ten ids. Only the
    seat's own player may set, change or remove it, and the guest character needs a guest seat.

Deviations from the spec:
- The accounts spec planned 48 theme-styled avatars with unlocks; characters are a separate,
  game-facing choice next to the avatar, and all ten are free for now
  ([ADR 0013](../adr/0013-player-characters.md)). Unlocks through XP or achievements can come with
  slice 5.2.

Tests:
- Unit tests:
  - shared `characters.test.ts` (3): the ids and their order, the guard, ids safe for rules and
    file names;
  - bridge (5 new): solo character, no character or unknown ids, both characters in a match, no
    unknown peer character, no peer character in solo runs.
- Emulator tests:
  - `firebase/tests/firestore.test.ts` (4 new): every id for guests and registered players,
    removal, unknown values / other players / banned players refused, no character at creation;
  - `firebase/tests/database.test.ts` (2 new): seat characters set by their own seat (create,
    claim, change, update), and refused for unknown ids, a guest character without a guest, the
    other seat's character (set or remove) and strangers.
- End to end on `next dev` against the emulators (Playwright):
  - The choice is saved and survives a reload in every theme.
  - Keyboard: Tab enters the group, the arrow keys move and save the choice, and the focus ring
    shows.
  - The bridge fixture game received `GHA_START` without `character` for a new guest and with
    `character: "soldier"` after the choice.
  - Connect Four pointed at the fixture game with `AYVAGO_DEV_ENTRY_OVERRIDES`, two players:
    - both chose: each game got its own `character` and the other's `peerCharacter`;
    - only the host chose: the guest's game got only `peerCharacter`, the host's only
      `character`.
- Screenshots checked:
  - themes: arcade, minimal light, minimal dark, retro, cartoon;
  - sizes: 390×844, 360×780 and 1366×900;
  - English and Turkish, with no choice and with a choice.

Still open:
- The games: the studio adds character support game by game, starting with Jetpack Rush
  (`selchook/retrophile-games`). Until a game supports it, the choice changes nothing there.
- A guest who signs in to an existing Google account keeps that account's character. The guest's
  choice is not merged, like the avatar.
- `web lint`: the repository has no lint script; `pnpm format:check` and `pnpm typecheck` cover the
  checks CI runs.

## 5.1b Five characters ✅

The owner decided to remove the five alien characters. The games now show each character's own
Kenney poses (kick, hang, cheer, ...) instead of drawing extra limbs on top, and only the human
figures of Kenney Platformer Characters 1 have those poses. The studio (`selchook/retrophile-games`)
has already dropped the aliens; a game that receives an unknown id falls back to `adventurer`.
Decision: [ADR 0013 amendment](../adr/0013-player-characters.md#amendment-2026-11-04-five-characters-slice-51b).

What shipped:
- **Character list** (`packages/shared/src/characters.ts`):
  - `CHARACTER_IDS`: `adventurer` (default), `explorer`, `rookie`, `soldier`, `zombie`;
  - `RETIRED_CHARACTER_IDS` keeps the five alien ids so they are never reused;
  - `readCharacterId(value)`: a listed id, or `null` ("not chosen") for anything else.
  - The alien previews are gone from `apps/web/public/characters/`.
- **Reading old data** (no migration; some profiles and rooms still hold an alien id):
  - The profile (`lib/account/store.ts`) and rooms (`lib/netcode/room-data.ts`, split out of
    `rooms.ts` so it can be unit-tested) read the stored id with `readCharacterId`. `GHA_START`
    already left out ids that are not listed (`buildStartConfig`).
  - The profile picker marks `adventurer` when nothing (or a retired id) is stored. The status
    line says so: "No character chosen yet: games use Adventurer, the default."
  - Picking a character overwrites the old value.
- **Rules:**
  - Firestore: `characterId` must be one of the five ids, but only when the write changes it.
    Before, the whole document was checked, so a profile holding an alien id could not have
    changed its language or theme, or been marked registered after a Google link.
  - Realtime Database: `hostCharacter` / `guestCharacter` must be one of the five ids when set or
    changed. An unchanged old value is accepted as it is, so a room created before the change can
    still be joined and closed.
- **Profile UI:** the five previews fill one row (the grid already had five columns), on phones and
  desktops, in every theme. The alien name keys are removed from `en.json` and `tr.json`, and
  `profile.characterNone` takes the default's name.
- **Adapter:** the doc comment's example id is now `"adventurer"`. This is a comment only, with no
  behaviour change; the studio copies the file verbatim.

Deviations: none.

Tests:
- Unit tests:
  - shared `characters.test.ts` (5, 2 new): the five ids with `adventurer` first, the guard,
    retired ids never accepted, `readCharacterId` for listed, retired and malformed values;
  - web `room-data.test.ts` (2 new): listed seat characters, and missing, unknown and alien ids
    read as `null`;
  - bridge: alien ids are among the unknown values left out of `GHA_START`.
- Emulator tests:
  - `firebase/tests/firestore.test.ts` (3 new):
    - a profile holding `alien-green` is updated to `explorer`; one holding `alien-pink` removes it;
    - a profile holding an alien id can still change locale and theme and link Google. This test
      fails against the old rule;
    - no alien id is accepted as a new value, nor a switch from one alien id to another.
  - `firebase/tests/database.test.ts` (1 new, 2 updated): a room whose host holds `alien-green`
    can be claimed and closed. The guest cannot replace the host's value, nobody can set an alien
    id, and the host can overwrite it with a listed id.
- End to end on `next dev` against the emulators (Playwright):
  - a signed-in profile seeded with `alien-green` shows five radios with `adventurer` checked
    (English and Turkish);
  - choosing Explorer stores `explorer` through the rules and survives a reload.
- Screenshots checked:
  - themes: arcade, minimal light, minimal dark, retro, cartoon;
  - sizes: 360×780 and 1366×900; English everywhere, Turkish in arcade and cartoon;
  - the default marked and a choice made. Measured at 360 and 390 px: no overflow, and no name
    is cut off.

Still open: nothing on the platform. Players who had picked an alien play as `adventurer` until
they pick again.

## 5.2 Achievements, XP and levels ✅ code

Players earn XP and achievement badges for finished runs and climb levels. The rules and the
reasons are in [ADR 0016](../adr/0016-achievements-and-xp.md).

What shipped:
- **Rules** (`packages/shared`, pure and unit-tested):
  - `progress.ts`: `XP_RULES`, `xpForLevel`, `levelForXp`, `levelProgress`, the
    `ProgressSummary` shape, `readProgress`, `sessionXp`, `applyRun` (caps, counters, unlocks)
    and `mergeProgress` (guest merge).
  - `achievements.ts`: the 12 achievements (`first-run`, `runs-25/100/500`,
    `explorer-5/20/50`, `all-rounder`, `best-10`, `top-10`, `champion`, `marathon`), each with
    an icon key, a group, a target and a value; `meetsAchievement`, `achievementProgress`,
    `newlyUnlocked` and `catalogCategories` (the categories the catalog uses, for all-rounder).
- **Functions** (`firebase/functions/src`):
  - `progress.ts`: `awardProgress` runs inside the score transaction. `applyScore` in
    `leaderboards.ts` takes a hook, and its outcomes now carry the player's place in the cached
    top list before and after the score. The weekly top 10 and #1 are read from that list.
  - `finishSession` returns `progress: { xpGained, xp, level, levelUp, unlocked }` with a
    `recorded` result. The other fields are unchanged; flagged and rejected runs earn nothing.
  - `mergeGuestAccount` joins the guest's summary into the account's (`moveProgress`).
    `deleteMyData` and guest cleanup delete it.
  - `games.ts`: each live game knows its categories; `liveCategories()` lists the catalog's.
- **Data and rules:**
  - `users/{uid}/progress/summary` (functions-only; the owner and admins read it);
  - `xp` and `level` copied onto `users/{uid}` when the profile exists. They stay out of the
    profile's client-writable keys.
  - No new index.
- **Web:**
  - **Level chip** (`components/account/level-chip.tsx`): the level with a ring towards the next
    level, next to the avatar in the top bar. The trigger's label and tooltip give the XP to the
    next level, and the open menu shows "Level 5 · 320 XP to level 6". It is hidden below 360 px,
    where the top bar has no room; the open menu still shows the level.
  - **Progress section** on the profile page (`progress-section.tsx`): level, XP bar, six counters
    (games finished, different games, categories, records beaten, play time, achievements) and
    the 12 badges. Unlocked badges are in colour with their unlock date; locked ones are dimmed
    with their description and progress ("12/20"). The summary is read live
    (`lib/progress/summary.ts`).
  - **After a run** (`components/game/run-rewards.tsx`): "+35 XP", "Level 5!" and
    "Achievement unlocked: Explorer" appear one after another (1.8 s each) in one strip at the
    top edge of the stage. They take no clicks, so the game's result screen stays usable. The
    header chip updates from the response (`applyProgress` in the account store).
  - **Download my data** includes the progress summary.
  - Messages: `progress.*` and `achievements.<id>.name` / `.desc` in `en.json` and `tr.json`.
  - Badge icons are the app's SVG icons, not emoji, so they follow every theme. Motion is
    turned off under `prefers-reduced-motion`.

Deviations from the spec and the brief:
- **Personal best.** A best counts (+25 and `best-10`) only when the run beats an earlier
  all-time best of the game. A game's first score earns the first-play bonus instead, so
  `best-10` is not just "play 10 games".
- **Weekly top 10.** The +50 is for *entering*: not in the top 10 of the cached weekly list
  before the run, in it after. The `top-10` and `champion` achievements need only the place
  after the run, so a player already at #1 unlocks `champion` on their next run.
- **Run counters.** Every accepted session counts towards `runs`, `games`, `categories` and
  `playSeconds`, also those under 20 s; only the 10 run XP needs 20 s. Play time is the server's
  run length, capped at 3 hours like the play stats.
- **Response.** `progress` comes only with `recorded` results, because flagged and rejected
  runs earn nothing.
- **Merge.** A guest merge unlocks no new achievements by itself; the account's next accepted
  run does. Unlock times keep the earlier one; the daily caps keep the later day.
- The accounts spec's first XP sketch (§9: XP per minute, a `50 · n^1.5` curve) was replaced
  by ADR 0016.

Tests:
- shared `progress.test.ts` (21):
  - the level curve and the cap at 99;
  - session XP and each bonus;
  - the daily and per-game caps and the new-day reset;
  - level ups;
  - each achievement and its progress, never unlocked twice;
  - all-rounder from the catalog;
  - `readProgress` and `mergeProgress`;
- web `lib/progress/notes.test.ts` (5): the run notes, the response guard, and a name and
  description for every achievement in both languages;
- Firestore rules (4 new):
  - the owner and admins read the summary; other players and visitors cannot;
  - nobody writes it, its owner and admins included;
  - the owner cannot set, change or remove `xp` or `level` on the profile, while other settings
    still save;
- functions in the emulator (5 new):
  - progress is awarded with an accepted score and mirrored onto the profile;
  - the personal-best bonus, and no run XP under 20 s;
  - the weekly top 10 bonus, once;
  - nothing for flagged or rejected runs;
  - the guest merge sums the progress;
  - deleting the account deletes it.
  - The first `finishSession` test checks the whole response, with `progress`.
- Screenshots (Playwright against the emulators):
  - the Progress section, the header chip and the open menu, at 1280 px and 360 px, in minimal
    light and dark, cartoon and arcade, in English and Turkish;
  - the run notes on the fixture game.

Owner steps: none. The functions and rules deploy from GitHub Actions; see the setup doc.

Still open:
- game-defined achievements (`GHA.unlockAchievement`);
- levels or badges on leaderboard rows and public profiles;
- daily quests and login streaks (slice 5.3);
- cosmetics unlocked by levels;
- no backfill: progress starts at zero for runs played before this slice.

## 5.6 Equal card heights ✅

The owner reported that in the minimal and cartoon themes the game cards on a page were not all
the same height. The pixel themes (retro, arcade) already were.

What was wrong:
- The tag row wrapped. Cards with a multiplayer tag or three categories needed a second row of
  tags, so they were 24 px taller than their neighbours (measured: 211–235 px in one shelf on a
  desktop; 158–206 px in one phone grid).
- The card (`.tile`, a link inside each list item) took its content height, so it did not stretch
  to the height of its row.

What shipped (`components/catalog/catalog.module.css`, CSS only; every card list uses `GameTile`):
- The card is a flex column that fills its list item (`height: 100%`; every list that holds cards
  is a CSS grid, whose items stretch to the row).
- The cover keeps its fixed aspect ratio and never shrinks or grows (`min-height: 0`, so a tall
  portrait screenshot no longer stretches its 9:12 frame in the pixel themes).
- The title takes a fixed area: one line with an ellipsis on normal cards, and two lines on narrow
  cards (a `tile` container query, 230 px or less: phone grids and the phone spotlight). Long
  Turkish titles such as "Mağara Helikopteri" or "Zombi Hayatta Kalma" no longer get cut off on
  phones.
- The footer (tags and like share) is pinned to the bottom of the card and is always two tag rows
  high. A single row of tags sits on the bottom edge; a third row is cut off, and the multiplayer
  tag comes first so it is never the one cut. The like share sits at the end of the footer
  instead of wrapping after the tags, so it is never cut off.
- The pixel themes keep their look: their own title and tag rules still apply, and their tags stay
  at the top of the footer.

Pages covered: home (continue playing, spotlight, every shelf), new, category pages, multiplayer,
search, recently played, favorites and the related games on a game page.

Deviations: none.

Tests:
- Measured with Playwright on `next dev`, pointed at a local build of the studio for the art: the
  height of every card in every list on the eight pages above, in arcade, minimal light, minimal
  dark, retro and cartoon, at 360, 390 and 1366 px wide, in English and Turkish (240
  combinations). Every list has a single card height everywhere, with no horizontal overflow of a
  card or the page. The pixel themes kept their earlier heights.
- Same check with like shares shown on half of the cards (a temporary local change, not
  committed).
- Screenshots checked: the same pages, themes, sizes and languages.

Still open: nothing.

## 5.7 Turkish İ in the pixel font ✅

Press Start 2P draws every accented capital squashed to five pixel rows so the accent fits inside
the cap height. Its İ (U+0130) ends up the same shape as a lowercase i, so Turkish headings in the
retro and arcade themes read "AYVAGO'DA YENi". The studio built a one-glyph replacement,
"Ayvago Pixel TR" (`selchook/retrophile-games` `tools/build-tr-font.py`): a full-height I with its dot
above. It is a SIL OFL 1.1 Modified Version with its own family name, because "Press Start 2P" is
a Reserved Font Name.

What shipped:
- The font, copied verbatim from the studio: `apps/web/fonts/ayvago-pixel-tr/` (the woff, 1 KB,
  and its `OFL.txt`), with an `@font-face` (`ayvago-pixel-tr.css`, `unicode-range: U+0130`)
  imported in the root layout next to the other fonts.
- `packages/themes` `PIXEL_FONT`: `'Ayvago Pixel TR', 'Press Start 2P', …`, used for every stack
  that had Press Start 2P (retro `fontDisplay`, arcade `fontDisplay` and `fontMono`). The theme CSS
  is generated at runtime by `buildThemeCss()`, so there is no generated file to refresh. Games get
  the same stack in `GHA_START` tokens; a game without the face skips it.
- Because the face has no space character, Press Start 2P stays the first available font, so line
  metrics do not change.
- The dot reaches a quarter em above the cap height, which fits exactly in a line height of 1.5.
  Headings and tile titles in the pixel themes already use 1.5 or more; `h3` in the pixel themes
  now gets 1.5 too (it had the global 1.15).
- The font is listed in the new asset register, [docs/assets/LICENSES.md](../assets/LICENSES.md),
  with the other bundled fonts and images.

Deviations: none.

Tests:
- themes `themes.test.ts` (1 new): every stack that uses Press Start 2P is `PIXEL_FONT`, with
  Ayvago Pixel TR first. The contrast tests are unchanged and pass.
- Playwright on `next dev` (Turkish, arcade and retro): `document.fonts` reports Ayvago Pixel TR
  loaded. 3× zoomed screenshots of shelf headings ("AYVAGO'DA YENİ") and tile titles ("Uzaylı
  İstilası", "Ay İnişi", "İp Salıncağı") show a full-height I with its dot, not clipped in the
  tile titles' clamped boxes. Body text (Pixelify Sans, VT323) was already right and is unchanged.

Still open: nothing.

## 5.8 Landscape games go fullscreen in landscape ✅

The fullscreen button put a landscape game (1280×720, such as Tito's Tank, Archery and Head Soccer)
in fullscreen in whatever way the phone was held. Held upright, the game filled only a thin band in
the middle of the screen until the player turned the phone and the screen rotated. The owner asked for
landscape games to go fullscreen in landscape straight away, with portrait games left as they were.

What shipped:
- `apps/web/lib/orientation.ts`:
  - `locksInFullscreen(orientation)` is true for `landscape` games only;
  - `lockLandscape()` calls `screen.orientation.lock('landscape')` and reports whether the browser
    accepted;
  - `unlockOrientation()` releases the lock.
  - A refused or missing lock is not an error: the game stays in the device's own orientation.
- `GamePlayer`:
  - after `requestFullscreen()` succeeds, a landscape game (manifest `orientation: 'landscape'`)
    locks to landscape;
  - leaving fullscreen with the button, Esc or the system back gesture (the `fullscreenchange`
    event) unlocks;
  - portrait and `any` games never lock.

Where it works: the lock needs fullscreen and browser support. Chrome on Android, including the
installed app, rotates at once. iOS Safari has no element fullscreen on the iPhone (theater mode is
used there, as before) and no orientation lock, so iPhones are unchanged. Desktop browsers refuse the
lock, which changes nothing.

Deviations: none. This also fills in the spec's line on locking the orientation when the manifest
requires it (`docs/specs/ui-and-themes.md`), for the fullscreen case.

Tests:
- web `lib/orientation.test.ts` (5 new):
  - only landscape games lock;
  - the lock asks for landscape;
  - a refused lock and a missing API return false without throwing;
  - unlocking never throws.

Still open: a CSS rotation fallback for browsers that refuse the lock while the phone is held
upright (not done: rotating the stage would also rotate touch coordinates inside the game).

## 5.9 One-line game toolbar on phones ✅

On a phone the toolbar under the game wrapped to a second line. It holds the score, like and
dislike with the like percentage, favorite, share, sound and fullscreen. At 360 px the buttons left
the best-score text ("En iyi skorun: 128.450") too little room, so it took a line of its own (113 px
instead of 55). The owner asked for one line.

What shipped (`components/game/game-player.tsx`, `game.module.css`), below 420 px:
- The toolbar no longer wraps. Buttons are 38 px wide (34 px below 360 px) instead of 44, with
  tighter padding.
- The score shows its short form: the best score as a trophy and the number, and the last score as
  the number with a trophy when it is a new best. The full sentence stays in the page for screen
  readers.
- The like percentage is left out: it is information, and the buttons stay.
- Passing notes float above the toolbar instead of taking a line: the toast, the season-rank note
  and the vote prompt.
- If space still runs out, the score ends in an ellipsis rather than wrapping.
- Desktop and tablets (420 px and up) are unchanged.

Deviations: none.

Tests: Playwright on `next dev`, Turkish, with the toolbar filled as in production (like, %87,
dislike, favorite, share, sound, fullscreen):
- at 320, 360, 390 and 412 px the toolbar is one line (55 px) and nothing overflows;
- at 1280 px it is unchanged (63 px);
- a toast and a rank note float above the toolbar at 360 px.

Still open: nothing.

## 5.10 The game stage fits on screen ✅

On a phone held sideways, outside fullscreen, the bottom of a landscape game was off the screen.
For Tito's Tank that was the FIRE button, the angle and power readout and the hint. The stage starts
under the 60 px top bar and was capped at 80% of the screen height only. On an 844×390 phone it
ended at 399 px, and less is visible with the browser's own bars.

What shipped (`components/game/game.module.css`):
- The stage's height is now capped at the smaller of two values: 80% of the screen height, and the
  room below the top bar (`100dvh - var(--topbar-h) - 36px`).
- This applies to the landscape stage (`max-height`) and to the portrait stage (`height`).
- On larger screens and in fullscreen nothing changes.

The studio moved Tito's Tank's FIRE button in from the corner and its hint to the top. It also
enlarged the tank's HUD text for small frames (selchook/retrophile-games, Tito's Tank 1.0.1).

Deviations: none.

Tests: Playwright on `next dev` with the arcade games served locally (`AYVAGO_DEV_ARCADE_ORIGIN`):
- the stage measured 844×390: 87–381 px (was 87–399);
- 915×412: 87–405 px (was 87–417);
- 1280×650 and 1366×768: unchanged;
- screenshots show Tito's Tank whole at 844×390, 412×860 and 1366×768.

Still open: nothing.

## 5.11 Three themes, Minimal by default ✅

The owner asked for two changes:
- remove the Retro theme, because the Arcade theme already gives the pixel look;
- start new visitors in the Minimal theme with the system's colours.

What shipped:
- **Themes** (`packages/themes`):
  - `THEME_IDS` is `minimal`, `cartoon`, `arcade`, and `DEFAULT_THEME` is `minimal`;
  - Minimal follows `prefers-color-scheme` until a mode is chosen (the "system" preference, as before);
  - the retro token set is removed.
- **Retired id:** `RETIRED_THEMES` maps `retro` to `arcade`, and `normalizeThemeId()` applies it in:
  - the head bootstrap script (cookies);
  - the account store (`users/{uid}.theme`);
  - the PWA manifest route.
- **Styles:**
  - `:is([data-theme='retro'], [data-theme='arcade'])` selectors became `[data-theme='arcade']`;
  - the Retro-only rules are removed: pixelated images, the green logo and slogan.
- **Messages:** `theme.retro` is removed from `en.json` and `tr.json`. The theme picker lists three
  themes. The **Retro category** of games is unchanged.
- **Firestore rules:** a new theme choice must be `minimal`, `cartoon` or `arcade`. The theme is
  checked only when a write changes it, so profiles that still hold `retro` keep saving their other
  fields.

Deviations: none.

Tests:
- themes: the contrast test (five combinations), `normalizeThemeId`, the default theme and mode,
  and the bootstrap mapping;
- web: the PWA bar colour for a retired and an unknown theme;
- Firestore emulator:
  - a stored `retro` still lets other fields update;
  - `retro` is refused as a new choice;
  - the three themes are accepted;
- the adapter and bridge tests use `arcade` as the sample theme.

Still open: nothing.

## 5.12 Game tables for up to four, with bots ✅ code

The owner asked for Turkish Okey with up to four players: one player and three bots, two and two,
three and one, or four players. The player who opens the table adds the bots.

What shipped ([ADR 0015](../adr/0015-tables-for-four-with-bots.md)):
- **Tables:**
  - `tables/{code}` in the Realtime Database, with 2–4 seats, each a player (`uid`, `name`,
    `character`) or a bot (`bot`, `name`), plus `status` and `online`;
  - pages `/{locale}/games/{slug}/table` (opens a table) and `/table/{code}` (the invite link);
  - on the game page, "Play at a table" replaces "Play with a friend" for games with
    `players.max > 2` (`isTableGame`).
- **Lobby** (`components/game/table-view.tsx`):
  - the invite link with copy and share;
  - one row per seat, showing the name, "you", the host, bot and away tags;
  - for the host, "Add a bot" on empty seats, "Remove the bot" or "Free the seat" on taken ones,
    and "Start the game" once every seat is taken; the others wait for the host.
- **Moves:**
  - `tableMoves/{code}` over the database (no WebRTC, no TURN);
  - a page listens only to moves written after it opened;
  - presence and leave or join reach the game per seat, with a 4-second grace period, as in rooms.
- **Protocol 2.3** (`packages/platform-adapter` 2.3.0, `lib/gha/bridge.ts`):
  - `GHA_START.config.seats`;
  - `GHA_MOVE_IN.from`;
  - `GHA_PEER_LEAVE.seat` and `GHA_PEER_JOIN.seat`;
  - the adapter's `multiplayer.seats`, and callbacks that receive the seat.
  Two-player rooms are unchanged.
- **Rules** (`firebase/database.rules.json`):
  - a player creates a table only in seat 0 under their own uid;
  - non-hosts take one free seat while the table is open, never a bot seat or a seat past `size`;
  - only the host writes bots, `status` and the rest of the table;
  - players mark only themselves online;
  - moves only from the sender's own seat, read only by seated players; only the host clears them.
- **Cleanup:** `cleanupRooms` deletes tables and their moves after two hours as well
  (`deleteOldTables`).
- **Messages:** a `table` namespace in `en.json` and `tr.json`.

Deviations from the multiplayer spec: tables are a second kind of room, not a matchmaker. Quick
match with strangers is still open.

Tests:
- adapter (19): table seats and the sender seat, and the two-player defaults;
- bridge: `GHA_START` seats for a table, with bots carrying no character;
- `table-data`: parsing, the seat helpers and bot numbers;
- RTDB emulator (7 new):
  - creating a table;
  - taking one free seat, and closed seats after the start;
  - the table size;
  - host-only bots, start and close;
  - presence and leaving a seat;
  - moves from one's own seat only, and who may read and clear them;
  - `deleteOldTables`;
- web build: the table routes are generated.

Owner steps: none. The rules and the functions deploy from GitHub Actions; see the setup doc.

Still open:
- the first table game (Turkish Okey) comes from the studio and reaches the catalog through the
  "Sync arcade catalog" PR;
- re-hosting when the host leaves for good.

## 5.13 Fresh start: progress reset and server-synced bests ✅ code

After the games moved to their new origin (`ayvago-games-nine.vercel.app`), every game showed
"YENİ REKOR!" (new best) even for scores below the player's real best. The games keep their best
in `localStorage` on their own origin, which starts empty on a new origin. The platform's toolbar
had the same weakness: its "Personal best!" compared with the browser library, not the server.

The owner decided:
- **(A)** reset every player's progress for a fresh start;
- **(B)** make the server the source of truth for bests, so this cannot recur.

Decision record: [ADR 0017](../adr/0017-server-best-and-fresh-start.md).

What shipped:
- **Protocol 2.4** (`packages/platform-adapter` 2.4.0):
  - `GHA_START.config.best?: number | null`. A number is the player's best for the game on the
    platform, as stored (the lowest for lower-is-better games). `null` means no recorded score
    yet. Absent means the platform does not know, so the game keeps its own value.
  - The adapter keeps `best` only as a finite number or `null` and drops anything else. Games read
    it from `config.best`, like the other start fields.
- **Bridge** (`lib/gha/bridge.ts`): `buildStartConfig` takes `best`. A number or `null` is
  passed on; `undefined` and non-finite numbers are left out.
- **Game player** (`components/game/game-player.tsx`, `lib/leaderboard/best.ts`,
  `lib/leaderboard/server-best.ts`):
  - Before `GHA_START`, solo runs read the player's all-time entry,
    `leaderboards/{gameId}/boards/all/entries/{uid}`, side by side with the character. The read
    waits at most 1.5 s.
  - The result: the entry's score; `null` when nobody is signed in once the auth state is known,
    or there is no entry; left out when Firebase is off, the read fails or it times out.
  - Online rounds leave `best` out, since they are not ranked.
  - The toolbar's best before a run is a live view of the same entry. The browser library is the
    fallback only while the account loads, when Firebase is off or when the read fails.
  - After a run, "Personal best!" comes from `finishSession`: `boards.all.improved` with a
    previous best. A first score, a rejected run and a flagged run are not personal bests. Runs
    not registered with the server (Firebase off, sign-in failed) keep the browser's answer.
- **`finishSession`** adds `previous` to each board of its `recorded` result: the player's best on
  that board before the run, `null` for a first score. The change is backward compatible; for
  servers without it the web app reads `previousRank !== null`, which means the same.
- **Browser reset** (`lib/library.ts`): `BEST_EPOCH = '2026-11-07'`. A browser with another stored
  epoch clears its best scores once (favorites and recently played stay), including the old
  per-game `ayvago:best:<slug>` keys, and stores the epoch.
- **Reset workflow** (`.github/workflows/reset-progress.yml`, "Reset progress", manual):
  - Inputs: `confirm` must be exactly `RESET ALL PROGRESS` (checked first, for dry runs too);
    `dry_run` defaults to true.
  - It authenticates like `deploy-functions.yml` (the secret goes to a temporary key file used by
    `GOOGLE_APPLICATION_CREDENTIALS`, removed on exit) and runs
    `firebase/functions/scripts/reset-progress.mjs` with `firebase-admin` from the functions
    package. The selection and delete logic is in `reset-progress-lib.mjs`.
  - The backup is written before anything is deleted (nothing is deleted when that fails) and is
    uploaded as an artifact kept for 90 days. It is one JSON file with Timestamps as ISO strings,
    holding:
    - every document under `leaderboards/**` (boards, entries, season archives);
    - `users/*/stats/*` and `users/*/progress/*`;
    - `xp` and `level` of `users/*`;
    - the `best` map of `users/*/library/state`;
    - `sessions/*`.
  - Then it deletes:
    - `leaderboards` with `recursiveDelete`;
    - the stats and progress documents, found with collection-group queries and limited to
      `users/{uid}/…`;
    - `xp` and `level` with `FieldValue.delete()`;
    - the library's `best` map, set to `{}`;
    - `sessions` with `recursiveDelete`.
  - It keeps the rest of each profile, favorites and recently played, votes, `games/*` counters,
    rankings, rooms and tables, usernames, roles and bans.
  - It logs the counts per category, also in the job summary, and exits non-zero on any error.

Deviations from the brief:
- **Source of the server best.** The brief preferred `users/{uid}/stats/{gameId}.bestScore`, but
  the stats document has no best (`plays`, `playSeconds`, `lastPlayedAt` only). The all-time
  leaderboard entry is the server's best already: only `finishSession` and the admin review write
  it, the guest merge moves it, and account deletion and bans remove it. It is public, so no new
  field, function write or rule was needed.
- **The account library's bests are reset too.** The library sync makes the account copy win on
  every page load, so without this the old bests would come back right after the browser epoch
  cleared them. Favorites and recently played stay.
- **The script lives in `firebase/functions/scripts/`**, next to `set-admin.mjs`, so it uses the
  functions package's `firebase-admin` and is never deployed. `@ayvago/firebase` gained
  `firebase-admin` (same version) as a dev dependency, so the emulator test can seed with it, and
  `allowJs` so the test can import the checked JavaScript module.

Tests:
- adapter (23, 4 new): `best` passed on as a number, `0` and `null`; left out when absent or
  malformed; standalone has no config;
- bridge (4 new): `best` as a number, `0`, `null`, left out when unknown or not finite, and in
  online matches;
- `best.test.ts` (9): the entry parser, `bestForStart` (stored best, `null` without a uid or an
  entry, unknown when Firebase is off, the read fails or it times out at 1.5 s) and
  `isPersonalBest`, with the fallback for older servers;
- `library.test.ts` (4): the epoch clears bests once, keeps favorites and recently played and the
  legacy keys go too; a later epoch resets again;
- Firestore emulator:
  - `finishSession` returns `previous` (`null` for a first score, the old best otherwise);
  - reset (4): a dry run changes nothing and its backup holds every category with ISO times; the
    real run removes exactly the listed data and keeps profiles, votes, favorites, counters,
    rankings, usernames and same-named collections outside `users/`; nothing is deleted when the
    backup fails; an empty database is fine;
- the reset command line against the emulator: usage and refusal without the exact phrase, a dry
  run and a real run with the job summary;
- in the browser (`next dev` on the emulators, the fixture game, Playwright):
  - the first `GHA_START` carries `best: null`;
  - a first score and a worse one show no personal best, and a better one shows "Personal best!"
    ("Kişisel rekor!");
  - after a reload the toolbar shows the server best and `GHA_START` carries it;
  - the toolbar was checked in minimal light and dark, cartoon and arcade, on desktop and on a
    phone.

Owner steps: grant the deploy account Firestore data access, merge, merge the studio's protocol
2.4 PR, then run the reset (dry run first). See the [setup doc](../setup/phase-5.md#513-fresh-start-progress-reset-and-server-synced-bests).

Still open:
- The studio adopts protocol 2.4: its `src/core/storage.ts` uses `config.best` when present (and
  `null` as "no best yet") instead of its own `localStorage` value.
- Pending score flags are not reset; reject or review them before the reset, or an approval
  afterwards puts a pre-reset score on the new boards.
- A tab left open during the reset can write its old library bests back to the account copy; they
  show only in the profile's list of bests.

## 5.14 One sound switch ✅

The owner reported that turning the sound off in a game's own menu left the toolbar's sound
button showing sound on, so the two buttons disagreed. Until now the game had two independent
switches (its own, kept in the browser, and the platform's), and the platform never learned
about the game's.

What shipped (protocol 2.5, adapter 2.5.0):
- **Adapter:** `reportMute(muted)` sends `GHA_MUTE_STATE { muted }` to the platform. Standalone
  it does nothing.
- **Bridge and player:** `GHA_MUTE_STATE` is parsed (booleans only) and sets the toolbar's sound
  button without sending anything back, so the two sides cannot loop.
- **Studio games** (selchook/retrophile-games): one switch. The toolbar's `GHA_MUTE` now sets the
  game's own switch (and its menu icon updates), and the game reports its switch after the
  handshake and on every change.

Tests: adapter (`reportMute` posts `GHA_MUTE_STATE` to the platform origin only) and bridge
(valid and malformed `GHA_MUTE_STATE`). Older games keep working: they never send the message.

Still open: the platform does not remember the sound choice between visits; the game's own
switch (kept in the game's browser storage) is what carries over.

## 5.15 Difficulty: easy runs are practice ✅ code

Studio games are getting an optional two-level difficulty, Easy and Normal, chosen on the game's
own menu. Normal is the default; online matches always play on Normal. Decided with the owner:
- leaderboards stay Normal-only;
- Easy runs are practice: recorded for play stats and XP, never on a leaderboard, and they earn
  reduced XP.

Decision record: [ADR 0018](../adr/0018-difficulty-easy-is-practice.md).

What shipped:
- **Protocol 2.6** (`packages/platform-adapter` 2.6.0, earlier commits of this branch):
  `GameResult.difficulty?: 'easy' | 'normal'`; `endGame` sends `difficulty` in `GHA_END` only
  when it is one of the two. Older games send nothing, which means Normal.
- **Bridge** (`lib/gha/bridge.ts`): the `end` message carries `difficulty`. `'easy'` gives
  `'easy'`; anything else, or nothing, gives `'normal'`. The `Difficulty` type is exported.
- **Game player** (`components/game/game-player.tsx`, `lib/leaderboard/session.ts`):
  - an Easy run calls `finishSession` with `practice: true` (`Run.finish(score, { continues,
    practice })`; normal runs send no `practice` field, so their request is unchanged);
  - the toolbar shows "Easy mode: not ranked" ("Kolay mod: sıralamaya girmez",
    `game.runPractice`) in the run-note area after an Easy run, in place of the rank note, from
    the moment the run ends and whatever the server answers;
  - an Easy run is never marked "Personal best!", and it is not written to the browser's local
    best (the fallback when the server cannot answer);
  - the XP, level and achievement notes and the header chip follow a practice run's `progress`
    like a ranked run's; leaderboard views are not refreshed, since no board changed.
- **`finishSession`** (`firebase/functions/src/sessions.ts`, `progress.ts`):
  - accepts an optional boolean `practice`. Missing or `null` means `false`; any other
    non-boolean is refused with `invalid-argument` (`practice`) before the session is touched.
  - A practice run goes through exactly the same checks as a ranked run. When accepted, it
    skips `applyScore` (no board, entry or archive) and awards progress with
    `awardPracticeProgress` in a transaction of its own. Play stats (`countFinish`) count it as
    before.
  - It returns `{ status: 'practice', progress }`. Rejected and flagged practice runs return
    the usual `rejected` and `flagged`.
  - The session document records `practice: true`.
- **XP rules** (`packages/shared/src/progress.ts`): `XP_RULES.practiceRun = 5`. `applyRun` takes
  `practice` in its run facts: 5 XP for a run of at least 20 s, no first-play, personal-best or
  weekly top 10 bonus; it counts towards runs, games, categories and play time but never
  towards bests, the weekly top 10 or #1 (board facts passed with a practice run are ignored);
  the same daily caps apply.
- **Server best** (`GHA_START.config.best`, protocol 2.4) is unchanged: it is the all-time board
  entry, so it is Normal-only, which matches what games should compare a Normal run with.
- **Fixture game** (`tools/fixture-game`): an "End on Easy" button sends `GHA_END` with
  `difficulty: 'easy'`, for local end-to-end checks.

Result shape: a new `practice` status rather than `recorded` with `boards: null`. A `recorded`
result keeps non-null boards, so nothing that reads `boards.all` can break, and only callers
that send `practice: true` ever receive the new status. The web app's `RunResult` mirrors it.

Deviations from the brief:
- **Flagged practice runs are not queued for review.** They return `flagged`, keep their flags
  on the session and earn nothing, like any flagged run, but write no `scoreFlags` document:
  approving one in `/admin` would put an Easy score on the boards.
- **The first play of a game on Easy uses up its first-play bonus.** The run counts towards
  games (as asked), so the game joins the played list and a later Normal run is not a first
  play.
- **The practice note replaces the rank, flag and too-short notes** for an Easy run, so the
  phone toolbar keeps one note.

Tests:
- `progress.test.ts` (4 new): 5 XP and no bonuses for practice (and 0 under 20 s); a first
  practice run counts runs, games, categories and play time and unlocks `first-run`; board facts
  passed with a practice run never count towards `best-10`, `top-10` or `champion`; the daily
  caps apply;
- bridge (1 new): `difficulty: 'easy'` is read, `'normal'`, missing and malformed values give
  `'normal'`; the existing `GHA_END` test expects `difficulty: 'normal'`;
- Firestore emulator (4 new): a practice run writes no board or entry, counts in the play stats
  and earns 5 XP (35 with `first-run`), then 5, then 0 under 20 s; it does not count as a
  personal best and leaves the ranked best and the next ranked comparison alone; a too-short one
  is rejected and a flagged one earns nothing and writes no `scoreFlags` document; malformed
  `practice` (`'yes'`, `1`, `0`, `{}`, `'true'`) is refused without closing the session, while
  `false` and `null` mean a normal run;
- in the browser (`next dev` on the emulators, the fixture game, Playwright): an Easy run shows
  "Easy mode: not ranked" / "Kolay mod: sıralamaya girmez", no personal best and +XP notes, and
  the leaderboard stays empty; a Normal run afterwards ranks as before. Checked in minimal light
  and dark, cartoon and arcade, on desktop and on a phone.

Owner steps: none beyond merging. See the [setup doc](../setup/phase-5.md#515-difficulty-easy-runs-are-practice).

Still open:
- The studio adopts adapter 2.6 and adds the Easy / Normal choice to its games' menus; until
  then every run is Normal.
- The profile shows no separate count of practice runs; sessions carry `practice: true` if one
  is wanted later.

## 5.16 Players and plays report ✅ code

The owner asked for a report they can open whenever they want: the players who have played so
far, registered and guest, and which game each of them played how many times. It lives in the
admin panel (`/{locale}/admin`, the `admin` claim), is computed when the admin presses a button,
and nothing runs on a schedule.

What shipped:
- **`getPlayReport`** (callable, admin claim; `firebase/functions/src/reports.ts`, 300 s timeout,
  512 MiB): read-only, no input. It reads with the Admin SDK and returns a `PlayReport`
  (`packages/shared/src/play-report.ts`):
  - `generatedAt`; `statsSince` = `STATS_SINCE` (`'2026-11-07'`, the day the slice 5.13 reset
    deleted every `users/*/stats/*`); `allTimeSince`, the earliest day in `games/*/daily`;
  - `summary` per player kind (google, registered, guest, unknown): profiles in total, players
    with at least one stats document, plays and play time;
  - `games`: per game, the all-time sums of `games/{gameId}/daily` (finished runs, starts, play
    time) and, since `statsSince`, plays, play time, plays and distinct players per kind;
  - `players`: at most 500 (most plays first; ties: the one who played last first), each with
    username, a five-character uid suffix (`tag`, to tell same-named guests apart), kind, plays,
    play time, last played and plays per game; `playerCount` and `truncated` count the rest.
    No uid, e-mail address or provider data leaves the function.
- **Player kinds** match the Progress report workflow (`firebase/functions/scripts/progress-report.mjs`):
  `isGuest` on the profile makes a guest; a non-guest profile whose Firebase Auth user lists
  `google.com` is "google", other non-guest profiles are "registered"; stats without a profile
  are "unknown".
- **Reads per run** (P players with stats, R non-guest profiles, S stats documents, D daily
  documents): one `count()` of guest profiles (1 read per 1000), R reads for the non-guest
  profiles (two fields), S for `collectionGroup('stats')`, up to P for the other players'
  profiles (`getAll`, 300 per call, two fields), D for `collectionGroup('daily')`, and R / 100
  Auth `getUsers` calls. A few hundred players cost a few thousand reads, well under a cent.
  Collection-group results outside `users/{uid}/stats` and `games/{gameId}/daily` are skipped.
- **Aggregation** is the pure `buildPlayReport` in `packages/shared`, so it is unit-tested
  without Firebase.
- **Admin panel** (`components/admin/play-report.tsx`): a **Players and plays** tab with
  **Run report** ("Running…" and a hint while it works, **Run again** afterwards with the time
  it was generated), a line that says per-player numbers start on the fresh start date while the
  all-time columns go back to the first recorded day, a note on the four kinds, then three
  tables: summary by kind (with a total row), per game (game titles from the catalog, also for
  games no longer live; "All time" and "Since …" column groups) and per player (a `<details>`
  list of "Game × plays" for players with more than one game). Per game and per player have
  **Download CSV** (`lib/admin/csv.ts`, built in the browser: UTF-8 with a byte order mark,
  RFC 4180 quoting, cells that start like a formula get a leading apostrophe; headers and kind
  names in the UI language; play time in seconds, last played in UTC ISO).
- Text in `en.json` and `tr.json` (`admin.tabs.report`, `admin.report.*`).

Deviations from the brief:
- **Profiles in total** come from a `count()` of guest profiles plus the list of non-guest
  profiles, instead of reading every profile: guests are the large group and only need a count.
  The `getAll` profile reads are kept for players with stats who are not among the non-guest
  profiles (guests and unknown players).
- **`statsSince` is a constant**, not the earliest `lastPlayedAt`: `lastPlayedAt` is the latest
  run per player and game, so the earliest of them is not where the stats begin. The reset wrote
  no marker document.
- **App Check** is not required, like the other admin callables (`requireAdmin`).

Tests:
- shared `play-report.test.ts` (6): range labels, the summary per kind, per-game all-time sums
  and recent plays and players per kind (a game with only old daily counters included), the
  player order, tags and no full uid in the output, the cap with `truncated`, malformed counts;
- web `lib/admin/play-report.test.ts` (4): CSV quoting and formula guard, hours and minutes,
  per-game and per-player CSV rows;
- Firestore and Auth emulator `firebase/tests/play-report.test.ts` (3): signed-out, guest and
  registered non-admin callers are refused (`signed-out`, `admin-only`); with a Google admin, a
  Google player and a guest who play real runs through `startSession` / `finishSession`, an
  e-mail/password player and a profile-less uid with seeded stats, an idle guest, daily
  counters and decoy `stats` / `daily` collections elsewhere, the summary, per-game and
  per-player numbers are exact and no uid or e-mail address is in the result; an empty project
  gives empty lists;
- in the browser (`next dev` on the emulators, 18 seeded profiles, Playwright): run, loading
  state, tables, expanded game list and both CSV downloads; checked in minimal light and dark,
  cartoon and arcade, English and Turkish, at 1366×900, Pixel 7 and 360×780. On phones the
  tables scroll sideways inside the card, like the panel's Games table.

Follow-up (the first production run failed with only the generic message):
- `getPlayReport` now logs the error and returns its reason in the `internal` error
  (`play-report: …`, with the original code in `details`); admins are the only callers, so the
  reason is safe to show. The panel shows the code and message under the failure text
  (`admin.report.failedDetail`), so the next failure can be fixed without opening the logs.

Owner steps: none beyond merging; the functions deploy publishes `getPlayReport`. See the
[setup doc](../setup/phase-5.md#516-players-and-plays-report).

Still open:
- Per-player numbers start at the fresh start (2026-11-07); runs before it survive only in the
  per-game all-time columns, without a split by player kind.
- The per-player table and its CSV stop at 500 players; past that the summary still counts
  everyone and the report says how many were left out.
- Guests inactive for 30 days are deleted with their stats by `cleanupGuests`, so they drop out
  of the per-player numbers (the per-game all-time columns keep their runs).

## 5.17 Spotlight carousel: trending today ✅ code

The owner asked for the home page's Spotlight ("Öne çıkanlar") to show the top three games
trending that day, as a carousel the player can swipe and that also moves on by itself. Until
now the spotlight was the editors' `featured` games: one large card and two side tiles.

What shipped:
- **`todayScore`** (`packages/shared/src/ranking.ts`, [voting spec §4.3](../specs/voting.md#43-combined-scores)):
  finished runs in roughly the last 24 hours, lightly weighted by votes.
  - The daily counters (`games/{gameId}/daily/{YYYY-MM-DD}`) are per UTC day, so the window is
    today's runs plus the share of yesterday's still inside it, assuming yesterday's runs were
    spread evenly: `plays = today.finished + yesterday.finished × (1 − hoursElapsedTodayUTC / 24)`.
  - Vote weight: `0.5 + 0.5 × (likes + 1) / (likes + dislikes + 2)` (the like ratio with one
    like and one dislike of prior): 0.75 without votes, between 0.5 and 1 otherwise. A disliked
    game needs clearly more plays to lead, but plays decide.
  - `todayScore = plays × voteWeight`; 0 without runs in the window. Missing or malformed
    counters count as 0.
- **`recomputeRankings`** (hourly, `firebase/functions/src/rankings.ts`) computes it from the
  daily documents it already reads and writes it to `rankings/catalog`
  (`games.{gameId}.todayScore`) and to `games/{gameId}`. Being hourly, the spotlight follows the
  day; the web reads the rankings document with ISR (revalidate 3600 s), so a change shows
  within about two hours at most.
- **Web:** `parseRankings` and `CatalogRankings` read `todayScore`; documents written before
  this slice parse with 0. `rankGames` accepts `todayScore` too.
- **Picking the three games** (`apps/web/lib/catalog/spotlight.ts`, `pickSpotlight`): live games
  by `todayScore` (> 0), best first; then live games by the weekly `trendScore` (> 0); then the
  featured games; then the catalog in order. Ties keep catalog order, a game never appears twice
  and only live games are picked. Without rankings (local builds, previews, a failed read) it
  starts at the featured games, which is what the spotlight showed before.
- **Carousel** (`components/catalog/spotlight-carousel.tsx` + CSS module; the home page stays a
  server component that passes plain data):
  - One full-width slide per game in the style of the old lead card: hero cover, title,
    description (three lines, four on wide screens), category tags and a badge: "#1 Trending
    today" / "#1 Bugün trend" for today's games, "Popular this week" / "Bu hafta popüler" for the
    weekly fill, "Featured" / "Öne çıkan" for the featured and catalog fill. The whole slide links
    to the game. When the carousel is 720 px or wider the cover and the text sit side by side
    with a "Play" button; on phones they are stacked.
  - A native horizontal scroll track with `scroll-snap-type: x mandatory` (and
    `scroll-snap-stop: always`), so touch swipes, trackpads and shift+wheel move it one slide at a
    time. Prev / next buttons over the edges (hidden below 640 px) and dot buttons that show and
    set the current slide; the current slide follows the scroll position.
  - **Auto-advance** every 5 s, looping back to the first, with smooth scrolling. It pauses
    while a mouse pointer is over it, while it has keyboard focus (`:focus-visible`, so a mouse
    click on a dot is only a hold), for 8 s after the last touch, swipe, wheel or click on it,
    and while the tab is hidden. With `prefers-reduced-motion: reduce` it never advances and
    jumps without smooth scrolling.
  - Accessibility: `role="region"` with `aria-roledescription` "carousel" / "atlıkarınca",
    labelled by the "Spotlight" heading; slides are `role="group"` with
    `aria-roledescription` "slide" / "slayt" and "1 / 3" labels; dots are buttons with
    "Show 1 of 3: Jetpack Rush" labels and `aria-current`; ←, →, Home and End on the focused
    carousel change slides (a focused slide hands focus to the new slide); the track is
    `aria-live="off"` while it advances by itself and `polite` otherwise; no focus traps.
  - Every slide has the height of the tallest, so nothing moves while it slides; measured CLS
    is 0 on a 360 px phone.
  - Themes: semantic tokens; the arcade theme keeps the portal-card look of the old spotlight
    (thick ink border, hard shadow, lift on hover; the track leaves room so the lift and shadow
    are not clipped).
- Text in `en.json` and `tr.json`: `home.spotlightToday`, `home.spotlightWeek`,
  `home.spotlightFeatured` and the `carousel.*` labels. A `PauseIcon` joined `components/icons.tsx`.

Deviations from the brief:
- **A stop / start button** sits at the end of the dot row (WCAG 2.2.2: content that moves by
  itself for more than 5 s needs a way to stop it, and hover pausing does not help on phones).
  It is hidden under reduced motion, where nothing moves.
- **Only live games are picked**, also from the featured list and the catalog fill: a
  coming-soon game cannot be played from the spotlight. Every catalog game is live today.
- **The weekly fill has its own badge** ("Popular this week", without a number) rather than the
  neutral one, so "#2" never sits on a game that is not second today.
- The two side tiles of the old spotlight are gone: the carousel's three slides replace them.

Tests:
- shared `ranking.test.ts` (4 new): the 24-hour window at 00:00, 06:00, 18:00 and just before
  midnight UTC; 0 without runs whatever the votes; the vote weight orders liked, unvoted and
  disliked games but twice the plays still win; malformed counters;
- web `lib/catalog/spotlight.test.ts` (7): today's order, ties in catalog order, the weekly,
  featured and catalog fills, no duplicates, zero scores, unknown ids and coming-soon games
  ignored, missing rankings, small catalogs; `catalog.test.ts` (1 new): `parseRankings` with and
  without `todayScore` (double and integer values, old documents, no document);
- Firestore emulator `votes.test.ts` (1 new, 1 extended): a real run gives a positive
  `todayScore`; seeded daily counters at 06:00 UTC give exactly
  `(10 + 40 × 0.75) × (0.5 + 0.5 × 3/4)` in `rankings/catalog` and on the game document, older
  days do not count, and a day later only yesterday's share is left;
- in the browser (`next dev` on the Firestore emulator with a seeded `rankings/catalog`, local
  covers, Playwright): minimal light and dark, cartoon and arcade, English and Turkish, at
  1366×900, 390×844 and 360×780; auto-advance moves to the next slide after 5 s and loops,
  hover, keyboard focus, the stop button and a hidden tab hold it, a click or a touch swipe
  holds it for 8 s, a swipe or a `scrollLeft` change updates the dots, arrows, dots and keys
  move it, and under reduced motion nothing moves and buttons jump; the weekly and featured
  badges and the no-rankings fallback checked too. No console errors, no horizontal overflow.

Owner steps: none beyond merging; the functions deploy publishes the new `recomputeRankings`.
See the [setup doc](../setup/phase-5.md#517-spotlight-carousel-trending-today).

Still open:
- Until the first hourly run after the deploy, `rankings/catalog` has no `todayScore`, so the
  spotlight shows this week's trend and the featured games.
- The daily counters are UTC days, so "today" is an estimate of the last 24 hours, not the
  player's calendar day.
- The spec's preview videos and the "Hot" badge are still not built.

## 5.18 A lobby for table games (Okey first) ✅ code

The owner asked for a lobby for Okey ("critical update"):
- in the lobby a player can invite the players who are online to the game;
- the invited player gets a notification;
- a player browsing the lobby can sit at any table.

Design and reasons: [ADR 0019](../adr/0019-table-lobby-presence-invites.md); behaviour:
[multiplayer spec §7b](../specs/multiplayer.md#7b-the-lobby-of-a-table-game).

What shipped:
- **Lobby page** `/{locale}/games/{slug}/lobby` for every live table game (`players.max > 2`,
  generated for Okey), `noindex`:
  - `components/lobby/lobby-page.tsx`, `lobby-view.tsx`, `online-players.tsx`,
    `player-face.tsx` and `lobby.module.css`;
  - the game page's table card now leads to the lobby ("Go to the lobby") and keeps
    "Open a private table";
  - the table page has a "Lobby" link.
- **Public tables:**
  - `tables/{code}/visibility` (`public` | `private`, missing = private);
  - tables opened from the lobby are public, "Open a private table" stays private;
  - the host switches it on the table page ("Show this table in the lobby").
- **Table list:**
  - a new Realtime Database trigger, **`syncLobbyTable`** (`firebase/functions/src/lobby.ts`),
    keeps `lobby/{gameId}/tables/{code}`: a uid-free summary of every public open or playing
    table, built from the table as it is now and written only when what the lobby shows changes;
  - the lobby lists open tables with free seats first (the fullest first), then full ones, then
    tables in play;
  - it hides tables older than two hours and tables nobody has open, except the player's own;
  - **Sit down** goes through the existing join path.
- **Presence:**
  - `presence/lobbies/{gameId}/{uid}`, written by the lobby page (`lobby`) and the table page
    (`table`, then `playing`), removed on disconnect (`lib/lobby/lobby.ts`, `use-presence.ts`);
  - the online list shows character or initial avatar, name, level and state, this player first
    marked "you".
- **Invites:**
  - `invites/{toUid}/{fromUid}` with the sender's quota tick in `inviteQuota/{uid}` (five a
    minute), sent in one multi-path write;
  - the sender follows the answer (`lib/lobby/outgoing.ts`): sending, invited, joining, declined,
    no answer after two minutes;
  - inviting without an open table opens a public one and goes there;
  - the table page lists the online players too while the table waits.
- **Notification** (`components/lobby/invite-center.tsx` in the top bar, on every page):
  - a bell with the number of open invites, and toasts with Join, Decline, close and the seconds
    left;
  - outside a game round the toast is an alert dialog with a soft Web Audio chime and focus on
    Join (Escape closes it into the bell and returns focus);
  - during a round or while typing it is a compact silent dialog, announced politely;
  - in a fullscreen game it shows inside the fullscreen element;
  - it listens only for 12 hours after the player was last in a lobby or at a table.
- **Do not disturb:**
  - profile settings → **Table invites** (`users/{uid}.invitesOff`, Firestore rules updated);
  - mirrored as `dnd` into presence, where the rules refuse invites.
- **Cleanup:** `cleanupRooms` also removes lobby entries of old tables, invites older than 20
  minutes and old quotas (`deleteStaleLobbyData`; `deleteOldTables` removes the table's lobby
  entry).
- **Messages:** new `lobby` and `invites` namespaces, plus keys in `table` and `profile`, in
  `en.json` and `tr.json`. `BellIcon` and `BotIcon` joined `components/icons.tsx`.
- **Shared code:** `packages/shared/src/lobby.ts`:
  - the summary builder used by the trigger;
  - readers for lobby entries, presence and invites;
  - the invite quota step and the constants.

Decisions and deviations from the brief:
- **Invite id.** The invite's key is the sender's uid (`invites/{toUid}/{fromUid}`), not a
  random id: it makes "one pending invite per pair" a rule, not a client promise.
- **Who can be invited.** Only players present in the game's lobby or at one of its tables; the
  rules check their presence. Site-wide presence is left for later.
- **During a game round** the invite shows as a compact, silent toast that does not take the focus
  (not hidden): the invite expires in two minutes.
- **Local development.** The Functions emulator fires database triggers only in `us-central1`.
  - `syncLobbyTable` moves there only inside the emulator, and only with
    `AYVAGO_EMULATOR_DB_TRIGGERS=1` in `firebase/functions/.env.local` (git-ignored, read only by
    the emulator). Without it the local lobby list stays empty.
  - Deploys always use europe-west1.
  - The default test run leaves the trigger off. Its burst of table writes made the emulator fail
    to start function workers ("Failed to load function"), which would make the deploy workflows
    flaky.

Tests:
- shared `lobby.test.ts` (10): the summary has no uids and leaves out private, closed, old-style
  and malformed tables; seats as an object or an array; presence and invite readers; invite
  expiry; the quota counts five a window and starts a new one after a minute;
- web `lib/lobby/lobby-data.test.ts` (7): seat counts and "can sit"; table order and the hidden
  old, abandoned and own tables; player order; minutes; the sender's invite status and when a
  new invite is allowed. `table-data.test.ts` (2 new): visibility (missing = private) and the
  seated uids;
- RTDB emulator `firebase/tests/lobby.test.ts` (20; 19 in the default run):
  - visibility for the host only;
  - the lobby list readable, never writable by clients;
  - presence own-entry only, field validation and reading;
  - invites: sending to a lobby player from one's own open table; refused without the quota
    tick, as someone else, to oneself, to players outside the lobby, with `dnd` or already
    seated, to started, missing or other games' tables, with bad fields or an answer;
  - one pending invite per pair until it is answered or expires;
  - reading, answering once and deleting;
  - the quota: five a minute, no early reset, no skipped counts, no deletion, a new window after
    a minute, owner-only;
  - `syncLobbyTable` called directly (set, follow, unchanged, removed, private, out-of-order
    events);
  - the real trigger in the Functions emulator: opt-in (the `.env.local` line and the same
    variable for the test run, `lobby.test.ts` alone). It passes, with 17 passed and the 3 direct
    tests skipped, because they would race the live trigger;
  - `deleteOldTables` with the lobby entry, and `deleteStaleLobbyData`;
- Firestore emulator (1 new): `invitesOff` is a boolean the owner sets;
- message test: `en` and `tr` have the same keys;
- full run: shared 93, web 117, themes 16, adapter 25, firebase 152 passed and 1 skipped (the
  opt-in trigger test);
- in the browser (`next start` built with `NEXT_PUBLIC_FIREBASE_EMULATORS=1` on the emulators,
  with the real trigger opted in, seeded tables and presence, Playwright):
  - player A (desktop) invites player B (phone): A's public table opens and A moves there;
  - B gets the alert-dialog toast with focus on Join, joins, and sits at A's table;
  - player C (desktop, Turkish, arcade) sits at A's free seat from the lobby list;
  - player D gets an invite, closes the toast with Escape, declines from the bell, and A sees
    "Declined";
  - with a game round on screen, the toast is a quiet dialog that keeps the focus where it was,
    the live region announces it, and Join still works;
  - screenshots: lobby in minimal light and dark, cartoon and arcade, English and Turkish, on a
    1366×900 desktop and a Pixel 7. No horizontal overflow, and no console errors besides blocked
    external cover images.

Owner steps: the first deploy of an event-triggered function may need three IAM bindings,
granted once. See the [setup doc](../setup/phase-5.md#518-a-lobby-for-table-games-okey-first).

Still open:
- The lobby is per game and the notifier listens only after a lobby visit; site-wide presence,
  friends and web push are in ADR 0019 "Next".
- A player with two tabs on the same game shares one presence entry.

## 5.19 Quick play, table settings and host hand-over ✅ code

Step 2 of the lobby, approved by the owner:
- **Quick play:** one tap to a table that starts by itself.
- **Table settings:** chosen when a table opens.
- **Host hand-over:** another player takes over when the host is gone.

Design and reasons: [ADR 0020](../adr/0020-quick-play-settings-host-handover.md); behaviour and
the studio contract: [multiplayer spec §7c](../specs/multiplayer.md#7c-quick-play-table-settings-and-host-hand-over-protocol-27).

What shipped:
- **Quick play** (`lib/lobby/quick-play.ts`, `components/lobby/quick-play-button.tsx`) on the lobby
  and on the game page (the table card: "Quick play" next to "Go to the lobby"):
  - it tries the open public tables with a free seat, the most players first, then the oldest
    (`quickPlayOrder` in `lib/lobby/lobby-data.ts`);
  - otherwise it opens a public table with the default settings that starts by itself;
  - simultaneous players meet through the new pointer `quickPlay/{gameId}` `{ code, at }`, moved
    only by transaction; the player who loses the race sits at the winner's table and deletes
    their own.
- **Auto start** (`tables/{code}/startAt`):
  - a 20-second countdown on the table page for everyone, by the database's clock;
  - every new player leaves at least 10 s;
  - when it ends, the host's page fills the empty seats with bots and starts, in one transaction
    (`startTable`, `planStart`);
  - the host's "Start by itself" switch on public tables; "Start now with bots" starts earlier.
- **Table settings** (`tables/{code}/settings`, `packages/shared/src/tables.ts`):
  - hands 5 or 11, turn 15, 30 or 60 s, bots yes or no, defaults 5 / 30 s / yes;
  - chosen in an "Open a table" form in the lobby (with visibility, public by default) and on the
    new-table page (private by default);
  - the host changes them while the table is open (`components/game/table-settings.tsx`);
  - shown as tags in the lobby row and on the table page, and during the game;
  - with bots off the table hides "Add a bot" and starts only when every seat has a player.
- **Host hand-over:**
  - after the host's table presence has been gone for 15 s, the present seated player in the
    lowest seat takes `hostUid` with a compare-and-set transaction (`claimHost`, `handoverDelay`);
    each next player waits 5 s more;
  - everyone sees "You are the host now" or "X is the host now";
  - the host tag, the host's controls and the lobby summary follow `hostUid` instead of seat 0.
- **Protocol 2.7** (adapter 2.7.0):
  - `GHA_START.config.table` `{ settings, hostSeat }` for table games;
  - `GHA_HOST_CHANGE { hostSeat }` during a game;
  - adapter `multiplayer.table`, `multiplayer.hostSeat`, `multiplayer.onHostChange()`, and
    `isHost` follows the hand-over;
  - the web bridge (`lib/gha/bridge.ts`) builds and types them.
- **Lobby summary:** `syncLobbyTable` now also writes `settings` and `autoStart`, and names the
  host by `hostUid`.
- **Cleanup:** `cleanupRooms` also deletes quick-play pointers older than two hours.
- **Messages:** new keys in `table` (settings, countdown, hand-over notices, setup form) and
  `lobby` (quick play, the open-table form) in `en.json` and `tr.json`.

Decisions and deviations from the brief:
- **No new Cloud Function.** Quick play runs on the client with a transaction on a pointer, so
  the slice needs no deploy step beyond the usual workflows.
- **"Start now"** fills the empty seats with bots in one step (when bots are allowed), instead of
  requiring the host to add every bot first. "Add a bot" is still there.
- **A just-opened table counts as attended.** Quick play also tries a table opened in the last 15
  seconds whose opener is the only one seated, even before the opener's page has marked them
  present.
  - Without this, a second quick player a few seconds later did not see the first one's table
    (found in the browser test).
  - Fifteen seconds rather than a minute, so a table its opener closed at once is not handed to
    the next quick player.
- **The 15-second wait is a client convention.** The rules only check that the host is not
  present right now (ADR 0020).
- **Auto start only on public tables**, as the owner described: turning a table private turns the
  auto start off.

Tests:
- shared (3 new):
  - `tables.test.ts`: allowed values, and settings read field by field with defaults;
  - `lobby.test.ts`: the summary carries settings and `autoStart` and follows a hand-over.
- web (13 new):
  - `table-data.test.ts`: settings and `startAt` read, countdown seconds, the 10-second extension,
    the start plan (bots, new player, bots off), hand-over delays in seat order;
  - `lobby-data.test.ts`: quick-play order and filters, the fresh-table rule, the pointer reader;
  - `bridge.test.ts`: `config.table` for tables, a host seat outside the table falls back to 0,
    and no `table` in rooms and solo.
- adapter (4 new): settings and host seat, hand-over to this player and to another (and ignored
  junk), ignored in rooms and malformed configs, offline.
- RTDB emulator `firebase/tests/table-play.test.ts` (15):
  - settings: valid values only, host only, only while open; no bots at a table without bots,
    and bots off only together with freeing the bot seats;
  - `startAt`: host only, at most two minutes ahead, only while open, and the start removes it in
    the same write; also as a client transaction;
  - hand-over: allowed for a seated, present player when the host is gone, with the host rights
    following; refused while the host is present, for players who are away, strangers, other
    uids, closed tables, and the old host claiming back. Two players racing by transaction: one
    wins;
  - quick-play pointer: own open public table of that game only, `at` = server time, no extra
    fields, signed-in read, no delete; two players by transaction meet at the first one's table;
  - `syncLobbyTable` lists settings and auto start and the host after a hand-over.
- `lobby.test.ts`: `deleteStaleLobbyData` also removes old quick-play pointers.
- Full run: shared 96, web 130, themes 16, adapter 29, firebase 167 passed and 1 skipped (the
  opt-in live-trigger test).
- In the browser (`next start` with `NEXT_PUBLIC_FIREBASE_EMULATORS=1`, the live trigger opted
  in, Okey pointed at the fixture game with `AYVAGO_DEV_ENTRY_OVERRIDES`, Playwright recording
  every message the game frame receives):
  - **1 player:** quick play from the game page opens a table. The countdown shows 20, and the
    game starts after 20 s with three bots. `GHA_START.config.table` =
    `{ settings: { hands: 5, turnSeconds: 30, bots: true }, hostSeat: 0 }`.
  - **2 players at the same moment:** both land at the same table (2 players, 2 bots).
  - **3 players:** two at once and a third later all land at one table. A late player with 6 s
    left resets the countdown to 10 s, and the game starts with one bot.
  - **Settings:** a table opened from the lobby form with 11 hands, 60 s and players only shows
    "11 hands · 60 s per turn · No bots" in another player's lobby and on a Turkish guest's
    table page ("11 el · Hamle başına 60 sn · Botsuz").
  - **Hand-over while open:** after the host's browser closed, the next player became host after
    15 s with the host controls, and the third saw "X is the host now".
  - **Hand-over during a game:** after the host's browser closed, both other games received
    `GHA_PEER_LEAVE { seat: 0 }` and, 15 s later, `GHA_HOST_CHANGE { hostSeat: 1 }`.
  - **Screenshots:** game page, lobby with the open-table form, and table with the countdown, in
    minimal light and dark, cartoon and arcade, English and Turkish, on a 1366×900 desktop and a
    Pixel 7. No horizontal overflow, and no console errors besides blocked external images.

Owner steps: nothing on the platform. Merging deploys the web app, and the usual workflows
publish the rules and the updated `cleanupRooms`. Then merge the studio PR that copies adapter
2.7.0 ([setup](../setup/phase-5.md#519-quick-play-table-settings-and-host-hand-over)).

Still open:
- **Studio:** Okey reads `config.table` (hands, turn timer), takes over the bots on
  `GHA_HOST_CHANGE`, and plays a leaver's seat as a bot until they return.
- Spectating, site-wide presence, quick-chat and web push stay in ADR 0019 "Next".

## 5.20 Leave table ✅ code

The owner asked for a "Leave table" button: until now a player could only leave by closing the
tab. Casual tables only: no penalty and no statistics (ranked play is postponed).

Behaviour: [multiplayer spec §7d](../specs/multiplayer.md#7d-leave-table); the host marker is an
addendum to [ADR 0020](../adr/0020-quick-play-settings-host-handover.md#addendum-slice-520-a-host-who-leaves-on-purpose).

What shipped:
- **Button** "Leave table" / "Masadan ayrıl" in the table header next to the Lobby link, in every
  state (waiting, counting down, playing). It sits above the game, never over it, and reads the
  `--danger` token as an outline, so it is visible but quieter than the accent buttons.
- **Dialog** (`components/game/leave-table-dialog.tsx`): a native modal `<dialog>` labelled by its
  title and described by its text. The page behind is inert, so the focus stays inside; the focus
  starts on Stay; Escape, Stay or a click on the backdrop cancel and return the focus to the
  button. Four texts: a player at a waiting table, a host with others ("another player becomes
  the host"), a host alone ("the table closes") and a game ("A bot will play your seat for the
  others").
- **What leaving does** (`planLeave` in `lib/netcode/table-data.ts`, `leaveTable` in
  `lib/netcode/tables.ts`):
  - waiting table: the seat and the presence go in one update; then the game's lobby;
  - the host of a waiting table where nobody else is seated (bots do not count): `status:
    closed` and no countdown, so the table leaves the lobby and its link says it is closed;
  - the host with other players seated: `hostLeft` = the host's uid, written with the presence
    removal. The host decides in a transaction, so a player who sits down at that moment turns a
    "close" into a hand-over;
  - during a game: only the presence goes, so the others' games get `GHA_PEER_LEAVE` and the
    host's game plays the seat. The seat stays the leaver's, and the lobby keeps "Back to your
    table".
  - The page stops its table presence first without removing it, so the leave write removes it
    together with the seat or the marker. Others never see "host gone" without the marker.
  - The player goes to the lobby with `replace`, so Back does not sit them down again.
- **Fast hand-over:** `handoverDelay` returns 0 for the first present player (then 5 s steps)
  when `hostLeft` equals `hostUid`. The games hear `GHA_PEER_LEAVE` for the host's seat at once
  (no 4-second grace), before `GHA_HOST_CHANGE`. A host back at the table clears the marker, so
  a later drop waits 15 s again.
- **Lobby presence and invites:** the table page drops its `table` / `playing` presence when the
  leave starts, and the lobby page writes `lobby`. Pending invites the leaver sent for the table
  are taken back (`withdrawInvites` in `lib/lobby/outgoing.ts`), so the invitee's toast goes away;
  during a game none can be pending. Leaving a seat or closing the table also forgets the lobby's
  "your table" pointer.
- **Closed tables:** `joinTable` now reports a closed table before looking for the player's own
  seat, and the table page shows "This table is closed" when a table it watches closes.
- **Rules:** `tables/{code}/hostLeft` (see the spec). No other rule changed.
- **Messages:** `table.leave.*` in `en.json` and `tr.json`. **Icon:** `ExitIcon`.

Decisions and deviations from the brief:
- **The host's seat is freed too** when the host leaves a waiting table with others. For the
  moment between the leave and the take-over (under a second in the browser test) the lobby
  summary has no host, so `syncLobbyTable` drops the entry and lists it again after the hand-over.
- **A host alone during a game keeps the table** (`playing`, with bots). As for every player, the
  seat stays theirs. The lobby already hides tables nobody has open, and `cleanupRooms` removes it
  after two hours.
- **A player leaving during a game** still waits the 4-second grace before `GHA_PEER_LEAVE`, as
  for a closed tab. Only the host has a marker, because only the host's leave needs to be fast.
- No ADR of its own: the one new rule extends ADR 0020's hand-over, so it is an addendum there.

Tests:
- web (7 new, `table-data.test.ts`): the host marker counts only for the current host; leave
  plans for a player, during a game, a host with others (waiting and playing) and a host alone
  (bots do not count, an old marker is cleared); the hand-over delay after a host left (0, then
  5 s steps, none when the host is back); updates applied to a raw table as the database would.
- RTDB emulator `firebase/tests/table-leave.test.ts` (10): a player frees only their own seat
  and presence; during a game only the presence, and they can come back; players cannot close the
  table or write or clear the marker; a host alone closes the table and nobody can sit down
  there; the marker only from the host, equal to `hostUid` and with the presence gone, then the
  next player takes over; the host's transaction during a game; a new host's whole-table start
  transaction with an old marker passes, but nobody may point the marker elsewhere; refused on
  closed tables, cleared by the returning host; the host can sit down again before a take-over;
  `syncLobbyTable` keeps a table whose seat was freed and drops a closed one.
- Full run: shared 96, web 137, themes 16, adapter 29, firebase 177 passed and 1 skipped (the
  opt-in live-trigger test).
- In the browser (`next start` with `NEXT_PUBLIC_FIREBASE_EMULATORS=1`, the live trigger opted
  in, Okey pointed at the fixture game, Playwright recording every message the game frames
  receive), 28 checks passed with no console errors:
  - **Dialog:** labelled "Leave this table?", the focus starts on Stay, Tab stays in the dialog,
    Escape closes it and returns the focus to the button, and the player is still seated.
  - **A player leaves a waiting table:** they land in the lobby, the host's page shows the seat
    empty, and the lobby lists the table with the free seat.
  - **The host leaves with another player seated:** the other player is host 0.16–0.26 s later
    ("You are the host now", Start button), and the old host's seat is free.
  - **The host leaves alone:** the table leaves another player's lobby within seconds, and its
    link says "This table is closed."
  - **During a game (three players):** the button is visible above the game, and the dialog says
    "Leave the game?". After the leave, the host's game gets `GHA_PEER_LEAVE { seat: 1 }`, the
    leaver's lobby offers "Back to your table", and the table link brings them back to the running
    game (`GHA_PEER_JOIN { seat: 1 }`). Then the host leaves: the third player's game gets
    `GHA_PEER_LEAVE { seat: 0 }` and then `GHA_HOST_CHANGE { hostSeat: 1 }`, 0.18 s after the
    click.
  - Taking back pending invites was not exercised in the browser.
  - **Screenshots:** the button and the dialog (the host-alone and the game texts; the other two
    were checked by their mode in the test) in minimal light
    and dark, arcade and cartoon, English and Turkish, on a 1366×900 desktop and a Pixel 7, waiting
    and during a game. No horizontal overflow.

Owner steps: nothing to set up ([setup](../setup/phase-5.md#520-leave-table)). Merging deploys
the web app, and the rules workflow publishes the `hostLeft` rule.

Still open:
- Penalties and statistics for leaving, together with ranked play.
- A marker for players other than the host, if games want `GHA_PEER_LEAVE` without the 4-second
  grace when someone leaves on purpose.

## 5.21 Site-wide online status and recent players ✅ code

The owner asked to continue the lobby: players are online on the whole site, and every player
sees the people they played with ("Son oynadıkların") and can invite them when they are online.
Until now only players in a game's lobby or at its tables could be seen and invited.

Design and reasons: [ADR 0021](../adr/0021-site-presence-recent-players.md); behaviour:
[multiplayer spec §7e](../specs/multiplayer.md#7e-site-wide-presence-and-recent-players).

What shipped:
- **Site presence** `presence/site/{uid}` `{ name, character?, level?, state, gameId?, since, dnd? }`
  (`lib/presence/site.ts`, `use-site-presence.ts`, `packages/shared/src/presence.ts`):
  - states `online` (any page; with `gameId` on a game page), `lobby`, `table` (also a room
    before the match) and `playing` (table or room match, or a solo round);
  - pages claim their state (`useSiteActivity`): the game player, the room page, and the lobby
    and table pages through `useLobbyPresence`. The tab writes the busiest claim;
  - one entry per player: the last tab to write wins, a tab writes again when it comes to the
    front, and an open tab restores the entry when another tab's disconnect removed it;
  - `InviteCenter` (top bar, every page) keeps it: after the first tap, click, key or wheel on
    the page (lobby, table and room pages at once), and away after 10 minutes hidden
    (`goOffline`, except on lobby, table and room pages).
- **"Show me as online"** (profile settings, `users/{uid}.hideOnline`, on by default): off means
  no site entry and no lobby entry, so nobody sees or invites the player. The lobby and the
  recent lists tell the player they appear offline.
- **Recent players** `users/{uid}/recentPlayers/{otherUid}` in Firestore, newest 30
  (`firebase/functions/src/recent.ts`):
  - `syncLobbyTable` records the humans of a table when it turns `playing` (bots left out, guests
    included);
  - new trigger **`recordRoomPlayers`** (`onValueCreated('rooms/{code}/guestUid')`) records both
    players of a two-player room;
  - each event is counted once (`lastMatch`), and the list is trimmed to 30;
  - `deleteMyData` and guest cleanup remove the player from every other list (collection-group
    query on `uid`, with a single-field index exemption in `firestore.indexes.json`);
    `mergeGuestAccount` moves a guest's list to the account; **Download my data** includes it.
- **UI** (`components/lobby/recent-players.tsx`):
  - a **Recent players** panel in the lobby under "Online now" (the newest 6);
  - a **Recent players** card on the profile (8, "Show all" up to 30, `components/account/recent-section.tsx`);
  - each row: character or initial avatar, name, "Okey · 4 times · 2 h ago", an online dot with
    the state ("Playing · Okey"), and Invite / "Not taking invites" / "At your table". Presence is
    read with one listener per row on screen.
- **Invites to anyone online:**
  - the rules accept a recipient with a lobby entry for the game **or** a site entry, and neither
    entry with `dnd`. Everything else from 5.18 stays (one pending invite per pair, a seated sender
    at an open table, five a minute, two minutes to answer);
  - Invite in the lobby works as for lobby players;
  - Invite on the profile uses the player's open table of the shared table game, or opens a
    public one, and goes there. Recent players from room games show their status only;
  - the notifier listens whenever the tab holds the player's presence, which replaces the
    12-hour lobby gate (`markLobbyVisit` and `recentLobbyVisit` are gone).
- **Messages:** new `presence` namespace; `profile.onlineTitle`, `onlineToggle`, `onlineHint`;
  `profile.invitesToggle` now reads "Let other players invite me to their table" (en and tr).

Decisions and deviations from the brief:
- **Hidden writes nothing** rather than a hidden flag: a flagged entry would still show the name
  and state to anyone with the uid. The switch also hides the player from game lobbies, so "off"
  means invisible everywhere except the seats they take.
- **Firestore for recent players**, not an RTDB index: private per player, ordered reads with a
  limit, deleted with the account, included in the export (ADR 0021).
- **Multiple tabs: the last write wins**, not the busiest across tabs. Per-tab keys would make
  `dnd` impossible to check in the rules.
- **No "N online" count:** it needs a list read of every visitor or a counter on every presence
  change.
- **Invites from the lobby while the player's remembered table is in play** stay off, as for the
  online list (5.18 behaviour). The profile can still invite, by opening a new table.

Tests:
- shared `presence.test.ts` (8): state order, presence reader and writer, table start and room
  matches (bots out, two people needed), pairs, the stored entry reader;
- web `lib/presence/recent-data.test.ts` (2): "x ago" units, and when Invite is offered;
- RTDB and Firestore emulator `firebase/tests/presence.test.ts` (16; 14 in the default run):
  - site presence: own entry only, every field validated, no extra field (a `hidden` flag is
    refused), one uid readable by signed-in players, the list and the parent not readable;
  - invites: allowed to a site-present player outside any lobby; refused to hidden (no entry),
    `dnd` (also when only the site entry has it) and seated players, from strangers, to started
    tables, and a second pending one;
  - `recentPlayers`: owner reads, nobody else; no client writes (owner included); `hideOnline` is
    a boolean the owner sets;
  - the handlers called directly: table start (bots left out, guests in, counted once per match,
    again for a new table), a single player with bots records nothing, room join, the cap at 30
    (the oldest goes), removal on account deletion and the guest merge;
  - the live triggers (`syncLobbyTable` on a table start, `recordRoomPlayers` on a room join) in
    the opt-in run: `presence.test.ts` and `lobby.test.ts` with `AYVAGO_EMULATOR_DB_TRIGGERS=1`,
    28 passed and 8 skipped (the direct tests, which would race the live trigger);
- full run: shared 104, web 132, themes 16, adapter 29, firebase 181 passed and 3 skipped (the
  opt-in live-trigger tests);
- in the browser (`next start` built with `NEXT_PUBLIC_FIREBASE_EMULATORS=1`, the live triggers
  opted in, Playwright, two guests):
  - A (desktop) invites B (phone) from the lobby; they start a table. Both then see each other
    under Recent players (written by the trigger);
  - B opens the home page only and presses a key. Their entry turns `online`, A's profile shows B
    online with Invite, and A invites. B gets the alert-dialog toast on the home page, joins and
    sits at A's new table;
  - B turns "Show me as online" off. B's entry is removed, A sees B offline with no Invite, B is
    not in the lobby list, and the lobby tells B they appear offline;
  - with the switch on again, B gets an invite on the Turkish home page (arcade, desktop) and
    declines it;
  - screenshots: lobby and profile in minimal light and dark and arcade light and dark, English
    and Turkish, on a 1366×900 desktop and a 412 px phone; the toast on the home page. No
    horizontal overflow and no console errors.

Owner steps: none beyond the usual workflows; an optional check after the deploy. See the
[setup doc](../setup/phase-5.md#521-site-wide-online-status-and-recent-players).

Still open:
- The table page lists only lobby players, so an invite sent from the profile to a site-only
  player shows no "Invited / Declined" status there (the player appearing in a seat is the
  answer). Adding recent players to the table page touches `table-view.tsx`, left for after the
  leave-table change.
- Friends, invites to two-player rooms, web push and an "N online" count (ADR 0021 "Next").

## 5.22 Play report counts starts, online matches and abandoned runs ✅ code

The owner noticed that the report's per-player section barely changed. Production (Progress
report workflow, last 4 days): 126 score sessions, 56 `finished` and 70 still `open`, from four
players. Per-player stats only grew when a solo run reached `GHA_END`; runs the player left were
only in `games/{gameId}/daily.started`, and online rounds were never counted. The owner approved
counting started runs per player, online matches (never ranked) and the play time of left runs.

Design and reasons: [ADR 0022](../adr/0022-started-abandoned-and-online-play.md).

What shipped:
- **Data model** (new fields; old documents read them as 0):
  - `users/{uid}/stats/{gameId}`: `starts`, `abandonedSeconds`, `onlinePlays`, `lastOnlineMatch`;
    `lastPlayedAt` also moves on a start, a left run and an online match;
  - `games/{gameId}/daily/{day}`: `abandonedSeconds`, `onlineStarted` (matches).
- **Started runs:** `startSession` writes the session, the day's `started` and the player's
  `starts` in one batch (`countStart` in `firebase/functions/src/stats.ts`).
- **Left runs:** new callable **`abandonSession({ sessionId, token, durationMs })`**
  (`sessions.ts`):
  - the same checks as `finishSession` (owner, token, open session, ban, App Check mode);
  - one transaction closes the session as `abandoned` and adds
    `min(durationMs, server elapsed, MAX_COUNTED_RUN_MS)` to `abandonedSeconds` (stats and day),
    so finish and abandon can never both count; no `plays`, no `finished`;
  - sessions over 6 hours old, or of a game no longer live, close as `expired` and count nothing.
- **Client** (`lib/leaderboard/session.ts`, `run-clock.ts`, `game-player.tsx`):
  - `Run.abandon()` on a new `GHA_SESSION_START` while a run is open, on `GHA_END` without a
    score, on reload of the game frame and when the game page unmounts (another route);
  - on `pagehide` the page sends the callable protocol itself with `fetch(..., { keepalive: true })`
    (`callableUrl` and `callableHeaders` in `lib/firebase/client.ts`: ID token and App Check
    token, read ahead when the session is registered and every 15 minutes);
  - `durationMs` is the time the page was visible since the run started (the game is paused while
    hidden), so a background tab adds nothing.
- **No signal:** `cleanupSessions` marks `open` sessions older than 6 hours `expired` and counts
  nothing (time unknown). New composite index `sessions (status, startedAt)`.
- **Online matches** (`online.ts`, `countOnlineMatch` in `stats.ts`), from the triggers that
  already see a match start:
  - `syncLobbyTable`: every human seat of a table that turns `playing`, bots never, guests always,
    also one person with bots (`tableStart` in `packages/shared/src/presence.ts`);
  - `recordRoomPlayers`: both players of a room when the guest seat is taken;
  - one transaction per match, skipped per player when `lastOnlineMatch` is the match key; the
    day's `onlineStarted` grows once per match; games outside the live catalog are skipped;
  - never on boards, XP, achievements or vote eligibility.
- **Report** (`packages/shared/src/play-report.ts`, `reports.ts`, `components/admin/play-report.tsx`,
  `lib/admin/play-report.ts`):
  - per player: starts, finished plays, online matches, play time (finished + left), last played
    (including online), and per game "Brick Breaker × 12 · online × 3" (or "· started × 3" for a
    game only started); ordered by finished + online plays, then starts;
  - per game: next to the all-time columns, the window since `statsSince` from the daily
    documents: starts, finished, online matches and play time (finished + left);
  - summary per kind: players, starts, plays, online, play time;
  - `extendedSince` = `EXTENDED_STATS_SINCE`, a note marks the columns counted only from that day
    (`*`) and says that online play time is not counted;
  - CSV: the new columns, with finished and left time in separate seconds columns.
- **Readers checked:**
  - `castVote` reads `playSeconds` only: a starts-only, left-time or online-only document is
    still not eligible;
  - the guest merge (`removeVotes`) now moves `starts`, `abandonedSeconds` and `onlinePlays`,
    writes `lastPlayedAt` only when the guest has one and it is newer than the account's (it
    wrote `undefined` for a document without one) and leaves `lastOnlineMatch` behind;
  - the profile and **Download my data** read `progress/summary`, the library and recent players,
    not `stats`; recently played is the library. Unchanged;
  - `recomputeRankings` and the spotlight `todayScore` read `started`, `finished` and
    `playSeconds` only. Unchanged;
  - `deleteMyData`, guest cleanup, bans and the Reset progress script delete whole documents;
  - the Progress report workflow lists the new `abandoned` and `expired` statuses.
- Text in `en.json` and `tr.json` (`admin.report.extendedNote`, `summary.starts`, `summary.online`,
  `games.starts`, `games.finished`, `games.online`, `players.starts`, `players.online`, new CSV
  headers; `players.empty` and `players.gameLine` reworded; `games.playsShort` removed).

Deviations from the brief:
- **Left-run time is `abandonedSeconds`, not added to `playSeconds`.** `playSeconds` drives vote
  eligibility and the ranking's average session length (`playSeconds / finished`); both would
  change. The report adds the two.
- **No online play time.** Tables stay `playing` until the host leaves alone or the 2-hour cleanup;
  rooms have no end marker. Both are client-driven, so the server cannot know when a match ended.
  Only matches are counted, and the report says so.
- **Per-game window columns come from the daily documents** (days from `statsSince` on), not from
  the per-player stats, so starts and finished runs per game are complete since the fresh start;
  per-player starts exist only from the deploy day.
- **`lastPlayedAt` moves on a start** too, so a player whose runs were all left still has a date.
- **`EXTENDED_STATS_SINCE` is `'2026-11-10'`**, a placeholder: set it to the deploy day when
  merging.

Tests:
- shared `play-report.test.ts` (7): the 5.16 cases with zeros for old documents, plus starts,
  online matches and left time per player, kind and game, the order with online plays, a
  starts-only player and the daily window; `presence.test.ts` (9): `tableStart` takes one person
  with bots, never a bots-only table;
- web `lib/admin/play-report.test.ts` (4): the new CSV columns and game lines;
  `lib/leaderboard/run-clock.test.ts` (3): visible time only, a run started hidden, the callable
  body;
- Firestore, Auth, RTDB and Functions emulator `firebase/tests/play-stats.test.ts` (20):
  - `starts` on `startSession`;
  - `abandonSession`: the happy path (no plays, no board, no progress), the server clock bound,
    the 3-hour cap, a session too old (`expired`), a wrong token, someone else's session, unknown
    and malformed ids and durations, double abandon, finish after abandon, abandon after finish,
    finish and abandon sent together (exactly one counts), App Check enforce and monitor, and the
    keepalive request a closing page sends (raw callable protocol, refused without a token);
  - `expireOpenSessions`: old open sessions only, nothing counted;
  - online counting called directly: bots left out, guests in, counted once, one person with bots,
    games outside the catalog skipped, both room players once;
  - readers: vote eligibility with a starts-only, left-time and online document, guest merge of
    every counter (newer `lastPlayedAt` kept, starts-only document), `deleteMyData`, the ranking
    and `todayScore` identical with the new daily fields, `getPlayReport` with all three;
- `firestore.test.ts`: clients cannot write the new stats fields, the day's `onlineStarted` or a
  session; `play-report.test.ts` updated for the new shape;
- full run: shared 106, web 142, themes 16, adapter 29, firebase 212 passed and 3 skipped (the
  opt-in live-trigger tests);
- in the browser (`next dev` on the emulators with the fixture game, Playwright Chromium): a run
  left by a client-side route change and one left by closing the tab were both `abandoned`, the
  stats showed `starts: 2`, the left time and no `plays`. The report with seeded data in minimal
  light (1366×900), arcade dark in Turkish (1366×900), minimal dark in Turkish (Pixel 7) and
  cartoon light (360×780): no page overflow, the tables scroll inside the card on phones.

Owner steps: none beyond merging (new callable, trigger updates and one index, all through the
usual workflows); set `EXTENDED_STATS_SINCE` to the deploy day. See the
[setup doc](../setup/phase-5.md#522-play-report-counts-starts-online-matches-and-abandoned-runs).

Still open:
- Online play time needs a server-observed end of a match (ADR 0022 "Next").
- Runs left in browsers without `fetch` keepalive, or whose session was not registered yet when
  the tab closed, end as `expired` without time.
- A page restored from the back/forward cache after `pagehide` keeps playing a run the server has
  closed; its finish is then refused (`closed`) and the toolbar falls back to the browser's best.

## 5.23 Site footer ✅

The owner asked for a copyright notice ("All Rights Reserved Ayvago Games ©2026") in the footer
of the site, with the Privacy link on its right.

What shipped (`components/shell/site-footer.tsx`, `copyright-notice.tsx`, `shell.module.css`,
`lib/copyright.ts`):
- A slim `<footer>` (contentinfo landmark) as the last thing in the content column of every page,
  inside the app shell. It is not fixed or sticky. On tablet and desktop it sits in the content
  column, never under the side menu. On phones it sits above the bottom bar, kept clear by the
  page's usual bottom padding. On game pages it follows the game, its panels and the related
  games.
- Left: "© 2026 Ayvago Games. All rights reserved." / "© 2026 Ayvago Games. Tüm hakları
  saklıdır." (`footer.copyright`).
- Right, in a `<nav aria-label>` ("Legal and contact" / "Yasal bilgiler ve iletişim"), separated
  by middots that screen readers skip:
  - **Privacy / Gizlilik** → `/privacy` (marked as the current page there);
  - **Cookie preferences / Çerez tercihleri** → `/privacy#ads`, where the ad choice sits;
  - **Contact / İletişim** → `mailto:` the privacy contact (`PRIVACY_CONTACT`,
    `ayvagogames@gmail.com` unless `NEXT_PUBLIC_PRIVACY_CONTACT` overrides it).
- **Year:** a range from the launch year: "© 2026" in 2026, "© 2026–2027" from 2027
  (`copyrightYears`, en dash). The server renders the current UTC year. Pages are prerendered,
  so after hydration the visitor's clock decides (`useSyncExternalStore`, no hydration mismatch,
  no effect). The year never goes before 2026, even with a wrong device clock.
- **Look:** small text in `--text-muted` on the page background, a `--border` divider and room
  around it. The links turn `--text` and underline on hover. Keyboard focus shows the
  `--focus-ring` outline. The links are 44 px tall touch targets. On phones (below 640 px) the two
  sides stack, centred: the copyright on one line, the links on the next. Arcade keeps its body
  pixel font (Pixelify Sans). Its © is a small raised mark, so the sign alone is drawn in the
  display pixel font.
- **Short pages:** the content column is a flex column and the page grows, so on a short page
  (an empty Favorites list, Not found) the footer ends the screen instead of floating mid-page.
- **Old links removed:** the Privacy link at the bottom of the side menu and the phones' privacy
  link at the end of the page are gone. "Install the app" stays at the bottom of the side menu and
  at the end of the page on phones, above the footer. `styles.legalLink`, `styles.navFooter` and
  the `nav.privacy` message key were removed; the text moved to `footer.privacy`.
- **Fix on the way:** the invite center's screen-reader announcer (a `visually-hidden` paragraph
  placed in `<body>`) kept its default margins and added a 17 px band below the shell, which
  showed under the side menu once the footer ended the page. `.visually-hidden` now has
  `margin: -1px`, the usual pattern.

Deviations: none.

Tests:
- web `lib/copyright.test.ts` (4): the launch year alone, the range in later years, a clock
  before the launch year, another launch year; the message test checks the five `footer` keys in
  both locales;
- contrast: the footer uses `textMuted` on `bg`, which the themes contrast test already checks
  at 4.5:1 in every theme and mode;
- full run: shared 114, web 192, themes 16, adapter 30, firebase 232 passed and 3 skipped (the
  opt-in live-trigger tests); `pnpm format:check`, `pnpm typecheck` and
  `pnpm --filter @ayvago/web build` pass;
- Playwright on `next start`: the home page bottom in minimal, cartoon and arcade, light and dark,
  English and Turkish, at 1366×900 and on a Pixel 7 (24 shots), at 360×780 in minimal light and
  arcade dark, a game page on desktop and phones, the side menu, an 800 px tablet page and the
  privacy page. Every shot: no horizontal overflow, one privacy link on the page (the footer's),
  the footer ends 44 px above the bottom bar on phones. Keyboard focus on a footer link shows the
  ring in minimal and arcade dark.

Owner steps: none. See the [setup doc](../setup/phase-5.md#523-site-footer).

Still open: nothing.

## 5.24 Game card art ✅ code

In the Minimal and Cartoon themes the tiles did not make the games stand out. They showed the
game's 1920×1080 store cover, a branded banner with the title, a paragraph of text and two small
phone mock-ups. At tile size the text was unreadable and the game tiny, and each cover is about
200 KB. The owner chose a dedicated card image per game: in-game frames, no text block, a small
game logo in a corner. The studio (`selchook/retrophile-games`) generates the images in a parallel
change. Contract and reasons: [ADR 0024](../adr/0024-game-card-art.md).

What shipped:
- **Manifest** (`packages/shared/src/manifest.ts`): two optional asset refs, validated like the
  others (a path or an https URL):
  - `assets.card`: card art, 640×360 WebP;
  - `assets.card2x`: the same art at 1280×720 WebP, only used together with `card`.
  - Studio paths: `/games/<slug>/ayvago/card-640x360.webp` and `card-1280x720.webp`. The
    change stays inside `manifest.ts`, so the studio can vendor the file verbatim. The `SeedGame`
    type reads the manifest input type, so the next catalog sync with `card` and `card2x` in
    `arcadeGame()` typechecks (tried with a local edit of `arcade-catalog.ts`, then reverted).
- **Catalog** (`apps/web/lib/catalog`):
  - `resolveGameArt(manifest, ownAssets)` resolves `coverUrl`, `screenshotUrl`, `cardUrl` and
    `card2xUrl` against the entry URL, with the same own-assets rule as the cover (coming-soon
    games and generated covers get none);
  - `card2xUrl` is null without a `cardUrl`;
  - `toTiles` passes them on as `TileData.card` / `card2x`.
- **Tiles** (`components/catalog/game-tile.tsx`, `cover-art.tsx`, `catalog.module.css`):
  - **Minimal and Cartoon.** The tile's 16:9 media area shows the card full-bleed:
    `<img src=card srcset="card 640w, card2x 1280w" sizes="(max-width: 639px) 72vw, 320px">`,
    with `width`/`height` 640×360, lazy and async, in the existing `aspect-ratio: 16 / 9` box, so
    nothing shifts. The browser picks the 640 card on desktops (also at 2×) and the 1280 card on
    3× phones.
  - **Fallbacks.** A game without `card` shows the cover as before; without a cover, the
    generated placeholder. The generated gradient stays underneath every image as the loading
    and failure background.
  - **Hover and keyboard focus.** The image zooms to 106 % under a light scrim, and a round
    52 px play button (`PlayIcon` on `--accent` / `--accent-contrast`; Cartoon adds its dark
    outline and hard shadow) fades in at the centre. The zoom and the scrim only follow the
    pointer on devices that can hover. `:focus-visible` shows the same state.
    `prefers-reduced-motion` turns off the zoom and the motion; the button still appears.
  - **The play button** is decorative: it sits in the `aria-hidden` media area, and the tile
    link's accessible name stays the game title. It has no visible label, so there are no new
    message keys. Coming-soon tiles get no play button.
  - **Badges.** The "Coming soon" badge background is now 72 % black (was 55 %), and both badges
    get a soft shadow so they stand out on any card art, light or dark. The "New" badge keeps
    `--accent` / `--accent-contrast`.
  - **Arcade is unchanged.** It shows the screenshot, or the cover for games without one; no
    zoom, scrim or play button, and its badges look as before.
  - **Covers elsewhere.** The home spotlight keeps the full cover. Tiles switch to card art:
    shelves, grids, related games, search, recent and favorites.
  - **Player overlay (owner request, follow-up).** The overlay with the Play button, before a
    game starts, also shows the card art in Minimal and Cartoon:
    - the game page, the online room page and the table page;
    - `srcset` with `sizes="(max-width: 960px) 100vw, 960px"`, so dense screens get the 1280 px
      card;
    - the art is kept sharp and only lightly dimmed (`brightness(0.85)`) under a radial scrim that
      darkens the middle, where the Play button sits.

    The cover was blurred and darkened because it carries a menu screenshot and text; the card
    art does not. Arcade keeps the dimmed cover there.
  - **Portrait games (owner follow-up).** A portrait game's stage is tall or square, so its 16:9
    card was cropped to the middle and its logo cut off. For portrait games `PlayerCover`
    (`components/game/player-cover.tsx`) composes the overlay art from the in-game screenshot
    instead, in Minimal and Cartoon:
    - a blurred backdrop, with the sharp frame in the middle at 94 % of the stage height;
    - the game's localized name as a logo bottom-left over a bottom scrim, in Fredoka (pixel
      font for retro games, with square framed corners);
    - on a phone the logo runs along the bottom.

    Only the screenshot loads (about 50 KB).
  - **Arcade too (owner follow-up).** The player overlay shows the same in-game art in the Arcade
    theme: the card for landscape games, the composed art for portrait games. Arcade tiles keep
    the screenshot or cover.
  - **The page heading.** Under the player, the game's name is no longer shown as a visible
    heading when the game has card art, because the art above already shows it as a logo. The
    `<h1>` stays for screen readers and search (`visually-hidden`). Games without art keep the
    visible heading.
- **Only shown images load.** Each image that a theme may hide sits in a wrapper the theme hides.
  The cover behind a card is only shown in Arcade, and the card is hidden there. Lazy images
  under a hidden parent are never fetched.

**Fix on the way: prefetching no longer downloads game covers.** While measuring, the catalog
pages still downloaded the full cover of nearly every visible tile, even where the tile showed
card art or a screenshot (Arcade). The cause:
- Next prefetches the game page of every tile link in the viewport.
- The game page shows its cover eagerly. As a server-component `<img>`, React put a preload hint
  for it into the page's RSC payload (`:HL[…cover-1920x1080.jpg,"image"]`).
- The prefetch applied that hint.

`CoverArt` is now a client component, so the hint is no longer in the RSC payload. A real visit to
a game page still preloads its cover from the HTML. Measured on `next start` at 1366×900 with the
placeholder cards below, cover downloads went from 15 to 1 on the Sports page (the one tile
without a card), from 13 to 5 on the home page (the spotlight and the tiles without a card) and
from 8 to 3 on the Arcade home page. This also cuts the image weight of today's catalog, before
any card art exists.

Deviations: none. The tile `sizes` assume the current tile widths; update them if the shelves or
grids change.

Tests:
- shared `manifest.test.ts` (+2): `card` and `card2x` are optional and kept; `card2x` alone is
  valid; relative names, http (non-localhost), `javascript:` and empty refs are rejected;
- web `lib/catalog/catalog.test.ts` (+6): card and 2x resolved like the cover (absolute https
  refs kept); no card → cover only; `card2x` without `card` ignored; `card` without `card2x`;
  nothing resolved without own assets; every catalog game's tile data matches its manifest;
- full run: shared 116, web 201, themes 16, adapter 30, firebase 232 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass;
- Playwright on `next start`:
  - setup: the catalog temporarily pointed every studio game except Neon Pong and Connect Four at
    placeholder cards, made from each game's screenshot (16:9 on a blurred copy, icon as the
    logo), and the studio origin was routed to local files;
  - pages: home (top, shelves), the Sports grid, Recently played, Favorites and a game page,
    in Minimal light and dark, Cartoon light and dark and Arcade, at 1366×900 and 390×844;
  - hover in Minimal light and dark, Cartoon and Arcade; keyboard focus in Minimal dark; hover
    with reduced motion;
  - every shot: no horizontal overflow; Arcade loads no card art; the srcset picks 640 at 1× and
    2× desktop and 1280 on a 3× phone.

Owner steps: merge order (this change before the catalog sync that adds the cards). See the
[setup doc](../setup/phase-5.md#524-game-card-art).

Still open:
- Real card art comes with the studio change; the screenshots used placeholders.
- The Phase 6 developer docs should list `assets.card` / `card2x` with their sizes. (Slice 5.30
  lists every manifest image in [roadmap §11.4](roadmap.md#114-manifest-images).)

## 5.25 Sortable admin report tables ✅ code

The owner asked to sort the admin panel's report tables by their column headings ("paneldeki
rapor başlıklarına göre sıralamayı etkinleştir").

What shipped:
- **Logic** (`apps/web/lib/admin/table-sort.ts`, pure):
  - `sortRows(rows, accessor, kind, direction, collator)` returns a sorted copy. Kinds are
    `number`, `duration` (seconds), `date` (a time or a `Date`) and `text`.
  - Text compares with an `Intl.Collator` for the UI locale (`numeric: true`), so Turkish
    ç ğ ı İ ö ş ü sort in Turkish order on `/tr` (Cuma before Çamur, ı before i, I before İ).
  - A missing value (null, undefined, NaN) always goes last, in both directions.
  - Ties keep the incoming order, which is the table's default order, so sorting is stable.
  - `nextSort` is the click rule; `parseSort` and `sortStorageKey` read and name the stored
    choice.
- **Hook and heading** (`components/admin/use-table-sort.ts`, `components/admin/sortable-th.tsx`):
  - `useTableSort(table, rows, columns)` keeps one table's sort and returns its sorted rows and
    the heading props.
  - **Click rule.** A first click sorts numbers, durations and dates descending (biggest or most
    recent first) and text ascending. A second click on the same heading flips the direction,
    and a third click restores the table's default order (owner follow-up).
  - **Repeated column names.** Where a column's own name repeats (the two "Starts" columns of
    the per-game table), the sort button's accessible name adds the column group, for example
    "Sort by Starts (Since 4 Nov 2026), descending". Every leaf column under a group heading gets
    its group the same way (`group` prop).
  - **Default order.** Until a heading is clicked, the rows keep the order they arrive in, exactly
    as before. No heading is marked then, because none matches that order exactly (see the
    tables below).
  - **Session memory.** The choice is kept in `sessionStorage` under
    `ayvago.admin.sort.<table>` (wrapped in try/catch). Re-running the report, switching tabs or
    reloading keeps it; a new browser session starts from the default order. A stored column that
    no longer exists is ignored.
  - **Heading markup.** `SortableTh` renders `<th scope="col">` with a `<button>` inside.
    `aria-sort="ascending" | "descending"` is set on the active heading only.
  - **Accessible name.** The button's name says what a click does: "Sort by Plays, descending" /
    "Oynanma sütununa göre azalan sırala" (`admin.sort.ascending` / `descending`). It contains
    the visible column name.
  - **Look.** The active column shows a single ▲ or ▼ triangle in `--accent`. Inactive headings
    show a faint ↕ (`--text-muted`) on hover and keyboard focus, with a `--bg` hover background.
    Keyboard focus shows the `--focus-ring` outline. In numeric columns the arrow sits before
    the label, so the labels stay aligned with the right-aligned numbers.
  - **Styles.** `admin.module.css` (`.sortButton`, `.sortArrow`), theme tokens only.
- **Tables made sortable:**

  | Table | Sortable columns | Default order (unchanged) |
  |---|---|---|
  | Players and plays → **Per game** | Game (text); all-time Finished runs and Starts; since-date Starts, Finished, Online matches, Play time (duration); players per kind (Google, Registered, Guest, Unknown) | Server order: all-time finished runs plus online matches, then plays, then id |
  | Players and plays → **Per player** | Player (text; "(no profile)" rows last), Kind (text, the localized kind name), Starts, Plays, Online, Play time (duration), Last played (date, never-played rows last) | Server order: plays plus online matches, then starts, then last played |
  | **Games** tab | Game (text), Plays (7 days), Votes (likes plus dislikes), Quality, Trend (games without a score last) | Catalog order |

  - The two-row group headings (`colgroup`, `colSpan`) stay as they were and are not sortable;
    only the leaf headings are. The per-game Game heading, which spans both rows, is sortable.
  - The per-player "#" column keeps numbering 1..n in the order shown. The Games column is not
    sortable.
  - The "Summary by player kind" table stays in its fixed kind order with its total row: it has
    four rows and is not sortable. The other admin tabs show lists, not tables.
- **CSV:** the per-game and per-player downloads export the rows in the order on screen, and the
  per-player rank in the file follows that order. `gameCsvRows` and `playerCsvRows` now take the
  rows to export instead of the whole report.
- **Admin Games tab:** the table moved into its own `GamesTable` component, so the sort hook runs
  only once the numbers have loaded.

Deviations: none. No dependency was added.

Tests:
- web `lib/admin/table-sort.test.ts` (15):
  - numbers both ways, and missing numbers last;
  - durations compared as seconds;
  - dates (times and `Date`s) with null and undefined last in both directions;
  - Turkish collation: "Cadı, Cuma, Çamur" in Turkish against "Cadı, Çamur, Cuma" in English;
    ı before i and I before İ, plus ğ, ö and ş;
  - numbers inside text ("Level 2" before "Level 10");
  - stable ties for numbers and text in both directions, and the input left unchanged;
  - the click rule: the first direction per kind, flipping on the same heading, starting afresh
    on another one;
  - the stored sort: a valid entry is read; nothing stored, an unknown column, a bad direction
    and a damaged entry are ignored; one key per table;
- web `lib/admin/play-report.test.ts`: updated for the new CSV helper signatures;
- the message test checks the two `admin.sort` keys in both locales;
- full run: shared 116, web 216, themes 16, adapter 30, firebase 232 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass;
- Playwright on `next dev`, with a temporary harness route that rendered the report and the Games
  table from made-up data (removed before the change; nothing ships):
  - Minimal light and dark, Cartoon and Arcade, at 1366×900 and 390×844, English and Turkish;
  - a sorted Games table, per-game table and per-player table; keyboard focus on a heading; the
    hover arrow;
  - the phone tables scroll horizontally inside their frame, with no page overflow;
  - `aria-sort` sits on the active headings only, and the button names are correct in both
    languages;
  - the sort survives a reload;
  - the CSV downloads follow the order on screen, in Turkish collation on `/tr`.

Owner steps: none. See the [setup doc](../setup/phase-5.md#525-sortable-admin-report-tables).

Still open: nothing.

## 5.26 Mobile menu drawer ✅

The owner asked for a hamburger menu on phones instead of the bottom tab bar, with every category
as on desktop. On phones the bar showed only Home, New, Recently played and Favorites; the
categories could not be reached from the navigation at all. The owner chose a drawer on phones,
a collapsible icon rail on tablets and no change on desktop. Contract and reasons:
[ADR 0025](../adr/0025-phone-menu-drawer.md).

**Breakpoints.** They stay where the side menu already changed, so the phone search icon, the
footer stacking and the other phone rules keep one boundary:

| Width | Navigation |
|---|---|
| below 640 px (phones) | ☰ in the top bar and a drawer |
| 640–1023 px (tablets, phones held sideways) | an icon rail with a toggle |
| 1024 px and wider (desktop) | the full side menu, unchanged |

What shipped (`components/shell`, `lib/shell/rail.ts`):
- **One menu, three shapes.** The menu content is one server component, `NavMenu`: Home, New,
  Recently played, Favorites, the CATEGORIES heading with every category that has games,
  Multiplayer while there are multiplayer games, and "Install the app" until the app is installed.
  The side menu and the drawer both render it, so they cannot drift apart. The active item is
  marked with `aria-current="page"` and the same highlight as on desktop.
- **Phones: the menu button.**
  - ☰ sits at the left of the top bar, before the logo: 44×44 px, "Open menu" / "Menüyü aç",
    `aria-expanded`, `aria-controls="menu-drawer"`, `aria-haspopup="dialog"`.
  - The top bar fits 320 px wide. The lockup is 106×26 px (was 122×30) and shrinks, down to
    64 px wide, when the actions need the room (the signed-in account trigger with its level
    chip, an invite bell). The bar gap is 6 px and the actions' gap 4 px.
- **Phones: the drawer** (`mobile-menu.tsx`).
  - A modal `<dialog>` (`showModal`, labelled "Menu" / "Menü") slides in from the left: 300 px
    wide, at most 85vw, full height with the safe areas, over a 50 % black backdrop.
  - At the top: the lockup (a link home) and a ✕ close button ("Close menu" / "Menüyü kapat").
    Then the menu in a `<nav>` ("Main navigation" / "Ana menü"), every item 44 px tall.
  - It closes on:
    - a tap on the backdrop;
    - the ✕ button;
    - Esc (the dialog's `cancel`, animated like the rest);
    - any link, the current page's included, and "Install the app", which opens its banner;
    - a left swipe on the drawer (at least 60 px, more sideways than vertical);
    - a route change, or the screen growing past phone width (a phone turned sideways gets the
      rail).
  - **Focus.** Opening focuses ✕. Tab and Shift+Tab wrap inside the drawer. Closing returns focus
    to ☰.
  - **Scroll lock.** `html[data-drawer-open]` sets `overflow: hidden` while it is open. The
    drawer itself scrolls with `overscroll-behavior: contain`.
  - **Motion.** A slide of the theme's `--motion-base` (160–220 ms) and a backdrop fade;
    closing uses `--motion-fast`. Under `prefers-reduced-motion` the slide becomes a fade, and
    the global reduced-motion rule makes it instant; closing then skips the animation.
  - **Themes.** Only semantic tokens (`--surface`, `--border`, `--accent`, `--text`). Arcade adds
    its 3 px black outline with a hard shadow, the red rule under the head, the pixelated lockup
    and the page's scanlines: the dialog sits in the top layer, above the page's own scanline
    overlay. Items use the body pixel font (Pixelify Sans) and the heading its uppercase style,
    as in the desktop side menu.
  - **Game pages.** ☰ is in the top bar, outside the game stage, so fullscreen (the stage) never
    shows it. While the drawer is open the page, the game's iframe included, is inert, and taps
    land on the backdrop. Nothing listens for keys or gestures while it is closed, and there is no
    edge-swipe zone over the game.
- **The bottom tab bar is gone** (`bottom-nav.tsx` deleted, with its CSS). The content's
  `88px + safe area` bottom padding is now `max(16px, safe area)`. The install banner, the ad
  consent notice and the invite toasts lost their 80 px phone offset: they sit 16 px above the
  bottom edge plus the safe area, as on larger screens. The phones' extra "Install the app" link
  at the end of every page is gone too: it lives in the drawer, as in the desktop menu.
- **Tablets: the rail** (`rail-toggle.tsx`, `lib/shell/rail.ts`).
  - Collapsed it is 72 px wide (was 76) with icons only. Every link has its label as
    `aria-label`. Hovering or focusing an icon shows the label in a tip beside the rail: a fixed
    element, because the rail clips overflow. It is decorative (`aria-hidden`), since the name is
    already the label. The rail now sits above the content column (`z-index: 15`) so the tip is
    not painted under the page.
  - A toggle at the top (☰ collapsed, a left chevron expanded; "Expand menu" / "Menüyü
    genişlet", "Collapse menu" / "Menüyü daralt", `aria-expanded`, `aria-controls="side-nav"`)
    expands the rail to the full 232 px menu with labels and the CATEGORIES heading. The grid
    column animates.
  - **Push, not overlay.** The expanded rail pushes the content over instead of covering it, so
    a player who prefers the labels can keep the menu open while browsing. That is why the choice
    is remembered.
  - Esc collapses it while focus is in the menu, and focus returns to the toggle.
  - **Remembered.** The choice is stored in `localStorage` (`ayvago-rail` = `expanded`;
    collapsed removes the key), with every access in try/catch. An inline head script
    (`RAIL_BOOTSTRAP_SCRIPT`) sets `html[data-rail="expanded"]` before the first paint, so the
    page never jumps. Other tabs follow through the `storage` event.
- **Desktop is unchanged.** The toggle and ☰ are hidden at 1024 px and wider, and a stored
  "expanded" has no effect there.
- **Logo ids.** `BrandLogo` takes an `idSuffix`, so the drawer's second lockup has its own mask
  and filter ids.
- **New message keys** (en and tr): `nav.menu`, `nav.openMenu`, `nav.closeMenu`,
  `nav.expandMenu`, `nav.collapseMenu`.

Deviations:
- **No "click outside" collapse on tablets.** The expanded rail pushes the content instead of
  covering it, so there is no backdrop. Collapsing it on every click in the page would undo the
  remembered choice whenever the player taps a game. It collapses with its toggle and with Esc.
- **The phones' "Install the app" link at the end of every page** is removed; the drawer has it,
  like the desktop menu.

Tests:
- web `lib/shell/rail.test.ts` (9):
  - the stored value parses only when it is exactly `expanded`;
  - storing and forgetting the choice;
  - blocked or missing storage never throws and reads as collapsed;
  - the head script marks `<html>` only for a stored `expanded`, also with blocked storage;
  - the left-swipe threshold;
- the message test checks the five new `nav` keys in both locales;
- full run: shared 116, web 210, themes 16, adapter 30, firebase 232 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass;
- Playwright on `next start` (122 checks, all passing):
  - **Phone, 390×844 touch:**
    - ☰ is 44×44 with its label and `aria-expanded`; no bottom bar;
    - the drawer is `:modal`, 300 px at the left edge, and focus lands on ✕;
    - the page scroll is locked;
    - the drawer has the same 14 links in the same order as the side menu, with the active item
      marked;
    - 80 Tab / Shift+Tab presses never leave the drawer;
    - Esc closes it and returns focus to ☰; the backdrop, ✕, a link (navigates to `/new` and
      marks it active), a link to the current page and a left swipe (CDP touch events) each close
      it;
    - reduced motion opens and closes without the slide;
    - on a game page ☰ is outside the stage, and a tap over the game hits the backdrop.
  - **No horizontal overflow**, and a top bar one line (60 px) tall that ends inside the screen,
    at 320, 360, 390 and 412 px. Checked in Minimal light (EN), Arcade (TR) and Cartoon light
    (TR) on the home, New, game, category and privacy pages, and with the drawer open.
  - **Signed-in top bar.** Firebase is off locally, so a mock of the signed-in account trigger
    (68 px) and of an invite bell was injected at 320, 360 and 412 px. The lockup shrinks to fit,
    except the bell case at 360 px (below).
  - **Tablet, 768×1024:**
    - no ☰; the rail is 72 px with labels hidden and `aria-label` on every icon;
    - hover and keyboard focus show the tip;
    - the toggle states and labels;
    - expanded is 232 px with labels, with no overflow;
    - the choice is stored and survives a reload and a navigation, with the active item marked;
    - Esc collapses it, returns focus to the toggle and forgets the choice.
  - **Desktop, 1366×900:** no ☰ or toggle (even with a stored "expanded"); the menu is 232 px.
    Against a build of `main`, the side menu, top bar and footer element screenshots and the
    layout boxes of the menu, main column, header and footer are identical in all five theme and
    mode combinations on the home, category, game and Turkish home pages. The only pixel
    differences, on the theme button of two game-page top bars, change from run to run.
  - Screenshots: the phone home with ☰, the drawer in Minimal light and dark, Cartoon light and
    dark and Arcade, in EN and TR, the end of the home page in Minimal and Arcade, a game page
    with and without the drawer, the tablet rail collapsed (with a tip) and expanded in all
    themes, and desktop.

Owner steps: none. See the [setup doc](../setup/phase-5.md#526-mobile-menu-drawer).

Still open:
- **An invite bell at 360 px.** With the signed-in account trigger *and* the invite bell (shown
  only while invites are pending) the phone top bar is about 12 px too wide below about 375 px,
  even with the smallest lockup. This was already the case before this slice (by about 44 px);
  the shrinking lockup made it smaller. A later fix could hide the level chip while the bell
  shows.
- **Real devices.** Checked in Chromium with touch emulation. iOS Safari's handling of
  `overflow: hidden` on `<html>` (scroll lock) and the dialog's top layer should be checked on a
  phone after the deploy.

## 5.27 Most played, a bigger spotlight and thinkers' quotes ✅ code

Three owner-approved changes in one slice.

### Most played (replaces Recently played)

What shipped:
- **Page** `/[locale]/most-played` (`app/[locale]/most-played/page.tsx`), in the sitemap, with
  one canonical URL for every tab. The nav item (`components/shell/nav-items.tsx`) is now
  "Most played" / "En çok oynananlar" with the trophy icon; its active state is the usual path
  match.
- **Tabs** (`components/catalog/most-played-view.tsx`): the WAI-ARIA tabs pattern with automatic
  activation (`role="tablist"`, roving `tabIndex`, ←/→/Home/End). The selected tab is kept in
  the URL (`?tab=all`, `?tab=mine`; "This week" is the bare URL) with `history.replaceState`, and
  the server renders the tab named in the query, so a shared link opens it.
- **Ranked grid:** the usual game tiles in an ordered list, a round rank chip (1, 2, 3 …) over
  each tile's top corner with gold, silver and bronze for the top three, and a play count under
  the tile ("1.2K plays" / "1,2 B oynanma", next-intl compact number with ICU plural).
- **Data per tab:**

  | Tab | Source | Reads |
  |---|---|---|
  | This week / Bu hafta | `rankings/catalog` → `games.{id}.plays7d`: finished runs in the last 7 days, the number the admin Games table shows as "Plays (7 days)" | none extra: the page reads the same public document the home page reads (server fetch, cached for an hour) |
  | All time / Tüm zamanlar | `rankings/catalog` → `games.{id}.playsTotal` (new, below) | same single cached read |
  | Yours / Senin oyunların | `users/{uid}/stats/{gameId}` (`plays` + `onlinePlays`, `lastPlayedAt`) of the signed-in player, guests included, merged with this browser's recently played list | one read per game the player has played, only when the tab is opened; nothing for signed-out visitors |

  "This week" and "All time" list live games with at least one finished run, most first, ties
  in catalog order. "Yours" sorts by plays, then by the last time played; games only in the
  browser's list (played signed out) come after the counted ones, without a count. Empty tabs
  show a friendly message and a "Browse games" button.
- **All-time aggregate** (`firebase/functions/src/rankings.ts`): the hourly `recomputeRankings`
  already reads each game's last 10 daily documents. It now also keeps
  `games/{gameId}.playsArchive = { through, finished }`, the finished runs of every day older
  than that window, and publishes `plays7d` and `playsTotal` (archive + window) in
  `rankings/catalog` and on `games/{gameId}`. Old daily documents are never written again (runs
  count on the current UTC day), so each day is added to the archive once.
  - **Cost:** nothing extra while the archive is current; one small query per game per day when
    a day leaves the window (one read); once, on the first run after the deploy, a read of every
    older daily document (the backfill, games × days played). No extra writes: the fields ride on
    the batch the job already commits.
  - **Rules:** unchanged. `rankings/catalog` was already public read and server-written; the
    owner-only read of `users/{uid}/stats` already allowed listing the collection, now covered by
    an emulator test.
- **Old URL:** `/{locale}/recent` redirects permanently to `/{locale}/most-played?tab=mine`
  (`next.config.ts`); the page and its `library.recentTitle` / `recentEmpty` messages are gone.
  The home "Continue playing" shelf still shows the recent games; its "See all" now opens the
  Yours tab. Nothing else linked to `/recent`.

### Spotlight: ten slides with in-game art

- **Mix** (`lib/catalog/spotlight.ts`, `SPOTLIGHT_SIZE = 10`): up to 3 games trending today, up
  to 3 popular this week, the featured games, then the newest live games by `addedAt`; never the
  same game twice. The new fill has the badge "New on Ayvago" / "Ayvago'da yeni"; `rank` is now
  the rank within the reason ("#2 Trending today").
- **Art:** the slide shows the game's card art (`cardUrl` with a `srcset` of the 640 and
  1280 px cards, `sizes` for its ~640 px box), falling back to the cover. The slide's image box
  is 16:9 in every layout and theme, Arcade included, so portrait games also use their card art
  as is; the composed `PlayerCover` is not needed there. `CoverArt` got optional `sizes` and
  `loading` props for this.
- **Navigation:** the dots became a slim segmented **progress bar** (one segment per slide, the
  current one fills over the 6 s a slide waits and its CSS animation's end moves the carousel on,
  so a pause freezes the fill and a resume continues it), a "3 / 10" position, the stop / start
  button and a strip of **thumbnails** (the card art, up to 96 px wide) to jump to a slide. The
  thumbnails show where the carousel is at least 600 px wide; phones keep swipe, the bar and the
  position.
- Kept: pause on hover, keyboard focus, touch hold and hidden tab; no auto-advance under
  `prefers-reduced-motion` (the current segment is simply full); arrow keys, Home and End;
  `aria-roledescription` on the carousel and the slides, slide labels now "3 of 10".
- **Loading:** only the first slide's art is eager; the other slides are lazy. The thumbnails
  are lazy and low priority, and use the 640 px card, which is the same file the slide picks on
  standard screens.

### Thinkers' quotes in the slogan ticker

- `lib/shell/ticker.ts` holds the slogan and quote keys and the order: two slogans, then one
  quote, repeating; slogans stay 4 s, quotes 6 s. `components/shell/slogan-ticker.tsx` shows the
  quote in italics and the attribution after an em dash in a muted style; a long line ends in an
  ellipsis while the attribution stays whole, and the bar never wraps. Hidden below 900 px as
  before; `aria-hidden` and the reduced-motion behaviour are unchanged.
- The 15 quotes (messages `quotes.<key>.text` / `.by`), each at most 60 characters in both
  languages, checked against the primary source (the English follows the named translation):

  | Key | English | Turkish | Source |
  |---|---|---|---|
  | `laozi` | A journey of a thousand miles begins with a single step. — Laozi | Bin millik yolculuk tek bir adımla başlar. — Lao Tzu | *Tao Te Ching* 64 |
  | `epictetusGreat` | No great thing is created suddenly. — Epictetus | Hiçbir büyük şey birden yaratılmaz. — Epiktetos | *Discourses* 1.15.7 (tr. Long) |
  | `marcus` | What stands in the way becomes the way. — Marcus Aurelius | Yolu tıkayan şey, yolun kendisi olur. | *Meditations* 5.20 (tr. Hays) |
  | `platoBeginning` | The beginning is the most important part of any work. — Plato | Her işin en önemli kısmı başlangıçtır. — Platon | *Republic* 2.377a–b (tr. Jowett) |
  | `periander` | Practice is everything. — Periander | Pratik her şeydir. — Periandros | Diogenes Laërtius, *Lives* 1.99 (tr. Hicks) |
  | `heraclitusRiver` | You cannot step twice into the same river. — Heraclitus | Aynı nehirde iki kez yıkanılmaz. — Herakleitos | DK 22 B91, quoted in Plato, *Cratylus* 402a (tr. Jowett) |
  | `senecaPostpone` | While we are postponing, life speeds by. — Seneca | Biz ertelerken hayat hızla akıp gider. | *Letters to Lucilius* 1.3 (tr. Gummere) |
  | `publiliusPractice` | Practice is the best of all instructors. — Publilius Syrus | Alıştırma, öğretmenlerin en iyisidir. | *Sententiae* (tr. Lyman, 1856) |
  | `publiliusHelm` | Anyone can hold the helm when the sea is calm. — Publilius Syrus | Deniz durgunken dümeni herkes tutabilir. | *Sententiae*, maxim 358 (tr. Lyman) |
  | `aristotle` | One swallow does not make a summer. — Aristotle | Bir kırlangıçla yaz gelmez. — Aristoteles | *Nicomachean Ethics* 1.7, 1098a18 (tr. Ross) |
  | `senecaTeach` | Men learn while they teach. — Seneca | İnsan öğretirken öğrenir. | *Letters to Lucilius* 7.8 (tr. Gummere) |
  | `heraclitusPlay` | Lifetime is a child at play, moving pieces in a game. — Heraclitus | Ömür, oyun oynayıp taşlarını süren bir çocuktur. — Herakleitos | DK 22 B52, quoted in Hippolytus, *Refutation* 9.9.4 (tr. Kahn) |
  | `epictetusReader` | If you would be a good reader, read. — Epictetus | İyi bir okur olmak istiyorsan, oku. — Epiktetos | *Discourses* 2.18.2 (tr. Long) |
  | `democritus` | More men become good through practice than by nature. — Democritus | İnsanların çoğu doğuştan değil, alıştırmayla iyi olur. — Demokritos | DK 68 B242, in Stobaeus (tr. Freeman) |
  | `socrates` | The unexamined life is not worth living. — Socrates | Sorgulanmamış bir hayat yaşanmaya değmez. — Sokrates | Plato, *Apology* 38a (tr. Jowett) |

  Left out as misattributed: the "hour of play" line credited to Plato and "It does not matter
  how slowly you go…" credited to Confucius. The same list with sources is in a comment next to
  `QUOTE_KEYS`.

Deviations:
- The spotlight's image box is 16:9 everywhere, so portrait games use their card art there, as
  the brief allowed, rather than `PlayerCover`.
- A slide now waits 6 s instead of 5 s (ten slides, a visible fill).
- Platform-wide counts are finished solo runs (the ranking's `finished`), like the admin
  "Plays (7 days)"; online table and room matches are not in them. "Yours" counts both, so a
  table-game player sees their games too.

Tests:
- web `lib/catalog/spotlight.test.ts` (rewritten, 8): the ten-slide mix with its limits per
  reason, catalog order between equal scores, the newest-first fill, no repeats, zero scores,
  unknown ids and coming-soon games ignored, the no-rankings start, a small catalog;
- web `lib/catalog/most-played.test.ts` (9): the tab parser, medals, weekly and all-time ranking
  (ties, never-played and coming-soon games, no rankings), the player's own ranking (plays then
  last played, browser-only games after counted ones, retired games and bad numbers skipped);
- web `lib/shell/ticker.test.ts` (4): two slogans then one quote, slogans or quotes alone,
  6 s / 4 s durations, every quote in both locales attributed and at most 60 characters;
- web `lib/catalog/catalog.test.ts`: `parseRankings` reads `plays7d` and `playsTotal`, 0 from
  older documents;
- firebase `votes.test.ts`: `recomputeGameScores` writes `plays7d` and `playsTotal`, archives
  old days once, adds the day that leaves the window the next day without re-reading older
  days, and rebuilds the archive when the clock goes back;
- firebase `firestore.test.ts`: a player can list their own `users/{uid}/stats` (Google and
  guest), not another player's, and a visitor cannot;
- full run: shared 116, web 239, themes 16, adapter 30, firebase 234 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass;
- Playwright on `next dev` against the Auth and Firestore emulators (a seeded `rankings/catalog`,
  a guest with play stats), the studio's real card art routed from local files: Minimal light
  and dark, Cartoon and Arcade, 1366×900 and 390×844, English and Turkish; the three tabs, the
  ten-slide spotlight (portrait and landscape slides, the "New on Ayvago" fill, the progress bar
  and thumbnails, reduced motion), the ticker quotes (and a long one at 920 px, ellipsized with
  the attribution kept and the top bar on one line), keyboard tabs (←/→/Home/End update
  `?tab=`), auto-advance (slide 3 after 13 s), the `/recent` redirect, and after merging slice
  5.26 the phone drawer and the tablet rail with the new item.

Owner steps: deploy the functions (the usual workflow on merge). See the
[setup doc](../setup/phase-5.md#527-most-played-a-bigger-spotlight-and-thinkers-quotes).

**Follow-up (owner request): empty tabs are hidden.** Only tabs with at least one game are shown
(`visibleTabs` in `lib/catalog/most-played.ts`). "Yours" is read when the page opens and appears
once it is known to have games, so it never flashes in and out. A requested tab (`?tab=`) that is
empty falls back to the first one with games, without rewriting the address. A single remaining
list shows its name as a heading instead of a one-tab row. When nothing has games yet, all three
tabs stay so each can say why.

Still open:
- "This week" and "All time" stay empty until `recomputeRankings` has run once with the new code
  (up to an hour after the functions deploy), and the page reads the document with the
  one-hour cache.
- Online matches are not in the platform-wide counts (see Deviations).

## 5.28 One window in the play report ✅ code

The owner found the admin panel's "Players and plays" report confusing ("şu anki hali karışık
görünüyor") and asked to list everything from 7 November, with only a small note saying so ("7
Kasım'dan itibaren listelenmiştir"). The report mixed three windows: all-time columns per game
(since the first recorded day), the per-player and "since 7 Nov" numbers (since the slice 5.13
fresh start), and columns counted only from slice 5.22 on (10 November), explained by a long
ranges paragraph and a second note.

What shipped:
- **One window** (`packages/shared/src/play-report.ts`): every number covers `STATS_SINCE`
  (`'2026-11-07'`, UTC) onward. `STATS_SINCE_MS` is its midnight in epoch milliseconds.
  - Per game, only the `games/{gameId}/daily` days from `STATS_SINCE` on are summed (as the
    window columns already were). A game played only before then has no row any more.
  - Per player: `users/{uid}/stats/{gameId}` already starts on that day, because the fresh start
    deleted every stats document. A document last played before `STATS_SINCE` is now skipped as
    a leftover the reset missed; a document without `lastPlayedAt` (only started runs) is kept.
  - Summary: **Profiles** became **New profiles**, the profiles created from `STATS_SINCE` on per
    kind, instead of every profile ever created.
  - Removed: `PlayReport.allTimeSince`, `GameReport.allTime`, and `GameReport.plays` /
    `playSeconds` (the per-kind plays stay; the total duplicated the daily finished runs).
    Games are ordered by finished runs plus online matches in the window, then starts.
  - `window` and `statsSince` keep their names, so the new web app also reads a report from the
    function as it is deployed today (it ignores `allTime`) while the functions deploy is pending.
- **Function** (`firebase/functions/src/reports.ts`): new profiles are counted with one
  `users where createdAt >= STATS_SINCE` count query (the automatic single-field index, no
  composite index); the registered profiles already read bring `createdAt`, so the Google and
  registered counts come from them, and the guests are the rest. It no longer counts all guest
  profiles. Daily documents before `STATS_SINCE` are still read (a collection group cannot filter
  on the document id alone) and dropped by `buildPlayReport`; that is one small read per game and day played before then.
- **UI** (`apps/web/components/admin/play-report.tsx`):
  - the ranges paragraph and the long note are replaced by one small, muted line above the
    tables: "Listed from November 7, 2026. * Counted from November 10, 2026." / "7 Kasım 2026
    tarihinden itibaren listelenmiştir. * 10 Kasım 2026 tarihinden itibaren sayılır." The dates
    come from the date formatter (`dateStyle: 'long'`, UTC);
  - the summary loses its "Since …" group row; the per-game table loses the two all-time columns
    and the "Since …" group, keeping one group heading, **Players**, over the four kinds; the
    per-player heading is "Per player (72)" and its empty text "Nobody has played yet.";
  - the columns counted only from 10 November keep their small `*` (summary and per-player
    Starts and Online, per-game Online matches);
  - sorting (slice 5.25) is unchanged; the kind columns' sort buttons are named with their group
    ("Sort by Google (Players), descending").
- **CSV** (`apps/web/lib/admin/play-report.ts`): the per-game file has Game, Game id, Starts,
  Finished runs, Online matches (from 10 Nov), finished and unfinished runs' play time in seconds,
  then plays and players per kind; no all-time columns. The per-player file's later columns say
  "(from …)". File names name the window: `ayvago-games-from-2026-11-07-<UTC time>.csv` and
  `ayvago-players-from-2026-11-07-<UTC time>.csv` (`reportFileName`).
- **Messages** (`admin.report` in `en.json` and `tr.json`): new `since`, `laterNote`,
  `csv.gameStarts`, `csv.finished`, `csv.finishedSeconds`; reworded `summary.profiles`,
  `games.playersGroup`, `players.title`, `players.empty`, `csv.starts`, `csv.online`,
  `csv.abandonedSeconds`; removed `ranges`, `rangesNoAllTime`, `extendedNote`, `games.allTime`,
  `games.sinceGroup`, `games.allTimeRuns`, `games.allTimeStarts`, `games.plays`,
  `csv.allTime*`, `csv.window*`, `csv.seconds` and `csv.playerSeconds`.

**The 10 November columns stay.** Per-player starts, online matches (per player and per game) and
the time of runs left unfinished were only recorded from slice 5.22 on, so they cannot be
backfilled to 7 November. They are kept with the small `*` because they are the only numbers for
online table and room games (Okey and the other table games would otherwise show no activity at
all) and for players who start runs but never finish one. The note says when they start.

Deviations from the brief:
- **Play time** (finished plus unfinished runs) is not marked: its finished part, nearly all of it,
  counts from 7 November; the unfinished-run part only exists from 10 November. The CSV keeps
  the two in separate columns, the unfinished one labelled "(from 10 Nov)".
- **The daily counters start at midnight UTC on 7 November**, the per-player stats at the moment
  the reset ran that day, so per-game runs may include a few hours more than the per-player sums.
- **The kinds note stays** (what Google, Registered, Guest and Unknown mean); it is not a time
  window.
- `apps/web/vitest.config.mts` is new: it gives Vitest the React JSX runtime and the `@/` alias so
  web components can be rendered in a test (the first component test of the web app).

Tests:
- shared `play-report.test.ts` (8): the one window (`STATS_SINCE`, `STATS_SINCE_MS`, no
  `allTimeSince` and no `allTime`); per game only 7 and 8 November are summed (6 November and
  October are left out, a game played only before has no row); stats last played before
  `STATS_SINCE` are skipped while the first millisecond of the day counts; the 5.22 counters;
- web `lib/admin/play-report.test.ts`: the per-game CSV header and row without all-time columns,
  the file names;
- web `components/admin/play-report.test.tsx` (new, 4; `react-dom/server` with
  `NextIntlClientProvider`): the note in English and Turkish, no "all time", "since",
  "tüm zamanlar" or "tarihinden beri" anywhere, the old ranges paragraph gone, the headings of the
  three tables (marks included), the per-game row's numbers, and the sort button names;
- firebase `play-report.test.ts` (emulator): daily documents of 20 October and 6 November and a
  game played only in October are left out, 7 November counts; profiles created in October are
  not counted as new; a stats document last played on 6 November is skipped; `play-stats.test.ts`
  unchanged and passing;
- full run: shared 117, web 247 passed and 1 failed, themes 16, adapter 30, firebase 234 passed
  and 3 skipped; `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build`
  pass. The web failure (`lib/catalog/catalog.test.ts`, "leaves the parked imported games out of
  the catalog") also fails on `origin/main` and is unrelated: a recent catalog sync changed the
  parked games;
- Playwright on `next dev` with a temporary harness route rendering the report from made-up data
  (removed before the commit): Minimal light and dark, Cartoon and Arcade, 1366×900 and 390×844,
  English and Turkish; no page overflow, the phone tables scroll inside their frame.

Owner steps: deploy the functions (the usual workflow on merge). See the
[setup doc](../setup/phase-5.md#528-one-window-in-the-play-report).

Still open:
- Until the functions deploy, the report on ayvago.com comes from the old `getPlayReport`: the
  tables show the new layout, but **New profiles** still counts every profile and games played
  only before 7 November still have a row.

## 5.29 Tavla in the lobby: two-seat tables ✅ code

The owner asked for Okey's lobby system for Tavla ("okey'deki lobi sisteminin aynısını tavla için
de uygula"). Decision and reasons: [ADR 0026](../adr/0026-two-seat-tables.md); behaviour:
[multiplayer spec §7a](../specs/multiplayer.md#7a-tables-for-up-to-four-protocol-23).

What shipped:
- **Which games get a lobby:** `SeedGame.tables` (`packages/shared/src/seed-catalog.ts`), set by
  the studio's catalog generator for every game whose `game.json` has a number of seats in
  `"multiplayer"`. `CatalogGame.tables` is `multiplayer && (tables || players.max > 2)`;
  `isTableGame` reads it, and `tableSize(game)` replaces the four copies of
  `Math.min(MAX_TABLE_SIZE, players.max)` (game page, lobby, table page, profile). Real-time
  two-player games keep rooms.
- **Two-seat tables are duels** (`isDuelTable`, `tableSettingsFor` in
  `packages/shared/src/tables.ts`):
  - `createTable` and `setTableSettings` store `bots: false` for two seats, and `toTable` reads a
    two-seat table without bots whatever is stored. So the opponent's seat never offers "Add a
    bot", and Start stays off until the opponent sits down;
  - the settings form (game page "Open a private table", lobby "Open a table") shows only "Who can
    sit down"; the table page has no settings card, and lobby rows show only "Starts by itself";
  - duel texts in `en.json` and `tr.json`: `lobby.duel.*` (quick-play hint on the lobby and the
    game page, the empty lobby, the seat summary for screen readers), `table.duel.*` (invite text,
    start hint, countdown, "you are the host now", the away notice) and
    `table.leave.body.gameDuel` ("Your opponent wins this game…").
- **Protocol:** `buildStartConfig` fills `peerName` and `peerCharacter` from the other seat at a
  two-seat table, so a game written for rooms finds its opponent. No new message and no adapter
  change.
- **Unchanged and reused:** the rules, `syncLobbyTable`, `cleanupRooms`, quick play, invites and
  the invite centre, recent players, host hand-over and "Leave table" all handled `size: 2`
  already. Room links (`/room/{code}`) stay generated for Tavla, so links shared before the change
  keep working.
- **Studio** (`selchook/retrophile-games`, branch `backgammon-lobby`): `games/backgammon/game.json`
  `"multiplayer": 2` (v1.4.0); `gen-platform.mjs` writes the seat count and `arcadeGame()` adds
  `tables: true`; Backgammon's `onSeatLeave` ends the round as a win for the player who stayed and
  reads the opponent from the seats; `mp-harness.mjs --table` checks the two-seat flow.

Decisions and deviations from the brief:
- **Two-seat tables, not rooms in the lobby** (option a in the brief): the table system already
  took two seats, so the slice needs no backend change. Listing rooms would have meant a second
  lobby summary, room invites and room quick play.
- **No bots at Tavla tables:** a bot opponent is the game's own solo mode.
- **No table settings for Tavla:** hands and turn time are Okey's settings. Tavla keeps its match
  to 5 and has no turn clock; a match-length setting is left for later.
- **The catalog flag lives on `SeedGame`, not in `ayvago.json`:** the manifest is the strict public
  contract for outside developers, and only the platform's own catalog needs the flag.
- The parked-games catalog test listed Bowling Strike and Mini Golf, which the studio retired in
  sync #93 (the test failed on `main`); they are out of the list now.

Tests:
- shared (4 new): duel tables never allow bots (`tables.test.ts`); `summarizeTable` lists a
  two-seat Tavla table with two seats and no uids (`lobby.test.ts`).
- web (5 new): a flagged two-player game is a table game of two seats while Neon Pong stays in
  rooms, Okey keeps four seats (`catalog.test.ts`, with a mocked catalog); a two-seat table reads
  without bots and starts only once both are seated (`table-data.test.ts`); `GHA_START` names the
  other seat as the peer at a table of two, not at bigger ones (`bridge.test.ts`).
- RTDB emulator `firebase/tests/table-duel.test.ts` (6, no rule changed): a host opens a public
  two-seat table with the auto start; one opponent sits down, a third player (seat 2) and a bot
  are refused; the host's start transaction, moves from both seats only, strangers refused; an
  invite from the Tavla lobby (and not with another game's id); the quick-play pointer;
  `syncLobbyTable` lists it with two seats and no uids.
- Full run: shared 120, web 248, themes 16, adapter 30, firebase 240 passed and 3 skipped (the
  opt-in live-trigger tests); typecheck, Prettier and the web build pass.
- **In the browser** (`next start` with `NEXT_PUBLIC_FIREBASE_EMULATORS=1`, the live trigger opted
  in, the studio's new catalog copied in locally and Backgammon v1.4.0 from a `vite preview` of the
  studio branch), 31 checks passed with no console errors:
  - the game page offers Quick play, Go to the lobby and Open a private table, with the duel text
    and no "Play with a friend";
  - the lobby's Open a table form shows only "Who can sit down"; the table is stored with two
    seats and `bots: false`; the table page shows two seats, no Add a bot and no settings card,
    and Start stays off;
  - a second player's lobby lists the table and two players online; the host invites them from
    the table page, the toast arrives, Join seats them, and Start reads "Start the game";
  - both games reach the online menu and Play; each names the other seat; one whole turn played
    on the host's screen shows the same pips on both (moves from both seats in `tableMoves`);
  - the guest's Leave table dialog says the opponent wins; the host's game ends the round ("Your
    opponent left"), the table notice says they can come back; the guest's lobby offers "Back to
    your table", the link brings them back to the running game, and the host's Rematch puts both
    in Play again;
  - two players who tap Quick play at once (TR, phone and desktop) meet at one public two-seat
    table without bots, which starts by itself once both sat down;
  - Okey: the lobby form keeps hands, turn time, bots and visibility, and the game page keeps the
    bot text.
  - **Screenshots:** the Tavla game page and the lobby with an open table, two players online and
    an invite toast, in English and Turkish, on a 1366×900 desktop and a Pixel 7 profile, in
    minimal light and dark, cartoon and arcade; the flow above; Okey's lobby and its form in four
    of those combinations.
- **Studio:** `tsc`, the smoke test and the platform harness for Backgammon;
  `mp-harness.mjs backgammon` (room) and `--table` (two-seat table, the round ends when the
  opponent leaves; it fails without the change); `gen-platform.mjs --live`; `validate:platform`
  (93 manifests). The canary set that `test:changed` picks for the type comment in
  `src/core/registry.ts` passes except Archery, which fails the same way on `origin/main`.

Owner steps ([setup](../setup/phase-5.md#529-tavla-in-the-lobby-two-seat-tables)): merge this
first, then the studio branch; the catalog sync then brings Tavla's flag. No rules, functions or
secrets.

Still open:
- A Tavla game cannot resume after a reload: a player who leaves or reloads loses the round (as
  in a room). Resyncing the position from the host is studio work.
- A match-length setting (3/5/7) for Tavla tables, as a per-game table setting.
- Other turn-based two-player games (Mangala, Reversi, Turkish Draughts …) can join the lobby the
  same way, from the studio alone.

## 5.30 Game logos on the player overlay ✅ code

The owner reported that the old logos were still on the player overlay ("overlayContent'teki eski
logolar duruyor, onları da güncelle"). Before Play and while a game loads, a portrait game's
overlay art (slice 5.24) wrote the game's title as text in Fredoka or the pixel font. The studio
(`selchook/retrophile-games`) now draws a designed logo for every game, so the text looked like the
old logo. Contract: [ADR 0024, amendment](../adr/0024-game-card-art.md#amendment-game-logo-slice-530).

What shipped:
- **Manifest** (`packages/shared/src/manifest.ts`): optional `assets.logo`, a strict
  `{ en, tr? }` map of asset refs (English required, like the manifest's text), validated like
  the other refs (a path or an https URL, plain http only for localhost). Each is a transparent
  PNG of the game's own logo (title art, may include an emblem), at most 640×320. Exported type
  `LocalizedAsset`; `pickLocalized` takes it too. The change stays inside `manifest.ts`, the file
  the studio vendors verbatim.
- **Catalog** (`apps/web/lib/catalog`): `resolveGameArt` resolves `logoUrl: { en, tr? } | null`
  against the entry URL with the same own-assets rule as the cover and the card (coming-soon
  games and generated covers get none). `gameLogoUrl(game, locale)` picks the locale's logo and
  falls back to English; null without a logo.
- **Player overlay** (`components/game/player-cover.tsx`, `game.module.css`): on the game, room
  and table pages a portrait game with a logo shows it as an `<img>` (decorative, lazy, async) in
  place of the text: the locale's logo, else the English one. The logo sits in a fixed box that it
  is fitted into (`object-fit: contain`, anchored bottom-left, never stretched), so trimmed logos
  of any shape come out about the same size:
  - wide stages (desktop): 40 % of the stage wide and 22 % high, 5 % in from the left and bottom;
  - tall stages (phones, the existing container query): 84 % wide and 18 % high, along the bottom.

  The box stays in the bottom 27 % of the stage (22 % on phones), clear of the Play button, the
  spinner, the loading text and the "not responding" state in the middle. The bottom scrim stays, and a soft drop
  shadow keeps the logo apart from bright screenshots. Games without a logo keep the text logo.
- **Landscape games keep their card** (decision). Their overlay shows the 16:9 card, which already
  has the game's logo baked in. Laying `assets.logo` over it would show the logo twice, and
  hiding the baked-in one would need a second, logo-free card. The card's logo stays English in
  Turkish too; a localized card is left for later (see Still open).

Fix on the way: **the "Reload game" button on the overlay** (shown when a game takes too long to
load) used the panel button style, which `game.module.css` defines a second time further down:
dark text and a dark accent outline in the light themes, on the overlay's dark scrim. On the
overlay it now has white text and a light outline in Minimal and Cartoon; Arcade keeps its red
outline.

Deviations: none from the brief. `arcade-catalog.ts` is not touched: the example entries live in
the tests.

Follow-up fix: the mocked-catalog test asserted that Bubble Pop has no logo on the real catalog,
which broke the first logo sync (the studio ships a logo for every game). The mock now strips the
logo from every game but Alien Invaders, so the text fallback is checked whatever the synced
catalog contains; the test passes on the catalog before and after the logo sync.

Second follow-up: the "Sync arcade catalog" workflow read the studio's commit through an
anonymous GitHub API call, which hit the runner's shared rate limit (403, then a 404 for the
"null" commit) twice in a row. It now uses `gh api` with the workflow's own token (the studio
repository is public) and stops with a clear error when the commit cannot be read.

Tests:
- shared `manifest.test.ts` (+3): a logo with both locales or English alone is valid, a manifest
  without one too; a logo without English, with an unknown locale, as a plain string, with an http
  (non-localhost) or a relative ref is rejected; the exact studio entry shape
  (`/games/<slug>/ayvago/logo-en.png`, `logo-tr.png`, typed as `GameManifestInput`) parses and
  resolves the Turkish logo against the studio origin.
- web `lib/catalog/catalog.test.ts` (+5, two existing cases extended with `logoUrl: null`): logos
  resolved against the entry like the card, absolute https refs kept, a missing locale stays
  missing; no logo without one or without own assets; `gameLogoUrl` picks Turkish and falls back
  to English; a mocked `SEED_GAMES` entry with the logo the studio's `arcadeGame()` will generate
  (typed as `SeedGame`) gets both URLs and other games none; every catalog game's `logoUrl`
  matches its manifest.
- Full run: shared 124, web 258, themes 16, adapter 30, firebase 240 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass.
- **In the browser** (`next start`, a local build where `arcadeGame()` temporarily gave Alien
  Invaders and Bubble Pop the logo refs, then reverted; the studio origin routed to local files,
  with the studio's real logo PNGs from its logo branch; the game iframe never answers, so the
  overlay stays in its loading state):
  - Alien Invaders (retro) and Bubble Pop with a logo, Gem Match without (text fallback), in
    English and Turkish, in Minimal light and dark, Cartoon light and dark and Arcade, at 390×844
    and 1280×800: 60 runs, each before Play and after 13 s of loading (spinner, loading text,
    "taking longer than usual" and "Reload game");
  - every run: the locale's logo file requested (`logo-tr.png` on `/tr`), the logo box never
    meets the Play button, no horizontal overflow; the text fallback unchanged.

Owner steps ([setup](../setup/phase-5.md#530-game-logos-on-the-player-overlay)): merge this before
the catalog sync that adds `logo`. No rules, functions or secrets.

Still open:
- Landscape cards keep their English baked-in logo in Turkish. A Turkish card (`card` as a
  `{ en, tr? }` map, or a logo-free card with `assets.logo` on top) would fix it. Done in slice
  5.32 (a card per language).
- The logo could replace the text name elsewhere (the spotlight, the Arcade tiles); not asked for.

## 5.31 Turkish Ö and Ü in the pixel font ✅ code

The owner asked to fix the pixel font's Ö. Press Start 2P squeezes the capitals Ö and Ü to five
rows so their dots fit inside the cap height, which makes them the same shape as ö and ü: the
Arcade theme's headings read "GöKTAŞI" or "SöNDüR", the problem slice 5.7 fixed for İ.

What shipped:
- **The face**, copied verbatim from the studio (`selchook/retrophile-games` `tools/build-tr-font.py`,
  its PR "Ayvago Pixel TR: full-height Ö and Ü next to the İ"): `apps/web/fonts/ayvago-pixel-tr/`
  `ayvago-pixel-tr.woff` (1.1 KB) now also holds full-height Ö (U+00D6) and Ü (U+00DC), copies of
  Press Start 2P's own O and U with the dots one row above the cap height, where the İ's dot
  sits. The İ glyph is unchanged; `OFL.txt` is unchanged.
- **`ayvago-pixel-tr.css`**: `unicode-range: U+0130, U+00D6, U+00DC`. `PIXEL_FONT` already lists
  the face first in every Press Start 2P stack, so nothing else changes.
- Ç, Ş and Ğ keep Press Start 2P's glyphs: their marks sit below the line, and ğ has a descender.
- The marks reach the same height as the İ's dot, so the existing line-height rule (at least 1.5
  where the box clips) covers them.

Deviations: none. Tests: the font is a static asset with no unit tests; `pnpm typecheck`,
`pnpm --filter @ayvago/themes test` and `pnpm format:check` pass, and the glyphs were checked
rendered (full height, dots unclipped) in the studio's games.

Still open: nothing.

## 5.32 Card art per language ✅ code

The owner reported that the logos on the game cards stay English when the language changes ("oyun
kartlarındaki logoları da Türkçe uyumlu yap"). The card art (`assets.card` 640×360 and
`assets.card2x` 1280×720 WebP, slice 5.24) is an in-game frame with the game's logo baked in, and
the manifest had one card per game. The studio (`selchook/retrophile-games`) now renders a Turkish
card next to the English one. Contract:
[ADR 0024, amendment](../adr/0024-game-card-art.md#amendment-card-art-per-language-slice-532).

What shipped:
- **Manifest** (`packages/shared/src/manifest.ts`): `assets.card` and `assets.card2x` take either
  an asset ref, as before (unchanged and still valid), or the localized asset map of `assets.logo`
  (slice 5.30): a strict `{ en, tr? }` map of asset refs with English required. A map without English, an
  empty map or an array is rejected with "asset must be a path, an https URL or an { en, tr? }
  map of them"; a bad ref is reported where it sits (`assets.card`, or `assets.card.tr` inside a
  map), an unknown locale as an unrecognized key. `card2x` is still
  only used together with `card`. New exports: the `MaybeLocalizedAsset` type and
  `localizedAssetMap(ref)`, which reads a single ref as the English (fallback) version. The
  change stays inside `manifest.ts`, the file the studio vendors verbatim.
- **Catalog** (`apps/web/lib/catalog`): `CatalogGame.cardUrl` and `card2xUrl` are now
  `{ en, tr? } | null` maps of absolute URLs, resolved against the entry URL with the same
  own-assets rule as before; a single ref becomes `{ en }`. Pages pick the pair for a locale with
  `gameCardArt(game, locale)`: the locale's card, else the English one, and the 2x copy **in the
  same language as the card**, so a `srcset` never mixes two languages (a Turkish card without a
  Turkish 2x copy is used on its own; a game without a Turkish card uses the English pair). A
  map is not a string, so the types make every call site go through the helper.
- **Call sites**, all in the player's locale:
  - `toTiles` (`lib/catalog/tiles.ts`): the Minimal and Cartoon tiles of every list (home
    shelves, Continue playing, categories, New, Most played, Favorites, search, related games);
  - the home spotlight slides and their thumbnails (`app/[locale]/page.tsx`);
  - `PlayerCover` (game, room and table pages): the landscape overlay's card before Play and
    while loading. Portrait games still use their screenshot and `assets.logo`.

  The game page heading's `visually-hidden` check (any card) and the OG / Twitter images (the
  1920×1080 cover, no card) are unchanged.

Deviations: none from the brief. `arcade-catalog.ts` is not touched; the studio's shape lives in
typed test mocks.

Tests:
- shared `manifest.test.ts` (+4): a card and card2x per locale, English alone, the two shapes
  mixed and a lone card2x map are valid; maps without English, with an unknown locale, empty,
  arrays, and maps with an http (non-localhost), relative, empty or `javascript:` ref are
  rejected (a bad Turkish ref at `assets.card.tr`); `localizedAssetMap` reads a single ref as
  English; the exact studio entry shape (typed as `GameManifestInput`) parses and resolves the
  Turkish card against the studio origin. The existing single-ref card tests pass unchanged.
- web `lib/catalog/catalog.test.ts` (+3; three existing cases now expect `{ en }` maps): a card
  map resolves like a single card (a missing locale stays missing, a lone card2x map is ignored,
  nothing without own assets); `gameCardArt` picks Turkish, falls back to English, keeps single
  refs English in every locale and never pairs a Turkish card with an English 2x copy; a mocked
  `SEED_GAMES` with Mud Rally in the shape `arcadeGame()` will generate (typed as `SeedGame`) and
  every other game with single refs gets the Turkish pair on `tr` and the English pair on `en`.
  The pass-through check over the real catalog holds for both shapes, so it does not depend on
  what the catalog sync ships.
- Full run: shared 128, web 261, themes 16, adapter 30, firebase 240 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass (the first
  build stopped at Next.js's one-time "known security vulnerability" notice; the retry passed).
- **In the browser** (`next start` of a scratch copy of this branch whose `arcadeGame()` gave
  every game the studio's card maps; the studio origin routed to local copies of the real cards,
  stamped "EN CARD" and "TR KART" so the language is visible): the home page in Minimal light
  and dark and Cartoon light and dark, `/en` and `/tr`, at 390×844 and 1280×800 (shelves and the
  spotlight): on `/tr` every card shown and requested is the Turkish one, on `/en` none; no
  horizontal overflow. Mud Rally's landscape overlay before Play in Minimal light, Cartoon dark
  and Arcade at both sizes shows `card-tr-1280x720.webp` on `/tr` and the English card on `/en`.

Owner steps ([setup](../setup/phase-5.md#532-card-art-per-language)): merge this before the
catalog sync that adds the Turkish cards. No rules, functions or secrets.

Still open:
- Another locale needs only its key in the manifest's localized maps (they follow
  `SUPPORTED_LOCALES`) and its cards from the studio.

## 5.33 Facebook sign-in ✅ code

The owner asked for Facebook sign-in next to Google. Decisions and the observed Firebase error
codes: [ADR 0028](../adr/0028-social-sign-in-providers.md).

What shipped:
- **One provider flow** (`apps/web/lib/account/sign-in-flow.ts`, pure, every Firebase call
  passed in): `signInWith(provider)` for `google` and `facebook`. Signed out: a plain sign-in. A
  guest is linked in place (same uid; the profile is marked registered). On
  `auth/credential-already-in-use` or `auth/email-already-in-use` the guest switches to the
  account that has the provider and `mergeGuestAccount` runs with the guest's ID token taken
  before the switch, as before. `lib/account/store.ts` wraps it with popups:
  `signInWith(provider, locale)`, `signInWithGoogle(locale)` (unchanged for callers),
  `continueSignIn`, `connectProvider`, `disconnectProvider`. Facebook asks only for `email` and
  `public_profile`.
- **Same email at the other provider.** When the email belongs to a Google account
  (`auth/account-exists-with-different-credential`, directly or after `email-already-in-use`),
  nothing changes yet: the pending Facebook credential is kept and the buttons are replaced by a
  notice, "This email already has an Ayvago account that signs in with Google. Continue with Google
  to connect Facebook to it.", a "Continue with Google" button and Cancel. Continuing signs in
  with Google (a guest switches and is merged) and links the pending credential. Picking another
  Google account fails with `auth/email-already-in-use` and shows the sign-in error. Cancelled
  popups keep the notice, so the player can retry.
- **Buttons** (`components/account/sign-in-buttons.tsx`): one per enabled provider in the account
  menu (signed out and guest) and on the profile page (signed out and guest): "Continue with
  Facebook" / "Facebook ile devam et" and "Save progress with Facebook" / "İlerlemeni Facebook ile
  kaydet", Meta's colours (white text and the white "f" logo, an inline SVG, on #1877F2), the same
  size as the Google button in every theme. Same errors as Google (popup blocked, network, not
  available, generic with the code); a declined consent (`auth/user-cancelled`) now counts as a
  closed popup for both providers.
- **Sign-in methods on the profile page**: Google and Facebook with Connected / Not connected,
  Connect (`linkWithPopup`) and Disconnect (`unlink`). The last method cannot be disconnected
  (Firebase would allow it; the client refuses, the button is disabled with a hint). Connecting a
  provider account that belongs to another Ayvago account shows "This Facebook account is already
  connected to another Ayvago account." and never switches accounts; one whose email belongs to
  another account shows its own message. A connected Facebook stays listed when the switch is off.
- **No email**: Facebook accounts may share none. The menu and the profile say "Signed in with
  Facebook" ("Signed in with Google and Facebook", locale list format) instead of an address;
  `signedInAs` only shows with an email. The account state carries `providers`.
- **Delete account** re-confirms with a provider the player has (`reauthProvider`: the session's
  provider, else the first connected one), so a Facebook-only player is not sent to Google; same
  cancel semantics.
- **Feature switch**: the Facebook button shows only with `NEXT_PUBLIC_FACEBOOK_SIGN_IN=1`
  (`apps/web/.env.example`, `turbo.json`).
- **Auth domain proxy (prepared)**: with `FIREBASE_AUTH_PROXY_ORIGIN=https://<project>.firebaseapp.com`
  `next.config.ts` rewrites `/__/auth/:path*` and `/__/firebase/init.json` to it (`beforeFiles`,
  `lib/firebase/auth-proxy.ts`; only `https://*.firebaseapp.com` or `*.web.app` origins). The locale
  middleware (`proxy.ts`) now skips `/__/`. Unset, nothing changes. The build log says when it is
  on. There is no CSP in `next.config.ts` or a `vercel.json`, so nothing blocks it.
- **Privacy page** (`/{locale}/privacy`, updated 20 November 2026): what Firebase Authentication
  receives from Google and from Facebook (name, email if shared, profile picture link, the
  app-scoped Facebook user id), that only `public_profile` and `email` are asked, that name and
  picture are not shown on Ayvago, and a **Delete your data** section with the stable anchor
  `#delete-data` (Profile → Delete my account; removing the app in Facebook's settings stops
  sharing; or write to the contact). Neutral wording ("sign in") replaced "sign in with Google"
  in the leaderboard, favorites, username, about and terms texts.
- **Admin report**: a `facebook` player kind (Facebook and not Google; Google wins when both are
  connected) in `getPlayReport`, the report tables, the CSVs and the read-only progress report
  script.
- **Emulator seam**: emulator builds read `window.__ayvagoEmulatorIdentity = { email, id? }` and
  turn every popup (sign-in, connect, re-confirm) into that fake identity, so tests drive the real
  UI. Hooks: `__ayvagoEmulatorSignIn(provider, email, id?)`, `__ayvagoEmulatorContinueSignIn`,
  `__ayvagoEmulatorConnect`; `__ayvagoEmulatorGoogleSignIn(email)` still works.

Deviations:
- No redirect flow for Facebook's in-app browser (as asked): a blocked popup shows the existing
  message.
- The profile picture from Facebook is not used (the avatar stays a preset); Firebase Auth stores
  its link with the provider data, which the privacy page says.
- The emulator's errors carry no credential (production's do, per the Firebase docs for
  `credential-already-in-use` and `email-already-in-use`), so the emulator seam hands the flow the
  fake credential.

Tests:
- web `lib/account/sign-in-flow.test.ts` (17): guest upgrade for both providers, signed-out
  sign-in, switch and merge on `credential-already-in-use` and `email-already-in-use`, errors
  rethrown, the same-email notice for guests and signed-out players, the provider the server names,
  no pending credential, `continueLink` (merge, already linked, another account picked),
  provider ids, `reauthProvider` (a Facebook-only player is never sent to Google), connect and
  disconnect (in use, email in use, cancelled, never the last method), error classification.
- web `lib/firebase/auth-proxy.test.ts` (3): only Firebase Hosting origins, the two rewrites or
  none, and the locale middleware's matcher skips `/__/auth/*` and `/__/firebase/init.json`.
- firebase `social-sign-in.test.ts` (9, the flow against the Auth emulator and the real
  `mergeGuestAccount`): Facebook from a guest keeps the uid with no email; a Facebook login another
  account has switches and merges; the same-email path for a guest (merged, both providers, later
  Facebook alone opens the account) and signed out; another Google account picked is refused;
  Google joins a Facebook-only account; connect and disconnect, never the last; connecting another
  player's Facebook reports `inUse` without switching; a Facebook-only player re-confirms with
  Facebook and is deleted (data and sign-in).
- firebase `firestore.test.ts` (+1): a `facebook.com` token creates and keeps a registered profile
  (no rule change). `play-report.test.ts`: a Facebook player without email is its own kind.
- shared `play-report.test.ts` (+1) and the web report tests count the new kind.
- Full run: shared 137, web 296, themes 16, adapter 30, firebase 250 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. A build with
  `FIREBASE_AUTH_PROXY_ORIGIN` set logs the proxy and sends `/__/auth/handler`,
  `/__/auth/iframe.js` and `/__/firebase/init.json` to the Firebase origin (no locale redirect).
- **In the browser** (`next start` built with `NEXT_PUBLIC_FIREBASE_EMULATORS=1` and
  `NEXT_PUBLIC_FACEBOOK_SIGN_IN=1` on the emulators, Playwright, the fake identity driving the real
  buttons): the signed-out account menu and profile, the guest menu, the profile's sign-in methods
  (Google only, both) and the registered menu in Minimal, Cartoon and Arcade, light and dark, at
  390×844 and 1280×800, in English and Turkish; and the full paths in six theme, size and language
  mixes, each asserted on the resulting uid: signed out on the profile → same-email notice →
  Continue with Google → the Google account with Facebook connected; a guest in the account menu →
  notice → merged into the Google account; connecting another player's Facebook → the "already
  connected" message, no switch; a Facebook-only player without email → "Signed in with Facebook"
  → Delete my account → deleted. The privacy page's `#delete-data` section in both languages.

Owner steps ([setup](../setup/phase-5.md#533-facebook-sign-in)): create the Meta app, enable
Facebook in Firebase Authentication, then `NEXT_PUBLIC_FACEBOOK_SIGN_IN=1`; optionally the
auth-domain proxy for Safari and iOS. No rules or functions to deploy beyond the usual functions
deploy (the report's new kind).

Still open:
- Apple and X sign-in (same flow, a switch each).
- Real-device checks of the Facebook popup (Safari, iOS, Facebook's in-app browser) once the
  Meta app is live; the auth-domain switch if Safari popups fail.
- Production may unlink an unverified Facebook provider when a Google sign-in with the same email
  joins the account (the emulator keeps both); the player can connect Facebook again on the
  profile page.

## 5.34 Adaptive games: portrait on phones, landscape elsewhere ✅ code

The owner wants games to open in landscape on desktops and tablets and in portrait on phones. The
studio (`selchook/retrophile-games`) is adding adaptive games: one build that picks its shape at boot,
with `orientation: 'any'` in its manifest. The player treated `any` like `landscape` (a 16:9 stage
on every device). Contract and reasons: [ADR 0029](../adr/0029-adaptive-orientation.md).

What shipped:
- **The phone rule** (`apps/web/lib/orientation.ts`), identical to the studio's:
  `isPhone({ mobile, screenWidth, screenHeight })` is true when `MOBILE_QUERY`
  (`(hover: none) and (pointer: coarse)`) matches and the screen's short side is under
  `PHONE_MAX_SHORT_SIDE` (600 px). `readDeviceTraits()` reads both from the browser.
  `stageOrientation(orientation, phone)` resolves `any` to `portrait` on a phone and `landscape`
  everywhere else; `portrait` and `landscape` stay as they are.
- **The stage** (`components/game/game-player.tsx`, `lib/use-is-phone.ts`): `useIsPhone()` takes
  the answer once after hydration (`useSyncExternalStore`, "not a phone" on the server) and never
  changes it while the page is open, like the game inside. The stage's `data-orientation` is now
  the resolved shape, so the existing portrait and 16:9 sizing apply unchanged;
  `data-game-orientation` keeps the manifest value for diagnostics and tests. No CSS keys on `any`.
- **Fullscreen** (`locksInFullscreen`): unchanged, adaptive games are never locked.
- **Art** (`artOrientation`): adaptive games' screenshot and card are landscape captures.
  - Arcade tiles (`lib/catalog/tiles.ts`): `landscape` is now true for `any` too, so their
    screenshot is fitted on its blurred copy in the 9:12 frame instead of cropped.
  - Player cover (`components/game/player-cover.tsx`, `game.module.css`): an adaptive game with a
    card shows the card like a landscape game, in a wrapper carrying the card as `--art`. On a
    phone's portrait stage the card is fitted whole (logo included) on a blurred copy of itself;
    the backdrop only exists on that stage, so desktops and tablets never load it. Without a card
    the cover stays as before.

Existing games: the catalog has 82 portrait and 23 landscape games and no `any` game; their stage,
cover, tiles and fullscreen are unchanged (the resolved shape equals the manifest value). The
parked imported games and the local bridge fixture declare `any`: on phones they now get the
portrait stage.

Deviations: the first plan sized the stage with the media query alone in CSS (no hydration step).
The owner then made tablets landscape too, and a media query cannot express the screen's short
side, so the stage is resolved on the client; the server render and the first paint show the
16:9 stage and a phone switches right after hydration, before Play.

Tests:
- web `lib/orientation.test.ts` (+9): the contract's query and threshold, phones held either way,
  tablets (600 px short side and the iPad gen 7 in both orientations) and desktops are not
  phones, reading the traits in a browser and on the server, `stageOrientation` for all three
  values on both kinds of device, `artOrientation`.
- web `components/game/player-cover.test.tsx` (6): landscape games get the card, portrait games
  the composed screenshot art, adaptive games the card with the `--art` backdrop (and the plain
  cover without a card); the stage CSS sizes only resolved shapes (no rule on `any`) and draws the
  adaptive backdrop on the portrait stage only.
- **In the browser** (`next dev` with `AYVAGO_DEV_GAMES=1`, Playwright Chromium, the bridge fixture
  pointed at a local copy that draws the shape it booted in and given Mud Rally's card art, a
  temporary local change not committed): Minimal light and dark, Cartoon and Arcade on a 1440×900
  desktop (stage 782×440, game "LANDSCAPE 1280×720"), an iPhone 13 (stage 356×531, game
  "PORTRAIT 720×1280"), an iPad (gen 7) portrait (687×387) and landscape (781×439), both with the
  media query matching and the game in landscape; before Play and while playing. Retro Snake
  (portrait) and Mud Rally (landscape) measured the same stages as before on desktop, phone and
  tablet. The Arcade tile of the adaptive game uses the landscape screenshot frame.

Owner steps: none ([setup](../setup/phase-5.md#534-adaptive-games)). The studio's adaptive games
reach the catalog through the usual "Sync arcade catalog" PR.

Still open: nothing on the platform. The studio's adaptive games use the same rule
(selchook/retrophile-games).

## 5.35 Portrait cover art for adaptive games ✅ code

The owner asked that adaptive games such as Relic Ruins (`orientation: 'any'`, slice 5.34) show
their cover art in portrait on phones too, while desktops and tablets keep the landscape art.
Until now an adaptive game's phone cover was its 16:9 card fitted whole on a blurred copy of
itself. Contract: [ADR 0029, amendment](../adr/0029-adaptive-orientation.md#amendment-portrait-card-art-slice-535).

What shipped:
- **Manifest** (`packages/shared/src/manifest.ts`, the file the studio vendors as
  `scripts/vendor/manifest.ts`): two optional `assets` fields next to `card` / `card2x`, in the same
  `maybeLocalizedAsset` shape (one ref or `{ en, tr? }` with English required):
  - `cardPortrait`: portrait card art, 360×640 WebP, an in-game frame from a phone (portrait) run
    with the small game logo;
  - `cardPortrait2x`: the same at 720×1280 WebP, only used together with `cardPortrait`, and only
    in the language of the card it sharpens.
- **Catalog** (`apps/web/lib/catalog/index.ts`): `CatalogGame.cardPortraitUrl` and
  `cardPortrait2xUrl` (`{ en, tr? } | null` absolute URLs, resolved like `cardUrl` / `card2xUrl`:
  same own-assets rule, no 2x copy without the card). `gamePortraitCardArt(game, locale)` picks the
  pair with the card's language rule (the locale's card, else English; the 2x copy of the same
  language only); `gameCardArt` now shares that helper. `playerCardArt(game, locale, phone)` is the
  choice: the portrait card for an `any` game on a phone (portrait stage) that ships one, the 16:9
  card otherwise.
- **Player cover** (`components/game/player-cover.tsx`, new `components/game/phone-card-art.tsx`,
  `game.module.css`): for an `any` game with a portrait card, `PhoneCardArt` (a client component)
  follows `useIsPhone` like the stage: the server render, the first paint, desktops and tablets get
  today's 16:9 cover; a phone switches to the portrait card right after hydration, in the same
  render as the stage. The card fills the portrait stage (`object-fit: cover`, anchored at the
  bottom so the logo there is never cropped), `srcset` 360w / 720w at `100vw`. On a wide stage (a
  phone held sideways) a container query fits it whole over a blurred copy of itself; the copy is
  a second `<img>` with the same candidates, so it never costs a second download. Because it is
  rendered on the client only, desktops and tablets never request the portrait art. Every theme
  shows it, Arcade included, like the 16:9 overlay card. Game, room and table pages all use
  `PlayerCover`. Without a portrait card the phone fallback of slice 5.34 stays.
- Fixed `portrait` and `landscape` games: unchanged (a `cardPortrait` in their manifest is ignored).

Other surfaces considered, unchanged:
- **Catalog tiles** (Minimal and Cartoon, every list and search results): 16:9 frames on every
  device; the brief keeps tile shapes. **Arcade tiles**: a 9:12 frame on every device (not only on
  phones) showing the logo-less in-game screenshot under the tile's own title; the portrait card
  carries a baked-in logo, so it would print the name twice, and the frame is not specific to
  phones.
- **Home spotlight** and its thumbnails: 16:9 on phones too.
- **OG / Twitter images**: the 1920×1080 cover, unchanged by the brief.

Deviations: the first build drew the sideways backdrop as a CSS background inside the container
query; Chrome fetched it on tall stages as well (before layout settled), so the backdrop became a
second image with the card's own candidates.

Tests:
- shared `manifest.test.ts` (+3): portrait cards as single refs and `{ en, tr? }` maps at 1x and 2x
  are valid (a lone 2x copy too); bad refs, maps without English, unknown locales, empty maps and
  arrays are rejected at `assets.cardPortrait(.tr)` / `assets.cardPortrait2x`, a misspelt key as
  unknown; the studio entry shape for Relic Ruins parses and resolves the Turkish portrait card
  against the studio origin.
- web `lib/catalog/catalog.test.ts` (+3; two full-object expectations gain the new fields):
  resolution (single refs, maps, independent of `card`, no lone 2x copy, nothing without own
  assets); `gamePortraitCardArt` per locale with English fallback and no mixed-language 2x copy;
  `playerCardArt` for `any` on a phone and off it, without a portrait card, for fixed orientations,
  and in Turkish.
- web `components/game/player-cover.test.tsx` (+5): an `any` game on a phone gets the portrait card
  with its srcset in English and Turkish (and no 16:9 card); off a phone it keeps the 16:9 card and
  renders no portrait art; without a portrait card a phone keeps the 5.34 fallback; fixed
  orientations never get it; the CSS fills the stage, fits it whole only on wide stages and has no
  CSS-background backdrop.
- Full run: shared 140, web 319, themes 16, adapter 30, firebase 250 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass.
- **In the browser** (`next start` of a scratch copy of this branch whose `arcadeGame()` gave the
  `any` games portrait cards; the studio's Relic Ruins art served locally and a temporary 720×1280
  test card stamped "PORTRAIT TEST EN / TR" with the game's logo bottom-left): Relic Ruins before
  Play in Minimal light and dark, Cartoon and Arcade on a 1440×900 desktop (16:9 stage,
  `card-1280x720.webp`, no portrait request), an iPhone 13 (356×531 portrait stage,
  `card-portrait-720x1280.webp` and nothing else of the portrait art, logo whole; `/tr` shows the
  Turkish card) and an iPad (gen 7) portrait (16:9 stage, no portrait request); an iPhone 13 held
  sideways shows the whole card on its blurred copy.

Owner steps ([setup](../setup/phase-5.md#535-portrait-cover-art-for-adaptive-games)): none on the
platform. The studio renders the portrait cards and lists them in its adaptive games' manifests;
they arrive with the usual "Sync arcade catalog" PR, in any order with this one (a phone keeps the
5.34 cover until then).

Still open:
- Studio (`selchook/retrophile-games`): copy the new `manifest.ts` fields into
  `scripts/vendor/manifest.ts`, render `card-portrait-360x640.webp` / `card-portrait-720x1280.webp`
  (and the `-tr-` versions) for adaptive games, and emit `cardPortrait` / `cardPortrait2x` for them
  in the generated `arcade-catalog.ts`.

## 5.36 Catalog sync from a private studio ✅ code
The studio repository became private, so the "Sync arcade catalog" workflow's own token got a 404
for `repos/selchook/retrophile-games/commits/main` and the sync stopped. The workflow now reads the
studio with `STUDIO_READ_TOKEN`, a repository secret holding a fine-grained, read-only token for
`selchook/retrophile-games`, and falls back to `github.token` when the secret is not set (enough
while the studio is public). A failed read without the secret names the missing secret and the
setup step.

- Owner step: `docs/setup/phase-5.md` §5.36 (create the token, add the secret, run the workflow).
- Tests: no code change; the workflow is checked by running it once the secret is set.
- Open: the token expires; renew it before its date (the run fails with the same pointer).

## 5.37 Sitemap dates ✅ code
Search Console listed 236 pages as "Discovered – currently not indexed": nearly the whole sitemap
(about 240 URLs, every page in English and Turkish). That is Google's crawl queue for a young
domain, not an error in the pages. The pages already render on the server with canonical and
hreflang links, guides and JSON-LD. One thing the site could give crawlers and did not was a date:
the sitemap had no `lastmod`, so nothing told Google which pages are new.

- `apps/web/app/sitemap.ts`: each entry gets `lastModified` as a W3C date (`YYYY-MM-DD`).
  - A game page: the game's `addedAt`.
  - Home, New and Most played: the newest `addedAt` among the live games.
  - Multiplayer and each category: the newest `addedAt` among their live games.
  - About, Privacy, Terms and Contact: none, rather than a made-up date.
- `apps/web/lib/seo.ts`: `newestAdded(games)`, the newest `addedAt` among a list's live games
  (coming-soon games do not count, since they are not in the sitemap).
- A game's later updates (a new version, a rewritten guide) do not move its date: the studio's
  catalog has no update date yet.

Tests: `app/seo.test.ts` (+2). Game pages carry their `addedAt` in both locales; home, New and a
category carry the newest live game's date; the info pages carry none; every date is `YYYY-MM-DD`;
`newestAdded` skips coming-soon games and gives nothing for an empty list. Full web run 321
passed; `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. The built
sitemap has 248 URLs, 240 of them dated.

Still open: an update date from the studio (for example the date of a game's last release) would
let game pages move their `lastmod` when they change.

## 5.38 Desktop menu as an icon rail ✅ code
The owner asked for the category menu on the left to collapse: icons by default, the full menu when
the pointer is on it, as on large game portals, and for the page and the game's canvas to use the
width this frees. Decision: [ADR 0025, amendment](../adr/0025-phone-menu-drawer.md#amendment-desktop-icon-rail-slice-538).

- **Desktop (1024 px and wider).** The side menu rests as a 76 px rail of icons (it was a 232 px
  column).
  - **Opening.** Pointing at it (after a 120 ms pause, so a pointer passing by does not open it) or
    tabbing into it opens the full 248 px menu over the page, with a shadow, without moving the page.
    Leaving it closes it again. The hover only applies with a fine pointer (`(hover: hover) and
    (pointer: fine)`); a large touch screen opens it with the toggle.
  - **Resting look.** Every icon keeps its place open or not. The labels fade in and out. The
    current page has an accent bar at the rail's edge, so it reads with the labels hidden. The
    "Categories" heading becomes a thin rule.
  - **Pinning.** The toggle at the top (☰ / ‹) pins the menu open, pushing the page as the tablet
    rail does; the choice is the same remembered `ayvago-rail` setting, applied before the first
    paint. Esc unpins while focus is in the menu.
  - **Themes.** All three themes use their own tokens; Arcade's open menu gets a hard black edge.
- **Tablets and phones** are unchanged: the 72 px rail with tips and its toggle, and the drawer.
- **The game page.** The column is 156 px wider, so the 16:9 stage grows with it (at 1440×900 from
  782 to 938 px wide; at 1920×1080 it fills the column). The player is now never wider than a
  16:9 stage of the height the screen leaves, `min(80dvh, 100dvh − top bar − 36px) × 16/9`, and is
  centred, so on a very wide screen the game is not letterboxed inside a stretched box. Theater
  mode and fullscreen are unchanged.
- Files: `components/shell/shell.module.css` (the desktop section), `rail-toggle.tsx` (Esc unpins
  on desktops too; tips stay tablet-only), `side-nav.tsx`, `nav-link.tsx`, `lib/shell/rail.ts`
  (comments), `components/game/game.module.css` (`.player`).

Checks: Playwright screenshots on desktop (1440×900, 1920×1080, 1280×800), at rest, on hover, with
keyboard focus in the rail and pinned, in Minimal light and dark, Cartoon and Arcade, plus a tablet
(900×1200) and a phone (390×844), which are unchanged. Found and fixed while checking: the open
menu's "Categories" heading was squeezed to nothing by flexbox once the menu was taller than the
screen. `pnpm format:check`, `pnpm typecheck` and the web tests (321) pass, and so does
`pnpm --filter @ayvago/web build`.

Still open: the rail's hover delay and widths are fixed numbers; the owner may tune them after
playing with it.

## 5.39 One menu look on tablets and phones ✅ code
The owner asked for the mobile menu to follow the new desktop menu (slice 5.38). Asked how, the
owner chose to keep the phone drawer with the desktop look, and to open the tablet rail over the
page like the desktop one.

- **Phone (< 640 px):** the ☰ drawer stays (a fixed icon rail would take about 15% of a 360–390 px
  screen from the games). Its items now look like the desktop menu's: 44 px rows, the same icon
  lane and spacing, and the accent bar at the menu's edge beside the current page.
- **Tablet (640–1023 px):** the rail is the desktop's 76 px rail. Its toggle now opens the full
  248 px menu **over** the page, with the same shadow (Arcade: a hard black edge), instead of
  pushing the page. A tap outside the menu, a chosen page, Esc, or the screen changing shape
  closes it, and it is not remembered (`data-rail-open` on `<html>`). The label tips beside the
  resting rail stay.
- **Desktop:** unchanged from 5.38 (hover opens it; the toggle pins it, remembered).
- Code: the rail CSS is one section for tablets and desktops (`@media (min-width: 640px)`) plus a
  desktop-only part (hover and pinning), and one shared block for the look of rail and drawer
  items (`components/shell/shell.module.css`). `rail-toggle.tsx` pins on desktops and opens for
  the moment on tablets; `lib/shell/rail.ts` adds `PIN_WIDTHS` and `RAIL_OPEN_ATTRIBUTE`. A
  tablet player's old remembered "expanded" choice no longer applies on tablets.

Checks (Playwright): tablet at rest (76 px), opened (248 px, over the page), closed by a tap outside
and by choosing a page; the phone drawer; desktop hover, a click followed by leaving (closes),
pinned, and keyboard focus; Minimal, Cartoon and Arcade. `pnpm format:check`, `pnpm typecheck`, the
web tests and `pnpm --filter @ayvago/web build` pass.

## 5.40 Leaderboard polish ✅ code
The owner asked to polish the leaderboards on the game page's side box and the full leaderboard
page: the player's level and character on every row, a podium for the top three, and a clear
"your standing" card. Decision: [ADR 0013, amendment](../adr/0013-player-characters.md#amendment-2026-12-03-level-and-character-on-board-rows-slice-540).

- **Level and character on every row.**
  - `BoardRow` (`packages/shared/src/leaderboard.ts`) gains optional `level` and `characterId`;
    `rowLevel()` and `rowCharacter()` read them, giving null for old rows and bad values.
  - The functions' `PlayerCard` carries both (`playerCard()` in
    `firebase/functions/src/leaderboards.ts`: the level from the profile's `xp` via `levelForXp`,
    the character via `readCharacterId`), so `applyScore`, `moveScores` and `syncPlayerRows` copy
    them with the name and avatar.
  - **Freshness:** a level-up in `finishSession` (ranked or practice) calls the new
    `refreshPlayerRows(uid)`, which rewrites the player's rows on every game; the guest merge does
    the same after moving progress; `syncLeaderboardProfile` now uses it too, and the web app calls
    it after a character change as well as an avatar change (`lib/account/store.ts`). Bounded: at
    most 98 level-ups per player; XP without a level-up rewrites nothing.
  - **Old rows are not backfilled:** they show no level tag and the avatar until the player's
    next improved score, level-up or profile change. Weekly boards renew every Monday.
  - **Privacy:** level and character become public only through board rows; `users/{uid}` stays
    owner-only. No rule change.
  - **UI:** each row shows the character portrait (the lobby's `PlayerFace`, which now also takes
    the avatar preset as its fallback) at 28 px and a "Lv 12" / "Sv 12" tag
    (`components/leaderboard/medal.tsx`).
- **Podium.** Ranks 1–3 get a gold, silver or bronze rank disc and a faint metal tint on their row,
  in the game page panel, the full page and last week's list. The full page opens with a podium
  (`components/leaderboard/podium.tsx`): second, first, third on steps of three heights, the
  faces larger (56 / 72 px) with a metal ring, the name, level and score; the markup stays in rank
  order for screen readers. The metals are fixed colours like the Most played rank chips, with
  dark text on each; Cartoon adds its ink outlines, Arcade square corners and hard black edges.
- **"Your standing" card** (`components/leaderboard/standing-card.tsx`), under the list,
  replacing the extra "⋯" row:
  - the player's rank on a rank tile (metal for 1–3), their face, name and level, their best score,
    and the gap to the next rank up: "3,211 points to #11" (desc number), "… more to reach" (desc
    time), "… faster to reach" (asc time), "… lower to reach" (asc number); "You hold first place!"
    at #1;
  - a nudge when the player (or a signed-out visitor) has no score on that board ("No score from
    you this week yet. Play a run to get on the board!"); none on an empty board, which has its
    own line;
  - logic in `apps/web/lib/leaderboard/standing.ts`: `resolveStanding()` prefers the player's
    row in the cached top list (exact, live, no queries) over the counted standing;
    `nextRank()` takes the row above from the top list, a tie above (`tiedAbove`, now returned
    by `usePlayerStanding`) as the same score, or else the nearest better score from
    `useScoreAbove()` — one `limit(1)` query, only for a player beyond the cached top 100. Passing
    a player takes their score plus one, since ties rank the earlier score first.
  - `usePlayerStanding` now returns `undefined` while loading, so the nudge never flashes for a
    ranked player.
- The panel is split into `LeaderboardPanel` (hooks) and `LeaderboardView` (drawing from data),
  which is how the screenshots below were taken with fixture rows.
- New index: `entries` on `periodKey` ASC + `score` DESC, for the nearest-better query of
  lower-is-better games (deployed with the rules).
- Messages: `leaderboard.level`, `levelLabel`, `podium` and `leaderboard.standing.*` in English
  and Turkish.

Deviations: the full page keeps ranks 1–3 in the list below the podium as well, so the list
still reads top to bottom. The standing card shows for a ranked player even when their row is in
view, since the gap to the next rank is new information there too.

Tests:
- `packages/shared/src/leaderboard.test.ts` (+2): `rowLevel` / `rowCharacter` on new, old and
  malformed rows, and a retired id.
- `apps/web/lib/leaderboard/standing.test.ts` (new, 9): the standing from the top list, ties
  above, the counted fallback (loading / none); the gap for desc and asc boards, ties, a player in
  the cached hundred, beyond it (unknown, then the fetched score), and a stale list.
- `firebase/tests/leaderboards.test.ts` (+3, and the first `finishSession` test checks the new
  fields): a level-up rewrites the player's rows on another game's board and leaves other
  players' rows alone; no level-up rewrites nothing elsewhere; `syncLeaderboardProfile` copies a
  new character, and a retired id as `null`.
- `firebase/tests/firestore.test.ts` (+1): a visitor reads the level and character on a board row
  but not the profile; another player cannot read the profile; the owner can still set a character
  but not a level, and cannot write a row.
- Full runs: shared 142, web 330, firebase 254 passed (3 skipped, the live-trigger variants).
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass.

Checks: Playwright screenshots of the game page side box and the full page with fixture rows
(a temporary dev-only page, removed), desktop 1280 px, a 390 px and a 360 px phone, in Minimal
light and dark, Cartoon and Arcade, in English and Turkish.

Still open: rows written before this slice fill in only as players play; a one-time backfill
script could do it at once if the owner wants. The neighbours ±2 view (spec §5) is still not
built.

## 5.41 Badges: rarity, more badges, a better badge page ✅ code
The owner asked for badge rarity, more badges and a better badge page. Asked how, the owner chose a
daily scheduled count over the progress summaries, mastery per category, level, play-time, record
and run badges, and a badge card in the run rewards. Reasons: [ADR 0030](../adr/0030-badge-rarity-and-backfill.md).

What shipped:
- **Rarity** (`packages/shared/src/achievement-stats.ts`, pure and unit-tested):
  - `rarityTier(share)`: Legendary below 2%, Epic below 8%, Rare below 25%, Common from 25%
    (`RARITY_LIMITS`); the share is holders ÷ players with at least one run;
  - `countAchievementHolders`, `readAchievementStats`, `achievementRarity` (the share, the tier
    and how to write it: a whole percentage rounded down, "Under 1%" or "No player yet");
  - theme tokens `--rarity-common`, `--rarity-rare`, `--rarity-epic`, `--rarity-legendary` (grey,
    blue, purple, gold) in every theme and mode, contrast-tested on surfaces and on the chip's own
    tint.
- **More badges** (`packages/shared/src/achievements.ts`), 17 new, 29 in all:

  | Group | New achievements |
  |---|---|
  | Games finished | `runs-1000` Thousand Club / Binler Kulübü |
  | Category mastery (new group) | `master-arcade` Arcade Ace, `master-action` Action Hero, `master-casual` Casual Connoisseur, `master-puzzle` Puzzle Master, `master-retro` Retro Fan, `master-sports` Sports Star, `master-strategy` Mastermind, `master-card` Card Shark, `master-word` Wordsmith: 5 different live games of the category, or all of them when it has fewer (card 3, word 4) |
  | Records and boards | `best-25` Record Hunter, `best-50` Unbeatable |
  | Levels (new group) | `level-10` Rising Star, `level-25` Veteran, `level-50` Elite |
  | Play time | `hours-5` Long Haul, `hours-24` Round the Clock |

  - `AchievementContext` gains `gameCategories` (live game id → categories); `achievementContext()`
    builds it on both sides (functions `games.ts`, which drops the unused `liveCategories()`; the
    profile page from the catalog).
  - `unlockAchievements` (shared `progress.ts`) unlocks until nothing more does, so the unlock XP
    that crosses a level also unlocks the level badge; `applyRun` counts the run's XP first, so the
    run that reaches level 10 unlocks `level-10`.
  - New icons in the app's set: flame, star, hourglass and medal; mastery badges use their
    category's menu icon.
- **Daily job** (`firebase/functions/src/achievement-stats.ts`, scheduled `computeAchievementStats`,
  every day 04:30 Europe/Istanbul, europe-west1, 540 s, 512 MiB):
  - scans `collectionGroup('progress')` (only `users/{uid}/progress/summary` documents);
  - grants each summary the achievements it meets and does not hold (`backfillAchievements`: a
    transaction per player that reads the summary again, +30 XP each, the profile's `xp`/`level`
    copy updated);
  - counts the holders and writes `stats/achievements` `{ players, counts, updatedAt }`.
  - No index: an unfiltered collection-group scan needs none. One read per player per day.
- **Rules:** `stats/achievements` is readable by anyone, writable by nobody from a client; the rest
  of `stats/` stays closed.
- **Web:**
  - **Profile badges** (`progress-section.tsx`, `lib/progress/badges.ts`): a heading with
    "9 of 29 unlocked", then one section per group with its own count; earned badges first, the
    most recent on top, and those from the last 7 days ringed with a "New" tag; locked ones keep
    their progress bars; every badge shows its rarity chip and share once the stats exist.
  - **New-badge card** (`badge-card.tsx` in `run-rewards.tsx`): after the XP and level notes, each
    new badge gets a card at the top of the stage for 3.2 s: the icon, "New badge!", the name and
    the rarity chip, outlined in the tier's colour. It still takes no clicks. The stats are read
    only when a run unlocked something (`lib/progress/rarity.ts`, one read per page load).
  - Messages: `achievements.<17 new ids>`, `progress.groups.*`, `progress.rarity.*`,
    `progress.rarityShare` / `rarityUnder` / `rarityNone` / `rarityLabel`, `progress.badgesCount`,
    `progress.recent`, `progress.newBadge`; `progress.toastAchievement` is gone. The Turkish share
    ("Oyuncuların %4'ü", "%6'sı", "%40'ı", "%100'ü") picks its suffix from the number's last two
    digits inside `tr.json`.

Deviations from the brief:
- **The backfill runs every day**, not once: it only writes when a summary meets a badge it lacks
  (a new badge, a catalog change, a guest merge), so after the first run it writes almost nothing.
  ADR 0016's "a merge unlocks nothing by itself" now ends at the next daily run.
- **Long play is shown in hours** ("3/5"); `marathon` keeps minutes.
- **Mastery descriptions** say how many games the category needs (`{target}`), since card and word
  have fewer than five.

Tests:
- shared `achievement-stats.test.ts` (9): tier limits, counting (players with a run only, unknown
  ids ignored), reading the document, the share's display and rounding down, no rarity before the
  first run;
- shared `progress.test.ts` (+7): 29 achievements in their groups, mastery per category and its
  target, levels, long play and bests, a pre-5.41 summary gets the new badges on its next run,
  unlocks that reach a level badge, the level badge in the run that reaches it, the lifetime cap
  on achievement XP;
- themes (+5 and 8 pairs): rarity colours readable on surfaces and on their tint;
- web `lib/progress/badges.test.ts` (2) and `components/account/progress-section.test.tsx` (6):
  grouping, order and "New", rarity chips and shares in English and Turkish, nothing before the
  first stats, the badge card with and without stats;
- Firestore rules (3 new): anyone reads `stats/achievements`; nobody writes it (players, admins,
  visitors); the rest of `stats/` stays closed;
- functions in the emulator (`achievement-stats.test.ts`, 4): counts over players with a run
  (other "progress" documents and run-less summaries skipped), the backfill with its XP on the
  summary and the profile and nothing left the next day, zero counts with no players, and a new
  badge on the next accepted run through `finishSession`.
- Screenshots (Playwright, a dev-only fixture page removed before the commit): the profile badges
  and the badge card at 1280 px, 390 px and 360 px, in minimal light and dark, cartoon light and
  dark and arcade, in English and Turkish, with and without stats.

Owner steps: merging deploys the function and the rules ([setup](../setup/phase-5.md#541-badges-rarity-more-badges-a-better-badge-page)).

Still open:
- rarity on public profiles and leaderboard rows, a badge showcase;
- game-defined achievements (`GHA.unlockAchievement`);
- `count()` aggregations instead of the scan past about 50,000 players.

## 5.42 Menu button in the top bar, larger menu items ✅ code
The owner asked for the desktop menu button to sit left of the Ayvago logo, as on large game
portals, and for the menu's buttons and category icons to be a little larger.

- **The toggle moves to the top bar** (`components/shell/top-bar.tsx`), left of the logo, on
  tablets and desktops; it is no longer the first row of the side menu, so the menu starts with
  Home. Phones keep their drawer button in the same spot. It behaves as before: on desktops it pins
  the menu open (remembered), on tablets it opens the menu over the page. Its icon is 24 px, and it
  keeps a tint while the menu is pinned or open.
  - `rail-toggle.tsx` finds the button in the document instead of inside the menu, ignores a tap on
    it when closing a tablet's open menu on an outside tap, and listens for Esc on the button too.
- **Larger items** (one shared style for the rail and the phone drawer): 50 px rows (were 44), 24 px
  icons (were 20) that grow slightly on hover, 1.02 rem labels at weight 600 (700 for the current
  page). The rail is 84 px wide (was 76) and opens to 268 px (was 248), so each icon centres under
  the top bar's menu button (20 px gutter + 22 px).

Checks (Playwright): desktop at rest, on hover and pinned; tablet opened by the button, closed by
the button and by a tap outside; phone (the rail button stays hidden, the drawer button shows);
Minimal, Cartoon and Arcade. The button's and the icons' centres line up at 42 px. `pnpm
format:check`, `pnpm typecheck`, the web tests and `pnpm --filter @ayvago/web build` pass.

## 5.43 Game toolbar polish and one weekly list ✅ code
Two owner requests: polish the buttons on the game page, and fix the home page's "Popular this
week" shelf, which differed from the Most played page's "This week" tab and showed only three games.

- **Why the lists differed.** The shelf ranked by the trend score (quality × growth), and growth is
  zero for any game with no finished run in the last three days, so the shelf kept only the few
  games played since then. The Most played tab counts finished runs in the last 7 days (`plays7d`).
- **Fix.** The shelf now uses `popularThisWeek()` (`lib/catalog/most-played.ts`): the "This week"
  tab's games in the same order, at most 24, with a "See all" link to `/most-played`. The trend
  score still drives the spotlight.
- **Toolbar under the stage** (`components/game/game.module.css`, `game-player.tsx`,
  `vote-buttons.tsx`, `favorite-button.tsx`):
  - the game's name at the left (the page heading is hidden when the art carries the logo);
    hidden on phones, where the bar keeps to one line;
  - framed 44 px buttons with 22 px icons, a hover tint and lift, a press scale and a focus ring;
  - pressed states in colour: like green, dislike and the favourite heart red, others the accent;
  - the like, share-of-likes and dislike buttons as one pill;
  - a divider before the view buttons; fullscreen as the one filled (accent) button;
  - Arcade: square buttons, a hard black edge on fullscreen; phones: frameless buttons as before.

Tests: `lib/catalog/most-played.test.ts` (+3): the shelf lists the week tab's games in its order,
keeps games with no trend score, stops at the limit and is empty without rankings. Web 341 passed;
`pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. Screenshots of
the toolbar in Minimal light and dark, Cartoon, Arcade and on a 390 px phone (the vote pill needs
Firebase, so it was checked in code only).

## 5.44 Game tile polish ✅ code
The owner asked to polish the game cards. Minimal and Cartoon change; Arcade keeps the games
portal's card as it is (`components/catalog/catalog.module.css` only).

- **Shape and motion:** `--radius-lg` corners; on hover or keyboard focus the tile lifts 4 px with
  `--shadow-lg` and an accent-tinted edge, the title turns to the accent colour, and a press sinks it
  slightly. Keyboard focus also draws a soft accent ring. The image zoom and scrim stay; the play
  button is 56 px with a soft accent ring.
- **Tags in one row, right under the title.** The footer was two tag rows pinned to the bottom of
  the card, which left an empty band under every short title. It is now one 20 px row just under
  the title; tags that do not fit fade out at the end (the multiplayer tag still comes first).
  The primary category keeps the accent tint, the others are neutral grey pills. Every card keeps
  the same height (narrow cards still give titles two lines).
- **Arcade:** unchanged (two tag rows, the portal's square tags).

Checks: screenshots of a category grid with real card art (a local static server of the studio's
`public/`, `AYVAGO_DEV_ARCADE_ORIGIN`) in Minimal light and dark, Cartoon and Arcade at 1440 px and
on a 390 px phone, with a hovered tile. Web tests (341), `pnpm format:check`, `pnpm typecheck` and
`pnpm --filter @ayvago/web build` pass.

## 5.45 Profile page polish ✅ code
The owner asked to polish the profile page so it feels like a player's home, not a settings form.
UI only: no rules, functions or data changes.

- **Hero** (`profile-hero.tsx`): the player's character large in a tinted frame (the avatar when
  no character is chosen, as on board rows), the level ring on the frame's corner, the name, the
  email or sign-in methods, the member-since date, the level with its XP bar, and four headline
  tiles: games finished, different games, badges x/29 and play time. The level shows from the
  profile's `xp` at once; the tiles wait for the progress summary. Guests get a callout that jumps
  to the Account section's sign-in buttons.
- **Sections in order**, each with an anchor: Progress and badges (`#progress`), Personal bests
  (`#bests`, with Recent players under it), Settings, Account and Data. `profile-nav.tsx` is a
  sticky column beside them when the page is at least 940 px wide, a sticky chip row under the top
  bar below that, and five equal tabs (icon over the name) on phones. The section being read is
  marked with `aria-current="location"` (an `IntersectionObserver`). The page measures its own
  width with a container query, so the rail's state never matters.
- **Progress and badges:** the level and the four headline counters moved to the hero; the section
  keeps categories, records beaten, how XP is earned and the grouped badges. Each group shows its
  earned badges and the next one to earn; "Show all 29 badges" opens the rest (they stay in the
  page with `hidden`, so find-in-page and the 5.41 order are unchanged).
- **Personal bests** (`profile-bests.tsx`, `lib/account/bests.ts`): each game's card art in the
  page's language (`gameCardArt`, else the cover, else the generated gradient), its name, the score
  label and the best in the game's format, as a link card to the game. The most recently played
  come first, then the rest by title; six show, "Show all (n)" opens the rest. The empty state has
  a "Find a game" button.
- **Settings and Account** (`setting-row.tsx`): one row per setting, the title and hint on the left
  and the control on the right from 720 px, stacked on phones. The two on/off settings are switches
  (a native checkbox with `role="switch"`, focus ring, `data-show-online` kept), the language is a
  segmented control, the character picker keeps its five-card grid with the check mark (a hard
  shadow on Arcade). Sign out and the sign-in methods are rows of the Account card.
- **Data and danger zone:** "Download my data" is a row; deleting the account sits in its own
  danger-tinted box, and the final confirmation is the one filled red button.
- **Signed out:** the five characters over a welcome card with what an account brings, the sign-in
  buttons and a "Browse games" link next to the note that guests can play without an account.
- **Themes:** semantic tokens only; Arcade keeps square corners and hard black edges and shadows
  (as the leaderboard's standing card does), Cartoon its thick borders.
- **Accessibility:** a visually hidden `h1` above the hero, then `h2` per section, `h3` per row; the
  section nav is a labelled `nav`; every existing `data-testid` stays (`profile-name`,
  `progress-section`, `character-picker`, `sign-in-methods`) and new ones mark the hero, the nav,
  the bests, the empty state, the guest callout and the danger zone.

**Deviations.** The best weekly rank is not in the hero: the client has no per-player list of board
places (it would take one query per game), so it waits for a server-side summary. The page no
longer counts favorites and recently played games in the identity card.

**Tests.** `lib/account/bests.test.ts` (order, games that left the catalog) and
`components/account/profile-home.test.tsx` (the hero with and without a character and summary, a
guest's callout, six bests with formatted scores and "Show all", the empty state); the badge test
checks the folding. Web tests (348), `pnpm format:check`, `pnpm typecheck` and
`pnpm --filter @ayvago/web build` pass. Screenshots of a fixture page (deleted before the commit)
signed in, as a guest, with no bests and signed out, in Minimal light and dark, Cartoon and Arcade,
English and Turkish, at 1366 px and on 390 px and 360 px phones, with no horizontal scroll.

**Still open.** The best weekly rank in the hero; public profile pages.

## 5.46 Home page polish ✅ code
The owner asked to polish the home page in the visual language of slices 5.38–5.45 (the icon rail,
the framed toolbar buttons, the game tiles and the profile page). UI only: no rules, functions or
data changes; the page is still statically rendered.

- **Quick category chips** (`category-chips.tsx`, a server component): a labelled `nav` of pills
  at the top of the page, one per category that has games (icon from `category-icon.tsx`) and
  Multiplayer, linking to `/c/<category>` and `/multiplayer`. One row that scrolls sideways when it
  does not fit; its edges fade where more pills follow through a CSS scroll-driven animation
  (`animation-timeline: scroll()`), so it ships no script. Browsers without it show no fade.
- **Section headers** (`shelf-header.tsx`, hook-free so the server shelves and the client
  "Continue playing" shelf share it): a small icon tile (the accent on a wash of it), the `h2`,
  and "See all" as a framed pill with a chevron like the game toolbar's buttons. Icons: clock for
  Continue playing, star for Spotlight, flame for Popular this week, sparkle for New, the
  category's own icon for each category shelf and the users icon for multiplayer. The "See all"
  links get a full accessible name, "See all: New on Ayvago" (`home.seeAllNamed`), which starts
  with the visible label. The spotlight's eyebrow heading became the same header.
- **Rows** (`shelf-scroller.tsx`): the row fades out at the side where more tiles follow (a mask
  driven by the scroller's existing edge state, `data-more-start` / `data-more-end`), the arrows
  are framed 44 px buttons with the toolbar's hover, press and focus states, and the list has room
  above and below for the tiles' hover lift and shadow. Sections are 44 px apart (32 px on phones).
- **Rank numbers on "Popular this week"**: each tile gets a rank chip in its top end corner, gold,
  silver and bronze for the top three like the Most played page (`medal()`), with a visually
  hidden "Rank 1" (`mostPlayed.rank`); the chip rides along with the tile's hover lift.
- **Spotlight** (`spotlight-carousel.tsx` and its CSS module): the badge moved from the art into
  the text panel, above the title, with an icon for its reason (flame trending today, trophy
  popular this week, star featured, sparkle new); "Trending today" is filled, the others are soft.
  A bigger title (up to 2.5 rem on wide screens), a description of two lines on phones and three
  on wide screens, and a 48 px Play button on every size (full width on narrow phones; it was
  hidden on phones before). On wide screens the art fills its half of the card whatever the text
  panel's height. The text panel has a soft accent wash; hovering the card tints its edge and
  zooms the art a little. Prev and next moved from the slide's edges into one framed group with
  the stop / start button beside the progress bar and the position, so phones get them too, next
  to the swipe. Larger thumbnails (up to 112 px) with an accent ring on the current one.
- **Empty and partial states:** "Continue playing" stays out of the page when the player has no
  recent games, and "Popular this week" while the ranking job has counted no plays, so the page
  flows from the chips to the spotlight and on to New without a gap. A row that fits shows no fade
  and no arrows.
- **Themes:** semantic tokens only (the rank medals keep the Most played page's fixed colours, as
  they sit on card art). Arcade keeps square corners, ink borders and hard shadows, and the pixel
  font on the pills, the badge and Play; Cartoon gets its ink outline and offset shadow.
- **Accessibility and motion:** every carousel feature stays (region and slide roles, labels,
  arrow keys, Home and End, the pause on hover, focus and touch, the live region, the stop
  button, which is left out under reduced motion). Reduced motion turns off the new transitions
  (chips, pills, arrows, the art zoom and the thumbnail lift).

**Deviations.** The spotlight's stop button no longer keeps its space under reduced motion: it now
sits in the button group, so the progress bar grows by one button when the preference is read after
hydration. "Popular this week" stays hidden when empty rather than showing an empty state, since
it means the ranking job has not counted plays yet.

**Tests.** `components/catalog/home-sections.test.tsx` (the header's icon, heading and named "See
all" pill, the label at the start of the name in both locales, the chips' links and labelled nav,
the spotlight's badge and Play inside each slide link, the prev / stop / next group, no controls for
one slide, the Turkish labels). Web tests (357), `pnpm format:check`, `pnpm typecheck` and
`pnpm --filter @ayvago/web build` pass. Playwright checks of next, End and a phone swipe, and
screenshots with the studio's card art and a temporary rankings fixture (removed before the
commit) in Minimal light and dark, Cartoon and Arcade, English and Turkish, at 1440 px, 1024 px
and on 390 px and 360 px phones, with no horizontal scroll; again with no recent games and no
plays counted.

**Still open.** A preview video in the spotlight (UI spec §3.1); a "Top rated" shelf.

## 5.47 Category pages polish ✅ code
The owner asked to polish the category pages, in the visual language of slices 5.43–5.46 (the
framed toolbar buttons, the game tiles, the profile page and the home page). The list layout is
shared, so `/new`, `/multiplayer` and `/favorites` got the same parts. UI only: no rules,
functions or data changes; the category, New and Multiplayer pages are still statically
generated.

- **Hero** (`list-hero.tsx`, hook-free): the page's icon in a 76 px tile (the category's own icon,
  sparkle for New, users for Multiplayer, heart for Favorites), the `h1` with the game count as a
  chip, and the intro, on a soft wash of the accent. The long category intros (the SEO text of
  slice 3.5) stay whole in the server HTML; CSS clamps them to two lines and a small client toggle
  (`list-intro.tsx`, a button with `aria-expanded` and `aria-controls`) opens them. It hides itself
  when the text fits anyway; intros under 120 characters are rendered without it.
- **Category switcher:** the home page's chips (`category-chips.tsx`) above the hero of every list
  page, with the current category (or Multiplayer) marked `aria-current="page"` and filled with the
  accent. On phones the row scrolls itself (not the page) so the current pill is in view
  (`reveal-current-chip.tsx`).
- **Sort and filter** (`list-browser.tsx` over the pure `lib/catalog/list-view.ts`): a labelled
  group of toggle buttons (`aria-pressed`) and a "Multiplayer only" toggle, run in the browser over
  the tiles the server rendered. Category pages offer Popular (their ranking order) / New
  (`addedAt`) / A–Z (titles compared with `Intl.Collator` in the page's language, so Turkish
  letters sort correctly); New offers New / A–Z. The filter only shows on a list with both kinds of
  games and announces the new count in a status region. The state is kept in the address
  (`?sort=new`, `?mp=1`; the default and an off filter are left out) with `history.replaceState`
  and read after hydration, so the server HTML and the first render are always the page's own
  order: what search engines read is unchanged, and the canonical URL stays the plain page.
  `TileData` gained `addedAt` for the New sort.
- **Grid:** the home shelves' tile size (five columns at 1440 px, three at 1024 px, two on phones);
  Arcade keeps the portal's narrower cards but now keeps two columns on a 360 px phone (it fell to
  one). On the Popular sort the top three get the 5.46 rank chips with gold, silver and bronze
  medals (visually hidden "Rank 1"), only when the ranking job has scored a game of the list
  (`hasRankScores()`); without scores the order is catalog order and no chip shows.
- **More categories** (`category-cards.tsx`): a card per other category (and Multiplayer) with its
  icon, name and game count under the grid; "Browse by category" on New and Multiplayer.
- **Empty states** (`empty-state.tsx`): an icon tile, a title, a line of help and a call to action.
  Favorites with nothing saved shows "No favorites yet" with "Browse games"; the Most played tabs
  (the "Yours" list replaced the Recently played page, which `/recent` redirects to) use the same
  card.
- **Themes:** semantic tokens only (the rank medals keep their fixed colours, as on the home page).
  Arcade keeps square corners, 3 px ink borders, hard shadows and the pixel font on the chips,
  segments and buttons; Cartoon gets its ink outline and offset shadow. Reduced motion turns off
  the new transitions.

**Deviations.** The UI spec's "Top rated" sort, tag filters and paginated URLs are not built: the
lists are at most a few dozen games and render whole. `/multiplayer` has no sort control: its
server order is catalog order (not a ranking), and offering "Popular" would mean changing what
the server renders. The favorites page has no count chip (the list is only known in the browser).

**Tests.** `lib/catalog/list-view.test.ts` (parsing and writing `?sort=` / `?mp=1` with
fallbacks and round trips, the default sort keeping the server order, New with ties in server
order, A–Z with Turkish letters and numbers, the filter and when it is offered);
`lib/catalog/catalog.test.ts` (`hasRankScores`); `components/catalog/list-sections.test.tsx` (the
hero's h1, count chip, whole intro and toggle wiring, the switcher's single `aria-current`, the
labelled sort group with the default pressed, the filter only for mixed lists, no toolbar without
sorts, medals on the top three of a ranked list only, the category cards and the empty state, in
English and Turkish). Web tests (388), `pnpm format:check`, `pnpm typecheck` and
`pnpm --filter @ayvago/web build` pass. Playwright checks of each sort and the filter (order,
address, status text), a reload with `?sort=new&mp=1`, Turkish A–Z, the server HTML keeping the
default order with `?sort=az`, and "Read more"; screenshots with the studio's card art and a
temporary rankings fixture (removed before the commit) in Minimal light and dark, Cartoon and
Arcade, English and Turkish, at 1440 px, 1024 px and on 390 px and 360 px phones, with no
horizontal scroll, for a category, New, Multiplayer, Favorites (empty and filled) and Most played.

**Still open.** A "Top rated" sort and tag filters (UI spec §3.2); a game count on the favorites
hero.

## 5.48 Game page polish ✅ code
The owner asked to polish the game page in the visual language of slices 5.43–5.47 (the framed
toolbar buttons, the game tiles, the home page's section headers and chips, the category pages).
The 5.43 toolbar under the player stays as it is. UI only: no rules, functions or data changes;
the page is still statically generated and makes no new Firestore reads (the facts come from the
catalog and the hourly `rankings/catalog` document the page already read for related games).

- **Details header** (`components/game/game-header.tsx`, hook-free): the game's categories, primary
  first, and Multiplayer for online games as the home page's chips (`CategoryChips`, linking to
  `/c/<category>` and `/multiplayer`, none marked current), then a row of facts as small chips:
  players (`game.players`), the share of likes from 20 votes (`game.liked`, "93% liked" / "%93
  beğeni") and the plays of all time in compact notation (`mostPlayed.plays`, "12.8K plays"). A
  fact the rankings do not know yet is left out. The `h1` stays visually hidden when the card art
  above carries the logo (the slice 5.24 owner request); games without art show it.
- **Online card**: the list pages' accent wash, the section header with the users icon, and the
  Quick play / lobby / Create a room buttons at 48 px with the toolbar's corners, hover tint and
  lift, press and focus ring (Arcade: square, ink edge, pixel font; Cartoon: offset shadow). The
  shared `friendButton` / `secondaryButton` gained the hover, press and focus states everywhere
  (room and table pages too); the overlay's "Reload game" keeps its light outline on the scrim.
- **Written guide** (`game-guide.tsx`): each part is a card with the home page's section header
  (`ShelfHeader`: icon tile and `h2`): About (info), How to play (numbered accent discs), Controls,
  Tips and Features (side by side when the column is at least 760 px wide, a container query),
  the FAQ and Tags. Controls: one row per input with its icon (keyboard, touch, mouse, gamepad,
  tilt); the keyboard row draws its keys as `<kbd>` key caps (`splitKeyCaps` in
  `lib/catalog/game-page.ts`: the four arrows, single letters and digits, named keys such as Space
  / Boşluk, Enter, Esc, Shift, Tab, Backspace and WASD; Turkish suffixes such as "Enter'a" stay
  text, "A" and "I" opening a sentence stay words, a number after a name in capitals such as "DROP
  5" stays text). Inputs the guide does not describe are chips with their icon. Tips and
  features are icon lists (a bulb on the warning colour, a check on the success colour). Each FAQ
  question is a native `<details>` disclosure with the `h3` inside its `summary` and a chevron; the
  answers stay in the HTML and the `FAQPage` JSON-LD is unchanged. Games without a guide get the
  same cards for About and the input chips.
- **Tags** as chips: a tag that names a category links to its page, `multiplayer` to
  `/multiplayer` (`tagHref`); the others are plain chips.
- **Side column**: the leaderboard card with the section header and the trophy icon (the 5.40
  panel inside is unchanged), the ad banner under it, then **"You may also like"** with the home
  page's header and a "See all" pill to the game's primary category ("See all: Strategy games"),
  and the 5.44 tiles: two columns under the side column on wide screens, the home page's scrolling
  shelf (`ShelfScroller`, edge fades, arrows) on one column.
- **Layout**: on wide screens the main column sits beside the side column, with the related games
  under the leaderboard (grid areas). Below 1100 px the page is one column in the order player and
  toolbar, header, online card, leaderboard, guide and tags, related games (the main column's
  wrapper becomes `display: contents`; the side column keeps its `aside` landmark). Phones use
  16 px gaps and card padding; no horizontal scroll at 390, 360 and 320 px. Theater mode hides the
  side column and the related games.
- **Themes:** semantic tokens only. Arcade keeps square corners, 3 px ink borders and hard
  shadows on the cards and key caps; Cartoon its ink outline and offset shadow. Reduced motion
  turns off the new transitions.

**Deviations.** The title stays visually hidden for games with card art (all live games today),
as the owner asked in slice 5.24; the header's chips and facts carry the page instead. There is
no rating other than the share of likes, so "rating" is that share. The related list keeps its
six games and no rank chips.

**Tests.** `lib/catalog/game-page.test.ts` (key caps: arrows, letters, named and Turkish keys,
suffixes, capital names and numbers, sentence-opening "A" / "I", every synced keyboard row kept
intact; `tagHref`; `gameFacts` with and without rankings and under 20 votes);
`components/game/game-header.test.tsx` (hidden and visible `h1`, the chips' links and labelled
nav, facts present and left out, the Turkish labels); `components/game/game-guide.test.tsx`
updated (section headers, key caps only on the keyboard row, FAQ disclosures with the answer in
the HTML, tips and features side by side, input chips with icons). Web tests, `pnpm
format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. Playwright: the FAQ
opens with Enter in every theme, the tag and "See all" links, theater mode, no horizontal scroll at
1024, 390, 360 and 320 px; screenshots before and after with the studio's card art and a temporary
rankings fixture (removed before the commit) of Backgammon (a table game), Air Hockey (a room
game) and Asteroid Storm in Minimal light and dark, Cartoon and Arcade, at 1440 px and on a 390 px
phone, and Backgammon in Turkish.

**Still open.** A visible title for games with art if the owner wants one; a developer line and
an "Added on" date in the header; screenshots or a preview video in the guide.

## 5.49 Favorites page polish ✅ code
The owner asked to polish the favorites page (`/favorites`) in the visual language of slices
5.44–5.48, reusing their parts: the 5.47 list hero, sort control and empty state, the 5.46 chips,
section headers and shelves, and the 5.44 tiles. UI only: no rules, functions, Firestore schema or
data changes; the page is still statically generated, stays `noindex`, and makes no new Firestore
reads (the play counts come from the hourly `rankings/catalog` document the other pages read).
`LibraryList` is only used by this page (`/recent` redirects to the Most played page's "Yours" tab
since slice 5.27), so no other page changed; the shared parts it touched are listed below.

- **Hero** (`ListHero`): a filled heart in the icon tile and, once the browser's library is read,
  the count chip ("8 games"; left out while empty, where the empty state speaks). The list is only
  known in the browser, so the server renders the hero and a quiet placeholder of the list's
  height (`aria-busy`), and neither the empty state nor the shelves flash in before the favorites
  are read (`useLibraryReady()` in `lib/library.ts`).
- **Sort and filter** (`favorite-parts.tsx` over the pure `lib/catalog/favorites-view.ts`): the
  list pages' segmented control with Recently added (the library's own order, latest first) /
  A–Z (`Intl.Collator` in the page's language) / Most played (plays of all time from the rankings,
  offered only once a favorite has plays; ties keep the library's order). Under it the home page's
  category chips as toggle buttons (`aria-pressed`), "All" first and then only the categories of
  the player's favorites (primary and secondary, in the catalog's order), shown when they span two
  or more; the chosen pill is scrolled into view on phones (`RevealCurrentChip` now takes a
  selector) and a status line announces the count. The state is kept in the address (`?sort=az`,
  `?cat=puzzle`; the defaults are left out) with `history.replaceState`, read after hydration. A
  category the player no longer has a favorite in falls back to All. `TileData` gained
  `categories` (every category of the game) for the filter.
- **Remove and undo**: each card has a filled-heart button over its top end corner, beside the
  tile's link (never inside it), named "Remove Block Drop from favorites". It shows on hover and
  keyboard focus with a mouse and is always there on touch screens; it rides along with the tile's
  hover lift. Removing (`removeFavorite`, through the library store, so a signed-in account's copy
  is written as before) shows a bar at the bottom of the screen, "Block Drop removed from
  favorites" with Undo and a close button, for 6 s; the timer waits while the pointer or the focus
  is on the bar, Escape closes it, and a status line that stays in the page announces each removal.
  Undo (`restoreFavorite`) puts the game back at its old place in the order. A removal by keyboard
  moves the focus to Undo; after an undo it returns to the restored card's button, and when the
  bar closes while focused it goes to the card that took the removed one's place.
- **Best score**: cards of games with a personal best in the library show it over the bottom end
  corner of the art (a trophy and the score in the game's format, `formatScore`; the card's logo
  is bottom left), with a visually hidden "Your best:". `GameTile` gained an optional `overlay`.
- **Continue playing**: the home page's `ContinueShelf` follows the list (and the empty state)
  when the player has recently played games.
- **Empty state** (`EmptyState`, which gained optional `children`): a filled heart, "No favorites
  yet", "Tap the heart under any game and it waits for you here.", three step pills (open a game,
  tap the heart, find it here) and "Browse games"; then "Continue playing" and the home page's
  "Popular this week" shelf (12 games, rank chips), or "New on Ayvago" while the ranking job has
  counted no plays, so the page is never a dead end.
- **Sync note** (`favorites-sync-note.tsx`): an info card at the end of the page that says where
  the favorites live: this browser only (signed out), the guest account on this device, or synced
  with the account. Signed-out players get a "Sign in to keep them everywhere" link to the profile
  page, guests to its Account section; local builds without Firebase get no link. While the
  account loads the card keeps its place, empty.
- **Themes and phones:** semantic tokens only, apart from the best score chip, which sits on card
  art with the tile badges' fixed colours. Arcade keeps square corners, 3 px ink edges, hard
  shadows and the pixel font on the controls; Cartoon its ink outline and offset shadow. Phones
  keep the 16 px gutters, the two-column grid and the sort across the width (long sort names take
  two short lines, so the Arcade pixel font fits), and the category pills scroll in their own row.
  Reduced motion turns off the new transitions and the bar's slide-in.

**Deviations.** The "Most played" order is the platform's plays of all time, not the player's own
(those need per-player stats reads the page does not make). One removal at a time can be undone:
a second removal replaces the bar, and the first stays removed. The component tests render to
static markup like the rest of the web tests (the web app has no DOM test environment);
interactions (keyboard remove, Undo, Escape, the timer, the address after a reload) were checked
in Playwright.

**Tests.** `lib/catalog/favorites-view.test.ts` (which sorts are offered, the favorites'
categories and when the filter shows, reading and writing `?sort=` / `?cat=` with fallbacks and a
round trip, the applied category's fallback, each order with ties, Turkish A–Z, the filter);
`lib/library.test.ts` (`insertFavorite` clamping and no duplicates; `removeFavorite` /
`restoreFavorite` over a stand-in storage: the change event, the old place restored, bests left
alone, -1 for a non-favorite, and both changes written to an attached account);
`components/catalog/favorites.test.tsx` (the remove button beside the link with its label and
filled heart, the best score inside the tile, the toolbar's labelled groups, pressed states and
status line, no toolbar with nothing to choose, the undo bar and its status line, the empty
state's steps in order, the sync note for each kind with and without its link, `syncKind`, the
server render with no count, no empty state and no shelves, in English and Turkish);
`list-sections.test.tsx` updated for the new empty text. Web tests (440), `pnpm format:check`,
`pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. Playwright: remove with Enter moves
the focus to Undo, Undo restores the order and focuses the card's button, the bar closes after
6 s and with Escape, `?sort=az` survives a reload; screenshots before and after with the studio's
card art and a temporary rankings fixture (removed before the commit), with eight favorites,
recently played games and three bests seeded in `localStorage`, filled, empty and with the undo
bar, in Minimal light and dark, Cartoon and Arcade, at 1440 px and on a 390 px phone, the empty
page in Turkish, with no horizontal scroll.

**Still open.** Undoing several removals; the player's own play counts as an order; a "Clear all"
action.

## 5.50 Search page polish ✅ code
The owner asked to polish the search results page (`/search`) in the visual language of slices
5.44–5.49, reusing their parts: the 5.47 list hero, sort control, grid, category cards and empty
state, the 5.46 chips, section header and shelves, the 5.49 pressed chips and `RevealCurrentChip`,
and the 5.44 tiles. UI and search logic only: no rules, functions or data changes and no new
Firestore reads (the "Popular" order and the shelf come from the hourly `rankings/catalog`
document every catalog page reads). The page stays `noindex, follow` and is rendered per request
from its address, so the server HTML is the state the address asks for.

- **Hero** (`SearchHero` in `components/search/search-view.tsx`, on the list pages' hero classes):
  the search icon in the 76 px tile, the title "Search games" or "Results for “snake”", the result
  count as a chip ("4 games"; left out with no results, where the empty state speaks) and a large
  field under the title with a clear button (Escape clears too) and a Search button. It is a plain
  GET form, so it works without JavaScript; with it the results follow the typing and submitting
  only closes a phone's keyboard. The empty page takes the focus (the top bar's search icon leads
  here on phones); a results page does not, so a phone's keyboard does not cover the results. The
  browser title carries the query ("“snake”: search").
- **Matching** (`lib/catalog/search.ts`, pure): every query word must be found, and the best place
  it is found scores: a title word starting with it, inside a title ("ball" in "Pinball"; also
  across words written together, "titos" for "Tito's", only from a word start), a tag or slug
  word, a word of one of the game's category names (English and Turkish, and Multiplayer / Çok
  oyunculu), then a description word of three letters or more (the page's language; the top bar
  leaves descriptions out to keep its data small). An exact title adds 1000, a title starting
  with the whole query 400. Ties keep the "Popular" order. Folding removes accents and case and
  maps ı İ ş ğ ç ö ü to i i s g c o u, so "yilan", "YILAN" and "yılan" are the same; "game",
  "games", "oyun", "oyunu", "oyunlar(ı)" are dropped while other words remain ("yılan oyunu").
  Titles of both languages match on either page.
- **Highlight**: the query is marked in the result titles with the CSS Custom Highlight API, so the
  shared tile is unchanged; browsers without it show plain titles. CSS Modules rename a highlight
  like a class, so it is named after the module's `.match` class.
- **Matching categories**: when the query names a category or Multiplayer (three letters or more,
  every word: "puzzle", "bulm", "card games", "çok oyunculu") the list pages' category cards with
  their game counts sit above the games.
- **Filter and order** (`lib/catalog/search-view.ts`, pure): the results' categories as the home
  page's chips with their result counts, "All" first, toggled with `aria-pressed` (shown only when
  a category would narrow the results), and the list pages' segmented control with Best match /
  Popular (the category pages' rating order) / New / A–Z (`Intl.Collator` in the page's language).
  Query, category and order are kept in the address (`?q=snake&cat=arcade&sort=new`; the defaults
  are left out) with `history.replaceState`; a navigation to the page (a popular search, "Did you
  mean", "Clear search", the top bar) brings the new state from the server. A status line reads
  the count out once the typing pauses (not on every key) and when a category narrows the list.
- **Empty query**: an intro line, "Popular searches" (eight suggested queries per language from
  the message catalog, each tested to find games), the home page's "Popular this week" shelf (or
  "New on Ayvago" while the ranking job has counted no plays), and "Browse by category" cards.
- **No results**: the 5.47 empty state with the query ("No games for “zzqx”"), spelling help, a
  "Did you mean Snake?" link when a title word, tag or category name is one edit away (two from
  six letters on, swaps of neighbours count as one) and the corrected query finds games, every
  category as chips, and "Clear search"; then the "Popular this week" shelf. The shelf also
  follows a short list (fewer than ten results), so the page is never a dead end.
- **Top bar** (`top-search.tsx`): the suggestions are now an ARIA combobox (`role="combobox"`,
  `aria-expanded`, `aria-controls`, `aria-activedescendant`) over a labelled listbox: the arrow
  keys move through the games and "See all results" (wrapping) while the focus stays in the field,
  Enter opens the chosen game or the search page, Escape closes the list and then clears the
  field, Tab closes it. It ranks with the same search, marks the query in the titles with `<mark>`
  and announces the number of suggestions. Still hidden on phones and on the search page.
- **Themes and phones:** semantic tokens only. Arcade keeps square corners, 3 px ink edges, hard
  shadows and the pixel font on the button and controls; Cartoon its ink outline and offset
  shadow. On phones (16 px gutters) the field spans the hero under the title, the four orders
  share the width (the "Sort" label stays only as the group's accessible name) and the chips scroll
  in their own row; no horizontal scroll at 390 px. Reduced motion turns off the new transitions.

**Deviations.** The UI spec asked for instant results on titles and tags; descriptions and
category names match too, ranked below titles. The result tiles are the shared 5.44 tiles; the
match is marked through the Custom Highlight API instead of changing them. The "Popular searches"
are suggested by hand in the message catalog (there are no search statistics). Old search text
on `TileData.search` (`gameSearchText`) is left in place for the other pages' tiles but no longer
read by the search.

**Tests.** `lib/catalog/search.test.ts` (folding of accents and Turkish letters, filler words, the
ranking order and its scores, both languages, words inside titles and written together, tags,
category names, descriptions and their three-letter minimum, every word needed, ties in the given
order, matching categories, edit distance and "Did you mean", highlight ranges mapped back through
folded letters and merged; on the live catalog: every popular search in both languages finds
games, "snake" / "yılan" / "yilan" put Retro Snake first, "tavla" Backgammon, "2048" Merge 2048,
"bulmaca" every puzzle game); `lib/catalog/search-view.test.ts` (reading and writing `?q=` /
`?cat=` / `?sort=` with fallbacks and a round trip, the results' categories, when the filter
shows, each order with ties, Turkish A–Z); `components/search/search.test.tsx` (the hero's title,
count and field, focus only on the empty page, the matches in order, the orders and the filter
with counts, the filter left out when it would not narrow, the address's category and order, the
matching categories above the games, the empty state with "Did you mean", the categories and the
shelf, the empty query's popular searches and categories, the Turkish labels, and the top bar's
combobox and listbox wiring). Web tests (487), `pnpm format:check`, `pnpm typecheck` and
`pnpm --filter @ayvago/web build` pass. Playwright: the combobox's arrow keys, wrap, Escape and
Enter (on a game and without one), the sort and filter written to the address and restored after
a reload, typing, "Clear search", "Did you mean" and a popular search resetting the page, the
form without JavaScript, the `noindex` robots tag and the title, the highlight's name in the
production CSS; screenshots before and after with the studio's card art of "ball", "space",
"snake", "bulmaca" and "yılan" (Turkish), a query without results and the empty page in Minimal
light and dark, Cartoon and Arcade at 1440 px and on a 390 px phone, with no horizontal scroll.

**Still open.** Search statistics to pick the popular searches; typo tolerance beyond "Did you
mean" (results while misspelled); matching the guide text; a recent-searches list.

## 5.51 Lobby page polish ✅ code
The owner asked to polish the table lobby (`/games/{slug}/lobby`, Okey and Backgammon today) in the
visual language of slices 5.40 and 5.43–5.49, reusing their parts. UI only: the listeners
(`watchLobbyTables`, `watchLobbyPlayers`, the remembered table, presence, recent players, the
invite inbox), `createTable`, `invitePlayer`, quick play, the rules and the multiplayer protocol
are unchanged, and the page stays `noindex`.

- **Split of data and drawing.** `LobbyView` keeps every hook, listener and action as before and
  hands the result to the new `LobbyScreen` (same file), which only draws (the 5.40
  `LeaderboardPanel` / `LeaderboardView` pattern). Quick play and recent players keep their own
  hooks and come in as slots. Static-markup tests and screenshot fixtures render `LobbyScreen`.
- **Hero** (`ListHero` from 5.47, which gained an `art` tile and a `children` row): a "Back to
  Okey" pill above it; the game's card art in the page's language (else its cover; Arcade keeps
  the cover, as on tiles) in a 16:9 tile; "Okey lobby" as the `h1` with the intro; live chips with
  the number of tables someone can sit at and the players online (a green pulse dot), from the lists
  already loaded; then the three ways to start as one labelled group with the 5.48 online-card
  buttons at 48 px: Quick play (`QuickPlayButton`), Open a table and Private table (both open the
  settings form, with the visibility preselected; `aria-expanded` / `aria-controls`), and the
  quick play hint under them. On phones Quick play takes the full width and the two table buttons
  share the next row.
- **Tables as cards** (main column, the home page's `ShelfHeader`): the host's face (character or
  avatar, 48 px), name, "Host · Table CODE · opened N min ago", a status pill (free seats in the
  success colour, "Full, about to start" in the warning colour, "Playing" muted); every seat as a
  face (the seated player's character, a bot icon, or a dashed ring) with a "3/4" count, the spoken
  seat summary kept for screen readers; the settings chips (`TableSettingsSummary`) and a 44 px
  "Sit down" (labelled with the code and host) on open tables with a free seat only. The player's
  own table comes first (`mineFirst`), with an accent edge and wash, a "Your table" tag, "Back to
  your table" and a pulsing "Waiting for players…" ("Waiting for an opponent…" at a two-seat
  table). A table of the player's the list cannot show (private, or not synced yet) keeps the
  "You have a table" notice with its way back. Table order is the existing `lobbyTables` (joinable
  first).
- **People** (side column on wide screens, under the tables on phones): players online and recent
  players with the 5.40 level tag ("Lv 12", spoken "Level 12"), a presence dot on the face (green
  in the lobby or online, accent at a table, warning while playing, muted offline), a "you" tag,
  the state pill, and Invite as an icon-and-label button with hover, press and focus states. The
  same rows show on the table page's online list (`OnlinePlayers`) and the profile's recent players
  (`RecentPlayers`, whose header there is unchanged; the lobby passes an icon for the section
  header). The players count sits as a chip beside the heading.
- **States:** while the lists load, chip and card skeletons (a soft shimmer only when motion is
  welcome) with "Entering the lobby…" in a status line and the actions disabled; no open tables
  shows the 5.47 `EmptyState` ("No open tables yet", a line on what happens next, and an "Open a
  table" button: `EmptyState` gained a button action); the error states (Firebase unavailable,
  the lobby or a table failing) are the same card as an alert with a title and the way back to the
  game. Signed-out visitors get a guest account on the spot, as before, so they see the loading
  state first.
- **Accessibility:** a polite live region announces a new table someone can sit at ("Deniz opened
  a table.", or "2 new tables in the lobby."; `newTables`, never the player's own or the first
  list); invites keep the invite center's alert dialog or polite announcement; headings run `h1`
  → `h2` per section → `h3` in the form; all buttons have names.
- **Invites** (`invite-center.tsx`, site-wide): the toast and bell cards got a 48 px face, an accent
  wash, a countdown bar under the "Expires in N seconds" line (decorative; the line says it),
  44 px Join (with a play icon) and Decline with hover and press states. The logic is unchanged.
- **Layout and themes:** two columns from 960 px (tables 3fr, people 2fr), one column below with
  the order hero, tables, players online, recent players; 16 px gutters and card padding on phones;
  no horizontal scroll at 390, 360 and 320 px (under 400 px a row's Invite moves under the name).
  Semantic tokens only; Cartoon gets its ink outline and offset shadow, Arcade square corners, ink
  edges, hard shadows and the pixel font on chips and buttons. Reduced motion turns off the pulses,
  shimmer and transitions.

**Deviations.** No "Cancel" on the player's own table card: closing a table is the table page's
"Leave table" (slice 5.20), and adding it here would be a new call path in a UI-only slice; the
card links there instead. Invites stay in the site-wide toasts and bell rather than a lobby
section, because a second inbox listener would change the data flow. The `/multiplayer` page does
not use the lobby components and is unchanged. `lobby.noTables` and `lobby.level` are replaced by
the empty state's keys and the leaderboard's level tag.

**Tests.** `lib/lobby/lobby-data.test.ts` (`tableStatus`, `takenSeats`, `mineFirst`, `newTables`:
only new joinable tables, never the player's own, nothing for the first list);
`components/lobby/lobby-screen.test.tsx` (the back link, `h1`, art, live chips, labelled action
group; the own table first with its tag, waiting line and way back; Sit down only where a seat is
free, with its label; seat counts and the spoken summary; the live region; the private-table
notice; the empty state's button; skeletons, `aria-busy`, the status line and disabled actions
while loading; the error card with no actions; the duel wording; the form's visibility and
`aria-expanded`; Turkish; `OnlinePlayers` with level tags, presence dots, labelled and waiting
Invite buttons and "Not taking invites"). Web tests (460), `pnpm format:check`, `pnpm typecheck`
and `pnpm --filter @ayvago/web build` pass. Screenshots before and after with the studio's card
art and a temporary fixture (lobby lists, a remembered table, recent players and an incoming invite
injected into the page's state; removed before the commit): Okey with five tables including the
player's own, Backgammon, the empty lobby, loading, Firebase unavailable, the invite toast and bell,
and Turkish, in Minimal light and dark, Cartoon and Arcade, at 1440 px and on 390, 360 and 320 px
phones, with no horizontal scroll.

**Still open.** Cancel on the player's own card; filters by table settings; a short history of who
sat down at the player's table.

## 5.52 Room and table pages polish ✅ code
The owner asked to polish the room pages ("oda sayfalarını da polish et"): the private room with a
friend (`/games/{slug}/room`, `/room/{code}`) and the table pages (`/games/{slug}/table`,
`/table/{code}`), in the visual language of slices 5.40 and 5.43–5.49. UI only: no rules,
functions, RTDB or Firestore data, listeners, WebRTC / TURN, GHA protocol or `game-player.tsx`
changes; the pages stay `noindex`.

- **Screens apart from the logic.** `RoomView` and `TableView` keep every effect, listener and
  callable as they were and hand their state to two new drawing components, `RoomScreen`
  (`components/game/room-screen.tsx`) and `TableScreen` (`table-screen.tsx`), built from shared
  parts in `room-parts.tsx` and styled by a new `room.module.css`. The room and table rules moved
  out of `game.module.css` (the game page and the lobby keep the shared `card`, `titleRow`, `meta`,
  `waiting`, `spinner`, `friendButton`, `secondaryButton` and `tableActions`). Pure helpers in
  `lib/netcode/room-ui.ts`: the current step, the code's two key-cap groups, the seat count and
  each error's ways out. The only state changes in the views: "copied" now says what was copied
  (`'link' | 'code'`), and a "Copy code" action writes the code.
- **Header** (`RoomHeader`): the game's card art at thumbnail size (`GameThumb`, the tiles'
  `CoverArt`; Arcade shows the cover), an eyebrow ("Private room" / "Table for 4"), the title, the
  room or table code and, for tables, Public / Private as chips, and the ways out as framed pills
  like the 5.46 "See all" (back to the game, the lobby) plus the red "Leave table" pill. On phones
  the pills run full width under the title, and during a game the art steps aside.
- **Waiting card** (the room): one centred card with the steps Create → Invite → Play
  (`aria-current="step"`, finished steps read as "done", only the current step's name on screens
  under 400 px), the section header (5.46 `ShelfHeader`), the code as large key caps (the 5.48
  key-cap look; read letter by letter to screen readers), Copy link (filled) / Copy code / Share
  (only where the browser has a share sheet) as 48 px buttons with the 5.48 states, a check icon and
  "Link copied" / "Code copied" on the button and in a polite status line, and the link in a
  labelled field. Under it the two player cards facing each other with "VS".
- **Player cards** (`SeatCard`): the player's character or avatar (the lobby's `PlayerFace`) with
  a presence dot (here green, on the way amber, away grey), the name, "You", "Host" and the 5.40
  level tag where the level is known (this player's from their profile; at a table the others'
  from the game's lobby list the page already watches; a room has no level for the friend), and
  "Here" / "On the way…" / "Away". An empty seat is a dashed placeholder, "Waiting for a player…",
  whose ring breathes slowly. Two-seat matches (rooms, Tavla) stack the cards with "VS" between
  them; four-seat tables list seats in a two-column grid of rows with the host's seat action (add
  a bot, remove the bot, free the seat) at the end. A calm waiting line (three slow dots) replaces
  the spinners; reduced motion stills the dots and the ring.
- **Table page**: two columns on wide screens (seats and invite; settings and players online),
  stacked on phones in that order. The seats card has the steps Settings → Invite → Play, the
  auto-start countdown banner, a "3/4 seats taken" chip, the seats, and the host's Start button
  with its hint (others see "Waiting for … to start the game…"). The settings card holds the
  settings, and the host's lobby switches ("Show this table in the lobby", "Start by itself") as
  switch rows with their hints (the 5.45 profile switches; `role="switch"`, the `data-auto-start`
  hook kept). Players who are not the host see the settings as chips.
- **Table settings** (`table-settings.tsx`, also used by the lobby's "Open a table" form): each
  setting is a segmented control in the 5.47 sort control's look with equal segments; in a narrow
  form a "Normal · 30 s" label puts its value on a second line instead of breaking it. The summary
  tags became the 5.48 fact chips, a size smaller.
- **During the game**: a match bar over the player with each seat's face and name (bots with the
  bot icon, players who left dimmed), "VS" between two, the connection as a chip with a dot (rooms)
  or the settings as chips (tables), and "… left" as a warning notice inside the bar; the bar is
  still the polite live region it was.
- **Errors** (full, missing, closed, expired, started, failed, unavailable): the 5.47 empty state
  with an icon and a short title per reason ("This room has expired"), the existing sentence, and
  the way on as its button: a new room; for tables the lobby first when the table is full or
  started, a new table first otherwise, the other as a pill under the card; only the game page
  when online play is off. The header keeps the way back to the game. The cards stay
  `role="alert"`.
- **Leave dialog** (`leave-table-dialog.tsx`): an exit icon tile in the danger colour, the title
  and the sentence for the case, a framed "Stay" and a filled red "Leave" with the icon, 48 px, side
  by side and full width on phones. Still a native modal dialog with the focus on "Stay", Escape and
  a backdrop click as "Stay".
- **Themes**: semantic tokens only. Cartoon gets its ink outline and offset shadow; Arcade square
  corners, 3 px ink edges, hard shadows and the pixel font on the eyebrow, chips, pills, buttons,
  steps and segments.
- **Messages**: `online.eyebrow`, `steps.*`, `codeLabel`, `copyCode`, `codeCopied`, `players`,
  `you`, `host`, `versus`, `seatEmpty`, `presence.*`, `waitingHint`, `guestHint`, `match`,
  `errorTitle.*` and `table.eyebrow`, `steps.*`, `codeLabel`, `seatsCount`, `seatLabel`,
  `seatEmpty`, `public`, `private`, `lobbyOptions`, `backToLobby`, `match`, `errorTitle.*`, in
  English and Turkish.

**Deviations.** No QR code: the web app has no QR dependency and the slice adds none. There is no
"Cancel" that closes a private room: rooms have no close write, so the header's way back to the
game is the way out (as before). There is no signed-out state to draw: both pages make a guest
account on the spot, so a signed-out visitor sees the "Preparing…" card for a moment (and the
"failed" card if that does not work). The friend's level is not shown in a room (the room record
has no level and the slice adds no reads). The "Back to {game}" link stays in the header on error
cards instead of being repeated in the card.

**Tests.** `lib/netcode/room-ui.test.ts` (11: the room and table steps, the code groups, the seat
count, each error's ways out); `components/game/room-pages.test.tsx` (20: the steps' current and
done marks; the share block's hidden code, key caps, buttons, labelled link and status line; the
player cards' tags, level, presence, empty and bot seats; the room for the host, the guest, during
the game, expired, unavailable and loading; the table's setup, host and guest views, a duel, a full
table's ways out, the match bar, Turkish; the leave dialog's order). Web tests (471), `pnpm
format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. Screenshots before and
after with the studio's card art through a temporary dev-only page that rendered the two screens
with fixture state (removed before the commit): room loading, waiting with the code, both players,
playing, expired and unavailable; table setup, host waiting with an empty seat, a guest with the
countdown, a Tavla duel, playing, the leave dialog and a full table; Minimal light and dark,
Cartoon and Arcade at 1440 px and on a 390 px phone, with no horizontal scroll at 390, 360 and
320 px.

**Still open.** A QR code for the room link; levels in room cards (the room record would need
them); "Cancel" that closes a waiting private room.

## 5.53 Mouse drag on the horizontal rows ✅ code
The owner asked that players can click and drag the platform's carousels sideways with the mouse.
Touch screens and trackpads already scrolled these rows natively; a mouse could only use the arrow
buttons or shift+wheel. UI only: no data, rules or functions change.

- **One hook** (`lib/drag-scroll.ts`, `useDragScroll`): only a mouse's main button starts a drag
  (touch and pen keep their native scrolling), and a press becomes a drag only after 6 px, so a
  plain click on a tile still opens it. While dragging the row follows the pointer with snapping
  off (`data-dragging`), the pointer is captured, and the tiles under it do not flash their hover
  state. On release the row glides on with the release speed (the last ~100 ms of movement,
  capped so a flick does not fling the row to its end) and settles on the nearest snap point when
  the row snaps; snapping is back on once the glide ends (`scrollend`, with a timeout for browsers
  without it). The click that ends a drag is swallowed, so dropping on a tile does not open it, and
  native drag-and-drop of links and images is off inside the rows. Reduced motion settles without
  the smooth glide.
- **Where:** `ShelfScroller` (every home shelf, Continue playing, and "You may also like" on one
  column of the game page), the home spotlight (`paged`: at most one slide per drag, a drag past a
  sixth of the width moves to the neighbour; a drag holds the auto-advance like a touch), and the
  category chip rows (`DragScrollList`, a small client `<ul>` for the server-rendered home and
  list-page chips; the favorites filter chips too).
- **Look:** a grab cursor over the rows with a fine pointer, grabbing while dragging, no text
  selection during a drag (`app/globals.css`, `[data-drag-scroll]`).

**Deviations.** None from the request. Vertical mouse wheels still scroll the page, not the rows.

**Tests.** `lib/drag-scroll.test.ts` (10: the nearest snap point and the ends, a row without snap
points, paged rows staying put after a short drag and moving one slide at most after a long one,
clamping). Playwright on the dev server at 1440 px: dragging a shelf moves it and it ends on a tile's
snap point, a plain click still opens the game, a drag's release does not navigate, the spotlight
moves one slide per drag and stays after a short drag, the chip row drags at 800 px, and the cursor
is `grabbing` mid-drag. `pnpm typecheck`, the web tests and the web build pass.

**Open.** Nothing.

## 5.54 Sign-in and sign-up polish ✅ code
The owner asked to polish the sign-in and sign-up screens. Ayvago has no email and password form:
players sign in with Google or Facebook ([ADR 0028](../adr/0028-social-sign-in-providers.md)), and
a guest saves their progress by linking one. So signing in and signing up are one action, and the
screens now say so. UI only: the sign-in flow (`lib/account/store.ts`, `sign-in-flow.ts`), the
Firebase Auth calls, the provider switch, account linking and merging, the data and the rules are
unchanged.

- **One panel** (`components/account/sign-in-panel.tsx`): `SignInPanel` for a player who is not
  signed in: a title ("Sign in to Ayvago" in the menu, "Sign in or create your account" on the
  page), "New here? Signing in creates your free account. No forms, no password.", three benefits
  with icon tiles (best scores and XP on every device, a place on the leaderboards with your
  character, favorites wherever you play), the provider buttons and a line linking the Terms of use
  and the Privacy policy. `GuestSavePanel` for a guest: "Save your progress", why the progress is at
  risk (it lives only in this browser), "At stake: level 3 and 420 XP" from the profile, the
  benefits, "Link your Google or Facebook account" (the offered providers, joined with "or"), the
  save buttons and the terms line. Both are used by the account menu (a compact version) and the
  profile page.
- **Provider buttons** (`sign-in-buttons.tsx`, state in `lib/account/sign-in-ui.ts`): full width,
  48 px, the logo at the start edge and the label centred, a neutral sans-serif in every theme;
  Google's white button with the #747775 outline and the four-colour G, Facebook's #1877F2 with the
  white "f" (only the corners follow the theme; Arcade adds its hard shadow). While a popup is
  open its button reads "Opening Google…" with a spinner (a dotted ring without motion under
  reduced motion), `aria-busy`, and a status line for screen readers; the other buttons wait,
  dimmed. A narrow stack (a menu, a phone) centres the logo with the label, and the narrowest
  ones say "Save with Google".
- **Failures** are an inline alert: "Sign-in did not finish", the reason (the existing messages:
  pop-up blocked, network, not available, generic), the Firebase code for support, **Try again**
  (repeats the same attempt, a new click so the popup is not blocked; left out for "not
  available") and a dismiss button. A closed popup still counts as cancelled and shows nothing.
- **Same email, other provider:** a card "You already have an account": "This email already has
  an Ayvago account that signs in with Google.", then two numbered steps: 1, the "Continue with
  Google" button; 2, "Then Facebook is connected to it, so both sign you in." A failed second
  step stays on the card with its alert and Retry; Cancel goes back to the buttons.
- **Account menu** (`account-menu.tsx`): signed out, the compact panel and the "No account needed
  to play" note under a rule; a guest, the name with the Guest badge, the level, the compact save
  card, then Profile and settings. The menu is 360 px wide (never wider than the screen less
  32 px) and scrolls inside on short screens; Escape and the outside click still close it.
- **Profile page, signed out:** the five characters over a welcome card; "Make Ayvago yours" with
  the benefits beside the sign-in panel in its own box on wide screens, one column on phones (the
  panel flush under a rule there), and "Browse games" at the bottom. **Guest:** the hero's callout
  is unchanged and jumps to the Account section, which now holds the save card (risk, stake and
  benefits beside the buttons from 720 px).
- **Welcome:** when the account becomes a registered one within two minutes of a press on a
  sign-in button on the page (signed out or a guest before), a note under the top bar says
  "Welcome, PixelKnight!" (or "Welcome to Ayvago!" until the profile loads) and "Your progress
  now follows you on every device" for six seconds, with a close button; it is a `role="status"`.
  A guest who saved from the menu sees the note instead of the open menu (the menu closes, focus
  returns to its trigger). It is read from the account state, so the sign-in flow is untouched;
  a page load with an existing session never greets.
- **Leaderboard:** the guest's note under a board ("Sign in to keep your place on the
  leaderboard.") links "Save your progress" to the profile's save card (`/profile#account`).
- **Messages:** new `account.*` keys in English and Turkish (`panel`, `save`, `guest`,
  `welcome`, `opening`, `errorTitle`, `retry`, `dismiss`, `saveWithShort`,
  `existingAccount.title` / `then`, `leaderboard.claimLink`); the retired `account.signedOutTitle`,
  `signedOutBody`, `working`, `guestBody`, `profile.guestSaveTitle` and the three
  `profile.signedOut.perk*` keys are gone.

**Deviations.** The provider buttons keep one white Google button in every theme and mode (Google
allows the light button on dark backgrounds); Roboto is named first in the font stack but not
loaded, so the device's sans-serif draws the labels. A closed popup still shows nothing (the flow
reports it as cancelled, and the slice does not change the flow).

**Tests.** `lib/account/sign-in-ui.test.ts` (10: the busy provider, a failure kept with its attempt
for Retry, the same-email step and its retried second step, dismiss and cancel, the welcome rule:
only after a recent press, never on a page load, a sign out or a new guest) and
`components/account/sign-in-panel.test.tsx` (14: the panel's title, "creates your account" line,
benefits and terms links, the compact version, Turkish; the guest card's risk, stake and labels;
the buttons idle, busy, failed with and without Retry, the two-step card and a failed second
step; the welcome note). Web tests, `pnpm format:check`, `pnpm typecheck` and
`pnpm --filter @ayvago/web build` pass. Screenshots on the dev server with a temporary account
override (removed before the commit): the menu signed out and as a guest, the profile signed out
and the guest's save card, a busy button, an error with Retry, the same-email step and the welcome
note, in Minimal light and dark, Cartoon and Arcade, at 1440 px and 390 px, plus 360 px and 320 px
phones and Turkish, with no horizontal scroll and the menu inside the screen.

**Open.** Nothing.

## 5.55 Admin panel polish ✅ code
The owner asked to polish the admin panel (`/admin`) in the visual language of slices 5.40–5.53,
reusing their parts. It is an internal tool, so clarity and density come first. UI only: the
Firestore reads and writes, the callables (`reviewScoreFlag`, `setPlayerBan`, `getAppCheckStatus`,
`setAppCheckMode`, `getPlayReport`), the ads settings document, the rules, the `admin` claim and the
functions are unchanged. The page stays `noindex`.

- **Hero and overview** (`ListHero` from 5.47 with its `children` row): a shield in the icon tile,
  "Admin panel" as the `h1`, a one-line intro and a row of stat cards built only from data the
  panel already has: flagged scores to review (warning edge while any wait), live games (from the
  catalog), and, once their tabs have loaded, the plays of the last 7 days over every game, the App
  Check mode and the ads switch. Each card opens its tab.
- **Tabs** (`admin-view.tsx`, logic in `lib/admin/panel.ts`): a labelled `tablist` with an icon per
  tab and the number of flags to review as a badge (with a spoken "4 scores to review"), one tab
  stop (roving `tabindex`), the arrow keys (wrapping, swapped right to left), Home and End with
  automatic activation, `aria-controls` / `aria-labelledby` between tabs and panels. The tab is kept
  in the address (`?tab=games`; the default flags tab is left out, other parameters kept) with
  `history.replaceState` and read after hydration. The strip sticks under the top bar from 960 px
  and scrolls sideways on phones. A tab's panel mounts when first opened and then stays (hidden),
  so its data, filter, search results and report survive a switch without loading again.
- **Flagged scores** (`flags-panel.tsx`): review cards with the game's card art (`GameThumb` over
  the catalog's `CoverArt`: card, else cover, else the generated gradient), the game as an `h3`, the
  score large in the game's format, the player with a Guest chip, the date, the run lengths, the
  reasons as warning chips (an unknown reason as it came) and "used a continue". Approve (green,
  filled), Reject (neutral) and Ban (red outline) sit under a divider; every action waits while one
  runs. Ban opens a confirmation dialog (`ConfirmDialog`, the ads panel's native modal generalized:
  focus on Cancel, Escape and the backdrop cancel) that says what a ban removes. The result shows as
  a toast at the bottom of the screen (6 s, held while hovered; errors stay until closed) over a
  status line that stays in the page. No flags: the 5.47 `EmptyState` with a shield, "Nothing to
  review" and a "Check again" button.
- **Games table** (`games-panel.tsx`): a filter field (accent-, case- and Turkish-insensitive, on
  the name and the id, Escape clears) with "12 of 110 games" in a status line, a 64 px thumbnail
  and the id under each name, plays, votes as thumb icons in green and red with the share liked
  (visually hidden "Likes" / "Dislikes"; the emoji are gone), quality and trend, all numbers
  right-aligned with tabular figures. The 5.25 sortable headings now always show a faint double
  arrow, the active one the accent arrow, with `aria-sort`.
- **Tables** (games and the play report): zebra rows, a row hover, a header that stays in view
  inside a 720 px scroll box for long tables, and sideways scrolling inside the card on phones,
  never the page. The play report got the section header with a chart icon, icons on Run report
  and Download CSV, a skeleton on the first run and the failure as an error card (with the
  function's detail).
- **Feedback**: the game picker with the game's thumbnail and the site's chevron, the form count
  as a pill, the reasons as bars scaled to the most picked one, the comments as quote cards, and
  "No negative feedback in the last 14 days".
- **Players** (`players-panel.tsx`): a large search field (`role="search"`, the hint under it),
  results as rows with an avatar tile, the name with Guest and Banned chips, the uid in monospace
  and the joined date. Ban (red) now asks first in the same dialog; Lift ban stays one click. No
  result: the empty state with spelling help and "Clear search", which focuses the field.
- **App Check** (`app-check-panel.tsx`): a setting card with a Monitoring / Enforcing pill in the
  header and the profile's `SettingRow` (5.45): Mode with its explanation and the actions, and
  Verified sessions with the share large, "368 of 412 sessions", a bar with a mark at the 95% that
  enforcing needs (green when ready, warning colour otherwise) and the readiness line with an icon.
  The slice 2.4 sentence stays for screen readers (`data-testid="appcheck-share"`). Enforcing now always
  asks in the dialog; "Enforce anyway" (not ready) asks in the danger colour with the warning.
  Back to monitoring is one click.
- **Ads** (`ads-panel.tsx`): the section header with an ON / OFF pill, the master switch and the
  status box (now with an icon) as before, the formats and setup checkboxes as `SettingRow`s with
  the profile's switches (a checkbox with `role="switch"`), the caps in a framed grid, a save bar
  that sticks to the bottom of the screen while there are unsaved changes, and the change history
  with ON / OFF pills. "Turn ads on?" uses the shared dialog.
- **States**: skeletons in the shape of what loads (cards, rows or a card, a soft shimmer
  only when motion is welcome) with a hidden status line; load failures as an error card with an
  icon and Retry (it reloads the same read); while the account loads, a skeleton. Not an admin: the
  `EmptyState` with a lock, "Admins only", the existing text and "Refresh access" for a signed-in
  account, "Sign in" (the profile page) for a guest or a signed-out visitor, "Go to the home page"
  where accounts are off.
- **Themes and phones**: semantic tokens only. Cartoon gets its ink outline and offset shadow on
  the cards, tab strip and buttons; Arcade square corners, 3 px ink edges, hard shadows and the
  pixel font on the tabs, buttons, pills, scores and stat values. On phones (≤ 639 px) the overview
  is two columns, the tab strip scrolls, review cards keep a 96 px thumbnail with the actions across
  the card, player rows put the action under the name, and the dialog's buttons share the width; no
  horizontal page scroll at 390 px. Reduced motion turns off the transitions, the lifts, the
  shimmer and the toast's slide-in.

**Deviations.** The flagged scores now load with the panel whatever tab the address opens (they
were the default tab's own load), so the tab's badge and the overview are always right; the other
tabs still load when first opened, and now only once per visit. There is no undo after a review:
`reviewScoreFlag` has no reverse, so a toast reports the result instead. The overview shows no
"players found" number (a search result is not a panel-wide number). The player ban gained a
confirmation it did not have; enforcing App Check when ready gained one too. The play report's
tables keep their columns and order.

**Tests.** `lib/admin/panel.test.ts` (the tab in the address: parsing, fallbacks, other parameters
kept, the default left out, round trips; the tab list's keys with wrapping, Home / End, right to
left and other keys; the games filter with Turkish letters, ids, every word and the given order;
the verified share; the flags left after approve, reject and ban; known reasons) and
`components/admin/admin-panel.test.tsx` (the hero's `h1` and the overview of known numbers only,
the tab list's roles, one tab stop, `aria-controls` and the badge's spoken count, opened panels
only with the others hidden, review cards with score, player, run lengths, reason chips and three
actions, disabled while one runs, a retired game by its id, the empty state, the danger dialog with
Cancel first, the games table's numbers, vote labels and no emoji, the filter's count and no-match
row, player rows with chips and the right action, the empty search, the App Check card not ready,
ready and enforcing, feedback bars and comments, the not-admin actions, Turkish throughout);
`play-report.test.tsx` mocks the locale-aware `Link` now that the report has a section header.
Web tests (555), `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build`
pass. Playwright: the arrow keys, Home and End move the selection and focus and write `?tab=`, a
reload with `?tab=games` opens that tab. Screenshots before and after with the studio's card art and
a temporary fixture (an admin account and fixture data injected into the panel's loaders; removed
before the commit): every tab, the filtered games table, the empty flags state, the ban and App
Check confirmations, a toast, a load failure, the loading state, no players found, the not-admin
state and Turkish, in Minimal light and dark, Cartoon and Arcade, at 1440 px and on a 390 px phone,
with no horizontal scroll.

**Still open.** Undo for reviews (needs a reverse in `reviewScoreFlag`); paging past the 50 newest
flags; a "players found" or "banned players" list (needs a query of its own).

## 5.56 Account menu and settings polish ✅ code
The owner asked to polish the top-right sign-in box and to move the language choice into the
settings. UI only: accounts, sign-in, `reconcilePreferences` (the account copy of theme, mode and
language), the theme cookies, the locale routing and the data are unchanged.

- **Account trigger** (`components/account/account-menu.tsx`, `account.module.css`): a pill with
  the avatar in an accent ring, the name (from 640 px, cut with an ellipsis after 14 characters),
  the level ring and a chevron that turns over while the menu is open; hover, open and
  focus-visible states. Phones: the avatar and the level ring only, 44 px tall (the narrowest
  phones drop the ring as before). Signed out: a "Sign in" pill in a soft accent tint (an icon
  only on phones). While auth loads, an invisible copy of the signed-out pill holds its place, so
  the bar does not shift.
- **Account menu** (`AccountPanel`): a header card (48 px avatar, the name, the Guest badge or
  "Signed in with Google", "Level 4", "360 XP to level 5" and an XP bar, a `progressbar` named
  with the level label); a guest's compact save card (slice 5.54, unchanged); then a labelled
  `nav` of rows with icon tiles and chevrons: Profile (`/profile`), Badges (`/profile#progress`),
  Settings (`/profile#settings`) and, for admins, Admin panel (`/admin`); Sign out last, a button
  under a rule in the danger colour (registered accounts only, as before). A click on a row closes
  the menu, also when only the `#hash` changes. Signed out, the slice 5.54 sign-in panel and the
  "No account needed to play" note. Every `data-testid`, `data-account` and `data-account-panel`
  and the welcome note are kept.
- **Settings popover** (`components/settings-menu.tsx`, replacing `theme-switcher.tsx` and
  `locale-switcher.tsx`, both deleted): one top-bar button with a sliders icon ("Settings: theme
  and language") and, from 640 px, the current language's code ("EN", "TR"). The panel: "Settings";
  **Appearance** with the theme cards and the colour mode; **Language** with English and Türkçe
  as real links to the same page (`hrefLang`, `lang`, `aria-current="true"` and a check on the
  current one; the native names with a small code tag; no flags); and "All settings"
  (`/profile#settings`) for a player with a profile (guests included; the signed-out profile has
  no settings). It shows on phones too, so the language stays one tap away there; the drawer is
  unchanged.
- **Shared language controls** (`components/language-controls.tsx`): `LanguageLinks` for the
  popover and `LanguageRadios` for the profile's Settings card, which keeps `router.replace` to the
  page in the new language (the account copy still follows through the account menu). Both use
  the segmented look of the colour mode.
- **Theme controls** (`components/theme-controls.tsx`): each theme is a card with a tiny page in
  its colours (background, a card, a button and the second accent), the chosen one outlined with a
  check; the colour mode is a segmented track with System / Light / Dark icons
  (`MonitorIcon`, `SunIcon`, `MoonIcon`, new in `icons.tsx` with `SettingsIcon`).
- **Panels** (`popover.module.css` `.dropdown`): 320 px under their trigger's end edge, scrolling
  inside on short screens, opening with a short fade-and-drop (`--motion-base`) that reduced motion
  turns off; on phones pinned under the top bar at the screen's right edge, at most 360 px and the
  screen less 16 px, so a trigger that is not the last one never pushes its panel off the screen.
  Top-bar triggers are 44 px on phones. Escape, an outside click and opening another popover still
  close it (`PopoverCloser`, unchanged), and Escape gives focus back to the trigger.
- **Themes**: semantic tokens only. Cartoon keeps its ink outlines with light rules inside the
  panels and an offset shadow on the chosen theme card; Arcade gets square corners, 3 px black
  edges and hard shadows on the header card, the pixel font at readable sizes.
- **Messages**: new `settings.*` (`title`, `triggerLabel`, `language`, `allSettings`) and
  `account.menu.*` (`label`, `profile`, `badges`, `settings`, `admin`) in English and Turkish;
  the retired `localeSwitcher.label`, `account.profileLink` and `account.adminLink` are gone.

**Deviations.** The language code tag on the Settings trigger is left out below 640 px to keep the
phone bar compact; on phones the language is inside the same popover. The profile's colour mode
and theme legends are now sentence case (they were small caps), matching the popover.

**Tests.** `components/account/account-menu.test.tsx` (8: the rows for a registered player, an
admin and a guest in order, the header card, level, XP bar values and `nav` label, Sign out as a
button and only for accounts, Turkish; the trigger signed in, signed out, the loading placeholder
with the signed-out pill's classes, nothing where accounts are off) and
`components/settings-menu.test.tsx` (7: one labelled popover with the language code, both
languages as same-page links with `hrefLang`, `lang` and `aria-current` on the current one, Türkçe
marked on /tr, "All settings" only with a profile, the profile's radios, no `LocaleSwitcher` or
`ThemeSwitcher` left in the top bar and the retired keys gone from both languages). Web tests,
`pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. Playwright on
`next start`: Enter opens the Settings popover and Escape closes it with focus back on the trigger,
opening one popover closes the other, a menu row navigates and closes the menu, the Türkçe link
switches `/en/profile` to `/tr/profile`, and the profile's English radio switches back.
Screenshots before and after with a temporary account override (removed before the commit): the
top bar signed in, signed out and loading, the account menu as admin, registered, guest and signed
out, the Settings popover signed in and out, the profile's Settings card, in Minimal light and dark,
Cartoon and Arcade, at 1440 px and on 390 px and 360 px phones, and Turkish; no horizontal scroll
and every panel inside the screen.

**Open.** Nothing.

## 5.57 Site footer polish ✅ code
The owner asked to polish the site footer ("footer'ı da polish et"). UI only: the pages, the
routes, the locale routing, the privacy and cookie flow and the data are unchanged.

- **Footer** (`components/shell/site-footer.tsx`, still a server component, and
  `shell.module.css`): a band across the content column (it reaches back over the page gutters,
  `--gutter-start` / `--gutter-end` on `.content`) in `--surface` with a `--border` rule on top,
  at the end of every page as before; never fixed, never under the side menu. The band pads the
  bottom safe area, so `.content` no longer has bottom padding.
  - **Brand block:** the lockup (`BrandLogo` with `idSuffix="-footer"`, so its mask and pixel
    filter ids do not clash with the top bar's and the drawer's; a link home named "Ayvago Games
    home page"), the line "110 free games to play right in your browser, on any device. No
    download, no install." with the live count from the catalog (`getLiveGameCount()`, the number
    the home page's About card uses; the top bar's slogan counts `getAllGames()`, which is the same
    while no game is "coming soon") and the language links.
  - **Language links** (`footer-languages.tsx`, client): "English · Türkçe" as real links to the
    same page (`href` = the current path, `locale`, `hrefLang`, `lang`), the current one with
    `aria-current="true"` and an accent underline; native names, no flags. The props come from
    `useLanguageLinks()`, now shared with the Settings popover's `LanguageLinks`
    (`components/language-controls.tsx`), whose markup is unchanged.
  - **Link columns:** one `nav` ("Site links") with three `h2` headings, each over a list named by
    its heading (`aria-labelledby`): **Play** (Home, New, Most played, Multiplayer while the
    catalog has multiplayer games, Favorites), **Categories** (the categories that have games, from
    `getNavItems()`, in two columns) and **Ayvago** (About, Contact, Privacy, Terms of use, Cookie
    preferences → `/privacy#ads`). `NavLink` gives `aria-current="page"`; the in-page cookie link
    is never marked. The footer's `h2`s follow every page's `h1`, so no level is skipped.
  - **Bottom row:** the copyright line (`CopyrightNotice`, unchanged: the visitor's year after
    hydration) and "Back to top" (`back-to-top.tsx`, client; `ArrowUpIcon` new in `icons.tsx`):
    scrolls to the top, smoothly unless reduced motion is on, and moves focus to `<main
    id="content">`, the skip link's target. `main` gets `tabindex="-1"` only for that move and
    loses it on blur, so clicks on blank page space never focus the landmark; it shows no focus
    ring. The id lives in `main-id.ts`, shared with the skip link.
- **Layout:** desktops (≥ 1024 px) put the brand block left and the columns right; tablets stack
  the brand block over the three columns; phones (< 640 px) stack everything in one column, with
  Play and Ayvago side by side over the categories in three columns. On touch screens every link
  and the button are at least 44 px tall. No horizontal scroll at 360 px.
- **Themes** (semantic tokens only): Minimal light and dark keep it quiet (muted links, small
  uppercase headings, a pill button). Cartoon: the ink rule on top, Fredoka headings with a round
  accent dash, a dashed inner rule and a pressable button with the offset ink shadow. Arcade: the
  brand-red rule of the top bar, the pixelated lockup, Press Start 2P headings in the yellow
  accent, a neon glow on hover, the current link in yellow, a square button with a hard black
  shadow. Muted text is `--text-muted` on `--surface`, which the themes' contrast test holds at
  4.5:1 or more in every theme. Footer text sizes are in `em`, so the Arcade body text scale
  applies.
- **Game pages:** the footer stays after the game page's content, as before; the stage still fits
  on screen under the top bar and fullscreen shows only the stage, so the footer never pushes the
  game down or appears inside the player. No page hides the footer.
- **Messages:** new `footer.homeLabel`, `footer.tagline`, `footer.language`, `footer.play`,
  `footer.ayvago` and `footer.backToTop` in English and Turkish; `footer.label` is now "Site
  links" / "Site bağlantıları" (it named the old legal-only list). The link names reuse `nav.*`,
  `categories.*` and the existing `footer.*` keys.

**Deviations.** The phone columns are compact grids rather than `<details>` groups: three short
lists read better open, and everything stays one tap away. Multiplayer moved from after the
categories (where the side menu lists it) into the Play column. The spec's footer row (copyright
left, links right) is replaced by the brand block, the columns and the bottom row.

**Tests.** `components/shell/site-footer.test.tsx` (10: the lockup with its own ids, the live
count and one labelled `nav`; the three columns as `h2`s over labelled lists in order, the cookie
link; categories without games and Multiplayer without multiplayer games left out;
`aria-current="page"` on the current page but never on the cookie link; the language links with
`href`, `hrefLang`, `lang` and `aria-current`; the copyright line and the button; Turkish; both
locales' footer keys; `scrollToTop` smooth with focus on the main content and a temporary
`tabindex`, and instant under reduced motion). `components/settings-menu.test.tsx` still passes
over the shared `useLanguageLinks()`. Web tests, `pnpm format:check`, `pnpm typecheck` and
`pnpm --filter @ayvago/web build` pass. Playwright on `next start`: "Back to top" by keyboard scrolls
smoothly to the top (instantly with reduced motion) and the next Tab lands on the first link in the
page; the Türkçe link switches `/en/games/archery` to `/tr/games/archery`; no duplicate SVG ids on
the page. Screenshots before and after: the footer and the page bottom in Minimal light and dark,
Cartoon and Arcade at 1440 px, a tablet at 820 px, phones at 390 px and 360 px (also Cartoon and
Arcade), Turkish, the privacy page (current link) and a game page; no horizontal scroll.

**Open.** Nothing.

## 5.58 About page polish ✅ code
The owner asked to polish the About page. UI and copy only: no rules, functions or data changes.
The page reads the catalog the build already has, so it stays statically rendered (the favourites
tiles read the hourly rankings like every shelf).

- **Hero** (`components/about/about-sections.tsx`, `about.module.css`): the `h1`, the intro with
  the live count (now an ICU plural), four fact chips in a labelled list ("Free to play", "Nothing
  to install", "English and Türkçe", "Phone, tablet and computer"), a 48 px "Play now" to `/` and a
  framed "Contact us". On the right, a collage of up to four games' card art in the page's
  language (`pickHeroArt`: featured games first, then the newest; live, with a card, and not in the
  favourites shelf): a staggered two-by-two grid on wide screens, a fan below 960 px (four cards on
  tablets, three on phones), each card over the one on its left so every logo stays in view.
  Decorative (`aria-hidden`, `alt=""`), 640/1280 w `srcset` with `sizes`, fixed 16:9 boxes (no
  layout shift), the only eager images on the page (the fourth, hidden on phones, stays lazy).
  The collage is a client component (`hero-collage.tsx`) for the reason `CoverArt` is one: a
  server component would put a preload hint for each eager image into the RSC payload, and the
  footer's About link on every page would make Next's viewport prefetch download the art
  site-wide.
- **Stats strip**: four cards with an icon tile, a big number and a plural label, built only from
  the catalog (`lib/about/about.ts`, `aboutStats`): live games, categories with games (the
  navigation's rule), live games for two or more players, and the five characters. No player
  counts. A visually hidden `h2` ("Ayvago in numbers") names the section.
- **What you get**: the four old sections as cards under the home page's section header (studio,
  progress and leaderboards, playing together, one site your way), each with an icon tile, an
  `h3`, a short text and three or four highlights with a check. The facts are kept: in-house
  studio, one shared runtime, touch and keyboard, CC0 art and sound from libraries such as
  Kenney's, the Turkish classics, guest play and sign-in to sync, the library, weekly and all-time
  boards with server-checked scores, XP, levels, badges and five characters, rooms with invite
  links, the table lobby with quick play and bots, three looks, two languages, and ads never during
  play or online, with the privacy page link. Two columns from 600 px.
- **Browse by category**: `CategoryChips` for the categories that have games (`aboutCategories`)
  and Multiplayer when there are multiplayer games; the chips are 44 px tall on this page.
- **Turkish favourites**: the shared `Shelf` with real `GameTile`s for the first live game of each
  slot in `TURKISH_FAVOURITES` (Okey; Backgammon, else the older Tavla entry; Mangala; Turkish
  Draughts); a slot without a live game is skipped and an empty shelf is left out.
- **Contact card**: "Found a bug or have an idea?", one line and a "Contact us" button to
  `/contact` (full width on narrow screens).
- **Themes and motion**: semantic tokens only (`--accent2` in the hero wash). Cartoon gets its ink
  outlines and offset shadows; Arcade square corners, 3 px ink edges, hard shadows and the pixel
  font on the chips, buttons and headings. The only transitions (button hover) are off under
  reduced motion; the collage tilt is static.
- **Messages**: the `about` namespace is rebuilt in English and Turkish (`intro`, `facts.*`,
  `playNow`, `contactUs`, `stats.*`, `features.*`, `categories.*`, `favourites.title`,
  `contact.title` and `contact.text`); the retired `studio`, `play`, `online`, `site` and
  `contact.p1` keys are gone from both. Metadata (title, description, alternates) is unchanged.

**Deviations.** The hero is the page's own rather than `ListHero`: its single 76 px icon tile (160 px
for art) has no room for a collage. No Organization JSON-LD, since `lib/seo` has no helper for it.
The category chips keep the shared single scrolling row, so on narrower desktops the last chips sit
behind the row's fade.

**Tests.** `lib/about/about.test.ts` (9: the stats from fixtures and against the real catalog and
`getLiveGameCount`, categories limited to those with games, the favourites skipping missing and
coming-soon games and falling back within a slot, the hero art order, exclusions, language and
limit) and `components/about/about-sections.test.tsx` (11: the hero count in English, the
singular and Turkish, one `h1`, the chips and both actions, the collage images' `alt`, `sizes`,
`srcSet` and eager/lazy split, the stats and their plurals, four `h3` cards with the kept facts and
the privacy link, the chips' links with and without Multiplayer, the contact link in both languages,
and the namespace's key parity with the retired keys gone). Web tests (645), `pnpm format:check`,
`pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. Screenshots before and after on
`next start` (the after shots with the studio's local build as the art origin) in Minimal light and
dark, Cartoon and Arcade at 1440 px, 820 px, and on 390 px and 360 px phones, and Turkish; no
horizontal scroll, and every control but the inline privacy link is at least 44 px tall.

**Open.** Nothing.

## 5.59 Cartoon light is the default theme ✅ code
The owner asked for the Cartoon theme in its light colours to be the default. Until now a visitor
without a saved choice saw Minimal in the system's light or dark colours (slice 5.11, ADR 0014).
Decision: [ADR 0031](../adr/0031-cartoon-light-default.md).

- **Tokens** (`packages/themes/src/tokens.ts`): `DEFAULT_THEME` is `cartoon` and the new
  `DEFAULT_MODE` is `light`. `buildThemeCss` puts the default theme on `:root` as before, so
  Cartoon's light colours are the base block.
- **First paint:** the `[locale]` layout renders `<html data-theme="cartoon" data-mode="light">`.
  The head script (`themeBootstrapScript`) applies a saved theme and a saved light or dark mode as
  before, and now removes `data-mode` for a saved `system`, so that choice keeps following the OS.
  Without a mode cookie the server's light mode stays, whatever the OS prefers.
- **Client** (`lib/theme-client.ts`): `restoreThemeFromCookies` (after a language switch re-renders
  `<html>`) does the same: a saved mode, `system` → follow the OS, nothing → `DEFAULT_MODE`.
  `ThemeControls` starts from Cartoon / Light before it reads `<html>`, matching the server.
- **Who sees the change:** only visitors who never picked a theme in this browser. A theme picked in
  the Settings popover or on the profile sets both cookies (`ayvago-theme`, `ayvago-mode`) and wins.
  A signed-in player whose profile holds a theme gets that theme (`reconcilePreferences`); a
  profile without one stores the browser's current theme, now Cartoon / Light.
- Games receive the active theme and mode in `GHA_START` as before; the PWA manifest and the
  theme-colour script read `<html>`, so they follow the new default without changes.

**Tests:** `packages/themes` checks the new default and runs the head script against cookie
cases (none → cartoon light; minimal + system → no mode; arcade + dark; a retired retro cookie
→ arcade). Web tests unchanged and passing. Playwright on the built app: a new visitor gets
Cartoon light with the OS in light and in dark, on desktop and phone; a saved Minimal + System
follows a dark OS; a saved Arcade stays Arcade.

**Open:** none.

## 5.60 Contact page polish ✅ code
The owner asked to polish the Contact page (`/contact`) in the visual language of slices 5.45–5.56.
UI only: still email only, with no contact form, no Firestore, no functions and no new routes; the
address is still `PRIVACY_CONTACT` (`NEXT_PUBLIC_PRIVACY_CONTACT` or the owner's default), the same
as the footer and the privacy page. The page stays a statically generated server component; only
the copy button runs in the browser. The privacy and terms pages keep `legal.module.css` unchanged;
Contact has its own `components/contact/contact.module.css`.

- **Hero** (`ListHero`, slice 5.47): a chat-bubbles icon, "Contact" and a one-line intro. Under it
  the **email card**: an envelope tile, "Email us" (an `h2`), the address as a `mailto:` link (a
  line-break chance after the "@", so a narrow phone never splits a word) and **Copy address**.
  The button copies through the Clipboard API, then the old `execCommand('copy')`
  (`lib/contact/copy.ts`); it says "Copied" with a check for 2.5 s. Where both are refused it
  selects the address on the page and shows "Copying is blocked here. The address is selected so
  you can copy it yourself." A polite `role="status"` region that stays in the page announces
  either result. Both labels share one grid cell, so the button never changes width. Two chips
  follow: "We usually reply within a few days" and "Write in English or Turkish" (no firmer
  promise than the old page's).
- **What can we help with?** Five cards (Report a bug; Suggest a game or feature; Account,
  username or a score; Privacy and data; Business and partnerships), each with an icon tile, a
  title (`h3`), one line and a **Write to us** link to `mailto:` with a localized subject ("Bug
  report" / "Hata bildirimi" ...). The bug card's email starts with a short template (Game,
  Device, Browser, What happened). `mailtoHref` (`lib/contact/mailto.ts`) percent-encodes both
  fields (spaces as `%20`, never `+`; line breaks as CRLF, RFC 6068). Each link is described by
  its card's title (`aria-describedby`). Five in a row when the page is wide, two (the odd last
  card across both) from 560 px of page, one on phones, by container queries, so a pinned menu
  narrowing the page counts too.
- **Tips for a good bug report**: a dashed checklist card (the game's name, the device, the
  browser and its version, what happened, a screenshot).
- **Do it yourself**: whole-card links with an icon tile and a chevron, like the list pages'
  "More categories": download or delete your data (`/profile#data`), ad and cookie choices
  (`/privacy#ads`), theme and language (`/profile#settings`; the line also points at the top bar's
  Settings button, since the signed-out profile has no settings) and About Ayvago (`/about`).
- **Accessibility**: headings in order (`h1`, then `h2` per section and `h3` per topic), each
  section `aria-labelledby` its heading, every link and button at least 44 px tall, no sideways
  scroll at 360 px, focus rings on every control, and reduced motion turns off the hover lifts and
  transitions. No layout shift: everything is in the server HTML.
- **Themes**: semantic tokens only. Cartoon keeps ink outlines and the offset shadow on the email
  card, the topic and self cards and the copy button; Arcade square corners, 3 px black edges,
  hard shadows and the pixel font on the controls and chips.
- **Icons**: the contact-only icons (chat, mail, bug, shield, briefcase, cookie, paper plane) live
  in `components/contact/contact-icons.tsx`, drawn like `components/icons.tsx`, so the shared icon
  file is untouched.
- **Messages**: the `contact` namespace is rewritten in English and Turkish (`email.*`,
  `topics.*` with titles, lines and subjects, `tips.*`, `self.*`); the retired `email` sentence,
  `topicsTitle`, `selfServiceTitle`, `selfService` and the old one-line topics are gone.

**Deviations.** No `ContactPage` JSON-LD: `lib/seo` has no JSON-LD helper. The tips section comes
before "Do it yourself", so the bug checklist sits next to the topic cards it helps with. The
profile page does not scroll to `#data` or `#settings` when those sections render after the
account loads; that is unchanged (the account menu's Settings row links there too).

**Tests.** `lib/contact/contact-lib.test.ts` (10: `mailtoHref` with no fields, `%20` spaces and
encoded punctuation, Turkish letters as UTF-8, a CRLF body after the subject, empty fields left
out; `copyText` through the Clipboard API, the `execCommand` fallback when the API is refused or
missing with the text area removed, failure when neither works or outside a browser) and
`components/contact/contact.test.tsx` (18: the address link and copy button with a live region,
every topic's encoded subject in English and Turkish and the bug template, only bugs with a body,
the links described by their titles, the self-service hrefs, headings in order and labelled
sections, the tips, the copy button's reserved label in both languages, the page passing
`PRIVACY_CONTACT` and following `NEXT_PUBLIC_PRIVACY_CONTACT` with no hard-coded address, the
metadata, the anchors `data`, `settings` and `ads` existing on their pages, both locales' keys and
no retired keys). Web tests, `pnpm format:check`, `pnpm typecheck` and
`pnpm --filter @ayvago/web build` pass. Playwright on `next start`: Enter on the focused button
copies the address and announces it, the button returns to "Copy address" after 2.5 s, a page
without the Clipboard API and with `execCommand` refused selects the address and shows the
message, and a refused Clipboard API falls back to `execCommand` without leaving a text area
behind; screenshots before and after in Minimal light and dark, Cartoon light and dark and
Arcade at 1440 px, 820 px, 390 px and 360 px, Turkish, and the copied and fallback states, with no
horizontal scroll and no target under 44 px.

**Open.** Nothing.

## 5.61 Privacy and terms pages polish ✅ code
The owner asked to polish the privacy page, then the Terms of use page too. UI only: **the legal
text is unchanged** in both languages (every paragraph renders word for word from the same message
keys), as are the anchors, the `UPDATED` dates (2026-11-20 and 2026-11-19), the metadata and the
ad consent (`AdChoice`: its storage, events and Google CMP branch).

- **One legal layout** (`components/legal/legal-page.tsx` + `legal-page.module.css`) used by both
  pages through `privacy-content.tsx` and `terms-content.tsx`; the routes only set the locale and
  pass `UPDATED` and `PRIVACY_CONTACT`. The sections, their paragraph keys and the cards live in
  `lib/legal/sections.ts`, so the tests check them without rendering. Server components, except the
  table of contents' highlight (`legal-toc.tsx`) and the existing `AdChoice`.
- **Hero**: a shield (Privacy) or a document (Terms) in the list pages' icon tile, the title, the
  existing "Last updated: …" line as a chip (it wraps on the narrowest phones), and the intro.
- **At a glance**: six cards, each a short restatement of the text that links to its section.
  Privacy: what we store (kept in the EU), play as a guest, games never get your account, download
  or delete on the profile, ads and cookies (no analytics cookies; ad cookies and personalised ads
  only with consent), your rights (GDPR wording in English, KVKK in Turkish). Terms: free to play,
  guest or account, fair play, names and respect, no ads during play, Remove ads. Nothing in them
  goes beyond the paragraphs.
- **On this page**: from 1024 px a sticky column beside the sections (`nav` with `aria-label`),
  where an IntersectionObserver band under the top bar marks the section being read with
  `aria-current="true"` (the last one at the end of the page); below 1024 px a `<details>` list
  above the sections. Links are 44 px tall.
- **Sections** as cards with an icon tile beside each `h2` (`aria-labelledby`), the text at about
  68 characters a line, and `scroll-margin-top` under the sticky top bar, so `/privacy#delete-data`
  (Meta's data-deletion URL), `/privacy#ads` (footer, settings) and `/terms#fairPlay` land on the
  heading. Privacy's delete-data section gets "Open your Profile page" (`/profile#data`, the
  profile's "Your data" card that the text names); its ads section shows `AdChoice` in a highlighted
  settings card (restyled only from the outside). The terms' ads section, whose last paragraph
  points to the privacy page, gets "Ads and cookies on the privacy page" (`/privacy#ads`); fair play
  links to nothing new.
- **Contact card** at the end (`#contact`): the existing sentence with the address, a "Send us an
  email" button (`mailto:` from `PRIVACY_CONTACT`, never hard-coded) and "Contact page"
  (`/contact`); without an address the privacy page keeps its profile link. Then "Back to top".
- **Icons**: `ShieldIcon`, `DocumentIcon`, `DatabaseIcon`, `TrashIcon`, `CookieIcon`,
  `MegaphoneIcon`, `ScaleIcon`, `MailIcon`, `CopyrightIcon`, `ArrowUpIcon` in `icons.tsx`.
- **Themes, phones, print**: semantic tokens only; Cartoon keeps its ink outline and offset shadow,
  Arcade square corners, 3 px ink edges, hard shadows and the pixel font on the chip, labels and
  buttons. Phones: 16 px gutters, the hero's intro under the icon, one card a row, buttons across
  the width, no horizontal scroll at 360 px. Reduced motion turns off the card lift and the
  transitions. Print hides the cards, the table of contents, the icons, the buttons and the ad
  choice, leaving the text.
- **Messages**: a new `legal` namespace (`atAGlance`, `onThisPage`, `backToTop`, `contactPage`);
  `privacy.glance.*`, `privacy.openProfile`, `privacy.contact.emailButton`, `terms.glance.*`,
  `terms.privacyAds` and `terms.contact.emailButton` (the Turkish follows each page's register:
  "siz" on Privacy, "sen" on Terms). No existing key changed.

**Deviations.** The Terms page was first to stay as it was; the owner then added it to the slice,
so both share the layout. `components/legal/legal.module.css` stays: `AdChoice`, About and Contact
still use it, and it is unchanged. The desktop table of contents and the phones' list are two
`nav`s with the same label, of which only one is displayed at a time.

**Tests.** `components/legal/legal-pages.test.tsx` (25, both pages): every anchor is a section
labelled by its `h2` (`data`, `delete-data`, `storage`, `ads`, `rights`, `contact`; `service`,
`accounts`, `fairPlay`, `names`, `ads`, `rights`, `liability`, `changes`, `contact`); the sections
list exactly the paragraph keys of the catalogs; every paragraph, the title and the intro render
word for word in English and Turkish; one `h1`; the date chip in both languages; the routes keep
`UPDATED`, `generateMetadata` and the alternates; the table of contents (desktop and phone) links
the sections in order, named after their headings, with one `aria-current`; the cards link to
existing anchors; the contact card's `mailto:` comes from the contact passed in (the default
`PRIVACY_CONTACT` or another), and Privacy falls back to the profile link without one; the
delete-data button goes to `/profile#data`; `AdChoice` sits in the ads section; the terms' ads link
goes to `/privacy#ads` and fair play has none. Web tests (650), `pnpm format:check`,
`pnpm typecheck` and `pnpm --filter @ayvago/web build` pass. Playwright on `next start`: the ad
choice still stores `ayvago:ad-consent` and presses its button; the column marks the section in view,
the clicked one and Contact at the end; Back to top; the phones' list opens with 44 px links; the
print view hides the navigation and the cards. Screenshots before and after of both pages in Minimal
light and dark, Cartoon light and dark and Arcade at 1440 px, a tablet at 820 px, phones at 390 and
360 px and in Turkish; deep links to `/en/privacy#delete-data`, `/en/privacy#ads` and
`/en/terms#fairPlay` put the heading about 45 px under the top bar; no horizontal scroll anywhere.

**Open.** ⏳ The owner's legal review of the Terms of use (slice 3.5) still stands; the layout does
not change it.

## 5.62 Mode boards: one leaderboard per game mode ✅ code
Some games have modes whose scores cannot be compared (Last Convoy: Campaign and the endless Last
Stand; Putt Park: 9-hole rounds and All 18 holes). The owner asked for a separate board per mode.
Decision: [ADR 0032](../adr/0032-mode-boards.md).

- **Manifest** (`packages/shared/src/manifest.ts`): optional `boards`, 2–4
  `{ id, title: { en, tr? } }` in display order, ids `[a-z0-9-]{1,24}` (`MODE_BOARD_ID`) and
  unique; the first is the default board. `SeedGame` carries it in its `manifest`, so the generated
  `arcade-catalog.ts` is valid with or without it (not edited here).
- **Shared helpers** (`packages/shared/src/leaderboard.ts`): `ModeId` (null = the default board),
  `boardDocKey`, `seasonArchiveKey`, `gameModes`, `resolveModeBoard`.
- **Protocol 2.9** (`packages/platform-adapter`, `ADAPTER_VERSION` 2.9.0):
  - `GameResult.board?: string`, sent in `GHA_END` only when well formed;
  - `StartConfig.bests?: Record<string, number | null>`, kept by the adapter only for well-formed
    ids with a finite number or null; `best` stays the default board's;
  - the header lists 2.8 (it was missing) and 2.9.
- **Bridge and game page** (`apps/web/lib/gha/bridge.ts`, `components/game/game-player.tsx`):
  `parseGameMessage` keeps a well-formed `board`; the player resolves it against the catalog,
  passes it to `finishSession` only for a mode board, keeps mode-board runs out of the browser's
  local best (like practice), sends `bests` in `GHA_START` (`startBests` in
  `lib/leaderboard/server-best.ts`: one entry read per board, side by side, same 1.5 s timeout),
  names the board in the rank note ("Endless: #6 this week") and, on `GHA_OPEN_LEADERBOARD`,
  switches the panel to the last run's board (`SHOW_BOARD_EVENT`) before scrolling to it.
- **Functions:**
  - `games.ts`: `LeaderboardGame.boards` and `modes` from the catalog (a malformed list is
    ignored with a warning);
  - `leaderboards.ts`: every ref, `applyScore`, `rankOf`, `closeSeasons`, the guest merge, the
    profile sync and account deletion take the mode; mode boards live at `boards/season_<id>`,
    `boards/all_<id>` and `seasons/<seasonKey>_<id>`, the default board where it always was;
  - `sessions.ts`: `finishSession({ ..., board? })` refuses a malformed id before claiming the
    session, scores an unknown one on the default board (logged), records `board` on the session
    and on a flagged run, compares outliers with the run's own board and returns `board`;
  - `moderation.ts`: an approved flag goes to its board; a board the game no longer lists is
    rejected (`board-gone`).
- **Rules** (`firebase/firestore.rules`): board and archive ids must be the default board's or
  `_<board id>` variants; anything else under `leaderboards/` is refused. Still read-only for
  clients.
- **What counts:** a run counts once, on its own board. Play stats and per-run XP: every run;
  board-based XP bonuses and achievements, "Personal best!" and the rank note: the run's board;
  the toolbar's best before a run, `GHA_START.best` and the local best: the default board.
- **UI** (`components/leaderboard/`): `LeaderboardPanel` gets `boards` (titles in the page
  locale, `lib/leaderboard/boards.ts`) and shows a pill-shaped segmented control (`role="group"`,
  `aria-pressed`) above the weekly / all-time tabs, in the Cartoon outline and the Arcade square
  pixel-font look; the list's label names the board. The full page uses `GameLeaderboards`, which
  shares the chosen board with last week's list ("Last week's top players: Endless"). The hooks in
  `lib/leaderboard/board.ts` and `StandingCard` take the mode.
- **Fixture:** the bridge fixture game lists Classic (default) and Endless; its page has an "End on
  Endless" button (`board: 'endless'`) and shows the `bests` it receives.
- Messages: `leaderboard.modes`, `modeBoard`, `lastSeasonMode`, `game.runRankBoard`,
  `runRankUpBoard` in English and Turkish.

Deviations: `board` is on `GHA_END`, not `GHA_SESSION_START` (ADR 0032 §2: the session opens
before the game must know its mode, and the checks are the same either way). There is no separate
leaderboard overlay; `GHA_OPEN_LEADERBOARD` selects the board in the page panel. The list's
accessible name includes the board for the default board too ("Classic: This week").

Tests:
- `packages/shared`: `leaderboard.test.ts` (+4: keys, modes, resolving), `manifest.test.ts` (+3:
  2–4 boards, games without, refused shapes).
- `packages/platform-adapter/src/adapter.test.ts` (+3: `board` in `GHA_END`, `bests` passed on
  and sanitized; version 2.9.0).
- `apps/web`: `bridge.test.ts` (+3: `board` parsed, the fixture's runs resolved, `bests` in
  `buildStartConfig`), `best.test.ts` (+3, `startBestsOf`), `boards.test.ts` (new, 3),
  `leaderboard-panel.test.tsx` (new, 3: no switch for one board, buttons in order with the
  default pressed, Turkish titles and the board in the list's name), `catalog.test.ts` (+1: the
  fixture's two boards).
- `firebase/tests`: `leaderboards.test.ts` (+7: a run on its own pair with the session's board,
  bests and ranks per board, default / unknown / null ids, malformed ids refused without claiming
  the session, practice off every board, the weekly job archives `<season>_endless`, merge,
  rename, sync count and deletion on every board), `moderation.test.ts` (+2: approval onto the
  flag's board, `board-gone`), `firestore.test.ts` (+2: mode-board documents, entries, queries
  and archives readable but not writable; other ids refused).
- Full runs: shared 165, adapter 33, themes 22, web 721, firebase 272 passed (3 skipped, the live-trigger variants). `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass.

Checks: end to end on `next start` against the emulators with the fixture game: `GHA_START` gave
`bests: {"classic":null,"endless":null}`, "End on Endless" scored on `season_endless` /
`all_endless` with "Endless: #6 this week" in the toolbar, the game's Leaderboard button switched
the panel to Endless, and the next `GHA_START` gave `{"classic":null,"endless":50}`. Screenshots of
the game page panel (Classic and Endless) and the full page (Endless, with last week's Endless
list), desktop 1366 px and a 360 px phone, in Minimal light and dark, Cartoon and Arcade, Turkish
on the phone in Cartoon.

Still open: ⏳ the studio's part (adapter 2.9, `boards` for Last Convoy and Putt Park, `board` in
`endGame`), then the catalog sync. No cross-game player ranking exists yet; when one comes it
should read the default boards (ADR 0032 §6).


## 5.63 Server-dealt Okey: the referee engine ✅ code
Online Okey tables are run by the host's browser: every seat derives the deal from a shared seed,
so anyone can read every rack and the centre pile, and the host's browser plays the bots. The
owner asked to start dealing on the server. Decision:
[ADR 0033](../adr/0033-server-dealt-okey.md) (four slices; this is part A, the engine).

- **Rules** (`packages/shared/src/okey/rules.ts`): the studio's Okey rules (`games/okey/logic.ts`:
  tiles, deal, finishing analysis, seven pairs, the okey as a joker, the spare okey, hand points,
  the bots) copied over and made strict-mode clean. This file is now the original; the studio will
  copy it (slice D).
- **Referee** (`packages/shared/src/okey/referee.ts`), pure and deterministic apart from the
  bots' random source the caller passes:
  - `newOkeyMatch({ seed, bots, handsPerMatch, turnSeconds, now })` deals the first hand (5 or
    11 hands per match, `OKEY_HANDS`; the start dealer from the seed; hand seeds as in the studio
    game, so solo and online deals match);
  - `applyOkeyMove(state, seat, move, now)` checks and applies `draw`, `take`, `discard <tile>`
    and `finish <tile>`, refusing with a reason (`not-your-turn`, `wrong-phase`, `no-discard`,
    `not-in-rack`, `not-finished`, `hand-over`, `match-over`); an empty centre pile ends the hand
    with no winner; a finish takes the best finish (the spare okey thrown when it can be) and
    scores it;
  - `nextOkeyHand` deals the next hand or ends the match;
  - `playOkeyBots` plays bot and away seats until a present player is on turn (moves for away
    players are marked `auto`); `setOkeyAway` hands a seat to the referee and back;
  - `timeoutOkeyTurn` plays an overdue turn once the clock and `OKEY_TIMEOUT_GRACE_MS` (5 s) have
    passed, refusing earlier claims (`too-early`);
  - `okeyPublicView` (no seed, no racks, the pile as a count, the winner's rack once a hand is won)
    and `okeyRackView` (one seat's rack).
- Not exported from the package index (its names, such as `deal`, are Okey's own); the functions
  will import the files by path as they do the rest of the shared code.

Deviations: none in behaviour; nothing reads the engine yet. The Realtime Database paths, the
rules, the callable, protocol 2.10 and the studio client are slices B–D (ADR 0033 §7).

Tests:
- `packages/shared/src/okey/rules.test.ts` (new): the studio's rule checks (finishes with and
  without the okey, seven pairs, the spare okey thrown for double points, false jokers, 12-13-1
  runs, bots always throw a spare okey to finish over 40 seeded hands).
- `packages/shared/src/okey/referee.test.ts` (new, 16): deal sizes and seeds, the public view
  hides the seed and racks, rack view, refusals, draw / take / discard flows, a scored finish with
  the okey, a false finish refused, an empty pile ending the hand, next hand and match end, whole
  bot matches with all 106 tiles accounted for after every hand, bots stopping at a present
  player, `auto` moves for away seats, and timeouts refused before the grace and played after it.
- Full runs: shared 182 passed; `pnpm format:check` and `pnpm typecheck` pass.

Still open: slices B (database, rules, callable), C (protocol 2.10, bridge, table page) and D
(studio thin client), then a decision on ranking online Okey.

## 5.64 Server-dealt Okey: the database node and the referee callable ✅ code
Part B of [ADR 0033](../adr/0033-server-dealt-okey.md): the referee engine of slice 5.63 now runs
on the server. Nothing on the client calls it yet (protocol 2.10 and the table page are slice C),
so online tables still play as before.

- **Database node** `tableReferee/{code}` (`firebase/database.rules.json`), one per table and
  written only by the function:
  - `state`: the whole `OkeyState` as JSON (the seed, every rack, the pile); `.read: false` for
    everyone, the host and the seated players included;
  - `view`: `{ data, rev }`, `okeyPublicView` as JSON, readable by any uid seated at
    `tables/{code}` (the same seat check as `tableMoves`);
  - `racks/{seat}`: `{ data, rev }`, `okeyRackView` of that seat as JSON, readable only when
    `tables/{code}/seats/{seat}/uid` is the reader's uid;
  - `createdAt` (when the match was dealt; indexed for the cleanup).
  No client writes anywhere under it. JSON strings keep RTDB's array quirks out; `rev` grows by one
  on every change and is the same in the view and every rack.
- **Callable `tableAct({ code, act, move?, hand? })`** (`firebase/functions/src/table-referee.ts`,
  europe-west1, `requirePlayer`, validated input, 60 acts per player per minute in
  `tableActRate/{uid}`, structured logs):
  - `start`: the host of a playing Okey table (`gameId` `okey`) deals the match once (seed from
    `crypto.randomInt`, bots from the seats, hands and turn time from `settings` with the
    `lobby` defaults); a second start changes nothing;
  - `move`: `draw`, `take`, `discard id` or `finish id` from the caller's seat, looked up in
    `seats`, never taken from the input;
  - `timeout`: anyone seated; the engine checks the server clock against the turn time and grace;
  - `next`: anyone seated once the hand is over; `hand` is the hand the caller saw end, so a late
    second press does nothing.
  Before each act, human seats with no uid or whose uid is not in `tables/{code}/online` are
  marked away (and back when they return); bots and away seats are played after every act. The
  bots' random source comes from the state (seed, log length, hand), so a transaction that runs
  again plays the same moves. State, view and racks change in one admin transaction on
  `tableReferee/{code}`. Refusals are `failed-precondition` with the engine's reason (and the
  current `rev`); table checks refuse with `no-table`, `not-okey`, `not-playing`, `not-seated`,
  `not-host`, `no-match`.
- **Cleanup:** `cleanupRooms` deletes a table's referee node with the table, referee nodes of
  matches dealt over two hours ago (a table its host deleted leaves one behind) and act counters
  an hour after their minute.

Deviations:
- ADR 0033 §7 named two paths (`tableGame`, `tableHands`); one node keeps state, view and racks in
  one transaction. The ADR records the refinement.
- `next` may come from any seated player, not only the host, so a table goes on when the host is
  away; the hand number makes it idempotent.
- The caller's own seat always counts as present: a player who acts is at the table even when
  their presence entry lags behind, so the referee never plays their turn under them.
- A refused act still keeps the away-seat sync it ran first (bots answering for a player who
  left); a `timeout` claim whose away seat was just played answers ok.

Tests:
- `firebase/tests/table-referee-rules.test.ts` (new, 5): the state, the whole node and all racks
  unreadable to everyone (host and seated players included); the view for seated uids only; each
  rack only for its seat's uid (not another seated player, not the host, not a bot seat); no client
  write anywhere under the node; act counters out of reach.
- `firebase/tests/table-referee.test.ts` (new, 12): start (no table, not Okey, not playing, not
  the host, not seated, then dealt; idempotent; moves before the deal refused), a full flow of two
  people and two bots over four turns with the bots answering, refusals (not your turn, not
  seated, a tile from another rack, wrong phase, bad input) changing nothing, no rack, pile or seed
  in the view, the rate limit, `timeout` too early and after the clock, `next` after a hand ended
  on an empty pile (and a second press doing nothing), an away seat played with `auto` moves and
  given back, a seat left empty played, and the cleanup.
- Full runs: firebase 289 passed, 3 skipped (21 files); `pnpm format:check`, `pnpm typecheck` and
  `pnpm test` pass.

Still open: slices C (protocol 2.10, bridge and table page behind a flag) and D (the studio's thin
client), then a decision on ranking online Okey.

## 5.65 Server-dealt Okey: protocol 2.10 and the table page ✅ code
Part C of [ADR 0033](../adr/0033-server-dealt-okey.md): games can now talk to the referee of
slice 5.64 through the platform. Everything is behind the switch `NEXT_PUBLIC_OKEY_REFEREE` (`1`
on, off by default); off, nothing changes anywhere. Online Okey keeps its host-run tables until
the studio's Okey speaks 2.10 (slice D) and the owner turns the switch on.

- **Protocol 2.10** (minor: optional fields and new messages only; `ADAPTER_VERSION` 2.10.0, the
  header's history line). Named for any table game: the referee kind is a string, today only
  `'okey'`.
  - `GHA_START.config.table.referee?: 'okey'`: present only when the platform runs this table's
    match on the server. A game that does not know it ignores it and plays as before.
  - Game → platform `GHA_REFEREE_ACT { id, act, move?, hand? }`: `id` the game's request id (a
    string of 1–64 characters or a whole number, echoed back), `act` `start | move | timeout |
    next`, `move` a plain object (≤ 1,000 characters of JSON) with `move` only, `hand` a whole
    number with `next` only.
  - Platform → game `GHA_REFEREE_RESULT { id, ok, reason?, rev? }` once the callable returned:
    `reason` is the referee's or the function's refusal (`not-your-turn`, `too-early`,
    `not-host`, `no-match` …), a network error code (`unavailable`, `deadline-exceeded` …) or
    `disabled` (no referee at this table); a refusal always has one.
  - Platform → game `GHA_REFEREE_STATE { view, viewRev, rack, rackRev, seat }`: the public view
    and the player's own rack as parsed objects (`null` before a match exists), their revisions
    and the player's seat; once on subscribe, then on every change of either.
  - Adapter (`packages/platform-adapter`): `multiplayer.referee`, `multiplayer.refereeState`,
    `multiplayer.refereeAct(act, { move, hand })` (a Promise that never rejects: `disabled`
    without a referee, `bad-move` / `bad-hand` / `bad-act` for malformed acts without asking the
    platform, `no-answer` after 20 s, `refereeTimeoutMs` in the options) and
    `multiplayer.onRefereeState(cb)`. A malformed `referee` is dropped (the table stays); a
    malformed view or rack reads as `null`, a bad rev as 0, a bad seat as the player's own;
    states at a table without a referee are ignored. Backwards compatible: nothing existing
    changed shape.
- **Bridge** (`apps/web/lib/gha/bridge.ts`): `parseGameMessage` reads `GHA_REFEREE_ACT` into
  `{ type: 'refereeAct', id, act, move?, hand? }`, keeping only the act's own field and dropping
  any code or seat the game adds; `refereeResult()` builds the answer; `buildStartConfig` passes
  `table.referee` on.
- **Table page** (`components/game/table-view.tsx`, `game-player.tsx`; helpers in
  `lib/netcode/referee-data.ts` (pure) and `lib/netcode/referee.ts` (database and callable)):
  - for a playing Okey table with the switch on, the match binding carries `referee: 'okey'` into
    `GHA_START` and a `refereeAct` that calls `tableAct` with the page's own table code (the
    callable looks the seat up); without it every act is answered `disabled`;
  - the page follows `tableReferee/{code}/view` and `racks/{mySeat}` while the game runs and
    forwards `GHA_REFEREE_STATE` (only the latest one waits for the game's `GHA_START`; a reloaded
    game gets the current one when it attaches); leaving or unmounting stops both;
  - **timeouts:** besides the game's own `timeout` (slice D), the page claims an overdue turn:
    once the view shows a turn past `turnStartedAt + turnMs + OKEY_TIMEOUT_GRACE_MS` + 0.5 s
    (by the database's clock offset, `serverNow()`), the page of the seat after the one on turn
    claims first and each further seat 1.5 s later; any change of the view (a move, another
    page's claim) cancels the pending claim, and a `too-early` answer is asked again twice, 2 s
    apart. A duplicate claim is only refused (`too-early` or `hand-over`), so this stays safe
    with the game claiming too;
  - away handling stays as in slice 5.64.
- **A second match at the same table** (`firebase/functions/src/table-referee.ts`): `start` from
  the host deals a new match when the stored one is `done` (a fresh seed, scores reset, `rev`
  continuing, `createdAt` restarting the cleanup's two hours). The node now also stores `table`,
  the `createdAt` of the table it was dealt for: a table never goes back from `playing` to `open`,
  so one table is one play session, and a match stored for another value (a deleted table whose
  code a new table got before the cleanup) counts as none. Idempotent: the second start for the
  same session sees a running match and changes nothing. No rule change (the node is written only
  by the function).
- **Fixture game** (`tools/fixture-game`): with `table.referee` it shows the referee's state
  (seat, hand, phase, whose turn, own rack size, revs) and buttons for `start`, `draw`,
  `discard` (the rack's first tile), `next` and `timeout`, and each `GHA_REFEREE_RESULT`.
- `NEXT_PUBLIC_OKEY_REFEREE` is listed in `turbo.json` and `apps/web/.env.example`.

Deviations:
- `OKEY_TIMEOUT_GRACE_MS` and the `OkeyPublicView` / `OkeyRackView` / `OkeyPhase` types are now
  exported from the `@ayvago/shared` index (named exports only; the rest of the Okey files stays
  out), so the web app uses the same grace as the referee.
- The page never sends `start` or `next` itself: the game decides when its table is ready and
  when a hand's result has been shown.
- No new field in `tables/{code}`: its `createdAt` identifies the play session (see above).

Tests:
- `packages/platform-adapter/src/adapter.test.ts` (+9, 42): the referee kind (and a malformed one
  dropped with the table kept), acts with request ids resolved by their own result, malformed
  acts refused locally, `disabled` without a referee and offline, `no-answer` on a timeout,
  states delivered and kept, shapes sanitised, states ignored without a referee.
- `apps/web/lib/gha/bridge.test.ts` (+5): the four acts, only the act's own fields kept (no code
  or seat from the game), bad ids, acts, moves (non-objects, too large, cyclic) and hands
  refused, results, `table.referee` in `GHA_START`.
- `apps/web/lib/netcode/referee-data.test.ts` (new, 11): the switch, `tableReferee`, reading
  `{ data, rev }` parts, `GHA_REFEREE_STATE` from snapshots, the callable input, failure reasons
  from callable errors, and the timeout claim's delay and order.
- `firebase/tests/table-referee.test.ts` (+2, 14): the next match after a `done` one (host only,
  moves refused as `match-over` before it, a new seed, revs continuing, a second start dealing
  nothing) and a match stored for an earlier table with the same code counting as none.
- Full runs: adapter 42, shared 182, themes 22, web 737, firebase 291 passed and 3 skipped;
  `pnpm format:check`, `pnpm typecheck` and `pnpm --filter @ayvago/web build` pass.
- In the browser (`next start` built with `NEXT_PUBLIC_FIREBASE_EMULATORS=1`,
  `NEXT_PUBLIC_OKEY_REFEREE=1`, Okey pointed at the fixture game with
  `AYVAGO_DEV_ENTRY_OVERRIDES`, Playwright recording every message the game frames receive; two
  players and two bots):
  - both games got `config.table = { settings, hostSeat: 0, referee: 'okey' }` and a first
    `GHA_REFEREE_STATE` with `view: null`;
  - the guest's `start` was refused `not-host`, the host's dealt (`ok`, rev 1); both pages then
    showed hand 0 with a 15-tile rack for the dealer and 14 for the other, the same revs;
  - four turns of draw and discard with the bots answering, each act `ok` with the next rev, an
    out-of-turn draw refused `not-your-turn`, `next` refused `hand-not-over`, `timeout` refused
    `too-early`; the two racks never shared a tile and the view held counts only;
  - left alone, the next seat's page claimed the overdue turn about 35.5 s after it began (30 s,
    the grace and the margin): the referee played it with `auto` moves and the state reached both
    games;
  - a reload of the guest's page brought the current state into the new game;
  - with the switch off, `config.table` had no `referee`, an act was answered `disabled`, no state
    was sent and no referee node was written.
  The local emulators keep the functions' Realtime Database namespace (`demo-ayvago`) apart from
  the web app's (`demo-ayvago-default-rtdb`), so for this check the web build was pointed at
  `demo-ayvago` (and the rules loaded there) and the change was reverted afterwards; nothing of it
  is committed.

Still open: slice D (the studio's Okey as a thin client for refereed tables: the 2.10 adapter,
the rules file copied, `start` / `move` / `next` / `timeout` through `refereeAct`), then the owner
turns the switch on; then a decision on ranking online Okey. The local emulator namespace mismatch
above is worth a separate fix if more database callables get browser checks.

## 5.66 Quiet timeout claims at refereed Okey tables ✅ code
The live test of server-dealt Okey (slices 5.63–5.65, two guests and two bots at a private table
on ayvago.com, a whole match of five hands and a rematch) worked end to end, but each overdue turn
left two failed `tableAct` calls (HTTP 400, `too-early`) in the browser console. Tracing the calls
showed why: the first page's claim played the turn; the second page's claim (1.5 s later, before
its view had changed) and the game's own backup claim then reached the referee when the *next*
turn had just begun, so they were checked against that turn's clock.

- **`tableAct timeout` takes `at`** (optional, a non-negative whole number): the start of the
  turn being claimed, the view's `turnStartedAt`. When the match's turn no longer started then,
  or the hand or match is over, the claim is answered `{ ok: true, rev }` and changes nothing. A
  claim without `at` behaves as before; a malformed `at` is refused (`invalid-argument`, `at`).
- **The table page** sends `at` with its own claims and adds it to a `timeout` the game sends
  (`tableActInput` reads it from the page's latest view, which is at least as recent as the
  game's), so no protocol change: the game still sends `GHA_REFEREE_ACT { act: 'timeout' }`.
- `claimedTurnStart` (`lib/netcode/referee-data.ts`) reads a usable `turnStartedAt`.

The other console errors of the live test were refusals as designed (`not-your-turn` for a move
out of turn) or came from the test's own driver (`wrong-phase`: a second draw sent before the
first one's state arrived); the studio's Okey now waits for that state before it sends another
move (selchook/retrophile-games, Okey 1.5.3).

Tests: `firebase/tests/table-referee.test.ts` (+1: a second claim for a played turn is ok and
leaves `rev` alone; malformed `at` refused), `apps/web/lib/netcode/referee-data.test.ts` (+2:
`at` from the view on timeout claims only; `claimedTurnStart`). Full runs: web 739, firebase 292
passed (3 skipped); `pnpm format:check` and `pnpm typecheck` pass.

## 5.67 A game's late timeout claim answered by the page ✅ code
The live re-test after 5.66 (two guests and two bots at a private table on ayvago.com, a whole
hand, a timeout and the next hand) still left one `tableAct` 400 per overdue turn. The page's
own claim played the turn (`at` named it, so a second page's claim was answered as done), but
the game's backup claim reached the page a moment later. By then the page's view showed the
*next* turn, so 5.66 put that turn's start in `at`, and the referee rightly answered
`too-early`.

- **`earlyTimeoutAnswer`** (`lib/netcode/referee-data.ts`): while the turn on the page's view is
  in `draw` or `discard` and still inside `turnMs` + the 5 s grace by the server's clock as the
  page knows it, a game's `timeout` is answered `{ ok: false, reason: 'too-early', rev }` (the
  view's revision) without calling `tableAct`. This is the answer the referee would give. An
  overdue turn, a finished hand or match, or a view the page cannot read still goes to the
  referee.
- **The table page** checks it before it forwards a `timeout` from the game. It keeps the latest
  referee part (view and revision) in a ref for that. Its own claims are unchanged.
- The game is not changed by this slice: it still sends `GHA_REFEREE_ACT { act: 'timeout' }`.
  The same re-test found a quick second draw while the rack trailed the view (`wrong-phase`).
  The studio's Okey now waits until its screen shows an accepted move (selchook/retrophile-games,
  Okey 1.5.4).

Tests: `apps/web/lib/netcode/referee-data.test.ts` (+2: `too-early` inside the clock and the
grace, with and without a revision; overdue turns, finished hands and unusable views go to the
referee).

## 5.68 Minimal dark is the default theme ✅ code
The owner asked for Minimal in its dark colours to be the default theme, replacing Cartoon light
(slice 5.59). Decision: [ADR 0034](../adr/0034-minimal-dark-default.md).

- **Tokens** (`packages/themes/src/tokens.ts`): `DEFAULT_THEME` is `minimal`, `DEFAULT_MODE` is
  `dark`. `buildThemeCss` puts the default theme on `:root`, so Minimal is the base block and its
  dark colours apply through `data-mode="dark"`.
- **First paint:** the `[locale]` layout renders `<html data-theme="minimal" data-mode="dark">`
  from the constants; the head script applies saved cookies as before (a saved `system` removes
  `data-mode`). `restoreThemeFromCookies` falls back to `DEFAULT_MODE` (dark) without a mode
  cookie; `ThemeControls` starts from Minimal / Dark before it reads `<html>`.
- **Who sees the change:** only visitors who never picked a theme in this browser, and signed-in
  players without a theme on their profile. Saved choices win.
- Games, the PWA manifest and the theme-colour script read the active theme and follow it.

**Tests:** `packages/themes` checks the new default (Minimal has a dark mode) and the head script
without cookies (→ minimal dark) and with only a retired retro cookie (→ arcade, dark mode); the other cookie cases are unchanged.

**Open:** none.

## 5.69 Landscape games play full-screen and sideways on phones ✅ code
The owner asked that games like Backgammon (Tavla) and Okey be played in landscape and full
screen on phones. Until now a landscape game got a small 16:9 stage inside the portrait page;
only the toolbar's fullscreen button made it fill the screen, and only on Android Chrome (iPhone
Safari has no element fullscreen). Decision:
[ADR 0029 amendment](../adr/0029-adaptive-orientation.md#amendment-landscape-games-fill-a-phone-slice-569).

Scope: phones (`isPhone`) and manifest `orientation: 'landscape'` only. Adaptive games keep their
portrait stage on phones, portrait games keep theirs, and desktops and tablets are unchanged.

- **Start fills the screen.** The cover's Play, inside the tap, calls `enterPhoneLandscape`
  (`lib/orientation.ts`): `requestFullscreen()` on the stage before the first await, then
  `lockLandscape()`. On the room and table pages the game opens without a cover, so the player
  tries the same thing as soon as it mounts; the browser only allows it shortly after the
  player's own tap (the host's Start), otherwise the in-page mode does it.
- **The in-page mode.** Where element fullscreen is missing (`fullscreenEnabled` false or no
  `requestFullscreen`: iPhone Safari, some in-app browsers) or refused, the same stage element
  gets `data-phone-landscape="page"`: fixed, inset 0, `100dvw` × `100dvh`, z-index 200 above the
  site chrome, the game and the cover inside the safe-area insets, and `html[data-stage-fill]`
  stops the page under it from scrolling.
- **Rotate hint.** While either mode is on and the viewport is upright
  (`usePortraitViewport`, `(orientation: portrait)`), a calm dark overlay with a phone that turns
  sideways asks the player to turn the phone (`player.rotateTitle`, `player.rotateBody` in en and
  tr). It goes as soon as the phone is landscape. A solo game is paused under it: the player sends
  `GHA_PAUSE` when the hint appears and `GHA_RESUME` when it goes, the messages it already sends
  while the tab is hidden (`pausesGame` combines both; online rounds are never paused). Studio
  games open their own pause menu on `GHA_PAUSE` during a round, so the player resumes from it.
- **Exit.** A 44 px X in the top left corner (clear of the pause button most games keep top
  right); held sideways the game leaves a 60 px gutter on the left for it, so it never covers the
  game's own corner buttons (Backgammon's and Okey's chat). Phones are wider than 16:9, so the
  gutter takes room the game would letterbox anyway. Leaving fullscreen through the system (back
  gesture, Esc) ends the mode and releases the lock; Esc also leaves the in-page mode; leaving the
  page in fullscreen exits it.
- **The toolbar's fullscreen button** on a phone with a landscape game now enters and leaves the
  same mode, so it also works on iPhone (the in-page mode). Elsewhere it is unchanged.
- **Never a remount.** Only the stage's attributes (`data-phone-landscape`: `off`, `fullscreen`
  or `page`) and `html[data-stage-fill]` change; the iframe keeps its element, its window, the
  GHA handshake and the run in progress.

Files: `apps/web/lib/orientation.ts` (`playsLandscapeOnPhone`, `canRequestFullscreen`,
`enterPhoneLandscape`, `showsRotateHint`, `pausesGame`), `lib/use-portrait-viewport.ts`,
`components/game/game-player.tsx`, `components/game/phone-landscape.tsx` (exit button and rotate
hint), `components/game/game.module.css`, `components/icons.tsx` (`RotatePhoneIcon`),
`app/globals.css`, `messages/en.json` + `tr.json`.

**Tests:** `lib/orientation.test.ts` (+14: who enters the mode, fullscreen detection, fullscreen
then the lock, the request made synchronously, a refused lock, the in-page fallback when
fullscreen is missing or refused, the rotate hint, pausing), `components/game/phone-landscape.test.tsx`
(+3: the labelled exit button, the hint with its icon, Turkish). Full runs: web 758, shared 182,
themes 22, adapter 42, firebase 292 passed (3 skipped); `pnpm format:check`, `pnpm typecheck` and
the web build pass. Playwright against a production build with the studio's local build
(`AYVAGO_DEV_ARCADE_ORIGIN`) on Backgammon and Okey: an emulated iPhone 13 without the
fullscreen API (in-page mode) and a Pixel 7 (real fullscreen; headless Chromium refuses the lock,
so the hint path was exercised), each upright and sideways, through Play, the hint, a round,
upright again (`GHA_PAUSE`, then `GHA_RESUME`), the X, the toolbar button and a system exit or
Esc: the iframe loaded once, kept its element and stayed connected throughout. Minimal light and
dark, Cartoon and Arcade, English and Turkish. Desktop, iPad, an adaptive game (Astro Crew) and a
portrait game (Air Hockey) on a phone stay out of the mode.

**Open:**
- Real devices: iPhone Safari (the in-page mode with real safe areas and the dynamic toolbar),
  Android Chrome's lock, and in-app browsers were checked only in emulation.
- In the in-page mode the system back gesture still navigates back (there is no fullscreen to
  leave); the X and Esc leave the mode. Catching back would need an extra history entry that the
  App Router's own history handling does not treat as a navigation; left for a follow-up.

## 5.70 The game toolbar keeps to one line at every width ✅ code

The owner reported that on Ayvago Winter Cup, pressing Play on the cover moved the fullscreen button
to a second line. Play shows the game frame, and the frame adds the sound button to the toolbar;
the toolbar wrapped (`flex-wrap: wrap`) whenever its title, score text, vote pill and buttons were
wider than the stage. Only phones under 420 px had a one-line form (slice 5.9), so screens from
420 px up (large phones, a narrow window, a tablet beside the side column) could wrap, with any
game whose title or best score was long enough.

**What changed (CSS only, `components/game/game.module.css`):**
- `.toolbar` never wraps, and its width comes from the stage, not its content
  (`contain: inline-size`), so a long title never widens the page.
- The buttons, the vote pill and the divider keep their size (`flex: none`); the title and the
  score area give way (`min-width: 0`), and the score, the run note and the toast end in an
  ellipsis instead of breaking the line.
- The compact form of slice 5.9 (smaller buttons, the score as a number with a trophy, no like
  percentage, notes floating above the bar) now starts below 540 px instead of 420 px: under that
  width the full row of buttons and a score does not fit.

**Tests:** Playwright against the dev server, Turkish and English: the toolbar's height, whether
fullscreen sits on the share button's line and whether anything overflows, before and after Play.
Before the fix, Winter Cup's toolbar grew from one line to two at 420–500 px. After it, every one
of the 115 catalog games at 1280, 768, 540 and 390 px stays on one line, with a worst case added
(a vote pill and a long best-score line injected into the bar); Winter Cup also at 1440, 1024,
900, 600, 560, 540, 539, 500, 420, 360 and 320 px.

**Open:** nothing.

## 5.71 The root URL in the sitemap ✅ code

The owner saw "No referring sitemaps detected" in Search Console's URL inspection. The sitemap
(slices 3.5 and 5.37) listed every indexable page under `/en` and `/tr` only, so the root URL,
which sends a visitor to their language's home page, was in no sitemap.

**What changed (`apps/web/app/sitemap.ts`):**
- `https://ayvago.com/` is the sitemap's first entry, dated like the home page (the day the
  newest game joined), with the home page's `en` and `tr` alternates.
- Every entry also names an `x-default` alternate, the English page, matching the hreflang links
  the pages carry in their `<head>` (`localizedAlternates` in `lib/seo.ts`).

The root answers with a redirect to `/en` or `/tr`, so Search Console may list it under "Page with
redirect" in the Pages report. That is expected: the root is not meant to be indexed itself; the
entry tells Google the site's front door and points it at the language pages.

**Tests:** `app/seo.test.ts` (+1: the root entry first and only once, dated like the home page,
its alternates, and `x-default` on a game page). The local dev server renders the root entry and
265 URLs (264 before).

**Open:** nothing.

## 5.72 Scores for endless games, kept when the player leaves ✅ code

Some studio games never end. The first is Clover Farm, an endless farm tycoon whose Farm Value
only ever rises and is kept across visits in the game's own save. The platform recorded a score
only on `GHA_END`, so the game made the player press "end the day"; a run left without `GHA_END`
went to `abandonSession` (time only). The owner wants that button gone. Decision:
[ADR 0036](../adr/0036-progress-scores.md).

**What shipped:**
- **Manifest** (`packages/shared/src/manifest.ts`): `scoring.submit: 'end' | 'progress'`,
  optional, default `'end'`; a progress score must be `order: 'desc'` and cannot `accumulate`.
  `scoreSubmitMode()` reads it. The catalog sync accepts the field as soon as the studio emits it.
- **Score runs** (`apps/web/lib/leaderboard/session.ts`): `beginRun(gameId, identity, { submit })`;
  `Run.report(score)` keeps a progress run's last running score (finite, not negative, while the
  run is open). `Run.leave({ pageExit })` replaces `abandon()`:
  - a progress run with a reported score is finished through `finishSession` with it (on page
    exit as a `keepalive` fetch with the headers read ahead of time);
  - any other run is abandoned as before.
  `finish` and `leave` share one `closed` flag, so a run is finished or abandoned once.
- **Game page** (`components/game/game-player.tsx`, `app/[locale]/games/[slug]/page.tsx`): the
  page passes `scoreSubmit` from the manifest. `GHA_SCORE` goes to the open solo run (never online
  matches). Every place that abandoned a run now leaves it: a new `GHA_SESSION_START`, Replay,
  Retry, `GHA_END` without a score, unmount and `pagehide`. A run finished on leaving shows
  nothing over the game; the toolbar's last score and personal best and the header's XP follow.
  A late answer never replaces a newer score.
- **Server** (`firebase/functions/src/sessions.ts`): for a progress game `finishSession` reads
  the player's all-time entry on the run's board, and `judgeRun` limits the gain
  (`max(0, score − previousBest) / seconds ≤ maxPerSecond`, the whole score for a first score).
  `maxScore`, `minDurationMs` (a visit shorter than it is `too-short`; the next visit's total
  carries its gain), the duration and outlier checks and calibration are unchanged. The session
  keeps `submit: 'progress'` and `previousBest`.
- **Progress fixture** (`packages/shared/src/seed-catalog.ts` `PROGRESS_FIXTURE_GAME`,
  `FIXTURE_GAMES`): the bridge fixture as a progress game (`progress-fixture`, at most 10 points
  per second), listed with `AYVAGO_DEV_GAMES=1` and live in the Functions emulator. Its "+10"
  button already sends `GHA_SCORE`.

**What the studio emits** for a progress game: its full `scoring` block with `submit:
'progress'` (ADR 0036, "What the studio emits"). The studio's vendored copy of the manifest schema
(`scripts/vendor/manifest.ts`) needs the new field before its validation accepts it. The game
calls `submitScore(total)` when play starts and on every change, and no longer needs `endGame()`
to save its score.

**Deviations:** none from the request. The adapter and the protocol are unchanged (`GHA_SCORE`
is already part of the protocol), so the studio's adapter copy stays as it is.

**Tests:**
- `packages/shared/src/manifest.test.ts` (+3): the default, a progress manifest and the refused
  combinations.
- `apps/web/lib/leaderboard/session.test.ts` (new, 9):
  - an end game is abandoned whatever it reported;
  - a progress run is finished with its last score, or abandoned without one;
  - invalid and late scores are ignored;
  - a run closes once (leave after leave, finish after leave, leave after `GHA_END`);
  - page exit sends a `keepalive` `finishSession` with the headers read ahead of time, or a
    keepalive abandon without a score, or nothing before registration.
- `apps/web/lib/catalog/catalog.test.ts` (+1): the progress fixture is listed in dev with
  `submit: 'progress'`.
- `firebase/tests/leaderboards.test.ts`, `judgeRun` (+3): the gain limit, a first score judged
  whole, and the score limit, minimum length, duration, outlier and calibration checks for
  progress games.
- `firebase/tests/leaderboards.test.ts`, emulator (+4): a running total grows over visits (a
  second visit passes that an end game would fail), a lower score changes nothing, a fast gain is
  rejected, a short visit is `too-short`, a run is finished once, and the keepalive `fetch`
  finish is accepted.
- In the browser (Playwright, `next dev` on the emulators with `AYVAGO_DEV_GAMES=1` and the
  fixture game, Progress Fixture):
  - +10 three times, then leaving the page: the `pagehide` keepalive finished the session with
    30.
  - +70, then a new `GHA_SESSION_START`: finished with 70 (`previousBest` 30). The toolbar showed
    "Score: 70 · Personal best!" and nothing appeared over the game.
  - Leaving by client navigation with no score reported: abandoned.
  - Screenshots in Minimal dark, Cartoon and Arcade on a desktop, and Minimal light and Arcade on
    a phone, all looked right.

**Open:**
- The studio: Clover Farm reports its Farm Value with `submitScore`, drops "end the day" and
  emits `submit: 'progress'`.
- `maxPerSecond` for Clover Farm is calibrated on real play: its calibration window, from
  2026-12-10, flags instead of rejecting.

## 5.73 Lighter, clearer pages for crawlers ✅ code

Search Console listed every page of ayvago.com as "Discovered – currently not indexed" a month
after the sitemap was submitted: Google knew the URLs but had not crawled them. A local production
build fetched with Googlebot's user agent found nothing that blocks indexing (robots.txt allows
all, no `noindex` on indexable pages, a canonical and hreflang links on every page, the guide's
text server-rendered), but three weak points. A crawler's first look at a new site is cheap only
if its pages are; these make them lighter and their signals agree.

**What changed:**
- **Shelves capped** (`components/catalog/shelf.tsx`): a shelf shows at most `SHELF_LIMIT` (16)
  tiles; its "See all" page lists the rest. The home page put every game on New on Ayvago and every
  game again on each of its category shelves: about 400 tiles, `/en` 2.07 MB of HTML with 1.23 MB
  of inline RSC payload. Now `/en` is 0.95 MB (0.61 MB payload), `/tr` 0.97 MB (was 2.09 MB). The
  search and favourites pages pass shorter lists already; the about page's shelf is short.
- **Continue playing** (`app/[locale]/page.tsx`, `lib/catalog/tiles.ts` `withoutSearch`): it still
  gets every game, since it picks the recent ones in the browser, but without each tile's search
  text, which only the list pages use.
- **No middleware hreflang header** (`i18n/routing.ts`, `alternateLinks: false`): next-intl's
  middleware added a `Link` header whose `x-default` named the locale-less URL (`/games/<slug>`),
  which only redirects, while the `<head>` and the sitemap name the English page. The HTML and the
  sitemap keep one consistent set.
- **Home title** (`app/[locale]/page.tsx` `generateMetadata`, `metadata.homeTitle`): "Ayvago – Free
  Online Games in Your Browser" / "Ayvago – Tarayıcıda Ücretsiz Online Oyunlar" instead of the bare
  "Ayvago".

**Deviations:** none from the spec; the home page's shelves were never meant to hold the whole
catalog (each has a "See all" page).

**Tests:** `app/seo.test.ts` (+4: the home page's absolute title, no middleware `Link` header, a
shelf capped at `SHELF_LIMIT` rendered with the messages, `withoutSearch`). A local production build
checked with Googlebot's user agent: `/` 307 to `/en`, `/en` and `/tr` 200 with the new titles and
no `Link` header, game and category pages unchanged; Playwright on desktop and an iPhone 13
profile: every home shelf shows at most 16 tiles with "See all", no page errors.

**Open:** what keeps Google from crawling is not visible in the code (crawl stats, the firewall,
links from other sites); the setup steps list what the owner checks.

## 5.74 Landing page with Play and Create ✅ code

The owner asked for a first screen with two choices, Play and Create, over game characters with the
games streaming behind them, approved a prototype of it and asked for it with the suggestions that
came along. Decisions: [ADR 0037](../adr/0037-landing-page-play-and-create.md).

**What shipped:**
- **Landing page** (`app/[locale]/page.tsx`, `components/home`): a full-width hero with the live
  game count, PLAY (to `/play`), CREATE (disabled, "Soon"), "Continue playing" with the last game,
  and six worlds (`lib/home/worlds.ts`): a character, its game's logo and its colours. They take
  turns every 6.5 s; face buttons, the arrow keys, a tap on a neighbour or a swipe pick one, and a
  pause button stops everything. Below: the category chips, Popular this week, New on Ayvago, the
  Create band and About Ayvago.
- **Catalogue on `/play`** (`app/[locale]/play/page.tsx`): the former home page with its own title,
  description and hreflang links, in the sitemap, the side menu and the footer ("Games"). "Browse
  games" and "Play now" links point there.
- **Play | Create switch** (`components/shell/mode-switch.tsx`): in the top bar from 900 px, at the
  top of the catalogue below that. The slogans next to the logo now need 1200 px.
- **Installed app**: `start_url` is `/play`.
- **Speed**: the server sends stills (20 KB each); the wall and the front character's loop come
  after the page has settled, and not with reduced motion or data saving on. `/tr` is 0.33 MB of
  HTML (the catalogue 0.97 MB).
- **First visit**: the consent notice covered PLAY on phones. While it is open the hero moves its
  title and buttons above it; on wide screens the notice stands at the right on this page.
- **"Tell me when it opens"** (`components/home/create-notice.tsx`): a switch on a registered
  player's own profile (`createNotice`); guests are sent to sign in. The admin panel's Players tab
  shows how many asked.
- **Art**: `tools/home-cast` draws the characters from the studio's CC0 models
  ([licences](../assets/LICENSES.md)). Unbounded (SIL OFL) is the hero's lettering in Minimal.

**Deviations from the prototype:** the character in the Create band does not move; the phone layout
also shows "Continue playing" (it takes the intro's place).

**Tests:** `lib/home/worlds.test.ts` (live games, art files present, white text at 4.5:1 or more,
the turntable's places, the wall's pick), `components/home/home.test.tsx` (the hero as the server
sends it, the switch, the notice button), `app/seo.test.ts` (+1, `/play` in the sitemap),
`manifest.test.ts`, and in the emulator the `createNotice` rules (own profile only, boolean only,
counted by admins only). Playwright on a production build: 1440, 1280, 820, 390 and 360 px in the
three themes, no sideways scroll, PLAY and CREATE in view on a first visit, picking, pausing,
reduced motion and the way to `/play`.

**Open:** the slice that opens Create must show the notice to those who asked.
