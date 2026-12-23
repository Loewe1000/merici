// AUTOMATISCH ERZEUGT aus docs/KATALOG-KLASSE-5.md – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.
// Nur Struktur, Titel und eigene Kurzbeschreibungen.
import type { Book } from "./types";

export const klasse5: Book = {
  "id": "klasse-5",
  "title": "Mathematik Klasse 5",
  "grade": 5,
  "chapters": [
    {
      "id": "kapitel-1",
      "number": "1",
      "title": "Natürliche Zahlen und Größen",
      "sections": [
        {
          "id": "1-1-daten-erheben-und-auswerten",
          "number": "1.1",
          "title": "Daten erheben und auswerten",
          "blocks": [
            {
              "id": "daten-urliste-strichliste",
              "title": "Strichlisten aus Urlisten erstellen",
              "description": "Eine ungeordnete Antwortliste auszählen und je Kategorie eine Strichliste mit Fünferbündeln anlegen.",
              "coverage": "taught",
              "levels": {
                "1": "bis 20 Antworten, 3–4 Kategorien",
                "2": "25–30 Antworten, 5–6 Kategorien",
                "3": "Zahlenwerte als Urliste (Alter, Geschwisterzahl), dicht gedrängt"
              },
              "typeHint": "Strichliste per Tippen füllen (Striche je Zeile) oder Anzahl je Zeile eintragen",
              "digital": "gut"
            },
            {
              "id": "daten-strichliste-ablesen",
              "title": "Anzahlen aus Strichlisten ablesen",
              "description": "Fünferbündel sicher zählen und umgekehrt zur Anzahl die passende Strichliste erkennen.",
              "coverage": "taught",
              "levels": {
                "1": "Anzahlen bis 12",
                "2": "bis 30, mehrere Zeilen",
                "3": "Gesamtzahl bzw. Unterschied zweier Zeilen aus der Strichliste"
              },
              "typeHint": "Zahleingabe bzw. Auswahl der richtigen Strichliste",
              "digital": "gut"
            },
            {
              "id": "daten-haeufigkeitstabelle",
              "title": "Häufigkeitstabellen aus Strichlisten erstellen",
              "description": "Striche in Zahlen übertragen und die Tabelle mit Merkmal und Häufigkeit beschriften.",
              "coverage": "taught",
              "levels": {
                "1": "3 Zeilen, kleine Anzahlen",
                "2": "5–6 Zeilen",
                "3": "Urliste → Strichliste → Häufigkeitstabelle mit Summenzeile (zwei Schritte)"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "daten-tabelle-ergaenzen",
              "title": "Fehlende Häufigkeiten in Tabellen ergänzen",
              "description": "Fehlende Werte aus der Gesamtzahl oder aus Zusatzangaben erschließen.",
              "coverage": "taught",
              "levels": {
                "1": "ein fehlender Wert, Gesamtzahl gegeben",
                "2": "zwei fehlende Werte mit einer Zusatzangabe",
                "3": "Fragen wie „weniger als …“ oder „zwischen … und …“ aus der Tabelle beantworten"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "daten-saeulendiagramm-zeichnen",
              "title": "Daten aus Häufigkeitstabellen in Säulendiagrammen darstellen",
              "description": "Säulen in richtiger Höhe auf einer vorgegebenen Skala einzeichnen.",
              "coverage": "taught",
              "levels": {
                "1": "Skala 1 Kästchen = 1",
                "2": "Skala 2er- oder 5er-Schritte",
                "3": "große Werte (vorher runden), Balkendiagramm (waagerecht)"
              },
              "typeHint": "Säulen ziehen (einrasten auf Skalenschritt)",
              "digital": "gut (das Zeichnen im Heft mit Lineal bleibt analog)"
            },
            {
              "id": "daten-achse-einteilen",
              "title": "Achseneinteilung für Diagramme wählen",
              "description": "Einen passenden Skalenschritt so wählen, dass der größte Wert auf den verfügbaren Platz passt.",
              "coverage": "taught",
              "levels": {
                "1": "größter Wert ≤ 20",
                "2": "Werte bis 100",
                "3": "Werte in Hunderten oder Tausenden, vorher sinnvoll runden"
              },
              "typeHint": "Auswahl oder Zahleingabe (1 Kästchen = ☐)",
              "digital": "gut"
            },
            {
              "id": "daten-diagramm-ablesen",
              "title": "Daten aus Säulen- und Balkendiagrammen ablesen",
              "description": "Werte am Skalenraster ablesen, auch wenn nicht jede Linie beschriftet ist.",
              "coverage": "taught",
              "levels": {
                "1": "beschriftete 1er- oder 2er-Skala",
                "2": "5er-, 10er- oder 100er-Skala, Werte zwischen den Linien",
                "3": "Doppelsäulen (zwei Gruppen), Balkendiagramm mit Kästchenskala"
              },
              "typeHint": "Zahleingabe oder Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "daten-diagramm-auswerten",
              "title": "Fragen zu Diagrammen und Tabellen beantworten",
              "description": "Häufigsten und seltensten Wert, Unterschiede, Summen und Anzahlen „mehr als …“ bestimmen.",
              "coverage": "taught",
              "levels": {
                "1": "am häufigsten oder seltensten",
                "2": "Unterschied oder Summe zweier Werte",
                "3": "Bedingungen kombinieren, Gesamtzahl, Mehrheit (z. B. Wahl mit mehr als der Hälfte)"
              },
              "typeHint": "Zahleingabe oder Auswahl",
              "digital": "gut"
            },
            {
              "id": "daten-diagramm-fehler",
              "title": "Fehler und Täuschungen in Diagrammen erkennen",
              "description": "Erkennen, wenn eine Achse nicht bei 0 beginnt, Abstände ungleich sind oder Säulenhöhen nicht zur Tabelle passen.",
              "coverage": "new",
              "levels": {
                "1": "eine falsche Säulenhöhe finden",
                "2": "abgeschnittene Achse erkennen",
                "3": "eine Behauptung zum Diagramm prüfen („viermal so viel“)"
              },
              "typeHint": "Auswahl oder Richtig/Falsch (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "daten-kreisdiagramm-schablone",
              "title": "Kreisdiagramme mit einer Schablone erstellen und ablesen",
              "description": "Häufigkeiten mit einer Prozent- oder Teilkreisschablone (z. B. 20 oder 24 Teile) in Kreisausschnitte umsetzen und zurücklesen.",
              "coverage": "extra",
              "levels": {
                "1": "Gesamtzahl = Anzahl der Schablonenteile",
                "2": "Gesamtzahl ist ein Teiler oder Vielfaches der Schablone",
                "3": "Kreisdiagramm ablesen und in Anzahlen umrechnen"
              },
              "typeHint": "Kreisausschnitte auf einer Schablone ziehen oder Anzahl je Sektor eingeben",
              "digital": "gut (Schablone als Raster). Das Zeichnen mit der echten Schablone bleibt analog."
            }
          ]
        },
        {
          "id": "streifzug-befragungen-planen-durchfuehren-und-auswerten",
          "number": "",
          "title": "Streifzug: Befragungen planen, durchführen und auswerten",
          "blocks": [
            {
              "id": "befragung-schritte-ordnen",
              "title": "Schritte einer Befragung ordnen",
              "description": "Planen, Durchführen, Auswerten, Darstellen und Folgern in die richtige Reihenfolge bringen und Tätigkeiten zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "5 Schritte ordnen",
                "2": "Tätigkeiten dem Schritt zuordnen",
                "3": "Fehler im Ablauf einer beschriebenen Umfrage finden"
              },
              "typeHint": "Sortieren bzw. Zuordnen",
              "digital": "gut"
            },
            {
              "id": "befragung-fragen-beurteilen",
              "title": "Fragen und Antwortmöglichkeiten für Fragebögen beurteilen",
              "description": "Erkennen, ob eine Frage eindeutig auswertbar ist und ob sich Antwortklassen überschneiden oder Lücken haben.",
              "coverage": "partly",
              "levels": {
                "1": "offene oder geschlossene Frage erkennen",
                "2": "überschneidende Antwortklassen finden",
                "3": "passende Antwortklassen auswählen"
              },
              "typeHint": "Auswahl, Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "befragung-klassen-bilden",
              "title": "Daten in Klassen einteilen",
              "description": "Einzelwerte wie Körpergrößen oder Schulwegzeiten vorgegebenen Klassen (z. B. 130–139 cm) zuordnen und die Klassen auszählen.",
              "coverage": "new",
              "levels": {
                "1": "10 Werte, 3 Klassen",
                "2": "20 Werte, 4–5 Klassen",
                "3": "Randwerte (genau 140) richtig einordnen"
              },
              "typeHint": "Zuordnen, danach Tabelle ausfüllen",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "1-2-natuerliche-zahlen-grosse-zahlen",
          "number": "1.2",
          "title": "Natürliche Zahlen – große Zahlen",
          "blocks": [
            {
              "id": "zahl-stellenwerttafel-eintragen",
              "title": "Zahlen in die Stellenwerttafel eintragen",
              "description": "Ziffern stellengerecht von den Einern aus eintragen, auch bei Nullen und bei Bündelschreibweise (2T 4H 1E).",
              "coverage": "taught",
              "levels": {
                "1": "bis 6 Stellen",
                "2": "Millionen mit Nullstellen",
                "3": "Milliarden, Eingabe als Zahlwort oder Bündelschreibweise"
              },
              "typeHint": "Stellenwerttafel ausfüllen",
              "digital": "gut"
            },
            {
              "id": "zahl-stellenwerttafel-ablesen",
              "title": "Zahlen aus der Stellenwerttafel ablesen",
              "description": "Eine Zahl aus Ziffern oder Plättchen in der Stellenwerttafel mit Ziffern schreiben.",
              "coverage": "taught",
              "levels": {
                "1": "lückenlos besetzt",
                "2": "leere Stellen (Nullen)",
                "3": "Plättchen-Tafel, ein Plättchen verschieben, wegnehmen oder dazulegen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zahl-zahlwort-zu-zahl",
              "title": "Zahlwörter als Zahl schreiben",
              "description": "Zahlwörter und Mischformen (57 Millionen, 3 Millionen 714 Tausend) in Ziffern umsetzen.",
              "coverage": "taught",
              "levels": {
                "1": "„85 Tausend“",
                "2": "Mischform mit zwei Stufen",
                "3": "ausgeschriebenes Zahlwort mit Nullstellen bis Milliarden"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zahl-zahl-zu-zahlwort",
              "title": "Große Zahlen in Dreierpäckchen gliedern und als Zahlwort lesen",
              "description": "Eine Zahl von rechts in Dreiergruppen teilen und daraus das Zahlwort bilden.",
              "coverage": "taught",
              "levels": {
                "1": "Dreierpäckchen setzen",
                "2": "Zahlwort bis Millionen auswählen",
                "3": "Milliarden mit Nullgruppen, typische Fehler als Ablenker"
              },
              "typeHint": "Lücken (☐ Milliarden ☐ Millionen ☐ Tausend ☐) bzw. Auswahl des richtigen Zahlworts",
              "digital": "gut (freie Texteingabe vermeiden)"
            },
            {
              "id": "zahl-stellenwert-ziffer",
              "title": "Den Wert einer Ziffer bestimmen",
              "description": "Angeben, an welcher Stelle eine Ziffer steht und welchen Wert sie dort hat.",
              "coverage": "taught",
              "levels": {
                "1": "Stelle benennen (bis HT)",
                "2": "Wert der Ziffer bis Millionen",
                "3": "gleiche Ziffer an mehreren Stellen vergleichen, „n-te Stelle“"
              },
              "typeHint": "Auswahl (Stelle) bzw. Zahleingabe (Wert)",
              "digital": "gut"
            },
            {
              "id": "zahl-stufenzahlen",
              "title": "Mit Stufenzahlen bündeln",
              "description": "Umrechnungen zwischen Stufen (1 Million = 1000 Tausender) und „um 1000 größer oder kleiner“ mit Übertrag über eine 9.",
              "coverage": "partly",
              "levels": {
                "1": "Anzahl der Nullen bei Million und Milliarde",
                "2": "um 10 000 größer, ohne Übertrag",
                "3": "mit Übertrag über mehrere 9en, Billionen"
              },
              "typeHint": "Zahleingabe oder Lücke",
              "digital": "gut"
            },
            {
              "id": "zahl-vorgaenger-nachfolger",
              "title": "Vorgänger und Nachfolger bestimmen",
              "description": "Die um 1 kleinere oder größere Zahl angeben, auch an Stufenübergängen.",
              "coverage": "taught",
              "levels": {
                "1": "dreistellig",
                "2": "Übergang bei 10 000 oder 99 999",
                "3": "Millionen mit mehreren Nullen, Rätsel mit Vorgänger plus Nachfolger"
              },
              "typeHint": "Zwei Zahlenfelder",
              "digital": "gut"
            },
            {
              "id": "zahl-vergleichen",
              "title": "Große Zahlen mit < und > vergleichen",
              "description": "Zuerst die Stellenzahl, dann stellenweise von links vergleichen.",
              "coverage": "taught",
              "levels": {
                "1": "unterschiedliche Stellenzahl",
                "2": "gleiche Stellenzahl, Unterschied vorn",
                "3": "Unterschied erst weit hinten, vertauschte Ziffern"
              },
              "typeHint": "Auswahl (<, >, =)",
              "digital": "gut"
            },
            {
              "id": "zahl-ordnen",
              "title": "Große Zahlen der Größe nach ordnen",
              "description": "Vier bis sechs Zahlen auf- oder absteigend sortieren und als Ungleichungskette schreiben.",
              "coverage": "taught",
              "levels": {
                "1": "4 Zahlen mit unterschiedlicher Stellenzahl",
                "2": "5 ähnliche Zahlen",
                "3": "6 Zahlen mit Nullen und Ziffernvertauschungen (6006, 6060, …)"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "zahl-ziffernraetsel",
              "title": "Zahlen aus Bedingungen bilden",
              "description": "Größte oder kleinste Zahl mit vorgegebenen Ziffern, Stellenanzahl oder Quersumme finden.",
              "coverage": "partly",
              "levels": {
                "1": "kleinste oder größte n-stellige Zahl",
                "2": "aus Ziffernkarten die größte und kleinste Zahl bilden",
                "3": "mehrere Bedingungen gleichzeitig (Ausblick-Rätsel)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "1-3-runden",
          "number": "1.3",
          "title": "Runden",
          "blocks": [
            {
              "id": "runden-stelle",
              "title": "Zahlen auf eine vorgegebene Stelle runden",
              "description": "Die Rundungsstelle finden, auf die Folgeziffer schauen und dahinter Nullen setzen.",
              "coverage": "taught",
              "levels": {
                "1": "auf Zehner oder Hunderter, ohne Übertrag",
                "2": "Tausender und Zehntausender",
                "3": "mit Übertrag über die 9 (1995 → 2000), auch Millionen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "runden-zahlenstrahl",
              "title": "Rundung am Zahlenstrahl begründen",
              "description": "Am Zahlenstrahl mit markierter Mitte zeigen, welcher Rundungsnachbar näher liegt.",
              "coverage": "taught",
              "levels": {
                "1": "Nachbarn vorgegeben",
                "2": "Nachbarn selbst bestimmen",
                "3": "Grenzfall „genau in der Mitte“"
              },
              "typeHint": "Punkt auf Zahlenstrahl setzen, dann Auswahl des Nachbarn",
              "digital": "gut"
            },
            {
              "id": "runden-mehrere-stellen",
              "title": "Eine Zahl auf verschiedene Stellen runden",
              "description": "Dieselbe Zahl nacheinander auf Z, H, T, ZT runden, jedes Mal von der Ausgangszahl aus.",
              "coverage": "taught",
              "levels": {
                "1": "4-stellig, zwei Stellen",
                "2": "5-stellig, vier Stellen",
                "3": "6-stellig mit 9en"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "runden-rueckwaerts",
              "title": "Mögliche Ausgangszahlen zu einer gerundeten Zahl angeben",
              "description": "Kleinste und größte Zahl bestimmen, die auf einen gegebenen Wert gerundet werden.",
              "coverage": "partly",
              "levels": {
                "1": "eine passende Zahl auswählen",
                "2": "kleinste und größte Zahl bei Zehnern",
                "3": "bei Hundertern oder Tausendern, Summe zweier gerundeter Zahlen eingrenzen (Ausblick)"
              },
              "typeHint": "Zwei Zahlenfelder bzw. Auswahl passender Zahlen",
              "digital": "gut"
            },
            {
              "id": "runden-stelle-erkennen",
              "title": "Erkennen, auf welche Stelle gerundet wurde",
              "description": "Aus Ausgangs- und Rundungszahl die Rundungsstelle ablesen.",
              "coverage": "partly",
              "levels": {
                "1": "eindeutige Nullen",
                "2": "Rundungszahl mit weiteren Nullen",
                "3": "mehrere Stellen möglich, alle angeben"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "runden-sinnvoll",
              "title": "Entscheiden, ob und wie sinnvoll gerundet wird",
              "description": "Erkennen, wann Runden unsinnig ist (Telefon- oder Hausnummer) und wann aufgerundet werden muss (Einkauf von Material).",
              "coverage": "new",
              "levels": {
                "1": "runden ja oder nein",
                "2": "passende Rundungsstelle für eine Situation wählen",
                "3": "begründen, warum in einer Situation aufgerundet werden muss"
              },
              "typeHint": "Auswahl bzw. Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "runden-fehler-finden",
              "title": "Typische Rundungsfehler finden",
              "description": "Fehler wie schrittweises Runden, falsche Rundungsstelle oder abgeschnittene Nullen erkennen.",
              "coverage": "partly",
              "levels": {
                "1": "falsche Richtung",
                "2": "schrittweises Runden",
                "3": "Übertrag vergessen"
              },
              "typeHint": "Fehler finden (Auswahl der falschen Lösung, dann die richtige eingeben)",
              "digital": "gut"
            },
            {
              "id": "runden-rundungsfehler",
              "title": "Den Rundungsfehler berechnen",
              "description": "Den Abstand zwischen genauer und gerundeter Zahl angeben und aus dem Rundungsfehler auf die Ausgangszahl schließen.",
              "coverage": "new",
              "levels": {
                "1": "auf Zehner, Fehler bestimmen",
                "2": "auf Hunderter",
                "3": "Rundungsstelle und Ausgangszahl aus gerundeter Zahl und Fehler bestimmen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "1-4-zahlenstrahl",
          "number": "1.4",
          "title": "Zahlenstrahl",
          "blocks": [
            {
              "id": "zstrahl-ablesen",
              "title": "Zahlen am Zahlenstrahl ablesen",
              "description": "Markierte Punkte über die Schrittweite in Zahlen übersetzen.",
              "coverage": "taught",
              "levels": {
                "1": "ab 0, Schritt 1, 2 oder 5",
                "2": "Schritt 10, 20, 25 oder 50",
                "3": "Ausschnitt ab 200 bzw. 7500, nur zwei Zahlen beschriftet"
              },
              "typeHint": "Zahleingabe (ein oder mehrere Buchstaben)",
              "digital": "gut"
            },
            {
              "id": "zstrahl-eintragen",
              "title": "Zahlen am Zahlenstrahl markieren",
              "description": "Vorgegebene Zahlen an die richtige Stelle setzen.",
              "coverage": "taught",
              "levels": {
                "1": "Zahl liegt auf einem Strich",
                "2": "zwischen zwei beschrifteten Strichen",
                "3": "Ausschnitt, Zahl liegt zwischen zwei Strichen (halber Schritt)"
              },
              "typeHint": "Punkt auf Zahlenstrahl setzen",
              "digital": "gut"
            },
            {
              "id": "zstrahl-einteilung-erkennen",
              "title": "Die Schrittweite eines Zahlenstrahls bestimmen",
              "description": "Aus zwei beschrifteten Stellen und der Anzahl der Teilstriche den Abstand berechnen.",
              "coverage": "taught",
              "levels": {
                "1": "1er oder 2er",
                "2": "5er, 10er oder 25er",
                "3": "50er, 250er, Ausschnitt"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zstrahl-einteilung-waehlen",
              "title": "Eine passende Einteilung für einen Zahlenstrahl wählen",
              "description": "Entscheiden, wie viele Einheiten ein Kästchen darstellt, damit alle Zahlen genau und platzsparend passen.",
              "coverage": "partly",
              "levels": {
                "1": "Zahlen bis 20",
                "2": "Zahlen bis 200",
                "3": "Ausschnitt wählen (z. B. 500–520), Zahlen mit krummen Abständen (25, 75, 125)"
              },
              "typeHint": "Auswahl (2 Kästchen = ☐ Einheiten)",
              "digital": "gut (Zeichnen im Heft bleibt analog)"
            },
            {
              "id": "zstrahl-buchstabe-zuordnen",
              "title": "Zahlen den Markierungen zuordnen",
              "description": "Zu einer gegebenen Zahl den markierenden Buchstaben finden.",
              "coverage": "taught",
              "levels": {
                "1": "3 Markierungen",
                "2": "5 Markierungen",
                "3": "dicht beieinanderliegende Markierungen im Ausschnitt"
              },
              "typeHint": "Zuordnen oder Auswahl",
              "digital": "gut"
            },
            {
              "id": "zstrahl-abstand",
              "title": "Abstände am Zahlenstrahl bestimmen",
              "description": "Den Unterschied zweier markierter Zahlen über die Schrittweite ermitteln.",
              "coverage": "taught",
              "levels": {
                "1": "Schritt 1",
                "2": "Schritt 10 oder 20",
                "3": "Ausschnitt, zwei Zahlen mit gleichem Abstand zu einer dritten suchen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zstrahl-mitte",
              "title": "Die Mitte zwischen zwei Zahlen bestimmen",
              "description": "Die Zahl finden, die auf dem Zahlenstrahl genau in der Mitte zwischen zwei Zahlen liegt.",
              "coverage": "new",
              "levels": {
                "1": "gerader Abstand bis 20",
                "2": "Hunderterbereich",
                "3": "große Zahlen, Zwischenwert erst berechnen"
              },
              "typeHint": "Zahleingabe oder Punkt setzen",
              "digital": "gut"
            },
            {
              "id": "zstrahl-zwischen",
              "title": "Zahlen links, rechts und zwischen bestimmen",
              "description": "Zahlen nennen oder zählen, die links oder rechts von einer Zahl bzw. zwischen zwei Zahlen liegen.",
              "coverage": "partly",
              "levels": {
                "1": "drei Zahlen rechts von … auswählen",
                "2": "Anzahl der Zahlen zwischen zwei Zahlen (ohne Ränder)",
                "3": "„größer als … und kleiner als …“ im Ausschnitt"
              },
              "typeHint": "Zahleingabe (Anzahl) bzw. Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "zstrahl-fehler",
              "title": "Fehler in gezeichneten Zahlenstrahlen finden",
              "description": "Ungleiche Abstände oder eine falsche Beschriftung erkennen.",
              "coverage": "new",
              "levels": {
                "1": "falsch beschrifteter Strich",
                "2": "ungleiche Abstände",
                "3": "ungeeigneter Ausschnitt für die geforderten Zahlen"
              },
              "typeHint": "Fehler finden (fehlerhafte Markierung antippen)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "1-5-groessen-schaetzen",
          "number": "1.5",
          "title": "Größen schätzen",
          "blocks": [
            {
              "id": "groesse-einheit-zuordnen",
              "title": "Einheiten den Größenarten zuordnen",
              "description": "mg bis t, mm bis km, s bis d, ct und € der richtigen Größe zuordnen.",
              "coverage": "taught",
              "levels": {
                "1": "4 geläufige Einheiten",
                "2": "alle Einheiten",
                "3": "„Welche Einheit gehört nicht dazu?“"
              },
              "typeHint": "Zuordnen (Einheit → Länge, Gewicht, Zeit, Geld)",
              "digital": "gut"
            },
            {
              "id": "groesse-einheit-passend",
              "title": "Passende Einheiten für Größenangaben wählen",
              "description": "Zu einer Alltagssituation die zweckmäßige Einheit auswählen.",
              "coverage": "taught",
              "levels": {
                "1": "klare Fälle (Schokolade → g)",
                "2": "benachbarte Einheiten (cm oder mm)",
                "3": "Zahl und Einheit müssen zusammen stimmen"
              },
              "typeHint": "Auswahl (Lücke im Satz)",
              "digital": "gut"
            },
            {
              "id": "groesse-schaetzen-anker",
              "title": "Größen mit Vergleichsgrößen schätzen",
              "description": "Mit Stützpunkten (Mehlpackung, Tafel Schokolade, DIN-A4-Blatt, Handspanne, Gehzeit für 1 km) einen realistischen Wert auswählen.",
              "coverage": "taught",
              "levels": {
                "1": "Werte weit auseinander",
                "2": "Werte in derselben Einheit, Faktor 10 auseinander",
                "3": "verschiedene Einheiten gemischt"
              },
              "typeHint": "Auswahl aus 3–4 Werten bzw. Schieberegler mit Toleranzbereich",
              "digital": "gut"
            },
            {
              "id": "groesse-gegenstand-zuordnen",
              "title": "Gegenständen passende Größenangaben zuordnen",
              "description": "Mehrere Gegenstände und Angaben (Gewicht, Länge oder Dauer) paarweise verbinden.",
              "coverage": "taught",
              "levels": {
                "1": "3 Paare, eine Größenart",
                "2": "4–5 Paare",
                "3": "Größenarten gemischt, ähnliche Werte"
              },
              "typeHint": "Zuordnen (Bild oder Text ↔ Angabe)",
              "digital": "gut"
            },
            {
              "id": "groesse-schaetzen-hochrechnen",
              "title": "Größen durch Vervielfachen abschätzen",
              "description": "Von einer bekannten Teilgröße auf das Ganze schließen (ein Stockwerk zu fünf Stockwerken, eine Flasche zu einer Kiste).",
              "coverage": "partly",
              "levels": {
                "1": "ein Faktor, glatte Werte",
                "2": "Zusatzanteil (Kiste plus Flaschen)",
                "3": "Umrechnung der Einheit nötig"
              },
              "typeHint": "Zahleingabe mit Toleranz bzw. Auswahl",
              "digital": "gut"
            },
            {
              "id": "groesse-schaetzfehler",
              "title": "Unsinnige Größenangaben erkennen",
              "description": "Falsche Einheit, unrealistischen Wert oder falsches Hochrechnen (Kochzeit, Sprinter über 10 km) erkennen.",
              "coverage": "partly",
              "levels": {
                "1": "falsche Einheitenart (Wal wiegt 30 m)",
                "2": "Einheit passt, aber der Wert ist viel zu groß oder klein",
                "3": "Proportionalität, die nicht gilt"
              },
              "typeHint": "Richtig/Falsch mit Korrektur-Auswahl (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "groesse-schaetzen-messen",
              "title": "Schätzen und durch Messen überprüfen",
              "description": "Längen ohne Lineal zeichnen, Zeitdauern ohne Uhr abwarten, Klassenraum schätzen.",
              "coverage": "partly",
              "levels": {
                "1": "10 s abwarten",
                "2": "1 min",
                "3": "Strecke von 10 cm auf kalibriertem Bildschirm ziehen"
              },
              "typeHint": "Zeitgefühl-Stoppuhr (Taste nach geschätzten 10 s oder 1 min drücken) bzw. Strecke ziehen",
              "digital": "eingeschränkt (Längen am Bildschirm hängen vom Gerät ab, Messen realer Gegenstände bleibt analog)"
            }
          ]
        },
        {
          "id": "1-6-groessen-umrechnen-umrechnen",
          "number": "1.6",
          "title": "Größen umrechnen – Umrechnen",
          "blocks": [
            {
              "id": "einheit-umrechnungszahl",
              "title": "Umrechnungszahlen benachbarter Einheiten angeben",
              "description": "Wissen, dass 1 km = 1000 m, 1 dm = 10 cm, 1 h = 60 min usw.",
              "coverage": "taught",
              "levels": {
                "1": "Länge und Geld",
                "2": "Gewicht und Zeit",
                "3": "alle gemischt, auch „Welche Einheit fehlt?“"
              },
              "typeHint": "Lücke (1 km = ☐ m) bzw. Zuordnen (Paar ↔ Umrechnungszahl)",
              "digital": "gut"
            },
            {
              "id": "einheit-in-kleinere",
              "title": "Größen in die nächstkleinere Einheit umrechnen",
              "description": "Mit der Umrechnungszahl multiplizieren (6 cm = 60 mm, 7 h = 420 min).",
              "coverage": "taught",
              "levels": {
                "1": "Länge, Faktor 10",
                "2": "Gewicht (1000), Zeit (60)",
                "3": "mehrstellige Maßzahlen, Tage in Stunden"
              },
              "typeHint": "Lücke mit Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "einheit-in-groessere",
              "title": "Größen in die nächstgrößere Einheit umrechnen",
              "description": "Durch die Umrechnungszahl dividieren (5000 m = 5 km, 180 min = 3 h).",
              "coverage": "taught",
              "levels": {
                "1": "glatte Tausender oder Zehner",
                "2": "Zeit (Division durch 60 oder 24)",
                "3": "große Zahlen (1 983 000 g)"
              },
              "typeHint": "Lücke mit Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "einheit-mehrschritt",
              "title": "Größen über mehrere Einheiten umrechnen",
              "description": "Schrittweise über Zwischeneinheiten umrechnen (km → dm, t → mg, h → s).",
              "coverage": "taught",
              "levels": {
                "1": "zwei Schritte bei Längen",
                "2": "drei Schritte, Gewicht",
                "3": "t → mg, h → s, rückwärts in große Einheiten"
              },
              "typeHint": "Lücke, optional mit Zwischenschritt-Feldern",
              "digital": "gut"
            },
            {
              "id": "einheit-geld",
              "title": "Geldbeträge in Euro und Cent umrechnen",
              "description": "Zwischen € (auch mit Komma) und ct wechseln.",
              "coverage": "taught",
              "levels": {
                "1": "glatte Euro ↔ Cent",
                "2": "2,79 € ↔ 279 ct",
                "3": "30,05 € (Null nach dem Komma), 5699 ct"
              },
              "typeHint": "Lücke",
              "digital": "gut"
            },
            {
              "id": "einheit-zeit-bruchteile",
              "title": "Zeitangaben mit Bruchteilen umrechnen",
              "description": "Halbe, Viertel- und Dreiviertelstunde sowie eineinhalb Tage in min, s oder h ausdrücken.",
              "coverage": "partly",
              "levels": {
                "1": "halbe und Viertelstunde in min",
                "2": "halbe Minute in s, halber Tag in h",
                "3": "eineinhalb bzw. Dreiviertel, gemischt"
              },
              "typeHint": "Lücke bzw. Zuordnen",
              "digital": "gut"
            },
            {
              "id": "einheit-gemischt",
              "title": "Gemischte Größenangaben umwandeln",
              "description": "Angaben mit zwei Einheiten (3 m 45 cm, 1 h 45 min) in eine Einheit umrechnen und umgekehrt zerlegen.",
              "coverage": "taught",
              "levels": {
                "1": "zusammensetzen in die kleinere Einheit",
                "2": "zerlegen in zwei Einheiten",
                "3": "Zeit (min ↔ h min), Nullen im kleineren Teil (2 kg 50 g)"
              },
              "typeHint": "Mehrere Zahlenfelder",
              "digital": "gut"
            },
            {
              "id": "einheit-vergleichen-ordnen",
              "title": "Größen in verschiedenen Einheiten vergleichen und ordnen",
              "description": "Erst in eine gemeinsame Einheit umrechnen, dann <, > setzen oder sortieren (z. B. Quartettkarten).",
              "coverage": "taught",
              "levels": {
                "1": "zwei Angaben, Nachbareinheiten",
                "2": "zwei Angaben, mehrere Stufen entfernt",
                "3": "4–5 Angaben sortieren"
              },
              "typeHint": "Auswahl (<, >, =) bzw. Sortieren",
              "digital": "gut"
            },
            {
              "id": "einheit-sachkontext",
              "title": "Größen im Sachtext in sinnvolle Einheiten umrechnen",
              "description": "Ungewöhnlich angegebene Größen (200 000 cm Laufweg) in die passende Einheit bringen.",
              "coverage": "taught",
              "levels": {
                "1": "Ziel-Einheit vorgegeben",
                "2": "sinnvolle Einheit selbst wählen",
                "3": "zwei Einheiten gemischt angeben"
              },
              "typeHint": "Zahleingabe mit Einheitenauswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "1-6-groessen-umrechnen-zeitspannen-und-rechnen-mit-groessen",
          "number": "1.6",
          "title": "Größen umrechnen – Zeitspannen und Rechnen mit Größen",
          "blocks": [
            {
              "id": "zeit-zeitpunkt-zeitspanne",
              "title": "Zeitpunkt und Zeitspanne unterscheiden",
              "description": "Entscheiden, ob eine Angabe ein „Wann?“ oder ein „Wie lange?“ beschreibt.",
              "coverage": "new",
              "levels": {
                "1": "Uhrzeit oder Dauer eindeutig",
                "2": "Jahreszahlen und Zeiträume",
                "3": "umgangssprachliche Sätze"
              },
              "typeHint": "Auswahl (Zeitpunkt oder Zeitspanne)",
              "digital": "gut"
            },
            {
              "id": "zeit-spanne-berechnen",
              "title": "Zeitspannen zwischen zwei Uhrzeiten berechnen",
              "description": "Die Dauer von Anfangs- bis Endzeitpunkt mit Zwischenschritten über volle Stunden bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "innerhalb einer Stunde",
                "2": "über volle Stunden",
                "3": "über Mittag bzw. Mitternacht, Jahreszahlen"
              },
              "typeHint": "Zwei Zahlenfelder (h, min)",
              "digital": "gut"
            },
            {
              "id": "zeit-zeitpunkt-berechnen",
              "title": "Anfangs- oder Endzeitpunkte berechnen",
              "description": "Aus Zeitpunkt und Dauer den anderen Zeitpunkt bestimmen (Filmende, Schlafenszeit).",
              "coverage": "new",
              "levels": {
                "1": "vorwärts, volle Viertelstunden",
                "2": "vorwärts mit Minutenübertrag",
                "3": "rückwärts rechnen über Mitternacht"
              },
              "typeHint": "Uhrzeit-Eingabe (hh:mm)",
              "digital": "gut"
            },
            {
              "id": "zeit-fahrplan",
              "title": "Fahrpläne auswerten",
              "description": "Fahrtdauern, Umstiegszeiten und passende Verbindungen aus einer Fahrplantabelle bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Fahrtdauer einer Verbindung",
                "2": "Umstiegszeit",
                "3": "Verbindung mit Ankunftsgrenze wählen, Gesamtdauer"
              },
              "typeHint": "Zahleingabe bzw. Auswahl der Verbindung",
              "digital": "gut"
            },
            {
              "id": "zeit-kalender",
              "title": "Tage und Wochentage im Kalender bestimmen",
              "description": "Wochentage vorwärts berechnen und Tage zwischen zwei Daten zählen.",
              "coverage": "new",
              "levels": {
                "1": "Wochentag in einer Woche",
                "2": "Wochentag über Monatsgrenze",
                "3": "Tage zwischen zwei Daten, Folgejahr"
              },
              "typeHint": "Auswahl (Wochentag) bzw. Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "groesse-rechnen",
              "title": "Mit Größen rechnen",
              "description": "Größen erst in dieselbe Einheit umrechnen, dann addieren oder subtrahieren, geschickt in die größere oder kleinere Einheit.",
              "coverage": "partly",
              "levels": {
                "1": "Nachbareinheiten, Addition",
                "2": "Subtraktion, Zeit (1 min − 37 s)",
                "3": "mehrere Stufen (33 t − 667 000 g), Sachaufgabe (Nudelportionen)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "groesse-runden",
              "title": "Größenangaben auf eine Einheit runden",
              "description": "Eine Größe erst umrechnen und dann auf volle km, m, kg oder t runden.",
              "coverage": "new",
              "levels": {
                "1": "m auf km",
                "2": "mm auf cm, g auf kg",
                "3": "dm oder mm auf m, Grenzfälle (4505 kg)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "1-7-groessen-in-kommaschreibweise",
          "number": "1.7",
          "title": "Größen in Kommaschreibweise",
          "blocks": [
            {
              "id": "komma-einheitentafel",
              "title": "Größen in Kommaschreibweise in die Einheitentafel eintragen",
              "description": "Die Einerziffer unter die Einheit setzen, die Nachkommaziffern rechts daneben, dann ablesen.",
              "coverage": "taught",
              "levels": {
                "1": "Längen mit 1 Nachkommastelle",
                "2": "Gewicht mit 3 Stellen (1,175 kg)",
                "3": "führende Nullen (0,85 t, 0,04 kg)"
              },
              "typeHint": "Stellenwerttafel (Einheitentafel) ausfüllen",
              "digital": "gut"
            },
            {
              "id": "komma-ohne-komma",
              "title": "Größen in Kommaschreibweise ohne Komma schreiben",
              "description": "Eine Kommaangabe in die passende kleinere Einheit umrechnen.",
              "coverage": "taught",
              "levels": {
                "1": "4,2 km → m",
                "2": "unterschiedlich viele Nachkommastellen (6,002 / 6,02 / 6,2 km)",
                "3": "über zwei Einheiten (2,875 m → mm), Geld und Gewicht gemischt"
              },
              "typeHint": "Lücke",
              "digital": "gut"
            },
            {
              "id": "komma-mit-komma",
              "title": "Größen mit Komma in der größeren Einheit angeben",
              "description": "Umgekehrt vorgehen: 3500 m = 3,5 km, 37 mm = 3,7 cm.",
              "coverage": "taught",
              "levels": {
                "1": "Nachbareinheit (Faktor 10)",
                "2": "Faktor 1000",
                "3": "kleine Werte mit Nullen (23 mg = 0,023 g)"
              },
              "typeHint": "Lücke mit Kommazahl",
              "digital": "gut"
            },
            {
              "id": "komma-gemischt",
              "title": "Kommaangaben in gemischte Angaben zerlegen",
              "description": "6,7 km als 6 km 700 m schreiben und umgekehrt.",
              "coverage": "taught",
              "levels": {
                "1": "eine Nachkommastelle, Länge",
                "2": "drei Nachkommastellen, Gewicht",
                "3": "Nullen im kleineren Teil (5,005 t)"
              },
              "typeHint": "Mehrere Zahlenfelder",
              "digital": "gut"
            },
            {
              "id": "komma-gleichwertig",
              "title": "Gleichwertige Größenangaben erkennen",
              "description": "Unter mehreren Schreibweisen diejenigen finden, die dieselbe Größe beschreiben (wie beim Trimino).",
              "coverage": "taught",
              "levels": {
                "1": "zwei Schreibweisen",
                "2": "drei Schreibweisen mit Nachbareinheiten",
                "3": "vier Schreibweisen über mehrere Einheiten"
              },
              "typeHint": "Mehrfachauswahl bzw. Zuordnen",
              "digital": "gut"
            },
            {
              "id": "komma-vergleichen-ordnen",
              "title": "Größen in unterschiedlicher Schreibweise ordnen",
              "description": "Angaben mit und ohne Komma in eine gemeinsame Einheit bringen und sortieren.",
              "coverage": "taught",
              "levels": {
                "1": "3 Längen",
                "2": "4 Angaben, eine Größenart",
                "3": "4–5 Angaben mit Nullen (0,0036 m)"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "komma-fehler-finden",
              "title": "Fehler beim Umrechnen mit Komma finden",
              "description": "Falsch verschobene Kommas und falsch eingetragene Einheitentafeln erkennen und korrigieren.",
              "coverage": "partly",
              "levels": {
                "1": "Komma um eine Stelle falsch",
                "2": "Nullen vergessen (4,5 kg = 45 g)",
                "3": "falsch ausgerichtete Einheitentafel"
              },
              "typeHint": "Fehler finden (Richtig/Falsch mit Korrektur-Eingabe)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "1-8-massstab",
          "number": "1.8",
          "title": "Maßstab",
          "blocks": [
            {
              "id": "massstab-bedeutung",
              "title": "Maßstabsangaben erklären",
              "description": "Einen Maßstab wie 1 : 25 000 in „1 cm auf der Karte sind … in Wirklichkeit“ übersetzen.",
              "coverage": "taught",
              "levels": {
                "1": "1 : 100, 1 : 1000",
                "2": "1 : 50 000 in m",
                "3": "1 : 4 000 000 in km, Vergrößerung 500 : 1"
              },
              "typeHint": "Lücke (1 cm ≙ ☐ m) bzw. Auswahl",
              "digital": "gut"
            },
            {
              "id": "massstab-karte-zu-wirklichkeit",
              "title": "Längen in Wirklichkeit berechnen",
              "description": "Kartenlänge mit der Maßstabszahl multiplizieren und in eine sinnvolle Einheit umrechnen.",
              "coverage": "taught",
              "levels": {
                "1": "1 : 100, Ergebnis in m",
                "2": "1 : 25 000, Ergebnis in m oder km",
                "3": "Weg aus Teilstrecken, 1 : 900 000"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "massstab-wirklichkeit-zu-bild",
              "title": "Längen im Bild berechnen",
              "description": "Wirkliche Länge in cm umrechnen und durch die Maßstabszahl dividieren (Spielfeld ins Heft).",
              "coverage": "partly",
              "levels": {
                "1": "1 : 100, glatte Werte",
                "2": "1 : 200 bzw. 1 : 500 (Sportfelder)",
                "3": "km-Angaben auf Stadtplänen (500 m bei 1 : 25 000)"
              },
              "typeHint": "Zahleingabe (cm)",
              "digital": "gut"
            },
            {
              "id": "massstab-tabelle",
              "title": "Maßstabstabellen vervollständigen",
              "description": "In einer Tabelle mit Maßstab, Bildlänge und wirklicher Länge die fehlenden Werte ergänzen.",
              "coverage": "partly",
              "levels": {
                "1": "nur wirkliche Länge fehlt",
                "2": "Bild- oder wirkliche Länge fehlt gemischt",
                "3": "Ergebnis in cm, m und km angeben"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "massstab-vergleichen",
              "title": "Entfernungen bei verschiedenen Maßständen vergleichen",
              "description": "Karten mit unterschiedlichen Maßstäben vergleichen und erkennen, dass „fast gleicher Maßstab“ nicht „fast gleiche Länge“ bedeutet.",
              "coverage": "new",
              "levels": {
                "1": "zwei Karten, wer wohnt weiter weg",
                "2": "drei Karten",
                "3": "Modelle mit verschiedenen Maßstäben und Längen (Stolperstelle)"
              },
              "typeHint": "Auswahl bzw. Sortieren",
              "digital": "gut"
            },
            {
              "id": "massstab-modelle",
              "title": "Längen bei Modellen berechnen",
              "description": "Originalgröße aus Modellgröße und umgekehrt (Modellauto, Eiffelturm-Modell).",
              "coverage": "taught",
              "levels": {
                "1": "1 : 10",
                "2": "1 : 20 bis 1 : 100",
                "3": "Maßstab verdoppeln → Wirkung auf die Modellhöhe (Auswahl)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "massstab-vergroesserung",
              "title": "Vergrößerungsmaßstäbe anwenden",
              "description": "Bei Maßstäben wie 20 : 1 von der Bildlänge auf die wirkliche Länge schließen.",
              "coverage": "partly",
              "levels": {
                "1": "10 : 1",
                "2": "5 : 1 bzw. 20 : 1",
                "3": "Vergrößerung oder Verkleinerung selbst erkennen, Maßstäbe der Größe nach sortieren"
              },
              "typeHint": "Zahleingabe (mm/cm)",
              "digital": "gut"
            },
            {
              "id": "massstab-bestimmen",
              "title": "Den Maßstab bestimmen",
              "description": "Aus Bildlänge und wirklicher Länge oder aus einer Maßstabsleiste den Maßstab 1 : ☐ ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "1 cm ≙ glatter Wert",
                "2": "Leiste 2 cm ≙ 500 m",
                "3": "wirkliche Länge in km, Bildlänge in mm"
              },
              "typeHint": "Lücke (1 : ☐)",
              "digital": "gut (Maßstabsleiste mit angegebener Länge statt echtem Nachmessen)"
            },
            {
              "id": "massstab-grundriss",
              "title": "Einen geeigneten Maßstab für eine Zeichnung wählen",
              "description": "Prüfen, welcher Maßstab einen Raum auf ein DIN-A4-Blatt passen lässt, und den Grundriss zeichnen.",
              "coverage": "new",
              "levels": {
                "1": "ein Rechteck, Maßstab vorgegeben",
                "2": "Maßstab auswählen",
                "3": "Möbel zusätzlich einzeichnen"
              },
              "typeHint": "Auswahl des Maßstabs, dann Rechteck im Kästchengitter aufziehen",
              "digital": "eingeschränkt (maßstabsgetreues Zeichnen mit Lineal bleibt analog, digital nur im Raster)"
            },
            {
              "id": "massstab-karte-messen",
              "title": "Auf Karten messen und Entfernungen bestimmen",
              "description": "Eine Strecke auf einer Karte messen und mit dem Maßstab in die wirkliche Entfernung umrechnen.",
              "coverage": "partly",
              "levels": {
                "1": "gerade Strecke, glatte cm",
                "2": "Strecke in mm genau",
                "3": "Weg aus mehreren Teilstrecken"
              },
              "typeHint": "virtuelles Lineal auf Kartenbild, danach Zahleingabe",
              "digital": "eingeschränkt (Messen mit dem echten Geodreieck bleibt analog)"
            }
          ]
        },
        {
          "id": "1-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-zahl-ziffernkarten",
              "title": "Ziffernkarten",
              "description": "Aus Ziffernkarten mit allen Karten die größte und die kleinste Zahl legen, später auch die größte ungerade Zahl und die Zahl, die einem Ziel am nächsten kommt.",
              "coverage": "new",
              "levels": {
                "1": "vier Karten, größte und kleinste Zahl",
                "2": "fünf Karten mit der 0 (nicht vorn), zusätzlich größte ungerade Zahl",
                "3": "fünf Karten, danach die Zahl, die 20 000, 30 000 … am nächsten kommt"
              },
              "typeHint": "Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zahl-runden-raetsel",
              "title": "Runden-Rätsel",
              "description": "Eine Zahl wird gerundet und ergibt einen bestimmten Wert. Kleinste und größte solche Zahl finden und drei verschiedene passende Zahlen nennen.",
              "coverage": "new",
              "levels": {
                "1": "auf Zehner oder Hunderter",
                "2": "auf Zehner, Hunderter oder Tausender, dazu wie viele Zahlen unter oder über dem gerundeten Wert passen",
                "3": "zwei Rundungen zugleich (Hunderter und Tausender)"
              },
              "typeHint": "Zahlenlücken, offene Antworten mit Bedingung (alle Lösungen im Bereich, verschieden)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zahl-massstab-detektiv",
              "title": "Maßstab-Detektiv",
              "description": "Aus zwei Angaben den Maßstab herausfinden: bei einer Karte, bei einem vergrößerten Foto und beim Vergleich zweier Karten desselben Wegs.",
              "coverage": "new",
              "levels": {
                "1": "Karte, Länge auf der Karte und in Wirklichkeit",
                "2": "Vergrößerung bei einem Tier auf dem Foto oder Verkleinerung bei einem Plan, erst die Richtung wählen",
                "3": "zwei Karten, erst die wirkliche Länge, dann der Maßstab der zweiten Karte"
              },
              "typeHint": "Zahlenlücken, Auswahl (Vergrößerung oder Verkleinerung)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zahl-kaprekar",
              "title": "Die Zahl, die immer herauskommt",
              "description": "Aus den Ziffern einer Zahl die größte und die kleinste Zahl bilden und abziehen. Mit dem Ergebnis geht es weiter. Was kommt am Ende heraus?",
              "coverage": "new",
              "levels": {
                "1": "drei Ziffern, größte und kleinste Zahl stehen da, nur abziehen",
                "2": "drei Ziffern, auch die kleinste Zahl selbst bilden",
                "3": "vier Ziffern, größte und kleinste Zahl selbst bilden"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücke, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-zahlenstrahl-zielschuss",
              "title": "Spiel: Zahlenstrahl-Zielschuss",
              "description": "Eine Zahl wird genannt. Setze sie auf den Zahlenstrahl von 0 bis 1 000 000. Die App zeigt, wie nah du warst, und gibt Punkte nach Nähe.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Stelle auf dem Zahlenstrahl antippen, ab Stufe 3 mit Zoom), allein gegen die App",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-groessen-domino",
              "title": "Spiel: Einheiten-Domino",
              "description": "Lege Dominosteine zu einer Kette. Die rechte Hälfte passt zur linken des nächsten Steins, wenn beide gleich viel sind (1,5 kg und 1 500 g). Eine Kette hat eine Größenart. Später schließt sie sich zum Kreis.",
              "coverage": "new",
              "levels": {
                "1": "Kette aus 6 Steinen, ganze Zahlen und Nachbareinheiten, 1 Stein, der fast passt",
                "2": "Kreis aus 8 Steinen, Kommaschreibweise und gemischte Angaben (2 h 30 min), 2 Steine, die fast passen",
                "3": "Kreis aus 10 Steinen, weit entfernte Einheiten und Nullen mitten in der Angabe (4 kg 50 g), 3 Steine, die fast passen"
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
      "id": "kapitel-2",
      "number": "2",
      "title": "Rechnen mit natürlichen Zahlen",
      "sections": [
        {
          "id": "2-1-addieren-und-subtrahieren",
          "number": "2.1",
          "title": "Addieren und Subtrahieren",
          "blocks": [
            {
              "id": "kopf-add-zerlegen",
              "title": "Im Kopf geschickt addieren",
              "description": "Summen im Kopf geschickt berechnen und den eigenen Rechenweg in kleinen Schritten aufschreiben: Zehner und Einer nacheinander, zum vollen Zehner auffüllen oder über eine runde Zahl mit Ausgleich. Jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {
                "1": "zweistellige Summen ohne Zehnerübergang, mindestens ein Zwischenschritt",
                "2": "Summen mit Zehnerübergang, bequemer Weg je nach Zahlen (Einer zu 10 ergänzen, eine Zahl fast rund wie +19 als +20−1, sonst Zehner und Einer), mindestens ein Zwischenschritt",
                "3": "dreistellige Summen mit einer Zahl nahe einer Hunderterzahl (ab 197) und Ausgleich, das Ergebnis darf gleich folgen"
              },
              "typeHint": "Rechenweg aufschreiben (freie Kette)",
              "digital": "gut"
            },
            {
              "id": "kopf-sub-zerlegen",
              "title": "Im Kopf geschickt subtrahieren",
              "description": "Differenzen im Kopf geschickt berechnen und den eigenen Rechenweg in kleinen Schritten aufschreiben: Zehner und Einer nacheinander abziehen oder über eine runde Zahl mit Ausgleich. Jeder richtige Weg zählt. Bei kleinem Abstand ist Ergänzen besser (siehe `kopf-sub-ergaenzen`).",
              "coverage": "new",
              "levels": {
                "1": "zweistellig ohne Zehnerübergang, mindestens ein Zwischenschritt",
                "2": "mit Zehnerübergang und Abstand mindestens 21 (zweite Zahl fast rund oder Zehner und Einer), mindestens ein Zwischenschritt",
                "3": "dreistellige Differenzen mit einer Zahl nahe einer Hunderterzahl (ab 197) und Ausgleich, das Ergebnis darf gleich folgen"
              },
              "typeHint": "Rechenweg aufschreiben (freie Kette)",
              "digital": "gut"
            },
            {
              "id": "kopf-add-sub-kette",
              "title": "Mehrere Zahlen addieren und subtrahieren",
              "description": "Rechenketten mit drei oder mehr Zahlen im Kopf lösen und den eigenen Rechenweg aufschreiben. Jede Reihenfolge ist richtig, auch eine geschickte, solange jede Zeile denselben Wert hat. Dazu das Rechnen mit der Null und mit sich aufhebenden Zahlen.",
              "coverage": "new",
              "levels": {
                "1": "drei Zahlen, nur Addition",
                "2": "gemischt plus/minus",
                "3": "dreistellige Zahlen, Ketten mit Null bzw. sich aufhebenden Zahlen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kopf-fachbegriffe-add-sub",
              "title": "Fachbegriffe der Addition und Subtraktion anwenden",
              "description": "Summand, Summe, Minuend, Subtrahend, Differenz zuordnen und Wortformulierungen (vermehren, vermindern, Differenz bilden …) in Rechnungen übersetzen.",
              "coverage": "new",
              "levels": {
                "1": "Begriffe an einer Beispielrechnung markieren",
                "2": "Textaufgabe („Vermindere … um …“) ausrechnen",
                "3": "Wirkung auf das Ergebnis, wenn Summand/Minuend/Subtrahend verändert wird"
              },
              "typeHint": "Zuordnen / Lücken im Text",
              "digital": "gut"
            },
            {
              "id": "kopf-sub-probe",
              "title": "Subtraktion mit der Additionsprobe prüfen",
              "description": "Ergebnisse von Subtraktionen über die Umkehraufgabe kontrollieren und falsche Ergebnisse korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "zweistellige Differenzen prüfen",
                "2": "dreistellige Differenzen prüfen",
                "3": "fehlerhafte Ergebnisse finden und korrekten Wert eingeben"
              },
              "typeHint": "Richtig/Falsch + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kopf-add-sub-platzhalter",
              "title": "Fehlende Zahlen in Plus- und Minusaufgaben bestimmen",
              "description": "Platzhalter mit Hilfe der Umkehraufgabe ermitteln (auch am Pfeilmodell).",
              "coverage": "new",
              "levels": {
                "1": "fehlender Summand",
                "2": "fehlender Subtrahend bzw. Minuend",
                "3": "dreistellige Zahlen, Minuend gesucht"
              },
              "typeHint": "Zahleingabe (Lücke in Gleichung)",
              "digital": "gut"
            },
            {
              "id": "kopf-sub-ergaenzen",
              "title": "Subtrahieren durch Ergänzen",
              "description": "Differenzen berechnen, indem man vom Subtrahenden in Etappen bis zum Minuenden aufwärts ergänzt. Das Kind wählt die Etappen selbst und schreibt sie als Summe auf, jede Summe mit dem Wert der Aufgabe zählt.",
              "coverage": "new",
              "levels": {},
              "typeHint": "",
              "digital": ""
            },
            {
              "id": "kopf-gleich-halten",
              "title": "Summe und Differenz gleich halten",
              "description": "Bei einer Summe gleicht man gegensinnig aus (eine Zahl mehr, die andere weniger), bei einer Differenz verändert man beide Zahlen gleichsinnig. So entstehen leichte runde Rechnungen mit demselben Ergebnis.",
              "coverage": "new",
              "levels": {},
              "typeHint": "",
              "digital": ""
            },
            {
              "id": "kopf-abziehen-oder-ergaenzen",
              "title": "Abziehen oder ergänzen?",
              "description": "Minus und Plus hängen zusammen: Eine Differenz wird durch Abziehen oder durch Ergänzen berechnet. Geprüft wird nur, was an den Zahlen stimmt (passende Plusaufgabe, Aussage über den Abstand, Rechenwege anderer Kinder, Stufe 3 mit zwei Wegen, einer ergänzt, einer zieht ab); den eigenen Weg schreibt das Kind selbst auf, jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {},
              "typeHint": "",
              "digital": ""
            },
            {
              "id": "kopf-trick-erkennen",
              "title": "Lohnt sich ein Trick?",
              "description": "Erkennen, bei welchen Plus- und Minusaufgaben sich ein Kopfrechentrick lohnt (eine Zahl fast rund oder Zahlen werden zusammen rund) und bei welchen nicht; danach eine Aufgabe mit Trick ausrechnen.",
              "coverage": "new",
              "levels": {},
              "typeHint": "",
              "digital": ""
            },
            {
              "id": "kopf-weg-waehlen",
              "title": "Welche Rechnungen passen zur Aufgabe?",
              "description": "Zu einer Summe oder Differenz stehen mehrere Rechnungen. Das Kind wählt die, die denselben Wert haben wie die Aufgabe (eine oder mehrere). Die richtigen zeigen verschiedene Wege, die falschen typische Fehler wie einen Ausgleich in die falsche Richtung oder eine Ziffer statt ihres Stellenwerts. Danach gibt das Kind den Wert im Kopf ein.",
              "coverage": "new",
              "levels": {},
              "typeHint": "",
              "digital": ""
            },
            {
              "id": "kopf-wege-vergleichen",
              "title": "Rechenwege vergleichen",
              "description": "Zwei oder drei Kinder rechnen dieselbe Aufgabe auf verschiedenen Wegen (Ausgleich über eine runde Zahl, Zehner und Einer einzeln, Ergänzen). Gefragt wird nur, was sich prüfen lässt: warum der Ausgleich am Ende stimmt, wer sich in welchem Schritt verrechnet hat und welche Wege denselben Wert haben wie die Aufgabe.",
              "coverage": "new",
              "levels": {
                "1": "bis zur nächsten Hunderterzahl",
                "2": "dreistellige Zahlen",
                "3": "vierstellige Zahlen über Tausenderzahlen hinweg"
              },
              "typeHint": "Lücken im Text (Etappen) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kopf-add-sub-sachaufgaben",
              "title": "Sachaufgaben und Zahlenrätsel zu Plus und Minus lösen",
              "description": "passende Rechenart erkennen, Tordifferenz, Zu-/Abgänge, Wachstum aus Tabellen, Zahlenrätsel („Ich denke mir eine Zahl …“).",
              "coverage": "new",
              "levels": {
                "1": "ein Rechenschritt",
                "2": "zwei Schritte oder Tabelle auswerten",
                "3": "rückwärts rechnen (Anfangswert gesucht)"
              },
              "typeHint": "Auswahl (Rechenart) + Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-2-multiplizieren-und-dividieren",
          "number": "2.2",
          "title": "Multiplizieren und Dividieren",
          "blocks": [
            {
              "id": "kopf-mult-wiederholte-addition",
              "title": "Summen gleicher Summanden als Produkt schreiben",
              "description": "wiederholte Addition in eine Multiplikation übersetzen und berechnen.",
              "coverage": "new",
              "levels": {
                "1": "kleine Summanden",
                "2": "zweistellige Summanden",
                "3": "Produkt zurück in Summe übersetzen und Anzahl bestimmen"
              },
              "typeHint": "Lücken (Faktoren) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kopf-mult-zerlegen",
              "title": "Im Kopf geschickt multiplizieren",
              "description": "Malaufgaben im Kopf geschickt berechnen und den eigenen Rechenweg in kleinen Schritten aufschreiben: einen Faktor in Zehner und Einer zerlegen oder mit einer runden Zahl rechnen und ausgleichen. Jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {
                "1": "einstellig mal zweistellig",
                "2": "Faktoren nahe Zehnerzahlen (19, 38, 198)",
                "3": "Ziffer so austauschen, dass eine einfachere Rechnung entsteht"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kopf-div-zerlegen",
              "title": "Im Kopf geschickt dividieren",
              "description": "Geteiltaufgaben im Kopf geschickt berechnen und den eigenen Rechenweg in kleinen Schritten aufschreiben: den Dividenden in eine Summe oder Differenz gut teilbarer Zahlen zerlegen. Jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {
                "1": "zweistelliger Dividend, einstelliger Divisor",
                "2": "dreistelliger Dividend",
                "3": "zweistelliger Divisor"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kopf-fachbegriffe-mult-div",
              "title": "Fachbegriffe der Multiplikation und Division anwenden",
              "description": "Faktor, Produkt, Dividend, Divisor, Quotient zuordnen und Aufgaben mit vorgegebenen Rollen bilden.",
              "coverage": "new",
              "levels": {
                "1": "Begriffe an einer Rechnung markieren",
                "2": "aus Kärtchenzahlen Aufgabe mit vorgegebenem Divisor/Produkt bilden",
                "3": "Aufgabe mit drei Faktoren und vorgegebenem Produkt"
              },
              "typeHint": "Zuordnen / Auswahl",
              "digital": "gut"
            },
            {
              "id": "kopf-div-probe",
              "title": "Division mit der Multiplikationsprobe prüfen",
              "description": "Quotienten über die Umkehraufgabe kontrollieren und falsche Ergebnisse korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Einmaleins-Divisionen",
                "2": "dreistelliger Dividend",
                "3": "fehlerhafte Ergebnisse berichtigen"
              },
              "typeHint": "Richtig/Falsch + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kopf-null-mult-div",
              "title": "Mit der Null multiplizieren und dividieren",
              "description": "erkennen, dass ein Produkt mit Faktor 0 null ist, 0 geteilt durch eine Zahl null ergibt und die Division durch 0 nicht möglich ist.",
              "coverage": "new",
              "levels": {
                "1": "einzelne Aufgaben mit 0",
                "2": "lösbare und unlösbare Aufgaben gemischt",
                "3": "Aussagen („Man darf durch 0 teilen“) als immer/manchmal/nie beurteilen"
              },
              "typeHint": "Zahleingabe mit Option „nicht lösbar“ / Richtig-Falsch",
              "digital": "gut"
            },
            {
              "id": "kopf-mult-div-platzhalter",
              "title": "Fehlende Zahlen in Mal- und Geteiltaufgaben bestimmen",
              "description": "Platzhalter über die Umkehraufgabe ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "fehlender Faktor im Einmaleins",
                "2": "fehlender Divisor oder Dividend",
                "3": "Zehnerzahlen und Stolperfälle (Reihenfolge bei der Division)"
              },
              "typeHint": "Zahleingabe (Lücke in Gleichung)",
              "digital": "gut"
            },
            {
              "id": "kopf-mult-div-veraenderung",
              "title": "Veränderung von Produkt und Quotient vorhersagen",
              "description": "Wirkung von Verdoppeln/Halbieren eines Faktors, des Dividenden oder Divisors auf das Ergebnis bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Faktor verdoppelt",
                "2": "beide Faktoren verändert",
                "3": "Dividend und Divisor gleichzeitig verändert"
              },
              "typeHint": "Auswahl (verdoppelt/halbiert/vervierfacht/gleich)",
              "digital": "gut"
            },
            {
              "id": "kopf-mult-div-sachaufgaben",
              "title": "Sachaufgaben zu Mal und Geteilt lösen",
              "description": "Preise, Verpackungseinheiten, Kosten pro Minute, Bahnen beim Schwimmtraining.",
              "coverage": "new",
              "levels": {
                "1": "ein Rechenschritt",
                "2": "Rechenart selbst wählen",
                "3": "mehrschrittig mit Einheitenwechsel (Sekunden in Minuten)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-3-rechnen-mit-allen-grundrechenarten",
          "number": "2.3",
          "title": "Rechnen mit allen Grundrechenarten",
          "blocks": [
            {
              "id": "rechenausdruck-klammern",
              "title": "Ausdrücke mit Klammern berechnen",
              "description": "Ausdrücke mit Klammern berechnen und den eigenen Rechenweg Zeile für Zeile aufschreiben: zuerst die Klammern, dann den Rest. Jede Zeile muss denselben Wert haben.",
              "coverage": "new",
              "levels": {
                "1": "eine Klammer",
                "2": "zwei Klammern",
                "3": "Klammern mit Punktrechnung kombiniert"
              },
              "typeHint": "Rechenweg aufschreiben (freie Kette)",
              "digital": "gut"
            },
            {
              "id": "rechenausdruck-punkt-vor-strich",
              "title": "Punkt- vor Strichrechnung anwenden",
              "description": "Ausdrücke ohne Klammern mit Mal/Geteilt und Plus/Minus berechnen und den eigenen Rechenweg Zeile für Zeile aufschreiben. Wer von links nach rechts rechnet, bekommt einen anderen Wert.",
              "coverage": "new",
              "levels": {
                "1": "ein Punkt- und ein Strichoperator",
                "2": "zwei Punktrechnungen",
                "3": "lange Ketten mit allen vier Rechenarten"
              },
              "typeHint": "Rechenweg aufschreiben (freie Kette)",
              "digital": "gut"
            },
            {
              "id": "rechenausdruck-vorrangregeln-vergleich",
              "title": "Ausdrücke mit und ohne Klammern vergleichen",
              "description": "Ergebnisse berechnen, gegenüberstellen und erkennen, wann Klammern das Ergebnis ändern bzw. weggelassen werden dürfen.",
              "coverage": "new",
              "levels": {
                "1": "Paar mit/ohne Klammer berechnen",
                "2": "überflüssige Klammern erkennen",
                "3": "Fehler in fremden Rechnungen finden (Stolperstelle)"
              },
              "typeHint": "Zahleingabe + Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "rechenausdruck-rechenbaum-ausfuellen",
              "title": "Rechenbäume ausfüllen",
              "description": "fehlende Zahlen in einem vorgegebenen Rechenbaum ergänzen und den passenden Ausdruck auswählen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Rechenschritte",
                "2": "drei Rechenschritte",
                "3": "Zahlen in unteren Ebenen rückwärts erschließen"
              },
              "typeHint": "Rechenbaum ausfüllen",
              "digital": "gut"
            },
            {
              "id": "rechenausdruck-rechenbaum-erstellen",
              "title": "Rechenausdrücke als Rechenbaum darstellen",
              "description": "zu einem Ausdruck die Struktur des Rechenbaums aufbauen und auswerten.",
              "coverage": "new",
              "levels": {
                "1": "zwei Operationen",
                "2": "mit Klammer",
                "3": "drei bis vier Operationen"
              },
              "typeHint": "Rechenbaum ausfüllen (Knoten per Drag & Drop)",
              "digital": "eingeschränkt (freies Zeichnen des Baums ersetzt durch vorgegebene Baumformen zur Auswahl)"
            },
            {
              "id": "rechenausdruck-klammern-setzen",
              "title": "Klammern setzen, damit das Ergebnis stimmt",
              "description": "in Ausdrücken Klammern so platzieren, dass ein vorgegebener Wert herauskommt; ggf. Zeichen vertauschen.",
              "coverage": "new",
              "levels": {
                "1": "eine Klammer, zwei Möglichkeiten",
                "2": "mehrere Zielwerte zur Wahl",
                "3": "vier Zahlen, Rechenzeichen und Klammern frei wählen"
              },
              "typeHint": "Auswahl (Klammerposition)",
              "digital": "gut"
            },
            {
              "id": "rechenausdruck-text-in-term",
              "title": "Wortformulierungen in Rechenausdrücke übersetzen",
              "description": "Texte wie „Dividiere die Summe aus … durch …“ als Ausdruck aufschreiben und berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Summe/Produkt zweier Zahlen",
                "2": "Summe durch Zahl, Quotient von Zahl subtrahiert",
                "3": "Differenz mal Summe, Rechenbaum dazu"
              },
              "typeHint": "Zuordnen (Text ↔ Ausdruck) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rechenausdruck-eckige-klammern",
              "title": "Verschachtelte Klammern berechnen",
              "description": "Ausdrücke mit runden und eckigen Klammern von innen nach außen berechnen und den eigenen Rechenweg Zeile für Zeile aufschreiben (in den Zeilen mit runden Klammern).",
              "coverage": "new",
              "levels": {
                "1": "eine innere Klammer",
                "2": "innere Klammer mit Punktrechnung",
                "3": "mehrere Stufen mit allen Rechenarten"
              },
              "typeHint": "Rechenweg aufschreiben (freie Kette)",
              "digital": "gut"
            },
            {
              "id": "rechenausdruck-sachaufgaben",
              "title": "Sachaufgaben mit einem Rechenausdruck lösen",
              "description": "zu Einkauf/Wechselgeld, Zimmer und Betten oder Klassenkasse den passenden Gesamtausdruck auswählen und dann den eigenen Rechenweg Zeile für Zeile aufschreiben.",
              "coverage": "new",
              "levels": {
                "1": "Wechselgeld",
                "2": "Punkt- und Strichrechnung kombiniert",
                "3": "mehrschrittig: Einkauf in Cent (Wechselgeld) oder Klassenkasse (Rest geteilt durch die Zahl der Kinder), eine Frage"
              },
              "typeHint": "Auswahl (passender Ausdruck) + Rechenweg aufschreiben (freie Kette)",
              "digital": "gut"
            },
            {
              "id": "rechenausdruck-zahlenraetsel",
              "title": "Zahlenrätsel mit Summe, Differenz, Produkt und Quotient lösen",
              "description": "gesuchte Zahl aus einer verbal beschriebenen Rechnung bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Fachbegriff, ein Schritt",
                "2": "zwei Fachbegriffe verknüpft",
                "3": "gesuchter Divisor aus Summen und Hälften"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-4-rechengesetze-der-addition-und-multiplikation",
          "number": "2.4",
          "title": "Rechengesetze der Addition und Multiplikation",
          "blocks": [
            {
              "id": "rechengesetz-benennen",
              "title": "Kommutativ- und Assoziativgesetz erkennen",
              "description": "angewendetes Gesetz (Vertauschen/Verbinden) an Umformungen benennen.",
              "coverage": "new",
              "levels": {
                "1": "Beispiel mit Zahlen einem Gesetz zuordnen",
                "2": "allgemeine Form mit Platzhaltern zuordnen",
                "3": "Umformungsketten mit beiden Gesetzen analysieren"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            },
            {
              "id": "rechengesetz-add-vorteilhaft",
              "title": "Summen vorteilhaft berechnen",
              "description": "Summanden vertauschen und zu runden Zwischensummen zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "drei Summanden, ein passendes Paar",
                "2": "fünf Summanden",
                "3": "Sachaufgabe (Preise addieren) vorteilhaft rechnen"
              },
              "typeHint": "Zahleingabe (optional Paare markieren)",
              "digital": "gut"
            },
            {
              "id": "rechengesetz-mult-vorteilhaft",
              "title": "Produkte vorteilhaft berechnen",
              "description": "Faktoren so vertauschen und klammern, dass 10, 100 oder 1000 entsteht (z. B. 25·4, 125·8).",
              "coverage": "new",
              "levels": {
                "1": "drei Faktoren mit 2·5",
                "2": "25·4 oder 125·8 versteckt",
                "3": "vier Faktoren"
              },
              "typeHint": "Zahleingabe (optional Paare markieren)",
              "digital": "gut"
            },
            {
              "id": "rechengesetz-faktor-zerlegen",
              "title": "Einen Faktor geschickt zerlegen",
              "description": "einen Faktor als Produkt schreiben, um ein bequemes Teilprodukt zu erhalten, und den eigenen Rechenweg Zeile für Zeile aufschreiben. Jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {
                "1": "18·50 über 9·2·50",
                "2": "24·25",
                "3": "375·8"
              },
              "typeHint": "Lücken (Zerlegung) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rechengesetz-stufenzahlen-mult",
              "title": "Mit Stufenzahlen multiplizieren",
              "description": "Zahlen mit Endnullen als Produkt mit 10, 100, 1000 schreiben und dann multiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "einstellig mal Hunderterzahl",
                "2": "Zehnerzahl mal Zehnerzahl",
                "3": "Hunderterzahl mal Hunderterzahl"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rechengesetz-gueltigkeit-pruefen",
              "title": "Prüfen, ob Rechengesetze gelten",
              "description": "an Beispielen erkennen, dass Vertauschen und Umklammern bei Subtraktion und Division nicht erlaubt ist.",
              "coverage": "new",
              "levels": {
                "1": "Plus/Mal-Paare vergleichen",
                "2": "Minus/Geteilt-Paare vergleichen",
                "3": "allgemeine Aussagen beurteilen"
              },
              "typeHint": "Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "rechengesetz-gauss-summe",
              "title": "Summen aufeinanderfolgender Zahlen geschickt berechnen",
              "description": "Zahlen von 1 bis n durch Paarbildung addieren (Ausblick).",
              "coverage": "new",
              "levels": {
                "1": "1 bis 10",
                "2": "1 bis 20",
                "3": "1 bis 200"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-5-distributivgesetz",
          "number": "2.5",
          "title": "Distributivgesetz",
          "blocks": [
            {
              "id": "distributiv-ausmultiplizieren",
              "title": "Klammern ausmultiplizieren",
              "description": "Produkte der Form Zahl·(Summe) bzw. (Differenz)·Zahl auflösen und berechnen, auch mit drei Zahlen in der Klammer. Das Kind schreibt den Rechenweg Zeile für Zeile selbst auf, jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {
                "1": "Summe in der Klammer",
                "2": "Differenz in der Klammer, Faktor rechts",
                "3": "drei Zahlen in der Klammer"
              },
              "typeHint": "Lücken im Term + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "distributiv-kopfrechnen",
              "title": "Mit dem Distributivgesetz im Kopf multiplizieren",
              "description": "einen Faktor in eine Summe oder Differenz runder Zahlen zerlegen (z. B. 39 = 40−1) und ausmultiplizieren. Stufe 1 und 2: eigener Rechenweg Zeile für Zeile, jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {
                "1": "einstellig mal zweistellig",
                "2": "Faktor knapp unter Zehnerzahl",
                "3": "dreistellige Faktoren wie 199 oder 597; Rechentrick für Zahlen zwischen 10 und 20 begründen"
              },
              "typeHint": "Lücken (Zerlegung) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "distributiv-ausklammern",
              "title": "Gemeinsamen Faktor ausklammern",
              "description": "bei Summen/Differenzen von Produkten den gemeinsamen Faktor erkennen und herausziehen. Das Kind schreibt den Rechenweg Zeile für Zeile selbst auf, jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {
                "1": "gemeinsamer Faktor vorne",
                "2": "gemeinsamer Faktor an wechselnder Stelle",
                "3": "drei Produkte, Sachaufgabe (Stundenlohn)"
              },
              "typeHint": "Lücken im Term + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "distributiv-stufenzahl-ausklammern",
              "title": "Große Zahlen durch Ausklammern einer Stufenzahl addieren und subtrahieren",
              "description": "100 oder 1000 ausklammern und mit den kleinen Zahlen rechnen.",
              "coverage": "new",
              "levels": {
                "1": "Tausenderzahlen addieren",
                "2": "Hunderterzahlen subtrahieren",
                "3": "unterschiedlich viele Endnullen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "distributiv-vorteilhaft-entscheiden",
              "title": "Entscheiden, ob das Distributivgesetz hilft",
              "description": "Rechenwege vergleichen und den vorteilhafteren (ausmultiplizieren, ausklammern oder direkt) wählen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Wege vorgegeben",
                "2": "Weg selbst wählen",
                "3": "gemischte Aufgaben mit und ohne Nutzen"
              },
              "typeHint": "Auswahl (Rechenweg) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "distributiv-gleichwertige-terme",
              "title": "Gleichwertige Ausdrücke erkennen",
              "description": "ohne zu rechnen entscheiden, welche Ausdrücke denselben Wert haben wie ein gegebenes Produkt mit Klammer.",
              "coverage": "new",
              "levels": {
                "1": "zwei Kandidaten",
                "2": "mehrere Kandidaten mit vertauschten Faktoren",
                "3": "Fallen mit fehlender Klammer"
              },
              "typeHint": "Multiple Choice",
              "digital": "gut"
            },
            {
              "id": "distributiv-division",
              "title": "Distributivgesetz bei der Division anwenden",
              "description": "Summen/Differenzen durch eine Zahl teilen bzw. Quotienten mit gleichem Divisor zusammenfassen und erkennen, wann es nicht gilt. Rechenweg Zeile für Zeile, jeder richtige Weg zählt.",
              "coverage": "new",
              "levels": {
                "1": "(Summe) : Zahl aufteilen",
                "2": "Quotienten zusammenfassen",
                "3": "Zahl : (Summe) als Stolperfalle erkennen; Sachaufgabe (Bretter)"
              },
              "typeHint": "Zahleingabe + Richtig/Falsch",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-6-schriftlich-addieren",
          "number": "2.6",
          "title": "Schriftlich addieren",
          "blocks": [
            {
              "id": "ueberschlag-addition",
              "title": "Summen überschlagen",
              "description": "Summanden sinnvoll runden und ein ungefähres Ergebnis im Kopf bilden.",
              "coverage": "new",
              "levels": {
                "1": "zwei Summanden auf Hunderter",
                "2": "drei Summanden",
                "3": "günstig auf- und abrunden, um nah am exakten Wert zu bleiben"
              },
              "typeHint": "Zahleingabe (gerundete Summanden + Überschlagsergebnis)",
              "digital": "gut"
            },
            {
              "id": "ueberschlag-add-pruefen",
              "title": "Ergebnisse per Überschlag zuordnen und prüfen",
              "description": "passende Ergebnisse zuordnen und falsche Summen ohne exakte Rechnung erkennen (auch über die Endziffer).",
              "coverage": "new",
              "levels": {
                "1": "klar unterschiedliche Größenordnungen",
                "2": "ähnliche Kandidaten",
                "3": "Fehler nur an der Einerziffer erkennbar"
              },
              "typeHint": "Zuordnen / Richtig-Falsch",
              "digital": "gut"
            },
            {
              "id": "schriftl-add-zwei",
              "title": "Zwei Zahlen schriftlich addieren",
              "description": "stellengerecht untereinander schreiben und mit Übertrag addieren.",
              "coverage": "new",
              "levels": {
                "1": "dreistellig ohne Übertrag",
                "2": "vierstellig mit Übertrag",
                "3": "unterschiedlich lange Zahlen bis sechsstellig"
              },
              "typeHint": "schriftliches Rechenschema (Ziffernfelder mit Übertragszeile)",
              "digital": "gut"
            },
            {
              "id": "schriftl-add-mehrere",
              "title": "Mehrere Zahlen schriftlich addieren",
              "description": "drei bis sechs Summanden mit mehrstelligen Überträgen addieren.",
              "coverage": "new",
              "levels": {
                "1": "drei Summanden",
                "2": "vier bis fünf Summanden, Übertrag größer 1",
                "3": "sechs Summanden, sechsstellige Zahlen"
              },
              "typeHint": "schriftliches Rechenschema (Ziffernfelder)",
              "digital": "gut"
            },
            {
              "id": "schriftl-add-fehler",
              "title": "Fehler in schriftlichen Additionen finden",
              "description": "typische Fehler (falsches Untereinanderschreiben, vergessener Übertrag) erkennen und korrekt rechnen.",
              "coverage": "new",
              "levels": {
                "1": "vergessener Übertrag",
                "2": "nicht stellengerecht untereinander",
                "3": "mehrere Fehler in einer Rechnung"
              },
              "typeHint": "Fehler finden (Stolperstelle) + Rechenschema",
              "digital": "gut"
            },
            {
              "id": "schriftl-add-ziffern-luecken",
              "title": "Fehlende Ziffern in schriftlichen Additionen ergänzen",
              "description": "Ziffern in Summanden oder Ergebnis so einsetzen, dass die Rechnung stimmt.",
              "coverage": "new",
              "levels": {
                "1": "Lücke im Ergebnis",
                "2": "Lücke im Summanden",
                "3": "Symbolrätsel (gleiche Zeichen = gleiche Ziffer)"
              },
              "typeHint": "schriftliches Rechenschema (Lückenziffern)",
              "digital": "gut"
            },
            {
              "id": "ueberschlag-einkauf-geld",
              "title": "Einkaufsbeträge überschlagen: Reicht das Geld?",
              "description": "Preise in Euro und Cent runden, überschlagen und entscheiden, ob ein Betrag genügt.",
              "coverage": "new",
              "levels": {
                "1": "glatte Eurobeträge",
                "2": "Beträge mit Cent",
                "3": "Überschlagsvarianten vergleichen, knapp an der Grenze"
              },
              "typeHint": "Auswahl (ja/nein) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "schriftl-add-sachaufgaben",
              "title": "Sachaufgaben durch schriftliches Addieren lösen",
              "description": "Reiseetappen, Zuschauerzahlen u. Ä. aufsummieren.",
              "coverage": "new",
              "levels": {
                "1": "drei Werte",
                "2": "vier Werte, erst Überschlag",
                "3": "Tabelle mit fünfstelligen Werten"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-7-schriftlich-subtrahieren",
          "number": "2.7",
          "title": "Schriftlich subtrahieren",
          "blocks": [
            {
              "id": "ueberschlag-subtraktion",
              "title": "Differenzen überschlagen",
              "description": "Minuend und Subtrahend runden und das ungefähre Ergebnis bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "dreistellig",
                "2": "vierstellig",
                "3": "mehrere Subtrahenden, fünfstellige Zahlen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "schriftl-sub-einfach",
              "title": "Eine Zahl schriftlich subtrahieren",
              "description": "stellengerecht mit dem eigenen Verfahren subtrahieren (Abziehen mit Entbündeln oder Ergänzen).",
              "coverage": "new",
              "levels": {
                "1": "dreistellig ohne Übertrag",
                "2": "vierstellig mit Übertrag",
                "3": "sechsstellig, Nullen im Minuenden"
              },
              "typeHint": "schriftliches Rechenschema (Ziffernfelder; beim Entbündeln Durchstreichen und Notizzeilen, beim Ergänzen Übertragszeile)",
              "digital": "gut"
            },
            {
              "id": "schriftl-sub-mehrere",
              "title": "Mehrere Zahlen schriftlich subtrahieren",
              "description": "erst die Subtrahenden schriftlich addieren und die Summe abziehen (beim Ergänzen auch in einem Schema) oder über die Summe der Ausgaben abziehen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Subtrahenden",
                "2": "drei Subtrahenden",
                "3": "vier bis fünf Subtrahenden mit großen Überträgen, beide Rechenwege vergleichen"
              },
              "typeHint": "schriftliches Rechenschema (Ziffernfelder)",
              "digital": "gut"
            },
            {
              "id": "schriftl-sub-probe",
              "title": "Schriftliche Subtraktion durch Addition kontrollieren",
              "description": "Ergebnis und Subtrahend zur Probe addieren und mit dem Minuenden vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "vorgegebenes richtiges Ergebnis prüfen",
                "2": "fehlerhaftes Ergebnis entlarven",
                "3": "fünf- bis sechsstellige Zahlen"
              },
              "typeHint": "Rechenschema + Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "schriftl-sub-fehler",
              "title": "Fehler in schriftlichen Subtraktionen finden",
              "description": "typische Fehler (Stellenübergang vergessen, kleinere von größerer Ziffer abgezogen) im gewählten Verfahren erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "ein Übertragsfehler",
                "2": "Stellenverschiebung",
                "3": "mehrere Fehler"
              },
              "typeHint": "Fehler finden (Stolperstelle) + Rechenschema",
              "digital": "gut"
            },
            {
              "id": "schriftl-sub-ziffern-luecken",
              "title": "Fehlende Ziffern in schriftlichen Subtraktionen ergänzen",
              "description": "Lückenziffern in Minuend, Subtrahend oder Differenz bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Lücke in der Differenz",
                "2": "Lücke im Subtrahenden",
                "3": "mehrere Lücken, sechsstellig"
              },
              "typeHint": "schriftliches Rechenschema (Lückenziffern)",
              "digital": "gut"
            },
            {
              "id": "schriftl-sub-umkehraufgabe",
              "title": "Gesuchte Zahlen über die Umkehraufgabe ermitteln",
              "description": "fehlenden Minuenden oder Subtrahenden bei großen Zahlen schriftlich bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Subtrahend gesucht (dreistellig)",
                "2": "fehlender Summand (fünfstellig)",
                "3": "Minuend gesucht (sechsstellig)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "schriftl-sub-sachaufgaben",
              "title": "Sachaufgaben durch schriftliches Subtrahieren lösen",
              "description": "freie Plätze, Restgeld, Höhenmeter aus einem Streckenprofil.",
              "coverage": "new",
              "levels": {
                "1": "eine Subtraktion",
                "2": "Restgeld nach mehreren Ausgaben",
                "3": "Höhenmeter bergauf/bergab aus Profil zusammenrechnen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-8-schriftlich-multiplizieren",
          "number": "2.8",
          "title": "Schriftlich multiplizieren",
          "blocks": [
            {
              "id": "ueberschlag-multiplikation",
              "title": "Produkte überschlagen",
              "description": "beide Faktoren runden und das ungefähre Produkt bestimmen; ab Stufe 2 wählt das Kind die Rundung selbst, jeder passende Überschlag zählt; Güte verschiedener Überschläge vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "ein Faktor einstellig",
                "2": "beide Faktoren mehrstellig",
                "3": "aus mehreren Überschlägen den besten auswählen"
              },
              "typeHint": "Zahleingabe / Auswahl (bester Überschlag)",
              "digital": "gut"
            },
            {
              "id": "ueberschlag-mult-pruefen",
              "title": "Falsche Produkte per Überschlag erkennen",
              "description": "Ergebnisse auf Plausibilität prüfen (Größenordnung, Endziffer).",
              "coverage": "new",
              "levels": {
                "1": "Größenordnung deutlich falsch",
                "2": "Stelle zu viel/zu wenig",
                "3": "nur Endziffer falsch"
              },
              "typeHint": "Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "schriftl-mult-einstellig",
              "title": "Mit einstelligem Faktor schriftlich multiplizieren",
              "description": "jede Stelle mit dem einstelligen Faktor multiplizieren und Überträge weitergeben.",
              "coverage": "new",
              "levels": {
                "1": "dreistellig ohne großen Übertrag",
                "2": "dreistellig mit Übertrag",
                "3": "vierstellig"
              },
              "typeHint": "schriftliches Rechenschema (Ziffernfelder mit Übertrag)",
              "digital": "gut"
            },
            {
              "id": "schriftl-mult-mehrstellig",
              "title": "Mit mehrstelligem Faktor schriftlich multiplizieren",
              "description": "Teilprodukte stellengerecht untereinander schreiben und addieren (oder im Gitter Ziffer mal Ziffer und die Diagonalen addieren); sinnvolle Reihenfolge der Faktoren wählen.",
              "coverage": "new",
              "levels": {
                "1": "zweistellig mal zweistellig",
                "2": "dreistellig mal zweistellig",
                "3": "dreistellig mal vierstellig, Faktoren vorher vertauschen"
              },
              "typeHint": "schriftliches Rechenschema (Teilproduktzeilen oder Gitter)",
              "digital": "gut"
            },
            {
              "id": "schriftl-mult-nullen",
              "title": "Mit Nullen in den Faktoren schriftlich multiplizieren",
              "description": "Endnullen abspalten und Nullen im Inneren eines Faktors richtig berücksichtigen; Stufe 1 und 2: eigenen Rechenweg zeilenweise aufschreiben.",
              "coverage": "new",
              "levels": {
                "1": "Endnullen an einem Faktor",
                "2": "Endnullen an beiden Faktoren",
                "3": "Nullen innerhalb eines Faktors (z. B. 1001, 5030)"
              },
              "typeHint": "schriftliches Rechenschema",
              "digital": "gut"
            },
            {
              "id": "schriftl-mult-ableiten",
              "title": "Produkte aus bekannten Produkten ableiten",
              "description": "durch Verzehnfachen, Halbieren oder Vertauschen ohne neue Rechnung das Ergebnis bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "einen Faktor verzehnfacht",
                "2": "beide Faktoren verändert",
                "3": "Faktor verdoppelt und anderer um Nullen verändert"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "schriftl-mult-fehler",
              "title": "Fehler in schriftlichen Multiplikationen finden",
              "description": "falsch eingerückte Teilprodukte, vergessene Überträge oder Nullen erkennen und korrigieren (im Gitter: Zehner und Einer vertauscht, Diagonalübertrag vergessen).",
              "coverage": "new",
              "levels": {
                "1": "vergessener Übertrag",
                "2": "Teilprodukt falsch eingerückt",
                "3": "Nullfehler"
              },
              "typeHint": "Fehler finden (Stolperstelle) + Rechenschema",
              "digital": "gut"
            },
            {
              "id": "schriftl-mult-ziffern-luecken",
              "title": "Fehlende Ziffern in schriftlichen Multiplikationen ergänzen",
              "description": "Lückenziffern in Faktoren, Teilprodukten und Ergebnis bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Lücke im Ergebnis",
                "2": "Lücke im Teilprodukt",
                "3": "Lücken in Faktor und Ergebnis zugleich"
              },
              "typeHint": "schriftliches Rechenschema (Lückenziffern)",
              "digital": "gut"
            },
            {
              "id": "schriftl-mult-mauer",
              "title": "Multiplikationsmauern ergänzen",
              "description": "fehlende Steine berechnen, wobei jeder Stein das Produkt der beiden darunterliegenden ist.",
              "coverage": "new",
              "levels": {
                "1": "dreistöckig, nur oben fehlend",
                "2": "mittlere Steine fehlen (Division nötig)",
                "3": "Wirkung von Verdoppeln der Basis auf die Spitze"
              },
              "typeHint": "Lücken (Mauerfelder)",
              "digital": "gut"
            },
            {
              "id": "schriftl-mult-sachaufgaben",
              "title": "Sachaufgaben durch schriftliches Multiplizieren lösen",
              "description": "Sitzplätze, Schallweg, Teilnahmegebühren.",
              "coverage": "new",
              "levels": {
                "1": "ein Produkt",
                "2": "Einheitenwechsel (Minute in Sekunden)",
                "3": "zwei Einnahmen per Überschlag und exakt vergleichen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "streifzug-vedische-mathematik",
          "number": "",
          "title": "Streifzug: Vedische Mathematik",
          "blocks": [
            {
              "id": "vedisch-mal-5",
              "title": "Mit 5 multiplizieren über das halbe Zehnfache",
              "description": "eine Zahl verzehnfachen und dann halbieren; ab Stufe 2 schreibt das Kind den Rechenweg selbst auf.",
              "coverage": "new",
              "levels": {
                "1": "gerade zweistellige Zahlen",
                "2": "ungerade Zahlen",
                "3": "dreistellige Zahlen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "vedisch-kreuzmultiplikation",
              "title": "Zweistellige Zahlen über Kreuz multiplizieren",
              "description": "Zehner·Zehner, Kreuzprodukte und Einer·Einer spaltenweise mit Übertrag bilden.",
              "coverage": "new",
              "levels": {
                "1": "kleine Ziffern ohne Übertrag",
                "2": "mit Übertrag",
                "3": "große Ziffern (z. B. 97·49)"
              },
              "typeHint": "schriftliches Rechenschema (drei Spalten mit Übertrag)",
              "digital": "gut"
            },
            {
              "id": "vedisch-mal-11",
              "title": "Mit 11 blitzschnell multiplizieren",
              "description": "Ziffernsumme in die Mitte schreiben, ggf. mit Übertrag.",
              "coverage": "new",
              "levels": {
                "1": "Ziffernsumme unter 10",
                "2": "Ziffernsumme ab 10",
                "3": "dreistellige Zahlen mal 11"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "2-9-schriftlich-dividieren",
          "number": "2.9",
          "title": "Schriftlich dividieren",
          "blocks": [
            {
              "id": "ueberschlag-division",
              "title": "Quotienten überschlagen",
              "description": "Dividend und Divisor so verändern, dass eine im Kopf lösbare, aufgehende Division entsteht; Überschläge vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "einstelliger Divisor",
                "2": "zweistelliger Divisor",
                "3": "dreistelliger Divisor, besten von mehreren Überschlägen wählen"
              },
              "typeHint": "Zahleingabe / Auswahl (bester Überschlag)",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-einstellig",
              "title": "Durch eine einstellige Zahl schriftlich dividieren",
              "description": "Stelle für Stelle teilen, Rest notieren und nächste Ziffer herunterziehen.",
              "coverage": "new",
              "levels": {
                "1": "dreistellig, jede Stelle teilbar",
                "2": "erste Stelle kleiner als Divisor",
                "3": "fünfstelliger Dividend"
              },
              "typeHint": "schriftliches Rechenschema (Divisionsschema mit Ziffernfeldern, ausführlich oder Kurzform)",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-mehrstellig",
              "title": "Durch eine mehrstellige Zahl schriftlich dividieren",
              "description": "Teilquotienten mit zweistelligem bzw. dreistelligem Divisor ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "Divisor 11–19",
                "2": "Divisor 20–70",
                "3": "dreistelliger Divisor"
              },
              "typeHint": "schriftliches Rechenschema (Divisionsschema)",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-rest",
              "title": "Schriftlich dividieren mit Rest",
              "description": "Quotient und Rest bestimmen und im Format „… Rest …“ angeben; Zusammenhang Dividend = Quotient·Divisor + Rest nutzen.",
              "coverage": "new",
              "levels": {
                "1": "einstelliger Divisor",
                "2": "zweistelliger Divisor",
                "3": "größtmöglichen Faktor und Rest in Gleichungen der Form Zahl = □·Divisor + Rest bestimmen"
              },
              "typeHint": "Zahleingabe (Quotient + Rest)",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-probe",
              "title": "Division durch Multiplikation überprüfen",
              "description": "Ergebnis mal Divisor (plus Rest) rechnen und mit dem Dividenden vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "ohne Rest",
                "2": "mit Rest",
                "3": "fehlerhafte Ergebnisse finden und berichtigen"
              },
              "typeHint": "Richtig/Falsch + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-nullen",
              "title": "Mit Nullen schriftlich dividieren",
              "description": "gleich viele Endnullen streichen und Nullen im Quotienten nicht vergessen.",
              "coverage": "new",
              "levels": {
                "1": "Endnullen in Dividend und Divisor streichen, mindestens ein Zwischenschritt",
                "2": "Null in der Mitte des Quotienten (Rechenschema)",
                "3": "Endnullen streichen und Null in der Mitte des Quotienten, das Ergebnis darf gleich folgen"
              },
              "typeHint": "Rechenweg aufschreiben (freie Kette) und Rechenschema",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-fehler",
              "title": "Fehler in schriftlichen Divisionen finden",
              "description": "typische Fehler (Null im Quotienten vergessen, Rest zu groß) erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Ergebnis per Überschlag offensichtlich falsch",
                "2": "fehlende Null im Quotienten",
                "3": "mehrere Fehler"
              },
              "typeHint": "Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-zahlenraetsel",
              "title": "Zahlenrätsel mit Vielfachen lösen",
              "description": "gesuchte Zahl aus Angaben wie „das Zwölffache ist …“ durch Dividieren ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "ein Vielfaches gegeben",
                "2": "zweistelliges Vielfaches",
                "3": "erst subtrahieren, dann dividieren"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-rest-deuten",
              "title": "Den Rest in Sachaufgaben richtig deuten",
              "description": "entscheiden, ob bei einem Rest auf- oder abgerundet werden muss (Boote, Busse, ganze Wochen).",
              "coverage": "new",
              "levels": {
                "1": "ganze Wochen im Jahr",
                "2": "benötigte Fahrzeuge",
                "3": "mehrschrittig mit Zusatzpersonen"
              },
              "typeHint": "Auswahl (aufrunden/abrunden) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "schriftl-div-sachaufgaben",
              "title": "Sachaufgaben durch schriftliches Dividieren lösen",
              "description": "Gewinnverteilung, Besucherzahl aus Einnahmen, Puzzlereihen, Futtermengen (mit Umrechnung kg in g).",
              "coverage": "new",
              "levels": {
                "1": "eine Division",
                "2": "zwei Schritte",
                "3": "Größen umrechnen oder passenden Divisor in einem Intervall suchen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-10-potenzieren",
          "number": "2.10",
          "title": "Potenzieren",
          "blocks": [
            {
              "id": "potenz-produkt-als-potenz",
              "title": "Produkte gleicher Faktoren als Potenz schreiben",
              "description": "Basis und Exponent aus einem Produkt ablesen.",
              "coverage": "new",
              "levels": {
                "1": "drei gleiche Faktoren",
                "2": "vier bis sechs Faktoren",
                "3": "dreistellige Basis"
              },
              "typeHint": "Lücken (Basis/Exponent)",
              "digital": "gut"
            },
            {
              "id": "potenz-berechnen",
              "title": "Potenzen berechnen",
              "description": "Potenz als Produkt schreiben und schrittweise ausrechnen, inklusive Exponent 0 und 1. Stufe 1 und 2: Das Kind schreibt den Rechenweg selbst auf.",
              "coverage": "new",
              "levels": {
                "1": "Quadrate kleiner Zahlen, Rechenweg selbst aufschreiben",
                "2": "dritte bis siebte Potenzen, Rechenweg selbst aufschreiben",
                "3": "Exponent 0 und 1, Potenzen von 10"
              },
              "typeHint": "Rechenweg schreiben (Stufe 1, 2) / Zahleingabe (Stufe 3)",
              "digital": "gut"
            },
            {
              "id": "potenz-basis-exponent-bestimmen",
              "title": "Basis oder Exponent bestimmen",
              "description": "aus Wert und einer Angabe die fehlende Basis bzw. den Exponenten ermitteln; erkennen, dass Vertauschen von Basis und Exponent i. A. nicht erlaubt ist.",
              "coverage": "new",
              "levels": {
                "1": "Wert aus Basis und Exponent",
                "2": "Exponent gesucht",
                "3": "Basis gesucht; Vertauschungsbehauptung prüfen"
              },
              "typeHint": "Zahleingabe + Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "potenz-vorrangregeln",
              "title": "Potenz vor Punkt vor Strich anwenden",
              "description": "Ausdrücke mit Potenzen, Punkt- und Strichrechnung in richtiger Reihenfolge berechnen. Das Kind schreibt den Rechenweg Zeile für Zeile selbst auf.",
              "coverage": "new",
              "levels": {
                "1": "Potenz plus Zahl",
                "2": "Zahl mal Potenz plus Zahl",
                "3": "Potenzen, Division und Klammern kombiniert"
              },
              "typeHint": "Rechenweg schreiben",
              "digital": "gut"
            },
            {
              "id": "potenz-zehnerpotenzen",
              "title": "Zahlen mit Zehnerpotenzen schreiben",
              "description": "große Zahlen als Produkt mit 10ⁿ darstellen und umgekehrt ausschreiben.",
              "coverage": "new",
              "levels": {
                "1": "einstelliger Faktor",
                "2": "zweistelliger Faktor",
                "3": "beide Richtungen gemischt"
              },
              "typeHint": "Lücken (Faktor und Exponent) / Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "potenz-quadratzahlen",
              "title": "Quadratzahlen bis 20² kennen",
              "description": "Quadratzahlen berechnen und automatisiert abrufen.",
              "coverage": "new",
              "levels": {
                "1": "1² bis 10²",
                "2": "11² bis 15²",
                "3": "16² bis 20², auch rückwärts (Basis zur Quadratzahl)"
              },
              "typeHint": "Zahleingabe (Zeitmodus möglich)",
              "digital": "gut"
            },
            {
              "id": "potenz-zahl-als-potenz",
              "title": "Zahlen als Potenz mit Exponent 2, 3 oder 4 schreiben",
              "description": "prüfen, ob sich eine Zahl als Quadrat-, Kubik- oder vierte Potenz darstellen lässt.",
              "coverage": "new",
              "levels": {
                "1": "bekannte Quadratzahlen",
                "2": "Kubikzahlen",
                "3": "mehrere Darstellungen oder keine möglich"
              },
              "typeHint": "Lücken (Basis/Exponent) mit Option „nicht möglich“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "2-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-rech-paeckchen",
              "title": "Päckchen mit Muster",
              "description": "Ein Päckchen fortsetzen, das Muster entdecken, ohne Päckchen weiterrechnen und die passende Beschreibung des Musters wählen.",
              "coverage": "new",
              "levels": {
                "1": "Faktoren mit gleicher Summe (7 · 7, 6 · 8 …), 37 · 3, 37 · 6 … oder Summen ungerader Zahlen",
                "2": "11 · 11, 111 · 111 … oder Summen ungerader Zahlen",
                "3": "33 · 67, 333 · 667 …, 99 · 99, 999 · 999 … oder Quadrate von Zahlen auf 5"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücken, Auswahl der Beschreibung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-rech-zahlenmauer",
              "title": "Zahlenmauer rückwärts",
              "description": "Von einigen bekannten Steinen aus die ganze Mauer finden. Mal wird addiert, mal abgezogen.",
              "coverage": "new",
              "levels": {
                "1": "3 Steine unten, ein Stein muss durch Abziehen gefunden werden",
                "2": "4 Steine unten, mindestens zwei Steine durch Abziehen",
                "3": "5 Steine unten, mindestens drei Steine durch Abziehen"
              },
              "typeHint": "Rechenmauer mit Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-rech-operatoren",
              "title": "Vier Zahlen, ein Ziel: Rechenzeichen einsetzen",
              "description": "Rechenzeichen so einsetzen, dass das Ziel herauskommt. Punkt vor Strich und Klammern helfen beim Prüfen. Es gibt immer genau eine Lösung.",
              "coverage": "new",
              "levels": {
                "1": "drei Zahlen, +, − und ·",
                "2": "vier Zahlen, auch :",
                "3": "vier Zahlen mit Klammer"
              },
              "typeHint": "Auswahl der Rechenzeichen im Text",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-rech-seerose",
              "title": "Die Seerose",
              "description": "Rückwärts denken bei einem Wachstum, das immer größer wird: An welchem Tag war der See nur zur Hälfte bedeckt? Wie viele Blätter sind es nach einigen Tagen?",
              "coverage": "new",
              "levels": {
                "1": "Verdopplung jeden Tag",
                "2": "Verdreifachung oder Vervierfachung jeden Tag",
                "3": "Verdopplung alle zwei oder drei Tage, mit Begründung"
              },
              "typeHint": "Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-wer-sagt-20",
              "title": "Spiel: Wer sagt 20?",
              "description": "Abwechselnd 1, 2 oder 3 dazuzählen. Wer genau die 20 sagt, gewinnt. Danach: Welchen Rest lassen die Gewinnzahlen bei der Division durch 4?",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Zahl antippen oder „+1, +2, +3“), gegen die App oder zu zweit an zwei Tablets, mit Entdeckung nach dem Spiel",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-rechenpfad",
              "title": "Spiel: Rechenpfad",
              "description": "Gehe über ein Gitter mit Rechenfeldern von oben links nach unten rechts, nur nach rechts oder unten. Jedes Feld rechnet mit. Am Ziel muss genau die Zielzahl herauskommen, es gibt immer nur einen Weg.",
              "coverage": "new",
              "levels": {
                "1": "3 mal 3 Felder mit +, − und ·, die Zwischenergebnisse erscheinen erst am Ziel",
                "2": "3 mal 4 Felder, auch :, die Zwischenergebnisse rechnest du selbst",
                "3": "die Felder bilden einen Term mit Klammerfeldern, es gilt Punkt vor Strich (Falle: von links nach rechts gerechnet käme bei einem anderen Weg das Ziel heraus)"
              },
              "typeHint": "Spiel (Felder antippen), allein gegen die App",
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
      "id": "kapitel-3",
      "number": "3",
      "title": "Grundbegriffe der Geometrie",
      "sections": [
        {
          "id": "3-1-senkrecht-und-parallel-zueinander",
          "number": "3.1",
          "title": "Senkrecht und parallel zueinander",
          "blocks": [
            {
              "id": "geo-strecke-strahl-gerade",
              "title": "Strecke, Strahl und Gerade unterscheiden",
              "description": "Linien mit null, einem oder zwei Endpunkten richtig benennen und korrekt bezeichnen (z. B. Strecke AB, Gerade g).",
              "coverage": "new",
              "levels": {
                "1": "einzelne Linie benennen",
                "2": "in einer Punktfigur alle Strecken, Strahlen und Geraden zuordnen",
                "3": "angeben, welcher Strahl durch welche Punkte verläuft (Anfangspunkt beachten)"
              },
              "typeHint": "Auswahl (Single Choice) / Zuordnen Bild → Begriff",
              "digital": "gut"
            },
            {
              "id": "geo-strecken-messen",
              "title": "Streckenlängen messen und schätzen",
              "description": "Länge von Strecken erst schätzen, dann mit einer eingeblendeten Skala ablesen und in cm oder mm angeben.",
              "coverage": "new",
              "levels": {
                "1": "Strecke beginnt bei 0 der Skala, ganze cm",
                "2": "Strecke beginnt nicht bei 0, Angabe in mm",
                "3": "schräg liegende Strecken, Angabe mit Komma (z. B. 5,7 cm)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "eingeschränkt (Messen erfolgt mit virtuellem, verschiebbarem Lineal statt Geodreieck)"
            },
            {
              "id": "geo-strecken-zeichnen",
              "title": "Strecken vorgegebener Länge zeichnen",
              "description": "Zu einem Anfangspunkt eine Strecke mit gegebener Länge (cm, mm, Kommazahl) erzeugen.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zentimeter waagerecht",
                "2": "Angaben in mm",
                "3": "Kommazahlen und Umrechnung (z. B. 63 mm, 11,7 cm)"
              },
              "typeHint": "Punkt setzen (Endpunkt auf Millimeterraster/Lineal)",
              "digital": "analog (Zeichnen mit Geodreieck) → Ersatz: Endpunkt auf einem mm-Raster setzen, automatische Längenprüfung"
            },
            {
              "id": "geo-senkrecht-parallel-erkennen",
              "title": "Senkrechte und parallele Geradenpaare erkennen",
              "description": "In einer Figur alle Paare zueinander senkrechter bzw. paralleler Geraden/Strecken bestimmen und mit ⊥ bzw. ∥ notieren.",
              "coverage": "new",
              "levels": {
                "1": "zwei Geraden, entscheiden senkrecht/parallel/keins",
                "2": "5–6 Geraden, alle Paare finden",
                "3": "Strecken in Kästchenmustern bzw. schräg im Gitter liegende Linien"
              },
              "typeHint": "Mehrfachauswahl (Geradenpaare anklicken) / Lücken mit Symbol ⊥ oder ∥",
              "digital": "gut"
            },
            {
              "id": "geo-senkrecht-zeichnen",
              "title": "Senkrechte zu einer Geraden zeichnen",
              "description": "Zu einer gegebenen Geraden eine Senkrechte (auch durch einen vorgegebenen Punkt) konstruieren.",
              "coverage": "new",
              "levels": {
                "1": "Gerade liegt auf Gitterlinie",
                "2": "Senkrechte durch einen Punkt neben der Geraden",
                "3": "schräg im Gitter liegende Gerade (Kästchendiagonalen)"
              },
              "typeHint": "Auswahl aus Kandidatengeraden bzw. zweiten Punkt im Gitter setzen",
              "digital": "analog (Geodreieck-Mittellinie) → Ersatz: aus mehreren eingezeichneten Geraden die Senkrechte auswählen oder im Kästchengitter einen zweiten Punkt so setzen, dass die Verbindung senkrecht ist"
            },
            {
              "id": "geo-parallel-zeichnen",
              "title": "Parallele mit vorgegebenem Abstand zeichnen",
              "description": "Zu einer Geraden eine Parallele durch einen Punkt oder in einem vorgegebenen Abstand erzeugen.",
              "coverage": "new",
              "levels": {
                "1": "Parallele durch gegebenen Punkt, Gerade auf Gitterlinie",
                "2": "Abstand in cm vorgegeben (z. B. 2 cm, 7 cm)",
                "3": "Abstand mit Komma bzw. schräg liegende Ausgangsgerade"
              },
              "typeHint": "Punkt(e) im Gitter setzen, durch die die Parallele verläuft",
              "digital": "analog (Geodreieck-Parallellinien bzw. Hilfssenkrechte) → Ersatz: im cm-Gitter zwei Punkte der Parallelen setzen, automatische Prüfung von Richtung und Abstand"
            },
            {
              "id": "geo-abstand-bestimmen",
              "title": "Abstand eines Punktes bzw. zweier Parallelen bestimmen",
              "description": "Den Abstand als Länge der kürzesten (senkrechten) Verbindung erkennen und ablesen.",
              "coverage": "new",
              "levels": {
                "1": "richtige Verbindungsstrecke aus mehreren auswählen",
                "2": "Abstand im Kästchengitter ablesen",
                "3": "alle Punkte mit gleichem Abstand zu einer Geraden bestimmen (zwei Parallelen erkennen)"
              },
              "typeHint": "Auswahl (welche Strecke ist der Abstand?) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "geo-lagebeziehungen-folgern",
              "title": "Lagebeziehungen von Geraden folgern",
              "description": "Aus gegebenen Beziehungen (z. B. a∥b, a⊥c) weitere Beziehungen schließen und typische Fehlvorstellungen beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Senkrechte zur selben Geraden → Lage zueinander",
                "2": "vier Geraden mit drei Angaben, fehlende Beziehung bestimmen",
                "3": "Aussagen wie „schneiden sich nicht, also parallel“ beurteilen (Strecken, Kanten eines Würfels im Raum)"
              },
              "typeHint": "Auswahl / Richtig-Falsch",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "streifzug-parallelverschiebung",
          "number": "",
          "title": "Streifzug: Parallelverschiebung",
          "blocks": [
            {
              "id": "verschiebung-pfeil-ablesen",
              "title": "Verschiebungspfeil bestimmen",
              "description": "Zu Figur und Bildfigur im Gitter Richtung und Länge der Verschiebung angeben.",
              "coverage": "new",
              "levels": {
                "1": "waagerechte Verschiebung",
                "2": "Verschiebung schräg (rechts und oben)",
                "3": "zugehörige Bildpunkte (A → A′) zuordnen und Pfeillänge angeben"
              },
              "typeHint": "Zahleingabe (Kästchen nach rechts/oben bzw. Länge in cm)",
              "digital": "gut"
            },
            {
              "id": "verschiebung-figur-verschieben",
              "title": "Figur parallel verschieben",
              "description": "Eine Figur so verschieben, dass ein vorgegebener Punkt auf einen Zielpunkt fällt.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck, Pfeil vorgegeben",
                "2": "Viereck, nur Zielpunkt für eine Ecke gegeben",
                "3": "unregelmäßige Figur mit schräger Verschiebung"
              },
              "typeHint": "Punkte im Kästchengitter setzen (Bildpunkte)",
              "digital": "analog (Geodreieck und Lineal) → Ersatz: Bildpunkte im Gitter setzen, Verbindung automatisch"
            },
            {
              "id": "verschiebung-bandornament",
              "title": "Bandornamente analysieren",
              "description": "In einem Bandornament die Grundfigur erkennen und die Verschiebungslänge bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "einfache Grundfigur, Länge in Kästchen",
                "2": "Grundfigur aus mehreren Teilen",
                "3": "nächste Wiederholung im Gitter fortsetzen (Kästchen färben)"
              },
              "typeHint": "Auswahl (Grundfigur markieren) + Zahleingabe",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "3-2-vierecke",
          "number": "3.2",
          "title": "Vierecke",
          "blocks": [
            {
              "id": "vierecke-vielecke-benennen",
              "title": "Vielecke benennen und zählen",
              "description": "Figuren nach Anzahl der Ecken benennen und Drei-/Vierecke in zusammengesetzten Figuren zählen.",
              "coverage": "new",
              "levels": {
                "1": "einzelne Figur benennen",
                "2": "Vielecke in einem Bild zuordnen",
                "3": "alle Dreiecke bzw. Vierecke in einer überlappenden Figur zählen"
              },
              "typeHint": "Auswahl / Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "vierecke-arten-erkennen",
              "title": "Besondere Vierecke erkennen",
              "description": "Vierecke in Abbildungen (auch im Kästchengitter oder in Alltagsbildern wie Fachwerk) der richtigen Vierecksart zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Quadrat, Rechteck, Raute in Standardlage",
                "2": "alle sechs Arten, gedrehte Lage",
                "3": "spezifischste Bezeichnung wählen (z. B. Raute statt nur Parallelogramm)"
              },
              "typeHint": "Zuordnen Bild → Vierecksart",
              "digital": "gut"
            },
            {
              "id": "vierecke-eigenschaften-zuordnen",
              "title": "Eigenschaften besonderer Vierecke zuordnen",
              "description": "In einer Tabelle ankreuzen, welche Vierecksarten eine Eigenschaft (gleich lange Seiten, parallele Seiten, rechte Winkel) besitzen, bzw. aus Steckbriefen die Vierecksart bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "eine Eigenschaft → passende Arten",
                "2": "Steckbrief mit 3–4 Eigenschaften → Vierecksart",
                "3": "gegebene Figur, alle zutreffenden Arten in einer Spalte ankreuzen"
              },
              "typeHint": "Tabelle ankreuzen / Auswahl („Wer bin ich?“)",
              "digital": "gut"
            },
            {
              "id": "vierecke-hierarchie",
              "title": "Beziehungen zwischen Vierecksarten beurteilen",
              "description": "Aussagen der Form „Jedes X ist ein Y“ als richtig oder falsch einstufen und begründen.",
              "coverage": "new",
              "levels": {
                "1": "Quadrat/Rechteck",
                "2": "Rechteck/Parallelogramm/Trapez",
                "3": "Raute/Drachenviereck/Rechteck gemischt, passende Begründung wählen"
              },
              "typeHint": "Richtig/Falsch mit Begründungsauswahl",
              "digital": "gut"
            },
            {
              "id": "vierecke-ergaenzen",
              "title": "Strecken zu einem besonderen Viereck ergänzen",
              "description": "Zu zwei oder drei gegebenen Seiten den fehlenden Eckpunkt bestimmen, sodass ein vorgegebenes Viereck entsteht.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck/Quadrat achsenparallel",
                "2": "Parallelogramm, Trapez",
                "3": "Drachenviereck/Raute in schräger Lage"
              },
              "typeHint": "Punkt im Kästchengitter setzen",
              "digital": "analog (Ergänzen mit Geodreieck) → Ersatz: vierten Eckpunkt im Gitter setzen, Eigenschaften werden automatisch geprüft"
            },
            {
              "id": "vierecke-zeichnen-masse",
              "title": "Vierecke mit vorgegebenen Maßen zeichnen",
              "description": "Ein Viereck mit gegebener Art und Seitenlängen erzeugen, auch mit Zusatzbedingung („kein Rechteck“).",
              "coverage": "new",
              "levels": {
                "1": "Rechteck 3 cm × 5 cm",
                "2": "Parallelogramm, das kein Rechteck ist",
                "3": "Trapez mit Zusatzbedingung bzw. aus vier Stablängen mögliche Vierecksarten bestimmen"
              },
              "typeHint": "Eckpunkte im cm-Gitter setzen",
              "digital": "analog (Konstruktion auf Karo- und weißem Papier) → Ersatz: vier Eckpunkte im Gitter setzen, Seitenlängen und Vierecksart automatisch prüfen"
            },
            {
              "id": "vierecke-diagonalen",
              "title": "Diagonaleigenschaften zuordnen",
              "description": "Entscheiden, bei welchen Vierecksarten die Diagonalen senkrecht, gleich lang oder sich halbierend sind.",
              "coverage": "new",
              "levels": {
                "1": "Diagonalen in Figur erkennen (Auswahl)",
                "2": "eine Eigenschaft → passende Vierecke",
                "3": "alle drei Eigenschaften für alle sechs Arten"
              },
              "typeHint": "Tabelle ankreuzen",
              "digital": "gut"
            },
            {
              "id": "vierecke-diagonalen-anzahl",
              "title": "Diagonalen und Dreieckszerlegung von Vielecken zählen",
              "description": "Anzahl der Diagonalen und der Dreiecke bei Zerlegung eines n-Ecks bestimmen und das Muster fortsetzen.",
              "coverage": "new",
              "levels": {
                "1": "Viereck, Fünfeck",
                "2": "Sechs- und Siebeneck",
                "3": "10-Eck bzw. 20-Eck über erkannte Regel"
              },
              "typeHint": "Tabelle ausfüllen / Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "3-3-koordinaten",
          "number": "3.3",
          "title": "Koordinaten",
          "blocks": [
            {
              "id": "koord-ablesen",
              "title": "Koordinaten von Punkten ablesen",
              "description": "Zu markierten Punkten die Koordinaten in der Form P(x|y) angeben.",
              "coverage": "new",
              "levels": {
                "1": "Punkte auf Gitterpunkten im 1. Quadranten bis 5",
                "2": "Punkte auf den Achsen (Koordinate 0)",
                "3": "größere Achsen/andere Einteilung (z. B. 1 Kästchen = 2 Einheiten)"
              },
              "typeHint": "Zahleingabe (x|y)",
              "digital": "gut"
            },
            {
              "id": "koord-punkte-eintragen",
              "title": "Punkte ins Koordinatensystem eintragen",
              "description": "Gegebene Punkte am richtigen Ort setzen.",
              "coverage": "new",
              "levels": {
                "1": "einzelner Punkt, kleine Werte",
                "2": "mehrere Punkte inkl. Achsenpunkte",
                "3": "Punkte mit vertauschter Lesart als Distraktor (A(2|5) vs. A(5|2))"
              },
              "typeHint": "Punkt im Koordinatensystem setzen",
              "digital": "gut"
            },
            {
              "id": "koord-figur-zeichnen",
              "title": "Figuren aus Koordinaten zeichnen und benennen",
              "description": "Punkte eintragen, in Reihenfolge verbinden und die entstehende Figur (z. B. Vierecksart) bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "4 Punkte → Quadrat/Rechteck",
                "2": "Parallelogramm, Raute, Trapez erkennen",
                "3": "lange Punktliste (Bild), anschließend Längen in der Figur ablesen (z. B. Höhe eines Turms)"
              },
              "typeHint": "Punkte setzen + Auswahl (Vierecksart)",
              "digital": "gut (Verbindungslinien automatisch)"
            },
            {
              "id": "koord-viereck-ergaenzen",
              "title": "Fehlenden Eckpunkt eines Vierecks bestimmen",
              "description": "Zu drei Eckpunkten einen vierten so wählen, dass ein vorgegebenes Viereck entsteht, und seine Koordinaten angeben.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck achsenparallel",
                "2": "Parallelogramm",
                "3": "Trapez oder Drachenviereck (mehrere richtige Lösungen, Prüfung über Eigenschaften)"
              },
              "typeHint": "Punkt setzen + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "koord-fehler-finden",
              "title": "Fehler beim Koordinatensystem erkennen",
              "description": "Typische Fehler wie vertauschte Koordinaten, ungleichmäßige Achseneinteilung oder zu kurze Achsen erkennen.",
              "coverage": "new",
              "levels": {
                "1": "x und y vertauscht",
                "2": "ungleichmäßige Einteilung",
                "3": "passende Achsenlänge für gegebene Punktliste wählen"
              },
              "typeHint": "Fehler finden (Stolperstelle) / Auswahl",
              "digital": "gut"
            },
            {
              "id": "koord-verschieben",
              "title": "Koordinaten verändern und Lage beschreiben",
              "description": "Koordinaten aller Eckpunkte um einen Wert erhöhen und die Verschiebung der Figur beschreiben.",
              "coverage": "new",
              "levels": {
                "1": "nur x-Koordinaten erhöhen",
                "2": "nur y-Koordinaten",
                "3": "beide Koordinaten, Richtung und Betrag der Verschiebung angeben"
              },
              "typeHint": "Tabelle ausfüllen (neue Koordinaten) + Auswahl (Richtung)",
              "digital": "gut"
            },
            {
              "id": "koord-punktmengen",
              "title": "Lage von Punktmengen beschreiben",
              "description": "Erkennen, wo alle Punkte mit einer festen Koordinate oder einer Beziehung zwischen x und y liegen.",
              "coverage": "new",
              "levels": {
                "1": "y-Koordinate fest (waagerechte Linie)",
                "2": "x-Koordinate 0 bzw. y-Koordinate 0 (Achsen)",
                "3": "x = y bzw. x + y = 10, Vertauschen der Koordinaten"
              },
              "typeHint": "Auswahl (Bild der Punktmenge)",
              "digital": "gut"
            },
            {
              "id": "koord-planquadrate",
              "title": "Planquadrate in Karten angeben",
              "description": "Orte in einem Stadtplan mit Buchstabe-Zahl-Gitter finden und das Gitter mit dem Koordinatensystem vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Feld zu Ort angeben",
                "2": "Ort zu Feld finden",
                "3": "Unterschiede Planquadrat/Punktkoordinate beurteilen (Richtig/Falsch)"
              },
              "typeHint": "Auswahl / Lückeneingabe (z. B. C2)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "3-4-grundkoerper",
          "number": "3.4",
          "title": "Grundkörper",
          "blocks": [
            {
              "id": "koerper-benennen",
              "title": "Grundkörper erkennen und benennen",
              "description": "Abgebildete Körper und Alltagsgegenstände dem passenden Grundkörper zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel, Quader, Kugel, Zylinder",
                "2": "Kegel, Pyramide, drei- und sechsseitiges Prisma",
                "3": "Körper in einem Gesamtbild (Burg, Bauwerk) finden"
              },
              "typeHint": "Zuordnen Bild → Körpername",
              "digital": "gut"
            },
            {
              "id": "koerper-begrenzungsflaechen",
              "title": "Begrenzungsflächen angeben",
              "description": "Art und Anzahl der Begrenzungsflächen eines Körpers bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel, Quader",
                "2": "Prismen, Pyramide",
                "3": "Körper mit gewölbten Flächen (Zylinder, Kegel, Kugel)"
              },
              "typeHint": "Zahleingabe je Flächenart / Zuordnen",
              "digital": "gut"
            },
            {
              "id": "koerper-ecken-kanten",
              "title": "Ecken, Kanten und Flächen zählen",
              "description": "Anzahl der Ecken, Kanten und Flächen von Körpern bzw. benötigte Stäbchen und Kugeln für ein Kantenmodell ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "Würfel/Quader",
                "2": "Prismen und Pyramiden",
                "3": "Kantenmodelle bzw. Körper mit gewölbten Flächen (Kanten ohne Ecken)"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "koerper-steckbrief",
              "title": "Körper aus einer Beschreibung bestimmen",
              "description": "Aus Angaben zu Flächen, Kanten und Ecken den Körper ermitteln bzw. ankreuzen, auf welche Körper eine Aussage zutrifft.",
              "coverage": "new",
              "levels": {
                "1": "Anzahlen von Flächen, Kanten, Ecken → Körper",
                "2": "Aussage (z. B. „9 Kanten“) → alle zutreffenden Körper",
                "3": "Körper mit nur einer Kante bzw. nur einer Fläche"
              },
              "typeHint": "Auswahl / Tabelle ankreuzen",
              "digital": "gut"
            },
            {
              "id": "koerper-aussagen-pruefen",
              "title": "Aussagen über Körper beurteilen",
              "description": "Behauptungen über Beziehungen zwischen Körpern (Würfel/Quader, Kegel/Kugel) und über Eigenschaften (rollen, Ecken) prüfen.",
              "coverage": "new",
              "levels": {
                "1": "„Jeder Würfel ist ein Quader“",
                "2": "Umkehrungen",
                "3": "Aussagen zu Rollen und Ecken, Gegenbeispiel wählen"
              },
              "typeHint": "Richtig/Falsch mit Begründungsauswahl",
              "digital": "gut"
            },
            {
              "id": "koerper-zusammengesetzt",
              "title": "Zusammengesetzte Körper zerlegen",
              "description": "Angeben, aus welchen Grundkörpern ein Körper zusammengesetzt ist, und Schnittflächen beim Halbieren erkennen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Grundkörper",
                "2": "drei und mehr Grundkörper",
                "3": "Form der Schnittfläche beim Halbieren auswählen"
              },
              "typeHint": "Mehrfachauswahl",
              "digital": "eingeschränkt (räumliches Vorstellen nur anhand von Abbildungen, ggf. drehbares 3D-Modell)"
            }
          ]
        },
        {
          "id": "3-5-koerpernetze",
          "number": "3.5",
          "title": "Körpernetze",
          "blocks": [
            {
              "id": "netz-quadernetz-erkennen",
              "title": "Quadernetze erkennen",
              "description": "Entscheiden, welche Figuren sich zu einem Quader falten lassen (Fehler: falsche Flächengröße, fehlende oder überzählige Fläche).",
              "coverage": "new",
              "levels": {
                "1": "Standardnetz (Kreuzform) vs. offensichtlich falsch",
                "2": "verschiedene Netzformen",
                "3": "Fehlerart benennen (zu groß, fehlt, überlappt)"
              },
              "typeHint": "Netz-Auswahl (Mehrfachauswahl)",
              "digital": "gut"
            },
            {
              "id": "netz-wuerfelnetz-erkennen",
              "title": "Würfelnetze erkennen",
              "description": "Aus Sechserfiguren die echten Würfelnetze auswählen.",
              "coverage": "new",
              "levels": {
                "1": "2 von 4 Figuren",
                "2": "gemischte Auswahl aus den 11 Netzen und Nicht-Netzen",
                "3": "alle Würfelnetze einer größeren Auswahl finden bzw. Kippnetze erkennen"
              },
              "typeHint": "Netz-Auswahl",
              "digital": "gut"
            },
            {
              "id": "netz-quader-zuordnen",
              "title": "Netze Quadern zuordnen",
              "description": "Netze den abgebildeten Quadern mit passenden Kantenlängen zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "deutlich verschiedene Quader",
                "2": "ähnliche Maße",
                "3": "Netze anderer Körper (Prisma, Pyramide, Zylinder) zuordnen"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            },
            {
              "id": "netz-ergaenzen",
              "title": "Unvollständige Netze ergänzen",
              "description": "Fehlende Flächen an einem Teilnetz so ergänzen, dass ein Quader- bzw. Würfelnetz entsteht.",
              "coverage": "new",
              "levels": {
                "1": "eine Fläche fehlt (Würfel)",
                "2": "zwei Flächen fehlen (Quader)",
                "3": "mehrere Lösungen möglich, zwei verschiedene angeben"
              },
              "typeHint": "Kästchen im Gitter färben",
              "digital": "gut (Faltbarkeit wird automatisch geprüft)"
            },
            {
              "id": "netz-quader-zeichnen",
              "title": "Netz eines Quaders mit gegebenen Maßen zeichnen",
              "description": "Ein vollständiges Netz aus Grundfläche, Seitenflächen und Deckel mit korrekten Kantenlängen erstellen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel mit 2 cm",
                "2": "Quader mit drei verschiedenen Kantenlängen",
                "3": "zweites, anderes Netz desselben Quaders; Passt das Netz auf einen Bogen gegebener Größe?"
              },
              "typeHint": "Kästchen im Gitter färben (1 Kästchen = 0,5 cm)",
              "digital": "analog (Zeichnen und Basteln mit Klebefalzen) → Ersatz: Rechteckflächen im Gitter färben, automatische Prüfung von Maßen und Faltbarkeit"
            },
            {
              "id": "netz-kanten-zusammenstoss",
              "title": "Zusammenstoßende Kanten und Ecken bestimmen",
              "description": "Im Netz angeben, welche Kanten bzw. Eckpunkte beim Falten aufeinandertreffen.",
              "coverage": "new",
              "levels": {
                "1": "Kanten an einer Ecke des Kreuznetzes",
                "2": "alle Kantenpaare eines Würfelnetzes",
                "3": "Eckpunkte, an denen drei Quadrate zusammenstoßen"
              },
              "typeHint": "Zuordnen (Kante/Ecke anklicken → Partner markieren)",
              "digital": "eingeschränkt (Mehrfachzuordnung per Farbe, räumliches Vorstellen nötig)"
            },
            {
              "id": "netz-gegenueberliegende-flaechen",
              "title": "Gegenüberliegende Flächen im Netz bestimmen",
              "description": "Flächen erkennen, die im gefalteten Körper gegenüberliegen, z. B. zum Ergänzen von Würfelaugen (Summe 7).",
              "coverage": "new",
              "levels": {
                "1": "Kreuznetz, Gegenfläche anklicken",
                "2": "andere Würfelnetze",
                "3": "fehlende Augenzahlen eintragen (mehrere Möglichkeiten) bzw. getauchte Flächen (Tinte) markieren"
              },
              "typeHint": "Zuordnen / Zahleingabe im Netz",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "3-6-schraegbild-eines-quaders",
          "number": "3.6",
          "title": "Schrägbild eines Quaders",
          "blocks": [
            {
              "id": "schraegbild-regeln",
              "title": "Regeln des Schrägbilds anwenden",
              "description": "Wissen, welche Kanten in Originallänge, welche schräg verkürzt und welche gestrichelt gezeichnet werden.",
              "coverage": "new",
              "levels": {
                "1": "Vorderfläche wirklichkeitsgetreu",
                "2": "Tiefe: 1 cm ≙ eine Kästchendiagonale",
                "3": "Unterschiede zwischen Abbild und Wirklichkeit (Winkel, Flächenform) beurteilen"
              },
              "typeHint": "Richtig/Falsch / Lücken im Text",
              "digital": "gut"
            },
            {
              "id": "schraegbild-erkennen",
              "title": "Korrekte Schrägbilder erkennen",
              "description": "Unter mehreren Darstellungen ein korrektes Schrägbild auswählen bzw. Fehler in einer Zeichnung benennen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel richtig/falsch",
                "2": "Fehlerart wählen (Tiefe nicht verkürzt, falscher Winkel)",
                "3": "verdeckte Kanten falsch gestrichelt"
              },
              "typeHint": "Auswahl / Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "schraegbild-masse-ablesen",
              "title": "Maße eines Quaders aus dem Schrägbild bestimmen",
              "description": "Länge, Breite und Höhe unter Beachtung der verkürzten Tiefe angeben.",
              "coverage": "new",
              "levels": {
                "1": "vollständiges Schrägbild auf Kästchengitter",
                "2": "Teil eines Schrägbilds",
                "3": "zusammengesetzter Körper aus Quadern"
              },
              "typeHint": "Zahleingabe (drei Kantenlängen)",
              "digital": "gut"
            },
            {
              "id": "schraegbild-zeichnen",
              "title": "Schrägbild eines Quaders zeichnen",
              "description": "Zu gegebenen Kantenlängen das Schrägbild erstellen, auch mit wechselnder Vorderseite.",
              "coverage": "new",
              "levels": {
                "1": "Würfel 3 cm",
                "2": "Quader 5 cm × 4 cm × 3 cm",
                "3": "andere Fläche als Vorderseite bzw. zusammengesetzter Körper (T-Form)"
              },
              "typeHint": "Eckpunkte im Kästchengitter setzen + Kanten als sichtbar/verdeckt markieren",
              "digital": "analog (Zeichnen auf Karopapier) → Ersatz: fehlende Eckpunkte eines vorgegebenen Teilbildes im Gitter setzen und verdeckte Kanten anklicken"
            },
            {
              "id": "schraegbild-netz-zuordnen",
              "title": "Netz und Schrägbild einander zuordnen",
              "description": "Zu einem gefärbten Netz das passende Schrägbild (Farben der sichtbaren Flächen) auswählen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel mit drei farbigen Flächen",
                "2": "Quader mit verschiedenen Flächengrößen",
                "3": "Vorgabe, welche Kante nach hinten verläuft"
              },
              "typeHint": "Zuordnen",
              "digital": "eingeschränkt (hohe räumliche Anforderung, nur Auswahl statt Zeichnen)"
            },
            {
              "id": "schraegbild-ansichten",
              "title": "Grundriss, Aufriss und Seitenriss zuordnen",
              "description": "Zu einem Körper im Schrägbild die Ansichten von vorn, von der Seite und von oben erkennen.",
              "coverage": "new",
              "levels": {
                "1": "einzelner Quader",
                "2": "Stufenkörper",
                "3": "Körper aus vier Würfeln, fehlende Ansicht im Gitter färben"
              },
              "typeHint": "Zuordnen / Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "3-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-geo-rechtecke",
              "title": "Wie viele Rechtecke?",
              "description": "In Streifen und Gittern aus Kästchen alle Rechtecke zählen, auch die großen, das Muster entdecken und begründen, warum man malnehmen darf.",
              "coverage": "new",
              "levels": {
                "1": "fünf Streifen mit je einem Kästchen mehr in einer Tabelle, dann ein längerer Streifen",
                "2": "Gitter bis 36 Kästchen, erst eine Reihe, dann das ganze Gitter",
                "3": "größere Gitter mit Begründung"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-geo-wuerfelnetze",
              "title": "Würfelnetze finden",
              "description": "Aus Mustern aus sechs Kästchen die Würfelnetze herausfinden. Dazu falten die Kinder in Gedanken, die App prüft jedes Muster selbst.",
              "coverage": "new",
              "levels": {
                "1": "vier Muster, genau eines ist ein Netz",
                "2": "fünf Muster, ein bis drei Netze",
                "3": "sechs Muster, die falschen sehen einem Netz sehr ähnlich"
              },
              "typeHint": "Auswahl mit Bildkärtchen (eine oder mehrere richtige)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-geo-vierter-punkt",
              "title": "Der vierte Eckpunkt",
              "description": "Drei Ecken sind gegeben. Setze den vierten Punkt so, dass ein Rechteck oder Parallelogramm entsteht. Beim Parallelogramm gibt es mehrere richtige Lagen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck mit Seiten auf den Gitterlinien",
                "2": "Parallelogramm, ein beliebiger richtiger Punkt, dann welche Ecke ihm gegenüberliegt",
                "3": "alle drei möglichen Punkte, die verschieden sein müssen"
              },
              "typeHint": "Punkt im Koordinatensystem setzen (mehrere Lösungen erlaubt), Zahlenlücke",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-geo-viereck-steckbrief",
              "title": "Viereck-Detektiv: Wer bin ich?",
              "description": "Aus einem Steckbrief mit zwei bis vier Aussagen das Viereck bestimmen. Immer ist die genaueste Bezeichnung gesucht.",
              "coverage": "new",
              "levels": {
                "1": "Quadrat, Rechteck, Raute, Parallelogramm, zwei Aussagen",
                "2": "alle sechs Vierecksarten, drei Aussagen",
                "3": "drei oder vier Aussagen, dann „Welche Vierecke haben immer beide Eigenschaften?“ (Mehrfachauswahl)"
              },
              "typeHint": "Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-eckenjaeger",
              "title": "Spiel: Eckenjäger",
              "description": "Drei Ecken eines Vierecks stehen im Koordinatensystem. Setze die vierte Ecke so, dass die gesuchte Figur entsteht. Die App prüft die Eigenschaften (parallel, senkrecht, gleich lang) am gesetzten Punkt und sagt bei einem Fehler, was für ein Viereck entstanden ist.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck und Quadrat mit Seiten auf den Gitterlinien",
                "2": "Parallelogramm (mehrere richtige Punkte) und schräges Rechteck, die App zeichnet das Viereck erst nach der Lösung",
                "3": "schräges Quadrat, Raute, Drachen und ein Parallelogramm mit allen drei Möglichkeiten"
              },
              "typeHint": "Spiel (Gitterpunkt antippen oder mit x und y einstellen, dann Prüfen), allein gegen die App",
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
      "id": "kapitel-4",
      "number": "4",
      "title": "Flächeninhalt und Umfang",
      "sections": [
        {
          "id": "4-1-flaechen-vergleichen",
          "number": "4.1",
          "title": "Flächen vergleichen",
          "blocks": [
            {
              "id": "flaeche-groessen-unterscheiden",
              "title": "Länge, Umfang und Flächeninhalt unterscheiden",
              "description": "Entscheiden, ob in einer Situation eine Länge, der Umfang oder der Flächeninhalt gemeint ist.",
              "coverage": "new",
              "levels": {
                "1": "Zaun vs. Rasen",
                "2": "gemischte Alltagssituationen",
                "3": "passende Messmethode (Schnur, Auslegen, Geodreieck) zuordnen"
              },
              "typeHint": "Zuordnen (Situation → Größe)",
              "digital": "gut"
            },
            {
              "id": "flaeche-kaestchen-zaehlen",
              "title": "Flächeninhalt durch Kästchenzählen bestimmen",
              "description": "Kästchen einer Figur zählen, halbe Kästchen paarweise zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "nur ganze Kästchen",
                "2": "mit halben Kästchen (Diagonalschnitte)",
                "3": "krummlinige Figur näherungsweise (Toleranzbereich)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "flaeche-vergleichen",
              "title": "Flächen nach Flächeninhalt ordnen",
              "description": "Mehrere Figuren nach ihrem Flächeninhalt (nicht nach Ausdehnung oder Form) vergleichen und sortieren.",
              "coverage": "new",
              "levels": {
                "1": "zwei Figuren vergleichen",
                "2": "drei bis vier Figuren ordnen",
                "3": "gleich große Flächen trotz verschiedener Form erkennen (Stolperstelle)"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "flaeche-cm2-bestimmen",
              "title": "Flächeninhalt in cm² angeben",
              "description": "Flächen im Heftkaro (4 Kästchen = 1 cm²) in Quadratzentimetern bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Figur aus ganzen cm²-Quadraten",
                "2": "Umrechnen von Kästchen in cm²",
                "3": "Restteile zu ganzen cm² zusammensetzen"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "flaeche-figur-legen",
              "title": "Figuren mit vorgegebenem Flächeninhalt legen",
              "description": "Figuren (auch Rechtecke) mit gegebenem Flächeninhalt bzw. einem Vielfachen eines Einheitsquadrats erzeugen.",
              "coverage": "new",
              "levels": {
                "1": "12 Kästchen als Rechteck",
                "2": "5 cm² im Kästchengitter",
                "3": "drei verschiedene Rechtecke gleichen Inhalts bzw. zehnfacher Inhalt einer Vorlage"
              },
              "typeHint": "Kästchen im Gitter färben",
              "digital": "gut"
            },
            {
              "id": "flaeche-zerlegen",
              "title": "Flächen zerlegen und umlegen",
              "description": "Eine Figur in zwei gleich große Teile zerlegen bzw. so zerschneiden, dass ein Rechteck oder Quadrat entsteht.",
              "coverage": "new",
              "levels": {
                "1": "symmetrische Figur halbieren",
                "2": "L-Form in zwei gleiche Teile",
                "3": "Figur so umlegen, dass ein Rechteck entsteht"
              },
              "typeHint": "Kästchen im Gitter färben (Teilflächen)",
              "digital": "eingeschränkt (Schnitte nur entlang von Gitterlinien bzw. Diagonalen; Zusammensetzen als Drag-and-drop)"
            }
          ]
        },
        {
          "id": "4-2-flaecheneinheiten",
          "number": "4.2",
          "title": "Flächeneinheiten",
          "blocks": [
            {
              "id": "flaecheneinheit-zuordnen",
              "title": "Passende Flächeneinheit wählen",
              "description": "Alltagsflächen eine sinnvolle Einheit bzw. eine realistische Größenangabe zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Tisch, Zimmer, Land → Einheit",
                "2": "Gegenstand → Größenangabe",
                "3": "unplausible Angaben erkennen (Richtig/Falsch)"
              },
              "typeHint": "Zuordnen / Auswahl",
              "digital": "gut"
            },
            {
              "id": "flaecheneinheit-naechstkleiner",
              "title": "In die nächstkleinere Flächeneinheit umrechnen",
              "description": "Mit 100 multiplizieren (z. B. m² → dm², ha → a).",
              "coverage": "new",
              "levels": {
                "1": "cm² → mm², m² → dm²",
                "2": "mit a, ha, km²",
                "3": "größere Maßzahlen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "flaecheneinheit-naechstgroesser",
              "title": "In die nächstgrößere Flächeneinheit umrechnen",
              "description": "Durch 100 dividieren (z. B. cm² → dm², m² → a).",
              "coverage": "new",
              "levels": {
                "1": "glatte Hunderter",
                "2": "mit a, ha, km²",
                "3": "große Zahlen (z. B. 45 000 m²)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "flaecheneinheit-luecke",
              "title": "Maßzahl oder Einheit ergänzen",
              "description": "In Gleichungen zwischen zwei Flächenangaben die fehlende Maßzahl oder Einheit einsetzen.",
              "coverage": "new",
              "levels": {
                "1": "fehlende Maßzahl, benachbarte Einheiten",
                "2": "fehlende Einheit",
                "3": "Einheiten mit a und ha"
              },
              "typeHint": "Lücken im Text (Zahl oder Einheit per Auswahl)",
              "digital": "gut"
            },
            {
              "id": "flaecheneinheit-schrittweise",
              "title": "Über mehrere Stufen umrechnen",
              "description": "Flächenangaben schrittweise über Zwischeneinheiten in eine Zieleinheit umwandeln.",
              "coverage": "new",
              "levels": {
                "1": "zwei Stufen (m² → cm²)",
                "2": "drei Stufen",
                "3": "große Sprünge (km² ↔ m², mm² ↔ m²)"
              },
              "typeHint": "Rechenkette ausfüllen / Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "flaecheneinheit-ordnen",
              "title": "Flächenangaben vergleichen und ordnen",
              "description": "Angaben in verschiedenen Einheiten vergleichen, gleiche Angaben zuordnen und der Größe nach ordnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Angaben vergleichen (<, >, =)",
                "2": "gleichwertige Kärtchen zuordnen (mit Distraktoren)",
                "3": "fünf Angaben in verschiedenen Einheiten ordnen"
              },
              "typeHint": "Sortieren / Zuordnen",
              "digital": "gut"
            },
            {
              "id": "flaecheneinheit-rechnen",
              "title": "Mit Flächenangaben rechnen",
              "description": "Summen (auch in Rechenpyramiden) von Angaben in verschiedenen Einheiten nach Umrechnung berechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Summanden, benachbarte Einheiten",
                "2": "drei Summanden",
                "3": "Rechenpyramide mit fehlenden Grundsteinen"
              },
              "typeHint": "Zahleingabe mit Einheit / Rechenpyramide ausfüllen",
              "digital": "gut"
            },
            {
              "id": "flaecheneinheit-laenge-flaeche",
              "title": "Längen- und Flächeneinheiten unterscheiden",
              "description": "Gemischte Umrechnungen mit Umrechnungszahl 10 bzw. 100 korrekt ausführen und typische Fehler (z. B. 1 km² = 1000 m²) erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Einheit als Länge oder Fläche einordnen",
                "2": "gemischte Umrechnungen",
                "3": "fehlerhafte Rechnungen korrigieren"
              },
              "typeHint": "Zahleingabe / Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "flaecheneinheit-sachaufgaben",
              "title": "Sachaufgaben mit Flächeneinheiten lösen",
              "description": "Flächen aufteilen oder vervielfachen und in passender Einheit angeben.",
              "coverage": "new",
              "levels": {
                "1": "Grundstück in gleiche Teile teilen",
                "2": "viele Einzelflächen zu ha zusammenfassen",
                "3": "mehrschrittige Planung mit Mindestflächen (Gehege)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "4-3-flaecheninhalt-eines-rechtecks",
          "number": "4.3",
          "title": "Flächeninhalt eines Rechtecks",
          "blocks": [
            {
              "id": "rechteck-flaeche-berechnen",
              "title": "Flächeninhalt eines Rechtecks berechnen",
              "description": "A = a · b bei Seitenlängen in derselben Einheit, Ergebnis in Flächeneinheit.",
              "coverage": "new",
              "levels": {
                "1": "kleine Maße in cm",
                "2": "zweistellige Maße, m und km",
                "3": "Maße aus einer Zeichnung mit Skala ablesen"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "rechteck-flaeche-umrechnen",
              "title": "Flächeninhalt bei verschiedenen Längeneinheiten berechnen",
              "description": "Seitenlängen zuerst in eine gemeinsame Einheit umwandeln, dann multiplizieren; Fehler wie falsche Einheit (cm statt cm²) erkennen.",
              "coverage": "new",
              "levels": {
                "1": "cm und mm",
                "2": "m und dm, km und m",
                "3": "fehlerhafte Lösungen korrigieren"
              },
              "typeHint": "Zahleingabe mit Einheit / Fehler finden",
              "digital": "gut"
            },
            {
              "id": "rechteck-quadrat-flaeche",
              "title": "Flächeninhalt eines Quadrats berechnen",
              "description": "A = a · a anwenden.",
              "coverage": "new",
              "levels": {
                "1": "a bis 10",
                "2": "a bis 20",
                "3": "mit Einheitenwechsel"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "rechteck-seite-berechnen",
              "title": "Fehlende Seitenlänge aus dem Flächeninhalt berechnen",
              "description": "Mit der Umkehrrechnung b = A : a die zweite Seite bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Einmaleins-Werte",
                "2": "gegebene Breite 10 cm, A in anderer Einheit",
                "3": "A in dm², m² oder a, vorher umrechnen"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "rechteck-quadrat-seite",
              "title": "Seitenlänge eines Quadrats aus dem Flächeninhalt bestimmen",
              "description": "Zu einer Quadratzahl die Seitenlänge finden.",
              "coverage": "new",
              "levels": {
                "1": "bis 100",
                "2": "bis 225",
                "3": "Quadrat mit gleichem Inhalt wie gegebenes Rechteck"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rechteck-gleicher-flaecheninhalt",
              "title": "Rechtecke mit gleichem Flächeninhalt finden",
              "description": "Verschiedene Seitenlängenpaare zu einem vorgegebenen Flächeninhalt angeben bzw. eine Tabelle ohne Doppelungen vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Paare zu 36 cm²",
                "2": "möglichst viele Paare zu 48 cm²",
                "3": "gemischte Tabelle mit Einheiten, Rechteck mit gleichem Inhalt wie anderes Rechteck"
              },
              "typeHint": "Tabelle ausfüllen (Prüfung über a · b = A)",
              "digital": "gut"
            },
            {
              "id": "rechteck-veraenderung",
              "title": "Veränderung des Flächeninhalts untersuchen",
              "description": "Bestimmen, wie sich A ändert, wenn Länge und/oder Breite verdoppelt, halbiert oder verändert werden.",
              "coverage": "new",
              "levels": {
                "1": "eine Seite verdoppeln",
                "2": "beide Seiten verdoppeln/halbieren",
                "3": "allgemeine Aussagen beurteilen (Vervierfachung, Viertel)"
              },
              "typeHint": "Zahleingabe / Richtig-Falsch",
              "digital": "gut"
            },
            {
              "id": "rechteck-flaeche-sachaufgaben",
              "title": "Sachaufgaben zum Rechtecksflächeninhalt lösen",
              "description": "Flächen von Zimmern, Becken, Spielfeldern oder Buchseiten berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Zimmergrundfläche",
                "2": "größt- und kleinstmögliches Spielfeld",
                "3": "Gesamtfläche vieler gleicher Flächen"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "4-4-flaecheninhalt-von-zusammengesetzten-figuren",
          "number": "4.4",
          "title": "Flächeninhalt von zusammengesetzten Figuren",
          "blocks": [
            {
              "id": "flaeche-zusammen-zerlegen",
              "title": "Flächeninhalt durch Zerlegen berechnen",
              "description": "Eine zusammengesetzte Figur in Rechtecke zerlegen und die Teilflächen addieren.",
              "coverage": "new",
              "levels": {
                "1": "L-Form aus zwei Rechtecken",
                "2": "drei Rechtecke",
                "3": "Figur im Kästchengitter mit Maßstab (2 Kästchen = 1 cm)"
              },
              "typeHint": "Zahleingabe (Teilflächen und Summe)",
              "digital": "gut"
            },
            {
              "id": "flaeche-zusammen-ergaenzen",
              "title": "Flächeninhalt durch Ergänzen berechnen",
              "description": "Die Figur zu einem großen Rechteck ergänzen und fehlende Stücke subtrahieren.",
              "coverage": "new",
              "levels": {
                "1": "ein fehlendes Quadrat",
                "2": "U-Form",
                "3": "mehrere Aussparungen"
              },
              "typeHint": "Zahleingabe (Gesamtrechteck, Ergänzung, Ergebnis)",
              "digital": "gut"
            },
            {
              "id": "flaeche-zusammen-masse-erschliessen",
              "title": "Fehlende Teilmaße erschließen",
              "description": "Nicht angegebene Seitenlängen aus den bekannten Maßen ableiten und Rechenfehler finden.",
              "coverage": "new",
              "levels": {
                "1": "eine Länge als Differenz",
                "2": "zwei Längen erschließen, dann Fläche",
                "3": "fehlerhafte Zerlegungsrechnung korrigieren"
              },
              "typeHint": "Zahleingabe / Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "flaeche-zusammen-grundriss",
              "title": "Flächen von Grundrissen berechnen",
              "description": "Einzelne Räume und die Gesamtfläche einer Wohnung bzw. eines Gebäudes berechnen.",
              "coverage": "new",
              "levels": {
                "1": "rechteckige Räume",
                "2": "L-förmiger Raum",
                "3": "gesamte Wohnung, Wahl der geschicktesten Methode"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "4-5-umfang",
          "number": "4.5",
          "title": "Umfang",
          "blocks": [
            {
              "id": "umfang-vieleck",
              "title": "Umfang von Vielecken bestimmen",
              "description": "Alle Seitenlängen einer Figur (auch im Kästchengitter) addieren und Figuren nach dem Umfang vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck/Viereck mit angegebenen Seiten",
                "2": "Gitterfiguren vergleichen",
                "3": "Treppenfiguren mit teils nicht angegebenen Seiten"
              },
              "typeHint": "Zahleingabe mit Einheit / Sortieren",
              "digital": "gut"
            },
            {
              "id": "umfang-rechteck",
              "title": "Umfang eines Rechtecks berechnen",
              "description": "u = 2 · a + 2 · b bzw. u = (a + b) · 2 anwenden.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Maße",
                "2": "größere Maße in m, km",
                "3": "Kommazahlen bzw. verschiedene Einheiten"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "umfang-quadrat",
              "title": "Umfang eines Quadrats berechnen",
              "description": "u = 4 · a anwenden.",
              "coverage": "new",
              "levels": {
                "1": "kleine Seitenlänge",
                "2": "größere Werte",
                "3": "Kommazahl"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "umfang-seite-berechnen",
              "title": "Fehlende Seitenlänge aus dem Umfang berechnen",
              "description": "b = (u − 2 · a) : 2 bestimmen, auch mit Einheitenwechsel und Plausibilitätsprüfung.",
              "coverage": "new",
              "levels": {
                "1": "kleine Zahlen",
                "2": "Tabelle mit fehlenden a, b oder u",
                "3": "gleichwertige Lösungen in anderen Einheiten erkennen bzw. Rechteck mit gleichem Umfang wie Quadrat"
              },
              "typeHint": "Zahleingabe / Auswahl (richtige Lösungen ankreuzen)",
              "digital": "gut"
            },
            {
              "id": "umfang-gleicher-umfang",
              "title": "Rechtecke mit gleichem Umfang finden",
              "description": "Seitenlängenpaare zu einem vorgegebenen Umfang angeben und deren Flächeninhalte vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "drei Rechtecke mit u = 12 cm",
                "2": "zusätzlich Flächeninhalt angeben",
                "3": "Rechteck mit größtem Flächeninhalt bei festem Umfang finden"
              },
              "typeHint": "Tabelle ausfüllen (Prüfung über 2a + 2b = u)",
              "digital": "gut (Zeichnen durch Tabelle ersetzt)"
            },
            {
              "id": "umfang-fehler-finden",
              "title": "Fehler bei Umfangsberechnungen finden",
              "description": "Typische Fehler (Klammer vergessen, Seite vergessen, Umkehrung falsch) erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "fehlende Seite beim Quadrat",
                "2": "Punkt-vor-Strich-Fehler",
                "3": "falsche Umkehrrechnung"
              },
              "typeHint": "Fehler finden (Stolperstelle) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "umfang-flaeche-kombiniert",
              "title": "Umfang und Flächeninhalt kombiniert berechnen",
              "description": "Aus gegebenem Umfang oder Flächeninhalt jeweils die andere Größe bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "beide Größen aus a und b",
                "2": "aus u und a den Flächeninhalt",
                "3": "aus A und a den Umfang bzw. Quadrat aus u"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "umfang-sachaufgaben",
              "title": "Sachaufgaben zum Umfang lösen",
              "description": "Zaunlängen und Randlängen berechnen, auch wenn eine Seite an eine Wand grenzt oder ein Maßstab gegeben ist.",
              "coverage": "new",
              "levels": {
                "1": "Zaun um rechteckiges Beet",
                "2": "eine Seite grenzt an eine Wand",
                "3": "Umfang aus Plan mit Maßstab bestimmen"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "streifzug-modellieren",
          "number": "",
          "title": "Streifzug: Modellieren",
          "blocks": [
            {
              "id": "modell-massstab",
              "title": "Längen mit Maßstab umrechnen",
              "description": "Kartenlängen in wirkliche Längen umrechnen (z. B. 1 cm ≙ 60 m) und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "ganze cm",
                "2": "Kommazahlen",
                "3": "Rückrechnung von Wirklichkeit auf Karte"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "modell-naeherungsrechteck",
              "title": "Flächeninhalt mit einem Modellrechteck schätzen",
              "description": "Ein Rechteck so über eine krummlinige Fläche legen, dass Überstand und Fehlstücke sich ausgleichen, und die Fläche berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck vorgegeben, nur rechnen",
                "2": "Rechteck selbst wählen",
                "3": "Fläche in mehrere Rechtecke aufteilen, Ergebnis in ha oder km²"
              },
              "typeHint": "Rechteck im Bild aufziehen + Zahleingabe (Toleranzbereich)",
              "digital": "eingeschränkt (Folie/Messen am Bildschirm; Aufgaben mit Hand, Münze, Klassenraum bleiben analog)"
            },
            {
              "id": "modell-naeherung-beurteilen",
              "title": "Näherungswerte beurteilen",
              "description": "Entscheiden, ob ein Modell zu groß oder zu klein schätzt und welches Modell besser ist.",
              "coverage": "new",
              "levels": {
                "1": "umschreibendes Rechteck → zu groß",
                "2": "zwei Modelle vergleichen",
                "3": "passenden Schätzwert aus mehreren auswählen"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "4-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-flaeche-gleicher-umfang",
              "title": "Der Zaun: gleicher Umfang, andere Fläche",
              "description": "Ein Zaun fester Länge umschließt ein Rechteck. In einer Tabelle den Flächeninhalt für alle Breiten berechnen und die größte Fläche finden, auch mit einer Hauswand als vierter Seite.",
              "coverage": "new",
              "levels": {
                "1": "Zaun rundum, Tabelle der Flächen, welche Form ist am größten",
                "2": "Zaun an einer Hauswand, Breite und Fläche, wie sieht das größte Beet aus",
                "3": "Zaun an einer Hauswand mit ungerader Länge, nur ganze Meter"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-flaeche-fliesen",
              "title": "Fliesen: gleiche Fläche, anderer Umfang",
              "description": "Aus Quadratfliesen Rechtecke legen: wie viele verschiedene gibt es, welches hat den kleinsten Umfang, und aus Fläche und Umfang die Seiten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Fläche 12 bis 60, zu jeder Breite die Länge",
                "2": "Fläche 24 bis 120, Anzahl der Rechtecke und kleinster Umfang",
                "3": "Fläche und Umfang sind gegeben, die beiden Seiten gesucht (beide Reihenfolgen zählen)"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-flaeche-kaestchen-umfang",
              "title": "Gleiche Fläche, verschiedener Umfang",
              "description": "Figuren aus gleich vielen Kästchen haben verschiedene Umfänge. Umfang zählen, vergleichen und herausfinden, wie klein oder groß er bei einer Anzahl von Kästchen werden kann.",
              "coverage": "new",
              "levels": {
                "1": "vier Figuren aus 6 Kästchen, zwei Umfänge zählen, die größte oder kleinste Figur wählen",
                "2": "fünf Figuren aus 7 oder 8 Kästchen, alle Figuren mit einem bestimmten Umfang wählen",
                "3": "kleinster und größter Umfang bei 5 bis 30 Kästchen"
              },
              "typeHint": "Zahlenlücken, Auswahl mit Bildkärtchen",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-zaunbauer",
              "title": "Spiel: Zaunbauer",
              "description": "Mit einem Zaun ein Rechteck bauen. Stelle die Seiten ein und beobachte live, wie sich Fläche und Zaun verändern. Eine Tabelle sammelt die Versuche, so entdeckst du das Quadrat als beste Form.",
              "coverage": "new",
              "levels": {
                "1": "Zaun fest lang, größte Fläche suchen, die Fläche von 5 Rechtecken messen",
                "2": "eine Seite ist die Hauswand, die Fläche jedes Versuchs rechnest du selbst",
                "3": "Fläche fest, die Seiten suchst du selbst und rechnest die Zaunlänge jedes Versuchs"
              },
              "typeHint": "Spiel (Schieber oder − und +, Anzeige von Fläche und Zaun), allein gegen die App",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-flaechen-domino",
              "title": "Spiel: Flächen-Domino",
              "description": "Beschreibungen von Figuren und ihre Fläche oder ihr Umfang gehören zusammen. Rechne nach und lege die Kette. Fangsteine verwechseln Fläche und Umfang.",
              "coverage": "new",
              "levels": {
                "1": "offene Kette aus 6 Steinen, Flächen von Rechtecken und Quadraten, 1 Fangstein",
                "2": "Kreis aus 8 Steinen, Fläche und Umfang gemischt, 2 Fangsteine",
                "3": "Kreis aus 10 Steinen, L-Figuren und Rechtecke aus Teilangaben, 3 Fangsteine"
              },
              "typeHint": "Spiel (Domino-Kette, Stein antippen), allein gegen die App",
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
      "id": "kapitel-5",
      "number": "5",
      "title": "Volumen und Oberflächeninhalt",
      "sections": [
        {
          "id": "5-1-koerper-vergleichen",
          "number": "5.1",
          "title": "Körper vergleichen",
          "blocks": [
            {
              "id": "volumen-vergleich-zerlegen",
              "title": "Volumen von Körpern durch Zerlegen vergleichen",
              "description": "Körper, die aus gleichen Prismen bzw. Teilkörpern bestehen, als volumengleich erkennen oder der Größe nach ordnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Körper aus 2 gleichen Prismen vergleichen",
                "2": "4–5 Körper nach Größe sortieren",
                "3": "volumengleiche Paare aus einer Auswahl finden (Zerlegung nicht vorgegeben)"
              },
              "typeHint": "Auswahl (Multiple Choice) / Sortieren mit Abbildungen",
              "digital": "eingeschränkt (braucht klare 3D-Abbildungen der Teilkörper)"
            },
            {
              "id": "volumen-wuerfel-zaehlen",
              "title": "Volumen von Würfelbauten in cm³ angeben",
              "description": "Einheitswürfel eines Würfelbaus (auch hintere Schichten) zählen und das Volumen mit Einheit angeben.",
              "coverage": "new",
              "levels": {
                "1": "einlagiger Bau, alle Würfel sichtbar",
                "2": "zwei Schichten hintereinander",
                "3": "unregelmäßiger Bau mit verdeckten Würfeln"
              },
              "typeHint": "Zahleingabe mit Einheit (Abbildung Würfelbau)",
              "digital": "gut"
            },
            {
              "id": "volumen-wuerfelbauten-ordnen",
              "title": "Würfelbauten nach ihrem Volumen ordnen",
              "description": "mehrere Bauten aus gleich großen Würfeln nach der Würfelanzahl aufsteigend sortieren.",
              "coverage": "new",
              "levels": {
                "1": "3 Bauten mit deutlichem Unterschied",
                "2": "4 Bauten, teils gleiches Volumen",
                "3": "5 Bauten mit verdeckten Würfeln"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "volumen-verdeckte-wuerfel",
              "title": "Verdeckte Würfel beim Zählen berücksichtigen",
              "description": "Aussagen über die Würfelanzahl eines Quaders prüfen, bei denen nicht sichtbare Würfel vergessen wurden.",
              "coverage": "new",
              "levels": {
                "1": "nur sichtbare Würfel gezählt, Richtig/Falsch",
                "2": "richtige Anzahl auswählen",
                "3": "korrekte Anzahl eingeben und Fehler benennen (Auswahl)"
              },
              "typeHint": "Fehler finden (Stolperstelle) / Richtig-Falsch",
              "digital": "gut"
            },
            {
              "id": "volumen-wuerfel-ergaenzen",
              "title": "Fehlende Würfel bis zum großen Würfel bestimmen",
              "description": "ermitteln, wie viele Einheitswürfel fehlen, damit ein kleinstmöglicher großer Würfel entsteht.",
              "coverage": "new",
              "levels": {
                "1": "Ziel 2×2×2",
                "2": "Ziel 3×3×3",
                "3": "Zielwürfel muss selbst gewählt werden (kleinstmöglich)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "volumen-wuerfelzahlen",
              "title": "Würfelvolumina (8, 27, 64, …) erkennen",
              "description": "prüfen, ob eine Anzahl von Einheitswürfeln bzw. Bausteinvolumina einen kompakten Würfel ergeben kann.",
              "coverage": "new",
              "levels": {
                "1": "Würfelvolumen zur Kantenlänge 2 oder 3 angeben",
                "2": "aus einer Liste mögliche Würfelvolumina auswählen",
                "3": "Mindestvolumen eines Würfels aus gleichen Bausteinen bestimmen"
              },
              "typeHint": "Auswahl / Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "5-2-volumeneinheiten",
          "number": "5.2",
          "title": "Volumeneinheiten",
          "blocks": [
            {
              "id": "volumeneinheit-schaetzen",
              "title": "Alltagsgegenständen ein passendes Volumen zuordnen",
              "description": "realistische Volumenangaben mit passender Einheit Gegenständen und Räumen zuordnen bzw. Behauptungen auf Plausibilität prüfen.",
              "coverage": "new",
              "levels": {
                "1": "4 sehr unterschiedliche Objekte zuordnen",
                "2": "6 Objekte mit teils ähnlichen Größen",
                "3": "Plausibilität von Angaben in ungewohnten Einheiten beurteilen"
              },
              "typeHint": "Zuordnen / Richtig-Falsch",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-kleiner",
              "title": "Volumen in die nächstkleinere Einheit umrechnen",
              "description": "mit dem Faktor 1000 von m³ in dm³, dm³ in cm³ usw. umwandeln.",
              "coverage": "new",
              "levels": {
                "1": "einstellige Maßzahlen",
                "2": "zwei- und dreistellige Maßzahlen",
                "3": "Rechenweg mit Lücken (Maßzahl · 1000) ausfüllen"
              },
              "typeHint": "Zahleingabe (ggf. mit Zwischenschritt-Lücken)",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-groesser",
              "title": "Volumen in die nächstgrößere Einheit umrechnen",
              "description": "durch 1000 dividieren, z. B. mm³ in cm³ oder dm³ in m³.",
              "coverage": "new",
              "levels": {
                "1": "glatte Tausender",
                "2": "Zehntausender und Hunderttausender",
                "3": "Einheit selbst wählen, sodass eine ganze Maßzahl entsteht"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-liter",
              "title": "Zwischen Liter/Milliliter und dm³/cm³ umrechnen",
              "description": "die Gleichheiten 1 ℓ = 1 dm³ und 1 mℓ = 1 cm³ anwenden, auch in Kombination mit Umrechnungen.",
              "coverage": "new",
              "levels": {
                "1": "ℓ ↔ dm³ direkt",
                "2": "ℓ in cm³ bzw. mℓ in ℓ",
                "3": "ℓ in mm³ oder m³ in ℓ"
              },
              "typeHint": "Zahleingabe / Zuordnen",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-mehrschrittig",
              "title": "Volumen über mehrere Einheiten hinweg umrechnen",
              "description": "schrittweise über zwei oder drei Stufen umrechnen (z. B. m³ in cm³).",
              "coverage": "new",
              "levels": {
                "1": "zwei Stufen nach unten",
                "2": "zwei Stufen nach oben",
                "3": "drei Stufen, auch mit Liter"
              },
              "typeHint": "Lücken im Text (Umrechnungskette)",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-luecken",
              "title": "Fehlende Maßzahlen oder Einheiten ergänzen",
              "description": "in Gleichungen zwischen Volumenangaben die fehlende Zahl oder Einheit einsetzen.",
              "coverage": "new",
              "levels": {
                "1": "fehlende Maßzahl",
                "2": "fehlende Einheit",
                "3": "Aufgaben mit mehreren gültigen Lösungen (alle richtigen auswählen)"
              },
              "typeHint": "Lücken im Text (Zahl bzw. Einheit per Auswahl)",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-ordnen",
              "title": "Volumenangaben der Größe nach ordnen",
              "description": "Angaben in verschiedenen Einheiten vergleichen und sortieren.",
              "coverage": "new",
              "levels": {
                "1": "3 Angaben in zwei Einheiten",
                "2": "5 Angaben inkl. Liter",
                "3": "gleich große Angaben erkennen und gruppieren"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-fehler",
              "title": "Fehler bei Volumenumrechnungen finden",
              "description": "typische Fehler (Faktor 100 statt 1000, falsche Rechenrichtung) erkennen und berichtigen.",
              "coverage": "new",
              "levels": {
                "1": "richtig/falsch entscheiden",
                "2": "fehlerhafte Zeile markieren",
                "3": "korrektes Ergebnis eingeben"
              },
              "typeHint": "Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-gemischt",
              "title": "Längen-, Flächen- und Volumeneinheiten unterscheiden",
              "description": "erkennen, ob eine Längen-, Flächen- oder Volumeneinheit vorliegt, und mit der passenden Umrechnungszahl (10, 100, 1000) umrechnen.",
              "coverage": "new",
              "levels": {
                "1": "Einheiten den drei Größenarten zuordnen",
                "2": "gemischte Umrechnungen in die nächstkleinere Einheit",
                "3": "gemischt inkl. ha, a und Liter"
              },
              "typeHint": "Zuordnen + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "volumeneinheit-rechnen",
              "title": "Mit Volumenangaben in verschiedenen Einheiten rechnen",
              "description": "Volumina erst auf eine gemeinsame Einheit bringen, dann addieren/subtrahieren; einfache Sachaufgaben (Getränke, Atemluft, Tropfen).",
              "coverage": "new",
              "levels": {
                "1": "gleiche Einheiten addieren",
                "2": "benachbarte Einheiten addieren/subtrahieren",
                "3": "Sachaufgabe mit ℓ/mℓ und mehreren Rechenschritten"
              },
              "typeHint": "Zahleingabe mit Einheitenauswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "5-3-volumen-eines-quaders",
          "number": "5.3",
          "title": "Volumen eines Quaders",
          "blocks": [
            {
              "id": "quader-volumen-berechnen",
              "title": "Volumen eines Quaders berechnen",
              "description": "V = a · b · c bei Kantenlängen in derselben Einheit berechnen (auch aus Skizze).",
              "coverage": "new",
              "levels": {
                "1": "kleine einstellige Kantenlängen",
                "2": "zweistellige Kantenlängen",
                "3": "Maße aus beschrifteter Quaderskizze entnehmen"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "quader-volumen-einheiten",
              "title": "Quadervolumen bei verschiedenen Einheiten berechnen",
              "description": "Kantenlängen zuerst in eine gemeinsame Einheit umrechnen, dann das Volumen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "eine Kante in anderer Einheit",
                "2": "drei verschiedene Einheiten",
                "3": "mit Kommazahl-Angabe (z. B. 2,5 cm → 25 mm)"
              },
              "typeHint": "Zahleingabe mit Einheitenauswahl",
              "digital": "gut"
            },
            {
              "id": "quader-volumen-wuerfel",
              "title": "Volumen eines Würfels berechnen",
              "description": "V = a · a · a für gegebene Kantenlänge berechnen.",
              "coverage": "new",
              "levels": {
                "1": "a ≤ 5 cm",
                "2": "a = 10 bzw. in mm",
                "3": "Formel per Auswahl bestimmen und anwenden"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "quader-volumen-kante",
              "title": "Fehlende Kantenlänge aus dem Volumen bestimmen",
              "description": "mit der Umkehroperation c = V : (a · b) die dritte Kante berechnen; auch in Tabellen mit gemischten Einheiten.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Einheiten, kleine Zahlen",
                "2": "Tabelle mit einer fehlenden Größe pro Zeile",
                "3": "gemischte Einheiten in der Tabelle"
              },
              "typeHint": "Zahleingabe / Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "quader-volumen-wuerfelkante",
              "title": "Kantenlänge eines Würfels aus dem Volumen bestimmen",
              "description": "zu Würfelvolumina wie 27, 125, 1000 die Kantenlänge finden.",
              "coverage": "new",
              "levels": {
                "1": "8, 27, 64",
                "2": "125, 1000",
                "3": "große Würfelzahlen oder mit Einheitenwechsel"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "quader-volumen-zerlegungen",
              "title": "Quader mit vorgegebenem Volumen finden",
              "description": "ganzzahlige Kantenlängen angeben, deren Produkt ein vorgegebenes Volumen ergibt.",
              "coverage": "new",
              "levels": {
                "1": "eine Kante vorgegeben",
                "2": "drei Kanten frei wählen",
                "3": "alle Möglichkeiten zählen (Anzahl eingeben)"
              },
              "typeHint": "Zahleingabe (drei Felder, Prüfung über das Produkt)",
              "digital": "gut"
            },
            {
              "id": "quader-volumen-fehler",
              "title": "Fehler bei Volumenberechnungen erkennen",
              "description": "Rechnungen prüfen, bei denen Einheiten nicht angeglichen oder falsch angegeben wurden.",
              "coverage": "new",
              "levels": {
                "1": "richtig/falsch",
                "2": "Fehlerursache auswählen",
                "3": "richtiges Ergebnis eingeben"
              },
              "typeHint": "Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "quader-volumen-sachaufgaben",
              "title": "Sachaufgaben zum Quadervolumen lösen",
              "description": "Volumen von Kartons, Räumen oder Becken berechnen und weiterverwenden (Anzahl hineinpassender Teile, Kosten, Füllhöhe, Luftanteil).",
              "coverage": "new",
              "levels": {
                "1": "Volumen eines Raums berechnen",
                "2": "Anzahl passender Teilquader bestimmen",
                "3": "mehrschrittig mit Liter-Umrechnung oder Restvolumen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "quader-volumen-skalieren",
              "title": "Volumenänderung beim Vervielfachen der Kanten bestimmen",
              "description": "erkennen, um welchen Faktor das Volumen wächst, wenn alle Kanten verdoppelt/verdreifacht werden.",
              "coverage": "new",
              "levels": {
                "1": "konkretes Volumen vor und nach Verdoppeln berechnen",
                "2": "Faktor bei Verdoppeln angeben",
                "3": "Faktor bei Ver-n-fachen allgemein angeben"
              },
              "typeHint": "Zahleingabe / Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "5-4-oberflaecheninhalt-eines-quaders",
          "number": "5.4",
          "title": "Oberflächeninhalt eines Quaders",
          "blocks": [
            {
              "id": "oberflaeche-teilflaechen",
              "title": "Teilflächen eines Quaders berechnen",
              "description": "Flächeninhalte von Grund-, Vorder- und Seitenfläche einzeln bestimmen und den passenden Kanten zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Kantenpaare den Flächen zuordnen",
                "2": "drei Flächeninhalte berechnen",
                "3": "Flächen im Schrägbild bzw. Netz markieren"
              },
              "typeHint": "Tabelle ausfüllen / Zuordnen",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-quader-berechnen",
              "title": "Oberflächeninhalt eines Quaders berechnen",
              "description": "O = 2·a·b + 2·a·c + 2·b·c aus Kantenlängen (Skizze oder Tabelle) berechnen.",
              "coverage": "new",
              "levels": {
                "1": "kleine Kanten, Rechenweg vorstrukturiert",
                "2": "Maße aus Tabelle/Skizze",
                "3": "ohne Zwischenschritte"
              },
              "typeHint": "Zahleingabe mit Einheit (optional Rechenweg-Lücken)",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-einheiten",
              "title": "Oberflächeninhalt bei verschiedenen Einheiten berechnen",
              "description": "Kantenlängen zuerst angleichen, dann O mit passender Flächeneinheit angeben.",
              "coverage": "new",
              "levels": {
                "1": "eine Kante in mm statt cm",
                "2": "drei Einheiten gemischt",
                "3": "mit Kommazahl bzw. Ergebnis in m²"
              },
              "typeHint": "Zahleingabe mit Einheitenauswahl",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-netz",
              "title": "Oberflächeninhalt aus einem Quadernetz bestimmen",
              "description": "benötigte Maße aus einem Netz entnehmen und den Flächeninhalt aller Netzflächen addieren.",
              "coverage": "new",
              "levels": {
                "1": "alle Maße beschriftet",
                "2": "Maße müssen aus anderen Kanten erschlossen werden",
                "3": "zu einem Schrägbild das passende Netz auswählen und O berechnen"
              },
              "typeHint": "Zahleingabe (Netz-Abbildung)",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-wuerfel",
              "title": "Oberflächeninhalt eines Würfels berechnen",
              "description": "O = 6 · a · a anwenden.",
              "coverage": "new",
              "levels": {
                "1": "a ≤ 5 cm",
                "2": "zweistellige Kanten",
                "3": "Kante in anderer Einheit (z. B. 0,5 dm)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-wuerfel-rueckwaerts",
              "title": "Aus dem Würfel-Oberflächeninhalt die Kante bestimmen",
              "description": "O durch 6 teilen und die Kantenlänge über eine Quadratzahl finden.",
              "coverage": "new",
              "levels": {
                "1": "O = 6 bzw. 24",
                "2": "O = 54, 150",
                "3": "große Werte oder Einheitenwechsel"
              },
              "typeHint": "Zahleingabe (zwei Felder: Seitenfläche, Kante)",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-rechenwege",
              "title": "Rechenwege für den Oberflächeninhalt vergleichen",
              "description": "verschiedene gleichwertige Terme (ausklammern, Mantel + Grund/Deckfläche) als richtig erkennen.",
              "coverage": "new",
              "levels": {
                "1": "passende Rechnung zum Quader auswählen",
                "2": "Lücken in einem Rechenweg füllen",
                "3": "alle gleichwertigen Terme markieren"
              },
              "typeHint": "Auswahl (Multiple Choice) / Lücken im Term",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-fehler",
              "title": "Fehler bei Oberflächenberechnungen finden",
              "description": "typische Fehler (Einheiten nicht angeglichen, Faktor 2 vergessen) erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "richtig/falsch",
                "2": "Fehlerart auswählen",
                "3": "korrektes Ergebnis eingeben"
              },
              "typeHint": "Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-offen",
              "title": "Oberflächeninhalt offener Kästen und Sachaufgaben berechnen",
              "description": "nur die tatsächlich vorhandenen Flächen berücksichtigen (z. B. ohne Deckel) und Materialbedarf, auch für viele Stück, in passender Einheit angeben.",
              "coverage": "new",
              "levels": {
                "1": "Kiste ohne Deckel",
                "2": "fünf Flächen mit Umrechnung in dm²",
                "3": "Materialbedarf für viele Stücke in m²"
              },
              "typeHint": "Zahleingabe mit Einheitenauswahl",
              "digital": "gut"
            },
            {
              "id": "oberflaeche-skalieren",
              "title": "Oberflächenänderung beim Vervielfachen der Würfelkante bestimmen",
              "description": "erkennen, dass sich O beim Verdoppeln der Kante vervierfacht.",
              "coverage": "new",
              "levels": {
                "1": "O vor und nach Verdoppeln berechnen",
                "2": "Faktor angeben",
                "3": "Faktor beim Vervierfachen vorhersagen"
              },
              "typeHint": "Zahleingabe / Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "5-5-zusammengesetzte-koerper",
          "number": "5.5",
          "title": "Zusammengesetzte Körper",
          "blocks": [
            {
              "id": "zus-koerper-zerlegen",
              "title": "Volumen durch Zerlegen in Quader berechnen",
              "description": "einen zusammengesetzten Körper in Teilquader aufteilen und deren Volumina addieren.",
              "coverage": "new",
              "levels": {
                "1": "L-Form aus zwei Quadern",
                "2": "drei Teilquader",
                "3": "fehlende Maße erschließen"
              },
              "typeHint": "Zahleingabe (optional Teilvolumina-Lücken)",
              "digital": "eingeschränkt (Maße müssen eindeutig aus einer 3D-Skizze ablesbar sein)"
            },
            {
              "id": "zus-koerper-ergaenzen",
              "title": "Volumen durch Ergänzen zu einem Quader berechnen",
              "description": "den Körper zu einem großen Quader ergänzen und das ergänzte Volumen abziehen.",
              "coverage": "new",
              "levels": {
                "1": "ein ausgeschnittener Würfel",
                "2": "zwei Aussparungen",
                "3": "Treppen- oder U-Form"
              },
              "typeHint": "Zahleingabe (Lücken: Gesamtquader, Ergänzung, Ergebnis)",
              "digital": "eingeschränkt (3D-Skizze nötig)"
            },
            {
              "id": "zus-koerper-methode",
              "title": "Geeignete Methode (Zerlegen/Ergänzen) wählen",
              "description": "entscheiden, welches Verfahren weniger Rechenaufwand erfordert, und das Volumen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Methode auswählen",
                "2": "Methode wählen und Volumen berechnen",
                "3": "Körper mit vielen Stufen"
              },
              "typeHint": "Auswahl + Zahleingabe",
              "digital": "eingeschränkt (Begründung nur per Auswahl prüfbar)"
            },
            {
              "id": "zus-koerper-fehler",
              "title": "Fehler bei zusammengesetzten Körpern finden",
              "description": "falsche Annahmen (z. B. gleiche Teilvolumina) oder Einheitenfehler erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "richtig/falsch",
                "2": "fehlerhaften Schritt markieren",
                "3": "korrektes Volumen eingeben"
              },
              "typeHint": "Fehler finden (Stolperstelle)",
              "digital": "gut"
            },
            {
              "id": "zus-koerper-sachaufgaben",
              "title": "Materialbedarf für zusammengesetzte Objekte berechnen",
              "description": "Volumen von Möbeln, Treppen oder Becken aus Quadern berechnen, auch mit Umrechnung in Liter.",
              "coverage": "new",
              "levels": {
                "1": "zwei Teilquader mit gleichen Einheiten",
                "2": "Einheitenwechsel cm → dm³",
                "3": "mehrere gleiche Bauteile (z. B. Stufen)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "zus-koerper-oberflaeche",
              "title": "Oberflächeninhalt zusammengesetzter Körper berechnen",
              "description": "alle Begrenzungsflächen erfassen, gleich große Flächen nutzen und summieren.",
              "coverage": "new",
              "levels": {
                "1": "L-Körper mit Tabelle der Teilflächen",
                "2": "ohne Hilfe",
                "3": "T- oder U-förmige Körper"
              },
              "typeHint": "Zahleingabe (optional Tabelle der Teilflächen)",
              "digital": "eingeschränkt (verdeckte Flächen müssen aus der Skizze erschließbar sein)"
            },
            {
              "id": "zus-koerper-wuerfelbau-oberflaeche",
              "title": "Oberfläche von Würfelbauten durch Zählen bestimmen",
              "description": "sichtbare Außenquadrate eines Würfelbaus zählen und mit dem Flächeninhalt eines Quadrats multiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "Würfelstange",
                "2": "L- oder T-Baustein aus 4 Würfeln",
                "3": "Kantenlänge ≠ 1 cm (z. B. 2 cm)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zus-koerper-prismen",
              "title": "Volumen von Körpern mit schrägen Flächen durch Umlegen bestimmen",
              "description": "Prismen abtrennen und zu Quadern zusammensetzen bzw. ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "halbierter Quader",
                "2": "Körper mit einer Schräge",
                "3": "Körper mit zwei Schrägen"
              },
              "typeHint": "Zahleingabe",
              "digital": "eingeschränkt (anspruchsvolle 3D-Abbildungen; Ausblick)"
            }
          ]
        },
        {
          "id": "5-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-volumen-quader-aus-wuerfeln",
              "title": "Aus Würfeln Quader bauen",
              "description": "Aus gleich vielen Würfeln lassen sich verschiedene Quader bauen. Welcher braucht am wenigsten Folie, welcher am meisten?",
              "coverage": "new",
              "levels": {
                "1": "8 bis 36 Würfel, alle Quader in einer Tabelle, welcher braucht am wenigsten Folie",
                "2": "24 bis 60 Würfel, kleinste Oberfläche und Anzahl der möglichen Quader",
                "3": "60 bis 180 Würfel, kleinste Oberfläche, Anzahl der Quader und größte Oberfläche"
              },
              "typeHint": "Tabelle mit Zahlenlücken (Oberfläche), Auswahl, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-volumen-bemalter-wuerfel",
              "title": "Der bemalte Würfel",
              "description": "Ein Würfel oder Quader aus kleinen Würfeln wird außen bemalt und zerlegt. Wie viele kleine Würfel haben drei, zwei, eine oder keine bemalte Seite?",
              "coverage": "new",
              "levels": {
                "1": "Würfel aus 3 mal 3 mal 3 bis 9 mal 9 mal 9 kleinen Würfeln",
                "2": "Quader mit Kanten von 3 bis 5",
                "3": "Quader mit Kanten von 3 bis 7, dazu eine Begründung für die 8 Ecken"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücke, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-volumen-wuerfelgebaeude",
              "title": "Würfelgebäude: Volumen und Oberfläche",
              "description": "Aus einer Tabelle der Turmhöhen die Zahl der Würfel und die Oberfläche (mit Boden) bestimmen. Dann den obersten Würfel umsetzen und herausfinden, wie sich die Oberfläche ändert.",
              "coverage": "new",
              "levels": {
                "1": "3 mal 3 Felder, nach dem Umsetzen die neue Oberfläche",
                "2": "4 mal 4 Felder, welches Umsetzen die kleinste Oberfläche gibt",
                "3": "4 mal 4 Felder, wie klein kann die Oberfläche beim Umsetzen werden"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-bauplan-baumeister",
              "title": "Spiel: Bauplan-Baumeister",
              "description": "Auf einem Bauplan aus 4 mal 4 Feldern baust du Türme aus Würfeln. Das Volumen ist die Zahl der Würfel, die Oberfläche zählt alle Außenflächen. Ein Schrägbild zeigt den Bau.",
              "coverage": "new",
              "levels": {
                "1": "genau n Würfel mit genau dieser Oberfläche, die Oberfläche nur 4 Mal messen",
                "2": "genau n Würfel mit der kleinsten möglichen Oberfläche",
                "3": "die Oberfläche wird nicht angezeigt, du bestimmst sie selbst"
              },
              "typeHint": "Spiel (Feld antippen setzt oder nimmt einen Würfel, Schrägbild), allein gegen die App",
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
      "id": "kapitel-6",
      "number": "6",
      "title": "Teilbarkeit",
      "sections": [
        {
          "id": "6-1-teiler-und-vielfache",
          "number": "6.1",
          "title": "Teiler und Vielfache",
          "blocks": [
            {
              "id": "vielfache-bestimmen",
              "title": "Die ersten Vielfachen einer Zahl angeben",
              "description": "die ersten n Vielfachen einer Zahl durch Multiplizieren mit 1, 2, 3, … notieren.",
              "coverage": "new",
              "levels": {
                "1": "Einmaleinszahlen",
                "2": "zweistellige Zahlen",
                "3": "dreistellige Zahlen"
              },
              "typeHint": "Zahleingabe (Reihe von Feldern)",
              "digital": "gut"
            },
            {
              "id": "vielfache-pruefen",
              "title": "Prüfen, ob eine Zahl ein Vielfaches ist",
              "description": "durch Division entscheiden, ob eine Zahl ein Vielfaches einer anderen ist.",
              "coverage": "new",
              "levels": {
                "1": "Einmaleinsbereich",
                "2": "zweistelliger Teiler",
                "3": "dreistellige Zahlen, knapp daneben liegende Nicht-Vielfache"
              },
              "typeHint": "Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "vielfache-folge-erkennen",
              "title": "Aus aufeinanderfolgenden Vielfachen die Grundzahl bestimmen",
              "description": "die Zahl ermitteln, deren Vielfache gegeben sind, und die Reihe fortsetzen.",
              "coverage": "new",
              "levels": {
                "1": "kleine Grundzahl (≤ 10)",
                "2": "Grundzahl 11–15",
                "3": "Grundzahl und nächste drei Vielfache eingeben"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "vielfache-gemeinsame",
              "title": "Gemeinsame Vielfache zweier oder dreier Zahlen finden",
              "description": "Zahlen angeben, die gleichzeitig Vielfache aller vorgegebenen Zahlen sind.",
              "coverage": "new",
              "levels": {
                "1": "zwei Zahlen, eine ist Vielfaches der anderen",
                "2": "zwei teilerfremde Zahlen",
                "3": "drei Zahlen"
              },
              "typeHint": "Zahleingabe (Prüfung per Teilbarkeit) / Kästchen am Zahlenstrahl markieren",
              "digital": "gut"
            },
            {
              "id": "teiler-zeichen",
              "title": "Teilt-Zeichen richtig setzen",
              "description": "entscheiden, ob die erste Zahl die zweite teilt, und | oder ∤ einsetzen.",
              "coverage": "new",
              "levels": {
                "1": "Einmaleinsbereich",
                "2": "zweistellige Dividenden",
                "3": "dreistellige Dividenden mit zweistelligem Teiler"
              },
              "typeHint": "Auswahl (Lücke mit | / ∤)",
              "digital": "gut"
            },
            {
              "id": "teiler-alle-bestimmen",
              "title": "Alle Teiler einer Zahl bestimmen",
              "description": "die vollständige Teilermenge über Teilerpaare ermitteln; auch Anordnungen in gleich große Gruppen oder Rechtecke finden.",
              "coverage": "new",
              "levels": {
                "1": "Zahlen bis 20",
                "2": "Zahlen bis 60",
                "3": "Sachkontext (Gruppen, Rechteckanordnungen) oder Zahl mit vielen Teilern"
              },
              "typeHint": "Mehrfachauswahl aus Zahlenfeld / Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "teiler-primzahlen",
              "title": "Primzahlen erkennen",
              "description": "aus einer Zahlenmenge die Zahlen mit genau zwei Teilern auswählen.",
              "coverage": "new",
              "levels": {
                "1": "Zahlen bis 30",
                "2": "Zahlen bis 100",
                "3": "Zahlen über 100 (z. B. 121, 143 als Fallen)"
              },
              "typeHint": "Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "teiler-gemeinsame",
              "title": "Gemeinsame Teiler von Zahlen bestimmen",
              "description": "alle Zahlen finden, die zwei oder drei gegebene Zahlen ohne Rest teilen.",
              "coverage": "new",
              "levels": {
                "1": "zwei kleine Zahlen",
                "2": "zwei zweistellige Zahlen",
                "3": "drei Zahlen"
              },
              "typeHint": "Mehrfachauswahl / Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "teiler-aussagen",
              "title": "Aussagen über Teiler und Vielfache beurteilen",
              "description": "typische Fehlvorstellungen (0 als Teiler, Teiler immer kleiner, Vielfache und Primzahlen) prüfen und Zusammenhang Teiler/Vielfaches anwenden.",
              "coverage": "new",
              "levels": {
                "1": "Teiler ↔ Vielfaches umformulieren",
                "2": "Stolperstellen-Aussagen",
                "3": "Aussagen mit Gegenbeispiel (Auswahl des passenden Gegenbeispiels)"
              },
              "typeHint": "Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "teiler-vollkommene-zahlen",
              "title": "Arme, reiche und vollkommene Zahlen unterscheiden",
              "description": "echte Teiler addieren und mit der Zahl vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "6 und 8",
                "2": "12, 26, 28, 30",
                "3": "496 nachweisen"
              },
              "typeHint": "Zahleingabe (Teilersumme) + Zuordnen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "streifzug-primfaktorzerlegung",
          "number": "",
          "title": "Streifzug: Primfaktorzerlegung",
          "blocks": [
            {
              "id": "primfaktor-zerlegen",
              "title": "Zahlen in Primfaktoren zerlegen",
              "description": "eine Zahl im Faktorbaum weiter zerlegen, bis nur Primfaktoren übrig sind, und diese sortiert angeben.",
              "coverage": "new",
              "levels": {
                "1": "zweistellige Zahlen",
                "2": "dreistellige Zahlen",
                "3": "verschiedene Startzerlegungen ergänzen, die zum selben Ergebnis führen"
              },
              "typeHint": "Rechenbaum ausfüllen / Zahleingabe (sortierte Faktoren)",
              "digital": "gut"
            },
            {
              "id": "primfaktor-teiler",
              "title": "Teiler aus der Primfaktorzerlegung bestimmen",
              "description": "durch Kombinieren der Primfaktoren alle Teiler einer Zahl finden.",
              "coverage": "new",
              "levels": {
                "1": "Zerlegung mit zwei verschiedenen Primfaktoren",
                "2": "drei Primfaktoren",
                "3": "Zerlegung selbst bestimmen, dann alle Teiler angeben"
              },
              "typeHint": "Mehrfachauswahl / Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "primfaktor-produkt-quotient",
              "title": "Primfaktorzerlegung von Produkten und Quotienten angeben",
              "description": "erkennen, dass sich beim Multiplizieren die Primfaktoren vereinigen und beim Dividieren wegfallen.",
              "coverage": "new",
              "levels": {
                "1": "Produkt zweier kleiner Zahlen",
                "2": "Quotient",
                "3": "Zerlegung ohne Ausrechnen des Produkts/Quotienten angeben"
              },
              "typeHint": "Zahleingabe / Auswahl",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "streifzug-gemeinsame-teiler-gemeinsame-vielfache",
          "number": "",
          "title": "Streifzug: Gemeinsame Teiler – gemeinsame Vielfache",
          "blocks": [
            {
              "id": "ggt-kgv-ggt",
              "title": "Größten gemeinsamen Teiler bestimmen",
              "description": "ggT zweier oder dreier Zahlen über Teilerlisten oder gemeinsame Primfaktoren ermitteln; teilerfremde Zahlen erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Primfaktorzerlegung vorgegeben",
                "2": "zwei zweistellige Zahlen",
                "3": "drei Zahlen oder dreistellige Zahlen"
              },
              "typeHint": "Zahleingabe / Richtig-Falsch (teilerfremd)",
              "digital": "gut"
            },
            {
              "id": "ggt-kgv-kgv",
              "title": "Kleinstes gemeinsames Vielfaches bestimmen",
              "description": "kgV über Vielfachenlisten oder Primfaktorzerlegungen ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "Primfaktorzerlegung vorgegeben",
                "2": "zwei Zahlen ohne Hilfe",
                "3": "drei Zahlen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "ggt-kgv-zahlen-finden",
              "title": "Zahlen zu vorgegebenem ggT oder kgV finden",
              "description": "fehlende Zahlen ergänzen, sodass ein vorgegebener ggT/kgV entsteht; Zusammenhang ggT · kgV = a · b nutzen.",
              "coverage": "new",
              "levels": {
                "1": "eine Lücke, ggT gesucht",
                "2": "eine Lücke, kgV gesucht",
                "3": "kgV aus a, b und ggT berechnen bzw. unmögliche Fälle erkennen"
              },
              "typeHint": "Zahleingabe (Prüfung per Rechnung)",
              "digital": "gut"
            },
            {
              "id": "ggt-kgv-sachaufgaben",
              "title": "Sachaufgaben mit ggT und kgV lösen",
              "description": "erkennen, ob ggT (größte Würfel, gleich große Stücke) oder kgV (gleichzeitige Abfahrt, gemeinsame Runden) gefragt ist, und lösen.",
              "coverage": "new",
              "levels": {
                "1": "Rundenzeiten zweier Läufer",
                "2": "Busabfahrten mit Uhrzeiten",
                "3": "drei Zahlen (Kartonmaße, drei Buslinien)"
              },
              "typeHint": "Auswahl (ggT/kgV) + Zahleingabe bzw. Uhrzeit-Eingabe",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "6-2-teilbarkeitsregeln",
          "number": "6.2",
          "title": "Teilbarkeitsregeln",
          "blocks": [
            {
              "id": "teilbarkeit-endziffer",
              "title": "Teilbarkeit durch 2, 5 und 10 an der Endziffer erkennen",
              "description": "für Zahlen entscheiden, durch welche der Zahlen 2, 5, 10 sie teilbar sind.",
              "coverage": "new",
              "levels": {
                "1": "dreistellige Zahlen, nur eine Regel",
                "2": "alle drei Regeln gleichzeitig",
                "3": "Zuordnung zu „durch 2 und 5“ / „weder noch“"
              },
              "typeHint": "Tabelle ankreuzen (Mehrfachauswahl) / Zuordnen",
              "digital": "gut"
            },
            {
              "id": "teilbarkeit-zahlen-bilden",
              "title": "Zahlen mit vorgegebener Teilbarkeit bilden",
              "description": "aus gegebenen Ziffern alle Zahlen bilden bzw. alle Zahlen eines Bereichs finden, die durch 2, 5 oder 10 teilbar sind.",
              "coverage": "new",
              "levels": {
                "1": "durch 10",
                "2": "durch 5",
                "3": "durch 2 und 5 gleichzeitig mit Ziffernvorgabe"
              },
              "typeHint": "Mehrfachauswahl / Zahleingabe (Liste)",
              "digital": "gut"
            },
            {
              "id": "teilbarkeit-quersumme",
              "title": "Teilbarkeit durch 3 mit der Quersumme prüfen",
              "description": "Quersumme berechnen und daraus auf Teilbarkeit durch 3 schließen.",
              "coverage": "new",
              "levels": {
                "1": "zweistellige Zahlen",
                "2": "vierstellige Zahlen",
                "3": "sechsstellige Zahlen ohne Quersummen-Feld"
              },
              "typeHint": "Zahleingabe (Quersumme) + Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "teilbarkeit-ziffer-ergaenzen",
              "title": "Ziffern ergänzen, sodass eine Zahl teilbar ist",
              "description": "fehlende End- oder Mittelziffern einsetzen, damit die Zahl durch 2, 3, 5 oder mehrere davon teilbar ist.",
              "coverage": "new",
              "levels": {
                "1": "Endziffer für 2 oder 5",
                "2": "Endziffer für 3",
                "3": "Ziffer für 3 und 5 zugleich bzw. zwei Lücken"
              },
              "typeHint": "Mehrfachauswahl der möglichen Ziffern",
              "digital": "gut"
            },
            {
              "id": "teilbarkeit-summenregel",
              "title": "Teilbarkeit mit der Summenregel begründen",
              "description": "eine Zahl in Summanden zerlegen, die jeweils durch die Teilerzahl teilbar sind.",
              "coverage": "new",
              "levels": {
                "1": "Zerlegung mit Vielfachem von 10·Teiler vorgegeben",
                "2": "zweiten Summanden ergänzen",
                "3": "vollständige Zerlegung für vierstellige Zahl"
              },
              "typeHint": "Lücken im Text (Zerlegung ergänzen)",
              "digital": "gut"
            },
            {
              "id": "teilbarkeit-regeln-pruefen",
              "title": "Falsche Teilbarkeitsregeln widerlegen",
              "description": "vermeintliche Regeln (z. B. Endziffer bei 4, Quersumme bei 5) mit Gegenbeispielen prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Richtig/Falsch zur Regel",
                "2": "passendes Gegenbeispiel auswählen",
                "3": "eigenes Gegenbeispiel eingeben (automatisch geprüft)"
              },
              "typeHint": "Fehler finden (Stolperstelle) / Auswahl des Gegenbeispiels",
              "digital": "gut"
            },
            {
              "id": "teilbarkeit-4-und-9",
              "title": "Teilbarkeit durch 4 und 9 prüfen",
              "description": "die letzten beiden Ziffern (4) bzw. die Quersumme (9) nutzen.",
              "coverage": "new",
              "levels": {
                "1": "relevante zweistellige Endzahl angeben",
                "2": "Teilbarkeit durch 4 entscheiden",
                "3": "Teilbarkeit durch 9 bei großen Zahlen"
              },
              "typeHint": "Richtig/Falsch / Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "6-3-zahlenfolgen",
          "number": "6.3",
          "title": "Zahlenfolgen",
          "blocks": [
            {
              "id": "zahlenfolge-vorschrift-anwenden",
              "title": "Zahlenfolgen nach Vorschrift fortsetzen",
              "description": "ausgehend von Startwert und Rechenvorschrift (addieren, multiplizieren, wachsende Summanden) die nächsten Zahlen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "konstant addieren",
                "2": "konstant multiplizieren",
                "3": "wachsende oder abwechselnde Summanden"
              },
              "typeHint": "Zahleingabe (Reihe von Feldern)",
              "digital": "gut"
            },
            {
              "id": "zahlenfolge-muster-erkennen",
              "title": "Muster einer Zahlenfolge erkennen und fortsetzen",
              "description": "die Vorschrift einer gegebenen Folge bestimmen und die nächsten Glieder angeben.",
              "coverage": "new",
              "levels": {
                "1": "+d-Folgen",
                "2": "·k-Folgen",
                "3": "wechselnde Operationen oder wachsende Faktoren"
              },
              "typeHint": "Auswahl der Vorschrift + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zahlenfolge-bilderfolge",
              "title": "Zahlenfolgen in Bilderfolgen erkennen",
              "description": "Punkt- oder Würfelmuster auszählen, die zugehörige Zahlenfolge angeben und fortsetzen.",
              "coverage": "new",
              "levels": {
                "1": "lineare Punktmuster",
                "2": "Quadratzahlmuster",
                "3": "sichtbare Quadrate bei Würfeltürmen/-mauern"
              },
              "typeHint": "Zahleingabe (mit Abbildung)",
              "digital": "gut"
            },
            {
              "id": "zahlenfolge-rechnung-schritt",
              "title": "Glieder einer Folge über eine Rechnung berechnen",
              "description": "Rechenausdrücke wie „Start + Schritt · d“ zuordnen und damit das 10., 20. oder 100. Glied bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "fehlende Rechnung für den nächsten Schritt ergänzen",
                "2": "10. Glied berechnen",
                "3": "50. bzw. 100. Glied oder falschen Rechenausdruck erkennen"
              },
              "typeHint": "Zuordnen (Rechnung ↔ Schritt) + Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zahlenfolge-dreieckszahlen",
              "title": "Dreieckszahlen bestimmen",
              "description": "Dreieckszahlen fortsetzen und Eigenschaften (Summe zweier aufeinanderfolgender = Quadratzahl) nutzen.",
              "coverage": "new",
              "levels": {
                "1": "nächste drei Dreieckszahlen",
                "2": "Vorschrift auswählen und 10. Dreieckszahl angeben",
                "3": "Dreieckszahlen zu gegebener Quadratzahl finden"
              },
              "typeHint": "Zahleingabe / Richtig-Falsch",
              "digital": "gut"
            },
            {
              "id": "zahlenfolge-summenfolge-pruefen",
              "title": "Summenfolgen erkennen",
              "description": "prüfen, ob jede Zahl die Summe der beiden vorherigen ist.",
              "coverage": "new",
              "levels": {
                "1": "Fibonacci-Anfang",
                "2": "fehlerhafte Folge mit einer falschen Zahl",
                "3": "falsche Stelle markieren"
              },
              "typeHint": "Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "zahlenfolge-summenfolge-berechnen",
              "title": "Summenfolgen berechnen und Lücken füllen",
              "description": "aus zwei Startzahlen die Folge berechnen bzw. fehlende Glieder rückwärts erschließen.",
              "coverage": "new",
              "levels": {
                "1": "fünf Glieder aus zwei Startzahlen",
                "2": "eine mittlere Lücke",
                "3": "Startzahlen aus späteren Gliedern rückwärts bestimmen"
              },
              "typeHint": "Zahleingabe (Lückenfolge)",
              "digital": "gut"
            },
            {
              "id": "zahlenfolge-summenfolge-startzahl",
              "title": "Einfluss der Startzahlen auf Summenfolgen untersuchen",
              "description": "erkennen, wie sich das 5. Glied bei Änderung der ersten Startzahl ändert, und damit Folgen mit Zielwert finden.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle vervollständigen",
                "2": "Änderung des 5. Glieds angeben",
                "3": "Startzahl für vorgegebenes 5. Glied bestimmen"
              },
              "typeHint": "Tabelle ausfüllen + Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "6-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-teil-fehlende-ziffer",
              "title": "Fehlende Ziffer",
              "description": "Eine fehlende Ziffer so ergänzen, dass eine Zahl durch 3 oder 9 teilbar ist. Danach Zahlen nennen, die zwei Regeln zugleich erfüllen, oder die kleinste und die größte passende Zahl finden.",
              "coverage": "new",
              "levels": {
                "1": "dreistellige Zahl mit einer fehlenden Ziffer, durch 3 oder 9 teilbar, dazu wie viele Ziffern passen",
                "2": "drei verschiedene Zahlen, durch zwei Zahlen zugleich teilbar, mit lauter verschiedenen Ziffern",
                "3": "kleinste und größte drei- oder vierstellige Zahl mit Bedingung"
              },
              "typeHint": "Zahlenlücken mit Bedingung (alle passenden Ziffern oder Zahlen sind richtig), Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-teil-wer-bin-ich",
              "title": "Wer bin ich? Zahlenrätsel",
              "description": "Aus Aussagen wie „durch 6 und durch 8 teilbar, Quersumme 9“ die eine passende Zahl finden. Wer eine Aussage übersieht, bekommt gezeigt, welche nicht passt.",
              "coverage": "new",
              "levels": {
                "1": "ein Rätsel mit drei Aussagen, Zahlen bis 100",
                "2": "zwei Rätsel mit vier Aussagen, Zahlen bis 200",
                "3": "zwei Rätsel mit vier Aussagen, auch „nicht durch … teilbar“, Zahlen bis 500"
              },
              "typeHint": "Zahlenlücke",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-teil-lampen",
              "title": "Die Lampen",
              "description": "Eine Klasse schaltet Lampen um: Kind 1 jede, Kind 2 jede zweite und so weiter. Welche Lampen leuchten am Ende? Dahinter steckt die Anzahl der Teiler.",
              "coverage": "new",
              "levels": {
                "1": "12 bis 36 Lampen, Teiler zählen, an oder aus, wie viele leuchten",
                "2": "40 bis 90 Lampen, mit Begründung",
                "3": "90 bis 200 Lampen, mit Begründung"
              },
              "typeHint": "Zahlenlücken, Auswahl im Text (an oder aus), Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-teil-zwei-regeln",
              "title": "Zwei Regeln, derselbe Anfang",
              "description": "Zwei Kinder setzen dieselbe Zahlenfolge mit verschiedenen Regeln fort. Beide Folgen ausrechnen und erkennen, dass wenige Zahlen eine Folge nicht festlegen.",
              "coverage": "new",
              "levels": {
                "1": "Anfang 1, 2, 4 (Vielfaches von a): Verdoppeln gegen wachsende Unterschiede, je eine Zahl",
                "2": "Verdoppeln, Verdreifachen oder Vervierfachen gegen wachsende Unterschiede, je zwei Zahlen",
                "3": "je drei Zahlen, dazu die Frage, was das Beispiel zeigt"
              },
              "typeHint": "Zahlenlücken, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-teilerjagd",
              "title": "Spiel: Teilerjagd",
              "description": "Zahlen von 1 bis N liegen auf der Tafel. Nimm eine Zahl und bekomme sie als Punkte, dein Gegner bekommt ihre Teiler, die noch da sind. Gewählt werden darf nur eine Zahl, zu der noch ein Teiler liegt. Geht kein Zug mehr, zählen die übrigen Zahlen für niemanden. Wer mehr Punkte hat, gewinnt.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Zahl antippen und nehmen), gegen die App oder zu zweit an zwei Tablets",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-teiler-bingo",
              "title": "Spiel: Teiler-Bingo",
              "description": "Auf der Karte stehen Zahlen. Die App nennt einen Hinweis wie „teilbar durch 3 und durch 4“. Tippe die Zahl an, die genau passt, und fülle eine Reihe. Manchmal passt keine Zahl der Karte.",
              "coverage": "new",
              "levels": {
                "1": "Endziffernregeln (2, 5, 10) und Stellenzahl",
                "2": "Quersumme und Endstücke (3, 4, 6, 9)",
                "3": "vierstellige Zahlen, drei Bedingungen, auch 8 und 12, zwei Reihen"
              },
              "typeHint": "Spiel (Zahl auf der Karte antippen), allein",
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
      "id": "kapitel-7",
      "number": "7",
      "title": "Brüche und Dezimalzahlen",
      "sections": [
        {
          "id": "7-1-anteile-von-einem-ganzen-brueche",
          "number": "7.1",
          "title": "Anteile von einem Ganzen – Brüche",
          "blocks": [
            {
              "id": "bruch-anteil-ablesen",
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
              "id": "bruch-anteil-faerben",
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
              "id": "bruch-darstellung-pruefen",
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
              "id": "bruch-ergaenzen-ganzes",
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
              "id": "bruch-stammbrueche-vergleichen",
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
              "id": "bruch-ganzes-rekonstruieren",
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
              "id": "bruch-anteil-sachsituation",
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
          "id": "streifzug-triff-den-bruch",
          "number": "",
          "title": "Streifzug: Triff den Bruch",
          "blocks": [
            {
              "id": "bruch-spielfeld-anteile",
              "title": "Flächenanteile auf dem Spielfeld bestimmen",
              "description": "Anteil zusammenhängender gleichfarbiger Flächen an der Gesamtfläche als Bruch angeben.",
              "coverage": "new",
              "levels": {
                "1": "Rechtecke aus wenigen Kästchen",
                "2": "unregelmäßige Flächen",
                "3": "Bruch zusätzlich kürzen"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "bruch-spielfeld-max-min",
              "title": "Gewinner nach Max-/Min-Regel ermitteln",
              "description": "In einer Spielsituation entscheiden, welche Münze den größten bzw. kleinsten Flächenanteil belegt.",
              "coverage": "new",
              "levels": {
                "1": "alle Münzen auf eindeutigen Flächen",
                "2": "Münze auf Grenze (kleinerer/größerer Anteil zählt)",
                "3": "mehrere Grenzfälle, Max- und Min-Regel im Wechsel"
              },
              "typeHint": "Auswahl (Single Choice)",
              "digital": "gut (das Münzschnippen selbst bleibt analog)"
            }
          ],
          "optional": true
        },
        {
          "id": "7-2-unechte-brueche-und-gemischte-zahlen",
          "number": "7.2",
          "title": "Unechte Brüche und gemischte Zahlen",
          "blocks": [
            {
              "id": "gemischt-echt-unecht",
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
              "id": "gemischt-bild-ablesen",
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
              "id": "gemischt-in-unecht",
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
              "id": "gemischt-aus-unecht",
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
              "id": "gemischt-natuerliche-zahl",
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
              "id": "gemischt-luecken",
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
              "id": "gemischt-bis-ganzes",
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
              "id": "gemischt-darstellung-pruefen",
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
          "id": "7-3-brueche-erweitern-und-kuerzen",
          "number": "7.3",
          "title": "Brüche erweitern und kürzen",
          "blocks": [
            {
              "id": "erweitern-kuerzen-bild",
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
              "id": "erweitern-mit-zahl",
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
              "id": "kuerzen-mit-zahl",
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
              "id": "kuerzen-vollstaendig",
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
              "id": "erweitern-kuerzen-zielnenner",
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
              "id": "erweitern-kuerzen-luecken",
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
              "id": "erweitern-gleichwertig-pruefen",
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
              "id": "kuerzen-fehler-finden",
              "title": "Kürzungsfehler finden",
              "description": "Fehlerhafte Kürzungen (z. B. nur Zähler gekürzt, nicht vollständig gekürzt) erkennen und berichtigen; nicht kürzbare Brüche auswählen.",
              "coverage": "new",
              "levels": {
                "1": "nicht vollständig gekürzt",
                "2": "nur Zähler/Nenner verändert",
                "3": "alle unkürzbaren echten Brüche mit Nenner 12 auswählen"
              },
              "typeHint": "Fehler finden (Stolperstelle), Auswahl (Multiple Choice)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "7-4-brueche-vergleichen-und-ordnen",
          "number": "7.4",
          "title": "Brüche vergleichen und ordnen",
          "blocks": [
            {
              "id": "bruch-vergleich-bild",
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
              "id": "bruch-vergleich-hauptnenner",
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
              "id": "bruch-vergleich-ordnen",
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
              "id": "bruch-zahlenstrahl-ablesen",
              "title": "Brüche am Zahlenstrahl ablesen",
              "description": "Markierte Punkte als Bruch (auch zwei gleichwertige Brüche oder gemischte Zahl) angeben.",
              "coverage": "new",
              "levels": {
                "1": "Einteilung in Viertel/Fünftel",
                "2": "zwei gleichwertige Brüche pro Punkt",
                "3": "Zahlenstrahl über 1 hinaus, gemischte Zahlen"
              },
              "typeHint": "Zahleingabe (Bruchfeld)",
              "digital": "gut"
            },
            {
              "id": "bruch-zahlenstrahl-eintragen",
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
              "id": "bruch-vergleich-benchmark",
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
              "id": "bruch-vergleich-gemischt",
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
              "id": "bruch-vergleich-zwischen",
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
          "id": "7-5-brueche-als-quotienten",
          "number": "7.5",
          "title": "Brüche als Quotienten",
          "blocks": [
            {
              "id": "quotient-verteilen",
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
              "id": "quotient-bruch-schreiben",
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
              "id": "quotient-gemischt-division",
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
              "id": "quotient-null",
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
              "id": "quotient-situation-zuordnen",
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
          "id": "7-6-anteile-von-mehreren-ganzen-anteile-von-groessen",
          "number": "7.6",
          "title": "Anteile von mehreren Ganzen – Anteile von Größen",
          "blocks": [
            {
              "id": "anteil-groesse-berechnen",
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
              "id": "anteil-strecke",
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
              "id": "anteil-bruch-als-masszahl",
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
              "id": "anteil-in-groessere-einheit",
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
              "id": "anteil-bruch-bestimmen",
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
              "id": "anteil-vergleichen",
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
              "id": "anteil-sachaufgaben",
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
              "id": "anteil-ganzes-bestimmen",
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
          "id": "7-7-dezimalzahlen",
          "number": "7.7",
          "title": "Dezimalzahlen",
          "blocks": [
            {
              "id": "dezimal-stellenwerttafel",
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
              "id": "dezimal-in-bruch",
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
              "id": "dezimal-zehnerbruch",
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
              "id": "dezimal-aus-bruch",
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
              "id": "dezimal-gleiche-zahlen",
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
              "id": "dezimal-nullen",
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
              "id": "dezimal-groessen",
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
          "id": "7-8-dezimalzahlen-vergleichen-und-ordnen",
          "number": "7.8",
          "title": "Dezimalzahlen vergleichen und ordnen",
          "blocks": [
            {
              "id": "dezimal-vergleich-zeichen",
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
              "id": "dezimal-vergleich-ordnen",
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
              "id": "dezimal-vergleich-nachbarzehntel",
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
              "id": "dezimal-zahlenstrahl-ablesen",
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
              "id": "dezimal-zahlenstrahl-eintragen",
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
              "id": "dezimal-vergleich-zwischen",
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
              "id": "dezimal-komma-setzen",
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
              "id": "dezimal-vergleich-fehler",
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
          "id": "7-9-abbrechende-und-periodische-dezimalzahlen",
          "number": "7.9",
          "title": "Abbrechende und periodische Dezimalzahlen",
          "blocks": [
            {
              "id": "periodisch-division-abbrechend",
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
              "id": "periodisch-schreibweise",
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
              "id": "periodisch-umwandeln",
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
              "id": "periodisch-abbrechend-entscheiden",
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
              "id": "periodisch-zuordnen",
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
              "id": "periodisch-muster",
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
              "id": "periodisch-vergleichen",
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
          "id": "streifzug-unendliche-dezimalzahlen-in-brueche-umwandeln",
          "number": "",
          "title": "Streifzug: Unendliche Dezimalzahlen in Brüche umwandeln",
          "blocks": [
            {
              "id": "periodisch-in-bruch",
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
              "id": "periodisch-neuntel-regel",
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
              "id": "periodisch-siebtel",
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
          "id": "7-10-prozente",
          "number": "7.10",
          "title": "Prozente",
          "blocks": [
            {
              "id": "prozent-anteil-bild",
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
              "id": "prozent-hundertstel",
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
              "id": "prozent-aus-bruch",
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
              "id": "prozent-in-bruch",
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
              "id": "prozent-schreibweisen-zuordnen",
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
              "id": "prozent-von-groesse",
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
              "id": "prozent-anteil-bestimmen",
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
              "id": "prozent-strecke-schaetzen",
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
          "id": "7-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-dezimal-dazwischen",
              "title": "Dazwischen gibt es immer noch eine",
              "description": "Drei verschiedene Dezimalzahlen zwischen zwei Nachbarn nennen, dann zwischen zwei von ihnen noch eine, und erkennen, dass es nie ein Ende gibt.",
              "coverage": "new",
              "levels": {
                "1": "zwischen zwei Zahlen mit einer Nachkommastelle (0,3 und 0,4)",
                "2": "mit zwei Nachkommastellen, dazu eine weitere Zahl dazwischen",
                "3": "mit drei Nachkommastellen oder 0,999 und 1, dazu die Frage nach der größten Zahl unter der Grenze"
              },
              "typeHint": "Zahlenlücken mit Bedingung (jede Zahl im Bereich, alle verschieden), Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-dezimal-quadrat",
              "title": "Das magische Dezimalquadrat",
              "description": "Die Dezimalzahlen 0,1 bis 0,9 (oder ähnliche Reihen) so in ein Quadrat legen, dass alle Zeilen, Spalten und Diagonalen dieselbe Summe haben. Erst die Summe bestimmen, dann das Quadrat ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "fünf Felder sind vorgegeben",
                "2": "vier Felder sind vorgegeben",
                "3": "nur drei Felder sind vorgegeben, die Mitte fehlt"
              },
              "typeHint": "Zahlenlücke, Tabelle mit Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-anteil-bonbons",
              "title": "Süßigkeiten teilen: Bruchteile von Anzahlen, auch rückwärts",
              "description": "Wie viele bleiben übrig, wenn zwei Kinder Bruchteile essen? Und wie viele waren es vorher, wenn nur der Rest oder ein Teil bekannt ist?",
              "coverage": "new",
              "levels": {
                "1": "zwei Bruchteile von 24 bis 120, wie viele bleiben",
                "2": "ein Bruchteil ist bekannt, die ganze Zahl gesucht",
                "3": "zweiter Bruchteil vom Rest, am Ende bleibt eine Anzahl, rückwärts bis zum Anfang"
              },
              "typeHint": "Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-anteil-faerben",
              "title": "Anteile färben",
              "description": "In einem Rechteck aus Kästchen Bruchteile färben: einzeln, zusammen oder ein Bruchteil von einem Bruchteil. Die App prüft die Anzahl der gefärbten Kästchen.",
              "coverage": "new",
              "levels": {
                "1": "zwei einzelne Bruchteile von 12 bis 36 Kästchen",
                "2": "zwei Bruchteile zusammen (zum Beispiel die Hälfte und ein Viertel)",
                "3": "die Hälfte von drei Vierteln und ähnliche Bruchteile von Bruchteilen"
              },
              "typeHint": "Kästchen färben (Anzahl wird geprüft)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-dezimal-periode",
              "title": "Das Muster der Neuntel, Elftel und Siebtel",
              "description": "Brüche mit Neuntel, Elftel und Siebtel als Dezimalzahlen entdecken, die Periode erkennen und die Ziffer an einer weit entfernten Stelle bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "k/9, k/3 und k/6 (auch mit einer Ziffer vor der Periode), Ziffer an einer Stelle bis 60",
                "2": "k/11 (zwei Ziffern wiederholen sich), Ziffer an einer Stelle bis 51",
                "3": "k/7 (sechs Ziffern wiederholen sich), Länge der Periode und Ziffer an einer Stelle bis 99"
              },
              "typeHint": "Zahlenlücken (Ziffern)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-bruch-memory",
              "title": "Spiel: Bruch-Memory",
              "description": "Decke Karten auf und finde, was zusammengehört: Bild, Bruch, Dezimalzahl und Prozent. Ohne Zeitdruck.",
              "coverage": "new",
              "levels": {
                "1": "Bild und Bruch, 6 Paare",
                "2": "Bruch und Dezimalzahl, 8 Paare, auch Hundertstel",
                "3": "Bild, Bruch, Dezimalzahl und Prozent, 5 Vierergruppen"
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
    }
  ]
};
