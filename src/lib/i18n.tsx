import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { CONTENT, type Content, type Lang } from './content';

interface LangContextValue {
  lang: Lang;
  isRTL: boolean;
  /** +1 in LTR, -1 in RTL — multiply horizontal motion offsets by this. */
  dirSign: 1 | -1;
  t: Content;
  setLang: (lang: Lang) => void;
  /** True for the brief fade while the document direction flips. */
  switching: boolean;
}

const LangContext = createContext<LangContextValue | null>(null);
const STORAGE_KEY = 'pz-lang';
const SWAP_MS = 220;

function readStoredLang(): Lang {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'ar') return stored;
  } catch {
    /* storage unavailable — fall back to English */
  }
  return 'en';
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readStoredLang);
  const [switching, setSwitching] = useState(false);
  const reduce = useReducedMotion();
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const setLang = useCallback(
    (next: Lang) => {
      if (next === lang) return;
      if (reduce) {
        setLangState(next);
        return;
      }
      // Fade out, flip direction while invisible, fade back in.
      setSwitching(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setLangState(next);
        // setTimeout (not rAF) so a background tab never gets stuck faded out.
        timer.current = window.setTimeout(() => setSwitching(false), 30);
      }, SWAP_MS);
    },
    [lang, reduce],
  );

  const value = useMemo<LangContextValue>(
    () => ({
      lang,
      isRTL: lang === 'ar',
      dirSign: lang === 'ar' ? -1 : 1,
      t: CONTENT[lang],
      setLang,
      switching,
    }),
    [lang, setLang, switching],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside <LangProvider>');
  return ctx;
}
