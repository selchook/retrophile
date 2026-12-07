import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  OKEY_TIMEOUT_GRACE_MS,
  type OkeyPublicView,
  type OkeyRackView,
  type OkeyState,
} from '../../packages/shared/src/okey/referee';
import { rtdb } from '../functions/src/admin';
import { ROOM_TTL_MS } from '../functions/src/rooms';
import { deleteOldReferees, TABLE_ACTS_PER_MINUTE } from '../functions/src/table-referee';
import { guest, outcome, PROJECT, useEmulators, type Player } from './helpers';

// Slice 5.64 (docs/adr/0033-server-dealt-okey.md): the tableAct callable deals an online Okey
// table on the server, applies the seated players' moves, plays the bots and away seats, and
// writes the state, the public view and each rack to tableReferee/{code} in one transaction.

useEmulators();

beforeAll(async () => {
  // The Admin SDK uses the project's namespace; the cleanup query needs the rules' indexes there.
  await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${PROJECT}`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner' },
    body: readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'),
  });
});

afterEach(async () => {
  await rtdb().ref().remove();
});

const CODE = 'ACT234';
const ON = 'abcdef012345';
type Act = { ok: boolean; rev: number };

/** A playing Okey table: the host in seat 0, `mert` in seat 1, bots in seats 2 and 3. */
async function okeyTable(
  host: Player,
  mert: Player,
  changes: Record<string, unknown> = {},
  online: string[] = [host.uid, mert.uid],
) {
  await rtdb()
    .ref(`tables/${CODE}`)
    .set({
      gameId: 'okey',
      slug: 'okey',
      hostUid: host.uid,
      size: 4,
      status: 'playing',
      visibility: 'private',
      createdAt: Date.now(),
      settings: { hands: 5, turnSeconds: 15, bots: true },
      seats: {
        0: { uid: host.uid, name: 'Ayşe' },
        1: { uid: mert.uid, name: 'Mert' },
        2: { bot: true, name: 'Bot 1' },
        3: { bot: true, name: 'Bot 2' },
      },
      online: Object.fromEntries(online.map((uid) => [uid, ON])),
      ...changes,
    });
}

const act = (player: Player, data: Record<string, unknown>) =>
  player.call<Act>('tableAct', { code: CODE, ...data });

async function state(): Promise<OkeyState> {
  return JSON.parse((await rtdb().ref(`tableReferee/${CODE}/state`).get()).val() as string);
}

async function setState(change: (s: OkeyState) => void) {
  const s = await state();
  change(s);
  await rtdb().ref(`tableReferee/${CODE}/state`).set(JSON.stringify(s));
}

async function view(): Promise<OkeyPublicView & { rev: number }> {
  const v = (await rtdb().ref(`tableReferee/${CODE}/view`).get()).val() as {
    data: string;
    rev: number;
  };
  return { ...(JSON.parse(v.data) as OkeyPublicView), rev: v.rev };
}

async function rack(seat: number): Promise<OkeyRackView & { rev: number }> {
  const v = (await rtdb().ref(`tableReferee/${CODE}/racks/${seat}`).get()).val() as {
    data: string;
    rev: number;
  };
  return { ...(JSON.parse(v.data) as OkeyRackView), rev: v.rev };
}

/** Two seated people and a started match. */
async function started() {
  const host = await guest();
  const mert = await guest();
  await okeyTable(host, mert);
  await act(host, { act: 'start' });
  return { host, mert, players: [host, mert] };
}

/** The seated person on turn plays a whole turn: draws (unless they deal) and throws a tile. */
async function playTurn(players: Player[]) {
  const v = await view();
  expect(v.turn).toBeLessThan(2);
  const player = players[v.turn]!;
  if (v.phase === 'draw') await act(player, { move: { a: 'draw' }, act: 'move' });
  const own = await rack(v.turn);
  expect(own.rack).toHaveLength(15);
  await act(player, { act: 'move', move: { a: 'discard', id: own.rack[0] } });
  return v.turn;
}

describe('tableAct start', () => {
  it('deals the match for the host of a playing Okey table only', async () => {
    const host = await guest();
    const mert = await guest();
    const stranger = await guest();
    expect(await outcome(act(host, { act: 'start' }))).toBe('no-table');

    await okeyTable(host, mert, { gameId: 'tavla', slug: 'tavla' });
    expect(await outcome(act(host, { act: 'start' }))).toBe('not-okey');

    await okeyTable(host, mert, { status: 'open' });
    expect(await outcome(act(host, { act: 'start' }))).toBe('not-playing');

    await okeyTable(host, mert);
    expect(await outcome(act(mert, { act: 'start' }))).toBe('not-host');
    expect(await outcome(act(stranger, { act: 'start' }))).toBe('not-seated');
    expect((await rtdb().ref(`tableReferee/${CODE}`).get()).exists()).toBe(false);

    await expect(act(host, { act: 'start' })).resolves.toEqual({ ok: true, rev: 1 });
    const s = await state();
    expect(s.bots).toEqual([false, false, true, true]);
    expect(s.handsPerMatch).toBe(5);
    expect(s.turnMs).toBe(15_000);
    // The bots played until a person is on turn.
    expect(s.turn === 0 || s.turn === 1 || s.phase === 'over').toBe(true);
  });

  it('is idempotent: a second start changes nothing', async () => {
    const { host } = await started();
    const before = await rtdb().ref(`tableReferee/${CODE}`).get();
    await expect(act(host, { act: 'start' })).resolves.toEqual({ ok: true, rev: 1 });
    expect((await rtdb().ref(`tableReferee/${CODE}`).get()).val()).toEqual(before.val());
  });

  it('deals the next match once the match ended, once (slice 5.65)', async () => {
    const { host, mert } = await started();
    const first = await state();
    // A done match: "next" after the last hand ended it.
    await setState((s) => {
      s.phase = 'done';
      s.hand = s.handsPerMatch - 1;
      s.scores = [4, 0, 2, 0];
    });
    const node = (await rtdb().ref(`tableReferee/${CODE}`).get()).val() as { createdAt: number };
    await rtdb()
      .ref(`tableReferee/${CODE}/createdAt`)
      .set(node.createdAt - 60_000);
    expect(await outcome(act(mert, { act: 'start' }))).toBe('not-host');
    expect(await outcome(act(mert, { act: 'move', move: { a: 'draw' } }))).toBe('match-over');

    await expect(act(host, { act: 'start' })).resolves.toEqual({ ok: true, rev: 2 });
    const next = await state();
    expect(next.hand).toBe(0);
    expect(next.scores).toEqual([0, 0, 0, 0]);
    expect(next.phase === 'draw' || next.phase === 'discard' || next.phase === 'over').toBe(true);
    // A fresh secret seed (equal only by a 1 in 2^32 chance).
    expect(next.seed).not.toBe(first.seed);
    expect((await view()).rev).toBe(2);
    expect((await rack(0)).rev).toBe(2);
    // The cleanup counts the new match from now.
    const dealt = (await rtdb().ref(`tableReferee/${CODE}/createdAt`).get()).val() as number;
    expect(dealt).toBeGreaterThan(node.createdAt - 60_000);

    // The second start for the same session (another page, a retry) deals nothing.
    await expect(act(host, { act: 'start' })).resolves.toEqual({ ok: true, rev: 2 });
    expect((await state()).seed).toBe(next.seed);
  });

  it('counts a match of an earlier table with the same code as none (slice 5.65)', async () => {
    const { host, mert } = await started();
    const table = (await rtdb().ref(`tables/${CODE}/createdAt`).get()).val() as number;
    expect((await rtdb().ref(`tableReferee/${CODE}/table`).get()).val()).toBe(table);
    const old = await state();
    // The table was deleted and a new one got the same code before the cleanup ran.
    await rtdb()
      .ref(`tables/${CODE}/createdAt`)
      .set(table + 1000);
    expect(await outcome(act(mert, { act: 'move', move: { a: 'draw' } }))).toBe('no-match');
    expect(await outcome(act(mert, { act: 'timeout' }))).toBe('no-match');
    await expect(act(host, { act: 'start' })).resolves.toEqual({ ok: true, rev: 2 });
    expect((await state()).seed).not.toBe(old.seed);
    expect((await rtdb().ref(`tableReferee/${CODE}/table`).get()).val()).toBe(table + 1000);
    await expect(act(host, { act: 'start' })).resolves.toEqual({ ok: true, rev: 2 });
  });

  it('refuses moves before the match is dealt', async () => {
    const host = await guest();
    const mert = await guest();
    await okeyTable(host, mert);
    expect(await outcome(act(mert, { act: 'move', move: { a: 'draw' } }))).toBe('no-match');
  });
});

describe('tableAct move', () => {
  it('applies the seated players’ moves and lets the bots answer', async () => {
    const { players } = await started();
    const { rev } = await view();
    const seats = new Set<number>();
    for (let turn = 0; turn < 4; turn++) {
      const v = await view();
      if (v.phase === 'over') break;
      seats.add(await playTurn(players));
    }
    const s = await state();
    const v = await view();
    expect(v.rev).toBeGreaterThan(rev);
    // The bots threw tiles of their own, as bots (not marked automatic).
    for (const bot of [2, 3]) {
      expect(s.log.some((e) => e.s === bot && e.a === 'discard' && !e.auto)).toBe(true);
    }
    expect(s.log.filter((e) => e.s < 2).every((e) => !e.auto)).toBe(true);
    expect(v.log).toEqual(s.log);
    // Every rack and the view carry the same rev.
    for (let seat = 0; seat < 4; seat++) expect((await rack(seat)).rev).toBe(v.rev);
    expect((await rack(0)).rack).toEqual(s.racks[0]);
    expect((await rack(1)).rack).toEqual(s.racks[1]);
  });

  it('never shows a rack, the pile or the seed in the public view', async () => {
    await started();
    const s = await state();
    const raw = (await rtdb().ref(`tableReferee/${CODE}/view/data`).get()).val() as string;
    expect(raw).not.toContain('seed');
    expect(raw).not.toContain('bots');
    const v = JSON.parse(raw) as OkeyPublicView;
    expect(v.pile).toBe(s.pile.length);
    expect(v.racks).toEqual(s.racks.map((r) => r.length));
    // A centre-pile draw shows no tile.
    expect(v.log.filter((e) => e.a === 'draw').every((e) => e.id === undefined)).toBe(true);
  });

  it('refuses moves out of turn, from strangers and with bad input', async () => {
    const { players } = await started();
    const stranger = await guest();
    const v = await view();
    const onTurn = players[v.turn]!;
    const other = players[1 - v.turn]!;
    const otherRack = (await rack(1 - v.turn)).rack;
    expect(await outcome(act(other, { act: 'move', move: { a: 'draw' } }))).toBe('not-your-turn');
    expect(await outcome(act(stranger, { act: 'move', move: { a: 'draw' } }))).toBe('not-seated');
    // A tile from another seat's rack is not the caller's.
    if (v.phase === 'draw') await act(onTurn, { act: 'move', move: { a: 'draw' } });
    expect(
      await outcome(act(onTurn, { act: 'move', move: { a: 'discard', id: otherRack[0] } })),
    ).toBe('not-in-rack');
    expect(await outcome(act(onTurn, { act: 'move', move: { a: 'draw' } }))).toBe('wrong-phase');
    expect(
      await outcome(act(onTurn, { act: 'move', move: { a: 'finish', id: otherRack[0] } })),
    ).toBe('not-in-rack');

    expect(await outcome(act(onTurn, { act: 'fly' }))).toBe('act');
    expect(await outcome(act(onTurn, { act: 'move' }))).toBe('move');
    expect(await outcome(act(onTurn, { act: 'move', move: { a: 'discard', id: 106 } }))).toBe(
      'move',
    );
    expect(await outcome(act(onTurn, { act: 'move', move: { a: 'discard' } }))).toBe('move');
    expect(await outcome(act(onTurn, { act: 'next', hand: -1 }))).toBe('hand');
    expect(await outcome(onTurn.call('tableAct', { code: 'nope', act: 'start' }))).toBe('code');
    expect(await outcome(onTurn.call('tableAct', null))).toBe('input');
    // The refusals changed nothing.
    expect((await view()).rev).toBe(v.phase === 'draw' ? v.rev + 1 : v.rev);
  });

  it('refuses a caller past the minute’s limit', async () => {
    const { mert } = await started();
    await rtdb()
      .ref(`tableActRate/${mert.uid}`)
      .set({ start: Date.now(), count: TABLE_ACTS_PER_MINUTE });
    expect(await outcome(act(mert, { act: 'timeout' }))).toBe('rate-limited');
  });
});

describe('tableAct timeout', () => {
  it('plays a turn past its clock and the grace, never before', async () => {
    const { mert, players } = await started();
    const before = await view();
    const seat = before.turn;
    expect(await outcome(act(mert, { act: 'timeout' }))).toBe('too-early');
    // The turn began 15 s + the grace ago (server clock).
    await setState((s) => {
      s.turnStartedAt = Date.now() - 15_000 - OKEY_TIMEOUT_GRACE_MS - 1000;
    });
    await expect(act(players[1 - seat]!, { act: 'timeout' })).resolves.toMatchObject({ ok: true });
    const s = await state();
    const played = s.log.slice(before.log.length).filter((e) => e.s === seat);
    expect(played.length).toBeGreaterThan(0);
    expect(played.every((e) => e.auto === 1)).toBe(true);
    expect(s.turn !== seat || s.phase === 'over').toBe(true);
    expect((await view()).rev).toBe(before.rev + 1);
  });

  it('answers a late claim for a turn that is already over as done (slice 5.66)', async () => {
    const { mert, players } = await started();
    await setState((s) => {
      s.turnStartedAt = Date.now() - 15_000 - OKEY_TIMEOUT_GRACE_MS - 1000;
    });
    const claimed = (await view()).turnStartedAt;
    const seat = (await view()).turn;
    // The first claim plays the turn ...
    await expect(act(players[1 - seat]!, { act: 'timeout', at: claimed })).resolves.toMatchObject({
      ok: true,
    });
    const after = await view();
    // ... a second page's claim for the same turn changes nothing and is not refused.
    await expect(act(mert, { act: 'timeout', at: claimed })).resolves.toMatchObject({
      ok: true,
      rev: after.rev,
    });
    expect((await view()).rev).toBe(after.rev);
    // A malformed turn start is refused before anything runs.
    expect(await outcome(act(mert, { act: 'timeout', at: -1 }))).toBe('at');
    expect(await outcome(act(mert, { act: 'timeout', at: '1' }))).toBe('at');
  });
});

describe('tableAct next', () => {
  it('deals the next hand once the hand is over, once', async () => {
    const { host, mert, players } = await started();
    expect(await outcome(act(mert, { act: 'next', hand: 0 }))).toBe('hand-not-over');
    // Play until a person draws, then empty the centre pile: their draw ends the hand.
    if ((await view()).phase === 'discard') await playTurn(players);
    const v = await view();
    expect(v.phase).toBe('draw');
    await setState((s) => {
      s.pile = [];
    });
    await act(players[v.turn]!, { act: 'move', move: { a: 'draw' } });
    const over = await view();
    expect(over.phase).toBe('over');
    expect(over.win).toBeNull();
    expect(await outcome(act(host, { act: 'next', hand: 1 }))).toBe('hand-not-over');

    await act(mert, { act: 'next', hand: 0 });
    const dealt = await view();
    expect(dealt.hand).toBe(1);
    expect(dealt.phase === 'draw' || dealt.phase === 'discard').toBe(true);
    expect((await rack(0)).hand).toBe(1);
    // The host pressed "next" for the same hand a moment later: nothing changes.
    await expect(act(host, { act: 'next', hand: 0 })).resolves.toEqual({
      ok: true,
      rev: dealt.rev,
    });
    expect((await view()).hand).toBe(1);
  });
});

describe('away seats', () => {
  it('plays the seat of a player who is not at the table, and gives it back', async () => {
    const host = await guest();
    const mert = await guest();
    await okeyTable(host, mert, {}, [host.uid]);
    await act(host, { act: 'start' });
    expect((await view()).away).toEqual([false, true, false, false]);
    // Only the host plays: every other seat answers by itself.
    if ((await view()).phase !== 'over') await playTurn([host]);
    const s = await state();
    const auto = s.log.filter((e) => e.s === 1);
    expect(auto.length).toBeGreaterThan(0);
    expect(auto.every((e) => e.auto === 1)).toBe(true);
    expect(s.turn === 0 || s.phase === 'over').toBe(true);

    // Mert is back: the next act gives the seat back.
    await rtdb().ref(`tables/${CODE}/online/${mert.uid}`).set(ON);
    await act(host, { act: 'start' });
    expect((await view()).away).toEqual([false, false, false, false]);
  });

  it('plays a seat whose player left it', async () => {
    const host = await guest();
    const mert = await guest();
    await okeyTable(host, mert);
    await rtdb().ref(`tables/${CODE}/seats/1`).remove();
    await act(host, { act: 'start' });
    expect((await view()).away).toEqual([false, true, false, false]);
    expect(await outcome(act(mert, { act: 'timeout' }))).toBe('not-seated');
  });
});

describe('deleteOldReferees', () => {
  it('removes matches dealt before the cutoff and old act counters', async () => {
    const now = Date.now();
    await rtdb()
      .ref()
      .update({
        'tableReferee/OLD234': { createdAt: now - 3 * 3600_000, state: '{}' },
        'tableReferee/NEW234': { createdAt: now, state: '{}' },
        'tableActRate/old': { start: now - 2 * 3600_000, count: 3 },
        'tableActRate/new': { start: now, count: 3 },
      });
    expect(await deleteOldReferees(now - ROOM_TTL_MS, now)).toEqual({ matches: 1, rates: 1 });
    expect((await rtdb().ref('tableReferee/OLD234').get()).exists()).toBe(false);
    expect((await rtdb().ref('tableReferee/NEW234').get()).exists()).toBe(true);
    expect((await rtdb().ref('tableActRate/old').get()).exists()).toBe(false);
    expect((await rtdb().ref('tableActRate/new').get()).exists()).toBe(true);
  });
});
