# Neue Formate für Klasse 11 (Statistik)

Gebaut: Histogramm und Boxplot (Anzeige, Zahlenlücken, Zeichnen durch Ziehen). Beide auch als Grafik-Kärtchen in `choice.cards` / `match.rightCards` (Anzeige ohne draw/Lücken).
Dateien: Typen `src/content/types.ts` (`HistContent`, `HistGap`, `BoxplotContent`, `BoxplotGap`, `GapInput` hist/boxplot), Prüfung `src/content/stats11.ts` (eingebunden in `check.ts`), Anzeige `src/ui/content/stats.tsx`, CSS `formats.css`, Beispiele `FORMAT11_SAMPLE_SPECS` in `src/ui/formatSamples.ts` (`#/dev`, Abschnitt „Neue Formate 11“), Selbsttest `formats.selftest.ts`, `dump-tasks` zeigt beide lesbar, `--svg` exportiert sie.

## Histogramm `t: "hist"`

```ts
{ t: "hist", edges: [0, 1, 2, 4, 6], heights: [8, 12, 8, 2], yMax: 16, yStep: 4,
  yLabel?: "Häufigkeitsdichte", xLabel?: "Dauer in min",
  gaps?: [{ cls: 2, gap: num(8, { decimal: true }) }],   // Zahlenlücke über einer Säule
  draw?: { gap: "hist", answer: [8, 12, 8, 2], fixed?: [8, null, null, null], snap?: 2, naive?: [8, 12, 16, 4] } }
```
- `edges` = n + 1 Klassengrenzen (Breiten beliebig, Säulenbreite proportional), y-Achse 0…yMax je yStep.
- Anzeige: `heights[i]`; `null` = gestrichelter Platzhalter (verlangt eine Lücke in `gaps`, z. B. fehlende Höhe aus Summe).
- Zeichnen: Kind zieht Säulen (Tippen/Ziehen in der Klasse, Pfeiltasten), rastet auf `snap` (Standard yStep), keine Zahlanzeige. `fixed` = schon gezeichnete Säulen (Gerüst). `answer` muss auf dem Raster und in 0…yMax liegen, `heights` darf bei `draw` nicht gesetzt sein.
- Fehlercodes: `hist.haeufigkeit` (Höhe = Häufigkeit statt Dichte, braucht `naive`), `hist.fehlt` (Säule fehlt), `hist.saeule` (n Säulen falsch; die falschen werden nach „Prüfen“ koralle umrandet).

## Boxplot `t: "boxplot"`

```ts
{ t: "boxplot", axis: { min: 30, max: 100, step: 10, label: "Punkte" },
  plots?: [{ label: "Klasse A", min, q1, median, q3, max, outliers?: [98], color?: "green" | "coral" }],
  draw?: { gap: "boxplot", answer: { min, q1, median, q3, max }, outliers?: [38], label?: "Wartezeit", snap?: 1, tolerance?: 0 } }
```
- Anzeige: beliebig viele Boxplots untereinander an gemeinsamer Zahlengerade; Ausreißer als offene Punkte; Median als Querstrich (Koralle/dunkel).
- Zeichnen: fünf Marken (Min, Q₁, Med, Q₃, Max) ziehen, rastend auf `snap` (Standard axis.step), keine Zahlanzeige, Startlage gleichmäßig verteilt (nie die Lösung). Die Zeichnung steht als letzte Zeile unter `plots` (Vergleichsaufgaben möglich). `outliers` im Gap erscheinen als feste Punkte.
- Fehlercodes: `box.vertauscht` (Werte stimmen, Marken vertauscht, z. B. Median und Quartil), `box.reihenfolge`, `box.ausreisser` (Ausreißer als Antennenende), `box.mitte` (Median = Mitte von Min/Max), `box.viertel` (Quartile bei Viertel der Spannweite), `box.marke` (n Marken falsch).
- Selbsttest (Formprüfung): Werte aufsteigend und auf der Achse, Ausreißer außerhalb der Antennen, Musterlösung auf dem Raster, Startlage ≠ Lösung.

