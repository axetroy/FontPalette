import { useFontStore } from '../store/useFontStore';
import type { LoadedFont } from '../types/font';
import { getOverlapColors, pickTextColor, resolveBgColor } from './color';
import { drawTextLayout } from './renderer';
import { layoutOverlap, layoutText, singlePanelHeight } from './textLayout';
import { PADDING_X, PADDING_Y } from './textMetrics';

const HEADER_HEIGHT = 40;

interface ExportPanel {
  label: string;
  canvas: HTMLCanvasElement;
}

function pixelRatio(): number {
  return typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 1) : 1;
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
  const layout = layoutText(font, text, fontSize, maxWidth);
  const height = singlePanelHeight(layout);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  drawTextLayout(ctx, layout, color, PADDING_Y, PADDING_X, width, 1);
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
  const overlap = layoutOverlap(fonts, text, fontSize, maxWidth);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(overlap.height * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, overlap.height);

  const colors = getOverlapColors(bgColor);
  overlap.layouts.forEach((layout, index) => {
    drawTextLayout(
      ctx,
      layout,
      colors[index % colors.length],
      PADDING_Y + overlap.offsets[index],
      PADDING_X,
      width,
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

  // CSS 渲染模式（或 Canvas 尚未就绪）：用与画布渲染相同的排版和 fillText 绘制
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
