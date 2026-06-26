// Server-render every route with real data; any thrown error fails the test.
import { readFileSync } from 'node:fs';
import { createElement as h, Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { Layout } from '../src/components/Layout';
import { DatasetProvider } from '../src/data/useDataset';
import { CompareProvider } from '../src/data/compare';
import Overview from '../src/pages/Overview';
import Explorer from '../src/pages/Explorer';
import GameDetail from '../src/pages/GameDetail';
import Leaderboards from '../src/pages/Leaderboards';
import Showcases from '../src/pages/Showcases';
import ShowcaseDetail from '../src/pages/ShowcaseDetail';
import Insights from '../src/pages/Insights';
import About from '../src/pages/About';
import Compare from '../src/pages/Compare';
import NotFound from '../src/pages/NotFound';
import type { Dataset } from '../src/data/types';

const ds: Dataset = JSON.parse(readFileSync('public/data/data.json', 'utf8'));

// pick representative ids
const steamGame = ds.games.find((g) => g.id)!;
const nonSteam = ds.games.find((g) => !g.id);
const showcase = ds.showcases[0];

const routes = [
  {
    element: h(Layout),
    children: [
      { path: '/', element: h(Overview) },
      { path: '/games', element: h(Explorer) },
      { path: '/games/:id', element: h(GameDetail) },
      { path: '/leaderboards/:board', element: h(Leaderboards) },
      { path: '/showcases', element: h(Showcases) },
      { path: '/showcases/:id', element: h(ShowcaseDetail) },
      { path: '/insights', element: h(Insights) },
      { path: '/compare', element: h(Compare) },
      { path: '/about', element: h(About) },
      { path: '*', element: h(NotFound) },
    ],
  },
];

const paths = [
  '/',
  '/games',
  '/games?q=dead&tier=AAA&sort=dWL.desc',
  `/games/${steamGame.id}`,
  nonSteam ? `/games/n-${nonSteam.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` : '/games',
  '/leaderboards/movers',
  '/leaderboards/momentum',
  '/leaderboards/decliners',
  '/showcases',
  `/showcases/${showcase.id}`,
  '/insights',
  `/compare?ids=${steamGame.id}`,
  '/about',
  '/nope-404',
];

let failures = 0;
for (const path of paths) {
  try {
    const router = createMemoryRouter(routes, { initialEntries: [path] });
    const html = renderToString(
      h(
        DatasetProvider,
        { initial: ds },
        h(CompareProvider, null, h(Suspense, { fallback: null }, h(RouterProvider, { router }))),
      ),
    );
    if (!html || html.length < 50) throw new Error('suspiciously empty output');
    console.log(`  ✓ ${path}  (${html.length} chars)`);
  } catch (e) {
    failures++;
    console.error(`  ✗ ${path}\n     ${(e as Error).message}`);
  }
}

console.log(failures === 0 ? '\nALL ROUTES RENDER' : `\n${failures} ROUTE FAILURES`);
process.exit(failures === 0 ? 0 : 1);
