'use client';

/**
 * The end of the robot's trip. The card's photo slot waits as a faint dot pattern; when the robot
 * lands on it (Companion → 'bot:home'), its dots multiply and spread into a dot-matrix portrait,
 * settling with the same momentum as the intro, and then the photo itself comes through. Scroll
 * back up and the robot leaves again from here.
 */
import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { profile } from '@/content/site';
import { useZoneTime } from '@/lib/clock';
import { asset, cx } from '@/lib/utils';
import { BOT_DOTS, botDotR } from '@/lib/robot';
import type { BotHome } from '@/components/system/Companion';

const SRC = '/images/phyo-card.png';
const COLS = 58;

type Dot = { tx: number; ty: number; tr: number; col: [number, number, number]; delay: number; sx: number; sy: number; sr: number; scol: [number, number, number] };

export default function ContactCard() {
  const { t, lang } = useLang();
  const { profile: p } = useContent();
  const time = useZoneTime(profile.timezone, lang);
  const slot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const c = canvas.current, el = slot.current;
    if (!c || !el) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cells: { u: number; v: number; a: number; lum: number; col: [number, number, number] }[] = [];
    let dots: Dot[] = [];
    let W = 0, H = 0, dpr = 1, raf = 0, T = 0, last = 0;
    let mode: 'wait' | 'morph' | 'done' = 'wait';
    let alive = true;

    const fit = () => {
      const r = el.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    };

    // sample the cut-out photo into a halftone grid
    const img = new Image();
    img.src = asset(SRC);
    img.decode().then(() => {
      if (!alive) return;
      const s = COLS, o = document.createElement('canvas');
      o.width = s;
      o.height = Math.round((s * img.height) / img.width);
      const oc = o.getContext('2d', { willReadFrequently: true })!;
      oc.drawImage(img, 0, 0, o.width, o.height);
      const d = oc.getImageData(0, 0, o.width, o.height).data;
      cells = [];
      for (let j = 0; j < o.height; j++)
        for (let i = 0; i < o.width; i++) {
          const k = (j * o.width + i) * 4;
          const a = d[k + 3] / 255;
          if (a < 0.5) continue;
          const lum = (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255;
          cells.push({ u: (i + 0.5) / o.width, v: (j + 0.5) / o.height, a, lum, col: [d[k], d[k + 1], d[k + 2]] });
        }
      fit();
      drawWait();
    });

    const cell = () => W / COLS;
    // the waiting slot: the portrait's dots, barely there
    const drawWait = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const cs = cell();
      ctx.fillStyle = 'rgba(237,240,238,.09)';
      for (const p of cells) {
        ctx.beginPath();
        ctx.arc(p.u * W, p.v * H, cs * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const damp = (s: number) => (s <= 0 ? 1 : Math.exp(-3.4 * s) * Math.cos(6.2 * s));
    const BOTCOL: Record<number, [number, number, number]> = { 0: [237, 240, 238], 1: [255, 173, 66], 2: [255, 173, 66], 3: [133, 199, 224], 4: [255, 173, 66] };

    const step = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      T += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const fadeOut = Math.max(0, Math.min(1, (T - 1.9) / 0.9));
      for (const d of dots) {
        const g = damp(T - d.delay);
        const m = Math.max(0, Math.min(1, 1 - g));
        const x = d.tx + (d.sx - d.tx) * g, y = d.ty + (d.sy - d.ty) * g;
        const r = Math.max(0.2, d.sr + (d.tr - d.sr) * m);
        const col = d.scol.map((v, i) => Math.round(v + (d.col[i] - v) * m));
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(1 - fadeOut).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (T > 1.5 && mode === 'morph') {
        mode = 'done';
        setShown(true);
      }
      if (fadeOut < 1) raf = requestAnimationFrame(step);
      else ctx.clearRect(0, 0, W, H);
    };

    const onHome = (e: Event) => {
      const b = (e as CustomEvent<BotHome>).detail;
      if (!cells.length || reduced) {
        setShown(true);
        mode = 'done';
        return;
      }
      fit();
      const r = el.getBoundingClientRect();
      const ox = b.x - r.left, oy = b.y - r.top;
      const cs = cell();
      const br = botDotR(b.w);
      const cx = ox + b.w / 2, cy = oy + b.h / 2;
      const far = Math.hypot(W, H);
      dots = cells.map((p, i) => {
        const s = BOT_DOTS[i % BOT_DOTS.length];
        const tx = p.u * W, ty = p.v * H;
        // bright shirt → big dots, dark hair and tie → small ones, so the face reads on a dark card
        const tr = cs * (0.2 + 0.36 * Math.sqrt(0.15 + p.lum * 0.85));
        const bright = p.col.map((v) => Math.min(255, v * 0.85 + 40)) as [number, number, number];
        return { tx, ty, tr, col: bright, delay: (Math.hypot(tx - cx, ty - cy) / far) * 0.55, sx: ox + s.x * b.w, sy: oy + s.y * b.h, sr: br, scol: BOTCOL[s.part] };
      });
      mode = 'morph';
      T = 0;
      last = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(step);
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      mode = 'wait';
      setShown(false);
      drawWait();
    };
    window.addEventListener('bot:home', onHome);
    window.addEventListener('bot:leave', onLeave);
    const ro = new ResizeObserver(() => {
      fit();
      if (mode === 'wait') drawWait();
    });
    ro.observe(el);

    // if the robot never makes it (it was never released), show the photo anyway
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      window.clearTimeout(timer);
      if (e.isIntersecting && document.documentElement.dataset.bot !== 'free') timer = window.setTimeout(() => mode === 'wait' && document.documentElement.dataset.bot !== 'free' && setShown(true), 2500);
    });
    io.observe(el);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('bot:home', onHome);
      window.removeEventListener('bot:leave', onLeave);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <figure className="relative w-full max-w-[380px] overflow-hidden rounded-[28px] border border-line-2 bg-ink/85 backdrop-blur-md">
      <div className="flex items-center justify-between px-5 pt-5">
        <span className="slate text-faint">{t('Contact card', 'Kontaktkarte')}</span>
        <span className="slate text-faint" suppressHydrationWarning>
          {time || 'CET'}
        </span>
      </div>
      <div ref={slot} data-bot-home className="relative mx-auto mt-3 aspect-[600/596] w-[86%]">
        {/* a warm light behind the photo */}
        <div aria-hidden className={cx('absolute inset-x-[8%] bottom-0 top-[18%] rounded-full bg-accent/20 blur-3xl transition-opacity duration-1000', shown ? 'opacity-100' : 'opacity-0')} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset(SRC)}
          alt={profile.name}
          width={600}
          height={596}
          loading="lazy"
          className={cx('relative h-full w-full object-contain transition-[opacity,filter] duration-1000', shown ? 'opacity-100 blur-0' : 'opacity-0 blur-sm')}
        />
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>
      <figcaption className="border-t border-line-2 px-5 pt-4 pb-5">
        <p className="display-md text-[1.45rem] leading-tight text-paper">{profile.name}</p>
        <p className="mt-1 text-[0.95rem] text-muted">{p.role}</p>
        <p className="slate mt-3 flex items-center gap-2 !text-[10.5px] text-faint">
          <span className="pulse-dot h-1.5 w-1.5 shrink-0 rounded-full bg-proof text-proof" aria-hidden />
          {p.location}
        </p>
      </figcaption>
    </figure>
  );
}
