'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { motion, useScroll, useSpring } from 'motion/react';
import { useUI } from './UIProvider';
import { cx } from '@/lib/utils';
import { Magnetic } from './ui';
import Icon from './Icon';
import { toggleTheme, useTheme } from '@/lib/theme';

const links = [
  { id: 'work', label: 'Work' },
  { id: 'journey', label: 'Journey' },
  { id: 'toolbox', label: 'Toolbox' },
  { id: 'contact', label: 'Contact' },
];

export default function Nav() {
  const { openPalette, openRecruiter } = useUI();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40 });
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const theme = useTheme();
  const pathname = usePathname();

  // On the home page the logo always scrolls to the top (a same-URL link would otherwise do nothing).
  const goTop = (e: React.MouseEvent) => {
    if (pathname !== '/') return;
    e.preventDefault();
    history.replaceState(null, '', window.location.pathname);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };
  const pill = hovered ?? active;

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
      <motion.div style={{ scaleX: progress }} className="h-px origin-left bg-accent" />
      <nav
        aria-label="Main"
        className={cx(
          'mx-auto mt-3 flex max-w-[1400px] items-center justify-between gap-3 rounded-full px-3 py-2 transition-all duration-500 md:px-4',
          scrolled ? 'w-[calc(100%-1.5rem)] border border-line bg-ink/70 backdrop-blur-xl md:w-[calc(100%-3rem)]' : 'w-full border border-transparent',
        )}
      >
        <Link href="/" onClick={goTop} className="group flex items-center gap-2.5 pl-1" aria-label="Phyo Wai Lin, back to top">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-paper font-display text-[14px] text-ink transition-all duration-500 group-hover:-rotate-12 group-hover:bg-accent group-hover:text-on-accent">
            P
          </span>
          <span className="hidden text-sm font-medium sm:inline">Phyo Wai Lin</span>
        </Link>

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
                    transition={{ type: 'spring', stiffness: 500, damping: 38, mass: 0.8 }}
                  />
                )}
                {active === l.id && <span aria-hidden className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />}
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Magnetic>
          <button type="button" onClick={openRecruiter} className="group flex items-center gap-1.5 rounded-full border border-line-2 px-3 py-1.5 text-xs text-paper transition-colors hover:border-accent/60 hover:bg-accent-soft active:scale-95">
            <Icon name="bolt" size={13} className="text-accent transition-transform duration-300 group-hover:scale-125" /> 30s
          </button>
          </Magnetic>
          <Magnetic>
          <button type="button" onClick={openPalette} aria-label="Open command palette" className="flex items-center gap-1.5 rounded-full border border-line-2 px-3 py-1.5 text-xs text-muted transition-colors hover:border-paper/40 hover:text-paper active:scale-95">
            <Icon name="command" size={13} />
            <span className="hidden sm:inline">K</span>
          </button>
          </Magnetic>
          <Magnetic>
          <button
            type="button"
            onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="group grid h-[30px] w-[30px] place-items-center overflow-hidden rounded-full border border-line-2 text-muted transition-colors hover:border-accent/60 hover:text-accent active:scale-90"
          >
            <span className="relative block h-[15px] w-[15px]">
              <span className={cx('absolute inset-0 transition-all duration-500', theme === 'dark' ? 'translate-y-0 rotate-0 opacity-100' : '-translate-y-5 rotate-90 opacity-0')}>
                <Icon name="sun" size={15} />
              </span>
              <span className={cx('absolute inset-0 transition-all duration-500', theme === 'light' ? 'translate-y-0 rotate-0 opacity-100' : 'translate-y-5 -rotate-90 opacity-0')}>
                <Icon name="moon" size={15} />
              </span>
            </span>
          </button>
          </Magnetic>
        </div>
      </nav>
    </header>
  );
}
