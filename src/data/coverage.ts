import type { CoverageItem, LanguageKey } from '../types/font';

export interface CoverageSpec {
  key: LanguageKey;
  label: string;
  ranges: ReadonlyArray<readonly [number, number]>;
}

/** 按语种粗粒度统计字符集覆盖，区间均为闭区间 */
export const COVERAGE_SPECS: CoverageSpec[] = [
  { key: 'en', label: '英文', ranges: [[0x0020, 0x007e]] },
  { key: 'digits', label: '数字', ranges: [[0x0030, 0x0039]] },
  {
    key: 'symbols',
    label: '符号',
    ranges: [
      [0x0021, 0x002f],
      [0x003a, 0x0040],
      [0x005b, 0x0060],
      [0x007b, 0x007e],
    ],
  },
  { key: 'zh', label: '中文', ranges: [[0x4e00, 0x9fff]] },
  { key: 'ja', label: '日文', ranges: [[0x3040, 0x30ff]] },
  { key: 'ko', label: '韩文', ranges: [[0xac00, 0xd7a3]] },
  { key: 'ar', label: '阿拉伯文', ranges: [[0x0600, 0x06ff]] },
  { key: 'ru', label: '俄文', ranges: [[0x0400, 0x04ff]] },
];

export function computeCoverage(hasCodepoint: (codepoint: number) => boolean): CoverageItem[] {
  return COVERAGE_SPECS.map((spec) => {
    let total = 0;
    let covered = 0;
    for (const [start, end] of spec.ranges) {
      for (let cp = start; cp <= end; cp += 1) {
        total += 1;
        if (hasCodepoint(cp)) covered += 1;
      }
    }
    return {
      key: spec.key,
      label: spec.label,
      covered,
      total,
      percent: total === 0 ? 0 : (covered / total) * 100,
    };
  });
}

export function formatPercent(percent: number): string {
  if (percent <= 0) return '0%';
  if (percent >= 99.95) return '100%';
  if (percent >= 10) return `${percent.toFixed(0)}%`;
  if (percent >= 1) return `${percent.toFixed(1)}%`;
  return `${percent.toFixed(2)}%`;
}
