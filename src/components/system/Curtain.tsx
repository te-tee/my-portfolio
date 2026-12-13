'use client';

/**
 * Page cuts: letterbox bars close over the page, the route changes behind them, and they open on
 * the new page. Triggered by <CutLink>; instant under reduced motion.
 */
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

let pending: string | null = null;

export function cutTo(router: ReturnType<typeof useRouter>, href: string) {
  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    router.push(href);
    return;
  }
  pending = href;
  root.classList.add('cut');
  window.setTimeout(() => {
    router.push(href);
    // safety: never leave the bars closed
    window.setTimeout(() => root.classList.remove('cut'), 1400);
  }, 620);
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

export default function Curtain() {
  const path = usePathname();
  useEffect(() => {
    if (!pending) return;
    const hash = new URL(pending, location.href).hash.slice(1);
    pending = null;
    const target = hash ? document.getElementById(hash) : null;
    const top = target ? target.getBoundingClientRect().top + window.scrollY : 0;
    window.__lenis?.scrollTo(top, { immediate: true, force: true });
    window.scrollTo(0, top);
    const id = window.setTimeout(() => document.documentElement.classList.remove('cut'), 120);
    return () => window.clearTimeout(id);
  }, [path]);
  return (
    <>
      <div aria-hidden className="curtain-bar curtain-top" />
      <div aria-hidden className="curtain-bar curtain-bottom" />
    </>
  );
}
