'use client';

/**
 * The little robot that the intro's points condense into. It waits at the bottom of the screen and
 * strolls a few steps left and right, never in the way: it blinks, looks towards the cursor and
 * reacts as each section starts (a hop, a face, a "!!" or "??" above its head). In Journey it walks
 * along the route's progress rail; it perches beside the motto while that section is on screen (and
 * gets dizzy when the motto breaks); and it ends its trip in Contact, landing on the contact card
 * ([data-bot-home]), which takes over and turns its dots into the photo.
 *
 * Moods come from <html data-bot-mood>: dizzy, fix, happy. Hand-offs use <html data-bot>:
 * '' (the intro draws it), 'free' (drawn here), 'home' (the card has it). Same dot template and box
 * as the intro (lib/robot.ts), so every hand-off is seamless.
 */
import { useEffect, useRef } from 'react';
import { BOT_DOTS, EYE_CELLS, GH, GW, botBox, botDotR } from '@/lib/robot';

const M = 30; // margin around the robot inside the canvas, for hops, wobbles and speech
const AMBER = '255,173,66';

// eye patterns on a 4 × 4 dot grid (two cells square)
const EYES: Record<string, string[]> = {
  open: ['.##.', '####', '####', '.##.'],
  blink: ['....', '....', '####', '....'],
  happy: ['.##.', '#..#', '....', '....'],
  wide: ['####', '#..#', '#..#', '####'],
  dizzy: ['#..#', '.##.', '.##.', '#..#'],
};

// how it greets each section
const REACT: Record<string, { say: string; face: keyof typeof EYES; look?: boolean }> = {
  about: { say: 'hi!', face: 'happy' },
  work: { say: '!!', face: 'wide' },
  journey: { say: '?', face: 'open', look: true },
  skills: { say: '<3', face: 'happy' },
  motto: { say: '??', face: 'wide' },
  contact: { say: '!', face: 'wide' },
};

export type BotHome = { x: number; y: number; w: number; h: number };

