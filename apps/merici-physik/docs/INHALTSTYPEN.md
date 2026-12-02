# Neue Inhalts- und Eingabetypen (Kurzreferenz für Generatoren)

Stand: 25.09.2026. Maßgeblich sind die Kommentare in `src/content/types.ts`. Jeder Typ hat ein Beispiel in `src/ui/devSamples.ts` (`#/dev` → „Einzeln testen“). `npm run test:content` prüft diese Beispiele mit.

Grundregeln:
- Alle neuen Felder sind optional. Setze sie nur, wenn du sie brauchst, denn sie gehen in den Fingerabdruck (`taskKey`) ein.
- Keine Eingabe zeigt den gesuchten Wert an: keine Gradzahl am Schenkel, keine Koordinaten am Punkt, keine Prozentzahl am Kreisteil.
- `dump-tasks` zeigt alle Typen lesbar an, z. B. `[[±−4]]`, `[[Term 5x + 4 (combined)]]` und `Winkel zeichnen: [[65° ±2]]`.

## Zahlenlücke: negativ und mit Toleranz

```ts
{ gap: "number", answer: -4, signed: true }                 // Minus-Taste (schaltet das Vorzeichen um)
{ gap: "number", answer: -2.5, signed: true, decimal: true }
{ gap: "number", answer: 40, unit: "°", tolerance: 2 }      // 38 bis 42 sind richtig (Messen, Ablesen am Graphen)
```
- Die Anzeige verwendet das Unicode-Minus „−“.
- Richtiger Betrag mit falschem Vorzeichen gibt die Rückmeldung „Achte auf das Vorzeichen.“
- Der Selbsttest schlägt fehl, wenn eine negative Antwort ohne `signed` vorkommt.

## 1. Koordinatensystem (`t: "coord"`), erweitert

```ts
{ t: "coord", xMin: -5, xMax: 5, yMin: -4, yMax: 4,            // vier Quadranten
  points: [{ at: [3, 3], label: "P" }],
  place: [{ gap: "gridpoint", label: "A", answer: [-3, 2] }],
  connect: "closed" }                                          // gesetzte Punkte verbinden: "open" | "closed"

{ t: "coord", xMax: 6, yMax: 80, yStep: 10, yLabelEvery: 20,   // Wert je Kästchen, Beschriftung alle …
  xLabel: "Zeit in h", yLabel: "Weg in km",
  lines: [{ points: [[0, 0], [2, 30], [3, 30], [6, 75]], label: "Lena" },
          { points: [[0, 0], [6, 60]], dashed: true, color: "coral", dots: true }] }
```
- Alle Koordinaten sind Achsenwerte. `place` rastet auf `xMin + k·xStep`.
- Ohne die neuen Felder sieht alles aus wie bisher (1. Quadrant, Einerschritte).
- Höchstens 40 Kästchen je Achse (prüft der Selbsttest).
- `GridPointGap.accept?: Pt[]` nimmt weitere richtige Lagen an.

## 2. Figuren (`t: "figure"`): neue Elemente

```ts
{ k: "circle", center: [4, 4.5], r: 3, label: "k", dashed?, fill?, color? }
{ k: "arc", center: [4, 4.5], r: 3.8, from: 20, to: 160, dashed: true }   // Grad, gegen den Uhrzeigersinn, 0° = rechts
{ k: "angle", at: [9, 8], a: [13, 8], b: [10, 5], label: "α" }            // Winkelbogen ≤ 180°
{ k: "angle", at, a, b, label: "215°", reflex: true, color: "coral", r: 1.5 }
{ k: "segment", from, to, parallel: 1 }   // 1–3 Pfeilspitzen (parallele Linien)
{ k: "segment", from, to, ticks: 2 }      // 1–3 Striche (gleich lange Strecken)
```
- Farben (`color`) für segment, polygon, circle, arc und angle: `"accent"` (Grün), `"coral"` (sparsam einsetzen) oder `"muted"`.
- Die Schenkel eines Winkels sind eigene `segment`-Elemente.
- Koordinaten in Kästchen (5 mm), y zeigt nach unten.

## 3. Winkel messen und zeichnen

Messen: Zeichnung mit `tool: "geodreieck"`, die Antwort kommt in eine normale Zahlenlücke mit Toleranz.
```ts
{ t: "figure", width: 14, height: 9, tool: "geodreieck", items: [ /* Schenkel, angle, point */ ] },
{ t: "text", parts: ["α = ", { gap: "number", answer: 40, unit: "°", tolerance: 2,
  mistakes: [{ value: 140, message: "Du hast an der falschen Skala abgelesen." }] }] }
```
- Das Kind blendet das Geodreieck über einen Knopf ein. Verschieben geht durch Ziehen, Drehen über den runden Griff oder mit zwei Fingern.
- Die cm-Skala passt zum Karo der Zeichnung.

Zeichnen: `angle: AngleGap` an der Figur. Das Kind dreht den zweiten Schenkel um den Scheitel, Rastung 1°.
```ts
{ t: "figure", width: 14, height: 9, tool: "geodreieck",
  items: [{ k: "point", at: [4, 8], label: "S" }],
  angle: { gap: "angle", at: [4, 8], from: [12, 8], answer: 65, label: "α" } }
// tolerance (Standard 2), either: true = auch im Uhrzeigersinn richtig, length = Schenkellänge in Kästchen
```
- `answer` ist der Winkel gegen den Uhrzeigersinn, vom festen Schenkel aus gemessen. Er darf auch überstumpf sein (z. B. 250).
- Den festen Schenkel zeichnet die App selbst.
- Wer an der Gegenskala abliest (180° − α), bekommt einen gezielten Hinweis.

## 4. Punkte auf Kästchenpapier (`t: "grid"`)

```ts
{ t: "grid", cols: 12, rows: 8,
  polygons: [{ points: [[1, 1], [4, 2], [2, 6]] }],
  lines: [{ from: [6, 0], to: [6, 8], extend: "line", dashed: true, color: "coral", label: "a" }],  // Spiegelachse
  points: [{ at: [1, 1], label: "A" }, { at: [6, 4], center: true, label: "Z" }],                   // center = Drehzentrum
  place: [{ gap: "gridpoint", label: "A′", answer: [11, 1] }, /* … */],
  connect: "closed",     // Bildfigur beim Setzen verbinden
  snap: 0.5 }            // optional: auch Kästchen- und Kantenmitten
```
- Gitterpunkt-Koordinaten mit y nach unten, wie beim übrigen Kästchenpapier.
- `place` und `shade` nicht im selben Gitter verwenden.

## 5. Kästchen färben mit Positionsprüfung

```ts
shade: { gap: "shade", cells: erlaubteKästchen, answer: 7, exact: [[5, 1], [6, 1], /* … */] }  // answer = exact.length
```
- Die Rückmeldung nennt nur Anzahlen: „1 Kästchen ist falsch gefärbt, 4 Kästchen fehlen.“
- „Lösung zeigen“ färbt genau die `exact`-Kästchen.

## 6. Termlücke (`gap: "term"`), inline in text und table

