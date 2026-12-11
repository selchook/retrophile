import type { Locale } from '@ayvago/shared';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { CatalogGame } from '@/lib/catalog';
import { medal } from '@/lib/catalog/most-played';
import { getTileLabels, toTiles } from '@/lib/catalog/tiles';
import { GameTile } from './game-tile';
import { ShelfHeader } from './shelf-header';
import { ShelfScroller } from './shelf-scroller';
import styles from './catalog.module.css';

/**
 * Tiles a shelf shows at most (slice 5.73). Its "See all" page lists the rest. Uncapped, the home
 * page put every game on the New shelf and every game again on each of its category shelves:
 * about 400 tiles and 2 MB of HTML, which Google crawls slowly on a new site.
 */
export const SHELF_LIMIT = 16;

export async function Shelf({
  id,
  title,
  icon,
  games,
  locale,
  seeAllHref,
  ranked = false,
  limit = SHELF_LIMIT,
}: {
  id: string;
  title: string;
  /** The heading's small icon (slice 5.46). */
  icon: ReactNode;
  games: CatalogGame[];
  locale: Locale;
  seeAllHref?: string;
  /** Numbers the tiles 1, 2, 3 … like the Most played page ("Popular this week"). */
  ranked?: boolean;
  /** The most tiles shown (default SHELF_LIMIT); the "See all" page has every game. */
  limit?: number;
}) {
  if (games.length === 0) return null;
  games = games.slice(0, limit);
  const [t, tMostPlayed, tiles, labels] = await Promise.all([
    getTranslations('home'),
    getTranslations('mostPlayed'),
    toTiles(games, locale),
    getTileLabels(),
  ]);
  const headingId = `shelf-${id}`;

  return (
    <section className={styles.shelf} aria-labelledby={headingId}>
      <ShelfHeader
        headingId={headingId}
        title={title}
        icon={icon}
        seeAll={
          seeAllHref
            ? { href: seeAllHref, label: t('seeAll'), name: t('seeAllNamed', { title }) }
            : undefined
        }
      />
      <ShelfScroller>
        {tiles.map((tile, index) => {
          const rank = index + 1;
          return (
            <li
              key={tile.slug}
              className={ranked ? styles.rankedItem : undefined}
              data-medal={ranked ? medal(rank) : undefined}
            >
              <GameTile tile={tile} labels={labels} />
              {ranked ? (
                <span className={styles.rank}>
                  <span className="visually-hidden">{tMostPlayed('rank', { rank })}</span>
                  <span aria-hidden="true">{rank}</span>
                </span>
              ) : null}
            </li>
          );
        })}
      </ShelfScroller>
    </section>
  );
}
