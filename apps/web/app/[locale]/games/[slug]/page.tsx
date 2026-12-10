import { gameCategories, isDuelTable, pickLocalized, type Locale } from '@ayvago/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { AdBanner } from '@/components/ads/ad-banner';
import { GameTile } from '@/components/catalog/game-tile';
import { ShelfHeader } from '@/components/catalog/shelf-header';
import { ShelfScroller } from '@/components/catalog/shelf-scroller';
import { GameGuide, GuideCard, InputChips } from '@/components/game/game-guide';
import { GameHeader } from '@/components/game/game-header';
import { GamePlayer } from '@/components/game/game-player';
import { PlayerCover } from '@/components/game/player-cover';
import { LeaderboardPanel } from '@/components/leaderboard/leaderboard-panel';
import { QuickPlayButton } from '@/components/lobby/quick-play-button';
import styles from '@/components/game/game.module.css';
import {
  InfoIcon,
  KeyboardIcon,
  TagIcon,
  ThumbUpIcon,
  TrophyIcon,
  UsersIcon,
} from '@/components/icons';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import {
  categoryPath,
  gameDescription,
  gamePath,
  gameTitle,
  getAllGames,
  getGameBySlug,
  getRelatedGames,
  isTableGame,
  tableSize,
  type CatalogGame,
} from '@/lib/catalog';
import { gameFacts, tagHref } from '@/lib/catalog/game-page';
import { faqJsonLd, getGameGuide, jsonLdScript, localizeGuide } from '@/lib/catalog/guides';
import { getRankings } from '@/lib/catalog/rankings';
import { getTileLabels, toTiles } from '@/lib/catalog/tiles';
import { boardChoices } from '@/lib/leaderboard/boards';
import { SITE_URL, localizedAlternates } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale; slug: string }> };

export function generateStaticParams() {
  return getAllGames().map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) return {};
  const t = await getTranslations({ locale, namespace: 'metadata' });
  const title = gameTitle(game, locale);
  const description = `${gameDescription(game, locale)} ${t('gameDescriptionSuffix')}`;
  return {
    title,
    description,
    alternates: localizedAlternates(locale, gamePath(game)),
    // A coming-soon page has no game to play yet: reachable, but kept out of search results.
    ...(game.status === 'live' ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title,
      description,
      type: 'website',
      ...(game.coverUrl ? { images: [{ url: game.coverUrl, width: 1920, height: 1080 }] } : {}),
    },
    ...(game.coverUrl ? { twitter: { card: 'summary_large_image', images: [game.coverUrl] } } : {}),
  };
}

// schema.org VideoGame data so search engines can show rich results for game pages.
function jsonLd(game: CatalogGame, locale: Locale, categoryLabel: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: gameTitle(game, locale),
    description: gameDescription(game, locale),
    url: `${SITE_URL}/${locale}${gamePath(game)}`,
    genre: categoryLabel,
    keywords: game.manifest.tags.join(', '),
    ...(game.coverUrl ? { image: game.coverUrl } : {}),
    gamePlatform: 'Web browser',
    applicationCategory: 'Game',
    operatingSystem: 'Any',
    playMode: game.multiplayer ? 'MultiPlayer' : 'SinglePlayer',
    inLanguage: routing.locales,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
  };
}

