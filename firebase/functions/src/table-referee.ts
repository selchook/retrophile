import { randomInt } from 'node:crypto';
import { logger } from 'firebase-functions';
import type { CallableRequest } from 'firebase-functions/v2/https';
import {
  OKEY_SEATS,
  applyOkeyMove,
  newOkeyMatch,
  nextOkeyHand,
  okeyPublicView,
  okeyRackView,
  playOkeyBots,
  setOkeyAway,
  timeoutOkeyTurn,
  type OkeyMove,
  type OkeyResult,
  type OkeyState,
} from '../../../packages/shared/src/okey/referee';
import { rng } from '../../../packages/shared/src/okey/rules';
import { readTableSettings, type TableSettings } from '../../../packages/shared/src/tables';
import { rtdb } from './admin';
import { requirePlayer } from './appcheck';
import { fail } from './errors';

// The Okey referee on the server (docs/adr/0033-server-dealt-okey.md, slice 5.64). An online
// Okey table's match lives in one Realtime Database node that only this function writes:
//
//   tableReferee/{code}
//     createdAt        when the match was dealt (server ms); the hourly cleanup reads it
//     table            tables/{code}/createdAt of the table the match was dealt for (slice 5.65)
//     state            the whole OkeyState as JSON: seed, every rack, the pile. No client reads it.
//     view             { data, rev }: okeyPublicView as JSON; every seated uid reads it
//     racks/{seat}     { data, rev }: okeyRackView of that seat as JSON; only that seat's uid
//
// JSON strings keep RTDB from turning arrays into keyed objects (and dropping empty ones). `rev`
// grows by one on every change and is the same in the view and every rack, so a client knows
// the two belong together. State, view and racks change in one transaction on the node.
//
//   tableActRate/{uid}  { start, count }: the caller's acts in the current minute (no client access)

/** The platform id of Okey (the studio's slug without hyphens). */
export const OKEY_GAME_ID = 'okey';
/** Acts a player may send per minute across all tables (two moves a turn is far below it). */
export const TABLE_ACTS_PER_MINUTE = 60;
const RATE_WINDOW_MS = 60_000;
const TABLE_CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$/;
/** Tile ids run 0..105 (two sets of 4 × 13 and two false jokers). */
const MAX_TILE_ID = 105;
const MAX_HANDS = 11;
const PAGE = 200;

export type TableActInput =
  | { code: string; act: 'start' }
  | { code: string; act: 'move'; move: OkeyMove }
  | { code: string; act: 'timeout'; at?: number }
  | { code: string; act: 'next'; hand: number };

export type TableActResult = { ok: true; rev: number };

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

/** Validates the callable's input; throws `invalid-argument` with the field that is wrong. */
export function readTableActInput(data: unknown): TableActInput {
  const v = asRecord(data);
  if (!v) throw fail('invalid-argument', 'input');
  const code = typeof v.code === 'string' && TABLE_CODE.test(v.code) ? v.code : null;
  if (!code) throw fail('invalid-argument', 'code');
  switch (v.act) {
    case 'start':
      return { code, act: 'start' };
    case 'timeout': {
      // Optional: the start of the turn the caller claims (the view's turnStartedAt).
      if (v.at === undefined) return { code, act: 'timeout' };
      if (typeof v.at !== 'number' || !Number.isSafeInteger(v.at) || v.at < 0) {
        throw fail('invalid-argument', 'at');
      }
      return { code, act: 'timeout', at: v.at };
    }
    case 'move': {
      const m = asRecord(v.move);
      if (m?.a === 'draw' || m?.a === 'take') return { code, act: 'move', move: { a: m.a } };
      if (
        (m?.a === 'discard' || m?.a === 'finish') &&
        Number.isInteger(m.id) &&
        (m.id as number) >= 0 &&
        (m.id as number) <= MAX_TILE_ID
      ) {
        return { code, act: 'move', move: { a: m.a, id: m.id as number } };
      }
      throw fail('invalid-argument', 'move');
    }
    case 'next': {
      if (!Number.isInteger(v.hand) || (v.hand as number) < 0 || (v.hand as number) >= MAX_HANDS) {
        throw fail('invalid-argument', 'hand');
      }
      return { code, act: 'next', hand: v.hand as number };
    }
    default:
      throw fail('invalid-argument', 'act');
  }
}

