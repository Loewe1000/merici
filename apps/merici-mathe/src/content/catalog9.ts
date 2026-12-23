// AUTOMATISCH ERZEUGT aus docs/KATALOG-KLASSE-9.md – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.
// Nur Struktur, Titel und eigene Kurzbeschreibungen.
import type { Book } from "./types";

export const klasse9: Book = {
  "id": "klasse-9",
  "title": "Mathematik Klasse 9",
  "grade": 9,
  "chapters": [
    {
      "id": "k9-kapitel-1",
      "number": "1",
      "title": "Quadratwurzeln",
      "sections": [
        {
          "id": "k9-1-1-quadrieren-und-wurzelziehen",
          "number": "1.1",
          "title": "Quadrieren und Wurzelziehen",
          "blocks": [
            {
              "id": "wurzel-quadrieren",
              "title": "Zahlen quadrieren",
              "description": "Quadrate natürlicher Zahlen, Dezimalzahlen, Brüche und negativer Zahlen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "1² bis 20²",
                "2": "Dezimalzahlen (0,3², 1,2², 0,02²) und negative Zahlen ((−7)²)",
                "3": "Brüche ((3/5)²), Stolperstelle −4² gegen (−4)², Kommastellen bei 0,04²"
              },
              "typeHint": "Zahleingabe bzw. Bruchfeld im Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "wurzel-kopf",
              "title": "Quadratwurzeln im Kopf ziehen",
              "description": "Wurzeln aus Quadratzahlen, passenden Dezimalzahlen und Brüchen angeben.",
              "coverage": "new",
              "levels": {
                "1": "√1 bis √400",
                "2": "√0,49, √1,44, √0,0016",
                "3": "√(49/121), √(2¼), √0,0009; Stolperstelle √0,4 ≠ 0,2 erkennen"
              },
              "typeHint": "Formel-Baustein „√☐ = ☐“ mit Zahl- bzw. Bruchfeld",
              "digital": "gut"
            },
            {
              "id": "wurzel-zwischen",
              "title": "Wurzeln zwischen natürlichen Zahlen einordnen",
              "description": "Zu √a die beiden benachbarten natürlichen Zahlen bzw. Zehntel angeben.",
              "coverage": "new",
              "levels": {
                "1": "a bis 100",
                "2": "a bis 500",
                "3": "auf Zehntel eingrenzen (4,4 < √20 < 4,5) bzw. √0,5 zwischen zwei Zehnteln"
              },
              "typeHint": "Formel-Baustein „☐ < √a < ☐“",
              "digital": "gut"
            },
            {
              "id": "wurzel-ordnen",
              "title": "Wurzeln der Größe nach ordnen und einzeichnen",
              "description": "Wurzeln, Brüche und Dezimalzahlen vergleichen, sortieren und grob auf der Zahlengeraden markieren.",
              "coverage": "new",
              "levels": {
                "1": "nur Wurzeln (√10, √30, √3)",
                "2": "Wurzeln und Dezimalzahlen gemischt (√8 und 2,9)",
                "3": "Punkt für √20 und √0,5 setzen, Terme wie 2√3 gegen 3√2"
              },
              "typeHint": "Sortieren bzw. Punkt auf der Zahlengeraden setzen (ohne Wertanzeige, Toleranz 0,1)",
              "digital": "gut"
            },
            {
              "id": "wurzel-definiert",
              "title": "Entscheiden, ob eine Wurzel definiert ist",
              "description": "Erkennen, dass unter der Wurzel keine negative Zahl stehen darf, und Bedingungen für Terme mit Variable angeben.",
              "coverage": "new",
              "levels": {
                "1": "√(−9), √0, √16",
                "2": "√((−3)²), −√9, √(−(−4))",
                "3": "Zahl x angeben, für die √(x − 2) definiert ist, bzw. kleinste zulässige Zahl"
              },
              "typeHint": "Auswahl (definiert / nicht definiert) bzw. Zahlfeld mit Bedingung (Prüfung durch Einsetzen)",
              "digital": "gut"
            },
            {
              "id": "wurzel-umkehr",
              "title": "Quadrieren und Wurzelziehen als Umkehrung nutzen",
              "description": "Ausdrücke wie (√7)², √(5²) und √((−5)²) berechnen.",
              "coverage": "new",
              "levels": {
                "1": "(√a)²",
                "2": "√(a²) mit positiven Zahlen, Ketten (√(√16))",
                "3": "√((−a)²) = |a|, Stolperstelle „√(x²) = x gilt immer“"
              },
              "typeHint": "Zahleingabe, Richtig/Falsch je Gleichung",
              "digital": "gut"
            },
            {
              "id": "wurzel-seitenlaenge",
              "title": "Seitenlängen aus Flächeninhalten bestimmen",
              "description": "Aus dem Flächeninhalt eines Quadrats die Seitenlänge berechnen, auch mit Einheitenwechsel.",
              "coverage": "new",
              "levels": {
                "1": "A = 49 cm²",
                "2": "A = 2,25 m², 0,36 dm² → Seitenlänge in cm",
                "3": "Quadrat mit doppeltem Flächeninhalt, Ergebnis auf mm runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-1-2-quadratische-gleichungen-der-form-x-a",
          "number": "1.2",
          "title": "Quadratische Gleichungen der Form x² = a",
          "blocks": [
            {
              "id": "qgl-rein-loesen",
              "title": "x² = a lösen",
              "description": "Die Lösungsmenge von x² = a angeben.",
              "coverage": "new",
              "levels": {
                "1": "a Quadratzahl",
                "2": "a = 0, a negativ, a Dezimalzahl oder Bruch (x² = 0,25)",
                "3": "a keine Quadratzahl, Lösungen gerundet (Taschenrechner erlaubt) bzw. exakt als ±√a"
              },
              "typeHint": "Lösungsmengen-Feld mit zwei Zahlfeldern (Reihenfolge egal) bzw. Auswahl „keine Lösung“",
              "digital": "gut"
            },
            {
              "id": "qgl-rein-umformen",
              "title": "Gleichungen auf die Form x² = a bringen",
              "description": "Zuerst isolieren, dann Wurzel ziehen (3x² − 12 = 0, x² + 5 = 30).",
              "coverage": "new",
              "levels": {
                "1": "x² + b = c",
                "2": "a · x² = c und a · x² + b = c",
                "3": "x² auf beiden Seiten (5x² − 7 = 2x² + 20), Brüche (x²/4 − 1 = 8)"
              },
              "typeHint": "Umformungskette im Formel-Baustein, Ergebnis im Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "qgl-rein-anzahl",
              "title": "Anzahl der Lösungen ohne Rechnen bestimmen",
              "description": "Aus der Form entscheiden: keine, eine oder zwei Lösungen.",
              "coverage": "new",
              "levels": {
                "1": "x² = 9, x² = −4, x² = 0",
                "2": "nach Umformen (2x² + 8 = 0)",
                "3": "Zahl c angeben, sodass x² = c − 3 zwei Lösungen hat (Prüfung durch Einsetzen)"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "qgl-rein-fehler",
              "title": "Fehler beim Lösen finden",
              "description": "Vorgerechnete Lösungen prüfen: nur die positive Lösung, Wurzel aus negativer Zahl, √(x² + 9) = x + 3.",
              "coverage": "new",
              "levels": {
                "1": "negative Lösung vergessen",
                "2": "„x² = −16 hat die Lösung −4“",
                "3": "Wurzel gliedweise gezogen"
              },
              "typeHint": "fehlerhafte Zeile antippen, richtige Lösungsmenge eintragen",
              "digital": "gut"
            },
            {
              "id": "qgl-rein-sachaufgabe",
              "title": "Sachaufgaben mit x² = a lösen",
              "description": "Seitenlängen, Radien (A = π · r²) oder Fallzeiten (s = 5 · t²) berechnen und die negative Lösung verwerfen.",
              "coverage": "new",
              "levels": {
                "1": "Quadrat aus Flächeninhalt",
                "2": "Fallzeit aus s = 5 · t²",
                "3": "Radius eines Kreises aus dem Flächeninhalt, runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Zahleingabe mit Einheit, Auswahl „negative Lösung sinnvoll?“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-1-3-rechnen-mit-quadratwurzeln",
          "number": "1.3",
          "title": "Rechnen mit Quadratwurzeln",
          "blocks": [
            {
              "id": "wurzel-produkt",
              "title": "Produkte und Quotienten von Wurzeln berechnen",
              "description": "Zwei Wurzeln zu einer zusammenfassen, sodass eine glatte Zahl entsteht (√2 · √32).",
              "coverage": "new",
              "levels": {
                "1": "Produkt ergibt Quadratzahl",
                "2": "Quotienten (√75 : √3), Dezimalzahlen (√0,2 · √320)",
                "3": "drei Faktoren und Brüche (√(1/3) · √48)"
              },
              "typeHint": "Formel-Baustein „√☐ = ☐“ als Zwischenschritt, dann Ergebnis",
              "digital": "gut"
            },
            {
              "id": "wurzel-trennen",
              "title": "Wurzeln aus Produkten und Brüchen trennen",
              "description": "√(16 · 25) oder √(9/16) über die Einzelwurzeln berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Produkt zweier Quadratzahlen",
                "2": "Brüche",
                "3": "große Zahlen erst zerlegen (√1225 = √(25 · 49))"
              },
              "typeHint": "Formel-Baustein mit Lücken",
              "digital": "gut"
            },
            {
              "id": "wurzel-summe-regel",
              "title": "Prüfen, welche Wurzelregeln gelten",
              "description": "Gleichungen wie √9 + √16 = √25 oder √(4 · 9) = √4 · √9 als wahr oder falsch einstufen.",
              "coverage": "new",
              "levels": {
                "1": "Zahlenbeispiele",
                "2": "Produkt- und Summenregeln gemischt",
                "3": "Aussagen mit Variablen (√(a² + b²) = a + b), Gegenbeispiel wählen"
              },
              "typeHint": "Richtig/Falsch je Gleichung, bei falsch Gegenbeispiel aus Auswahl",
              "digital": "gut"
            },
            {
              "id": "wurzel-teilweise",
              "title": "Teilweise die Wurzel ziehen",
              "description": "Einen Quadratfaktor aus dem Radikanden herausziehen (√12 = 2√3) und umgekehrt einen Faktor in die Wurzel ziehen (3√2 = √18).",
              "coverage": "new",
              "levels": {
                "1": "Quadratfaktor 4 oder 9",
                "2": "größter Quadratfaktor 16, 25, 36 (Stolperstelle √72 = 2√18), gemischt mit Faktor in die Wurzel ziehen (3√2 = √18; Stolperstellen √6, √11)",
                "3": "Variablen (√(12a) = 2√(3a) für a ≥ 0), Brüche (√(3/49))"
              },
              "typeHint": "Koeffizientenfelder „☐√☐“, Radikand muss quadratfrei sein (sonst Hinweis „Zieh noch weiter heraus“); Faktor in die Wurzel ziehen mit Feld „√☐“",
              "digital": "gut"
            },
            {
              "id": "wurzel-zusammenfassen",
              "title": "Gleichartige Wurzeln zusammenfassen",
              "description": "Vielfache derselben Wurzel addieren und subtrahieren, auch nach teilweisem Wurzelziehen.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Radikanden (4√2 + 7√2)",
                "2": "erst teilweise Wurzel ziehen (√5 + √20)",
                "3": "zwei verschiedene Wurzeln gemischt (√8 + √27 − √2 + √12)"
              },
              "typeHint": "Koeffizientenfelder „☐√☐“ bzw. „☐√2 + ☐√3“",
              "digital": "gut"
            },
            {
              "id": "wurzel-ausmultiplizieren",
              "title": "Klammern mit Wurzeln ausmultiplizieren",
              "description": "Distributivgesetz und binomische Formeln bei Wurzeltermen anwenden.",
              "coverage": "new",
              "levels": {
                "1": "√2 · (√8 + 3)",
                "2": "zwei Klammern ((√3 + 1)(√3 + 2))",
                "3": "binomische Formeln ((√5 − √2)(√5 + √2), (2 + √3)²)"
              },
              "typeHint": "Koeffizientenfelder „☐ + ☐√☐“",
              "digital": "gut"
            },
            {
              "id": "wurzel-rechengesetz-begruenden",
              "title": "Ein Wurzelgesetz begründen",
              "description": "Die Schritte der Begründung von √a · √b = √(a · b) in die richtige Reihenfolge bringen.",
              "coverage": "new",
              "levels": {
                "1": "3 Schritte",
                "2": "4 Schritte mit Begründungskärtchen",
                "3": "Quotientenregel, falscher Schritt muss aussortiert werden"
              },
              "typeHint": "Sortieren (Formelkärtchen), ein Kärtchen gehört nicht dazu",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-streifzug-werte-von-wurzeln-bestimmen",
          "number": "",
          "title": "Streifzug: Werte von Wurzeln bestimmen",
          "blocks": [
            {
              "id": "wurzel-intervall",
              "title": "Wurzeln durch Intervallschachtelung eingrenzen",
              "description": "Stufe für Stufe untere und obere Grenze bestimmen und durch Quadrieren prüfen.",
              "coverage": "new",
              "levels": {
                "1": "erste Stufe mit ganzen Zahlen",
                "2": "bis auf Zehntel",
                "3": "bis auf Hundertstel, √a auf zwei Nachkommastellen angeben (Taschenrechner erlaubt)"
              },
              "typeHint": "Tabelle (untere Grenze | Quadrat | obere Grenze | Quadrat) mit Lücken",
              "digital": "gut"
            },
            {
              "id": "wurzel-naeherung-beurteilen",
              "title": "Näherungswerte beurteilen",
              "description": "Aussagen wie „1,414² = 2“ oder „Die Intervallschachtelung endet irgendwann“ prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Quadrat eines gerundeten Werts nachrechnen",
                "2": "Taschenrechneranzeige deuten",
                "3": "Aussagen über das Ende der Schachtelung"
              },
              "typeHint": "Richtig/Falsch mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "wurzel-heron",
              "title": "Wurzeln mit dem Heron-Verfahren annähern",
              "description": "Ein Rechteck mit dem Flächeninhalt a schrittweise einem Quadrat annähern: neue Seite = Mittelwert der beiden Seiten.",
              "coverage": "extra",
              "levels": {
                "1": "ein Schritt von einem gegebenen Rechteck aus",
                "2": "drei Schritte (Taschenrechner erlaubt)",
                "3": "Startwert wählen, Zahl der nötigen Schritte für drei Nachkommastellen angeben"
              },
              "typeHint": "Tabelle (Seite x | Seite a : x | Mittelwert) mit Lücken",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k9-1-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-wurzel-gitter",
              "title": "Schräge Quadrate auf dem Gitter",
              "description": "Zahlenpaare (a | b) finden, bei denen ein schräges Gitterquadrat genau n Kästchen groß wird, und begründen, welche Flächen möglich sind.",
              "coverage": "new",
              "levels": {
                "1": "ein Paar mit a < b, Fläche bis 150",
                "2": "zwei Paare, Fläche bis 400, Mehrfachauswahl möglicher Flächen",
                "3": "drei Paare, Fläche bis 1000, Begründung, warum es kein Gitterquadrat mit Fläche 3, 6 oder 7 gibt"
              },
              "typeHint": "Lösungsmengen-Feld mit Bedingung (a² + b² = n, alle Paare verschieden), Mehrfachauswahl, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-wurzel-quadratzahl",
              "title": "Kann das eine Quadratzahl sein?",
              "description": "Aus sechs Zahlen alle auswählen, die Quadratzahlen sein können, ohne Taschenrechner, und die Endziffernregel begründen.",
              "coverage": "new",
              "levels": {
                "1": "dreistellige Zahlen",
                "2": "vierstellige Zahlen",
                "3": "Zahlen mit Endnullen (gerade oder ungerade Anzahl)"
              },
              "typeHint": "Mehrfachauswahl, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-wurzel-summe",
              "title": "Wurzelsumme",
              "description": "Zahlenpaare (a | b) mit √a + √b = n finden und entdecken, dass nur Quadratzahlen möglich sind.",
              "coverage": "new",
              "levels": {
                "1": "Summe 4 bis 7, zwei Paare, Mehrfachauswahl der möglichen a",
                "2": "Summe 6 bis 8, drei Paare, dazu das Paar finden, das nicht passt",
                "3": "Summe 8 bis 12, vier Paare, dazu das Paar finden, das nicht passt"
              },
              "typeHint": "Lösungsmengen-Feld mit Bedingung, Mehrfachauswahl, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-wurzel-zwischen",
              "title": "Wurzel-Zwischenstopp",
              "description": "Zahlen x nennen, deren Wurzel zwischen zwei Grenzen liegt, auch ganz eng und mit Nachkommastellen.",
              "coverage": "new",
              "levels": {
                "1": "drei Zahlen zwischen zwei Quadratzahlen, dazu die Anzahl",
                "2": "zusätzlich eine ganze Zahl mit Zehntelgrenzen",
                "3": "Dezimalzahlen mit Zehntel- und Hundertstelgrenzen (Taschenrechner erlaubt)"
              },
              "typeHint": "Zahlenlücken mit Bedingung (x liegt zwischen den quadrierten Grenzen, alle verschieden)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-wurzel-quadrat",
              "title": "Wann gilt √(x²) = x?",
              "description": "√(x²) für negative x berechnen, den Gültigkeitsbereich bestimmen und den passenden Ausdruck mit Betrag wählen.",
              "coverage": "new",
              "levels": {
                "1": "√(x²), Werte auswählen",
                "2": "√((x − k)²)",
                "3": "√(x² + 2kx + k²)"
              },
              "typeHint": "Zahlenlücke mit Minus-Taste, Mehrfachauswahl, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-wurzel-zielschuss",
              "title": "Spiel: Wurzel-Zielschuss",
              "description": "Eine Wurzel oder ein Term mit Wurzel wird genannt. Setze ihn ohne Taschenrechner auf den Zahlenstrahl, indem du mit Quadratzahlen einschachtelst. Die App zeigt, wie nah du warst.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Stelle auf dem Zahlenstrahl antippen, ab Stufe 2 mit Zoom), allein gegen die App",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-wurzel-domino",
              "title": "Spiel: Wurzel-Domino",
              "description": "Lege Wurzelterme und ihre Werte zu einer Kette (√49 und 7, √50 und 5√2). Ab Stufe 2 schließt sie sich zum Ring. Steine, die fast passen, zeigen typische Fehler wie √(a + b) = √a + √b.",
              "coverage": "new",
              "levels": {
                "1": "Kette aus 6 Steinen, Wurzeln aus Quadratzahlen, Dezimalzahlen und Brüchen, 1 Stein, der fast passt",
                "2": "Kreis aus 8 Steinen, Produkte und Quotienten (√2 · √8), 2 Steine, die fast passen",
                "3": "Kreis aus 10 Steinen, Teilwurzeln und Summen (√50, 3√2 + 2√2), 3 Steine, die fast passen"
              },
              "typeHint": "Spiel (Steine im Vorrat antippen, Kette legen), allein",
              "digital": "gut",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ]
    },
    {
      "id": "k9-kapitel-2",
      "number": "2",
      "title": "Satzgruppe des Pythagoras",
      "sections": [
        {
          "id": "k9-2-1-satz-des-pythagoras",
          "number": "2.1",
          "title": "Satz des Pythagoras",
          "blocks": [
            {
              "id": "pyth-seiten-benennen",
              "title": "Hypotenuse und Katheten erkennen",
              "description": "In Dreiecken in verschiedener Lage die Hypotenuse (gegenüber dem rechten Winkel) und die Katheten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "rechter Winkel bei C, Standardlage",
                "2": "gedrehte Dreiecke, rechter Winkel bei A oder B",
                "3": "andere Buchstaben (Dreieck RST), Teildreieck in einer größeren Figur"
              },
              "typeHint": "Figur mit Seitenbeschriftungen, Auswahl je Seite (Hypotenuse / Kathete)",
              "digital": "gut"
            },
            {
              "id": "pyth-gleichung-aufstellen",
              "title": "Den Satz für eine Figur notieren",
              "description": "Zu einem beschrifteten rechtwinkligen Dreieck die passende Gleichung aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "γ = 90°",
                "2": "α oder β = 90°",
                "3": "Figur mit zwei rechtwinkligen Teildreiecken, beide Gleichungen"
              },
              "typeHint": "Formel-Baustein „☐² + ☐² = ☐²“ mit Auswahl der Seitennamen",
              "digital": "gut"
            },
            {
              "id": "pyth-quadrate-flaeche",
              "title": "Flächeninhalte der Seitenquadrate bestimmen",
              "description": "Aus zwei gegebenen Quadraten über den Seiten den Flächeninhalt des dritten angeben.",
              "coverage": "new",
              "levels": {
                "1": "Hypotenusenquadrat gesucht",
                "2": "Kathetenquadrat gesucht",
                "3": "mehrstufige Figur (Pythagoras-Baum)"
              },
              "typeHint": "Figur mit Quadraten, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "pyth-hypotenuse",
              "title": "Die Hypotenuse berechnen",
              "description": "Aus beiden Katheten die Hypotenuse berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Zahlentripel (3, 4, 5; 6, 8, 10)",
                "2": "Dezimalzahlen, runden (Taschenrechner erlaubt)",
                "3": "gemischte Einheiten, exakte Angabe als ☐√☐"
              },
              "typeHint": "Zahleingabe mit Einheit, leicht mit Zwischenschritt „c² = ☐“",
              "digital": "gut"
            },
            {
              "id": "pyth-kathete",
              "title": "Eine Kathete berechnen",
              "description": "Aus Hypotenuse und einer Kathete die andere Kathete berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Zahlentripel (5, 12, 13)",
                "2": "runden (Taschenrechner erlaubt)",
                "3": "Hypotenuse nicht c genannt, Stolperstelle „Quadrate einfach addiert“"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "pyth-beweis-ordnen",
              "title": "Einen Beweis des Satzes nachvollziehen",
              "description": "Die Schritte eines Ergänzungsbeweises (großes Quadrat aus vier Dreiecken und innerem Quadrat) ordnen bzw. Lücken füllen.",
              "coverage": "new",
              "levels": {
                "1": "Flächeninhalt eines Teildreiecks angeben",
                "2": "Schritte ordnen",
                "3": "Umformung bis a² + b² = c² mit Lücken"
              },
              "typeHint": "Sortieren bzw. Formel-Baustein „(a + b)² = c² + 4 · ☐“",
              "digital": "gut"
            },
            {
              "id": "pyth-abstand-punkte",
              "title": "Abstände von Punkten im Koordinatensystem berechnen",
              "description": "Aus den Koordinatendifferenzen zweier Punkte deren Abstand bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Differenzen 3 und 4, Hilfsdreieck eingezeichnet",
                "2": "beliebige Punkte im 1. Quadranten",
                "3": "vier Quadranten, Umfang eines Dreiecks (Taschenrechner erlaubt)"
              },
              "typeHint": "Koordinatensystem, Zahleingabe (exakt bzw. gerundet)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-2-2-laengen-berechnen-in-figuren-und-koerpern",
          "number": "2.2",
          "title": "Längen berechnen in Figuren und Körpern",
          "blocks": [
            {
              "id": "pyth-teildreieck-finden",
              "title": "Das passende rechtwinklige Teildreieck finden",
              "description": "In Trapez, Raute, Drachen oder Quader das Dreieck wählen, in dem die gesuchte Länge berechnet werden kann.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck mit Diagonale",
                "2": "gleichschenkliges Trapez, Raute",
                "3": "Quader mit Raumdiagonale, Pyramide mit Höhe"
              },
              "typeHint": "Auswahl aus markierten Teildreiecken",
              "digital": "gut"
            },
            {
              "id": "pyth-diagonale",
              "title": "Diagonalen von Rechteck und Quadrat berechnen",
              "description": "Diagonalen berechnen und rückwärts Seitenlängen aus der Diagonale bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck (Taschenrechner erlaubt)",
                "2": "Quadrat exakt (d = a√2)",
                "3": "Seite aus Diagonale, Rechteck mit Seitenverhältnis 16 : 9 und gegebener Diagonale"
              },
              "typeHint": "Zahleingabe bzw. Koeffizientenfeld „☐√2“",
              "digital": "gut"
            },
            {
              "id": "pyth-dreieck-hoehe",
              "title": "Höhen in gleichschenkligen und gleichseitigen Dreiecken berechnen",
              "description": "Mit der halben Basis die Höhe und daraus den Flächeninhalt bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "gleichschenklig mit Basis und Schenkel",
                "2": "gleichseitig (h = a/2 · √3)",
                "3": "Seitenlänge aus Flächeninhalt eines gleichseitigen Dreiecks"
              },
              "typeHint": "Zahleingabe, leicht mit Zwischenschritt",
              "digital": "gut"
            },
            {
              "id": "pyth-vierecke",
              "title": "Längen in Vierecken berechnen",
              "description": "Seiten, Höhen und Diagonalen in Raute, Drachen und Trapez bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Rautenseite aus beiden Diagonalen",
                "2": "Höhe oder Schenkel eines gleichschenkligen Trapezes",
                "3": "Drachen mit zwei Teildreiecken, Umfang berechnen"
              },
              "typeHint": "Figur, Zahleingabe (Taschenrechner erlaubt)",
              "digital": "gut"
            },
            {
              "id": "pyth-quader-diagonale",
              "title": "Flächen- und Raumdiagonalen berechnen",
              "description": "Diagonalen im Quader und Würfel in zwei Schritten oder mit d = √(a² + b² + c²) berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Flächendiagonale",
                "2": "Raumdiagonale in zwei Schritten",
                "3": "Würfel d = a√3, Kantenlänge aus Raumdiagonale"
              },
              "typeHint": "Schrägbild, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "pyth-sachaufgabe",
              "title": "Sachaufgaben mit dem Satz des Pythagoras lösen",
              "description": "Leiter an der Wand, Bildschirmdiagonale, Rampe, Dachsparren und Ähnliches.",
              "coverage": "new",
              "levels": {
                "1": "Planfigur gegeben",
                "2": "Planfigur aus Kärtchen wählen",
                "3": "Gleichung mit Unbekannter (x² + 16 = (x + 2)², Schilfrohr-Aufgabe), Bildschirmdiagonale in Zoll"
              },
              "typeHint": "Zahleingabe mit Einheit, leicht mit Planfigur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-2-3-umkehrung-des-satzes-des-pythagoras",
          "number": "2.3",
          "title": "Umkehrung des Satzes des Pythagoras",
          "blocks": [
            {
              "id": "pyth-umkehr-pruefen",
              "title": "Prüfen, ob ein Dreieck rechtwinklig ist",
              "description": "Aus drei Seitenlängen mit der Umkehrung entscheiden.",
              "coverage": "new",
              "levels": {
                "1": "Zahlentripel, längste Seite zuletzt",
                "2": "Seiten unsortiert, längste Seite finden",
                "3": "Dezimalzahlen und Einheiten, zusätzlich spitz- oder stumpfwinklig entscheiden"
              },
              "typeHint": "Tabelle (a² | b² | c²) und Auswahl",
              "digital": "gut"
            },
            {
              "id": "pyth-tripel",
              "title": "Pythagoreische Zahlentripel finden",
              "description": "Tripel prüfen, ergänzen, vervielfachen und nach einer Bildungsregel erzeugen.",
              "coverage": "new",
              "levels": {
                "1": "Vielfache von (3, 4, 5)",
                "2": "fehlende Zahl ergänzen (8, 15, ☐)",
                "3": "Tripel aus m und n bilden (m² − n², 2mn, m² + n²)"
              },
              "typeHint": "Zahleingabe bzw. Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "pyth-umkehr-koordinaten",
              "title": "Rechte Winkel im Koordinatensystem nachweisen",
              "description": "Mit den Seitenlängenquadraten prüfen, ob ein Dreieck mit gegebenen Eckpunkten rechtwinklig ist.",
              "coverage": "new",
              "levels": {
                "1": "schräges Dreieck im 1. Quadranten",
                "2": "vier Quadranten",
                "3": "Punkt C setzen, sodass das Dreieck bei C rechtwinklig ist (Prüfung über die Längenquadrate, viele Lösungen)"
              },
              "typeHint": "Koordinatensystem, Zahlfelder für die Quadrate, Auswahl",
              "digital": "gut"
            },
            {
              "id": "pyth-umkehr-anwendung",
              "title": "Rechte Winkel in der Praxis abstecken",
              "description": "Knotenschnur, Maßband auf der Baustelle oder Maße eines Bilderrahmens prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Knotenschnur mit 12 Knoten",
                "2": "Maße prüfen, ob die Ecke rechtwinklig ist",
                "3": "fehlende Diagonale berechnen, damit die Ecke rechtwinklig wird"
              },
              "typeHint": "Zahleingabe und Auswahl",
              "digital": "gut"
            },
            {
              "id": "pyth-umkehr-aussage",
              "title": "Satz und Umkehrung unterscheiden",
              "description": "Voraussetzung und Folgerung eines Wenn-dann-Satzes benennen, die Umkehrung bilden und prüfen, ob sie gilt.",
              "coverage": "new",
              "levels": {
                "1": "Voraussetzung und Folgerung beim Satz des Pythagoras",
                "2": "Umkehrung aus Kärtchen bilden",
                "3": "Umkehrungen anderer Sätze prüfen (Thales, „Scheitelwinkel sind gleich groß“)"
              },
              "typeHint": "Zuordnen (Voraussetzung / Folgerung), Wahr/Falsch",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-2-4-hoehensatz-und-kathetensatz",
          "number": "2.4",
          "title": "Höhensatz und Kathetensatz",
          "blocks": [
            {
              "id": "hoehensatz-bezeichnungen",
              "title": "Hypotenusenabschnitte und Höhe zuordnen",
              "description": "In Figuren p, q und h benennen und jeder Kathete den anliegenden Hypotenusenabschnitt zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Standardlage",
                "2": "gedrehte und gespiegelte Dreiecke",
                "3": "andere Buchstaben, Gleichungen wie r² = s · t zur Figur wählen"
              },
              "typeHint": "Figur, Zuordnen",
              "digital": "gut"
            },
            {
              "id": "hoehensatz-berechnen",
              "title": "Mit dem Höhensatz rechnen",
              "description": "Höhe oder einen Hypotenusenabschnitt aus den übrigen Größen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "h aus p und q (glatte Werte)",
                "2": "p oder q gesucht",
                "3": "erst p = c − q bestimmen, runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Zahleingabe, leicht mit Formel-Baustein „h² = ☐ · ☐“",
              "digital": "gut"
            },
            {
              "id": "kathetensatz-berechnen",
              "title": "Mit dem Kathetensatz rechnen",
              "description": "Kathete, Hypotenuse oder Hypotenusenabschnitt berechnen.",
              "coverage": "new",
              "levels": {
                "1": "a aus c und p",
                "2": "c oder p gesucht",
                "3": "b aus c und p (erst q = c − p)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "satzgruppe-waehlen",
              "title": "Den passenden Satz wählen",
              "description": "Je nach gegebenen Größen Pythagoras, Höhensatz oder Kathetensatz auswählen und rechnen.",
              "coverage": "new",
              "levels": {
                "1": "nur Auswahl",
                "2": "Auswahl und Rechnung",
                "3": "Tabelle mit a, b, c, p, q, h, zwei Größen gegeben, alle anderen berechnen"
              },
              "typeHint": "Auswahl, danach Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "hoehensatz-flaeche-verwandeln",
              "title": "Ein Rechteck in ein flächengleiches Quadrat verwandeln",
              "description": "Die Quadratseite mit dem Höhensatz berechnen und die Konstruktionsschritte (Thaleskreis über p + q) ordnen.",
              "coverage": "new",
              "levels": {
                "1": "Quadratseite berechnen",
                "2": "Schritte ordnen",
                "3": "im Baukasten konstruieren"
              },
              "typeHint": "Zahleingabe, Sortieren; schwer Konstruktionsbaukasten",
              "digital": "eingeschränkt (Konstruieren mit Zirkel im Heft bleibt analog, digital im Baukasten)"
            },
            {
              "id": "satzgruppe-begruenden",
              "title": "Höhen- und Kathetensatz begründen",
              "description": "Eine Begründung über den Satz des Pythagoras in den Teildreiecken nachvollziehen und vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "Gleichungen der Teildreiecke zuordnen",
                "2": "Lücken der Umformung füllen",
                "3": "Schritte ordnen, ein falscher Schritt ist enthalten"
              },
              "typeHint": "Formel-Baustein mit Lücken, Sortieren",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-2-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-pyth-tripel",
              "title": "Die Tripel-Fabrik",
              "description": "Rechtwinklige Dreiecke mit ganzzahligen Seiten finden und die Regel (m² − n², 2mn, m² + n²) entdecken.",
              "coverage": "new",
              "levels": {
                "1": "drei Dreiecke, Hypotenuse höchstens 13 bis 20, eine Tabellenzeile zur Regel",
                "2": "vier Dreiecke, Hypotenuse höchstens 20 bis 30, zwei Tabellenzeilen",
                "3": "fünf Dreiecke, Hypotenuse höchstens 30 bis 50, größere m und n, fehlerhafte Zeile finden"
              },
              "typeHint": "Lösungsmengen-Feld mit Bedingung, Tabelle mit Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-pyth-seil",
              "title": "Das Seil mit Knoten",
              "description": "Ein Seil mit n gleich langen Abschnitten als rechtwinkliges Dreieck legen: Katheten mit ganzzahligen Seiten finden.",
              "coverage": "new",
              "levels": {
                "1": "ein Dreieck (12 bis 96 Abschnitte)",
                "2": "zwei Dreiecke (bis 150 Abschnitte), dazu ein ähnliches Dreieck mit längerem Seil",
                "3": "drei Dreiecke (bis 200 Abschnitte), dazu ein ähnliches Dreieck mit längerem Seil"
              },
              "typeHint": "Lösungsmengen-Feld mit Bedingung (Umfang n, a² + b² = c²), Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-pyth-leiter",
              "title": "Die rutschende Leiter",
              "description": "Eine Leiter rutscht oben nach unten oder unten nach außen. Berechne, wie weit sich das andere Ende bewegt, und vergleiche die Strecken.",
              "coverage": "new",
              "levels": {
                "1": "Länge bis 8,5 m, oben 0,5 oder 1 m, Schritt für Schritt",
                "2": "oben 0,5 bis 1,5 m, direkt der Fußabstand",
                "3": "der Fuß wird 0,5 oder 1 m nach außen gezogen, wie weit sinkt das obere Ende"
              },
              "typeHint": "Zahlenlücken mit Einheit (Rundung auf Hundertstel), Auswahl",
              "digital": "gut (Taschenrechner erlaubt)",
              "entwurf": true
            },
            {
              "id": "knobel-pyth-ameise",
              "title": "Der Weg der Ameise",
              "description": "Über die Oberfläche eines Quaders zur gegenüberliegenden Ecke: drei Abwicklungen vergleichen und den kürzesten Weg finden.",
              "coverage": "new",
              "levels": {
                "1": "Rechtecke der Abwicklungen wählen, alle drei Wege berechnen, kürzesten bestimmen",
                "2": "Rechtecke wählen, kürzesten Weg schätzen, alle drei Wege berechnen",
                "3": "größerer Quader, Rechteckseiten selbst bestimmen, dazu Raumdiagonale und Unterschied"
              },
              "typeHint": "Zahlenlücken (Rundung auf Zehntel), Auswahl, Auswahl der Begründung",
              "digital": "gut (Taschenrechner erlaubt)",
              "entwurf": true
            },
            {
              "id": "spiel-schraege-quadrate",
              "title": "Spiel: Schräge Quadrate",
              "description": "Auf dem Gitter abwechselnd Punkte setzen. Wer ein Quadrat aus vier eigenen Punkten vollendet (auch schräg), bekommt so viele Punkte wie Kästchen. Das Kind erkennt das Quadrat selbst, rechnet die Fläche a² + b² aus und trägt sie ein (bei mehreren Quadraten die Summe der Flächen), sonst (auch bei nicht gemeldetem Quadrat) verfallen die Punkte; danach zeigt die App die Seitenlänge √(a² + b²). Wer anfängt, hat einen Vorteil.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Gitterpunkt antippen), gegen die App oder zu zweit an zwei Tablets",
              "digital": "gut",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ]
    },
    {
      "id": "k9-kapitel-3",
      "number": "3",
      "title": "Quadratische Funktionen und Gleichungen",
      "sections": [
        {
          "id": "k9-3-1-normalparabel-strecken-stauchen",
          "number": "3.1",
          "title": "Normalparabel – Strecken/Stauchen",
          "blocks": [
            {
              "id": "parabel-quadratisch-erkennen",
              "title": "Quadratische Zusammenhänge in Tabellen erkennen",
              "description": "Mit Differenzen und Quotienten entscheiden, ob ein Zusammenhang linear, quadratisch oder keins von beiden ist.",
              "coverage": "new",
              "levels": {
                "1": "Seitenlänge → Flächeninhalt eines Quadrats",
                "2": "erste Differenzen wachsen gleichmäßig (Treppenmuster)",
                "3": "gemischte Serie mit linear, quadratisch und proportional, Graph zu Tabelle wählen"
              },
              "typeHint": "Tabelle mit Differenzenzeilen, Auswahl",
              "digital": "gut"
            },
            {
              "id": "parabel-punkt-pruefen",
              "title": "Punkte der Normalparabel bestimmen",
              "description": "Fehlende Koordinaten ergänzen und prüfen, ob ein Punkt auf der Parabel liegt.",
              "coverage": "new",
              "levels": {
                "1": "y zu gegebenem x",
                "2": "x zu gegebenem y (zwei Punkte)",
                "3": "Dezimalzahlen, Punktprobe bei y = a · x²"
              },
              "typeHint": "Koordinaten-Lücken (☐ | ☐), Auswahl",
              "digital": "gut"
            },
            {
              "id": "parabel-wertetabelle",
              "title": "Wertetabellen anlegen und Graphen zeichnen",
              "description": "Zu y = a · x² die Wertetabelle ausfüllen und die Punkte setzen.",
              "coverage": "new",
              "levels": {
                "1": "a = 1, ganzzahlige x",
                "2": "a = 2, −1, 0,5",
                "3": "a = −0,25, x in halben Schritten"
              },
              "typeHint": "Tabelle ausfüllen, Punkte im Koordinatensystem setzen (ohne Koordinatenanzeige)",
              "digital": "gut"
            },
            {
              "id": "parabel-streckfaktor-ablesen",
              "title": "Den Faktor a am Graphen ablesen",
              "description": "Am Punkt bei x = 1 (oder x = 2) den Streckfaktor bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahliges a",
                "2": "a = 0,5 oder negativ",
                "3": "nur ein Punkt bei x = 2 oder x = 3 ablesbar (a = y : x²)"
              },
              "typeHint": "Koordinatensystem mit Parabel, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "parabel-a-wirkung",
              "title": "Die Wirkung von a beschreiben",
              "description": "Graphen und Gleichungen y = a · x² einander zuordnen und Eigenschaften (gestreckt, gestaucht, nach unten geöffnet) benennen.",
              "coverage": "new",
              "levels": {
                "1": "Öffnung nach oben oder unten",
                "2": "gestreckt oder gestaucht",
                "3": "vier Graphen zu vier Gleichungen, auch −1 < a < 0"
              },
              "typeHint": "Zuordnen (Graph ↔ Gleichung), Auswahl",
              "digital": "gut"
            },
            {
              "id": "parabel-ziehen-a",
              "title": "Eine Parabel mit gegebenem Faktor einstellen",
              "description": "Mit dem Parabel-Werkzeug die Form so ziehen, dass der Graph zur Gleichung passt.",
              "coverage": "new",
              "levels": {
                "1": "a = 2 oder a = −1",
                "2": "a = 0,5, a = −2",
                "3": "Parabel durch einen gegebenen Punkt (2 | −6)"
              },
              "typeHint": "Parabel-Werkzeug (Scheitel fest im Ursprung, Formpunkt ziehen, rastet auf das Raster, keine Anzeige von a)",
              "digital": "gut"
            },
            {
              "id": "parabel-eigenschaften",
              "title": "Eigenschaften von Parabeln beurteilen",
              "description": "Aussagen über Symmetrie, Scheitel, Wertebereich und Steigen und Fallen prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Normalparabel",
                "2": "y = a · x² mit a < 0",
                "3": "Aussagen mit „immer“ und „es gibt“, Gegenbeispiel wählen"
              },
              "typeHint": "Richtig/Falsch je Aussage",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-3-2-verschieben-der-normalparabel-in-y-richtung",
          "number": "3.2",
          "title": "Verschieben der Normalparabel in y-Richtung",
          "blocks": [
            {
              "id": "parabel-y-scheitel",
              "title": "Scheitelpunkt ablesen und Gleichung angeben",
              "description": "Zu y = x² + e bzw. y = a · x² + e den Scheitel angeben und umgekehrt die Gleichung zum Graphen.",
              "coverage": "new",
              "levels": {
                "1": "a = 1",
                "2": "a = −1, e negativ",
                "3": "a aus einem weiteren Punkt bestimmen"
              },
              "typeHint": "Lücken S(☐ | ☐), Koeffizientenfelder „y = ☐x² + ☐“",
              "digital": "gut"
            },
            {
              "id": "parabel-y-verschieben",
              "title": "Verschiebungen in y-Richtung beschreiben",
              "description": "Angeben, wie ein Graph aus der Normalparabel entsteht, auch bei mehreren Verschiebungen nacheinander.",
              "coverage": "new",
              "levels": {
                "1": "eine Verschiebung",
                "2": "zwei Verschiebungen nacheinander",
                "3": "Graph und Gleichung zuordnen, Ablenker mit vertauschtem Vorzeichen"
              },
              "typeHint": "Lückentext mit Auswahl (oben / unten) und Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "parabel-y-zeichnen",
              "title": "Verschobene Parabeln einstellen",
              "description": "Mit dem Parabel-Werkzeug den Scheitel auf der y-Achse an die richtige Stelle ziehen.",
              "coverage": "new",
              "levels": {
                "1": "a = 1",
                "2": "a = −1",
                "3": "a = 0,5 bzw. a = 2 zusätzlich einstellen"
              },
              "typeHint": "Parabel-Werkzeug (Scheitel ziehen, ohne Koordinatenanzeige)",
              "digital": "gut"
            },
            {
              "id": "parabel-y-nullstellen",
              "title": "Nullstellen von y = a · x² + e bestimmen",
              "description": "Nullstellen berechnen und ihre Anzahl aus Scheitel und Öffnung begründen.",
              "coverage": "new",
              "levels": {
                "1": "y = x² − 9",
                "2": "e > 0 bzw. a < 0 mit e > 0",
                "3": "Dezimalzahlen (y = 0,5x² − 8), runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Lösungsmengen-Feld, Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-3-3-verschieben-der-normalparabel-in-x-richtung",
          "number": "3.3",
          "title": "Verschieben der Normalparabel in x-Richtung",
          "blocks": [
            {
              "id": "parabel-x-scheitel",
              "title": "Scheitelpunkt ablesen",
              "description": "Aus y = (x − d)² den Scheitel angeben, auch mit Faktor a.",
              "coverage": "new",
              "levels": {
                "1": "y = (x − 3)²",
                "2": "y = (x + 3,5)²",
                "3": "y = a(x − d)² und y = (d − x)²"
              },
              "typeHint": "Lücken S(☐ | ☐)",
              "digital": "gut"
            },
            {
              "id": "parabel-x-gleichung",
              "title": "Gleichungen verschobener Parabeln aufstellen",
              "description": "Zu Graph oder Beschreibung die Gleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "Verschiebung nach rechts",
                "2": "nach links (Stolperstelle (x − 3)² statt (x + 3)²)",
                "3": "Graph mit halben Einheiten, Faktor a dazu"
              },
              "typeHint": "Koeffizientenfelder „y = (x − ☐)²“ mit Vorzeichen",
              "digital": "gut"
            },
            {
              "id": "parabel-x-zeichnen",
              "title": "Parabeln in x-Richtung verschieben",
              "description": "Mit dem Parabel-Werkzeug den Scheitel auf der x-Achse passend ziehen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahliges d",
                "2": "d negativ",
                "3": "a ≠ 1 zusätzlich einstellen"
              },
              "typeHint": "Parabel-Werkzeug",
              "digital": "gut"
            },
            {
              "id": "parabel-x-punktprobe",
              "title": "Punkte und Symmetrieachse bestimmen",
              "description": "Punktprobe, fehlende Koordinaten und die Symmetrieachse x = d angeben.",
              "coverage": "new",
              "levels": {
                "1": "Symmetrieachse angeben",
                "2": "zu einem Punkt den symmetrischen Punkt angeben",
                "3": "x zu gegebenem y (zwei Lösungen)"
              },
              "typeHint": "Koordinaten-Lücken, Auswahl",
              "digital": "gut"
            },
            {
              "id": "parabel-x-fehler",
              "title": "Vorzeichenfehler beim Verschieben finden",
              "description": "Aussagen und vorgerechnete Scheitel prüfen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Scheitel mit falschem Vorzeichen",
                "2": "Verschiebungsrichtung verwechselt",
                "3": "Verschiebung in x- und y-Richtung verwechselt"
              },
              "typeHint": "Richtig/Falsch mit Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-3-4-parabeln-in-scheitelpunktform",
          "number": "3.4",
          "title": "Parabeln in Scheitelpunktform",
          "blocks": [
            {
              "id": "scheitel-ablesen",
              "title": "Scheitelpunkt und Öffnung ablesen",
              "description": "Aus der Scheitelpunktform Scheitel, Öffnung und Streckung angeben.",
              "coverage": "new",
              "levels": {
                "1": "a = 1",
                "2": "negative d und e, a = −2",
                "3": "ungewohnte Schreibweisen (−(x + 2)² − 3, 0,5(3 − x)² + 1)"
              },
              "typeHint": "Lücken S(☐ | ☐) und Auswahl",
              "digital": "gut"
            },
            {
              "id": "scheitel-gleichung-aufstellen",
              "title": "Scheitelpunktform aufstellen",
              "description": "Aus dem Graphen oder aus Scheitel und einem weiteren Punkt die Gleichung bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "a = 1, Scheitel ablesen",
                "2": "a = ±1 bzw. a = ±0,5 aus dem Schrittmuster",
                "3": "a aus Scheitel und Punkt berechnen"
              },
              "typeHint": "Koeffizientenfelder „y = ☐(x − ☐)² + ☐“",
              "digital": "gut"
            },
            {
              "id": "scheitel-verschiebung-beschreiben",
              "title": "Entstehung aus der Normalparabel beschreiben",
              "description": "Angeben, wie weit verschoben, wie gestreckt und ob gespiegelt wurde.",
              "coverage": "new",
              "levels": {
                "1": "nur Verschiebungen",
                "2": "mit Streckung",
                "3": "Beschreibung in Gleichung übersetzen"
              },
              "typeHint": "Lückentext mit Zahlfeldern und Auswahl",
              "digital": "gut"
            },
            {
              "id": "scheitel-parabel-einstellen",
              "title": "Parabeln in Scheitelpunktform einstellen",
              "description": "Mit dem Parabel-Werkzeug Scheitel und Form passend ziehen.",
              "coverage": "new",
              "levels": {
                "1": "a = 1",
                "2": "a = −1 oder 2",
                "3": "a = −0,5, Scheitel mit halben Koordinaten"
              },
              "typeHint": "Parabel-Werkzeug (Scheitel ziehen, Formpunkt ziehen, keine Anzeige)",
              "digital": "gut"
            },
            {
              "id": "scheitel-skizzieren",
              "title": "Parabeln hilfsmittelfrei skizzieren",
              "description": "Vom Scheitel aus mit dem Schrittmuster (1 nach rechts, a nach oben; 2 nach rechts, 4a nach oben) symmetrische Punkte setzen.",
              "coverage": "new",
              "levels": {
                "1": "a = 1",
                "2": "a = −1",
                "3": "a = 0,5 oder 2"
              },
              "typeHint": "Punkte im Koordinatensystem setzen (Scheitel und zwei Punktpaare)",
              "digital": "gut"
            },
            {
              "id": "scheitel-graph-zuordnen",
              "title": "Graphen und Gleichungen zuordnen",
              "description": "Mehrere Parabeln den Gleichungen in Scheitelpunktform zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "3 Paare mit verschiedenen Scheiteln",
                "2": "4 Paare, gleiche Scheitel mit verschiedenem a",
                "3": "Ablenker mit vertauschtem Vorzeichen von d"
              },
              "typeHint": "Zuordnen (Graph ↔ Gleichung)",
              "digital": "gut"
            },
            {
              "id": "scheitel-extremum-nullstellen",
              "title": "Extremwert und Anzahl der Nullstellen bestimmen",
              "description": "Aus der Scheitelpunktform den kleinsten oder größten Funktionswert und die Zahl der Nullstellen folgern.",
              "coverage": "new",
              "levels": {
                "1": "Minimum oder Maximum angeben",
                "2": "Anzahl der Nullstellen",
                "3": "Wertebereich angeben, Parameter e wählen, sodass es genau eine Nullstelle gibt"
              },
              "typeHint": "Auswahl (Minimum / Maximum) mit Zahlfeld, Auswahl 0 / 1 / 2",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-3-5-parabeln-in-allgemeiner-und-faktorisierter-form",
          "number": "3.5",
          "title": "Parabeln in allgemeiner und faktorisierter Form",
          "blocks": [
            {
              "id": "qfkt-form-erkennen",
              "title": "Die drei Formen unterscheiden",
              "description": "Funktionsgleichungen der allgemeinen Form, der Scheitelpunktform und der faktorisierten Form zuordnen und ablesbare Eigenschaften nennen.",
              "coverage": "new",
              "levels": {
                "1": "typische Beispiele",
                "2": "Ablenker wie x(x − 4) oder (x − 2)²",
                "3": "Eigenschaften (Scheitel, Nullstellen, y-Achsenabschnitt) der passenden Form zuordnen"
              },
              "typeHint": "Zuordnen in drei Gruppen, Auswahl „Was kann man direkt ablesen?“",
              "digital": "gut"
            },
            {
              "id": "qfkt-ausmultiplizieren",
              "title": "In die allgemeine Form umrechnen",
              "description": "Scheitelpunktform oder faktorisierte Form ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "(x − 2)² + 1",
                "2": "a ≠ 1, faktorisierte Form (x + 1)(x − 4)",
                "3": "−0,5(x − 3)² + 2, 2(x − 1)(x + 3)"
              },
              "typeHint": "Koeffizientenfelder „y = ☐x² + ☐x + ☐“",
              "digital": "gut"
            },
            {
              "id": "qfkt-quadratische-ergaenzung",
              "title": "Mit quadratischer Ergänzung in Scheitelpunktform umformen",
              "description": "Die allgemeine Form schrittweise in die Scheitelpunktform bringen.",
              "coverage": "new",
              "levels": {
                "1": "a = 1, gerades b",
                "2": "ungerades b (Dezimalzahlen)",
                "3": "a ≠ 1 ausklammern"
              },
              "typeHint": "Umformungskette im Formel-Baustein, letzte Zeile in Koeffizientenfeldern",
              "digital": "gut"
            },
            {
              "id": "qfkt-nullstellen-faktorisiert",
              "title": "Nullstellen aus der faktorisierten Form ablesen",
              "description": "Mit dem Satz vom Nullprodukt die Nullstellen angeben.",
              "coverage": "new",
              "levels": {
                "1": "(x − 2)(x − 5)",
                "2": "a · x(x + 3), negative Nullstellen",
                "3": "(2x − 1)(x + 4)"
              },
              "typeHint": "Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "qfkt-faktorisiert-aufstellen",
              "title": "Faktorisierte Form aufstellen",
              "description": "Aus Nullstellen und Faktor a bzw. einem weiteren Punkt die Gleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "Nullstellen und a gegeben",
                "2": "Nullstellen am Graphen ablesen, a = ±1",
                "3": "a aus einem weiteren Punkt"
              },
              "typeHint": "Koeffizientenfelder „y = ☐(x − ☐)(x − ☐)“ (Reihenfolge der Nullstellen egal)",
              "digital": "gut"
            },
            {
              "id": "qfkt-scheitel-aus-nullstellen",
              "title": "Scheitel aus den Nullstellen bestimmen",
              "description": "Die x-Koordinate des Scheitels als Mitte der Nullstellen finden und den y-Wert einsetzen.",
              "coverage": "new",
              "levels": {
                "1": "symmetrische Nullstellen (−3 und 3)",
                "2": "beliebige ganzzahlige Nullstellen",
                "3": "faktorisierte Form mit a ≠ 1, Scheitelpunktform angeben"
              },
              "typeHint": "Lücken S(☐ | ☐), leicht mit Zwischenschritt",
              "digital": "gut"
            },
            {
              "id": "qfkt-formen-wechseln",
              "title": "Zwischen allen drei Formen wechseln",
              "description": "Zu einer gegebenen Form die beiden anderen angeben.",
              "coverage": "new",
              "levels": {
                "1": "faktorisiert → allgemein",
                "2": "faktorisiert → Scheitelpunktform",
                "3": "allgemein → Scheitelpunktform → faktorisiert"
              },
              "typeHint": "Tabelle mit drei Formel-Zellen (Koeffizientenfelder)",
              "digital": "gut"
            },
            {
              "id": "qfkt-parameter-deuten",
              "title": "Parameter der allgemeinen Form deuten",
              "description": "c als y-Achsenabschnitt und a als Öffnung erkennen und Graphen zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "nach c zuordnen",
                "2": "nach a und c",
                "3": "Vorzeichen von b über die Lage des Scheitels begründen"
              },
              "typeHint": "Zuordnen (Graph ↔ Gleichung), Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-streifzug-kurvenanpassung-und-regression",
          "number": "",
          "title": "Streifzug: Kurvenanpassung und Regression",
          "blocks": [
            {
              "id": "regression-drei-punkte",
              "title": "Parabel durch gegebene Punkte bestimmen",
              "description": "Aus Scheitel und Punkt oder aus drei Punkten (einer davon auf der y-Achse) die Gleichung ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "Scheitel und ein Punkt",
                "2": "Punkt (0 | c) und zwei weitere Punkte (Gleichungssystem mit zwei Unbekannten)",
                "3": "symmetrische Punkte erkennen und nutzen"
              },
              "typeHint": "Formel-Baustein mit Gleichungssystem, Koeffizientenfelder",
              "digital": "gut"
            },
            {
              "id": "regression-anpassen",
              "title": "Parabel an eine Punktwolke anpassen",
              "description": "Mit dem Parabel-Werkzeug eine Ausgleichsparabel einstellen, die die Messpunkte gut trifft.",
              "coverage": "new",
              "levels": {
                "1": "5 Punkte fast auf einer Parabel",
                "2": "8 streuende Punkte",
                "3": "Wurfbahn mit Messfehlern, Scheitel und Öffnung einstellen"
              },
              "typeHint": "Parabel-Werkzeug über Punktwolke, Prüfung über die Summe der Abweichungsquadrate unter einer Schwelle",
              "digital": "eingeschränkt (das Regressionsmodul von GeoGebra bleibt am eigenen Gerät, in der App Anpassen per Hand)"
            },
            {
              "id": "regression-ergebnis-eintragen",
              "title": "Quadratische Regression mit GeoGebra durchführen und eintragen",
              "description": "Zu einer Datentabelle in GeoGebra eine quadratische Regression durchführen, a, b und c von f(x) = ax² + bx + c eintragen und das Modell für eine Vorhersage nutzen.",
              "coverage": "new",
              "levels": {
                "1": "5 Wertepaare fast auf einer Parabel, auf zwei Nachkommastellen",
                "2": "8 streuende Messwerte (Bremsweg), Wert vorhersagen",
                "3": "Wurfbahn mit Messfehlern, Scheitel aus der Regressionsparabel bestimmen und mit der eigenen Anpassung vergleichen"
              },
              "typeHint": "Regressionsergebnis eintragen (Datentabelle in der Aufgabe, Koeffizientenfelder „f(x) = ☐x² + ☐x + ☐“ mit Toleranz bzw. Rundungsvorgabe), danach Zahleingabe",
              "digital": "eingeschränkt (die Regression rechnen die Kinder in GeoGebra auf dem eigenen Gerät; die App prüft nur das eingetragene Ergebnis)"
            },
            {
              "id": "regression-guete",
              "title": "Modelle mit Abweichungsquadraten vergleichen",
              "description": "Für zwei Modellfunktionen die Abweichungen (f(x) − y)² berechnen und das bessere Modell wählen.",
              "coverage": "new",
              "levels": {
                "1": "3 Datenpunkte, ganzzahlige Abweichungen",
                "2": "5 Datenpunkte",
                "3": "Dezimalwerte (Taschenrechner erlaubt), Drei-Punkte-Parabel gegen Regressionsparabel"
              },
              "typeHint": "Tabelle ausfüllen, Auswahl",
              "digital": "gut"
            },
            {
              "id": "regression-modell-beurteilen",
              "title": "Grenzen eines Modells beurteilen",
              "description": "Vorhersagen außerhalb der Messdaten und unsinnige Modellwerte erkennen.",
              "coverage": "new",
              "levels": {
                "1": "negative Modellwerte bei Größen, die nicht negativ sein können",
                "2": "Vorhersage weit außerhalb der Daten",
                "3": "Aussagen über Regressionsergebnisse bewerten"
              },
              "typeHint": "Auswahl mit Begründungskärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-3-6-einfache-quadratische-gleichungen",
          "number": "3.6",
          "title": "Einfache quadratische Gleichungen",
          "blocks": [
            {
              "id": "qgl-nullprodukt",
              "title": "Den Satz vom Nullprodukt anwenden",
              "description": "Gleichungen der Form (x − a)(x − b) = 0 lösen.",
              "coverage": "new",
              "levels": {
                "1": "(x − 3)(x + 5) = 0",
                "2": "2x(x − 4) = 0",
                "3": "(3x − 1)(2x + 5) = 0, Stolperstelle „rechte Seite ist nicht 0“ erkennen"
              },
              "typeHint": "Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "qgl-ausklammern",
              "title": "x² + px = 0 durch Ausklammern lösen",
              "description": "x ausklammern und den Satz vom Nullprodukt anwenden (hilfsmittelfrei).",
              "coverage": "new",
              "levels": {
                "1": "x² − 5x = 0",
                "2": "3x² + 12x = 0",
                "3": "4x² = 7x (erst umstellen), Stolperstelle „durch x geteilt – Lösung 0 verloren“"
              },
              "typeHint": "Formel-Baustein „x · (x + ☐) = 0“, dann Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "qgl-scheitelform-loesen",
              "title": "Gleichungen der Form a(x − d)² + e = 0 lösen",
              "description": "Isolieren, Wurzel ziehen, beide Fälle betrachten.",
              "coverage": "new",
              "levels": {
                "1": "(x − 2)² = 9",
                "2": "2(x + 1)² − 8 = 0",
                "3": "keine Lösung erkennen, nicht glatte Lösungen runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Umformungskette, Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "qgl-grafisch",
              "title": "Quadratische Gleichungen grafisch lösen",
              "description": "Lösungen als Nullstellen oder als Schnittstellen mit einer waagerechten Geraden am Graphen ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Nullstellen ablesen",
                "2": "x² − 2 = 2 als Schnitt mit y = 2 bzw. 4 deuten",
                "3": "Anzahl der Lösungen von a(x − d)² + e = c für verschiedene c"
              },
              "typeHint": "Koordinatensystem mit Parabel, Lösungsmengen-Feld mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "qgl-numerisch",
              "title": "Lösungen mit einer Wertetabelle eingrenzen",
              "description": "Am Vorzeichenwechsel eine Lösung auf Zehntel genau bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Vorzeichenwechsel in einer gegebenen Tabelle finden",
                "2": "Tabelle in Zehntelschritten verfeinern",
                "3": "beide Lösungen eingrenzen"
              },
              "typeHint": "Tabelle mit Lücken, Zahleingabe (Taschenrechner erlaubt)",
              "digital": "gut"
            },
            {
              "id": "qgl-verfahren-einfach",
              "title": "Das schnellste Verfahren wählen",
              "description": "Zu einfachen quadratischen Gleichungen entscheiden, ob Wurzelziehen oder Ausklammern passt, und lösen.",
              "coverage": "new",
              "levels": {
                "1": "nur Auswahl",
                "2": "Auswahl und Lösung",
                "3": "gemischte Serie mit einer Gleichung, die erst umgeformt werden muss"
              },
              "typeHint": "Auswahl, danach Lösungsmengen-Feld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-3-7-p-q-formel",
          "number": "3.7",
          "title": "p-q-Formel",
          "blocks": [
            {
              "id": "pq-quadratische-ergaenzung",
              "title": "Gleichungen mit quadratischer Ergänzung lösen",
              "description": "Die Normalform über die binomische Formel in (x + ☐)² = ☐ umformen und lösen.",
              "coverage": "new",
              "levels": {
                "1": "gerades p, glatte Lösungen",
                "2": "ungerades p",
                "3": "keine Lösung erkennen, allgemeine Herleitung der Formel mit Lücken"
              },
              "typeHint": "Umformungskette im Formel-Baustein, Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "pq-normalform",
              "title": "Auf Normalform bringen und p, q ablesen",
              "description": "Gleichungen ordnen, durch a teilen und p und q mit Vorzeichen angeben.",
              "coverage": "new",
              "levels": {
                "1": "schon Normalform, negative Werte",
                "2": "erst durch a teilen",
                "3": "erst ausmultiplizieren und sortieren"
              },
              "typeHint": "Koeffizientenfelder „x² + ☐x + ☐ = 0“ bzw. „p = ☐, q = ☐“",
              "digital": "gut"
            },
            {
              "id": "pq-diskriminante",
              "title": "Anzahl der Lösungen mit der Diskriminante bestimmen",
              "description": "D berechnen und entscheiden: keine, eine oder zwei Lösungen.",
              "coverage": "new",
              "levels": {
                "1": "Normalform, ganzzahlige D",
                "2": "erst Normalform herstellen",
                "3": "q oder p so wählen, dass es genau eine Lösung gibt"
              },
              "typeHint": "Zahlfeld für D, Auswahl",
              "digital": "gut"
            },
            {
              "id": "pq-loesen",
              "title": "Quadratische Gleichungen mit der p-q-Formel lösen",
              "description": "Die Werte in die Formel einsetzen und die Lösungsmenge angeben.",
              "coverage": "new",
              "levels": {
                "1": "glatte ganzzahlige Lösungen",
                "2": "negatives p, Dezimalzahlen",
                "3": "gerundete Lösungen (Taschenrechner erlaubt), a ≠ 1"
              },
              "typeHint": "Formel-Baustein „x = −☐ ± √☐“, dann Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "pq-fehler",
              "title": "Fehler beim Anwenden der Formel finden",
              "description": "Typische Fehler erkennen: Vorzeichen von p/2, nicht durch a geteilt, Lösung trotz negativer Diskriminante.",
              "coverage": "new",
              "levels": {
                "1": "Vorzeichenfehler bei −p/2",
                "2": "nicht durch a geteilt",
                "3": "Wurzel aus negativer Zahl „gezogen“ bzw. q falsch mit Vorzeichen"
              },
              "typeHint": "fehlerhafte Zeile antippen, Korrektur",
              "digital": "gut"
            },
            {
              "id": "pq-verfahren-waehlen",
              "title": "Geschickt lösen",
              "description": "In einer gemischten Serie das passende Verfahren (Wurzelziehen, Ausklammern, Nullprodukt, p-q-Formel) wählen und lösen.",
              "coverage": "new",
              "levels": {
                "1": "nur Auswahl",
                "2": "Auswahl und Lösung",
                "3": "Gleichungen, die erst umgeformt werden müssen (x(x + 3) = 10)"
              },
              "typeHint": "Auswahl, danach Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "pq-gleichung-bilden",
              "title": "Gleichungen mit vorgegebenen Lösungen bilden",
              "description": "Eine Gleichung in Normalform angeben, die genau die gegebenen Lösungen hat.",
              "coverage": "new",
              "levels": {
                "1": "zwei positive ganze Lösungen",
                "2": "eine Lösung negativ, doppelte Lösung",
                "3": "Gleichung ohne Lösung angeben (viele richtige Antworten)"
              },
              "typeHint": "Koeffizientenfelder „x² + ☐x + ☐ = 0“, Prüfung durch Lösen",
              "digital": "gut"
            },
            {
              "id": "pq-sachaufgabe",
              "title": "Zahlenrätsel und Flächenaufgaben lösen",
              "description": "Aufgaben wie „Produkt zweier aufeinanderfolgender Zahlen“ oder Rechtecke mit gegebenem Umfang und Flächeninhalt als quadratische Gleichung lösen.",
              "coverage": "new",
              "levels": {
                "1": "Gleichung vorgegeben",
                "2": "Gleichung selbst aufstellen",
                "3": "zwei Bedingungen, negative Lösung verwerfen"
              },
              "typeHint": "Gleichung aufstellen (Gleichungsfeld), dann Lösung und Auswahl der sinnvollen Lösung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-3-8-optimierungsprobleme",
          "number": "3.8",
          "title": "Optimierungsprobleme",
          "blocks": [
            {
              "id": "optim-scheitel-extremwert",
              "title": "Extremwerte über den Scheitel bestimmen",
              "description": "Aus der Funktionsgleichung Stelle und Wert des Maximums oder Minimums angeben.",
              "coverage": "new",
              "levels": {
                "1": "Scheitelpunktform",
                "2": "faktorisierte Form (Mitte der Nullstellen)",
                "3": "allgemeine Form (quadratische Ergänzung)"
              },
              "typeHint": "Auswahl (Maximum / Minimum), Zahlfelder für Stelle und Wert",
              "digital": "gut"
            },
            {
              "id": "optim-zielfunktion",
              "title": "Zielfunktionen aufstellen",
              "description": "Zu einer Optimierungsfrage die Funktion für die zu optimierende Größe als Term angeben.",
              "coverage": "new",
              "levels": {
                "1": "Produkt zweier Zahlen mit fester Summe",
                "2": "Produkt mit fester Differenz",
                "3": "Summe der Quadrate zweier Zahlen mit fester Summe, Rechteck mit veränderten Seiten (a − x)(b + x)"
              },
              "typeHint": "Term-Feld (Prüfung durch Einsetzen)",
              "digital": "gut"
            },
            {
              "id": "optim-rechteck",
              "title": "Rechtecke mit größtem Flächeninhalt finden",
              "description": "Bei festem Zaun oder Umfang die Maße für den größten Flächeninhalt bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle ausfüllen, Maximum ablesen",
                "2": "Zielfunktion aufstellen und Scheitel bestimmen",
                "3": "Zaun an einer Mauer (nur drei Seiten)"
              },
              "typeHint": "Tabelle ausfüllen, Term-Feld, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "optim-preis",
              "title": "Einnahmen optimieren",
              "description": "Bei Preissenkung und steigender Nachfrage den Preis mit den höchsten Einnahmen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle für 5 Preisstufen",
                "2": "Einnahmefunktion gegeben, Maximum bestimmen",
                "3": "Einnahmefunktion selbst aufstellen"
              },
              "typeHint": "Tabelle, Term-Feld, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "optim-flugbahn",
              "title": "Flugbahnen auswerten",
              "description": "Bei Wurf- und Sprungbahnen höchsten Punkt, Weite (Nullstelle) und Höhe an einer Stelle bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Scheitelpunktform, höchster Punkt",
                "2": "Weite über Nullstelle",
                "3": "Abwurfhöhe und sinnvollen Definitionsbereich angeben"
              },
              "typeHint": "Koordinatensystem mit Parabel, Zahleingabe (Taschenrechner erlaubt)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-3-9-schnittpunkte",
          "number": "3.9",
          "title": "Schnittpunkte",
          "blocks": [
            {
              "id": "parabel-schnitt-achsen",
              "title": "Schnittpunkte mit den Koordinatenachsen bestimmen",
              "description": "Nullstellen und y-Achsenabschnitt einer Parabel in beliebiger Form angeben.",
              "coverage": "new",
              "levels": {
                "1": "faktorisierte Form",
                "2": "allgemeine Form mit glatten Nullstellen",
                "3": "Scheitelpunktform, gerundete Nullstellen (Taschenrechner erlaubt)"
              },
              "typeHint": "Koordinaten-Lücken, Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "parabel-schnitt-ablesen",
              "title": "Gleichungen als Schnitt von Graphen deuten",
              "description": "Zu einer Gleichung das passende Graphenpaar wählen und die Lösungen ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Lösungen ablesen",
                "2": "Graphenpaar zuordnen",
                "3": "Anzahl der Lösungen aus der Lage erkennen"
              },
              "typeHint": "Zuordnen (Gleichung ↔ Graphenpaar), Zahleingabe mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "parabel-schnitt-gerade",
              "title": "Schnittpunkte von Parabel und Gerade berechnen",
              "description": "Gleichsetzen, in Normalform bringen, lösen und y-Werte berechnen.",
              "coverage": "new",
              "levels": {
                "1": "y = x² und y = x + 2",
                "2": "Parabel in Scheitelpunktform",
                "3": "Berührpunkt oder keine Schnittpunkte"
              },
              "typeHint": "Umformungskette, Koordinaten-Lücken",
              "digital": "gut"
            },
            {
              "id": "parabel-schnitt-parabeln",
              "title": "Schnittpunkte zweier Parabeln berechnen",
              "description": "Gleichsetzen und die entstehende Gleichung lösen.",
              "coverage": "new",
              "levels": {
                "1": "gleiches a (x² fällt weg)",
                "2": "verschiedene a, glatte Lösungen",
                "3": "Dezimalzahlen, runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Umformungskette, Koordinaten-Lücken",
              "digital": "gut"
            },
            {
              "id": "parabel-schnitt-anzahl",
              "title": "Anzahl gemeinsamer Punkte bestimmen",
              "description": "Mit der Diskriminante entscheiden: schneiden, berühren oder keinen Punkt gemeinsam.",
              "coverage": "new",
              "levels": {
                "1": "am Graphen",
                "2": "über die Diskriminante",
                "3": "Achsenabschnitt einer Geraden so wählen, dass sie die Parabel berührt"
              },
              "typeHint": "Auswahl, Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "parabel-schnitt-sachaufgabe",
              "title": "Schnittpunkte im Sachzusammenhang bestimmen",
              "description": "Brückenbogen und Fahrbahn, Wasserstrahl und Rampe oder zwei Flugbahnen auswerten.",
              "coverage": "new",
              "levels": {
                "1": "Funktionen gegeben, ein Schnittpunkt gesucht",
                "2": "Bedeutung beider Schnittpunkte",
                "3": "Funktion aus Angaben aufstellen"
              },
              "typeHint": "Zahleingabe mit Einheit (Taschenrechner erlaubt)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-streifzug-parabel-als-ortslinie",
          "number": "",
          "title": "Streifzug: Parabel als Ortslinie",
          "blocks": [
            {
              "id": "ortslinie-abstand",
              "title": "Punkte mit gleichem Abstand zu Punkt und Gerade erkennen",
              "description": "Prüfen, welche Punkte von Brennpunkt und Leitlinie gleich weit entfernt sind, und solche Punkte setzen.",
              "coverage": "extra",
              "levels": {
                "1": "Punkte auf der Symmetrieachse",
                "2": "Gitterpunkte, Abstand zu F über Pythagoras",
                "3": "vier weitere Parabelpunkte setzen"
              },
              "typeHint": "Kästchenpapier mit F und l, Auswahl bzw. Punkte setzen (Prüfung über die Abstände)",
              "digital": "gut"
            },
            {
              "id": "ortslinie-konstruieren",
              "title": "Parabelpunkte konstruieren",
              "description": "Parallele zur Leitlinie im Abstand r und Kreis um F mit Radius r schneiden.",
              "coverage": "extra",
              "levels": {
                "1": "Schritte ordnen",
                "2": "zwei Punkte konstruieren",
                "3": "fünf Punkte konstruieren und verbinden"
              },
              "typeHint": "Konstruktionsbaukasten (Kreis zeichnen, Parallele, Schnittpunkt wählen)",
              "digital": "eingeschränkt (Konstruktion im Heft bleibt analog, digital im Baukasten)"
            },
            {
              "id": "ortslinie-gleichung",
              "title": "Brennpunkt und Funktionsgleichung verknüpfen",
              "description": "Zu F(0 | f) und Leitlinie y = −f den Faktor a = 1/(4f) bestimmen und umgekehrt.",
              "coverage": "extra",
              "levels": {
                "1": "f = 1/4 (Normalparabel)",
                "2": "a aus f",
                "3": "f aus a, Anwendung Parabolspiegel (Brennpunkt einer Satellitenschüssel)"
              },
              "typeHint": "Zahleingabe bzw. Bruchfeld",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k9-3-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-parabel-hirte",
              "title": "Der Hirte und die Mauer",
              "description": "Aus 40 bis 120 m Zaun eine rechteckige Weide an einer Mauer bauen und die größte Fläche finden. Das Quadrat ist nicht das Beste.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle mit Breiten um die beste herum, dann die beste Länge bei mehr Zaun ohne Tabelle",
                "2": "beliebige Breiten, Fläche eines Quadrats zum Vergleich",
                "3": "die Mauer ist kürzer als die beste Länge, das Maximum liegt am Rand"
              },
              "typeHint": "Tabelle mit Zahlenlücken (Länge, Fläche), Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-parabel-torbogen",
              "title": "Der Torbogen und der Lkw",
              "description": "Ein parabelförmiger Torbogen: Passt ein Lkw einer bestimmten Breite und Höhe durch?",
              "coverage": "new",
              "levels": {
                "1": "Bogenhöhe an der Lkw-Ecke berechnen, passt er",
                "2": "zusätzlich die größte Höhe für eine andere Breite",
                "3": "Brückenbogen und Schiff: aus der Höhe die größte Breite bestimmen (Wurzel)"
              },
              "typeHint": "Zahlenlücken mit Einheit",
              "digital": "gut (Taschenrechner erlaubt ab Stufe 3)",
              "entwurf": true
            },
            {
              "id": "knobel-parabel-schnitt",
              "title": "Gerade trifft Parabel",
              "description": "Wie viele Schnittpunkte haben y = x² und die verschobene Gerade y = mx + c? Wann berührt sie, wann gibt es keinen?",
              "coverage": "new",
              "levels": {
                "1": "m = ±2 oder ±4, ganze Zahlen",
                "2": "m = ±6, ±8, ±10, dazu die Stelle der Berührung",
                "3": "ungerade m, Dezimalzahlen"
              },
              "typeHint": "Tabelle mit Auswahl (0, 1, 2), Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-parabel-nebenbed",
              "title": "Parabeln mit Nebenbedingung",
              "description": "Parabeln durch zwei Nullstellen: Es gibt unendlich viele. Wähle a so, dass der Scheitel in einem Bereich liegt, und bestimme dann das a für einen genauen Scheitel.",
              "coverage": "new",
              "levels": {
                "1": "Nullstellen 0 und 2d",
                "2": "Nullstellen links und rechts der y-Achse",
                "3": "nach unten geöffnete Parabel, Scheitel über der x-Achse"
              },
              "typeHint": "Zahlenlücken mit Bedingung (Scheitelhöhe im Bereich, alle verschieden), Zahlenlücke, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-par-treffer",
              "title": "Spiel: Parabel-Treffer",
              "description": "Stelle a, d und e der Parabel f(x) = a(x − d)² + e ein und lass den Ball durch die Ringe fliegen. Zuerst ein Regler mit Vorschau, dann zwei, am Ende alle drei mit Mauer.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Parameter einstellen, Ringe im Koordinatensystem treffen), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ]
    },
    {
      "id": "k9-kapitel-4",
      "number": "4",
      "title": "Ähnlichkeit",
      "sections": [
        {
          "id": "k9-4-1-aehnliche-figuren",
          "number": "4.1",
          "title": "Ähnliche Figuren",
          "blocks": [
            {
              "id": "aehnlich-erkennen",
              "title": "Ähnliche Figuren erkennen",
              "description": "In einer Sammlung von Gitterfiguren die zueinander ähnlichen finden.",
              "coverage": "new",
              "levels": {
                "1": "vergrößerte Figuren in gleicher Lage",
                "2": "gedreht oder gespiegelt",
                "3": "Ablenker mit gleichen Winkeln, aber anderem Seitenverhältnis (Rechtecke)"
              },
              "typeHint": "Figuren antippen und gruppieren",
              "digital": "gut"
            },
            {
              "id": "aehnlich-faktor",
              "title": "Den Ähnlichkeitsfaktor bestimmen",
              "description": "Aus zwei entsprechenden Seiten den Faktor k angeben, auch für Verkleinerungen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahliges k",
                "2": "k < 1",
                "3": "Dezimal- oder Bruchfaktor, Richtung „vom Original zum Bild“ beachten"
              },
              "typeHint": "Zahleingabe bzw. Bruchfeld",
              "digital": "gut"
            },
            {
              "id": "aehnlich-seiten-berechnen",
              "title": "Fehlende Seitenlängen berechnen",
              "description": "In ähnlichen Figuren mit dem Faktor fehlende Seiten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Faktor gegeben",
                "2": "Faktor aus einem Seitenpaar bestimmen",
                "3": "einander entsprechende Seiten erst zuordnen (gedrehte Figur)"
              },
              "typeHint": "Figur, Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "aehnlich-gitter-zeichnen",
              "title": "Ähnliche Figuren zeichnen",
              "description": "Eine Gitterfigur mit einem vorgegebenen Faktor vergrößern oder verkleinern.",
              "coverage": "new",
              "levels": {
                "1": "k = 2",
                "2": "k = 1,5 oder 0,5",
                "3": "zusätzlich um 90° gedreht"
              },
              "typeHint": "Punkte auf Kästchenpapier setzen, Prüfung auf Ähnlichkeit mit dem Faktor (Lage frei)",
              "digital": "gut"
            },
            {
              "id": "aehnlich-flaeche",
              "title": "Flächeninhalte ähnlicher Figuren vergleichen",
              "description": "Mit k² vom Flächeninhalt der einen Figur auf den der anderen schließen und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "Flächeninhalt aus k",
                "2": "k aus dem Flächenverhältnis",
                "3": "Stolperstelle „doppelte Seiten, doppelte Fläche“, Volumen mit k³ bei Modellen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "aehnlich-aussagen",
              "title": "Aussagen über Ähnlichkeit prüfen",
              "description": "Aussagen wie „Alle Quadrate sind ähnlich“ oder „Alle Rechtecke sind ähnlich“ beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "Quadrate, Kreise",
                "2": "Rechtecke, Rauten, gleichschenklige Dreiecke",
                "3": "Zusammenhang Kongruenz und Ähnlichkeit (k = 1)"
              },
              "typeHint": "Richtig/Falsch mit Gegenbeispiel aus Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-streifzug-zentrische-streckung",
          "number": "",
          "title": "Streifzug: Zentrische Streckung",
          "blocks": [
            {
              "id": "streckung-bildpunkt",
              "title": "Bildpunkte konstruieren",
              "description": "Zu Zentrum, Punkt und Faktor den Bildpunkt setzen.",
              "coverage": "new",
              "levels": {
                "1": "k = 2",
                "2": "k = 0,5 oder 1,5",
                "3": "k negativ"
              },
              "typeHint": "Punkt auf Kästchenpapier bzw. im Koordinatensystem setzen",
              "digital": "gut"
            },
            {
              "id": "streckung-figur",
              "title": "Figuren zentrisch strecken",
              "description": "Alle Eckpunkte eines Vielecks strecken, die Bildfigur entsteht durch Verbinden.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck, k = 2",
                "2": "Viereck, k = 0,5",
                "3": "Zentrum innerhalb der Figur, k = −1,5"
              },
              "typeHint": "Punkte setzen, geschlossener Linienzug",
              "digital": "gut"
            },
            {
              "id": "streckung-zentrum-faktor",
              "title": "Zentrum und Faktor bestimmen",
              "description": "Aus Figur und Bildfigur das Zentrum (Schnittpunkt der Verbindungsgeraden) und den Faktor ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "Faktor aus Seitenlängen",
                "2": "Zentrum setzen",
                "3": "negativer Faktor, Zentrum zwischen Figur und Bild"
              },
              "typeHint": "Punkt setzen, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "streckung-koordinaten",
              "title": "Zentrische Streckung am Ursprung mit Koordinaten",
              "description": "(x | y) wird zu (k · x | k · y).",
              "coverage": "new",
              "levels": {
                "1": "k = 2",
                "2": "k = 0,5, negative Koordinaten",
                "3": "k aus Punkt und Bildpunkt bestimmen"
              },
              "typeHint": "Koordinaten-Lücken",
              "digital": "gut"
            },
            {
              "id": "streckung-eigenschaften",
              "title": "Eigenschaften der zentrischen Streckung beurteilen",
              "description": "Aussagen über Parallelität, Winkel, Längen und das Hintereinanderausführen prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Winkel bleiben gleich",
                "2": "Bildstrecke ist parallel zur Originalstrecke",
                "3": "zwei Streckungen nacheinander ergeben den Faktor k₁ · k₂"
              },
              "typeHint": "Richtig/Falsch",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k9-4-2-aehnlichkeitssaetze-bei-dreiecken",
          "number": "4.2",
          "title": "Ähnlichkeitssätze bei Dreiecken",
          "blocks": [
            {
              "id": "aehnlichkeitssatz-ww",
              "title": "Ähnlichkeit über zwei Winkel nachweisen",
              "description": "Den dritten Winkel berechnen und entscheiden, ob zwei Dreiecke ähnlich sind.",
              "coverage": "new",
              "levels": {
                "1": "zwei Winkel beider Dreiecke gegeben",
                "2": "verschiedene Winkel gegeben (dritten berechnen)",
                "3": "Winkel aus Figuren mit Parallelen und Scheitelwinkeln begründen"
              },
              "typeHint": "Zahlfeld für den dritten Winkel, Auswahl",
              "digital": "gut"
            },
            {
              "id": "aehnlichkeitssatz-sss",
              "title": "Ähnlichkeit über Seitenverhältnisse prüfen",
              "description": "Seiten der Größe nach ordnen und die Verhältnisse vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Seiten in gleicher Reihenfolge",
                "2": "unsortiert",
                "3": "verschiedene Einheiten, knapp nicht ähnlich"
              },
              "typeHint": "Tabelle mit Verhältniszeile, Auswahl",
              "digital": "gut"
            },
            {
              "id": "aehnlichkeitssatz-waehlen",
              "title": "Den passenden Ähnlichkeitssatz wählen",
              "description": "Zu gegebenen Angaben entscheiden, welcher Satz die Ähnlichkeit zeigt oder ob sie nicht folgt.",
              "coverage": "new",
              "levels": {
                "1": "zwei Winkel gegen drei Seiten",
                "2": "zwei Seitenverhältnisse mit eingeschlossenem Winkel",
                "3": "nicht eingeschlossener Winkel (Ähnlichkeit folgt nicht)"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "aehnlichkeitssatz-seiten-zuordnen",
              "title": "Entsprechende Seiten zuordnen",
              "description": "In ähnlichen Dreiecken einander entsprechende Seiten finden und gleiche Verhältnisse aufschreiben.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Lage",
                "2": "gedrehtes Dreieck",
                "3": "gespiegeltes Dreieck mit gemeinsamem Winkel"
              },
              "typeHint": "Zuordnen, Formel-Baustein mit Auswahl-Lücken („a : b = ☐ : ☐“)",
              "digital": "gut"
            },
            {
              "id": "aehnlichkeitssatz-teildreiecke",
              "title": "Ähnliche Teildreiecke in Figuren finden",
              "description": "In Figuren mit Höhen, Diagonalen oder Parallelen alle zueinander ähnlichen Dreiecke angeben.",
              "coverage": "new",
              "levels": {
                "1": "rechtwinkliges Dreieck mit Höhe (drei ähnliche Dreiecke)",
                "2": "Trapez mit Diagonalen",
                "3": "Quadrat mit Diagonalen und Hilfslinien"
              },
              "typeHint": "Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "aehnlichkeitssatz-begruenden",
              "title": "Ähnlichkeit begründen",
              "description": "Eine Begründungskette (gleiche Winkel wegen Stufenwinkel, gemeinsamer Winkel …) aus Kärtchen ordnen.",
              "coverage": "new",
              "levels": {
                "1": "3 Schritte",
                "2": "4 Schritte",
                "3": "Kathetensatz über ähnliche Teildreiecke herleiten"
              },
              "typeHint": "Sortieren mit Begründungskärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-4-3-anwenden-der-aehnlichkeitssaetze",
          "number": "4.3",
          "title": "Anwenden der Ähnlichkeitssätze",
          "blocks": [
            {
              "id": "strahlensatz-figur-erkennen",
              "title": "Strahlensatzfiguren erkennen",
              "description": "In V- und X-Figuren Zentrum, Parallelen und ähnliche Dreiecke benennen.",
              "coverage": "new",
              "levels": {
                "1": "V-Figur in Standardlage",
                "2": "X-Figur",
                "3": "Figur in größerer Zeichnung finden, Ablenker ohne Parallelen"
              },
              "typeHint": "Figur, Auswahl",
              "digital": "gut"
            },
            {
              "id": "strahlensatz-gleichung-waehlen",
              "title": "Richtige Verhältnisgleichungen wählen",
              "description": "Aus mehreren Gleichungen alle auswählen, die zur Figur passen.",
              "coverage": "new",
              "levels": {
                "1": "nur Abschnitte auf den Strahlen",
                "2": "mit Parallelenabschnitten",
                "3": "Stolperstelle Parallelenabschnitt zu Teilstrecke statt zur Strecke vom Zentrum aus"
              },
              "typeHint": "Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "strahlensatz-strahlen",
              "title": "Längen auf den Strahlen berechnen",
              "description": "Mit dem Verhältnis der Abschnitte auf den Strahlen fehlende Längen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "V-Figur, Strecken vom Zentrum aus",
                "2": "X-Figur",
                "3": "Teilstrecke gesucht (Gesamtstrecke minus Abschnitt)"
              },
              "typeHint": "Formel-Baustein mit Bruchlücken, dann Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "strahlensatz-parallelen",
              "title": "Längen auf den Parallelen berechnen",
              "description": "Mit dem Verhältnis von Parallelenabschnitten und Strahlabschnitten rechnen.",
              "coverage": "new",
              "levels": {
                "1": "V-Figur",
                "2": "X-Figur",
                "3": "mehrere Parallelen, Stolperstelle falsches Verhältnis"
              },
              "typeHint": "Formel-Baustein mit Bruchlücken, dann Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "strahlensatz-umkehrung",
              "title": "Parallelität über Verhältnisse prüfen",
              "description": "Mit der Umkehrung prüfen, ob zwei Geraden parallel sind, und erkennen, dass nicht jede Umkehrung gilt.",
              "coverage": "new",
              "levels": {
                "1": "Verhältnisse gleich",
                "2": "knapp verschieden",
                "3": "Begründung, warum gleiche Parallelenverhältnisse allein nicht reichen"
              },
              "typeHint": "Zahlfelder für die Verhältnisse, Auswahl",
              "digital": "gut"
            },
            {
              "id": "aehnlich-hoehe-messen",
              "title": "Unzugängliche Längen bestimmen",
              "description": "Höhen und Entfernungen mit Schatten, Stab, Försterdreieck oder Daumensprung berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Schattenmethode",
                "2": "Stab mit Augenhöhe",
                "3": "Flussbreite mit zwei ähnlichen Dreiecken"
              },
              "typeHint": "Zahleingabe mit Einheit, Planfigur",
              "digital": "gut"
            },
            {
              "id": "strahlensatz-teilen",
              "title": "Strecken im gegebenen Verhältnis teilen",
              "description": "Die Konstruktion mit Hilfsstrahl und Parallelen nachvollziehen und durchführen.",
              "coverage": "new",
              "levels": {
                "1": "Schritte ordnen",
                "2": "Teilpunkt setzen (Verhältnis 1 : 2)",
                "3": "Verhältnis 3 : 4 im Baukasten"
              },
              "typeHint": "Sortieren der Schritte; schwer Konstruktionsbaukasten",
              "digital": "eingeschränkt (Konstruktion mit Geodreieck im Heft bleibt analog, digital im Baukasten)"
            }
          ]
        },
        {
          "id": "k9-4-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-aehn-schatten",
              "title": "Schatten und Höhe",
              "description": "Aus Stab und Schatten die Höhe eines Baums oder Turms bestimmen und beurteilen, wie sich Messfehler auswirken.",
              "coverage": "new",
              "levels": {
                "1": "Messfehler schätzen, Baumhöhe mit Stab und Schatten, Wirkung eines falsch gemessenen Stabschattens",
                "2": "Messfehler schätzen, Person und Turm (Rundung), Schattenlänge zu gegebener Höhe",
                "3": "Messfehler von 5 cm, kleinste und größte Höhe, welcher Fehler stärker wirkt"
              },
              "typeHint": "Zahlenlücken mit Einheit, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-aehn-din",
              "title": "Das Geheimnis von DIN A4",
              "description": "Warum ist ein gefaltetes DIN-Blatt zum ganzen ähnlich? Das Seitenverhältnis √2 entdecken und für A0 nutzen.",
              "coverage": "new",
              "levels": {
                "1": "Verhältnis Länge : Breite für vier Blätter, darunter ein Fremdformat mit fast gleichem Verhältnis, ähnliche Blätter wählen",
                "2": "ganzes und halbes Blatt vergleichen, Gleichung L : B = B : (L : 2), dann L² = 2 · B²",
                "3": "Breite und Länge eines Formats von A0 bis A4 mit √2 · B · B = Fläche"
              },
              "typeHint": "Tabelle mit Zahlenlücken (Rundung auf Hundertstel), Auswahl der Gleichung, Zahlenlücken",
              "digital": "gut (Taschenrechner erlaubt)",
              "entwurf": true
            },
            {
              "id": "knobel-aehn-gulliver",
              "title": "Gulliver in Liliput",
              "description": "Länge, Fläche und Volumen bei Vergrößerung: Mit welchem Faktor wächst was?",
              "coverage": "new",
              "levels": {
                "1": "k = 2 bis 7, Fläche und Volumen, aus dem Flächenfaktor das k bestimmen",
                "2": "Gulliver mit k = 3 bis 15, warum nicht nur k Mahlzeiten",
                "3": "Modellschiff im Maßstab 1 : k, Farbe und Gewicht, aus dem Gewicht den Maßstab bestimmen"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Auswahl (k, k², k³), Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-aehn-staebe",
              "title": "Stäbe und Dreiecke",
              "description": "Aus Stäben Dreiecke legen, die zu einem vorgegebenen Dreieck ähnlich sind, und das Tripel erkennen, das kein Dreieck ergibt.",
              "coverage": "new",
              "levels": {
                "1": "verschiedene Vergleichsdreiecke, Faktoren 2 und 3",
                "2": "Faktoren 2 bis 4, nah beieinanderliegende Fangtripel",
                "3": "Faktoren mit Bruch (0,5 und 1,5)"
              },
              "typeHint": "Mehrfachauswahl, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-schattenwerfer",
              "title": "Spiel: Schattenwerfer",
              "description": "Eine Lampe wirft ein Dreieck als Schatten auf eine grüne Zielfigur. Finde den Gitterpunkt, an dem die Lampe stehen muss. Die App zeichnet zu jedem Versuch die Strahlen und den Schatten und sagt, wohin er verrutscht ist.",
              "coverage": "new",
              "levels": {
                "1": "Streckfaktor 2 oder 3 gegeben, Schatten größer",
                "2": "Faktor 1/2, 1/3, −1 oder −2 gegeben (Schatten kleiner oder auf dem Kopf)",
                "3": "Faktor nicht gegeben, aus Seitenlängen und Lage der Figuren wählen"
              },
              "typeHint": "Spiel (Gitterpunkt antippen, Strahlen und Schattenfigur), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ]
    },
    {
      "id": "k9-kapitel-5",
      "number": "5",
      "title": "Trigonometrie",
      "sections": [
        {
          "id": "k9-5-1-sinus-und-kosinus",
          "number": "5.1",
          "title": "Sinus und Kosinus",
          "blocks": [
            {
              "id": "trig-seiten-benennen",
              "title": "Gegenkathete, Ankathete und Hypotenuse benennen",
              "description": "Bezüglich eines markierten Winkels die Seiten richtig bezeichnen.",
              "coverage": "new",
              "levels": {
                "1": "bezüglich α in Standardlage",
                "2": "bezüglich β, gedrehte Dreiecke",
                "3": "Teildreiecke in Figur mit Höhe, Winkel an verschiedenen Ecken"
              },
              "typeHint": "Figur, Auswahl je Seite",
              "digital": "gut"
            },
            {
              "id": "trig-verhaeltnis-aufstellen",
              "title": "Sinus und Kosinus als Seitenverhältnis notieren",
              "description": "Zu einer Figur sin und cos eines Winkels als Bruch aus Seitennamen angeben.",
              "coverage": "new",
              "levels": {
                "1": "rechter Winkel bei C",
                "2": "rechter Winkel an anderer Ecke",
                "3": "in einem Teildreieck mit der Höhe, zwei Darstellungen für denselben Winkel"
              },
              "typeHint": "Formel-Baustein „sin(α) = ☐ / ☐“ mit Auswahl-Lücken",
              "digital": "gut"
            },
            {
              "id": "trig-wert-winkel",
              "title": "Werte und Winkel mit dem Taschenrechner bestimmen",
              "description": "sin und cos zu einem Winkel berechnen und aus einem Wert den Winkel ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "Wert zum Winkel",
                "2": "Winkel zum Wert (sin⁻¹)",
                "3": "Wertebereich erkennen (sin(α) = 1,2 unmöglich), sin(α) = cos(90° − α) nutzen"
              },
              "typeHint": "Zahleingabe mit Toleranz (Taschenrechner erlaubt)",
              "digital": "gut"
            },
            {
              "id": "trig-sonderwerte",
              "title": "Besondere Werte hilfsmittelfrei kennen",
              "description": "Sinus und Kosinus von 30°, 45° und 60° aus halbem gleichseitigem Dreieck bzw. halbem Quadrat herleiten.",
              "coverage": "new",
              "levels": {
                "1": "0°, 30°, 90° zuordnen",
                "2": "45° und 60°",
                "3": "Herleitung am gleichseitigen Dreieck mit Lücken"
              },
              "typeHint": "Formel-Baustein mit Bruch- und Wurzellücken („☐/2 · √☐“), Zuordnen",
              "digital": "gut"
            },
            {
              "id": "trig-sin-cos-seite",
              "title": "Seiten mit Sinus und Kosinus berechnen",
              "description": "Aus einem Winkel und einer Seite eine weitere Seite berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Hypotenuse gegeben, Kathete gesucht",
                "2": "Hypotenuse gesucht (Division)",
                "3": "gemischte Serie, Stolperstelle falsche Kathete"
              },
              "typeHint": "Zahleingabe mit Einheit (Taschenrechner erlaubt), leicht mit Ansatz",
              "digital": "gut"
            },
            {
              "id": "trig-sin-cos-winkel",
              "title": "Winkel aus zwei Seiten berechnen",
              "description": "Aus zwei Seitenlängen mit sin⁻¹ bzw. cos⁻¹ den Winkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Gegenkathete und Hypotenuse",
                "2": "Ankathete und Hypotenuse, dann den zweiten spitzen Winkel",
                "3": "Seiten in verschiedenen Einheiten"
              },
              "typeHint": "Zahleingabe (Taschenrechner erlaubt, auf Zehntelgrad)",
              "digital": "gut"
            },
            {
              "id": "trig-messen-naeherung",
              "title": "Sinuswerte durch Messen annähern",
              "description": "In gezeichneten Dreiecken Seiten messen, das Verhältnis bilden und mit dem Taschenrechnerwert vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Seiten messen",
                "2": "Verhältnis bilden",
                "3": "zwei ähnliche Dreiecke vergleichen, gleiches Verhältnis begründen"
              },
              "typeHint": "Figur mit virtuellem Geodreieck, Zahleingabe mit Toleranz",
              "digital": "eingeschränkt (Messen am echten Dreieck im Heft bleibt analog, digital mit dem virtuellen Geodreieck)"
            }
          ]
        },
        {
          "id": "k9-5-2-tangens",
          "number": "5.2",
          "title": "Tangens",
          "blocks": [
            {
              "id": "tangens-verhaeltnis",
              "title": "Tangens als Seitenverhältnis notieren",
              "description": "tan eines Winkels als Bruch aus Seitennamen angeben und tan = sin : cos erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Standardlage",
                "2": "bezüglich β",
                "3": "Ausdrücke wie sin(α) : cos(α) und tan(β) · tan(α) vereinfachen"
              },
              "typeHint": "Formel-Baustein mit Auswahl-Lücken",
              "digital": "gut"
            },
            {
              "id": "tangens-berechnen",
              "title": "Mit dem Tangens rechnen",
              "description": "Katheten oder Winkel mit tan bzw. tan⁻¹ berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Gegenkathete gesucht",
                "2": "Ankathete gesucht (Division)",
                "3": "Winkel aus beiden Katheten und dann Hypotenuse"
              },
              "typeHint": "Zahleingabe (Taschenrechner erlaubt)",
              "digital": "gut"
            },
            {
              "id": "tangens-steigung",
              "title": "Steigung und Steigungswinkel umrechnen",
              "description": "Steigung in Prozent aus Höhenunterschied und waagerechter Entfernung, Steigungswinkel und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "Steigung in Prozent berechnen",
                "2": "Winkel aus Prozentangabe",
                "3": "Prozentangabe aus Winkel, Stolperstelle „100 % sind 90°“"
              },
              "typeHint": "Zahleingabe, Tabelle (Steigung % | Winkel)",
              "digital": "gut"
            },
            {
              "id": "tangens-gerade",
              "title": "Steigungswinkel von Geraden bestimmen",
              "description": "Zu y = mx + b den Winkel mit der x-Achse angeben und umgekehrt m aus dem Winkel.",
              "coverage": "new",
              "levels": {
                "1": "m = 1 (45°) und ganzzahlige m",
                "2": "negative Steigung",
                "3": "Winkel zwischen zwei Geraden"
              },
              "typeHint": "Zahleingabe (Taschenrechner erlaubt), Koordinatensystem",
              "digital": "gut"
            },
            {
              "id": "tangens-sachaufgabe",
              "title": "Höhen mit dem Höhenwinkel berechnen",
              "description": "Turmhöhe, Baumhöhe oder Drachenhöhe aus Entfernung und Blickwinkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Augenhöhe vernachlässigt",
                "2": "mit Augenhöhe",
                "3": "zwei Messpunkte auf einer Linie"
              },
              "typeHint": "Zahleingabe mit Einheit, Planfigur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-5-3-berechnungen-an-rechtwinkligen-dreiecken",
          "number": "5.3",
          "title": "Berechnungen an rechtwinkligen Dreiecken",
          "blocks": [
            {
              "id": "trig-beziehung-waehlen",
              "title": "Die passende Beziehung wählen",
              "description": "Je nach gegebenen und gesuchten Größen sin, cos, tan oder Pythagoras auswählen.",
              "coverage": "new",
              "levels": {
                "1": "nur Auswahl",
                "2": "Auswahl und Ansatz im Formel-Baustein",
                "3": "gemischte Serie mit Figuren in verschiedener Lage"
              },
              "typeHint": "Auswahl, danach Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "trig-dreieck-vollstaendig",
              "title": "Rechtwinklige Dreiecke vollständig berechnen",
              "description": "Aus zwei gegebenen Stücken alle Seiten und Winkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Hypotenuse und Winkel",
                "2": "zwei Katheten",
                "3": "rechter Winkel nicht bei C, Angaben in anderer Bezeichnung"
              },
              "typeHint": "Tabelle (a | b | c | α | β) mit Lücken (Taschenrechner erlaubt)",
              "digital": "gut"
            },
            {
              "id": "trig-gleichschenklig",
              "title": "Gleichschenklige Dreiecke und regelmäßige Vielecke berechnen",
              "description": "Mit der Symmetrieachse in rechtwinklige Teildreiecke zerlegen.",
              "coverage": "new",
              "levels": {
                "1": "Basiswinkel aus Basis und Höhe",
                "2": "Schenkel aus Basis und Basiswinkel",
                "3": "Seitenlänge oder Flächeninhalt eines regelmäßigen Sechs- oder Achtecks"
              },
              "typeHint": "Figur, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "trig-figuren",
              "title": "Winkel und Längen in Vierecken berechnen",
              "description": "In Rechteck, Raute, Drachen und Trapez mit Teildreiecken Winkel und Längen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Winkel zwischen Diagonale und Seite im Rechteck",
                "2": "Innenwinkel einer Raute aus den Diagonalen",
                "3": "gleichschenkliges Trapez, Flächeninhalt mit Höhe aus dem Winkel"
              },
              "typeHint": "Figur, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "trig-koerper",
              "title": "Winkel in Körpern berechnen",
              "description": "Neigungswinkel von Seitenflächen und Kanten einer Pyramide oder den Winkel der Raumdiagonale im Quader bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Neigungswinkel der Seitenfläche",
                "2": "Neigungswinkel der Seitenkante",
                "3": "Winkel zwischen Raumdiagonale und Grundfläche"
              },
              "typeHint": "Schrägbild mit markiertem Teildreieck, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "trig-sachaufgabe",
              "title": "Sachaufgaben mit rechtwinkligen Dreiecken lösen",
              "description": "Anstellwinkel von Leitern, Rampen, Sonnenstand und Schatten, Tiefenwinkel.",
              "coverage": "new",
              "levels": {
                "1": "Planfigur gegeben",
                "2": "Planfigur wählen",
                "3": "zwei Teildreiecke nacheinander"
              },
              "typeHint": "Zahleingabe mit Einheit, Planfigur aus Kärtchen",
              "digital": "gut"
            },
            {
              "id": "trig-fehler",
              "title": "Fehler in trigonometrischen Rechnungen finden",
              "description": "Falsche Funktion, vertauschte Katheten oder Taschenrechner im falschen Winkelmodus erkennen.",
              "coverage": "new",
              "levels": {
                "1": "sin statt cos",
                "2": "Kehrwert gebildet",
                "3": "unplausibles Ergebnis (Winkelmodus RAD) erkennen"
              },
              "typeHint": "fehlerhafte Zeile antippen, Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-5-4-sinussatz",
          "number": "5.4",
          "title": "Sinussatz",
          "blocks": [
            {
              "id": "sinussatz-aufstellen",
              "title": "Den Sinussatz für eine Figur notieren",
              "description": "Seite und gegenüberliegenden Winkel richtig paaren und die passende Gleichung aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "Standardbezeichnung",
                "2": "andere Buchstaben",
                "3": "Gleichung nach der gesuchten Größe umstellen"
              },
              "typeHint": "Formel-Baustein mit Auswahl-Lücken",
              "digital": "gut"
            },
            {
              "id": "sinussatz-seite",
              "title": "Seiten mit dem Sinussatz berechnen",
              "description": "Aus zwei Winkeln und einer Seite die übrigen Seiten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "gesuchte Seite liegt gegenüber einem gegebenen Winkel",
                "2": "erst dritten Winkel berechnen",
                "3": "alle fehlenden Stücke"
              },
              "typeHint": "Zahleingabe (Taschenrechner erlaubt), leicht mit Zwischenschritt dritter Winkel",
              "digital": "gut"
            },
            {
              "id": "sinussatz-winkel",
              "title": "Winkel mit dem Sinussatz berechnen",
              "description": "Aus zwei Seiten und dem Gegenwinkel der größeren Seite einen Winkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Gegenwinkel der größeren Seite gegeben",
                "2": "danach alle Stücke",
                "3": "Gegenwinkel der kleineren Seite gegeben – zwei, eine oder keine Lösung"
              },
              "typeHint": "Zahleingabe (Taschenrechner erlaubt)",
              "digital": "gut"
            },
            {
              "id": "sinussatz-begruenden",
              "title": "Den Sinussatz begründen",
              "description": "Die Herleitung über die Höhe in zwei rechtwinklige Teildreiecke nachvollziehen.",
              "coverage": "new",
              "levels": {
                "1": "Höhe in beiden Teildreiecken mit sin ausdrücken",
                "2": "Gleichsetzen und Umformen mit Lücken",
                "3": "Schritte ordnen, ein falscher Schritt ist enthalten"
              },
              "typeHint": "Formel-Baustein mit Lücken, Sortieren",
              "digital": "gut"
            },
            {
              "id": "sinussatz-sachaufgabe",
              "title": "Entfernungen mit dem Sinussatz bestimmen",
              "description": "Unzugängliche Punkte über eine Standlinie und zwei Winkel anpeilen.",
              "coverage": "new",
              "levels": {
                "1": "Planfigur mit allen Winkeln",
                "2": "dritten Winkel selbst bestimmen",
                "3": "zwei Dreiecke nacheinander (Turmhöhe über zwei Standpunkte)"
              },
              "typeHint": "Zahleingabe mit Einheit, Planfigur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-streifzug-sinus-und-kosinus-fuer-beliebige-winkel",
          "number": "",
          "title": "Streifzug: Sinus und Kosinus für beliebige Winkel",
          "blocks": [
            {
              "id": "trig-einheitskreis",
              "title": "Werte am Einheitskreis ablesen",
              "description": "Zu einem Winkel die Koordinaten des Kreispunkts als sin und cos ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Winkel im 1. Quadranten",
                "2": "stumpfe Winkel",
                "3": "Winkel bis 360°, Punkt zum gegebenen Winkel setzen"
              },
              "typeHint": "Koordinatensystem mit Einheitskreis, Zahleingabe mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "trig-vorzeichen",
              "title": "Vorzeichen von Sinus und Kosinus bestimmen",
              "description": "Je nach Quadrant das Vorzeichen angeben.",
              "coverage": "new",
              "levels": {
                "1": "spitze und stumpfe Winkel",
                "2": "bis 360°",
                "3": "Winkel zu gegebenen Vorzeichen wählen"
              },
              "typeHint": "Auswahl (+ / − / 0)",
              "digital": "gut"
            },
            {
              "id": "trig-supplement",
              "title": "Beziehungen für stumpfe Winkel nutzen",
              "description": "Mit sin(180° − α) = sin(α) und cos(180° − α) = −cos(α) Werte zurückführen.",
              "coverage": "new",
              "levels": {
                "1": "zweiten Winkel mit gleichem Sinus angeben",
                "2": "cos eines stumpfen Winkels über den spitzen",
                "3": "Aussagen über sin(−α) und cos(−α) prüfen"
              },
              "typeHint": "Formel-Baustein mit Lücken",
              "digital": "gut"
            },
            {
              "id": "trig-zwei-winkel",
              "title": "Beide Winkel zu einem Sinuswert finden",
              "description": "Zwischen 0° und 180° alle Winkel mit gegebenem Sinuswert angeben.",
              "coverage": "new",
              "levels": {
                "1": "sin(α) = 0,5",
                "2": "gerundete Werte",
                "3": "Bedeutung für den Sinussatz (zwei mögliche Dreiecke)"
              },
              "typeHint": "zwei Zahlfelder (Reihenfolge egal, Taschenrechner erlaubt)",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k9-5-5-kosinussatz",
          "number": "5.5",
          "title": "Kosinussatz",
          "blocks": [
            {
              "id": "kosinussatz-aufstellen",
              "title": "Den Kosinussatz für eine Figur notieren",
              "description": "Die passende Form für die gesuchte Seite bzw. den gesuchten Winkel aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "c und γ",
                "2": "a oder b",
                "3": "andere Buchstaben, nach cos(γ) umgestellt"
              },
              "typeHint": "Formel-Baustein mit Auswahl-Lücken („☐² = ☐² + ☐² − 2 · ☐ · ☐ · cos(☐)“)",
              "digital": "gut"
            },
            {
              "id": "kosinussatz-seite",
              "title": "Seiten mit dem Kosinussatz berechnen",
              "description": "Aus zwei Seiten und dem eingeschlossenen Winkel die dritte Seite berechnen.",
              "coverage": "new",
              "levels": {
                "1": "spitzer Winkel",
                "2": "stumpfer Winkel",
                "3": "danach die übrigen Winkel"
              },
              "typeHint": "Zahleingabe (Taschenrechner erlaubt)",
              "digital": "gut"
            },
            {
              "id": "kosinussatz-winkel",
              "title": "Winkel mit dem Kosinussatz berechnen",
              "description": "Aus drei Seiten einen Winkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "größter Winkel spitz",
                "2": "stumpfer Winkel",
                "3": "alle drei Winkel, Kontrolle über die Winkelsumme"
              },
              "typeHint": "Zahleingabe (Taschenrechner erlaubt), leicht mit Zwischenschritt cos(γ) = ☐",
              "digital": "gut"
            },
            {
              "id": "kosinussatz-pythagoras",
              "title": "Den Kosinussatz mit dem Satz des Pythagoras vergleichen",
              "description": "Erkennen, wann der Korrekturterm null, positiv oder negativ ist, und daraus die Winkelart folgern.",
              "coverage": "new",
              "levels": {
                "1": "γ = 90°",
                "2": "spitz oder stumpf aus dem Vorzeichen",
                "3": "aus drei Seiten ohne Taschenrechner die Winkelart bestimmen"
              },
              "typeHint": "Auswahl, Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "allgdreieck-strategie",
              "title": "Den richtigen Lösungsweg wählen",
              "description": "Je nach gegebenen Stücken (SSS, SWS, WSW, SsW) entscheiden, ob Sinus- oder Kosinussatz zuerst hilft.",
              "coverage": "new",
              "levels": {
                "1": "nur Auswahl",
                "2": "Schrittplan aus Kärtchen",
                "3": "Fall ohne eindeutige Lösung erkennen"
              },
              "typeHint": "Auswahl, Schrittplan-Tabelle (Schritt | Größe | Satz)",
              "digital": "gut"
            },
            {
              "id": "allgdreieck-vollstaendig",
              "title": "Allgemeine Dreiecke vollständig berechnen",
              "description": "Alle fehlenden Seiten und Winkel in sinnvoller Reihenfolge bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "SWS",
                "2": "SSS",
                "3": "gemischte Fälle, Flächeninhalt dazu"
              },
              "typeHint": "Tabelle (a | b | c | α | β | γ) mit Lücken (Taschenrechner erlaubt)",
              "digital": "gut"
            },
            {
              "id": "kosinussatz-sachaufgabe",
              "title": "Sachaufgaben mit dem Kosinussatz lösen",
              "description": "Entfernungen zwischen Orten, Tunnellängen oder Seillängen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Planfigur gegeben",
                "2": "Planfigur wählen",
                "3": "Kurswinkel aus Himmelsrichtungen erst bestimmen"
              },
              "typeHint": "Zahleingabe mit Einheit, Planfigur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k9-5-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-trig-steigung",
              "title": "200 % Steigung",
              "description": "Steigung in Prozent und Winkel: Welcher Winkel gehört zu 12 % oder 100 %, und kann eine Straße mehr als 100 % haben?",
              "coverage": "new",
              "levels": {
                "1": "4 bis 28 %, dazu ein zweites Schild bis 150 %",
                "2": "30 bis 90 %, dazu der Vergleich mit 45° (Schilder bis 300 %)",
                "3": "Straßenlänge und Höhe, Winkel, Prozentangabe, Begründung des Unterschieds"
              },
              "typeHint": "Zahlenlücken mit Einheit (Rundung auf Zehntel), Auswahl der Begründung",
              "digital": "gut (Taschenrechner erlaubt)",
              "entwurf": true
            },
            {
              "id": "knobel-trig-aussagen",
              "title": "Stimmt das immer?",
              "description": "Aussagen über Sinus, Kosinus und Tangens prüfen und falsche mit einem Gegenbeispiel widerlegen.",
              "coverage": "new",
              "levels": {
                "1": "vier einfache Aussagen, ein Gegenbeispiel berechnen",
                "2": "sechs Aussagen, auch cos(2 · α) = 2 · cos(α), Gegenbeispiel, was folgt aus einem Beispiel",
                "3": "sechs Aussagen, auch sin(α + β) und Ungleichungen, eigenen Winkel als Gegenbeispiel nennen"
              },
              "typeHint": "Mehrfachauswahl, Zahlenlücken (Rundung auf Hundertstel), Auswahl",
              "digital": "gut (Taschenrechner erlaubt)",
              "entwurf": true
            },
            {
              "id": "knobel-trig-turm",
              "title": "Wie hoch ist der Turm?",
              "description": "Der Turm wird von zwei Punkten A und B anvisiert, der Fuß ist unzugänglich. Gleichung aufstellen, nach h lösen, Abstand oder Gesamthöhe bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Winkel 30°, 45°, 60°",
                "2": "beliebige Winkel",
                "3": "mit Augenhöhe, Gesamthöhe"
              },
              "typeHint": "Auswahl der Gleichung, Zahlenlücken mit Einheit (Rundung auf Zehntel)",
              "digital": "gut (Taschenrechner erlaubt)",
              "entwurf": true
            },
            {
              "id": "knobel-trig-sinus",
              "title": "Wie viele Dreiecke passen zu a, b und α?",
              "description": "Entscheiden, ob es keines, eines oder zwei gibt, die Winkel β und die dritten Seiten bestimmen und begründen, warum der Taschenrechner nur einen Winkel liefert.",
              "coverage": "new",
              "levels": {
                "1": "Winkel β, Anzahl der Dreiecke, bei zwei Dreiecken der zweite Winkel",
                "2": "dazu γ, auch der Fall mit nur einem Dreieck",
                "3": "auch der Fall ohne Dreieck, dritte Seite c, wann gibt es nur ein Dreieck"
              },
              "typeHint": "Zahlenlücken mit Einheit (Rundung auf Zehntel), Auswahl der Begründung",
              "digital": "gut (Taschenrechner erlaubt)",
              "entwurf": true
            },
            {
              "id": "knobel-trig-gitter",
              "title": "Welches Dreieck hat diesen Winkel?",
              "description": "Rechtwinklige Dreiecke mit ganzzahligen Katheten finden, die denselben Sinus, Kosinus oder Tangens haben, und erkennen, dass sie ähnlich sind.",
              "coverage": "new",
              "levels": {
                "1": "tan(α) = 0,5, 0,75, 4 : 3, 1,5, 2,4 oder 2,5",
                "2": "sin(α) oder cos(α) = 0,6 oder 0,8",
                "3": "Sinus und Kosinus ohne 3-4-5-Dreieck, zum Beispiel 5 : 13, 8 : 17, 20 : 29"
              },
              "typeHint": "Lösungsmengen-Feld mit Bedingung, Zahlenlücke, Auswahl der Begründung",
              "digital": "gut (Taschenrechner erlaubt)",
              "entwurf": true
            },
            {
              "id": "spiel-funkpeilung",
              "title": "Spiel: Funkpeilung",
              "description": "Ein Schiff in Seenot liegt im Nebel. Zwei Leuchttürme peilen es an. Berechne mit dem Sinussatz, wie weit es von einem Turm entfernt ist, und schicke das Rettungsboot los. Die App fährt das Boot und meldet geborgen oder daneben.",
              "coverage": "new",
              "levels": {
                "1": "beide Peilwinkel spitz, Türme 8, 10 oder 12 km auseinander",
                "2": "ein stumpfer Winkel, auch von Turm B gefragt",
                "3": "Peilungen als Kompasskurs von Norden, erst die Winkel im Dreieck bestimmen"
              },
              "typeHint": "Spiel (Zahleingabe in km, Skizze mit Boot), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ]
    }
  ]
};
