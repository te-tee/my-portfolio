'use client';

/**
 * Mini Umbra: top-down cath lab. The same three rules as Umbra's dose():
 *  1. tube side is up to ~10× hotter and the lobe follows the C-arm (LAO/RAO)
 *  2. inverse square beyond ~1 m; cine ≫ fluoro
 *  3. shields only work in their shadow (≥80% cut inside, ~0 outside)
 * Relative units only. Teaching illustration, not a dosimeter.
 */
import { useEffect, useRef, useState } from 'react';
import DemoFrame, { DemoButton } from './DemoFrame';
import { useCanvasSize, useFrame, useInView, usePrefersReducedMotion } from '@/lib/hooks';
import { clamp } from '@/lib/utils';
import Icon from '@/components/Icon';
import { alpha, palette, useTheme } from '@/lib/theme';
import { useLang } from '@/lib/i18n';

const ROOM_W = 6; // metres
const ROOM_H = 4;
const SHIELD_LEN = 1.0;
type Mode = 'off' | 'fluoro' | 'cine';
type Arm = 'LAO' | 'RAO';

const SCRIPT: { mode: Mode; arm: Arm; dur: number; call: string; callDe: string }[] = [
  { mode: 'off', arm: 'LAO', dur: 2.5, call: '“Can you stay with me?” Beam off: comfort the patient.', callDe: '„Können Sie bei mir bleiben?“ Strahl aus: den Patienten beruhigen.' },
  { mode: 'fluoro', arm: 'LAO', dur: 3.5, call: '“Fluoro.” Step into the shield’s shadow.', callDe: '„Fluoro.“ Treten Sie in den Schatten des Schildes.' },
  { mode: 'off', arm: 'LAO', dur: 1.5, call: '“Cine in 3…”', callDe: '„Cine in 3…“' },
  { mode: 'cine', arm: 'LAO', dur: 3, call: '“Cine.” 4× the scatter of fluoro.', callDe: '„Cine.“ 4× so viel Streustrahlung wie bei Fluoro.' },
  { mode: 'off', arm: 'RAO', dur: 2, call: '“Going RAO.” The hot lobe swings to your side.', callDe: '„Wir gehen auf RAO.“ Die heiße Seite schwenkt zu Ihnen.' },
  { mode: 'cine', arm: 'RAO', dur: 3.5, call: '“Cine.” Move the shield, or move yourself.', callDe: '„Cine.“ Schild verschieben oder selbst ausweichen.' },
];
const MODE_DE: Record<Mode, string> = { off: 'aus', fluoro: 'Fluoro', cine: 'Cine' };

// segment intersection: does source→p cross the shield segment a–b?
function crosses(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const sx = 0, sy = 0;
  const d1x = px - sx, d1y = py - sy, d2x = bx - ax, d2y = by - ay;
  const den = d1x * d2y - d1y * d2x;
  if (Math.abs(den) < 1e-9) return false;
  const t = ((ax - sx) * d2y - (ay - sy) * d2x) / den;
  const u = ((ax - sx) * d1y - (ay - sy) * d1x) / den;
  return t > 0 && t < 1 && u > 0 && u < 1;
}

/** Relative dose rate at (x, y) metres, patient/scatter source at the origin. y > 0 is the nurse side. */
function dose(x: number, y: number, mode: Mode, arm: Arm, shield: { x: number; y: number }) {
  if (mode === 'off') return 0;
  const r = Math.hypot(x, y);
  const hotDir = arm === 'RAO' ? 1 : -1; // RAO → hot lobe on the nurse's side
  const cos = r > 0 ? (y / r) * hotDir : 0;
  const lobe = 1 + 9 * Math.max(0, cos) ** 2; // up to 10× on the tube side
  const inv = 1 / Math.max(r, 0.45) ** 2;
  const m = mode === 'cine' ? 4 : 1;
  const half = SHIELD_LEN / 2;
  const shadow = crosses(x, y, shield.x - half, shield.y, shield.x + half, shield.y) ? 0.15 : 1;
  return m * lobe * inv * shadow * 0.25;
}

