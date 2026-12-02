import { SUPERLEGA_ELO_CONFIG } from "@/lib/domain/trophies";

export function EloRules() {
  const rules = SUPERLEGA_ELO_CONFIG;
  return (
    <details className="panel min-w-0 p-4">
      <summary className="cursor-pointer">Come funziona l’ELO?</summary>
      <div className="mt-4 space-y-4 text-sm leading-6 text-text-muted">
        <p className="rounded-xl bg-panel-soft p-3 font-semibold text-text-primary">
          Nuove partite: ELO dopo = ELO prima + punti personali + punti risultato della tabella. Minimo {rules.minimumElo}.
        </p>
        <div>
          <h3 className="text-xl text-gold">1. Base originale da Excel</h3>
          <p className="mt-2">
            Ogni giocatore del roster originale parte da {rules.baseElo}. Sommiamo i suoi punti personali e i punti risultato dello storico,
            poi dividiamo questi punti per le sue presenze Excel concluse. La base personale è quindi 100 + media originale Excel,
            con minimo zero. Nello storico la vittoria vale +3 e la sconfitta −3; non si applicano le sfide della tabella.
            Questa base resta invariata quando giochi nuove partite.
          </p>
        </div>
        <div>
          <h3 className="text-xl text-gold">2. Punti personali nelle nuove partite</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li><strong className="text-text-primary">Attaccanti:</strong> +1 per gol personale; −0,5 se segnano meno di 5 gol.</li>
            <li><strong className="text-text-primary">Difensori:</strong> +2 per gol personale; −0,3 per gol subito dalla squadra; +1 se la squadra subisce meno di 4 gol.</li>
          </ul>
          <p className="mt-2">
            Ogni nuova partita dell’arbitro somma questi punti direttamente all’ELO precedente: nessuna normalizzazione per presenze e nessun ×4.
            Il premio o la penalità per il risultato viene dalla tabella: non si aggiunge anche il ±3 dello storico Excel.
            Dalla seconda nuova partita si parte dal rating già aggiornato nella precedente.
          </p>
        </div>
        <div>
          <h3 className="text-xl text-gold">3. Sfida tra coppie</h3>
          <p className="mt-2">
            Prima della partita sommiamo gli ELO dei due componenti di ciascuna squadra.
            Una squadra da 250 contro una da 270 ha 20 punti di differenza: quella da 270 è favorita.
            Fino a 10 punti compresi le squadre sono considerate alla pari.
          </p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-white/10" role="region" aria-label="Tabella punti sfida ELO" tabIndex={0}>
            <table className="w-full min-w-[32rem] text-left text-xs sm:text-sm">
              <caption className="sr-only">Variazioni risultato per ciascun giocatore, in base alla differenza tra le somme ELO delle squadre</caption>
              <thead className="bg-panel-soft text-text-primary"><tr>
                <th scope="col" className="p-3">Differenza ELO</th>
                <th scope="col" className="p-3 text-right">Favorita vince</th>
                <th scope="col" className="p-3 text-right">Favorita perde</th>
                <th scope="col" className="p-3 text-right">Sfavorita vince</th>
                <th scope="col" className="p-3 text-right">Sfavorita perde</th>
              </tr></thead>
              <tbody>{rules.challengeBands.map((band) => <tr key={band.label} className="border-t border-white/10">
                <th scope="row" className="p-3 font-medium">{band.label}</th>
                <td className="p-3 text-right tabular-nums">+{band.favoriteWin}</td>
                <td className="p-3 text-right tabular-nums">−{band.underdogWin}</td>
                <td className="p-3 text-right tabular-nums">+{band.underdogWin}</td>
                <td className="p-3 text-right tabular-nums">−{band.favoriteWin}</td>
              </tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3">
            I punti della tabella valgono per ciascun componente, con lo stesso importo per entrambi i compagni.
            Nell’esempio 250 contro 270, se vince la squadra da 270 ogni vincitore riceve +6 e ogni sconfitto −6;
            se vince quella da 250 ogni vincitore riceve +10 e ogni sconfitto −10.
            Questi punti si sommano ai punti personali di gol e difesa, senza divisioni o moltiplicatori.
          </p>
          <p className="mt-2">
            Esempio individuale: attaccante da 120 ELO, nella squadra da 250, segna 5 gol e vince contro quella da 270:
            120 + 5 personali + 10 risultato = 135 ELO.
          </p>
        </div>
        <p>
          I nuovi giocatori senza storico entrano al minimo ELO attivo meno {rules.newcomerOffset}, con minimo zero; la loro base resta fissata all’ingresso.
          Contano solo le partite concluse, senza pareggi. Le correzioni dell’arbitro ricostruiscono i rating in ordine cronologico,
          mantenendo il calcolo originale Excel. I calcoli mantengono la precisione; gli arrotondamenti sono solo di visualizzazione.
        </p>
      </div>
    </details>
  );
}
