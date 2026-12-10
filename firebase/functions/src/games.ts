import {
  achievementContext as buildAchievementContext,
  type AchievementContext,
} from '../../../packages/shared/src/achievements';
import { logger } from 'firebase-functions';
import {
  calibrationEndsAt,
  gameModes,
  type ModeId,
} from '../../../packages/shared/src/leaderboard';
import {
  gameCategories,
  modeBoardsSchema,
  scoringSchema,
  type GameManifest,
  type ModeBoard,
} from '../../../packages/shared/src/manifest';
import {
  FIXTURE_GAMES,
  SEED_GAMES,
  type SeedGame,
} from '../../../packages/shared/src/seed-catalog';

// Games that accept score sessions, keyed by manifest id (also the Firestore id under
// leaderboards/). Read from the seed catalog until the catalog moves to Firestore.

export type LeaderboardGame = {
  gameId: string;
  slug: string;
  scoring: GameManifest['scoring'];
  /** Every category the game is listed under (progress: all-rounder, category mastery). */
  categories: string[];
  /** Until this time the scoring limits only flag suspicious scores (docs/specs/leaderboards.md §7). */
  calibrationEndsAt: number;
  /**
   * The game's mode boards in order, the default board first (docs/adr/0032-mode-boards.md);
   * empty for a game with one board. Read a run's board with resolveModeBoard.
   */
  boards: ModeBoard[];
  /** Every board as a mode id, the default board (null) first: [null] for one board. */
  modes: ModeId[];
};

function toGame(seed: SeedGame): LeaderboardGame {
  // A malformed list (the studio validates it first) leaves the game with its one board.
  const parsed = modeBoardsSchema.optional().safeParse(seed.manifest.boards);
  if (!parsed.success) logger.warn('Mode boards ignored', { gameId: seed.manifest.id });
  const boards = (parsed.success ? parsed.data : undefined) ?? [];
  return {
    gameId: seed.manifest.id,
    slug: seed.slug,
    scoring: scoringSchema.parse(seed.manifest.scoring),
    categories: gameCategories(seed.manifest),
    calibrationEndsAt: calibrationEndsAt(seed.addedAt),
    boards,
    modes: gameModes(boards),
  };
}

let games: Map<string, LeaderboardGame> | null = null;
let context: AchievementContext | null = null;

function all(): Map<string, LeaderboardGame> {
  if (!games) {
    // The local fixture game only exists in the emulator, where the tests and local runs use it.
    const seeds =
      process.env.FUNCTIONS_EMULATOR === 'true' ? [...FIXTURE_GAMES, ...SEED_GAMES] : SEED_GAMES;
    games = new Map(
      seeds
        .filter((seed) => seed.status === 'live')
        .map((seed) => [seed.manifest.id, toGame(seed)]),
    );
  }
  return games;
}

export function leaderboardGame(gameId: string): LeaderboardGame | undefined {
  return all().get(gameId);
}

export function leaderboardGames(): LeaderboardGame[] {
  return [...all().values()];
}

/** What achievements are measured against: the live catalog's categories and games. */
export function achievementContext(): AchievementContext {
  if (!context) {
    context = buildAchievementContext(
      leaderboardGames().map((game) => ({ id: game.gameId, categories: game.categories })),
    );
  }
  return context;
}
