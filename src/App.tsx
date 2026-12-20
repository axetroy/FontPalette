import { useEffect, useRef, useState } from 'react';
import { lazy, Suspense } from 'react';
const BuiltinFonts = lazy(() => import('./components/BuiltinFonts').then((m) => ({ default: m.BuiltinFonts })));
const SystemFonts = lazy(() => import('./components/SystemFonts').then((m) => ({ default: m.SystemFonts })));
const OnlineFonts = lazy(() => import('./components/OnlineFonts').then((m) => ({ default: m.OnlineFonts })));
const PreviewCanvas = lazy(() => import('./components/PreviewCanvas').then((m) => ({ default: m.PreviewCanvas })));
const PropertyPanel = lazy(() => import('./components/PropertyPanel').then((m) => ({ default: m.PropertyPanel })));

import { CartoonA } from './components/CartoonA';
import { CompareBar } from './components/CompareBar';
import { EmptyState } from './components/EmptyState';
import { FontCard } from './components/FontCard';
import { Toast } from './components/Toast';
import { PwaUpdater } from './components/PwaUpdater';
import { InstallPrompt } from './components/InstallPrompt';
import { Toolbar } from './components/Toolbar';
import { UploadZone } from './components/UploadZone';
import { MAX_FONTS } from './data/presets';
import { useFontStore } from './store/useFontStore';
import { useI18n } from './i18n';
import type { UiLangPref } from './i18n';
import styles from './App.module.css';

