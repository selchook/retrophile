import { SUPPORTED_LOCALES, type Locale } from './locales';

// Cookie and KVKK notice with consent records (Phase 3, slice 3.6,
// docs/adr/0035-consent-banner-and-records.md). The web app's banner, the privacy page and the
// `recordConsent` callable share this contract: the notice versions, the categories and the shape
// of one consent record.

/**
 * The version of the notice the banner shows (the date it took effect). Bump it on every material
 * change of the notice or of what consent covers, together with `CONSENT_MIN_NOTICE_VERSION`, and
 * every visitor sees the banner again.
 */
export const CONSENT_NOTICE_VERSION = '2026-12-09';

/**
 * Choices made under a notice older than this are asked again. Equal to the current version after
 * a material change; older while the change was only in wording (which bumps
 * `CONSENT_TEXT_VERSION` alone).
 */
export const CONSENT_MIN_NOTICE_VERSION = '2026-11-11';

/**
 * The version a choice made before slice 3.6 carries: the ad notice of slice 3.1 (ADR 0023) or the
 * privacy page's ad choice, both stored as a bare `granted` / `denied` in `ayvago:ad-consent`.
 * They asked the same question about personalised ads, so such a choice stays valid.
 */
export const CONSENT_LEGACY_NOTICE_VERSION = '2026-11-11';

/**
 * The wording of the banner in each language (`consent.*` in the message catalogs). Bump a
 * locale's version whenever its text changes, so every record names the exact text it was given.
 */
export const CONSENT_TEXT_VERSION: Record<Locale, string> = {
  en: '2026-12-09',
  tr: '2026-12-09',
};

/** Where the choice was saved. */
export const CONSENT_SOURCES = ['banner', 'settings', 'privacy-page'] as const;
export type ConsentSource = (typeof CONSENT_SOURCES)[number];

/**
 * The personalised-advertising choice in a record. `cmp`: Google's TCF message covers the visitor
 * (EEA, UK, Switzerland) and owns ad consent; the banner only gave the information notice.
 */
export const CONSENT_AD_CHOICES = ['granted', 'denied', 'cmp'] as const;
export type ConsentAdChoice = (typeof CONSENT_AD_CHOICES)[number];

/** Consent records are kept this long after they were written, then a Firestore TTL deletes them. */
export const CONSENT_RETENTION_YEARS = 3;

/** One record per saved choice and consent id in this window at most (`recordConsent`). */
export const CONSENT_RATE_LIMIT = { records: 10, windowMs: 60 * 60 * 1000 } as const;

/** A random version-4 UUID (crypto.randomUUID), lower case. */
export const CONSENT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Notice and text versions are dates, with an optional `.n` for a second change the same day. */
export const CONSENT_VERSION_PATTERN = /^20[0-9]{2}-[01][0-9]-[0-3][0-9](\.[0-9]{1,2})?$/;

/** What the browser sends to `recordConsent`; the server adds the time and the expiry. */
export type ConsentRecordInput = {
  consentId: string;
  choices: { necessary: true; ads: ConsentAdChoice };
  noticeVersion: string;
  textVersion: string;
  locale: Locale;
  source: ConsentSource;
  /** Whether Google's TCF message covered the visitor; null when unknown (ads off). */
  tcf: boolean | null;
};

export type ConsentParse =
  { ok: true; value: ConsentRecordInput } | { ok: false; reason: ConsentInvalidReason };

export type ConsentInvalidReason =
  | 'shape'
  | 'consent-id'
  | 'choices'
  | 'notice-version'
  | 'text-version'
  | 'locale'
  | 'source'
  | 'tcf';

const RECORD_KEYS = [
  'consentId',
  'choices',
  'noticeVersion',
  'textVersion',
  'locale',
  'source',
  'tcf',
] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, keys: readonly string[]) {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((key) => own.includes(key));
}

const isVersion = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 16 && CONSENT_VERSION_PATTERN.test(value);

/**
 * Checks a consent record from the browser: exactly these keys, nothing else, every value from its
 * list. Nothing free-form is accepted, so a record can never carry other data.
 */
export function parseConsentRecordInput(data: unknown): ConsentParse {
  if (!isPlainObject(data) || !exactKeys(data, RECORD_KEYS)) return { ok: false, reason: 'shape' };
  const { consentId, choices, noticeVersion, textVersion, locale, source, tcf } = data;
  if (typeof consentId !== 'string' || !CONSENT_ID_PATTERN.test(consentId)) {
    return { ok: false, reason: 'consent-id' };
  }
  if (
    !isPlainObject(choices) ||
    !exactKeys(choices, ['necessary', 'ads']) ||
    choices.necessary !== true ||
    !(CONSENT_AD_CHOICES as readonly unknown[]).includes(choices.ads)
  ) {
    return { ok: false, reason: 'choices' };
  }
  if (!isVersion(noticeVersion)) return { ok: false, reason: 'notice-version' };
  if (!isVersion(textVersion)) return { ok: false, reason: 'text-version' };
  if (!(SUPPORTED_LOCALES as readonly unknown[]).includes(locale)) {
    return { ok: false, reason: 'locale' };
  }
  if (!(CONSENT_SOURCES as readonly unknown[]).includes(source)) {
    return { ok: false, reason: 'source' };
  }
  if (tcf !== true && tcf !== false && tcf !== null) return { ok: false, reason: 'tcf' };
  return {
    ok: true,
    value: {
      consentId,
      choices: { necessary: true, ads: choices.ads as ConsentAdChoice },
      noticeVersion,
      textVersion,
      locale: locale as Locale,
      source: source as ConsentSource,
      tcf,
    },
  };
}

/** When a record written at `atMs` is deleted: the same moment `CONSENT_RETENTION_YEARS` later (UTC). */
export function consentExpiry(atMs: number): number {
  const date = new Date(atMs);
  date.setUTCFullYear(date.getUTCFullYear() + CONSENT_RETENTION_YEARS);
  return date.getTime();
}

/** Whether a choice made under `version` still holds, or the banner must ask again. */
export function consentStillValid(version: string): boolean {
  return CONSENT_VERSION_PATTERN.test(version) && version >= CONSENT_MIN_NOTICE_VERSION;
}
