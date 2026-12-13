'use client';

import { useEffect, useState } from 'react';
import { profile } from '@/content/site';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { Button, MaskText, Reveal, SwapIcon } from '@/components/ui';
import { useUI } from '@/components/UIProvider';

import Icon from '@/components/Icon';
import ModelCard from '@/components/ModelCard';
import ContourTrace from '@/components/descent/ContourTrace';
import Paint from '@/components/descent/Paint';
import WaterSurface from '@/components/descent/WaterSurface';

function LocalTime() {
  const [now, setNow] = useState<string | null>(null);
  const { lang } = useLang();
  useEffect(() => {
    const f = () =>
      setNow(new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: profile.timezone, timeZoneName: 'short' }).format(new Date()));
    f();
    const id = setInterval(f, 30_000);
    return () => clearInterval(id);
  }, [lang]);
  return <span className="tabular-nums">{now ?? '--:--'}</span>;
}

export default function Contact() {
  const { copyEmail } = useUI();
  const { profile: p } = useContent();
  const { t, lang } = useLang();
  return (
    <section id="contact" className="flip relative isolate mt-40 rounded-t-[2rem] md:mt-56 md:rounded-t-[3rem]">
      {/* still water under the closing panel: rain, the cursor and the landing traveller ripple it */}
      <WaterSurface className="pointer-events-none absolute inset-0 -z-10 h-full w-full rounded-t-[2rem] md:rounded-t-[3rem]" />
      <ContourTrace seed={23} at={0.97} className="top-6 -left-[8%] w-[680px] max-md:w-[440px]" />
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-16 px-5 pt-28 pb-20 md:px-10 md:pt-40 lg:grid-cols-[1fr_auto] lg:gap-20">
      <div>
      <MaskText
        key={lang}
        text={t('Let’s build something that proves itself.', 'Bauen wir etwas, das sich selbst beweist.')}
        accent={lang === 'de' ? [5, 6] : [4, 5]}
        className="max-w-[14ch] font-display text-[clamp(3rem,8.5vw,8.5rem)] leading-[0.9]"
      />

      <Reveal delay={0.1} className="mt-14 grid grid-cols-1 gap-10 border-t border-line pt-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <button
            type="button"
            onClick={copyEmail}
            className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-line-2 px-6 py-5 text-left transition-all hover:border-paper/40 hover:bg-paper/[0.03]"
          >
            <span>
              <span className="block font-mono text-[10px] tracking-[0.2em] text-faint uppercase">{t('Email · click to copy', 'E-Mail · zum Kopieren klicken')}</span>
              <span className="mt-1 block text-xl break-all md:text-3xl">{profile.email}</span>
            </span>
            <Icon name="copy" size={26} className="shrink-0 text-muted transition-all group-hover:-rotate-6 group-hover:text-accent" />
          </button>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button href={profile.linkedin}>
              LinkedIn <SwapIcon name="external" size={14} dir="ne" />
            </Button>
            <Button href={profile.github}>
              GitHub <SwapIcon name="external" size={14} dir="ne" />
            </Button>
            <Button href={profile.cv} variant="primary">
              {t('Download CV', 'Lebenslauf (EN)')} <SwapIcon name="external" size={14} dir="ne" />
            </Button>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-6 self-start font-mono text-xs">
          <div>
            <dt className="text-faint uppercase">{t('Based in', 'Standort')}</dt>
            <dd className="mt-1 text-sm"><Paint color="var(--paper)">{p.location}</Paint></dd>
          </div>
          <div>
            <dt className="text-faint uppercase">{t('Local time', 'Ortszeit')}</dt>
            <dd className="mt-1 text-sm text-paper">
              <LocalTime />
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-faint uppercase">{t('Looking for', 'Gesucht')}</dt>
            <dd className="mt-1 text-sm leading-relaxed"><Paint color="var(--paper)">{p.availability}</Paint></dd>
          </div>
        </dl>
      </Reveal>
      </div>
      {/* the model card hangs beside the copy on desktop, below it on phones */}
      <div className="lg:pt-6">
        <ModelCard />
      </div>
      </div>
    </section>
  );
}
