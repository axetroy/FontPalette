import type { PresetKey } from '../types/font';

export interface LanguagePreset {
  key: PresetKey;
  label: string;
  text: string;
  /** opentype.js 对复杂文字整型支持不完整，UI 会给出提示 */
  complex?: boolean;
}

export const MAX_FONTS = 4;
export const MAX_TEXT_LENGTH = 200;

export const LANGUAGE_PRESETS: LanguagePreset[] = [
  { key: 'en', label: '英文', text: 'The quick brown fox jumps over the lazy dog' },
  { key: 'digits', label: '数字', text: '0123456789' },
  { key: 'symbols', label: '符号', text: `!@#$%^&*()_+-=[]{}|;:'",.<>?/~` },
  { key: 'zh', label: '中文', text: '永东国酬爱郁灵鹰袋' },
  { key: 'ja', label: '日文', text: 'いろはにほへとちりぬるを' },
  { key: 'ko', label: '韩文', text: '다람쥐 헌 쳇바퀴에 타고파' },
  { key: 'ar', label: '阿拉伯文', text: 'أبجد هوز حطي كلمن', complex: true },
  { key: 'ru', label: '俄文', text: 'Съешь же ещё этих мягких французских булок' },
  {
    key: 'all',
    label: '综合',
    text: 'The quick brown fox jumps over the lazy dog\n0123456789\n!@#$%^&*()_+-=[]{}|;:\'",.<>?/~\n永东国酬爱郁灵鹰袋\nいろはにほへと\n다람쥐 헌 쳇바퀴에 타고파',
  },
];

export function getPreset(key: PresetKey): LanguagePreset {
  return LANGUAGE_PRESETS.find((preset) => preset.key === key) ?? LANGUAGE_PRESETS[0];
}

const COMPLEX_SCRIPT_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0900-\u0DFF]/;

export function containsComplexScript(text: string): boolean {
  return COMPLEX_SCRIPT_RE.test(text);
}
