import type { FontFormat } from '../types/font';

export interface BuiltinFont {
  id: string;
  family: string;
  subfamily: string;
  style: string;
  weight: number;
  fileName: string;
  format: FontFormat;
  category: string;
}

/** 内置开源字体（SIL OFL 1.1），文件位于 public/builtin-fonts/ */
export const BUILTIN_FONTS: BuiltinFont[] = [
  {
    id: 'roboto',
    family: 'Roboto',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    fileName: 'roboto-regular.woff',
    format: 'woff',
    category: '无衬线',
  },
  {
    id: 'open-sans',
    family: 'Open Sans',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    fileName: 'open-sans-regular.woff',
    format: 'woff',
    category: '无衬线',
  },
  {
    id: 'lato',
    family: 'Lato',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    fileName: 'lato-regular.woff',
    format: 'woff',
    category: '无衬线',
  },
  {
    id: 'montserrat',
    family: 'Montserrat',
    subfamily: 'Bold',
    style: 'Bold',
    weight: 700,
    fileName: 'montserrat-bold.woff',
    format: 'woff',
    category: '几何无衬线',
  },
  {
    id: 'merriweather',
    family: 'Merriweather',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    fileName: 'merriweather-regular.woff',
    format: 'woff',
    category: '衬线',
  },
  {
    id: 'playfair-display',
    family: 'Playfair Display',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    fileName: 'playfair-display-regular.woff',
    format: 'woff',
    category: '优雅衬线',
  },
  {
    id: 'lobster',
    family: 'Lobster',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    fileName: 'lobster-regular.woff',
    format: 'woff',
    category: '手写展示',
  },
  {
    id: 'roboto-mono',
    family: 'Roboto Mono',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    fileName: 'roboto-mono-regular.woff',
    format: 'woff',
    category: '等宽',
  },
  {
    id: 'zcool-kuaile',
    family: 'ZCOOL KuaiLe',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    fileName: 'zcool-kuaile-regular.ttf',
    format: 'ttf',
    category: '中文展示',
  },
];

export function getBuiltinFont(id: string): BuiltinFont | undefined {
  return BUILTIN_FONTS.find((font) => font.id === id);
}
