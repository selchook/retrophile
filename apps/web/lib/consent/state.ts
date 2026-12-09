import {
  CONSENT_LEGACY_NOTICE_VERSION,
  CONSENT_NOTICE_VERSION,
  CONSENT_TEXT_VERSION,
  consentStillValid,
  parseConsentRecordInput,
  type ConsentAdChoice,
  type ConsentRecordInput,
  type ConsentSource,
  type Locale,
} from '@ayvago/shared';

// The cookie and KVKK notice's decisions (slice 3.6, docs/adr/0035-consent-banner-and-records.md),
// as pure functions over an injected storage so they are unit tested: what the browser remembers,
// whether the banner shows and in which form, the record sent to `recordConsent`, and the queue of
// records still to send.

/** The visitor's choice and the notice version it was made under (JSON). */
export const CONSENT_STATE_KEY = 'ayvago:consent';
/** Before slice 3.6: a bare `granted` / `denied` (lib/ads/consent.ts still reads and writes it). */
export const LEGACY_CONSENT_KEY = 'ayvago:ad-consent';
/** The random, pseudonymous id every record of this browser carries. */
export const CONSENT_ID_KEY = 'ayvago:consent-id';
/** Records not yet accepted by the server (offline, Firebase down); sent again on the next visit. */
export const CONSENT_PENDING_KEY = 'ayvago:consent-pending';
export const MAX_PENDING = 5;

export type AdChoice = 'granted' | 'denied';

export type StoredConsent = {
  /** The notice version the choice was made under. */
  notice: string;
  /** Personalised ads; null when Google's TCF message owns ad consent (or none was given). */
  ads: AdChoice | null;
  /** Whether Google's TCF message covered the visitor; null when unknown. */
  tcf: boolean | null;
  /** When it was saved (ms); null for a choice carried over from the legacy key. */
  at: number | null;
};

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const isAdChoice = (value: unknown): value is AdChoice => value === 'granted' || value === 'denied';

