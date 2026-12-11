import { describe, expect, it } from 'vitest';
import {
  gameCategories,
  localizedAssetMap,
  parseGameManifest,
  pickLocalized,
  resolveAssetUrl,
  scoreSubmitMode,
  scoringSchema,
  type GameManifestInput,
} from './manifest';

const orbSurge: GameManifestInput = {
  id: 'orbsurge',
  title: { tr: 'Orb Surge', en: 'Orb Surge' },
  description: { en: 'Pop the neon orbs.', tr: 'Neon küreleri patlat.' },
  category: 'arcade',
  tags: ['arcade', 'reflex'],
  entry: 'https://orb-surge.vercel.app/',
  orientation: 'any',
  input: ['touch', 'mouse', 'keyboard'],
  players: { min: 1, max: 1 },
  scoring: {
    metric: 'points',
    order: 'desc',
    format: 'number',
    label: { tr: 'Puan', en: 'Score' },
    minDurationMs: 5000,
    maxPerSecond: 250,
    maxScore: 1_000_000,
  },
  ads: { rewarded: ['continue', 'double_reward'], interstitial: ['game_over'] },
  ageRating: '3+',
  sdkVersion: 2,
  assets: { icon: '/ayvago/icon-512.png', cover: '/ayvago/cover-1920x1080.jpg' },
  version: '1.3.0',
};

function issuePaths(input: unknown): string[] {
  const result = parseGameManifest(input);
  return result.ok ? [] : result.issues.map((i) => i.path);
}

