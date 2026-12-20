import type { FontLayout, LoadedFont } from '../types/font';
import { missingGlyphs } from '../data/coverage';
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
  // 按位图的真实 CSS 尺寸显示，不让浏览器把位图拉伸到容器宽度；
  // 拉伸会让右侧字符相对 CSS 渲染偏移最多一个像素
  canvas.style.width = `${pixelWidth / dpr}px`;
  canvas.style.height = `${pixelHeight / dpr}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  return ctx;
}

const renderTokens = new WeakMap<HTMLCanvasElement, number>();
const baselineCache = new Map<string, number>();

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
  missing: Set<string> = new Set(),
): void {
  ctx.save();
  ctx.font = layout.fontSpec;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.textBaseline = 'alphabetic';
  ctx.direction = layout.isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = layout.isRtl ? 'right' : 'left';
  const drawX = layout.isRtl ? panelWidth - left : left;
  // 用 DOM 测量浏览器实际基线位置，使 Canvas 与 CSS 基线一致（带缓存，避免每次绘制都操作 DOM）
  let baseline = originTop + layout.metrics.halfLeading + layout.metrics.ascent;
  if (typeof document !== 'undefined') {
    let measured = baselineCache.get(layout.fontSpec);
    if (measured === undefined) {
      try {
        const div = document.createElement('div');
        div.style.cssText = `position:absolute;visibility:hidden;top:0;left:0;padding-top:${originTop}px;font:${layout.fontSpec};line-height:${layout.metrics.lineHeight}px;`;
        const probe = document.createElement('span');
        probe.textContent = 'M';
        div.appendChild(probe);
        document.body.appendChild(div);
        const divRect = div.getBoundingClientRect();
        const probeRect = probe.getBoundingClientRect();
        const m = probeRect.bottom - divRect.top - layout.metrics.descent;
        document.body.removeChild(div);
        measured = Number.isFinite(m) && m > originTop ? m : baseline;
      } catch {
        measured = baseline;
      }
      baselineCache.set(layout.fontSpec, measured);
    }
    if (measured > originTop) baseline = measured;
  }
  const lineStep = layout.metrics.lineHeight;
  const fontSize = parseFloat(layout.fontSpec.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? '16');
  const boxWidth = fontSize * 0.6;
  const boxHeight = fontSize * 0.8;
  for (const line of layout.lines) {
    if (layout.isRtl || missing.size === 0) {
      ctx.fillText(line, drawX, baseline);
    } else {
      let x = left;
      for (const ch of Array.from(line)) {
        if (missing.has(ch)) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.strokeRect(x, baseline - boxHeight, boxWidth, boxHeight);
          x += boxWidth;
        } else {
          ctx.fillText(ch, x, baseline);
          x += ctx.measureText(ch).width;
        }
      }
    }
    baseline += lineStep;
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

  // 字体已在浏览器注册：与 CSS 渲染使用同一排版；缺字时用方框绘制，不回退系统字体
  if (font.cssFamily) {
    const missing = new Set(missingGlyphs(font.meta, params.text));
    const layout = layoutText(font, params.text, params.fontSize, maxWidth);
    if (!isCurrentToken(canvas, token)) return;
    const height = singlePanelHeight(layout);
    const ctx = prepareCanvas(canvas, cssWidth, height);
    if (!ctx) return;

    ctx.fillStyle = params.bgColor;
    ctx.fillRect(0, 0, cssWidth, height);
    drawTextLayout(ctx, layout, pickTextColor(params.bgColor), PADDING_Y, PADDING_X, cssWidth, 1, missing);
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

  // 全部字体都已在浏览器注册：与 CSS 重叠模式共用排版；缺字时用方框绘制，不回退系统字体
  if (fonts.every((font) => font.cssFamily)) {
    const overlap = layoutOverlap(fonts, params.text, params.fontSize, maxWidth);
    if (!isCurrentToken(canvas, token)) return;
    const ctx = prepareCanvas(canvas, cssWidth, overlap.height);
    if (!ctx) return;

    ctx.fillStyle = params.bgColor;
    ctx.fillRect(0, 0, cssWidth, overlap.height);
    overlap.layouts.forEach((layout, index) => {
      const missing = new Set(missingGlyphs(fonts[index].meta, params.text));
      drawTextLayout(
        ctx,
        layout,
        colors[index % colors.length],
        PADDING_Y + overlap.offsets[index],
        PADDING_X,
        cssWidth,
        0.82,
        missing,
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
