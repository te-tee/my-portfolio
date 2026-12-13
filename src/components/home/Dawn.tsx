'use client';

/**
 * Dawn: the night ends where the page ends, at the real sunrise over Hildesheim.
 * Write a note on a lantern and let it go: it rises, and your mail app opens with the note
 * (nothing is sent anywhere by this site; there is no backend).
 */
import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useContent } from '@/content/useContent';
import { profile } from '@/content/site';
import { places } from '@/content/world';
import { useLang } from '@/lib/i18n';
import { sunrise, useZoneTime } from '@/lib/night';
import { useMounted, usePrefersReducedMotion } from '@/lib/hooks';
import { chime } from '@/lib/sound';
import { useUI } from '@/components/UIProvider';
import { Button, SwapIcon } from '@/components/ui';
import Icon from '@/components/Icon';

export default function Dawn() {
  const { t, lang } = useLang();
  const { profile: p } = useContent();
  const { copyEmail } = useUI();
  const time = useZoneTime(profile.timezone, lang);
  const mounted = useMounted();
  const reduced = usePrefersReducedMotion();
  const [note, setNote] = useState('');
  const [flying, setFlying] = useState<string | null>(null);
  const id = useId();
  const de = places[2];
  const rise = mounted ? sunrise(de.lat, de.lon) : null;
  const riseStr = rise?.toLocaleTimeString(lang === 'de' ? 'de-DE' : 'en-GB', { timeZone: profile.timezone, hour: '2-digit', minute: '2-digit' });

  const send = () => {
    const body = note.trim();
    const href = `mailto:${profile.email}?subject=${encodeURIComponent(t('A lantern from your portfolio', 'Eine Laterne von deinem Portfolio'))}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
    setFlying(body || t('Hello, Phyo', 'Hallo, Phyo'));
    chime();
    window.setTimeout(
      () => {
        window.location.href = href;
        setNote('');
      },
      reduced ? 0 : 1500,
    );
    window.setTimeout(() => setFlying(null), reduced ? 600 : 3200);
  };

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative scroll-mt-0">
      {/* first light: night becomes morning, the sun just under the horizon */}
      <div aria-hidden className="relative h-[80vh] overflow-hidden bg-[linear-gradient(180deg,transparent_0%,#151432_28%,#5b2f4d_55%,#d47a62_80%,#f6e7d6_100%)]">
        <div className="absolute bottom-0 left-1/2 aspect-square w-[min(80vw,820px)] translate-x-[-50%] translate-y-[62%] rounded-full bg-[radial-gradient(circle,#fff6e4_0%,#ffe2b0_18%,rgb(255_190_120/0.55)_34%,rgb(255_160_110/0.18)_52%,transparent_70%)]" />
        <p className="absolute inset-x-0 top-[38%] text-center font-mono text-[11px] tracking-[0.3em] text-[#f5d9c4]/70 uppercase">06:30 · {t('first light', 'erstes Licht')}</p>
      </div>

      <div className="dawn relative bg-[linear-gradient(180deg,#f6e7d6_0%,#f3dcc4_100%)] px-5 pt-10 pb-28 md:px-10 md:pb-36">
        <div className="mx-auto max-w-[1400px]">
          <p className="font-mono text-[11px] tracking-[0.22em] text-accent uppercase">{t('Dawn · contact', 'Morgengrauen · Kontakt')}</p>
          <h2 id="contact-title" className="mt-5 max-w-5xl font-serif text-[clamp(3rem,8vw,7.4rem)] leading-[0.92] tracking-[-0.025em] text-balance">
            {t('The night is over. ', 'Die Nacht ist vorbei. ')}
            <em className="text-accent">{t('Let’s talk.', 'Lass uns reden.')}</em>
          </h2>
          <p className="mt-6 font-mono text-[12px] text-muted" suppressHydrationWarning>
            {time ? `${t('It’s', 'Es ist')} ${time} ${t('in Hildesheim', 'in Hildesheim')}` : 'Hildesheim'}
            {riseStr ? ` · ${t('sunrise today at', 'Sonnenaufgang heute um')} ${riseStr}` : ''}
          </p>

          <div className="mt-16 grid gap-14 lg:grid-cols-12">
            {/* the lantern note */}
            <form
              className="relative lg:col-span-7"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <label htmlFor={id} className="font-serif text-2xl italic">
                {t('Write something on a lantern.', 'Schreib etwas auf eine Laterne.')}
              </label>
              <div className="relative mt-4">
                <textarea
                  id={id}
                  value={note}
                  maxLength={600}
                  onChange={(e) => setNote(e.target.value)}
                  rows={5}
                  placeholder={t('An internship, a thesis idea, a question about a project…', 'Ein Praktikum, eine Idee für eine Abschlussarbeit, eine Frage zu einem Projekt …')}
                  className="w-full resize-none rounded-3xl border border-line-2 bg-panel/70 px-6 py-5 text-lg leading-relaxed text-paper placeholder:text-faint focus:border-accent/60 focus:outline-none"
                />
                <AnimatePresence>
                  {flying && (
                    <motion.div
                      key={flying}
                      aria-hidden
                      initial={{ y: 0, opacity: 0, scale: 0.8 }}
                      animate={reduced ? { opacity: 1, scale: 1 } : { y: -520, opacity: [0, 1, 1, 0], scale: [0.8, 1, 0.9, 0.6], x: [0, 14, -10, 6] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 3, ease: [0.3, 0, 0.2, 1] }}
                      className="pointer-events-none absolute right-10 bottom-6 flex flex-col items-center"
                    >
                      <span className="css-lantern text-[42px]" />
                      <span className="mt-3 max-w-[14rem] truncate font-serif text-sm text-accent italic">{flying}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  className="btn group relative inline-flex items-center gap-3 rounded-full bg-paper px-6 py-3 text-sm font-medium text-ink hover:shadow-[0_14px_36px_-14px_rgb(180_67_15/0.8)]"
                >
                  <span className="css-lantern text-[10px]" aria-hidden />
                  {t('Release it', 'Loslassen')}
                  <SwapIcon name="arrowRight" />
                </button>
                <p className="max-w-sm text-[13px] leading-snug text-muted">
                  {t('It opens your mail app with the note, addressed to me. Nothing is sent by this site.', 'Öffnet dein Mailprogramm mit der Notiz, an mich adressiert. Diese Seite selbst sendet nichts.')}
                </p>
              </div>
            </form>

            {/* direct lines */}
            <div className="lg:col-span-4 lg:col-start-9">
              <p className="font-mono text-[10.5px] tracking-[0.2em] text-faint uppercase">{t('Or directly', 'Oder direkt')}</p>
              <button type="button" onClick={copyEmail} className="group mt-4 flex items-center gap-3 text-left font-serif text-[clamp(1.4rem,2.2vw,2rem)] break-all">
                <span className="link-u">{profile.email}</span>
                <Icon name="copy" size={18} className="shrink-0 text-faint transition-colors group-hover:text-accent" />
              </button>
              <ul className="mt-8 divide-y divide-line border-y border-line">
                {[
                  { label: 'LinkedIn', href: profile.linkedin },
                  { label: 'GitHub', href: profile.github },
                  { label: t('CV (PDF)', 'Lebenslauf (PDF)'), href: profile.cv, download: true },
                ].map((l) => (
                  <li key={l.label}>
                    <Button href={l.href} variant="quiet" className="!flex w-full justify-between !rounded-none !px-0 !py-4 !text-base">
                      {l.label} <SwapIcon name={l.download ? 'download' : 'external'} dir={l.download ? 'down' : 'ne'} />
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="mt-8 flex items-start gap-2.5 text-[15px] leading-snug">
                <span className="pulse-dot mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-proof text-proof" aria-hidden />
                {p.availability} · {p.location}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
