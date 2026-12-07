// The server referee of an online Okey table as the table page uses it (slice 5.65,
// docs/adr/0033-server-dealt-okey.md). Pure, so tests can import it without Firebase; the
// subscriptions and the callable live in referee.ts.
//
// tableReferee/{code}/view and /racks/{seat} each hold `{ data, rev }`: the public view and the
// seat's rack as JSON strings, with the same `rev` once a change has reached both. The page
// forwards them to the game as GHA_REFEREE_STATE (protocol 2.10) and the game's acts to the
// `tableAct` callable.
import { OKEY_TIMEOUT_GRACE_MS } from '@ayvago/shared';
import type {
  PlatformMessage,
  RefereeAct,
  RefereeKind,
  RefereeMove,
  RefereeRequestId,
} from '@/lib/gha/bridge';

/** The platform id of Okey, the only game with a server referee. */
export const OKEY_GAME_ID = 'okey';

/**
 * The switch for server-dealt Okey (`NEXT_PUBLIC_OKEY_REFEREE=1`, read at build time). Off: no
 * `referee` in GHA_START, no subscriptions, and every act is refused with `disabled`.
 */
export function okeyRefereeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_OKEY_REFEREE === '1';
}

/** The referee that runs this game's tables, or null (the host's game runs them). */
export function tableReferee(gameId: string, enabled: boolean): RefereeKind | null {
  return enabled && gameId === OKEY_GAME_ID ? 'okey' : null;
}

/** One part of the referee node, parsed: null before a match exists (or unreadable data). */
export type RefereePart = { value: Record<string, unknown> | null; rev: number };

export const NO_REFEREE_PART: RefereePart = { value: null, rev: 0 };

/** Reads `{ data, rev }` from tableReferee/{code}/view or /racks/{seat}. */
export function readRefereePart(raw: unknown): RefereePart {
  if (typeof raw !== 'object' || raw === null) return NO_REFEREE_PART;
  const { data, rev } = raw as { data?: unknown; rev?: unknown };
  const revision = typeof rev === 'number' && Number.isSafeInteger(rev) && rev >= 0 ? rev : 0;
  if (typeof data !== 'string') return { value: null, rev: revision };
  try {
    const value: unknown = JSON.parse(data);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? { value: value as Record<string, unknown>, rev: revision }
      : { value: null, rev: revision };
  } catch {
    return { value: null, rev: revision };
  }
}

/** GHA_REFEREE_STATE for this player: the public view, their own rack and their seat. */
export function refereeStateMessage(
  view: RefereePart,
  rack: RefereePart,
  seat: number,
): PlatformMessage {
  return {
    type: 'GHA_REFEREE_STATE',
    view: view.value,
    viewRev: view.rev,
    rack: rack.value,
    rackRev: rack.rev,
    seat,
  };
}

/** The callable's input: the table's code from the page, never from the game. */
export type TableActInput = {
  code: string;
  act: RefereeAct;
  move?: RefereeMove;
  hand?: number;
  /** `timeout` only: the start of the turn being claimed, so a late claim is answered as done. */
  at?: number;
};

/** The start of the turn on a referee view, or undefined when the view has none. */
export function claimedTurnStart(view: Record<string, unknown> | null): number | undefined {
  const at = view?.turnStartedAt;
  return typeof at === 'number' && Number.isFinite(at) && at >= 0 ? at : undefined;
}

export function tableActInput(
  code: string,
  message: { act: RefereeAct; move?: RefereeMove; hand?: number },
  view: Record<string, unknown> | null = null,
): TableActInput {
  if (message.act === 'move') return { code, act: 'move', move: message.move ?? {} };
  if (message.act === 'next') return { code, act: 'next', hand: message.hand ?? 0 };
  if (message.act === 'timeout') {
    // The game claims the turn it shows; the page's view is at least as recent, so the claim
    // names that turn's start and a claim for a turn already played is answered as done.
    const at = claimedTurnStart(view);
    return at === undefined ? { code, act: 'timeout' } : { code, act: 'timeout', at };
  }
  return { code, act: message.act };
}

