import * as opentype from 'opentype.js';
import type { PathCommand } from 'opentype.js';
import type { FontLayout, LayoutLine, WorkerLayout } from '../types/font';

export const PATH_CACHE_LIMIT = 50;

/** 基于 Map 插入顺序的 LRU 缓存 */
export class LRUCache<K, V> {
  private readonly map = new Map<K, V>();

  constructor(private readonly limit: number) {}

  get(key: K): V | undefined {
    const value = this.map.get(key);
    if (value === undefined) return undefined;
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  set(key: K, value: V): void {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    while (this.map.size > this.limit) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.map.delete(oldest);
    }
  }

  has(key: K): boolean {
    return this.map.has(key);
  }

  delete(key: K): boolean {
    return this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }

  keys(): K[] {
    return Array.from(this.map.keys());
  }

  get size(): number {
    return this.map.size;
  }
}

/** 缓存每个字体的排版路径（Path 对象），仅改绘制参数时无需重新生成路径 */
export const PATH_CACHE = new LRUCache<string, FontLayout>(PATH_CACHE_LIMIT);

export function layoutCacheKey(fontId: string, text: string, fontSize: number, maxWidth: number): string {
  return `${fontId}\u0001${fontSize}\u0001${Math.round(maxWidth)}\u0001${text}`;
}

export function invalidateFontCache(fontId: string): void {
  const prefix = `${fontId}\u0001`;
  for (const key of PATH_CACHE.keys()) {
    if (key.startsWith(prefix)) PATH_CACHE.delete(key);
  }
}

export function createPath(commands: PathCommand[]): opentype.Path {
  const path = new opentype.Path();
  path.commands = commands;
  return path;
}

export function inflateLayout(layout: WorkerLayout): FontLayout {
  const lines: LayoutLine[] = layout.lines.map((line) => ({
    path: createPath(line.commands),
    advanceWidth: line.advanceWidth,
  }));
  return {
    lines,
    ascent: layout.ascent,
    descent: layout.descent,
    lineHeight: layout.lineHeight,
  };
}
