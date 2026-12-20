import type { FontLayout, LoadedFont } from '../types/font';
import { getOverlapColors, pickTextColor } from './color';
import { requestFontLayout } from './fontWorkerClient';
import { inflateLayout, layoutCacheKey, PATH_CACHE } from './pathCache';
import {
  layoutOverlap,
  layoutText,
  singlePanelHeight,
  type TextLayout,
} from './textLayout';
import {
  MIN_OVERLAP_HEIGHT,
  MIN_PANEL_HEIGHT,
  PADDING_X,
  PADDING_Y,
} from './textMetrics';

export interface PreviewParams {
  text: string;
  fontSize: number;
  bgColor: string;
}

function devicePixelRatio(): number {
  return typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 1) : 1;
}

async function getFontLayout(
  fontId: string,
  text: string,
  fontSize: number,
  maxWidth: number,
): Promise<FontLayout> {
  const key = layoutCacheKey(fontId, text, fontSize, maxWidth);
  const cached = PATH_CACHE.get(key);
  if (cached) return cached;

  const raw = await requestFontLayout(fontId, text, fontSize, maxWidth);
  const layout = inflateLayout(raw);
  PATH_CACHE.set(key, layout);
  return layout;
}

function prepareCanvas(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
): CanvasRenderingContext2D | null {
  const dpr = devicePixelRatio();
  const pixelWidth = Math.max(1, Math.floor(cssWidth * dpr));
  const pixelHeight = Math.max(1, Math.floor(cssHeight * dpr));
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  canvas.style.height = `${Math.round(cssHeight)}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  return ctx;
}

const renderTokens = new WeakMap<HTMLCanvasElement, number>();

function nextToken(canvas: HTMLCanvasElement): number {
  const token = (renderTokens.get(canvas) ?? 0) + 1;
  renderTokens.set(canvas, token);
  return token;
}

function isCurrentToken(canvas: HTMLCanvasElement, token: number): boolean {
  return renderTokens.get(canvas) === token;
}

/**
 * 用浏览器字体引擎（Canvas fillText）绘制已排版的文字。
 * 与 CSS 渲染共用排版结果、基线、行高与字重，保证切换时画面一致。
 */
export function drawTextLayout(
  ctx: CanvasRenderingContext2D,
  layout: TextLayout,
  color: string,
  originTop: number,
  left: number,
  panelWidth: number,
  alpha: number,
): void {
  ctx.save();
  ctx.font = layout.fontSpec;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.textBaseline = 'alphabetic';
  ctx.direction = layout.isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = layout.isRtl ? 'right' : 'left';
  const drawX = layout.isRtl ? panelWidth - left : left;
  let baseline = originTop + layout.metrics.halfLeading + layout.metrics.ascent;
  for (const line of layout.lines) {
    ctx.fillText(line, drawX, baseline);
    baseline += layout.metrics.lineHeight;
  }
  ctx.restore();
}

function drawLayout(
  ctx: CanvasRenderingContext2D,
  layout: FontLayout,
  color: string,
  originTop: number,
  left: number,
): void {
  ctx.save();
  ctx.fillStyle = color;
  const halfLeading = Math.max((layout.lineHeight - layout.ascent - layout.descent) / 2, 0);
  let baseline = originTop + halfLeading + layout.ascent;
  for (const line of layout.lines) {
    ctx.save();
    ctx.translate(left, baseline);
    line.path.draw(ctx);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    baseline += layout.lineHeight;
  }
  ctx.restore();
}

/** 绘制单个字体面板（并排 / 逐行模式共用） */
export async function drawFontPanel(
  canvas: HTMLCanvasElement,
  font: LoadedFont,
  params: PreviewParams,
  cssWidth: number,
): Promise<void> {
  const token = nextToken(canvas);
  if (cssWidth <= 0) return;

  const maxWidth = Math.max(cssWidth - PADDING_X * 2, 40);

  // 字体已在浏览器注册：与 CSS 渲染使用同一排版并用 fillText 绘制
  if (font.cssFamily) {
    const layout = layoutText(font, params.text, params.fontSize, maxWidth);
    if (!isCurrentToken(canvas, token)) return;
    const height = singlePanelHeight(layout);
    const ctx = prepareCanvas(canvas, cssWidth, height);
    if (!ctx) return;

    ctx.fillStyle = params.bgColor;
    ctx.fillRect(0, 0, cssWidth, height);
    drawTextLayout(ctx, layout, pickTextColor(params.bgColor), PADDING_Y, PADDING_X, cssWidth, 1);
    return;
  }

  // 字体无法注册为 FontFace 时的回退：opentype.js 字形路径
  let layout: FontLayout;
  try {
    layout = await getFontLayout(font.id, params.text, params.fontSize, maxWidth);
  } catch {
    return;
  }
  if (!isCurrentToken(canvas, token)) return;

  const lineCount = Math.max(layout.lines.length, 1);
  const height = Math.max(PADDING_Y * 2 + lineCount * layout.lineHeight, MIN_PANEL_HEIGHT);
  const ctx = prepareCanvas(canvas, cssWidth, height);
  if (!ctx) return;

  ctx.fillStyle = params.bgColor;
  ctx.fillRect(0, 0, cssWidth, height);
  drawLayout(ctx, layout, pickTextColor(params.bgColor), PADDING_Y, PADDING_X);
}

/** 绘制重叠对比面板：所有字体叠印在同一画布，用不同颜色区分 */
export async function drawOverlapPanel(
  canvas: HTMLCanvasElement,
  fonts: LoadedFont[],
  params: PreviewParams,
  cssWidth: number,
): Promise<void> {
  const token = nextToken(canvas);
  if (cssWidth <= 0 || fonts.length === 0) return;

  const maxWidth = Math.max(cssWidth - PADDING_X * 2, 40);
  const colors = getOverlapColors(params.bgColor);

  // 全部字体都已在浏览器注册：与 CSS 重叠模式共用排版并用 fillText 绘制
  if (fonts.every((font) => font.cssFamily)) {
    const overlap = layoutOverlap(fonts, params.text, params.fontSize, maxWidth);
    if (!isCurrentToken(canvas, token)) return;
    const ctx = prepareCanvas(canvas, cssWidth, overlap.height);
    if (!ctx) return;

    ctx.fillStyle = params.bgColor;
    ctx.fillRect(0, 0, cssWidth, overlap.height);
    overlap.layouts.forEach((layout, index) => {
      drawTextLayout(
        ctx,
        layout,
        colors[index % colors.length],
        PADDING_Y + overlap.offsets[index],
        PADDING_X,
        cssWidth,
        0.82,
      );
    });
    return;
  }

  // 回退：opentype.js 字形路径
  let layouts: FontLayout[];
  try {
    layouts = await Promise.all(
      fonts.map((font) => getFontLayout(font.id, params.text, params.fontSize, maxWidth)),
    );
  } catch {
    return;
  }
  if (!isCurrentToken(canvas, token)) return;

  const maxLines = Math.max(...layouts.map((layout) => Math.max(layout.lines.length, 1)), 1);
  const lineHeight = Math.max(...layouts.map((layout) => layout.lineHeight), params.fontSize * 1.1);
  const height = Math.max(PADDING_Y * 2 + maxLines * lineHeight, MIN_OVERLAP_HEIGHT);
  const ctx = prepareCanvas(canvas, cssWidth, height);
  if (!ctx) return;

  ctx.fillStyle = params.bgColor;
  ctx.fillRect(0, 0, cssWidth, height);
  layouts.forEach((layout, index) => {
    ctx.save();
    ctx.globalAlpha = 0.82;
    const offset = (lineHeight - layout.lineHeight) / 2;
    drawLayout(ctx, layout, colors[index % colors.length], PADDING_Y + offset, PADDING_X);
    ctx.restore();
  });
}
