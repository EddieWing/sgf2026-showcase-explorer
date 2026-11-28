# SGF 2026 Showcase Explorer

An interactive, static, read-only site for exploring Summer Game Fest 2026: **1,163 games** across **25 showcases**, and how their **wishlists** and **followers** moved over each game's own **±7-day window around its reveal** (7 days of buildup, T−7d, through 7 days of afterglow, T+7d), modeled Gamalytic estimates. On top of that: **lift** against each game's own pre-show trend, what was left **30 and 90 days later**, Steam **genres and tags**, and how games get into each show (**open call, paid, first-party**).

Live: https://holistic.games/sgf-2026/ (and the GitHub Pages copy).

Everything runs client-side from a single `public/data/data.json` snapshot — no backend, no auth, no env vars.

## Stack

React 18 · Vite 6 · TypeScript (strict) · Tailwind CSS · React Router · TanStack Table + Virtual · Recharts · Fuse.js · lucide-react.

## Requirements

> [!IMPORTANT]
> **Use Node 20.x or 22.x (LTS).** Node 25 (current/non-LTS) hangs Rollup during `vite build` on this machine. `dev` works on any version, but `build` needs an LTS Node. An `.nvmrc` pinning Node 22 is included — run `nvm use` (or `fnm use`) before building.

## Getting started

```bash
nvm use            # -> Node 22 (from .nvmrc)
npm install
npm run dev        # http://localhost:5173
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build to `dist/` (GitHub Pages, base `/sgf2026-showcase-explorer/`) |
| `npm run build:site` | Same, to `dist-site/` with base `/sgf-2026/` for holistic.games |
| `npm run enrich` | Recompute lift, afterglow, tags and showcase terms into `public/data/` (see below) |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run verify` | Headless checks: data-logic suite + server-render every route against the real dataset |
| `npm run lint` / `npm run format` | ESLint / Prettier |

`npm run verify` is a fast, browserless smoke test — it exercises every leaderboard/aggregation/formatter against all 1,163 games and server-renders all 14 routes (including deep-linked filter/sort URLs) to catch render crashes.

## Features

- **Overview** — KPI row, top-10 movers, dWL-by-tier, top showcases, auto-generated highlight cards.
- **Games (Explorer)** — virtualized table over all 1,163 rows (sticky header, 60fps scroll); search; filters for tier / platform / status / showcase / fresh / non-Steam; sort any numeric column; column-visibility toggle; CSV export of the current view. All state is serialized to the URL (`?q=&tier=&platform=&status=&showcase=&sort=dWL.desc&cols=`) so any view is shareable. Mobile renders compact cards.
- **Game detail** — six metric cards, growth %, two-point wishlist/follower visual, fresh-reveal banner, "Not on Steam" handling, leaderboard ranks, showcase appearances with announcements, and prev/next through the last Explorer ordering.
- **Leaderboards** — `movers` · `momentum` · `followers` · `wl` · `shown` · `decliners`, columns adapt per metric.
- **Showcases** — 25-show grid (sort by date or Σ dWL) and per-show detail with totals, a top-movers bar, and the lineup in broadcast order.
- **Insights** — what to bring to a show (lift by segment type), slot in the running order, Steam genre, one show vs several, afterglow at T+30/T+90, plus by-tier, by-platform, publisher leaders, showcase ranking with median lift and access, and a momentum scatter (all computed in-browser). Every slice is a median with its game count, and the page opens with a correlation-is-not-causation note.
- **Compare** — pick up to four games for a side-by-side metric table (deep-linkable via `?ids=`).
- **Global** — ⌘/Ctrl-K fuzzy command palette, holistic.games style C theme (CSS-variable tokens, Archivo + Kalam), thousands separators, signed/colored deltas, OG/Twitter meta, accessibility (semantic markup, focus states, keyboard nav).

## Data

`public/data/data.json` (~0.9 MB, ~150 KB gzipped over the wire) is loaded once and held in a React context. Notes baked into the UI:

- **Fresh reveals** (`fresh: true`) have a buildup baseline of 0 (page went live inside the window) — labeled honestly, not shown as steady growth.
- **Non-Steam games** (~50) have no metrics and are excluded from sums/averages.
- Negative deltas are real (post-launch wishlist cleanups) and shown.
- All figures are **modeled Gamalytic estimates, not official Valve numbers** (disclaimer on About + footer).

To regenerate the June snapshot, see `export_web_data.py` in the original data folder.

### Enrichment (baseline, lift, afterglow, tags, showcase terms)

```bash
GAMALYTIC_API_KEY=... python3 scripts/enrich/fetch_gamalytic.py   # daily history into .cache/gamalytic/
npm run enrich                                                    # writes data.json + series.json
```

- **Lift** = dWL minus what the pre-show pace (T−28 → T−7) would have added over the same 14 days. Gamalytic re-models some games over time, so the share of the window gain above trend is taken from current history and applied to the published June dWL. Fresh reveals have no trend: lift = dWL.
- **Afterglow**: wishlists at T+30 and T+90 against T−7, and the T+7 → T+30 pace against the pre-show pace. Games that launched within 90 days are flagged (`launchedAt`).
- **Hit rate** (per show): share of the show's Steam games with dWL ≥ 1,000.
- **Showcase terms** live in `scripts/enrich/showcase-terms.json` (access, fee, year, source). Edit and re-run `npm run enrich`.
- `public/data/series.json` holds a weekly wishlist curve per game (T−35 → T+119) and is loaded only on the game page.
- A game shown in several showcases counts fully in each: the numbers describe the game's campaign, not a split of credit.

## Deploy (Vercel / Netlify)

Static build — point the platform at this repo:

- **Build command:** `npm run build`  ·  **Output dir:** `dist`  ·  **Node:** 20 or 22.
- **SPA fallback** is required so client routes work on refresh:
  - Vercel: `vercel.json` (included) rewrites everything to `/index.html`.
  - Netlify: `public/_redirects` (included) does the same.

No environment variables or secrets are needed.

### holistic.games

`npm run build:site`, then replace the site repo's `public/sgf-2026/` with `dist-site/`. The site build adds its header, footer and styles (`integrations/explorer.mjs` there) and marks the page `data-embed="site"`, which moves the explorer nav below the site header. Deep links are served by the site's Worker.

### About the OG image

`public/og.png` (1200×630) is the social preview; `__SITE_URL__` in `index.html` is replaced with the target's public address at build time.
