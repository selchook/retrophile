'use client';

import {
  AD_SETTING_LIMITS,
  type AdFlagSetting,
  type AdNumberSetting,
  type AdSettings,
} from '@ayvago/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { useAccount } from '@/lib/account/store';
import { loadAdsAdmin, saveAdSettings, type AdsAdminState } from '@/lib/admin/ads';
import { consentStats, type ConsentStats } from '@/lib/admin/queries';
import { ADSENSE_BANNER_SLOT, ADSENSE_CLIENT, PRIVACY_CONTACT } from '@/lib/ads/config';
import { adStatus } from '@/lib/ads/policy';
import { firebaseEnabled } from '@/lib/firebase/client';
import profile from '../account/profile.module.css';
import { SettingRow } from '../account/setting-row';
import { ShelfHeader } from '../catalog/shelf-header';
import { CheckIcon } from '../icons';
import { AlertIcon, MegaphoneIcon } from './admin-icons';
import { ConfirmDialog, LoadError, Pill, Skeleton, Toast, useToast } from './admin-parts';
import styles from './admin.module.css';

const FORMAT_FLAGS = ['rewarded', 'interstitial', 'banner'] as const;
const OTHER_FLAGS = ['testMode', 'cmpConfirmed'] as const;
const NUMBERS: AdNumberSetting[] = [
  'interstitialGapSeconds',
  'interstitialsPerSession',
  'interstitialsPerDay',
  'rewardedPerDay',
  'rewardAmount',
];

/**
 * Ads (Phase 3, docs/adr/0023-ads-behind-an-admin-switch.md): the master switch, the formats,
 * caps and test mode, what is still missing before an ad can show, and who changed it last.
 */