## Nicht gebaut
- Mittelwertpunkt und Medianlinie im Histogramm, Klassenbeschriftung zwischen den Grenzen (Grenzen stehen an der x-Achse), Säulen mit Lücken-Eingabe der Klassenbreite.
- Boxplot aus Urliste automatisch (Generatoren liefern die fünf Werte selbst); Fehlerhinweis je Marke wird nicht einzeln markiert.
- Handy: Figuren passen sich der Breite an (min. 280 px); beim Ziehen scrollt die Seite über der Zeichnung nicht.

## Term-Feld Klasse 11: √ ohne Mal, sin/cos, π, „ohne Bruch“

Am bestehenden `{ gap: "term", … }` (Typ `TermGap`, Parser `src/content/term.ts`, Tasten `src/ui/TermPad.tsx`). Beispiele in `#/dev` („Klasse 11: Term-Feld …“), Tests in `formats.selftest.ts`.
- Implizites Mal vor √: `2√x`, `x√x`, `1/(2√x)`, `(x+1)√x` (Taste `roots: true`).
- `trig: true`: Tasten „sin“ und „cos“ (fügen `sin(` / `cos(` ein). answer z. B. `"12cos(x)"`, `"-2sin(x)-cos(x)"`, `"2sin(2x)"`; Bogenmaß; Gleichwertigkeit durch Einsetzen wie bisher. Funktionsnamen werden nie als Buchstabenprodukt gelesen: `sin` ohne Klammer → Anmerkung „Schreibe das Argument in Klammern“ (`term.funktion`), `tan/cot/log/sqrt` → nicht lesbar.
- `pi: true`: Taste „π“; in answer `π` schreiben (`"2π"`, `"π/2"`, `"x-π"`); implizites Mal, `π2` unlesbar.
- `form: "no-division"`: Variable im Nenner (Bruch, `h⁻¹`) → Anmerkung „Stimmt – aber kürze noch.“ (`form.no-division`, kostet keinen Versuch); Zahl im Nenner ist erlaubt.
- Tasten erscheinen für alle Felder eines Schritts, sobald ein Feld `trig`/`pi` setzt; Variablen-Tasten zählen s, i, n, c, o in sin/cos nicht.

## Term-/Gleichungsfeld Jahrgang 12/13: e-Funktion, ln, exakte Werte

