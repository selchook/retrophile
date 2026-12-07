import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import { buildThemeCss, cssVarName, gameTokens } from './css';
import { themeBootstrapScript } from './preference';
import {
  COLOR_MODES,
  DEFAULT_MODE,
  DEFAULT_THEME,
  PIXEL_FONT,
  THEMES,
  THEME_IDS,
  colorsFor,
  normalizeThemeId,
  resolveMode,
  type ColorMode,
  type ColorTokens,
} from './tokens';

const combos = THEME_IDS.flatMap((id) =>
  COLOR_MODES.filter((mode) => THEMES[id].modes.includes(mode)).map((mode) => [id, mode] as const),
);

// [foreground, background, minimum ratio] — WCAG AA: 4.5 for text, 3 for large text and UI.
const PAIRS: [keyof ColorTokens, keyof ColorTokens, number][] = [
  ['text', 'bg', 4.5],
  ['text', 'surface', 4.5],
  ['text', 'surfaceRaised', 4.5],
  ['textMuted', 'bg', 4.5],
  ['textMuted', 'surface', 4.5],
  ['accentContrast', 'accent', 4.5],
  ['accent', 'bg', 3],
  ['accent', 'surface', 3],
  ['success', 'surface', 3],
  ['warning', 'surface', 3],
  ['danger', 'surface', 3],
  ['focusRing', 'bg', 3],
  ['rarityCommon', 'surface', 4.5],
  ['rarityRare', 'surface', 4.5],
  ['rarityEpic', 'surface', 4.5],
  ['rarityLegendary', 'surface', 4.5],
  ['rarityCommon', 'surfaceRaised', 4.5],
  ['rarityRare', 'surfaceRaised', 4.5],
  ['rarityEpic', 'surfaceRaised', 4.5],
  ['rarityLegendary', 'surfaceRaised', 4.5],
];

const RARITY = ['rarityCommon', 'rarityRare', 'rarityEpic', 'rarityLegendary'] as const;

