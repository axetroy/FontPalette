import type { Path, PathCommand } from 'opentype.js';

export type LanguageKey = 'en' | 'digits' | 'symbols' | 'zh' | 'ja' | 'ko' | 'ar' | 'ru';
/** full：支持该语言；partial：包含部分基础字符；none：不包含 */
export type LanguageSupport = 'full' | 'partial' | 'none';
export type PresetKey = LanguageKey | 'all';
export type TextPresetKey = PresetKey | 'custom';
export type LayoutMode = 'side' | 'row' | 'overlap';
/** canvas：opentype.js 字形路径绘制；css：浏览器字体引擎渲染 */
export type RenderMode = 'canvas' | 'css';
export type BgMode = 'light' | 'dark' | 'custom';
export type FontFormat = 'ttf' | 'otf' | 'woff' | 'woff2';

export interface CoverageItem {
  key: LanguageKey;
  label: string;
  covered: number;
  total: number;
  /** 样本覆盖率百分比，0–100 */
  percent: number;
  status: LanguageSupport;
}

export interface FontMeta {
  fontFamily: string;
  subfamily: string;
  style: string;
  weight: number | null;
  version: string;
  fullName: string;
  numGlyphs: number;
  unitsPerEm: number;
  ascender: number;
  descender: number;
  coverage: CoverageItem[];
  /** 扩展度量（可能为空，取决于字体表是否存在） */
  italicAngle: number | null;
  xHeight: number | null;
  capHeight: number | null;
  underlinePosition: number | null;
  underlineThickness: number | null;
  strikethroughPosition: number | null;
  strikethroughThickness: number | null;
  typoAscender: number | null;
  typoDescender: number | null;
  typoLineGap: number | null;
  winAscent: number | null;
  winDescent: number | null;
  widthClass: number | null;
  vendorId: string | null;
  copyright: string | null;
  designer: string | null;
  manufacturer: string | null;
  license: string | null;
  /** 名称表扩展字段 */
  postscriptName?: string | null;
  uniqueId?: string | null;
  trademark?: string | null;
  description?: string | null;
  preferredFamily?: string | null;
  preferredSubfamily?: string | null;
  compatibleFullName?: string | null;
  sampleText?: string | null;
  /** head 表 */
  fontRevision?: number | null;
  created?: string | null;
  modified?: string | null;
  headFlags?: number | null;
  lowestRecPPEM?: number | null;
  /** hhea 表 */
  advanceWidthMax?: number | null;
  minLeftSideBearing?: number | null;
  minRightSideBearing?: number | null;
  xMaxExtent?: number | null;
  caretSlopeRise?: number | null;
  caretSlopeRun?: number | null;
  caretOffset?: number | null;
  hheaLineGap?: number | null;
  numberOfHMetrics?: number | null;
  /** maxp 表 */
  maxPoints?: number | null;
  maxContours?: number | null;
  maxCompositePoints?: number | null;
  maxCompositeContours?: number | null;
  maxZones?: number | null;
  maxTwilightPoints?: number | null;
  maxStorage?: number | null;
  maxFunctionDefs?: number | null;
  maxInstructionDefs?: number | null;
  maxStackElements?: number | null;
  maxSizeOfInstructions?: number | null;
  maxComponentElements?: number | null;
  maxComponentDepth?: number | null;
  /** os/2 表 */
  fsType?: number | null;
  fsSelection?: number | null;
  firstCharIndex?: number | null;
  lastCharIndex?: number | null;
  unicodeRanges?: string[] | null;
  codePageRanges?: string[] | null;
  panose?: string | null;
  defaultChar?: number | null;
  breakChar?: number | null;
  maxContext?: number | null;
  /** post 表 */
  isFixedPitch?: boolean | null;
  minMemType42?: number | null;
  maxMemType42?: number | null;
  minMemType1?: number | null;
  maxMemType1?: number | null;
  postNumGlyphs?: number | null;
  /** kerning */
  kerningPairs?: number | null;
  /** 字体实际覆盖的 Unicode 码位区间（已合并相邻码位），用于判断当前文字是否会回退 */
  charRanges: Array<[number, number]>;
}

export interface LoadedFont {
  id: string;
  fileName: string;
  fileSize: number;
  format: FontFormat;
  meta: FontMeta;
  /** CSS Font Loading 注册后的字体族名，用于复杂文字对照 */
  cssFamily: string | null;
  addedAt: number;
  /** 内置字体对应的 id，上传的字体没有该字段 */
  builtinId?: string;
}

export interface RecentFont {
  fontFamily: string;
  fileName: string;
  fileSize: number;
  addedAt: number;
}

export interface ToastItem {
  id: string;
  message: string;
  kind: 'info' | 'success' | 'error';
}

/** Worker 回传的、可被结构化克隆的路径数据 */
export interface WorkerPathLine {
  commands: PathCommand[];
  advanceWidth: number;
}

export interface WorkerLayout {
  lines: WorkerPathLine[];
  ascent: number;
  descent: number;
  lineHeight: number;
}

/** 主线程重建后的渲染布局 */
export interface LayoutLine {
  path: Path;
  advanceWidth: number;
}

export interface FontLayout {
  lines: LayoutLine[];
  ascent: number;
  descent: number;
  lineHeight: number;
}
