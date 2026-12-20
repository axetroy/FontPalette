import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as opentype from 'opentype.js';
import { woff2Decode } from 'woff-lib/woff2/decode';
import { describe, expect, it } from 'vitest';
import { BUILTIN_FONTS, getBuiltinFont } from '../src/data/builtinFonts';
import {
  buildCharRanges,
  COVERAGE_SPECS,
  computeCoverage,
  formatPercent,
  SUPPORT_THRESHOLD,
  missingGlyphs,
  supportLabel,
  supportedLabels,
} from '../src/data/coverage';
import { ensureFontRenderable } from '../src/engine/fontShaping';
import { computeLineMetrics, getFontLineMetrics } from '../src/engine/textMetrics';
import { detectFontFormatFromUrl, detectFormat, useFontStore } from '../src/store/useFontStore';
import {
  containsComplexScript,
  getPreset,
  LANGUAGE_PRESETS,
  MAX_FONTS,
  MAX_TEXT_LENGTH,
} from '../src/data/presets';
import {
  contrastRatio,
  DARK_PREVIEW_BG,
  getOverlapColors,
  LIGHT_PREVIEW_BG,
  normalizeHex,
  pickTextColor,
  resolveBgColor,
} from '../src/engine/color';
import { layoutCacheKey, LRUCache, PATH_CACHE_LIMIT } from '../src/engine/pathCache';

describe('LRUCache / pathCache', () => {
  it('evicts the least recently used entry', () => {
    const cache = new LRUCache<string, number>(3);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    expect(cache.get('a')).toBe(1);
    cache.set('d', 4);

    expect(cache.has('b')).toBe(false);
    expect(cache.has('a')).toBe(true);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);
    expect(cache.size).toBe(3);
  });

  it('keeps the default limit of 50 entries', () => {
    const cache = new LRUCache<number, number>(PATH_CACHE_LIMIT);
    for (let i = 0; i < 80; i += 1) cache.set(i, i);

    expect(PATH_CACHE_LIMIT).toBe(50);
    expect(cache.size).toBe(50);
    expect(cache.has(29)).toBe(false);
    expect(cache.has(30)).toBe(true);
    expect(cache.has(79)).toBe(true);
  });

  it('supports delete and clear', () => {
    const cache = new LRUCache<string, number>(5);
    cache.set('x', 1);
    cache.set('y', 2);
    expect(cache.delete('x')).toBe(true);
    expect(cache.delete('x')).toBe(false);
    cache.clear();
    expect(cache.size).toBe(0);
  });

  it('builds cache keys from font, size, width and text', () => {
    const base = layoutCacheKey('font1', 'Hello', 48, 400);
    expect(base).toBe(layoutCacheKey('font1', 'Hello', 48, 400.2));
    expect(base).not.toBe(layoutCacheKey('font2', 'Hello', 48, 400));
    expect(base).not.toBe(layoutCacheKey('font1', 'Hello', 49, 400));
    expect(base).not.toBe(layoutCacheKey('font1', 'Hello!', 48, 400));
    expect(base).not.toBe(layoutCacheKey('font1', 'Hello', 48, 320));
  });
});

