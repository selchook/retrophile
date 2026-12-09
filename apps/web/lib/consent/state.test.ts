import {
  CONSENT_LEGACY_NOTICE_VERSION,
  CONSENT_NOTICE_VERSION,
  CONSENT_TEXT_VERSION,
  parseConsentRecordInput,
  type ConsentRecordInput,
} from '@ayvago/shared';
import { describe, expect, it, vi } from 'vitest';
import {
  buildConsentRecord,
  CONSENT_ID_KEY,
  CONSENT_PENDING_KEY,
  CONSENT_STATE_KEY,
  ensureConsentId,
  flushPending,
  LEGACY_CONSENT_KEY,
  MAX_PENDING,
  nextStoredConsent,
  noticeMode,
  noticeNeeded,
  noticeCompact,
  noticePlacement,
  queueRecord,
  randomConsentId,
  readPending,
  readStoredConsent,
  writeStoredConsent,
  type KeyValueStorage,
} from './state';

// The cookie and KVKK notice's decisions (slice 3.6, docs/adr/0035-consent-banner-and-records.md).

function memory(
  initial: Record<string, string> = {},
): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

const refusing: KeyValueStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  },
};

const ID = '3f2b8c1e-9a4d-4e7f-8b21-5c6d7e8f9a0b';

const record = (ads: 'granted' | 'denied' | 'cmp' = 'denied'): ConsentRecordInput =>
  buildConsentRecord({ consentId: ID, ads, locale: 'en', source: 'banner', tcf: null });

describe('stored choice and notice versions', () => {
  it('shows the banner to a visitor who never chose', () => {
    const storage = memory();
    expect(readStoredConsent(storage)).toBeNull();
    expect(noticeNeeded(readStoredConsent(storage))).toBe(true);
  });

  it('keeps a choice from the legacy key (slice 3.1) without asking again', () => {
    for (const ads of ['granted', 'denied'] as const) {
      const stored = readStoredConsent(memory({ [LEGACY_CONSENT_KEY]: ads }));
      expect(stored).toEqual({ notice: CONSENT_LEGACY_NOTICE_VERSION, ads, tcf: null, at: null });
      expect(noticeNeeded(stored)).toBe(false);
    }
    expect(readStoredConsent(memory({ [LEGACY_CONSENT_KEY]: 'yes' }))).toBeNull();
  });

  it('prefers the new state over the legacy key', () => {
    const storage = memory({ [LEGACY_CONSENT_KEY]: 'granted' });
    writeStoredConsent(storage, nextStoredConsent(null, 'denied', false, 1000));
    expect(readStoredConsent(storage)).toEqual({
      notice: CONSENT_NOTICE_VERSION,
      ads: 'denied',
      tcf: false,
      at: 1000,
    });
  });

  it('asks again after a material change (a version below the minimum)', () => {
    const storage = memory({
      [CONSENT_STATE_KEY]: JSON.stringify({
        notice: '2025-01-01',
        ads: 'granted',
        tcf: null,
        at: 1,
      }),
    });
    expect(noticeNeeded(readStoredConsent(storage))).toBe(true);
  });

  it('falls back to the legacy key when the new state is damaged', () => {
    expect(
      readStoredConsent(memory({ [CONSENT_STATE_KEY]: '{oops', [LEGACY_CONSENT_KEY]: 'denied' }))
        ?.ads,
    ).toBe('denied');
    expect(
      readStoredConsent(memory({ [CONSENT_STATE_KEY]: JSON.stringify({ notice: 1, ads: 'x' }) })),
    ).toBeNull();
  });

  it('survives storage that refuses access (private mode)', () => {
    expect(readStoredConsent(refusing)).toBeNull();
    expect(() =>
      writeStoredConsent(refusing, nextStoredConsent(null, 'denied', null, 1)),
    ).not.toThrow();
  });

  it('keeps an earlier ad choice when Google’s message owns ad consent', () => {
    const earlier = nextStoredConsent(null, 'granted', null, 1);
    expect(nextStoredConsent(earlier, 'cmp', true, 2)).toEqual({
      notice: CONSENT_NOTICE_VERSION,
      ads: 'granted',
      tcf: true,
      at: 2,
    });
    expect(nextStoredConsent(null, 'cmp', true, 2).ads).toBeNull();
  });
});

