# @schule/kurse: Kurse mit Levels

**English:** Course engine and editors (block-based and text-based programming, SQL, browser-checked simulation courses) as an
"activity" of the platform, used by the computer-science and physics apps. Status: work in progress.

Programmierkurse (und im Browser geprüfte Kurse) als Aktivität der Plattform. Der Code ist unverändert aus `apps/merici-informatik` hierher gezogen
(gleiche Ordnernamen: `src/course`, `src/ui/course`, `src/ui/teacher-course`, `src/shared/course-*.ts`, `server/course*.ts`, `server/content-audit`, `server/tests/course-*`).
Die App erreicht alles mit `@schule/kurse/...`; das Paket erreicht Hubs der App (Datenbank, Config, API, Router, Typen) über die Weiche `@app/...`.

## Anmeldung am Kern

Der fachunabhängige Teil steht in `server/course-activity-core.ts` (`registerCourseActivity({ kidRoutes?, praise? })`). Die Datei `server/course-activity.ts` gibt die
Programmier-Routen (`/api/course`) und das Lob „Kapitel geschafft“ dazu; Physik (`apps/merici-physik/server/activities.app.ts`) die Routen für im Browser geprüfte Kurse
(`server/course-client-progress.ts`, `/api/simkurs/progress`, mit Konto-Sitzung auch Entwürfe begonnener Level) und `praise: false`. Tabellen für Apps ohne eigene Kurs-Migration: `courseSchemaSql` in `server/course-schema.ts`.

`server/course-activity.ts` ruft `registerActivity` (Kern: `server/activity-registry.ts`) auf: Routen (`/api/course`, Freigaben/Hausaufgaben/Lernstand der Lehrkraft),
Kurs-Abgaben in „Zuletzt geübt“, aktive Kinder, Wochentage, gelöste Level, hängende Kinder, Live-Ansicht, Schulzahlen und das Lob „Kapitel geschafft“.
`src/ui/course-activity.ts` meldet die Oberfläche an (`registerActivityUi`, heute: Kopfzeile des Lob-Anlasses).
Die App hängt beides über ihre Weichen `server/activities.app.ts` und `src/ui/activities.app.ts` ein.

## Katalog der App

Die Server-Dateien des Pakets kennen keine Level direkt. Sie lesen Level, Kapitel, Welten, Pflicht-Level und die optionale Pflichtfolge aus `catalog`
der Weiche `@app/server/course-catalog.app.ts` (Schnittstelle `CourseCatalog` in `server/course-catalog.ts`). Merici Informatik reicht seine Task-/Chapter-Objekte unverändert durch.
`server/course.ts` (Programmier-Engine) und `demo-courses.ts` bleiben spezifisch für Merici Informatik.

## Lehrkraft-Oberfläche der App

`src/ui/teacher-course` kennt keine App. Was fachlich ist, liefert die UI-Weiche `@app/src/ui/course-catalog.app.ts`: `teacherCatalog.load()` gibt den neutralen
`TeacherCatalog` (Gruppen, Welten mit Titel/Bild, Kapitel, Level mit Pflicht/spielbar; Typen in `teacher-course/tree.ts`), `BlockPreview` die Blockansicht für Entwürfe
(`null` ohne Programme, dann zeigt `CourseCellDialog` keinen Programm-Abschnitt). Merici Informatik lädt `GET /api/course?summary=1` und ordnet nach Bereichen; Physik baut den
Katalog aus `src/sim/kurse.ts` (eine Gruppe ohne Überschrift, keine Bilder). Die App verdrahtet Router (`teacherCourses`, `lernstand(…, "kurse", welt)`, `kursLevel`),
Reiter „Kurse“ unter Aufgaben, Lernstand-Unterreiter, `ClassCoursePanel`, Hausaufgaben-Abschnitt und die hängenden Kinder im Dashboard.
MCP: `server/course-mcp.ts` (`registerCourseMcpTools`: `kurse_stand`, `kurse_freigaben`) wird von beiden Apps in ihrem MCP-Server aufgerufen.

## Kursseiten für Kinder

`src/ui/kinderkurs`: Kursliste, Übersicht und Fortschritt für Kurse, die im Browser prüfen (Server: `registerCourseActivity` mit `/api/simkurs`). Die App gibt ihre Kurse
(`KinderKurs`) und je Kurs die Ansicht eines Levels mit, zuerst Merici Mathe (`apps/merici-mathe/src/kurse`). Merici Physik und Informatik haben eigene Seiten.

## Fehler melden

Jede Kursansicht hat oben rechts „Fehler melden“ (`useKursMelden` aus `packages/kern/src/ui/useKursMelden.tsx`, derselbe Dialog wie bei Aufgaben). Mitgeschickt werden Kurs, Level, ein kurzer Stand als Text, Fenster, Geräteart und Version. Der Server nimmt Titel und Adresse aus dem Katalog der App (`server/meldung.ts`) und speichert bei Gästen keinen Stand. Eine neue Ansicht liefert nur ihre Stelle und ihren Stand und hält sich an, solange der Dialog offen ist.

## Tests und Prüfungen

In `apps/merici-informatik`: `npm run test:kurse` (alle `server/tests/course-*.test.ts` dieses Pakets, laufen mit den Hubs der App), `npm run audit:content` (Level-Inhaltsaudit),
`npm run levels:schema` (erzeugt `src/course/levelFormat/setupFields.generated.ts` hier, Schema und Doku in der App).

## Abhängigkeiten

`three` steht auf 0.180 (wie in Merici Informatik) und liegt deshalb in `packages/kurse/node_modules`; Luecken nutzt 0.186.
