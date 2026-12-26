# @schule/kern: Plattform-Kern

**English:** The shared platform core used by all Merici apps: server (Hono, SQLite, OpenID Connect login, classes, roles,
assignments, learning status, praise, challenges), UI shell, exercise-player frame, and the small "switchboard" files
(`*.app.ts`) through which each subject app plugs in its own name, content and behaviour.

## Zweck

Der Kern ist alles an Merici, was nicht zu einem Fach gehört. Die drei Fach-Apps (`apps/merici-mathe`, `apps/merici-physik`,
`apps/merici-informatik`) sind dieselbe Plattform mit einem anderen Fach; was in allen gleich ist, liegt hier einmal statt dreimal.
Zielbild und Begründung: [docs/GEMEINSAMER-KERN.md](../../docs/GEMEINSAMER-KERN.md).

## Bausteine

| Baustein | Ort | Inhalt |
|---|---|---|
| Server | `server/` | Hono-Verwaltung: Anmeldung (OpenID Connect), Klassen, Rechte, Verteilen, Hausaufgaben, Serien, Pläne, Lernstand, Lob, Fragen und Meldungen, Dashboard, Ferien, Export, MCP-Zugang, Zwischenspeicher |
| Challenges | `server/challenge/`, `src/ui/challenge/` | Teams in der Klasse und Klasse gegen Klasse ([docs/CHALLENGES.md](docs/CHALLENGES.md)) |
| E-Mail | `server/mail/`, `src/ui/MailSettings.tsx` | Benachrichtigungen per SMTP mit Warteschlange, Probelauf ohne SMTP, Tagesjobs, Einstellungen je Person, Abmelde-Link ([docs/EMAIL.md](docs/EMAIL.md)) |
| Oberfläche | `src/ui/` | Shell, Router-Hilfen, Anmeldung, Lehrkraft-Seiten (Verteilen, Editoren, Lernstand), Lob, Wochenziel, Touren |
| Aufgaben-Rahmen | `src/ui/player/`, `src/ui/kit/` | Rahmen einer Übungsrunde (Kopfband, Dock, Rundenkarten, Pause) und fachunabhängige Bausteine (Fehlerkarte, Tipp in zwei Stufen, Stufenwahl) |
| Aufgabenmodell | `src/content/` | Neutrales Modell: Aufgabe, Stufen, Übungsrunde, Fortschritt; Aufgabenarten melden sich mit `registerExerciseView` an |
| Gemeinsame Typen | `src/shared/` | Verträge zwischen Oberfläche und Server, Namen, Klassenstufen, Schulkalender |
| Gemeinsames Konto | `server/konto/` | Konto-Schicht über die Fächer (einheitliche Anmeldung): Tabellen `konto__*` in der Gesamtdatei, Personen, Zuordnung der Fach-Personen, Klassenschlüssel. Nur mit `KONTO_SCHICHT=an` und mindestens zwei Fächern in `FAECHER` (Standard aus: kein Schema, kein Eintrag, Verhalten wie vorher). Zugriff nur über `roh()` derselben Verbindung, nie im Fach-Code (Wächtertest). Verwaltung durch Plattform-Admins (`KONTO_ADMIN_UUIDS`): Zusammenführen, Verknüpfen von Fach-Personen von Hand (`verknuepfen-manuell.ts`, auch für Kinder ohne IServ-Anmeldung; die Konto-Person entsteht erst dabei), Trennen, Sperren, Zweitbestätigung. Alle Schalter und Fristen: `docs/ANMELDUNG.md` |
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
| `@app/server/profil.app.ts` | `server/profil.app.ts` (Cookies, Salze, Gruppenmuster, `teacherRights`: Rechte, die eine Lehrkraft einzeln bekommen kann, `kursniveau`: Kursniveau aus Gruppennamen erkennen) |
| `@app/server/activities.app.ts` | `server/activities.app.ts` (meldet die Aktivitäten der App an; Mathe/Physik leer, Informatik: Kurse) |
| `@app/src/ui/activities.app` | `src/ui/activities.app.ts` (dasselbe für die Oberfläche) |
| `@app/server/challenge.app.ts` | `server/challenge.app.ts` (Fach für Challenges und Klasse gegen Klasse: Punktequellen, Thema; Schnittstelle `server/challenge/subject.ts`) |
| `@app/src/ui/challenge.app` | `src/ui/challenge.app.ts` (Themenliste für „Wer ist zuerst sicher“, Regeltexte; Schnittstelle `src/ui/challenge/subject.ts`) |
| `@app/src/shared/teamWords.app` | `src/shared/teamWords.app.ts` (Tiernamen und Eigenschaften der Teamnamen) |
| `@app/src/ui/mitteilungen.app` | `src/ui/mitteilungen.app.ts` (`useMitteilungen`: Mitteilungen an Kinder auf der Startseite, `PraiseTeaser`; Mathe/Informatik leer, Physik: nachgeprüfte KI-Freitext-Antworten) |
| `@app/server/reports.app.ts` | `server/reports.app.ts` (Rückmeldungen: `sanitizeContextApp` für Aufgabe/Versuche/Protokoll, `catalogTopic`, `TOPIC_REQUIRED`, `sanitizeSuggestionExtra` für Themenvorschläge, `kursFuerMeldung` für Meldungen aus Kursen und Spielen (Kurs und Level im Katalog der App, ohne Kurse `() => null`), `checkReportBlock` vor dem Speichern; Mathe/Physik mit Werkstatt-Prüfung und `validGapInput`, Informatik mit `context.log`; Kern: `server/reports.ts`, Kleinteile in `server/reports-basis.ts`, gemeinsame Typen in `src/shared/reports.ts`) |
| `@app/src/ui/reportDraft.app` | `src/ui/reportDraft.app.ts` (Meldung aus der Aufgabe: `CATEGORY_LABEL`, `REPORT_PRIVACY_NOTE`, `reportDraft` mit Schritten/Eingaben bzw. Protokoll in Informatik; Dialog im Kern: `src/ui/ReportDialog.tsx`, Kleinteile in `src/ui/reportBasis.ts`) |
| `@app/src/ui/reportList.app` | `src/ui/reportList.app.ts` (Meldungsliste der Verwaltung: `SOURCE_LABEL_EXTRA`, `reportFacts`, `suggestionMetaExtra`; Liste und Einträge im Kern: `src/ui/reports/`) |
| `@app/src/ui/reportTask.app` | `src/ui/reportTask.app.tsx` (Aufgabenansicht einer Meldung: `ReportTaskView`, `RAW_ID_LABEL`; Mathe/Physik `StepReview`/`ContentView`, Informatik `ExerciseBody`) |

