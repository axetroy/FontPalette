import { BuiltinFonts } from './components/BuiltinFonts';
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
        <span className={styles.badge}>纯前端 · 本地解析 · 零上传</span>
      </header>

      <main className={styles.main} data-has-props={selectedFont ? 'true' : 'false'}>
        <aside className={styles.sidebar}>
          <UploadZone />
          <BuiltinFonts />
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
            </>
          ) : (
            <EmptyState />
          )}
        </section>

        {selectedFont && (
          <aside className={styles.properties}>
            <PropertyPanel font={selectedFont} />
          </aside>
        )}
      </main>

      <Toast />
    </div>
  );
}
