export type Tier = 'Indie' | 'III' | 'AA' | 'AAA';
export type GameStatus = 'Released' | 'Unreleased' | '—';

export interface Meta {
  title: string;
  coverageWindow: string;
  windowDefinition: string;
  builtDate: string;
  source: string;
  totalGames: number;
  onSteam: number;
  showcaseCount: number;
  metricFields: string[];
  tierLegend: Record<string, string>;
  methodology: string[];
}

export interface Game {
  id: string | null;
  name: string;
  steamUrl: string | null;
  developer: string | null;
  publisher: string | null;
  platforms: string[];
  tier: Tier;
  status: GameStatus;
  firstShowcase: string;
  date: string;
  numShows: number;
  showcases: string[];
  wl1: number | null;
  wl13: number | null;
  dWL: number | null;
  f1: number | null;
  f13: number | null;
  dFollowers: number | null;
  growthPct: number | null;
  fresh: boolean;
  insight: string;
}

export interface LineupItem {
  order: number;
  gameId: string | null;
  name: string;
  announcement: string | null;
  type: string | null;
}

export interface Showcase {
  id: string;
  name: string;
  date: string;
  recording: string | null;
  orderConf: string | null;
  games: number;
  freshReveals: number;
  onSteam: number;
  totalDWL: number;
  totalDFollowers: number;
  avgDWL: number;
  hitRate: number;
  topMover: string;
  lineup: LineupItem[];
}

export interface Dataset {
  meta: Meta;
  games: Game[];
  showcases: Showcase[];
}

/** A game with a guaranteed routable slug (Steam appId or name-derived). */
export interface IndexedGame extends Game {
  slug: string;
}
