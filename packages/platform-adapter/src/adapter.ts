/**
 * Ayvago platform adapter (protocol 2, v1-compatible GHA_* messages).
 *
 * Minor protocol versions add optional fields and messages only: 2.1 online rooms, 2.2 the player's
 * character, 2.3 tables of up to four seats, 2.4 the player's server best (`config.best`), 2.5 the
 * game's own sound switch reported to the platform (`reportMute`, GHA_MUTE_STATE), 2.6 the run's
 * difficulty in GHA_END (`difficulty: 'easy'` runs are practice and stay off the leaderboards),
 * 2.7 table settings and the host's seat (`config.table`) and host hand-over (GHA_HOST_CHANGE),
 * 2.8 one rewarded-ad continue in GHA_END (`continues: 1`), 2.9 mode boards: the board a run
 * belongs to in GHA_END (`board`, one of the ids the game's manifest lists under `boards`) and
 * the player's best on every board in GHA_START (`config.bests`), 2.10 server referees for table
 * games (`config.table.referee`): the game sends its acts to the platform (GHA_REFEREE_ACT, answered
 * by GHA_REFEREE_RESULT) and receives the public view and its own rack (GHA_REFEREE_STATE).
 *
 * A single, dependency-free file that games vendor (copy) into their own repository. At runtime
 * it decides whether the game runs inside Ayvago (embedded in an iframe on an allowed platform
 * origin that answers the handshake) or standalone (its own URL), and exposes the same API in
 * both cases so a game ships one build.
 *
 * Source of truth: selchook/retrophile, packages/platform-adapter/src/adapter.ts.
 * Update vendored copies by copying this file; do not edit them in place.
 */

export const ADAPTER_VERSION = '2.10.0';
export const PROTOCOL_VERSION = 2;

/** Origins allowed to host games. "*" matches one DNS label segment (letters, digits, "-"). */
export const DEFAULT_PLATFORM_ORIGINS = [
  'https://ayvago.com',
  'https://www.ayvago.com',
  'https://ayvago-*.vercel.app',
  'http://localhost:3000',
];

export type ColorMode = 'light' | 'dark';

export type ThemeInfo = {
  theme: string;
  colorMode: ColorMode;
  /** CSS custom properties ("--accent" → "#3a4ddc"), including legacy GHA names. */
  tokens: Record<string, string>;
};

/** Protocol 2.3: one seat at a table game (up to four players, empty seats taken by bots). */
export type SeatInfo = {
  /** Display name: the player's name, or the bot's name chosen by the platform. */
  name: string;
  /** The seat's character id, when its player chose one (never set for bots). */
  character?: string;
  /** A bot seat: the host's game plays it. */
  bot: boolean;
};

/** Protocol 2.7: what the host chose when opening the table. */
export type TableSettings = {
  /** Hands (rounds) per match: 5 or 11. */
  hands: number;
  /** Seconds a player has for a turn: 15 (fast), 30 (normal) or 60 (relaxed). */
  turnSeconds: number;
  /** Empty seats may be bots. False: every seat was taken by a player when the game started. */
  bots: boolean;
};

/** Protocol 2.7, table games only: the table's settings and who hosts it now. */
export type TableConfig = {
  settings: TableSettings;
  /**
   * The host's seat. 0 when the table starts; after a hand-over (GHA_HOST_CHANGE) another seat.
   * The host's game plays the bot seats and resyncs players who come back.
   */
  hostSeat: number;
  /**
   * Protocol 2.10: present only when the platform runs this table's match on its server (the
   * referee kind, today only `'okey'`). The server then deals, keeps every rack and the pile,
   * checks each move and plays the bots; the game sends its acts with `multiplayer.refereeAct`
   * and draws what `multiplayer.onRefereeState` delivers. A game that does not know the kind
   * ignores it and plays as before.
   */
  referee?: string;
};

/** Protocol 2.10: what a game asks the table's referee to do. */
export type RefereeAct = 'start' | 'move' | 'timeout' | 'next';

export type RefereeActOptions = {
  /** `act: 'move'`: the move as the referee kind defines it (Okey: `{ a: 'draw' }` …). */
  move?: Record<string, unknown>;
  /** `act: 'next'`: the hand (round) the game saw end. */
  hand?: number;
};

