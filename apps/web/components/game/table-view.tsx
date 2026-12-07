'use client';

import {
  DEFAULT_TABLE_SETTINGS,
  isDuelTable,
  type Locale,
  type LobbyPresence,
  type TableSettings,
  type TableVisibility,
} from '@ayvago/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ensureGuest, useAccount } from '@/lib/account/store';
import { firebaseEnabled } from '@/lib/firebase/client';
import type { PlatformMessage } from '@/lib/gha/bridge';
import { parseRoomCode } from '@/lib/netcode/room-code';
import { lobbyPlayers } from '@/lib/lobby/lobby-data';
import { rememberTable, serverNow, syncServerClock, watchLobbyPlayers } from '@/lib/lobby/lobby';
import { invitePlayer, useOutgoingInvites, withdrawInvites } from '@/lib/lobby/outgoing';
import { useLobbyPresence } from '@/lib/lobby/use-presence';
import {
  extendedStart,
  handoverDelay,
  hostSeat,
  nextBotNumber,
  seatOf,
  seatedUids,
  secondsLeft,
  tableReady,
} from '@/lib/netcode/table-data';
import {
  okeyRefereeEnabled,
  tableActInput,
  tableReferee,
  refereeStateMessage,
  timeoutClaimDelay,
  claimedTurnStart,
  earlyTimeoutAnswer,
  type RefereePart,
} from '@/lib/netcode/referee-data';
import { callTableAct, watchReferee } from '@/lib/netcode/referee';
import {
  addBot,
  claimHost,
  clearHostLeft,
  clearSeat,
  createTable,
  joinTable,
  leaveTable,
  moveStart,
  openTableChannel,
  setAutoStart,
  setTableSettings,
  setTableVisibility,
  startTable,
  trackTablePresence,
  watchTable,
  type Table,
  type TableChannel,
} from '@/lib/netcode/tables';
import { useRouter } from '@/i18n/navigation';
import { GamePlayer, type GamePlayerProps, type MatchBinding } from './game-player';
import type { LeaveMode } from './leave-table-dialog';
import type { Copied } from './room-parts';
import { TableScreen, type HostNotice, type TableScreenView } from './table-screen';

type View = TableScreenView;

export type TableViewProps = Omit<GamePlayerProps, 'match' | 'comingSoon'> & {
  /** null: open a new table and move to its address. */
  code: string | null;
  gamePath: string;
  /** Number of seats (the game's most players; two: a duel without bots, docs/adr/0026). */
  size: number;
  /** The game's card art for the page header (slice 5.52). */
  thumb: ReactNode;
};

// A guest's generated name usually arrives with the profile within a moment.
const NAME_WAIT_MS = 3000;
// A short drop (a phone switching networks) is not a leave yet.
const LEAVE_GRACE_MS = 4000;
// The auto-start countdown on screen.
const TICK_MS = 500;
// A timeout claim the referee found a little early is asked again this much later, a few times.
const TIMEOUT_RETRY_MS = 2000;
const TIMEOUT_TRIES = 3;

/**
 * A game table for up to four (docs/adr/0015-tables-for-four-with-bots.md): open or join, invite
 * link, seats that the host fills with bots, then the game for everyone once the host starts it.
 */
