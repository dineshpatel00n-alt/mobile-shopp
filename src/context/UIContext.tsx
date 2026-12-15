import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { makeT, type Lang, type TFunc } from '@/lib/i18n';
import {
  loadLang, saveLang, loadTheme, saveTheme, loadSound, saveSound, playMicroSound,
} from '@/lib/session';

interface UIContext {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: TFunc;
  dark: boolean;
  toggleDark: () => void;
  wiping: boolean;
  soundOn: boolean;
  toggleSound: () => void;
  clickSound: () => void;
}

const Ctx = createContext<UIContext | null>(null);

export function useUI(): UIContext {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUI outside provider');
  return v;
}

export function UIProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(loadLang());
  const [dark, setDark] = useState<boolean>(loadTheme());
  const [wiping, setWiping] = useState(false);
  const [soundOn, setSoundOn] = useState<boolean>(loadSound());
  const first = useRef(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const toggleDark = () => {
    setWiping(true);
    playMicroSound('toggle');
    setDark((d) => {
      saveTheme(!d);
      return !d;
    });
    window.setTimeout(() => setWiping(false), 750);
  };

  const setLang = (l: Lang) => {
    setLangState(l);
    saveLang(l);
  };

  const toggleSound = () => {
    setSoundOn((s) => {
      saveSound(!s);
      return !s;
    });
  };

  const clickSound = () => {
    if (first.current) {
      first.current = false;
      return;
    }
    playMicroSound('tap');
  };

  const value = useMemo<UIContext>(
    () => ({
      lang, setLang, t: makeT(lang), dark, toggleDark, wiping, soundOn, toggleSound, clickSound,
    }),
    [lang, dark, wiping, soundOn]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {wiping && <ThemeWipe />}
    </Ctx.Provider>
  );
}

function ThemeWipe() {
  return (
    <motion.div
      className="fixed inset-0 z-[999] pointer-events-none"
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.55, delay: 0.25 }}
    >
      <motion.div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 40%, var(--primary) 0%, var(--bg) 70%)',
        }}
        initial={{ clipPath: 'circle(0% at 50% 40%)', opacity: 0.9 }}
        animate={{ clipPath: 'circle(150% at 50% 40%)', opacity: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
    </motion.div>
  );
}
