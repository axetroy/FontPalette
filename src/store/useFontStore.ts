import { create } from 'zustand';
import { getBuiltinFont } from '../data/builtinFonts';
import { getPreset, LANGUAGE_PRESETS, MAX_FONTS, MAX_TEXT_LENGTH } from '../data/presets';
import { translate } from '../i18n';
import { parseFontInWorker, removeWorkerFont } from '../engine/fontWorkerClient';
import { invalidateFontCache } from '../engine/pathCache';
import { LARGE_FONT_SIZE, MAX_FILE_SIZE, PARSE_TIMEOUT_MS } from '../constants';
import type {
  BgMode,
  FontFormat,
  FontMeta,
  PresetKey,
  LayoutMode,
  LoadedFont,
  RecentFont,
  RenderMode,
  TextPresetKey,
  ToastItem,
} from '../types/font';

const RECENT_STORAGE_KEY = 'fontpalette.recent.v1';
const RECENT_LIMIT = 6;
const TOAST_DURATION = 4500;

function loadRecent(): RecentFont[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentFont =>
          !!item &&
          typeof item === 'object' &&
          typeof (item as RecentFont).fontFamily === 'string' &&
          typeof (item as RecentFont).fileName === 'string',
      )
      .slice(0, RECENT_LIMIT);
  } catch {
    return [];
  }
}

function saveRecent(list: RecentFont[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // 隐私模式或存储已满时忽略
  }
}

type DetectedFormat = FontFormat | 'unknown';

export async function detectFormat(file: File): Promise<DetectedFormat> {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.woff2')) return 'woff2';

  try {
    const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    if (head.length >= 4) {
      const tag = String.fromCharCode(head[0], head[1], head[2], head[3]);
      if (tag === 'wOF2') return 'woff2';
      if (tag === 'wOFF') return 'woff';
      if (tag === 'OTTO') return 'otf';
      if (
        tag === 'true' ||
        tag === 'ttcf' ||
        (head[0] === 0x00 && head[1] === 0x01 && head[2] === 0x00 && head[3] === 0x00)
      ) {
        return 'ttf';
      }
    }
  } catch {
    // 读取失败时回退到扩展名判断
  }

  if (lowerName.endsWith('.otf')) return 'otf';
  if (lowerName.endsWith('.woff')) return 'woff';
  if (lowerName.endsWith('.ttf')) return 'ttf';
  return 'unknown';
}

export function detectFontFormatFromUrl(url: string): FontFormat {
  const path = url.trim().split('?')[0].split('#')[0].toLowerCase();
  if (path.endsWith('.woff2')) return 'woff2';
  if (path.endsWith('.woff')) return 'woff';
  if (path.endsWith('.otf')) return 'otf';
  return 'ttf';
}

async function registerCssFont(id: string, buffer: ArrayBuffer, meta: FontMeta): Promise<string | null> {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) return null;
  try {
    const family = `FP_${id}`;
    const unitsPerEm = meta.unitsPerEm || 1000;
    const face = new FontFace(family, buffer.slice(0), {
      weight: meta.weight ? String(meta.weight) : 'normal',
      style: meta.style === 'Italic' ? 'italic' : 'normal',
      // 覆盖浏览器的字体度量，使 CSS 渲染的升部/降部与 Canvas 渲染完全一致，
      // 从而保持相同的行高分配和基线位置
      ascentOverride: `${(meta.ascender / unitsPerEm) * 100}%`,
      descentOverride: `${(Math.max(0, -meta.descender) / unitsPerEm) * 100}%`,
      lineGapOverride: '0%',
    });
    await face.load();
    document.fonts.add(face);
    return family;
  } catch {
    return null;
  }
}

