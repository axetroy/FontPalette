import type { CoverageItem, FontMeta, LanguageKey, LanguageSupport } from '../types/font';

export interface CoverageSpec {
  key: LanguageKey;
  label: string;
  /** 判断该语言是否被包含的基础字符样本 */
  sample: string;
  note: string;
}

const HIRAGANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const KATAKANA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';

export const COVERAGE_SPECS: CoverageSpec[] = [
  {
    key: 'en',
    label: '英文',
    sample: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    note: '52 个大小写英文字母',
  },
  {
    key: 'digits',
    label: '数字',
    sample: '0123456789',
    note: '10 个阿拉伯数字',
  },
  {
    key: 'symbols',
    label: '符号',
    sample: `!@#$%^&*()_+-=[]{}|;:'",.<>?/~`,
    note: '常用标点与符号',
  },
  {
    key: 'zh',
    label: '中文',
    sample:
      '的一是不了人我在有他这为之大来以个中上们到说国和地也子时道出而要于就下得可你年生自会那后能对着事其里所去行过家十用发天如然作方成者多日都三小军二无同么经法当起与好看学进种将还分此心前面又定见只主没公从',
    note: '常用简体汉字样本',
  },
  {
    key: 'ja',
    label: '日文',
    sample: `${HIRAGANA}${KATAKANA}`,
    note: '平假名与片假名',
  },
  {
    key: 'ko',
    label: '韩文',
    sample:
      '가나다라마바사아자차카타파하고노도로모보소오조초코토포호구누두루무부수우주추쿠투푸후그느드르므브스으즈츠크트프흐기니디리미비시이지치키티피히',
    note: '常用韩文音节样本',
  },
  {
    key: 'ar',
    label: '阿拉伯文',
    sample: 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي',
    note: '28 个阿拉伯字母',
  },
  {
    key: 'ru',
    label: '俄文',
    sample: 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя',
    note: '33 个俄文字母（大小写）',
  },
];

/** 样本覆盖率达到该百分比时，判定为“支持”该语言 */
export const SUPPORT_THRESHOLD = 90;

export function computeCoverage(hasCodepoint: (codepoint: number) => boolean): CoverageItem[] {
  return COVERAGE_SPECS.map((spec) => {
    const chars = Array.from(new Set(Array.from(spec.sample)));
    let covered = 0;
    for (const ch of chars) {
      const codepoint = ch.codePointAt(0);
      if (codepoint !== undefined && hasCodepoint(codepoint)) covered += 1;
    }
    const total = chars.length;
    const percent = total === 0 ? 0 : (covered / total) * 100;

    let status: LanguageSupport = 'none';
    if (covered > 0) status = percent >= SUPPORT_THRESHOLD ? 'full' : 'partial';

    return {
      key: spec.key,
      label: spec.label,
      covered,
      total,
      percent,
      status,
    };
  });
}

export function supportLabel(status: LanguageSupport): string {
  if (status === 'full') return '支持';
  if (status === 'partial') return '部分支持';
  return '不支持';
}

export function supportedLabels(coverage: CoverageItem[]): string[] {
  return coverage.filter((item) => item.status === 'full').map((item) => item.label);
}

/** 把 cmap 中所有真实存在的字形码位合并成连续区间，便于快速判断字符覆盖 */
export function buildCharRanges(glyphIndexMap: Record<number, number>): Array<[number, number]> {
  const codepoints = Object.keys(glyphIndexMap)
    .map((key) => Number(key))
    .filter((cp) => Number.isFinite(cp) && cp >= 0 && glyphIndexMap[cp] !== 0)
    .sort((a, b) => a - b);

  const ranges: Array<[number, number]> = [];
  for (const cp of codepoints) {
    const last = ranges[ranges.length - 1];
    if (last && cp === last[1] + 1) last[1] = cp;
    else ranges.push([cp, cp]);
  }
  return ranges;
}

/** 忽略空白与控制字符，返回当前文字中字体缺失字形的字符（去重） */
export function missingGlyphs(meta: Pick<FontMeta, 'charRanges'>, text: string): string[] {
  const ranges = meta.charRanges;
  if (ranges.length === 0) return [];
  const missing = new Set<string>();
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0);
    if (cp === undefined || /\s/.test(ch)) continue;
    if (!isCodepointCovered(ranges, cp)) missing.add(ch);
  }
  return Array.from(missing);
}

function isCodepointCovered(ranges: Array<[number, number]>, cp: number): boolean {
  let low = 0;
  let high = ranges.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const [start, end] = ranges[mid];
    if (cp < start) high = mid - 1;
    else if (cp > end) low = mid + 1;
    else return true;
  }
  return false;
}

export function formatPercent(percent: number): string {
  if (percent <= 0) return '0%';
  if (percent >= 99.95) return '100%';
  if (percent >= 10) return `${percent.toFixed(0)}%`;
  if (percent >= 1) return `${percent.toFixed(1)}%`;
  return `${percent.toFixed(2)}%`;
}