describe('parseGameManifest', () => {
  it('accepts a valid manifest and applies defaults', () => {
    const result = parseGameManifest(orbSurge);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.manifest.scoring.accumulate).toBe(false);
    expect(result.manifest.testHooks).toBe(false);
  });

  it('defaults ads to empty placement lists', () => {
    const { ads: _ads, ...rest } = orbSurge;
    const result = parseGameManifest(rest);
    expect(result.ok && result.manifest.ads).toEqual({ rewarded: [], interstitial: [] });
  });

  it('rejects ids with hyphens or uppercase letters', () => {
    expect(issuePaths({ ...orbSurge, id: 'orb-surge' })).toContain('id');
    expect(issuePaths({ ...orbSurge, id: 'OrbSurge' })).toContain('id');
  });

  it('rejects plain http entries except localhost', () => {
    expect(issuePaths({ ...orbSurge, entry: 'http://orb-surge.vercel.app/' })).toContain('entry');
    expect(parseGameManifest({ ...orbSurge, entry: 'http://localhost:5173/' }).ok).toBe(true);
  });

  it('rejects players.max below players.min', () => {
    expect(issuePaths({ ...orbSurge, players: { min: 2, max: 1 } })).toContain('players.max');
  });

  it('rejects accumulating time scores', () => {
    const scoring = { ...orbSurge.scoring, format: 'time', accumulate: true };
    expect(issuePaths({ ...orbSurge, scoring })).toContain('scoring.accumulate');
  });

  it('defaults the score submit mode to end', () => {
    const result = parseGameManifest(orbSurge);
    expect(result.ok && result.manifest.scoring.submit).toBe('end');
    expect(scoreSubmitMode(orbSurge.scoring)).toBe('end');
  });

  it('accepts progress scores for endless games (docs/adr/0036-progress-scores.md)', () => {
    const scoring = { ...orbSurge.scoring, submit: 'progress' as const };
    const result = parseGameManifest({ ...orbSurge, scoring });
    expect(result.ok && result.manifest.scoring.submit).toBe('progress');
    expect(scoreSubmitMode(scoring)).toBe('progress');
    // The scoring object the studio emits for such a game parses on its own too.
    expect(scoringSchema.parse(scoring).submit).toBe('progress');
  });

  it('rejects unknown submit modes and progress scores that accumulate or rank low to high', () => {
    expect(issuePaths({ ...orbSurge, scoring: { ...orbSurge.scoring, submit: 'live' } })).toContain(
      'scoring.submit',
    );
    const progress = { ...orbSurge.scoring, submit: 'progress' };
    expect(issuePaths({ ...orbSurge, scoring: { ...progress, accumulate: true } })).toContain(
      'scoring.submit',
    );
    expect(issuePaths({ ...orbSurge, scoring: { ...progress, order: 'asc' } })).toContain(
      'scoring.submit',
    );
    // An end game may still rank low to high (a fastest time).
    expect(
      parseGameManifest({ ...orbSurge, scoring: { ...orbSurge.scoring, order: 'asc' } }).ok,
    ).toBe(true);
  });

  it('rejects unknown keys so typos are caught', () => {
    expect(issuePaths({ ...orbSurge, catgory: 'puzzle' })).toContain('(root)');
  });

  it('accepts extra categories only together with the primary one', () => {
    expect(parseGameManifest({ ...orbSurge, categories: ['arcade', 'action'] }).ok).toBe(true);
    expect(issuePaths({ ...orbSurge, categories: ['action', 'retro'] })).toContain('categories');
    expect(issuePaths({ ...orbSurge, categories: ['shooter'] })).toContain('categories.0');
  });

  it('accepts an optional screenshot asset', () => {
    const assets = { ...orbSurge.assets, screenshot: '/ayvago/screenshot.jpg' };
    expect(parseGameManifest({ ...orbSurge, assets }).ok).toBe(true);
    expect(
      issuePaths({ ...orbSurge, assets: { ...assets, screenshot: 'ftp://x/y.jpg' } }),
    ).toContain('assets.screenshot');
  });

  it('accepts optional card art at 1x and 2x', () => {
    const card = '/ayvago/card-640x360.webp';
    const card2x = 'https://cdn.example.com/orb-surge/card-1280x720.webp';
    const result = parseGameManifest({ ...orbSurge, assets: { ...orbSurge.assets, card, card2x } });
    expect(result.ok && result.manifest.assets).toMatchObject({ card, card2x });
    // Both stay optional: the cover alone is still a valid manifest.
    expect(parseGameManifest({ ...orbSurge, assets: { ...orbSurge.assets, card } }).ok).toBe(true);
    // card2x without card is valid; the platform ignores it.
    expect(parseGameManifest({ ...orbSurge, assets: { ...orbSurge.assets, card2x } }).ok).toBe(
      true,
    );
  });

  it('rejects card art refs that are not paths or https URLs', () => {
    const assets = orbSurge.assets;
    expect(issuePaths({ ...orbSurge, assets: { ...assets, card: 'card.webp' } })).toContain(
      'assets.card',
    );
    expect(
      issuePaths({ ...orbSurge, assets: { ...assets, card: 'http://example.com/card.webp' } }),
    ).toContain('assets.card');
    expect(
      issuePaths({ ...orbSurge, assets: { ...assets, card2x: 'javascript:alert(1)' } }),
    ).toContain('assets.card2x');
    expect(issuePaths({ ...orbSurge, assets: { ...assets, card: '' } })).toContain('assets.card');
  });

  it('accepts card art as a single ref or as a map per locale', () => {
    const card = { en: '/ayvago/card-640x360.webp', tr: '/ayvago/card-tr-640x360.webp' };
    const card2x = {
      en: 'https://cdn.example.com/orb-surge/card-1280x720.webp',
      tr: 'https://cdn.example.com/orb-surge/card-tr-1280x720.webp',
    };
    const result = parseGameManifest({ ...orbSurge, assets: { ...orbSurge.assets, card, card2x } });
    expect(result.ok && result.manifest.assets).toMatchObject({ card, card2x });
    // English alone, and the two shapes mixed, are valid too.
    const enOnly = { ...orbSurge.assets, card: { en: card.en }, card2x: card2x.en };
    expect(parseGameManifest({ ...orbSurge, assets: enOnly }).ok).toBe(true);
    // A map of card2x without card stays valid; the platform ignores it.
    const lone = { ...orbSurge.assets, card2x };
    expect(parseGameManifest({ ...orbSurge, assets: lone }).ok).toBe(true);
  });

  it('rejects card maps without English, with unknown locales or with bad refs', () => {
    const assets = orbSurge.assets;
    const paths = (card: unknown, field: 'card' | 'card2x' = 'card') =>
      issuePaths({ ...orbSurge, assets: { ...assets, [field]: card } });
    expect(paths({ tr: '/card-tr.webp' })).toContain('assets.card');
    expect(paths({ en: '/card.webp', de: '/card-de.webp' })).toContain('assets.card');
    expect(paths({ en: 'http://example.com/card.webp' })).toContain('assets.card.en');
    expect(paths({ en: '/card.webp', tr: 'card-tr.webp' })).toContain('assets.card.tr');
    expect(paths({ en: '/card.webp', tr: '' })).toContain('assets.card.tr');
    expect(paths({})).toContain('assets.card');
    expect(paths(['/card.webp'])).toContain('assets.card');
    expect(paths({ en: '/card.webp', tr: 'javascript:alert(1)' }, 'card2x')).toContain(
      'assets.card2x.tr',
    );
  });

  it('reads a single card ref as the English one', () => {
    expect(localizedAssetMap('/card.webp')).toEqual({ en: '/card.webp' });
    const map = { en: '/card.webp', tr: '/card-tr.webp' };
    expect(localizedAssetMap(map)).toBe(map);
  });

  it('accepts the studio arcade entry shape with a card per locale', () => {
    // The shape the studio's generated arcade-catalog.ts will give every arcade game's cards.
    const slug = 'mud-rally';
    const manifest: GameManifestInput = {
      ...orbSurge,
      id: 'mudrally',
      entry: `https://ayvago-games-nine.vercel.app/games/${slug}/`,
      orientation: 'landscape',
      assets: {
        icon: `/games/${slug}/ayvago/icon-512.png`,
        cover: `/games/${slug}/ayvago/cover-1920x1080.jpg`,
        screenshot: `/games/${slug}/ayvago/screenshot.jpg`,
        card: {
          en: `/games/${slug}/ayvago/card-640x360.webp`,
          tr: `/games/${slug}/ayvago/card-tr-640x360.webp`,
        },
        card2x: {
          en: `/games/${slug}/ayvago/card-1280x720.webp`,
          tr: `/games/${slug}/ayvago/card-tr-1280x720.webp`,
        },
        logo: { en: `/games/${slug}/ayvago/logo-en.png`, tr: `/games/${slug}/ayvago/logo-tr.png` },
      },
    };
    const result = parseGameManifest(manifest);
    expect(result.ok).toBe(true);
    if (!result.ok || !result.manifest.assets.card) return;
    const card = localizedAssetMap(result.manifest.assets.card);
    expect(resolveAssetUrl(result.manifest, pickLocalized(card, 'tr'))).toBe(
      'https://ayvago-games-nine.vercel.app/games/mud-rally/ayvago/card-tr-640x360.webp',
    );
  });

  it('accepts an optional localized logo with English required', () => {
    const logo = { en: '/ayvago/logo-en.png', tr: 'https://cdn.example.com/orb-surge/logo-tr.png' };
    const result = parseGameManifest({ ...orbSurge, assets: { ...orbSurge.assets, logo } });
    expect(result.ok && result.manifest.assets.logo).toEqual(logo);
    // English alone is enough; other locales fall back to it.
    const enOnly = { ...orbSurge.assets, logo: { en: logo.en } };
    expect(parseGameManifest({ ...orbSurge, assets: enOnly }).ok).toBe(true);
    // Without a logo the manifest stays valid.
    const plain = parseGameManifest(orbSurge);
    expect(plain.ok && plain.manifest.assets.logo).toBeUndefined();
  });

  it('rejects a logo without English, with unknown locales or with bad refs', () => {
    const assets = orbSurge.assets;
    expect(
      issuePaths({ ...orbSurge, assets: { ...assets, logo: { tr: '/logo-tr.png' } } }),
    ).toContain('assets.logo.en');
    expect(
      issuePaths({
        ...orbSurge,
        assets: { ...assets, logo: { en: '/logo.png', de: '/logo.png' } },
      }),
    ).toContain('assets.logo');
    expect(issuePaths({ ...orbSurge, assets: { ...assets, logo: '/logo.png' } })).toContain(
      'assets.logo',
    );
    expect(
      issuePaths({ ...orbSurge, assets: { ...assets, logo: { en: 'http://example.com/l.png' } } }),
    ).toContain('assets.logo.en');
    expect(
      issuePaths({ ...orbSurge, assets: { ...assets, logo: { en: '/l.png', tr: 'logo.png' } } }),
    ).toContain('assets.logo.tr');
  });

  it('accepts the studio arcade entry shape with a logo per locale', () => {
    // The shape the studio's generated arcade-catalog.ts adds to every arcade game's assets.
    const slug = 'alien-invaders';
    const manifest: GameManifestInput = {
      ...orbSurge,
      id: 'alieninvaders',
      entry: `https://ayvago-games-nine.vercel.app/games/${slug}/`,
      assets: {
        icon: `/games/${slug}/ayvago/icon-512.png`,
        cover: `/games/${slug}/ayvago/cover-1920x1080.jpg`,
        screenshot: `/games/${slug}/ayvago/screenshot.jpg`,
        card: `/games/${slug}/ayvago/card-640x360.webp`,
        card2x: `/games/${slug}/ayvago/card-1280x720.webp`,
        logo: { en: `/games/${slug}/ayvago/logo-en.png`, tr: `/games/${slug}/ayvago/logo-tr.png` },
      },
    };
    const result = parseGameManifest(manifest);
    expect(result.ok).toBe(true);
    if (!result.ok || !result.manifest.assets.logo) return;
    expect(resolveAssetUrl(result.manifest, pickLocalized(result.manifest.assets.logo, 'tr'))).toBe(
      'https://ayvago-games-nine.vercel.app/games/alien-invaders/ayvago/logo-tr.png',
    );
  });

  it('accepts optional portrait card art at 1x and 2x, as a single ref or a map', () => {
    // Slice 5.35: adaptive games' portrait cards (360×640 and 720×1280 WebP), shown on phones.
    const cardPortrait = '/ayvago/card-portrait-360x640.webp';
    const cardPortrait2x = {
      en: 'https://cdn.example.com/orb-surge/card-portrait-720x1280.webp',
      tr: '/ayvago/card-portrait-tr-720x1280.webp',
    };
    const assets = { ...orbSurge.assets, cardPortrait, cardPortrait2x };
    const result = parseGameManifest({ ...orbSurge, assets });
    expect(result.ok && result.manifest.assets).toMatchObject({ cardPortrait, cardPortrait2x });
    // Optional, independent of `card`, and a lone 2x copy is valid (the platform ignores it).
    expect(
      parseGameManifest({ ...orbSurge, assets: { ...orbSurge.assets, cardPortrait } }).ok,
    ).toBe(true);
    const lone = { ...orbSurge.assets, cardPortrait2x };
    expect(parseGameManifest({ ...orbSurge, assets: lone }).ok).toBe(true);
  });

  it('rejects portrait card refs and maps like card ones', () => {
    const assets = orbSurge.assets;
    const paths = (ref: unknown, field: 'cardPortrait' | 'cardPortrait2x' = 'cardPortrait') =>
      issuePaths({ ...orbSurge, assets: { ...assets, [field]: ref } });
    expect(paths('card-portrait.webp')).toContain('assets.cardPortrait');
    expect(paths('http://example.com/card-portrait.webp')).toContain('assets.cardPortrait');
    expect(paths('')).toContain('assets.cardPortrait');
    expect(paths({ tr: '/card-portrait-tr.webp' })).toContain('assets.cardPortrait');
    expect(paths({ en: '/p.webp', de: '/p-de.webp' })).toContain('assets.cardPortrait');
    expect(paths({ en: '/p.webp', tr: 'p-tr.webp' })).toContain('assets.cardPortrait.tr');
    expect(paths({})).toContain('assets.cardPortrait');
    expect(paths(['/p.webp'])).toContain('assets.cardPortrait');
    expect(paths('javascript:alert(1)', 'cardPortrait2x')).toContain('assets.cardPortrait2x');
    // A typo is an unknown key in the strict assets object.
    expect(issuePaths({ ...orbSurge, assets: { ...assets, portraitCard: '/p.webp' } })).toContain(
      'assets',
    );
  });

  it('accepts the studio arcade entry shape with portrait cards per locale', () => {
    // The shape the studio's generated arcade-catalog.ts is expected to give adaptive games.
    const slug = 'relic-ruins';
    const manifest: GameManifestInput = {
      ...orbSurge,
      id: 'relicruins',
      entry: `https://ayvago-games-nine.vercel.app/games/${slug}/`,
      orientation: 'any',
      assets: {
        icon: `/games/${slug}/ayvago/icon-512.png`,
        cover: `/games/${slug}/ayvago/cover-1920x1080.jpg`,
        card: `/games/${slug}/ayvago/card-640x360.webp`,
        cardPortrait: {
          en: `/games/${slug}/ayvago/card-portrait-360x640.webp`,
          tr: `/games/${slug}/ayvago/card-portrait-tr-360x640.webp`,
        },
        cardPortrait2x: {
          en: `/games/${slug}/ayvago/card-portrait-720x1280.webp`,
          tr: `/games/${slug}/ayvago/card-portrait-tr-720x1280.webp`,
        },
      },
    };
    const result = parseGameManifest(manifest);
    expect(result.ok).toBe(true);
    if (!result.ok || !result.manifest.assets.cardPortrait) return;
    const card = localizedAssetMap(result.manifest.assets.cardPortrait);
    expect(resolveAssetUrl(result.manifest, pickLocalized(card, 'tr'))).toBe(
      'https://ayvago-games-nine.vercel.app/games/relic-ruins/ayvago/card-portrait-tr-360x640.webp',
    );
  });

  it('rejects non-snake_case ad placements', () => {
    const ads = { rewarded: ['Double Reward'], interstitial: [] };
    expect(issuePaths({ ...orbSurge, ads })).toContain('ads.rewarded.0');
  });
});

