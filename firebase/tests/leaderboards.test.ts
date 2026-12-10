import { Timestamp } from 'firebase/firestore';
import { beforeAll, describe, expect, it } from 'vitest';
import { previousSeasonKey, SEED_GAMES, seasonKey } from '@ayvago/shared';
import { closeSeasons } from '../functions/src/leaderboards';
import { judgeRun, SESSIONS_PER_HOUR } from '../functions/src/sessions';
import type { LeaderboardGame } from '../functions/src/games';
import {
  age,
  FIXTURE,
  guest,
  outcome,
  play,
  read,
  type Player,
  registered,
  start,
  useEmulators,
  write,
} from './helpers';

useEmulators();

// The local fixture game (scoring: min 5 s, max 1000 points per second) is live in the emulator.
const GAME = FIXTURE;
const SEASON = `leaderboards/${GAME}/boards/season`;
const ALL = `leaderboards/${GAME}/boards/all`;

beforeAll(() => {
  // Lets closeSeasons(), called in this process, see the emulator-only fixture game too.
  process.env.FUNCTIONS_EMULATOR = 'true';
});

type Row = { uid: string; username: string; score: number };
const top = async (path: string) => ((await read(path))?.top ?? []) as Row[];

describe('startSession', () => {
  it('needs a signed-in player and a live game', async () => {
    const player = await guest();
    expect(await outcome(start(player, 'nosuchgame'))).toBe('unknown-game');
    // Coming-soon games do not take scores yet.
    expect(await outcome(start(player, 'numbercracker'))).toBe('unknown-game');
    const session = await start(player);
    expect(session.sessionId).toMatch(/^[A-Za-z0-9]{20}$/);
    const stored = await read(`sessions/${session.sessionId}`);
    expect(stored).toMatchObject({ uid: player.uid, gameId: GAME, status: 'open' });
    // Only a hash of the token is stored.
    expect(JSON.stringify(stored)).not.toContain(session.token);
  });

  it('limits how many runs a player starts per hour', async () => {
    const player = await guest();
    for (let i = 0; i < SESSIONS_PER_HOUR; i++) {
      await write(`sessions/seed${i}`, {
        uid: player.uid,
        gameId: GAME,
        startedAt: Timestamp.fromMillis(Date.now() - 1000),
      });
    }
    expect(await outcome(start(player))).toBe('rate-limited');
  });
});

