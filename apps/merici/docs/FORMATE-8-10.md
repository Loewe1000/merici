# Neue Formate für Klasse 8–10 – konsolidiert

Stand: 29.09.2026 · Quelle: Teil 3 „Neue Eingabe- und Darstellungstypen“ in `docs/KATALOG-KLASSE-8.md`, `-9.md`, `-10.md`.

**Entscheidungen der Lehrkraft (29.09.2026):** Kein Taschenrechner in der App (auch kein DEG/RAD), keine nachgebildete CAS-/GTR-/GeoGebra-Anzeige, keine CAS-/GTR-Formate – die Kinder rechnen mit ihrem eigenen Taschenrechner, deshalb prüfen die Felder mit Toleranz bzw. Rundungsvorgabe. Neu: „Regressionsergebnis eintragen“ (K8 1 Block, K9 1, K10 3). In Klasse 9 entfallen Vierfeldertafel, Baumdiagramm und Zufallsgenerator (alles in Klasse 10); das Glücksrad mit Winkelbeschriftung gehört jetzt zu Klasse 10 (`kreisel-*`). Die Paar-Lücke gilt ohne `caslgs-ausgabe`. Zahlen unten nach den neu erzeugten `catalog8/9/10.ts` (222 / 169 / 272 Blöcke).

Dubletten aus den drei Katalogen sind zusammengeführt (z. B. „Funktionsgraph als Anzeige“ K8 = „Funktionsgraph im Koordinatensystem“ K9 = „Funktionsgraph-Anzeige“ K10). Die Blockzahlen sind **Schätzungen** aus den Katalogen (`typeHint` und Stufentexte, Kapitelzuordnung) – sie sollen die Reihenfolge begründen, nicht auf den Block genau stimmen.

**Priorität** = Nutzen ÷ Aufwand mit Nutzen = Anzahl Blöcke (alle drei Jahrgänge) und Aufwand S = 1, M = 2, L = 4.

## Was es im Code schon gibt (und was davon trägt)

| Baustein | Datei | trägt für 8–10 |
|---|---|---|
| Formel-Baustein `{ t: "math", tex, slots }` mit `\slot{i}` (Temml → MathML), Umformungsketten `chainTex`, `\cmd`, `\mk` | `src/content/math.ts`, `src/ui/content/MathView.tsx` | `\sqrt{…}`, `\sqrt[n]{…}`, `a^{\slot{0}}`, `\frac{\slot{0}}{\slot{1}}`, `\cdot 10^{\slot{1}}`, `\pi`, `\log_{…}` lassen sich schon **setzen** – es fehlte nur die **gemeinsame Prüfung** (Wert statt Ziffernvergleich, Normalform-Hinweise) |
| Zahlenlücke mit `tolerance`, `signed`, `decimal`, `accept` (Bedingung in x), `distinct` | `types.ts`, `check.ts` | Grundlage für Rundung, Lösungsmengen, Paare |
| Bruch im Text (`frac`) mit gemeinsamer Wertprüfung, `reduce`, `mixed` | `check.ts` (`checkFraction`) | Vorbild für die Formel-Gruppen; Bruch in Baum und Tafel direkt nutzbar |
| Termlücke/Gleichungslücke (Einsetzprüfung, `form: expanded/combined`) | `term.ts` | Koeffizientenfelder, Terme; Formen „ausgeklammert/Scheitel“ fehlen noch |
| Koordinatensystem `coord` (vier Quadranten, Schritte, Linienzüge, Kreise, Punkt setzen, Zirkel) | `src/ui/content/coord.tsx`, `place.tsx`, `construct.tsx` | eigenes SVG reicht – **JSXGraph ist nicht nötig**: Kurven werden abgetastet, Ziehen/Rasten gibt es schon beim Punkt setzen |
| Tabelle, Auswahl, Sortieren, Zuordnen, Kreisdiagramm, Glücksrad | `ContentView.tsx`, `diagrams.tsx` | Vierfeldertafel als eigene Tabelle mit Summenprüfung |

## Konsolidierte Liste

