import type { FontMeta, WorkerLayout } from '../types/font';

interface ParseResultMessage {
  type: 'parse-result';
  id: string;
  ok: boolean;
  meta?: FontMeta;
  error?: string;
}

interface LayoutResultMessage {
  type: 'layout-result';
  requestId: number;
  ok: boolean;
  layout?: WorkerLayout;
  error?: string;
}

type WorkerResponse = ParseResultMessage | LayoutResultMessage;

interface PendingParse {
  resolve: (meta: FontMeta) => void;
  reject: (error: Error) => void;
}

interface PendingLayout {
  resolve: (layout: WorkerLayout) => void;
  reject: (error: Error) => void;
}

let worker: Worker | null = null;
let requestSeq = 0;
const pendingParses = new Map<string, PendingParse>();
const pendingLayouts = new Map<number, PendingLayout>();

function rejectAll(error: Error): void {
  pendingParses.forEach((pending) => pending.reject(error));
  pendingParses.clear();
  pendingLayouts.forEach((pending) => pending.reject(error));
  pendingLayouts.clear();
}

function getWorker(): Worker {
  if (worker) return worker;

  const instance = new Worker(new URL('../workers/fontParser.worker.ts', import.meta.url), { type: 'module' });

  instance.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const message = event.data;
    if (message.type === 'parse-result') {
      const pending = pendingParses.get(message.id);
      if (!pending) return;
      pendingParses.delete(message.id);
      if (message.ok && message.meta) pending.resolve(message.meta);
      else pending.reject(new Error(message.error || '字体解析失败'));
    } else if (message.type === 'layout-result') {
      const pending = pendingLayouts.get(message.requestId);
      if (!pending) return;
      pendingLayouts.delete(message.requestId);
      if (message.ok && message.layout) pending.resolve(message.layout);
      else pending.reject(new Error(message.error || '路径生成失败'));
    }
  };

  instance.onerror = (event: ErrorEvent) => {
    rejectAll(new Error(event.message || '字体解析线程出错'));
  };

  worker = instance;
  return instance;
}

/** 在 Web Worker 中解析字体并返回元信息（不阻塞主线程） */
export function parseFontInWorker(
  id: string,
  buffer: ArrayBuffer,
  options?: { timeoutMs?: number },
): Promise<FontMeta> {
  const timeoutMs = options?.timeoutMs ?? 30000;
  return new Promise((resolve, reject) => {
    pendingParses.set(id, { resolve, reject });
    const timer = window.setTimeout(() => {
      const pending = pendingParses.get(id);
      if (!pending) return;
      pendingParses.delete(id);
      try {
        getWorker().postMessage({ type: 'remove', id });
      } catch {
        // 忽略取消失败，避免影响主流程
      }
      reject(new Error('字体解析超时，请尝试较小的字体文件'));
    }, timeoutMs);

    const wrappedResolve = (meta: FontMeta) => {
      window.clearTimeout(timer);
      resolve(meta);
    };
    const wrappedReject = (error: Error) => {
      window.clearTimeout(timer);
      reject(error);
    };
    pendingParses.set(id, { resolve: wrappedResolve, reject: wrappedReject });

    try {
      // 不 transfer，保留主线程缓冲区用于 CSS Font Loading 对照
      getWorker().postMessage({ type: 'parse', id, buffer: buffer.slice(0) });
    } catch (err) {
      pendingParses.delete(id);
      window.clearTimeout(timer);
      reject(err instanceof Error ? err : new Error('字体解析线程不可用'));
    }
  });
}

/** 请求 Worker 按宽度折行并生成路径命令 */
export function requestFontLayout(
  id: string,
  text: string,
  fontSize: number,
  maxWidth: number,
): Promise<WorkerLayout> {
  return new Promise((resolve, reject) => {
    requestSeq += 1;
    const requestId = requestSeq;
    pendingLayouts.set(requestId, { resolve, reject });
    try {
      getWorker().postMessage({ type: 'layout', requestId, id, text, fontSize, maxWidth });
    } catch (err) {
      pendingLayouts.delete(requestId);
      reject(err instanceof Error ? err : new Error('字体解析线程不可用'));
    }
  });
}

export function removeWorkerFont(id: string): void {
  if (!worker) return;
  worker.postMessage({ type: 'remove', id });
}

export function clearWorkerFonts(): void {
  if (!worker) return;
  worker.postMessage({ type: 'clear' });
}
