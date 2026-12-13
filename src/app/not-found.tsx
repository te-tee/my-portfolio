'use client';

import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import Icon from '@/components/Icon';

export default function NotFound() {
  const { t } = useLang();
  return (
    <section className="mx-auto flex min-h-[80svh] max-w-[1200px] flex-col justify-center px-5 md:px-10">
      <div className="font-mono text-xs text-block">404 · {t('page not found', 'Seite nicht gefunden')}</div>
      <h1 className="mt-6 font-display text-[clamp(3rem,10vw,8rem)] leading-[0.9]">
        {t('Lost in ', 'Verloren im ')}
        <em className="text-accent">{t('the dark.', 'Dunkeln.')}</em>
      </h1>
      <p className="mt-6 max-w-md text-muted">{t(
          'Even with the lamp, there’s nothing here. Let’s go back to the lake.',
          'Selbst mit der Lampe ist hier nichts. Zurück zum See.',
        )}</p>
      <Link href="/" className="mt-10 inline-flex w-fit items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink">
        <Icon name="arrowLeft" size={15} /> {t('Back home', 'Zur Startseite')}
      </Link>
    </section>
  );
}