```ts
{ gap: "term", answer: "2x + 3", mistakes: [{ term: "2(x+3)", message: "Erst verdoppeln, dann 3 dazu." }] }
{ gap: "term", answer: "5x + 4", form: "combined" }      // „Stimmt – aber fasse noch zusammen.“ (Anmerkung, kostet keinen Versuch)
{ gap: "term", answer: "2x + 2", form: "expanded" }      // Klammern müssen aufgelöst sein
{ gap: "term", answer: "x²", vars: ["x", "y"], maxTerms: 1, fraction: true }
```
- `answer` schreibst du, wie man tippt: implizites Mal (`3x`, `2(x+1)`, `xy`), `*` oder `·`, `:` oder `/`, `^2` oder `²`, Komma oder Punkt.
- Richtig ist jeder gleichwertige Term. Geprüft wird durch Einsetzen von 8 Wertesätzen.
- `form: "combined"` verlangt: keine Klammern, höchstens eine Zahl je Glied, jede Variable nur einmal je Glied und keine gleichartigen Glieder doppelt.
- Tastenfeld: Ziffern, Komma, + − · :, ( ), ², bis zu 4 Variablen (aus `vars`, sonst aus `answer`). Mit `fraction: true` kommt „/“ dazu.
- Die Anzeige erfolgt deutsch („−“, „·“, „:“, Variablen kursiv).
- Ein unfertiger Term wie „2x+“ oder „(x+1“ gibt eine Anmerkung. Ein Term mit falschem Vorzeichen gibt „Achte auf das Vorzeichen.“

## 7. Kreisdiagramm und Streifendiagramm

```ts
{ t: "pie", title?: "Schulweg", labels: ["Bus", "Rad", "zu Fuß"], values: [12, 8, 4], showValues?: true, colors?: ["green", "coral", "blue"] }
{ t: "pie", labels: [...], draw: { gap: "pie", answer: [180, 90, 90], snap: 15 } }          // Grad, Summe 360
{ t: "strip", labels: [...], values: [60, 40], scale: true, showValues?: true }             // scale = Prozentskala
{ t: "strip", labels: [...], draw: { gap: "strip", answer: [30, 50, 20], snap: 5 } }        // Prozent, Summe 100
```
- `values` sind beliebige Anzahlen. Die Anteile rechnet die App selbst aus.
- Werte stehen nur mit `showValues` in der Grafik.
- Die Legende zeigt Farbe und Namen.
- Zeichnen: Das Kind zieht die Grenzen, sie rasten auf `snap` (Standard 5). Es gibt keine Wertanzeige.
- Der Start sind gleich große Teile. Die Lösung darf deshalb nicht selbst gleich groß sein (prüft der Selbsttest).
- `tolerance` ist optional (Standard 0).
- Die Rückmeldung lautet nur „2 Teile sind noch nicht richtig.“ Bei „Lösung zeigen“ erscheinen grüne gestrichelte Grenzen.
- Farben (`PartColor`): green, coral, blue, yellow, purple, gray, white. Ohne Angabe gilt diese Reihenfolge.

## 8. Uhr, Glücksrad, Waage (nur Anzeige)

```ts
{ t: "clock", h: 3, m: 40, label?: "…" }
{ t: "wheel", pointer: true, sectors: [{ color: "green", label: "1" }, { color: "coral", label: "2", weight: 2 }] }   // weight = Feldgröße
{ t: "balance", left: { boxes: 2, weights: [3] }, right: { weights: [5, 4] }, boxLabel?: "x", tilt?: "left" | "right" | "level" }
```

## 9. Zahlenstrahl mit negativem Bereich

Der Zahlenstrahl kann `start < 0` schon ohne Änderung: `{ start: -10, end: 10, step: 1, labelEvery: 5 }`. Die Beschriftung verwendet „−“.

Neu sind Bogenpfeile über dem Strahl, nur zur Anzeige. Sie gehen auch im negativen Bereich:
```ts
{ t: "numberline", line: { start: -8, end: 4, step: 1, labelEvery: 2 }, arrows: [{ from: -5, to: 2, label: "+7" }, { from: 2, to: -1, label: "−3" }] }
```

## Offene Antworten: Bedingung statt fester Zahl

```ts
{ gap: "number", answer: -2, signed: true, decimal: true, accept: "2*x < -3", distinct: "x" }
{ gap: "number", answer: -3, signed: true, decimal: true, accept: "2*x < -3", distinct: "x" }
```
- `accept` ist eine Bedingung in x. Erlaubt sind die Vergleiche `< > <= >= = !=` (auch `≤ ≥ ≠`), Ketten wie `-3 < x <= 2` und die Verknüpfungen `and`/`und` sowie `or`/`oder`. Die Terme folgen der Schreibweise der Termlücke.
- `answer` bleibt eine Beispiel-Lösung für „Lösung zeigen“. Der Selbsttest prüft, dass sie die Bedingung erfüllt.
- Rückmeldung: „Diese Zahl erfüllt die Bedingung nicht.“
- `distinct` ist ein Gruppenname. Alle Lücken derselben Gruppe im Schritt müssen verschiedene Zahlen enthalten, sonst kommt „Du hast eine Zahl doppelt.“ Auch die Beispiel-Lösungen müssen verschieden sein.

## Kreuzzahlrätsel (`t: "crossnumber"`)

```ts
{ t: "crossnumber",
  cells: [
    [{ gap: "select", options: ["+", "−"], answer: 1 }, { gap: "number", answer: 1 }, { gap: "number", answer: 2 }, null],
    [null, { gap: "number", answer: 5 }, ",", { gap: "number", answer: 4 }],
  ],
  numbers: [{ at: [0, 0], n: 1 }, { at: [0, 1], n: 2 }, { at: [1, 1], n: 3 }],   // [Zeile, Spalte]
  across: ["1: (−3) · 4", "3: 10,8 : 2"], down: ["2: …"] }
```
- `null` ist ein schwarzes Feld, ein string ist vorgegeben (genau ein Zeichen, z. B. „,“).
- Eine NumberGap steht für eine Ziffer 0–9. Der Ziffernblock springt nach jeder Ziffer weiter.
- Eine SelectGap wechselt beim Antippen zwischen den Optionen (Vorzeichen oder Komma).
- Höchstens 10 × 10 Felder.

## Anmerkung statt Fehler, Kürzen, Endnullen

```ts
{ gap: "number", answer: 150, unit: "cm", mistakes: [{ value: 1.5, message: "Stimmt – aber gib das Ergebnis in cm an.", remark: true }] }
{ frac: { num: { gap: "number", answer: 1 }, den: { gap: "number", answer: 6 }, reduce: "remark" } }   // oder reduce: "error"
```
- `Mistake.remark: true`: Dieser Wert gibt eine gelbe Anmerkung mit der Meldung. Das kostet keinen Versuch.
- `frac.reduce` gilt nur, wenn Zähler und Nenner beide Lücken sind. Ein wertgleicher, nicht gekürzter Bruch (z. B. 6/36 statt 1/6) gibt:
  - bei `"remark"` die Anmerkung „Stimmt – kürze noch vollständig.“
  - bei `"error"` den Fehler „Kürze noch vollständig.“
- Die Lösung muss vollständig gekürzt sein (prüft der Selbsttest).
- Endnullen: „0,50“ statt „0,5“ gilt wie bisher als richtig, auch ohne Anmerkung. So entscheidet `check.ts` schon immer wertgleich. Eine führende Null („05“) gibt weiterhin eine Anmerkung.

## Füllfarben und Schraffur in Figuren

```ts
{ k: "polygon", points, fill: "coral" }                  // true (= leicht grün) | "accent" | "coral" | "muted"
{ k: "polygon", points, fill: "muted", hatch: "accent" } // hatch: true (Tinte) | "accent" | "coral" | "muted"
```

## Freiwillige Übertragszeile (Notizfelder)

```ts
{ carry: true, cells: [{ gap: "number", answer: 0, width: 1, free: true }, /* … */] }
```
- `NumberGap.free: true` wird nie geprüft. Leer ist in Ordnung, und „Lösung zeigen“ füllt nichts ein.
- Solche Felder bekommen keine grüne oder rote Markierung, und der Ziffernblock springt beim Weitertippen darüber hinweg.
- Setze die Notizfelder in alle Spalten der Übertragszeile. Sonst verrät ihre Lage, wo ein Übertrag entsteht.

## Schriftliche Verfahren: Wahl des Kindes (22.10.2026)

Das Kind wählt sein Verfahren je Rechenart (`src/content/methods.ts`): minus `ae` Abziehen mit Entbündeln (Standard) oder `ee` Ergänzen, plus `unten`/`oben` (Übertrag), mal `standard`/`gitter`, geteilt `lang`/`kurz`. Texte, Schemata und Fehlerhilfen setzen deshalb **kein bestimmtes Verfahren voraus**.
```ts
const schema = subSchema(a, [b], { carry: "gap" });    // Hilfsfunktionen fragen useMethod("sub") selbst ab
const satz = byMethod("sub", { ee: "Ergänze …", ae: "Entbündle …" });   // feste Texte je Verfahren
```
- Erst alle Zufallszahlen ziehen, dann verfahrensabhängig formulieren: kein `rng` und kein `continue` hinter `useMethod`/`byMethod` (sonst `MethodDivergence`). „Fehler finden“: Fehlerart zufällig, dann auf das Gegenstück im Verfahren abbilden.
- `buildTask` erzeugt jede Fassung aus denselben Zahlen (`task.alt`, `task.verfahren`); der Schlüssel kommt immer aus der Schlüssel-Fassung (`KEY_METHODS`, Selbsttest gegen `methods.keys.json`).
- Rechenschema: `strike` (durchgestrichene Spalten einer Zeile), `entry` (Eingabereihenfolge); Gitter `t: "lattice"`. Aufbau-Gitter zum Selbermachen: Abschnitt „Schriftlich rechnen zum Selbermachen“ unten. Fehlerarten je Verfahren in `kinds-*.ts`, neutrale Stichwörter für Lehrkräfte in `src/shared/method-codes.ts`.

## Schriftlich rechnen zum Selbermachen (Aufbau-Gitter, 24.10.2026)

Alle schriftlichen Verfahren (Addition, Subtraktion, Multiplikation, Division, Dezimalzahlen) sind **Karoblatt**: Die Aufgabe steht da, das Kind notiert wie im Heft. Pflicht ist nur das Ergebnis (Division: Quotient, bei „mit Rest“ auch der Rest). Übertrag, Entbündeln, Merkzahlen, Teilprodukte und Zwischenzeilen sind Notizen. Stufe 1 ist **geführt** (Produkt-, Rest- und Teilproduktziffern, im Gitter die Kästchen, sind geprüft), ab Stufe 2 zählt nur das Ergebnis.

Die Knoten bleiben `column` und `lattice`. Die Zellen sind weiter `NumberGap`s. Ziffernblock, Prüfung, Fehlerhinweise, Protokoll, Server und MCP ändern sich deshalb nicht. Neu sind optionale Felder, die nur die Darstellung und die Folgefehler steuern:

| Feld | Wo | Wirkung |
|---|---|---|
| `build: true` | `column`, `lattice` | Aufbau-Gitter. Notizfelder stehen blass in jeder Spalte, nach einer Notiz springt der Ziffernblock zum nächsten **geprüften** Feld (`entry`). |
| `follow: "add" \| "sub" \| "div" \| "mul"` | `column`, `lattice` (nur `"mul"`) | Folgefehler-Nachlauf in `checkStep` (`src/content/columnfollow.ts`). Passt eine spätere Ziffer zur Rechnung, die das Kind mit seinem eigenen früheren Fehler weitergeführt hat, ist sie eine **Anmerkung „Folgefehler“**. Das kostet keinen Versuch und ist keine zweite Fehlvorstellung. Notizen sind nie ein Fehler. Sie erscheinen höchstens leise im „Warum?“ („Dein Übertrag bei den Zehnern: 1. Nötig wäre 2.“). |
| `NumberGap.sample` | Notizfeld (`free`) | Musterwert. „Lösung zeigen“ und die Musterlösung tragen ihn ein, eine eigene andere Notiz bleibt durchgestrichen sichtbar. Auch `0` ist ein Musterwert. Ohne `sample` bleibt das Feld leer (z. B. ein Reservefeld). |
| `NumberGap.stamp` | Notizfeld (`free`) | Schalter statt Ziffernfeld: Ein Tipp auf die Ziffer darunter (`ColRow.stampBy`) setzt den Text (kleine „10“ beim Entbündeln). |
| `ColRow.note` | Zeile | Art der Notizzeile: `"carry"`, `"less"`, `"ten"`, `"prod"`, `"rest"`, `"merk"`, `"teil"`. Beschriftung für Screenreader, Gestaltung, Reveal. |
| `ColRow.strikeBy` / `stampBy` | Zeile | Streichen wird aus der Eingabe abgeleitet: Ist das Notizfeld „verringert“ gefüllt, ist die Ziffer darunter durchgestrichen. `strike` bleibt für statische Darstellungen. |
| `ColRow.step` | Zeile | Zeile gehört zur Teilrechnung bzw. zum Teilprodukt k. Solche Zeilen **erscheinen erst durch die Eingabe** (Division: sobald mehr als k Ergebnisfelder beschrieben sind oder die Zeile davor begonnen ist. Multiplikation: Antippen der Ziffer des zweiten Faktors). „＋ nächste Zeile“ ist das Sicherheitsnetz. Das Gitter verrät so weder Zeilen- noch Stellenzahl. |
| `ColRow.quotient` / `grow` | Kopfzeile | `quotient` = Zellen `[von, bis)` der Ergebnisfelder. `grow` = Zellbereiche, in denen die Felder eins nach dem anderen erscheinen. Hinten steht immer ein Reservefeld (`blank`). |

Fingerabdruck: `build`, `follow`, `sample`, `stamp`, `step`, `quotient` und `grow` stehen **nicht** in `INVISIBLE` (`registry.ts`). Jeder Aufbau-Knoten trägt stattdessen `keyAs` mit der **früheren** Darstellung (`keyLike(node, keyView(altesSchema))`). Die alten Schema-Funktionen (`addSchema`, `subSchema`, `mulSchema`, `latticeSchema`, `divSchema`, `decDivSchema`) bleiben deshalb im Code, auch für den Bild-Tipp (`hintShow`). Eine reine Nebenrechnung zu einer Aufgabe, die das Ergebnis woanders abfragt, bekommt `keyless(node)` (`keyAs: []`). Geänderter Anweisungstext steht in `Step.keyInstruction`. Kontrolle: `npx tsx scripts/dump-tasks.ts --keys <Datei> 4` vor und nach der Änderung, Spalten 1 bis 4 gleich. `src/content/methods.keys.json` bleibt unverändert.

Bausteine (je Verfahren, alle wählen die Fassung selbst über `useMethod`):

| Rechenart | Baustein | Hinweis |
|---|---|---|
| Addition | `addBuild` (`util-k2b-add.ts`), `decAddColumn` (`util-f6-k2.ts`) | Übertragszeile unten oder oben, Notizfelder in allen Spalten außer ganz rechts. |
| Subtraktion | `subBuildGrid` (`util-k2b-sub.ts`), `decSubColumn` | Ergänzen: Übertrag unter dem Subtrahenden. Entbündeln: Stempel „10“ und Notizfeld „verringert“. Mehrere Subtrahenden beim Entbündeln sind zwei echte Schritte (`Task.alt`, `intro`). |
| Multiplikation | `mulBuildV` → `mulBuildStd` / `latticeBuild` (`util-k2b-mul.ts`, `util-k2b-lattice.ts`) | Auch beim einstelligen Faktor Gitter möglich. Einrückung der Teilprodukte steht fest und wird nicht geprüft. |
| Division | `divBuild` → `divBuildGrid` (`util-k2b-div.ts`), `decDivBuild` (`util-f6-k4b.ts`) | Lang und kurz. `divScratch` = Platz für die Nebenrechnung („d = q · v + r“). |

**Komma in schriftlichen Verfahren.** Das Komma hat **immer ein eigenes Kästchen** in einer **Komma-Spalte**, die in allen Zeilen untereinander steht (Addition und Subtraktion mit Komma, Dividend und Ergebnis bei der Division). Die Spalte bleibt in den Zeilen darunter leer, Zahlen laufen über sie hinweg (`DivGridSpec.commaAfter`, `decCells`). In einer Ziffernzelle steht nie „7,“. Bei der Multiplikation rechnet das Kind zuerst ohne Komma (das Gitter zeigt nur Ziffern) und setzt das Komma im zweiten Schritt in ein eigenes Feld. Bei der Division mit Dezimalzahlen hängt das Kind Endnullen in freie Felder hinter dem Dividenden (`freeZeros`). Ein paar Felder haben einen Musterwert, die übrigen bleiben leer. Das Ergebnis mit Komma steht in einem eigenen Feld (Stufe 2 und 3) oder im Kopf (Stufe 1, das Komma ist vorgegeben).

Selbsttest: `npx tsx src/content/written.selftest.ts` (alle Rechenarten, Verfahren, Stufen, Seeds). Er prüft Musterlösung, „nur das Ergebnis“, beliebige Notizen, Reservestellen, Folgefehler, den Fingerabdruck (`keyAs`) und die Komma-Spalte.

## Doppelskala am Zahlenstrahl

```ts
{ t: "numberline", line: { start: 0, end: 5, step: 0.5, labelEvery: 1 }, unit: "kg",
  scale2: { start: 0, end: 15, step: 1.5, labelEvery: 3, unit: "€" } }
```
- Die zweite Skala liegt unter dem Strahl. `scale2.start` und `scale2.end` stehen unter `line.start` und `line.end`.
- `labelGaps` rücken automatisch unter die zweite Skala.
- `unit` steht rechts neben der Hauptskala.

## Bruch mit optionalem Ganzen (verrät nicht, ob das Ergebnis > 1 ist)

```ts
{ frac: { whole: { gap: "number", answer: 1, optional: true }, num: { gap: "number", answer: 1 }, den: { gap: "number", answer: 4 },
          mixed: "remark", reduce: "remark" } }
{ frac: { whole: { gap: "number", answer: 0, optional: true }, num: …(1), den: …(2) } }   // Ergebnis < 1: Ganzes leer lassen
```
- Das Feld für das Ganze ist immer da und darf leer bleiben (leer zählt als 0).
- Geprüft wird der Bruch als Ganzes nach dem Wert: 5/4 und 1 1/4 sind beide richtig.
- `mixed: "remark"` bzw. `"error"`: Ein unechter Bruch gibt „Stimmt – schreibe als gemischte Zahl.“ Die Musterlösung muss dann eine gemischte Zahl sein.
- Zusammen mit `reduce` gibt „1 2/8“ den Hinweis „Stimmt – kürze noch vollständig.“
- Ein falscher Wert markiert Ganzes, Zähler und Nenner rot.
- „Lösung zeigen“ zeigt die Musterform. Bei `answer: 0` bleibt das Ganze leer.

## Zirkel: Kreise zeichnen und Schnittpunkte setzen (Konstruktionen)

```ts
{ t: "figure", width: 14, height: 10, grid: true,
  items: [{ k: "segment", from: [4, 5], to: [10, 5] }, { k: "point", at: [4, 5], label: "A" }, { k: "point", at: [10, 5], label: "B" }],
  compass: [
    { gap: "circle", center: [4, 5], r: 4, rMin: 3.2, rMax: 6, label: "Kreis um A" },
    { gap: "circle", center: [10, 5], r: 4, rMin: 3.2, rMax: 6, sameRadiusAs: 0, label: "Kreis um B" },
  ],
  place: [{ gap: "gridpoint", label: "P", answer: [7, 2.354], onLine: [[7, 0], [7, 10]] }] }

{ t: "coord", …, compass: [{ gap: "circle", center: [1, 1], r: 3, label: "Kreis um M" }] }   // Achsenwerte, xStep = yStep nötig
```
**Bedienung**
- Mittelpunkt antippen: Er rastet auf gegebene Punkte, Ecken und Streckenenden, sonst auf Gitterpunkte.
- Radius aufziehen: Er rastet auf 1 mm (0,2 Kästchen, im Koordinatensystem ein Fünftel des Schritts) oder genau auf einen gegebenen Punkt.
- Am Mittelpunkt ziehen verschiebt den Kreis, anderswo ziehen ändert den Radius.
- Es werden keine Maße angezeigt.

**Prüfung eines Kreises**
- Der Mittelpunkt muss genau stimmen (`centerTolerance`, Standard 0).
- Radius: `r ± tolerance` (Standard 0,2) oder, wenn gesetzt, im Bereich `rMin`…`rMax`. `r` bleibt die Musterlösung.
- `sameRadiusAs: i` verlangt denselben Radius wie der Kreis i. Sonst kommt „Beide Kreise brauchen denselben Radius.“

**Punkte setzen** (`figure.place` bzw. `coord.place` zusammen mit `compass`)
- Punkte rasten auf gegebene Punkte, auf Schnittpunkte der gezeichneten Kreise untereinander und mit Strecken, auf Schnittpunkte von Strecken und sonst auf Gitterpunkte.
- `GridPointGap.tolerance` gibt einen Abstand zur Lösung vor.
- `GridPointGap.onLine: [P, Q]` lässt jeden Punkt auf der Geraden PQ gelten (Standard-Toleranz 0,1), z. B. bei der Mittelsenkrechten mit frei gewähltem Radius.

**Mehrere Kreise und Punkte**: Oben erscheinen Chips zur Auswahl. Nach jedem fertigen Kreis springt die Auswahl zum nächsten offenen Eintrag.

## Weitere Ergänzungen (Runde 4)

- **Kreise im Koordinatensystem** (Anzeige): `circles: [{ center: [1, 1], r: 2, dashed?: true, color?: "muted", label?: "k" }]`.
- **Kreisbogen**: Die Zeichnung ist jetzt nur so groß wie der Bogen selbst, nicht wie der ganze Kreis.
- **AngleGap**
  - `clockwise: true`: Der Schenkel dreht im Uhrzeigersinn, und `answer` wird im Uhrzeigersinn gemessen.
  - `fixedLength` gibt die Länge des festen Schenkels in Kästchen vor. Standard ist jetzt: Er endet genau am Punkt `from`.
- **Kreisdiagramm**: `guides: 8` zeichnet gestrichelte Hilfslinien für 8 gleiche Teile.
- **Geld**: `{ gap: "number", answer: 1.5, money: true }`. „Lösung zeigen“ zeigt „1,50“. Die Eingabe ist mit und ohne Endnull richtig.
- **Gemischte Zahl mit negativem Ganzen**: −1 1/4 = −(1·4 + 1)/4.
  - „−1 1/4“ und „−5/4“ (Minus im Zähler, Ganzes leer) sind beide richtig.
  - Für das Ganze `signed: true` und `optional: true` setzen.
- **Auswahl-Hinweise**: `{ gap: "select", options: ["<", "=", ">"], answer: 0, mistakes: [{ option: 2, message: "Andersherum.", remark?: true }] }`.
- **Bruchfeld mit optionalem Ganzen und ganzzahligem Ergebnis**: Die Musterlösung ist `whole: { answer: 4, optional: true }, num: { answer: 0 }, den: { answer: 4 }`.
  - Nur das Ganze („4“) mit leerem Zähler und Nenner ist richtig. „Lösung zeigen“ zeigt nur die 4.
  - „16/4“ bei leerem Ganzen gibt mit `reduce` oder `mixed` die Anmerkung „Stimmt – das ist eine ganze Zahl.“
- **`blank`-Lücken**: Eine Eingabe gibt außerhalb von Stellenwerttafel und Rechenschema die Meldung „Dieses Feld bleibt leer.“ Mit `blankMessage` legst du eine eigene Meldung fest.
- **Punkte, die zusammenfallen** (z. B. P″ auf P′): Tippen auf einen besetzten Punkt setzt den gewählten, noch offenen Punkt dorthin. Die Namen stehen nebeneinander.

### Geodreieck (Verhalten)
- Es ist 16 cm lang (0–8 cm je Seite, passend zum Karo) und darf über die Zeichnung hinausragen.
- Die Spitze zeigt nach oben, die Zahlen sind lesbar.
- Anfangslage:
  - beim Winkelzeichnen mit der Kante auf dem festen Schenkel, der Nullpunkt 1,5 Kästchen neben dem Scheitel
  - beim Messen neben dem Scheitel des ersten `angle`-Elements
- Mit `angle`, `compass` oder `place` in derselben Zeichnung verschieben nur Rand, Griff und Ecken das Werkzeug. Drücke auf die Fläche drehen den Schenkel bzw. zeichnen.
- Drehen geht über den Griff, die beiden Ecken oder mit zwei Fingern. Der Griff bleibt immer im Bild.
- „Zurücksetzen“ legt das Geodreieck wieder in die Anfangslage.
- Vor dem ersten Antippen zeigt das Winkelzeichnen einen gestrichelten Start-Schenkel mit Griff. Er liegt bewusst weit weg von der Lösung.
- Bei Winkeln unter 180° zeigt der Bogen immer den kleineren Winkel, auch wenn das Kind falsch herum gedreht hat.
- **Sortieren mit gleichrangigen Kärtchen**: `{ t: "sort", items, answer: [1, 2, 0, 3], groups: [[0, 2]] }`. Kärtchen einer Gruppe dürfen untereinander beliebig stehen. Sie müssen in `answer` nebeneinander liegen. „Lösung zeigen“ zeigt die Reihenfolge aus `answer`.
- **Hinweise als Anmerkung bei Termen**: `TermGap.mistakes[].remark: true`. Die Meldung erscheint dann gelb und kostet keinen Versuch. Geprüft wird gleichwertig zum Fehler-Term.

## Gleichungslücke (`gap: "equation"`), inline in text und table

```ts
{ gap: "equation", answer: "3x + 2 = 11", form: "model" }   // Gleichung zum Text aufstellen
{ gap: "equation", answer: "x = 3", form: "solved", mistakes: [{ equation: "3 = x", message: "Stimmt – schreib x links.", remark: true }] }
```
- Das Kind tippt die ganze Gleichung. Das Term-Tastenfeld hat dafür eine „=“-Taste.
- Richtig ist jede Gleichung mit derselben Lösungsmenge wie `answer`: Umformungen, vertauschte Seiten und Vielfache. Geprüft wird, ob (links − rechts) ein konstantes Vielfaches der Musterlösung ist.
- `form`:
  - `"solved"` verlangt „x = Zahl“. Gleichwertige andere Formen geben „Stimmt – stelle noch nach der Variablen um.“ bzw. „… schreib die Variable nach links.“
  - `"model"`: Die fertige Lösung „x = 3“ zählt nicht als aufgestellte Gleichung.
- Fehlt das „=“ oder ist die Gleichung unfertig, gibt es eine Anmerkung.
- `mistakes[].equation` greift nur bei genau dieser Gleichung (beide Seiten gleichwertig).

## Lösungswege und Fehler-Erklärungen

Ausführlicher Lösungsweg je Schritt, nur Anzeige:
```ts
{ instruction, content, hint, explanation: "Kurzfassung",
  worked: [
    { text: "Gerundet wird auf **Hunderter**. Entscheidend ist die **Zehnerziffer**.", show: [{ t: "placevalue", columns: ["T", "H", "Z", "E"], rows: [["4", "3", "7", "2"]] }] },
    { text: "Die Zehnerziffer ist 7, also wird **aufgerundet**." },
    { text: "Ergebnis: **4 372 ≈ 4 400**." },
  ] }
```
- Mit `worked` ersetzt der Lösungsweg unter „Rechenweg“ die Kurzfassung `explanation`. Er erscheint als nummerierte Liste, jede Zeile optional mit einer Darstellung `show` (Content ohne Lücken).
- Sichtbar nach dem Lösen über „Rechenweg“ und nach dem 2. Fehlversuch automatisch. In der Lehrkraft-Ansicht (Protokoll) steht er im Reiter „Lösung“.
- `**fett**` wird in allen Texten (RichText) fett dargestellt.

Fehler-Erklärungen: `message` steht kurz am Feld, `why` ist die ausführliche Erklärung zum Aufklappen über „Warum?“. `why` verrät die Lösung nicht.

| Lücke | Feld | Treffer, wenn … |
|---|---|---|
| Zahl (auch in Brüchen, Tafeln) | `mistakes: [{ value, message, why?, remark? }]` | Wert gleich |
| Auswahl im Text | `mistakes: [{ option, message, why?, remark? }]` | diese Option gewählt |
| Term | `mistakes: [{ term, message, why?, remark? }]` | gleichwertig zum Term |
| choice | `mistakes: [{ option, message, why? }]` | diese falsche Option gewählt (bei multiple: mitgewählt) |
| match | `mistakes: [{ left, right, message, why? }]` | left falsch auf right zugeordnet |
| Säule (BarGap) | `mistakes: [{ value, message, why? }]` | Höhe gleich |
| Punkt am Zahlenstrahl (PointGap) | `mistakes: [{ value, message, why? }]` | innerhalb der Toleranz der Lösung um value |
| Punkt setzen (GridPointGap) | `mistakes: [{ at, message, why? }]` | an dieser Stelle (mit tolerance) |
| Kästchen färben (ShadeGap) | `mistakes: [{ count, message, why? }]` | so viele Kästchen gefärbt |

- Allgemeine Meldungen haben eine allgemeine Erklärung: „10-/100-/1000-mal zu groß/klein“, „Achte auf das Vorzeichen“, „x und y vertauscht“.
- Bei mehreren falschen Feldern zeigt „Warum?“ die Erklärung des aktiven Felds, sonst die des ersten falschen Felds mit `why`.
- Das Protokoll speichert `StepLog.whyOpened`. Die Lehrkraft sieht im Protokoll zu jedem Versuch die Rückmeldung und das Warum.
- `worked` und `why` gehen nicht in den Fingerabdruck ein.

**Selbsttest-Regeln** (`EXPLAIN_SCOPE` in `src/content/selftest.ts`, zurzeit Klasse 5, Kapitel 1–3):
- Jeder Schritt mit Lücken hat `worked` mit mindestens 2 Zeilen.
- `show` enthält keine Lücken.
- Jede Aufgabe hat mindestens min(4, mögliche Fehler) verschiedene erwartete Fehler, jeweils mit `why`.
- Fehlerwerte sind nicht die Lösung (auch nicht innerhalb der Toleranz) und nicht doppelt.
- `why` nennt die Lösungszahl nicht. Bei einstelligen Lösungen gibt es dafür nur einen Hinweis.
- Ausgabe beim vollen Lauf: eine kompakte Zeile je Block. Mit Block-IDs (`npx tsx src/content/selftest.ts <id>`) kommen je Regel bis zu 5 Beispiele mit Stufe und Seed.

### Schreibweise in Rechenzeilen: Formeln und Einheiten (02.10.2026)

Lehrer-Regeln für Lösungswege, Tipps, Erklärungen und Rückmeldungen: (1) Einheit in **jedem** Glied einer Rechnung, Fläche mit ², Volumen mit ³; (2) Formeln als Formel (MathML), nicht als Klartext; (3) Brüche nie als Zähler/Nenner in getrennten Zeilen.

**Formeln setzt die Anzeige zentral** (`src/content/formula.ts`, `RichText formulas`). Generatoren schreiben weiter Klartext:
- `worked.calc` (Modus „calc“): Die ganze Zeile wird Formel, wenn sie eine ist – `G = 12 dm · 5 dm : 2 = 30 dm²` → $G = 12\,\text{dm} \cdot 5\,\text{dm} : 2 = 30\,\text{dm}^2$. Verstanden werden Zahlen mit Komma, Zifferngruppen, Periodenstrich, gemischte Zahlen „2 1/3“, ½, Einheiten hinter Zahlen (aufrecht, auch `km/h`, `kg/dm³`, `%`, `°`, `€`), `√(…)`, `√7`, `∛`, `ⁿ√`, Hochzahlen `²`, `⁻¹`, `^(…)`, `^−2`, Indizes `x₁`, `h_a`, Buchstabenbrüche `a/b`, `α/360°`, `(p/2)²`, `2x/5`, `Δy/Δx`, π, ±, ≈, ≤, ≥, ≠, →, `f(x)`, `sin`, `ggT`, Beträge `|x − 3|`, Punkte `P(2 | 3)`, Rechenbefehl `| : π`, `$…$`-Stücke. Beschriftungen („Flur:“, „Schritt 1:“) und Nachsätze („, also …“, „– falsch“) bleiben Text; Zählwörter hinter Zahlen („20 Quadrate“) und Bindewörter („10 % von 40“, „1 Rest 8“) laufen als `\text` mit. Lange Ketten brechen auf schmalen Bildschirmen vor „=“ um.
- Fließtext (`worked.text`, Titel, `hint`, `explanation`, Rückmeldungen; Modus „text“): nur eindeutige Formeln – Wurzel, Hochzahl, `^`, Buchstabenbruch, Gleichung mit Variable („x = 3“, „f(2) = 5“), Zahlenkette mit Rechenzeichen und „=“ („12 · 5 : 2 = 30“). Einzelne Zahlen, „5 cm“, „6³“ allein bleiben Text.
- **Ein Block, eine Schreibweise** (03.10.2026): Lösungsweg (`WorkedWay`) und Rückmeldekarte (`FeedbackCard`) sind je ein Block (`FormulaBlock` in `formulaText.tsx`, `formulaBlock()` in `formula.ts`). Steht darin irgendwo eine Formel (streng erkannt oder `$…$`), gelten alle Rechnungen darin als Formel („lenient“): auch kurze Rechnungen ohne „=“ („22 + 78“), „dann + 8 = 100“, „= 27“ nach Beschriftung, „1415 : 26 = 54 Rest 11“ hinter „a)“. Ohne Formel im Block bleibt alles Text. Fließtext ohne Block (z. B. nur ein Tipp) bleibt streng.
- Daten bleiben Klartext: MCP (`tasktext.ts`) und `scripts/dump-tasks.ts` zeigen die Zeilen unverändert.
- Wer eine Stelle bewusst anders setzen will, schreibt sie als `$…$` (wird nicht angefasst, im Modus „calc“ in die Zeilenformel eingebaut).

