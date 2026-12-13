'use client';

import { useState } from 'react';
import Icon from '@/components/Icon';
import { useLang } from '@/lib/i18n';

/**
 * Click-to-load YouTube: no YouTube request, cookie or script until the visitor presses play.
 * Uses youtube-nocookie once loaded.
 */
export default function YouTube({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  const { t } = useLang();
  return (
    <div className="relative aspect-video overflow-hidden rounded-[6px] border border-line-2 bg-ink-2">
      {on ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setOn(true)} className="group absolute inset-0 grid place-items-center" aria-label={`${t('Play video', 'Video abspielen')}: ${title}`}>
          <span className="absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_50%,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_70%)]" />
          <span className="relative flex flex-col items-center gap-4">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-paper text-ink transition-transform duration-300 group-hover:scale-110"><Icon name="play" size={26} className="translate-x-0.5" /></span>
            <span className="text-sm text-muted">{t('Demo video · loads from YouTube when you press play', 'Demo-Video · wird erst beim Abspielen von YouTube geladen')}</span>
          </span>
        </button>
      )}
    </div>
  );
}
