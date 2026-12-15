import { rankGames } from './rankings';
import {
  ARCADE_GAMES,
  FIXTURE_GAMES,
  SEED_GAMES,
  categorySlug,
  gameCategories,
  localizedAssetMap,
  parseGameManifest,
  pickLocalized,
  resolveAssetUrl,
  type GameCategory,
  type GameManifest,
  type CatalogRankings,
  type LocalizedAsset,
  type MaybeLocalizedAsset,
  type CatalogStatus,
  type Locale,
  type SeedGame,
} from '@ayvago/shared';
import { MAX_TABLE_SIZE, MIN_TABLE_SIZE } from '../netcode/table-data';
import { stageOrientation } from '../orientation';

// Catalog access layer. Pages only talk to these functions, so the seed data can be swapped
// for Firestore reads later without touching any page.

export type CatalogGame = {
  slug: string;
  repo: string;
  status: CatalogStatus;
  addedAt: string;
  featured: boolean;
  manifest: GameManifest;
  multiplayer: boolean;
  /** Online play at tables with a lobby (more than two players, or flagged like Tavla). */
  tables: boolean;
  // Absolute URL of the game's own cover image; null shows the generated placeholder.
  coverUrl: string | null;
  // Absolute URL of an in-game screenshot (Arcade theme tiles); null falls back to the cover.
  screenshotUrl: string | null;
  // Absolute URLs of the card art per locale (Minimal and Cartoon tiles, the landscape player
  // overlay; 640×360 and 1280×720). The art has the game's logo baked in, so a game may ship a
  // card per language; a single manifest ref becomes the English one (the fallback). A null
  // cardUrl falls back to the cover, and card2xUrl is only set together with cardUrl. Pick the
  // pair for a locale with gameCardArt().
  cardUrl: LocalizedAsset | null;
  card2xUrl: LocalizedAsset | null;
  // Absolute URLs of the portrait card art per locale (slice 5.35; 360×640 and 720×1280), in the
  // same shape and with the same rules as cardUrl / card2xUrl. Only adaptive games
  // (`orientation: 'any'`) use it, on a phone's portrait stage; pick the pair with
  // gamePortraitCardArt(), or let playerCardArt() choose between the two cards.
  cardPortraitUrl: LocalizedAsset | null;
  cardPortrait2xUrl: LocalizedAsset | null;
  // Absolute URLs of the game's own logo per locale (English required, the fallback); null draws
  // the title as text where the logo would go (the portrait player overlay). Pick one with
  // gameLogoUrl().
  logoUrl: LocalizedAsset | null;
};

export type GameArt = Pick<
  CatalogGame,
  | 'coverUrl'
  | 'screenshotUrl'
  | 'cardUrl'
  | 'card2xUrl'
  | 'cardPortraitUrl'
  | 'cardPortrait2xUrl'
  | 'logoUrl'
>;

/**
 * Resolves a game's images against its entry URL. `ownAssets` is false for games that are not
 * deployed with their assets yet (coming soon, generated covers): every URL is then null and the
 * tiles draw the generated placeholder.
 */
export function resolveGameArt(
  manifest: Pick<GameManifest, 'entry' | 'assets'>,
  ownAssets: boolean,
): GameArt {
  if (!ownAssets) {
    return {
      coverUrl: null,
      screenshotUrl: null,
      cardUrl: null,
      card2xUrl: null,
      cardPortraitUrl: null,
      cardPortrait2xUrl: null,
      logoUrl: null,
    };
  }
  const { cover, screenshot, card, card2x, cardPortrait, cardPortrait2x, logo } = manifest.assets;
  const resolve = (ref: string | undefined) => (ref ? resolveAssetUrl(manifest, ref) : null);
  const resolveLocalized = (ref: MaybeLocalizedAsset | undefined): LocalizedAsset | null => {
    if (!ref) return null;
    const { en, tr } = localizedAssetMap(ref);
    return {
      en: resolveAssetUrl(manifest, en),
      ...(tr ? { tr: resolveAssetUrl(manifest, tr) } : {}),
    };
  };
  const cardUrl = resolveLocalized(card);
  const cardPortraitUrl = resolveLocalized(cardPortrait);
  return {
    coverUrl: resolve(cover),
    screenshotUrl: resolve(screenshot),
    cardUrl,
    // The 2x art is only a sharper copy of the card: without the card there is nothing to sharpen.
    card2xUrl: cardUrl ? resolveLocalized(card2x) : null,
    cardPortraitUrl,
    // Likewise for the portrait card's sharper copy.
    cardPortrait2xUrl: cardPortraitUrl ? resolveLocalized(cardPortrait2x) : null,
    logoUrl: resolveLocalized(logo),
  };
}