**Einheiten-Helfer** (`src/content/units.ts`): Rechenzeilen mit Einheit in jedem Glied, mit Prüfung von Einheit und Wert.
```ts
import { calcLine, qty, qtyText, unitOf } from "../units";
calcLine("G", [qty(12, "dm"), "·", qty(5, "dm"), ":", 2], qty(30, "dm²"))
//  → "G = 12 dm · 5 dm : 2 = 30 dm²"
calcLine("O", [[2, "·", qty(9, "cm"), "·", qty(8, "cm"), "+", …], [qty(144, "cm²"), "+", …]], qty(212, "cm²"))
//  → "O = 2 · 9 cm · 8 cm + … = 144 cm² + … = 212 cm²"   (weitere Listen = Zwischenstufen)
calcLine("u", ["(", qty(14, "cm"), "+", qty(4, "cm"), ")", "·", 2], qty(36, "cm"))   // → "u = (14 cm + 4 cm) · 2 = 36 cm"
calcLine("c", [["√", "(", qty(25, "cm²"), "+", qty(144, "cm²"), ")"], ["√", qty(169, "cm²")]], qty(13, "cm"))
//  → "c = √(25 cm² + 144 cm²) = √(169 cm²) = 13 cm"
calcLine("V", [...], qty(251.3, "cm³"), { approx: true })   // „≈“, Wert bis 1 % geprüft
qtyText(qty(4.5, "€"))   // "4,50 €";  unitOf("cm²", ":", "cm") → "cm"
```
- Glieder: `qty(wert, einheit)`, reine Zahlen (Faktor/Divisor ohne Einheit), Rechenzeichen `"+" "−" "·" ":"`, Klammern `"(" ")"`, `"√"` vor einem Glied/einer Klammer. `lhs` darf leer sein.
- Geprüft (Ausnahme beim Erzeugen, fällt im Selbsttest auf): Länge · Länge → Fläche, Fläche · Länge → Volumen, Fläche : Länge → Länge, Summen nur aus gleichen Einheiten, gemischte Längeneinheiten im Produkt (`cm · m`) = Fehler; jede Stufe hat die Einheit und (ohne `approx`) den Wert des Ergebnisses. `{ noValueCheck: true }` für absichtlich falsche Rechnungen in Fehler-Aufgaben.