`@app` ist der Ordner der jeweiligen App (`apps/<app>/`). Er ist an vier Stellen eingetragen und wirkt dadurch überall gleich:

1. `tsconfig.json` der App: `"paths": { "@app/*": ["./*"] }` (gilt über `extends` auch für `server/tsconfig.json`),
2. `vite.config.ts` der App: `resolve.alias["@app"]`,
3. tsx zur Laufzeit liest dieselben `paths` aus der `tsconfig.json` im Arbeitsordner der App (auch für Dateien im Kern),
4. Docker: kein Zusatz nötig, `tsconfig.json` und `vite.config.ts` liegen im Image bzw. Build-Kontext.

### Hubs der Apps (Schritt 3)

Seit Schritt 3 (2026-11-01) liegen auch die Server-Verwaltung (Klassen, Rechte-Hilfen, Ordner, Ferien, Tickets, Lob-Vorlagen, Wochenziel, Klassen-Export, OIDC, Roster, MCP-Zugriff …)
und die Verwaltungs-Oberfläche (Login, Lehrkraft-Seiten, `assign/`, `editor/`, `lernstand/`, Lehrkraft-Tour ohne Szenen) im Kern. Sie greifen auf **Hub-Dateien** zu, die in jeder App
vorhanden sind, aber je App anders ausfallen (Informatik hat Kurse, Mathe/Physik Lücken-Aufgaben): `@app/server/db.ts`, `config.ts`, `dashboard.ts`, `access.ts`,
`api.ts`, `blocks.ts`, `lernstand.ts`; `@app/src/api`, `shared/api-types`, `shared/lernstand`, `shared/praise`, `content` (Index und `types`), `ui/router`, `ui/assign/catalog`,
`ui/Praise`, `ui/RunLog`, `ui/ReportDialog`, `ui/lernstand/Status`, `ui/tour/teacher/tours`, `ui/tour/Tour`, `ui/tour/StudentTour` u. a. Jede dieser Dateien muss in jeder App vorhanden sein und
mindestens das ausführen, was der Kern daraus nutzt (die Typprüfung jeder App stellt das sicher). Wird ein Hub später in Kern + App-Teil geteilt, wandert nur der gemeinsame Teil. So geschehen bei `sessions.ts` (Sitzung, Cookie, Admin-Prüfung), `provisioning.ts` (Anmelde-Provisioning) und `rights.ts` (Lehrkraft-Rechte): Der Kern importiert sie direkt aus `packages/kern/server/`, in den Apps bleiben dünne Weichen (`export * from "@schule/kern/server/…"`) für den App-Code und die Tests, und `sessions.ts` behält `toApiUser` und `parseCalcMethods`. Was je App verschieden ist, steht im Server-Profil (`teacherRights`, `kursniveau`).

