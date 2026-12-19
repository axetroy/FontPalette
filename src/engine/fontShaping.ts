import type * as opentype from 'opentype.js';

/**
 * 部分字体的 GSUB 表包含 opentype.js 尚不支持的查找类型
 * （如 lookup type 6 format 2，Roboto、Merriweather 等会抛出
 * "substitutionType ... is not yet supported"），导致 getPath /
 * getAdvanceWidth 完全不可用。
 *
 * 检测到这种情况时移除 GSUB 表，退回基础逐字符整型：
 * 字形轮廓、字距调整（GPOS/kerning）仍然可用，只失去连字等高级替换。
 */
export function ensureFontRenderable(font: opentype.Font): void {
  try {
    font.getAdvanceWidth('Aa', 16);
    return;
  } catch {
    // 继续执行下方的降级处理
  }

  const tables = font.tables as Record<string, unknown>;
  delete tables.gsub;
  (font as unknown as { substitution?: unknown }).substitution = undefined;
}
