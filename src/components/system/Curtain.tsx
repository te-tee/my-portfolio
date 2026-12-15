'use client';

/**
 * Page cuts: the shutter (lib/shutter.ts) closes over the page with the name of where you are, rolls
 * over to the name of where you are going, the route changes behind the bars, and they open on the new
 * page. Going into the 3D world, the bars stay shut until the world has been built. Triggered by
 * <CutLink> and by any internal link (see below); instant under reduced motion.
 */
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { atMost, labelFor, shutter, WORLD } from '@/lib/shutter';

let pending: string | null = null;
let arrived: (() => void) | null = null;

export function cutTo(router: ReturnType<typeof useRouter>, href: string) {
  const url = new URL(href, location.href);
  const toWorld = /\/world\/?$/.test(url.pathname);
  const de = document.documentElement.lang === 'de';
  pending = href;
  const here = new Promise<void>((r) => (arrived = r));
  // the world tells the page when its first place is built (components/world/WorldView.tsx)
  const built = toWorld ? new Promise<void>((r) => window.addEventListener('world:ready', () => r(), { once: true })) : null;
  void shutter({
    from: labelFor(location.pathname),
    to: labelFor(url.pathname),
    meta: toWorld ? (de ? WORLD.de : WORLD.en) : 'Phyo Wai Lin · Portfolio',
    mid: () => router.push(href),
    until: atMost(built ? Promise.all([here, built]).then(() => {}) : here, toWorld ? 20000 : 4000),
  });
}

export function CutLink({ href, children, ...rest }: { href: string; children: React.ReactNode } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const router = useRouter();
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        const url = new URL(href, location.href);
        if (url.pathname === location.pathname) return;
        e.preventDefault();
        cutTo(router, href);
      }}
    >
      {children}
    </Link>
  );
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const strip = (p: string) => (BASE && p.startsWith(BASE) ? p.slice(BASE.length) || '/' : p).replace(/(.)\/$/, '$1');

export default function Curtain() {
  const path = usePathname();
  const router = useRouter();

  // Every internal link that leaves the current page goes through the shutter, whatever
  // component rendered it (nav, footer, skills, the 404 page…).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (/\.(pdf|png|jpe?g|svg|txt|xml)$/i.test(url.pathname)) return;
      const to = strip(url.pathname);
      if (to === strip(location.pathname)) return; // same page: the smooth-anchor handler takes it
      e.preventDefault();
      e.stopPropagation();
      cutTo(router, to + url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);

  useEffect(() => {
    if (!pending) return;
    const hash = new URL(pending, location.href).hash.slice(1);
    pending = null;
    const target = hash ? document.getElementById(hash) : null;
    const top = target ? target.getBoundingClientRect().top + window.scrollY : 0;
    window.__lenis?.scrollTo(top, { immediate: true, force: true });
    window.scrollTo(0, top);
    // one more frame so the new page has painted before the bars open
    const done = arrived;
    arrived = null;
    window.setTimeout(() => done?.(), 120);
  }, [path]);
  return (
    <>
      <div aria-hidden className="curtain-bar curtain-top" />
      <div aria-hidden className="curtain-bar curtain-bottom" />
    </>
  );
}