/** `color-mix(in srgb, fg share%, bg)` for #rrggbb colours. */
function mix(fg: string, bg: string, share: number): string {
  const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [a, b] = [parts(fg), parts(bg)];
  return `#${a
    .map((v, i) => Math.round(v * share + b[i]! * (1 - share)))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

describe('theme contrast (WCAG AA)', () => {
  it('covers five theme/mode combinations', () => {
    expect(combos).toHaveLength(5);
  });

  it.each(combos)('%s / %s meets every contrast pair', (theme, mode) => {
    const c = colorsFor(theme, mode as ColorMode);
    const failures = PAIRS.filter(([fg, bg, min]) => contrastRatio(c[fg], c[bg]) < min).map(
      ([fg, bg, min]) => `${fg} on ${bg}: ${contrastRatio(c[fg], c[bg]).toFixed(2)} < ${min}`,
    );
    expect(failures).toEqual([]);
  });
});

describe('rarity chips', () => {
  // The chip (apps/web/components/account/progress.module.css .rarity) writes the tier colour on a
  // 14% tint of itself over the raised surface.
  it.each(combos)('%s / %s keeps the tier text readable on its own tint', (theme, mode) => {
    const c = colorsFor(theme, mode as ColorMode);
    for (const key of RARITY) {
      expect(contrastRatio(c[key], mix(c[key], c.surfaceRaised, 0.14)), key).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });
});

describe('resolveMode', () => {
  it('follows the system preference for two-mode themes', () => {
    expect(resolveMode('minimal', 'system', true)).toBe('dark');
    expect(resolveMode('minimal', 'system', false)).toBe('light');
  });

  it('forces the only available mode for single-mode themes', () => {
    expect(resolveMode('arcade', 'light', false)).toBe('dark');
    expect(resolveMode('arcade', 'system', false)).toBe('dark');
  });
});

describe('buildThemeCss', () => {
  const css = buildThemeCss();

  it('defines every semantic token for every theme', () => {
    for (const id of THEME_IDS) {
      expect(css).toContain(`[data-theme="${id}"]`);
    }
    for (const key of Object.keys(colorsFor('minimal', 'light'))) {
      expect(css).toContain(`${cssVarName(key)}:`);
    }
  });

  it('keeps the legacy GameHub Arena variable names', () => {
    expect(css).toContain('--bg-card:var(--surface)');
    expect(css).toContain('--text-dim:var(--text-muted)');
  });
});

describe('pixel font stacks', () => {
  it('put the Turkish İ face before Press Start 2P everywhere', () => {
    const stacks = THEME_IDS.flatMap((id) => [
      THEMES[id].type.fontDisplay,
      THEMES[id].type.fontMono,
    ]);
    const pixel = stacks.filter((stack) => stack.includes('Press Start 2P'));
    expect(pixel.length).toBeGreaterThan(0);
    for (const stack of pixel) {
      expect(stack).toBe(PIXEL_FONT);
      expect(stack.startsWith("'Ayvago Pixel TR', 'Press Start 2P',")).toBe(true);
    }
  });
});

describe('gameTokens', () => {
  it('resolves legacy names to concrete values', () => {
    const tokens = gameTokens('cartoon', 'light');
    expect(tokens['--bg-card']).toBe(colorsFor('cartoon', 'light').surface);
    expect(tokens['--accent']).toBe(colorsFor('cartoon', 'light').accent);
  });
});

describe('themeBootstrapScript', () => {
  it('is small enough to inline in <head>', () => {
    expect(themeBootstrapScript.length).toBeLessThan(600);
  });

  it('keeps the default mode without a cookie and follows the OS for a saved "system"', () => {
    const run = (cookie: string) => {
      const attrs: Record<string, string> = {
        'data-theme': DEFAULT_THEME,
        'data-mode': DEFAULT_MODE,
      };
      const root = {
        setAttribute: (name: string, value: string) => (attrs[name] = value),
        removeAttribute: (name: string) => delete attrs[name],
      };
      new Function('document', themeBootstrapScript)({ documentElement: root, cookie });
      return attrs;
    };
    expect(run('')).toEqual({ 'data-theme': 'minimal', 'data-mode': 'dark' });
    expect(run('ayvago-theme=minimal; ayvago-mode=system')).toEqual({ 'data-theme': 'minimal' });
    expect(run('ayvago-theme=arcade; ayvago-mode=dark')).toEqual({
      'data-theme': 'arcade',
      'data-mode': 'dark',
    });
    expect(run('ayvago-theme=retro')).toEqual({ 'data-theme': 'arcade', 'data-mode': 'dark' });
  });

  it('lets every theme override the default theme on :root', () => {
    const css = buildThemeCss();
    const rootRule = css.indexOf(':root,[data-theme="' + DEFAULT_THEME + '"]');
    expect(rootRule).toBeGreaterThan(-1);
    for (const id of THEME_IDS) {
      if (id === DEFAULT_THEME) continue;
      expect(css.indexOf('[data-theme="' + id + '"]{'), id).toBeGreaterThan(rootRule);
    }
  });
});

describe('retired themes', () => {
  it('reads the retired retro theme as arcade and unknown ids as nothing', () => {
    expect(normalizeThemeId('retro')).toBe('arcade');
    expect(normalizeThemeId('minimal')).toBe('minimal');
    expect(normalizeThemeId('nope')).toBeNull();
    expect(normalizeThemeId(undefined)).toBeNull();
  });

  it('defaults to the Minimal theme in dark colours (slice 5.68)', () => {
    expect(DEFAULT_THEME).toBe('minimal');
    expect(DEFAULT_MODE).toBe('dark');
    expect(THEMES.minimal.modes).toContain(DEFAULT_MODE);
    expect(themeBootstrapScript).toContain('"retro":"arcade"');
  });
});
