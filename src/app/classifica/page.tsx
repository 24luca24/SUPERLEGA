import { buildPairStandings } from "@/lib/domain/standings";
import { loadTournament } from "@/lib/server/tournament";
import { HistoryMatchElo } from "@/components/scoreboard/history-match-elo";
import { formatMatchEloDelta } from "@/components/scoreboard/match-elo-breakdown";
import { Suspense } from "react";

const matchDate = new Intl.DateTimeFormat("it-IT", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Zurich",
});

async function Standings() {
  const { matches, players } = await loadTournament({ includeEloEvents: true });
  const names = new Map(players.map((player) => [player.id, player.displayName]));
  const name = (id: string) => names.get(id) ?? id;
  const pairRows = buildPairStandings(matches);
  // loadTournament returns the official history in chronological order.
  const history = [...matches].reverse();

  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <h1 className="text-3xl text-gold sm:text-4xl">Classifica coppie</h1>
        {pairRows.length ? (
          <table className="mt-3 w-full table-fixed text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-text-muted">
              <tr>
                <th scope="col" className="w-8 py-3">#</th>
                <th scope="col" className="py-3">Coppia</th>
                <th scope="col" className="w-16 py-3 text-right">Partite</th>
                <th scope="col" className="w-14 py-3 text-right">Punti</th>
              </tr>
            </thead>
            <tbody>
              {pairRows.map((row, index) => (
                <tr key={row.key} className="border-t border-white/8">
                  <td className="py-3 align-middle tabular-nums text-text-muted">{index + 1}</td>
                  <td className="space-y-1 py-3 pr-2 font-medium [overflow-wrap:anywhere]">
                    {row.members.map((id) => <span key={id} className="block">{name(id)}</span>)}
                  </td>
                  <td className="py-3 text-right tabular-nums text-text-muted">{row.matches}</td>
                  <td className="py-3 text-right text-xl font-bold tabular-nums text-gold">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="mt-3 text-sm text-text-muted">La classifica sarà disponibile dopo la prima partita conclusa.</p>}
      </section>

      <section className="panel p-4">
        <h2 className="text-3xl text-gold sm:text-4xl">Storico partite</h2>
        <p className="mt-1 text-sm text-text-muted">Tutte le partite concluse, dalla più recente.</p>
        {history.length ? (
          <ol className="mt-4 space-y-3">
            {history.map((match) => {
              const homeGoals = (match.goals[match.home.strikerId] ?? 0) + (match.goals[match.home.defenderId] ?? 0);
              const awayGoals = (match.goals[match.away.strikerId] ?? 0) + (match.goals[match.away.defenderId] ?? 0);
              const participant = (id: string) => {
                const delta = match.eloDeltas.find((event) => event.playerId === id);
                return <span className="block">
                  <span className="block">{name(id)}</span>
                  {delta && <span data-player-elo={id} className={`block text-xs tabular-nums ${delta.actualDelta > 0 ? "text-green-400" : delta.actualDelta < 0 ? "text-red-400" : "text-text-muted"}`}>{formatMatchEloDelta(delta.actualDelta)} ELO</span>}
                </span>;
              };

              return (
                <li key={match.id} data-match-id={match.id} className="rounded-xl border border-white/8 bg-panel-soft p-3 sm:p-4">
                  <p className="mb-3 text-xs text-text-muted">
                    {match.ratingPolicy === "baseline" ? "Storico torneo" : "Partita ELO"}
                    {match.ratingPolicy === "baseline" && match.historyOrder !== undefined
                      ? ` · #${match.historyOrder}`
                      : match.completedAt && <> · <time dateTime={match.completedAt}>{matchDate.format(new Date(match.completedAt))}</time></>}
                  </p>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
                    <p className="min-w-0 space-y-1 text-sm font-medium [overflow-wrap:anywhere]">
                      {participant(match.home.strikerId)}
                      {participant(match.home.defenderId)}
                    </p>
                    <strong aria-label={`Risultato ${homeGoals} a ${awayGoals}`} className="whitespace-nowrap text-xl tabular-nums text-gold sm:text-2xl">{homeGoals} – {awayGoals}</strong>
                    <p className="min-w-0 space-y-1 text-right text-sm font-medium [overflow-wrap:anywhere]">
                      {participant(match.away.strikerId)}
                      {participant(match.away.defenderId)}
                    </p>
                  </div>
                  <HistoryMatchElo match={match} names={Object.fromEntries([match.home.strikerId, match.home.defenderId, match.away.strikerId, match.away.defenderId].map((id) => [id, name(id)]))} />
                </li>
              );
            })}
          </ol>
        ) : <p className="mt-4 text-sm text-text-muted">Nessuna partita conclusa.</p>}
      </section>
    </div>
  );
}

export default function ClassificaPage() {
  return <Suspense fallback={<p>Caricamento classifica e storico…</p>}><Standings /></Suspense>;
}