**Selbsttest-Hinweis „Einheiten-Hinweise“** (`unitIssues` in `src/content/lint.selftest.ts`, nur Hinweis mit Zählung): U1 = Rechenzeile mit „=“, nur das Ergebnis trägt eine Einheit, davor eine Rechnung aus reinen Zahlen (`12 · 5 : 2 = 30 dm²`); U2 = falsche Hochzahl (Länge · Länge = Länge, A/O/M/G ohne ², V ohne ³). Voller Lauf: Summe + zehn häufigste Übungen; mit Block-IDs jede Übung mit Beispiel.

Lint-Konventionen: Eine bewusst falsche Zeile (Fehler-Aufgaben) wird mit Nachsatz „ – falsch“ am Zeilenende markiert (`V = 12 m · 3 m · 6 m = 216 m² – falsch`) und nicht geprüft. „, also …“ trennt Abschnitte einer Zeile (`2 dm · 2 dm · 2 dm = 8 dm³, also a = 2 dm`). Ein Quotient mit Produkt im Nenner (`144 m³ : (9 m · 4 m) = 4 m`) gilt nicht als U2. Zähleinheiten wie „Kästchen“ schreibt man mit Faktor (`12 Kästchen · ¼ cm² = 3 cm²`).

## Neue Formate Klasse 8–10 (Welle 2, 29.09.2026)

