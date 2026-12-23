// AUTOMATISCH ERZEUGT aus docs/KATALOG-KLASSE-7.md – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.
// Nur Struktur, Titel und eigene Kurzbeschreibungen.
import type { Book } from "./types";

export const klasse7: Book = {
  "id": "klasse-7",
  "title": "Mathematik Klasse 7",
  "grade": 7,
  "chapters": [
    {
      "id": "f7-kapitel-1",
      "number": "1",
      "title": "Zuordnungen",
      "sections": [
        {
          "id": "f7-1-1-zuordnungen",
          "number": "1.1",
          "title": "Zuordnungen",
          "blocks": [
            {
              "id": "zuord-groessen-benennen",
              "title": "Ausgangsgröße und zugeordnete Größe benennen",
              "description": "Aus einer kurzen Situation erkennen, welche Größe der Ausgangswert und welche der zugeordnete Wert ist, und die Zuordnung in Pfeilschreibweise angeben.",
              "coverage": "new",
              "levels": {
                "1": "zwei Größen, Richtung ergibt sich aus der Frage (Anzahl Kugeln Eis → Preis)",
                "2": "drei Größen zur Auswahl, eine gehört nicht dazu",
                "3": "Reihenfolge im Text umgekehrt zur Zuordnung, zu einer Frage die passende Zuordnung wählen"
              },
              "typeHint": "Lückentext „☐ → ☐“ mit Auswahl aus Größen-Kärtchen",
              "digital": "gut"
            },
            {
              "id": "zuord-wertepaare-ablesen",
              "title": "Wertepaare aus Darstellungen ablesen",
              "description": "Aus Wertetabelle, Pfeildarstellung, Säulendiagramm oder Wortvorschrift Wertepaare (x | y) angeben.",
              "coverage": "new",
              "levels": {
                "1": "Wertetabelle, Wert steht direkt da",
                "2": "Säulendiagramm mit Achsenschritt 2 oder 5 bzw. Pfeilbild",
                "3": "Wortvorschrift mit Sonderregel (Höchstbetrag pro Tag, „jede angefangene halbe Stunde“)"
              },
              "typeHint": "Zahleingabe in Wertepaar-Lücken (☐ | ☐)",
              "digital": "gut"
            },
            {
              "id": "zuord-tabelle-vorschrift",
              "title": "Wertetabellen nach einer Wortvorschrift ausfüllen",
              "description": "Zu einer Vorschrift (Preis je Einheit, Grundpreis plus Zuschlag, angefangene Zeiteinheiten, Höchstbetrag) die Tabelle vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "fester Preis pro Stück, 4–5 Spalten",
                "2": "Grundpreis plus Betrag je weitere Einheit (Nahverkehrszonen), mit Höchstbetrag",
                "3": "angefangene Zeiteinheiten (Tretboot je angefangene halbe Stunde) oder günstigster Preis bei Staffelpreisen (1 Fahrt 3 €, 3 Fahrten 8 €)"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "zuord-darstellung-wechseln",
              "title": "Zwischen Darstellungsformen wechseln",
              "description": "Eine Zuordnung aus Säulen-, Balken- oder Kreisdiagramm in eine Wertetabelle übertragen bzw. gleichwertige Darstellungen einander zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Säulendiagramm → Tabelle",
                "2": "Balkendiagramm mit Zwischenwerten, Tabelle ↔ Wortvorschrift zuordnen",
                "3": "Kreisdiagramm mit Anteilen (½, ¼, ⅛ von 24 oder 32 Kindern) → Anzahlen"
              },
              "typeHint": "Tabelle ausfüllen bzw. Zuordnen (Tabelle ↔ Diagramm ↔ Wortvorschrift)",
              "digital": "gut"
            },
            {
              "id": "zuord-doppelskala",
              "title": "An einer Doppelskala umrechnen",
              "description": "Werte an zwei parallelen Skalen (Euro ↔ Pfund, Meilen ↔ Kilometer) ablesen und damit eine Tabelle anlegen.",
              "coverage": "new",
              "levels": {
                "1": "Werte auf beschrifteten Teilstrichen",
                "2": "Werte zwischen den Beschriftungen, Tabelle mit 4 Wertepaaren",
                "3": "über die Skala hinaus hochrechnen (200 £, 1400 €)"
              },
              "typeHint": "Doppelskala (zwei gekoppelte Zahlenstrahlen) mit Lücken",
              "digital": "gut"
            },
            {
              "id": "zuord-rueckwaerts",
              "title": "Rückwärts aus der Tabelle schließen",
              "description": "Mit einer Wertetabelle zu einem zugeordneten Wert den passenden Ausgangswert finden (Wie viele Zonen für 6 €? Wie viele Bücher für 30 cm?).",
              "coverage": "new",
              "levels": {
                "1": "Wert steht in der Tabelle",
                "2": "„höchstens“-Fragen (Wert liegt zwischen zwei Tabellenwerten)",
                "3": "Tabelle muss erst fortgesetzt werden (Münzstapel 2 mm je Münze → Anzahl für 5 cm)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zuord-darstellung-fehler",
              "title": "Fehler in Darstellungen einer Zuordnung finden",
              "description": "Tabelle und Diagramm vergleichen und Unstimmigkeiten erkennen (Säule passt nicht zum Wert, Achsen vertauscht, Summe passt nicht zur Klassengröße).",
              "coverage": "new",
              "levels": {
                "1": "ein falscher Tabellenwert",
                "2": "Säulenhöhe passt nicht zur Tabelle",
                "3": "Zuordnungsrichtung vertauscht oder Gesamtzahl passt nicht (Stolperstelle Geschwisteranzahl)"
              },
              "typeHint": "fehlerhafte Stelle antippen, Begründung als Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-1-2-grafische-darstellung-von-zuordnungen",
          "number": "1.2",
          "title": "Grafische Darstellung von Zuordnungen",
          "blocks": [
            {
              "id": "graph-werte-ablesen",
              "title": "Werte an einem Graphen ablesen",
              "description": "Zu einem Ausgangswert den zugeordneten Wert ablesen und umgekehrt, auch zwischen den Messpunkten.",
              "coverage": "new",
              "levels": {
                "1": "x → y, Werte auf Gitterlinien",
                "2": "Zwischenwerte (3:30 Uhr), Toleranz ein halber Achsenschritt",
                "3": "y → x mit zwei Lösungen („Zu welchen Zeitpunkten lag der Schnee 12 cm hoch?“), zwei Zahlfelder"
              },
              "typeHint": "Koordinatensystem mit Graph und beschrifteten Achsen, Zahleingabe mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "graph-punkte-eintragen",
              "title": "Graphen aus einer Wertetabelle zeichnen",
              "description": "Die Wertepaare einer Tabelle als Punkte eintragen, bei Bedarf nach passender Achseneinteilung.",
              "coverage": "new",
              "levels": {
                "1": "Achsen vorgegeben, 4–5 ganzzahlige Wertepaare",
                "2": "Achsenschritte 2, 5 oder 10, Uhrzeiten auf der x-Achse",
                "3": "Achseneinteilung aus einer Auswahl wählen, 7–9 Wertepaare (Höhenprofil einer Wanderung)"
              },
              "typeHint": "Punkte im Koordinatensystem setzen (rastet auf Gitter, ohne Koordinatenanzeige); schwer zusätzlich Achsenschritt wählen",
              "digital": "gut"
            },
            {
              "id": "graph-verlauf-beschreiben",
              "title": "Den Verlauf eines Graphen beschreiben",
              "description": "Höchsten und tiefsten Punkt sowie Bereiche benennen, in denen der Graph steigt, fällt oder gleich bleibt.",
              "coverage": "new",
              "levels": {
                "1": "Maximum und Minimum ablesen",
                "2": "Zeitraum eines Anstiegs oder Abfalls angeben",
                "3": "steilstes Stück finden, Zeitraum über einer Schwelle (Hochwassermarke 12 m)"
              },
              "typeHint": "Lückentext mit Zahlfeldern und Auswahl (steigt / fällt / bleibt gleich)",
              "digital": "gut"
            },
            {
              "id": "graph-verbinden-entscheiden",
              "title": "Entscheiden, ob Punkte verbunden werden dürfen",
              "description": "Prüfen, ob es zwischen den Messpunkten sinnvolle Zwischenwerte gibt (Temperatur ja, Geburten pro Jahr nein).",
              "coverage": "new",
              "levels": {
                "1": "eindeutige Beispiele (Uhrzeit → Temperatur; Anzahl Stifte → Preis)",
                "2": "gemischte Sachkontexte, passende Begründung wählen",
                "3": "Treppengraph (Parkgebühr je angefangene Stunde) gegen Linie, passendes Diagramm wählen"
              },
              "typeHint": "Auswahl (verbinden / nicht verbinden) mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "graph-geschichte-zuordnen",
              "title": "Graph und Geschichte einander zuordnen",
              "description": "Weg-Zeit-, Geschwindigkeits-Zeit- oder Füllgraphen zu passenden Beschreibungen (Gassigehen mit Pause, Radtour mit Berg, Aquarium füllen) zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "2 Graphen und 2 Texte mit deutlichen Unterschieden (Pause = waagerechtes Stück)",
                "2": "3 Paare mit Hin- und Rückweg",
                "3": "Füllgraphen zu 4 Gefäßformen bzw. Geschwindigkeits-Zeit-Graph einer Radtour"
              },
              "typeHint": "Zuordnen (Graph ↔ Text)",
              "digital": "gut"
            },
            {
              "id": "graph-darstellung-pruefen",
              "title": "Passenden Graphen zu einer Tabelle erkennen",
              "description": "Prüfen, welcher gezeichnete Graph die Tabelle richtig darstellt (Achseneinteilung, Punkte verbunden oder nicht).",
              "coverage": "new",
              "levels": {
                "1": "ein Graph mit falschem Punkt",
                "2": "ungleichmäßige Achseneinteilung",
                "3": "Missverständnis durch Linie bei Stundenwerten („um 9:30 Uhr fuhren 100 Autos“)"
              },
              "typeHint": "Auswahl aus 3 Graphen, Fehlerbegründung als Auswahl",
              "digital": "gut"
            },
            {
              "id": "graph-zwei-vergleichen",
              "title": "Zwei Graphen vergleichen",
              "description": "Zwei Graphen im selben Koordinatensystem auswerten (Wettlauf, Temperaturen zweier Orte): Wer liegt vorn, wann sind die Werte gleich, wie groß ist der Unterschied?",
              "coverage": "new",
              "levels": {
                "1": "Wer liegt bei x vorn?",
                "2": "Schnittpunkt ablesen (Wann gleichauf?)",
                "3": "Unterschied bei gegebenem x angeben, Reporterbeschreibung aus Satzkärtchen ordnen"
              },
              "typeHint": "Zahleingabe mit Toleranz, Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-1-3-proportionale-zuordnungen",
          "number": "1.3",
          "title": "Proportionale Zuordnungen",
          "blocks": [
            {
              "id": "prop-tabelle-vervielfachen",
              "title": "Tabellen proportionaler Zuordnungen durch Vervielfachen ergänzen",
              "description": "Fehlende Werte über Verdoppeln, Halbieren, Verdreifachen usw. ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlig, alle Werte Vielfache eines Werts (Hände → Finger)",
                "2": "Halbieren und Vervielfachen gemischt (100 g → 1,40 €; 50 g, 150 g, 750 g)",
                "3": "auch Ausgangswerte fehlen, Dezimalzahlen"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "prop-quotient-pruefen",
              "title": "Direkte Proportionalität rechnerisch prüfen",
              "description": "Die Quotienten y : x aller Wertepaare berechnen und entscheiden, ob sie gleich sind.",
              "coverage": "new",
              "levels": {
                "1": "4 Wertepaare, ganzzahliger Faktor",
                "2": "Dezimalfaktor (0,85; 1,5), ein Ausreißer",
                "3": "„annähernd proportional“ bei gerundeten Messwerten (Kreisumfang) bzw. je-mehr-desto-mehr ohne Proportionalität (Taxi mit Grundgebühr, Bremsweg)"
              },
              "typeHint": "Tabelle mit Quotientenzeile ausfüllen, dann Auswahl (proportional ja / nein)",
              "digital": "gut"
            },
            {
              "id": "prop-faktor-bestimmen",
              "title": "Proportionalitätsfaktor und Zuordnungsvorschrift angeben",
              "description": "Den Faktor k aus einem Wertepaar bestimmen und die Vorschrift y = k · x ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "k ganzzahlig",
                "2": "k als Dezimalzahl mit Einheit (€ pro kg)",
                "3": "k aus einem Sachtext (10 Münzen wiegen 75 g), danach Wert für 35 Münzen berechnen"
              },
              "typeHint": "Lückentext „y = ☐ · x“ (Zahlfeld)",
              "digital": "gut"
            },
            {
              "id": "prop-graph-erkennen",
              "title": "Proportionale Zuordnungen am Graphen erkennen",
              "description": "Entscheiden, welche Graphen zu direkt proportionalen Zuordnungen gehören, und Wertepaare ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Ursprungsgerade gegen gekrümmte Kurve",
                "2": "Gerade nicht durch den Ursprung als Ablenker",
                "3": "am Graphen drei Wertepaare und k ablesen"
              },
              "typeHint": "Mehrfachauswahl aus 4 Graphen",
              "digital": "gut"
            },
            {
              "id": "prop-graph-zeichnen",
              "title": "Graphen proportionaler Zuordnungen zeichnen",
              "description": "Aus einem gegebenen Punkt weitere Punkte der Ursprungsgeraden setzen.",
              "coverage": "new",
              "levels": {
                "1": "Punkt (1 | k) gegeben, 3 weitere setzen",
                "2": "Punkt (4 | 6) gegeben, halbe und doppelte Werte",
                "3": "nur Sachtext (10 Blatt Papier wiegen 50 g), Achsenschritte 50 bzw. 250 beachten"
              },
              "typeHint": "Punkte im Koordinatensystem setzen",
              "digital": "gut"
            },
            {
              "id": "prop-situation-beurteilen",
              "title": "Proportionale Sachsituationen erkennen",
              "description": "Zu Alltagssituationen entscheiden, ob direkte Proportionalität vorliegt (Grundgebühr, Mengenrabatt oder Restguthaben sprechen dagegen).",
              "coverage": "new",
              "levels": {
                "1": "klare Fälle (Preis pro kg ohne Rabatt; Alter → Körpergröße)",
                "2": "je-mehr-desto-mehr, aber nicht proportional (Seitenlänge → Flächeninhalt)",
                "3": "Stolperstelle Prepaid-Handy (Guthaben vs. Kosten), Satzkarten zur Proportionalität beurteilen"
              },
              "typeHint": "Zuordnen in zwei Gruppen (proportional / nicht proportional)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-1-4-dreisatz-fuer-direkt-proportionale-zuordnungen",
          "number": "1.4",
          "title": "Dreisatz für direkt proportionale Zuordnungen",
          "blocks": [
            {
              "id": "dreisatz-direkt-schema",
              "title": "Dreisatz-Tabelle schrittweise ausfüllen",
              "description": "Im Dreisatz-Schema die Operatoren (: 20, · 7) und die Werte der Einheit und des Ergebnisses eintragen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Einheit, alle Schritte als Lücken (Gerüst)",
                "2": "nur Hilfswert und Ergebnis als Lücken",
                "3": "gesucht ist der Ausgangswert (20 Steine wiegen 12 kg; wie viele Steine sind 9 kg?)"
              },
              "typeHint": "Dreisatz-Schema mit Operatorpfeilen, Operatoren und Werte als Lücken",
              "digital": "gut"
            },
            {
              "id": "dreisatz-direkt-berechnen",
              "title": "Direkt proportionale Sachaufgaben mit dem Dreisatz lösen",
              "description": "Aus einem Text die Größen erkennen und den gesuchten Wert berechnen.",
              "coverage": "new",
              "levels": {
                "1": "glatte Werte (3 Hefte 3,60 € → 5 Hefte)",
                "2": "Dezimalzahlen (tropfender Wasserhahn: 9 ℓ in 10 h → 7 h)",
                "3": "Rezept mit mehreren Zutaten hochrechnen (12 Muffins → 30 Muffins) oder Umkehrfrage"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "dreisatz-hilfswert",
              "title": "Geschickte Hilfswerte wählen",
              "description": "Statt über 1 über einen passenden Zwischenwert rechnen (Verdoppeln, gemeinsamer Teiler).",
              "coverage": "new",
              "levels": {
                "1": "Verdoppeln oder Halbieren (2 Brote → 4 Brote)",
                "2": "gemeinsamer Teiler (20 → 70 über 10)",
                "3": "Dezimalwerte (0,3 → 0,8 über 0,1), 850 → 595 über 85"
              },
              "typeHint": "Dreisatz-Schema mit frei wählbarem Zwischenschritt (Operator-Lücke, Prüfung der Rechnung)",
              "digital": "gut"
            },
            {
              "id": "dreisatz-preisvergleich",
              "title": "Angebote vergleichen",
              "description": "Preise auf dieselbe Menge umrechnen und das günstigere Angebot wählen.",
              "coverage": "new",
              "levels": {
                "1": "Packungen mit 4 und 8 Stück",
                "2": "12 Kartons für 22,80 € oder 8 für 15,50 €",
                "3": "drei Packungsgrößen (Pudding) bzw. Mengenrabatt als Ausnahme erkennen"
              },
              "typeHint": "Zahleingabe (Preis je Einheit) und Auswahl",
              "digital": "gut"
            },
            {
              "id": "dreisatz-anwendbar-pruefen",
              "title": "Prüfen, ob der Dreisatz passt",
              "description": "Entscheiden, ob eine Situation proportional ist und ob das Dreisatz-Ergebnis realistisch ist.",
              "coverage": "new",
              "levels": {
                "1": "proportional gegen Grundgebühr",
                "2": "Ergebnis nur als Durchschnitt sinnvoll (Tore pro Spiel)",
                "3": "Stolperstelle (drei Kinder gehen zusammen 35 min zur Schule – zu zweit?)"
              },
              "typeHint": "Auswahl (passt / passt nicht / nur als Schätzung) mit Begründung",
              "digital": "gut"
            },
            {
              "id": "dreisatz-doppelt",
              "title": "Doppelten Dreisatz anwenden",
              "description": "Aufgaben mit drei Größen (Arbeiter, Tage, Stühle) in zwei Dreisatzschritten lösen.",
              "coverage": "new",
              "levels": {
                "1": "erster Schritt vorgegeben",
                "2": "beide Schritte selbst",
                "3": "nur Endergebnis, Reihenfolge frei"
              },
              "typeHint": "zwei Dreisatz-Schemata nacheinander, Zwischenergebnis als Lücke",
              "digital": "gut"
            },
            {
              "id": "dreisatz-punkt-gerade",
              "title": "Fehlende Koordinaten auf einer Ursprungsgeraden bestimmen",
              "description": "Aus einem Punkt der Geraden einer proportionalen Zuordnung fehlende Koordinaten weiterer Punkte berechnen.",
              "coverage": "new",
              "levels": {
                "1": "P(1 | 3) gegeben",
                "2": "P(2 | 1) gegeben, ganzzahlige Vielfache",
                "3": "P(1,5 | 3), Dezimalkoordinaten, x gesucht"
              },
              "typeHint": "Lücken in Koordinaten (☐ | ☐)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-1-5-antiproportionale-zuordnungen",
          "number": "1.5",
          "title": "Antiproportionale Zuordnungen",
          "blocks": [
            {
              "id": "antiprop-tabelle-ergaenzen",
              "title": "Tabellen antiproportionaler Zuordnungen ergänzen",
              "description": "Fehlende Werte über „doppelt so viele – halb so viel“ ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Personen ↔ Preis pro Person mit Faktoren 2, 5, 10",
                "2": "erst das Produkt aus einem Paar bestimmen (Portionen, Verbrauch ↔ Fahrstrecke)",
                "3": "Dezimalwerte, Rechteckseiten bei festem Flächeninhalt, auch x gesucht"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "antiprop-produkt-pruefen",
              "title": "Antiproportionalität rechnerisch prüfen",
              "description": "Die Produkte x · y berechnen und entscheiden, ob sie gleich sind.",
              "coverage": "new",
              "levels": {
                "1": "4 Paare, Produkt 12, 24 oder 60",
                "2": "ein Paar weicht ab",
                "3": "je-mehr-desto-weniger ohne Antiproportionalität (Tage seit Silvester ↔ Tage bis Silvester), gerundete Werte"
              },
              "typeHint": "Tabelle mit Produktzeile, dann Auswahl",
              "digital": "gut"
            },
            {
              "id": "antiprop-vorschrift",
              "title": "Vorschrift und Bedeutung des Produkts angeben",
              "description": "k = x · y bestimmen, y = k : x notieren und k im Sachkontext deuten (Gesamtpreis, Gesamtstrecke, Stammdicke).",
              "coverage": "new",
              "levels": {
                "1": "k aus einer Tabelle",
                "2": "Bedeutung von k wählen",
                "3": "prüfen, ob gegebene Punkte zur Zuordnung gehören ((8 | 1), (3 | 3,4))"
              },
              "typeHint": "Lückentext „y = ☐ : x“ und Auswahl der Bedeutung",
              "digital": "gut"
            },
            {
              "id": "antiprop-graph",
              "title": "Hyperbeln erkennen und Punkte eintragen",
              "description": "Graphen antiproportionaler Zuordnungen von anderen fallenden Graphen unterscheiden bzw. Punkte einer Tabelle setzen.",
              "coverage": "new",
              "levels": {
                "1": "Hyperbel gegen Ursprungsgerade",
                "2": "Hyperbel gegen fallende Gerade",
                "3": "Punkte setzen und entscheiden, ob verbunden werden darf (Anzahl Leitungen → nein)"
              },
              "typeHint": "Auswahl aus Graphen bzw. Punkte setzen",
              "digital": "gut"
            },
            {
              "id": "antiprop-situation",
              "title": "Direkt, antiproportional oder keins von beiden?",
              "description": "Sachsituationen in drei Gruppen einordnen.",
              "coverage": "new",
              "levels": {
                "1": "typische Beispiele (Freunde teilen eine Tüte Fruchtgummis; Pumpen leeren ein Becken)",
                "2": "je-mehr-desto-weniger ohne Antiproportionalität (Tankinhalt)",
                "3": "Stolperstellen-Karten mit Begründung (Kartenspiel verteilen, Rechtecke mit festem Flächeninhalt)"
              },
              "typeHint": "Zuordnen in drei Gruppen",
              "digital": "gut"
            },
            {
              "id": "antiprop-gesamtgroesse",
              "title": "Sachaufgaben über das konstante Produkt lösen",
              "description": "Das Produkt als Gesamtgröße (Futtervorrat, Gesamtstrecke) bestimmen und durch die neue Anzahl teilen.",
              "coverage": "new",
              "levels": {
                "1": "Zwischenschritt Gesamtgröße wird abgefragt",
                "2": "ein Schritt, glatte Werte",
                "3": "alle Rechtecke mit ganzzahligen Seiten und 36 cm² in einer Tabelle angeben"
              },
              "typeHint": "Zahleingabe mit Einheit, leicht mit Zwischenschritt „Gesamt = ☐“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-1-6-dreisatz-fuer-antiproportionale-zuordnungen",
          "number": "1.6",
          "title": "Dreisatz für antiproportionale Zuordnungen",
          "blocks": [
            {
              "id": "dreisatz-anti-schema",
              "title": "Antiproportionale Dreisatz-Tabelle ausfüllen",
              "description": "Operatoren links und rechts gegenläufig eintragen (: 3 links ↔ · 3 rechts).",
              "coverage": "new",
              "levels": {
                "1": "alle Operatoren und Werte als Lücken, ganze Zahlen",
                "2": "linker Operator gegeben, rechter gesucht, Dezimalwerte (0,25 h)",
                "3": "gesuchter Wert steht links (Wie viele Maschinen für 3 Tage?)"
              },
              "typeHint": "Dreisatz-Schema mit Operatorpfeilen",
              "digital": "gut"
            },
            {
              "id": "dreisatz-anti-berechnen",
              "title": "Antiproportionale Sachaufgaben mit dem Dreisatz lösen",
              "description": "Aufgaben zu Arbeitern und Zeit, Futtervorrat und Tieren, Geschwindigkeit und Fahrzeit, Kostenteilung.",
              "coverage": "new",
              "levels": {
                "1": "Faktor 2 oder 3 (Waffeln gerecht verteilen)",
                "2": "über die Einheit (3 Personen zahlen je 10,20 € → 4 Personen)",
                "3": "Einheitenwechsel (300 min → 4 h), gesucht ist eine Anzahl (Zuflüsse)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "dreisatz-anti-zweischritt",
              "title": "In zwei Schritten geschickt rechnen",
              "description": "Ohne den Umweg über 1 direkt mit einem Faktor rechnen (4 Personen → 2 Personen).",
              "coverage": "new",
              "levels": {
                "1": "Halbieren oder Verdoppeln",
                "2": "Faktor 3 oder 4",
                "3": "Faktor 2,5 bzw. Bruch (6 → 4)"
              },
              "typeHint": "Lückentext „· ☐ links, : ☐ rechts“ und Ergebnis",
              "digital": "gut"
            },
            {
              "id": "dreisatz-art-waehlen",
              "title": "Den richtigen Dreisatz wählen",
              "description": "Vor dem Rechnen entscheiden, ob direkt proportional, antiproportional oder gar nicht berechenbar, dann rechnen.",
              "coverage": "new",
              "levels": {
                "1": "nur die Auswahl, klare Kontexte",
                "2": "Auswahl und Rechnung (Benzin für 150 km; 3 statt 5 Lkw)",
                "3": "gemischte Serie mit „nicht berechenbar“ (Briefporto nach Seitenzahl, Musikstück mit mehr Musikern)"
              },
              "typeHint": "Auswahl (direkt / anti / nicht berechenbar), danach Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "dreisatz-anti-fehler",
              "title": "Fehler in Dreisatz-Rechnungen finden",
              "description": "In einer vorgerechneten Tabelle den falschen Schritt erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "rechts nicht umgekehrt gerechnet",
                "2": "antiproportional statt direkt gerechnet (Stolperstelle Batterien)",
                "3": "rechnerisch richtig, aber praktisch unsinnig (Bagger für 2 Stunden), Bewertung wählen"
              },
              "typeHint": "fehlerhafte Zeile antippen, Korrektur als Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-streifzug-tabellenkalkulation",
          "number": "",
          "title": "Streifzug: Tabellenkalkulation",
          "blocks": [
            {
              "id": "tabkalk-adresse",
              "title": "Zelladressen verwenden",
              "description": "Die Adresse einer markierten Zelle angeben bzw. die Zelle zu einer Adresse finden.",
              "coverage": "new",
              "levels": {
                "1": "Adresse einer markierten Zelle (B2)",
                "2": "Zelle zu einer Adresse antippen",
                "3": "Bereich wie B3:F3 markieren"
              },
              "typeHint": "Tabellenblatt-Ansicht, Zahleingabe bzw. Zelle antippen",
              "digital": "gut"
            },
            {
              "id": "tabkalk-formel-auswerten",
              "title": "Formeln auswerten",
              "description": "Den Wert angeben, den eine Formel (=B2/B1, =A4*B4) in einer Zelle anzeigt.",
              "coverage": "new",
              "levels": {
                "1": "Formeln mit + und −",
                "2": "Formeln mit * und /",
                "3": "Formel wurde nach rechts kopiert (relative Bezüge), Wert in F3 angeben"
              },
              "typeHint": "Tabellenblatt-Ansicht, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "tabkalk-formel-aufstellen",
              "title": "Formeln zur Proportionalitätsprüfung aufstellen",
              "description": "Die Formel für den Quotienten y/x, das Produkt x*y oder Preis mal Anzahl eintragen.",
              "coverage": "new",
              "levels": {
                "1": "richtige Formel aus 3 wählen",
                "2": "Formel für B3 eintippen",
                "3": "erst Vermutung (direkt oder anti), dann passende Formel und Entscheidung"
              },
              "typeHint": "Formelfeld (Text, geprüft durch Auswertung) bzw. Auswahl der richtigen Formel",
              "digital": "eingeschränkt (Arbeiten mit echter Tabellenkalkulation bleibt am Rechner, in der App vereinfachtes Formelfeld)"
            }
          ],
          "optional": true
        },
        {
          "id": "f7-1-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-zuo-tabellen",
              "title": "Zwei Spalten, zwei Geschichten",
              "description": "Von einer Tabelle sind nur zwei Spalten bekannt. Vermuten, sie nach zwei verschiedenen Regeln fortsetzen und jeder Fortsetzung eine passende Situation zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "proportional oder verdoppelnd",
                "2": "antiproportional oder gleichmäßig abnehmend",
                "3": "zwei Tabellen mit gleichem Anfang, Dezimalzahlen, ein x rückwärts"
              },
              "typeHint": "Vermutung, Tabellen mit Zahlenlücken, Zuordnen von Situationen, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zuo-rechtecke",
              "title": "Das sparsamste Gehege",
              "description": "Gehege auf dem Gitter aufspannen: Brauchen gleich große Gehege gleich viel Zaun, und haben Gehege mit gleich viel Zaun gleich viel Platz?",
              "coverage": "new",
              "levels": {
                "1": "kleine Flächen, dazu Fläche gleich Zaunlänge",
                "2": "größere Flächen",
                "3": "gleich viel Zaun, größte Fläche, nicht antiproportional"
              },
              "typeHint": "Vermutung, Punkte auf dem Gitter setzen, Tabelle mit Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zuo-taxi",
              "title": "Doppelt so weit, doppelt so teuer?",
              "description": "Aus zwei Preisen Grundgebühr und Preis je Einheit herausfinden, zwei Anbieter vergleichen und entdecken, dass weniger Ware mehr kosten kann.",
              "coverage": "new",
              "levels": {
                "1": "Grundgebühr und Preis je Einheit aus zwei Preisen",
                "2": "zwei Taxis, ab welcher Strecke lohnt sich welches",
                "3": "Mengenrabatt: weniger Stück kosten mehr"
              },
              "typeHint": "Vermutung, Zahlenlücken mit Einheit, offene Lücken mit Bedingung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zuo-karten",
              "title": "Karten sortieren",
              "description": "Zuordnungen in proportional, antiproportional und weder noch sortieren und die Schwindler, die nur proportional aussehen, mit Zahlen überführen.",
              "coverage": "new",
              "levels": {
                "1": "4 Karten, ein Schwindler",
                "2": "5 Karten, ein Schwindler",
                "3": "6 Karten, zwei Schwindler"
              },
              "typeHint": "Vermutung, Auswahl im Tabellentext, Gegenbeispiel mit Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-zuordnung-memory",
              "title": "Spiel: Darstellungs-Memory",
              "description": "Zu jeder Zuordnung gehören vier Karten: Text, Tabelle, Graph und Term. Jede gefundene Gruppe zeichnet eine Linie an den Sternenhimmel.",
              "coverage": "new",
              "levels": {
                "1": "4 proportionale Zuordnungen",
                "2": "4 Zuordnungen, proportional und antiproportional",
                "3": "5 Zuordnungen mit Dezimalzahlen und einem Startwert"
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
      "id": "f7-kapitel-2",
      "number": "2",
      "title": "Prozent- und Zinsrechnung",
      "sections": [
        {
          "id": "f7-2-1-grundbegriffe-der-prozentrechnung",
          "number": "2.1",
          "title": "Grundbegriffe der Prozentrechnung",
          "blocks": [
            {
              "id": "pgrund-begriffe",
              "title": "Grundwert, Prozentwert und Prozentsatz erkennen",
              "description": "In Sachtexten die drei Größen den Begriffen zuordnen; eine davon ist gesucht.",
              "coverage": "new",
              "levels": {
                "1": "Satzform „p % von G sind W“",
                "2": "umgestellte Sätze („Das sind 60 % aller Kinder im Verein“)",
                "3": "versteckter Grundwert (Trockenpilze haben 20 % der ursprünglichen Masse), Prozentsätze über 100 %"
              },
              "typeHint": "Zuordnen (Textbausteine → G, W, p %)",
              "digital": "gut"
            },
            {
              "id": "pgrund-anteil-figur",
              "title": "Prozentanteile an Figuren bestimmen",
              "description": "Gefärbte Teilflächen als Bruch und Prozent angeben bzw. zu einem dargestellten Anteil das Ganze bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Hunderterfeld",
                "2": "Figuren aus 20, 25 oder 40 Teilen",
                "3": "dargestellte Teilfigur ist 25 %, 20 % oder 120 % → Anzahl der Teilflächen des Ganzen"
              },
              "typeHint": "Zahleingabe (Bruchfeld, Prozentfeld), Kästchen färben",
              "digital": "gut"
            },
            {
              "id": "pgrund-bequeme-saetze",
              "title": "Bequeme Prozentsätze als Bruch nutzen",
              "description": "50 %, 25 %, 20 %, 10 %, 33⅓ %, 66⅔ %, 75 % in Brüche übersetzen und Prozentwerte damit im Kopf bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "50 %, 25 %, 10 %",
                "2": "20 %, 75 %, 1 %",
                "3": "33⅓ %, 66⅔ %, 12,5 % von passenden Grundwerten (600 m)"
              },
              "typeHint": "Tabelle ausfüllen (Prozentsatz ↔ Bruch ↔ Dezimalzahl) bzw. Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "pgrund-darstellungen",
              "title": "Prozent, Bruch und Dezimalzahl",
              "description": "Denselben Anteil als Prozentsatz, als Bruch mit dem Nenner 100 und als Dezimalzahl schreiben, auch über 100 % und mit Komma (3 % = 3/100 = 0,03; 103 % = 1,03).",
              "coverage": "new",
              "levels": {
                "1": "Prozent ↔ Dezimalzahl (3 % und 30 %)",
                "2": "Prozent ↔ Bruch ↔ Dezimalzahl unter 100 %",
                "3": "über 100 % und Kommaprozente (130 %, 103 %, 13 %, 1,3 %; 2,5 % = 0,025)"
              },
              "typeHint": "Zuordnen (Prozentsatz → Dezimalzahl) und Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "pgrund-ueberschlag",
              "title": "Die gesuchte Größe überschlagen",
              "description": "Mit gerundeten Werten und bequemen Prozentsätzen den gesuchten Wert abschätzen (9,31 % von 489 € ≈ 10 % von 500 €).",
              "coverage": "new",
              "levels": {
                "1": "Prozentwert gesucht",
                "2": "Prozentsatz gesucht",
                "3": "Grundwert gesucht"
              },
              "typeHint": "Auswahl des besten Überschlags aus 4 Werten",
              "digital": "gut"
            },
            {
              "id": "pgrund-plausibel",
              "title": "Prozentangaben auf Plausibilität prüfen",
              "description": "Entscheiden, ob Aussagen wie „79 % von 258 sind 312“ stimmen können.",
              "coverage": "new",
              "levels": {
                "1": "W größer als G bei p unter 100 %",
                "2": "deutliche Abweichung per Überschlag",
                "3": "p über 100 % richtig einordnen (150 % Taschengeld), knapp falsche Angaben"
              },
              "typeHint": "Richtig/Falsch je Aussage",
              "digital": "gut"
            },
            {
              "id": "pgrund-je-desto",
              "title": "Zusammenhänge zwischen G, W und p % beschreiben",
              "description": "Je-desto-Aussagen vervollständigen (größerer Prozentsatz → größerer Prozentwert bei gleichem Grundwert).",
              "coverage": "new",
              "levels": {
                "1": "p wächst bei gleichem G",
                "2": "G wächst bei gleichem W",
                "3": "passendes Zahlenbeispiel zu einer Aussage wählen"
              },
              "typeHint": "Lückentext mit Auswahl (größer / kleiner)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-2-2-prozentwert",
          "number": "2.2",
          "title": "Prozentwert",
          "blocks": [
            {
              "id": "prozentwert-dreisatz",
              "title": "Prozentwert mit dem Dreisatz berechnen",
              "description": "Das Dreisatz-Schema 100 % → 1 % → p % ausfüllen.",
              "coverage": "new",
              "levels": {
                "1": "alle Zwischenschritte, G = 100, 200 oder 300",
                "2": "nur 1-%-Zeile und Ergebnis",
                "3": "Prozentsätze mit Komma (1,5 %, 11,5 %), Ergebnis in anderer Einheit (1,5 % von 2 h in Minuten)"
              },
              "typeHint": "Dreisatz-Schema (Prozent | Wert) mit Lücken",
              "digital": "gut"
            },
            {
              "id": "prozentwert-formel",
              "title": "Prozentwert mit der Formel berechnen",
              "description": "G und p % in die Formel für W einsetzen und ausrechnen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "geführt (gegeben, einsetzen, ausrechnen), G = 100, 200 oder 300",
                "2": "einsetzen und ausrechnen in einem Schritt",
                "3": "Prozentsätze mit Komma (1,5 %, 12,5 %) und über 100 % (110 %, 150 %), teils mit kurzer Sachsituation"
              },
              "typeHint": "Formel mit Lücken (Bruch)",
              "digital": "gut"
            },
            {
              "id": "prozentwert-kopf",
              "title": "Prozentwerte im Kopf berechnen",
              "description": "Mit bequemen Prozentsätzen und Zerlegen (15 % = 10 % + 5 %) rechnen.",
              "coverage": "new",
              "levels": {
                "1": "10 %, 25 %, 50 %",
                "2": "5 %, 15 %, 30 %, 75 %",
                "3": "1 %, 2,5 %, 110 %, 150 %"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "prozentwert-sachaufgabe",
              "title": "Sachaufgaben zum Prozentwert lösen",
              "description": "In Kontexten (Fett im Käse, Schulweg, Testpunkte, Eisengehalt, Radweg) G und p % erkennen und W berechnen.",
              "coverage": "new",
              "levels": {
                "1": "G und p stehen direkt im Text",
                "2": "Punktzahl im Test (65 % von 40 Punkten), Rest berechnen (Bus 20 %, Rad 15 %, Rest zu Fuß)",
                "3": "Ergebnis runden (0,43 % von 47 600 km²)"
              },
              "typeHint": "Zahleingabe mit Einheit, leicht mit vorgeschaltetem Schritt „G = ☐, p % = ☐“",
              "digital": "gut"
            },
            {
              "id": "prozentwert-mehrere",
              "title": "Mehrere Prozentwerte zu einem Grundwert",
              "description": "Anteile mehrerer Gruppen eines Ganzen berechnen und die Summe prüfen.",
              "coverage": "new",
              "levels": {
                "1": "3 Gruppen, Summe 100 %",
                "2": "Restgruppe berechnen",
                "3": "Mehrfachnennungen (Summe über 100 %) erkennen und beurteilen (AG-Teilnahme)"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-2-3-grundwert",
          "number": "2.3",
          "title": "Grundwert",
          "blocks": [
            {
              "id": "grundwert-dreisatz",
              "title": "Grundwert mit dem Dreisatz berechnen",
              "description": "Das Dreisatz-Schema p % → 1 % → 100 % ausfüllen.",
              "coverage": "new",
              "levels": {
                "1": "alle Zwischenschritte, p = 10, 20, 25 oder 50",
                "2": "nur 1-%-Zeile und Ergebnis, p = 12, 16, 30 oder 60",
                "3": "p über 100 % (110 %, 140 %) oder mit Komma (0,25 %, 12,5 %)"
              },
              "typeHint": "Dreisatz-Schema mit Lücken",
              "digital": "gut"
            },
            {
              "id": "grundwert-formel",
              "title": "Grundwert mit der Formel berechnen",
              "description": "W und p % in die Formel für G einsetzen und ausrechnen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "geführt (gegeben, einsetzen, ausrechnen), p = 10, 20, 25 oder 50",
                "2": "einsetzen und ausrechnen in einem Schritt, p zwischen 6 und 60",
                "3": "p über 100 % (110 %, 140 %) oder mit Komma (12,5 %, 2,5 %), mit kurzer Sachsituation"
              },
              "typeHint": "Formel mit Lücken (Bruch)",
              "digital": "gut"
            },
            {
              "id": "grundwert-kopf",
              "title": "Grundwerte im Kopf bestimmen",
              "description": "Aus W und einem bequemen Prozentsatz auf 100 % schließen (50 % ≙ 14 € → 28 €).",
              "coverage": "new",
              "levels": {
                "1": "50 %, 10 %",
                "2": "25 %, 20 %, 75 %",
                "3": "33⅓ %, 66⅔ %, 200 %"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "grundwert-sachaufgabe",
              "title": "Sachaufgaben zum Grundwert lösen",
              "description": "Die Gesamtmenge aus Teil und Prozentsatz ermitteln (Chor, Regentonne, Taschengeld, Wasser im Körper).",
              "coverage": "new",
              "levels": {
                "1": "Satzform „W sind p % des Ganzen“",
                "2": "Sachkontext mit Antwortsatz-Lücke",
                "3": "Anteil nach einer Veränderung (nach Rabatt noch 45 % des Grundpreises; Erhöhung um 6 % entspricht 36,66 €)"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "grundwert-fehler",
              "title": "Typische Fehler beim Grundwert erkennen",
              "description": "Stolperstellen erkennen, bei denen der Prozentwert als Grundwert genommen oder der Prozentsatz falsch addiert wird.",
              "coverage": "new",
              "levels": {
                "1": "„100 € plus 19 % sind 100,19 €“",
                "2": "W und G vertauscht",
                "3": "neuer Preis fälschlich als Grundwert verwendet"
              },
              "typeHint": "Richtig/Falsch und Auswahl der Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-2-4-prozentsatz",
          "number": "2.4",
          "title": "Prozentsatz",
          "blocks": [
            {
              "id": "prozentsatz-dreisatz",
              "title": "Prozentsatz mit dem Dreisatz berechnen",
              "description": "Das Dreisatz-Schema G → 1 → W ausfüllen.",
              "coverage": "new",
              "levels": {
                "1": "G = 20, 25 oder 50, glatte Prozentsätze",
                "2": "G = 120, 280 oder 750",
                "3": "Ergebnis auf Zehntel runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Dreisatz-Schema mit Lücken",
              "digital": "gut"
            },
            {
              "id": "prozentsatz-formel",
              "title": "Prozentsatz mit der Formel berechnen",
              "description": "W und G in die Formel für p einsetzen und ausrechnen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "geführt (gegeben, einsetzen, ausrechnen), G = 20, 25 oder 50",
                "2": "einsetzen und ausrechnen in einem Schritt, G von 80 bis 750",
                "3": "Ergebnis auf Zehntel runden (Taschenrechner erlaubt), auch als kurze Sachsituation"
              },
              "typeHint": "Formel mit Lücken (Bruch)",
              "digital": "gut"
            },
            {
              "id": "prozentsatz-bruch",
              "title": "Prozentsatz über einen Bruch bestimmen",
              "description": "W/G kürzen oder auf den Nenner 100 erweitern (7 kg von 700 kg, 3 von 60).",
              "coverage": "new",
              "levels": {
                "1": "Nenner ist Teiler von 100",
                "2": "erst kürzen (6/120)",
                "3": "Nenner 8, 16 oder 40 → Prozentsatz mit Komma (12,5 %)"
              },
              "typeHint": "Bruchfeld und Prozentfeld",
              "digital": "gut"
            },
            {
              "id": "prozentsatz-einheiten",
              "title": "Prozentsätze bei verschiedenen Einheiten bestimmen",
              "description": "Vor dem Rechnen in dieselbe Einheit umrechnen (6 min von 2 h, 240 ct von 8 €, 450 ml von 4,5 ℓ).",
              "coverage": "new",
              "levels": {
                "1": "min und h, ct und €",
                "2": "cm und m, ml und ℓ",
                "3": "Flächen- und Volumeneinheiten (1 cm² von 1 dm², 35 dm³ von 1 m³), Tage einer Woche"
              },
              "typeHint": "Zahleingabe, leicht mit Zwischenschritt Umrechnung",
              "digital": "gut"
            },
            {
              "id": "prozentsatz-sachaufgabe",
              "title": "Sachaufgaben zum Prozentsatz lösen",
              "description": "Anteile bei Umfragen, Prüfungen, Abstimmungen oder Einwohnerzahlen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "glatte Anteile (3 von 60 Prüflingen)",
                "2": "Umfrage mit mehreren Kategorien",
                "3": "große Zahlen, auf Zehntel runden (Einwohner Niedersachsens), „jeder zweite von 32“"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "prozentsatz-vergleichen",
              "title": "Anteile verschieden großer Gruppen vergleichen",
              "description": "Gruppen über Prozentsätze vergleichen und Gesamtanteile richtig bilden (20 % von 25 und 40 % von 20 ergeben nicht 60 %).",
              "coverage": "new",
              "levels": {
                "1": "Welche Klasse hat den größeren Anteil?",
                "2": "gemeinsamen Anteil zweier Klassen berechnen",
                "3": "Stolperstelle Quadrat (10 % der Seitenlänge → 1 % der Fläche)"
              },
              "typeHint": "Zahleingabe und Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-streifzug-prozentuale-veraenderungen",
          "number": "",
          "title": "Streifzug: Prozentuale Veränderungen",
          "blocks": [
            {
              "id": "pveraend-um-auf",
              "title": "„um“ und „auf“ unterscheiden",
              "description": "Zu einer Veränderung den Prozentsatz der Änderung und den neuen Prozentsatz angeben (um 15 % gesenkt ↔ auf 85 %).",
              "coverage": "new",
              "levels": {
                "1": "Senkungen um 10 bis 50 %",
                "2": "Steigerungen (um 2,9 % auf 102,9 %)",
                "3": "Satz „von … um … auf …“ aus Kärtchen bilden"
              },
              "typeHint": "Tabelle ausfüllen (um x % / auf y %)",
              "digital": "gut"
            },
            {
              "id": "pveraend-faktor",
              "title": "Vom Prozentsatz zum Faktor",
              "description": "Zu einer Veränderung den neuen Prozentsatz und den Faktor angeben (um 3 % mehr → auf 103 % → · 1,03) und Rechnungen für den neuen Wert erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Steigerungen",
                "2": "Steigerungen und Senkungen gemischt, auch Kommaprozente",
                "3": "Welche Rechnungen liefern den neuen Wert? (600 · 103 : 100, 600 · 1,03, 600 + 600 · 0,03) und mit dem Faktor rechnen"
              },
              "typeHint": "Tabelle ausfüllen (um / auf / Faktor), Mehrfachauswahl, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "pveraend-neuer-wert",
              "title": "Neuen Wert nach Erhöhung oder Senkung berechnen",
              "description": "Über den Änderungsbetrag oder den Faktor (0,85; 1,08) rechnen.",
              "coverage": "new",
              "levels": {
                "1": "10 %, 20 %, 50 % von glatten Preisen",
                "2": "Rabatt, Skonto 2 bis 3 %",
                "3": "Mehrwertsteuer 19 % bzw. 7 %, Cent-Beträge runden"
              },
              "typeHint": "Zahleingabe, leicht mit Zwischenschritt Änderungsbetrag",
              "digital": "gut"
            },
            {
              "id": "pveraend-neuer-wert-dreisatz",
              "title": "Neuen Wert mit dem Dreisatz berechnen",
              "description": "Rabatt oder Aufschlag mit dem Dreisatz-Schema 100 % → 1 % → p % rechnen. Alternative zur Formel.",
              "coverage": "new",
              "levels": {
                "1": "10 %, 20 %, 50 % von glatten Preisen, erst die Änderung, dann abziehen oder addieren",
                "2": "Rabatt, Skonto 2 bis 3 %, über den neuen Prozentsatz (100 % − 12 % = 88 %)",
                "3": "Mehrwertsteuer 19 % bzw. 7 %, Cent-Beträge runden"
              },
              "typeHint": "Dreisatz-Schema mit Lücken, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "pveraend-neuer-wert-formel",
              "title": "Neuen Wert mit der Formel berechnen",
              "description": "Rabatt oder Aufschlag mit der Formel W = (G · p)/100 rechnen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "10 %, 20 %, 50 % von glatten Preisen, erst die Änderung, dann abziehen oder addieren",
                "2": "Rabatt, Skonto 2 bis 3 %, über den neuen Prozentsatz (100 % − 12 % = 88 %)",
                "3": "Mehrwertsteuer 19 % bzw. 7 %, Cent-Beträge runden"
              },
              "typeHint": "Formel mit Lücken (Bruch), Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "pveraend-prozentsatz",
              "title": "Prozentuale Änderung bestimmen",
              "description": "Um wie viel Prozent ist ein Wert gestiegen oder gesunken? (1,90 € → 2,10 €; 156 → 144 Mitglieder)",
              "coverage": "new",
              "levels": {
                "1": "glatte Werte (50 → 60)",
                "2": "alter Wert als Grundwert erkennen",
                "3": "auf Zehntel runden (Taschenrechner erlaubt), Stolperstelle neuer Wert als Grundwert"
              },
              "typeHint": "Zahleingabe (%)",
              "digital": "gut"
            },
            {
              "id": "pveraend-prozentsatz-dreisatz",
              "title": "Prozentuale Änderung mit dem Dreisatz bestimmen",
              "description": "Erst die Änderung berechnen, dann das Dreisatz-Schema alter Wert ≙ 100 % → 1 → Änderung ausfüllen. Alternative zur Formel.",
              "coverage": "new",
              "levels": {
                "1": "glatte Werte (50 → 60)",
                "2": "alter Wert als Grundwert erkennen",
                "3": "auf Zehntel runden (Taschenrechner erlaubt), Stolperstelle neuer Wert als Grundwert"
              },
              "typeHint": "Zahleingabe und Dreisatz-Schema mit Lücken",
              "digital": "gut"
            },
            {
              "id": "pveraend-prozentsatz-formel",
              "title": "Prozentuale Änderung mit der Formel bestimmen",
              "description": "Erst die Änderung berechnen, dann mit p = W/G · 100 den Prozentsatz bestimmen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "glatte Werte (50 → 60)",
                "2": "alter Wert als Grundwert erkennen",
                "3": "auf Zehntel runden (Taschenrechner erlaubt), Stolperstelle neuer Wert als Grundwert"
              },
              "typeHint": "Zahleingabe und Formel mit Lücken",
              "digital": "gut"
            },
            {
              "id": "pveraend-ursprungswert",
              "title": "Ursprünglichen Wert zurückrechnen",
              "description": "Aus neuem Wert und Prozentsatz den alten Wert bestimmen (nach 30 % Rabatt 21,70 €; Nettopreis aus Bruttopreis).",
              "coverage": "new",
              "levels": {
                "1": "auf 50 % oder 80 % gesenkt",
                "2": "um 30 % gesenkt",
                "3": "Brutto → Netto bei 19 %, nach Steigerung um 2,4 % auf 11,5 Mio."
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "pveraend-ursprungswert-dreisatz",
              "title": "Ursprünglichen Wert mit dem Dreisatz zurückrechnen",
              "description": "Den neuen Prozentsatz bilden und das Dreisatz-Schema p % → 1 % → 100 % ausfüllen. Alternative zur Formel.",
              "coverage": "new",
              "levels": {
                "1": "auf 50 % oder 80 % gesenkt",
                "2": "um 30 % gesenkt",
                "3": "Brutto → Netto bei 19 %, nach Steigerung um 2,4 % (Taschenrechner erlaubt)"
              },
              "typeHint": "Zahleingabe und Dreisatz-Schema mit Lücken",
              "digital": "gut"
            },
            {
              "id": "pveraend-ursprungswert-formel",
              "title": "Ursprünglichen Wert mit der Formel zurückrechnen",
              "description": "Den neuen Prozentsatz bilden und mit G = (W · 100)/p den alten Wert bestimmen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "auf 50 % oder 80 % gesenkt",
                "2": "um 30 % gesenkt",
                "3": "Brutto → Netto bei 19 %, nach Steigerung um 2,4 % (Taschenrechner erlaubt)"
              },
              "typeHint": "Zahleingabe und Formel mit Lücken (Bruch)",
              "digital": "gut"
            },
            {
              "id": "pveraend-nacheinander",
              "title": "Mehrere Veränderungen nacheinander berechnen",
              "description": "Zwei Veränderungen verketten und prüfen, ob sich die Prozentsätze addieren lassen (+15 % und −15 % ergeben nicht 0).",
              "coverage": "new",
              "levels": {
                "1": "+10 % und dann +10 % auf 100 €",
                "2": "erst +x %, dann −x %",
                "3": "Gesamtänderung in Prozent angeben (Wertverlust 20 % pro Jahr über zwei Jahre = 36 %)"
              },
              "typeHint": "Zahleingabe und Auswahl",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f7-2-5-zinsrechnung",
          "number": "2.5",
          "title": "Zinsrechnung",
          "blocks": [
            {
              "id": "zins-begriffe",
              "title": "Begriffe der Zinsrechnung zuordnen",
              "description": "Kapital, Zinssatz und Zinsen den Begriffen der Prozentrechnung und Angaben in Texten zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Begriffspaare (Kapital ↔ Grundwert)",
                "2": "Angaben in Texten (Guthaben, Leihbetrag)",
                "3": "Kontostand nach einem Jahr von den Zinsen unterscheiden"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            },
            {
              "id": "zins-jahreszinsen",
              "title": "Jahreszinsen berechnen",
              "description": "Mit Dreisatz oder Formel rechnen und auf Cent runden.",
              "coverage": "new",
              "levels": {
                "1": "K = 1000 € oder 2000 €, p = 1 % oder 2 %",
                "2": "p = 0,5 %, 1,5 %, 2,3 %",
                "3": "krumme Beträge, auf Cent runden (57,99 € zu 0,9 %)"
              },
              "typeHint": "Zahleingabe (€, zwei Dezimalstellen)",
              "digital": "gut"
            },
            {
              "id": "zins-jahreszinsen-dreisatz",
              "title": "Jahreszinsen mit dem Dreisatz berechnen",
              "description": "Das Dreisatz-Schema 100 % ≙ K → 1 % → p % ausfüllen. Alternative zur Formel.",
              "coverage": "new",
              "levels": {
                "1": "K = 1000 € oder 2000 €, p = 1 % oder 2 %",
                "2": "p = 0,5 %, 1,5 %, 2,3 %",
                "3": "krumme Beträge, auf Cent runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Dreisatz-Schema mit Lücken",
              "digital": "gut"
            },
            {
              "id": "zins-jahreszinsen-formel",
              "title": "Jahreszinsen mit der Formel berechnen",
              "description": "K und p in die Formel Z = (K · p)/100 einsetzen und ausrechnen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "K = 1000 € oder 2000 €, p = 1 % oder 2 %",
                "2": "p = 0,5 %, 1,5 %, 2,3 %",
                "3": "krumme Beträge, auf Cent runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Formel mit Lücken (Bruch)",
              "digital": "gut"
            },
            {
              "id": "zins-zinssatz",
              "title": "Zinssatz berechnen",
              "description": "Aus Kapital und Jahreszinsen den Zinssatz bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "800 € bringen 16 €",
                "2": "Ergebnis mit Komma (1,2 %)",
                "3": "aus dem Rückzahlungsbetrag (10 000 € geliehen, 10 890 € zurück)"
              },
              "typeHint": "Zahleingabe (%)",
              "digital": "gut"
            },
            {
              "id": "zins-zinssatz-dreisatz",
              "title": "Zinssatz mit dem Dreisatz berechnen",
              "description": "Das Dreisatz-Schema K ≙ 100 % → 1 → Z ausfüllen. Alternative zur Formel.",
              "coverage": "new",
              "levels": {
                "1": "800 € bringen 16 €",
                "2": "Ergebnis mit Komma (1,2 %)",
                "3": "aus dem Rückzahlungsbetrag (10 000 € geliehen, 10 890 € zurück)"
              },
              "typeHint": "Dreisatz-Schema mit Lücken",
              "digital": "gut"
            },
            {
              "id": "zins-zinssatz-formel",
              "title": "Zinssatz mit der Formel berechnen",
              "description": "Z und K in die Formel p = Z/K · 100 einsetzen und ausrechnen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "800 € bringen 16 €",
                "2": "Ergebnis mit Komma (1,2 %)",
                "3": "aus dem Rückzahlungsbetrag (10 000 € geliehen, 10 890 € zurück)"
              },
              "typeHint": "Formel mit Lücken",
              "digital": "gut"
            },
            {
              "id": "zins-kapital",
              "title": "Kapital berechnen",
              "description": "Aus Zinsen und Zinssatz das angelegte Kapital bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "p = 2 %, glatte Zinsen",
                "2": "p = 0,8 % oder 1,5 %",
                "3": "aus dem Kontostand nach einem Jahr (Stolperstelle: 7 % vom Endbetrag abgezogen)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zins-kapital-dreisatz",
              "title": "Kapital mit dem Dreisatz berechnen",
              "description": "Das Dreisatz-Schema p % ≙ Z → 1 % → 100 % ausfüllen. Alternative zur Formel.",
              "coverage": "new",
              "levels": {
                "1": "p = 2 %, glatte Zinsen",
                "2": "p = 0,8 % oder 1,5 %",
                "3": "aus dem Kontostand nach einem Jahr (Stolperstelle: 7 % vom Endbetrag abgezogen)"
              },
              "typeHint": "Dreisatz-Schema mit Lücken",
              "digital": "gut"
            },
            {
              "id": "zins-kapital-formel",
              "title": "Kapital mit der Formel berechnen",
              "description": "Z und p in die Formel K = (Z · 100)/p einsetzen und ausrechnen. Alternative zum Dreisatz.",
              "coverage": "new",
              "levels": {
                "1": "p = 2 %, glatte Zinsen",
                "2": "p = 0,8 % oder 1,5 %",
                "3": "aus dem Kontostand nach einem Jahr (Stolperstelle: 7 % vom Endbetrag abgezogen)"
              },
              "typeHint": "Formel mit Lücken (Bruch)",
              "digital": "gut"
            },
            {
              "id": "zins-kontostand",
              "title": "Neues Guthaben oder Rückzahlungsbetrag berechnen",
              "description": "Kapital plus Zinsen für ein Jahr, auch beim Leihen unter Geschwistern.",
              "coverage": "new",
              "levels": {
                "1": "2 % auf 400 €",
                "2": "Leihbetrag mit Zinsen zurückzahlen (23 € zu 2 %)",
                "3": "zwei Jahre mit verschiedenen Zinssätzen (2 %, dann 3 %)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zins-angebote-vergleichen",
              "title": "Zinsangebote vergleichen",
              "description": "Angebote mit Provision oder Kontogebühr durchrechnen und das bessere wählen.",
              "coverage": "new",
              "levels": {
                "1": "nur die Zinssätze sind verschieden",
                "2": "Provision bzw. Gebühr abziehen",
                "3": "3 % dann 2 % gegen 2 % dann 3 % über zwei Jahre, Aussagen („hoher Zinssatz ist immer gut“) beurteilen"
              },
              "typeHint": "Zahleingabe (Ertrag je Angebot) und Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-streifzug-zinseszins",
          "number": "",
          "title": "Streifzug: Zinseszins",
          "blocks": [
            {
              "id": "zinseszins-tabelle",
              "title": "Zinseszins Jahr für Jahr berechnen",
              "description": "Kapital, Zinsen und neues Kapital über mehrere Jahre in einer Tabelle fortführen.",
              "coverage": "new",
              "levels": {
                "1": "2 Jahre, 5 % oder 10 % von 500 € bis 5.000 €",
                "2": "3 Jahre, 2 %, 3 % oder 4 % von 1.000 € bis 10.000 €",
                "3": "5 Jahre, 1,2 %, 1,5 %, 2,5 %, 3,5 % oder 4 % von 200 € bis 2.000 €, Zinsen auf Cent runden (Taschenrechner erlaubt)"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "zinseszins-faktor",
              "title": "Endkapital mit dem Zinsfaktor berechnen",
              "description": "Kₙ = K · qⁿ aufstellen und auswerten.",
              "coverage": "new",
              "levels": {
                "1": "nur Faktor und Exponent angeben",
                "2": "Endkapital berechnen (Taschenrechner erlaubt)",
                "3": "mit und ohne Zinseszins vergleichen (Differenz)"
              },
              "typeHint": "Lückentext „K = ☐ · ☐^☐“ (Potenz-Lücke) und Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zinseszins-verdopplung",
              "title": "Verdopplungszeit durch Probieren bestimmen",
              "description": "Herausfinden, nach wie vielen Jahren sich ein Kapital ungefähr verdoppelt.",
              "coverage": "new",
              "levels": {
                "1": "10 % (etwa 8 Jahre)",
                "2": "7 % oder 5 %",
                "3": "3 % oder 2,5 %, Aussagen dazu prüfen"
              },
              "typeHint": "Zahleingabe (Jahre) mit Probiertabelle",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f7-2-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-proz-falle",
              "title": "Die Rabatt-Falle",
              "description": "Erst vermuten, was eine Jacke nach Erhöhung und Senkung um denselben Prozentsatz kostet, dann nachrechnen, die Reihenfolge tauschen und rückwärts denken.",
              "coverage": "new",
              "levels": {
                "1": "erst Erhöhung, dann Senkung, Preis 100 €",
                "2": "erst Senkung, dann Erhöhung, andere Preise",
                "3": "Um wie viel Prozent muss ein gesenkter Preis wieder steigen?"
              },
              "typeHint": "Vermutung, Zahlenlücken mit Euro und Prozent, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-proz-prozentwert",
              "title": "Der Tauschtrick",
              "description": "Entdecken, dass a % von b gleich b % von a ist, damit schwere Aufgaben im Kopf lösen, eigene Beispiele finden und begründen.",
              "coverage": "new",
              "levels": {
                "1": "einfache Zahlen",
                "2": "schwerere Zahlen",
                "3": "zwei Summen geschickt rechnen"
              },
              "typeHint": "Vermutung, Zahlenlücken, offene Lücken mit Bedingung, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-proz-spar",
              "title": "Die Zinswette",
              "description": "Zwei Banken werben mit gleich viel Prozent in zwei Jahren. Vermuten, Jahr für Jahr rechnen und herausfinden, woher der Unterschied kommt.",
              "coverage": "new",
              "levels": {
                "1": "kleine Zinssätze, Zinsen auf Zinsen",
                "2": "große Zinssätze, Zinssatz zum Gleichziehen",
                "3": "Reihenfolge tauschen, beste Aufteilung finden"
              },
              "typeHint": "Vermutung, Zahlenlücken mit Euro und Prozent, offene Aufteilung, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-proz-mehr100",
              "title": "Der Schlagzeilen-Check",
              "description": "Schlagzeilen mit Prozentzahlen prüfen, eine unsinnige Meldung reparieren und eigene passende Zahlen erfinden.",
              "coverage": "new",
              "levels": {
                "1": "4 Schlagzeilen, mehr als 100 % Zuwachs",
                "2": "5 Schlagzeilen, „auf“ und „um“",
                "3": "nach großem Zuwachs zurück zum alten Preis"
              },
              "typeHint": "Auswahl im Tabellentext, Auswahl, offene Lücken mit Bedingung, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-proz-zeitung",
              "title": "Die Zeitungsmeldung",
              "description": "Eine Schlagzeile addiert zwei Preisänderungen. Vermuten, nachrechnen, richtigstellen und selbst eine wahre Meldung mit null Veränderung bauen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Erhöhungen",
                "2": "zwei Senkungen",
                "3": "auch gemischte Änderungen"
              },
              "typeHint": "Vermutung, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-prozent-bingo",
              "title": "Spiel: Schnäppchenjagd",
              "description": "Einkaufen mit Taschengeld: Vergleiche drei Angebote, rechne an der Kasse und prüfe, ob Rabattschilder schwindeln. Am Ende muss es noch für den Wunsch reichen.",
              "coverage": "new",
              "levels": {
                "1": "Angebote mit Prozentrabatt vergleichen (Prozentwert), ein Schild prüfen",
                "2": "Euro oder Prozent, Schilder prüfen (Prozentsatz), alter Preis (Grundwert)",
                "3": "zwei Rabatte nacheinander, Preiserhöhung, Rückwärtsrechnen"
              },
              "typeHint": "Spiel (Angebot wählen, Preis eintippen), allein",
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
      "id": "f7-kapitel-3",
      "number": "3",
      "title": "Rationale Zahlen",
      "sections": [
        {
          "id": "f7-3-1-ganze-und-rationale-zahlen",
          "number": "3.1",
          "title": "Ganze und rationale Zahlen",
          "blocks": [
            {
              "id": "rat-vorzeichen-kontext",
              "title": "Vorzeichen in Sachsituationen verwenden",
              "description": "Angaben wie „5 °C unter dem Gefrierpunkt“ oder „50 € Schulden“ als Zahl mit Vorzeichen schreiben.",
              "coverage": "new",
              "levels": {
                "1": "Temperaturen, Guthaben und Schulden",
                "2": "Höhen über und unter NN, Stockwerke, Sekunden vor und nach dem Start",
                "3": "Liste von Bergen und Tiefseegräben mit Vorzeichen schreiben, dann höchsten und tiefsten Wert nennen"
              },
              "typeHint": "Zahleingabe mit Vorzeichentaste",
              "digital": "gut"
            },
            {
              "id": "rat-zahlengerade-ablesen",
              "title": "Zahlen an der Zahlengeraden ablesen",
              "description": "Markierte Stellen links und rechts der Null ablesen, auch am Thermometer.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen in Einerschritten",
                "2": "Schritte von 5, 10 oder 0,1",
                "3": "Brüche (Viertel, Drittel), Ausschnitt ohne Null (−3000 bis 2000)"
              },
              "typeHint": "Zahlengerade (waagerecht oder senkrecht) mit Buchstaben, Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-zahlengerade-eintragen",
              "title": "Zahlen an der Zahlengeraden markieren",
              "description": "Positive und negative Zahlen durch Antippen setzen.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen von −10 bis 10",
                "2": "Dezimalzahlen wie −5,5 und 3,5",
                "3": "Brüche wie −¾ und 1½, passenden Ausschnitt der Geraden wählen"
              },
              "typeHint": "Punkt auf der Zahlengeraden setzen (ohne Wertanzeige)",
              "digital": "gut"
            },
            {
              "id": "rat-gegenzahl",
              "title": "Gegenzahlen angeben",
              "description": "Zu einer Zahl die zur Null symmetrisch liegende Zahl nennen, auch −(−x).",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen und Brüche",
                "3": "−(−x), Gegenzahl von 0, Abstand von x und −x zur Null"
              },
              "typeHint": "Tabelle ausfüllen (x | −x | −(−x))",
              "digital": "gut"
            },
            {
              "id": "rat-zahlbereiche",
              "title": "Zahlen den Zahlbereichen zuordnen",
              "description": "Entscheiden, ob eine Zahl natürlich, ganz, rational, positiv oder negativ ist.",
              "coverage": "new",
              "levels": {
                "1": "positiv, negativ, ganz",
                "2": "ℕ, ℤ, ℚ",
                "3": "Aussagen prüfen („Jede ganze Zahl größer als 0 ist eine natürliche Zahl.“)"
              },
              "typeHint": "Mehrfachauswahl je Zahl (Kreuztabelle)",
              "digital": "gut"
            },
            {
              "id": "rat-abstand-null",
              "title": "Zahlen mit gegebenem Abstand zur Null finden",
              "description": "Alle Zahlen mit einem Abstand von d Längeneinheiten oder alle ganzen Zahlen in einem Bereich angeben.",
              "coverage": "new",
              "levels": {
                "1": "die zwei Zahlen mit Abstand 5",
                "2": "alle ganzen Zahlen zwischen −8 und −5",
                "3": "alle ganzen Zahlen mit Abstand mindestens 2 und höchstens 4"
              },
              "typeHint": "mehrere Zahlfelder (Reihenfolge egal) bzw. Mehrfachauswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-3-2-koordinatensystem-mit-vier-quadranten",
          "number": "3.2",
          "title": "Koordinatensystem mit vier Quadranten",
          "blocks": [
            {
              "id": "koord4-ablesen",
              "title": "Koordinaten in allen vier Quadranten ablesen",
              "description": "x- und y-Koordinate von Punkten mit Vorzeichen angeben.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen von −5 bis 5, Punkte im I. und II. Quadranten",
                "2": "alle Quadranten und Punkte auf den Achsen",
                "3": "Eckpunkte von Figuren, Achsen in Zweierschritten"
              },
              "typeHint": "Koordinatensystem mit vier Quadranten, Lücken (☐ | ☐)",
              "digital": "gut"
            },
            {
              "id": "koord4-eintragen",
              "title": "Punkte in allen vier Quadranten eintragen",
              "description": "Punkte zu gegebenen Koordinaten setzen.",
              "coverage": "new",
              "levels": {
                "1": "3 Punkte mit kleinen Werten",
                "2": "5–6 Punkte in allen Quadranten, es entsteht eine Figur",
                "3": "Punktpaare wie P(−2 | 3) und Q(3 | −2) gemeinsam setzen (Vertauschungsfehler)"
              },
              "typeHint": "Punkte im Koordinatensystem setzen (ohne Koordinatenanzeige)",
              "digital": "gut"
            },
            {
              "id": "koord4-quadrant",
              "title": "Quadranten bestimmen",
              "description": "Zu Punkten den Quadranten angeben und Vorzeichenmuster zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "4 Punkte",
                "2": "Regel wählen (x < 0 und y > 0 → II. Quadrant)",
                "3": "Punktmengen („Summe der Koordinaten ist 1“ – in welchem Quadranten liegt kein Punkt?)"
              },
              "typeHint": "Auswahl (I, II, III, IV, auf einer Achse)",
              "digital": "gut"
            },
            {
              "id": "koord4-spiegeln",
              "title": "Punkte an den Achsen spiegeln",
              "description": "Bildpunkte bei Spiegelung an der x- oder y-Achse angeben.",
              "coverage": "new",
              "levels": {
                "1": "ein Punkt an der y-Achse",
                "2": "Dreieck an der x-Achse",
                "3": "Regel auswählen (Q(x | y) → Q′(x | −y)), Stolperstelle Janek beurteilen"
              },
              "typeHint": "Punkte setzen bzw. Koordinaten-Lücken",
              "digital": "gut"
            },
            {
              "id": "koord4-figur-ergaenzen",
              "title": "Figuren im Koordinatensystem ergänzen",
              "description": "Fehlende Eckpunkte von Quadrat, Rechteck oder Drachen setzen bzw. Seitenmitten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "achsenparalleles Rechteck oder Quadrat",
                "2": "Seitenmittelpunkte mit ganzzahligen Koordinaten",
                "3": "gedrehtes Quadrat (A(−6 | −6), B(6 | −6) und Ursprung), Drachenviereck"
              },
              "typeHint": "Punkt setzen und Koordinaten-Lücken",
              "digital": "gut"
            },
            {
              "id": "koord4-verschieben",
              "title": "Punkte schrittweise verschieben",
              "description": "Punkte um Einheiten nach links, rechts, oben oder unten verschieben (Schatzsuche).",
              "coverage": "new",
              "levels": {
                "1": "eine Verschiebung",
                "2": "zwei Verschiebungen nacheinander",
                "3": "Wegbeschreibung mit Drehungen um 90°"
              },
              "typeHint": "Punkt setzen bzw. Koordinaten-Lücken",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-3-3-rationale-zahlen-ordnen",
          "number": "3.3",
          "title": "Rationale Zahlen ordnen",
          "blocks": [
            {
              "id": "rat-vergleichen",
              "title": "Rationale Zahlen vergleichen",
              "description": "<, > oder = zwischen zwei Zahlen setzen.",
              "coverage": "new",
              "levels": {
                "1": "positive gegen negative Zahl, Null",
                "2": "zwei negative ganze oder Dezimalzahlen",
                "3": "negative Brüche gegen Dezimalzahlen (−¾ und −0,7)"
              },
              "typeHint": "Auswahl <, >, = im Text",
              "digital": "gut"
            },
            {
              "id": "rat-ordnen",
              "title": "Rationale Zahlen ordnen",
              "description": "4–6 Zahlen der Größe nach sortieren.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen mit negativen Zahlen",
                "3": "Brüche, Dezimalzahlen und Beträge gemischt (|−7|, −3⅛), Temperaturen deutscher Städte"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "rat-betrag",
              "title": "Den Betrag bestimmen",
              "description": "|a| als Abstand zur Null angeben.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen und Brüche",
                "3": "Ausdrücke wie −|−3| oder |−5| − |2|"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-betrag-rueckwaerts",
              "title": "Zahlen zu einem Betrag finden",
              "description": "Alle Zahlen mit |x| = 2,7 angeben bzw. aus einer Liste die passenden wählen.",
              "coverage": "new",
              "levels": {
                "1": "|x| = 10",
                "2": "Auswahl aus einer Zahlenliste",
                "3": "|x| = −4 (keine Lösung), |x| + 1 = 0"
              },
              "typeHint": "zwei Zahlfelder bzw. Mehrfachauswahl, Auswahl „keine Zahl“",
              "digital": "gut"
            },
            {
              "id": "rat-ziffer-einsetzen",
              "title": "Ziffern so einsetzen, dass der Vergleich stimmt",
              "description": "Eine fehlende Ziffer ergänzen (−0,6☐ > −0,6; −3☐9 < −379).",
              "coverage": "new",
              "levels": {
                "1": "positive Zahlen",
                "2": "negative Dezimalzahlen",
                "3": "alle passenden Ziffern finden, auch „keine möglich“"
              },
              "typeHint": "Mehrfachauswahl aller passenden Ziffern 0–9",
              "digital": "gut"
            },
            {
              "id": "rat-vergleich-fehler",
              "title": "Fehler beim Vergleichen finden",
              "description": "Vergleiche mit negativen Zahlen und Beträgen prüfen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "−20 > −10?",
                "2": "Vergleiche von Beträgen",
                "3": "gemischte Serie mit Brüchen"
              },
              "typeHint": "Richtig/Falsch je Aussage, Korrektur als Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-3-4-zustandsaenderungen-beschreiben",
          "number": "3.4",
          "title": "Zustandsänderungen beschreiben",
          "blocks": [
            {
              "id": "zustand-aenderung-bestimmen",
              "title": "Änderungen mit Vorzeichen angeben",
              "description": "Zwischen zwei Zuständen die Änderung bestimmen (+5 Grad, −3 Etagen).",
              "coverage": "new",
              "levels": {
                "1": "beide Zustände positiv",
                "2": "über die Null (12 °C → −5 °C), Fahrstuhl mit Tiefgarage",
                "3": "Messreihe im Zwei-Stunden-Takt, größte Änderung finden"
              },
              "typeHint": "Pfeilbild „Zustand → Zustand“ mit Änderungs-Lücke",
              "digital": "gut"
            },
            {
              "id": "zustand-neuer-wert",
              "title": "Neuen Zustand nach Änderungen bestimmen",
              "description": "Aus Anfangswert und Änderungen den Endwert berechnen, auch in Ketten.",
              "coverage": "new",
              "levels": {
                "1": "eine Änderung, ganze Zahlen",
                "2": "Kette aus 3 Änderungen (Punktestand im Spiel)",
                "3": "Pegelstände in m und cm, Anfangswert gesucht"
              },
              "typeHint": "Pfeilkette mit Lücken",
              "digital": "gut"
            },
            {
              "id": "zustand-zahlengerade",
              "title": "Punkte auf der Zahlengeraden verschieben",
              "description": "Den Bildpunkt nach einer Verschiebung um n Längeneinheiten angeben.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen über die Null",
                "3": "zwei Verschiebungen nacheinander, Brüche"
              },
              "typeHint": "Punkt auf der Zahlengeraden setzen bzw. Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zustand-unterschied",
              "title": "Unterschiede zwischen Zuständen berechnen",
              "description": "Temperaturunterschied zweier Städte, Höhenunterschied Berg und Graben, Zeitspannen über das Jahr 0.",
              "coverage": "new",
              "levels": {
                "1": "zwei Thermometerbilder",
                "2": "Höhe über und unter dem Meeresspiegel (Baikalsee)",
                "3": "Jahreszahlen v. Chr. (Kleopatra), Rekordtemperaturen mit Komma"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zustand-kontoauszug",
              "title": "Kontoauszüge auswerten",
              "description": "Buchungen mit + und − verrechnen, den Kontostand fortführen und Fehler in einer Kontorechnung finden.",
              "coverage": "new",
              "levels": {
                "1": "3 Buchungen in ganzen Euro",
                "2": "Cent-Beträge, Konto rutscht ins Minus",
                "3": "fehlerhafte Rechnung korrigieren (Stolperstelle)"
              },
              "typeHint": "Tabelle mit Kontostandspalte ausfüllen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-3-5-rationale-zahlen-addieren",
          "number": "3.5",
          "title": "Rationale Zahlen addieren",
          "blocks": [
            {
              "id": "rat-add-pfeile",
              "title": "Addition an der Zahlengeraden darstellen",
              "description": "Summen mit Pfeilen veranschaulichen und das Ergebnis finden.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen von −10 bis 10",
                "2": "Dezimalzahlen",
                "3": "zu einem Pfeilbild die passende Aufgabe wählen"
              },
              "typeHint": "Zahlengerade mit Start und Pfeil, Ergebnispunkt setzen",
              "digital": "gut"
            },
            {
              "id": "rat-add-gleiches-vz",
              "title": "Zahlen mit gleichem Vorzeichen addieren",
              "description": "Gemeinsames Vorzeichen nehmen, Beträge addieren.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen",
                "3": "Brüche (−½ + (−¾))"
              },
              "typeHint": "Zahleingabe; leicht mit Gerüst (Vorzeichen wählen, Betrag eintragen)",
              "digital": "gut"
            },
            {
              "id": "rat-add-verschiedenes-vz",
              "title": "Zahlen mit verschiedenen Vorzeichen addieren",
              "description": "Vorzeichen des größeren Betrags nehmen, kleineren vom größeren Betrag subtrahieren.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen bis 20",
                "2": "Dezimalzahlen (−2,5 + 3,5)",
                "3": "Brüche und Summe null (Gegenzahlen)"
              },
              "typeHint": "Zahleingabe; leicht mit Gerüst-Tabelle (Vorzeichen | Betrag | Ergebnis)",
              "digital": "gut"
            },
            {
              "id": "rat-add-luecke",
              "title": "Fehlende Summanden bestimmen",
              "description": "Gleichungen wie −5 + x = −8 durch Überlegen lösen.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen",
                "3": "zwei Summanden mit vorgegebenen Vorzeichen finden, deren Summe −3 ist (Prüfung durch Einsetzen)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-add-mauer",
              "title": "Additionsmauern mit rationalen Zahlen ausfüllen",
              "description": "Leere Steine ergänzen, jeder Stein ist die Summe der beiden darunter.",
              "coverage": "new",
              "levels": {
                "1": "3 Ebenen, von unten nach oben",
                "2": "Lücken in der unteren Reihe (rückwärts rechnen)",
                "3": "4 Ebenen mit Dezimalzahlen"
              },
              "typeHint": "Zahlenmauer mit Lücken",
              "digital": "gut"
            },
            {
              "id": "rat-add-fehler",
              "title": "Additionsfehler finden",
              "description": "Vorgerechnete Summen prüfen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "falsches Vorzeichen",
                "2": "Beträge addiert statt subtrahiert",
                "3": "Fehler bei Brüchen"
              },
              "typeHint": "Richtig/Falsch mit Korrektur als Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-3-6-rationale-zahlen-subtrahieren",
          "number": "3.6",
          "title": "Rationale Zahlen subtrahieren",
          "blocks": [
            {
              "id": "rat-sub-gegenzahl",
              "title": "Subtraktion als Addition der Gegenzahl schreiben",
              "description": "Differenzen umschreiben (4 − (−3) = 4 + 3).",
              "coverage": "new",
              "levels": {
                "1": "Subtrahend negativ",
                "2": "Subtrahend positiv",
                "3": "Ketten mit drei Zahlen"
              },
              "typeHint": "Lückentext „4 − (−3) = 4 + ☐“",
              "digital": "gut"
            },
            {
              "id": "rat-sub-berechnen",
              "title": "Rationale Zahlen subtrahieren",
              "description": "Differenzen positiver und negativer Zahlen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen",
                "3": "Brüche mit verschiedenen Nennern"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-sub-einsetzen",
              "title": "Werte in Summen und Differenzen einsetzen",
              "description": "Für gegebene Zahlen a, b, c Ausdrücke wie a − b, b − a, a − (−b), −a − b berechnen.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen, zwei Ausdrücke",
                "2": "Dezimalzahlen, vier Ausdrücke",
                "3": "Brüche und drei Variablen (a, b, c)"
              },
              "typeHint": "Tabelle ausfüllen",
              "digital": "gut"
            },
            {
              "id": "rat-sub-luecke",
              "title": "Fehlende Zahlen und Vorzeichen in Differenzen ergänzen",
              "description": "1,5 − x = −4,5 lösen oder Vorzeichen in Klammern ergänzen (86 − (☐19) = +105).",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen",
                "3": "Vorzeichen in mehreren Klammern ergänzen"
              },
              "typeHint": "Zahleingabe bzw. Vorzeichen-Auswahl im Text",
              "digital": "gut"
            },
            {
              "id": "rat-sub-betrag",
              "title": "Terme mit Beträgen berechnen",
              "description": "|8 − 16|, −|8| − |16| und Ähnliches ausrechnen.",
              "coverage": "new",
              "levels": {
                "1": "ein Betrag",
                "2": "Betrag einer Differenz",
                "3": "mehrere Beträge und Vorzeichen"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-sub-fehler",
              "title": "Subtraktionsfehler finden",
              "description": "Stolperstellen wie −4 − (−2) = −6 oder „minus minus ergibt immer weniger“ erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Vorzeichenfehler",
                "2": "Gegenzahl vergessen",
                "3": "falsche Begründungen beurteilen"
              },
              "typeHint": "Richtig/Falsch mit Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-3-7-rationale-zahlen-multiplizieren-und-dividieren",
          "number": "3.7",
          "title": "Rationale Zahlen multiplizieren und dividieren",
          "blocks": [
            {
              "id": "rat-mul-vorzeichen",
              "title": "Vorzeichen von Produkten und Quotienten bestimmen",
              "description": "Die Vorzeichenregeln anwenden, auch bei mehreren Faktoren.",
              "coverage": "new",
              "levels": {
                "1": "zwei Faktoren",
                "2": "Quotienten",
                "3": "5–8 Faktoren, einer davon eventuell 0"
              },
              "typeHint": "Auswahl (+, −, null)",
              "digital": "gut"
            },
            {
              "id": "rat-mul-berechnen",
              "title": "Rationale Zahlen multiplizieren",
              "description": "Produkte berechnen, auch Quadrate negativer Zahlen.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen im Einmaleins-Bereich",
                "2": "Dezimalzahlen (0,5 · (−3)), Quadrate wie (−9)²",
                "3": "Brüche, drei Faktoren"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-div-berechnen",
              "title": "Rationale Zahlen dividieren",
              "description": "Quotienten berechnen und Division durch null erkennen.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen, glatt aufgehend",
                "2": "Dezimalzahlen (3,3 : (−0,3))",
                "3": "Brüche (−5 : (−½)), Division durch 0 erkennen"
              },
              "typeHint": "Zahleingabe, Auswahl „nicht erlaubt“",
              "digital": "gut"
            },
            {
              "id": "rat-mul-luecke",
              "title": "Fehlende Faktoren, Dividenden und Divisoren bestimmen",
              "description": "−3 · ☐ = −24 oder ☐ : 0,2 = −1 lösen.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zahlen",
                "2": "Dezimalzahlen (−3 · ☐ = −0,03)",
                "3": "Brüche und Quotienten"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-mul-bedingung",
              "title": "Zahlen finden, die eine Bedingung erfüllen",
              "description": "Drei verschiedene Zahlen x angeben, für die zum Beispiel 2 · x < −3 gilt.",
              "coverage": "new",
              "levels": {
                "1": "Produkt soll negativ bzw. positiv sein",
                "2": "Ungleichung mit Produkt (2 · x < −3)",
                "3": "Quotienten (6 : (−x) > 0)"
              },
              "typeHint": "drei Zahlfelder, geprüft durch Einsetzen",
              "digital": "gut"
            },
            {
              "id": "rat-mul-fehler",
              "title": "Fehler bei Multiplikation und Division finden",
              "description": "Rechnungen wie (−0,1)² = −1 oder −1,8 : 0 = −1,8 prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Vorzeichenfehler",
                "2": "Kommafehler",
                "3": "Quadrate, Division durch 0"
              },
              "typeHint": "Richtig/Falsch mit Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-3-8-vereinfachte-schreibweise-beim-rechnen",
          "number": "3.8",
          "title": "Vereinfachte Schreibweise beim Rechnen",
          "blocks": [
            {
              "id": "rat-klammern-weglassen",
              "title": "Überflüssige Klammern und Vorzeichen weglassen",
              "description": "Aufgaben wie (+3) − (−2) in die kurze Schreibweise 3 + 2 übertragen.",
              "coverage": "new",
              "levels": {
                "1": "eine Klammer",
                "2": "zwei Klammern",
                "3": "Ketten mit 4 Zahlen"
              },
              "typeHint": "Zuordnen (Aufgabe ↔ vereinfachte Schreibweise) bzw. Rechenzeichen-Auswahl im Text",
              "digital": "gut"
            },
            {
              "id": "rat-strichkette",
              "title": "Summen und Differenzen in kurzer Schreibweise berechnen",
              "description": "Ketten wie −3 − 2 + 7 − 5 berechnen, geschickt ordnen.",
              "coverage": "new",
              "levels": {
                "1": "3 ganze Zahlen",
                "2": "4–5 Zahlen mit Dezimalzahlen",
                "3": "geschickt zusammenfassen (−0,7 − 0,3 + 0,3 + 0,7)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-vorrang",
              "title": "Vorrangregeln mit rationalen Zahlen anwenden",
              "description": "Klammer vor Potenz vor Punkt vor Strich.",
              "coverage": "new",
              "levels": {
                "1": "ein Punkt- und ein Strichschritt",
                "2": "Klammern",
                "3": "verschachtelte Klammern und Potenzen ((−3)² gegen −3²)"
              },
              "typeHint": "Zahleingabe, leicht mit Lücke für das Zwischenergebnis",
              "digital": "gut"
            },
            {
              "id": "rat-vorrang-fehler",
              "title": "Fehler in der Rechenreihenfolge finden",
              "description": "In vorgerechneten Aufgaben den falschen Schritt finden und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Strich vor Punkt gerechnet",
                "2": "Klammer übersehen",
                "3": "Vorzeichen der Potenz falsch"
              },
              "typeHint": "fehlerhafte Zeile antippen, Korrektur als Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "rat-magisches-quadrat",
              "title": "Magische Quadrate mit rationalen Zahlen ergänzen",
              "description": "Lücken so füllen, dass alle Zeilen, Spalten und Diagonalen dieselbe Summe haben.",
              "coverage": "new",
              "levels": {
                "1": "2 Lücken, ganze Zahlen",
                "2": "4 Lücken",
                "3": "Dezimalzahlen, magische Summe zuerst bestimmen"
              },
              "typeHint": "3×3-Tabelle mit Lücken",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-3-9-rechengesetze-und-rechenvorteile-nutzen",
          "number": "3.9",
          "title": "Rechengesetze und Rechenvorteile nutzen",
          "blocks": [
            {
              "id": "rat-gesetz-erkennen",
              "title": "Rechengesetze erkennen",
              "description": "Zu einer Umformung das verwendete Gesetz angeben.",
              "coverage": "new",
              "levels": {
                "1": "Kommutativgesetz der Addition und Multiplikation",
                "2": "Assoziativgesetz",
                "3": "Distributivgesetz (ausmultiplizieren oder ausklammern)"
              },
              "typeHint": "Zuordnen (Umformung ↔ Gesetz)",
              "digital": "gut"
            },
            {
              "id": "rat-vorteilhaft-ordnen",
              "title": "Durch Vertauschen und Zusammenfassen vorteilhaft rechnen",
              "description": "Summanden oder Faktoren so ordnen, dass einfache Zwischenergebnisse entstehen (−2,5 · 4).",
              "coverage": "new",
              "levels": {
                "1": "3 Faktoren mit −0,25 und 4",
                "2": "4 Summanden mit Gegenzahlen",
                "3": "5–6 Glieder gemischt"
              },
              "typeHint": "Zahleingabe; leicht zusätzlich günstige Reihenfolge wählen",
              "digital": "gut"
            },
            {
              "id": "rat-ausklammern",
              "title": "Mit dem Distributivgesetz vorteilhaft rechnen",
              "description": "Gemeinsamen Faktor ausklammern oder ausmultiplizieren (1,2 · 0,3 − 0,8 · 1,2 = 1,2 · (0,3 − 0,8)).",
              "coverage": "new",
              "levels": {
                "1": "gemeinsamen Faktor eintragen",
                "2": "negativer gemeinsamer Faktor",
                "3": "Brüche (4 · (¾ − ½))"
              },
              "typeHint": "Lückentext der Umformung und Ergebnis",
              "digital": "gut"
            },
            {
              "id": "rat-klammern-setzen",
              "title": "Klammern so setzen, dass die Rechnung stimmt",
              "description": "Zu einem vorgegebenen Ergebnis die richtige Klammerung finden.",
              "coverage": "new",
              "levels": {
                "1": "3 Zahlen",
                "2": "4 Zahlen",
                "3": "zwei Klammerpaare"
              },
              "typeHint": "Auswahl der Klammerung aus Varianten",
              "digital": "gut"
            },
            {
              "id": "rat-aussagen-pruefen",
              "title": "Aussagen über Rechenergebnisse prüfen",
              "description": "Aussagen wie „Die Summe dreier negativer Zahlen ist immer negativ“ prüfen und bei Bedarf ein Gegenbeispiel wählen.",
              "coverage": "new",
              "levels": {
                "1": "Summen",
                "2": "Differenzen",
                "3": "Produkte und Quotienten, Vorzeichen bei n Faktoren"
              },
              "typeHint": "Wahr/Falsch, bei falsch Gegenbeispiel aus Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-streifzug-rechenspiele",
          "number": "",
          "title": "Streifzug: Rechenspiele",
          "blocks": [
            {
              "id": "rechenspiel-kreuzzahl",
              "title": "Kreuzzahlrätsel mit rationalen Zahlen lösen",
              "description": "Ergebnisse in ein Rätselgitter eintragen, Vorzeichen und Komma bekommen je ein eigenes Kästchen.",
              "coverage": "new",
              "levels": {
                "1": "4 Aufgaben mit + und −",
                "2": "6 Aufgaben mit allen Rechenarten",
                "3": "Dezimalzahlen, Kreuzungen dienen als Kontrolle"
              },
              "typeHint": "Kreuzzahl-Gitter mit Zeichenfeldern",
              "digital": "gut"
            },
            {
              "id": "rechenspiel-rekord",
              "title": "Größtes, kleinstes oder nullnächstes Ergebnis erzeugen",
              "description": "Rechenzeichen zwischen feste Zahlen setzen, ohne die Reihenfolge zu ändern.",
              "coverage": "new",
              "levels": {
                "1": "3 Zahlen, nur + und −",
                "2": "4 Zahlen, + und −",
                "3": "5 Zahlen, alle Rechenzeichen"
              },
              "typeHint": "Rechenzeichen-Auswahl zwischen den Zahlen, Ergebnis wird berechnet und mit dem Optimum verglichen",
              "digital": "gut"
            },
            {
              "id": "rechenspiel-jongleur",
              "title": "Zahlenpaare zu einem Ergebnis finden",
              "description": "Aus Zahlenbällen zwei Zahlen wählen, deren Summe, Differenz, Produkt oder Quotient ein Ziel ergibt.",
              "coverage": "new",
              "levels": {
                "1": "Summe",
                "2": "Differenz oder Produkt",
                "3": "Quotient oder Quadrat"
              },
              "typeHint": "zwei Karten antippen",
              "digital": "gut"
            },
            {
              "id": "rechenspiel-domino",
              "title": "Rechendomino legen",
              "description": "Kärtchen so aneinanderlegen, dass jedes Ergebnis auf der nächsten Karte steht.",
              "coverage": "new",
              "levels": {
                "1": "4 Karten",
                "2": "6 Karten",
                "3": "8 Karten mit Brüchen"
              },
              "typeHint": "Sortieren (Kette)",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f7-3-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-rat-muster",
              "title": "Das Multiplikations-Päckchen",
              "description": "Ein Päckchen mit negativem Faktor fortsetzen, die Vorzeichenregel entdecken und begründen, warum Minus mal Minus positiv sein muss.",
              "coverage": "new",
              "levels": {
                "1": "gleichbleibender Faktor links, Schrittweite 1, eine Aufgabe danach",
                "2": "gleichbleibender Faktor rechts, zwei Aufgaben danach",
                "3": "Schrittweite 2, Umkehrung mit Division"
              },
              "typeHint": "Vermutung, Tabelle mit Zahlenlücken (Minus-Taste), Auswahl der Begründung",
              "digital": "gut"
            },
            {
              "id": "knobel-rat-mauer",
              "title": "Die Zahlenmauer mit fehlendem Stein",
              "description": "Von der Spitze rückwärts rechnen, den fehlenden Stein unten finden und herausfinden, wie oft er in der Spitze steckt.",
              "coverage": "new",
              "levels": {
                "1": "3 Steine unten, ganze Zahlen",
                "2": "4 Steine unten, ganze Zahlen",
                "3": "4 Steine unten, Dezimalzahlen"
              },
              "typeHint": "Rechenmauer mit Zahlenlücken (Minus-Taste)",
              "digital": "gut"
            },
            {
              "id": "knobel-rat-aufzug",
              "title": "Der Aufzug",
              "description": "Genau n Fahrten so wählen, dass der Aufzug wieder im Erdgeschoss ankommt, zwei Lösungen finden und erklären, warum es mit zwei Fahrten nicht geht.",
              "coverage": "new",
              "levels": {
                "1": "3 Fahrten",
                "2": "4 Fahrten",
                "3": "5 Fahrten, größere Stockwerke"
              },
              "typeHint": "Bild vom Schacht, Zahlenlücken mit Bedingung, Auswahl der Begründung",
              "digital": "gut"
            },
            {
              "id": "knobel-rat-ungleichung",
              "title": "Die geheime Grenze",
              "description": "Ein Teil der Ungleichung ist verdeckt. Aus getesteten Zahlen auf dem Zahlenstrahl darauf schließen, die Grenze finden und das gedrehte Zeichen erklären.",
              "coverage": "new",
              "levels": {
                "1": "(−k) · x < c, c verdeckt",
                "2": "(−k) · x + b < c, c verdeckt",
                "3": "a · x < c, der Faktor a verdeckt"
              },
              "typeHint": "Vermutung, Zahlenstrahl, offene Lücken mit Bedingung, Zahlenlücke, Auswahl der Begründung",
              "digital": "gut"
            },
            {
              "id": "knobel-rat-kleinste",
              "title": "Duell um die kleinste Zahl",
              "description": "Den Computer unterbieten und entdecken, mit welcher Strategie man immer gewinnt: Es gibt keine kleinste Zahl größer als 0.",
              "coverage": "new",
              "levels": {
                "1": "zwei Runden, Strategien wählen",
                "2": "dazu eine Zahl zwischen zwei Zahlen finden",
                "3": "sehr kleine Zahlen, Strategie mit Variable"
              },
              "typeHint": "Vermutung, offene Lücken mit Bedingung, Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "spiel-rat-nim",
              "title": "Spiel: Nim auf dem Zahlenstrahl",
              "description": "Die Figur abwechselnd 1, 2 oder 3 Schritte nach rechts ziehen. Wer genau die 0 erreicht, gewinnt. Finde heraus, wie du immer gewinnst!",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Zielstelle auf dem Zahlenstrahl antippen), gegen die App oder zu zweit an zwei Tablets",
              "digital": "gut"
            },
            {
              "id": "spiel-rat-schiffe",
              "title": "Spiel: Schiffe versenken mit vier Quadranten",
              "description": "Schiffe liegen im Koordinatensystem mit vier Quadranten. Schieße mit Koordinaten und finde den Schuss des Gegners auf deinem Meer.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Koordinaten eintippen und ablesen), gegen die App oder zu zweit an zwei Tablets",
              "digital": "gut"
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ]
    },
    {
      "id": "f7-kapitel-4",
      "number": "4",
      "title": "Kongruente Figuren",
      "sections": [
        {
          "id": "f7-4-1-kongruenz",
          "number": "4.1",
          "title": "Kongruenz",
          "blocks": [
            {
              "id": "kongruenz-figuren-erkennen",
              "title": "Kongruente Figuren erkennen",
              "description": "In einer Sammlung von Gitterfiguren die deckungsgleichen finden.",
              "coverage": "new",
              "levels": {
                "1": "nur verschobene Figuren",
                "2": "um 90° gedrehte Figuren",
                "3": "gespiegelte Figuren und Ablenker mit gleicher Form, aber anderer Größe"
              },
              "typeHint": "Figuren antippen und zu Gruppen zusammenfassen",
              "digital": "gut"
            },
            {
              "id": "kongruenz-abbildung-benennen",
              "title": "Abbildung zwischen kongruenten Figuren benennen",
              "description": "Angeben, ob eine Figur durch Verschieben, Drehen, Spiegeln oder eine Verkettung auf die andere passt.",
              "coverage": "new",
              "levels": {
                "1": "eine Verschiebung",
                "2": "Drehung oder Spiegelung unterscheiden",
                "3": "nur durch Umklappen möglich (Stolperstelle), Verkettung aus Drehung und Verschiebung"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "kongruenz-figur-ergaenzen",
              "title": "Figur kongruent vervollständigen",
              "description": "Im Gitter fehlende Eckpunkte setzen, sodass die Figur zur Vorlage kongruent ist.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck, eine Seite schon vorhanden, nur verschoben",
                "2": "um 90° gedreht",
                "3": "gespiegeltes Viereck"
              },
              "typeHint": "Punkte im Gitter setzen, Prüfung auf Kongruenz (Seitenlängen und Winkel im Gitter), nicht auf feste Punkte",
              "digital": "gut"
            },
            {
              "id": "kongruenz-zerlegen",
              "title": "Figuren in kongruente Teilfiguren zerlegen",
              "description": "Rechteck, Quadrat oder zusammengesetzte Figur im Gitter in 2, 4 oder 8 kongruente Teile zerlegen.",
              "coverage": "new",
              "levels": {
                "1": "2 Teile",
                "2": "4 Teile",
                "3": "5 oder 8 Teile, L-förmige Figur"
              },
              "typeHint": "Kästchen in Farben färben, Prüfung auf gleiche Form und Größe der Teile",
              "digital": "eingeschränkt (nur Zerlegungen entlang der Gitterlinien, schräge Schnitte bleiben analog)"
            },
            {
              "id": "kongruenz-begruenden",
              "title": "Begründen, warum Figuren nicht kongruent sind",
              "description": "Gleiche Form bei anderer Größe oder gleicher Flächeninhalt bei anderer Form erkennen.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Form, andere Größe",
                "2": "gleicher Flächeninhalt, andere Form",
                "3": "gleicher Umfang, Aussagen wahr oder falsch"
              },
              "typeHint": "Auswahl der Begründung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-4-2-kongruenzsatz-sss",
          "number": "4.2",
          "title": "Kongruenzsatz (sss)",
          "blocks": [
            {
              "id": "kongruenz-dreiecksungleichung",
              "title": "Mit der Dreiecksungleichung prüfen, ob ein Dreieck existiert",
              "description": "Prüfen, ob zwei Seiten zusammen länger sind als die dritte, und Grenzen für eine Seitenlänge angeben.",
              "coverage": "new",
              "levels": {
                "1": "drei Längen prüfen",
                "2": "kleinste und größte ganzzahlige Länge der dritten Seite",
                "3": "Bereich für c angeben (a = 5 cm, b = 3 cm → 2 cm < c < 8 cm)"
              },
              "typeHint": "Auswahl (Dreieck möglich ja / nein) und Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "konstr-sss-schritte",
              "title": "Konstruktionsschritte für sss ordnen",
              "description": "Die Schritte der Konstruktion mit zwei Kreisen in die richtige Reihenfolge bringen.",
              "coverage": "new",
              "levels": {
                "1": "4 Schritte",
                "2": "5 Schritte mit Planfigur",
                "3": "ein falscher Schritt ist enthalten und muss aussortiert werden"
              },
              "typeHint": "Sortieren (Text- und Bildkärtchen)",
              "digital": "gut (Ersatz für das Zeichnen)"
            },
            {
              "id": "konstr-sss-baukasten",
              "title": "Dreieck aus drei Seiten konstruieren",
              "description": "Im Konstruktionsbaukasten eine Seite zeichnen, Kreise um die Endpunkte schlagen und einen Schnittpunkt wählen.",
              "coverage": "new",
              "levels": {
                "1": "gleichseitiges oder gleichschenkliges Dreieck",
                "2": "allgemeines Dreieck",
                "3": "mit einer vorgegebenen anderen Seite beginnen, beide Schnittpunkte C₁ und C₂ als kongruente Lösungen erkennen"
              },
              "typeHint": "Konstruktionsbaukasten (Strecke mit Länge, Kreis mit Radius, Schnittpunkt wählen)",
              "digital": "eingeschränkt (Konstruieren mit Zirkel und Lineal im Heft bleibt analog, digital mit exakten Baukasten-Werkzeugen)"
            },
            {
              "id": "kongruenz-sss-pruefen",
              "title": "Dreiecke nach sss auf Kongruenz prüfen",
              "description": "Seitenlängen zweier Dreiecke vergleichen, auch bei anderer Bezeichnung (a entspricht e).",
              "coverage": "new",
              "levels": {
                "1": "gleiche Reihenfolge der Angaben",
                "2": "vertauschte Bezeichnungen",
                "3": "gemischte Einheiten (dm, mm), Aussage „gleicher Umfang heißt kongruent“ prüfen"
              },
              "typeHint": "Auswahl und Zuordnung einander entsprechender Seiten",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-4-3-kongruenzsatz-sws",
          "number": "4.3",
          "title": "Kongruenzsatz (sws)",
          "blocks": [
            {
              "id": "kongruenz-eingeschlossen",
              "title": "Eingeschlossenen Winkel erkennen",
              "description": "Zu zwei Seiten den von ihnen eingeschlossenen Winkel benennen.",
              "coverage": "new",
              "levels": {
                "1": "Planfigur mit markierten Seiten",
                "2": "nur Bezeichnungen (a und b → γ)",
                "3": "andere Punktnamen (GH und HI → ∢GHI)"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "konstr-sws-schritte",
              "title": "Konstruktionsschritte für sws ordnen",
              "description": "Winkel antragen, Seiten abtragen, Punkte verbinden in die richtige Reihenfolge bringen.",
              "coverage": "new",
              "levels": {
                "1": "4 Schritte",
                "2": "5 Schritte mit Planfigur",
                "3": "falschen Schritt aussortieren"
              },
              "typeHint": "Sortieren",
              "digital": "gut (Ersatz für das Zeichnen)"
            },
            {
              "id": "konstr-sws-baukasten",
              "title": "Dreieck aus zwei Seiten und dem eingeschlossenen Winkel konstruieren",
              "description": "Im Baukasten den Winkel antragen und beide Seiten abtragen.",
              "coverage": "new",
              "levels": {
                "1": "rechter Winkel",
                "2": "45° oder 60°",
                "3": "stumpfer Winkel, Winkel nicht bei A (γ zwischen a und b)"
              },
              "typeHint": "Konstruktionsbaukasten (Winkel antragen, Länge abtragen)",
              "digital": "eingeschränkt (Geodreieck und Zirkel im Heft bleiben analog)"
            },
            {
              "id": "kongruenz-sws-ergaenzen",
              "title": "Fehlendes Stück für sws angeben",
              "description": "Zu zwei gegebenen Stücken das dritte so wählen, dass das Dreieck nach sws eindeutig ist.",
              "coverage": "new",
              "levels": {
                "1": "zwei Seiten gegeben, Winkel gesucht",
                "2": "Seite und Winkel gegeben, Seite gesucht",
                "3": "Bezeichnungen mit Streckennamen (RS, ∢RST)"
              },
              "typeHint": "Auswahl aus möglichen Stücken",
              "digital": "gut"
            },
            {
              "id": "kongruenz-sws-figur",
              "title": "Kongruente Dreiecke in Figuren mit sws begründen",
              "description": "In Quadraten, Rechtecken oder Kreisfiguren gleich lange Seiten und gleiche Winkel finden.",
              "coverage": "new",
              "levels": {
                "1": "Angaben als Liste",
                "2": "Figur mit markierten gleichen Stücken",
                "3": "gleiche Stücke aus Eigenschaften erschließen (Rechteckseiten, Kreisradien)"
              },
              "typeHint": "Dreiecke antippen und Begründungskärtchen auswählen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-4-4-kongruenzsatz-wsw",
          "number": "4.4",
          "title": "Kongruenzsatz (wsw)",
          "blocks": [
            {
              "id": "konstr-wsw-schritte",
              "title": "Konstruktionsschritte für wsw ordnen",
              "description": "Seite zeichnen, Winkel an beiden Enden antragen, Schnittpunkt der Schenkel bezeichnen in die richtige Reihenfolge bringen.",
              "coverage": "new",
              "levels": {
                "1": "4 Schritte",
                "2": "5 Schritte mit Planfigur",
                "3": "falschen Schritt aussortieren"
              },
              "typeHint": "Sortieren",
              "digital": "gut (Ersatz für das Zeichnen)"
            },
            {
              "id": "konstr-wsw-baukasten",
              "title": "Dreieck aus einer Seite und den anliegenden Winkeln konstruieren",
              "description": "Seite zeichnen, an beiden Enden Winkel antragen, Schnittpunkt der Schenkel wählen.",
              "coverage": "new",
              "levels": {
                "1": "Seite c mit α und β",
                "2": "Seite a oder b mit den anliegenden Winkeln",
                "3": "ein nicht anliegender Winkel ist gegeben, erst den dritten Winkel berechnen"
              },
              "typeHint": "Konstruktionsbaukasten",
              "digital": "eingeschränkt (Geodreieck im Heft bleibt analog)"
            },
            {
              "id": "kongruenz-wsw-pruefen",
              "title": "Dreiecke nach wsw auf Kongruenz prüfen",
              "description": "Eine Seite und die beiden anliegenden Winkel zweier Dreiecke vergleichen, auch im Koordinatensystem und bei fehlendem dritten Winkel.",
              "coverage": "new",
              "levels": {
                "1": "Angaben als Liste, gleiche Bezeichnungen",
                "2": "Dreiecke im Koordinatensystem mit gemeinsamer Seite",
                "3": "anliegenden Winkel erst über die Winkelsumme bestimmen"
              },
              "typeHint": "Auswahl (kongruent / nicht kongruent / nicht entscheidbar) mit Begründung",
              "digital": "gut"
            },
            {
              "id": "kongruenz-drei-winkel",
              "title": "Erkennen, dass drei Winkel nicht genügen",
              "description": "Dreiecke mit gleichen Winkeln, aber verschiedener Größe als nicht kongruent erkennen.",
              "coverage": "new",
              "levels": {
                "1": "zwei verschieden große Dreiecke mit gleichen Winkeln",
                "2": "Aussagen prüfen",
                "3": "welches zusätzliche Stück macht das Dreieck eindeutig?"
              },
              "typeHint": "Auswahl (kongruent / nicht kongruent) zu gezeichneten Dreiecken",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-4-5-kongruenzsatz-ssw",
          "number": "4.5",
          "title": "Kongruenzsatz (SsW)",
          "blocks": [
            {
              "id": "kongruenz-ssw-bedingung",
              "title": "Prüfen, ob der Winkel der längeren Seite gegenüberliegt",
              "description": "Bei zwei Seiten und einem nicht eingeschlossenen Winkel entscheiden, ob SsW erfüllt ist.",
              "coverage": "new",
              "levels": {
                "1": "Planfigur mit markierten Stücken",
                "2": "nur Maße (a = 5 cm, b = 4 cm, β = 40°)",
                "3": "gleichschenklige Dreiecke (Stolperstelle Anna)"
              },
              "typeHint": "Auswahl (SsW erfüllt / nicht erfüllt)",
              "digital": "gut"
            },
            {
              "id": "konstr-ssw-baukasten",
              "title": "Dreieck nach SsW konstruieren",
              "description": "Winkel antragen, Kreis um den gegenüberliegenden Punkt schlagen, Schnittpunkte wählen.",
              "coverage": "new",
              "levels": {
                "1": "rechter oder stumpfer Winkel",
                "2": "spitzer Winkel gegenüber der längeren Seite",
                "3": "Winkel gegenüber der kürzeren Seite, Anzahl der Schnittpunkte bestimmen"
              },
              "typeHint": "Konstruktionsbaukasten",
              "digital": "eingeschränkt (Zirkel und Geodreieck im Heft bleiben analog)"
            },
            {
              "id": "kongruenz-ssw-loesungen",
              "title": "Anzahl der Dreiecke bei zwei Seiten und einem Winkel bestimmen",
              "description": "Entscheiden, ob es kein, genau ein oder zwei nicht kongruente Dreiecke gibt.",
              "coverage": "new",
              "levels": {
                "1": "stumpfer Winkel",
                "2": "spitzer Winkel gegenüber der kürzeren Seite",
                "3": "Grenzfall, bei dem der Kreis den Schenkel nur berührt"
              },
              "typeHint": "Auswahl (0 / 1 / 2) mit Skizze im Baukasten",
              "digital": "gut"
            },
            {
              "id": "kongruenz-ssw-mindestlaenge",
              "title": "Mindestlänge einer Seite bestimmen",
              "description": "Angeben, für welche Längen ein Dreieck entsteht (α = 120°, c = 4 cm → a muss länger als 4 cm sein).",
              "coverage": "new",
              "levels": {
                "1": "stumpfer Winkel",
                "2": "rechter Winkel",
                "3": "spitzer Winkel, Grenzlänge zeichnerisch im Baukasten bestimmen (Toleranz 1 mm)"
              },
              "typeHint": "Zahleingabe und Auswahl (> / ≥)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-4-6-anwendung-der-kongruenzsaetze",
          "number": "4.6",
          "title": "Anwendung der Kongruenzsätze",
          "blocks": [
            {
              "id": "kongruenz-satz-waehlen",
              "title": "Passenden Kongruenzsatz wählen",
              "description": "Zu drei gegebenen Stücken den Kongruenzsatz bestimmen oder erkennen, dass keiner passt.",
              "coverage": "new",
              "levels": {
                "1": "Planfigur mit farbig markierten Stücken",
                "2": "nur Maße",
                "3": "zwei Winkel und eine nicht anliegende Seite (über die Winkelsumme zu wsw), ssw mit Winkel gegenüber der kürzeren Seite"
              },
              "typeHint": "Auswahl (sss / sws / wsw / SsW / keiner)",
              "digital": "gut"
            },
            {
              "id": "kongruenz-dreiecke-paaren",
              "title": "Kongruente Dreiecke in einer Liste finden",
              "description": "Aus 4–6 Dreiecksangaben die kongruenten Paare bilden.",
              "coverage": "new",
              "levels": {
                "1": "4 Dreiecke mit gleichen Bezeichnungen",
                "2": "umbenannte Stücke",
                "3": "gemischte Einheiten (12,3 m und 1230 cm), fehlende Winkel erst berechnen"
              },
              "typeHint": "Paare bilden (Zuordnen)",
              "digital": "gut"
            },
            {
              "id": "kongruenz-figur-dreiecke",
              "title": "Kongruente Teildreiecke in Figuren finden",
              "description": "In Rechteck, Parallelogramm oder Drachen mit Diagonalen kongruente Dreiecke finden und den Satz angeben.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck mit einer Diagonale",
                "2": "Rechteck mit beiden Diagonalen",
                "3": "Drachenviereck, Quadrat mit innen liegendem Quadrat"
              },
              "typeHint": "Dreiecke antippen und Satz auswählen",
              "digital": "gut"
            },
            {
              "id": "kongruenz-koordinaten",
              "title": "Kongruente Dreiecke im Koordinatensystem bilden",
              "description": "Aus gegebenen Punkten zwei kongruente Dreiecke auswählen.",
              "coverage": "new",
              "levels": {
                "1": "rechtwinklige Dreiecke mit achsenparallelen Katheten",
                "2": "gespiegelte Dreiecke",
                "3": "möglichst viele kongruente Paare aus 7 Punkten finden"
              },
              "typeHint": "je drei Punkte antippen, Prüfung über die Seitenlängen im Gitter",
              "digital": "gut"
            },
            {
              "id": "kongruenz-aussagen",
              "title": "Aussagen zur Kongruenz prüfen",
              "description": "Ungenaue oder falsche Formulierungen erkennen und die richtige wählen (Quadrate sind kongruent, wenn …).",
              "coverage": "new",
              "levels": {
                "1": "Dreiecke mit gleichen Seiten",
                "2": "„Seiten gleich lang und gegenüberliegende Winkel gleich“",
                "3": "Quadrate, gleichseitige Dreiecke, Kreise, regelmäßige Sechsecke"
              },
              "typeHint": "Wahr/Falsch und Auswahl der korrekten Formulierung",
              "digital": "gut"
            },
            {
              "id": "kongruenz-entfernung-zeichnen",
              "title": "Entfernungen über eine maßstäbliche Konstruktion bestimmen",
              "description": "Eine Sachsituation (Flussbreite, Abstand zweier Bäume) maßstäblich konstruieren und die gesuchte Länge messen.",
              "coverage": "new",
              "levels": {
                "1": "rechtwinklige Situation, Maßstab vorgegeben",
                "2": "zwei Entfernungen und Peilwinkel (sws)",
                "3": "Standlinie und zwei Peilwinkel (wsw), Flussbreite als Abstand messen"
              },
              "typeHint": "Konstruktionsbaukasten mit Maßstab und virtuellem Geodreieck, Zahleingabe mit Toleranz",
              "digital": "eingeschränkt (maßstäbliches Zeichnen und Messen im Heft bleiben analog)"
            }
          ]
        },
        {
          "id": "f7-4-7-eindeutige-konstruierbarkeit-von-dreiecken",
          "number": "4.7",
          "title": "Eindeutige Konstruierbarkeit von Dreiecken",
          "blocks": [
            {
              "id": "konstr-eindeutig",
              "title": "Entscheiden, ob ein Dreieck eindeutig konstruierbar ist",
              "description": "Mit Dreiecksungleichung, Winkelsumme und Kongruenzsätzen prüfen, ob es keine, genau eine oder mehrere Lösungen gibt.",
              "coverage": "new",
              "levels": {
                "1": "drei Seiten oder drei Winkel",
                "2": "sws und wsw",
                "3": "ssw-Fälle, gemischte Einheiten"
              },
              "typeHint": "Auswahl (nicht konstruierbar / eindeutig / nicht eindeutig) mit Begründung",
              "digital": "gut"
            },
            {
              "id": "konstr-drittes-stueck",
              "title": "Drittes Bestimmungsstück wählen",
              "description": "Aus Vorschlägen das Stück wählen, mit dem das Dreieck eindeutig bestimmt ist.",
              "coverage": "new",
              "levels": {
                "1": "dritte Seite (Dreiecksungleichung)",
                "2": "dritter Winkel (Winkelsumme)",
                "3": "gemischte Vorschläge mit Winkel und Seiten"
              },
              "typeHint": "Auswahl aus 3 Vorschlägen",
              "digital": "gut"
            },
            {
              "id": "konstr-beschreibung",
              "title": "Konstruktionsbeschreibungen zusammenstellen",
              "description": "Aus Bausteinen („Zeichne …“ und „Bezeichne …“) eine vollständige Konstruktionsbeschreibung bilden.",
              "coverage": "new",
              "levels": {
                "1": "sss mit 5 Schritten",
                "2": "sws oder wsw",
                "3": "SsW mit zwei Schnittpunkten"
              },
              "typeHint": "Sortieren und Lücken (Längen, Winkel, Punktnamen)",
              "digital": "gut (das freie Formulieren im Heft bleibt analog)"
            },
            {
              "id": "konstr-ortslinie",
              "title": "Ortslinie für einen Eckpunkt angeben",
              "description": "Angeben, auf welcher Linie ein Eckpunkt liegen muss (Kreis, freier Schenkel, Parallele im Abstand der Höhe).",
              "coverage": "new",
              "levels": {
                "1": "gegebene Seitenlänge → Kreis",
                "2": "Winkel → freier Schenkel, Höhe → Parallele",
                "3": "zwei gleich lange Seiten → Mittelsenkrechte"
              },
              "typeHint": "Auswahl (Bildkärtchen)",
              "digital": "gut"
            },
            {
              "id": "konstr-hoehe-baukasten",
              "title": "Dreiecke mit einer Höhe konstruieren",
              "description": "Parallele im Abstand der Höhe zeichnen und mit Kreis oder Winkel schneiden.",
              "coverage": "new",
              "levels": {
                "1": "c, h_c und α",
                "2": "c, h_c und b (zwei Lösungen)",
                "3": "Anzahl der Lösungen vorhersagen, dann konstruieren"
              },
              "typeHint": "Konstruktionsbaukasten (Parallele im Abstand)",
              "digital": "eingeschränkt (Geodreieck und Zirkel im Heft bleiben analog)"
            },
            {
              "id": "konstr-messen",
              "title": "Konstruieren und fehlende Stücke messen",
              "description": "Nach der Konstruktion die fehlenden Seiten und Winkel mit dem virtuellen Geodreieck messen.",
              "coverage": "new",
              "levels": {
                "1": "rechtwinkliges Dreieck, dritte Seite messen",
                "2": "sws, dritte Seite und zwei Winkel",
                "3": "Sachkontext Leiter mit Anstellwinkel 70°, erreichte Höhe messen"
              },
              "typeHint": "Konstruktionsbaukasten und virtuelles Geodreieck, Zahleingabe mit Toleranz (1 mm, 1°)",
              "digital": "eingeschränkt (Messen im Heft bleibt analog)"
            }
          ]
        },
        {
          "id": "f7-streifzug-dynamische-geometrie-software",
          "number": "",
          "title": "Streifzug: Dynamische Geometrie-Software",
          "blocks": [
            {
              "id": "dgs-werkzeuge",
              "title": "DGS-Werkzeuge ihrer Funktion zuordnen",
              "description": "Werkzeuge (Strecke mit fester Länge, Senkrechte, Parallele, Spiegeln, Drehen, Winkel messen und antragen) ihrer Wirkung zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "4 Werkzeuge",
                "2": "6 Werkzeuge",
                "3": "richtige Klick-Reihenfolge wählen (Scheitelpunkt als zweiter Punkt)"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            },
            {
              "id": "dgs-frei-abhaengig",
              "title": "Freie und abhängige Objekte unterscheiden",
              "description": "Vorhersagen, welche Objekte sich beim Ziehen eines Punktes mitbewegen.",
              "coverage": "new",
              "levels": {
                "1": "Strecke durch zwei freie Punkte",
                "2": "Senkrechte und Parallele",
                "3": "Stolperstelle „Punkt auf der Strecke bewegt sich nicht mit“"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "dgs-werkzeugfolge",
              "title": "Werkzeugfolgen für DGS-Konstruktionen ordnen",
              "description": "Die Werkzeuge für eine Konstruktion (Strecke, Senkrechte, Winkel antragen, Drehen) in der richtigen Reihenfolge wählen.",
              "coverage": "new",
              "levels": {
                "1": "Strecke und Senkrechte durch einen Punkt (3 Schritte)",
                "2": "Dreieck durch Antragen zweier Winkel an eine Strecke",
                "3": "Quadrat durch dreimaliges Drehen einer Strecke um 90°"
              },
              "typeHint": "Sortieren von Werkzeugkarten",
              "digital": "gut (die Arbeit am echten Programm bleibt außerhalb der App)"
            }
          ],
          "optional": true
        },
        {
          "id": "f7-4-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-kong-reichen",
              "title": "Der Zeuge verrät eine Angabe",
              "description": "Von einem Dreieck sind c und α bekannt. Welche dritte Angabe ergibt genau ein Dreieck, zwei oder keines? Längen für a selbst finden.",
              "coverage": "new",
              "levels": {
                "1": "5 Angaben einordnen, dann: welche Angabe geht immer?",
                "2": "zusätzlich eine Länge für zwei Dreiecke finden",
                "3": "Länge für zwei Dreiecke, Berührfall und alle Fälle mit genau einem Dreieck"
              },
              "typeHint": "Figur mit Geodreieck, Auswahl im Tabellentext, offene Zahlenlücke mit Bedingung, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kong-streichholz",
              "title": "Streichholz-Dreiecke",
              "description": "Mit Streichhölzern (mit Bild) verschiedene Dreiecke legen. Warum klappt manches nicht zu? Warum geben mehr Hölzer manchmal weniger Dreiecke?",
              "coverage": "new",
              "levels": {
                "1": "11 bis 13 Hölzer: vermuten, zwei Dreiecke, offenes Dreieck erklären",
                "2": "14 bis 18 Hölzer: vermuten, alle zählen, erklären",
                "3": "n und n + 1 Hölzer vergleichen: mehr Hölzer, weniger Dreiecke"
              },
              "typeHint": "Streichholzbild, Vermutung, Zahlenlücken mit Bedingung, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kong-karte",
              "title": "Die gefälschte Schatzkarte",
              "description": "Ein Schatzdreieck wurde gedreht und gespiegelt abgezeichnet, einmal falsch. Die Fälschung finden, begründen und selbst eine Kopie vollenden.",
              "coverage": "new",
              "levels": {
                "1": "3 Kopien, die Fälschung weicht deutlich ab",
                "2": "4 Kopien, zwei Seiten stimmen",
                "3": "4 Kopien, gleiche Fläche und zwei gleiche Seiten"
              },
              "typeHint": "Dreiecke auf dem Gitter, Auswahl, Punkt setzen",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kong-zweimal",
              "title": "Zwei Dreiecke aus denselben Angaben",
              "description": "Mit Winkel, einer anliegenden Seite und der Gegenseite zeichnen, mit dem Zirkel B suchen und prüfen, wie viele Dreiecke es gibt.",
              "coverage": "new",
              "levels": {
                "1": "vermuten, Kreis zeichnen und alle Punkte B setzen",
                "2": "ein oder zwei Dreiecke: Anzahl wählen und konstruieren",
                "3": "auch ohne Dreieck, dazu a so wählen, dass es genau eines gibt"
              },
              "typeHint": "Zirkel und Punkte setzen, Geodreieck, Zahlenlücke mit Toleranz, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-staebe-baukasten",
              "title": "Spiel: Stäbe-Baukasten",
              "description": "Zielkarten aus Stäben bauen: drei Stäbe wählen, vorhersagen und mit dem Finger zuklappen. Schließt sich das Dreieck, liegt es flach oder bleibt eine Lücke?",
              "coverage": "new",
              "levels": {
                "1": "4 Karten, 5 Stäbe",
                "2": "5 Karten, 6 Stäbe, auch gleichschenklig und flach",
                "3": "6 Karten, 7 Stäbe, größere Längen"
              },
              "typeHint": "Spiel (Stäbe antippen, vorhersagen, zuklappen, Zielkarten füllen), allein am Tablet",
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
      "id": "f7-kapitel-5",
      "number": "5",
      "title": "Geometrische Konstruktionen",
      "sections": [
        {
          "id": "f7-5-1-mittelsenkrechte-und-winkelhalbierende",
          "number": "5.1",
          "title": "Mittelsenkrechte und Winkelhalbierende",
          "blocks": [
            {
              "id": "mittelsenkrechte-abstand",
              "title": "Eigenschaft der Mittelsenkrechten nutzen",
              "description": "Punkte erkennen, die von A und B gleich weit entfernt sind, und Bereiche „näher an A“ bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "waagerechte Strecke, gleich weit entfernte Gitterpunkte antippen",
                "2": "schräge Strecke, alle passenden Gitterpunkte finden",
                "3": "Bereich färben, in dem alle Punkte näher an A als an B liegen"
              },
              "typeHint": "Gitterpunkte antippen bzw. Kästchen färben",
              "digital": "gut"
            },
            {
              "id": "mittelsenkrechte-konstruieren",
              "title": "Mittelsenkrechte konstruieren",
              "description": "Kreise mit gleichem Radius (größer als die halbe Strecke) um A und B schlagen und die Schnittpunkte verbinden.",
              "coverage": "new",
              "levels": {
                "1": "Radius vorgegeben, nur Kreise schlagen und Schnittpunkte verbinden",
                "2": "Radius selbst wählen",
                "3": "Strecke nur mit Zirkel und Lineal vierteln (zweimal Mittelsenkrechte)"
              },
              "typeHint": "Konstruktionsbaukasten",
              "digital": "eingeschränkt (Zirkel und Lineal im Heft bleiben analog, digital mit exakten Baukasten-Werkzeugen)"
            },
            {
              "id": "winkelhalbierende-winkelberechnung",
              "title": "Winkel an Winkelhalbierenden berechnen",
              "description": "Winkel berechnen, die durch Winkelhalbierende in Figuren entstehen.",
              "coverage": "new",
              "levels": {
                "1": "Winkelhalbierende des gestreckten Winkels (rechter Winkel)",
                "2": "Winkel zwischen den Winkelhalbierenden zweier Nebenwinkel",
                "3": "Winkelhalbierende im Rechteck oder Dreieck, Winkel am Schnittpunkt berechnen"
              },
              "typeHint": "Zahleingabe (°)",
              "digital": "gut"
            },
            {
              "id": "winkelhalbierende-koordinaten",
              "title": "Schenkel zu einer Winkelhalbierenden finden",
              "description": "Zu einer Winkelhalbierenden im Koordinatensystem Punkte auf den Schenkeln bzw. auf der Winkelhalbierenden eines Winkels angeben.",
              "coverage": "new",
              "levels": {
                "1": "Winkel zwischen den Koordinatenachsen, Punkte der Winkelhalbierenden setzen",
                "2": "rechter Winkel in anderer Lage",
                "3": "zu gegebener Winkelhalbierender ST Punkte beider Schenkel angeben (Spiegelung an ST)"
              },
              "typeHint": "Punkte setzen, Prüfung über gleichen Abstand zu beiden Schenkeln",
              "digital": "gut"
            },
            {
              "id": "winkelhalbierende-konstruieren",
              "title": "Winkelhalbierende konstruieren",
              "description": "Kreis um den Scheitel, gleich große Kreise um die Schnittpunkte, Verbindungslinie.",
              "coverage": "new",
              "levels": {
                "1": "spitzer Winkel, Radius vorgegeben",
                "2": "stumpfer Winkel, Radius frei",
                "3": "Winkel vierteln, Fehler in einer fertigen Konstruktion finden (Stolperstelle Mona)"
              },
              "typeHint": "Konstruktionsbaukasten",
              "digital": "eingeschränkt (Zirkel und Lineal im Heft bleiben analog, digital mit exakten Baukasten-Werkzeugen)"
            }
          ]
        },
        {
          "id": "f7-5-2-linien-am-kreis",
          "number": "5.2",
          "title": "Linien am Kreis",
          "blocks": [
            {
              "id": "kreislinie-begriffe",
              "title": "Sehne, Sekante und Tangente unterscheiden",
              "description": "In Kreiszeichnungen Sehnen, Sekanten und Tangenten erkennen und von Radius und Durchmesser unterscheiden.",
              "coverage": "new",
              "levels": {
                "1": "Sehne, Sekante und Tangente je einmal",
                "2": "gemischt mit Radius und Durchmesser, mehrere Linien gleicher Art",
                "3": "Aussagen prüfen („Die längste Sehne ist der Durchmesser.“, „Eine Sekante enthält immer eine Sehne.“)"
              },
              "typeHint": "Zuordnen (Linie antippen ↔ Begriff)",
              "digital": "gut"
            },
            {
              "id": "kreislinie-sehnen",
              "title": "Sehnen im Kreis untersuchen",
              "description": "Entscheiden, welche Sehnenlängen in einem Kreis möglich sind, und gleich lange Sehnen mit ihrem Abstand zum Mittelpunkt vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Ist eine Sehne von 10 cm im Kreis mit r = 4,5 cm möglich?",
                "2": "größtmögliche Sehnenlänge angeben (Durchmesser, auch mit Einheitenwechsel)",
                "3": "gleich lange Sehnen haben gleichen Abstand zum Mittelpunkt – Aussagen und Figuren prüfen"
              },
              "typeHint": "Auswahl (möglich / nicht möglich) bzw. Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "kreislinie-gerade-lage",
              "title": "Lage einer Geraden zum Kreis bestimmen",
              "description": "Aus Abstand zum Mittelpunkt und Radius entscheiden: Sekante, Tangente oder kein gemeinsamer Punkt.",
              "coverage": "new",
              "levels": {
                "1": "Zeichnung",
                "2": "nur Zahlen (Abstand und Radius)",
                "3": "waagerechte und senkrechte Geraden zu einem Kreis im Koordinatensystem (M(5 | 5), r = 3)"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "kreislinie-tangente",
              "title": "Tangenten in einem Kreispunkt nutzen",
              "description": "Die Tangente als Senkrechte zum Berührradius zeichnen bzw. Winkel an Tangente und Radius berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Berührpunkt oben, unten, links oder rechts (achsenparallele Tangente)",
                "2": "Tangenten an den Enden eines Durchmessers (parallel)",
                "3": "Tangentenviereck aus zwei senkrechten Durchmessern (Quadrat), Stolperstelle Nicole"
              },
              "typeHint": "Punkte der Tangente setzen bzw. Zahleingabe (°)",
              "digital": "gut"
            },
            {
              "id": "kreislinie-mittelpunkt-finden",
              "title": "Den Mittelpunkt eines Kreises finden",
              "description": "Die Mittelsenkrechten zweier Sehnen schneiden sich im Mittelpunkt; im Koordinatensystem M bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "zwei achsenparallele Sehnen",
                "2": "eine schräge Sehne",
                "3": "nur drei Punkte des Kreises gegeben"
              },
              "typeHint": "Punkt setzen (drei Kreispunkte mit ganzzahligem Mittelpunkt)",
              "digital": "gut (Nachzeichnen an Glas oder Scherbe bleibt analog)"
            }
          ]
        },
        {
          "id": "f7-5-3-umkreis-und-inkreis-beim-dreieck",
          "number": "5.3",
          "title": "Umkreis und Inkreis beim Dreieck",
          "blocks": [
            {
              "id": "umkreis-mittelpunkt",
              "title": "Umkreismittelpunkt im Koordinatensystem bestimmen",
              "description": "Den Punkt setzen, der von allen Ecken gleich weit entfernt ist, und den Radius angeben.",
              "coverage": "new",
              "levels": {
                "1": "rechtwinkliges Dreieck mit achsenparallelen Katheten (Mitte der Hypotenuse)",
                "2": "spitzwinkliges Dreieck mit ganzzahligem Mittelpunkt",
                "3": "stumpfwinkliges Dreieck (Mittelpunkt außerhalb)"
              },
              "typeHint": "Punkt setzen und Zahleingabe (nur bei ganzzahligem Radius)",
              "digital": "gut"
            },
            {
              "id": "umkreis-lage",
              "title": "Lage des Umkreismittelpunkts vorhersagen",
              "description": "Innen, auf einer Seite oder außen, je nach Dreiecksart.",
              "coverage": "new",
              "levels": {
                "1": "Zeichnung",
                "2": "nur Winkelangaben",
                "3": "Aussagen wahr oder falsch (Stolperstelle)"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "inkreis-mittelpunkt",
              "title": "Inkreismittelpunkt und Inkreisradius bestimmen",
              "description": "Den Schnittpunkt der Winkelhalbierenden setzen und den Radius als Abstand zu einer Seite angeben.",
              "coverage": "new",
              "levels": {
                "1": "rechtwinkliges Dreieck mit Katheten 3 und 4",
                "2": "Katheten 6 und 8 oder 5 und 12",
                "3": "gleichseitiges Dreieck (In- und Umkreismittelpunkt fallen zusammen), Aussage wählen"
              },
              "typeHint": "Punkt setzen und Zahleingabe (Dreiecke mit ganzzahligem Inkreis, z. B. Katheten 3 und 4 → r = 1)",
              "digital": "gut"
            },
            {
              "id": "umkreis-inkreis-anwenden",
              "title": "Umkreis oder Inkreis? Sachsituationen zuordnen",
              "description": "Entscheiden, ob eine Situation den Umkreis (Sendemast gleich weit von drei Orten) oder den Inkreis (größte runde Tischplatte aus einem Dreieck) braucht.",
              "coverage": "new",
              "levels": {
                "1": "Definition zuordnen",
                "2": "Sachsituationen",
                "3": "Inkreis mit Sicherheitsabstand (Radius minus 10 cm), Karamellfüllung im Schokoriegel"
              },
              "typeHint": "Auswahl (Umkreis / Inkreis) mit Begründung (Mittelsenkrechten / Winkelhalbierende)",
              "digital": "gut"
            },
            {
              "id": "umkreis-konstruieren",
              "title": "Umkreis und Inkreis konstruieren",
              "description": "Im Baukasten zwei Mittelsenkrechten bzw. zwei Winkelhalbierende und das Lot für den Inkreisradius konstruieren.",
              "coverage": "new",
              "levels": {
                "1": "Umkreis eines rechtwinkligen Dreiecks",
                "2": "Umkreis eines allgemeinen Dreiecks",
                "3": "Inkreis mit Lot, Konstruktionsbeschreibung ordnen"
              },
              "typeHint": "Konstruktionsbaukasten",
              "digital": "eingeschränkt (Zirkel und Lineal im Heft bleiben analog)"
            }
          ]
        },
        {
          "id": "f7-5-4-seitenhalbierende-und-hoehen-im-dreieck",
          "number": "5.4",
          "title": "Seitenhalbierende und Höhen im Dreieck",
          "blocks": [
            {
              "id": "dreieckslinien-erkennen",
              "title": "Besondere Linien im Dreieck erkennen",
              "description": "Seitenhalbierende, Höhe, Mittelsenkrechte und Winkelhalbierende in Zeichnungen unterscheiden.",
              "coverage": "new",
              "levels": {
                "1": "Seitenhalbierende oder Höhe",
                "2": "alle vier Linienarten",
                "3": "gleichschenklige und gleichseitige Dreiecke, bei denen Linien zusammenfallen"
              },
              "typeHint": "Zuordnen (Linie ↔ Name)",
              "digital": "gut"
            },
            {
              "id": "schwerpunkt-koordinaten",
              "title": "Schwerpunkt im Koordinatensystem bestimmen",
              "description": "Seitenmitten bestimmen und den Schnittpunkt der Seitenhalbierenden setzen.",
              "coverage": "new",
              "levels": {
                "1": "Seitenmitten angeben",
                "2": "Schwerpunkt setzen",
                "3": "fehlende Ecke aus Schwerpunkt und zwei Ecken bestimmen"
              },
              "typeHint": "Punkte setzen (Dreiecke mit ganzzahligem Schwerpunkt)",
              "digital": "gut"
            },
            {
              "id": "hoehe-fusspunkt",
              "title": "Höhen im Gitter einzeichnen",
              "description": "Den Fußpunkt einer Höhe setzen, auch auf der Verlängerung einer Seite.",
              "coverage": "new",
              "levels": {
                "1": "Grundseite waagerecht",
                "2": "Höhe außerhalb des stumpfwinkligen Dreiecks",
                "3": "Höhenschnittpunkt mit ganzzahligen Koordinaten bestimmen"
              },
              "typeHint": "Punkt setzen",
              "digital": "gut"
            },
            {
              "id": "hoehenschnittpunkt-lage",
              "title": "Lage von Höhenschnittpunkt und Schwerpunkt vorhersagen",
              "description": "Innen, in einer Ecke oder außen, je nach Dreiecksart.",
              "coverage": "new",
              "levels": {
                "1": "Zeichnung",
                "2": "nur Winkelangaben",
                "3": "Stolperstelle Ina (Schwerpunkt liegt immer innen) beurteilen"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-5-5-satz-des-thales",
          "number": "5.5",
          "title": "Satz des Thales",
          "blocks": [
            {
              "id": "thales-winkel",
              "title": "Winkel mit dem Satz des Thales berechnen",
              "description": "γ = 90° nutzen und die fehlenden Innenwinkel bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "α gegeben, β gesucht",
                "2": "α = 2β oder α = 3β",
                "3": "Kreisfigur mit gleichschenkligen Teildreiecken (Radien), mehrere Winkel"
              },
              "typeHint": "Zahleingabe (°)",
              "digital": "gut"
            },
            {
              "id": "thales-erkennen",
              "title": "Rechte Winkel im Halbkreis erkennen",
              "description": "Entscheiden, welche Dreiecke rechtwinklig sind bzw. ob ein Dreieck bei C spitz-, recht- oder stumpfwinklig ist, je nach Lage von C zum Thaleskreis.",
              "coverage": "new",
              "levels": {
                "1": "C liegt auf dem Kreis",
                "2": "C innen oder außen → Winkelart",
                "3": "Aussagen prüfen (Summe von α und β, gleicher Flächeninhalt, Stolperstelle Peggy)"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "thales-konstruieren",
              "title": "Rechtwinklige Dreiecke mit dem Thaleskreis konstruieren",
              "description": "Hypotenuse zeichnen, Thaleskreis schlagen, mit Kreis oder Winkelschenkel schneiden.",
              "coverage": "new",
              "levels": {
                "1": "c und α",
                "2": "c und a (zwei Lösungen C₁, C₂)",
                "3": "Drachenviereck mit rechtem Winkel"
              },
              "typeHint": "Konstruktionsbaukasten",
              "digital": "eingeschränkt (Zirkel und Geodreieck im Heft bleiben analog)"
            },
            {
              "id": "thales-koordinaten",
              "title": "Punkte auf dem Thaleskreis im Koordinatensystem finden",
              "description": "Punkte C mit rechtem Winkel über der Strecke AB setzen.",
              "coverage": "new",
              "levels": {
                "1": "AB auf der x-Achse, Radius 5 (Punkte wie (3 | 4))",
                "2": "eine von mehreren Lösungen setzen",
                "3": "vierten Eckpunkt eines Rechtecks aus zwei Durchmessern setzen"
              },
              "typeHint": "Punkt setzen, Prüfung auf rechten Winkel bei C",
              "digital": "gut"
            },
            {
              "id": "thales-tangenten-schritte",
              "title": "Tangenten von einem äußeren Punkt konstruieren",
              "description": "Die Konstruktion mit dem Thaleskreis über MP in die richtige Reihenfolge bringen.",
              "coverage": "new",
              "levels": {
                "1": "3 Schritte",
                "2": "5 Schritte",
                "3": "falschen Schritt finden"
              },
              "typeHint": "Sortieren (Bildfolge)",
              "digital": "gut (Ersatz für das Zeichnen)"
            }
          ]
        },
        {
          "id": "f7-streifzug-beweise-in-der-geometrie",
          "number": "",
          "title": "Streifzug: Beweise in der Geometrie",
          "blocks": [
            {
              "id": "beweis-voraussetzung-behauptung",
              "title": "Voraussetzung und Behauptung unterscheiden",
              "description": "Aus einem Wenn-dann-Satz Voraussetzung und Behauptung herausschreiben und die Umkehrung bilden.",
              "coverage": "new",
              "levels": {
                "1": "Satz des Thales",
                "2": "Basiswinkelsatz",
                "3": "Umkehrung bilden und entscheiden, ob sie wahr ist"
              },
              "typeHint": "Zuordnen (Satzteile → Voraussetzung / Behauptung) und Auswahl der Umkehrung",
              "digital": "gut"
            },
            {
              "id": "beweis-schritte",
              "title": "Beweisschritte ordnen und begründen",
              "description": "Die Schritte eines Beweises in die richtige Reihenfolge bringen und passende Begründungen zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "3 Schritte (Winkelbeweis)",
                "2": "Diagonalen im Rechteck (wsw)",
                "3": "gleichseitiges Dreieck im Dreieck (sws), Sehnenviereck"
              },
              "typeHint": "Sortieren und Zuordnen (Begründungen: Wechselwinkel, Basiswinkel, Winkelsumme, Kongruenzsatz)",
              "digital": "gut"
            },
            {
              "id": "beweis-gegenbeispiel",
              "title": "Aussagen durch Gegenbeispiele widerlegen",
              "description": "Zu einer falschen Aussage über Figuren das passende Gegenbeispiel wählen.",
              "coverage": "new",
              "levels": {
                "1": "Vierecke",
                "2": "Dreiecke und Symmetrie",
                "3": "„Zwei kongruente Dreiecke ergeben immer eine achsensymmetrische Figur.“"
              },
              "typeHint": "Auswahl aus Figuren",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f7-5-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-kons-umkreis",
              "title": "Der Brunnen für drei Dörfer",
              "description": "Den Punkt finden, der von drei Dörfern gleich weit entfernt ist, und entdecken, wann er auf der Straße liegt.",
              "coverage": "new",
              "levels": {
                "1": "vermuten, Brunnen setzen, spitz- oder rechtwinklig",
                "2": "stumpfwinklig: Brunnen außerhalb",
                "3": "drittes Dorf so setzen, dass der Brunnen auf der Straße liegt (Thales)"
              },
              "typeHint": "Punkt setzen auf dem Gitter, Auswahl, Zahlenlücke",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kons-thales",
              "title": "Der Satz des Thales in Zahlen",
              "description": "Vermuten, wie sich der Winkel bei C verhält, nachrechnen und die Begründung in die richtige Reihenfolge bringen.",
              "coverage": "new",
              "levels": {
                "1": "vermuten, ein Mittelpunktswinkel gegeben",
                "2": "vermuten, der Basiswinkel α gegeben",
                "3": "Umkehrung: Wo liegt C bei größerem oder kleinerem Winkel?"
              },
              "typeHint": "Figur mit Kreis, Vermutung, Zahlenlücken, Sortieren, Punkt setzen",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kons-schwerpunkt",
              "title": "Wo balanciert das Pappdreieck?",
              "description": "Erst den Balancepunkt vermuten, dann die Seitenhalbierenden schneiden und das Verhältnis 2 : 1 entdecken.",
              "coverage": "new",
              "levels": {
                "1": "vermuten, Seitenmitte, Schwerpunkt setzen, Verhältnis",
                "2": "zusätzlich Mittelwert der Koordinaten entdecken",
                "3": "dritte Ecke aus Schwerpunkt und zwei Ecken berechnen"
              },
              "typeHint": "Koordinatensystem, Punkt setzen, Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kons-winkel",
              "title": "Die Winkel-Werkstatt",
              "description": "Aus 60° und 90° (höchstens dreimal halbiert) Winkel durch Addieren und Abziehen bauen und herausfinden, welche unmöglich sind.",
              "coverage": "new",
              "levels": {
                "1": "zwei Winkel aus zwei Karten, einer auf zwei Arten",
                "2": "zwei und drei Karten, dann ein unmöglicher Winkel",
                "3": "drei Karten, unmögliche Winkel wählen"
              },
              "typeHint": "offene Zahlenlücken (Summe der Karten), Vermutung, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kons-schatz",
              "title": "Die Schatzinsel",
              "description": "Der Schatz liegt gleich weit von zwei Wegen und von zwei Bäumen. Winkelhalbierende und Mittelsenkrechte im Koordinatensystem schneiden.",
              "coverage": "new",
              "levels": {
                "1": "Bäume waagerecht, erst die Gerade für die Wege finden",
                "2": "Bäume schräg, direkt den Schatz setzen",
                "3": "zwei Schätze finden"
              },
              "typeHint": "Koordinatensystem, Punkte setzen, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-schatzkarte",
              "title": "Spiel: Schatzkarten-Rallye",
              "description": "Hinweise wie „vom Brunnen genauso weit wie von der Eiche“ beschreiben geometrische Orte. Konstruiere sie selbst auf der Schatzinsel (Kreis, Mittelsenkrechte, Winkelhalbierende) und grabe den Schatz am Schnittpunkt aus. Münzen gibt es auch für gutes Schätzen und frühes Graben.",
              "coverage": "new",
              "levels": {
                "1": "zwei Hinweise, Mittelsenkrechte und Kreis",
                "2": "zwei Hinweise, auch die Winkelhalbierende zwischen zwei Wegen",
                "3": "drei Hinweise, Kreis auch über den Durchmesser"
              },
              "typeHint": "Spiel (Orte selbst konstruieren, Schnittpunkt auf der Karte antippen, Münzen für Schätzung und frühes Graben), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-konstruktions-werkstatt",
              "title": "Spiel: Konstruktions-Werkstatt",
              "description": "Nur mit Zirkel und Lineal konstruieren: von der Mittelsenkrechten bis zum Inkreis und zur Tangente von außen. Jede geschaffte Grundkonstruktion wird ein eigenes Werkzeug, gezählt werden die Schritte.",
              "coverage": "new",
              "levels": {
                "1": "gleichseitiges Dreieck, Mittelsenkrechte, Mittelpunkt, Senkrechte, Lot, Winkelhalbierende",
                "2": "Parallele, Dreieck aus drei Seiten (sss), Mittelpunkt eines Kreises, Tangente, Winkel von 60°",
                "3": "Umkreis, Inkreis, Schwerpunkt, Höhenschnittpunkt, Thaleskreis, Tangente von außen"
              },
              "typeHint": "Spiel (freie Konstruktion mit Zirkel, Lineal und eigenen Werkzeugen, Ziel wird automatisch erkannt), allein am Tablet",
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
      "id": "f7-kapitel-6",
      "number": "6",
      "title": "Zufall und Wahrscheinlichkeit",
      "sections": [
        {
          "id": "f7-6-1-zufallsexperimente-und-wahrscheinlichkeit",
          "number": "6.1",
          "title": "Zufallsexperimente und Wahrscheinlichkeit",
          "blocks": [
            {
              "id": "zufall-experiment-erkennen",
              "title": "Zufallsexperimente erkennen",
              "description": "Entscheiden, ob ein Vorgang ein Zufallsexperiment ist (mehrere mögliche Ergebnisse, vorher bekannt, nicht vorhersagbar).",
              "coverage": "new",
              "levels": {
                "1": "Würfeln gegen Kugel fallen lassen",
                "2": "Alltagsvorgänge (Karte ziehen, Lotto, nächster Sonntag schulfrei)",
                "3": "Grenzfälle (Fußballspiel, Marmeladenbrot), fehlendes Merkmal benennen"
              },
              "typeHint": "Auswahl (ja / nein) mit Begründungsmerkmal",
              "digital": "gut"
            },
            {
              "id": "zufall-ergebnisse",
              "title": "Alle möglichen Ergebnisse angeben",
              "description": "Die Ergebnisse von Würfel-, Münz- und Ziehexperimenten vollständig angeben.",
              "coverage": "new",
              "levels": {
                "1": "ein Würfel oder eine Münze",
                "2": "zwei oder drei Münzen („wie oft Zahl“)",
                "3": "drei Kugeln gleichzeitig aus einer Schüssel mit drei Farben"
              },
              "typeHint": "Mehrfachauswahl bzw. Anzahl eingeben",
              "digital": "gut"
            },
            {
              "id": "wkt-gluecksrad",
              "title": "Wahrscheinlichkeiten am Glücksrad bestimmen",
              "description": "Den Flächenanteil eines Farbfelds als Wahrscheinlichkeit angeben.",
              "coverage": "new",
              "levels": {
                "1": "2–4 gleich große Felder",
                "2": "Felder mit ½, ¼ und ⅛",
                "3": "mehrere Felder gleicher Farbe, „nicht Rot“"
              },
              "typeHint": "Glücksrad-Anzeige, Bruchfeld bzw. Prozentfeld",
              "digital": "gut"
            },
            {
              "id": "wkt-gluecksrad-faerben",
              "title": "Glücksrad zu vorgegebenen Wahrscheinlichkeiten gestalten",
              "description": "Die gleich großen Felder eines Glücksrads so färben, dass vorgegebene Wahrscheinlichkeiten entstehen.",
              "coverage": "new",
              "levels": {
                "1": "50 %, 25 %, 25 % auf 4 Feldern",
                "2": "8 Felder, drei Farben",
                "3": "12 Felder, „mit 80 % nicht auf Rot“"
              },
              "typeHint": "Felder eines Glücksrads färben (ohne Prozentanzeige)",
              "digital": "gut"
            },
            {
              "id": "wkt-wuerfelnetz",
              "title": "Wahrscheinlichkeiten bei beschrifteten Würfeln",
              "description": "Aus einem Würfelnetz Wahrscheinlichkeiten ablesen bzw. ein Netz passend beschriften.",
              "coverage": "new",
              "levels": {
                "1": "Wahrscheinlichkeit einer Farbe ablesen",
                "2": "Netz so beschriften, dass P(1) = ⅓ ist",
                "3": "mehrere Bedingungen gleichzeitig (P(1 oder 3) = ½, P(3) = 0)"
              },
              "typeHint": "Netz-Anzeige mit Bruchfeld bzw. Netzflächen beschriften (Auswahl 1, 2 oder 3)",
              "digital": "gut"
            },
            {
              "id": "wkt-urne",
              "title": "Wahrscheinlichkeiten beim Ziehen und Würfeln berechnen",
              "description": "Anteil der Kugeln einer Farbe bzw. der passenden Zahlen beim Zwölferwürfel angeben, auch für Gegenereignisse.",
              "coverage": "new",
              "levels": {
                "1": "eine Farbe",
                "2": "„keine grüne Kugel“",
                "3": "Bedingungen wie „Primzahl“ oder „größer als 3 und kleiner als 5“ beim Dodekaeder"
              },
              "typeHint": "Bruchfeld (gekürzt)",
              "digital": "gut"
            },
            {
              "id": "zufall-rueckschluss",
              "title": "Aus Häufigkeiten auf das Zufallsgerät schließen",
              "description": "Mit relativen Häufigkeiten entscheiden, welches Glücksrad benutzt wurde oder wie viele Kugeln jeder Farbe im Beutel sein könnten.",
              "coverage": "new",
              "levels": {
                "1": "zwei Glücksräder, deutlich verschiedene Häufigkeiten",
                "2": "drei Glücksräder mit ähnlichen Anteilen",
                "3": "Anzahl der Murmeln jeder Farbe bei 30 Murmeln im Beutel schätzen"
              },
              "typeHint": "Auswahl bzw. Zahlfelder (Prüfung über die Anteile mit Toleranz)",
              "digital": "gut"
            },
            {
              "id": "zufall-schaetzung-beurteilen",
              "title": "Wahrscheinlichkeitsschätzungen beurteilen",
              "description": "Prüfen, ob Schätzungen möglich sind (Summe 1) und zu Versuchsergebnissen passen.",
              "coverage": "new",
              "levels": {
                "1": "Summe ergibt nicht 100 %",
                "2": "beste Schätzung zu einem Versuchsergebnis wählen",
                "3": "Stolperstelle „Pasch oder kein Pasch, also 50 %“"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-6-2-lange-versuchsreihen",
          "number": "6.2",
          "title": "Lange Versuchsreihen",
          "blocks": [
            {
              "id": "zufall-stabilisierung",
              "title": "Stabilisierung relativer Häufigkeiten erkennen",
              "description": "Relative Häufigkeiten wachsender Versuchsreihen berechnen und den Schätzwert für die Wahrscheinlichkeit angeben.",
              "coverage": "new",
              "levels": {
                "1": "3 Spalten",
                "2": "6 Spalten, auf Hundertstel runden",
                "3": "Diagramm der relativen Häufigkeiten deuten und passenden Versuch wählen"
              },
              "typeHint": "Tabelle ausfüllen und Auswahl des Schätzwerts",
              "digital": "gut"
            },
            {
              "id": "zufall-erwartung",
              "title": "Erwartete Anzahlen hochrechnen",
              "description": "Mit einem Schätzwert der Wahrscheinlichkeit die zu erwartende Anzahl bei n Versuchen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "P = 0,5 oder 0,25 bei 100 oder 1000 Versuchen",
                "2": "P = 0,4 oder 0,48",
                "3": "P in Prozent, Umrechnung auf eine Woche (220 000 Pannen pro Jahr)"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "zufall-experimentieren",
              "title": "Selbst experimentieren und Wahrscheinlichkeiten schätzen",
              "description": "Im Experimentierfeld ein Zufallsgerät mit unbekannter Wahrscheinlichkeit oft ausführen und einen Schätzwert angeben.",
              "coverage": "new",
              "levels": {
                "1": "Münze, 50 Würfe",
                "2": "gezinkter Würfel, 200 Würfe",
                "3": "„Reißzwecke“ mit verborgener Wahrscheinlichkeit, Toleranz 0,05 nach 500 Würfen"
              },
              "typeHint": "Experimentierfeld (Zufallsgenerator mit automatischer Strichliste), Schätzwert mit Toleranz",
              "digital": "eingeschränkt (echtes Werfen bleibt analog, in der App simulierter Zufall)"
            },
            {
              "id": "zufall-grosse-zahlen",
              "title": "Aussagen zu kurzen und langen Versuchsreihen beurteilen",
              "description": "Erkennen, dass kurze Versuchsreihen stark schwanken (10 Sechsen bei 20 Würfen, 7 von 10 gegen 700 von 1000).",
              "coverage": "new",
              "levels": {
                "1": "Ist der Würfel gezinkt?",
                "2": "Was ist wahrscheinlicher, 7 von 10 oder 70 von 100 Treffern?",
                "3": "Aussagen zweier Kinder zur Stabilisierung beurteilen"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-6-3-laplace-wahrscheinlichkeit",
          "number": "6.3",
          "title": "Laplace-Wahrscheinlichkeit",
          "blocks": [
            {
              "id": "laplace-erkennen",
              "title": "Laplace-Experimente erkennen",
              "description": "Entscheiden, ob alle Ergebnisse gleich wahrscheinlich sind.",
              "coverage": "new",
              "levels": {
                "1": "Münze und Würfel gegen Elfmeter",
                "2": "Glücksrad mit ungleichen Feldern, Streichholzschachtel",
                "3": "Fruchtgummi-Stolperstelle (Ergebnis „ein bestimmtes Stück“ gegen „eine Farbe“)"
              },
              "typeHint": "Auswahl (ja / nein) mit Begründung",
              "digital": "gut"
            },
            {
              "id": "laplace-berechnen",
              "title": "Laplace-Wahrscheinlichkeiten berechnen",
              "description": "Günstige und mögliche Ergebnisse zählen und P als gekürzten Bruch oder in Prozent angeben.",
              "coverage": "new",
              "levels": {
                "1": "Würfel mit einfachen Ereignissen",
                "2": "Skatkarten (Dame, Kreuz, schwarze Karte)",
                "3": "Buchstaben eines Wortes (Vokal, „kein A“)"
              },
              "typeHint": "Bruchfeld bzw. Prozentfeld",
              "digital": "gut"
            },
            {
              "id": "laplace-summenregel",
              "title": "Die Summenregel anwenden",
              "description": "Die Wahrscheinlichkeit eines Ereignisses durch Addieren der Einzelwahrscheinlichkeiten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "2 Ergebnisse",
                "2": "3–4 Ergebnisse (Primzahl würfeln)",
                "3": "Glücksrad mit Zahlen und Farben („blau oder grün“, „durch 3 teilbar“)"
              },
              "typeHint": "Lückentext mit Summanden-Bruchfeldern",
              "digital": "gut"
            },
            {
              "id": "laplace-urne-befuellen",
              "title": "Urne passend befüllen",
              "description": "Anzahlen roter und schwarzer Kugeln so wählen, dass P(rot) einen vorgegebenen Wert hat.",
              "coverage": "new",
              "levels": {
                "1": "50 %",
                "2": "0,2 oder ⅓",
                "3": "0,01, 0 und 1, Wirkung einer Verdopplung aller Kugeln"
              },
              "typeHint": "zwei Zahlfelder, geprüft über das Verhältnis (mehrere Lösungen erlaubt)",
              "digital": "gut"
            },
            {
              "id": "laplace-zaehlen",
              "title": "Ergebnisse systematisch zählen",
              "description": "Die Anzahl möglicher Ergebnisse bestimmen (Münzen, Zahlen aus Ziffernkarten, Auslosung) und damit Wahrscheinlichkeiten berechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Münzen",
                "2": "drei Münzen oder Zahlen aus drei Ziffern",
                "3": "vierstellige Zahlen aus 1, 2, 3, 4 (24 Möglichkeiten), P(endet mit 4)"
              },
              "typeHint": "Zahleingabe, dann Bruchfeld",
              "digital": "gut"
            },
            {
              "id": "laplace-wuerfel-duell",
              "title": "Welcher Würfel gewinnt öfter?",
              "description": "Zwei besonders beschriftete Würfel vergleichen, indem alle 36 Paare ausgezählt werden.",
              "coverage": "new",
              "levels": {
                "1": "normaler Würfel gegen Würfel mit lauter Dreien",
                "2": "zwei beschriftete Würfel, Tabelle teilweise vorgegeben",
                "3": "Würfel mit Augensumme 100, Empfehlung begründen"
              },
              "typeHint": "6×6-Tabelle (Gewinner je Feld) und Bruchfeld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-6-4-prognosen-durch-simulationen",
          "number": "6.4",
          "title": "Prognosen durch Simulationen",
          "blocks": [
            {
              "id": "simul-geraet-waehlen",
              "title": "Geeignetes Zufallsgerät wählen",
              "description": "Zu einer Wahrscheinlichkeit (½, ⅓, 0,8, 35 %) ein Zufallsgerät und das passende Ereignis zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Münze, Würfel",
                "2": "Glücksrad mit 10 Feldern, Urne",
                "3": "Zufallszahlen von 1 bis 20, Ikosaeder, Oktaeder durch zwei Tetraeder ersetzen"
              },
              "typeHint": "Zuordnen (Wahrscheinlichkeit ↔ Gerät und Ereignis)",
              "digital": "gut"
            },
            {
              "id": "simul-eignung-pruefen",
              "title": "Simulationsvorschläge prüfen",
              "description": "Entscheiden, ob ein vorgeschlagener Zufallsversuch den Vorgang mit der richtigen Wahrscheinlichkeit nachbildet.",
              "coverage": "new",
              "levels": {
                "1": "offensichtlich falsch (nur rote Kugeln in der Urne)",
                "2": "Würfel mit 1–4 für 80 %?",
                "3": "Vorschläge mit Zufallszahlen und Tabellenkalkulation"
              },
              "typeHint": "Auswahl je Vorschlag",
              "digital": "gut"
            },
            {
              "id": "simul-durchfuehren",
              "title": "Simulationen durchführen und auswerten",
              "description": "Mit dem Zufallsgenerator Serien simulieren, auszählen und einen Schätzwert angeben.",
              "coverage": "new",
              "levels": {
                "1": "zwei Münzen, genau einmal Zahl",
                "2": "zweimal hintereinander eine Sechs",
                "3": "fünf Treffer bei Trefferwahrscheinlichkeit 0,8, Geburtstagsmonate von sechs Kindern"
              },
              "typeHint": "Experimentierfeld (Serien per Knopf, automatische Auswertung) und Schätzwert mit Toleranz",
              "digital": "gut (die Simulation ist hier selbst das Verfahren)"
            },
            {
              "id": "simul-tabellenkalkulation",
              "title": "Simulationen in einer Tabellenkalkulation lesen",
              "description": "Formeln wie =ZUFALLSBEREICH(1;6) und =ZÄHLENWENN(C1:C500;1)/500 deuten.",
              "coverage": "new",
              "levels": {
                "1": "Zufallszahlen für Münze und Würfel",
                "2": "Summe zweier Zufallszahlen",
                "3": "Auswertung mit ZÄHLENWENN und Division durch n"
              },
              "typeHint": "Auswahl der richtigen Formel bzw. Formel ↔ Bedeutung zuordnen",
              "digital": "gut (die Tabellenkalkulation selbst bleibt am Rechner)"
            },
            {
              "id": "simul-serien-beurteilen",
              "title": "Wahrscheinlichkeiten von Serien beurteilen",
              "description": "Erkennen, dass jede bestimmte Folge von Münzwürfen gleich wahrscheinlich ist.",
              "coverage": "new",
              "levels": {
                "1": "zwei Serien der Länge 3",
                "2": "„sieht zufälliger aus“ gegen „ist wahrscheinlicher“",
                "3": "Stolperstelle Sven mit drei Serien der Länge 10"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-6-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-zufall-summe",
              "title": "Zwei Würfel: Wer gewinnt?",
              "description": "Wetten, dann am Ergebnisraster zählen: Wer ist im Vorteil? Welche Angebote machen das Spiel fair?",
              "coverage": "new",
              "levels": {
                "1": "wetten, zwei Summen gegen die Summe 7",
                "2": "wetten, andere Ereignisse wie „kleiner als 6“ oder Pasch",
                "3": "alle fairen Angebote finden, auch mit mehreren Summen"
              },
              "typeHint": "Vermutung, Ergebnisraster, Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zufall-urne",
              "title": "Urne mit Bedingung",
              "description": "Eine Lostrommel so füllen, dass die Wahrscheinlichkeiten stimmen: kleinste Anzahl vermuten, finden, füllen und weitere finden.",
              "coverage": "new",
              "levels": {
                "1": "zwei Farben, kleinste Trommel füllen",
                "2": "zusätzlich eine größere Trommel und die Regel",
                "3": "drei Farben, grün doppelt so wahrscheinlich wie blau"
              },
              "typeHint": "Vermutung, Zahlenlücken, offene Zahlenlücke, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zufall-folge",
              "title": "Mehrmals Kopf in Folge",
              "description": "Folgen von Münzwürfen zählen, zeigen, dass nach mehrmals Kopf Zahl nicht wahrscheinlicher ist, und Folgen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "3 oder 4 Würfe: vermuten, zählen, Irrtum prüfen",
                "2": "4 oder 5 Würfe, Folgen vergleichen",
                "3": "5 bis 7 Würfe, Folgen vergleichen"
              },
              "typeHint": "Vermutung, Zahlenlücken, Auswahl im Text, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zufall-tuer",
              "title": "Das Ziegenproblem",
              "description": "Erst vermuten (Türen im Bild), dann mit allen Fällen prüfen, ob Bleiben oder Wechseln besser ist.",
              "coverage": "new",
              "levels": {
                "1": "3 Türen",
                "2": "4 oder 5 Türen",
                "3": "5 bis 7 Türen, dazu 100 Türen"
              },
              "typeHint": "Türenbild, Vermutung, Tabelle mit Auswahl, Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-zufalls-detektiv",
              "title": "Spiel: Zufalls-Detektiv",
              "description": "Am Tatort liegt ein Säckchen mit Kugeln. Ziehe Kugeln, rechne die Anteile aus, vergleiche sie mit den Mischungen der Verdächtigen und klage die richtige Figur an. Sichere Beweise bringen Punkte, aber jede Kugel kostet eine Münze.",
              "coverage": "new",
              "levels": {
                "1": "drei Verdächtige, zwei Farben, Mischungen in Prozent",
                "2": "drei Farben, Mischungen als Kugelzahlen",
                "3": "vier Verdächtige, verschieden große Säckchen mit ähnlichen Anteilen"
              },
              "typeHint": "Spiel (Kugeln ziehen, relative Häufigkeiten berechnen und mit Mischungen vergleichen, anklagen), allein am Tablet",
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
      "id": "f7-kapitel-7",
      "number": "7",
      "title": "Gleichungen",
      "sections": [
        {
          "id": "f7-7-1-variablen-und-terme",
          "number": "7.1",
          "title": "Variablen und Terme",
          "blocks": [
            {
              "id": "term-wert-berechnen",
              "title": "Werte von Termen berechnen",
              "description": "Zahlen für Variablen einsetzen, auch bei mehrfach vorkommender Variable und negativen Zahlen (in Klammern).",
              "coverage": "new",
              "levels": {
                "1": "eine Variable, natürliche Zahlen",
                "2": "negative Zahlen und Brüche, Variable kommt doppelt vor",
                "3": "zwei Variablen, Tabelle mit vier Wertepaaren"
              },
              "typeHint": "Zahleingabe, leicht mit Zwischenzeile „5 · ☐ + 3“",
              "digital": "gut"
            },
            {
              "id": "term-wertetabelle",
              "title": "Wertetabellen zu Termen ausfüllen",
              "description": "Für mehrere x-Werte die Termwerte eintragen bzw. Tabellenspalten den passenden Termen zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "2x + 1 für x = 1, 2, 5, 10",
                "2": "Terme mit Klammern",
                "3": "Spalten den Termen zuordnen, ein Term passt nicht und wird selbst ausgewertet"
              },
              "typeHint": "Tabelle ausfüllen bzw. Zuordnen",
              "digital": "gut"
            },
            {
              "id": "term-aus-text",
              "title": "Terme aus Wortbeschreibungen aufstellen",
              "description": "Beschreibungen wie „das Fünffache einer um 3 verminderten Zahl“ in einen Term übersetzen.",
              "coverage": "new",
              "levels": {
                "1": "Doppeltes, Summe mit einer Zahl (Auswahl)",
                "2": "zwei Rechenschritte",
                "3": "Klammern nötig, Produkt aus Zahl und Summe"
              },
              "typeHint": "Term-Feld (Variablentaste, Prüfung durch Einsetzen); leicht als Auswahl",
              "digital": "gut"
            },
            {
              "id": "term-in-worten",
              "title": "Terme in Worten beschreiben",
              "description": "Zu einem Term die passende Beschreibung wählen.",
              "coverage": "new",
              "levels": {
                "1": "4 · x, a + 2",
                "2": "7 + 2 · y",
                "3": "6 · (x + 4) gegen 6 · x + 4 als Ablenker"
              },
              "typeHint": "Zuordnen (Term ↔ Text)",
              "digital": "gut"
            },
            {
              "id": "term-sachsituation",
              "title": "Terme zu Sachsituationen aufstellen",
              "description": "Kosten mit Grundbetrag und Preis pro Stück, abbrennende Kerze, wachsender Baum als Term beschreiben.",
              "coverage": "new",
              "levels": {
                "1": "nur Preis pro Stück",
                "2": "Grundbetrag plus Preis pro Stück (Eintritt 4 € plus 2,50 € je Fahrt)",
                "3": "Abnahme (30 − 1,5 · x) und sinnvolle Einsetzungen für x wählen"
              },
              "typeHint": "Koeffizientenfelder „☐ · x + ☐“ bzw. Term-Feld",
              "digital": "gut"
            },
            {
              "id": "term-figurenfolge",
              "title": "Terme für Figurenfolgen finden",
              "description": "Die Anzahl der Punkte oder Streichhölzer der n-ten Figur als Term angeben und für große n berechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei mehr je Figur",
                "2": "Streichholzmuster (3 · n + 1)",
                "3": "Umkehrfrage „Gibt es eine Figur mit 45 Hölzern?“"
              },
              "typeHint": "Tabelle, dann Koeffizientenfelder „☐ · n + ☐“ und Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "term-einsetzen-fehler",
              "title": "Fehler beim Einsetzen finden",
              "description": "Typische Fehler (fehlende Klammer bei negativen Zahlen, Variable nicht überall ersetzt) erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Variable einmal nicht ersetzt",
                "2": "negative Zahl ohne Klammer (6 − x für x = −4)",
                "3": "Punkt vor Strich missachtet"
              },
              "typeHint": "Richtig/Falsch mit Korrektur als Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-7-2-aequivalente-terme-und-termumformungen",
          "number": "7.2",
          "title": "Äquivalente Terme und Termumformungen",
          "blocks": [
            {
              "id": "term-aequivalenz-pruefen",
              "title": "Äquivalenz durch Einsetzen prüfen",
              "description": "Terme für mehrere Zahlen auswerten; ein einziger abweichender Wert widerlegt die Äquivalenz.",
              "coverage": "new",
              "levels": {
                "1": "zwei Terme, 3 Zahlen",
                "2": "den nicht äquivalenten Term aus 4 finden",
                "3": "Terme, die für einzelne Zahlen übereinstimmen, aber nicht äquivalent sind (Stolperstelle Maria)"
              },
              "typeHint": "Tabelle mit Termwerten, dann Auswahl (äquivalent / nicht äquivalent)",
              "digital": "gut"
            },
            {
              "id": "term-zusammenfassen",
              "title": "Gleichartige Glieder zusammenfassen",
              "description": "Vielfache derselben Variablen und die Zahlen zusammenfassen (3a + 4 − 5a + 2 = −2a + 6).",
              "coverage": "new",
              "levels": {
                "1": "nur Variablenglieder mit positiven Koeffizienten",
                "2": "Variablen und Zahlen gemischt, negative Koeffizienten",
                "3": "Dezimalkoeffizienten, zwei Variablen („☐a + ☐b“)"
              },
              "typeHint": "Koeffizientenfelder „☐a + ☐“ (Normalform erzwungen)",
              "digital": "gut"
            },
            {
              "id": "term-ausmultiplizieren",
              "title": "Klammern ausmultiplizieren",
              "description": "Mit dem Distributivgesetz ausmultiplizieren, auch mit negativem Faktor.",
              "coverage": "new",
              "levels": {
                "1": "positiver Faktor vor der Klammer",
                "2": "negativer Faktor (−2 · (3 + 7x))",
                "3": "Faktor hinter der Klammer mit Komma ((8 − 2x) · (−0,5)), danach zusammenfassen"
              },
              "typeHint": "Koeffizientenfelder",
              "digital": "gut"
            },
            {
              "id": "term-umfang",
              "title": "Umfangsterme von Figuren aufstellen und vereinfachen",
              "description": "Die Seitenlängen einer Figur (x, x + 1,5, 3x) addieren und zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck mit a und b",
                "2": "Dreieck oder Vieleck mit x-Termen",
                "3": "L-förmige Figur, zwei Variablen"
              },
              "typeHint": "Koeffizientenfelder",
              "digital": "gut"
            },
            {
              "id": "term-umformung-fehler",
              "title": "Fehler bei Termumformungen finden",
              "description": "Umformungen wie 3 + x + 4x = 7x oder 9x − x = 9 prüfen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Zahl und Variable zusammengefasst",
                "2": "Koeffizient 1 vergessen",
                "3": "Vorzeichenfehler beim Ausmultiplizieren"
              },
              "typeHint": "fehlerhafte Umformung antippen, Korrektur in Koeffizientenfeldern",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-7-3-gleichungen",
          "number": "7.3",
          "title": "Gleichungen",
          "blocks": [
            {
              "id": "gleichung-loesung-pruefen",
              "title": "Lösungen durch Einsetzen prüfen",
              "description": "Entscheiden, ob eine Zahl die Gleichung erfüllt.",
              "coverage": "new",
              "levels": {
                "1": "4x + 14 = 40 für x = 4",
                "2": "Variable auf beiden Seiten",
                "3": "alle Lösungen aus den ganzen Zahlen von −4 bis 4 auswählen (auch zwei Lösungen)"
              },
              "typeHint": "Einsetz-Zeile und Auswahl (wahre / falsche Aussage)",
              "digital": "gut"
            },
            {
              "id": "gleichung-probieren",
              "title": "Gleichungen durch Probieren lösen",
              "description": "Zahlen einsetzen, bis eine wahre Aussage entsteht, und systematisch eingrenzen.",
              "coverage": "new",
              "levels": {
                "1": "Lösung zwischen 1 und 10",
                "2": "Variable auf beiden Seiten",
                "3": "systematisch zwischen 1 und 20 eingrenzen"
              },
              "typeHint": "Probiertabelle (x | linke Seite | rechte Seite) und Lösung",
              "digital": "gut"
            },
            {
              "id": "gleichung-loesung-zuordnen",
              "title": "Gleichungen und Lösungen zuordnen",
              "description": "Zu mehreren Gleichungen die passenden Lösungen finden.",
              "coverage": "new",
              "levels": {
                "1": "3 Paare mit natürlichen Lösungen",
                "2": "5 Paare, negative Lösungen",
                "3": "Dezimallösungen und Ablenker"
              },
              "typeHint": "Zuordnen",
              "digital": "gut"
            },
            {
              "id": "gleichung-rueckwaerts",
              "title": "Gleichungen durch Rückwärtsrechnen lösen",
              "description": "Die Gleichung als Rechenkette darstellen (vorwärts mit Pfeilen) und von rechts nach links mit den Umkehrungen zurückrechnen, dann die Probe machen.",
              "coverage": "new",
              "levels": {
                "1": "ein Rechenschritt (x + 9 = 52)",
                "2": "zwei Schritte (6x + 7 = 31)",
                "3": "Klammern ((x + 1) · 8 = 56) und negative Zahlen"
              },
              "typeHint": "Pfeilbild mit Operator- und Zahlenlücken",
              "digital": "gut"
            },
            {
              "id": "gleichung-zahlenraetsel",
              "title": "Zahlenrätsel als Gleichung aufstellen und lösen",
              "description": "Zu „Ich denke mir eine Zahl …“ die Gleichung aufstellen und lösen.",
              "coverage": "new",
              "levels": {
                "1": "ein Rechenschritt",
                "2": "zwei Rechenschritte",
                "3": "Klammer nötig ((x + 5) · 4 = 48), Alter von Geschwistern"
              },
              "typeHint": "Auswahl bzw. Koeffizientenfelder der Gleichung, dann Lösung",
              "digital": "gut"
            },
            {
              "id": "gleichung-rueckwaerts-fehler",
              "title": "Fehler beim Rückwärtsrechnen finden",
              "description": "Umkehroperationen in falscher Reihenfolge erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "falsche Umkehroperation",
                "2": "falsche Reihenfolge (Stolperstelle Mia)",
                "3": "Probe deckt den Fehler auf, richtige Lösung angeben"
              },
              "typeHint": "fehlerhaften Schritt antippen, Korrektur als Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-7-4-aequivalenzumformungen",
          "number": "7.4",
          "title": "Äquivalenzumformungen",
          "blocks": [
            {
              "id": "gleichung-waage",
              "title": "Gleichungen am Waagemodell lösen",
              "description": "Ein Waagebild in eine Gleichung übersetzen und die Schritte (auf beiden Seiten wegnehmen, halbieren) nachvollziehen.",
              "coverage": "new",
              "levels": {
                "1": "nur Kugeln wegnehmen",
                "2": "x-Gewichte auf beiden Seiten",
                "3": "Bilderserie, zu jedem Schritt die Umformung angeben"
              },
              "typeHint": "Waage-Anzeige, Gleichung in Koeffizientenfeldern, Umformungsschritt wählen",
              "digital": "gut"
            },
            {
              "id": "gleichung-umformung-ausfuehren",
              "title": "Eine Äquivalenzumformung ausführen",
              "description": "Eine vorgegebene Umformung (| − 7, | : (−8), | − 3x) auf beiden Seiten anwenden.",
              "coverage": "new",
              "levels": {
                "1": "Zahl addieren oder subtrahieren",
                "2": "durch eine negative Zahl dividieren",
                "3": "Term mit x subtrahieren"
              },
              "typeHint": "Umformungskette, nächste Zeile in Koeffizientenfeldern",
              "digital": "gut"
            },
            {
              "id": "gleichung-umformung-waehlen",
              "title": "Passende Umformung angeben",
              "description": "Zu zwei aufeinanderfolgenden Zeilen die Umformung hinter dem Strich ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "+ und −",
                "2": "· und :",
                "3": "Terme mit x"
              },
              "typeHint": "Rechenbefehl-Feld (Rechenzeichen wählen, Zahl oder Term eingeben)",
              "digital": "gut"
            },
            {
              "id": "gleichung-loesen-einseitig",
              "title": "Gleichungen der Form ax + b = c lösen",
              "description": "Sortieren, isolieren und die Probe machen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Lösung, positiver Koeffizient",
                "2": "negative Zahlen",
                "3": "Dezimalzahlen (0,5 + 0,5x = 2,5)"
              },
              "typeHint": "Umformungskette (Befehl wählen, neue Zeile in Koeffizientenfeldern), Ergebnis x = ☐",
              "digital": "gut"
            },
            {
              "id": "gleichung-loesen-beidseitig",
              "title": "Gleichungen mit der Variablen auf beiden Seiten lösen",
              "description": "x-Terme auf eine Seite, Zahlen auf die andere bringen.",
              "coverage": "new",
              "levels": {
                "1": "3x + 14 = 5x",
                "2": "7x + 5 = 3x + 9",
                "3": "Dezimalzahlen und negative Lösungen"
              },
              "typeHint": "Umformungskette",
              "digital": "gut"
            },
            {
              "id": "gleichung-vereinfachen-loesen",
              "title": "Seiten erst vereinfachen, dann lösen",
              "description": "Zusammenfassen und Klammern ausmultiplizieren, bevor umgeformt wird.",
              "coverage": "new",
              "levels": {
                "1": "eine Seite zusammenfassen",
                "2": "beide Seiten zusammenfassen",
                "3": "Klammern (3 · (2x + 1) = −9, 4 · (c + 7) − 3 · (2c + 3) = 25)"
              },
              "typeHint": "Umformungskette",
              "digital": "gut"
            },
            {
              "id": "gleichung-brueche",
              "title": "Gleichungen mit Brüchen lösen",
              "description": "Zuerst mit dem Hauptnenner multiplizieren, dann wie gewohnt lösen.",
              "coverage": "new",
              "levels": {
                "1": "ein Nenner",
                "2": "Nenner 2 und 3",
                "3": "verschiedene Nenner auf beiden Seiten"
              },
              "typeHint": "Umformungskette (erster Befehl „· Hauptnenner“)",
              "digital": "gut"
            },
            {
              "id": "gleichung-umformung-fehler",
              "title": "Fehler in Umformungen finden",
              "description": "Den falschen Schritt (nur eine Seite umgeformt, Vorzeichenfehler, durch die falsche Zahl geteilt) erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "nur eine Seite umgeformt",
                "2": "Vorzeichenfehler",
                "3": "Stolperstelle mit zwei Fehlern"
              },
              "typeHint": "fehlerhafte Zeile antippen, korrigierte Zeile in Koeffizientenfeldern",
              "digital": "gut"
            },
            {
              "id": "gleichung-raetsel-beidseitig",
              "title": "Zahlenrätsel mit Variablen auf beiden Seiten lösen",
              "description": "Rätsel wie „Das Sechsfache einer Zahl ist um 12 größer als ihr Vierfaches“ als Gleichung aufstellen und lösen.",
              "coverage": "new",
              "levels": {
                "1": "ohne Klammern",
                "2": "Differenz und Vielfaches",
                "3": "Klammern auf beiden Seiten, Zahlenmauern mit x in der unteren Reihe"
              },
              "typeHint": "Gleichung in Koeffizientenfeldern (☐x + ☐ = ☐x + ☐), dann Lösung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-7-5-sonderfaelle-beim-loesen-von-gleichungen",
          "number": "7.5",
          "title": "Sonderfälle beim Lösen von Gleichungen",
          "blocks": [
            {
              "id": "gleichung-loesungsanzahl",
              "title": "Anzahl der Lösungen bestimmen",
              "description": "Nach dem Vereinfachen entscheiden: keine, genau eine oder unendlich viele Lösungen.",
              "coverage": "new",
              "levels": {
                "1": "direkt erkennbar (x + 5 = x + 6)",
                "2": "nach Zusammenfassen",
                "3": "nach Ausmultiplizieren von Klammern"
              },
              "typeHint": "Auswahl",
              "digital": "gut"
            },
            {
              "id": "gleichung-loesungsmenge",
              "title": "Lösungsmenge angeben",
              "description": "Die Lösungsmenge als L = {Zahl}, L = { } oder L = ℚ notieren.",
              "coverage": "new",
              "levels": {
                "1": "einfache Gleichungen",
                "2": "gemischte Serie mit allen drei Fällen",
                "3": "Klammern und Dezimalzahlen"
              },
              "typeHint": "Lösungsmengen-Feld (Auswahl { } / ℚ / {Zahl} mit Zahlfeld)",
              "digital": "gut"
            },
            {
              "id": "gleichung-sonderfall-bilden",
              "title": "Gleichungen mit vorgegebener Lösungsmenge bilden",
              "description": "Die rechte Seite einer Gleichung (−2x + 8 = ☐x + ☐) so ergänzen, dass keine, eine oder unendlich viele Lösungen entstehen.",
              "coverage": "new",
              "levels": {
                "1": "unendlich viele Lösungen",
                "2": "keine Lösung",
                "3": "a · x = b für L = {0}, L = { } und L = ℚ"
              },
              "typeHint": "Koeffizientenfelder, Prüfung durch Lösen der entstandenen Gleichung",
              "digital": "gut"
            },
            {
              "id": "gleichung-sonderfall-fehler",
              "title": "Fehler bei Sonderfällen erkennen",
              "description": "Multiplikation mit 0, Division durch x oder eine falsch notierte Lösungsmenge finden.",
              "coverage": "new",
              "levels": {
                "1": "falsche Lösungsmenge bei wahrer Aussage",
                "2": "mit 0 multipliziert",
                "3": "durch x dividiert (Lösung 0 geht verloren)"
              },
              "typeHint": "fehlerhaften Schritt antippen und richtige Lösungsmenge wählen",
              "digital": "gut"
            },
            {
              "id": "gleichung-schachteln",
              "title": "Bildgleichungen mit Streichholzschachteln deuten",
              "description": "Aus einem Bild mit Schachteln und einzelnen Hölzern die Gleichung aufstellen und die Anzahl der Lösungen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "genau eine Lösung",
                "2": "keine Lösung",
                "3": "unendlich viele Lösungen, Begründung wählen"
              },
              "typeHint": "Bildanzeige, Koeffizientenfelder und Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-streifzug-termjagd",
          "number": "",
          "title": "Streifzug: Termjagd",
          "blocks": [
            {
              "id": "termjagd-zug",
              "title": "Zugweiten mit Termen berechnen",
              "description": "Für eine gewürfelte Augenzahl den Termwert und das erreichte Feld bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "x + 3 und 2 · x",
                "2": "12 − x, negative Werte bedeuten zurück",
                "3": "x² bzw. x³"
              },
              "typeHint": "Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "termjagd-term-waehlen",
              "title": "Den günstigeren Term wählen",
              "description": "Für alle Augenzahlen beide Terme auswerten und den Term mit mehr Treffermöglichkeiten wählen.",
              "coverage": "new",
              "levels": {
                "1": "Zielfeld nur erreichen",
                "2": "Zielfeld genau treffen",
                "3": "Spielvariante „Genau“ mit drei Termen"
              },
              "typeHint": "Tabelle (Augenzahl | Term A | Term B) und Auswahl",
              "digital": "gut"
            },
            {
              "id": "termjagd-gleichungsfeld",
              "title": "Gleichungsfelder lösen",
              "description": "Die Augenzahlen bestimmen, die eine der beiden Gleichungen erfüllen.",
              "coverage": "new",
              "levels": {
                "1": "2 · x = 6",
                "2": "6 = −6 + 2 · x",
                "3": "(x − 1) · (x − 3) = 0"
              },
              "typeHint": "Mehrfachauswahl der Augenzahlen 1 bis 6",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "f7-7-6-mit-gleichungen-modellieren",
          "number": "7.6",
          "title": "Mit Gleichungen modellieren",
          "blocks": [
            {
              "id": "modell-gleichung-aufstellen",
              "title": "Sachsituationen in Gleichungen übersetzen",
              "description": "Die Variable festlegen und die passende Gleichung aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "eine Unbekannte, direkte Übersetzung",
                "2": "Summe mehrerer Terme (Laufzeiten an fünf Tagen)",
                "3": "Anteile einer Strecke (¼ + ⅓ + ⅖ und 1 km)"
              },
              "typeHint": "Auswahl der Variablenbedeutung, Gleichung in Koeffizientenfeldern",
              "digital": "gut"
            },
            {
              "id": "modell-loesung-deuten",
              "title": "Lösungen im Sachkontext deuten",
              "description": "Die Lösung des Modells sinnvoll runden und auf Plausibilität prüfen.",
              "coverage": "new",
              "levels": {
                "1": "aufrunden bei „mindestens“",
                "2": "negative oder gebrochene Lösung ist nicht sinnvoll",
                "3": "Stolperstelle Marla (Lösung widerlegt die Behauptung)"
              },
              "typeHint": "Auswahl (aufrunden / abrunden / nicht sinnvoll) und Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "modell-tarifvergleich",
              "title": "Tarife mit Gleichungen vergleichen",
              "description": "Kostenterme zweier Angebote gleichsetzen und bestimmen, ab wann welches günstiger ist.",
              "coverage": "new",
              "levels": {
                "1": "Terme gegeben, nur gleichsetzen",
                "2": "Terme selbst aufstellen (Mietwagen 40 € + 0,60 € je km gegen 30 € + 0,70 € je km)",
                "3": "Bereiche angeben („bis … km ist … günstiger“)"
              },
              "typeHint": "zwei Terme in Koeffizientenfeldern, Gleichung lösen, Auswahl „günstiger ab …“",
              "digital": "gut"
            },
            {
              "id": "modell-sachaufgabe",
              "title": "Sachaufgaben mit Gleichungen lösen",
              "description": "Aufgaben zu Buchseiten und Zeilen, Fußballpunkten, Sammelbildern oder Umschlägen im Quiz mit einer Gleichung lösen.",
              "coverage": "new",
              "levels": {
                "1": "Gleichungsgerüst vorgegeben",
                "2": "Gleichung selbst aufstellen",
                "3": "zwei Bedingungen (Siege, Unentschieden und Punkte)"
              },
              "typeHint": "Zahleingabe, leicht mit Gleichungsgerüst",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-7-7-verhaeltnisgleichungen",
          "number": "7.7",
          "title": "Verhältnisgleichungen",
          "blocks": [
            {
              "id": "verhaeltnis-aufstellen",
              "title": "Verhältnisgleichungen zu Sachsituationen aufstellen",
              "description": "Die passende Verhältnisgleichung wählen oder aufstellen (Bildformat, Mischungsverhältnis, Wechselkurs, Stundenlohn).",
              "coverage": "new",
              "levels": {
                "1": "Bildformat 3 : 4, Höhe gegeben",
                "2": "Mischungsverhältnis Konzentrat zu Wasser",
                "3": "passende Gleichungen aus mehreren auswählen (vertauschte Größen als Ablenker)"
              },
              "typeHint": "Auswahl aus 4 Verhältnisgleichungen bzw. Bruchfelder mit x-Kärtchen",
              "digital": "gut"
            },
            {
              "id": "verhaeltnis-kreuz",
              "title": "Verhältnisgleichungen durch Multiplizieren über Kreuz lösen",
              "description": "Verhältnisse als Brüche schreiben (x : 12 bedeutet x/12), x im Zähler durch Multiplizieren beider Seiten, sonst über Kreuz (zwei Bögen zeigen die Paare).",
              "coverage": "new",
              "levels": {
                "1": "x im Zähler, ganzzahlig (beide Seiten mit der Zahl unter x multiplizieren)",
                "2": "x im Nenner (über Kreuz)",
                "3": "Dezimalzahlen, über Kreuz, Probe"
              },
              "typeHint": "Bruchgleichung mit Lücken, Kreuz-Zeile [a] · x = [b] · [c], dann ausrechnen",
              "digital": "gut"
            },
            {
              "id": "verhaeltnis-sachaufgabe",
              "title": "Sachaufgaben mit Verhältnisgleichungen lösen",
              "description": "Aufgaben zu Preisgeld im Verhältnis 3 : 2, Kraftstoffverbrauch pro 100 km oder Wechselkursen lösen.",
              "coverage": "new",
              "levels": {
                "1": "ein Teil und das Verhältnis gegeben",
                "2": "Verbrauch pro 100 km (18,2 ℓ auf 550 km)",
                "3": "Gesamtbetrag im Verhältnis aufteilen"
              },
              "typeHint": "Zahleingabe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "verhaeltnis-fehler",
              "title": "Umformungsschritte bei Verhältnisgleichungen prüfen",
              "description": "Beschriebene Schritte nachvollziehen, Fehler finden und kürzere Wege erkennen.",
              "coverage": "new",
              "levels": {
                "1": "falsch über Kreuz multipliziert",
                "2": "Kehrwert falsch gebildet",
                "3": "Dreisatz und Verhältnisgleichung vergleichen (Schritte einander zuordnen)"
              },
              "typeHint": "fehlerhaften Schritt antippen, Korrektur als Zahleingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "f7-7-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-gl-raetsel",
              "title": "Der Zaubertrick",
              "description": "Ein Zaubertrick liefert immer dieselbe Zahl: ausprobieren, mit x erklären und einen eigenen Trick vollenden.",
              "coverage": "new",
              "levels": {
                "1": "vier Schritte, x fällt ganz weg",
                "2": "größere Faktoren, mehrfaches Abziehen der Zahl",
                "3": "fünf Schritte, auch negative Zahlen"
              },
              "typeHint": "Vermutung, Zahlenlücken, Termlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-gl-loesungen",
              "title": "Keine, eine oder unendlich viele Lösungen",
              "description": "Eine fehlende Zahl so wählen, dass eine Gleichung keine, genau eine oder unendlich viele Lösungen hat, und Gleichungen einordnen.",
              "coverage": "new",
              "levels": {
                "1": "fehlende Zahl als Faktor oder Summand",
                "2": "mit Klammer, auch Lösung x = vorgegeben",
                "3": "fünf Gleichungen einordnen und eine so verändern, dass sie keine Lösung hat"
              },
              "typeHint": "Zahlenlücken mit Bedingung, Auswahl im Tabellentext",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-gl-fehler",
              "title": "Der Fehlerdetektiv",
              "description": "Leas Lösung mit der Probe entlarven, den ersten Fehler finden und richtig weiterrechnen.",
              "coverage": "new",
              "levels": {
                "1": "drei Zeilen, positive Zahlen",
                "2": "auch negative Zahlen",
                "3": "Gleichung mit Klammer, vier Zeilen"
              },
              "typeHint": "Auswahl der Zeile, Zahlenlücke in der richtigen Zeile, Probe",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-gl-alter",
              "title": "Das Altersrätsel",
              "description": "Aus einer Geschichte über Alter eine Tabelle mit Termen und die Gleichung selbst aufstellen und lösen.",
              "coverage": "new",
              "levels": {
                "1": "in einigen Jahren",
                "2": "vor einigen Jahren",
                "3": "ohne Tabelle: Wann nur noch doppelt so alt ist gegeben, beide Alter gesucht"
              },
              "typeHint": "Termlücken in Tabelle, Gleichungslücke, Zahlenlücken mit Einheit",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-gl-waagen",
              "title": "Zwei Waagen, zwei Sorten",
              "description": "Zwei Balkenwaagen mit Früchten: ohne Probieren herausfinden, was jede Sorte wiegt.",
              "coverage": "new",
              "levels": {
                "1": "auf beiden Waagen liegt von einer Sorte gleich viel",
                "2": "vertauschte Anzahlen",
                "3": "erst eine Waage vervielfachen"
              },
              "typeHint": "Waagenbild, Zahlenlücken mit Einheit",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-waagenmeister",
              "title": "Spiel: Waagenmeister",
              "description": "Eine Balkenwaage mit Kisten (x) und Gewichten. Wähle selbst die Umformung für beide Seiten. Geht sie auf einer Seite nicht, kippt die Waage. Am Ende springt die Kiste auf und zeigt x, mit Probe. Wer vorher richtig auf x wettet, gewinnt Münzen dazu.",
              "coverage": "new",
              "levels": {
                "1": "Gewichte und Kisten wegnehmen, ab der zweiten Waage auch teilen",
                "2": "Teilen mit größeren Zahlen und gemeinsamen Teilern",
                "3": "Kisten auf beiden Seiten, mehrere Schritte"
              },
              "typeHint": "Spiel (Waage mit Zügen auf beiden Seiten, Gleichung wird mitgeschrieben), allein am Tablet",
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
