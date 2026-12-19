import { useEffect, useRef, useState, type RefObject } from 'react';
import { containsComplexScript } from '../data/presets';
import { getOverlapColors, pickTextColor, resolveBgColor } from '../engine/color';
import { drawFontPanel, drawOverlapPanel, type PreviewParams } from '../engine/renderer';
import { useFontStore } from '../store/useFontStore';
import type { LoadedFont } from '../types/font';
import styles from './PreviewCanvas.module.css';

function useContainerWidth(): [RefObject<HTMLDivElement>, number] {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const update = (): void => setWidth(element.clientWidth);
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [wrapRef, width];
}

function FontPanel({ font, params }: { font: LoadedFont; params: PreviewParams }) {
  const [wrapRef, width] = useContainerWidth();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    void drawFontPanel(canvas, font, params, width);
  }, [font, params.text, params.fontSize, params.bgColor, width]);

  const isComplex = containsComplexScript(params.text);

  return (
    <article className={styles.panel} aria-label={`${font.meta.fontFamily} 预览`}>
      <header className={styles.panelHead}>
        <span className={styles.fontName} title={font.meta.fontFamily}>
          {font.meta.fontFamily}
        </span>
        <span className={styles.subfamily}>{font.meta.subfamily}</span>
      </header>
      <div className={styles.canvasWrap} ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          data-preview-canvas
          data-preview-label={`${font.meta.fontFamily} · ${font.meta.subfamily}`}
          role="img"
          aria-label={`${font.meta.fontFamily} 渲染预览：${params.text.slice(0, 40)}`}
        />
      </div>
      {isComplex && font.cssFamily && (
        <div
          className={styles.fallback}
          style={{
            background: params.bgColor,
            color: pickTextColor(params.bgColor),
            fontSize: Math.min(params.fontSize, 44),
          }}
        >
          <span className={styles.fallbackLabel}>浏览器渲染对照（CSS Font Loading）</span>
          <span dir="auto" style={{ fontFamily: `"${font.cssFamily}"` }}>
            {params.text}
          </span>
        </div>
      )}
      {isComplex && <p className={styles.complexNote}>复杂文字预览仅供参考</p>}
    </article>
  );
}

function OverlapPanel({ fonts, params }: { fonts: LoadedFont[]; params: PreviewParams }) {
  const [wrapRef, width] = useContainerWidth();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    void drawOverlapPanel(canvas, fonts, params, width);
  }, [fonts, params.text, params.fontSize, params.bgColor, width]);

  const colors = getOverlapColors(params.bgColor);
  const isComplex = containsComplexScript(params.text);

  return (
    <article className={styles.panel} aria-label="重叠对比预览">
      <header className={styles.legend}>
        {fonts.map((font, index) => (
          <span className={styles.legendItem} key={font.id}>
            <span
              className={styles.swatch}
              style={{ background: colors[index % colors.length] }}
              aria-hidden="true"
            />
            {font.meta.fontFamily}
          </span>
        ))}
      </header>
      <div className={styles.canvasWrap} ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          data-preview-canvas
          data-preview-label={`重叠对比 · ${fonts.map((font) => font.meta.fontFamily).join(' / ')}`}
          role="img"
          aria-label={`重叠对比预览：${fonts.map((font) => font.meta.fontFamily).join('、')}`}
        />
      </div>
      {isComplex && (
        <p className={styles.overlapHint}>复杂文字预览仅供参考，阿拉伯文等复杂文字建议使用逐行模式对照。</p>
      )}
    </article>
  );
}

export function PreviewCanvas() {
  const fonts = useFontStore((state) => state.fonts);
  const layoutMode = useFontStore((state) => state.layoutMode);
  const previewText = useFontStore((state) => state.previewText);
  const fontSize = useFontStore((state) => state.fontSize);
  const bgMode = useFontStore((state) => state.bgMode);
  const customBgColor = useFontStore((state) => state.customBgColor);

  if (fonts.length === 0) return null;

  const params: PreviewParams = {
    text: previewText,
    fontSize,
    bgColor: resolveBgColor(bgMode, customBgColor),
  };

  if (layoutMode === 'overlap') {
    return <OverlapPanel fonts={fonts} params={params} />;
  }

  const containerClass = layoutMode === 'row' ? styles.rows : styles.grid;

  return (
    <section className={containerClass} data-count={Math.min(fonts.length, 4)} aria-label="字体渲染预览区">
      {fonts.map((font) => (
        <FontPanel key={font.id} font={font} params={params} />
      ))}
    </section>
  );
}
