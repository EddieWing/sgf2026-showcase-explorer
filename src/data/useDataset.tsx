import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Dataset, IndexedGame, Showcase } from './types';
import { indexGames } from '../lib/derive';

interface DatasetState {
  loading: boolean;
  error: string | null;
  raw: Dataset | null;
  games: IndexedGame[];
  /** slug -> game */
  bySlug: Map<string, IndexedGame>;
  /** Steam appId -> game */
  byId: Map<string, IndexedGame>;
  /** showcase id -> showcase */
  showcaseById: Map<string, Showcase>;
  /** showcase name -> showcase */
  showcaseByName: Map<string, Showcase>;
}

const DatasetContext = createContext<DatasetState | null>(null);

const EMPTY: DatasetState = {
  loading: true,
  error: null,
  raw: null,
  games: [],
  bySlug: new Map(),
  byId: new Map(),
  showcaseById: new Map(),
  showcaseByName: new Map(),
};

export function DatasetProvider({
  children,
  initial = null,
}: {
  children: ReactNode;
  /** Seed data synchronously (used by SSR / tests); skips the fetch. */
  initial?: Dataset | null;
}) {
  const [raw, setRaw] = useState<Dataset | null>(initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initial) return;
    let active = true;
    fetch(`${import.meta.env.BASE_URL}data/data.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: Dataset) => {
        if (active) setRaw(d);
      })
      .catch((e) => {
        if (active) setError(String(e?.message ?? e));
      });
    return () => {
      active = false;
    };
  }, [initial]);

  const value = useMemo<DatasetState>(() => {
    if (!raw) return { ...EMPTY, error };
    const games = indexGames(raw.games);
    const bySlug = new Map<string, IndexedGame>();
    const byId = new Map<string, IndexedGame>();
    for (const g of games) {
      bySlug.set(g.slug, g);
      if (g.id) byId.set(g.id, g);
    }
    const showcaseById = new Map<string, Showcase>();
    const showcaseByName = new Map<string, Showcase>();
    for (const s of raw.showcases) {
      showcaseById.set(s.id, s);
      showcaseByName.set(s.name, s);
    }
    return {
      loading: false,
      error: null,
      raw,
      games,
      bySlug,
      byId,
      showcaseById,
      showcaseByName,
    };
  }, [raw, error]);

  return <DatasetContext.Provider value={value}>{children}</DatasetContext.Provider>;
}

export function useDataset(): DatasetState {
  const ctx = useContext(DatasetContext);
  if (!ctx) throw new Error('useDataset must be used within DatasetProvider');
  return ctx;
}
