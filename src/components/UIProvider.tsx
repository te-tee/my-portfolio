'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import CommandPalette from './CommandPalette';
import RecruiterView from './RecruiterView';
import SoundDock from './SoundDock';
import { profile } from '@/content/site';
import Icon from './Icon';
import { useLang } from '@/lib/i18n';
import { installSmoothAnchors } from '@/lib/scroll';

type UI = {
  openPalette: () => void;
  openRecruiter: () => void;
  copyEmail: () => void;
  toast: (msg: string) => void;
};

const Ctx = createContext<UI | null>(null);
export const useUI = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUI outside UIProvider');
  return v;
};

export default function UIProvider({ children }: { children: React.ReactNode }) {
  const [palette, setPalette] = useState(false);
  const [recruiter, setRecruiter] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const { t } = useLang();

  const toast = useCallback((m: string) => {
    setMsg(m);
    window.setTimeout(() => setMsg((cur) => (cur === m ? null : cur)), 2200);
  }, []);

  const copyEmail = useCallback(() => {
    navigator.clipboard?.writeText(profile.email).then(
      () => toast(`${t('Copied', 'Kopiert:')} ${profile.email}`),
      () => (window.location.href = `mailto:${profile.email}`),
    );
  }, [toast, t]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setRecruiter(false);
        setPalette((p) => !p);
      }
      if (e.key === 'Escape') {
        setPalette(false);
        setRecruiter(false);
      }
    };
    window.addEventListener('keydown', onKey);
    const uninstallAnchors = installSmoothAnchors();
    // A note for the engineers who open devtools.
    console.log(
      '%cHi, fellow engineer.%c\nEvery number on this site links to its evidence. Source: https://github.com/te-tee/my-portfolio',
      'font: 600 14px ui-monospace; color: #7d8bff',
      'font: 12px ui-monospace; color: #9a978f',
    );
    return () => {
      window.removeEventListener('keydown', onKey);
      uninstallAnchors();
    };
  }, []);

  const value = useMemo<UI>(
    () => ({
      openPalette: () => setPalette(true),
      openRecruiter: () => {
        setPalette(false);
        setRecruiter(true);
      },
      copyEmail,
      toast,
    }),
    [copyEmail, toast],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <RecruiterView open={recruiter} onClose={() => setRecruiter(false)} />
      <SoundDock />
      <AnimatePresence>
        {msg && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-6 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full border border-proof/30 bg-panel px-4 py-2 font-mono text-xs text-proof shadow-2xl"
          >
            <Icon name="check" size={14} /> {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
