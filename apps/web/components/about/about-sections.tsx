import type { GameCategory } from '@ayvago/shared';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import type { AboutStats as Stats, HeroArt } from '@/lib/about/about';
import { categoryPath } from '@/lib/catalog';
import { CategoryChips } from '../catalog/category-chips';
import { ShelfHeader } from '../catalog/shelf-header';
import {
  BoltIcon,
  CheckIcon,
  GlobeIcon,
  HeartIcon,
  JoystickIcon,
  LightbulbIcon,
  MonitorIcon,
  PaletteIcon,
  PlayIcon,
  SmileIcon,
  SparkleIcon,
  TagIcon,
  TrophyIcon,
  UserIcon,
  UsersIcon,
  ChevronRightIcon,
} from '../icons';
import { HeroCollage } from './hero-collage';
import styles from './about.module.css';

// The About page's sections (slice 5.58). Hook-based but not async, so they render as server
// components on the page and with a plain intl provider in tests.

const FACTS = [
  { key: 'free', icon: <HeartIcon size={16} /> },
  { key: 'install', icon: <BoltIcon size={16} /> },
  { key: 'languages', icon: <GlobeIcon size={16} /> },
  { key: 'devices', icon: <MonitorIcon size={16} /> },
] as const;

/** The hero: title, the intro with the live count, fact chips, the two actions and card art. */
export function AboutHero({ count, art }: { count: number; art: HeroArt[] }) {
  const t = useTranslations('about');
  return (
    <header className={styles.hero} data-art={art.length > 0 ? '' : undefined}>
      <div className={styles.heroText}>
        <h1 className={styles.heroTitle}>{t('title')}</h1>
        <p className={styles.heroIntro}>{t('intro', { count })}</p>
        <ul className={styles.facts} aria-label={t('facts.label')}>
          {FACTS.map(({ key, icon }) => (
            <li key={key} className={styles.fact}>
              <span className={styles.factIcon} aria-hidden="true">
                {icon}
              </span>
              {t(`facts.${key}`)}
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          <Link href="/play" className={styles.primary} data-action="play">
            <PlayIcon size={18} />
            {t('playNow')}
          </Link>
          <Link href="/contact" className={styles.secondary} data-action="contact">
            {t('contactUs')}
            <ChevronRightIcon size={16} />
          </Link>
        </div>
      </div>
      {art.length > 0 ? <HeroCollage art={art} /> : null}
    </header>
  );
}

const STATS = [
  { key: 'games', icon: <JoystickIcon size={22} /> },
  { key: 'categories', icon: <TagIcon size={22} /> },
  { key: 'together', icon: <UsersIcon size={22} /> },
  { key: 'characters', icon: <UserIcon size={22} /> },
] as const;

/** Numbers the catalog already knows: never a player count or anything the build cannot back. */
export function AboutStats({ stats }: { stats: Stats }) {
  const t = useTranslations('about.stats');
  return (
    <section className={styles.section} aria-labelledby="about-stats-heading">
      <h2 id="about-stats-heading" className="visually-hidden">
        {t('title')}
      </h2>
      <ul className={styles.stats}>
        {STATS.map(({ key, icon }) => (
          <li key={key} className={styles.stat} data-stat={key}>
            <span className={styles.statIcon} aria-hidden="true">
              {icon}
            </span>
            <span className={styles.statText}>
              <strong className={styles.statValue}>{stats[key]}</strong>
              <span className={styles.statLabel}>{t(key, { count: stats[key] })}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FEATURES = [
  { id: 'studio', icon: <SmileIcon size={26} />, points: ['point1', 'point2', 'point3'] },
  {
    id: 'play',
    icon: <TrophyIcon size={26} />,
    points: ['point1', 'point2', 'point3', 'point4'],
  },
  { id: 'online', icon: <UsersIcon size={26} />, points: ['point1', 'point2', 'point3'] },
  { id: 'site', icon: <PaletteIcon size={26} />, points: ['point1', 'point2', 'point3'] },
] as const;

/** What players get, as four cards: a title, a short text and checked highlights. */
export function AboutFeatures() {
  const t = useTranslations('about.features');
  return (
    <section className={styles.section} aria-labelledby="about-features-heading">
      <ShelfHeader headingId="about-features-heading" title={t('title')} icon={<SparkleIcon />} />
      <ul className={styles.features}>
        {FEATURES.map(({ id, icon, points }) => (
          <li key={id} className={styles.feature} data-feature={id}>
            <span className={styles.featureIcon} aria-hidden="true">
              {icon}
            </span>
            <h3 className={styles.featureTitle}>{t(`${id}.title`)}</h3>
            <p className={styles.featureText}>{t(`${id}.text`)}</p>
            <ul className={styles.points}>
              {points.map((point) => (
                <li key={point}>
                  <CheckIcon size={16} className={styles.check} />
                  <span>
                    {
                      // Every id/point pair above exists in the catalogs (the message test checks both).
                      t.rich(`${id}.${point}` as 'studio.point1', {
                        link: (chunks: ReactNode) => <Link href="/privacy">{chunks}</Link>,
                      })
                    }
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One chip per category with games (and Multiplayer when there are multiplayer games). */
export function AboutCategories({
  categories,
  multiplayer,
}: {
  categories: GameCategory[];
  multiplayer: boolean;
}) {
  const t = useTranslations();
  if (categories.length === 0) return null;
  return (
    <section className={styles.section} aria-labelledby="about-categories-heading">
      <ShelfHeader
        headingId="about-categories-heading"
        title={t('about.categories.title')}
        icon={<TagIcon />}
      />
      <CategoryChips
        label={t('about.categories.label')}
        categories={categories.map((category) => ({
          category,
          href: categoryPath(category),
          name: t(`categories.${category}`),
        }))}
        multiplayer={multiplayer ? { href: '/multiplayer', name: t('nav.multiplayer') } : undefined}
      />
    </section>
  );
}

/** The closing card: a bug or an idea goes to the contact page. */
export function AboutContact() {
  const t = useTranslations('about');
  return (
    <section className={styles.contact} aria-labelledby="about-contact-heading">
      <span className={styles.contactIcon} aria-hidden="true">
        <LightbulbIcon size={28} />
      </span>
      <div className={styles.contactText}>
        <h2 id="about-contact-heading" className={styles.contactTitle}>
          {t('contact.title')}
        </h2>
        <p>{t('contact.text')}</p>
      </div>
      <Link href="/contact" className={styles.primary} data-action="contact">
        {t('contactUs')}
        <ChevronRightIcon size={16} />
      </Link>
    </section>
  );
}
