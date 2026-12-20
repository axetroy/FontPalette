import { LANGUAGE_PRESETS, MAX_TEXT_LENGTH } from '../data/presets';
import { useFontStore } from '../store/useFontStore';
import { useI18n } from '../i18n';
import type { BgMode } from '../types/font';
import styles from './Toolbar.module.css';

export function Toolbar() {
  const { t, lang, setLang } = useI18n();
  const BG_OPTIONS: Array<{ value: BgMode; label: string }> = [
    { value: 'light', label: t('toolbar.bgLight') },
    { value: 'dark', label: t('toolbar.bgDark') },
    { value: 'custom', label: t('toolbar.bgCustom') },
  ];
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

  return (
    <section className={styles.toolbar} aria-label="预览设置">
      <div className={styles.group}>
        <div className={styles.labelRow}>
          <span className={styles.label}>{t('toolbar.presets')}</span>
          <span className={styles.subLabel}>{t('toolbar.presetsHint')}</span>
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
              {t(`languageLabels.${preset.key}`)}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.group}>
        <div className={styles.labelRow}>
                      <label className={styles.label} htmlFor="preview-text">
            {t('toolbar.previewText')}
          </label>
          <span className={styles.subLabel}>
            {t('toolbar.previewTextHint', { count: previewText.length, max: MAX_TEXT_LENGTH })}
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
            placeholder={t('toolbar.placeholder')}
            onChange={(event) => setPreviewText(event.target.value)}
          />
        </div>
      </div>

      <div className={styles.group}>
        <div className={styles.labelRow}>
          <span className={styles.label}>{t('toolbar.language')}</span>
        </div>
        <div className={styles.segmented} role="group" aria-label={t('toolbar.language')}>
          <button
            type="button"
            className={`${styles.segment} ${lang === 'zh' ? styles.segmentActive : ''}`}
            aria-pressed={lang === 'zh'}
            onClick={() => setLang('zh')}
          >
            中文
          </button>
          <button
            type="button"
            className={`${styles.segment} ${lang === 'en' ? styles.segmentActive : ''}`}
            aria-pressed={lang === 'en'}
            onClick={() => setLang('en')}
          >
            English
          </button>
        </div>
      </div>

      <div className={styles.row}>
        <div className={`${styles.group} ${styles.groupGrow}`}>
          <div className={styles.labelRow}>
                        <label className={styles.label} htmlFor="font-size">
            {t('toolbar.fontSize')}
          </label>
          <span className={styles.subLabel}>{t('toolbar.fontSizeHint')}</span>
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
              aria-valuetext={`${fontSize}px`}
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
              {t('toolbar.bgMode')}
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
                  aria-label={t('toolbar.customBgAria')}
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
