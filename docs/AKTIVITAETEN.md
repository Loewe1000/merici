# Aktivitäten-Registry: Bestandsaufnahme (Schritt 7)

Stand 01.11.2026. Grundlage: Vergleich der Plattformdateien von `apps/merici-mathe`, `apps/merici-physik`, `apps/merici-informatik`
(Merici Mathe und Merici Physik sind dort gleich).

## 1. Befund

166 Dateien gibt es in allen drei Apps (ohne Daten). Davon sind 14 überall gleich, 1 unterscheidet nur Merici Physik,
63 unterscheiden sich in allen Apps (Fachinhalt, Hubs, Tests, Touren), und **88 sind in Mathe = Physik, in Informatik
anders** (das sind die „~80 Plattformdateien“ aus dem Plan).

Die Annahme „der Unterschied ist nur der Kurs-Code“ stimmt nur für einen kleinen Teil. Von den 88 Dateien:

| Klasse | Dateien | Bedeutung |
| --- | --- | --- |
| **K** Kurs-Feature | 14 (ganz oder fast ganz) | Kurse greifen ein: Registry-Haken (siehe 3) |
| **D** Drift | ~10 | Informatik hat neuere/andere Formulierung; bessere Fassung übernehmen oder Profil-Wort |
| **L** Informatik fehlt Mathe-Funktion | ~60 | Lücken-/Werkstatt-/Niveau-/Rechte-/Fehlerliste-Funktionen, die es nur in Mathe/Physik gibt (`@schule/luecken`, `teacher_rights`, `classes.level`, `calc_methods`, `mistakes_json` …). Gleich machen heißt: Nutrotto bekommt diese Funktionen hinter einem Schalter und die Tabellen dazu. Kein Registry-Thema, sondern Schritt 8 (gemeinsames Schema) |
| **F** Fachunterschied | ~10 | Katalogmodell: Mathe/Physik „Jahrgang“ (`grade`), Informatik „Buch“ (`bookId`); Demo-Daten; Texte |

Kein Plain-Drift-Fall ist riskant; die Klasse L ist der eigentliche Grund, warum die Dateien nicht gleich werden.

## 2. Server

| Datei | Diff-Zeilen | Klasse | Was | Ausgang |
| --- | --- | --- | --- | --- |
| `server/praise.ts` | 3 | K | Anlass „Kapitel geschafft“ | Haken `praise`; Datei gleich → Kern |
| `server/live.ts` | 32 | K | Kurs-Entwurf = „übt gerade“, Kurs-Abgabe = „online“ | Haken `live`; Datei gleich → Kern |
| `server/dashboard.ts` | 35 | K+D | Kurs-Abgaben in „Zuletzt“, Aktive, Wochentage, „hängt“; `profil.fach` statt „Informatik“ | Haken `recent`, `activeUsers`, `days`, `stuck`; Datei gleich → Kern |
| `server/admin-school.ts` | 26 | K+F | gelöste Level je Woche; `!b.workshop` fehlt in Informatik | Haken `schoolCounts`; `b.workshop` gilt auch in Informatik (nie gesetzt) → Kern |
| `server/config.ts` | 2 | K | `coursesOpenByDefault` | Flag bleibt in der Config von Informatik (Hub) |
| `server/app.ts` | 16 | K+L | Kurs-Routen; Werkstatt/Fingerabdrücke nur Merici | Haken `routes`; Datei bleibt (Lücken-Teil) |
| `server/demo.ts` | 56 | K+F | `seedDemoCourses`; Demo-Daten fachlich | Haken `demoSeed`; Datei bleibt (Fachdaten) |
| `server/mcp/tools.ts`, `anon.ts` | 691, 376 | K+L+F | Kurs-Werkzeuge, Katalogmodell | Haken `mcpTools` nur dort, wo Kurse Werkzeuge anmelden; Dateien bleiben |
| `server/db.ts` | 1731 | K+L | Kurs-Tabellen, 15 Merici-Tabellen/Spalten | bleibt je App (Schritt 8, siehe 5) |
| `server/lernstand.ts`, `-routes.ts`, `export.ts`, `access.ts`, `assign.ts`, `worksheets.ts`, `paused.ts`, `blocks.ts`, `api.ts`, `overview.ts`, `releases.ts`, `mcp/results.ts`, `mcp/rueckmeldungen.ts` | 5 bis 131 | L/F | Niveau, Rechte, Fehlerliste, Lösungsweg, Rechenverfahren, Jahrgang statt Buch | bleiben je App (Hubs) |
| `server/sessions.ts`, `provisioning.ts`, `rights.ts` | je 1 bis 6 | K+D | Kursniveau nur Mathe/Physik, Lehrkraft-Rechte je App, `toApiUser` je App | Kern (`packages/kern/server/`); Haken im Profil: `kursniveau`, `teacherRights`; in der App bleibt eine Weiche, in `sessions.ts` zusätzlich `toApiUser` |