export function TableView(props: TableViewProps) {
  const { code, gamePath, slug, gameId, title, size, thumb, ...playerProps } = props;
  const t = useTranslations('table');
  const tOnline = useTranslations('online');
  const locale = useLocale() as Locale;
  const router = useRouter();
  const account = useAccount();

  const [view, setView] = useState<View>(() =>
    !firebaseEnabled()
      ? { kind: 'error', reason: 'unavailable' }
      : code === null
        ? { kind: 'setup' }
        : { kind: 'loading' },
  );
  const [table, setTable] = useState<Table | null>(null);
  const [nameTimedOut, setNameTimedOut] = useState(false);
  const [inviteUrl, setInviteUrl] = useState('');
  const [copied, setCopied] = useState<Copied>(null);
  const [canShare, setCanShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [away, setAway] = useState<number[]>([]);
  const [lobby, setLobby] = useState<LobbyPresence[]>([]);
  const [inviting, setInviting] = useState<string | null>(null);
  const [inviteNotice, setInviteNotice] = useState<'inviteLimit' | 'inviteFailed' | null>(null);
  const outgoing = useOutgoingInvites();
  const tLobby = useTranslations('lobby');
  // A two-seat table (Tavla): no bots and no hands or turn settings (docs/adr/0026).
  const duel = isDuelTable(size);
  // "Open a table": the settings chosen before the table exists.
  const [draft, setDraft] = useState<TableSettings>(DEFAULT_TABLE_SETTINGS);
  const [draftVisibility, setDraftVisibility] = useState<TableVisibility>('private');
  const [creating, setCreating] = useState(false);
  // Re-renders the auto-start countdown.
  const [, setTick] = useState(0);
  const [hostNotice, setHostNotice] = useState<HostNotice>(null);
  // "Leave table" (slice 5.20): the confirmation, then the write before going to the lobby.
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveFailed, setLeaveFailed] = useState(false);
  const leavingRef = useRef(false);
  const leaveButtonRef = useRef<HTMLButtonElement>(null);
  const presenceStopRef = useRef<((remove?: boolean) => void) | null>(null);

  const startedRef = useRef(false);
  const channelRef = useRef<TableChannel | null>(null);
  const posterRef = useRef<((message: PlatformMessage) => void) | null>(null);
  const queueRef = useRef<PlatformMessage[]>([]);

  const uid = account.status === 'signedIn' ? account.uid : null;
  const profileName = account.status === 'signedIn' ? (account.profile?.username ?? null) : null;
  const name = profileName ?? (nameTimedOut ? tOnline('defaultName') : null);
  const myCharacter = account.status === 'signedIn' ? (account.profile?.characterId ?? null) : null;
  const tableCode = code === null ? null : parseRoomCode(code);
  const isHost = !!table && !!uid && table.hostUid === uid;
  const mySeat = table && uid ? seatOf(table, uid) : -1;
  const playing = table?.status === 'playing' && mySeat >= 0;
  // Server-dealt Okey (protocol 2.10, docs/adr/0033): behind NEXT_PUBLIC_OKEY_REFEREE.
  const referee = tableReferee(gameId, okeyRefereeEnabled());
  // The referee's public view as last read, and the last GHA_REFEREE_STATE (a reloaded game gets
  // it again when it attaches).
  const [refereeView, setRefereeView] = useState<RefereePart | null>(null);
  const refereeStateRef = useRef<PlatformMessage | null>(null);
  // The latest referee view, for acts the game sends (a timeout claim names the turn it means).
  const refereeViewRef = useRef<RefereePart | null>(null);
  refereeViewRef.current = refereeView;
  const tableRef = useRef<Table | null>(null);
  tableRef.current = table;

  // In the game's lobby list while seated here (docs/adr/0019): "at a table", then "playing".
  useLobbyPresence(
    gameId,
    name,
    view.kind === 'table' && mySeat >= 0 && !leaving ? (playing ? 'playing' : 'table') : null,
  );

  // Messages for the game wait until it has its seat (GHA_START). Of the referee's states only
  // the latest waits (each one is the whole match).
  const deliver = useCallback((message: PlatformMessage) => {
    if (posterRef.current) {
      posterRef.current(message);
      return;
    }
    if (message.type === 'GHA_REFEREE_STATE') {
      queueRef.current = queueRef.current.filter((queued) => queued.type !== 'GHA_REFEREE_STATE');
    }
    queueRef.current.push(message);
  }, []);

  // Every player needs an identity; a guest account is made on the spot.
  useEffect(() => {
    if (view.kind === 'error') return;
    ensureGuest(locale).catch(() => setView({ kind: 'error', reason: 'failed' }));
    const timer = window.setTimeout(() => setNameTimedOut(true), NAME_WAIT_MS);
    return () => window.clearTimeout(timer);
    // Runs once per page; the locale does not change while a table is open.
  }, []);

  // "Open a table" from the game page: private by default (reached through its link and
  // invites), with the settings the player picked.
  async function openNewTable() {
    if (!uid || !name || creating) return;
    setCreating(true);
    try {
      const created = await createTable({
        uid,
        name,
        gameId,
        slug,
        size,
        character: myCharacter,
        visibility: draftVisibility,
        settings: draft,
      });
      rememberTable(gameId, created);
      router.replace(`${gamePath}/table/${created}`);
    } catch {
      setView({ kind: 'error', reason: 'failed' });
    }
  }

  // Take a seat at the table from the link.
  useEffect(() => {
    if (!uid || !name || startedRef.current || view.kind !== 'loading' || code === null) return;
    startedRef.current = true;
    if (!tableCode) {
      setView({ kind: 'error', reason: 'missing' });
      return;
    }
    joinTable(tableCode, uid, name, myCharacter)
      .then((result) => {
        if (result.kind !== 'seated') {
          setView({ kind: 'error', reason: result.kind });
          return;
        }
        if (result.table.slug !== slug) {
          router.replace(`/games/${result.table.slug}/table/${tableCode}`);
          return;
        }
        setTable(result.table);
        setView({ kind: 'table' });
        // The lobby points back here (docs/adr/0019).
        rememberTable(gameId, tableCode);
      })
      .catch(() => setView({ kind: 'error', reason: 'failed' }));
  }, [uid, name, myCharacter, view.kind, code, tableCode, gameId, slug, size, gamePath, router]);

  // Live table state.
  useEffect(() => {
    if (view.kind !== 'table' || !tableCode || !uid) return;
    let cancelled = false;
    let stop: (() => void) | null = null;
    watchTable(tableCode, (next) => {
      if (cancelled) return;
      // This player's own leave closes the table on the way out: no error for them.
      if (next && (next.status !== 'closed' || leavingRef.current)) setTable(next);
      else setView({ kind: 'error', reason: 'closed' });
    }).then((unsubscribe) => (cancelled ? unsubscribe() : (stop = unsubscribe)));
    // The auto-start countdown runs on the database's clock.
    syncServerClock().catch(() => undefined);
    setInviteUrl(`${window.location.origin}${window.location.pathname}`);
    setCanShare(typeof navigator.share === 'function');
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [view.kind, tableCode, uid]);

  // This player's presence at the table, until they leave it.
  useEffect(() => {
    if (view.kind !== 'table' || !tableCode || !uid || leaving) return;
    let cancelled = false;
    let stopped = false;
    let keepEntry = false;
    let stopTracking: ((remove?: boolean) => void) | null = null;
    const stop = (remove = true) => {
      if (stopped) return;
      stopped = true;
      keepEntry = !remove;
      stopTracking?.(remove);
    };
    presenceStopRef.current = stop;
    trackTablePresence(tableCode, uid).then((unsubscribe) => {
      if (cancelled || stopped) unsubscribe(!keepEntry);
      else stopTracking = unsubscribe;
    });
    return () => {
      cancelled = true;
      stop();
      if (presenceStopRef.current === stop) presenceStopRef.current = null;
    };
  }, [view.kind, tableCode, uid, leaving]);

  // Players online in this game's lobby, to invite while the table waits for players.
  const waitingHere = view.kind === 'table' && !!table && table.status === 'open' && mySeat >= 0;
  useEffect(() => {
    if (!waitingHere) return;
    let cancelled = false;
    let stop: (() => void) | null = null;
    watchLobbyPlayers(gameId, (players) => !cancelled && setLobby(players))
      .then((unsubscribe) => (cancelled ? unsubscribe() : (stop = unsubscribe)))
      .catch(() => undefined);
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [waitingHere, gameId]);

  async function invite(player: LobbyPresence) {
    if (!uid || !name || !table) return;
    setInviting(player.uid);
    setInviteNotice(null);
    const status = await invitePlayer({
      from: uid,
      fromName: name,
      fromCharacter: myCharacter,
      to: player.uid,
      gameId,
      slug,
      tableCode: table.code,
    });
    if (status === 'limit') setInviteNotice('inviteLimit');
    else if (status === 'failed') setInviteNotice('inviteFailed');
    setInviting(null);
  }

  // ---- Auto start (docs/adr/0020) ------------------------------------------------------------
  const counting = view.kind === 'table' && table?.status === 'open' && table.startAt !== null;
  useEffect(() => {
    if (!counting) return;
    const timer = window.setInterval(() => setTick((n) => n + 1), TICK_MS);
    return () => window.clearInterval(timer);
  }, [counting]);

  // The players this page has seen sit down. The host gives each new one at least
  // AUTO_START_JOIN_MS of the countdown.
  const knownRef = useRef<Set<string> | null>(null);
  const humansKey = table ? seatedUids(table).join(',') : '';
  useEffect(() => {
    const current = tableRef.current;
    if (view.kind !== 'table' || !current) return;
    const humans = seatedUids(current);
    const known = knownRef.current;
    knownRef.current = new Set([...(known ?? []), ...humans]);
    if (!known || !isHost || current.status !== 'open' || current.startAt === null) return;
    if (!humans.some((player) => !known.has(player))) return;
    const later = extendedStart(current.startAt, serverNow());
    if (later !== null) {
      moveStart(current.code, later).catch((error) =>
        console.warn('[netcode] countdown update failed', error),
      );
    }
  }, [view.kind, humansKey, isHost]);

  // The host's page starts the table when the countdown ends: empty seats get bots (when the
  // table allows them) in the same transaction.
  const seatsShape = table ? table.seats.map((seat) => seat?.kind ?? '-').join('') : '';
  const startAt = table?.status === 'open' ? (table?.startAt ?? null) : null;
  useEffect(() => {
    if (view.kind !== 'table' || !isHost || startAt === null || !tableCode) return;
    let cancelled = false;
    const timer = window.setTimeout(
      () => {
        startTable(tableCode, (n) => t('botName', { n }), knownRef.current ?? new Set())
          .then((result) => {
            const current = tableRef.current;
            if (cancelled || result !== 'newPlayer' || !current?.startAt) return;
            // Someone sat down this very moment: give them the countdown first.
            const later = extendedStart(current.startAt, serverNow());
            if (later !== null) return moveStart(tableCode, later);
          })
          .catch((error) => console.warn('[netcode] auto start failed', error));
      },
      Math.max(0, startAt - serverNow()),
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // seatsShape: with bots off, a new attempt once more seats are taken.
  }, [view.kind, isHost, startAt, tableCode, seatsShape, t]);

  // ---- Host hand-over (docs/adr/0020) --------------------------------------------------------
  // When the host's table page has been gone for HOST_HANDOVER_MS, the present seated player in
  // the lowest seat takes over (the next ones a little later, in case the first is stuck).
  const delay = table && uid && view.kind === 'table' ? handoverDelay(table, uid) : null;
  const hostUid = table?.hostUid ?? null;
  useEffect(() => {
    if (delay === null || !hostUid || !tableCode || !uid) return;
    const timer = window.setTimeout(() => {
      const current = tableRef.current;
      if (!current || current.hostUid !== hostUid || handoverDelay(current, uid) === null) return;
      claimHost(tableCode, hostUid, uid).catch((error) =>
        console.warn('[netcode] host hand-over failed', error),
      );
    }, delay);
    return () => window.clearTimeout(timer);
  }, [delay, hostUid, tableCode, uid]);

  // A host who left and came back is waited for again on the next drop (slice 5.20).
  const staleHostLeft =
    isHost && !!table?.hostLeft && !!uid && !!table.online[uid] && !leaving && !!tableCode;
  useEffect(() => {
    if (!staleHostLeft || !tableCode) return;
    clearHostLeft(tableCode).catch((error) =>
      console.warn('[netcode] host marker update failed', error),
    );
  }, [staleHostLeft, tableCode]);

  // Tell the player (and, during a game, the game) when the host changes.
  const shownHostRef = useRef<string | null>(null);
  useEffect(() => {
    const current = tableRef.current;
    if (!hostUid || !current) return;
    const previous = shownHostRef.current;
    shownHostRef.current = hostUid;
    if (previous === null || previous === hostUid) return;
    const seat = hostSeat(current);
    const host = current.seats[seat];
    setHostNotice(
      hostUid === uid
        ? { kind: 'you' }
        : { kind: 'other', name: host?.kind === 'player' ? host.name : '' },
    );
  }, [hostUid, uid]);

  // The move channel, once the game is on.
  useEffect(() => {
    if (!playing || !tableCode || !uid) return;
    let cancelled = false;
    openTableChannel({
      code: tableCode,
      uid,
      seat: mySeat,
      onMove(from, json) {
        try {
          deliver({ type: 'GHA_MOVE_IN', data: JSON.parse(json) as unknown, from });
        } catch {
          // Not JSON: ignore.
        }
      },
    })
      .then((channel) => {
        if (cancelled) channel.close();
        else channelRef.current = channel;
      })
      .catch((error) => console.warn('[netcode] table channel failed', error));
    return () => {
      cancelled = true;
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, [playing, tableCode, uid, mySeat, deliver]);

  // Protocol 2.10: the referee's view and this seat's rack go to the game while it runs.
  useEffect(() => {
    if (!playing || !referee || !tableCode || mySeat < 0) return;
    let cancelled = false;
    let stop: (() => void) | null = null;
    watchReferee(tableCode, mySeat, ({ view, rack }) => {
      if (cancelled) return;
      const message = refereeStateMessage(view, rack, mySeat);
      refereeStateRef.current = message;
      setRefereeView(view);
      deliver(message);
    })
      .then((unsubscribe) => (cancelled ? unsubscribe() : (stop = unsubscribe)))
      .catch((error) => console.warn('[netcode] referee watch failed', error));
    return () => {
      cancelled = true;
      stop?.();
      refereeStateRef.current = null;
    };
  }, [playing, referee, tableCode, mySeat, deliver]);

  // ADR 0033 §4: a turn past its clock and the grace is claimed by the pages at the table (the
  // seat after the one on turn first, the others a little later). Any change of the view (a
  // move, another page's claim) cancels the pending claim; a late duplicate is only refused.
  useEffect(() => {
    if (!playing || !referee || !tableCode) return;
    const delay = timeoutClaimDelay(refereeView?.value ?? null, mySeat, serverNow(), size);
    if (delay === null) return;
    let cancelled = false;
    let tries = 0;
    let timer = 0;
    const claim = () => {
      tries += 1;
      const at = claimedTurnStart(refereeView?.value ?? null);
      void callTableAct({
        code: tableCode,
        act: 'timeout',
        ...(at === undefined ? {} : { at }),
      }).then((answer) => {
        if (cancelled || answer.ok || answer.reason !== 'too-early' || tries >= TIMEOUT_TRIES) {
          return;
        }
        timer = window.setTimeout(claim, TIMEOUT_RETRY_MS);
      });
    };
    timer = window.setTimeout(claim, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [playing, referee, tableCode, refereeView, mySeat, size]);

  // Tell the game when another player leaves (after a grace period) or comes back. A new page
  // session means a reload: their game restarted, so it counts as leaving and joining again.
  const sessionsRef = useRef<Record<number, string | null>>({});
  const awayRef = useRef<Set<number>>(new Set());
  const timersRef = useRef<Record<number, number>>({});
  useEffect(() => {
    if (!playing || !table) return;
    table.seats.forEach((seat, index) => {
      if (index === mySeat || seat?.kind !== 'player') return;
      const session = table.online[seat.uid] ?? null;
      const previous = sessionsRef.current[index] ?? null;
      sessionsRef.current[index] = session;
      if (session) {
        window.clearTimeout(timersRef.current[index]);
        if (awayRef.current.has(index)) {
          awayRef.current.delete(index);
          deliver({ type: 'GHA_PEER_JOIN', name: seat.name, seat: index });
        } else if (previous && previous !== session) {
          deliver({ type: 'GHA_PEER_LEAVE', seat: index });
          deliver({ type: 'GHA_PEER_JOIN', name: seat.name, seat: index });
        }
      } else if (previous !== null || !(index in timersRef.current)) {
        window.clearTimeout(timersRef.current[index]);
        // A host who pressed "Leave table" is gone for sure, and a new host follows at once:
        // the game hears about the leave first (slice 5.20).
        const onPurpose = seat.uid === table.hostUid && table.hostLeft;
        timersRef.current[index] = window.setTimeout(
          () => {
            awayRef.current.add(index);
            deliver({ type: 'GHA_PEER_LEAVE', seat: index });
            setAway([...awayRef.current]);
          },
          onPurpose ? 0 : LEAVE_GRACE_MS,
        );
      }
    });
    setAway([...awayRef.current]);
  }, [playing, table, mySeat, deliver]);
  useEffect(() => {
    const timers = timersRef.current;
    return () => Object.values(timers).forEach((timer) => window.clearTimeout(timer));
  }, []);

  // The seats as they were when the game started go into GHA_START (protocol 2.3), with the
  // settings and the host's seat (protocol 2.7). A later hand-over goes to the game as
  // GHA_HOST_CHANGE, so the binding (and the running game) stays the same.
  const seatsKey = playing && table ? JSON.stringify(table.seats) : '';
  const startHostRef = useRef(-1);
  const match = useMemo<MatchBinding | null>(() => {
    const current = tableRef.current;
    if (!seatsKey || !current) return null;
    const seats = current.seats.map((seat) =>
      seat?.kind === 'player'
        ? { name: seat.name, character: seat.character, bot: false }
        : { name: seat?.name ?? '', bot: true },
    );
    const me = current.seats[mySeat];
    const host = Math.max(0, hostSeat(current));
    startHostRef.current = host;
    return {
      seat: {
        isHost: host === mySeat,
        peerName: '',
        table: {
          index: mySeat,
          seats,
          settings: current.settings,
          hostSeat: host,
          ...(referee ? { referee } : {}),
        },
      },
      character: me?.kind === 'player' ? me.character : null,
      send: (json) => channelRef.current?.send(json),
      attach(post) {
        posterRef.current = post;
        const queued = queueRef.current.splice(0);
        queued.forEach(post);
        // A reloaded game: the referee's match as it stands now.
        const state = refereeStateRef.current;
        if (state && !queued.includes(state)) post(state);
        return () => {
          if (posterRef.current === post) posterRef.current = null;
        };
      },
      // The code is this page's table and the seat the caller's own (the callable looks it up):
      // nothing in the act comes from the game but the act itself.
      ...(referee
        ? {
            refereeAct: (message) => {
              const view = refereeViewRef.current;
              // a claim for a turn the page sees still running: the referee's answer, without it
              const early =
                message.act === 'timeout'
                  ? earlyTimeoutAnswer(view?.value ?? null, view?.rev, serverNow())
                  : null;
              if (early) return Promise.resolve(early);
              return callTableAct(tableActInput(current.code, message, view?.value ?? null));
            },
          }
        : {}),
    };
    // The binding changes only when the seats do.
  }, [seatsKey, mySeat, referee]);

  // Protocol 2.7: the game hears about a new host while it runs.
  const hostSeatNow = playing && table ? hostSeat(table) : -1;
  useEffect(() => {
    if (!match || hostSeatNow < 0 || hostSeatNow === startHostRef.current) return;
    startHostRef.current = hostSeatNow;
    deliver({ type: 'GHA_HOST_CHANGE', hostSeat: hostSeatNow });
  }, [match, hostSeatNow, deliver]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copyInvite(what: 'link' | 'code') {
    try {
      await navigator.clipboard.writeText(what === 'link' ? inviteUrl : (tableCode ?? ''));
      setCopied(what);
    } catch {
      // Clipboard access refused; the link is still selectable in the field.
    }
  }

  async function shareInvite() {
    try {
      await navigator.share({ title, text: tOnline('shareText', { title }), url: inviteUrl });
    } catch {
      // The share sheet was cancelled.
    }
  }

  // ---- Leave table (slice 5.20) --------------------------------------------------------------
  function closeLeaveDialog() {
    setConfirmLeave(false);
    setLeaveFailed(false);
    leaveButtonRef.current?.focus();
  }

  async function leave() {
    if (!table || !uid || leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    setLeaveFailed(false);
    // No presence write may follow the leave (a reconnect would bring it back). The leave
    // removes the entry itself, in the same write as the seat or the host marker, so the others
    // see both at once.
    presenceStopRef.current?.(false);
    try {
      const kind = await leaveTable(table.code, uid);
      if (kind !== 'away') {
        // The seat is free or the table closed: invites to it are taken back, and the lobby no
        // longer points here. During a game the seat stays theirs, and so does the way back.
        withdrawInvites(uid, table.code);
        rememberTable(gameId, null);
      }
      router.replace(`${gamePath}/lobby`);
    } catch (error) {
      console.warn('[netcode] leaving the table failed', error);
      leavingRef.current = false;
      setLeaving(false);
      setLeaveFailed(true);
    }
  }

  async function hostAction(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.warn('[netcode] table update failed', error);
    } finally {
      setBusy(false);
    }
  }

  const hostIndex = table ? hostSeat(table) : -1;
  const hostName = (hostIndex >= 0 ? table?.seats[hostIndex]?.name : null) ?? '';
  const autoStart = table?.status === 'open' && table.startAt !== null;
  const left = autoStart && table?.startAt != null ? secondsLeft(table.startAt, serverNow()) : null;
  const ready = table ? tableReady(table) : false;
  const seatedHere = view.kind === 'table' && !!table && mySeat >= 0;
  const leaveMode: LeaveMode = playing
    ? duel
      ? 'gameDuel'
      : 'game'
    : isHost
      ? table && seatedUids(table).length > 1
        ? 'host'
        : 'close'
      : 'seat';
  // Between the leave write and the lobby: the seat is gone, so nothing of the table is shown.
  const departed = leaving && (mySeat < 0 || table?.status === 'closed');

  return (
    <TableScreen
      view={view}
      table={table}
      title={title}
      gamePath={gamePath}
      thumb={thumb}
      size={size}
      tableCode={tableCode}
      uid={uid}
      myAvatar={account.status === 'signedIn' ? (account.profile?.avatarId ?? null) : null}
      myLevel={account.status === 'signedIn' ? (account.profile?.level ?? null) : null}
      isHost={isHost}
      mySeat={mySeat}
      playing={playing}
      duel={duel}
      busy={busy}
      hostNotice={hostNotice}
      hostIndex={hostIndex}
      hostName={hostName}
      autoStart={autoStart}
      left={left}
      ready={ready}
      away={away}
      seatedHere={seatedHere}
      waitingHere={waitingHere}
      leaving={leaving}
      departed={departed}
      leaveMode={leaveMode}
      confirmLeave={confirmLeave}
      leaveFailed={leaveFailed}
      leaveButtonRef={leaveButtonRef}
      inviteUrl={inviteUrl}
      copied={copied}
      canShare={canShare}
      draft={draft}
      draftVisibility={draftVisibility}
      creating={creating}
      canCreate={!!uid && !!name}
      canInvite={!!name}
      lobbyPlayers={lobbyPlayers(lobby, uid)}
      outgoing={outgoing}
      inviting={inviting}
      inviteNotice={inviteNotice}
      player={
        playing && match ? (
          <GamePlayer
            {...playerProps}
            slug={slug}
            gameId={gameId}
            title={title}
            comingSoon={false}
            match={match}
          />
        ) : null
      }
      onCopyLink={() => copyInvite('link')}
      onCopyCode={() => copyInvite('code')}
      onShare={shareInvite}
      onOpenLeave={() => setConfirmLeave(true)}
      onLeave={leave}
      onStay={closeLeaveDialog}
      onDraft={setDraft}
      onDraftVisibility={setDraftVisibility}
      onCreate={openNewTable}
      onAddBot={(index) =>
        table &&
        hostAction(() => addBot(table.code, index, t('botName', { n: nextBotNumber(table) })))
      }
      onClearSeat={(index) => table && hostAction(() => clearSeat(table.code, index))}
      onStart={() =>
        table &&
        hostAction(async () => {
          await startTable(table.code, (n) => t('botName', { n }));
        })
      }
      onVisibility={(isPublic) =>
        table && hostAction(() => setTableVisibility(table.code, isPublic ? 'public' : 'private'))
      }
      onAutoStart={(on) => table && hostAction(() => setAutoStart(table.code, on))}
      onSettings={(next) => table && hostAction(() => setTableSettings(table, next))}
      onInvite={invite}
    />
  );
}
