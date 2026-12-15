import {
  ARCADE_GAMES,
  ARCADE_ORIGIN,
  GAME_CATEGORIES,
  PARKED_GAMES,
  localizedAssetMap,
  resolveAssetUrl,
  type SeedGame,
} from '@ayvago/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The studio repository was renamed from selchook/ayvago-games to selchook/retrophile-games.
// The synced catalog keeps the old name until the next "Sync arcade catalog" PR brings the new
// one; drop the old name here once that has merged.
const STUDIO_REPOS = ['selchook/retrophile-games', 'selchook/ayvago-games'];
const fromStudio = (game: { repo: string }) => STUDIO_REPOS.includes(game.repo);

async function loadCatalog() {
  vi.resetModules();
  return import('./index');
}

describe('seed catalog', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('parses every seed manifest', async () => {
    const { getAllGames } = await loadCatalog();
    expect(getAllGames().length).toBeGreaterThanOrEqual(10);
  });

  it('has unique slugs and manifest ids', async () => {
    const { getAllGames } = await loadCatalog();
    const games = getAllGames();
    expect(new Set(games.map((g) => g.slug)).size).toBe(games.length);
    expect(new Set(games.map((g) => g.manifest.id)).size).toBe(games.length);
  });

  it('provides Turkish text for every seed game', async () => {
    const { getAllGames } = await loadCatalog();
    for (const game of getAllGames()) {
      expect(game.manifest.title.tr, game.slug).toBeTruthy();
      expect(game.manifest.description.tr, game.slug).toBeTruthy();
    }
  });

  it('hides the fixture game unless dev games are enabled', async () => {
    let catalog = await loadCatalog();
    expect(catalog.getGameBySlug('bridge-fixture')).toBeUndefined();

    vi.stubEnv('AYVAGO_DEV_GAMES', '1');
    catalog = await loadCatalog();
    expect(catalog.getGameBySlug('bridge-fixture')?.status).toBe('live');
  });

  it('lists the progress fixture, an endless game scored on leaving (slice 5.72)', async () => {
    let catalog = await loadCatalog();
    expect(catalog.getGameBySlug('progress-fixture')).toBeUndefined();
    vi.stubEnv('AYVAGO_DEV_GAMES', '1');
    catalog = await loadCatalog();
    const game = catalog.getGameBySlug('progress-fixture');
    expect(game?.manifest.scoring.submit).toBe('progress');
    // Every other game keeps the default: its score is the one in GHA_END.
    expect(catalog.getGameBySlug('bridge-fixture')?.manifest.scoring.submit).toBe('end');
  });

  it('gives the fixture game two mode boards (slice 5.62)', async () => {
    vi.stubEnv('AYVAGO_DEV_GAMES', '1');
    const catalog = await loadCatalog();
    const boards = catalog.getGameBySlug('bridge-fixture')?.manifest.boards;
    expect(boards?.map((board) => [board.id, board.title.tr])).toEqual([
      ['classic', 'Klasik'],
      ['endless', 'Sonsuz'],
    ]);
  });

  it('applies local entry overrides only together with dev games', async () => {
    vi.stubEnv('AYVAGO_DEV_ENTRY_OVERRIDES', 'gem-match=http://localhost:4207/');
    let catalog = await loadCatalog();
    // Tests run with NODE_ENV=test, so overrides apply.
    expect(catalog.getGameBySlug('gem-match')).toMatchObject({
      status: 'live',
      manifest: { entry: 'http://localhost:4207/' },
    });

    vi.stubEnv('NODE_ENV', 'production');
    catalog = await loadCatalog();
    expect(catalog.getGameBySlug('gem-match')?.manifest.entry).toBe(
      `${ARCADE_ORIGIN}/games/gem-match/`,
    );
  });

  it('lists a game under every one of its categories', async () => {
    const { getGameBySlug, getGamesByCategory } = await loadCatalog();
    const blaster = getGameBySlug('space-blaster')!;
    expect(blaster.manifest.category).toBe('arcade');
    for (const category of blaster.manifest.categories ?? []) {
      expect(
        getGamesByCategory(category).map((g) => g.slug),
        category,
      ).toContain('space-blaster');
    }
    expect(getGamesByCategory('puzzle').map((g) => g.slug)).not.toContain('space-blaster');
  });

  it('leaves the parked imported games out of the catalog', async () => {
    const { getAllGames, getGameBySlug, getMultiplayerGames, getFeaturedGames } =
      await loadCatalog();
    for (const parked of PARKED_GAMES) {
      expect(getGameBySlug(parked.slug), parked.slug).toBeUndefined();
    }
    expect(getAllGames().every(fromStudio)).toBe(true);
    // Online two-player games come from the studio, so the list grows with every catalog sync:
    // check that the slice 4.1 games still in the studio are there (Bowling Strike and Mini Golf
    // were retired in sync #93) and that no parked Ably game is among them.
    const multiplayer = getMultiplayerGames().map((game) => game.slug);
    expect(multiplayer).toEqual(
      expect.arrayContaining([
        'air-hockey',
        'connect-four',
        'memory-match',
        'neon-pong',
        'penalty-kick',
        'reversi',
      ]),
    );
    for (const parked of PARKED_GAMES) expect(multiplayer).not.toContain(parked.slug);
    // The home spotlight falls back to three featured games when rankings are unavailable.
    expect(getFeaturedGames().length).toBeGreaterThanOrEqual(3);
  });

  it('has a game in every category (Word Hunt fills Word since slice 2.12)', async () => {
    const { getGamesByCategory } = await loadCatalog();
    for (const category of GAME_CATEGORIES) {
      expect(getGamesByCategory(category).length, category).toBeGreaterThan(0);
    }
  });

  it('lists every Ayvago Arcade game with its own entry and art', async () => {
    const { getAllGames } = await loadCatalog();
    const arcade = getAllGames().filter(fromStudio);
    expect(arcade).toHaveLength(ARCADE_GAMES.length);
    expect(arcade.length).toBeGreaterThanOrEqual(54);
    for (const game of arcade) {
      expect(game.manifest.id, game.slug).toBe(game.slug.replace(/-/g, ''));
      expect(game.manifest.entry, game.slug).toMatch(new RegExp(`/games/${game.slug}/$`));
      expect(resolveAssetUrl(game.manifest, game.manifest.assets.cover), game.slug).toBe(
        new URL(`/games/${game.slug}/ayvago/cover-1920x1080.jpg`, game.manifest.entry).toString(),
      );
      // The Arcade theme's tiles show the in-game screenshot.
      expect(game.screenshotUrl, game.slug).toBe(
        new URL(`/games/${game.slug}/ayvago/screenshot.jpg`, game.manifest.entry).toString(),
      );
    }
  });

  it('points the arcade games at a local build with AYVAGO_DEV_ARCADE_ORIGIN', async () => {
    vi.stubEnv('AYVAGO_DEV_ARCADE_ORIGIN', 'http://localhost:4173/');
    let catalog = await loadCatalog();
    expect(catalog.getGameBySlug('space-blaster')).toMatchObject({
      status: 'live',
      manifest: { entry: 'http://localhost:4173/games/space-blaster/' },
      coverUrl: 'http://localhost:4173/games/space-blaster/ayvago/cover-1920x1080.jpg',
    });

    vi.stubEnv('NODE_ENV', 'production');
    catalog = await loadCatalog();
    expect(catalog.getGameBySlug('space-blaster')?.manifest.entry).toMatch(/^https:\/\//);
  });

  it('uses the cover a live game serves from its own origin', async () => {
    vi.stubEnv('AYVAGO_DEV_GAMES', '1');
    const { getAllGames } = await loadCatalog();
    for (const game of getAllGames()) {
      if (game.slug.endsWith('-fixture') || game.status === 'coming_soon') {
        expect(game.coverUrl, game.slug).toBeNull();
      } else {
        expect(game.coverUrl, game.slug).toBe(
          resolveAssetUrl(game.manifest, game.manifest.assets.cover),
        );
      }
    }
    expect(getAllGames().filter((game) => game.coverUrl).length).toBeGreaterThanOrEqual(6);
  });

  it('plays games for more than two at tables, and two-player games only when flagged', async () => {
    const { getAllGames, getGameBySlug, getTableGames, isTableGame, tableSize } =
      await loadCatalog();
    for (const game of getAllGames()) {
      if (game.manifest.players.max > 2) expect(isTableGame(game), game.slug).toBe(true);
      if (game.manifest.players.max < 2) expect(isTableGame(game), game.slug).toBe(false);
    }
    const okey = getGameBySlug('okey')!;
    expect(isTableGame(okey)).toBe(true);
    expect(tableSize(okey)).toBe(4);
    // A real-time two-player game stays in rooms.
    expect(isTableGame(getGameBySlug('air-hockey')!)).toBe(false);
    expect(getTableGames().map((game) => game.slug)).toContain('okey');
  });

  it('seats a flagged two-player game at a two-seat table (docs/adr/0026)', async () => {
    vi.resetModules();
    vi.doMock('@ayvago/shared', async (importOriginal) => {
      const shared = await importOriginal<typeof import('@ayvago/shared')>();
      return {
        ...shared,
        SEED_GAMES: shared.SEED_GAMES.map((seed) =>
          seed.slug === 'backgammon' || seed.slug === 'neon-pong'
            ? { ...seed, tables: seed.slug === 'backgammon' }
            : seed,
        ),
      };
    });
    try {
      const { getGameBySlug, getTableGames, isTableGame, tableSize } = await import('./index');
      const tavla = getGameBySlug('backgammon')!;
      expect(tavla.tables).toBe(true);
      expect(isTableGame(tavla)).toBe(true);
      expect(tableSize(tavla)).toBe(2);
      expect(isTableGame(getGameBySlug('neon-pong')!)).toBe(false);
      expect(getTableGames().map((game) => game.slug)).toEqual(
        expect.arrayContaining(['okey', 'backgammon']),
      );
    } finally {
      vi.doUnmock('@ayvago/shared');
    }
  });

  it('never relates a game to itself', async () => {
    const { getAllGames, getRelatedGames } = await loadCatalog();
    for (const game of getAllGames()) {
      expect(getRelatedGames(game).some((g) => g.slug === game.slug)).toBe(false);
    }
  });
});