export default function App() {
  const fonts = useFontStore((state) => state.fonts);
  const selectedFont = useFontStore(
    (state) => state.fonts.find((font) => font.id === state.selectedFontId) ?? state.fonts[0] ?? null,
  );
  const hasFonts = fonts.length > 0;
  const { t, lang, langPref, setLangPref } = useI18n();
  const [langOpen, setLangOpen] = useState(false);
  const [langActiveIndex, setLangActiveIndex] = useState(0);
  const langRef = useRef<HTMLDivElement>(null);
  const langOptions: Array<{ value: UiLangPref; label: string }> = [
    { value: 'system', label: t('toolbar.languageSystem') },
    { value: 'zh', label: '中文' },
    { value: 'en', label: 'English' },
  ];
  const openLangMenu = (index?: number) => {
    const fallback = langOptions.findIndex((option) => option.value === langPref);
    setLangActiveIndex(index ?? (fallback >= 0 ? fallback : 0));
    setLangOpen(true);
  };
  const langButtonRef = useRef<HTMLButtonElement>(null);
  const langOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  useEffect(() => {
    if (!langOpen) return;
    const onDown = (event: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setLangOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLangOpen(false);
        langButtonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [langOpen]);

    useEffect(() => {
    if (!langOpen) return;
    window.requestAnimationFrame(() => {
      langOptionRefs.current[langActiveIndex]?.focus();
    });
  }, [langOpen, langActiveIndex]);

  const currentLangLabel = langOptions.find((option) => option.value === langPref)?.label ?? '';
  const updatedTime = new Date(__GIT_UPDATED_AT__).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const [sourceTab, setSourceTab] = useState<'upload' | 'builtin' | 'system' | 'online'>(() => {
    try {
      const v = localStorage.getItem('fontpalette.sourceTab');
      if (v === 'upload' || v === 'builtin' || v === 'system' || v === 'online') return v;
    } catch {
      // ignore
    }
    return 'upload';
  });

  useEffect(() => {
    try {
      localStorage.setItem('fontpalette.sourceTab', sourceTab);
    } catch {
      // ignore
    }
  }, [sourceTab]);

  const sourceTabs: Array<'upload' | 'builtin' | 'system' | 'online'> = ['upload', 'builtin', 'system', 'online'];
  const handleSourceTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = sourceTabs.indexOf(sourceTab);
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSourceTab(sourceTabs[(idx + 1) % sourceTabs.length]);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSourceTab(sourceTabs[(idx - 1 + sourceTabs.length) % sourceTabs.length]);
    }
  };

  const getPropertyPanel = (): HTMLDivElement | null =>
    document.getElementById('property-panel') as HTMLDivElement | null;

  const triggerHighlight = (): void => {
    const el = getPropertyPanel();
    if (!el) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.outline = '3px solid rgba(217, 87, 138, 0.6)';
      window.setTimeout(() => {
        el.style.outline = '';
      }, 1200);
      return;
    }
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
        el.focus({ preventScroll: true });
      };
      const onScrollEnd = () => run();
      const fallback = window.setTimeout(run, 600);
      window.addEventListener('scrollend', onScrollEnd, { once: true });
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('fontpalette:show-properties', handler);
    return () => window.removeEventListener('fontpalette:show-properties', handler);
  }, []);


  return (
    <div className={styles.app}>
      <div className={styles.bgDecor} aria-hidden="true">
        <span className={styles.blob1} />
        <span className={styles.blob2} />
        <span className={styles.blob3} />
      </div>
      <header className={styles.header}>
        <div className={styles.brand}>
          <CartoonA size={52} />
          <div>
            <h1 className={styles.title}>
              Font<span>Palette</span>
            </h1>
            <p className={styles.tagline}>{t('app.tagline')}</p>
            <p className={styles.versionInfo}>
              {t('app.versionInfo', { version: __APP_VERSION__, hash: __GIT_COMMIT__, time: updatedTime })}
            </p>
          </div>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.langControl} ref={langRef}>
            <button
              type="button"
              ref={langButtonRef}
              className={styles.langButton}
              aria-label={t('toolbar.language')}
              aria-haspopup="listbox"
              aria-controls="language-menu"
              aria-expanded={langOpen}
              onClick={() => {
                if (langOpen) setLangOpen(false);
                else openLangMenu();
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  if (!langOpen) openLangMenu();
                  else langOptionRefs.current[langActiveIndex]?.focus();
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  if (!langOpen) openLangMenu(langOptions.length - 1);
                }
              }}
            >
              <span className={styles.langIcon} aria-hidden="true">
                A
              </span>
              <span className={styles.langValue}>{currentLangLabel}</span>
              <span className={styles.langChevron} aria-hidden="true" />
            </button>
            {langOpen && (
              <ul
                id="language-menu"
                className={styles.langMenu}
                role="listbox"
                aria-label={t('toolbar.language')}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setLangActiveIndex((index) => {
                      const next = (index + 1) % langOptions.length;
                      langOptionRefs.current[next]?.focus();
                      return next;
                    });
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setLangActiveIndex((index) => {
                      const next = (index - 1 + langOptions.length) % langOptions.length;
                      langOptionRefs.current[next]?.focus();
                      return next;
                    });
                  } else if (event.key === 'Home') {
                    event.preventDefault();
                    setLangActiveIndex(0);
                    langOptionRefs.current[0]?.focus();
                  } else if (event.key === 'End') {
                    event.preventDefault();
                    const last = langOptions.length - 1;
                    setLangActiveIndex(last);
                    langOptionRefs.current[last]?.focus();
                  } else if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    const option = langOptions[langActiveIndex];
                    if (option) {
                      setLangPref(option.value);
                      setLangOpen(false);
                      langButtonRef.current?.focus();
                    }
                  } else if (event.key === 'Escape') {
                    event.preventDefault();
                    setLangOpen(false);
                    langButtonRef.current?.focus();
                  }
                }}
              >
                {langOptions.map((option, index) => (
                  <li key={option.value}>
                    <button
                      type="button"
                      ref={(node) => {
                        langOptionRefs.current[index] = node;
                      }}
                      role="option"
                      tabIndex={index === langActiveIndex ? 0 : -1}
                      aria-selected={option.value === langPref}
                      className={`${styles.langOption} ${option.value === langPref ? styles.langOptionActive : ''}`}
                      onClick={() => {
                        setLangPref(option.value);
                        setLangOpen(false);
                        langButtonRef.current?.focus();
                      }}
                      onFocus={() => setLangActiveIndex(index)}
                    >
                      {option.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <InstallPrompt />
          <span className={styles.badge}>{t('app.badge')}</span>
          <a
            className={styles.repoLink}
            href="https://github.com/axetroy/FontPalette"
            target="_blank"
            rel="noreferrer"
            aria-label={t('app.githubAria')}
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
          <div className={styles.sourceTabs} role="tablist" aria-label={t('app.sourceTabs')} onKeyDown={handleSourceTabKeyDown}>
            <button
              type="button"
              role="tab"
              aria-controls="source-panel"
              aria-selected={sourceTab === 'upload'}
              className={`${styles.sourceTab} ${sourceTab === 'upload' ? styles.sourceTabActive : ''}`}
              onClick={() => setSourceTab('upload')}
            >
              {t('app.upload')}
            </button>
            <button
              type="button"
              role="tab"
              aria-controls="source-panel"
              aria-selected={sourceTab === 'builtin'}
              className={`${styles.sourceTab} ${sourceTab === 'builtin' ? styles.sourceTabActive : ''}`}
              onClick={() => setSourceTab('builtin')}
            >
              {t('app.builtin')}
            </button>
            <button
              type="button"
              role="tab"
              aria-controls="source-panel"
              aria-selected={sourceTab === 'system'}
              className={`${styles.sourceTab} ${sourceTab === 'system' ? styles.sourceTabActive : ''}`}
              onClick={() => setSourceTab('system')}
            >
              {t('app.system')}
            </button>
            <button
              type="button"
              role="tab"
              aria-controls="source-panel"
              aria-selected={sourceTab === 'online'}
              className={`${styles.sourceTab} ${sourceTab === 'online' ? styles.sourceTabActive : ''}`}
              onClick={() => setSourceTab('online')}
            >
              {t('app.online')}
            </button>
          </div>
          <div id="source-panel" role="tabpanel" className={styles.sourcePanel}>
            <Suspense fallback={<div style={{ padding: 8, color: '#8a6a6a' }}>…</div>}>
              {sourceTab === 'upload' && <UploadZone />}
              {sourceTab === 'builtin' && <BuiltinFonts />}
              {sourceTab === 'system' && <SystemFonts />}
              {sourceTab === 'online' && <OnlineFonts />}
            </Suspense>
          </div>
          {hasFonts && (
            <section className={styles.fontList} aria-label={t('app.fontList')}>
              <h2 className={styles.fontListTitle}>
                {t('app.addedFonts')}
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
              <Suspense fallback={<div style={{ padding: 8, color: '#8a6a6a' }}>…</div>}>
                <PreviewCanvas />
              </Suspense>
              {selectedFont && (
                <div
                  id="property-panel"
                  className={styles.propertyPanelWrap}
                  tabIndex={-1}
                >
                  <Suspense fallback={<div style={{ padding: 8, color: '#8a6a6a' }}>…</div>}>
                    <PropertyPanel font={selectedFont} />
                  </Suspense>
                </div>
              )}
            </>
          ) : (
            <EmptyState />
          )}
        </section>
      </main>

      <Toast />
      <PwaUpdater />
    </div>
  );
}
