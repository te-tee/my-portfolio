'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type HTMLMotionProps } from 'motion/react';
import { asset, clamp, cx, isExternal } from '@/lib/utils';
import Icon, { type IconName } from './Icon';
import { useMounted } from '@/lib/hooks';
import { useLang } from '@/lib/i18n';

/** Small "proof" chip: every claim on the site points to where it can be checked. */
export function Evidence({ source, href, className }: { source: string; href?: string; className?: string }) {
  const { t } = useLang();
  const body = (
    <>
      <Icon name="check" size={11} className="shrink-0" />
      <span>{source}</span>
      {href && <Icon name="external" size={11} className="shrink-0" />}
    </>
  );
  const cls = cx(
    'inline-flex items-center gap-1 rounded-full border border-proof/25 bg-proof-soft px-2 py-0.5 font-mono text-[10px] tracking-wide text-proof uppercase transition-all duration-300',
    href && 'hover:-translate-y-0.5 hover:border-proof/60 hover:bg-proof/20',
    className,
  );
  if (!href) return <span className={cls}>{body}</span>;
  return (
    <a href={asset(href)} target="_blank" rel="noreferrer" className={cls} title={`${t('Evidence', 'Beleg')}: ${source}`}>
      {body}
    </a>
  );
}

export function SmartLink({ href, className, children, ...rest }: { href: string; className?: string; children: React.ReactNode } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  if (isExternal(href) || href.endsWith('.pdf') || href.startsWith('mailto:')) {
    return (
      <a href={asset(href)} target={href.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer" className={className} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} {...rest}>
      {children}
    </Link>
  );
}

/**
 * Gently pulls its child toward the cursor (max a few px) and eases back on leave.
 * Mouse only; the CSS transition supplies the softness.
 */
export function Magnetic({ children, strength = 0.3, max = 6, className }: { children: React.ReactNode; strength?: number; max?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const dx = clamp((e.clientX - (r.left + r.width / 2)) * strength, -max, max);
    const dy = clamp((e.clientY - (r.top + r.height / 2)) * strength, -max, max);
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };
  return (
    <span
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cx('inline-flex transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none', className)}
    >
      {children}
    </span>
  );
}

/**
 * An icon that swaps on hover: the current one flies out in `dir`, a fresh copy flies in behind it.
 * Needs a `group` ancestor (every button and text link here has one).
 */
export function SwapIcon({ name, size = 14, dir = 'right', className }: { name: IconName; size?: number; dir?: 'right' | 'left' | 'down' | 'ne'; className?: string }) {
  return (
    <span aria-hidden className={cx('swap relative inline-grid shrink-0 overflow-hidden', `swap-${dir}`, className)} style={{ width: size, height: size }}>
      <Icon name={name} size={size} className="swap-a col-start-1 row-start-1" />
      <Icon name={name} size={size} className="swap-b col-start-1 row-start-1" />
    </span>
  );
}

/** Track the pointer so the hover fill can grow from (and shrink back to) where the cursor crossed the edge. */
const trackInk = (e: React.PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
};

export function Button({
  href,
  onClick,
  variant = 'ghost',
  children,
  className,
  ...rest
}: {
  href?: string;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'quiet';
  children: React.ReactNode;
  className?: string;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'>) {
  const cls = cx(
    'btn group relative isolate inline-flex items-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-medium select-none',
    variant === 'primary' && 'bg-paper text-ink hover:text-on-accent hover:shadow-[0_12px_32px_-12px_color-mix(in_oklab,var(--accent)_75%,transparent)]',
    variant === 'ghost' && 'border border-line-2 text-paper hover:border-paper/40',
    variant === 'quiet' && 'text-muted hover:text-paper',
    className,
  );
  // Ink: a circle that spreads from the cursor's entry point and retreats to where it left.
  const ink = variant !== 'quiet' && (
    <span
      aria-hidden
      className={cx(
        'ink pointer-events-none absolute top-[var(--y,50%)] left-[var(--x,50%)] -z-10 aspect-square w-[260%] -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full group-hover:scale-100',
        variant === 'primary' ? 'bg-accent' : 'bg-paper/[0.08]',
      )}
    />
  );
  const handlers = { onPointerEnter: trackInk, onPointerLeave: trackInk };
  const inner = href ? (
    <SmartLink href={href} className={cls} {...handlers} {...rest}>
      {ink}
      {children}
    </SmartLink>
  ) : (
    <button type="button" onClick={onClick} className={cls} {...handlers}>
      {ink}
      {children}
    </button>
  );
  return <Magnetic>{inner}</Magnetic>;
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-line-2 bg-paper/5 px-1.5 py-0.5 font-mono text-[10px] text-muted">{children}</kbd>;
}

const EASE = [0.16, 1, 0.3, 1] as const;
const FROM = {
  up: { y: 36 },
  left: { x: -56 },
  right: { x: 56 },
  scale: { scale: 0.94 },
} as const;

/** Enters once when scrolled into view: from below, either side, or growing. */
export function Reveal({ children, delay = 0, from = 'up', className, ...rest }: { delay?: number; from?: keyof typeof FROM } & HTMLMotionProps<'div'>) {
  return (
    <motion.div
      initial={{ opacity: 0, filter: 'blur(6px)', ...FROM[from] }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-12% 0px' }}
      transition={{ duration: 1.35, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Heading whose words rise out of a mask, one after another. Pass plain text; `accent` lists word positions to colour. */
export function MaskText({ text, accent = [], className, as: Tag = 'h2' }: { text: string; accent?: number[]; className?: string; as?: 'h1' | 'h2' | 'h3' | 'p' }) {
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className={cx('inline-block', accent.includes(i) && 'text-accent')}
            initial={{ y: '105%' }}
            whileInView={{ y: '0%' }}
            viewport={{ once: true, margin: '-10% 0px' }}
            transition={{ duration: 1.2, delay: i * 0.06, ease: EASE }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && '\u00a0'}
        </span>
      ))}
    </Tag>
  );
}

/** Scroll-linked: grows from 92% and brightens as it travels into view (used for the demos). */
export function ScrollGrow({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const reduce = useReducedMotion() || !mounted;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 35%'] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.6], [0.25, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [60, 0]);
  return (
    <motion.div ref={ref} style={reduce ? undefined : { scale, opacity, y }} className={cx('origin-top', className)}>
      {children}
    </motion.div>
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cx('rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted', className)}>{children}</span>
  );
}
