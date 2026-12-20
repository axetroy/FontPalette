import {
  formatPercent,
  supportLabel,
  supportedLabels,
} from '../data/coverage';
import type { LanguageSupport, LoadedFont } from '../types/font';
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
  const { meta } = font;
  const supported = supportedLabels(meta.coverage);
  const fileSizeLabel =
    font.fileSize >= 1024
      ? `${(font.fileSize / 1024).toFixed(1)} KB`
      : `${font.fileSize} B`;

  return (
    <section className={styles.panel} aria-label="字体属性面板">
      <header className={styles.head}>
        <p className={styles.eyebrow}>字体属性</p>
        <h2 className={styles.family}>{meta.fontFamily}</h2>
        <div className={styles.tags}>
          <span className={`${styles.tag} ${styles.tagPink}`}>{meta.subfamily}</span>
          <span className={`${styles.tag} ${styles.tagBlue}`}>{meta.style}</span>
          {meta.weight !== null && <span className={styles.tag}>字重 {meta.weight}</span>}
          <span className={styles.tag}>{font.format.toUpperCase()}</span>
        </div>
      </header>

      <section>
        <h3 className={styles.sectionTitle}>基础信息</h3>
        <div className={styles.list}>
          <div className={styles.row}>
            <span className={styles.rowLabel}>家族名</span>
            <span className={styles.rowValue}>{meta.fontFamily}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>完整名称</span>
            <span className={styles.rowValue}>{meta.fullName}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>样式</span>
            <span className={styles.rowValue}>{meta.subfamily}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>版本</span>
            <span className={styles.rowValue}>{meta.version}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>文件名</span>
            <span className={styles.rowValue}>{font.fileName}</span>
          </div>
        </div>
      </section>

      <section>
        <h3 className={styles.sectionTitle}>技术参数</h3>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>字形总数</span>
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
              <span className={styles.statUnit}>字体单位</span>
            </span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>descender</span>
            <span className={styles.statValue}>
              {meta.descender}
              <span className={styles.statUnit}>字体单位</span>
            </span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>覆盖码位区间</span>
            <span className={styles.statValue}>{meta.charRanges.length.toLocaleString('zh-CN')}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>文件大小</span>
            <span className={styles.statValue}>{fileSizeLabel}</span>
          </div>
        </div>
        <p className={styles.hint} style={{ marginTop: 8 }}>
          ascender / descender 以字体设计网格（unitsPerEm）为单位。
        </p>
      </section>

      <section>
        <h3 className={styles.sectionTitle}>扩展参数</h3>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>斜体角度</span>
            <span className={styles.statValue}>{meta.italicAngle ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>x 高度</span>
            <span className={styles.statValue}>{meta.xHeight ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>大写高度</span>
            <span className={styles.statValue}>{meta.capHeight ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>下划线位置</span>
            <span className={styles.statValue}>{meta.underlinePosition ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>下划线粗细</span>
            <span className={styles.statValue}>{meta.underlineThickness ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>删除线位置</span>
            <span className={styles.statValue}>{meta.strikethroughPosition ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>删除线粗细</span>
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
            <span className={styles.statLabel}>宽度类别</span>
            <span className={styles.statValue}>{meta.widthClass ?? '—'}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>厂商 ID</span>
            <span className={styles.statValue}>{meta.vendorId ?? '—'}</span>
          </div>
        </div>
      </section>

      {(meta.copyright || meta.designer || meta.manufacturer || meta.license) && (
        <section>
          <h3 className={styles.sectionTitle}>作者与版权</h3>
          <div className={styles.list}>
            {meta.manufacturer && (
              <div className={styles.row}>
                <span className={styles.rowLabel}>厂商</span>
                <span className={styles.rowValue}>{meta.manufacturer}</span>
              </div>
            )}
            {meta.designer && (
              <div className={styles.row}>
                <span className={styles.rowLabel}>设计师</span>
                <span className={styles.rowValue}>{meta.designer}</span>
              </div>
            )}
            {meta.copyright && (
              <div className={styles.row}>
                <span className={styles.rowLabel}>版权</span>
                <span className={styles.rowValue}>{meta.copyright}</span>
              </div>
            )}
            {meta.license && (
              <div className={styles.row}>
                <span className={styles.rowLabel}>许可</span>
                <span className={styles.rowValue}>{meta.license}</span>
              </div>
            )}
          </div>
        </section>
      )}

      <section>
        <h3 className={styles.sectionTitle}>语言包含检测</h3>
        <p className={styles.summary}>
          {supported.length > 0 ? (
            <>
              已包含 {supported.length} 种语言：<strong>{supported.join('、')}</strong>
            </>
          ) : (
            '未检测到常见语言的基础字符'
          )}
        </p>
        <div className={styles.coverage}>
          {meta.coverage.map((item) => (
            <div
              className={styles.coverageRow}
              key={item.key}
              title={`${item.covered} / ${item.total} 个样本字符`}
            >
              <span className={styles.coverageLabel}>{item.label}</span>
              <span
                className={`${styles.badge} ${BADGE_CLASS[item.status]}`}
                aria-label={`${item.label}：${supportLabel(item.status)}`}
              >
                {supportLabel(item.status)}
              </span>
              <div
                className={styles.bar}
                role="progressbar"
                aria-label={`${item.label}字符集覆盖度`}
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
          按各语言的基础字符样本判断：样本覆盖 90% 以上记为“支持”，只覆盖一部分记为“部分支持”。
        </p>
      </section>
    </section>
  );
}
