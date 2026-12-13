'use client';

import { useLang } from '@/lib/i18n';
import { CutLink } from '@/components/system/Curtain';

export default function NotFound() {
  const { t } = useLang();
  return (
    <section className="mx-auto flex min-h-[100svh] max-w-[1600px] flex-col justify-center px-[5vw]">
      <p className="slate text-faint">
        <span className="text-accent">404</span> · {t('Scene not found', 'Szene nicht gefunden')}
      </p>
      <h1 className="display mt-6 max-w-[12ch] text-[clamp(3.2rem,10vw,10rem)]">{t('This scene was cut.', 'Diese Szene wurde geschnitten.')}</h1>
      <p className="mt-8 max-w-[44ch] text-[1.15rem] text-muted">
        {t('It didn’t make the final edit. The rest of the season is still playing.', 'Sie hat es nicht in den Schnitt geschafft. Der Rest der Staffel läuft weiter.')}
      </p>
      <CutLink href="/" className="btn slate mt-10 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-paper px-5 text-ink hover:bg-accent">
        ← {t('Back to the title', 'Zurück zum Titel')}
      </CutLink>
    </section>
  );
}
