'use client';

import type { Locale } from '@ayvago/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import {
  CONSENT_EVENT,
  gdprApplies,
  openGooglePrivacyOptions,
  storedConsent,
  type AdConsentChoice,
} from '@/lib/ads/consent';
import {
  currentConsentId,
  openConsentSettings,
  saveConsent,
  useConsentUi,
} from '@/lib/consent/store';
import styles from './legal.module.css';

/**
 * The visitor's cookie choice on the privacy page: shows the current ad choice and changes it
 * (KVKK: consent can be withdrawn as easily as it was given), reopens the cookie settings, and
 * shows the consent id that the server-side consent records carry (slice 3.6, ADR 0035), so a
 * visitor can quote it in a KVKK or GDPR request. The choice applies to the ads at once when they
 * are on and is simply kept while they are off.
 *
 * Where Google's CMP covers the visitor (EEA, UK, Switzerland), ad consent belongs to Google's
 * message alone: the page then offers Google's own "Privacy and cookie settings" instead of the
 * platform's buttons, so there is one consent and one place to change it.
 */
export function AdChoice() {
  const t = useTranslations('ads.choice');
  const locale = useLocale() as Locale;
  const { saved: savedCount } = useConsentUi();
  const [choice, setChoice] = useState<AdConsentChoice | null>(null);
  const [saved, setSaved] = useState(false);
  const [cmp, setCmp] = useState<boolean | null>(null);
  const [consentId, setConsentId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setChoice(storedConsent());
    setConsentId(currentConsentId());
  }, [savedCount]);

  useEffect(() => {
    const onChange = () => setChoice(storedConsent());
    window.addEventListener(CONSENT_EVENT, onChange);
    let live = true;
    // Google's CMP answers only while ads are on; otherwise this resolves null and nothing changes.
    void gdprApplies(2500).then((applies) => {
      if (live) setCmp(applies);
    });
    return () => {
      live = false;
      window.removeEventListener(CONSENT_EVENT, onChange);
    };
  }, []);

  function pick(next: AdConsentChoice) {
    saveConsent({ ads: next, source: 'privacy-page', tcf: cmp, locale });
    setChoice(next);
    setSaved(true);
  }

  async function copyId() {
    if (!consentId) return;
    try {
      await navigator.clipboard.writeText(consentId);
      setCopied(true);
    } catch {
      // Clipboard refused: the id stays selectable on the page.
    }
  }

  const idBlock = (
    <div className={styles.consentId} data-testid="consent-id">
      <p className={styles.consentIdLabel}>{t('idLabel')}</p>
      {consentId ? (
        <div className={styles.consentIdRow}>
          <code className={styles.consentIdValue}>{consentId}</code>
          <button type="button" className={styles.smallButton} onClick={copyId}>
            {copied ? t('copied') : t('copy')}
          </button>
        </div>
      ) : (
        <p className={styles.choiceNote}>{t('idNone')}</p>
      )}
      <p className={styles.choiceNote}>{t('idNote')}</p>
    </div>
  );

  if (cmp === true) {
    return (
      <div className={styles.choice} data-testid="ad-choice" data-cmp="google">
        <h3>{t('title')}</h3>
        <p>{t('google')}</p>
        <div className={styles.choiceActions}>
          <button
            type="button"
            className={styles.button}
            onClick={() => openGooglePrivacyOptions()}
          >
            {t('googleButton')}
          </button>
          <button type="button" className={styles.button} onClick={() => openConsentSettings()}>
            {t('settingsButton')}
          </button>
        </div>
        {idBlock}
      </div>
    );
  }

  return (
    <div className={styles.choice} data-testid="ad-choice">
      <h3>{t('title')}</h3>
      <p role="status">
        {t('current', { choice: choice ? t(choice) : t('unset') })}
        {saved ? ` ${t('saved')}` : ''}
      </p>
      <div className={styles.choiceActions}>
        <button
          type="button"
          className={styles.button}
          aria-pressed={choice === 'granted'}
          onClick={() => pick('granted')}
        >
          {t('allow')}
        </button>
        <button
          type="button"
          className={styles.button}
          aria-pressed={choice === 'denied'}
          onClick={() => pick('denied')}
        >
          {t('deny')}
        </button>
        <button type="button" className={styles.button} onClick={() => openConsentSettings()}>
          {t('settingsButton')}
        </button>
      </div>
      <p className={styles.choiceNote}>{t('note')}</p>
      {idBlock}
    </div>
  );
}