Ausführlich mit Fehlercodes in `docs/FORMATE-8-10.md`; Beispiele in `src/ui/formatSamples.ts` (`#/dev` → „Neue Formate 8–10“), Selbsttest in `src/content/formats.selftest.ts`.

```ts
{ gap: "number", answer: 2 * Math.PI * 3.7, decimal: true, round: 2 }        // Rundungsvorgabe: answer UNGERUNDET, am Feld „auf Hundertstel“
{ t: "math", tex: "m = \\frac{\\slot{0}}{\\slot{1}}", slots: [a, b],
  groups: [{ kind: "frac", num: 0, den: 1, value: [-3, 4], reduce: "remark" }] } // auch kind "root" (a·ⁿ√b) und "sci" (m · 10^k)
{ t: "coord", …, graphs: [{ fn: "0.5*(x-2)^2-3", label: "f" }], hlines: [{ y: 1 }], dots: [[1, 2]], xPi: 4 }
{ t: "coord", …, slopes: [{ at: [1, 1.5], dx: 4, dy: 2, dxLabel: "4", dyLabel: numGap }], labelGaps: [{ at: [2, 0], gap }] }
{ t: "coord", …, draw: [{ gap: "curve", kind: "line", answer: { m: -0.5, b: 3 } }] } // auch parabola {a,d,e}, exp {a,b,c}, sin {a,b,d,e}
{ t: "solset", answer: [-7, 7] }                     // [] = leere Menge, "all" = alle Zahlen, pairs: true für (x | y)
{ t: "tree", children: [{ label: ["rot"], p: [frac], children: [...], end: [gap] }], pick: { answer: [1, 2] } }
{ t: "fourfold", colHeads: ["A", "nicht A"], rowHeads: ["B", "nicht B"], cells: [[…], […], […]], total?: 200 }
```
- In Formeln steht der Rundungshinweis nicht am Feld – dort nennt die Anweisung die Rundungsstelle.
- Gezogene Graphen und das Lösungsmengen-Feld zeigen nie Koordinaten, Parameter oder die Anzahl der Lösungen.

