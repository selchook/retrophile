# ADR 0013 — Player characters

- Status: Accepted (2026-10-29); amended 2026-11-04 (five characters, slice 5.1b, see the
  [amendment](#amendment-2026-11-04-five-characters-slice-51b)) and 2026-12-03 (level and
  character on board rows, slice 5.40, see the
  [amendment](#amendment-2026-12-03-level-and-character-on-board-rows-slice-540))
- Related: [ADR 0002](0002-iframe-game-sdk.md) (iframe game SDK),
  [ADR 0010](0010-online-matches.md) (online matches), [ADR 0011](0011-studio-and-platform.md)
  (studio and platform), [Accounts spec](../specs/accounts.md),
  [Multiplayer spec](../specs/multiplayer.md), [Phase 5 plan](../plan/phase-5.md)

## Context
The owner asked for ten characters that players pick in their profile settings. Games that have a
hero, such as Jetpack Rush, should then play with the chosen character instead of their own. Games
run in sandboxed iframes on another origin and never read the profile, so the choice has to reach
them through the GHA protocol. The games are made in the studio (`selchook/retrophile-games`), which
builds the game side against the same contract.

## Decision
- **Five character ids are the contract** (ten until the amendment below), in display order:
  `adventurer` (the default), `explorer`, `rookie`, `soldier`, `zombie`. The art is Kenney CC0
  (Platformer Characters 1), so the platform's previews (`apps/web/public/characters/<id>.png`)
  and the games' sprites show the same figures.
  - The list lives in `packages/shared/src/characters.ts` (`CHARACTER_IDS`,
    `DEFAULT_CHARACTER`, `isCharacterId`).
  - `firebase/firestore.rules` and `firebase/database.rules.json` repeat it.
  - Adding a character means adding it in all three places and in the studio; an id is never
    renamed or reused. Retired ids are kept in `RETIRED_CHARACTER_IDS` so they are not reused.
- **Protocol 2.2** (adapter 2.2.0, still `protocol: 2`; the fields are optional, so older games
  ignore them):
  - `GHA_START.config.character`: the player's chosen id. Left out when the player has not chosen
    one; games then use their own default.
  - `GHA_START.config.peerCharacter`: in an online match, the other player's chosen id (left out
    when they have none). The adapter exposes it as `multiplayer.peerCharacter` (`''` when unknown).
  - The platform only sends ids from the list, so games can map an id to a sprite without further
    checks. Games without a matching hero ignore both fields.
- **Storage:**
  - The choice is `characterId` on `users/{uid}`. The owner (guests included) may set it to one of
    the listed ids or remove it; nothing else is accepted.
  - In an online room, each seat carries its character next to its name (`hostCharacter`,
    `guestCharacter` in `rooms/{code}`). Only that seat's player may set or remove it, and only to
    one of the listed ids. The other player's game gets it from there, so neither player reads the
    other's profile.
- **All characters are free** and unlocked for every player, guests included.

## Consequences
- A player's choice follows the account to every device and into every game that supports it,
  solo and online, without the game knowing anything about accounts.
- At first only games whose art matches the Kenney figures use the characters. The studio adds
  support game by game; the platform needs no change for that.
- The id list is shared by three files and two repositories. The shared unit test pins the list
  and its order, and the rules tests cover every id, so a change in one place without the others
  fails CI.
- **Later:** characters could be unlocked through XP, levels or achievements (Phase 5). That would
  add an unlock list on the profile (written by Cloud Functions only) and a rules check that
  `characterId` is unlocked; the ids and the protocol stay as they are.

## Amendment (2026-11-04): five characters (slice 5.1b)
**Context.** The games now show each character's own Kenney poses (kick, hang, cheer, ...) instead
of drawing extra limbs on top of a standing figure. Only the human figures of Platformer
Characters 1 have those poses; the Platformer Pack Redux aliens have no kick or hang pose. The
owner decided to remove the aliens, and the studio has already dropped them.

**Decision.**
- The list is `adventurer`, `explorer`, `rookie`, `soldier`, `zombie`, in that order, and
  `adventurer` is the default (`DEFAULT_CHARACTER`). The five alien ids (`alien-green`,
  `alien-blue`, `alien-pink`, `alien-yellow`, `alien-beige`) are retired and never reused.
- The protocol does not change. The platform only sends listed ids; a game that receives an
  unknown id falls back to `adventurer`.
- **Existing data is not migrated.** Some profiles (`users/{uid}.characterId`) and rooms
  (`hostCharacter`, `guestCharacter`) still hold an alien id. Every reader goes through
  `readCharacterId` / `isCharacterId`, so such a value means "not chosen": the profile marks
  `adventurer`, and `GHA_START` leaves `character` / `peerCharacter` out.
- The rules accept only the five ids as a new value, but they must not lock such a record:
  - Firestore checks `characterId` only when a write changes it. A profile holding an alien id can
    still update its language, theme or `isGuest` (the Google link), and can overwrite the old
    value with a listed id or remove it.
  - The Realtime Database accepts an unchanged seat character as it is. The other seat can still
    be claimed, and the seat's own player can replace the old value with a listed id.

**Consequences.** Players who had picked an alien play as the default until they pick again; the
profile shows `adventurer` selected and the "no character chosen" line. Nothing else changes.

## Amendment (2026-12-03): level and character on board rows (slice 5.40)
**Context.** The owner asked for every leaderboard row to show the player's level (ADR 0016) and
their chosen character next to the name. Both live on `users/{uid}`, which only its owner (and
admins) may read; boards are public. Rows already carry a copy of the name, avatar and guest flag,
made by the functions (`PlayerCard`).

**Decision.**
- **Public only through board rows.** The functions copy `level` and `characterId` into each row
  of `leaderboards/{gameId}/boards/{board}.top` (and from there into season archives), next to the
  name and avatar. `users/{uid}` stays owner-only; no rule changes. The level comes from the
  profile's server-written `xp` (`levelForXp`), the character through `readCharacterId`, so a
  retired or malformed id is copied as `null`. Players cannot write either onto a row.
- **When rows are written.**
  - With every improved score (`applyScore`), the guest merge (`moveScores`) and
    `syncLeaderboardProfile`, which the web app now also calls after a character change.
  - **On a level-up**, `finishSession` (ranked or practice) refreshes every row the player holds on
    every game (`refreshPlayerRows`), and so does a guest merge, whose merged XP may raise the level.
    Without it, rows on the player's other games would show the old level until their next best
    there, and the row just written would show the level from before the run. A level rises at
    most 98 times per player and costs one batched read of the player's entries plus one
    transaction per board they are on, so the cost stays rare and bounded. XP gains without a
    level-up rewrite nothing. A failed refresh is logged; the run's result stands.
- **No backfill.** Rows written before the slice have neither field. Readers treat a missing or
  bad value as "none" (`rowLevel`, `rowCharacter` in `packages/shared/src/leaderboard.ts`): no level
  tag, and the avatar instead of a portrait. Each row fills in at the player's next improved score,
  level-up or profile change, and the weekly boards start empty every Monday.

**Consequences.** Anyone can see a ranked player's level and character on the boards they are on,
as they already see the name and avatar; a player with no ranked score shows neither anywhere.
Level-ups cost a few more writes per player, bounded by the level cap.
