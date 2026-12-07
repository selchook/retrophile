import { OKEY_TIMEOUT_GRACE_MS } from '@ayvago/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  NO_REFEREE_PART,
  okeyRefereeEnabled,
  readRefereePart,
  refereeFailure,
  refereeStateMessage,
  tableActInput,
  claimedTurnStart,
  earlyTimeoutAnswer,
  tableReferee,
  timeoutClaimDelay,
  TIMEOUT_CLAIM_MARGIN_MS,
  TIMEOUT_CLAIM_STAGGER_MS,
} from './referee-data';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the switch (NEXT_PUBLIC_OKEY_REFEREE)', () => {
  it('is off unless set to 1', () => {
    vi.stubEnv('NEXT_PUBLIC_OKEY_REFEREE', '');
    expect(okeyRefereeEnabled()).toBe(false);
    vi.stubEnv('NEXT_PUBLIC_OKEY_REFEREE', 'true');
    expect(okeyRefereeEnabled()).toBe(false);
    vi.stubEnv('NEXT_PUBLIC_OKEY_REFEREE', '1');
    expect(okeyRefereeEnabled()).toBe(true);
  });

  it('referees Okey tables only, and only when on', () => {
    expect(tableReferee('okey', true)).toBe('okey');
    expect(tableReferee('okey', false)).toBeNull();
    expect(tableReferee('tavla', true)).toBeNull();
    expect(tableReferee('bridgefixture', true)).toBeNull();
  });
});

describe('readRefereePart', () => {
  it('parses the JSON of a view or rack with its rev', () => {
    expect(readRefereePart({ data: '{"hand":1,"rack":[3,4]}', rev: 7 })).toEqual({
      value: { hand: 1, rack: [3, 4] },
      rev: 7,
    });
  });

  it('reads nothing before a match exists or from bad data', () => {
    expect(readRefereePart(null)).toEqual(NO_REFEREE_PART);
    expect(readRefereePart('x')).toEqual(NO_REFEREE_PART);
    expect(readRefereePart({ data: '{oops', rev: 2 })).toEqual({ value: null, rev: 2 });
    expect(readRefereePart({ data: '[1,2]', rev: 2 })).toEqual({ value: null, rev: 2 });
    expect(readRefereePart({ data: 'null', rev: -3 })).toEqual({ value: null, rev: 0 });
    expect(readRefereePart({ data: { hand: 1 }, rev: 1.5 })).toEqual({ value: null, rev: 0 });
  });
});

describe('refereeStateMessage', () => {
  it('builds GHA_REFEREE_STATE from the two parts and the seat', () => {
    const view = readRefereePart({ data: '{"turn":2,"phase":"draw"}', rev: 5 });
    const rack = readRefereePart({ data: '{"hand":0,"rack":[1]}', rev: 4 });
    expect(refereeStateMessage(view, rack, 2)).toEqual({
      type: 'GHA_REFEREE_STATE',
      view: { turn: 2, phase: 'draw' },
      viewRev: 5,
      rack: { hand: 0, rack: [1] },
      rackRev: 4,
      seat: 2,
    });
    expect(refereeStateMessage(NO_REFEREE_PART, NO_REFEREE_PART, 0)).toEqual({
      type: 'GHA_REFEREE_STATE',
      view: null,
      viewRev: 0,
      rack: null,
      rackRev: 0,
      seat: 0,
    });
  });
});

describe('tableActInput', () => {
  it('adds the page’s table code and keeps the act’s own field only', () => {
    expect(tableActInput('ABC234', { act: 'start' })).toEqual({ code: 'ABC234', act: 'start' });
    expect(tableActInput('ABC234', { act: 'timeout', hand: 3 })).toEqual({
      code: 'ABC234',
      act: 'timeout',
    });
    expect(tableActInput('ABC234', { act: 'move', move: { a: 'take' }, hand: 1 })).toEqual({
      code: 'ABC234',
      act: 'move',
      move: { a: 'take' },
    });
    expect(tableActInput('ABC234', { act: 'next', hand: 2 })).toEqual({
      code: 'ABC234',
      act: 'next',
      hand: 2,
    });
  });
});

describe('tableActInput for a timeout claim (slice 5.66)', () => {
  it('names the start of the turn on the page’s view, when there is one', () => {
    expect(tableActInput('ABC234', { act: 'timeout' }, { turnStartedAt: 1234, turn: 2 })).toEqual({
      code: 'ABC234',
      act: 'timeout',
      at: 1234,
    });
    expect(tableActInput('ABC234', { act: 'timeout' }, null)).toEqual({
      code: 'ABC234',
      act: 'timeout',
    });
    expect(tableActInput('ABC234', { act: 'timeout' }, { turnStartedAt: 'x' })).toEqual({
      code: 'ABC234',
      act: 'timeout',
    });
    // Other acts never carry it.
    expect(tableActInput('ABC234', { act: 'start' }, { turnStartedAt: 1234 })).toEqual({
      code: 'ABC234',
      act: 'start',
    });
  });

  it('reads the turn start only when it is a finite, non-negative number', () => {
    expect(claimedTurnStart({ turnStartedAt: 5 })).toBe(5);
    expect(claimedTurnStart({ turnStartedAt: -1 })).toBeUndefined();
    expect(claimedTurnStart({ turnStartedAt: Number.NaN })).toBeUndefined();
    expect(claimedTurnStart(null)).toBeUndefined();
  });
});

