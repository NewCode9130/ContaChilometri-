# Studio CCNA

Sito statico in italiano per studiare la CCNA. Non ha dipendenze né build: apri `index.html` nel browser.

- `js/rete.js`: calcoli IPv4 e IPv6, scenari di rete, disegno delle topologie, STP, confronto dei comandi Cisco
- `js/figure.js`: figure di lezioni e flashcard
- `js/argomenti.js`: i 16 argomenti (lezioni, configurazioni, flashcard, domande, laboratori)
- `js/esercizi.js`: generatori di esercizi, controllo delle risposte, simulazioni
- `js/memoria.js`: salvataggio dei progressi e statistiche
- `js/app.js`: pagine e navigazione

Prova automatica: `node test/prova.js`. Aggiungi l'id di un argomento per stampare le sue configurazioni, per esempio `node test/prova.js gre`.
