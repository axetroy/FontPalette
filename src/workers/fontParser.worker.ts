import * as opentype from 'opentype.js';
import { buildCharRanges, computeCoverage } from '../data/coverage';
import { ensureFontRenderable } from '../engine/fontShaping';
import { computeLineMetrics } from '../engine/textMetrics';
import type { FontMeta, WorkerLayout, WorkerPathLine } from '../types/font';

const ctx = self as unknown as DedicatedWorkerGlobalScope;

const fonts = new Map<string, opentype.Font>();

type WorkerRequest =
  | { type: 'parse'; id: string; buffer: ArrayBuffer }
  | { type: 'layout'; requestId: number; id: string; text: string; fontSize: number; maxWidth: number }
  | { type: 'remove'; id: string }
  | { type: 'clear' };

/**
 * opentype.js 的 name 表在不同字体里可能按语言分组（names.fontFamily.en），
 * 也可能按平台分组（names.windows.fontFamily.en）。两种结构都兼容。
 */
function readName(names: Record<string, unknown>, field: string): string {
  const candidates: unknown[] = [names[field]];
  for (const value of Object.values(names)) {
    if (value && typeof value === 'object' && field in (value as Record<string, unknown>)) {
      candidates.push((value as Record<string, unknown>)[field]);
    }
  }

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) return candidate.trim();
    if (candidate && typeof candidate === 'object') {
      const map = candidate as Record<string, unknown>;
      const preferred = map.en ?? map['en-US'];
      if (typeof preferred === 'string' && preferred.trim().length > 0) return preferred.trim();
      const found = Object.values(map).find(
        (item): item is string => typeof item === 'string' && item.trim().length > 0,
      );
      if (found) return found.trim();
    }
  }

  return '';
}

function readMeta(font: opentype.Font): FontMeta {
  const names = font.names as unknown as Record<string, unknown>;
  const fontFamily = readName(names, 'fontFamily') || 'Unknown Font';
  const subfamily = readName(names, 'fontSubfamily') || 'Regular';
  const version = readName(names, 'version') || '—';
  const fullName = readName(names, 'fullName') || fontFamily;

  const os2 = (font.tables as unknown as Record<string, Record<string, unknown> | undefined>).os2;
  const post = (font.tables as unknown as Record<string, Record<string, unknown> | undefined>).post;
  const weight = typeof os2?.usWeightClass === 'number' ? os2.usWeightClass : null;

  const num = (value: unknown): number | null =>
    typeof value === 'number' && Number.isFinite(value) ? value : null;
  const str = (value: unknown): string | null =>
    typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

  let style = 'Regular';
  if (/italic|oblique/i.test(subfamily)) style = 'Italic';
  else if (/bold/i.test(subfamily)) style = 'Bold';

  const cmap = (font.tables as unknown as Record<string, { glyphIndexMap?: Record<number, number> } | undefined>).cmap;
  const glyphIndexMap = cmap?.glyphIndexMap ?? {};

  const coverage = computeCoverage((codepoint) => {
    const glyphIndex = glyphIndexMap[codepoint];
    return typeof glyphIndex === 'number' && glyphIndex !== 0;
  });

  return {
    fontFamily,
    subfamily,
    style,
    weight,
    version,
    fullName,
    numGlyphs: font.numGlyphs,
    unitsPerEm: font.unitsPerEm,
    ascender: font.ascender,
    descender: font.descender,
    coverage,
    charRanges: buildCharRanges(glyphIndexMap),
    italicAngle: num(post?.italicAngle),
    xHeight: num(os2?.sxHeight),
    capHeight: num(os2?.sCapHeight),
    underlinePosition: num(post?.underlinePosition),
    underlineThickness: num(post?.underlineThickness),
    strikethroughPosition: num(os2?.yStrikeoutPosition),
    strikethroughThickness: num(os2?.yStrikeoutSize),
    typoAscender: num(os2?.sTypoAscender),
    typoDescender: num(os2?.sTypoDescender),
    typoLineGap: num(os2?.sTypoLineGap),
    winAscent: num(os2?.usWinAscent),
    winDescent: num(os2?.usWinDescent),
    widthClass: num(os2?.usWidthClass),
    vendorId: str(os2?.achVendID),
    copyright: str(readName(names, 'copyright')),
    designer: str(readName(names, 'designer')),
    manufacturer: str(readName(names, 'manufacturer')),
    license: str(readName(names, 'license')),
  };
}

function wrapText(font: opentype.Font, text: string, fontSize: number, maxWidth: number): string[] {
  const result: string[] = [];
  const paragraphs = text.split(/\r?\n/);

  for (const paragraph of paragraphs) {
    if (paragraph === '') {
      result.push('');
      continue;
    }
    const chars = Array.from(paragraph);
    let line = '';
    for (const ch of chars) {
      const candidate = line + ch;
      if (line !== '' && font.getAdvanceWidth(candidate, fontSize) > maxWidth) {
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

function buildLayout(font: opentype.Font, text: string, fontSize: number, maxWidth: number): WorkerLayout {
  const safeWidth = Math.max(maxWidth, fontSize * 2);
  const lines = wrapText(font, text, fontSize, safeWidth);
  const metrics = computeLineMetrics(font.ascender, font.descender, font.unitsPerEm, fontSize);

  const pathLines: WorkerPathLine[] = lines.map((lineText) => {
    const path = font.getPath(lineText, 0, 0, fontSize);
    return {
      commands: path.commands,
      advanceWidth: font.getAdvanceWidth(lineText, fontSize),
    };
  });

  return {
    lines: pathLines,
    ascent: metrics.ascent,
    descent: metrics.descent,
    lineHeight: metrics.lineHeight,
  };
}

ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;

  if (message.type === 'parse') {
    try {
      const font = opentype.parse(message.buffer);
      ensureFontRenderable(font);
      fonts.set(message.id, font);
      ctx.postMessage({ type: 'parse-result', id: message.id, ok: true, meta: readMeta(font) });
    } catch (err) {
      const error = err instanceof Error ? err.message : '字体解析失败';
      fonts.delete(message.id);
      ctx.postMessage({ type: 'parse-result', id: message.id, ok: false, error });
    }
    return;
  }

  if (message.type === 'layout') {
    try {
      const font = fonts.get(message.id);
      if (!font) throw new Error('字体尚未解析');
      const layout = buildLayout(font, message.text, message.fontSize, message.maxWidth);
      ctx.postMessage({ type: 'layout-result', requestId: message.requestId, ok: true, layout });
    } catch (err) {
      const error = err instanceof Error ? err.message : '路径生成失败';
      ctx.postMessage({ type: 'layout-result', requestId: message.requestId, ok: false, error });
    }
    return;
  }

  if (message.type === 'remove') {
    fonts.delete(message.id);
    return;
  }

  if (message.type === 'clear') {
    fonts.clear();
  }
};
