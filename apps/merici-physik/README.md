# Merici Physik

**English:** The physics app of the Merici platform. Besides generated exercises with targeted feedback it contains interactive
simulations (thread-beam tube, interference, induction, capacitor, RC circuit, oscillating circuit and more) that pupils
read values from and experiment with. Status: work in progress. UI and documentation are in German.

Merici Physik ist die Physik-App der Plattform. Neben den Aufgaben mit Rückmeldung auf typische Fehler gibt es interaktive
Simulationen, an denen Kinder messen, ablesen und ausprobieren. Technik und Darstellungen (Lücken, Auswahl, Zuordnen, Tabellen,
Koordinatensystem, Skizzen, Wirkungsketten) sind fertig; die Inhalte wachsen.

Technischer Kurzname ist `angelektron` (alter Name aus Kompatibilität; Datenbankdatei, Docker-Container, Speicherschlüssel im Browser).

## Inhalte und Stand

| Bereich | Stand |
|---|---|
| Energie (Jahrgang 7) | Energieformen, Wandler, Ketten, Energiekonten, Bildvergleiche; weitgehend ausgebaut |
| Jahrgang 11 | Kinematik, Dynamik, Energieerhaltung; im Aufbau |
| Jahrgang 12 | elektrisches und magnetisches Feld, Induktion, Kondensator; im Aufbau |
| Simulationen | Fadenstrahlrohr, Beugung, Interferenz, Induktion, Kondensator, RC-Glied, Schwingkreis, Fotoeffekt, Franck-Hertz-Versuch, Potenzialtopf, Spektrometer (`src/sim/`) |

Die Aufteilung ist eine eigene Ordnung und ersetzt keinen Lehrplan.

## So sieht es aus

![Physik-Simulation zum Doppelspalt und Gitter](../../docs/screenshots/physik-simulation.webp)
*Simulation mit Aufgabe und Messwerten (Doppelspalt und Gitter).*

![Physik-Aufgabe: Energiekette bauen](../../docs/screenshots/physik-energiekette.webp)
*Aufgabe „Energiekette bauen“.*

## Was die App kann

**Für Schülerinnen und Schüler**

- Die App ist für das iPad gemacht. Sie läuft im Browser und wird nicht installiert. Angemeldet wird mit dem IServ-Konto der Schule (Single Sign-on).
- **Eingaben sitzen in der Aufgabe:** Lücken im Satz oder in der Tabelle, Auswahl, Zuordnen, Sortieren, Punkte und Kurven im Koordinatensystem, Skizzen.
- **Drei Stufen** je Übung (leicht, mittel, schwer); die Kinder wählen die Stufe selbst.
- **Zwei Versuche je Schritt:** Nach dem ersten Fehler kommt ein Tipp, nach dem zweiten zeigt die App die Lösung mit Lösungsweg. Typische Fehler werden erkannt und erklärt.

**Für Lehrkräfte**

- Klassen kommen beim Login aus den IServ-Gruppen; Klassen lassen sich mit anderen Lehrkräften teilen.
- Übungen zuweisen (freiwillig oder als Hausaufgabe mit Termin am Tag der Physikstunde), Aufgabenserien und Trainingspläne zusammenstellen.
- Dashboard, Lernstand je Klasse und Kind, Rückmeldungen, Loben, Gesprächsbogen.
- Aufgaben-Werkstatt: Übungen als JSON-Vorlage (auch mit KI-Hilfe) schreiben, testen und freigeben ([Format](docs/WERKSTATT-FORMAT.md)).
- MCP-Zugang für Claude Code ([docs/MCP.md](docs/MCP.md)).

## Aufbau der Inhalte

Jahrgang → Kapitel → Abschnitt → Block (genau eine Kompetenz, in drei Stufen). Den Katalog bilden die Bücher in `src/content/index.ts` (`books`); zu jedem Block gehört ein Generator in `src/content/blocks/` (eingetragen in `src/content/blocks/index.ts`) oder eine Werkstatt-Vorlage. **Block-IDs sind dauerhaft**, sie stehen in der Datenbank.

Alle Darstellungen sind unter `#/dev` und `#/dev/galerie` mit Beispielen zu sehen; ihre Referenz steht in [docs/INHALTSTYPEN.md](docs/INHALTSTYPEN.md).

## Technik

| Teil | Technik | Ort |
|---|---|---|
| Oberfläche | React 19, TypeScript, Vite | `src/` |
| Server | Hono auf Node.js, IServ-Anmeldung über OpenID Connect | `server/` |
| Datenbank | SQLite über `node:sqlite` (eine Datei) | `DATABASE_PATH`, Standard `data/angelektron.sqlite` |
| Betrieb | ein Docker-Container (Server liefert API und Oberfläche aus), allein oder im gemeinsamen Container `apps/merici-alle` | `Dockerfile`, `docker-compose.yml` |

