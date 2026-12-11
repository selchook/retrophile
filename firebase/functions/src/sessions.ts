import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import type { CallableRequest } from 'firebase-functions/v2/https';
import {
  isBetterScore,
  resolveModeBoard,
  type ModeId,
} from '../../../packages/shared/src/leaderboard';
import { MODE_BOARD_ID, scoreSubmitMode } from '../../../packages/shared/src/manifest';
import { db } from './admin';
import { requirePlayer } from './appcheck';
import { fail } from './errors';
import { leaderboardGame, type LeaderboardGame } from './games';
import {
  applyScore,
  boardRef,
  entryRef,
  playerCard,
  rankOf,
  refreshPlayerRows,
} from './leaderboards';
import { awardPracticeProgress, awardProgress, type ProgressResult } from './progress';
import { countAbandon, countedSeconds, countFinish, countStart, MAX_COUNTED_RUN_MS } from './stats';

// Score sessions (docs/specs/leaderboards.md §7). A run starts with startSession when the game
// reports GHA_SESSION_START and ends with finishSession on GHA_END, or with abandonSession when
// the player leaves it (slice 5.22). sessions/{id} is written by these functions only; the client
// holds the session id and a random token.
//
// Status: open → finishing → finished | flagged | rejected   (finishSession)
//         open → abandoned | expired                         (abandonSession)
//         open → expired                                     (cleanupSessions, no signal came)

/** Sessions a player may start per game per hour. */
export const SESSIONS_PER_HOUR = 60;
/** A session older than this can no longer be finished or abandoned. */
export const SESSION_MAX_AGE_MS = 6 * 60 * 60 * 1000;
/** Allowed difference between the run length the client measured and the server's clock. */
const DURATION_TOLERANCE = 0.1;
const DURATION_SLACK_MS = 3000;
/** A score this many times the all-time #1 is held for review once the board is established. */
const OUTLIER_FACTOR = 3;
const OUTLIER_MIN_PLAYERS = 10;

const hash = (token: string) => createHash('sha256').update(token).digest();

/** startSession({ gameId }) → { sessionId, token } */
export async function startSession(request: CallableRequest<unknown>) {
  const caller = await requirePlayer(request);
  const data = request.data as { gameId?: unknown } | null;
  const gameId = typeof data?.gameId === 'string' ? data.gameId : '';
  const game = leaderboardGame(gameId);
  if (!game) throw fail('not-found', 'unknown-game');

  const now = Date.now();
  const recent = await db()
    .collection('sessions')
    .where('uid', '==', caller.uid)
    .where('gameId', '==', gameId)
    .where('startedAt', '>', Timestamp.fromMillis(now - 60 * 60 * 1000))
    .count()
    .get();
  if (recent.data().count >= SESSIONS_PER_HOUR) throw fail('resource-exhausted', 'rate-limited');

  const token = randomBytes(24).toString('base64url');
  const ref = db().collection('sessions').doc();
  const batch = db().batch();
  batch.set(ref, {
    uid: caller.uid,
    gameId,
    tokenHash: hash(token).toString('hex'),
    status: 'open',
    startedAt: Timestamp.fromMillis(now),
    // Share of sessions that carry a verified App Check token, watched before enforcing.
    appCheck: request.app !== undefined,
  });
  // The game's day and the player's own starts (slice 5.22) count with the session.
  countStart(batch, caller.uid, gameId, now);
  await batch.commit();
  return { sessionId: ref.id, token };
}

const SESSION_ID = /^[A-Za-z0-9]{1,40}$/;

export type AbandonResult = { status: 'abandoned'; seconds: number } | { status: 'expired' };

/**
 * abandonSession({ sessionId, token, durationMs }) → AbandonResult (slice 5.22). The player left
 * a run without GHA_END: a new run started, the game page closed or the tab went away (sent with
 * `fetch(..., { keepalive: true })`). The run's time counts, never a play: the smallest of the
 * client's visible time, the server's clock and MAX_COUNTED_RUN_MS. Closing and counting happen
 * in one transaction that only an open session passes, so a run is finished or abandoned, once.
 */
