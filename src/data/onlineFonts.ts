export interface OnlineFont {
  id: string;
  family: string;
  subfamily: string;
  style: string;
  weight: number;
  url: string;
  format: 'woff' | 'woff2' | 'ttf' | 'otf';
  category: string;
}

/** 在线开源字体（运行时从 CDN 下载，不内置到应用） */
export const ONLINE_FONTS: OnlineFont[] = [
  {
    id: 'online-inter',
    family: 'Inter',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/inter@latest/files/inter-latin-400-normal.woff',
    format: 'woff',
    category: '无衬线',
  },
  {
    id: 'online-noto-sans',
    family: 'Noto Sans',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans@latest/files/noto-sans-latin-400-normal.woff',
    format: 'woff',
    category: '无衬线',
  },
  {
    id: 'online-source-sans-3',
    family: 'Source Sans 3',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/source-sans-3@latest/files/source-sans-3-latin-400-normal.woff',
    format: 'woff',
    category: '无衬线',
  },
  {
    id: 'online-fira-code',
    family: 'Fira Code',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/fira-code@latest/files/fira-code-latin-400-normal.woff',
    format: 'woff',
    category: '等宽',
  },
  {
    id: 'online-jetbrains-mono',
    family: 'JetBrains Mono',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/jetbrains-mono@latest/files/jetbrains-mono-latin-400-normal.woff',
    format: 'woff',
    category: '等宽',
  },
  {
    id: 'online-noto-sans-sc',
    family: 'Noto Sans SC (思源黑体)',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@latest/files/noto-sans-sc-chinese-simplified-400-normal.woff',
    format: 'woff',
    category: '中文无衬线',
  },
  {
    id: 'online-noto-serif-sc',
    family: 'Noto Serif SC (思源宋体)',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-serif-sc@latest/files/noto-serif-sc-chinese-simplified-400-normal.woff',
    format: 'woff',
    category: '中文衬线',
  },
  {
    id: 'online-google-sans',
    family: 'Google Sans',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/google-sans@latest/files/google-sans-latin-400-normal.woff',
    format: 'woff',
    category: '无衬线',
  },
  {
    id: 'online-poppins',
    family: 'Poppins',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/poppins@latest/files/poppins-latin-400-normal.woff',
    format: 'woff',
    category: '几何无衬线',
  },
  {
    id: 'online-lora',
    family: 'Lora',
    subfamily: 'Regular',
    style: 'Regular',
    weight: 400,
    url: 'https://cdn.jsdelivr.net/npm/@fontsource/lora@latest/files/lora-latin-400-normal.woff',
    format: 'woff',
    category: '衬线',
  },
];

export function getOnlineFont(id: string): OnlineFont | undefined {
  return ONLINE_FONTS.find((font) => font.id === id);
}