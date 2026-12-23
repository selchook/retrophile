# Ayvago — Analysis and Roadmap

> Platform: **Ayvago** · Domain: **ayvago.com** (purchased)
> Stack: Next.js on Vercel · Firebase (`europe-west1`) · Cloudflare Realtime TURN · next-intl (en, tr)
> Phase docs: [Phase 0](phase-0.md) ([setup](../setup/phase-0.md)) · [Phase 1](phase-1.md) ([setup](../setup/phase-1.md)) · [Phase 2](phase-2.md) ([setup](../setup/phase-2.md)) · [Phase 4](phase-4.md) ([setup](../setup/phase-4.md)) · [Phase 5](phase-5.md) ([setup](../setup/phase-5.md)) · [ADRs](../adr/)
> Feature specs: [Accounts](../specs/accounts.md) · [Leaderboards](../specs/leaderboards.md) · [Voting](../specs/voting.md) · [UI and themes](../specs/ui-and-themes.md)

---

## 0. Summary

Ayvago brings the owner's existing PWA-style HTML5 games (retro action, casual, puzzle) under one platform with accounts, leaderboards, voting, three UI themes (retro / cartoon / minimal), rewarded ads plus a `remove_ads` purchase, multiplayer, and — later — a curated program for third-party developers. The UI is localized (English and Turkish at launch).

| Layer | Choice | Why |
|---|---|---|
| Platform app | **Next.js 16 (App Router) + TypeScript** on Vercel | Games already live on Vercel; game pages are server-rendered for SEO |
| Internationalization | **next-intl**, locales `en` (default) and `tr`, locale-prefixed routes (`/en`, `/tr`) | Type-safe ICU messages, per-locale URLs with hreflang for SEO, works with Server Components |
| Authentication | **Firebase Authentication** | Anonymous (guest) sign-in → upgrade via `linkWithPopup` to Google/Apple/email without losing data |
| Primary database | **Cloud Firestore** | Profiles, catalog, scores, votes, purchases; client access governed by Security Rules |
| Realtime data | **Firebase Realtime Database** | Presence, lobbies, matchmaking, WebRTC signaling; `onDisconnect` cleanup |
| Server logic | **Cloud Functions for Firebase (2nd gen)** | Score validation, vote counters, payment webhooks, TURN credentials, scheduled jobs |
| Abuse protection | **Firebase App Check** (reCAPTCHA Enterprise) | Only the real platform client may call Functions/Firestore |
| Files | **Cloud Storage for Firebase** | Cover art, avatars, developer uploads |
| Config / experiments | **Remote Config** | Ad frequency, reward amounts, feature flags without deploys |
| Analytics / messaging | **Google Analytics for Firebase**, **FCM** (web push) | Retention and revenue funnels; "your record was beaten" notifications |
| **TURN** | **Cloudflare Realtime TURN** | Multiplayer WebRTC works behind NAT/firewalls; global anycast network |
| Game integration | **iframe + postMessage SDK v2** (secure, backward-compatible successor to the GHA SDK) | Engine-agnostic: Phaser, Three.js, React, Canvas, Unity WebGL |
| Monorepo | **pnpm + Turborepo** | Platform, SDK, themes, functions and rules in one repository |
| Ads | **Google H5 Games Ads** (primary), AppLixir (fallback) | Official rewarded + interstitial support for web games |
| Payments (web) | **Paddle or Lemon Squeezy** (merchant of record), optional **iyzico** for TRY | Stripe does not support businesses registered in Turkey; a MoR handles VAT/tax |
| Payments (stores) | Google Play Billing / Apple IAP via **RevenueCat** (official Firebase extension) | Digital goods in store builds must use store billing |

**Firebase plan:** Cloud Functions require the **Blaze (pay as you go)** plan. Free quotas still apply; set **budget alerts** on day one (e.g. $10 / $25 / $50).

**Region:** the Firestore location **cannot be changed later**. `europe-west1` (Belgium) for latency to Turkey and data-protection (KVKK/GDPR) reasons; Functions and RTDB in the same region.

---

## 1. Current State Analysis

### 1.1 Access to gamehub-arena

The `gamehub-arena` platform code is on the owner's local machine and not on GitHub, so it could not be reviewed directly. Its **game-side contract** was reconstructed from two sources:

1. `selchook/game-factory` → `src/GameFactory.jsx`, the "GameHub Build" agent (single-file class module spec)
2. `selchook/crystal-runner-3d-three-js-r168` → `public/js/gha-game-sdk.js` (iframe SDK v1.0) and `docs/GHA-SUBMIT.md`

> Because Ayvago moves to Firebase, gamehub-arena's database code will not be ported. If it is pushed to GitHub, its auth flow, leaderboard rules and UI components can still be reused.

### 1.2 What we learned from GameHub Arena

**Model A — single-file class module loaded with `eval()`:** `constructor/start/receiveMove/handleRematch/destroy/getState/loadState`, `ClassName.meta = { id, name, players, scoring: { metric, order, format, label, accumulate } }`, `GHA.registerGame()`.

**Model B — iframe + postMessage SDK v1.0:**
- Game → platform: `GHA_READY`, `GHA_BRIDGE_READY`, `GHA_SESSION_START`, `GHA_SCORE`, `GHA_END`, `GHA_SESSION_END`, `GHA_MOVE_OUT`, `GHA_OPEN_LEADERBOARD`
- Platform → game: `GHA_START {config}`, `GHA_MOVE_IN`, `GHA_PAUSE`, `GHA_RESUME`

| Topic | Decision |
|---|---|
| Model A (`eval`) | **Dropped** — running third-party code in the platform page is an account-takeover risk. |
| Model B (iframe SDK) | **Adopted**; message names stay backward-compatible. |
| v1 security gap | `postMessage(..., '*')` and no `origin` check on incoming messages → fixed in v2 (§5). |
| Score integrity | v1 had no server validation → v2 adds session tokens and plausibility checks in Cloud Functions. |
| `GHA_MOVE_OUT / GHA_MOVE_IN` | **Kept** — multiplayer moves flow through it to the platform's WebRTC layer (§10). |

### 1.3 Game inventory (imported games; parked by [ADR 0008](../adr/0008-park-imported-games.md), and their import will be planned in the studio, [ADR 0011](../adr/0011-studio-and-platform.md))

| Game | Engine | Category (tentative) | Status |
|---|---|---|---|
| crystal-runner-3d | Three.js | Retro Action | GHA SDK v1 integrated ✅ |
| orb-surge | Phaser 3 | Retro Action | CrazyGames SDK (**to be removed**), **iframe blocked** |
| space-defender | TS / Canvas | Retro Action | CrazyGames SDK (**to be removed**), **iframe blocked** |
| pixel-cascade | Phaser 3 | Puzzle | CrazyGames SDK (**to be removed**), **iframe blocked** |
| chromashift | Phaser 3 | Casual / Puzzle | localStorage only, **iframe blocked** |
| gyroball-infinite | Three.js | Casual | localStorage only, **iframe blocked** |
| guess-number (Number Detective) | React | Puzzle / Multiplayer | **Ably** (2-player Bulls & Cows) |
| backgammon (Tavla) | React | Board / Multiplayer | **Ably** |
| battleships (Naval Strike) | React | Multiplayer | **Ably** (README says PeerJS, code uses Ably) |
| tito-multiplayer | Next.js | Multiplayer | **Ably** (wrapper with a PeerJS-style interface) |
| PyraStackInstant | Unity | — | Empty Unity template (SampleScene only); no game yet |

"iframe blocked": `vercel.json` sets `X-Frame-Options: SAMEORIGIN`, so a platform on another domain cannot embed the game. Fixed during import.

**CrazyGames is not supported.** The CrazyGames SDK is removed from every game during import.

### 1.4 Security findings ⚠️

1. **Anthropic API key:** `.env` is committed in `game-factory` and `game-factory-new`; in `game-factory` the variable is `VITE_ANTHROPIC_API_KEY`, which Vite bundles into browser JavaScript. → **Revoke/rotate** the key and remove `.env` from the repositories.
2. **Exposed Ably keys:** `battleships` (a **public** repository) contains an Ably API key in **plain text** in `src/App.jsx` — **revoke it in the Ably dashboard now**. `backgammon` (`VITE_ABLY_API_KEY`), `guess-number` (`VITE_ABLY_KEY`) and `tito-multiplayer` (`NEXT_PUBLIC_ABLY_KEY`) also ship the key to the browser, so anyone can use the account's Ably quota. Ably is removed entirely when these games move to Firebase + Cloudflare; until then restrict key capabilities or switch to token auth.

---

## 2. Target Architecture

```
                  ┌───────────────────── ayvago.com (Next.js, Vercel) ─────────────────────────┐
 User ──────────► │ /en · /tr — catalog · game page · profile · leaderboard · store · /admin    │
 (PWA)            │                                                                              │
                  │ GamePlayer ── sandboxed iframe ──► game.vercel.app  (SDK v2)                │
                  │     ▲ postMessage (origin + source checked)                                  │
                  │ Netcode (WebRTC DataChannel) ◄──► opponent's browser                         │
                  │     │ signaling: RTDB        │ relay when needed: Cloudflare TURN            │
                  │ Ad manager (H5 Games Ads) · entitlements · theme provider · App Check        │
                  └───────┬───────────────────────────────┬──────────────────────────────────────┘
                          │ Firebase Web SDK               │ firebase-admin (SSR, ISR 60 s)
             ┌────────────▼────────────────────────────────▼───────────┐
             │ Firebase (europe-west1)                                   │      ┌───────────────────────┐
             │  Auth · Firestore · Realtime DB · Storage · Remote Config │      │ Cloudflare Realtime   │
             │  Cloud Functions ─────────── getIceServers ──────────────────────►│ TURN (short-lived     │
             │       ▲ webhooks                                           │      │ ICE credentials)      │
             └───────┼────────────────────────────────────────────────────┘      └───────────────────────┘
                     │
        Paddle / Lemon Squeezy / RevenueCat
```

