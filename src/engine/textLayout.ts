import type { LoadedFont } from '../types/font';
import {
  getFontLineMetrics,
  MIN_OVERLAP_HEIGHT,
  MIN_PANEL_HEIGHT,
  PADDING_Y,
  type LineMetrics,
} from './textMetrics';

/** 一份与渲染方式无关的文字排版结果：换行、行高度量、字体规格 */
export interface TextLayout {
  lines: string[];
  metrics: LineMetrics;
  /** Canvas `ctx.font` 规格，与 DOM 的 fontFamily / fontWeight / fontStyle 对应 */
  fontSpec: string;
  isRtl: boolean;
}

export interface OverlapLayout {
  layouts: TextLayout[];
  lineHeights: number[];
  offsets: number[];
  height: number;
}

const RTL_RE = /[\u0590-\u08FF]/;
const LAYOUT_CACHE_LIMIT = 100;
const layoutCache = new Map<string, TextLayout>();

export function textIsRtl(text: string): boolean {
  return RTL_RE.test(text);
}

export function buildFontSpec(font: LoadedFont, fontSize: number): string {
  const style = font.meta.style === 'Italic' ? 'italic ' : '';
  const weight = font.meta.weight ?? 400;
  const family = font.cssFamily ? `"${font.cssFamily}", sans-serif` : 'sans-serif';
  return `${style}${weight} ${fontSize}px ${family}`;
}

function splitParagraphs(text: string): string[] {
  const paragraphs = text.split(/\r?\n/);
  return paragraphs.length > 0 ? paragraphs : [''];
}

/** 用浏览器的字体度量按宽度贪心折行，Canvas 与 CSS 使用同一份结果 */
export function wrapByMeasure(
  ctx: CanvasRenderingContext2D,
  fontSpec: string,
  text: string,
  maxWidth: number,
): string[] {
  ctx.font = fontSpec;
  const result: string[] = [];
  for (const paragraph of splitParagraphs(text)) {
    if (paragraph === '') {
      result.push('');
      continue;
    }
    let line = '';
    for (const ch of Array.from(paragraph)) {
      const candidate = line + ch;
      if (line !== '' && ctx.measureText(candidate).width > maxWidth) {
        const breakAt = ch === ' ' ? -1 : line.lastIndexOf(' ');
        if (breakAt > 0) {
          result.push(line.slice(0, breakAt));
          line = `${line.slice(breakAt + 1)}${ch}`;
        } else {
          result.push(line);
          line = ch === ' ' ? '' : ch;
        }
      } else {
        line = candidate;
      }
    }
    if (line !== '') result.push(line);
  }
  return result.length > 0 ? result : [''];
}

let measureCtx: CanvasRenderingContext2D | null | undefined;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (measureCtx === undefined) {
    measureCtx =
      typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  }
  return measureCtx;
}

/** 计算文字排版（“浏览器渲染”版本：FontFace + 浏览器度量折行），带小型缓存 */
export function layoutText(
  font: LoadedFont,
  text: string,
  fontSize: number,
  maxWidth: number,
): TextLayout {
  const width = Math.max(Math.round(maxWidth), 40);
  const key = `${font.id}\u0001${font.cssFamily ?? ''}\u0001${fontSize}\u0001${width}\u0001${text}`;
  const cached = layoutCache.get(key);
  if (cached) return cached;

  const fontSpec = buildFontSpec(font, fontSize);
  const ctx = getMeasureContext();
  const lines = ctx ? wrapByMeasure(ctx, fontSpec, text, width) : splitParagraphs(text);
  const layout: TextLayout = {
    lines,
    metrics: getFontLineMetrics(font.meta, fontSize),
    fontSpec,
    isRtl: textIsRtl(text),
  };

  layoutCache.set(key, layout);
  if (layoutCache.size > LAYOUT_CACHE_LIMIT) {
    const oldest = layoutCache.keys().next().value;
    if (oldest !== undefined) layoutCache.delete(oldest);
  }
  return layout;
}

/** 单字体面板高度，Canvas 与 CSS 共用 */
export function singlePanelHeight(layout: TextLayout): number {
  return Math.max(
    Math.round(PADDING_Y * 2 + Math.max(layout.lines.length, 1) * layout.metrics.lineHeight),
    MIN_PANEL_HEIGHT,
  );
}

/** 重叠模式共用的层偏移与面板高度，Canvas 与 CSS 共用 */
export function layoutOverlap(
  fonts: LoadedFont[],
  text: string,
  fontSize: number,
  maxWidth: number,
): OverlapLayout {
  const layouts = fonts.map((font) => layoutText(font, text, fontSize, maxWidth));
  const lineHeights = layouts.map((layout) => layout.metrics.lineHeight);
  const maxLineHeight = Math.max(...lineHeights, fontSize * 1.1);
  const offsets = lineHeights.map((lineHeight) => (maxLineHeight - lineHeight) / 2);
  const contentBottom = Math.max(
    ...layouts.map((layout, index) => offsets[index] + Math.max(layout.lines.length, 1) * lineHeights[index]),
    0,
  );
  return {
    layouts,
    lineHeights,
    offsets,
    height: Math.max(Math.round(PADDING_Y * 2 + contentBottom), MIN_OVERLAP_HEIGHT),
  };
}
