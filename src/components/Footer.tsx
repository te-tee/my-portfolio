'use client';

import { useLang } from '@/lib/i18n';

export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="flip border-t border-line">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-5 py-8 font-mono text-[11px] text-faint md:flex-row md:items-center md:justify-between md:px-10">
        <span>
          © {new Date().getFullYear()} Phyo Wai Lin · {t('Music', 'Musik')}: Satie, Gymnopédie {t('No.', 'Nr.')} 1, {t('played by', 'gespielt von')} Robin Alciatore (
          <a href="https://musopen.org" target="_blank" rel="noreferrer" className="link-u hover:text-paper">
            Musopen
          </a>
          , {t('public domain', 'gemeinfrei')})
        </span>
        <span>
          {t('Next.js · hand-written canvas demos · no trackers, no cookies', 'Next.js · handgeschriebene Canvas-Demos · keine Tracker, keine Cookies')} ·{' '}
          <a href="https://github.com/te-tee/my-portfolio" target="_blank" rel="noreferrer" className="link-u hover:text-paper">
            {t('source', 'Quellcode')}
          </a>
        </span>
      </div>
    </footer>
  );
}
