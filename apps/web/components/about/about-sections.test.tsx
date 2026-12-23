import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import {
  AboutCategories,
  AboutContact,
  AboutFeatures,
  AboutHero,
  AboutStats,
} from './about-sections';

// The About page's sections (slice 5.58).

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

const ART = [
  { slug: 'a', card: 'https://x.test/a.webp', card2x: 'https://x.test/a@2x.webp' },
  { slug: 'b', card: 'https://x.test/b.webp', card2x: null },
  { slug: 'c', card: 'https://x.test/c.webp', card2x: null },
  { slug: 'd', card: 'https://x.test/d.webp', card2x: null },
];

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('AboutHero', () => {
  it('shows the live count in the intro, in English and Turkish', () => {
    expect(text(render(<AboutHero count={111} art={[]} />))).toContain('It has 111 games,');
    expect(text(render(<AboutHero count={1} art={[]} />))).toContain('It has 1 game,');
    expect(text(render(<AboutHero count={111} art={[]} />, 'tr'))).toContain('111 oyun barındırır');
  });

  it('has one h1, the fact chips and the two actions', () => {
    const html = render(<AboutHero count={5} art={[]} />);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toMatch(/<h1 class="[^"]*heroTitle[^"]*">About Ayvago<\/h1>/);
    expect(html).toContain('aria-label="At a glance"');
    for (const fact of Object.values(en.about.facts).slice(1)) expect(html).toContain(fact);
    expect(html).toMatch(/<a href="\/play"[^>]*data-action="play"/);
    expect(html).toMatch(/<a href="\/contact"[^>]*data-action="contact"/);
    expect(html).not.toContain('<img');
  });

  it('draws the card art as decoration: alt="", sizes, only the first three eager', () => {
    const html = render(<AboutHero count={5} art={ART} />);
    expect(html).toMatch(/class="[^"]*collage[^"]*" aria-hidden="true"/);
    const images = html.match(/<img[^>]*>/g) ?? [];
    expect(images).toHaveLength(4);
    for (const img of images) {
      expect(img).toContain('alt=""');
      expect(img).toContain('sizes=');
      expect(img).toContain('width="640"');
      expect(img).toContain('height="360"');
    }
    expect(images[0]).toContain(
      'srcSet="https://x.test/a.webp 640w, https://x.test/a@2x.webp 1280w"',
    );
    expect(images.map((img) => /loading="(\w+)"/.exec(img)?.[1])).toEqual([
      'eager',
      'eager',
      'eager',
      'lazy',
    ]);
  });
});

describe('AboutStats', () => {
  const stats = { games: 111, categories: 9, together: 19, characters: 5 };

  it('shows the numbers from the catalog under a hidden heading', () => {
    const html = render(<AboutStats stats={stats} />);
    expect(html).toContain('aria-labelledby="about-stats-heading"');
    expect(html).toMatch(/<h2 id="about-stats-heading" class="visually-hidden">Ayvago in numbers/);
    const plain = text(html);
    expect(plain).toContain('111 games');
    expect(plain).toContain('9 categories');
    expect(plain).toContain('19 games to play together');
    expect(plain).toContain('5 characters to choose from');
  });

  it('uses the singular in English and plain nouns in Turkish', () => {
    const one = { games: 1, categories: 1, together: 1, characters: 1 };
    expect(text(render(<AboutStats stats={one} />))).toContain('1 game 1 category');
    const plain = text(render(<AboutStats stats={stats} />, 'tr'));
    expect(plain).toContain('111 oyun');
    expect(plain).toContain('19 birlikte oynanan oyun');
    expect(plain).toContain('Rakamlarla Ayvago');
  });
});

describe('AboutFeatures', () => {
  it('renders four cards with an h3 each under the section h2', () => {
    const html = render(<AboutFeatures />);
    expect(html).toContain('aria-labelledby="about-features-heading"');
    expect(html).toMatch(/<h2 id="about-features-heading"/);
    expect(html.match(/<h3/g)).toHaveLength(4);
    for (const id of ['studio', 'play', 'online', 'site'] as const) {
      expect(html).toContain(`data-feature="${id}"`);
      expect(html).toContain(en.about.features[id].title);
    }
  });

  it('keeps the facts: CC0 art, server-checked scores, rooms, and the privacy link', () => {
    const plain = text(render(<AboutFeatures />));
    expect(plain).toContain('(CC0)');
    expect(plain).toContain('Kenney');
    expect(plain).toContain('Weekly and all-time leaderboards');
    expect(plain).toContain('checked on our servers');
    expect(plain).toContain('invite link');
    expect(plain).toContain('never appear during play or in online matches');
    expect(render(<AboutFeatures />)).toContain('<a href="/privacy">privacy page</a>');
    expect(render(<AboutFeatures />, 'tr')).toContain('<a href="/privacy">gizlilik sayfasında</a>');
  });
});

describe('AboutCategories', () => {
  it('links only the categories it is given, then Multiplayer', () => {
    const html = render(<AboutCategories categories={['arcade', 'word']} multiplayer />);
    const links = [...html.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual(['/c/arcade', '/c/word', '/multiplayer']);
    expect(html).toContain('aria-label="Game categories"');
    expect(html).toContain('aria-labelledby="about-categories-heading"');
  });

  it('leaves out Multiplayer without multiplayer games, and the section without categories', () => {
    const html = render(<AboutCategories categories={['puzzle']} multiplayer={false} />, 'tr');
    expect(html).not.toContain('/multiplayer');
    expect(html).toContain('Kategorilere göz at');
    expect(html).toContain('Bulmaca');
    expect(render(<AboutCategories categories={[]} multiplayer />)).toBe('');
  });
});

describe('AboutContact', () => {
  it('links to the contact page in both languages', () => {
    const html = render(<AboutContact />);
    expect(html).toContain('aria-labelledby="about-contact-heading"');
    expect(html).toMatch(/<h2 id="about-contact-heading"[^>]*>Found a bug or have an idea\?/);
    expect(html).toMatch(/<a href="\/contact"[^>]*>Contact us/);
    const trHtml = render(<AboutContact />, 'tr');
    expect(trHtml).toMatch(/<a href="\/contact"[^>]*>Bize ulaş/);
    expect(trHtml).toContain('Bir hata mı buldun, aklında bir fikir mi var?');
  });
});

describe('about messages', () => {
  it('has the same keys in both languages and no retired section keys', () => {
    const keys = (value: unknown, prefix = ''): string[] =>
      typeof value === 'object' && value !== null
        ? Object.entries(value).flatMap(([key, child]) => keys(child, `${prefix}${key}.`))
        : [prefix.slice(0, -1)];
    expect(keys(tr.about).sort()).toEqual(keys(en.about).sort());
    for (const retired of ['studio', 'play', 'online', 'site']) {
      expect(en.about).not.toHaveProperty(retired);
      expect(tr.about).not.toHaveProperty(retired);
    }
    expect(en.about.contact).not.toHaveProperty('p1');
  });
});