/**
 * Protocol 2.10: the referee's answer to one act. `reason`: why it was refused (the referee's
 * own reason such as `not-your-turn`, a network error code, `disabled` when the platform runs no
 * referee, `no-answer` when the platform did not answer in time). `rev`: the match's revision
 * after the act, when known.
 */
export type RefereeResult = { ok: boolean; reason?: string; rev?: number };

/**
 * Protocol 2.10: the referee's match as this player may see it. `view`: the public view (every
 * seat sees the same), `rack`: this player's own private part (Okey: their rack); both `null`
 * before a match exists. Each has its revision; the two belong together when the revs are equal.
 */
export type RefereeState = {
  view: Record<string, unknown> | null;
  viewRev: number;
  rack: Record<string, unknown> | null;
  rackRev: number;
  /** This player's seat. */
  seat: number;
};

export type StartConfig = ThemeInfo & {
  mode: 'solo' | 'multiplayer';
  isHost: boolean;
  playerIndex: number;
  playerCount: number;
  /** Multiplayer only: the other player's display name. */
  peerName?: string;
  /**
   * Protocol 2.2: the player's chosen character (an id from the platform's character list, e.g.
   * "adventurer"). Absent for players who have not chosen one; games then use their default.
   */
  character?: string;
  /** Protocol 2.2, multiplayer only: the other player's character. */
  peerCharacter?: string;
  /**
   * Protocol 2.3, table games only: every seat in order (`playerCount` entries; this player sits
   * at `playerIndex`, the host at 0). Two-player rooms leave it out.
   */
  seats?: SeatInfo[];
  /**
   * Protocol 2.7, table games only: settings and the host's seat. Absent in two-player rooms,
   * solo runs and on platforms before 2.7 (then: host at seat 0, the game's own defaults).
   */
  table?: TableConfig;
  /**
   * Protocol 2.4: the player's best score for this game on the platform (its leaderboard order:
   * the lowest for games where lower is better). `null`: the player has no recorded score yet,
   * so any finished run is their first. Absent: the platform does not know (signed out of
   * Firebase, slow or failed read); the game keeps its own stored best.
   */
  best?: number | null;
  /**
   * Protocol 2.9, games with mode boards (`boards` in the manifest) only: the player's best on
   * each board, keyed by board id, `null` for a board without a score from them. The default
   * board's value is also `best`. Absent when the platform does not know them (as `best`) and
   * for games without boards.
   */
  bests?: Record<string, number | null>;
  locale: string;
  adsEnabled: boolean;
  protocol: number;
};

/** Protocol 2.6: the difficulty a run was played at. Easy runs are practice (no leaderboard). */
export type Difficulty = 'easy' | 'normal';

export type GameResult = {
  score?: number;
  won?: boolean;
  message?: string;
  difficulty?: Difficulty;
  /**
   * 1 when the player continued this run once after a rewarded ad (protocol 2.8); the run is still
   * one score session. Anything else is sent as nothing.
   */
  continues?: 0 | 1;
  /**
   * Protocol 2.9: the mode board this run's score goes to, one of the ids under `boards` in the
   * game's manifest (`[a-z0-9-]{1,24}`). Left out, or an id the platform does not know: the
   * game's default board (its first). Games without boards leave it out.
   */
  board?: string;
};

/** Protocol 2.9: the form of a mode board id (`boards[].id` in the manifest). */
const BOARD_ID = /^[a-z0-9-]{1,24}$/;

/** Largest move payload (serialized JSON, in characters); larger moves are dropped. */
export const MAX_MOVE_SIZE = 16_000;

/** Protocol 2.10: largest referee move (serialized JSON, in characters). */
export const MAX_REFEREE_MOVE_SIZE = 1000;

/** Protocol 2.10: the form of a referee kind (`config.table.referee`). */
const REFEREE_KIND = /^[a-z][a-z0-9-]{0,23}$/;

