'use client';

import { useLang } from '@/lib/i18n';
import { CutLink } from '@/components/system/Curtain';

/** The footer of the pages behind the main one: the projects list and each project. */
export default function PageFooter() {
  const { t } = useLang();
  return (
    <footer className="slate mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 border-t border-line px-[5vw] py-8 text-faint">
      <span>© 2026 Phyo Wai Lin</span>
      <CutLink href="/#contact" className="hover:text-paper">
        {t('Get in touch', 'Kontakt aufnehmen')} →
      </CutLink>
    </footer>
  );
}
