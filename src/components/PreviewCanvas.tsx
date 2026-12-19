import { useEffect, useRef, useState, type CSSProperties, type RefCallback } from 'react';
import { containsComplexScript } from '../data/presets';
import { getOverlapColors, pickTextColor, resolveBgColor } from '../engine/color';
import { drawFontPanel, drawOverlapPanel, type PreviewParams } from '../engine/renderer';
import { getFontLineMetrics } from '../engine/textMetrics';
import { useFontStore } from '../store/useFontStore';
import type { LoadedFont, RenderMode } from '../types/font';
import styles from './PreviewCanvas.module.css';

function useContainerWidth(): [RefCallback<HTMLDivElement>, number] {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!node) return;
    const update = (): void => setWidth(node.clientWidth);
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, width];
}

function cssFontStyle(font: LoadedFont): CSSProperties {
  return {
    fontFamily: font.cssFamily ? `"${font.cssFamily}", sans-serif` : 'sans-serif',
    fontWeight: font.meta.weight ?? 400,
    fontStyle: font.meta.style === 'Italic' ? 'italic' : 'normal',
  };
}

function CssFontSurface({ font, params }: { font: LoadedFont; params: PreviewParams }) {
  const metrics = getFontLineMetrics(font.meta, params.fontSize);
  return (
    <div
      className={styles.cssSurface}
      data-css-surface
      style={{
        background: params.bgColor,
        color: pickTextColor(params.bgColor),
        fontSize: `${params.fontSize}px`,
      }}
    >
      <span
        className={styles.cssText}
        dir="auto"
        style={{ ...cssFontStyle(font), lineHeight: `${metrics.lineHeight}px` }}
      >
        {params.text}
      </span>
    </div>
  );
}

interface PanelProps {
  font: LoadedFont;
  params: PreviewParams;
  renderMode: RenderMode;
}

function FontPanel({ font, params, renderMode }: PanelProps) {
  const [wrapRef, width] = useContainerWidth();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (renderMode !== 'canvas') return;
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    void drawFontPanel(canvas, font, params, width);
  }, [renderMode, font, params.text, params.fontSize, params.bgColor, width]);

  const isComplex = containsComplexScript(params.text);
  const showFallback = renderMode === 'canvas' && isComplex && font.cssFamily;

  return (
    <article className={styles.panel} aria-label={`${font.meta.fontFamily} 预览`}>
      <header className={styles.panelHead}>
        <span className={styles.fontName} title={font.meta.fontFamily}>
          {font.meta.fontFamily}
        </span>
        <span className={styles.subfamily}>{font.meta.subfamily}</span>
      </header>

      {renderMode === 'css' ? (
        <CssFontSurface font={font} params={params} />
      ) : (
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
      )}

      {renderMode === 'css' && !font.cssFamily && (
        <p className={styles.complexNote}>该字体无法被浏览器加载，CSS 渲染使用系统回退字体。</p>
      )}

      {showFallback && (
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
      {renderMode === 'canvas' && isComplex && (
        <p className={styles.complexNote}>复杂文字预览仅供参考</p>
      )}
    </article>
  );
}

interface OverlapProps {
  fonts: LoadedFont[];
  params: PreviewParams;
  renderMode: RenderMode;
}

function OverlapPanel({ fonts, params, renderMode }: OverlapProps) {
  const [wrapRef, width] = useContainerWidth();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (renderMode !== 'canvas') return;
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    void drawOverlapPanel(canvas, fonts, params, width);
  }, [renderMode, fonts, params.text, params.fontSize, params.bgColor, width]);

  const colors = getOverlapColors(params.bgColor);
  const isComplex = containsComplexScript(params.text);
  const metricsList = fonts.map((font) => getFontLineMetrics(font.meta, params.fontSize));
  const maxLineHeight = Math.max(
    ...metricsList.map((metrics) => metrics.lineHeight),
    params.fontSize * 1.1,
  );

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

      {renderMode === 'css' ? (
        <div
          className={styles.overlapCss}
          data-css-surface
          style={{ background: params.bgColor }}
        >
          {fonts.map((font, index) => {
            const metrics = metricsList[index];
            const offset = (maxLineHeight - metrics.lineHeight) / 2;
            return (
              <span
                key={font.id}
                className={styles.overlapCssLayer}
                dir="auto"
                style={{
                  color: colors[index % colors.length],
                  fontSize: `${params.fontSize}px`,
                  ...cssFontStyle(font),
                  lineHeight: `${metrics.lineHeight}px`,
                  paddingTop: `${offset}px`,
                }}
              >
                {params.text}
              </span>
            );
          })}
        </div>
      ) : (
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
      )}

      {renderMode === 'canvas' && isComplex && (
        <p className={styles.overlapHint}>复杂文字预览仅供参考，阿拉伯文等复杂文字建议切换到 CSS 渲染查看。</p>
      )}
    </article>
  );
}

export function PreviewCanvas() {
  const fonts = useFontStore((state) => state.fonts);
  const layoutMode = useFontStore((state) => state.layoutMode);
  const renderMode = useFontStore((state) => state.renderMode);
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
    return <OverlapPanel fonts={fonts} params={params} renderMode={renderMode} />;
  }

  const containerClass = layoutMode === 'row' ? styles.rows : styles.grid;

  return (
    <section className={containerClass} data-count={Math.min(fonts.length, 4)} aria-label="字体渲染预览区">
      {fonts.map((font) => (
        <FontPanel key={font.id} font={font} params={params} renderMode={renderMode} />
      ))}
    </section>
  );
}