export async function abandonSession(request: CallableRequest<unknown>): Promise<AbandonResult> {
  const caller = await requirePlayer(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const { sessionId, token, durationMs } = data;
  if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) {
    throw fail('invalid-argument', 'session');
  }
  if (typeof token !== 'string' || token.length > 64) throw fail('invalid-argument', 'token');
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs < 0) {
    throw fail('invalid-argument', 'duration');
  }

  const now = Date.now();
  const sessionRef = db().doc(`sessions/${sessionId}`);
  return db().runTransaction(async (tx) => {
    const snapshot = await tx.get(sessionRef);
    if (!snapshot.exists) throw fail('not-found', 'no-session');
    if (snapshot.get('uid') !== caller.uid) throw fail('permission-denied', 'not-yours');
    if (snapshot.get('status') !== 'open') throw fail('failed-precondition', 'closed');
    const expected = Buffer.from(snapshot.get('tokenHash') as string, 'hex');
    if (!timingSafeEqual(hash(token), expected)) throw fail('permission-denied', 'bad-token');

    const serverMs = now - (snapshot.get('startedAt') as Timestamp).toMillis();
    const gameId = snapshot.get('gameId') as string;
    const closed = { closedAt: Timestamp.fromMillis(now), durationMs, serverDurationMs: serverMs };
    // Too old to say anything about (like finishSession), or a game that left the catalog.
    if (serverMs > SESSION_MAX_AGE_MS || !leaderboardGame(gameId)) {
      tx.update(sessionRef, { status: 'expired', ...closed });
      return { status: 'expired' };
    }
    const seconds = countedSeconds(Math.min(durationMs, serverMs));
    tx.update(sessionRef, { status: 'abandoned', countedSeconds: seconds, ...closed });
    countAbandon(tx, caller.uid, gameId, seconds, now);
    return { status: 'abandoned', seconds };
  });
}

/**
 * cleanupSessions' part (slice 5.22): open sessions older than SESSION_MAX_AGE_MS got neither
 * GHA_END nor an abandon signal (a crashed tab, a lost connection, a browser without keepalive).
 * Their play time is unknown, so they count nothing; they are only marked `expired`, so the open
 * ones are runs that may still end. Returns the number of sessions marked.
 */
export async function expireOpenSessions(now = Date.now()): Promise<number> {
  const stale = db()
    .collection('sessions')
    .where('status', '==', 'open')
    .where('startedAt', '<', Timestamp.fromMillis(now - SESSION_MAX_AGE_MS))
    .limit(400);
  let expired = 0;
  for (;;) {
    const page = await stale.get();
    if (page.empty) break;
    const batch = db().batch();
    page.docs.forEach((doc) =>
      batch.update(doc.ref, { status: 'expired', closedAt: Timestamp.fromMillis(now) }),
    );
    await batch.commit();
    expired += page.size;
    if (page.size < 400) break;
  }
  return expired;
}

export type FinishResult =
  | { status: 'rejected'; reason: string }
  | { status: 'flagged' }
  | {
      status: 'recorded';
      /**
       * The mode board the score went to (protocol 2.9, docs/adr/0032-mode-boards.md); absent
       * for the game's default board. `boards` describes that board's weekly and all-time pair.
       */
      board?: string;
      boards: Record<
        'season' | 'all',
        {
          improved: boolean;
          best: number;
          /**
           * The player's best on this board before the run; null for their first score there
           * (slice 5.13: the game player marks a personal best only when one was beaten).
           */
          previous: number | null;
          rank: number;
          previousRank: number | null;
        }
      >;
      /** XP, level and achievements the run earned (docs/adr/0016-achievements-and-xp.md). */
      progress: ProgressResult;
    }
  | {
      /**
       * An accepted practice run (difficulty Easy, docs/adr/0018-difficulty-easy-is-practice.md):
       * validated like any run, counted in the play stats and progress, but never on a board.
       * Only returned when the caller sent `practice: true`, so older clients never see it.
       */
      status: 'practice';
      progress: ProgressResult;
    };

