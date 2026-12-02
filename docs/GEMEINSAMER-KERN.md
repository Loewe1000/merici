# Gemeinsamer Kern für Merici Mathe, Merici Physik und Merici Informatik

Stand 31.10.2026. Analyse und Plan, noch nicht umgesetzt.

## 1. Befund

Alle drei Apps sind dieselbe Plattform. Merici Physik wurde am 28.10. von Merici abgezweigt (gemeinsame Historie bis
`2fb787e`), Merici Informatik am 31.10. vom selben Commit.

| | Mathe ↔ Physik | Mathe ↔ Informatik |
|---|---|---|
| Plattformdateien identisch | ~65 % | 75 Dateien (Server-Verwaltung, Lob, Tickets, Ferien, Ordner, Editoren) |
| nur Name/Texte/Farben/Schlüssel verschieden | ~30 % | ~35 Dateien |
| Fachkopplung | ~3 % (Aufgabenmodell, Player, MCP-Text, Fehlercodes) | Mathe entfernt (173 Dateien), neutrales Aufgabenmodell |
| echte Feature-Abweichung | ~2 % | Kurse an ~22 Stellen eingehängt |
| Datenbank | identisch (Schema 42) | neu zusammengefasst (v1 + Kurse v2/v3) |

Bereits auseinandergelaufen (seit drei Tagen, täglich mehr):
- nur in Merici Physik: `staleRemark`-Fix im Player, ein React-Root bei HMR, Silbentrennung in Überschriften, leerer
  Katalog (`EMPTY_BOOK`, `addBook`, neutraler Test-Katalog), Pause-Text.
- nur in Merici: Termwert-Kette (`eval`), Beschriftung mit Doppelpunkt, varmark-Formeln (Inhalt, teils im Player).
- nur in Merici Informatik: neutrales Aufgabenmodell mit Ansichten-Registry, einstufige Übungen (`levelWord`), Wochenziel-Text,
  Hausaufgaben-Zahl über mehrere Arten, fachneutrales Schema, Kurse als zweite Aktivitätsart.

Es gibt keinen Weg, Änderungen zwischen den Apps zu übertragen; jede Plattform-Verbesserung muss heute dreimal von
Hand nachgezogen werden. **Jetzt ist der billigste Zeitpunkt**: Die Abweichung ist noch klein und fast nur kosmetisch.

## 2. Zielbild: ein Monorepo mit Paketen

```
schulplattform/                 (ein Git-Repo, npm workspaces)
  packages/
    kern/            Plattform: Server (Hono, SQLite, IServ/OIDC, Klassen, Rechte, Verteilen, Hausaufgaben,
                     Trainingspläne, Serien, Lernstand, Lob, Fragen/Meldungen, Dashboard, Schulüberblick, Live,
                     Export/Gesprächsbogen, MCP-Grundgerüst, Demo-Gerüst) + UI (Shell, Router, Player-Rahmen,
                     Lernstand-Ansichten, Verteilen, Editoren, Touren-Gerüst, Einstellungen) + shared (Regeln)
    luecken/         Lückenaufgaben-Modell (Content-Knoten, Lücken, Prüfung, Lösungswege, Tastenfelder,
                     MathLive) als registrierte Aufgabenart – genutzt von Merici Mathe und Merici Physik
    werkstatt/       Aufgaben-Werkstatt (KI, Vorlagen, Prüfrechte) als Erweiterung zu `luecken`
    kurse/           Programmierkurse (Engine, Welten, Editoren, Kurs-API, Freigaben, Kurs-Lernstand)
  apps/
    merici-mathe/    Profil, Mathe-Katalog und -Generatoren, Mathe-Knoten (Verfahren, Konstruktion …), Touren-Texte
    merici-physik/   Profil, Physik-Katalog, Physik-Knoten (flow, konten, kaestchen, bewegung)
    merici-informatik/ Profil, Kodierungs-Übungen (eigene Aufgabenart „kodier“), bindet `kurse` ein
```

Warum Monorepo und nicht ein veröffentlichtes npm-Paket oder Git-Submodule:
- **Jede Kern-Änderung wird sofort gegen alle drei Apps geprüft** (Typen, Tests, Build) – ein Paket mit Versionen
  würde Abweichungen nur verschieben („Mathe auf Kern 1.4, Physik noch auf 1.2“).
