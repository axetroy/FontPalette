import { useRef, useState } from 'react';
import { MAX_FONTS } from '../data/presets';
import { ONLINE_FONTS } from '../data/onlineFonts';
import { useFontStore } from '../store/useFontStore';
import styles from './BuiltinFonts.module.css';

export function OnlineFonts() {
  const fonts = useFontStore((state) => state.fonts);
  const loadingCount = useFontStore((state) => state.loadingCount);
  const onlineLoadingIds = useFontStore((state) => state.onlineLoadingIds);
  const addOnlineFont = useFontStore((state) => state.addOnlineFont);
  const addFontFromUrl = useFontStore((state) => state.addFontFromUrl);

  const [url, setUrl] = useState('');
  const urlRef = useRef<HTMLInputElement>(null);

  const addedIds = new Set(fonts.map((font) => font.id));
  const full = fonts.length + loadingCount + onlineLoadingIds.length >= MAX_FONTS;

  return (
    <section className={styles.panel} aria-label="在线字体">
      <div className={styles.head}>
        <h2 className={styles.title}>在线字体</h2>
        <span className={styles.caption}>运行时从网络下载，不内置到应用</span>
      </div>
      <ul className={styles.list}>
        {ONLINE_FONTS.map((font) => {
          const added = addedIds.has(font.id);
          const loading = onlineLoadingIds.includes(font.id);
          const disabled = added || loading || full;
          const statusText = loading ? '加载中…' : added ? '已添加' : '+ 添加';
          const title = added
            ? `${font.family} 已添加`
            : full
              ? `最多只能添加 ${MAX_FONTS} 个字体，请先移除一个`
              : `下载在线字体 ${font.family}`;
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
          placeholder="输入字体文件 URL（.woff/.ttf/.otf）"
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
            void addFontFromUrl(value);
            setUrl('');
          }}
        >
          从 URL 添加
        </button>
        <p className={styles.hint}>
          需要目标地址允许跨域下载（CORS）。
        </p>
      </div>
    </section>
  );
}