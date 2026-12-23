import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getGameBySlug } from '@/lib/catalog';
import { castLoop, castPlace, castStill, HOME_WORLDS, pickWall } from './worlds';

const file = (path: string) => new URL(`../../public${path}`, import.meta.url);

/** WCAG contrast of white on a hex colour. */
function whiteOn(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

describe('HOME_WORLDS', () => {
  it('names live games, each with its still and its moving picture', () => {
    for (const { slug, cast } of HOME_WORLDS) {
      expect(getGameBySlug(slug)?.status, slug).toBe('live');
      expect(existsSync(file(castStill(cast))), castStill(cast)).toBe(true);
      expect(existsSync(file(castLoop(cast))), castLoop(cast)).toBe(true);
    }
    expect(existsSync(file(castStill('worker')))).toBe(true);
  });

  it('keeps white text readable on every scene', () => {
    for (const { slug, deep } of HOME_WORLDS) {
      expect(whiteOn(deep), slug).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('castPlace', () => {
  it('puts one world in front, its neighbours beside it and the rest out of sight', () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => castPlace(i, 0, 6))).toEqual([0, 1, 2, 2, -2, -1]);
    expect([0, 1, 2, 3, 4, 5].map((i) => castPlace(i, 5, 6))).toEqual([1, 2, 2, -2, -1, 0]);
  });
});

describe('pickWall', () => {
  it('fills up from the next list without repeats, up to the size', () => {
    const list = (...slugs: string[]) => slugs.map((slug) => ({ slug }));
    const picked = pickWall([list('a', 'b'), list('b', 'c'), list('d', 'e')], 4);
    expect(picked.map(({ slug }) => slug)).toEqual(['a', 'b', 'c', 'd']);
    expect(pickWall([list('a')], 4)).toHaveLength(1);
  });
});
