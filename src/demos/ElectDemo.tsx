'use client';

/**
 * Mini ElectSG: linkable ring signatures, visualised.
 * The verifier learns "one of these 8 signed" and a key image I = x·Hp(P).
 * Same signer → same key image → second ballot rejected, still without learning who.
 * Key images here are SHA-256 stand-ins (illustration); the real system implements RingCT in C++.
 */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import DemoFrame, { DemoButton } from './DemoFrame';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { cx, mulberry32 } from '@/lib/utils';
import Icon from '@/components/Icon';
import { alpha, usePalette } from '@/lib/theme';

const N = 8;
type Ballot = { id: number; choice: 'A' | 'B'; image: string; ok: boolean; note: string };

async function sha(s: string) {
  if (!globalThis.crypto?.subtle) {
    // tiny fallback, fine for a visual
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return (h >>> 0).toString(16).padStart(8, '0').repeat(8);
  }
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
}

export default function ElectDemo() {
  const pal = usePalette();
  const reduced = usePrefersReducedMotion();
  const [keys] = useState(() => {
    const rand = mulberry32(1718);
    return Array.from({ length: N }, (_, i) => ({ pub: `P${i + 1}`, secret: `x${i}-${Math.floor(rand() * 1e9)}` }));
  });
  const [me, setMe] = useState(4);
  const [hop, setHop] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [ballots, setBallots] = useState<Ballot[]>([]);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [pubHex, setPubHex] = useState<string[]>([]);

  useEffect(() => {
    Promise.all(keys.map((k) => sha('pub:' + k.secret))).then((h) => setPubHex(h.map((x) => x.slice(0, 6))));
  }, [keys]);

  const sign = async (choice: 'A' | 'B') => {
    if (busy) return;
    setBusy(true);
    // the signing equations chain around the ring and must close where they started
    if (!reduced) {
      for (let i = 0; i <= N; i++) {
        setHop((me + i) % N);
        await new Promise((r) => setTimeout(r, 130));
      }
    }
    setHop(-1);
    const image = (await sha('keyimage:' + keys[me].secret)).slice(0, 12);
    const dup = seen.has(image);
    const ballot: Ballot = {
      id: ballots.length + 1,
      choice,
      image,
      ok: !dup,
      note: dup ? 'Linked: key image already used. Rejected. Signer still unknown.' : 'Valid ring signature: signed by 1 of 8. Signer unknown.',
    };
    setBallots((b) => [ballot, ...b].slice(0, 6));
    if (!dup) setSeen((s) => new Set(s).add(image));
    setBusy(false);
  };

  const switchVoter = () => setMe((m) => (m + 3) % N);
  const reset = () => {
    setBallots([]);
    setSeen(new Set());
  };

  const tally = ballots.filter((b) => b.ok).reduce((t, b) => ({ ...t, [b.choice]: t[b.choice] + 1 }), { A: 0, B: 0 });
  const last = ballots[0];
  const R = 92, C = 120;
  const pos = (i: number) => {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    return [C + R * Math.cos(a), C + R * Math.sin(a)] as const;
  };

  return (
    <DemoFrame
      title="ElectSG mini · linkable ring signature"
      status={last ? (last.ok ? 'accepted · anonymous' : 'double vote blocked') : 'ring of 8 eligible voters'}
      statusTone={last ? (last.ok ? 'ok' : 'bad') : 'muted'}
      footer="Illustration: key images are SHA-256 stand-ins for I = x·Hp(P). The capstone implemented RingCT’s linkable ring signatures in C++ from the whitepaper, behind gRPC."
    >
      <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-[260px_minmax(0,1fr)]">
        <svg viewBox="0 0 240 240" className="font-mono mx-auto w-full max-w-[260px]" role="img" aria-label="Ring of eight voters">
          <circle cx={C} cy={C} r={R} fill="none" stroke={alpha(pal.paper, 0.1)} />
          {hop >= 0 && (
            <motion.circle cx={C} cy={C} r={R} fill="none" stroke={pal.violet} strokeWidth={2} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: 'linear' }} style={{ rotate: (me / N) * 360 - 90, transformOrigin: 'center' }} />
          )}
          {keys.map((k, i) => {
            const [x, y] = pos(i);
            const isMe = i === me;
            const lit = hop === i;
            return (
              <g key={k.pub}>
                <circle cx={x} cy={y} r={lit ? 17 : 15} fill={lit ? pal.violet : pal.panel} stroke={isMe ? pal.accent : alpha(pal.paper, 0.25)} strokeWidth={isMe ? 2 : 1} style={{ transition: 'all .15s' }} />
                <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fill={lit ? pal.ink : pal.paper}>
                  {k.pub}
                </text>
                <text x={x} y={y + (y > C ? 28 : -21)} textAnchor="middle" fontSize="7.5" fill={pal.faint}>
                  {pubHex[i] ?? '······'}
                </text>
              </g>
            );
          })}
          <text x={C} y={C - 4} textAnchor="middle" fontSize="10" fill={pal.muted}>
            you are
          </text>
          <text x={C} y={C + 12} textAnchor="middle" fontSize="13" fill={pal.accent}>
            {keys[me].pub}
          </text>
        </svg>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <DemoButton tone="proof" onClick={() => sign('A')} disabled={busy}>
              Vote A
            </DemoButton>
            <DemoButton tone="proof" onClick={() => sign('B')} disabled={busy}>
              Vote B
            </DemoButton>
            <DemoButton tone="signal" onClick={() => sign(Math.random() > 0.5 ? 'A' : 'B')} disabled={busy || ballots.length === 0}>
              Try to vote again
            </DemoButton>
            <DemoButton onClick={switchVoter} disabled={busy}>
              Be another voter
            </DemoButton>
            <DemoButton onClick={reset}>Reset</DemoButton>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="rounded-lg border border-line bg-ink/40 p-3">
              <div className="text-faint">tally</div>
              <div className="mt-1 text-lg text-paper">
                A {tally.A} · B {tally.B}
              </div>
            </div>
            <div className="rounded-lg border border-line bg-ink/40 p-3">
              <div className="text-faint">verifier: who signed?</div>
              <div className="mt-2 flex h-6 items-end gap-0.5" aria-label="Every ring member is equally likely: 12.5%">
                {keys.map((k) => (
                  <span key={k.pub} className="w-full rounded-sm bg-violet/60" style={{ height: '50%' }} />
                ))}
              </div>
              <div className="mt-1 text-faint">12.5% each. No idea.</div>
            </div>
          </div>

          <ul className="min-h-[120px] space-y-1.5">
            {ballots.length === 0 && <li className="text-sm text-faint">Cast a ballot. Then try to cast a second one with the same key.</li>}
            <AnimatePresence initial={false}>
              {ballots.map((b) => (
                <motion.li
                  key={b.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cx('rounded-lg border px-3 py-2', b.ok ? 'border-line bg-paper/[0.02]' : 'border-block/40 bg-block/[0.07]')}
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span>
                      Ballot #{b.id} · vote {b.choice}
                    </span>
                    <span className={cx('inline-flex items-center gap-1 font-mono text-[10px] uppercase', b.ok ? 'text-proof' : 'text-block')}><Icon name={b.ok ? 'check' : 'close'} size={12} />{b.ok ? 'counted' : 'rejected'}</span>
                  </div>
                  <div className="font-mono text-[10.5px] leading-snug text-faint">
                    key image {b.image}… · {b.note}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    </DemoFrame>
  );
}
