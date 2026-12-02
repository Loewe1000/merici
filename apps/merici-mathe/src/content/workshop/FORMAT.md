# Aufgaben-Werkstatt: Format einer Übung (Vorlage)

Eine Werkstatt-Übung ist **eine JSON-Vorlage**. Die App liest sie zur Laufzeit, es gibt keinen Neubau und kein Programmieren. Die Vorlage legt zwei Dinge fest:

1. **Zufallswerte** (`vars`, `where`): Welche Zahlen, Namen oder Sachkontexte werden gezogen?
2. **Die Aufgabe** (`task`) im selben Aufgabenformat wie alle eingebauten Übungen (`src/content/types.ts`: `Task`, `Step`, `Content`, Lücken). In Texten und Werten stehen Platzhalter `{{ausdruck}}`.

Die Prüfung der Eingaben, die Tipps, die Fehlerkarten und der Lösungsweg funktionieren genauso wie bei den eingebauten Übungen.

## Gerüst

```json
{
  "format": 1,
  "title": "Prozentwerte im Alltag berechnen",
  "description": "Aus Grundwert und Prozentsatz den Prozentwert berechnen.",
  "vars": {
    "ding": "pick(\"Fahrrad\", \"Rucksack\", \"Kopfhörer\")",
    "G": "level == 1 ? randint(2, 9) * 100 : randint(12, 60) * 10",
    "p": "level == 1 ? pick(10, 20, 25, 50) : pick(5, 15, 30, 40, 75)",
    "W": "G * p / 100"
  },
  "where": ["isint(W * 100)"],
  "levels": {
    "1": { "label": "einfache Prozentsätze, glatte Preise" },
    "2": { "label": "Prozentsätze wie 15 % oder 75 %" }
  },
  "task": {
    "intro": [{ "t": "text", "parts": ["Ein {{ding}} kostet {{G}} €. Im Angebot gibt es {{p}} % Rabatt."] }],
    "steps": [{
      "instruction": "Wie viel Euro sparst du?",
      "content": [{ "t": "text", "parts": ["Ersparnis: ", { "gap": "number", "answer": "{{W}}", "unit": "€", "money": true,
        "mistakes": [{ "$if": "p != 50", "value": "{{G - W}}", "message": "Das ist der neue Preis – gefragt ist die Ersparnis." }] }] }],
      "hint": "Rechne erst 1 % von {{G}} € aus: {{G}} € : 100.",
      "explanation": "{{p}} % von {{G}} € = {{G}} € · {{p}} : 100 = {{W}} €",
      "worked": [
        { "title": "1 %", "text": "1 % von {{G}} € sind {{fmt(G/100)}} €." },
        { "title": "{{p}} %", "text": "{{p}} % sind {{p}}-mal so viel: {{W}} €." }
      ]
    }]
  }
}
```

| Feld | Bedeutung |
|---|---|
| `format` | immer `1` |
| `title` | Titel als Handlung („Brüche auf einen Nenner bringen“) |
| `description` | ein Satz: was geübt wird |
| `vars` | Variablen **in Reihenfolge**: Name → Ausdruck. Spätere dürfen frühere benutzen. `level` (1, 2, 3) ist schon gesetzt. |
| `where` | Bedingungen, die wahr oder falsch ergeben (`a != b`, `isint(W)`). Ist eine falsch, werden alle Zufallswerte neu gezogen, bis zu 500-mal. Leere Bedingungen zählen nicht. |
| `levels` | Stufen `"1"`, `"2"`, `"3"`, lückenlos. Je Stufe: `label` (Beschreibung, Text; fehlt er, gibt es einen Hinweis), eigene `vars`/`where`, optional eigene `task`. Eine Stufen-Variable mit dem Namen einer gemeinsamen **ersetzt** diese an ihrer Stelle, sodass alle späteren Variablen mit dem neuen Wert rechnen. |
| `task` | die Aufgabe für alle Stufen: `intro` (Situation, ohne Lücken) und `steps` |
| `tools` | Hilfsmittel je Stufe (steht auf der obersten Ebene, nicht in der Stufe): `{"2": "wtr", "3": "cas"}`. Ohne Angabe gilt „ohne Hilfsmittel“. |
| `notation` | Schreibweise der Formeln: `"tex"` oder `"typst"`. Fehlt das Feld, gilt `"tex"`; neue Übungen im Editor bekommen die Schreibweise aus dem Profil der Autor:in (Vorgabe Typst) |

## Platzhalter `{{…}}`

- **Ein ganzer Wert** `"answer": "{{a*b}}"` wird zur **Zahl** (oder zur Liste bzw. zum Wahrheitswert). So entstehen Antworten, Achsen, Optionslisten.
- **In einem Text** `"Ein Heft kostet {{p}} €"` wird die Zahl deutsch geschrieben: Komma, echtes Minus (−), ab 5 Stellen mit schmalem Abstand. In Formel-Feldern (`tex`, `math`) und zwischen `$…$` erscheint die Zahl automatisch als TeX mit `{,}`.
- **Ein einzelner Platzhalter in einem Textfeld** (`instruction`, `hint`, `explanation`, Textteile, Optionen …) bleibt Text: `"explanation": "{{W}}"` ergibt „80“.
- Rechenrauschen wird geglättet (0,1 + 0,2 = 0,3). Ganze Zahlen bleiben exakt, auch große (63 734 · 1 000 003).

## Ausdrücke

Zahlen, Texte in `"…"` oder `'…'`, Listen `[1, 2, 3]` mit `liste[0]`, die Rechenzeichen `+ − * / % ^` (auch `·`), die Vergleiche `== != < <= > >=`, die Verknüpfungen `&& || !` (auch `und oder nicht`) und die Bedingung `a ? b : c`. `+` hängt Texte aneinander. `pi` und `e` sind Konstanten.

