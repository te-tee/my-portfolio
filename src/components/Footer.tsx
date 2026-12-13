'use client';

import { useLang } from '@/lib/i18n';
import { profile } from '@/content/site';

/** Colophon, in the morning palette: the page ends in daylight. */
export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="dawn border-t border-line bg-[#f3dcc4]">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-12 text-[13px] text-muted md:grid-cols-3 md:px-10">
        <div>
          <p className="font-serif text-2xl text-paper">
            Phyo Wai <em className="text-accent">Lin</em> <span className="font-mm ml-1 text-base text-muted">{profile.nameNative}</span>
          </p>
          <p className="mt-2">© {new Date().getFullYear()} · {t('A field guide to invisible things', 'Ein Feldführer zu unsichtbaren Dingen')}</p>
        </div>
        <div className="font-mono text-[11px] leading-relaxed">
          <p className="tracking-[0.18em] text-faint uppercase">{t('Colophon', 'Kolophon')}</p>
          <p className="mt-2">
            {t('Set in Instrument Serif, Mona Sans and Geist Mono. The lake is hand-written WebGL; the globe is Natural Earth land as dots. The floating lanterns nod to Thadingyut, Myanmar’s festival of lights.', 'Gesetzt in Instrument Serif, Mona Sans und Geist Mono. Der See ist handgeschriebenes WebGL; der Globus ist Natural-Earth-Land als Punkte. Die schwimmenden Laternen sind eine Verbeugung vor Thadingyut, Myanmars Lichterfest.')}
          </p>
        </div>
        <div className="font-mono text-[11px] leading-relaxed">
          <p className="tracking-[0.18em] text-faint uppercase">{t('Also', 'Außerdem')}</p>
          <p className="mt-2">
            {t('Music', 'Musik')}: Satie, Gymnopédie {t('No.', 'Nr.')} 1, {t('played by', 'gespielt von')} Robin Alciatore (
            <a href="https://musopen.org" target="_blank" rel="noreferrer" className="link-u hover:text-paper">
              Musopen
            </a>
            , {t('public domain', 'gemeinfrei')}). {t('No trackers, no cookies.', 'Keine Tracker, keine Cookies.')}{' '}
            <a href="https://github.com/te-tee/my-portfolio" target="_blank" rel="noreferrer" className="link-u hover:text-paper">
              {t('Source', 'Quellcode')}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