Neue Weichen (weitere `*.app.ts(x)`-Dateien) heißen nach dem Muster `<name>.app.ts(x)` und liegen in jeder App an derselben Stelle.
Das Stylesheet der Meldungen (`src/ui/reports.css`) laden die Apps in `main.tsx` nach `styles.css` (der Dialog und der Knopf überschreiben Grundregeln von `.dialog` und `.link-button`).
Wichtig: Kern-Dateien dürfen nur Pfade unter `@app/` importieren, die in **jeder** App existieren.

## Challenges und Klasse gegen Klasse

Plattform-Funktion für alle Apps: Teams in der Klasse und Duelle zwischen Klassen (`server/challenge/`, `src/ui/challenge/`, Vertrag in `src/shared/challenge-types.ts` und `duel-types.ts`).
Was zählt, bestimmt das Fach der App über `server/challenge.app.ts` (Punktequellen und Thema); Tabellen kommen als Textbaustein `challengeSchemaSql`/`duelSchemaSql` in die Migration jeder App.
Ablauf, Regeln und Punkte je Fach: `docs/CHALLENGES.md`.

## Ablauf einer Übungsrunde (gemeinsam für alle Fächer)

Stufe wählen, üben, pausieren, Rundenende, speichern: ein Ablauf in `src/ui/player/`, die Apps importieren alles aus `@schule/kern/src/ui/player/Player`.

| Datei | Inhalt |
| --- | --- |
| `RoundFrame.tsx`, `types.ts` | Rahmen einer Aufgabe und Verträge (`RoundSource`, `RoundPause`, `PlayerSnapshot`) |
| `PracticeSession.tsx` | Startseite einer Übung (`LevelStart`), Runde, Speichern (`SavedRoundEnd`), `roundPause` |
| `RoundEnd.tsx`, `learningHints.ts` | Rundenende und nächster Schritt |
| `pause.tsx` | Sichern und Fortsetzen (`Pauser`, `PauseGate`) |
| `MixSession.ts`, `WorksheetSession.ts` | gemischte Runde und Serie als Aufgabenquelle |
| `untilSureKit.tsx` | Rundenart „bis ich sicher bin“ |

Was ein Fach selbst mitbringt, steht in der App:

