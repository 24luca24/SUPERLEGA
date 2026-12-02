import type { PlayerEloDelta } from "@/types/domain";

export interface EloEventRow {
  player_id: string;
  elo_before: string;
  performance_result_delta: string;
  normalized_performance_delta: string;
  challenge_delta: string;
  total_requested_delta: string;
  elo_after: string;
  actual_delta: string;
}

export function eloDeltaFromRow(event: EloEventRow): PlayerEloDelta {
  return {
    playerId: event.player_id,
    eloBefore: Number(event.elo_before),
    performanceResultDelta: Number(event.performance_result_delta),
    normalizedPerformanceDelta: Number(event.normalized_performance_delta),
    challengeDelta: Number(event.challenge_delta),
    totalRequestedDelta: Number(event.total_requested_delta),
    eloAfter: Number(event.elo_after),
    actualDelta: Number(event.actual_delta),
  };
}