export default function Companion() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    const mono = getComputedStyle(root).getPropertyValue('--font-geist-mono').trim() || 'ui-monospace';

    let box = botBox(window.innerWidth, window.innerHeight);
    let dpr = 1;
    const size = () => {
      box = botBox(window.innerWidth, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round((box.w + M * 2) * dpr);
      c.height = Math.round((box.h + M * 2) * dpr);
      c.style.width = `${box.w + M * 2}px`;
      c.style.height = `${box.h + M * 2}px`;
    };
    size();

    const eyes = EYE_CELLS.map((e) => ({ x: e.x / GW, y: e.y / GH }));
    const body = BOT_DOTS.filter((d) => d.part !== 1);

    let x = box.x, y = box.y, vx = 0, vy = 0; // top-left of the robot box, css px
    let landed = false;
    let lookX = 0, lookY = 0, mx = -1, my = -1;
    let hop = 0, t = 0, last = performance.now();
    let face: { eyes: keyof typeof EYES; until: number; look: boolean } = { eyes: 'open', until: 0, look: false };
    let say: { text: string; t0: number; until: number } | null = null;
    let raf = 0;
    // strolling: an offset from the waiting spot, a goal, and a pause
    let walk = 0, walkGoal = 0, walkPause = 2, stepPh = 0, facing = 0, speed = 0, prevX = x;
    let sweep: { t0: number; from: DOMRect } | null = null;
    let prevMood = '';
    let prevState = '';

    const react = (id: string) => {
      const r = REACT[id];
      if (!r || reduced) return;
      hop = 0.001;
      face = { eyes: r.face, until: t + 1.6, look: !!r.look };
      say = { text: r.say, t0: t, until: t + 1.8 };
    };

    const visible = (el: Element | null, top: number, bottom: number) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.top < window.innerHeight * top && r.bottom > window.innerHeight * bottom ? r : null;
    };
    const target = () => {
      // contact: the end of the trip
      const home = visible(document.querySelector('[data-bot-home]'), 0.85, 0.2);
      if (home) return { x: home.left + home.width / 2 - box.w / 2, y: home.top + home.height / 2 - box.h / 2, kind: 'home' as const };
      // motto: a perch while it is on screen
      const seat = document.querySelector('[data-bot-seat]');
      const sr = visible(seat, 0.82, 0.08);
      if (sr) return { x: sr.left + sr.width / 2 - box.w / 2, y: sr.bottom - box.h, kind: 'seat' as const };
      // journey: walk along the progress rail, at the head of the route
      const rail = document.querySelector<HTMLElement>('[data-bot-rail]');
      if (rail && rail.parentElement?.dataset.on === '1') {
        const r = rail.getBoundingClientRect();
        if (r.top > 0 && r.top < window.innerHeight) {
          const k = parseFloat(rail.dataset.k || '0');
          const x = Math.min(r.right - box.w, Math.max(r.left, r.left + r.width * k - box.w / 2));
          return { x, y: r.top - box.h - 1, kind: 'rail' as const };
        }
      }
      return { x: box.x + walk, y: box.y, kind: 'idle' as const };
    };

    const dot = (px: number, py: number, r: number, style: string) => {
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const draw = (mood: string) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, box.w + M * 2, box.h + M * 2);
      const stepping = Math.min(1, speed / 30);
      const bob = reduced ? 0 : Math.sin(t * 2.1) * 0.8 * (1 - stepping) - Math.abs(Math.sin(stepPh)) * 1.4 * stepping;
      const hopY = -Math.sin(Math.min(1, hop) * Math.PI) * 7;
      const rot = mood === 'dizzy' ? Math.sin(t * 7) * 0.32 : 0;

      // speech above the head
      const text = mood === 'dizzy' ? '#@!' : say && t < say.until ? say.text : '';
      if (text) {
        const k = mood === 'dizzy' ? 1 : Math.min(1, (t - say!.t0) / 0.18);
        const fade = mood === 'dizzy' ? 1 : Math.min(1, (say!.until - t) / 0.35);
        const sc = 0.6 + 0.4 * (1 - (1 - k) ** 3) + (mood === 'dizzy' ? Math.sin(t * 14) * 0.04 : 0);
        ctx.save();
        ctx.translate(M + box.w / 2, M - 10 + bob + hopY - (1 - fade) * 6);
        ctx.scale(sc, sc);
        ctx.globalAlpha = fade;
        ctx.font = `700 ${box.w < 40 ? 11 : 12}px ${mono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = mood === 'dizzy' ? '#ff5a67' : `rgb(${AMBER})`;
        ctx.fillText(text, 0, 0);
        ctx.restore();
      }

      ctx.translate(M + box.w / 2, M + box.h / 2 + bob + hopY);
      if (rot) ctx.rotate(rot);
      ctx.translate(-box.w / 2, -box.h / 2);
      const r = botDotR(box.w);
      const glow = 0.65 + 0.35 * Math.sin(t * 3);
      const lift = (side: number) => Math.max(0, Math.sin(stepPh + side * Math.PI)) * stepping * (box.h / GH) * 0.55;
      for (const d of body) {
        const px = d.x * box.w;
        let py = d.y * box.h;
        if (d.part === 6) py -= lift(0) - (stepping ? -bob : 0);
        if (d.part === 7) py -= lift(1) - (stepping ? -bob : 0);
        if (d.part === 2 || d.part === 4) dot(px, py, r * 1.08, `rgba(${AMBER},${(d.part === 2 ? glow : 0.6 + glow * 0.4).toFixed(3)})`);
        else if (d.part === 3) dot(px, py, r, 'rgba(133,199,224,.95)');
        else if (d.part === 5) dot(px, py, r, 'rgba(255,140,150,.75)');
        else dot(px, py, r, 'rgba(237,240,238,.88)');
      }
      // eyes
      const blink = t % 3.6 < 0.13;
      const reacting = t < face.until;
      const pat =
        mood === 'dizzy' ? EYES.dizzy : mood === 'fix' || mood === 'happy' ? EYES.happy : reacting && face.eyes !== 'open' ? EYES[face.eyes] : blink ? EYES.blink : EYES.open;
      const cw = box.w / GW, ch = box.h / GH;
      let lx = stepping > 0.3 ? facing * 0.8 : lookX, ly = stepping > 0.3 ? 0 : lookY;
      if (reacting && face.look) {
        // curious: looks around
        lx = Math.sin((t - face.until) * 5) * 0.9;
        ly = -0.2;
      }
      const ox = mood === 'dizzy' ? 0 : lx * cw * 0.45, oy = mood === 'dizzy' ? 0 : ly * ch * 0.35;
      for (const e of eyes)
        pat.forEach((row, j) =>
          [...row].forEach((ch2, i) => {
            if (ch2 !== '#') return;
            dot(e.x * box.w + (i + 0.5) * cw * 0.5 + ox, e.y * box.h + (j + 0.5) * ch * 0.5 + oy, r * 1.15, `rgb(${AMBER})`);
          }),
        );
    };

    const loop = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const state = root.dataset.bot || '';
      const mood = root.dataset.botMood || '';
      if (mood !== prevMood) {
        if (mood === 'fix') {
          const s = document.querySelector<HTMLElement>('[data-bot-sweep]');
          sweep = s ? { t0: t, from: s.getBoundingClientRect() } : null;
        }
        if (prevMood === 'dizzy' && mood !== 'dizzy') say = { text: '^^', t0: t, until: t + 2.2 };
        prevMood = mood;
      }
      // just let go by the intro: start exactly where it left the robot
      if (state === 'free' && prevState === '') {
        x = box.x;
        y = box.y;
        vx = vy = 0;
        walk = walkGoal = 0;
      }
      prevState = state;

      // stroll a few steps at a time, only once the intro is well behind
      const far = Math.min(1, Math.max(0, (window.scrollY - window.innerHeight * 1.6) / (window.innerHeight * 0.5)));
      const range = Math.min(140, window.innerWidth * 0.14) * far;
      if (!reduced && state === 'free') {
        if (walkPause > 0) walkPause -= dt;
        else if (Math.abs(walkGoal - walk) < 1) {
          walkGoal = (Math.random() * 2 - 1) * range;
          walkPause = 1.6 + Math.random() * 2.8;
        } else walk += Math.sign(walkGoal - walk) * Math.min(Math.abs(walkGoal - walk), 24 * dt);
        walk = Math.max(-range, Math.min(range, walk));
      }
      const tg = target();
      if (state === 'home') {
        // the card has it (and lets it go again); follow the card so we leave from the right spot
        const h = document.querySelector('[data-bot-home]')?.getBoundingClientRect();
        if (h) {
          x = h.left + h.width / 2 - box.w / 2;
          y = h.top + h.height / 2 - box.h / 2;
        }
        vx = vy = 0;
      } else if (state === 'free') {
        let tx = tg.x, ty = tg.y;
        if (sweep && mood === 'fix') {
          // fly along the motto, left to right and back to the perch
          const k = Math.min(1, (t - sweep.t0) / 1.5);
          const r = sweep.from;
          const a = Math.sin(k * Math.PI);
          const sx = r.left + (r.width - box.w) * (k < 0.5 ? k * 2 : 2 - k * 2);
          tx = tx + (sx - tx) * a;
          ty = ty + (r.top + r.height * 0.45 - box.h / 2 - ty) * a;
          landed = false;
        }
        if (reduced || (landed && tg.kind === 'seat' && mood !== 'fix')) {
          // sitting: move exactly with the page
          x = tx;
          y = ty;
        } else {
          // a soft spring with a little momentum
          const k = 90, dmp = 14;
          vx += ((tx - x) * k - vx * dmp) * dt;
          vy += ((ty - y) * k - vy * dmp) * dt;
          x += vx * dt;
          y += vy * dt;
          const near = Math.hypot(tx - x, ty - y) < 1.5 && Math.hypot(vx, vy) < 20;
          landed = tg.kind === 'seat' && near;
          if (tg.kind === 'home' && (near || reduced)) {
            // arrived: the card takes over
            root.dataset.bot = 'home';
            const d: BotHome = { x: tx, y: ty, w: box.w, h: box.h };
            window.dispatchEvent(new CustomEvent('bot:home', { detail: d }));
          }
        }
      }
      // steps follow the actual movement
      const mv = (x - prevX) / Math.max(dt, 1e-3);
      prevX = x;
      speed += (Math.min(80, Math.abs(mv)) - speed) * Math.min(1, dt * 6);
      if (Math.abs(mv) > 4) facing = Math.sign(mv);
      stepPh += dt * Math.min(14, 3 + speed * 0.18);
      if (hop > 0) hop = Math.min(1, hop + dt * 2.6);
      if (hop >= 1) hop = 0;
      // eyes follow the cursor
      if (mx >= 0) {
        const cx = x + box.w / 2, cy = y + box.h * 0.35;
        const dx = mx - cx, dy = my - cy, l = Math.hypot(dx, dy) || 1;
        const s = Math.min(1, l / 220);
        lookX += ((dx / l) * s - lookX) * Math.min(1, dt * 8);
        lookY += ((dy / l) * s - lookY) * Math.min(1, dt * 8);
      }
      const show = root.dataset.bot === 'free';
      c.style.transform = `translate3d(${(x - M).toFixed(2)}px, ${(y - M).toFixed(2)}px, 0)`;
      c.style.opacity = show ? '1' : '0';
      if (show) draw(mood);
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const onResize = () => {
      size();
      landed = false;
    };
    // a reaction as each section starts
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting && root.dataset.bot === 'free') react(e.target.id);
      },
      { rootMargin: '-40% 0px -40% 0px' },
    );
    Object.keys(REACT).forEach((id) => {
      const s = document.getElementById(id);
      if (s) io.observe(s);
    });
    // and a small one at each stop of the journey
    const onStop = () => {
      if (root.dataset.bot !== 'free' || reduced) return;
      hop = 0.001;
      say = { text: '!', t0: t, until: t + 1.2 };
      face = { eyes: 'wide', until: t + 1, look: false };
    };
    window.addEventListener('journey:stop', onStop);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', onResize);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('journey:stop', onStop);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[60] opacity-0" />;
}
