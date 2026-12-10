'use client';

import { resolveModeBoard, type Locale, type ModeId, type ScoreSubmitMode } from '@ayvago/shared';
import { gameTokens } from '@ayvago/themes';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  adResult,
  buildStartConfig,
  isTrustedGameMessage,
  originOf,
  parseGameMessage,
  refereeResult,
  relayableMove,
  type MatchSeat,
  type PlatformMessage,
  type RefereeAct,
  type RefereeMove,
} from '@/lib/gha/bridge';
import { adManager } from '@/lib/ads/client';
import { useConsentGameRunning } from '@/lib/consent/store';
import { formatScore, type ScoreFormat } from '@/lib/format';
import {
  enterPhoneLandscape,
  lockLandscape,
  locksInFullscreen,
  pausesGame,
  playsLandscapeOnPhone,
  showsRotateHint,
  stageOrientation,
  unlockOrientation,
  type PhoneLandscapeMode,
} from '@/lib/orientation';
import { useIsPhone } from '@/lib/use-is-phone';
import { usePortraitViewport } from '@/lib/use-portrait-viewport';
import { applyProgress, chosenCharacter, ensureGuest, useAccount } from '@/lib/account/store';
import { isPersonalBest, type StartBests } from '@/lib/leaderboard/best';
import {
  modeTitle,
  SHOW_BOARD_EVENT,
  type BoardChoice,
  type ShowBoardDetail,
} from '@/lib/leaderboard/boards';
import { startBests, useServerBest } from '@/lib/leaderboard/server-best';
import { beginRun, type LeftRun, type Run, type RunResult } from '@/lib/leaderboard/session';
import { recordBestScore, recordPlay, useBestScore } from '@/lib/library';
import { useSiteActivity } from '@/lib/presence/use-site-presence';
import { readThemeState, THEME_CHANGE_EVENT, type ThemeState } from '@/lib/theme-client';
import {
  CollapseIcon,
  ExpandIcon,
  MuteIcon,
  PlayIcon,
  ShareIcon,
  TheaterIcon,
  TrophyIcon,
  VolumeIcon,
} from '../icons';
import { FavoriteButton } from './favorite-button';
import { PhoneLandscapeChrome } from './phone-landscape';
import { RunRewards } from './run-rewards';
import { VoteButtons } from './vote-buttons';
import styles from './game.module.css';

type Phase = 'cover' | 'loading' | 'playing';

// Games without the SDK never send GHA_READY; after the iframe loads we show them anyway.
const NON_SDK_GRACE_MS = 1500;
// When a game takes this long, offer a reload.
const SLOW_LOAD_MS = 12_000;

/**
 * An online match (the room page): the seat goes into GHA_START, moves from this game go to
 * `send`, and `attach` receives the poster for moves and presence once the game is ready.
 */
export type MatchBinding = {
  seat: MatchSeat;
  /** This player's character as stored with their seat (null: none chosen). */
  character: string | null;
  send(json: string): void;
  attach(post: (message: PlatformMessage) => void): () => void;
  /**
   * Protocol 2.10: sends the game's act to the table's server referee and resolves with its
   * answer. Absent when the server does not referee this table: acts are refused (`disabled`).
   */
  refereeAct?(message: {
    act: RefereeAct;
    move?: RefereeMove;
    hand?: number;
  }): Promise<{ ok: boolean; reason?: string; rev?: number }>;
};

export type GamePlayerProps = {
  slug: string;
  /** Manifest id: the game's key for score sessions and leaderboards. */
  gameId: string;
  title: string;
  entry: string;
  comingSoon: boolean;
  orientation: 'portrait' | 'landscape' | 'any';
  scoreOrder: 'asc' | 'desc';
  scoreFormat: ScoreFormat;
  /**
   * The manifest's `scoring.submit` (docs/adr/0036-progress-scores.md): 'progress' for an endless
   * game whose running score (GHA_SCORE) is kept when the player leaves a solo run. Default 'end'.
   */
  scoreSubmit?: ScoreSubmitMode;
  /**
   * The game's mode boards (docs/adr/0032-mode-boards.md), titles in the page locale; empty or
   * absent for a game with one board.
   */
  boards?: BoardChoice[];
  cover: React.ReactNode;
  /** Online match: no cover (the room page already asked), no score runs, moves relayed. */
  match?: MatchBinding;
};

