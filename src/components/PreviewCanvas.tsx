import { useEffect, useRef, useState, type CSSProperties, type RefCallback } from 'react';
import { getOverlapColors, pickTextColor, resolveBgColor } from '../engine/color';
import { drawFontPanel, drawOverlapPanel, type PreviewParams } from '../engine/renderer';
import {
  layoutOverlap,
  layoutText,
  singlePanelHeight,
  type TextLayout,
} from '../engine/textLayout';
import { PADDING_X } from '../engine/textMetrics';
import { missingGlyphs } from '../data/coverage';
import { useFontStore } from '../store/useFontStore';
import { useI18n } from '../i18n';
import type { LoadedFont, RenderMode } from '../types/font';
import styles from './PreviewCanvas.module.css';

type DrawTask = { run: () => void; cancelled: boolean };
const drawQueue: DrawTask[] = [];
let drawingScheduled = false;

function scheduleDraw(run: () => void): () => void {
  const task: DrawTask = { run, cancelled: false };
  drawQueue.push(task);
  if (!drawingScheduled) {
    drawingScheduled = true;
    const tick = () => {
      const next = drawQueue.shift();
      if (!next) {
        drawingScheduled = false;
        return;
      }
      if (!next.cancelled) next.run();
      if (drawQueue.length > 0) window.requestAnimationFrame(tick);
      else drawingScheduled = false;
    };
    window.requestAnimationFrame(tick);
  }
  return () => {
    task.cancelled = true;
  };
}

function useContainerWidth(): [RefCallback<HTMLDivElement>, number] {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!node) return;
    // 用小数宽度绘制，位图宽度与容器宽度对齐，避免 canvas 被缩放
    const update = (): void => setWidth(node.getBoundingClientRect().width || node.clientWidth);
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
  // 不加 sans-serif 回退：缺字时显示字体自身的缺字框，而不是系统字体
  return {
    fontFamily: font.cssFamily ? `"${font.cssFamily}"` : 'sans-serif',
    fontWeight: font.meta.weight ?? 400,
    fontStyle: font.meta.style === 'Italic' ? 'italic' : 'normal',
  };
}

/** 按共享排版结果逐行渲染，禁止浏览器再次自动折行 */
function CssLineBlocks({
  layout,
  missing,
}: {
  layout: TextLayout;
  missing?: Set<string>;
}) {
  const lineHeight = `${layout.metrics.lineHeight}px`;
  return (
    <>
      {layout.lines.map((line, index) => (
        <div
          key={index}
          className={styles.cssLine}
          style={{ height: lineHeight, lineHeight }}
        >
          {Array.from(line).map((ch, charIndex) =>
            missing?.has(ch) ? (
              <span
                key={charIndex}
                className={styles.missingGlyph}
                aria-hidden="true"
              />
            ) : (
              ch
            ),
          )}
        </div>
      ))}
    </>
  );
}

interface CssSurfaceProps {
  font: LoadedFont;
  params: PreviewParams;
  width: number;
  containerRef: RefCallback<HTMLDivElement>;
}

