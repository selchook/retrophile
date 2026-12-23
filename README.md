# Ayvago

A web game platform that brings retro action, casual and puzzle games together in one place — [ayvago.com](https://ayvago.com).

## Status

**Phase 2 — Competition and community (in progress).** Server-validated scores with weekly and
all-time leaderboards, voting with catalog ranking, the admin panel and the App Check rollout switch
and touch controls for Space Defender are live. App Check is turned on once its site key is set
up. **Phase 4 — Multiplayer** has started: eight games can be played online against a friend from an
invite link (slice 4.1). **Phase 5 — Retention** has started: players pick one of five characters on
their profile, and games with a hero play with it (slice 5.1; 5.1b retired the five aliens). Finished
runs earn XP, levels and achievement badges (slice 5.2). **Phase 3 — Monetization** has started: the
ad infrastructure (H5 Games Ads, server-confirmed rewarded ads, consent and KVKK) is in place behind
an admin-panel switch that stays off until the owner turns it on (slice 3.1).

| Phase | Scope | Status | Docs |
|---|---|---|---|
| 0 | Preparation: monorepo, CI, Firebase projects, i18n, ADRs | Done, owner items open | [Plan](docs/plan/phase-0.md) · [Setup](docs/setup/phase-0.md) |
| 1 | MVP platform: themes, catalog, game player, adapter, accounts, library, profile | Done (catalog in Firestore and sdk-playground carried forward; PWA shipped in 2.9) | [Plan](docs/plan/phase-1.md) · [Setup](docs/setup/phase-1.md) |
| 2 | Competition and community: score sessions, leaderboards, voting, admin panel, Ayvago Arcade | Code complete (2.1–2.21), owner steps open | [Plan](docs/plan/phase-2.md) · [Setup](docs/setup/phase-2.md) |
| 3 | Monetization: consent, ads, rewarded placements, `remove_ads` | In progress: 3.1 (ad infrastructure behind an admin switch: H5 Games Ads, `grantAdReward`, consent and KVKK, privacy page) code complete, the switch **off**; 3.5 (site content for the AdSense review: server-rendered game guides from the studio, About, Terms of use and Contact pages, category intros, thin pages out of the index) code complete; 3.6 (cookie and KVKK notice for every visitor from the bottom of the screen, server-side consent records with a 3-year TTL, `recordConsent`; check the TTL policies after the deploy) code complete; AdSense setup, the Terms review, the legal review of the consent texts and the re-review open | [Plan](docs/plan/phase-3.md) · [Setup](docs/setup/phase-3.md) |
| 4 | Multiplayer: online rooms with invite links, WebRTC + Cloudflare TURN, import wave 3 | In progress: 4.1 live (8 games online), 4.4 and 4.5 (always TURN) code complete; TURN key open | [Plan](docs/plan/phase-4.md) · [Setup](docs/setup/phase-4.md) |
| 5 | Retention: player characters, achievements, XP, quests, push, cloud saves | In progress: 5.1 (player characters), 5.1b (five characters), 5.6 (equal card heights), 5.7 (Turkish İ in the pixel font), 5.8 (landscape fullscreen), 5.9 (one-line toolbar on phones), 5.10 (stage fits on screen), 5.11 (three themes, Minimal by default), 5.12 (game tables for up to four with bots) and 5.2 (achievements, XP and levels) code complete, nothing to set up; 5.13 (fresh start: server-synced bests, protocol 2.4; progress reset run on 2026-11-07), 5.14 (one sound switch, protocol 2.5), 5.15 (difficulty: Easy runs are practice, protocol 2.6), 5.16 (admin "Players and plays" report), 5.17 (home spotlight carousel of the games trending today), 5.18 (lobby for table games: public tables, players online, invites; one-time IAM step for the first database trigger) 5.19 (quick play, table settings and host hand-over, protocol 2.7), 5.20 (Leave table button), 5.21 (site-wide online status, recent players, invites to anyone online) 5.22 (play report counts starts, online matches and left runs), 5.23 (site footer with the copyright line and the Privacy, Cookie preferences and Contact links), 5.24 (game card art on the Minimal and Cartoon tiles; merge before the catalog sync that adds the cards), 5.25 (sortable admin report tables), 5.26 (mobile menu drawer instead of the bottom tab bar, collapsible tablet rail) 5.27 (Most played page, a ten-slide spotlight with in-game art, thinkers' quotes in the ticker; the functions deploy updates the ranking job) and 5.28 (one window in the play report: everything from 7 November 2026; the functions deploy updates `getPlayReport`), 5.29 (Tavla in the lobby at two-seat tables; merge before the studio's catalog sync), 5.30 (each game's own logo on the player overlay, `assets.logo`; merge before the studio's logo sync), 5.31 (Turkish Ö and Ü in the pixel font), 5.32 (card art per language, `assets.card` / `card2x` as `{ en, tr? }`; merge before the studio's localized-card sync), 5.33 (Facebook sign-in next to Google, connected sign-in methods on the profile; the Meta app and `NEXT_PUBLIC_FACEBOOK_SIGN_IN` are owner steps), 5.34 (adaptive games: `orientation: 'any'` portrait on phones, landscape on desktops and tablets; nothing to set up), 5.35 (portrait cover art for adaptive games on phones, `assets.cardPortrait` / `cardPortrait2x`; the studio's art arrives with the catalog sync), 5.36 (catalog sync from a private studio with `STUDIO_READ_TOKEN`), 5.37 (sitemap dates; nothing to set up), 5.38 (desktop menu as an icon rail that opens on hover; nothing to set up), 5.39 (one menu look on tablets and phones; nothing to set up), 5.40 (leaderboard polish: level and character on rows, a podium, a "Your standing" card; the functions and one index deploy on merge), 5.41 (badge rarity from a daily job, 17 more badges, a grouped badge page and a new-badge card; run the new scheduled job once after the deploy), 5.42 (menu button left of the logo, larger menu items; nothing to set up), 5.43 (game toolbar polish, one weekly popular list; nothing to set up), 5.44 (game tile polish; nothing to set up), 5.45 (profile page polish; nothing to set up), 5.46 (home page polish; nothing to set up), 5.47 (category pages polish; nothing to set up), 5.48 (game page polish; nothing to set up), 5.49 (favorites page polish; nothing to set up), 5.50 (search page polish; nothing to set up), 5.51 (lobby page polish; nothing to set up), 5.52 (room and table pages polish; nothing to set up), 5.53 (mouse drag on the horizontal rows; nothing to set up), 5.54 (sign-in and sign-up polish; nothing to set up), 5.55 (admin panel polish; nothing to set up), 5.56 (account menu and settings polish; nothing to set up), 5.57 (site footer polish; nothing to set up), 5.58 (about page polish; nothing to set up), 5.59 (Cartoon light is the default theme; nothing to set up), 5.60 (contact page polish; nothing to set up), 5.61 (privacy and terms pages polish; nothing to set up), 5.62 (mode boards: a leaderboard per game mode, protocol 2.9; the rules and functions deploy on merge, then the studio adds `boards`), 5.63 (server-dealt Okey, part A: the rules and the referee engine in `packages/shared`; nothing to set up), 5.64 (server-dealt Okey, part B: the `tableReferee` database node and the `tableAct` referee callable; the database rules and the function deploy on merge), 5.65 (server-dealt Okey, part C: protocol 2.10, the adapter, the bridge and the table page behind `NEXT_PUBLIC_OKEY_REFEREE`, the next match after one ended; the function deploys on merge, the switch stays off until the studio's Okey speaks 2.10), 5.66 (quiet timeout claims at refereed Okey tables; the function deploys on merge), 5.67 (the page answers a game's late timeout claim itself), 5.68 (Minimal dark is the default theme), 5.69 (landscape games full-screen and sideways on phones; nothing to set up), 5.70 (the game toolbar on one line at every width; nothing to set up), 5.71 (the root URL in the sitemap; resubmit the sitemap in Search Console), 5.72 (scores for endless games kept when the player leaves, ADR 0036; the functions deploy on merge, Clover Farm switches over in the studio), 5.73 (lighter, clearer pages for crawlers; request indexing in Search Console), 5.74 (a landing page with Play and Create, the catalogue on `/play`, ADR 0037; the rules deploy on merge) code complete | [Plan](docs/plan/phase-5.md) · [Setup](docs/setup/phase-5.md) |
| 6 | Developer program | Not started | |
| 7 | App stores | Not started | |

Live games: the 54 in-house Ayvago Arcade games, made in the studio repo `selchook/retrophile-games`
([ADR 0011](docs/adr/0011-studio-and-platform.md); slices 2.6 and 2.12). Their catalog reaches this
repo through the automatic "Sync arcade catalog" PR. The ten
imported games are parked until they meet the platform standards (slice 2.7,
[ADR 0008](docs/adr/0008-park-imported-games.md)).

- Roadmap: [`docs/plan/roadmap.md`](docs/plan/roadmap.md)
- Feature specs: [`docs/specs/`](docs/specs/) (accounts, leaderboards, voting, UI and themes, multiplayer)
- Architecture decisions: [`docs/adr/`](docs/adr/)

## Layout

```
apps/web            Next.js platform app (Vercel), localized with next-intl
  messages/         UI translations (en.json is the source of truth, tr.json)
packages/shared     Shared constants, types and zod schemas (locales, categories, ayvago.json manifest),
                    seed catalog, leaderboard seasons, vote ranking
packages/themes     Theme tokens (minimal, retro, cartoon), generated CSS, contrast tests
packages/platform-adapter  Adapter games vendor to talk to Ayvago (protocol 2)
tools/fixture-game  Local test game for the iframe bridge
firebase/           Firebase configuration, security rules, indexes and emulator tests
  functions/        Cloud Functions (europe-west1): score sessions, leaderboards, votes, accounts, admin
docs/               Roadmap, ADRs, setup checklists
```

## Development

Requirements: Node 22, pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev          # http://localhost:3000 → redirects to /en or /tr
pnpm typecheck
pnpm test
pnpm build
```

### Testing the game bridge locally

`tools/fixture-game` is a tiny game that speaks the platform protocol from its own origin:

```bash
pnpm fixture-game                         # http://localhost:4173
AYVAGO_DEV_GAMES=1 pnpm dev               # lists "Bridge Fixture" in the catalog
```

With the Firebase emulators (`cd firebase && npx firebase emulators:start --only auth,firestore,functions --project demo-ayvago`) and `NEXT_PUBLIC_FIREBASE_EMULATORS=1`, accounts, leaderboards and votes work locally too.

Open `/en/games/bridge-fixture`, press Play, and the fixture shows the theme and locale it received; scores, mute and theme changes flow through the same `GHA_*` messages real games use.

To play a game's integration branch inside the platform before it is deployed, serve its build locally and point the catalog at it:

```bash
# in the game repository
npm run build && npx vite preview --port 4202
# in this repository
AYVAGO_DEV_GAMES=1 AYVAGO_DEV_ENTRY_OVERRIDES="orb-surge=http://localhost:4202/" pnpm dev
```

The Ayvago Arcade games all come from one build of `selchook/retrophile-games`:

```bash
# in retrophile-games
npm run build && npx vite preview --port 4173
# in this repository
AYVAGO_DEV_ARCADE_ORIGIN=http://localhost:4173 pnpm dev
```

Copy `apps/web/.env.example` to `apps/web/.env.local` for environment variables. Never commit real secrets.

## Internationalization

- Supported locales are defined in `packages/shared/src/locales.ts` (`en` default, `tr`).
- UI strings live in `apps/web/messages/<locale>.json`; never hardcode user-facing text in components.
- Add new keys to `en.json` first, then to every other locale in the same change — the test suite fails if a locale is missing a key.

## Deployment

- Web: Vercel project `ayvago-web`, **Root Directory** = `apps/web`, deployed on every push to `main`.
- Firestore rules and indexes: `.github/workflows/deploy-firebase-rules.yml` (tests against the emulator, then deploys).
- Cloud Functions: `.github/workflows/deploy-functions.yml` (same tests, then deploys).
- Admin role: `.github/workflows/grant-admin.yml` (run manually with an email).

Setup and the required roles are in [`docs/setup/phase-0.md`](docs/setup/phase-0.md) and [`docs/setup/phase-2.md`](docs/setup/phase-2.md).
