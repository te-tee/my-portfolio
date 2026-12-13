'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { useUI } from './UIProvider';
import { cx } from '@/lib/utils';
import { Magnetic } from './ui';
import Icon from './Icon';
import { setLights, useLights } from '@/lib/lamp';
import NightClock from './world/NightClock';
import { useLang } from '@/lib/i18n';
import LangToggle from './LangToggle';
import { toggleMusic, useMusic } from '@/lib/sound';
import { Bars } from './SoundDock';
import { smoothScrollTo } from '@/lib/scroll';

const links = [
  { id: 'work', en: 'Work', de: 'Projekte' },
  { id: 'journey', en: 'Journey', de: 'Werdegang' },
  { id: 'toolbox', en: 'Skills', de: 'Skills' },
  { id: 'contact', en: 'Contact', de: 'Kontakt' },
];

export default function Nav() {
  const { openPalette, openRecruiter } = useUI();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const lights = useLights();
  const { t } = useLang();
  const music = useMusic();
  const pathname = usePathname();

  // On the home page the logo always scrolls to the top (a same-URL link would otherwise do nothing).
  const goTop = (e: React.MouseEvent) => {
    if (pathname !== '/') return;
    e.preventDefault();
    history.replaceState(null, '', window.location.pathname);
    smoothScrollTo(0);
  };
  const pill = hovered ?? active;

  // Mobile sheet: close on route change, Escape, or growing past the md breakpoint; lock page scroll while open.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenu(false);
  }
  useEffect(() => {
    if (!menu) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const close = () => setMenu(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    mq.addEventListener('change', close);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', close);
    };
  }, [menu]);

  useEffect(() => {
    // Active section = the last one whose top has passed 45% of the viewport; none while on the hero.
    // Computed from scroll position (not IntersectionObserver), so scrolling back up clears it.
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 40);
      const line = window.innerHeight * 0.45;
      let current: string | null = null;
      for (const l of links) {
        const el = document.getElementById(l.id);
        if (el && el.getBoundingClientRect().top <= line) current = l.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <nav
        aria-label={t('Main', 'Hauptnavigation')}
        className={cx(
          'mx-auto mt-3 flex max-w-[1400px] items-center justify-between gap-3 rounded-full px-3 py-2 transition-all duration-500 md:px-4',
          scrolled ? 'w-[calc(100%-1.5rem)] border border-line bg-ink/70 backdrop-blur-xl md:w-[calc(100%-3rem)]' : 'w-full border border-transparent',
        )}
      >
        <div className="flex items-center">
        <Link href="/" onClick={goTop} className="group flex items-center gap-2.5 pl-1" aria-label={t('Phyo Wai Lin, back to top', 'Phyo Wai Lin, zurück nach oben')}>
          <span aria-hidden className="css-lantern sway text-[13px] transition-transform duration-500 group-hover:scale-110" />
          <span className="hidden font-serif text-[19px] sm:inline">
            Phyo Wai <em className="text-accent">Lin</em>
          </span>
        </Link>
        <div className="ml-3 hidden lg:block">
          <NightClock />
        </div>
        {/* scroll progress as a falling loss curve (home page only: it follows the traveller) */}

        </div>

        {/* one pill: follows the hovered link, then glides back to the current section */}
        <ul className="hidden items-center gap-1 md:flex" onMouseLeave={() => setHovered(null)}>
          {links.map((l) => (
            <li key={l.id}>
              <Link
                href={`/#${l.id}`}
                onMouseEnter={() => setHovered(l.id)}
                onFocus={() => setHovered(l.id)}
                onBlur={() => setHovered(null)}
                className={cx('relative isolate block rounded-full px-3.5 py-1.5 text-sm transition-colors duration-300', pill === l.id || active === l.id ? 'text-paper' : 'text-muted')}
              >
                {pill === l.id && (
                  <motion.span
                    layoutId="nav-pill"
                    className={cx('absolute inset-0 -z-10 rounded-full', hovered && hovered !== active ? 'bg-paper/[0.09]' : 'bg-paper/[0.07]')}
                    transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.9 }}
                  />
                )}
                {active === l.id && <span aria-hidden className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />}
                {t(l.en, l.de)}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <LangToggle />
          <Magnetic>
          <button type="button" onClick={openRecruiter} aria-label={`30\u202fs · ${t('30-second version', '30-Sekunden-Version')}`} className="press group flex h-9 items-center gap-1.5 rounded-full border border-line-2 px-3 text-xs text-paper hover:border-accent/60 hover:bg-accent-soft md:h-[30px]">
            <Icon name="bolt" size={13} className="flicker text-accent" /> {'30\u202fs' /* narrow no-break space: same in EN and DE */}
          </button>
          </Magnetic>
          <Magnetic>
          <button type="button" onClick={openPalette} aria-label={t('Open command palette', 'Befehlspalette öffnen')} className="press group hidden items-center gap-1.5 rounded-full border border-line-2 px-3 py-1.5 text-xs text-muted hover:border-paper/40 hover:text-paper md:flex">
            <Icon name="command" size={13} className="spin-hover" />
            <span>K</span>
          </button>
          </Magnetic>
          <Magnetic>
          <button
            type="button"
            onClick={() => setLights(!lights)}
            aria-pressed={lights}
            aria-label={lights ? t('Lights off: hide the ink again', 'Licht aus: Tinte wieder verbergen') : t('Lights on: reveal all ink (sources and limits)', 'Licht an: alle Tinte zeigen (Quellen und Grenzen)')}
            title={t('Lights: reveal all ink', 'Licht: alle Tinte zeigen')}
            className={cx(
              'press group grid h-9 w-9 place-items-center overflow-hidden rounded-full border md:h-[30px] md:w-[30px]',
              lights ? 'border-accent/70 bg-accent-soft text-accent' : 'border-line-2 text-muted hover:border-accent/60 hover:text-accent',
            )}
          >
            <Icon name="sun" size={15} className={cx('transition-transform duration-700', lights ? 'rotate-90' : 'group-hover:rotate-45')} />
          </button>
          </Magnetic>
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-label={menu ? t('Close menu', 'Menü schließen') : t('Open menu', 'Menü öffnen')}
            aria-expanded={menu}
            aria-controls="mobile-menu"
            className="press grid h-9 w-9 place-items-center rounded-full border border-line-2 text-paper md:hidden"
          >
            {/* two lines that cross into an ✕ */}
            <span aria-hidden className="relative block h-3 w-4">
              <span className={cx('absolute left-0 h-[1.5px] w-4 rounded-full bg-current transition-all duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]', menu ? 'top-[5px] rotate-45' : 'top-[2px] rotate-0')} />
              <span className={cx('absolute left-0 h-[1.5px] w-4 rounded-full bg-current transition-all duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]', menu ? 'top-[5px] -rotate-45' : 'top-[8.5px] rotate-0')} />
            </span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menu && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-3 top-[68px] bottom-3 flex flex-col overflow-y-auto rounded-3xl border border-line bg-panel/95 p-5 shadow-2xl backdrop-blur-xl md:hidden"
          >
            <ul className="flex flex-col">
              {links.map((l, i) => (
                <motion.li key={l.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * i + 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                  <Link
                    href={`/#${l.id}`}
                    onClick={() => setMenu(false)}
                    className={cx('flex items-center justify-between border-b border-line py-4 font-display text-3xl', active === l.id ? 'text-accent' : 'text-paper')}
                  >
                    {t(l.en, l.de)}
                    <Icon name="arrowRight" size={20} className="text-faint" />
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className="mt-auto flex flex-col gap-2 pt-8">
              <button
                type="button"
                onClick={toggleMusic}
                aria-pressed={music}
                className={cx('flex h-12 items-center gap-2.5 rounded-full border px-5 text-sm', music ? 'border-accent/50 text-accent' : 'border-line-2 text-muted')}
              >
                {music ? <Bars /> : <span aria-hidden>♪</span>}
                {music ? t('Stop music', 'Musik stoppen') : t('Play soft piano (Satie)', 'Leise Klaviermusik (Satie)')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  openPalette();
                }}
                className="flex h-12 items-center gap-2.5 rounded-full border border-line-2 px-5 text-sm text-muted"
              >
                <Icon name="command" size={15} /> {t('Search projects & actions', 'Projekte & Aktionen suchen')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