describe('finishSession', () => {
  it('puts a validated score on the weekly and all-time boards', async () => {
    const player = await guest({ username: 'PixelFox4821', avatarId: 'fox-blue' });
    const result = await play(player, 5000);
    expect(result).toEqual({
      status: 'recorded',
      boards: {
        season: { improved: true, best: 5000, previous: null, rank: 1, previousRank: null },
        all: { improved: true, best: 5000, previous: null, rank: 1, previousRank: null },
      },
      // First play (+20), a 60 s run (+10), into the weekly top 10 (+50) and three achievements
      // (first-run, top-10, champion: +30 each).
      progress: {
        xpGained: 170,
        xp: 170,
        level: 2,
        levelUp: true,
        unlocked: ['first-run', 'top-10', 'champion'],
      },
    });
    for (const path of [SEASON, ALL]) {
      expect(await top(path)).toEqual([
        expect.objectContaining({
          uid: player.uid,
          username: 'PixelFox4821',
          avatarId: 'fox-blue',
          isGuest: true,
          score: 5000,
          continued: false,
          // The run's level-up (to 2) reached the rows it wrote; no character chosen.
          level: 2,
          characterId: null,
        }),
      ]);
    }
    expect(await read(SEASON)).toMatchObject({ periodKey: seasonKey(Date.now()), order: 'desc' });
    expect(await read(`${SEASON}/entries/${player.uid}`)).toMatchObject({ score: 5000 });
  });

  it('keeps the best score and ranks players', async () => {
    const ayla = await guest({ username: 'Ayla' });
    const bora = await guest({ username: 'Bora' });
    await play(ayla, 5000);
    const worse = await play(ayla, 1000);
    expect(worse).toMatchObject({
      boards: { season: { improved: false, best: 5000, previous: 5000, rank: 1 } },
    });

    const second = await play(bora, 3000);
    expect(second).toMatchObject({ boards: { all: { rank: 2 } } });
    const first = await play(bora, 9000);
    // `previous` tells the game player this beat an earlier best (a personal best, slice 5.13).
    expect(first).toMatchObject({
      boards: { all: { improved: true, best: 9000, previous: 3000, rank: 1, previousRank: 2 } },
    });
    expect((await top(ALL)).map((row) => [row.username, row.score])).toEqual([
      ['Bora', 9000],
      ['Ayla', 5000],
    ]);
  });

  it('never accepts a score without a valid, open session of the caller', async () => {
    const player = await guest();
    const other = await guest();
    const finish = (data: Record<string, unknown>) =>
      outcome(player.call('finishSession', { score: 999, durationMs: 60_000, ...data }));

    expect(await finish({ sessionId: 'forged', token: 'x' })).toBe('no-session');
    const session = await start(player);
    await age(session, 60_000);
    expect(await finish({ sessionId: session.sessionId, token: 'wrong' })).toBe('bad-token');
    const theirs = await start(other);
    expect(await finish(theirs)).toBe('not-yours');
    expect(await finish(session)).toBe('ok');
    expect(await finish(session)).toBe('closed');
    expect(await top(ALL)).toHaveLength(1);
  });

  it('rejects runs shorter than the game allows', async () => {
    const player = await guest();
    expect(await play(player, 10, 2)).toEqual({ status: 'rejected', reason: 'too-short' });
    expect(await read(ALL)).toBeUndefined();
  });

  it('holds suspicious scores for review instead of showing them', async () => {
    const player = await guest();
    // The client claims a far longer run than the server saw (does not depend on calibration).
    const session = await start(player);
    await age(session, 10_000);
    const result = await player.call('finishSession', {
      ...session,
      score: 5_000,
      durationMs: 200_000,
    });
    expect(result).toEqual({ status: 'flagged' });
    expect(await read(`scoreFlags/${session.sessionId}`)).toMatchObject({
      uid: player.uid,
      gameId: GAME,
      score: 5_000,
      reasons: ['duration-mismatch'],
      status: 'pending',
    });
    expect(await read(ALL)).toBeUndefined();
    expect(await read(`sessions/${session.sessionId}`)).toMatchObject({ status: 'flagged' });
  });

  it('archives last week when the first score of a new season arrives', async () => {
    const old = previousSeasonKey(Date.now());
    const oldRow = {
      uid: 'x',
      username: 'Champ',
      avatarId: null,
      isGuest: false,
      score: 1,
      achievedAt: 1,
      continued: false,
    };
    await write(SEASON, { periodKey: old, order: 'desc', top: [oldRow] });
    const player = await guest();
    await play(player, 700);
    expect(await read(`leaderboards/${GAME}/seasons/${old}`)).toMatchObject({
      periodKey: old,
      top: [oldRow],
    });
    expect((await top(SEASON)).map((row) => row.score)).toEqual([700]);
  });
});

