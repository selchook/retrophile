import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Score runs leaving without GHA_END (slice 5.72, docs/adr/0036-progress-scores.md): a progress
// game's run is finished with its last reported score, any other run is abandoned, once.

const calls: Array<{ name: string; data: Record<string, unknown> }> = [];
const answers: Record<string, unknown> = {
  startSession: { sessionId: 'abc123', token: 'secret' },
  finishSession: { status: 'rejected', reason: 'too-short' },
  abandonSession: { status: 'abandoned', seconds: 1 },
};

vi.mock('@/lib/firebase/client', () => ({
  firebaseEnabled: () => true,
  loadFunctions: async () => ({}),
  callableUrl: (name: string) => `https://functions.test/${name}`,
  callableHeaders: async () => ({
    'Content-Type': 'application/json',
    Authorization: 'Bearer id-token',
  }),
}));

vi.mock('firebase/functions', () => ({
  httpsCallable: (_functions: unknown, name: string) => async (data: Record<string, unknown>) => {
    calls.push({ name, data });
    return { data: answers[name] };
  },
}));

const { beginRun } = await import('./session');

const fetchMock = vi.fn(async () => new Response('{}'));
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const named = (name: string) => calls.filter((call) => call.name === name);

beforeEach(() => {
  calls.length = 0;
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('document', {
    hidden: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.stubGlobal('window', {
    setInterval: () => 1,
    clearInterval: () => undefined,
    dispatchEvent: () => true,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A run whose session is registered and whose keepalive headers are read. */
async function registeredRun(submit?: 'end' | 'progress') {
  const run = beginRun('cloverfarm', Promise.resolve(), submit ? { submit } : {});
  await flush();
  await flush();
  return run;
}

describe('leaving a run', () => {
  it('abandons an end game whatever scores it reported', async () => {
    const run = await registeredRun('end');
    run.report(500);
    expect(run.leave()).toBeNull();
    await flush();
    expect(named('abandonSession')).toHaveLength(1);
    expect(named('finishSession')).toHaveLength(0);
  });

  it('treats a run without a submit mode as an end game', async () => {
    const run = await registeredRun();
    run.report(500);
    expect(run.leave()).toBeNull();
    await flush();
    expect(named('abandonSession')).toHaveLength(1);
  });

  it('finishes a progress run with the last score it reported', async () => {
    const run = await registeredRun('progress');
    run.report(100);
    run.report(250);
    const left = run.leave();
    expect(left?.score).toBe(250);
    expect(await left?.result).toEqual({ status: 'rejected', reason: 'too-short' });
    expect(named('finishSession')).toHaveLength(1);
    expect(named('finishSession')[0]?.data).toMatchObject({
      sessionId: 'abc123',
      token: 'secret',
      score: 250,
      continues: 0,
    });
    // No practice or board: a progress run goes to the default board.
    expect(named('finishSession')[0]?.data).not.toHaveProperty('practice');
    expect(named('finishSession')[0]?.data).not.toHaveProperty('board');
    expect(named('abandonSession')).toHaveLength(0);
  });

  it('abandons a progress run that reported no score', async () => {
    const run = await registeredRun('progress');
    expect(run.leave()).toBeNull();
    await flush();
    expect(named('abandonSession')).toHaveLength(1);
    expect(named('finishSession')).toHaveLength(0);
  });

  it('ignores negative, non-finite and late scores', async () => {
    const run = await registeredRun('progress');
    run.report(-5);
    run.report(Number.NaN);
    run.report(Number.POSITIVE_INFINITY);
    expect(run.leave()).toBeNull();
    run.report(300);
    expect(run.leave()).toBeNull();
    await flush();
    expect(named('abandonSession')).toHaveLength(1);
    expect(named('finishSession')).toHaveLength(0);
  });

  it('closes a run once: finished or abandoned, never both', async () => {
    const left = await registeredRun('progress');
    left.report(40);
    expect(left.leave()?.score).toBe(40);
    expect(left.leave()).toBeNull();
    expect(await left.finish(40)).toBeNull();
    await flush();
    expect(named('finishSession')).toHaveLength(1);
    expect(named('abandonSession')).toHaveLength(0);

    // GHA_END first: leaving afterwards does nothing.
    calls.length = 0;
    const ended = await registeredRun('progress');
    ended.report(60);
    await ended.finish(70);
    expect(ended.leave()).toBeNull();
    expect(ended.leave({ pageExit: true })).toBeNull();
    await flush();
    expect(named('finishSession').map((call) => call.data.score)).toEqual([70]);
    expect(named('abandonSession')).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('finishes a progress run on page exit with a keepalive request', async () => {
    const run = await registeredRun('progress');
    run.report(900);
    const left = run.leave({ pageExit: true });
    expect(left?.score).toBe(900);
    expect(await left?.result).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://functions.test/finishSession');
    expect(init).toMatchObject({
      method: 'POST',
      keepalive: true,
      headers: { Authorization: 'Bearer id-token' },
    });
    const body = JSON.parse(String(init.body)) as { data: Record<string, unknown> };
    expect(body.data).toMatchObject({
      sessionId: 'abc123',
      token: 'secret',
      score: 900,
      continues: 0,
    });
    expect(typeof body.data.durationMs).toBe('number');
    // Only the keepalive request: no callable that would die with the page, and no abandon.
    expect(named('finishSession')).toHaveLength(0);
    expect(run.leave({ pageExit: true })).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('abandons a progress run without a score on page exit, with keepalive', async () => {
    const run = await registeredRun('progress');
    expect(run.leave({ pageExit: true })).toBeNull();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://functions.test/abandonSession');
    expect(init.keepalive).toBe(true);
  });

  it('leaves a run not registered yet to the server cleanup on page exit', async () => {
    const run = beginRun('cloverfarm', new Promise(() => undefined), { submit: 'progress' });
    run.report(10);
    expect(run.leave({ pageExit: true })?.score).toBe(10);
    await flush();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(calls).toHaveLength(0);
  });
});