export default async function GamePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const game = getGameBySlug(slug);
  if (!game) notFound();

  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const { manifest } = game;
  const title = gameTitle(game, locale);
  const categoryLabel = t(`categories.${manifest.category}`);
  // The studio's written guide (slice 3.5); without one the page keeps its short form.
  const guideData = getGameGuide(game.slug);
  const guide = guideData ? localizeGuide(guideData, locale) : null;
  const faq = guide ? faqJsonLd(guide.faq, locale, `${SITE_URL}/${locale}${gamePath(game)}`) : null;
  const rankings = await getRankings();
  const [related, labels] = await Promise.all([
    toTiles(getRelatedGames(game, rankings), locale),
    getTileLabels(),
  ]);
  const facts = gameFacts(game, rankings);
  const live = game.status === 'live';
  const relatedSeeAllTitle = t('home.categoryShelf', { category: categoryLabel });

  return (
    <>
      <script
        type="application/ld+json"
        // JSON.stringify output contains no HTML; "<" is escaped to keep it inert inside <script>.
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd(game, locale, categoryLabel)) }}
      />
      {faq ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(faq) }}
        />
      ) : null}
      {/* Wide screens: the main column (player, header, online card, guide) beside the side
          column (leaderboard, ad) with the related games under it. One column (below 1100 px):
          player, header, online card, leaderboard, guide, related games (slice 5.48). */}
      <div className={styles.layout}>
        <div className={styles.main}>
          <GamePlayer
            slug={game.slug}
            gameId={manifest.id}
            title={title}
            entry={manifest.entry}
            comingSoon={game.status === 'coming_soon'}
            orientation={manifest.orientation}
            scoreOrder={manifest.scoring.order}
            scoreFormat={manifest.scoring.format}
            scoreSubmit={manifest.scoring.submit}
            boards={boardChoices(manifest.boards, locale)}
            cover={<PlayerCover game={game} title={title} locale={locale} />}
          />

          {/* The art above the player already shows the game's name as a logo, so the page
              heading is for screen readers and search only (owner request). Games without art
              keep the visible heading. */}
          <GameHeader
            title={title}
            titleHidden={Boolean(game.cardUrl)}
            chipsLabel={t('home.categoriesLabel')}
            categories={gameCategories(manifest).map((category) => ({
              category,
              href: categoryPath(category),
              name: t(`categories.${category}`),
            }))}
            multiplayer={
              game.multiplayer ? { href: '/multiplayer', name: t('nav.multiplayer') } : undefined
            }
            factsLabel={t('game.facts')}
            players={t('game.players', { count: facts.players })}
            liked={
              facts.likePercent !== null ? t('game.liked', { percent: facts.likePercent }) : null
            }
            plays={
              facts.plays !== null
                ? t('mostPlayed.plays', {
                    count: facts.plays,
                    plays: format.number(facts.plays, {
                      notation: 'compact',
                      maximumFractionDigits: 1,
                    }),
                  })
                : null
            }
          />

          {game.multiplayer && live && isTableGame(game) ? (
            <section className={styles.onlineCard} aria-labelledby="online-heading">
              <ShelfHeader
                headingId="online-heading"
                title={t('table.playAtTable')}
                icon={<UsersIcon />}
              />
              <p>
                {isDuelTable(tableSize(game))
                  ? t('lobby.duel.quickPlayHint')
                  : t('lobby.quickPlayHint')}
              </p>
              <div className={styles.tableActions}>
                <QuickPlayButton
                  gameId={manifest.id}
                  slug={game.slug}
                  gamePath={gamePath(game)}
                  size={tableSize(game)}
                  className={styles.friendButton}
                />
                <Link
                  href={`${gamePath(game)}/lobby`}
                  className={styles.secondaryButton}
                  prefetch={false}
                >
                  {t('lobby.enter')}
                </Link>
              </div>
              <p>{t('lobby.enterHint')}</p>
              <p>
                {t('lobby.privateTableHint')}{' '}
                <Link href={`${gamePath(game)}/table`} prefetch={false}>
                  {t('lobby.privateTable')}
                </Link>
              </p>
            </section>
          ) : game.multiplayer && live ? (
            <section className={styles.onlineCard} aria-labelledby="online-heading">
              <ShelfHeader
                headingId="online-heading"
                title={t('online.playWithFriend')}
                icon={<UsersIcon />}
              />
              <p>{t('online.playWithFriendHint')}</p>
              <div className={styles.tableActions}>
                <Link
                  href={`${gamePath(game)}/room`}
                  className={styles.friendButton}
                  prefetch={false}
                >
                  <UsersIcon size={18} />
                  {t('online.createRoom')}
                </Link>
              </div>
            </section>
          ) : null}

          <div className={styles.guideArea}>
            {guide ? (
              <GameGuide
                guide={guide}
                description={gameDescription(game, locale)}
                inputs={manifest.input}
              />
            ) : (
              <div className={styles.guide}>
                <GuideCard id="about" title={t('game.description')} icon={<InfoIcon />}>
                  <div className={styles.prose}>
                    <p>{gameDescription(game, locale)}</p>
                  </div>
                </GuideCard>
                <GuideCard id="controls" title={t('game.controls')} icon={<KeyboardIcon />}>
                  <InputChips
                    items={manifest.input.map((input) => ({
                      input,
                      name: t(`input.${input}`),
                    }))}
                  />
                </GuideCard>
              </div>
            )}

            {manifest.tags.length > 0 ? (
              <GuideCard id="tags" title={t('game.tags')} icon={<TagIcon />}>
                <ul className={styles.tags}>
                  {manifest.tags.map((tag) => {
                    const href = tagHref(tag);
                    return (
                      <li key={tag}>
                        {href ? (
                          <Link href={href} className={styles.tag}>
                            #{tag}
                          </Link>
                        ) : (
                          <span className={styles.tag}>#{tag}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </GuideCard>
            ) : null}
          </div>
        </div>

        <aside className={styles.aside}>
          <section
            id="leaderboard"
            className={styles.boardCard}
            aria-labelledby="leaderboard-heading"
          >
            <ShelfHeader
              headingId="leaderboard-heading"
              title={t('game.leaderboard')}
              icon={<TrophyIcon />}
            />
            {live ? (
              <LeaderboardPanel
                gameId={manifest.id}
                slug={game.slug}
                order={manifest.scoring.order}
                scoreFormat={manifest.scoring.format}
                scoreLabel={pickLocalized(manifest.scoring.label, locale)}
                limit={10}
                boards={boardChoices(manifest.boards, locale)}
              />
            ) : (
              <p>{t('game.leaderboardSoon')}</p>
            )}
          </section>

          {/* Desktop only, beside the game, never over it; nothing while ads are off. A
              coming-soon page has no game yet, so no ad either (slice 3.5). */}
          {live ? <AdBanner /> : null}
        </aside>

        {related.length > 0 ? (
          <section className={styles.related} aria-labelledby="related-heading">
            <ShelfHeader
              headingId="related-heading"
              title={t('game.related')}
              icon={<ThumbUpIcon />}
              seeAll={{
                href: categoryPath(manifest.category),
                label: t('home.seeAll'),
                name: t('home.seeAllNamed', { title: relatedSeeAllTitle }),
              }}
            />
            <ShelfScroller>
              {related.map((tile) => (
                <li key={tile.slug}>
                  <GameTile tile={tile} labels={labels} />
                </li>
              ))}
            </ShelfScroller>
          </section>
        ) : null}
      </div>
    </>
  );
}