- `src/ui/player.app.tsx`: `PracticeRound` (Mathe und Physik: Rahmen aus `luecken` für die gespeicherte flache Form, liest pausierte Runden der Version 1; Informatik und Musik: Rahmen des Kerns), dazu passende Typen, `ExampleOpener`, `useRoundHold` (Werkstatt-Stand während der Runde festhalten).
- `src/content/index.ts`: `storedTask` (gespeicherte Aufgabe einer Serie anzeigen) und `stepsOf` (Schritte im Ergebnis).
- `src/ui/LevelChoice.tsx`: `levelChoiceKit` mit den Übungen, die ein Ziel haben, und der Hilfsmittel-Marke (Mathe, Physik).
- Programme prüfen, Klang und andere Eingaben gehören der Ansicht der Aufgabe (`registerLuecken`, `registerExerciseView`), nicht dem Ablauf. Lernspiele (Musik) laufen ganz ohne ihn.

## Ziel „sicher“, „bis ich sicher bin“ und „auf leicht geschafft“ (gemeinsame Bausteine)

Zuerst in Mathe gebaut, jetzt für alle Apps im Kern. Die Regel „sicher“ ändert sich dadurch nicht (`src/shared/sure.ts`, in allen Apps nur noch eine Zeile `export *`), Fingerabdrücke bleiben gleich.

| Baustein | Datei | Inhalt |
| --- | --- | --- |
| Regel | `src/shared/sure.ts` | `levelStatus`, `levelStatusIn`, `sureTopOf`, `SURE_RULES` |
| Ziel und Texte | `src/shared/goal.ts` | `goalLevel`, `goalBar`, `goalTexts`, `needMore`, `untilSureEnding`, `untilPauseInfo`, `recentAfter`, `levelTag`, `stageMark`, `RecentItem`; Wörter aus dem Profil (`geklappt`, Standard „ohne Lösungsweg“) |
| „leicht“ | `src/shared/leicht.ts` | `LEICHT_*`, `GOAL_TEXT`, `GOAL_SHORT`, `leichtDavon`, `wegWords`, `blockZustand`, `leichtCount` |
| Runde offen | `src/content/untilSure.ts` | Zustand der Sitzung: `startUntilSure`, `untilReached`, `untilGoalCard`, `resumeUntilSure` |
| Leiste, Marken | `src/ui/GoalBar.tsx`, `goal.css` | `GoalBar`, `LevelTag`, `LevelMark`; `CountSegOpen` (Knopf ohne Zahl) lädt dasselbe Stylesheet |
| „leicht“ im Lernstand | `src/ui/lernstand/leicht.tsx`, `leicht.css`, `chapterHw.tsx` | `LeichtGlyph`, `LeichtDavon`, `leichtMarkTexts`; Spalte „Hausaufgaben“ der Schülerliste (`chapterHwRun`, `NO_TASKS`) |
| Server | `server/lernstand-teile.ts`, `server/paused-open.ts` | `leichtIn`, `recentItemsOf`, `noticesInBlocks`, `lastIn`, `nextRunningHomework`; `pausedCounts` für die Liste der angefangenen Runden |
| Gesprächsbogen | `typst/gespraechsbogen-ideal.typ`, `-beispiel.json`, `server/typst-vorlagen.ts` | gemeinsame Vorlage; die App sucht in `server/typst/` zuerst, dann im Kern (`kernVorlage`) |
| Rundenart anmelden | `src/ui/player/untilSureKit.tsx` | `untilSureKit(goalLevelsOf)` liefert `GoalBarFor`, `untilSureOfferedFor`, `UNTIL_SURE_ROUND` für den gemeinsamen Ablauf einer Übungsrunde |

So bindet eine App es an (Mathe ist das Beispiel: `apps/merici-mathe`):

