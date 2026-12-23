'use client';

import type { ConsentAdChoice, Locale } from '@ayvago/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { MAIN_CONTENT_ID } from '@/components/shell/main-id';
import { Link, usePathname } from '@/i18n/navigation';
import { openGooglePrivacyOptions, storedConsent } from '@/lib/ads/consent';
import { noticeCompact, noticeMode, noticeNeeded, noticePlacement } from '@/lib/consent/state';
import {
  detectCmp,
  flushConsentRecords,
  readConsent,
  saveConsent,
  setConsentBannerVisible,
  useConsentUi,
} from '@/lib/consent/store';
import { useIsPhone } from '@/lib/use-is-phone';
import styles from './consent.module.css';

type Mode = 'closed' | 'full' | 'cmp';

/**
 * The cookie and KVKK notice (Phase 3, slice 3.6, docs/adr/0035-consent-banner-and-records.md).
 * It slides up from the bottom of the screen on the first visit, for every visitor, ads on or off.
 * - The information notice (aydınlatma) and the consent question (açık rıza) are separate blocks.
 * - "Reject optional" and "Accept all" look the same; "Settings" lists the categories, with
 *   personalised ads off until the visitor turns them on.
 * - Where Google's TCF message owns ad consent (EEA, UK, Switzerland, only while ads are live) it
 *   shows the information notice alone, after that message was answered, and links to Google's
 *   settings.
 * - Never a full-screen overlay: the page and a game stay usable. Game pages and phones get the
 *   compact form (game pages only before Play, nothing while a game runs); rooms and tables leave
 *   it for the next page.
 * - Escape never accepts: it closes the settings, or a banner the visitor reopened.
 * "Cookie preferences" in the footer and the privacy page reopen it with the settings open.
 */