- **Kommazahlen schreibt man in Ausdrücken mit Punkt** (`1.5`), denn das Komma trennt die Angaben in Klammern.
- **Das Malzeichen ist Pflicht**: `2 * a`, nicht `2a`.

Die App meldet beides verständlich.
- **Jede Funktion nimmt genau so viele Werte, wie in der Tabelle steht** (`sqrt(x)` einen, `root(x, n)` zwei, `round(x)`/`round(x, d)` einen oder zwei). Überzählige Werte meldet die App, statt sie zu ignorieren: `sqrt(2,5)` ist keine Kommazahl, sondern zwei Werte – Kommazahlen mit Punkt schreiben (`sqrt(2.5)`). Auch `round(2,567)` und `fmt(2,5)` mit zwei festen Zahlen werden gemeldet.

| Funktion | Wirkung |
|---|---|
| `randint(a, b)` / `randint(a, b, s)` | ganze Zufallszahl a…b, bzw. in Schritten s (`randint(0.5, 5, 0.5)`) |
| `pick(x, y, z)` / `pick(liste)` | eins zufällig |
| `shuffle(liste)`, `sample(liste, k)`, `chance(p)` | mischen, k verschiedene, Münzwurf |
| `round(x, d)`, `floor`, `ceil`, `trunc`, `abs`, `sign`, `mod(a, b)` | kaufmännisch runden (−2,5 → −3), abrunden usw.; `mod` hat das Vorzeichen des Teilers (bei positivem Teiler ≥ 0) |
| `sqrt`, `root(x, n)`, `exp`, `ln`, `log(x, b)` | Wurzeln, Logarithmen; nicht definierte Werte (√−1, ln 0) sind ein Fehler |
| `sin`, `cos`, `tan`, `asin`, `acos`, `atan` | in **Grad** |
| `min`, `max`, `sum`, `ggT`, `kgV` (auch `gcd`, `lcm`) | von Zahlen oder einer Liste |
| `kuerze(a, b)` | gekürzter Bruch als Liste `[Zähler, Nenner]`, Nenner positiv |
| `poly([2, -3, 1])`, `poly(liste, "t")`, `polytex(…)` | Term aus Koeffizienten (höchste Potenz zuerst): „2x² − 3x + 1“; 1 und 0 entfallen; `polytex` für Formeln |
| `random(a, b)` | Kommazahl zwischen a und b (selten nötig, lieber `randint` mit Schritt) |
| `map2(liste, d)` | jede Zahl der Liste plus d |
| `name("f")` | fiktiver Name aus der Namensliste der App (`"f"`, `"m"`, `"u"` = egal, `"adult-f"`, `"adult-m"`, `"surname"`). **Namen immer so wählen**, nur dann greift die Namenssperre (Namen von Kindern der Klasse werden ersetzt). |
| `isint(x)`, `teilt(a, b)`, `isprime(n)`, `distinct(liste)` | Tests für `where` |
| `range(a, b)` (a bis einschließlich b, höchstens 1001 Zahlen), `len`, `contains` (auch in Texten), `indexOf`, `sort`, `reverse`, `slice(liste, von, bis)` | Listen |
| `fmt(x)`, `fmt(x, 2)`, `fix(x, 2)` | Zahl als Text (gerundet, bzw. immer 2 Stellen: 3,50) |
| `tex(x)`, `frac(a, b)`, `signed(x)` | Zahl als TeX, Bruch `\frac{a}{b}`, Vorzeichen (+3 / −3) |
| `join(liste, ", ")`, `str`, `num`, `upper`, `lower` | Text-Hilfen |

Grammatik („der/die/das“) löst man mit Listen von Listen: `"ding": "pick([\"Das Fahrrad\", \"kostet\"], [\"Die Schuhe\", \"kosten\"])"` und im Text `{{ding[0]}} {{ding[1]}}`.

**Variablennamen:** Buchstaben, Ziffern und `_`, vorn ein Buchstabe oder `_`.

Nicht erlaubt sind:
- `level`, `pi`, `e`
- Funktionsnamen (`max`, `round` …)
- `true`, `false`, `wahr`, `falsch`
- `und`, `oder`, `nicht`, `and`, `or`, `not`

Das gilt auch für `as` bei `$each`. `i` ist als Variablenname möglich, wird aber in `$each` von der Nummer `i` überdeckt (außer mit `as: "i"`) – der Prüflauf warnt davor; besser anders nennen.

**Vergleiche nicht verketten:** statt `0 < q < 10` schreibt man `0 < q && q < 10`.

**`$` in Texten** begrenzt eine Formel. Geld schreibt man mit „€“.

