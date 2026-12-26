/**
 * Generative key art: one poster per episode, drawn from what the project actually does
 * (a log of requests as a city, signals that disagree, a hash chain, a dose field, a ring of signers, scored bids, grid vs random).
 * Deterministic SVG, so server and client render the same poster.
 */
import { mulberry32 } from '@/lib/utils';

const W = 400;
const H = 500;
const COLD = 'rgb(var(--cold))';
const AMBER = 'var(--accent)';
const PAPER = 'var(--paper)';
const r2 = (n: number) => Math.round(n * 100) / 100;

/** A council's log as a city: one tower per subject, one floor per time it was asked. A new request lands on the tallest. */
function Asked() {
  const rnd = mulberry32(11);
  const n = 5, hw = 33, hh = 17, fl = 15;
  const floors = Array.from({ length: n * n }, () => 1 + Math.floor(rnd() ** 2.2 * 6));
  const top = 2 * n + 2; // the subject people keep asking about
  floors[top] = 11;
  return (
    <>
      {floors.map((f, k) => {
        const i = k % n, j = Math.floor(k / n);
        const cx = 200 + (i - j) * hw, cy = 300 + (i + j) * hh;
        const w = hw - 5, d = hh - 2.6, y = cy - f * fl;
        const hot = k === top;
        const col = hot ? AMBER : COLD;
        const roof = (yy: number) => `M${cx} ${r2(yy - d)} L${cx + w} ${r2(yy)} L${cx} ${r2(yy + d)} L${cx - w} ${r2(yy)}Z`;
        return (
          <g key={k} stroke={col} strokeWidth={hot ? 1.5 : 1} strokeLinejoin="round">
            <path d={`M${cx - w} ${r2(y)} L${cx} ${r2(y + d)} L${cx + w} ${r2(y)} V${r2(cy)} L${cx} ${r2(cy + d)} L${cx - w} ${r2(cy)}Z`} fill="var(--ink-2)" />
            <path d={roof(y)} fill={col} fillOpacity={hot ? 0.35 : 0.14} />
            <path
              d={`M${cx} ${r2(y + d)} V${r2(cy + d)} ${Array.from({ length: f - 1 }, (_, q) => `M${cx - w} ${r2(y + (q + 1) * fl)} L${cx} ${r2(y + d + (q + 1) * fl)} L${cx + w} ${r2(y + (q + 1) * fl)}`).join(' ')}`}
              fill="none"
              opacity={hot ? 0.8 : 0.45}
            />
            {hot && <path className="ka-land" d={roof(y - fl)} fill={AMBER} />}
          </g>
        );
      })}
    </>
  );
}

function Telltale() {
  const rnd = mulberry32(7);
  const rows = [120, 200, 280, 360];
  return (
    <>
      {/* conformal band around the expected signal */}
      <path
        d={`M0 ${rows[2] - 22} ${Array.from({ length: 41 }, (_, i) => `L${i * 10} ${r2(rows[2] - 22 + Math.sin(i / 4) * 14)}`).join(' ')} L400 ${rows[2] + 22} ${Array.from({ length: 41 }, (_, i) => `L${400 - i * 10} ${r2(rows[2] + 22 + Math.sin((40 - i) / 4) * 14)}`).join(' ')}Z`}
        fill={COLD}
        opacity=".1"
      />
      {rows.map((y, k) => {
        const pts = Array.from({ length: 81 }, (_, i) => {
          const x = i * 5;
          let v = Math.sin(i / 8 + k * 0.4) * 14 + (rnd() - 0.5) * 6;
          if (k === 2 && i > 46) v = 34; // the lying sensor: flatlines
          return `${i ? 'L' : 'M'}${x} ${r2(y + v)}`;
        });
        return <path key={y} className="ka-draw" pathLength={1} style={{ animationDelay: `${k * 0.12}s` }} d={pts.join(' ')} fill="none" stroke={k === 2 ? AMBER : COLD} strokeWidth={k === 2 ? 2.2 : 1.2} opacity={k === 2 ? 1 : 0.7} />;
      })}
      <line x1="232" x2="232" y1="80" y2="400" stroke={PAPER} strokeDasharray="2 5" opacity=".5" />
      <circle className="ka-pulse" cx="232" cy={rows[2] + 34} r="6" fill="none" stroke={AMBER} strokeWidth="1.5" />
    </>
  );
}

function Flashback() {
  const n = 7;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = 50 + i * 50;
        const y = 250 + Math.sin(i * 1.3) * 60;
        const nx = 50 + (i + 1) * 50;
        const ny = 250 + Math.sin((i + 1) * 1.3) * 60;
        const broken = i === 4;
        return (
          <g key={i}>
            {i < n - 1 && <line x1={x} y1={r2(y)} x2={nx} y2={r2(ny)} stroke={broken ? AMBER : COLD} strokeWidth="1.4" strokeDasharray={broken ? '3 6' : undefined} />}
            <rect className="ka-blink" style={{ animationDelay: `${i * 0.18}s` }} x={x - 11} y={r2(y - 11)} width="22" height="22" rx="3" fill="var(--ink)" stroke={broken ? AMBER : COLD} strokeWidth="1.4" transform="rotate(45)" />
          </g>
        );
      })}
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} x1={30 + i * 26} x2={30 + i * 26} y1="400" y2={i % 4 === 0 ? 384 : 392} stroke={PAPER} opacity=".35" />
      ))}
      <rect className="ka-scan" x="188" y="96" width="2" height="320" fill={PAPER} opacity=".6" />
    </>
  );
}

