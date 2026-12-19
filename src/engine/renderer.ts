import type { FontLayout, LoadedFont } from '../types/font';
import { getOverlapColors, pickTextColor } from './color';
import { requestFontLayout } from './fontWorkerClient';
import { inflateLayout, layoutCacheKey, PATH_CACHE } from './pathCache';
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

function drawLayout(
  ctx: CanvasRenderingContext2D,
  layout: FontLayout,
  color: string,
  originTop: number,
  left: number,
): void {
  ctx.save();
  ctx.fillStyle = color;
  // 与 CSS 行盒模型一致：半行距平分在行盒上下，使首行基线位置与 CSS 相同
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

  const colors = getOverlapColors(params.bgColor);
  layouts.forEach((layout, index) => {
    ctx.save();
    ctx.globalAlpha = 0.82;
    const offset = (lineHeight - layout.lineHeight) / 2;
    drawLayout(ctx, layout, colors[index % colors.length], PADDING_Y + offset, PADDING_X);
    ctx.restore();
  });
}