type Verdict = { reject: string | null; flags: string[] };

/**
 * Checks a finished run against the game's limits. Impossible results are rejected; suspicious
 * ones are flagged for review. During a game's calibration window the speed and maximum limits
 * flag instead of reject, so the limits can be tuned on real play.
 *
 * A progress game (`scoring.submit: 'progress'`, docs/adr/0036-progress-scores.md) reports a
 * running total kept across visits, so the speed limit applies to what this run added: the gain
 * over `previousBest`, the player's all-time best on the run's board before it (the whole score
 * for a first score). `maxScore`, `minDurationMs` and the other checks read the score as for any
 * game.
 */
export function judgeRun(options: {
  game: LeaderboardGame;
  score: number;
  clientMs: number;
  serverMs: number;
  allTimeBest: number | null;
  allTimePlayers: number;
  /** Progress games only: the player's all-time best on the run's board (null: none yet). */
  previousBest?: number | null;
  now: number;
}): Verdict {
  const { game, score, clientMs, serverMs, allTimeBest, allTimePlayers, now } = options;
  const { scoring } = game;
  const gained =
    scoreSubmitMode(scoring) === 'progress'
      ? Math.max(0, score - (options.previousBest ?? 0))
      : score;
  const calibrating = now < game.calibrationEndsAt;
  const flags: string[] = [];
  const limit = (reason: string): Verdict | null => {
    if (calibrating) {
      flags.push(reason);
      return null;
    }
    return { reject: reason, flags };
  };

  if (serverMs < scoring.minDurationMs) return { reject: 'too-short', flags };
  if (score > scoring.maxScore) {
    const verdict = limit('max-score');
    if (verdict) return verdict;
  }
  if (gained / Math.max(serverMs / 1000, 1) > scoring.maxPerSecond) {
    const verdict = limit('too-fast');
    if (verdict) return verdict;
  }
  if (Math.abs(clientMs - serverMs) > serverMs * DURATION_TOLERANCE + DURATION_SLACK_MS) {
    flags.push('duration-mismatch');
  }
  if (allTimeBest !== null && allTimePlayers >= OUTLIER_MIN_PLAYERS) {
    const outlier =
      scoring.order === 'desc'
        ? score > allTimeBest * OUTLIER_FACTOR
        : score < allTimeBest / OUTLIER_FACTOR;
    if (outlier) flags.push('outlier');
  }
  return { reject: null, flags };
}

/**
 * finishSession({ sessionId, token, score, durationMs, continues, practice?, board? }) →
 * FinishResult. `practice: true` marks a run played on Easy (protocol 2.6): it goes through the
 * same checks, then earns reduced progress and no board (docs/adr/0018-difficulty-easy-is-practice.md).
 * `board` is the mode board the game named (protocol 2.9, docs/adr/0032-mode-boards.md): checked
 * against the game's catalog entry; an id the game does not list is its default board.
 */
