'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { BESTS_SHOWN } from '@/lib/account/bests';
import { formatScore } from '@/lib/format';
import { CoverArt } from '../catalog/cover-art';
import { ChevronRightIcon, TrophyIcon } from '../icons';
import pageStyles from '../page.module.css';
import styles from './profile.module.css';
import type { ProfileGame } from './profile-view';

/**
 * Personal bests (slice 5.45): each game's card art, name and best score in its own format,
 * linking to the game. The first few show at once, "Show all" opens the rest.
 */
export function BestsSection({ bests }: { bests: { game: ProfileGame; score: number }[] }) {
  const t = useTranslations('profile');
  const locale = useLocale();
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? bests : bests.slice(0, BESTS_SHOWN);
  const more = bests.length > BESTS_SHOWN;

  return (
    <section id="bests" className={styles.card} aria-labelledby="bests-heading">
      <div className={styles.cardHead}>
        <h2 id="bests-heading">{t('bestsTitle')}</h2>
        {bests.length > 0 ? (
          <span className={styles.headCount}>{t('bestsCount', { count: bests.length })}</span>
        ) : null}
      </div>
      {bests.length === 0 ? (
        <div className={styles.emptyState} data-testid="bests-empty">
          <span className={styles.emptyIcon} aria-hidden="true">
            <TrophyIcon size={28} />
          </span>
          <div>
            <h3>{t('bestsEmptyTitle')}</h3>
            <p className={styles.muted}>{t('bestsEmpty')}</p>
          </div>
          <Link href="/play" className={pageStyles.button}>
            {t('bestsEmptyAction')}
          </Link>
        </div>
      ) : (
        <>
          <ul className={styles.bests} id="bests-list" data-testid="bests">
            {shown.map(({ game, score }) => (
              <li key={game.slug}>
                <Link href={`/games/${game.slug}`} className={styles.bestLink}>
                  <span className={styles.bestArt}>
                    <CoverArt
                      id={game.gameId}
                      title={game.title}
                      category={game.category}
                      image={game.cover}
                      card={game.card}
                      card2x={game.card2x}
                      sizes="120px"
                      plain
                    />
                  </span>
                  <span className={styles.bestText}>
                    <span className={styles.bestTitle}>{game.title}</span>
                    <span className={styles.bestLabel}>{game.scoreLabel}</span>
                  </span>
                  <strong className={styles.bestScore}>
                    {formatScore(score, game.scoreFormat, locale)}
                  </strong>
                  <span className={styles.bestGo} aria-hidden="true">
                    <ChevronRightIcon size={18} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {more ? (
            <button
              type="button"
              className={styles.moreButton}
              aria-expanded={expanded}
              aria-controls="bests-list"
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? t('bestsShowFewer') : t('bestsShowAll', { count: bests.length })}
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}
