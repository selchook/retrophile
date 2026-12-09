import { readFileSync } from 'node:fs';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { PRIVACY_CONTACT } from '@/lib/ads/config';
import {
  legalAnchors,
  mailtoHref,
  PRIVACY_GLANCE,
  PRIVACY_SECTIONS,
  TERMS_GLANCE,
  TERMS_SECTIONS,
  type LegalSectionDef,
} from '@/lib/legal/sections';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { PrivacyContent } from './privacy-content';
import { TermsContent } from './terms-content';

// The privacy and terms pages (slice 5.61), rendered to static markup: the anchors other sites
// and pages link to, every paragraph of the legal text in both languages, the table of contents,
// the "At a glance" cards and the contact card.

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, ...props }: { href: string } & Record<string, unknown>) => (
    <a href={href} {...props} />
  ),
}));

type Locale = 'en' | 'tr';
const MESSAGES = { en, tr } as const;
const PRIVACY_UPDATED = new Date('2026-12-09T00:00:00Z');
const TERMS_UPDATED = new Date('2026-11-19T00:00:00Z');

function render(node: ReactNode, locale: Locale) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  );
}

/** Text as react-dom escapes it in markup. */
function escape(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/** The hrefs inside the element that starts at `marker`, up to its closing tag. */
function hrefsIn(html: string, marker: string, close: string) {
  const start = html.indexOf(marker);
  expect(start).toBeGreaterThan(-1);
  const end = html.indexOf(close, start);
  return [...html.slice(start, end).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
}

type Namespace = Record<string, Record<string, string> | string>;

const PAGES = [
  {
    name: 'privacy',
    sections: PRIVACY_SECTIONS as readonly LegalSectionDef[],
    glance: PRIVACY_GLANCE,
    // External links depend on these (Meta's data-deletion URL, the footer's #ads).
    anchors: ['data', 'delete-data', 'storage', 'ads', 'rights', 'contact'],
    render: (locale: Locale, contact = PRIVACY_CONTACT) =>
      render(<PrivacyContent updated={PRIVACY_UPDATED} contact={contact} />, locale),
    ns: (locale: Locale) => MESSAGES[locale].privacy as unknown as Namespace,
  },
  {
    name: 'terms',
    sections: TERMS_SECTIONS as readonly LegalSectionDef[],
    glance: TERMS_GLANCE,
    anchors: [
      'service',
      'accounts',
      'fairPlay',
      'names',
      'ads',
      'rights',
      'liability',
      'changes',
      'contact',
    ],
    render: (locale: Locale, contact = PRIVACY_CONTACT) =>
      render(<TermsContent updated={TERMS_UPDATED} contact={contact} />, locale),
    ns: (locale: Locale) => MESSAGES[locale].terms as unknown as Namespace,
  },
] as const;

describe.each(PAGES)('$name page', (page) => {
  it('keeps every anchor, each a labelled section with its h2', () => {
    expect(legalAnchors(page.sections)).toEqual(page.anchors);
    const html = page.render('en');
    for (const id of page.anchors) {
      expect(html).toContain(`<section id="${id}"`);
      expect(html).toContain(`aria-labelledby="${id}-heading"`);
      expect(html).toMatch(new RegExp(`<h2 id="${id}-heading"`));
    }
  });

  it('lists every paragraph of each section in the catalogs', () => {
    for (const locale of ['en', 'tr'] as const) {
      const ns = page.ns(locale);
      for (const section of page.sections) {
        const keys = Object.keys(ns[section.key] as Record<string, string>).filter(
          (k) => k !== 'title',
        );
        expect(keys, `${locale} ${section.key}`).toEqual([...section.paragraphs]);
      }
    }
  });

  it.each(['en', 'tr'] as const)('renders the whole legal text in %s', (locale) => {
    const ns = page.ns(locale);
    const html = page.render(locale);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain(escape(ns.title as string));
    expect(html).toContain(escape(ns.intro as string));
    for (const section of page.sections) {
      const texts = ns[section.key] as Record<string, string>;
      expect(html).toContain(escape(texts.title!));
      for (const p of section.paragraphs) {
        expect(html, `${locale} ${section.key}.${p}`).toContain(`<p>${escape(texts[p]!)}</p>`);
      }
    }
  });

  it('shows the update date as a chip', () => {
    const date = page.name === 'privacy' ? 'December 9, 2026' : 'November 19, 2026';
    expect(page.render('en')).toContain(`Last updated: ${date}`);
    const trDate = page.name === 'privacy' ? '9 Aralık 2026' : '19 Kasım 2026';
    expect(page.render('tr')).toContain(`Son güncelleme: ${trDate}`);
  });

  it('keeps its UPDATED date and metadata in the route', () => {
    const source = readFileSync(
      new URL(`../../app/[locale]/${page.name}/page.tsx`, import.meta.url),
      'utf8',
    );
    const date = page.name === 'privacy' ? '2026-12-09' : '2026-11-19';
    expect(source).toContain(`const UPDATED = new Date('${date}T00:00:00Z');`);
    expect(source).toContain('export async function generateMetadata');
    expect(source).toContain(`localizedAlternates(locale, '/${page.name}')`);
  });

  it.each(['en', 'tr'] as const)('links the table of contents to the sections (%s)', (locale) => {
    const html = page.render(locale);
    const anchors = page.anchors.map((id) => `#${id}`);
    // The sticky desktop column, labelled and marking the first section as current at first.
    expect(hrefsIn(html, 'data-testid="legal-toc"', '</nav>')).toEqual(anchors);
    const label = escape((MESSAGES[locale].legal as Record<string, string>).onThisPage!);
    expect(html).toContain(`aria-label="${label}" data-testid="legal-toc"`);
    expect(html).toContain(`href="#${page.anchors[0]}" aria-current="true"`);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    // The phones' <details> list, the same links in the same order.
    expect(hrefsIn(html, '<details', '</details>')).toEqual(anchors);
    // Each entry is named after its section heading.
    const ns = page.ns(locale);
    for (const section of page.sections) {
      const title = escape((ns[section.key] as Record<string, string>).title!);
      expect(html).toContain(`href="#${section.id}">${title}</a>`);
    }
  });

  it('points every "At a glance" card at an existing anchor', () => {
    expect(page.glance.length).toBeGreaterThanOrEqual(4);
    expect(page.glance.length).toBeLessThanOrEqual(6);
    const html = page.render('en');
    const cards = hrefsIn(html, 'aria-labelledby="glance-heading"', '</ul>');
    expect(cards).toEqual(page.glance.map((card) => `#${card.target}`));
    for (const card of page.glance) expect(page.anchors).toContain(card.target);
    for (const locale of ['en', 'tr'] as const) {
      const glance = page.ns(locale).glance as unknown as Record<string, Record<string, string>>;
      expect(Object.keys(glance)).toEqual(page.glance.map((card) => card.key));
    }
  });

  it('writes to the privacy contact by mail and links the contact page', () => {
    const html = page.render('en');
    const contact = hrefsIn(html, '<section id="contact"', '</section>');
    expect(contact).toEqual([`mailto:${PRIVACY_CONTACT}`, `mailto:${PRIVACY_CONTACT}`, '/contact']);
    const other = page.render('en', 'privacy@example.org');
    expect(other).toContain('href="mailto:privacy@example.org"');
    expect(other).not.toContain(`mailto:${PRIVACY_CONTACT}`);
  });
});

describe('privacy page parts', () => {
  it('falls back to the profile when there is no contact address', () => {
    for (const locale of ['en', 'tr'] as const) {
      const html = render(<PrivacyContent updated={PRIVACY_UPDATED} contact=" " />, locale);
      expect(html).not.toContain('mailto:');
      const contact = hrefsIn(html, '<section id="contact"', '</section>');
      expect(contact).toEqual(['/profile', '/contact']);
      expect(html).toContain(escape(MESSAGES[locale].privacy.contact.withoutEmail));
    }
  });

  it('sends the delete-data section to Your data on the profile', () => {
    const html = render(<PrivacyContent updated={PRIVACY_UPDATED} contact="" />, 'en');
    expect(hrefsIn(html, '<section id="delete-data"', '</section>')).toEqual(['/profile#data']);
  });

  it('keeps the ad choice inside the ads section', () => {
    const html = render(<PrivacyContent updated={PRIVACY_UPDATED} contact="" />, 'en');
    const start = html.indexOf('<section id="ads"');
    const end = html.indexOf('</section>', start);
    expect(html.slice(start, end)).toContain('data-testid="ad-choice"');
    expect(html.match(/data-testid="ad-choice"/g)).toHaveLength(1);
  });

  it('builds mailto links only for an address', () => {
    expect(mailtoHref(' a@b.c ')).toBe('mailto:a@b.c');
    expect(mailtoHref('')).toBeNull();
  });
});

describe('terms page parts', () => {
  it('points its ads section to the privacy page ads choice', () => {
    const html = render(<TermsContent updated={TERMS_UPDATED} contact="" />, 'en');
    expect(hrefsIn(html, '<section id="ads"', '</section>')).toEqual(['/privacy#ads']);
    // Fair play links to nothing.
    expect(hrefsIn(html, '<section id="fairPlay"', '</section>')).toEqual([]);
  });
});
