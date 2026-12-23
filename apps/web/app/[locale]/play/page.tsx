import { GAME_CATEGORIES, type Locale } from '@ayvago/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CategoryChips } from '@/components/catalog/category-chips';
import { ContinueShelf } from '@/components/catalog/continue-shelf';
import { Shelf } from '@/components/catalog/shelf';
import { ShelfHeader } from '@/components/catalog/shelf-header';
import { SpotlightCarousel, type SpotlightSlide } from '@/components/catalog/spotlight-carousel';
import catalogStyles from '@/components/catalog/catalog.module.css';
import { CategoryIcon } from '@/components/category-icon';
import { FlameIcon, SparkleIcon, StarIcon, UsersIcon } from '@/components/icons';
import { ModeSwitch } from '@/components/shell/mode-switch';
import {
  categoryPath,
  gameCardArt,
  gameDescription,
  gamePath,
  gameTitle,
  getFeaturedGames,
  getGamesByCategory,
  getAllGames,
  getMultiplayerGames,
  getNewestGames,
} from '@/lib/catalog';
import { popularThisWeek } from '@/lib/catalog/most-played';
import { getRankings, rankGames } from '@/lib/catalog/rankings';
import { pickSpotlight } from '@/lib/catalog/spotlight';
import { getTileLabels, toTiles, withoutSearch } from '@/lib/catalog/tiles';
import { localizedAlternates } from '@/lib/seo';

// The catalogue (slice 5.74, ADR 0037): this was the home page until the landing page took over `/`.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return {
    title: t('playTitle'),
    description: t('playDescription'),
    alternates: localizedAlternates(locale, '/play'),
  };
}

export default async function PlayPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  const [allTiles, labels, rankings] = await Promise.all([
    toTiles(getAllGames(), locale),
    getTileLabels(),
    getRankings(),
  ]);
  // Spotlight: ten games mixing today's and this week's trend, the featured games and the newest
  // (slices 5.17 and 5.27). The ranking job runs hourly, so the carousel follows the day.
  const picks = pickSpotlight(getAllGames(), getFeaturedGames(), rankings);
  const badges = {
    today: (rank: number) => t('home.spotlightToday', { rank }),
    week: () => t('home.spotlightWeek'),
    featured: () => t('home.spotlightFeatured'),
    new: () => t('home.spotlightNew'),
  };
  const slides: SpotlightSlide[] = picks.map(({ game, reason, rank }) => ({
    slug: game.slug,
    href: gamePath(game),
    id: game.manifest.id,
    title: gameTitle(game, locale),
    description: gameDescription(game, locale),
    category: game.manifest.category,
    cover: game.coverUrl,
    // The card in the player's language (its logo is baked in), else English.
    ...gameCardArt(game, locale),
    categoryLabels: allTiles.find((tile) => tile.slug === game.slug)?.categoryLabels ?? [],
    badge: badges[reason](rank),
    reason,
  }));
  // "Popular this week": the same list as the Most played page's "This week" tab (finished runs
  // in the last 7 days, most first), so the two never disagree (slice 5.43). It used the
  // 3-day trend score before, which left out every game not played in the last three days.
  // Hidden until the ranking job has counted plays.
  const popular = popularThisWeek(getAllGames(), rankings);
  // One shelf (and one quick chip) per category that has games, best rated first.
  const categoryShelves = GAME_CATEGORIES.map((category) => ({
    category,
    name: t(`categories.${category}`),
    games: rankGames(getGamesByCategory(category), rankings, 'qualityScore'),
  })).filter(({ games }) => games.length > 0);
  const multiplayerGames = getMultiplayerGames();
  const continueTitle = t('home.continueShelf');

  return (
    <>
      <h1 className="visually-hidden">{t('home.tagline')}</h1>
      {/* Phones and small tablets: the top bar has no room for the switch, so it opens the page. */}
      <ModeSwitch placement="page" />
      {/* Quick ways into the catalog (slice 5.46); the rail and the phone menu list them too. */}
      <CategoryChips
        label={t('home.categoriesLabel')}
        categories={categoryShelves.map(({ category, name }) => ({
          category,
          name,
          href: categoryPath(category),
        }))}
        multiplayer={
          multiplayerGames.length > 0
            ? { href: '/multiplayer', name: t('nav.multiplayer') }
            : undefined
        }
      />
      <ContinueShelf
        title={continueTitle}
        seeAllLabel={t('home.seeAll')}
        seeAllName={t('home.seeAllNamed', { title: continueTitle })}
        tiles={allTiles.map(withoutSearch)}
        labels={labels}
      />
      {slides.length > 0 ? (
        <div className={catalogStyles.shelf}>
          <ShelfHeader
            headingId="spotlight-heading"
            title={t('home.spotlight')}
            icon={<StarIcon />}
          />
          <SpotlightCarousel slides={slides} labelledBy="spotlight-heading" />
        </div>
      ) : null}

      {/* Left out while the ranking job has counted no plays this week; "New" follows. */}
      <Shelf
        id="popular"
        title={t('home.popularShelf')}
        icon={<FlameIcon />}
        games={popular}
        locale={locale}
        seeAllHref="/most-played"
        ranked
      />

      <Shelf
        id="new"
        title={t('home.newShelf')}
        icon={<SparkleIcon />}
        games={getNewestGames()}
        locale={locale}
        seeAllHref="/new"
      />

      {categoryShelves.map(({ category, name, games }) => (
        <Shelf
          key={category}
          id={category}
          title={t('home.categoryShelf', { category: name })}
          icon={<CategoryIcon category={category} />}
          games={games}
          locale={locale}
          seeAllHref={categoryPath(category)}
        />
      ))}

      <Shelf
        id="multiplayer"
        title={t('home.multiplayerShelf')}
        icon={<UsersIcon />}
        games={multiplayerGames}
        locale={locale}
        seeAllHref="/multiplayer"
      />
    </>
  );
}
