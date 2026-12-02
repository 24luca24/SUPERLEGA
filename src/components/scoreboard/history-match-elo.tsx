"use client";

import { useState } from "react";
import { MatchEloBreakdown, formatMatchElo, formatMatchEloDelta } from "./match-elo-breakdown";
import type { MatchRecord, PlayerEloDelta } from "@/types/domain";

interface Props {
  match: MatchRecord & { eloDeltas: PlayerEloDelta[] };
  names: Record<string, string>;
}

export function HistoryMatchElo({ match, names }: Props) {
  const [open, setOpen] = useState(false);
  const participants = [match.home.strikerId, match.home.defenderId, match.away.strikerId, match.away.defenderId];

  return (
    <details className="mt-3 border-t border-white/10" onToggle={(event) => {
      if (event.target === event.currentTarget) setOpen(event.currentTarget.open);
    }}>
      <summary aria-label={`Dettagli ELO partita ${match.id}`} className="min-h-11 cursor-pointer py-3 text-sm text-gold">
        ELO e calcoli dei giocatori
      </summary>
      {open && <div className="space-y-3 pb-1">
        {match.ratingPolicy === "baseline" && <p className="text-xs leading-5 text-text-muted">Valori originali dello storico Excel: media storica senza ×4 e senza sfide.</p>}
        {participants.map((id, index) => {
          const delta = match.eloDeltas.find((event) => event.playerId === id);
          const name = names[id] ?? id;
          return (
            <article key={id} data-player-id={id} className="min-w-0 rounded-xl border border-white/8 bg-panel p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold [overflow-wrap:anywhere]">{name}</h3>
                  <p className="text-xs text-text-muted">Squadra {index < 2 ? "A" : "B"} · {index % 2 === 0 ? "Attaccante" : "Difensore"} · {match.goals[id] ?? 0} gol</p>
                </div>
                {delta && <strong className={`shrink-0 tabular-nums ${delta.actualDelta > 0 ? "text-green-400" : delta.actualDelta < 0 ? "text-red-400" : "text-text-muted"}`}>{formatMatchEloDelta(delta.actualDelta)} ELO</strong>}
              </div>
              {delta ? <>
                <p className="mt-2 text-sm tabular-nums">ELO {formatMatchElo(delta.eloBefore)} → {formatMatchElo(delta.eloAfter)}</p>
                <MatchEloBreakdown match={match} role={index % 2 === 0 ? "striker" : "defender"} playerName={name} delta={delta} deltas={match.eloDeltas} />
              </> : <p className="mt-2 text-xs text-text-muted">Calcolo ELO non disponibile per questa partita.</p>}
            </article>
          );
        })}
      </div>}
    </details>
  );
}
