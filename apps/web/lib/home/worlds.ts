/**
 * The landing page's worlds (slice 5.74, ADR 0037): a game, the character that stands for it and
 * the colours of its scene. The colours are art, like a game's card: they stay the same in every
 * theme, and the hero's text is white on them (`deep` keeps at least 4.5:1, see the test).
 * The characters are in public/home/cast, drawn by tools/home-cast.
 */
export type HomeWorld = {
  slug: string;
  cast: string;
  /** The scene's light and dark colours. */
  sky: string;
  deep: string;
  /** Where the face is on the still, for the round picker button (CSS background size and place). */
  face: { size: string; position: string };
};

export const HOME_WORLDS: HomeWorld[] = [
  {
    slug: 'trap-trail',
    cast: 'hero',
    sky: '#ff9d2e',
    deep: '#8f2a12',
    face: { size: '150%', position: '55% 14%' },
  },
  {
    slug: 'astro-crew',
    cast: 'panda',
    sky: '#6b4df0',
    deep: '#150a45',
    face: { size: '290%', position: '45% 24%' },
  },
  {
    slug: 'skate-street',
    cast: 'skater',
    sky: '#1fa3e8',
    deep: '#0a3570',
    face: { size: '150%', position: '52% 6%' },
  },
  {
    slug: 'monster-roundup',
    cast: 'frog',
    sky: '#12a594',
    deep: '#04343c',
    face: { size: '290%', position: '42% 33%' },
  },
  {
    slug: 'neon-ronin',
    cast: 'neon',
    sky: '#c21d7c',
    deep: '#1c0733',
    face: { size: '340%', position: '29% 1%' },
  },
  {
    slug: 'golden-podium',
    cast: 'adventurer',
    sky: '#2f9e4f',
    deep: '#0b3a26',
    face: { size: '165%', position: '46% 6%' },
  },
];

export const castStill = (cast: string) => `/home/cast/${cast}.webp`;
/** 335–600 KB each, so only the front character's is loaded, after the page is ready. */
export const castLoop = (cast: string) => `/home/cast/${cast}-loop.webp`;

/** Rows of the card wall, and how many different games a row carries. */
export const WALL_ROWS = 5;
export const WALL_PER_ROW = 4;

/**
 * Where a world stands on the turntable when `front` is in front: 0 front, ±1 beside it, ±2 out of
 * sight (every other world).
 */
export function castPlace(index: number, front: number, count: number): -2 | -1 | 0 | 1 | 2 {
  let place = (((index - front) % count) + count) % count;
  if (place > count / 2) place -= count;
  return Math.max(-2, Math.min(2, place)) as -2 | -1 | 0 | 1 | 2;
}

/** The wall's games: the most played first, then the featured, then the newest; no repeats. */
export function pickWall<T extends { slug: string }>(lists: T[][], size: number): T[] {
  const seen = new Set<string>();
  const picked: T[] = [];
  for (const item of lists.flat()) {
    if (picked.length === size) break;
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    picked.push(item);
  }
  return picked;
}