describe('progress', () => {
  const PROGRESS = (uid: string) => `users/${uid}/progress/summary`;

  it('is awarded with an accepted score and mirrored onto the profile', async () => {
    const player = await guest();
    await play(player, 500);
    // Not the first play, no new best, already in the top 10: only the run XP.
    const second = await play(player, 100);
    expect(second).toMatchObject({
      status: 'recorded',
      progress: { xpGained: 10, xp: 180, level: 2, levelUp: false, unlocked: [] },
    });
    const stored = await read(PROGRESS(player.uid));
    expect(stored).toMatchObject({
      xp: 180,
      level: 2,
      runs: 2,
      games: [GAME],
      categories: ['casual'],
      bests: 0,
      playSeconds: 120,
      top10: true,
      champion: true,
      xpToday: 90,
      xpGameToday: { [GAME]: 90 },
    });
    expect(Object.keys(stored?.achievements as object).sort()).toEqual([
      'champion',
      'first-run',
      'top-10',
    ]);
    expect((stored?.achievements as Record<string, unknown>)['first-run']).toBeInstanceOf(
      Timestamp,
    );
    expect(await read(`users/${player.uid}`)).toMatchObject({ xp: 180, level: 2 });

    // A beaten personal best earns its bonus; a run under 20 s earns no run XP.
    const best = await play(player, 900, 10);
    expect(best).toMatchObject({ progress: { xpGained: 25, xp: 205 } });
    expect(await read(PROGRESS(player.uid))).toMatchObject({ bests: 1, runs: 3 });
  });

  it('gives a bonus for entering the weekly top 10, once', async () => {
    const rivals = Array.from({ length: 10 }, (_, i) => ({ uid: `rival${i}` }));
    for (const [i, rival] of rivals.entries()) {
      await write(`${SEASON}/entries/${rival.uid}`, {
        score: 1000 + i,
        periodKey: seasonKey(Date.now()),
        achievedAt: Timestamp.now(),
      });
    }
    await write(SEASON, {
      periodKey: seasonKey(Date.now()),
      order: 'desc',
      top: rivals.map((rival, i) => ({
        uid: rival.uid,
        username: 'Rival',
        avatarId: null,
        isGuest: true,
        score: 1000 + i,
        achievedAt: 1,
        continued: false,
      })),
    });
    const player = await guest();
    // 11th: first play and run only.
    expect(await play(player, 500)).toMatchObject({
      progress: { xpGained: 30 + 30, unlocked: ['first-run'] },
    });
    // Into the top 10 with a new best: run, best and top 10 bonuses, plus the top-10 achievement.
    expect(await play(player, 1005)).toMatchObject({
      progress: { xpGained: 10 + 25 + 50 + 30, unlocked: ['top-10'] },
    });
    // Climbing inside the top 10 earns no second top 10 bonus.
    expect(await play(player, 1007)).toMatchObject({
      progress: { xpGained: 10 + 25, unlocked: [] },
    });
  });

  it('is not awarded for flagged or rejected runs', async () => {
    const player = await guest();
    expect(await play(player, 10, 2)).toEqual({ status: 'rejected', reason: 'too-short' });
    const session = await start(player);
    await age(session, 10_000);
    await player.call('finishSession', { ...session, score: 5_000, durationMs: 200_000 });
    expect(await read(PROGRESS(player.uid))).toBeUndefined();
    expect((await read(`users/${player.uid}`))?.xp).toBeUndefined();
  });

  it("joins the account's when a guest is merged", async () => {
    const ayla = await registered('ayla@example.com', { username: 'Ayla' });
    await play(ayla, 300);
    const player = await guest({ username: 'GuestFox' });
    await play(player, 800);
    const accountXp = (await read(PROGRESS(ayla.uid)))?.xp as number;
    const guestXp = (await read(PROGRESS(player.uid)))?.xp as number;
    const guestIdToken = await player.user.getIdToken();
    await ayla.call('mergeGuestAccount', { guestIdToken });

    const merged = await read(PROGRESS(ayla.uid));
    expect(merged).toMatchObject({
      xp: accountXp + guestXp,
      runs: 2,
      games: [GAME],
      playSeconds: 120,
      top10: true,
      champion: true,
    });
    expect(await read(`users/${ayla.uid}`)).toMatchObject({ xp: accountXp + guestXp });
    expect(await read(PROGRESS(player.uid))).toBeUndefined();
  });

  it('is deleted with the account', async () => {
    const ayla = await registered('ayla@example.com');
    await play(ayla, 400);
    expect(await read(PROGRESS(ayla.uid))).toBeDefined();
    await ayla.call('deleteMyData', {});
    expect(await read(PROGRESS(ayla.uid))).toBeUndefined();
  });
});