| Teil | Ort |
|---|---|
| Aufgabenformat (Inhaltsbaum mit Lücken, Schritte) | `src/content/types.ts` |
| Prüfung, Fortschritt, Übungsrunde | `src/content/check.ts`, `progress.ts`, `session.ts` |
| Darstellungen | `src/ui/content/` |
| Aufgaben-Player | `packages/kern/src/ui/player/` (Anschluss: `src/ui/player.app.tsx`) |
| API-Vertrag zwischen App und Server | `src/shared/api-types.ts` |
| Werkstatt (Vorlagen, Prüflauf) | `src/content/workshop/` |

## Entwicklung

Voraussetzung: Node.js 22.12+ mit npm.

    npm install
    npm run dev       # im Wurzelordner des Repositorys: npm run dev:physik

Die App läuft unter http://localhost:5173, der API-Server auf Port 8787. Ohne `.env` startet der Demo-Modus mit Demo-Anmeldung als Schüler:in oder Lehrkraft.

| Befehl | Zweck |
|---|---|
| `npm run dev` | App (Vite) und Server gemeinsam |
| `npm test` | Oberflächen-Lint, Selbsttest der Inhalte, Server-Tests |
| `npm run build` | Typprüfung (App und Server) und Produktions-Build nach `dist/` |
| `npm start` | Produktionsserver (liest `.env`) |
| `npx tsx scripts/dump-tasks.ts <block-id>` | Aufgaben als lesbaren Text ausgeben |

Server-Tests, die einen Katalog brauchen, laden `server/tests/support/test-catalog.ts` (ein kleines „Prüfbuch“).

## Betrieb

- **Docker, empfohlen:** im gemeinsamen Container [`apps/merici-alle`](../merici-alle/README.md) unter `…/physik/`, Datenbank `angelektron.sqlite`. Einstellungen nur für Physik mit `PHYSIK__` davor, Skripte über `docker exec -it merici node fach.mjs physik <skript>`.
- **Docker, einzeln:** ein eigener Container, die Datenbank liegt im Volume `/data` ([docs/DEPLOY-SYNOLOGY.md](docs/DEPLOY-SYNOLOGY.md), Skripte in `scripts/`).
- **Konfiguration:** `.env.example` nach `.env` kopieren und anpassen. Die `.env` gehört nicht ins Repository.
- **IServ-SSO:** [docs/ISERV-SSO.md](docs/ISERV-SSO.md) (Client, Klassenmuster, Datenschutz). Im Schulbetrieb `DEMO_MODE=false`.
- **Sicherung:** `npx tsx --env-file-if-exists=.env server/backup.ts`, vor jedem Update.
- **Datenschutz:** nur Name, IServ-Account, Rolle, Klassen, Zuweisungen, Übungsrunden und Lernstand; keine Passwörter, keine Tokens. Einzelheiten in [docs/ISERV-SSO.md](docs/ISERV-SSO.md).

## Dokumente

| Dokument | Inhalt |
|---|---|
| [docs/AUFGABEN-LEITFADEN.md](docs/AUFGABEN-LEITFADEN.md), [docs/AUFGABEN-REGELN.md](docs/AUFGABEN-REGELN.md) | Qualitätsmaßstab und Regeln für Aufgaben |
| [docs/INHALTSTYPEN.md](docs/INHALTSTYPEN.md) | Kurzreferenz der Inhalts- und Eingabetypen |
| [docs/WERKSTATT-FORMAT.md](docs/WERKSTATT-FORMAT.md) | Format der Aufgaben-Werkstatt |
| [docs/ISERV-SSO.md](docs/ISERV-SSO.md) | IServ-Anmeldung, Rechte, Datenschutz |
| [../merici-alle/README.md](../merici-alle/README.md) | Betrieb aller Fächer in einem Container (empfohlen) |
| [docs/DEPLOY-SYNOLOGY.md](docs/DEPLOY-SYNOLOGY.md) | Deploy als einzelner Docker-Container |
| [docs/MCP.md](docs/MCP.md) | MCP-Zugang für KI-Werkzeuge |

## Lizenz

Code: PolyForm Noncommercial 1.0.0, siehe [LICENSE](LICENSE). Inhalte (Aufgaben, Rückmeldetexte, Dokumentation, Bilder): CC BY-NC-SA 4.0, siehe
[LICENSE-CONTENT.md](../../LICENSE-CONTENT.md). Schriften und Bibliotheken: [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).