/** The hand or the match has ended: no turn is running. */
const isOver = (s: OkeyState): boolean => s.phase === 'over' || s.phase === 'done';

/** A seat at the table as the referee needs it. */
export type RefereeSeat = { uid: string | null; bot: boolean };

/** The four seats of a raw tables/{code} value (missing seats are empty). */
export function readRefereeSeats(table: Record<string, unknown>): RefereeSeat[] {
  // The database keeps dense seat keys as an array.
  const seats = (
    typeof table.seats === 'object' && table.seats !== null ? table.seats : {}
  ) as Record<string, unknown>;
  return Array.from({ length: OKEY_SEATS }, (_, i) => {
    const seat = asRecord(seats[String(i)]);
    if (seat?.bot === true) return { uid: null, bot: true };
    return { uid: typeof seat?.uid === 'string' ? seat.uid : null, bot: false };
  });
}

/**
 * The bots' random source, derived from the state alone, so a transaction that runs again on the
 * same data plays the same moves.
 */
function botRand(s: OkeyState): () => number {
  return rng(
    (s.seed ^ Math.imul(s.log.length + 1, 0x9e3779b1) ^ Math.imul(s.hand + 1, 0x85ebca6b)) >>> 0,
  );
}

const playBots = (s: OkeyState, now: number) => playOkeyBots(s, now, botRand(s));

/**
 * Marks every human seat away whose player is not at the table page (no uid in the seat, or the
 * uid missing from tables/{code}/online), and back when they return. The caller's own seat is
 * present: they are acting right now.
 */
function syncAway(s: OkeyState, seats: RefereeSeat[], online: Set<string>, callerSeat: number) {
  for (let seat = 0; seat < OKEY_SEATS; seat++) {
    if (s.bots[seat]) continue;
    const uid = seats[seat]?.uid ?? null;
    const present = seat === callerSeat || (uid !== null && online.has(uid));
    setOkeyAway(s, seat, !present);
  }
}

export type RefereeContext = {
  callerSeat: number;
  /**
   * tables/{code}/createdAt: which table the stored match belongs to. A table plays one session
   * (it never goes back to `open`), so a match stored for another value is from an earlier table
   * that had the same code and counts as no match.
   */
  table: number;
  seats: RefereeSeat[];
  online: Set<string>;
  settings: TableSettings;
  /** The secret seed for a new match (drawn once per call, outside the transaction). */
  seed: number;
  now: number;
};

export type RefereeStep = {
  state: OkeyState | null;
  changed: boolean;
  /** null: the act was applied (or had already been). */
  refusal: string | null;
  /** A new match was dealt (the first, or one after a match that ended). */
  dealt: boolean;
};

function dealMatch(ctx: RefereeContext): OkeyState {
  const s = newOkeyMatch({
    seed: ctx.seed,
    bots: ctx.seats.map((seat) => seat.bot),
    handsPerMatch: ctx.settings.hands,
    turnSeconds: ctx.settings.turnSeconds,
    now: ctx.now,
  });
  syncAway(s, ctx.seats, ctx.online, ctx.callerSeat);
  playBots(s, ctx.now);
  return s;
}

/**
 * One act against the stored match (pure; the transaction runs it, possibly more than once).
 * `start` deals a match when there is none or the stored one is over (`done`: the table plays
 * another match); otherwise it changes nothing, so two starts deal once. Away seats are synced
 * and played first; a refused act keeps that progress but nothing of its own.
 */