function unregisterCssFont(family: string | null): void {
  if (!family || typeof document === 'undefined' || !document.fonts) return;
  const targets: FontFace[] = [];
  document.fonts.forEach((face) => {
    if (face.family.replace(/["']/g, '') === family) targets.push(face);
  });
  targets.forEach((face) => document.fonts.delete(face));
}

function extractFontBuffers(buffer: ArrayBuffer): ArrayBuffer[] {
  try {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer, 0, 4);
    const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (tag !== 'ttcf') return [buffer];
    const numFonts = view.getUint32(8);
    const offsets: number[] = [];
    for (let i = 0; i < numFonts; i++) {
      offsets.push(view.getUint32(12 + i * 4));
    }
    if (offsets.length === 0) return [buffer];
    return offsets.map((offset) => buffer.slice(offset));
  } catch {
    return [buffer];
  }
}

let toastSeq = 0;

function describeFontError(err: unknown): string {
  if (err instanceof TypeError) return '网络错误或跨域限制（CORS）';
  if (err instanceof Error) {
    if (/HTTP \d+/.test(err.message)) return err.message;
    if (/解析|parse|opentype/i.test(err.message)) return '字体文件可能已损坏或不受支持';
    return err.message;
  }
  return '未知错误';
}

export interface SystemFontEntry {
  id: string;
  family: string;
  fullName: string;
  style: string;
  weight: number;
  fontData: { blob: () => Promise<Blob> };
}

export interface FontState {
  fonts: LoadedFont[];
  selectedFontId: string | null;
  loadingCount: number;
  builtinLoadingIds: string[];
  onlineLoadingIds: string[];
  systemFonts: SystemFontEntry[];
  systemFontScanning: boolean;
  systemFontError: string | null;
  systemFontQuery: string;
  systemLoadingIds: string[];
  previewText: string;
  activePreset: TextPresetKey;
  fontSize: number;
  bgMode: BgMode;
  customBgColor: string;
  layoutMode: LayoutMode;
  renderMode: RenderMode;
  pageFontId: string | null;
  toasts: ToastItem[];
  recent: RecentFont[];

  addFiles: (files: File[]) => void;
  addBuiltinFont: (id: string) => Promise<void>;
  addOnlineFont: (id: string) => Promise<void>;
  addFontFromUrl: (url: string) => Promise<boolean>;
  scanSystemFonts: () => Promise<void>;
  setSystemFontQuery: (query: string) => void;
  addSystemFont: (entry: SystemFontEntry) => Promise<void>;
  addSystemFontByName: (name: string) => Promise<void>;
  removeFont: (id: string) => void;
  clearFonts: () => void;
  selectFont: (id: string) => void;
  setPreviewText: (text: string) => void;
      applyPreset: (key: PresetKey) => void;
  setFontSize: (size: number) => void;
  setBgMode: (mode: BgMode) => void;
  setCustomBgColor: (color: string) => void;
  setLayoutMode: (mode: LayoutMode) => void;
  setRenderMode: (mode: RenderMode) => void;
  setPageFont: (id: string | null) => void;
  removeRecent: (entry: RecentFont) => void;
  clearRecent: () => void;
  pushToast: (message: string, kind?: ToastItem['kind']) => void;
  dismissToast: (id: string) => void;
}

export const useFontStore = create<FontState>()((set, get) => {
  const recordRecent = (font: LoadedFont): void => {
    const entry: RecentFont = {
      fontFamily: font.meta.fontFamily,
      fileName: font.fileName,
      fileSize: font.fileSize,
      addedAt: font.addedAt,
    };
    const rest = get().recent.filter(
      (item) => !(item.fontFamily === entry.fontFamily && item.fileName === entry.fileName),
    );
    const recent = [entry, ...rest].slice(0, RECENT_LIMIT);
    set({ recent });
    saveRecent(recent);
  };

  const parseSingleFile = async (file: File): Promise<void> => {
    const detected = await detectFormat(file);

    if (get().fonts.length + get().loadingCount >= MAX_FONTS) {
      get().pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
      return;
    }

    set((state) => ({ loadingCount: state.loadingCount + 1 }));
    const id = `font_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      if (file.size >= LARGE_FONT_SIZE) {
        get().pushToast(translate('toast.largeFontParsing', { name: file.name }), 'info');
      }
      const buffer = await file.arrayBuffer();
      const meta = await parseFontInWorker(id, buffer, {
        timeoutMs: file.size >= LARGE_FONT_SIZE ? 60000 : PARSE_TIMEOUT_MS,
      });

      if (get().fonts.length >= MAX_FONTS) {
        removeWorkerFont(id);
        set((state) => ({ loadingCount: Math.max(0, state.loadingCount - 1) }));
        get().pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
        return;
      }

      const cssFamily = await registerCssFont(id, buffer, meta);
      const format: FontFormat = detected === 'unknown' ? 'ttf' : detected;
      const font: LoadedFont = {
        id,
        fileName: file.name,
        fileSize: file.size,
        format,
        meta,
        cssFamily,
        addedAt: Date.now(),
      };

      set((state) => ({
        fonts: [...state.fonts, font],
        selectedFontId: state.selectedFontId ?? id,
        loadingCount: Math.max(0, state.loadingCount - 1),
      }));
      recordRecent(font);
      get().pushToast(translate('toast.added', { name: meta.fontFamily }), 'success');
    } catch {
      removeWorkerFont(id);
      set((state) => ({ loadingCount: Math.max(0, state.loadingCount - 1) }));
      get().pushToast(translate('toast.parseError', { name: file.name }), 'error');
    }
  };

  return {
    fonts: [],
    selectedFontId: null,
    loadingCount: 0,
    builtinLoadingIds: [],
    onlineLoadingIds: [],
    systemFonts: [],
    systemFontScanning: false,
    systemFontError: null,
    systemFontQuery: '',
    systemLoadingIds: [],
    previewText: getPreset('en').text,
    activePreset: 'en',
    fontSize: 32,
    bgMode: 'light',
    customBgColor: '#ffe4ec',
    layoutMode: 'side',
    renderMode: 'canvas',
    pageFontId: null,
    toasts: [],
    recent: loadRecent(),

    addFiles: (files) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      // MAX_FILE_SIZE imported from constants
      const acceptedExt = ['.ttf', '.otf', '.woff', '.woff2'];
      const valid: File[] = [];
      for (const file of list) {
        const lower = file.name.toLowerCase();
        if (!acceptedExt.some((ext) => lower.endsWith(ext))) {
          get().pushToast(translate('toast.unsupportedFormat', { name: file.name }), 'error');
          continue;
        }
        if (file.size > MAX_FILE_SIZE) {
          get().pushToast(translate('toast.fileTooLarge', { name: file.name }), 'error');
          continue;
        }
        valid.push(file);
      }
      if (valid.length === 0) return;

      const { fonts, loadingCount, pushToast } = get();
      const remaining = MAX_FONTS - fonts.length - loadingCount;
      if (remaining <= 0) {
        pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
        return;
      }
      const accepted = valid.slice(0, remaining);
      if (valid.length > remaining) {
        pushToast(translate('toast.limitProcessing', { max: MAX_FONTS, n: remaining }), 'info');
      }
      accepted.forEach((file) => {
        void parseSingleFile(file);
      });
    },

    addBuiltinFont: async (id) => {
      const builtin = getBuiltinFont(id);
      if (!builtin) return;

      const state = get();
      if (
        state.fonts.some((font) => font.builtinId === id) ||
        state.builtinLoadingIds.includes(id)
      ) {
        return;
      }
      if (state.fonts.length + state.loadingCount + state.builtinLoadingIds.length >= MAX_FONTS) {
        state.pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
        return;
      }

      set((s) => ({ builtinLoadingIds: [...s.builtinLoadingIds, id] }));
      const fontId = `builtin_${id}`;

      try {
        const url = `${import.meta.env.BASE_URL}builtin-fonts/${builtin.fileName}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength >= LARGE_FONT_SIZE) {
          get().pushToast(translate('toast.largeFontParsing', { name: builtin.family }), 'info');
        }
        const meta = await parseFontInWorker(fontId, buffer, {
          timeoutMs: buffer.byteLength >= LARGE_FONT_SIZE ? 60000 : PARSE_TIMEOUT_MS,
        });

        if (get().fonts.length >= MAX_FONTS) {
          removeWorkerFont(fontId);
          get().pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
          return;
        }

        const cssFamily = await registerCssFont(fontId, buffer, meta);
        const font: LoadedFont = {
          id: fontId,
          fileName: builtin.fileName,
          fileSize: buffer.byteLength,
          format: builtin.format,
          meta,
          cssFamily,
          addedAt: Date.now(),
          builtinId: id,
        };

        set((s) => ({
          fonts: [...s.fonts, font],
          selectedFontId: s.selectedFontId ?? fontId,
        }));
        get().pushToast(translate('toast.builtinAdded', { name: meta.fontFamily }), 'success');
      } catch {
        removeWorkerFont(fontId);
        get().pushToast(translate('toast.builtinFail', { name: builtin.family }), 'error');
      } finally {
        set((s) => ({ builtinLoadingIds: s.builtinLoadingIds.filter((item) => item !== id) }));
      }
    },

    addOnlineFont: async (id) => {
      const { getOnlineFont } = await import('../data/onlineFonts');
      const online = getOnlineFont(id);
      if (!online) return;
      const state = get();
      if (state.fonts.some((font) => font.id === id)) return;
      if (state.fonts.length + state.loadingCount + state.onlineLoadingIds.length >= MAX_FONTS) {
        state.pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
        return;
      }
      set((s) => ({ onlineLoadingIds: [...s.onlineLoadingIds, id] }));
      const fontId = id;
      try {
        const response = await fetch(online.url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength >= LARGE_FONT_SIZE) {
          get().pushToast(translate('toast.largeFontParsing', { name: online.family }), 'info');
        }
        const meta = await parseFontInWorker(fontId, buffer, {
          timeoutMs: buffer.byteLength >= LARGE_FONT_SIZE ? 60000 : PARSE_TIMEOUT_MS,
        });
        if (get().fonts.length >= MAX_FONTS) {
          removeWorkerFont(fontId);
          get().pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
          return;
        }
        const cssFamily = await registerCssFont(fontId, buffer, meta);
        const font: LoadedFont = {
          id: fontId,
          fileName: online.url.split('/').pop() || online.family,
          fileSize: buffer.byteLength,
          format: online.format,
          meta,
          cssFamily,
          addedAt: Date.now(),
        };
        set((s) => ({
          fonts: [...s.fonts, font],
          selectedFontId: s.selectedFontId ?? fontId,
          onlineLoadingIds: s.onlineLoadingIds.filter((item) => item !== id),
        }));
        get().pushToast(translate('toast.onlineAdded', { name: meta.fontFamily }), 'success');
      } catch (err) {
        removeWorkerFont(fontId);
        const message = describeFontError(err);
        console.error('online font load failed', online.family, err);
        set((s) => ({ onlineLoadingIds: s.onlineLoadingIds.filter((item) => item !== id) }));
        get().pushToast(translate('toast.onlineFail', { name: online.family, message }), 'error');
      }
    },

    addFontFromUrl: async (url) => {
      const trimmed = url.trim();
      if (!trimmed) return false;
      let parsed: URL;
      try {
        parsed = new URL(trimmed);
      } catch {
        get().pushToast(translate('toast.invalidUrl'), 'error');
        return false;
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        get().pushToast(translate('toast.invalidUrl'), 'error');
        return false;
      }
      const state = get();
      if (state.fonts.length >= MAX_FONTS) {
        state.pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
        return false;
      }
      const id = `url_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      set((s) => ({ onlineLoadingIds: [...s.onlineLoadingIds, id] }));
      try {
        const response = await fetch(trimmed);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength >= LARGE_FONT_SIZE) {
          get().pushToast(translate('toast.largeFontParsing', { name: trimmed.split('/').pop() || 'font' }), 'info');
        }
        const meta = await parseFontInWorker(id, buffer, {
          timeoutMs: buffer.byteLength >= LARGE_FONT_SIZE ? 60000 : PARSE_TIMEOUT_MS,
        });
        if (get().fonts.length >= MAX_FONTS) {
          removeWorkerFont(id);
          get().pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
          return false;
        }
        const cssFamily = await registerCssFont(id, buffer, meta);
        const format = detectFontFormatFromUrl(trimmed);
        const font: LoadedFont = {
          id,
          fileName: (trimmed.split('?')[0].split('/').pop() || 'font'),
          fileSize: buffer.byteLength,
          format,
          meta,
          cssFamily,
          addedAt: Date.now(),
        };
        set((s) => ({
          fonts: [...s.fonts, font],
          selectedFontId: s.selectedFontId ?? id,
          onlineLoadingIds: s.onlineLoadingIds.filter((item) => item !== id),
        }));
        get().pushToast(translate('toast.urlAdded', { name: meta.fontFamily }), 'success');
        return true;
      } catch (err) {
        removeWorkerFont(id);
        console.error('font from url load failed', trimmed, err);
        set((s) => ({ onlineLoadingIds: s.onlineLoadingIds.filter((item) => item !== id) }));
        get().pushToast(translate('toast.urlFail', { message: describeFontError(err) }), 'error');
        return false;
      }
    },

    scanSystemFonts: async () => {
      if (typeof window === 'undefined' || typeof (window as unknown as { queryLocalFonts?: unknown }).queryLocalFonts !== 'function') {
        set({ systemFontError: '当前浏览器不支持系统字体扫描，请使用手动输入' });
        return;
      }
      set({ systemFontScanning: true, systemFontError: null });
      try {
        const fonts = await (window as unknown as { queryLocalFonts: () => Promise<Array<{ family: string; fullName: string; style: string; weight?: number; blob: () => Promise<Blob> }>> }).queryLocalFonts();
        const seen = new Set<string>();
        const entries: SystemFontEntry[] = [];
        fonts.forEach((font, index: number) => {
          const key = `${font.family}|${font.style}`;
          if (seen.has(key)) return;
          seen.add(key);
          entries.push({
            id: `system_${index}`,
            family: font.family,
            fullName: font.fullName || font.family,
            style: font.style || 'Regular',
            weight: typeof font.weight === 'number' ? font.weight : 400,
            fontData: font,
          });
        });
        entries.sort((a, b) => a.family.localeCompare(b.family));
        set({ systemFonts: entries, systemFontScanning: false });
      } catch {
        set({ systemFontScanning: false, systemFontError: '扫描失败或权限被拒绝' });
      }
    },

    setSystemFontQuery: (query) => set({ systemFontQuery: query }),

    addSystemFont: async (entry) => {
      const state = get();
      if (state.fonts.some((font) => font.id === entry.id)) return;
      if (state.fonts.length + state.loadingCount + state.systemLoadingIds.length >= MAX_FONTS) {
        state.pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
        return;
      }
      set((s) => ({ systemLoadingIds: [...s.systemLoadingIds, entry.id] }));
      try {
        const blob = await entry.fontData.blob();
        const rawBuffer = await blob.arrayBuffer();
        const candidates = extractFontBuffers(rawBuffer);
        const results: { buf: ArrayBuffer; meta: FontMeta }[] = [];
        for (let i = 0; i < candidates.length; i++) {
          const tempId = `${entry.id}_cand${i}`;
          try {
            const meta = await parseFontInWorker(tempId, candidates[i], {
              timeoutMs: candidates[i].byteLength >= LARGE_FONT_SIZE ? 60000 : PARSE_TIMEOUT_MS,
            });
            results.push({ buf: candidates[i], meta });
          } catch {
            removeWorkerFont(tempId);
          }
        }
        if (results.length === 0) throw new Error('字体解析失败');
        let best = results[0];
        for (const result of results) {
          if (entry.weight && result.meta.weight === entry.weight) {
            best = result;
            break;
          }
        }
        results.forEach((_, i) => removeWorkerFont(`${entry.id}_cand${i}`));
        const buffer = best.buf;
        const meta = await parseFontInWorker(entry.id, buffer, {
          timeoutMs: buffer.byteLength >= LARGE_FONT_SIZE ? 60000 : PARSE_TIMEOUT_MS,
        });
        if (get().fonts.length >= MAX_FONTS) {
          removeWorkerFont(entry.id);
          get().pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
          return;
        }
        const cssFamily = await registerCssFont(entry.id, buffer, meta);
        const font: LoadedFont = {
          id: entry.id,
          fileName: entry.family,
          fileSize: buffer.byteLength,
          format: 'ttf',
          meta,
          cssFamily,
          addedAt: Date.now(),
        };
        set((s) => ({
          fonts: [...s.fonts, font],
          selectedFontId: s.selectedFontId ?? entry.id,
          systemLoadingIds: s.systemLoadingIds.filter((item) => item !== entry.id),
        }));
        get().pushToast(translate('toast.systemAdded', { name: meta.fontFamily }), 'success');
      } catch (err) {
        removeWorkerFont(entry.id);
        const message = describeFontError(err);
        console.error('system font load failed', entry.family, err);
        // 解析失败时退化为 CSS-only 预览（使用字体 blob）
        try {
          const blob = await entry.fontData.blob();
          const url = URL.createObjectURL(blob);
          const family = `FP_${entry.id}`;
          const face = new FontFace(family, `url(${url})`, {
            weight: entry.weight ? String(entry.weight) : 'normal',
            style: /italic/i.test(entry.style) ? 'italic' : 'normal',
          });
          await face.load();
          document.fonts.add(face);
          const meta: FontMeta = {
            fontFamily: entry.family,
            subfamily: entry.style || 'Regular',
            style: /italic/i.test(entry.style) ? 'Italic' : 'Regular',
            weight: entry.weight || 400,
            version: '',
            fullName: entry.fullName || entry.family,
            numGlyphs: 0,
            unitsPerEm: 1000,
            ascender: 800,
            descender: -200,
            coverage: [],
            charRanges: [],
            italicAngle: null,
            xHeight: null,
            capHeight: null,
            underlinePosition: null,
            underlineThickness: null,
            strikethroughPosition: null,
            strikethroughThickness: null,
            typoAscender: null,
            typoDescender: null,
            typoLineGap: null,
            winAscent: null,
            winDescent: null,
            widthClass: null,
            vendorId: null,
            copyright: null,
            designer: null,
            manufacturer: null,
            license: null,
          };
          const font: LoadedFont = {
            id: entry.id,
            fileName: entry.family,
            fileSize: blob.size,
            format: 'ttf',
            meta,
            cssFamily: family,
            addedAt: Date.now(),
          };
          set((s) => ({
            fonts: [...s.fonts, font],
            selectedFontId: s.selectedFontId ?? entry.id,
            systemLoadingIds: s.systemLoadingIds.filter((item) => item !== entry.id),
          }));
          get().pushToast(
            `系统字体「${entry.family}」已按 CSS 预览添加（Canvas 解析失败：${message}）`,
            'info',
          );
          return;
        } catch {
          // ignore and fall through
        }
        set((s) => ({ systemLoadingIds: s.systemLoadingIds.filter((item) => item !== entry.id) }));
        get().pushToast(translate('toast.systemFail', { name: entry.family, message }), 'error');
      }
    },

    addSystemFontByName: async (name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const id = `cssfont_${trimmed.replace(/[^a-zA-Z0-9]/g, '_')}`;
      const state = get();
      if (state.fonts.some((font) => font.id === id)) {
        state.pushToast(translate('toast.alreadyAdded', { name: trimmed }), 'info');
        return;
      }
      if (state.fonts.length >= MAX_FONTS) {
        state.pushToast(translate('toast.maxFonts', { max: MAX_FONTS }), 'error');
        return;
      }
      const family = `FP_${id}`;
      try {
        const face = new FontFace(family, `local("${trimmed}")`);
        await face.load();
        document.fonts.add(face);
        const meta: FontMeta = {
          fontFamily: trimmed,
          subfamily: 'Regular',
          style: 'Regular',
          weight: 400,
          version: '',
          fullName: trimmed,
          numGlyphs: 0,
          unitsPerEm: 1000,
          ascender: 800,
          descender: -200,
          coverage: [],
          charRanges: [],
          italicAngle: null,
          xHeight: null,
          capHeight: null,
          underlinePosition: null,
          underlineThickness: null,
          strikethroughPosition: null,
          strikethroughThickness: null,
          typoAscender: null,
          typoDescender: null,
          typoLineGap: null,
          winAscent: null,
          winDescent: null,
          widthClass: null,
          vendorId: null,
          copyright: null,
          designer: null,
          manufacturer: null,
          license: null,
        };
        const font: LoadedFont = {
          id,
          fileName: trimmed,
          fileSize: 0,
          format: 'ttf',
          meta,
          cssFamily: family,
          addedAt: Date.now(),
        };
        set((s) => ({
          fonts: [...s.fonts, font],
          selectedFontId: s.selectedFontId ?? id,
        }));
        get().pushToast(translate('toast.addedByName', { name: trimmed }), 'success');
      } catch {
        get().pushToast(translate('toast.systemLoadFail', { name: trimmed }), 'error');
      }
    },

    removeFont: (id) => {
      const target = get().fonts.find((font) => font.id === id);
      removeWorkerFont(id);
      invalidateFontCache(id);
      unregisterCssFont(target?.cssFamily ?? null);
      set((state) => {
        const fonts = state.fonts.filter((font) => font.id !== id);
        const selectedFontId =
          state.selectedFontId === id ? (fonts[0]?.id ?? null) : state.selectedFontId;
        return { fonts, selectedFontId };
      });
      if (get().pageFontId === id) get().setPageFont(null);
    },

    clearFonts: () => {
      get().fonts.forEach((font) => {
        removeWorkerFont(font.id);
        invalidateFontCache(font.id);
        unregisterCssFont(font.cssFamily);
      });
      set({ fonts: [], selectedFontId: null, loadingCount: 0 });
      get().setPageFont(null);
    },

    selectFont: (id) => set({ selectedFontId: id }),

    setPreviewText: (text) =>
      set({ previewText: text.slice(0, MAX_TEXT_LENGTH), activePreset: 'custom' }),

    applyPreset: (key: PresetKey) => {
      const preset = LANGUAGE_PRESETS.find((item) => item.key === key);
      if (!preset) return;
      set({ previewText: preset.text.slice(0, MAX_TEXT_LENGTH), activePreset: key });
    },

    setFontSize: (size) => {
      const clamped = Math.min(120, Math.max(12, Math.round(size)));
      set({ fontSize: clamped });
    },

    setBgMode: (mode) => set({ bgMode: mode }),

    setCustomBgColor: (color) => set({ customBgColor: color, bgMode: 'custom' }),

    setLayoutMode: (mode) => set({ layoutMode: mode }),

    setRenderMode: (mode) => set({ renderMode: mode }),

    setPageFont: (id) => {
      const font = id ? get().fonts.find((item) => item.id === id) ?? null : null;
      if (typeof document !== 'undefined') {
        const root = document.documentElement;
        if (!font) {
          root.style.removeProperty('--font-display');
          root.style.removeProperty('--font-body');
        } else {
          const family = font.cssFamily ? `"${font.cssFamily}"` : `"${font.meta.fontFamily}"`;
          root.style.setProperty('--font-display', `${family}, sans-serif`);
          root.style.setProperty('--font-body', `${family}, sans-serif`);
        }
      }
      set({ pageFontId: font ? id : null });
    },

    removeRecent: (entry) => {
      const recent = get().recent.filter(
        (item) =>
          !(
            item.fontFamily === entry.fontFamily &&
            item.fileName === entry.fileName &&
            item.addedAt === entry.addedAt
          ),
      );
      set({ recent });
      saveRecent(recent);
    },

    clearRecent: () => {
      set({ recent: [] });
      saveRecent([]);
    },

    pushToast: (message, kind = 'info') => {
      toastSeq += 1;
      const id = `toast_${Date.now().toString(36)}_${toastSeq}`;
      set((state) => ({ toasts: [...state.toasts, { id, message, kind }].slice(-4) }));
      setTimeout(() => {
        get().dismissToast(id);
      }, TOAST_DURATION);
    },

    dismissToast: (id) =>
      set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
  };
});
