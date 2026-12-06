import { describe, expect, it, vi } from 'vitest';
import {
  createPlatformAdapter,
  isAllowedPlatformOrigin,
  DEFAULT_PLATFORM_ORIGINS,
  type HostEnv,
  type StartConfig,
} from './adapter';

const PLATFORM = 'https://ayvago.com';

const START: StartConfig = {
  mode: 'solo',
  isHost: true,
  playerIndex: 0,
  playerCount: 1,
  theme: 'arcade',
  colorMode: 'dark',
  tokens: { '--accent': '#39ff88', '--bg-card': '#0f141a' },
  locale: 'tr',
  adsEnabled: false,
  protocol: 2,
};

type Handler = (data: unknown, origin: string, fromParent: boolean) => void;

// Fake host: records posted messages and lets tests deliver messages to the game.
function fakeEnv(overrides: Partial<HostEnv> = {}) {
  const handlers = new Set<Handler>();
  const posted: { message: Record<string, unknown>; origin: string }[] = [];
  const styles: Record<string, string> = {};
  const env: HostEnv = {
    embedded: true,
    parentOrigin: PLATFORM,
    language: 'en',
    post: (message, origin) => posted.push({ message, origin }),
    listen: (handler) => {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
    setTimeout: (cb, ms) => setTimeout(cb, ms),
    clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
    rootStyle: { setProperty: (name, value) => (styles[name] = value) },
    ...overrides,
  };
  const deliver = (data: unknown, origin = PLATFORM, fromParent = true) =>
    handlers.forEach((h) => h(data, origin, fromParent));
  return { env, posted, deliver, styles };
}

async function connected(config: StartConfig = START) {
  const host = fakeEnv();
  const pending = createPlatformAdapter({ gameId: 'orbsurge', env: host.env });
  host.deliver({ type: 'GHA_START', config });
  return { adapter: await pending, ...host };
}

describe('origin allow-list', () => {
  it('accepts the platform and its preview deployments', () => {
    expect(isAllowedPlatformOrigin('https://ayvago.com', DEFAULT_PLATFORM_ORIGINS)).toBe(true);
    expect(
      isAllowedPlatformOrigin('https://ayvago-git-main.vercel.app', DEFAULT_PLATFORM_ORIGINS),
    ).toBe(true);
  });

  it('rejects look-alike origins', () => {
    for (const origin of [
      'https://ayvago.com.evil.example',
      'https://evil-ayvago.com',
      'https://ayvago-x.vercel.app.evil.example',
      'http://ayvago.com',
    ]) {
      expect(isAllowedPlatformOrigin(origin, DEFAULT_PLATFORM_ORIGINS), origin).toBe(false);
    }
  });
});

describe('createPlatformAdapter', () => {
  it('is standalone when not embedded', async () => {
    const { env, posted } = fakeEnv({ embedded: false, parentOrigin: null, language: 'tr' });
    const adapter = await createPlatformAdapter({ gameId: 'x', env });
    expect(adapter.name).toBe('standalone');
    expect(adapter.locale).toBe('tr');
    expect(posted).toEqual([]);
  });

  it('is standalone inside an unknown site and never talks to it', async () => {
    const { env, posted } = fakeEnv({ parentOrigin: 'https://portal.example' });
    const adapter = await createPlatformAdapter({ gameId: 'x', env });
    expect(adapter.name).toBe('standalone');
    expect(posted).toEqual([]);
  });

  it('falls back to standalone when the platform does not answer', async () => {
    vi.useFakeTimers();
    const { env } = fakeEnv();
    const pending = createPlatformAdapter({ gameId: 'x', env, handshakeTimeoutMs: 1000 });
    vi.advanceTimersByTime(1000);
    expect((await pending).name).toBe('standalone');
    vi.useRealTimers();
  });

  it('sends GHA_READY to the platform origin only and adopts GHA_START', async () => {
    const { adapter, posted } = await connected();
    expect(posted[0]).toEqual({
      message: { type: 'GHA_READY', gameId: 'orbsurge', adapter: '2.10.0' },
      origin: PLATFORM,
    });
    expect(adapter.name).toBe('ayvago');
    expect(adapter.locale).toBe('tr');
    expect(adapter.config?.theme).toBe('arcade');
  });

  it('ignores a GHA_START that does not come from the parent platform', async () => {
    vi.useFakeTimers();
    const host = fakeEnv();
    const pending = createPlatformAdapter({ gameId: 'x', env: host.env, handshakeTimeoutMs: 500 });
    host.deliver({ type: 'GHA_START', config: START }, 'https://evil.example', true);
    host.deliver({ type: 'GHA_START', config: START }, PLATFORM, false);
    vi.advanceTimersByTime(500);
    expect((await pending).name).toBe('standalone');
    vi.useRealTimers();
  });
});

describe('ayvago adapter', () => {
  it('reports scores and game over', async () => {
    const { adapter, posted } = await connected();
    adapter.gameplayStart();
    adapter.submitScore(120);
    adapter.endGame({ score: 480, won: false });
    adapter.submitScore(Number.NaN);
    expect(posted.slice(1).map((p) => p.message)).toEqual([
      { type: 'GHA_SESSION_START' },
      { type: 'GHA_SCORE', score: 120 },
      { type: 'GHA_END', score: 480, won: false, message: undefined },
    ]);
    expect(posted.every((p) => p.origin === PLATFORM)).toBe(true);
  });

  it('reports one rewarded-ad continue with the game over (protocol 2.8)', async () => {
    const { adapter, posted } = await connected();
    adapter.endGame({ score: 70, continues: 1 });
    adapter.endGame({ score: 80, continues: 0 });
    expect(posted.slice(1).map((p) => p.message)).toEqual([
      { type: 'GHA_END', score: 70, won: undefined, message: undefined, continues: 1 },
      { type: 'GHA_END', score: 80, won: undefined, message: undefined },
    ]);
  });

  it('reports the mode board of the run with the game over (protocol 2.9)', async () => {
    const { adapter, posted } = await connected();
    adapter.endGame({ score: 90, board: 'last-stand' });
    // A malformed id is left out: the platform reads that as the game's default board.
    adapter.endGame({ score: 91, board: 'Last Stand' });
    adapter.endGame({ score: 92, board: 7 as never });
    expect(posted.slice(1).map((p) => p.message)).toEqual([
      { type: 'GHA_END', score: 90, won: undefined, message: undefined, board: 'last-stand' },
      { type: 'GHA_END', score: 91, won: undefined, message: undefined },
      { type: 'GHA_END', score: 92, won: undefined, message: undefined },
    ]);
  });

  it("reports the run's difficulty with the game over (protocol 2.6)", async () => {
    const { adapter, posted } = await connected();
    adapter.endGame({ score: 50, won: true, difficulty: 'easy' });
    adapter.endGame({ score: 60, difficulty: 'hard' as never });
    expect(posted.slice(1).map((p) => p.message)).toEqual([
      { type: 'GHA_END', score: 50, won: true, message: undefined, difficulty: 'easy' },
      { type: 'GHA_END', score: 60, won: undefined, message: undefined },
    ]);
  });

  it("reports the game's own sound switch (protocol 2.5)", async () => {
    const { adapter, posted } = await connected();
    adapter.reportMute(true);
    adapter.reportMute(false);
    expect(posted.slice(1).map((p) => p.message)).toEqual([
      { type: 'GHA_MUTE_STATE', muted: true },
      { type: 'GHA_MUTE_STATE', muted: false },
    ]);
    expect(posted.every((p) => p.origin === PLATFORM)).toBe(true);
  });

  it('dispatches pause, resume, mute, theme and locale callbacks', async () => {
    const { adapter, deliver } = await connected();
    const events: string[] = [];
    adapter.onPause(() => events.push('pause'));
    adapter.onResume(() => events.push('resume'));
    adapter.onMute((muted) => events.push(`mute:${muted}`));
    adapter.onThemeChange((t) => events.push(`theme:${t.theme}/${t.colorMode}`));
    adapter.onLocaleChange((l) => events.push(`locale:${l}`));

    deliver({ type: 'GHA_PAUSE' });
    deliver({ type: 'GHA_RESUME' });
    deliver({ type: 'GHA_MUTE', muted: true });
    deliver({ type: 'GHA_THEME_CHANGE', theme: 'cartoon', colorMode: 'light', tokens: {} });
    deliver({ type: 'GHA_LOCALE_CHANGE', locale: 'en' });
    deliver({ type: 'GHA_PAUSE' }, 'https://evil.example');

    expect(events).toEqual(['pause', 'resume', 'mute:true', 'theme:cartoon/light', 'locale:en']);
    expect(adapter.locale).toBe('en');
  });

  it('keeps working when a game callback throws', async () => {
    const { adapter, deliver } = await connected();
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const calls: string[] = [];
    adapter.onPause(() => {
      throw new Error('boom');
    });
    adapter.onPause(() => calls.push('second'));
    deliver({ type: 'GHA_PAUSE' });
    expect(calls).toEqual(['second']);
    spy.mockRestore();
  });

  it('resolves ad requests immediately when ads are disabled', async () => {
    const { adapter, posted } = await connected();
    await expect(adapter.requestRewarded('continue')).resolves.toBe(false);
    await expect(adapter.requestInterstitial('game_over')).resolves.toBeUndefined();
    expect(posted.some((p) => p.message.type === 'GHA_AD_REQUEST')).toBe(false);
  });

  it('round-trips rewarded ads when enabled and times out safely', async () => {
    vi.useFakeTimers();
    const host = fakeEnv();
    const pending = createPlatformAdapter({ gameId: 'x', env: host.env, adTimeoutMs: 5000 });
    host.deliver({ type: 'GHA_START', config: { ...START, adsEnabled: true } });
    const adapter = await pending;

    const rewarded = adapter.requestRewarded('continue');
    const request = host.posted.at(-1)?.message;
    expect(request).toMatchObject({
      type: 'GHA_AD_REQUEST',
      format: 'rewarded',
      placement: 'continue',
    });
    host.deliver({ type: 'GHA_AD_RESULT', id: request?.id, shown: true, rewarded: true });
    await expect(rewarded).resolves.toBe(true);

    const unanswered = adapter.requestRewarded('continue');
    vi.advanceTimersByTime(5000);
    await expect(unanswered).resolves.toBe(false);
    vi.useRealTimers();
  });

  it('applies theme tokens as CSS custom properties', async () => {
    const { adapter, styles } = await connected();
    adapter.applyThemeTokens();
    expect(styles).toEqual({ '--accent': '#39ff88', '--bg-card': '#0f141a' });
  });
});

describe('multiplayer', () => {
  const MATCH: StartConfig = {
    ...START,
    mode: 'multiplayer',
    isHost: false,
    playerIndex: 1,
    playerCount: 2,
    peerName: 'Ayşe',
    character: 'zombie',
    peerCharacter: 'explorer',
  };

  it('is inactive in solo runs and standalone', async () => {
    const { adapter, posted } = await connected();
    expect(adapter.multiplayer.active).toBe(false);
    adapter.multiplayer.send({ col: 3 });
    expect(posted.some((p) => p.message.type === 'GHA_MOVE_OUT')).toBe(false);

    const { env } = fakeEnv({ embedded: false, parentOrigin: null });
    const standalone = await createPlatformAdapter({ gameId: 'connectfour', env });
    expect(standalone.multiplayer.active).toBe(false);
  });

  it('exposes the seat and the opponent', async () => {
    const { adapter } = await connected(MATCH);
    expect(adapter.multiplayer).toMatchObject({
      active: true,
      isHost: false,
      playerIndex: 1,
      peerName: 'Ayşe',
      peerCharacter: 'explorer',
    });
    expect(adapter.config?.character).toBe('zombie');
  });

  it('sends moves to the platform origin and drops oversized ones', async () => {
    const { adapter, posted } = await connected(MATCH);
    adapter.multiplayer.send({ col: 3 });
    expect(posted.at(-1)).toEqual({
      message: { type: 'GHA_MOVE_OUT', data: { col: 3 } },
      origin: PLATFORM,
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const before = posted.length;
    adapter.multiplayer.send({ blob: 'x'.repeat(20_000) });
    expect(posted.length).toBe(before);
    warn.mockRestore();
  });

  it('delivers moves and peer events from the platform only', async () => {
    const { adapter, deliver } = await connected(MATCH);
    const moves: unknown[] = [];
    const events: string[] = [];
    adapter.multiplayer.onMove((data) => moves.push(data));
    adapter.multiplayer.onPeerLeave(() => events.push('leave'));
    adapter.multiplayer.onPeerJoin((name) => events.push('join:' + name));
    deliver({ type: 'GHA_MOVE_IN', data: { col: 4 } });
    deliver({ type: 'GHA_MOVE_IN', data: { col: 5 } }, 'https://evil.example');
    deliver({ type: 'GHA_PEER_LEAVE' });
    deliver({ type: 'GHA_PEER_JOIN', name: 'Ayşe' });
    expect(moves).toEqual([{ col: 4 }]);
    expect(events).toEqual(['leave', 'join:Ayşe']);
  });

  it('names the sender seat in two-player rooms as the other player', async () => {
    const { adapter, deliver } = await connected(MATCH);
    const from: number[] = [];
    adapter.multiplayer.onMove((_data, seat) => from.push(seat));
    adapter.multiplayer.onPeerLeave((seat) => from.push(seat));
    deliver({ type: 'GHA_MOVE_IN', data: 1 });
    deliver({ type: 'GHA_PEER_LEAVE' });
    expect(from).toEqual([0, 0]);
    expect(adapter.multiplayer.seats).toEqual([]);
  });

  it('exposes table seats and the sender seat of every move (protocol 2.3)', async () => {
    const TABLE: StartConfig = {
      ...START,
      mode: 'multiplayer',
      isHost: false,
      playerIndex: 2,
      playerCount: 4,
      seats: [
        { name: 'Ayşe', character: 'explorer', bot: false },
        { name: 'Bot 1', bot: true },
        { name: 'Mehmet', bot: false },
        { name: 'Bot 2', bot: true },
      ],
    };
    const { adapter, deliver } = await connected(TABLE);
    expect(adapter.multiplayer.playerIndex).toBe(2);
    expect(adapter.multiplayer.seats.map((s) => s.bot)).toEqual([false, true, false, true]);
    const got: string[] = [];
    adapter.multiplayer.onMove((data, from) => got.push(`${String(data)}@${from}`));
    adapter.multiplayer.onPeerLeave((seat) => got.push(`leave@${seat}`));
    adapter.multiplayer.onPeerJoin((name, seat) => got.push(`join:${name}@${seat}`));
    deliver({ type: 'GHA_MOVE_IN', data: 'draw', from: 0 });
    deliver({ type: 'GHA_MOVE_IN', data: 'bad', from: 9 });
    deliver({ type: 'GHA_PEER_LEAVE', seat: 0 });
    deliver({ type: 'GHA_PEER_JOIN', name: 'Ayşe', seat: 0 });
    // An out-of-range seat falls back to the default (the other player of a two-player room).
    expect(got).toEqual(['draw@0', 'bad@0', 'leave@0', 'join:Ayşe@0']);
  });
});

describe('table settings and host hand-over (protocol 2.7)', () => {
  const TABLE: StartConfig = {
    ...START,
    mode: 'multiplayer',
    isHost: false,
    playerIndex: 1,
    playerCount: 4,
    seats: [
      { name: 'Ayşe', bot: false },
      { name: 'Mehmet', bot: false },
      { name: 'Bot 1', bot: true },
      { name: 'Can', bot: false },
    ],
    table: { settings: { hands: 11, turnSeconds: 15, bots: true }, hostSeat: 0 },
  };

  it('exposes the settings and the host seat', async () => {
    const { adapter } = await connected(TABLE);
    expect(adapter.multiplayer.table).toEqual({
      settings: { hands: 11, turnSeconds: 15, bots: true },
      hostSeat: 0,
    });
    expect(adapter.multiplayer.hostSeat).toBe(0);
    expect(adapter.multiplayer.isHost).toBe(false);
  });

  it('follows a hand-over to this player and to another one', async () => {
    const { adapter, deliver } = await connected(TABLE);
    const changes: string[] = [];
    adapter.multiplayer.onHostChange((seat) =>
      changes.push(`${seat}:${String(adapter.multiplayer.isHost)}`),
    );
    deliver({ type: 'GHA_HOST_CHANGE', hostSeat: 1 });
    expect(adapter.multiplayer.hostSeat).toBe(1);
    expect(adapter.multiplayer.isHost).toBe(true);
    expect(adapter.config?.table?.hostSeat).toBe(1);
    // The same seat again, seats outside the table, junk and other origins change nothing.
    deliver({ type: 'GHA_HOST_CHANGE', hostSeat: 1 });
    deliver({ type: 'GHA_HOST_CHANGE', hostSeat: 4 });
    deliver({ type: 'GHA_HOST_CHANGE', hostSeat: '3' });
    deliver({ type: 'GHA_HOST_CHANGE', hostSeat: 3 }, 'https://evil.example');
    deliver({ type: 'GHA_HOST_CHANGE', hostSeat: 3 });
    expect(adapter.multiplayer.isHost).toBe(false);
    expect(adapter.multiplayer.hostSeat).toBe(3);
    expect(changes).toEqual(['1:true', '3:false']);
  });

  it('ignores host changes in two-player rooms and drops a malformed table config', async () => {
    const room = await connected({
      ...START,
      mode: 'multiplayer',
      isHost: false,
      playerIndex: 1,
      playerCount: 2,
      peerName: 'Ayşe',
    });
    const changes: number[] = [];
    room.adapter.multiplayer.onHostChange((seat) => changes.push(seat));
    room.deliver({ type: 'GHA_HOST_CHANGE', hostSeat: 1 });
    expect(changes).toEqual([]);
    expect(room.adapter.multiplayer.table).toBeNull();
    expect(room.adapter.multiplayer.hostSeat).toBe(0);

    const bad = await connected({
      ...TABLE,
      table: { settings: { hands: 11, turnSeconds: 15 }, hostSeat: 7 } as never,
    });
    expect(bad.adapter.multiplayer.table).toBeNull();
    expect(bad.adapter.config && 'table' in bad.adapter.config).toBe(false);
  });

  it('is inactive offline', async () => {
    const adapter = await createPlatformAdapter({
      gameId: 'okey',
      env: fakeEnv({ embedded: false }).env,
    });
    expect(adapter.multiplayer.table).toBeNull();
    expect(adapter.multiplayer.hostSeat).toBe(0);
    expect(adapter.multiplayer.onHostChange(() => undefined)).toBeTypeOf('function');
  });
});

describe('server best (protocol 2.4)', () => {
  it('passes the platform best on, including null for a first run', async () => {
    expect((await connected({ ...START, best: 4200 })).adapter.config?.best).toBe(4200);
    // An 'asc' game's best is its lowest time, sent as stored.
    expect((await connected({ ...START, best: 0 })).adapter.config?.best).toBe(0);
    const first = (await connected({ ...START, best: null })).adapter.config;
    expect(first?.best).toBeNull();
    expect(first && 'best' in first).toBe(true);
  });

  it('leaves best out when the platform does not know it', async () => {
    const unknown = (await connected()).adapter.config;
    expect(unknown?.best).toBeUndefined();
    expect(unknown && 'best' in unknown).toBe(false);
  });

  it('drops a malformed best instead of passing it to the game', async () => {
    for (const best of ['900', Number.NaN, Number.POSITIVE_INFINITY, { score: 1 }]) {
      const config = (await connected({ ...START, best: best as unknown as number })).adapter
        .config;
      expect(config && 'best' in config).toBe(false);
    }
  });

  it('passes the best of every mode board on (protocol 2.9)', async () => {
    const bests = { campaign: 4200, 'last-stand': null };
    const config = (await connected({ ...START, best: 4200, bests })).adapter.config;
    expect(config?.bests).toEqual(bests);
    expect(config?.best).toBe(4200);
    // Games without boards get no `bests`.
    const plain = (await connected({ ...START, best: 4200 })).adapter.config;
    expect(plain && 'bests' in plain).toBe(false);
  });

  it('keeps only well-formed board bests', async () => {
    const bests = { campaign: 10, 'Bad Id': 5, 'last-stand': '7', daily: Number.NaN, nine: null };
    const config = (
      await connected({ ...START, bests: bests as unknown as Record<string, number | null> })
    ).adapter.config;
    expect(config?.bests).toEqual({ campaign: 10, nine: null });
    for (const value of [[1, 2], 'x', { 'Bad Id': 1 }]) {
      const dropped = (
        await connected({ ...START, bests: value as unknown as Record<string, number | null> })
      ).adapter.config;
      expect(dropped && 'bests' in dropped).toBe(false);
    }
  });

  it('is standalone without a config, so games use their own best', async () => {
    const host = fakeEnv({ embedded: false });
    const adapter = await createPlatformAdapter({ gameId: 'orbsurge', env: host.env });
    expect(adapter.config).toBeNull();
  });
});

describe('server referee (protocol 2.10)', () => {
  const REFEREED: StartConfig = {
    ...START,
    mode: 'multiplayer',
    isHost: false,
    playerIndex: 1,
    playerCount: 4,
    seats: [
      { name: 'Ayşe', bot: false },
      { name: 'Mehmet', bot: false },
      { name: 'Bot 1', bot: true },
      { name: 'Bot 2', bot: true },
    ],
    table: {
      settings: { hands: 5, turnSeconds: 30, bots: true },
      hostSeat: 0,
      referee: 'okey',
    },
  };
  const VIEW = { v: 1, hand: 0, turn: 1, phase: 'draw', discards: [[], [], [], []] };
  const RACK = { hand: 0, rack: [3, 17, 42] };

  it('exposes the referee kind of a refereed table only', async () => {
    expect((await connected(REFEREED)).adapter.multiplayer.referee).toBe('okey');
    expect((await connected(REFEREED)).adapter.config?.table?.referee).toBe('okey');
    const plain = { ...REFEREED, table: { ...REFEREED.table!, referee: undefined } };
    delete plain.table.referee;
    expect((await connected(plain)).adapter.multiplayer.referee).toBeNull();
    expect((await connected()).adapter.multiplayer.referee).toBeNull();
    const offline = await createPlatformAdapter({
      gameId: 'okey',
      env: fakeEnv({ embedded: false }).env,
    });
    expect(offline.multiplayer.referee).toBeNull();
    expect(offline.multiplayer.refereeState).toBeNull();
    await expect(offline.multiplayer.refereeAct('start')).resolves.toEqual({
      ok: false,
      reason: 'disabled',
    });
  });

  it('drops a malformed referee kind but keeps the table', async () => {
    for (const referee of [7, 'Okey', '', 'x'.repeat(30), { kind: 'okey' }]) {
      const { adapter } = await connected({
        ...REFEREED,
        table: { ...REFEREED.table!, referee: referee as never },
      });
      expect(adapter.multiplayer.referee, String(referee)).toBeNull();
      expect(adapter.multiplayer.table?.settings.hands).toBe(5);
      expect(adapter.config?.table && 'referee' in adapter.config.table).toBe(false);
    }
  });

  it('sends acts with a request id and resolves each with its own result', async () => {
    const { adapter, posted, deliver } = await connected(REFEREED);
    const start = adapter.multiplayer.refereeAct('start');
    const draw = adapter.multiplayer.refereeAct('move', { move: { a: 'draw' } });
    const next = adapter.multiplayer.refereeAct('next', { hand: 2, move: { a: 'x' } });
    const timeout = adapter.multiplayer.refereeAct('timeout', { hand: 4 });
    const sent = posted.slice(1).map((p) => p.message);
    expect(sent).toEqual([
      { type: 'GHA_REFEREE_ACT', id: 1, act: 'start' },
      { type: 'GHA_REFEREE_ACT', id: 2, act: 'move', move: { a: 'draw' } },
      { type: 'GHA_REFEREE_ACT', id: 3, act: 'next', hand: 2 },
      { type: 'GHA_REFEREE_ACT', id: 4, act: 'timeout' },
    ]);
    expect(posted.every((p) => p.origin === PLATFORM)).toBe(true);

    deliver({ type: 'GHA_REFEREE_RESULT', id: 2, ok: false, reason: 'not-your-turn', rev: 7 });
    deliver({ type: 'GHA_REFEREE_RESULT', id: 1, ok: true, rev: 6 });
    // Another origin, an unknown id and a second answer for the same id change nothing.
    deliver({ type: 'GHA_REFEREE_RESULT', id: 3, ok: true }, 'https://evil.example');
    deliver({ type: 'GHA_REFEREE_RESULT', id: 99, ok: true });
    deliver({ type: 'GHA_REFEREE_RESULT', id: 1, ok: false, reason: 'late' });
    deliver({ type: 'GHA_REFEREE_RESULT', id: 3, ok: 'yes', rev: -1 });
    deliver({ type: 'GHA_REFEREE_RESULT', id: 4, ok: true, reason: 7, rev: 1.5 });
    await expect(start).resolves.toEqual({ ok: true, rev: 6 });
    await expect(draw).resolves.toEqual({ ok: false, reason: 'not-your-turn', rev: 7 });
    // A refusal always has a reason; a malformed rev or reason is left out.
    await expect(next).resolves.toEqual({ ok: false, reason: 'failed' });
    await expect(timeout).resolves.toEqual({ ok: true });
  });

  it('refuses malformed acts without asking the platform', async () => {
    const { adapter, posted } = await connected(REFEREED);
    const cases: Array<[Parameters<typeof adapter.multiplayer.refereeAct>, string]> = [
      [['move'], 'bad-move'],
      [['move', { move: [1, 2] as never }], 'bad-move'],
      [['move', { move: { blob: 'x'.repeat(2000) } }], 'bad-move'],
      [['next'], 'bad-hand'],
      [['next', { hand: -1 }], 'bad-hand'],
      [['next', { hand: 1.5 }], 'bad-hand'],
      [['fly' as never], 'bad-act'],
    ];
    for (const [args, reason] of cases) {
      await expect(adapter.multiplayer.refereeAct(...args)).resolves.toEqual({
        ok: false,
        reason,
      });
    }
    expect(posted.some((p) => p.message.type === 'GHA_REFEREE_ACT')).toBe(false);
  });

  it('is disabled without a referee', async () => {
    const { adapter, posted } = await connected({
      ...REFEREED,
      table: { ...REFEREED.table!, referee: undefined },
    });
    await expect(adapter.multiplayer.refereeAct('start')).resolves.toEqual({
      ok: false,
      reason: 'disabled',
    });
    expect(posted.some((p) => p.message.type === 'GHA_REFEREE_ACT')).toBe(false);
  });

  it('gives up on an act the platform never answers', async () => {
    vi.useFakeTimers();
    const host = fakeEnv();
    const pending = createPlatformAdapter({ gameId: 'okey', env: host.env, refereeTimeoutMs: 800 });
    host.deliver({ type: 'GHA_START', config: REFEREED });
    const adapter = await pending;
    const act = adapter.multiplayer.refereeAct('timeout');
    vi.advanceTimersByTime(800);
    await expect(act).resolves.toEqual({ ok: false, reason: 'no-answer' });
    vi.useRealTimers();
  });

  it('delivers the view and the own rack, and keeps the latest', async () => {
    const { adapter, deliver } = await connected(REFEREED);
    const states: unknown[] = [];
    adapter.multiplayer.onRefereeState((state) => states.push(state));
    expect(adapter.multiplayer.refereeState).toBeNull();
    deliver({ type: 'GHA_REFEREE_STATE', view: null, viewRev: 0, rack: null, rackRev: 0, seat: 1 });
    deliver({ type: 'GHA_REFEREE_STATE', view: VIEW, viewRev: 3, rack: RACK, rackRev: 3, seat: 1 });
    deliver(
      { type: 'GHA_REFEREE_STATE', view: VIEW, viewRev: 4, rack: RACK, rackRev: 4, seat: 1 },
      'https://evil.example',
    );
    expect(states).toEqual([
      { view: null, viewRev: 0, rack: null, rackRev: 0, seat: 1 },
      { view: VIEW, viewRev: 3, rack: RACK, rackRev: 3, seat: 1 },
    ]);
    expect(adapter.multiplayer.refereeState).toEqual(states[1]);
  });

  it('sanitises the shape of a state', async () => {
    const { adapter, deliver } = await connected(REFEREED);
    deliver({
      type: 'GHA_REFEREE_STATE',
      view: [1],
      viewRev: -2,
      rack: 'x',
      rackRev: 1.5,
      seat: 9,
    });
    expect(adapter.multiplayer.refereeState).toEqual({
      view: null,
      viewRev: 0,
      rack: null,
      rackRev: 0,
      seat: 1,
    });
  });

  it('ignores states at tables without a referee', async () => {
    const plain = { ...REFEREED, table: { ...REFEREED.table!, referee: undefined } };
    const { adapter, deliver } = await connected(plain);
    const states: unknown[] = [];
    adapter.multiplayer.onRefereeState((state) => states.push(state));
    deliver({ type: 'GHA_REFEREE_STATE', view: VIEW, viewRev: 3, rack: RACK, rackRev: 3, seat: 1 });
    expect(states).toEqual([]);
    expect(adapter.multiplayer.refereeState).toBeNull();
  });
});
