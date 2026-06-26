import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Fuse from 'fuse.js';
import { Search, Gamepad2, Building2, Tv } from 'lucide-react';
import { useDataset } from '../data/useDataset';
import { TierBadge } from './TierBadge';
import { cn } from '../lib/cn';

interface Item {
  kind: 'game' | 'publisher' | 'showcase';
  label: string;
  sub?: string;
  to: string;
  tier?: 'Indie' | 'III' | 'AA' | 'AAA';
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { games, raw } = useDataset();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    for (const g of games) {
      out.push({
        kind: 'game',
        label: g.name,
        sub: [g.publisher && g.publisher !== '—' ? g.publisher : null, g.tier]
          .filter(Boolean)
          .join(' · '),
        to: `/games/${g.slug}`,
        tier: g.tier,
      });
    }
    const publishers = new Set<string>();
    for (const g of games) {
      if (g.publisher && g.publisher !== '—' && !publishers.has(g.publisher)) {
        publishers.add(g.publisher);
        out.push({
          kind: 'publisher',
          label: g.publisher,
          sub: 'Publisher',
          to: `/games?q=${encodeURIComponent(g.publisher)}`,
        });
      }
    }
    for (const s of raw?.showcases ?? []) {
      out.push({
        kind: 'showcase',
        label: s.name,
        sub: 'Showcase',
        to: `/showcases/${s.id}`,
      });
    }
    return out;
  }, [games, raw]);

  const fuse = useMemo(
    () => new Fuse(items, { keys: ['label', 'sub'], threshold: 0.4, distance: 100 }),
    [items],
  );

  const results = useMemo(() => {
    if (!query.trim()) {
      return items
        .filter((i) => i.kind === 'showcase')
        .slice(0, 8)
        .concat(items.filter((i) => i.kind === 'game').slice(0, 0));
    }
    return fuse.search(query, { limit: 30 }).map((r) => r.item);
  }, [query, fuse, items]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 10);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const go = (item: Item) => {
    navigate(item.to);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-bg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
      >
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search size={18} className="text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter' && results[active]) {
                e.preventDefault();
                go(results[active]);
              }
            }}
            placeholder="Search games, publishers, showcases…"
            className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-muted"
            aria-label="Search query"
          />
          <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[10px] text-muted sm:block">
            Esc
          </kbd>
        </div>
        <ul ref={listRef} className="max-h-[55vh] overflow-y-auto scroll-thin py-1">
          {results.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-muted">
              No matches for “{query}”.
            </li>
          )}
          {results.map((item, i) => (
            <li key={`${item.kind}-${item.to}-${i}`}>
              <button
                onMouseEnter={() => setActive(i)}
                onClick={() => go(item)}
                className={cn(
                  'flex w-full items-center gap-3 px-4 py-2.5 text-left',
                  i === active ? 'bg-surface-2' : 'hover:bg-surface',
                )}
              >
                <span className="text-muted">
                  {item.kind === 'game' ? (
                    <Gamepad2 size={16} />
                  ) : item.kind === 'publisher' ? (
                    <Building2 size={16} />
                  ) : (
                    <Tv size={16} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.label}</span>
                  {item.sub && (
                    <span className="block truncate text-xs text-muted">{item.sub}</span>
                  )}
                </span>
                {item.tier && <TierBadge tier={item.tier} />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
