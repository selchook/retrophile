import { GAME_CATEGORIES, type Locale } from '@ayvago/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import '@fontsource-variable/unbounded';
import { CategoryChips } from '@/components/catalog/category-chips';
import { Shelf } from '@/components/catalog/shelf';
import { CreateNotice } from '@/components/home/create-notice';
import { HomeHero, type HeroWorld } from '@/components/home/hero';
import landing from '@/components/home/landing.module.css';
import { FlameIcon, SparkleIcon } from '@/components/icons';
import styles from '@/components/page.module.css';
import { Link } from '@/i18n/navigation';
import {
  categoryPath,
  gameCardArt,
  gameLogoUrl,
  gameTitle,
  getAllGames,
  getFeaturedGames,
  getGamesByCategory,
  getLiveGameCount,
  getLiveGames,
  getMultiplayerGames,
  getNewestGames,
} from '@/lib/catalog';
import { popularThisWeek } from '@/lib/catalog/most-played';
import { getRankings } from '@/lib/catalog/rankings';
import { castStill, HOME_WORLDS, pickWall, WALL_PER_ROW, WALL_ROWS } from '@/lib/home/worlds';

// The site's own title (slice 5.73): the layout's default was the bare brand name, which says
// nothing about the site in search results.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: { absolute: t('homeTitle') } };
}

// The landing page (slice 5.74, ADR 0037): Play and Create over the games' characters, then the
// popular and the new games, what Create will be, and what Ayvago is in words. The catalogue that
// used to be here is /play. `data-landing` tells the shell to give it the whole width.
export default async function LandingPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, rankings] = await Promise.all([getTranslations(), getRankings()]);

  const live = getLiveGames();
  const bySlug = new Map(live.map((game) => [game.slug, game]));
  // A world whose game has left the catalog leaves the turntable with it.
  const worlds: HeroWorld[] = HOME_WORLDS.flatMap((world) => {
    const game = bySlug.get(world.slug);
    return game
      ? [{ ...world, title: gameTitle(game, locale), logo: gameLogoUrl(game, locale) }]
      : [];
  });
  const popular = popularThisWeek(getAllGames(), rankings);
  const withCard = (games: typeof live) =>
    games.filter((game) => game.status === 'live' && gameCardArt(game, locale).card);
  const wall = pickWall(
    [withCard(popular), withCard(getFeaturedGames()), withCard(getNewestGames())],
    WALL_ROWS * WALL_PER_ROW,
  ).flatMap((game) => gameCardArt(game, locale).card ?? []);
  const multiplayer = getMultiplayerGames().length > 0;
  const count = getLiveGameCount();

  return (
    <div className={landing.landing} data-landing="">
      <HomeHero
        worlds={worlds}
        wall={wall}
        count={count}
        games={live.map((game) => ({
          slug: game.slug,
          title: gameTitle(game, locale),
          card: gameCardArt(game, locale).card,
        }))}
      />

      <div className={`${landing.inner} ${landing.shelves}`}>
        <CategoryChips
          label={t('home.categoriesLabel')}
          categories={GAME_CATEGORIES.filter(
            (category) => getGamesByCategory(category).length > 0,
          ).map((category) => ({
            category,
            name: t(`categories.${category}`),
            href: categoryPath(category),
          }))}
          multiplayer={
            multiplayer ? { href: '/multiplayer', name: t('nav.multiplayer') } : undefined
          }
        />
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
      </div>

      <section className={landing.build} aria-labelledby="create-heading">
        <div className={`${landing.inner} ${landing.buildInner}`}>
          <div className={landing.buildText}>
            <h2 id="create-heading">{t('landing.build.title')}</h2>
            <p>{t('landing.build.text')}</p>
            <CreateNotice />
          </div>
          <img
            className={landing.builder}
            src={castStill('worker')}
            alt=""
            width={398}
            height={480}
            loading="lazy"
            decoding="async"
          />
        </div>
      </section>

      {/* What Ayvago is, in words, for players and search engines alike (slice 3.5). */}
      <div className={`${landing.inner} ${landing.about}`}>
        <section className={styles.about} aria-labelledby="about-ayvago-heading">
          <h2 id="about-ayvago-heading">{t('home.aboutTitle')}</h2>
          <p>{t('home.aboutBody', { count })}</p>
          <p>
            <Link href="/about">{t('home.aboutLink')}</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
