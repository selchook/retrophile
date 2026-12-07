import { describe, expect, it, vi } from 'vitest';
import {
  artOrientation,
  canRequestFullscreen,
  enterPhoneLandscape,
  isPhone,
  lockLandscape,
  locksInFullscreen,
  MOBILE_QUERY,
  pausesGame,
  PHONE_MAX_SHORT_SIDE,
  playsLandscapeOnPhone,
  readDeviceTraits,
  showsRotateHint,
  stageOrientation,
  unlockOrientation,
} from './orientation';

// The adaptive-game contract shared with the studio (slice 5.34, docs/adr/0029): a phone is a
// touch-first device (no hover, coarse pointer) whose screen's short side is under 600 px.
describe('isPhone', () => {
  it('keeps the contract with the studio', () => {
    expect(MOBILE_QUERY).toBe('(hover: none) and (pointer: coarse)');
    expect(PHONE_MAX_SHORT_SIDE).toBe(600);
  });

  it('is true for touch-first screens under 600 px on the short side, held either way', () => {
    expect(isPhone({ mobile: true, screenWidth: 390, screenHeight: 844 })).toBe(true); // iPhone 13
    expect(isPhone({ mobile: true, screenWidth: 844, screenHeight: 390 })).toBe(true); // sideways
    expect(isPhone({ mobile: true, screenWidth: 412, screenHeight: 915 })).toBe(true); // Pixel
    expect(isPhone({ mobile: true, screenWidth: 599, screenHeight: 1000 })).toBe(true);
  });

  it('is false for tablets: a short side of 600 px or more', () => {
    expect(isPhone({ mobile: true, screenWidth: 600, screenHeight: 960 })).toBe(false);
    expect(isPhone({ mobile: true, screenWidth: 810, screenHeight: 1080 })).toBe(false); // iPad
    expect(isPhone({ mobile: true, screenWidth: 1080, screenHeight: 810 })).toBe(false);
  });

  it('is false for desktops, small windows and touch laptops with a mouse included', () => {
    expect(isPhone({ mobile: false, screenWidth: 1440, screenHeight: 900 })).toBe(false);
    expect(isPhone({ mobile: false, screenWidth: 390, screenHeight: 844 })).toBe(false);
  });
});