function toCatalogGame(seed: SeedGame): CatalogGame {
  const parsed = parseGameManifest(seed.manifest);
  if (!parsed.ok) {
    const issues = parsed.issues.map((i) => `${i.path}: ${i.message}`).join('; ');
    throw new Error(`Invalid manifest for ${seed.slug}: ${issues}`);
  }
  const ownAssets = seed.status === 'live' && !seed.generatedCover;
  return {
    slug: seed.slug,
    repo: seed.repo,
    status: seed.status,
    addedAt: seed.addedAt,
    featured: seed.featured ?? false,
    manifest: parsed.manifest,
    multiplayer: parsed.manifest.players.max > 1,
    tables:
      parsed.manifest.players.max > 1 && (seed.tables === true || parsed.manifest.players.max > 2),
    // Coming-soon games are not deployed with their assets yet, so their asset URLs would 404.
    ...resolveGameArt(parsed.manifest, ownAssets),
  };
}

function includeDevGames(): boolean {
  return process.env.AYVAGO_DEV_GAMES === '1';
}

/**
 * Local testing only: AYVAGO_DEV_ENTRY_OVERRIDES="orb-surge=http://localhost:4202/,..." points
 * games at local builds and marks them live, so integration branches can be played inside the
 * platform before they are deployed. Ignored in production builds.
 */
export function parseEntryOverrides(raw: string | undefined): Map<string, string> {
  const overrides = new Map<string, string>();
  if (!raw || (process.env.NODE_ENV === 'production' && process.env.AYVAGO_DEV_GAMES !== '1')) {
    return overrides;
  }
  for (const pair of raw.split(',')) {
    const [slug, url] = pair.split('=').map((part) => part.trim());
    if (slug && url) overrides.set(slug, url);
  }
  return overrides;
}

/**
 * Local testing only: AYVAGO_DEV_ARCADE_ORIGIN="http://localhost:4173" points every Ayvago Arcade
 * game at a local build of selchook/retrophile-games (`npm run build && npx vite preview`), the same
 * way AYVAGO_DEV_ENTRY_OVERRIDES does for single games. Ignored in production builds.
 */
export function arcadeEntryOverrides(origin: string | undefined): Map<string, string> {
  const overrides = new Map<string, string>();
  if (!origin || (process.env.NODE_ENV === 'production' && process.env.AYVAGO_DEV_GAMES !== '1')) {
    return overrides;
  }
  const base = origin.replace(/\/+$/, '');
  for (const game of ARCADE_GAMES) overrides.set(game.slug, `${base}/games/${game.slug}/`);
  return overrides;
}

function applyOverride(seed: SeedGame, overrides: Map<string, string>): SeedGame {
  const entry = overrides.get(seed.slug);
  return entry ? { ...seed, status: 'live', manifest: { ...seed.manifest, entry } } : seed;
}

let cache: CatalogGame[] | null = null;

export function getAllGames(): CatalogGame[] {
  if (!cache) {
    const seeds = includeDevGames() ? [...FIXTURE_GAMES, ...SEED_GAMES] : SEED_GAMES;
    const overrides = new Map([
      ...arcadeEntryOverrides(process.env.AYVAGO_DEV_ARCADE_ORIGIN),
      ...parseEntryOverrides(process.env.AYVAGO_DEV_ENTRY_OVERRIDES),
    ]);
    cache = seeds.map((seed) => toCatalogGame(applyOverride(seed, overrides)));
  }
  return cache;
}

export function getGameBySlug(slug: string): CatalogGame | undefined {
  return getAllGames().find((game) => game.slug === slug);
}

export function getGamesByCategory(category: GameCategory): CatalogGame[] {
  return getAllGames().filter((game) => gameCategories(game.manifest).includes(category));
}

/** Games players can play now (coming-soon games have a page but no game yet). */
export function getLiveGames(): CatalogGame[] {
  return getAllGames().filter((game) => game.status === 'live');
}

export function getLiveGameCount(): number {
  return getLiveGames().length;
}

export function getFeaturedGames(): CatalogGame[] {
  return getAllGames().filter((game) => game.featured);
}

