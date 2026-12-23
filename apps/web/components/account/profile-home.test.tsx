import { EMPTY_PROGRESS, type ProgressSummary } from '@ayvago/shared';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { BestsSection } from './profile-bests';
import { ProfileHero } from './profile-hero';
import type { ProfileGame, SignedInAccount, SignedInProfile } from './profile-view';

// The profile's hero and personal bests (slice 5.45), rendered with fixture data.

// next-intl's navigation needs the Next runtime; a plain link renders the same markup here.
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, ...props }: { href: string } & Record<string, unknown>) => (
    <a href={href} {...props} />
  ),
}));

function render(node: ReactNode, locale: 'en' | 'tr' = 'en') {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : tr} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  );
}

const account = (isGuest: boolean): SignedInAccount => ({
  status: 'signedIn',
  uid: 'uid-1',
  isGuest,
  email: isGuest ? null : 'player@example.com',
  providers: isGuest ? [] : ['google'],
  profile: null,
  isAdmin: false,
});

const profile: SignedInProfile = {
  username: 'PixelKnight',
  isGuest: false,
  locale: 'en',
  avatarId: 'rocket-teal',
  characterId: 'explorer',
  theme: null,
  mode: null,
  createdAt: Date.parse('2026-10-14T10:00:00Z'),
  usernameChangedAt: null,
  xp: 640,
  level: 4,
  invitesOff: false,
  hideOnline: false,
  createNotice: false,
};

const summary: ProgressSummary = {
  ...EMPTY_PROGRESS,
  xp: 640,
  level: 4,
  runs: 1234,
  games: ['a', 'b', 'c'],
  playSeconds: 2 * 3600 + 5 * 60,
  achievements: { 'first-run': 1, 'runs-25': 2 },
};

describe('ProfileHero', () => {
  it('shows the character, name, level, member date and the headline numbers', () => {
    const html = render(
      <ProfileHero
        account={account(false)}
        profile={profile}
        summary={summary}
        accountMeta="player@example.com"
      />,
    );
    expect(html).toContain('data-testid="profile-name"');
    expect(html).toContain('PixelKnight');
    expect(html).toContain('/characters/explorer.png');
    expect(html).toContain('Level 4');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('Member since October 14, 2026');
    expect(html).toContain('1,234');
    expect(html).toMatch(/data-stat="games".*?<dd>3<\/dd>/);
    expect(html).toContain('2/29');
    expect(html).toContain('2 h 5 min');
    expect(html).not.toContain('data-testid="guest-callout"');
  });

  it('falls back to the avatar, waits for the summary and invites a guest to save', () => {
    const html = render(
      <ProfileHero
        account={account(true)}
        profile={{ ...profile, characterId: null, isGuest: true }}
        summary={null}
        accountMeta={null}
      />,
      'tr',
    );
    expect(html).not.toContain('/characters/');
    expect(html).toContain('Misafir');
    // Level from the profile's copy of the XP while the summary loads; numbers wait.
    expect(html).toContain('Seviye 4');
    expect(html).toMatch(/data-stat="runs".*?<dd>–<\/dd>/);
    expect(html).toContain('data-testid="guest-callout"');
    expect(html).toContain('href="#account"');
  });
});

const game = (index: number): ProfileGame => ({
  slug: `game-${index}`,
  gameId: `game${index}`,
  title: `Game ${index}`,
  category: 'arcade',
  scoreFormat: index === 0 ? 'time' : 'number',
  scoreLabel: index === 0 ? 'Time' : 'Score',
  tableSize: null,
  card: index === 1 ? 'https://games.example/card.webp' : null,
  card2x: null,
  cover: null,
});

describe('BestsSection', () => {
  it('shows the first six with art, formatted scores and links, then "Show all"', () => {
    const bests = Array.from({ length: 9 }, (_, i) => ({ game: game(i), score: 83_456 + i }));
    const html = render(<BestsSection bests={bests} />);
    expect(html).toContain('id="bests"');
    expect(html).toContain('9 games');
    expect(html.match(/href="\/games\/game-/g)).toHaveLength(6);
    expect(html).toContain('1:23.456');
    expect(html).toContain('83,457');
    expect(html).toContain('https://games.example/card.webp');
    expect(html).toContain('Show all (9)');
    expect(html).toContain('aria-expanded="false"');
  });

  it('invites to play when there is no best yet', () => {
    const html = render(<BestsSection bests={[]} />, 'tr');
    expect(html).toContain('data-testid="bests-empty"');
    expect(html).toContain('Henüz kişisel rekorun yok');
    expect(html).toContain('Oyun bul');
    expect(html).not.toContain('aria-expanded');
  });
});