describe('resolveGameArt', () => {
  const entry = 'https://games.example.com/games/orb-surge/';
  const assets = {
    icon: '/games/orb-surge/ayvago/icon-512.png',
    cover: '/games/orb-surge/ayvago/cover-1920x1080.jpg',
  };
  const card = '/games/orb-surge/ayvago/card-640x360.webp';
  const card2x = '/games/orb-surge/ayvago/card-1280x720.webp';

  it('resolves the card art like the cover', async () => {
    const { resolveGameArt } = await loadCatalog();
    expect(resolveGameArt({ entry, assets: { ...assets, card, card2x } }, true)).toEqual({
      coverUrl: 'https://games.example.com/games/orb-surge/ayvago/cover-1920x1080.jpg',
      screenshotUrl: null,
      // A single ref is the English card, the fallback of every locale.
      cardUrl: { en: 'https://games.example.com/games/orb-surge/ayvago/card-640x360.webp' },
      card2xUrl: { en: 'https://games.example.com/games/orb-surge/ayvago/card-1280x720.webp' },
      cardPortraitUrl: null,
      cardPortrait2xUrl: null,
      logoUrl: null,
    });
    // Absolute https refs stay where they point.
    const cdn = 'https://cdn.example.com/card.webp';
    expect(resolveGameArt({ entry, assets: { ...assets, card: cdn } }, true).cardUrl).toEqual({
      en: cdn,
    });
  });

  it('resolves a card per locale like a single card', async () => {
    const { resolveGameArt } = await loadCatalog();
    const cards = {
      card: { en: card, tr: '/games/orb-surge/ayvago/card-tr-640x360.webp' },
      card2x: { en: card2x, tr: 'https://cdn.example.com/card-tr-1280x720.webp' },
    };
    expect(resolveGameArt({ entry, assets: { ...assets, ...cards } }, true)).toMatchObject({
      cardUrl: {
        en: 'https://games.example.com/games/orb-surge/ayvago/card-640x360.webp',
        tr: 'https://games.example.com/games/orb-surge/ayvago/card-tr-640x360.webp',
      },
      card2xUrl: {
        en: 'https://games.example.com/games/orb-surge/ayvago/card-1280x720.webp',
        tr: 'https://cdn.example.com/card-tr-1280x720.webp',
      },
    });
    // A missing locale stays missing; a map of card2x without card is still ignored.
    const enOnly = resolveGameArt({ entry, assets: { ...assets, card: { en: card } } }, true);
    expect(enOnly.cardUrl).toEqual({ en: new URL(card, entry).toString() });
    const lone = resolveGameArt({ entry, assets: { ...assets, card2x: cards.card2x } }, true);
    expect(lone).toMatchObject({ cardUrl: null, card2xUrl: null });
    expect(resolveGameArt({ entry, assets: { ...assets, ...cards } }, false)).toMatchObject({
      cardUrl: null,
      card2xUrl: null,
    });
  });

  it("picks the locale's card and its 2x copy, falling back to English", async () => {
    const { gameCardArt, resolveGameArt } = await loadCatalog();
    const url = (ref: string) => new URL(ref, entry).toString();
    const trCard = '/games/orb-surge/ayvago/card-tr-640x360.webp';
    const trCard2x = '/games/orb-surge/ayvago/card-tr-1280x720.webp';
    const art = (more: object) => resolveGameArt({ entry, assets: { ...assets, ...more } }, true);

    const both = art({ card: { en: card, tr: trCard }, card2x: { en: card2x, tr: trCard2x } });
    expect(gameCardArt(both, 'tr')).toEqual({ card: url(trCard), card2x: url(trCard2x) });
    expect(gameCardArt(both, 'en')).toEqual({ card: url(card), card2x: url(card2x) });
    // Today's single refs: English in every locale.
    const single = art({ card, card2x });
    expect(gameCardArt(single, 'tr')).toEqual({ card: url(card), card2x: url(card2x) });
    // No Turkish card: the English card with its English 2x copy.
    const enOnly = art({ card: { en: card }, card2x: { en: card2x, tr: trCard2x } });
    expect(gameCardArt(enOnly, 'tr')).toEqual({ card: url(card), card2x: url(card2x) });
    // A Turkish card without a Turkish 2x copy is used alone, never with the English 2x copy.
    const noTr2x = art({ card: { en: card, tr: trCard }, card2x });
    expect(gameCardArt(noTr2x, 'tr')).toEqual({ card: url(trCard), card2x: null });
    expect(gameCardArt(noTr2x, 'en')).toEqual({ card: url(card), card2x: url(card2x) });
    // No card: the cover.
    expect(gameCardArt(art({}), 'tr')).toEqual({ card: null, card2x: null });
  });

  it('keeps the cover when a game has no card art', async () => {
    const { resolveGameArt } = await loadCatalog();
    const art = resolveGameArt({ entry, assets }, true);
    expect(art.cardUrl).toBeNull();
    expect(art.card2xUrl).toBeNull();
    expect(art.coverUrl).toBe(new URL(assets.cover, entry).toString());
  });

  it('ignores card2x without card', async () => {
    const { resolveGameArt } = await loadCatalog();
    const art = resolveGameArt({ entry, assets: { ...assets, card2x } }, true);
    expect(art).toMatchObject({ cardUrl: null, card2xUrl: null });
    expect(art.coverUrl).not.toBeNull();
  });

  it('uses a card without card2x on its own', async () => {
    const { resolveGameArt } = await loadCatalog();
    expect(resolveGameArt({ entry, assets: { ...assets, card } }, true)).toMatchObject({
      cardUrl: { en: new URL(card, entry).toString() },
      card2xUrl: null,
    });
  });

  it('resolves nothing for games without their own assets', async () => {
    const { resolveGameArt } = await loadCatalog();
    expect(resolveGameArt({ entry, assets: { ...assets, card, card2x } }, false)).toEqual({
      coverUrl: null,
      screenshotUrl: null,
      cardUrl: null,
      card2xUrl: null,
      cardPortraitUrl: null,
      cardPortrait2xUrl: null,
      logoUrl: null,
    });
  });

  describe('portrait card art (slice 5.35)', () => {
    const portrait = '/games/orb-surge/ayvago/card-portrait-360x640.webp';
    const portrait2x = '/games/orb-surge/ayvago/card-portrait-720x1280.webp';
    const trPortrait = '/games/orb-surge/ayvago/card-portrait-tr-360x640.webp';
    const trPortrait2x = 'https://cdn.example.com/card-portrait-tr-720x1280.webp';
    const url = (ref: string) => new URL(ref, entry).toString();

    it('resolves like the 16:9 card: single refs, maps, no 2x copy alone, no own assets', async () => {
      const { resolveGameArt } = await loadCatalog();
      const art = (more: object, own = true) =>
        resolveGameArt({ entry, assets: { ...assets, ...more } }, own);
      expect(art({ cardPortrait: portrait, cardPortrait2x: portrait2x })).toMatchObject({
        cardPortraitUrl: { en: url(portrait) },
        cardPortrait2xUrl: { en: url(portrait2x) },
        // Independent of the 16:9 card.
        cardUrl: null,
      });
      const maps = {
        cardPortrait: { en: portrait, tr: trPortrait },
        cardPortrait2x: { en: portrait2x, tr: trPortrait2x },
      };
      expect(art(maps)).toMatchObject({
        cardPortraitUrl: { en: url(portrait), tr: url(trPortrait) },
        cardPortrait2xUrl: { en: url(portrait2x), tr: trPortrait2x },
      });
      expect(art({ cardPortrait2x: portrait2x })).toMatchObject({
        cardPortraitUrl: null,
        cardPortrait2xUrl: null,
      });
      expect(art(maps, false)).toMatchObject({ cardPortraitUrl: null, cardPortrait2xUrl: null });
    });

    it("picks the locale's portrait card and its 2x copy, falling back to English", async () => {
      const { gamePortraitCardArt, resolveGameArt } = await loadCatalog();
      const art = (more: object) => resolveGameArt({ entry, assets: { ...assets, ...more } }, true);
      const both = art({
        cardPortrait: { en: portrait, tr: trPortrait },
        cardPortrait2x: { en: portrait2x, tr: trPortrait2x },
      });
      expect(gamePortraitCardArt(both, 'tr')).toEqual({
        card: url(trPortrait),
        card2x: trPortrait2x,
      });
      expect(gamePortraitCardArt(both, 'en')).toEqual({
        card: url(portrait),
        card2x: url(portrait2x),
      });
      const single = art({ cardPortrait: portrait, cardPortrait2x: portrait2x });
      expect(gamePortraitCardArt(single, 'tr')).toEqual({
        card: url(portrait),
        card2x: url(portrait2x),
      });
      // A Turkish portrait card without a Turkish 2x copy is used alone.
      const noTr2x = art({
        cardPortrait: { en: portrait, tr: trPortrait },
        cardPortrait2x: portrait2x,
      });
      expect(gamePortraitCardArt(noTr2x, 'tr')).toEqual({ card: url(trPortrait), card2x: null });
      expect(gamePortraitCardArt(art({}), 'en')).toEqual({ card: null, card2x: null });
    });

    it('shows the portrait card only for adaptive games on a phone', async () => {
      const { playerCardArt, resolveGameArt } = await loadCatalog();
      const game = (orientation: 'any' | 'portrait' | 'landscape', more: object) => ({
        manifest: { orientation },
        ...resolveGameArt({ entry, assets: { ...assets, card, card2x, ...more } }, true),
      });
      const withPortrait = { cardPortrait: portrait, cardPortrait2x: portrait2x };
      const landscapePair = { card: url(card), card2x: url(card2x), portrait: false };
      expect(playerCardArt(game('any', withPortrait), 'en', true)).toEqual({
        card: url(portrait),
        card2x: url(portrait2x),
        portrait: true,
      });
      // Desktops and tablets keep the 16:9 card.
      expect(playerCardArt(game('any', withPortrait), 'en', false)).toEqual(landscapePair);
      // Without a portrait card a phone keeps the 16:9 card (fitted on its blurred copy).
      expect(playerCardArt(game('any', {}), 'en', true)).toEqual(landscapePair);
      // Fixed orientations never use it.
      expect(playerCardArt(game('portrait', withPortrait), 'en', true)).toEqual(landscapePair);
      expect(playerCardArt(game('landscape', withPortrait), 'en', true)).toEqual(landscapePair);
      // The locale follows through.
      const tr = game('any', { cardPortrait: { en: portrait, tr: trPortrait } });
      expect(playerCardArt(tr, 'tr', true)).toEqual({
        card: url(trPortrait),
        card2x: null,
        portrait: true,
      });
    });
  });

  it('passes the card art of every catalog game through to its tile data', async () => {
    // Holds for single card refs and for cards per locale, whatever the synced catalog ships.
    const { gameCardArt, getAllGames } = await loadCatalog();
    for (const game of getAllGames()) {
      const { card, card2x } = game.manifest.assets;
      const live = game.coverUrl !== null;
      const english = (ref: typeof card) =>
        ref ? resolveAssetUrl(game.manifest, localizedAssetMap(ref).en) : null;
      expect(game.cardUrl?.en ?? null, game.slug).toBe(live ? english(card) : null);
      expect(game.card2xUrl?.en ?? null, game.slug).toBe(live && card ? english(card2x) : null);
      // Every locale gets a card whenever English has one.
      for (const locale of ['en', 'tr'] as const) {
        expect(gameCardArt(game, locale).card === null, game.slug).toBe(game.cardUrl === null);
      }
    }
  });

  it('serves the cards of a studio entry in the shape arcadeGame() will generate', async () => {
    vi.resetModules();
    vi.doMock('@ayvago/shared', async (importOriginal) => {
      const shared = await importOriginal<typeof import('@ayvago/shared')>();
      // Typed as SeedGame, so the studio's shape must type-check against GameManifestInput.
      const withCards = (seed: SeedGame): SeedGame => ({
        ...seed,
        status: 'live',
        generatedCover: false,
        manifest: {
          ...seed.manifest,
          assets: {
            ...seed.manifest.assets,
            card: {
              en: `/games/${seed.slug}/ayvago/card-640x360.webp`,
              tr: `/games/${seed.slug}/ayvago/card-tr-640x360.webp`,
            },
            card2x: {
              en: `/games/${seed.slug}/ayvago/card-1280x720.webp`,
              tr: `/games/${seed.slug}/ayvago/card-tr-1280x720.webp`,
            },
          },
        },
      });
      // Every other game gets today's single refs, whatever the synced catalog ships.
      const singleCards = (seed: SeedGame): SeedGame => ({
        ...seed,
        status: 'live',
        generatedCover: false,
        manifest: {
          ...seed.manifest,
          assets: {
            ...seed.manifest.assets,
            card: `/games/${seed.slug}/ayvago/card-640x360.webp`,
            card2x: `/games/${seed.slug}/ayvago/card-1280x720.webp`,
          },
        },
      });
      return {
        ...shared,
        SEED_GAMES: shared.SEED_GAMES.map((seed) =>
          seed.slug === 'mud-rally' ? withCards(seed) : singleCards(seed),
        ),
      };
    });
    try {
      const { gameCardArt, getGameBySlug } = await import('./index');
      const base = `${ARCADE_ORIGIN}/games/mud-rally/ayvago`;
      const game = getGameBySlug('mud-rally')!;
      expect(game.cardUrl).toEqual({
        en: `${base}/card-640x360.webp`,
        tr: `${base}/card-tr-640x360.webp`,
      });
      expect(gameCardArt(game, 'tr')).toEqual({
        card: `${base}/card-tr-640x360.webp`,
        card2x: `${base}/card-tr-1280x720.webp`,
      });
      expect(gameCardArt(game, 'en')).toEqual({
        card: `${base}/card-640x360.webp`,
        card2x: `${base}/card-1280x720.webp`,
      });
      // A game with single refs shows its English card in Turkish.
      const other = getGameBySlug('bubble-pop')!;
      expect(gameCardArt(other, 'tr')).toEqual({
        card: `${ARCADE_ORIGIN}/games/bubble-pop/ayvago/card-640x360.webp`,
        card2x: `${ARCADE_ORIGIN}/games/bubble-pop/ayvago/card-1280x720.webp`,
      });
    } finally {
      vi.doUnmock('@ayvago/shared');
    }
  });
});