export function GamePlayer(props: GamePlayerProps) {
  const { slug, gameId, title, entry, comingSoon, orientation, scoreOrder, scoreFormat, cover } =
    props;
  const scoreSubmit = props.scoreSubmit ?? 'end';
  const match = props.match;
  // Read inside the message handler; a ref keeps the handler from re-subscribing.
  const boardsRef = useRef<BoardChoice[]>(props.boards ?? []);
  useEffect(() => {
    boardsRef.current = props.boards ?? [];
  }, [props.boards]);
  // The mode board of the last finished run: GHA_OPEN_LEADERBOARD shows that board.
  const lastBoardRef = useRef<ModeId>(null);
  const t = useTranslations();
  const locale = useLocale();
  const gameOrigin = useMemo(() => originOf(entry), [entry]);
  // The stage's shape: an adaptive game (`any`) is portrait on a phone, landscape on desktops and
  // tablets (slice 5.34); landscape until hydration on every device.
  const phone = useIsPhone();
  const stage = stageOrientation(orientation, phone);
  // Landscape games on a phone fill the screen sideways once started (slice 5.69).
  const landscapeOnPhone = playsLandscapeOnPhone(orientation, phone);

  const frameRef = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // GHA_START for the current game window: resolves to true once it was posted.
  const startRef = useRef<Promise<boolean> | null>(null);
  // Resolves once the player has an identity (a guest at least); runs register after that.
  const identityRef = useRef<Promise<unknown>>(Promise.resolve());
  // The run in progress, registered with the server for the leaderboards.
  const runRef = useRef<Run | null>(null);
  const runStartedRef = useRef(0);
  // Counts the toolbar's last-score updates, so a late answer never replaces a newer score.
  const resultSeqRef = useRef(0);
  const mountedRef = useRef(true);
  // Runs that reached GHA_END on this page: leaving after one may show an interstitial (Phase 3).
  const finishedRunsRef = useRef(0);
  // The sound switch as the player last set it, and whether an ad is playing over the page.
  const mutedRef = useRef(false);
  const adPlayingRef = useRef(false);

  const [phase, setPhase] = useState<Phase>(match ? 'loading' : 'cover');
  // Site presence (docs/adr/0021): on the game's page, "playing" during a solo round. Rooms and
  // tables say it themselves.
  useSiteActivity(match ? null : phase === 'playing' ? 'playing' : 'online', gameId);
  // The cookie notice keeps off a running game's touch controls (slice 3.6, ADR 0035).
  useConsentGameRunning(phase !== 'cover');
  const [frameKey, setFrameKey] = useState(0);
  const [slow, setSlow] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [theater, setTheater] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  // The phone landscape mode (slice 5.69): the browser's fullscreen, or the in-page mode where it
  // is missing or refused. Only attributes on the stage change; the iframe is never remounted.
  const [landscapeMode, setLandscapeMode] = useState<PhoneLandscapeMode>('off');
  const portraitViewport = usePortraitViewport();
  const rotateHint = showsRotateHint(landscapeMode, portraitViewport);
  const [hidden, setHidden] = useState(false);
  // The last run's score; `practice` marks a run played on Easy (protocol 2.6, never ranked).
  const [result, setResult] = useState<{
    score: number;
    improved: boolean;
    practice: boolean;
  } | null>(null);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  // The post-run "rate this game" nudge (docs/specs/voting.md §2), shown at most once per game.
  const [votePrompt, setVotePrompt] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // True once the game completed the SDK handshake; exposed for diagnostics and tests.
  const [connected, setConnected] = useState(false);
  // The best shown before a run: the server's (all-time board) when it can answer, else this
  // browser's library (Firebase off, still loading, read failed). docs/adr/0017.
  const account = useAccount();
  const accountUid =
    account.status === 'signedIn' ? account.uid : account.status === 'signedOut' ? null : undefined;
  const serverBest = useServerBest(gameId, accountUid);
  const localBest = useBestScore(slug);
  const best = serverBest !== undefined ? serverBest : localBest;

  // Messages always go to the game's registered origin, never '*'.
  const post = useCallback(
    (message: PlatformMessage) => {
      frameRef.current?.contentWindow?.postMessage(message, gameOrigin);
    },
    [gameOrigin],
  );

  /**
   * Leaves the open solo run (a new run, a replay or reload, another page, the tab going away).
   * A progress game's run with a reported score is finished with it (docs/adr/0036-progress-
   * scores.md); any other run is abandoned (slice 5.22). Nothing shows over the game: only the
   * toolbar's last score and best and the header's XP follow. `pageExit`: pagehide (keepalive).
   */
  const leaveRun = useCallback(
    (pageExit = false) => {
      const run = runRef.current;
      runRef.current = null;
      const left: LeftRun | null = run?.leave({ pageExit }) ?? null;
      if (!left || pageExit) return;
      const { score } = left;
      // A progress run goes to the default board: the browser's own best follows, as on GHA_END.
      const localImproved = recordBestScore(slug, score, scoreOrder);
      const seq = ++resultSeqRef.current;
      void left.result.then((finished) => {
        const earned = runProgress(finished);
        if (earned) applyProgress(earned);
        if (!mountedRef.current || resultSeqRef.current !== seq) return;
        const improved =
          finished === null
            ? localImproved
            : finished.status === 'recorded' && isPersonalBest(finished.boards.all);
        setResult({ score, improved, practice: false });
      });
    },
    [slug, scoreOrder],
  );
  // The pagehide and unmount handlers are set up once; they call the latest leaveRun.
  const leaveRunRef = useRef(leaveRun);
  useEffect(() => {
    leaveRunRef.current = leaveRun;
  }, [leaveRun]);

  const sendStart = useCallback((): Promise<boolean> => {
    if (startRef.current) return startRef.current;
    const target = frameRef.current?.contentWindow;
    // The player's character (protocol 2.2): the seat's in a match, else the profile's choice.
    const character = match ? Promise.resolve(match.character) : chosenCharacter();
    // The player's server best (protocol 2.4) and, for a game with mode boards, every board's
    // (protocol 2.9); solo runs only: online rounds are not ranked. Both reads have their own
    // short timeout and run side by side.
    const best: Promise<StartBests> = match
      ? Promise.resolve({ best: undefined })
      : startBests(gameId, boardsRef.current);
    // Ads (docs/adr/0023): true only when a rewarded ad can be served now; false at once while
    // ads are off, and always in online matches.
    const ads = adManager.startAdsEnabled(Boolean(match));
    startRef.current = Promise.all([character, best, ads]).then(([chosen, serverBest, adsOn]) => {
      // A reload in the meantime opened a new game window, which asks again.
      if (frameRef.current?.contentWindow !== target) return false;
      const theme = readThemeState();
      post({
        type: 'GHA_START',
        config: buildStartConfig(
          {
            theme: theme.theme,
            colorMode: theme.mode,
            tokens: gameTokens(theme.theme, theme.mode),
            locale,
            adsEnabled: adsOn,
            character: chosen,
            best: serverBest.best,
            bests: serverBest.bests,
          },
          match?.seat,
        ),
      });
      return true;
    });
    return startRef.current;
  }, [locale, post, match, gameId]);

  // Bridge: only trusted, well-formed messages from this game's frame are handled.
  useEffect(() => {
    if (phase === 'cover') return;
    function onMessage(event: MessageEvent) {
      if (!isTrustedGameMessage(event, frameRef.current?.contentWindow, gameOrigin)) return;
      const message = parseGameMessage(event.data);
      if (!message) return;
      switch (message.type) {
        case 'ready':
          // Connected (moves and presence flow) only once the game has its GHA_START.
          sendStart().then((sent) => {
            if (sent) setConnected(true);
          });
          setPhase('playing');
          break;
        case 'loading':
          setProgress(message.progress);
          break;
        case 'muteState':
          // The game's own sound switch was used: the toolbar button follows it (no echo back).
          // While an ad plays the platform muted the game itself; that is not the player's choice.
          if (adPlayingRef.current) break;
          setMuted(message.muted);
          break;
        case 'moveOut': {
          const json = match ? relayableMove(message.data) : null;
          if (json) match?.send(json);
          break;
        }
        case 'refereeAct': {
          // Protocol 2.10: only a refereed table has someone to ask; the answer echoes the id.
          const id = message.id;
          const answer = match?.refereeAct
            ? match.refereeAct(message)
            : Promise.resolve({ ok: false, reason: 'disabled' });
          void answer.then((result) => post(refereeResult(id, result)));
          break;
        }
        case 'sessionStart':
          // Online rounds are not ranked: the leaderboards are for solo runs.
          if (match) break;
          // A run still open never reached GHA_END: its time counts, not a play (slice 5.22); a
          // progress game's run is finished with its last score (docs/adr/0036).
          leaveRun();
          runRef.current = beginRun(gameId, identityRef.current, { submit: scoreSubmit });
          runStartedRef.current = Date.now();
          setRunResult(null);
          break;
        case 'score':
          // A progress game's running score (docs/adr/0036): the run keeps the last one, to be
          // finished with when the player leaves. Other games' mid-run scores are not used.
          if (match) break;
          runRef.current?.report(message.score);
          break;
        case 'end': {
          if (match) break;
          if (message.score === null) {
            // An end without a score: the run's time still counts (a progress run is finished
            // with its last reported score).
            finishedRunsRef.current += 1;
            leaveRun();
            if (shouldPromptVote(slug, Date.now() - runStartedRef.current)) setVotePrompt(true);
            break;
          }
          const run = runRef.current;
          runRef.current = null;
          finishedRunsRef.current += 1;
          resultSeqRef.current += 1;
          const score = message.score;
          // A run played on Easy is practice (docs/adr/0018-difficulty-easy-is-practice.md):
          // it earns reduced XP, but is never ranked and is never a personal best.
          const practice = message.difficulty === 'easy';
          // The run's board (protocol 2.9): a mode board the game lists, else its default.
          const board = resolveModeBoard(boardsRef.current, message.board);
          lastBoardRef.current = board;
          // The browser's own best stays up to date as the fallback for unrecorded runs;
          // it is the default board's, so practice runs and mode boards never touch it.
          const localImproved =
            practice || board !== null ? false : recordBestScore(slug, score, scoreOrder);
          // A registered run waits for the server's verdict before it is called a personal
          // best; without one (Firebase off, not registered) the browser's answer stands.
          const shown = { score, improved: run ? false : localImproved, practice };
          setResult(shown);
          run?.finish(score, { practice, continues: message.continues, board }).then((finished) => {
            setRunResult(finished);
            const improved =
              finished === null
                ? localImproved
                : !practice &&
                  finished.status === 'recorded' &&
                  isPersonalBest(finished.boards.all);
            // Only this run's result changes; a newer run or a replay keeps its own.
            setResult((current) => (current === shown ? { ...shown, improved } : current));
            // XP, level and achievements: the header chip and the stage notes follow.
            const earned = runProgress(finished);
            if (earned) applyProgress(earned);
          });
          if (shouldPromptVote(slug, Date.now() - runStartedRef.current)) setVotePrompt(true);
          break;
        }
        case 'adRequest': {
          // Ads (docs/adr/0023): this page shows the ad, never the game. While ads are off, in
          // online matches and for interstitials during a run the answer is "not shown" at once;
          // `rewarded` is true only after grantAdReward confirmed it. The game carries on either way.
          const id = message.id;
          let mutedBefore = false;
          adManager
            .request({
              format: message.format,
              placement: message.placement,
              gameId,
              moment: { online: Boolean(match), inRun: runRef.current !== null },
              beforeAd: () => {
                adPlayingRef.current = true;
                mutedBefore = mutedRef.current;
                post({ type: 'GHA_MUTE', muted: true });
              },
              afterAd: () => {
                post({ type: 'GHA_MUTE', muted: mutedBefore });
                adPlayingRef.current = false;
              },
              notify: (note) => setToast(t(`ads.${note}`)),
            })
            .then((answer) => post(adResult(id, answer)));
          break;
        }
        case 'openLeaderboard': {
          // A game with mode boards: the panel shows the board of the last run.
          if (boardsRef.current.length > 1) {
            const detail: ShowBoardDetail = { gameId, board: lastBoardRef.current };
            window.dispatchEvent(new CustomEvent(SHOW_BOARD_EVENT, { detail }));
          }
          document.getElementById('leaderboard')?.scrollIntoView({ behavior: 'smooth' });
          break;
        }
        default:
          break;
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [
    phase,
    gameOrigin,
    post,
    sendStart,
    slug,
    gameId,
    scoreOrder,
    scoreSubmit,
    leaveRun,
    match,
    t,
  ]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  // Leaving a game page after finishing a run is one of the platform's own ad moments (an
  // interstitial between games, Phase 3). Never after online matches; the caps and the minimum
  // gap apply, and nothing happens while ads are off.
  useEffect(() => {
    if (match) return;
    return () => {
      if (finishedRunsRef.current > 0) void adManager.leaveInterstitial();
    };
  }, [match]);

  // Leaving the game page (another route, the component goes away) leaves the open run; closing
  // or reloading the tab does too, through a keepalive request (slice 5.22, docs/adr/0036).
  useEffect(() => {
    mountedRef.current = true;
    function onPageHide() {
      leaveRunRef.current(true);
    }
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      mountedRef.current = false;
      leaveRunRef.current();
    };
  }, []);

  // An online match opens the game straight away; it still counts as a play.
  useEffect(() => {
    if (match) recordPlay(slug);
  }, [match, slug]);

  // Online match: moves and presence reach the game once it has its seat (GHA_START).
  useEffect(() => {
    if (!match || !connected) return;
    return match.attach(post);
  }, [match, connected, post]);

  // Pause the game while the tab is hidden or the rotate hint covers it, and resume it after
  // (solo only: an online round runs for every player).
  useEffect(() => {
    function onVisibility() {
      setHidden(document.hidden);
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
  const paused = pausesGame({
    online: Boolean(match),
    playing: phase === 'playing',
    hidden,
    rotateHint,
  });
  const pausedRef = useRef(false);
  useEffect(() => {
    if (phase !== 'playing' || match) {
      // A new game window (reload) starts unpaused; nothing is sent to it.
      pausedRef.current = false;
      return;
    }
    if (paused === pausedRef.current) return;
    pausedRef.current = paused;
    post({ type: paused ? 'GHA_PAUSE' : 'GHA_RESUME' });
  }, [paused, phase, match, post]);

  // Forward theme switches to the running game.
  useEffect(() => {
    if (phase !== 'playing') return;
    function onTheme(event: Event) {
      const { theme, mode } = (event as CustomEvent<ThemeState>).detail;
      post({ type: 'GHA_THEME_CHANGE', theme, colorMode: mode, tokens: gameTokens(theme, mode) });
    }
    window.addEventListener(THEME_CHANGE_EVENT, onTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, onTheme);
  }, [phase, post]);

  // Slow-load hint.
  useEffect(() => {
    if (phase !== 'loading') return;
    setSlow(false);
    const timer = window.setTimeout(() => setSlow(true), SLOW_LOAD_MS);
    return () => window.clearTimeout(timer);
  }, [phase, frameKey]);

  // Theater mode widens the page layout through an attribute on <html>.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-theater', theater);
    return () => document.documentElement.removeAttribute('data-theater');
  }, [theater]);

  useEffect(() => {
    function onFullscreen() {
      const on = document.fullscreenElement === stageRef.current;
      setFullscreen(on);
      // Leaving fullscreen another way (Esc, the system back gesture) releases the orientation too,
      // and ends the phone landscape mode it belonged to.
      if (!on) {
        unlockOrientation();
        setLandscapeMode((mode) => (mode === 'fullscreen' ? 'off' : mode));
      }
    }
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  // The in-page mode covers the viewport: the page under it does not scroll (an attribute on
  // <html>, like theater mode), and Esc leaves it as it leaves real fullscreen.
  useEffect(() => {
    if (landscapeMode !== 'page') return;
    document.documentElement.setAttribute('data-stage-fill', '');
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setLandscapeMode('off');
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.removeAttribute('data-stage-fill');
      window.removeEventListener('keydown', onKey);
    };
  }, [landscapeMode]);

  // Leaving the page in fullscreen hands the screen back.
  useEffect(() => {
    const stageElement = stageRef.current;
    return () => {
      if (stageElement && document.fullscreenElement === stageElement) {
        unlockOrientation();
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  // An online match's game opens without the cover: on a phone a landscape game fills the screen
  // at once. The browser allows fullscreen only shortly after the player's own tap (the start);
  // otherwise the in-page mode does it.
  const autoEnteredRef = useRef(false);
  useEffect(() => {
    if (!match || !landscapeOnPhone || autoEnteredRef.current) return;
    autoEnteredRef.current = true;
    // enterLandscape only reads refs and state setters.
    void enterLandscape();
  }, [match, landscapeOnPhone]);

  useEffect(() => {
    if (!votePrompt) return;
    const timer = window.setTimeout(() => setVotePrompt(false), 10_000);
    return () => window.clearTimeout(timer);
  }, [votePrompt]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  /** Phone landscape mode on: call inside the player's gesture (fullscreen needs it). */
  async function enterLandscape() {
    const mode = await enterPhoneLandscape(stageRef.current);
    // A system exit before the answer arrived leaves the mode off.
    if (mode === 'fullscreen' && document.fullscreenElement !== stageRef.current) return;
    setLandscapeMode(mode);
  }

  /** Phone landscape mode off: the exit button, or the toolbar's fullscreen button. */
  function exitLandscape() {
    setLandscapeMode('off');
    if (document.fullscreenElement) {
      unlockOrientation();
      void document.exitFullscreen().catch(() => {});
    }
  }

  function play() {
    // First, while the tap still counts as the player's gesture: a landscape game on a phone
    // fills the screen sideways (slice 5.69).
    if (landscapeOnPhone) void enterLandscape();
    startRef.current = null;
    setConnected(false);
    setResult(null);
    setRunResult(null);
    leaveRun();
    setProgress(null);
    setPhase('loading');
    recordPlay(slug);
    // Every player gets an identity on their first game (a guest unless signed in); never blocks play.
    identityRef.current = ensureGuest(locale as Locale);
    identityRef.current.catch((error) => console.warn('[account] guest sign-in failed', error));
  }

  function reload() {
    // A new game window: the run in the old one is left.
    leaveRun();
    startRef.current = null;
    setConnected(false);
    setProgress(null);
    setPhase('loading');
    setFrameKey((key) => key + 1);
  }

  function onFrameLoad() {
    window.setTimeout(() => {
      setPhase((current) => (current === 'loading' ? 'playing' : current));
    }, NON_SDK_GRACE_MS);
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    post({ type: 'GHA_MUTE', muted: next });
  }

  async function toggleFullscreen() {
    // On a phone a landscape game's fullscreen is the phone landscape mode, which also works where
    // the browser has no element fullscreen (iPhone Safari).
    if (landscapeOnPhone) {
      if (landscapeMode === 'off') await enterLandscape();
      else exitLandscape();
      return;
    }
    try {
      if (document.fullscreenElement) {
        unlockOrientation();
        await document.exitFullscreen();
      } else {
        await stageRef.current?.requestFullscreen();
        // A landscape game turns the phone sideways at once; portrait games keep the device's own
        // orientation, as before.
        if (locksInFullscreen(orientation)) await lockLandscape();
      }
    } catch {
      // Fullscreen can be refused (iOS Safari, embedded views); theater mode still works.
    }
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setToast(t('player.linkCopied'));
    } catch {
      // The user cancelled the share sheet or clipboard access was refused.
    }
  }

  const showFrame = phase !== 'cover';
  const filling = fullscreen || landscapeMode !== 'off';

  return (
    <div className={styles.player}>
      <div
        ref={stageRef}
        className={styles.stage}
        data-orientation={stage}
        data-game-orientation={orientation}
        data-fullscreen={fullscreen}
        data-phone-landscape={landscapeMode}
        data-phase={phase}
        data-bridge={connected ? 'connected' : 'none'}
      >
        {showFrame ? (
          <iframe
            key={frameKey}
            ref={frameRef}
            className={styles.frame}
            src={entry}
            title={t('player.frameTitle', { title })}
            sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
            allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope"
            referrerPolicy="origin"
            onLoad={onFrameLoad}
          />
        ) : null}

        {phase === 'playing' ? <RunRewards progress={runProgress(runResult)} /> : null}

        {landscapeMode !== 'off' ? (
          <PhoneLandscapeChrome rotateHint={rotateHint} onExit={exitLandscape} />
        ) : null}

        {phase !== 'playing' ? (
          <div className={styles.overlay}>
            {cover}
            <div className={styles.overlayContent}>
              {comingSoon ? (
                <>
                  <strong className={styles.overlayTitle}>{t('game.comingSoonTitle')}</strong>
                  <p>{t('game.comingSoonBody')}</p>
                </>
              ) : phase === 'cover' ? (
                <button type="button" className={styles.playButton} onClick={play}>
                  <PlayIcon size={28} />
                  {t('game.play')}
                </button>
              ) : (
                <>
                  <span className={styles.spinner} aria-hidden="true" />
                  <p role="status">{t('game.loading', { title })}</p>
                  {progress !== null ? (
                    <progress className={styles.progress} value={progress} max={1} />
                  ) : null}
                  {slow ? (
                    <>
                      <p>{t('game.notResponding')}</p>
                      <button type="button" className={styles.secondaryButton} onClick={reload}>
                        {t('game.retry')}
                      </button>
                    </>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <div className={styles.toolbar} role="toolbar" aria-label={t('player.toolbar')}>
        {/* The game's name at the left of the bar (the page heading is hidden when the art shows
            the logo); phones leave it out to keep the bar to one line. */}
        <span className={styles.toolbarTitle} aria-hidden="true">
          {title}
        </span>
        <div className={styles.scoreArea} aria-live="polite">
          {/* Phones show the short form (a number, a trophy for a best), so the toolbar keeps to
              one line; the full sentence stays for screen readers. */}
          {result ? (
            <span className={styles.scoreText}>
              <span className={styles.scoreFull}>
                {t('game.lastScore', { score: formatScore(result.score, scoreFormat, locale) })}
                {result.improved ? (
                  <strong className={styles.best}> · {t('game.personalBest')}</strong>
                ) : null}
              </span>
              <span className={styles.scoreShort} aria-hidden="true">
                {formatScore(result.score, scoreFormat, locale)}
                {result.improved ? <TrophyIcon size={16} className={styles.best} /> : null}
              </span>
            </span>
          ) : best !== null ? (
            <span className={styles.scoreText}>
              <span className={styles.scoreFull}>
                {t('game.bestScore', { score: formatScore(best, scoreFormat, locale) })}
              </span>
              <span className={styles.scoreShort} aria-hidden="true">
                <TrophyIcon size={16} />
                {formatScore(best, scoreFormat, locale)}
              </span>
            </span>
          ) : null}
          {/* An Easy run says so whatever the server answered: it is never ranked. */}
          {result?.practice ? (
            <span className={styles.runNote} data-testid="run-practice">
              {t('game.runPractice')}
            </span>
          ) : runResult ? (
            <RunNote result={runResult} boards={props.boards ?? []} />
          ) : null}
          {toast ? <span className={styles.toast}>{toast}</span> : null}
        </div>
        {comingSoon ? null : (
          <VoteButtons gameId={gameId} highlight={votePrompt} onMessage={setToast} />
        )}
        <FavoriteButton slug={slug} />
        <button
          type="button"
          className={styles.toolButton}
          onClick={share}
          aria-label={t('player.share')}
          title={t('player.share')}
        >
          <ShareIcon />
        </button>
        {showFrame ? (
          <button
            type="button"
            className={styles.toolButton}
            onClick={toggleMute}
            aria-pressed={muted}
            aria-label={muted ? t('player.unmute') : t('player.mute')}
            title={muted ? t('player.unmute') : t('player.mute')}
          >
            {muted ? <MuteIcon /> : <VolumeIcon />}
          </button>
        ) : null}
        {comingSoon ? null : (
          <>
            <span className={styles.toolDivider} aria-hidden="true" />
            <button
              type="button"
              className={styles.toolButton}
              data-desktop-only
              onClick={() => setTheater((v) => !v)}
              aria-pressed={theater}
              aria-label={theater ? t('player.exitTheater') : t('player.theater')}
              title={theater ? t('player.exitTheater') : t('player.theater')}
            >
              <TheaterIcon />
            </button>
            <button
              type="button"
              className={styles.toolButton}
              data-primary
              onClick={toggleFullscreen}
              aria-label={filling ? t('player.exitFullscreen') : t('player.fullscreen')}
              title={filling ? t('player.exitFullscreen') : t('player.fullscreen')}
            >
              {filling ? <CollapseIcon /> : <ExpandIcon />}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// Ask for a vote after the third finished run of a game or after a run longer than 5 minutes,
// once per game and browser.
const PROMPT_AFTER_RUNS = 3;
const PROMPT_AFTER_MS = 5 * 60 * 1000;

function shouldPromptVote(slug: string, runMs: number): boolean {
  try {
    const promptedKey = `ayvago:vote-prompted:${slug}`;
    if (window.localStorage.getItem(promptedKey)) return false;
    const runsKey = `ayvago:runs:${slug}`;
    const runs = Number(window.localStorage.getItem(runsKey) ?? 0) + 1;
    window.localStorage.setItem(runsKey, String(runs));
    if (runs < PROMPT_AFTER_RUNS && runMs < PROMPT_AFTER_MS) return false;
    window.localStorage.setItem(promptedKey, '1');
    return true;
  } catch {
    return false;
  }
}

/** XP, level and achievements a finished run earned, ranked or practice; null otherwise. */
function runProgress(result: RunResult | null) {
  return result?.status === 'recorded' || result?.status === 'practice'
    ? (result.progress ?? null)
    : null;
}

/** What happened to the last run on the leaderboard, next to the score. */
function RunNote({ result, boards }: { result: RunResult; boards: BoardChoice[] }) {
  const t = useTranslations('game');
  // Practice runs show their own note (game.runPractice) instead.
  if (result.status === 'practice') return null;
  if (result.status === 'flagged') return <span className={styles.runNote}>{t('runFlagged')}</span>;
  if (result.status === 'rejected') {
    return result.reason === 'too-short' ? (
      <span className={styles.runNote}>{t('runTooShort')}</span>
    ) : null;
  }
  const { rank, previousRank } = result.boards.season;
  // A mode board's rank says which board (docs/adr/0032-mode-boards.md).
  const board = modeTitle(boards, result.board ?? null);
  const up = previousRank !== null && previousRank > rank;
  return (
    <span className={styles.runNote}>
      {board
        ? up
          ? t('runRankUpBoard', { rank, previous: previousRank, board })
          : t('runRankBoard', { rank, board })
        : up
          ? t('runRankUp', { rank, previous: previousRank })
          : t('runRank', { rank })}
    </span>
  );
}
