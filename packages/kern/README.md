# @schule/kern: Plattform-Kern

**English:** The shared platform core used by all Merici apps: server (Hono, SQLite, OpenID Connect login, classes, roles,
assignments, learning status, praise, challenges), UI shell, exercise-player frame, and the small "switchboard" files
(`*.app.ts`) through which each subject app plugs in its own name, content and behaviour.

## Zweck

Der Kern ist alles an Merici, was nicht zu einem Fach gehört. Die drei Fach-Apps (`apps/merici`, `apps/angelektron`,
`apps/nutrotto`) sind dieselbe Plattform mit einem anderen Fach; was in allen gleich ist, liegt hier einmal statt dreimal.
Zielbild und Begründung: [docs/GEMEINSAMER-KERN.md](../../docs/GEMEINSAMER-KERN.md).

## Bausteine

| Baustein | Ort | Inhalt |
|---|---|---|
| Server | `server/` | Hono-Verwaltung: Anmeldung (OpenID Connect), Klassen, Rechte, Verteilen, Hausaufgaben, Serien, Pläne, Lernstand, Lob, Fragen und Meldungen, Dashboard, Ferien, Export, MCP-Zugang, Zwischenspeicher |
| Challenges | `server/challenge/`, `src/ui/challenge/` | Teams in der Klasse und Klasse gegen Klasse ([docs/CHALLENGES.md](docs/CHALLENGES.md)) |
| Oberfläche | `src/ui/` | Shell, Router-Hilfen, Anmeldung, Lehrkraft-Seiten (Verteilen, Editoren, Lernstand), Lob, Wochenziel, Touren |
| Aufgaben-Rahmen | `src/ui/player/`, `src/ui/kit/` | Rahmen einer Übungsrunde (Kopfband, Dock, Rundenkarten, Pause) und fachunabhängige Bausteine (Fehlerkarte, Tipp in zwei Stufen, Stufenwahl) |
| Aufgabenmodell | `src/content/` | Neutrales Modell: Aufgabe, Stufen, Übungsrunde, Fortschritt; Aufgabenarten melden sich mit `registerExerciseView` an |
| Gemeinsame Typen | `src/shared/` | Verträge zwischen Oberfläche und Server, Namen, Klassenstufen, Schulkalender |
| Tests | `server/tests/` | Tests ohne App-Bezug; Tests, die eine App brauchen, liegen in `server/tests/mit-app/` |

## Weichen: Wie sich ein Fach anschließt

Der Kern importiert nichts aus einer App, außer den Weichen `@app/...`. Jede App muss diese Dateien liefern. Das ist die
Stelle, an der ein neues Fach angelegt wird.

## Dateien und Importe

Der Ordnerbau spiegelt die Apps: `packages/kern/src/...` und `packages/kern/server/...` haben dieselben Pfade, die die Dateien
vorher in den Apps hatten. Dateien im Kern importieren sich untereinander relativ wie bisher.
Es gibt kein `exports`-Feld; die Apps importieren mit dem vollen Pfad, in derselben Schreibweise wie vorher
(Server mit `.ts`, Oberfläche ohne Endung):

```ts
import { shortNames } from "@schule/kern/src/shared/names";          // Oberfläche
import { serverProfil } from "@schule/kern/server/profil.ts";         // Server
import "@schule/kern/src/ui/live.css";                                 // Stylesheets
```

Der Kern hat bewusst keine eigene `tsconfig.json`: Typen prüft jede App (`tsc -p .` und `tsc -p server`), die Kern-Dateien
werden über die Importe mitgeprüft. Tests des Kerns: `npm run check:kern` (Teil von `npm run check:alle`) für Dateien ohne App-Bezug (`server/tests/*.test.ts`); Tests, die einen Hub brauchen (Datenbank, Config …), liegen in `server/tests/mit-app/` und laufen
in jeder App mit deren Hubs: `npm run test:kern` (Teil von `check` jeder App).
`npm run lint:ui` jeder App prüft auch `packages/kern/src` auf native `<select>` (Skript `scripts/check-no-native-select.mjs`).

### Die Weichen im Einzelnen (`@app/*`)

Kern-Dateien dürfen nichts aus einer App importieren, außer den App-eigenen Weichen:

| Import im Kern | Datei der App |
| --- | --- |
| `@app/src/profil.app` | `src/profil.app.ts` (Name, Fach, Schlüssel, Wortschatz) |
| `@app/server/profil.app.ts` | `server/profil.app.ts` (Cookies, Salze, Gruppenmuster) |
| `@app/src/ui/logoMark.app` | `src/ui/logoMark.app.tsx` (Logo-Zeichen) |
| `@app/server/activities.app.ts` | `server/activities.app.ts` (meldet die Aktivitäten der App an; Merici/Angelektron leer, Nutrotto: Kurse) |
| `@app/src/ui/activities.app` | `src/ui/activities.app.ts` (dasselbe für die Oberfläche) |
| `@app/server/challenge.app.ts` | `server/challenge.app.ts` (Fach für Challenges und Klasse gegen Klasse: Punktequellen, Thema; Schnittstelle `server/challenge/subject.ts`) |
| `@app/src/ui/challenge.app` | `src/ui/challenge.app.ts` (Themenliste für „Wer ist zuerst sicher“, Regeltexte; Schnittstelle `src/ui/challenge/subject.ts`) |
| `@app/src/shared/teamWords.app` | `src/shared/teamWords.app.ts` (Tiernamen und Eigenschaften der Teamnamen) |
| `@app/src/ui/mitteilungen.app` | `src/ui/mitteilungen.app.ts` (`useMitteilungen`: Mitteilungen an Kinder auf der Startseite, `PraiseTeaser`; Merici/Nutrotto leer, Angelektron: nachgeprüfte KI-Freitext-Antworten) |

`@app` ist der Ordner der jeweiligen App (`apps/<app>/`). Er ist an vier Stellen eingetragen und wirkt dadurch überall gleich:

1. `tsconfig.json` der App: `"paths": { "@app/*": ["./*"] }` (gilt über `extends` auch für `server/tsconfig.json`),
2. `vite.config.ts` der App: `resolve.alias["@app"]`,
3. tsx zur Laufzeit liest dieselben `paths` aus der `tsconfig.json` im Arbeitsordner der App (auch für Dateien im Kern),
4. Docker: kein Zusatz nötig, `tsconfig.json` und `vite.config.ts` liegen im Image bzw. Build-Kontext.

### Hubs der Apps (Schritt 3)

Seit Schritt 3 (2026-11-01) liegen auch die Server-Verwaltung (Klassen, Rechte-Hilfen, Ordner, Ferien, Tickets, Lob-Vorlagen, Wochenziel, Klassen-Export, OIDC, Roster, MCP-Zugriff …)
und die Verwaltungs-Oberfläche (Login, Lehrkraft-Seiten, `assign/`, `editor/`, `lernstand/`, Lehrkraft-Tour ohne Szenen) im Kern. Sie greifen auf **Hub-Dateien** zu, die in jeder App
vorhanden sind, aber je App anders ausfallen (Nutrotto hat Kurse, Merici/Angelektron Lücken-Aufgaben): `@app/server/db.ts`, `config.ts`, `provisioning.ts`, `dashboard.ts`, `access.ts`,
`sessions.ts`, `api.ts`, `blocks.ts`, `lernstand.ts`; `@app/src/api`, `shared/api-types`, `shared/lernstand`, `shared/praise`, `content` (Index und `types`), `ui/router`, `ui/assign/catalog`,
`ui/Praise`, `ui/RunLog`, `ui/ReportDialog`, `ui/lernstand/Status`, `ui/tour/teacher/tours`, `ui/tour/Tour`, `ui/tour/StudentTour` u. a. Jede dieser Dateien muss in jeder App vorhanden sein und
mindestens das ausführen, was der Kern daraus nutzt (die Typprüfung jeder App stellt das sicher). Wird ein Hub später in Kern + App-Teil geteilt, wandert nur der gemeinsame Teil.

Neue Weichen (weitere `*.app.ts(x)`-Dateien) heißen nach dem Muster `<name>.app.ts(x)` und liegen in jeder App an derselben Stelle.
Wichtig: Kern-Dateien dürfen nur Pfade unter `@app/` importieren, die in **jeder** App existieren.

## Challenges und Klasse gegen Klasse

Plattform-Funktion für alle Apps: Teams in der Klasse und Duelle zwischen Klassen (`server/challenge/`, `src/ui/challenge/`, Vertrag in `src/shared/challenge-types.ts` und `duel-types.ts`).
Was zählt, bestimmt das Fach der App über `server/challenge.app.ts` (Punktequellen und Thema); Tabellen kommen als Textbaustein `challengeSchemaSql`/`duelSchemaSql` in die Migration jeder App.
Ablauf, Regeln und Punkte je Fach: `docs/CHALLENGES.md`.

## Regeln

- Eine Datei kommt in den Kern, wenn sie in allen drei Apps gleich ist und nur Kern-Dateien, npm-/Node-Module oder `@app/...`-Weichen importiert.
- Abhängigkeiten, die Kern-Dateien brauchen, stehen in der `package.json` des Kerns (gleiche Versionsbereiche wie in den Apps).
- Änderungen im Kern gelten sofort für alle Apps: vor dem Commit `npm run check:alle`.

## UI-Kit (`src/ui/kit`, Schritt 2B)