### 2.1 Monorepo layout (`selchook/retrophile`)

```
ayvago/
├─ apps/
│  ├─ web/                 # Next.js platform (player UI + /admin + /developers), next-intl
│  │  └─ messages/         # UI translations: en.json (source of truth), tr.json
│  └─ sdk-playground/      # Fake host page where developers test their game against the SDK
├─ packages/
│  ├─ game-sdk/            # SDK v2 (npm + a single CDN file)
│  ├─ platform-adapter/    # Single facade games use: SDK v2 inside Ayvago, standalone elsewhere
│  ├─ netcode/             # WebRTC DataChannel + RTDB signaling + TURN ICE handling
│  ├─ themes/              # retro / cartoon / minimal design tokens
│  ├─ ui/                  # Shared React components
│  ├─ shared/              # Locales, categories, Firestore types, zod schemas (ayvago.json manifest)
│  └─ cli/                 # `ayvago game:import` and other admin commands
├─ firebase/
│  ├─ functions/           # Cloud Functions (TypeScript)
│  ├─ firestore.rules · firestore.indexes.json
│  ├─ database.rules.json  # Realtime Database rules
│  ├─ storage.rules
│  └─ tests/               # Emulator Suite + @firebase/rules-unit-testing
├─ docs/                   # Plans, ADRs, setup checklists (English)
└─ .github/workflows/      # CI: format, typecheck, test, build; later rules tests and deploys
```

Repository rules: **everything in the repository is English** — code, comments, identifiers, commit messages and docs. User-facing text never appears in code; it lives in the message catalogs.

Environments: two Firebase projects, `ayvago-dev` and `ayvago-prod`. Local development runs against the **Firebase Emulator Suite** (Auth, Firestore, RTDB, Functions, Storage); CI runs rules and Functions tests against the emulators.

### 2.2 Firestore data model

Firestore has no joins and bills per document read, so frequently read data is **denormalized**.

| Path | Content | Written by |
|---|---|---|
| `users/{uid}` | Public profile: `username`, `avatarId`, `characterId`, `theme`, `locale`, `xp`, `level`, `country`, `isGuest`, `createdAt` | Owner (restricted fields) |
| `users/{uid}/private/account` | `birthYear`, notification preferences, consent record (cookie consent is per browser in `consentRecords` since slice 3.6, not per account) | Owner |
| `users/{uid}/stats/{gameId}` | `bestScore`, `plays`, `playSeconds`, `lastPlayedAt`; since slice 5.22 `starts`, `abandonedSeconds`, `onlinePlays`, `lastOnlineMatch` ([ADR 0022](../adr/0022-started-abandoned-and-online-play.md)) | **Functions only** |
| `users/{uid}/progress/summary` | XP, level, achievements and the counters behind them (`runs`, `games`, `categories`, `bests`, `playSeconds`, `top10`, `champion`, daily XP caps); `xp` and `level` are copied onto `users/{uid}` ([ADR 0016](../adr/0016-achievements-and-xp.md)) | **Functions only** |
| `users/{uid}/favorites/{gameId}` | Favorite | Owner |
| `users/{uid}/recentPlayers/{otherUid}` ✅ | People the player shared a table or a two-player room with: `uid`, `name`, `character`, `gameId`, `slug`, `lastPlayedAt`, `count`; newest 30 ([ADR 0021](../adr/0021-site-presence-recent-players.md)) | **Functions only** (owner reads) |
| `usernames/{lowercase}` | Username uniqueness (reserved in a transaction) | Functions |
| `games/{gameId}` | Catalog: `slug`, `title{en,tr}`, `description{en,tr}`, `category`, `tags`, `originUrl`, `status`, `scoring{}`, `likes`, `dislikes`, `plays`, `rating`, `editorPick`, `thumbUrl` | Admin / Functions |
| `games/{gameId}/versions/{v}` | Version history, `sdkVersion`, `reviewStatus` | Admin / Functions |
| `games/{gameId}/votes/{uid}` | `value: 1 \| -1` | Owner — rule: `stats/{gameId}.playSeconds >= 60` |
| `sessions/{sessionId}` | Play session: `uid`, `gameId`, `startedAt`, `endedAt`, `score`, `continues`, `flagged` | **Functions only** |
| `leaderboards/{gameId}/boards/{boardKey}` | `boardKey` = `season` or `all`; cached top 100 (`top: [...]`) — one read per page view | Functions |
| `leaderboards/{gameId}/boards/{boardKey}/entries/{uid}` | User's best score in the current period | Functions |
| `leaderboards/{gameId}/seasons/{seasonKey}` | Archived final top 100 of each weekly season | Functions |
| `entitlements/{uid}` | `removeAds`, `premiumUntil`, `source`; read by the owner since slice 3.1 | **Functions only** |
| `purchases/{id}` | Payment records | Functions |
| `users/{uid}/adRewards/{id}` ✅ | Rewarded-ad tickets and grants (`status`, `gameId`, `placement`, `day`, `amount`); kept with the player so account deletion removes them (slice 3.1) | **Functions only** (owner reads) |
| `config/ads` ✅ | The ads switch, formats, caps, test mode; public read; `history/{id}` audit entries ([ADR 0023](../adr/0023-ads-behind-an-admin-switch.md)) | Admins (rules check every field) |
| `consentRecords/{id}` ✅ | Cookie and KVKK consent records, append-only and pseudonymous: `consentId` (random, from the browser), `choices { necessary, ads }`, `noticeVersion`, `textVersion`, `locale`, `source`, `tcf`, `at`, `expireAt` (TTL, 3 years); no uid, IP or user agent (slice 3.6, [ADR 0035](../adr/0035-consent-banner-and-records.md)) | **Functions only** (`recordConsent`); closed to every client |
| `consentRate/{consentId}` ✅ | `recordConsent`'s rate window (10 records per id per hour; TTL 1 day) | **Functions only** |
| `wallets/{uid}` + `/tx/{id}` | Platform currency (Phase 5) | Functions |
| `developers/{uid}`, `submissions/{id}`, `reviews/{id}` | Developer program (Phase 6) | Owner + Functions |
| `reports/{id}` | User reports | Anyone creates, admins read |

Season key: `s-2026-W42` (weekly seasons, Monday 09:00 UTC). Old season entries are deleted 8 weeks after the archive is written. Details: [leaderboards spec](../specs/leaderboards.md).

**User rank:** a `where('score', '>', myScore).count()` aggregation on `entries` (billed one read per 1,000 index entries) → "#1,284".

**Vote counters:** a function triggered by `votes` writes updates `likes/dislikes`; a nightly job computes `wilson`, `qualityScore` and `trendScore` ([voting spec](../specs/voting.md)). Switch to distributed counters if traffic demands.

**Roles:** Firebase Auth **custom claims** (`admin`, `editor`, `developer`), checked in rules via `request.auth.token.admin == true`.

**Localized content:** platform-authored catalog text is stored as locale maps (`{ en, tr }`); English is required and is the fallback. Game manifests follow the same shape.

### 2.3 Realtime Database layout

```
rooms/{code}                           { gameId, slug, hostUid, hostName, hostCharacter, guestUid, guestName, guestCharacter, createdAt, status, online/{uid} }  ✅ ← room code + invite link
signals/{code}/{toUid}/{id}            { from, kind: hello|offer|answer|ice, data }  ✅ ← WebRTC handshake inbox
relay/{code}/{pushId}                  { from, data }                                ✅ ← fallback when WebRTC is not open
tables/{code}                          { gameId, slug, hostUid, size, status, visibility, settings, startAt?, createdAt, seats/{i}, online/{uid} }  ✅ ← game tables for up to four (ADR 0015); settings, auto start, hand-over (ADR 0020)
tableMoves/{code}/{pushId}             { from, seat, data }                          ✅ ← moves at a table
lobby/{gameId}/tables/{code}           { slug, size, status, createdAt, hostName, seats, online, settings, autoStart? }  ✅ ← public table list, no uids; syncLobbyTable trigger only (ADR 0019)
quickPlay/{gameId}                     { code, at }                                  ✅ ← the table quick play opened last; moved by transaction (ADR 0020)
presence/lobbies/{gameId}/{uid}        { name, character?, level?, state, since, dnd? }  ✅ ← who is in a game's lobby; onDisconnect → removed
invites/{toUid}/{fromUid}              { fromName, gameId, slug, tableCode, createdAt, answer? }  ✅ ← one pending invite per pair
inviteQuota/{uid}                      { start, count }                              ✅ ← five invites per minute (rules)
presence/site/{uid}                    { name, character?, level?, state: online|lobby|table|playing, gameId?, since, dnd? }  ✅ ← site-wide presence; own entry, onDisconnect → removed; readable one uid at a time, never listable (ADR 0021)
matchQueue/{gameId}/{uid}              { rating, joinedAt }                       ← quick match (later)
```

