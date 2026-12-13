'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import RecruiterView from './RecruiterView';
import { profile } from '@/content/site';
import { useLang } from '@/lib/i18n';
import { installSmoothAnchors } from '@/lib/scroll';

type UI = {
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
      if (e.key === 'Escape') setRecruiter(false);
    };
    window.addEventListener('keydown', onKey);
    const off = installSmoothAnchors();
    console.log('%cPhyo Wai Lin · a feature presentation%c\nEvery number on this site links to its evidence. Source: https://github.com/te-tee/my-portfolio', 'font: 700 13px ui-monospace; color: #ffad42', 'font: 12px ui-monospace; color: #86918f');
    return () => {
      window.removeEventListener('keydown', onKey);
      off();
    };
  }, []);

  useEffect(() => {
    // pause smooth scrolling while the overlay is open
    if (recruiter) window.__lenis?.stop();
    else window.__lenis?.start();
  }, [recruiter]);

  const value = useMemo<UI>(() => ({ openRecruiter: () => setRecruiter(true), copyEmail, toast }), [copyEmail, toast]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <RecruiterView open={recruiter} onClose={() => setRecruiter(false)} />
      <AnimatePresence>
        {msg && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="slate fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-paper px-4 py-2 text-ink"
          >
            {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
