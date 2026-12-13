'use client';

/**
 * The end of the robot's trip. The card's photo slot waits as a faint dot pattern; when the robot
 * lands on it (Companion → 'bot:home'), scrolling on spreads its dots into a dot-matrix portrait and
 * then lets the photo itself come through. Scroll back up and the photo condenses into the robot
 * again, which then walks off from here.
 */
import { useEffect, useRef } from 'react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { profile } from '@/content/site';
import { useZoneTime } from '@/lib/clock';
import { asset } from '@/lib/utils';
import { BOT_DOTS, botBox, botDotR } from '@/lib/robot';

const SRC = '/images/phyo-card.png';
const COLS = 58;

type Dot = { tx: number; ty: number; tr: number; col: [number, number, number]; delay: number; sx: number; sy: number; sr: number; scol: [number, number, number] };

export default function ContactCard() {
  const { t, lang } = useLang();
  const { profile: p } = useContent();
  const time = useZoneTime(profile.timezone, lang);
  const slot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = canvas.current, el = slot.current, im = photo.current;
    if (!c || !el || !im) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    let cells: { u: number; v: number; lum: number; col: [number, number, number] }[] = [];
    let dots: Dot[] = [];
    let W = 0, H = 0, dpr = 1, raf = 0, last = 0;
    let docked = false, md = 0, drawnAt = -1;
    let alive = true;

    const fit = () => {
      const r = el.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      drawnAt = -1;
    };
    const setPhoto = (a: number) => {
      im.style.opacity = a.toFixed(3);
      im.style.filter = a >= 1 ? '' : `blur(${((1 - a) * 6).toFixed(1)}px)`;
      if (glow.current) glow.current.style.opacity = a.toFixed(3);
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
          if (d[k + 3] < 128) continue;
          const lum = (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255;
          cells.push({ u: (i + 0.5) / o.width, v: (j + 0.5) / o.height, lum, col: [d[k], d[k + 1], d[k + 2]] });
        }
      fit();
      if (!docked) drawWait();
    });

    // the waiting slot: the portrait's dots, barely there
    const drawWait = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const cs = W / COLS;
      ctx.fillStyle = root.dataset.theme === 'light' ? 'rgba(13,18,20,.08)' : 'rgba(237,240,238,.09)';
      for (const p of cells) {
        ctx.beginPath();
        ctx.arc(p.u * W, p.v * H, cs * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // the robot's colours, as Companion draws them on each theme
    const BOTCOL: Record<'dark' | 'light', Record<number, [number, number, number]>> = {
      dark: { 0: [237, 240, 238], 1: [255, 173, 66], 2: [255, 173, 66], 3: [133, 199, 224], 4: [255, 173, 66], 5: [255, 140, 150], 6: [237, 240, 238], 7: [237, 240, 238] },
      light: { 0: [38, 46, 50], 1: [217, 122, 0], 2: [217, 122, 0], 3: [24, 110, 135], 4: [217, 122, 0], 5: [226, 96, 120], 6: [38, 46, 50], 7: [38, 46, 50] },
    };
    const build = () => {
      const light = root.dataset.theme === 'light';
      const bc = BOTCOL[light ? 'light' : 'dark'];
      const b = botBox(window.innerWidth, window.innerHeight);
      const ox = W / 2 - b.w / 2, oy = H / 2 - b.h / 2;
      const cs = W / COLS, br = botDotR(b.w);
      const far = Math.hypot(W, H);
      dots = cells.map((p, i) => {
        const s = BOT_DOTS[i % BOT_DOTS.length];
        const tx = p.u * W, ty = p.v * H;
        // dark card: bright shirt → big dots, dark hair and tie → small ones; light card: the reverse,
        // like ink on paper, so the face reads either way
        const ink = light ? 1 - p.lum : p.lum;
        const tr = cs * (0.2 + 0.36 * Math.sqrt(0.15 + ink * 0.85));
        const col = p.col.map((v) => (light ? Math.max(0, v * 0.78 - 8) : Math.min(255, v * 0.85 + 40))) as [number, number, number];
        return { tx, ty, tr, col, delay: (Math.hypot(tx - W / 2, ty - H / 2) / far) * 0.9, sx: ox + s.x * b.w, sy: oy + s.y * b.h, sr: br, scol: bc[s.part] };
      });
    };
    const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const pa = ease((md - 0.82) / 0.18);
      setPhoto(pa);
      if (pa >= 1) return;
      for (const d of dots) {
        const a = ease((md - d.delay * 0.5) / 0.45);
        const x = d.sx + (d.tx - d.sx) * a, y = d.sy + (d.ty - d.sy) * a;
        const r = d.sr + (d.tr - d.sr) * a;
        ctx.fillStyle = `rgba(${Math.round(d.scol[0] + (d.col[0] - d.scol[0]) * a)},${Math.round(d.scol[1] + (d.col[1] - d.scol[1]) * a)},${Math.round(d.scol[2] + (d.col[2] - d.scol[2]) * a)},${(1 - pa).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.2, r), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // scroll decides how far the robot has turned into the photo; the display eases after it
    const targetM = () => {
      const top = el.getBoundingClientRect().top, vh = window.innerHeight;
      return Math.min(1, Math.max(0, (vh * 0.85 - top) / (vh * 0.45)));
    };
    const loop = (now: number) => {
      raf = 0;
      if (!docked) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const mt = targetM();
      md = reduced ? mt : md + (mt - md) * Math.min(1, dt * 4.5);
      if (Math.abs(md - mt) < 0.002) md = mt;
      if (md !== drawnAt) {
        draw();
        drawnAt = md;
      }
      // fully back to the robot, and the card is leaving the screen: let it go
      if (mt === 0 && md < 0.01) {
        docked = false;
        md = 0;
        setPhoto(0);
        drawWait();
        root.dataset.bot = 'free';
        return;
      }
      raf = requestAnimationFrame(loop);
    };

    const onHome = () => {
      if (!cells.length) {
        setPhoto(1);
        return;
      }
      fit();
      build();
      docked = true;
      md = 0;
      last = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('bot:home', onHome);
    const ro = new ResizeObserver(() => {
      fit();
      if (docked) build();
      else drawWait();
    });
    ro.observe(el);
    // a theme switch: recolour the dots
    const mo = new MutationObserver(() => {
      if (docked) {
        build();
        drawnAt = -1;
        if (!raf) {
          last = performance.now();
          raf = requestAnimationFrame(loop);
        }
      } else drawWait();
    });
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    // if the robot never makes it here (it was never released), show the photo anyway
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      window.clearTimeout(timer);
      if (e.isIntersecting) timer = window.setTimeout(() => !docked && root.dataset.bot !== 'free' && setPhoto(1), 2500);
    });
    io.observe(el);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('bot:home', onHome);
      ro.disconnect();
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <figure className="relative w-full overflow-hidden rounded-[28px] border border-line-2 bg-ink/85 backdrop-blur-md">
      <div className="flex items-center justify-between px-5 pt-5">
        <span className="slate text-faint">{t('Contact card', 'Kontaktkarte')}</span>
        <span className="slate text-faint" suppressHydrationWarning>
          {time || 'CET'}
        </span>
      </div>
      <div ref={slot} data-bot-home className="relative mx-auto mt-3 aspect-[600/596] w-[86%]">
        {/* a warm light behind the photo */}
        <div ref={glow} aria-hidden className="absolute inset-x-[8%] top-[18%] bottom-0 rounded-full bg-accent/20 opacity-0 blur-3xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={photo}
          src={asset(SRC)}
          alt={profile.name}
          width={600}
          height={596}
          loading="lazy"
          className="relative h-full w-full object-contain opacity-0"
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