Am selben `{ gap: "term" | "equation", … }` (Parser `src/content/term.ts` mit `TermOpts`, Prüfung `checkTerm`/`checkEquation` in `check.ts`, Tasten `TermPad`, Anzeige `TermText` in `gaps.tsx`). Beispiele in `#/dev` („Klasse 12: Term-Feld mit eˣ, ln, exakter Wert“), Tests in `formats.selftest.ts` („Term-/Gleichungsfeld Klasse 12“).
- `exp: true`: Taste „eˣ“ fügt `e^(` ein, der Exponent ist ein TERM und wird mit „)“ geschlossen (Anzeige hochgestellt, e aufrecht). answer: `"e^(2x+1)"`, `"e^(-x^2)"`, `"3e^(-0.5x)"`, `"a*e^(-k*t)"`, `"x*e^(-x)"`, `"1/e"` bzw. `"e^(-1)"`, `"e"` (Konstante). **Exponent immer in Klammern.** Hardware-Tastatur: `e` setzt `e^(`, die Klammer kommt von selbst, `e^x` ohne Klammer wird ebenfalls gelesen.
- „e“ ist dann die Eulersche Zahl, **keine Variable** (Selbsttest: `vars` darf kein „e“ enthalten; ohne `exp: true` bleibt e eine Variable wie bisher, answer mit `e^` ohne `exp` schlägt im Selbsttest an). Implizites Mal: `2e^(x)`, `xe^(x)`, `e^(x)(x+1)`; `e2` ist unklar (Anmerkung „Meinst du e²?“), `exp(x)` wird nicht gelesen.
- Allgemeine Potenz mit Term-Exponent nur mit `exp: true`: `"2^(x+1)"`, `"2^x"`; Zahl-Exponenten (`x^(1/2)`, `x^-4`) bleiben wie bisher.
- `ln: true`: Taste „ln“ fügt `ln(` ein; `ln(x)`, `ln(x^2+1)`, `2ln(x)`, `ln(3)/2`. `ln` ohne Klammer → Anmerkung `term.funktion`; Argument ≤ 0 wird beim Gleichwertigkeitstest übersprungen (also gilt `ln(x²) = 2ln(x)` für die geprüften x > 0 – bei Bedarf Fehlerterm anlegen).
- Gleichwertigkeit durch Einsetzen (krumme Werte −3,7 … 5,3, e^x überläuft nicht; nicht endliche Werte werden übersprungen, mindestens 3 Vergleiche). Mehrere Variablen (a, k, t neben x) wie bisher bis 4 Tasten.
- Konstante (Term ohne Variable): `{ gap: "term", answer: "ln(3)/2", ln: true, exact: true, fraction: true }` – erkennt `0,5ln(3)`, `ln(√3)`, `1:2·ln(3)`. `exact: true`: eine Dezimalnäherung (z. B. `0,55`, `0,5493`; Abweichung ≤ 2 %) gibt die Anmerkung „Gib den exakten Wert an.“ (`term.exakt`, kostet keinen Versuch); weiter entfernte Zahlen sind einfach falsch. Zahlfelder verlangen nie exakte Werte.
- Formprüfungen: `combined` meldet `e^(x)·e^(x)` und `e^(x)+2e^(x)` („fasse zusammen“); `factored` akzeptiert `2e^(x)(x+1)` (e-Faktor zählt als Faktor, Zahl in der Klammer wird wie sonst geprüft); `expanded` meldet `e^(x)(x+1)`. Alle Formen stürzen bei e/ln nicht ab.
- Tasten erscheinen für alle Felder eines Schritts, sobald ein Feld `exp`/`ln` setzt (Term und Gleichung). Zwei Ebenen: eˣ, ln, sin, cos, xⁿ stehen auf der Sonderebene und führen nach dem Tippen zu den Ziffern zurück. `dump-tasks` zeigt `[Taste eˣ]`, `[Taste ln]`, `[exakt]`; `mathToText` kann `\mathrm{e}^{…}` und `\ln`. Im Lösungsweg erscheint die Musterantwort mit aufrechtem e und hochgestelltem Exponenten.
- Gleichungsfeld: `{ gap: "equation", answer: "e^(2x)=5", exp: true }` (gleichwertig durch Proportionalität von links − rechts); `form: "solved"` für `x = ln(5)/2`.
- Formel-Baustein: `{ t: "math", tex: "f'(x) = \\slot{0}", slots: [{ gap: "term", answer: "2e^(2x)", exp: true }] }` – exp/ln wirken dort wie im Text. Auswahl (`select`/`choice`) mit Formel-Optionen: `$…$` in den Optionen wird als TeX gesetzt (RichText), z. B. `"$\\ln 2$"`, `"$\\mathrm{e}^{2x}$"`; die Aufgabenüberschrift (`instruction`) ist reiner Text ohne `$…$` – Formeln dafür in einen `text`-Knoten.
- Zahlfeld mit relativer Toleranz: `relTolerance: 0.01` (±1 % vom Betrag der Lösung, für Regression/Näherung mit offener Stellenzahl; `tolerance` hat Vorrang, nicht zusammen mit `round`; Selbsttest: 0 < relTolerance ≤ 0,2).
- Nicht gebaut: `f′(x)`-Schreibweise im Feld (Ersatz: Lückenformel), Betragsstriche; der Selbsttest prüft nicht, ob der Exponent in answer in Klammern steht (`e^x` wird gelesen, aber `e^2x` heißt e²·x).

## Intervall-Feld `gap: "interval"`