describe('gameCategories', () => {
  it('lists the primary category first, then the others once', () => {
    expect(gameCategories({ category: 'puzzle' })).toEqual(['puzzle']);
    expect(
      gameCategories({ category: 'puzzle', categories: ['casual', 'puzzle', 'retro'] }),
    ).toEqual(['puzzle', 'casual', 'retro']);
  });
});

describe('localized text', () => {
  it('requires English', () => {
    expect(issuePaths({ ...orbSurge, title: { tr: 'Orb Surge' } })).toContain('title.en');
  });

  it('rejects unsupported locales', () => {
    expect(issuePaths({ ...orbSurge, title: { en: 'Orb Surge', de: 'Orb Surge' } })).toContain(
      'title',
    );
  });

  it('falls back to English when a locale is missing', () => {
    expect(pickLocalized({ en: 'Score' }, 'tr')).toBe('Score');
    expect(pickLocalized({ en: 'Score', tr: 'Puan' }, 'tr')).toBe('Puan');
  });
});

describe('resolveAssetUrl', () => {
  it('resolves relative asset paths against the entry origin', () => {
    expect(resolveAssetUrl(orbSurge, '/ayvago/icon-512.png')).toBe(
      'https://orb-surge.vercel.app/ayvago/icon-512.png',
    );
  });
});