**Prüfmeldungen:** Schrittnummern in den Meldungen sind die Nummern der Vorlage (wie im Editor), auch wenn ein Schritt per `$if` wegfällt. Scheitert das Ziehen der Zufallswerte (z. B. Division durch 0 in einer Variable) in mindestens 5 % der Ziehungen, warnt der Prüflauf: die App wiederholt dann still. Besser den Bereich ändern (`randint(1, 5)`) oder die Rechnung im Ausdruck absichern (`a == 0 ? 0 : 12/a`); `where` hilft dabei nicht, denn es wird erst nach dem Ziehen **aller** Variablen ausgewertet (teilt eine andere Variable durch `a`, scheitert sie schon vorher). Gezählt werden alle Ziehungen samt Wiederholungen; bei wenigen Proben (kleines `seeds`) zieht der Prüflauf bis 60 Mal zusätzlich, damit auch seltene Ausfälle als Quote sichtbar werden. Ebenso warnt er statisch, wenn durch eine Variable geteilt wird, deren Bereich die 0 enthält – nicht, wenn im selben Ausdruck ein Schutz steht (`a == 0 ? … : …`, `a != 0 ? … : …`), und bei Stufen nur, wenn in einer Stufe, in der die Variable gilt, die 0 möglich ist (überschreibt jede Stufe die Variable mit einem Bereich ohne 0, gibt es keine Warnung). Zu einer Variable mit eigenem Fehler (z. B. Selbstbezug `a: "a*2"`) kommt keine zusätzliche Ziehungswarnung. Heuristische Prüfungen (Sortierrichtung aus dem Text, Preise, Wörter in Formeln, Doppelvorzeichen, Hinweise auf verratene Lösungen, Typst-Wörter in TeX) *warnen* nur. Fehler (rot) sind nur: Formel lässt sich nicht setzen, Antwort falsch oder unmöglich, Aufbau verletzt, Ausdruck nicht auswertbar. Gleichartige Meldungen stehen einmal mit „(in N Proben)“. Zusätzlich warnt der Prüflauf vor `$if`-Zweigen, die in allen Proben gleich ausfallen, vor Variablen, die nirgends vorkommen, und vor Hochzahlen/Indizes mit mehreren Zeichen ohne Klammer (`x^{{n}}` wird bei n = 13 zu x¹3: `^{{{n}}}` schreiben).

**Grenzen:** Eine Aufgabe darf nur begrenzt rechnen (gezählt in Rechenschritten, unabhängig von der Rechnerlast; nur der ganze Prüflauf hat zusätzlich eine Zeit-Notbremse von 25 s – dann „Zeitüberschreitung, bitte nochmal testen“). Gilt eine der Grenzen nicht, meldet die App „Die Vorlage ist zu aufwendig“ bzw. „zu lang“.

| Grenze | Höchstwert |
|---|---|
| Listen | 2000 Einträge |
| ein Text | 20 000 Zeichen |
| eine ganze Aufgabe | 300 KB |
| Zahlen | 15 Stellen (ganze Zahlen bis rund 9 Billiarden) |
| Rechenaufwand | begrenzte Zahl von Rechenschritten und rund eine Viertelsekunde je Aufgabe |

## Formeln: TeX oder Typst

Formeln kann man in **TeX** oder in **Typst** schreiben. Die Schreibweise gilt für die ganze Vorlage: `"notation": "typst"`; fehlt das Feld, gilt TeX.

- Neue Übungen beginnen in der Werkstatt in Typst. Die Vorgabe lässt sich im Profil ändern.
- Im Editor kann man eine Vorlage umschalten. Dann werden alle Formeln umgewandelt.
- In TeX gehören Wörter in `\text{…}` (`\text{waagerechte Strecke}`); sonst setzt der Formelsatz sie als Produkt einzelner Buchstaben, und der Prüflauf warnt.
- Geldbeträge hat 0 oder 2 Nachkommastellen (`2,50 €`); der Prüflauf warnt vor `2,5 €` (in der Vorlage `fix(p, 2)`).
- Steht in einer TeX-Vorlage Typst-Schreibweise (`frac(…)`, `sqrt(…)`) oder umgekehrt, meldet der Prüflauf das.

| | TeX | Typst |
|---|---|---|
| Bruch | `\frac{3}{4}` | `frac(3, 4)` oder `3/4` |
| Wurzel, Potenz | `\sqrt{x}`, `x^{2}` | `sqrt(x)`, `x^2` |
| Mal, kleiner gleich | `\cdot`, `\le` | `dot`, `<=` |
| Vektor | `\vec{AB}` | `arrow(A B)` |
| Lücke | `\slot{0}` | `slot(0)` |
| Kommazahl | `1{,}5` | `1,5` |

Formeln stehen an diesen Stellen:

- in Formel-Knoten (`tex`)
- in Lösungsweg-Zeilen (`math`)
- in `fullWay.math`
- zwischen `$…$` in allen Texten

Intern wird alles nach TeX umgewandelt.

Was in Typst zu beachten ist:

