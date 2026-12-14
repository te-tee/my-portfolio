'use client';

/**
 * The 3D world, first look. A lane in Yangon at golden hour, and the hidden meadow you step into
 * through a painting. three.js loads only on this page, after the portfolio itself has loaded.
 */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import type { Engine } from '@/world/core/engine';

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

async function buildPlace(id: PlaceId) {
  if (id === 'meadow') return (await import('@/world/meadow')).meadowPlace();
  return (await import('@/world/yangon')).yangonPlace();
}

export default function WorldView() {
  const { t } = useLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [place, setPlace] = useState<PlaceId>('yangon');
  const [status, setStatus] = useState<Status>('loading');

  // start the renderer once
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!hasWebGL2()) {
      setStatus('unsupported');
      return;
    }
    (async () => {
      const [{ Engine }, { loadMyanmarFont }] = await Promise.all([import('@/world/core/engine'), import('@/world/yangon/signs')]);
      await loadMyanmarFont(BASE);
      if (cancelled) return;
      const small = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
      const engine = new Engine(canvas, { quality: small ? 'low' : 'high' });
      engineRef.current = engine;
      engine.setPlace(await buildPlace('yangon'));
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
    setStatus('loading');
    // let the veil paint before the heavy build blocks the main thread
    await new Promise((r) => setTimeout(r, 60));
    try {
      engine.setPlace(await buildPlace(id));
      setPlace(id);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  };

  const walk = (on: boolean) => engineRef.current?.setWalkForward(on);

  return (
    <div className="fixed inset-0 z-[80] bg-black text-white select-none">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" style={{ cursor: 'grab' }} aria-label={t('3D scene', '3D-Szene')} />

      {status !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center bg-black/80 text-center">
          <p className="slate max-w-[36ch] px-6 text-white/80">
            {status === 'loading' && t('Building the world…', 'Die Welt wird gebaut…')}
            {status === 'unsupported' && t('This world needs WebGL 2, which this browser does not offer.', 'Diese Welt braucht WebGL 2, das dieser Browser nicht anbietet.')}
            {status === 'error' && t('Something went wrong while building the world.', 'Beim Bauen der Welt ist etwas schiefgelaufen.')}
          </p>
        </div>
      )}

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
        <p className="slate hidden max-w-[40ch] text-white/60 md:block">
          {t('Drag to look around · W A S D or arrows to walk · Shift to run', 'Ziehen zum Umsehen · W A S D oder Pfeile zum Gehen · Shift zum Rennen')}
        </p>
        <div className="pointer-events-auto flex gap-3">
          <button
            type="button"
            onPointerDown={() => walk(true)}
            onPointerUp={() => walk(false)}
            onPointerLeave={() => walk(false)}
            onPointerCancel={() => walk(false)}
            className="slate h-11 rounded-full border border-white/40 bg-black/30 px-5 backdrop-blur md:hidden"
          >
            {t('Hold to walk', 'Halten zum Gehen')}
          </button>
          <button
            type="button"
            disabled={status !== 'ready'}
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
