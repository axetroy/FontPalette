import { useEffect, useState } from 'react';
import { BuiltinFonts } from './components/BuiltinFonts';
import { SystemFonts } from './components/SystemFonts';
import { OnlineFonts } from './components/OnlineFonts';
import { CartoonA } from './components/CartoonA';
import { CompareBar } from './components/CompareBar';
import { EmptyState } from './components/EmptyState';
import { FontCard } from './components/FontCard';
import { PreviewCanvas } from './components/PreviewCanvas';
import { PropertyPanel } from './components/PropertyPanel';
import { Toast } from './components/Toast';
import { Toolbar } from './components/Toolbar';
import { UploadZone } from './components/UploadZone';
import { MAX_FONTS } from './data/presets';
import { useFontStore } from './store/useFontStore';
import styles from './App.module.css';

export default function App() {
  const fonts = useFontStore((state) => state.fonts);
  const selectedFont = useFontStore(
    (state) => state.fonts.find((font) => font.id === state.selectedFontId) ?? state.fonts[0] ?? null,
  );
  const hasFonts = fonts.length > 0;
  const [sourceTab, setSourceTab] = useState<'upload' | 'builtin' | 'system' | 'online'>('upload');

  const getPropertyPanel = (): HTMLDivElement | null =>
    document.getElementById('property-panel') as HTMLDivElement | null;

  const triggerHighlight = (): void => {
    const el = getPropertyPanel();
    if (!el) return;
    // 使用 Web Animations API，不受 React 重渲染影响
    el.animate(
      [
        { boxShadow: '0 0 0 8px rgba(217, 87, 138, 0.45)' },
        { boxShadow: '0 0 0 0 rgba(217, 87, 138, 0)' },
      ],
      { duration: 2500, easing: 'ease' },
    );
  };

  useEffect(() => {
    const handler = () => {
      const el = getPropertyPanel();
      if (!el) return;
      let triggered = false;
      const run = () => {
        if (triggered) return;
        triggered = true;
        window.clearTimeout(fallback);
        window.removeEventListener('scrollend', onScrollEnd);
        triggerHighlight();
      };
      const onScrollEnd = () => run();
      let fallback = window.setTimeout(run, 600);
      window.addEventListener('scrollend', onScrollEnd, { once: true });
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('fontpalette:show-properties', handler);
    return () => window.removeEventListener('fontpalette:show-properties', handler);
  }, []);


  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <CartoonA size={52} />
          <div>
            <h1 className={styles.title}>
              Font<span>Palette</span>
            </h1>
            <p className={styles.tagline}>字体调色盘 · 上传即看，多字体同屏对比</p>
          </div>
        </div>
        <div className={styles.headerActions}>
          <span className={styles.badge}>纯前端 · 本地解析 · 零上传</span>
          <a
            className={styles.repoLink}
            href="https://github.com/axetroy/FontPalette"
            target="_blank"
            rel="noreferrer"
            aria-label="在 GitHub 查看 FontPalette 源码"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5z" />
            </svg>
            GitHub
          </a>
        </div>
      </header>

      <main className={styles.main} data-has-props={selectedFont ? 'true' : 'false'}>
        <aside className={styles.sidebar}>
          <div className={styles.sourceTabs} role="tablist" aria-label="字体来源">
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === 'upload'}
              className={`${styles.sourceTab} ${sourceTab === 'upload' ? styles.sourceTabActive : ''}`}
              onClick={() => setSourceTab('upload')}
            >
              上传
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === 'builtin'}
              className={`${styles.sourceTab} ${sourceTab === 'builtin' ? styles.sourceTabActive : ''}`}
              onClick={() => setSourceTab('builtin')}
            >
              内置
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === 'system'}
              className={`${styles.sourceTab} ${sourceTab === 'system' ? styles.sourceTabActive : ''}`}
              onClick={() => setSourceTab('system')}
            >
              系统
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === 'online'}
              className={`${styles.sourceTab} ${sourceTab === 'online' ? styles.sourceTabActive : ''}`}
              onClick={() => setSourceTab('online')}
            >
              在线
            </button>
          </div>
          <div className={styles.sourcePanel}>
            {sourceTab === 'upload' && <UploadZone />}
            {sourceTab === 'builtin' && <BuiltinFonts />}
            {sourceTab === 'system' && <SystemFonts />}
            {sourceTab === 'online' && <OnlineFonts />}
          </div>
          {hasFonts && (
            <section className={styles.fontList} aria-label="已添加的字体">
              <h2 className={styles.fontListTitle}>
                已添加字体
                <span className={styles.count}>
                  {fonts.length}/{MAX_FONTS}
                </span>
              </h2>
              {fonts.map((font) => (
                <FontCard key={font.id} font={font} active={font.id === selectedFont?.id} />
              ))}
            </section>
          )}
        </aside>

        <section className={styles.workspace}>
          {hasFonts ? (
            <>
              <Toolbar />
              <CompareBar />
              <PreviewCanvas />
              {selectedFont && (
                <div
                  id="property-panel"
                  className={styles.propertyPanelWrap}
                >
                  <PropertyPanel font={selectedFont} />
                </div>
              )}
            </>
          ) : (
            <EmptyState />
          )}
        </section>
      </main>

      <Toast />
    </div>
  );
}
