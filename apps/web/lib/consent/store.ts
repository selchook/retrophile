'use client';

import type { ConsentAdChoice, ConsentRecordInput, ConsentSource, Locale } from '@ayvago/shared';
import { useEffect, useSyncExternalStore } from 'react';
import { adManager } from '@/lib/ads/client';
import { ADSENSE_CLIENT } from '@/lib/ads/config';
import { chooseConsent, gdprApplies } from '@/lib/ads/consent';
import { firebaseEnabled, loadFunctions } from '@/lib/firebase/client';
import {
  buildConsentRecord,
  ensureConsentId,
  flushPending,
  nextStoredConsent,
  queueRecord,
  readConsentId,
  readPending,
  readStoredConsent,
  writeStoredConsent,
  type SendFailure,
  type StoredConsent,
} from './state';

// The browser side of the cookie and KVKK notice (slice 3.6, ADR 0035): the banner's shared
// state (open requests from the footer and the privacy page, a running game, whether it is
// showing), saving a choice (local first, then a fire-and-forget record), and the check whether
// Google's TCF message covers the visitor.

type ConsentUi = {
  /** Bumped by "Cookie preferences" and the privacy page's settings button. */
  openRequest: number;
  /** A game runs on this page: the banner keeps out of its way (game pages only). */
  gameRunning: boolean;
  /** The banner is on screen (the install banner waits meanwhile). */
  visible: boolean;
  /** Bumped on every saved choice, so views of the choice re-read it. */
  saved: number;
};

let ui: ConsentUi = { openRequest: 0, gameRunning: false, visible: false, saved: 0 };
const listeners = new Set<() => void>();
const SERVER_UI = ui;

function setUi(patch: Partial<ConsentUi>) {
  ui = { ...ui, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useConsentUi(): ConsentUi {
  return useSyncExternalStore(
    subscribe,
    () => ui,
    () => SERVER_UI,
  );
}

/** Opens the banner with its settings, to change or withdraw a choice. */
export function openConsentSettings(): void {
  setUi({ openRequest: ui.openRequest + 1 });
}

export function setConsentBannerVisible(visible: boolean): void {
  if (ui.visible !== visible) setUi({ visible });
}

/** The game player reports a running game, so the banner stays off its touch controls. */
export function useConsentGameRunning(running: boolean): void {
  useEffect(() => {
    setUi({ gameRunning: running });
    return () => setUi({ gameRunning: false });
  }, [running]);
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Memory stand-in where local storage is refused: the choice then holds for this page only. */
const memory = new Map<string, string>();
const memoryStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
  removeItem: (key: string) => void memory.delete(key),
};
const store = () => storage() ?? memoryStorage;

export function readConsent(): StoredConsent | null {
  return readStoredConsent(store());
}

/** This browser's consent id, or null before its first saved choice. */
export function currentConsentId(): string | null {
  return readConsentId(store());
}

async function sendRecord(record: ConsentRecordInput): Promise<void> {
  const [functions, { httpsCallable }] = await Promise.all([
    loadFunctions(),
    import('firebase/functions'),
  ]);
  await httpsCallable(functions, 'recordConsent')(record);
}

function classify(error: unknown): SendFailure {
  const code = (error as { code?: string } | null)?.code;
  // The server refused the record itself; sending it again cannot help.
  return code === 'functions/invalid-argument' ? 'drop' : 'retry';
}

let flushing: Promise<number> | null = null;

/** Sends the queued records; never blocks and never throws. */
export function flushConsentRecords(): Promise<number> {
  if (!firebaseEnabled() || readPending(store()).length === 0) return Promise.resolve(0);
  flushing ??= flushPending(store(), sendRecord, classify)
    .catch(() => 0)
    .finally(() => {
      flushing = null;
    });
  return flushing;
}

/**
 * Saves a choice: applied at once in this browser (Consent Mode when ads are on, the legacy key
 * the ad code reads), then recorded on the server in the background. `cmp`: Google's message owns
 * ad consent; only the information notice was acknowledged.
 */
export function saveConsent(input: {
  ads: ConsentAdChoice;
  source: ConsentSource;
  tcf: boolean | null;
  locale: Locale;
}): void {
  const s = store();
  writeStoredConsent(s, nextStoredConsent(readStoredConsent(s), input.ads, input.tcf, Date.now()));
  if (input.ads !== 'cmp') chooseConsent(input.ads);
  const consentId = ensureConsentId(s, window.crypto);
  queueRecord(s, buildConsentRecord({ consentId, ...input }));
  setUi({ saved: ui.saved + 1 });
  void flushConsentRecords();
}

const AD_STATE_TIMEOUT_MS = 8000;

/** Resolves true once the ad tag is ready, false when it will not load (ads off, remove_ads). */
function adScriptReady(): Promise<boolean> {
  if (!ADSENSE_CLIENT || !firebaseEnabled()) return Promise.resolve(false);
  return new Promise((resolve) => {
    let stop = () => {};
    const timer = window.setTimeout(() => finish(false), AD_STATE_TIMEOUT_MS);
    function finish(ready: boolean) {
      window.clearTimeout(timer);
      stop();
      resolve(ready);
    }
    function check() {
      const state = adManager.getState();
      if (state.script === 'ready') finish(true);
      else if (state.script === 'failed') finish(false);
      else if (state.script === 'idle' && state.settingsKnown && state.entitlementKnown) {
        finish(false);
      }
    }
    stop = adManager.subscribe(check);
    check();
  });
}

type TcfWindow = Window & {
  __tcfapi?: (
    command: string,
    version: number,
    callback: (data: { eventStatus?: string; listenerId?: number } | null, ok: boolean) => void,
    parameter?: unknown,
  ) => void;
};

/** Resolves once the visitor has answered Google's message (or had answered it before). */
function tcfAnswered(): Promise<void> {
  return new Promise((resolve) => {
    const api = (window as TcfWindow).__tcfapi;
    if (!api) return resolve();
    try {
      api('addEventListener', 2, (data, ok) => {
        if (!ok || !data) return;
        if (data.eventStatus === 'tcloaded' || data.eventStatus === 'useractioncomplete') {
          if (data.listenerId !== undefined) {
            api('removeEventListener', 2, () => {}, data.listenerId);
          }
          resolve();
        }
      });
    } catch {
      resolve();
    }
  });
}

/**
 * Whether Google's TCF message covers the visitor (EEA, UK, Switzerland): true only while the ad
 * tag is live and the CMP says so, and then only after the visitor answered it, so the two never
 * ask at the same time. Null when unknown (ads off): the full notice applies.
 */
export async function detectCmp(): Promise<boolean | null> {
  if (!(await adScriptReady())) return null;
  const applies = await gdprApplies();
  if (applies === true) await tcfAnswered();
  return applies;
}
