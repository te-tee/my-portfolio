'use client';

/**
 * Header: the name, the current section with a reading-progress line, the section links, EN/DE and
 * one button for the extras (music, light/dark and, when it is linked, the 3D world). Mobile: a full-screen sheet with all of it. Links to another page go through the shutter cut (Curtain).
 */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { useUI } from '@/components/UIProvider';
import { useLang, type Lang } from '@/lib/i18n';
import { usePageProgress } from '@/lib/clock';
import { scrollToId, smoothScrollTo } from '@/lib/scroll';
import { cx } from '@/lib/utils';
import { toggleTheme, useTheme } from '@/lib/theme';
import { toggleMusic, useMusic } from '@/lib/sound';
import Icon from '@/components/Icon';
import { WORLD } from '@/lib/shutter';

const SCENES = [
  { id: 'work', en: 'Projects', de: 'Projekte' },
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
          <button type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)} className={cx('min-h-9 px-1 transition-colors hover:text-paper', lang === l && 'text-paper')}>
            {l.toUpperCase()}
            <span className="sr-only">{l === 'en' ? ' English' : ' Deutsch'}</span>
          </button>
        </span>
      ))}
    </div>
  );
}

/** What the music row shows: a muted speaker while off, four dancing bars while it plays. */
function MusicGlyph({ on }: { on: boolean }) {
  return on ? (
    <span aria-hidden className="eq flex h-3.5 items-end gap-[2.5px]">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="eq-bar w-[2.5px] rounded-full bg-current" style={{ animationDelay: `${i * -0.27}s` }} />
      ))}
    </span>
  ) : (
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <path d="m16 9.5 5 5m0-5-5 5" />
    </svg>
  );
}

/** A small door, for the 3D world. */
function DoorGlyph() {
  return (
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21" />
      <path d="M3.5 21h17" />
      <path d="M14.5 12.5v.01" />
    </svg>
  );
}

/**
 * The extras behind one button: music, light/dark and the 3D world (while WORLD.linked). `variant` 'panel' is the
 * desktop drop-down (rows), 'sheet' the mobile menu (tiles).
 */