export async function finishSession(request: CallableRequest<unknown>): Promise<FinishResult> {
  const caller = await requirePlayer(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const { sessionId, token, score, durationMs } = data;
  const continues = data.continues ?? 0;
  const practice = data.practice ?? false;
  const board = data.board ?? null;
  if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) {
    throw fail('invalid-argument', 'session');
  }
  if (typeof token !== 'string' || token.length > 64) throw fail('invalid-argument', 'token');
  if (typeof score !== 'number' || !Number.isFinite(score) || score < 0) {
    throw fail('invalid-argument', 'score');
  }
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs < 0) {
    throw fail('invalid-argument', 'duration');
  }
  if (continues !== 0 && continues !== 1) throw fail('invalid-argument', 'continues');
  if (typeof practice !== 'boolean') throw fail('invalid-argument', 'practice');
  if (board !== null && (typeof board !== 'string' || !MODE_BOARD_ID.test(board))) {
    throw fail('invalid-argument', 'board');
  }

  const now = Date.now();
  const sessionRef = db().doc(`sessions/${sessionId}`);
  // Claim the session atomically so one run can never be finished twice.
  const session = await db().runTransaction(async (tx) => {
    const snapshot = await tx.get(sessionRef);
    if (!snapshot.exists) throw fail('not-found', 'no-session');
    if (snapshot.get('uid') !== caller.uid) throw fail('permission-denied', 'not-yours');
    if (snapshot.get('status') !== 'open') throw fail('failed-precondition', 'closed');
    const expected = Buffer.from(snapshot.get('tokenHash') as string, 'hex');
    if (!timingSafeEqual(hash(token), expected)) throw fail('permission-denied', 'bad-token');
    tx.update(sessionRef, { status: 'finishing', finishedAt: Timestamp.fromMillis(now) });
    return snapshot.data()!;
  });

  const serverMs = now - (session.startedAt as Timestamp).toMillis();
  const game = leaderboardGame(session.gameId as string);
  // The run's board: a mode board the game lists, else its default board (null).
  const mode: ModeId = game ? resolveModeBoard(game.boards, board) : null;
  if (game && board !== null && mode === null && board !== game.boards[0]?.id) {
    logger.info('Unknown board, default board used', { sessionId, gameId: game.gameId, board });
  }
  // A progress game's run (docs/adr/0036-progress-scores.md): its score is a running total, and
  // the session keeps the best it was judged against for audits.
  const progressRun = game ? scoreSubmitMode(game.scoring) === 'progress' : false;
  let previousBest: number | null = null;
  const close = (fields: Record<string, unknown>) =>
    sessionRef.update({
      score,
      durationMs,
      serverDurationMs: serverMs,
      continues,
      ...(practice ? { practice: true } : {}),
      ...(mode ? { board: mode } : {}),
      ...(progressRun ? { submit: 'progress', previousBest } : {}),
      ...fields,
    });

  if (!game) {
    await close({ status: 'rejected', reason: 'unknown-game' });
    return { status: 'rejected', reason: 'unknown-game' };
  }
  if (serverMs > SESSION_MAX_AGE_MS) {
    await close({ status: 'rejected', reason: 'expired' });
    return { status: 'rejected', reason: 'expired' };
  }
  // Every finished run counts as play time, whatever happens to its score.
  await countFinish(caller.uid, game.gameId, serverMs, now);

  // The outlier check compares with the #1 of the run's own all-time board. A progress game's
  // speed limit reads the player's own best there.
  const [allTime, ownEntry] = await Promise.all([
    boardRef(game.gameId, 'all', mode).get(),
    progressRun ? entryRef(game.gameId, 'all', caller.uid, mode).get() : null,
  ]);
  const top = (allTime.get('top') as { score: number }[] | undefined) ?? [];
  const ownBest = ownEntry?.get('score') as unknown;
  if (typeof ownBest === 'number' && Number.isFinite(ownBest)) previousBest = ownBest;
  const verdict = judgeRun({
    game,
    score,
    clientMs: durationMs,
    serverMs,
    allTimeBest: top[0]?.score ?? null,
    allTimePlayers: top.length,
    previousBest,
    now,
  });

  if (verdict.reject) {
    await close({ status: 'rejected', reason: verdict.reject, flags: verdict.flags });
    return { status: 'rejected', reason: verdict.reject };
  }
  if (verdict.flags.length > 0 && practice) {
    // Same checks, but nothing to review: approving a flag would rank an Easy score. The flags
    // stay on the session for audits and the run earns nothing, like any flagged run.
    await close({ status: 'flagged', flags: verdict.flags });
    logger.warn('Practice run flagged', { sessionId, gameId: game.gameId, flags: verdict.flags });
    return { status: 'flagged' };
  }
  if (verdict.flags.length > 0) {
    const profile = await db().doc(`users/${caller.uid}`).get();
    await db()
      .doc(`scoreFlags/${sessionId}`)
      .set({
        uid: caller.uid,
        ...playerCard(profile.data()),
        gameId: game.gameId,
        score,
        durationMs,
        serverDurationMs: serverMs,
        continued: continues > 0,
        // Approving the flag puts the score on this board (moderation.ts).
        ...(mode ? { board: mode } : {}),
        reasons: verdict.flags,
        status: 'pending',
        achievedAt: Timestamp.fromMillis(now),
        createdAt: FieldValue.serverTimestamp(),
      });
    await close({ status: 'flagged', flags: verdict.flags });
    logger.warn('Score flagged for review', {
      sessionId,
      gameId: game.gameId,
      flags: verdict.flags,
      ...(mode ? { board: mode } : {}),
    });
    return { status: 'flagged' };
  }

  const seconds = Math.round(Math.min(serverMs, MAX_COUNTED_RUN_MS) / 1000);
  if (practice) {
    // Practice: progress only (reduced XP, no board bonuses), no applyScore and no board.
    const progress = await awardPracticeProgress({ uid: caller.uid, game, seconds, now });
    await close({ status: 'finished', improved: false });
    logUnlocked(caller.uid, game.gameId, progress);
    await refreshOnLevelUp(caller.uid, progress);
    return { status: 'practice', progress };
  }

  // The accepted score and its progress (XP, level, achievements) commit together.
  const earned: { progress?: ProgressResult } = {};
  const outcomes = await applyScore({
    game,
    uid: caller.uid,
    score,
    continued: continues > 0,
    sessionId,
    now,
    mode,
    // XP bonuses and achievements read the run's own board (docs/adr/0032-mode-boards.md).
    hook: awardProgress({
      uid: caller.uid,
      game,
      seconds,
      now,
      onResult: (result) => {
        earned.progress = result;
      },
    }),
  });
  await close({ status: 'finished', improved: outcomes.some((o) => o.improved) });
  const progress = earned.progress!;
  logUnlocked(caller.uid, game.gameId, progress);
  await refreshOnLevelUp(caller.uid, progress);
  return {
    status: 'recorded',
    ...(mode ? { board: mode } : {}),
    boards: await describeBoards(game, mode, outcomes, score, now),
    progress,
  };
}

