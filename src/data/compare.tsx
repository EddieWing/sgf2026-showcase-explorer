import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface CompareState {
  ids: string[];
  has: (slug: string) => boolean;
  toggle: (slug: string) => void;
  remove: (slug: string) => void;
  setMany: (slugs: string[]) => void;
  clear: () => void;
  full: boolean;
}

const MAX = 4;
const Ctx = createContext<CompareState | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);

  const value = useMemo<CompareState>(() => {
    const has = (slug: string) => ids.includes(slug);
    const toggle = (slug: string) =>
      setIds((prev) =>
        prev.includes(slug)
          ? prev.filter((s) => s !== slug)
          : prev.length >= MAX
            ? prev
            : [...prev, slug],
      );
    const remove = (slug: string) => setIds((prev) => prev.filter((s) => s !== slug));
    const setMany = (slugs: string[]) => setIds(slugs.slice(0, MAX));
    const clear = () => setIds([]);
    return { ids, has, toggle, remove, setMany, clear, full: ids.length >= MAX };
  }, [ids]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCompare(): CompareState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCompare must be used within CompareProvider');
  return ctx;
}

export type { CompareState };
