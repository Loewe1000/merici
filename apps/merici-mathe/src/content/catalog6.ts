// AUTOMATISCH ERZEUGT aus docs/KATALOG-KLASSE-6.md – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.
// Nur Struktur, Titel und eigene Kurzbeschreibungen.
import type { Book } from "./types";

export const klasse6: Book = {
  "id": "klasse-6",
  "title": "Mathematik Klasse 6",
  "grade": 6,
  "chapters": [
    {
      "id": "f6-kapitel-1",
      "number": "1",
      "title": "Brüche und Dezimalzahlen",
      "sections": [
        {
          "id": "f6-1-1-anteile-von-einem-ganzen-brueche",
          "number": "1.1",
          "title": "Anteile von einem Ganzen – Brüche",
          "blocks": [
            {
              "id": "f6-bruch-anteil-ablesen",
              "title": "Gefärbten Anteil als Bruch angeben",
              "description": "An zerlegten Rechtecken, Kreisen und Quadraten Zähler und Nenner des gefärbten Anteils bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "genau ein Teil gefärbt (Stammbruch)",
                "2": "mehrere Teile gefärbt, auch zweite Farbe angeben",
                "3": "Zerlegung nicht vollständig eingezeichnet, gleich große Teile erst erschließen"
              },
              "typeHint": "Zahleingabe (Bruchfeld Zähler/Nenner)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-anteil-faerben",
              "title": "Bruchteile einer Figur färben",
              "description": "In einer Rasterfigur (z. B. Rechteck 12 × 5 Kästchen) den angegebenen Anteil einfärben.",
              "coverage": "new",
              "levels": {
                "1": "Stammbrüche wie 1/2, 1/3, 1/4",
                "2": "Nichtstammbrüche wie 3/5, 5/6",
                "3": "Nenner, die die Kästchenzahl nicht direkt teilen, oder passende Figur für einen Bruch auswählen"
              },
              "typeHint": "Kästchen im Gitter färben",
              "digital": "gut (Zeichnen im Heft wird durch Rasterfigur ersetzt)"
            },
            {
              "id": "f6-bruch-darstellung-pruefen",
              "title": "Bruchdarstellungen auf Richtigkeit prüfen",
              "description": "Entscheiden, ob eine Figur den Bruch korrekt zeigt (gleich große Teile? richtiger Zähler?).",
              "coverage": "new",
              "levels": {
                "1": "offensichtlich ungleich große Teile",
                "2": "falsch gezählter Zähler oder Nenner",
                "3": "gleiche Anteile in verschieden aussehenden Figuren erkennen"
              },
              "typeHint": "Richtig/Falsch, Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-ergaenzen-ganzes",
              "title": "Anteile zu einem Ganzen ergänzen",
              "description": "Angeben, wie viele Teile ein Ganzes ergeben und welcher Anteil bis zum Ganzen fehlt.",
              "coverage": "new",
              "levels": {
                "1": "wie viele Achtel/Zehntel sind ein Ganzes",
                "2": "fehlenden Anteil zu 3/8 o. Ä. bestimmen",
                "3": "Sachsituation mit gegessenen Kuchenstücken"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-stammbrueche-vergleichen",
              "title": "Anteile vom gleichen Ganzen vergleichen",
              "description": "Mithilfe von Bildern entscheiden, welcher Anteil größer ist (z. B. Drittel oder Viertel einer Pizza).",
              "coverage": "new",
              "levels": {
                "1": "zwei Stammbrüche",
                "2": "4/5 gegen 5/6 mit Bildhilfe",
                "3": "drei Anteile ordnen, Anteil vs. Stückzahl unterscheiden"
              },
              "typeHint": "Auswahl (Single Choice)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-ganzes-rekonstruieren",
              "title": "Eine Teilfläche zum Ganzen ergänzen",
              "description": "Eine Fläche stellt einen gegebenen Bruchteil dar; das zugehörige Ganze auf dem Raster ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Fläche ist 1/2",
                "2": "Fläche ist 1/3 oder 1/4",
                "3": "Fläche ist 3/4 (Nichtstammbruch)"
              },
              "typeHint": "Kästchen im Gitter färben",
              "digital": "eingeschränkt (mehrere Lösungen, Prüfung nur über Kästchenanzahl)"
            },
            {
              "id": "f6-bruch-anteil-sachsituation",
              "title": "Anteile in Sachsituationen bestimmen",
              "description": "Aus Texten zu geteilten Kuchen, Riegeln o. Ä. den Anteil einer Person als Bruch angeben.",
              "coverage": "new",
              "levels": {
                "1": "gleichmäßiges Teilen",
                "2": "Anteil mehrerer Personen zusammen",
                "3": "Verhältnisangaben („doppelt so viel wie …“)"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-1-2-unechte-brueche-und-gemischte-zahlen",
          "number": "1.2",
          "title": "Unechte Brüche und gemischte Zahlen",
          "blocks": [
            {
              "id": "f6-gemischt-echt-unecht",
              "title": "Echte und unechte Brüche unterscheiden",
              "description": "Brüche und gemischte Zahlen nach Größe relativ zu 1 bzw. 2 einsortieren.",
              "coverage": "new",
              "levels": {
                "1": "echt/unecht",
                "2": "kleiner 1 / zwischen 1 und 2 / größer 2",
                "3": "Mischung aus Brüchen und gemischten Zahlen"
              },
              "typeHint": "Zuordnen (Gruppen)",
              "digital": "gut"
            },
            {
              "id": "f6-gemischt-bild-ablesen",
              "title": "Dargestellte Mengen als gemischte Zahl angeben",
              "description": "Aus Bildern (mehrere Ganze plus Teil) gemischte Zahl und unechten Bruch ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Halbe",
                "2": "Drittel/Viertel",
                "3": "Achtel, mehrere Ganze"
              },
              "typeHint": "Zahleingabe (gemischte Zahl + Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "f6-gemischt-in-unecht",
              "title": "Gemischte Zahlen in unechte Brüche umwandeln",
              "description": "Ganze in Bruchteile umrechnen und den Rest addieren.",
              "coverage": "new",
              "levels": {
                "1": "kleine Nenner, 1–2 Ganze",
                "2": "Nenner bis 12, mehrere Ganze",
                "3": "Nenner 100 oder 1000"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "f6-gemischt-aus-unecht",
              "title": "Unechte Brüche in gemischte Zahlen umwandeln",
              "description": "Enthaltene Ganze bestimmen, Rest als echten Bruch angeben.",
              "coverage": "new",
              "levels": {
                "1": "Nenner 2–4",
                "2": "Nenner bis 12",
                "3": "Nenner 100, dreistellige Zähler"
              },
              "typeHint": "Zahleingabe (gemischte Zahl)",
              "digital": "gut"
            },
            {
              "id": "f6-gemischt-natuerliche-zahl",
              "title": "Natürliche Zahlen als Brüche erkennen und schreiben",
              "description": "Prüfen, ob ein unechter Bruch eine natürliche Zahl darstellt, und natürliche Zahlen mit vorgegebenem Nenner schreiben.",
              "coverage": "new",
              "levels": {
                "1": "Bruch wie 6/3 als Zahl angeben",
                "2": "Zahl mit Nenner 4 oder 10 schreiben",
                "3": "entscheiden, ob Zähler Vielfaches des Nenners ist"
              },
              "typeHint": "Zahleingabe, Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "f6-gemischt-luecken",
              "title": "Lücken in Umwandlungsgleichungen ergänzen",
              "description": "Fehlende Zähler, Nenner oder Ganze in Gleichungen zwischen gemischter Zahl und unechtem Bruch einsetzen.",
              "coverage": "new",
              "levels": {
                "1": "fehlender Zähler",
                "2": "fehlende Ganze",
                "3": "fehlender Nenner"
              },
              "typeHint": "Lücken im Text",
              "digital": "gut"
            },
            {
              "id": "f6-gemischt-bis-ganzes",
              "title": "Bis zum nächsten Ganzen ergänzen",
              "description": "Angeben, welcher Anteil bis zur nächstgrößeren natürlichen Zahl fehlt.",
              "coverage": "new",
              "levels": {
                "1": "echte Brüche",
                "2": "gemischte Zahlen",
                "3": "unechte Brüche mit großem Zähler"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "f6-gemischt-darstellung-pruefen",
              "title": "Fehlerhafte Darstellungen gemischter Zahlen erkennen",
              "description": "Prüfen, ob ein Bild die gemischte Zahl richtig zeigt, und den Fehler benennen.",
              "coverage": "new",
              "levels": {
                "1": "falsche Anzahl Ganze",
                "2": "falscher Bruchteil",
                "3": "Zähler und Nenner vertauscht"
              },
              "typeHint": "Fehler finden (Stolperstelle), Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-1-3-brueche-erweitern-und-kuerzen",
          "number": "1.3",
          "title": "Brüche erweitern und kürzen",
          "blocks": [
            {
              "id": "f6-erweitern-kuerzen-bild",
              "title": "Erweitern und Kürzen an Bildern erkennen",
              "description": "Zu verfeinerten/vergröberten Einteilungen die Brüche und die Erweiterungs- bzw. Kürzungszahl angeben.",
              "coverage": "new",
              "levels": {
                "1": "Verfeinerung um Faktor 2",
                "2": "Vergröberung",
                "3": "Faktor selbst bestimmen, mehrere Möglichkeiten"
              },
              "typeHint": "Zahleingabe (Bruchfelder)",
              "digital": "gut"
            },
            {
              "id": "f6-erweitern-mit-zahl",
              "title": "Brüche mit einer gegebenen Zahl erweitern",
              "description": "Zähler und Nenner mit derselben Zahl multiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "Erweiterungszahl 2–5",
                "2": "bis 10",
                "3": "zweistellige Nenner und Erweiterungszahlen"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "f6-kuerzen-mit-zahl",
              "title": "Brüche mit einer gegebenen Zahl kürzen",
              "description": "Zähler und Nenner durch dieselbe Zahl teilen bzw. erkennen, dass es nicht geht.",
              "coverage": "new",
              "levels": {
                "1": "durch 2 oder 5",
                "2": "durch 3, 4, 9",
                "3": "Tabelle mit mehreren Kürzungszahlen, teils nicht möglich"
              },
              "typeHint": "Tabelle ausfüllen (mit Option „nicht möglich“)",
              "digital": "gut"
            },
            {
              "id": "f6-kuerzen-vollstaendig",
              "title": "Brüche so weit wie möglich kürzen",
              "description": "Schrittweise oder mit dem größten gemeinsamen Teiler vollständig kürzen.",
              "coverage": "new",
              "levels": {
                "1": "ein Kürzungsschritt",
                "2": "mehrere Schritte",
                "3": "dreistellige Zahlen, größter gemeinsamer Teiler"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "f6-erweitern-kuerzen-zielnenner",
              "title": "Auf einen vorgegebenen Nenner bringen",
              "description": "Brüche auf einen Zielnenner (z. B. 24, 100 oder 3) erweitern oder kürzen und den Faktor angeben.",
              "coverage": "new",
              "levels": {
                "1": "Erweitern auf 24",
                "2": "Erweitern auf 100",
                "3": "Kürzen auf kleinen Nenner"
              },
              "typeHint": "Zahleingabe (Bruchfeld + Faktor)",
              "digital": "gut"
            },
            {
              "id": "f6-erweitern-kuerzen-luecken",
              "title": "Fehlende Zahlen in Bruchgleichungen ergänzen",
              "description": "Fehlenden Zähler oder Nenner gleichwertiger Brüche einsetzen und den Faktor nennen.",
              "coverage": "new",
              "levels": {
                "1": "fehlender Zähler beim Erweitern",
                "2": "fehlender Nenner",
                "3": "gemischt Kürzen/Erweitern mit großen Zahlen"
              },
              "typeHint": "Lücken im Text",
              "digital": "gut"
            },
            {
              "id": "f6-erweitern-gleichwertig-pruefen",
              "title": "Gleichwertige Brüche finden und prüfen",
              "description": "Zu einem Bruch gleichwertige Brüche angeben und prüfen, ob zwei Brüche denselben Wert haben.",
              "coverage": "new",
              "levels": {
                "1": "gleichwertige Brüche zu 1/2, 1/3",
                "2": "Paare prüfen",
                "3": "Brüche mit Bedingungen finden (z. B. nur durch 3, nicht durch 6 kürzbar)"
              },
              "typeHint": "Richtig/Falsch, Zahleingabe (freie Lösung mit Wertprüfung)",
              "digital": "gut"
            },
            {
              "id": "f6-kuerzen-fehler-finden",
              "title": "Kürzungsfehler finden",
              "description": "Fehlerhafte Kürzungen (z. B. nur Zähler gekürzt, nicht vollständig gekürzt) erkennen und berichtigen; nicht kürzbare Brüche auswählen.",
              "coverage": "new",
              "levels": {
                "1": "nicht vollständig gekürzt",
                "2": "nur Zähler/Nenner verändert",
                "3": "aus echten Brüchen mit wechselndem Nenner (8, 9, 10, 12, 14, 15, 16 oder 18) alle nicht kürzbaren auswählen"
              },
              "typeHint": "Fehler finden (Stolperstelle), Auswahl (Multiple Choice)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-1-4-brueche-vergleichen-und-ordnen",
          "number": "1.4",
          "title": "Brüche vergleichen und ordnen",
          "blocks": [
            {
              "id": "f6-bruch-vergleich-bild",
              "title": "Brüche mithilfe von Darstellungen vergleichen",
              "description": "Dargestellte Anteile ablesen und mit <, > oder = vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "gleicher Nenner",
                "2": "verschiedene Nenner, gleiche Figur",
                "3": "fehlerhafte Begründungen (Stolperstelle) beurteilen"
              },
              "typeHint": "Auswahl (Relationszeichen)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-vergleich-hauptnenner",
              "title": "Brüche gleichnamig machen und vergleichen",
              "description": "Gemeinsamen Nenner finden, erweitern und die Zähler vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "ein Nenner ist Vielfaches des anderen",
                "2": "Produkt der Nenner",
                "3": "kleinster gemeinsamer Nenner, gleiche Zähler"
              },
              "typeHint": "Lücken (gemeinsamer Nenner) + Auswahl (Relationszeichen)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-vergleich-ordnen",
              "title": "Mehrere Brüche der Größe nach ordnen",
              "description": "Drei bis fünf Brüche gleichnamig machen und sortieren.",
              "coverage": "new",
              "levels": {
                "1": "gleicher Nenner",
                "2": "drei verschiedene Nenner",
                "3": "fünf Brüche inkl. unechter Brüche"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-zahlenstrahl-ablesen",
              "title": "Brüche am Zahlenstrahl ablesen",
              "description": "Markierte Punkte als Bruch (auch zwei gleichwertige Brüche oder gemischte Zahl) angeben.",
              "coverage": "new",
              "levels": {
                "1": "Einteilungen mit Nenner 3, 4, 5, 6, 7, 8, 9, 10 oder 12",
                "2": "zwei gleichwertige Brüche pro Punkt",
                "3": "Zahlenstrahl über 1 hinaus, gemischte Zahlen"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-zahlenstrahl-eintragen",
              "title": "Brüche am Zahlenstrahl markieren",
              "description": "Brüche und gemischte Zahlen auf einem passend eingeteilten Zahlenstrahl setzen.",
              "coverage": "new",
              "levels": {
                "1": "ein Nenner",
                "2": "verschiedene Nenner, Zahlenstrahl vorgegeben",
                "3": "gemischte Zahlen und gleichwertige Brüche gemeinsam"
              },
              "typeHint": "Punkt auf Zahlenstrahl setzen",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-vergleich-benchmark",
              "title": "Brüche mit 1/2 und 1 abschätzen",
              "description": "Ohne Rechnen entscheiden, in welchem Bereich (unter 1/2, bis 1, über 1) ein Bruch liegt, und so vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Bereich bestimmen",
                "2": "Vergleich über 1/2",
                "3": "Vergleich über Abstand zu 1"
              },
              "typeHint": "Zuordnen (Bereiche)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-vergleich-gemischt",
              "title": "Gemischte Zahlen und unechte Brüche vergleichen",
              "description": "Erst die Ganzen, dann die Bruchteile vergleichen bzw. unechte Brüche umwandeln.",
              "coverage": "new",
              "levels": {
                "1": "verschiedene Ganze",
                "2": "gleiche Ganze",
                "3": "unechte Brüche mit großen Zählern"
              },
              "typeHint": "Auswahl (Relationszeichen)",
              "digital": "gut"
            },
            {
              "id": "f6-bruch-vergleich-zwischen",
              "title": "Brüche zwischen zwei Brüchen finden",
              "description": "Durch Erweitern Brüche angeben, die zwischen zwei gegebenen liegen, oder die Mitte bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "alle Brüche mit festem Nenner in einem Bereich",
                "2": "Nenner 12 in Ungleichungskette",
                "3": "Mitte zweier Brüche"
              },
              "typeHint": "Zahleingabe (freie Lösung mit Bereichsprüfung)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-1-5-brueche-als-quotienten",
          "number": "1.5",
          "title": "Brüche als Quotienten",
          "blocks": [
            {
              "id": "f6-quotient-verteilen",
              "title": "Anteil beim gerechten Verteilen angeben",
              "description": "Zu Verteilsituationen (Pizzen, Pfannkuchen auf Kinder) den Anteil pro Person als Bruch oder gemischte Zahl angeben.",
              "coverage": "new",
              "levels": {
                "1": "weniger Ganze als Personen",
                "2": "mehr Ganze als Personen",
                "3": "Veränderung bei mehr Personen oder mehr Ganzen"
              },
              "typeHint": "Zahleingabe (Bruchfeld/gemischte Zahl)",
              "digital": "gut"
            },
            {
              "id": "f6-quotient-bruch-schreiben",
              "title": "Quotienten und Brüche ineinander überführen",
              "description": "Divisionsaufgaben als Bruch schreiben und unechte Brüche als Quotient bzw. natürliche Zahl.",
              "coverage": "new",
              "levels": {
                "1": "Quotient als Bruch",
                "2": "Bruch als Quotient und Ergebnis",
                "3": "Mischung mit Kürzen"
              },
              "typeHint": "Zuordnen, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "f6-quotient-gemischt-division",
              "title": "Unechte Brüche per Division mit Rest umwandeln",
              "description": "Zähler durch Nenner teilen; Ganze und Rest als gemischte Zahl notieren.",
              "coverage": "new",
              "levels": {
                "1": "kleine Zahlen",
                "2": "zweistellige Zähler",
                "3": "Zusammenhang Rest ↔ Bruchteil erklären (Auswahl)"
              },
              "typeHint": "Lücken im Text (Rechenkette)",
              "digital": "gut"
            },
            {
              "id": "f6-quotient-null",
              "title": "Brüche mit Null beurteilen",
              "description": "Entscheiden, ob Aussagen zu Null im Zähler bzw. Nenner stimmen.",
              "coverage": "new",
              "levels": {
                "1": "0 im Zähler",
                "2": "0 im Nenner",
                "3": "Begründung auswählen"
              },
              "typeHint": "Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "f6-quotient-situation-zuordnen",
              "title": "Situationen und Brüche zuordnen",
              "description": "Sachsituationen und Deutungen („ein Ganzes in 8 Teile, davon 5“ vs. „5 Ganze auf 8 Kinder“) dem passenden Bruch zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "eine Deutung",
                "2": "beide Deutungen",
                "3": "gemischte Zahlen zu Situationen"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-1-6-anteile-von-mehreren-ganzen-anteile-von-groessen",
          "number": "1.6",
          "title": "Anteile von mehreren Ganzen – Anteile von Größen",
          "blocks": [
            {
              "id": "f6-anteil-groesse-berechnen",
              "title": "Bruchteile von Größen berechnen",
              "description": "Zu Geld, Längen, Gewichten und Zeiten den Anteil über „durch Nenner, mal Zähler“ berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Stammbrüche, glatte Werte",
                "2": "Nichtstammbrüche",
                "3": "vorher in kleinere Einheit umrechnen (z. B. 3/8 von 1 kg)"
              },
              "typeHint": "Zahleingabe mit Einheit, Zuordnen",
              "digital": "gut"
            },
            {
              "id": "f6-anteil-strecke",
              "title": "Bruchteile einer Strecke bestimmen",
              "description": "Den Anteil einer 6-cm-Strecke markieren und die Länge in cm oder mm angeben.",
              "coverage": "new",
              "levels": {
                "1": "Ergebnis in ganzen cm",
                "2": "Ergebnis in mm",
                "3": "Nenner, die 6 cm nicht glatt teilen"
              },
              "typeHint": "Punkt auf Strecke setzen + Zahleingabe",
              "digital": "eingeschränkt (Zeichnen mit Lineal wird durch Setzen eines Punktes ersetzt)"
            },
            {
              "id": "f6-anteil-bruch-als-masszahl",
              "title": "Bruchangaben in die nächstkleinere Einheit umrechnen",
              "description": "Größen mit Bruch oder gemischter Zahl (z. B. 3/4 h, 2 1/4 kg) in die kleinere Einheit umwandeln.",
              "coverage": "new",
              "levels": {
                "1": "Halbe/Viertel",
                "2": "Achtel, Zehntel, Tausendstel",
                "3": "gemischte Zahlen"
              },
              "typeHint": "Zahleingabe mit Einheit, Zuordnen",
              "digital": "gut"
            },
            {
              "id": "f6-anteil-in-groessere-einheit",
              "title": "Größen als Bruch der nächstgrößeren Einheit schreiben",
              "description": "Z. B. 250 g als Bruchteil eines Kilogramms oder 1250 m als gemischte Zahl in km.",
              "coverage": "new",
              "levels": {
                "1": "Hälfte/Viertel",
                "2": "gekürzter Bruch",
                "3": "gemischte Zahl"
              },
              "typeHint": "Zahleingabe (Bruchfeld/gemischte Zahl)",
              "digital": "gut"
            },
            {
              "id": "f6-anteil-bruch-bestimmen",
              "title": "Anteil einer Größe an einer anderen als Bruch angeben",
              "description": "Z. B. 4 cm von 10 cm oder 15 min von 1 h als (gekürzten) Bruch.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Einheit, ungekürzt",
                "2": "vollständig kürzen",
                "3": "vorher in gleiche Einheit umrechnen"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "f6-anteil-vergleichen",
              "title": "Anteile in Sachsituationen vergleichen",
              "description": "Anteile (Gewinnlose, Mädchenanteil, pünktliche Busse) bestimmen und vergleichen; Größenangaben mit Brüchen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Gesamtzahl",
                "2": "verschiedene Gesamtzahlen",
                "3": "Aussage „jeder zehnte …“ in Bruch übersetzen"
              },
              "typeHint": "Auswahl (Single Choice)",
              "digital": "gut"
            },
            {
              "id": "f6-anteil-sachaufgaben",
              "title": "Sachaufgaben mit Anteilen lösen",
              "description": "Mehrschrittige Aufgaben (Preissenkung, Spielbilanz, Perlenkette, Zeitplanung, Einkaufsgewicht).",
              "coverage": "new",
              "levels": {
                "1": "ein Anteil berechnen",
                "2": "Anteil und Rest berechnen",
                "3": "Zeiten/Gewichte mit gemischten Zahlen addieren"
              },
              "typeHint": "Zahleingabe (mehrere Felder)",
              "digital": "gut"
            },
            {
              "id": "f6-anteil-ganzes-bestimmen",
              "title": "Vom Anteil auf das Ganze schließen",
              "description": "Aus Bruchteil und zugehöriger Größe das Ganze bzw. fehlende Angaben bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Stammbruch gegeben",
                "2": "Nichtstammbruch",
                "3": "fehlender Bruch oder fehlende Einheit"
              },
              "typeHint": "Lücken im Text",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-streifzug-mischungsverhaeltnisse",
          "number": "",
          "title": "Streifzug: Mischungsverhältnisse",
          "blocks": [
            {
              "id": "mischung-verhaeltnis-angeben",
              "title": "Mischungsverhältnisse angeben",
              "description": "Aus einem Bild (farbige Teile im Messbecher oder Streifen) oder einer kurzen Angabe das Mischungsverhältnis a : b bzw. a : b : c ablesen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Zutaten, Bild mit bis zu 8 Teilen",
                "2": "drei Zutaten (Getränk aus Püree, Joghurt, Wasser)",
                "3": "aus Mengen in ml oder aus „viermal so viel … wie …“, Verhältnis gekürzt angeben (200 ml : 800 ml = 1 : 4)"
              },
              "typeHint": "Lücken im Text (☐ : ☐), Darstellung als Streifen aus gleich großen Teilen",
              "digital": "gut"
            },
            {
              "id": "mischung-anteil-bruch",
              "title": "Mischungsverhältnis und Anteile als Bruch ineinander umrechnen",
              "description": "Aus 2 : 6 die Anteile 2/8 und 6/8 (gekürzt 1/4 und 3/4) bestimmen und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "Verhältnis zweier Zutaten → Anteile ungekürzt",
                "2": "Anteile gekürzt bzw. aus Anteilen das Verhältnis",
                "3": "Kärtchen zuordnen (Verhältnis, Anteile, Mengen in Eimern oder m², „… so viel wie …“), Zwischenschritt Teilesumme"
              },
              "typeHint": "Bruchlücken bzw. Verhältnislücken, bei schwer Zuordnen von Kärtchen",
              "digital": "gut"
            },
            {
              "id": "mischung-mengen-berechnen",
              "title": "Mengen einer Mischung berechnen",
              "description": "Zu einer Gesamtmenge und einem Mischungsverhältnis die Menge jeder Zutat bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtmenge ist Vielfaches der Teilesumme (10 l Farbe im Verhältnis 1 : 4)",
                "2": "drei Zutaten oder Gesamtmenge in ml",
                "3": "eine Zutatenmenge gegeben, fehlende Zutat und Gesamtmenge bestimmen"
              },
              "typeHint": "Zahlenlücken mit Einheit",
              "digital": "gut"
            },
            {
              "id": "mischung-vergleichen",
              "title": "Mischungen nach ihrem Anteil vergleichen",
              "description": "Mischungen (Grüntöne aus Gelb und Blau, Saftschorlen) danach ordnen, wie groß der Anteil einer Zutat ist.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Teilesumme (1 : 3, 2 : 2, 3 : 1)",
                "2": "verschiedene Teilesummen, drei Mischungen",
                "3": "vier Mischungen, Anteile erst gleichnamig machen (2 : 1 gegen 3 : 2)"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f6-1-7-dezimalzahlen",
          "number": "1.7",
          "title": "Dezimalzahlen",
          "blocks": [
            {
              "id": "f6-dezimal-stellenwerttafel",
              "title": "Dezimalzahlen in der Stellenwerttafel darstellen",
              "description": "Zahlen in die erweiterte Stellenwerttafel eintragen bzw. daraus als Dezimalzahl, Bruch und gemischte Zahl ablesen.",
              "coverage": "new",
              "levels": {
                "1": "eine Nachkommastelle",
                "2": "bis Tausendstel",
                "3": "Nullen an Zwischenstellen, Zehntausendstel"
              },
              "typeHint": "Stellenwerttafel ausfüllen",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-in-bruch",
              "title": "Dezimalzahlen als Bruch oder gemischte Zahl schreiben",
              "description": "Nachkommastellen als Zehnerbruch schreiben und kürzen.",
              "coverage": "new",
              "levels": {
                "1": "Zehntel/Hundertstel ohne Kürzen",
                "2": "gemischte Zahl mit Kürzen",
                "3": "Tausendstel, als unechter Bruch"
              },
              "typeHint": "Zahleingabe (Bruchfeld/gemischte Zahl)",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-zehnerbruch",
              "title": "Zehnerbrüche als Dezimalzahl schreiben",
              "description": "Brüche mit Nenner 10, 100, 1000 … (auch unecht) direkt in Kommaschreibweise übertragen.",
              "coverage": "new",
              "levels": {
                "1": "Nenner 10",
                "2": "Nenner 100/1000 mit Nullen nach dem Komma",
                "3": "unechte Zehnerbrüche"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-aus-bruch",
              "title": "Brüche durch Erweitern oder Kürzen in Dezimalzahlen umwandeln",
              "description": "Auf einen Zehnerbruch bringen und dann als Dezimalzahl schreiben.",
              "coverage": "new",
              "levels": {
                "1": "Erweitern (Nenner 2, 5, 20, 25)",
                "2": "Kürzen auf Zehnerbruch",
                "3": "erst kürzen, dann erweitern"
              },
              "typeHint": "Lücken im Text (Rechenkette) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-gleiche-zahlen",
              "title": "Gleiche Zahlen in verschiedenen Schreibweisen zuordnen",
              "description": "Dezimalzahlen, Brüche und gefärbte Anteile einander zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Zehntel",
                "2": "Hundertstel mit ähnlichen Ziffern (0,6 / 0,06 / 0,16)",
                "3": "gekürzte Brüche und Bilder"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-nullen",
              "title": "Überflüssige Nullen erkennen",
              "description": "Entscheiden, welche Nullen in Dezimalzahlen und Größenangaben weggelassen werden dürfen.",
              "coverage": "new",
              "levels": {
                "1": "Endnullen nach dem Komma",
                "2": "führende Nullen",
                "3": "Nullen innerhalb der Zahl unterscheiden"
              },
              "typeHint": "Auswahl (Multiple Choice), Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-groessen",
              "title": "Größen und Zahlen mit Dezimalzahlen angeben",
              "description": "Bruchangaben von Größen in Dezimalzahlen übersetzen, Zeiten deuten, Millionenangaben ohne Komma schreiben.",
              "coverage": "new",
              "levels": {
                "1": "1/2 kg als 0,5 kg",
                "2": "Zeiten in Hundertstelsekunden",
                "3": "0,085 Mio. als natürliche Zahl"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-1-8-dezimalzahlen-vergleichen-und-ordnen",
          "number": "1.8",
          "title": "Dezimalzahlen vergleichen und ordnen",
          "blocks": [
            {
              "id": "f6-dezimal-vergleich-zeichen",
              "title": "Zwei Dezimalzahlen vergleichen",
              "description": "Relationszeichen setzen, auch zwischen Dezimalzahl und Bruch.",
              "coverage": "new",
              "levels": {
                "1": "Unterschied bei Einern/Zehnteln",
                "2": "verschieden viele Nachkommastellen",
                "3": "Dezimalzahl gegen Bruch"
              },
              "typeHint": "Auswahl (Relationszeichen)",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-vergleich-ordnen",
              "title": "Dezimalzahlen der Größe nach ordnen",
              "description": "Zahlen und Größenangaben (auch Einwohnerzahlen, Volumina) sortieren.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Stellenzahl",
                "2": "verschiedene Stellenzahl",
                "3": "Größen mit unterschiedlichen Einheiten"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-vergleich-nachbarzehntel",
              "title": "Benachbarte Zehntel bestimmen",
              "description": "Die beiden Zahlen mit einer Nachkommastelle angeben, zwischen denen eine Dezimalzahl liegt.",
              "coverage": "new",
              "levels": {
                "1": "Hundertstel",
                "2": "Übergang über ein Ganzes",
                "3": "Tausendstel"
              },
              "typeHint": "Zahleingabe (2 Felder)",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-zahlenstrahl-ablesen",
              "title": "Dezimalzahlen am Zahlenstrahl ablesen",
              "description": "Markierte Punkte als Dezimalzahl (und gekürzten Bruch) angeben.",
              "coverage": "new",
              "levels": {
                "1": "Zehntel-Einteilung",
                "2": "Ausschnitt mit Hundertsteln",
                "3": "zusätzlich Bruch angeben"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-zahlenstrahl-eintragen",
              "title": "Dezimalzahlen am Zahlenstrahl markieren",
              "description": "Zahlen auf einem Zahlenstrahl (0–2 oder Ausschnitt) setzen und vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Zehntel zwischen 0 und 1",
                "2": "Zahlen bis 2",
                "3": "Hundertstel im Ausschnitt"
              },
              "typeHint": "Punkt auf Zahlenstrahl setzen",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-vergleich-zwischen",
              "title": "Dezimalzahlen zwischen zwei Zahlen finden",
              "description": "Zahlen angeben, die zwischen zwei Dezimalzahlen oder möglichst nah an 1 liegen.",
              "coverage": "new",
              "levels": {
                "1": "zwischen zwei Zehnteln",
                "2": "zwischen Hundertsteln",
                "3": "zwischen 0,03 und 0,031 bzw. zwischen zwei Brüchen"
              },
              "typeHint": "Zahleingabe (freie Lösung mit Bereichsprüfung)",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-komma-setzen",
              "title": "Komma passend setzen",
              "description": "In einer Ziffernfolge das Komma so setzen, dass eine Bedingung erfüllt ist (Größenschranke, Stellenwert einer Ziffer).",
              "coverage": "new",
              "levels": {
                "1": "Ziffer soll Zehntel sein",
                "2": "Zahl kleiner als eine Schranke",
                "3": "alle Möglichkeiten zählen"
              },
              "typeHint": "Auswahl (Kommaposition antippen)",
              "digital": "gut"
            },
            {
              "id": "f6-dezimal-vergleich-fehler",
              "title": "Fehlvorstellungen beim Vergleichen erkennen",
              "description": "Aussagen wie „mehr Nachkommaziffern = größer“ beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "Endnullen",
                "2": "3,138 vs. 3,14",
                "3": "Begründung auswählen"
              },
              "typeHint": "Richtig/Falsch (Stolperstelle)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-1-9-abbrechende-und-periodische-dezimalzahlen",
          "number": "1.9",
          "title": "Abbrechende und periodische Dezimalzahlen",
          "blocks": [
            {
              "id": "f6-periodisch-division-abbrechend",
              "title": "Brüche durch Division in abbrechende Dezimalzahlen umwandeln",
              "description": "Zähler schriftlich durch Nenner teilen (ggf. vorher kürzen).",
              "coverage": "new",
              "levels": {
                "1": "Nenner 2, 4, 5",
                "2": "Nenner 8, 16",
                "3": "vorher kürzen"
              },
              "typeHint": "schriftliches Rechenschema ausfüllen (Division), Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "f6-periodisch-schreibweise",
              "title": "Periodische Dezimalzahlen mit Periodenstrich schreiben",
              "description": "Periode erkennen und korrekt markieren; Periodenlänge angeben.",
              "coverage": "new",
              "levels": {
                "1": "reinperiodisch, Länge 1",
                "2": "Länge 2",
                "3": "Vorperiode vor der Periode"
              },
              "typeHint": "Zahleingabe mit Periodenmarkierung",
              "digital": "eingeschränkt (spezielles Eingabefeld für den Periodenstrich nötig)"
            },
            {
              "id": "f6-periodisch-umwandeln",
              "title": "Brüche in periodische Dezimalzahlen umwandeln",
              "description": "Schriftlich dividieren, wiederkehrenden Rest erkennen und Periode notieren.",
              "coverage": "new",
              "levels": {
                "1": "Drittel/Neuntel",
                "2": "Sechstel, Elftel",
                "3": "erst kürzen, Vorperiode"
              },
              "typeHint": "schriftliches Rechenschema ausfüllen, Zahleingabe mit Periodenmarkierung",
              "digital": "eingeschränkt (Periodeneingabe)"
            },
            {
              "id": "f6-periodisch-abbrechend-entscheiden",
              "title": "Abbrechend oder periodisch entscheiden",
              "description": "Vorab bzw. mithilfe der Division entscheiden, welche Art Dezimalzahl entsteht; Fehler korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Nenner 3 vs. 4",
                "2": "gekürzte Brüche",
                "3": "Stolperstellen zu Periodenschreibweise"
              },
              "typeHint": "Zuordnen (zwei Gruppen), Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "f6-periodisch-zuordnen",
              "title": "Brüche und Dezimalzahlen paarweise zuordnen",
              "description": "Abbrechende und periodische Dezimalzahlen dem passenden Bruch zuordnen; geschickten Rechenweg (Erweitern oder Dividieren) wählen.",
              "coverage": "new",
              "levels": {
                "1": "bekannte Brüche",
                "2": "periodische Paare",
                "3": "ähnliche Perioden (Elftel)"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            },
            {
              "id": "f6-periodisch-muster",
              "title": "Regelmäßigkeiten bei Dezimalzahlen erkennen",
              "description": "Reihen wie 1/3, 1/30, 1/300 oder Vielfache von 1/11 umwandeln und Regel anwenden.",
              "coverage": "new",
              "levels": {
                "1": "Zehntel-Verschiebung",
                "2": "Vielfache von 1/9",
                "3": "Vielfache von 1/11 vorhersagen"
              },
              "typeHint": "Lücken im Text",
              "digital": "gut"
            },
            {
              "id": "f6-periodisch-vergleichen",
              "title": "Periodische Dezimalzahlen vergleichen und ordnen",
              "description": "Zahlen mit Periode gegen abbrechende Zahlen und Brüche vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Periode vs. gleiche abbrechende Zahl",
                "2": "verschiedene Perioden",
                "3": "gemischt mit Brüchen ordnen"
              },
              "typeHint": "Auswahl (Relationszeichen), Sortieren",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-streifzug-unendliche-dezimalzahlen-in-brueche-umwandeln",
          "number": "",
          "title": "Streifzug: Unendliche Dezimalzahlen in Brüche umwandeln",
          "blocks": [
            {
              "id": "f6-periodisch-in-bruch",
              "title": "Periodische Dezimalzahlen in Brüche umwandeln",
              "description": "Rechenschritte mit 10 bzw. 100 durchführen und das Ergebnis kürzen.",
              "coverage": "new",
              "levels": {
                "1": "Periodenlänge 1",
                "2": "Periodenlänge 2",
                "3": "Periodenlänge 3 bzw. mit Ganzen"
              },
              "typeHint": "Lücken im Text (Rechenkette)",
              "digital": "gut"
            },
            {
              "id": "f6-periodisch-neuntel-regel",
              "title": "Neuntel-Regel anwenden",
              "description": "Reinperiodische Zahlen ohne Rechnung als Bruch mit Nenner 9, 99, … angeben und zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "0,x periodisch",
                "2": "mit Ganzen",
                "3": "zweistellige Periode, kürzen"
              },
              "typeHint": "Zuordnen, Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "f6-periodisch-siebtel",
              "title": "Periodenmuster der Siebtel untersuchen",
              "description": "Perioden von 1/7, 2/7, 3/7 vergleichen und gerundete Taschenrechneranzeige deuten.",
              "coverage": "new",
              "levels": {
                "1": "Periode von 1/7 ergänzen",
                "2": "Ziffernrotation erkennen",
                "3": "Rundung der Anzeige erklären (Auswahl)"
              },
              "typeHint": "Lücken im Text, Auswahl",
              "digital": "eingeschränkt (Taschenrechnerbezug; Werte vorgeben)"
            }
          ],
          "optional": true
        },
        {
          "id": "f6-1-10-prozente",
          "number": "1.10",
          "title": "Prozente",
          "blocks": [
            {
              "id": "f6-prozent-anteil-bild",
              "title": "Gefärbte Anteile in Prozent angeben",
              "description": "Aus Hunderterfeldern, Figuren und Tortendiagrammen Bruch, Dezimalzahl und Prozentsatz ablesen bzw. passende Stückzahl färben.",
              "coverage": "new",
              "levels": {
                "1": "Hunderterfeld",
                "2": "Figuren mit 4, 5, 10 Teilen",
                "3": "Tortenstücke für 30 %, 85 % bestimmen"
              },
              "typeHint": "Zahleingabe, Kästchen im Gitter färben",
              "digital": "gut"
            },
            {
              "id": "f6-prozent-hundertstel",
              "title": "Hundertstel, Dezimalzahl und Prozent ineinander umwandeln",
              "description": "Dezimalzahlen direkt in Prozent und Prozent direkt in Dezimalzahlen umschreiben.",
              "coverage": "new",
              "levels": {
                "1": "zweistellige Hundertstel",
                "2": "einstellige Prozente (1 %, 2 %)",
                "3": "12,5 %, 0,5 %, 0,125"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "f6-prozent-aus-bruch",
              "title": "Brüche in Prozent umwandeln",
              "description": "Durch Erweitern/Kürzen auf Nenner 100 oder durch Division.",
              "coverage": "new",
              "levels": {
                "1": "Nenner 2, 4, 5, 10",
                "2": "Nenner 20, 25, 50, 200",
                "3": "Nenner 8, 40 (Division nötig)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "f6-prozent-in-bruch",
              "title": "Prozente als gekürzten Bruch und Dezimalzahl schreiben",
              "description": "Auch Prozentsätze über 100 % als gemischte Zahl angeben.",
              "coverage": "new",
              "levels": {
                "1": "10 %, 25 %, 50 %",
                "2": "15 %, 48 %, 88 %",
                "3": "124 %, 240 %"
              },
              "typeHint": "Zahleingabe (Bruchfeld + Dezimalzahl)",
              "digital": "gut"
            },
            {
              "id": "f6-prozent-schreibweisen-zuordnen",
              "title": "Gleiche Anteile in Bruch-, Dezimal- und Prozentform zuordnen",
              "description": "Karten mit Brüchen, Dezimalzahlen und Prozenten zu Paaren/Tripeln zusammenstellen.",
              "coverage": "new",
              "levels": {
                "1": "Standardanteile",
                "2": "ungekürzte Brüche",
                "3": "ähnliche Werte (40 %, 42 %, 44 %, 45 %)"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            },
            {
              "id": "f6-prozent-von-groesse",
              "title": "Prozentanteile von Größen berechnen",
              "description": "Prozentsatz als Bruch schreiben und den Anteil der Größe berechnen, ggf. nach Umrechnen in kleinere Einheit.",
              "coverage": "new",
              "levels": {
                "1": "10 %, 20 %, 50 %",
                "2": "5 %, 30 %, 75 %",
                "3": "Einheit umrechnen, Preisnachlass/neuer Preis"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "f6-prozent-anteil-bestimmen",
              "title": "Anteil in Prozent bestimmen",
              "description": "Aus Teil und Ganzem (z. B. 17 von 20 Treffern, 9 von 25 km) den Prozentsatz ermitteln und vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Ganzes 100 oder 50",
                "2": "Ganzes 20 oder 25",
                "3": "Vergleich zweier Quoten, fehlerhafte Meldung korrigieren („jeder fünfte“ ≠ 5 %)"
              },
              "typeHint": "Zahleingabe, Auswahl",
              "digital": "gut"
            },
            {
              "id": "f6-prozent-strecke-schaetzen",
              "title": "Prozentanteile auf einer Strecke einzeichnen",
              "description": "Auf einer 10-cm-Strecke Prozentanteile markieren.",
              "coverage": "new",
              "levels": {
                "1": "50 %, 25 %",
                "2": "75 %, 35 %",
                "3": "7 %, 16 %"
              },
              "typeHint": "Punkt auf Strecke setzen (mit Toleranz)",
              "digital": "eingeschränkt (Augenmaß-Übung; digital als Punkt setzen mit Toleranzbereich)"
            }
          ]
        },
        {
          "id": "f6-1-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-aegypt",
              "title": "Ägyptische Brüche",
              "description": "Einen Bruch als Summe von verschiedenen Stammbrüchen schreiben (Zähler 1) und dabei die passenden Nenner finden.",
              "coverage": "new",
              "levels": {
                "1": "ein Stammbruch ist gegeben, der zweite fehlt",
                "2": "zwei verschiedene Stammbrüche selbst finden",
                "3": "drei verschiedene Stammbrüche"
              },
              "typeHint": "Zahlenlücken im Nenner mit Bedingung (jeder Nenner aus der Lösungsmenge, alle verschieden)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-wunderbruch",
              "title": "Wunderbrüche: Ziffern streichen",
              "description": "Prüfen, ob das Streichen gleicher Ziffern (16/64 zu 1/4) den Wert erhält, Wunderbrüche finden und ein Gegenbeispiel erkennen.",
              "coverage": "new",
              "levels": {
                "1": "ein Bruch, kürzen und vergleichen",
                "2": "aus vier Brüchen die Wunderbrüche wählen",
                "3": "fehlende Ziffer finden, dann entscheiden, ob die Regel immer gilt"
              },
              "typeHint": "Bruchlücke (Kürzen), Auswahl im Text, Mehrfachauswahl, Zahlenlücke (Ziffer), Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-preisfalle",
              "title": "Die Preis-Falle",
              "description": "Ein Preis steigt um einen Prozentsatz und sinkt dann um denselben Prozentsatz. Warum kommt nicht der Anfangspreis heraus?",
              "coverage": "new",
              "levels": {
                "1": "erst rauf, dann runter, mit Begründung",
                "2": "beide Reihenfolgen vergleichen",
                "3": "aus dem Endpreis den Prozentsatz bestimmen"
              },
              "typeHint": "Zahlenlücken (Geld), Tabelle mit Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-sirup",
              "title": "Getränke mischen",
              "description": "Mischungen im Verhältnis a : b: Mengen der Zutaten bestimmen, rückwärts aus einer Zutat die Gesamtmenge finden und zwei Mischungen zusammengießen.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtmenge gegeben, in Teilschritten",
                "2": "eine Zutatenmenge gegeben, Rest bestimmen",
                "3": "zwei Krüge mit verschiedenen Verhältnissen mischen, neues Verhältnis kürzen"
              },
              "typeHint": "Zahlenlücken mit Einheit, Tabelle mit Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zwischen",
              "title": "Zwischen zwei Dezimalzahlen",
              "description": "Mehrere Zahlen zwischen zwei Dezimalzahlen nennen, die Mitte bestimmen und begründen, warum es keine direkt nächste Dezimalzahl gibt.",
              "coverage": "new",
              "levels": {
                "1": "zwischen zwei Zehnteln",
                "2": "zwischen zwei Hundertsteln, Mitte, Begründung",
                "3": "zwischen zwei Tausendsteln, Mitte, Begründung"
              },
              "typeHint": "Zahlenlücken mit Bedingung (alle verschieden), Zahlenlücke, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-bildformat",
              "title": "Bildformate",
              "description": "Aus dem Seitenverhältnis (4 : 3) die Höhe eines Fotos bestimmen und prüfen, wie groß ein Bild im Rahmen werden kann.",
              "coverage": "new",
              "levels": {
                "1": "Höhe aus der Breite, passt es in den Rahmen",
                "2": "Foto füllt die Breite, Rand oben und unten",
                "3": "Bild und Rahmen mit verschiedenen Formaten, welches Maß begrenzt"
              },
              "typeHint": "Zahlenlücken mit Einheit, Auswahl im Text",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-bruch-zielschuss",
              "title": "Spiel: Bruch-Zielschuss",
              "description": "Brüche, Dezimalzahlen und Prozente suchen ihren Platz auf dem Strahl von 0 bis 1 bzw. 0 bis 2. Tippe die Stelle an. Die App zeigt, wie nah du warst.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Stelle auf dem Strahl antippen), allein gegen die App",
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
      "id": "f6-kapitel-2",
      "number": "2",
      "title": "Brüche und Dezimalzahlen addieren und subtrahieren",
      "sections": [
        {
          "id": "f6-2-1-gleichnamige-brueche-addieren-und-subtrahieren",
          "number": "2.1",
          "title": "Gleichnamige Brüche addieren und subtrahieren",
          "blocks": [
            {
              "id": "bruch-add-gleichnamig-bild",
              "title": "Rechnungen mit gleichnamigen Brüchen an Bildern ablesen",
              "description": "Zu Kreisen oder Rechtecken, in denen Teile dazukommen oder weggenommen werden, die Rechnung und das Ergebnis als Brüche angeben.",
              "coverage": "new",
              "levels": {
                "1": "Addition, Nenner 2 bis 8, Summe kleiner als 1",
                "2": "Subtraktion (gestrichelte Teile sind weggenommen)",
                "3": "zwei Farben in einer Figur, Summe als gekürzter Bruch"
              },
              "typeHint": "Bruchlücken in der Rechnung (☐/☐ + ☐/☐ = ☐/☐) unter Kreis- oder Rechteckbildern",
              "digital": "gut"
            },
            {
              "id": "bruch-add-gleichnamig",
              "title": "Gleichnamige Brüche addieren",
              "description": "Zähler addieren, Nenner beibehalten, Ergebnis kürzen oder als gemischte Zahl schreiben.",
              "coverage": "new",
              "levels": {
                "1": "zwei Summanden, Nenner bis 10, Summe echt und nicht kürzbar",
                "2": "Ergebnis vollständig kürzen oder als gemischte Zahl, drei Summanden",
                "3": "Nenner bis 100, unechte Summanden, Ergebnis eine natürliche Zahl oder gemischte Zahl"
              },
              "typeHint": "Bruchlücken (Ergebnis), bei leicht Zwischenschritt (☐ + ☐)/☐",
              "digital": "gut"
            },
            {
              "id": "bruch-sub-gleichnamig",
              "title": "Gleichnamige Brüche subtrahieren",
              "description": "Zähler subtrahieren, Nenner beibehalten, Ergebnis kürzen.",
              "coverage": "new",
              "levels": {
                "1": "echte Brüche, Nenner bis 10",
                "2": "Ergebnis kürzen, auch 1 − 3/8",
                "3": "unechte Brüche und Differenz 0 oder natürliche Zahl, Nenner bis 100"
              },
              "typeHint": "Bruchlücken",
              "digital": "gut"
            },
            {
              "id": "bruch-add-vorher-kuerzen",
              "title": "Erst kürzen, dann addieren oder subtrahieren",
              "description": "Brüche so kürzen, dass sie gleichnamig werden, und dann rechnen (z. B. 21/35 + 9/15).",
              "coverage": "new",
              "levels": {
                "1": "nur ein Bruch muss gekürzt werden",
                "2": "beide Brüche kürzen",
                "3": "dreistellige Zähler und Nenner (300/400 + 150/200), drei Summanden"
              },
              "typeHint": "Rechenkette mit Bruchlücken (gekürzte Brüche, dann Ergebnis)",
              "digital": "gut"
            },
            {
              "id": "bruch-add-gemischt-gleichnamig",
              "title": "Gemischte Zahlen mit gleichem Nenner addieren und subtrahieren",
              "description": "Ganze und Bruchteile rechnen oder vorher in unechte Brüche umwandeln.",
              "coverage": "new",
              "levels": {
                "1": "Addition ohne Übertrag (2 1/5 + 1 2/5)",
                "2": "Bruchteile ergeben mehr als ein Ganzes",
                "3": "Subtraktion mit Entbündeln (5 1/4 − 2 3/4)"
              },
              "typeHint": "Lücken für gemischte Zahl (Ganze, Zähler, Nenner)",
              "digital": "gut"
            },
            {
              "id": "bruch-add-luecke-gleichnamig",
              "title": "Fehlende Brüche in Additionen und Subtraktionen ergänzen",
              "description": "Einen fehlenden Summanden, Subtrahenden oder Minuenden bestimmen, auch bis zur nächsten natürlichen Zahl.",
              "coverage": "new",
              "levels": {
                "1": "fehlender Zähler bei gleichem Nenner",
                "2": "ergänzen bis 1 oder bis zu einer natürlichen Zahl",
                "3": "fehlender Minuend, gemischte Zahlen, Aufgaben wie „Gib zwei Brüche mit Nenner 10 an, deren Differenz 2/5 ist“ (freie Lösung mit Wertprüfung)"
              },
              "typeHint": "Bruchlücke an beliebiger Stelle der Gleichung",
              "digital": "gut"
            },
            {
              "id": "bruch-add-gleichnamig-sachaufgaben",
              "title": "Sachaufgaben mit gleichnamigen Brüchen lösen",
              "description": "Mengen wie Kilogramm beim Einkauf, Liter im Rezept oder Pizzastücke zusammenzählen oder den Rest bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Angaben mit gleichem Nenner (3/8 l Wasser und 2/8 l Sirup)",
                "2": "drei Angaben mit gemischten Zahlen (Einkauf in kg)",
                "3": "beurteilen, ob eine Aufteilung aufgeht bzw. ob ein Gefäß reicht (Auswahl + Rechnung)"
              },
              "typeHint": "Zahlenlücken mit Einheit bzw. gemischter Zahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-2-2-ungleichnamige-brueche-addieren-und-subtrahieren",
          "number": "2.2",
          "title": "Ungleichnamige Brüche addieren und subtrahieren",
          "blocks": [
            {
              "id": "bruch-add-ungleichnamig-bild",
              "title": "Ungleichnamige Brüche mit verfeinerter Einteilung addieren",
              "description": "An Rechtecken sehen, dass man erst eine gemeinsame Einteilung braucht, und die Rechnung ablesen.",
              "coverage": "new",
              "levels": {
                "1": "1/2 + 1/4 (eine Einteilung verfeinert die andere)",
                "2": "1/3 + 1/4 (gemeinsame Einteilung in Zwölftel)",
                "3": "Differenz, Nichtstammbrüche (3/4 − 1/3)"
              },
              "typeHint": "Bruchlücken unter Rechteckbildern (Einteilung in zwei Richtungen)",
              "digital": "gut"
            },
            {
              "id": "bruch-add-ungleichnamig",
              "title": "Ungleichnamige Brüche addieren",
              "description": "Gemeinsamen Nenner finden, beide Brüche erweitern, addieren und kürzen.",
              "coverage": "new",
              "levels": {
                "1": "ein Nenner ist Vielfaches des anderen (1/4 + 3/8)",
                "2": "gemeinsamer Nenner ist das Produkt der Nenner (3/4 + 1/5)",
                "3": "kleinster gemeinsamer Nenner kleiner als das Produkt (5/12 + 8/15), Ergebnis kürzen oder als gemischte Zahl"
              },
              "typeHint": "Rechenkette mit Bruchlücken, bei leicht mit Zwischenschritt „erweitert“",
              "digital": "gut"
            },
            {
              "id": "bruch-sub-ungleichnamig",
              "title": "Ungleichnamige Brüche subtrahieren",
              "description": "Auf einen gemeinsamen Nenner erweitern und die Zähler subtrahieren.",
              "coverage": "new",
              "levels": {
                "1": "ein Nenner ist Vielfaches des anderen",
                "2": "Produkt der Nenner",
                "3": "kleinster gemeinsamer Nenner, auch natürliche Zahl minus Bruch (2 − 5/6)"
              },
              "typeHint": "Rechenkette mit Bruchlücken",
              "digital": "gut"
            },
            {
              "id": "bruch-add-ungleichnamig-gemischt",
              "title": "Gemischte Zahlen mit verschiedenen Nennern addieren und subtrahieren",
              "description": "Bruchteile gleichnamig machen, Ganze und Bruchteile verrechnen.",
              "coverage": "new",
              "levels": {
                "1": "Addition ohne Übertrag (1 1/2 + 2 1/4)",
                "2": "Übertrag oder Entbündeln nötig",
                "3": "drei Zahlen mit Plus und Minus gemischt"
              },
              "typeHint": "Lücken für gemischte Zahl",
              "digital": "gut"
            },
            {
              "id": "bruch-add-umkehraufgabe",
              "title": "Fehlende Brüche mit der Umkehraufgabe bestimmen",
              "description": "Einen vollständig gekürzten Bruch ergänzen, sodass die Rechnung stimmt, und mit der Umkehroperation prüfen.",
              "coverage": "new",
              "levels": {
                "1": "fehlender Summand",
                "2": "fehlender Subtrahend",
                "3": "fehlender Minuend, gemischte Zahlen"
              },
              "typeHint": "Bruchlücke in der Gleichung, Eingabe muss vollständig gekürzt sein (sonst Bemerkung)",
              "digital": "gut"
            },
            {
              "id": "bruch-add-mauer-quadrat",
              "title": "Rechenmauern und magische Quadrate mit Brüchen lösen",
              "description": "In Additionsmauern die Steine berechnen und magische Quadrate mit Brüchen vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "Rechenmauer mit 3 Reihen, Nenner 2, 4, 8, nur nach oben rechnen",
                "2": "Lücken in den unteren Reihen (subtrahieren nötig), Nenner 3, 6, 12",
                "3": "magisches Quadrat mit gegebener Summe, fünf Felder fehlen"
              },
              "typeHint": "Rechenmauer bzw. 3×3-Tabelle mit Bruchlücken",
              "digital": "gut"
            },
            {
              "id": "bruch-add-fehler",
              "title": "Fehler beim Addieren und Subtrahieren von Brüchen finden",
              "description": "Fehlerhafte Rechnungen beurteilen und den Fehler benennen.",
              "coverage": "new",
              "levels": {
                "1": "Zähler und Nenner jeweils addiert",
                "2": "nur ein Bruch oder nur der Nenner erweitert",
                "3": "Fehler bei gemischten Zahlen (Ganze vergessen, falsch entbündelt)"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl (Stolperstelle), danach richtiges Ergebnis als Bruchlücke",
              "digital": "gut"
            },
            {
              "id": "bruch-add-schritte-ordnen",
              "title": "Rechenschritte beim Addieren von Brüchen ordnen",
              "description": "Eine Anleitung aus Kärtchen (gemeinsamen Nenner suchen, erweitern, Zähler addieren, Nenner beibehalten, kürzen) in die richtige Reihenfolge bringen.",
              "coverage": "new",
              "levels": {
                "1": "drei Schritte für gleichnamige Brüche",
                "2": "fünf Schritte für ungleichnamige Brüche",
                "3": "zu einer konkreten Aufgabe auswählen, welche Schritte nötig sind"
              },
              "typeHint": "Sortieren, bei schwer Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "bruch-add-sachaufgaben",
              "title": "Sachaufgaben mit ungleichnamigen Brüchen lösen",
              "description": "Zeiten (Training in Stunden), Mengen (Rezept für Getränke) und Reste in Flaschen berechnen und beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Angaben, Nenner 2, 4, 8",
                "2": "drei Angaben mit Viertel- und Dreiviertelstunden",
                "3": "prüfen, ob alles in ein Gefäß passt, und die Differenz angeben"
              },
              "typeHint": "Zahlenlücken mit Einheit, Auswahl bei Ja/Nein-Fragen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-2-3-dezimalzahlen-runden",
          "number": "2.3",
          "title": "Dezimalzahlen runden",
          "blocks": [
            {
              "id": "dezimal-runden-stelle",
              "title": "Dezimalzahlen auf eine Stelle runden",
              "description": "Auf Einer, Zehntel, Hundertstel oder Tausendstel bzw. auf eine Anzahl von Nachkommastellen runden.",
              "coverage": "new",
              "levels": {
                "1": "auf Zehntel oder Einer, ohne Übertrag über mehrere Stellen",
                "2": "beliebige Stelle, Angabe auch als „auf zwei Nachkommastellen“",
                "3": "Übertrag über mehrere Stellen (9,96 auf Zehntel = 10,0; 0,496 auf Hundertstel = 0,50), Endnull muss stehen bleiben"
              },
              "typeHint": "Zahleingabe, bei leicht Stellenwerttafel mit markierter Rundungsstelle",
              "digital": "gut"
            },
            {
              "id": "dezimal-runden-groessen",
              "title": "Größen mit Dezimalzahlen runden",
              "description": "Längen, Gewichte, Geldbeträge und Zeiten auf eine Einheit oder auf Zehntel einer Einheit runden.",
              "coverage": "new",
              "levels": {
                "1": "auf ganze Einheit (17,1 m auf m)",
                "2": "auf Zehntel einer Einheit oder Cent",
                "3": "vorher umrechnen (41,2 mm auf cm, 783,02 cm auf m)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "dezimal-runden-sinnvoll",
              "title": "Entscheiden, ob und wie genau gerundet werden sollte",
              "description": "Bei Sachangaben (Spieldauer, Gepäckgewicht, Durchschnittsgeschwindigkeit, Weltrekord, Einwohnerzahl) beurteilen, ob Runden sinnvoll ist und auf welche Stelle.",
              "coverage": "new",
              "levels": {
                "1": "Taschenrechneranzeige einer Länge sinnvoll runden (Auswahl der Stelle)",
                "2": "Messwerte im Alltag",
                "3": "Fälle, in denen nicht gerundet werden darf (Rekorde, Preise)"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "dezimal-runden-rueckwaerts",
              "title": "Ausgangszahlen zu einer gerundeten Zahl finden",
              "description": "Entscheiden, welche Zahlen gerundet einen Wert ergeben, und die kleinste mögliche Ausgangszahl angeben.",
              "coverage": "new",
              "levels": {
                "1": "aus sechs Zahlen alle wählen, die auf Zehntel gerundet 4,2 ergeben",
                "2": "kleinste Ausgangszahl mit vorgegebener Stellenzahl (44,05 für 44,1)",
                "3": "Unterschied zwischen 0,6 und 0,60 bzw. 2 und 2,0 (Rundungsstelle an Endnull erkennen)"
              },
              "typeHint": "Mehrfachauswahl bzw. Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dezimal-runden-fehler",
              "title": "Rundungsfehler finden und berichtigen",
              "description": "Fehlerhafte Rundungen erkennen: falsche Stelle, abgeschnitten statt gerundet, Übertrag vergessen, Endnull weggelassen.",
              "coverage": "new",
              "levels": {
                "1": "auf die falsche Stelle gerundet",
                "2": "abgeschnitten statt aufgerundet",
                "3": "Übertrag über mehrere Stellen falsch (912,995 auf Hundertstel)"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl, danach Zahleingabe (Stolperstelle)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-2-4-dezimalzahlen-addieren-und-subtrahieren",
          "number": "2.4",
          "title": "Dezimalzahlen addieren und subtrahieren",
          "blocks": [
            {
              "id": "dezimal-add-kopf",
              "title": "Dezimalzahlen im Kopf addieren und subtrahieren",
              "description": "Kurze Aufgaben stellengerecht im Kopf lösen.",
              "coverage": "new",
              "levels": {
                "1": "Zehntel ohne Übergang (1,4 + 3,2)",
                "2": "Übergang über ein Ganzes, verschiedene Stellenzahl (8 + 1,23; 9 − 1,8)",
                "3": "Hundertstel und Tausendstel (98,531 − 0,03; 0,48 + 0,63)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dezimal-add-schriftlich",
              "title": "Dezimalzahlen schriftlich addieren",
              "description": "Stellengerecht untereinanderschreiben, Endnullen ergänzen und mit Übertrag addieren (Übertrag unten oder oben, wie das Kind gewählt hat).",
              "coverage": "new",
              "levels": {
                "1": "zwei Summanden mit gleich vielen Nachkommastellen",
                "2": "verschieden viele Nachkommastellen",
                "3": "drei Summanden mit mehreren Überträgen"
              },
              "typeHint": "schriftliches Rechenschema (Ziffernfelder mit Komma-Spalte und Übertragszeile)",
              "digital": "gut"
            },
            {
              "id": "dezimal-sub-schriftlich",
              "title": "Dezimalzahlen schriftlich subtrahieren",
              "description": "Stellengerecht mit dem eigenen Verfahren subtrahieren (Abziehen mit Entbündeln oder Ergänzen), fehlende Stellen mit Endnullen auffüllen.",
              "coverage": "new",
              "levels": {
                "1": "gleich viele Nachkommastellen, höchstens ein Übertrag",
                "2": "Endnullen ergänzen (11,8 − 0,707)",
                "3": "Minuend ist natürliche Zahl (12 − 8,85), mehrere Überträge"
              },
              "typeHint": "schriftliches Rechenschema",
              "digital": "gut"
            },
            {
              "id": "dezimal-add-ueberschlag",
              "title": "Mit einem Überschlag prüfen",
              "description": "Summen und Differenzen durch geeignetes Runden überschlagen und damit Ergebnisse zuordnen oder prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Aufgaben den passenden Ergebnissen per Überschlag zuordnen",
                "2": "Überschlag notieren, dann exakt rechnen",
                "3": "Ergebnisse mit falsch gesetztem Komma erkennen"
              },
              "typeHint": "Lücken (gerundete Zahlen, Überschlagsergebnis), Zuordnen",
              "digital": "gut"
            },
            {
              "id": "dezimal-add-fehler",
              "title": "Fehler beim Addieren und Subtrahieren von Dezimalzahlen finden",
              "description": "Nicht stellengerechtes Rechnen und Einheitenfehler erkennen und berichtigen.",
              "coverage": "new",
              "levels": {
                "1": "nicht stellengerecht untereinandergeschrieben (12,45 + 4,7 = 16,52)",
                "2": "Übertrag vergessen",
                "3": "verschiedene Einheiten (43 cm − 3 mm)"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl, danach Zahleingabe (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "dezimal-add-folgen-mauern",
              "title": "Zahlenfolgen und Additionsmauern mit Dezimalzahlen ergänzen",
              "description": "Die Regel einer Folge erkennen und fortsetzen, Additionsmauern vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "steigende Folge mit festem Schritt (0,25; 0,5; 0,75; …)",
                "2": "fallende Folge oder Schritt mit Tausendsteln",
                "3": "Mauer mit Lücken in der unteren Reihe (subtrahieren nötig)"
              },
              "typeHint": "Lücken in Folge bzw. Mauer",
              "digital": "gut"
            },
            {
              "id": "dezimal-add-ziffernluecken",
              "title": "Ziffernlücken in schriftlichen Rechnungen mit Dezimalzahlen füllen",
              "description": "Fehlende Ziffern im Schema so ergänzen, dass die Rechnung stimmt.",
              "coverage": "new",
              "levels": {
                "1": "fehlende Ziffern nur im Ergebnis",
                "2": "fehlende Ziffern in einem Summanden",
                "3": "Subtraktion mit Lücken in Minuend und Ergebnis"
              },
              "typeHint": "schriftliches Rechenschema mit Ziffernlücken",
              "digital": "gut"
            },
            {
              "id": "dezimal-add-sachaufgaben",
              "title": "Sachaufgaben mit Dezimalzahlen lösen",
              "description": "Wechselgeld, Einkauf und Klassenkasse, Gewichte (Katze auf der Waage), Flüssigkeiten und Zeitabstände bei Rennen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Wechselgeld von 5 € oder 20 €",
                "2": "mehrere Posten und Restgeld mit Überschlag",
                "3": "Zeitabstände in Tausendstelsekunden aus einer Ergebnisliste, Fragen wie „weniger als eine Zehntelsekunde“"
              },
              "typeHint": "Zahlenlücken mit Einheit, Auswahl bei Ja/Nein-Fragen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-streifzug-zahlen-bingo",
          "number": "",
          "title": "Streifzug: Zahlen-Bingo",
          "blocks": [
            {
              "id": "bingo-naechster-wert",
              "title": "Den Wert mit dem kleinsten Abstand finden",
              "description": "Aus Feldern in verschiedenen Schreibweisen das Feld wählen, das einer vorgegebenen Zahl am nächsten liegt, ohne den gleichen Wert zu nehmen.",
              "coverage": "new",
              "levels": {
                "1": "nur Dezimalzahlen und Prozente",
                "2": "auch Brüche und Bilder",
                "3": "zusätzlich den Abstand als Dezimalzahl angeben"
              },
              "typeHint": "Auswahl auf einem Spielfeld (Karten mit Bruch, Dezimalzahl, Prozent, Bild)",
              "digital": "gut"
            },
            {
              "id": "bingo-summe-bis-eins",
              "title": "Summen verschiedener Schreibweisen mit 1 vergleichen",
              "description": "Zwei oder drei getroffene Felder addieren und den Abstand zu 1 bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Werte in derselben Schreibweise",
                "2": "drei Werte in verschiedenen Schreibweisen",
                "3": "das dritte Feld wählen, mit dem man am nächsten an 1 kommt, ohne 1 zu überschreiten"
              },
              "typeHint": "Zahleingabe (Summe, Abstand), bei schwer Auswahl",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f6-2-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-bruchmauer",
              "title": "Die Bruchmauer",
              "description": "Eine Zahlenmauer mit Brüchen bzw. Dezimalzahlen ergänzen, auch rückwärts: aus der Spitze den fehlenden Stein unten finden.",
              "coverage": "new",
              "levels": {
                "1": "3 Steine unten mit Brüchen, ganze Mauer ergänzen",
                "2": "3 Steine mit Brüchen, ein Stein unten fehlt, Spitze gegeben",
                "3": "4 Steine mit Dezimalzahlen, ein Stein fehlt"
              },
              "typeHint": "Rechenmauer mit Bruchlücken bzw. Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-halbierungstreppe",
              "title": "Die Halbierungstreppe",
              "description": "Immer die Hälfte vom letzten Mal addieren, den Rest bis zum Ziel berechnen und begründen, dass man das Ziel nie genau erreicht.",
              "coverage": "new",
              "levels": {
                "1": "Start mit 1/2, 1/3 oder 1/4, zwei bis sieben Schritte",
                "2": "andere Startbrüche, Ziel ist das Doppelte des ersten Gusses",
                "3": "Tabelle der Reste fortsetzen, nach wie vielen Güssen der Rest unter eine Grenze fällt"
              },
              "typeHint": "Bruchlücken, Zahlenlücke, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-rundungsfalle",
              "title": "Die Rundungs-Falle",
              "description": "Aus gerundeten Zahlen die kleinste und die größte mögliche ungerundete Zahl bestimmen und erkennen, dass die Summe der gerundeten Zahlen nur eine Näherung ist.",
              "coverage": "new",
              "levels": {
                "1": "eine auf Zehntel gerundete Zahl",
                "2": "zwei auf Zehntel gerundete Zahlen, kleinste und größte Summe",
                "3": "eine Zahl auf ganze Zahlen, eine auf Zehntel gerundet"
              },
              "typeHint": "Zahlenlücken mit Komma, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-fehlerdetektiv",
              "title": "Der Fehler-Detektiv",
              "description": "Den Fehler in einer fertigen Rechnung finden und die Aufgabe richtig rechnen.",
              "coverage": "new",
              "levels": {
                "1": "Brüche addieren oder abziehen mit einem typischen Fehler",
                "2": "Dezimalzahlen mit typischen Fehlern bei Stellen, Übertrag oder Komma",
                "3": "gemischte Zahlen mit Entbündeln und Addition gemischter Zahlen"
              },
              "typeHint": "Auswahl der Fehlerart, Bruchlücke bzw. Zahlenlücke",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-klassenfahrt",
              "title": "Bus oder Autos?",
              "description": "Die Benzinkosten mehrerer Autos so wählen, dass sie zusammen genau eine vorgegebene Summe ergeben und jedes Auto im erlaubten Bereich bleibt, und die Ersparnis gegenüber dem Bus bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "drei Autos, ein Betrag gegeben",
                "2": "vier Autos",
                "3": "fünf Autos, zwei Beträge gegeben, enger Bereich"
              },
              "typeHint": "Zahlenlücken mit Geld und Bedingung (Bereich je Betrag, feste Summe), Zahlenlücke",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-bruch-bingo",
              "title": "Spiel: Bruch-Bingo",
              "description": "Rechne Aufgaben mit Brüchen und tippe das Ergebnis auf der Karte an. Auf der Karte lauern die Ergebnisse typischer Fehler, zum Beispiel addierte Nenner. Manche Ergebnisse stehen nicht auf der Karte.",
              "coverage": "new",
              "levels": {
                "1": "gleichnamige Brüche",
                "2": "ungleichnamige Brüche, ein Nenner passt in den anderen",
                "3": "beliebige Nenner, gemischte Zahlen als Ergebnis, zwei Reihen"
              },
              "typeHint": "Spiel (Ergebnisfeld auf der Karte antippen), allein",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-dezimal-domino",
              "title": "Spiel: Dezimal-Domino",
              "description": "Lege Aufgaben und Ergebnisse zu einer Kette (3,4 + 1,25 und 4,65). Steine, die fast passen, zeigen typische Rechenfehler, zum Beispiel das Komma an der falschen Stelle.",
              "coverage": "new",
              "levels": {
                "1": "Kette aus 6 Steinen, Zehntel plus und minus Zehntel, 1 Stein, der fast passt",
                "2": "Kreis aus 8 Steinen, Zehntel und Hundertstel gemischt, 2 Steine, die fast passen",
                "3": "Kreis aus 10 Steinen, Runden und Nullen beim Subtrahieren (10 − 3,47), 3 Steine, die fast passen"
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
      "id": "f6-kapitel-3",
      "number": "3",
      "title": "Kreis und Winkel",
      "sections": [
        {
          "id": "f6-3-1-kreis",
          "number": "3.1",
          "title": "Kreis",
          "blocks": [
            {
              "id": "kreis-begriffe",
              "title": "Mittelpunkt, Radius, Durchmesser und Sehne erkennen",
              "description": "Markierte Punkte und Strecken in einem Kreis dem richtigen Fachbegriff zuordnen und Aussagen dazu prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Mittelpunkt, Radius, Durchmesser",
                "2": "zusätzlich Sehne und Kreislinie",
                "3": "Aussagen prüfen („Jeder Durchmesser ist eine Sehne“, „Die längste Sehne ist ein Durchmesser“)"
              },
              "typeHint": "Zuordnen (Beschriftungen a, b, c in der Zeichnung ↔ Begriffe), Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "kreis-radius-durchmesser",
              "title": "Radius und Durchmesser ineinander umrechnen",
              "description": "Aus dem Radius den Durchmesser bestimmen und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "ganze cm",
                "2": "Kommazahlen und mm (d = 7 cm, r = 6,5 cm)",
                "3": "Einheit wechseln (r = 45 mm, d in cm) und Kreise in Alltagsgegenständen (Münze, Zirkuszelt)"
              },
              "typeHint": "Zahleingabe mit Einheit, Tabelle",
              "digital": "gut"
            },
            {
              "id": "kreis-masse-ablesen",
              "title": "Radius und Durchmesser in Zeichnungen bestimmen",
              "description": "In Zeichnungen auf Kästchenpapier (1 Kästchen = 0,5 cm) Radius und Durchmesser von Kreisen ablesen.",
              "coverage": "new",
              "levels": {
                "1": "ein Kreis, Mittelpunkt und Radius auf Gitterlinien",
                "2": "Kreise mit gemeinsamem Mittelpunkt",
                "3": "sich berührende Kreise, deren Maße man nur über die Nachbarkreise erschließen kann"
              },
              "typeHint": "Zahleingabe mit Einheit zur Kästchenzeichnung",
              "digital": "gut"
            },
            {
              "id": "kreis-radius-erschliessen",
              "title": "Radien in zusammengesetzten Kreisfiguren berechnen",
              "description": "Aus der Gesamtbreite einer Figur (Kreise in einer Reihe, Halbkreisbögen, Kreis im Quadrat) den Radius bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "gleich große Kreise nebeneinander in einem Streifen bekannter Länge",
                "2": "Kreis passt genau in ein Quadrat bzw. berührt die Ecken nicht",
                "3": "Figur aus großen und kleinen Halbkreisen (Gesamtbreite gegeben)"
              },
              "typeHint": "Zahleingabe mit Einheit zur Figur",
              "digital": "gut"
            },
            {
              "id": "kreis-zeichnen",
              "title": "Kreise mit gegebenem Radius oder Durchmesser zeichnen",
              "description": "Einen Kreis um einen Mittelpunkt mit vorgegebenem Radius oder Durchmesser zeichnen.",
              "coverage": "new",
              "levels": {
                "1": "Radius in ganzen cm",
                "2": "Durchmesser gegeben, Radius in mm",
                "3": "zwei Kreise mit gemeinsamem Mittelpunkt (r = 4 cm und d = 4 cm) oder Mittelpunkt auf der Kreislinie eines anderen Kreises"
              },
              "typeHint": "NEU „Kreis ziehen“: Mittelpunkt ist gegeben oder wird gesetzt, der Radius wird gezogen und rastet auf mm (keine Maßanzeige)",
              "digital": "eingeschränkt (Zirkelführung bleibt analog, geprüft wird nur der Radius mit ±1 mm)"
            },
            {
              "id": "kreis-abstand-punkte",
              "title": "Punkte innerhalb, auf und außerhalb eines Kreises bestimmen",
              "description": "Im Koordinatensystem entscheiden, welche Punkte weniger, genau oder mehr als den Radius vom Mittelpunkt entfernt sind.",
              "coverage": "new",
              "levels": {
                "1": "Punkte auf derselben Gitterlinie wie der Mittelpunkt",
                "2": "drei Punkte setzen (innen, auf, außen)",
                "3": "Schatzsuche: Punkte auswählen, die höchstens … vom einen und mehr als … vom anderen Ort entfernt sind (Kreise sind eingezeichnet)"
              },
              "typeHint": "Mehrfachauswahl von Punkten im Koordinatensystem bzw. Punkt setzen",
              "digital": "gut"
            },
            {
              "id": "kreis-lage-zweier-kreise",
              "title": "Lage zweier Kreise zueinander bestimmen",
              "description": "Aus Radien und Abstand der Mittelpunkte entscheiden, ob sich zwei Kreise schneiden, berühren oder nicht treffen.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Radien, Mittelpunkte auf einer Linie",
                "2": "verschiedene Radien",
                "3": "drei Kreise, höchstmögliche Zahl der Schnittpunkte"
              },
              "typeHint": "Auswahl (0, 1 oder 2 gemeinsame Punkte), bei schwer Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-3-2-winkel",
          "number": "3.2",
          "title": "Winkel",
          "blocks": [
            {
              "id": "winkel-teile-benennen",
              "title": "Scheitelpunkt und Schenkel eines Winkels erkennen",
              "description": "In Zeichnungen Scheitelpunkt und Schenkel benennen und erkennen, dass zwei Strahlen immer zwei Winkel bilden.",
              "coverage": "new",
              "levels": {
                "1": "Scheitelpunkt und Schenkel eines Winkels benennen",
                "2": "zu zwei Strahlen beide Winkel erkennen (farbige Bögen)",
                "3": "Winkel in einem Dreieck oder Viereck zählen und zuordnen"
              },
              "typeHint": "Zuordnen, Auswahl",
              "digital": "gut"
            },
            {
              "id": "winkel-bezeichnen",
              "title": "Winkel mit griechischen Buchstaben, Schenkeln oder drei Punkten bezeichnen",
              "description": "Die richtige Schreibweise wählen und dabei die Reihenfolge gegen den Uhrzeigersinn beachten.",
              "coverage": "new",
              "levels": {
                "1": "griechische Buchstaben α bis ε und Schreibweise mit zwei Schenkeln",
                "2": "Schreibweise mit drei Punkten",
                "3": "Innenwinkel in Dreiecken und Vierecken, Stolperstelle mit vertauschter Reihenfolge (∢CBA statt ∢ABC)"
              },
              "typeHint": "Lücken mit Auswahl der Buchstaben (∢☐☐☐), Zuordnen",
              "digital": "gut"
            },
            {
              "id": "winkel-groesse-vergleichen",
              "title": "Winkel der Größe nach vergleichen",
              "description": "Ohne Messen entscheiden, welcher Winkel größer ist, auch wenn die Schenkel verschieden lang sind.",
              "coverage": "new",
              "levels": {
                "1": "zwei Winkel mit deutlich verschiedener Öffnung",
                "2": "großer Winkel mit kurzen Schenkeln gegen kleinen Winkel mit langen Schenkeln",
                "3": "vier Winkel in verschiedenen Lagen ordnen, Blickwinkel in einer Sachsituation vergleichen"
              },
              "typeHint": "Auswahl bzw. Sortieren",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-3-3-winkel-messen",
          "number": "3.3",
          "title": "Winkel messen",
          "blocks": [
            {
              "id": "winkel-arten-erkennen",
              "title": "Winkelarten bestimmen",
              "description": "Einem Winkel (als Zeichnung oder als Gradzahl) seine Winkelart zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Gradzahlen den Winkelarten zuordnen",
                "2": "gezeichnete Winkel zuordnen, auch nahe 90° und 180°",
                "3": "Grenzfälle (90°, 180°, 360°) und Zahlenbereiche („größer als 90°, aber kleiner als 180°“)"
              },
              "typeHint": "Zuordnen (Gruppen), Auswahl",
              "digital": "gut"
            },
            {
              "id": "winkel-schaetzen",
              "title": "Winkelgrößen schätzen",
              "description": "Die Größe eines Winkels abschätzen, z. B. über den Vergleich mit einem rechten Winkel.",
              "coverage": "new",
              "levels": {
                "1": "vier Winkel vier deutlich verschiedenen Gradzahlen zuordnen",
                "2": "Schätzwert eingeben, richtig im Bereich ±15°",
                "3": "±10°, auch stumpfe und überstumpfe Winkel"
              },
              "typeHint": "Zuordnen (Winkel ↔ Gradzahlen) bzw. Zahleingabe mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "winkel-messen",
              "title": "Winkel messen",
              "description": "Den Nullpunkt des Geodreiecks auf den Scheitelpunkt legen, die lange Seite auf einen Schenkel und an der richtigen Skala ablesen.",
              "coverage": "new",
              "levels": {
                "1": "ein Schenkel waagerecht, Vielfache von 5°",
                "2": "beliebige Lage, auf 1° genau, auch stumpfe Winkel",
                "3": "Innenwinkel eines Dreiecks aus einem Koordinatensystem messen"
              },
              "typeHint": "NEU „virtuelles Geodreieck“ zum Verschieben und Drehen über dem Winkel, Ergebnis als Zahleingabe (Toleranz ±2°)",
              "digital": "eingeschränkt (Handhabung des echten Geodreiecks bleibt analog)"
            },
            {
              "id": "winkel-ueberstumpf-messen",
              "title": "Überstumpfe Winkel über den Ergänzungswinkel bestimmen",
              "description": "Den kleineren Winkel am Scheitelpunkt messen und von 360° abziehen.",
              "coverage": "new",
              "levels": {
                "1": "Ergänzungswinkel ist angegeben, überstumpfen Winkel berechnen",
                "2": "Ergänzungswinkel messen, dann rechnen",
                "3": "überstumpfer Winkel ∢ABC aus Punkten im Koordinatensystem"
              },
              "typeHint": "Zahleingabe, bei mittel mit virtuellem Geodreieck",
              "digital": "eingeschränkt (Messen virtuell)"
            },
            {
              "id": "winkel-vollwinkel-berechnen",
              "title": "Winkel am Vollwinkel und gestreckten Winkel berechnen",
              "description": "Fehlende Winkel ohne Messen aus 360° oder 180° berechnen, auch bei gleichmäßig geteilten Kreisen.",
              "coverage": "new",
              "levels": {
                "1": "α + β = 360° bzw. 180°, ein Winkel gegeben",
                "2": "Vollkreis in n gleich große Teile (360° : n)",
                "3": "mehrere Teilwinkel zusammen (3 von 10 Teilen), Figuren mit gleich großen und gegebenen Winkeln"
              },
              "typeHint": "Zahleingabe (Grad) zur Zeichnung",
              "digital": "gut"
            },
            {
              "id": "winkel-uhr",
              "title": "Winkel zwischen Uhrzeigern bestimmen",
              "description": "Zu Uhrzeiten den Winkel zwischen Stunden- und Minutenzeiger berechnen und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "volle Stunden, kleinerer Winkel (30° je Stunde)",
                "2": "beide Winkel α und β, Minutenzeiger überstreicht Winkel (6° je Minute)",
                "3": "Stundenzeiger wandert mit (8:20 Uhr → 130°), Uhrzeit zu einem Winkel wählen"
              },
              "typeHint": "Zahleingabe (Grad bzw. Minuten), Uhrbild",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-3-4-winkel-zeichnen",
          "number": "3.4",
          "title": "Winkel zeichnen",
          "blocks": [
            {
              "id": "winkel-zeichnen",
              "title": "Winkel bis 180° zeichnen",
              "description": "Am ersten Schenkel mit dem Scheitelpunkt am Nullpunkt einen Winkel vorgegebener Größe antragen.",
              "coverage": "new",
              "levels": {
                "1": "erster Schenkel waagerecht, Vielfache von 10°",
                "2": "beliebige Gradzahl, erster Schenkel schräg",
                "3": "Winkel an einer vorgegebenen Strecke antragen (bei B mit Schenkel BA), auch im Uhrzeigersinn"
              },
              "typeHint": "NEU „Schenkel drehen“: der zweite Schenkel wird um den Scheitelpunkt gezogen, das virtuelle Geodreieck darf benutzt werden, keine Gradanzeige (Toleranz ±2°)",
              "digital": "eingeschränkt (Zeichnen mit echtem Geodreieck bleibt analog)"
            },
            {
              "id": "winkel-ueberstumpf-zeichnen",
              "title": "Überstumpfe Winkel zeichnen",
              "description": "Den Ergänzungswinkel zu 360° berechnen und zeichnen bzw. über einen gestreckten Winkel plus Rest zeichnen.",
              "coverage": "new",
              "levels": {
                "1": "nur den Ergänzungswinkel berechnen (250° → 110°)",
                "2": "überstumpfen Winkel zeichnen",
                "3": "Verfahren „gestreckter Winkel + Rest“ (220° = 180° + 40°) in Schritten"
              },
              "typeHint": "Zahleingabe (Ergänzungswinkel), dann „Schenkel drehen“",
              "digital": "eingeschränkt (virtuelles Geodreieck)"
            },
            {
              "id": "winkel-zusammensetzen",
              "title": "Winkel aneinanderlegen und fehlende Teilwinkel berechnen",
              "description": "Winkel mit gemeinsamem Scheitelpunkt addieren, zu 90°, 180° oder 360° ergänzen und Winkel aus Beziehungen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Summe zweier aneinandergelegter Winkel",
                "2": "drei Winkel aus einer Auswahl, die zusammen einen rechten Winkel ergeben",
                "3": "Winkel mit Beziehungen („doppelt so groß wie“, „dreimal so groß wie“), die zusammen einen gestreckten Winkel bilden"
              },
              "typeHint": "Zahleingabe, Mehrfachauswahl (passende Kombination)",
              "digital": "gut"
            },
            {
              "id": "winkel-fehler-finden",
              "title": "Mess- und Zeichenfehler bei Winkeln erkennen",
              "description": "Beurteilen, wer richtig gemessen oder gezeichnet hat, und den Fehler benennen.",
              "coverage": "new",
              "levels": {
                "1": "falsche Skala abgelesen (75° statt 105°)",
                "2": "Nullpunkt nicht am Scheitelpunkt, Winkelart verwechselt",
                "3": "überstumpfen und stumpfen Winkel verwechselt (210° als 150° gezeichnet)"
              },
              "typeHint": "Auswahl mit Begründung (Stolperstelle)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-3-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-uhrzeiger",
              "title": "Der Winkel zwischen den Uhrzeigern",
              "description": "Die Stellung beider Zeiger in Grad berechnen, den kleineren Winkel dazwischen bestimmen und Uhrzeiten zu einem Winkel finden.",
              "coverage": "new",
              "levels": {
                "1": "volle und halbe Stunden",
                "2": "Zeiten mit Minuten, dazu zwei volle Stunden zu einem Winkel nennen",
                "3": "andere Minutenzahlen, auch Winkel von 30° und 150° bei vollen Stunden"
              },
              "typeHint": "Zahlenlücken mit Grad, Uhr, Zahlenlücken mit Bedingung (zwei verschiedene Stunden)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-schatzsuche",
              "title": "Schatzsuche mit dem Zirkel",
              "description": "Aus zwei Abständen zu zwei Orten die möglichen Schatzorte finden, indem man Kreise zeichnet und die Schnittpunkte setzt.",
              "coverage": "new",
              "levels": {
                "1": "Abstände in Kästchen, ein Schnittpunkt, rechtwinklige Dreiecke 3-4-5 und 6-8-10",
                "2": "Abstände in cm umrechnen, beide Schnittpunkte setzen",
                "3": "erst bestimmen, ob es 0, 1 oder 2 Orte gibt, dann zeichnen bzw. begründen"
              },
              "typeHint": "Zirkel (Kreise zeichnen) und Schnittpunkte setzen, Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-winkelfaecher",
              "title": "Gleiche Winkel um einen Punkt",
              "description": "Einen Vollwinkel in gleiche Teile teilen, Winkel im Kreis und im regelmäßigen Vieleck bestimmen und begründen, warum die Blume aufgeht.",
              "coverage": "new",
              "levels": {
                "1": "Torte, Pizza oder Glücksrad mit 4 bis 45 Teilen, einen Winkel zeichnen",
                "2": "Vieleck im Kreis, Winkel am Mittelpunkt und an der Seite",
                "3": "rückwärts aus einem Winkel die Eckenzahl bestimmen, Blume mit sechs Radien begründen"
              },
              "typeHint": "Zahlenlücken mit Grad, Winkel zeichnen mit dem Geodreieck, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-beruehrende-kreise",
              "title": "Kreise, die sich berühren",
              "description": "Abstände von Mittelpunkten sich berührender Kreise aus den Radien bestimmen und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "drei gleiche Kreise, Seiten und Umfang des Mittelpunktdreiecks",
                "2": "Reihe aus großen und kleinen Kreisen, Länge oder kleiner Radius gesucht",
                "3": "drei verschieden große Kreise, aus den Seiten die Radien zurückrechnen"
              },
              "typeHint": "Zeichnung mit Kreisen, Zahlenlücken mit Einheit",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-winkel-schaetzmeister",
              "title": "Spiel: Winkel-Schätzmeister",
              "description": "Stelle den Winkel nach Gefühl ein, indem du den zweiten Schenkel drehst. Danach misst die App nach und zeigt dir die Abweichung. Spitze, stumpfe und überstumpfe Winkel.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Schenkel drehen oder ziehen, Plus/Minus-Knöpfe), allein gegen die App",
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
      "id": "f6-kapitel-4",
      "number": "4",
      "title": "Brüche und Dezimalzahlen multiplizieren und dividieren",
      "sections": [
        {
          "id": "f6-4-1-brueche-vervielfachen",
          "number": "4.1",
          "title": "Brüche vervielfachen",
          "blocks": [
            {
              "id": "bruch-mult-nat-bild",
              "title": "Vervielfachen von Brüchen am Bild und als Summe darstellen",
              "description": "Zu Bildern die Multiplikation aufschreiben und die Multiplikation als wiederholte Addition schreiben.",
              "coverage": "new",
              "levels": {
                "1": "Bild → Rechnung (3 · 2/7)",
                "2": "Multiplikation als wiederholte Addition und Ergebnis",
                "3": "Ergebnis größer als 1, als gemischte Zahl mit Bild"
              },
              "typeHint": "Bruchlücken unter Kreis- oder Rechteckbildern",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-nat",
              "title": "Brüche mit natürlichen Zahlen multiplizieren",
              "description": "Zähler mal Zahl, Nenner beibehalten, möglichst vor dem Multiplizieren kürzen.",
              "coverage": "new",
              "levels": {
                "1": "Ergebnis echt und nicht kürzbar",
                "2": "Ergebnis kürzen oder als gemischte Zahl",
                "3": "vor dem Multiplizieren kürzen (9 · 5/36, 60 · 26/45)"
              },
              "typeHint": "Bruchlücken, bei leicht Zwischenschritt (☐ · ☐)/☐",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-nat-luecken",
              "title": "Fehlende Zahlen beim Vervielfachen ergänzen",
              "description": "Fehlenden Faktor, Zähler oder Nenner so bestimmen, dass die Rechnung stimmt.",
              "coverage": "new",
              "levels": {
                "1": "fehlender Zähler im Ergebnis",
                "2": "fehlende natürliche Zahl",
                "3": "fehlender Nenner bei gekürztem Ergebnis, Faktor so wählen, dass das Ergebnis eine natürliche Zahl ist"
              },
              "typeHint": "Lücke an beliebiger Stelle",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-vs-erweitern",
              "title": "Vervielfachen und Erweitern unterscheiden",
              "description": "Entscheiden, ob sich der Wert eines Bruchs ändert, und beide Ergebnisse angeben.",
              "coverage": "new",
              "levels": {
                "1": "„Vervielfache mit 2“ gegen „Erweitere mit 2“ ausrechnen",
                "2": "entscheiden, welche Rechnung den Wert verändert",
                "3": "Behauptungen prüfen (2 · 3/5 = 6/10?)"
              },
              "typeHint": "Auswahl und Bruchlücken (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-nat-sachaufgaben",
              "title": "Sachaufgaben zum Vervielfachen von Brüchen lösen",
              "description": "Rezepte für mehr Personen, Flaschen im Kasten, Lernzeiten über mehrere Tage.",
              "coverage": "new",
              "levels": {
                "1": "Ergebnis natürliche Zahl (12 · 3/4 l)",
                "2": "Ergebnis gemischte Zahl, Rezept mit mehreren Zutaten",
                "3": "zwei Produkte vergleichen (14 · 1/2 h gegen 10 · 3/4 h) oder Rest vom Ganzen bestimmen"
              },
              "typeHint": "Zahlenlücken mit Einheit bzw. gemischter Zahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-2-brueche-teilen",
          "number": "4.2",
          "title": "Brüche teilen",
          "blocks": [
            {
              "id": "bruch-div-nat-bild",
              "title": "Teilen von Brüchen am Bild verstehen",
              "description": "Am Kreis oder Rechteck sehen, wie ein Anteil gerecht geteilt wird: Teile zusammenfassen oder jedes Teil weiter zerlegen.",
              "coverage": "new",
              "levels": {
                "1": "Zähler durch die Zahl teilbar (4/5 : 2)",
                "2": "jedes Teil halbieren (3/4 : 2 = 3/8)",
                "3": "entscheiden, bei welcher Aufgabe nur das Verfeinern geht"
              },
              "typeHint": "Bruchlücken unter Bildern, Auswahl des passenden Bildes",
              "digital": "gut"
            },
            {
              "id": "bruch-div-nat",
              "title": "Brüche durch natürliche Zahlen teilen",
              "description": "Nenner mal Zahl rechnen bzw. den Zähler teilen, Ergebnis kürzen.",
              "coverage": "new",
              "levels": {
                "1": "Zähler teilbar (6/7 : 3)",
                "2": "Nenner mal Zahl, Ergebnis kürzen",
                "3": "vor dem Multiplizieren kürzen (42/9 : 21), gemischte Zahlen (1 1/2 : 3)"
              },
              "typeHint": "Bruchlücken",
              "digital": "gut"
            },
            {
              "id": "bruch-div-vs-kuerzen",
              "title": "Teilen und Kürzen unterscheiden",
              "description": "Erkennen, dass Kürzen den Wert nicht ändert, Teilen aber schon.",
              "coverage": "new",
              "levels": {
                "1": "„Kürze 4/6 durch 2“ gegen „Teile 4/6 durch 2“",
                "2": "typische Fehler erkennen (Zähler und Nenner geteilt)",
                "3": "Aussagen prüfen und berichtigen"
              },
              "typeHint": "Auswahl und Bruchlücken (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "bruch-div-nat-sachaufgaben",
              "title": "Sachaufgaben zum Teilen von Brüchen lösen",
              "description": "Saft auf Gläser verteilen, Reste von Pizza oder Kuchen teilen, Zeiten dritteln.",
              "coverage": "new",
              "levels": {
                "1": "ein Anteil wird gleichmäßig verteilt (1/2 l auf 3 Gläser)",
                "2": "erst den Rest bestimmen, dann teilen",
                "3": "Ergebnis in kleinerer Einheit angeben (1/3 von 1 1/2 s bzw. 3/4 h durch 5 in Minuten)"
              },
              "typeHint": "Zahlenlücken mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-3-brueche-multiplizieren",
          "number": "4.3",
          "title": "Brüche multiplizieren",
          "blocks": [
            {
              "id": "bruch-mult-flaechenmodell",
              "title": "Anteil von einem Anteil im Rechteck darstellen",
              "description": "Am Rechteck, das in beide Richtungen eingeteilt ist, den doppelt gefärbten Anteil als Produkt ablesen oder selbst färben.",
              "coverage": "new",
              "levels": {
                "1": "Stammbruch von Stammbruch ablesen (1/2 von 1/3)",
                "2": "Nichtstammbrüche ablesen (2/3 von 3/4)",
                "3": "selbst färben: erst 3/4 des Rasters, dann 2/3 davon (Raster 3 × 4)"
              },
              "typeHint": "Bruchlücken zum Bild bzw. Kästchen im Raster färben",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-anteil-von",
              "title": "„Anteil von“ als Produkt berechnen",
              "description": "Aufgaben wie „3/5 von 2/7“ als Multiplikation schreiben und ausrechnen.",
              "coverage": "new",
              "levels": {
                "1": "Stammbruch von Stammbruch",
                "2": "beliebige Brüche",
                "3": "mit Kürzen und bei drei Anteilen („die Hälfte von 2/3 von 3/4“)"
              },
              "typeHint": "Rechenkette mit Bruchlücken",
              "digital": "gut"
            },
            {
              "id": "bruch-mult",
              "title": "Brüche multiplizieren",
              "description": "Zähler mal Zähler, Nenner mal Nenner, vorher kürzen.",
              "coverage": "new",
              "levels": {
                "1": "nicht kürzbar (2/3 · 4/5)",
                "2": "einmal über Kreuz kürzen",
                "3": "mehrfach kürzen, drei Faktoren (20/21 · 7/18 · 3/5)"
              },
              "typeHint": "Bruchlücken, bei mittel/schwer Zwischenschritt auf gemeinsamem Bruchstrich",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-gemischt",
              "title": "Gemischte Zahlen multiplizieren",
              "description": "Gemischte Zahlen in unechte Brüche umwandeln und multiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "gemischte Zahl mal Stammbruch",
                "2": "zwei gemischte Zahlen",
                "3": "mit Kürzen, Ergebnis als gemischte Zahl"
              },
              "typeHint": "Rechenkette mit Bruchlücken und gemischter Zahl als Ergebnis",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-anteil-groesse",
              "title": "Anteile von Größen mit Bruchangaben berechnen",
              "description": "Zum Beispiel ein Viertel von einem halben Kilometer oder zwei Drittel einer Dreiviertelstunde bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Ergebnis in kleinerer Einheit ganzzahlig (die Hälfte einer halben Stunde = 15 min)",
                "2": "Ergebnis als Bruch der Einheit (ein Drittel von 3/4 l)",
                "3": "gemischte Zahlen (2/3 von 2 1/4 h) mit Umrechnen"
              },
              "typeHint": "Zahleingabe mit Einheit bzw. Bruchlücke mit Einheit",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-luecken",
              "title": "Fehlende Zahlen in Produkten von Brüchen ergänzen",
              "description": "Fehlenden Zähler oder Nenner eines Faktors oder des Ergebnisses bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "fehlender Zähler im Ergebnis",
                "2": "fehlender Zähler eines Faktors",
                "3": "fehlender Nenner bei gekürztem Ergebnis"
              },
              "typeHint": "Lücke an beliebiger Stelle",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-mauer",
              "title": "Multiplikationsmauern mit Brüchen lösen",
              "description": "In Mauern, in denen jeder Stein das Produkt der beiden darunter ist, die Lücken füllen.",
              "coverage": "new",
              "levels": {
                "1": "untere Reihe gegeben",
                "2": "Lücke in der unteren Reihe, bei der Zähler und Nenner des oberen Steins durch die des bekannten Faktors teilbar sind (1/2 · ☐ = 3/8)",
                "3": "eigene Mauer mit dem Wert 1 oben (freie Lösung mit Wertprüfung)"
              },
              "typeHint": "Rechenmauer mit Bruchlücken",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-veraenderung",
              "title": "Veränderungen von Produkten vorhersagen",
              "description": "Ohne zu rechnen sagen, wie sich ein Produkt ändert, wenn Zähler oder Nenner eines Faktors verdoppelt werden.",
              "coverage": "new",
              "levels": {
                "1": "Zähler eines Faktors verdoppelt",
                "2": "Nenner eines Faktors verdoppelt",
                "3": "Zähler des einen und Nenner des anderen Faktors verdoppelt, Aufgabenserien fortsetzen"
              },
              "typeHint": "Auswahl (verdoppelt, halbiert, bleibt gleich, vervierfacht)",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-fehler",
              "title": "Fehler beim Multiplizieren von Brüchen finden",
              "description": "Falsches Kürzen (innerhalb einer Summe, nur im Zähler) und falsche Rechenregeln erkennen.",
              "coverage": "new",
              "levels": {
                "1": "nicht vollständig gekürzt",
                "2": "Zähler mit Zähler gekürzt",
                "3": "gemischte Zahlen ohne Umwandlung multipliziert"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl, danach Bruchlücke (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "bruch-mult-sachaufgaben",
              "title": "Sachaufgaben zum Anteil vom Anteil lösen",
              "description": "Anteile wie „3/5 der Klasse haben Haustiere, die Hälfte davon Hunde“ oder Beete im Schulgarten berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Anteil vom Anteil als Bruch",
                "2": "zusätzlich die Anzahl aus der Gesamtzahl (25 Kinder)",
                "3": "Rest weiter aufteilen (Hälfte, Drittel, Sechstel des Rests) und Flächen in m² angeben"
              },
              "typeHint": "Bruchlücken und Zahleingaben mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-4-brueche-dividieren",
          "number": "4.4",
          "title": "Brüche dividieren",
          "blocks": [
            {
              "id": "bruch-kehrwert",
              "title": "Kehrwerte angeben",
              "description": "Zähler und Nenner vertauschen, auch bei natürlichen Zahlen und gemischten Zahlen.",
              "coverage": "new",
              "levels": {
                "1": "echte Brüche",
                "2": "natürliche Zahlen und unechte Brüche (Kehrwert von 3 ist 1/3)",
                "3": "gemischte Zahlen (erst umwandeln) und Zahl · Kehrwert = 1 ergänzen"
              },
              "typeHint": "Bruchlücken",
              "digital": "gut"
            },
            {
              "id": "bruch-div-wie-oft",
              "title": "„Wie oft passt …?“ mit Brüchen beantworten",
              "description": "Am Streifen- oder Streckenmodell bestimmen, wie oft ein Bruch in eine Zahl oder einen anderen Bruch passt.",
              "coverage": "new",
              "levels": {
                "1": "Stammbruch in natürliche Zahl (Wie oft passt 1/3 in 2?)",
                "2": "Nichtstammbruch in natürliche Zahl (2/3 in 6)",
                "3": "Bruch in Bruch oder in gemischte Zahl (1/2 cm in 9 1/2 cm)"
              },
              "typeHint": "Zahleingabe mit Bild (Streifen, Strecke in cm)",
              "digital": "gut"
            },
            {
              "id": "bruch-div",
              "title": "Brüche dividieren",
              "description": "Mit dem Kehrwert des zweiten Bruchs multiplizieren und kürzen.",
              "coverage": "new",
              "levels": {
                "1": "natürliche Zahl oder Bruch durch Stammbruch",
                "2": "Bruch durch Bruch mit Kürzen",
                "3": "mehrfach kürzen, Ergebnis als gemischte Zahl"
              },
              "typeHint": "Rechenkette mit Bruchlücken (Kehrwert, Produkt, Ergebnis)",
              "digital": "gut"
            },
            {
              "id": "bruch-div-gemischt",
              "title": "Gemischte Zahlen dividieren",
              "description": "In unechte Brüche umwandeln und mit dem Kehrwert rechnen.",
              "coverage": "new",
              "levels": {
                "1": "gemischte Zahl durch natürliche Zahl",
                "2": "gemischte Zahl durch Bruch",
                "3": "gemischte Zahl durch gemischte Zahl"
              },
              "typeHint": "Rechenkette mit Bruchlücken",
              "digital": "gut"
            },
            {
              "id": "bruch-div-luecken",
              "title": "Fehlende Brüche mit der Umkehraufgabe ergänzen",
              "description": "Lücken in Divisions- und Multiplikationsaufgaben über die Umkehroperation füllen.",
              "coverage": "new",
              "levels": {
                "1": "fehlendes Ergebnis mit Kontrolle durch Multiplikation",
                "2": "fehlender Dividend",
                "3": "fehlender Divisor"
              },
              "typeHint": "Bruchlücke an beliebiger Stelle",
              "digital": "gut"
            },
            {
              "id": "bruch-div-groesser-kleiner",
              "title": "Abschätzen, ob ein Quotient größer oder kleiner wird",
              "description": "Entscheiden, ob das Ergebnis größer oder kleiner als der Dividend ist, je nachdem ob der Divisor kleiner oder größer als 1 ist.",
              "coverage": "new",
              "levels": {
                "1": "Division durch Stammbruch",
                "2": "Divisor kleiner oder größer als 1 gemischt",
                "3": "mehrere Quotienten ohne Rechnen ordnen"
              },
              "typeHint": "Auswahl, Sortieren (Stolperstelle „Das Ergebnis kann nicht größer sein“)",
              "digital": "gut"
            },
            {
              "id": "bruch-rechenregel-waehlen",
              "title": "Die passende Rechenregel für Brüche wählen",
              "description": "Gemischte Aufgaben mit allen vier Rechenarten lösen, ohne die Regeln zu verwechseln.",
              "coverage": "new",
              "levels": {
                "1": "Paare wie 2/3 · 4/5 und 2/3 + 4/5",
                "2": "alle vier Rechenarten gemischt",
                "3": "mit gemischten Zahlen und natürlichen Zahlen"
              },
              "typeHint": "Bruchlücken, Aufgaben unterschiedlicher Rechenart gemischt",
              "digital": "gut"
            },
            {
              "id": "bruch-div-sachaufgaben",
              "title": "Sachaufgaben zur Division von Brüchen lösen",
              "description": "Flaschen abfüllen, Obst in Beutel verpacken, Stapelhöhen vergleichen, fehlende Rechteckseiten berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Wie viele 3/4-l-Flaschen aus 12 l?",
                "2": "gemischte Zahlen (Beutel zu 1 1/4 kg)",
                "3": "fehlende Seite eines Rechtecks aus Flächeninhalt und Seite, Ergebnis nicht ganzzahlig und sinnvoll abrunden"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-5-kommaverschiebung-bei-dezimalzahlen",
          "number": "4.5",
          "title": "Kommaverschiebung bei Dezimalzahlen",
          "blocks": [
            {
              "id": "zehnerpotenz-mal",
              "title": "Dezimalzahlen mit 10, 100, 1000 … multiplizieren",
              "description": "Das Komma nach rechts verschieben und fehlende Stellen mit Nullen auffüllen.",
              "coverage": "new",
              "levels": {
                "1": "Aufgabenserie ·10, ·100, ·1000 mit genug Nachkommastellen",
                "2": "Nullen ergänzen (1,2 · 1000)",
                "3": "10 000 und Zahlen kleiner als 1 (0,001 · 100)"
              },
              "typeHint": "Zahleingabe, bei leicht Stellenwerttafel mit Pfeilen",
              "digital": "gut"
            },
            {
              "id": "zehnerpotenz-durch",
              "title": "Dezimalzahlen durch 10, 100, 1000 … dividieren",
              "description": "Das Komma nach links verschieben und fehlende Stellen vor dem Komma mit Nullen auffüllen.",
              "coverage": "new",
              "levels": {
                "1": "Aufgabenserie :10, :100, :1000",
                "2": "führende Nullen ergänzen (31,2 : 1000)",
                "3": "große Zehnerpotenzen und kleine Zahlen (4,1 : 10 000; 0,0102 : 10)"
              },
              "typeHint": "Zahleingabe, bei leicht Stellenwerttafel",
              "digital": "gut"
            },
            {
              "id": "zehnerpotenz-luecke",
              "title": "Fehlende Zehnerpotenzen und Zahlen ergänzen",
              "description": "Bestimmen, mit welcher Zehnerpotenz multipliziert oder durch welche dividiert wurde, bzw. die Ausgangszahl finden.",
              "coverage": "new",
              "levels": {
                "1": "fehlende Zehnerpotenz beim Multiplizieren",
                "2": "Multiplizieren und Dividieren gemischt",
                "3": "fehlende Ausgangszahl"
              },
              "typeHint": "Zahlenlücke, bei leicht Auswahl der Rechenart (· oder :)",
              "digital": "gut"
            },
            {
              "id": "zehnerpotenz-stellenwert",
              "title": "Veränderung des Stellenwerts beschreiben",
              "description": "Angeben, welchen Stellenwert eine Ziffer nach dem Multiplizieren oder Dividieren mit einer Zehnerpotenz hat.",
              "coverage": "new",
              "levels": {
                "1": "·10 bzw. :10",
                "2": "·1000 bzw. :100",
                "3": "zwei Schritte nacheinander (·1000, dann :10)"
              },
              "typeHint": "Auswahl (Stellenwert)",
              "digital": "gut"
            },
            {
              "id": "zehnerpotenz-einheiten",
              "title": "Größen mit Kommaverschiebung umrechnen",
              "description": "Längen, Gewichte, Geld und Volumen in die nächstkleinere oder nächstgrößere Einheit umrechnen.",
              "coverage": "new",
              "levels": {
                "1": "in die kleinere Einheit mit Faktor 10 oder 100 (cm → mm, € → Cent)",
                "2": "in die größere Einheit (1949 m → km)",
                "3": "Faktor 1000 bei g, mg, t und ml, auch Zahlen kleiner als 1 (45 mg in g)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "zehnerpotenz-fehler",
              "title": "Fehler bei der Kommaverschiebung finden",
              "description": "Falsche Richtung oder falsche Anzahl von Stellen erkennen und berichtigen.",
              "coverage": "new",
              "levels": {
                "1": "falsche Richtung",
                "2": "falsche Anzahl Stellen",
                "3": "fehlende oder überzählige Null (2 : 1000 = 0,0002)"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl, danach Zahleingabe (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "zehnerpotenz-sachaufgaben",
              "title": "Sachaufgaben mit Kommaverschiebung lösen",
              "description": "Stapelhöhen, Dicke eines einzelnen Blatts, Wege auf einer Wanderkarte im Maßstab 1 : 100 000.",
              "coverage": "new",
              "levels": {
                "1": "Höhe eines Stapels aus 100 oder 1000 gleichen Dingen",
                "2": "Dicke oder Gewicht eines Einzelstücks aus dem Stapel",
                "3": "Maßstab mit Einheitenwechsel (5,5 cm auf der Karte → km; 12,75 km → cm)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-6-dezimalzahlen-multiplizieren",
          "number": "4.6",
          "title": "Dezimalzahlen multiplizieren",
          "blocks": [
            {
              "id": "dezimal-mult-kopf",
              "title": "Dezimalzahlen im Kopf multiplizieren",
              "description": "Kurze Produkte ausrechnen und dabei die Nachkommastellen zählen.",
              "coverage": "new",
              "levels": {
                "1": "Dezimalzahl mal einstellige natürliche Zahl (0,7 · 8)",
                "2": "Dezimalzahl mal Dezimalzahl (0,13 · 0,3; 1,2 · 0,4)",
                "3": "mit Stufenzahlen (400 · 0,04; 0,08 · 0,01)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dezimal-mult-komma-setzen",
              "title": "Das Komma im Produkt setzen",
              "description": "Zu einem Ergebnis ohne Komma das Komma setzen und fehlende Nullen ergänzen bzw. aus einer Rechnung andere ableiten.",
              "coverage": "new",
              "levels": {
                "1": "zwei Nachkommastellen",
                "2": "führende Nullen nötig (0,1 · 0,343)",
                "3": "aus 123 · 27 = 3321 eine Serie ableiten (1,23 · 0,27; 123 · 0,027)"
              },
              "typeHint": "Zahleingabe bzw. Kommaposition antippen",
              "digital": "gut"
            },
            {
              "id": "dezimal-mult-schriftlich",
              "title": "Dezimalzahlen schriftlich multiplizieren",
              "description": "Ohne Komma schriftlich multiplizieren (Teilproduktzeilen oder Gittermethode) und das Komma nach der Stellenregel setzen.",
              "coverage": "new",
              "levels": {
                "1": "Dezimalzahl mal einstellige Zahl (1,73 · 6)",
                "2": "zwei Dezimalzahlen mit je zwei Ziffern (5,2 · 2,4)",
                "3": "dreistellig mal dreistellig, Nullen im Faktor (2,34 · 7,85; 1,83 · 9,75)"
              },
              "typeHint": "schriftliches Rechenschema (Teilprodukte und Summe oder Gitter), danach Zahleingabe mit Komma",
              "digital": "gut"
            },
            {
              "id": "dezimal-mult-ueberschlag",
              "title": "Produkte von Dezimalzahlen überschlagen",
              "description": "Faktoren geeignet runden und damit das richtige Ergebnis auswählen.",
              "coverage": "new",
              "levels": {
                "1": "beide Faktoren auf Einer runden",
                "2": "Faktor kleiner als 1 geeignet runden (0,23 · 301,7)",
                "3": "aus vier Ergebnissen mit verschiedenen Kommastellen das richtige wählen"
              },
              "typeHint": "Lücken für den Überschlag, Auswahl",
              "digital": "gut"
            },
            {
              "id": "dezimal-mult-vergleich",
              "title": "Produkte ohne Rechnen vergleichen",
              "description": "Mit <, > oder = entscheiden, ob ein Produkt größer als ein Faktor oder als 1 ist oder ob zwei Produkte gleich sind.",
              "coverage": "new",
              "levels": {
                "1": "mal Zahl größer bzw. kleiner als 1",
                "2": "Produkt gegen 1 (0,9 · 1,1 ◻ 1)",
                "3": "Kommaverschiebung in beiden Faktoren (8,5 · 1,2 ◻ 0,85 · 12)"
              },
              "typeHint": "Auswahl im Text (<, >, =)",
              "digital": "gut"
            },
            {
              "id": "dezimal-mult-fehler",
              "title": "Fehler beim Multiplizieren von Dezimalzahlen finden",
              "description": "Falsch gesetzte Kommas und Fehlvorstellungen („Das Produkt ist immer größer“) erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Komma wie beim Addieren gesetzt",
                "2": "scheinbar zu wenige Nachkommastellen, weil eine Endnull wegfällt (0,25 · 0,4 = 0,1 ist richtig)",
                "3": "allgemeine Aussagen über Produkte prüfen"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "dezimal-mult-faktoren-finden",
              "title": "Faktoren zu einem Produkt finden",
              "description": "Kommas in Faktoren setzen oder Faktoren wählen, sodass ein vorgegebenes Produkt entsteht.",
              "coverage": "new",
              "levels": {
                "1": "zwei verschiedene Multiplikationen mit Ergebnis 1,2 oder 0,5",
                "2": "Komma in beiden Faktoren setzen (0050 · 0040 = 2,0)",
                "3": "alle Möglichkeiten oder Ziffern so einsetzen, dass das Produkt möglichst groß wird"
              },
              "typeHint": "Kommaposition antippen bzw. freie Eingabe mit Wertprüfung",
              "digital": "gut"
            },
            {
              "id": "dezimal-mult-sachaufgaben",
              "title": "Sachaufgaben zur Multiplikation von Dezimalzahlen lösen",
              "description": "Einkauf nach Kilopreis, Vergrößerung mit einer Lupe, Seemeilen in Kilometer, Flächeninhalt von Rechtecken.",
              "coverage": "new",
              "levels": {
                "1": "Preis für eine Menge (1,90 €/kg · 0,8 kg)",
                "2": "Einkaufszettel mit mehreren Posten, Preise auf Cent runden",
                "3": "Rechteckfläche mit verschiedenen Einheiten (a = 1,25 m, b = 3,7 dm)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-7-dezimalzahlen-dividieren",
          "number": "4.7",
          "title": "Dezimalzahlen dividieren",
          "blocks": [
            {
              "id": "dezimal-div-nat-kopf",
              "title": "Dezimalzahlen im Kopf durch natürliche Zahlen dividieren",
              "description": "Kurze Divisionen stellengerecht im Kopf lösen.",
              "coverage": "new",
              "levels": {
                "1": "Zehntel durch einstellige Zahl (2,4 : 3; 10,6 : 2)",
                "2": "Hundertstel und Ergebnisse unter 1 (0,36 : 6; 1,2 : 12)",
                "3": "Nullen im Ergebnis (0,01 : 2; 6,4 : 20)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dezimal-div-nat-schriftlich",
              "title": "Dezimalzahlen schriftlich durch natürliche Zahlen dividieren",
              "description": "Schriftlich dividieren, beim Überschreiten des Kommas im Ergebnis das Komma setzen und Endnullen anhängen.",
              "coverage": "new",
              "levels": {
                "1": "Division geht ohne Endnull auf (5,85 : 5)",
                "2": "Endnullen anhängen (3,48 : 8)",
                "3": "Ergebnis mit Nullen nach dem Komma (0,09 : 40), zweistelliger Divisor"
              },
              "typeHint": "schriftliches Rechenschema (Division, ausführlich oder Kurzform), Probe als Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dezimal-div-rest-dezimal",
              "title": "Divisionen mit Rest als Dezimalzahl schreiben",
              "description": "Ein Ergebnis „mit Rest“ und als Dezimalzahl angeben.",
              "coverage": "new",
              "levels": {
                "1": "Divisor 2, 4 oder 5",
                "2": "Divisor 8",
                "3": "Dividend kleiner als der Divisor (9 : 12)"
              },
              "typeHint": "Lücken (Ganze, Rest, Dezimalzahl)",
              "digital": "gut"
            },
            {
              "id": "dezimal-div-komma-verschieben",
              "title": "Divisionen durch Kommaverschiebung umformen",
              "description": "Bei Dividend und Divisor das Komma gleich weit verschieben, bis der Divisor eine natürliche Zahl ist.",
              "coverage": "new",
              "levels": {
                "1": "Divisor mit einer Nachkommastelle (0,36 : 0,3 = 3,6 : 3)",
                "2": "zwei Nachkommastellen, Dividend mit weniger Stellen (1,7 : 0,25 = 170 : 25)",
                "3": "natürliche Zahl durch Tausendstel (45 : 0,003)"
              },
              "typeHint": "Lücken in der umgeformten Aufgabe (☐ : ☐), bei leicht mit Ergebnis",
              "digital": "gut"
            },
            {
              "id": "dezimal-div",
              "title": "Durch Dezimalzahlen dividieren",
              "description": "Umformen und dann im Kopf oder schriftlich dividieren.",
              "coverage": "new",
              "levels": {
                "1": "kopfrechenbar (1,2 : 0,4; 10 : 0,5)",
                "2": "schriftlich (8,32 : 0,2; 2,156 : 1,1)",
                "3": "große Ergebnisse (0,75 : 0,001) und Probe durch Multiplikation"
              },
              "typeHint": "Zahleingabe, bei mittel/schwer schriftliches Rechenschema",
              "digital": "gut"
            },
            {
              "id": "dezimal-div-ueberschlag",
              "title": "Quotienten überschlagen und Kommas prüfen",
              "description": "Einen guten Überschlag wählen und prüfen, ob im Ergebnis ein Komma fehlt.",
              "coverage": "new",
              "levels": {
                "1": "passenden Überschlag auswählen",
                "2": "prüfen, ob im Ergebnis ein Komma fehlt, und es setzen (0,735 : 0,5 = 147 → 1,47)",
                "3": "mehrere Überschläge beurteilen (Welcher liegt am nächsten?)"
              },
              "typeHint": "Auswahl, Kommaposition antippen",
              "digital": "gut"
            },
            {
              "id": "dezimal-div-runden",
              "title": "Nicht abbrechende Quotienten runden",
              "description": "Schriftlich dividieren, abbrechen und auf Hundertstel runden.",
              "coverage": "new",
              "levels": {
                "1": "durch 3 oder 6",
                "2": "durch 7 oder 9",
                "3": "durch eine Dezimalzahl (0,4 : 0,09)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dezimal-div-serien",
              "title": "Aufgabenserien zur Division nutzen",
              "description": "Aus einer einfachen Aufgabe die Ergebnisse verwandter Aufgaben ableiten und beschreiben, was passiert, wenn der Divisor kleiner wird.",
              "coverage": "new",
              "levels": {
                "1": "Dividend ändert sich um Zehnerpotenzen",
                "2": "Divisor ändert sich (1,6 : 0,5; 1,6 : 0,05; …)",
                "3": "beide ändern sich (917,2 : 40; 91,72 : 4; 9,172 : 0,4)"
              },
              "typeHint": "Tabelle bzw. Lücken zu einer Serie",
              "digital": "gut"
            },
            {
              "id": "dezimal-div-fehler",
              "title": "Fehler beim Dividieren von Dezimalzahlen finden",
              "description": "Falsche Kommaverschiebung und falsch gesetzte Kommas im Ergebnis erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Komma nur beim Divisor verschoben",
                "2": "Komma im Ergebnis vergessen",
                "3": "verschieden weit verschoben"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl, danach Zahleingabe (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "dezimal-div-sachaufgaben",
              "title": "Sachaufgaben zur Division von Dezimalzahlen lösen",
              "description": "Kilopreise vergleichen, Fahrten eines Lastwagens, Dicke einer Folienschicht, Schuhe im Regal.",
              "coverage": "new",
              "levels": {
                "1": "Preis pro Kilogramm",
                "2": "„Wie oft passt …?“ (73,5 t : 3,5 t)",
                "3": "Ergebnis sinnvoll auf- oder abrunden (Schuhpaare im Regal, Sträucher am Zaun)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-8-rechnen-mit-bruechen-und-dezimalzahlen",
          "number": "4.8",
          "title": "Rechnen mit Brüchen und Dezimalzahlen",
          "blocks": [
            {
              "id": "bruchdez-vorrangregeln",
              "title": "Vorrangregeln mit Brüchen und Dezimalzahlen anwenden",
              "description": "Terme mit Klammern, Punkt- und Strichrechnung in der richtigen Reihenfolge berechnen.",
              "coverage": "new",
              "levels": {
                "1": "nur Strich- oder nur Punktrechnung von links nach rechts, Dezimalzahlen",
                "2": "Punkt vor Strich, auch mit Brüchen",
                "3": "Klammern und beide Zahlarten in einem Term"
              },
              "typeHint": "Rechenkette mit Lücken für Zwischenergebnisse",
              "digital": "gut"
            },
            {
              "id": "bruchdez-rechenbaum",
              "title": "Rechenbäume mit Brüchen und Dezimalzahlen",
              "description": "Rechenbäume ausfüllen und Term und Rechenbaum einander zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Rechenbaum ausfüllen",
                "2": "passenden Term zum Rechenbaum auswählen",
                "3": "Rechenbaum mit drei Rechenzeichen zu einem Term vervollständigen"
              },
              "typeHint": "Rechenbaum mit Lücken, Zuordnen",
              "digital": "gut"
            },
            {
              "id": "bruchdez-vorteilhaft",
              "title": "Mit Rechengesetzen vorteilhaft rechnen",
              "description": "Summanden oder Faktoren geschickt vertauschen und zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "Summanden zu ganzen Zahlen ergänzen (0,19 + 2,87 + 0,81)",
                "2": "Faktoren zu 1, 10 oder 100 zusammenfassen (0,2 · 7 · 50)",
                "3": "Brüche mit Kürzen über mehrere Faktoren"
              },
              "typeHint": "Rechenkette mit Lücken",
              "digital": "gut"
            },
            {
              "id": "bruchdez-gesetz-erkennen",
              "title": "Rechengesetze erkennen und prüfen",
              "description": "Zwei Rechnungen vergleichen und angeben, welches Gesetz die Gleichheit begründet oder dass es nicht gilt.",
              "coverage": "new",
              "levels": {
                "1": "Vertauschen bei Addition oder Multiplikation",
                "2": "Klammern versetzen",
                "3": "Subtraktion und Division, bei denen das Gesetz nicht gilt"
              },
              "typeHint": "Auswahl (Kommutativgesetz, Assoziativgesetz, gilt nicht)",
              "digital": "gut"
            },
            {
              "id": "bruchdez-text-in-term",
              "title": "Texte in Rechenausdrücke übersetzen",
              "description": "Anweisungen mit Summe, Differenz, Produkt und Quotient als Term schreiben und berechnen.",
              "coverage": "new",
              "levels": {
                "1": "ein Rechenschritt mit Fachbegriff",
                "2": "„Multipliziere … mit der Summe von …“",
                "3": "umgekehrt: den Term der passenden Beschreibung zuordnen"
              },
              "typeHint": "Auswahl des Terms, dann Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "bruchdez-zahlart-waehlen",
              "title": "Geschickt mit Brüchen oder Dezimalzahlen rechnen",
              "description": "Eine Zahl umwandeln, damit beide Zahlen dieselbe Form haben, und entscheiden, welche Form günstiger ist.",
              "coverage": "new",
              "levels": {
                "1": "Bruch mit abbrechender Dezimalzahl umwandeln (3/4 + 0,25)",
                "2": "Dezimalzahl in Bruch umwandeln (0,7 · 2/3)",
                "3": "entscheiden, wann nur Brüche gehen (periodische Dezimalzahl), und berechnen"
              },
              "typeHint": "Auswahl der Rechenform, Lücken",
              "digital": "gut"
            },
            {
              "id": "bruchdez-fehler",
              "title": "Fehler bei Vorrangregeln und Rechengesetzen finden",
              "description": "Rechnungen beurteilen, in denen Vorrangregeln missachtet oder Gesetze falsch angewandt wurden.",
              "coverage": "new",
              "levels": {
                "1": "Strich vor Punkt gerechnet",
                "2": "Klammer übersehen",
                "3": "Klammer bei der Division versetzt (45 : 2 : 0,2 wie 45 : (2 : 0,2) gerechnet)"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "bruchdez-sachaufgaben",
              "title": "Sachaufgaben mit Termen aus Brüchen und Dezimalzahlen lösen",
              "description": "Länge einer Serie, Wechselgeld beim Einkauf, Gläser aus gemischten Getränken.",
              "coverage": "new",
              "levels": {
                "1": "Term ist gegeben, nur berechnen",
                "2": "passenden Term auswählen und berechnen",
                "3": "Term mit Lücken selbst vervollständigen, Brüche und Dezimalzahlen gemischt (2/5 l und 0,7 l in 0,2-l-Gläser)"
              },
              "typeHint": "Termauswahl und Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-9-ausmultiplizieren-und-ausklammern",
          "number": "4.9",
          "title": "Ausmultiplizieren und Ausklammern",
          "blocks": [
            {
              "id": "bruchdez-ausmultiplizieren",
              "title": "Ausmultiplizieren mit Brüchen und Dezimalzahlen",
              "description": "Eine Zahl mit jedem Glied einer Summe oder Differenz multiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "natürliche Zahl mal Summe von Brüchen, Nenner teilt die Zahl (28 · (1/4 + 1/7))",
                "2": "Dezimalzahlen (0,2 · (700 + 8))",
                "3": "Differenzen und Faktor hinter der Klammer ((10 + 0,3) · 0,3)"
              },
              "typeHint": "Lücken im umgeformten Term, dann Ergebnis",
              "digital": "gut"
            },
            {
              "id": "bruchdez-ausklammern",
              "title": "Ausklammern mit Brüchen und Dezimalzahlen",
              "description": "Einen gemeinsamen Faktor ausklammern und die Klammer zuerst berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Dezimalzahlen mit glatter Klammer (0,7 · 0,8 + 0,7 · 0,2)",
                "2": "Brüche (7/9 · 5 + 7/9 · 4)",
                "3": "Differenzen und gemeinsamer Faktor hinten (4,8 · 0,6 − 3,8 · 0,6)"
              },
              "typeHint": "Lücken im umgeformten Term",
              "digital": "gut"
            },
            {
              "id": "bruchdez-distributiv-entscheiden",
              "title": "Entscheiden, ob das Distributivgesetz hilft",
              "description": "Beurteilen, ob Ausmultiplizieren oder Ausklammern die Rechnung erleichtert, und dann rechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Rechenwege zu einer Aufgabe vergleichen",
                "2": "ja/nein bei einzelnen Termen",
                "3": "gemischte Terme, bei denen nur einer der Wege Kopfrechnen erlaubt"
              },
              "typeHint": "Auswahl (ja/nein bzw. Rechenweg), dann Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "bruchdez-distributiv-division",
              "title": "Das Distributivgesetz bei der Division anwenden",
              "description": "Eine Summe durch eine Zahl teilen und erkennen, dass eine Zahl nicht gliedweise durch eine Summe geteilt werden darf.",
              "coverage": "new",
              "levels": {
                "1": "(3/4 + 1/2) : 5 bzw. (120 − 2,4) : 12",
                "2": "(0,8 + 16) : 0,8",
                "3": "prüfen, ob 10 : (2 + 0,5) = 10 : 2 + 10 : 0,5 gilt"
              },
              "typeHint": "Lücken, Richtig/Falsch (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "bruchdez-gleichwertige-terme",
              "title": "Gleichwertige Terme erkennen",
              "description": "Ohne Rechnen alle Terme auswählen, die denselben Wert wie ein gegebener Term haben.",
              "coverage": "new",
              "levels": {
                "1": "Faktoren vertauscht",
                "2": "ausmultipliziert (9 · (4 + 0,9) = 9 · 4 + 9 · 0,9)",
                "3": "Sachterm (Taschengeld eines Jahres aus zwei Quellen) in mehreren Schreibweisen"
              },
              "typeHint": "Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "bruchdez-faktor-zerlegen",
              "title": "Durch Zerlegen eines Faktors geschickt multiplizieren",
              "description": "Einen Faktor in eine Summe oder Differenz zerlegen und ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "Zerlegung ist vorgegeben (22 · 3,1 = 22 · 3 + 22 · 0,1)",
                "2": "Zerlegung selbst finden (40 · 7,2)",
                "3": "Differenz nutzen (29 · 2,5 = 30 · 2,5 − 2,5) oder zwei Dezimalzahlen (0,27 · 2,1)"
              },
              "typeHint": "Rechenkette mit Lücken",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-4-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-groesser-kleiner",
              "title": "Größer oder kleiner?",
              "description": "Ein Päckchen mit Stammbrüchen fortsetzen, beim Teilen durch einen Bruch das Muster entdecken und die Regel als Auswahl begründen.",
              "coverage": "new",
              "levels": {
                "1": "Zahl mal Stammbruch (24 · 1/3), Ergebnisse werden kleiner",
                "2": "Zahl durch Stammbruch (4 : 1/6), wie oft passt der Bruch hinein",
                "3": "Teilen durch Brüche mit wachsendem Zähler (12 : 3/8)"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücken, Auswahl der Regel",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kommaverschiebung",
              "title": "Der Kommaverschiebungs-Detektiv",
              "description": "Aus einer fertigen Malaufgabe (36 · 25 = 900) die Ergebnisse verwandter Aufgaben mit Dezimalzahlen ohne neues Ausrechnen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Faktor verschiebt sich um eine Stelle",
                "2": "beide Faktoren verschieben sich",
                "3": "zusätzlich Divisionen, bei denen Dividend und Divisor verschoben werden"
              },
              "typeHint": "Zahlenlücken (Dezimalzahlen), Auswahl der Regel",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-groesste-summe",
              "title": "Die größte Summe",
              "description": "Vier Brüche so in ■ · ■ + ■ · ■ setzen, dass die Summe möglichst groß oder klein wird: die drei Paarungen berechnen, vergleichen und eine Regel finden.",
              "coverage": "new",
              "levels": {
                "1": "vier Stammbrüche, größte Summe",
                "2": "Brüche mit Zähler größer als 1, größte oder kleinste Summe",
                "3": "auch unechte Brüche, größte und kleinste Summe"
              },
              "typeHint": "Bruchlücken, Auswahl (Paarung und Regel)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kuchen",
              "title": "Der Kuchen: Anteile vom Rest",
              "description": "Ein Kind isst einen Teil vom Kuchen, das nächste einen Teil vom Rest: Anteile vom Ganzen und den übrigen Rest berechnen und vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Kinder, Stammbrüche",
                "2": "zwei Kinder, Brüche mit Zähler größer als 1",
                "3": "drei Kinder"
              },
              "typeHint": "Bruchlücken, Auswahl bei „Wer hat mehr?“",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-plaetzchen",
              "title": "Die Plätzchen-Diebe",
              "description": "Mehrere Kinder nehmen nacheinander einen Bruchteil von dem, was gerade in der Dose liegt. Aus dem Rest rückwärts rechnen, wie viele es am Anfang waren.",
              "coverage": "new",
              "levels": {
                "1": "zwei Kinder, Stammbrüche",
                "2": "drei Kinder, Hälfte, Drittel oder Viertel",
                "3": "drei oder vier Kinder, auch zwei Drittel und drei Viertel"
              },
              "typeHint": "Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-bruch-labyrinth",
              "title": "Spiel: Bruch-Labyrinth",
              "description": "Jedes Feld rechnet mit deiner Zahl, zum Beispiel mal 1/2 oder geteilt durch 0,1. Finde den Weg vom Start, der genau die Zielzahl trifft.",
              "coverage": "new",
              "levels": {
                "1": "3 × 3 Felder, Stammbrüche und Zehnerpotenzen, nur nach rechts und unten",
                "2": "4 × 4 Felder mit Dezimalzahlen und Brüchen",
                "3": "Drittel und Viertel, in alle Richtungen, kein Feld zweimal"
              },
              "typeHint": "Spiel (Weg durch ein Feld-Gitter antippen, Zahlen im Kopf rechnen), allein gegen die App",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-zahlenmaschine",
              "title": "Spiel: Die Zahlenmaschine",
              "description": "Baue aus Bausteinen wie mal 10 oder geteilt durch 100 eine Kette. Sie soll die Eingangszahl in die Zielzahl verwandeln.",
              "coverage": "new",
              "levels": {
                "1": "mal und geteilt durch 10 und 100, ab der dritten Aufgabe mit einem festen Baustein",
                "2": "auch mal und geteilt durch 0,1 und 0,01",
                "3": "vier Plätze mit zwei Lücken, im Wechsel rückwärts die Eingangszahl zu einer fertigen Kette finden"
              },
              "typeHint": "Spiel (Bausteine in eine Kette legen, Maschine starten), allein gegen die App",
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
      "id": "f6-kapitel-5",
      "number": "5",
      "title": "Symmetrie",
      "sections": [
        {
          "id": "f6-5-1-achsensymmetrie",
          "number": "5.1",
          "title": "Achsensymmetrie",
          "blocks": [
            {
              "id": "achsensym-erkennen",
              "title": "Achsensymmetrische Figuren erkennen",
              "description": "Entscheiden, ob Buchstaben, Verkehrszeichen, Flaggen oder Kästchenfiguren achsensymmetrisch sind.",
              "coverage": "new",
              "levels": {
                "1": "Großbuchstaben und einfache Formen",
                "2": "Kästchenfiguren mit einer kleinen Abweichung",
                "3": "Figuren, deren einzige Achse schräg verläuft"
              },
              "typeHint": "Mehrfachauswahl aus Figuren",
              "digital": "gut"
            },
            {
              "id": "achsensym-achsen-anzahl",
              "title": "Anzahl der Symmetrieachsen bestimmen",
              "description": "Zu Figuren und Vierecken angeben, wie viele Symmetrieachsen sie haben.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck, Quadrat, Buchstaben",
                "2": "Vierecksarten und Flaggen (Parallelogramm: keine Achse)",
                "3": "regelmäßige Vielecke und Sterne (3, 5, 6, 8 Achsen) und Kreis"
              },
              "typeHint": "Zahleingabe bzw. Auswahl (auch „unendlich viele“)",
              "digital": "gut"
            },
            {
              "id": "achsensym-achse-waehlen",
              "title": "Symmetrieachsen in Figuren markieren",
              "description": "In einer Figur alle eingezeichneten Linien antippen, die Symmetrieachsen sind.",
              "coverage": "new",
              "levels": {
                "1": "nur waagerechte oder senkrechte Achsen",
                "2": "auch schräge Achsen",
                "3": "alle Achsen finden, Diagonalen als Fallen (Rechteck, Parallelogramm)"
              },
              "typeHint": "NEU „Elemente in der Figur antippen“ (Mehrfachauswahl gestrichelter Kandidatenlinien)",
              "digital": "gut (das Einzeichnen mit dem Geodreieck wird durch Antippen ersetzt)"
            },
            {
              "id": "achsenspiegelung-punkt",
              "title": "Figuren im Gitter an einer Achse spiegeln",
              "description": "Die Bildpunkte einer Figur durch Kästchenzählen setzen und so die Spiegelfigur erzeugen.",
              "coverage": "new",
              "levels": {
                "1": "senkrechte oder waagerechte Achse, ein bis zwei Punkte",
                "2": "Dreieck oder Viereck",
                "3": "Achse unter 45°, Figur liegt teilweise auf der Achse"
              },
              "typeHint": "NEU „Bildpunkte setzen“ im Kästchengitter mit eingezeichneter Achse (Punkte rasten auf Gitterpunkte, Figur wird nach dem Setzen verbunden)",
              "digital": "gut (Spiegeln mit dem Geodreieck auf weißem Papier bleibt analog)"
            },
            {
              "id": "achsenspiegelung-koordinaten",
              "title": "Bildpunkte einer Achsenspiegelung im Koordinatensystem angeben",
              "description": "Eine Figur an einer Geraden durch zwei gegebene Punkte spiegeln und die Koordinaten der Bildpunkte notieren.",
              "coverage": "new",
              "levels": {
                "1": "Achse parallel zur y-Achse",
                "2": "Achse parallel zur x-Achse",
                "3": "Achse durch (0|0) und (6|6) (Koordinaten werden vertauscht), Fünfeck"
              },
              "typeHint": "Punkte setzen im Koordinatensystem, danach Koordinaten als Zahlenlücken",
              "digital": "gut"
            },
            {
              "id": "achsensym-ergaenzen",
              "title": "Figuren zu achsensymmetrischen Figuren ergänzen",
              "description": "Kästchen so färben, dass die Figur zur gegebenen Achse symmetrisch wird.",
              "coverage": "new",
              "levels": {
                "1": "senkrechte Achse, bis 6 Kästchen",
                "2": "waagerechte Achse, bis 12 Kästchen",
                "3": "diagonale Achse"
              },
              "typeHint": "NEU „Kästchen färben mit Positionsprüfung“",
              "digital": "gut"
            },
            {
              "id": "achsenspiegelung-eigenschaften",
              "title": "Eigenschaften der Achsenspiegelung anwenden",
              "description": "Aussagen über Abstände, Senkrechte und Symmetrieachsen prüfen und Fehler in Behauptungen finden.",
              "coverage": "new",
              "levels": {
                "1": "gleicher Abstand von Punkt und Bildpunkt zur Achse",
                "2": "Verbindungsstrecke steht senkrecht, Punkte auf der Achse bleiben liegen",
                "3": "Behauptungen wie „Ein Kreis hat keine Symmetrieachse“ oder „Die Diagonalen des Parallelogramms sind Symmetrieachsen“"
              },
              "typeHint": "Richtig/Falsch (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "achsenspiegelung-zweifach",
              "title": "Zweimal nacheinander spiegeln",
              "description": "Eine Figur an zwei Achsen nacheinander spiegeln und beschreiben, wie Ausgangs- und Endfigur zueinander liegen.",
              "coverage": "new",
              "levels": {
                "1": "zwei parallele Achsen, ein Punkt",
                "2": "Figur an parallelen Achsen, Ergebnis ist eine Verschiebung",
                "3": "zueinander senkrechte Achsen, Ergebnis ist eine Punktspiegelung"
              },
              "typeHint": "Bildpunkte setzen, danach Auswahl (verschoben, gedreht, punktgespiegelt)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-streifzug-symmetrieachsen-konstruieren",
          "number": "",
          "title": "Streifzug: Symmetrieachsen konstruieren",
          "blocks": [
            {
              "id": "mittelsenkrechte-punkte",
              "title": "Punkte auf der Mittelsenkrechten finden",
              "description": "Im Koordinatensystem Punkte angeben, die auf der Mittelsenkrechten einer Strecke liegen.",
              "coverage": "new",
              "levels": {
                "1": "waagerechte Strecke (A(0|4), B(6|4))",
                "2": "senkrechte Strecke",
                "3": "schräge Strecke (E(0|0), F(5|5) oder G(2|1), H(6|3))"
              },
              "typeHint": "Punkte setzen im Koordinatensystem (freie Lösung: jeder Punkt der Mittelsenkrechten zählt)",
              "digital": "gut (Konstruieren mit dem Zirkel bleibt analog)"
            },
            {
              "id": "konstruktion-schritte-ordnen",
              "title": "Konstruktionsschritte für Mittelsenkrechte und Winkelhalbierende ordnen",
              "description": "Die Schritte einer Zirkelkonstruktion in die richtige Reihenfolge bringen und Fehler in einer Beschreibung finden.",
              "coverage": "new",
              "levels": {
                "1": "Mittelsenkrechte, drei Schritte",
                "2": "Winkelhalbierende, vier Schritte",
                "3": "Fehler finden (Kreisradius kleiner als die halbe Strecke, Schnittpunkte falsch verbunden)"
              },
              "typeHint": "Sortieren, Auswahl",
              "digital": "analog (Ersatzform: Schritte ordnen und Fehler in einer Beschreibung finden, die Konstruktion selbst im Heft)"
            },
            {
              "id": "winkelhalbierende-bestimmen",
              "title": "Winkelhalbierende erkennen und nutzen",
              "description": "Halbe Winkel berechnen, die Winkelhalbierende unter mehreren Linien erkennen und im gleichschenkligen Dreieck die Symmetrieachse finden.",
              "coverage": "new",
              "levels": {
                "1": "Winkel halbieren (α = 130°)",
                "2": "im Gitter die Linie wählen, die den Winkel halbiert",
                "3": "im Dreieck mit gegebenen Koordinaten entscheiden, welche Winkelhalbierende Symmetrieachse ist"
              },
              "typeHint": "Zahleingabe, Auswahl in der Figur",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f6-5-2-punktsymmetrie",
          "number": "5.2",
          "title": "Punktsymmetrie",
          "blocks": [
            {
              "id": "punktsym-erkennen",
              "title": "Punktsymmetrische Figuren erkennen",
              "description": "Entscheiden, ob Buchstaben, Ziffern, Verkehrszeichen, Flaggen oder Kästchenfiguren punktsymmetrisch sind.",
              "coverage": "new",
              "levels": {
                "1": "Buchstaben und Ziffern (N, S, Z, H)",
                "2": "Kästchenfiguren und Verkehrszeichen",
                "3": "Flaggen und Figuren in „nur achsensymmetrisch“, „nur punktsymmetrisch“, „beides“, „keins“ einteilen"
              },
              "typeHint": "Mehrfachauswahl, bei schwer Zuordnen in Gruppen",
              "digital": "gut"
            },
            {
              "id": "punktsym-zentrum",
              "title": "Das Symmetriezentrum bestimmen",
              "description": "In einer punktsymmetrischen Figur das Symmetriezentrum setzen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck oder Parallelogramm (Schnittpunkt der Diagonalen)",
                "2": "Kästchenfigur, Zentrum auf einem Gitterpunkt",
                "3": "Zentrum in einer Kästchenmitte bzw. aus Punkt und Bildpunkt bestimmen"
              },
              "typeHint": "Punkt setzen im Gitter (rastet auch auf Kästchenmitten)",
              "digital": "gut"
            },
            {
              "id": "punktspiegelung-punkt",
              "title": "Figuren im Gitter an einem Punkt spiegeln",
              "description": "Die Bildpunkte durch Abzählen der Kästchen über den Spiegelpunkt hinweg setzen.",
              "coverage": "new",
              "levels": {
                "1": "ein Punkt",
                "2": "Dreieck",
                "3": "Viereck mit dem Spiegelpunkt auf einer Ecke oder innerhalb der Figur"
              },
              "typeHint": "„Bildpunkte setzen“ im Gitter mit markiertem Spiegelpunkt",
              "digital": "gut (Spiegeln mit dem Geodreieck auf weißem Papier bleibt analog)"
            },
            {
              "id": "punktspiegelung-koordinaten",
              "title": "Bildpunkte einer Punktspiegelung im Koordinatensystem angeben",
              "description": "Eine Figur an einem Punkt Z spiegeln und die Koordinaten der Bildpunkte bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Punkte auf gleicher Höhe wie Z",
                "2": "Dreieck und Viereck, Z(6|4)",
                "3": "Z aus Punkt und Bildpunkt bestimmen"
              },
              "typeHint": "Punkte setzen, danach Koordinaten als Zahlenlücken",
              "digital": "gut"
            },
            {
              "id": "punktsym-ergaenzen",
              "title": "Figuren zu punktsymmetrischen Figuren ergänzen",
              "description": "Möglichst wenige Kästchen färben, sodass die Figur punktsymmetrisch wird.",
              "coverage": "new",
              "levels": {
                "1": "Zentrum vorgegeben, bis 4 Kästchen",
                "2": "bis 8 Kästchen",
                "3": "Zentrum selbst wählen, sodass möglichst wenige Kästchen nötig sind (Anzahl angeben)"
              },
              "typeHint": "„Kästchen färben mit Positionsprüfung“, bei schwer zusätzlich Anzahl",
              "digital": "gut"
            },
            {
              "id": "punktsym-aussagen",
              "title": "Aussagen zur Punktsymmetrie prüfen",
              "description": "Beurteilen, ob Strecke, Strahl, Gerade oder zwei sich schneidende Geraden punktsymmetrisch sind und wie Punktspiegelung und Achsenspiegelungen zusammenhängen.",
              "coverage": "new",
              "levels": {
                "1": "Strecke, Strahl, Gerade",
                "2": "jede Figur lässt sich durch Punktspiegelung punktsymmetrisch ergänzen",
                "3": "zwei senkrechte Symmetrieachsen ergeben Punktsymmetrie, drei Achsen im gleichseitigen Dreieck nicht"
              },
              "typeHint": "Richtig/Falsch (Stolperstelle)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-5-3-drehsymmetrie",
          "number": "5.3",
          "title": "Drehsymmetrie",
          "blocks": [
            {
              "id": "drehsym-erkennen",
              "title": "Drehsymmetrische Figuren erkennen",
              "description": "Entscheiden, welche Verkehrsschilder, Windräder oder Muster drehsymmetrisch sind.",
              "coverage": "new",
              "levels": {
                "1": "deutlich drehsymmetrische Figuren gegen unsymmetrische",
                "2": "Figuren, die nur achsensymmetrisch sind, als Ablenker",
                "3": "fast drehsymmetrische Figuren mit einer kleinen Abweichung"
              },
              "typeHint": "Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "drehsym-drehwinkel",
              "title": "Drehwinkel bestimmen",
              "description": "Den kleinsten Drehwinkel (360° : Anzahl gleicher Teile) und alle Drehwinkel einer Figur angeben.",
              "coverage": "new",
              "levels": {
                "1": "2, 3 oder 4 gleiche Teile",
                "2": "5, 6, 8 oder 12 Teile",
                "3": "alle Drehwinkel zwischen 0° und 360° auswählen"
              },
              "typeHint": "Zahleingabe, bei schwer Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "drehung-gitter",
              "title": "Punkte und Figuren im Gitter drehen",
              "description": "Einen Punkt oder eine Figur um ein Drehzentrum um 90°, 180° oder 270° gegen den Uhrzeigersinn drehen.",
              "coverage": "new",
              "levels": {
                "1": "Drehung um 180°, ein Punkt",
                "2": "Drehung um 90° gegen den Uhrzeigersinn, Dreieck",
                "3": "Drehung um 270°, Koordinaten der Bildpunkte angeben"
              },
              "typeHint": "„Bildpunkte setzen“ im Gitter bzw. Koordinatensystem",
              "digital": "eingeschränkt (Drehungen um beliebige Winkel wie 45° oder 110° bleiben analog, digital nur Vielfache von 90°)"
            },
            {
              "id": "abbildung-erkennen",
              "title": "Abbildungen unterscheiden",
              "description": "Angeben, ob eine Bildfigur durch Achsenspiegelung, Punktspiegelung oder Drehung entstanden ist, und die Drehung beschreiben.",
              "coverage": "new",
              "levels": {
                "1": "Achsen- oder Punktspiegelung",
                "2": "alle drei Abbildungen",
                "3": "Drehzentrum und Drehwinkel einer Drehung bestimmen"
              },
              "typeHint": "Auswahl, bei schwer Punkt setzen (Drehzentrum) und Zahleingabe (Winkel)",
              "digital": "gut"
            },
            {
              "id": "drehsym-ergaenzen",
              "title": "Figuren durch Drehen zu drehsymmetrischen Figuren ergänzen",
              "description": "Eine Kästchenfigur mehrfach um ein Zentrum drehen, bis eine drehsymmetrische Figur entsteht.",
              "coverage": "new",
              "levels": {
                "1": "eine Drehung um 180°",
                "2": "drei Drehungen um 90°",
                "3": "mit möglichst wenigen zusätzlichen Kästchen ergänzen"
              },
              "typeHint": "„Kästchen färben mit Positionsprüfung“",
              "digital": "gut"
            },
            {
              "id": "drehsym-aussagen",
              "title": "Zusammenhänge zwischen den Symmetriearten erkennen",
              "description": "Prüfen, dass eine Punktspiegelung eine Drehung um 180° ist und wie Anzahl der Achsen und Drehwinkel zusammenhängen.",
              "coverage": "new",
              "levels": {
                "1": "Punktsymmetrie ist Drehsymmetrie um 180°",
                "2": "Figur mit n Achsen hat den Drehwinkel 360° : n",
                "3": "Gegenbeispiele (Windrad drehsymmetrisch ohne Achse)"
              },
              "typeHint": "Richtig/Falsch (Stolperstelle)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-5-4-symmetrie-im-raum",
          "number": "5.4",
          "title": "Symmetrie im Raum",
          "blocks": [
            {
              "id": "ebenensym-erkennen",
              "title": "Symmetrieebenen erkennen",
              "description": "Entscheiden, ob ein eingezeichneter Schnitt durch einen Körper eine Symmetrieebene ist.",
              "coverage": "new",
              "levels": {
                "1": "Quader, Mittelschnitt gegen verschobenen Schnitt",
                "2": "Zylinder, Prisma mit Hausform",
                "3": "schräger Schnitt durch einen Quader (halbiert, ist aber keine Symmetrieebene) gegen Würfel"
              },
              "typeHint": "Auswahl zu Schrägbildern mit eingezeichneter Schnittebene",
              "digital": "eingeschränkt (räumliche Vorstellung nur am Bild, kein Modell zum Drehen)"
            },
            {
              "id": "ebenensym-anzahl",
              "title": "Anzahl der Symmetrieebenen bestimmen",
              "description": "Zu Körpern im Schrägbild mit Grundriss angeben, wie viele Symmetrieebenen sie haben.",
              "coverage": "new",
              "levels": {
                "1": "Quader (3) und Prisma mit Hausform (2)",
                "2": "quadratische Säule und quadratische Pyramide",
                "3": "Würfel (9), Zylinder, Kegel und Kugel"
              },
              "typeHint": "Zahleingabe bzw. Auswahl (auch „unendlich viele“)",
              "digital": "eingeschränkt (räumliche Vorstellung nur am Bild)"
            },
            {
              "id": "ebenensym-schnittflaeche",
              "title": "Form der Schnittfläche bestimmen",
              "description": "Angeben, welche Form die Schnittfläche einer Symmetrieebene hat.",
              "coverage": "new",
              "levels": {
                "1": "Quader",
                "2": "Zylinder längs und quer",
                "3": "Würfel diagonal, Pyramide und Kegel"
              },
              "typeHint": "Auswahl (Rechteck, Quadrat, Kreis, Dreieck …)",
              "digital": "eingeschränkt (nur am Bild)"
            },
            {
              "id": "ebenensym-ansicht",
              "title": "Symmetrieebenen in Ansichten erkennen",
              "description": "Entscheiden, in welcher Ansicht (vorn, oben, rechts) eine Symmetrieebene als Gerade erscheint.",
              "coverage": "new",
              "levels": {
                "1": "Quader, eine Ebene",
                "2": "Würfelgebäude",
                "3": "Körper mit zwei Symmetrieebenen, beide Ansichten angeben"
              },
              "typeHint": "Auswahl der Ansicht, dann Linie in der Ansicht antippen",
              "digital": "eingeschränkt (nur am Bild)"
            }
          ]
        },
        {
          "id": "f6-5-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-symmetrie-woerter",
              "title": "Symmetrische Wörter",
              "description": "Buchstaben und Wörter daraufhin prüfen, ob sie bei Spiegelung an einer waagerechten oder senkrechten Achse gleich bleiben.",
              "coverage": "new",
              "levels": {
                "1": "waagerechte Achse (ECHO)",
                "2": "senkrechte Achse, auch Wörter, die rückwärts gleich lauten, aber unsymmetrische Buchstaben haben (ANNA)",
                "3": "für jedes Wort beide Achsen bestimmen"
              },
              "typeHint": "Mehrfachauswahl, Zuordnung per Auswahl, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-uhr-spiegel",
              "title": "Die Uhr im Spiegel",
              "description": "Aus der Zeigerstellung der Uhr im Spiegel die wirkliche Uhrzeit bestimmen und die Regel dahinter finden.",
              "coverage": "new",
              "levels": {
                "1": "volle und halbe Stunden",
                "2": "Minuten 10, 15, 45 oder 50",
                "3": "Minuten in Fünferschritten, dazu die Uhrzeit aus dem Abstand zur Spiegelzeit bestimmen"
              },
              "typeHint": "Uhr mit Zahlenlücken, Auswahl der Regel, Zahlenlücken mit Bedingung (zwei verschiedene volle Stunden)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-falten-schneiden",
              "title": "Falten und Schneiden",
              "description": "Wie viele Löcher entstehen, wenn ein gefaltetes Papier durchlöchert wird? Anzahl und Lage der Löcher bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein bis vier Faltungen, ein bis drei Schnitte",
                "2": "bis sechs Faltungen, rückwärts auf die Zahl der Faltungen schließen",
                "3": "zweimal gefaltet, die Lage der Löcher im Gitter setzen"
              },
              "typeHint": "Zahlenlücken, Punkte im Gitter setzen, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-achsen-zaehlen",
              "title": "Achsen und Drehwinkel zählen",
              "description": "Bei regelmäßigen Vielecken und besonderen Vierecken und Dreiecken die Zahl der Symmetrieachsen und den kleinsten Drehwinkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "regelmäßiges Vieleck, Achsen und Drehwinkel",
                "2": "Achsen durch Ecken und durch Seitenmitten unterscheiden",
                "3": "Rechteck, Raute, Parallelogramm, Drachen, Trapez, Dreiecke"
              },
              "typeHint": "Zeichnung mit Zahlenlücken, Tabelle mit Zahlenlücken, Auswahl der Aussage",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-mandala-maler",
              "title": "Spiel: Mandala-Maler",
              "description": "Baue das Vorbild nach. Die App spiegelt oder dreht jedes Kästchen, das du färbst, mit. Mit der richtigen Symmetrie brauchst du nur wenige Tipps.",
              "coverage": "new",
              "levels": {
                "1": "6 × 6 Kästchen, Wahl zwischen zwei Symmetrien (Achse, zwei Achsen, Punkt)",
                "2": "8 × 8, fünf Symmetrien zur Wahl, auch Vierteldrehung",
                "3": "sechs Symmetrien, auch Spiegelung an der Diagonalen"
              },
              "typeHint": "Spiel (Kästchen färben mit automatischer Spiegelung und Drehung), allein gegen die App",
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
      "id": "f6-kapitel-6",
      "number": "6",
      "title": "Winkel- und Symmetriebetrachtungen",
      "sections": [
        {
          "id": "f6-6-1-nebenwinkel-und-scheitelwinkel",
          "number": "6.1",
          "title": "Nebenwinkel und Scheitelwinkel",
          "blocks": [
            {
              "id": "kreuzung-winkelpaare",
              "title": "Neben- und Scheitelwinkel erkennen",
              "description": "An Geradenkreuzungen alle Nebenwinkel- und Scheitelwinkelpaare angeben.",
              "coverage": "new",
              "levels": {
                "1": "Scheitelwinkel bzw. Nebenwinkel zu einem markierten Winkel",
                "2": "alle Paare einer Kreuzung",
                "3": "Figuren mit mehreren Kreuzungen, Winkel, die nebeneinander liegen, aber keine Nebenwinkel sind"
              },
              "typeHint": "„Elemente in der Figur antippen“ bzw. Zuordnen (Winkelpaar ↔ Nebenwinkel, Scheitelwinkel, keins)",
              "digital": "gut"
            },
            {
              "id": "kreuzung-winkel-berechnen",
              "title": "Winkel an einer Geradenkreuzung berechnen",
              "description": "Aus einem Winkel die drei anderen mit Neben- und Scheitelwinkelsatz berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Nebenwinkel zu einem gegebenen Winkel",
                "2": "alle vier Winkel aus einem",
                "3": "Bedingungen („α ist doppelt so groß wie β“, „δ ist 25° kleiner als γ“)"
              },
              "typeHint": "Zahleingabe (Grad) zur Zeichnung",
              "digital": "gut"
            },
            {
              "id": "kreuzung-mehrere-geraden",
              "title": "Winkel an mehreren Geraden durch einen Punkt berechnen",
              "description": "Bei drei Geraden durch einen Punkt (Straßenkreuzung, Andreaskreuz) fehlende Winkel ohne Messen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "drei Geraden, zwei Winkel gegeben",
                "2": "Straßenplan mit mehreren Kreuzungen",
                "3": "Winkel nur über Umwege (Scheitelwinkel eines Nebenwinkels) erreichbar"
              },
              "typeHint": "Zahleingabe zur Zeichnung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-6-2-stufenwinkel-und-wechselwinkel",
          "number": "6.2",
          "title": "Stufenwinkel und Wechselwinkel",
          "blocks": [
            {
              "id": "stufen-wechsel-erkennen",
              "title": "Stufen- und Wechselwinkel erkennen",
              "description": "An einer doppelten Geradenkreuzung Winkelpaare als Stufen-, Wechsel-, Neben- oder Scheitelwinkel einordnen.",
              "coverage": "new",
              "levels": {
                "1": "Stufenwinkel zu einem markierten Winkel",
                "2": "Wechselwinkel",
                "3": "beliebige Paare einordnen (auch Fachwerk und Schienenkreuzung)"
              },
              "typeHint": "Zuordnen bzw. „Elemente in der Figur antippen“",
              "digital": "gut"
            },
            {
              "id": "stufen-wechsel-berechnen",
              "title": "Winkel an geschnittenen Parallelen berechnen",
              "description": "Aus einem gegebenen Winkel alle acht Winkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Stufen- oder Wechselwinkel",
                "2": "alle acht Winkel",
                "3": "zwei Paare paralleler Geraden (Schienenkreuzung, Parallelogramm)"
              },
              "typeHint": "Zahleingabe zur Zeichnung",
              "digital": "gut"
            },
            {
              "id": "parallel-pruefen-winkel",
              "title": "Mit Winkeln prüfen, ob Geraden parallel sind",
              "description": "Aus gegebenen Winkeln entscheiden, ob zwei Geraden parallel sind, und einen Winkel so ändern, dass sie parallel werden.",
              "coverage": "new",
              "levels": {
                "1": "Stufenwinkel gleich oder verschieden",
                "2": "Wechselwinkel bzw. Winkel, die sich zu 180° ergänzen müssen",
                "3": "den Winkel angeben, der sich ändern muss, damit die Geraden parallel sind"
              },
              "typeHint": "Auswahl (parallel/nicht parallel), Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-streifzug-definition-und-satz",
          "number": "",
          "title": "Streifzug: Definition und Satz",
          "blocks": [
            {
              "id": "definition-satz-unterscheiden",
              "title": "Definitionen und Sätze unterscheiden",
              "description": "Aussagen danach einordnen, ob sie einen Begriff festlegen oder eine begründbare Eigenschaft beschreiben.",
              "coverage": "new",
              "levels": {
                "1": "Beispiele zu Winkeln an Geradenkreuzungen",
                "2": "Beispiele aus Vierecken und Teilbarkeit",
                "3": "beurteilen, warum ein ungenauer Messwert einen Satz nicht widerlegt"
              },
              "typeHint": "Zuordnen (Definition, Satz), Auswahl",
              "digital": "gut"
            },
            {
              "id": "begruendung-ordnen",
              "title": "Begründungen von Winkelsätzen ordnen",
              "description": "Die Schritte einer Begründung (z. B. Scheitelwinkelsatz aus dem Nebenwinkelsatz) in die richtige Reihenfolge bringen und die verwendeten Sätze angeben.",
              "coverage": "new",
              "levels": {
                "1": "Scheitelwinkelsatz in drei Schritten",
                "2": "Wechselwinkelsatz",
                "3": "Winkelsumme im Dreieck mit Parallele durch C"
              },
              "typeHint": "Sortieren, Auswahl im Text („weil …“)",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f6-6-3-winkelsumme-im-dreieck",
          "number": "6.3",
          "title": "Winkelsumme im Dreieck",
          "blocks": [
            {
              "id": "dreieck-dritter-winkel",
              "title": "Den dritten Winkel eines Dreiecks berechnen",
              "description": "Aus zwei Innenwinkeln den dritten berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Winkel in Zehnerschritten",
                "2": "beliebige ganze Gradzahlen",
                "3": "Winkel aus einer Zeichnung mit mehreren Dreiecken"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dreieck-winkel-moeglich",
              "title": "Prüfen, ob es ein Dreieck mit gegebenen Winkeln gibt",
              "description": "Winkelangaben auf ihre Summe prüfen und Winkel drei Dreiecken richtig zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "drei Winkel gegeben, Summe prüfen",
                "2": "neun Winkel drei Dreiecken zuordnen",
                "3": "Bedingungen („β = γ“, „α = 88°, β = 92°“) prüfen und den fehlenden Winkel angeben"
              },
              "typeHint": "Auswahl (ja/nein), Zuordnen",
              "digital": "gut"
            },
            {
              "id": "dreieck-winkel-figur",
              "title": "Fehlende Winkel in Figuren mit Dreiecken berechnen",
              "description": "Winkelsumme mit Neben-, Scheitel-, Stufen- oder Wechselwinkeln kombinieren.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck mit einem Nebenwinkel",
                "2": "zwei Dreiecke an einem gemeinsamen Punkt",
                "3": "Figur mit Parallelen und Dreiecken, drei Schritte"
              },
              "typeHint": "Zahleingabe zur Zeichnung",
              "digital": "gut"
            },
            {
              "id": "dreieck-winkel-bedingungen",
              "title": "Dreieckswinkel aus Beziehungen bestimmen",
              "description": "Winkel berechnen, wenn nur Beziehungen wie „doppelt so groß“ oder „30° größer“ bekannt sind.",
              "coverage": "new",
              "levels": {
                "1": "zwei Winkel gleich groß, der dritte gegeben",
                "2": "α doppelt so groß wie β, γ gegeben",
                "3": "α doppelt so groß wie β und dreimal so groß wie γ"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dreieck-aussenwinkel",
              "title": "Außenwinkel eines Dreiecks berechnen",
              "description": "Außenwinkel aus dem anliegenden Innenwinkel oder aus den beiden nicht anliegenden Innenwinkeln bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Außenwinkel = 180° − anliegender Innenwinkel",
                "2": "Außenwinkel = Summe der beiden nicht anliegenden Innenwinkel",
                "3": "Innenwinkel aus zwei Außenwinkeln"
              },
              "typeHint": "Zahleingabe zur Zeichnung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-6-4-winkelsumme-im-viereck",
          "number": "6.4",
          "title": "Winkelsumme im Viereck",
          "blocks": [
            {
              "id": "viereck-vierter-winkel",
              "title": "Den vierten Winkel eines Vierecks berechnen",
              "description": "Aus drei Innenwinkeln den vierten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Winkel in Zehnerschritten",
                "2": "beliebige Winkel, Zeichnung mit rechten Winkeln",
                "3": "überstumpfer Innenwinkel (nicht konvexes Viereck)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "viereck-winkel-bedingungen",
              "title": "Viereckswinkel aus Beziehungen bestimmen",
              "description": "Innenwinkel berechnen, wenn zwei Winkel gleich groß sind oder Winkel über Beziehungen gegeben sind.",
              "coverage": "new",
              "levels": {
                "1": "zwei Winkel gleich groß, zwei gegeben",
                "2": "gegenüberliegende Winkel gleich groß, ein Winkel gegeben",
                "3": "drei Winkel mit Beziehungen („γ ist doppelt so groß wie α“)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "vieleck-winkelsumme",
              "title": "Winkelsummen von Vielecken bestimmen",
              "description": "Die Winkelsumme eines Fünf-, Sechs- oder Achtecks über die Zerlegung in Dreiecke ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "Fünfeck mit eingezeichneter Zerlegung",
                "2": "n-Eck ohne Zeichnung ((n − 2) · 180°)",
                "3": "fehlender Winkel im Fünfeck, Innenwinkel eines regelmäßigen Sechsecks"
              },
              "typeHint": "Zahleingabe (Anzahl Dreiecke, Winkelsumme)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-6-5-symmetrische-dreiecke",
          "number": "6.5",
          "title": "Symmetrische Dreiecke",
          "blocks": [
            {
              "id": "dreieck-arten-seiten",
              "title": "Dreiecke nach Seiten einteilen",
              "description": "Dreiecke als gleichschenklig, gleichseitig oder allgemein erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Seitenlängen sind angegeben",
                "2": "Dreiecke im Gitter (waagerechte, senkrechte und symmetrisch liegende Seiten)",
                "3": "alle Dreiecke einer Figur mit ihren Eckpunkten finden und einordnen (gleichseitige zählen auch als gleichschenklig)"
              },
              "typeHint": "Zuordnen bzw. Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "dreieck-arten-winkel",
              "title": "Dreiecke nach Winkeln einteilen",
              "description": "Dreiecke als spitz-, recht- oder stumpfwinklig einordnen.",
              "coverage": "new",
              "levels": {
                "1": "alle drei Winkel gegeben",
                "2": "zwei Winkel gegeben (dritten berechnen)",
                "3": "Tabelle mit Seiten- und Winkeleigenschaften für mehrere Dreiecke ankreuzen"
              },
              "typeHint": "Zuordnen, Tabelle ankreuzen",
              "digital": "gut"
            },
            {
              "id": "dreieck-symmetrieachsen",
              "title": "Symmetrieachsen von Dreiecken bestimmen",
              "description": "Anzahl und Lage der Symmetrieachsen angeben (Mittelsenkrechte der Basis, Winkelhalbierende in der Spitze).",
              "coverage": "new",
              "levels": {
                "1": "Anzahl der Achsen",
                "2": "Achse in der Figur antippen",
                "3": "angeben, ob die Achse Winkelhalbierende, Mittelsenkrechte oder beides ist"
              },
              "typeHint": "Zahleingabe, „Elemente in der Figur antippen“, Auswahl",
              "digital": "gut"
            },
            {
              "id": "basiswinkel-berechnen",
              "title": "Winkel in gleichschenkligen Dreiecken berechnen",
              "description": "Mit dem Basiswinkelsatz und der Winkelsumme fehlende Winkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Basiswinkel gegeben",
                "2": "Winkel an der Spitze gegeben",
                "3": "Sachsituation Dach (Neigungswinkel ↔ Winkel in der Giebelspitze) bzw. rechtwinklig-gleichschenkliges Dreieck"
              },
              "typeHint": "Zahleingabe zur Zeichnung",
              "digital": "gut"
            },
            {
              "id": "dreieck-aussagen",
              "title": "Aussagen über besondere Dreiecke prüfen",
              "description": "Beurteilen, welche Kombinationen von Dreiecksarten möglich sind.",
              "coverage": "new",
              "levels": {
                "1": "„Jedes gleichseitige Dreieck ist gleichschenklig“",
                "2": "„Ein stumpfwinkliges Dreieck kann gleichseitig sein“",
                "3": "„Es gibt ein rechtwinkliges und gleichseitiges Dreieck“, „Ein Dreieck kann höchstens eine Symmetrieachse haben“"
              },
              "typeHint": "Richtig/Falsch (Stolperstelle)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-6-6-symmetrische-vierecke",
          "number": "6.6",
          "title": "Symmetrische Vierecke",
          "blocks": [
            {
              "id": "viereck-symmetrie-eigenschaften",
              "title": "Symmetrien der Vierecksarten angeben",
              "description": "Für Quadrat, Rechteck, Raute, Parallelogramm, Drachenviereck und gleichschenkliges Trapez Anzahl der Achsen und Punktsymmetrie angeben.",
              "coverage": "new",
              "levels": {
                "1": "Anzahl der Symmetrieachsen",
                "2": "punktsymmetrisch ja/nein",
                "3": "Achsen als Winkelhalbierende oder Mittelsenkrechte einordnen"
              },
              "typeHint": "Tabelle ankreuzen, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "viereck-aus-eigenschaften",
              "title": "Vierecke aus Symmetrieeigenschaften bestimmen",
              "description": "Alle Vierecksarten angeben, die eine gegebene Eigenschaft immer haben, und Aussagen wie „Jedes … ist auch ein …“ prüfen.",
              "coverage": "new",
              "levels": {
                "1": "„mindestens zwei Symmetrieachsen“",
                "2": "„genau eine Winkelhalbierende als Achse“ bzw. „punktsymmetrisch, aber nicht achsensymmetrisch“",
                "3": "Aussagen zum Haus der Vierecke („Jedes Parallelogramm ist ein Trapez“)"
              },
              "typeHint": "Mehrfachauswahl, Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "viereck-durch-spiegeln",
              "title": "Dreiecke durch Spiegeln zu Vierecken ergänzen",
              "description": "Angeben, welches Viereck entsteht, wenn man ein Dreieck an einer Seite oder am Mittelpunkt einer Seite spiegelt.",
              "coverage": "new",
              "levels": {
                "1": "gleichschenkliges Dreieck an der Basis gespiegelt",
                "2": "rechtwinkliges oder beliebiges Dreieck an der längsten Seite bzw. am Seitenmittelpunkt gespiegelt",
                "3": "vierten Punkt so setzen, dass eine vorgegebene Vierecksart entsteht"
              },
              "typeHint": "Auswahl, bei schwer Punkt setzen im Koordinatensystem",
              "digital": "gut"
            },
            {
              "id": "viereck-winkel-berechnen",
              "title": "Winkel in symmetrischen Vierecken berechnen",
              "description": "Aus einem Winkel die übrigen Innenwinkel von Parallelogramm, Raute, Drachenviereck oder gleichschenkligem Trapez bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Parallelogramm, gegenüberliegender Winkel",
                "2": "alle vier Winkel in Parallelogramm und Raute",
                "3": "Drachenviereck und gleichschenkliges Trapez, Winkel an den Diagonalen der Raute"
              },
              "typeHint": "Zahleingabe zur Zeichnung",
              "digital": "gut"
            },
            {
              "id": "viereck-falten",
              "title": "Vierecke entlang ihrer Symmetrieachsen falten",
              "description": "Angeben, welche Figur entsteht, wenn man ein Viereck entlang einer Symmetrieachse zusammenfaltet.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck und Quadrat",
                "2": "Raute und Drachenviereck",
                "3": "gleichschenkliges Trapez und Faltung an der zweiten Achse"
              },
              "typeHint": "Zuordnen",
              "digital": "gut (das echte Falten bleibt analog)"
            }
          ]
        },
        {
          "id": "f6-6-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-zwei-moeglichkeiten",
              "title": "Das gleichschenklige Dreieck: zwei Möglichkeiten",
              "description": "Aus einem gegebenen Winkel die anderen Winkel eines gleichschenkligen Dreiecks bestimmen und erkennen, dass es zwei Dreiecke geben kann.",
              "coverage": "new",
              "levels": {
                "1": "Winkel an der Spitze gegeben, Basiswinkel bestimmen",
                "2": "ein Winkel gegeben, beide Möglichkeiten nennen",
                "3": "mit der Angabe spitzwinklig oder stumpfwinklig das passende Dreieck bestimmen"
              },
              "typeHint": "Zahlenlücken, bei mittel Zahlenlücken mit Bedingung (jede Zahl aus den möglichen Winkeln, Summe 180°, beide Möglichkeiten verschieden), Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-vieleck-winkelsumme",
              "title": "Winkelsumme im Vieleck entdecken",
              "description": "Vielecke von einer Ecke aus in Dreiecke zerlegen, die Winkelsumme bestimmen und die Regel (n − 2) · 180° als Term aufschreiben, auch umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle für 5- bis 10-Eck, Term für die Winkelsumme",
                "2": "regelmäßige Vielecke, Innenwinkel und Term dafür",
                "3": "aus der Winkelsumme oder dem Innenwinkel die Zahl der Ecken bestimmen (Außenwinkel)"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Termlücke, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-acht-winkel",
              "title": "Alle acht Winkel an Parallelen",
              "description": "Aus einem Winkel an zwei Parallelen mit Querlinie alle anderen sieben Winkel bestimmen und Winkelpaare benennen.",
              "coverage": "new",
              "levels": {
                "1": "ein Winkel bei S gegeben",
                "2": "ein beliebiger Winkel gegeben, Stufen-, Wechsel-, Scheitel- und Nebenwinkel benennen",
                "3": "nur das Verhältnis zweier Nebenwinkel gegeben"
              },
              "typeHint": "Figur mit beschrifteten Winkeln, Zahlenlücken, Auswahl der Winkelart",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-viereck-steckbrief",
              "title": "Viereck-Steckbriefe",
              "description": "Steckbriefe mit Angaben zu Seiten, Winkeln, Symmetrieachsen und Diagonalen den richtigen Vierecken zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "vier Vierecke mit eindeutigen Angaben",
                "2": "fünf Vierecke, auch Angaben zu Diagonalen",
                "3": "sechs Vierecke mit schwierigeren Angaben, Aussagen prüfen"
              },
              "typeHint": "Zuordnen, bei schwer zusätzlich Aussagen über das Haus der Vierecke beurteilen",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-parkett",
              "title": "Parkett: Welche Vielecke füllen die Fläche?",
              "description": "Mit Innenwinkeln regelmäßiger Vielecke prüfen, ob die Winkel an einem Punkt genau 360° ergeben und welches Vieleck noch fehlt.",
              "coverage": "new",
              "levels": {
                "1": "ein Vieleck allein um einen Punkt, Lücke bestimmen",
                "2": "verschiedene Vielecke an einem Punkt, Winkelsumme mit 360° vergleichen",
                "3": "ein Vieleck fehlt, Winkel und Zahl der Ecken bestimmen"
              },
              "typeHint": "Zahlenlücken, Tabelle, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-winkel-detektiv",
              "title": "Spiel: Winkel-Detektiv",
              "description": "Eine Skizze zeigt gegebene Winkel und den gesuchten Winkel α. Rechne ihn aus. Die Skizze ist nicht maßstabsgetreu. Hinweiskarten helfen, aber sie kosten. Bei einfachen Fällen wählst du danach den Winkelsatz.",
              "coverage": "new",
              "levels": {
                "1": "Scheitel- und Nebenwinkel, Winkelsumme im Dreieck, ein Fall mit beidem",
                "2": "Parallelen (Stufen-, Wechselwinkel), gleichschenkliges Dreieck, Viereck, Außenwinkel",
                "3": "zwei Schritte nacheinander, Zickzack zwischen Parallelen, Außenwinkel, Parallelogramm"
              },
              "typeHint": "Spiel (Zahleingabe, Hinweiskarten, Auswahl des Winkelsatzes), allein gegen die App",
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
      "id": "f6-kapitel-7",
      "number": "7",
      "title": "Daten",
      "sections": [
        {
          "id": "f6-7-1-absolute-und-relative-haeufigkeit",
          "number": "7.1",
          "title": "Absolute und relative Häufigkeit",
          "blocks": [
            {
              "id": "haeufigkeit-relativ-berechnen",
              "title": "Relative Häufigkeiten berechnen",
              "description": "Aus absoluten Häufigkeiten und der Gesamtzahl relative Häufigkeiten als Bruch, Dezimalzahl und Prozent bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtzahl 10, 20, 25, 50 oder 100",
                "2": "Gesamtzahl selbst bilden, 4–6 Merkmale (Würfeln, Lieblingstiere)",
                "3": "Gesamtzahl 40, 80 oder 200, Ergebnisse mit Kommaprozent (12,5 %), Summenkontrolle 100 %"
              },
              "typeHint": "Tabelle ausfüllen (absolute Häufigkeit, Bruch, Dezimalzahl, Prozent)",
              "digital": "gut"
            },
            {
              "id": "haeufigkeit-tabelle-ergaenzen",
              "title": "Tabellen mit absoluten und relativen Häufigkeiten ergänzen",
              "description": "Fehlende absolute oder relative Häufigkeiten und die Gesamtzahl bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "absolute Häufigkeit aus Prozent und Gesamtzahl (20 % von 40)",
                "2": "Gesamtzahl aus absoluter und relativer Häufigkeit",
                "3": "zwei Tabellen (Klasse und Jahrgang) mit gemischten Lücken"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "haeufigkeit-vergleichen",
              "title": "Mit relativen Häufigkeiten fair vergleichen",
              "description": "Trefferquoten, gewonnene Spiele oder Urkunden vergleichen, wenn die Gesamtzahlen verschieden sind.",
              "coverage": "new",
              "levels": {
                "1": "Anteile lassen sich leicht auf Hundertstel erweitern (7 von 10 gegen 6 von 8)",
                "2": "drei Klassen mit verschiedenen Größen",
                "3": "absolute und relative Häufigkeit führen zu verschiedenen Antworten (Behauptung prüfen)"
              },
              "typeHint": "Zahleingabe (Prozent) und Auswahl (Wer war besser?)",
              "digital": "gut"
            },
            {
              "id": "haeufigkeit-veraenderung",
              "title": "Veränderungen relativer Häufigkeiten vorhersagen",
              "description": "Angeben, wie sich die relative Häufigkeit ändert, wenn sich absolute Häufigkeit oder Gesamtzahl ändern.",
              "coverage": "new",
              "levels": {
                "1": "absolute Häufigkeit verdoppelt, Gesamtzahl gleich",
                "2": "Gesamtzahl verdoppelt",
                "3": "beide steigen um dieselbe Zahl (relative Häufigkeit bleibt nicht gleich)"
              },
              "typeHint": "Auswahl (verdoppelt, halbiert, bleibt gleich, steigt, sinkt), Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "haeufigkeit-fehler",
              "title": "Fehler bei relativen Häufigkeiten finden",
              "description": "Falsch berechnete Anteile und Tabellen, deren Summe nicht 100 % ergibt, erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtzahl durch absolute Häufigkeit geteilt (26 : 4)",
                "2": "Summe der Prozente ist nicht 100 %",
                "3": "Prozentangabe verwechselt („jeder fünfte“ ≠ 5 %)"
              },
              "typeHint": "Richtig/Falsch mit Fehlerauswahl (Stolperstelle)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-7-2-diagramme",
          "number": "7.2",
          "title": "Diagramme",
          "blocks": [
            {
              "id": "kreisdiagramm-anteile-ablesen",
              "title": "Anteile aus Kreisdiagrammen ablesen",
              "description": "Prozentanteile von Kreisteilen über Hälften, Viertel oder Hilfslinien bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Hälfte, Viertel, Drittel",
                "2": "Kreis mit grauen Hilfslinien in Zehntel oder Zwanzigstel",
                "3": "Achtel und Sechzehntel (12,5 %, 37,5 %)"
              },
              "typeHint": "Zuordnen (Prozentkarten ↔ Kreisteile) bzw. Zahleingabe (Prozent)",
              "digital": "gut"
            },
            {
              "id": "kreisdiagramm-winkel-prozent",
              "title": "Winkel und Prozentanteile ineinander umrechnen",
              "description": "Mittelpunktswinkel von Kreisteilen in Prozent umrechnen und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle 3,6°, 18°, 36°, 90°, 180°, 360°",
                "2": "Winkel → Prozent (144° → 40 %; 108° → 30 %)",
                "3": "Prozent → Winkel mit Kommazahlen (12,5 % → 45°; 15 % → 54°)"
              },
              "typeHint": "Tabelle ausfüllen, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kreisdiagramm-winkel-berechnen",
              "title": "Winkel der Kreisteile aus einer Häufigkeitstabelle berechnen",
              "description": "Für jede Kategorie Anteil · 360° berechnen und die Summe 360° kontrollieren.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtzahl 36, 60 oder 360",
                "2": "Gesamtzahl 20, 24, 30, 40",
                "3": "Werte aus einem Säulendiagramm übernehmen und Winkel berechnen"
              },
              "typeHint": "Tabelle ausfüllen (Anteil, Winkel)",
              "digital": "gut"
            },
            {
              "id": "kreisdiagramm-zeichnen",
              "title": "Kreisdiagramme erstellen",
              "description": "Zu einer Häufigkeitstabelle die Kreisteile im Kreis einstellen.",
              "coverage": "new",
              "levels": {
                "1": "zwei oder drei Anteile als Hälfte und Viertel",
                "2": "vier Anteile in 10-%-Schritten",
                "3": "Winkel erst aus absoluten Häufigkeiten berechnen"
              },
              "typeHint": "NEU „Kreisteile ziehen“ (Grenzen der Sektoren ziehen, Rastung 1° bzw. 5°, keine Winkel- oder Prozentanzeige)",
              "digital": "gut (Zeichnen mit dem Geodreieck bleibt analog)"
            },
            {
              "id": "kreisdiagramm-anzahl-berechnen",
              "title": "Anzahlen aus Kreisdiagrammen berechnen",
              "description": "Aus einem Kreisdiagramm und der Gesamtzahl die absoluten Häufigkeiten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Hälfte, Viertel von 40 oder 80",
                "2": "Winkel sind angegeben (108° von 80 Personen)",
                "3": "Gesamtzahl aus einem Kreisteil erschließen, dann die anderen Anzahlen"
              },
              "typeHint": "Zahleingabe bzw. Tabelle",
              "digital": "gut"
            },
            {
              "id": "diagramm-passend-waehlen",
              "title": "Säulen- und Kreisdiagramm passend einsetzen",
              "description": "Entscheiden, welches Diagramm zu einer Tabelle passt, welche Aussage man woran schneller prüft und wann ein Kreisdiagramm ungeeignet ist.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle dem passenden Diagramm zuordnen",
                "2": "Aussagen zu einem Säulen- und Kreisdiagramm prüfen",
                "3": "erkennen, dass ein Kreisdiagramm bei Mehrfachnennungen (Summe über 100 %) falsch ist"
              },
              "typeHint": "Zuordnen, Richtig/Falsch mit Begründung (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "streifendiagramm",
              "title": "Streifendiagramme lesen",
              "description": "Aus der Länge der Abschnitte eines Streifens die Prozentanteile bestimmen und Anteile zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "10-cm-Streifen, Abschnitte in ganzen cm",
                "2": "20-cm-Streifen oder mm-Angaben (8,25 cm von 20 cm), sinnvoll runden",
                "3": "Streifendiagramm und Kreisdiagramm zu denselben Daten zuordnen"
              },
              "typeHint": "Zahleingabe zur Streifenzeichnung (Maße sind angegeben), Zuordnen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-7-3-klasseneinteilung",
          "number": "7.3",
          "title": "Klasseneinteilung",
          "blocks": [
            {
              "id": "klassen-zuordnen-zaehlen",
              "title": "Daten in Klassen einteilen und auszählen",
              "description": "Einzelwerte vorgegebenen Klassen zuordnen und eine Häufigkeitstabelle erstellen.",
              "coverage": "new",
              "levels": {
                "1": "12–15 natürliche Zahlen, drei oder vier gleich breite Klassen",
                "2": "Dezimalzahlen (Laufzeiten in s), Klassen wie „weniger als 8,5 s“",
                "3": "25 Werte mit mehreren Randwerten"
              },
              "typeHint": "Tabelle ausfüllen (Häufigkeit je Klasse)",
              "digital": "gut"
            },
            {
              "id": "klassen-grenzen-pruefen",
              "title": "Klasseneinteilungen beurteilen",
              "description": "Erkennen, wenn Klassen sich überschneiden oder Lücken haben, und die Grenzen berichtigen.",
              "coverage": "new",
              "levels": {
                "1": "Überschneidung erkennen (30–40 kg und 40–50 kg)",
                "2": "Lücke erkennen",
                "3": "Grenzen so berichtigen, dass jeder Wert genau eine Klasse hat"
              },
              "typeHint": "Auswahl, danach Zahleingabe (Grenzen) (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "klassen-einteilung-waehlen",
              "title": "Geeignete Klasseneinteilungen wählen",
              "description": "Entscheiden, ob eine Einteilung sinnvoll ist, und Klassenbreite und Grenzen passend wählen.",
              "coverage": "new",
              "levels": {
                "1": "Ist eine Klasseneinteilung nötig? (Tore je Spiel gegen Körpergrößen)",
                "2": "Klassenbreite für drei gleich breite Klassen berechnen",
                "3": "Grenzen so wählen, dass vorgegebene Anzahlen entstehen (9, 7 und 5 Werte)"
              },
              "typeHint": "Auswahl, Zahleingabe (Klassenbreite, Grenzen)",
              "digital": "gut"
            },
            {
              "id": "klassen-diagramm",
              "title": "Klassierte Daten im Säulendiagramm darstellen und deuten",
              "description": "Zu einer Klasseneinteilung ein Säulendiagramm erstellen und Diagramme mit verschiedenen Einteilungen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "aus fertiger Tabelle Säulen ziehen",
                "2": "erst klassieren, dann Säulen ziehen",
                "3": "zwei Diagramme derselben Daten mit verschiedenen Klassen vergleichen (Wer hat die Klassen so gewählt, dass es sonniger wirkt?)"
              },
              "typeHint": "Säulen ziehen, Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-7-4-kennwerte",
          "number": "7.4",
          "title": "Kennwerte",
          "blocks": [
            {
              "id": "kennwert-max-min-spannweite",
              "title": "Maximum, Minimum und Spannweite bestimmen",
              "description": "In Datenlisten den größten und kleinsten Wert und ihren Unterschied angeben.",
              "coverage": "new",
              "levels": {
                "1": "4–6 natürliche Zahlen",
                "2": "Dezimalzahlen und Temperaturen, auch aus einem Diagramm",
                "3": "eine Zahl ergänzen, sodass die Spannweite gleich bleibt bzw. einen vorgegebenen Wert hat"
              },
              "typeHint": "Zahlenlücken",
              "digital": "gut"
            },
            {
              "id": "kennwert-modalwert",
              "title": "Den Modalwert bestimmen",
              "description": "Den häufigsten Wert einer Liste oder Tabelle angeben.",
              "coverage": "new",
              "levels": {
                "1": "eine Liste mit einem eindeutigen Modalwert",
                "2": "aus einer Häufigkeitstabelle bzw. einer ungeordneten Liste mit 20 Werten",
                "3": "Listen mit zwei Modalwerten (alle auswählen)"
              },
              "typeHint": "Zahleingabe bzw. Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "kennwert-mittelwert",
              "title": "Das arithmetische Mittel berechnen",
              "description": "Werte addieren und durch ihre Anzahl teilen.",
              "coverage": "new",
              "levels": {
                "1": "3–5 Werte, glattes Ergebnis",
                "2": "6–8 Werte, Ergebnis mit Komma",
                "3": "Werte in verschiedenen Einheiten (m und cm) oder Ergebnis sinnvoll runden"
              },
              "typeHint": "Zahleingabe, bei leicht Zwischenschritte (Summe, Anzahl)",
              "digital": "gut"
            },
            {
              "id": "kennwert-mittelwert-tabelle",
              "title": "Das arithmetische Mittel aus Häufigkeitstabellen berechnen",
              "description": "Jeden Wert mit seiner Häufigkeit multiplizieren, die Produkte addieren und durch die Gesamtzahl teilen.",
              "coverage": "new",
              "levels": {
                "1": "drei Ausprägungen (Tore 1, 2, 3)",
                "2": "Notenspiegel mit sechs Noten",
                "3": "elf Ausprägungen (Dosenwerfen) und Anzahl der Werte über dem Durchschnitt"
              },
              "typeHint": "Tabelle mit Lücken (Produkte), dann Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kennwert-fehlender-wert",
              "title": "Fehlende Werte aus dem arithmetischen Mittel bestimmen",
              "description": "Aus Mittelwert und bekannten Werten einen oder mehrere fehlende Werte berechnen.",
              "coverage": "new",
              "levels": {
                "1": "drei Werte bekannt, ein Wert fehlt",
                "2": "Gruppe mit neuem Mitglied bekommt einen neuen Durchschnitt",
                "3": "mehrere gleiche unbekannte Werte (acht Autofahrer gleich schnell)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kennwert-deuten",
              "title": "Kennwerte zuordnen und deuten",
              "description": "Kennwerte einer Liste zuordnen, die Wirkung eines zusätzlichen Werts oder eines Ausreißers beschreiben und unmögliche Werte erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Kärtchen den Kennwerten zuordnen",
                "2": "Wie ändern sich Mittel und Spannweite durch einen zusätzlichen Wert?",
                "3": "Ausreißer (verspäteter Zug) und unmögliche Durchschnitte (5,5 von 5 Sternen)"
              },
              "typeHint": "Zuordnen, Auswahl",
              "digital": "gut"
            },
            {
              "id": "kennwert-vergleichen",
              "title": "Datenreihen mit Kennwerten vergleichen",
              "description": "Zwei Personen, Gruppen oder Klassen anhand von Mittelwert, Spannweite und Modalwert vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "verschiedene Mittelwerte",
                "2": "gleicher Mittelwert, verschiedene Spannweite (Quiz-Ergebnisse)",
                "3": "Notenspiegel zweier Klassen, Schätzungen zweier Gruppen mit Modalwert und Spannweite beurteilen"
              },
              "typeHint": "Zahleingabe (Kennwerte) und Auswahl (Wer war besser, was spricht dafür?)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f6-streifzug-mit-tabellenkalkulationen-arbeiten",
          "number": "",
          "title": "Streifzug: Mit Tabellenkalkulationen arbeiten",
          "blocks": [
            {
              "id": "tabelle-zellbezug",
              "title": "Zellen einer Tabellenkalkulation benennen",
              "description": "Zellnamen lesen, zu einem Namen den Wert finden und Bereiche wie B4:B9 verstehen.",
              "coverage": "new",
              "levels": {
                "1": "Welcher Wert steht in B6?",
                "2": "In welcher Zelle steht …? (Spalte und Zeile auswählen)",
                "3": "Wie viele und welche Zellen gehören zum Bereich B4:B9?"
              },
              "typeHint": "Zahleingabe bzw. Auswahl zu einer Tabellenansicht mit Spalten A, B, C … und Zeilen 1, 2, 3 …",
              "digital": "gut"
            },
            {
              "id": "tabelle-formel-waehlen",
              "title": "Passende Formeln auswählen",
              "description": "Zu einer Rechnung (Summe, relative Häufigkeit, Kosten für alle Kinder, Kennwerte) die richtige Formel wählen.",
              "coverage": "new",
              "levels": {
                "1": "Rechenzeichen * und / erkennen (=B1*B4)",
                "2": "=B4/B10 für die relative Häufigkeit, =SUMME(B4:B9)",
                "3": "Formel zum Kopieren mit festem Bezug (=B4/$B$10) bzw. MITTELWERT, MAX, MIN"
              },
              "typeHint": "Auswahl bzw. Formel aus Kacheln zusammensetzen (Sortieren)",
              "digital": "gut (freies Eintippen von Formeln wird vermieden)"
            },
            {
              "id": "tabelle-formel-ergebnis",
              "title": "Ergebnisse von Formeln vorhersagen",
              "description": "Angeben, welchen Wert eine Zelle mit einer Formel anzeigt, auch nachdem ein Eintrag geändert wurde.",
              "coverage": "new",
              "levels": {
                "1": "=B2+B3",
                "2": "=SUMME(…) bzw. =MITTELWERT(…)",
                "3": "neuer Wert nach Änderung einer Zelle (Anmeldungen für Fußball auf 20)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f6-7-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-datensatz-vorgaben",
              "title": "Datensätze mit Vorgaben",
              "description": "Fehlende Zahlen so einsetzen, dass Mittelwert, Median und Spannweite stimmen. Oft gibt es mehrere Lösungen.",
              "coverage": "new",
              "levels": {
                "1": "fünf Zahlen, nur der Mittelwert gegeben, mehrere Lösungen",
                "2": "sechs Zahlen, Median und Mittelwert legen die fehlenden Zahlen fest",
                "3": "Spannweite, Median und Mittelwert gegeben, vier Zahlen gesucht"
              },
              "typeHint": "Zahlenlücken mit Bedingung (Lage in der geordneten Reihe, Summe über die Lücken), Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zwei-wuerfel",
              "title": "Zwei Würfel: Wie viele der 36 Paare?",
              "description": "Im Ergebnisraster zweier Würfel Paare zu Augensumme, Unterschied oder Produkt zählen, Anteile als Bruch angeben und Ereignisse vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Paare zu Augensumme, Unterschied oder Produkt zählen, gleich häufige Summen finden",
                "2": "Summe, Unterschied oder Produkt zählen, Anteil als gekürzter Bruch",
                "3": "zwei verschiedene Ereignisse zählen und vergleichen"
              },
              "typeHint": "Zahlenlücken, Bruchlücke, Ergebnisraster, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-ausreisser",
              "title": "Der Ausreißer: Mittelwert oder Median?",
              "description": "Mittelwert und Median von Datensätzen mit einem Ausreißer bestimmen und entscheiden, welcher Wert besser passt.",
              "coverage": "new",
              "levels": {
                "1": "Mittelwert und Median berechnen, den besseren Kennwert wählen",
                "2": "Ausreißer weglassen und die Änderung von Mittelwert und Median vergleichen",
                "3": "einen neuen fünften Wert für einen vorgegebenen Mittelwert bestimmen, Median der neuen Werte"
              },
              "typeHint": "Zahlenlücken mit Einheit, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-kennwert-jaeger",
              "title": "Spiel: Kennwert-Jäger",
              "description": "Stelle die Säulen so ein, dass die Kennwerte genau die Zielwerte zeigen. Wenn alle Lämpchen leuchten, hast du den Datensatz gebaut.",
              "coverage": "new",
              "levels": {
                "1": "fünf Werte, Mittelwert und Spannweite, Kennwerte live",
                "2": "sieben Werte, dazu der Median, die eigenen Kennwerte erst nach Prüfen",
                "3": "dazu der Modalwert, ohne Zahlen, erst Prüfen zeigt ✓ oder ✗"
              },
              "typeHint": "Spiel (Säulen ziehen oder antippen, Lämpchen für Mittelwert, Median, Spannweite, Modalwert), allein gegen die App",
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