## 3. Oberfläche

| Datei | Diff | Klasse | Was | Ausgang |
| --- | --- | --- | --- | --- |
| `ui/Praise.tsx` | 1 | K | Zeile „Kapitel geschafft“ | Haken `praiseLine`; gleich → Kern |
| `ui/WeekPanel.tsx` | 6 | K | Level je Tag | `d.levels` ist optional: die Fassung von Informatik für alle → Kern |
| `ui/AdminSchool.tsx`, `shared/admin-school.ts` | 12, 6 | K+D | Level-Kacheln; „gerechnet/gelöst/geübt“ | `levels` optional, Wörter aus dem Profil → Kern |
| `ui/dashboard-home.css`, `ui/tour/tour.css` | 1 | D | Merici hat eine Regel mehr | Merici-Fassung für alle → Kern |
| `ui/Dashboard.tsx` | 53 | K+L | „hängt“-Zeilen, Kurs-Zelle, Niveau-Hinweis | bleibt (Haken wären Dashboard-Umbau) |
| `ui/router.ts`, `App.tsx`, `ui/Teacher.tsx`, `ui/lernstand/LernstandTab.tsx`, `StudentPage.tsx`, `ui/Book.tsx` … | 31 bis 182 | K+L | Routen, Reiter, Kurs-Seiten | bleiben (Routenunion ist Hub) |
| `shared/api-types.ts`, `shared/lernstand.ts`, `shared/praise.ts`, `src/api.ts` | 11 bis 483 | K+L+D | Typen und Text-Wörter (Lösungsweg/Scheitern) | bleiben (Hubs) |
| übrige 40 kleine UI-Dateien | 1 bis 34 | L/F | Werkstatt-Lader, ToolBadge, Fehlerliste, Formelhinweis, Rechenverfahren | bleiben |

## 4. Entwurf `registerActivity`

Nur Haken, die oben gebraucht werden. Server und Oberfläche getrennt (Server importiert keine UI).

- Server `packages/kern/server/activities.ts`: `registerActivity({ id, routes, recent, activeUsers, days, stuck, live, schoolCounts, praise, demoSeed })`,
  Abfragen `activityRoutes`, `activityRecent`, … die Kern-Dateien aufrufen. Ohne Anmeldung liefern sie leere Ergebnisse, Merici Mathe und Merici Physik merken nichts.
- Oberfläche `packages/kern/src/ui/activities.ts`: `registerActivityUi({ praiseLine })`.
- Nicht umgesetzt (keine Verbraucher in gleich gemachten Dateien): `nav`, `lernstandTab`, `homeworkKind`, `mcpTools`, `migrations`, `apiTypes`, Config-Flags.
  Die Namen bleiben im Plan, werden aber erst gebaut, wenn Router/App/Teacher gemeinsam werden.

## 5. Datenbank

Mathe/Physik Schema 42, Informatik eigene zusammengefasste Fassung. `db.ts` unterscheidet sich in 1731 Zeilen, weil Informatik
die Merici-Tabellen (Werkstatt, Rechte, Niveau, Prüfungen, Rechenverfahren) nicht hat. Ein gemeinsames `db.ts` bedeutet,
die Produktiv-Datenbank von Informatik um diese Tabellen zu erweitern. Das ist Schritt 8 und wird hier **nicht** gemacht.
