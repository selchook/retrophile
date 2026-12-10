# ADR 0036 — Progress scores: endless games are scored when the player leaves

- Status: Accepted (2026-12-10)
- Related: [ADR 0002](0002-iframe-game-sdk.md) (game protocol), [ADR 0006](0006-score-sessions.md)
  (score sessions), [ADR 0017](0017-server-best-and-fresh-start.md) (server-synced bests),
  [ADR 0022](0022-started-abandoned-and-online-play.md) (abandoned runs),
  [ADR 0032](0032-mode-boards.md) (mode boards),
  [Leaderboards spec](../specs/leaderboards.md),
  [Phase 5 plan, slice 5.72](../plan/phase-5.md#572-scores-for-endless-games-kept-when-the-player-leaves--code)

## Context
The platform records a score only on `GHA_END`. A run left without it goes to `abandonSession`,
which counts its time and never a score (ADR 0022). Some studio games never end. The first is
Clover Farm, an endless farm tycoon: its score, the Farm Value, only ever rises and is kept across
visits in the game's own save. To get that score onto the leaderboard today, the game has to make
the player press "end the day" so it can send `GHA_END`. The owner wants that button gone, so the
platform must record the score of such a game when the player leaves.

Two things make this different from an ordinary run:
- There is no end. The player leaves by going back to the game's menu (a new
  `GHA_SESSION_START`), pressing Replay, going to another page or closing the tab.
- The score is a running total over many visits. One visit adds only part of it, so the
  `maxPerSecond` check (`score / duration`) would reject every returning player's score.

## Decision
1. **Manifest.** `scoring.submit: 'end' | 'progress'`, optional, default `'end'`
   (`scoringSchema` in `packages/shared/src/manifest.ts`). Every existing game is unchanged.
   `'progress'` means:
   - the game reports its running score with `GHA_SCORE { score }` (the adapter's existing
     `submitScore()`) whenever the score changes;
   - a solo run the player leaves without `GHA_END` is finished with the last score the game
     reported in that run.
   A progress score must rank high to low (`order: 'desc'`) and cannot `accumulate`; the schema
   refuses both combinations. Progress runs go to the game's default board (`GHA_SCORE` names no
   board), and they are never practice (`GHA_SCORE` carries no difficulty).
2. **No protocol change.** `GHA_SCORE` is already part of the protocol (v1-compatible) and the bridge already
   validates it (a finite number within ±10¹²). The adapter stays at 2.10.0, so the studio's
   vendored copy needs no update. The mode is in the catalog, which the server trusts, not in a
   message from the game.