RTDB rules: only the two players of a room can use its signals and relay; anyone signed in can read a room by its code (to join it). Rooms are deleted after two hours by `cleanupRooms`. The table lobby's paths (slice 5.18) are described in [ADR 0019](../adr/0019-table-lobby-presence-invites.md), quick play, table settings and host hand-over (slice 5.19) in [ADR 0020](../adr/0020-quick-play-settings-host-handover.md), the "Leave table" marker `tables/{code}/hostLeft` (slice 5.20) there too, two-seat tables for Tavla (slice 5.29, no rule change) in [ADR 0026](../adr/0026-two-seat-tables.md), and site-wide presence and invites to anyone online (slice 5.21) in [ADR 0021](../adr/0021-site-presence-recent-players.md), and the server-dealt Okey node `tableReferee/{code}` (slice 5.64: written only by `tableAct`; the state is never readable, the public view only by seated players, each rack only by its seat's player) in [ADR 0033](../adr/0033-server-dealt-okey.md). Details: [multiplayer spec](../specs/multiplayer.md).

### 2.4 Cloud Functions

| Function | Type | Purpose |
|---|---|---|
| `startSession` ✅ | Callable (App Check; enforcement switched in the admin panel) | Creates the session document and a random token (hash stored); since slice 5.22 counts the player's `starts` in `users/{uid}/stats/{gameId}` in the same batch ([ADR 0022](../adr/0022-started-abandoned-and-online-play.md)) |
| `finishSession` ✅ | Callable | Validates the score; updates `entries` and `top`, or flags it for review; awards XP, levels and achievements in the same transaction (`users/{uid}/progress/summary`, slice 5.2, [ADR 0016](../adr/0016-achievements-and-xp.md)); since slice 5.40 board rows carry the player's level and character, and a level-up refreshes the player's rows on every game; each board in the result carries the `previous` best, so the toolbar's personal best follows the server (slice 5.13, [ADR 0017](../adr/0017-server-best-and-fresh-start.md)); `practice: true` (an Easy run, protocol 2.6) is validated the same way but writes no board and earns reduced XP (5 per run, no bonuses), returning `{ status: 'practice', progress }` (slice 5.15, [ADR 0018](../adr/0018-difficulty-easy-is-practice.md)); `board` (protocol 2.9) scores the run on one of the game's mode boards, checked against the catalog, unknown ids on the default board (slice 5.62, [ADR 0032](../adr/0032-mode-boards.md)); a progress game (`scoring.submit: 'progress'`) is limited on the gain over the player's all-time best, not on its running total, and a run left without `GHA_END` is finished with its last `GHA_SCORE` (slice 5.72, [ADR 0036](../adr/0036-progress-scores.md)) |
| `abandonSession` ✅ | Callable (App Check like `startSession`) | A run left without `GHA_END` (new run, another page, tab closed with a `keepalive` request): closes the session as `abandoned` and adds `min(visible time, server time, 3 h)` to `abandonedSeconds`, never a play; one transaction, so a run is finished or abandoned once (slice 5.22, [ADR 0022](../adr/0022-started-abandoned-and-online-play.md)); a progress game's run with a reported score is finished instead (slice 5.72) |
| `syncLeaderboardProfile` ✅ | Callable | Copies name/avatar into the player's board rows; since slice 5.40 also the level and character (called after an avatar or character change) |
| `castVote` ✅ | Callable | Votes with eligibility, rate limit and feedback; updates the counters (replaces the planned `onVoteWritten` trigger) |
| `recomputeRankings` ✅ | Scheduled (hourly) | Wilson rating, engagement, `qualityScore`, `trendScore` and the trending-today `todayScore` (finished runs in about the last 24 hours, lightly weighted by votes; slice 5.17), the Most played counts `plays7d` and `playsTotal` (all time: the 10-day window plus `games/{gameId}.playsArchive`, the finished runs of older days added once each; slice 5.27), `rankings/catalog` |
| `computeAchievementStats` ✅ | Scheduled (daily 04:30 Europe/Istanbul) | Badge rarity and backfill: scans `users/{uid}/progress/summary`, grants achievements a summary already meets (+30 XP each, in a transaction per player), counts the holders of every achievement over players with a run and writes the public `stats/achievements` (slice 5.41, [ADR 0030](../adr/0030-badge-rarity-and-backfill.md)) |
| `deleteMyData` ✅ | Callable | Account deletion, server part: username, board rows, votes, the player's entries in other players' recent players (slice 5.21), then `users/{uid}` recursively (profile, library, progress, stats, recent players, every subcollection) |
| `reserveUsername` ✅ | Callable | Unique usernames, profanity filter |
| `getIceServers` → `GET /api/ice-servers` ✅ | Next.js route (ID token + rate limit) | Short-lived TURN credentials from Cloudflare (§10); a web route instead of a function ([ADR 0010](../adr/0010-online-matches.md)) |
| `matchmake` | RTDB trigger | Pairs queued players and opens a lobby |
| `grantAdReward` ✅ | Callable (App Check like `startSession`) | Rewarded ads in two steps: `begin` opens a ticket before the ad (switch on, under the daily cap), `claim` grants it once after the ad, in one transaction (ticket 5 s – 10 min old, daily cap per player); records in `users/{uid}/adRewards`, counters in `users/{uid}/adQuota/{day}` (slice 3.1, [ADR 0023](../adr/0023-ads-behind-an-admin-switch.md)) |
| `recordConsent` ✅ | Callable (no sign-in needed; App Check like `startSession`; 10 records per consent id per hour) | One append-only consent record per saved cookie choice in `consentRecords`, validated against the shared contract, server time and a 3-year `expireAt` for the TTL policy; never stores the uid (slice 3.6, [ADR 0035](../adr/0035-consent-banner-and-records.md)) |
| `getConsentStats` ✅ | Callable (admin claim) | Admin panel Ads tab: consent records per ad choice over the last 30 days, `count()` aggregations only (slice 3.6) |
| `paddleWebhook` / `lemonWebhook` | HTTPS | Signature check → `purchases` + `entitlements` |
| `revenuecatWebhook` | HTTPS (or the official extension) | Store purchases → `entitlements` |
| `closeLeaderboardSeason` ✅ | Scheduled (Monday 09:00 UTC) | Archives the weekly top 100, starts the new season (rewards in Phase 5); since slice 5.62 for every mode board too |
| `mergeGuestAccount` ✅ · `cleanupGuests` ✅ · `cleanupSessions` ✅ | Callable · Scheduled · Scheduled | Guest merge (library, scores and, since slice 5.2, progress; since slice 5.21 recent players; since slice 5.40 refreshes the account's board rows with its merged level; provider-agnostic, called after a Google or, since slice 5.33, Facebook sign-in); guest cleanup (30 days); score session cleanup (14 days; since slice 5.22 also marks `open` sessions older than 6 hours `expired`, counting nothing) |
| `cleanupRooms` ✅ | Scheduled (hourly) | Removes rooms and tables older than two hours with their signaling, relay and move data; since slice 5.18 also stale lobby entries, invites and invite quotas, since slice 5.19 old quick-play pointers, since slice 5.64 Okey referee matches (`tableReferee`) and old act counters |
| `tableAct` ✅ | Callable (App Check like `startSession`, 60 acts per player per minute) | The Okey referee (slice 5.64, [ADR 0033](../adr/0033-server-dealt-okey.md)): `start` (the host deals the match of a playing Okey table, once), `move` (`draw`, `take`, `discard`, `finish` from the caller's own seat), `timeout` (a turn past its clock and the 5 s grace; since slice 5.66 `at` names the claimed turn, and a claim for a turn already played is answered as done) and `next` (the next hand, idempotent by hand number); syncs away seats from the table's presence and plays bots and away seats; state, public view and every rack change in one transaction on `tableReferee/{code}`; refusals carry the engine's reason. Since slice 5.65 `start` also deals the next match once the stored one is over (`done`) or belongs to an earlier table with the same code (the node stores the table's `createdAt`); a second start for the same session deals nothing. Called by the table page for games speaking protocol 2.10 (`GHA_REFEREE_ACT`), behind `NEXT_PUBLIC_OKEY_REFEREE` |
| `syncLobbyTable` ✅ | RTDB trigger (`tables/{code}` written) | Keeps the public table list `lobby/{gameId}/tables/{code}` (no uids) in step with every public table (slice 5.18, [ADR 0019](../adr/0019-table-lobby-presence-invites.md)); since slice 5.19 with the table's settings and auto start; since slice 5.21 records the players' recent players when a table starts ([ADR 0021](../adr/0021-site-presence-recent-players.md)); since slice 5.22 counts an online match for every human seat (`onlinePlays`, the day's `onlineStarted`; never ranked, [ADR 0022](../adr/0022-started-abandoned-and-online-play.md)) |
| `recordRoomPlayers` ✅ | RTDB trigger (`rooms/{code}/guestUid` created) | Records both players of a two-player room in each other's `users/{uid}/recentPlayers` once the guest seat is taken; keeps the newest 30 (slice 5.21, [ADR 0021](../adr/0021-site-presence-recent-players.md)); since slice 5.22 counts the match for both players (`onlinePlays`, never ranked) |
| `reviewScoreFlag` ✅ · `setPlayerBan` ✅ | Callable (admin claim) | Admin panel: decide flagged scores; ban or unban players |
| `getAppCheckStatus` ✅ · `setAppCheckMode` ✅ | Callable (admin claim) | App Check rollout: verified share of recent sessions; monitor / enforce switch |
| `getPlayReport` ✅ | Callable (admin claim) | Admin panel "Players and plays" report, computed on demand: players by kind (Google, registered, guest, unknown; since slice 5.33 also Facebook), plays and play time per player and game since the fresh start, all-time runs per game (slice 5.16); since slice 5.22 also starts, online matches and the time of left runs; since slice 5.28 one window, everything from 2026-11-07 (UTC), with new profiles instead of all profiles and no all-time columns |
| `onUserDeleted` | Auth trigger | KVKK/GDPR: delete or anonymize user data (covered for now by `deleteMyData` and `cleanupGuests`) |
| `submissionChecks` | Firestore trigger / Cloud Run job | Automated checks for developer submissions (Phase 6) |

Secrets (Cloudflare API token, Paddle secret) live in **Secret Manager** (`defineSecret`) — never in the client.

### 2.5 Next.js ↔ Firebase

- Client: modular Firebase Web SDK (tree-shaken). Auth state in a React context.
- Server: catalog and game pages render with `firebase-admin` and **ISR** (60 s) → low Firestore cost, full SEO.
- Vercel holds `FIREBASE_SERVICE_ACCOUNT` (server only).
- Firebase App Hosting can also run Next.js, but the existing workflow is on Vercel, so the app stays there.

---

## 3. Internationalization (i18n)

**Library:** `next-intl` (App Router, Server Components, ICU message format, type-safe keys).

| Topic | Decision |
|---|---|
| Locales at launch | `en` (default, source of truth) and `tr` |
| URLs | Always prefixed: `/en/...`, `/tr/...`. `/` redirects using the `NEXT_LOCALE` cookie, then `Accept-Language` |
| SEO | `hreflang` alternates and canonical URL per locale; per-locale sitemap entries |
| Message catalogs | `apps/web/messages/{locale}.json`; keys type-checked against `en.json`; a test fails CI if any locale is missing a key or has an empty string |
| Formatting | Numbers, dates, durations and prices via next-intl formatters (`useFormatter`) — e.g. scores `12,450` vs `12.450`, relative times on leaderboards |
| Pluralization | ICU plural rules (`{count, plural, one {# win} other {# wins}}`) |
| User preference | Language switcher; the choice is stored in the `NEXT_LOCALE` cookie and in `users/{uid}.locale` for signed-in users (also used for push notifications and emails) |
| Game content | `ayvago.json` titles/descriptions/score labels are `{ en, tr? }` maps; English required, missing locales fall back to English |
| Games | The SDK passes `locale` in `GHA_START.config` and sends `GHA_LOCALE_CHANGE`; localizing in-game text is optional for games |
| Server-generated text | Functions (emails, push notifications) use the same catalogs via a shared message package when needed |
| Adding a language | Add the code to `SUPPORTED_LOCALES`, add `messages/<code>.json`, translate; CI enforces completeness. RTL languages need a layout review |
| Translation workflow | English is written first; Turkish is translated in the same PR. A translation management tool (e.g. Crowdin/Tolgee) is considered once there are 3+ locales |

The foundation (routing, proxy, message catalogs, language switcher, completeness test) is already in place in `apps/web`.

---

## 4. UI Themes (retro · cartoon · minimal)

> Since slice 5.11 the themes are **minimal** (the default, in the system's colours), **cartoon** and **arcade**; retro was retired ([ADR 0014](../adr/0014-three-themes-minimal-default.md)). This section is the original plan.

`<html data-theme="retro">`; the choice is stored in `users/{uid}.theme` and `localStorage`. The GHA CSS variable names (`--bg`, `--bg-card`, `--accent`, `--text`, `--text-dim`, `--border`, `--radius`, `--success`) are **kept unchanged**.

| Token | Retro | Cartoon | Minimal |
|---|---|---|---|
| Font | Press Start 2P / VT323 | Fredoka / Baloo 2 | Inter |
| `--radius` | 0 | 20px | 8px |
| Borders | 2px, pixel shadow `4px 4px 0` | 3px dark outline | 1px hairline |
| Palette | CRT green/magenta/cyan, dark | Saturated yellow/blue/pink, light | Neutral + one accent, light & dark |
| Effects | Scanlines (can be turned off), 8-bit UI sounds | Spring animations, confetti | Quiet transitions |
| Game card | Arcade cabinet frame | Sticker card | Flat image |

- The theme is passed to games: `GHA_START.config.theme` + `GHA_THEME_CHANGE`; following it is optional for games.
- Pixel and display fonts must include Turkish glyphs (ç, ğ, ı, İ, ö, ş, ü); fonts without them are rejected or paired with a fallback.
- Default and seasonal themes can be managed through **Remote Config**.
- Token layers, components and page layouts: [UI and themes spec](../specs/ui-and-themes.md).
- Every theme meets WCAG AA contrast and respects `prefers-reduced-motion`.

---

## 5. Game SDK v2 (iframe protocol)

### 5.1 Security
- Platform: for every message, `event.source === iframe.contentWindow` **and** `event.origin === game.originUrl`.
- SDK: posts to the allow-listed platform origin, never `'*'`.
- iframe: `sandbox="allow-scripts allow-same-origin allow-pointer-lock"`, `allow="autoplay; fullscreen; gamepad"`, no top navigation.
- Games **never** talk to Firebase directly; users, scores, ads and multiplayer all go through the platform, so games never see Firebase config, tokens or TURN credentials.

### 5.2 API

```ts
// v1-compatible
GHA.ready() · GHA.onStart(cb) · GHA.startGame() · GHA.endGame({ score, won, message, difficulty })
// difficulty: protocol 2.6, 'easy' | 'normal' (absent = normal); easy runs are practice, never ranked (ADR 0018)
GHA.submitScore(n) · GHA.onPause(cb) · GHA.onResume(cb) · GHA.openLeaderboard()
GHA.sendMove(data) · GHA.onMove(cb)
// new in v2
GHA.loadingProgress(0..1)
GHA.requestAd('rewarded' | 'interstitial', { placement }) : Promise<{ shown, rewarded }>
GHA.hasEntitlement('remove_ads') : Promise<boolean>
GHA.getPlayer() : Promise<{ displayName, avatarUrl, isGuest } | null>
GHA.cloud.save(key, json) · GHA.cloud.load(key)          // stored in Firestore by the platform
GHA.unlockAchievement(id)
GHA.onThemeChange(cb) · GHA.onLocaleChange(cb) · GHA.onMute(cb)
GHA.reportMute(muted)                                     // protocol 2.5: the game's own sound switch (GHA_MUTE_STATE)
GHA.multiplayer.onPeerJoin(cb) · onPeerLeave(cb) · getRoom()
GHA.track(event, props)                                   // forwarded to Google Analytics
// GHA_START config: { mode, isHost, playerIndex, playerCount, peerName?, character?, peerCharacter?, seats?, best?, theme, locale, adsEnabled, protocol: 2 }
// character / peerCharacter: protocol 2.2, ids from packages/shared/src/characters.ts (ADR 0013)
// seats: protocol 2.3, table games only (ADR 0015)
// best: protocol 2.4, the player's server best for the game (number), null = no score yet,
//       absent = unknown, the game keeps its own value (ADR 0017)
// bests: protocol 2.9, games with mode boards only: { [boardId]: best | null } (ADR 0032)
// GHA_END board: protocol 2.9, the mode board of the run (a manifest `boards[].id`); absent or
//       unknown = the game's default (first) board (ADR 0032)
// table.referee: protocol 2.10, 'okey' when the server referees the table's match (ADR 0033):
//       GHA_REFEREE_ACT { id, act: start|move|timeout|next, move?, hand? } game → platform,
//       GHA_REFEREE_RESULT { id, ok, reason?, rev? } and
//       GHA_REFEREE_STATE { view, viewRev, rack, rackRev, seat } platform → game
GHA.multiplayer.refereeAct(act, { move, hand }) · onRefereeState(cb) · referee · refereeState
```

### 5.3 Score validation flow

```
1. GHA_READY            → platform: startSession() callable → { sessionId, token }
2. GHA_END {score, difficulty?} → platform checks origin/source
3. finishSession({ sessionId, token, score, durationMs, practice? })   practice = difficulty 'easy'
   (or abandonSession({ sessionId, token, durationMs }) when the run is left: time only, ADR 0022)
   (a progress game, scoring.submit 'progress': a run left with a GHA_SCORE is finished with the
   last one instead, and the speed check reads the gain over the player's best, ADR 0036)
4. Function checks: session belongs to this uid and is open · duration ≥ minDurationMs ·
   score ≤ maxPerSecond × duration · score ≤ maxScore · per-uid rate limit · App Check token
5. Pass: stats + entries (all/week/day) + top[] if needed, in one transaction
   Suspicious: flagged=true, hidden from leaderboards, reviewed in /admin
   Practice (Easy, ADR 0018): same checks; stats + reduced XP only, no entries or top[],
   result { status: 'practice', progress }; a flagged practice run earns nothing and is not queued
```

Client-side games can never be fully cheat-proof; this layer stops casual cheating such as fake scores sent from the console. Seed + input replay verification for the top 10 can be added later.

---

## 6. User System

- **Guest first:** `signInAnonymously()` on the first game launch (not on page load, so crawlers and bounced visits create no accounts); the player can play immediately and scores are saved.
- **Account upgrade:** `linkWithPopup` with Google or Facebook (shipped; Facebook behind `NEXT_PUBLIC_FACEBOOK_SIGN_IN`, slice 5.33), later Apple (`OAuthProvider('apple.com')`), X or an email link → **the same uid** is kept; scores, favorites and purchases survive. If the account already exists, a merge function runs. An email that already has an account at the other provider is joined by continuing with that provider and linking ([ADR 0028](../adr/0028-social-sign-in-providers.md)); the profile lists the connected sign-in methods.
- **Profile:** username (auto-generated for guests, `reserveUsername` with a 30-day change cooldown, profanity filter for every supported language), preset avatar set, theme, language, stats, badges, history.
- **Purchases require a registered account** so they can be restored on any device.
- **Age gate:** birth year; under 13 → non-personalized ads only, purchases restricted.
- **Account deletion / data export:** `onUserDeleted` + "Download my data" (KVKK, GDPR, Google Play requirement).
- Unused anonymous accounts are cleaned up automatically by Firebase (e.g. after 30 days).
- Legal texts (privacy policy, terms, KVKK notice, cookie consent) exist in every supported locale.
- Full details: [accounts spec](../specs/accounts.md).

## 7. Leaderboards

- Per game: **weekly season** (Monday 09:00 UTC reset, final standings archived, cosmetic season rewards) and **all-time**; global and country scopes, friends later; ordering from `scoring.order` (time trials: lower is better). A daily board can be enabled per game later.
- Guests appear on boards with a guest badge and are prompted to register to claim their record.
- The top 100 is read from a single document (`top[]`); the user's rank via `count()`.
- After a game: "personal best!", "you're #37 this week", FCM "your record was beaten" (opt-in).
- Scores achieved with a rewarded "continue" are marked; at most one continue per session.
- Full details: [leaderboards spec](../specs/leaderboards.md).

## 8. Voting and Discovery

- **Like / dislike** plus a separate favorite; rule: only users who played the game for ≥ 60 s (`stats.playSeconds`). A 👎 opens an optional reasons sheet (bugs, controls, too hard, …) for internal feedback.
- Like percentage shown from 20 votes; ranking combines the **Wilson score** of votes with engagement (session length, day-1 return, recent plays, completion); new games get a 14-day boost. Details: [voting spec](../specs/voting.md).
- Shelves: Editor's Picks, Popular, New, Retro Action / Casual / Puzzle, Continue Playing, Favorites.
- No public comments in the first phases.

---

## 9. Monetization

### 9.1 Ads

| Format | Where | Rule |
|---|---|---|
| **Rewarded** (primary) | In-game "continue", "2× reward", "hint"; on the platform: daily coins, cosmetic unlocks | Always user-initiated; rewards granted server-side by `grantAdReward`, capped daily |
| Interstitial | Between games, game over → "play again" | ≥ 3 min apart; **none** with `remove_ads` |
| Banner | Desktop side column | Not on mobile; none with `remove_ads` |

- Ads are always shown by the **top-level platform page**; games only request them via `GHA.requestAd()`.
- Frequency caps and reward amounts are tuned in the admin panel (Firestore `config/ads`, [ADR 0023](../adr/0023-ads-behind-an-admin-switch.md)); Remote Config + A/B Testing can take over later.
- Provider: Google H5 Games Ads (needs an AdSense account and an H5 Games application; approval can take weeks → apply in Phase 0). Fallback: AppLixir.
- **CMP required:** a Google-certified TCF v2.2 CMP for EEA/UK traffic, wired to Google Analytics **Consent Mode v2**; consent UI localized. KVKK notice for Turkey.

### 9.2 In-app purchases

| SKU | Type | Suggested price | Effect |
|---|---|---|---|
| `remove_ads` | One-time | $2.99–4.99 | Removes interstitials + banners; rewarded stays optional or rewards are granted directly |
| `premium_pass` (later) | Monthly | $1.99–2.99 | remove_ads + extra theme variants + badge |
| Coin packs (later) | Consumable | — | Cosmetics only; nothing that affects scores |

Flow: checkout → webhook function → `purchases` + `entitlements/{uid}` → the client sees it immediately via `onSnapshot`. In store builds, RevenueCat's Firebase extension writes to the same document. Prices are shown in the visitor's currency where the provider supports it.

---

## 10. Multiplayer — Cloudflare TURN + Firebase signaling

### 10.1 Why TURN?
WebRTC connects two browsers directly (P2P), but behind symmetric NAT, mobile carrier CGNAT or corporate firewalls a direct connection fails. A TURN server relays the traffic in that case. Cloudflare's TURN service is anycast, so players connect to the nearest Cloudflare location.

### 10.2 Flow

```
Player A (platform)                     Firebase                           Player B (platform)
  │ getIceServers() ───────────────► Function ──► Cloudflare API             │
  │ ◄── iceServers (TTL ≈ match length)                                       │
  │ createOffer → signaling/{room}/A_B ──► RTDB ──► onValue ────────────────►│ (B also calls getIceServers)
  │ ◄──────────────────────────────── RTDB ◄── answer + ICE candidates ──────│
  │ ═══════ RTCDataChannel (always relayed via turn.cloudflare.com, ADR 0012) ═══════════ │
  │ iframe ⇄ platform: GHA_MOVE_OUT / GHA_MOVE_IN (postMessage)                            │
```

- The **platform (top-level page)** owns the connection; the game iframe only sees `sendMove/onMove`, so TURN credentials never reach games and all games share one netcode.
- DataChannels: turn-based games use `ordered: true` (reliable); real-time action games add an `ordered: false, maxRetransmits: 0` channel.
- **Fallback:** if WebRTC cannot connect at all, moves go through `relay/{roomId}/moves` in RTDB (fast enough for turn-based games).

### 10.3 Cloudflare setup
1. In the Cloudflare dashboard, **Realtime → TURN**, create a TURN key (Key ID + API token).
2. Store both in Vercel as server-only env vars `CF_TURN_KEY_ID` and `CF_TURN_API_TOKEN` ([ADR 0010](../adr/0010-online-matches.md); owner steps in [Phase 4 setup](../setup/phase-4.md)).
3. `GET /api/ice-servers` POSTs to
   `https://rtc.live.cloudflare.com/v1/turn/keys/{KEY_ID}/credentials/generate-ice-servers`
   with `Authorization: Bearer <token>` and body `{ "ttl": 14400 }` → response: an `iceServers` array (STUN + TURN URLs, `username`, `credential`).
4. **Filter out port 53 URLs** before returning them (browsers can time out on that port).
5. Guards: signed-in users only + App Check + N requests per user per minute; TTL kept short.

> Re-check the endpoint and maximum TTL against the current Cloudflare docs during implementation (older docs mention a `/credentials/generate` path).

### 10.4 Cost
Cloudflare Realtime (SFU + TURN combined): **first 1,000 GB per month free**, then **$0.05/GB** egress. Turn-based move data is measured in kilobytes, so usage should stay within the free tier; most connections also never need TURN.

### 10.5 Existing multiplayer games
backgammon, battleships, guess-number and tito-multiplayer (all Ably) move to this layer → the Ably dependency and client-side Ably keys disappear. Their migration will be planned in the studio (`selchook/retrophile-games`) when importing outside games starts.

---

## 11. Developer Program (later)

### 11.1 Flow
```
Draft → Submitted → Automated checks → Editorial review → Soft launch (5% traffic, 7–14 days) → Full launch
                          │ fail                        │ reject / revise
                          └──► Report                   └──► Feedback with reasons
```
The soft-launch traffic share is managed with Remote Config.

### 11.2 Rules
**Technical (automated — Playwright + Lighthouse, Cloud Run job):** HTTPS; `frame-ancestors` allows Ayvago; SDK v2 handshake (`GHA_READY` ≤ 10 s) and `GHA_END`; initial download ≤ 20 MB, total ≤ 100 MB; first playable frame < 8 s (4G); desktop + touch; pauses on `GHA_PAUSE`, honors mute; no critical console errors; no external ad/tracking scripts, outbound redirects or login walls; valid `ayvago.json` manifest with at least English text.

**Content:** no gambling, adult content, hate speech or copyright infringement; age rating declared.

**Editorial rubric (1–5):** originality, polish, fun in the first 30 s, controls, category fit, performance. Threshold: average ≥ 3.5 and no criterion < 2.

**Legal:** developer agreement, IP declaration, takedown rights; revenue share proposal: **50%** of net ad revenue (the old GHA doc's 70/30 is an alternative). Agreement and policies published in every supported locale.

### 11.3 Hosting
Developers provide their own HTTPS URL **or** upload a zip → Cloud Storage → served from a **second Firebase Hosting site** on a separate domain, isolated from `ayvago.com` cookies. Initially Firebase's free `ayvago-play.web.app` address is enough (`web.app` counts as a separate site, so it cannot read `ayvago.com` cookies). A subdomain such as `play.ayvago.com` is **not suitable**: it counts as the same site and weakens isolation. A branded separate domain (e.g. `ayvagoplay.com`) can be added later.


### 11.4 Manifest images
Every image a game lists under `assets` in `ayvago.json` is a path on the game's origin or an
https URL (plain http only for localhost). The platform reads:

| Field | Required | What | Size and format |
|---|---|---|---|
| `icon` | yes | App icon | 512×512 PNG |
| `cover` | yes | Store cover for the game page and the home spotlight | 1920×1080 JPEG |
| `screenshot` | no | In-game frame in the game's orientation, landscape for adaptive (`any`) games (Arcade tiles, portrait player overlay) | JPEG, e.g. 540×960 (portrait) |
| `card` | no | Catalog card for the Minimal and Cartoon tiles, the spotlight and the landscape player overlay: in-game frames, a small logo, no text block. One ref, or `{ en, tr? }` with English required when the logo is localized | 640×360 WebP |
| `card2x` | no | The same card for dense screens, used only with `card`, in the same shape (the 2x copy of the card's own language) | 1280×720 WebP |
| `cardPortrait` | no | Portrait card for adaptive (`any`) games, shown on phones' portrait stage before Play: an in-game frame from a phone run with the small logo. Same shape as `card` | 360×640 WebP |
| `cardPortrait2x` | no | The same portrait card for dense screens, used only with `cardPortrait` | 720×1280 WebP |
| `logo` | no | The game's own logo per locale, `{ en, tr? }` with English required; drawn over in-game art (player overlay) | transparent PNG, at most 640×320 |

Without the optional images the platform falls back: tiles show the cover, the overlay writes the
title as text. Decisions: [ADR 0024](../adr/0024-game-card-art.md).

---

## 12. Phases and Timeline

### Phase 0 — Preparation (1 week)
- [ ] Security cleanup — Anthropic key revoked ✅; `.env` removal PRs open in `game-factory` and `game-factory-new`; Ably keys still to revoke/restrict
- [x] Platform name **Ayvago**, domain **ayvago.com** purchased
- [ ] Connect `ayvago.com` DNS to Vercel (apex + `www` redirect), add it to Firebase Auth authorized domains
- [ ] Email: SPF/DKIM/DMARC for `ayvago.com` (Firebase Auth email links and the support address)
- [x] `ads.txt` on `ayvago.com` for AdSense verification (before Phase 3): `pub-1982569451422503`
- [x] List the games' production Vercel URLs
- [x] `selchook/retrophile` monorepo scaffold, CI, ADRs 0001–0005, Firebase deny-all rules, i18n foundation (en/tr) — details: [phase 0 checklist](../setup/phase-0.md)
- [ ] Firebase projects `ayvago-dev` / `ayvago-prod` — `ayvago-prod` set up on the Blaze plan (Firestore + RTDB in `europe-west1`, Auth, web config in Vercel, rules and functions deployed from GitHub Actions); `ayvago-dev` web config and budget alerts still open
- [ ] Cloudflare account, Realtime TURN key
- [ ] **AdSense + H5 Games Ads application**, Paddle/Lemon Squeezy seller application

### Phase 1 — MVP platform (3–4 weeks) — done
Slice summary: [Phase 1 plan](phase-1.md); the open items below carry forward.
- [ ] Firestore model v1 + Security Rules + rules tests (emulator) — `users/{uid}` and `users/{uid}/library/state` done with 26 emulator tests, deployed automatically; catalog (`games`) still served from the seed
- [x] Guest (anonymous) + Google sign-in, upgrade that keeps the uid, profile document with a generated name — Spark plan, client writes under Firestore rules with emulator tests
- [x] Profile and settings page (`/profile`): preset avatars, theme/mode/language saved to the account and applied on new devices, personal bests, data download, account deletion
- [x] Username changes (`reserveUsername`: unique with Turkish letters folded, 30-day cooldown, reserved and offensive names blocked), guest merge into an existing account (`mergeGuestAccount`), nightly cleanup of guests unused for 30 days (`cleanupGuests`) — Cloud Functions in `europe-west1`, emulator-tested, deployed from GitHub Actions
- [x] Theme system (3 themes, 5 theme/mode combinations, WCAG AA contrast test in CI, no-flash persistence)
- [x] App shell: top bar, side rail, phone bottom bar, theme and language switchers
- [x] Catalog, category, new, multiplayer and game pages (static + SEO + JSON-LD `VideoGame`, sitemap, hreflang) in both locales — from a seed catalog until Firestore is connected
- [x] Recently played / favorites / personal best scores, synced to the account (`users/{uid}/library/state`) and cached in the browser
- [x] `GamePlayer`: sandboxed iframe, loading screen, fullscreen, theater, pause on hidden tab, mute, theme forwarding, origin + source checks (v1 message names) — verified end to end with `tools/fixture-game`
- [x] Platform adapter (`packages/platform-adapter`, protocol 2, vendored into games) — sdk-playground still open
- [ ] sdk-playground (developer test host)
- [x] **Import wave 1** (crystal-runner, orb-surge, pixel-cascade, chromashift) — integrated, deployed and live in the catalog with their own covers
- [x] Platform PWA (manifest, service worker, install prompt) — Phase 2 slice 2.9
- **Done when:** a guest picks a theme and a language, plays the 4 games and sees their scores on the profile.

### Phase 2 — Competition and community (2–3 weeks) — in progress
Slice plan and status: [Phase 2 plan](phase-2.md) · owner steps: [Phase 2 setup](../setup/phase-2.md)
- [x] `startSession` / `finishSession` + App Check — sessions, validation, flags, App Check client and an admin-panel enforcement switch guarded by the verified share ([ADR 0006](../adr/0006-score-sessions.md)); turning it on waits for the owner's reCAPTCHA Enterprise key
- [x] Leaderboards (weekly season + all-time, `top[]` cache, `count()` rank, season archive) with locale-aware number formatting — game page panel and `/games/{slug}/leaderboard`; country scope and season rewards deferred (see the plan)
- [x] Voting + Wilson/engagement ranking, negative-feedback reasons, favorites, Continue Playing shelf — `castVote`, hourly `recomputeRankings`, Popular and Continue Playing shelves; day-1 return and burst detection deferred (see the plan)
- [x] **Import wave 2** (space-defender, gyroball-infinite) — integrated, deployed and live in the catalog; Space Defender touch controls live (selchook/space-defender#2)
- [x] Admin panel v1 (custom claims): game management, flagged scores — `/admin` with flag review (approve / reject / ban), players, feedback and a games overview; editing games waits for the Firestore catalog
- [x] **Ayvago Arcade** (26 in-house games from `selchook/retrophile-games`, [ADR 0007](../adr/0007-ayvago-arcade.md)) — SDK v2 integration, generated catalog entries with covers and icons, deployed and live in the catalog
- [x] Imported games parked until they meet the platform standards ([ADR 0008](../adr/0008-park-imported-games.md)); the multiplayer ones return with import wave 3
- [x] Ayvago Arcade look: categories follow the arcade genres ([ADR 0009](../adr/0009-categories-follow-arcade-genres.md)), Ayvago Arcade theme, Ayvago Games logo
- [x] Game search (`/search`, top-bar suggestions, phone bottom-bar tab), top-bar slogans, pixel logo and portal cards in the pixel themes — slice 2.10
- [x] "Install the app" menu link, install banner on the first visit, equal-height cards — slice 2.11
- [x] **Ayvago Arcade wave 2** — 28 more in-house games (54 in total), Word category live — slice 2.12
- [x] Studio and platform split ([ADR 0011](../adr/0011-studio-and-platform.md)): automatic arcade catalog PRs, Arcade default theme, platform skill and agents — slices 2.17–2.19
- **Done when:** a fake score sent from the console never reaches a leaderboard. ✅ (emulator-tested)

### Phase 3 — Monetization (3 weeks) — in progress
Slice plan and status: [Phase 3 plan](phase-3.md) · owner steps: [Phase 3 setup](../setup/phase-3.md)
- [x] CMP + Consent Mode v2, KVKK/GDPR texts (en + tr) — Google's Privacy & messaging CMP for the EEA/UK/CH, the platform's own notice elsewhere, `/privacy` page (slice 3.1); the CMP message itself is an owner step
- [x] Ad manager (H5 Games Ads) behind an admin-panel switch, **off** until the owner turns it on; frequency caps in Firestore `config/ads` instead of Remote Config ([ADR 0023](../adr/0023-ads-behind-an-admin-switch.md)) — slice 3.1
- [ ] Rewarded placements + `grantAdReward` — `grantAdReward` and the platform side done (slice 3.1); the in-game placements are built in the studio
- [ ] Paddle/Lemon Squeezy checkout + webhook → `entitlements`; `remove_ads`
- [ ] Google Analytics revenue funnel (BigQuery export later) — ad events are dispatched as `ayvago:ad` for it (slice 3.1)
- [x] Site content for the AdSense review: server-rendered game guides written by the studio and synced with the catalog, About / Terms of use / Contact pages, category intros, thin pages (leaderboards, coming-soon games) out of the index ([ADR 0027](../adr/0027-game-guides-as-page-content.md)) — slice 3.5; the guides themselves come from the studio
- [x] Cookie and KVKK notice for every visitor (bottom of the screen; information notice and explicit consent kept apart; equal accept and reject; settings per category; compact on game pages and never over a running game; one prompt at a time with Google's TCF message) and server-side consent records through `recordConsent` (pseudonymous consent id, no IP, 3-year TTL) ([ADR 0035](../adr/0035-consent-banner-and-records.md)) — slice 3.6; the TTL check and the legal review are owner steps
- **Done when:** a `remove_ads` buyer never sees an interstitial; rewarded rewards arrive only after server confirmation.

### Phase 4 — Multiplayer (2–3 weeks) — in progress
Slice plan and status: [Phase 4 plan](phase-4.md) · owner steps: [Phase 4 setup](../setup/phase-4.md)
- [x] Netcode (`apps/web/lib/netcode`, not a separate package): RTDB signaling + WebRTC DataChannel + RTDB relay fallback — slice 4.1
- [x] ICE servers + Cloudflare TURN (`GET /api/ice-servers`, [ADR 0010](../adr/0010-online-matches.md)) — TURN switches on with the owner's key
- [x] Room codes / invite links, presence, rematch — slice 4.1; quick match still open (slice 4.2)
- [x] Eight Ayvago Arcade games playable online (Connect Four, Reversi, Memory Match, Neon Pong, Air Hockey, Penalty Kick, Bowling Strike, Mini Golf) — slice 4.1
- [x] Every match goes through TURN ([ADR 0012](../adr/0012-online-matches-always-use-turn.md)) — slice 4.5
- [ ] **Import wave 3** (backgammon, battleships, guess-number, tito) — migration off Ably; planned in the studio when importing starts
- **Done when:** players on two different mobile carriers can finish a match (every match goes through TURN).

### Phase 5 — Retention (2 weeks) — in progress
Slice plan and status: [Phase 5 plan](phase-5.md) · owner steps: [Phase 5 setup](../setup/phase-5.md)
- [x] Player characters: five free characters on the profile page, sent to games as `character` / `peerCharacter` in `GHA_START` (protocol 2.2, [ADR 0013](../adr/0013-player-characters.md)) — slice 5.1; 5.1b retired the five alien characters; game support is added in the studio
- [x] Achievements, XP/levels, badges: XP and 12 achievements awarded by `finishSession`, a level chip in the header, a Progress section on the profile ([ADR 0016](../adr/0016-achievements-and-xp.md)) — slice 5.2
- [ ] Daily quests, login streaks
- [ ] FCM web push (localized)
- [ ] Cloud saves (`GHA.cloud`), coins + cosmetic store
- [x] UI fixes: equal game card heights in every theme (slice 5.6) and a full-height Turkish İ in the pixel font, "Ayvago Pixel TR" (slice 5.7)
- [x] Phones: the game toolbar keeps to one line (slice 5.9)
- [x] Landscape games lock the phone to landscape in fullscreen; portrait games unchanged (slice 5.8)
- [x] The game stage always fits on screen below the top bar (slice 5.10)
- [x] Three themes: Retro retired, Minimal in the system's colours by default (slice 5.11, ADR 0014)
- [x] Game tables for up to four players with bots, protocol 2.3 (slice 5.12, ADR 0015)
- [x] Fresh start: the player's server best in `GHA_START` (protocol 2.4), a server-backed personal best in the toolbar and a one-time "Reset progress" workflow (slice 5.13, [ADR 0017](../adr/0017-server-best-and-fresh-start.md)); the reset itself is an owner step
- [x] One sound switch: the game's own sound button and the player's toolbar button stay in sync (protocol 2.5, slice 5.14)
- [x] Difficulty: games report Easy or Normal in `GHA_END` (protocol 2.6); Easy runs are practice, counted for play stats and reduced XP but never ranked (slice 5.15, [ADR 0018](../adr/0018-difficulty-easy-is-practice.md))
- [x] Admin "Players and plays" report: registered and guest players and which game each played how often, on demand with CSV downloads (`getPlayReport`, slice 5.16)
- [x] Home spotlight carousel: the three games trending today (`todayScore` from the hourly `recomputeRankings`), swipeable and advancing by itself, filled up with this week's trend and the featured games (slice 5.17)
- [x] Lobby for table games (Okey first): public tables to sit at, who is online, invites with a notification on every page, "do not disturb" on the profile (`syncLobbyTable`, slice 5.18, [ADR 0019](../adr/0019-table-lobby-presence-invites.md))
- [x] Quick play, table settings (hands, turn time, bots) and host hand-over; auto-starting tables; protocol 2.7 (`config.table`, `GHA_HOST_CHANGE`) (slice 5.19, [ADR 0020](../adr/0020-quick-play-settings-host-handover.md))
- [x] "Leave table" button with a confirmation: frees the seat at a waiting table, keeps it during a game (a bot plays it), closes a table its host leaves alone, and hands a host's table over at once (slice 5.20)
- [x] Site-wide online status and "Recent players": presence on every page with a "Show me as online" switch, recent table and room partners on the lobby and the profile, invites to anyone online with the notification on every page (`recordRoomPlayers`, slice 5.21, [ADR 0021](../adr/0021-site-presence-recent-players.md))
- [x] The "Players and plays" report counts started runs per player, online matches (never ranked) and the play time of runs left without finishing (`abandonSession`, slice 5.22, [ADR 0022](../adr/0022-started-abandoned-and-online-play.md))
- [x] Site footer: a copyright line ("© 2026 Ayvago Games. All rights reserved.", a year range in later years) and Privacy, Cookie preferences and Contact links at the end of every page; the side-menu privacy link moved into it (slice 5.23)
- [x] Game card art: Minimal and Cartoon tiles show a dedicated 16:9 card per game (optional `assets.card` 640×360 and `card2x` 1280×720 WebP in `ayvago.json`) with a play button on hover, falling back to the cover; Arcade unchanged (slice 5.24, [ADR 0024](../adr/0024-game-card-art.md))
- [x] Sortable admin report tables: the "Players and plays" per-game and per-player tables and the Games tab sort by a click on a column heading (locale-aware text, nulls last, kept for the browser session); the CSV downloads follow the order shown (slice 5.25)
- [x] Mobile menu drawer: a ☰ button and a slide-in drawer with the full side menu (every category) replace the bottom tab bar on phones; tablets get a collapsible icon rail that remembers its state; desktop unchanged (slice 5.26, [ADR 0025](../adr/0025-phone-menu-drawer.md))
- [x] Most played page (This week, All time and Yours tabs; `plays7d` and the all-time `playsTotal` in `rankings/catalog` from the hourly `recomputeRankings`) instead of Recently played; a ten-slide home spotlight with in-game card art, a progress bar and thumbnails; sourced thinkers' quotes in the top-bar ticker (slice 5.27)
- [x] One window in the "Players and plays" report: every number from 7 November 2026 (UTC), named by one small note; no all-time columns; the columns counted from 10 November keep a `*`; CSV columns and file names follow (slice 5.28)
- [x] Tavla in the lobby: two-seat tables without bots give Tavla the same lobby as Okey (public tables, players online, invites, recent players, quick play, private tables); the studio flags which two-player games play at tables (slice 5.29, [ADR 0026](../adr/0026-two-seat-tables.md))
- [x] Game logos on the player overlay: optional `assets.logo` (`{ en, tr? }` transparent PNGs, at most 640×320) replaces the title text over portrait games' art before Play and while loading, in the player's language with English as the fallback (slice 5.30)
- [x] Turkish Ö and Ü in the pixel font: "Ayvago Pixel TR" also draws full-height Ö and Ü for Press Start 2P (slice 5.31)
- [x] Card art per language: `assets.card` / `card2x` may be `{ en, tr? }` maps, so the logo baked into the card follows the player's language on the Minimal and Cartoon tiles, the spotlight and the landscape player overlay, with English as the fallback; single refs still work (slice 5.32)
- [x] Facebook sign-in next to Google: one provider flow (guest upgrade, switch and merge), the same-email case (continue with Google, then Facebook is connected), connected sign-in methods on the profile, deletion re-confirmed with the player's own provider, `NEXT_PUBLIC_FACEBOOK_SIGN_IN`, a prepared auth-domain proxy (`FIREBASE_AUTH_PROXY_ORIGIN`) and the privacy page's data-deletion section (slice 5.33, [ADR 0028](../adr/0028-social-sign-in-providers.md)); the Meta app and the switch are owner steps
- [x] Adaptive games: `orientation: 'any'` runs portrait on phones and landscape on desktops and tablets, by a phone rule shared with the studio (`(hover: none) and (pointer: coarse)` and a screen short side under 600 px); the player's stage follows it, adaptive art is landscape (slice 5.34, [ADR 0029](../adr/0029-adaptive-orientation.md))
- [x] Portrait cover art for adaptive games: optional `assets.cardPortrait` (360×640) / `cardPortrait2x` (720×1280) WebP; on a phone an `any` game's player cover shows it, in the player's language, filling the portrait stage; desktops and tablets keep the 16:9 card (slice 5.35, [ADR 0029](../adr/0029-adaptive-orientation.md#amendment-portrait-card-art-slice-535))
- [x] Catalog sync from a private studio: `STUDIO_READ_TOKEN`, falling back to the workflow's token (slice 5.36)
- [x] Sitemap dates: `lastmod` on game pages (the day the game joined) and list pages (their newest game) (slice 5.37)
- [x] Desktop menu as an icon rail that opens over the page on hover or focus and can be pinned open; wider page and game stage (slice 5.38, [ADR 0025, amendment](../adr/0025-phone-menu-drawer.md#amendment-desktop-icon-rail-slice-538))
- [x] One menu look on tablets and phones: the tablet rail opens over the page, the drawer and both rails share one item style (slice 5.39)
- [x] Leaderboard polish: level and character on every row, a medal podium for the top three, a "Your standing" card with the gap to the next rank (slice 5.40, [ADR 0013, amendment](../adr/0013-player-characters.md#amendment-2026-12-03-level-and-character-on-board-rows-slice-540))
- [x] Badges: rarity (share of players and a Common / Rare / Epic / Legendary tier from the daily `computeAchievementStats`), 17 more achievements with a daily backfill, a grouped badge page and a new-badge card after a run (slice 5.41, [ADR 0030](../adr/0030-badge-rarity-and-backfill.md))
- [x] Menu button in the top bar left of the logo on tablets and desktops; larger menu items and icons (slice 5.42)
- [x] Game toolbar polish; the home "Popular this week" shelf shows the Most played "This week" list (slice 5.43)
- [x] Game tile polish: hover lift and accent edge, one tag row under the title (slice 5.44)
- [x] Profile page polish: a hero with character, level and headline numbers, an in-page section nav, personal bests with card art, settings rows with switches, a danger zone (slice 5.45)
- [x] Home page polish: quick category chips, section headers with icons and "See all" pills, edge fades and framed arrows on the rows, ranks on Popular this week, a cleaner spotlight with a Play button on every size (slice 5.46)
- [x] Category pages polish: a hero with the category icon and a "Read more" intro, a category switcher, Popular / New / A–Z sorting and a multiplayer filter, "More categories", friendly empty states (slice 5.47)
- [x] Game page polish: category chips and facts under the toolbar, the guide as cards with key caps and FAQ disclosures, linked tags, "You may also like" as a shelf with "See all", a phone order with the leaderboard before the guide (slice 5.48)
- [x] Favorites page polish: a count chip on the hero, Recently added / A–Z / Most played sorting and a filter by the favorites' categories, a remove button with Undo, best scores on the cards, "Continue playing", an empty state with steps and popular suggestions, the sync note as an info card (slice 5.49)
- [x] Search page polish: a hero with the query and a large field, ranked accent- and Turkish-insensitive matching with the query marked, matching categories, a category filter and four orders in the address, "Did you mean", popular searches and shelves, an accessible top-bar combobox (slice 5.50)
- [x] Lobby page polish: a hero with card art, live chips and the three ways to start, tables as cards with seat faces and the player's own table first, players with level tags and presence dots, skeletons, a friendly empty state, invite toasts with a countdown bar (slice 5.51)
- [x] Room and table pages polish: a header with the game's art and code chips, Create / Invite / Play steps, the code as key caps with Copy link / Copy code / Share, player cards with VS, table settings as segmented controls and switches, a match bar over the game, friendly error cards, a polished leave dialog (slice 5.52)
- [x] Mouse drag on the horizontal rows: shelves, the spotlight and the category chips can be dragged sideways with the mouse and settle on a snap point (slice 5.53)
- [x] Sign-in and sign-up polish: one sign-in panel in the account menu, the signed-out profile and the guest's save card, 48 px provider buttons with a busy state, failures with Retry, the same-email case as two steps, a welcome note after signing in (slice 5.54)
- [x] Admin panel polish: an overview hero, an accessible tab strip kept in the address, review cards for flagged scores with a ban confirmation, a filterable games table, player rows, App Check and ads as setting cards, skeletons, error cards and toasts (slice 5.55)
- [x] Account menu and settings polish: the account pill with a chevron and a header card with the XP bar, menu rows with icons (Profile, Badges, Settings, Admin, Sign out), and one Settings popover for theme and language in the top bar instead of the palette and globe buttons (slice 5.56)
- [x] Site footer polish: the lockup with the live game count and English · Türkçe links, Play, Categories and Ayvago link columns, the copyright line and "Back to top", compact grids with 44 px targets on phones, Cartoon and Arcade looks (slice 5.57)
- [x] About page polish: a hero with card art, fact chips and Play now, the catalog's numbers, what players get as feature cards, the category chips, a Turkish favourites shelf and a contact card (slice 5.58)
- [x] Cartoon in light colours as the default theme for new visitors; saved choices, "system" included, still win (slice 5.59, ADR 0031)
- [x] Minimal in dark colours as the default theme for new visitors, replacing Cartoon light; saved choices still win (slice 5.68, ADR 0034)
- [x] Landscape games play full-screen and sideways on phones: Play (or an online match's start) enters fullscreen with the landscape lock, or an in-page full-screen mode on iPhone Safari and where fullscreen is refused; a rotate hint while upright, an exit button, never an iframe reload (slice 5.69, [ADR 0029](../adr/0029-adaptive-orientation.md))
- [x] The game toolbar keeps to one line at every width: Play's sound button no longer pushes fullscreen onto a second line; the title and score shorten, the compact phone form starts below 540 px (slice 5.70)
- [x] The root URL in the sitemap and an `x-default` alternate on every entry (slice 5.71)
- [x] Lighter, clearer pages for crawlers: shelves capped at 16 tiles, no middleware hreflang header, a descriptive home title (slice 5.73)
- [x] Landing page with Play and Create, the catalogue on `/play`, "Tell me when it opens" for Create (slice 5.74)
- [x] Scores for endless games: `scoring.submit: 'progress'` in the manifest; a solo run left without `GHA_END` is finished with the last `GHA_SCORE`, and `finishSession` limits the gain over the player's best (slice 5.72, [ADR 0036](../adr/0036-progress-scores.md)); Clover Farm switches over in the studio
- [x] Contact page polish: the list pages' hero with an email card (copy with a fallback and a live region), topic cards that open the mail app with a localized subject, a bug report checklist and do-it-yourself links; still email only (5.60)
- [x] Privacy and terms pages polish: one legal layout with a hero and date chip, "At a glance" cards, an "On this page" table of contents (sticky with the current section on desktops), sections as cards with icons, the ad choice in a settings card and a contact card; the legal text and anchors unchanged (slice 5.61)
- [x] Mode boards: a game may list 2–4 boards in its manifest (`boards`), each with its own weekly and all-time leaderboard; runs name their board in `GHA_END` and games get every board's best in `GHA_START` (protocol 2.9); a board switch on the game page and the full leaderboard page (slice 5.62, [ADR 0032](../adr/0032-mode-boards.md))
- [x] Server-dealt Okey, part A: the Okey rules in `packages/shared` as the original copy and a pure referee engine (deal, moves, bots, away seats, timeouts, public and per-seat views) with tests (slice 5.63, [ADR 0033](../adr/0033-server-dealt-okey.md))
- [x] Server-dealt Okey, part B: the `tableReferee/{code}` node (secret state, public view, per-seat racks), its rules with emulator tests and the `tableAct` referee callable (slice 5.64, [ADR 0033](../adr/0033-server-dealt-okey.md))
- [x] Server-dealt Okey, part C: protocol 2.10 (`config.table.referee`, `GHA_REFEREE_ACT`, `GHA_REFEREE_RESULT`, `GHA_REFEREE_STATE`), the adapter, the bridge and the table page (subscriptions, acts, timeout claims), the next match after one ended, behind `NEXT_PUBLIC_OKEY_REFEREE` (slice 5.65, [ADR 0033](../adr/0033-server-dealt-okey.md))
- [ ] Server-dealt Okey, part D: the studio's Okey as a thin client for refereed tables, then the switch on (ADR 0033 §7)

### Phase 6 — Developer program (4–6 weeks)
- [ ] Developer accounts (custom claim), agreement, `ayvago.json` validator
- [ ] Submission form, zip → Storage → second Firebase Hosting site
- [ ] Automated check pipeline (Cloud Run job: Playwright + Lighthouse)
- [ ] Editorial queue + rubric, soft launch via Remote Config
- [ ] Developer dashboard, revenue-share reports, reports/moderation
- [ ] Public SDK documentation + Phaser/Three.js templates

### Phase 7 — App stores (2–3 weeks)
- [ ] Android TWA (Bubblewrap) + Play Billing, or Capacitor; iOS via Capacitor + StoreKit
- [ ] RevenueCat Firebase extension → `entitlements`
- [ ] AdMob rewarded in store builds
- [ ] Localized store listings (en + tr)

**Total:** ~9–10 weeks to a revenue-generating release; ~12–13 weeks including multiplayer; ~18–21 weeks including the developer program.

---

## 13. Agents and Skills to Use

| Work | Agent / skill |
|---|---|
| Monorepo | `developer-essentials:monorepo-architect`, `turborepo-caching` |
| Firestore/RTDB model + rules | `database-design:database-architect`, `backend-api-security:backend-security-coder` |
| Auth | `developer-essentials:auth-implementation-patterns` |
| Next.js + i18n | `frontend-mobile-development:nextjs-app-router-patterns`, `frontend-developer` |
| Themes | `ui-design:design-system-setup`, `design-system-architect`, `accessibility-expert` |
| SDK v2, netcode | `javascript-typescript:typescript-pro` |
| Anti-cheat, postMessage, TURN security | `security-scanning:threat-modeling-expert` |
| Tests | `developer-essentials:e2e-testing-patterns`, `javascript-testing-patterns` |
| CI/CD (Vercel + firebase deploy) | `cloud-infrastructure:deployment-engineer` |
| Game import (parallel, one agent per repository) | `agent-teams:team-feature` |
| End-of-phase review | `/code-review`, `/security-review` |

---

## 14. Success Metrics

| Metric | Target (first 3 months) |
|---|---|
| D1 / D7 retention | ≥ 25% / ≥ 8% |
| Sessions per DAU | ≥ 2.5 |
| Rewarded opt-in rate | ≥ 20% |
| Guest → account conversion | ≥ 10% |
| `remove_ads` conversion | 0.5–1.5% |
| Leaderboard participation | ≥ 30% |
| Multiplayer connection success | ≥ 98% (including TURN) |
| Firebase monthly cost per DAU | Tracked, with budget alerts |
| Traffic share by locale | Tracked to decide on the next language |

---

## 15. Open Decisions

1. ~~Platform name and domain~~ → **Ayvago / ayvago.com** ✅
2. Firestore region: `europe-west1` (recommended) or `europe-west3`? (cannot change later)
3. Business entity (sole proprietor vs company) for the payment provider and AdSense.
4. ~~The games' production URLs~~ → listed in Phase 0 ✅
5. Rewarded behavior for `remove_ads` owners: optional ads or direct rewards?
6. Push gamehub-arena to GitHub (to reuse UI components)? Optional.
7. ~~Default locale~~ → **`en`** ✅ (Turkish browsers are still redirected to `/tr`)
