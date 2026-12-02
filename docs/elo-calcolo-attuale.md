# Calcolo ELO: base Excel e fase GAME

Regole concordate il **2 dicembre 2026**. La base storica rimane quella originale; le nuove partite dell’arbitro usano somme dirette.

## 1. Creazione della base personale da Excel

Ogni giocatore del roster originale parte da **100**.

Per ogni partita Excel completa calcoliamo i punti personali secondo il ruolo e aggiungiamo il risultato storico: **+3 vittoria, −3 sconfitta**.

### Attaccante

```text
punti personali = gol segnati − 0,5 se segna meno di 5 gol
punti partita Excel = punti personali + risultato storico (±3)
```

La penalità è una sola per partita. Da 5 gol compresi non si applica; non esiste un ulteriore bonus per aver superato la soglia.

### Difensore

```text
punti personali = 2 × gol personali
                 − 0,3 × gol subiti dalla squadra
                 + 1 se la squadra subisce meno di 4 gol
punti partita Excel = punti personali + risultato storico (±3)
```

Il bonus difesa vale con 0, 1, 2 o 3 subiti, non soltanto a porta inviolata.

### Normalizzazione della sola fase Excel

```text
base personale = max(0, 100 + somma punti partita Excel / presenze personali Excel)
```

Esempio: 65 punti in 10 presenze danno `100 + 65 / 10 = 106,5`.

Si dividono i punti maturati, non il totale comprensivo dei 100 iniziali. Contano soltanto le presenze concluse di quella persona: i 10 incontri incompleti del file non entrano nel calcolo. Senza presenze Excel la media vale zero.

Su queste partite non si applicano le sfide tra squadre. Il loro contributo rimane quello originale: le nuove regole GAME non modificano la base Excel.

## 2. Ogni nuova partita dell’arbitro: fase ELO GAME

```text
ELO dopo = max(0, ELO prima + punti personali + punti risultato della tabella)
```

I punti personali sono quelli di gol, soglia e difesa descritti sopra.

In questa fase:

- non si divide per il numero di partite, né nuove né storiche;
- non c’è un moltiplicatore ×4;
- non si aggiunge il ±3 fisso di vittoria/sconfitta: il risultato viene già conteggiato nella tabella;
- ogni partita aggiunge di nuovo tutti i propri punti personali e il risultato della tabella;
- si parte dall’ELO aggiornato alla fine della partita precedente, non ogni volta dalla base iniziale.

Le presenze rimangono disponibili nelle statistiche, ma non entrano nella formula GAME.

## 3. Confronto tra le squadre

Si fotografano gli ELO dei quattro giocatori prima di aggiornare chiunque.

```text
ELO squadra A = ELO attaccante A + ELO difensore A
ELO squadra B = ELO attaccante B + ELO difensore B

differenza = valore assoluto(ELO squadra A − ELO squadra B)
```

Si usa la **somma**, non la media. Quindi **250 contro 270 significa differenza 20**, non 10.

Fino a 10 compresi le squadre sono considerate alla pari. Oltre 10, quella con il totale più alto è favorita.

| Differenza tra somme ELO | Favorita vince | Favorita perde | Sfavorita vince | Sfavorita perde |
|---|---:|---:|---:|---:|
| Da 0 a 10 compresi: pari | +8 | −8 | +8 | −8 |
| Oltre 10, fino a 20 | +6 | −10 | +10 | −6 |
| Oltre 20, fino a 30 | +4 | −12 | +12 | −4 |
| Oltre 30, fino a 40 | +2 | −14 | +14 | −2 |
| Oltre 40 | +1 | −15 | +15 | −1 |

I valori valgono **per ciascun giocatore**. I due compagni ricevono lo stesso premio o penalità risultato; i punti personali restano distinti.

### Esempio: 250 contro 270

- Se vince la squadra da 270, ogni suo giocatore riceve **+6**, ogni avversario **−6**.
- Se vince quella da 250, ogni suo giocatore riceve **+10**, ogni avversario **−10**.

A questi valori si sommano separatamente i punti personali.

## 4. Esempio individuale completo

Squadre prima della partita:

```text
A: attaccante 120 + difensore 130 = 250
B: attaccante 130 + difensore 140 = 270
Differenza: 20. B favorita, A sfavorita.
```

A vince 6–4: attaccante A segna 5 gol, difensore A 1; attaccante B segna 3 gol, difensore B 1.

| Giocatore | ELO prima | Punti personali | Punti risultato | Variazione | ELO dopo |
|---|---:|---:|---:|---:|---:|
| Attaccante A | 120 | 5 | +10 | +15 | 135 |
| Difensore A | 130 | 2 − 1,2 = 0,8 | +10 | +10,8 | 140,8 |
| Attaccante B | 130 | 3 − 0,5 = 2,5 | −10 | −7,5 | 122,5 |
| Difensore B | 140 | 2 − 1,8 = 0,2 | −10 | −9,8 | 130,2 |

Non si aggiunge un altro ±3 e non si divide il risultato per le presenze.

Alla partita successiva le somme diventano **275,8 contro 252,7**. La nuova differenza è 23,1: A diventa favorita e si usa la fascia oltre 20 fino a 30. Non si riutilizza la vecchia differenza 20.

## 5. Minimo, storico e controlli

- ELO minimo zero: la perdita effettiva non può superare il rating disponibile.
- Il bonus/penalità risultato è uno scambio tra le squadre; i punti personali possono far aumentare o diminuire la somma complessiva dei rating.
- Contano soltanto partite concluse, senza pareggi. Bozze, partite annullate e incontri incompleti sono esclusi.
- Un nuovo giocatore senza Excel parte dal minimo ELO attivo meno 10, con limite zero; senza giocatori attivi si usa 100. La base viene fissata all’ingresso.
- Il riepilogo e lo storico mostrano i valori degli eventi salvati. Per Excel mostrano la media originale; per GAME mostrano punti personali diretti e risultato da tabella.
- Le correzioni dell’arbitro ricostruiscono cronologicamente il rating, rispettando la policy Excel/GAME di ciascuna partita.
- Gli arrotondamenti riguardano soltanto la visualizzazione.

## 6. Riferimenti tecnici

- [`elo.ts`](../src/lib/domain/elo.ts): `eloPersonalPerformance` calcola gol e bonus/malus personali; `eloPerformanceResultDelta` aggiunge il ±3 soltanto per Excel; `computeMatchEloDeltas` distingue media storica e somme GAME.
- [`trophies.ts`](../src/lib/domain/trophies.ts): coefficienti e tabella delle fasce.
- [`history.ts`](../src/lib/domain/history.ts): ricostruzione cronologica.
- [`baseline.test.ts`](../tests/domain/baseline.test.ts): verifica che la base Excel rimanga invariata.
- [`elo.test.ts`](../tests/domain/elo.test.ts): include espressamente le squadre da 250 e 270, in entrambe le possibilità di vittoria.

Il nome del vecchio campo `normalized_performance_delta` è mantenuto per compatibilità: in Excel contiene l’effetto della media, in GAME contiene i punti personali applicati direttamente. Non implica una normalizzazione delle nuove partite.

Questo documento sostituisce il precedente recap basato su media delle nuove partite e ×4. Il file `elo-confronto.md` resta un confronto storico e non descrive la formula GAME attuale.