| # | Format | aus | Blöcke K8 / K9 / K10 | Aufwand | Prio | Umsetzung |
|---|---|---|---|---|---|---|
| 1 | **Rundungsvorgabe am Zahlfeld** (gilt für alle Stufen mit eigenem Taschenrechner; „auf Hundertstel“; richtig = korrekt gerundet ± 1 Einheit der letzten Stelle; zu viele Stellen = Anmerkung, abgeschnitten = Fehler) | K9 Zahlfeld mit Rundungsvorgabe, K10 Rundungstoleranz | 5 / 40 / 110 | S | **155** | **gebaut** (`NumberGap.round`) |
| 2 | **Funktionsgraph-Anzeige** im `coord` (Vorschrift in x: Gerade, Parabel, a·bˣ + c, sin/cos, 1/x; abgetastet, am Fenster abgeschnitten; Asymptote gestrichelt; x-Achse in Vielfachen von π; Punktwolke ohne Namen) | K8 Funktionsgraph als Anzeige + Streudiagramm, K9 Funktionsgraph + Punktwolke + Einheitskreis-Anzeige, K10 Funktionsgraph-Anzeige | 20 / 30 / 32 | M | **41** | **gebaut** (`coord.graphs`, `hlines`/`vlines`, `dots`, `xPi`) |
| 3 | **Formel-Lücken mit gemeinsamer Prüfung**: Bruch (Wert, gekürzt), Wurzel a·ⁿ√b (Wert; Radikand ohne Faktor, der eine n-te Potenz ist, sonst „zieh noch weiter heraus“), Zehnerpotenz m · 10ᵏ (Wert, Normform 1 ≤ m < 10), π-Vielfache | K8 Bruch-Lücke im Formel-Baustein, K9 Wurzel im Formel-Baustein, K10 Exponentenfeld, Wurzel-Lücken, Zehnerpotenz-Feld, π-Vielfachen-Feld | 15 / 20 / 45 | M | **40** | **gebaut** (`MathContent.groups`) |
| 4 | **Vierfeldertafel** (auch 2 × 3; Summenzeile/-spalte; Zeile/Spalte antippen hebt Bezugsgruppe hervor; Summen-Konsistenz als Fehlerhinweis; absolut/relativ verwechselt) | K10 Vierfeldertafel (K9 entfällt) | 0 / 0 / 24 | M | **12** | **gebaut** (`t: "fourfold"`) |
| 5 | **Lösungsmengen-Feld** („L = { ☐ ; ☐ }“, immer gleich viele Felder, Reihenfolge egal, „L = { }“ und „unendlich viele“ als Knöpfe; Zahlenpaare (☐ \| ☐)) | K8 Paar-Lücke und Lösungsmenge für Paare, K9 Lösungsmengen-Feld quadratisch, K10 Periodische Lösungsmenge + Ablesen mit mehreren Lösungen | 12 / 19 / 10 | M | **20** | **gebaut** (`t: "solset"`) |
| 5a | **Regressionsergebnis eintragen** (Datentabelle; die Kinder rechnen die Regression in GeoGebra – Punkte markieren, ⋯ → Regression → Typ wählen, keine Befehle – und tragen die Parameter ein, z. B. a und b in f(x) = a · bˣ oder m und b, Felder mit Toleranz/Rundungsvorgabe) | neu (Lehrkraft) | 1 / 1 / 3 | S | **5** | **gebaut** als Muster ohne neue Lückenart: `table` + Formel mit `\slot`-Feldern (`tolerance` bzw. `round`), Demo „Regressionsergebnis eintragen“ |
| 6 | **Termlücke: Formen** „ausgeklammert“, „Binom“, „Scheitelpunktform“, „faktorisiert“, „Normalform“; Tasten ³/^/√ im Term-Feld | K8 Termlücke Formen + Potenzen, K9 Formvorgaben + Wurzeltaste, K10 Term-Feld mit Potenz- und Wurzeltasten | 20 / 15 / 5 | M | 20 | **gebaut (2b)**: `form` "factored", "binomial", "vertex", "linear-factors"; Gleichung `form: "normal"`; `powers` = Taste xⁿ |
| 7 | **Baumdiagramm** (1–3 Stufen, Lücken an Knoten, Ästen und Pfadenden; Bruch/Dezimal/Anzahl; „…“-Äste; Pfade antippen) | K8 Baumdiagramm, K9 Baumdiagramm, K10 Baumdiagramm (Umkehr-, Anzahl-Baum) | 19 / 0 / 8 | M | **14** | **gebaut** (`t: "tree"`) |
| 8 | **Lücken im Koordinatensystem** (Zahlenlücke an einer Stelle, Steigungsdreieck mit beschrifteten oder Lücken-Katheten) | K8 Steigungsdreieck und Lücken im Koordinatensystem | 8 / 3 / 3 | S | 14 | **gebaut** (`coord.slopes`, `coord.labelGaps`) |
| 9 | **Gerade/Graph durch Ziehen von Punkten** (Gerade durch zwei Punkte, Parabel über Scheitel + Formpunkt, Exponentialkurve über zwei Punkte + Asymptote, Sinus über Hochpunkt + Nulldurchgang; keine Anzeige von Koordinaten oder Parametern; Toleranzband für Ausgleichsgerade) | K8 Gerade zeichnen, K9 Parabel-Werkzeug, K10 Graph ziehen | 7 / 5 / 3 | L | 4 | **gebaut** (`coord.draw`, Lückenart `curve`) – trotz niedriger Zahl vorgezogen: ohne das Format gibt es in Kap. „Lineare Funktionen“/„Parabeln“ keine Zeichenaufgaben |
| 10 | Grafik-Kärtchen in Auswahl und Zuordnen (Koordinatensystem, Figur, Netz als Option) | K8 | 8 / 4 / 4 | M | 8 | **gebaut (2b)**: `choice.cards`, `match.rightCards` |
| 11 | LGS-Anzeige und erweiterte Umformungskette (Zeilen I/II, „I + II“, quadrieren, log_b, ±-Fallunterscheidung) | K8, K9, K10 | 8 / 4 / 6 | S | 18 | **gebaut (2b)** als Helfer `lgsTex` in `src/content/helpers.ts` (Zeilennamen, Herkunft „I + II“, Lücken) |
| 12 | Körper im Schrägbild (Prisma, Pyramide, Zylinder, Kegel, Kugel) und Netze runder Körper | K8 Prisma-Darstellungen, K9 Pyramide, K10 Körper im Schrägbild + Netze | 10 / 3 / 50 | L | 16 | **gebaut (2b)**: figure-Element `solid` (Prisma stehend/liegend, Pyramide auch schief, Zylinder, Kegel, Kugel, Halbkugel, zusammengesetzt durch mehrere Elemente; verdeckte Kanten, Hilfslinien h/r/s, Stützdreieck). Netze runder Körper offen |
| 13 | Kreisausschnitt, Kreisring, regelmäßiges n-Eck (`figure`-Elemente) | K10 | 0 / 0 / 12 | S | 12 | offen |
| 14 | Einheitskreis als eigener Typ (Punkt ziehen ohne Winkelanzeige) + Kopplung Einheitskreis–Graph | K9, K10 | 0 / 3 / 10 | M | 6 | **gebaut (2b)**: `t: "unitcircle"` mit Punkt ziehen (Lückenart `unitpoint`, keine Winkelanzeige). Kopplung an den Graphen offen |
| 15 | Dreiecksfiguren nach Rolle, Strahlensatzfigur (Hilfsfunktionen für `figure`) | K9 | 0 / 25 / 0 | S | 25 | **gebaut (2b)** als Helfer `rightTriangle` (Rollen, Höhe, p/q, Quadrate) und `interceptFigure` (V/X) |
| 16 | Seite/Teildreieck in einer Figur antippen | K9 | 0 / 6 / 0 | M | 3 | offen |
| – | ~~Rechner-Anzeige (CAS/GTR-Zeile), CAS-/GTR-Formate~~ | K8, K10 | – | – | – | **entfällt** (Entscheidung Lehrkraft) |
| – | ~~App-Taschenrechner (DEG/RAD)~~ | K10 | – | – | – | **entfällt** (Entscheidung Lehrkraft; eigener Taschenrechner, Felder mit Toleranz) |
| 19 | Taschenrechner-Kennzeichen je Stufe (Metadaten) | K9 | alle TR-Stufen | S | – | offen (Katalog-Metadaten, kein Eingabeformat) |
| 20 | Parameter-Regler ohne Zahlanzeige | K10 | 0 / 2 / 5 | M | 4 | **gebaut (2b)**: `coord.sliders` (Lückenart `slider`, ohne Zahl) |
| 21 | Punktdiagramm für Folgen mit verschiebbarer Grenzwert-Linie | K10 | 0 / 0 / 6 | M | 3 | offen |
| 22 | Zufallsgenerator mehrstufig / Stichproben-Simulation | K8, K10 (K9 entfällt) | 3 / 0 / 3 | L | 1,5 | offen |
| 23 | Kanten-Baukasten für Schrägbilder | K8 | 2 / 0 / 0 | L | 0,5 | offen |
| 24 | Ähnlichkeitsprüfung beim Punkte-Setzen, Konstruktionsbaukasten (Parallele), Höhenfußpunkt auf Verlängerung | K8, K9 | 2 / 6 / 0 | M | 4 | offen |
| 25 | Pfeildiagramm, Rechenbaum, Zahlendreieck | K8 | 4 / 0 / 0 | S | 4 | offen |
| 26 | Mengendiagramm, Tabellenblatt mit Iteration | K10 | 0 / 0 / 5 | M | 2,5 | offen |
| 27 | Glücksrad mit Winkelbeschriftung | K10 (`kreisel-*`, vorher K9) | 0 / 0 / 3 | S | 3 | offen |

