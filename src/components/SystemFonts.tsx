import { useRef } from 'react';
import { MAX_FONTS } from '../data/presets';
import { useFontStore } from '../store/useFontStore';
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
    <section className={styles.panel} aria-label="系统字体">
      <div className={styles.head}>
        <h2 className={styles.title}>系统字体</h2>
        <span className={styles.caption}>
          {supported
            ? '扫描本机已安装字体，无需下载'
            : '当前浏览器不支持扫描，请手动输入字体名'}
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
              {scanning ? '扫描中…' : systemFonts.length > 0 ? '重新扫描' : '扫描系统字体'}
            </button>
            {systemFonts.length > 0 && (
              <input
                className={styles.search}
                type="search"
                placeholder="搜索字体名"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
          </div>
          {error && <p className={styles.error}>{error}</p>}
          {systemFonts.length === 0 && !scanning && (
            <p className={styles.hint}>点击「扫描系统字体」并授权后显示本机字体。</p>
          )}
          {systemFonts.length > 0 && visible.length === 0 && (
            <p className={styles.hint}>没有匹配的字体，尝试其他关键词。</p>
          )}
          <ul className={styles.list}>
            {visible.map((entry) => {
              const added = addedIds.has(entry.id);
              const loading = systemLoadingIds.includes(entry.id);
              const disabled = added || loading || full;
              const statusText = loading ? '加载中…' : added ? '已添加' : '+ 添加';
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={`${styles.item} ${added ? styles.itemAdded : ''}`}
                    disabled={disabled}
                    title={
                      added
                        ? `${entry.family} 已添加`
                        : full
                          ? `最多只能添加 ${MAX_FONTS} 个字体，请先移除一个`
                          : `添加系统字体 ${entry.family}`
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
            <p className={styles.hint}>仅显示前 60 项，请用搜索缩小范围。</p>
          )}
        </>
      )}

      <div className={styles.manual}>
        <input
          className={styles.search}
          type="text"
          placeholder="输入系统字体名，如 Microsoft YaHei"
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
          按名称添加
        </button>
        <p className={styles.hint}>
          仅 CSS 预览，不提供字形数据与 Canvas 渲染。
        </p>
      </div>
    </section>
  );
}