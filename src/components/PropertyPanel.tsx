import {
  formatPercent,
} from '../data/coverage';
import type { LanguageSupport, LoadedFont } from '../types/font';
import { useI18n } from '../i18n';
import styles from './PropertyPanel.module.css';

interface PropertyPanelProps {
  font: LoadedFont;
}

const BADGE_CLASS: Record<LanguageSupport, string> = {
  full: styles.badgeFull,
  partial: styles.badgePartial,
  none: styles.badgeNone,
};

export function PropertyPanel({ font }: PropertyPanelProps) {
  const { t } = useI18n();
  const { meta } = font;
  const supportedKeys = meta.coverage.filter((c) => c.status === 'full').map((c) => c.key);
  const supported = supportedKeys.map((k) => t(`languageLabels.${k}`));
  const fileSizeLabel =
    font.fileSize >= 1024
      ? `${(font.fileSize / 1024).toFixed(1)} KB`
      : `${font.fileSize} B`;

  return (
    <section className={styles.panel} aria-label={t('property.title')}>
      <header className={styles.head}>
        <p className={styles.eyebrow}>{t('property.eyebrow')}</p>
        <h2 className={styles.family}>{meta.fontFamily}</h2>
        <div className={styles.tags}>
          <span className={`${styles.tag} ${styles.tagPink}`}>{meta.subfamily}</span>
          <span className={`${styles.tag} ${styles.tagBlue}`}>{meta.style}</span>
          {meta.weight !== null && <span className={styles.tag}>{t('property.weight', { w: meta.weight })}</span>}
          <span className={styles.tag}>{font.format.toUpperCase()}</span>
        </div>
      </header>

      <section>
        <h3 className={styles.sectionTitle}>{t('property.basic')}</h3>
        <div className={styles.list}>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('property.family')}</span>
            <span className={styles.rowValue}>{meta.fontFamily}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('property.fullName')}</span>
            <span className={styles.rowValue}>{meta.fullName}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('property.style')}</span>
            <span className={styles.rowValue}>{meta.subfamily}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('property.version')}</span>
            <span className={styles.rowValue}>{meta.version}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('property.fileName')}</span>
            <span className={styles.rowValue}>{font.fileName}</span>
          </div>
        </div>
      </section>

      <section>
        <h3 className={styles.sectionTitle}>{t('property.tech')}</h3>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.glyphs')}</span>
            <span className={styles.statValue}>{meta.numGlyphs.toLocaleString('zh-CN')}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>unitsPerEm</span>
            <span className={styles.statValue}>{meta.unitsPerEm}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>ascender</span>
            <span className={styles.statValue}>
              {meta.ascender}
              <span className={styles.statUnit}>{t('property.units')}</span>
            </span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>descender</span>
            <span className={styles.statValue}>
              {meta.descender}
              <span className={styles.statUnit}>{t('property.units')}</span>
            </span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.codepointRanges')}</span>
            <span className={styles.statValue}>{meta.charRanges.length.toLocaleString('zh-CN')}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.fileSize')}</span>
            <span className={styles.statValue}>{fileSizeLabel}</span>
          </div>
        </div>
        <p className={styles.hint} style={{ marginTop: 8 }}>
          {t('property.unitsHint')}
        </p>
      </section>

      <section>
        <h3 className={styles.sectionTitle}>{t('property.extended')}</h3>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.italicAngle')}</span>
            <span className={styles.statValue}>{meta.italicAngle ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.xHeight')}</span>
            <span className={styles.statValue}>{meta.xHeight ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.capHeight')}</span>
            <span className={styles.statValue}>{meta.capHeight ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.underlinePos')}</span>
            <span className={styles.statValue}>{meta.underlinePosition ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.underlineThick')}</span>
            <span className={styles.statValue}>{meta.underlineThickness ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.strikePos')}</span>
            <span className={styles.statValue}>{meta.strikethroughPosition ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.strikeThick')}</span>
            <span className={styles.statValue}>{meta.strikethroughThickness ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>typo ascender</span>
            <span className={styles.statValue}>{meta.typoAscender ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>typo descender</span>
            <span className={styles.statValue}>{meta.typoDescender ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>typo line gap</span>
            <span className={styles.statValue}>{meta.typoLineGap ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>win ascent</span>
            <span className={styles.statValue}>{meta.winAscent ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>win descent</span>
            <span className={styles.statValue}>{meta.winDescent ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.widthClass')}</span>
            <span className={styles.statValue}>{meta.widthClass ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>{t('property.vendorId')}</span>
            <span className={styles.statValue}>{meta.vendorId ?? '—'}</span>
          </div>
        </div>
      </section>

      {(meta.copyright || meta.designer || meta.manufacturer || meta.license) && (
        <section>
          <h3 className={styles.sectionTitle}>{t('property.author')}</h3>
          <div className={styles.list}>
            {meta.manufacturer && (
              <div className={styles.row}>
                <span className={styles.rowLabel}>{t('property.manufacturer')}</span>
                <span className={styles.rowValue}>{meta.manufacturer}</span>
              </div>
            )}
            {meta.designer && (
              <div className={styles.row}>
                <span className={styles.rowLabel}>{t('property.designer')}</span>
                <span className={styles.rowValue}>{meta.designer}</span>
              </div>
            )}
            {meta.copyright && (
              <div className={styles.row}>
                <span className={styles.rowLabel}>{t('property.copyright')}</span>
                <span className={styles.rowValue}>{meta.copyright}</span>
              </div>
            )}
            {meta.license && (
              <div className={styles.row}>
                <span className={styles.rowLabel}>{t('property.license')}</span>
                <span className={styles.rowValue}>{meta.license}</span>
              </div>
            )}
          </div>
        </section>
      )}

      <section>
        <h3 className={styles.sectionTitle}>{t('property.coverage')}</h3>
        <p className={styles.summary}>
          {supported.length > 0 ? (
            <>
              {t('property.supportedCount', { n: supported.length })}: <strong>{supported.join('、')}</strong>
            </>
          ) : (
            t('property.noneDetected')
          )}
        </p>
        <div className={styles.coverage}>
          {meta.coverage.map((item) => (
            <div
              className={styles.coverageRow}
              key={item.key}
                              title={t('property.sampleCount', { covered: item.covered, total: item.total })}
            >
              <span className={styles.coverageLabel}>{t(`languageLabels.${item.key}`)}</span>
              <span
                className={`${styles.badge} ${BADGE_CLASS[item.status]}`}
                aria-label={`${t(`languageLabels.${item.key}`)}：${t(`property.status.${item.status}`)}`}
              >
                {t(`property.status.${item.status}`)}
              </span>
              <div
                className={styles.bar}
                role="progressbar"
                aria-label={t('property.coverageAria', { lang: t(`languageLabels.${item.key}`) })}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(item.percent)}
              >
                <span
                  className={styles.barFill}
                  style={{ width: `${Math.min(100, item.percent)}%` }}
                />
              </div>
              <span className={styles.coverageValue}>{formatPercent(item.percent)}</span>
            </div>
          ))}
        </div>
        <p className={styles.hint} style={{ marginTop: 10 }}>
          {t('property.coverageHint')}
        </p>
      </section>
    </section>
  );
}