describe('game logos', () => {
  const entry = 'https://games.example.com/games/alien-invaders/';
  const assets = {
    icon: '/games/alien-invaders/ayvago/icon-512.png',
    cover: '/games/alien-invaders/ayvago/cover-1920x1080.jpg',
  };
  // The shape the studio's arcade-catalog.ts adds to every arcade game.
  const logo = {
    en: '/games/alien-invaders/ayvago/logo-en.png',
    tr: '/games/alien-invaders/ayvago/logo-tr.png',
  };

  it('resolves the logo of every locale against the entry like the card', async () => {
    const { resolveGameArt } = await loadCatalog();
    expect(resolveGameArt({ entry, assets: { ...assets, logo } }, true).logoUrl).toEqual({
      en: 'https://games.example.com/games/alien-invaders/ayvago/logo-en.png',
      tr: 'https://games.example.com/games/alien-invaders/ayvago/logo-tr.png',
    });
    // Absolute https refs stay where they point; a missing locale stays missing.
    const cdn = 'https://cdn.example.com/logo.png';
    expect(
      resolveGameArt({ entry, assets: { ...assets, logo: { en: cdn } } }, true).logoUrl,
    ).toEqual({ en: cdn });
  });

  it('resolves no logo without one or without own assets', async () => {
    const { resolveGameArt } = await loadCatalog();
    expect(resolveGameArt({ entry, assets }, true).logoUrl).toBeNull();
    expect(resolveGameArt({ entry, assets: { ...assets, logo } }, false).logoUrl).toBeNull();
  });

  it("picks the locale's logo and falls back to English", async () => {
    const { gameLogoUrl, resolveGameArt } = await loadCatalog();
    const both = resolveGameArt({ entry, assets: { ...assets, logo } }, true);
    expect(gameLogoUrl(both, 'tr')).toBe(new URL(logo.tr, entry).toString());
    expect(gameLogoUrl(both, 'en')).toBe(new URL(logo.en, entry).toString());
    const enOnly = resolveGameArt({ entry, assets: { ...assets, logo: { en: logo.en } } }, true);
    expect(gameLogoUrl(enOnly, 'tr')).toBe(new URL(logo.en, entry).toString());
    expect(gameLogoUrl({ logoUrl: null }, 'tr')).toBeNull();
  });

  it('serves the logo of a studio entry in the shape arcadeGame() will generate', async () => {
    vi.resetModules();
    vi.doMock('@ayvago/shared', async (importOriginal) => {
      const shared = await importOriginal<typeof import('@ayvago/shared')>();
      const withLogo = (seed: SeedGame): SeedGame => ({
        ...seed,
        manifest: {
          ...seed.manifest,
          assets: {
            ...seed.manifest.assets,
            logo: {
              en: `/games/${seed.slug}/ayvago/logo-en.png`,
              tr: `/games/${seed.slug}/ayvago/logo-tr.png`,
            },
          },
        },
      });
      const withoutLogo = (seed: SeedGame): SeedGame => {
        const { logo: _logo, ...rest } = seed.manifest.assets;
        return { ...seed, manifest: { ...seed.manifest, assets: rest } };
      };
      return {
        ...shared,
        // Other games without a logo, whatever the synced catalog ships, so the text fallback is
        // checked on real data independently of the studio's assets.
        SEED_GAMES: shared.SEED_GAMES.map((seed) =>
          seed.slug === 'alien-invaders' ? withLogo(seed) : withoutLogo(seed),
        ),
      };
    });
    try {
      const { gameLogoUrl, getGameBySlug } = await import('./index');
      const game = getGameBySlug('alien-invaders')!;
      expect(game.logoUrl).toEqual({
        en: `${ARCADE_ORIGIN}/games/alien-invaders/ayvago/logo-en.png`,
        tr: `${ARCADE_ORIGIN}/games/alien-invaders/ayvago/logo-tr.png`,
      });
      expect(gameLogoUrl(game, 'tr')).toBe(
        `${ARCADE_ORIGIN}/games/alien-invaders/ayvago/logo-tr.png`,
      );
      // Other games keep the text logo.
      expect(getGameBySlug('bubble-pop')!.logoUrl).toBeNull();
    } finally {
      vi.doUnmock('@ayvago/shared');
    }
  });

  it('passes the logo of every catalog game through', async () => {
    const { getAllGames } = await loadCatalog();
    for (const game of getAllGames()) {
      const { logo: ref } = game.manifest.assets;
      const live = game.coverUrl !== null;
      expect(game.logoUrl?.en ?? null, game.slug).toBe(
        live && ref ? resolveAssetUrl(game.manifest, ref.en) : null,
      );
    }
  });
});