- **Betrag und Norm** schreibt man `abs(x - 3)` und `norm(v)`.
- **Mehrere Buchstaben als Produkt** brauchen ein Leerzeichen: `x y`, `A B`. Ein Wort wie `xy` hält Typst für einen Befehl, und die App meldet das.
- **Komma zwischen zwei Ziffern ohne Leerzeichen** ist ein Dezimalkomma (`1,5`). Mit Leerzeichen trennt es (`(1, 2)`, `{1, 2, 3}`).
- **In Funktionen** wie `frac(…)`, `binom(…)`, `root(…)`, `sqrt(…)`, `cases(…)`, `vec(…)` und `mat(…)` trennt das Komma immer die Angaben. `frac(1,2)` ist also ein halb. Kommazahlen schreibt man dort mit Punkt: `frac(1.5, 2)`.
- **Ableitungen** schreibt man wie gewohnt: `f'(x)`, `f''(x)`.
- **Text in Formeln** steht in Anführungszeichen (`20 "%"`, `"Preis in €"`). Sonderzeichen wie `%` sind dort erlaubt.
- **Wörter im Index oder Exponenten** stehen in Anführungszeichen: `T_"max"`, `x_"min"`.
- **Klammern wachsen mit:** Typst vergrößert Klammern um Brüche, Summen, Wurzeln und große Operatoren von selbst (auch `f(1/2)`, `sin(1/2)`, `[a/b]`, `{a/b}`, `(A mid B)`). Beim Umwandeln nach TeX setzt die App dafür `\left…\right`. Klammern ohne solchen Inhalt (`(a + b)`) bleiben einfach.
- **Index und Klammer:** `P_A(B)` liest Typst als P mit Index A(B). Schreibe `P_A (B)` oder `P_(A)(B)`; der Prüflauf warnt.
- **Halboffene Intervalle** `(0, 1]`, `(a, b]`, `x in (1/2, 1]`, `(-oo, 1/2]` setzt echtes Typst als Zeichen; die App behandelt sie automatisch wie `lr((0, 1])` (Klammern wachsen bei Brüchen mit). Eine einzelne Klammer `(`, `)` oder `[` ohne Gegenstück geht ebenfalls (der Prüflauf warnt).
- **Trennstrich:** In Typst schreibt man `mid(|)` (`{ x mid(|) x > 0 }`, `P(A mid(|) B)`); die App setzt es als `\mid`. Ein nacktes `mid` setzt die App ebenfalls als Trennstrich (App-Eigenheit): echtes Typst druckt dann das Wort „mid“, deshalb warnt der Prüflauf. Ein einzelner Strich in der Klammer eines Punktes oder einer Funktion (`A(3 | -2)`, `P(A | B)`) wird wie `\mid` gesetzt, das Minus danach ist ein Vorzeichen – wie TeX `A(3 \mid -2)`.
- **`bar(x)`** ist in echtem Typst ein Betrag `|x|` (nicht der Strich über x); die App setzt es genauso und warnt. Für den Strich über x: `overline(x)`.
- **`a^b^c` und `a_b_c`** sind in Typst gültig und bedeuten `a^(b^c)` bzw. `a_(b_c)`; die App setzt sie so. (`a^b_c` bleibt Hoch- und Tiefstellung.)
- **Dezimalpunkt:** `36.9` in Typst setzt die App als Dezimalkomma 36,9 (App-Eigenheit; echtes Typst druckt den Punkt). In Funktionsklammern (`sqrt(1.21)`, `frac(1.5, 2)`) schreibt man ohnehin mit Punkt.
- **`x_max`, `x_min`, `T_(max)`** sind erlaubt (Typst kennt max/min als Operatoren, ebenso `lcm`, `gcd`, `sin` …). Andere Wörter im Index gehören in Anführungszeichen: `T_"ab"`.
- **TeX-Namen ohne Backslash** (`leq`, `cdot`, `infty`, `to`, `cup` …) kennt Typst nicht – der Prüflauf warnt und nennt das Typst-Gegenstück (`<=`, `dot`, `oo`, `->`, `union`). Ebenso mehrere Angaben bei `abs`, `norm`, `floor`, `overline`.
- **Akzente:** `arrow(A B)`, `hat(A B C)` sind über mehreren Zeichen breit (TeX `\overrightarrow`, `\widehat`), über einem Zeichen schmal (`\vec`, `\hat`).
- **Einheiten hinter Zahlen:** `9 " cm"` und `9 thin "cm"` werden beide zu `9\,\text{cm}` (genau ein schmaler Abstand, wie in der TeX-Fassung). Empfehlung: `9 thin "cm"` – ohne Leerzeichen im Text.
- **Gültige Typst-Namen, die die App nicht setzen kann** (`compose`, `permille`, `xor`, `slash`, `eq.triple`, `angle.right`, `circle`, `rect`, `parallelogram` …): die App meldet „gültig in Typst, die App kann es nicht setzen“; nimm `op("…")` oder das Zeichen (∘, ‰ …). Namen mit Endung, die die App nicht kennt, werden nie still falsch gesetzt (früher „×.o“, „△.stroked“), sondern ebenso gemeldet.
- **Mit festem Gegenstück gesetzt:** `times.o` (⊗), `plus.o` (⊕), `minus.o` (⊖), `dot.o` (⊙), `ast.o`, `triangle` bzw. `triangle.stroked` (△), `triangle.filled` (▲), `square.stroked`/`square.small` (□), `square.filled` (■), `diamond.stroked`, `lozenge.stroked`/`.filled`, `percent` (%), `tilde`/`bar` ohne Klammer (∼, |). `times.circle`, `plus.circle` und `hbar` setzt die App, echtes Typst kennt sie nicht (dort `times.o`, `plus.o`, `planck.reduce`) – nur ein Hinweis im Prüflauf.
- TeX-Schriftbefehle wie `\textrm`, `\textnormal`, `\bm`, `\phantom`, `\boxed`, `\Large`, `\enspace` gibt es in Typst nicht: die Vorlage bleibt beim Umschalten in TeX.
- **Typst-Befehle mit `#`** (`#let`, `#sym.alpha`) gibt es hier nicht; ebenso keine eigenen TeX-Befehle (`\newcommand`, `\def`, `\let`) – die Formel ausschreiben.
- `\dfrac`, `\tfrac` und `x^23` (in TeX x²·3) werden beim Umschalten nicht verfälscht: `\dfrac`/`\tfrac` gibt es in Typst nicht (Vorlage bleibt TeX), `x^23` wird zu `x^2 3`.
- **Umschalten von TeX nach Typst** macht für jede Formel die Gegenprobe. Würde sich eine Formel dabei verändern (z. B. `\sim`, `\iff`, `216^{1/3}`), bleibt die Vorlage in TeX, und die App nennt die Formel.
- **Gegenereignis im Index** schreibt man `P_(overline(A))(B)`.

Was nur in TeX geht:

- Die Sonderbefehle `\mk`, `\cmd`, `\err` und `\lbl` sowie `\stackrel`, `\overset`, `\underset`, `\tag`, `\color`, `\textcolor` und Komma vor einem Befehl (`0{,}\overline{3}`) gibt es nur in TeX.
- Eine Vorlage mit solchen Formeln lässt sich nicht nach Typst umschalten. Die App sagt das und ändert nichts.

Antworten von Term- und Gleichungsfeldern (`answer`) sind keine Formeln. Sie stehen in der Tipp-Schreibweise der App: `"3x + 2"`, `"x² - 4"`, `"2(x+1)"`.

## Bedingte und wiederholte Teile