### Welle 2b (29.09.2026)

```ts
{ gap: "term", answer: "6a(2b+3a)", form: "factored" }       // auch "binomial", "vertex", "linear-factors"; powers: true = Taste xⁿ
{ gap: "equation", answer: "x^2+2x-3=0", form: "normal" }      // Normalform x² + px + q = 0
{ k: "solid", shape: "cone", at: [12, 9], r: 2.5, h: 6, show: ["triangle"], labels: { r: "r", s: "s" } } // figure-Element
lgsTex([{ name: "I", l: "2x + y", r: 7 }, …]), rightTriangle({ a, b, rotate, roles }), interceptFigure({ kind: "V", … })  // src/content/helpers.ts
{ t: "choice", options: ["A", "B"], answer: [1], cards: [coord1, coord2] }   // Grafik-Kärtchen; match.rightCards
{ t: "coord", …, sliders: [{ gap: "slider", fn: "p*x^2", min: -2, max: 2, step: 0.25, start: 1, answer: 0.5, label: "a" }] }
{ t: "unitcircle", point: { gap: "unitpoint", answer: 150 }, show: ["cos", "sin"] }
{ t: "solset", answer: { m: 2, b: -3 }, pairs: true, lineForm: true }   // L = {(x | y) | y = 2x − 3}
```

### Einfügen aus der Zwischenablage (GeoGebra-Ergebnisse)

```ts
{ gap: "number", answer: 52.16, decimal: true, round: 2, roundSlack: 1, paste: true, role: "a" }  // role: "m"/"b" (y = mx + b), "a"/"b" (a · bˣ) oder Variablenname
{ instruction: "…", paste: true, content: [...] }   // alternativ: alle Zahlenfelder des Schritts
```
- Nur für Ergebnisse aus einem Werkzeug (Regression, „Regressionsergebnis eintragen“), nie in normalen Rechenaufgaben.
- Tipps zur Regression nennen keine GeoGebra-Befehle (Entscheidung der Lehrkraft), sondern die Bedienung: „In GeoGebra: Punkte markieren, dann ⋯ → Regression → Typ „exponentiell“ wählen.“ (Typen: linear, exponentiell, Polynom mit Grad 2, Sinus).
- Taste „Einfügen“ am Ziffernblock (nur in sicherem Kontext, sonst ausgeblendet) und Strg/Cmd+V. Gelesen werden Zahlen (Punkt/Komma, −, 1.2E-3) und Gleichungen „f(x) = 1.23x + 4.56“, „y = -0.5x + 2“, „0.5 · 1.2^x“, „a = 1.23“. Ganze Gleichungen füllen die Felder nach `role` (ohne role: der Reihe nach, wenn die Anzahl passt). Nicht lesbar → „Das konnte ich nicht lesen.“, nichts wird eingetragen.
- Rundung (Entscheidung der Lehrkraft, NUR bei `paste` oder `roundLenient: true`): Genauer als verlangt, aber richtig gerundet, zählt als richtig – mit dem Hinweis „Runde auf Hundertstel.“. Sonst bleibt es streng (zu genau → Anmerkung), z. B. bei „Runde 23,456 auf Zehntel“.
- Demo: `#/dev` → „Regressionsergebnis eintragen“.

### Bedingter Schritt, Daten kopieren, Generator-Helfer

```ts
{ instruction: "Korrigiere …", showIf: { step: 0, equals: [1] }, content: [...] }   // nur wenn in Schritt 0 Option 1 („falsch“) gewählt wurde
{ t: "table", head, rows, copy: true }                                              // Knopf „Daten kopieren“ → {(1, 9.4), (2, 10.8), …}
import { multiChoice, quota, correctCount } from "./util-common";                  // zufällige Anzahl richtiger Karten, Richtig/Falsch-Quote
```

### Umformungskette (`t: "eqchain"`, Klasse 7–9, 01.10.2026)

```ts
{ t: "eqchain", start: "3(x − 2) = x + 4", input: "choose" }   // "choose" Stufe 1 · "op" Stufe 2 · "line" Stufe 3
eqChain(start, level, keyAs)                                   // util-f7-k7: Stufe → input; keyAs = bisheriger Inhalt (taskKey bleibt)
```
- Lineare Gleichung Zeile für Zeile umformen, ohne feste Zeilenzahl, bis „x = Zahl“ (oder „Zahl = x“; ohne x: L = { } bzw. L = ℚ). Logik exakt mit Brüchen in `src/content/eqchain.ts`, Ansicht `src/ui/content/eqchain.tsx`.
- Stufe 1: Rechenzeichen und Betrag als Knöpfe (Beträge aus der aktuellen Zeile, nie aus der Lösung), die App schreibt die Zeile. Stufe 2: Befehl tippen („-3x“, „:2“, „·(-1)“, Term-Tastenfeld), die App schreibt die Zeile. Stufe 3: Befehl und neue Zeile tippen; die Zeile muss Seite für Seite zum Befehl passen, sonst kurze Rückmeldung am Feld (zählt einmal als Fehlversuch).
- „Klammer auflösen“/„Zusammenfassen“ ist ein eigener Schritt (Knopf). · und : kürzen einen Faktor vor/hinter einer Klammer („(x + 5) · 3 = 24 | : 3“); sonst erst zusammenfassen.
- ·0 und :0 sind gesperrt; eine Umformung, die nichts vereinfacht, ist erlaubt (leiser Hinweis). „Zeile zurück“ nimmt die letzte Zeile zurück (Stufe 2/3: Befehl wieder im Feld).
- Prüfen: richtig, sobald die Kette am Ziel ist; unfertig = Fehlversuch („Noch nicht fertig“), nach zwei Fehlversuchen zeigt die App eine Musterkette.
- Demo: `#/dev` → „Umformungskette: wählen, Befehl tippen, Zeile tippen“.

## Räumliches Koordinatensystem (`t: "coord3"`, Klasse 12/13)
Anzeige im Schrägbild: `{ t: "coord3", points?, segments?, vectors?, lines?, planes?, axes?, numbers?, depth? }`, Koordinaten `[x₁, x₂, x₃]`; Einzelheiten und Beispiele in `docs/FORMATE-11.md` (Abschnitt „Vektoren, Geraden, Ebenen“) und `src/ui/formatSamples.ts`.

