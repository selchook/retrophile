import { createTranslator, NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { scrollToTop } from './back-to-top';

// The site footer (slice 5.57): the brand block with the live game count and the language links,
// the Play, Categories and Ayvago columns, the copyright line and "Back to top".

const catalogs = { en, tr } as const;
let locale: 'en' | 'tr' = 'en';
let pathname = '/';
let emptyCategories: string[] = [];
let multiplayerCount = 3;

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace?: string) =>
    createTranslator({ locale, messages: catalogs[locale], namespace: namespace as never }),
}));

// next-intl's navigation needs the Next runtime; this link writes the locale prefix itself.
vi.mock('@/i18n/navigation', () => ({
  Link: ({
    href,
    locale: target,
    ...props
  }: { href: string; locale?: string } & Record<string, unknown>) => (
    <a href={target ? `/${target}${href === '/' ? '' : href}` : href} {...props} />
  ),
  usePathname: () => pathname,
}));

vi.mock('@/lib/catalog', async (original) => {
  const actual = await original<typeof import('@/lib/catalog')>();
  return {
    ...actual,
    getLiveGameCount: () => 110,
    getGamesByCategory: (category: Parameters<typeof actual.getGamesByCategory>[0]) =>
      emptyCategories.includes(category) ? [] : actual.getGamesByCategory(category),
    getMultiplayerGames: () => actual.getMultiplayerGames().slice(0, multiplayerCount),
  };
});

async function render(lang: 'en' | 'tr' = 'en') {
  locale = lang;
  const { SiteFooter } = await import('./site-footer');
  const element = await SiteFooter();
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={lang} messages={catalogs[lang]} timeZone="UTC">
      {element}
    </NextIntlClientProvider>,
  );
}

/** The link texts of one column, in order. */
function column(html: string, id: string): string[] {
  const list = html.match(new RegExp(`<ul[^>]*aria-labelledby="footer-${id}"[^>]*>(.*?)</ul>`));
  expect(list, id).not.toBeNull();
  return [...(list?.[1] ?? '').matchAll(/<a [^>]*>(.*?)<\/a>/g)].map((m) => m[1] ?? '');
}

const tag = (html: string, text: string) =>
  html.match(new RegExp(`<a [^>]*>${text}</a>`))?.[0] ?? '';

afterEach(() => {
  pathname = '/';
  emptyCategories = [];
  multiplayerCount = 3;
});