Fachunabhängige Bausteine des Aufgaben-Players: `FeedbackCard` und `FieldNote` (Fehlerkarte, Hinweis am Feld), `HelpBar` (Reiter-Leiste, mit `helpviews.css`),
`TwoStepHint` (Tipp in zwei Stufen), `DockStatus` (Rückmeldungszeile), `TwinOffer` („Ähnliche probieren“), `LevelPop` (Stufenwahl), `ReportButton`,
`nextPraise` (Lob-Reihenfolge). Nur Darstellung bzw. Ablauf; was gezeigt wird, kommt vom Player.
Texte mit Formeln, Aufgabenbilder und gesetzte Terme laufen über `kit/slots.tsx` (`registerKit`; ohne Anmeldung einfacher Text). Merici und Angelektron melden ihre
Renderer in `src/ui/luecken.app.tsx` an. Nutrotto nutzt das Kit noch nicht (eigene Karten).

## Aufgaben-Rahmen (`src/ui/player`, Schritt 2C)

Fachunabhängiger Rahmen einer Runde: Kopfband (Punkte, Teil einer Serie, Stufenwahl, Platz für Marken der Ansicht), die Ansicht der Aufgabe, der Bereich
unten (`<aside class="player-dock">`), Rundenkarten, „Ähnliche probieren“ (zählt nicht), Vorschlag „schwerer/leichter“, Pausieren/Fortsetzen, Aufhören, „Aufgabe melden“.

| Datei | Inhalt |
| --- | --- |
| `RoundFrame.tsx` | `PracticeRound` (Fehlerabsicherung + Rahmen), Bereich unten (`Dock`) |
| `types.ts` | `RoundSource`, `FixedTaskSource`, `RoundRecord`, `PlayerSnapshot` (v2), `RoundPause`, `ExerciseViewProps`, `ExerciseHost`, `DockSpec` |
| `registry.tsx` | `registerExerciseView(kind, View)`, `ExerciseBody` (Spielen, `preview`, `review` über dieselbe Ansicht) |
| `dockStore.ts` | Speicher des Bereichs unten: die Ansicht schreibt (`host.setDock`), nur der Bereich liest – Tippen baut den Rahmen nicht neu auf |
| `slots.tsx` | `registerFrame({ Text, TeacherText, LevelSeg, RunStrip, levelLabel, blockLevels, TitleSuffix, useWatchBlocks, report })` |

Die Ansicht bekommt `host` (Nummer, Stufe, Zwilling, Plätze im Kopfband und in der Fußzeile, `setDock`, `advance`, `requestQuit`, `setReportContext`, `setBegun`, …),
meldet `onResult(outcome, log, mistakes, { fixedSteps })` und ihren Zustand (`onViewState(state, pos, checked)`) für den Pausen-Stand. Nutrotto (Kodier-Ansichten) und die Lückenansicht
(`packages/luecken`) laufen darin.

## Aktivitäten-Registry (Schritt 7)

Weitere Arten zu üben (heute: die Kurse von Nutrotto, Paket `@schule/kurse`) melden sich mit `registerActivity` (Server: `server/activity-registry.ts`) bzw. `registerActivityUi`
(Oberfläche: `src/ui/activities.ts`) an, statt dass Kern-Dateien sie kennen. Die Abfragen für Kern-Dateien stehen in `server/activities.ts` (`activityRoutes`, `activityRecent`, `activityActiveSql`,
`activityDays`, `activityDashboardExtra`, `activityLive`, `activitySolvedSince`, `activityPraise`); ohne Anmeldung liefern sie nichts. Dadurch sind `server/dashboard`, `live`, `admin-school`, `praise` und
`ui/Praise`, `AdminSchool`, `WeekPanel` in allen Apps dieselbe Datei. Bestandsaufnahme und Schnittstelle: `docs/AKTIVITAETEN.md`.

## Kursniveau gA/eA und Kursnamen (Schritt 7, Ziel B)

Für alle Fächer gleich: `src/shared/kurs-namen.ts` (`parseGrade`, `parseLevel`, `kursName`; Schema `ea12ma1`, `ga13ph2`, `ea12if1`, Einführungsphase `EP-ma1`; das Fachkürzel steht im Profil als `kursCode`),
`src/content/niveau.ts` (`Niveau`, `isEaOnly`, `inNiveau`), `src/shared/grades.ts` (`hasNiveau`, `bookGradeOf`, `gradeLabel`) und die Oberfläche `src/ui/niveau.tsx` (Filter „Alle · gA · eA“, Abzeichen),
`src/ui/assign/GradePicker.tsx`, `OtherGrades.tsx`. Sie erscheinen nur, wo der Katalog Jahrgänge (`Book.grade`, Weiche `assign/catalog`: `GRADES`, `bookForGrade`) bzw. `level: "eA"` kennt;
Nutrotto hat beides leer, also keine sichtbare Änderung. Die Speicherung des Niveaus je Klasse (`classes.level`, Server `access.ts`/`provisioning.ts`) bleibt in den Hubs von Merici und Angelektron (Schema 27).