## Gebaut in Welle 2 – Kurzreferenz

Alle Formate: Typ in `src/content/types.ts`, Prüfung in `src/content/check.ts` (Fehlercodes für typische Fehler), Anzeige in `src/ui/content/` (CSS in `formats.css`), Beispiele in `src/ui/formatSamples.ts` (Entwickler-Vorschau `#/dev`, Abschnitt „Neue Formate 8–10“), Selbsttest in `src/content/formats.selftest.ts` (von `selftest.ts` aufgerufen).

| Format | Schreibweise | Fehlercodes (Auswahl) |
|---|---|---|
| Rundungsvorgabe | `{ gap: "number", answer: 3.14159, decimal: true, round: 2 }` – `answer` ist der **ungerundete** Wert; `roundSlack` (Standard 1 Einheit der letzten Stelle, 0 = streng); Hinweis „auf Hundertstel“ steht am Feld | `rund.zu-genau` (Anmerkung), `rund.zu-grob` (Anmerkung), `rund.abgeschnitten` |
| Funktionsgraph | `coord.graphs: [{ fn: "0.5*(x-2)^2-3", label: "f" }]` (Ausdruck in x: + − * / ^, sin cos tan sqrt abs exp ln lg, pi, e; `domain`, `color`, `dashed`); `hlines`/`vlines` für Asymptoten; `dots` für Punktwolken; `xPi: 2` beschriftet die x-Achse in π/2 | – (Anzeige) |
| Lücken im Koordinatensystem | `coord.slopes: [{ at, dx, dy, dxLabel?, dyLabel? }]` (Beschriftung Text oder Zahlenlücke), `coord.labelGaps: [{ at, gap }]` | wie Zahlenlücke |
| Gerade/Graph ziehen | `coord.draw: [{ gap: "curve", kind: "line" \| "parabola" \| "exp" \| "sin", answer: { … }, tolerance? , band? }]` – Kind setzt die Anfasser, die Kurve folgt, keine Werte | `gerade.steigung`, `gerade.achsenabschnitt`, `gerade.vorzeichen`, `parabel.oeffnung`, `parabel.scheitel-x`, `parabel.scheitel-y`, `parabel.streckung`, `exp.asymptote`, `exp.startwert`, `exp.faktor`, `sin.amplitude`, `sin.periode`, `sin.mittellinie`, `sin.verschiebung` |
| Formel-Gruppen | `MathContent.groups: [{ kind: "frac", num, den, value: [p, q], reduce? }, { kind: "root", coef?, rad, n?, value: [a, b] }, { kind: "sci", mant, exp, value }]` (Indizes der `\slot`s); Wurzel-Normalform: kein Faktor des Radikanden ist eine n-te Potenz | `bruch.kuerzen`, `wurzel.teilweise`, `wurzel.wert`, `zehnerpotenz.normform`, `zehnerpotenz.exponent` |
| Lösungsmenge | `{ t: "solset", answer: [-3, 3] }`, Paare `answer: [[2, 1]], pairs: true`, leere Menge `answer: []`, alle Zahlen `answer: "all"`; `fields` (Standard 2 bzw. 1 Paar), `decimal`, `signed`, `round`, `tolerance`, `vars` | `lm.fehlt`, `lm.doppelt`, `lm.vorzeichen`, `lm.leer-falsch`, `lm.hat-loesungen`, `lm.paar-vertauscht` |
| Baumdiagramm | `{ t: "tree", root?, children: [{ label, p, children?, end? }], pick? }` – `label`/`p`/`end` sind Inline-Listen (Text, Zahl, Bruch, Lücke); `pick` = Pfade antippen (Mehrfachauswahl) | wie Zahl-/Bruchlücke; `baum.summe-1` (Äste einer Verzweigung ergeben nicht 1), `baum.pfad-addiert` |
| Vierfeldertafel | `{ t: "fourfold", colHeads, rowHeads, cells }` – `cells` hat (Zeilen + 1) × (Spalten + 1) Einträge inkl. Summen; `total` für relative Tafeln | `vft.zeilensumme`, `vft.spaltensumme`, `vft.absolut-relativ` |

