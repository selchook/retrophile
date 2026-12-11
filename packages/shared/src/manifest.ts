import { z } from 'zod';
import { GAME_CATEGORIES, type GameCategory } from './categories';
import type { Locale } from './locales';

// Schema for ayvago.json, the manifest every game serves from its own origin.
// The import CLI, the admin panel and (later) developer submissions all validate against it.

// Game-provided text per platform locale. English is required (it is the fallback locale);
// other supported locales are optional and fall back to English when missing.
const localizedText = z.strictObject({
  en: z.string().trim().min(1),
  tr: z.string().trim().min(1).optional(),
});

// Placement ids such as "continue" or "double_reward"; reported in ad analytics.
const placementId = z.string().regex(/^[a-z][a-z0-9_]{1,31}$/, 'placement must be snake_case');

// Assets may be absolute https URLs or paths relative to the game's origin ("/ayvago/icon-512.png").
const assetRef = z
  .string()
  .refine(
    (value) => value.startsWith('/') || isAllowedUrl(value),
    'asset must be a path or https URL',
  );

// An asset with a version per platform locale, like localizedText: English is required (the
// fallback), other locales are optional.
const localizedAsset = z.strictObject({
  en: assetRef,
  tr: assetRef.optional(),
});

// An asset that may be localized: a single ref for every locale, or a localized map. Used for
// images with text baked in (the card art carries the game's logo).
const maybeLocalizedAsset = z.union([assetRef, localizedAsset], {
  error: 'asset must be a path, an https URL or an { en, tr? } map of them',
});

function isAllowedUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol === 'https:') return true;
  // Plain http is only acceptable for local development builds.
  return url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
}

export const SCORE_SUBMIT_MODES = ['end', 'progress'] as const;

export const scoringSchema = z
  .strictObject({
    metric: z.string().regex(/^[a-z][a-z0-9_]{1,31}$/),
    order: z.enum(['asc', 'desc']),
    format: z.enum(['number', 'time']),
    label: localizedText,
    // When true the leaderboard sums results (e.g. total wins) instead of keeping the best one.
    accumulate: z.boolean().default(false),
    // Anti-cheat limits checked by the finishSession function; calibrated during internal testing.
    minDurationMs: z.number().int().nonnegative(),
    maxPerSecond: z.number().positive(),
    maxScore: z.number().positive(),
    // How the game reports its score (docs/adr/0036-progress-scores.md). 'end': the score of a run
    // is the one in GHA_END. 'progress': an endless game whose score is a running total that only
    // rises (kept across visits in the game's own save); it reports the total with GHA_SCORE
    // whenever it changes, and a run the player leaves without GHA_END is finished with the last
    // score it reported. finishSession then judges the gain over the player's best.
    submit: z.enum(SCORE_SUBMIT_MODES).default('end'),
  })
  .refine((s) => !(s.accumulate && s.format === 'time'), {
    message: 'time-based scores cannot accumulate',
    path: ['accumulate'],
  })
  // A running total is already the player's sum, and it only rises: summing or ranking it low
  // to high would be meaningless.
  .refine((s) => !(s.submit === 'progress' && s.accumulate), {
    message: 'progress scores cannot accumulate',
    path: ['submit'],
  })
  .refine((s) => !(s.submit === 'progress' && s.order !== 'desc'), {
    message: 'progress scores must rank high to low (order desc)',
    path: ['submit'],
  });

/** How a game reports its score: on GHA_END only, or as a running total (GHA_SCORE). */
export type ScoreSubmitMode = (typeof SCORE_SUBMIT_MODES)[number];

/** The submit mode of a game's scoring, 'end' when the manifest leaves it out. */
export function scoreSubmitMode(scoring: { submit?: ScoreSubmitMode }): ScoreSubmitMode {
  return scoring.submit ?? 'end';
}

// A mode board's id (docs/adr/0032-mode-boards.md): sent by the game in GHA_END `board`
// (protocol 2.9) and part of the board's Firestore key, so it stays short and plain.
export const MODE_BOARD_ID = /^[a-z0-9-]{1,24}$/;

// Separate leaderboards for game modes whose scores are not comparable (a campaign and an endless
// mode, a 9-hole and an 18-hole round): 2 to 4 boards in display order, the first one the default
// board. A game without `boards` has one leaderboard, as before.
export const modeBoardsSchema = z
  .array(
    z.strictObject({
      id: z.string().regex(MODE_BOARD_ID, 'board id must be 1-24 lowercase letters, digits or -'),
      title: localizedText,
    }),
  )
  .min(2)
  .max(4)
  .refine((boards) => new Set(boards.map((board) => board.id)).size === boards.length, {
    message: 'board ids must be unique',
  });

