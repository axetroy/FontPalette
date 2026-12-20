import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { en } from './locales/en';
import { zh } from './locales/zh';

export type UiLang = 'zh' | 'en';
export type UiLangPref = UiLang | 'system';
export type LocaleDict = typeof zh;

const STORAGE_KEY = 'fontpalette.uiLang';

function detectSystemLang(): UiLang {
  const nav = (typeof navigator !== 'undefined' ? navigator.language : '') || '';
  return nav.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

function resolvePref(pref: UiLangPref): UiLang {
  return pref === 'system' ? detectSystemLang() : pref;
}

function loadSavedPref(): UiLangPref {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'system' || v === 'zh' || v === 'en') return v;
  } catch {
    // ignore
  }
  return 'system';
}

const DICTS: Record<UiLang, LocaleDict> = { zh, en };

interface I18nCtx {
  lang: UiLang;
  langPref: UiLangPref;
  setLangPref: (l: UiLangPref) => void;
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
  const [langPref, setLangPrefState] = useState<UiLangPref>(() => loadSavedPref());
  const [lang, setLangState] = useState<UiLang>(() => resolvePref(loadSavedPref()));

  useEffect(() => {
    const next = resolvePref(langPref);
    setLangState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
    }
  }, [langPref]);

  useEffect(() => {
    if (langPref !== 'system') return;
    const handler = () => setLangState(detectSystemLang());
    window.addEventListener('languagechange', handler);
    return () => window.removeEventListener('languagechange', handler);
  }, [langPref]);

  const setLangPref = useCallback((l: UiLangPref) => {
    setLangPrefState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // ignore
    }
  }, []);

  const setLang = useCallback((l: UiLang) => {
    setLangPref(l);
  }, [setLangPref]);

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

  const value = useMemo(() => ({ lang, langPref, setLangPref, setLang, t }), [lang, langPref, setLangPref, setLang, t]);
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
  const pref: UiLangPref = loadSavedPref();
  const lang: UiLang = resolvePref(pref);
  const val = getByPath(DICTS[lang], key);
  const str = typeof val === 'string' ? val : (typeof getByPath(DICTS.zh, key) === 'string' ? (getByPath(DICTS.zh, key) as string) : key);
  return interpolate(str, params);
}