- `"$if": "ausdruck"` an einem Objekt: Ist der Ausdruck falsch, fällt das Objekt weg. Das geht für einen Schritt, einen Inhaltsknoten oder einen Fehlerhinweis.
- Ein Listenelement `{ "$each": "range(1, n)", "as": "k", "do": { … } }` wird für jedes Element wiederholt. Im `do` stehen `k` (das Element) und `i` (die Nummer ab 0, außer das Element heißt selbst `i`). Das eignet sich für Tabellenzeilen und mehrere gleichartige Felder.
  - **Tabellenzeilen** wiederholt man mit `"rows": [{ "$each": "xs", "as": "x", "do": [["{{x}}"], [{"gap": "number", "answer": "{{x*x}}"}]] }]`. Das `do` ist dabei die ganze Zeile.
  - **Verschachteln:** Ein `$each` direkt als `do` eines anderen reiht alle Elemente hintereinander. Für eine Zeile je Element schreibt man das innere `$each` **in die Liste** der Zeile: `"do": [{ "$each": …, "do": … }]`.
  - **Erlaubte Schlüssel** neben `$each` sind nur `as`, `do` und `$if`. Ein Tippfehler wie `dot` wird gemeldet.
- `"$shuffle": true` an einer Auswahl (`gap: "select"`), an Ankreuzen (`choice`), Sortieren (`sort`) oder Zuordnen (`match`) mischt die Reihenfolge bei jeder Aufgabe neu. Antworten und Fehlerhinweise werden mitgeführt, und Sortier-Kärtchen liegen nie schon richtig. **Für Ankreuzen, Sortieren und Zuordnen fast immer einschalten**, sonst steht die richtige Option immer an derselben Stelle. Für Auswahlen wie `<, >, =` ist eine feste Reihenfolge sinnvoll.
- Schlüssel, die mit `//` beginnen, sind Kommentare und werden ignoriert (auch in `vars`).

## Die Aufgabe (Kurzreferenz)

Ein **Schritt** (`steps[]`) hat diese Felder:

- `instruction`: Arbeitsauftrag.
- `content`: Darstellungen mit Lücken.
- `hint`: Tipp, verrät die Lösung nicht.
- `hintRetry`: zweiter Tipp nach dem ersten Fehlversuch, ein Schritt konkreter als `hint`, verrät die Lösung nicht.
- `explanation`: kurzer Lösungsweg.

Optional kommen dazu:

- `worked`: ausführlicher Lösungsweg mit Zeilen `{title, text, calc?, math?, show?}` (`show`: eine Darstellung ohne Lücken).
- `hintShow`: Bild zum Tipp, ohne Lücken.
- `fullWay`: eine durchgehende Gesamtlösung über mehrere Schritte, z. B. die ganze Umformungskette, mit `{ "math": "…", "steps": 3, "title": "…" }`.

Ein Schritt braucht mindestens eine Lücke. **`intro`** ist die Situation über allen Schritten und hat keine Lücken.

Die häufigsten Inhalte (`content[]`):

| Knoten | Beispiel |
|---|---|
| Text mit Lücken | `{ "t": "text", "parts": ["3 m = ", {"gap": "number", "answer": 300}, " cm"] }` |
| Auswahl im Text | `{"gap": "select", "options": ["<", ">", "="], "answer": 1}` (Index der richtigen Option) |
| Term / Gleichung | `{"gap": "term", "answer": "3x + 2"}`, `{"gap": "equation", "answer": "2x + 3 = 11", "form": "model"}` |
| Bruch im Text | `{"frac": {"num": {"gap": "number", "answer": 3}, "den": {"gap": "number", "answer": 4}, "reduce": "remark"}}` |
| Formel mit Lücken | `{ "t": "math", "tex": "\\frac{{{a}}}{{{b}}} = \\slot{0}", "slots": [{"gap": "number", "answer": "{{a/b}}", "decimal": true}] }` |
| Tabelle | `{ "t": "table", "head": [["x"], ["y"]], "rows": [[["1"], [{"gap": "number", "answer": 3}]]] }` (jede Zelle ist eine Liste wie `parts`) |
| Ankreuzen | `{ "t": "choice", "options": ["…", "…"], "answer": [0], "multiple": false }` (`answer` = Indizes der richtigen Optionen) |
| Sortieren | `{ "t": "sort", "items": ["7", "3", "5"], "answer": [1, 2, 0], "direction": "aufsteigend" }` (`answer` = Indizes in Zielreihenfolge) |
| Zuordnen | `{ "t": "match", "left": ["½", "¼"], "right": ["25 %", "50 %"], "answer": [1, 0] }` (`answer[i]` = Index in `right`) |
| Abbildung | `{ "t": "image", "src": "/api/workshop/images/<id>", "alt": "Beschreibung", "caption": "…" }` (Bilder aus der Werkstatt); optional `"width": 360` (px), `"align": "center"` bzw. `"right"` (Standard links), `"frame": false` (ohne Rahmen und Grund – für freigestellte Bilder mit transparentem Hintergrund) |

| Umformungskette | `{ "t": "eqchain", "start": "3x + 4 = 19", "input": "op" }` (`input`: `"choose"` = Knöpfe, `"op"` = Befehl tippen, `"line"` = Befehl und Zeile tippen; Startgleichung als Anzeige-Text mit deutschem Komma) |

Alle weiteren Knoten stehen mit Feldbeschreibung in `src/content/types.ts`: Zahlenstrahl, Säulen, Koordinatensystem, Figur, Baumdiagramm, Vierfeldertafel, Rechenkette und andere. Die KI im Werkstatt-Chat schlägt sie dort nach.