describe('coverage', () => {
  it('covers 8 language ranges', () => {
    expect(COVERAGE_SPECS).toHaveLength(8);
    expect(COVERAGE_SPECS.map((spec) => spec.key)).toEqual([
      'en',
      'digits',
      'symbols',
      'zh',
      'ja',
      'ko',
      'ar',
      'ru',
    ]);
  });

  it('computes covered codepoints per language', () => {
    const coverage = computeCoverage((cp) => cp >= 0x30 && cp <= 0x39);
    const digits = coverage.find((item) => item.key === 'digits');
    expect(digits).toBeDefined();
    expect(digits?.covered).toBe(10);
    expect(digits?.total).toBe(10);
    expect(digits?.percent).toBe(100);
    expect(digits?.status).toBe('full');

    const zh = coverage.find((item) => item.key === 'zh');
    expect(zh?.covered).toBe(0);
    expect(zh?.percent).toBe(0);
    expect(zh?.status).toBe('none');
  });

  it('detects language support status', () => {
    // 只有 ASCII 字符的字体：英/数字/符号支持，其他语言不支持
    const ascii = computeCoverage((cp) => cp >= 0x20 && cp <= 0x7e);
    expect(supportLabel('full')).toBe('支持');
    expect(supportLabel('partial')).toBe('部分支持');
    expect(supportLabel('none')).toBe('不支持');
    expect(supportedLabels(ascii)).toEqual(['英文', '数字', '符号']);
    expect(ascii.find((item) => item.key === 'zh')?.status).toBe('none');
    expect(ascii.find((item) => item.key === 'ru')?.status).toBe('none');

    // 只包含一半数字样本：部分支持
    const halfDigits = computeCoverage((cp) => cp >= 0x30 && cp <= 0x34);
    const digits = halfDigits.find((item) => item.key === 'digits');
    expect(digits?.covered).toBe(5);
    expect(digits?.percent).toBe(50);
    expect(digits?.status).toBe('partial');
    expect(SUPPORT_THRESHOLD).toBe(90);

    // 西里尔字母：俄文支持
    const cyrillic = computeCoverage((cp) => (cp >= 0x0410 && cp <= 0x044f) || cp === 0x0401 || cp === 0x0451);
    expect(cyrillic.find((item) => item.key === 'ru')?.status).toBe('full');
    expect(supportedLabels(cyrillic)).toEqual(['俄文']);
  });

  it('merges covered codepoints into ranges', () => {
    const ranges = buildCharRanges({ 0x41: 1, 0x42: 2, 0x44: 3, 0x20: 0, 0x43: 4 });
    expect(ranges).toEqual([
      [0x41, 0x44],
    ]);
  });

  it('finds characters missing from the font', () => {
    const meta = { charRanges: [[0x41, 0x5a]] as Array<[number, number]> };
    expect(missingGlyphs(meta, 'ABC xyz')).toEqual(['x', 'y', 'z']);
    expect(missingGlyphs(meta, 'ABC ABC')).toEqual([]);
    expect(missingGlyphs({ charRanges: [] }, 'ABC')).toEqual([]);
  });

  it('detects the Latin-only Roboto Mono has no Chinese glyphs', () => {
    const filePath = path.resolve(process.cwd(), 'public/builtin-fonts/roboto-mono-regular.woff');
    const nodeBuffer = readFileSync(filePath);
    const arrayBuffer = nodeBuffer.buffer.slice(
      nodeBuffer.byteOffset,
      nodeBuffer.byteOffset + nodeBuffer.byteLength,
    ) as ArrayBuffer;
    const parsed = opentype.parse(arrayBuffer);
    const cmap = (parsed.tables as unknown as Record<string, { glyphIndexMap?: Record<number, number> }>)
      .cmap;
    const charRanges = buildCharRanges(cmap?.glyphIndexMap ?? {});

    expect(missingGlyphs({ charRanges }, '中文预览')).toHaveLength(4);
    expect(missingGlyphs({ charRanges }, 'FontPalette')).toEqual([]);
  });

  it('formats percentages for display', () => {
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent(0.05)).toBe('0.05%');
    expect(formatPercent(2.345)).toBe('2.3%');
    expect(formatPercent(42.6)).toBe('43%');
    expect(formatPercent(99.99)).toBe('100%');
  });
});

describe('language presets', () => {
  it('provides 8 presets inside the text limit', () => {
    expect(LANGUAGE_PRESETS).toHaveLength(9);
    expect(MAX_FONTS).toBe(4);
    for (const preset of LANGUAGE_PRESETS) {
      expect(preset.text.length).toBeLessThanOrEqual(MAX_TEXT_LENGTH);
      expect(passwordLikeText(preset.text)).toBe(true);
    }
  });

  it('returns the requested preset and falls back to English', () => {
    expect(getPreset('zh').label).toBe('中文');
    expect(getPreset('en').text).toBe('The quick brown fox jumps over the lazy dog');
  });

  it('detects complex scripts', () => {
    expect(containsComplexScript('أبجد هوز')).toBe(true);
    expect(containsComplexScript('Hello 世界')).toBe(false);
  });
});

