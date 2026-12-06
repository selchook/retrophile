// The Okey referee: the server side of an online Okey table (ADR 0033).
//
// The server keeps the whole table (the secret seed, every rack and the order of the centre
// pile) and is the only one that changes it. Players send moves; the referee checks them against
// the rules, applies them, plays the bot seats and the seats of players who are away, and gives
// out two views: the public table everyone at it sees (discards, counts, the log of moves, a
// centre-pile draw without its tile) and each seat's own rack. No client ever learns another
// rack or the pile, so reading the game's memory reveals nothing.
//
// Pure and deterministic apart from the `rand` the caller passes for the bots: the Cloud
// Function wraps it in a database transaction.

import {
  BOT_NORMAL,
  botDiscard,
  botTakesDiscard,
  deal,
  faceOf,
  findFinish,
  handPoints,
  makeTiles,
  winKind,
  type Tile,
  type WinKind,
} from './rules';

export const OKEY_SEATS = 4;
/** Hands per match a table can play (the table setting `hands`). */
export const OKEY_HANDS = [5, 11] as const;
/** Extra time past a turn's clock before anyone at the table may have it played automatically. */
export const OKEY_TIMEOUT_GRACE_MS = 5000;

const TILES: Tile[] = makeTiles();

/** A move a player sends: draw from the centre pile, take the previous discard, throw a tile, finish. */
export type OkeyMove =
  { a: 'draw' } | { a: 'take' } | { a: 'discard'; id: number } | { a: 'finish'; id: number };

/**
 * A move in the hand's public log. `id` is the tile: thrown, finished with or taken from the
 * previous discard; a draw from the centre pile has none. `auto`: the referee played it (a bot
 * seat, an away player, or a turn whose clock ran out).
 */
export interface OkeyLogEntry {
  s: number;
  a: OkeyMove['a'];
  id?: number;
  auto?: 1;
}

/** How a hand was won; the winner's rack is shown to everyone. */
export interface OkeyWin {
  seat: number;
  kind: WinKind;
  withOkey: boolean;
  /** The tile thrown to finish. */
  last: number;
  /** The 14 tiles left in the winner's rack. */
  rack: number[];
  points: number;
}

/** 'draw' / 'discard': whose turn and which half of it; 'over': the hand ended; 'done': the match ended. */
export type OkeyPhase = 'draw' | 'discard' | 'over' | 'done';

/** The whole table. Server only: it holds the seed, every rack and the pile. */
export interface OkeyState {
  v: 1;
  /** Secret: every hand's shuffle derives from it. */
  seed: number;
  handsPerMatch: number;
  turnMs: number;
  /** 0-based hand number. */
  hand: number;
  startDealer: number;
  dealer: number;
  turn: number;
  phase: OkeyPhase;
  racks: number[][];
  /** The centre pile; the next draw is the last tile. */
  pile: number[];
  discards: number[][];
  indicator: number;
  okey: { color: number; num: number };
  scores: number[];
  log: OkeyLogEntry[];
  /** When the current turn began (server clock, ms). */
  turnStartedAt: number;
  /** Seats the referee plays: bots. */
  bots: boolean[];
  /** Seats whose players are away: the referee plays them as bots until they are back. */
  away: boolean[];
  win: OkeyWin | null;
}

/** What every seat at the table sees. */
export interface OkeyPublicView {
  v: 1;
  hand: number;
  handsPerMatch: number;
  dealer: number;
  turn: number;
  phase: OkeyPhase;
  indicator: number;
  okey: { color: number; num: number };
  discards: number[][];
  /** Tiles left in the centre pile. */
  pile: number;
  /** Tiles in each rack. */
  racks: number[];
  scores: number[];
  log: OkeyLogEntry[];
  turnStartedAt: number;
  turnMs: number;
  away: boolean[];
  win: OkeyWin | null;
}

/** One seat's private view: its own rack in the current hand. */
export interface OkeyRackView {
  hand: number;
  rack: number[];
}

export type OkeyResult = { ok: true } | { ok: false; reason: OkeyRefusal };

export type OkeyRefusal =
  | 'match-over'
  | 'hand-over'
  | 'hand-not-over'
  | 'not-your-turn'
  | 'wrong-phase'
  | 'no-discard'
  | 'not-in-rack'
  | 'not-finished'
  | 'too-early';

const ok: OkeyResult = { ok: true };
const refuse = (reason: OkeyRefusal): OkeyResult => ({ ok: false, reason });