function logUnlocked(uid: string, gameId: string, progress: ProgressResult) {
  if (progress.unlocked.length > 0) {
    logger.info('Achievements unlocked', { uid, gameId, unlocked: progress.unlocked });
  }
}

/**
 * Board rows show the player's level (slice 5.40). The rows written above carry the level from
 * before the run, and rows on the player's other games keep the old one, so a level-up refreshes
 * every row the player holds. A failure only leaves a row's level behind; the run stands.
 */
async function refreshOnLevelUp(uid: string, progress: ProgressResult) {
  if (!progress.levelUp) return;
  try {
    await refreshPlayerRows(uid);
  } catch (error) {
    logger.warn('Board rows not refreshed after a level-up', { uid, error });
  }
}

async function describeBoards(
  game: LeaderboardGame,
  mode: ModeId,
  outcomes: Awaited<ReturnType<typeof applyScore>>,
  score: number,
  now: number,
) {
  const order = game.scoring.order;
  const described = await Promise.all(
    outcomes.map(async (outcome) => {
      const rank = await rankOf(
        game.gameId,
        outcome.board,
        order,
        outcome.best,
        outcome.achievedAt,
        now,
        mode,
      );
      // The player's new entry now sits above their old score, so the old rank counts it once.
      const previousRank =
        outcome.improved &&
        outcome.previous !== null &&
        isBetterScore(score, outcome.previous, order)
          ? (await rankOf(game.gameId, outcome.board, order, outcome.previous, now, now, mode)) - 1
          : null;
      return [
        outcome.board,
        {
          improved: outcome.improved,
          best: outcome.best,
          previous: outcome.previous,
          rank,
          previousRank,
        },
      ] as const;
    }),
  );
  return Object.fromEntries(described) as Extract<FinishResult, { status: 'recorded' }>['boards'];
}