function passwordLikeText(text: string): boolean {
  return text.trim().length > 0;
}

describe('builtin fonts', () => {
  it('lists unique built-in fonts with files on disk', () => {
    const ids = BUILTIN_FONTS.map((font) => font.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(BUILTIN_FONTS.length).toBeGreaterThanOrEqual(6);

    for (const font of BUILTIN_FONTS) {
      const filePath = path.resolve(process.cwd(), 'public/builtin-fonts', font.fileName);
      expect(existsSync(filePath), font.fileName).toBe(true);
      expect(getBuiltinFont(font.id)?.family).toBe(font.family);
    }
  });

  it('parses every built-in font with opentype.js', () => {
    for (const font of BUILTIN_FONTS) {
      const filePath = path.resolve(process.cwd(), 'public/builtin-fonts', font.fileName);
      const nodeBuffer = readFileSync(filePath);
      const arrayBuffer = nodeBuffer.buffer.slice(
        nodeBuffer.byteOffset,
        nodeBuffer.byteOffset + nodeBuffer.byteLength,
      ) as ArrayBuffer;
      const parsed = opentype.parse(arrayBuffer);
      expect(parsed.numGlyphs, font.family).toBeGreaterThan(0);
      expect(parsed.unitsPerEm, font.family).toBeGreaterThan(0);
    }
  });

  it('can generate glyph paths for every built-in font', () => {
    for (const font of BUILTIN_FONTS) {
      const filePath = path.resolve(process.cwd(), 'public/builtin-fonts', font.fileName);
      const nodeBuffer = readFileSync(filePath);
      const arrayBuffer = nodeBuffer.buffer.slice(
        nodeBuffer.byteOffset,
        nodeBuffer.byteOffset + nodeBuffer.byteLength,
      ) as ArrayBuffer;
      const parsed = opentype.parse(arrayBuffer);
      ensureFontRenderable(parsed);
      const pathData = parsed.getPath('The quick brown fox 0123', 0, 0, 48);
      expect(pathData.commands.length, font.family).toBeGreaterThan(0);
      expect(parsed.getAdvanceWidth('The quick brown fox', 48), font.family).toBeGreaterThan(0);
    }
  });
});

describe('recent fonts', () => {
  const entry = (fontFamily: string, addedAt: number) => ({
    fontFamily,
    fileName: `${fontFamily}.ttf`,
    fileSize: 1024,
    addedAt,
  });

  it('removes one entry and clears all entries', () => {
    useFontStore.setState({ recent: [entry('Alpha', 1), entry('Beta', 2)] });

    useFontStore.getState().removeRecent(entry('Alpha', 1));
    expect(useFontStore.getState().recent.map((item) => item.fontFamily)).toEqual(['Beta']);

    useFontStore.getState().clearRecent();
    expect(useFontStore.getState().recent).toEqual([]);
  });
});

describe('render mode', () => {
  it('switches between canvas and css rendering', () => {
    const store = useFontStore.getState();
    expect(store.renderMode).toBe('canvas');
    store.setRenderMode('css');
    expect(useFontStore.getState().renderMode).toBe('css');
    store.setRenderMode('canvas');
    expect(useFontStore.getState().renderMode).toBe('canvas');
  });
});

describe('line metrics (Canvas 与 CSS 共用)', () => {
  it('computes ascent, descent, line height and half leading', () => {
    // Roboto: ascender 1900, descender -500, unitsPerEm 2048, fontSize 48
    const metrics = getFontLineMetrics({ ascender: 1900, descender: -500, unitsPerEm: 2048 }, 48);
    expect(metrics.ascent).toBeCloseTo(44.53125, 4);
    expect(metrics.descent).toBeCloseTo(11.71875, 4);
    expect(metrics.lineHeight).toBeCloseTo((44.53125 + 11.71875) * 1.15, 4);
    expect(metrics.halfLeading).toBeCloseTo((metrics.lineHeight - metrics.ascent - metrics.descent) / 2, 6);
  });

  it('falls back to the minimum line height factor', () => {
    // (500 + 200) / 1000 * 1.15 = 0.805 < 1.1 → 使用最小行高
    const metrics = computeLineMetrics(500, -200, 1000, 100);
    expect(metrics.lineHeight).toBeCloseTo(110, 6);
    expect(metrics.halfLeading).toBeCloseTo((110 - 70) / 2, 6);
  });
});

describe('colors', () => {
  it('normalizes hex colors', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('#FFb7C5')).toBe('#ffb7c5');
    expect(normalizeHex('not-a-color')).toBe('#ffffff');
    expect(normalizeHex('')).toBe('#ffffff');
  });

  it('resolves preview background by mode', () => {
    expect(resolveBgColor('light', '#000000')).toBe(LIGHT_PREVIEW_BG);
    expect(resolveBgColor('dark', '#000000')).toBe(DARK_PREVIEW_BG);
    expect(resolveBgColor('custom', '#FFE4EC')).toBe('#ffe4ec');
  });

  it('picks text colors with WCAG AA contrast', () => {
    for (const background of [LIGHT_PREVIEW_BG, DARK_PREVIEW_BG, '#ffb7c5', '#87ceeb', '#5d4037', '#ffffff']) {
      const textColor = pickTextColor(background);
      expect(contrastRatio(textColor, background)).toBeGreaterThanOrEqual(4.5);
    }
    expect(pickTextColor(LIGHT_PREVIEW_BG)).toBe('#3e2723');
    expect(pickTextColor(DARK_PREVIEW_BG)).toBe('#fff9e6');
  });

  it('returns 4 distinct overlap colors for any background', () => {
    const light = getOverlapColors(LIGHT_PREVIEW_BG);
    const dark = getOverlapColors(DARK_PREVIEW_BG);
    expect(new Set(light).size).toBe(4);
    expect(new Set(dark).size).toBe(4);
    expect(light).not.toEqual(dark);
  });
});

