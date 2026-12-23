# Merici Informatik

**English:** The computer-science app of the Merici platform. Pupils learn how information is encoded (binary, Morse, Braille,
hexadecimal, colours, images) and learn programming in story-based courses with block-based and text-based editors (JavaScript,
Python, SQL). Status: work in progress. UI and documentation are in German.

Merici Informatik ist die Informatik-App der Plattform. Sie hat zwei Teile:

- **Kodierungen:** Übungen dazu, wie Zeichen, Zahlen, Farben und Bilder dargestellt werden (Binärkodierung, Morsecode,
  Brailleschrift, Hexadezimalkodierung, Farbkodierung, Bildkodierung, Winkeralphabet), in drei Stufen mit Rückmeldung auf typische Fehler.
  Die Übungen sind eine eigene Aufgabenart („kodier“) mit eigener Ansicht.
- **Kurse:** Programmierkurse in Welten (zum Beispiel Garten, Rakete, Schildkröte, Automat, Archiv, Musik, Pixel). Die Kinder lösen
  Levels mit Blöcken (Blockly) oder mit Text (JavaScript, Python, SQL) und sehen sofort, was ihr Programm tut. Der Code der Kurse liegt im Paket
  [`packages/kurse`](../../packages/kurse/README.md).

Dazu kommt die gemeinsame Plattform ([`packages/kern`](../../packages/kern/README.md)): Klassen, Verteilen, Hausaufgaben,
Trainingspläne, Lernstand, Lob, Challenges und optional die Anmeldung über IServ.

## So sieht es aus

![Informatik-Level mit Blockeditor](../../docs/screenshots/informatik-level.webp)
*Level in Nutrottos Garten.*

![Kodierungsaufgabe Morsecode: Finde den Fehler](../../docs/screenshots/informatik-morse.webp)
*Kodierungsaufgabe: Finde die verrutschte Gruppe im Morsecode.*

## Stand

Work in Progress. Die Kodierungs-Übungen und mehrere Welten sind spielbar, weitere Welten und Level entstehen. Das Levelformat
ist in [docs/LEVELFORMAT.md](docs/LEVELFORMAT.md) beschrieben (Schema: [docs/level.schema.json](docs/level.schema.json)).

Technischer Kurzname ist `nutrotto` (alter Name aus Kompatibilität; Datenbankdatei `nutrotto.sqlite`, Docker-Container, Speicherschlüssel im Browser).

## Lokal starten

Voraussetzung: Node.js 22.12 oder neuer.

```sh
npm install                 # im Wurzelordner des Repositorys
npm run dev:informatik        # oder in apps/merici-informatik: npm run dev
```

Die Oberfläche läuft unter <http://localhost:5173>, der API-Server auf Port 8787. Ohne `.env` startet der **Demo-Modus** mit Beispieldaten
und Anmeldung als Schüler:in oder Lehrkraft.

| Befehl | Zweck |
|---|---|
| `npm run dev` | Server und Vite im Entwicklungsmodus |
| `npm test` | Lint, Server-Tests, Tests des Kerns und der Kurse |
| `npm run test:content` | Selbsttest der Kodierungs-Übungen |
| `npm run audit:content` | Inhaltsprüfung der Kurse |
| `npm run build` | Typprüfung und Produktions-Build |
| `npm start` | Produktionsserver (liest `.env`) |

## Aufbau

- `src/content/` – neutrales Übungsmodell: `BlockDef` (Generator je Seed), `Task` (Nutzlast `data`), Katalog `Buch > Kapitel > Abschnitt > Übung`, Fortschritt (`progress.ts`), Übungsrunde (`session.ts`); `kodier/` enthält die Übungen, `kodier/luecken.ts` übersetzt sie ins gemeinsame Aufgabenformat ([`packages/luecken`](../../packages/luecken/README.md)).
- `src/ui/content/` – Darstellungen und Eingabefelder der Informatik im gemeinsamen Format; `src/ui/exercise/` meldet die Ansicht an und zeigt früher gespeicherte Aufgaben.
- `src/ui/player.app.tsx` – Anschluss an den gemeinsamen Ablauf einer Übungsrunde (`packages/kern/src/ui/player/`: Runde, Pausieren, Rundenende).
- `server/` – Hono-API, SQLite (Schema in `server/db.ts`), IServ-SSO, MCP, Einbindung der Kurse.
- Die Programmierkurse (Engine, Welten, Editoren, Kurs-API) liegen in `packages/kurse`.

## Besonderheiten

- **Kodierung ist keine Verschlüsselung:** Die Übungen heißen „codieren“ und „decodieren“. Es geht um die Darstellung von Information,
  nicht um Geheimhaltung.
- **Mehrere Aufgabenarten:** Kodierungs-Übungen und Kurs-Levels teilen sich Klassen, Verteilen, Lernstand und Lob, haben aber
  eigene Ansichten.
- **Betrieb** wie bei den anderen Apps: empfohlen im gemeinsamen Container [`apps/merici-alle`](../merici-alle/README.md) unter
  `…/informatik/` (Einstellungen nur für Informatik mit `INFORMATIK__` davor, Skripte über
  `docker exec -it merici node fach.mjs informatik <skript>`), sonst als eigener Docker-Container mit Konfiguration über `.env`
  (Vorlage `.env.example` der Mathe-App), Deploy-Hinweise in [docs/DEPLOY-SYNOLOGY.md](docs/DEPLOY-SYNOLOGY.md), Anmeldung in [docs/ISERV-SSO.md](docs/ISERV-SSO.md),
  MCP in [docs/MCP.md](docs/MCP.md).

## Lizenz

Code: PolyForm Noncommercial 1.0.0, siehe [LICENSE](LICENSE). Inhalte (Übungen, Rückmeldetexte, Dokumentation, Bilder): CC BY-NC-SA 4.0, siehe
[LICENSE-CONTENT.md](../../LICENSE-CONTENT.md). Schriften und Bibliotheken: [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).
