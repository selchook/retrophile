import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HOME_WORLDS } from '@/lib/home/worlds';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { ModeSwitch } from '../shell/mode-switch';
import { CreateNotice } from './create-notice';
import { HomeHero, type HeroWorld } from './hero';

// The landing page (slice 5.74): the hero as the server sends it, the Play | Create switch and the
// "tell me when it opens" button.

const state = vi.hoisted(() => ({
  account: {} as Record<string, unknown>,
  pathname: '/play',
  recent: [] as { slug: string; playedAt: number }[],
}));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, ...props }: { href: string } & Record<string, unknown>) => (
    <a href={href} {...props} />
  ),
  usePathname: () => state.pathname,
}));
vi.mock('@/lib/account/store', () => ({
  useAccount: () => state.account,
  updateProfile: vi.fn(),
}));
vi.mock('@/lib/library', () => ({ useRecent: () => state.recent }));

function render(node: ReactNode, locale: 'en' | 'tr' = 'en') {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : tr} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  );
}

const worlds: HeroWorld[] = HOME_WORLDS.map((world) => ({
  ...world,
  title: `T-${world.slug}`,
  logo: `https://x.test/${world.slug}.png`,
}));
const games = [{ slug: 'snake', title: 'Snake', card: 'https://x.test/snake.webp' }];
const hero = (locale: 'en' | 'tr' = 'en') =>
  render(
    <HomeHero worlds={worlds} wall={['https://x.test/w.webp']} games={games} count={125} />,
    locale,
  );

beforeEach(() => {
  state.recent = [];
  state.pathname = '/play';
  state.account = { status: 'signedOut' };
});

describe('HomeHero', () => {
  it('has one h1 with the live count, Play to the catalogue and Create as not open yet', () => {
    const html = hero();
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('125 free games');
    expect(hero('tr')).toContain('125 ücretsiz oyun');
    expect(html).toMatch(/<a href="\/play"[^>]*data-action="play"/);
    expect(html).toMatch(/<button[^>]*aria-disabled="true"[^>]*data-action="create"/);
  });

  it('sends stills only: no moving picture, no card wall and only the first character eager', () => {
    const html = hero();
    expect(html).not.toContain('-loop.webp');
    expect(html).not.toContain('https://x.test/w.webp');
    expect(html.match(/loading="eager"/g)).toHaveLength(1);
    expect(html).toContain('data-still=""');
  });

  it('names every character button after its game', () => {
    const html = hero();
    for (const { title } of worlds) expect(html).toContain(`aria-label="${title}"`);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
  });

  it('offers the last game that is still in the catalog, and nothing without one', () => {
    expect(hero()).not.toContain('data-action="resume"');
    state.recent = [
      { slug: 'gone', playedAt: 2 },
      { slug: 'snake', playedAt: 1 },
    ];
    expect(hero()).toMatch(/<a href="\/games\/snake"[^>]*data-action="resume"/);
  });
});

describe('ModeSwitch', () => {
  it('links Play, marks it on the catalogue only and keeps Create disabled', () => {
    expect(render(<ModeSwitch placement="bar" />)).toMatch(
      /<a href="\/play"[^>]*aria-current="page"/,
    );
    state.pathname = '/new';
    const html = render(<ModeSwitch placement="bar" />);
    expect(html).not.toContain('aria-current');
    expect(html).toMatch(/<button[^>]*aria-disabled="true"/);
  });
});

describe('CreateNotice', () => {
  const signedIn = (createNotice: boolean, isGuest = false) => ({
    status: 'signedIn',
    isGuest,
    profile: { createNotice },
  });

  it('is left out while accounts are off and asks guests to sign in', () => {
    state.account = { status: 'disabled' };
    expect(render(<CreateNotice />)).toBe('');
    for (const account of [{ status: 'signedOut' }, signedIn(false, true)]) {
      state.account = account;
      expect(render(<CreateNotice />)).toMatch(/<a href="\/profile"/);
    }
  });

  it('shows a signed-in player their choice', () => {
    state.account = signedIn(false);
    expect(render(<CreateNotice />)).toContain('aria-pressed="false"');
    state.account = signedIn(true);
    const html = render(<CreateNotice />);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain(en.landing.build.noticeOnHint);
  });
});