export function ConsentBanner() {
  const t = useTranslations('consent');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const { openRequest, gameRunning } = useConsentUi();
  const phone = useIsPhone();
  const titleId = useId();
  const settingsId = useId();

  const [mode, setMode] = useState<Mode>('closed');
  const [expanded, setExpanded] = useState(false);
  const [reopened, setReopened] = useState(false);
  const [adsOn, setAdsOn] = useState(false);
  const cmpRef = useRef<boolean | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const adsSwitchRef = useRef<HTMLButtonElement>(null);
  const handledRequest = useRef(0);
  const [focusTitle, setFocusTitle] = useState(0);

  // First visit, or a notice that changed materially since the visitor chose.
  useEffect(() => {
    void flushConsentRecords();
    if (!noticeNeeded(readConsent())) return;
    let live = true;
    void detectCmp().then((cmp) => {
      cmpRef.current = cmp;
      if (live && noticeNeeded(readConsent())) setMode(noticeMode(cmp));
    });
    return () => {
      live = false;
    };
  }, []);

  // Reopened from "Cookie preferences" or the privacy page: the settings, focused.
  useEffect(() => {
    if (openRequest === 0 || openRequest === handledRequest.current) return;
    handledRequest.current = openRequest;
    const stored = readConsent();
    const cmp = cmpRef.current ?? stored?.tcf ?? null;
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setAdsOn(storedConsent() === 'granted');
    setMode(noticeMode(cmp));
    setExpanded(true);
    setReopened(true);
    setFocusTitle((n) => n + 1);
  }, [openRequest]);

  // After the reopened banner is on screen (a frame scheduled earlier could run before it is).
  useEffect(() => {
    if (focusTitle > 0) titleRef.current?.focus();
  }, [focusTitle]);

  const placement = noticePlacement(pathname);
  const visible =
    mode !== 'closed' &&
    (reopened || (placement !== 'defer' && !(placement === 'game' && gameRunning)));
  const compact = noticeCompact({ placement, phone, reopened, expanded });

  useEffect(() => {
    setConsentBannerVisible(visible);
    return () => setConsentBannerVisible(false);
  }, [visible]);

  function close() {
    const opener = openerRef.current;
    setMode('closed');
    setExpanded(false);
    setReopened(false);
    openerRef.current = null;
    // Focus goes back where it came from, or to the page, never lost on <body>.
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      else {
        const main = document.getElementById(MAIN_CONTENT_ID);
        if (main && !main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
        main?.focus({ preventScroll: true });
      }
    });
  }

  function answer(ads: ConsentAdChoice) {
    const source = reopened ? 'settings' : 'banner';
    saveConsent({ ads, source, tcf: ads === 'cmp' ? true : cmpRef.current, locale });
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape') return;
    // Escape is never a choice: it only closes what the visitor opened.
    if (reopened) {
      event.stopPropagation();
      close();
    } else if (expanded) {
      event.stopPropagation();
      setExpanded(false);
      requestAnimationFrame(() => settingsButtonRef.current?.focus());
    }
  }

  if (!visible) return null;

  const privacyLink = (
    <Link href="/privacy#storage" prefetch={false} className={styles.link}>
      {t('more')}
    </Link>
  );

  return (
    <section
      className={styles.banner}
      role="region"
      aria-labelledby={titleId}
      data-testid="consent-banner"
      data-notice="consent"
      data-mode={mode}
      data-compact={compact ? 'true' : undefined}
      data-expanded={expanded ? 'true' : undefined}
      onKeyDown={onKeyDown}
    >
      <div className={styles.head}>
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className={styles.title}>
          {t('title')}
        </h2>
        {reopened ? (
          <button type="button" className={styles.close} onClick={close} aria-label={t('close')}>
            <span aria-hidden="true">×</span>
          </button>
        ) : null}
      </div>

      <div className={styles.scroll}>
        {/* The information notice (KVKK art. 10): no question, nothing to accept. */}
        <div className={styles.block} data-block="info">
          {compact ? null : <h3 className={styles.blockTitle}>{t('infoTitle')}</h3>}
          <p className={styles.text}>
            {compact ? t('compact.info') : t('info')} {privacyLink}
          </p>
        </div>

        {mode === 'cmp' ? (
          <div className={styles.block} data-block="cmp">
            <p className={styles.text}>{t('cmp.body')}</p>
          </div>
        ) : (
          /* The consent question (KVKK art. 5/1, açık rıza): separate from the notice above. */
          <div className={styles.block} data-block="consent">
            {compact ? null : <h3 className={styles.blockTitle}>{t('consentTitle')}</h3>}
            <p className={styles.text}>{compact ? t('compact.consent') : t('consentBody')}</p>
          </div>
        )}

        {mode === 'full' && expanded ? (
          <div id={settingsId} className={styles.settings} data-testid="consent-settings">
            <Category
              title={t('categories.necessary.title')}
              body={t('categories.necessary.body')}
              control={
                <span className={styles.locked}>
                  <span
                    role="switch"
                    aria-checked="true"
                    aria-disabled="true"
                    aria-label={t('categories.necessary.title')}
                    className={styles.switch}
                    data-on="true"
                    data-locked="true"
                  />
                  {t('categories.necessary.state')}
                </span>
              }
            />
            <Category
              title={t('categories.ads.title')}
              body={t('categories.ads.body')}
              control={
                <button
                  ref={adsSwitchRef}
                  type="button"
                  role="switch"
                  aria-checked={adsOn}
                  aria-label={t('categories.ads.title')}
                  className={styles.switchButton}
                  onClick={() => setAdsOn((on) => !on)}
                >
                  <span className={styles.switch} data-on={adsOn ? 'true' : 'false'} />
                  <span>{adsOn ? t('on') : t('off')}</span>
                </button>
              }
            />
            <Category
              title={t('categories.analytics.title')}
              body={t('categories.analytics.body')}
              control={<span className={styles.unused}>{t('categories.analytics.state')}</span>}
            />
            <p className={styles.note}>{t('recordNote')}</p>
          </div>
        ) : null}
      </div>

      <div className={styles.actions}>
        {mode === 'cmp' ? (
          <>
            <button
              type="button"
              className={styles.button}
              onClick={() => openGooglePrivacyOptions()}
            >
              {t('cmp.google')}
            </button>
            <button type="button" className={styles.button} onClick={() => answer('cmp')}>
              {t('cmp.ok')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className={styles.button} onClick={() => answer('denied')}>
              {t('reject')}
            </button>
            <button type="button" className={styles.button} onClick={() => answer('granted')}>
              {t('accept')}
            </button>
            {expanded ? (
              <button
                type="button"
                className={styles.button}
                data-kind="save"
                onClick={() => answer(adsOn ? 'granted' : 'denied')}
              >
                {t('save')}
              </button>
            ) : (
              <button
                ref={settingsButtonRef}
                type="button"
                className={styles.button}
                data-kind="settings"
                aria-expanded={false}
                aria-controls={settingsId}
                onClick={() => {
                  setExpanded(true);
                  // The Settings button gives way to Save: focus the first real choice instead.
                  requestAnimationFrame(() => adsSwitchRef.current?.focus());
                }}
              >
                {t('settings')}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function Category({ title, body, control }: { title: string; body: string; control: ReactNode }) {
  return (
    <div className={styles.category}>
      <div className={styles.categoryText}>
        <p className={styles.categoryTitle}>{title}</p>
        <p className={styles.categoryBody}>{body}</p>
      </div>
      <div className={styles.categoryControl}>{control}</div>
    </div>
  );
}
