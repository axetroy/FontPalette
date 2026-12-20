import { MAX_FONTS } from '../data/presets';
import { exportPreviewImage } from '../engine/exportScreenshot';
import { useFontStore } from '../store/useFontStore';
import { useI18n } from '../i18n';
import type { LayoutMode, RenderMode } from '../types/font';
import styles from './CompareBar.module.css';

export function CompareBar() {
  const { t } = useI18n();
  const LAYOUT_OPTIONS: Array<{ value: LayoutMode; label: string; hint: string }> = [
    { value: 'side', label: t('compare.side'), hint: t('compare.sideHint') },
    { value: 'row', label: t('compare.row'), hint: t('compare.rowHint') },
    { value: 'overlap', label: t('compare.overlap'), hint: t('compare.overlapHint') },
  ];
  const RENDER_OPTIONS: Array<{ value: RenderMode; label: string; hint: string }> = [
    { value: 'canvas', label: t('compare.canvas'), hint: t('compare.canvasHint') },
    { value: 'css', label: t('compare.css'), hint: t('compare.cssHint') },
  ];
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
    pushToast(ok ? t('compare.exported') : t('compare.noPreview'), ok ? 'success' : 'error');
  };

  const handleClear = (): void => {
    clearFonts();
    pushToast(t('compare.cleared'), 'info');
  };

  return (
    <section className={styles.bar} aria-label="对比控制">
      <div className={styles.left}>
        <span className={styles.label} id="layout-mode-label">
          {t('compare.layout')}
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
          {t('compare.render')}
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
          {t('compare.selected', { n: fonts.length, max: MAX_FONTS })}
        </span>
        <button type="button" className={styles.exportButton} onClick={handleExport}>
          {t('compare.export')}
        </button>
        <button type="button" className={styles.clearButton} onClick={handleClear}>
          {t('compare.clear')}
        </button>
      </div>
    </section>
  );
}
