# Merici Musik

**English:** The music app of the Merici platform. Pupils practise music theory (note names, note values, rhythm, keys, intervals)
with generated exercises in three levels and get feedback on typical mistakes. Status: work in progress. UI and documentation are in German.

Merici Musik ist die Musik-App der Plattform. Die Kinder üben Musiktheorie mit erzeugten Aufgaben in drei Stufen
(Notennamen, Notenwerte, Rhythmus, Tonarten, Intervalle) und bekommen Rückmeldung auf typische Fehler. Die Übungen nutzen das gemeinsame
Aufgabenformat aller Fächer („luecken“) mit eigenen Bildern und Eingabefeldern für Musik. Notensatz und Tonhöhen kommen aus dem Paket [`packages/noten`](../../packages/noten).

Dazu kommt die gemeinsame Plattform ([`packages/kern`](../../packages/kern/README.md)): Klassen, Verteilen, Hausaufgaben,
Trainingspläne, Lernstand, Lob, Challenges und optional die Anmeldung über IServ.

## Stand

Work in Progress. Der Übungskatalog wird gerade aufgebaut. Technischer Kurzname ist `mericimusik` (Datenbankdatei
`mericimusik.sqlite`, Docker-Container, Speicherschlüssel im Browser).

## Lokal starten

Voraussetzung: Node.js 22.12 oder neuer.

```sh
npm install                 # im Wurzelordner des Repositorys
npm run dev -w apps/merici-musik
```

Die Oberfläche läuft unter <http://localhost:5173>, der API-Server auf Port 8787. Ohne `.env` startet der **Demo-Modus** mit Beispieldaten
und Anmeldung als Schüler:in oder Lehrkraft.

| Befehl | Zweck |
|---|---|
| `npm run dev` | Server und Vite im Entwicklungsmodus |
| `npm test` | Lint, Tests der Oberfläche, der Spiele, des Servers und des Kerns |
| `npm run test:content` | Selbsttest der Musik-Übungen |
| `npm run build` | Typprüfung und Produktions-Build |
| `npm start` | Produktionsserver (liest `.env`) |

## Aufbau

- `src/content/` – Übungsmodell: `BlockDef` (Generator je Seed), `Task` (Nutzlast `data`), Katalog `Buch > Kapitel > Abschnitt > Übung`; Musik-Inhalt in `src/content/musik/`, `musik/luecken.ts` übersetzt ihn ins gemeinsame Aufgabenformat ([`packages/luecken`](../../packages/luecken/README.md)).
- `src/ui/content/` – Darstellungen und Eingabefelder der Musik im gemeinsamen Format; `src/ui/exercise/` meldet die Ansicht an und zeigt früher gespeicherte Aufgaben.
- `src/ui/player.app.tsx` – Anschluss an den gemeinsamen Ablauf einer Übungsrunde (`packages/kern/src/ui/player/`: Runde, Pausieren, Rundenende).
- `server/` – Hono-API, SQLite (Schema in `server/db.ts`), IServ-SSO, MCP.

## Lizenz

Code: PolyForm Noncommercial 1.0.0, siehe [LICENSE](LICENSE). Inhalte (Übungen, Rückmeldetexte, Dokumentation, Bilder): CC BY-NC-SA 4.0, siehe
[LICENSE-CONTENT.md](../../LICENSE-CONTENT.md). Schriften und Bibliotheken: [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).
