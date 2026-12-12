'use client';

import { cx } from '@/lib/utils';
import { useLang } from '@/lib/i18n';

export default function DemoFrame({
  title,
  status,
  statusTone = 'muted',
  children,
  footer,
  className,
}: {
  title: string;
  status?: React.ReactNode;
  statusTone?: 'muted' | 'ok' | 'care' | 'bad';
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  const { t } = useLang();
  const tone = {
    muted: 'text-muted border-line-2',
    ok: 'text-proof border-proof/40 bg-proof-soft',
    care: 'text-care border-care/40 bg-care/10',
    bad: 'text-block border-block/40 bg-block/10',
  }[statusTone];
  return (
    <div className={cx('relative overflow-hidden rounded-2xl border border-line-2 bg-ink-2 shadow-[0_30px_80px_-40px_color-mix(in_oklab,var(--paper)_30%,transparent)]', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex gap-1" aria-hidden>
            <span className="h-2 w-2 rounded-full bg-paper/10" />
            <span className="h-2 w-2 rounded-full bg-paper/10" />
            <span className="h-2 w-2 rounded-full bg-paper/10" />
          </span>
          <span className="truncate font-mono text-[10.5px] tracking-[0.14em] text-faint uppercase">
            <span className="text-accent">{t('playable', 'interaktiv')}</span> · {title}
          </span>
        </div>
        {status && (
          <span role="status" aria-live="polite" className={cx('shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] tracking-wide uppercase transition-colors', tone)}>
            {status}
          </span>
        )}
      </div>
      {children}
      {footer && <div className="border-t border-line px-4 py-2.5 font-mono text-[10.5px] leading-relaxed text-faint">{footer}</div>}
    </div>
  );
}

export function DemoButton({
  onClick,
  children,
  active,
  tone = 'default',
  disabled,
}: {
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  tone?: 'default' | 'signal' | 'proof' | 'care';
  disabled?: boolean;
}) {
  const tones = {
    default: active ? 'border-paper/60 bg-paper/10 text-paper' : 'border-line-2 text-muted hover:text-paper hover:border-paper/40',
    // 'signal' = break something: warm warning colour, distinct from the brand accent
    signal: active ? 'border-block bg-block/15 text-block' : 'border-block/40 text-block hover:bg-block/10',
    proof: active ? 'border-proof bg-proof/20 text-proof' : 'border-proof/40 text-proof hover:bg-proof-soft',
    care: active ? 'border-care bg-care/20 text-care' : 'border-care/40 text-care hover:bg-care/10',
  }[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cx(
        'press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0',
        tones,
      )}
    >
      {children}
    </button>
  );
}
