import { useEffect } from 'react';

const BASE = 'SGF 2026 Showcase Explorer';

/** Set document.title for the current page, restoring nothing (SPA). */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : BASE;
  }, [title]);
}
