'use client';

import dynamic from 'next/dynamic';
import type { DemoKey } from '@/content/projects';

const Loading = () => <div className="h-[340px] animate-pulse rounded-2xl border border-line bg-ink-2" aria-hidden />;

// Each demo is its own chunk; client-only because they use canvas, WebCrypto and animation frames.
const demos: Record<DemoKey, React.ComponentType> = {
  'asked-and-answered': dynamic(() => import('./AskedDemo'), { ssr: false, loading: Loading }),
  telltale: dynamic(() => import('./TelltaleDemo'), { ssr: false, loading: Loading }),
  flashback: dynamic(() => import('./FlashbackDemo'), { ssr: false, loading: Loading }),
  umbra: dynamic(() => import('./UmbraDemo'), { ssr: false, loading: Loading }),
  electsg: dynamic(() => import('./ElectDemo'), { ssr: false, loading: Loading }),
  procurement: dynamic(() => import('./ProcurementDemo'), { ssr: false, loading: Loading }),
  hpo: dynamic(() => import('./HpoDemo'), { ssr: false, loading: Loading }),
};

export default function Demo({ name }: { name: DemoKey }) {
  const C = demos[name];
  return <C />;
}