Inline-Lücke (Typ `IntervalGap`, Prüfung `src/content/interval.ts`, Tasten `IntervalPad` in `src/ui/TermPad.tsx`, Anzeige wie das Term-Feld). Das Kind schreibt die Menge selbst über ein Tastenfeld (7 8 9 4 5 6 1 2 3 0, Komma, −, ∞, `;`, `[`, `]`); die Feldzahl verrät nichts, weil es nur EIN Feld gibt.
- Schreibweise (Niedersachsen): offen = Klammer nach außen `]a; b[`, abgeschlossen `[a; b]`, Semikolon trennt, Dezimalkomma `[0,5; 2]`. Die runde Schreibweise `(a; b)` wird beim Lesen ebenfalls angenommen. In `answer`: `"[-2; 5]"`, `"]-∞; 3]"`, `"[0; ∞["`, `"]-∞; 3[ ∪ ]3; ∞["`, `"ℝ"`, `"ℝ∖{3}"`, `"ℝ∖{-2; 2}"`.
- Optionen (im Schritt für alle Felder gleich setzen, sonst verrät die Tastenbelegung etwas): `union` (Taste ∪), `reals` (Tasten ℝ, ∖, {, }), `round` (Tasten ( und )), `form: "interval" | "without"` (Schreibweise verlangen → Anmerkung `intervall.form`, kostet keinen Versuch), `mistakes: [{ interval, message }]` (mengengleich geprüft).
- Geprüft wird die MENGE (kanonisiert, überlappende Teile vereinigt): `]−∞; 3[ ∪ ]3; ∞[` = `ℝ ∖ {3}` = richtig; Reihenfolge der Teile egal.
- Rückmeldungen: `intervall.unendlich` (∞ mit eckiger Klammer; Anmerkung, wenn die Menge sonst stimmt, sonst Fehler), `intervall.klammer` (Grenzen richtig, Klammer falsch – ohne zu verraten, welche Seite offen sein muss, nur links/rechts), `intervall.vertauscht` (kleinere Grenze nicht links), `intervall.vorzeichen` (an 0 gespiegelt), `intervall.teil` (es fehlt ein Teil der Vereinigung), `intervall.zu-klein`/`intervall.zu-gross`, `intervall.semikolon` (Komma statt Semikolon, Anmerkung), unfertig = Anmerkung.
- Nicht in Formeln (`math.slots`) verwendbar, nur im Text. Hardware-Tastatur: Ziffern, `,`, `-`, `;`, Klammern, Rücktaste. `dump-tasks` zeigt `[[Intervall …]]`; `#/dev` „Klasse 11: Intervall-Feld“.

## Kurve ziehen für ganzrationale Funktionen `coord.draw` mit `kind: "poly"`

Erweiterung von `CurveGap` (Typ `src/content/types.ts`, Prüfung `src/content/curvepoly.ts`, Anzeige `src/ui/content/curves.tsx`). Allgemeines „Punkte setzen, Kurve durch die Punkte“: Das Kind setzt n Anfasser A, B, C, … (Tippen setzt den nächsten, Ziehen verschiebt, Pfeiltasten; Rastung wie bei den anderen Kurven), die Kurve ist das **Polynom vom Grad n − 1 durch alle Punkte** und erscheint, sobald alle Punkte gesetzt sind. Keine Koordinaten-, Wert- oder Gleichungsanzeige.
```ts
{ t: "coord", xMin: -5, xMax: 5, yMin: -5, yMax: 5,
  draw: [{ gap: "curve", kind: "poly", label: "f",
    answer: { fn: "0.5*(x+2)*(x-1)*(x-3)" },          // oder { coef: [3, -2.5, -1, 0.5] } (aufsteigend)
    handles: 4,                                          // n (2–6, Standard 4)
    xs?: [-2, 1, 3, null],                               // feste x-Stellen je Anfasser (null = frei); Anfasser läuft senkrecht, Stellen als Hilfslinien mit Namen
    points?: [[-2, 0], [1, 0], [3, 0], [0, 3]],          // Musterlösung (sonst automatisch aus Rasterpunkten der Zielfunktion)
    tolerance?: 0.25 }] }
```
- Richtig, wenn das Polynom im Fenster höchstens `tolerance` (y-Einheiten; Standard fast 0) von der Zielfunktion abweicht. Liegen n Punkte auf einer Zielfunktion vom Grad ≤ n − 1, ergibt sich genau diese: Nullstellen (zwei Punkte) plus Punkte ↔ Kurve. **Die Musterlösung-Punkte müssen auf dem Raster der Anfasser liegen** (`snap`/`snapY`, Selbsttest prüft das); bei Aufgaben mit festen `xs` dort Stellen wählen, an denen die Zielfunktion Rasterwerte hat.
- Mehr Anfasser als Grad + 1: jede Wahl von Punkten auf der Zielfunktion ist richtig.
- Fehlercodes: `poly.gespiegelt` (an der x-Achse gespiegelt), `poly.globalverhalten` (Verlauf links/rechts außen falsch), `poly.nullstellen-anzahl`, `poly.nullstelle` (Lage), `poly.extrempunkte` (Anzahl der Hoch-/Tiefpunkte im Fenster), `poly.falsch` (sonst), `graph.ungueltig` (zwei Punkte mit gleichem x); unvollständig = Anmerkung „Setz noch den letzten Punkt“.
- Nicht gebaut: Wurzel-, Hyperbel- und Potenzkurven mit Asymptoten (Interpolationspolynom passt nicht; Ersatz weiter `coord.place`); Freihand-Linien; Spline-Interpolation. `dump-tasks` zeigt `Graph ziehen: [[f poly (4 freie Punkte) {…}]]`, `#/dev` „Klasse 11: Kurve ziehen …“.

