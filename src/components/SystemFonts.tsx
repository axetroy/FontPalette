import { useRef } from 'react';
import { MAX_FONTS } from '../data/presets';
import { useFontStore } from '../store/useFontStore';
import { useI18n } from '../i18n';
import styles from './SystemFonts.module.css';

const COMMON_CJK_KEYWORDS = [
  'microsoft yahei',
  'simhei',
  'simsun',
  'nsimsun',
  'kaiti',
  'fangsong',
  'pingfang',
  'hiragino',
  'source han',
  'noto sans cjk',
  'noto serif cjk',
  'wenquanyi',
  'droid sans fallback',
  'sarasa',
  '微软雅黑',
  '宋体',
  '黑体',
  '楷体',
  '仿宋',
  '思源',
];

export function SystemFonts() {
  const fonts = useFontStore((state) => state.fonts);
  const loadingCount = useFontStore((state) => state.loadingCount);
  const systemFonts = useFontStore((state) => state.systemFonts);
  const scanning = useFontStore((state) => state.systemFontScanning);
  const error = useFontStore((state) => state.systemFontError);
  const query = useFontStore((state) => state.systemFontQuery);
  const setQuery = useFontStore((state) => state.setSystemFontQuery);
  const scan = useFontStore((state) => state.scanSystemFonts);
  const addSystemFont = useFontStore((state) => state.addSystemFont);
  const addByName = useFontStore((state) => state.addSystemFontByName);
  const systemLoadingIds = useFontStore((state) => state.systemLoadingIds);
  const { t } = useI18n();

  const manualRef = useRef<HTMLInputElement>(null);

  const supported =
    typeof window !== 'undefined' &&
    typeof (window as unknown as { queryLocalFonts?: unknown }).queryLocalFonts === 'function';

  const addedIds = new Set(fonts.map((font) => font.id));
  const full =
    fonts.length + loadingCount + systemLoadingIds.length >= MAX_FONTS;

  const lowerQuery = query.trim().toLowerCase();
  let filtered = systemFonts;
  if (lowerQuery) {
    filtered = filtered.filter(
      (entry) =>
        entry.family.toLowerCase().includes(lowerQuery) ||
        entry.fullName.toLowerCase().includes(lowerQuery),
    );
  } else {
    filtered = filtered.filter((entry) =>
      COMMON_CJK_KEYWORDS.some((keyword) =>
        entry.family.toLowerCase().includes(keyword),
      ),
    );
  }
  const visible = filtered.slice(0, 60);

  return (
    <section className={styles.panel} aria-label={t('system.title')}>
      <div className={styles.head}>
        <h2 className={styles.title}>{t('system.title')}</h2>
        <span className={styles.caption}>
          {supported ? t('system.captionSupported') : t('system.captionUnsupported')}
        </span>
      </div>

      {supported && (
        <>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.scanButton}
              disabled={scanning}
              onClick={() => {
                void scan();
              }}
            >
              {scanning ? t('system.scanning') : systemFonts.length > 0 ? t('system.rescan') : t('system.scan')}
            </button>
            {systemFonts.length > 0 && (
              <input
                className={styles.search}
                type="search"
                placeholder={t('system.searchPlaceholder')}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
          </div>
          {error && <p className={styles.error}>{error}</p>}
          {systemFonts.length === 0 && !scanning && (
            <p className={styles.hint}>{t('system.scanHint')}</p>
          )}
          {systemFonts.length > 0 && visible.length === 0 && (
            <p className={styles.hint}>{t('system.noMatch')}</p>
          )}
          <ul className={styles.list}>
            {visible.map((entry) => {
              const added = addedIds.has(entry.id);
              const loading = systemLoadingIds.includes(entry.id);
              const disabled = added || loading || full;
              const statusText = loading ? t('builtin.loading') : added ? t('builtin.added') : t('builtin.add');
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={`${styles.item} ${added ? styles.itemAdded : ''}`}
                    disabled={disabled}
                    title={
                      added
                        ? t('builtin.alreadyAdded', { family: entry.family })
                        : full
                          ? t('builtin.limitReached', { max: MAX_FONTS })
                          : t('system.addAria', { family: entry.family })
                    }
                    onClick={() => {
                      void addSystemFont(entry);
                    }}
                  >
                    <span className={styles.itemInfo}>
                      <span className={styles.family}>{entry.family}</span>
                      <span className={styles.category}>
                        {entry.style}
                        {entry.weight ? ` · ${entry.weight}` : ''}
                      </span>
                    </span>
                    <span
                      className={`${styles.status} ${loading ? styles.loading : ''}`}
                    >
                      {statusText}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {filtered.length > 60 && (
            <p className={styles.hint}>{t('system.showingFirst60')}</p>
          )}
        </>
      )}

      <div className={styles.manual}>
        <input
          className={styles.search}
          type="text"
          placeholder={t('system.manualPlaceholder')}
                      ref={manualRef}
            defaultValue=""
          />
          <button
            type="button"
            className={styles.scanButton}
            disabled={full}
            onClick={() => {
              const name = manualRef.current?.value?.trim() ?? '';
              if (!name) return;
              void addByName(name);
              if (manualRef.current) manualRef.current.value = '';
            }}
        >
          {t('system.addByName')}
        </button>
        <p className={styles.hint}>
          {t('system.cssOnlyHint')}
        </p>
      </div>
    </section>
  );
}