export default function UmbraDemo() {
  const [wrapRef, inView] = useInView<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const heat = useRef<HTMLCanvasElement | null>(null);
  const theme = useTheme();
  const { t, lang } = useLang();
  const de = lang === 'de';

  const [mode, setMode] = useState<Mode>('off');
  const [arm, setArm] = useState<Arm>('LAO');
  const [auto, setAuto] = useState(true);
  const [callIdx, setCallIdx] = useState(0);
  const [nurse, setNurse] = useState({ x: 0.35, y: 0.75 });
  const [shield, setShield] = useState({ x: -0.3, y: 0.9 });
  const [total, setTotal] = useState({ you: 0, bed: 0 });
  const drag = useRef<null | 'nurse' | 'shield'>(null);
  const script = useRef({ i: 0, t: 0 });

  // map metres ↔ pixels
  const view = () => {
    const { w, h } = size;
    const s = Math.min(w / ROOM_W, h / ROOM_H);
    return { s, ox: w / 2, oy: h / 2 };
  };
  const toPx = (x: number, y: number) => {
    const { s, ox, oy } = view();
    return [ox + x * s, oy + y * s] as const;
  };
  const toM = (px: number, py: number) => {
    const { s, ox, oy } = view();
    return { x: (px - ox) / s, y: (py - oy) / s };
  };

  const rate = dose(nurse.x, nurse.y, mode, arm, shield);
  const bedRate = dose(0.3, 0.55, mode, arm, { x: 99, y: 99 });

  useFrame(
    (dt) => {
      if (auto) {
        const sc = script.current;
        sc.t += dt;
        if (sc.t > SCRIPT[sc.i].dur) {
          sc.t = 0;
          sc.i = (sc.i + 1) % SCRIPT.length;
          setMode(SCRIPT[sc.i].mode);
          setArm(SCRIPT[sc.i].arm);
          setCallIdx(sc.i);
        }
      }
      if (mode !== 'off') setTotal((t) => ({ you: t.you + rate * dt, bed: t.bed + bedRate * dt }));
    },
    inView && (!reduced || !auto),
  );

  // Render heat map into a small offscreen canvas, then scale up (cheap, smooth).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !size.w) return;
    const ctx = c.getContext('2d')!;
    const pal = palette();
    const { w, h, dpr } = size;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const GW = 120, GH = 80;
    if (!heat.current) heat.current = document.createElement('canvas');
    const hc = heat.current;
    hc.width = GW;
    hc.height = GH;
    const hctx = hc.getContext('2d')!;
    const img = hctx.createImageData(GW, GH);
    for (let j = 0; j < GH; j++) {
      for (let i = 0; i < GW; i++) {
        const p = toM(((i + 0.5) / GW) * w, ((j + 0.5) / GH) * h);
        const d = dose(p.x, p.y, mode, arm, shield);
        const v = clamp(Math.log10(1 + d * 6) / 1.4, 0, 1);
        // amber → magenta, like Umbra
        const k = (j * GW + i) * 4;
        img.data[k] = 255;
        img.data[k + 1] = Math.round(190 - 150 * v);
        img.data[k + 2] = Math.round(60 + 140 * v);
        img.data[k + 3] = Math.round(v * 200);
      }
    }
    hctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(hc, 0, 0, w, h);

    const { s } = view();
    // floor grid (1 m)
    ctx.strokeStyle = alpha(pal.paper, 0.05);
    for (let gx = -3; gx <= 3; gx++) {
      const [x] = toPx(gx, 0);
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let gy = -2; gy <= 2; gy++) {
      const [, y] = toPx(0, gy);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // shadow edges (white): rays from the source through the shield's ends
    const half = SHIELD_LEN / 2;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = alpha(pal.paper, 0.5);
    for (const ex of [shield.x - half, shield.x + half]) {
      const k = 8 / Math.hypot(ex, shield.y);
      const [ax, ay] = toPx(ex, shield.y);
      const [bx, by] = toPx(ex * k, shield.y * k);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
    ctx.setLineDash([]);

    // table + patient
    const [tx, ty] = toPx(-1.1, -0.3);
    ctx.fillStyle = alpha(pal.paper, 0.10);
    ctx.strokeStyle = alpha(pal.paper, 0.35);
    ctx.beginPath(); ctx.roundRect(tx, ty, 2.2 * s, 0.6 * s, 6); ctx.fill(); ctx.stroke();
    const [cx, cy] = toPx(0, 0);
    ctx.fillStyle = mode === 'off' ? alpha(pal.paper, 0.5) : pal.paper;
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();

    // C-arm tube indicator
    const [ux, uy] = toPx(1.25, arm === 'RAO' ? 0.25 : -0.25);
    ctx.fillStyle = pal.theme === 'light' ? '#b8226a' : '#ff5fb0';
    ctx.font = `600 10px ${pal.mono}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${de ? 'RÖHRE' : 'TUBE'} · ${arm} ${arm === 'RAO' ? '↓' : '↑'}`, ux, uy + 3);
    ctx.textAlign = 'center';

    // doctor (fixed shields) on the far side
    const [dx, dy] = toPx(-0.5, -0.9);
    ctx.fillStyle = alpha(pal.paper, 0.8);
    ctx.beginPath(); ctx.arc(dx, dy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.muted;
    ctx.fillText(de ? 'Kardiologe' : 'cardiologist', dx, dy - 14);

    // shield
    const [s1x, s1y] = toPx(shield.x - half, shield.y);
    const [s2x] = toPx(shield.x + half, shield.y);
    ctx.strokeStyle = pal.paper;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s1x, s1y); ctx.lineTo(s2x, s1y); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = pal.paper;
    ctx.fillText(de ? 'fahrbares Schild ⇕' : 'rolling shield ⇕', (s1x + s2x) / 2, s1y + 18);

    // nurse + dose ring
    const [nx, ny] = toPx(nurse.x, nurse.y);
    const rr = clamp(Math.log10(1 + rate * 6) / 1.4, 0, 1);
    ctx.strokeStyle = `rgb(${Math.round(126 + 129 * rr)},${Math.round(240 - 190 * rr)},${Math.round(180 - 20 * rr)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(nx, ny, 18 + rr * 8, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = pal.paper;
    ctx.beginPath(); ctx.arc(nx, ny, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.ink;
    ctx.fillText(de ? 'Sie' : 'you', nx, ny + 3);
    ctx.textAlign = 'start';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, mode, arm, nurse, shield, rate, theme, de]);

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const m = toM(e.clientX - r.left, e.clientY - r.top);
    const dn = Math.hypot(m.x - nurse.x, m.y - nurse.y);
    const ds = Math.abs(m.y - shield.y) < 0.25 && Math.abs(m.x - shield.x) < SHIELD_LEN / 2 + 0.15;
    drag.current = dn < 0.35 ? 'nurse' : ds ? 'shield' : 'nurse';
    e.currentTarget.setPointerCapture(e.pointerId);
    onMove(e);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const m = toM(e.clientX - r.left, e.clientY - r.top);
    const x = clamp(m.x, -ROOM_W / 2 + 0.2, ROOM_W / 2 - 0.2);
    const y = clamp(m.y, -ROOM_H / 2 + 0.2, ROOM_H / 2 - 0.2);
    // keep things off the table
    const ySafe = Math.abs(y) < 0.4 && Math.abs(x) < 1.2 ? (y < 0 ? -0.4 : 0.4) : y;
    if (drag.current === 'nurse') setNurse({ x, y: ySafe });
    else setShield({ x, y: ySafe });
  };
  const onUp = () => (drag.current = null);

  const manual = (fn: () => void) => {
    setAuto(false);
    fn();
  };
  const dec = (v: number, d: number) => (de ? v.toFixed(d).replace('.', ',') : v.toFixed(d));
  const saved = total.bed > 0.01 ? Math.round((1 - total.you / total.bed) * 100) : null;
  const inShadow = mode !== 'off' && crosses(nurse.x, nurse.y, shield.x - SHIELD_LEN / 2, shield.y, shield.x + SHIELD_LEN / 2, shield.y);

  return (
    <div ref={wrapRef}>
      <DemoFrame
        title={t('Umbra mini · top-down cath lab, relative scatter', 'Umbra-Mini · Herzkatheterlabor von oben, relative Streustrahlung')}
        status={mode === 'off' ? t('beam off', 'Strahl aus') : `${de ? MODE_DE[mode] : mode} · ${inShadow ? t('in shadow', 'im Schatten') : t('exposed', 'exponiert')}`}
        statusTone={mode === 'off' ? 'muted' : inShadow ? 'ok' : 'bad'}
        footer={t(
          'Same three rules as Umbra’s dose(): tube side hotter, inverse square, shields only work in their shadow. Relative units only; a teaching model, not a dosimeter.',
          'Dieselben drei Regeln wie in Umbras dose(): Röhrenseite heißer, Abstandsquadratgesetz, Schilde wirken nur in ihrem Schatten. Nur relative Einheiten; ein Lehrmodell, kein Dosimeter.',
        )}
      >
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px]">
          <div className="relative">
            <canvas
              ref={canvasRef}
              className="block h-[300px] w-full cursor-grab touch-none active:cursor-grabbing md:h-[340px] lg:h-[390px]"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              role="img"
              aria-label={t('Top-down scatter dose map. Drag the nurse and the shield.', 'Streudosis-Karte von oben. Pflegekraft und Schild lassen sich verschieben.')}
            />
            <div className="pointer-events-none absolute inset-x-3 top-3 rounded-lg bg-ink/75 px-3 py-2 text-xs text-paper backdrop-blur">
              <span className="mr-2 font-mono text-[10px] text-accent uppercase">{auto ? t('doctor', 'Arzt') : t('manual', 'manuell')}</span>
              {auto
                ? de
                  ? SCRIPT[callIdx].callDe
                  : SCRIPT[callIdx].call
                : t('You control the beam. Drag the shield’s white bar or yourself.', 'Sie steuern den Strahl. Ziehen Sie den weißen Balken des Schildes oder sich selbst.')}
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-line p-4 md:border-t-0 md:border-l">
            <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">{t('Beam', 'Strahl')}</div>
            <div className="flex flex-wrap gap-2">
              {(['off', 'fluoro', 'cine'] as Mode[]).map((m) => (
                <DemoButton key={m} active={mode === m} tone={m === 'cine' ? 'signal' : 'default'} onClick={() => manual(() => setMode(m))}>
                  {de ? MODE_DE[m] : m}
                </DemoButton>
              ))}
            </div>
            <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">{t('C-arm', 'C-Bogen')}</div>
            <div className="flex gap-2">
              {(['LAO', 'RAO'] as Arm[]).map((a) => (
                <DemoButton key={a} active={arm === a} onClick={() => manual(() => setArm(a))}>
                  {a}
                </DemoButton>
              ))}
              {!auto && (
                <DemoButton tone="proof" onClick={() => setAuto(true)}>
                  <Icon name="play" size={12} /> {t('doctor', 'Arzt')}
                </DemoButton>
              )}
            </div>
            <div className="mt-2 rounded-lg border border-line bg-ink/40 p-3 font-mono text-[11px]">
              <div className="flex justify-between text-faint">
                <span>{t('your dose rate', 'Ihre Dosisrate')}</span>
                <span className="text-paper tabular-nums">{dec(rate, 2)}</span>
              </div>
              <div className="mt-1 flex justify-between text-faint">
                <span>{t('your total', 'Ihre Gesamtdosis')}</span>
                <span className="text-paper tabular-nums">{dec(total.you, 1)}</span>
              </div>
              <div className="mt-1 flex justify-between text-faint">
                <span>{t('at the bed', 'am Patiententisch')}</span>
                <span className="tabular-nums">{dec(total.bed, 1)}</span>
              </div>
              <div className="mt-2 border-t border-line pt-2 text-[12px]">
                {saved === null ? (
                  <span className="text-faint">{t('Debrief appears once the beam is on.', 'Das Debriefing erscheint, sobald der Strahl an ist.')}</span>
                ) : (
                  <span className={saved > 50 ? 'text-proof' : saved > 0 ? 'text-care' : 'text-block'}>
                    {saved > 0 ? `−${saved}${de ? ' %' : '%'}` : `+${-saved}${de ? ' %' : '%'}`} {t('vs. standing at the bed', 'vs. Stehen am Patiententisch')}
                  </span>
                )}
              </div>
            </div>
            <DemoButton onClick={() => setTotal({ you: 0, bed: 0 })}>{t('Reset dose', 'Dosis zurücksetzen')}</DemoButton>
          </div>
        </div>
      </DemoFrame>
    </div>
  );
}