function Extras({ variant, onDone }: { variant: 'panel' | 'sheet'; onDone: () => void }) {
  const { t } = useLang();
  const on = useMusic();
  const dark = useTheme() === 'dark';
  const row =
    variant === 'panel'
      ? 'group flex w-full items-center gap-3.5 rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-paper/[0.06] focus-visible:bg-paper/[0.06]'
      : 'flex min-h-[5.25rem] flex-col items-start justify-between gap-3 rounded-[12px] border border-line-2 p-3.5 text-left active:bg-paper/[0.06]';
  const dot = (lit = false) => cx('grid size-9 shrink-0 place-items-center rounded-full border transition-colors', lit ? 'border-accent text-accent' : 'border-line-2 text-paper');
  const label = variant === 'panel' ? 'block text-[0.95rem] leading-tight text-paper' : 'slate block text-paper';
  const sub = variant === 'panel' ? 'slate mt-0.5 block !text-[10.5px] text-faint' : 'sr-only';
  return (
    <div className={variant === 'panel' ? 'flex flex-col gap-0.5' : cx('grid gap-2', WORLD.linked ? 'grid-cols-3' : 'grid-cols-2')}>
      <button
        type="button"
        role={variant === 'panel' ? 'menuitemcheckbox' : undefined}
        aria-checked={variant === 'panel' ? on : undefined}
        aria-pressed={variant === 'panel' ? undefined : on}
        onClick={toggleMusic}
        className={row}
        title={t('Satie, Gymnopédie No. 1', 'Satie, Gymnopédie Nr. 1')}
      >
        <span className={dot(on)}>
          <MusicGlyph on={on} />
        </span>
        <span>
          <span className={label}>{on ? t('Music on', 'Musik an') : t('Music off', 'Musik aus')}</span>
          <span className={sub}>{t('Satie, Gymnopédie No. 1', 'Satie, Gymnopédie Nr. 1')}</span>
        </span>
      </button>
      <button
        type="button"
        role={variant === 'panel' ? 'menuitem' : undefined}
        onClick={(e) => {
          const r = (e.currentTarget.querySelector('[data-origin]') ?? e.currentTarget).getBoundingClientRect();
          toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }}
        className={row}
      >
        <span data-origin className={cx(dot(), 'relative')}>
          <span className={cx('col-start-1 row-start-1 transition-[opacity,transform] duration-500', dark ? 'rotate-0 opacity-100' : '-rotate-90 scale-50 opacity-0')}>
            <Icon name="sun" size={17} />
          </span>
          <span className={cx('col-start-1 row-start-1 transition-[opacity,transform] duration-500', dark ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 opacity-100')}>
            <Icon name="moon" size={16} />
          </span>
        </span>
        <span>
          <span className={label}>{dark ? t('Light mode', 'Heller Modus') : t('Dark mode', 'Dunkler Modus')}</span>
          <span className={sub}>{dark ? t('Warm paper', 'Warmes Papier') : t('Steel and amber', 'Stahl und Bernstein')}</span>
        </span>
      </button>
      {WORLD.linked && (
        <Link href="/world/" role={variant === 'panel' ? 'menuitem' : undefined} onClick={onDone} className={row}>
          <span className={dot()}>
            <DoorGlyph />
          </span>
          <span>
            <span className={label}>{t(WORLD.en, WORLD.de)}</span>
            <span className={sub}>{t(WORLD.subEn, WORLD.subDe)}</span>
          </span>
        </Link>
      )}
    </div>
  );
}

/** Desktop: one round button that opens the extras as a small drop-down. */
function ExtrasMenu() {
  const { t } = useLang();
  const on = useMusic();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      btn.current?.focus();
    };
    const onScroll = () => setOpen(false);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onScroll);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        ref={btn}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="extras-menu"
        aria-label={WORLD.linked ? t('More: music, light or dark, the 3D world', 'Mehr: Musik, hell oder dunkel, die 3D-Welt') : t('More: music, light or dark', 'Mehr: Musik, hell oder dunkel')}
        className={cx(
          'relative grid size-9 place-items-center rounded-full border transition-[border-color,color,transform] hover:scale-[1.06]',
          open ? 'border-paper text-paper' : 'border-line-2 text-paper hover:border-paper',
        )}
      >
        <span aria-hidden className="flex gap-[3px]">
          {[0, 1, 2].map((i) => (
            <span key={i} className={cx('size-[3.5px] rounded-full bg-current transition-transform duration-500', open && (i === 0 ? 'translate-x-[6.5px]' : i === 2 ? '-translate-x-[6.5px]' : ''))} />
          ))}
        </span>
        {/* the music keeps a small sign on the button while it plays */}
        {on && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-accent" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id="extras-menu"
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'top right' }}
            className="absolute top-[calc(100%+12px)] right-0 w-[17.5rem] rounded-[16px] border border-line-2 bg-ink-2 p-1.5 shadow-[0_18px_50px_-20px_rgb(0_0_0/0.5)]"
          >
            <Extras variant="panel" onDone={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Nav() {
  const { t } = useLang();
  const { openRecruiter } = useUI();
  const path = usePathname();
  const home = path === '/';
  const list = path.startsWith('/projects');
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
  // which section link is lit: the one on screen at home, Projects on the full list, none on a project's page
  const lit = home ? active : list ? 'work' : null;

  return (
    <>
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 bg-gradient-to-b from-ink via-ink/80 to-transparent" />
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <nav aria-label={t('Main', 'Hauptnavigation')} className="pointer-events-auto mx-auto grid max-w-[1600px] grid-cols-[1fr_auto] items-center gap-6 px-[5vw] py-5 md:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          onClick={(e) => {
            if (!home) return;
            e.preventDefault();
            history.replaceState(null, '', location.pathname);
            smoothScrollTo(0);
          }}
          className="display w-fit text-[15px] tracking-[-0.02em] text-paper uppercase"
          aria-label={t('Phyo Wai Lin, back to the start', 'Phyo Wai Lin, zurück zum Anfang')}
        >
          Phyo Wai Lin
        </Link>

        <p aria-hidden className="slate hidden items-center gap-3 text-paper/60 md:flex">
          <span className="w-28 truncate text-right text-paper">{home ? (scene ? t(scene.en, scene.de) : t('Intro', 'Intro')) : list ? t('All projects', 'Alle Projekte') : t('Project', 'Projekt')}</span>
          <span className="relative h-px w-24 bg-paper/20">
            <span className="absolute inset-y-0 left-0 bg-paper" style={{ width: `${Math.round(progress * 1000) / 10}%` }} />
          </span>
          <span className="w-9 text-paper tabular-nums">{String(Math.round(progress * 100)).padStart(2, '0')}%</span>
        </p>

        <div className="hidden items-center justify-end gap-7 md:flex">
          <ul className="flex items-center gap-5 leading-none">
            {SCENES.slice(0, 4).map((s) => (
              <li key={s.id}>
                <Link href={`/#${s.id}`} className={cx('slate block whitespace-nowrap transition-colors hover:text-paper', lit === s.id ? 'text-paper' : 'text-paper/55')}>
                  {t(s.en, s.de)}
                </Link>
              </li>
            ))}
          </ul>
          <LangSwitch />
          <ExtrasMenu />
        </div>

        <button
          type="button"
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          aria-controls="menu-sheet"
          className="slate -mr-3 flex min-h-11 items-center gap-2.5 justify-self-end px-3 text-paper md:hidden"
        >
          <span aria-hidden className="relative block h-2.5 w-4">
            <span className={cx('absolute inset-x-0 top-0 h-px bg-current transition-transform duration-300', menu && 'translate-y-[5px] rotate-45')} />
            <span className={cx('absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-300', menu && '-translate-y-[4px] -rotate-45')} />
          </span>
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
            transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
            className="fixed inset-0 z-[49] flex flex-col overflow-y-auto overscroll-contain bg-ink px-[5vw] pt-[max(5.5rem,calc(env(safe-area-inset-top)+4.5rem))] pb-[max(1.75rem,env(safe-area-inset-bottom))] md:hidden"
          >
            <ul className="mt-auto">
              {SCENES.map((s, i) => (
                <motion.li
                  key={s.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.18 + i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  className="border-t border-line"
                >
                  <Link
                    href={`/#${s.id}`}
                    onClick={(e) => {
                      setMenu(false);
                      if (!home) return;
                      // the page behind the sheet is ours: glide there while the sheet folds away
                      e.preventDefault();
                      e.stopPropagation();
                      window.__lenis?.start();
                      scrollToId(s.id);
                    }}
                    className={cx('flex items-baseline justify-between py-3', lit === s.id ? 'text-accent' : 'text-paper')}
                  >
                    <span className="display text-[min(11vw,3.4rem)] uppercase">{t(s.en, s.de)}</span>
                    <span className="slate text-faint">0{i + 1}</span>
                  </Link>
                </motion.li>
              ))}
            </ul>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.4 }} className="mt-6 border-t border-line pt-5">
              <Extras variant="sheet" onDone={() => setMenu(false)} />
              <div className="mt-5 flex items-center justify-between gap-4">
                <LangSwitch />
                <button
                  type="button"
                  onClick={() => {
                    setMenu(false);
                    openRecruiter();
                  }}
                  className="slate min-h-11 rounded-full border border-line-2 px-4 text-paper"
                >
                  {t('30-second overview', '30-Sekunden-Überblick')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
