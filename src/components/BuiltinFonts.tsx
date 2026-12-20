import { BUILTIN_FONTS } from '../data/builtinFonts';
import { MAX_FONTS } from '../data/presets';
import { useFontStore } from '../store/useFontStore';
import { useI18n } from '../i18n';
import styles from './BuiltinFonts.module.css';

export function BuiltinFonts() {
  const fonts = useFontStore((state) => state.fonts);
  const loadingCount = useFontStore((state) => state.loadingCount);
  const builtinLoadingIds = useFontStore((state) => state.builtinLoadingIds);
  const addBuiltinFont = useFontStore((state) => state.addBuiltinFont);
  const { t } = useI18n();

  const addedIds = new Set(
    fonts.map((font) => font.builtinId).filter((id): id is string => typeof id === 'string'),
  );
  const full = fonts.length + loadingCount + builtinLoadingIds.length >= MAX_FONTS;

  return (
    <section className={styles.panel} aria-label={t('builtin.title')}>
      <div className={styles.head}>
        <h2 className={styles.title}>{t('builtin.title')}</h2>
        <span className={styles.caption}>{t('builtin.caption')}</span>
      </div>
      <ul className={styles.list}>
        {BUILTIN_FONTS.map((font) => {
          const added = addedIds.has(font.id);
          const loading = builtinLoadingIds.includes(font.id);
          const disabled = added || loading || full;
          const statusText = loading ? t('builtin.loading') : added ? t('builtin.added') : t('builtin.add');
          const title = added
            ? t('builtin.alreadyAdded', { family: font.family })
            : full
              ? t('builtin.limitReached', { max: MAX_FONTS })
              : t('builtin.addAria', { family: font.family });

          return (
            <li key={font.id}>
              <button
                type="button"
                className={`${styles.item} ${added ? styles.itemAdded : ''}`}
                disabled={disabled}
                title={title}
                aria-label={`${title}（${font.category}）`}
                onClick={() => {
                  void addBuiltinFont(font.id);
                }}
              >
                <span className={styles.itemInfo}>
                  <span className={styles.family}>{font.family}</span>
                  <span className={styles.category}>
                    {font.category} · {font.subfamily}
                  </span>
                </span>
                <span className={`${styles.status} ${loading ? styles.loading : ''}`}>
                  {statusText}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
