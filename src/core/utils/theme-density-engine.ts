import type { ColorMode, DensityMode, ThemePalette } from '@/core/api/contracts';

export interface ThemeConfigInput {
  tenantTheme?: ThemePalette;
  personalTheme?: ThemePalette;
  mode: ColorMode;
  density: DensityMode;
}

export const DENSITY_SPEC: Record<DensityMode, { fontSize: string; radius: string; label: string }> = {
  comfortable: { fontSize: '16px', radius: '0.75rem', label: 'Comfortable' },
  normal: { fontSize: '14px', radius: '0.5rem', label: 'Normal' },
  compact: { fontSize: '12px', radius: '0.25rem', label: 'Compact' },
};

const appliedVars = new Set<string>();

function prefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveIsDark(mode: ColorMode): boolean {
  return mode === 'dark' || (mode === 'system' && prefersDark());
}

/** Relative luminance heuristic so primary-foreground always stays legible. */
function readableForeground(hex: string): string {
  const normalized = hex.trim().replace('#', '');
  const expand = normalized.length === 3 ? normalized.split('').map((c) => c + c).join('') : normalized;
  if (!/^[0-9a-fA-F]{6}$/.test(expand)) return '#ffffff';
  const channels = [0, 2, 4].map((offset) => parseInt(expand.slice(offset, offset + 2), 16) / 255);
  const [r, g, b] = channels.map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.62 ? '#0b1220' : '#ffffff';
}

function applyPalette(root: HTMLElement, palette: ThemePalette | undefined, fallbackPrimary?: string): void {
  const primary = palette?.primaryColor ?? fallbackPrimary;
  if (primary) {
    root.style.setProperty('--primary', primary);
    root.style.setProperty('--primary-foreground', readableForeground(primary));
    root.style.setProperty('--ring', primary);
    root.style.setProperty('--accent-foreground', primary);
  } else {
    root.style.removeProperty('--primary');
    root.style.removeProperty('--primary-foreground');
    root.style.removeProperty('--ring');
    root.style.removeProperty('--accent-foreground');
  }

  const nextVars = { ...(palette?.cssVars ?? {}) };
  for (const key of appliedVars) {
    if (!(key in nextVars)) {
      root.style.removeProperty(key);
      appliedVars.delete(key);
    }
  }
  for (const [rawKey, value] of Object.entries(nextVars)) {
    const cssVar = rawKey.startsWith('--') ? rawKey : `--${rawKey}`;
    root.style.setProperty(cssVar, value);
    appliedVars.add(cssVar);
  }
}

/**
 * Applies the three-tier theme (personal override > tenant brand > system default)
 * and the UI density scale to the <html> element.
 */
export function applyThemeAndDensityToDOM(config: ThemeConfigInput): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const dark = resolveIsDark(config.mode);
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';

  const density = DENSITY_SPEC[config.density] ?? DENSITY_SPEC.normal;
  root.style.fontSize = density.fontSize;
  root.style.setProperty('--radius', density.radius);
  root.dataset.density = config.density;

  const mergedPalette: ThemePalette = {
    primaryColor: config.personalTheme?.primaryColor ?? config.tenantTheme?.primaryColor,
    accentColor: config.personalTheme?.accentColor ?? config.tenantTheme?.accentColor,
    cssVars: { ...(config.tenantTheme?.cssVars ?? {}), ...(config.personalTheme?.cssVars ?? {}) },
  };

  applyPalette(root, mergedPalette);
}

export function subscribeToSystemAppearance(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', handler);
  return () => media.removeEventListener('change', handler);
}
