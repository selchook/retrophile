import { afterEach, describe, expect, it, vi } from 'vitest';

// Thin pages out of the index (slice 3.5): the sitemap lists only pages with content of their
// own, and leaderboards and coming-soon game pages say noindex.

vi.mock('next-intl/server', () => ({
  getTranslations: async () => Object.assign((key: string) => key, { raw: (key: string) => key }),
  setRequestLocale: () => {},
}));
// The pages' components link through next-intl's navigation, which Node cannot load here.
vi.mock('@/i18n/navigation', () => ({
  Link: () => null,
  usePathname: () => '/',
  useRouter: () => ({}),
  redirect: () => {},
}));

afterEach(() => {
  vi.doUnmock('@/lib/catalog');
  vi.resetModules();
});

/** The catalog with one game turned into a coming-soon game. */
async function withComingSoon(slug: string) {
  vi.resetModules();
  const actual = await vi.importActual<typeof import('@/lib/catalog')>('@/lib/catalog');
  const games = actual
    .getAllGames()
    .map((game) => (game.slug === slug ? { ...game, status: 'coming_soon' as const } : game));
  vi.doMock('@/lib/catalog', () => ({
    ...actual,
    getAllGames: () => games,
    getLiveGames: () => games.filter((game) => game.status === 'live'),
    getGameBySlug: (s: string) => games.find((game) => game.slug === s),
  }));
}

