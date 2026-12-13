'use client';

/**
 * The page as one night: a tiny sky arc where the moon sets and the sun rises as you read,
 * with the hour of the night (19:00 at the top of the page, 06:30 at the end). Decorative.
 */
import { clockAt, hhmm, useNight } from '@/lib/night';
import { useMounted } from '@/lib/hooks';

export default function NightClock() {
  const p = useNight();
  const mounted = useMounted();
  const k = mounted ? p : 0;
  // moon travels the arc left → right and dips below; the sun appears at the end
  const ang = Math.PI * (1 - k);
  const mx = 30 + Math.cos(ang) * 22, my = 22 - Math.sin(ang) * 14;
  const sun = Math.max(0, (k - 0.85) / 0.15);
  return (
    <span aria-hidden className="flex items-center gap-2 rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted">
      <svg width="60" height="24" viewBox="0 0 60 24" className="overflow-visible">
        <path d="M6 22 A24 16 0 0 1 54 22" fill="none" stroke="var(--line-2)" strokeDasharray="1.5 3" />
        <line x1="2" y1="22.5" x2="58" y2="22.5" stroke="var(--line-2)" />
        <circle cx={mx} cy={my} r="3.2" fill="#dfe6ff" opacity={1 - sun} />
        <circle cx={mx + 1.6} cy={my - 1} r="2.6" fill="var(--ink)" opacity={1 - sun} />
        <circle cx="30" cy={22 - sun * 6} r={3 + sun * 1.5} fill="#ffb65c" opacity={sun} />
      </svg>
      <span className="tabular-nums text-paper/80">{hhmm(clockAt(k))}</span>
    </span>
  );
}
