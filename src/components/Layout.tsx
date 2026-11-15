import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Search, Menu, X, GitCompare } from 'lucide-react';
import type { ReactNode } from 'react';
import { CommandPalette } from './CommandPalette';
import { PageSkeleton } from './Skeletons';
import { useDataset } from '../data/useDataset';
import { useCompare } from '../data/compare';
import { cn } from '../lib/cn';

const NAV = [
  { to: '/', label: 'Overview', end: true },
  { to: '/games', label: 'Games' },
  { to: '/leaderboards/movers', label: 'Leaderboards', match: '/leaderboards' },
  { to: '/showcases', label: 'Showcases' },
  { to: '/insights', label: 'Insights' },
  { to: '/about', label: 'About' },
];

export function Layout() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const { ids } = useCompare();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileNav(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      <header
        className="sticky z-[5] border-b-2 border-text bg-bg"
        style={{ top: 'var(--site-header-h)' }}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
          <Link to="/" className="flex items-baseline gap-2 font-extrabold tracking-tight" style={{ fontStretch: '112%' }}>
            <span>SGF&nbsp;2026</span>
            <span className="hidden text-sm font-medium text-muted lg:inline">Showcase Explorer</span>
          </Link>

          <nav className="ml-2 hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  navClass(
                    item.match ? location.pathname.startsWith(item.match) : isActive,
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-muted transition-colors hover:text-text"
              aria-label="Open search"
            >
              <Search size={15} />
              <span className="hidden lg:inline">Search…</span>
              <kbd className="hidden rounded border border-border px-1 text-[10px] lg:inline">
                ⌘K
              </kbd>
            </button>

            {ids.length > 0 && (
              <button
                onClick={() => navigate(`/compare?ids=${ids.join(',')}`)}
                className="flex items-center gap-1.5 rounded-lg border border-accent bg-accent px-2.5 py-1.5 text-sm font-medium text-white"
                aria-label={`Compare ${ids.length} games`}
              >
                <GitCompare size={15} />
                <span>{ids.length}</span>
              </button>
            )}

            <button
              onClick={() => setMobileNav((m) => !m)}
              className="rounded-lg border border-border bg-surface p-2 text-muted md:hidden"
              aria-label="Toggle navigation"
            >
              {mobileNav ? <X size={15} /> : <Menu size={15} />}
            </button>
          </div>
        </div>

        {mobileNav && (
          <nav className="border-t border-border bg-bg px-4 py-2 md:hidden">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'block rounded-lg px-3 py-2 text-sm font-medium',
                    (item.match ? location.pathname.startsWith(item.match) : isActive) &&
                      'bg-surface-2 text-text',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        <DataGate>
          <Outlet />
        </DataGate>
      </main>

      <Footer />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}

function DataGate({ children }: { children: ReactNode }) {
  const { loading, error } = useDataset();
  if (error) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="text-base font-semibold text-negative">Couldn’t load the dataset</p>
        <p className="mt-1 text-sm text-muted">{error}</p>
      </div>
    );
  }
  if (loading) return <PageSkeleton />;
  return <>{children}</>;
}

function navClass(active: boolean) {
  return cn(
    'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors text-muted hover:text-text',
    active && 'text-text bg-surface-2',
  );
}

function Footer() {
  return (
    <footer className="mt-12 border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm text-muted md:grid-cols-[1fr_auto] md:items-end">
        <div className="max-w-3xl space-y-2">
          <p>
            Wishlist and follower figures are modeled Gamalytic estimates over a per-game window
            (show date ±7 days). Directional, not official Valve numbers. Patterns in this data
            are correlations, not proof of cause.
          </p>
          <p>
            <Link to="/about" className="text-accent hover:underline">
              Methodology, metrics and sources →
            </Link>
          </p>
        </div>
        <AuthorCard />
      </div>
    </footer>
  );
}

/** Who made this, and the way to talk to him. */
export function AuthorCard() {
  return (
    <div className="max-w-sm rounded border-[1.5px] border-text bg-bg p-4 text-text">
      <p className="text-sm">
        Built by <strong>Slava Lukyanenka</strong>, producer and creative director
        (S.T.A.L.K.E.R. 2, Cyberpunk 2077). Planning a showcase campaign for your game?
      </p>
      <a
        href="https://holistic.games/#contact"
        className="mt-3 inline-flex items-center rounded border border-text bg-text px-4 py-2 text-sm font-medium text-white hover:border-accent hover:bg-accent"
      >
        Book a call
      </a>
    </div>
  );
}
