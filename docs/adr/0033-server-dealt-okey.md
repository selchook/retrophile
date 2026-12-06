# ADR 0033 — Server-dealt Okey: the platform referees online tables

- Status: Accepted (2026-12-06)
- Related: [ADR 0015](0015-tables-for-four-with-bots.md) (tables for four with bots),
  [ADR 0019](0019-table-lobby-presence-invites.md) (lobby; "Next: ranked online Okey with
  server-side dealing"), [ADR 0020](0020-quick-play-settings-host-handover.md) (table settings,
  host hand-over), [ADR 0011](0011-studio-and-platform.md) (studio and platform),
  [Multiplayer spec §7a](../specs/multiplayer.md#7a-tables-for-up-to-four-protocol-23),
  [Phase 5 plan, slice 5.63](../plan/phase-5.md#563-server-dealt-okey-the-referee-engine--code)

## Context
An online Okey table today is run by its host's browser. Every seat derives the same deal from a
shared seed (`seed + hand × 7919`, mulberry32), the moves travel through the table's move relay
(`tableMoves/{code}`), and each browser applies them to its own copy of the table. The host's
browser also plays the bots.

That works for friends, but it cannot be trusted:
- every browser holds the seed, so anyone who opens the developer tools (or reads the game's
  memory) knows every rack and the order of the centre pile;
- the bots' racks are in the host's browser, and the host decides their moves;
- a move is checked only by the other browsers, each on its own, so a modified client can claim a
  finish it does not have and the others can only disagree.

For this reason online table rounds are not ranked (ADR 0015), and ADR 0019 left "ranked online
Okey with server-side dealing" as the next step. The owner asked to start it.

## Decision
1. **The server holds the table.** A Cloud Function (the referee) creates the match, keeps the
   secret seed, every rack and the order of the pile, and is the only writer of the game state.
   Players send moves (`draw`, `take`, `discard <tile>`, `finish <tile>`); the referee checks each
   against the table (the right seat, the right half of the turn, a tile from that seat's own
   rack, a real finish) and applies it, or refuses it with a reason.
2. **Two views, never the whole table.** Clients read a public view (indicator, okey, discards,
   rack and pile counts, scores, the hand's log, whose turn, the timer start, the winner's rack
   once a hand is won) and only their own rack. A draw from the centre pile appears in the public
   log without its tile. No client ever sees the seed, another seat's rack, or the pile.
3. **The referee plays the bots and away seats.** Bot seats, and seats whose player has left or
   is away, are played on the server at full strength right after the move that hands them the
   turn, so their racks stay secret too. Moves it plays for an away player are marked `auto` in
   the log.
4. **Timeouts are claimed, not scheduled.** The table's `turnSeconds` (15 / 30 / 60) still
   applies. Once a turn is past its clock and a grace of 5 s (`OKEY_TIMEOUT_GRACE_MS`), anyone at
   the table may ask the referee to play it; the referee checks the time with its own clock and
   plays the rest of that turn for the seat (draw, then finish or throw). No scheduled job per
   turn.
5. **One copy of the rules.** The rules move to `packages/shared/src/okey/rules.ts` and become the
   original: the referee runs them, and the studio's Okey (`games/okey/logic.ts`) will be a
   verbatim copy for solo play, as the platform adapter is today. The referee engine
   (`packages/shared/src/okey/referee.ts`) is pure and deterministic apart from the bots' random
   source, which the caller passes, so the function can run it inside a database transaction and
   the tests can replay whole matches. Neither file is exported from the package index; the
   functions import them by path like the other shared code they use.
6. **The deal and the scoring do not change.** The same tiles, deal, finishing rules (a normal
   finish, seven pairs, the okey as a joker, the spare okey thrown for double points) and hand
   points as the studio's game today, so a solo game and an online table play alike.
7. **Slices.** The work ships in four slices, each behind the previous one:
   - **A (5.63):** the rules and the referee engine with tests, this ADR and the docs. No
     behaviour changes.
   - **B:** Realtime Database paths (`tableGame/{code}`: public view; `tableHands/{code}/{seat}`:
     readable only by the uid in that seat; the secret state where no client can read it), the
     rules with emulator tests, and the callable that runs the referee in a transaction.
     *As built (slice 5.64):* one node per table, `tableReferee/{code}`, holds `state` (never
     readable), `view` (seated players) and `racks/{seat}` (that seat's player), so a single
     transaction changes all three; the callable is `tableAct`.
   - **C:** protocol 2.10: new `GHA_*` messages so a game can receive the public view and its rack
     and send moves through the platform; the adapter, the bridge and the table page, behind a
     flag.
     *As built (slice 5.65):* `config.table.referee: 'okey'`, `GHA_REFEREE_ACT { id, act, move?,
     hand? }` answered by `GHA_REFEREE_RESULT { id, ok, reason?, rev? }`, and
     `GHA_REFEREE_STATE { view, viewRev, rack, rackRev, seat }`, behind
     `NEXT_PUBLIC_OKEY_REFEREE`. Besides the game, the table page itself claims overdue turns
     (§4), staggered by seat and cancelled by any change of the view. `start` also deals the next
     match once a match is `done`; the node remembers the table's `createdAt`, so a match left
     from an earlier table with the same code counts as none (a table plays one session: it never
     goes back to `open`).
   - **D:** the studio's Okey becomes a thin client for online tables (it draws what the referee
     sends), copies the rules file and the 2.10 adapter.
   Ranking online Okey (a leaderboard or rating for table results) is a separate decision once D
   has shipped.

## Consequences
- Online Okey can no longer be read or steered from a browser: the deal, the bots and every move
  are the server's. That is what makes ranked tables possible later.
- Each move costs one callable invocation and one transaction (about 60–120 per hand at a full
  table). That is well inside the free tier for the expected number of tables; the function is
  rate-limited per player like the others.
- A move now takes a round trip to `europe-west1` instead of going peer to peer. Okey is turn
  based, so a few hundred milliseconds are acceptable; the game shows the move at once and the
  referee's answer confirms it.
- The studio's game keeps its local engine for solo play, so the rules must stay one file copied
  from the platform; a CI check like the adapter's can compare them (slice D).
- Other table games keep the current host-run model until they need the same guarantees.

## Alternatives considered
- **Commit–reveal dealing between browsers** (each seat commits to a secret, the deal is derived
  from all of them): hides the pile from a single player, but every rack must still be known to
  someone, bots still need a trusted player, and moves still have no single referee.
- **Server deals, browsers referee:** the server would hand each seat its rack and the next tile
  on a draw, but finishes and discards would still be checked by peers, so a modified client could
  still cheat on the claim.
- **A scheduled job for turn timeouts:** reliable but costly (one job per turn) and slower than a
  claim by the players who are waiting anyway.