describe('font format detection', () => {
  it('detects WOFF2 from extension and magic bytes', async () => {
    const byExt = new File([new Uint8Array([0, 0, 0, 0])], 'sample.woff2');
    expect(await detectFormat(byExt)).toBe('woff2');

    const magic = new Uint8Array([0x77, 0x4f, 0x46, 0x32]); // wOF2
    const byMagic = new File([magic], 'sample.bin');
    expect(await detectFormat(byMagic)).toBe('woff2');
  });

  it('detects WOFF, OTF and TTF', async () => {
    const woff = new File([new Uint8Array([0x77, 0x4f, 0x46, 0x46])], 'sample.woff');
    expect(await detectFormat(woff)).toBe('woff');

    const otf = new File([new Uint8Array([0x4f, 0x54, 0x54, 0x4f])], 'sample.otf');
    expect(await detectFormat(otf)).toBe('otf');

    const ttf = new File([new Uint8Array([0x00, 0x01, 0x00, 0x00])], 'sample.ttf');
    expect(await detectFormat(ttf)).toBe('ttf');
  });

  it('detects format from URLs', () => {
    expect(detectFontFormatFromUrl('https://example.com/font.woff2?x=1#y')).toBe('woff2');
    expect(detectFontFormatFromUrl('https://example.com/font.woff')).toBe('woff');
    expect(detectFontFormatFromUrl('https://example.com/font.otf')).toBe('otf');
    expect(detectFontFormatFromUrl('https://example.com/font.ttf')).toBe('ttf');
    expect(detectFontFormatFromUrl('https://example.com/font')).toBe('ttf');
  });
});

describe('woff2 decoding', () => {
  it('decodes and parses a real WOFF2 font', async () => {
    const filePath = path.resolve(process.cwd(), 'node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2');
    const nodeBuffer = readFileSync(filePath);
    const decoded = await woff2Decode(nodeBuffer);
    const arrayBuffer = decoded.buffer.slice(
      decoded.byteOffset,
      decoded.byteOffset + decoded.byteLength,
    ) as ArrayBuffer;
    const parsed = opentype.parse(arrayBuffer);

    expect(parsed.numGlyphs).toBeGreaterThan(0);
    expect(parsed.unitsPerEm).toBeGreaterThan(0);
  });
});
