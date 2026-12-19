import type { BgMode } from '../types/font';

export const LIGHT_PREVIEW_BG = '#fffdf7';
export const DARK_PREVIEW_BG = '#241c18';

const DARK_TEXT = '#3e2723';
const LIGHT_TEXT = '#fff9e6';

const OVERLAP_LIGHT = ['#c2185b', '#0b6e82', '#2b8a3e', '#b45309'];
const OVERLAP_DARK = ['#ff9ec0', '#87ceeb', '#98d8c8', '#ffd28a'];

export function normalizeHex(color: string): string {
  const value = (color || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    const [r, g, b] = value.slice(1).split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return '#ffffff';
}

export function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex);
  return [
    parseInt(normalized.slice(1, 3), 16),
    parseInt(normalized.slice(3, 5), 16),
    parseInt(normalized.slice(5, 7), 16),
  ];
}

function linearize(channel: number): number {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** 在深棕与暖白之间选择对比度更高的文字颜色，满足 WCAG AA */
export function pickTextColor(background: string): string {
  const bg = normalizeHex(background);
  return contrastRatio(DARK_TEXT, bg) >= contrastRatio(LIGHT_TEXT, bg) ? DARK_TEXT : LIGHT_TEXT;
}

export function resolveBgColor(mode: BgMode, custom: string): string {
  if (mode === 'dark') return DARK_PREVIEW_BG;
  if (mode === 'custom') return normalizeHex(custom);
  return LIGHT_PREVIEW_BG;
}

export function getOverlapColors(background: string): string[] {
  const isLightBg = relativeLuminance(background) > 0.4;
  return isLightBg ? OVERLAP_LIGHT : OVERLAP_DARK;
}
