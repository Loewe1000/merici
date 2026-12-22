# @schule/luecken: Lückenaufgaben-Player

**English:** Fill-in-the-gap exercise player used by all subject apps: content model, answer checking, input pads,
renderers and the task workshop. Status: work in progress.

Das gemeinsame Aufgabenformat aller Fächer (Mathe, Physik, Informatik, Musik) als Aufgabenart „luecken“: Adapter zum Aufgabenmodell des Kerns (`src/adapter.ts`, `src/exercise.ts`),
Lesen alter und neuer Protokolle (`server/log-compat.ts`) und der Aufgaben-Player (`src/ui`, `src/parts`, `src/hooks`, `src/logic`).
Dateien der Apps (Inhalte, Tastenfelder, Renderer) erreicht das Paket über die Weiche `@app/...` (siehe README des Kerns).

## Inhaltsmodell, Werkstatt, Eingaben (Schritt 3)

Seit Schritt 3 liegt alles, was in Merici Mathe und Merici Physik gleich ist und zur Lücken-Aufgabe oder zur Werkstatt gehört, hier: `src/content` (Bausteine des Inhaltsmodells, Werkstatt-Format `workshop/`),
`src/ui/content` (Darstellungen: Formeln, Zeichnungen, Lücken), `src/ui/workshop`, `src/ui/review`, `src/ui/inputlab`, Tastenfelder (`NumberPad`, `TermPad`, `FloatingPad`), `server/workshop*.ts`,
`reviews`, `textfix`, `fehler*`. Was je App anders ist (Katalog `blocks/`, `index.ts`, Knoten-Registrierung, Server-Hubs) bleibt in der App und wird über `@app/...` erreicht.
Tests, die die Hubs der App brauchen, liegen in `server/tests/mit-app/` und laufen mit `npm run test:luecken` in Merici Mathe und Merici Physik.
Generatoren (`scripts/gen-common-words.ts`, `gen-builtin-templates.ts`) schreiben in dieses Paket.

## Ein Format für alle Fächer

Inhaltsmodell (`src/content/types.ts`), Prüfung (`src/content/check.ts`), `ContentView`, `StaticTask`, `HintLadder`, Textfassung und Protokoll (`src/shared/logs.ts`) liegen
hier. Die gleichnamigen Dateien der Apps sind nur noch Weiterleitungen. Was es nur in einem Fach gibt, meldet das Fach an:

| Anschluss | Datei der App | Inhalt |
| --- | --- | --- |
| Typen | Modulerweiterung von `FachInhalte`, `FachLuecken`, `FachEingaben` | eigene Knoten, Lücken und Eingaben |
| `registerFachPruefung` | `src/content/check.ts` | Lücken eines Knotens, leere Eingabe, Lösung, Urteil |
| `registerFachAnsicht` | `src/ui/content/nodeViews.app.tsx` | Darstellung der eigenen Knoten |
| `registerLuecken` | `src/ui/luecken.app.tsx` | Tastenfelder, Hinweis bei leerer Eingabe |

**Informatik und Musik** erzeugen ihre Aufgaben weiter in der Form des Fachs und übersetzen sie danach (`alsLuecken` in `src/content/kodier/luecken.ts` und
`src/content/musik/luecken.ts`): Auswahl → `choice`, Zuordnen → `match`, Ordnen → `sort`, alles andere → ein Fach-Feld. Der Fingerabdruck (`taskKey`) kommt aus der Form des Fachs und
bleibt dadurch gleich. Früher gespeicherte Aufgaben, Protokolle und Pausen werden beim Anzeigen umgewandelt, in der Datenbank ändert sich nichts.
`src/content/gemeinsam.selftest.ts` der App prüft, dass die Übersetzung jede Antwort genauso beurteilt wie die Prüfung des Fachs.

## Player (Schritt 2B)

Der Ablauf einer Übungsrunde (Stufe wählen, Rundenende, Speichern, Pausieren) steht im Kern (`packages/kern/src/ui/player/`, siehe dort im README). Hier liegt die Ansicht der Lückenaufgaben.

| Ordner | Inhalt |
| --- | --- |
| `src/ui/PracticeRound.tsx`, `LueckenExerciseView.tsx` | eine Runde: der Rahmen des Kerns (Kopf, Punkte, Weiter, Pause, Dialoge) mit der Lücken-Ansicht der Aufgabe |
| `src/ui/round.ts`, `snapshotCompat.ts` | Verträge der Runde für Aufgaben in der gespeicherten flachen Form (`RoundSource`, `RoundPause`), Pausen-Stand Version 1 und seine Umwandlung |
| `src/parts/` | `StepList`, `StepHelp`, `AttemptCards`, `PadArea` (Tastenfelder im Bereich unten, `<aside class="player-dock">` gehört dem Rahmen) |
| `src/hooks/` | `useRound` (setzt zusammen) · `useRoundState` · `useNumberKeys` · `useTermKeys` · `useGapFocus` · `useStepRunner` · `useStepScroll` · `useHardwareKeys` |
| `src/logic/` | reine Funktionen: `padPlan`, `cardDetail`, `inputEmpty`, `tafel` (digitHole, leadingEmpty, reorderGuard), `stepRun`/`stepReducer`, `evaluateStep`, `collectMistakes`, `rows`, `chain` … mit Tests (`npm run test:logic` in der App) |
| `src/registry.ts` | `registerLuecken({ nodes, pads, headerBadges, variants })` |