## Kurve ziehen: Tangente (`kind: "line"`, `tangent`)
`{ gap: "curve", kind: "line", answer: { m, b }, tangent: { at: [x0, y0], tol?: 0.3, slopeTol?: 0.15 } }` – richtig, wenn die Gerade durch den Berührpunkt geht (tol) und die Steigung höchstens slopeTol von m abweicht (Sekanten werden abgelehnt). Eigene Meldungen statt Ausgleichsgerade, ohne `next`: `tangente.durch-p`, `tangente.vorzeichen`, `tangente.zu-steil`, `tangente.zu-flach`. `band` entfällt. Klasse 8–10 unverändert. Test: formats.selftest.ts.

## Infrastruktur Runde 3 (Kleinfixes)
- **Term-Parser**: Exponent in Klammern `x^(-4)`, `x^(−4)`, `x^(1/2)`, `x^(0,5)`, `0,5x^(-0,5)` (Betrag ≤ 99, Bruch/Dezimal erlaubt; `exp` im pow-Knoten darf nun nicht ganzzahlig sein). Gleichwertigkeit: Stellen mit NaN (negative Basis) werden übersprungen, positive Stichproben reichen (≥ 3).
- **Term-Feld mit linker Seite** (`y =`, `f(x) =`, `f′(x) =`): Rest wird geprüft; richtig → Anmerkung `term.linke-seite` („Stimmt – das „y =“ steht schon da, schreib nur den Term.“, kein Versuch), falsch → normales Urteil. Nur Term-Felder.
- **Wurzel-Gruppe**: leerer Radikand gilt als √1, wenn der (ganzzahlige) Faktor allein den Wert trifft (z. B. 6 statt 6√☐ bei Wert [6,1] bzw. √36). Leerer Faktor = 1 gab es schon.
- **Zahlfeld**: „+5“ → 5 (still). „24 %“/„24%“: steht am Feld eine %-Einheit (`unit` enthält „%“), zählt die Zahl mit Hinweis „Lass das %-Zeichen weg – es steht schon am Feld.“; ohne %-Einheit Anmerkung `zahl.prozentzeichen` („Lass das %-Zeichen weg.“), kein Versuch.
- **Boxplot-Achse** (`stats.tsx`): Beschriftung nur bei runden Werten (Vielfache von 1/2/5·10ⁿ, auf 0 ausgerichtet), kleinste Schrittweite ohne Überlappung; sonst Rückfall auf `thin()`.
- **coord**: bei `yMin > 0` keine „0“ unter der x-Achse (x = 0), bei `xMin > 0` keine „0“ an der y-Achse (y = 0).

## Integralrechnung Klasse 12/13 (Infrastruktur Kap. 3)
Beispiele: `FORMAT11_SAMPLE_SPECS` → „Klasse 12: Flächen, Stammfunktion bis auf Konstante, Integralschreibweise“ (`#/dev`); Selbsttest `formats.selftest.ts` (Term bis auf Konstante, Kurve bis auf Verschiebung, `areaPieces`, Formelsatz, Typst).

