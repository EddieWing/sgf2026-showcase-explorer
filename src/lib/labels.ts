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
  lift: 'Wishlists above trend: dWL minus what the game’s pre-show pace (T−28 → T−7) would have added over the same 14 days. Fresh reveals have no trend, so lift = dWL.',
  liftX: 'How many times faster than its pre-show trend the game grew during the window. Shown when the trend would have added at least 50 wishlists.',
  baseRate: 'Organic wishlists per day before the show, from T−28 to T−7.',
  dWL30: 'Wishlists at T+30 minus T−7. Includes organic growth after the window.',
  dWL90: 'Wishlists at T+90 minus T−7. Launch converts wishlists into sales, so games that launched in this span drop.',
  paceRatio: 'Daily wishlist pace from T+7 to T+30 divided by the pre-show pace. Above 1× means the game kept growing faster than before the show.',
  hitRate: 'Share of the show’s Steam games that gained at least 1,000 wishlists across their ±7-day window.',
  medianLift: 'Median lift of the show’s Steam games. Medians, so one breakout does not carry the number.',
} as const;

/** Plain-language definitions used on About and in tooltips. */
export const GLOSSARY: { term: string; text: string }[] = [
  { term: 'dWL', text: 'Wishlists at T+7 minus wishlists at T−7, where T is the game’s first show.' },
  { term: 'Lift', text: TIPS.lift },
  { term: '× trend', text: TIPS.liftX },
  { term: 'Hit rate', text: TIPS.hitRate },
  { term: 'Pace after', text: TIPS.paceRatio },
  { term: 'dWL +30d / +90d', text: `${TIPS.dWL30} ${TIPS.dWL90.split('. ')[1]}` },
  { term: 'Growth %', text: TIPS.growthPct },
];

export const CORRELATION_NOTE =
  'Everything here is observational. When two things move together in this data (more shows and more wishlists, an earlier slot and a bigger lift), it does not prove one caused the other: stronger games get into more shows, better slots and bigger publishers. Read the numbers as patterns worth testing, not as effects of a choice.';