**Schriftliches Rechnen** (`column` Stellenschreibweise, `lattice` Gittermethode): In der Werkstatt ist das ein Lückentext. Jede Ziffer ist eine Zahlenlücke in genau einem Kästchen, ein Komma steht in einer eigenen Spalte (bei allen Zeilen untereinander). Notizfelder (`"free": true`, nie geprüft, optional mit `"sample"` = Musterwert für „Lösung zeigen“) eignen sich für freiwillige Überträge. Die Felder des Aufbau-Gitters der eingebauten Blöcke (`build`, `follow`, `step`, `note`, `quotient`, `grow`, `stamp`, `strikeBy`, `stampBy`: Zeilen erscheinen erst durch die Eingabe, Folgefehler zählen nur als Anmerkung) beschreibt `docs/INHALTSTYPEN.md`, Abschnitt „Schriftlich rechnen zum Selbermachen“. Ein eigener Werkstatt-Baustein „Schriftlich rechnen“ (Rechenart und Zahlen) ist noch offen.

**Zahlenlücke** (`gap: "number"`), wichtige Felder:

- `answer` (Zahl)
- `decimal` (Komma-Taste)
- `signed` (Minus-Taste)
- `money`
- `unit` (Einheit hinter dem Feld)
- `round` (auf Stellen runden)
- `tolerance`
- `mistakes`: typische Fehler `{value, message, why?, rule?, next?}`. Die Rückmeldung steht direkt am Feld und verrät die Lösung nicht.
- **Regel für Kommazahlen:** Die Antwort darf höchstens 6 *gültige* Nachkommastellen haben; Nullen direkt hinter dem Komma zählen nicht (0,000045 hat 2). Mehr (1/3 = 0,333…) braucht `round` (ganze Zahl 0 bis 10, z. B. `2` für Hundertstel) oder eine erlaubte Abweichung, sonst meldet der Prüflauf einen Fehler. Antworten unter 0,000001 gehen nicht (so tippt sie kein Kind): in eine passende Einheit umrechnen.
- **Große und kleine Zahlen:** Ganze Zahlen bis 15 Stellen erscheinen exakt (10^14 = 100 000 000 000 000), Winziges als Dezimalzahl (0,0000001), in Text und Formel gleich. Darüber meldet die App, dass die Zahl zu groß zum exakten Rechnen ist.
- `signed(0)` ergibt `0` (ohne Vorzeichen). Wer „x + 0“ vermeiden will, nimmt `poly(…)`/`polytex([1, -c])` oder eine Bedingung (`$if`). Der Prüflauf warnt, wenn `{{signed(…)}}` direkt hinter einem Buchstaben oder einer Zahl steht und in einer Probe `0` ergibt (dort stünde „x 0“).
- **Vorzeichen-Fallen** erkennt der Prüflauf in allen Texten und Formeln (ASCII-Minus „-“ und echtes Minus „−“): Doppelvorzeichen („3 - -2“, „+ −2“, „· −2“) und eine negative Zahl direkt vor einer Hochzahl („-3^2“ wird als −(3²) gelesen). Dann `({{a}})^2` bzw. `\left({{a}}\right)^2` schreiben oder `signed(…)` verwenden.
- Zahlen in `\text{…}` bzw. Typst-Text `"…"` bekommen das echte Minus „−“.
- **Zahlenlisten in Typst:** `1,2,3`, `(1,2,3)`, `A(1,2,3)`, `1,234,567` sind Aufzählungen (die Kommas trennen); ein einzelnes Komma zwischen Ziffern (`1,5`, `f(1,5)`) ist ein Dezimalkomma. Tausendergruppen mit Leerzeichen schreiben (`1 234 567`).
- **Rundreise TeX ⇄ Typst:** `\ ` (Leerzeichen) bleibt erhalten (Typst: `med`), `\left|…\right|` ⇄ `lr(|…|)`, `\|v\|` ⇄ `norm(v)` (zurück als `\left\| v \right\|`), `|x|` ohne Leerzeichen innen. `\ggT` kennt der Formelsatz nicht: `\operatorname{ggT}` bzw. in Typst `op("ggT")(…)`.
- Variablen heißen nicht `e` (Eulersche Zahl, reserviert); steht `e` in einem Ausdruck, ohne dass die Euler-Zahl gemeint ist, weist der Prüflauf darauf hin. Variablen dürfen auch feste Zahlen sein (`"a": 5`), aber keine Wahrheitswerte ohne Anführungszeichen.
- Zufallszahlen mit Vorzeichen im Text („+ {{t}}“ mit negativem t ergäbe „+ −2“) schreibt man mit `signed(t)` oder baut den Term mit `poly(…)`; der Prüflauf weist darauf hin.

**Typische Fehler bei anderen Feldarten:** Statt `value` nennen sie, woran der Fehler zu erkennen ist:

| Feldart | Schlüssel | Beispiel |
|---|---|---|
| Auswahl und Ankreuzen | `option` | Nummer der falschen Option, ab 0 |
| Termfeld | `term` | `"3x + 2x"` |
| Gleichungsfeld | `equation` | |
| Intervallfeld | `interval` | |
| Sortieren | `order` | ganze falsche Reihenfolge |
| Zuordnen | `left` und `right` | falsche Paarung |

`message` ist immer Pflicht.

**Formel-Tipp:** In TeX ist `{` ein Klammerzeichen. Ein Platzhalter in einer TeX-Gruppe braucht deshalb drei Klammern: `\\frac{{{a}}}{{{b}}}`. Lesbarer ist `{{frac(a, b)}}`.

## Regeln für gute Aufgaben

Kurzfassung von docs/AUFGABEN-REGELN.md. Diese Regeln stammen aus den Rückmeldungen der Lehrkräfte und gelten für alle neuen Übungen.

**Schritte**