export interface OkeyMatchOptions {
  /** Secret seed (the server draws it at random). */
  seed: number;
  /** Bot seats, one flag per seat. */
  bots: boolean[];
  handsPerMatch: number;
  turnSeconds: number;
  now: number;
}

/** A new match: the first hand is dealt and the dealer is to throw. */
export function newOkeyMatch(o: OkeyMatchOptions): OkeyState {
  const seed = o.seed >>> 0;
  const s: OkeyState = {
    v: 1,
    seed,
    handsPerMatch: o.handsPerMatch,
    turnMs: o.turnSeconds * 1000,
    hand: 0,
    startDealer: seed % OKEY_SEATS,
    dealer: 0,
    turn: 0,
    phase: 'discard',
    racks: [],
    pile: [],
    discards: [],
    indicator: 0,
    okey: { color: 0, num: 1 },
    scores: [0, 0, 0, 0],
    log: [],
    turnStartedAt: o.now,
    bots: Array.from({ length: OKEY_SEATS }, (_, i) => !!o.bots[i]),
    away: [false, false, false, false],
    win: null,
  };
  startHand(s, o.now);
  return s;
}

function handSeed(s: OkeyState): number {
  return (s.seed + s.hand * 7919) >>> 0;
}

function startHand(s: OkeyState, now: number): void {
  s.dealer = (s.startDealer + s.hand) % OKEY_SEATS;
  const d = deal(handSeed(s), s.dealer, OKEY_SEATS);
  s.racks = d.hands.map((h) => [...h]);
  s.pile = [...d.pile];
  s.discards = [[], [], [], []];
  s.indicator = d.indicator;
  s.okey = d.okey;
  s.turn = s.dealer;
  s.phase = 'discard';
  s.log = [];
  s.win = null;
  s.turnStartedAt = now;
}

const prev = (seat: number): number => (seat + OKEY_SEATS - 1) % OKEY_SEATS;
const next = (seat: number): number => (seat + 1) % OKEY_SEATS;

/** The referee plays this seat: a bot, or a player who is away. */
export function refereePlays(s: OkeyState, seat: number): boolean {
  return !!s.bots[seat] || !!s.away[seat];
}

/**
 * Applies a seat's move after checking it against the table: the right seat, the right half of
 * the turn, a tile from the seat's own rack, a real finish. Mutates `s`.
 */
export function applyOkeyMove(
  s: OkeyState,
  seat: number,
  move: OkeyMove,
  now: number,
  auto = false,
): OkeyResult {
  if (s.phase === 'done') return refuse('match-over');
  if (s.phase === 'over') return refuse('hand-over');
  if (seat !== s.turn) return refuse('not-your-turn');
  const rack = s.racks[seat]!;
  const mark = auto ? { auto: 1 as const } : {};
  const okey = s.okey;

  if (move.a === 'draw' || move.a === 'take') {
    if (s.phase !== 'draw') return refuse('wrong-phase');
    if (move.a === 'take') {
      const id = s.discards[prev(seat)]!.pop();
      if (id === undefined) return refuse('no-discard');
      rack.push(id);
      s.log.push({ s: seat, a: 'take', id, ...mark });
    } else {
      const id = s.pile.pop();
      s.log.push({ s: seat, a: 'draw', ...mark });
      if (id === undefined) {
        // the centre pile ran out: the hand ends with no winner
        endHand(s, null);
        return ok;
      }
      rack.push(id);
    }
    s.phase = 'discard';
    return ok;
  }

  if (s.phase !== 'discard') return refuse('wrong-phase');
  if (!Number.isInteger(move.id) || !rack.includes(move.id)) return refuse('not-in-rack');

  if (move.a === 'finish') {
    // As on every screen before: when an okey is spare, the finish throws the okey (×2),
    // whichever tile the finishing player picked.
    const best = findFinish(rack, TILES, okey, move.id);
    if (!best) return refuse('not-finished');
    let id = move.id;
    if (best.withOkey && !faceOf(TILES[id]!, okey).wild) id = best.discard;
    const kind = winKind(
      rack.filter((x) => x !== id),
      TILES,
      okey,
    );
    if (!kind) return refuse('not-finished');
    rack.splice(rack.indexOf(id), 1);
    s.log.push({ s: seat, a: 'finish', id, ...mark });
    const withOkey = faceOf(TILES[id]!, okey).wild;
    endHand(s, {
      seat,
      kind,
      withOkey,
      last: id,
      rack: [...rack],
      points: handPoints(kind, withOkey),
    });
    return ok;
  }

  rack.splice(rack.indexOf(move.id), 1);
  s.discards[seat]!.push(move.id);
  s.log.push({ s: seat, a: 'discard', id: move.id, ...mark });
  s.turn = next(seat);
  s.phase = 'draw';
  s.turnStartedAt = now;
  return ok;
}

