'use client';

/**
 * The traveller: the hero's learner keeps descending through the whole page.
 * It emerges as the hero terrain fades, rolls down the page margins, crosses over at section
 * breaks, and lands on the contact badge's strap ("converged") with a bounce and a ripple.
 *
 * Route: waypoints anchored to section positions (document coords). The ball's target is the point
 * on the route at the reading line (55% down the viewport); x between waypoints is eased with
 * smootherstep, so the route is monotonic in y. A spring chases the target, so it lags and swings
 * like something rolling, not something glued to the scrollbar.
 * One fixed canvas, pointer-events none, paused when the tab is hidden; off under reduced motion.
 */
import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { alpha, palette } from '@/lib/theme';
import { descent } from '@/lib/descent';

type Waypoint = { y: number; x: number };
const READ = 0.55; // reading line, fraction of viewport height

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Route through the page, rebuilt on every layout change. x is a fraction of viewport width. */
function buildRoute(vw: number, vh: number): { pts: Waypoint[]; land: Waypoint | null } {
  const doc = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY };
  };
  const narrow = vw < 768;
  const L = narrow ? 0.045 : 0.03, R = narrow ? 0.955 : 0.97;
  const pts: Waypoint[] = [];
  const add = (y: number | null | undefined, fx: number) => y != null && pts.push({ y, x: fx * vw });

  const hero = doc('top'), man = doc('manifesto'), work = doc('work'), jour = doc('journey'), tool = doc('toolbox'), contact = doc('contact');
  // leaves the terrain's main valley as the hero scrolls away
  add(hero && hero.top + vh * 1.05, narrow ? 0.7 : 0.66);
  add(man && man.top + vh * 0.4, R);
  add(man && man.bottom - vh * 0.6, R);
  add(work && work.top + vh * 0.15, L);
  add(work && work.bottom - vh * 0.4, L);
  add(jour && jour.top + vh * 0.2, R);
  add(jour && jour.bottom - vh * 0.5, R);
  add(tool && tool.top + vh * 0.25, L);
  add(tool && tool.bottom - vh * 0.1, L);

  // landing point: the top of the contact badge's strap
  let land: Waypoint | null = null;
  const anchor = document.querySelector<HTMLElement>('[data-descent-land]');
  if (anchor) {
    const r = anchor.getBoundingClientRect();
    land = { x: r.left + r.width / 2, y: r.top + window.scrollY + 8 }; // the strap pivot: the badge swings around the ball
    if (contact) add(contact.top + vh * 0.15, land.x / vw > 0.5 ? R : L);
    pts.push(land);
  }
  pts.sort((a, b) => a.y - b.y);
  return { pts, land };
}

function routeX(pts: Waypoint[], y: number) {
  if (y <= pts[0].y) return pts[0].x;
  for (let i = 1; i < pts.length; i++) {
    if (y <= pts[i].y) {
      const a = pts[i - 1], b = pts[i];
      return a.x + (b.x - a.x) * smoother((y - a.y) / (b.y - a.y || 1));
    }
  }
  return pts[pts.length - 1].x;
}

export default function Traveller() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduced) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let vw = 0, vh = 0, raf = 0, last = performance.now();
    let route = buildRoute(window.innerWidth, window.innerHeight);
    // ball state in document coords
    const ball = { x: 0, y: 0, vx: 0, vy: 0, on: false, alpha: 0, landed: false };
    const trail: [number, number][] = [];
    const ripples: { x: number; y: number; t: number }[] = [];
    let t = 0;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      route = buildRoute(vw, vh);
    };
    resize();
    // sections change height as they mount, pin and measure; rebuild the route when the page does
    const ro = new ResizeObserver(() => (route = buildRoute(vw, vh)));
    ro.observe(document.body);
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden || !route.pts.length) return;
      t += dt;
      const sy = window.scrollY;
      const pts = route.pts;
      const start = pts[0], end = pts[pts.length - 1];

      // target: the route at the reading line, held at the ends
      // once the badge is on screen, head straight for it instead of waiting for the reading line
      const homing = route.land && sy + vh * 0.82 >= end.y;
      const ty = homing ? end.y : Math.min(end.y, Math.max(start.y, sy + vh * READ));
      const tx = routeX(pts, ty);
      const visible = sy + vh * READ > start.y - vh * 0.05;

      if (!ball.on) {
        // first appearance: start where the terrain's valley was
        ball.x = start.x;
        ball.y = start.y;
        ball.on = true;
      }
      // spring toward the target (slightly underdamped: it rolls and settles)
      const k = 26, c = 8.5;
      ball.vx += ((tx - ball.x) * k - ball.vx * c) * dt;
      ball.vy += ((ty - ball.y) * k - ball.vy * c) * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.alpha += ((visible ? 1 : 0) - ball.alpha) * Math.min(1, dt * 4);

      // landing: reached the strap and nearly still → ripple once, tell the page
      const atEnd = route.land && ty >= end.y - 1;
      const still = Math.hypot(ball.vx, ball.vy) < 25 && Math.hypot(ball.x - end.x, ball.y - end.y) < 6;
      if (atEnd && still && !ball.landed) {
        ball.landed = true;
        ripples.push({ x: ball.x, y: ball.y, t });
        window.dispatchEvent(new CustomEvent('descent:landed'));
      } else if (!atEnd && ball.landed) {
        ball.landed = false;
        window.dispatchEvent(new CustomEvent('descent:lifted'));
      }

      // publish for the altimeter
      descent.progress = Math.min(1, Math.max(0, (ball.y - start.y) / (end.y - start.y || 1)));
      descent.visible = ball.alpha;
      descent.landed = ball.landed;

      trail.push([ball.x, ball.y]);
      if (trail.length > 64) trail.shift();

      // ---- draw (viewport coords) ----
      ctx.clearRect(0, 0, vw, vh);
      if (ball.alpha < 0.01) return;
      const pal = palette();
      const a = ball.alpha;

      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      for (let i = 1; i < trail.length; i++) {
        ctx.strokeStyle = alpha(pal.accent, (i / trail.length) ** 1.5 * 0.75 * a);
        ctx.beginPath();
        ctx.moveTo(trail[i - 1][0], trail[i - 1][1] - sy);
        ctx.lineTo(trail[i][0], trail[i][1] - sy);
        ctx.stroke();
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const age = t - ripples[i].t;
        if (age > 1.4) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = alpha(pal.accent, (1 - age / 1.4) ** 2 * 0.8 * a);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ripples[i].x, ripples[i].y - sy, 6 + age * 46, 0, Math.PI * 2);
        ctx.stroke();
      }
      const x = ball.x, y = ball.y - sy;
      const pulse = 1 + 0.22 * Math.sin(t * 4);
      ctx.fillStyle = alpha(pal.accent, 0.16 * a);
      ctx.beginPath();
      ctx.arc(x, y, 15 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = alpha(pal.accent, a);
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = alpha(pal.ink, a);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40 h-full w-full" />;
}