describe('sitemap', () => {
  it('lists the info pages and live game pages, never leaderboards', async () => {
    const { default: sitemap } = await import('./sitemap');
    const urls = sitemap().map((entry) => entry.url);
    for (const path of ['/play', '/about', '/terms', '/contact', '/privacy', '/c/puzzle']) {
      expect(urls, path).toContain(`https://ayvago.com/en${path}`);
      expect(urls, path).toContain(`https://ayvago.com/tr${path}`);
    }
    expect(urls).toContain('https://ayvago.com/en/games/block-drop');
    expect(urls.filter((url) => url.endsWith('/leaderboard'))).toEqual([]);
  });

  it('dates game pages by the day they joined and list pages by their newest game', async () => {
    const { default: sitemap } = await import('./sitemap');
    const { getGameBySlug, getLiveGames, getGamesByCategory } = await import('@/lib/catalog');
    const entries = sitemap();
    const at = (url: string) => entries.find((entry) => entry.url === url)?.lastModified;
    const game = getGameBySlug('block-drop')!;
    expect(at('https://ayvago.com/en/games/block-drop')).toBe(game.addedAt);
    expect(at('https://ayvago.com/tr/games/block-drop')).toBe(game.addedAt);
    const newest = getLiveGames()
      .map((g) => g.addedAt)
      .sort()
      .at(-1);
    expect(at('https://ayvago.com/en')).toBe(newest);
    expect(at('https://ayvago.com/tr/new')).toBe(newest);
    const puzzle = getGamesByCategory('puzzle')
      .filter((g) => g.status === 'live')
      .map((g) => g.addedAt)
      .sort()
      .at(-1);
    expect(at('https://ayvago.com/en/c/puzzle')).toBe(puzzle);
    // the info pages have no real date to give
    expect(at('https://ayvago.com/en/about')).toBeUndefined();
    // every date is a plain W3C date
    for (const entry of entries) {
      if (entry.lastModified) expect(String(entry.lastModified)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('dates a list by its newest live game only', async () => {
    const { newestAdded } = await import('@/lib/seo');
    const { getAllGames } = await import('@/lib/catalog');
    const all = getAllGames();
    const a = all[0]!;
    const b = all[1]!;
    expect(newestAdded([])).toBeUndefined();
    expect(
      newestAdded([
        { ...a, status: 'live', addedAt: '2026-10-01' },
        { ...b, status: 'coming_soon', addedAt: '2026-12-01' },
      ]),
    ).toBe('2026-10-01');
  });

  it('lists the root URL first and names the English page as x-default everywhere', async () => {
    const { default: sitemap } = await import('./sitemap');
    const entries = sitemap();
    expect(entries[0]?.url).toBe('https://ayvago.com/');
    expect(entries[0]?.lastModified).toBe(
      entries.find((e) => e.url === 'https://ayvago.com/en')?.lastModified,
    );
    expect(entries.filter((e) => e.url === 'https://ayvago.com/')).toHaveLength(1);
    expect(entries[0]?.alternates?.languages).toEqual({
      en: 'https://ayvago.com/en',
      tr: 'https://ayvago.com/tr',
      'x-default': 'https://ayvago.com/en',
    });
    const game = entries.find((e) => e.url === 'https://ayvago.com/tr/games/block-drop');
    expect(game?.alternates?.languages).toEqual({
      en: 'https://ayvago.com/en/games/block-drop',
      tr: 'https://ayvago.com/tr/games/block-drop',
      'x-default': 'https://ayvago.com/en/games/block-drop',
    });
  });

  it('leaves coming-soon games out', async () => {
    await withComingSoon('block-drop');
    const { default: sitemap } = await import('./sitemap');
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).not.toContain('https://ayvago.com/en/games/block-drop');
    expect(urls).toContain('https://ayvago.com/en/games/space-blaster');
  });
});

describe('robots metadata', () => {
  const params = (slug: string) => ({ params: Promise.resolve({ locale: 'en' as const, slug }) });

  it('keeps every leaderboard page out of the index but follows its links', async () => {
    const { generateMetadata } = await import('./[locale]/games/[slug]/leaderboard/page');
    expect((await generateMetadata(params('block-drop'))).robots).toEqual({
      index: false,
      follow: true,
    });
  });

  it('indexes live game pages and keeps coming-soon ones out', async () => {
    let page = await import('./[locale]/games/[slug]/page');
    expect((await page.generateMetadata(params('block-drop'))).robots).toBeUndefined();

    await withComingSoon('block-drop');
    page = await import('./[locale]/games/[slug]/page');
    expect((await page.generateMetadata(params('block-drop'))).robots).toEqual({
      index: false,
      follow: true,
    });
  });
});

// Lighter, clearer pages for crawlers (slice 5.73).
describe('crawl weight', () => {
  it('gives the home page a descriptive title of its own', async () => {
    const { generateMetadata } = await import('./[locale]/page');
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'en' as const }) });
    expect(meta.title).toEqual({ absolute: 'homeTitle' });
  });

  it('gives the catalogue its own title, description and canonical', async () => {
    const { generateMetadata } = await import('./[locale]/play/page');
    const meta = await generateMetadata({ params: Promise.resolve({ locale: 'tr' as const }) });
    expect(meta.title).toBe('playTitle');
    expect(meta.description).toBe('playDescription');
    expect(meta.alternates?.canonical).toBe('/tr/play');
  });

  it('sends no hreflang Link header from the middleware', async () => {
    const { routing } = await import('@/i18n/routing');
    expect(routing.alternateLinks).toBe(false);
  });

  it('caps a shelf at SHELF_LIMIT tiles', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { Shelf, SHELF_LIMIT } = await import('@/components/catalog/shelf');
    const { getNewestGames } = await import('@/lib/catalog');
    const games = getNewestGames();
    expect(games.length).toBeGreaterThan(SHELF_LIMIT);
    const node = await Shelf({ id: 'new', title: 'New', icon: null, games, locale: 'en' });
    const { NextIntlClientProvider } = await import('next-intl');
    const { default: en } = await import('../messages/en.json');
    const { createElement } = await import('react');
    const html = renderToStaticMarkup(
      createElement(NextIntlClientProvider, {
        locale: 'en',
        messages: en,
        timeZone: 'UTC',
        children: node,
      }),
    );
    expect(html.match(/<li[ >]/g)?.length).toBe(SHELF_LIMIT);
  });

  it('drops the search text from tiles that are only drawn', async () => {
    const { toTiles, withoutSearch } = await import('@/lib/catalog/tiles');
    const { getNewestGames } = await import('@/lib/catalog');
    const [tile] = await toTiles(getNewestGames().slice(0, 1), 'en');
    if (!tile) throw new Error('no tile');
    expect(tile.search).not.toBe('');
    expect(withoutSearch(tile)).toEqual({ ...tile, search: '' });
  });
});