/**
 * Online play. Two-player rooms (protocol 2.1) and, since protocol 2.3, tables of up to four
 * seats where the host fills empty seats with bots. The platform owns the room and the
 * connection; the game only exchanges moves.
 * Messages: GHA_MOVE_OUT { data } game → platform (sent to every other player),
 * GHA_MOVE_IN { data, from? } platform → game, GHA_PEER_LEAVE { seat? } / GHA_PEER_JOIN
 * { name, seat? } when a player drops out or comes back. `from` and `seat` are seat indexes;
 * two-player rooms leave them out and mean the other player. Protocol 2.7: GHA_HOST_CHANGE
 * { hostSeat } platform → game when another player took over as the table's host.
 * Protocol 2.10, refereed tables: GHA_REFEREE_ACT { id, act, move?, hand? } game → platform,
 * GHA_REFEREE_RESULT { id, ok, reason?, rev? } and GHA_REFEREE_STATE { view, viewRev, rack,
 * rackRev, seat } platform → game.
 */
export interface Multiplayer {
  /** True when the platform started this game for an online match. */
  readonly active: boolean;
  /**
   * The room creator; by convention the host runs authoritative simulations (and, at a table,
   * plays the bots). At a table it follows hand-overs: true once this player's seat is `hostSeat`.
   */
  readonly isHost: boolean;
  /** Protocol 2.7: the host's seat (0 in two-player rooms, offline and before any hand-over). */
  readonly hostSeat: number;
  /** Protocol 2.7, table games: the settings and host seat; null in rooms, solo and offline. */
  readonly table: TableConfig | null;
  /** This player's seat: 0 for the host, 1 for the guest (up to 3 at a table). */
  readonly playerIndex: number;
  /** Protocol 2.3, table games: every seat in order; empty in two-player rooms and offline. */
  readonly seats: readonly SeatInfo[];
  /** The other player's display name ('' when unknown). */
  readonly peerName: string;
  /** The other player's character id ('' when unknown, protocol 2.2). */
  readonly peerCharacter: string;
  /** Sends a JSON-serializable move to the other players (dropped above MAX_MOVE_SIZE). */
  send(data: unknown): void;
  /** A move from another player; `from` is the sender's seat. */
  onMove(callback: (data: unknown, from: number) => void): () => void;
  /** A player dropped out; `seat` is their seat. */
  onPeerLeave(callback: (seat: number) => void): () => void;
  /** A player came back (or took a seat); `seat` is their seat. */
  onPeerJoin(callback: (name: string, seat: number) => void): () => void;
  /**
   * Protocol 2.7, table games: the host left and the player in `hostSeat` took over. `isHost`
   * and `hostSeat` already have the new values when the callback runs.
   */
  onHostChange(callback: (hostSeat: number) => void): () => void;
  /**
   * Protocol 2.10: the kind of server referee running this table's match (`'okey'`), or null
   * when the game runs the match itself (rooms, solo, offline, tables without a referee).
   */
  readonly referee: string | null;
  /** Protocol 2.10: the referee's match as last received; null before the first state. */
  readonly refereeState: RefereeState | null;
  /**
   * Protocol 2.10: sends an act to the referee through the platform. Resolves with its answer;
   * never rejects. Without a referee it resolves `{ ok: false, reason: 'disabled' }` at once.
   */
  refereeAct(act: RefereeAct, options?: RefereeActOptions): Promise<RefereeResult>;
  /**
   * Protocol 2.10: the public view or this player's rack changed (and once when the platform
   * subscribes). Read `refereeState` for the latest one at any time.
   */
  onRefereeState(callback: (state: RefereeState) => void): () => void;
}

export interface PlatformAdapter {
  readonly name: 'ayvago' | 'standalone';
  /** Platform locale inside Ayvago ("en", "tr"), the browser language standalone. */
  readonly locale: string;
  /** The configuration received from the platform; null when standalone. */
  readonly config: StartConfig | null;
  loadingProgress(progress: number): void;
  gameplayStart(): void;
  gameplayStop(): void;
  /** Mid-run score checkpoint. */
  submitScore(score: number): void;
  /** End of a run; the platform validates and records the score. */
  endGame(result: GameResult): void;
  /** Resolves true only when the player watched the ad and earned the reward. */
  requestRewarded(placement: string): Promise<boolean>;
  /** Always resolves (also when no ad is shown), so game flow never waits forever. */
  requestInterstitial(placement: string): Promise<void>;
  /** A highlight moment (personal best, level cleared). */
  celebrate(): void;
  /**
   * Protocol 2.5: the game's own sound switch (its menu button) changed, or its state at start.
   * The platform shows the same state on its sound button, so the two never disagree.
   */
  reportMute(muted: boolean): void;
  openLeaderboard(): void;
  onPause(callback: () => void): () => void;
  onResume(callback: () => void): () => void;
  onMute(callback: (muted: boolean) => void): () => void;
  onThemeChange(callback: (theme: ThemeInfo) => void): () => void;
  onLocaleChange(callback: (locale: string) => void): () => void;
  /** Writes the platform theme tokens as CSS custom properties (default: <html>). */
  applyThemeTokens(target?: { style: { setProperty(name: string, value: string): void } }): void;
  /** Online two-player play; inactive in solo runs and standalone. */
  readonly multiplayer: Multiplayer;
}

