import { ChevronDown } from "lucide-react";
import { SUPERLEGA_ELO_CONFIG } from "@/lib/domain/trophies";
import type { MatchRecord, PlayerEloDelta, Role } from "@/types/domain";

export const formatMatchElo = (value: number) => value.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatMatchEloDelta = (value: number) => {
  const rounded = Math.abs(value) < 0.005 ? 0 : value;
  return `${rounded > 0 ? "+" : rounded < 0 ? "−" : ""}${formatMatchElo(Math.abs(rounded))}`;
};
const number = formatMatchElo;
const signed = formatMatchEloDelta;
const color = (value: number) => value > 0 ? "text-green-400" : value < 0 ? "text-red-400" : "text-text-muted";

interface Props {
  match: MatchRecord;
  role: Role;
  playerName: string;
  delta: PlayerEloDelta;
  deltas: PlayerEloDelta[];
}

export function MatchEloBreakdown({ match, role, playerName, delta, deltas }: Props) {
  const rules = SUPERLEGA_ELO_CONFIG;
  const homeIds = [match.home.strikerId, match.home.defenderId];
  const awayIds = [match.away.strikerId, match.away.defenderId];
  const isHome = homeIds.includes(delta.playerId);
  const ownIds = isHome ? homeIds : awayIds;
  const opponentIds = isHome ? awayIds : homeIds;
  const goals = match.goals[delta.playerId] ?? 0;
  const score = (ids: string[]) => ids.reduce((sum, id) => sum + (match.goals[id] ?? 0), 0);
  const conceded = score(opponentIds);
  const won = score(ownIds) > conceded;
  const isBaseline = match.ratingPolicy === "baseline";
  const goalRate = role === "striker" ? rules.strikerGoalBonus : rules.defenderGoalBonus;
  const performance = [{ label: "Gol personali", calculation: `${goals} × ${goalRate}`, points: goals * goalRate }];
  if (role === "striker") {
    performance.push({
      label: `Soglia di ${rules.strikerGoalThreshold} gol`,
      calculation: goals < rules.strikerGoalThreshold ? `Meno di ${rules.strikerGoalThreshold} gol` : "Soglia raggiunta",
      points: goals < rules.strikerGoalThreshold ? -rules.strikerUnderThresholdPenalty : 0,
    });
  } else {
    performance.push({ label: "Gol subiti dalla squadra", calculation: `${conceded} × −${rules.defenderConcededPenalty.toLocaleString("it-IT")}`, points: -conceded * rules.defenderConcededPenalty });
    performance.push({ label: "Bonus difesa", calculation: conceded < 4 ? "Meno di 4 gol subiti" : "Almeno 4 gol subiti", points: conceded < 4 ? rules.defenderUnderFourConcededBonus : 0 });
  }
  if (isBaseline) performance.push({ label: "Risultato", calculation: won ? "Vittoria" : "Sconfitta", points: won ? rules.winBonus : -rules.lossPenalty });

  // Use the event's pre-match snapshot, including after saving: current ratings may already have changed.
  const before = new Map(deltas.map((event) => [event.playerId, event.eloBefore]));
  const hasTeamSnapshot = [...ownIds, ...opponentIds].every((id) => before.has(id));
  const total = (ids: string[]) => ids.reduce((sum, id) => sum + before.get(id)!, 0);
  const ownTotal = hasTeamSnapshot ? total(ownIds) : 0;
  const opponentTotal = hasTeamSnapshot ? total(opponentIds) : 0;
  const gap = Math.abs(ownTotal - opponentTotal);
  const band = rules.challengeBands.find((band) => gap <= band.maxGap)!;
  const standing = gap <= rules.challengeBands[0].maxGap ? "Coppie alla pari" : ownTotal > opponentTotal ? "La tua coppia era favorita" : "La tua coppia era sfavorita";
  const minimumEffect = delta.actualDelta - delta.totalRequestedDelta;

  return (
    <details className="group mt-3 border-t border-white/10 pt-1">
      <summary aria-label={`Calcolo ELO di ${playerName}`} className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm text-gold [&::-webkit-details-marker]:hidden">
        Come si calcola l’ELO
        <ChevronDown size={16} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-4 pb-1 text-sm">
        <section aria-label={`Punti partita di ${playerName}`}>
          <h4 className="text-lg">{isBaseline ? "1. Punti della partita" : "1. Punti personali"}</h4>
          <dl className="mt-2 space-y-2">
            {performance.map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-text-muted">{row.label}<span className="block text-xs">{row.calculation}</span></dt>
                <dd className="shrink-0 tabular-nums">{signed(row.points)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3 border-t border-white/10 pt-2 font-semibold">
              <dt>{isBaseline ? "Totale punti partita" : "Totale punti personali"}</dt><dd className="tabular-nums">{signed(delta.performanceResultDelta)}</dd>
            </div>
          </dl>
        </section>
        <section aria-label={`Contributo prestazione di ${playerName}`}>
          <h4 className="text-lg">{isBaseline ? "2. Effetto della media" : "2. Punti applicati all’ELO"}</h4>
          <p className="mt-1 text-xs leading-5 text-text-muted">
            {isBaseline ? "Lo storico Excel usa la media originale, senza moltiplicatore." : "I punti personali di questa partita si sommano direttamente all’ELO precedente. Non vengono divisi per le presenze né moltiplicati. Il risultato è premiato o penalizzato dalla tabella, senza aggiungere anche il ±3 dello storico Excel."}
          </p>
          <p className="mt-2 flex justify-between gap-3"><span>{isBaseline ? "Variazione media storica" : "Punti personali applicati"}</span><strong className={`tabular-nums ${color(delta.normalizedPerformanceDelta)}`}>{signed(delta.normalizedPerformanceDelta)}</strong></p>
        </section>
        <section aria-label={`Sfida di ${playerName}`}>
          <h4 className="text-lg">3. Sfida tra coppie</h4>
          {isBaseline ? <p className="mt-1 text-xs text-text-muted">Nessuna sfida applicata allo storico Excel.</p> : hasTeamSnapshot && <>
            <dl className="mt-2 space-y-1 text-xs text-text-muted">
              <div className="flex justify-between gap-3"><dt>Totale ELO della tua squadra prima</dt><dd className="shrink-0 tabular-nums">{number(ownTotal)}</dd></div>
              <div className="flex justify-between gap-3"><dt>Totale ELO avversari prima</dt><dd className="shrink-0 tabular-nums">{number(opponentTotal)}</dd></div>
              <div className="flex justify-between gap-3"><dt>Differenza ELO</dt><dd className="shrink-0 tabular-nums">{number(gap)}</dd></div>
            </dl>
            <p className="mt-2 text-xs text-text-muted">{standing} · Fascia: {band.label}.</p>
          </>}
          <p className="mt-2 flex justify-between gap-3"><span>{won ? "Bonus sfida" : "Penalità sfida"}</span><strong className={`tabular-nums ${color(delta.challengeDelta)}`}>{signed(delta.challengeDelta)}</strong></p>
          {!isBaseline && <p className="mt-1 text-xs text-text-muted">Stesso importo per entrambi i compagni; si somma direttamente ai punti personali.</p>}
        </section>
        <section aria-label={`Variazione ELO totale di ${playerName}`} className="rounded-lg border border-white/10 bg-panel p-3">
          <dl className="space-y-2">
            <div className="flex justify-between gap-3"><dt>ELO prima</dt><dd className="tabular-nums">{number(delta.eloBefore)}</dd></div>
            <div className="flex justify-between gap-3"><dt>{isBaseline ? "Effetto media storica" : "Punti personali"}</dt><dd className="tabular-nums">{signed(delta.normalizedPerformanceDelta)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Effetto sfida</dt><dd className="tabular-nums">{signed(delta.challengeDelta)}</dd></div>
            {Math.abs(minimumEffect) > 1e-8 && <div className="flex justify-between gap-3"><dt>Effetto del minimo zero</dt><dd className="tabular-nums">{signed(minimumEffect)}</dd></div>}
            <div className="flex justify-between gap-3 border-t border-white/10 pt-2 font-semibold"><dt>ELO dopo</dt><dd className="tabular-nums">{number(delta.eloAfter)}</dd></div>
            <div className="flex justify-between gap-3 font-semibold"><dt>Variazione totale</dt><dd className={`tabular-nums ${color(delta.actualDelta)}`}>{signed(delta.actualDelta)}</dd></div>
          </dl>
        </section>
        <p className="text-xs leading-5 text-text-muted">Valori mostrati con due decimali; i calcoli mantengono la precisione completa.</p>
      </div>
    </details>
  );
}
