'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  activeCategory,
  canFilterCategories,
  favoriteCategories,
  favoriteSorts,
  favoritesQuery,
  parseFavoritesQuery,
  viewFavorites,
  type FavoritesState,
  type PlayCounts,
} from '@/lib/catalog/favorites-view';
import { formatScore, type ScoreFormat } from '@/lib/format';
import {
  removeFavorite,
  restoreFavorite,
  useBestScores,
  useFavorites,
  useLibraryReady,
} from '@/lib/library';
import { HeartIcon } from '../icons';
import { EmptyState } from './empty-state';
import {
  FavoriteCard,
  FavoritesHowTo,
  FavoritesToolbar,
  UndoBar,
  UndoStatus,
} from './favorite-parts';
import { ListHero } from './list-hero';
import type { TileData, TileLabels } from './game-tile';
import catalog from './catalog.module.css';
import styles from './favorites.module.css';
import list from './list.module.css';

type Removed = { slug: string; title: string; index: number; viewIndex: number; keyboard: boolean };

/**
 * The favorites page (slices 5.47 and 5.49): the player's favorite games from this browser's
 * library (synced with the account), with the hero and its count, sorting and a category filter
 * kept in the address, a remove button on every card with an undo bar, and the player's best
 * score on the cards. The list only exists in the browser, so the server renders the hero and a
 * placeholder; `after` follows the list (the "Continue playing" shelf) and `suggestions` follow
 * the empty state (popular games), so the page is never a dead end.
 */
export function LibraryList({
  tiles,
  labels,
  plays,
  scoreFormats,
  after,
  suggestions,
}: {
  /** Every game in the catalog; the favorites are picked from them. */
  tiles: TileData[];
  labels: TileLabels;
  /** Plays of all time per slug (the "Most played" order); empty before the ranking job ran. */
  plays: PlayCounts;
  /** Games whose scores are times; every other game's best is a number. */
  scoreFormats: Readonly<Record<string, ScoreFormat>>;
  after?: ReactNode;
  suggestions?: ReactNode;
}) {
  const t = useTranslations('library');
  const tList = useTranslations('list');
  const tCategories = useTranslations('categories');
  const locale = useLocale();
  const ready = useLibraryReady();
  const slugs = useFavorites();
  const bests = useBestScores();
  const [state, setState] = useState<FavoritesState>({ sort: 'added', category: null });
  const [removed, setRemoved] = useState<Removed | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const focusSlug = useRef<string | null>(null);

  const favorites = useMemo(() => {
    const bySlug = new Map(tiles.map((tile) => [tile.slug, tile]));
    return slugs.flatMap((slug) => bySlug.get(slug) ?? []);
  }, [tiles, slugs]);
  const sorts = useMemo(() => favoriteSorts(favorites, plays), [favorites, plays]);
  const categories = useMemo(
    () =>
      canFilterCategories(favorites)
        ? favoriteCategories(favorites).map(({ category }) => ({
            category,
            name: tCategories(category),
          }))
        : [],
    [favorites, tCategories],
  );
  const applied: FavoritesState = {
    sort: sorts.includes(state.sort) ? state.sort : 'added',
    category: activeCategory(favorites, state.category),
  };
  const shown = viewFavorites(favorites, applied, plays, locale);

  // The address is read once the favorites are known, so the server HTML and the first render
  // always match.
  useEffect(() => {
    if (!ready) return;
    setState(parseFavoritesQuery(window.location.search, ['added', 'az', 'played']));
  }, [ready]);

  // After an undo with the keyboard, the focus goes back to the restored card's button.
  useEffect(() => {
    const slug = focusSlug.current;
    if (!slug || !slugs.includes(slug)) return;
    focusSlug.current = null;
    listRef.current?.querySelector<HTMLElement>(`[data-remove="${CSS.escape(slug)}"]`)?.focus();
  }, [slugs]);

  function update(next: FavoritesState) {
    setState(next);
    const url = new URL(window.location.href);
    url.search = favoritesQuery(url.search, next);
    window.history.replaceState(window.history.state, '', url);
  }

  function remove(tile: TileData, keyboard: boolean) {
    const viewIndex = shown.findIndex((item) => item.slug === tile.slug);
    const index = removeFavorite(tile.slug);
    if (index < 0) return;
    setRemoved({ slug: tile.slug, title: tile.title, index, viewIndex, keyboard });
  }

  function undo() {
    if (!removed) return;
    restoreFavorite(removed.slug, removed.index);
    if (removed.keyboard) focusSlug.current = removed.slug;
    setRemoved(null);
  }

  // Closing the bar while it holds the focus hands it to the card that took the removed one's
  // place (or the page's next control), never to the document body.
  function dismiss() {
    const hadFocus = Boolean(document.activeElement?.closest('[data-testid="undo-bar"]'));
    const at = removed?.viewIndex ?? 0;
    setRemoved(null);
    if (!hadFocus) return;
    const buttons = listRef.current?.querySelectorAll<HTMLElement>('[data-remove]') ?? [];
    const target =
      buttons[Math.min(at, buttons.length - 1)] ?? listRef.current?.querySelector<HTMLElement>('a');
    target?.focus();
  }

  // The count once the library is read; the empty state says "No favorites yet" on its own.
  const count =
    ready && favorites.length > 0 ? tList('count', { count: favorites.length }) : undefined;

  return (
    <>
      <ListHero
        title={t('favoritesTitle')}
        icon={<HeartIcon size={34} filled />}
        count={count}
        intro={t('favoritesIntro')}
      />
      <div ref={listRef} className={styles.body} aria-busy={!ready}>
        {!ready ? (
          <div className={styles.pending} />
        ) : favorites.length === 0 ? (
          <EmptyState
            icon={<HeartIcon size={30} filled />}
            title={t('favoritesEmptyTitle')}
            text={t('favoritesEmpty')}
            action={{ href: '/play', label: t('browse') }}
          >
            <FavoritesHowTo />
          </EmptyState>
        ) : (
          <>
            <FavoritesToolbar
              sorts={sorts}
              state={applied}
              categories={categories}
              shown={shown.length}
              onChange={update}
            />
            <ul className={`${catalog.grid} ${list.grid}`} data-testid="favorites">
              {shown.map((tile) => {
                const best = bests[tile.slug];
                return (
                  <FavoriteCard
                    key={tile.slug}
                    tile={tile}
                    labels={labels}
                    best={
                      best
                        ? formatScore(best.score, scoreFormats[tile.slug] ?? 'number', locale)
                        : undefined
                    }
                    onRemove={remove}
                  />
                );
              })}
            </ul>
          </>
        )}
      </div>
      {ready ? after : null}
      {ready && favorites.length === 0 ? suggestions : null}
      <UndoStatus title={removed?.title ?? null} />
      {removed ? (
        <UndoBar
          key={`${removed.slug}-${removed.index}`}
          title={removed.title}
          autoFocus={removed.keyboard}
          onUndo={undo}
          onDismiss={dismiss}
        />
      ) : null}
    </>
  );
}
