import { SUPERLEGA_ELO_CONFIG } from "@/lib/domain/trophies";

export function EloRules() {
  const rules = SUPERLEGA_ELO_CONFIG;

  return (
    <details className="panel min-w-0 p-4">
      <summary className="cursor-pointer">Come funziona l’ELO?</summary>
      <div className="mt-4 space-y-4 text-sm leading-6 text-text-muted">
        <p className="rounded-xl bg-panel-soft p-3 font-semibold text-text-primary">
          ELO = base personale da Excel + {rules.performanceMultiplier} × media delle nuove partite + saldo sfide. Il minimo è {rules.minimumElo}.
        </p>
        <p>
          La base personale è l’ELO ottenuto dallo storico Excel con il calcolo originale: resta invariata quando giochi nuove partite.
          Per la nuova media sommiamo soltanto i punti prestazione e risultato delle partite concluse dell’arbitro
          e dividiamo soltanto per le presenze in queste nuove partite.
          Moltiplichiamo questa media per {rules.performanceMultiplier} per rendere più visibili le differenze di rendimento,
          senza premiare il solo numero di presenze. La nuova media si aggiorna dopo ogni partita dell’arbitro;
          prima della prima nuova partita vale zero. Le presenze Excel non entrano in questa media.
        </p>
        <div>
          <h3 className="text-xl text-gold">Punti per ogni partita</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li><strong className="text-text-primary">Attaccanti:</strong> +1 per ogni gol personale; −0,5 se segnano meno di 5 gol.</li>
            <li><strong className="text-text-primary">Difensori:</strong> +2 per ogni gol personale; −0,3 per ogni gol subito dalla squadra; +1 se la squadra subisce meno di 4 gol.</li>
            <li><strong className="text-text-primary">Entrambi i ruoli:</strong> +3 per la vittoria, −3 per la sconfitta. Questi punti entrano nella media insieme alla prestazione.</li>
          </ul>
        </div>
        <div>
          <h3 className="text-xl text-gold">Sfida tra coppie</h3>
          <p className="mt-2">
            Prima della partita calcoliamo la media ELO dei due componenti di ciascuna coppia.
            La differenza tra queste due medie determina la fascia: fino a 10 punti compresi le coppie sono considerate alla pari.
            Oltre 10, quella con la media più alta è favorita. Vincere da favorita vale meno; battere una coppia più forte vale di più.
            Perdere contro una coppia più debole costa più punti.
          </p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-white/10" role="region" aria-label="Tabella punti sfida ELO" tabIndex={0}>
            <table className="w-full min-w-[32rem] text-left text-xs sm:text-sm">
              <caption className="sr-only">Variazioni sfida per ciascun giocatore, in base alla differenza tra le medie ELO delle coppie</caption>
              <thead className="bg-panel-soft text-text-primary">
                <tr>
                  <th scope="col" className="p-3">Differenza ELO</th>
                  <th scope="col" className="p-3 text-right">Favorita vince</th>
                  <th scope="col" className="p-3 text-right">Favorita perde</th>
                  <th scope="col" className="p-3 text-right">Sfavorita vince</th>
                  <th scope="col" className="p-3 text-right">Sfavorita perde</th>
                </tr>
              </thead>
              <tbody>
                {rules.challengeBands.map((band) => (
                  <tr key={band.label} className="border-t border-white/10">
                    <th scope="row" className="p-3 font-medium">{band.label}</th>
                    <td className="p-3 text-right tabular-nums">+{band.favoriteWin}</td>
                    <td className="p-3 text-right tabular-nums">−{band.underdogWin}</td>
                    <td className="p-3 text-right tabular-nums">+{band.underdogWin}</td>
                    <td className="p-3 text-right tabular-nums">−{band.favoriteWin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3">
            I punti della tabella valgono per ciascun componente: i due vincitori ricevono lo stesso bonus e i due sconfitti
            perdono lo stesso importo. Gli scambi si sommano nel saldo sfide e non vengono divisi per le presenze né moltiplicati per {rules.performanceMultiplier}.
          </p>
          <p className="mt-2">
            Esempio: media 130 contro media 105, differenza 25. Se vince la favorita, ogni vincitore riceve +4 e ogni sconfitto −4.
            Se vince la sfavorita, ogni vincitore riceve +12 e ogni sconfitto −12.
            La variazione ELO totale include anche il cambiamento della media personale: può quindi essere diversa dai punti della tabella,
            e una vittoria non garantisce da sola un aumento del rating.
          </p>
        </div>
        <div>
          <h3 className="text-xl text-gold">Storico e nuovi ingressi</h3>
          <p className="mt-2">
            La base del roster originale è {rules.baseElo} più la media originale dei punti dello storico Excel, con minimo zero e senza ×{rules.performanceMultiplier}.
            I nuovi giocatori, senza storico Excel, partono dall’ELO attivo più basso meno {rules.newcomerOffset},
            con minimo {rules.minimumElo}; questa base resta fissata all’ingresso.
            Le regole nuove non vengono applicate alle partite Excel: nessun moltiplicatore e nessuno scambio sfida sullo storico.
            Soltanto le partite dell’arbitro aggiornano la nuova media ×{rules.performanceMultiplier} e il saldo sfide.
            Contano solo gli incontri conclusi: bozze, partite annullate e incontri senza risultato non contano. Non sono ammessi pareggi.
            Le correzioni e le eliminazioni ricalcolano gli ELO nell’ordine dello storico, usando ogni volta i rating prima della partita.
            I calcoli mantengono la precisione; gli arrotondamenti sono solo di visualizzazione.
          </p>
        </div>
      </div>
    </details>
  );
}