3. **Game page.** For a `'progress'` game in a solo run (never an online match), the open run
   keeps the last valid `GHA_SCORE` (finite, not negative, reported before the run closed). The
   run is left in the same places as before: a new `GHA_SESSION_START`, Replay (the cover's Play),
   the slow-load Retry, unmounting the page, `pagehide` and `GHA_END` without a score. At each of
   these, `Run.leave()` (`apps/web/lib/leaderboard/session.ts`) does one of two things:
   - With a reported score, it **finishes** the run through `finishSession`, with that score,
     `continues: 0` and no board or practice flag.
   - Without one, it **abandons** the run as before.
   On `pagehide` both go out as a `keepalive` `fetch` with the headers read ahead of time, as in
   slice 5.22. A run is closed once: `finish` and `leave` share the `closed` flag on the client,
   and the server's session transaction only passes an `open` session. `GHA_END` with a score
   finishes the run normally.
   A run finished on leaving shows nothing over the game (no XP notes, no rank note). Only the
   toolbar's last score and personal best change, and the header's level chip when XP arrives.
   On a page exit nobody is left to read the answer.
4. **Server judging (`judgeRun`).** For a progress game, the speed limit applies to the gain:
   `gain = max(0, score − previousBest)`, where `previousBest` is the player's all-time entry on
   the run's board before the run, and `gain / max(serverSeconds, 1) ≤ maxPerSecond`. A first
   score has no previous best, so the whole score is judged. A visit that reports less than the
   best adds nothing and passes; this happens with another device's save, because the save lives
   in the game. Its score is recorded and changes no board. The other checks are unchanged:
   - `maxScore` applies to the score itself;
   - client and server durations must match, or the run is flagged;
   - a score over 3 × the board's #1 is flagged as an outlier;
   - during the calibration window limits flag instead of reject;
   - flagged scores wait in `scoreFlags`.
   The closed session stores `submit: 'progress'` and the `previousBest` it was judged against,
   for audits and flag reviews.
5. **`minDurationMs`** keeps its meaning: a visit shorter than that (by the server clock) is
   rejected `too-short`. Nothing is lost by this. The game still holds the total, and the next
   visit's score includes what the short visit added. The limit also stops a quick
   open-and-close loop from earning per-run XP, as it does for other games.

## What the studio emits
A progress game's `scoring` in `ayvago.json` and the generated `arcade-catalog.ts`:

```ts
scoring: {
  metric: 'points',
  order: 'desc',
  format: 'number',
  label: { en: 'Farm Value', tr: 'Çiftlik Değeri' },
  minDurationMs: 3000,
  maxPerSecond: 1000,   // the most the running total can rise per second of play
  maxScore: 10000000,
  submit: 'progress',
}
```

The game calls `gameplayStart()` when play starts, and `submitScore(total)` once at that point
and again every time the total changes. It does not call `endGame()` to save its score. It may
still end a run with `endGame()` when it has a real end, and the run is finished normally then.

## Alternatives rejected
- **The game ends and restarts sessions on its own** (a silent `GHA_END` followed by
  `GHA_SESSION_START`, every few minutes or when the game's page hides). Rejected for four
  reasons:
  - Every slice would count as a finished play: plays, XP per run, the vote prompt, the
    interstitial after a finished run and the result notes over the game.
  - The game cannot tell when the platform page goes away.
  - A callable started in the iframe's `pagehide` does not survive the page.
  - Every endless game would need its own timing logic.
- **A periodic checkpoint callable** (for example `checkpointSession` every N minutes, updating
  the board in place). Rejected because it costs more:
  - more function calls and Firestore writes for every open run;
  - another callable to rate-limit and secure;
  - boards that move during a visit for little gain.
  A score that only rises is not lost by waiting for the leave: the next visit carries it.
  Checkpoints can still be added later if tabs killed in the background turn out to drop too
  many visits.
- **A score on `abandonSession`.** Rejected because `abandonSession` is time-only by design
  (ADR 0022). `finishSession` already holds every check, the flags, XP and the board writes, so
  one path judges every score.
- **Judging the running total as it is** (`score / duration ≤ maxPerSecond`). Rejected because
  a total built over many visits fails this check as soon as it is larger than one visit can
  earn, so every returning player would be rejected. Raising `maxPerSecond` until it passed
  would turn the check off.
- **A server-kept total** (the server adds each visit's gain). Rejected because the game owns
  its save and the platform never sees it, so the score the game shows would drift away from
  the board.
- **Finishing the run when the page is hidden** (`visibilitychange`). Rejected because a
  player switching apps on a phone comes back to the same run. The game is paused while hidden,
  and only `pagehide` means the page is going away.

## Consequences
- An endless game needs no "end the day" button: leaving is enough.
- Some visits are not recorded:
  - a tab the browser kills in the background without `pagehide`;
  - a page exit before the session was registered.
  These sessions expire through `cleanupSessions`. The next visit's running total includes the
  missed gain, so the board catches up then.
- A player whose save already holds a large total, but who has no board entry yet, is judged on
  that whole total on their first visit. This only matters for a game that kept scores before it
  reported them. During the game's calibration window such a score is flagged, not rejected.
  Clover Farm's earlier "end the day" runs already put players' farm values on the board, so
  their gain is measured from there.
- `submit` reaches the platform through the catalog sync once the studio sends it. Until then,
  Clover Farm keeps the `'end'` behaviour.