### Flächen im Koordinatensystem `coord.areas`
```ts
areas: [{ fn: "x^2-4", g?: "0.5*x", from: -1, to: 3, sign?: "auto" | "pos" | "neg", label?: "A₁" }]
```
- Fläche zwischen Graph `fn` und x-Achse (ohne `g`) bzw. zwischen `fn` und `g`, von `from` bis `to`, aus der Vorschrift abgetastet (`areaPieces` in `fn.ts`, an Vorzeichenwechseln mit Bisektion geteilt). Die Linie des Graphen zusätzlich als `graphs`-Eintrag.
- `sign: "auto"` (Standard): oberhalb der Bezugslinie grün mit „/“-Schraffur, unterhalb Koralle mit „\“-Schraffur (Muster, auch für Farbenblinde; hell/dunkel über CSS-Variablen). `"pos"`/`"neg"` erzwingt Farbe und Muster (z. B. Betragsfläche immer grün).
- `label` mittig im größten Stück. Grenzen müssen im Fenster liegen (Selbsttest prüft das und dass mindestens ein Stück sichtbar ist); Werte außerhalb des y-Fensters werden gekappt.
### Vielecke `coord.polygons[]`: `fill`, `hatch`, `color`
`{ points, label?, fill?: boolean | "accent" | "coral" | "muted", hatch?: true | "ink" | "accent" | "coral" | "muted", color?: "accent" | "coral" | "muted" }`. Ohne Angaben unverändert (leicht grün gefüllt). `fill: false` = nur Umriss; `hatch` = Schraffur („/“). Für Ober-/Untersummen: ein Vieleck je Rechteck (`fill: false, hatch: "accent", color: "accent"`), Beispiel im Sample.
### Term-Feld bis auf Konstante `upToConstant: true`
`{ gap: "term", answer: "x^3-x^2", upToConstant: true }` – `answer` = EINE Stammfunktion ohne +C. Richtig ist jeder Term, dessen Differenz zu `answer` an den Stichproben konstant ist (`equivalentUpToConstant`); „+C“/„+c“ am Ende wird abgeschnitten (nicht verlangt, nicht verboten). `mistakes` (z. B. `term: "6x-2"` = Ableitung statt Stammfunktion) und die Vorzeichen-Meldung werden ebenfalls bis auf Konstante verglichen. Kombinierbar mit `exp`, `ln`, `trig`, `pi`, `roots`, `powers`, `fraction`. Im Aufgabentext „Die Konstante musst du nicht angeben“ nennen.
### Kurve ziehen bis auf Verschiebung `upToShift: true`
`{ gap: "curve", kind: "poly", answer: { fn: "x^3-3x" }, xs: [-2, -1, 1, 2], upToShift: true }` – richtig, wenn die gezeichnete Kurve um eine Konstante in y von `answer` verschoben ist (mittlere Differenz abgezogen, dann `tolerance`). Meldungen wie bisher (`poly.gespiegelt` auch bei Verschiebung, `poly.nullstellen-anzahl` usw.). Anfasser der Musterlösung müssen weiter auf dem Raster liegen. Feste Lage statt Verschiebung: `F(x₀) = y₀` als Anfasser vorgeben und `upToShift` weglassen.
### Formelsatz
`\int_{a}^{b} f(x)\,\mathrm{d}x`, `\left[ F(x) \right]_{a}^{b}`, `\lim_{z\to\infty}`, `\infty`: Temml setzt sie; `mathToText` (dump-tasks, MCP) liest „∫ₐᵇ f(x) dx“, „[F(x)]ₐᵇ“, „lim_(z → ∞)“, „∞“ (Grenzen als Unicode-Index, wenn jedes Zeichen existiert, sonst `_a`/`^(…)`; `\left.`/`\right.` unsichtbar). Typst-Freitext (`typst.ts`): `integral_1^3 2x dif x`, `lim_(z -> oo) 1/z`, `[x^3/3]_(-1)^2` (mit Bruch automatisch mit hohen Klammern). Nicht verwenden: `lr([…])_a^b` und `lr(F(x) |)_a^b` (tex2typst hängt „.“ an) – stattdessen `[F(x)]_a^b` bzw. `F(x) |_a^b`; Differential immer `dif x` bzw. `d x` (nicht `dx`).
`dump-tasks` und MCP-Aufgabentext nennen `areas` („Flächen: …“).

