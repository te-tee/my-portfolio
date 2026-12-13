'use client';

/**
 * Contact. Availability and every way to reach me, under a slow flare, beside the contact card where
 * the robot ends its trip and becomes the photo. Then the footer.
 */
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { useUI } from '@/components/UIProvider';
import { smoothScrollTo } from '@/lib/scroll';
import { asset } from '@/lib/utils';
import { Heading } from './Reveal';
import ContactCard from './ContactCard';

export default function PostCredits() {
  const { t } = useLang();
  const { profile: p } = useContent();
  const { copyEmail, openRecruiter } = useUI();

  const links = [
    { label: 'LinkedIn', href: p.linkedin },
    { label: 'GitHub', href: p.github },
    { label: t('CV (PDF)', 'Lebenslauf (PDF)'), href: asset(p.cv) },
  ];

  return (
    <section id="contact" aria-labelledby="contact-h" className="relative overflow-hidden border-t border-line">
      {/* anamorphic flare */}
      <div aria-hidden className="flare pointer-events-none absolute inset-x-0 top-[54%] h-px" />

      <div className="relative mx-auto flex min-h-[100svh] max-w-[1600px] flex-col justify-between px-[5vw] pt-32 pb-10">
        <div className="grid items-start gap-12 md:grid-cols-[1fr_auto] md:gap-[5vw]">
          <div>
            <p className="slate flex items-center gap-3 text-faint">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-proof text-proof" aria-hidden />
              {t('Contact', 'Kontakt')}
            </p>
            <Heading id="contact-h" className="display mt-6 max-w-[12ch] text-[clamp(3rem,7.6vw,8.6rem)]" text={t('Let’s build what’s next.', 'Lass uns das Nächste bauen.')} />
            <p className="mt-8 max-w-[46ch] text-[clamp(1.05rem,1.4vw,1.3rem)] leading-snug text-paper/85">{p.availability}.</p>
          </div>
          {/* the robot's last stop */}
          <div className="md:w-[clamp(280px,26vw,380px)] md:pt-10">
            <ContactCard />
          </div>
        </div>

        <div className="mt-20">
          <a
            href={`mailto:${p.email}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              copyEmail();
            }}
            data-cursor="copy"
            className="group block w-fit"
          >
            <span className="slate text-faint">{t('Email · click to copy', 'E-Mail · Klick kopiert')}</span>
            <span className="display-md mt-3 block text-[clamp(1.5rem,4.4vw,4.6rem)] break-all text-paper transition-colors duration-500 group-hover:text-accent">
              {p.email}
            </span>
          </a>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            {links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="btn slate inline-flex h-11 items-center gap-2 rounded-full border border-line-2 px-5 text-paper hover:border-paper">
                {l.label} <span aria-hidden>↗</span>
              </a>
            ))}
            <button type="button" onClick={openRecruiter} className="btn slate inline-flex h-11 items-center rounded-full bg-paper px-5 text-ink hover:bg-accent">
              {t('30-second overview', '30-Sekunden-Überblick')}
            </button>
          </div>
        </div>

        <footer className="slate mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-faint">
          <span>© 2026 Phyo Wai Lin</span>
          <a href="https://github.com/te-tee/my-portfolio" target="_blank" rel="noreferrer" className="hover:text-paper">
            {t('Source on GitHub', 'Quellcode auf GitHub')} ↗
          </a>
          <button type="button" onClick={() => smoothScrollTo(0)} className="slate text-faint hover:text-paper">
            {t('Back to top', 'Nach oben')} ↑
          </button>
        </footer>
      </div>
    </section>
  );
}
