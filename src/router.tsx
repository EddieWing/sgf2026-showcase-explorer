import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { lazy, Suspense, type ReactNode } from 'react';
import { Layout } from './components/Layout';
import { PageSkeleton } from './components/Skeletons';

const Overview = lazy(() => import('./pages/Overview'));
const Explorer = lazy(() => import('./pages/Explorer'));
const GameDetail = lazy(() => import('./pages/GameDetail'));
const Leaderboards = lazy(() => import('./pages/Leaderboards'));
const Showcases = lazy(() => import('./pages/Showcases'));
const ShowcaseDetail = lazy(() => import('./pages/ShowcaseDetail'));
const Insights = lazy(() => import('./pages/Insights'));
const About = lazy(() => import('./pages/About'));
const Compare = lazy(() => import('./pages/Compare'));
const NotFound = lazy(() => import('./pages/NotFound'));

function L({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageSkeleton />}>{children}</Suspense>;
}

const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <L><Overview /></L> },
      { path: '/games', element: <L><Explorer /></L> },
      { path: '/games/:id', element: <L><GameDetail /></L> },
      { path: '/leaderboards/:board', element: <L><Leaderboards /></L> },
      { path: '/showcases', element: <L><Showcases /></L> },
      { path: '/showcases/:id', element: <L><ShowcaseDetail /></L> },
      { path: '/insights', element: <L><Insights /></L> },
      { path: '/compare', element: <L><Compare /></L> },
      { path: '/about', element: <L><About /></L> },
      { path: '*', element: <L><NotFound /></L> },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  // Strip trailing slash so routing works under the GitHub Pages /<repo>/ subpath.
  basename: import.meta.env.BASE_URL.replace(/\/$/, ''),
});