## Vektoren, Geraden, Ebenen (Klasse 12/13, Kapitel 5)
Ausführliche Schreibweise für Generatoren: `docs/` bzw. Arbeitsordner `q/INFRA-VEK.md`. Kurz:
- **`t: "coord3"`** (Anzeige, `src/ui/content/coord3.tsx`, Layout `coord3Layout.ts`): Schrägbild (x₁ vorn-links 45° ×0,5, x₂ rechts, x₃ oben) mit Achsen, Einheitsstrichen, `points` (Name, `guides: "box" | "path"`), `segments`, `vectors`, `lines` (Geradenstück p + t·u), `planes` (halbtransparent). Quader: `box3(a, b)` aus `src/content/vec.ts`. Lint `coord3Lint` im Selbsttest.
- **Pfeilspitzen**: `arrow: true` an `figure`-Segmenten, `coord.lines[]`, `coord3.segments[]`/`lines[]`; `coord3.vectors[]` immer mit Pfeil.
- **Spaltenvektor-Eingabe**: `math` mit `\begin{pmatrix}\slot{0}\\\slot{1}\\\slot{2}\end{pmatrix}`; Gruppen `vec` (collinear, orthogonal, onLine, onPlane, inSpan, equal), `line` und `plane` (dieselbe Gerade/Ebene wie `of`) in `MathContent.groups` prüfen offene Antworten (`formats.ts`, `vec.ts`).
- `mathToText`: pmatrix → „(2 | −1 | 3)ᵀ“, `\vec`, `\overrightarrow`, `\perp`, `\parallel`.

## Ebenen, Abstände, Winkel (Klasse 12/13, Kapitel 6/7)
Alle Gruppen stehen in `MathContent.groups`; die `answer`-Werte der Slots sind die Musterlösung, geprüft wird die Bedingung (erst wenn alle Felder der Gruppe gefüllt sind). Alle Felder bekommen Minus und Komma und gleiche Breite (≥ 3). Exakt gerechnet (Brüche, kein Gleitkomma). Der Selbsttest prüft, dass die Musterlösung die Bedingung erfüllt.
- **`coordEq`** (Koordinatengleichung als freie Antwort): `tex: "\\slot{0}\\,x_1+\\slot{1}\\,x_2+\\slot{2}\\,x_3=\\slot{3}"`, `groups: [{ kind: "coordEq", n: [0,1,2], d: 3, rule }]`. `rule` = Regel oder Liste (alle müssen gelten): `sameAs { n, d, differ? }` (dieselbe Ebene, Vielfache auch negativ), `contains { point }`, `containsLine { p, u, differ?: { n, d } }`, `parallelTo { n, d?, notSame? }`, `orthogonalTo { n }`, `normalCollinear { to }`, `parallelToLine { u }`. Rückmeldungen `ebene.*` (z. B. `ebene.d-nicht-mitgeaendert`, `ebene.parallel-verschieden`, `ebene.richtung-nicht-orthogonal`, `ebene.nicht-orthogonal` mit dem eigenen Skalarprodukt), nie die Lösung.
- **`lageGE`** (Gerade h: x = ☐ + t·☐ in Lage zur Ebene E): `{ kind: "lageGE", p: [0,1,2], u: [3,4,5], E: { n, d } | { p, u, w }, rel: "intersect" | "intersectOrthogonal" | "intersectSlant" | "parallel" | "inside", at? }`. Rückmeldung `lageGE.<rel>.<tatsächlich>` (`schneidet-orthogonal`, `schneidet-schief`, `parallel`, `liegt-in`, `anderer-punkt`).
- **`vec`-Regel `angle`**: `{ is: "angle", to, deg, acute?, tol? }` – Vektor bildet mit `to` den Winkel `deg`. Sonderwinkel 0°, 30°, 45°, 60°, 90°, 120°, 135°, 150°, 180° exakt (cos² als Bruch und Vorzeichen des Skalarprodukts), sonst Toleranz `tol` (Standard 0,05°); `acute` lässt auch den Nebenwinkel gelten (Geradenwinkel). Codes `vek.winkel-falsch`, `vek.winkel-nebenwinkel`, `vek.nullvektor`.
- **Exakte Helfer** (`src/content/exact.ts`): `planeLineRelation`, `planePlaneRelation` (mit Schnittgerade), `ratEqProportional`, `planeContainsPoint`, `planeContainsLine`, `planeFromParam`. Zahlen-Wrapper in `vec.ts`: `lineVsPlane`, `planeVsPlane`, `samePlaneEq`, `pointOnPlaneEq`, `angleDeg`.
- Achsenabschnittsform: `\\frac{x_1}{\\slot{0}}+…=1` mit gewöhnlichen Zahlfeldern im Nenner.
- Beispiele: `#/dev`, „Klasse 12: Koordinatengleichung eingeben“ und „Gerade zu Ebene konstruieren“ (`src/ui/formatSamples.ts`); Text-Ausgabe (MCP, `scripts/dump-tasks.ts`) über `mathGroupNotes` in `server/mcp/tasktext.ts`.