function CssFontSurface({ font, params, width, containerRef }: CssSurfaceProps) {
  const maxWidth = Math.max(width - PADDING_X * 2, 40);
  const layout = width > 0 ? layoutText(font, params.text, params.fontSize, maxWidth) : null;
  const height = layout ? singlePanelHeight(layout) : undefined;
  const missing = new Set(missingGlyphs(font.meta, params.text));

  return (
    <div
      ref={containerRef}
      className={styles.cssSurface}
      data-css-surface
      style={{
        background: params.bgColor,
        color: pickTextColor(params.bgColor),
        fontSize: `${params.fontSize}px`,
        height: height !== undefined ? `${height}px` : undefined,
      }}
    >
      {layout && (
        <div
          className={styles.cssText}
          dir={layout.isRtl ? 'rtl' : 'ltr'}
          style={cssFontStyle(font)}
        >
          <CssLineBlocks layout={layout} missing={missing} />
        </div>
      )}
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
  const { t } = useI18n();
  // 在绘制前就按共享排版确定画布高度，避免切换渲染方式时出现高度闪烁
  const maxWidth = Math.max(width - PADDING_X * 2, 40);
  const browserLayout =
    font.cssFamily && width > 0 ? layoutText(font, params.text, params.fontSize, maxWidth) : null;
  const canvasHeight = browserLayout ? singlePanelHeight(browserLayout) : undefined;

  useEffect(() => {
    if (renderMode !== 'canvas') return;
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    return scheduleDraw(() => {
      void drawFontPanel(canvas, font, params, width);
    });
  }, [renderMode, font, params.text, params.fontSize, params.bgColor, width]);

  return (
    <article className={styles.panel} aria-label={`${font.meta.fontFamily} 预览`}>
      <header className={styles.panelHead}>
        <span className={styles.fontName} title={font.meta.fontFamily}>
          {font.meta.fontFamily}
        </span>
        <div className={styles.panelHeadActions}>
          <span className={styles.subfamily}>{font.meta.subfamily}</span>
          <button
            type="button"
            className={styles.propertyButton}
            onClick={() => {
              useFontStore.getState().selectFont(font.id);
              window.dispatchEvent(new CustomEvent('fontpalette:show-properties'));
            }}
            aria-label={t('preview.propertiesAria', { family: font.meta.fontFamily })}
          >
            {t('preview.properties')}
          </button>
        </div>
      </header>

      {renderMode === 'css' ? (
        <CssFontSurface font={font} params={params} width={width} containerRef={wrapRef} />
      ) : (
        <div className={styles.canvasWrap} ref={wrapRef}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            style={canvasHeight !== undefined ? { height: `${canvasHeight}px` } : undefined}
            data-preview-canvas
            data-preview-label={`${font.meta.fontFamily} · ${font.meta.subfamily}`}
            role="img"
            aria-label={`${font.meta.fontFamily} 渲染预览：${params.text.slice(0, 40)}`}
          />
        </div>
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
    return scheduleDraw(() => {
      void drawOverlapPanel(canvas, fonts, params, width);
    });
  }, [renderMode, fonts, params, params.text, params.fontSize, params.bgColor, width]);

  const colors = getOverlapColors(params.bgColor);
  const maxWidth = Math.max(width - PADDING_X * 2, 40);
  const overlapLayout =
    width > 0 ? layoutOverlap(fonts, params.text, params.fontSize, maxWidth) : null;
  const overlap = renderMode === 'css' ? overlapLayout : null;
  const canvasHeight = overlapLayout?.height;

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
          ref={wrapRef}
          className={styles.overlapCss}
          data-css-surface
          style={{
            background: params.bgColor,
            height: overlap ? `${overlap.height}px` : undefined,
          }}
        >
          {overlap &&
            fonts.map((font, index) => {
              const layout = overlap.layouts[index];
              return (
                <div
                  key={font.id}
                  className={styles.overlapCssLayer}
                  dir={layout.isRtl ? 'rtl' : 'ltr'}
                  style={{
                    color: colors[index % colors.length],
                    fontSize: `${params.fontSize}px`,
                    ...cssFontStyle(font),
                    paddingTop: `${overlap.offsets[index]}px`,
                  }}
                >
                  <CssLineBlocks layout={layout} missing={new Set(missingGlyphs(font.meta, params.text))} />
                </div>
              );
            })}
        </div>
      ) : (
        <div className={styles.canvasWrap} ref={wrapRef}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            style={canvasHeight !== undefined ? { height: `${canvasHeight}px` } : undefined}
            data-preview-canvas
            data-preview-label={`重叠对比 · ${fonts.map((font) => font.meta.fontFamily).join(' / ')}`}
            role="img"
            aria-label={`重叠对比预览：${fonts.map((font) => font.meta.fontFamily).join('、')}`}
          />
        </div>
      )}
    </article>
  );
}

export function PreviewCanvas() {
  const { t } = useI18n();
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
    <section className={containerClass} data-count={Math.min(fonts.length, 4)} aria-label={t('app.fontList')}>
      {fonts.map((font) => (
        <FontPanel key={font.id} font={font} params={params} renderMode={renderMode} />
      ))}
    </section>
  );
}
