import { getTranslations } from 'next-intl/server';
import { CookiePreferencesLink } from '@/components/consent/cookie-preferences-link';
import { Link } from '@/i18n/navigation';
import { getLiveGameCount } from '@/lib/catalog';
import { BackToTop } from './back-to-top';
import { BrandLogo } from './brand-logo';
import { CopyrightNotice } from './copyright-notice';
import { FooterLanguages } from './footer-languages';
import { getNavItems, type NavItem } from './nav-items';
import { NavLink } from './nav-link';
import styles from './shell.module.css';

/** The `idSuffix` of the footer's lockup, so its SVG ids never clash with the top bar's. */
export const FOOTER_LOGO_ID = '-footer';

type FooterLink = {
  href: string;
  label: string;
  current?: boolean;
  /** "Cookie preferences": opens the consent settings (slice 3.6), else the privacy page. */
  cookies?: boolean;
};

function LinkGroup({
  id,
  title,
  links,
  wide,
}: {
  id: string;
  title: string;
  links: FooterLink[];
  wide?: boolean;
}) {
  return (
    <div className={styles.footerGroup} data-group={id}>
      <h2 id={`footer-${id}`} className={styles.footerHeading}>
        {title}
      </h2>
      <ul
        className={wide ? `${styles.footerList} ${styles.footerListWide}` : styles.footerList}
        aria-labelledby={`footer-${id}`}
      >
        {links.map((link) => (
          <li key={link.href}>
            {/* NavLink marks the current page; an in-page anchor (Cookie preferences) never is. */}
            {link.cookies ? (
              <CookiePreferencesLink className={styles.footerLink}>
                {link.label}
              </CookiePreferencesLink>
            ) : link.current === false ? (
              <Link href={link.href} className={styles.footerLink}>
                {link.label}
              </Link>
            ) : (
              <NavLink href={link.href} className={styles.footerLink}>
                {link.label}
              </NavLink>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const toLink = ({ href, label }: NavItem): FooterLink => ({ href, label });

// The site footer at the end of every page's content column (slice 3.5, 5.23; polished in 5.57):
// the lockup with a line about Ayvago and the language links, three link columns (Play,
// Categories, Ayvago), then the copyright line and "Back to top" under a thin rule. A server
// component; only the language links, the button and the copyright year run on the client.
export async function SiteFooter() {
  const [t, nav] = await Promise.all([getTranslations('footer'), getNavItems()]);
  // Multiplayer joins the Play column; the side menu lists it after the categories.
  const multiplayer = nav.categories.find((item) => item.href === '/multiplayer');
  const categories = nav.categories.filter((item) => item !== multiplayer);
  const [home, ...rest] = nav.primary;
  const favorites = rest.find((item) => item.href === '/favorites');
  const play = [
    home,
    ...rest.filter((item) => item !== favorites),
    ...(multiplayer ? [multiplayer] : []),
    ...(favorites ? [favorites] : []),
  ]
    .filter((item): item is NavItem => item !== undefined)
    .map(toLink);
  const ayvago: FooterLink[] = [
    { href: '/about', label: t('about') },
    { href: '/contact', label: t('contact') },
    { href: '/privacy', label: t('privacy') },
    { href: '/terms', label: t('terms') },
    { href: '/privacy#ads', label: t('cookies'), current: false, cookies: true },
  ];

  return (
    <footer className={styles.footer} data-testid="site-footer">
      <div className={styles.footerMain}>
        <div className={styles.footerBrand}>
          <Link href="/" className={styles.footerLogo}>
            <BrandLogo height={36} idSuffix={FOOTER_LOGO_ID} />
            <span className="visually-hidden">{t('homeLabel')}</span>
          </Link>
          <p className={styles.footerTagline}>{t('tagline', { count: getLiveGameCount() })}</p>
          <FooterLanguages label={t('language')} />
        </div>
        <nav className={styles.footerNav} aria-label={t('label')}>
          <LinkGroup id="play" title={t('play')} links={play} />
          {categories.length > 0 && (
            <LinkGroup
              id="categories"
              title={nav.categoriesLabel}
              links={categories.map(toLink)}
              wide
            />
          )}
          <LinkGroup id="ayvago" title={t('ayvago')} links={ayvago} />
        </nav>
      </div>
      <div className={styles.footerBottom}>
        <CopyrightNotice
          year={new Date().getUTCFullYear()}
          className={styles.copyright}
          signClassName={styles.copyrightSign}
        />
        <BackToTop label={t('backToTop')} />
      </div>
    </footer>
  );
}
