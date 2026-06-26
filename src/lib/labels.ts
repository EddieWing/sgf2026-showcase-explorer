/**
 * Canonical metric labels + tooltips for the per-game ±7-day window
 * (T = first-show date; buildup = T−7d, afterglow = T+7d).
 * Keep wording consistent everywhere it appears.
 */
export const WINDOW_PHRASE = '±7 days around each show (buildup → afterglow)';

export const LABELS = {
  wlBuildup: 'WL buildup',
  wlAfterglow: 'WL afterglow',
  folBuildup: 'Fol buildup',
  folAfterglow: 'Fol afterglow',
  dWL: 'dWL',
  dFollowers: 'dFollowers',
  showDate: 'Show date (T)',
} as const;

export const TIPS = {
  wlBuildup: "Wishlists 7 days before the game's showcase (T−7d) — the pre-show baseline.",
  wlAfterglow: 'Wishlists 7 days after the showcase (T+7d).',
  folBuildup: "Followers 7 days before the game's showcase (T−7d) — the pre-show baseline.",
  folAfterglow: 'Followers 7 days after the showcase (T+7d).',
  dWL: 'Change in wishlists across the ±7-day window around the show. A proxy for the showcase + campaign’s cumulative impact.',
  dFollowers: 'Change in followers across the ±7-day window around the show.',
  growthPct:
    'dWL relative to the buildup baseline (T−7d). Surfaces breakouts, not just big absolute movers. Min base 5,000 WL.',
  showDate: 'Date of the game’s first showcase (T). The metric window is T ±7 days.',
} as const;