/** The browser surface the adapter needs; replaced by a fake in tests. */
export interface HostEnv {
  embedded: boolean;
  parentOrigin: string | null;
  language: string;
  post(message: Record<string, unknown>, targetOrigin: string): void;
  listen(handler: (data: unknown, origin: string, fromParent: boolean) => void): () => void;
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
  rootStyle: { setProperty(name: string, value: string): void } | null;
}

export type AdapterOptions = {
  gameId: string;
  platformOrigins?: string[];
  /** How long to wait for the platform's GHA_START before falling back to standalone. */
  handshakeTimeoutMs?: number;
  /** How long to wait for an ad result before giving up (the ad counts as not shown). */
  adTimeoutMs?: number;
  /** Protocol 2.10: how long to wait for a referee's answer before resolving `no-answer`. */
  refereeTimeoutMs?: number;
  env?: HostEnv;
};

type Listener<T> = (value: T) => void;

function originMatches(origin: string, pattern: string): boolean {
  if (!pattern.includes('*')) return origin === pattern;
  const escaped = pattern.replace(/[.+?^${}()|[\]\\/]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+');
  return new RegExp(`^${escaped}$`).test(origin);
}

export function isAllowedPlatformOrigin(origin: string, patterns: string[]): boolean {
  return patterns.some((pattern) => originMatches(origin, pattern));
}

export function browserEnv(): HostEnv {
  const w = window;
  let embedded = false;
  try {
    embedded = w.self !== w.top;
  } catch {
    // Accessing window.top can throw for cross-origin parents in old browsers: we are embedded.
    embedded = true;
  }
  let parentOrigin: string | null = null;
  const ancestors = (w.location as Location & { ancestorOrigins?: DOMStringList }).ancestorOrigins;
  if (ancestors && ancestors.length > 0) parentOrigin = ancestors[0] ?? null;
  else if (document.referrer) {
    try {
      parentOrigin = new URL(document.referrer).origin;
    } catch {
      parentOrigin = null;
    }
  }
  return {
    embedded,
    parentOrigin,
    language: (navigator.language || 'en').slice(0, 2).toLowerCase(),
    post: (message, targetOrigin) => w.parent.postMessage(message, targetOrigin),
    listen: (handler) => {
      const onMessage = (event: MessageEvent) =>
        handler(event.data, event.origin, event.source === w.parent);
      w.addEventListener('message', onMessage);
      return () => w.removeEventListener('message', onMessage);
    },
    setTimeout: (callback, ms) => w.setTimeout(callback, ms),
    clearTimeout: (handle) => w.clearTimeout(handle as number),
    rootStyle: document.documentElement.style,
  };
}

class Emitter<T> {
  private listeners = new Set<Listener<T>>();

  add(listener: Listener<T>): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(value: T): void {
    this.listeners.forEach((listener) => {
      try {
        listener(value);
      } catch (error) {
        // A failing game callback must not break the bridge.
        console.error('[ayvago] callback failed', error);
      }
    });
  }
}

const OFFLINE: Multiplayer = {
  active: false,
  isHost: true,
  hostSeat: 0,
  table: null,
  playerIndex: 0,
  peerName: '',
  peerCharacter: '',
  seats: [],
  send: () => {},
  onMove: () => () => {},
  onPeerLeave: () => () => {},
  onPeerJoin: () => () => {},
  onHostChange: () => () => {},
  referee: null,
  refereeState: null,
  refereeAct: () => Promise.resolve({ ok: false, reason: 'disabled' }),
  onRefereeState: () => () => {},
};

function moveFits(data: unknown): boolean {
  try {
    const json = JSON.stringify(data);
    return json !== undefined && json.length <= MAX_MOVE_SIZE;
  } catch {
    return false;
  }
}

class StandaloneAdapter implements PlatformAdapter {
  readonly name = 'standalone' as const;
  readonly config = null;
  readonly multiplayer = OFFLINE;

  constructor(readonly locale: string) {}

  loadingProgress(): void {}
  gameplayStart(): void {}
  gameplayStop(): void {}
  submitScore(): void {}
  endGame(): void {}
  requestRewarded(): Promise<boolean> {
    return Promise.resolve(false);
  }
  requestInterstitial(): Promise<void> {
    return Promise.resolve();
  }
  celebrate(): void {}
  reportMute(): void {}
  openLeaderboard(): void {}
  onPause(): () => void {
    return () => {};
  }
  onResume(): () => void {
    return () => {};
  }
  onMute(): () => void {
    return () => {};
  }
  onThemeChange(): () => void {
    return () => {};
  }
  onLocaleChange(): () => void {
    return () => {};
  }
  applyThemeTokens(): void {}
}

class AyvagoAdapter implements PlatformAdapter {
  readonly name = 'ayvago' as const;
  private currentConfig: StartConfig;
  private currentLocale: string;
  private nextAdId = 1;
  private pendingAds = new Map<number, (rewarded: boolean, shown: boolean) => void>();
  private pause = new Emitter<void>();
  private resume = new Emitter<void>();
  private mute = new Emitter<boolean>();
  private theme = new Emitter<ThemeInfo>();
  private localeChange = new Emitter<string>();
  private moveIn = new Emitter<[unknown, number]>();
  private peerLeave = new Emitter<number>();
  private peerJoin = new Emitter<[string, number]>();
  private hostChange = new Emitter<number>();
  private refereeStates = new Emitter<RefereeState>();
  private lastRefereeState: RefereeState | null = null;
  private nextRefereeId = 1;
  private pendingReferee = new Map<number, (result: RefereeResult) => void>();
  readonly multiplayer: Multiplayer;

  constructor(
    private env: HostEnv,
    private origin: string,
    config: StartConfig,
    private adTimeoutMs: number,
    private refereeTimeoutMs = 20_000,
  ) {
    this.currentConfig = withTable(withBest(config));
    this.currentLocale = config.locale;
    const self = this;
    this.multiplayer = {
      get active() {
        return self.currentConfig.mode === 'multiplayer';
      },
      get isHost() {
        return self.currentConfig.isHost;
      },
      get hostSeat() {
        return self.currentConfig.table?.hostSeat ?? 0;
      },
      get table() {
        return self.currentConfig.table ?? null;
      },
      get playerIndex() {
        return self.currentConfig.playerIndex;
      },
      get peerName() {
        return self.currentConfig.peerName ?? '';
      },
      get peerCharacter() {
        return self.currentConfig.peerCharacter ?? '';
      },
      get seats() {
        return self.currentConfig.seats ?? [];
      },
      send: (data: unknown) => {
        if (self.currentConfig.mode !== 'multiplayer') return;
        if (moveFits(data)) self.send('GHA_MOVE_OUT', { data });
        else console.warn('[ayvago] move dropped: not JSON or larger than', MAX_MOVE_SIZE);
      },
      onMove: (callback) => self.moveIn.add(([data, from]) => callback(data, from)),
      onPeerLeave: (callback) => self.peerLeave.add(callback),
      onPeerJoin: (callback) => self.peerJoin.add(([name, seat]) => callback(name, seat)),
      onHostChange: (callback) => self.hostChange.add(callback),
      get referee() {
        return self.refereeKind();
      },
      get refereeState() {
        return self.lastRefereeState;
      },
      refereeAct: (act, options) => self.refereeAct(act, options),
      onRefereeState: (callback) => self.refereeStates.add(callback),
    };
    env.listen((data, messageOrigin, fromParent) => {
      if (fromParent && messageOrigin === origin) this.handle(data);
    });
  }

  get config(): StartConfig {
    return this.currentConfig;
  }

  get locale(): string {
    return this.currentLocale;
  }

  /** A seat index from the platform; two-player rooms send none, which means the other player. */
  private seatOf(value: unknown): number {
    const count = Math.max(2, this.currentConfig.playerCount);
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < count
      ? value
      : 1 - Math.min(1, this.currentConfig.playerIndex);
  }

  private send(type: string, payload: Record<string, unknown> = {}): void {
    this.env.post({ type, ...payload }, this.origin);
  }

  private handle(data: unknown): void {
    if (typeof data !== 'object' || data === null) return;
    const msg = data as Record<string, unknown>;
    switch (msg.type) {
      case 'GHA_START':
        if (isStartConfig(msg.config)) this.currentConfig = withTable(withBest(msg.config));
        break;
      case 'GHA_PAUSE':
        this.pause.emit();
        break;
      case 'GHA_RESUME':
        this.resume.emit();
        break;
      case 'GHA_MUTE':
        if (typeof msg.muted === 'boolean') this.mute.emit(msg.muted);
        break;
      case 'GHA_THEME_CHANGE':
        if (typeof msg.theme === 'string' && isColorMode(msg.colorMode) && isTokenMap(msg.tokens)) {
          const info: ThemeInfo = {
            theme: msg.theme,
            colorMode: msg.colorMode,
            tokens: msg.tokens,
          };
          this.currentConfig = { ...this.currentConfig, ...info };
          this.theme.emit(info);
        }
        break;
      case 'GHA_LOCALE_CHANGE':
        if (typeof msg.locale === 'string') {
          this.currentLocale = msg.locale;
          this.localeChange.emit(msg.locale);
        }
        break;
      case 'GHA_MOVE_IN':
        if ('data' in msg) this.moveIn.emit([msg.data, this.seatOf(msg.from)]);
        break;
      case 'GHA_PEER_LEAVE':
        this.peerLeave.emit(this.seatOf(msg.seat));
        break;
      case 'GHA_PEER_JOIN':
        this.peerJoin.emit([typeof msg.name === 'string' ? msg.name : '', this.seatOf(msg.seat)]);
        break;
      case 'GHA_HOST_CHANGE': {
        // Tables only; a seat outside the table or no change is ignored.
        const table = this.currentConfig.table;
        const seat = msg.hostSeat;
        if (!table || !isSeatIndex(seat, this.currentConfig.playerCount)) break;
        if (seat === table.hostSeat) break;
        this.currentConfig = {
          ...this.currentConfig,
          isHost: seat === this.currentConfig.playerIndex,
          table: { ...table, hostSeat: seat },
        };
        this.hostChange.emit(seat);
        break;
      }
      case 'GHA_REFEREE_RESULT': {
        const settle = typeof msg.id === 'number' ? this.pendingReferee.get(msg.id) : undefined;
        if (!settle) break;
        const result: RefereeResult = { ok: msg.ok === true };
        if (typeof msg.reason === 'string' && msg.reason.length <= 64) result.reason = msg.reason;
        if (isRev(msg.rev)) result.rev = msg.rev;
        if (!result.ok && !result.reason) result.reason = 'failed';
        settle(result);
        break;
      }
      case 'GHA_REFEREE_STATE': {
        // Only at a refereed table; a malformed part reads as "no match yet" or revision 0.
        if (!this.refereeKind()) break;
        const state: RefereeState = {
          view: isPlainObject(msg.view) ? msg.view : null,
          viewRev: isRev(msg.viewRev) ? msg.viewRev : 0,
          rack: isPlainObject(msg.rack) ? msg.rack : null,
          rackRev: isRev(msg.rackRev) ? msg.rackRev : 0,
          seat: isSeatIndex(msg.seat, this.currentConfig.playerCount)
            ? msg.seat
            : this.currentConfig.playerIndex,
        };
        this.lastRefereeState = state;
        this.refereeStates.emit(state);
        break;
      }
      case 'GHA_AD_RESULT': {
        const settle = typeof msg.id === 'number' ? this.pendingAds.get(msg.id) : undefined;
        if (settle) settle(msg.rewarded === true, msg.shown === true);
        break;
      }
      default:
        break;
    }
  }

  private requestAd(format: 'rewarded' | 'interstitial', placement: string): Promise<boolean> {
    if (!this.currentConfig.adsEnabled) return Promise.resolve(false);
    const id = this.nextAdId++;
    return new Promise((resolve) => {
      const timer = this.env.setTimeout(() => finish(false), this.adTimeoutMs);
      const finish = (rewarded: boolean) => {
        this.env.clearTimeout(timer);
        this.pendingAds.delete(id);
        resolve(rewarded);
      };
      this.pendingAds.set(id, (rewarded) => finish(rewarded));
      this.send('GHA_AD_REQUEST', { id, format, placement });
    });
  }

  private refereeKind(): string | null {
    return this.currentConfig.mode === 'multiplayer'
      ? (this.currentConfig.table?.referee ?? null)
      : null;
  }

  private refereeAct(act: RefereeAct, options: RefereeActOptions = {}): Promise<RefereeResult> {
    if (!this.refereeKind()) return Promise.resolve({ ok: false, reason: 'disabled' });
    const payload: Record<string, unknown> = { act };
    if (act === 'move') {
      const move = options.move;
      let size = Infinity;
      try {
        size = JSON.stringify(move)?.length ?? Infinity;
      } catch {
        // Not JSON: refused below.
      }
      if (!isPlainObject(move) || size > MAX_REFEREE_MOVE_SIZE) {
        return Promise.resolve({ ok: false, reason: 'bad-move' });
      }
      payload.move = move;
    } else if (act === 'next') {
      if (!isRev(options.hand)) return Promise.resolve({ ok: false, reason: 'bad-hand' });
      payload.hand = options.hand;
    } else if (act !== 'start' && act !== 'timeout') {
      return Promise.resolve({ ok: false, reason: 'bad-act' });
    }
    const id = this.nextRefereeId++;
    return new Promise((resolve) => {
      const timer = this.env.setTimeout(
        () => finish({ ok: false, reason: 'no-answer' }),
        this.refereeTimeoutMs,
      );
      const finish = (result: RefereeResult) => {
        this.env.clearTimeout(timer);
        this.pendingReferee.delete(id);
        resolve(result);
      };
      this.pendingReferee.set(id, finish);
      this.send('GHA_REFEREE_ACT', { id, ...payload });
    });
  }

  loadingProgress(progress: number): void {
    if (Number.isFinite(progress)) {
      this.send('GHA_LOADING', { progress: Math.min(1, Math.max(0, progress)) });
    }
  }

  gameplayStart(): void {
    this.send('GHA_SESSION_START');
  }

  gameplayStop(): void {
    this.send('GHA_GAMEPLAY_STOP');
  }

  submitScore(score: number): void {
    if (Number.isFinite(score)) this.send('GHA_SCORE', { score });
  }

  endGame(result: GameResult): void {
    const score =
      typeof result.score === 'number' && Number.isFinite(result.score) ? result.score : null;
    const end: Record<string, unknown> = { score, won: result.won, message: result.message };
    // only a valid value is sent; games that do not offer difficulty send nothing (normal)
    if (result.difficulty === 'easy' || result.difficulty === 'normal')
      end.difficulty = result.difficulty;
    if (result.continues === 1) end.continues = 1;
    if (typeof result.board === 'string' && BOARD_ID.test(result.board)) end.board = result.board;
    this.send('GHA_END', end);
  }

  async requestRewarded(placement: string): Promise<boolean> {
    return this.requestAd('rewarded', placement);
  }

  async requestInterstitial(placement: string): Promise<void> {
    await this.requestAd('interstitial', placement);
  }

  celebrate(): void {
    this.send('GHA_HAPPY_TIME');
  }

  reportMute(muted: boolean): void {
    this.send('GHA_MUTE_STATE', { muted: !!muted });
  }

  openLeaderboard(): void {
    this.send('GHA_OPEN_LEADERBOARD');
  }

  onPause(callback: () => void): () => void {
    return this.pause.add(callback);
  }

  onResume(callback: () => void): () => void {
    return this.resume.add(callback);
  }

  onMute(callback: (muted: boolean) => void): () => void {
    return this.mute.add(callback);
  }

  onThemeChange(callback: (theme: ThemeInfo) => void): () => void {
    return this.theme.add(callback);
  }

  onLocaleChange(callback: (locale: string) => void): () => void {
    return this.localeChange.add(callback);
  }

  applyThemeTokens(target = this.env.rootStyle ? { style: this.env.rootStyle } : undefined): void {
    if (!target) return;
    for (const [name, value] of Object.entries(this.currentConfig.tokens)) {
      if (name.startsWith('--')) target.style.setProperty(name, value);
    }
  }
}

function isColorMode(value: unknown): value is ColorMode {
  return value === 'light' || value === 'dark';
}

function isTokenMap(value: unknown): value is Record<string, string> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value as Record<string, unknown>).every((v) => typeof v === 'string')
  );
}

