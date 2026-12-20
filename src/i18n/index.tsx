import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { en } from './locales/en';
import { zh } from './locales/zh';

export type UiLang = 'zh' | 'en';
export type LocaleDict = typeof zh;

const STORAGE_KEY = 'fontpalette.uiLang';

function detectSystemLang(): UiLang {
  const nav = (typeof navigator !== 'undefined' ? navigator.language : '') || '';
  return nav.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

function loadSavedLang(): UiLang | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'zh' || v === 'en') return v;
  } catch {
    // ignore
  }
  return null;
}

const DICTS: Record<UiLang, LocaleDict> = { zh, en };

interface I18nCtx {
  lang: UiLang;
  setLang: (l: UiLang) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

function getByPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[part];
    return undefined;
  }, obj);
}

function interpolate(str: string, params?: Record<string, string | number>): string {
  if (!params) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLang>(() => loadSavedLang() ?? detectSystemLang());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    }
  }, [lang]);

  const setLang = useCallback((l: UiLang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const val = getByPath(DICTS[lang], key);
      if (typeof val !== 'string') {
        const fallback = getByPath(DICTS.zh, key);
        if (typeof fallback === 'string') return interpolate(fallback, params);
        return key;
      }
      return interpolate(val, params);
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18nCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

export function useT() {
  return useI18n().t;
}

export function translate(key: string, params?: Record<string, string | number>): string {
  const lang: UiLang = loadSavedLang() ?? detectSystemLang();
  const val = getByPath(DICTS[lang], key);
  const str = typeof val === 'string' ? val : (typeof getByPath(DICTS.zh, key) === 'string' ? (getByPath(DICTS.zh, key) as string) : key);
  return interpolate(str, params);
}
