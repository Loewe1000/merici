# Merici Mathe

**English:** The maths app of the Merici platform. Pupils practise generated exercises in three levels with targeted feedback on
typical mistakes; teachers see the learning status of their classes. The catalog is organised by grade (5 to 12 so far), chapter,
section and block (one competence per block). Status: work in progress. UI and documentation are in German.

Merici ist die Mathe-Übungs-App der Plattform. Sie soll perspektivisch die Klassen 5 bis 13 abdecken, also die Sekundarstufe I
und die Oberstufe mit Kursen auf erhöhtem und grundlegendem Anforderungsniveau (eA/gA). Die Gliederung der Inhalte orientiert sich
am Kerncurriculum Niedersachsen. Sie ersetzt kein Schulbuch.

Technischer Kurzname ist `mericimathe` (alter Name aus Kompatibilität; Datenbankdatei, Docker-Container, Speicherschlüssel im Browser).

## So sieht es aus

![Mathe-Übung mit Fehlerkarte](../../docs/screenshots/uebung-fehlerkarte.webp)
*Übung mit gezielter Fehlerrückmeldung (Beispieldaten).*

![Klassenübersicht der Lehrkraft mit Jetzt wichtig, Woche und Termine](../../docs/screenshots/klasse-uebersicht.webp)
*Klassenübersicht der Lehrkraft (Beispieldaten).*

## Was die App kann

**Für Schülerinnen und Schüler**

- Die App ist für das iPad gemacht. Sie läuft im Browser und wird nicht installiert.
- Angemeldet wird mit dem IServ-Konto der Schule (Single Sign-on, optional) oder im Demo-Modus.
- **Eingaben sitzen in der Aufgabe:** im Satz, in der Tabelle, in der Stellenwert- oder Einheitentafel, im schriftlichen Rechenschema, als Säule im Diagramm, als Punkt auf dem Zahlenstrahl oder im Koordinatensystem.
- **Varianten in drei Stufen:** Jede Übung gibt es in den Stufen leicht, mittel und schwer. Die Zahlen und Sachkontexte ändern sich bei jeder Aufgabe.
  - Die Kinder wählen die Stufe selbst.
  - Nach zwei Treffern in Folge im ersten Versuch fragt die App: „schwerer?“. Nach einer nicht gelösten Aufgabe fragt sie: „leichter?“. Die Stufe ändert sich nie automatisch.
- **Zwei Versuche je Schritt:** Nach dem ersten Fehler kommt ein Tipp. Nach dem zweiten zeigt die App die Lösung in derselben Darstellung, mit ausführlichem Lösungsweg.
- **Fehlerkarten mit „Warum?“:** Typische Fehler werden erkannt und kurz benannt. Unter „Warum?“ steht die ausführliche Erklärung zur eigenen Antwort.
- Ein Hinweis bei formal Unfertigem (zum Beispiel ein Komma am Ende) kostet keinen Versuch.

**Für Lehrkräfte**

- **Klassen:** Klassen kommen beim Login aus den IServ-Gruppen. Zusätzlich gibt es einen CSV-Import der Klassenliste. Klassen können mit anderen Lehrkräften geteilt werden („nur ansehen“ oder „bearbeiten“).
- **Zuweisungen:** Übungen (Blöcke) mit Startstufe und Frist einer Klasse zuweisen.
- **Übungsblätter:** konkrete Aufgaben zusammenstellen, zuweisen oder als öffentliches Blatt ohne Konto üben lassen (`#/blatt/<adresse>`).
- **Übungsseiten:** öffentliche Zusammenstellungen, zum Beispiel zur Klassenarbeit. Sie sind wie eine Checkliste aufgebaut: Themen → „Ich kann …“-Zeilen → Übungen in drei Stufen. Geübt wird ohne Anmeldung, gespeichert wird nichts (`#/tp/<adresse>`; alte Links `#/uebungsseite/<adresse>` funktionieren weiter). Lehrkräfte legen eigene Seiten an, mit Blöcken aus dem Katalog, Vorbefüllen aus Katalog-Abschnitten sowie Link und QR-Code.
- **Dashboard:** Die Startseite zeigt die Aktivität der letzten 7 Tage, offene Zuweisungen und wer Unterstützung braucht.
- **Lernstand:** drei Ansichten – „Klasse“ (Jetzt wichtig, Kinder je Stand je Kapitel), „Raster“ (Kinder × Übungen eines Kapitels) und „Kinder“. Überall dieselben vier Stände mit Symbol und Wort: ✓ sicher · ◐ auf dem Weg · ! noch schwierig · ○ noch nicht geübt; sichere Übungen, die über 6 Wochen nicht geübt wurden, tragen „auffrischen?“. Ein Tipp auf eine Rasterzelle zeigt den Verlauf und jede Übungsrunde mit Protokoll.

