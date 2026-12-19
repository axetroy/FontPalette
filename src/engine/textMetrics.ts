import type { FontMeta } from '../types/font';

export const PADDING_X = 24;
export const PADDING_Y = 22;
export const MIN_PANEL_HEIGHT = 120;
export const MIN_OVERLAP_HEIGHT = 160;
/** 行高 = (ascender + |descender|) * LINE_HEIGHT_FACTOR，不小于 fontSize * MIN_LINE_HEIGHT_FACTOR */
export const LINE_HEIGHT_FACTOR = 1.15;
export const MIN_LINE_HEIGHT_FACTOR = 1.1;

export interface LineMetrics {
  /** 基线以上的高度（px） */
  ascent: number;
  /** 基线以下的高度（px，正数） */
  descent: number;
  lineHeight: number;
  /** CSS 行盒模型中的半行距：行高超出字体内容高度的部分上下平分 */
  halfLeading: number;
}

/** Canvas 和 CSS 渲染共用的行高与基线计算 */
export function computeLineMetrics(
  ascender: number,
  descender: number,
  unitsPerEm: number,
  fontSize: number,
): LineMetrics {
  const upm = unitsPerEm || 1000;
  const ascent = (ascender / upm) * fontSize;
  const descent = (-descender / upm) * fontSize;
  const lineHeight = Math.max(
    (ascent + descent) * LINE_HEIGHT_FACTOR,
    fontSize * MIN_LINE_HEIGHT_FACTOR,
  );
  const halfLeading = (lineHeight - (ascent + descent)) / 2;
  return { ascent, descent, lineHeight, halfLeading };
}

export function getFontLineMetrics(
  meta: Pick<FontMeta, 'ascender' | 'descender' | 'unitsPerEm'>,
  fontSize: number,
): LineMetrics {
  return computeLineMetrics(meta.ascender, meta.descender, meta.unitsPerEm, fontSize);
}
