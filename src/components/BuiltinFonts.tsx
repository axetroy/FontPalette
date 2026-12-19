import { BUILTIN_FONTS } from '../data/builtinFonts';
import { MAX_FONTS } from '../data/presets';
import { useFontStore } from '../store/useFontStore';
import styles from './BuiltinFonts.module.css';

export function BuiltinFonts() {
  const fonts = useFontStore((state) => state.fonts);
  const loadingCount = useFontStore((state) => state.loadingCount);
  const builtinLoadingIds = useFontStore((state) => state.builtinLoadingIds);
  const addBuiltinFont = useFontStore((state) => state.addBuiltinFont);

  const addedIds = new Set(
    fonts.map((font) => font.builtinId).filter((id): id is string => typeof id === 'string'),
  );
  const full = fonts.length + loadingCount + builtinLoadingIds.length >= MAX_FONTS;

  return (
    <section className={styles.panel} aria-label="内置字体">
      <div className={styles.head}>
        <h2 className={styles.title}>内置字体</h2>
        <span className={styles.caption}>常见开源字体，点击即可添加，无需上传</span>
      </div>
      <ul className={styles.list}>
        {BUILTIN_FONTS.map((font) => {
          const added = addedIds.has(font.id);
          const loading = builtinLoadingIds.includes(font.id);
          const disabled = added || loading || full;
          const statusText = loading ? '加载中…' : added ? '已添加' : '+ 添加';
          const title = added
            ? `${font.family} 已添加`
            : full
              ? `最多只能添加 ${MAX_FONTS} 个字体，请先移除一个`
              : `添加内置字体 ${font.family}`;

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
