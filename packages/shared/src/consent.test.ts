import { describe, expect, it } from 'vitest';
import {
  CONSENT_LEGACY_NOTICE_VERSION,
  CONSENT_MIN_NOTICE_VERSION,
  CONSENT_NOTICE_VERSION,
  CONSENT_TEXT_VERSION,
  consentExpiry,
  consentStillValid,
  parseConsentRecordInput,
  type ConsentRecordInput,
} from './consent';

const ID = '3f2b8c1e-9a4d-4e7f-8b21-5c6d7e8f9a0b';

const record = (changes: Record<string, unknown> = {}): Record<string, unknown> => ({
  consentId: ID,
  choices: { necessary: true, ads: 'denied' },
  noticeVersion: CONSENT_NOTICE_VERSION,
  textVersion: CONSENT_TEXT_VERSION.en,
  locale: 'en',
  source: 'banner',
  tcf: null,
  ...changes,
});

describe('consent record contract', () => {
  it('accepts a well-formed record and returns exactly its fields', () => {
    const parsed = parseConsentRecordInput(record({ tcf: false, source: 'privacy-page' }));
    expect(parsed.ok).toBe(true);
    const value = (parsed as { value: ConsentRecordInput }).value;
    expect(Object.keys(value).sort()).toEqual(
      ['choices', 'consentId', 'locale', 'noticeVersion', 'source', 'tcf', 'textVersion'].sort(),
    );
    for (const ads of ['granted', 'denied', 'cmp']) {
      expect(parseConsentRecordInput(record({ choices: { necessary: true, ads } })).ok).toBe(true);
    }
  });

  it.each([
    ['not an object', null, 'shape'],
    ['an array', [], 'shape'],
    ['an extra field', record({ ip: '1.2.3.4' }), 'shape'],
    ['a missing field', (({ tcf: _, ...rest }) => rest)(record()), 'shape'],
    ['a non-UUID id', record({ consentId: 'visitor-1' }), 'consent-id'],
    ['an upper-case id', record({ consentId: ID.toUpperCase() }), 'consent-id'],
    ['an oversize id', record({ consentId: `${ID}${'a'.repeat(2000)}` }), 'consent-id'],
    ['necessary off', record({ choices: { necessary: false, ads: 'denied' } }), 'choices'],
    ['an unknown ad choice', record({ choices: { necessary: true, ads: 'yes' } }), 'choices'],
    [
      'an extra category',
      record({ choices: { necessary: true, ads: 'denied', analytics: 'granted' } }),
      'choices',
    ],
    ['a free-text version', record({ noticeVersion: 'latest' }), 'notice-version'],
    [
      'an oversize version',
      record({ noticeVersion: `2026-12-09${'0'.repeat(500)}` }),
      'notice-version',
    ],
    ['a bad text version', record({ textVersion: 12 }), 'text-version'],
    ['an unknown locale', record({ locale: 'de' }), 'locale'],
    ['an unknown source', record({ source: 'popup' }), 'source'],
    ['a string tcf', record({ tcf: 'true' }), 'tcf'],
  ])('refuses %s', (_name, input, reason) => {
    expect(parseConsentRecordInput(input)).toEqual({ ok: false, reason });
  });

  it('keeps records for three years to the day (UTC)', () => {
    const at = Date.UTC(2026, 11, 9, 10, 30);
    expect(new Date(consentExpiry(at)).toISOString()).toBe('2029-12-09T10:30:00.000Z');
  });

  it('keeps choices made under the legacy ad notice and asks again below the minimum', () => {
    expect(CONSENT_MIN_NOTICE_VERSION <= CONSENT_NOTICE_VERSION).toBe(true);
    expect(consentStillValid(CONSENT_NOTICE_VERSION)).toBe(true);
    expect(consentStillValid(CONSENT_LEGACY_NOTICE_VERSION)).toBe(true);
    expect(consentStillValid('2026-01-01')).toBe(false);
    expect(consentStillValid('garbage')).toBe(false);
  });
});
