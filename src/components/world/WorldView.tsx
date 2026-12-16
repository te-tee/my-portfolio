'use client';

/**
 * The 3D world, first look. A street in Yangon at golden hour with my room hidden in it (a quest:
 * find the teak door), the meadow you step into through the painting on my wall, and Hildesheim's
 * Christmas market behind the laptop on my desk. three.js loads only on this page, after the
 * portfolio itself has loaded.
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type * as THREE from 'three';
import { useLang } from '@/lib/i18n';
import type { Engine, MapShot, ViewMode } from '@/world/core/engine';
import type { YangonHome } from '@/world/yangon';
import { onWorldSound, setWorldSound, worldSoundOn } from '@/world/core/audio';
import { stopMusic } from '@/lib/sound';
import ResumePaper from './ResumePaper';
import InfoCard from './InfoCard';
import MiniMap, { type MapMark } from './MiniMap';

type PlaceId = 'yangon' | 'room' | 'meadow' | 'hildesheim';
type From = 'start' | 'home' | 'door' | 'painting' | 'laptop';
type Status = 'loading' | 'ready' | 'unsupported' | 'error';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

function hasWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

async function buildPlace(id: PlaceId, small: boolean, from: From, view: THREE.Texture | null) {
  if (id === 'meadow') return (await import('@/world/meadow')).meadowPlace({ reflect: !small });
  if (id === 'hildesheim') return (await import('@/world/hildesheim')).hildesheimPlace();
  if (id === 'room') return (await import('@/world/room')).roomPlace({ view, from: from === 'painting' || from === 'laptop' ? from : 'door' });
  // the street's people come in a small pack; if it can't load, the street keeps its simple figures
  const [yangon, { loadFolk }] = await Promise.all([import('@/world/yangon'), import('@/world/yangon/folk')]);
  await loadFolk(PEOPLE);
  return yangon.yangonPlace({ from: from === 'home' ? 'home' : undefined });
}

const PEOPLE = `${BASE}/world/people/people.glb`;

const RESUME = `${BASE}/resume/PhyoWaiLin_CV.pdf`;

/** Two frames, so the loading screen is on screen before the heavy build blocks the main thread. */
const painted = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