- So rechnen wie im Heft: Ein Schritt ist eine Zeile, die man auch ins Heft schreiben würde. Der erste Schritt ist der natürliche Einstieg und nicht schon das halbe Ergebnis.
- Gleichartiges kommt in **einen** Schritt, zum Beispiel alle drei Vektoren, dann alle drei Beträge. Es gibt keine künstlichen Zwischenschritte.
- Eine Probe ist vollständig: beide Seiten bestimmen, vergleichen, Aussage treffen.
- Die App rechnet nichts vor, was das Kind selbst ausrechnen soll.

**Eingaben**

- Eingaben verraten nie die Lösung: keine Wertanzeige an Schiebern oder Säulen, keine passende Anzahl von Feldern als Hinweis.
- Brüche als Bruch eingeben, nicht als getrennte Felder „Zähler“ und „Nenner“ nebeneinander.
- Zuordnen und Sortieren: Antworten immer mischen (`$shuffle`).

**Notation**

- Formeln als Formel (`t: "math"` oder `$…$` im Text), nicht als Klartext mit `^` oder `/`.
- Text bleibt Text: keine Sätze in Formeln.
- Echtes Minus (−), deutsches Komma, Einheiten in jeder Rechenzeile des Lösungswegs.
- In der analytischen Geometrie gilt die Vektorschreibweise (AB⃗ = b⃗ − a⃗), keine Koordinatendifferenzen einzeln.

**Lösungswege, Tipps und Rückmeldungen**

- Der Lösungsweg erklärt das **Warum**, nicht nur das Was. Jede Zeile hat einen Titel und einen kurzen Satz.
- Tipps sind Denkanstöße („Rechne erst 1 % aus“) und keine halbe Lösung.
- Die Rückmeldung zu einem typischen Fehler ist knapp, steht direkt am Feld, nennt den Denkfehler und nicht die Lösung. Sie darf die richtige Antwort nie treffen.
- Fachlich stimmig, auch bei Sonderfällen der Zufallswerte (mit `$if` abfangen).

**Zahlen, Kontexte, Hilfsmittel**

- Sachkontexte sind realistisch, und die Zahlen passen dazu (Preise mit Cent, keine 3,7 Kinder).
- Was ohne Rechner gedacht ist, geht ohne Rechner auf (glatte Zahlen). Sonst `tools` auf `"wtr"` setzen.
- Namen nur über `name()`.
- Keine Aufgaben aus Schulbüchern übernehmen, keine Buchnamen nennen.

**Vielfalt**

- Mindestens 5 verschiedene Aufgaben je Stufe sind Pflicht, sonst blockiert der Prüflauf.
- Ab 20 ist es für eine Übungsrunde gut, besser sind 60 und mehr.

## Prüflauf

„Testen“ (Editor, MCP `werkstatt_testen`, KI-Chat) erzeugt je Stufe 40 Aufgaben und prüft sie mit denselben Regeln wie den Selbsttest der eingebauten Übungen, hier im strengen Modus. Danach kommen 120 weitere Aufgaben mit neuen Zufallswerten für die Vielfalt.

Ein **Fehler** blockiert das Einreichen und Freigeben:

- Die Musterlösung wird nicht als richtig erkannt.
- Ein Platzhalter bleibt übrig, oder ein Wert ist „NaN“.
- Ein Feldname ist unbekannt (Tippfehler wie `untt` statt `unit`), oder eine Darstellung ist unbekannt.
- Ein Feld steht in der Situation, oder ein Schritt hat kein Feld.
- Eine negative Antwort hat kein `signed: true`.
- Ein Fehlerhinweis trifft die richtige Antwort (Zahl, Auswahl, Ankreuzen, Term, Gleichung, Intervall).
- Eine Formel lässt sich nicht setzen. `\class` oder `\data` in einer Formel sind ebenfalls ein Fehler.
- Ein Bild stammt nicht aus der Werkstatt oder hat keine Bildbeschreibung.
- Eine Stufe hat **weniger als 5 verschiedene Aufgaben**, oder die Vorlage ist zu aufwendig.

Ein **Hinweis** blockiert nicht:

- Ein Tipp oder eine Rückmeldung nennt vielleicht die Lösung. Das kann auch Zufall sein, die Zahl steht dann zum Beispiel als Teiler da.
- Eine Stufe hat unter 20 verschiedene Aufgaben.
- Stilregeln aus dem Selbsttest sind verletzt.

## Aufbau der Unterobjekte (statische Prüfung)

Vor dem Probelauf prüft der Prüflauf den fest geschriebenen Aufbau mit Editor-Begriffen, damit ein Absturz nie die erste Rückmeldung ist: Figur-Elemente (`k` muss eine bekannte Art sein, „unbekanntes Figur-Element „segmnt“ (meintest du „segment“?)“; Punkte als `[x, y]`; Radius größer als 0), Punkte, Vielecke, Linienzüge und Kreise des Koordinatensystems (`"at": 3` statt `[x, y]` ist ein Fehler), Äste von Baumdiagrammen (`label`), Tabellenzeilen und -zellen (Listen), Zahlenstrahl (`line.start/end/step/labelEvery`), Boxplot-Achse (`axis.min/max/step`), Säulen (gleich viele `labels` und `values`). Platzhalter (`"{{…}}"`) und `$if`/`$each`-Knoten werden dabei übersprungen. Zusätzlich gilt die Grundform jedes Feldes (Liste, Text, Zahl …).

Bewusst **keine** Meldung: „Tipp nennt vielleicht die Lösung“ bei einstelligen Zahlen (zu viele Zufallstreffer). Zwei typische Fehler mit demselben Fehlerwert werden mit Nummern und Feld gemeldet („Zwei typische Fehler (1 und 2) haben denselben Fehlerwert (value: 3)“). Die Server-Prüfung läuft mit 40 Proben; weniger (etwa 6) stammen aus eigenen Testskripten (`seeds`).