## Nachbesserung nach der Kritikrunde (29.09.2026)

- Rundung streng als Standard (`roundSlack` 0), `rund.abgeschnitten`/`zu-grob`/`zu-genau` auch innerhalb der Toleranz, `roundLabel`, „auf Einer“.
- Zehnerpotenz mit gerundeter Mantisse; einheitliche Tasten in Formel-Gruppen; Wurzel-Faktor optional; neue Codes `wurzel.vertauscht`, `wurzel.rest-potenz`, `bruch.ganzzahlig`, `bruch.minus-nenner`.
- Graph ziehen: Eingabe erst beim Loslassen übernommen (kein Springen nach Fehlversuch), Asymptoten-Griff 48 px links, `snapY`/`bAt` für Exponentialkurven, `parabel.vertauscht`, Mittellinie beim Sinus.
- Koordinatensysteme werden nicht mehr von autoFit verkleinert; Achsenzahlen mit Hof über Graphen.
- Lösungsmenge: halbes Paar, „unendlich viele Lösungen“ bei Paaren, Hinweis auf „L = { }“ bei leerem Prüfen, Paar-Vorzeichen; Selbsttest verbietet mehr Lösungen als Felder.
- Baum/Vierfeldertafel passen aufs Handy (sonst Wisch-Hinweis); `baum.nenner-addiert`, `baum.bruch-addiert`, `baum.nur-letzter-ast`, `vft.prozent`.