export const gameManifestSchema = z
  .strictObject({
    $schema: z.string().optional(),
    // Lowercase alphanumeric, no hyphens: also used as the Firestore document id.
    id: z.string().regex(/^[a-z0-9]{3,32}$/, 'id must be 3-32 lowercase letters or digits'),
    title: localizedText,
    description: localizedText,
    // Primary category (icon, breadcrumb); "categories" lists every category the game is shown
    // under, primary included. Without it the game is listed under its primary category only.
    category: z.enum(GAME_CATEGORIES),
    categories: z.array(z.enum(GAME_CATEGORIES)).min(1).max(GAME_CATEGORIES.length).optional(),
    tags: z
      .array(z.string().regex(/^[a-z0-9-]{2,24}$/))
      .max(10)
      .default([]),
    entry: z.string().refine(isAllowedUrl, 'entry must be an https URL'),
    orientation: z.enum(['portrait', 'landscape', 'any']),
    input: z.array(z.enum(['touch', 'mouse', 'keyboard', 'gamepad', 'gyroscope'])).min(1),
    players: z.strictObject({
      min: z.number().int().min(1),
      max: z.number().int().max(8),
    }),
    scoring: scoringSchema,
    // Mode boards (protocol 2.9): optional; every board uses the game's `scoring`.
    boards: modeBoardsSchema.optional(),
    ads: z
      .strictObject({
        rewarded: z.array(placementId).default([]),
        interstitial: z.array(placementId).default([]),
      })
      .default({ rewarded: [], interstitial: [] }),
    ageRating: z.enum(['3+', '7+', '12+', '16+', '18+']),
    sdkVersion: z.literal(2),
    assets: z.strictObject({
      icon: assetRef,
      cover: assetRef,
      preview: assetRef.optional(),
      // An in-game screenshot in the game's orientation; the Arcade theme's tiles show it.
      screenshot: assetRef.optional(),
      // Card art for the catalog tiles of the Minimal and Cartoon themes: in-game frames with a
      // small logo and no text block, 640×360 WebP. Without it the tiles show the cover. One ref
      // for every locale, or a `{ en, tr? }` map when the logo in the art is localized (English
      // required, the fallback).
      card: maybeLocalizedAsset.optional(),
      // The same card art at 1280×720 WebP for dense screens, in the same shape; only used
      // together with `card`, and only in the language of the card it sharpens.
      card2x: maybeLocalizedAsset.optional(),
      // Portrait card art for adaptive games (`orientation: 'any'`), shown on phones, where they
      // run in portrait: an in-game frame from a phone (portrait) run with the small game logo,
      // 360×640 WebP. One ref or a `{ en, tr? }` map, like `card`. Without it phones show `card`.
      cardPortrait: maybeLocalizedAsset.optional(),
      // The same portrait card art at 720×1280 WebP for dense screens, in the same shape; only
      // used together with `cardPortrait`, and only in the language of the card it sharpens.
      cardPortrait2x: maybeLocalizedAsset.optional(),
      // The game's own logo (its title art, may include an emblem) per locale, English required:
      // a transparent PNG of at most 640×320, drawn over in-game art such as the player overlay
      // before Play. Other locales fall back to English; without a logo the platform writes the
      // title as text there.
      logo: localizedAsset.optional(),
    }),
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'version must be semver (x.y.z)'),
    // Enables ?ayvagoTest=... hooks used by the automated harness; ignored in production.
    testHooks: z.boolean().default(false),
  })
  .refine((m) => m.players.max >= m.players.min, {
    message: 'players.max must be >= players.min',
    path: ['players', 'max'],
  })
  .refine((m) => !m.categories || m.categories.includes(m.category), {
    message: 'categories must include the primary category',
    path: ['categories'],
  });

export type LocalizedText = z.infer<typeof localizedText>;
export type ModeBoard = z.infer<typeof modeBoardsSchema>[number];
export type LocalizedAsset = z.infer<typeof localizedAsset>;
export type MaybeLocalizedAsset = z.infer<typeof maybeLocalizedAsset>;
export type GameManifest = z.infer<typeof gameManifestSchema>;
export type GameManifestInput = z.input<typeof gameManifestSchema>;

export type ManifestResult =
  { ok: true; manifest: GameManifest } | { ok: false; issues: { path: string; message: string }[] };

export function parseGameManifest(input: unknown): ManifestResult {
  const result = gameManifestSchema.safeParse(input);
  if (result.success) return { ok: true, manifest: result.data };
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({
      path: issue.path.map(String).join('.') || '(root)',
      message: issue.message,
    })),
  };
}

// Every category a game is listed under, primary first.
export function gameCategories(
  manifest: Pick<GameManifest, 'category' | 'categories'>,
): GameCategory[] {
  const rest = (manifest.categories ?? []).filter((c) => c !== manifest.category);
  return [manifest.category, ...rest];
}

// Resolves an asset reference from the manifest against the game's entry URL.
export function resolveAssetUrl(manifest: Pick<GameManifest, 'entry'>, ref: string): string {
  return new URL(ref, manifest.entry).toString();
}

// A localized asset as a map: a single ref becomes the English (fallback) version.
export function localizedAssetMap(ref: MaybeLocalizedAsset): LocalizedAsset {
  return typeof ref === 'string' ? { en: ref } : ref;
}

// Picks the text (or a localized asset) for a locale, falling back to English.
export function pickLocalized(text: LocalizedText | LocalizedAsset, locale: Locale): string {
  return text[locale] ?? text.en;
}
