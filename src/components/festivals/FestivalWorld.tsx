'use client';

/**
 * Festivals & Food: a 3D world to explore city by city. The canvas is driven by engine/world.ts
 * (plain three.js, loaded on demand); this file is the interface around it: labels pinned to
 * the scene, the side panel (a bottom sheet on phones), the route stepper and the keyboard.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { cx } from '@/lib/utils';
import { germany, isOn, type City, type Country, type Festival, type Food, type L, type Place } from '@/content/festivals';
import { myanmar, singapore, thailand } from '@/content/festivals-asia';
import type { Focus, World } from './engine/world';

const COUNTRIES: Country[] = [germany, myanmar, singapore, thailand];
const CountryCtx = createContext<Country>(germany);
const useCountry = () => useContext(CountryCtx);
const SwitchCtx = createContext<(c: Country) => void>(() => {});
const EASE = [0.16, 1, 0.3, 1] as const;
const TINT: Record<string, string> = {
  hildesheim: '#c0392b',
  koeln: '#d42f3a',
  muenchen: '#3d78c4',
  yangon: '#d4a017',
  bagan: '#b5562f',
  chinatown: '#d42f3a',
  geylang: '#2f9e5b',
  marinabay: '#3a7bd5',
  bangkok: '#e07b2a',
};

const keyOf = (f: Focus) => (f.kind === 'overview' ? 'overview' : `${f.kind}:${f.id}`);
const cityOfFocus = (country: Country, f: Focus): City | null => {
  if (f.kind === 'overview') return null;
  if (f.kind === 'city') return country.cities.find((c) => c.id === f.id) ?? null;
  const list: { id: string; city: string }[] = f.kind === 'festival' ? country.festivals : f.kind === 'place' ? country.places : country.foods;
  const cid = list.find((x) => x.id === f.id)?.city;
  return country.cities.find((c) => c.id === cid) ?? null;
};
const parent = (country: Country, f: Focus): Focus => {
  if (f.kind === 'festival' || f.kind === 'food' || f.kind === 'place') return { kind: 'city', id: cityOfFocus(country, f)!.id };
  return { kind: 'overview' };
};
/** ids are unique across countries, so the hash alone says where you are */
function fromHash(h: string): { country: Country; focus: Focus } | null {
  const id = decodeURIComponent(h.replace(/^#/, ''));
  if (!id) return null;
  for (const country of COUNTRIES) {
    if (country.id === id) return { country, focus: { kind: 'overview' } };
    if (country.cities.some((c) => c.id === id)) return { country, focus: { kind: 'city', id: id as City['id'] } };
    if (country.festivals.some((c) => c.id === id)) return { country, focus: { kind: 'festival', id } };
    if (country.places.some((c) => c.id === id)) return { country, focus: { kind: 'place', id } };
    if (country.foods.some((c) => c.id === id)) return { country, focus: { kind: 'food', id } };
  }
  return null;
}

/* ---------------------------------------------------------------- small pieces */

function months([a, b]: [number, number], lang: 'en' | 'de') {
  const fmt = new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', { month: 'short' });
  const m = (n: number) => fmt.format(new Date(2026, n - 1, 15)).replace('.', '');
  return a === b ? m(a) : `${m(a)} – ${m(b)}`;
}

function OnNow({ f }: { f: Festival }) {
  const { t } = useLang();
  if (!isOn(f)) return null;
  return (
    <span className="slate inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-2 py-0.5 text-[10px] whitespace-nowrap text-on-accent">
      <span className="pulse-dot size-1.5 rounded-full bg-on-accent" />
      {t('On now', 'Gerade')}
    </span>
  );
}

function Crumbs({ focus, go }: { focus: Focus; go: (f: Focus) => void }) {
  const country = useCountry();
  const { lang } = useLang();
  const city = cityOfFocus(country, focus);
  const items: { label: string; f: Focus }[] = [{ label: country.name[lang], f: { kind: 'overview' } }];
  if (city) items.push({ label: city.name[lang], f: { kind: 'city', id: city.id } });
  if (focus.kind === 'festival') items.push({ label: country.festivals.find((x) => x.id === focus.id)!.name[lang], f: focus });
  if (focus.kind === 'food') items.push({ label: country.foods.find((x) => x.id === focus.id)!.name[lang], f: focus });
  if (focus.kind === 'place') items.push({ label: country.places.find((x) => x.id === focus.id)!.name[lang], f: focus });
  return (
    <nav aria-label="Breadcrumb" className="slate flex flex-wrap items-center gap-x-2 gap-y-1 text-faint">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden>/</span>}
          {i < items.length - 1 ? (
            <button type="button" onClick={() => go(it.f)} className="uppercase transition-colors hover:text-paper">
              {it.label}
            </button>
          ) : (
            <span className="text-paper" aria-current="page">
              {it.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

function Facts({ facts }: { facts: { k: L; v: L }[] }) {
  const { lang } = useLang();
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
      {facts.map((f, i) => (
        <div key={i} className={cx('bg-ink-2 px-4 py-3', facts.length % 2 === 1 && i === facts.length - 1 && 'col-span-2')}>
          <dt className="slate text-[10px] text-faint">{f.k[lang]}</dt>
          <dd className="mt-0.5 text-[14px] font-semibold leading-snug text-paper">{f.v[lang]}</dd>
        </div>
      ))}
    </dl>
  );
}

function FoodCard({ f, go, i }: { f: Food; go: (x: Focus) => void; i: number }) {
  const { lang } = useLang();
  return (
    <button
      type="button"
      onClick={() => go({ kind: 'food', id: f.id })}
      className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-ink-2/60 p-3 pr-4 text-left transition-[border-color,background-color] hover:border-line-2 hover:bg-ink-2"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft font-mono text-[12px] font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-paper">{f.name[lang]}</span>
        <span className="block truncate text-[13px] text-muted">{f.tagline[lang]}</span>
      </span>
      <span aria-hidden className="text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-paper">
        →
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------- panel views */

function OverviewView({ go }: { go: (f: Focus) => void }) {
  const country = useCountry();
  const { t, lang } = useLang();
  return (
    <div className="space-y-7">
      <div>
        <p className="slate text-accent">
          {t('Festivals & Food', 'Feste & Essen')} · {String(COUNTRIES.indexOf(country) + 1).padStart(2, '0')}
        </p>
        <h1 className="display mt-3 text-[clamp(36px,3.9vw,58px)] break-words text-paper uppercase">{country.name[lang]}</h1>
        <p className="mt-4 text-[15.5px] leading-relaxed text-muted text-pretty">{country.intro[lang]}</p>
      </div>
      <div className={cx('grid gap-px overflow-hidden rounded-2xl border border-line bg-line', country.places.length ? 'grid-cols-4' : 'grid-cols-3')}>
        {[
          [country.cities.length, t('Cities', 'Städte')],
          [country.festivals.length, t('Festivals', 'Feste')],
          ...(country.places.length ? [[country.places.length, t('Places', 'Orte')]] : []),
          [country.foods.length, t('Foods', 'Gerichte')],
        ].map(([n, l]) => (
          <div key={l as string} className="bg-ink-2 px-4 py-3">
            <div className="display-md text-[26px] text-paper tabular-nums">{n}</div>
            <div className="slate mt-1 text-[10px] text-faint">{l}</div>
          </div>
        ))}
      </div>
      <ol className="space-y-2">
        {country.cities.map((c, i) => {
          const fest = country.festivals.filter((f) => f.city === c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => go({ kind: 'city', id: c.id })}
                className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-ink-2/60 p-4 text-left transition-[border-color,background-color] hover:border-line-2 hover:bg-ink-2"
              >
                <span className="font-mono text-[12px] font-semibold text-faint tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-[17px] font-semibold text-paper">{c.name[lang]}</span>
                    {fest.some((f) => isOn(f)) && <span className="pulse-dot size-1.5 rounded-full bg-accent text-accent" />}
                  </span>
                  <span className="block truncate text-[13px] text-muted">
                    {[...fest.map((f) => f.name[lang]), ...country.places.filter((p) => p.city === c.id).map((p) => p.name[lang]), c.region[lang]].join(' · ')}
                  </span>
                </span>
                <span aria-hidden className="text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-paper">
                  →
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <OtherCountries />
    </div>
  );
}

function OtherCountries() {
  const { t, lang } = useLang();
  const country = useCountry();
  const pick = useContext(SwitchCtx);
  return (
    <section>
      <h3 className="slate mb-3 text-faint">{t('More countries', 'Weitere Länder')}</h3>
      <div className="grid grid-cols-3 gap-2">
        {COUNTRIES.filter((c) => c.id !== country.id).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => pick(c)}
            className="group rounded-2xl border border-line bg-ink-2/60 px-3 py-3 text-left transition-[border-color,background-color] hover:border-line-2 hover:bg-ink-2"
          >
            <span className="font-mono text-[11px] font-semibold text-faint">{String(COUNTRIES.indexOf(c) + 1).padStart(2, '0')}</span>
            <span className="mt-1 block text-[14px] font-semibold text-paper">{c.name[lang]}</span>
            <span className="slate mt-0.5 block text-[9.5px] text-muted">
              {c.cities.length} {c.cities.length === 1 ? t('city', 'Stadt') : t('cities', 'Städte')}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function PlaceCard({ p, go, i }: { p: Place; go: (x: Focus) => void; i: number }) {
  const { lang } = useLang();
  return (
    <button
      type="button"
      onClick={() => go({ kind: 'place', id: p.id })}
      className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-ink-2/60 p-3 pr-4 text-left transition-[border-color,background-color] hover:border-line-2 hover:bg-ink-2"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft font-mono text-[12px] font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-paper">{p.name[lang]}</span>
        <span className="block truncate text-[13px] text-muted">{p.built[lang]}</span>
      </span>
      <span aria-hidden className="text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-paper">
        →
      </span>
    </button>
  );
}

function PlaceView({ p, go }: { p: Place; go: (x: Focus) => void }) {
  const { t, lang } = useLang();
  const country = useCountry();
  const list = country.places.filter((x) => x.city === p.city);
  const next = list[(list.indexOf(p) + 1) % list.length];
  return (
    <div className="space-y-7">
      <div>
        <p className="slate text-faint">{p.built[lang]}</p>
        <h2 className="display mt-3 text-[clamp(30px,3.1vw,46px)] break-words text-paper uppercase">{p.name[lang]}</h2>
        {p.local !== p.name[lang] && <p className="slate mt-3 text-accent">“{p.local}”</p>}
        <p className="mt-5 text-[18px] font-semibold leading-snug text-paper text-pretty">{p.tagline[lang]}</p>
      </div>
      <div className="space-y-4 text-[15.5px] leading-relaxed text-muted">
        {p.body.map((b, i) => (
          <p key={i} className="text-pretty">
            {b[lang]}
          </p>
        ))}
      </div>
      <Facts facts={p.facts} />
      {list.length > 1 && (
        <button
          type="button"
          onClick={() => go({ kind: 'place', id: next.id })}
          className="slate flex w-full items-center justify-between rounded-full border border-line-2 px-5 py-3 text-paper transition-colors hover:border-paper"
        >
          <span>
            {t('Next place', 'Nächster Ort')} · {next.name[lang]}
          </span>
          <span aria-hidden>→</span>
        </button>
      )}
    </div>
  );
}

function CityView({ city, go }: { city: City; go: (f: Focus) => void }) {
  const country = useCountry();
  const { t, lang } = useLang();
  const fests = country.festivals.filter((f) => f.city === city.id);
  const foods = country.foods.filter((f) => f.city === city.id);
  const places = country.places.filter((p) => p.city === city.id);
  const idx = country.cities.findIndex((c) => c.id === city.id);
  const next = country.cities[(idx + 1) % country.cities.length];
  return (
    <div className="space-y-7">
      <div>
        <p className="slate text-faint">
          <span className="text-accent">{String(idx + 1).padStart(2, '0')}</span> · {city.region[lang]}
        </p>
        <h2 className="display mt-3 text-[clamp(40px,4.4vw,60px)] text-paper uppercase">{city.name[lang]}</h2>
        <p className="mt-4 text-[15.5px] leading-relaxed text-muted text-pretty">{city.intro[lang]}</p>
      </div>
      {fests.length > 0 && (
      <section>
        <h3 className="slate mb-3 text-faint">{fests.length > 1 ? t('Festivals', 'Feste') : t('Festival', 'Fest')}</h3>
        <div className="space-y-2">
          {fests.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => go({ kind: 'festival', id: f.id })}
              className="group relative w-full overflow-hidden rounded-2xl border border-line-2 bg-ink-2 p-5 text-left transition-[border-color] hover:border-paper/40"
            >
              <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: TINT[city.id] }} />
              <span className="flex items-center justify-between gap-3">
                <span className="slate text-[10px] text-faint">{f.when[lang]}</span>
                <OnNow f={f} />
              </span>
              <span className="display-md mt-2 block text-[26px] text-paper">{f.name[lang]}</span>
              <span className="mt-2 block text-[14px] leading-snug text-muted">{f.tagline[lang]}</span>
              <span className="slate mt-4 inline-flex items-center gap-2 text-paper">
                {t('Explore', 'Entdecken')} <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
              </span>
            </button>
          ))}
        </div>
      </section>
      )}
      {places.length > 0 && (
        <section>
          <h3 className="slate mb-3 text-faint">{t('Famous places', 'Berühmte Orte')}</h3>
          <div className="space-y-2">
            {places.map((p, i) => (
              <PlaceCard key={p.id} p={p} go={go} i={i} />
            ))}
          </div>
        </section>
      )}
      {foods.length > 0 && (
        <section>
          <h3 className="slate mb-3 text-faint">{t('Signature food here', 'Typisch hier')}</h3>
          <div className="space-y-2">
            {foods.map((f, i) => (
              <FoodCard key={f.id} f={f} go={go} i={i} />
            ))}
          </div>
        </section>
      )}
      {country.cities.length > 1 && (
      <button
        type="button"
        onClick={() => go({ kind: 'city', id: next.id })}
        className="slate flex w-full items-center justify-between rounded-full border border-line-2 px-5 py-3 text-paper transition-colors hover:border-paper"
      >
        <span>
          {idx === country.cities.length - 1 ? t('Back to', 'Zurück nach') : t('Next stop', 'Nächster Halt')} · {next.name[lang]}
        </span>
        <span aria-hidden>→</span>
      </button>
      )}
    </div>
  );
}

function FestivalView({ f, go }: { f: Festival; go: (x: Focus) => void }) {
  const country = useCountry();
  const { t, lang } = useLang();
  const foods = f.foods.map((id) => country.foods.find((x) => x.id === id)!).filter(Boolean);
  return (
    <div className="space-y-7">
      <div>
        <div className="flex items-center gap-3">
          <p className="slate text-faint">{f.when[lang]}</p>
          <OnNow f={f} />
        </div>
        <h2 className="display mt-3 text-[clamp(30px,3.1vw,46px)] break-words text-paper uppercase">{f.name[lang]}</h2>
        {f.local !== f.name[lang] && <p className="slate mt-3 text-accent">“{f.local}”</p>}
        <p className="mt-5 text-[18px] font-semibold leading-snug text-paper text-pretty">{f.tagline[lang]}</p>
      </div>
      <div className="space-y-4 text-[15.5px] leading-relaxed text-muted">
        {f.body.map((p, i) => (
          <p key={i} className="text-pretty">
            {p[lang]}
          </p>
        ))}
      </div>
      <Facts facts={f.facts} />
      {foods.length > 0 && (
        <section>
          <h3 className="slate mb-3 text-faint">{t('Taste it', 'Probieren')}</h3>
          <div className="space-y-2">
            {foods.map((x, i) => (
              <FoodCard key={x.id} f={x} go={go} i={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function FoodView({ f, go }: { f: Food; go: (x: Focus) => void }) {
  const country = useCountry();
  const { t, lang } = useLang();
  const at = country.festivals.filter((x) => x.foods.includes(f.id));
  return (
    <div className="space-y-7">
      <div>
        <p className="slate text-faint">{t('Signature food', 'Spezialität')}</p>
        <h2 className="display mt-3 text-[clamp(30px,3.1vw,46px)] break-words text-paper uppercase">{f.name[lang]}</h2>
        {f.local !== f.name[lang] && <p className="slate mt-3 text-accent">“{f.local}”</p>}
        <p className="mt-5 text-[18px] font-semibold leading-snug text-paper text-pretty">{f.tagline[lang]}</p>
      </div>
      <p className="text-[15.5px] leading-relaxed text-muted text-pretty">{f.body[lang]}</p>
      <Facts facts={f.facts} />
      {at.length > 0 && (
        <section>
          <h3 className="slate mb-3 text-faint">{t('Found at', 'Zu finden auf')}</h3>
          {at.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() => go({ kind: 'festival', id: x.id })}
              className="group flex w-full items-center justify-between rounded-2xl border border-line bg-ink-2/60 p-4 text-left transition-[border-color] hover:border-line-2"
            >
              <span>
                <span className="block text-[15px] font-semibold text-paper">{x.name[lang]}</span>
                <span className="block text-[13px] text-muted">{x.when[lang]}</span>
              </span>
              <span aria-hidden className="text-faint group-hover:text-paper">
                →
              </span>
            </button>
          ))}
        </section>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- labels in the scene */

function Label({ id, kind, focus, go, reg }: { id: string; kind: 'city' | 'festival' | 'food' | 'place'; focus: Focus; go: (f: Focus) => void; reg: (id: string, el: HTMLElement | null) => void }) {
  const country = useCountry();
  const { t, lang } = useLang();
  const ref = useCallback((el: HTMLDivElement | null) => reg(id, el), [id, reg]);
  let title = '', sub = '', num = '', on = false;
  if (kind === 'city') {
    const c = country.cities.find((x) => x.id === id)!;
    const i = country.cities.indexOf(c);
    const fs = country.festivals.filter((f) => f.city === id);
    title = c.name[lang];
    // "Cologne Carnival" under "Cologne" reads twice: drop the city's name from the festival's
    sub = fs.map((f) => f.name[lang].replace(new RegExp(`^${c.name[lang]}\\s+`), '')).join(' · ');
    const ps = country.places.filter((p) => p.city === id).length;
    if (!sub && ps) sub = `${ps} ${t('famous places', 'berühmte Orte')}`;
    num = String(i + 1).padStart(2, '0');
    on = fs.some((f) => isOn(f));
  } else if (kind === 'festival') {
    const f = country.festivals.find((x) => x.id === id)!;
    title = f.name[lang];
    sub = months(f.months, lang);
    on = isOn(f);
  } else if (kind === 'place') {
    const p = country.places.find((x) => x.id === id)!;
    title = p.name[lang];
    sub = p.built[lang];
  } else {
    title = country.foods.find((x) => x.id === id)!.name[lang];
  }
  const target: Focus = kind === 'city' ? { kind: 'city', id: id as City['id'] } : { kind, id };
  const active = keyOf(focus) === keyOf(target);
  return (
    <div ref={ref} data-show="0" className="group pointer-events-none absolute top-0 left-0 will-change-transform">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={() => go(target)}
        className={cx(
          'pointer-events-none absolute bottom-0 left-0 flex -translate-x-1/2 translate-y-2 scale-95 flex-col items-center opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
          'group-data-[show=1]:pointer-events-auto group-data-[show=1]:translate-y-0 group-data-[show=1]:scale-100 group-data-[show=1]:opacity-100',
          'group-data-[hover=1]:-translate-y-1',
        )}
      >
        {kind === 'city' ? (
          <span className="flex items-center gap-3 rounded-full border border-line-2 bg-ink/85 py-2 pr-5 pl-2 max-sm:gap-2 max-sm:py-1 max-sm:pr-3 max-sm:pl-1 shadow-[0_10px_40px_-12px_rgb(0_0_0/0.5)] backdrop-blur-md">
            <span className="grid size-9 place-items-center rounded-full bg-paper font-mono text-[12px] font-bold text-ink max-sm:size-6 max-sm:text-[10px]">{num}</span>
            <span className="text-left">
              <span className="flex items-center gap-2 text-[17px] leading-tight font-bold text-paper max-sm:text-[13px]">
                {title}
                {on && <span className="pulse-dot size-1.5 rounded-full bg-accent text-accent" />}
              </span>
              <span className="slate block text-[10px] leading-tight whitespace-nowrap text-muted max-sm:hidden">{sub}</span>
            </span>
          </span>
        ) : kind === 'festival' || kind === 'place' ? (
          <span className={cx('flex items-center gap-2.5 rounded-full border py-1.5 pr-4 pl-1.5 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)] backdrop-blur-md transition-colors', active ? 'border-accent bg-accent text-on-accent' : 'border-line-2 bg-ink/85 text-paper')}>
            <span className={cx('grid size-7 place-items-center rounded-full', active ? 'bg-on-accent text-accent' : 'bg-accent text-on-accent')}>
              {kind === 'place' ? (
                <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v4m-3 4c0-2 1.5-4 3-4s3 2 3 4m-8 4c0-2.2 2.2-4 5-4s5 1.8 5 4M4 21h16M6 21v-7h12v7" />
                </svg>
              ) : (
                <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1" />
                </svg>
              )}
            </span>
            <span className="text-left">
              <span className="block text-[14px] leading-tight font-bold whitespace-nowrap">{title}</span>
              <span className={cx('slate block text-[9.5px] leading-tight whitespace-nowrap', active ? 'text-on-accent/80' : 'text-muted')}>{sub}</span>
            </span>
            {on && !active && <span className="pulse-dot ml-0.5 size-1.5 rounded-full bg-accent text-accent" />}
          </span>
        ) : (
          <span className="flex items-center gap-2 rounded-full border border-line-2 bg-ink/85 py-1 pr-3.5 pl-1 text-paper shadow-[0_8px_24px_-10px_rgb(0_0_0/0.5)] backdrop-blur-md">
            <span className="grid size-6 place-items-center rounded-full bg-paper text-ink">
              <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M7 3v8m-3-8v5a3 3 0 0 0 6 0V3M7 11v10m10-18c-2 2-3 5-3 8h3v10" />
              </svg>
            </span>
            <span className="text-[13px] font-bold whitespace-nowrap">{title}</span>
          </span>
        )}
        <span aria-hidden className={cx('mt-1 w-px bg-gradient-to-b from-paper/70 to-transparent', kind === 'city' ? 'h-9' : 'h-5')} />
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- the page */

export default function FestivalWorld() {
  const { t, lang } = useLang();
  const theme = useTheme();
  const canvas = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const pendingLabels = useRef(new Map<string, HTMLElement | null>());
  const [focus, setFocus] = useState<Focus>({ kind: 'overview' });
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hint, setHint] = useState(true);
  const [country, setCountry] = useState<Country>(germany);
  // the hash can name a place in another country: read it before the first build
  const hashRead = useRef(false);

  const switchCountry = useCallback(
    (c: Country) => {
      if (c.id === country.id) return;
      setPhase('loading');
      setFocus({ kind: 'overview' });
      setHint(false);
      history.replaceState(null, '', location.pathname + location.search + (c.id === germany.id ? '' : `#${c.id}`));
      setCountry(c);
    },
    [country.id],
  );

  const go = useCallback((f: Focus) => {
    setFocus(f);
    setHint(false);
  }, []);

  const reg = useCallback((id: string, el: HTMLElement | null) => {
    pendingLabels.current.set(id, el);
    world.current?.registerLabel(id, el);
  }, []);

  // boot the engine
  useEffect(() => {
    let disposed = false;
    let w: World | null = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    Promise.all([import('./engine/world'), import('./engine/countries')])
      .then(async ([{ World }, { DEFS }]) => {
        // shop signs are painted with the site font, so wait for it
        await document.fonts?.ready;
        if (disposed || !canvas.current) return;
        if (!hashRead.current) {
          hashRead.current = true;
          const h = fromHash(location.hash);
          if (h && h.country.id !== country.id) return setCountry(h.country);
        }
        w = new World(canvas.current, country, DEFS[country.id], {
          night: document.documentElement.dataset.theme !== 'light',
          reduced,
          onPick: (f) => {
            setFocus(f);
            setHint(false);
          },
        });
        world.current = w;
        pendingLabels.current.forEach((el, id) => w!.registerLabel(id, el));
        await w.ready;
        if (disposed) return;
        const initial = fromHash(location.hash);
        if (initial && initial.country.id === country.id) setFocus(initial.focus);
        setPhase('ready');
        w.start();
      })
      .catch((e) => {
        console.error(e);
        setPhase('error');
      });
    return () => {
      disposed = true;
      w?.dispose();
      world.current = null;
    };
  }, [country]);

  // focus → camera, URL
  useEffect(() => {
    if (phase !== 'ready') return;
    world.current?.setFocus(focus);
    const id = focus.kind !== 'overview' ? `#${focus.id}` : country.id === germany.id ? '' : `#${country.id}`;
    history.replaceState(null, '', location.pathname + location.search + id);
  }, [focus, phase, country.id]);

  // theme → day / night
  useEffect(() => {
    world.current?.setNight(theme !== 'light');
  }, [theme, phase]);

  // the panel covers part of the canvas: tell the camera so the subject stays in view
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const wide = window.innerWidth >= 1024;
      const r = el.getBoundingClientRect();
      if (wide) world.current?.setInset(window.innerWidth - r.left, 0);
      else world.current?.setInset(0, Math.max(0, window.innerHeight - r.top) * 0.9);
    });
    ro.observe(el);
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, [phase]);

  // no page scroll here: the wheel zooms the world
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('festival-world');
    window.__lenis?.stop();
    window.scrollTo(0, 0);
    return () => {
      root.classList.remove('festival-world');
      window.__lenis?.start();
    };
  }, []);

  // keyboard: Esc goes up a level, arrows step through what is on this level
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.getElementById('menu-sheet')) return;
      if (e.key === 'Escape') {
        if (focus.kind !== 'overview') {
          e.preventDefault();
          go(parent(country, focus));
        }
        return;
      }
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      e.preventDefault();
      if (focus.kind === 'overview' || focus.kind === 'city') {
        const i = focus.kind === 'city' ? country.cities.findIndex((c) => c.id === focus.id) : dir > 0 ? -1 : 0;
        const n = country.cities.length;
        go({ kind: 'city', id: country.cities[(i + dir + n) % n].id });
        return;
      }
      const city = cityOfFocus(country, focus)!;
      const items: Focus[] = [
        ...country.festivals.filter((f) => f.city === city.id).map((f) => ({ kind: 'festival', id: f.id }) as Focus),
        ...country.places.filter((f) => f.city === city.id).map((f) => ({ kind: 'place', id: f.id }) as Focus),
        ...country.foods.filter((f) => f.city === city.id).map((f) => ({ kind: 'food', id: f.id }) as Focus),
      ];
      const i = items.findIndex((x) => keyOf(x) === keyOf(focus));
      go(items[(i + dir + items.length) % items.length]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus, go, country]);

  const city = cityOfFocus(country, focus);
  const labels = useMemo(
    () => [
      ...country.cities.map((c) => ({ id: c.id as string, kind: 'city' as const })),
      ...country.festivals.map((f) => ({ id: f.id, kind: 'festival' as const })),
      ...country.places.map((f) => ({ id: f.id, kind: 'place' as const })),
      ...country.foods.map((f) => ({ id: f.id, kind: 'food' as const })),
    ],
    [country],
  );

  const view =
    focus.kind === 'overview' ? (
      <OverviewView go={go} />
    ) : focus.kind === 'city' ? (
      <CityView city={city!} go={go} />
    ) : focus.kind === 'festival' ? (
      <FestivalView f={country.festivals.find((x) => x.id === focus.id)!} go={go} />
    ) : focus.kind === 'place' ? (
      <PlaceView p={country.places.find((x) => x.id === focus.id)!} go={go} />
    ) : (
      <FoodView f={country.foods.find((x) => x.id === focus.id)!} go={go} />
    );

  return (
    <CountryCtx.Provider value={country}>
    <SwitchCtx.Provider value={switchCountry}>
    <section aria-label={t(`Festivals and food of ${country.name.en}, a 3D map`, `Feste und Essen: ${country.name.de}, eine 3D-Karte`)} className="fixed inset-0 overflow-hidden bg-ink" data-lenis-prevent>
      <canvas key={country.id} ref={canvas} aria-hidden className={cx('absolute inset-0 block h-full w-full touch-none transition-opacity duration-[1400ms]', phase === 'ready' ? 'opacity-100' : 'opacity-0')} style={{ cursor: 'grab' }} />

      {/* labels pinned to the scene */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((l) => (
          <Label key={`${country.id}:${l.id}`} id={l.id} kind={l.kind} focus={focus} go={go} reg={reg} />
        ))}
      </div>

      {/* the panel: right column on desktop, bottom sheet on phones */}
      <motion.aside
        ref={panel}
        initial={{ opacity: 0, x: 40 }}
        animate={phase === 'ready' ? { opacity: 1, x: 0 } : { opacity: 0, x: 40 }}
        transition={{ duration: 1.1, ease: EASE, delay: 0.9 }}
        className={cx(
          'absolute z-10 flex flex-col overflow-hidden border border-line-2 bg-ink/88 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.55)] backdrop-blur-xl',
          'inset-x-3 bottom-3 max-h-[46svh] rounded-[26px]',
          'lg:inset-x-auto lg:top-24 lg:right-6 lg:bottom-6 lg:max-h-none lg:w-[420px]',
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
          <Crumbs focus={focus} go={go} />
          {focus.kind !== 'overview' && (
            <button type="button" onClick={() => go(parent(country, focus))} aria-label={t('Back', 'Zurück')} className="grid size-8 shrink-0 place-items-center rounded-full border border-line-2 text-paper transition-colors hover:border-paper">
              <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5m6-6-6 6 6 6" />
              </svg>
            </button>
          )}
        </div>
        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-8 [scrollbar-width:thin]" data-lenis-prevent>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={country.id + keyOf(focus) + lang} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45, ease: EASE }}>
              {view}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.aside>

      {/* route stepper */}
      <motion.nav
        aria-label={t('Cities', 'Städte')}
        initial={{ opacity: 0, y: 20 }}
        animate={phase === 'ready' ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 1, ease: EASE, delay: 1.2 }}
        className="absolute top-20 left-1/2 z-10 -translate-x-1/2 lg:top-auto lg:bottom-6 lg:left-[calc((100vw-450px)/2)]"
      >
        <ol className="flex max-w-[calc(100vw-24px)] items-center gap-1 overflow-x-auto rounded-full border border-line-2 bg-ink/85 p-1 [scrollbar-width:none] shadow-[0_20px_60px_-24px_rgb(0_0_0/0.5)] backdrop-blur-xl">
          <li>
            <button
              type="button"
              onClick={() => go({ kind: 'overview' })}
              aria-current={focus.kind === 'overview' ? 'page' : undefined}
              className={cx('slate rounded-full px-3.5 py-2 transition-colors', focus.kind === 'overview' ? 'bg-paper text-ink' : 'text-muted hover:text-paper')}
            >
              {country.name[lang]}
            </button>
          </li>
          {country.cities.map((c, i) => {
            const on = city?.id === c.id;
            return (
              <li key={c.id} className="flex items-center">
                <span aria-hidden className="mx-0.5 h-px w-3 bg-line-2 max-sm:hidden" />
                <button
                  type="button"
                  onClick={() => go({ kind: 'city', id: c.id })}
                  aria-current={on ? 'page' : undefined}
                  className={cx('flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors', on ? 'bg-paper text-ink' : 'text-muted hover:text-paper')}
                >
                  <span className={cx('font-mono text-[11px] max-sm:hidden', on ? 'text-ink/60' : 'text-faint')}>{String(i + 1).padStart(2, '0')}</span>
                  {c.name[lang]}
                </button>
              </li>
            );
          })}
        </ol>
      </motion.nav>

      {/* countries (desktop; on phones they are listed in the overview) */}
      <motion.nav
        aria-label={t('Countries', 'Länder')}
        initial={{ opacity: 0, y: -10 }}
        animate={phase === 'ready' ? { opacity: 1, y: 0 } : { opacity: 0.6, y: 0 }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.4 }}
        className="absolute top-24 left-6 z-10 hidden lg:block"
      >
        <ol className="flex flex-col gap-1 rounded-[22px] border border-line-2 bg-ink/85 p-1 shadow-[0_20px_60px_-24px_rgb(0_0_0/0.5)] backdrop-blur-xl">
          {COUNTRIES.map((c, i) => {
            const on = c.id === country.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => switchCountry(c)}
                  aria-current={on ? 'page' : undefined}
                  className={cx('flex w-full items-center gap-3 rounded-full py-2 pr-5 pl-3 text-left text-[13px] font-semibold transition-colors', on ? 'bg-paper text-ink' : 'text-muted hover:text-paper')}
                >
                  <span className={cx('font-mono text-[11px]', on ? 'text-ink/60' : 'text-faint')}>{String(i + 1).padStart(2, '0')}</span>
                  {c.name[lang]}
                </button>
              </li>
            );
          })}
        </ol>
      </motion.nav>

      {/* controls hint */}
      <AnimatePresence>
        {phase === 'ready' && hint && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 2.6, duration: 0.8 } }}
            exit={{ opacity: 0 }}
            className="slate pointer-events-none absolute top-[288px] left-7 z-10 hidden max-w-[200px] text-faint lg:block"
          >
            {t('Drag to turn · Scroll to zoom · Esc to go back', 'Ziehen zum Drehen · Scrollen zum Zoomen · Esc für zurück')}
          </motion.p>
        )}
      </AnimatePresence>

      {/* loading */}
      <AnimatePresence>
        {phase !== 'ready' && (
          <motion.div exit={{ opacity: 0, transition: { duration: 0.8 } }} className="absolute inset-0 z-20 grid place-items-center">
            <div className="text-center">
              {phase === 'loading' ? (
                <>
                  <p className="slate text-faint">{t(`Building ${country.name.en}`, `${country.name.de} wird gebaut`)}</p>
                  <div className="mx-auto mt-4 h-px w-40 overflow-hidden bg-line-2">
                    <div className="h-full w-1/3 animate-[festival-load_1.2s_ease-in-out_infinite] bg-accent" />
                  </div>
                </>
              ) : (
                <p className="max-w-sm text-muted">{t('This page needs WebGL, which this browser has turned off.', 'Diese Seite braucht WebGL, das in diesem Browser ausgeschaltet ist.')}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
    </SwitchCtx.Provider>
    </CountryCtx.Provider>
  );
}
