'use client';

/**
 * Mini procurement assistant: multi-criteria bid scoring with justifications,
 * and a caseworker who must decide (and give a reason to override). Templated text
 * stands in for the Gemini-written justifications of the real prototype.
 */
import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import DemoFrame, { DemoButton } from './DemoFrame';
import { cx } from '@/lib/utils';
import Icon from '@/components/Icon';
import { useLang, type Lang } from '@/lib/i18n';

type Crit = 'price' | 'quality' | 'delivery' | 'green';
const CRITS: { key: Crit; label: Record<Lang, string>; better: 'low' | 'high'; fmt: (v: number, l: Lang) => string }[] = [
  { key: 'price', label: { en: 'Price', de: 'Preis' }, better: 'low', fmt: (v, l) => (l === 'de' ? `${v.toLocaleString('de')} €` : `€${v.toLocaleString('en')}`) },
  { key: 'quality', label: { en: 'Quality', de: 'Qualität' }, better: 'high', fmt: (v) => `${v}/10` },
  { key: 'delivery', label: { en: 'Delivery', de: 'Lieferzeit' }, better: 'low', fmt: (v, l) => `${v} ${l === 'de' ? 'Tage' : 'days'}` },
  { key: 'green', label: { en: 'Sustainability', de: 'Nachhaltigkeit' }, better: 'high', fmt: (v) => `${v}/10` },
];
const BIDS: { id: string; name: Record<Lang, string>; v: Record<Crit, number> }[] = [
  { id: 'A', name: { en: 'Supplier A · regional', de: 'Anbieter A · regional' }, v: { price: 48200, quality: 7, delivery: 21, green: 9 } },
  { id: 'B', name: { en: 'Supplier B · national', de: 'Anbieter B · bundesweit' }, v: { price: 41500, quality: 6, delivery: 14, green: 4 } },
  { id: 'C', name: { en: 'Supplier C · specialist', de: 'Anbieter C · spezialisiert' }, v: { price: 55900, quality: 9, delivery: 30, green: 7 } },
];

