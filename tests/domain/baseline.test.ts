import { describe, expect, it } from "vitest";
import { recalculateHistory, type HistoricalMatch } from "@/lib/domain/history";
import { newEntrantElo } from "@/lib/domain/elo";
import { createDraftMatch } from "@/lib/domain/match";
import type { Player, Role } from "@/types/domain";
import workbook from "../../data/imports/superlega.json";
import roster from "../../data/roster.example.json";

const players: Player[] = ["s1", "d1", "s2", "d2"].map((id, i) => ({ id, role: i % 2 ? "defender" : "striker", animal: id, city: "", displayName: id, active: true, currentElo: 100 }));
const baseline: HistoricalMatch = { id: "excel", status: "completed", ratingPolicy: "baseline", home: { strikerId: "s1", defenderId: "d1" }, away: { strikerId: "s2", defenderId: "d2" }, goals: { s1: 4, d1: 2, s2: 3, d2: 1 }, createdAt: "", historyOrder: 1, seasonId: "season", version: 1 };

describe("storico Excel come base per nuove partite", () => {
  it("prestazioni identiche mantengono la stessa media con presenze diverse", () => {
    const once = recalculateHistory([baseline], players);
    const twice = recalculateHistory([baseline,{...baseline,id:"second",historyOrder:2}], players);
    once.players.forEach((p) => expect(twice.players.find((other)=>other.id===p.id)?.currentElo).toBeCloseTo(p.currentElo,10));
    expect(twice.players[0].ratingMatches).toBe(2);
    expect(twice.events.find((e)=>e.matchId==="second"&&e.playerId==="s1")?.normalizedPerformanceDelta).toBe(0);
  });
  it("le nuove partite sommano punti personali e tabella senza alterare la base Excel", () => {
    const next = {...baseline,id:"new-loss",ratingPolicy:"standard" as const,historyOrder:2,goals:{s1:0,d1:0,s2:6,d2:0}};
    const result = recalculateHistory([baseline,next],players);
    const event = result.events.find((e)=>e.matchId===next.id&&e.playerId==="s1")!;
    expect(event.performanceResultDelta).toBe(-0.5);
    expect(event.normalizedPerformanceDelta).toBe(-0.5);
    expect(event.challengeDelta).toBe(-10);
    expect(event.eloAfter).toBe(96); // Base Excel 106.5 - 0.5 - 10
  });
  it("fissa la base dei nuovi ingressi e mantiene il limite zero", () => {
    const entrants=players.map((p)=>({...p,currentElo:96.66666666666667}));
    const entry=newEntrantElo(entrants);
    expect(entry).toBeCloseTo(86.66666666666667,10);
    expect(newEntrantElo([{...players[0],currentElo:4}])).toBe(0);
    expect(newEntrantElo([])).toBe(100);
    const reconstructed=recalculateHistory([], [{...players[0],initialElo:entry,currentElo:999}]);
    expect(reconstructed.players[0].currentElo).toBe(entry);
    expect(reconstructed.players[0].ratingMatches).toBe(0);
  });
  it("lo storico applica prestazione e risultato senza sfide", () => {
    const result = recalculateHistory([baseline], players);
    expect(result.events.every((event) => event.challengeDelta === 0)).toBe(true);
    expect(result.players.find((p) => p.id === "s1")?.currentElo).toBe(106.5);
    expect(result.players.find((p) => p.id === "d1")?.currentElo).toBeCloseTo(105.8, 8);
  });
  it("una partita nuova eredita la base Excel e applica le sfide senza duplicare lo storico", () => {
    const match: HistoricalMatch = { ...baseline, id: "new", ratingPolicy: "standard", historyOrder: undefined, completedAt: "2026-11-18T13:00:00Z" };
    const result = recalculateHistory([match, baseline], players);
    const next = result.events.find((e) => e.matchId === "new" && e.playerId === "s1")!;
    expect(next.eloBefore).toBe(106.5);
    expect(next.challengeDelta).toBe(6);
    expect(next.eloAfter).toBe(116);
    expect(result.events.filter((e) => e.matchId === "excel").every((e) => e.challengeDelta === 0)).toBe(true);
    expect(createDraftMatch({ id: "draft", home: baseline.home, away: baseline.away, seasonId: "season" }).ratingPolicy).toBe("standard");
  });
  it("mantiene il minimo zero anche per lo storico", () => {
    const games = Array.from({ length: 20 }, (_, i) => ({ ...baseline, id: `loss-${i}`, historyOrder: i, goals: { s1: 0, d1: 0, s2: 1000, d2: 0 } }));
    const result = recalculateHistory(games, players);
    expect(result.players.find((p) => p.id === "d1")?.currentElo).toBe(0);
    expect(result.events.every((e) => e.challengeDelta === 0 && e.eloAfter >= 0)).toBe(true);
  });
  it("le nuove regole non cambiano alcun evento Excel e le presenze Excel non diluiscono i nuovi punti", () => {
    const imported = Array.from({ length: 10 }, (_, index) => ({ ...baseline, id: `excel-${index}`, historyOrder: index + 1 }));
    const foundation = recalculateHistory(imported, players);
    const official = { ...baseline, id: "referee", ratingPolicy: "standard" as const, historyOrder: 11 };
    const withNewMatch = recalculateHistory([...imported, official], players);
    expect(withNewMatch.events.filter((event) => event.matchId !== official.id)).toEqual(foundation.events);
    const next = withNewMatch.events.find((event) => event.matchId === official.id && event.playerId === "s1")!;
    expect(next.eloBefore).toBe(106.5);
    expect(next.normalizedPerformanceDelta).toBe(3.5); // 4 gol - 0.5, senza divisione o moltiplicatore.
    expect(next.eloAfter).toBe(116);
    const reconstructed = recalculateHistory([...imported, official], withNewMatch.players);
    expect(reconstructed).toEqual(withNewMatch);
  });
  it("ogni nuova partita somma nuovamente tutti i punti personali, indipendentemente dalle presenze", () => {
    const first = { ...baseline, id: "new-1", ratingPolicy: "standard" as const, historyOrder: 2 };
    const second = { ...first, id: "new-2", historyOrder: 3 };
    const result = recalculateHistory([baseline, first, second], players);
    const event = result.events.find((event) => event.matchId === second.id && event.playerId === "s1")!;
    expect(event.normalizedPerformanceDelta).toBe(3.5);
    expect(event.actualDelta).toBe(3.5 + event.challengeDelta);
    expect(result.players[0].baselineMatches).toBe(1);
    expect(result.players[0].baselinePerformanceTotal).toBe(6.5);
  });
  it("normalizza i 30 risultati reali usando le sole presenze concluse", () => {
    const importedPlayers: Player[] = roster.map((p) => ({ id: p.legacyName, animal: p.username, city: "", displayName: p.username, role: p.role as Role, active: true, currentElo: 100 }));
    const matches: HistoricalMatch[] = workbook.matches.filter((m) => m.status === "completed").map((m) => {
      const team = (ids: string[]) => ({ strikerId: ids.find((id) => importedPlayers.find((p) => p.id === id)?.role === "striker")!, defenderId: ids.find((id) => importedPlayers.find((p) => p.id === id)?.role === "defender")! });
      return { id: `row-${m.sourceRow}`, status: "completed", ratingPolicy: "baseline", home: team(m.participants.slice(0, 2)), away: team(m.participants.slice(2)), goals: Object.fromEntries(m.participants.map((id, i) => [id, m.goals[i]!])), createdAt: "", historyOrder: m.sourceRow, seasonId: "excel", version: 1 };
    });
    const result = recalculateHistory(matches, importedPlayers);
    expect(result.events).toHaveLength(120);
    expect(result.events.every((e) => e.challengeDelta === 0)).toBe(true);
    const expected: Record<string, number> = { AIRAGHI: 100+96.5/11, VOLPARI: 100+79/8, PETILLO: 100+62.5/11, CILIBERTO: 100+61.5/10, BOTARELLI: 100+63.3/8, CHIODINI: 100+40.3/11, TARENZI: 100+23.5/8, BAGGETTO: 100+24.5/8, TRENTADUE: 100+14.5/11, BOLGIANI: 100+5.8/6, TAGLIAFERRI: 100+8.2/10, BRESCIANI: 100+3.5/6, ASTEGIANO: 100-5/6, DEIDIER: 100-20/6 };
    result.players.forEach((p) => expect(p.currentElo).toBeCloseTo(expected[p.id], 8));
  });
});