## 3D-Körper und Raumgeometrie (`t: "solid3d"`, auch `coord3` mit `parts`/`rotatable`)
Ein gemeinsamer 3D-Baustein (Modell: `src/content/types.ts` ab „3D-Baustein“; Szene `src/content/solid3.ts`, Netze `solid3net.ts`, statische SVG `solid3proj.ts`, Ansicht `src/ui/content/solid3.tsx`, drehbar mit three.js `solid3gl.ts`).
- `{ t: "solid3d", parts: [Körper …], cuts?, rights?, angles?, spheres?, dims?, axes?, view?, … }`. Körper: `cuboid`, `cube`, `cubes` (Würfelbau), `prism` (`base`, `lying`), `pyramid` (`apex` = schief), `pyramidFrustum`, `cylinder`, `cone`, `frustum`, `sphere` (mit `globe`: Gradnetz, Breitenkreise, Orte, Großkreis-/Breitenkreisbögen), `hemisphere`, `poly` (Tetra-/Okta-/Dodeka-/Ikosaeder), `polyhedron` (Ecken + Flächen), `revolve` (Rotationskörper aus `fn`/`inner`/`profile`, Gefäß mit `fill`, `discs`, `sweep`, `unbounded`), `net` (Netz: `of` Würfel/Quader/Prisma/Pyramide/Zylinder/Kegel/Zuschnitt oder freie `faces`; Schieber „Falten“).
- Gemeinsam je Körper: `labels` (a, b, c, h, r, r2, s, d, l), `baseLabels`, `faceLabels` (Würfel: oben, unten, vorn, hinten, links, rechts), `faceMarks`, `hole` (Bohrung), `open` (ohne Deckel), `ghost` (durchsichtig), `onTop`, `at`, `name`, `color`, `show: ["h","r","s"]`. **Nur was angegeben ist, wird gezeigt** – ein gesuchtes Maß einfach weglassen; `noLabels` blendet alle Beschriftungen aus. Schnittebenen (`cuts`) zeigen den Rand gestrichelt, die Schnittfläche bleibt ungefärbt.
- Raumgeometrie: `solid3d` und `coord3` nehmen dieselben `points`, `segments`, `vectors`, `lines`, `planes` wie bisher; neu `rights` (rechter Winkel, Lot), `angles`, `spheres` (Kugelhülle), `dims` (Maßlinie), `cuts`. `coord3` bleibt ein Schrägbild (SVG); mit `rotatable: true` kommt zusätzlich die drehbare Ansicht.
- Ansicht: feste Startansicht (`view: { az, el }`), Ziehen/Pfeiltasten dreht, „Ansicht zurücksetzen“. three.js wird nur geladen, wenn ein solcher Knoten sichtbar wird (eigener Chunk). Fallback ist die statische SVG (Parallelprojektion, verdeckte Kanten gestrichelt) bei „weniger Bewegung“, ohne WebGL und im SVG-/Text-Export.
- Beispiele: `#/dev` → „3D-Körper und Raumgeometrie“ (`src/ui/solid3Samples.ts`).

Offene Antworten zu Ebenen (Kap. 6/7): Gruppen `coordEq` (Koordinatengleichung), `lageGE` (Gerade zu Ebene) und `vec`-Regel `angle` (Winkel) in `MathContent.groups`; Einzelheiten in `docs/FORMATE-11.md` (Abschnitt „Ebenen, Abstände, Winkel“).

## Energieflussdiagramm (`t: "flow"`, Physik, Klasse 7)

Logik `src/content/flow.ts`, Energiearten `src/content/physik/energie.ts`, Geräte-Bilder `src/ui/content/geraete.ts` (aus der Energiemaschine, gleicher Autor), Ansicht `src/ui/content/flow.tsx` + `flow.css`, Beispiele `src/ui/flowSamples.ts` (`#/dev` und `#/dev/galerie`), Selbsttest `src/content/flow.selftest.ts`.

```ts
{ t: "flow", animate: "solved",                       // "always" | "solved" (Standard) | "never"
  chain: [
    "chemisch",                                       // Pfeil = Energieart (Kennung)
    { name: "Batterie", storage: true },              // Kästchen; storage = Doppelrand; sub: "(wird geladen)"; picture: Gerätebild
    energySelect("elektrisch", ["chemisch", "elektrisch", "bewegung"]),   // Pfeil als Lücke (Chips mit Symbol und Farbe)
    { name: "Glühlampe", env: ["thermisch"] },        // env = Energie an die Umgebung (gestrichelt, knickt nach unten ab)
    "strahlung" ] }                                   // Kette beginnt und endet mit einem Pfeil; das letzte Glied darf eine Liste sein (mehrere Ausgänge)
```
- Ketten: gerade Stellen Pfeile, ungerade Kästchen. Namen immer ausgeschrieben („elektrische Energie“, nie „Lichtenergie“, „Wärmeenergie“).
- **Lücken** (alle gewöhnlich, Reihenfolge links nach rechts, je Kästchen Name vor Umgebung): Pfeil = `energySelect(antwort, optionen, fehler)`, Kästchen-Name = `deviceSelect("Elektromotor", ["Elektromotor", "Generator", …], fehler)` (Karten mit Bild), Umgebung = `envChoice(antworten, optionen, fehler)` (Mehrfachauswahl mit „keine“, genaue Menge; `[]` = „keine“), Fehlersuche = `wrong: { answer: ["1.0", "4"], mistakes: [{ id, message }] }`. Gezielte Fehler wie überall: `option` ist eine Energieart bzw. ein Name (die Helfer rechnen in Indizes um), `message`, `tag`, `code` …
- **Kennungen der Glieder** (für `wrong`): `"i"` = Glied i der Kette, `"i.k"` = k-ter Umgebungspfeil des Kästchens i bzw. k-ter Pfeil des letzten Glieds. `flowElements(node)` listet sie. Die Fehlersuche steht nicht zusammen mit anderen Lücken im Diagramm – die Korrektur ist ein eigener Schritt.
- **Bilder**: ohne `picture` sucht die App das Gerät über den Namen (`deviceIdOfName`: Batterie/Akku, Kerze, Generator/Dynamo, Elektromotor, Glühlampe/Lampe, Solarzelle, Feder, Glocke, Pumpe, Wasserrad, Ventilator, Windrad/Windkraftanlage, Lautsprecher, Muskel/Handkurbel, Heizplatte/Herdplatte, Becher, Stausee/Hochbehälter, erwärmte Luft); `picture: ""` = kein Bild, unbekannter Name = nur Text.
- **Animation**: Energiepakete in der Farbe der Energieart auf den Hauptpfeilen, an den gestrichelten Pfeilen zweigen welche ab (CSS, nur `transform`). `"solved"`: sobald alle Lücken des Diagramms richtig sind (bei „Lösung zeigen“ sofort; ohne Lücken immer); in der Fehlersuche nur mit `"always"`. Pakete einer Lücke haben die Farbe der **gewählten** Art, nie der richtigen. `prefers-reduced-motion`: Pakete stehen still, Abzweige entfallen.
- **Layout**: Maße in `em`; zu breite Diagramme werden bis 78 % verkleinert, darüber scrollen sie im eigenen Kasten (auch am Handy). Auswahl über eine Leiste unter dem Diagramm (Tippen auf die Lücke wählt sie aus; nach einer Wahl springt die Leiste zur nächsten leeren Lücke).
- **Fingerabdruck**: normaler Inhalt (kein `keyAs`); `animate` und `picture` stehen in `INVISIBLE` (`registry.ts`).
- **Text** (dump-tasks, MCP): `chemische Energie → [Batterie (Speicher)] → elektrische Energie → [Glühlampe; an die Umgebung: thermische Energie] → Strahlungsenergie`; Lücken wie bei Auswahl (`{A|B*}`).

## Physik: Energiekonten, Kästchenstreifen, Bewegungsszenen (`konten`, `kaestchen`, `bewegung`)

Beispiele: `src/ui/physikSamples.ts` (`#/dev/galerie`, Abschnitt „Physik“). Physik und Zahlen aus dem Bewegungslabor (gleicher Autor):
`src/content/physik/sims/` (reine Rechnung in Kästchen), Zeichnen in `src/ui/content/bewegung/`. Selbsttest: `src/content/physik.selftest.ts`.

