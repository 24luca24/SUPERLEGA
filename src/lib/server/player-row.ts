import type { Player } from "@/types/domain";

export interface PlayerRow {
  id: string; animal: string; city: string; display_name: string; role: Player["role"];
  active: boolean; current_elo: string; initial_elo?: string;
  rating_matches?: number; performance_total?: string; challenge_total?: string;
}

// Derived counters come from the same event ledger as the rating history.
export const PLAYER_RATING_SELECT = `select p.*,
  coalesce(e.rating_matches,0)::int as rating_matches,
  coalesce(e.performance_total,0) as performance_total,
  coalesce(e.challenge_total,0) as challenge_total
  from public.players p left join public.player_elo_totals e on e.player_id=p.id`;

export function playerFromRow(p: PlayerRow): Player {
  return {id:p.id,animal:p.animal,city:p.city,displayName:p.display_name,role:p.role,active:p.active,
    currentElo:Number(p.current_elo),initialElo:Number(p.initial_elo ?? 100),ratingMatches:Number(p.rating_matches ?? 0),
    ratingPerformanceTotal:Number(p.performance_total ?? 0),ratingChallengeTotal:Number(p.challenge_total ?? 0)};
}