function isBestValue(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

/**
 * Protocol 2.4: keeps `best` only as a finite number or null; anything else means unknown.
 * Protocol 2.9: keeps the `bests` entries with a board id and such a value; no usable entry
 * leaves `bests` out.
 */
function withBest(config: StartConfig): StartConfig {
  const rest = { ...config };
  if (!isBestValue(config.best)) delete rest.best;
  const bests: unknown = config.bests;
  delete rest.bests;
  if (typeof bests === 'object' && bests !== null && !Array.isArray(bests)) {
    const kept = Object.entries(bests as Record<string, unknown>).filter(
      (entry): entry is [string, number | null] => BOARD_ID.test(entry[0]) && isBestValue(entry[1]),
    );
    if (kept.length > 0) rest.bests = Object.fromEntries(kept);
  }
  return rest;
}

function isSeatIndex(value: unknown, count: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < count;
}

/** A revision or a hand number: a whole number from 0. */
function isRev(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Protocol 2.7: keeps `table` only when it is well formed (settings with a number of hands, turn
 * seconds and bots, and a host seat inside the table); anything else is dropped, as if absent.
 * Protocol 2.10: keeps `table.referee` only as a well-formed kind (else the table has none).
 */
function withTable(config: StartConfig): StartConfig {
  const table: unknown = config.table;
  if (table === undefined) return config;
  const t = table as {
    settings?: Record<string, unknown> | null;
    hostSeat?: unknown;
    referee?: unknown;
  } | null;
  const s = t?.settings;
  const valid =
    !!s &&
    typeof s.hands === 'number' &&
    Number.isInteger(s.hands) &&
    s.hands > 0 &&
    typeof s.turnSeconds === 'number' &&
    Number.isFinite(s.turnSeconds) &&
    s.turnSeconds > 0 &&
    typeof s.bots === 'boolean' &&
    isSeatIndex(t?.hostSeat, config.playerCount);
  if (valid) {
    if (t?.referee === undefined) return config;
    if (typeof t.referee === 'string' && REFEREE_KIND.test(t.referee)) return config;
    const kept = { ...(t as TableConfig) };
    delete kept.referee;
    return { ...config, table: kept };
  }
  const rest = { ...config };
  delete rest.table;
  return rest;
}

function isStartConfig(value: unknown): value is StartConfig {
  if (typeof value !== 'object' || value === null) return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.locale === 'string' &&
    typeof c.theme === 'string' &&
    isColorMode(c.colorMode) &&
    isTokenMap(c.tokens) &&
    typeof c.adsEnabled === 'boolean'
  );
}

/**
 * Creates the adapter. Inside Ayvago it sends GHA_READY and waits for GHA_START; on any other
 * host (own URL, unknown parent, no answer) it resolves to the standalone adapter.
 */
export function createPlatformAdapter(options: AdapterOptions): Promise<PlatformAdapter> {
  const env = options.env ?? browserEnv();
  const patterns = options.platformOrigins ?? DEFAULT_PLATFORM_ORIGINS;
  const standalone = new StandaloneAdapter(env.language);
  const origin = env.parentOrigin;

  if (!env.embedded || !origin || !isAllowedPlatformOrigin(origin, patterns)) {
    return Promise.resolve(standalone);
  }

  return new Promise((resolve) => {
    let settled = false;
    const stop = env.listen((data, messageOrigin, fromParent) => {
      if (settled || !fromParent || messageOrigin !== origin) return;
      const msg = data as Record<string, unknown> | null;
      if (msg && msg.type === 'GHA_START' && isStartConfig(msg.config)) {
        settled = true;
        env.clearTimeout(timer);
        stop();
        resolve(
          new AyvagoAdapter(
            env,
            origin,
            msg.config,
            options.adTimeoutMs ?? 90_000,
            options.refereeTimeoutMs,
          ),
        );
      }
    });
    const timer = env.setTimeout(() => {
      if (settled) return;
      settled = true;
      stop();
      resolve(standalone);
    }, options.handshakeTimeoutMs ?? 3000);
    env.post({ type: 'GHA_READY', gameId: options.gameId, adapter: ADAPTER_VERSION }, origin);
  });
}
