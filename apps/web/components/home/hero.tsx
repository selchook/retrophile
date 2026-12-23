'use client';

// The landing page's first screen (slice 5.74, ADR 0037): Play and Create over a turntable of game
// characters, with a wall of game cards streaming behind them.
//
// What loads when: the server renders the text, the buttons and the first character's still. The
// wall's cards and the front character's moving picture come after the page has settled; the moving
// picture only for the character in front, and neither with data saving on. With reduced motion
// nothing moves by itself: the wall stands still and the characters change when picked.
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from '@/i18n/navigation';
import { castLoop, castPlace, castStill, WALL_ROWS, type HomeWorld } from '@/lib/home/worlds';
import { useRecent } from '@/lib/library';
import { PauseIcon, PlayIcon } from '../icons';
import { useMotionAllowed, usePageSettled } from './use-motion';
import styles from './hero.module.css';

export type HeroWorld = HomeWorld & { title: string; logo: string | null };
/** A game the player may continue: slug, title, card. */
export type ResumeGame = { slug: string; title: string; card: string | null };

/** Time each character stays in front. */
const TURN_MS = 6500;
/** A horizontal swipe at least this long (px) turns the table. */
const SWIPE_PX = 48;

export function HomeHero({
  worlds,
  wall,
  games,
  count,
}: {
  worlds: HeroWorld[];
  /** Card art for the wall, most popular first. */
  wall: string[];
  games: ResumeGame[];
  count: number;
}) {
  const t = useTranslations('landing');
  const heroRef = useRef<HTMLElement>(null);
  const swipe = useRef<number | null>(null);
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [loops, setLoops] = useState<ReadonlySet<string>>(new Set());
  const allowed = useMotionAllowed();
  const settled = usePageSettled();
  const moving = allowed && !paused;
  const running = moving && visible;
  const total = worlds.length;
  const current = worlds[front];
  const frontCast = current?.cast;

  // Nothing runs while the hero is scrolled away or the tab is hidden.
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let onScreen = true;
    const update = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      update();
    });
    observer.observe(hero);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    if (!running || total < 2) return;
    const timer = window.setTimeout(() => setFront((i) => (i + 1) % total), TURN_MS);
    return () => window.clearTimeout(timer);
  }, [running, front, total]);

  // The front character's moving picture: fetched and decoded first, then swapped in.
  useEffect(() => {
    if (!settled || !running || !frontCast || loops.has(frontCast)) return;
    let live = true;
    const image = new Image();
    image.src = castLoop(frontCast);
    image
      .decode()
      .then(() => {
        if (live) setLoops((known) => new Set(known).add(frontCast));
      })
      .catch(() => {
        // The still stays.
      });
    return () => {
      live = false;
    };
  }, [settled, running, frontCast, loops]);

  const turn = (by: number) => {
    if (total > 0) setFront((i) => (i + by + total) % total);
  };

  return (
    <section
      ref={heroRef}
      className={styles.hero}
      aria-label={t('heroLabel')}
      data-still={running ? undefined : ''}
      data-testid="home-hero"
      onTouchStart={(event) => {
        swipe.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = swipe.current;
        const end = event.changedTouches[0]?.clientX;
        swipe.current = null;
        if (start === null || end === undefined || Math.abs(end - start) < SWIPE_PX) return;
        turn(end < start ? 1 : -1);
      }}
    >
      {worlds.map((world, index) => (
        <div
          key={world.slug}
          className={styles.sky}
          data-on={index === front ? '' : undefined}
          style={{ '--sky': world.sky, '--deep': world.deep } as CSSProperties}
        />
      ))}
      {settled && allowed ? <CardWall cards={wall} /> : null}
      {worlds.map((world, index) => (
        <div
          key={world.slug}
          className={styles.shade}
          data-on={index === front ? '' : undefined}
          style={{ '--sky': world.sky, '--deep': world.deep } as CSSProperties}
        />
      ))}

      <div className={styles.disc} />
      {/* Decorative: the picker below names the games and does the same with the keyboard. */}
      <div className={styles.cast} aria-hidden="true">
        {worlds.map((world, index) => {
          const place = castPlace(index, front, total);
          const loop = place === 0 && moving && loops.has(world.cast);
          return (
            <div
              key={world.slug}
              className={styles.character}
              data-place={place}
              onClick={place === 0 ? undefined : () => setFront(index)}
            >
              <img
                src={loop ? castLoop(world.cast) : castStill(world.cast)}
                alt=""
                height={480}
                decoding="async"
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'low'}
              />
            </div>
          );
        })}
      </div>
      {current ? (
        <Link
          href={`/games/${current.slug}`}
          className={styles.badge}
          aria-label={t('openGame', { title: current.title })}
        >
          {current.logo ? (
            <img key={current.slug} src={current.logo} alt="" draggable={false} />
          ) : (
            <span key={current.slug}>{current.title}</span>
          )}
        </Link>
      ) : null}

      <div className={styles.say}>
        <h1 className={styles.title}>{t('title', { count })}</h1>
        <Resume games={games} intro={t('intro')} label={t('resume')} />
        <div className={styles.actions}>
          <Link href="/play" className={styles.play} data-action="play">
            <Wheel />
            {t('play')}
          </Link>
          <button type="button" className={styles.create} aria-disabled="true" data-action="create">
            {t('create')} <span className={styles.soon}>{t('soon')}</span>
          </button>
        </div>
      </div>

      {total > 1 ? (
        <div
          className={styles.picker}
          role="group"
          aria-label={t('pickerLabel')}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') turn(1);
            else if (event.key === 'ArrowLeft') turn(-1);
          }}
        >
          {worlds.map((world, index) => (
            <button
              key={world.slug}
              type="button"
              className={styles.face}
              aria-label={world.title}
              aria-current={index === front ? 'true' : undefined}
              onClick={() => setFront(index)}
            >
              <span
                style={{
                  backgroundImage: `url(${castStill(world.cast)})`,
                  backgroundSize: `${world.face.size} auto`,
                  backgroundPosition: world.face.position,
                }}
              />
            </button>
          ))}
          {/* Not offered when the system or the data saver already keeps the page still. */}
          {allowed ? (
            <button
              type="button"
              className={styles.pause}
              aria-label={paused ? t('resumeMotion') : t('pauseMotion')}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <PlayIcon size={20} /> : <PauseIcon size={20} />}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** Rows of game cards that stream in turn to the left and to the right. */
function CardWall({ cards }: { cards: string[] }) {
  if (cards.length < WALL_ROWS) return null;
  return (
    <div className={styles.wall} aria-hidden="true">
      {Array.from({ length: WALL_ROWS }, (_, row) => {
        const own = cards.filter((_, index) => index % WALL_ROWS === row);
        // Four copies: the row moves by two of them and starts over unseen.
        const copies = [...own, ...own, ...own, ...own];
        return (
          <div key={row} className={styles.row} style={{ '--row': row } as CSSProperties}>
            {copies.map((card, index) => (
              <img key={index} src={card} alt="" width={640} height={360} decoding="async" />
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** Returning players skip the menu: their last game, one tap away. Others read the intro. */
function Resume({ games, intro, label }: { games: ResumeGame[]; intro: string; label: string }) {
  const recent = useRecent();
  const bySlug = new Map(games.map((game) => [game.slug, game]));
  const last = recent.map((entry) => bySlug.get(entry.slug)).find((game) => game !== undefined);
  return (
    <>
      <p className={styles.intro} data-returning={last ? '' : undefined}>
        {intro}
      </p>
      <div className={styles.resumeSlot} data-empty={last ? undefined : ''}>
        {last ? (
          <Link href={`/games/${last.slug}`} className={styles.resume} data-action="resume">
            {last.card ? <img src={last.card} alt="" width={640} height={360} /> : null}
            <span>
              <strong>{label}</strong>
              {last.title}
            </span>
          </Link>
        ) : null}
      </div>
    </>
  );
}

/** The "o" of the Ayvago logo; it spins a little when Play is hovered. */
function Wheel() {
  return (
    <svg viewBox="-50 -50 100 100" className={styles.wheel} aria-hidden="true">
      <circle r="42" fill="none" stroke="currentColor" strokeWidth="15" />
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cy="-19" rx="5.4" ry="8.6" transform={`rotate(${angle})`} />
      ))}
    </svg>
  );
}