- Ein Commit kann Kern und App gemeinsam ändern; kein Veröffentlichen, kein Versions-Pinning.
- Deploy bleibt pro App getrennt (eigenes Image, eigene Datenbank, eigene Subdomain, eigener Compose-Projektname).

## 3. Schnittstellen des Kerns

1. **App-Profil** (`apps/*/profil.ts`): Name, Logo, Farbtokens, Fach-Wortschatz („Mathestunde“ / „Physikstunde“ /
   „Unterrichtsstunde“), Klassen-Regex für IServ-Gruppen, Standard-Schulname, DB-Dateiname, Cookie- und
   Storage-Präfixe, **HMAC-Salze (bestehende Werte unverändert übernehmen – sonst brechen Pseudonyme und
   verschlüsselte Schlüssel)**, Feature-Schalter (Werkstatt, MCP, Kurse).
2. **Aufgabenarten** (aus Merici Informatik): `ExerciseDef {id, kind, levels, generate, keyOf, summarize}`,
   `Task {blockId, kind, level, seed, key, data}`, `registerExerciseView(kind, View)` mit `onResult(first|second|failed,
   log, mistakes)`. Merici Mathe und Merici Physik registrieren `kind: "luecken"`; `keyOf` rechnet den bisherigen
   Fingerabdruck über Einstieg und Schritte → **gespeicherte Schlüssel bleiben gleich**.
3. **Knoten-Registry im Paket `luecken`**: je Knotenart Renderer, leere Eingabe, Prüfung, Musterlösung, Textform
   (MCP, Lehrkraft), Werkstatt-Schlüssel, Fingerabdruck-Regel. Physik-Knoten werden registriert statt `types.ts`,
   `check.ts`, `Player.tsx`, `tasktext.ts` und das Werkstatt-Schema zu ändern (heute geschlossene Unions).
4. **Katalog**: `Book > Chapter > Section > BlockInfo`, eingespeist von der App (`addBook`), leerer Katalog erlaubt.
   Sichtbarkeitsfilter (gA/eA, Jahrgang) als optionale Funktion der App, nicht im Kern.
5. **Aktivitätsarten** (für Kurse, später weitere): `registerActivity({ routes, migrations, nav, lernstandTab,
   homeworkKind, activitySources: {recent, activeKids, live, stuck, schoolCounts}, praiseReasons, mcpTools,
   demoSeed })` – ersetzt die ~22 direkten Eingriffe, die Merici Informatik heute in Kern-Dateien hat.
6. **Migrationen mit Namensraum**: `kern:n`, `luecken:n`, `werkstatt:n`, `kurse:n` in `meta`. Bestehende Datenbanken
   bekommen eine Basislinie: Mathe/Physik „Schema 42“ ⇒ `kern:1, luecken:1, werkstatt:1` als erledigt markiert;
   Merici Informatik „v3“ ⇒ `kern:1, kurse:2`. Kein Datenumbau beim Umzug.
7. **Player-Verträge**: `RoundSource`, `PlayerSnapshot` v2 (Merici Informatik) + Lesen von v1 für pausierte Mathe-Runden;
   `TaskLog {task, outcome, log}` + Lesen alter `steps[]`-Protokolle in der Lückenansicht.

## 4. Vorgehen in Schritten (jeder Schritt einzeln deploybar, jederzeit anhaltbar)

0. **Sofort, vor dem Umbau – Abweichungen zurückführen** (je ½ Tag): staleRemark, HMR-Root, Silbentrennung,
   `EMPTY_BOOK`/`addBook`/Test-Katalog nach Merici; `levelWord`, Wochenziel-Text, Hausaufgaben-Zahl,
   „Jetzt wichtig“-Untertitel nach Merici Mathe und Merici Physik; Termwert-Kette nach Merici Physik. Ab jetzt
   Plattform-Änderungen nur noch in Merici machen und gezielt übernehmen, bis Schritt 1 steht.
1. **Monorepo anlegen** mit den drei Apps unverändert unter `apps/` (Historie per `git subtree`/`filter-repo`
   übernommen), gemeinsame Prüfung `npm run check:alle` (Typen, Tests, Build aller drei). Noch keine Pakete.
