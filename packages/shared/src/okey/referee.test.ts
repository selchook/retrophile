import { describe, expect, it } from 'vitest';
import {
  OKEY_TIMEOUT_GRACE_MS,
  applyOkeyMove,
  newOkeyMatch,
  nextOkeyHand,
  okeyPublicView,
  okeyRackView,
  playOkeyBots,
  setOkeyAway,
  timeoutOkeyTurn,
  type OkeyState,
} from './referee';
import { rng } from './rules';

const NOW = 1_000_000;
const people = [false, false, false, false];
const match = (o: Partial<{ seed: number; bots: boolean[]; hands: number }> = {}): OkeyState =>
  newOkeyMatch({
    seed: o.seed ?? 12345,
    bots: o.bots ?? people,
    handsPerMatch: o.hands ?? 5,
    turnSeconds: 30,
    now: NOW,
  });
/** Tile id of the first copy of colour c (0 red, 1 yellow, 2 blue, 3 black), number n. */
const T = (c: number, n: number): number => c * 13 + n - 1;

/** Every tile is somewhere: racks, pile, discards, the indicator and a finishing throw. */
function tileCount(s: OkeyState): number {
  const thrown = s.win ? 1 : 0;
  return (
    s.racks.reduce((n, r) => n + r.length, 0) +
    s.pile.length +
    s.discards.reduce((n, d) => n + d.length, 0) +
    1 +
    thrown
  );
}

describe('the deal', () => {
  it('gives the dealer 15 tiles and the others 14, and the dealer throws first', () => {
    const s = match();
    expect(s.racks[s.dealer]).toHaveLength(15);
    expect(s.racks.filter((r) => r.length === 14)).toHaveLength(3);
    expect(s.pile).toHaveLength(106 - 1 - 57);
    expect(s.turn).toBe(s.dealer);
    expect(s.phase).toBe('discard');
    expect(tileCount(s)).toBe(106);
  });

  it('deals different tables for different seeds', () => {
    expect(match({ seed: 1 }).racks).not.toEqual(match({ seed: 2 }).racks);
  });
});

describe('what each seat sees', () => {
  it('shows the table without the seed, the pile or anyone else’s rack', () => {
    const s = match();
    const view = okeyPublicView(s);
    const json = JSON.stringify(view);
    expect(json).not.toContain('seed');
    expect(view.pile).toBe(s.pile.length);
    expect(view.racks).toEqual(s.racks.map((r) => r.length));
    expect(view).not.toHaveProperty('bots');
  });

  it('gives a seat its own rack only', () => {
    const s = match();
    expect(okeyRackView(s, 2)).toEqual({ hand: 0, rack: s.racks[2] });
  });
});

describe('moves', () => {
  it('refuses a move out of turn, in the wrong half of a turn or with a tile not in the rack', () => {
    const s = match();
    const other = (s.turn + 1) % 4;
    expect(applyOkeyMove(s, other, { a: 'discard', id: s.racks[other]![0]! }, NOW)).toEqual({
      ok: false,
      reason: 'not-your-turn',
    });
    expect(applyOkeyMove(s, s.turn, { a: 'draw' }, NOW)).toEqual({
      ok: false,
      reason: 'wrong-phase',
    });
    expect(applyOkeyMove(s, s.turn, { a: 'discard', id: s.racks[other]![0]! }, NOW)).toEqual({
      ok: false,
      reason: 'not-in-rack',
    });
    expect(applyOkeyMove(s, s.turn, { a: 'discard', id: 999 }, NOW)).toEqual({
      ok: false,
      reason: 'not-in-rack',
    });
  });

  it('throws, passes the turn, then draws without showing the drawn tile', () => {
    const s = match();
    const dealer = s.turn;
    const tile = s.racks[dealer]![0]!;
    expect(applyOkeyMove(s, dealer, { a: 'discard', id: tile }, NOW + 5)).toEqual({ ok: true });
    expect(s.discards[dealer]).toEqual([tile]);
    expect(s.turn).toBe((dealer + 1) % 4);
    expect(s.phase).toBe('draw');
    expect(s.turnStartedAt).toBe(NOW + 5);

    const top = s.pile.at(-1)!;
    expect(applyOkeyMove(s, s.turn, { a: 'draw' }, NOW)).toEqual({ ok: true });
    expect(s.racks[s.turn]).toContain(top);
    expect(s.log.at(-1)).toEqual({ s: s.turn, a: 'draw' });
    expect(okeyPublicView(s).log.at(-1)).not.toHaveProperty('id');
    expect(tileCount(s)).toBe(106);
  });

  it('takes the previous player’s discard', () => {
    const s = match();
    const dealer = s.turn;
    const tile = s.racks[dealer]![3]!;
    applyOkeyMove(s, dealer, { a: 'discard', id: tile }, NOW);
    expect(applyOkeyMove(s, s.turn, { a: 'take' }, NOW)).toEqual({ ok: true });
    expect(s.racks[s.turn]).toContain(tile);
    expect(s.discards[dealer]).toEqual([]);
    expect(s.log.at(-1)).toEqual({ s: s.turn, a: 'take', id: tile });
  });

  it('refuses to take when the previous player threw nothing yet', () => {
    const s = match();
    applyOkeyMove(s, s.turn, { a: 'discard', id: s.racks[s.turn]![0]! }, NOW);
    applyOkeyMove(s, s.turn, { a: 'draw' }, NOW);
    applyOkeyMove(s, s.turn, { a: 'discard', id: s.racks[s.turn]![0]! }, NOW);
    // the seat after that now draws; its previous seat did throw, so empty its discards first
    s.discards[(s.turn + 3) % 4] = [];
    expect(applyOkeyMove(s, s.turn, { a: 'take' }, NOW)).toEqual({
      ok: false,
      reason: 'no-discard',
    });
  });
});

