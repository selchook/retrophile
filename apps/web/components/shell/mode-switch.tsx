'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import styles from './shell.module.css';

/**
 * Play | Create (slice 5.74, ADR 0037): the two halves of Ayvago, in the top bar where there is
 * room and at the top of the catalogue on smaller screens. Create opens with the developer program
 * (Phase 6); until then it is named but does nothing.
 */
export function ModeSwitch({ placement }: { placement: 'bar' | 'page' }) {
  const t = useTranslations('landing');
  const pathname = usePathname();
  return (
    <div className={styles.modes} data-placement={placement} role="group" aria-label={t('modes')}>
      <Link
        href="/play"
        className={styles.mode}
        data-on=""
        aria-current={pathname === '/play' ? 'page' : undefined}
      >
        {t('play')}
      </Link>
      <button type="button" className={styles.mode} aria-disabled="true">
        {t('create')} <span className={styles.modeSoon}>{t('soon')}</span>
      </button>
    </div>
  );
}
