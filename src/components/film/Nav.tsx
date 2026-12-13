'use client';

/**
 * Header: the name, the current section with a reading-progress line, the section links, EN/DE and
 * contact. Mobile: a full-screen sheet. Links to another page go through the shutter cut (Curtain).
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { useUI } from '@/components/UIProvider';
import { useLang, type Lang } from '@/lib/i18n';
import { usePageProgress } from '@/lib/clock';
import { smoothScrollTo } from '@/lib/scroll';
import { cx } from '@/lib/utils';

const SCENES = [
  { id: 'work', en: 'Projects', de: 'Projekte' },
  { id: 'recognition', en: 'Recognition', de: 'Anerkennung' },
  { id: 'journey', en: 'Journey', de: 'Werdegang' },
  { id: 'skills', en: 'Skills', de: 'Skills' },
  { id: 'contact', en: 'Contact', de: 'Kontakt' },
  { id: 'about', en: 'About', de: 'Über mich' },
];

function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language / Sprache" className="slate flex items-center gap-1 text-faint">
      {(['en', 'de'] as Lang[]).map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          {i > 0 && <span aria-hidden>/</span>}
          <button type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)} className={cx('px-0.5 transition-colors hover:text-paper', lang === l && 'text-paper')}>
            {l.toUpperCase()}
            <span className="sr-only">{l === 'en' ? ' English' : ' Deutsch'}</span>
          </button>
        </span>
      ))}
    </div>
  );
}

export default function Nav() {
  const { t } = useLang();
  const { openRecruiter } = useUI();
  const path = usePathname();
  const home = path === '/';
  const progress = usePageProgress();
  const [active, setActive] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setMenu(false);
  }

  useEffect(() => {
    if (!home) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.5;
      let cur: string | null = null;
      let best = -Infinity;
      for (const s of SCENES) {
        const el = document.getElementById(s.id);
        const top = el?.getBoundingClientRect().top ?? Infinity;
        if (top <= line && top > best) {
          best = top;
          cur = s.id;
        }
      }
      setActive(cur);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
    };
  }, [home]);

  useEffect(() => {
    if (!menu) return;
    window.__lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.__lenis?.start();
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const scene = SCENES.find((s) => s.id === active);

  return (
    <>
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 bg-gradient-to-b from-ink via-ink/80 to-transparent" />
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 mix-blend-difference">
      <nav aria-label={t('Main', 'Hauptnavigation')} className="pointer-events-auto mx-auto grid max-w-[1600px] grid-cols-[1fr_auto] items-center gap-6 px-[5vw] py-5 md:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          onClick={(e) => {
            if (!home) return;
            e.preventDefault();
            history.replaceState(null, '', location.pathname);
            smoothScrollTo(0);
          }}
          className="display w-fit text-[15px] tracking-[-0.02em] text-white uppercase"
          aria-label={t('Phyo Wai Lin, back to the start', 'Phyo Wai Lin, zurück zum Anfang')}
        >
          Phyo Wai Lin
        </Link>

        <p aria-hidden className="slate hidden items-center gap-3 text-white/60 md:flex">
          <span className="w-28 truncate text-right text-white">{home ? (scene ? t(scene.en, scene.de) : t('Intro', 'Intro')) : t('Project', 'Projekt')}</span>
          <span className="relative h-px w-24 bg-white/20">
            <span className="absolute inset-y-0 left-0 bg-white" style={{ width: `${Math.round(progress * 1000) / 10}%` }} />
          </span>
          <span className="w-9 text-white tabular-nums">{String(Math.round(progress * 100)).padStart(2, '0')}%</span>
        </p>

        <div className="hidden items-center justify-end gap-7 md:flex">
          <ul className="flex items-center gap-5 leading-none">
            {SCENES.slice(0, 4).map((s) => (
              <li key={s.id}>
                <Link href={`/#${s.id}`} className={cx('slate block whitespace-nowrap transition-colors hover:text-white', active === s.id ? 'text-white' : 'text-white/55')}>
                  {t(s.en, s.de)}
                </Link>
              </li>
            ))}
          </ul>
          <LangSwitch />
          <Link href="/#contact" className="slate whitespace-nowrap rounded-full bg-white px-3.5 py-2 leading-none text-black transition-transform hover:scale-[1.04]">
            {t('Contact', 'Kontakt')}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          aria-controls="menu-sheet"
          className="slate justify-self-end text-white md:hidden"
        >
          {menu ? t('Close', 'Schließen') : t('Menu', 'Menü')}
        </button>
      </nav>
    </header>

      <AnimatePresence>
        {menu && (
          <motion.div
            id="menu-sheet"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}
            className="fixed inset-0 z-[49] flex flex-col justify-end bg-[#06090b] px-[5vw] pt-24 pb-10 md:hidden"
          >
            <ul>
              {SCENES.filter((s) => s.id !== 'logline').map((s, i) => (
                <li key={s.id} className="border-t border-white/10">
                  <Link href={`/#${s.id}`} onClick={() => setMenu(false)} className="flex items-baseline justify-between py-4">
                    <span className="display text-[13vw] text-white uppercase">{t(s.en, s.de)}</span>
                    <span className="slate text-white/50">0{i + 1}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center justify-between">
              <LangSwitch />
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  openRecruiter();
                }}
                className="slate rounded-full border border-white/30 px-4 py-2 text-white"
              >
                {t('30-second overview', '30-Sekunden-Überblick')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