export function getNewestGames(): CatalogGame[] {
  return [...getAllGames()].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export function getMultiplayerGames(): CatalogGame[] {
  return getAllGames().filter((game) => game.multiplayer);
}

/**
 * Table games are played at tables with a lobby, quick play and invites (up to four seats, bots
 * fill the rest; docs/adr/0015, 0019): every game for more than two players, and two-player
 * games the studio flags (`tables: true`, Tavla: a two-seat table without bots, docs/adr/0026).
 * Other two-player games use a room.
 */
export function isTableGame(game: Pick<CatalogGame, 'tables'>): boolean {
  return game.tables;
}

/** Seats per table of a table game: the game's most players, two to four. */
export function tableSize(game: Pick<CatalogGame, 'manifest'>): number {
  return Math.max(MIN_TABLE_SIZE, Math.min(MAX_TABLE_SIZE, game.manifest.players.max));
}

export function getTableGames(): CatalogGame[] {
  return getAllGames().filter((game) => game.multiplayer && isTableGame(game));
}

// Related games: same category first, then the rest, excluding the game itself; best rated
// first within each group when rankings are available.
export function getRelatedGames(
  game: CatalogGame,
  rankings: CatalogRankings | null = null,
  limit = 6,
): CatalogGame[] {
  const others = rankGames(
    getAllGames().filter((g) => g.slug !== game.slug),
    rankings,
    'qualityScore',
  );
  const mine = new Set(gameCategories(game.manifest));
  const shares = (g: CatalogGame) => gameCategories(g.manifest).some((c) => mine.has(c));
  const same = others.filter(shares);
  const rest = others.filter((g) => !shares(g));
  return [...same, ...rest].slice(0, limit);
}

export function gameTitle(game: CatalogGame, locale: Locale): string {
  return pickLocalized(game.manifest.title, locale);
}

export function gameDescription(game: CatalogGame, locale: Locale): string {
  return pickLocalized(game.manifest.description, locale);
}

/** The game's logo for a locale (English when the locale has none), or null without a logo. */
export function gameLogoUrl(game: Pick<CatalogGame, 'logoUrl'>, locale: Locale): string | null {
  return game.logoUrl ? pickLocalized(game.logoUrl, locale) : null;
}

/** A card image and its optional 2x copy, absolute URLs; a null card shows the cover. */
export type CardArt = { card: string | null; card2x: string | null };

/**
 * One locale's card pair: the locale's card, else the English one. The 2x copy is the one in the
 * same language as the card, so a srcset never mixes two languages (a Turkish card without a
 * Turkish 2x copy is used on its own).
 */
function pickCardPair(card: LocalizedAsset | null, card2x: LocalizedAsset | null, locale: Locale) {
  if (!card) return { card: null, card2x: null };
  const language = card[locale] ? locale : 'en';
  return { card: card[language] ?? null, card2x: card2x?.[language] ?? null };
}

/** The 16:9 card art for a locale (see pickCardPair); null shows the cover. */
export function gameCardArt(
  game: Pick<CatalogGame, 'cardUrl' | 'card2xUrl'>,
  locale: Locale,
): CardArt {
  return pickCardPair(game.cardUrl, game.card2xUrl, locale);
}

/** The portrait card art (slice 5.35) for a locale, with the same language rule as the 16:9 card. */
export function gamePortraitCardArt(
  game: Pick<CatalogGame, 'cardPortraitUrl' | 'cardPortrait2xUrl'>,
  locale: Locale,
): CardArt {
  return pickCardPair(game.cardPortraitUrl, game.cardPortrait2xUrl, locale);
}

/**
 * The card art the player shows before Play (slice 5.35). An adaptive game (`orientation: 'any'`)
 * on a phone has a portrait stage (`stageOrientation`), and there it shows its portrait card when
 * it ships one. Everywhere else, and for fixed `portrait` and `landscape` games, the 16:9 card.
 * `portrait` says which of the two was picked.
 */
export function playerCardArt(
  game: { manifest: Pick<GameManifest, 'orientation'> } & Pick<
    CatalogGame,
    'cardUrl' | 'card2xUrl' | 'cardPortraitUrl' | 'cardPortrait2xUrl'
  >,
  locale: Locale,
  phone: boolean,
): CardArt & { portrait: boolean } {
  const portraitStage = stageOrientation(game.manifest.orientation, phone) === 'portrait';
  if (game.manifest.orientation === 'any' && portraitStage && game.cardPortraitUrl) {
    return { ...gamePortraitCardArt(game, locale), portrait: true };
  }
  return { ...gameCardArt(game, locale), portrait: false };
}

export function gamePath(game: CatalogGame): string {
  return `/games/${game.slug}`;
}

export function categoryPath(category: GameCategory): string {
  return `/c/${categorySlug(category)}`;
}

export type { CatalogStatus };
