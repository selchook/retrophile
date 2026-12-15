// Game orientation on the platform.
//
// Stage shape (slice 5.34, docs/adr/0029-adaptive-orientation.md): a manifest's `orientation: 'any'`
// means an adaptive game. It runs portrait (720×1280) on a phone and landscape (1280×720) on
// desktops and tablets, deciding once at boot inside its iframe with the same rule as `isPhone`.
// The player resolves its stage with that rule after mount (`useIsPhone`); the server render and
// the first paint use the landscape stage. Adaptive games' screenshot and card art are landscape.
//
// Fullscreen: a landscape game turns the phone sideways as soon as it goes fullscreen; portrait
// and adaptive games keep the device's own orientation.
//
// `screen.orientation.lock()` only works in fullscreen and only where the browser allows it
// (Chrome on Android; iOS Safari and desktop browsers refuse). A refusal is not an error here: the
// game simply stays in whatever orientation the device is in.
//
// Phone landscape mode (slice 5.69, ADR 0029 amendment): on a phone, a landscape game fills the
// screen as soon as the player starts it (the cover's Play, or the moment an online match's game
// opens). The stage asks for the browser's fullscreen and the landscape lock; where fullscreen is
// missing or refused (iPhone Safari, in-app browsers) the same stage element covers the viewport
// instead (the in-page mode). While the phone is held upright a rotate hint covers the game, and a
// solo game is paused under it.

export type GameOrientation = 'portrait' | 'landscape' | 'any';

/** Touch-first devices: no hover and a coarse pointer (phones and tablets). */
export const MOBILE_QUERY = '(hover: none) and (pointer: coarse)';

/** A touch-first device whose screen's short side is below this many CSS pixels is a phone. */
export const PHONE_MAX_SHORT_SIDE = 600;

/** What `isPhone` reads from the browser. */
export type DeviceTraits = { mobile: boolean; screenWidth: number; screenHeight: number };

/**
 * The phone rule of the adaptive-game contract shared with the studio (selchook/retrophile-games,
 * the game asks the identical question at boot): `MOBILE_QUERY` matches and the screen's short
 * side is under 600 px. Tablets (short side 600 px and more) and desktops, touch screens with a
 * mouse or trackpad included, are not phones. Never change it without the studio.
 */
export function isPhone({ mobile, screenWidth, screenHeight }: DeviceTraits): boolean {
  return mobile && Math.min(screenWidth, screenHeight) < PHONE_MAX_SHORT_SIDE;
}

/** The browser's traits for `isPhone`; null outside a browser (server render). */
export function readDeviceTraits(): DeviceTraits | null {
  if (typeof window === 'undefined' || typeof screen === 'undefined') return null;
  return {
    mobile: window.matchMedia?.(MOBILE_QUERY).matches ?? false,
    screenWidth: screen.width,
    screenHeight: screen.height,
  };
}

/**
 * The shape a game runs in, and so the player's stage: adaptive games are portrait on a phone and
 * landscape on desktops and tablets.
 */
export function stageOrientation(
  orientation: GameOrientation,
  phone: boolean,
): 'portrait' | 'landscape' {
  if (orientation === 'any') return phone ? 'portrait' : 'landscape';
  return orientation;
}

/**
 * The shape of a game's catalog art (`screenshot`, `card`): adaptive games are captured in
 * landscape by the studio, so only portrait games have portrait art.
 */
export function artOrientation(orientation: GameOrientation): 'portrait' | 'landscape' {
  return orientation === 'portrait' ? 'portrait' : 'landscape';
}

/** The part of `ScreenOrientation` used here; `lock` is missing from some DOM typings. */
export interface OrientationControl {
  lock?: (orientation: 'landscape') => Promise<void>;
  unlock?: () => void;
}

function control(): OrientationControl | undefined {
  if (typeof screen === 'undefined') return undefined;
  return screen.orientation as unknown as OrientationControl | undefined;
}

