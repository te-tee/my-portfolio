'use client';

/**
 * The little robot that the intro's points condense into. It lives in the bottom-right corner and
 * stays out of the way: it breathes, blinks, looks towards the cursor, now and then takes a few steps
 * out of its corner, and lifts off on small jets while the page scrolls (arms up, feet dangling),
 * landing again with a squash when the scroll settles. Head, antenna, arms and body sit on soft
 * springs, so every move follows through a little instead of snapping.
 *
 * It reacts as each section starts (a hop, a face, a "!!" or "??" above its head), perches beside the
 * motto while that section is on screen (and gets dizzy when the motto breaks), and ends its trip in
 * Contact, landing on the contact card ([data-bot-home]), which takes over and turns its dots into the
 * photo.
 *
 * Moods come from <html data-bot-mood>: dizzy, fix, happy. Hand-offs use <html data-bot>:
 * '' (the intro draws it), 'free' (drawn here), 'home' (the card has it). Same dot template and box
 * as the intro (lib/robot.ts), so every hand-off is seamless.
 */
import { useEffect, useRef } from 'react';
import { BOT_DOTS, EYE_CELLS, GH, GW, botBox, botDotR } from '@/lib/robot';

const M = 30; // margin around the robot inside the canvas, for hops, wobbles, jets and speech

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

const COLORS = {
  dark: { shell: 'rgba(237,240,238,.88)', amber: '255,173,66', mouth: 'rgba(133,199,224,.95)', cheek: 'rgba(255,140,150,.75)', say: '#ffad42', bad: '#ff5a67' },
  light: { shell: 'rgba(38,46,50,.92)', amber: '217,122,0', mouth: 'rgba(24,110,135,.95)', cheek: 'rgba(226,96,120,.8)', say: '#b35f00', bad: '#c42638' },
};

// which part of the rig each dot hangs from
type Role = 'antenna' | 'head' | 'armL' | 'armR' | 'footL' | 'footR' | 'body';
const roleOf = (d: { x: number; y: number; part: number }): Role => {
  const cx = Math.floor(d.x * GW), cy = Math.floor(d.y * GH);
  if (d.part === 6) return 'footL';
  if (d.part === 7) return 'footR';
  if (cy <= 1) return 'antenna';
  if (cy <= 8) return 'head';
  if (cx === 2) return 'armL';
  if (cx === 10) return 'armR';
  return 'body';
};