describe('practice runs (difficulty Easy)', () => {
  const PROGRESS = (uid: string) => `users/${uid}/progress/summary`;
  const practice = { practice: true };

  it('write no leaderboard entry but count as plays and earn 5 XP', async () => {
    const player = await guest();
    const result = await play(player, 5000, 60, practice);
    // 5 XP for the run (no first-play or top 10 bonus) plus first-run (+30).
    expect(result).toEqual({
      status: 'practice',
      progress: { xpGained: 35, xp: 35, level: 1, levelUp: false, unlocked: ['first-run'] },
    });
    expect(await read(ALL)).toBeUndefined();
    expect(await read(SEASON)).toBeUndefined();
    expect(await read(`${ALL}/entries/${player.uid}`)).toBeUndefined();
    expect(await read(`users/${player.uid}/stats/${GAME}`)).toMatchObject({
      plays: 1,
      playSeconds: 60,
    });
    expect(await read(PROGRESS(player.uid))).toMatchObject({
      xp: 35,
      runs: 1,
      games: [GAME],
      bests: 0,
      playSeconds: 60,
      top10: false,
      champion: false,
      xpGameToday: { [GAME]: 5 },
    });

    // A second practice run earns only the run XP; one under 20 s earns nothing.
    expect(await play(player, 100, 60, practice)).toMatchObject({
      status: 'practice',
      progress: { xpGained: 5, xp: 40 },
    });
    expect(await play(player, 100, 10, practice)).toMatchObject({ progress: { xpGained: 0 } });
    expect(await read(`users/${player.uid}/stats/${GAME}`)).toMatchObject({ plays: 3 });
    expect(await read(PROGRESS(player.uid))).toMatchObject({ runs: 3, xp: 40 });
  });

  it('never count as a personal best and leave the ranked best alone', async () => {
    const player = await guest();
    await play(player, 500);
    const easy = await play(player, 9000, 60, practice);
    expect(easy).toMatchObject({ status: 'practice', progress: { xpGained: 5 } });
    expect(easy).not.toHaveProperty('boards');
    expect(await read(`${ALL}/entries/${player.uid}`)).toMatchObject({ score: 500 });
    expect((await top(ALL)).map((row) => row.score)).toEqual([500]);
    expect(await read(PROGRESS(player.uid))).toMatchObject({ bests: 0, runs: 2 });
    // A ranked run is still compared with the ranked best only.
    expect(await play(player, 600)).toMatchObject({
      status: 'recorded',
      boards: { all: { improved: true, best: 600, previous: 500 } },
    });
  });

  it('go through the same checks; a flagged one earns nothing and is not queued', async () => {
    const player = await guest();
    expect(await play(player, 10, 2, practice)).toEqual({
      status: 'rejected',
      reason: 'too-short',
    });
    const session = await start(player);
    await age(session, 10_000);
    const flagged = await player.call('finishSession', {
      ...session,
      score: 5_000,
      durationMs: 200_000,
      practice: true,
    });
    expect(flagged).toEqual({ status: 'flagged' });
    expect(await read(`sessions/${session.sessionId}`)).toMatchObject({
      status: 'flagged',
      practice: true,
      flags: ['duration-mismatch'],
    });
    expect(await read(`scoreFlags/${session.sessionId}`)).toBeUndefined();
    expect(await read(PROGRESS(player.uid))).toBeUndefined();
  });

  it('reject a malformed practice value without closing the session', async () => {
    const player = await guest();
    const session = await start(player);
    await age(session, 60_000);
    const finish = (value: unknown) =>
      outcome(
        player.call('finishSession', {
          ...session,
          score: 100,
          durationMs: 60_000,
          practice: value,
        }),
      );
    for (const value of ['yes', 1, 0, {}, 'true']) {
      expect(await finish(value)).toBe('practice');
    }
    expect(await read(`sessions/${session.sessionId}`)).toMatchObject({ status: 'open' });
    // `null` and `false` mean a normal run.
    expect(await finish(false)).toBe('ok');
    const other = await start(player);
    await age(other, 60_000);
    expect(
      await player.call('finishSession', {
        ...other,
        score: 50,
        durationMs: 60_000,
        practice: null,
      }),
    ).toMatchObject({ status: 'recorded' });
  });
});

describe('closeSeasons', () => {
  it('archives finished seasons, resets the board and deletes old entries', async () => {
    const old = previousSeasonKey(Date.now());
    await write(SEASON, { periodKey: old, order: 'desc', top: [{ uid: 'x', score: 9 }] });
    await write(`${SEASON}/entries/x`, { score: 9, periodKey: old });
    await write(`${SEASON}/entries/y`, { score: 3, periodKey: seasonKey(Date.now()) });

    expect(await closeSeasons()).toBe(1);
    expect(await read(`leaderboards/${GAME}/seasons/${old}`)).toMatchObject({
      top: [{ uid: 'x' }],
    });
    expect(await read(SEASON)).toMatchObject({ periodKey: seasonKey(Date.now()), top: [] });
    expect(await read(`${SEASON}/entries/x`)).toBeUndefined();
    expect(await read(`${SEASON}/entries/y`)).toBeDefined();
    // Running again changes nothing.
    expect(await closeSeasons()).toBe(0);
  });
});