function Umbra() {
  return (
    <>
      <defs>
        <radialGradient id="ka-dose" cx="38%" cy="60%" r="60%">
          <stop offset="0" stopColor="var(--accent)" stopOpacity=".75" />
          <stop offset=".35" stopColor="var(--accent)" stopOpacity=".18" />
          <stop offset="1" stopColor={COLD} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#ka-dose)" />
      {[40, 80, 130, 190, 260].map((r) => (
        <ellipse key={r} className="ka-ripple" style={{ animationDelay: `${(r / 260) * 1.2}s` }} cx="152" cy="300" rx={r} ry={r * 0.55} fill="none" stroke={COLD} strokeWidth="1" opacity=".55" />
      ))}
      {[
        [300, 410],
        [318, 380],
        [292, 350],
        [312, 320],
      ].map(([x, y], i) => (
        <ellipse key={i} className="ka-step" style={{ animationDelay: `${i * 0.35}s` }} cx={x} cy={y} rx="6" ry="10" fill={PAPER} opacity={0.35 + i * 0.15} />
      ))}
    </>
  );
}

function Elect() {
  const n = 12;
  const cx = 200, cy = 250, R = 130;
  const pts = Array.from({ length: n }, (_, i) => [r2(cx + R * Math.cos((i / n) * Math.PI * 2 - Math.PI / 2)), r2(cy + R * Math.sin((i / n) * Math.PI * 2 - Math.PI / 2))]);
  return (
    <>
      <g className="ka-spin">
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={COLD} opacity=".5" />
      {pts.map(([x, y], i) =>
        pts.slice(i + 1).map(([x2, y2], j) => ((i + j) % 3 === 0 ? <line key={`${i}-${j}`} x1={x} y1={y} x2={x2} y2={y2} stroke={COLD} strokeWidth=".6" opacity=".35" /> : null)),
      )}
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 7 ? 7 : 4.5} fill={i === 7 ? AMBER : 'var(--ink)'} stroke={i === 7 ? AMBER : PAPER} strokeWidth="1.4" />
      ))}
      </g>
      <circle className="ka-pulse" cx={cx} cy={cy} r="20" fill="none" stroke={AMBER} strokeWidth="1.4" strokeDasharray="3 4" />
    </>
  );
}

function Procurement() {
  const rnd = mulberry32(19);
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const y = 110 + i * 50;
        const w = r2(110 + rnd() * 200);
        const top = i === 2;
        return (
          <g key={i}>
            <rect className="ka-grow" style={{ animationDelay: `${i * 0.1}s` }} x="48" y={y} width={w} height="16" rx="2" fill={top ? AMBER : COLD} opacity={top ? 1 : 0.55} />
            <line x1="48" x2={48 + w * 0.8} y1={y + 28} y2={y + 28} stroke={PAPER} opacity=".22" />
          </g>
        );
      })}
      <circle cx="330" cy="390" r="24" fill="none" stroke={PAPER} strokeWidth="1.4" />
      <path className="ka-draw" pathLength={1} style={{ animationDelay: '.7s' }} d="M319 390 l8 8 l15 -17" fill="none" stroke={AMBER} strokeWidth="2.2" />
    </>
  );
}

function Hpo() {
  const rnd = mulberry32(3);
  const grid = Array.from({ length: 16 }, (_, i) => [70 + (i % 4) * 36, 150 + Math.floor(i / 4) * 36]);
  const rand = Array.from({ length: 16 }, () => [r2(230 + rnd() * 130), r2(140 + rnd() * 130)]);
  return (
    <>
      {grid.map(([x, y], i) => (
        <circle key={`g${i}`} cx={x} cy={y} r="4" fill={COLD} opacity=".8" />
      ))}
      {rand.map(([x, y], i) => (
        <circle key={`r${i}`} className="ka-twinkle" style={{ animationDelay: `${(i % 8) * 0.15}s` }} cx={x} cy={y} r="4" fill={AMBER} />
      ))}
      <line x1="50" x2="380" y1="330" y2="330" stroke={PAPER} opacity=".35" />
      {grid.slice(0, 4).map(([x], i) => (
        <line key={`gt${i}`} x1={x} x2={x} y1="322" y2="338" stroke={COLD} strokeWidth="1.6" />
      ))}
      {rand.map(([x], i) => (
        <line key={`rt${i}`} x1={x} x2={x} y1="322" y2="338" stroke={AMBER} strokeWidth="1.2" />
      ))}
      <path d={`M50 420 ${Array.from({ length: 34 }, (_, i) => `L${50 + i * 10} ${r2(420 - Math.exp(-((i - 22) ** 2) / 30) * 50)}`).join(' ')}`} fill="none" stroke={PAPER} opacity=".5" />
    </>
  );
}

const ART: Record<string, () => React.ReactElement> = {
  'asked-and-answered': Asked,
  telltale: Telltale,
  flashback: Flashback,
  umbra: Umbra,
  electsg: Elect,
  procurement: Procurement,
  hpo: Hpo,
};

/**
 * The art animates (signals draw, rings ripple, the ring of signers turns…) while its card is
 * hovered (.group:hover), or always when `play` is set (touch screens in view, the episode header).
 */
export default function KeyArt({ slug, className, play }: { slug: string; className?: string; play?: boolean }) {
  const A = ART[slug];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={`ka ${className ?? ''}`} data-play={play ? '1' : undefined} aria-hidden focusable="false">
      <rect width={W} height={H} fill="var(--ink-2)" />
      {A && <A />}
    </svg>
  );
}