/** one step of a damped spring, in place: s = [value, velocity] */
const spring = (s: [number, number], target: number, k: number, d: number, dt: number) => {
  s[1] += ((target - s[0]) * k - s[1] * d) * dt;
  s[0] += s[1] * dt;
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rot = (px: number, py: number, ox: number, oy: number, a: number): [number, number] => {
  if (!a) return [px, py];
  const c = Math.cos(a), s = Math.sin(a), dx = px - ox, dy = py - oy;
  return [ox + dx * c - dy * s, oy + dx * s + dy * c];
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
    const body = BOT_DOTS.filter((d) => d.part !== 1).map((d) => ({ ...d, role: roleOf(d) }));

    let x = box.x, y = box.y, vx = 0, vy = 0; // top-left of the robot box, css px
    let ax = 0; // smoothed sideways acceleration, drives the follow-through
    let landed = false;
    let lookX = 0, lookY = 0, mx = -1, my = -1;
    let hop = 0, t = 0, last = performance.now();
    let face: { eyes: keyof typeof EYES; until: number; look: boolean } = { eyes: 'open', until: 0, look: false };
    let say: { text: string; t0: number; until: number } | null = null;
    let raf = 0;
    // a few steps out of the corner now and then
    let walk = 0, walkGoal = 0, walkPause = 4, stepPh = 0, facing = 0, speed = 0, prevX = x;
    // lift-off while the page scrolls
    let lastScroll = window.scrollY, scrollV = 0, fly = 0, flying = false;
    // the rig: [value, velocity]
    const head: [number, number] = [0, 0];
    const ant: [number, number] = [0, 0];
    const armL: [number, number] = [0, 0];
    const armR: [number, number] = [0, 0];
    const squash: [number, number] = [0, 0];
    const lean: [number, number] = [0, 0];
    let sweep: { t0: number; from: DOMRect } | null = null;
    let prevMood = '';
    let prevState = '';

    const react = (id: string) => {
      const r = REACT[id];
      if (!r || reduced) return;
      hop = 0.001;
      squash[1] += 2.2; // a little crouch before the hop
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
      const sr = visible(document.querySelector('[data-bot-seat]'), 0.82, 0.08);
      if (sr) return { x: sr.left + sr.width / 2 - box.w / 2, y: sr.bottom - box.h, kind: 'seat' as const };
      // otherwise its corner, hovering a little higher while it flies
      return { x: box.x + walk - fly * 12 + Math.sin(t * 1.3) * fly * 5, y: box.y - fly * 34 + Math.sin(t * 3.4) * fly * 3, kind: 'idle' as const };
    };

    const dot = (px: number, py: number, r: number, style: string) => {
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const draw = (mood: string, flyK: number) => {
      const col = root.dataset.theme === 'light' ? COLORS.light : COLORS.dark;
      const W = box.w, H = box.h, cw = W / GW, ch = H / GH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W + M * 2, H + M * 2);
      const stepping = Math.min(1, speed / 30) * (1 - flyK);
      const hopY = -Math.sin(Math.min(1, hop) * Math.PI) * 7;
      const dizzy = mood === 'dizzy' ? Math.sin(t * 7) * 0.32 : 0;
      const stepBob = -Math.abs(Math.sin(stepPh)) * 1.2 * stepping;

      // speech above the head
      const text = mood === 'dizzy' ? '#@!' : say && t < say.until ? say.text : '';
      if (text) {
        const k = mood === 'dizzy' ? 1 : Math.min(1, (t - say!.t0) / 0.18);
        const fade = mood === 'dizzy' ? 1 : Math.min(1, (say!.until - t) / 0.35);
        const sc = 0.6 + 0.4 * (1 - (1 - k) ** 3) + (mood === 'dizzy' ? Math.sin(t * 14) * 0.04 : 0);
        ctx.save();
        ctx.translate(M + W / 2 + head[0] * 10, M - 10 + hopY + stepBob - (1 - fade) * 6);
        ctx.scale(sc, sc);
        ctx.globalAlpha = fade;
        ctx.font = `700 ${W < 40 ? 11 : 12}px ${mono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = mood === 'dizzy' ? col.bad : col.say;
        ctx.fillText(text, 0, 0);
        ctx.restore();
      }

      // whole body: lean (and dizzy wobble) about the feet, squash and stretch about the feet
      ctx.translate(M + W / 2, M + H + hopY + stepBob);
      ctx.rotate(lean[0] + dizzy);
      const sq = clamp(squash[0], -0.22, 0.28);
      ctx.scale(1 + sq * 0.55, 1 - sq);
      ctx.translate(-W / 2, -H);

      const r = botDotR(W);
      const glow = 0.65 + 0.35 * Math.sin(t * 3);
      const neckX = W / 2, neckY = 8.9 * ch, antY = 2 * ch;
      const lift = (side: number) => Math.max(0, Math.sin(stepPh + side * Math.PI)) * stepping * ch * 0.55;
      const place = (role: Role, px: number, py: number): [number, number] => {
        if (role === 'antenna') [px, py] = rot(px, py, neckX, antY, ant[0]);
        if (role === 'antenna' || role === 'head') return rot(px, py, neckX, neckY, head[0]);
        if (role === 'armL') return rot(px, py, 3 * cw, 9.1 * ch, armL[0]);
        if (role === 'armR') return rot(px, py, 10 * cw, 9.1 * ch, -armR[0]);
        if (role === 'footL' || role === 'footR') {
          const side = role === 'footL' ? 0 : 1;
          // walking: lift the feet in turn; flying: let them dangle and swing
          const dangle = flyK * ch * 0.45;
          const swing = Math.sin(t * 5.5 + side * 1.7) * flyK * cw * 0.25;
          return [px + swing, py - lift(side) + dangle];
        }
        return [px, py];
      };

      // jets under the feet while flying
      if (flyK > 0.02) {
        for (const fx of [4.5 * cw + cw * 0.5, 7.5 * cw + cw * 0.5]) {
          for (let j = 0; j < 4; j++) {
            const flick = 0.55 + 0.45 * Math.sin(t * 31 + j * 2.1 + fx);
            const a = flyK * (1 - j / 4) * flick;
            dot(fx + Math.sin(t * 23 + j) * 0.6, H + ch * (0.9 + j * 0.62) * (0.7 + flyK * 0.3), r * (1.05 - j * 0.18), `rgba(${col.amber},${a.toFixed(3)})`);
          }
        }
      }

      for (const d of body) {
        const [px, py] = place(d.role, d.x * W, d.y * H);
        if (d.part === 2 || d.part === 4) dot(px, py, r * 1.08, `rgba(${col.amber},${(d.part === 2 ? glow : 0.6 + glow * 0.4).toFixed(3)})`);
        else if (d.part === 3) dot(px, py, r, col.mouth);
        else if (d.part === 5) dot(px, py, r, col.cheek);
        else dot(px, py, r, col.shell);
      }
      // eyes, on the head
      const blink = t % 3.6 < 0.13;
      const reacting = t < face.until;
      const pat =
        mood === 'dizzy'
          ? EYES.dizzy
          : mood === 'fix' || mood === 'happy'
            ? EYES.happy
            : reacting && face.eyes !== 'open'
              ? EYES[face.eyes]
              : flyK > 0.5
                ? EYES.happy
                : blink
                  ? EYES.blink
                  : EYES.open;
      let lx = stepping > 0.3 ? facing * 0.8 : lookX, ly = stepping > 0.3 ? 0 : lookY;
      if (reacting && face.look) {
        // curious: looks around
        lx = Math.sin((t - face.until) * 5) * 0.9;
        ly = -0.2;
      }
      const ox = mood === 'dizzy' ? 0 : lx * cw * 0.45, oy = mood === 'dizzy' ? 0 : ly * ch * 0.35;
      for (const e of eyes)
        pat.forEach((row, j) =>
          [...row].forEach((c2, i) => {
            if (c2 !== '#') return;
            const [px, py] = place('head', e.x * W + (i + 0.5) * cw * 0.5 + ox, e.y * H + (j + 0.5) * ch * 0.5 + oy);
            dot(px, py, r * 1.15, `rgb(${col.amber})`);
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
        fly = 0;
      }
      prevState = state;

      // scroll speed: lift off while the page moves, land when it settles
      const sy = window.scrollY;
      const sv = (sy - lastScroll) / Math.max(dt, 1e-3);
      lastScroll = sy;
      scrollV += (sv - scrollV) * Math.min(1, dt * 6);
      const wantFly = reduced || state !== 'free' ? 0 : clamp((Math.abs(scrollV) - 100) / 700, 0, 1);
      fly += (wantFly - fly) * Math.min(1, dt * (wantFly > fly ? 4.5 : 1.6));
      if (fly > 0.35) flying = true;
      else if (flying && fly < 0.12) {
        flying = false;
        squash[1] += 3.2; // touchdown
      }

      // a few steps out of the corner and back, once the intro is behind
      const far = sy > window.innerHeight * 1.6;
      if (!reduced && state === 'free' && far && fly < 0.1) {
        if (walkPause > 0) walkPause -= dt;
        else if (Math.abs(walkGoal - walk) < 0.5) {
          walkGoal = walkGoal < -1 ? 0 : -(14 + Math.random() * 22);
          walkPause = walkGoal === 0 ? 1.2 + Math.random() * 1.6 : 5 + Math.random() * 6;
        } else walk += Math.sign(walkGoal - walk) * Math.min(Math.abs(walkGoal - walk), 20 * dt);
      }

      const tg = target();
      const flyK = tg.kind === 'idle' ? fly : 0;
      const pvx = vx;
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
          vx = vy = 0;
        } else {
          // a soft spring with a little momentum
          const k = 70, dmp = 12;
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
      if (hop >= 1) {
        hop = 0;
        squash[1] += 2.4; // land
      }
      // eyes follow the cursor
      if (mx >= 0) {
        const cx = x + box.w / 2, cy = y + box.h * 0.35;
        const dx = mx - cx, dy = my - cy, l = Math.hypot(dx, dy) || 1;
        const s = Math.min(1, l / 220);
        lookX += ((dx / l) * s - lookX) * Math.min(1, dt * 8);
        lookY += ((dy / l) * s - lookY) * Math.min(1, dt * 8);
      }

      // the rig: everything trails the body a little and settles on its own
      if (!reduced && dt > 0) {
        ax += ((vx - pvx) / dt - ax) * Math.min(1, dt * 10);
        const stepping = Math.min(1, speed / 30) * (1 - flyK);
        const happy = mood === 'happy' || mood === 'fix' || (t < face.until && face.eyes === 'happy') ? 1 : 0;
        // body leans into the movement
        spring(lean, clamp(vx / 900, -0.18, 0.18) + Math.sin(t * 0.9) * 0.015, 60, 9, dt);
        // head: slow idle sway, a tilt towards where it looks, and it lags behind the body
        spring(head, Math.sin(t * 1.15) * 0.05 + lookX * 0.07 + Math.sin(stepPh * 0.5) * 0.04 * stepping, 55, 6.5, dt);
        head[1] -= ax * 0.00055 * dt * 60;
        // antenna: loose, it wobbles after the head
        spring(ant, -head[0] * 0.5, 40, 2.6, dt);
        ant[1] -= head[1] * 0.9 * dt * 60 * 0.2 + ax * 0.0009 * dt * 60;
        // arms: up while flying or happy, swinging while walking, a small hang otherwise
        const wave = Math.sin(t * 9) * 0.18;
        const up = flyK * (1.15 + wave) + happy * (0.7 + Math.sin(t * 6) * 0.2);
        const swingA = Math.sin(stepPh) * 0.35 * stepping;
        spring(armL, up + swingA + Math.sin(t * 1.7) * 0.04, 70, 6, dt);
        spring(armR, up - swingA + Math.sin(t * 1.7 + 1) * 0.04, 70, 6, dt);
        // squash and stretch: breathing, stretch when rising, settle after impacts
        spring(squash, clamp(vy / 1400, -0.1, 0.1) + Math.sin(t * 2.1) * 0.018, 160, 9, dt);
      }

      const show = root.dataset.bot === 'free';
      c.style.transform = `translate3d(${(x - M).toFixed(2)}px, ${(y - M).toFixed(2)}px, 0)`;
      c.style.opacity = show ? '1' : '0';
      if (show) draw(mood, flyK);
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
      squash[1] += 1.8;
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
