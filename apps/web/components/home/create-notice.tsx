'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { updateProfile, useAccount } from '@/lib/account/store';
import { BellIcon, CheckIcon } from '../icons';
import styles from './landing.module.css';

/**
 * "Tell me when it opens": a yes or no on the player's own profile (`createNotice`), shown to them
 * on Ayvago when Create opens. Guests are sent to sign in, since a guest account may be gone by
 * then. Nothing is shown while accounts are off.
 */
export function CreateNotice() {
  const t = useTranslations('landing.build');
  const account = useAccount();
  const [error, setError] = useState(false);
  if (account.status === 'disabled') return null;
  if (account.status !== 'signedIn' || account.isGuest || !account.profile) {
    return (
      <Link
        href="/profile"
        className={styles.notice}
        data-action="notice-sign-in"
        aria-disabled={account.status === 'loading' ? 'true' : undefined}
      >
        <BellIcon size={20} />
        {t('signIn')}
      </Link>
    );
  }
  const on = account.profile.createNotice;
  const save = async () => {
    setError(false);
    try {
      await updateProfile({ createNotice: !on });
    } catch (cause) {
      console.error('[landing] saving the Create notice failed', cause);
      setError(true);
    }
  };
  return (
    <>
      <button
        type="button"
        className={styles.notice}
        aria-pressed={on}
        data-action="notice"
        onClick={() => void save()}
      >
        {on ? <CheckIcon size={20} /> : <BellIcon size={20} />}
        {on ? t('noticeOn') : t('notice')}
      </button>
      <p className={styles.noticeHint} role={error ? 'alert' : undefined}>
        {error ? t('noticeError') : on ? t('noticeOnHint') : t('noticeHint')}
      </p>
    </>
  );
}