2. **App-Profil einführen** und alle Namen/Texte/Schlüssel/Farben daraus lesen – danach sind ~30 % der
   „verschiedenen“ Dateien identisch.
3. **Kern herausziehen, identische Module zuerst**: Server-Verwaltung (Klassen, Rechte, Ordner, Ferien, Tickets, Lob,
   Wochenziel, Export, Schulüberblick), `src/shared`-Regeln (sure, lernstand, praise, schedule), UI-Bausteine. Nach
   jedem Modul: alle drei Apps importieren aus `packages/kern`, alle Prüfungen grün.
4. **Aufgabenarten-Schnittstelle** in den Kern (Modell von Merici Informatik), Mathe/Physik hängen ihr Lückenmodell als
   `kind: "luecken"` an; Player-Rahmen aus dem Kern, Lückenansicht im Paket `luecken`. Größter Schritt (Player.tsx
   3000 Zeilen). Prüfstein: Fingerabdruck-Vergleich `dump-tasks --keys` vorher/nachher in Merici Mathe und Merici Physik
   identisch, Selbsttest grün, pausierte Runden (v1) setzen fort.
5. **Knoten-Registry** in `luecken`; Physik-Knoten wandern nach `apps/merici-physik`.
6. **Werkstatt als Paket** (beide Lücken-Apps), Rechte „Aufgaben prüfen/schreiben“ aus dem Paket.
7. **Aktivitäts-Registry** + Kurse als Paket; Die Eingriffe von Merici Informatik in Kern-Dateien verschwinden.
8. **Migrationen mit Namensraum** inkl. Basislinie für die drei Produktiv-Datenbanken (vorher Sicherung, Probelauf
   mit Kopie der echten DB).

Grober Aufwand: Schritt 0 ein Tag, 1–3 zwei bis drei Tage, 4–5 drei bis fünf Tage, 6–8 zwei bis drei Tage.

## 5. Qualität sichern

- **Ein Befehl prüft alles**: `npm run check:alle` (Typen, Lint, Server-Tests, Inhalts-Selbsttests, Build für alle
  drei Apps) – Pflicht vor jedem Commit am Kern; Agenten prüfen gezielt, der Hauptagent zentral (wie bisher).
- **Vertragstests im Kern** mit neutralem Test-Katalog (aus Merici Physik `test-catalog.ts`): Verteilen, Hausaufgaben,
  Lernstand-Regeln, Lob, Pause/Fortsetzen, MCP – unabhängig vom Fach.
- **Unveränderte Fachprüfungen** je App: Mathe-Selbsttest, Fingerabdruck-Schnappschuss, Physik-Selbsttests,
  Kurs-Inhaltsaudit (444 Level) und Engine-Tests.
- **Browser-Rauchtest je App** (Playwright, neu): Anmelden (Demo), eine Übung lösen, Hausaufgabe verteilen,
  Lernstand öffnen; bei Merici Informatik zusätzlich ein Level lösen.
- **Deploy erst, wenn alle drei grün sind**; Deploy-Skripte mit festem Compose-Projektnamen und DB-Sicherung
  (vorhanden). Ein Kern-Update geht nacheinander auf die drei Subdomains, nicht gleichzeitig.
- **Keine Verhaltensänderung in Umbau-Commits**: Umbau und Feature-Arbeit getrennt committen; Umbau-Commits müssen
  ohne Test-Anpassung grün bleiben (außer Importpfaden).

## 6. Risiken

| Risiko | Gegenmittel |
|---|---|
| Player-Umbau bricht Mathe-Eingaben | Lückenansicht zuerst 1:1 aus Merici übernehmen (nur Rahmen trennen), Selbsttest + Browser-Rauchtest |
| Fingerabdrücke ändern sich | `keyOf` = alter `taskKey`, Vergleich vor/nach |
| Pseudonyme/verschlüsselte KI-Schlüssel ändern sich | Salze im Profil mit heutigen Werten |
| Migrations-Basislinie falsch erkannt | Erkennung an `schema_version` + Tabellenliste, Probelauf auf DB-Kopie |
| Weiterentwicklung stockt während des Umbaus | Schritt 0 + jeder Schritt einzeln deploybar; Feature-Arbeit in Merici weiter möglich |
| Touren/Demo enthalten Fachtexte | Touren-Gerüst im Kern, Szenen-Texte aus dem Profil/der App |
