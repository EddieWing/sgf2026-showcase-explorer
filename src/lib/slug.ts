/** Stable slug for a game without a Steam appId (route fallback). */
export function nameSlug(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `n-${base || 'game'}`;
}

/** Route slug for a game: Steam appId when present, else a name-derived slug. */
export function gameSlug(id: string | null, name: string): string {
  return id ?? nameSlug(name);
}
