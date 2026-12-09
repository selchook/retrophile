import { Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import type { CallableRequest } from 'firebase-functions/v2/https';
import {
  CONSENT_AD_CHOICES,
  CONSENT_RATE_LIMIT,
  consentExpiry,
  parseConsentRecordInput,
} from '../../../packages/shared/src/consent';
import { db } from './admin';
import { appCheckMode } from './appcheck';
import { fail } from './errors';
import { requireAdmin } from './roles';

// Consent records (Phase 3, slice 3.6, docs/adr/0035-consent-banner-and-records.md). Each time a
// visitor saves a cookie choice (the banner, its settings or the privacy page), the browser sends
// one record here:
//
//   recordConsent({ consentId, choices, noticeVersion, textVersion, locale, source, tcf })
//     → { recorded: true }
//
// It is the proof of consent KVKK art. 5/1 and GDPR art. 7(1) ask for. Records are append-only and
// pseudonymous: the random consent id the browser keeps, never the account, the IP address or the
// user agent. Collections, both closed to clients (firestore.rules):
//   consentRecords/{id}        one record per saved choice; `expireAt` drives a TTL policy (3 years)
//   consentRate/{consentId}    the per-id rate window; `expireAt` drives a TTL policy (1 day)
//
// Visitors need not be signed in. App Check follows the admin switch like the player callables:
// calls without a verified token are refused only in enforce mode.

const DAY_MS = 24 * 60 * 60 * 1000;

export type RecordConsentResult = { recorded: true };

export async function recordConsent(
  request: CallableRequest<unknown>,
): Promise<RecordConsentResult> {
  if (!request.app && (await appCheckMode()) === 'enforce') {
    throw fail('failed-precondition', 'app-check');
  }
  const parsed = parseConsentRecordInput(request.data);
  if (!parsed.ok) throw fail('invalid-argument', parsed.reason);
  const input = parsed.value;

  const now = Date.now();
  const rateRef = db().doc(`consentRate/${input.consentId}`);
  const recordRef = db().collection('consentRecords').doc();
  await db().runTransaction(async (tx) => {
    const rate = await tx.get(rateRef);
    const windowStart = (rate.get('windowStart') as Timestamp | undefined)?.toMillis() ?? 0;
    const fresh = now - windowStart >= CONSENT_RATE_LIMIT.windowMs;
    const count = fresh ? 0 : ((rate.get('count') as number | undefined) ?? 0);
    if (count >= CONSENT_RATE_LIMIT.records) throw fail('resource-exhausted', 'rate-limited');
    const start = fresh ? now : windowStart;
    tx.set(rateRef, {
      windowStart: Timestamp.fromMillis(start),
      count: count + 1,
      expireAt: Timestamp.fromMillis(start + DAY_MS),
    });
    tx.create(recordRef, {
      consentId: input.consentId,
      choices: input.choices,
      noticeVersion: input.noticeVersion,
      textVersion: input.textVersion,
      locale: input.locale,
      source: input.source,
      tcf: input.tcf,
      at: Timestamp.fromMillis(now),
      expireAt: Timestamp.fromMillis(consentExpiry(now)),
    });
  });
  // No consent id in the logs: the record itself is the only place that links it to a choice.
  logger.info('Consent recorded', {
    ads: input.choices.ads,
    source: input.source,
    notice: input.noticeVersion,
  });
  return { recorded: true };
}

/** The admin panel's consent summary covers this many days. */
export const CONSENT_STATS_DAYS = 30;

export type ConsentStats = {
  days: number;
  since: number;
  granted: number;
  denied: number;
  cmp: number;
};

/**
 * getConsentStats() → ConsentStats, admins only: how many consent records each ad choice got in
 * the last 30 days, from count aggregations (no record is read or returned).
 */
export async function getConsentStats(request: CallableRequest<unknown>): Promise<ConsentStats> {
  requireAdmin(request);
  const since = Date.now() - CONSENT_STATS_DAYS * DAY_MS;
  const recent = db().collection('consentRecords').where('at', '>=', Timestamp.fromMillis(since));
  const counts = await Promise.all(
    CONSENT_AD_CHOICES.map(async (ads) => {
      const snapshot = await recent.where('choices.ads', '==', ads).count().get();
      return [ads, snapshot.data().count] as const;
    }),
  );
  const by = Object.fromEntries(counts) as Record<(typeof CONSENT_AD_CHOICES)[number], number>;
  return { days: CONSENT_STATS_DAYS, since, ...by };
}
