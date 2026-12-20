import {
  formatPercent,
} from '../data/coverage';
import type { LanguageSupport, LoadedFont } from '../types/font';
import { useState } from 'react';
import { useI18n } from '../i18n';
import { useFontStore } from '../store/useFontStore';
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
  const { t, lang } = useI18n();
  const [showDetails, setShowDetails] = useState(false);
  const pageFontId = useFontStore((state) => state.pageFontId);
  const setPageFont = useFontStore((state) => state.setPageFont);
  const pageFontApplied = pageFontId === font.id;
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
          {meta.copyright && (
            <div className={styles.row}>
              <span className={styles.rowLabel}>{t('property.copyright')}</span>
              <span className={styles.rowValue}>{meta.copyright}</span>
            </div>
          )}
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('property.applyToPage')}</span>
            <button
              type="button"
              className={styles.detailsToggle}
              onClick={() => (pageFontApplied ? setPageFont(null) : setPageFont(font.id))}
              aria-pressed={pageFontApplied}
            >
              {pageFontApplied ? t('property.resetPageFont') : t('property.applyToPageAction')}
            </button>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('property.fileName')}</span>
            <span className={styles.rowValue}>{font.fileName}</span>
          </div>
        </div>
      </section>

      <section>
        <div className={styles.sectionHeader}>
          <h3 className={styles.sectionTitle}>{t('property.tech')}</h3>
          <button
            type="button"
            className={styles.detailsToggle}
            onClick={() => setShowDetails((value) => !value)}
          >
            {showDetails ? t('property.hideDetails') : t('property.details')}
          </button>
        </div>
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

      {showDetails && (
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

          {(meta.copyright || meta.designer || meta.manufacturer || meta.license || meta.trademark || meta.description) && (
            <div className={styles.list} style={{ marginTop: 12 }}>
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
              {meta.license && (
                <div className={styles.row}>
                  <span className={styles.rowLabel}>{t('property.license')}</span>
                  <span className={styles.rowValue}>{meta.license}</span>
                </div>
              )}
              {meta.trademark && (
                <div className={styles.row}>
                  <span className={styles.rowLabel}>{t('property.trademark')}</span>
                  <span className={styles.rowValue}>{meta.trademark}</span>
                </div>
              )}
              {meta.description && (
                <div className={styles.row}>
                  <span className={styles.rowLabel}>{t('property.description')}</span>
                  <span className={styles.rowValue}>{meta.description}</span>
                </div>
              )}
            </div>
          )}

          <div className={styles.list} style={{ marginTop: 12 }}>
            {[
              [t('property.postscriptName'), meta.postscriptName],
              [t('property.uniqueId'), meta.uniqueId],
              [t('property.preferredFamily'), meta.preferredFamily],
              [t('property.preferredSubfamily'), meta.preferredSubfamily],
              [t('property.compatibleFullName'), meta.compatibleFullName],
              [t('property.sampleText'), meta.sampleText],
              [t('property.fontRevision'), meta.fontRevision],
              [t('property.created'), meta.created ? new Date(meta.created).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en') : null],
              [t('property.modified'), meta.modified ? new Date(meta.modified).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en') : null],
              [t('property.headFlags'), meta.headFlags],
              [t('property.lowestRecPPEM'), meta.lowestRecPPEM],
              [t('property.advanceWidthMax'), meta.advanceWidthMax],
              [t('property.minLeftSideBearing'), meta.minLeftSideBearing],
              [t('property.minRightSideBearing'), meta.minRightSideBearing],
              [t('property.xMaxExtent'), meta.xMaxExtent],
              [t('property.caretSlopeRise'), meta.caretSlopeRise],
              [t('property.caretSlopeRun'), meta.caretSlopeRun],
              [t('property.caretOffset'), meta.caretOffset],
              [t('property.hheaLineGap'), meta.hheaLineGap],
              [t('property.numberOfHMetrics'), meta.numberOfHMetrics],
              [t('property.maxPoints'), meta.maxPoints],
              [t('property.maxContours'), meta.maxContours],
              [t('property.maxCompositePoints'), meta.maxCompositePoints],
              [t('property.maxCompositeContours'), meta.maxCompositeContours],
              [t('property.maxZones'), meta.maxZones],
              [t('property.maxTwilightPoints'), meta.maxTwilightPoints],
              [t('property.maxStorage'), meta.maxStorage],
              [t('property.maxFunctionDefs'), meta.maxFunctionDefs],
              [t('property.maxInstructionDefs'), meta.maxInstructionDefs],
              [t('property.maxStackElements'), meta.maxStackElements],
              [t('property.maxSizeOfInstructions'), meta.maxSizeOfInstructions],
              [t('property.maxComponentElements'), meta.maxComponentElements],
              [t('property.maxComponentDepth'), meta.maxComponentDepth],
              [t('property.fsType'), meta.fsType],
              [t('property.fsSelection'), meta.fsSelection],
              [t('property.firstCharIndex'), meta.firstCharIndex],
              [t('property.lastCharIndex'), meta.lastCharIndex],
              [t('property.unicodeRanges'), meta.unicodeRanges?.join('，')],
              [t('property.codePageRanges'), meta.codePageRanges?.join('，')],
              [t('property.panose'), meta.panose],
              [t('property.defaultChar'), meta.defaultChar],
              [t('property.breakChar'), meta.breakChar],
              [t('property.maxContext'), meta.maxContext],
              [t('property.isFixedPitch'), meta.isFixedPitch === null ? null : meta.isFixedPitch ? (lang === 'zh' ? '是' : 'Yes') : (lang === 'zh' ? '否' : 'No')],
              [t('property.minMemType42'), meta.minMemType42],
              [t('property.maxMemType42'), meta.maxMemType42],
              [t('property.minMemType1'), meta.minMemType1],
              [t('property.maxMemType1'), meta.maxMemType1],
              [t('property.postNumGlyphs'), meta.postNumGlyphs],
              [t('property.kerningPairs'), meta.kerningPairs],
            ]
              .filter(([, value]) => value !== null && value !== undefined && value !== '')
              .map(([label, value]) => (
                <div className={styles.row} key={String(label)}>
                  <span className={styles.rowLabel}>{label}</span>
                  <span className={styles.rowValue}>{String(value)}</span>
                </div>
              ))}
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