## Aufbau der Inhalte

Die Inhalte sind in vier Ebenen gegliedert:

| Ebene | Bedeutung | Beispiel |
|---|---|---|
| Jahrgang | eine Klassenstufe | Klasse 5 |
| Kapitel | ein großes Themenfeld | Kapitel 1 – Natürliche Zahlen und Größen |
| Abschnitt | eine Lerneinheit im Kapitel | 1.3 Runden |
| Block | **genau eine Kompetenz**, geübt an vielen verschiedenen Beispielen in drei Stufen | `runden-stelle` – Zahlen auf eine vorgegebene Stelle runden |

- Grundlage jedes Jahrgangs ist ein Katalog in `src/content/catalog*.ts` (Kapitel, Abschnitte, Blöcke mit Kurzbeschreibung, Aufgabentyp und den Vorgaben für die drei Stufen).
- Zu jedem Block gehört ein Generator in `src/content/blocks/`. Er erzeugt Aufgaben mit eingebetteter Lösung, Tipps, Lösungsweg und gezielten Fehlerhinweisen. Nur Blöcke mit Generator können geübt und zugewiesen werden.
- **Block-IDs sind dauerhaft.** Sie stehen in der Datenbank (Lernstand, Zuweisungen, Ergebnisse) und dürfen nie geändert werden.

### Stand der Inhalte

| Jahrgang | Stand |
|---|---|
| Klasse 5 bis 7 | Katalog und Generatoren, am weitesten ausgebaut |
| Klasse 8 bis 12 | Katalog vorhanden, Generatoren wachsen (Sek I und Oberstufe, eA/gA) |
| Klasse 13 | geplant |

Beim Start meldet der Server, wie viele Blöcke der Katalog hat und wie viele davon schon Aufgaben haben.

### Einen neuen Jahrgang oder Block ergänzen

1. **Katalog schreiben:** in `src/content/catalog<N>.ts` nach dem Muster der vorhandenen Kataloge ein Buch mit Kapiteln, Abschnitten
   und Blöcken anlegen und in `src/content/index.ts` in die Liste `books` aufnehmen. Block-IDs sind kebab-case, ASCII und über alle
   Jahrgänge eindeutig.
2. **Generator bauen:** je Block ein Generator in `src/content/blocks/`, eingetragen in `src/content/blocks/index.ts`. Maßstab ist
   der [Aufgaben-Leitfaden](docs/AUFGABEN-LEITFADEN.md); die Typen stehen in [docs/INHALTSTYPEN.md](docs/INHALTSTYPEN.md), die
   Regeln in [docs/AUFGABEN-REGELN.md](docs/AUFGABEN-REGELN.md).
3. **Selbsttest:** `npx tsx src/content/selftest.ts <block-ids>` muss grün sein. Mit `npx tsx scripts/dump-tasks.ts <block-id>`
   die Aufgaben als Text lesen und wie eine Mathelehrkraft prüfen.

**Block-IDs sind dauerhaft.** Sie stehen in der Datenbank (Lernstand, Zuweisungen, Ergebnisse) und dürfen nie geändert werden.

## Technik

| Teil | Technik | Ort |
|---|---|---|
| Oberfläche | React 19, TypeScript, Vite | `src/` |
| Server | Hono auf Node.js, IServ-Anmeldung über OpenID Connect (`openid-client`) | `server/` |
| Datenbank | SQLite über `node:sqlite` (eine Datei) | `DATABASE_PATH`, Standard `data/mericimathe.sqlite` |
| Betrieb | ein Docker-Container (Server liefert API und Oberfläche aus), allein oder im gemeinsamen Container `apps/merici-alle` | `Dockerfile`, `docker-compose.yml` |

**Wichtige Dateien**