describe('readDeviceTraits', () => {
  it('has nothing to read on the server', () => {
    expect(readDeviceTraits()).toBeNull();
  });

  it('reads the media query and the screen size in a browser', () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal('window', { matchMedia });
    vi.stubGlobal('screen', { width: 390, height: 844 });
    try {
      expect(readDeviceTraits()).toEqual({ mobile: true, screenWidth: 390, screenHeight: 844 });
      expect(matchMedia).toHaveBeenCalledWith(MOBILE_QUERY);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('stageOrientation', () => {
  it('runs adaptive games portrait on a phone and landscape on desktops and tablets', () => {
    expect(stageOrientation('any', true)).toBe('portrait');
    expect(stageOrientation('any', false)).toBe('landscape');
  });

  it('keeps portrait and landscape games as they are on every device', () => {
    for (const phone of [true, false]) {
      expect(stageOrientation('portrait', phone)).toBe('portrait');
      expect(stageOrientation('landscape', phone)).toBe('landscape');
    }
  });
});

describe('artOrientation', () => {
  it('treats adaptive games art as landscape (the studio captures it so)', () => {
    expect(artOrientation('any')).toBe('landscape');
    expect(artOrientation('landscape')).toBe('landscape');
    expect(artOrientation('portrait')).toBe('portrait');
  });
});

describe('locksInFullscreen', () => {
  it('locks landscape games only', () => {
    expect(locksInFullscreen('landscape')).toBe(true);
    expect(locksInFullscreen('portrait')).toBe(false);
    expect(locksInFullscreen('any')).toBe(false);
  });
});

describe('lockLandscape', () => {
  it('asks the browser for landscape', async () => {
    const lock = vi.fn().mockResolvedValue(undefined);
    await expect(lockLandscape({ lock })).resolves.toBe(true);
    expect(lock).toHaveBeenCalledWith('landscape');
  });

  it('reports a refused lock (iOS Safari, desktop) without throwing', async () => {
    const lock = vi.fn().mockRejectedValue(new DOMException('not supported', 'NotSupportedError'));
    await expect(lockLandscape({ lock })).resolves.toBe(false);
  });

  it('does nothing where the API is missing', async () => {
    await expect(lockLandscape({})).resolves.toBe(false);
    await expect(lockLandscape(undefined)).resolves.toBe(false);
  });
});

describe('unlockOrientation', () => {
  it('releases the lock and never throws', () => {
    const unlock = vi.fn();
    unlockOrientation({ unlock });
    expect(unlock).toHaveBeenCalled();
    expect(() =>
      unlockOrientation({
        unlock: () => {
          throw new Error('no lock');
        },
      }),
    ).not.toThrow();
    expect(() => unlockOrientation(undefined)).not.toThrow();
  });
});

// Phone landscape mode (slice 5.69): landscape games fill a phone's screen sideways.
describe('playsLandscapeOnPhone', () => {
  it('is true for landscape games on a phone only', () => {
    expect(playsLandscapeOnPhone('landscape', true)).toBe(true);
  });

  it('leaves adaptive and portrait games and every desktop and tablet as they are', () => {
    expect(playsLandscapeOnPhone('any', true)).toBe(false);
    expect(playsLandscapeOnPhone('portrait', true)).toBe(false);
    for (const orientation of ['landscape', 'portrait', 'any'] as const) {
      expect(playsLandscapeOnPhone(orientation, false)).toBe(false);
    }
  });
});

describe('canRequestFullscreen', () => {
  const stage = { requestFullscreen: () => Promise.resolve() };

  it('needs both an enabled document and the element API', () => {
    expect(canRequestFullscreen({ fullscreenEnabled: true }, stage)).toBe(true);
  });

  it('is false on iPhone Safari (no element fullscreen) and where it is turned off', () => {
    expect(canRequestFullscreen({}, {})).toBe(false); // iPhone: neither exists
    expect(canRequestFullscreen({ fullscreenEnabled: false }, stage)).toBe(false); // in-app view
    expect(canRequestFullscreen({ fullscreenEnabled: true }, {})).toBe(false);
    expect(canRequestFullscreen(undefined, stage)).toBe(false);
    expect(canRequestFullscreen({ fullscreenEnabled: true }, null)).toBe(false);
  });
});

describe('enterPhoneLandscape', () => {
  it('goes fullscreen and locks landscape where the browser allows it (Android Chrome)', async () => {
    const calls: string[] = [];
    const stage = {
      requestFullscreen: vi.fn(() => {
        calls.push('fullscreen');
        return Promise.resolve();
      }),
    };
    const lock = vi.fn(() => {
      calls.push('lock');
      return Promise.resolve();
    });
    await expect(enterPhoneLandscape(stage, { fullscreenEnabled: true }, { lock })).resolves.toBe(
      'fullscreen',
    );
    expect(calls).toEqual(['fullscreen', 'lock']);
    expect(lock).toHaveBeenCalledWith('landscape');
  });

  it('asks for fullscreen synchronously, inside the player gesture', () => {
    const stage = { requestFullscreen: vi.fn(() => Promise.resolve()) };
    void enterPhoneLandscape(stage, { fullscreenEnabled: true }, {});
    expect(stage.requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('stays fullscreen when only the lock is refused (the rotate hint asks instead)', async () => {
    const stage = { requestFullscreen: () => Promise.resolve() };
    const lock = vi.fn().mockRejectedValue(new DOMException('no', 'NotSupportedError'));
    await expect(enterPhoneLandscape(stage, { fullscreenEnabled: true }, { lock })).resolves.toBe(
      'fullscreen',
    );
  });

  it('uses the in-page mode where fullscreen is missing (iPhone Safari)', async () => {
    const lock = vi.fn();
    await expect(enterPhoneLandscape({}, {}, { lock })).resolves.toBe('page');
    expect(lock).not.toHaveBeenCalled();
  });

  it('uses the in-page mode when fullscreen is refused (no gesture left, in-app browsers)', async () => {
    const stage = {
      requestFullscreen: vi.fn().mockRejectedValue(new TypeError('Permissions check failed')),
    };
    const lock = vi.fn();
    await expect(enterPhoneLandscape(stage, { fullscreenEnabled: true }, { lock })).resolves.toBe(
      'page',
    );
    expect(lock).not.toHaveBeenCalled();
  });

  it('uses the in-page mode without a stage', async () => {
    await expect(enterPhoneLandscape(null, { fullscreenEnabled: true }, {})).resolves.toBe('page');
  });
});

describe('showsRotateHint', () => {
  it('asks to turn the phone while either mode is on and the viewport is upright', () => {
    expect(showsRotateHint('page', true)).toBe(true);
    expect(showsRotateHint('fullscreen', true)).toBe(true);
  });

  it('goes away in landscape and never shows outside the mode', () => {
    expect(showsRotateHint('page', false)).toBe(false);
    expect(showsRotateHint('fullscreen', false)).toBe(false);
    expect(showsRotateHint('off', true)).toBe(false);
    expect(showsRotateHint('off', false)).toBe(false);
  });
});

describe('pausesGame', () => {
  const base = { online: false, playing: true, hidden: false, rotateHint: false };

  it('pauses a solo game while the tab is hidden or the rotate hint shows', () => {
    expect(pausesGame(base)).toBe(false);
    expect(pausesGame({ ...base, hidden: true })).toBe(true);
    expect(pausesGame({ ...base, rotateHint: true })).toBe(true);
    expect(pausesGame({ ...base, hidden: true, rotateHint: true })).toBe(true);
  });

  it('never pauses an online round or a game that is not playing yet', () => {
    expect(pausesGame({ ...base, online: true, hidden: true, rotateHint: true })).toBe(false);
    expect(pausesGame({ ...base, playing: false, hidden: true, rotateHint: true })).toBe(false);
  });
});