export type RefereeAnswer = { ok: boolean; reason?: string; rev?: number };

/**
 * The page's own answer to a game's `timeout` claim, or null to ask the referee. While the turn on
 * the page's view is still inside its clock and the grace (`now`: the server's clock as far as the
 * page knows it), the referee would only refuse the claim as `too-early`, so the page answers so
 * itself. This is the game's backup claim reaching the page just after another claim played the
 * overdue turn: the page's view already shows the next turn (slice 5.67).
 */
export function earlyTimeoutAnswer(
  view: Record<string, unknown> | null,
  rev: number | undefined,
  now: number,
): RefereeAnswer | null {
  if (!view) return null;
  const { phase, turnStartedAt, turnMs } = view;
  if (phase !== 'draw' && phase !== 'discard') return null;
  if (typeof turnStartedAt !== 'number' || !Number.isFinite(turnStartedAt)) return null;
  if (typeof turnMs !== 'number' || !Number.isFinite(turnMs) || turnMs <= 0) return null;
  if (now - turnStartedAt >= turnMs + OKEY_TIMEOUT_GRACE_MS) return null;
  return { ok: false, reason: 'too-early', ...(rev === undefined ? {} : { rev }) };
}

/**
 * A failed `tableAct` call as the game hears it: the referee's reason (`not-your-turn`,
 * `too-early` …) and the match's revision from the error's details, else the error code
 * without its `functions/` prefix (`unavailable`, `deadline-exceeded` …), else `failed`.
 */
export function refereeFailure(error: unknown): RefereeAnswer {
  const e = (typeof error === 'object' && error !== null ? error : {}) as {
    code?: unknown;
    details?: unknown;
  };
  const details = (typeof e.details === 'object' && e.details !== null ? e.details : {}) as Record<
    string,
    unknown
  >;
  const rev =
    typeof details.rev === 'number' && Number.isSafeInteger(details.rev) && details.rev >= 0
      ? { rev: details.rev }
      : {};
  if (typeof details.reason === 'string' && details.reason) {
    return { ok: false, reason: details.reason.slice(0, 64), ...rev };
  }
  if (typeof e.code === 'string' && e.code) {
    return { ok: false, reason: e.code.replace(/^functions\//, '').slice(0, 64), ...rev };
  }
  return { ok: false, reason: 'failed', ...rev };
}

/** Between the pages at a table that may claim the same overdue turn, one waits this much more. */
export const TIMEOUT_CLAIM_STAGGER_MS = 1500;
/** Past the referee's own deadline, so a clock a little ahead of the server's is not too early. */
export const TIMEOUT_CLAIM_MARGIN_MS = 500;

/**
 * How long this page waits before it claims the turn on the view as timed out (ADR 0033 §4), or
 * null when there is nothing to claim (no match, the hand or match is over, bad data). Every
 * page at the table may claim; the seat after the one on turn goes first and each further seat
 * waits TIMEOUT_CLAIM_STAGGER_MS longer, so one claim usually settles it (a late claim is only
 * refused as `too-early`). `now`: the server's clock as far as the page knows it.
 */
export function timeoutClaimDelay(
  view: Record<string, unknown> | null,
  mySeat: number,
  now: number,
  seats = 4,
): number | null {
  if (!view || mySeat < 0) return null;
  const { phase, turn, turnStartedAt, turnMs } = view;
  if (phase !== 'draw' && phase !== 'discard') return null;
  if (typeof turn !== 'number' || !Number.isInteger(turn) || turn < 0 || turn >= seats) {
    return null;
  }
  if (typeof turnStartedAt !== 'number' || !Number.isFinite(turnStartedAt)) return null;
  if (typeof turnMs !== 'number' || !Number.isFinite(turnMs) || turnMs <= 0) return null;
  const order = (mySeat - turn - 1 + seats * 2) % seats;
  const due =
    turnStartedAt +
    turnMs +
    OKEY_TIMEOUT_GRACE_MS +
    TIMEOUT_CLAIM_MARGIN_MS +
    order * TIMEOUT_CLAIM_STAGGER_MS;
  return Math.max(0, due - now);
}
