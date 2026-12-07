import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { PhoneLandscapeChrome } from './phone-landscape';

// The phone landscape mode's controls on the stage (slice 5.69): the exit button and the rotate
// hint, in English and Turkish.

function render(node: ReactNode, locale: 'en' | 'tr' = 'en') {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : tr} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  );
}

const noop = () => {};
const text = (html: string) => html.replace(/<[^>]+>/g, '');

describe('PhoneLandscapeChrome', () => {
  it('always offers a labelled exit button', () => {
    const html = render(<PhoneLandscapeChrome rotateHint={false} onExit={noop} />);
    expect(html).toMatch(
      /<button type="button" class="[^"]*" aria-label="Exit fullscreen" title="Exit fullscreen" data-testid="landscape-exit">/,
    );
    expect(html).not.toContain('rotate-hint');
  });

  it('asks to turn the phone sideways while it is upright, with an icon', () => {
    const html = render(<PhoneLandscapeChrome rotateHint onExit={noop} />);
    expect(html).toMatch(/role="status" data-testid="rotate-hint"/);
    expect(html).toContain('data-phone=""');
    expect(text(html)).toContain('Turn your phone sideways');
    expect(text(html)).toContain('This game plays in landscape.');
    // The exit button stays reachable above the hint.
    expect(html.indexOf('rotate-hint')).toBeLessThan(html.indexOf('landscape-exit'));
  });

  it('speaks Turkish', () => {
    const html = render(<PhoneLandscapeChrome rotateHint onExit={noop} />, 'tr');
    expect(text(html)).toContain('Telefonunu yan çevir');
    expect(text(html)).toContain('Bu oyun yatay oynanır.');
    expect(html).toContain('aria-label="Tam ekrandan çık"');
  });
});
