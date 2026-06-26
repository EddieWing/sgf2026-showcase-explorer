import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import type { IndexedGame } from '../data/types';
import { TierBadge } from './TierBadge';
import { StatusIcon, FreshBadge, NotOnSteamBadge } from './Badges';
import { cn } from '../lib/cn';

/** Game name with tier badge, status, fresh / not-on-steam flags and Steam link. */
export function GameLink({
  game,
  className,
  showFlags = true,
  showSteam = true,
}: {
  game: IndexedGame;
  className?: string;
  showFlags?: boolean;
  showSteam?: boolean;
}) {
  return (
    <span className={cn('flex min-w-0 items-center gap-2', className)}>
      <StatusIcon status={game.status} />
      <Link
        to={`/games/${game.slug}`}
        className="truncate font-medium hover:text-accent hover:underline"
        title={game.name}
      >
        {game.name}
      </Link>
      <TierBadge tier={game.tier} />
      {showFlags && game.fresh && <FreshBadge />}
      {showFlags && !game.id && <NotOnSteamBadge />}
      {showSteam && game.steamUrl && (
        <a
          href={game.steamUrl}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-muted hover:text-accent"
          aria-label={`${game.name} on Steam`}
          title="View on Steam"
        >
          <ExternalLink size={13} />
        </a>
      )}
    </span>
  );
}
