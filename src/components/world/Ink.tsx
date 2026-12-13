'use client';

/**
 * Text written in "ink": dim until the lamp passes over it. The text is always in the DOM and
 * readable (contrast ≥ 4.5:1 at rest); the lamp only brightens a copy laid exactly on top.
 */
import { cx } from '@/lib/utils';

export default function Ink({ children, className, as: Tag = 'span' }: { children: string; className?: string; as?: 'span' | 'p' | 'div' }) {
  // the lit copy is a ::after with content: attr(data-text), so assistive tech and contrast checkers see the text once
  return (
    <Tag data-ink data-text={children} className={cx('ink ink-text', className)}>
      <span className="ink-base">{children}</span>
    </Tag>
  );
}