describe('finishing', () => {
  /** A rack of 14 tiles in runs plus one loose yellow 12, with the red 1 as the okey. */
  function readyToFinish(): OkeyState {
    const s = match();
    s.okey = { color: 0, num: 1 };
    s.racks[s.turn] = [
      T(0, 2), T(0, 3), T(0, 4), T(0, 5),
      T(1, 5), T(1, 6), T(1, 7), T(1, 8),
      T(2, 8), T(2, 9), T(2, 10),
      T(3, 11), T(3, 12), T(3, 13),
      T(1, 12),
    ]; // prettier-ignore
    return s;
  }

  it('ends the hand, scores 2 points and shows the winner’s rack', () => {
    const s = readyToFinish();
    const seat = s.turn;
    expect(applyOkeyMove(s, seat, { a: 'finish', id: T(1, 12) }, NOW)).toEqual({ ok: true });
    expect(s.phase).toBe('over');
    expect(s.scores[seat]).toBe(2);
    expect(s.win).toMatchObject({
      seat,
      kind: 'normal',
      withOkey: false,
      last: T(1, 12),
      points: 2,
    });
    expect(s.win!.rack).toHaveLength(14);
    expect(applyOkeyMove(s, seat, { a: 'draw' }, NOW)).toEqual({ ok: false, reason: 'hand-over' });
  });

  it('refuses a finish that does not complete the rack', () => {
    const s = readyToFinish();
    expect(applyOkeyMove(s, s.turn, { a: 'finish', id: T(0, 3) }, NOW)).toEqual({
      ok: false,
      reason: 'not-finished',
    });
    expect(s.phase).toBe('discard');
  });

  it('ends the hand with no winner when the centre pile runs out', () => {
    const s = match();
    applyOkeyMove(s, s.turn, { a: 'discard', id: s.racks[s.turn]![0]! }, NOW);
    s.pile = [];
    expect(applyOkeyMove(s, s.turn, { a: 'draw' }, NOW)).toEqual({ ok: true });
    expect(s.phase).toBe('over');
    expect(s.win).toBeNull();
  });
});

describe('hands and the match', () => {
  it('deals the next hand only once a hand is over, and ends the match after the last', () => {
    const s = match({ hands: 5 });
    expect(nextOkeyHand(s, NOW)).toEqual({ ok: false, reason: 'hand-not-over' });
    const firstDealer = s.dealer;
    for (let h = 1; h < 5; h++) {
      s.phase = 'over';
      expect(nextOkeyHand(s, NOW)).toEqual({ ok: true });
      expect(s.hand).toBe(h);
      expect(s.dealer).toBe((firstDealer + h) % 4);
      expect(tileCount(s)).toBe(106);
    }
    s.phase = 'over';
    expect(nextOkeyHand(s, NOW)).toEqual({ ok: true });
    expect(s.phase).toBe('done');
    expect(applyOkeyMove(s, s.turn, { a: 'draw' }, NOW)).toEqual({
      ok: false,
      reason: 'match-over',
    });
  });

  it('plays whole matches of bots within the rules, keeping every tile', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = match({ seed, bots: [true, true, true, true], hands: 5 });
      const rand = rng(seed * 31);
      let guard = 0;
      while (s.phase !== 'done' && guard++ < 20) {
        playOkeyBots(s, NOW, rand);
        expect(s.phase).toBe('over');
        expect(tileCount(s)).toBe(106);
        expect(s.log.every((e) => !e.auto)).toBe(true);
        nextOkeyHand(s, NOW);
      }
      expect(s.phase).toBe('done');
    }
  });
});

describe('seats the referee plays', () => {
  it('plays the bots until a person is on turn', () => {
    const s = match({ bots: [false, true, true, true] });
    playOkeyBots(s, NOW, rng(7));
    expect(s.phase === 'over' || s.turn === 0).toBe(true);
  });

  it('plays an away player’s seat and marks those moves automatic', () => {
    const s = match();
    setOkeyAway(s, s.turn, true);
    const seat = s.turn;
    expect(playOkeyBots(s, NOW, rng(3))).toBeGreaterThan(0);
    expect(s.log.filter((e) => e.s === seat).every((e) => e.auto === 1)).toBe(true);
  });

  it('plays a turn whose clock ran out, but not before the clock and the grace', () => {
    const s = match();
    const seat = s.turn;
    expect(timeoutOkeyTurn(s, NOW + 30_000, rng(1))).toEqual({ ok: false, reason: 'too-early' });
    expect(timeoutOkeyTurn(s, NOW + 30_000 + OKEY_TIMEOUT_GRACE_MS, rng(1))).toEqual({ ok: true });
    expect(s.log[0]).toMatchObject({ s: seat, auto: 1 });
    expect(s.turn !== seat || s.phase === 'over').toBe(true);
  });
});
