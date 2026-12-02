import { SUPERLEGA_ELO_CONFIG, challengePointsFromGap } from "./trophies";
import type { EloInput, MatchRecord, MatchResult, Player, PlayerEloDelta, RatingPolicy } from "@/types/domain";

function outcomeDelta(result: MatchResult): number {
  if (result === "win") {
    return SUPERLEGA_ELO_CONFIG.winBonus;
  }

  if (result === "loss") {
    return -SUPERLEGA_ELO_CONFIG.lossPenalty;
  }

  return 0;
}

export function eloPersonalPerformance(input: Pick<EloInput, "role" | "goalsScored" | "teamGoalsConceded">): number {
  return (
    input.role === "striker"
      ? input.goalsScored * SUPERLEGA_ELO_CONFIG.strikerGoalBonus -
        (input.goalsScored < SUPERLEGA_ELO_CONFIG.strikerGoalThreshold ? SUPERLEGA_ELO_CONFIG.strikerUnderThresholdPenalty : 0)
      : input.goalsScored * SUPERLEGA_ELO_CONFIG.defenderGoalBonus -
        input.teamGoalsConceded * SUPERLEGA_ELO_CONFIG.defenderConcededPenalty +
        (input.teamGoalsConceded < 4 ? SUPERLEGA_ELO_CONFIG.defenderUnderFourConcededBonus : 0)
  );
}

/** Original Excel policy, including its fixed win/loss points. */
export function eloPerformanceResultDelta(input: EloInput): number {
  return eloPersonalPerformance(input) + outcomeDelta(input.result);
}

/** Signed difference between team totals, computed before any rating changes. */
export function teamEloDifference(match: MatchRecord, players: Player[]): number {
  const byId = new Map(players.map((player) => [player.id, player]));
  const rating = (id: string) => {
    const player = byId.get(id);
    if (!player) throw new Error(`Giocatore non trovato: ${id}`);
    return player.currentElo;
  };
  return (rating(match.home.strikerId) + rating(match.home.defenderId))
    - (rating(match.away.strikerId) + rating(match.away.defenderId));
}

export function clampElo(value: number): number {
  return Math.max(SUPERLEGA_ELO_CONFIG.minimumElo, value);
}

export function newEntrantElo(players: Player[]): number {
  const active = players.filter((p) => p.active);
  return active.length ? clampElo(Math.min(...active.map((p) => p.currentElo)) - SUPERLEGA_ELO_CONFIG.newcomerOffset) : SUPERLEGA_ELO_CONFIG.baseElo;
}

/** Keep raw points for the next average; never average already averaged ratings. */
export function applyMatchEloDelta(player: Player, delta: PlayerEloDelta, policy: RatingPolicy = "standard"): void {
  player.initialElo ??= player.currentElo;
  player.ratingMatches = (player.ratingMatches ?? 0) + 1;
  player.ratingPerformanceTotal = (player.ratingPerformanceTotal ?? 0) + delta.performanceResultDelta;
  player.ratingChallengeTotal = (player.ratingChallengeTotal ?? 0) + delta.challengeDelta;
  if (policy === "baseline") {
    player.baselineMatches = (player.baselineMatches ?? 0) + 1;
    player.baselinePerformanceTotal = (player.baselinePerformanceTotal ?? 0) + delta.performanceResultDelta;
  }
  player.currentElo = delta.eloAfter;
}

export function matchResultFromGoals(homeGoals: number, awayGoals: number): MatchResult {
  if (homeGoals > awayGoals) {
    return "win";
  }

  if (homeGoals < awayGoals) {
    return "loss";
  }

  throw new Error("Il pareggio non è ammesso: serve un vincitore.");
}

export function computeMatchEloDeltas(match: MatchRecord, players: Player[]): PlayerEloDelta[] {
  const byId = new Map(players.map((player) => [player.id, player]));
  const homeIds = [match.home.strikerId, match.home.defenderId];
  const awayIds = [match.away.strikerId, match.away.defenderId];

  const homeGoals = homeIds.reduce((sum, id) => sum + (match.goals[id] ?? 0), 0);
  const awayGoals = awayIds.reduce((sum, id) => sum + (match.goals[id] ?? 0), 0);

  const homeResult = matchResultFromGoals(homeGoals, awayGoals);
  const awayResult = matchResultFromGoals(awayGoals, homeGoals);

  const homeAdvantage = teamEloDifference(match, players);
  const challengePoints = match.ratingPolicy === "baseline" ? 0
    : challengePointsFromGap(homeResult === "win" ? homeAdvantage : -homeAdvantage);

  const allIds = [...homeIds, ...awayIds];

  return allIds.map((playerId) => {
    const player = byId.get(playerId);

    if (!player) {
      throw new Error(`Giocatore non trovato: ${playerId}`);
    }

    const isHome = homeIds.includes(playerId);
    const goalsScored = match.goals[playerId] ?? 0;
    const conceded = isHome ? awayGoals : homeGoals;
    const result = isHome ? homeResult : awayResult;

    const isBaseline = match.ratingPolicy === "baseline";
    const input: EloInput = {
      role: player.role,
      goalsScored,
      teamGoalsConceded: conceded,
      result,
    };
    const performanceResultDelta = isBaseline ? eloPerformanceResultDelta(input) : eloPersonalPerformance(input);

    const challengeDelta = result === "win" ? challengePoints : -challengePoints;
    // Only Excel is averaged. Referee matches add personal points and the table result directly.
    let normalizedPerformanceDelta = performanceResultDelta;
    let baselineAfter = player.currentElo;
    if (isBaseline) {
      const count = player.baselineMatches ?? 0;
      const total = player.baselinePerformanceTotal ?? 0;
      const previousAverage = count ? total / count : 0;
      const nextAverage = (total + performanceResultDelta) / (count + 1);
      const initialElo = player.initialElo ?? (player.currentElo - previousAverage);
      normalizedPerformanceDelta = nextAverage - previousAverage;
      baselineAfter = initialElo + nextAverage;
    }
    const totalRequestedDelta = normalizedPerformanceDelta + challengeDelta;
    const eloAfter = clampElo(isBaseline ? baselineAfter : player.currentElo + totalRequestedDelta);

    return {
      playerId,
      eloBefore: player.currentElo,
      performanceResultDelta,
      normalizedPerformanceDelta,
      challengeDelta,
      totalRequestedDelta,
      eloAfter,
      actualDelta: eloAfter - player.currentElo,
    };
  });
}
