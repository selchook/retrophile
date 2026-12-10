# Spec — Leaderboards

- Status: Implemented in part (2026-10-26; mode boards 2026-12-05) — see §12
- Related: [Roadmap §5.3 and §7](../plan/roadmap.md), [Phase 2 plan](../plan/phase-2.md), [ADR 0006](../adr/0006-score-sessions.md), [Accounts](accounts.md), [Game manifest schema](../../packages/shared/src/manifest.ts)

## 1. Goals

- Give every game a reason to play "one more run".
- Keep competition fresh for newcomers while still honoring all-time greats.
- Stop casual cheating without hurting legitimate players.
- Stay cheap: one Firestore read per leaderboard view.

### Lessons taken from CrazyGames
CrazyGames runs **weekly seasons (Monday to Monday, reset at 09:00 UTC)**, ranks players **globally, by country and among friends**, supports score types such as **points and time**, allows **one leaderboard per game**, and warns that client-submitted scores can be manipulated, recommending server-side submission. Ayvago keeps the weekly season and the three scopes, adds an all-time board, and routes every score through server validation.

## 2. Boards per game

| Board | Period | Reset |
|---|---|---|
| **Weekly season** (default tab) | Monday 09:00 UTC → next Monday 09:00 UTC (12:00 in Turkey) | Automatic; the final standings are archived |
| **All-time** | Since launch | Never (an admin can reset after a game update that changes scoring) |

- One primary board per game, defined by `scoring` in `ayvago.json`. A game whose modes have scores that cannot be compared may list 2–4 **mode boards** (`boards[]` in the manifest, slice 5.62, [ADR 0032](../adr/0032-mode-boards.md)): each gets its own weekly and all-time pair; the first is the default board. Difficulties are not boards: Easy runs are practice ([ADR 0018](../adr/0018-difficulty-easy-is-practice.md)).
- A daily board is not shipped at launch; it can be enabled per game later behind a flag.
- Season key format: `s-2026-W42` (ISO week of the season start).

## 3. Scopes

| Scope | Source | Available |
|---|---|---|
| Global | All entries | Launch |
| Country | `users/{uid}.country` | Launch |
| Friends | Friend list | Phase 5 |

## 4. Ranking rules

- **Best score per player per period** (`order: desc` higher is better, `asc` lower is better, e.g. time trials).
- `accumulate: true` games (e.g. wins in multiplayer) **sum** results within the period instead.
- Ties: the earlier `achievedAt` ranks higher.
- Guests appear with a guest badge and their auto-generated name (prompted to register to "claim" the record).
- Banned and flagged entries are hidden.
- Runs that used a rewarded "continue" show a small marker; games can opt out of allowing such runs on the board (`scoring.allowContinues`, default `true`).

## 5. Formatting

Based on `scoring.format` and the viewer's locale (next-intl formatter):

| Format | Example (en) | Example (tr) |
|---|---|---|
| `number` | 12,450 | 12.450 |
| `time` | 1:02.345 | 1:02,345 |

The label (`scoring.label`) comes from the manifest in the viewer's locale, falling back to English.

## 6. Where leaderboards appear

| Place | Content |
|---|---|
| Game page side panel | Weekly/All-time tabs, scope switch, **top 10**, the player's own row with **±2 neighbors**, season countdown |
| End-of-run panel | New personal best, rank change ("↑ 14 → #37"), "**312 points to beat @PixelFox4821**", register prompt for guests |
| `/{locale}/games/{slug}/leaderboard` | Top 100 for each board/scope, archived seasons |
| In-game (`GHA.openLeaderboard()`) | Platform overlay on top of the iframe |
| Profile | Current season placements and best all-time ranks |

## 7. Score submission and validation

```
GHA_READY  → startSession(gameId)            → { sessionId, token }   (App Check enforced)
GHA_END    → finishSession(sessionId, token, score, durationMs, continues)
             ├─ session exists, belongs to uid, still open, token valid
             ├─ durationMs ≥ scoring.minDurationMs and ≈ server-measured duration (±10%)
             ├─ score ≤ scoring.maxScore and score/second ≤ scoring.maxPerSecond
             ├─ per-uid rate limit (e.g. 30 finished sessions per hour per game)
             ├─ outlier check: score > 3 × current p99.9 of the game → flagged
             └─ passes → transaction: stats, entries (season + all-time), top cache, rank
```

### 7.1 Submit modes ([ADR 0036](../adr/0036-progress-scores.md))

`scoring.submit` in the manifest says how a game's score reaches `finishSession`:

| Mode | The run's score | When the run is left without `GHA_END` | Speed check |
|---|---|---|---|
| `'end'` (default) | `GHA_END { score }` | `abandonSession`: time only, never a score (ADR 0022) | `score / seconds ≤ maxPerSecond` |
| `'progress'` | The running total: `GHA_SCORE { score }` whenever it changes; `GHA_END` still ends a run normally | Finished with the last `GHA_SCORE` of the run (`keepalive` on page exit); abandoned when none came | `max(0, score − previous all-time best) / seconds ≤ maxPerSecond`; a first score is judged whole |

- A progress score is an endless game's total that only rises and is kept in the game's own save
  (Clover Farm's Farm Value). It must rank high to low (`order: 'desc'`) and cannot
  `accumulate`.
- Its runs go to the default board and are never practice.
- `maxScore`, `minDurationMs` (a shorter visit is `too-short`, and the next visit's total carries
  what it added), the duration and outlier checks and the calibration window apply as for any
  game.
- A run is left at a new `GHA_SESSION_START`, Replay, Retry, another page or the tab closing.
- Only solo runs are scored this way; online matches are never ranked.

- Only improved scores write entries (no write for a worse run) — keeps cost proportional to personal bests.
- Flagged entries are stored with `flagged: true`, hidden from boards and listed in `/admin` for review (approve / reject / ban).
- In the first two weeks after a game launches, limits only flag and never reject. That is the
  calibration window: `maxPerSecond` comes from the 99.9th percentile of score per second × 1.5,
  `minDurationMs` from the shortest realistic run, and both can change in `games/{id}.scoring`
  without a deploy.

## 8. Season end

A scheduled function runs every Monday at 09:00 UTC:
1. Copies the final top 100 per game and scope into `leaderboards/{gameId}/seasons/{seasonKey}` (archive).
2. Grants season rewards: badges and XP for **#1**, **top 10**, **top 100** and **top 10%** (cosmetic only).
3. Sends opt-in notifications ("You finished #8 in Orb Surge this week").
4. Starts the new season (new key; the old entries stay readable through the archive and are deleted after 8 weeks).

## 9. Data model

| Path | Content |
|---|---|
| `leaderboards/{gameId}/boards/{boardKey}` | `boardKey` = `season` or `all`; `periodKey`, `top: [{ uid, username, avatarId, isGuest, level, characterId, score, achievedAt, continued }]` (100; `level` and `characterId` since slice 5.40), `updatedAt` |
| `leaderboards/{gameId}/boards/{boardKey}/entries/{uid}` | `score`, `achievedAt`, `country`, `sessionId`, `continued`, `flagged`, `periodKey` |
| `leaderboards/{gameId}/seasons/{seasonKey}` | Archived top 100 per scope + reward list |
| `…/boards/{season\|all}_{boardId}`, `…/seasons/{seasonKey}_{boardId}` | The same documents for a mode board other than the game's first (slice 5.62, [ADR 0032](../adr/0032-mode-boards.md)); the default board keeps the keys above |

- **Rank:** `entries.where('periodKey','==',k).where('score','>',mine).count()` (`<` for `asc`) + 1; country rank adds `where('country','==',c)`. Composite indexes declared in `firestore.indexes.json`.
- **Neighbors:** two small range queries around the player's score.
- Usernames/avatars in `top` are denormalized; a username change updates the player's rows through a function.

## 10. Multiplayer games

- `accumulate: true` boards count wins per week.
- A result counts only when both players report the same outcome; a mismatch flags the match.
- Elo ratings for 1v1 games (Tavla) are a later extension with their own board type (`metric: 'elo'`).

## 11. Acceptance criteria

- A score sent from the browser console without a valid session never appears on a board.
- A personal best updates the season board, the all-time board and the player's rank in one transaction.
- Viewing a board costs one document read (plus one count query for the player's rank).
- Turkish visitors see `12.450` and a Turkish score label; English visitors see `12,450`.
- At Monday 09:00 UTC the weekly board empties and last week's top 100 is visible in the archive.

## 12. Implementation status

Shipped in Phase 2 slice 2.1 ([plan](../plan/phase-2.md)):

- **Sessions (§7):** `startSession` runs on `GHA_SESSION_START`, sent at the start of every run, rather than on `GHA_READY`, which comes once per page load. `finishSession` runs on `GHA_END`. The token is random and only its hash is stored. Run length comes from the server clock.
- **Validation:**
  - Too short → rejected.
  - Over `maxScore` or `maxPerSecond` → rejected, or flagged while the game calibrates (14 days from the later of its launch and 2026-10-26).
  - Client/server duration mismatch or an outlier → flagged.
  - 60 session starts per player per game per hour.
  - Flagged runs are stored in `scoreFlags/{sessionId}` and never touch the boards.
- **Boards (§2, §4, §9):**
  - Weekly season and all-time boards, each with a cached top 100.
  - Entries hold accepted scores only (no `flagged` field on entries); entries no longer carry `country`.
  - Ranks come from `count()` queries with ties broken by the earlier `achievedAt`.
  - Season archives are written lazily on the first score of a new week and by `closeLeaderboardSeason`. Finished-season entries are then deleted, since the archive keeps the top 100.
- **Rows:** usernames, avatars and the guest flag are copied into the top list. They are refreshed by `reserveUsername` and `syncLeaderboardProfile`. Guest merge moves the guest's better scores, and account deletion and guest cleanup remove the rows.
- **UI (§5, §6):**
  - Game page panel: tabs, top 10, the player's own row with rank, countdown, guest note.
  - Full page: top 100 plus last week's top 10.
  - End-of-run rank in the player toolbar.
  - Locale-aware formatting.
- **Not yet:**
  - Country and friends scopes.
  - Neighbors ±2.
  - In-game overlay.
  - Season rewards and notifications (Phase 5).
  - `accumulate` boards (Phase 4).
  - `scoring.allowContinues`.
  - p99.9 outlier statistics (currently 3 × the all-time #1 once the board has 10 players).
  - Profile placements.
- **Review (slice 2.3):** flagged scores are approved, rejected or the player banned from `/admin`. An approved score keeps its original time. It joins the weekly board only when it was reached in the current season.
- **App Check (slice 2.4):** sessions record whether their App Check token was verified. Admins switch enforcement on in `/admin` once 95% of the last day's sessions are verified.
- **Server-synced bests (Phase 5 slice 5.13, [ADR 0017](../adr/0017-server-best-and-fresh-start.md)):**
  - The all-time entry (`leaderboards/{gameId}/boards/all/entries/{uid}.score`) is the player's best for every surface.
  - Games get it as `GHA_START.config.best` (protocol 2.4): a number, `null` for no score yet, or left out when unknown (Firebase off, the read failed or took over 1.5 s). Solo runs only.
  - `finishSession` adds `previous` (the board's best before the run, `null` for a first score) to each board of its `recorded` result. The game toolbar shows "Personal best!" only when `boards.all.improved` and `previous` is set.
  - Before a run the toolbar shows the entry live; the browser library is only the fallback.
  - The one-time **Reset progress** workflow backs up, then deletes every board, entry and season archive, with the play stats, progress, XP and levels, and score sessions. Pending score flags are not touched.
- **Rewarded-ad continue (Phase 3 slice 3.1, protocol 2.8):** a game that let the player continue once after a rewarded ad sends `continues: 1` in `GHA_END` (adapter 2.8.0). The bridge passes it to `finishSession({ ..., continues })`; anything other than `1` reads as `0`. The run stays one score session.
- **Practice runs (Phase 5 slice 5.15, [ADR 0018](../adr/0018-difficulty-easy-is-practice.md)):**
  - Games report the run's difficulty in `GHA_END` (protocol 2.6, `difficulty: 'easy' | 'normal'`; absent means Normal). Online matches are always Normal.
  - **Practice runs are not ranked.** An Easy run is sent as `finishSession({ ..., practice: true })`. It goes through the same validation (§7), counts in the play stats and earns reduced XP (5 per run, no bonuses, same daily caps), but never writes an entry, a top list or a season archive. The result is `{ status: 'practice', progress }`.
  - A flagged practice run earns nothing and is not added to `scoreFlags/` (approving it would rank an Easy score); its flags stay on the session, which records `practice: true`.
  - Boards, ranks and the server best in `GHA_START.config.best` (protocol 2.4) are therefore Normal-only.
  - The game toolbar shows "Easy mode: not ranked" after an Easy run, never a personal best, and keeps it out of the browser's local best.
- **Started, left and online play (Phase 5 slice 5.22, [ADR 0022](../adr/0022-started-abandoned-and-online-play.md)):**
  - `startSession` also counts `starts` in `users/{uid}/stats/{gameId}`.
  - A run left without `GHA_END` (a new `GHA_SESSION_START`, another page, a reload of the game, the tab closed) is reported with `abandonSession({ sessionId, token, durationMs })`; on `pagehide` as a `fetch` with `keepalive` and the ID and App Check tokens read ahead. The session closes as `abandoned` in the same transaction that adds `min(visible time, server time, 3 h)` to `abandonedSeconds`; no play, no board, no XP. A finish and an abandon can never both count.
  - `cleanupSessions` marks sessions still `open` after 6 hours `expired`; nothing is counted for them.
  - Online matches are counted by the table and room triggers as `onlinePlays` (per human seat) and the day's `onlineStarted`, once per match, never ranked. Their play time is not counted.
  - `playSeconds` stays the time of finished runs, so vote eligibility and the catalog ranking are unchanged.
- **Leaderboard polish (Phase 5 slice 5.40, [ADR 0013, amendment](../adr/0013-player-characters.md#amendment-2026-12-03-level-and-character-on-board-rows-slice-540)):**
  - **Rows carry the level and the character.** The functions copy `level` (from the profile's server-written `xp`) and `characterId` (a listed id or `null`) from `users/{uid}` into each row with the name and avatar: in `applyScore`, the guest merge and `syncLeaderboardProfile`. Board rows are the only place they are public; `users/{uid}` stays owner-only.
  - **Kept fresh.** A level-up in `finishSession` (ranked or practice) refreshes every row the player holds on every game (`refreshPlayerRows`), as does a guest merge; the web app calls `syncLeaderboardProfile` after an avatar or character change. A level rises at most 98 times per player, so this stays rare and bounded; a failed refresh is logged and the run stands.
  - **Old rows are not backfilled.** A row written before the slice has no `level` and no `characterId`: it shows no level tag and the avatar, until the player's next improved score, level-up or profile change rewrites it. The weekly boards renew every Monday anyway.
  - **UI.** Each row shows the player's character portrait (else the avatar) and a "Lv 12" / "Sv 12" tag. Ranks 1–3 get gold, silver and bronze in the game page panel, the full page and last week's list; the full page opens with a podium of the top three. A "Your standing" card under the board shows the player's rank, best score and the gap to the next rank up ("3,211 points to #11"; "faster" / "lower" for lower-is-better games), "You hold first place!" at the top, or a nudge to play when they have no score there. The gap comes from the cached top list; a player beyond it costs one extra query for the nearest better score (index `periodKey` + `score` descending added for lower-is-better games). Pure logic: `apps/web/lib/leaderboard/standing.ts`.
- **Mode boards (Phase 5 slice 5.62, [ADR 0032](../adr/0032-mode-boards.md), protocol 2.9):**
  - **Manifest.** Optional `boards`: 2–4 `{ id, title: { en, tr? } }` in display order, ids `[a-z0-9-]{1,24}` and unique; the first is the default board. All boards share the game's `scoring`. Games without `boards` are unchanged.
  - **Protocol.** `GHA_END` carries `board?: string` (adapter 2.9.0, `endGame({ ..., board })`); the bridge keeps a well-formed id and the game page resolves it against the catalog (`resolveModeBoard`): missing, unknown or the first board's id → the default board. `finishSession({ ..., board? })` refuses a malformed id (`board`) and resolves it again on the server. `GHA_START` carries `config.bests` (every board's best by id, `null` for none) beside `best` (the default board's) for games with boards.
  - **Storage.** The default board keeps `boards/season`, `boards/all` and `seasons/{seasonKey}` (no migration); another board `m` uses `boards/season_m`, `boards/all_m` (with `entries/{uid}`) and `seasons/{seasonKey}_m`. Weekly close, guest merge, name and level sync, account deletion, ban and the progress reset cover every board. The rules allow reading only those ids.
  - **Sessions and review.** The session and a flagged run's `scoreFlags/` document record the board; approval writes that board, and a board the game no longer lists is rejected (`board-gone`). The outlier check uses the run's own board's #1. The recorded result names the board (`board`).
  - **What counts.** Play stats, play time and per-run XP: every run. Board-based XP bonuses and achievements (personal best, weekly top 10, champion), the toolbar's "Personal best!" and rank: the run's own board (a mode board's rank says its name). The toolbar's best before a run, `GHA_START.best` and the browser's local best: the default board. Practice runs: no board.
  - **UI.** The game page panel and the full leaderboard page show one button per board (localized titles) above the weekly / all-time tabs; last week's list follows the chosen board; `GHA_OPEN_LEADERBOARD` after a mode-board run selects that board.
- **Progress scores (Phase 5 slice 5.72, [ADR 0036](../adr/0036-progress-scores.md), §7.1):**
  - **Manifest.** `scoring.submit: 'end' | 'progress'`, default `'end'`; a progress score is
    `order: 'desc'` and never `accumulate`. No protocol change: `GHA_SCORE` is already part of it.
  - **Game page.** A progress game's solo run keeps its last valid `GHA_SCORE` (finite, not
    negative). Where a run used to be abandoned (a new `GHA_SESSION_START`, Replay, Retry,
    `GHA_END` without a score, leaving the page, `pagehide`), `Run.leave` finishes it with that
    score, or abandons it when none came.
    - On `pagehide` the finish goes out as a `keepalive` request.
    - Nothing shows over the game; the toolbar's last score and best follow.
    - A run is finished or abandoned once.
  - **Server.** `finishSession` limits the gain over the player's all-time entry on the run's
    board (`max(0, score − previousBest) / seconds ≤ maxPerSecond`; a first score whole). The
    other checks are unchanged. The session records `submit: 'progress'` and `previousBest`.
  - **Tests.** The emulator-only `progressfixture` game (at most 10 points per second).