/**
 * Whether fullscreen should lock this game's orientation: landscape games only. An adaptive game
 * already runs in the shape that suits the device, so it is never locked.
 */
export function locksInFullscreen(orientation: GameOrientation): boolean {
  return orientation === 'landscape';
}

/** Turns the device to landscape. Returns whether the browser accepted the lock. */
export async function lockLandscape(
  target: OrientationControl | undefined = control(),
): Promise<boolean> {
  if (!target?.lock) return false;
  try {
    await target.lock('landscape');
    return true;
  } catch {
    return false;
  }
}

/** Releases a lock taken by `lockLandscape` (harmless when there is none). */
export function unlockOrientation(target: OrientationControl | undefined = control()): void {
  try {
    target?.unlock?.();
  } catch {
    // Nothing was locked, or the browser does not support it.
  }
}

/**
 * How a landscape game fills a phone (slice 5.69): `off` (the stage inside the page), `fullscreen`
 * (the browser's element fullscreen, landscape locked where allowed) or `page` (the in-page
 * full-screen mode: the same stage fixed over the whole viewport).
 */
export type PhoneLandscapeMode = 'off' | 'fullscreen' | 'page';

/**
 * Whether starting this game on this device enters the phone landscape mode: landscape games on a
 * phone only. Adaptive games already run portrait on a phone, portrait games keep their stage, and
 * desktops and tablets keep the stage inside the page.
 */
export function playsLandscapeOnPhone(orientation: GameOrientation, phone: boolean): boolean {
  return phone && orientation === 'landscape';
}

/** The parts of `document` and the stage element that element fullscreen needs. */
export interface FullscreenDocument {
  fullscreenEnabled?: boolean;
}
export interface FullscreenStage {
  requestFullscreen?: () => Promise<void> | void;
}

/**
 * Whether the browser offers element fullscreen for the stage. iPhone Safari has none (only video
 * fullscreen), and some in-app browsers turn it off (`fullscreenEnabled` false).
 */
export function canRequestFullscreen(
  doc: FullscreenDocument | undefined,
  stage: FullscreenStage | null | undefined,
): boolean {
  return Boolean(doc?.fullscreenEnabled) && typeof stage?.requestFullscreen === 'function';
}

/**
 * Enters the phone landscape mode. Call it inside the player's gesture: `requestFullscreen` is
 * called synchronously, before the first await. With fullscreen the device is then turned
 * sideways (`lockLandscape`; a refused lock leaves the rotate hint to ask the player). Without it,
 * or when the browser refuses it, the answer is the in-page mode.
 */
export async function enterPhoneLandscape(
  stage: FullscreenStage | null | undefined,
  doc: FullscreenDocument | undefined = typeof document === 'undefined' ? undefined : document,
  target: OrientationControl | undefined = control(),
): Promise<Exclude<PhoneLandscapeMode, 'off'>> {
  if (stage && canRequestFullscreen(doc, stage)) {
    try {
      await stage.requestFullscreen!();
      await lockLandscape(target);
      return 'fullscreen';
    } catch {
      // Refused (no user gesture left, an embedded view): the in-page mode still fills the screen.
    }
  }
  return 'page';
}

/** The rotate hint shows while the phone landscape mode is on and the viewport is upright. */
export function showsRotateHint(mode: PhoneLandscapeMode, portraitViewport: boolean): boolean {
  return mode !== 'off' && portraitViewport;
}

/**
 * Whether the player keeps the game paused (`GHA_PAUSE`, then `GHA_RESUME` when this turns false):
 * a solo game that is playing, while the tab is hidden or the rotate hint covers it. Online rounds
 * run for every player and are never paused by one page.
 */
export function pausesGame(state: {
  online: boolean;
  playing: boolean;
  hidden: boolean;
  rotateHint: boolean;
}): boolean {
  return !state.online && state.playing && (state.hidden || state.rotateHint);
}