```ts
// Energiekonten: Säulen aus Kästchen (H blau, B orange, S violett, C grün, T rot), mehrere Stellen nebeneinander
{ t: "konten", scale: 10, sum: true,                       // scale 8 | 10 | 15; sum = Σ-Säule (wächst beim Zeichnen mit)
  stellen: [
    { label: "A", caption: "ganz oben links", values: { H: 8, B: 0 } },                 // feste Säulen (auch 7,6 / 0,4)
    { label: "B", draw: { gap: "konten", accounts: ["H", "B"], answer: [4, 4] } },     // Säulen, die das Kind zeichnet
    { label: "C", draw: { gap: "konten", accounts: ["B", "T"], answer: [7.6, 0.4], snap: 0.1 } },  // snap 1 | 0.5 | 0.1
  ] }

// Kästchenstreifen (Glühlampe 20, LED 3): Tippen schaltet leer → gelb → rot → leer
{ t: "kaestchen", title: "LED", draw: { gap: "kaestchen", n: 3, answer: { strahlung: 1, umgebung: 2 } } }   // Anzahl je Farbe, Reihenfolge egal
{ t: "kaestchen", n: 20, cells: ["strahlung", "umgebung", /* … */] }                                        // nur Anzeige

// Bewegungsszene (nur Darstellung, zählt nie zum Fingerabdruck)
{ t: "bewegung", scene: "skatepark", focus: "C", friction: true, heatmap: true, showKonten: false }
```
- Szenen: `skatepark`, `pendel`, `flummi`, `trampolin`, `federpendel`, `achterbahn` (`startHeight` 3–9, `startAdjust` = Regler), `kugelbahn` (`battery`, `inside`).
  Einmaliger Ablauf (kein Kreislauf, T von Anfang an, kein Reibung-Schalter, am Ende alles thermisch; `energiesAt(…, "end")` geht auch ohne `friction`): `bogen` (Bogenschuss senkrecht nach oben, Konten H B S T, A: S 6,5 H 1,5), `aufziehauto` (S B T), `fahrrad` (bergab und bremsen, H B T). Physik als Tabelle in `src/content/physik/sims/neu.ts`, Zeichnen in `bewegung/draw-neu.ts`; in Übungen nur über `pickNeu` (energie-45-util.ts), damit die Fingerabdrücke der übrigen Szenen gleich bleiben.
  `focus` = Stelle, an der die Szene steht und die hervorgehoben ist; `stops` = „an den Stellen anhalten“ anfangs an; `marks: false` = ohne Plaketten.
  `showKonten` zeigt die Konten live daneben – in Übungen meist aus, das Kind zeichnet sie selbst. Die Szene startet nie von selbst.
- Richtige Säulen erzeugen: `energiesAt(scene, "C", { friction, pass, startHeight })` aus `src/content/physik/sims` (Werte auf Zehntel; `pass` = wievielter
  Durchlauf, `"end"` = alles zur Ruhe gekommen). Ohne Reibung gelten die Zahlen der Arbeitsblätter (Murmelbahn B 9, C 6); `friction: true` bei der Murmelbahn
  lässt die Bahn wie im Bewegungslabor reiben (B 9,1 · C 5,7 · T 0,3).
- Prüfung `konten`: jede Höhe exakt (oder `tolerance`); eingebaute Hinweise: Säule fehlt, H und B vertauscht, Konto T vergessen, Summe stimmt nicht;
  `mistakes: [{ values: […], message }]` für eigene Fehler. Nicht gesetzte Säulen zählen wie 0, alles leer ist „leer“.
- Bedienung: Tippen auf ein Kästchen, Ziehen an der Oberkante, ↑/↓ (Rastung `snap`), ←/→ wählen das Konto, Knöpfe − / + unter der Stelle.
- Textform (dump-tasks/MCP): `Energiekonten (…): Stelle C: H 0 · B 8 (Summe 8)`, Lücken wie überall; `Simulation Skatepark mit Stellen A–E (Reibung aus)`.
- Fachsprache: nur Wörter aus dem Unterricht (Höhenenergie, Bewegungsenergie, Spannenergie, chemische/thermische Energie), nie „Lageenergie“, „Wärmeenergie“, „geht verloren“ (der Selbsttest prüft die Galerie-Beispiele).

## Neue Übungen „Wer bin ich?“, „Was passiert, wenn …?“, „Wer hat recht?“ (blocks/energie-6-neu.ts)

- **Auswahl ohne Wertung**: `{ t: "choice", options, answer: [i], free: true }`. Jede Wahl ist richtig, nichts zählt als Fehler (Vorhersage, Vermutung, „Was siehst du?“);
  nur „nichts gewählt“ bleibt leer. `answer` ist die Wahl, die „Lösung zeigen“ einträgt (verrät nie einen späteren Schritt). Bedingte Schritte (`showIf`) lesen die Wahl wie bei jeder Auswahl.
- **Sprechblase**: `{ t: "text", bubble: true, parts: [{ bold: "Mia:" }, " Aussage"] }` (Klassenchat; Darstellung: Initialen-Kreis, Blase, aufeinanderfolgende Blasen wechseln links/rechts). Nur hier dürfen Alltagswörter und Wörter stehen, die im Unterricht nicht vorkommen;
  die Sprachprüfung der Physik (`energie.selftest.ts`, `physiksprache.selftest.ts`) lässt genau diese Knoten aus, alle anderen Texte der Aufgabe bleiben geprüft. Sprechblasen gibt es nur in „wer-hat-recht“.
- **Bildkarten** (Geräte): `choice.cards` mit `{ t: "image", src: "/bilder/<name>.webp", alt, frame: false }`; die Bilder liegen unter `public/bilder/`. Ein Gerät ohne Rasterbild, aber mit Zeichnung (z. B. Ventilator) steht als `src: "geraet:<kennung>"` (Kennung aus `geraete.ts`; Rasterbild hat Vorrang, sonst die Zeichnung auf hellem Grund).
  Bei `choice.free` mit Bildkarten kann das Kind Karten wegtippen (kleines ×, langer Druck oder Entf): reine Ansicht, nicht gespeichert, ohne Einfluss auf die Antwort. Rückmeldung nach „Prüfen“ ist neutral („Notiert.“), kein Haken, kein Rot.
- **Szene mit niedrigerem Start**: `{ t: "bewegung", scene: "skatepark" | "pendel" | "flummi" | "trampolin", startHeight: 4 }` startet aus der Ruhe in dieser Höhe (höchstens 8 Kästchen);
  die Stelle A rückt an den Start („Start“). `noPlay: true` = nur Anzeige und Zollstock ohne Abspielen (Vorhersage): keine Bedienleiste, keine Sprungflächen, Standbild mit Hinweis per aria. `sceneInfo(scene, options)` liefert die Stellen passend zu den Einstellungen.
- Beobachtete Werte für die Lösung: `umkehrpunkt(scene, { startHeight, friction })` (Energien am höchsten Punkt auf der anderen Seite) und `wagenFaellt(startHeight)` (Achterbahn), beide in `blocks/energie-6-neu.ts`.

## Physik: Energiekette bauen (`t: "kettenbau"`, Lückenart `kettenbau`)

Übung `kette-bauen` (Abschnitt 1.3, Plan: `docs/physik/NEUE-AUFGABENTYPEN.md`, N1). Anfang (Energieart) und Ziel (genau eine Energieart) stehen fest, die Kinder legen Geräte-Karten auf Plätze und beschriften ab Stufe 2 die Pfeile.

```ts
{ t: "kettenbau", startText: "Die Sonne scheint.", zielText: "Am Ende soll sich etwas drehen.", hinweise?: string[],
  draw: { gap: "kettenbau", start: "strahlung", ziel: "bewegung", places: 2, pfeile: "kind",     // "auto" = Stufe 1: Pfeile beschriften sich selbst
          karten: [{ id: "motor", name: "Elektromotor", det: "der", nimmt: "elektrisch", gibt: "bewegung" }, /* … */],
          fest?: [null, "gluehlampe"],   // Karten, die schon liegen (stehen nicht in der Eingabe)
          doppel?: 1,                    // Doppelplatz (zwei Plätze) nur für den Speicher
          leer?: 1, maxWandler?: 2,      // leere Plätze (werden übersprungen), höchstens so viele Wandler (Speicher zählt als einer)
          ablenker?: string[], answer: { slots: [...], arrows: [...] }, demo?: "zug" | "speicher" } }
GapInput: { kind: "kettenbau"; slots: (string | null)[]; arrows: (EnergyForm | null)[] }   // slots = nur die vom Kind gelegten Karten
```

- Geprüft wird nach Regeln (`src/content/physik/kettencheck.ts`), nicht gegen `answer`: Jede Karte nimmt auf, was davor ankommt; die letzte gibt das Ziel ab. Mehrere Ketten können richtig sein; `answer` ist nur die Musterlösung („Lösung zeigen“).
- Speicher: `phasen: [{ nimmt: A, gibt: S }, { nimmt: S, gibt: A }]` belegt zwei Plätze nebeneinander (derselbe `id` zweimal in `slots`), der Pfeil dazwischen zeigt die gespeicherte Art. Ein Speicher auf einem Platz (Batterie) hat `nimmt`/`gibt` und `speicher: true`. Geräte mit zwei Ausgängen (Kerze, Föhn) sind keine Karten.
- Rückmeldung je Platz und Pfeil (`kettenProbleme`); die erste Meldung steht im Befund (`code: "kette.…"`), die Ansicht zeigt alle unter der Kette. Verdeckte Pfeile (über einem leeren Platz) zählen nicht.
- Generator: `blocks/energie-7-kettenbau.ts` berechnet alle Lösungen (`kettenLoesungen`); Selbsttest `kettenbau.selftest.ts` (Ablenker nie in einer Lösung, Stufe-1-Ablenker nur auf einer Seite, Speicher als Paar, leere Plätze in 3b).
- Ansicht: `src/ui/content/kettenbau.tsx` (Antippen, Ziehen über `dragDrop.tsx`), Beispiele in `#/dev/galerie` (Physik).