describe('where and how the banner shows', () => {
  it('shows only the information notice under Google’s TCF message', () => {
    expect(noticeMode(true)).toBe('cmp');
    expect(noticeMode(false)).toBe('full');
    expect(noticeMode(null)).toBe('full');
  });

  it('is compact on game pages and waits on rooms and tables', () => {
    expect(noticePlacement('/')).toBe('page');
    expect(noticePlacement('/privacy')).toBe('page');
    expect(noticePlacement('/games/snake')).toBe('game');
    expect(noticePlacement('/games/snake/leaderboard')).toBe('page');
    expect(noticePlacement('/games/snake/lobby')).toBe('page');
    expect(noticePlacement('/games/okey/table/ABCD')).toBe('defer');
    expect(noticePlacement('/games/pong/room/XYZ')).toBe('defer');
  });

  it('shows the compact form on game pages and on phones, never once opened', () => {
    const base = { reopened: false, expanded: false };
    expect(noticeCompact({ ...base, placement: 'page', phone: false })).toBe(false);
    expect(noticeCompact({ ...base, placement: 'page', phone: true })).toBe(true);
    expect(noticeCompact({ ...base, placement: 'game', phone: false })).toBe(true);
    expect(noticeCompact({ ...base, placement: 'game', phone: true })).toBe(true);
    expect(noticeCompact({ placement: 'page', phone: true, reopened: false, expanded: true })).toBe(
      false,
    );
    expect(noticeCompact({ placement: 'game', phone: true, reopened: true, expanded: false })).toBe(
      false,
    );
  });
});

describe('consent records', () => {
  it('builds a record the server accepts, with no other data', () => {
    for (const locale of ['en', 'tr'] as const) {
      const built = buildConsentRecord({
        consentId: ID,
        ads: 'granted',
        locale,
        source: 'privacy-page',
        tcf: false,
      });
      expect(built).toEqual({
        consentId: ID,
        choices: { necessary: true, ads: 'granted' },
        noticeVersion: CONSENT_NOTICE_VERSION,
        textVersion: CONSENT_TEXT_VERSION[locale],
        locale,
        source: 'privacy-page',
        tcf: false,
      });
      expect(parseConsentRecordInput(built)).toEqual({ ok: true, value: built });
    }
  });

  it('creates one random v4 id per browser and keeps it', () => {
    const storage = memory();
    const random = {
      randomUUID: vi.fn(
        () => ID.toUpperCase() as `${string}-${string}-${string}-${string}-${string}`,
      ),
      getRandomValues: <T extends ArrayBufferView | null>(array: T) => array,
    };
    expect(ensureConsentId(storage, random)).toBe(ID);
    expect(ensureConsentId(storage, random)).toBe(ID);
    expect(random.randomUUID).toHaveBeenCalledOnce();
    expect(storage.map.get(CONSENT_ID_KEY)).toBe(ID);
  });

  it('makes a valid v4 id without randomUUID', () => {
    const id = randomConsentId({
      getRandomValues: <T extends ArrayBufferView | null>(array: T) => {
        (array as unknown as Uint8Array).fill(0xff);
        return array;
      },
    });
    expect(parseConsentRecordInput({ ...record(), consentId: id }).ok).toBe(true);
  });

  it('queues at most a few records, dropping the oldest', () => {
    const storage = memory();
    for (let i = 0; i < MAX_PENDING + 2; i += 1) {
      queueRecord(storage, record(i % 2 ? 'granted' : 'denied'));
    }
    expect(readPending(storage)).toHaveLength(MAX_PENDING);
    storage.setItem(CONSENT_PENDING_KEY, JSON.stringify([{ bad: true }, record()]));
    expect(readPending(storage)).toEqual([record()]);
  });

  it('sends queued records in order and empties the queue', async () => {
    const storage = memory();
    queueRecord(storage, record('granted'));
    queueRecord(storage, record('denied'));
    const sent: string[] = [];
    const count = await flushPending(
      storage,
      async (r) => void sent.push(r.choices.ads),
      () => 'retry',
    );
    expect(count).toBe(2);
    expect(sent).toEqual(['granted', 'denied']);
    expect(storage.map.has(CONSENT_PENDING_KEY)).toBe(false);
  });

  it('keeps records for the next visit when Firebase is unavailable', async () => {
    const storage = memory();
    queueRecord(storage, record());
    const count = await flushPending(
      storage,
      () => Promise.reject(new Error('offline')),
      () => 'retry',
    );
    expect(count).toBe(0);
    expect(readPending(storage)).toEqual([record()]);
  });

  it('drops a record the server refused and goes on with the rest', async () => {
    const storage = memory();
    queueRecord(storage, record('granted'));
    queueRecord(storage, record('denied'));
    const send = vi
      .fn<(r: ConsentRecordInput) => Promise<void>>()
      .mockRejectedValueOnce(new Error('invalid'))
      .mockResolvedValueOnce(undefined);
    expect(await flushPending(storage, send, () => 'drop')).toBe(1);
    expect(readPending(storage)).toEqual([]);
  });
});