describe('SiteFooter', () => {
  it('shows the lockup, the line about Ayvago with the live count and one labelled nav', async () => {
    const html = await render();
    expect(html).toContain('<footer');
    expect(html).toContain('id="ayvago-logo-letters-footer"');
    expect(html).toContain('filter id="ayvago-pixel-footer"');
    expect(html).toContain('Ayvago Games home page');
    expect(html).toContain('110 free games to play right in your browser');
    expect(html.match(/<nav /g)).toHaveLength(1);
    expect(html).toMatch(/<nav class="[^"]*footerNav[^"]*" aria-label="Site links">/);
  });

  it('renders the three columns as headings over labelled lists', async () => {
    const html = await render();
    for (const [id, title] of [
      ['play', 'Play'],
      ['categories', 'Categories'],
      ['ayvago', 'Ayvago'],
    ]) {
      expect(html).toMatch(new RegExp(`<h2 id="footer-${id}" class="[^"]*">${title}</h2>`));
    }
    expect(column(html, 'play')).toEqual([
      'Home',
      'Games',
      'New',
      'Most played',
      'Multiplayer',
      'Favorites',
    ]);
    expect(column(html, 'ayvago')).toEqual([
      'About',
      'Contact',
      'Privacy',
      'Terms of use',
      'Cookie preferences',
    ]);
    expect(column(html, 'categories')).toContain('Arcade');
    expect(column(html, 'categories')).not.toContain('Multiplayer');
    expect(tag(html, 'Cookie preferences')).toContain('href="/privacy#ads"');
    expect(tag(html, 'Terms of use')).toContain('href="/terms"');
  });

  it('leaves out categories without games and Multiplayer without multiplayer games', async () => {
    emptyCategories = ['word', 'card'];
    multiplayerCount = 0;
    const html = await render();
    const categories = column(html, 'categories');
    expect(categories).not.toContain('Word');
    expect(categories).not.toContain('Card');
    expect(categories).toContain('Puzzle');
    expect(column(html, 'play')).toEqual(['Home', 'Games', 'New', 'Most played', 'Favorites']);
    expect(html).not.toContain('href="/multiplayer"');
  });

  it('marks the current page, but never the in-page cookie link', async () => {
    pathname = '/privacy';
    const html = await render();
    expect(tag(html, 'Privacy')).toContain('aria-current="page"');
    expect(tag(html, 'Cookie preferences')).not.toContain('aria-current');
    expect(tag(html, 'Home')).not.toContain('aria-current');
  });

  it('links to this page in each language with hrefLang, lang and the current one marked', async () => {
    pathname = '/games/snake';
    const html = await render();
    expect(html).toContain('aria-label="Language" data-testid="footer-languages"');
    const english = tag(html, 'English');
    const turkish = tag(html, 'Türkçe');
    expect(english).toContain('href="/en/games/snake"');
    expect(english).toContain('hrefLang="en"');
    expect(english).toContain('lang="en"');
    expect(english).toContain('aria-current="true"');
    expect(turkish).toContain('href="/tr/games/snake"');
    expect(turkish).toContain('hrefLang="tr"');
    expect(turkish).toContain('lang="tr"');
    expect(turkish).not.toContain('aria-current');
  });

  it('ends with the copyright line and a Back to top button', async () => {
    const html = await render();
    expect(html).toMatch(/©<\/span> \d{4}(–\d{4})? Ayvago Games\. All rights reserved\./);
    expect(html).toMatch(
      /<button type="button" class="[^"]*" data-testid="back-to-top">.*<span>Back to top<\/span><\/button>/,
    );
  });

  it('speaks Turkish on /tr', async () => {
    const html = await render('tr');
    expect(html).toContain('Her cihazda, tarayıcında hemen oynayabileceğin 110 ücretsiz oyun');
    expect(html).toContain('aria-label="Site bağlantıları"');
    expect(html).toContain('>Oyna</h2>');
    expect(html).toContain('>Kategoriler</h2>');
    expect(column(html, 'ayvago')).toEqual([
      'Hakkında',
      'İletişim',
      'Gizlilik',
      'Kullanım koşulları',
      'Çerez tercihleri',
    ]);
    expect(column(html, 'play')).toContain('En çok oynananlar');
    expect(html).toContain('<span>Başa dön</span>');
    expect(tag(html, 'Türkçe')).toContain('aria-current="true"');
  });
});

describe('footer messages', () => {
  it('has every footer key in both languages', () => {
    expect(Object.keys(tr.footer).sort()).toEqual(Object.keys(en.footer).sort());
    for (const key of ['tagline', 'language', 'play', 'ayvago', 'backToTop', 'homeLabel']) {
      expect(en.footer, key).toHaveProperty(key);
    }
    expect(en.footer.tagline).toContain('{count');
    expect(tr.footer.tagline).toContain('{count}');
  });
});

describe('scrollToTop', () => {
  function fakeWindow(reduced: boolean) {
    const attributes = new Map<string, string>();
    let onBlur: (() => void) | undefined;
    const main = {
      hasAttribute: (name: string) => attributes.has(name),
      setAttribute: (name: string, value: string) => attributes.set(name, value),
      removeAttribute: (name: string) => attributes.delete(name),
      addEventListener: (_type: string, listener: () => void) => (onBlur = listener),
      focus: vi.fn(),
    };
    const win = {
      matchMedia: () => ({ matches: reduced }),
      scrollTo: vi.fn(),
      document: { getElementById: (id: string) => (id === 'content' ? main : null) },
    };
    return { win, main, attributes, blur: () => onBlur?.() };
  }

  it('scrolls smoothly and moves focus to the main content, focusable only until it leaves', () => {
    const { win, main, attributes, blur } = fakeWindow(false);
    scrollToTop(win as unknown as Window);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(main.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(attributes.get('tabindex')).toBe('-1');
    blur();
    expect(attributes.has('tabindex')).toBe(false);
  });

  it('jumps without animation under reduced motion', () => {
    const { win, main } = fakeWindow(true);
    scrollToTop(win as unknown as Window);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(main.focus).toHaveBeenCalled();
  });
});
