'use client';

/**
 * Header: the name, the current section with a reading-progress line, the section links, EN/DE and
 * the music and light/dark switches. Mobile: a full-screen sheet. Links to another page go through the shutter cut (Curtain).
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
import { toggleTheme, useTheme } from '@/lib/theme';
import { toggleMusic, useMusic } from '@/lib/sound';
import Icon from '@/components/Icon';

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
          <button type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)} className={cx('px-0.5 transition-colors hover:text-paper', lang === l && 'text-paper')}>
            {l.toUpperCase()}
            <span className="sr-only">{l === 'en' ? ' English' : ' Deutsch'}</span>
          </button>
        </span>
      ))}
    </div>
  );
}

/** Background piano on/off: a muted speaker while off, four dancing bars while it plays. Never autoplays. */
function MusicToggle() {
  const { t } = useLang();
  const on = useMusic();
  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-pressed={on}
      aria-label={on ? t('Pause music: Satie, Gymnopédie No. 1', 'Musik pausieren: Satie, Gymnopédie Nr. 1') : t('Play music: Satie, Gymnopédie No. 1', 'Musik abspielen: Satie, Gymnopédie Nr. 1')}
      title={on ? t('Pause music', 'Musik pausieren') : t('Play music', 'Musik abspielen')}
      className={cx('grid size-9 place-items-center rounded-full border transition-[border-color,color,transform] hover:scale-[1.06]', on ? 'border-accent text-accent' : 'border-line-2 text-paper hover:border-paper')}
    >
      {on ? (
        <span aria-hidden className="eq flex h-3.5 items-end gap-[2.5px]">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="eq-bar w-[2.5px] rounded-full bg-current" style={{ animationDelay: `${i * -0.27}s` }} />
          ))}
        </span>
      ) : (
        // off: a muted speaker, so it is obvious this is sound
        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
          <path d="m16 9.5 5 5m0-5-5 5" />
        </svg>
      )}
    </button>
  );
}

/** The 3D festivals and food world. Temporary home in the nav until it is reorganised. */
function FestivalsLink({ active }: { active: boolean }) {
  const { t } = useLang();
  return (
    <Link
      href="/festivals"
      aria-current={active ? 'page' : undefined}
      className={cx(
        'slate group flex items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-2.5 leading-none whitespace-nowrap transition-colors',
        active ? 'border-accent bg-accent text-on-accent' : 'border-line-2 text-paper hover:border-paper',
      )}
    >
      <span aria-hidden className={cx('size-1.5 rounded-full', active ? 'bg-on-accent' : 'bg-accent')} />
      {t('Festivals', 'Feste')}
    </Link>
  );
}

/** Sun on the dark theme (switch to light), moon on the light one; the new theme floods out from it. */
function ThemeToggle() {
  const { t } = useLang();
  const theme = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
      aria-label={dark ? t('Switch to light mode', 'Zum hellen Modus wechseln') : t('Switch to dark mode', 'Zum dunklen Modus wechseln')}
      className="group relative grid size-9 place-items-center rounded-full border border-line-2 text-paper transition-[border-color,transform] hover:scale-[1.06] hover:border-paper"
    >
      <span className={cx('col-start-1 row-start-1 transition-[opacity,transform] duration-500', dark ? 'rotate-0 opacity-100' : '-rotate-90 scale-50 opacity-0')}>
        <Icon name="sun" size={17} />
      </span>
      <span className={cx('col-start-1 row-start-1 transition-[opacity,transform] duration-500', dark ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 opacity-100')}>
        <Icon name="moon" size={16} />
      </span>
    </button>
  );
}

export default function Nav() {
  const { t } = useLang();
  const { openRecruiter } = useUI();
  const path = usePathname();
  const home = path === '/';
  const festivals = path.startsWith('/festivals');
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
          <span className="w-28 truncate text-right text-paper">{home ? (scene ? t(scene.en, scene.de) : t('Intro', 'Intro')) : festivals ? t('Festivals', 'Feste') : t('Project', 'Projekt')}</span>
          <span className={cx('relative h-px w-24 bg-paper/20', festivals && 'invisible')}>
            <span className="absolute inset-y-0 left-0 bg-paper" style={{ width: `${Math.round(progress * 1000) / 10}%` }} />
          </span>
          <span className={cx('w-9 text-paper tabular-nums', festivals && 'invisible')}>{String(Math.round(progress * 100)).padStart(2, '0')}%</span>
        </p>

        <div className="hidden items-center justify-end gap-7 md:flex">
          <ul className="flex items-center gap-5 leading-none">
            {SCENES.slice(0, 4).map((s) => (
              <li key={s.id}>
                <Link href={`/#${s.id}`} className={cx('slate block whitespace-nowrap transition-colors hover:text-paper', active === s.id ? 'text-paper' : 'text-paper/55')}>
                  {t(s.en, s.de)}
                </Link>
              </li>
            ))}
          </ul>
          <FestivalsLink active={festivals} />
          <LangSwitch />
          <div className="flex items-center gap-2.5">
            <MusicToggle />
            <ThemeToggle />
          </div>
        </div>

        <div className="flex items-center gap-4 justify-self-end md:hidden">
        <div className="flex items-center gap-2">
          <MusicToggle />
          <ThemeToggle />
        </div>
        <button
          type="button"
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          aria-controls="menu-sheet"
          className="slate text-paper"
        >
          {menu ? t('Close', 'Schließen') : t('Menu', 'Menü')}
        </button>
        </div>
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
            className="fixed inset-0 z-[49] flex flex-col justify-end bg-ink px-[5vw] pt-24 pb-10 md:hidden"
          >
            <Link href="/festivals" onClick={() => setMenu(false)} className="mb-6 flex items-center justify-between rounded-full border border-line-2 px-5 py-3">
              <span className="slate text-paper">{t('Festivals & Food', 'Feste & Essen')}</span>
              <span className="slate text-accent">3D →</span>
            </Link>
            <ul>
              {SCENES.filter((s) => s.id !== 'logline').map((s, i) => (
                <li key={s.id} className="border-t border-line">
                  <Link href={`/#${s.id}`} onClick={() => setMenu(false)} className="flex items-baseline justify-between py-4">
                    <span className="display text-[13vw] text-paper uppercase">{t(s.en, s.de)}</span>
                    <span className="slate text-faint">0{i + 1}</span>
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
                className="slate rounded-full border border-line-2 px-4 py-2 text-paper"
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
