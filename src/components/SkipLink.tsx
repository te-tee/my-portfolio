'use client';

import { useLang } from '@/lib/i18n';

export default function SkipLink() {
  const { t } = useLang();
  return (
    <a href="#main" className="sr-only z-[90] rounded-full bg-paper px-4 py-2 text-ink focus:not-sr-only focus:fixed focus:top-4 focus:left-4">
      {t('Skip to content', 'Zum Inhalt springen')}
    </a>
  );
}
