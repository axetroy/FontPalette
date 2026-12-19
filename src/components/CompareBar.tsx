import { MAX_FONTS } from '../data/presets';
import { exportPreviewImage } from '../engine/exportScreenshot';
import { useFontStore } from '../store/useFontStore';
import type { LayoutMode, RenderMode } from '../types/font';
import styles from './CompareBar.module.css';

const LAYOUT_OPTIONS: Array<{ value: LayoutMode; label: string; hint: string }> = [
  { value: 'side', label: '并排模式', hint: '多列等宽，纵向对齐对比字形差异' },
  { value: 'row', label: '逐行模式', hint: '每行一个字体，整行宽度看长文本' },
  { value: 'overlap', label: '重叠模式', hint: '同段文字叠印，颜色区分字形轮廓' },
];

const RENDER_OPTIONS: Array<{ value: RenderMode; label: string; hint: string }> = [
  { value: 'canvas', label: 'Canvas 渲染', hint: '使用 opentype.js 字形路径绘制' },
  { value: 'css', label: 'CSS 渲染', hint: '使用浏览器字体引擎渲染，接近网页实际效果' },
];

export function CompareBar() {
  const fonts = useFontStore((state) => state.fonts);
  const layoutMode = useFontStore((state) => state.layoutMode);
  const setLayoutMode = useFontStore((state) => state.setLayoutMode);
  const renderMode = useFontStore((state) => state.renderMode);
  const setRenderMode = useFontStore((state) => state.setRenderMode);
  const clearFonts = useFontStore((state) => state.clearFonts);
  const pushToast = useFontStore((state) => state.pushToast);

  const current = LAYOUT_OPTIONS.find((option) => option.value === layoutMode) ?? LAYOUT_OPTIONS[0];

  const handleExport = (): void => {
    const ok = exportPreviewImage();
    pushToast(ok ? '对比截图已导出为 PNG' : '当前没有可导出的预览', ok ? 'success' : 'error');
  };

  const handleClear = (): void => {
    clearFonts();
    pushToast('已清空所有字体', 'info');
  };

  return (
    <section className={styles.bar} aria-label="对比控制">
      <div className={styles.left}>
        <span className={styles.label} id="layout-mode-label">
          对比布局
        </span>
        <div className={styles.segmented} role="group" aria-labelledby="layout-mode-label">
          {LAYOUT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`${styles.segment} ${layoutMode === option.value ? styles.segmentActive : ''}`}
              aria-pressed={layoutMode === option.value}
              title={option.hint}
              onClick={() => setLayoutMode(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className={styles.modeHint}>{current.hint}</span>
      </div>

      <div className={styles.right}>
        <span className={styles.label} id="render-mode-label">
          渲染方式
        </span>
        <div className={styles.segmented} role="group" aria-labelledby="render-mode-label">
          {RENDER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`${styles.segment} ${renderMode === option.value ? styles.segmentActive : ''}`}
              aria-pressed={renderMode === option.value}
              title={option.hint}
              onClick={() => setRenderMode(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className={styles.count}>
          已选 {fonts.length}/{MAX_FONTS}
        </span>
        <button type="button" className={styles.exportButton} onClick={handleExport}>
          导出截图
        </button>
        <button type="button" className={styles.clearButton} onClick={handleClear}>
          清空字体
        </button>
      </div>
    </section>
  );
}
