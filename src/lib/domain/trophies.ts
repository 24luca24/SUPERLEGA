export const SUPERLEGA_ELO_CONFIG = {
  baseElo: 100,
  minimumElo: 0,
  strikerGoalBonus: 1,
  strikerGoalThreshold: 5,
  strikerUnderThresholdPenalty: 0.5,
  defenderGoalBonus: 2,
  defenderConcededPenalty: 0.3,
  defenderUnderFourConcededBonus: 1,
  winBonus: 3,
  lossPenalty: 3,
  newcomerOffset: 10,
  performanceMultiplier: 4,
  challengeBands: [
    { maxGap: 10, label: "Da 0 a 10 compresi: pari", favoriteWin: 8, underdogWin: 8 },
    { maxGap: 20, label: "Oltre 10, fino a 20", favoriteWin: 6, underdogWin: 10 },
    { maxGap: 30, label: "Oltre 20, fino a 30", favoriteWin: 4, underdogWin: 12 },
    { maxGap: 40, label: "Oltre 30, fino a 40", favoriteWin: 2, underdogWin: 14 },
    { maxGap: Infinity, label: "Oltre 40", favoriteWin: 1, underdogWin: 15 },
  ],
} as const;

/** Signed advantage of the winning team's pre-match average over the losing team. */
export function challengePointsFromGap(winnerAdvantage: number): number {
  if (!Number.isFinite(winnerAdvantage)) throw new Error("Differenza ELO non valida.");
  const band = SUPERLEGA_ELO_CONFIG.challengeBands.find((band) => Math.abs(winnerAdvantage) <= band.maxGap)!;
  return winnerAdvantage >= 0 ? band.favoriteWin : band.underdogWin;
}