export function AdsPanel({ onEnabled }: { onEnabled?: (on: boolean) => void }) {
  const t = useTranslations('admin.ads');
  const ta = useTranslations('admin');
  const format = useFormatter();
  const account = useAccount();
  const [data, setData] = useState<AdsAdminState | null>(null);
  const [form, setForm] = useState<AdSettings | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmOn, setConfirmOn] = useState(false);
  const { toast, show, close } = useToast();

  const load = useCallback(() => {
    setError(false);
    loadAdsAdmin()
      .then((state) => {
        setData(state);
        setForm(state.settings);
      })
      .catch((e) => {
        console.warn('[admin] ads settings failed to load', e);
        setError(true);
      });
  }, []);
  useEffect(load, [load]);
  const enabled = data?.settings.enabled;
  useEffect(() => {
    if (enabled !== undefined) onEnabled?.(enabled);
  }, [enabled, onEnabled]);

  const adminName =
    account.status === 'signedIn'
      ? (account.profile?.username ?? account.email ?? account.uid)
      : '?';

  async function save(next: AdSettings, done: string) {
    setBusy(true);
    close();
    try {
      const state = await saveAdSettings(next, adminName);
      setData(state);
      setForm((current) => (current ? { ...current, enabled: state.settings.enabled } : current));
      show(done);
    } catch (e) {
      console.warn('[admin] ads settings failed to save', e);
      show(ta('actionFailed'), 'error');
    } finally {
      setBusy(false);
      setConfirmOn(false);
    }
  }

  if (error || !data || !form) {
    return (
      <section className={styles.card} aria-labelledby="ads-heading" data-testid="ads-panel">
        <ShelfHeader headingId="ads-heading" title={t('title')} icon={<MegaphoneIcon />} />
        <p className={styles.note}>{t('intro')}</p>
        {error ? <LoadError onRetry={load} /> : <Skeleton kind="card" />}
      </section>
    );
  }

  const saved = data.settings;
  const on = saved.enabled;
  const status = adStatus({
    settings: saved,
    clientId: ADSENSE_CLIENT,
    bannerSlot: ADSENSE_BANNER_SLOT,
    firebase: firebaseEnabled(),
    privacyContact: PRIVACY_CONTACT,
  });
  const dirty =
    FORMAT_FLAGS.some((k) => form[k] !== saved[k]) ||
    OTHER_FLAGS.some((k) => form[k] !== saved[k]) ||
    NUMBERS.some((k) => form[k] !== saved[k]);
  const invalid = NUMBERS.some((k) => {
    const { min, max } = AD_SETTING_LIMITS[k];
    return !Number.isInteger(form[k]) || form[k] < min || form[k] > max;
  });
  const last = data.history[0];
  // What still stands between the switch and an ad, the switch itself aside.
  const missing = status.blockers.filter((blocker) => blocker !== 'switch-off');

  const setFlag = (key: AdFlagSetting, value: boolean) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));
  const setNumber = (key: AdNumberSetting, value: string) =>
    setForm((current) => (current ? { ...current, [key]: Number(value) } : current));

  return (
    <section className={styles.card} aria-labelledby="ads-heading" data-testid="ads-panel">
      <div className={styles.panelHead}>
        <ShelfHeader headingId="ads-heading" title={t('title')} icon={<MegaphoneIcon />} />
        <Pill tone={on ? 'success' : 'neutral'} testId="ads-pill">
          {on ? t('on') : t('off')}
        </Pill>
      </div>
      <p className={styles.note}>{t('intro')}</p>

      <div className={styles.master} data-on={on}>
        <div className={styles.masterText}>
          <strong data-testid="ads-state">{on ? t('stateOn') : t('stateOff')}</strong>
          <span className={styles.note}>{on ? t('stateOnHint') : t('stateOffHint')}</span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={t('switchLabel')}
          className={styles.switch}
          disabled={busy}
          aria-busy={busy}
          data-testid="ads-switch"
          onClick={() =>
            on ? save({ ...saved, enabled: false }, t('turnedOff')) : setConfirmOn(true)
          }
        >
          <span className={styles.switchKnob} aria-hidden="true" />
          <span className={styles.switchText}>{on ? t('on') : t('off')}</span>
        </button>
      </div>

      <div className={styles.status} data-testid="ads-status" data-live={on && status.live}>
        <p className={styles.statusTitle}>
          {on && status.live ? <CheckIcon size={18} /> : <AlertIcon size={18} />}
          <strong>
            {on && status.live
              ? t('status.live')
              : on
                ? t('status.onButBlocked')
                : t('status.offTitle')}
          </strong>
        </p>
        {!(on && status.live) && missing.length > 0 ? (
          <>
            {on ? null : <p>{t('status.missing')}</p>}
            <ul className={styles.statusList}>
              {missing.map((blocker) => (
                <li key={blocker} data-kind="blocker">
                  {t(`status.blockers.${blocker}`)}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {status.warnings.length > 0 ? (
          <ul className={styles.statusList}>
            {status.warnings.map((warning) => (
              <li key={warning} data-kind="warning">
                {t(`status.warnings.${warning}`)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <form
        className={styles.adsForm}
        onSubmit={(event) => {
          event.preventDefault();
          if (!invalid) void save({ ...form, enabled: saved.enabled }, t('saved'));
        }}
      >
        <div className={styles.settingsGroup}>
          <h3 className={styles.groupTitle}>{t('formats.title')}</h3>
          <div className={styles.settings}>
            {FORMAT_FLAGS.map((key) => (
              <SettingRow
                key={key}
                title={t(`formats.${key}`)}
                titleId={`ads-${key}`}
                hint={t(`formats.${key}Hint`)}
                hintId={`ads-${key}-hint`}
              >
                <FlagSwitch
                  checked={form[key]}
                  labelledBy={`ads-${key}`}
                  describedBy={`ads-${key}-hint`}
                  onChange={(value) => setFlag(key, value)}
                />
              </SettingRow>
            ))}
          </div>
        </div>

        <div className={styles.settingsGroup}>
          <h3 className={styles.groupTitle}>{t('caps.title')}</h3>
          <div className={styles.numberGrid}>
            {NUMBERS.map((key) => (
              <label key={key} className={styles.field}>
                <span className={styles.fieldLabel}>{t(`caps.${key}`)}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={AD_SETTING_LIMITS[key].min}
                  max={AD_SETTING_LIMITS[key].max}
                  step={1}
                  value={Number.isFinite(form[key]) ? form[key] : ''}
                  onChange={(event) => setNumber(key, event.target.value)}
                />
                <span className={styles.note}>{t('caps.range', AD_SETTING_LIMITS[key])}</span>
              </label>
            ))}
          </div>
          <p className={styles.note}>{t('caps.rewardAmountHint')}</p>
        </div>

        <div className={styles.settingsGroup}>
          <h3 className={styles.groupTitle}>{t('setup.title')}</h3>
          <div className={styles.settings}>
            {OTHER_FLAGS.map((key) => (
              <SettingRow
                key={key}
                title={t(`setup.${key}`)}
                titleId={`ads-${key}`}
                hint={t(`setup.${key}Hint`)}
                hintId={`ads-${key}-hint`}
              >
                <FlagSwitch
                  checked={form[key]}
                  labelledBy={`ads-${key}`}
                  describedBy={`ads-${key}-hint`}
                  onChange={(value) => setFlag(key, value)}
                />
              </SettingRow>
            ))}
          </div>
        </div>

        <div className={styles.saveBar} data-dirty={dirty || undefined}>
          <button
            type="submit"
            className={styles.button}
            disabled={busy || !dirty || invalid}
            aria-busy={busy}
            data-testid="ads-save"
          >
            {busy ? t('saving') : t('save')}
          </button>
          {dirty ? (
            <button
              type="button"
              className={styles.plain}
              disabled={busy}
              onClick={() => setForm({ ...saved })}
            >
              {t('discard')}
            </button>
          ) : null}
          {!dirty && !busy ? <span className={styles.note}>{t('noChanges')}</span> : null}
          {invalid ? <span className={styles.warn}>{t('invalid')}</span> : null}
        </div>
      </form>

      <div className={styles.audit} data-testid="ads-audit">
        <h3 className={styles.groupTitle}>{t('audit.title')}</h3>
        {last ? (
          <>
            <p>
              {t('audit.last', {
                name: last.name,
                time: format.dateTime(last.at, { dateStyle: 'medium', timeStyle: 'short' }),
              })}
            </p>
            <ol className={styles.auditList}>
              {data.history.map((entry) => (
                <li key={entry.id}>
                  <Pill tone={entry.enabled ? 'success' : 'neutral'}>
                    {entry.enabled ? t('on') : t('off')}
                  </Pill>
                  <span>{entry.name}</span>
                  <time dateTime={new Date(entry.at).toISOString()} className={styles.note}>
                    {format.dateTime(entry.at, { dateStyle: 'medium', timeStyle: 'short' })}
                  </time>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className={styles.note}>{data.exists ? t('audit.unknown') : t('audit.never')}</p>
        )}
      </div>

      <ConsentSummary />

      <ConfirmDialog
        open={confirmOn}
        busy={busy}
        testId="ads-confirm"
        title={t('confirm.title')}
        body={t('confirm.body')}
        warning={missing.length > 0 ? t('confirm.blocked', { count: missing.length }) : undefined}
        confirmLabel={t('confirm.confirm')}
        cancelLabel={t('confirm.cancel')}
        onConfirm={() => save({ ...saved, enabled: true }, t('turnedOn'))}
        onCancel={() => setConfirmOn(false)}
      />
      <Toast toast={toast} onClose={close} />
    </section>
  );
}

/**
 * Consent records of the cookie and KVKK notice (slice 3.6, ADR 0035): how many visitors allowed
 * or refused personalised ads, or were left to Google's message, in the last 30 days. Counts only;
 * the records themselves stay closed to every client.
 */
function ConsentSummary() {
  const t = useTranslations('admin.ads.consent');
  const format = useFormatter();
  const [stats, setStats] = useState<ConsentStats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!firebaseEnabled()) return;
    let live = true;
    consentStats()
      .then((result) => live && setStats(result))
      .catch((e) => {
        console.warn('[admin] consent stats failed to load', e);
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className={styles.audit} data-testid="consent-stats">
      <h3 className={styles.groupTitle}>{t('title', { days: stats?.days ?? 30 })}</h3>
      {failed ? (
        <p className={styles.note}>{t('failed')}</p>
      ) : stats ? (
        <ul className={styles.auditList}>
          {(['granted', 'denied', 'cmp'] as const).map((key) => (
            <li key={key}>
              <Pill tone={key === 'granted' ? 'success' : 'neutral'}>
                {format.number(stats[key])}
              </Pill>
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Skeleton kind="rows" count={3} />
      )}
      <p className={styles.note}>{t('note')}</p>
    </div>
  );
}

/** An on/off setting as the profile page's switch (slice 5.45): a checkbox with the switch role. */
function FlagSwitch({
  checked,
  labelledBy,
  describedBy,
  onChange,
}: {
  checked: boolean;
  labelledBy: string;
  describedBy: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <span className={profile.switch}>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={profile.switchTrack} aria-hidden="true" />
    </span>
  );
}