describe('refereeFailure', () => {
  it('passes the referee’s reason and rev on', () => {
    expect(
      refereeFailure({
        code: 'functions/failed-precondition',
        details: { reason: 'not-your-turn', rev: 12 },
      }),
    ).toEqual({ ok: false, reason: 'not-your-turn', rev: 12 });
    expect(
      refereeFailure({ code: 'functions/permission-denied', details: { reason: 'not-host' } }),
    ).toEqual({ ok: false, reason: 'not-host' });
  });

  it('names network errors by their code, and anything else as failed', () => {
    expect(refereeFailure({ code: 'functions/unavailable' })).toEqual({
      ok: false,
      reason: 'unavailable',
    });
    expect(refereeFailure({ code: 'functions/deadline-exceeded', details: { rev: -1 } })).toEqual({
      ok: false,
      reason: 'deadline-exceeded',
    });
    expect(refereeFailure(new Error('boom'))).toEqual({ ok: false, reason: 'failed' });
    expect(refereeFailure(null)).toEqual({ ok: false, reason: 'failed' });
  });
});

describe('timeoutClaimDelay', () => {
  const view = { phase: 'draw', turn: 1, turnStartedAt: 100_000, turnMs: 30_000 };
  const deadline = 100_000 + 30_000 + OKEY_TIMEOUT_GRACE_MS + TIMEOUT_CLAIM_MARGIN_MS;

  it('waits for the clock, the grace and a margin; the next seat first', () => {
    expect(timeoutClaimDelay(view, 2, 100_000)).toBe(deadline - 100_000);
    expect(timeoutClaimDelay(view, 3, 100_000)).toBe(deadline - 100_000 + TIMEOUT_CLAIM_STAGGER_MS);
    expect(timeoutClaimDelay(view, 0, 100_000)).toBe(
      deadline - 100_000 + 2 * TIMEOUT_CLAIM_STAGGER_MS,
    );
    // The player on turn claims last.
    expect(timeoutClaimDelay(view, 1, 100_000)).toBe(
      deadline - 100_000 + 3 * TIMEOUT_CLAIM_STAGGER_MS,
    );
    // At a table of two the other seat is next.
    expect(timeoutClaimDelay({ ...view, turn: 0 }, 1, 100_000, 2)).toBe(deadline - 100_000);
  });

  it('claims at once when the deadline has passed', () => {
    expect(timeoutClaimDelay(view, 2, deadline + 60_000)).toBe(0);
    expect(timeoutClaimDelay({ ...view, phase: 'discard' }, 2, deadline)).toBe(0);
  });

  it('claims nothing without a turn running', () => {
    expect(timeoutClaimDelay(null, 2, 0)).toBeNull();
    expect(timeoutClaimDelay(view, -1, 0)).toBeNull();
    expect(timeoutClaimDelay({ ...view, phase: 'over' }, 2, 0)).toBeNull();
    expect(timeoutClaimDelay({ ...view, phase: 'done' }, 2, 0)).toBeNull();
    expect(timeoutClaimDelay({ ...view, turn: 4 }, 2, 0)).toBeNull();
    expect(timeoutClaimDelay({ ...view, turnStartedAt: '1' }, 2, 0)).toBeNull();
    expect(timeoutClaimDelay({ ...view, turnMs: 0 }, 2, 0)).toBeNull();
  });
});

describe('earlyTimeoutAnswer', () => {
  const view = { phase: 'discard', turn: 2, turnStartedAt: 100_000, turnMs: 15_000 };
  const deadline = 100_000 + 15_000 + OKEY_TIMEOUT_GRACE_MS;

  it('answers too-early while the turn on the view is inside its clock and the grace', () => {
    expect(earlyTimeoutAnswer(view, 16, 100_400)).toEqual({
      ok: false,
      reason: 'too-early',
      rev: 16,
    });
    expect(earlyTimeoutAnswer(view, undefined, deadline - 1)).toEqual({
      ok: false,
      reason: 'too-early',
    });
  });

  it('leaves an overdue turn, a finished hand and unusable views to the referee', () => {
    expect(earlyTimeoutAnswer(view, 16, deadline)).toBeNull();
    expect(earlyTimeoutAnswer({ ...view, phase: 'over' }, 16, 100_400)).toBeNull();
    expect(earlyTimeoutAnswer({ ...view, phase: 'done' }, 16, 100_400)).toBeNull();
    expect(earlyTimeoutAnswer(null, 16, 100_400)).toBeNull();
    expect(earlyTimeoutAnswer({ ...view, turnStartedAt: 'x' }, 16, 100_400)).toBeNull();
    expect(earlyTimeoutAnswer({ ...view, turnMs: 0 }, 16, 100_400)).toBeNull();
  });
});