describe('player rows', () => {
  it('follow username changes', async () => {
    const ayla = await registered('ayla@example.com', { username: 'OldName' });
    await play(ayla, 400);
    await ayla.call('reserveUsername', { username: 'NewName' });
    expect((await top(ALL))[0]).toMatchObject({ uid: ayla.uid, username: 'NewName' });
  });

  it('are removed when the player leaves', async () => {
    const ayla = await registered('ayla@example.com');
    await play(ayla, 400);
    await expect(ayla.call('deleteMyData', {})).resolves.toEqual({ deleted: true });
    expect(await top(ALL)).toEqual([]);
    expect(await read(`users/${ayla.uid}`)).toBeUndefined();
    expect(await read(`${ALL}/entries/${ayla.uid}`)).toBeUndefined();
  });

  it("move to the account when a guest's better scores are merged", async () => {
    const ayla = await registered('ayla@example.com', { username: 'Ayla' });
    await play(ayla, 300);
    const player = await guest({ username: 'GuestFox' });
    await play(player, 800);
    const guestIdToken = await player.user.getIdToken();
    await ayla.call('mergeGuestAccount', { guestIdToken });

    expect((await top(ALL)).map((row) => [row.uid, row.username, row.score])).toEqual([
      [ayla.uid, 'Ayla', 800],
    ]);
    expect(await read(`${SEASON}/entries/${ayla.uid}`)).toMatchObject({ score: 800 });
    expect(await read(`${SEASON}/entries/${player.uid}`)).toBeUndefined();
  });
});

describe('player rows: level and character (slice 5.40)', () => {
  // A live catalog game the player also holds a row on: the level-up must reach it too.
  const OTHER = SEED_GAMES.find((seed) => seed.status === 'live')!.manifest.id;
  const OTHER_ALL = `leaderboards/${OTHER}/boards/all`;

  async function seedOtherRow(uid: string, row: Record<string, unknown> = {}) {
    await write(OTHER_ALL, {
      periodKey: 'all',
      order: 'desc',
      top: [
        { uid: 'someone', username: 'Someone', avatarId: null, isGuest: false, score: 900 },
        { uid, username: 'Ayla', avatarId: null, isGuest: true, score: 100, ...row },
      ],
    });
    await write(`${OTHER_ALL}/entries/${uid}`, {
      score: 100,
      achievedAt: Timestamp.now(),
      periodKey: 'all',
    });
  }

  it("carry the player's level and character, and a level-up refreshes every board", async () => {
    // 50 XP: level 1. Their row on another game predates slice 5.40 (no level, no character).
    const ayla = await guest({ username: 'Ayla', xp: 50, level: 1, characterId: 'zombie' });
    await seedOtherRow(ayla.uid);
    const result = await play(ayla, 5000);
    expect(result).toMatchObject({ progress: { level: 2, levelUp: true } });
    expect((await top(ALL))[0]).toMatchObject({ level: 2, characterId: 'zombie' });
    const other = (await read(OTHER_ALL))?.top as Record<string, unknown>[];
    expect(other[1]).toMatchObject({ uid: ayla.uid, score: 100, level: 2, characterId: 'zombie' });
    // Other players' rows are left alone.
    expect(other[0]).not.toHaveProperty('level');
  });

  it('are not rewritten on other boards without a level-up', async () => {
    const ayla = await guest({ username: 'Ayla' });
    await play(ayla, 500);
    await seedOtherRow(ayla.uid, { level: 1 });
    const second = await play(ayla, 600);
    expect(second).toMatchObject({ progress: { levelUp: false } });
    const other = (await read(OTHER_ALL))?.top as Record<string, unknown>[];
    expect(other[1]).toMatchObject({ level: 1 });
    expect(other[1]).not.toHaveProperty('characterId');
  });

  it('follow a character change through syncLeaderboardProfile', async () => {
    const ayla = await guest({ username: 'Ayla' });
    await play(ayla, 400);
    await write(`users/${ayla.uid}`, { characterId: 'soldier' }, true);
    await expect(ayla.call('syncLeaderboardProfile', {})).resolves.toEqual({ boards: 2 });
    expect((await top(ALL))[0]).toMatchObject({ characterId: 'soldier', level: 2 });
    // A retired character id reads as no choice.
    await write(`users/${ayla.uid}`, { characterId: 'alien-green' }, true);
    await ayla.call('syncLeaderboardProfile', {});
    expect((await top(SEASON))[0]).toMatchObject({ characterId: null });
  });
});