Teile und Hooks bekommen den Stand als Tasche (`Round = ReturnType<typeof useRound>`).
Reihenfolge der Hooks und Effekte ist unverändert und wichtig (React-Reihenfolge, `useGapFocus` vor `useStepRunner` vor `useStepScroll` vor `useHardwareKeys`).

## Fach anmelden: `apps/<app>/src/ui/luecken.app.tsx`

Der Player lädt diese Datei selbst (Weiche). Sie ruft `registerLuecken` (und `registerKit` für die Bausteine des Kerns) einmal auf:

```ts
registerLuecken({
  pads: { NumberPad, NumberCardPad, TermPad, IntervalPad, FloatingPad, PadLayoutButton }, // Tastenfelder (Pflicht für PadArea)
  headerBadges: [ToolHeaderBadge],                 // kleine Marken im Kopfband neben der Stufe
  variants: { Question, Switch, useMethods },      // Rechenweg-Wahl (nur Mathe); useMethods = Hook mit Wahl, „noch nie gefragt“, Rechenarten
  fitSkip: [".konten"],                            // Zeichnungen, die autoFit nicht verkleinert (CSS-Auswahl; Physik)
  nodes: {
    inputEmpty, pointish, emptyHint, hitPrefix,    // Eingabearten, die nur ein Fach kennt (Physik: Energiekonten, Kästchen; „Deine Säulen“)
    chain: { letters, isEval, keys },              // Umformungs-/Termwert-Kette (Mathe)
  },
});
```

Fachwissen steht nur hier und in den Dateien der Apps, nicht im Paket: Mathe = `variants`, `chain`; Physik = `fitSkip`, `nodes.inputEmpty/pointish/emptyHint/hitPrefix`
(Merici Physik). Die Darstellungen eigener Inhaltsknoten (Physik: `flow`, `konten`, `kaestchen`, `bewegung`) liegen in `apps/<app>/src/ui/content/nodeViews.app.tsx`
(Weiche neben `ContentView.tsx`, weil `ContentView` auch außerhalb des Players läuft, z. B. im Skript `svg-export`). `src/ui/autoFit.ts` und `src/ui/worked.tsx` (Lösungsweg)
sind seit Schritt 2D im Paket.

Alles Optionale fehlt = der Player verhält sich wie ohne diese Sache.

## Kern-Rahmen (Schritte 2C, 2D)

Der Rahmen des Kerns (`packages/kern/src/ui/player`) spielt Runden und zeigt Rückschau, Vorschau, Werkstatt-Vorschau und ReviewScreen.
**Der frühere Lücken-Player (`LueckenView`, Schalter `kern.player` / `?kernplayer`) wurde am 2026-11-01 entfernt.** Es gibt keinen Rückfall mehr.
Die Apps rufen `PracticeRound` aus `ui/Player` auf (`src/ui/PracticeRound.tsx`).

| Datei | Inhalt |
| --- | --- |
| `src/ui/PracticeRound.tsx` | Rahmen mit den Eigenschaften der Apps; `kernSource` (Altform → Kern-Aufgaben), `taskLogOf` (Protokoll des Rahmens → Altform), Umwandlung des Pausen-Stands |
| `src/ui/LueckenExerciseView.tsx` | Ansicht der Übungsart „luecken“: im Spielen eingebettet (`host`), sonst lesend (`ReadOnlyLuecken`) |
| `src/hooks/embed.ts`, `useEmbedBridge.tsx` | Anbindung an den Rahmen: `useRoundState` bekommt `embed` (Aufgabe, gesicherter Stand, Rahmen); Dock (`host.setDock`), Zustand (`onViewState`), Entwurf, „Aufgabe melden“ |
| `src/ui/snapshotCompat.ts` | Pausen-Stand v1 → v2 (`toV2`, `upgradeSnapshot`), `LueckenViewState` (`view.state`) |
| `src/ui/TaskBody.tsx`, `ReadOnlyLuecken.tsx` | Rückschau/Vorschau über `ExerciseBody` (RunLog, TaskPreview, Werkstatt-Vorschau, ReviewScreen, DevGallery, TaskSnippet, assign/Preview, TextFixes) |
| `src/frameSlots.tsx` | Anschlüsse des Rahmens an die App (Texte, Stufenwahl, „Aufgabe melden“) und Anmeldung der Ansicht |
| `src/framePlay.harness.tsx` | gespielte Runden im Rahmen in jsdom (`npm run test:frames` in der App): Ergebnis je Spielweise (richtig, erst falsch, zweimal falsch, ähnliche Aufgabe), Protokoll und Rundenergebnis, Pausen-Stände v2, Fortsetzen aus v2 und aus einem v1-Stand (`src/testkit/snapshotV1.ts`), Rückschau/Vorschau |

Pausen-Stand v2 (`PlayerSnapshot` im Kern): wie v2 von Merici Informatik, dazu `current.twin`, `marks.twins`, `record.twins/fixedSteps` und `view: { state, pos: { step, tries } }`.
`view.state` = `LueckenViewState` `{ stepIdx, runs, hintLevel, steps?, example?, verfahren? }` (`steps` nur solange die Aufgabe offen ist, danach in `result.log.steps`).
Geschrieben wird nur v2. Alte v1-Stände (so schrieb sie der frühere Player) werden weiter gelesen und setzen den Rahmen beim Fortsetzen fort (Client `upgradeSnapshot`, Server `pausePosOf` für v1 und v2; die Golden-Fixtures des Servers bleiben). Gespeicherte Protokolle (TaskLog) bleiben in der Altform.
