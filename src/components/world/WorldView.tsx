'use client';

/**
 * The 3D world, first look. A lane in Yangon at golden hour, and the hidden meadow you step into
 * through a painting. three.js loads only on this page, after the portfolio itself has loaded.
 */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import type { Engine, ViewMode } from '@/world/core/engine';

type PlaceId = 'yangon' | 'meadow';
type Status = 'loading' | 'ready' | 'unsupported' | 'error';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

function hasWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

async function buildPlace(id: PlaceId, small: boolean) {
  if (id === 'meadow') return (await import('@/world/meadow')).meadowPlace({ reflect: !small });
  return (await import('@/world/yangon')).yangonPlace();
}

/** Two frames, so the loading screen is on screen before the heavy build blocks the main thread. */
const painted = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

export default function WorldView() {
  const { t } = useLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [place, setPlace] = useState<PlaceId>('yangon');
  const [status, setStatus] = useState<Status>('loading');
  const [loadingFor, setLoadingFor] = useState<PlaceId>('yangon');
  const [mode, setMode] = useState<ViewMode>('diorama');
  const smallRef = useRef(false);

  // start the renderer once
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    (async () => {
      if (!hasWebGL2()) {
        setStatus('unsupported');
        return;
      }
      const [{ Engine }, { loadMyanmarFont }] = await Promise.all([import('@/world/core/engine'), import('@/world/yangon/signs')]);
      await loadMyanmarFont(BASE);
      await painted();
      if (cancelled) return;
      const small = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
      smallRef.current = small;
      const engine = new Engine(canvas, { quality: small ? 'low' : 'high' });
      engineRef.current = engine;
      engine.setPlace(await buildPlace('yangon', small));
      await engine.warm();
      if (cancelled) return engine.dispose();
      engine.start();
      setStatus('ready');
    })().catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const go = async (id: PlaceId) => {
    const engine = engineRef.current;
    if (!engine || id === place) return;
    setLoadingFor(id);
    setStatus('loading');
    await painted();
    // nothing is drawn while the next place builds: the old one is hidden behind the loading screen anyway
    engine.stop();
    try {
      engine.setPlace(await buildPlace(id, smallRef.current));
      await engine.warm();
      engine.start();
      setPlace(id);
      setStatus('ready');
    } catch {
      engine.start();
      setStatus('error');
    }
  };

  const walk = (on: boolean) => engineRef.current?.setWalkForward(on);
  const switchMode = (m: ViewMode) => {
    engineRef.current?.setMode(m);
    setMode(m);
  };
  const ready = status === 'ready';
  const pill = 'slate h-11 rounded-full border border-white/40 bg-black/30 px-4 backdrop-blur hover:border-white';

  return (
    <div className="fixed inset-0 z-[80] bg-black text-white select-none">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" style={{ cursor: 'grab' }} aria-label={t('3D scene', '3D-Szene')} />

      <style>{`
        @keyframes world-bar { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
        @keyframes world-breathe { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
      `}</style>
      <div
        aria-live="polite"
        className={`absolute inset-0 z-10 grid place-items-center transition-opacity duration-700 ${ready ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
        style={{
          background:
            loadingFor === 'meadow'
              ? 'radial-gradient(120% 90% at 50% 100%, #f3c9a0 0%, #9bb8c9 38%, #29434f 100%)'
              : 'radial-gradient(120% 90% at 50% 100%, #d98b4a 0%, #6b3f2c 45%, #120c0a 100%)',
        }}
      >
        <div className="flex max-w-[34ch] flex-col items-center px-6 text-center">
          <p className="slate text-white/70">{status === 'loading' ? t('Building the world', 'Die Welt entsteht') : t('First look', 'Erster Blick')}</p>
          <p className="display-md mt-3 text-[clamp(1.6rem,4vw,2.8rem)] leading-tight drop-shadow">
            {loadingFor === 'meadow' ? t('Stepping into the painting…', 'Ins Bild hinein…') : t('Yangon, golden hour…', 'Yangon, goldene Stunde…')}
          </p>
          {status === 'loading' && (
            <>
              <div className="mt-6 h-[3px] w-56 overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-2/5 rounded-full bg-white/90" style={{ animation: 'world-bar 1.4s ease-in-out infinite' }} />
              </div>
              <p className="slate mt-5 text-white/60" style={{ animation: 'world-breathe 2.4s ease-in-out infinite' }}>
                {loadingFor === 'meadow'
                  ? t('Wind, grass, a pond and a quiet sunset', 'Wind, Gras, ein Teich und ein stiller Sonnenuntergang')
                  : t('Shophouses, tea stalls and the Shwedagon at the end of the street', 'Ladenhäuser, Teestuben und die Shwedagon am Ende der Straße')}
              </p>
            </>
          )}
          {status === 'unsupported' && <p className="slate mt-5 text-white/80">{t('This world needs WebGL 2, which this browser does not offer.', 'Diese Welt braucht WebGL 2, das dieser Browser nicht anbietet.')}</p>}
          {status === 'error' && <p className="slate mt-5 text-white/80">{t('Something went wrong while building the world.', 'Beim Bauen der Welt ist etwas schiefgelaufen.')}</p>}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-5 md:p-7">
        <div>
          <p className="slate text-white/60">{t('First look', 'Erster Blick')}</p>
          <p className="display-md mt-1 text-[clamp(1.2rem,2.4vw,2rem)] drop-shadow">
            {place === 'yangon' ? t('Yangon, golden hour', 'Yangon, goldene Stunde') : t('The meadow behind the painting', 'Die Wiese hinter dem Bild')}
          </p>
        </div>
        <Link href="/" className="slate pointer-events-auto rounded-full border border-white/40 bg-black/30 px-4 py-2 backdrop-blur hover:border-white">
          ← {t('Portfolio', 'Portfolio')}
        </Link>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 md:p-7">
        <div className="pointer-events-auto flex flex-col items-start gap-3">
          <div role="group" aria-label={t('Camera', 'Kamera')} className="flex rounded-full border border-white/40 bg-black/30 p-1 backdrop-blur">
            {(['diorama', 'street'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => switchMode(m)}
                className={`slate h-9 rounded-full px-4 transition-colors ${mode === m ? 'bg-white text-black' : 'text-white/80 hover:text-white'}`}
              >
                {m === 'diorama' ? t('Diorama view', 'Diorama-Ansicht') : t('Street view', 'Straßenansicht')}
              </button>
            ))}
          </div>
          <p className="slate hidden max-w-[44ch] text-white/60 md:block">
            {mode === 'diorama'
              ? t('W A S D or arrows to walk · Q / E to turn the view · Shift to run', 'W A S D oder Pfeile zum Gehen · Q / E dreht die Ansicht · Shift zum Rennen')
              : t('Drag to look around · W A S D to walk · Shift to run', 'Ziehen zum Umsehen · W A S D zum Gehen · Shift zum Rennen')}
          </p>
        </div>
        <div className="pointer-events-auto flex flex-wrap justify-end gap-3">
          {mode === 'diorama' && (
            <>
              <button type="button" aria-label={t('Turn view left', 'Ansicht nach links drehen')} onClick={() => engineRef.current?.rotateView(1)} className={pill}>
                ⟲
              </button>
              <button type="button" aria-label={t('Turn view right', 'Ansicht nach rechts drehen')} onClick={() => engineRef.current?.rotateView(-1)} className={pill}>
                ⟳
              </button>
            </>
          )}
          <button
            type="button"
            onPointerDown={() => walk(true)}
            onPointerUp={() => walk(false)}
            onPointerLeave={() => walk(false)}
            onPointerCancel={() => walk(false)}
            className={`${pill} md:hidden`}
          >
            {t('Hold to walk', 'Halten zum Gehen')}
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => go(place === 'yangon' ? 'meadow' : 'yangon')}
            className="slate h-11 rounded-full bg-white px-5 text-black hover:bg-white/85 disabled:opacity-50"
          >
            {place === 'yangon' ? t('Step into the painting', 'Ins Bild steigen') : t('Back to Yangon', 'Zurück nach Yangon')}
          </button>
        </div>
      </div>
    </div>
  );
}