describe('mode boards (slice 5.62)', () => {
  // The fixture game lists two boards: Classic (the default) and Endless.
  const ENDLESS_SEASON = `leaderboards/${GAME}/boards/season_endless`;
  const ENDLESS_ALL = `leaderboards/${GAME}/boards/all_endless`;

  it("puts a run on its own board's weekly and all-time pair", async () => {
    const player = await guest({ username: 'Ayla' });
    const session = await start(player);
    await age(session, 60_000);
    const result = await player.call<Record<string, unknown>>('finishSession', {
      ...session,
      score: 700,
      durationMs: 60_000,
      continues: 0,
      board: 'endless',
    });
    expect(result).toMatchObject({
      status: 'recorded',
      board: 'endless',
      boards: {
        season: { improved: true, best: 700, previous: null, rank: 1, previousRank: null },
        all: { improved: true, best: 700, previous: null, rank: 1, previousRank: null },
      },
    });
    for (const path of [ENDLESS_SEASON, ENDLESS_ALL]) {
      expect((await top(path)).map((row) => [row.username, row.score])).toEqual([['Ayla', 700]]);
    }
    expect(await read(`${ENDLESS_ALL}/entries/${player.uid}`)).toMatchObject({ score: 700 });
    // The default board's documents stay as they were.
    expect(await read(SEASON)).toBeUndefined();
    expect(await read(ALL)).toBeUndefined();
    expect(await read(`sessions/${session.sessionId}`)).toMatchObject({
      status: 'finished',
      board: 'endless',
    });
  });

  it('keeps a best and a rank per board', async () => {
    const ayla = await guest({ username: 'Ayla' });
    const bora = await guest({ username: 'Bora' });
    await play(ayla, 5000);
    await play(bora, 9000, 60, { board: 'endless' });
    const endless = await play(ayla, 300, 60, { board: 'endless' });
    // A first score on Endless: no previous best there, whatever Classic holds.
    expect(endless).toMatchObject({
      board: 'endless',
      boards: { all: { improved: true, best: 300, previous: null, rank: 2 } },
    });
    const classic = await play(ayla, 4000);
    expect(classic).not.toHaveProperty('board');
    expect(classic).toMatchObject({ boards: { all: { improved: false, best: 5000, rank: 1 } } });
    expect((await top(ALL)).map((row) => row.score)).toEqual([5000]);
    expect((await top(ENDLESS_ALL)).map((row) => [row.username, row.score])).toEqual([
      ['Bora', 9000],
      ['Ayla', 300],
    ]);
  });

  it('reads a missing, default or unknown board as the default board', async () => {
    const player = await guest();
    await play(player, 100, 60, { board: 'classic' });
    await play(player, 200, 60, { board: 'hard' });
    await play(player, 300, 60, { board: null });
    expect((await top(ALL)).map((row) => row.score)).toEqual([300]);
    expect(await read(ENDLESS_ALL)).toBeUndefined();
  });

  it('refuses a malformed board id', async () => {
    const player = await guest();
    for (const board of ['Endless', 'end less', 'a'.repeat(25), 5, { id: 'endless' }]) {
      const session = await start(player);
      await age(session, 60_000);
      const finish = player.call('finishSession', {
        ...session,
        score: 10,
        durationMs: 60_000,
        board,
      });
      expect(await outcome(finish)).toBe('board');
      // Nothing was claimed: the session can still be finished.
      expect(await read(`sessions/${session.sessionId}`)).toMatchObject({ status: 'open' });
    }
  });

  it('keeps practice runs off every board', async () => {
    const player = await guest();
    const result = await play(player, 400, 60, { board: 'endless', practice: true });
    expect(result).toMatchObject({ status: 'practice' });
    expect(await read(ENDLESS_ALL)).toBeUndefined();
  });

  it('archives and resets mode boards with the weekly job', async () => {
    const old = previousSeasonKey(Date.now());
    await write(ENDLESS_SEASON, { periodKey: old, order: 'desc', top: [{ uid: 'x', score: 9 }] });
    await write(`${ENDLESS_SEASON}/entries/x`, { score: 9, periodKey: old });
    expect(await closeSeasons()).toBe(1);
    expect(await read(`leaderboards/${GAME}/seasons/${old}_endless`)).toMatchObject({
      top: [{ uid: 'x' }],
    });
    expect(await read(`leaderboards/${GAME}/seasons/${old}`)).toBeUndefined();
    expect(await read(ENDLESS_SEASON)).toMatchObject({ periodKey: seasonKey(Date.now()), top: [] });
    expect(await read(`${ENDLESS_SEASON}/entries/x`)).toBeUndefined();
  });

  it("follow the player's profile, merge and deletion on every board", async () => {
    const ayla = await registered('ayla@example.com', { username: 'Ayla' });
    await play(ayla, 300, 60, { board: 'endless' });
    const player = await guest({ username: 'GuestFox' });
    await play(player, 800, 60, { board: 'endless' });
    await play(player, 50);
    await ayla.call('mergeGuestAccount', { guestIdToken: await player.user.getIdToken() });
    expect((await top(ENDLESS_ALL)).map((row) => [row.uid, row.username, row.score])).toEqual([
      [ayla.uid, 'Ayla', 800],
    ]);
    expect((await top(ALL)).map((row) => [row.uid, row.score])).toEqual([[ayla.uid, 50]]);

    await ayla.call('reserveUsername', { username: 'NewName' });
    expect((await top(ENDLESS_SEASON))[0]).toMatchObject({ uid: ayla.uid, username: 'NewName' });
    // Two boards on Classic, two on Endless.
    await expect(ayla.call('syncLeaderboardProfile', {})).resolves.toEqual({ boards: 4 });

    await ayla.call('deleteMyData', {});
    expect(await top(ENDLESS_ALL)).toEqual([]);
    expect(await read(`${ENDLESS_ALL}/entries/${ayla.uid}`)).toBeUndefined();
  });
});