function endHand(s: OkeyState, win: OkeyWin | null): void {
  s.phase = 'over';
  s.win = win;
  if (win) s.scores[win.seat] = (s.scores[win.seat] ?? 0) + win.points;
}

/** The host deals the next hand, or ends the match after the last one. */
export function nextOkeyHand(s: OkeyState, now: number): OkeyResult {
  if (s.phase === 'done') return refuse('match-over');
  if (s.phase !== 'over') return refuse('hand-not-over');
  if (s.hand + 1 >= s.handsPerMatch) {
    s.phase = 'done';
    return ok;
  }
  s.hand++;
  startHand(s, now);
  return ok;
}

/** One automatic move for the seat on turn, as a full-strength bot plays it. */
function autoMove(s: OkeyState, now: number, rand: () => number, auto: boolean): OkeyResult {
  const seat = s.turn;
  const rack = s.racks[seat]!;
  const okey = s.okey;
  if (s.phase === 'draw') {
    const top = s.discards[prev(seat)]!.at(-1);
    const take = top !== undefined && botTakesDiscard(rack, top, TILES, okey, BOT_NORMAL, rand);
    return applyOkeyMove(s, seat, { a: take ? 'take' : 'draw' }, now, auto);
  }
  const fin = findFinish(rack, TILES, okey);
  if (fin) return applyOkeyMove(s, seat, { a: 'finish', id: fin.discard }, now, auto);
  return applyOkeyMove(
    s,
    seat,
    { a: 'discard', id: botDiscard(rack, TILES, okey, rand) },
    now,
    auto,
  );
}

/**
 * Plays the seats the referee owns (bots and away players) until a present player is on turn
 * or the hand ends. Returns how many moves it played.
 */
export function playOkeyBots(s: OkeyState, now: number, rand: () => number): number {
  let moves = 0;
  // a hand has at most 106 draws; the cap only guards against a rules bug looping forever
  while ((s.phase === 'draw' || s.phase === 'discard') && refereePlays(s, s.turn) && moves < 400) {
    const r = autoMove(s, now, rand, !s.bots[s.turn]);
    if (!r.ok) break;
    moves++;
  }
  return moves;
}

/**
 * Anyone at the table may ask for this once the player on turn is past their clock and the
 * grace: the referee plays the rest of that turn (draw, then finish or throw) and then any bots.
 */
export function timeoutOkeyTurn(s: OkeyState, now: number, rand: () => number): OkeyResult {
  if (s.phase === 'done') return refuse('match-over');
  if (s.phase === 'over') return refuse('hand-over');
  if (now - s.turnStartedAt < s.turnMs + OKEY_TIMEOUT_GRACE_MS) return refuse('too-early');
  const seat = s.turn;
  while ((s.phase === 'draw' || s.phase === 'discard') && s.turn === seat) {
    const r = autoMove(s, now, rand, true);
    if (!r.ok) return r;
  }
  playOkeyBots(s, now, rand);
  return ok;
}

/** A player left (or came back): the referee plays their seat meanwhile. */
export function setOkeyAway(s: OkeyState, seat: number, away: boolean): void {
  if (seat >= 0 && seat < OKEY_SEATS) s.away[seat] = away;
}

export function okeyPublicView(s: OkeyState): OkeyPublicView {
  return {
    v: 1,
    hand: s.hand,
    handsPerMatch: s.handsPerMatch,
    dealer: s.dealer,
    turn: s.turn,
    phase: s.phase,
    indicator: s.indicator,
    okey: { ...s.okey },
    discards: s.discards.map((d) => [...d]),
    pile: s.pile.length,
    racks: s.racks.map((r) => r.length),
    scores: [...s.scores],
    log: s.log.map((e) => ({ ...e })),
    turnStartedAt: s.turnStartedAt,
    turnMs: s.turnMs,
    away: [...s.away],
    win: s.win ? { ...s.win, rack: [...s.win.rack] } : null,
  };
}

export function okeyRackView(s: OkeyState, seat: number): OkeyRackView {
  return { hand: s.hand, rack: [...(s.racks[seat] ?? [])] };
}