export default function WorldView() {
  const { t } = useLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [place, setPlace] = useState<PlaceId>('yangon');
  const [status, setStatus] = useState<Status>('loading');
  const [loadingFor, setLoadingFor] = useState<PlaceId>('yangon');
  // eye level first: you arrive standing in the street; the view from above is one tap away
  const [mode, setMode] = useState<ViewMode>('street');
  const [mapShot, setMapShot] = useState<MapShot | null>(null);
  const [door, setDoor] = useState<YangonHome | null>(null);
  const smallRef = useRef(false);
  const [poi, setPoi] = useState<string | null>(null);
  const [found, setFound] = useState(false);
  const [paper, setPaper] = useState(false);
  // the card about something clicked on the street (a topic in content/yangon-info)
  const [info, setInfo] = useState<string | null>(null);
  const sound = useSyncExternalStore(onWorldSound, worldSoundOn, () => false);
  // where Phyo's door is in the street, and the photo of the street from the room's window
  const homeRef = useRef<YangonHome | null>(null);
  const viewRef = useRef<THREE.Texture | null>(null);
  // what a click on a thing in the scene does (kept current as the place changes)
  const pickRef = useRef<(id: string) => void>(() => {});

  // start the renderer once
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    (async () => {
      if (!hasWebGL2()) {
        setStatus('unsupported');
        window.dispatchEvent(new Event('world:ready'));
        return;
      }
      // start fetching the people while the engine and the font load
      void import('@/world/yangon/folk').then((m) => m.loadFolk(PEOPLE));
      const [{ Engine }, { loadMyanmarFont }] = await Promise.all([import('@/world/core/engine'), import('@/world/yangon/signs')]);
      await loadMyanmarFont(BASE);
      await painted();
      if (cancelled) return;
      const small = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
      smallRef.current = small;
      const engine = new Engine(canvas, { quality: small ? 'low' : 'high' });
      engineRef.current = engine;
      engine.onPoi = setPoi;
      engine.onPick = (id) => pickRef.current(id);
      const first = await buildPlace('yangon', small, 'start', null);
      homeRef.current = 'home' in first ? (first.home as YangonHome) : null;
      setDoor(homeRef.current);
      engine.setPlace(first);
      await engine.warm();
      if (cancelled) return engine.dispose();
      setMapShot(engine.captureMap());
      engine.start();
      // lift the loading screen only once the first, slow frames are behind us
      await engine.settled();
      if (cancelled) return;
      setStatus('ready');
      // the site's shutter (lib/shutter.ts) stays shut until this, then opens on the world
      window.dispatchEvent(new Event('world:ready'));
    })().catch(() => {
      window.dispatchEvent(new Event('world:ready'));
      if (!cancelled) setStatus('error');
    });
    return () => {
      cancelled = true;
      setWorldSound(false);
      engineRef.current?.dispose();
      engineRef.current = null;
      void import('@/world/core/engine').then(({ Engine }) => Engine.freeCapture(viewRef.current));
    };
  }, []);

  const go = useCallback(
    async (id: PlaceId, from: From) => {
      const engine = engineRef.current;
      if (!engine || id === place || status !== 'ready') return;
      setLoadingFor(id);
      setInfo(null);
      setStatus('loading');
      await painted();
      try {
        // leaving Yangon for the room: photograph the street from the room's window first
        const home = homeRef.current;
        if (place === 'yangon' && id === 'room' && home) {
          const { VIEW_SHOT } = await import('@/world/room');
          const { Vector3 } = await import('three');
          const eye = new Vector3(home.doorX + 0.9, home.topY + 1.7, home.doorZ);
          const dir = new Vector3(Math.cos(VIEW_SHOT.yaw) * Math.cos(VIEW_SHOT.pitch), Math.sin(VIEW_SHOT.pitch), Math.sin(VIEW_SHOT.yaw) * Math.cos(VIEW_SHOT.pitch));
          const small = smallRef.current;
          const shot = engine.capture(eye, eye.clone().add(dir), VIEW_SHOT.fov, small ? 1024 : 1600, small ? 576 : 900);
          const { Engine } = await import('@/world/core/engine');
          Engine.freeCapture(viewRef.current);
          viewRef.current = shot;
        }
        // nothing is drawn while the next place builds: the old one is hidden behind the loading screen anyway
        engine.stop();
        const next = await buildPlace(id, smallRef.current, from, viewRef.current);
        if ('home' in next) {
          homeRef.current = next.home as YangonHome;
          setDoor(homeRef.current);
        }
        engine.setPlace(next);
        await engine.warm();
        setMapShot(engine.captureMap());
        engine.start();
        setPlace(id);
        if (id === 'room') setFound(true);
        await engine.settled();
        setStatus('ready');
      } catch {
        engine.start();
        setStatus('error');
      }
    },
    [place, status],
  );

  // what the visitor can do where they stand
  type Action = 'enter' | 'painting' | 'street' | 'resume' | 'laptop';
  const action: Action | null =
    place === 'yangon' && poi === 'home' ? 'enter' : place === 'room' && poi === 'painting' ? 'painting' : place === 'room' && poi === 'door' ? 'street' : place === 'room' && poi === 'desk' ? 'resume' : null;
  const actionLabel: Record<Action, string> = {
    enter: t('Enter', 'Eintreten'),
    painting: t('Step into the painting', 'Ins Bild steigen'),
    street: t('Back to the street', 'Zurück auf die Straße'),
    resume: t('Read my résumé', 'Meinen Lebenslauf lesen'),
    laptop: t('Open the laptop', 'Laptop aufklappen'),
  };
  const run = useCallback(
    (a: Action) => {
      if (a === 'enter') void go('room', 'door');
      else if (a === 'painting') void go('meadow', 'start');
      else if (a === 'street') void go('yangon', 'home');
      else if (a === 'laptop') void go('hildesheim', 'start');
      else setPaper(true);
    },
    [go],
  );

  useEffect(() => {
    pickRef.current = (id) => {
      if (id === 'resume') setPaper(true);
      else if (id === 'laptop') run('laptop');
      else if (id.startsWith('info:')) setInfo(id.slice(5));
    };
  }, [run]);

  // while the résumé is up, the keys are its own
  useEffect(() => {
    engineRef.current?.setInputBlocked(paper);
  }, [paper]);
  const closePaper = useCallback(() => setPaper(false), []);
  const closeInfo = useCallback(() => setInfo(null), []);
  const toggleSound = () => {
    const next = !sound;
    // the street, not the piano: one soundtrack at a time
    if (next) stopMusic();
    setWorldSound(next);
  };

  // Enter does the action at hand
  useEffect(() => {
    if (!action || status !== 'ready' || paper) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) run(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [action, status, run, paper]);

  // once found, Phyo's door glows on the map
  const marks = useMemo<MapMark[]>(() => (place === 'yangon' && found && door ? [{ x: door.doorX, z: door.doorZ, color: '#ffb35c' }] : []), [place, found, door]);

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
        className={`absolute inset-0 z-10 grid place-items-center transition-opacity duration-1000 ease-out will-change-[opacity] ${ready ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
        style={{
          background:
            loadingFor === 'meadow'
              ? 'radial-gradient(120% 90% at 50% 100%, #f3c9a0 0%, #9bb8c9 38%, #29434f 100%)'
              : loadingFor === 'room'
                ? 'radial-gradient(120% 90% at 80% 40%, #f2b56e 0%, #7a4622 40%, #1a110b 100%)'
                : loadingFor === 'hildesheim'
                  ? 'radial-gradient(120% 90% at 50% 100%, #f0b060 0%, #3a4a78 42%, #0a1228 100%)'
                  : 'radial-gradient(120% 90% at 50% 100%, #d98b4a 0%, #6b3f2c 45%, #120c0a 100%)',
        }}
      >
        <div className="flex max-w-[34ch] flex-col items-center px-6 text-center">
          <p className="slate text-white/70">{status === 'loading' ? t('Building the world', 'Die Welt entsteht') : t('First look', 'Erster Blick')}</p>
          <p className="display-md mt-3 text-[clamp(1.6rem,4vw,2.8rem)] leading-tight drop-shadow">
            {loadingFor === 'meadow'
              ? t('Stepping into the painting…', 'Ins Bild hinein…')
              : loadingFor === 'room'
                ? t('Up the stairs to my room…', 'Die Treppe hinauf in mein Zimmer…')
                : loadingFor === 'hildesheim'
                  ? t('Hildesheim, a December evening…', 'Hildesheim, ein Dezemberabend…')
                  : t('Yangon, golden hour…', 'Yangon, goldene Stunde…')}
          </p>
          {status === 'loading' && (
            <>
              <div className="mt-6 h-[3px] w-56 overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-2/5 rounded-full bg-white/90" style={{ animation: 'world-bar 1.4s ease-in-out infinite', willChange: 'transform' }} />
              </div>
              <p className="slate mt-5 text-white/60" style={{ animation: 'world-breathe 2.4s ease-in-out infinite', willChange: 'opacity' }}>
                {loadingFor === 'meadow'
                  ? t('Wind, grass, a pond and a quiet sunset', 'Wind, Gras, ein Teich und ein stiller Sonnenuntergang')
                  : loadingFor === 'room'
                    ? t('Teak floors, late sun and a painting on the wall', 'Teakboden, späte Sonne und ein Bild an der Wand')
                    : loadingFor === 'hildesheim'
                      ? t('Snow, half-timbered guild houses and the Christmas market on the Marktplatz', 'Schnee, Fachwerk-Gildehäuser und der Weihnachtsmarkt auf dem Marktplatz')
                      : t('Shophouses, tea stalls and the Shwedagon at the end of the street', 'Ladenhäuser, Teestuben und die Shwedagon am Ende der Straße')}
              </p>
            </>
          )}
          {status === 'unsupported' && <p className="slate mt-5 text-white/80">{t('This world needs WebGL 2, which this browser does not offer.', 'Diese Welt braucht WebGL 2, das dieser Browser nicht anbietet.')}</p>}
          {status === 'error' && <p className="slate mt-5 text-white/80">{t('Something went wrong while building the world.', 'Beim Bauen der Welt ist etwas schiefgelaufen.')}</p>}
        </div>
      </div>

      <div className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-5 transition-opacity duration-300 md:p-7 ${paper ? 'opacity-0' : ''}`}>
        <div>
          <p className="slate text-white/60">{t('First look', 'Erster Blick')}</p>
          <p className="display-md mt-1 text-[clamp(1.2rem,2.4vw,2rem)] drop-shadow">
            {place === 'yangon'
              ? t('Yangon, golden hour', 'Yangon, goldene Stunde')
              : place === 'room'
                ? t('My room', 'Mein Zimmer')
                : place === 'hildesheim'
                  ? t('Hildesheim, the Christmas market', 'Hildesheim, der Weihnachtsmarkt')
                  : t('The meadow behind the painting', 'Die Wiese hinter dem Bild')}
          </p>
          {ready && (
            <p className="slate mt-2 max-w-[38ch] text-white/75 drop-shadow">
              {place === 'yangon'
                ? found
                  ? t('My door is the teak one with the lantern, on the left. Click the food, the stalls, the people or the traffic to learn about them.', 'Meine Tür ist die aus Teak mit der Laterne, links. Klick auf das Essen, die Stände, die Leute oder den Verkehr, um mehr zu erfahren.')
                  : t('My room is somewhere on this street. Look for a teak door with a lantern. Click the food, the stalls, the people or the traffic to learn about them.', 'Mein Zimmer ist irgendwo in dieser Straße. Such nach einer Teaktür mit Laterne. Klick auf das Essen, die Stände, die Leute oder den Verkehr, um mehr zu erfahren.')
                : place === 'room'
                  ? poi === 'desk'
                    ? t('Click the top paper to read my résumé, or the laptop to go to Hildesheim, where I study now.', 'Klick auf das obere Blatt für meinen Lebenslauf oder auf den Laptop, um nach Hildesheim zu gehen, wo ich jetzt studiere.')
                    : t('Walk to the painting, the desk or the door.', 'Geh zum Bild, zum Schreibtisch oder zur Tür.')
                  : place === 'hildesheim'
                    ? t('The Marktplatz, where I live and study now. The town hall is on the east side, the butchers’ guild hall faces it.', 'Der Marktplatz, wo ich jetzt lebe und studiere. Das Rathaus steht auf der Ostseite, ihm gegenüber das Knochenhauer-Amtshaus.')
                    : null}
            </p>
          )}
        </div>
        <Link href="/" className="slate pointer-events-auto rounded-full border border-white/40 bg-black/30 px-4 py-2 backdrop-blur hover:border-white">
          ← {t('Portfolio', 'Portfolio')}
        </Link>
      </div>

      <div className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 transition-opacity duration-300 md:p-7 ${paper ? 'invisible opacity-0' : ''}`}>
        <div className="pointer-events-auto flex flex-col items-start gap-3">
          <MiniMap shot={ready ? mapShot : null} engine={engineRef} marks={marks} hidden={paper} />
          <div role="group" aria-label={t('Camera', 'Kamera')} className="flex rounded-full border border-white/40 bg-black/30 p-1 backdrop-blur">
            {(['street', 'diorama'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => switchMode(m)}
                className={`slate h-9 rounded-full px-4 transition-colors ${mode === m ? 'bg-white text-black' : 'text-white/80 hover:text-white'}`}
              >
                {m === 'diorama' ? t('Diorama view', 'Diorama-Ansicht') : place === 'room' ? t('Eye level', 'Augenhöhe') : t('Street view', 'Straßenansicht')}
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
          {place === 'yangon' && (
            <button type="button" aria-pressed={sound} onClick={toggleSound} className={`${pill} flex items-center gap-2`}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                {sound ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
              </svg>
              {sound ? t('Sound on', 'Ton an') : t('Street sounds', 'Straßengeräusche')}
            </button>
          )}
          {place === 'room' && poi === 'desk' && (
            <button type="button" disabled={!ready} onClick={() => run('laptop')} className={`${pill} disabled:opacity-50`}>
              {actionLabel.laptop}
            </button>
          )}
          {(place === 'meadow' || place === 'hildesheim') && (
            <button
              type="button"
              disabled={!ready}
              onClick={() => go('room', place === 'meadow' ? 'painting' : 'laptop')}
              className="slate h-11 rounded-full bg-white px-5 text-black hover:bg-white/85 disabled:opacity-50"
            >
              {t('Back to my room', 'Zurück in mein Zimmer')}
            </button>
          )}
          {action && (
            <button
              type="button"
              disabled={!ready}
              onClick={() => run(action)}
              className="slate h-11 rounded-full bg-white px-6 text-black shadow-[0_0_30px_rgba(255,190,110,0.55)] hover:bg-white/85 disabled:opacity-50"
            >
              {actionLabel[action]}
            </button>
          )}
        </div>
      </div>

      <InfoCard topic={place === 'yangon' && ready ? info : null} onClose={closeInfo} />
      <ResumePaper open={paper && place === 'room'} onClose={closePaper} pdf={RESUME} />
    </div>
  );
}