## Welle 2b (29.09.2026)

Termformen, Körper im Schrägbild, Helfer (LGS-Kette, Dreieck nach Rolle, Strahlensatzfigur), Grafik-Kärtchen, Parameter-Regler, Einheitskreis, Lösungsmenge als Gerade `L = {(x | y) | y = ☐x + ☐}` (`solset.lineForm`, answer `{ m, b }`). Demos unter `#/dev` → „Neue Formate 8–10“ (die letzten sieben).

## Offen nach Welle 2

- Netze runder Körper, Kreisausschnitt/-ring (#13), Kopplung Einheitskreis–Graph, Folgen-Punktdiagramm, Zufallsgeneratoren, Kanten-Baukasten, Seite antippen, Lücken in Figuren (`figure.labelGaps`).
- Rückmeldung am jeweiligen Feld statt im Ziffernblock-Bereich (ganze App).

## Nachbesserung nach Kritikrunde 2b (29.09.2026)

- Grafik-Kärtchen: Grafik auf Kartenbreite skaliert (bewusst), ohne Überlauf; Handy zwei Spalten; keine Nummer-Plakette, nur der Name.
- Termlücke: mehrstellige und negative Exponenten (a¹², a⁻²), offenes „^“ als Platzhalter-Kästchen, Taste „xⁿ“ neben „²“; neue Codes `form.klammer-vorzeichen`, `binom.falsche-formel`, `form.faktor`; Normalform verlangt +x² („multipliziere mit −1“), Bruch-Koeffizienten (1/2x) erlaubt, „0 = …“ eigener Hinweis.
- autoFit verkleinert weder Einheitskreis noch Körper-Zeichnungen.
- Lösungsmenge als Gerade: nicht abbrechende m/b auf Hundertstel gerundet eingebbar; Selbsttest verlangt Brüche mit Nenner ≤ 12; leeres Feld markiert nur sich selbst; richtiges Einzelpaar → `lm.nur-eine`; Paarzeile wird bei „unendlich viele“ ausgeblendet.
- Körper: `cylinder.top: "hidden"` für Silo/Turm; Pyramiden-Stützdreieck zur rechten Kante mit Lotfußpunkt (auch schief); h am Kegel ohne Hilfslinie; r-Beschriftungen außerhalb.
- Helfer: `lgsTex` gibt Termlücken die Variablen aller Zeilen; Z der X-Figur neben der Geraden.
- Einheitskreis: Winkelstriche alle 15° (ohne Zahlen), Toleranz = Rastung (5°), `ek.punkt`.
- Regler: großer Knopf, Hinweis „Beweg den Regler“, optionale Richtungs-Hinweise `hintHigh`/`hintLow`.
- Selbsttest: Regler (Raster, Bereich, Startwert ≠ Lösung, Vorschrift), Einheitskreis-Raster, Kärtchen (Länge, keine Lücken), Geraden-Lösungsmenge.

**Reif für die Generatoren:** Rundungsvorgabe, Formel-Gruppen (Bruch, Wurzel, Zehnerpotenz), Funktionsgraph-Anzeige inkl. Steigungsdreieck/Lücken, Graph ziehen (Gerade, Parabel, Exponential, Sinus, Ausgleichsgerade), Lösungsmengen-Feld (Zahlen, Paare, leer/alle, Gerade), Baumdiagramm, Vierfeldertafel, Regressionsergebnis, Termformen inkl. Potenzen, Grafik-Kärtchen, Einheitskreis, Regler, LGS-Helfer. **Noch mit Vorsicht:** Körper im Schrägbild und die Figuren-Helfer (Dreieck nach Rolle, Strahlensatz) – funktionieren, aber Beschriftungen je Aufgabe im Blick behalten (noch keine zweite Kritikrunde).

## Infrastruktur-Runde für die Klasse-8-Generatoren (29.09.2026)

- `form: "combined"`: Bruch-Koeffizienten zählen als eine Zahl, auch vorn mit Minus (−2/3xy) und hinten (2x/3, 2uv²/9); nur ungekürzte Brüche (6a:2) gelten als nicht zusammengefasst. Klasse-7-Blöcke (Kap. 2/7) unverändert grün.
- `form: "factored"` bei reiner Summe: „Schreib den Term noch als Produkt: Klammere einen gemeinsamen Faktor aus.“
- `solset.lineForm`: Musterlösung mit m = 0 oder b = 0 wird eingetragen und erkannt.
- `solset.accept`: frei wählbare Lösungen (Zahlen oder Paare), jede muss die Bedingung in x bzw. x und y erfüllen, alle verschieden (`lm.bedingung`, `lm.doppelt`).
- Graph ziehen: senkrechte Gerade `answer: { x: k }` (`gerade.senkrecht`, `gerade.senkrecht-stelle`).
- Formel-Gruppen werden schon in `generateTask` vereinheitlicht (stabiles Aufgabenobjekt für Fingerabdruck und Namenssperre); die Tasten betreffen nur die Felder der Gruppe.
- Term-Feld mit Großbuchstaben (a ≠ A): Parser, Tasten, Anzeige, Selbsttest. Alle Term-/Gleichungsfelder eines Schritts ohne eigene `vars` bekommen dieselben Variablen-Tasten (höchstens 4).
- `scripts/dump-tasks.ts` zeigt Baum, Vierfeldertafel, Lösungsmenge und Einheitskreis lesbar.
- Grenze: Die Gleichungsprüfung erkennt nur Umformungen, bei denen (links − rechts) ein konstantes Vielfaches bleibt; „A = a · b“ und „b = A : a“ gelten deshalb (noch) nicht als gleichwertig.

## Infrastruktur-Runde 3 (Kritik Klasse 8, 29.09.2026)

- Selbsttest: verschlucktes `\;` in TeX (`;\Rightarrow`, `, ;`, `;` vor Abstands-/Pfeilbefehl) ist ein Fehler (`mathCheck.ts`, `SWALLOWED_SPACE`).
- Term-Feld: Ziffer hinter Buchstabe („x2“) → Anmerkung „Meinst du x²? Nutze ² bzw. xⁿ …“ (`term.hochzahl`); Klammern um ein einzelnes Glied („(−4u²)“) sind keine echte Klammer.
- `factored`: Dezimal-/Bruchzahlen in der Klammer bei ganzzahliger Musterlösung → Anmerkung; neue Form `binomial-square` ((a + b)(a + b) → „schreib es als Quadrat“).
- Wiederholungssperre: `contentKey()` (ohne Funktionsnamen, fiktive Namen, Reihenfolge von Auswahl-Optionen) nur in BlockSession/MixSession; `taskKey` unverändert (13 800 Aufgaben aus Kl. 5–7 geprüft).
- Graph ziehen (Gerade): `gerade.kehrwert`, `gerade.vertauscht`; Ausgleichsgerade `ausgleich.hoehe` (zu hoch/zu tief) und `ausgleich.steigung` (zu steil/zu flach).
- Einfügen: „f: y = …“, implizite Form „ax + by = c“, Punkte „A = (2.5, 3)“ bzw. „(2,5 | 3)“ (Rollen x/y).
- Tabelle `copy: true`: Knopf „Daten kopieren“ (GeoGebra-Liste mit Dezimalpunkt).
- „Lösung zeigen“ bei Toleranzfeldern: nach der Toleranz gerundet (1,666667 ±0,05 → 1,67).
- Zahlfeld: „3/4“ → Anmerkung „Gib die Zahl als Dezimalzahl ein.“ (`zahl.bruch`).
- Bedingter Schritt `Step.showIf { step, gap?, equals }` (nur nach bestimmter Auswahl; sonst übersprungen, zählt als erledigt), Player und Pausenstand berücksichtigt; Selbsttest prüft die Bedingung. Demo „Bedingter Schritt“.
- Generator-Helfer `src/content/blocks/util-common.ts`: `correctCount`, `multiChoice` (zufällige Zahl richtiger Karten), `quota` (richtig/falsch in Fehler-Blöcken).
- `dump-tasks`: Körperart, Seitenbeschriftungen (`sideLabels`) und Maße (`labels`) von Figuren.

**Später (nur gelistet):** Fehlerstelle antippen, verbundene Lücken in beliebiger Reihenfolge, Pfeildiagramm, Zuordnen in Gruppen, Rechenbaum, Lücken in Figuren (`labelGaps`), Zahlendreieck, Zufallsgenerator, Tabellen als Zuordnen-Kärtchen.

## Infrastruktur-Runde 4 (Kritik Klasse 9/10, 29.09.2026)

- Bugfix bedingter Schritt: Nach „Lösung zeigen“ (Schritt nicht geschafft) entscheidet die Musterlösung über `showIf`, nicht die falsche Wahl (`conditionInputs` in `steps.ts`, auch beim Verbuchen des letzten Schritts und nach dem Fortsetzen einer Pause).
- Selbsttest-Stilregeln (`src/content/lint.selftest.ts`, Hinweise je Block): TeX-Rohtext außerhalb $…$, „−6²“ ohne Klammer, Bindestrich statt Minus, richtige Option > 80 % an derselben Stelle, Richtig-Quote in Fehler-Blöcken außerhalb 30–55 %, Antwort steht schon in der Aufgabe. Fehler: ein Fehlerwert, der als richtig gilt.
- Rundungsfelder: Fehlerwerte werden vor der Zwischenrundungs-Toleranz geprüft (auch gerundet auf dieselbe Stelle); Meldungen nutzen `roundLabel`.
- Formel-Gruppen: `rootsum` (☐√☐ + ☐√☐ in beliebiger Reihenfolge, Anmerkung bei nicht vereinfacht/zusammengefasst), `rootfrac` (☐√☐/☐ nach Wert, Anmerkung „kürzen“), Faktor 1 bei „Lösung zeigen“ leer, unverändert abgeschriebene Wurzel → Fehler `wurzel.unveraendert`.
- Lösungsmenge `elements: "root" | "frac"` (L = {−☐√☐; ☐√☐}, ±3/4), Vergleich nach Wert, Formhinweise.
- Term-/Gleichungsfeld: √ (Taste mit `roots: true`), „½ ⅓ ⅔ ¼ ¾“ werden gelesen.
- `dump-tasks --svg <ordner>`: SVG-Export der Zeichnungen per SSR (mit eingebetteten Styles).
- Nachtrag: Fehlerwerte (auch Anmerkungen) werden bei Rundungsfeldern vor „zu grob/zu genau/abgeschnitten“ geprüft; „zu grob“ nur, wenn die Eingabe genau die auf die getippte Stellenzahl gerundete Lösung ist. Bruch „−3/−4“ → „Minus durch Minus ist Plus“ (`bruch.minus-minus`). Wurzel-Gruppe: Vereinfachen nur mit `simplify` (dann √72 unverändert = Anmerkung `wurzel.unveraendert`); ohne `simplify` ist jeder wertgleiche exakte Wert wie √50 richtig.

## Nachtrag Infra-Runde 5 (29.09.)
- Zahlfeld: „0.098“, „3.5“ = Dezimalzahl (richtig mit Hinweis „Im Deutschen schreibt man ein Komma.“); nur echte Tausendergruppen (1.000, 12.500) als Tausender.
- Fehlerwerte (`mistakes`): greifen auch als Rundung/Abschneidung auf die getippte Stellenzahl (0–3; ganze Zahlen höchstens 1 % daneben), nie wenn dieselbe Rundung die Lösung ergibt; `near: <abs>` für eigene Toleranz. In der Rundungstoleranz (`roundSlack`) nur Anmerkung. Zu grob gerundete Lösung (2,8 → „3“) → „Runde auf …“ statt Fehlerwert (außer Anmerkungs-Fehlerwerte).
- Rundung: „Stimmt fast – runde auf …“ nur, wenn die Eingabe eine genauere Rundung/Abschneidung des echten Werts ist (12,549 → 12,55/12,549/12,54, nicht 12,58).
- Bruchgruppe: `unsigned: true` (keine Minus-Taste, nur positive Lösung), `texts: { kehrwert, vorzeichen, kuerzen, ganzzahlig, "minus-nenner", "minus-minus", "nenner-null" }`. Reihenfolge: wertgleich (z. B. „kürze noch“) → gezielte Feld-Fehlerwerte → Gruppentexte.
- Kurven: `fitTo: { points, maxWorse?, measure? }` – richtig, wenn die Abweichung zu den Messpunkten höchstens `maxWorse` (Standard 0,05 · y-Spanne) über der besten Rasterlage liegt; sonst Meldungen wie bisher.
- Sitzung: kein Inhalt (contentKey: ohne Namen inkl. Genitiv, f/g/h, Optionsreihenfolge) zweimal in einer Sitzung, solange es andere gibt (`drawFresh`); taskKey unverändert.
- Figuren: immer für 560 px angelegt und als Ganzes verkleinert (Schrift : Figur wie bei 560 px); Schrift nie unter 13 px – darunter waagerecht scrollbar. Interaktive Figuren und Bildkarten: Anlage für die Breite mit 13-px-Schrift, kein Scrollen. Zeichenfläche wächst um überstehende Beschriftungen. Seitenlabels nach außen über den Umlaufsinn (auch L-Formen). Namen freier Punkte weichen Linien, Winkeln und anderen Beschriftungen aus.
- Für Generatoren: `figureLabelBoxes(node)`, `figureLabelCollisions(node)`, `figureLint(node, width)` aus `src/ui/content/figureLayout.ts` (React-frei; auch aus drawings.tsx re-exportiert). Selbsttest-Warnungen „Figur: …“ (Überdeckung, Beschriftung auf Linie, abgeschnitten, Schrägbild entartet) bei 560 und 340 px, Bildkarten bei 240/150 px.
- Scrollbare Figuren (Handy): Verlaufs-Schatten an der Seite, an der noch etwas kommt, und ein kleiner Pfeil rechts, der nach dem ersten Scrollen verschwindet (FigScroller in drawings.tsx, CSS in formats.css). Selbsttest-Zusammenfassung: „Figuren-Hinweise: n (in m Übungen: …)“, auch bei 0.
- Schrittanzeige: Aufgaben mit bedingten Schritten (showIf) zeigen „Schritt k“ ohne Gesamtzahl, übersprungene Schritte werden nicht mitgezählt. Lint: „Schrittzahl verrät die Antwort von Schritt 1“ / „Schrittzahl variiert innerhalb einer Stufe ohne showIf“ (nur innerhalb einer Stufe).
- Bruchfeld mit Pflicht-Ganzem und optionalem Zähler/Nenner (Lösung natürliche Zahl): „6/6“ statt 1, „0/45“ statt 0 → Anmerkung `bruch.ganze-zahl`.
- Beschriftungen weichen beim Zeichnen aus (Winkel im Winkelraum, Seiten/Strecken/Geraden entlang ihrer Linie, Punkte rundum, Generator-Texte mit kleinen Stupsern); nur Darstellung, taskKey unberührt.
- Figuren-Lint zusätzlich: „Beschriftung näher an fremder Linie“ (Zuordnung mehrdeutig; Strecken, Seiten, Winkel) und „Schrägbild entartet … (< 6°)“ auch für Schrägbilder aus Einzelstrecken (gestrichelte Kanten). Das Ausweichen beim Zeichnen wählt den besten Ort (Überdeckung ≫ Linie ≫ Zuordnung).