describe('progress scores (docs/adr/0036-progress-scores.md)', () => {
  // The progress fixture: an endless game (scoring.submit 'progress', min 5 s, at most 10 points
  // per second) whose score is a running total kept across visits.
  const PROGRESS = 'progressfixture';
  const visit = async (player: Player, score: number, seconds = 60) => {
    const session = await start(player, PROGRESS);
    await age(session, seconds * 1000);
    const result = await player.call<Record<string, unknown>>('finishSession', {
      ...session,
      score,
      durationMs: seconds * 1000,
      continues: 0,
    });
    return { session, result };
  };
  const allTime = (result: Record<string, unknown>) =>
    (result.boards as Record<string, Record<string, unknown>> | undefined)?.all;

  it("judges the gain over the player's best, so a running total can keep growing", async () => {
    const player = await guest();
    // First visit: the whole score is judged (500 in 60 s, under 600).
    const first = await visit(player, 500);
    expect(first.result.status).toBe('recorded');
    expect(allTime(first.result)).toMatchObject({ improved: true, best: 500, previous: null });
    expect(await read(`sessions/${first.session.sessionId}`)).toMatchObject({
      status: 'finished',
      submit: 'progress',
      previousBest: null,
    });
    // Second visit: 1000 in 60 s would be too fast for an 'end' game; the gain is 500.
    const second = await visit(player, 1000);
    expect(allTime(second.result)).toMatchObject({ improved: true, best: 1000, previous: 500 });
    expect(await read(`sessions/${second.session.sessionId}`)).toMatchObject({
      previousBest: 500,
    });
    // A visit that reports less (another device's save) is recorded and changes nothing.
    const lower = await visit(player, 300);
    expect(allTime(lower.result)).toMatchObject({ improved: false, best: 1000 });
    // A gain of 601 in 60 s is too fast (the fixture's calibration window is over).
    const fast = await visit(player, 1601);
    expect(fast.result).toEqual({ status: 'rejected', reason: 'too-fast' });
    expect((await top(`leaderboards/${PROGRESS}/boards/all`))[0]?.score).toBe(1000);
  });

  it('keeps the minimum run length: a short visit is rejected, the total carries on', async () => {
    const player = await guest();
    expect((await visit(player, 20, 3)).result).toEqual({
      status: 'rejected',
      reason: 'too-short',
    });
    // The next visit's running total includes what the short one added.
    expect(allTime((await visit(player, 40)).result)).toMatchObject({ best: 40, previous: null });
  });

  it('finishes a run once: a second finish or an abandon after it is refused', async () => {
    const player = await guest();
    const { session } = await visit(player, 100);
    const again = { ...session, score: 200, durationMs: 60_000, continues: 0 };
    expect(await outcome(player.call('finishSession', again))).toBe('closed');
    expect(await outcome(player.call('abandonSession', { ...session, durationMs: 60_000 }))).toBe(
      'closed',
    );
  });

  it('accepts the keepalive finish a closing page sends (the callable protocol over fetch)', async () => {
    const player = await guest();
    const session = await start(player, PROGRESS);
    await age(session, 45_000);
    const token = await player.user.getIdToken();
    const response = await fetch('http://127.0.0.1:5001/demo-ayvago/europe-west1/finishSession', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ data: { ...session, score: 400, durationMs: 45_000, continues: 0 } }),
    });
    expect(response.status).toBe(200);
    const { result } = (await response.json()) as { result: Record<string, unknown> };
    expect(result.status).toBe('recorded');
    expect(allTime(result)).toMatchObject({ improved: true, best: 400 });
    expect(await read(`sessions/${session.sessionId}`)).toMatchObject({ status: 'finished' });
  });
});

