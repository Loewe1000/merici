// AUTOMATISCH ERZEUGT aus docs/KATALOG-KLASSE-8.md – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.
// Nur Struktur, Titel und eigene Kurzbeschreibungen.
import type { Book } from "./types";

export const klasse8: Book = {
  "id": "klasse-8",
  "title": "Mathematik Klasse 8",
  "grade": 8,
  "chapters": [
    {
      "id": "k8-kapitel-1",
      "number": "1",
      "title": "Gleichungen (Wiederholung aus Klasse 7)",
      "sections": [
        {
          "id": "k8-1-1-variablen-und-terme",
          "number": "1.1",
          "title": "Variablen und Terme",
          "blocks": [
            {
              "id": "wdh-term-wert",
              "title": "Termwerte berechnen",
              "description": "Zahlen (auch negative und Brüche) für die Variable einsetzen, auch in Terme mit Quadraten und Klammern.",
              "coverage": "new",
              "levels": {
                "1": "3x − 5 für ganze Zahlen",
                "2": "Klammern und negative Einsetzungen (2 · (4 − x) für x = −3)",
                "3": "Quadrate und zwei Variablen (x² − 2y), Stolperstelle (−3)² gegen −3²"
              },
              "typeHint": "Zahleingabe bzw. Tabelle ausfüllen (x | Termwert)",
              "digital": "gut"
            },
            {
              "id": "wdh-term-aufstellen",
              "title": "Terme zu Texten und Sachsituationen aufstellen",
              "description": "Wortbeschreibungen und Alltagssituationen (Grundbetrag plus Preis je Stück, Abnahme je Minute) in einen Term übersetzen.",
              "coverage": "new",
              "levels": {
                "1": "ein Rechenschritt (Auswahl aus 4 Termen)",
                "2": "zwei Rechenschritte mit Klammer („das Dreifache der um 4 verminderten Zahl“)",
                "3": "Sachsituation mit Abnahme (Kerze 24 cm, je Stunde 1,5 cm kürzer) und Bedeutung der Variablen wählen"
              },
              "typeHint": "Term-Feld (Prüfung durch Einsetzen); leicht als Auswahl",
              "digital": "gut"
            },
            {
              "id": "wdh-term-figurenfolge",
              "title": "Terme für Muster und Figurenfolgen finden",
              "description": "Die Anzahl der Plättchen der n-ten Figur als Term angeben und für große n auswerten.",
              "coverage": "new",
              "levels": {
                "1": "konstanter Zuwachs, Startwert 0",
                "2": "Zuwachs 3 oder 4 mit Startwert",
                "3": "Umkehrfrage „Welche Figur hat 97 Plättchen?“ bzw. „Gibt es eine Figur mit 50?“"
              },
              "typeHint": "Tabelle (n | Anzahl), dann Koeffizientenfelder „☐ · n + ☐“ und Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "wdh-term-tabelle-zuordnen",
              "title": "Wertetabellen und Terme zuordnen",
              "description": "Zu einer Wertetabelle den passenden Term finden bzw. Tabellen und Terme einander zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "3 Paare mit Termen der Form ax",
                "2": "Terme ax + b mit negativem b",
                "3": "Term aus der Tabelle selbst bestimmen (x-Werte nicht in Einerschritten)"
              },
              "typeHint": "Zuordnen (Tabelle ↔ Term); schwer Koeffizientenfelder „☐x + ☐“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-1-2-aequivalente-terme-und-termumformungen",
          "number": "1.2",
          "title": "Äquivalente Terme und Termumformungen",
          "blocks": [
            {
              "id": "wdh-term-aequivalenz",
              "title": "Gleichwertigkeit prüfen",
              "description": "Terme für mehrere Zahlen auswerten und mit einem Gegenbeispiel die Gleichwertigkeit widerlegen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Terme, 3 Einsetzungen",
                "2": "den nicht gleichwertigen Term aus 4 finden",
                "3": "Terme, die für einige Zahlen übereinstimmen (2x und x² bei 0 und 2), Gegenbeispiel selbst angeben"
              },
              "typeHint": "Tabelle mit Termwerten, dann Auswahl (gleichwertig / nicht gleichwertig)",
              "digital": "gut"
            },
            {
              "id": "wdh-term-zusammenfassen",
              "title": "Gleichartige Glieder zusammenfassen",
              "description": "Vielfache derselben Variablen und die Zahlen zusammenfassen, auch mit zwei Variablen.",
              "coverage": "new",
              "levels": {
                "1": "eine Variable, ganze Koeffizienten",
                "2": "negative und dezimale Koeffizienten",
                "3": "zwei Variablen und Zahlen gemischt (2,5a − b + 4 − 3a + 2b)"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "wdh-term-klammern",
              "title": "Klammern auflösen und ausmultiplizieren",
              "description": "Plus- und Minusklammern auflösen und eine Zahl mit einer Klammer multiplizieren, dann zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "positiver Faktor vor der Klammer",
                "2": "Minusklammer und negativer Faktor",
                "3": "zwei Klammern im Term (3(x − 2) − 2(4 − x))"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "wdh-term-ausklammern",
              "title": "Eine gemeinsame Zahl ausklammern",
              "description": "Aus einer Summe den größten gemeinsamen Zahlfaktor ausklammern (12x + 18 = 6 · (2x + 3)).",
              "coverage": "new",
              "levels": {
                "1": "Faktor 2, 3 oder 5",
                "2": "größter gemeinsamer Teiler nicht offensichtlich (24x − 36)",
                "3": "negative Zahl ausklammern (−8x + 20 = −4 · (2x − 5)), Prüfung auf Vollständigkeit"
              },
              "typeHint": "Lückentext „☐ · (☐x + ☐)“ bzw. Termlücke mit Form „ausgeklammert“",
              "digital": "gut"
            },
            {
              "id": "wdh-term-figur",
              "title": "Umfangs- und Flächenterme aufstellen und vereinfachen",
              "description": "Seitenlängen einer Figur als Terme addieren bzw. Rechteckflächen als Produkt und ausmultipliziert angeben.",
              "coverage": "new",
              "levels": {
                "1": "Umfang eines Rechtecks mit x und x + 3",
                "2": "Dreieck und Vieleck mit x-Termen",
                "3": "Flächeninhalt eines Rechtecks mit Seiten 4 und (x + 2) in zwei Schreibweisen"
              },
              "typeHint": "Figur mit beschrifteten Seiten, Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-1-3-gleichungen",
          "number": "1.3",
          "title": "Gleichungen",
          "blocks": [
            {
              "id": "wdh-gleichung-einsetzen",
              "title": "Lösungen durch Einsetzen prüfen",
              "description": "Entscheiden, ob eine Zahl eine Gleichung erfüllt; alle Lösungen aus einer Zahlenmenge finden.",
              "coverage": "new",
              "levels": {
                "1": "ax + b = c, eine Zahl prüfen",
                "2": "Variable auf beiden Seiten, negative Zahlen",
                "3": "alle Lösungen aus {−3, …, 3} wählen, auch Gleichungen mit x² (zwei Lösungen)"
              },
              "typeHint": "Einsetz-Zeile und Auswahl (wahr / falsch) bzw. Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-rueckwaerts",
              "title": "Gleichungen durch Rückwärtsrechnen lösen",
              "description": "Die Rechenschritte als Rechenkette darstellen und von rechts nach links mit den Umkehrungen zurückrechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Rechenschritte",
                "2": "drei Rechenschritte mit negativen Zahlen",
                "3": "Klammer und Division ((x − 4) · 3 : 2 = 9)"
              },
              "typeHint": "Pfeilbild mit Operator- und Zahlenlücken, dann x = ☐",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-zahlenraetsel",
              "title": "Zahlenrätsel lösen",
              "description": "Zu „Ich denke mir eine Zahl …“ die Gleichung aufstellen und lösen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Rechenschritte",
                "2": "Klammer nötig",
                "3": "Variable auf beiden Seiten („das Fünffache ist um 12 größer als das Doppelte“)"
              },
              "typeHint": "Gleichungslücke (Form „Modell“), dann Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-tabelle",
              "title": "Lösungen mit einer Tabelle eingrenzen",
              "description": "Eine Gleichung durch systematisches Probieren mit einer Wertetabelle (auch Tabellenkalkulation) lösen bzw. eingrenzen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Lösung zwischen 0 und 10",
                "2": "Lösung mit Komma (auf Zehntel eingrenzen)",
                "3": "Tabellenblatt-Ansicht mit Schrittweite 0,5, Vorzeichenwechsel der Differenz nutzen"
              },
              "typeHint": "Probiertabelle (x | linke Seite | rechte Seite), dann Lösung bzw. Intervall",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-1-4-aequivalenzumformungen",
          "number": "1.4",
          "title": "Äquivalenzumformungen",
          "blocks": [
            {
              "id": "wdh-gleichung-umformung-angeben",
              "title": "Umformungsschritte angeben",
              "description": "Zu zwei aufeinanderfolgenden Zeilen den Rechenbefehl hinter dem Strich ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "+ und − mit Zahlen",
                "2": "· und : mit negativen Zahlen",
                "3": "Terme mit x, Multiplikation mit dem Hauptnenner"
              },
              "typeHint": "Umformungskette im Formel-Baustein, Rechenbefehl-Lücke (Zeichen wählen, Zahl oder Term eingeben)",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-loesen",
              "title": "Gleichungen mit der Variablen auf beiden Seiten lösen",
              "description": "x-Terme auf eine Seite, Zahlen auf die andere bringen und die Probe machen.",
              "coverage": "new",
              "levels": {
                "1": "5x − 3 = 2x + 9",
                "2": "negative Koeffizienten und negative Lösung",
                "3": "Dezimalzahlen und Lösung als Bruch"
              },
              "typeHint": "Umformungskette (Befehl wählen, nächste Zeile als Gleichungslücke), Ergebnis x = ☐",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-klammern",
              "title": "Gleichungen mit Klammern lösen",
              "description": "Erst Klammern ausmultiplizieren und zusammenfassen, dann umformen.",
              "coverage": "new",
              "levels": {
                "1": "eine Klammer auf einer Seite",
                "2": "Klammern auf beiden Seiten",
                "3": "Minusklammern und drei Klammern (2(x + 3) − (x − 4) = 3(2 − x))"
              },
              "typeHint": "Umformungskette",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-brueche",
              "title": "Gleichungen mit Brüchen lösen",
              "description": "Mit dem Hauptnenner multiplizieren und dann wie gewohnt lösen.",
              "coverage": "new",
              "levels": {
                "1": "ein Nenner (x/3 + 2 = 5)",
                "2": "Nenner 2 und 3",
                "3": "Nenner auf beiden Seiten mit Klammer im Zähler ((x + 1)/4 = (2x − 1)/6)"
              },
              "typeHint": "Umformungskette (erster Befehl „· Hauptnenner“)",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-fehler",
              "title": "Fehler in Umformungen finden",
              "description": "Den falschen Schritt in einer vorgerechneten Kette erkennen und die richtige Zeile angeben.",
              "coverage": "new",
              "levels": {
                "1": "nur eine Seite umgeformt",
                "2": "Vorzeichenfehler beim Auflösen einer Minusklammer",
                "3": "durch einen Term mit x geteilt bzw. zwei Fehler"
              },
              "typeHint": "fehlerhafte Zeile antippen, korrigierte Zeile als Gleichungslücke",
              "digital": "gut"
            },
            {
              "id": "wdh-formel-umstellen",
              "title": "Formeln nach einer Größe umstellen",
              "description": "Bekannte Formeln (Rechteck, Quader, Grundgebühr plus Preis) nach der gesuchten Größe auflösen und damit rechnen (bereitet Kapitel 2 vor).",
              "coverage": "new",
              "levels": {
                "1": "A = a · b nach b",
                "2": "u = 2a + 2b nach a, V = a · b · c nach c",
                "3": "A = g · h : 2 nach h bzw. K = 5 + 0,3 · n nach n"
              },
              "typeHint": "Gleichungslücke (Form „gelöst“ nach der gesuchten Variablen), dann Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-1-5-sonderfaelle-beim-loesen-von-gleichungen",
          "number": "1.5",
          "title": "Sonderfälle beim Lösen von Gleichungen",
          "blocks": [
            {
              "id": "wdh-gleichung-loesungsmenge",
              "title": "Lösungsmenge angeben",
              "description": "Gleichungen lösen und die Lösungsmenge als L = {Zahl}, L = { } oder L = ℚ notieren.",
              "coverage": "new",
              "levels": {
                "1": "Sonderfall direkt sichtbar (2x + 1 = 2x + 3)",
                "2": "gemischte Serie mit allen drei Fällen",
                "3": "Sonderfall erst nach Ausmultiplizieren von Klammern"
              },
              "typeHint": "Lösungsmengen-Feld (Auswahl { } / ℚ / {Zahl} mit Zahlfeld)",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-sonderfall-bilden",
              "title": "Gleichungen mit vorgegebener Lösungsmenge bilden",
              "description": "Eine Gleichungsseite so ergänzen, dass keine, genau eine oder unendlich viele Lösungen entstehen.",
              "coverage": "new",
              "levels": {
                "1": "unendlich viele Lösungen",
                "2": "keine Lösung",
                "3": "vorgegebene Lösung x = −2 erzwingen"
              },
              "typeHint": "Koeffizientenfelder „☐x + ☐“, Prüfung durch Lösen der entstandenen Gleichung",
              "digital": "gut"
            },
            {
              "id": "wdh-gleichung-sonderfall-fehler",
              "title": "Fehler bei Sonderfällen erkennen",
              "description": "Umformungen mit 0 oder durch einen Term mit x erkennen, die Lösungen verändern.",
              "coverage": "new",
              "levels": {
                "1": "bei wahrer Aussage L = { } notiert",
                "2": "mit 0 multipliziert",
                "3": "durch x dividiert, Lösung 0 geht verloren"
              },
              "typeHint": "fehlerhaften Schritt antippen, richtige Lösungsmenge wählen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-1-6-mit-gleichungen-modellieren",
          "number": "1.6",
          "title": "Mit Gleichungen modellieren",
          "blocks": [
            {
              "id": "wdh-modell-aufstellen",
              "title": "Sachsituationen in Gleichungen übersetzen",
              "description": "Die Variable festlegen und die passende Gleichung aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "eine Unbekannte, direkte Übersetzung",
                "2": "mehrere Anteile einer Gesamtmenge (Taschengeld für drei Dinge)",
                "3": "Bewegungen oder Altersrätsel mit Zeitverschiebung"
              },
              "typeHint": "Auswahl der Variablenbedeutung, Gleichungslücke (Form „Modell“)",
              "digital": "gut"
            },
            {
              "id": "wdh-modell-tarif",
              "title": "Tarife vergleichen",
              "description": "Zwei Kostenterme gleichsetzen und angeben, ab wann welches Angebot günstiger ist.",
              "coverage": "new",
              "levels": {
                "1": "Terme gegeben",
                "2": "Terme aus dem Text aufstellen",
                "3": "drei Tarife, Bereiche angeben"
              },
              "typeHint": "Terme als Koeffizientenfelder, Gleichung lösen, Auswahl „günstiger bis … / ab …“",
              "digital": "gut"
            },
            {
              "id": "wdh-modell-geometrie",
              "title": "Geometrische Probleme mit Gleichungen lösen",
              "description": "Seitenlängen aus Umfang und Seitenbeziehungen oder Winkel im Dreieck aus Winkelbeziehungen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck, eine Seite 3 cm länger, Umfang gegeben",
                "2": "Dreieckswinkel (α, 2α, α + 20°)",
                "3": "gleichschenkliges Dreieck mit Umfang und Seitenverhältnis"
              },
              "typeHint": "Figur mit Termen an den Seiten bzw. Winkeln, Gleichungslücke, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "wdh-modell-deuten",
              "title": "Lösungen im Sachkontext deuten",
              "description": "Die Lösung sinnvoll runden und prüfen, ob sie zur Situation passt.",
              "coverage": "new",
              "levels": {
                "1": "„mindestens“ → aufrunden (Busse)",
                "2": "negative oder gebrochene Lösung ist nicht sinnvoll",
                "3": "Lösung widerlegt eine Behauptung (Aussage einer Person beurteilen)"
              },
              "typeHint": "Auswahl (aufrunden / abrunden / nicht sinnvoll) und Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-1-7-verhaeltnisgleichungen",
          "number": "1.7",
          "title": "Verhältnisgleichungen",
          "blocks": [
            {
              "id": "wdh-verhaeltnis-kreuz",
              "title": "Verhältnisgleichungen lösen",
              "description": "Verhältnisse als Brüche (x : a bedeutet x/a) lösen: x im Zähler durch Multiplizieren beider Seiten, mit x im Nenner über Kreuz (zwei Bögen zeigen die Paare), zuletzt Weg frei wählbar.",
              "coverage": "new",
              "levels": {
                "1": "x im Zähler",
                "2": "x im Nenner (über Kreuz)",
                "3": "Terme im Zähler ((x + 2)/10 = 3/5), Weg frei wählbar"
              },
              "typeHint": "Bruchgleichung mit Lücken, Kreuz-Zeile [a] · x = [b] · [c], dann ausrechnen; Stufe 3 Umformungskette",
              "digital": "gut"
            },
            {
              "id": "wdh-verhaeltnis-sachaufgabe",
              "title": "Sachaufgaben mit Verhältnisgleichungen lösen",
              "description": "Aufgaben zu Mischungen, Bildformaten, Verbrauch pro 100 km und Maßstab lösen.",
              "coverage": "new",
              "levels": {
                "1": "Maßstab 1 : 50 000",
                "2": "Verbrauch auf 100 km hochrechnen",
                "3": "Mischung aus zwei Sorten im Verhältnis 2 : 3 mit Gesamtmenge"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "wdh-verhaeltnis-aufteilen",
              "title": "Größen im Verhältnis aufteilen",
              "description": "Einen Betrag oder eine Menge im Verhältnis a : b (: c) aufteilen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Teile, glatter Betrag",
                "2": "Verhältnis 3 : 5, Gesamtbetrag 96 €",
                "3": "drei Teile bzw. nur die Differenz der Anteile gegeben"
              },
              "typeHint": "Tabelle (Teile | Betrag), Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-1-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-gl-bruchsumme",
              "title": "Das Rätsel vom Grabstein",
              "description": "Aus einem Rätsel über Lebensabschnitte (Bruchteile und Jahre) das Alter finden, mit Gleichung oder Teilbarkeit. Zuerst schätzen, am Ende einen verwitterten Stein enträtseln, dessen letzte Jahre fehlen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Bruchteile und ein Rest",
                "2": "drei Bruchteile und ein Rest",
                "3": "Diophant mit Sohn, dazu ein verwitterter Stein (Quadratzahl)"
              },
              "typeHint": "Auswahl ohne Wertung (Vermutung), Zahlenlücken (mit Bedingung)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-gl-parameter",
              "title": "Die unlösbare Gleichung",
              "description": "Die Zahl a so wählen, dass die Gleichung sabotiert wird: erst vermuten, dann mit zwei Geraden und Regler ausprobieren und begründen, wann es keine Lösung gibt.",
              "coverage": "new",
              "levels": {
                "1": "a · x + q: genau ein a sabotiert (Parallelen)",
                "2": "a · (x − k) + b: Drehung um einen Punkt, Sabotage nur mit zweiter Zahl",
                "3": "wie Stufe 2 mit Klammern auf beiden Seiten"
              },
              "typeHint": "Vermutung, Regler am Graphen, Zahlenlücken mit Bedingung, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-gl-saft",
              "title": "Saft und Wasser",
              "description": "Erst vermuten, welches Glas stärker schmeckt, dann mit gleich großen Kannen prüfen und Wasser nachgießen. Stufe 3: das Löffelrätsel (mehr Wasser im Saft oder mehr Saft im Wasser?).",
              "coverage": "new",
              "levels": {
                "1": "beide Gläser haben gleich viel mehr Wasser als Saft",
                "2": "verschiedene Verhältnisse",
                "3": "Löffelrätsel"
              },
              "typeHint": "Vermutung, Zahlenlücken mit Einheit, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-gl-aufholjagd",
              "title": "Die rastlose Fliege",
              "description": "Eine Fliege oder ein Hund pendelt zwischen zwei Radfahrern. Aha: Es zählt nur die Zeit. Gleichung für das Treffen oder Einholen, Weg-Zeit-Diagramm.",
              "coverage": "new",
              "levels": {
                "1": "zwei Räder fahren aufeinander zu, Fliege dazwischen",
                "2": "Verfolgung mit Hund, Treffpunkt im Diagramm setzen",
                "3": "aus dem Weg des Hundes auf den Vorsprung schließen"
              },
              "typeHint": "Vermutung, Zahlenlücken mit Einheit, Punkt im Diagramm",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-gleichung-memory",
              "title": "Spiel: Gleichungs-Memory",
              "description": "Eine Gleichung, vier Gesichter: Aufgabe, Waage, Gleichung und Lösung. Jede Vierergruppe öffnet ein Schloss der Schatztruhe.",
              "coverage": "new",
              "levels": {
                "1": "4 einfache Gleichungen mit Waage",
                "2": "Klammern und x auf beiden Seiten",
                "3": "Brüche, negative Lösung, keine Lösung und alle Zahlen"
              },
              "typeHint": "Spiel (Memory, Karten antippen)",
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
      "id": "k8-kapitel-2",
      "number": "2",
      "title": "Flächen und Volumen",
      "sections": [
        {
          "id": "k8-2-1-flaecheninhalt-eines-dreiecks",
          "number": "2.1",
          "title": "Flächeninhalt eines Dreiecks",
          "blocks": [
            {
              "id": "dreieckfl-hoehe-erkennen",
              "title": "Grundseite und zugehörige Höhe erkennen",
              "description": "Zu einer Grundseite die richtige Höhe auswählen oder einzeichnen, auch außerhalb des Dreiecks bei stumpfen Winkeln.",
              "coverage": "new",
              "levels": {
                "1": "spitzwinkliges Dreieck, Grundseite waagerecht",
                "2": "gedrehtes Dreieck, h_a gegen h_b",
                "3": "stumpfwinkliges Dreieck, Höhe außerhalb (Grundseite verlängern)"
              },
              "typeHint": "Figur mit mehreren gestrichelten Linien (Auswahl) bzw. Höhenfußpunkt setzen",
              "digital": "gut"
            },
            {
              "id": "dreieckfl-berechnen",
              "title": "Flächeninhalt aus Grundseite und Höhe berechnen",
              "description": "A = g · h : 2 mit gegebenen Maßen anwenden, auch mit Einheitenumrechnung.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Maße in derselben Einheit",
                "2": "Dezimalzahlen",
                "3": "verschiedene Einheiten (g = 1,2 m, h = 45 cm), Ergebnis in cm² oder m²"
              },
              "typeHint": "Figur mit Maßen bzw. Lückentext „A = ☐ · ☐ : 2 = ☐ cm²“",
              "digital": "gut"
            },
            {
              "id": "dreieckfl-auswaehlen",
              "title": "Passende Maße auswählen",
              "description": "Aus mehreren gegebenen Seiten und Höhen das zusammengehörende Paar wählen und damit rechnen.",
              "coverage": "new",
              "levels": {
                "1": "3 Kärtchen, ein passendes Paar",
                "2": "4 Kärtchen, zwei Paare liefern dasselbe A",
                "3": "Ablenker mit Seite ohne ihre Höhe (a mit h_b)"
              },
              "typeHint": "Kärtchen-Auswahl (Seite und Höhe), dann Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dreieckfl-messen",
              "title": "Maße messen und Flächeninhalt bestimmen",
              "description": "Grundseite und Höhe mit dem virtuellen Geodreieck messen und den Flächeninhalt berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Grundseite waagerecht, Höhe innen",
                "2": "gedrehtes Dreieck",
                "3": "alle drei Grundseiten nutzen und Ergebnisse vergleichen"
              },
              "typeHint": "Figur mit Geodreieck, Zahleingaben mit Toleranz",
              "digital": "eingeschränkt (virtuelles Geodreieck statt echter Zeichnung; Messwerte mit Toleranz)"
            },
            {
              "id": "dreieckfl-gitter",
              "title": "Dreiecke auf Karopapier ausmessen",
              "description": "Flächeninhalte von Dreiecken mit Ecken auf Gitterpunkten bestimmen (Grundseite und Höhe auszählen oder Rechteck ergänzen).",
              "coverage": "new",
              "levels": {
                "1": "eine Seite auf einer Gitterlinie",
                "2": "Höhe außerhalb des Dreiecks",
                "3": "keine Seite auf einer Gitterlinie (Rechteck umschreiben, Dreiecke abziehen)"
              },
              "typeHint": "Kästchengitter mit Dreieck, Zahleingabe (Kästchen bzw. cm²)",
              "digital": "gut"
            },
            {
              "id": "dreieckfl-rueckwaerts",
              "title": "Grundseite oder Höhe aus dem Flächeninhalt berechnen",
              "description": "Aus A und einer Größe die andere bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "A = 24 cm², g = 8 cm → h",
                "2": "Dezimalzahlen",
                "3": "gleicher Flächeninhalt wie ein Rechteck bzw. Einheit wechseln"
              },
              "typeHint": "Zahleingabe mit Einheit, leicht mit Zwischenschritt „g · h = ☐“",
              "digital": "gut"
            },
            {
              "id": "dreieckfl-sachaufgabe",
              "title": "Sachaufgaben zu Dreiecksflächen lösen",
              "description": "Flächen und Kosten von dreieckigen Segeln, Giebelwänden oder Beeten berechnen, auch mit Umfang (KC).",
              "coverage": "new",
              "levels": {
                "1": "Fläche eines Dreiecksbeets",
                "2": "Giebelwand mit Fenster (Fläche abziehen)",
                "3": "Stoffbedarf und Kosten inklusive Saum (Umfang)"
              },
              "typeHint": "Skizze, Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-2-2-flaecheninhalt-eines-parallelogramms",
          "number": "2.2",
          "title": "Flächeninhalt eines Parallelogramms",
          "blocks": [
            {
              "id": "parafl-berechnen",
              "title": "Flächeninhalt eines Parallelogramms berechnen",
              "description": "A = g · h mit gegebenen Maßen anwenden.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlig, gleiche Einheit",
                "2": "Dezimalzahlen",
                "3": "verschiedene Einheiten (g = 2,5 m, h = 55 cm)"
              },
              "typeHint": "Figur mit Maßen, Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "parafl-zwei-hoehen",
              "title": "Beide Höhen nutzen",
              "description": "Den Flächeninhalt über a und h_a sowie über b und h_b bestimmen bzw. aus einem Paar eine fehlende Höhe berechnen.",
              "coverage": "new",
              "levels": {
                "1": "richtige Höhe zur Seite zuordnen",
                "2": "A auf zwei Wegen, Ergebnisse vergleichen",
                "3": "h_b aus a, h_a und b berechnen"
              },
              "typeHint": "Figur mit a, b und einer Höhe, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "parafl-gitter",
              "title": "Parallelogramme auf Karopapier ausmessen",
              "description": "Grundseite und Höhe auf dem Gitter auszählen, auch bei schrägen Grundseiten.",
              "coverage": "new",
              "levels": {
                "1": "Grundseite waagerecht",
                "2": "Grundseite senkrecht, Höhe waagerecht",
                "3": "flächengleiche Parallelogramme gleicher Grundseite und Höhe erkennen (Scherung)"
              },
              "typeHint": "Kästchengitter, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "parafl-rueckwaerts",
              "title": "Grundseite oder Höhe berechnen",
              "description": "Aus dem Flächeninhalt und einer Größe die andere bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "glatte Werte",
                "2": "Dezimalzahlen",
                "3": "Raute mit gegebenem Umfang und Flächeninhalt → Höhe"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "parafl-umfang-vergleichen",
              "title": "Umfang und Flächeninhalt vergleichen",
              "description": "Parallelogramme mit gleichem Flächeninhalt, aber verschiedenem Umfang untersuchen (KC: Umfang).",
              "coverage": "new",
              "levels": {
                "1": "Umfang aus den Seiten berechnen",
                "2": "gleiche Grundseite und Höhe, verschiedene Schräge",
                "3": "Aussage „flächengleich heißt umfangsgleich“ mit Gegenbeispiel widerlegen"
              },
              "typeHint": "Figuren nebeneinander, Zahleingaben, Auswahl (gleich / größer / kleiner)",
              "digital": "gut"
            },
            {
              "id": "parafl-sachaufgabe",
              "title": "Sachaufgaben zu Parallelogrammen lösen",
              "description": "Flächen von schrägen Parkbuchten, Fassaden oder Straßenkreuzungen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "eine Parkbucht",
                "2": "Anzahl Pflastersteine für eine Fläche",
                "3": "Überschneidung zweier schräger Streifen (Kreuzungsfläche)"
              },
              "typeHint": "Skizze, Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-2-3-flaecheninhalt-eines-trapezes",
          "number": "2.3",
          "title": "Flächeninhalt eines Trapezes",
          "blocks": [
            {
              "id": "trapezfl-erkennen",
              "title": "Parallele Seiten und Höhe im Trapez erkennen",
              "description": "In verschieden liegenden Trapezen die parallelen Seiten und die zugehörige Höhe bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "parallele Seiten waagerecht",
                "2": "gedrehtes Trapez",
                "3": "rechtwinkliges Trapez, bei dem eine Seite schon die Höhe ist, und Parallelogramm als Sonderfall"
              },
              "typeHint": "Figur, Seiten und Höhe antippen bzw. Auswahl",
              "digital": "gut"
            },
            {
              "id": "trapezfl-berechnen",
              "title": "Flächeninhalt eines Trapezes berechnen",
              "description": "Die Formel mit gegebenen Maßen anwenden.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Maße, Zwischenschritte als Lücken",
                "2": "Dezimalzahlen",
                "3": "verschiedene Einheiten, nur Endergebnis"
              },
              "typeHint": "Lückentext „A = (☐ + ☐) · ☐ : 2 = ☐“ bzw. Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "trapezfl-gitter",
              "title": "Trapeze auf Karopapier ausmessen",
              "description": "a, c und h auf dem Gitter auszählen bzw. mit dem Geodreieck messen.",
              "coverage": "new",
              "levels": {
                "1": "parallele Seiten auf Gitterlinien",
                "2": "gleichschenkliges Trapez mit schrägen Schenkeln",
                "3": "senkrecht stehende parallele Seiten"
              },
              "typeHint": "Kästchengitter bzw. Figur mit Geodreieck, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "trapezfl-rueckwaerts",
              "title": "Fehlende Seite oder Höhe berechnen",
              "description": "Aus A und zwei Größen die dritte bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "h gesucht",
                "2": "c gesucht",
                "3": "mehrere Trapeze mit gleichem A zu gegebenem h angeben (Prüfung durch Einsetzen)"
              },
              "typeHint": "Zahleingabe mit Einheit, leicht mit Zwischenschritt „a + c = ☐“",
              "digital": "gut"
            },
            {
              "id": "trapezfl-begruenden",
              "title": "Die Trapezformel begründen",
              "description": "Zerlegungen und Ergänzungen eines Trapezes (Parallelogramm aus zwei Trapezen, Rechteck und Dreiecke) den passenden Formeltermen zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Verdoppeln zum Parallelogramm",
                "2": "Zerlegen in Rechteck und zwei Dreiecke",
                "3": "Mittellinie m = (a + c) : 2, A = m · h"
              },
              "typeHint": "Zuordnen (Zerlegungsbild ↔ Term)",
              "digital": "gut"
            },
            {
              "id": "trapezfl-sachaufgabe",
              "title": "Sachaufgaben zu Trapezen lösen",
              "description": "Querschnitte von Deichen, Gräben und Dächern sowie Grundstücksflächen berechnen, auch Umfänge (KC).",
              "coverage": "new",
              "levels": {
                "1": "Querschnitt eines Grabens",
                "2": "Dachfläche mit Kosten je m²",
                "3": "Grundstück aus Trapez und Rechteck, Zaunlänge (Umfang)"
              },
              "typeHint": "Skizze, Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-streifzug-flaecheninhalt-beliebiger-vielecke",
          "number": "",
          "title": "Streifzug: Flächeninhalt beliebiger Vielecke",
          "blocks": [
            {
              "id": "vieleckfl-zerlegen",
              "title": "Figuren zerlegen",
              "description": "Zusammengesetzte Figuren in Rechtecke, Dreiecke und Trapeze zerlegen und die Teilflächen addieren.",
              "coverage": "new",
              "levels": {
                "1": "L-Form aus zwei Rechtecken",
                "2": "Haus aus Rechteck und Dreieck",
                "3": "regelmäßiges Sechseck in Dreiecke oder Trapeze"
              },
              "typeHint": "Figur mit Maßen, Tabelle (Teilfläche | Inhalt), Summe",
              "digital": "gut"
            },
            {
              "id": "vieleckfl-ergaenzen",
              "title": "Figuren ergänzen",
              "description": "Eine Figur zu einem Rechteck ergänzen und die überzähligen Stücke abziehen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck mit einer ausgeschnittenen Ecke",
                "2": "zwei abgeschnittene Dreiecke",
                "3": "Sechseck mit vier Eckdreiecken"
              },
              "typeHint": "Figur mit gestricheltem umschreibendem Rechteck, Zahleingaben",
              "digital": "gut"
            },
            {
              "id": "vieleckfl-gitter",
              "title": "Gittervielecke ausmessen",
              "description": "Flächeninhalte von Vielecken mit Ecken auf Gitterpunkten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Viereck mit zwei achsenparallelen Seiten",
                "2": "schräges Viereck (umschreibendes Rechteck)",
                "3": "Fünfeck mit einspringender Ecke"
              },
              "typeHint": "Kästchengitter mit Vieleck, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "vieleckfl-grundriss",
              "title": "Grundrisse auswerten",
              "description": "Flächen einzelner Räume und einer ganzen Wohnung aus einem bemaßten Grundriss berechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei rechteckige Räume",
                "2": "Raum mit Schräge (Trapez)",
                "3": "fehlende Maße aus anderen Maßen erschließen"
              },
              "typeHint": "Grundriss-Figur mit Maßen, Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "vieleckfl-raute-drachen",
              "title": "Raute und Drachen berechnen",
              "description": "Flächeninhalte über die Diagonalen bestimmen: A = e · f : 2 (KC, fakultative Erweiterung).",
              "coverage": "new",
              "levels": {
                "1": "Raute mit gegebenen Diagonalen",
                "2": "Drachen",
                "3": "Diagonale aus A und der anderen Diagonalen"
              },
              "typeHint": "Figur mit Diagonalen, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "vieleckfl-annaehern",
              "title": "Krummlinige Flächen annähern",
              "description": "Flächen von Seen oder Blättern durch Kästchenzählen oder ein einbeschriebenes Vieleck abschätzen.",
              "coverage": "new",
              "levels": {
                "1": "volle und halbe Kästchen zählen",
                "2": "Vieleck-Näherung mit Maßstab",
                "3": "untere und obere Schranke angeben"
              },
              "typeHint": "Kästchengitter mit Umriss, Zahleingabe mit Toleranz bzw. Auswahl des besten Schätzwerts",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k8-2-4-prisma-netz-und-oberflaecheninhalt",
          "number": "2.4",
          "title": "Prisma – Netz und Oberflächeninhalt",
          "blocks": [
            {
              "id": "prisma-erkennen",
              "title": "Prismen erkennen",
              "description": "Unter verschiedenen Körpern die Prismen finden und die Form der Grundfläche angeben, auch bei liegenden Prismen.",
              "coverage": "new",
              "levels": {
                "1": "stehende Prismen gegen Pyramide und Kegel",
                "2": "liegende Prismen, Zylinder als Ablenker",
                "3": "L-förmiges Prisma und Pyramidenstumpf unterscheiden"
              },
              "typeHint": "Mehrfachauswahl aus Körperbildern, Auswahl der Grundflächenform",
              "digital": "gut"
            },
            {
              "id": "prisma-eigenschaften",
              "title": "Ecken, Kanten und Flächen zählen",
              "description": "Für Prismen mit n-eckiger Grundfläche die Anzahl der Ecken, Kanten und Flächen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Dreiecks- und Viereckprisma",
                "2": "Sechseckprisma",
                "3": "allgemein für n-Eck als Term (2n, 3n, n + 2)"
              },
              "typeHint": "Tabelle (Grundfläche | Ecken | Kanten | Flächen)",
              "digital": "gut"
            },
            {
              "id": "prisma-netz-pruefen",
              "title": "Prismennetze prüfen",
              "description": "Entscheiden, ob aus einem Netz ein Prisma entsteht, und die Grundflächen erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Dreiecksprisma, Grundflächen an verschiedenen Seiten",
                "2": "Grundflächen auf derselben Seite (kein Netz)",
                "3": "Seitenrechteck zu kurz für den Umfang der Grundfläche"
              },
              "typeHint": "Netz-Anzeige, Auswahl (ja / nein) mit Begründungskärtchen",
              "digital": "eingeschränkt (Falten nur in der Vorstellung; Basteln bleibt analog)"
            },
            {
              "id": "prisma-netz-zuordnen",
              "title": "Netze und Körper zuordnen",
              "description": "Netze den passenden Prismen im Schrägbild zuordnen bzw. eine fehlende Fläche im Netz ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "3 Paare mit verschiedenen Grundflächen",
                "2": "gleiche Grundfläche, verschiedene Höhe",
                "3": "fehlende Grundfläche an die richtige Stelle setzen"
              },
              "typeHint": "Zuordnen (Netz ↔ Schrägbild) bzw. Auswahl der fehlenden Fläche",
              "digital": "gut"
            },
            {
              "id": "prisma-oberflaeche",
              "title": "Oberflächeninhalt berechnen",
              "description": "Grundfläche und Mantelfläche berechnen und zu O = 2 · G + M zusammensetzen.",
              "coverage": "new",
              "levels": {
                "1": "rechtwinkliges Dreiecksprisma, alle Maße gegeben",
                "2": "Trapezprisma",
                "3": "nur Umfang und Grundfläche über Teilmaße erschließen"
              },
              "typeHint": "Schrägbild bzw. Netz mit Maßen, Tabelle (G | M | O)",
              "digital": "gut"
            },
            {
              "id": "prisma-mantel",
              "title": "Mantelfläche über den Umfang berechnen",
              "description": "M = u · h nutzen bzw. aus M und u die Höhe bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Umfang gegeben",
                "2": "Umfang aus den Seiten berechnen",
                "3": "Höhe aus M und u"
              },
              "typeHint": "Lückentext „M = ☐ · ☐ = ☐“",
              "digital": "gut"
            },
            {
              "id": "prisma-sachaufgabe",
              "title": "Sachaufgaben zur Oberfläche lösen",
              "description": "Materialbedarf für Zelte, Verpackungen oder Dachrinnen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Geschenkschachtel als Dreiecksprisma",
                "2": "Zelt ohne Boden",
                "3": "Verschnittzuschlag in Prozent, Anzahl Dosen Farbe"
              },
              "typeHint": "Skizze, Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-2-5-schraegbild-eines-prismas",
          "number": "2.5",
          "title": "Schrägbild eines Prismas",
          "blocks": [
            {
              "id": "prismaschraeg-regeln",
              "title": "Regeln des Schrägbilds anwenden",
              "description": "In Schrägbildern Fehler erkennen (falscher Winkel, Tiefe nicht verkürzt, verdeckte Kante durchgezogen).",
              "coverage": "new",
              "levels": {
                "1": "verdeckte Kante durchgezogen",
                "2": "Tiefe nicht verkürzt",
                "3": "zwei Fehler in einem Trapezprisma"
              },
              "typeHint": "fehlerhafte Kante antippen, Fehlerart als Auswahl",
              "digital": "gut"
            },
            {
              "id": "prismaschraeg-ergaenzen",
              "title": "Schrägbilder vervollständigen",
              "description": "Fehlende Kanten eines angefangenen Schrägbilds einzeichnen und verdeckte Kanten markieren.",
              "coverage": "new",
              "levels": {
                "1": "nur die Deckfläche fehlt",
                "2": "Seitenkanten und eine verdeckte Kante fehlen",
                "3": "liegendes Prisma, Grundfläche vorne"
              },
              "typeHint": "Kanten-Baukasten auf Kästchengitter (Punkte verbinden, gestrichelt umschalten)",
              "digital": "eingeschränkt (Zeichnen von Hand bleibt analog, die App prüft Kanten und Strichart)"
            },
            {
              "id": "prismaschraeg-zeichnen",
              "title": "Schrägbilder zeichnen",
              "description": "Zu einer Grundfläche und einer Höhe das Schrägbild eines Prismas zeichnen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck als Grundfläche (Quader)",
                "2": "Dreieck als Grundfläche, stehend",
                "3": "Trapez als Grundfläche, Grundfläche liegt hinten (Tiefe aus der Grundfläche verkürzen)"
              },
              "typeHint": "Kanten-Baukasten mit Rastung auf halbe Kästchen",
              "digital": "eingeschränkt (wie oben)"
            },
            {
              "id": "prismaschraeg-ansichten",
              "title": "Schrägbild, Netz und Grundfläche zuordnen",
              "description": "Zu einem Schrägbild die passende Grundfläche, das passende Netz oder dasselbe Prisma aus anderem Blickwinkel finden.",
              "coverage": "new",
              "levels": {
                "1": "Grundfläche zum stehenden Prisma",
                "2": "dasselbe Prisma liegend",
                "3": "Netz zum Schrägbild mit einer passenden Seitenlänge"
              },
              "typeHint": "Zuordnen bzw. Auswahl mit Bildkärtchen",
              "digital": "gut"
            },
            {
              "id": "prismaschraeg-masse",
              "title": "Wahre Längen aus Schrägbildern ablesen",
              "description": "Aus einem Schrägbild auf Karopapier die echten Kantenlängen bestimmen (Tiefe verdoppeln).",
              "coverage": "new",
              "levels": {
                "1": "Quader, Tiefe in Kästchendiagonalen",
                "2": "Dreiecksprisma",
                "3": "Stolperstelle: schräge Kante im Bild ist nicht wahre Länge"
              },
              "typeHint": "Schrägbild auf Kästchengitter, Zahleingaben",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-2-6-volumen-eines-prismas",
          "number": "2.6",
          "title": "Volumen eines Prismas",
          "blocks": [
            {
              "id": "prismavol-grundflaeche",
              "title": "Grundfläche und Höhe erkennen",
              "description": "Bei stehenden und liegenden Prismen die Grundfläche und die Körperhöhe bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "stehendes Prisma",
                "2": "liegendes Dreiecksprisma (Höhe waagerecht)",
                "3": "Unterscheidung Höhe der Grundfläche und Höhe des Prismas"
              },
              "typeHint": "Schrägbild, Fläche bzw. Kante antippen oder Auswahl",
              "digital": "gut"
            },
            {
              "id": "prismavol-berechnen",
              "title": "Volumen berechnen",
              "description": "Erst G (Dreieck, Parallelogramm, Trapez) berechnen, dann V = G · h.",
              "coverage": "new",
              "levels": {
                "1": "G gegeben",
                "2": "G als Dreieck oder Trapez aus Maßen",
                "3": "Maße in verschiedenen Einheiten, Ergebnis in Litern"
              },
              "typeHint": "Tabelle (G | h | V) bzw. Lückentext",
              "digital": "gut"
            },
            {
              "id": "prismavol-zusammengesetzt",
              "title": "Zusammengesetzte Prismen berechnen",
              "description": "Volumen von Körpern mit zusammengesetzter Grundfläche (L-Form, Haus) bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "L-förmige Grundfläche aus zwei Rechtecken",
                "2": "Haus (Rechteck und Dreieck)",
                "3": "Werkstück mit ausgesparter Nut"
              },
              "typeHint": "Schrägbild mit Maßen, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "prismavol-rueckwaerts",
              "title": "Fehlende Maße aus dem Volumen bestimmen",
              "description": "Aus V und G die Höhe oder aus V, h und Teilmaßen eine Seite der Grundfläche berechnen.",
              "coverage": "new",
              "levels": {
                "1": "h aus V und G",
                "2": "G aus V und h, dann Seite eines Rechtecks",
                "3": "Höhe eines Dreiecks der Grundfläche"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "prismavol-einheiten",
              "title": "Volumeneinheiten umrechnen",
              "description": "cm³, dm³, m³ und Liter bei Prismen-Aufgaben umrechnen.",
              "coverage": "new",
              "levels": {
                "1": "dm³ ↔ ℓ",
                "2": "cm³ → ℓ, m³ → ℓ",
                "3": "Füllhöhe in cm aus Litern und Grundfläche in dm²"
              },
              "typeHint": "Zahleingabe mit Einheit bzw. Einheitentafel",
              "digital": "gut"
            },
            {
              "id": "prismavol-sachaufgabe",
              "title": "Sachaufgaben zum Volumen lösen",
              "description": "Füllmengen von Rinnen, Becken mit schrägem Boden oder Gräben berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Dachrinne als Trapezprisma",
                "2": "Schwimmbecken mit schrägem Boden (Trapez-Querschnitt)",
                "3": "Füllzeit bei gegebener Pumpleistung (Taschenrechner erlaubt)"
              },
              "typeHint": "Skizze, Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "prismavol-veraendern",
              "title": "Volumen und Oberfläche bei Veränderungen vergleichen",
              "description": "Untersuchen, wie sich V und O ändern, wenn Höhe oder Grundkanten verdoppelt werden.",
              "coverage": "new",
              "levels": {
                "1": "Höhe verdoppeln",
                "2": "alle Kanten verdoppeln",
                "3": "gleiche Volumina bei verschiedener Form, kleinste Oberfläche wählen"
              },
              "typeHint": "Tabelle, Auswahl (verdoppelt / vervierfacht / verachtfacht)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-2-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-fl-spitze",
              "title": "Gleiche Fläche, andere Gestalt",
              "description": "Drei verschiedene Spitzen mit gleicher Dreiecksfläche setzen, die Form aller Spitzen finden und das Dreieck mit Schnitten durch eine Ecke in passende Teile teilen.",
              "coverage": "new",
              "levels": {
                "1": "waagerechte Seite, in Drittel teilen",
                "2": "senkrechte Seite, ein Stück dreimal so groß",
                "3": "schräge Seite, Fläche selbst bestimmen, in Drittel teilen"
              },
              "typeHint": "Punkte setzen, Auswahl der Form",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-fl-wuerfel",
              "title": "Doppelt so schwer, wie groß?",
              "description": "Schokowürfel und Schokofiguren: erst vermuten, wie die Masse mit der Größe wächst, dann rückwärts von der Masse auf die Länge schließen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel mit doppelter Kante",
                "2": "Würfel mit dreifacher Kante",
                "3": "Figur doppelt so schwer, wie hoch (mit Taschenrechner)"
              },
              "typeHint": "Vermutung, 3D-Würfel, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-fl-pick",
              "title": "Die Formel von Pick",
              "description": "An gezeichneten Vielecken Randpunkte und Innenpunkte zählen, die Formel A = i + r/2 − 1 entdecken, prüfen und am Geobrett ein Dreieck passend setzen.",
              "coverage": "new",
              "levels": {
                "1": "L-Formen, mindestens ein Innenpunkt",
                "2": "Dreiecke mit schrägen Seiten",
                "3": "Vierecke, Geobrett mit schräger Seite"
              },
              "typeHint": "Tabellen mit Figuren, Termlücke, Zählen, Punkt setzen",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-dreiecks-landnahme",
              "title": "Spiel: Dreiecks-Landnahme",
              "description": "Auf einem Gitter nehmen zwei abwechselnd Land: ein Dreieck mit Ecken auf Gitterpunkten. Wer ein Dreieck setzt, muss dessen Flächeninhalt richtig eintippen, sonst verfällt der Zug. Dreiecke haben 2 bis 8 Kästchen, und jede Größe darf man nur einmal nehmen. Jedes Kästchen ist ein Punkt, dazu kommen Schätze auf der Insel und ein Bonus für richtige Flächen in Folge. Wer zuerst 40 Punkte hat, gewinnt.",
              "coverage": "new",
              "levels": {
                "1": "Dreiecke mit waagerechter Seite (Variante „Mit waagerechter Seite“, App-Gegner probiert)",
                "2": "dieselbe Variante gegen einen klügeren Gegner",
                "3": "beliebige schiefe Dreiecke (Variante „Beliebige Dreiecke“, App spielt klug)"
              },
              "typeHint": "Spiel (Gitterpunkte antippen, Fläche eintippen), gegen die App oder zu zweit an zwei Tablets",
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
      "id": "k8-kapitel-3",
      "number": "3",
      "title": "Terme",
      "sections": [
        {
          "id": "k8-3-1-terme-mit-mehreren-variablen-aufstellen",
          "number": "3.1",
          "title": "Terme mit mehreren Variablen aufstellen",
          "blocks": [
            {
              "id": "termaufst-text-zuordnen",
              "title": "Texte und Terme mit mehreren Variablen zuordnen",
              "description": "Beschreibungen (Anzahl Bälle einzeln und in Dosen, Gruppengröße) den passenden Termen zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "3 Paare, Summen und Vielfache",
                "2": "4 Paare mit Klammer-Term als Ablenker",
                "3": "Produkt aus mehreren Variablen (Fläche mehrerer Rechtecke)"
              },
              "typeHint": "Zuordnen (Text ↔ Term)",
              "digital": "gut"
            },
            {
              "id": "termaufst-sachsituation",
              "title": "Terme zu Sachsituationen aufstellen",
              "description": "Für Preise, Sitzplätze oder Gewichte einen Term mit zwei oder drei Variablen aufstellen und die Bedeutung der Variablen angeben.",
              "coverage": "new",
              "levels": {
                "1": "Eintritt für Erwachsene und Kinder",
                "2": "Grundpreis plus zwei verschiedene Stückpreise",
                "3": "Rabatt auf eine Gruppe (die Hälfte des Preises für Kinder)"
              },
              "typeHint": "Auswahl der Variablenbedeutung, dann Term-Feld (mehrere Variablen)",
              "digital": "gut"
            },
            {
              "id": "termaufst-figur",
              "title": "Umfangs- und Flächenterme mit mehreren Variablen",
              "description": "Für Figuren mit Seitenlängen a, b, c Terme für Umfang und Flächeninhalt aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck und Dreieck (Umfang)",
                "2": "L-Figur (Umfang und Fläche)",
                "3": "Figur mit Aussparung, zwei gleichwertige Flächenterme angeben"
              },
              "typeHint": "Figur mit Variablen an den Seiten, Term-Feld",
              "digital": "gut"
            },
            {
              "id": "termaufst-wert",
              "title": "Termwerte mit mehreren Variablen berechnen",
              "description": "Mehrere Variablen einsetzen, auch negative Zahlen und Quadrate.",
              "coverage": "new",
              "levels": {
                "1": "2a + 3b mit natürlichen Zahlen",
                "2": "negative Einsetzungen, ab − b²",
                "3": "gleichwertige Terme an der Tabelle erkennen"
              },
              "typeHint": "Tabelle (a | b | Termwert)",
              "digital": "gut"
            },
            {
              "id": "termaufst-deuten",
              "title": "Terme im Sachzusammenhang deuten",
              "description": "Zu einem gegebenen Term angeben, was er in der Situation bedeutet, bzw. passende Terme für eine Frage wählen.",
              "coverage": "new",
              "levels": {
                "1": "Bedeutung von 4x + 2y bei Tischen mit 4 bzw. 2 Plätzen",
                "2": "mehrere gleichwertige Terme auswählen",
                "3": "Term mit Klammer deuten (25 · (x + y)) und unsinnige Terme ausschließen"
              },
              "typeHint": "Auswahl der Bedeutung bzw. Mehrfachauswahl passender Terme",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-2-terme-vereinfachen-addieren-und-subtrahieren",
          "number": "3.2",
          "title": "Terme vereinfachen – Addieren und Subtrahieren",
          "blocks": [
            {
              "id": "termadd-gleichartig",
              "title": "Gleichartige Terme erkennen",
              "description": "Terme wie 3xy², −xy² und 2x²y nach Gleichartigkeit sortieren.",
              "coverage": "new",
              "levels": {
                "1": "Variablen ohne Potenzen (a, ab, b)",
                "2": "Potenzen (a², a, 2a²)",
                "3": "vertauschte Reihenfolge (ba = ab) und x²y gegen xy²"
              },
              "typeHint": "Zuordnen in Gruppen",
              "digital": "gut"
            },
            {
              "id": "termadd-zusammenfassen",
              "title": "Terme mit mehreren Variablen zusammenfassen",
              "description": "Gleichartige Glieder mit verschiedenen Variablen addieren und subtrahieren.",
              "coverage": "new",
              "levels": {
                "1": "zwei Variablen, positive Koeffizienten",
                "2": "negative Koeffizienten, Koeffizient 1",
                "3": "drei Arten von Gliedern (ab, a, b) und Dezimalkoeffizienten"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "termadd-potenzen",
              "title": "Terme mit Potenzen zusammenfassen",
              "description": "Glieder mit x², x und Zahlen richtig zusammenfassen, auch mit x · x = x².",
              "coverage": "new",
              "levels": {
                "1": "3x² + 2x − x²",
                "2": "gemischte Potenzen zweier Variablen",
                "3": "Produkte im Term, die erst als Potenz geschrieben werden (x · x − 7x²)"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "termadd-klammern",
              "title": "Plus- und Minusklammern auflösen",
              "description": "Klammern nach Plus- und Minuszeichen auflösen und zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "Plusklammer",
                "2": "Minusklammer mit zwei Gliedern",
                "3": "zwei Klammern hintereinander ((a + b) − (2a − 2b)) und Potenzen"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "termadd-laengen",
              "title": "Längen aus Bildern als Term angeben",
              "description": "Gesamtlängen aus gleich langen Stäben, Leisten oder Rohren mehrerer Sorten als Term aufstellen, vereinfachen und auswerten.",
              "coverage": "new",
              "levels": {
                "1": "zwei Sorten",
                "2": "drei Sorten, vereinfachen",
                "3": "Einsetzen konkreter Längen und Vergleich zweier Figuren"
              },
              "typeHint": "Bild mit farbigen Strecken, Term-Feld, dann Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "termadd-fehler",
              "title": "Fehler beim Zusammenfassen finden",
              "description": "Typische Fehler (ab + a = 2ab, x² + x = x³, Minusklammer nur beim ersten Glied) erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Ungleichartiges zusammengefasst",
                "2": "Potenzen addiert",
                "3": "Vorzeichenfehler bei der Minusklammer"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Termlücke",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-3-terme-vereinfachen-multiplizieren",
          "number": "3.3",
          "title": "Terme vereinfachen – Multiplizieren",
          "blocks": [
            {
              "id": "termmul-zahl",
              "title": "Zahl mal Term",
              "description": "Produkte wie −3 · 8x oder 0,5 · 6ab vereinfachen.",
              "coverage": "new",
              "levels": {
                "1": "positive ganze Zahlen",
                "2": "negative Zahlen",
                "3": "Dezimalzahlen und Brüche (⅓a² · ½)"
              },
              "typeHint": "Termlücke (ein Glied)",
              "digital": "gut"
            },
            {
              "id": "termmul-produkte",
              "title": "Produkte von Termen vereinfachen",
              "description": "Zwei oder drei Faktoren mit Variablen multiplizieren (5a · 2b, −2x · 3y · x).",
              "coverage": "new",
              "levels": {
                "1": "zwei Faktoren, verschiedene Variablen",
                "2": "gleiche Variablen → Quadrat",
                "3": "drei Faktoren mit negativen Zahlen"
              },
              "typeHint": "Termlücke (ein Glied)",
              "digital": "gut"
            },
            {
              "id": "termmul-potenzen",
              "title": "Potenzen in Produkten zusammenfassen",
              "description": "Produkte wie 2x² · 3x oder −a²b · 4ab² vereinfachen.",
              "coverage": "new",
              "levels": {
                "1": "x · x², a² · a²",
                "2": "Koeffizienten und eine Variable",
                "3": "zwei Variablen mit Potenzen und negativem Vorzeichen"
              },
              "typeHint": "Termlücke (ein Glied, Hochzahlen bis 4)",
              "digital": "gut"
            },
            {
              "id": "termmul-faktor-finden",
              "title": "Fehlende Faktoren ergänzen",
              "description": "In ☐ · 3ab = 12a²b den fehlenden Faktor bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "nur Zahl fehlt",
                "2": "Zahl und eine Variable fehlen",
                "3": "negative Zahl und Potenz fehlen"
              },
              "typeHint": "Termlücke im Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "termmul-figuren",
              "title": "Flächen- und Umfangsterme von Figuren zuordnen",
              "description": "Zu Rechtecken, Quadraten und Dreiecken mit Seiten wie 2x und 3y die Terme für Umfang und Fläche finden.",
              "coverage": "new",
              "levels": {
                "1": "Quadrat mit Seite 3a",
                "2": "Rechteck 2x und 4y (Umfang gegen Fläche als Ablenker)",
                "3": "rechtwinkliges Dreieck, Quader-Volumen 2a · 3a · a"
              },
              "typeHint": "Zuordnen (Figur ↔ Term)",
              "digital": "gut"
            },
            {
              "id": "termmul-fehler",
              "title": "Fehler beim Multiplizieren finden",
              "description": "Fehler wie 4x · 5x = 20x oder 3 · 4x = 12 + 3x erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Potenz vergessen",
                "2": "Addition statt Multiplikation",
                "3": "Vorzeichen bei drei Faktoren"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Termlücke",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-4-rechnen-mit-termen",
          "number": "3.4",
          "title": "Rechnen mit Termen",
          "blocks": [
            {
              "id": "termrech-vorrang",
              "title": "Terme nach den Vorrangregeln vereinfachen",
              "description": "Terme mit Punkt- und Strichrechnung sowie Klammern in der richtigen Reihenfolge vereinfachen.",
              "coverage": "new",
              "levels": {
                "1": "2a · 7b + 8ab",
                "2": "Punkt vor Strich mit negativen Zahlen (8b − 6b · (−2))",
                "3": "Klammer, Potenz und Produkt gemischt"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "termrech-rechenbaum",
              "title": "Rechenbäume ausfüllen und aufstellen",
              "description": "Einen Rechenbaum von oben nach unten auswerten bzw. zu einem Term den passenden Rechenbaum wählen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Rechenschritte ausfüllen",
                "2": "drei Rechenschritte mit negativen Zahlen",
                "3": "passenden Baum zu einem Term mit Klammer wählen"
              },
              "typeHint": "Rechenbaum mit Termlücken in den Knoten bzw. Auswahl aus 3 Bäumen",
              "digital": "gut"
            },
            {
              "id": "termrech-struktur",
              "title": "Die Struktur von Termen erkennen",
              "description": "Terme danach ordnen, ob sie zuletzt eine Summe, ein Produkt oder ein Quadrat sind.",
              "coverage": "new",
              "levels": {
                "1": "2x + 4x, (y + y)², 3a · 5",
                "2": "a + 2a · 5a gegen (a + 2a) · 5a",
                "3": "(2b · 3c)² gegen 2b · (3c)²"
              },
              "typeHint": "Zuordnen in Gruppen (Summe / Produkt / Quadrat)",
              "digital": "gut"
            },
            {
              "id": "termrech-worte",
              "title": "Terme und Worte übersetzen",
              "description": "Wortbeschreibungen („Quadriere die Summe von x und y“) als Term schreiben und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "Summe, Produkt",
                "2": "Quadrat einer Summe gegen Summe von Quadraten",
                "3": "drei Rechenschritte mit Quotient"
              },
              "typeHint": "Term-Feld bzw. Zuordnen (Term ↔ Text)",
              "digital": "gut"
            },
            {
              "id": "termrech-quadrat",
              "title": "Quadrate von Produkten und negativen Zahlen",
              "description": "(5y)², (−x)² und −x² richtig unterscheiden und vereinfachen.",
              "coverage": "new",
              "levels": {
                "1": "(3a)²",
                "2": "(−2x)² gegen −(2x)²",
                "3": "Terme mit (−a)² · b und a² · (−b)"
              },
              "typeHint": "Termlücke bzw. Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "termrech-aequivalent",
              "title": "Gleichwertige Terme finden",
              "description": "Unter mehreren Kärtchen alle Terme finden, die zu einem gegebenen Term gleichwertig sind.",
              "coverage": "new",
              "levels": {
                "1": "zwei von vier Kärtchen",
                "2": "mit Brüchen (x/2 · y/2 = xy/4)",
                "3": "fünf Kärtchen, Umformung mit Klammern und Quadraten"
              },
              "typeHint": "Mehrfachauswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-5-ausmultiplizieren-einer-klammer",
          "number": "3.5",
          "title": "Ausmultiplizieren einer Klammer",
          "blocks": [
            {
              "id": "ausmult-flaechenmodell",
              "title": "Das Distributivgesetz am Rechteck zeigen",
              "description": "Zu einem geteilten Rechteck die Flächenterme als Produkt und als Summe angeben.",
              "coverage": "new",
              "levels": {
                "1": "Zahlen als Teilstrecken",
                "2": "a · (b + c) mit Variablen",
                "3": "zu einer Summe (3x + 6) ein passendes Rechteck finden"
              },
              "typeHint": "Rechteck mit beschrifteten Teilstrecken, Lücken in den Teilflächen, Termlücken",
              "digital": "gut"
            },
            {
              "id": "ausmult-einfach",
              "title": "Eine Klammer ausmultiplizieren",
              "description": "Zahlen und Variablen vor oder hinter der Klammer mit jedem Glied multiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "Zahl vor der Klammer",
                "2": "Variable vor der Klammer (x · (3 + y))",
                "3": "Faktor hinter der Klammer mit zwei Variablen ((7c + 3k) · 5c)"
              },
              "typeHint": "Termlücke mit Form „ausmultipliziert“",
              "digital": "gut"
            },
            {
              "id": "ausmult-vorzeichen",
              "title": "Mit negativen Faktoren ausmultiplizieren",
              "description": "Negative Faktoren und Differenzen in der Klammer beachten.",
              "coverage": "new",
              "levels": {
                "1": "−2 · (a + 3)",
                "2": "−3x · (2y − 5)",
                "3": "(−b + 6) · (−bc)"
              },
              "typeHint": "Termlücke mit Form „ausmultipliziert“",
              "digital": "gut"
            },
            {
              "id": "ausmult-potenzen",
              "title": "Ausmultiplizieren mit Potenzen",
              "description": "Produkte wie x · (x + 5y) oder −3x² · (2xy − y) ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "a · (a + 1)",
                "2": "2x · (x² − 3x)",
                "3": "zwei Variablen mit Potenzen"
              },
              "typeHint": "Termlücke mit Form „ausmultipliziert“",
              "digital": "gut"
            },
            {
              "id": "ausmult-tabelle",
              "title": "Mit der Multiplikationstabelle ausmultiplizieren",
              "description": "Faktoren und Klammerglieder in eine Tabelle eintragen und die Teilprodukte ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Zahl · zweigliedrige Klammer",
                "2": "Variable · dreigliedrige Klammer",
                "3": "mehrere Faktoren in Zeilen, alle Ergebnisse"
              },
              "typeHint": "Tabelle mit Termlücken",
              "digital": "gut"
            },
            {
              "id": "ausmult-kopfrechnen",
              "title": "Vorteilhaft im Kopf rechnen",
              "description": "Produkte wie 102 · 46 oder 99 · 28 mit dem Distributivgesetz zerlegen.",
              "coverage": "new",
              "levels": {
                "1": "101 · 23",
                "2": "98 · 15 (Differenz)",
                "3": "1,02 · 350 bzw. passende Zerlegung selbst wählen"
              },
              "typeHint": "Lückentext „(100 + ☐) · 46 = ☐ + ☐ = ☐“",
              "digital": "gut"
            },
            {
              "id": "ausmult-zusammenfassen",
              "title": "Ausmultiplizieren und zusammenfassen",
              "description": "Terme mit mehreren Klammern ausmultiplizieren und gleichartige Glieder zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "2(x + 3) + 4x",
                "2": "3(a − 2) − 2(a + 1)",
                "3": "x(x + 2) − 2x(x − 1) mit Potenzen"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-6-ausklammern",
          "number": "3.6",
          "title": "Ausklammern",
          "blocks": [
            {
              "id": "ausklammern-zahl",
              "title": "Die größte gemeinsame Zahl ausklammern",
              "description": "Den größten gemeinsamen Teiler der Koeffizienten ausklammern.",
              "coverage": "new",
              "levels": {
                "1": "6x + 4y",
                "2": "42x − 35y, 84r + 108s",
                "3": "drei Glieder mit großem ggT"
              },
              "typeHint": "Termlücke mit Form „ausgeklammert“ (Hinweis bei nicht vollständigem Ausklammern)",
              "digital": "gut"
            },
            {
              "id": "ausklammern-variable",
              "title": "Variablen und Potenzen ausklammern",
              "description": "Gemeinsame Variablen und Potenzen (auch zusammen mit Zahlen) ausklammern.",
              "coverage": "new",
              "levels": {
                "1": "ab + ac",
                "2": "6xy − 9x²",
                "3": "x²y − x³y², drei Glieder mit gemeinsamen Potenzen"
              },
              "typeHint": "Termlücke mit Form „ausgeklammert“",
              "digital": "gut"
            },
            {
              "id": "ausklammern-negativ",
              "title": "Negative Faktoren ausklammern",
              "description": "Eine negative Zahl ausklammern, sodass die Klammer möglichst einfach wird.",
              "coverage": "new",
              "levels": {
                "1": "−4a − 6b",
                "2": "−2x + 4",
                "3": "−x² + y² und −0,1rs + 0,3r"
              },
              "typeHint": "Lückentext „−☐ · (☐ + ☐)“ bzw. Termlücke",
              "digital": "gut"
            },
            {
              "id": "ausklammern-luecken",
              "title": "Verdeckte Stellen ergänzen",
              "description": "In einer Gleichung „Summe = Produkt“ die fehlenden Glieder oder Faktoren ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "ein Glied in der Klammer fehlt",
                "2": "Faktor vor der Klammer fehlt",
                "3": "zwei Lücken auf verschiedenen Seiten"
              },
              "typeHint": "Formel-Baustein mit Termlücken",
              "digital": "gut"
            },
            {
              "id": "ausklammern-vollstaendig",
              "title": "Vollständigkeit prüfen",
              "description": "Entscheiden, ob so weit wie möglich ausgeklammert wurde, und ggf. nachholen.",
              "coverage": "new",
              "levels": {
                "1": "Zahl nicht vollständig ausgeklammert",
                "2": "Variable vergessen",
                "3": "Glied „1“ in der Klammer vergessen (3ab + b = b(3a + 1))"
              },
              "typeHint": "Auswahl (vollständig / nicht vollständig), Korrektur als Termlücke",
              "digital": "gut"
            },
            {
              "id": "ausklammern-fehler",
              "title": "Fehler beim Ausklammern finden",
              "description": "Fehler wie −2x − 6 = −2(x − 3) oder 3ab + b = 3b(a + 1) erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Vorzeichen in der Klammer",
                "2": "Faktor steckt noch in der Klammer",
                "3": "Glied ohne gemeinsamen Faktor mit ausgeklammert"
              },
              "typeHint": "Richtig/Falsch mit Korrektur, Probe durch Ausmultiplizieren",
              "digital": "gut"
            },
            {
              "id": "ausklammern-begruenden",
              "title": "Mit Ausklammern begründen",
              "description": "Zahlbehauptungen (Summe dreier aufeinanderfolgender Zahlen ist durch 3 teilbar, n + n² ist gerade) mit einem ausgeklammerten Term begründen.",
              "coverage": "new",
              "levels": {
                "1": "Summe dreier aufeinanderfolgender Zahlen",
                "2": "Summe zweier gerader Zahlen",
                "3": "n + n² = n(n + 1)"
              },
              "typeHint": "Term-Feld, dann Auswahl der Begründung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-7-ausmultiplizieren-von-zwei-klammern",
          "number": "3.7",
          "title": "Ausmultiplizieren von zwei Klammern",
          "blocks": [
            {
              "id": "klammern2-flaechenmodell",
              "title": "Zwei Klammern am Rechteck",
              "description": "Ein in vier Teile zerlegtes Rechteck als Produkt zweier Summen und als Summe von vier Teilflächen schreiben.",
              "coverage": "new",
              "levels": {
                "1": "Zahlen und eine Variable ((x + 2)(x + 3))",
                "2": "vier Variablen",
                "3": "zu einer Summe x² + 5x + 6 das passende Rechteck finden"
              },
              "typeHint": "Rechteck mit Teilstrecken, Lücken in den Teilflächen, Termlücken",
              "digital": "gut"
            },
            {
              "id": "klammern2-tabelle",
              "title": "Mit der Multiplikationstabelle rechnen",
              "description": "Die Glieder beider Klammern in eine Tabelle eintragen, die Teilprodukte ergänzen und zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "2 × 2-Tabelle vorgegeben",
                "2": "Tabelle selbst befüllen",
                "3": "2 × 3-Tabelle (dreigliedrige Klammer)"
              },
              "typeHint": "Tabelle mit Termlücken, dann Termlücke",
              "digital": "gut"
            },
            {
              "id": "klammern2-ausmultiplizieren",
              "title": "Zwei Klammern ausmultiplizieren",
              "description": "Produkte zweier Summen ausmultiplizieren und zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "(x + 2)(x + 3)",
                "2": "(3 + 2d)(2d + 2), zwei Variablen",
                "3": "Potenzen und dreigliedrige Klammer"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "klammern2-vorzeichen",
              "title": "Minuszeichen in beiden Klammern beachten",
              "description": "Produkte mit Differenzen und negativen Gliedern richtig ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "(x − 3)(x + 4)",
                "2": "(2 − p)(q − 4)",
                "3": "(−8r − 5t)(−11t − 9s)"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "klammern2-sachterm",
              "title": "Produkte aus Beschreibungen",
              "description": "Beschreibungen („Vorgänger mal Nachfolger“, „Rechteck, dessen Seiten um 2 cm verlängert werden“) als Produkt aufstellen und ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "Vorgänger mal Nachfolger",
                "2": "vergrößertes Rechteck",
                "3": "Flächenzuwachs als Term angeben"
              },
              "typeHint": "Term-Feld, dann Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "klammern2-fehler",
              "title": "Fehler beim Ausmultiplizieren finden",
              "description": "Vergessene Teilprodukte oder Vorzeichenfehler erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "nur erste mal erste und letzte mal letzte",
                "2": "Vorzeichenfehler",
                "3": "Fehler beim anschließenden Zusammenfassen"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Termlücke",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-8-die-1-binomische-formel",
          "number": "3.8",
          "title": "Die 1. binomische Formel",
          "blocks": [
            {
              "id": "binom1-schema",
              "title": "a und b erkennen",
              "description": "In einem Term der Form (a + b)² die Rollen von a und b benennen und in die Formel einsetzen.",
              "coverage": "new",
              "levels": {
                "1": "(x + 4)²",
                "2": "(2x + 3)²",
                "3": "(−7 + 7m)², Produkte als a oder b (ab + 6)²"
              },
              "typeHint": "Symbol-Schema im Formel-Baustein (a = ☐, b = ☐, dann a² + 2ab + b² mit Lücken)",
              "digital": "gut"
            },
            {
              "id": "binom1-ausmultiplizieren",
              "title": "Mit der 1. binomischen Formel ausmultiplizieren",
              "description": "Quadrate von Summen ohne Zwischenschritte ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "(a + 5)²",
                "2": "(3x + 2y)²",
                "3": "Dezimalzahlen und Brüche ((0,1x + 0,5)², (¼x + ⅔y)²)"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "binom1-faktorisieren",
              "title": "Summen als Quadrat schreiben",
              "description": "Terme wie x² + 6x + 9 mit der Formel als (☐ + ☐)² schreiben.",
              "coverage": "new",
              "levels": {
                "1": "t² + 14t + 49",
                "2": "16s² + 24s + 9",
                "3": "umsortierte Glieder (8a + 4 + 4a²) bzw. nicht umwandelbar erkennen"
              },
              "typeHint": "Termlücke mit Form „Binom“ bzw. Lückentext „(☐ + ☐)²“",
              "digital": "gut"
            },
            {
              "id": "binom1-luecken",
              "title": "Fehlende Glieder ergänzen",
              "description": "In (2 + ☐)² = ☐ + 8t + 4t² fehlende Glieder bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "nur b² fehlt",
                "2": "b und das Mittelglied fehlen",
                "3": "Brüche und zwei Lücken links"
              },
              "typeHint": "Formel-Baustein mit Termlücken",
              "digital": "gut"
            },
            {
              "id": "binom1-kopfrechnen",
              "title": "Quadratzahlen im Kopf berechnen",
              "description": "Quadrate wie 21² oder 43² über (40 + 3)² zerlegen.",
              "coverage": "new",
              "levels": {
                "1": "11² bis 19²",
                "2": "21² bis 99²",
                "3": "10,2² bzw. 105²"
              },
              "typeHint": "Lückentext „(☐ + ☐)² = ☐ + ☐ + ☐ = ☐“",
              "digital": "gut"
            },
            {
              "id": "binom1-fehler",
              "title": "Fehler bei der 1. binomischen Formel finden",
              "description": "Fehler wie (x + 3)² = x² + 9 oder (2a + 2)² = 2a² + 8a + 4 erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Mittelglied vergessen",
                "2": "Mittelglied nicht verdoppelt",
                "3": "Faktor nicht mitquadriert"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Termlücke",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-9-die-2-binomische-formel",
          "number": "3.9",
          "title": "Die 2. binomische Formel",
          "blocks": [
            {
              "id": "binom2-schema",
              "title": "a und b erkennen",
              "description": "Die Rollen von a und b in (a − b)² benennen und die Formel anwenden.",
              "coverage": "new",
              "levels": {
                "1": "(x − 3)²",
                "2": "(3y − 2)²",
                "3": "(−x − 4)² und (2 − 5a)² unterscheiden"
              },
              "typeHint": "Symbol-Schema im Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "binom2-ausmultiplizieren",
              "title": "Mit der 2. binomischen Formel ausmultiplizieren",
              "description": "Quadrate von Differenzen ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "(a − 4)²",
                "2": "(2x − 5y)²",
                "3": "Brüche und Dezimalzahlen"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "binom2-faktorisieren",
              "title": "Summen als Quadrat einer Differenz schreiben",
              "description": "Terme wie x² − 10x + 25 als (☐ − ☐)² schreiben.",
              "coverage": "new",
              "levels": {
                "1": "Mittelglied mit Faktor 2 sichtbar",
                "2": "Koeffizienten vor x²",
                "3": "umsortierte Glieder, 1. oder 2. Formel entscheiden"
              },
              "typeHint": "Termlücke mit Form „Binom“",
              "digital": "gut"
            },
            {
              "id": "binom2-luecken",
              "title": "Fehlende Glieder ergänzen",
              "description": "Lücken in (☐ − 3h)² = 16 − ☐h + ☐h² füllen.",
              "coverage": "new",
              "levels": {
                "1": "letztes Glied fehlt",
                "2": "a und Mittelglied fehlen",
                "3": "Brüche"
              },
              "typeHint": "Formel-Baustein mit Termlücken",
              "digital": "gut"
            },
            {
              "id": "binom2-kopfrechnen",
              "title": "Im Kopf rechnen mit der 2. Formel",
              "description": "Quadrate wie 19² = (20 − 1)² oder 48² = (50 − 2)² berechnen.",
              "coverage": "new",
              "levels": {
                "1": "19², 29²",
                "2": "48², 97²",
                "3": "9,8² bzw. geschickte Wahl zwischen 1. und 2. Formel"
              },
              "typeHint": "Lückentext",
              "digital": "gut"
            },
            {
              "id": "binom2-fehler",
              "title": "Fehler bei der 2. binomischen Formel finden",
              "description": "Vorzeichenfehler ((a − b)² = a² − b², a² − 2ab − b²) erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Mittelglied vergessen",
                "2": "letztes Glied negativ",
                "3": "(−a − b)² gegen (a + b)²"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Termlücke",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-3-10-die-3-binomische-formel",
          "number": "3.10",
          "title": "Die 3. binomische Formel",
          "blocks": [
            {
              "id": "binom3-ausmultiplizieren",
              "title": "Mit der 3. binomischen Formel ausmultiplizieren",
              "description": "Produkte wie (x + 4)(x − 4) oder (2a − 3b)(3b + 2a) ohne Zwischenschritte berechnen.",
              "coverage": "new",
              "levels": {
                "1": "(x + 2)(x − 2)",
                "2": "vertauschte Reihenfolge der Faktoren",
                "3": "Brüche, Produkte als a ((bc − ⅔)(⅔ + bc))"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "binom3-faktorisieren",
              "title": "Differenzen von Quadraten als Produkt schreiben",
              "description": "Terme wie x² − 16 oder 4a² − 9b² als (☐ + ☐)(☐ − ☐) schreiben.",
              "coverage": "new",
              "levels": {
                "1": "x² − 9",
                "2": "25 − x², 4y² − 9",
                "3": "−a² + 36 und x²y² − 4"
              },
              "typeHint": "Termlücke mit Form „Binom“",
              "digital": "gut"
            },
            {
              "id": "binom3-luecken",
              "title": "Fehlende Glieder ergänzen",
              "description": "Lücken in (x + 8)(x − ☐) = ☐ − 64 füllen.",
              "coverage": "new",
              "levels": {
                "1": "eine Lücke",
                "2": "drei Lücken",
                "3": "Dezimalzahlen (☐ + 0,64n² = (2m + ☐)(☐ − 0,8n)) als Stolperstelle „Summe von Quadraten“"
              },
              "typeHint": "Formel-Baustein mit Termlücken",
              "digital": "gut"
            },
            {
              "id": "binom3-kopfrechnen",
              "title": "Produkte im Kopf berechnen",
              "description": "Produkte wie 17 · 13 = (15 + 2)(15 − 2) geschickt berechnen.",
              "coverage": "new",
              "levels": {
                "1": "21 · 19",
                "2": "43 · 37",
                "3": "entscheiden, bei welchen Faktorpaaren der Trick sinnvoll ist"
              },
              "typeHint": "Lückentext",
              "digital": "gut"
            },
            {
              "id": "binom3-flaechenmodell",
              "title": "Die 3. binomische Formel am Quadrat zeigen",
              "description": "Aus einem Quadrat mit ausgeschnittenem kleinem Quadrat durch Umlegen ein Rechteck bilden und die Terme zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Terme a² − b² und (a + b)(a − b) zuordnen",
                "2": "Seitenlängen des Rechtecks als Term angeben",
                "3": "zu (x + 3)(x − 3) eine passende Fläche beschreiben"
              },
              "typeHint": "Figur, Zuordnen (Teilfläche ↔ Term)",
              "digital": "gut"
            },
            {
              "id": "binom3-fehler",
              "title": "Fehler bei der 3. binomischen Formel finden",
              "description": "Fehler wie (x + 1)(x − 1) = x − 1 oder w² − v² = (w² + v²)(w² − v²) erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Quadrate vergessen",
                "2": "Summe statt Differenz",
                "3": "Summe zweier Quadrate „faktorisiert“"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Termlücke",
              "digital": "gut"
            },
            {
              "id": "binom-welche-formel",
              "title": "Die passende binomische Formel wählen",
              "description": "Entscheiden, welche der drei Formeln (oder keine) zu einem Term passt, und sie anwenden.",
              "coverage": "new",
              "levels": {
                "1": "nur die Auswahl",
                "2": "Auswahl und Umformung, auch von rechts nach links",
                "3": "gemischte Serie mit „keine“ (x² + 4x + 16)"
              },
              "typeHint": "Auswahl (1. / 2. / 3. / keine), dann Termlücke",
              "digital": "gut"
            },
            {
              "id": "binom-vereinfachen",
              "title": "Terme mit binomischen Formeln vereinfachen",
              "description": "Summen und Differenzen mehrerer Binome ausmultiplizieren und zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "(a + 1)² − a²",
                "2": "(x + 2)² − (x − 2)²",
                "3": "drei Binome mit Minusklammer"
              },
              "typeHint": "Termlücke mit Form „zusammengefasst“",
              "digital": "gut"
            },
            {
              "id": "binom-gleichungen",
              "title": "Gleichungen mit Binomen lösen",
              "description": "Gleichungen wie (x + 1)² = (x + 3)², die nach dem Ausmultiplizieren linear werden, lösen.",
              "coverage": "new",
              "levels": {
                "1": "(x + 2)² = x² + 12",
                "2": "Binome auf beiden Seiten",
                "3": "Sachaufgabe (Rechteck und Quadrat mit gleicher Fläche)"
              },
              "typeHint": "Umformungskette, Ergebnis x = ☐",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-streifzug-pascal-sches-dreieck",
          "number": "",
          "title": "Streifzug: Pascal'sches Dreieck",
          "blocks": [
            {
              "id": "pascal-dreieck",
              "title": "Das Zahlendreieck ergänzen",
              "description": "Fehlende Zahlen im Pascal'schen Dreieck nach der Bildungsregel ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Zeilen 3 bis 5",
                "2": "Zeilen 6 bis 8, einzelne Lücken",
                "3": "Zeile aus der vorigen komplett ergänzen, Zeilensumme als Kontrolle"
              },
              "typeHint": "Zahlendreieck mit Lücken",
              "digital": "gut"
            },
            {
              "id": "pascal-koeffizienten",
              "title": "Potenzen von Binomen ausmultiplizieren",
              "description": "(a + b)³ und (a + b)⁴ mit den Koeffizienten des Dreiecks ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "(a + b)³",
                "2": "(x + 2)³",
                "3": "(a − b)⁴ mit wechselnden Vorzeichen"
              },
              "typeHint": "Formel-Baustein mit Lücken für Koeffizienten und Hochzahlen",
              "digital": "gut"
            },
            {
              "id": "pascal-muster",
              "title": "Muster im Dreieck entdecken",
              "description": "Zeilensummen, Symmetrie und Diagonalen (natürliche Zahlen, Dreieckszahlen) untersuchen.",
              "coverage": "new",
              "levels": {
                "1": "Zeilensumme der Zeile n",
                "2": "nächste Dreieckszahl",
                "3": "Zusammenhang mit 11ⁿ"
              },
              "typeHint": "Zahleingabe bzw. Auswahl",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k8-3-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-term-zauber",
              "title": "Der Zahlenzauber",
              "description": "Die App errät das Ergebnis, das Kind entzaubert den Trick mit Termen und erfindet die fehlende Zahl für einen eigenen Trick.",
              "coverage": "new",
              "levels": {
                "1": "Ergebnis 3 bis 9, eigener Trick: eine Zahl fehlt",
                "2": "Ergebnis 4 bis 15, eigener Trick: erste Zahl fehlt",
                "3": "Quadratzauber: zwei Zahlen finden"
              },
              "typeHint": "Vermutung, Termlücken, Auswahl der Begründung, Zahlenpaar",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-term-quadrate",
              "title": "Die Rechenwette",
              "description": "Quadrate auf 5 und Produkte um eine Mitte im Kopf rechnen und mit Flächenbildern erklären.",
              "coverage": "new",
              "levels": {
                "1": "Muster finden, nutzen und am Bild sehen",
                "2": "Muster nutzen, Bild, (10n + 5)² und 100 · n(n + 1)",
                "3": "(m − d)(m + d) am Bild, rückwärts zerlegen"
              },
              "typeHint": "Zahlenlücken, Flächenbild, Termlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-term-beet",
              "title": "Der Weg ums Beet",
              "description": "Ist der Unterschied zwischen Außen- und Innenrand beim kleinen Beet oder beim großen Platz größer? Danach die Wegfläche als Term und rückwärts die Beetbreite.",
              "coverage": "new",
              "levels": {
                "1": "quadratisches Beet, Weg ringsum",
                "2": "Beet an der Hauswand, Weg an drei Seiten",
                "3": "rechteckiges Beet, Weg ringsum"
              },
              "typeHint": "Vermutung, Zahlenlücken, Termlücke, Gleichung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-term-domino",
              "title": "Spiel: Term-Domino",
              "description": "Lege gleichwertige Terme zu einer Kette (3(x + 4) und 3x + 12, (x + 3)² und x² + 6x + 9), bis die Rakete startet. Ab Stufe 2 ist die Kette ein Ring mit zwei Enden. Fangsteine sind „fast gleich“, zum Beispiel x² + 9 statt (x + 3)².",
              "coverage": "new",
              "levels": {
                "1": "Kette aus 6 Steinen, eine Klammer ausmultiplizieren und ausklammern, 1 Stein, der fast passt",
                "2": "Kreis aus 8 Steinen, zwei Klammern, 2 Steine, die fast passen",
                "3": "Kreis aus 10 Steinen, binomische Formeln, 3 Steine, die fast passen"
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
      "id": "k8-kapitel-4",
      "number": "4",
      "title": "Lineare Funktionen",
      "sections": [
        {
          "id": "k8-4-1-funktionen",
          "number": "4.1",
          "title": "Funktionen",
          "blocks": [
            {
              "id": "fktbegriff-eindeutig",
              "title": "Eindeutige Zuordnungen erkennen",
              "description": "Entscheiden, ob eine Zuordnung (in Worten oder als Pfeildiagramm) eine Funktion ist, und die Begründung wählen.",
              "coverage": "new",
              "levels": {
                "1": "Pfeildiagramme mit 3 Elementen",
                "2": "Alltagszuordnungen (Person → Geburtstag, Geburtstag → Person)",
                "3": "Richtung vertauscht, Stolperstelle „zwei x haben denselben Wert“ ist erlaubt"
              },
              "typeHint": "Pfeildiagramm bzw. Text, Auswahl (Funktion / keine Funktion) mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "fktbegriff-tabelle-pruefen",
              "title": "Wertetabellen prüfen",
              "description": "Entscheiden, ob eine Wertetabelle zu einer Funktion gehören kann.",
              "coverage": "new",
              "levels": {
                "1": "ein x-Wert doppelt mit verschiedenen y",
                "2": "gleiche y-Werte bei verschiedenen x (ist Funktion)",
                "3": "unsortierte Tabellen mit Brüchen und Dezimalzahlen"
              },
              "typeHint": "Tabelle, Auswahl mit Markieren der widersprechenden Spalten",
              "digital": "gut"
            },
            {
              "id": "fktbegriff-graph-pruefen",
              "title": "Graphen prüfen",
              "description": "Entscheiden, welche Kurven im Koordinatensystem Graphen von Funktionen sind.",
              "coverage": "new",
              "levels": {
                "1": "Gerade gegen senkrechte Linie",
                "2": "Kurven gegen Kreis",
                "3": "Graph mit senkrechtem Stück bzw. mit Sprungstelle"
              },
              "typeHint": "Mehrfachauswahl aus Graph-Kärtchen",
              "digital": "gut"
            },
            {
              "id": "fktbegriff-funktionswert",
              "title": "Funktionswerte berechnen",
              "description": "Zu einer Funktionsgleichung f(x) für gegebene x berechnen, auch mit negativen Zahlen und Brüchen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 3x + 2 für ganze Zahlen",
                "2": "negative Steigung und negative Einsetzungen",
                "3": "Bruchsteigung (f(x) = −¾x − 0,3) und f(x) = x² − 4"
              },
              "typeHint": "Lückentext „f(☐) = ☐“ bzw. Tabelle",
              "digital": "gut"
            },
            {
              "id": "fktbegriff-wertetabelle",
              "title": "Wertetabelle aufstellen und Graph zeichnen",
              "description": "Zu einer Funktionsgleichung eine Wertetabelle anlegen und die Punkte ins Koordinatensystem eintragen.",
              "coverage": "new",
              "levels": {
                "1": "lineare Funktion, x von −2 bis 2",
                "2": "Steigung 0,5 bzw. −1,5",
                "3": "Schritt 0,5, Funktion mit x² (Punkte nicht verbinden, erst Kurve)"
              },
              "typeHint": "Tabelle ausfüllen, dann Punkte setzen (ohne Koordinatenanzeige)",
              "digital": "gut"
            },
            {
              "id": "fktbegriff-ablesen",
              "title": "Werte am Graphen ablesen",
              "description": "Fehlende Koordinaten von Punkten auf einem Graphen ablesen, auch x zu gegebenem y.",
              "coverage": "new",
              "levels": {
                "1": "y zu ganzzahligem x",
                "2": "x zu gegebenem y",
                "3": "Parabel mit zwei x-Werten zum selben y"
              },
              "typeHint": "Koordinatensystem mit Graph, Lücken in Koordinaten (☐ | ☐), Toleranz",
              "digital": "gut"
            },
            {
              "id": "fktbegriff-darstellungen",
              "title": "Darstellungen einer Funktion zuordnen",
              "description": "Wortvorschrift, Funktionsgleichung, Wertetabelle und Graph derselben Funktion einander zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "3 Funktionen, Wort ↔ Gleichung",
                "2": "Tabelle ↔ Graph",
                "3": "4 Funktionen mit ähnlichen Werten (2x − 1 gegen 2(x − 1))"
              },
              "typeHint": "Zuordnen (vier Darstellungen, Graph-Kärtchen)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-4-2-proportionale-funktionen",
          "number": "4.2",
          "title": "Proportionale Funktionen",
          "blocks": [
            {
              "id": "propfkt-erkennen",
              "title": "Proportionale Funktionen erkennen",
              "description": "An Gleichung, Tabelle oder Graph erkennen, ob eine Funktion proportional ist.",
              "coverage": "new",
              "levels": {
                "1": "Gleichungen y = 3x gegen y = 3x + 1",
                "2": "Tabellen mit Quotientenprüfung",
                "3": "Graphen: Gerade knapp neben dem Ursprung, Kurve durch den Ursprung"
              },
              "typeHint": "Zuordnen in zwei Gruppen (proportional / nicht proportional)",
              "digital": "gut"
            },
            {
              "id": "propfkt-steigung-ablesen",
              "title": "Steigung am Graphen ablesen",
              "description": "Mit einem Steigungsdreieck (1 nach rechts, m nach oben bzw. unten) die Steigung bestimmen und die Gleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige positive Steigung",
                "2": "negative Steigung",
                "3": "Bruchsteigung (⅓, −⅔) über ein größeres Steigungsdreieck"
              },
              "typeHint": "Koordinatensystem mit Ursprungsgerade und Steigungsdreieck, Koeffizientenfeld „y = ☐ · x“",
              "digital": "gut"
            },
            {
              "id": "propfkt-punkt",
              "title": "Steigung aus einem Punkt berechnen",
              "description": "Aus einem Punkt P(x | y) ≠ O die Steigung m = y : x bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "P(2 | 6)",
                "2": "P(−1 | 3), P(4 | −2)",
                "3": "P(3 | 2) (Bruch), Punktprobe für einen zweiten Punkt"
              },
              "typeHint": "Koeffizientenfeld „y = ☐ · x“ (Bruch erlaubt)",
              "digital": "gut"
            },
            {
              "id": "propfkt-zeichnen",
              "title": "Graphen proportionaler Funktionen zeichnen",
              "description": "Zu y = m · x die Ursprungsgerade durch (1 | m) bzw. über ein Steigungsdreieck zeichnen.",
              "coverage": "new",
              "levels": {
                "1": "m = 2, m = −1",
                "2": "m = 0,5",
                "3": "m = −⅔ (2 nach rechts reicht nicht, 3 nach rechts)"
              },
              "typeHint": "Gerade im Koordinatensystem durch zwei gesetzte Punkte (ohne Koordinatenanzeige)",
              "digital": "gut"
            },
            {
              "id": "propfkt-steigung-vergleichen",
              "title": "Steigungen vergleichen",
              "description": "Geraden nach der Steilheit ordnen und steigend/fallend zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "drei steigende Geraden ordnen",
                "2": "steigend und fallend gemischt",
                "3": "m = −3 ist steiler als m = 2"
              },
              "typeHint": "Sortieren bzw. Zuordnen (Gleichung ↔ Graph-Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "propfkt-sachkontext",
              "title": "Steigung im Sachkontext deuten",
              "description": "Die Steigung als Preis pro Einheit, Geschwindigkeit oder Gefälle (in %) deuten und nutzen.",
              "coverage": "new",
              "levels": {
                "1": "Preis pro kg aus Gleichung",
                "2": "Straßenschild 8 % → Höhenunterschied auf 500 m",
                "3": "zwei Angebote über die Steigung vergleichen"
              },
              "typeHint": "Auswahl der Bedeutung, Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-4-3-lineare-funktionen",
          "number": "4.3",
          "title": "Lineare Funktionen",
          "blocks": [
            {
              "id": "linfkt-m-b",
              "title": "Steigung und y-Achsenabschnitt ablesen",
              "description": "Aus einer Funktionsgleichung m und b ablesen, auch aus y = 3 − 2x, y = x oder y = 4.",
              "coverage": "new",
              "levels": {
                "1": "y = 2x + 3",
                "2": "y = −x + 2,5 und y = 5 − ½x",
                "3": "y = 4 (m = 0), y = x (b = 0), Gleichung erst umstellen (2y = 4x − 6)"
              },
              "typeHint": "Lückentext „m = ☐, b = ☐“",
              "digital": "gut"
            },
            {
              "id": "linfkt-gleichung-aus-graph",
              "title": "Funktionsgleichung zum Graphen bestimmen",
              "description": "b am Schnittpunkt mit der y-Achse ablesen, m mit einem Steigungsdreieck bestimmen und f(x) = mx + b angeben.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahliges m und b, Steigungsdreieck sichtbar",
                "2": "ohne Steigungsdreieck, negative Steigung",
                "3": "Bruchsteigung, b nicht ganzzahlig (über zwei Gitterpunkte bestimmen)"
              },
              "typeHint": "Koordinatensystem mit Gerade (Steigungsdreieck leicht eingezeichnet), Koeffizientenfelder „f(x) = ☐x + ☐“",
              "digital": "gut"
            },
            {
              "id": "linfkt-zeichnen",
              "title": "Geraden ohne Wertetabelle zeichnen",
              "description": "Zu f(x) = mx + b den Punkt (0 | b) setzen und mit einem Steigungsdreieck einen zweiten Punkt finden.",
              "coverage": "new",
              "levels": {
                "1": "m und b ganzzahlig",
                "2": "m = −1,5 bzw. ½",
                "3": "m = −⅚, b = 2,5 (zwei geschickte Punkte wählen)"
              },
              "typeHint": "Gerade durch zwei gesetzte Punkte (ohne Koordinatenanzeige)",
              "digital": "gut"
            },
            {
              "id": "linfkt-zwei-punkte",
              "title": "Gleichung aus zwei Punkten bestimmen",
              "description": "m = (y₂ − y₁) : (x₂ − x₁) berechnen und b durch Einsetzen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Punkt auf der y-Achse",
                "2": "zwei beliebige ganzzahlige Punkte",
                "3": "Bruch- und Dezimalkoordinaten, Ergebnis mit Bruchsteigung"
              },
              "typeHint": "Lückentext „m = ☐“, dann Koeffizientenfelder",
              "digital": "gut"
            },
            {
              "id": "linfkt-punkt-steigung",
              "title": "Gleichung aus Punkt und Steigung bestimmen",
              "description": "Aus m und einem Punkt den y-Achsenabschnitt berechnen; prüfen, ob weitere Punkte auf der Geraden liegen.",
              "coverage": "new",
              "levels": {
                "1": "A(2 | 3), m = 5",
                "2": "negative Steigung und Koordinaten",
                "3": "Dezimalsteigung, zusätzlich Punktprobe für zwei Punkte"
              },
              "typeHint": "Einsetz-Zeile „☐ = m · ☐ + b“, dann b = ☐; schwer Punktprobe (Auswahl)",
              "digital": "gut"
            },
            {
              "id": "linfkt-tabelle",
              "title": "Wertetabellen linearer Funktionen",
              "description": "Fehlende Werte einer linearen Wertetabelle ergänzen und die Gleichung aus der Tabelle bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "x in Einerschritten, b steht in der Tabelle",
                "2": "Lücken zwischen den Werten, negative Steigung",
                "3": "x-Werte in unregelmäßigen Abständen"
              },
              "typeHint": "Tabelle mit Lücken, dann Koeffizientenfelder",
              "digital": "gut"
            },
            {
              "id": "linfkt-aenderungsrate",
              "title": "Lineare und nicht lineare Zusammenhänge unterscheiden",
              "description": "An Tabellen, Graphen und Sachtexten prüfen, ob die Änderung pro Schritt konstant ist (KC: Steigung als konstante Änderungsrate).",
              "coverage": "new",
              "levels": {
                "1": "Tabellen mit Einerschritten",
                "2": "Sachtexte (Handytarif, Zinseszins, Fallweg)",
                "3": "x-Schritte ungleich, Änderung pro Einheit ausrechnen"
              },
              "typeHint": "Differenzenzeile in der Tabelle ausfüllen, Zuordnen in zwei Gruppen (linear / nicht linear)",
              "digital": "gut"
            },
            {
              "id": "linfkt-parameter",
              "title": "Die Wirkung von m und b beschreiben",
              "description": "Beschreiben, wie sich die Gerade ändert, wenn m oder b verändert wird; parallele Geraden und Geraden durch denselben Punkt erkennen (KC: Parametervariation).",
              "coverage": "new",
              "levels": {
                "1": "nur b ändert sich (Verschiebung)",
                "2": "nur m ändert sich (Geradenbüschel durch (0 | b))",
                "3": "Gleichung einer Parallelen durch einen Punkt bzw. einer Geraden durch denselben y-Achsenabschnitt angeben"
              },
              "typeHint": "Graph-Kärtchen zuordnen bzw. Lückentext mit Auswahl (verschoben nach oben / steiler / gespiegelt)",
              "digital": "gut"
            },
            {
              "id": "linfkt-sachsituation",
              "title": "Lineare Zusammenhänge modellieren",
              "description": "Aus Sachtexten (Grundgebühr plus Preis pro Einheit, abbrennende Kerze, Wasserstand) die Funktionsgleichung aufstellen, Werte berechnen und m und b deuten.",
              "coverage": "new",
              "levels": {
                "1": "Grundgebühr und Preis pro km",
                "2": "Abnahme (Tank, Kerze), Werte vorhersagen",
                "3": "Gleichung aus zwei Messwerten eines Sachtexts (nach 3 min 12 cm, nach 8 min 7 cm)"
              },
              "typeHint": "Koeffizientenfelder, Auswahl der Bedeutung von m und b, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "linfkt-fehler",
              "title": "Fehler bei Funktionsgleichungen finden",
              "description": "Vorgeschlagene Gleichungen zu Graphen prüfen (m und b vertauscht, Vorzeichen, Steigungsdreieck falsch gezählt) und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "m und b vertauscht",
                "2": "Vorzeichen der Steigung",
                "3": "Steigungsdreieck mit ungleichen Achsenschritten falsch ausgezählt"
              },
              "typeHint": "Graph mit vorgeschlagener Gleichung, Richtig/Falsch, Korrektur in Koeffizientenfeldern",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-4-4-nullstellen",
          "number": "4.4",
          "title": "Nullstellen",
          "blocks": [
            {
              "id": "linnull-ablesen",
              "title": "Nullstellen am Graphen ablesen",
              "description": "Die Stelle ablesen, an der eine Gerade die x-Achse schneidet.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Nullstelle",
                "2": "Nullstelle x = 2,5",
                "3": "Näherungswert zwischen Gitterlinien, anschließend rechnerisch prüfen"
              },
              "typeHint": "Koordinatensystem mit Gerade, Zahleingabe mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "linnull-berechnen",
              "title": "Nullstellen berechnen",
              "description": "f(x) = 0 aufstellen und nach x auflösen, Probe machen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 2x − 6",
                "2": "negative Steigung, Dezimalzahlen",
                "3": "Bruchsteigung (f(x) = −⅘x + 3), Funktion ohne Nullstelle (f(x) = 4)"
              },
              "typeHint": "Umformungskette, Ergebnis x = ☐ (Bruch erlaubt)",
              "digital": "gut"
            },
            {
              "id": "linnull-achsen",
              "title": "Schnittpunkte mit beiden Achsen angeben",
              "description": "Den Schnittpunkt mit der y-Achse (0 | b) und mit der x-Achse (Nullstelle | 0) als Punkte angeben.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Werte",
                "2": "Nullstelle mit Komma",
                "3": "Gleichung in der Form x + y − 4 = 0 bzw. Ursprungsgerade (beide Punkte gleich)"
              },
              "typeHint": "Lücken in Koordinaten (☐ | ☐)",
              "digital": "gut"
            },
            {
              "id": "linnull-stelle-zu-wert",
              "title": "Stellen zu gegebenen Funktionswerten bestimmen",
              "description": "Die Stelle x mit f(x) = c grafisch und rechnerisch bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahliges Ergebnis",
                "2": "negatives c",
                "3": "Bruchergebnis und Vergleich mit dem abgelesenen Näherungswert"
              },
              "typeHint": "Koordinatensystem mit Gerade und waagerechter Linie y = c, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "linnull-parameter",
              "title": "Funktionen mit vorgegebener Nullstelle bestimmen",
              "description": "m oder b so wählen, dass die Funktion eine gegebene Nullstelle hat; Funktionen zu Bedingungen aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "b gesucht bei gegebenem m",
                "2": "m gesucht bei gegebenem b",
                "3": "Gerade durch zwei Achsenschnittpunkte (−4 | 0) und (0 | 5); zwei verschiedene Funktionen mit derselben Nullstelle angeben"
              },
              "typeHint": "Koeffizientenfelder, Prüfung durch Einsetzen",
              "digital": "gut"
            },
            {
              "id": "linnull-sachkontext",
              "title": "Nullstellen im Sachkontext deuten",
              "description": "Die Nullstelle als Zeitpunkt „Tank leer“, „Download fertig“ oder „Landung“ berechnen und deuten.",
              "coverage": "new",
              "levels": {
                "1": "Funktion gegeben, Nullstelle deuten",
                "2": "Funktion aus dem Text",
                "3": "Anfangswert erst aus einem späteren Messpunkt zurückrechnen (Fallschirm-Typ)"
              },
              "typeHint": "Koeffizientenfelder (Modell), Zahleingabe mit Einheit, Auswahl der Deutung",
              "digital": "gut"
            },
            {
              "id": "linschnitt-geraden",
              "title": "Schnittpunkte zweier Geraden bestimmen",
              "description": "Den Schnittpunkt grafisch ablesen und rechnerisch durch Gleichsetzen bestimmen; parallele Geraden erkennen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahliger Schnittpunkt ablesen",
                "2": "rechnerisch durch Gleichsetzen",
                "3": "Bruchkoordinaten bzw. parallele Geraden (gleiches m) erkennen"
              },
              "typeHint": "Koordinatensystem mit zwei Geraden, Punkt setzen bzw. Koordinaten-Lücken, Auswahl „kein Schnittpunkt“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-streifzug-ausgleichsgeraden",
          "number": "",
          "title": "Streifzug: Ausgleichsgeraden",
          "blocks": [
            {
              "id": "ausgleich-linear-erkennen",
              "title": "Lineare Zusammenhänge in Punktwolken erkennen",
              "description": "Entscheiden, ob Messpunkte ungefähr auf einer Geraden liegen.",
              "coverage": "new",
              "levels": {
                "1": "deutliche Gerade gegen Kurve",
                "2": "gestreute Punkte",
                "3": "Ausreißer erkennen und bewerten"
              },
              "typeHint": "Streudiagramm-Kärtchen, Auswahl (linear / nicht linear / kein Zusammenhang)",
              "digital": "gut"
            },
            {
              "id": "ausgleich-zeichnen",
              "title": "Ausgleichsgeraden nach Augenmaß legen",
              "description": "Eine Gerade so legen, dass die Punkte möglichst nahe an ihr liegen.",
              "coverage": "new",
              "levels": {
                "1": "5 Punkte fast auf einer Linie",
                "2": "8 gestreute Punkte",
                "3": "Achsen beginnen nicht bei 0 (Jahreszahlen)"
              },
              "typeHint": "Streudiagramm, Gerade durch zwei gesetzte Punkte (Prüfung mit Toleranzband)",
              "digital": "gut"
            },
            {
              "id": "ausgleich-gleichung",
              "title": "Die Gleichung einer Ausgleichsgeraden bestimmen",
              "description": "Zwei geeignete Punkte auf der Geraden wählen und daraus m und b berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Gerade durch zwei Gitterpunkte, b ablesbar",
                "2": "b nicht ablesbar",
                "3": "Dezimalsteigung aus Messwerten (Taschenrechner erlaubt)"
              },
              "typeHint": "Streudiagramm mit eingezeichneter Geraden, Koeffizientenfelder mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "ausgleich-prognose",
              "title": "Mit Ausgleichsgeraden Werte vorhersagen",
              "description": "Werte innerhalb und außerhalb des Messbereichs berechnen und die Vorhersage beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "Wert innerhalb des Messbereichs",
                "2": "x zu einem gewünschten y",
                "3": "weite Vorhersage (Lebenserwartung in 100 Jahren) kritisch beurteilen"
              },
              "typeHint": "Zahleingabe mit Toleranz, Auswahl (verlässlich / fragwürdig)",
              "digital": "gut"
            },
            {
              "id": "ausgleich-regression",
              "title": "Regressionsgerade mit GeoGebra bestimmen und deuten",
              "description": "Zu einer Datentabelle in GeoGebra eine lineare Regression durchführen, m und b der Regressionsgeraden eintragen und im Sachkontext deuten.",
              "coverage": "new",
              "levels": {
                "1": "5 Wertepaare, m und b auf eine Nachkommastelle eintragen",
                "2": "zusätzlich die Steigung deuten (Zentimeter pro Gramm)",
                "3": "mit der Regressionsgeraden einen Wert vorhersagen und mit der eigenen Ausgleichsgeraden nach Augenmaß vergleichen (welche passt besser?)"
              },
              "typeHint": "Regressionsergebnis eintragen (Datentabelle in der Aufgabe, Koeffizientenfelder „y = ☐x + ☐“ mit Toleranz bzw. Rundungsvorgabe), danach Auswahl bzw. Zahleingabe",
              "digital": "eingeschränkt (die Regression selbst rechnen die Kinder in GeoGebra auf dem eigenen Gerät; die App prüft nur das eingetragene Ergebnis, sie bildet keine Rechner-Anzeige nach)"
            }
          ]
        },
        {
          "id": "k8-4-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-lin-bedingung",
              "title": "Torschuss mit Geraden",
              "description": "Von einem Punkt auf der y-Achse ins Tor schießen: passende Steigungen finden, die Pfosten treffen und untersuchen, was mit den Steigungen passiert, wenn das Tor doppelt so weit und breit ist. In Stufe 3 muss der Ball zusätzlich durch ein Loch in der Mauer.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Pfosten-Steigungen, altes und doppelt so weites Tor",
                "2": "Pfosten-Steigungen als Dezimalzahlen",
                "3": "Mauer mit Loch und Tor zugleich, Schatten des Tors auf der Mauer"
              },
              "typeHint": "Zahlenlücken mit Bedingung (mehrere Antworten möglich), Vermutung, Zahlenlücken, Koordinatensystem",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-lin-ausreisser",
              "title": "Welcher Punkt gehört nicht dazu?",
              "description": "Ein Messgerät hat sich verlesen: den falschen Punkt finden und reparieren, die Gerade aufschreiben und knobeln, wie viele Messpunkte man mindestens braucht, um den Fehler sicher zu finden.",
              "coverage": "new",
              "levels": {
                "1": "5 Punkte, ganzzahlige Steigung, ein falscher y-Wert",
                "2": "6 Punkte, auch negative und halbe Steigungen",
                "3": "falscher x- oder y-Wert mit zwei Reparaturen, auch zwei Fehler"
              },
              "typeHint": "Auswahl im Text, Zahlenlücken, Termlücke",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-lin-tarife",
              "title": "Die Karte, die keiner braucht",
              "description": "Drei Karten der Kletterhalle: vermuten, welche nie die billigste ist, mit Zahlen und Graph prüfen und die Karte durch einen neuen Preis retten.",
              "coverage": "new",
              "levels": {
                "1": "Kosten vergleichen, Beitrag für den Treffpunkt aller drei Karten",
                "2": "neuen Jahresbeitrag frei wählen (mehrere richtig)",
                "3": "neuen Preis je Besuch frei wählen (mehrere richtig)"
              },
              "typeHint": "Vermutung, Tabelle, Zahlenlücken mit Bedingung, Koordinatensystem mit Graphen",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-lin-laser",
              "title": "Spiel: Laser-Rätsel",
              "description": "Stelle Steigung m und y-Achsenabschnitt b ein, drehe die Laserkanone und sprenge die Kristallsterne im Koordinatensystem. Zuerst mit Vorschau, dann aus zwei Sternen berechnet, am Ende mit Schutzwänden.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Parameter mit Plus/Minus und Zahlfeld einstellen, Treffer im Koordinatensystem), allein am Tablet",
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
      "id": "k8-kapitel-5",
      "number": "5",
      "title": "Lineare Gleichungssysteme",
      "sections": [
        {
          "id": "k8-5-1-lineare-gleichungen-mit-zwei-variablen",
          "number": "5.1",
          "title": "Lineare Gleichungen mit zwei Variablen",
          "blocks": [
            {
              "id": "lgs-paar-pruefen",
              "title": "Lösungspaare prüfen",
              "description": "Entscheiden, ob ein Zahlenpaar eine Gleichung mit zwei Variablen erfüllt.",
              "coverage": "new",
              "levels": {
                "1": "2x + y = 10 mit natürlichen Zahlen",
                "2": "negative Zahlen",
                "3": "Brüche und vertauschte Reihenfolge (y | x) als Stolperstelle"
              },
              "typeHint": "Einsetz-Zeile, Auswahl (Lösung / keine Lösung)",
              "digital": "gut"
            },
            {
              "id": "lgs-paare-finden",
              "title": "Lösungspaare angeben",
              "description": "Zu vorgegebenem x den passenden y-Wert berechnen bzw. selbst mehrere verschiedene Lösungspaare angeben.",
              "coverage": "new",
              "levels": {
                "1": "x vorgegeben, y berechnen",
                "2": "y vorgegeben, x berechnen",
                "3": "drei verschiedene Paare frei angeben, eines mit negativem x"
              },
              "typeHint": "Tabelle (x | y) bzw. Paar-Lücken mit Prüfung durch Einsetzen (verschiedene Paare)",
              "digital": "gut"
            },
            {
              "id": "lgs-nach-y",
              "title": "Nach y umstellen",
              "description": "Die Gleichung ax + by = c in die Form y = mx + b bringen.",
              "coverage": "new",
              "levels": {
                "1": "x + y = 5",
                "2": "2x − y = 6",
                "3": "4x + 3y = 18 (Bruchsteigung)"
              },
              "typeHint": "Umformungskette bzw. Koeffizientenfelder „y = ☐x + ☐“",
              "digital": "gut"
            },
            {
              "id": "lgs-gerade",
              "title": "Gleichung und Gerade zuordnen",
              "description": "Zu einer Gleichung mit zwei Variablen die Gerade zeichnen oder die passende Gerade auswählen.",
              "coverage": "new",
              "levels": {
                "1": "Achsenschnittpunkte leicht zu finden (x + y = 4)",
                "2": "nach y umstellen, dann zeichnen",
                "3": "Sonderfälle x = 3 bzw. y = −2"
              },
              "typeHint": "Gerade durch zwei gesetzte Punkte bzw. Zuordnen mit Graph-Kärtchen",
              "digital": "gut"
            },
            {
              "id": "lgs-sachgleichung",
              "title": "Sachverhalte als Gleichung mit zwei Variablen",
              "description": "Situationen (Boote mit 3 und 4 Plätzen, Münzen, Zimmer) als Gleichung aufstellen und die Variablen deuten.",
              "coverage": "new",
              "levels": {
                "1": "Anzahl zweier Sorten mit fester Summe",
                "2": "Plätze bzw. Preise (3x + 4y = 28)",
                "3": "Wertangaben in verschiedenen Einheiten (Cent und Euro)"
              },
              "typeHint": "Auswahl der Variablenbedeutung, Gleichungslücke (zwei Variablen)",
              "digital": "gut"
            },
            {
              "id": "lgs-natuerliche-loesungen",
              "title": "Alle sinnvollen Lösungen finden",
              "description": "Alle Lösungspaare aus natürlichen Zahlen einer Sachgleichung systematisch bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Lösungen",
                "2": "drei bis vier Lösungen",
                "3": "Anzahl der Lösungen selbst bestimmen, Randfall 0"
              },
              "typeHint": "Tabelle zum systematischen Probieren, dann Paar-Lücken (Anzahl der Paare vorgegeben oder gefragt)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-5-2-lineare-gleichungssysteme",
          "number": "5.2",
          "title": "Lineare Gleichungssysteme",
          "blocks": [
            {
              "id": "lgs-system-pruefen",
              "title": "Lösungen eines Gleichungssystems prüfen",
              "description": "Prüfen, ob ein Paar beide Gleichungen erfüllt.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlig, erfüllt beide",
                "2": "erfüllt nur eine Gleichung",
                "3": "Brüche in den Gleichungen"
              },
              "typeHint": "Gleichungssystem-Anzeige, Einsetz-Zeilen, Auswahl",
              "digital": "gut"
            },
            {
              "id": "lgs-aufstellen",
              "title": "Gleichungssysteme aufstellen",
              "description": "Aus Sachtexten (Alter, Eintrittspreise, Zahlenrätsel) zwei Gleichungen aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "Summe und Differenz zweier Zahlen",
                "2": "Eintrittspreise für Erwachsene und Kinder",
                "3": "Ziffernrätsel oder Mischungen"
              },
              "typeHint": "Variablenbedeutung wählen, zwei Gleichungslücken (Form „Modell“)",
              "digital": "gut"
            },
            {
              "id": "lgs-grafisch",
              "title": "Gleichungssysteme grafisch lösen",
              "description": "Beide Geraden zeichnen und den Schnittpunkt als Lösung ablesen, dann die Probe machen.",
              "coverage": "new",
              "levels": {
                "1": "beide Gleichungen schon nach y aufgelöst",
                "2": "eine Gleichung erst umstellen",
                "3": "Schnittpunkt nicht ganzzahlig (Näherung und rechnerische Kontrolle)"
              },
              "typeHint": "zwei Geraden durch gesetzte Punkte, dann Lösungspaar (☐ | ☐)",
              "digital": "gut"
            },
            {
              "id": "lgs-grafisch-anzahl",
              "title": "Lösungsanzahl an den Geraden erkennen",
              "description": "Aus der Lage der Geraden (schneidend, parallel, identisch) die Anzahl der Lösungen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Geraden gezeichnet",
                "2": "nur Gleichungen in der Form y = mx + b",
                "3": "Gleichungen in der Form ax + by = c, erst umstellen"
              },
              "typeHint": "Graph-Kärtchen bzw. Gleichungen, Auswahl (eine / keine / unendlich viele)",
              "digital": "gut"
            },
            {
              "id": "lgs-probieren",
              "title": "Gleichungssysteme durch Probieren lösen",
              "description": "Eine Lösung mit einer Tabelle für beide Gleichungen systematisch suchen.",
              "coverage": "new",
              "levels": {
                "1": "Lösung mit kleinen natürlichen Zahlen",
                "2": "negative Lösung",
                "3": "Tabellenblatt-Ansicht, Differenzspalte nutzen"
              },
              "typeHint": "Tabelle (x | y aus I | y aus II), dann Lösungspaar",
              "digital": "gut"
            },
            {
              "id": "lgs-tarifvergleich",
              "title": "Angebote grafisch vergleichen",
              "description": "Zwei lineare Tarife zeichnen, den Schnittpunkt deuten und angeben, wann welches Angebot günstiger ist.",
              "coverage": "new",
              "levels": {
                "1": "Geraden gegeben, Schnittpunkt deuten",
                "2": "Geraden selbst zeichnen",
                "3": "Tarif mit angefangenen Einheiten (Treppe gegen Gerade)"
              },
              "typeHint": "Koordinatensystem mit Achsenbeschriftung, Geraden zeichnen, Auswahl „günstiger bis … / ab …“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-5-3-gleichsetzungs-und-einsetzungsverfahren",
          "number": "5.3",
          "title": "Gleichsetzungs- und Einsetzungsverfahren",
          "blocks": [
            {
              "id": "lgs-gleichsetzen",
              "title": "Mit dem Gleichsetzungsverfahren lösen",
              "description": "Beide Gleichungen nach derselben Variablen auflösen, gleichsetzen, lösen und die zweite Variable berechnen.",
              "coverage": "new",
              "levels": {
                "1": "beide schon nach y aufgelöst",
                "2": "erst umstellen",
                "3": "nach x umstellen günstiger, Bruchlösung"
              },
              "typeHint": "LGS-Umformungskette mit Zwischenzeilen, Ergebnis L = {(☐ | ☐)}",
              "digital": "gut"
            },
            {
              "id": "lgs-einsetzen",
              "title": "Mit dem Einsetzungsverfahren lösen",
              "description": "Einen Term für eine Variable in die andere Gleichung einsetzen und lösen.",
              "coverage": "new",
              "levels": {
                "1": "eine Gleichung schon nach einer Variablen aufgelöst",
                "2": "erst umstellen",
                "3": "Term wie 5y als Ganzes einsetzen, Klammern beim Einsetzen"
              },
              "typeHint": "LGS-Umformungskette, Ergebnis L = {(☐ | ☐)}",
              "digital": "gut"
            },
            {
              "id": "lgs-umstellen-waehlen",
              "title": "Geschickt umstellen",
              "description": "Entscheiden, welche Gleichung nach welcher Variablen am einfachsten aufzulösen ist, und die Umstellung ausführen.",
              "coverage": "new",
              "levels": {
                "1": "Variable mit Koeffizient 1 vorhanden",
                "2": "Koeffizient −1",
                "3": "nur Koeffizienten ungleich 1, Brüche vermeiden"
              },
              "typeHint": "Auswahl (Gleichung und Variable), dann Gleichungslücke (Form „gelöst“)",
              "digital": "gut"
            },
            {
              "id": "lgs-verfahren-waehlen",
              "title": "Das günstigste Verfahren wählen",
              "description": "Vor dem Rechnen begründet zwischen Gleichsetzen, Einsetzen (und Addieren) wählen.",
              "coverage": "new",
              "levels": {
                "1": "beide Gleichungen nach y aufgelöst → Gleichsetzen",
                "2": "eine aufgelöst → Einsetzen",
                "3": "gemischte Serie inklusive Additionsverfahren"
              },
              "typeHint": "Auswahl mit Begründungskärtchen, dann Lösung",
              "digital": "gut"
            },
            {
              "id": "lgs-probe",
              "title": "Probe machen und Lösungsmenge notieren",
              "description": "Ein berechnetes Paar in beide Ausgangsgleichungen einsetzen und die Lösungsmenge korrekt aufschreiben.",
              "coverage": "new",
              "levels": {
                "1": "Probe mit richtiger Lösung",
                "2": "Probe deckt einen Rechenfehler auf",
                "3": "Probe nur in umgeformte Gleichung eingesetzt (Stolperstelle)"
              },
              "typeHint": "Einsetz-Zeilen, Lösungsmengen-Feld für Paare",
              "digital": "gut"
            },
            {
              "id": "lgs-fehler",
              "title": "Fehler in Lösungswegen finden",
              "description": "Vorgerechnete Lösungen prüfen (falsch eingesetzt, Klammer vergessen, zweite Variable vergessen).",
              "coverage": "new",
              "levels": {
                "1": "Klammer beim Einsetzen vergessen",
                "2": "falsche Gleichung eingesetzt",
                "3": "„keine Lösung“ fälschlich gefolgert"
              },
              "typeHint": "fehlerhafte Zeile antippen, richtige Lösung als Paar",
              "digital": "gut"
            },
            {
              "id": "lgs-sachaufgabe",
              "title": "Sachaufgaben rechnerisch lösen",
              "description": "Textaufgaben (Rechtecksumfang, Preise, Ziffernrätsel, Mischungen) mit einem Gleichungssystem lösen und die Lösung deuten.",
              "coverage": "new",
              "levels": {
                "1": "Summe und Differenz",
                "2": "Umfang und Seitenunterschied",
                "3": "zweistellige Zahl aus Quersumme und Ziffernbeziehung"
              },
              "typeHint": "Gleichungslücken (Modell), Lösung als Paar, Antwortsatz mit Lücken",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-streifzug-additionsverfahren",
          "number": "",
          "title": "Streifzug: Additionsverfahren",
          "blocks": [
            {
              "id": "lgs-addition-direkt",
              "title": "Gleichungen addieren",
              "description": "Gleichungen addieren oder subtrahieren, wenn eine Variable schon entgegengesetzte bzw. gleiche Koeffizienten hat.",
              "coverage": "new",
              "levels": {
                "1": "Gegenzahlen bei y",
                "2": "gleiche Koeffizienten, subtrahieren",
                "3": "Gleichungen erst ordnen (Variablen untereinander)"
              },
              "typeHint": "LGS-Umformungskette (Befehl „I + II“ bzw. „I − II“), Lösung als Paar",
              "digital": "gut"
            },
            {
              "id": "lgs-addition-vorbereiten",
              "title": "Gleichungen passend vervielfachen",
              "description": "Den Faktor wählen, mit dem eine oder beide Gleichungen multipliziert werden, damit eine Variable wegfällt.",
              "coverage": "new",
              "levels": {
                "1": "eine Gleichung mit 2 oder 3 multiplizieren",
                "2": "eine Gleichung mit negativer Zahl",
                "3": "beide Gleichungen vervielfachen (kgV der Koeffizienten)"
              },
              "typeHint": "Lückentext „I · ☐, II · ☐“, nächste Zeilen als Gleichungslücken",
              "digital": "gut"
            },
            {
              "id": "lgs-addition-loesen",
              "title": "Gleichungssysteme mit dem Additionsverfahren lösen",
              "description": "Vollständig lösen und die Probe machen.",
              "coverage": "new",
              "levels": {
                "1": "direkt addierbar",
                "2": "eine Gleichung vervielfachen",
                "3": "Brüche bzw. Dezimalzahlen in den Gleichungen"
              },
              "typeHint": "LGS-Umformungskette, Ergebnis L = {(☐ | ☐)}",
              "digital": "gut"
            },
            {
              "id": "lgs-addition-geschickt",
              "title": "Ohne Einzelwerte kombinieren",
              "description": "Aus zwei Angaben (2 Kinder und 2 Erwachsene kosten …, 3 Kinder und 1 Erwachsener kosten …) durch Addieren eine gesuchte Kombination direkt bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Summe beider Angaben ist gesucht",
                "2": "Vielfaches einer Angabe plus die andere",
                "3": "Differenz der Angaben nutzen"
              },
              "typeHint": "Waagen- bzw. Preisbild, Lückentext mit Zwischenschritt „I + II: ☐“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-5-4-sonderfaelle-beim-rechnerischen-loesen",
          "number": "5.4",
          "title": "Sonderfälle beim rechnerischen Lösen",
          "blocks": [
            {
              "id": "lgs-sonderfall-erkennen",
              "title": "Sonderfälle beim Rechnen erkennen",
              "description": "Aus der entstehenden Aussage die Anzahl der Lösungen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Aussage schon gegeben (0 = 5)",
                "2": "selbst rechnen",
                "3": "gemischte Serie mit allen drei Fällen"
              },
              "typeHint": "LGS-Umformungskette bis zur Aussage, Auswahl (eine / keine / unendlich viele)",
              "digital": "gut"
            },
            {
              "id": "lgs-sonderfall-loesungsmenge",
              "title": "Lösungsmengen notieren",
              "description": "L = { }, L = {(x | y) | y = mx + b} bzw. L = {(☐ | ☐)} angeben.",
              "coverage": "new",
              "levels": {
                "1": "keine Lösung",
                "2": "unendlich viele Lösungen, Geradengleichung angeben",
                "3": "gemischt, Gleichungen erst umformen"
              },
              "typeHint": "Lösungsmengen-Feld für Paare (mit Koeffizientenfeldern bei unendlich vielen)",
              "digital": "gut"
            },
            {
              "id": "lgs-sonderfall-bilden",
              "title": "Zweite Gleichungen passend ergänzen",
              "description": "Zu einer gegebenen Gleichung eine zweite finden, sodass das System keine, genau eine oder unendlich viele Lösungen hat.",
              "coverage": "new",
              "levels": {
                "1": "unendlich viele Lösungen (Vielfaches)",
                "2": "keine Lösung",
                "3": "genau eine vorgegebene Lösung erzwingen"
              },
              "typeHint": "Koeffizientenfelder „☐x + ☐y = ☐“, Prüfung durch Lösen",
              "digital": "gut"
            },
            {
              "id": "lgs-sonderfall-lage",
              "title": "Rechnung und Geradenlage zuordnen",
              "description": "Ohne vollständige Rechnung über Steigung und y-Achsenabschnitt entscheiden, ob sich die Geraden schneiden, parallel sind oder aufeinanderliegen.",
              "coverage": "new",
              "levels": {
                "1": "Gleichungen in der Form y = mx + b",
                "2": "eine Gleichung in der Form ax + by = c",
                "3": "Vielfache erkennen (4x + 6y = 12 und −2x − 3y = −6)"
              },
              "typeHint": "Zuordnen (Gleichungssystem ↔ Lagebild)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-5-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-lgs-zahlen",
              "title": "Zahlendreieck und Zahlenviereck",
              "description": "Verdeckte Zahlen in den Ecken finden, wenn auf den Seiten ihre Summen stehen. Warum geht das beim Dreieck eindeutig und beim Viereck nicht?",
              "coverage": "new",
              "levels": {
                "1": "Dreieck, Summe aller Ecken mit einem Trick",
                "2": "Dreieck und Viereck mit mehreren Lösungen",
                "3": "fehlende Seite im Viereck bestimmen und Lösungen zählen"
              },
              "typeHint": "Skizze, Zahlenlücken, Tabelle, Vermutung, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-lgs-huehner",
              "title": "Hühner und Kaninchen",
              "description": "Tiere und Beine erst mit einem Trick ohne x und y knobeln, dann sehen, dass das Gleichungssystem genau diesen Trick rechnet. In Stufe 1 und 2 zum Schluss: Welche Beinzahlen sind überhaupt möglich?",
              "coverage": "new",
              "levels": {
                "1": "Tiere mit 2 und 4 Beinen, Trick und Gleichungen",
                "2": "Fahrräder und Dreiräder",
                "3": "mit Spinnen, mögliche Herden zählen"
              },
              "typeHint": "Zahlenlücken, Gleichungslücken (aufstellen), Auswahl, Denkbild als Tipp",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-lgs-sonderfall",
              "title": "Keine, eine oder unendlich viele Lösungen",
              "description": "Ein System ohne Lösung umbauen: immer nur eine Zahl ändern, um unendlich viele Lösungen oder einen Schnittpunkt zu erzeugen, und herausfinden, was mit welcher Zahl unmöglich ist.",
              "coverage": "new",
              "levels": {
                "1": "Gleichung II ist das Doppelte von I",
                "2": "Gleichung II ist das 2-, 3- oder 4-Fache von I, auch negative Zahlen",
                "3": "zusätzlich die eine Zahl vor x finden, bei der es nicht genau eine Lösung gibt"
              },
              "typeHint": "Punkte setzen im Koordinatensystem, Auswahl im Text, Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-lgs-mischung",
              "title": "Die Goldwaage",
              "description": "Zwei Goldlegierungen mischen: vermuten, rechnen und an der Waage selbst entdecken, wie Abstände und Massen zusammenhängen. Dann nur noch mit der Waage rechnen.",
              "coverage": "new",
              "levels": {
                "1": "100 g, Anteile in Zehnerschritten",
                "2": "100 bis 300 g, Anteile in Fünferschritten",
                "3": "zusätzlich rückwärts den Goldanteil der Mischung bestimmen"
              },
              "typeHint": "Skizze der Waage, Vermutung, Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-piratenkarte",
              "title": "Spiel: Piratenkarte",
              "description": "Zwei Hinweise sind Gleichungen mit x und y, der Schatz liegt auf beiden Linien. Punkte ausrechnen, als Pflöcke selbst ins Gitter stecken und graben. Wer ohne Seile wettet, bekommt dreifache Münzen. Auf der Nebelkarte muss gleichgesetzt oder eingesetzt werden.",
              "coverage": "new",
              "levels": {
                "1": "beide Hinweise als y = mx + t mit ganzen Zahlen, Schnittpunkt auf einem Gitterpunkt",
                "2": "Steigungen mit Brüchen, Hinweise auch als ax + by = c",
                "3": "auch Karten ohne Schatz und mit unendlich vielen Schatzplätzen"
              },
              "typeHint": "Spiel (selbst berechnete Punkte ins Gitter stecken, Linien werden gespannt, am Schnittpunkt graben), allein am Tablet",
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
      "id": "k8-kapitel-6",
      "number": "6",
      "title": "Mehrstufige Zufallsexperimente",
      "sections": [
        {
          "id": "k8-6-1-baumdiagramme",
          "number": "6.1",
          "title": "Baumdiagramme",
          "blocks": [
            {
              "id": "mstufig-zaehlen",
              "title": "Möglichkeiten mit der Produktregel zählen",
              "description": "Die Anzahl der Kombinationen (Kleidung, Menüs, Abos) als Produkt der Möglichkeiten je Stufe berechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Stufen",
                "2": "drei Stufen",
                "3": "Veränderung der Anzahl, wenn eine Möglichkeit dazukommt"
              },
              "typeHint": "Lückentext „☐ · ☐ · ☐ = ☐“",
              "digital": "gut"
            },
            {
              "id": "mstufig-baum-ergaenzen",
              "title": "Baumdiagramme vervollständigen",
              "description": "Fehlende Beschriftungen in einem Baumdiagramm ergänzen und Pfade als Ergebnisse notieren.",
              "coverage": "new",
              "levels": {
                "1": "zweistufig, gleiche Äste",
                "2": "dreistufig (Münze dreimal)",
                "3": "ungleiche Äste (nach Auswahl fällt eine Möglichkeit weg)"
              },
              "typeHint": "Baumdiagramm mit Auswahl-Lücken an Knoten, Zahleingabe (Anzahl der Pfade)",
              "digital": "gut"
            },
            {
              "id": "mstufig-pfade-zaehlen",
              "title": "Pfade mit einer Bedingung zählen",
              "description": "Im Baumdiagramm alle Pfade zu einem Ereignis finden und zählen („genau zweimal Kopf“, „zuerst Blau“).",
              "coverage": "new",
              "levels": {
                "1": "zweistufig",
                "2": "dreistufig",
                "3": "„mindestens einmal“"
              },
              "typeHint": "Baumdiagramm, Pfade antippen (Mehrfachauswahl), Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "mstufig-ohne-wiederholung",
              "title": "Auswahl ohne Wiederholung",
              "description": "Anzahlen bestimmen, wenn eine Wahl die nächsten Möglichkeiten einschränkt (Sprecher und Vertreter, Siegerplätze, Reihenfolgen).",
              "coverage": "new",
              "levels": {
                "1": "3 Personen auf 2 Posten",
                "2": "Plätze 1 bis 3 bei 8 Läufern",
                "3": "Stolperstelle 20 · 20 statt 20 · 19, Reihenfolge von 5 Dingen"
              },
              "typeHint": "Lückentext mit Produkt, Richtig/Falsch zu einer Stolperstelle",
              "digital": "gut"
            },
            {
              "id": "mstufig-codes",
              "title": "Codes und Zahlen bilden",
              "description": "Anzahl von Zahlenschloss-Codes, mehrstelligen Zahlen aus Ziffern mit und ohne Wiederholung bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "dreistelliges Schloss mit Ziffern 0 bis 9",
                "2": "Ziffern nur einmal",
                "3": "Bedingungen (gerade Zahl, erste Ziffer nicht 0)"
              },
              "typeHint": "Zahleingabe, leicht mit Produktgerüst",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-6-2-wahrscheinlichkeiten-bei-baumdiagrammen",
          "number": "6.2",
          "title": "Wahrscheinlichkeiten bei Baumdiagrammen",
          "blocks": [
            {
              "id": "mstufig-aeste-beschriften",
              "title": "Wahrscheinlichkeiten an die Äste schreiben",
              "description": "Zu Glücksrädern, Urnen und Würfeln die Astwahrscheinlichkeiten eintragen; unter jeder Verzweigung ist die Summe 1.",
              "coverage": "new",
              "levels": {
                "1": "Münze und Glücksrad mit gleichen Feldern",
                "2": "Glücksrad mit ungleichen Feldern, dreistufig",
                "3": "fehlende Äste über „Summe 1“ ergänzen"
              },
              "typeHint": "Baumdiagramm mit Bruch-Lücken an den Ästen, Glücksrad bzw. Urne als Anzeige",
              "digital": "gut"
            },
            {
              "id": "mstufig-pfadmultiplikation",
              "title": "Pfadwahrscheinlichkeiten berechnen",
              "description": "Die Wahrscheinlichkeit eines zusammengesetzten Ergebnisses mit der Pfadmultiplikationsregel berechnen.",
              "coverage": "new",
              "levels": {
                "1": "zweistufig mit Brüchen",
                "2": "Dezimalwahrscheinlichkeiten (Trefferquote 0,6)",
                "3": "dreistufig, Ergebnis in Prozent"
              },
              "typeHint": "Baumdiagramm, Lückentext „P(…) = ☐ · ☐ = ☐“ (Bruch, Dezimalzahl oder Prozent)",
              "digital": "gut"
            },
            {
              "id": "mstufig-pfadaddition",
              "title": "Wahrscheinlichkeiten von Ereignissen berechnen",
              "description": "Mehrere Pfade zu einem Ereignis finden und ihre Wahrscheinlichkeiten addieren.",
              "coverage": "new",
              "levels": {
                "1": "zwei Pfade („einmal Rot, einmal Blau“)",
                "2": "„genau zweimal“ in drei Stufen",
                "3": "„mindestens einmal“ über viele Pfade, Kontrolle über Gesamtsumme 1"
              },
              "typeHint": "Baumdiagramm, Pfade antippen, Summe als Lückentext",
              "digital": "gut"
            },
            {
              "id": "mstufig-zuruecklegen",
              "title": "Ziehen mit und ohne Zurücklegen",
              "description": "Erkennen, wie sich die Astwahrscheinlichkeiten auf der zweiten Stufe ändern, wenn nicht zurückgelegt wird (KC).",
              "coverage": "new",
              "levels": {
                "1": "mit Zurücklegen",
                "2": "ohne Zurücklegen, Äste der zweiten Stufe",
                "3": "Vergleich beider Wahrscheinlichkeiten für dasselbe Ereignis (Lose ziehen)"
              },
              "typeHint": "Urne, zwei Baumdiagramme mit Bruch-Lücken, Auswahl",
              "digital": "gut"
            },
            {
              "id": "mstufig-haeufigkeitsbaum",
              "title": "Pfadregeln mit absoluten Häufigkeiten begründen",
              "description": "Einen Baum mit erwarteten Anzahlen (von 600 Versuchen …) ausfüllen und daraus die Pfadregeln nachvollziehen (KC).",
              "coverage": "new",
              "levels": {
                "1": "zweistufig mit 100 Versuchen",
                "2": "600 Versuche, Brüche ⅓ und ½",
                "3": "Anteil eines Ereignisses aus mehreren Endknoten bestimmen und mit der Pfadregel vergleichen"
              },
              "typeHint": "Baumdiagramm mit Zahlen-Lücken an Knoten, dann Anteil als Bruch",
              "digital": "gut"
            },
            {
              "id": "mstufig-prognose",
              "title": "Absolute Häufigkeiten prognostizieren",
              "description": "Aus einer Wahrscheinlichkeit die erwartete Anzahl in n Durchführungen vorhersagen und mit simulierten Ergebnissen vergleichen (KC).",
              "coverage": "new",
              "levels": {
                "1": "Erwartung bei 100 Durchführungen",
                "2": "Erwartung bei 360 zweistufigen Versuchen",
                "3": "Streuung der Ergebnisse mehrerer Simulationen beurteilen (Gesetz der großen Zahlen)"
              },
              "typeHint": "Zahleingabe, danach Zufallsgenerator (n Durchführungen), Auswahl zur Abweichung",
              "digital": "gut"
            },
            {
              "id": "mstufig-fehler",
              "title": "Fehler in Baumdiagrammen finden",
              "description": "Fehler wie addierte statt multiplizierte Pfadwahrscheinlichkeiten oder Astsummen ungleich 1 erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Astsumme ungleich 1",
                "2": "Pfad addiert statt multipliziert",
                "3": "ohne Zurücklegen, aber Äste unverändert übernommen"
              },
              "typeHint": "fehlerhafte Stelle antippen, Korrektur als Lücke",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-6-3-sinnvoller-umgang-mit-baumdiagrammen",
          "number": "6.3",
          "title": "Sinnvoller Umgang mit Baumdiagrammen",
          "blocks": [
            {
              "id": "mstufig-verkuerzt",
              "title": "Verkürzte Baumdiagramme nutzen",
              "description": "Ergebnisse zusammenfassen (z. B. „Treffer“ / „kein Treffer“) und die Astwahrscheinlichkeiten dazu angeben.",
              "coverage": "new",
              "levels": {
                "1": "Würfel „6 / keine 6“, zweistufig",
                "2": "Glücksrad mit 10 Feldern, zweimal",
                "3": "dreistufig, „genau zweimal 6“"
              },
              "typeHint": "verkürztes Baumdiagramm mit Lücken, Lückentext",
              "digital": "gut"
            },
            {
              "id": "mstufig-teilbaum",
              "title": "Nur die nötigen Pfade betrachten",
              "description": "Entscheiden, welche Pfade für ein Ereignis nötig sind, und nur diese berechnen.",
              "coverage": "new",
              "levels": {
                "1": "„jedes Mal 6“ bei viermal Würfeln",
                "2": "„genau einmal Rot“ in drei Stufen",
                "3": "Ereignis mit vielen Pfaden: geschickter Weg über das Gegenereignis"
              },
              "typeHint": "Auswahl der nötigen Pfade (als Ergebnis-Kärtchen), dann Lückentext",
              "digital": "gut"
            },
            {
              "id": "mstufig-gegenereignis",
              "title": "Mit dem Gegenereignis rechnen",
              "description": "„Mindestens einmal“ über 1 − P(nie) berechnen.",
              "coverage": "new",
              "levels": {
                "1": "zweistufig",
                "2": "dreistufig",
                "3": "Anzahl der Durchführungen, damit die Wahrscheinlichkeit über 50 % liegt (Taschenrechner erlaubt)"
              },
              "typeHint": "Lückentext „P(mindestens einmal) = 1 − ☐ = ☐“",
              "digital": "gut"
            },
            {
              "id": "mstufig-reihenfolge",
              "title": "Wahrscheinlichkeit beim Raten von Reihenfolgen",
              "description": "Die Wahrscheinlichkeit bestimmen, eine Reihenfolge oder Zuordnung zufällig richtig zu raten.",
              "coverage": "new",
              "levels": {
                "1": "3 Dinge ordnen",
                "2": "5 Dinge ordnen",
                "3": "nur die ersten beiden Plätze richtig"
              },
              "typeHint": "Lückentext mit Produkt, Bruch-Lücke",
              "digital": "gut"
            },
            {
              "id": "mstufig-simulation",
              "title": "Mehrstufige Zufallsversuche simulieren",
              "description": "Einen mehrstufigen Versuch mit dem Zufallsgenerator oft wiederholen, die relative Häufigkeit eines Ereignisses bestimmen und mit der berechneten Wahrscheinlichkeit vergleichen (KC).",
              "coverage": "new",
              "levels": {
                "1": "zweimal Münze, 50 Durchführungen",
                "2": "Würfel „Pasch“, 200 Durchführungen",
                "3": "Urne ohne Zurücklegen, Simulation und Rechnung vergleichen"
              },
              "typeHint": "Zufallsgenerator (Würfel, Münze, Urne, mehrstufig), Strichliste, Zahleingabe, Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k8-streifzug-bananensuche",
          "number": "",
          "title": "Streifzug: Bananensuche",
          "blocks": [
            {
              "id": "bananen-differenzen",
              "title": "Wahrscheinlichkeiten von Augendifferenzen und Augensummen bestimmen",
              "description": "Die Ergebnistabelle zweier Würfel ausfüllen und die Wahrscheinlichkeit jeder Differenz 0 bis 5 bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle teilweise vorgegeben",
                "2": "ganze Tabelle, Wahrscheinlichkeiten",
                "3": "Augensumme statt Differenz (Variante)"
              },
              "typeHint": "6 × 6-Tabelle mit Lücken, dann Bruch-Lücken je Differenz",
              "digital": "gut"
            },
            {
              "id": "bananen-verteilung",
              "title": "Eine günstige Verteilung wählen",
              "description": "12 Bananen so auf die Inseln verteilen, dass sie zu den Wahrscheinlichkeiten passen, und Verteilungen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "beste von drei Verteilungen wählen",
                "2": "Verteilung selbst angeben",
                "3": "Spielverlauf simulieren und zwei Verteilungen vergleichen"
              },
              "typeHint": "Zahleingaben je Insel (Summe 12, Prüfung über Abweichung zur Erwartung) bzw. Auswahl der besten Verteilung",
              "digital": "gut"
            },
            {
              "id": "bananen-varianten",
              "title": "Spielvarianten untersuchen",
              "description": "Wie ändern sich die Wahrscheinlichkeiten mit anderen Würfeln (Tetraeder, gemischte Würfel)?",
              "coverage": "new",
              "levels": {
                "1": "zwei Tetraederwürfel",
                "2": "Tetraeder und Spielwürfel",
                "3": "Differenz, die gar nicht mehr möglich ist, erkennen"
              },
              "typeHint": "Ergebnistabelle mit Lücken, Zahleingabe",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k8-6-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-zuf-wege",
              "title": "Der abgenutzte Türcode",
              "description": "An einem Türschloss glänzen die benutzten Tasten. Wie viele Codes sind möglich? Überraschung: Weniger Tasten können mehr Codes bedeuten.",
              "coverage": "new",
              "levels": {
                "1": "3 Ziffern, 3 oder 2 glänzende Tasten",
                "2": "4 Ziffern, 4, 3 oder 2 glänzende Tasten",
                "3": "5 Ziffern, 2 bis 5 glänzende Tasten vergleichen"
              },
              "typeHint": "Skizze Tastenfeld, Vermutung, Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zuf-mindestens",
              "title": "Die Würfelwette",
              "description": "Zwei Wetten, die beide „eigentlich 100 %“ versprechen: erst schätzen, dann über das Gegenteil rechnen und vergleichen. In Stufe 3 die berühmten Wetten des Chevalier de Méré.",
              "coverage": "new",
              "levels": {
                "1": "Münze gegen Glücksrad: welche Wette ist besser, wie oft muss man aufholen",
                "2": "zwei Glücksräder mit 3 und 4 Feldern",
                "3": "4 Würfe gegen 24 Würfe mit zwei Würfeln, klein anfangen und entscheiden"
              },
              "typeHint": "Vermutung, Bruchlücken, Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zuf-fair",
              "title": "Ist das fair?",
              "description": "Zwei Kugeln aus der Urne: erst aus dem Bauch entscheiden, dann rechnen und selbst faire Urnen finden. Am Ende zeigt sich ein Zahlenmuster.",
              "coverage": "new",
              "levels": {
                "1": "kleine Urnen, die zweite faire Urne mit 3 roten Kugeln",
                "2": "beide fairen Urnen mit 6 roten Kugeln",
                "3": "beide fairen Urnen mit 10 roten Kugeln und die Reihe fortsetzen"
              },
              "typeHint": "Skizze der Urne, Vermutung, Bruchlücken, Zahlenlücken mit Bedingung, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zuf-pascal",
              "title": "Wege zur Eisdiele",
              "description": "Kürzeste Wege im Straßennetz zählen und dabei das Pascal’sche Dreieck selbst entdecken, eine Baustelle umgehen und die Münzwurf-Wahrscheinlichkeit bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "kleine Netze, zusammen 5 oder 6 Blöcke",
                "2": "Netze mit zusammen 6 oder 7 Blöcken",
                "3": "Netze mit zusammen 8 Blöcken"
              },
              "typeHint": "Skizze Straßennetz, Vermutung, Tabelle mit Zahlenlücken, Zahlenlücke, Bruchlücke",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-kugelbahn-prognose",
              "title": "Spiel: Kugelbahn-Prognose",
              "description": "Kugeln fallen durch Weichen in Fächer. Berechne mit den Pfadregeln, wie viele von n Kugeln in ein Fach fallen. Stimmt die Rechnung, wählst du einen Fangkorb um deine Prognose und siehst dem Kugelregen zu.",
              "coverage": "new",
              "levels": {
                "1": "faire Weichen (1/2 zu 1/2), erst zwei, dann drei Reihen",
                "2": "Weichen mit 1/3 zu 2/3, zwei Reihen",
                "3": "drei Reihen mit verschiedenen Weichen hintereinander, auch zwei Fächer zusammen"
              },
              "typeHint": "Spiel (Kugelbahn mit Weg zum Antippen, Zahleingabe der Prognose, Fangkorb und Kugelregen), allein am Tablet",
              "digital": "gut (gewertet wird die Rechnung, nicht der Zufall)",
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
