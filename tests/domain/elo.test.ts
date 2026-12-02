import { describe, expect, it } from "vitest";
import { computeMatchEloDeltas, eloPerformanceResultDelta } from "@/lib/domain/elo";
import { SUPERLEGA_ELO_CONFIG, challengePointsFromGap } from "@/lib/domain/trophies";
import type { MatchRecord, Player } from "@/types/domain";

describe("fasce sfida tra somme ELO squadre", () => {
  it.each([
    [0, 8, 8], [9.99, 8, 8], [10, 8, 8], [10.01, 6, 10],
    [20, 6, 10], [20.01, 4, 12], [25, 4, 12], [30, 4, 12],
    [30.01, 2, 14], [40, 2, 14], [40.01, 1, 15], [1000, 1, 15],
  ])("differenza %s: favorita +%s, sfavorita +%s", (gap, favorite, underdog) => {
    expect(challengePointsFromGap(gap)).toBe(favorite);
    expect(challengePointsFromGap(-gap)).toBe(underdog);
  });
  it.each([NaN, Infinity, -Infinity])("rifiuta differenze non finite: %s", (gap) => {
    expect(() => challengePointsFromGap(gap)).toThrow(/non valida/);
  });
});

describe("eloPerformanceResultDelta", () => {
  it("applica il malus a 4 gol ma non a 5 e il bonus difesa solo sotto 4 subiti", () => {
    expect(eloPerformanceResultDelta({role:"striker",goalsScored:4,teamGoalsConceded:0,result:"win"})).toBe(6.5);
    expect(eloPerformanceResultDelta({role:"striker",goalsScored:5,teamGoalsConceded:0,result:"win"})).toBe(8);
    expect(eloPerformanceResultDelta({role:"defender",goalsScored:0,teamGoalsConceded:3,result:"loss"})).toBeCloseTo(-2.9,10);
    expect(eloPerformanceResultDelta({role:"defender",goalsScored:0,teamGoalsConceded:4,result:"loss"})).toBeCloseTo(-4.2,10);
  });
  it("caso 1: attaccante 3 gol e vittoria = +5.5", () => {
    const delta = eloPerformanceResultDelta({
      role: "striker",
      goalsScored: 3,
      teamGoalsConceded: 2,
      result: "win",
    });

    expect(delta).toBe(5.5);
  });

  it("caso 2: attaccante 4 gol e sconfitta = +0.5", () => {
    const delta = eloPerformanceResultDelta({
      role: "striker",
      goalsScored: 4,
      teamGoalsConceded: 5,
      result: "loss",
    });

    expect(delta).toBe(0.5);
  });

  it("caso 3: difensore 1 gol, 3 subiti, vince = +5.1", () => {
    const delta = eloPerformanceResultDelta({
      role: "defender",
      goalsScored: 1,
      teamGoalsConceded: 3,
      result: "win",
    });

    expect(delta).toBeCloseTo(5.1, 6);
  });

  it("caso 4: difensore 0 gol, 4 subiti, perde = -4.2", () => {
    const delta = eloPerformanceResultDelta({
      role: "defender",
      goalsScored: 0,
      teamGoalsConceded: 4,
      result: "loss",
    });

    expect(delta).toBeCloseTo(-4.2, 6);
  });
});

