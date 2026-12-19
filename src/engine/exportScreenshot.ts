import { useFontStore } from '../store/useFontStore';
import type { LoadedFont } from '../types/font';
import { getOverlapColors, pickTextColor, resolveBgColor } from './color';
import {
  getFontLineMetrics,
  MIN_OVERLAP_HEIGHT,
  MIN_PANEL_HEIGHT,
  PADDING_X,
  PADDING_Y,
  type LineMetrics,
} from './textMetrics';

const HEADER_HEIGHT = 40;
const RTL_RE = /[\u0590-\u08FF]/;

interface ExportPanel {
  label: string;
  canvas: HTMLCanvasElement;
}

interface CssTextLayout {
  lines: string[];
  fontSpec: string;
  fontSize: number;
  metrics: LineMetrics;
}

function pixelRatio(): number {
  return typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 1) : 1;
}

function buildFontSpec(font: LoadedFont, fontSize: number): string {
  const style = font.meta.style === 'Italic' ? 'italic ' : '';
  const weight = font.meta.weight ?? 400;
  const family = font.cssFamily ? `"${font.cssFamily}", sans-serif` : 'sans-serif';
  return `${style}${weight} ${fontSize}px ${family}`;
}

function wrapByMeasure(
  ctx: CanvasRenderingContext2D,
  fontSpec: string,
  text: string,
  maxWidth: number,
): string[] {
  ctx.font = fontSpec;
  const result: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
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

function createCssLayouts(
  fonts: LoadedFont[],
  text: string,
  fontSize: number,
  maxWidth: number,
): CssTextLayout[] {
  const measureCanvas = document.createElement('canvas');
  const ctx = measureCanvas.getContext('2d');
  return fonts.map((font) => {
    const fontSpec = buildFontSpec(font, fontSize);
    const lines = ctx ? wrapByMeasure(ctx, fontSpec, text, maxWidth) : [text];
    return {
      lines,
      fontSpec,
      fontSize,
      metrics: getFontLineMetrics(font.meta, fontSize),
    };
  });
}

function drawCssLayout(
  ctx: CanvasRenderingContext2D,
  layout: CssTextLayout,
  width: number,
  isRtl: boolean,
  top: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.font = layout.fontSpec;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.textBaseline = 'alphabetic';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';
  const drawX = isRtl ? width - PADDING_X : PADDING_X;
  // 与 CSS / Canvas 渲染相同的半行距 + 基线定位
  let baseline = top + layout.metrics.halfLeading + layout.metrics.ascent;
  for (const line of layout.lines) {
    ctx.fillText(line, drawX, baseline);
    baseline += layout.metrics.lineHeight;
  }
  ctx.restore();
}

function createSingleExportCanvas(
  font: LoadedFont,
  text: string,
  fontSize: number,
  bgColor: string,
  width: number,
  color: string,
): HTMLCanvasElement {
  const dpr = pixelRatio();
  const maxWidth = Math.max(width - PADDING_X * 2, 40);
  const [layout] = createCssLayouts([font], text, fontSize, maxWidth);
  const height = Math.max(
    PADDING_Y * 2 + layout.lines.length * layout.metrics.lineHeight,
    MIN_PANEL_HEIGHT,
  );

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  drawCssLayout(ctx, layout, width, RTL_RE.test(text), PADDING_Y, color, 1);
  return canvas;
}

function createOverlapExportCanvas(
  fonts: LoadedFont[],
  text: string,
  fontSize: number,
  bgColor: string,
  width: number,
): HTMLCanvasElement {
  const dpr = pixelRatio();
  const maxWidth = Math.max(width - PADDING_X * 2, 40);
  const layouts = createCssLayouts(fonts, text, fontSize, maxWidth);
  const maxLines = Math.max(...layouts.map((layout) => layout.lines.length), 1);
  const maxLineHeight = Math.max(...layouts.map((layout) => layout.metrics.lineHeight));
  const height = Math.max(
    PADDING_Y * 2 + maxLines * maxLineHeight,
    MIN_OVERLAP_HEIGHT,
  );

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  const isRtl = RTL_RE.test(text);
  const colors = getOverlapColors(bgColor);
  layouts.forEach((layout, index) => {
    const offset = (maxLineHeight - layout.metrics.lineHeight) / 2;
    drawCssLayout(
      ctx,
      layout,
      width,
      isRtl,
      PADDING_Y + offset,
      colors[index % colors.length],
      0.82,
    );
  });
  return canvas;
}

function collectPanels(): ExportPanel[] {
  const state = useFontStore.getState();
  const { fonts, previewText, fontSize, bgMode, customBgColor, layoutMode, renderMode } = state;
  if (fonts.length === 0) return [];

  const bgColor = resolveBgColor(bgMode, customBgColor);

  if (renderMode === 'canvas') {
    const panels = Array.from(
      document.querySelectorAll<HTMLCanvasElement>('canvas[data-preview-canvas]'),
    ).map((canvas) => ({
      label: canvas.dataset.previewLabel || 'FontPalette',
      canvas,
    }));
    if (panels.length > 0) return panels;
  }

  // CSS 渲染模式（或 Canvas 尚未就绪）：用浏览器文本引擎把文字画到离屏 Canvas
  const surfaces = Array.from(document.querySelectorAll<HTMLElement>('[data-css-surface]'));
  const fallbackWidth = surfaces[0]?.clientWidth || 800;

  if (layoutMode === 'overlap') {
    const width = surfaces[0]?.clientWidth || fallbackWidth;
    return [
      {
        label: `重叠对比 · ${fonts.map((font) => font.meta.fontFamily).join(' / ')}`,
        canvas: createOverlapExportCanvas(fonts, previewText, fontSize, bgColor, width),
      },
    ];
  }

  const textColor = pickTextColor(bgColor);
  return fonts.map((font, index) => ({
    label: `${font.meta.fontFamily} · ${font.meta.subfamily}`,
    canvas: createSingleExportCanvas(
      font,
      previewText,
      fontSize,
      bgColor,
      surfaces[index]?.clientWidth || fallbackWidth,
      textColor,
    ),
  }));
}

/** 把当前所有预览面板合成为一张 PNG 并触发下载（跟随 Canvas / CSS 渲染方式） */
export function exportPreviewImage(): boolean {
  const panels = collectPanels();
  if (panels.length === 0) return false;

  const padding = 20;
  const gap = 16;
  const width = Math.max(...panels.map((panel) => panel.canvas.width));
  const panelsHeight = panels.reduce((sum, panel) => sum + HEADER_HEIGHT + panel.canvas.height, 0);
  const height = padding * 2 + panelsHeight + gap * (panels.length - 1);

  const output = document.createElement('canvas');
  output.width = width + padding * 2;
  output.height = height;
  const ctx = output.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#fffbf0';
  ctx.fillRect(0, 0, output.width, output.height);

  const first = panels[0].canvas;
  const ratio = first.clientWidth > 0 ? first.width / first.clientWidth : 2;
  const fontSize = Math.max(12, Math.round(15 * ratio));

  let y = padding;
  for (const panel of panels) {
    ctx.fillStyle = '#5d4037';
    ctx.font = `700 ${fontSize}px Nunito, "Noto Sans SC", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(panel.label, padding, y + HEADER_HEIGHT / 2 - 4);
    y += HEADER_HEIGHT;

    ctx.drawImage(panel.canvas, padding, y);
    y += panel.canvas.height + gap;
  }

  const dataUrl = output.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `fontpalette-${Date.now()}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
