'use client';

/**
 * Text written in "ink": dim until the lamp passes over it. The text is always in the DOM and
 * readable (contrast ≥ 4.5:1 at rest); the lamp only brightens a copy laid exactly on top.
 */
import { cx } from '@/lib/utils';

export default function Ink({ children, className, as: Tag = 'span' }: { children: React.ReactNode; className?: string; as?: 'span' | 'p' | 'div' }) {
  return (
    <Tag data-ink className={cx('ink', className)}>
      <span className="ink-base">{children}</span>
      <span aria-hidden className="ink-lit">
        {children}
      </span>
    </Tag>
  );
}