describe("computeMatchEloDeltas", () => {
  const players: Player[] = [
    { id: "aS", animal: "A", city: "A", displayName: "A", role: "striker", active: true, currentElo: 120 },
    { id: "aD", animal: "B", city: "B", displayName: "B", role: "defender", active: true, currentElo: 100 },
    { id: "bS", animal: "C", city: "C", displayName: "C", role: "striker", active: true, currentElo: 115 },
    { id: "bD", animal: "D", city: "D", displayName: "D", role: "defender", active: true, currentElo: 76 },
  ];

  it("caso 5: totale 6-4 e gol subiti corretti ai difensori", () => {
    const match: MatchRecord = {
      id: "m1",
      status: "completed",
      home: { strikerId: "aS", defenderId: "aD" },
      away: { strikerId: "bS", defenderId: "bD" },
      goals: { aS: 4, aD: 2, bS: 3, bD: 1 },
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      version: 1,
      seasonId: "s1",
    };

    const deltas = computeMatchEloDeltas(match, players);
    const aD = deltas.find((d) => d.playerId === "aD");
    const bD = deltas.find((d) => d.playerId === "bD");

    expect(aD?.performanceResultDelta).toBeCloseTo(2.8, 6);
    expect(bD?.performanceResultDelta).toBeCloseTo(0.2, 6);
  });

  it("rifiuta una partita ufficiale in pareggio 0-0", () => {
    const match: MatchRecord = {
      id: "m2",
      status: "completed",
      home: { strikerId: "aS", defenderId: "aD" },
      away: { strikerId: "bS", defenderId: "bD" },
      goals: { aS: 0, aD: 0, bS: 0, bD: 0 },
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      version: 1,
      seasonId: "s1",
    };

    expect(() => computeMatchEloDeltas(match, players)).toThrow(/pareggio/);
  });

  it("applica la fascia della somma squadra a entrambi i ruoli, usando i rating pre-partita", () => {
    const balancedPlayers: Player[] = players.map((player) => ({
      ...player,
      currentElo: SUPERLEGA_ELO_CONFIG.baseElo,
    }));
    balancedPlayers.find((p) => p.id === "aS")!.currentElo = 109.9;
    balancedPlayers.find((p) => p.id === "bS")!.currentElo = 100;
    balancedPlayers.find((p) => p.id === "aD")!.currentElo = 110;
    balancedPlayers.find((p) => p.id === "bD")!.currentElo = 90;

    const match: MatchRecord = {
      id: "m3",
      status: "completed",
      home: { strikerId: "aS", defenderId: "aD" },
      away: { strikerId: "bS", defenderId: "bD" },
      goals: { aS: 4, aD: 2, bS: 3, bD: 1 },
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      version: 1,
      seasonId: "s1",
    };

    const deltas = computeMatchEloDeltas(match, balancedPlayers);

    expect(deltas.find((d) => d.playerId === "aS")?.challengeDelta).toBe(4);
    expect(deltas.find((d) => d.playerId === "bS")?.challengeDelta).toBe(-4);
    expect(deltas.find((d) => d.playerId === "aD")?.challengeDelta).toBe(4);
    expect(deltas.find((d) => d.playerId === "bD")?.challengeDelta).toBe(-4);
  });

  it("caso 15: il punteggio non scende mai sotto zero", () => {
    const lowPlayers: Player[] = [
      { ...players[0], currentElo: 100 },
      { ...players[1], currentElo: 3 },
      { ...players[2], currentElo: 100 },
      { ...players[3], currentElo: 100 },
    ];

    const match: MatchRecord = {
      id: "m4",
      status: "completed",
      home: { strikerId: "aS", defenderId: "aD" },
      away: { strikerId: "bS", defenderId: "bD" },
      goals: { aS: 0, aD: 0, bS: 4, bD: 4 },
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      version: 1,
      seasonId: "s1",
    };

    const deltas = computeMatchEloDeltas(match, lowPlayers);
    const target = deltas.find((d) => d.playerId === "aD");

    expect(target?.eloAfter).toBe(0);
    expect((target?.totalRequestedDelta ?? 0) < 0).toBe(true);
  });

  it.each([true, false])("differenza 25: favorita vincente %s, scambi uguali e a somma zero", (favoriteWins) => {
    const roster = players.map((player, index) => ({ ...player, currentElo: index < 2 ? 117.5 : 105 }));
    const match: MatchRecord = {
      id: "example", status: "completed", ratingPolicy: "standard",
      home: { strikerId: "aS", defenderId: "aD" }, away: { strikerId: "bS", defenderId: "bD" },
      goals: favoriteWins ? { aS: 4, aD: 2, bS: 3, bD: 1 } : { aS: 3, aD: 1, bS: 4, bD: 2 },
      createdAt: "", version: 1, seasonId: "s",
    };
    const deltas = computeMatchEloDeltas(match, roster);
    expect(deltas.map((delta) => delta.challengeDelta)).toEqual(favoriteWins ? [4, 4, -4, -4] : [-12, -12, 12, 12]);
    expect(deltas.reduce((sum, delta) => sum + delta.challengeDelta, 0)).toBe(0);
    expect(roster.map((p) => p.currentElo)).toEqual([117.5, 117.5, 105, 105]);
  });

  it("coppie pari anche con rating individuali molto diversi; punti personali diretti e senza bonus risultato fisso", () => {
    const roster = players.map((player, index) => ({ ...player, currentElo: [160, 40, 100, 100][index] }));
    const match: MatchRecord = {
      id: "balanced", status: "completed", home: { strikerId: "aS", defenderId: "aD" }, away: { strikerId: "bS", defenderId: "bD" },
      goals: { aS: 4, aD: 2, bS: 3, bD: 1 }, createdAt: "", version: 1, seasonId: "s",
    };
    const deltas = computeMatchEloDeltas(match, roster);
    expect(deltas.map((delta) => delta.challengeDelta)).toEqual([8, 8, -8, -8]);
    expect(deltas[0].normalizedPerformanceDelta).toBe(3.5);
    expect(deltas[1].normalizedPerformanceDelta).toBeCloseTo(2.8, 10);
    expect(deltas[0].eloAfter).toBe(171.5); // 160 + (4 - 0.5) + 8
    expect(deltas[1].eloAfter).toBeCloseTo(50.8, 10);
  });
  it.each([true, false])("squadre 250 contro 270: differenza 20, vince la squadra da 250: %s", (homeWins) => {
    const roster = players.map((player, index) => ({
      ...player, currentElo: [120, 130, 130, 140][index],
      ratingMatches: 200, baselineMatches: 10, ratingPerformanceTotal: 9999, baselinePerformanceTotal: 65,
    }));
    const match: MatchRecord = {
      id: "250-270", status: "completed", ratingPolicy: "standard",
      home: {strikerId:"aS",defenderId:"aD"}, away: {strikerId:"bS",defenderId:"bD"},
      goals: homeWins ? {aS:5,aD:1,bS:3,bD:1} : {aS:3,aD:1,bS:5,bD:1},
      createdAt:"",version:1,seasonId:"s",
    };
    const deltas = computeMatchEloDeltas(match, roster);
    expect(deltas.map((event) => event.challengeDelta)).toEqual(homeWins ? [10,10,-10,-10] : [-6,-6,6,6]);
    const winner = deltas.find((event) => event.playerId === (homeWins ? "aS" : "bS"))!;
    expect(winner.performanceResultDelta).toBe(5); // Solo gol: niente +3, divisioni o x4.
    expect(winner.normalizedPerformanceDelta).toBe(5);
    expect(winner.eloAfter).toBe(homeWins ? 135 : 141);
    expect(winner.actualDelta).toBe(homeWins ? 15 : 11);
  });
});