function safeGet(storage: KeyValueStorage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * The stored choice: the slice 3.6 state, else a choice from the legacy key (the slice 3.1 ad
 * notice or the privacy page), which counts as made under the legacy notice version. Null when the
 * visitor never chose or the stored value is damaged.
 */
export function readStoredConsent(storage: KeyValueStorage): StoredConsent | null {
  const raw = safeGet(storage, CONSENT_STATE_KEY);
  if (raw) {
    try {
      const value = JSON.parse(raw) as Record<string, unknown>;
      if (
        value &&
        typeof value.notice === 'string' &&
        (value.ads === null || isAdChoice(value.ads)) &&
        (value.tcf === null || typeof value.tcf === 'boolean') &&
        (value.at === null || typeof value.at === 'number')
      ) {
        return {
          notice: value.notice,
          ads: value.ads as AdChoice | null,
          tcf: value.tcf as boolean | null,
          at: value.at as number | null,
        };
      }
    } catch {
      // Damaged: fall through to the legacy key.
    }
  }
  const legacy = safeGet(storage, LEGACY_CONSENT_KEY);
  if (isAdChoice(legacy)) {
    return { notice: CONSENT_LEGACY_NOTICE_VERSION, ads: legacy, tcf: null, at: null };
  }
  return null;
}

/** Whether the banner must ask: never asked, or asked under a notice that changed materially since. */
export function noticeNeeded(stored: StoredConsent | null): boolean {
  return stored === null || !consentStillValid(stored.notice);
}

/**
 * The banner's form: the full notice with the consent question, or, where Google's TCF message
 * owns ad consent, the information notice alone (never two consent prompts).
 */
export function noticeMode(cmp: boolean | null): 'full' | 'cmp' {
  return cmp === true ? 'cmp' : 'full';
}

/**
 * Where the banner may sit on this route. Game pages get the compact form and only while no game
 * runs (it would cover the game's touch controls); online rooms and tables defer it to the next
 * page, because their game starts as soon as the seats are taken.
 */
export function noticePlacement(pathname: string): 'page' | 'game' | 'defer' {
  const match = /^\/games\/[^/]+(\/[^/]+)?/.exec(pathname);
  if (!match) return 'page';
  const sub = match[1];
  if (sub === '/room' || sub === '/table') return 'defer';
  return sub ? 'page' : 'game';
}

/**
 * Whether the banner shows its compact form: two short lines with the same buttons, the full
 * information notice and consent text one tap away under "Settings" (a layered notice). Game pages
 * always get it; phones get it everywhere, because the full text would cover most of a small
 * screen (owner request). A reopened banner or open settings always show everything.
 */
export function noticeCompact(o: {
  placement: 'page' | 'game' | 'defer';
  phone: boolean;
  reopened: boolean;
  expanded: boolean;
}): boolean {
  if (o.reopened || o.expanded) return false;
  return o.placement === 'game' || o.phone;
}

/** The state to store after a choice. `cmp` keeps any earlier ad choice as it was. */
export function nextStoredConsent(
  previous: StoredConsent | null,
  ads: ConsentAdChoice,
  tcf: boolean | null,
  now: number,
): StoredConsent {
  return {
    notice: CONSENT_NOTICE_VERSION,
    ads: ads === 'cmp' ? (previous?.ads ?? null) : ads,
    tcf,
    at: now,
  };
}

export function writeStoredConsent(storage: KeyValueStorage, state: StoredConsent): void {
  try {
    storage.setItem(CONSENT_STATE_KEY, JSON.stringify(state));
  } catch {
    // Private mode: the choice holds for this page only.
  }
}

/** The record for `recordConsent`: no account, no IP, no user agent; only these fields. */
export function buildConsentRecord(input: {
  consentId: string;
  ads: ConsentAdChoice;
  locale: Locale;
  source: ConsentSource;
  tcf: boolean | null;
}): ConsentRecordInput {
  return {
    consentId: input.consentId,
    choices: { necessary: true, ads: input.ads },
    noticeVersion: CONSENT_NOTICE_VERSION,
    textVersion: CONSENT_TEXT_VERSION[input.locale],
    locale: input.locale,
    source: input.source,
    tcf: input.tcf,
  };
}

type RandomSource = Pick<Crypto, 'getRandomValues'> & { randomUUID?: () => string };

/** A random version-4 UUID; `getRandomValues` where `randomUUID` is missing (older browsers). */
export function randomConsentId(random: RandomSource): string {
  if (typeof random.randomUUID === 'function') return random.randomUUID().toLowerCase();
  const bytes = random.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** This browser's consent id, if it has saved a choice before. */
export function readConsentId(storage: KeyValueStorage): string | null {
  const id = safeGet(storage, CONSENT_ID_KEY);
  return id && /^[0-9a-f-]{36}$/.test(id) ? id : null;
}

/** This browser's consent id, created and kept on first use. */
export function ensureConsentId(storage: KeyValueStorage, random: RandomSource): string {
  const existing = readConsentId(storage);
  if (existing) return existing;
  const id = randomConsentId(random);
  try {
    storage.setItem(CONSENT_ID_KEY, id);
  } catch {
    // Not kept: this page's records still share the id.
  }
  return id;
}

export function readPending(storage: KeyValueStorage): ConsentRecordInput[] {
  try {
    const list = JSON.parse(safeGet(storage, CONSENT_PENDING_KEY) ?? '[]') as unknown;
    if (!Array.isArray(list)) return [];
    return list.flatMap((item) => {
      const parsed = parseConsentRecordInput(item);
      return parsed.ok ? [parsed.value] : [];
    });
  } catch {
    return [];
  }
}

function writePending(storage: KeyValueStorage, list: ConsentRecordInput[]) {
  try {
    if (list.length === 0) storage.removeItem(CONSENT_PENDING_KEY);
    else storage.setItem(CONSENT_PENDING_KEY, JSON.stringify(list));
  } catch {
    // Not kept: the record is lost if this send fails, the choice itself still applies.
  }
}

/** Adds a record to the queue; the oldest go first when it is full. */
export function queueRecord(storage: KeyValueStorage, record: ConsentRecordInput): void {
  writePending(storage, [...readPending(storage), record].slice(-MAX_PENDING));
}

/** How a failed send ends: `drop` for a record the server will never accept. */
export type SendFailure = 'retry' | 'drop';

/**
 * Sends the queued records in order. A sent record leaves the queue; a refused one (invalid) is
 * dropped; any other failure (offline, Firebase down, rate limit) stops and keeps the rest for the
 * next visit. Never throws.
 */
export async function flushPending(
  storage: KeyValueStorage,
  send: (record: ConsentRecordInput) => Promise<void>,
  classify: (error: unknown) => SendFailure,
): Promise<number> {
  let sent = 0;
  for (;;) {
    const [next, ...rest] = readPending(storage);
    if (!next) return sent;
    try {
      await send(next);
      sent += 1;
    } catch (error) {
      if (classify(error) === 'retry') return sent;
    }
    // Re-read: a choice saved meanwhile may have queued another record.
    const now = readPending(storage);
    writePending(
      storage,
      now[0] && JSON.stringify(now[0]) === JSON.stringify(next) ? now.slice(1) : rest,
    );
  }
}
