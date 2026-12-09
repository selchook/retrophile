import { readFileSync } from 'node:fs';
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { signInAnonymously } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CONSENT_NOTICE_VERSION, CONSENT_RATE_LIMIT, CONSENT_TEXT_VERSION } from '@ayvago/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { admin, client, guest, outcome, registered, useEmulators, write } from './helpers';

useEmulators();

// Consent records (slice 3.6, docs/adr/0035-consent-banner-and-records.md): the recordConsent
// callable writes them; clients can neither read nor write consentRecords/ or consentRate/.
// Emulator calls carry no App Check token, so they behave like an unverified browser.

const ID = '3f2b8c1e-9a4d-4e7f-8b21-5c6d7e8f9a0b';
const OTHER = 'a1b2c3d4-e5f6-4a7b-9c8d-0e1f2a3b4c5d';

const record = (changes: Record<string, unknown> = {}) => ({
  consentId: ID,
  choices: { necessary: true, ads: 'granted' },
  noticeVersion: CONSENT_NOTICE_VERSION,
  textVersion: CONSENT_TEXT_VERSION.tr,
  locale: 'tr',
  source: 'banner',
  tcf: false,
  ...changes,
});

let rules: RulesTestEnvironment;

beforeAll(async () => {
  rules = await initializeTestEnvironment({
    projectId: 'demo-ayvago',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
});

afterAll(async () => {
  await rules.cleanup();
});

/** Every record of a consent id, read with the Admin SDK as the owner would in the console. */
async function recordsOf(consentId: string) {
  const { db } = await import('../functions/src/admin');
  const snapshot = await db()
    .collection('consentRecords')
    .where('consentId', '==', consentId)
    .get();
  return snapshot.docs.map((d) => d.data());
}

describe('recordConsent', () => {
  it('records a signed-out visitor: the choice, versions, server time and a 3-year expiry', async () => {
    const visitor = client();
    const before = Date.now();
    expect(await visitor.call('recordConsent', record())).toEqual({ recorded: true });
    const [saved, ...rest] = await recordsOf(ID);
    expect(rest).toHaveLength(0);
    expect(Object.keys(saved!).sort()).toEqual(
      [
        'at',
        'choices',
        'consentId',
        'expireAt',
        'locale',
        'noticeVersion',
        'source',
        'tcf',
        'textVersion',
      ].sort(),
    );
    expect(saved).toMatchObject({
      consentId: ID,
      choices: { necessary: true, ads: 'granted' },
      noticeVersion: CONSENT_NOTICE_VERSION,
      locale: 'tr',
      source: 'banner',
      tcf: false,
    });
    const at = (saved!.at as { toMillis(): number }).toMillis();
    expect(at).toBeGreaterThanOrEqual(before - 5_000);
    expect(at).toBeLessThanOrEqual(Date.now() + 5_000);
    const expiry = new Date(at);
    expiry.setUTCFullYear(expiry.getUTCFullYear() + 3);
    expect((saved!.expireAt as { toMillis(): number }).toMillis()).toBe(expiry.getTime());
  });

  it('never stores the account of a signed-in visitor', async () => {
    const player = client();
    const { user } = await signInAnonymously(player.auth);
    await player.call('recordConsent', record({ source: 'privacy-page', tcf: null }));
    const [saved] = await recordsOf(ID);
    expect(JSON.stringify(saved)).not.toContain(user.uid);
    expect(saved).toMatchObject({ source: 'privacy-page', tcf: null });
  });

  it('appends: a later choice adds a record and keeps the earlier one', async () => {
    const visitor = client();
    await visitor.call('recordConsent', record());
    await visitor.call(
      'recordConsent',
      record({ choices: { necessary: true, ads: 'denied' }, source: 'settings' }),
    );
    const ads = (await recordsOf(ID)).map((r) => (r.choices as { ads: string }).ads).sort();
    expect(ads).toEqual(['denied', 'granted']);
  });

  it('records the Google CMP branch as an information notice without an ad choice', async () => {
    const visitor = client();
    await visitor.call(
      'recordConsent',
      record({ choices: { necessary: true, ads: 'cmp' }, tcf: true, locale: 'en' }),
    );
    expect(await recordsOf(ID)).toMatchObject([{ choices: { ads: 'cmp' }, tcf: true }]);
  });

  it.each([
    ['no data', undefined, 'shape'],
    ['an extra field', record({ userAgent: 'Mozilla/5.0' }), 'shape'],
    ['an IP address', record({ ip: '203.0.113.7' }), 'shape'],
    ['a missing field', (({ source: _, ...rest }) => rest)(record()), 'shape'],
    ['a made-up id', record({ consentId: 'me' }), 'consent-id'],
    ['an oversize id', record({ consentId: ID + 'x'.repeat(5_000) }), 'consent-id'],
    ['necessary off', record({ choices: { necessary: false, ads: 'denied' } }), 'choices'],
    ['a bad ad value', record({ choices: { necessary: true, ads: 'maybe' } }), 'choices'],
    [
      'an extra category',
      record({ choices: { necessary: true, ads: 'denied', analytics: 'granted' } }),
      'choices',
    ],
    ['an oversize version', record({ noticeVersion: '2026-12-09'.repeat(200) }), 'notice-version'],
    ['a free-text version', record({ textVersion: 'v2' }), 'text-version'],
    ['an unknown locale', record({ locale: 'fr' }), 'locale'],
    ['an unknown source', record({ source: 'api' }), 'source'],
    ['a bad tcf value', record({ tcf: 1 }), 'tcf'],
  ])('refuses %s and writes nothing', async (_name, data, reason) => {
    const visitor = client();
    expect(await outcome(visitor.call('recordConsent', data))).toBe(reason);
    expect(await recordsOf(ID)).toHaveLength(0);
  });

  it('rate-limits one consent id, not the others', async () => {
    const visitor = client();
    for (let i = 0; i < CONSENT_RATE_LIMIT.records; i += 1) {
      await visitor.call('recordConsent', record());
    }
    expect(await outcome(visitor.call('recordConsent', record()))).toBe('rate-limited');
    expect(await recordsOf(ID)).toHaveLength(CONSENT_RATE_LIMIT.records);
    expect(await outcome(visitor.call('recordConsent', record({ consentId: OTHER })))).toBe('ok');
  });

  it('opens a new window once the old one is over', async () => {
    await write(`consentRate/${ID}`, {
      windowStart: Timestamp.fromMillis(Date.now() - CONSENT_RATE_LIMIT.windowMs - 1_000),
      count: CONSENT_RATE_LIMIT.records,
      expireAt: Timestamp.now(),
    });
    const visitor = client();
    expect(await outcome(visitor.call('recordConsent', record()))).toBe('ok');
  });

  it('refuses unverified calls once App Check is enforced', async () => {
    await write('config/appCheck', { mode: 'enforce' });
    const visitor = client();
    expect(await outcome(visitor.call('recordConsent', record()))).toBe('app-check');
    expect(await recordsOf(ID)).toHaveLength(0);
  });
});

describe('getConsentStats (admin panel)', () => {
  it('counts the last 30 days per ad choice, for admins only', async () => {
    const visitor = client();
    await visitor.call('recordConsent', record());
    await visitor.call('recordConsent', record({ choices: { necessary: true, ads: 'denied' } }));
    await visitor.call(
      'recordConsent',
      record({ consentId: OTHER, choices: { necessary: true, ads: 'cmp' }, tcf: true }),
    );
    // An old record falls outside the window.
    await write('consentRecords/old', {
      ...record(),
      at: Timestamp.fromMillis(Date.now() - 40 * 24 * 60 * 60 * 1000),
      expireAt: Timestamp.now(),
    });

    const boss = await admin();
    const stats = await boss.call<Record<string, number>>('getConsentStats', {});
    expect(stats).toMatchObject({ days: 30, granted: 1, denied: 1, cmp: 1 });

    expect(await outcome(client().call('getConsentStats', {}))).toBe('signed-out');
    expect(await outcome((await guest()).call('getConsentStats', {}))).toBe('admin-only');
    expect(await outcome((await registered('p@example.com')).call('getConsentStats', {}))).toBe(
      'admin-only',
    );
  });
});

describe('consent records rules', () => {
  const visitor = () => rules.unauthenticatedContext().firestore();
  const player = () =>
    rules.authenticatedContext('p1', { firebase: { sign_in_provider: 'anonymous' } }).firestore();
  const adminDb = () =>
    rules
      .authenticatedContext('boss', { firebase: { sign_in_provider: 'google.com' }, admin: true })
      .firestore();

  const valid = () => ({
    ...record(),
    at: serverTimestamp(),
    expireAt: Timestamp.fromMillis(Date.now() + 1_000_000),
  });

  it('refuses client creates, even a well-formed record, from anyone', async () => {
    await rules.clearFirestore();
    for (const db of [visitor(), player(), adminDb()]) {
      await assertFails(addDoc(collection(db, 'consentRecords'), valid()));
      await assertFails(setDoc(doc(db, 'consentRecords/mine'), valid()));
      await assertFails(setDoc(doc(db, `consentRate/${ID}`), { count: 0 }));
    }
  });

  it('refuses reads, queries, updates and deletes of existing records', async () => {
    await rules.clearFirestore();
    await rules.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'consentRecords/r1'), { ...record(), at: Timestamp.now() });
      await setDoc(doc(ctx.firestore(), `consentRate/${ID}`), { count: 1 });
    });
    for (const db of [visitor(), player(), adminDb()]) {
      await assertFails(getDoc(doc(db, 'consentRecords/r1')));
      await assertFails(
        getDocs(query(collection(db, 'consentRecords'), where('consentId', '==', ID))),
      );
      await assertFails(updateDoc(doc(db, 'consentRecords/r1'), { source: 'settings' }));
      await assertFails(deleteDoc(doc(db, 'consentRecords/r1')));
      await assertFails(getDoc(doc(db, `consentRate/${ID}`)));
    }
  });
});