1. `src/shared/sure.ts` und `src/shared/goal.ts` je nur `export * from "@schule/kern/src/shared/…"`; `src/shared/lernstand.ts` bekommt `export * from "@schule/kern/src/shared/leicht"` und löscht die eigenen LEICHT-, GOAL- und `blockZustand`-Zeilen (`LsCoverage.leicht?` bleibt als Typ dort); `RecentItem` in `api-types.ts` aus dem Kern übernehmen, `BlockProgress.recent?` ergänzen.
2. Wortlaut: Informatik setzt in `src/profil.app.ts` `geklappt: { ok: "nicht gescheitert", miss: "gescheitert" }`, `SURE_TEXT` und die übrigen Regeltexte stehen weiter je App in `shared/lernstand.ts`.
3. Sitzung: `BlockSession` hält `until: UntilSureState | null` und ruft `startUntilSure`, `untilReached`, `untilGoalCard`, `resumeUntilSure` (siehe `apps/merici-mathe/src/content/session.ts`); `LevelSuggestion` bekommt das optionale Feld `text`.
4. Oberfläche: `ui/untilSure.tsx` der App ist nur `goalLevelsOf` plus `untilSureKit(goalLevelsOf)`; Stufenwahl ruft `levelTag`, `stageMark`, `LevelTag`, `LevelMark`; Startseite der Übung zeigt `GoalBarFor` und `CountSeg` mit `open`; Route `…/sicher` und `openRound`/`untilSure` am Player (`PracticeSession`).
5. Server: `GET /api/progress` und `POST /api/results` liefern `recent` (`kidStand`, `recentOf` mit `recentItemsOf`), `paused.ts` nutzt `pausedCounts`, die Schülerliste setzt `coverage.leicht` (`leichtIn`), `chapterHw`, `chapterLast`, `chapterNotices` (`nextRunningHomework`, `lastIn`, `noticesInBlocks`).
6. Tests der App, die diese Oberfläche laden, brauchen `--import ../../packages/luecken/src/logic/css-stub.mjs` (die Bausteine laden `goal.css`); Tests unter `src/content` importieren keine Oberfläche.

## Entwürfe: Kapitel und Übungen erst nach Veröffentlichung (Mathe, Physik)

Ein Kapitel oder eine Übung mit `entwurf: true` im Katalog ist ein Entwurf: Kinder und Lehrkräfte sehen sie erst, wenn ein Admin sie in der App
veröffentlicht (ohne Deploy). Entwürfe sehen und testen nur Admins und Lehrkräfte mit dem Recht `review` („Aufgaben prüfen“). Zuweisen bleibt für Entwürfe
immer gesperrt. Ohne `entwurf` im Code ändert sich nichts (Fingerabdrücke bleiben). Informatik und Simulationskurse machen (noch) nicht mit.

| Baustein | Datei | Inhalt |
| --- | --- | --- |
| Regel, Verträge | `src/shared/entwurf.ts` | wirksam Entwurf (Kapitel zieht Übungen mit), `PublishedList`, `EntwurfListe`, `pruefstandText`, Weichen `isReadyWith`/`isViewableWith`/`showsDrafts`, `canSeeDraftsOf` |
| Tabelle, Katalogsperre | `server/entwurf.ts` | Tabelle `content_published` (lazy, `ensureContentPublishedTable`), `readPublished`, `setPublishedState`, `applyDrafts` (Entwurf: `ready = false`, `draft = true`: alle Tore bleiben zu), `viewableBlock` (nur zum Testen) |
| Routen, Prüfstand | `packages/luecken/server/entwurf.ts` | `GET /api/content/published` (öffentlich), `GET /api/admin/content/drafts`, `POST /api/admin/content/publish` und `/unpublish` (nur Admins); baut den Katalog neu (`refreshCatalog`) und leert die Zwischenspeicher |
| Zustand im Browser | `src/content/entwurf.ts`, `src/ui/entwurf.ts` | Liste der Veröffentlichten, Betrachter, `chapterShown`, `chapterForDrafts`, Hook `useEntwurfVersion` |
| Oberfläche | `packages/luecken/src/ui/entwurf/` | `EntwurfBadge`, `EntwurfLeiste` (Kapitel- und Übungsseite), `EntwurfListe` (Verwaltung → Prüfung), `loadPublishedContent` |