### Harte Grenzen für Maße (Runde 14)

Der Prüflauf prüft die fertig eingesetzten Darstellungen (je Probe, auch wenn der Wert aus einem Platzhalter kommt) und meldet als **Fehler** – die Vorschau würde sonst hängen:

- Zahlenstrahl (auch `scale2`), Säulen, Histogramm, Boxplot: Schrittweite größer als 0 und höchstens **200 Markierungen** ((Ende − Anfang) / Schrittweite).
- Kästchenpapier (`grid`): höchstens **40 × 40** Kästchen; Figur: höchstens **80 × 80**.
- Koordinatensystem: `xStep`/`yStep` größer als 0, höchstens **40 Kästchen je Achse**.
- Tabellen: höchstens **200 Zeilen** und **2 000 Zellen** (Zeilen samt Kopf × Spalten). Figur: höchstens **300 Elemente**. Koordinatensystem: höchstens **300** Punkte, Linien und Beschriftungen zusammen (mehr zeichnet die Seite nicht mehr flüssig; 3000 Zeilen oder 5000 Beschriftungen hätten den Prüflauf lahmgelegt).

Für die Vorschau: `renderLimitsProblem(node)` in `limits.ts` liefert die Meldung für EINE Darstellung (oder `null`), `taskLimitProblems(task)` für eine ganze Aufgabe.

### Weitere Prüfungen (Runde 14, alle nur Hinweise, soweit nicht anders genannt)

- **Vierfeldertafel**: stimmen Zeilen- und Spaltensummen (nur wo alle beteiligten Zellen feste Zahlen sind)? Leere Zeilen, Spalten oder Köpfe.
- **Tabelle**: leere Zeilen und leere Kopfzellen (die erste Kopfzelle, das Eckfeld, darf leer sein). Eine Tabelle **ohne** `head` ist bewusst erlaubt.
- **Baumdiagramm**: Wahrscheinlichkeiten der Äste eines Knotens (alle Zahlen oder Brüche von 0 bis 1, kein `more`) sollen 1 ergeben; Rundung bis 0,01 Abweichung (0,33 + 0,33 + 0,33) ist erlaubt.
- **Koordinatensystem**: Punkte, Vielecke und Linienzüge außerhalb des Bereichs werden nicht gezeichnet. **Säulen** höher als `max` und **Kreise** mit Radius ≤ 0 (auch aus Platzhaltern) sind Fehler.
- **Formfehler beim Speichern:** Speichern (PUT) lehnt eine Vorlage mit falscher Grundform mit 400 ab: Pflicht-Textfelder (`instruction`, `hint`, `explanation`, `fn`, `tex` …) als Zahl oder Objekt, Listen (`steps`, `content`, `slots`, `children`, `worked` …) als Text, `null` in Listen oder als Wert, Schritte oder Äste, die keine Objekte sind. Inhaltliche Mängel (fehlende Antworten usw.) bleiben speicherbar – ebenso Fehler, die erst die Bedeutung betreffen (unbekanntes `t` oder `gap`, `mistakes` als Objekt, Variable als feste Zahl, `$if` als Zahl, Tabellenzeilen mit `null`); sie meldet der Prüflauf als Fehler, und die Übung lässt sich so nicht freigeben. Eine schon gespeicherte kaputte Fassung öffnet der Editor trotzdem; oben steht „Diese Fassung hat Formfehler – im JSON-Reiter beheben“, Vorschau, visueller Editor und Prüfbericht sitzen in eigenen Fehlergrenzen.
- **Lösung im Aufgabentext:** Steht die richtige Antwort eines Zahlenfelds (ab 10 oder mit Nachkommastellen) in der Situation, in Text oder Formel des Schritts, warnt der Prüflauf („Aufgabentext nennt vielleicht die Lösung …“); ebenso Text-Lösungen von Term/Gleichung.
- **Typst:** Formeltext in Variablen (`"x^2 + 1"` in einer Variable, die in `$…$` steht) wird nicht umgewandelt – in TeX schreiben oder die Formel im Text setzen. Das Gradzeichen heißt in Typst `degree` (die App setzt auch `circ`, echtes Typst nicht). `vec(…)`, `mat(…)`, `cases(…)` dürfen im Fließtext zwischen `$…$` stehen. Geschweifte Klammern `{ }` gehen nicht innerhalb von `{{…}}`, auch nicht in Text in Anführungszeichen.
- **y-Richtung:** In einer **Figur** zählt y nach **unten** (Rasterkoordinaten wie auf Kästchenpapier, Ursprung oben links); im **Koordinatensystem** (`coord`) zählt y nach **oben** wie in der Mathematik. Beim Übertragen von Punkten zwischen beiden y umkehren.
- `content` bzw. `intro` als Liste von Texten (`["x"]`) ist ein Fehler im Prüflauf (wird gespeichert, lässt sich nicht freigeben): Einträge sind Darstellungen.
- Typst: eine nicht geschlossene Funktionsklammer (`frac(1, 2`), eine ungerade Zahl von `"` und Formeln über 2 000 Zeichen sind Fehler; eine offene Klammer ohne Funktion (`(a + 1`) nur eine Warnung. Text in Anführungszeichen mit Leerraum davor/danach bekommt Abstände (`x "für" y`); Einheiten hinter Zahlen (`5 "cm"`) genau einen schmalen Abstand.
- Ein `$` innerhalb eines Platzhalters (`{{c ? 'a $x$' : ''}}`) ist ein Fehler: Formeln gehören außerhalb von `{{…}}`.
- `signed(…)` hinter einem Buchstaben warnt (bei Wert 0) nur innerhalb von Formeln, nicht im Fließtext.
- Schutz gegen Division durch 0 erkennt auch `b != 0 && 12 / b > 2` und `b == 0 || 12 / b > 2`.