| Teil | Ort |
|---|---|
| Aufgabenformat (Inhaltsbaum mit eingebetteten Lücken, Schritte) | `src/content/types.ts` |
| Prüfung (richtig / Hinweis / Fehler, gezielte Fehlerhinweise) | `src/content/check.ts` |
| Stand je Block, Stufen-Vorschläge, Übungsrunde | `src/content/progress.ts`, `src/content/session.ts` |
| Kataloge und Generatoren | `src/content/catalog*.ts`, `src/content/blocks/` |
| Eingebaute Übungsseiten | `src/content/sheets.ts` |
| App, Routing, API-Client | `src/App.tsx`, `src/ui/router.ts`, `src/api.ts` |
| Navigation Jahrgang → Kapitel → Abschnitt → Block | `src/ui/Book.tsx` |
| Aufgaben-Player, Fehlerkarte, Ziffernblock | `packages/kern/src/ui/player/` (Anschluss: `src/ui/player.app.tsx`), `src/ui/FeedbackCard.tsx`, `src/ui/NumberPad.tsx` |
| Darstellungen mit Lücken | `src/ui/content/` |
| Lehrkraft: Dashboard, Lernstand, Übungsseiten, Übungsblätter | `src/ui/Dashboard.tsx`, `src/ui/Teacher.tsx`, `src/ui/TeacherSheets.tsx`, `src/ui/TeacherWorksheets.tsx` |
| API-Vertrag zwischen App und Server | `src/shared/api-types.ts` |

## Entwicklung

Voraussetzung: Node.js 22.12+ mit npm.

    npm install
    npm run dev       # im Wurzelordner des Repositorys: npm run dev:mathe

Die App läuft unter http://localhost:5173, der API-Server auf Port 8787. Ohne `.env` startet der Demo-Modus: Auf der Anmeldeseite steht „Demo ausprobieren: als Schüler:in / als Lehrkraft“, mit Beispielklasse 5a.

| Befehl | Zweck |
|---|---|
| `npm run dev` | App (Vite) und Server gemeinsam im Entwicklungsmodus |
| `npm test` | Selbsttest aller Blöcke und Server-Tests (der volle Selbsttest dauert lange) |
| `npx tsx src/content/selftest.ts --changed` | Selbsttest nur der geänderten Blöcke (mit Git-Vergleich); mit Block-IDs statt `--changed` einzelne Blöcke |
| `npm run test:content -- <block-ids>` | Selbsttest einzelner Blöcke (Korrektheit, Varianz, Stufen) |
| `npm run test:server` | Server-Tests (`server/tests/`) |
| `npm run build` | Typprüfung (App und Server) und Produktions-Build nach `dist/` |
| `npm start` | Produktionsserver (liest `.env`, liefert `dist/` und API aus) |
| `npx tsx scripts/dump-tasks.ts <block-id \| präfix*> [anzahl] [stufe]` | Aufgaben als lesbaren Text ausgeben, zur Durchsicht ohne Browser |

- Unter `#/dev` gibt es eine Vorschau aller Eingabeformen mit Beispielen zum Einzeltesten.
- Einen nachgebauten IServ-Anmeldeserver für lokale Tests gibt es in `server/dev/`, siehe [docs/ISERV-SSO.md](docs/ISERV-SSO.md).

**Grundsätze für Aufgaben**

- Eingabehilfen verraten nie die Lösung, also kein Zahlenwert an Säulen oder Markern.
- Jeder Block übt genau eine Kompetenz. Eine Lücke hat genau eine richtige Antwort.
- Nur, was laut Katalog im Abschnitt vorkommt. Nichts aus späteren Kapiteln vorwegnehmen.
- Details: [docs/AUFGABEN-LEITFADEN.md](docs/AUFGABEN-LEITFADEN.md).

## Betrieb