export function refereeStep(
  current: OkeyState | null,
  input: TableActInput,
  ctx: RefereeContext,
): RefereeStep {
  if (!current || (input.act === 'start' && current.phase === 'done')) {
    if (input.act !== 'start') {
      return { state: null, changed: false, refusal: 'no-match', dealt: false };
    }
    return { state: dealMatch(ctx), changed: true, refusal: null, dealt: true };
  }

  const before = JSON.stringify(current);
  let s = JSON.parse(before) as OkeyState;
  syncAway(s, ctx.seats, ctx.online, ctx.callerSeat);
  const turnBefore = `${s.hand}/${s.log.length}/${s.phase}`;
  playBots(s, ctx.now);
  const synced = JSON.stringify(s);
  const progressed = `${s.hand}/${s.log.length}/${s.phase}` !== turnBefore;

  let result: OkeyResult = { ok: true };
  switch (input.act) {
    case 'start':
      break;
    case 'move':
      result = applyOkeyMove(s, ctx.callerSeat, input.move, ctx.now);
      if (result.ok) playBots(s, ctx.now);
      break;
    case 'timeout':
      // An away seat on turn was just played, or the claim names a turn that is already over
      // (another page's claim or a move got there first): the claim is answered.
      if (progressed) break;
      if (input.at !== undefined && (input.at !== s.turnStartedAt || isOver(s))) break;
      result = timeoutOkeyTurn(s, ctx.now, botRand(s));
      break;
    case 'next':
      // A hand someone else already dealt, or a match someone already ended: nothing to do.
      if (input.hand > s.hand) result = { ok: false, reason: 'hand-not-over' };
      else if (input.hand === s.hand && s.phase !== 'done') {
        result = nextOkeyHand(s, ctx.now);
        if (result.ok) playBots(s, ctx.now);
      }
      break;
  }
  if (!result.ok) s = JSON.parse(synced) as OkeyState;
  const after = JSON.stringify(s);
  return {
    state: s,
    changed: after !== before,
    refusal: result.ok ? null : result.reason,
    dealt: false,
  };
}

type RefereeRecord = {
  createdAt: number;
  table: number;
  state: string;
  view: { data: string; rev: number };
  racks: Record<string, { data: string; rev: number }>;
};

/**
 * The stored match of the table created at `table` (tables/{code}/createdAt); a match stored
 * for another table with the same code, or without that mark, reads as none. `rev` always
 * continues, so the views a client already has stay older than the next one.
 */
export function readRecord(
  value: unknown,
  table: number,
): { state: OkeyState | null; rev: number; createdAt: number } {
  const v = asRecord(value);
  const view = asRecord(v?.view);
  const rev = typeof view?.rev === 'number' ? view.rev : 0;
  const createdAt = typeof v?.createdAt === 'number' ? v.createdAt : 0;
  if (typeof v?.state !== 'string' || v.table !== table) return { state: null, rev, createdAt };
  try {
    const state = JSON.parse(v.state) as OkeyState;
    return { state: state?.v === 1 ? state : null, rev, createdAt };
  } catch {
    return { state: null, rev, createdAt };
  }
}

function writeRecord(s: OkeyState, rev: number, createdAt: number, table: number): RefereeRecord {
  const racks: RefereeRecord['racks'] = {};
  for (let seat = 0; seat < OKEY_SEATS; seat++) {
    racks[String(seat)] = { data: JSON.stringify(okeyRackView(s, seat)), rev };
  }
  return {
    createdAt,
    table,
    state: JSON.stringify(s),
    view: { data: JSON.stringify(okeyPublicView(s)), rev },
    racks,
  };
}

/** Counts one act against the caller's minute; refuses past TABLE_ACTS_PER_MINUTE. */
async function countAct(uid: string, now: number): Promise<void> {
  let allowed = false as boolean;
  await rtdb()
    .ref(`tableActRate/${uid}`)
    .transaction(
      (current: unknown) => {
        const v = asRecord(current);
        const start = typeof v?.start === 'number' ? v.start : 0;
        const count = typeof v?.count === 'number' ? v.count : 0;
        if (now - start >= RATE_WINDOW_MS || start > now) {
          allowed = true;
          return { start: now, count: 1 };
        }
        allowed = count < TABLE_ACTS_PER_MINUTE;
        // Written back unchanged when refused, so the server confirms the count it was read from.
        return allowed ? { start, count: count + 1 } : current;
      },
      undefined,
      false,
    );
  if (!allowed) throw fail('resource-exhausted', 'rate-limited');
}

/**
 * tableAct({ code, act, move?, hand? }) → { ok: true, rev }
 *   start    the host deals the match once the table plays; again while it runs: nothing
 *            changes; after the match ended (`done`): the next match
 *   move     the caller's move from their own seat: { a: 'draw' | 'take' } or
 *            { a: 'discard' | 'finish', id }
 *   timeout  anyone seated: the seat on turn is past its clock and the grace; the referee plays it
 *   next     anyone seated, once the hand is over: `hand` is the hand the caller saw end
 * Bots and away seats are played right after. A refused act fails with `failed-precondition` and
 * the referee's reason (`not-your-turn`, `wrong-phase`, `not-in-rack`, `too-early` …).
 */
