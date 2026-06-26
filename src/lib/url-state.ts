import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Read/write a single query param with a default. Updating replaces history
 * (so the back button isn't flooded while typing/filtering) unless `push`.
 */
export function useQueryParam(key: string, fallback = '') {
  const [params, setParams] = useSearchParams();
  const value = params.get(key) ?? fallback;

  const setValue = useCallback(
    (next: string, push = false) => {
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (!next || next === fallback) p.delete(key);
          else p.set(key, next);
          return p;
        },
        { replace: !push },
      );
    },
    [key, fallback, setParams],
  );

  return [value, setValue] as const;
}

/** Comma-joined multi-value param helper (e.g. ?tier=Indie,AA). */
export function useListParam(key: string) {
  const [params, setParams] = useSearchParams();
  const list = useMemo(() => {
    const raw = params.get(key);
    return raw ? raw.split(',').filter(Boolean) : [];
  }, [params, key]);

  const setList = useCallback(
    (next: string[]) => {
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (next.length === 0) p.delete(key);
          else p.set(key, next.join(','));
          return p;
        },
        { replace: true },
      );
    },
    [key, setParams],
  );

  const toggle = useCallback(
    (val: string) => {
      setList(list.includes(val) ? list.filter((v) => v !== val) : [...list, val]);
    },
    [list, setList],
  );

  return { list, setList, toggle };
}