describe('judgeRun', () => {
  const game: LeaderboardGame = {
    gameId: 'g',
    slug: 'g',
    categories: ['arcade'],
    calibrationEndsAt: 0,
    boards: [],
    modes: [null],
    scoring: {
      metric: 'points',
      order: 'desc',
      format: 'number',
      label: { en: 'Score' },
      accumulate: false,
      minDurationMs: 5000,
      maxPerSecond: 100,
      maxScore: 100_000,
      submit: 'end',
    },
  };
  const judge = (overrides: Partial<Parameters<typeof judgeRun>[0]>) =>
    judgeRun({
      game,
      score: 1000,
      clientMs: 60_000,
      serverMs: 60_000,
      allTimeBest: null,
      allTimePlayers: 0,
      now: 1,
      ...overrides,
    });

  it('only flags limit violations while the game calibrates', () => {
    const calibrating = { ...game, calibrationEndsAt: 10 };
    expect(judge({ game: calibrating, score: 7000 })).toEqual({
      reject: null,
      flags: ['too-fast'],
    });
    expect(judge({ game: calibrating, score: 7000, now: 11 }).reject).toBe('too-fast');
  });

  it('rejects scores over the limits after calibration', () => {
    expect(judge({ score: 200_000, serverMs: 3_600_000, clientMs: 3_600_000 }).reject).toBe(
      'max-score',
    );
    expect(judge({ score: 7000 }).reject).toBe('too-fast');
    expect(judge({}).reject).toBeNull();
  });

  it('flags outliers and runs whose length does not match the server clock', () => {
    expect(judge({ allTimeBest: 300, allTimePlayers: 10 })).toEqual({
      reject: null,
      flags: ['outlier'],
    });
    expect(judge({ allTimeBest: 300, allTimePlayers: 9 }).flags).toEqual([]);
    expect(judge({ clientMs: 120_000 }).flags).toEqual(['duration-mismatch']);
  });

  describe('progress games (docs/adr/0036-progress-scores.md)', () => {
    const progress: LeaderboardGame = { ...game, scoring: { ...game.scoring, submit: 'progress' } };

    it("limits the speed of the gain over the player's best, not of the running total", () => {
      // 60 s at 100 points per second: a gain of 6000 is the most a run may add.
      expect(judge({ game: progress, score: 50_000, previousBest: 44_000 }).reject).toBeNull();
      expect(judge({ game: progress, score: 50_000, previousBest: 43_999 }).reject).toBe(
        'too-fast',
      );
      // A visit that adds nothing, or reports less than the best (another device's save), passes.
      expect(judge({ game: progress, score: 50_000, previousBest: 50_000 }).reject).toBeNull();
      expect(judge({ game: progress, score: 1000, previousBest: 50_000 }).reject).toBeNull();
      // The same total from an 'end' game is far too fast.
      expect(judge({ score: 50_000, previousBest: 44_000 }).reject).toBe('too-fast');
    });

    it('judges a first score whole', () => {
      expect(judge({ game: progress, score: 6000, previousBest: null }).reject).toBeNull();
      expect(judge({ game: progress, score: 6001, previousBest: null }).reject).toBe('too-fast');
      expect(judge({ game: progress, score: 6001 }).reject).toBe('too-fast');
    });

    it('keeps the score limit, the minimum length and the other checks', () => {
      expect(judge({ game: progress, score: 100_001, previousBest: 100_000 }).reject).toBe(
        'max-score',
      );
      expect(
        judge({ game: progress, score: 1000, previousBest: 900, serverMs: 4000, clientMs: 4000 })
          .reject,
      ).toBe('too-short');
      expect(judge({ game: progress, score: 1000, previousBest: 900, clientMs: 120_000 })).toEqual({
        reject: null,
        flags: ['duration-mismatch'],
      });
      expect(
        judge({
          game: progress,
          score: 1000,
          previousBest: 900,
          allTimeBest: 300,
          allTimePlayers: 10,
        }).flags,
      ).toEqual(['outlier']);
      // While the game calibrates, a fast gain is only flagged.
      const calibrating = { ...progress, calibrationEndsAt: 10 };
      expect(judge({ game: calibrating, score: 7000, previousBest: null })).toEqual({
        reject: null,
        flags: ['too-fast'],
      });
    });
  });
});
