'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { projects } from '@/content/projects';
import { profile } from '@/content/site';
import { asset } from '@/lib/utils';
import { useUI } from './UIProvider';
import Icon from './Icon';
import { toggleTheme } from '@/lib/theme';

type Item = { id: string; group: string; label: string; hint?: string; run: () => void; keywords?: string };

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const ui = useUI();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      onClose();
      router.push(href);
    };
    const ext = (href: string) => () => {
      onClose();
      window.open(asset(href), '_blank', 'noopener');
    };
    return [
      { id: 'recruiter', group: 'Quick', label: '30-second version', hint: 'Everything on one screen', run: () => ui.openRecruiter(), keywords: 'summary tldr recruiter' },
      { id: 'cv', group: 'Quick', label: 'Download CV (PDF)', run: ext(profile.cv), keywords: 'resume' },
      { id: 'theme', group: 'Quick', label: 'Switch light / dark theme', run: () => (onClose(), setTimeout(() => toggleTheme(), 60)), keywords: 'theme dark light mode colour color' },
      { id: 'email', group: 'Quick', label: 'Copy email address', hint: profile.email, run: () => (onClose(), ui.copyEmail()), keywords: 'contact mail' },
      { id: 'work', group: 'Navigate', label: 'Selected work', run: go('/#work') },
      { id: 'journey', group: 'Navigate', label: 'Journey: education & awards', run: go('/#journey'), keywords: 'education awards scholarship' },
      { id: 'toolbox', group: 'Navigate', label: 'Toolbox: skills', run: go('/#toolbox'), keywords: 'skills stack' },
      { id: 'contact', group: 'Navigate', label: 'Contact', run: go('/#contact') },
      ...projects
        .filter((p) => p.featured)
        .map((p) => ({ id: p.slug, group: 'Case studies', label: p.title, hint: p.hook, run: go(`/work/${p.slug}/`), keywords: `${p.stack.join(' ')} ${p.kicker} ${p.summary}` })),
      { id: 'gh', group: 'Elsewhere', label: 'GitHub', hint: 'te-tee', run: ext(profile.github) },
      { id: 'li', group: 'Elsewhere', label: 'LinkedIn', run: ext(profile.linkedin) },
    ];
  }, [onClose, router, ui]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((i) => `${i.label} ${i.hint ?? ''} ${i.keywords ?? ''} ${i.group}`.toLowerCase().includes(s));
  }, [items, q]);

  // Reset the query each time the palette opens (React's "adjust state on prop change" pattern).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQ('');
      setActive(0);
    }
  }

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(filtered.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      filtered[active]?.run();
    }
  };

  let lastGroup = '';
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-start justify-center bg-ink/70 px-4 pt-[14vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-line-2 bg-panel/95 shadow-[0_30px_120px_-20px_rgb(0_0_0/0.8)]"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Icon name="command" size={16} className="shrink-0 text-accent" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                }}
                autoFocus
                onKeyDown={onKey}
                placeholder="Jump to a project, copy email, download CV…"
                className="h-14 w-full bg-transparent text-[15px] text-paper placeholder:text-faint focus:outline-none focus-visible:outline-none"
                aria-label="Search commands"
              />
              <button type="button" onClick={onClose} className="shrink-0 rounded-md border border-line-2 px-2 py-1 font-mono text-[10px] text-muted transition-colors hover:border-paper/40 hover:text-paper" aria-label="Close command palette">ESC</button>
            </div>
            <ul ref={listRef} className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
              {filtered.length === 0 && <li className="px-3 py-8 text-center text-sm text-faint">No match. Try “telltale” or “cv”.</li>}
              {filtered.map((it, idx) => {
                const header = it.group !== lastGroup ? it.group : null;
                lastGroup = it.group;
                return (
                  <li key={it.id} role="option" aria-selected={idx === active}>
                    {header && <div className="px-3 pt-3 pb-1 font-mono text-[10px] tracking-[0.2em] text-faint uppercase">{header}</div>}
                    <button
                      type="button"
                      data-idx={idx}
                      onMouseEnter={() => setActive(idx)}
                      onClick={it.run}
                      className={`flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                        idx === active ? 'bg-paper/[0.07] text-paper' : 'text-muted'
                      }`}
                    >
                      <span>{it.label}</span>
                      {it.hint && <span className="truncate text-xs text-faint">{it.hint}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center gap-4 border-t border-line px-4 py-2 font-mono text-[10px] text-faint">
              <span>↑↓ move</span>
              <span>↵ open</span>
              <span className="ml-auto">⌘K toggle</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
