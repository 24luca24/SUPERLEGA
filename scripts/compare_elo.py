"""Reproduce the supplied Python formula against the confirmed Excel roster.

No challenge exchange and no zero floor, exactly as implemented in the snippet.
This creates a report only; it never modifies official ratings or the database.
"""
import json
from decimal import Decimal
from pathlib import Path

workbook = json.loads(Path('data/imports/superlega.json').read_text())
roster = json.loads(Path('data/roster.example.json').read_text())
roles = {player['legacyName']: player['role'] for player in roster}
ratings = {name: Decimal(100) for name in roles}
points = {name: Decimal(0) for name in roles}
counts = {name: 0 for name in roles}
minimum_seen = Decimal(100)
completed = 0
for match in workbook['matches']:
    if match['status'] != 'completed':
        continue
    completed += 1
    totals = [sum(match['goals'][:2]), sum(match['goals'][2:])]
    for index, name in enumerate(match['participants']):
        goals = match['goals'][index]
        conceded = totals[1 - index // 2]
        team = totals[index // 2]
        outcome = 2 if team > conceded else -2 if team < conceded else 0
        if roles[name] == 'striker':
            performance = Decimal(goals) - (Decimal('0.5') if goals < 4 else 0)
        else:
            performance = 2 * Decimal(goals) - Decimal('0.3') * conceded + (Decimal('0.5') if conceded < 4 else 0)
        ratings[name] += performance + outcome
        normalized_outcome = 3 if team > conceded else -3
        normalized_performance = (
            Decimal(goals) - (Decimal('0.5') if goals < 5 else 0)
            if roles[name] == 'striker'
            else 2 * Decimal(goals) - Decimal('0.3') * conceded + (1 if conceded < 4 else 0)
        )
        points[name] += normalized_performance + normalized_outcome
        counts[name] += 1
        minimum_seen = min(minimum_seen, ratings[name])

current = json.loads(Path('data/imports/elo-preview.json').read_text())
if current['sourceSha256'] != workbook['sha256']:
    raise ValueError('Il report ufficiale si riferisce a un altro Excel.')
comparison = [{
    'legacyName': player['legacyName'], 'username': player['username'], 'role': player['role'],
    'currentElo': player['elo'], 'pythonElo': float(ratings[player['legacyName']]),
    'difference': float(Decimal(str(player['elo'])) - ratings[player['legacyName']]),
    'matches': counts[player['legacyName']],
    'normalizedReferenceElo': float(Decimal(100) + points[player['legacyName']] / counts[player['legacyName']]),
} for player in current['players']]
result = {
    'sourceSha256': workbook['sha256'], 'completedMatches': completed,
    'minimumPythonEloSeen': float(minimum_seen),
    'differences': ['Il Python non implementa la sfida per ruolo della regola 8.', 'Il Python originale non applica il limite inferiore zero.', 'Il nuovo regolamento usa medie per presenza, soglia attaccanti 5, risultato ±3 e bonus difesa 1.'],
    'players': comparison,
}
if any(abs(p['currentElo'] - p['normalizedReferenceElo']) > 1e-10 for p in comparison):
    raise ValueError('Il calcolo normalizzato non coincide con il riferimento indipendente.')
Path('data/imports/elo-comparison.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
lines = ['# Confronto ELO', '',
    'Stesse 30 partite complete e stessi ruoli. Confronto tra il Python originale cumulativo e il regolamento normalizzato aggiornato.', '',
    'ELO = 100 + media dei punti prestazione/risultato. Attaccanti: penalità −0,5 sotto 5 gol; difensori: bonus +1 sotto 4 subiti; risultato ±3. Gli incontri non conclusi sono esclusi. Le nuove partite aggiornano la stessa media e aggiungono separatamente gli scambi sfida. La colonna di riferimento applica la nuova formula in Python Decimal in modo indipendente.', '',
    '| Giocatore | Partite | Normalizzato | Riferimento Decimal | Python originale |', '|---|---:|---:|---:|---:|']
for player in comparison:
    number = lambda value: f'{value:.1f}'.replace('.', ',')
    lines.append(f"| {player['username']} | {player['matches']} | {number(player['currentElo'])} | {number(player['normalizedReferenceElo'])} | {number(player['pythonElo'])} |")
lines += ['', 'Questo confronto non aggiorna il database. Non è una seconda classifica ufficiale.', '']
Path('docs/elo-confronto.md').write_text('\n'.join(lines))
print(f'Confrontati {len(comparison)} giocatori su {completed} risultati. Nessuna modifica al DB.')
