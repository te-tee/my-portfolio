'use client';

import { useLang } from '@/lib/i18n';
import { CutLink } from '@/components/system/Curtain';

export default function NotFound() {
  const { t } = useLang();
  return (
    <section className="mx-auto flex min-h-[100svh] max-w-[1600px] flex-col justify-center px-[5vw]">
      <p className="slate text-faint">
        <span className="text-accent">404</span> · {t('Page not found', 'Seite nicht gefunden')}
      </p>
      <h1 className="display mt-6 max-w-[12ch] text-[clamp(3.2rem,10vw,10rem)]">{t('Nothing here.', 'Hier ist nichts.')}</h1>
      <p className="mt-8 max-w-[44ch] text-[1.15rem] text-muted">
        {t('This page doesn’t exist. The projects do.', 'Diese Seite gibt es nicht. Die Projekte schon.')}
      </p>
      <CutLink href="/" className="btn slate mt-10 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-paper px-5 text-ink hover:bg-accent">
        ← {t('Back home', 'Zur Startseite')}
      </CutLink>
    </section>
  );
}
