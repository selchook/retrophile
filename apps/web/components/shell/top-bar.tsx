import type { Locale } from '@ayvago/shared';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { gameTitle, getAllGames, getTableGames } from '@/lib/catalog';
import { searchGroupNames, searchSources } from '@/lib/catalog/search-sources';
import { getTickerContent } from './ticker-items';
import { AccountMenu } from '../account/account-menu';
import { InviteCenter } from '../lobby/invite-center';
import { PopoverCloser } from '../popover-closer';
import { TopSearch, type SearchEntry } from '../search/top-search';
import { SearchIcon } from '../icons';
import popover from '../popover.module.css';
import { SettingsMenu } from '../settings-menu';
import { BrandLogo } from './brand-logo';
import { MobileMenu } from './mobile-menu';
import { ModeSwitch } from './mode-switch';
import { NavMenu } from './nav-menu';
import { RailToggle } from './rail-toggle';
import { SIDE_NAV_ID } from './side-nav';
import { SloganTicker } from './slogan-ticker';
import styles from './shell.module.css';

export async function TopBar() {
  const games = getAllGames();
  const [t, tn, ticker, tc, locale, searchNames] = await Promise.all([
    getTranslations('metadata'),
    getTranslations('nav'),
    getTickerContent(games.length),
    getTranslations('categories'),
    getLocale() as Promise<Locale>,
    searchGroupNames(),
  ]);
  // The top bar's suggestions match titles, tags and categories; descriptions only on the page.
  const searchEntries: SearchEntry[] = searchSources(games, locale).map((source) => ({
    ...source,
    meta: source.categories
      .slice(0, 3)
      .map((category) => tc(category))
      .join(' · '),
  }));
  // Titles for table invites (docs/adr/0019): only table games are invited to.
  const tableTitles = Object.fromEntries(
    getTableGames().map((game) => [game.slug, gameTitle(game, locale)]),
  );
  return (
    <header className={styles.topBar}>
      {/* Phones: the menu button and its drawer (the side menu's content). */}
      <MobileMenu
        logo={
          <>
            <BrandLogo height={30} idSuffix="-drawer" />
            <span className="visually-hidden">{t('title')}</span>
          </>
        }
      >
        <nav className={styles.drawerNav} aria-label={tn('main')}>
          <NavMenu />
        </nav>
      </MobileMenu>
      {/* Tablets and desktops: the side menu's toggle, left of the logo. */}
      <RailToggle controls={SIDE_NAV_ID} />
      <Link href="/" className={styles.logo}>
        <BrandLogo />
        <span className="visually-hidden">{t('title')}</span>
      </Link>
      <ModeSwitch placement="bar" />
      <SloganTicker {...ticker} />
      <TopSearch games={searchEntries} names={searchNames} />
      <div className={styles.topActions}>
        {/* Phones: search sits here as an icon (the field above is hidden below 640 px). */}
        <Link
          href="/search"
          className={`${popover.trigger} ${styles.phoneSearch}`}
          aria-label={tn('search')}
          title={tn('search')}
        >
          <SearchIcon />
        </Link>
        <InviteCenter titles={tableTitles} />
        {/* Theme and language in one popover (slice 5.56). */}
        <SettingsMenu />
        <AccountMenu />
      </div>
      <PopoverCloser />
    </header>
  );
}
