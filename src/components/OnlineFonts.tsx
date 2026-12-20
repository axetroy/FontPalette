import { useRef, useState } from 'react';
import { MAX_FONTS } from '../data/presets';
import { ONLINE_FONTS } from '../data/onlineFonts';
import { useFontStore } from '../store/useFontStore';
import { useI18n } from '../i18n';
import styles from './SystemFonts.module.css';

export function OnlineFonts() {
  const fonts = useFontStore((state) => state.fonts);
  const loadingCount = useFontStore((state) => state.loadingCount);
  const onlineLoadingIds = useFontStore((state) => state.onlineLoadingIds);
  const addOnlineFont = useFontStore((state) => state.addOnlineFont);
  const addFontFromUrl = useFontStore((state) => state.addFontFromUrl);
  const { t } = useI18n();

  const [url, setUrl] = useState('');
  const urlRef = useRef<HTMLInputElement>(null);

  const addedIds = new Set(fonts.map((font) => font.id));
  const full = fonts.length + loadingCount + onlineLoadingIds.length >= MAX_FONTS;

  return (
    <section className={styles.panel} aria-label={t('online.title')}>
      <div className={styles.head}>
        <h2 className={styles.title}>{t('online.title')}</h2>
        <span className={styles.caption}>{t('online.caption')}</span>
      </div>
      <ul className={styles.list}>
        {ONLINE_FONTS.map((font) => {
          const added = addedIds.has(font.id);
          const loading = onlineLoadingIds.includes(font.id);
          const disabled = added || loading || full;
          const statusText = loading ? t('builtin.loading') : added ? t('builtin.added') : t('builtin.add');
          const title = added
            ? t('builtin.alreadyAdded', { family: font.family })
            : full
              ? t('builtin.limitReached', { max: MAX_FONTS })
              : t('online.downloadAria', { family: font.family })
          return (
            <li key={font.id}>
              <button
                type="button"
                className={`${styles.item} ${added ? styles.itemAdded : ''}`}
                disabled={disabled}
                title={title}
                aria-label={`${title}（${font.category}）`}
                onClick={() => {
                  void addOnlineFont(font.id);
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

      <div className={styles.manual}>
        <input
          className={styles.search}
          type="url"
          placeholder={t('online.urlPlaceholder')}
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          ref={urlRef}
        />
        <button
          type="button"
          className={styles.scanButton}
          disabled={full || !url.trim()}
          onClick={() => {
            const value = url.trim();
            if (!value) return;
            void addFontFromUrl(value).then((added) => {
              if (added) setUrl('');
            });
          }}
        >
          {t('online.addUrl')}
        </button>
        <p className={styles.hint}>
          {t('online.corsHint')}
        </p>
      </div>
    </section>
  );
}