- **Docker, empfohlen:** Mathe läuft zusammen mit Physik und Informatik im gemeinsamen Container [`apps/merici-alle`](../merici-alle/README.md), unter `…/mathe/`. Einstellungen nur für Mathe dort mit `MATHE__` davor (z. B. `MATHE__ADMIN_ACCOUNTS`), Skripte über `docker exec -it merici node fach.mjs mathe <skript>`.
- **Docker, einzeln:** Die App läuft als eigener Container mit eigener Adresse. Der Node-Server liefert API, IServ-Anmeldung und Oberfläche aus, die Datenbank liegt im Volume `/data`. Anleitung für die Synology: [docs/DEPLOY-SYNOLOGY.md](docs/DEPLOY-SYNOLOGY.md), danach reicht `scripts/deploy-synology.sh`.
- **Konfiguration:** `.env.example` nach `.env` kopieren und anpassen (`PUBLIC_URL`, `SCHOOL_NAME`, `DATABASE_PATH`, IServ-Client, Lehrkraft-Rollen, Muster für Klassengruppen). Die `.env` gehört nicht ins Git-Repository.
- **IServ-SSO:** Einrichtung des Clients, Klassenmuster und Test der ersten Anmeldung: [docs/ISERV-SSO.md](docs/ISERV-SSO.md). Im Schulbetrieb den Demo-Modus ausschalten (`DEMO_MODE=false`).
- **Sicherung:** Die gesamte Datenbank ist eine SQLite-Datei. Konsistente Sicherung im laufenden Betrieb mit `npx tsx --env-file-if-exists=.env server/backup.ts`. Vor jedem Update sichern. Das Datenbankschema wird beim Start automatisch angelegt und aktualisiert.
- **HTTPS** über einen Reverse-Proxy vor Port 8787.

### Datenschutz

Die ausführliche Beschreibung steht in [docs/ISERV-SSO.md](docs/ISERV-SSO.md), Abschnitt „Datenschutz“. Kurz:

- Gespeichert werden nur Name, IServ-Accountname und IServ-ID, Rolle, Klassen-Mitgliedschaften, Zuweisungen, Übungsrunden und der Lernstand je Block.
- Keine Passwörter, keine IServ-Tokens, keine E-Mail-Adressen im Klartext. Nicht passende IServ-Gruppen werden nicht gespeichert.
- **Lösungsprotokolle** enthalten nur Zahlen, Auswahlen und gesetzte Punkte, keine Freitexte. Sie sind nur für Lehrkräfte der Klasse sichtbar und werden nach `ATTEMPT_LOG_DAYS` Tagen gelöscht (Standard 365, `0` schaltet sie ab).
- **Öffentliche Übungsseiten und -blätter** speichern nichts über die Übenden und zeigen keinen Namen der Lehrkraft. In Titeln und Texten keine Namen von Kindern verwenden.
- Rechte: Lehrkräfte sehen Namen und Ergebnisse nur in Klassen, die sie betreuen oder die für sie freigegeben sind. Schüler:innen sehen nur ihre eigenen Klassen, Zuweisungen und ihren eigenen Fortschritt.
- Der Server soll in der EU laufen, idealerweise bei der Schule bzw. dem Schulträger. Die Verarbeitung gehört ins Verzeichnis der Verarbeitungstätigkeiten der Schule.

## Dokumente

| Dokument | Inhalt |
|---|---|
| [docs/AUFGABEN-LEITFADEN.md](docs/AUFGABEN-LEITFADEN.md), [docs/AUFGABEN-REGELN.md](docs/AUFGABEN-REGELN.md) | Qualitätsmaßstab und Regeln für Aufgaben |
| [docs/INHALTSTYPEN.md](docs/INHALTSTYPEN.md) | Kurzreferenz der Inhalts- und Eingabetypen für Generatoren |
| [docs/WERKSTATT-FORMAT.md](docs/WERKSTATT-FORMAT.md) | Format der Aufgaben-Werkstatt |
| [docs/TEST-MODUS.md](docs/TEST-MODUS.md) | Testmodus: Rahmen, Ablauf, Auswertung |
| [docs/ISERV-SSO.md](docs/ISERV-SSO.md) | IServ-Anmeldung, Klassen und Rechte, Datenschutz, Betrieb |
| [../merici-alle/README.md](../merici-alle/README.md) | Betrieb aller Fächer in einem Container (empfohlen) |
| [docs/DEPLOY-SYNOLOGY.md](docs/DEPLOY-SYNOLOGY.md) | Deploy als einzelner Docker-Container |
| [docs/MCP.md](docs/MCP.md) | MCP-Zugang für KI-Werkzeuge: Rolle, Schlüssel, Werkzeuge, Datenschutz |

## Lizenz

Code: PolyForm Noncommercial 1.0.0, siehe [LICENSE](LICENSE). Inhalte (Aufgaben-Kataloge, Rückmeldetexte, Dokumentation, Bilder): CC BY-NC-SA 4.0, siehe
[LICENSE-CONTENT.md](../../LICENSE-CONTENT.md). Schriften und Bibliotheken: [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).