describe('mode boards (slice 5.62)', () => {
  const boards = [
    { id: 'campaign', title: { en: 'Campaign', tr: 'Sefer' } },
    { id: 'last-stand', title: { en: 'Last Stand' } },
  ];

  it('accepts two to four boards with localized titles', () => {
    const result = parseGameManifest({ ...orbSurge, boards });
    expect(result.ok && result.manifest.boards).toEqual(boards);
    const four = [...boards, { id: 'a', title: { en: 'A' } }, { id: 'b', title: { en: 'B' } }];
    expect(parseGameManifest({ ...orbSurge, boards: four }).ok).toBe(true);
  });

  it('leaves games without boards as they are', () => {
    const result = parseGameManifest(orbSurge);
    expect(result.ok && 'boards' in result.manifest).toBe(false);
  });

  it('refuses one board, more than four, duplicates and bad ids', () => {
    expect(issuePaths({ ...orbSurge, boards: boards.slice(0, 1) })).toContain('boards');
    const five = Array.from({ length: 5 }, (_, i) => ({ id: `m${i}`, title: { en: 'M' } }));
    expect(issuePaths({ ...orbSurge, boards: five })).toContain('boards');
    expect(issuePaths({ ...orbSurge, boards: [boards[0], boards[0]] })).toContain('boards');
    for (const id of ['Last-Stand', 'last_stand', '', 'a'.repeat(25)]) {
      expect(issuePaths({ ...orbSurge, boards: [boards[0], { ...boards[1], id }] })).toContain(
        'boards.1.id',
      );
    }
    expect(
      issuePaths({ ...orbSurge, boards: [boards[0], { id: 'x', title: { tr: 'Yalnız' } }] }),
    ).toContain('boards.1.title.en');
  });
});
