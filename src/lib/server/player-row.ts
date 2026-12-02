import type { Player } from "@/types/domain";

export interface PlayerRow {
  id: string; animal: string; city: string; display_name: string; role: Player["role"];
  active: boolean; current_elo: string; initial_elo?: string;
  rating_matches?: number; performance_total?: string; challenge_total?: string;
  baseline_matches?: number; baseline_total?: string;
}

// Derived counters come from the same event ledger as the rating history.
export const PLAYER_RATING_SELECT = `select p.*,
  coalesce(e.rating_matches,0)::int as rating_matches,
  coalesce(e.performance_total,0) as performance_total,
  coalesce(e.challenge_total,0) as challenge_total,
  coalesce(b.baseline_matches,0)::int as baseline_matches,
  coalesce(b.baseline_total,0) as baseline_total
  from public.players p left join public.player_elo_totals e on e.player_id=p.id
  left join (
    select e.player_id,count(*) as baseline_matches,sum(e.performance_result_delta) as baseline_total
    from public.elo_events e join public.matches m on m.id=e.match_id
    where m.rating_policy='baseline' and m.status='completed' group by e.player_id
  ) b on b.player_id=p.id`;

export function playerFromRow(p: PlayerRow): Player {
  return {id:p.id,animal:p.animal,city:p.city,displayName:p.display_name,role:p.role,active:p.active,
    currentElo:Number(p.current_elo),initialElo:Number(p.initial_elo ?? 100),ratingMatches:Number(p.rating_matches ?? 0),
    ratingPerformanceTotal:Number(p.performance_total ?? 0),ratingChallengeTotal:Number(p.challenge_total ?? 0),
    baselineMatches:Number(p.baseline_matches ?? 0),baselinePerformanceTotal:Number(p.baseline_total ?? 0)};
}