export async function tableAct(request: CallableRequest<unknown>): Promise<TableActResult> {
  const caller = await requirePlayer(request);
  const input = readTableActInput(request.data);
  const now = Date.now();
  await countAct(caller.uid, now);

  const table = asRecord((await rtdb().ref(`tables/${input.code}`).get()).val());
  if (!table) throw fail('not-found', 'no-table');
  if (table.gameId !== OKEY_GAME_ID) throw fail('failed-precondition', 'not-okey');
  const seats = readRefereeSeats(table);
  const callerSeat = seats.findIndex((seat) => seat.uid === caller.uid);
  if (callerSeat < 0) throw fail('permission-denied', 'not-seated');
  if (input.act === 'start' && table.hostUid !== caller.uid) {
    throw fail('permission-denied', 'not-host');
  }
  if (table.status !== 'playing') throw fail('failed-precondition', 'not-playing');

  const ctx: RefereeContext = {
    callerSeat,
    table: typeof table.createdAt === 'number' ? table.createdAt : 0,
    seats,
    online: new Set(Object.keys(asRecord(table.online) ?? {})),
    settings: readTableSettings(table.settings),
    seed: randomInt(0, 0x1_0000_0000),
    now,
  };

  // Set by the last run of the update below (TypeScript cannot see the callback assign them).
  let refusal = null as string | null;
  let rev = 0;
  let created = false as boolean;
  // The first run may see no data (nothing cached yet). Every run returns a value, never
  // undefined, so the server checks each answer against the data it was computed from and runs
  // the update again on the real data when they differ; an unchanged node is written back as is.
  await rtdb()
    .ref(`tableReferee/${input.code}`)
    .transaction(
      (current: unknown) => {
        const stored = readRecord(current, ctx.table);
        const step = refereeStep(stored.state, input, ctx);
        refusal = step.refusal;
        created = step.dealt;
        if (!step.changed || !step.state) {
          rev = stored.rev;
          return current ?? null;
        }
        rev = stored.rev + 1;
        // A new match is dealt now: the cleanup counts its two hours from here.
        return writeRecord(step.state, rev, step.dealt ? now : stored.createdAt || now, ctx.table);
      },
      undefined,
      false,
    );

  if (refusal) {
    logger.info('Okey act refused', {
      code: input.code,
      act: input.act,
      seat: callerSeat,
      refusal,
    });
    throw fail('failed-precondition', refusal, { rev });
  }
  if (created) logger.info('Okey match dealt', { code: input.code, uid: caller.uid });
  else logger.debug('Okey act', { code: input.code, act: input.act, seat: callerSeat, rev });
  return { ok: true, rev };
}

/**
 * Hourly cleanup next to deleteOldTables: referee nodes of matches dealt before `cutoff` (their
 * table is gone or about to go) and act counters whose minute ended an hour ago. Returns the counts.
 */
export async function deleteOldReferees(
  cutoff: number,
  now = Date.now(),
): Promise<{ matches: number; rates: number }> {
  let matches = 0;
  for (;;) {
    const page = await rtdb()
      .ref('tableReferee')
      .orderByChild('createdAt')
      .endAt(cutoff)
      .limitToFirst(PAGE)
      .get();
    if (!page.exists()) break;
    const updates: Record<string, null> = {};
    page.forEach((match) => {
      updates[`tableReferee/${match.key}`] = null;
    });
    await rtdb().ref().update(updates);
    matches += page.numChildren();
    if (page.numChildren() < PAGE) break;
  }

  const rateCutoff = now - RATE_WINDOW_MS - 60 * 60 * 1000;
  const updates: Record<string, null> = {};
  const counters = await rtdb().ref('tableActRate').get();
  counters.forEach((entry) => {
    const start = entry.child('start').val() as unknown;
    if (typeof start !== 'number' || start < rateCutoff)
      updates[`tableActRate/${entry.key}`] = null;
  });
  if (Object.keys(updates).length > 0) await rtdb().ref().update(updates);
  return { matches, rates: Object.keys(updates).length };
}