export default function ProcurementDemo() {
  const { t, lang } = useLang();
  const [w, setW] = useState<Record<Crit, number>>({ price: 40, quality: 30, delivery: 15, green: 15 });
  const [choice, setChoice] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [decided, setDecided] = useState<null | { pick: string; override: boolean; reason: string; at: string }>(null);

  const ranked = useMemo(() => {
    const total = Object.values(w).reduce((a, b) => a + b, 0) || 1;
    const norm = (c: (typeof CRITS)[number], v: number) => {
      const vals = BIDS.map((b) => b.v[c.key]);
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const s = hi === lo ? 1 : (v - lo) / (hi - lo);
      return c.better === 'low' ? 1 - s : s;
    };
    return BIDS.map((b) => {
      const parts = CRITS.map((c) => ({ c, s: norm(c, b.v[c.key]), wt: w[c.key] / total }));
      const score = parts.reduce((a, p) => a + p.s * p.wt, 0);
      const pros = [...parts].sort((a, b2) => b2.s * b2.wt - a.s * a.wt).filter((p) => p.s > 0.6).slice(0, 2);
      const cons = parts.filter((p) => p.s < 0.25 && p.wt > 0.1);
      // English lower-cases criteria mid-sentence; German nouns stay capitalised.
      const name = (c: (typeof CRITS)[number]) => (lang === 'de' ? c.label.de : c.label.en.toLowerCase());
      const why =
        lang === 'de'
          ? (pros.length ? `Stark bei ${pros.map((p) => `${name(p.c)} (${p.c.fmt(b.v[p.c.key], lang)})`).join(' und ')}` : 'Kein herausragendes Kriterium') +
            (cons.length ? `; schwächer bei ${cons.map((p) => name(p.c)).join(', ')}.` : '.')
          : (pros.length ? `Strong on ${pros.map((p) => `${name(p.c)} (${p.c.fmt(b.v[p.c.key], lang)})`).join(' and ')}` : 'No standout criterion') +
            (cons.length ? `; weaker on ${cons.map((p) => name(p.c)).join(', ')}.` : '.');
      return { ...b, score, why };
    }).sort((a, b) => b.score - a.score);
  }, [w, lang]);

  const top = ranked[0];
  const pick = choice ?? top.id;
  const override = pick !== top.id;
  const canDecide = !override || reason.trim().length >= 10;

  const decide = () => {
    setDecided({ pick, override, reason: override ? reason.trim() : '', at: new Date().toLocaleTimeString(lang === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) });
  };

  return (
    <DemoFrame
      title={t('Procurement mini · AI scores, caseworker decides', 'Beschaffungs-Mini · KI bewertet, Sachbearbeitung entscheidet')}
      status={
        decided
          ? `${t('decided by caseworker', 'von Sachbearbeitung entschieden')} · ${decided.override ? t('override', 'abweichend') : t('approved', 'bestätigt')}`
          : t('awaiting human decision', 'wartet auf menschliche Entscheidung')
      }
      statusTone={decided ? 'ok' : 'care'}
      footer={t(
        'Illustrative bids. In the hackathon prototype Gemini writes the justifications; here they are templated. Either way, nothing is decided until a person signs off.',
        'Beispielangebote. Im Hackathon-Prototyp schreibt Gemini die Begründungen, hier sind sie vorformuliert. So oder so: Entschieden ist erst, wenn ein Mensch zustimmt.',
      )}
    >
      <div className="grid grid-cols-1 md:grid-cols-[230px_minmax(0,1fr)]">
        <div className="space-y-3 border-b border-line p-4 md:border-r md:border-b-0">
          <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">{t('Criteria weights', 'Gewichtung der Kriterien')}</div>
          {CRITS.map((c) => (
            <label key={c.key} className="block">
              <div className="flex justify-between text-xs text-muted">
                <span>{c.label[lang]}</span>
                <span className="font-mono text-paper">{w[c.key]}</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={w[c.key]}
                onChange={(e) => {
                  setDecided(null);
                  setChoice(null);
                  setW((o) => ({ ...o, [c.key]: Number(e.target.value) }));
                }}
                className="slider mt-1.5 w-full"
              />
            </label>
          ))}
        </div>
        <div className="p-4">
          <ol className="space-y-2">
            {ranked.map((b, i) => (
              <motion.li key={b.id} layout transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
                <button
                  type="button"
                  onClick={() => {
                    setDecided(null);
                    setChoice(b.id);
                  }}
                  aria-pressed={pick === b.id}
                  className={cx('w-full rounded-xl border p-3 text-left transition-colors', pick === b.id ? 'border-proof/50 bg-proof/[0.06]' : 'border-line bg-paper/[0.02] hover:border-line-2')}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium">
                      <span className="mr-2 font-mono text-faint">#{i + 1}</span>
                      {b.name[lang]}
                      {i === 0 && <span className="ml-2 rounded bg-care/15 px-1.5 py-0.5 font-mono text-[9px] text-care uppercase">{t('AI recommends', 'KI empfiehlt')}</span>}
                    </span>
                    <span className="font-mono text-sm tabular-nums">{(b.score * 100).toFixed(1)}</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-paper/10">
                    <motion.div className="h-full rounded-full bg-proof" animate={{ width: `${b.score * 100}%` }} />
                  </div>
                  <p className="mt-1.5 line-clamp-2 min-h-[2lh] text-xs text-muted">{b.why}</p>
                </button>
              </motion.li>
            ))}
          </ol>
          <div className="mt-3 flex h-[76px] flex-col justify-center overflow-hidden rounded-xl border border-line bg-ink/40 p-3">
            {decided ? (
              <div className="text-sm">
                <span className="inline-flex items-center gap-1 text-proof"><Icon name="check" size={14} /> {t('Decision record', 'Entscheidungsvermerk')}</span> · {BIDS.find((b) => b.id === decided.pick)?.name[lang]} · {t('caseworker at', 'Sachbearbeitung um')} {decided.at}
                <div className="mt-1 font-mono text-[11px] text-faint">
                  {t('reason', 'Begründung')}: {lang === 'de' ? '„' : '“'}
                  {decided.reason || t('Agreed with recommendation after review', 'Nach Prüfung der Empfehlung gefolgt')}
                  {lang === 'de' ? '“' : '”'}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {override && (
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t('Reason for overriding the recommendation (required)', 'Begründung für die Abweichung von der Empfehlung (Pflichtfeld)')}
                    className="min-w-0 flex-1 rounded-full border border-line-2 bg-transparent px-3 py-1.5 text-xs placeholder:text-faint focus:border-care focus:outline-none"
                    aria-label={t('Override reason', 'Begründung der Abweichung')}
                  />
                )}
                <DemoButton tone={override ? 'care' : 'proof'} onClick={decide} disabled={!canDecide}>
                  {override ? `${t('Override', 'Abweichen')} → ${pick}` : t(`Approve ${pick} as caseworker`, `Angebot ${pick} freigeben`)}
                </DemoButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
