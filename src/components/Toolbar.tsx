import { containsComplexScript, LANGUAGE_PRESETS, MAX_TEXT_LENGTH } from '../data/presets';
import { useFontStore } from '../store/useFontStore';
import type { BgMode } from '../types/font';
import styles from './Toolbar.module.css';

const BG_OPTIONS: Array<{ value: BgMode; label: string }> = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'custom', label: '自定义' },
];

export function Toolbar() {
  const previewText = useFontStore((state) => state.previewText);
  const activePreset = useFontStore((state) => state.activePreset);
  const fontSize = useFontStore((state) => state.fontSize);
  const bgMode = useFontStore((state) => state.bgMode);
  const customBgColor = useFontStore((state) => state.customBgColor);
  const setPreviewText = useFontStore((state) => state.setPreviewText);
  const applyPreset = useFontStore((state) => state.applyPreset);
  const setFontSize = useFontStore((state) => state.setFontSize);
  const setBgMode = useFontStore((state) => state.setBgMode);
  const setCustomBgColor = useFontStore((state) => state.setCustomBgColor);

  const isComplex = containsComplexScript(previewText);

  return (
    <section className={styles.toolbar} aria-label="预览设置">
      <div className={styles.group}>
        <div className={styles.labelRow}>
          <span className={styles.label}>语种预设</span>
          <span className={styles.subLabel}>点击切换预设文本</span>
        </div>
        <div className={styles.tabs} role="group" aria-label="语种预设">
          {LANGUAGE_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              className={`${styles.tab} ${activePreset === preset.key ? styles.tabActive : ''}`}
              aria-pressed={activePreset === preset.key}
              onClick={() => applyPreset(preset.key)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.group}>
        <div className={styles.labelRow}>
          <label className={styles.label} htmlFor="preview-text">
            预览文本
          </label>
          <span className={styles.subLabel}>
            {previewText.length}/{MAX_TEXT_LENGTH} 字符（最多 {MAX_TEXT_LENGTH} 字符）
          </span>
        </div>
        <div className={styles.inputWrap}>
          <textarea
            id="preview-text"
            className={styles.textarea}
            value={previewText}
            maxLength={MAX_TEXT_LENGTH}
            rows={2}
            spellCheck={false}
            placeholder="输入要预览的文字…"
            onChange={(event) => setPreviewText(event.target.value)}
          />
        </div>
        {isComplex && (
          <p className={styles.complexNote}>
            检测到复杂文字（如阿拉伯文）。opentype.js 对连字和字形替换处理不完整，Canvas 预览仅供参考，下方提供浏览器渲染对照。
          </p>
        )}
      </div>

      <div className={styles.row}>
        <div className={`${styles.group} ${styles.groupGrow}`}>
          <div className={styles.labelRow}>
            <label className={styles.label} htmlFor="font-size">
              字号
            </label>
            <span className={styles.subLabel}>12px – 120px</span>
          </div>
          <div className={styles.sliderRow}>
            <input
              id="font-size"
              className={styles.slider}
              type="range"
              min={12}
              max={120}
              step={1}
              value={fontSize}
              aria-valuetext={`${fontSize} 像素`}
              onChange={(event) => setFontSize(Number(event.target.value))}
            />
            <output className={styles.sizeValue} htmlFor="font-size">
              {fontSize}px
            </output>
          </div>
        </div>

        <div className={`${styles.group} ${styles.groupAuto}`}>
          <div className={styles.labelRow}>
            <span className={styles.label} id="bg-mode-label">
              预览背景色
            </span>
          </div>
          <div className={styles.bgControls} role="group" aria-labelledby="bg-mode-label">
            <div className={styles.segmented}>
              {BG_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`${styles.segment} ${bgMode === option.value ? styles.segmentActive : ''}`}
                  aria-pressed={bgMode === option.value}
                  onClick={() => setBgMode(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {bgMode === 'custom' && (
              <>
                <input
                  className={styles.colorInput}
                  type="color"
                  aria-label="自定义背景色"
                  value={customBgColor}
                  onChange={(event) => setCustomBgColor(event.target.value)}
                />
                <span className={styles.hex}>{customBgColor}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
