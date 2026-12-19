const HEADER_HEIGHT = 40;

/** 把当前所有预览画布合成为一张 PNG 并触发下载 */
export function exportPreviewImage(): boolean {
  const panels = Array.from(document.querySelectorAll<HTMLCanvasElement>('canvas[data-preview-canvas]'));
  if (panels.length === 0) return false;

  const padding = 20;
  const gap = 16;
  const width = Math.max(...panels.map((panel) => panel.width));
  const panelsHeight = panels.reduce((sum, panel) => sum + HEADER_HEIGHT + panel.height, 0);
  const height = padding * 2 + panelsHeight + gap * (panels.length - 1);

  const output = document.createElement('canvas');
  output.width = width + padding * 2;
  output.height = height;
  const ctx = output.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#fffbf0';
  ctx.fillRect(0, 0, output.width, output.height);

  const first = panels[0];
  const ratio = first.width / Math.max(first.clientWidth, 1);
  const fontSize = Math.max(12, Math.round(15 * ratio));

  let y = padding;
  for (const panel of panels) {
    const label = panel.dataset.previewLabel || 'FontPalette';
    ctx.fillStyle = '#5d4037';
    ctx.font = `700 ${fontSize}px Nunito, "Noto Sans SC", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, padding, y + HEADER_HEIGHT / 2 - 4);
    y += HEADER_HEIGHT;

    ctx.drawImage(panel, padding, y);
    y += panel.height + gap;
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
