'use client';

import { useTranslations } from 'next-intl';
import { CloseIcon, RotatePhoneIcon } from '../icons';
import styles from './game.module.css';

// The phone landscape mode's own controls on the stage (slice 5.69): the exit button in the top
// left corner, clear of the pause button most games keep top right, and the rotate hint that
// covers the game while the phone is held upright. The stage element itself never changes, so the
// game keeps running underneath.

export type PhoneLandscapeChromeProps = {
  /** The phone is upright: ask the player to turn it sideways. */
  rotateHint: boolean;
  onExit(): void;
};

export function PhoneLandscapeChrome({ rotateHint, onExit }: PhoneLandscapeChromeProps) {
  const t = useTranslations('player');
  return (
    <>
      {rotateHint ? (
        <div className={styles.rotateHint} role="status" data-testid="rotate-hint">
          <span className={styles.rotateIcon} aria-hidden="true">
            <RotatePhoneIcon size={56} strokeWidth={1.6} />
          </span>
          <strong className={styles.rotateTitle}>{t('rotateTitle')}</strong>
          <p className={styles.rotateBody}>{t('rotateBody')}</p>
        </div>
      ) : null}
      <button
        type="button"
        className={styles.landscapeExit}
        onClick={onExit}
        aria-label={t('exitFullscreen')}
        title={t('exitFullscreen')}
        data-testid="landscape-exit"
      >
        <CloseIcon size={22} />
      </button>
    </>
  );
}