Anbindung einer App, Beispiel Mathe (`apps/merici-mathe`): Typen `entwurf?` in `src/content/types.ts`; Server `blocks.ts` (`draft?`, `loadBlockCatalog(published)`, `viewableBlock`), `index.ts`, `api.ts` (Routen, `/results`), `mcp/tools.ts`, `lernstand.ts`; Oberfläche `src/content/index.ts` (`isReady`/`isViewable`), `App.tsx`, `main.tsx`, `ui/Book.tsx`, `ui/challenge.app.ts`; Tests `server/tests/entwurf.test.ts`, `src/ui/entwurf.test.ts`.

## Regeln

- Eine Datei kommt in den Kern, wenn sie in allen drei Apps gleich ist und nur Kern-Dateien, npm-/Node-Module oder `@app/...`-Weichen importiert.
- Abhängigkeiten, die Kern-Dateien brauchen, stehen in der `package.json` des Kerns (gleiche Versionsbereiche wie in den Apps).
- Änderungen im Kern gelten sofort für alle Apps: vor dem Commit `npm run check:alle`.

## UI-Kit (`src/ui/kit`, Schritt 2B)

Fachunabhängige Bausteine des Aufgaben-Players: `FeedbackCard` und `FieldNote` (Fehlerkarte, Hinweis am Feld), `HelpBar` (Reiter-Leiste, mit `helpviews.css`),
`TwoStepHint` (Tipp in zwei Stufen), `DockStatus` (Rückmeldungszeile), `TwinOffer` („Ähnliche probieren“), `LevelPop` (Stufenwahl), `ReportButton`,
`nextPraise` (Lob-Reihenfolge). Nur Darstellung bzw. Ablauf; was gezeigt wird, kommt vom Player.
Texte mit Formeln, Aufgabenbilder und gesetzte Terme laufen über `kit/slots.tsx` (`registerKit`; ohne Anmeldung einfacher Text). Alle Fächer melden ihre
Renderer in `src/ui/luecken.app.tsx` an.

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
meldet `onResult(outcome, log, mistakes, { fixedSteps })` und ihren Zustand (`onViewState(state, pos, checked)`) für den Pausen-Stand. Merici Informatik (Kodier-Ansichten) und die Lückenansicht
(`packages/luecken`) laufen darin.

## Aktivitäten-Registry (Schritt 7)

Weitere Arten zu üben (heute: die Kurse von Merici Informatik, Paket `@schule/kurse`) melden sich mit `registerActivity` (Server: `server/activity-registry.ts`) bzw. `registerActivityUi`
(Oberfläche: `src/ui/activities.ts`) an, statt dass Kern-Dateien sie kennen. Die Abfragen für Kern-Dateien stehen in `server/activities.ts` (`activityRoutes`, `activityRecent`, `activityActiveSql`,
`activityDays`, `activityDashboardExtra`, `activityLive`, `activitySolvedSince`, `activityPraise`); ohne Anmeldung liefern sie nichts. Dadurch sind `server/dashboard`, `live`, `admin-school`, `praise` und
`ui/Praise`, `AdminSchool`, `WeekPanel` in allen Apps dieselbe Datei. Bestandsaufnahme und Schnittstelle: `docs/AKTIVITAETEN.md`.

## Kursniveau gA/eA und Kursnamen (Schritt 7, Ziel B)

