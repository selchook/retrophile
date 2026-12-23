import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountState } from '@/lib/account/store';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { AccountMenu, AccountPanel } from './account-menu';

// The account menu's trigger and open panel (slice 5.56), rendered to static markup.

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, ...props }: { href: string } & Record<string, unknown>) => (
    <a href={href} {...props} />
  ),
  usePathname: () => '/',
  useRouter: () => ({ replace: () => undefined }),
}));

let current: AccountState = { status: 'loading' };
vi.mock('@/lib/account/store', async (original) => ({
  ...(await original<typeof import('@/lib/account/store')>()),
  useAccount: () => current,
}));

function render(node: ReactNode, locale: 'en' | 'tr' = 'en') {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : tr} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  );
}

type SignedIn = Extract<AccountState, { status: 'signedIn' }>;

function account(kind: 'guest' | 'registered' | 'admin'): SignedIn {
  const isGuest = kind === 'guest';
  return {
    status: 'signedIn',
    uid: `uid-${kind}`,
    isGuest,
    email: isGuest ? null : 'player@example.com',
    providers: isGuest ? [] : ['google'],
    isAdmin: kind === 'admin',
    profile: {
      username: isGuest ? 'SwiftFox4821' : 'PixelKnight',
      isGuest,
      locale: 'en',
      avatarId: null,
      characterId: null,
      theme: null,
      mode: null,
      createdAt: null,
      usernameChangedAt: null,
      xp: 640,
      level: 4,
      invitesOff: false,
      hideOnline: false,
      createNotice: false,
    },
  };
}

const rows = (html: string) => [...html.matchAll(/data-menu-row="([a-zA-Z]+)"/g)].map((m) => m[1]);

describe('AccountPanel', () => {
  it('gives a registered player the header card, the rows and Sign out last', () => {
    const html = render(<AccountPanel account={account('registered')} />);
    expect(html).toContain('data-account-panel="registered"');
    expect(html).toContain('data-testid="account-name"');
    expect(html).toContain('PixelKnight');
    expect(html).toContain('Signed in with Google');
    expect(html).toContain('data-testid="account-level"');
    expect(html).toContain('Level 4');
    expect(html).toContain('360 XP to level 5');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="40"');
    expect(html).toContain('aria-valuemax="400"');
    expect(rows(html)).toEqual(['profile', 'badges', 'settings', 'signOut']);
    expect(html).toContain('href="/profile"');
    expect(html).toContain('href="/profile#progress"');
    expect(html).toContain('href="/profile#settings"');
    expect(html).not.toContain('href="/admin"');
    expect(html).toContain('<nav aria-label="Account menu"');
    // Sign out is a real button, not a link.
    expect(html).toMatch(/<button type="button"[^>]*data-menu-row="signOut"/);
  });

  it('adds the admin panel for admins, before Sign out', () => {
    const html = render(<AccountPanel account={account('admin')} />);
    expect(rows(html)).toEqual(['profile', 'badges', 'settings', 'admin', 'signOut']);
    expect(html).toContain('href="/admin"');
    expect(html).toContain('Admin panel');
  });

  it('shows a guest the Guest badge and the save card, with no Sign out', () => {
    const html = render(<AccountPanel account={account('guest')} />);
    expect(html).toContain('data-account-panel="guest"');
    expect(html).toContain('Guest');
    expect(html).toContain('Save your progress');
    expect(rows(html)).toEqual(['profile', 'badges', 'settings']);
    expect(html).not.toContain('Sign out');
  });

  it('is in Turkish on /tr', () => {
    const html = render(<AccountPanel account={account('admin')} />, 'tr');
    expect(html).toContain('Seviye 4');
    expect(html).toContain('Profil');
    expect(html).toContain('Rozetler');
    expect(html).toContain('Ayarlar');
    expect(html).toContain('Yönetim paneli');
    expect(html).toContain('Çıkış yap');
    expect(html).toContain('aria-label="Hesap menüsü"');
  });
});

describe('AccountMenu trigger', () => {
  beforeEach(() => {
    current = { status: 'loading' };
  });

  it('signed in: the avatar, the name, the level ring and a chevron', () => {
    current = account('registered');
    const html = render(<AccountMenu />);
    expect(html).toContain('data-account="registered"');
    expect(html).toContain('data-popover');
    expect(html).toContain('aria-label="Account, Level 4: 360 XP to level 5"');
    expect(html).toContain('data-testid="level-chip"');
    expect(html.match(/PixelKnight/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('signed out: a Sign in pill that opens the sign-in panel', () => {
    current = { status: 'signedOut' };
    const html = render(<AccountMenu />);
    expect(html).toContain('aria-label="Account"');
    expect(html).toContain('Sign in');
    expect(html).toContain('data-account-panel="signedOut"');
    expect(html).toContain('Continue with Google');
  });

  it('while loading keeps the signed-out pill footprint, hidden', () => {
    const html = render(<AccountMenu />);
    expect(html).toContain('data-testid="account-placeholder"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('Sign in');
    expect(html).not.toContain('<details');
    current = { status: 'signedOut' };
    const signedOut = render(<AccountMenu />);
    const classes = (markup: string, tag: string) =>
      markup.match(new RegExp(`<${tag} class="([^"]+)"`))?.[1];
    expect(classes(signedOut, 'summary')).toBe(
      classes(html, 'span')?.replace(/\s*\S*placeholder\S*/, ''),
    );
  });

  it('renders nothing where accounts are off', () => {
    current = { status: 'disabled' };
    expect(render(<AccountMenu />)).toBe('');
  });
});
