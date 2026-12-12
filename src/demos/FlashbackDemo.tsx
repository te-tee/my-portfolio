'use client';

/**
 * Mini Flashback.
 * Time machine: the verdict on change TIX-167 is recomputed with only what the team knew on the chosen day.
 * Ledger: real HMAC-SHA256 (WebCrypto) over a hash chain. Tamper with an entry and the chain breaks.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import DemoFrame, { DemoButton } from './DemoFrame';
import { useFrame, useInView, usePrefersReducedMotion } from '@/lib/hooks';
import { cx } from '@/lib/utils';
import { alpha, usePalette } from '@/lib/theme';
import Icon from '@/components/Icon';

const DAYS = 120;
const SHIP = 112;
const OUTAGE = 114;

type Level = 'must' | 'should';
type Finding = { id: string; from: number; level: Level; title: string; evidence: string };

const FINDINGS: Finding[] = [
  { id: 'broke', from: 30, level: 'should', title: 'Area broke before', evidence: 'INC-41 · double booking in ticketing, caused by release R2' },
  { id: 'runbook', from: 30, level: 'should', title: 'Stale runbook', evidence: 'Ticketing runbook last reviewed day 10, before INC-41' },
  { id: 'lesson', from: 36, level: 'must', title: 'Lesson broken', evidence: 'PM-41 guard `seat_hold_minutes >= 5`; TIX-167 sets `= 3`' },
  { id: 'rollback', from: 100, level: 'should', title: 'No rollback plan', evidence: 'TIX-167 description and subtasks never mention rollback' },
  { id: 'owner', from: 100, level: 'must', title: 'Owner not involved', evidence: 'Area owner is not assignee or watcher (must: area has incident history)' },
  { id: 'fire', from: OUTAGE, level: 'must', title: 'Active fire', evidence: 'INC-72 “Same seat sold to two fans” is open right now' },
];

const RELEASES = [
  { d: 8, label: 'R1' },
  { d: 22, label: 'R2' },
  { d: 55, label: 'R3' },
  { d: 78, label: 'R4' },
  { d: SHIP, label: 'R5 · TIX-167' },
];
const INCIDENTS = [
  { d: 30, label: 'INC-41', cause: 22, h: 0.7 },
  { d: OUTAGE, label: 'INC-72', cause: SHIP, h: 1 },
];
const LESSONS = [{ d: 36, label: 'PM-41' }];

function verdictOf(day: number) {
  const open = FINDINGS.filter((f) => f.from <= day);
  const v = open.some((f) => f.level === 'must') ? 'Blocked' : open.length ? 'Ship with care' : 'Ready';
  return { open, v } as const;
}

export default function FlashbackDemo() {
  const [tab, setTab] = useState<'time' | 'ledger'>('time');
  return (
    <div>
      <div className="mb-3 flex gap-2" role="tablist" aria-label="Flashback demo mode">
        <DemoButton active={tab === 'time'} onClick={() => setTab('time')}>
          <Icon name="rewind" size={13} /> Time machine
        </DemoButton>
        <DemoButton active={tab === 'ledger'} onClick={() => setTab('ledger')}>
          <Icon name="lock" size={13} /> Signed ledger
        </DemoButton>
      </div>
      {tab === 'time' ? <TimeMachine /> : <Ledger />}
    </div>
  );
}

function TimeMachine() {
  const pal = usePalette();
  const [day, setDay] = useState(SHIP - 1);
  const [playing, setPlaying] = useState(false);
  const [ref, inView] = useInView<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const { open, v } = useMemo(() => verdictOf(day), [day]);
  const firstBlocked = FINDINGS.filter((f) => f.level === 'must').reduce((m, f) => Math.min(m, f.from), DAYS);

  useFrame(
    (dt) => {
      const n = Math.min(DAYS, day + dt * 16);
      setDay(n);
      if (n >= DAYS) setPlaying(false);
    },
    playing && inView,
  );

  const play = () => {
    if (reduced) {
      setDay(SHIP - 1);
      return;
    }
    if (day >= DAYS - 1) setDay(0);
    setPlaying((p) => !p);
  };

  const W = 640, H = 120, padX = 16, base = 92;
  const x = (d: number) => padX + (d / DAYS) * (W - padX * 2);
  const tone = v === 'Blocked' ? 'bad' : v === 'Ship with care' ? 'care' : 'ok';
  const dot = v === 'Blocked' ? 'bg-block' : v === 'Ship with care' ? 'bg-care' : 'bg-proof';

  return (
    <div ref={ref}>
      <DemoFrame
        title="Flashback mini · change TIX-167, seat-hold tweak"
        status={`${v} · day ${Math.floor(day)}`}
        statusTone={tone}
        footer="Synthetic story modelled on the real demo data. Rules decide; every finding cites the evidence the team had that day."
      >
        <div className="p-4">
          <svg viewBox={`0 0 ${W} ${H}`} className="font-mono w-full" role="img" aria-label="Project timeline with releases, incidents and lessons">
            <line x1={padX} x2={W - padX} y1={base} y2={base} stroke={alpha(pal.paper, 0.15)} />
            {/* future is fog */}
            <rect x={x(day)} y={0} width={Math.max(0, W - padX - x(day))} height={H} fill={alpha(pal.ink, 0.7)} />
            {INCIDENTS.map((inc) => {
              const known = inc.d <= day;
              const x1 = x(inc.cause), x2 = x(inc.d);
              return (
                <g key={inc.label} opacity={known ? 1 : 0.15}>
                  <path d={`M${x1},${base} Q${(x1 + x2) / 2},${base - 60} ${x2},${base}`} fill="none" stroke={pal.block} strokeDasharray="3 3" strokeWidth={1} />
                  <line x1={x2} x2={x2} y1={base} y2={base - 70 * inc.h} stroke={pal.block} strokeWidth={2} />
                  <text x={x2 + 4} y={base - 70 * inc.h + 8} fill={pal.block} fontSize="10">
                    {inc.label}
                  </text>
                </g>
              );
            })}
            {LESSONS.map((l) => (
              <g key={l.label} opacity={l.d <= day ? 1 : 0.15}>
                <circle cx={x(l.d)} cy={base} r={4} fill={pal.proof} />
                <text x={x(l.d) + 6} y={base + 16} fill={pal.proof} fontSize="10">
                  {l.label} lesson
                </text>
              </g>
            ))}
            {RELEASES.map((r) => (
              <g key={r.label} opacity={r.d <= day ? 0.9 : 0.25}>
                <line x1={x(r.d)} x2={x(r.d)} y1={base - 6} y2={base + 6} stroke={pal.paper} />
                <text x={x(r.d)} y={base + 22} fill={pal.muted} fontSize="9" textAnchor="middle">
                  {r.label}
                </text>
              </g>
            ))}
            <line x1={x(day)} x2={x(day)} y1={6} y2={H - 4} stroke={pal.accent} strokeWidth={1.5} />
            <text x={Math.min(x(day) + 5, W - 70)} y={14} fill={pal.accent} fontSize="10">
              today · d{Math.floor(day)}
            </text>
          </svg>

          <div className="mt-2 flex items-center gap-3">
            <button type="button" onClick={play} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line-2 text-xs hover:bg-paper/5" aria-label={playing ? 'Pause' : 'Play history'}>
              <Icon name={playing ? 'pause' : 'play'} size={13} />
            </button>
            <input
              type="range"
              className="slider w-full"
              min={0}
              max={DAYS}
              step={1}
              value={Math.floor(day)}
              onChange={(e) => {
                setPlaying(false);
                setDay(Number(e.target.value));
              }}
              aria-label="Day in project history"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[200px_minmax(0,1fr)]">
            <div className="rounded-xl border border-line bg-ink/50 p-4">
              <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">Verdict on TIX-167</div>
              <div className="mt-2 flex items-center gap-2 text-xl font-medium">
                <span className={cx('h-2.5 w-2.5 rounded-full', dot)} />
                {v}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                {day < firstBlocked
                  ? 'Drag forward. Watch what the team learns before this change ships on day 112.'
                  : day < OUTAGE
                    ? `Blocked since day ${firstBlocked}: ${SHIP - firstBlocked} days before it shipped, quoting a postmortem the team already wrote.`
                    : 'Day 114: the outage. Flashback had the evidence 78 days earlier.'}
              </p>
            </div>
            <ul className="min-w-0 space-y-1.5" aria-label="Open findings">
              <AnimatePresence initial={false}>
                {open.length === 0 && (
                  <motion.li key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-faint">
                    Nothing known yet. 🟢 Ready.
                  </motion.li>
                )}
                {open.map((f) => (
                  <motion.li
                    key={f.id}
                    layout
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    className="flex items-start gap-3 rounded-lg border border-line bg-paper/[0.02] px-3 py-2"
                  >
                    <span className={cx('mt-0.5 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase', f.level === 'must' ? 'bg-block/15 text-block' : 'bg-care/15 text-care')}>{f.level}</span>
                    <div className="min-w-0">
                      <div className="text-sm text-paper">{f.title}</div>
                      <div className="truncate font-mono text-[10.5px] text-faint">
                        d{f.from} · {f.evidence}
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        </div>
      </DemoFrame>
    </div>
  );
}

/* ---------------- Ledger: real HMAC chain ---------------- */

type Entry = { seq: number; action: string; who: string; reason: string; prev: string; mac: string };
const REASONS = [
  'Owner pinged on Slack, reviewing post-release',
  'Rollback is a feature flag, documented in TIX-170',
  'Runbook review booked for next sprint',
  'Low traffic window, on-call aware',
];
const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const payload = (e: Omit<Entry, 'mac'>) => `${e.seq}|${e.action}|${e.who}|${e.reason}|${e.prev}`;

function Ledger() {
  const keyRef = useRef<CryptoKey | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [valid, setValid] = useState<boolean[]>([]);
  const [tampered, setTampered] = useState<number | null>(null);
  const [supported] = useState(() => !!globalThis.crypto?.subtle);

  const sign = useCallback(async (e: Omit<Entry, 'mac'>) => hex(await crypto.subtle.sign('HMAC', keyRef.current!, enc.encode(payload(e)))), []);

  const append = useCallback(
    async (action: string, who: string, reason: string, list: Entry[]) => {
      const prev = list.length ? list[list.length - 1].mac : '0'.repeat(64);
      const base = { seq: list.length + 1, action, who, reason, prev };
      return [...list, { ...base, mac: await sign(base) }];
    },
    [sign],
  );

  useEffect(() => {
    if (!supported) return;
    (async () => {
      // A fresh secret for this page view: "a key only the app holds".
      keyRef.current = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
      let l: Entry[] = [];
      l = await append('release R4 shipped', 'app', '-', l);
      l = await append('accepted: stale runbook', '@lea', REASONS[2], l);
      l = await append('fix: owner added as reviewer', '@jonas', '-', l);
      setEntries(l);
    })();
  }, [append, supported]);

  // Verify the whole chain whenever it changes.
  useEffect(() => {
    if (!keyRef.current) return;
    let cancelled = false;
    (async () => {
      const out: boolean[] = [];
      let ok = true;
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const expectPrev = i ? entries[i - 1].mac : '0'.repeat(64);
        const macOk = await crypto.subtle.verify('HMAC', keyRef.current!, Uint8Array.from(e.mac.match(/../g)!.map((h) => parseInt(h, 16))), enc.encode(payload(e)));
        ok = ok && macOk && e.prev === expectPrev;
        out.push(ok);
      }
      if (!cancelled) setValid(out);
    })();
    return () => {
      cancelled = true;
    };
  }, [entries]);

  const accept = async () => setEntries(await append('accepted: no rollback plan', '@you', REASONS[(entries.length + 1) % REASONS.length], entries));
  const tamper = () => {
    if (entries.length < 2) return;
    setTampered(1);
    setEntries((l) => l.map((e, i) => (i === 1 ? { ...e, reason: 'Approved by CTO (never happened)', who: '@mallory' } : e)));
  };
  const reset = async () => {
    setTampered(null);
    let l: Entry[] = [];
    l = await append('release R4 shipped', 'app', '-', l);
    l = await append('accepted: stale runbook', '@lea', REASONS[2], l);
    l = await append('fix: owner added as reviewer', '@jonas', '-', l);
    setEntries(l);
  };

  const broken = valid.some((v) => !v);

  if (!supported)
    return (
      <DemoFrame title="Flashback ledger">
        <p className="p-6 text-sm text-muted">This browser has no WebCrypto. Open the page over HTTPS to try the signed ledger.</p>
      </DemoFrame>
    );

  return (
    <DemoFrame
      title="Flashback ledger · HMAC-SHA256 hash chain (real WebCrypto)"
      status={broken ? 'chain broken · forged entry rejected' : 'chain intact'}
      statusTone={broken ? 'bad' : 'ok'}
      footer="Each entry is signed over its content + the previous signature, with a non-extractable key generated in your browser. Edit one and the chain breaks from that point on: forged entries stop counting."
    >
      <div className="p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          <DemoButton tone="proof" onClick={accept}>
            + Accept a risk (with reason)
          </DemoButton>
          <DemoButton tone="signal" onClick={tamper} disabled={tampered !== null}>
            <Icon name="edit" size={13} /> Edit entry #2 behind the app’s back
          </DemoButton>
          <DemoButton onClick={reset}>Reset</DemoButton>
        </div>
        <ol className="space-y-1.5">
          <AnimatePresence initial={false}>
            {entries.map((e, i) => {
              const ok = valid[i] ?? true;
              return (
                <motion.li
                  key={e.seq}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cx('grid grid-cols-[28px_1fr_auto] items-center gap-3 rounded-lg border px-3 py-2 transition-colors', ok ? 'border-line bg-paper/[0.02]' : 'border-block/40 bg-block/[0.07]')}
                >
                  <span className="font-mono text-[11px] text-faint">#{e.seq}</span>
                  <div className="min-w-0">
                    <div className={cx('truncate text-sm', tampered === i ? 'text-block line-through decoration-block/50' : 'text-paper')}>
                      {e.action} <span className="text-faint">· {e.who}</span>
                    </div>
                    <div className="truncate font-mono text-[10.5px] text-faint">
                      {e.reason !== '-' && <>“{e.reason}” · </>}mac {e.mac.slice(0, 16)}… ← prev {e.prev.slice(0, 8)}…
                    </div>
                  </div>
                  <span className={cx('inline-flex items-center gap-1 font-mono text-[10px] uppercase', ok ? 'text-proof' : 'text-block')}><Icon name={ok ? 'check' : 'close'} size={12} />{ok ? 'verified' : 'invalid'}</span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      </div>
    </DemoFrame>
  );
}