Für alle Fächer gleich: `src/shared/kurs-namen.ts` (`parseGrade`, `parseLevel`, `kursName`; Schema `ea12ma1`, `ga13ph2`, `ea12if1`, Einführungsphase `EP-ma1`; das Fachkürzel steht im Profil als `kursCode`),
`src/content/niveau.ts` (`Niveau`, `isEaOnly`, `inNiveau`), `src/shared/grades.ts` (`hasNiveau`, `bookGradeOf`, `gradeLabel`) und die Oberfläche `src/ui/niveau.tsx` (Filter „Alle · gA · eA“, Abzeichen),
`src/ui/assign/GradePicker.tsx`, `OtherGrades.tsx`. Sie erscheinen nur, wo der Katalog Jahrgänge (`Book.grade`, Weiche `assign/catalog`: `GRADES`, `bookForGrade`) bzw. `level: "eA"` kennt;
Merici Informatik hat beides leer, also keine sichtbare Änderung. Die Spalte `classes.level` (Schema 27) gibt es nur in Merici Mathe und Merici Physik (Hub `access.ts`); beschrieben wird sie vom gemeinsamen `server/provisioning.ts` im Kern, gesteuert über das Profilfeld `kursniveau` (Mathe und Physik an, Informatik und Musik aus).

## „Stärken und Fehler“ (Kinder)

Zweiter Reiter in „Mein Fortschritt“ (`#/fortschritt/runden`): „Runde für heute“, wiederkehrende Fehler mit dem Weg bis „geschafft“ und eigenem Beispiel, was das Kind kann, geschaffte Fehler, die letzten Runden bis zur einzelnen Aufgabe.

- Server `server/my-rounds.ts` (`myRoundsRoutes`, gemountet in `server/api.ts` jeder App): `GET /me/rounds`, `/me/rounds/:id`, `/me/mistakes/:blockId/:code`, `/me/topics` (Stand je geübter Übung und alle eigenen Fehler für „Für die Arbeit“). Nur Schüler:innen, jede Abfrage an die eigene Sitzung gebunden. Probearbeiten nur mit Ergebnis, Tests der Lehrkraft stehen nicht in `results` und erscheinen nicht. Es wird nichts Neues gespeichert.
- Regeln in `src/shared/my-rounds.ts` (`MY_RULES`): „öfter“ ab 2 Runden derselben Übung; „geschafft“ nach 2 Runden ohne den Fehler auf mindestens derselben Stufe mit je mindestens 3 Aufgaben der Übung (Runden mit voller Fehlerliste und Probearbeiten beweisen nichts und zählen nicht). Gemischte Runden zählen je Übung: Wem ein Fehler gehört, sagt das Protokoll, sonst die übrigen Runden, wenn es eindeutig ist.
- „Runde für heute“ (`#/fortschritt/heute`, `todayRound` im Server, `src/ui/lernstand/TodayPractice.tsx`): je 3 Aufgaben zu höchstens zwei offenen Fehlern, dazu Auffrischen (sicher, seit 14 Tagen nicht geübt) oder Angefangenes. Gemischte Runde mit eigener Stufe je Übung (`MixSession` mit `parts`, `src/shared/mixParts.ts`), gespeichert mit dem festen Titel `TODAY_ROUND_TITLE`. Nicht pausierbar.
- „Für die Arbeit“ (dritter Reiter, nur Fächer mit Probearbeit; `MyProgressPage` mit `exam`): in Merici Mathe `src/ui/arbeit/`. Die gewählten Themen bleiben auf dem Gerät (localStorage), sonst gelten die der letzten Probearbeit.
- Optional je App: `mayPractice` („Frei üben“-Regel, sonst kein Üben-Knopf), `tagOf` (lesbares Stichwort), `canonical` (alte Fehlerkennungen), `lernstandApp.MistakeExample` (eigenes Beispiel; Lücken-Fächer: `@schule/luecken/src/ui/lernstand/MistakeExample`).
- Oberfläche `src/ui/lernstand/MyRounds.tsx`; `src/ui/kidReview.ts` stellt die Rückschau der App auf Kindersprache um.
- Tests: `server/tests/mit-app/my-rounds.test.ts` (läuft in allen Apps).