describe('rankings', () => {
  it('orders live games by score and keeps coming-soon games last', async () => {
    const { getAllGames } = await loadCatalog();
    const { rankGames, parseRankings, gameLikePercent } = await import('./rankings');
    const games = getAllGames();
    const rankings = parseRankings({
      games: {
        mapValue: {
          fields: {
            gemmatch: {
              mapValue: {
                fields: {
                  likes: { integerValue: '19' },
                  dislikes: { integerValue: '1' },
                  qualityScore: { doubleValue: 0.9 },
                  trendScore: { doubleValue: 0.1 },
                },
              },
            },
          },
        },
      },
    });
    // Every catalog game is live now; add a coming-soon one to check it is ranked last.
    const comingSoon = { ...games[0]!, slug: 'coming-soon', status: 'coming_soon' as const };
    const ranked = rankGames([comingSoon, ...games], rankings, 'qualityScore');
    expect(ranked[0]!.slug).toBe('gem-match');
    expect(ranked.at(-1)!.slug).toBe('coming-soon');
    expect(gameLikePercent(ranked[0]!, rankings)).toBe(95);
    expect(rankGames(games, null, 'qualityScore')).toEqual(games);
  });

  it('knows whether a ranking order means anything (rank chips on the list pages)', async () => {
    const { getAllGames } = await loadCatalog();
    const { hasRankScores } = await import('./rankings');
    const games = getAllGames();
    const score = (qualityScore: number) => ({
      likes: 0,
      dislikes: 0,
      qualityScore,
      trendScore: 0,
      todayScore: 0,
      plays7d: 0,
      playsTotal: 0,
    });
    const gemMatch = games.find((game) => game.slug === 'gem-match')!;
    expect(hasRankScores(games, null, 'qualityScore')).toBe(false);
    expect(hasRankScores(games, { games: {} }, 'qualityScore')).toBe(false);
    expect(hasRankScores(games, { games: { gemmatch: score(0) } }, 'qualityScore')).toBe(false);
    expect(hasRankScores(games, { games: { gemmatch: score(0.4) } }, 'qualityScore')).toBe(true);
    // Only the games of the list count, and only live ones.
    const others = games.filter((game) => game !== gemMatch);
    expect(hasRankScores(others, { games: { gemmatch: score(0.4) } }, 'qualityScore')).toBe(false);
    const soon = { ...gemMatch, status: 'coming_soon' as const };
    expect(hasRankScores([soon], { games: { gemmatch: score(0.4) } }, 'qualityScore')).toBe(false);
  });

  it('reads todayScore and the play counts, and 0 from documents written before them', async () => {
    const { parseRankings } = await import('./rankings');
    const entry = (fields: Record<string, { integerValue?: string; doubleValue?: number }>) => ({
      mapValue: { fields },
    });
    const rankings = parseRankings({
      games: {
        mapValue: {
          fields: {
            fresh: entry({ trendScore: { doubleValue: 0.2 }, todayScore: { doubleValue: 7.5 } }),
            whole: entry({
              todayScore: { integerValue: '3' },
              plays7d: { integerValue: '42' },
              playsTotal: { integerValue: '1250' },
            }),
            old: entry({ likes: { integerValue: '4' }, trendScore: { doubleValue: 0.3 } }),
          },
        },
      },
    });
    expect(rankings.games.fresh).toMatchObject({ trendScore: 0.2, todayScore: 7.5 });
    expect(rankings.games.whole).toMatchObject({ todayScore: 3, plays7d: 42, playsTotal: 1250 });
    expect(rankings.games.old).toEqual({
      likes: 4,
      dislikes: 0,
      qualityScore: 0,
      trendScore: 0.3,
      todayScore: 0,
      plays7d: 0,
      playsTotal: 0,
    });
    expect(parseRankings(undefined)).toEqual({ games: {} });
  });
});
