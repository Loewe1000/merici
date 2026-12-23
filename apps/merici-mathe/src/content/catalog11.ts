// AUTOMATISCH ERZEUGT aus docs/KATALOG-KLASSE-11.md – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.
// Nur Struktur, Titel und eigene Kurzbeschreibungen.
import type { Book } from "./types";

export const klasse11: Book = {
  "id": "klasse-11",
  "title": "Mathematik Klasse 11",
  "grade": 11,
  "chapters": [
    {
      "id": "k11-kapitel-1",
      "number": "1",
      "title": "Beschreibende Statistik",
      "sections": [
        {
          "id": "k11-1-1-erhebung-von-daten",
          "number": "1.1",
          "title": "Erhebung von Daten",
          "blocks": [
            {
              "id": "stat-begriffe",
              "title": "Begriffe einer Erhebung zuordnen",
              "description": "In einer Beschreibung Grundgesamtheit, Merkmalsträger, Merkmal, Merkmalsausprägung, Stichprobe und Stichprobenumfang erkennen.",
              "coverage": "new",
              "levels": {
                "1": "ein kurzer Text, vier Begriffe zuordnen",
                "2": "Merkmal und Ausprägungen unterscheiden, n aus Angaben bestimmen",
                "3": "zweistufige Stichprobe (Klasse aus Schule), Ablenker"
              },
              "typeHint": "Zuordnen, Zahlfeld für n",
              "digital": "gut"
            },
            {
              "id": "stat-erhebung-beurteilen",
              "title": "Stichproben und Erhebungen beurteilen",
              "description": "Entscheiden, ob eine Erhebung aussagekräftig ist (Auswahl, Umfang, Zeitpunkt, Frage), und die Schwäche benennen.",
              "coverage": "new",
              "levels": {
                "1": "offensichtlich verzerrte Auswahl",
                "2": "zufällig, aber zu klein bzw. Zeitpunkt verzerrt; passende Erhebungsfrage zur Fragestellung wählen",
                "3": "zwei Erhebungen vergleichen, bessere begründen; Fehler im Erhebungsplan finden"
              },
              "typeHint": "Auswahl mit Begründungskärtchen, Sortieren (Planungsschritte)",
              "digital": "gut"
            },
            {
              "id": "stat-haeufigkeitstabelle",
              "title": "Häufigkeitstabellen erstellen und ergänzen",
              "description": "Aus einer Urliste auszählen; absolute und relative Häufigkeiten angeben; fehlende Werte über n und Summe 1 ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Urliste, n = 20, absolute Häufigkeiten",
                "2": "relative Häufigkeiten in Prozent; Lücken ergänzen, n erst bestimmen",
                "3": "n = 40, Dezimalzahlen, Kontrolle der Summe, zwei Lücken gemischt"
              },
              "typeHint": "Tabelle mit Zahlfeldern (Urliste angezeigt)",
              "digital": "gut"
            },
            {
              "id": "stat-saeulen-lesen",
              "title": "Säulendiagramme lesen und kritisch deuten",
              "description": "Häufigkeiten ablesen, n berechnen, Aussagen prüfen, manipulierte Achsen erkennen.",
              "coverage": "new",
              "levels": {
                "1": "absolute Häufigkeit ablesen, n bestimmen",
                "2": "Anteil in Prozent aus dem Diagramm",
                "3": "Aussagen wahr/falsch, abgeschnittene y-Achse erkennen"
              },
              "typeHint": "Diagrammanzeige, Zahlfelder, Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-1-2-lagemasse",
          "number": "1.2",
          "title": "Lagemaße",
          "blocks": [
            {
              "id": "lagemass-median",
              "title": "Median einer Urliste bestimmen",
              "description": "Liste ordnen, Position finden, bei gerader Anzahl mitteln.",
              "coverage": "new",
              "levels": {
                "1": "n ungerade, schon geordnet",
                "2": "n gerade, ungeordnet",
                "3": "Dezimalzahlen, negative Werte, n = 12"
              },
              "typeHint": "Sortierfeld, Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "lagemass-mittel-tabelle",
              "title": "Mittelwert aus Häufigkeitstabellen bestimmen",
              "description": "Summe xᵢ · aᵢ bzw. xᵢ · hᵢ.",
              "coverage": "new",
              "levels": {
                "1": "4 Ausprägungen, n = 20, absolut (ohne TR)",
                "2": "6 Ausprägungen, relative Häufigkeiten (0,25; 0,4)",
                "3": "fehlende rel. Häufigkeit ergänzen, Hilfszeile nicht vorgegeben, gerundet (TR)"
              },
              "typeHint": "Tabelle mit Hilfszeile (Lücken), Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "lagemass-median-tabelle",
              "title": "Median aus Häufigkeitstabellen bestimmen",
              "description": "Kumulierte Häufigkeit nutzen.",
              "coverage": "new",
              "levels": {
                "1": "n = 21 ungerade",
                "2": "n = 30 gerade, mittlere Werte in verschiedenen Spalten",
                "3": "relative Häufigkeiten, erste Überschreitung von 0,5"
              },
              "typeHint": "Tabelle mit Zeile kumuliert (Lücken), Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "lagemass-waehlen",
              "title": "Passendes Lagemaß wählen",
              "description": "Erkennen, welches Lagemaß die Situation beschreibt, und begründen; Aussagen über Lagemaße prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Lieblingsfarbe (Modalwert) vs. Noten",
                "2": "Gehälter mit Ausreißer (Median)",
                "3": "zweigipflige Verteilung, Mittel fällt in die Lücke; Aussage „Modalwert gibt es immer“"
              },
              "typeHint": "Auswahl mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "lagemass-ausreisser",
              "title": "Einfluss von Ausreißern auf Mittelwert und Median untersuchen",
              "description": "Wie ändern sich Lagemaße, wenn ein Wert wächst oder wegfällt.",
              "coverage": "new",
              "levels": {
                "1": "größten Wert streichen",
                "2": "Wert verzehnfachen, beide Lagemaße berechnen",
                "3": "Wert finden, bei dem das Mittel den Median übersteigt"
              },
              "typeHint": "Zahlfelder vorher/nachher, Auswahl",
              "digital": "gut"
            },
            {
              "id": "lagemass-wert-bedingung",
              "title": "Fehlenden Wert mit vorgegebenem Lagemaß bestimmen",
              "description": "Eine Zahl so wählen, dass Mittel oder Median eine Bedingung erfüllen (Zahlfeld mit Bedingungsprüfung; ersetzt „Liste konstruieren“ und „Mittel rückwärts“).",
              "coverage": "new",
              "levels": {
                "1": "Mittel gegeben, genau ein Wert gesucht",
                "2": "Median soll einen Wert haben",
                "3": "Mittel soll gleich dem Median sein / kleiner als Median"
              },
              "typeHint": "Zahlfeld mit `accept`, Schrittfolge",
              "digital": "gut (Bedingung statt Musterlösung)"
            }
          ]
        },
        {
          "id": "k11-1-3-streumasse",
          "number": "1.3",
          "title": "Streumaße",
          "blocks": [
            {
              "id": "streu-abweichungen",
              "title": "Abweichungen vom Mittelwert und ihre Quadrate berechnen",
              "description": "Hilfstabelle xᵢ − x̄ und (xᵢ − x̄)²; Summe der Abweichungen ist 0.",
              "coverage": "new",
              "levels": {
                "1": "4 Werte, ganzzahliges Mittel, Abweichungen und Summe 0",
                "2": "6 Werte, Quadrate",
                "3": "Dezimalwerte, eine Abweichung fehlt"
              },
              "typeHint": "Tabelle mit Lücken",
              "digital": "gut"
            },
            {
              "id": "streu-varianz-urliste",
              "title": "Varianz und Standardabweichung einer Urliste berechnen",
              "description": "Mittel → Abweichungsquadrate → Varianz → Wurzel.",
              "coverage": "new",
              "levels": {
                "1": "Varianz bis Schritt 3, n = 4–6, ganzzahliges Mittel",
                "2": "Standardabweichung als √(Zahl) im Formelfeld",
                "3": "Dezimalwerte, auf Hundertstel gerundet (TR)"
              },
              "typeHint": "Mehrschritt",
              "digital": "gut"
            },
            {
              "id": "streu-varianz-tabelle",
              "title": "Varianz und Standardabweichung aus Häufigkeitstabellen berechnen",
              "description": "Quadrierte Abweichungen gewichten.",
              "coverage": "new",
              "levels": {
                "1": "4 Ausprägungen, n = 10/20",
                "2": "5 Ausprägungen, n = 25",
                "3": "relative Häufigkeiten"
              },
              "typeHint": "Tabelle mit Hilfsspalten (Lücken)",
              "digital": "gut"
            },
            {
              "id": "streu-vergleichen",
              "title": "Datenreihen mit Kennwerten vergleichen",
              "description": "Mittel, Median, Spannweite, Standardabweichung zweier Reihen berechnen und bewerten.",
              "coverage": "new",
              "levels": {
                "1": "gleiches Mittel, Spannweiten vergleichen",
                "2": "Standardabweichungen berechnen",
                "3": "Spannweite und Standardabweichung widersprechen sich"
              },
              "typeHint": "Zahlfelder, Auswahl mit Begründung",
              "digital": "gut"
            },
            {
              "id": "streu-aenderung",
              "title": "Wirkung von Datenänderungen auf Mittel und Streumaße",
              "description": "Alle Werte verschieben bzw. strecken, einen Wert ändern.",
              "coverage": "new",
              "levels": {
                "1": "alle Werte + 5: Spannweite, Mittel",
                "2": "alle Werte verdoppeln: Standardabweichung",
                "3": "ein Wert ändert sich, Varianz wächst/fällt"
              },
              "typeHint": "Auswahl, Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "streu-68-regel",
              "title": "Die 68-%-Regel anwenden",
              "description": "Intervall [x̄ − s; x̄ + s] und Anteile.",
              "coverage": "new",
              "levels": {
                "1": "Intervall aus x̄ und s",
                "2": "Anteil bei n = 200",
                "3": "Regel an einer Datentabelle prüfen"
              },
              "typeHint": "Zahlfelder, Auswahl",
              "digital": "gut"
            },
            {
              "id": "streu-beurteilen",
              "title": "Streumaße sinnvoll wählen und deuten",
              "description": "Varianz/Standardabweichung/Spannweite, Einheiten, Sollwert.",
              "coverage": "new",
              "levels": {
                "1": "Einheit der Varianz",
                "2": "Messgenauigkeit, Sollwert",
                "3": "Spannweite nicht aussagekräftig"
              },
              "typeHint": "Auswahl mit Begründung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-1-4-klassierte-daten",
          "number": "1.4",
          "title": "Klassierte Daten",
          "blocks": [
            {
              "id": "klassdat-klassen-bilden",
              "title": "Daten in Klassen einteilen",
              "description": "Werte zuordnen und auszählen, Randwerte, Klassenbreite und -mitte.",
              "coverage": "new",
              "levels": {
                "1": "Breite 10, n = 20",
                "2": "Randwerte (170 ≤ x < 180)",
                "3": "unterschiedliche Breiten"
              },
              "typeHint": "Tabelle mit Zahlfeldern, Liste angezeigt",
              "digital": "gut"
            },
            {
              "id": "klassdat-dichte",
              "title": "Dichte aus relativer Häufigkeit berechnen",
              "description": "Dichte = relative Häufigkeit : Klassenbreite.",
              "coverage": "new",
              "levels": {
                "1": "Breite 10, Prozent",
                "2": "Dezimalzahlen, Breite 5 und 10",
                "3": "verschiedene Breiten, Dichte gerundet"
              },
              "typeHint": "Tabelle mit Lücken",
              "digital": "gut"
            },
            {
              "id": "klassdat-flaeche",
              "title": "Relative Häufigkeit aus Dichte und Klassenbreite bestimmen",
              "description": "Fläche der Säule.",
              "coverage": "new",
              "levels": {
                "1": "eine Säule",
                "2": "alle Säulen, Summe 1 kontrollieren",
                "3": "fehlende Höhe aus Summe 1"
              },
              "typeHint": "Zahlfelder, Histogramm angezeigt",
              "digital": "gut"
            },
            {
              "id": "klassdat-histogramm-lesen",
              "title": "Histogramme lesen und interpretieren",
              "description": "Anteile und Aussagen.",
              "coverage": "new",
              "levels": {
                "1": "Anteil einer Klasse",
                "2": "Anteil oberhalb eines Wertes",
                "3": "Aussagen zum Median, Fläche > 50 %"
              },
              "typeHint": "Histogramm-Anzeige, Zahlfelder, Auswahl",
              "digital": "gut (Anzeige über `coord`)"
            },
            {
              "id": "klassdat-histogramm-zeichnen",
              "title": "Histogramme zeichnen",
              "description": "Säulenhöhe nach Dichte.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Breiten",
                "2": "zwei Breiten",
                "3": "drei Breiten, Skala wählen"
              },
              "typeHint": "neues Format „Histogramm ziehen“ (Ersatz: Punkte setzen auf Säulenoberkanten + Grafikkärtchen)",
              "digital": "gut mit Ersatzform"
            },
            {
              "id": "klassdat-darstellung-beurteilen",
              "title": "Klassenbreite und Darstellung beurteilen",
              "description": "Wie Klassenbreite und Klassengrenzen das Bild verändern; Säulendiagramm vs. Histogramm bei ungleichen Breiten.",
              "coverage": "new",
              "levels": {
                "1": "zu breit, Details gehen verloren",
                "2": "Gipfel verschwindet; Randklassen wirken zu groß",
                "3": "Verschieben der Grenzen ändert das Bild"
              },
              "typeHint": "Auswahl mit Grafikkärtchen, Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "klassdat-mittel-naeherung",
              "title": "Mittelwert klassierter Daten näherungsweise bestimmen",
              "description": "Klassenmitten; Güte der Näherung.",
              "coverage": "new",
              "levels": {
                "1": "3 Klassen (ohne TR)",
                "2": "4 Klassen, relative Häufigkeiten",
                "3": "Breiten verschieden, Vergleich mit exaktem Mittel (Abweichung)"
              },
              "typeHint": "Tabelle mit Hilfsspalte, Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "klassdat-streuung-naeherung",
              "title": "Varianz und Standardabweichung klassierter Daten näherungsweise bestimmen",
              "description": "Mehrschritt aus Klassenmitten.",
              "coverage": "new",
              "levels": {
                "1": "3 Klassen, Wurzel stehen lassen",
                "2": "4 Klassen",
                "3": "gerundet (TR)"
              },
              "typeHint": "Mehrschritt",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-streifzug-boxplots",
          "number": "",
          "title": "Streifzug: Boxplots",
          "blocks": [
            {
              "id": "boxplot-fuenf-werte",
              "title": "Fünf-Werte-Zusammenfassung bestimmen",
              "description": "Minimum, Q₁, Median, Q₃, Maximum; Quartilsabstand.",
              "coverage": "new",
              "levels": {
                "1": "n = 7 oder 11",
                "2": "n gerade",
                "3": "n = 15–23, Quartilsabstand zusätzlich"
              },
              "typeHint": "Sortierfeld, Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "boxplot-lesen",
              "title": "Werte aus einem Boxplot ablesen",
              "description": "Kennwerte, Quartilsabstand, Anteile.",
              "coverage": "new",
              "levels": {
                "1": "Median, Extremwerte",
                "2": "Quartile, Quartilsabstand",
                "3": "Anteilsaussagen (mindestens 25 % über …)"
              },
              "typeHint": "Boxplot-Anzeige (über `coord`), Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "boxplot-zeichnen",
              "title": "Boxplots zeichnen",
              "description": "Fünf Marken setzen.",
              "coverage": "new",
              "levels": {
                "1": "fünf Werte gegeben",
                "2": "aus Urliste",
                "3": "aus Häufigkeitstabelle"
              },
              "typeHint": "Punkte setzen (Ersatz für Editor)",
              "digital": "gut mit Ersatzform"
            },
            {
              "id": "boxplot-vergleichen",
              "title": "Datensätze mit Boxplots vergleichen",
              "description": "Lage, Streuung, Aussagen, Robustheit gegen Ausreißer.",
              "coverage": "new",
              "levels": {
                "1": "Lage",
                "2": "Streuung, Überlappung",
                "3": "Aussagen zu Anteilen; wann Boxplot, wann Mittel/Standardabweichung"
              },
              "typeHint": "zwei Boxplots, Auswahl von Aussagen",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k11-1-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-kennwert-schmiede",
              "title": "Spiel: Kennwert-Schmiede",
              "description": "Punkte auf einem Zahlenstrahl so verschieben, dass Mittelwert, Median, Spannweite und Quartile vorgegebene Zielwerte haben. Erst live, dann nur nach dem Prüfen (begrenzte Prüfungen). Am Ende: nach einer Vorhersage dürfen nur zwei Punkte bewegt werden.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Punkte verschieben, Kennwerte live, viele richtige Lösungen), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-kennwerte",
              "title": "Zahlen mit vorgegebenen Kennwerten finden",
              "description": "Zahlen finden, die einen vorgegebenen Mittelwert, Median und eine Spannweite haben. Es gibt viele richtige Lösungen, geprüft wird die Bedingung.",
              "coverage": "new",
              "levels": {
                "1": "5 Zahlen, ein Wert je Seite frei",
                "2": "7 Zahlen, je zwei Werte frei",
                "3": "9 Zahlen, zwei verschiedene Lösungen"
              },
              "typeHint": "Zahlfelder mit Bedingung (Bereich je Feld, Summe über alle freien Felder), Mehrschritt",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-durchschnitt",
              "title": "Kann der Median so groß sein?",
              "description": "Aus Mittelwert und Anzahl die Gesamtsumme bestimmen, die Mindestsumme der oberen Hälfte berechnen und entscheiden, ob ein behaupteter Median möglich ist.",
              "coverage": "new",
              "levels": {
                "1": "Behauptung deutlich möglich oder deutlich unmöglich",
                "2": "Median nahe an der Grenze",
                "3": "ungerade Anzahl, mittlerer Wert zählt mit"
              },
              "typeHint": "Mehrschritt: Zahlfelder (auch negativer Rest), Auswahl mit Rückmeldung je Option",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-gruppen",
              "title": "Besser in jeder Gruppe, schlechter insgesamt",
              "description": "Gewichtete Gesamtschnitte zweier Kurse berechnen, mit dem einfachen Mittel der Gruppenschnitte vergleichen und das Paradox erklären.",
              "coverage": "new",
              "levels": {
                "1": "Gruppengrößen 10 und 90",
                "2": "auch 1 : 4, einfaches Mittel als Gegenprobe",
                "3": "wechselnde Größen"
              },
              "typeHint": "Tabelle, Zahlfelder, Auswahl der Begründung",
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
      "id": "k11-kapitel-2",
      "number": "2",
      "title": "Funktionen",
      "sections": [
        {
          "id": "k11-2-1-funktionen",
          "number": "2.1",
          "title": "Funktionen",
          "blocks": [
            {
              "id": "defmenge-intervall-schreibweise",
              "title": "Intervalle lesen und schreiben",
              "description": "Ungleichungen und Mengen ({x | −2 < x ≤ 5}, ℝ⁺, ℝ₀⁺, „ℝ ohne a“) als Intervall schreiben und umgekehrt; Randpunkte offen oder geschlossen.",
              "coverage": "new",
              "levels": {
                "1": "beschränkte Intervalle (offen, geschlossen, halboffen)",
                "2": "unbeschränkte Intervalle, ℝ⁺ und ℝ₀⁺",
                "3": "ℝ ohne eine Zahl (Vereinigung zweier Intervalle), Zahlengerade mit zwei Teilstücken lesen"
              },
              "typeHint": "Zuordnen/Auswahl von Intervall-Kärtchen bzw. Intervallfeld, Bilddarstellung auf der Zahlengerade",
              "digital": "gut (Intervallfeld; Ersatz: Kärtchen)"
            },
            {
              "id": "defmenge-bestimmen",
              "title": "Definitionsmenge bestimmen",
              "description": "Die Zahlen angeben, die man in einen Term einsetzen darf (Nenner ≠ 0, Radikand ≥ 0).",
              "coverage": "new",
              "levels": {
                "1": "1/(x − a), k/x, √x",
                "2": "√(x + a), 5/(2x − 6)",
                "3": "x/(x² − 9) (zwei Stellen), 1/√(a − x) (Rand offen), √(x + a)/(x − b)"
              },
              "typeHint": "Mehrschritt: Bedingung wählen bzw. als Ungleichung schreiben, dann Menge angeben (Intervallfeld; Ersatz: Ungleichungslücke „x ☐ ☐“ und Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "wertemenge-bestimmen",
              "title": "Wertemenge bestimmen",
              "description": "Aus Term oder Graph angeben, welche Funktionswerte vorkommen; Einschränkung der Definitionsmenge beachten.",
              "coverage": "new",
              "levels": {
                "1": "x² + 3, 5 − x², √x",
                "2": "√x − 2, Hyperbel (y ≠ 1) am Graphen",
                "3": "4/x², −1/x², x² auf [−2; 3] (Randwerte vergleichen)"
              },
              "typeHint": "Mehrschritt: kleinster/größter Wert bzw. „Kommt der Wert vor?“, dann Menge (Ungleichungslücke bzw. Intervallfeld)",
              "digital": "gut"
            },
            {
              "id": "fktsprache-symbole-uebersetzen",
              "title": "Aussagen in Funktionsschreibweise übersetzen",
              "description": "Sätze („Der Wert von f an der Stelle 2 ist 5.“) in Symbole fassen und Symbole in Worte; Graphen zweier Funktionen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "f(a) = b, f(x) = 0, f(0) = b",
                "2": "D_f, f(a) = g(a), f(a) < g(a)",
                "3": "Aussagen zu zwei gezeigten Graphen (Schnitt, oberhalb, unterhalb)"
              },
              "typeHint": "Zuordnen (Satz ↔ Schreibweise), Auswahl bei gezeigten Graphen",
              "digital": "gut"
            },
            {
              "id": "fkt-graph-ablesen",
              "title": "Stellen und Lösungsmengen am Graphen ablesen",
              "description": "Funktionswerte, Nullstellen, alle x mit f(x) = c und die Bereiche mit f(x) > g(x) aus Graphen lesen.",
              "coverage": "new",
              "levels": {
                "1": "f(x₀) und Nullstellen ablesen",
                "2": "alle x mit f(x) = c (Lösungsmenge)",
                "3": "Bereiche f(x) > g(x), kleinster Wert im Intervall mit Stelle"
              },
              "typeHint": "Zahlfelder mit Ablesetoleranz, Lösungsmengenfeld, Auswahl von Bereichen",
              "digital": "gut"
            },
            {
              "id": "fkt-sachkontext-vorschrift",
              "title": "Funktionsgleichung im Sachkontext aufstellen",
              "description": "Aus einer Situation (Tarif, Rechteck mit festem Flächeninhalt, Quader mit festem Volumen, Zaun) Term, sinnvolle Definitionsmenge und einen Funktionswert bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Preis = Grundgebühr + Preis · Anzahl",
                "2": "Rechteck mit A = 24 m² (b in Abhängigkeit von a)",
                "3": "Quader mit V = 48 dm³, Zaun mit festem Umfang, Definitionsmenge mit zwei Grenzen"
              },
              "typeHint": "Mehrschritt: (1) Term, (2) Definitionsmenge (Ungleichungslücke), (3) Funktionswert",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-2-2-potenzfunktionen-mit-natuerlichen-exponenten",
          "number": "2.2",
          "title": "Potenzfunktionen mit natürlichen Exponenten",
          "blocks": [
            {
              "id": "potfkt-erkennen",
              "title": "Potenzfunktionen erkennen und a und n angeben",
              "description": "Aus einer Liste von Termen die Potenzfunktionen auswählen, Faktor a und Exponent n angeben; Abgrenzung gegen Exponentialfunktionen.",
              "coverage": "new",
              "levels": {
                "1": "3x⁴, x⁵, 2x + 1",
                "2": "0,5x³, −x², Verwechslung mit 2ˣ und x² + 1",
                "3": "umgeformte Terme (x · x³, 3x² · 2x, (2x)³, (−x)³)"
              },
              "typeHint": "Mehrfachauswahl, Formel-Baustein „a = ☐, n = ☐“",
              "digital": "gut"
            },
            {
              "id": "potfkt-graph-zuordnen",
              "title": "Graphen von Potenzfunktionen zuordnen",
              "description": "Zu Graphen die passende Gleichung finden: gerader oder ungerader Exponent, Vorzeichen und Betrag von a, Steilheit (Streckung, Stauchung, Spiegelung).",
              "coverage": "new",
              "levels": {
                "1": "x², x³, −x²",
                "2": "x³, x⁵, 0,5x³, 2x³",
                "3": "x⁴, x⁶, −0,5x⁴ mit Begründungsauswahl"
              },
              "typeHint": "Zuordnen (Gleichung ↔ Graph-Kärtchen), ein bis zwei Graphen bleiben übrig",
              "digital": "gut"
            },
            {
              "id": "potfkt-symmetrie",
              "title": "Symmetrie des Graphen bestimmen",
              "description": "Bei a · xⁿ entscheiden, ob der Graph achsensymmetrisch zur y-Achse oder punktsymmetrisch zum Ursprung ist; mit f(−x) begründen.",
              "coverage": "new",
              "levels": {
                "1": "x², x³, x⁶, x⁷",
                "2": "−2x⁴, 0,5x⁵ mit f(−x)",
                "3": "Terme in Produktform (x · x⁴, −3x² · x²), Mehrfachauswahl „welche sind punktsymmetrisch?“"
              },
              "typeHint": "Auswahl; Mehrschritt: (1) Term f(−x) (Termfeld), (2) Auswahl der Symmetrie",
              "digital": "gut"
            },
            {
              "id": "potfkt-globalverhalten",
              "title": "Globalverhalten für x → ±∞ beschreiben",
              "description": "Für |x| sehr groß angeben, wohin die Funktionswerte gehen; Zusammenhang mit gerade/ungerade und Vorzeichen von a.",
              "coverage": "new",
              "levels": {
                "1": "x², x³",
                "2": "−x⁴, −2x³, 0,1x⁵",
                "3": "aus dem Verhalten auf n und Vorzeichen von a schließen (Zuordnung Verhalten ↔ Term)"
              },
              "typeHint": "Auswahl je Seite (x → −∞ / x → +∞: f(x) → −∞ oder +∞)",
              "digital": "gut"
            },
            {
              "id": "potfkt-punktprobe",
              "title": "Funktionswerte und Punktprobe bei Potenzfunktionen",
              "description": "f(x₀) berechnen, prüfen ob P auf dem Graphen liegt, fehlende Koordinate bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "x³, x⁴ mit ganzen Zahlen",
                "2": "2x⁵, −0,5x³, negative Stellen, Brüche",
                "3": "fehlendes x bei geradem Exponenten (zwei Lösungen, Lösungsmenge)"
              },
              "typeHint": "Mehrschritt: (1) f(x₀), (2) „auf / oberhalb / unterhalb“; fehlende Koordinate als Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "potfkt-term-bestimmen",
              "title": "Potenzfunktion aus Punkten bestimmen",
              "description": "Aus einem Punkt den Faktor a bestimmen, aus zwei Punkten auch den Exponenten n.",
              "coverage": "new",
              "levels": {
                "1": "P(2 | 8) bei a · x³",
                "2": "P(−1 | 4) bei a · x⁴, Brüche",
                "3": "n und a aus zwei Punkten (A(1 | −2), B(2 | −16); ohne x = 1 durch Quotient)"
              },
              "typeHint": "Mehrschritt: (1) Einsetzen, (2) a (Zahl-/Bruchfeld), (3) Funktionsgleichung im Formel-Baustein",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-2-3-potenzfunktionen-mit-negativen-exponenten",
          "number": "2.3",
          "title": "Potenzfunktionen mit negativen Exponenten",
          "blocks": [
            {
              "id": "hyperbel-werte-punktprobe",
              "title": "Funktionswerte und Punktprobe bei Hyperbeln",
              "description": "Terme mit negativem Exponenten als Bruch lesen, Werte im Kopf berechnen, Punktprobe und fehlende Koordinate.",
              "coverage": "new",
              "levels": {
                "1": "6x⁻¹ bei x = 2",
                "2": "3x⁻² bei x = −3, 2x⁻³ mit Bruchwerten",
                "3": "fehlendes x bei x⁻² (zwei Lösungen) und x⁻³ (eine), −0,5x⁻³ bei x = 0,5"
              },
              "typeHint": "Mehrschritt: (1) als Bruch schreiben (Formel-Baustein), (2) Wert bzw. „auf / oberhalb / unterhalb“, fehlende Koordinate als Lösungsmenge",
              "digital": "gut"
            },
            {
              "id": "hyperbel-symmetrie-vorzeichen",
              "title": "Symmetrie und Vorzeichen der Funktionswerte bei Hyperbeln",
              "description": "Gerader Exponent: achsensymmetrisch, gleiches Vorzeichen; ungerader: punktsymmetrisch, Vorzeichenwechsel.",
              "coverage": "new",
              "levels": {
                "1": "x⁻¹, x⁻²",
                "2": "−3x⁻³, 2x⁻⁴",
                "3": "Tabelle mit Wertepaaren ergänzen"
              },
              "typeHint": "Auswahl; Mehrschritt: (1) Symmetrie, (2) Vorzeichen der Werte links/rechts der y-Achse",
              "digital": "gut"
            },
            {
              "id": "hyperbel-verhalten",
              "title": "Verhalten an den Achsen beschreiben (Asymptoten)",
              "description": "Verhalten für x → 0 von links und rechts und für |x| → ∞ beschreiben; Asymptoten der Hyperbel benennen.",
              "coverage": "new",
              "levels": {
                "1": "x⁻¹ (Annäherung an die Achsen)",
                "2": "x⁻², −x⁻¹",
                "3": "Vorzeichen beim Annähern von links/rechts bei x⁻³ und −2x⁻³, Wertemenge"
              },
              "typeHint": "Auswahl je Seite, Gleichungen der Asymptoten im Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "hyperbel-graph-zuordnen",
              "title": "Hyperbeln den Gleichungen zuordnen",
              "description": "Aus Lage der Äste, Symmetrie, Vorzeichen und Steilheit die Gleichung wählen.",
              "coverage": "new",
              "levels": {
                "1": "x⁻¹ gegen x⁻²",
                "2": "x⁻¹, −x⁻¹, 2x⁻¹",
                "3": "x⁻³, 2x⁻³, 0,5x⁻³ (Steilheit über einen Punkt)"
              },
              "typeHint": "Zuordnen (Gleichung ↔ Graph-Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "hyperbel-faktor-bestimmen",
              "title": "Faktor und Exponent einer Hyperbel bestimmen",
              "description": "Aus einem Punkt a, aus zwei Punkten auch n bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "a bei x⁻² aus P(1 | 5)",
                "2": "a bei x⁻³ aus P(2 | 0,5)",
                "3": "a und n aus zwei Punkten, Gleichung aus dem Graphen ablesen"
              },
              "typeHint": "Mehrschritt: (1) Einsetzen, (2) a, (3) Gleichung im Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "potfkt-sachkontext",
              "title": "Zusammenhänge als Potenzfunktionen deuten",
              "description": "Entscheiden, ob ein Zusammenhang eine Potenzfunktion ist (Würfel, Fahrzeit, Gravitation), den Exponenten angeben und den Vervielfachungsfaktor bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Kante verdoppelt → Volumen ☐-fach (Würfel)",
                "2": "Zeit = Strecke : Geschwindigkeit, doppelte Geschwindigkeit",
                "3": "Kraft bei verdoppelter/verdreifachter Entfernung (x⁻²), Begründung, warum kein Potenzzusammenhang (Riesenrad)"
              },
              "typeHint": "Auswahl (Potenzfunktion mit Exponent ☐ / linear / keins), Zahlfeld „k-fach → ☐-fach“",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-2-4-wurzelfunktionen",
          "number": "2.4",
          "title": "Wurzelfunktionen",
          "blocks": [
            {
              "id": "wurzelfkt-defmenge",
              "title": "Definitionsmenge von Wurzelfunktionen bestimmen",
              "description": "Den Radikanden ≥ 0 setzen, auch bei verschobenen Wurzeln.",
              "coverage": "new",
              "levels": {
                "1": "√x, ⁴√x",
                "2": "√(x − 3), √(x + 2) − 1, ⁴√(x + 5)",
                "3": "√(6 − 2x), 1/√(x − 1) (Rand offen)"
              },
              "typeHint": "Mehrschritt: (1) Ungleichung (Ungleichungslücke), (2) Intervall (Intervallfeld; Ersatz: Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "wurzelfkt-werte-punktprobe",
              "title": "Funktionswerte und Punktprobe bei Wurzelfunktionen",
              "description": "Werte im Kopf für Quadrat- und Kubikzahlen, Punktprobe, fehlende Koordinate.",
              "coverage": "new",
              "levels": {
                "1": "√x bei x = 16, ³√x bei x = 8",
                "2": "x^(1/4), 3√x, Bruchwerte",
                "3": "x^(2/3) bei x = 27, fehlendes x bei √x = 2,5"
              },
              "typeHint": "Mehrschritt: (1) Wurzelschreibweise ↔ Potenz (Formel-Baustein), (2) Funktionswert, (3) „auf / oberhalb / unterhalb“",
              "digital": "gut"
            },
            {
              "id": "wurzelfkt-graph-zuordnen",
              "title": "Graphen von Wurzelfunktionen zuordnen",
              "description": "Zu Graphen die Gleichung wählen: Steilheit bei kleinem x, Verlauf nach rechts, Lage zur Winkelhalbierenden.",
              "coverage": "new",
              "levels": {
                "1": "√x gegen x² (Ast)",
                "2": "√x, ³√x, x^(3/2)",
                "3": "x^(2/3) und x^(3/2) als Spiegelbild an y = x"
              },
              "typeHint": "Zuordnen (Gleichung ↔ Graph-Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "wurzelfkt-exponent-vergleich",
              "title": "Verlauf in Abhängigkeit vom Exponenten m/n einordnen",
              "description": "Entscheiden, ob der Graph von x^q für q < 1, = 1 oder > 1 wurzelähnlich, geradlinig oder parabelähnlich verläuft; Werte an einer Stelle der Größe nach ordnen.",
              "coverage": "new",
              "levels": {
                "1": "x^(1/2), x^(3/2)",
                "2": "x^(2/3), x^(4/3), x^(5/5)",
                "3": "Sortieren bei x = 16 von x^(1/4), x^(1/2), x^(3/4), x, x^(3/2); bei x = 1/4 umgekehrt"
              },
              "typeHint": "Auswahl je Exponent, Sortieren der Werte bei einer Stelle",
              "digital": "gut"
            },
            {
              "id": "wurzelfkt-term-bestimmen",
              "title": "Exponent und Faktor aus Punkten bestimmen",
              "description": "Aus einem Punkt den Exponenten q in xq (Kopfrechnen: 9^q = 3), aus zwei Punkten a und q in a · x^q.",
              "coverage": "new",
              "levels": {
                "1": "P(4 | 2) bei x^q",
                "2": "P(8 | 2), P(27 | 3)",
                "3": "a und q aus A(1 | 3), B(8 | 6) bzw. aus A(4 | 6), B(16 | 12)"
              },
              "typeHint": "Mehrschritt: (1) Einsetzen, (2) Exponent im Bruchfeld, (3) Gleichung im Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "wurzelfkt-sachkontext",
              "title": "Wurzelfunktionen im Sachkontext anwenden",
              "description": "Kantenlänge eines Quadrats aus dem Flächeninhalt, Fallgeschwindigkeit und Pendel beschreiben und auswerten.",
              "coverage": "new",
              "levels": {
                "1": "Kantenlänge bei 49 cm²",
                "2": "Fallgeschwindigkeit bei h = 20 m (TR), Verdoppelung von h (Faktor √2)",
                "3": "Pendel: vierfache Länge → Schwingungsdauer 2-fach, Länge für gewünschte Dauer"
              },
              "typeHint": "Mehrschritt: (1) Term, (2) Wert im Zahlfeld (Rundungsvorgabe), (3) Vervielfachungsfaktor",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-2-5-parametervariation",
          "number": "2.5",
          "title": "Parametervariation",
          "blocks": [
            {
              "id": "paramvar-verschiebung",
              "title": "Verschiebungen in x- und y-Richtung erkennen",
              "description": "f(x − b) verschiebt um b nach rechts (b > 0), f(x) + c um c nach oben; Gleichung und Graph zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "nur y-Richtung (x² + 3, 1/x − 1)",
                "2": "nur x-Richtung ((x + 1)³, √(x − 4))",
                "3": "beide Richtungen, Sinus/Exponential/Hyperbel gemischt, (x + 2) als „nach links“"
              },
              "typeHint": "Auswahl „um ☐ nach links/rechts/oben/unten“, Zuordnen Gleichung ↔ Graph-Kärtchen",
              "digital": "gut"
            },
            {
              "id": "paramvar-streckung-spiegelung",
              "title": "Streckung, Stauchung und Spiegelung an der x-Achse erkennen",
              "description": "Wirkung von a in a · f(x) benennen und zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "3x², 0,5x²",
                "2": "−x³, −0,25√x",
                "3": "−1/2 · 1/x², Schnittpunkt bleibt/ändert sich (Nullstellen, Punkte auf der x-Achse)"
              },
              "typeHint": "Auswahl je Aussage, Zuordnen (Gleichung ↔ Graph-Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "paramvar-term-aus-beschreibung",
              "title": "Funktionsterm aus einer Beschreibung bilden",
              "description": "Aus „um 3 nach rechts, um 2 nach unten, mit dem Faktor 2 gestreckt“ den Term a · f(x − b) + c bilden.",
              "coverage": "new",
              "levels": {
                "1": "eine Änderung",
                "2": "zwei Änderungen",
                "3": "drei Änderungen mit Spiegelung für √x, 1/x, x³, sin(x), 2ˣ"
              },
              "typeHint": "Formel-Baustein „a · f(x − ☐) + ☐“ mit Zahlfeldern (Prüfung über Werte)",
              "digital": "gut"
            },
            {
              "id": "paramvar-term-aus-graph",
              "title": "Parameter aus einem Graphen bestimmen",
              "description": "Zu f(x) = xⁿ (n gegeben) a, b, c in a · (x − b)ⁿ + c aus dem Graphen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "nur Verschiebung, Scheitel ablesen",
                "2": "zusätzlich a durch einen weiteren Punkt",
                "3": "Hyperbel mit beiden Asymptoten und Vorzeichen von a"
              },
              "typeHint": "Formel-Baustein mit drei Zahlfeldern; Bild mit Graph",
              "digital": "gut"
            },
            {
              "id": "paramvar-asymptote-startpunkt",
              "title": "Asymptoten, Startpunkt, Definitions- und Wertemenge verschobener Funktionen",
              "description": "Bei verschobenen Hyperbeln die Asymptoten, bei verschobenen Wurzelfunktionen Startpunkt und Mengen angeben.",
              "coverage": "new",
              "levels": {
                "1": "1/x + 2, √x − 1",
                "2": "(x − 3)⁻², √(x + 2) − 1",
                "3": "−1,5(x + 2)⁻³ − 1, −2√(x − 1) + 3 (W nach unten)"
              },
              "typeHint": "Mehrschritt: (1) b, c bzw. Startpunkt, (2) Gleichungen der Asymptoten bzw. D (Ungleichungslücke), (3) W",
              "digital": "gut"
            },
            {
              "id": "paramvar-graph-skizzieren",
              "title": "Graphen mit Parametern skizzieren",
              "description": "Aus Startgraph, Streckfaktor und Verschiebung Schlüsselpunkte bestimmen und setzen (erst strecken, dann verschieben).",
              "coverage": "new",
              "levels": {
                "1": "2x² − 1",
                "2": "(x − 2)³ + 1, −2√(x + 1)",
                "3": "−1/(x − 1) + 2 mit Asymptoten, Reihenfolge der Schritte erkennen (Fehlerlagen der Punkte)"
              },
              "typeHint": "Punkte setzen (Schlüsselpunkte, keine Koordinatenanzeige), Asymptoten als Hilfslinien",
              "digital": "gut (Kurvenziehen: siehe DESIGN; Ersatz: Schlüsselpunkte)"
            },
            {
              "id": "paramvar-klasse-erkennen",
              "title": "Funktionsklassen erkennen und Parameter ablesen",
              "description": "Terme und Graphen den Klassen (Potenz-, Wurzel-, Exponential-, Sinusfunktion, Hyperbel) zuordnen und Parameter benennen; xⁿ gegen nˣ abgrenzen.",
              "coverage": "new",
              "levels": {
                "1": "x³, 2ˣ, sin(x), 1/x, √x zuordnen",
                "2": "Terme mit verschobenen Parametern",
                "3": "0,5 · 2^(x − 1) − 2 (mit 2^(x − 1) = 0,5 · 2ˣ), xⁿ gegen nˣ"
              },
              "typeHint": "Zuordnen, Auswahl, Formel-Baustein „a, b, c ablesen“",
              "digital": "gut"
            },
            {
              "id": "paramvar-regler",
              "title": "Mit Reglern die Wirkung der Parameter untersuchen",
              "description": "Den Regler so einstellen, dass der Graph zu einer Vorgabe passt (Scheitel, Durchgangspunkt); der Wert wird nicht angezeigt.",
              "coverage": "new",
              "levels": {
                "1": "a bei a · x² mit Punkt",
                "2": "b bei (x − b)² mit Scheitel auf Markierung",
                "3": "zwei Regler nacheinander (a, dann c) bei a · √x + c bzw. a/x + c"
              },
              "typeHint": "Parameter-Regler `coord.sliders` (kein Zahlenwert sichtbar)",
              "digital": "gut (kein GeoGebra nötig)"
            }
          ]
        },
        {
          "id": "k11-streifzug-umkehrfunktion",
          "number": "",
          "title": "Streifzug: Umkehrfunktion",
          "blocks": [
            {
              "id": "umkehrfkt-wertepaare-spiegelung",
              "title": "Wertepaare tauschen und an y = x spiegeln",
              "description": "Aus Wertepaaren von f die der Umkehrfunktion bilden und Graph bzw. Punkte an der Winkelhalbierenden spiegeln.",
              "coverage": "new",
              "levels": {
                "1": "Punkt (1 | 3) gespiegelt, x³-Wertepaare",
                "2": "x² (x ≥ 0) zu √x zuordnen",
                "3": "Wertepaare mit Brüchen (x⁻¹, x⁻²)"
              },
              "typeHint": "Tabelle mit Lücken, Punkte setzen (Spiegelbild, keine Koordinatenanzeige), Zuordnen Graph-Kärtchen",
              "digital": "gut"
            },
            {
              "id": "umkehrfkt-einschraenkung",
              "title": "Einschränkung für die Umkehrbarkeit begründen",
              "description": "Erkennen, warum x² nur für x ≥ 0 (oder x ≤ 0) umkehrbar ist und welche Potenzfunktionen auf ganz ℝ umkehrbar sind.",
              "coverage": "new",
              "levels": {
                "1": "x² auf ℝ (2 und −2)",
                "2": "x⁴ gegen x³ auf ℝ",
                "3": "x⁻² mit Einschränkung, Begründung per Auswahl"
              },
              "typeHint": "Auswahl je Aussage, Gegenbeispiel als Wertepaare (Zahlfelder)",
              "digital": "gut"
            },
            {
              "id": "umkehrfkt-gleichung-bestimmen",
              "title": "Gleichung der Umkehrfunktion bestimmen",
              "description": "Variablen tauschen, nach y auflösen, Umkehrfunktion als Potenzfunktion oder lineare Funktion angeben, mit Probe.",
              "coverage": "new",
              "levels": {
                "1": "2x − 4, x³ (x ≥ 0)",
                "2": "x^(1/2), x⁻² (x > 0), −x/3 + 1",
                "3": "2x⁴ (x ≥ 0) mit Faktor, (1/8)x³"
              },
              "typeHint": "Mehrschritt: (1) x und y tauschen, (2) nach y auflösen (Termfeld), (3) Probe an einer Stelle (Zahlfeld)",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k11-2-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-fkt-schuetze",
              "title": "Spiel: Parameter-Schütze",
              "description": "Stelle a, d, e und die Hochzahl n von f(x) = a · (x − d)ⁿ + e so ein, dass der Graph alle Zielpunkte trifft. Potenz-, Hyperbel- und Wurzelfunktionen, am Ende mit gesperrtem Wert und Mauer.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Parameter einstellen, Zielpunkte im Koordinatensystem treffen), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-scheitel",
              "title": "Parabeln durch Tor und Punkte",
              "description": "Eine Parabel mit gegebenem Scheitel durch ein Tor aus zwei Punkten schicken (mehrere richtige Werte für a). Am Ende aus drei Gitterpunkten ohne Graph die Scheitelform bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Tor, a gesucht",
                "2": "zwei Tore an verschiedenen Stellen, a im Schnitt der Bedingungen",
                "3": "kein Graph, nur drei Gitterpunkte, erst Symmetrieachse, dann Gleichung"
              },
              "typeHint": "Zahlenlücken mit Bedingung, Termfeld (Scheitelform)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-beruehren",
              "title": "Berühren statt schneiden",
              "description": "Einen Parameter so wählen, dass die Parabel die x-Achse berührt, zweimal schneidet oder gar nicht trifft. Meist gibt es mehrere richtige Werte, die App prüft die Bedingung. Die Diskriminante ist D = (p/2)² − q der Normalform (durch a teilen).",
              "coverage": "new",
              "levels": {
                "1": "Parameter c im Absolutglied, Scheitelform hilft",
                "2": "Parameter a vor x², positive Werte für a gesucht",
                "3": "Parameter k im linearen Glied (beide Berührwerte, drei ganze Werte mit Betrag mindestens 2 ohne Nullstelle, zwei positive Werte mit zwei Nullstellen)"
              },
              "typeHint": "Zahlenlücken mit Bedingung (mehrere richtige Werte, verschieden)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-umkehr",
              "title": "Umkehren, ohne zu rechnen",
              "description": "Punkte an y = x spiegeln, Werte der Umkehrfunktion am Graphen ablesen, begründen, warum eine Einschränkung nötig ist, und Grenzen für umkehrbare Intervalle finden.",
              "coverage": "new",
              "levels": {
                "1": "streng steigende Funktion, ein Punkt spiegeln, f⁻¹(y) ablesen",
                "2": "Parabel, Warum nicht umkehrbar, einen Ast spiegeln (drei Punkte) und ablesen",
                "3": "zwei verschiedene Grenzen a mit umkehrbarem [a; ∞[ und definiertem f⁻¹(y), die beste Grenze, Anfangspunkt von f⁻¹ setzen"
              },
              "typeHint": "Punkte setzen im Koordinatensystem, Zahlenlücken (auch mit Bedingung), Auswahl der Begründung",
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
      "id": "k11-kapitel-3",
      "number": "3",
      "title": "Ganzrationale Funktionen und ihre Graphen",
      "sections": [
        {
          "id": "k11-3-1-summen-und-differenzen-von-funktionen",
          "number": "3.1",
          "title": "Summen und Differenzen von Funktionen",
          "blocks": [
            {
              "id": "fktsumme-wert-stelle",
              "title": "Funktionswerte von Summe und Differenz an einer Stelle bestimmen",
              "description": "Die Werte von g und h an einer Stelle bestimmen (Tabelle, Term oder Graph) und daraus f(a) mit f = g + h bzw. g − h bilden.",
              "coverage": "new",
              "levels": {
                "1": "Wertetabelle von g und h gegeben, Summenzeile ergänzen",
                "2": "g als Term, h als Graph (ganzzahlig ablesbar), Summe oder Differenz",
                "3": "negative Stelle, Differenz h − g (Reihenfolge), beide Funktionen nur als Graph"
              },
              "typeHint": "Zahlfelder (Tabellenzeile mit Lücken; mehrere Schritte: g(a), h(a), f(a)); Graphen mit ablesbaren Gitterpunkten",
              "digital": "gut"
            },
            {
              "id": "fktsumme-term-bilden",
              "title": "Summen- und Differenzfunktion als Term angeben",
              "description": "Den Term von g + h, g − h oder h − g bilden und zusammenfassen (Klammer bei der Differenz).",
              "coverage": "new",
              "levels": {
                "1": "g(x) = 2x, h(x) = x² (Summe)",
                "2": "Differenz mit Klammer, h(x) = x² − 3x",
                "3": "h − g statt g − h, Potenzfunktion und Hyperbel (3/x) in einem Term"
              },
              "typeHint": "Term-Feld mit Potenz-Taste (Einsetzprüfung, Form „zusammengefasst“)",
              "digital": "gut"
            },
            {
              "id": "fktsumme-graph-zuordnen",
              "title": "Überlagerte Graphen zuordnen",
              "description": "Zu den gezeigten Graphen von g und h den Graphen von g + h, g − h bzw. h − g unter drei Kärtchen finden (Punktprobe an einer Stelle).",
              "coverage": "new",
              "levels": {
                "1": "zwei einfache Graphen, eine Stelle entscheidet",
                "2": "drei Kärtchen, g − h und h − g unterscheiden",
                "3": "Potenzfunktionen verschiedenen Grades, Zuordnung über Rand und eine Stelle"
              },
              "typeHint": "Auswahl mit Grafik-Kärtchen; leicht mit Zwischenschritt (Werte an der Stelle x = 1)",
              "digital": "gut"
            },
            {
              "id": "fktsumme-graph-punkte",
              "title": "Den Graphen einer Summe oder Differenz aus Punkten aufbauen",
              "description": "An vorgegebenen Stellen die Werte von g und h ablesen und den Punkt der Summe bzw. Differenz setzen; die Punkte werden verbunden.",
              "coverage": "new",
              "levels": {
                "1": "g(x) = x, h konstant, fünf Stellen",
                "2": "g(x) = x², h(x) = x",
                "3": "g(x) = √x, h(x) = 0,5x, Definitionsbereich beachten"
              },
              "typeHint": "Koordinatensystem mit Punkte-setzen (keine Koordinatenanzeige), Verbinden",
              "digital": "eingeschränkt (Freihandskizze nur als Punkte; Ersatz: Punkte setzen)"
            },
            {
              "id": "fktsumme-sachkontext",
              "title": "Überlagerung in Sachzusammenhängen deuten",
              "description": "Zwei Teilgrößen als Funktionen lesen und Summe bzw. Differenz als Gesamtgröße deuten (Kosten, Gewinn).",
              "coverage": "new",
              "levels": {
                "1": "Gesamtkosten = Fixkosten + variable Kosten, Wert an einer Stelle",
                "2": "Gewinn = Umsatz − Kosten, drei Graphen den Größen zuordnen",
                "3": "Modell als Term aufstellen, Wert berechnen"
              },
              "typeHint": "Zahlfelder, Zuordnen Graph ↔ Größe (Grafik-Kärtchen), Gleichungs-/Term-Feld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-3-2-ganzrationale-funktionen-und-ihr-verhalten-fuer-x",
          "number": "3.2",
          "title": "Ganzrationale Funktionen und ihr Verhalten für x → ±∞",
          "blocks": [
            {
              "id": "ganzrat-erkennen",
              "title": "Ganzrationale Funktionen erkennen",
              "description": "Entscheiden, welche Terme ganzrationale Funktionen beschreiben, und Gegenbeispiele (Wurzel, x im Nenner, x im Exponenten) begründen.",
              "coverage": "new",
              "levels": {
                "1": "Normalform gegen √x und 1/x",
                "2": "Produktform x²(x − 3), √5 · x, (x + 1)²",
                "3": "x³/4 gegen x/(x + 1), 2ˣ, x⁻²"
              },
              "typeHint": "Mehrfachauswahl, zweiter Schritt Begründung als Auswahl",
              "digital": "gut"
            },
            {
              "id": "ganzrat-grad-koeffizienten",
              "title": "Grad und Koeffizienten ablesen",
              "description": "Grad und Koeffizienten a₀, a₁, … angeben, auch bei fehlenden Potenzen oder unsortiertem Term; bei Produkten erst ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "2x³ − 5x + 4 (x² fehlt)",
                "2": "Reihenfolge vertauscht, negative und gebrochene Koeffizienten",
                "3": "Produktform (x + 1)(x − 2)·x, erst ausmultiplizieren"
              },
              "typeHint": "Zahlfelder (Grad, feste Koeffizientenfelder; fehlende Potenz = 0), Term-Feld beim Ausmultiplizieren",
              "digital": "gut"
            },
            {
              "id": "globverh-bestimmen",
              "title": "Verhalten ganzrationaler Funktionen für x → ±∞ bestimmen",
              "description": "Den Summanden mit der höchsten Potenz erkennen und damit beide Ränder angeben; bei Produktform ohne Ausmultiplizieren.",
              "coverage": "new",
              "levels": {
                "1": "x³ + 4x² − 2",
                "2": "5x⁴ − x³ unsortiert, −0,2x⁵ + x²",
                "3": "Produktform −x²(x³ − 2x²), 0,5(x − 1)(x + 2)x"
              },
              "typeHint": "Auswahl des führenden Summanden (Stufe 1–2) bzw. Zahlfelder für Grad und Leitkoeffizient (Stufe 3), dann Auswahlfelder „x → +∞: f(x) → ☐“ und „x → −∞: f(x) → ☐“",
              "digital": "gut"
            },
            {
              "id": "globverh-summanden-vergleichen",
              "title": "Die Wirkung der Summanden vergleichen: weit weg von 0 und nahe 0",
              "description": "Werte der einzelnen Summanden bei großem |x| und bei |x| < 1 vergleichen und erkennen, welcher Summand das Bild bestimmt.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x³ + 4x² bei x = 10",
                "2": "bei x = −10 und x = 100 mit drei Summanden",
                "3": "„nahe 0 oder weit weg?“ bei x = 0,1 und x = 100 im Vergleich"
              },
              "typeHint": "Zahlfelder für Summandenwerte an einer Stelle (Zehnerpotenzen, kopfrechenfreundlich), Auswahl „bestimmt den Verlauf“",
              "digital": "gut"
            },
            {
              "id": "globverh-graph-zuordnen",
              "title": "Terme und Graphen über das Verhalten zuordnen",
              "description": "Zu Graphen (Ränder erkennbar) den passenden Term wählen; Begründung über Grad und Vorzeichen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Graphen, zwei Terme",
                "2": "vier Terme, vier Graphen, je ein Fall der Vier-Felder-Tafel",
                "3": "gleiches Randverhalten, zusätzlich Symmetrie oder Nullstelle entscheidet"
              },
              "typeHint": "Zuordnen Term ↔ Graph-Kärtchen, leicht mit Begründungsschritt (Auswahl)",
              "digital": "gut"
            },
            {
              "id": "globverh-rueckschluss",
              "title": "Aus dem Verhalten auf Grad und Vorzeichen schließen",
              "description": "Aus Randskizze oder Randangaben Grad (gerade/ungerade) und Vorzeichen des Leitkoeffizienten ableiten; Parameter passend wählen.",
              "coverage": "new",
              "levels": {
                "1": "Skizze mit vier typischen Fällen",
                "2": "nur Angaben in Worten („f(x) → −∞ für x → +∞ und für x → −∞“)",
                "3": "f(x) = a·xⁿ + 8x³ mit verlangtem Randverhalten und einem Punkt"
              },
              "typeHint": "Auswahlfelder (Skizzen als Kärtchen, später Angaben in Worten), Zahlfelder mit Bedingung (mehrere richtige Lösungen)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-3-3-symmetrie-von-graphen",
          "number": "3.3",
          "title": "Symmetrie von Graphen",
          "blocks": [
            {
              "id": "symm-graph-erkennen",
              "title": "Symmetrie am Graphen erkennen",
              "description": "Bei gegebenem Graphen entscheiden, ob er achsensymmetrisch zur y-Achse, punktsymmetrisch zum Ursprung oder keines von beiden ist.",
              "coverage": "new",
              "levels": {
                "1": "Parabel, Gerade durch den Ursprung, verschobene Parabel",
                "2": "Graphen vom Grad 3 und 4 mit Gegenpunkt ablesen",
                "3": "Graph symmetrisch zu einem anderen Punkt oder einer anderen Achse, also „keins von beiden“"
              },
              "typeHint": "Graph anzeigen, Auswahl von drei Aussagen; mittel mit Gegenpunkt als Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "symm-exponenten",
              "title": "Symmetrie an den Exponenten ganzrationaler Funktionen erkennen",
              "description": "Nur gerade Exponenten (mit Absolutglied) bedeuten Achsensymmetrie, nur ungerade Punktsymmetrie, sonst keine von beiden.",
              "coverage": "new",
              "levels": {
                "1": "x⁴ − x² + 1, 3x³ + x",
                "2": "−x³ + 5x + 7 (Absolutglied), Koeffizienten √2 und ½",
                "3": "Produktform, (x²)² − x², Randfälle f(x) = −x, f(x) = 7"
              },
              "typeHint": "Auswahl je Term (drei Terme pro Aufgabe); leicht mit Zwischenschritt „Exponenten“",
              "digital": "gut"
            },
            {
              "id": "symm-nachweis-rechnerisch",
              "title": "Symmetrie rechnerisch durch f(−x) nachweisen",
              "description": "f(−x) bilden, vereinfachen und mit f(x) bzw. −f(x) vergleichen; auch in Produktform.",
              "coverage": "new",
              "levels": {
                "1": "x⁴ − 3x² + 1",
                "2": "x³ − 2x, x³ + x² (keine Symmetrie)",
                "3": "x · (x² − 4), (x² − 3)², x² · (x + 2), x⁵ − 3x³ + x, x³ + 2x − 1 (Absolutglied)"
              },
              "typeHint": "mehrschrittig: Term-Feld für f(−x), Auswahl des Vergleichs, Auswahl der Symmetrie",
              "digital": "gut"
            },
            {
              "id": "symm-nutzen",
              "title": "Mit Symmetrie Funktionswerte bestimmen und Graphen ergänzen",
              "description": "Aus bekannten Werten auf f(−x) schließen; Punkte spiegeln, um den Graphen für x < 0 zu ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Achsensymmetrie, Tabelle mit Lücken",
                "2": "drei Punkte gegeben, gespiegelte Punkte setzen (Achsen- und Punktsymmetrie)",
                "3": "Symmetrie erst aus dem Term erkennen, f(a) berechnen, f(−a) folgern"
              },
              "typeHint": "Wertetabelle mit Lücken (leicht), Punkte-setzen im Koordinatensystem (mittel), Zahlfelder mit erkannter Symmetrie (schwer)",
              "digital": "gut (Punkte setzen statt Skizze)"
            },
            {
              "id": "symm-parameter",
              "title": "Parameter so wählen, dass eine Symmetrie entsteht",
              "description": "Exponenten oder Koeffizienten bestimmen, sodass der Graph symmetrisch ist (gegebenenfalls mit verlangtem Randverhalten).",
              "coverage": "new",
              "levels": {
                "1": "f(x) = xᵃ − xᵇ + c, achsensymmetrisch",
                "2": "f(x) = a·x⁴ + 3xᵇ, achsensymmetrisch, Verhalten wie −x⁴",
                "3": "f(x) = x³ + (t² − 9)x² + 2x, Symmetrie zum Ursprung, Lösungsmenge für t"
              },
              "typeHint": "Zahlfelder mit Bedingung (mehrere richtige Lösungen), Lösungsmengen-Feld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-3-4-nullstellen-ganzrationaler-funktionen",
          "number": "3.4",
          "title": "Nullstellen ganzrationaler Funktionen",
          "blocks": [
            {
              "id": "nullst-begriff",
              "title": "Nullstellen prüfen und am Graphen ablesen",
              "description": "Durch Einsetzen prüfen, ob eine Zahl Nullstelle ist, und Nullstellen am Graphen ablesen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x² − 9, eine Zahl einsetzen",
                "2": "f(x) = x³ − 4x, vier Kandidaten (Mehrfachauswahl)",
                "3": "Graph mit Berührpunkt auf der x-Achse, Nullstellen ablesen"
              },
              "typeHint": "Zahlfelder, Mehrfachauswahl, Koordinatensystem mit Graph und Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "nullst-nullprodukt",
              "title": "Nullstellen aus Produkten mit dem Satz vom Nullprodukt bestimmen",
              "description": "Bei faktorisiertem Term jeden Faktor gleich null setzen; Faktoren ohne Nullstelle erkennen.",
              "coverage": "new",
              "levels": {
                "1": "x(x − 2), x²(x + 3)",
                "2": "x(x − 0,5)(x + 7), 3(x² − 9)(x + 3)",
                "3": "x²(x² − 4), (4x + 1)(x − 2,3)(2x + 8), ein Faktor x² + 1 ohne Nullstelle"
              },
              "typeHint": "Lösungsmengen-Feld (Reihenfolge egal, feste Feldzahl); leicht mit Lückensatz zum Nullprodukt",
              "digital": "gut"
            },
            {
              "id": "nullst-ausklammern",
              "title": "Ausklammern und Nullstellen bestimmen",
              "description": "Bei fehlendem Absolutglied x bzw. x² ausklammern und den Restterm lösen.",
              "coverage": "new",
              "levels": {
                "1": "x³ − 4x², 2x² − 6x",
                "2": "x³ − 6x² + 5x, 2x³ + 10x² + 12x",
                "3": "−2x⁴ + 18x², x³ + 0,5x (Restterm ohne Nullstelle)"
              },
              "typeHint": "mehrschrittig: Term-Feld „ausgeklammert“, Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "nullst-substitution",
              "title": "Biquadratische Gleichungen mit Substitution lösen",
              "description": "Gleichungen ax⁴ + bx² + c = 0 auf quadratische Gleichungen in z = x² zurückführen, Scheinlösungen (z < 0) verwerfen.",
              "coverage": "new",
              "levels": {
                "1": "x⁴ − 5x² + 4",
                "2": "x⁴ − 13x² + 36, x⁴ + 6x² + 8 (keine Nullstelle)",
                "3": "x⁴ − 3x² − 4 (eine z-Lösung negativ), 2x⁴ − 10x² + 8 (Faktor vor x⁴)"
              },
              "typeHint": "mehrschrittig: Gleichungs-Feld für die z-Gleichung, Lösungsmengen-Felder für z und für x",
              "digital": "gut"
            },
            {
              "id": "nullst-verfahren-waehlen",
              "title": "Das passende Lösungsverfahren wählen und Nullstellen bestimmen",
              "description": "Am Term erkennen, welcher erste Schritt passt (Nullprodukt, Ausklammern, Substitution, p-q-Formel), und die Nullstellen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "vier Terme, je ein Verfahren (Verfahren wählen und lösen)",
                "2": "Terme mit zwei möglichen Wegen (x³ − x)",
                "3": "zwei Verfahren nacheinander (x⁵ − 5x³ + 4x)"
              },
              "typeHint": "Auswahl des Verfahrens, danach Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "nullst-schnittpunkte",
              "title": "Schnittpunkte von Graphen bestimmen",
              "description": "f(x) = g(x) auf null umformen, lösen und die y-Werte zu Punkten ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x², g(x) = 2x + 3",
                "2": "f(x) = x³, g(x) = 3x² + 4x (Ausklammern)",
                "3": "f(x) = x⁴ − x², g(x) = 4x² − 4 (Substitution)"
              },
              "typeHint": "mehrschrittig: Gleichungs-Feld, Lösungsmengen-Feld, Lösungsmengen-Feld für Punkte (Paare)",
              "digital": "gut"
            },
            {
              "id": "nullst-sachkontext",
              "title": "Nullstellen in Sachzusammenhängen deuten",
              "description": "Wurfweite, Gewinnzone oder Höhe einer Faltkiste mit einer Nullstellenrechnung bestimmen; unsinnige Lösungen verwerfen.",
              "coverage": "new",
              "levels": {
                "1": "Flugbahn h(x) = −0,1x² + 0,6x + 1,6, Weite",
                "2": "Gewinnzone G(x) = −x² + 40x − 300",
                "3": "Faltkiste V(x) = x(20 − 2x)(12 − 2x), größte sinnvolle Höhe"
              },
              "typeHint": "mehrschrittig: Gleichung ansetzen (Gleichungs-Feld), Lösungsmengen-Feld, Antwort als Zahlfeld mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-3-5-linearfaktoren-anzahl-der-nullstellen",
          "number": "3.5",
          "title": "Linearfaktoren – Anzahl der Nullstellen",
          "blocks": [
            {
              "id": "linfak-vielfachheit",
              "title": "Nullstellen und Vielfachheit ablesen: Berühren oder Schneiden",
              "description": "Nullstellen aus der Faktorform ablesen, Vorzeichenfalle (x + 3) beachten; ein doppelter Faktor bedeutet Berühren, ein einfacher Schneiden.",
              "coverage": "new",
              "levels": {
                "1": "(x − 1)², 2(x + 3)²",
                "2": "x²(x + 3), (x − 2)²(x + 1)",
                "3": "(x + 2)²(x − 1)(x − 4)², (x − 1)³(x + 2)"
              },
              "typeHint": "Lösungsmengen-Feld, Mehrfachauswahl „Bei welchen Nullstellen schneidet der Graph die x-Achse?“",
              "digital": "gut"
            },
            {
              "id": "linfak-term-aufstellen",
              "title": "Terme aus Nullstellen in Linearfaktorform aufstellen",
              "description": "Zu gegebenen Nullstellen einen Term in Faktorform angeben, auch mit vorgegebenem Leitkoeffizienten.",
              "coverage": "new",
              "levels": {
                "1": "Nullstellen −1 und 3",
                "2": "drei Nullstellen, eine davon 0",
                "3": "doppelte Nullstelle und vorgegebener Faktor −2"
              },
              "typeHint": "Formel-Baustein „(x − ☐)(x − ☐)“ (leicht), Term-Feld Form „Linearfaktoren“",
              "digital": "gut"
            },
            {
              "id": "linfak-ausmultiplizieren",
              "title": "Linearfaktoren ausmultiplizieren und Grad bestimmen",
              "description": "Produkte von Linearfaktoren in Polynomform bringen und Grad bzw. einen Koeffizienten angeben.",
              "coverage": "new",
              "levels": {
                "1": "(x − 2)(x + 3)",
                "2": "(x − 1)(x + 2)(x − 3)",
                "3": "a·(x + 1)²(x − 2), ein gesuchter Koeffizient"
              },
              "typeHint": "Term-Feld Form „ausmultipliziert“ mit Potenz-Taste, Zahlfeld für Grad oder Koeffizient",
              "digital": "gut"
            },
            {
              "id": "linfak-zerlegen",
              "title": "Terme in Linearfaktoren zerlegen",
              "description": "Nullstellen bestimmen und den Term als Produkt schreiben (quadratisch, mit Ausklammern und binomischer Formel, mit Substitution); nicht zerlegbare Faktoren (x² + 4) erkennen.",
              "coverage": "new",
              "levels": {
                "1": "x² − 12x + 35",
                "2": "2x² − 2x − 12, x³ − 4x",
                "3": "x⁴ − 5x² + 4, x⁴ − 16 (Faktor x² + 4 bleibt)"
              },
              "typeHint": "mehrschrittig: Lösungsmengen-Feld, Term-Feld Form „Linearfaktoren“; schwer mit bedingtem Schritt für „nicht vollständig zerlegbar“",
              "digital": "gut"
            },
            {
              "id": "linfak-anzahl-nullstellen",
              "title": "Die Anzahl der Nullstellen aus dem Grad begründen",
              "description": "Aus dem Grad (und Symmetrie) die möglichen Anzahlen ableiten und Aussagen beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "Grad 3",
                "2": "Grad 4 und Grad 5 (gerade/ungerade)",
                "3": "„Jede Funktion vom Grad 5 hat genau 5 Nullstellen“, punktsymmetrisch mit Nullstelle 2"
              },
              "typeHint": "Zahlfelder „mindestens ☐, höchstens ☐“, Wahr/Falsch-Auswahl mit Begründung",
              "digital": "gut"
            },
            {
              "id": "linfak-graph-zuordnen",
              "title": "Graphen und Terme in Faktor- und Polynomform zuordnen",
              "description": "Faktorform, Polynomform und Graph zusammenbringen (Nullstellen, Verhalten, Berührpunkte).",
              "coverage": "new",
              "levels": {
                "1": "(x − 1)(x + 2) ↔ Polynomform",
                "2": "drei Terme, drei Graphen",
                "3": "Doppelnullstellen und Vorfaktor entscheiden"
              },
              "typeHint": "Zuordnen Term ↔ Term bzw. Term ↔ Graph-Kärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-3-6-ermitteln-von-funktionsgleichungen",
          "number": "3.6",
          "title": "Ermitteln von Funktionsgleichungen",
          "blocks": [
            {
              "id": "ansatz-punkt-gleichung",
              "title": "Bedingungen in Gleichungen übersetzen",
              "description": "Ein Punkt auf dem Graphen, eine Nullstelle oder der y-Achsenabschnitt ergeben Gleichungen für die Koeffizienten des Ansatzes; nur aufstellen, nicht lösen.",
              "coverage": "new",
              "levels": {
                "1": "Punkt (2 | 5), Ansatz ax² + bx + c",
                "2": "Punkt (−1 | 4), Vorzeichen",
                "3": "Bedingungen in Worten, Ansatz dritten Grades"
              },
              "typeHint": "Gleichungs-Feld (Gleichung zum Ansatz aufstellen)",
              "digital": "gut"
            },
            {
              "id": "ansatz-quadratisch",
              "title": "Quadratische Funktionen aus zwei oder drei Bedingungen bestimmen",
              "description": "Ansatz wählen, Gleichungen aufstellen, Gleichungssystem per Hand lösen, Term angeben.",
              "coverage": "new",
              "levels": {
                "1": "Ansatz ax² + c, zwei Punkte",
                "2": "drei Punkte, einer auf der y-Achse",
                "3": "drei Punkte ohne Punkt auf der y-Achse (hilfsmittelfrei lösbar)"
              },
              "typeHint": "mehrschrittig: Ansatz-Auswahl, Gleichungs-Felder, Zahlfelder, Term-Feld",
              "digital": "gut"
            },
            {
              "id": "ansatz-nullstellenform",
              "title": "Bei bekannten Nullstellen den Vorfaktor aus einem Punkt bestimmen",
              "description": "Ansatz a(x − x₁)(x − x₂)…, Punkt einsetzen, a berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Nullstellen −2 und 4, Punkt (1 | −27)",
                "2": "Nullstellen 0,5 und −2, Punkt (4 | 10,5)",
                "3": "drei Nullstellen oder eine doppelte, negatives a"
              },
              "typeHint": "mehrschrittig: Term-Feld (Ansatz mit a), Gleichungs-Feld, Zahlfeld für a",
              "digital": "gut"
            },
            {
              "id": "ansatz-symmetrie-verhalten",
              "title": "Den Ansatz mit Symmetrie und Nullstellen vereinfachen",
              "description": "Aus Symmetrie, Grad und Nullstellen einen verkürzten Ansatz wählen und die Parameter bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "achsensymmetrisch, Grad 4, ax⁴ + c",
                "2": "punktsymmetrisch, Grad 3, ax³ + bx, zwei Punkte",
                "3": "punktsymmetrisch, Grad 5, Nullstellen −3 und 1, ein Punkt"
              },
              "typeHint": "Ansatz-Auswahl, dann Zahlfelder bzw. Gleichungs-Felder, Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "ansatz-kubisch",
              "title": "Funktionen dritten Grades aus vier Bedingungen bestimmen",
              "description": "Ansatz ax³ + bx² + cx + d, vier Gleichungen, Lösen des 4×4-Systems (Elimination oder eigener Rechner), Ergebnis eintragen.",
              "coverage": "new",
              "levels": {
                "1": "Punkt (0 | d) und drei weitere, kleine ganze Lösungen",
                "2": "Punkte mit negativen x-Werten, Dezimallösung",
                "3": "Bedingungen in Worten (Nullstelle, y-Achsenabschnitt, Punkte)"
              },
              "typeHint": "mehrschrittig: Gleichungs-Felder (Darstellung I–IV), Zahlfelder für a bis d",
              "digital": "eingeschränkt (Lösen am eigenen Rechner/GeoGebra, Ergebnis wird eingetragen)"
            },
            {
              "id": "ansatz-graph-punkte",
              "title": "Punkte aus einem Graphen entnehmen und die Funktion bestimmen",
              "description": "Geeignete, ablesbare Punkte wählen und die Funktionsgleichung bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Parabel mit Scheitel auf der y-Achse",
                "2": "Graph dritten Grades durch den Ursprung, punktsymmetrisch",
                "3": "Graph vierten Grades, achsensymmetrisch"
              },
              "typeHint": "Graph anzeigen, Zahlfelder für abgelesene Punkte, Term-Feld mit Potenz-Taste",
              "digital": "gut"
            },
            {
              "id": "ansatz-sachkontext",
              "title": "Modellierung: Funktionsgleichung aus Sachdaten bestimmen",
              "description": "Aus zwei bis vier Angaben (Brücke, Wurf, Seilbahn, Fontäne) eine ganzrationale Funktion bestimmen und damit vorhersagen.",
              "coverage": "new",
              "levels": {
                "1": "Brückenbogen als Parabel, Scheitel auf der y-Achse",
                "2": "Wurf mit drei Messpunkten, Wurfweite",
                "3": "Grad 3 aus vier Messwerten, Wert an einer Stelle (TR)"
              },
              "typeHint": "mehrschrittig: Wahl des Koordinatensystems (Auswahl), Bedingungen, Term, Anwendung mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-streifzug-polynomdivision",
          "number": "",
          "title": "Streifzug: Polynomdivision",
          "blocks": [
            {
              "id": "polydiv-nullstelle-raten",
              "title": "Eine Nullstelle durch Probieren finden",
              "description": "Teiler des Absolutglieds als Kandidaten einsetzen und eine ganzzahlige Nullstelle finden.",
              "coverage": "new",
              "levels": {
                "1": "drei Kandidaten ±1, ±2 vorgegeben",
                "2": "Kandidaten selbst als Teiler wählen (Mehrfachauswahl), dann Nullstelle",
                "3": "Grad 4, Absolutglied mit vielen Teilern"
              },
              "typeHint": "Wertetabelle mit Lücken für die Kandidaten, Zahlfeld für die Nullstelle (mehrere richtige möglich)",
              "digital": "gut"
            },
            {
              "id": "polydiv-durchfuehren",
              "title": "Polynomdivision durch (x − a) durchführen",
              "description": "Quotienten und Rest Schritt für Schritt bestimmen, bis der Rest null ist; fehlende Potenz als 0x^k.",
              "coverage": "new",
              "levels": {
                "1": "Grad 3, Divisor (x − 1)",
                "2": "Divisor (x + 2), negative Koeffizienten",
                "3": "Grad 4, fehlende Potenz, Divisor (x − 3)"
              },
              "typeHint": "Schrittfolge mit Term-Feldern (Quotientenglied, neuer Rest), Probe am Ende",
              "digital": "gut"
            },
            {
              "id": "polydiv-nullstellen",
              "title": "Alle Nullstellen mit Polynomdivision bestimmen",
              "description": "Nullstelle prüfen bzw. raten, dividieren, Nullstellen des Quotienten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Nullstelle gegeben (x³ + 2x² − 5x − 6, x₁ = 2)",
                "2": "Nullstelle durch Probieren (x³ − 7x² + 14x − 8)",
                "3": "Grad 4 mit zwei Divisionen, oder nur eine Nullstelle (x³ − 7x² + 4x − 28)"
              },
              "typeHint": "mehrschrittig: Term-Feld (Quotient), Zahlfeld (Nullstelle raten), Lösungsmengen-Feld",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k11-3-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-faktor-falle",
              "title": "Spiel: Faktor-Falle",
              "description": "Ein Polynom hängt als Schloss im Bild. Aus einer Leiste setzt du Linearfaktoren zur Zerlegung zusammen und testest mit einem Einsetz-Rechner Nullstellen. Doppelte Nullstellen und Leitkoeffizient 2 kommen in den schweren Stufen vor.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Karten in eine Produktzeile setzen, Einsetz-Rechner), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-faktor",
              "title": "Faktor gesucht",
              "description": "Stufe 1 und 2: Die Nullstellen stehen in den Klammern fest, nur die Zahl a davor ist frei. Finde zwei verschiedene Zahlen a, bei denen der Graph die y-Achse in einem vorgegebenen Höhenbereich schneidet, und erkenne, was für alle gleich bleibt. Stufe 3: Grad 4 mit drei gegebenen Nullstellen, finde zwei mögliche vierte Nullstellen c mit f(0) ≥ T und schreibe die Produktform.",
              "coverage": "new",
              "levels": {
                "1": "drei verschiedene Nullstellen, Wert bei x = 0 in einem vorgegebenen Bereich",
                "2": "doppelte Nullstelle in den Klammern",
                "3": "Grad 4, drei Nullstellen gegeben, vierte Nullstelle c gesucht (f(0) ≥ T), Produktform mit Hochzahl"
              },
              "typeHint": "Zahlfelder mit Bedingung (mehrere richtige, verschiedene Zahlen), Auswahl; Stufe 3 Zahlfelder mit Bedingung (c ist Nullstelle, f(0) ≥ T) und Term-Feld in Linearfaktorform",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-kombi",
              "title": "Welche Kombination geht nicht?",
              "description": "Sechs Eigenschaften-Kombinationen (Grad, Zahl der Nullstellen, Symmetrie, Verhalten an den Enden): bei jeder entscheiden, ob es so eine ganzrationale Funktion gibt, dann die richtige Begründung für eine unmögliche wählen.",
              "coverage": "new",
              "levels": {
                "1": "Grad und Anzahl der Nullstellen",
                "2": "Achsen- und Punktsymmetrie dazu",
                "3": "Verhalten an den Enden, Symmetrie und Nullstellen gemischt"
              },
              "typeHint": "Auswahl je Zeile mit gezielter Rückmeldung, dann Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-endverhalten",
              "title": "Nur für große x gleich",
              "description": "Finde die Zahlen a und c so, dass g(x) für große |x| praktisch wie f verläuft, bei x = 0 aber mindestens 5 von f(0) entfernt ist, und prüfe an einer Tabelle, wie klein der Unterschied in Prozent wird.",
              "coverage": "new",
              "levels": {
                "1": "f vom Grad 2, ausmultipliert",
                "2": "Grad 4 als Produkt zweier Klammern",
                "3": "Grad 3 oder 4 als Produkt mit mehreren Klammern"
              },
              "typeHint": "Zahlfelder mit Bedingung (a = Leitkoeffizient, c mit Mindestabstand), Prozentwerte als Zahlfelder, Auswahl der Beobachtung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-differenzen",
              "title": "Punkte bestimmen den Grad",
              "description": "Aus gleichabständigen Punkten eine Differenzentabelle (Unterschiede benachbarter Werte, Zeile für Zeile) ausfüllen, den Mindestgrad bestimmen, den nächsten Funktionswert vorhersagen und begründen, warum ein kleinerer Grad nicht reicht.",
              "coverage": "new",
              "levels": {
                "1": "fünf Punkte, Grad 1 oder 2",
                "2": "fünf Punkte, Grad 2 oder 3",
                "3": "sechs Punkte mit negativem Start, Grad 3 oder 4, erste Differenzen gegeben"
              },
              "typeHint": "Tabelle mit Zahlfeldern, Zahlfelder für Grad und nächsten y-Wert, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-symmetrie",
              "title": "Symmetrie von Produkten",
              "description": "Produkte aus Faktoren der Symmetrie zuordnen, die passende Begründung wählen und eine Hochzahl finden, die zu einer Symmetrie führt. Zwei Faktoren ohne Symmetrie können ein symmetrisches Produkt ergeben.",
              "coverage": "new",
              "levels": {
                "1": "Produkte aus symmetrischen Faktoren, ein Produkt ohne Symmetrie",
                "2": "auch Faktoren ohne Symmetrie, Hochzahl n im zweiten Faktor gesucht",
                "3": "mit der Falle (x + k)(x − k), Hochzahl n gesucht"
              },
              "typeHint": "Zuordnen, Auswahl der Begründung, Zahlenlücken mit Bedingung",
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
      "id": "k11-kapitel-4",
      "number": "4",
      "title": "Ableitung – Differenzialrechnung",
      "sections": [
        {
          "id": "k11-4-1-differenzenquotient-mittlere-aenderungsrate",
          "number": "4.1",
          "title": "Differenzenquotient – mittlere Änderungsrate",
          "blocks": [
            {
              "id": "diffq-tabelle",
              "title": "Mittlere Änderungsrate aus einer Wertetabelle bestimmen",
              "description": "Aus den Werten an zwei Stellen den Quotienten aus Wertänderung und Änderung der Stelle bilden, mit Einheit.",
              "coverage": "new",
              "levels": {
                "1": "Nachbarspalten, ganze Zahlen, Teilschritte einzeln",
                "2": "beliebige zwei Spalten, Bruchfeld Wertänderung/Zeitspanne, dann Wert",
                "3": "Sachkontext mit Dezimalzahlen, Ergebnis mit Einheit, Einheit des Ergebnisses wählen"
              },
              "typeHint": "Wertetabelle (Anzeige) mit Zahlfeldern und Einheit, mehrschrittig (Wertänderung, Zeitspanne, Quotient)",
              "digital": "gut"
            },
            {
              "id": "diffq-graph",
              "title": "Mittlere Änderungsrate am Graphen ablesen",
              "description": "Zwei Kurvenpunkte ablesen und die Sekantensteigung im gegebenen Intervall bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Punkte auf Gitterpunkten, Steigungsdreieck mit Lücken, ganzzahlige Steigung",
                "2": "Funktionswerte an den Intervallgrenzen ablesen, negative Steigung, Bruchergebnis",
                "3": "nur das Intervall [a; b] gegeben (keine Punkte markiert), Steigung null bei gleichen Funktionswerten"
              },
              "typeHint": "Funktionsgraph (Anzeige, Gitter) mit Sekante, Zahl- oder Bruchfelder, Steigungsdreieck als Gerüst in Stufe 1",
              "digital": "gut"
            },
            {
              "id": "diffq-term",
              "title": "Differenzenquotient einer Funktionsgleichung berechnen",
              "description": "Funktionswerte an beiden Intervallenden berechnen und den Quotienten bilden.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = ax² mit kleinen Zahlen, Teilschritte einzeln",
                "2": "quadratische und kubische Funktionen, negative Stellen, zwei Schritte",
                "3": "Brüche und Wurzeln (1/x auf [2; 4], √x auf [4; 9]), Werte und Ergebnis als Bruch"
              },
              "typeHint": "Zahlfelder für f(a), f(b), Quotient; mehrschrittig",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "diffq-sekante-zuordnen",
              "title": "Sekantensteigungen vergleichen und zuordnen",
              "description": "Am Graphen erkennen, welche Sekante steiler ist, welches Vorzeichen die Steigung hat, und Werte den Sekanten zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Sekanten, größere Steigung wählen, Vorzeichen bestimmen",
                "2": "drei Sekanten der Größe nach ordnen",
                "3": "Differenzenquotienten (als Zahlen) den beschrifteten Sekanten zuordnen"
              },
              "typeHint": "Auswahl und Zuordnen (Sekanten im Koordinatensystem beschriftet), Sortieren",
              "digital": "gut"
            },
            {
              "id": "diffq-sachkontext",
              "title": "Mittlere Änderungsrate im Sachzusammenhang deuten",
              "description": "Das Ergebnis mit Einheit benennen und in Worten erklären (Zunahme pro Jahr, Durchschnittsgeschwindigkeit).",
              "coverage": "new",
              "levels": {
                "1": "Strecke-Zeit-Tabelle, Durchschnittsgeschwindigkeit, Deutung auswählen",
                "2": "negative Rate (Abnahme) berechnen und sachlich deuten",
                "3": "zwei Zeiträume vergleichen, Aussage über den Gesamtzeitraum beurteilen"
              },
              "typeHint": "Zahlfeld mit Einheit, Auswahl der passenden Deutung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-4-2-ableitung-lokale-aenderungsrate",
          "number": "4.2",
          "title": "Ableitung – lokale Änderungsrate",
          "blocks": [
            {
              "id": "ableitung-sekanten-naeherung",
              "title": "Sekantensteigungen bei kleiner werdendem Intervall untersuchen",
              "description": "Für Intervalle [x₀; x₀ + h] mit h = 1; 0,1; 0,01 die Steigungen berechnen und den Trend erkennen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x² an der Stelle 1 bis 3, h = 1; 0,1; 0,01",
                "2": "x² oder x³ an anderer Stelle, auch von links (h negativ)",
                "3": "Tabelle vorgegeben, Grenzwert schätzen und „von oben / von unten“ beurteilen"
              },
              "typeHint": "Tabelle mit Zahlfeldern (Differenzenquotient für verschiedene h), danach Zahlfeld „Wert, dem sich die Steigungen nähern“",
              "digital": "gut (Taschenrechner ab Stufe 2 erlaubt)"
            },
            {
              "id": "ableitung-grenzwert-h",
              "title": "Ableitung an einer Stelle mit der h-Methode bestimmen",
              "description": "Den Term (f(x₀+h) − f(x₀))/h umformen, h kürzen und h gegen 0 gehen lassen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x², x₀ = 1 bis 3",
                "2": "f(x) = ax² + c bzw. ax² + bx, x₀ ganz, auch negativ",
                "3": "f(x) = x³ an einer Stelle, gekürzten Term direkt angeben"
              },
              "typeHint": "Termfeld (Zähler, gekürzter Term mit Variable h), Zahlfeld für den Grenzwert; mehrschrittig",
              "digital": "gut (Termfeld mit h, Form „ohne Bruch“)"
            },
            {
              "id": "ableitung-tangente-ablesen",
              "title": "Ableitung an einer Stelle am Graphen bestimmen",
              "description": "Aus einer eingezeichneten Tangente ihre Steigung ablesen; ohne Tangente die Steigung im Punkt schätzen.",
              "coverage": "new",
              "levels": {
                "1": "Tangente mit ganzzahliger Steigung, Steigungsdreieck mit Lücken",
                "2": "Tangente fällt oder hat Bruchsteigung, waagerechte Tangente",
                "3": "keine Tangente eingezeichnet, Steigung auf 0,25 genau schätzen"
              },
              "typeHint": "Funktionsgraph mit Tangente (Anzeige), Zahl- oder Bruchfeld, Steigungsdreieck in Stufe 1; Stufe 3 Zahlfeld mit Toleranz",
              "digital": "gut (Toleranz statt freiem Anlegen)"
            },
            {
              "id": "ableitung-tangente-zeichnen",
              "title": "Tangente im Kurvenpunkt einzeichnen",
              "description": "Eine Gerade durch den Berührpunkt so legen, dass sie die Kurve dort berührt (Unterschied zur Sekante).",
              "coverage": "new",
              "levels": {
                "1": "Parabel x², Gitterpunkt, vorher Tangente aus vier Geraden auswählen",
                "2": "fallende und flache Tangenten, Parabeln und Kubik",
                "3": "Hyperbel 1/x und Wurzelfunktion, Steigung kein ganzzahliges Vielfaches"
              },
              "typeHint": "Gerade ziehen (zwei Anfasser, keine Werteanzeige) im Koordinatensystem mit Graph",
              "digital": "gut"
            },
            {
              "id": "ableitung-vorzeichen",
              "title": "Vorzeichen und Größe der Ableitung am Graphen beurteilen",
              "description": "Entscheiden, ob f′(x₀) positiv, negativ oder null ist, und Ableitungswerte der Größe nach ordnen.",
              "coverage": "new",
              "levels": {
                "1": "drei Stellen, eindeutig",
                "2": "Stellen nahe an waagerechten Tangenten",
                "3": "f′(a), f′(b), f′(c) der Größe nach ordnen"
              },
              "typeHint": "Auswahl (positiv / negativ / null) an mehreren Stellen; Ordnen (Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "ableitung-lokale-aenderungsrate",
              "title": "Lokale Änderungsrate im Sachzusammenhang ablesen und deuten",
              "description": "Momentangeschwindigkeit, momentane Zunahme o. Ä. aus Graph mit Tangente bestimmen und benennen.",
              "coverage": "new",
              "levels": {
                "1": "Tangente mit Steigungsdreieck, Momentangeschwindigkeit mit Einheit",
                "2": "Tangente ohne Dreieck, Deutung auswählen (nicht: Durchschnitt)",
                "3": "zwei Zeitpunkte: Raten bestimmen und vergleichen"
              },
              "typeHint": "Zeit-Weg- oder Zeit-Bestand-Graph mit Tangente, Zahlfeld mit Einheit, Auswahl der Deutung",
              "digital": "gut"
            },
            {
              "id": "ableitung-begriffe-zuordnen",
              "title": "Schreibweisen der Ableitung zuordnen",
              "description": "Aussagen wie f′(3) = 5 (Steigung), f(3) = 5 (Punkt auf dem Graphen) und mittlere Änderungsrate unterscheiden.",
              "coverage": "new",
              "levels": {
                "1": "f(a) = b gegen f′(a) = b",
                "2": "Stelle und Wert vertauscht (f′(5) = 3 gegen f′(3) = 5)",
                "3": "Sachaussagen zu Bestand, momentaner und mittlerer Änderungsrate gemischt"
              },
              "typeHint": "Zuordnen (Schreibweise ↔ Aussage)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-4-3-die-ableitungsfunktion",
          "number": "4.3",
          "title": "Die Ableitungsfunktion",
          "blocks": [
            {
              "id": "ableitung-funktion-herleiten",
              "title": "Ableitungsfunktion mit der h-Methode für beliebiges x bestimmen",
              "description": "Den Differenzenquotienten für beliebiges x umformen und den Term der Ableitungsfunktion angeben.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x²",
                "2": "f(x) = ax² + bx mit ganzen Parametern",
                "3": "f(x) = x³ oder ax² + bx + c, nur gekürzter Term und f′(x)"
              },
              "typeHint": "Termfeld (Variablen x und h; Zähler, gekürzter Term, f′(x)), mehrschrittig",
              "digital": "gut (Form „ohne Bruch“)"
            },
            {
              "id": "ableitung-zuordnen-f-fstrich",
              "title": "Funktionsgraphen den Graphen der Ableitungsfunktion zuordnen",
              "description": "Zum Graphen von f den passenden Graphen von f′ erkennen und begründen.",
              "coverage": "new",
              "levels": {
                "1": "Parabel, Gerade, konstante Funktion, Kubik",
                "2": "Parabel mit Scheitel rechts oder links der y-Achse, Kubik mit zwei waagerechten Tangenten",
                "3": "Graphen mit gleichen Nullstellen, aber verschiedener Steigung unterscheiden, Kubik mit Sattelpunkt"
              },
              "typeHint": "Auswahl mit Grafik-Kärtchen (Kandidaten für f′), Begründungsauswahl",
              "digital": "gut"
            },
            {
              "id": "ableitung-graph-skizzieren",
              "title": "Graph der Ableitungsfunktion einzeichnen",
              "description": "Aus dem Graphen von f den Verlauf von f′ erschließen (Nullstellen von f′ bei waagerechten Tangenten, Vorzeichen, Form) und zeichnen.",
              "coverage": "new",
              "levels": {
                "1": "f Parabel → Nullstelle von f′ setzen, dann Gerade zeichnen",
                "2": "f Kubik mit zwei waagerechten Tangenten → beide Nullstellen setzen, Parabel zeichnen",
                "3": "f Kubik mit Sattelpunkt → Parabel, die die x-Achse berührt, Steilheit beachten"
              },
              "typeHint": "Nullstellen von f′ als Punkte setzen, Gerade bzw. Parabel durch Ziehen von Anfassern zeichnen (ohne Werteanzeige)",
              "digital": "gut"
            },
            {
              "id": "ableitung-aussagen-f-fstrich",
              "title": "Aussagen über f und f′ prüfen",
              "description": "Aussagen wie „ist f linear, ist f′ …“ ergänzen und als wahr oder falsch beurteilen, ob ein Graph die Ableitung eines anderen sein kann.",
              "coverage": "new",
              "levels": {
                "1": "f linear / konstant → f′ ergänzen",
                "2": "Aussagen zu Steigung an einer Stelle richtig oder falsch",
                "3": "zwei Graphen g und f: kann g die Ableitung von f sein, mit Begründung"
              },
              "typeHint": "Lückentext mit Auswahl, Richtig/Falsch, Auswahl mit Begründung",
              "digital": "gut"
            },
            {
              "id": "ableitung-verschiebung-spiegelung",
              "title": "Wirkung von Verschiebung und Spiegelung auf die Ableitungsfunktion",
              "description": "Erkennen, wie sich f′ ändert, wenn der Graph von f verschoben oder gespiegelt wird.",
              "coverage": "new",
              "levels": {
                "1": "f nach oben oder unten verschoben → f′ unverändert",
                "2": "f nach rechts oder links verschoben → f′ verschiebt mit",
                "3": "f an der x-Achse gespiegelt → f′ gespiegelt; Kombination mit Verschiebung"
              },
              "typeHint": "Auswahl mit Grafik-Kärtchen und Text",
              "digital": "gut"
            },
            {
              "id": "ableitung-f-f-strich-ablesen",
              "title": "Funktionswert und Ableitung am Graphenpaar ablesen",
              "description": "Aus den Graphen von f und f′ gezielt f(a), f′(a) und Stellen mit vorgegebenem Wert bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "f(a) und f′(a) an derselben Stelle",
                "2": "Stelle zu gegebenem Funktionswert oder Steigungswert",
                "3": "alle Stellen mit f′(x) = c finden (zwei Lösungen)"
              },
              "typeHint": "zwei Funktionsgraphen untereinander (Anzeige), Zahlfelder, Lösungsmengen-Feld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-4-4-ableitungsregeln",
          "number": "4.4",
          "title": "Ableitungsregeln",
          "blocks": [
            {
              "id": "ableitung-potenzregel",
              "title": "Potenzfunktionen mit der Potenzregel ableiten",
              "description": "Für f(x) = xⁿ die Ableitung n·xⁿ⁻¹ bilden, n ∈ ℕ.",
              "coverage": "new",
              "levels": {
                "1": "x³ bis x⁹, Faktor und neuer Exponent in zwei Zahlfeldern",
                "2": "x bis x¹⁰ im Termfeld, auch andere Variable (t, z, u)",
                "3": "n bis 12, Variablenname wechselt, Schreibweise ohne Zwischenschritt"
              },
              "typeHint": "Faktor und Exponent als Zahlfelder, dann Termfeld (Potenzen)",
              "digital": "gut"
            },
            {
              "id": "ableitung-faktor-summe",
              "title": "Mit Faktor- und Summenregel ableiten",
              "description": "Ganzrationale Terme gliedweise ableiten; konstante Faktoren bleiben, Konstanten fallen weg.",
              "coverage": "new",
              "levels": {
                "1": "zwei Glieder, Teilschritte je Glied",
                "2": "drei bis vier Glieder mit Konstante und linearem Glied, negative Faktoren",
                "3": "Faktoren als Dezimalzahl oder Bruch (0,25x⁴ − x³; ⅓x³ − 3x)"
              },
              "typeHint": "Termfeld, mehrschrittig (Glied für Glied, dann Gesamtterm)",
              "digital": "gut"
            },
            {
              "id": "ableitung-negative-exponenten",
              "title": "Potenzen mit negativem Exponenten und Bruchterme ableiten",
              "description": "Terme wie x⁻², 3/x, 1/x² als Potenz schreiben und ableiten.",
              "coverage": "new",
              "levels": {
                "1": "x⁻¹, x⁻² direkt als Potenz",
                "2": "1/x², 1/x³, 4/x umschreiben und ableiten",
                "3": "Summen wie −3/x² + 2x, Ableitung in beliebiger Schreibweise"
              },
              "typeHint": "Termfeld (Potenzen mit negativen Exponenten, Bruch); Schritt 1 Umschreiben als Potenz, Schritt 2 Ableiten",
              "digital": "gut (Form „ohne Bruch“; Ersatz: Auswahl)"
            },
            {
              "id": "ableitung-wurzel",
              "title": "Wurzelterme ableiten",
              "description": "√x als x^(1/2) verstehen und die Ableitung 1/(2√x) bilden.",
              "coverage": "new",
              "levels": {
                "1": "√x",
                "2": "4√x, √x + x²",
                "3": "x·√x (= x^(3/2)) ableiten"
              },
              "typeHint": "Auswahl der Potenzschreibweise, Termfeld mit √ und Bruch; mehrschrittig",
              "digital": "gut (Parser-Korrektur „2√x“)"
            },
            {
              "id": "ableitung-umformen-vorab",
              "title": "Term vor dem Ableiten umformen",
              "description": "Produkte, Klammern und Brüche erst in Summenform bringen, dann gliedweise ableiten.",
              "coverage": "new",
              "levels": {
                "1": "x·x, 2(x + 1), x(x + 3)",
                "2": "(x + 1)², (1 + x)/2, (x − 2)(x + 3)",
                "3": "x(x − 1)², (x² + 1)², (x² + x)/x"
              },
              "typeHint": "Termfeld, zwei Schritte (ausmultiplizieren bzw. kürzen mit Formvorgabe, dann ableiten)",
              "digital": "gut"
            },
            {
              "id": "ableitung-parameter",
              "title": "Funktionen mit Parametern ableiten",
              "description": "Buchstaben (a, b, c) als konstante Zahlen behandeln.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = ax²",
                "2": "f(x) = ax³ + bx, f(x) = x³ + cx",
                "3": "f(x) = ax³ − bx² + cx + d, f(x) = a/x + bx"
              },
              "typeHint": "Termfeld mit Parametern",
              "digital": "gut"
            },
            {
              "id": "ableitung-an-stelle-regeln",
              "title": "Steigung an einer Stelle mit den Regeln berechnen",
              "description": "Regeln anwenden und den Wert an einer Stelle als Steigung bzw. f′(x₀) angeben.",
              "coverage": "new",
              "levels": {
                "1": "x₀ = 0, 1, 2",
                "2": "negative Stellen, Brüche im Term",
                "3": "Terme mit 1/x, √x und x², Ergebnis als Bruch"
              },
              "typeHint": "Termfeld für f′(x), Zahl- oder Bruchfeld für den Wert; mehrschrittig",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "ableitung-stelle-finden",
              "title": "Stellen mit vorgegebener Steigung bestimmen",
              "description": "f′(x) = m lösen; Punkt auf dem Graphen angeben.",
              "coverage": "new",
              "levels": {
                "1": "f′ linear, genau eine Stelle, y-Wert (m = 0 nur als „waagerechte Tangente“)",
                "2": "f′(x) = x² − c = m, zwei Stellen, beide Punkte",
                "3": "f′ quadratisch mit linearem Glied, Gleichung lösen (Faktorisieren oder Vieta)"
              },
              "typeHint": "Termfeld für f′, Zahlfelder bzw. Lösungsmenge, Punkte; mehrschrittig",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "ableitung-fehler-finden",
              "title": "Fehler beim Ableiten finden und korrigieren",
              "description": "Typische Fehler erkennen (Exponent nicht verringert, Faktor vergessen, Konstante nicht weggelassen).",
              "coverage": "new",
              "levels": {
                "1": "vier Ableitungen, die richtige wählen",
                "2": "richtig/falsch und Fehlerart bei Potenz- und Summenregel",
                "3": "zusätzlich Korrektur; negative Exponenten, Konstante, Produkt „gliedweise“"
              },
              "typeHint": "Kärtchen (richtig/falsch), Fehlerart wählen, Korrektur als Termfeld (bedingte Schritte)",
              "digital": "gut"
            },
            {
              "id": "ableitung-regel-begruenden",
              "title": "Faktor- und Summenregel anschaulich begründen",
              "description": "An Graphen erkennen, warum Stauchen/Strecken die Steigung im selben Verhältnis ändert und warum Summen gliedweise abgeleitet werden.",
              "coverage": "new",
              "levels": {
                "1": "g = ¼·f, Steigung von g aus Steigung von f",
                "2": "Summe aus zwei Steigungen",
                "3": "Aussagen „immer / nie / kommt darauf an“ prüfen (Produkt wird nicht gliedweise abgeleitet)"
              },
              "typeHint": "Zahlfelder für Steigungen, Richtig/Falsch-Aussagen",
              "digital": "gut"
            },
            {
              "id": "ableitung-sachkontext-regeln",
              "title": "Mit Ableitungsregeln Sachprobleme lösen",
              "description": "Bewegung und Bestände: Geschwindigkeit aus s(t), Zeitpunkt zu gegebener Geschwindigkeit.",
              "coverage": "new",
              "levels": {
                "1": "s(t) = at³ (Rakete), v nach t s",
                "2": "Zeitpunkt zu gegebener Geschwindigkeit",
                "3": "Wurf h(t) = −5t² + v₀t: v(t), v an einer Stelle mit Vorzeichen, Zeitpunkt zu gegebenem v"
              },
              "typeHint": "Termfeld für s′(t), Zahlfelder mit Einheit; mehrschrittig",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-4-5-tangenten-und-normalen",
          "number": "4.5",
          "title": "Tangenten und Normalen",
          "blocks": [
            {
              "id": "tangente-gleichung-funktion",
              "title": "Tangentengleichung für eine Funktion im Punkt bestimmen",
              "description": "Die ganze Kette: f′ bilden, m bestimmen, f(x₀) berechnen, Gleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x² oder x³, vier Teilschritte einzeln",
                "2": "drei Schritte: m, f(x₀), Gleichung, Funktionen wie 2x² − 3x",
                "3": "zwei Schritte (m als Bruch, Gleichung), 1/x², √x, Bruchkoeffizienten"
              },
              "typeHint": "Termfelder und Zahlfelder in Reihenfolge, Termfeld y = m·x + b; mehrschrittig",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "tangente-graph-gleichung",
              "title": "Tangentengleichung aus der Zeichnung ablesen",
              "description": "Aus dem Graphen mit eingezeichneter Tangente Steigung und Achsenabschnitt ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Steigung ±1 oder 2, y-Achsenabschnitt auf dem Gitter",
                "2": "waagerechte Tangente oder Bruchsteigung",
                "3": "Achsenabschnitt nicht auf dem Gitter, nur zwei Gitterpunkte der Tangente, Gleichung als Termfeld"
              },
              "typeHint": "Funktionsgraph mit Tangente (Anzeige), Zahlfelder für m und b, später Termfeld",
              "digital": "gut"
            },
            {
              "id": "tangente-nullstelle",
              "title": "Schnittpunkt der Tangente mit der x-Achse bestimmen",
              "description": "Aus der Tangentengleichung die Nullstelle bestimmen (z. B. „Wo trifft die Bahntangente den Boden?“).",
              "coverage": "new",
              "levels": {
                "1": "Tangente gegeben, y = 0 lösen",
                "2": "Tangente selbst bestimmen, dann Nullstelle (Bruchergebnis)",
                "3": "Wurzel- oder Hyperbelfunktion"
              },
              "typeHint": "Zahl- oder Bruchfeld, Termfeld für die Tangente; mehrschrittig",
              "digital": "gut"
            },
            {
              "id": "tangente-steigungswinkel",
              "title": "Steigungswinkel der Tangente berechnen",
              "description": "Aus tan(α) = f′(x₀) den Winkel mit dem Taschenrechner bestimmen; Steigung in Prozent.",
              "coverage": "new",
              "levels": {
                "1": "m gegeben, α auf Zehntelgrad",
                "2": "m aus f′(x₀), negative Steigung (negativer Winkel)",
                "3": "Sachkontext Steigung in Prozent, Stelle aus Gefälle"
              },
              "typeHint": "Zahlfeld in Grad mit Rundungsvorgabe (0,1°), mehrschrittig (TR ja)",
              "digital": "gut"
            },
            {
              "id": "tangente-normale",
              "title": "Normalengleichung aufstellen",
              "description": "Die Normale hat die Steigung −1/f′(x₀); Gleichung aus Steigung und Punkt.",
              "coverage": "new",
              "levels": {
                "1": "m_T gegeben, m_N als Bruch",
                "2": "Normale im Punkt, ganze Zahlen",
                "3": "Bruchsteigungen, Normale zu x² + x + 1 o. Ä."
              },
              "typeHint": "Bruch- und Zahlfelder, Termfeld y = m·x + b; mehrschrittig",
              "digital": "gut"
            },
            {
              "id": "tangente-parallel",
              "title": "Tangenten mit vorgegebener Steigung bestimmen",
              "description": "Zu einer Geraden parallele Tangente: Berührstelle und Gleichung.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 0,5x², parallel zu y = x − 2",
                "2": "f(x) = ⅓x³ − x, zwei Tangenten",
                "3": "f(x) = −4/x, zwei Tangenten"
              },
              "typeHint": "Zahl- und Termfelder, Lösungsmenge; mehrschrittig",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-4-6-ableitung-trigonometrischer-funktionen",
          "number": "4.6",
          "title": "Ableitung trigonometrischer Funktionen",
          "blocks": [
            {
              "id": "ableitung-sin-cos-vermutung",
              "title": "Aus Tangentensteigungen die Ableitung von sin vermuten",
              "description": "Steigungen an der Sinuskurve an Sonderstellen bestimmen und erkennen, dass sie den Kosinuswerten folgen.",
              "coverage": "new",
              "levels": {
                "1": "Steigung an x = 0, π/2, π wählen",
                "2": "Vorzeichen der Steigung zwischen den Sonderstellen",
                "3": "Tabelle der Steigungswerte, passende Funktion wählen (sin, cos, −sin, −cos)"
              },
              "typeHint": "Sinusgraph mit Tangenten (Anzeige), Auswahl, Wertetabelle der Steigungen, Auswahl der Funktion",
              "digital": "gut"
            },
            {
              "id": "ableitung-sin-cos-regel",
              "title": "Sinus- und Kosinusterme ableiten",
              "description": "Mit (sin(x))′ = cos(x) und (cos(x))′ = −sin(x) Vielfache und Summen ableiten.",
              "coverage": "new",
              "levels": {
                "1": "k·sin(x), k·cos(x)",
                "2": "Summen mit Potenzen und Konstanten (2cos(x) − sin(x), 5x³ − sin(x))",
                "3": "5 + cos(x), Brüche und Wurzeln als Faktor (½·sin(x), √5·cos(x))"
              },
              "typeHint": "Termfeld mit sin/cos (Ersatz: Auswahl unter Term-Kärtchen)",
              "digital": "gut (nach Termfeld-Erweiterung)"
            },
            {
              "id": "ableitung-sin-cos-steigung",
              "title": "Steigung von Sinus- und Kosinusgraphen an Sonderstellen bestimmen",
              "description": "Werte von sin und cos an Sonderstellen (0, π/6, π/4, π/3, π/2, π, …) als Steigung verwenden.",
              "coverage": "new",
              "levels": {
                "1": "x₀ = 0, π/2, π (ganzzahlige Werte)",
                "2": "f(x) = 5 + cos(x), −9 sin(x) bei π, Vorzeichen",
                "3": "Stellen π/3, π/4, π/6 mit exakten Werten (½, √2/2, √3/2)"
              },
              "typeHint": "Termfeld für f′(x) (oder Auswahl), Zahlfeld, Wurzel-Bruch-Gruppe für exakte Werte",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "ableitung-sin-cos-tangente",
              "title": "Tangente an Sinus- und Kosinusgraphen",
              "description": "Steigung und y-Wert an einer Stelle berechnen, Tangentengleichung aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = k·sin(x), x₀ = 0, π oder k·cos(x), x₀ = π/2",
                "2": "zusätzlich k·sin(x) bei π, Steigung negativ, Gleichung mit π",
                "3": "f(x) = x + k·sin(x) bzw. x + k·cos(x) bei Vielfachen von π/2"
              },
              "typeHint": "Zahlfelder für m und f(x₀), Termfeld y = m·x + b mit π; mehrschrittig",
              "digital": "gut (nach Termfeld-Erweiterung mit π)"
            },
            {
              "id": "ableitung-sin-cos-stellen",
              "title": "Stellen mit vorgegebener Steigung bei Sinus und Kosinus",
              "description": "f′(x) = m für x ∈ [0; 2π] lösen.",
              "coverage": "new",
              "levels": {
                "1": "Steigung 0 bei sin oder cos",
                "2": "Steigung 1 oder −1 bei sin",
                "3": "f(x) = x + sin(x), Steigung 2; waagerechte Tangente bei x + cos(x)"
              },
              "typeHint": "Mehrfachauswahl von Stellen (Kärtchen mit Vielfachen von π)",
              "digital": "gut"
            },
            {
              "id": "ableitung-sin-cos-graph-zuordnen",
              "title": "Sinus-/Kosinusgraphen und ihre Ableitungsgraphen zuordnen",
              "description": "Zu einem Graphen den passenden Graphen der Ableitung finden.",
              "coverage": "new",
              "levels": {
                "1": "zu sin die Ableitung unter zwei bis vier Graphen",
                "2": "2·sin(x), sin(x) + 1 (Streckfaktor, Verschiebung)",
                "3": "zu cos die Ableitung, −sin und sin, −cos und cos unterscheiden"
              },
              "typeHint": "Auswahl mit Grafik-Kärtchen, Begründungsauswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-streifzug-der-streit-um-die-ableitung",
          "number": "",
          "title": "Streifzug: Der Streit um die Ableitung",
          "blocks": [
            {
              "id": "ableitung-leibniz-zuwachs",
              "title": "Mit dy/dx und dem Zuwachs dy = f′(x)·dx rechnen",
              "description": "Schreibweisen zuordnen, kleine Zuwächse mit der Ableitung näherungsweise bestimmen und mit dem exakten Zuwachs vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Schreibweisen Δy/Δx, dy/dx und f′(x) zuordnen",
                "2": "Näherung dy ≈ f′(x)·dx für x² bzw. x³",
                "3": "exakten und genäherten Zuwachs vergleichen, Abweichung bestimmen"
              },
              "typeHint": "Zuordnen (Schreibweise ↔ Bedeutung), Zahlfelder (Dezimalzahlen), mehrschrittig",
              "digital": "gut (ohne TR)"
            }
          ],
          "optional": true
        },
        {
          "id": "k11-4-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-tangenten-jagd",
              "title": "Spiel: Tangenten-Jagd",
              "description": "Auf einem Graphen liegen drei Zielpunkte. Du stellst die Steigung der Tangente ein, bis sie genau genug passt. Erst mit Graph und Vorschau, dann nur mit Funktionsterm, zuletzt nur mit einer Wertetabelle.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Steigung einstellen, Tangente anlegen), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-gleichsteil",
              "title": "Gleiche Steigung, andere Stelle",
              "description": "Eine Funktion ist gegeben. Finde zwei (später drei) verschiedene Stellen mit derselben vorgegebenen Steigung, jede Probe f′(x) = m zählt. Danach die richtige Aussage über Lage und y-Achsenabschnitte der Tangenten wählen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x³ − cx + d, zwei Stellen symmetrisch zu 0",
                "2": "Grad 3 mit x²-Glied, zwei Stellen nicht symmetrisch",
                "3": "Grad 4, drei Stellen"
              },
              "typeHint": "Zahlfelder mit Bedingung (f′(x) = m, verschiedene Zahlen), Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-rakete",
              "title": "Rakete: Steigt sie oder fällt sie?",
              "description": "Höhe h(t) = −5t² + vt + h₀. Zeitpunkt mit h′(t) = 0 und Werte von h′ (auch negative) berechnen, dann drei Zeitpunkte mit h′ > 0, h′ = 0 und h′ < 0 zuordnen: steigt die Rakete, fällt sie oder ändert sich die Höhe nicht. Schwer: Aufprallzeit und h′ beim Aufprall.",
              "coverage": "new",
              "levels": {
                "1": "h′(t) ist gegeben, Zeit mit h′(t) = 0 und ein Wert von h′",
                "2": "h′ selbst bilden, zwei Zeitpunkte mit Vorzeichen, dann h′(t) = 0",
                "3": "Start von einem Turm, Aufprallzeit aus h(t) = 0 und h′ beim Aufprall"
              },
              "typeHint": "Zahlfelder, Zuordnen mit gezielter Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-betrag",
              "title": "Nicht differenzierbar?",
              "description": "Differenzenquotienten von rechts und links für Betragsfunktionen berechnen (Begriffe differenzierbar, stetig und Knick werden kurz erklärt), Grenzwerte angeben und entscheiden, ob die Funktion an der Knickstelle differenzierbar ist.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = m|x| oder m·x|x| bei 0, vier Differenzenquotienten",
                "2": "f(x) = m|x − a| + c oder m(x − a)|x − a| + c mit Funktionswerten und Grenzwerten",
                "3": "m|x| und m·x·|x| im Vergleich, welche ist bei 0 differenzierbar"
              },
              "typeHint": "Tabelle mit Zahlfeldern, Zahlfelder für Grenzwerte, Auswahl des Fazits (differenzierbar oder nicht, je nach Seed)",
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
      "id": "k11-kapitel-5",
      "number": "5",
      "title": "Untersuchen von Funktionen",
      "sections": [
        {
          "id": "k11-5-1-monotonie",
          "number": "5.1",
          "title": "Monotonie",
          "blocks": [
            {
              "id": "monotonie-graph-ablesen",
              "title": "Monotonieintervalle am Graphen ablesen",
              "description": "Aus dem Graphen bestimmen, wo die Funktion streng monoton steigt bzw. fällt.",
              "coverage": "new",
              "levels": {
                "1": "Parabel, eine Stelle, Verlauf links und rechts davon",
                "2": "Kubik mit zwei ganzzahligen Extremstellen, drei Bereiche",
                "3": "Grad 4 mit drei Extremstellen, vier Bereiche, Randbereiche des Ausschnitts"
              },
              "typeHint": "Funktionsgraph (Anzeige, Gitter) mit Zahlfeldern (Stellen) und Auswahl (steigend/fallend) in Lückensatz bzw. Bereichstabelle; Kette (2 Schritte: Stellen ablesen, Bereiche zuordnen)",
              "digital": "gut"
            },
            {
              "id": "monotonie-begriffe",
              "title": "Streng monoton und monoton unterscheiden",
              "description": "Aus Graphen und Aussagen entscheiden, welche Art von Monotonie vorliegt; zeigen, dass f′ = 0 an einer Stelle nicht stört (x³).",
              "coverage": "new",
              "levels": {
                "1": "drei Graphen (steigend, fallend, nicht monoton) zuordnen",
                "2": "Graph mit waagerechtem Stück bzw. Sattelstelle, fünf Begriffe zur Auswahl",
                "3": "Aussagen zu x³ und Funktionen mit f′(x₀) = 0 bewerten (Mehrfachauswahl mit typischen Ablenkern)"
              },
              "typeHint": "Zuordnen Begriff ↔ Graph-Kärtchen, Auswahl, Mehrfachauswahl (Aussagen)",
              "digital": "gut"
            },
            {
              "id": "monotonie-vorzeichen-f-strich",
              "title": "Aus dem Vorzeichen von f′ auf die Monotonie schließen",
              "description": "Testwert bzw. Faktoren einsetzen, Vorzeichen bestimmen, Monotonie folgern (Monotoniesatz).",
              "coverage": "new",
              "levels": {
                "1": "f′ gegeben, ein Testwert vorgegeben, Vorzeichen, Monotonie (3 Schritte)",
                "2": "f gegeben, f′ bilden, vorgegebenes Intervall, Testwert vorgegeben (4 Schritte)",
                "3": "f′ faktorisiert gegeben, Vorzeichen jedes Faktors im Intervall, Vorzeichen des Produkts, Monotonie (3 Schritte)"
              },
              "typeHint": "Kette (Zahlfeld mit Vorzeichen, Auswahl; bei schwer Faktor-Vorzeichentabelle) mit fester Schrittzahl",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "monotonie-intervalle-rechnen",
              "title": "Monotonieintervalle mit der Ableitung bestimmen",
              "description": "f′ bilden, f′(x) = 0 lösen, Vorzeichentabelle ausfüllen, Intervalle angeben.",
              "coverage": "new",
              "levels": {
                "1": "Parabel, eine Nullstelle von f′, zwei Bereiche (4 Schritte)",
                "2": "Kubik mit zwei ganzzahligen Nullstellen von f′, drei Bereiche (4 Schritte)",
                "3": "Grad 4 mit Doppelnullstelle von f′ (x⁴ − 4x³ und Verwandte) bzw. drei Nullstellen, Bereiche ohne Vorzeichenwechsel beachten (4 Schritte, ohne Hinweis auf die Art der Nullstelle)"
              },
              "typeHint": "Kette aus Termfeld, Lösungsmengen-Feld, Vorzeichentabelle (Tabelle mit Auswahl-Lücken) und Bereichstabelle",
              "digital": "gut (ohne TR)"
            }
          ]
        },
        {
          "id": "k11-5-2-lokale-extremstellen",
          "number": "5.2",
          "title": "Lokale Extremstellen",
          "blocks": [
            {
              "id": "extrem-begriffe",
              "title": "Begriffe zu Extremstellen zuordnen",
              "description": "Extremstelle (x-Wert), Extremwert (y-Wert) und Extrempunkt auseinanderhalten, lokal gegen global abgrenzen.",
              "coverage": "new",
              "levels": {
                "1": "Parabel, Tiefpunkt: drei Begriffe drei Angaben",
                "2": "Hoch- und Tiefpunkt, vier Begriffe, eine überzählige Angabe",
                "3": "lokal/global, Aussagen zu Graphen wahr/falsch"
              },
              "typeHint": "Zuordnen (Begriff ↔ Angabe wie „x = 2“, „y = −1“, „T(2|−1)“) mit Graph-Anzeige, Mehrfachauswahl (Aussagen)",
              "digital": "gut"
            },
            {
              "id": "extrem-graph-ablesen",
              "title": "Extremstellen und Extrempunkte am Graphen ablesen",
              "description": "Stellen, Werte und Punkte aus dem Gitter-Graphen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Parabel, Art wählen, x-Wert und y-Wert getrennt (3 Felder)",
                "2": "Kubik mit Hoch- und Tiefpunkt, beide als Punkt (4 Felder)",
                "3": "Grad 4 mit drei Extrempunkten, Anzahl der Extrempunkte, Tiefpunkt mit kleinstem y-Wert (globales Minimum)"
              },
              "typeHint": "Funktionsgraph (Anzeige, Gitter) mit Auswahl (Art) und Zahlfeldern (x, y) bzw. Punkt-Lücken H(☐|☐)",
              "digital": "gut"
            },
            {
              "id": "extrem-f-strich-null",
              "title": "Mögliche Extremstellen mit f′(x) = 0 bestimmen",
              "description": "f′ bilden, gleich null setzen, Stellen angeben (waagerechte Tangente).",
              "coverage": "new",
              "levels": {
                "1": "Parabel, f′ linear, eine Lösung (2 Schritte)",
                "2": "Kubik, f′ quadratisch mit zwei ganzzahligen Lösungen (2 Schritte)",
                "3": "Grad 4, Ausklammern von x bzw. x², Doppelnullstelle bzw. drei Lösungen, Feldzahl nicht verraten (2 Schritte)"
              },
              "typeHint": "Kette (Termfeld f′, Lösungsmengen-Feld mit fester Feldzahl)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extrem-sattelstelle-erkennen",
              "title": "Notwendig, aber nicht hinreichend: f′(x₀) = 0 ohne Extremstelle",
              "description": "Erkennen, dass eine waagerechte Tangente noch keine Extremstelle bedeutet.",
              "coverage": "new",
              "levels": {
                "1": "Graph mit markierter waagerechter Tangente, Art wählen (Hochpunkt, Tiefpunkt, Sattelpunkt)",
                "2": "Term gegeben (x³, x⁴, −x⁴, x⁵): f′ bilden, f′(0) = 0, Art bei x = 0 wählen (2 Schritte)",
                "3": "Terme, bei denen f′(0) = 0 ist, aber keine Extremstelle vorliegt (Mehrfachauswahl mit Ablenkern)"
              },
              "typeHint": "Auswahl (Hochpunkt/Tiefpunkt/Sattelpunkt), Funktionsgraph (Anzeige), Kette mit Termfeld, Mehrfachauswahl (Funktionsterme)",
              "digital": "gut"
            },
            {
              "id": "extrem-rand-global",
              "title": "Größten und kleinsten Wert auf einem Intervall bestimmen",
              "description": "Randwerte und innere Extremstellen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "monotone Funktion auf [a; b] am Graphen, größter und kleinster Wert an den Rändern",
                "2": "Graph mit innerem Hochpunkt, Randwerte vergleichen, Maximum und Minimum (Stelle und Wert)",
                "3": "rechnerisch mit Kubik auf [a; b] (3 Schritte: innere Kandidaten, Wertetabelle, größter/kleinster Wert), Maximum oder Minimum liegt am Rand, nie Gleichstand"
              },
              "typeHint": "Funktionsgraph (Anzeige, Gitter) bzw. Kette mit Wertetabelle (Zahlfelder) und Auswahl (Rand / innere Stelle)",
              "digital": "gut (ohne TR)"
            }
          ]
        },
        {
          "id": "k11-5-3-nachweis-von-extremstellen",
          "number": "5.3",
          "title": "Nachweis von Extremstellen",
          "blocks": [
            {
              "id": "extrem-zweite-ableitung-bilden",
              "title": "Zweite Ableitung bilden und an einer Stelle auswerten",
              "description": "f″ (und f‴) bilden, Wert an einer Stelle berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Polynome bis Grad 3, f′, f″, f″(x₀) (3 Schritte)",
                "2": "Grad 4 mit Bruchkoeffizienten, f″ und f‴ (2 Schritte)",
                "3": "Produkt in Klammern, erst ausmultiplizieren, dann f′, f″ (3 Schritte)"
              },
              "typeHint": "Kette (Termfeld, Zahlfeld)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extrem-vzw-kriterium",
              "title": "Mit dem Vorzeichenwechsel von f′ entscheiden",
              "description": "Vorzeichen von f′ links und rechts der Stelle prüfen und die Art bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "f′ faktorisiert gegeben, eine Stelle, Testwerte vorgegeben (3 Schritte)",
                "2": "f gegeben, f′ bilden, zwei Stellen, Vorzeichentabelle (3 Schritte)",
                "3": "f′ mit Doppelnullstelle und einfacher Nullstelle, Faktor-Vorzeichentabelle, Art je Stelle (3 Schritte)"
              },
              "typeHint": "Kette aus Zahlfeldern (Testwerte), Vorzeichentabelle (Tabelle mit Auswahl-Lücken) und Auswahl (Hochpunkt / Tiefpunkt / Sattelpunkt)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extrem-f2-kriterium",
              "title": "Mit der zweiten Ableitung entscheiden",
              "description": "f″(x₀) < 0 bzw. > 0 als hinreichende Bedingung anwenden, Grenzen des Kriteriums erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Kubik mit einer gegebenen Stelle (3 Schritte)",
                "2": "Kubik mit zwei Stellen, beide auswerten (3 Schritte)",
                "3": "eine der zwei Stellen hat f″ = 0 (x⁴, x³), „keine Aussage“ erkennen und dort mit dem VZW entscheiden (4 Schritte)"
              },
              "typeHint": "Kette (Termfeld f″, Zahlfeld f″(x₀), Auswahl Hochpunkt / Tiefpunkt / keine Aussage)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extrem-nachweis-kubisch",
              "title": "Hoch- und Tiefpunkt einer kubischen Funktion vollständig bestimmen",
              "description": "Kette f′, f′ = 0, f″, Art, y-Werte, Antwort.",
              "coverage": "new",
              "levels": {
                "1": "f′ ist gegeben, Stellen gegeben: f″, Art je Stelle, y-Werte, Punkte (4 Schritte)",
                "2": "ganze Kette mit Gerüst (6 Schritte), Koeffizient a ≠ 1",
                "3": "ganze Kette mit zusammengefassten Schritten (4 Schritte), Antwortsatz durch Auswahl, Funktion mit negativem Leitkoeffizienten"
              },
              "typeHint": "mehrschrittige Kette (Termfelder, Lösungsmengen-Feld, Tabelle mit Zahlfeldern und Auswahl, Antwortsatz als Auswahl)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extrem-nachweis-grad4",
              "title": "Extrempunkte bei Funktionen vierten Grades bestimmen",
              "description": "Ausklammern, Sattelstelle erkennen, Art bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "biquadratisch a x⁴ + b x², drei Extremstellen, f′ gegeben (4 Schritte)",
                "2": "a x⁴ + b x³ mit Sattelstelle bei 0 (f″(0) = 0, VZW entscheidet), Tiefpunkt (5 Schritte)",
                "3": "Funktion mit nur einem Extrempunkt (f′ hat genau eine Nullstelle, z. B. x⁴ + 4x), Anzahl der Kandidaten nicht verraten, Begründung aus Bausteinen (4 Schritte)"
              },
              "typeHint": "mehrschrittige Kette (Termfeld, Lösungsmengen-Feld mit fester Feldzahl, Tabelle mit Zahlfeld und Auswahl)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extrem-aus-ableitungsgraphen",
              "title": "Extremstellen aus den Graphen von f′ und f″ bestimmen",
              "description": "Nullstellen von f′ mit Vorzeichenwechsel bzw. Vorzeichen von f″ ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Graph von f′ allein, Nullstellen, Art über den Vorzeichenwechsel (2 Schritte)",
                "2": "Graphen von f′ und f″ gemeinsam, Art über f″ (2 Schritte)",
                "3": "f′ berührt die x-Achse (keine Extremstelle), Ausschnitt schneidet Randeffekte ab (2 Schritte)"
              },
              "typeHint": "Funktionsgraph (Anzeige) von f′ bzw. f′ und f″, Lösungsmengen-Feld (Stellen), Tabelle mit Auswahl (Art)",
              "digital": "gut"
            },
            {
              "id": "extrem-fehler-finden",
              "title": "Fehler in Extremstellen-Nachweisen finden",
              "description": "Eine vorgegebene Lösung prüfen, die fehlerhafte Zeile benennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "f(x₀) nicht berechnet bzw. Extremstelle als Punkt angegeben",
                "2": "f″ falsch gebildet, Art vertauscht",
                "3": "„f″(x₀) = 0, also keine Extremstelle“ bzw. falscher Schluss aus f′(x₀) = 0"
              },
              "typeHint": "Fehlersuche (Urteil, Zeile wählen, korrigieren; bedingte Schritte)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-5-4-die-bedeutung-der-zweiten-ableitung-wendestellen",
          "number": "5.4",
          "title": "Die Bedeutung der zweiten Ableitung – Wendestellen",
          "blocks": [
            {
              "id": "wende-kruemmung-graph",
              "title": "Links- und Rechtskurven am Graphen bestimmen",
              "description": "Krümmungsbereiche und Wendepunkte aus dem Graphen lesen.",
              "coverage": "new",
              "levels": {
                "1": "Parabel bzw. S-förmige Kubik, zwei markierte Abschnitte (Auswahl)",
                "2": "Grad 4 mit zwei Wendestellen ablesen, dann drei Bereiche zuordnen (2 Schritte)",
                "3": "Graph ohne Extremstellen (z. B. x³ + 3x), Wendepunkt W(☐|☐) näherungsweise ablesen (Toleranz)"
              },
              "typeHint": "Funktionsgraph (Anzeige, Abschnitte farbig), Auswahl (Linkskurve/Rechtskurve), Lösungsmengen-Feld (Wendestellen), Punkt-Lücken",
              "digital": "gut"
            },
            {
              "id": "wende-kruemmung-f2",
              "title": "Krümmung aus dem Vorzeichen von f″ bestimmen",
              "description": "Mit f″(x) > 0 bzw. < 0 auf die Krümmung schließen; Wendestelle über den Vorzeichenwechsel von f″.",
              "coverage": "new",
              "levels": {
                "1": "f″ gegeben, Testwert, Krümmung (2 Schritte)",
                "2": "Kubik, f″ bilden, Nullstelle, Tabelle mit zwei Bereichen (3 Schritte)",
                "3": "Grad 4, drei Bereiche, Wendestelle ja/nein je Nullstelle (auch f″ = 12x², keine Wendestelle) (3 Schritte)"
              },
              "typeHint": "Kette (Zahlfeld, Auswahl, Termfeld f″, Lösungsmengen-Feld, Vorzeichentabelle)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "wende-stelle-rechnen",
              "title": "Wendestellen berechnen und nachweisen",
              "description": "f″(x) = 0 lösen, f‴ prüfen, Wendepunkt angeben.",
              "coverage": "new",
              "levels": {
                "1": "Kubik, f″ linear, Stelle, f‴, y-Wert (4 Schritte)",
                "2": "Grad 4 mit zwei Wendestellen, f‴ je Stelle, Punkte (4 Schritte)",
                "3": "f‴(x₀) = 0 (z. B. x⁵, x⁴): Vorzeichen von f″ links und rechts prüfen, Wendestelle ja oder nein (6 Schritte)"
              },
              "typeHint": "mehrschrittige Kette (Termfeld, Lösungsmengen-Feld, Zahlfelder, Tabelle mit Auswahl, Punktpaare)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "wende-tangente",
              "title": "Wendetangente bestimmen",
              "description": "Steigung f′(x_W), y-Achsenabschnitt und Geradengleichung.",
              "coverage": "new",
              "levels": {
                "1": "Kubik, Wendepunkt gegeben, Steigung, y-Achsenabschnitt, Gleichung (3 Schritte)",
                "2": "Kubik, ganze Kette ab f″ (6 Schritte), negative Steigung",
                "3": "Graph und Wendepunkt gegeben, Steigung berechnen, Wendetangente zeichnen (Anfasser, keine Werte) (2 Schritte), auch waagerecht"
              },
              "typeHint": "mehrschrittige Kette (Zahlfelder, Termfeld y = mx + b), Gerade ziehen im Koordinatensystem (bei schwer)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "wende-f-f1-f2-zuordnen",
              "title": "Graphen von f, f′ und f″ zuordnen",
              "description": "Zusammenhang der drei Graphen nutzen.",
              "coverage": "new",
              "levels": {
                "1": "Kubik, Parabel, Gerade, drei Kärtchen",
                "2": "Grad 4, Grad 3, Grad 2, ein Kärtchen überzählig",
                "3": "Graph von f′ gegeben, welcher Graph gehört zu f bzw. f″ (Wendestelle von f bei Extremstelle von f′)"
              },
              "typeHint": "Zuordnen (f, f′, f″ ↔ Graph-Kärtchen), Auswahl Graph-Kärtchen",
              "digital": "gut (Graph-Anzeige nötig)"
            }
          ]
        },
        {
          "id": "k11-5-5-vom-funktionsterm-zum-graphen",
          "number": "5.5",
          "title": "Vom Funktionsterm zum Graphen",
          "blocks": [
            {
              "id": "kurvendisk-bedingung-eigenschaft",
              "title": "Bedingungen und Eigenschaften des Graphen zuordnen",
              "description": "Aus Aussagen über f, f′ und f″ auf den Graphen schließen.",
              "coverage": "new",
              "levels": {
                "1": "f(−x) = f(x), f(x₀) = 0, f(0) = y₀",
                "2": "f′(x₀) = 0 und f″(x₀) ≶ 0, f″(x₀) = 0 mit Vorzeichenwechsel",
                "3": "Sattelpunkt (f′ = f″ = 0, f‴ ≠ 0), Wertangaben f(3) = 0, f′(3) = 1, f″(3) = −1 folgern, Gegenbeispiel unter den Folgerungen wählen"
              },
              "typeHint": "Zuordnen (Bedingung ↔ Eigenschaft), Mehrfachauswahl (sichere Folgerungen)",
              "digital": "gut"
            },
            {
              "id": "kurvendisk-skizze-eigenschaften",
              "title": "Graph aus Eigenschaften skizzieren",
              "description": "Aus Punkten und Verhalten den Verlauf bestimmen (digitaler Ersatz für das Skizzieren).",
              "coverage": "new",
              "levels": {
                "1": "Hoch-, Tiefpunkt und y-Achsenabschnitt gegeben, passenden Verlauf aus vier Kärtchen wählen",
                "2": "Nullstellen, Extrempunkte, Wendepunkt als Punkte setzen (Linienzug zeigt den Verlauf)",
                "3": "zwei Verläufe, nur einer erfüllt die Angaben (f′, f″ an Stellen)"
              },
              "typeHint": "Graph-Kärtchen wählen bzw. Punkte im Koordinatensystem setzen (Punkte verbinden)",
              "digital": "eingeschränkt (Ersatz, siehe Design)"
            },
            {
              "id": "kurvendisk-term-graph-zuordnen",
              "title": "Funktionsterme den Graphen zuordnen",
              "description": "Anhand von Symmetrie, Nullstellen und Verhalten zuordnen und begründen.",
              "coverage": "new",
              "levels": {
                "1": "Parabel und Kubik, zwei Terme",
                "2": "drei Graphen, vier Terme, einer überzählig, danach passende Merkmale wählen",
                "3": "Terme in Linearfaktoren mit Doppelnullstelle, ähnliche Verläufe"
              },
              "typeHint": "Zuordnen Term ↔ Graph-Kärtchen, Mehrfachauswahl (Begründungen)",
              "digital": "gut"
            },
            {
              "id": "kurvendisk-komplett-kubik",
              "title": "Vollständige Untersuchung einer kubischen Funktion",
              "description": "Symmetrie, Verhalten, Achsenschnitt, Extrem- und Wendepunkt, Skizze.",
              "coverage": "new",
              "levels": {
                "1": "Teilergebnisse: Symmetrie, Verhalten, y-Achsenabschnitt, Nullstellen, Graph wählen (5 Schritte; f in Linearfaktoren gegeben)",
                "2": "ganze Kette mit Gerüst (8 Schritte), ganzzahlige Ergebnisse",
                "3": "ganze Kette mit zusammengefassten Schritten (5 Schritte), ausmultiplizierte Form, Antwort durch Graph-Kärtchen"
              },
              "typeHint": "mehrschrittige Kette mit Feldern je Teilergebnis (Auswahl, Zahlfelder, Lösungsmengen-Felder, Termfelder), am Ende Graph-Kärtchen wählen",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "kurvendisk-komplett-grad4",
              "title": "Vollständige Untersuchung einer Funktion vierten Grades",
              "description": "wie oben, mit Achsensymmetrie, Sattelpunkt oder Doppelnullstelle.",
              "coverage": "new",
              "levels": {
                "1": "biquadratisch a(x² − m²)² bzw. a x⁴ + b x² + c: Symmetrie, y-Achsenabschnitt, Extrempunkte (5 Schritte)",
                "2": "a x⁴ + b x³ mit Sattelpunkt, Extrem- und Wendepunkte (7 Schritte)",
                "3": "zusammengefasste Schritte, Wendetangente ergänzt (5 Schritte)"
              },
              "typeHint": "wie `kurvendisk-komplett-kubik`, erweiterte Felder",
              "digital": "gut (ohne TR)"
            }
          ]
        },
        {
          "id": "k11-5-6-differenzialrechnung-in-sachzusammenhaengen",
          "number": "5.6",
          "title": "Differenzialrechnung in Sachzusammenhängen",
          "blocks": [
            {
              "id": "sachfkt-alltag-uebersetzen",
              "title": "Alltagsfragen in mathematische Schreibweise übersetzen",
              "description": "f(t), f′(t), Nullstelle, Extrema als Formulierung wählen.",
              "coverage": "new",
              "levels": {
                "1": "Höhe eines Ballons (Funktionswert, Ableitung)",
                "2": "„Wann landet …?“ (Nullstelle), „Wie schnell …?“ (Ableitung)",
                "3": "„am höchsten“, „am schnellsten wachsend“ (Extremstelle von f bzw. von f′)"
              },
              "typeHint": "Zuordnen (Alltagsaussage ↔ mathematische Aussage)",
              "digital": "gut"
            },
            {
              "id": "sachfkt-funktionswert-ableitung",
              "title": "Funktionswert und Ableitung im Sachzusammenhang berechnen und deuten",
              "description": "f(t₀) und f′(t₀) bestimmen, mit Einheit deuten.",
              "coverage": "new",
              "levels": {
                "1": "Kubik mit glatten Zahlen, f(t₀) ohne TR, Einheit (2 Schritte)",
                "2": "f′(t₀) selbst bilden, Einheit der Ableitung, Deutung (3 Schritte)",
                "3": "Dezimalkoeffizienten, beide Werte mit TR, Rundung auf Zehntel, Antwortsatz als Auswahl (3 Schritte)"
              },
              "typeHint": "Kette (Zahlfelder mit Einheit, Auswahl der Deutung)",
              "digital": "gut (TR bei schwer)"
            },
            {
              "id": "sachfkt-extremum-rand",
              "title": "Maximum und Minimum in Sachsituationen bestimmen",
              "description": "Extremstelle und Randwerte vergleichen, Antwort mit Einheit.",
              "coverage": "new",
              "levels": {
                "1": "Wasserstand bzw. Temperatur, Kubik, innerer Hochpunkt, geführt (3 Schritte)",
                "2": "Definitionsbereich [a; b], Randwerte vergleichen (4 Schritte)",
                "3": "Extremstelle liegt außerhalb des zulässigen Bereichs, größter Wert am Rand (4 Schritte)"
              },
              "typeHint": "Kette (Termfeld f′, Lösungsmengen-Feld, Zahlfelder mit Einheit, Auswahl Hochpunkt/Randwert)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "sachfkt-maximale-aenderung",
              "title": "Stärkste Zu- oder Abnahme über den Wendepunkt bestimmen",
              "description": "Wendestelle von f als Extremstelle von f′ deuten.",
              "coverage": "new",
              "levels": {
                "1": "Aussage „Wendestelle = stärkste Zunahme“ erkennen, Stelle gegeben, f′ berechnen (2 Schritte)",
                "2": "Kubik (Wirkstoff im Blut): Zeitpunkt der stärksten Abnahme bzw. Zunahme (4 Schritte)",
                "3": "Sachfrage „wann am schnellsten“, ohne Hinweis, ob Zu- oder Abnahme (4 Schritte)"
              },
              "typeHint": "Kette (Termfeld f″, Lösungsmengen-Feld, Zahlfeld f′ mit Einheit, Auswahl)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "sachfkt-graph-text-zuordnen",
              "title": "Verlauf beschreiben und Graphen zuordnen",
              "description": "Texte zu Verläufen ↔ Graphen; Eigenschaften (Hochpunkt, Wendepunkt) ableiten.",
              "coverage": "new",
              "levels": {
                "1": "Temperaturverlauf mit Höchstwert",
                "2": "Verlauf mit Tief- und Hochpunkt",
                "3": "Text mit Werten und Änderungsraten, Graphen mit Ablenkern"
              },
              "typeHint": "Zuordnen Text ↔ Graph-Kärtchen, Mehrfachauswahl (Eigenschaften)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-5-7-extremwertprobleme-mit-nebenbedingungen",
          "number": "5.7",
          "title": "Extremwertprobleme mit Nebenbedingungen",
          "blocks": [
            {
              "id": "extremwert-strategie",
              "title": "Schritte der Extremwertaufgabe ordnen",
              "description": "Die Reihenfolge der Schritte erkennen.",
              "coverage": "new",
              "levels": {
                "1": "fünf Schritte in die richtige Reihenfolge",
                "2": "Schritte einem konkreten Problem zuordnen (Kärtchen mit dem Problem)",
                "3": "fehlenden oder überflüssigen Schritt erkennen"
              },
              "typeHint": "Sortieren der Schritte (Zielgröße, Nebenbedingung, Zielfunktion, Definitionsbereich, Extremum, Antwort), Auswahl",
              "digital": "gut"
            },
            {
              "id": "extremwert-zielfunktion-aufstellen",
              "title": "Nebenbedingung und Zielfunktion aufstellen",
              "description": "Aus dem Text Zielgröße, Nebenbedingung und die Zielfunktion mit einer Variablen samt Definitionsbereich bilden.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck mit festem Umfang, Nebenbedingung schon nach y aufgelöst (3 Schritte)",
                "2": "Zaun an einer Mauer, Rechteck mit Ecke auf einer Geraden, Nebenbedingung umstellen (3 Schritte)",
                "3": "Volumen einer Schachtel aus Pappe bzw. Quader mit festem Volumen und Bruchterm, Definitionsbereich aus den Maßen (3 Schritte)"
              },
              "typeHint": "Kette (Termfelder für Zielgröße und Nebenbedingung, Termfeld Zielfunktion, Definitionsbereich als Lückensatz) mit Figur",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extremwert-zahlenprobleme",
              "title": "Zahlen mit Extremaleigenschaft (Produkt, Summe, Differenz)",
              "description": "Reine Zahlenaufgaben zum Einüben der Kette.",
              "coverage": "new",
              "levels": {
                "1": "Summe 20, Produkt maximal (geführt, 4 Schritte)",
                "2": "Summe der Quadrate minimal bei fester Summe (4 Schritte)",
                "3": "Differenz 6 mit kleinstem Produkt, Zahlen dürfen negativ sein (4 Schritte, Art des Extremums wählen)"
              },
              "typeHint": "Kette (Nebenbedingung, Zielfunktion, Extremstelle, Zahlenpaar; Lückenfelder)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extremwert-rechteck-zaun",
              "title": "Rechteck mit fester Zaunlänge",
              "description": "Zaun an Mauer, Gehege, Beet.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck mit Umfang 40 m, Teilschritte einzeln (5 Schritte)",
                "2": "Zaun an einer Seite offen (Mauer), Länge 60 m, ganze Kette mit Gerüst (6 Schritte)",
                "3": "Zaun mit Unterteilung (Mittelzaun), ohne Gerüst, Antwortsatz als Auswahl (4 Schritte)"
              },
              "typeHint": "Kette (Termfelder, Lösungsmengen-Feld, Zahlfelder mit Einheit, Auswahl) mit Figur",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extremwert-rechteck-unter-funktion",
              "title": "Rechteck unter einem Graphen (Gerade oder Parabel)",
              "description": "Ecke auf dem Graphen, andere Ecken auf den Achsen.",
              "coverage": "new",
              "levels": {
                "1": "Gerade y = −2x + 8, Rechteck an den Achsen, geführt (5 Schritte)",
                "2": "Parabel f(x) = 12 − x², symmetrisches Rechteck der Breite 2u (5 Schritte)",
                "3": "Parabel mit anderem Scheitel, ohne Gerüst, Definitionsbereich und Randwerte prüfen (4 Schritte)"
              },
              "typeHint": "Kette mit Koordinatensystem (Graph, Rechteck als Anzeige) und Feldern (Zielfunktion, Extremstelle, Seitenlängen, Fläche)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extremwert-rand-definitionsbereich",
              "title": "Extremstelle liegt außerhalb des zulässigen Bereichs",
              "description": "Ränder des Definitionsbereichs vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Zielfunktion bekannt, Extremstelle liegt im Bereich, Randwerte trotzdem prüfen (4 Schritte)",
                "2": "Extremstelle liegt außerhalb, größter Wert am Rand (4 Schritte)",
                "3": "Sachtext: Rechteck unter Parabel mit Zusatzbedingung (Breite höchstens …), ohne Gerüst (4 Schritte)"
              },
              "typeHint": "Kette (Zielfunktion gegeben, Lösungsmengen-Feld, Auswahl „im Bereich?“, Randwerte als Zahlfelder, Antwort)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extremwert-schachtel",
              "title": "Schachtel aus Pappe (Volumen als kubische Zielfunktion)",
              "description": "Quadrate an den Ecken herausschneiden, Volumen maximieren.",
              "coverage": "new",
              "levels": {
                "1": "Volumenterm ist gegeben, nur Extremum bestimmen (4 Schritte)",
                "2": "Rechteck 24 cm × 15 cm mit Quadraten, quadratische Gleichung mit ganzzahligen Lösungen, eine Lösung verwerfen (5 Schritte)",
                "3": "Rechteck mit unschönen Maßen, TR (Wurzel), Rundung auf Zehntel (5 Schritte)"
              },
              "typeHint": "Kette mit Figur (Pappe, Quader) und Feldern (Zielfunktion, Definitionsbereich, f′ = 0 als quadratische Gleichung, Auswahl der Lösung, Volumen mit Einheit)",
              "digital": "gut (TR bei schwer)"
            },
            {
              "id": "extremwert-oberflaeche-koerper",
              "title": "Quader mit festem Volumen und minimalem Materialverbrauch",
              "description": "Nebenbedingung Volumen, Zielfunktion Oberfläche.",
              "coverage": "new",
              "levels": {
                "1": "offene Schachtel mit quadratischer Grundfläche, Zielfunktion gegeben, geführt (4 Schritte)",
                "2": "offene Schachtel, ganze Kette mit Gerüst (6 Schritte)",
                "3": "Quader mit Deckel (Würfel als Ergebnis deuten), ohne Gerüst (5 Schritte)"
              },
              "typeHint": "Kette (Nebenbedingung, Zielfunktion mit Bruchterm, Ableitung mit negativem Exponenten, Extremstelle, Maße) mit Figur",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "extremwert-fehler-finden",
              "title": "Fehler in Extremwertaufgaben finden",
              "description": "Häufige Fehler (Nebenbedingung fehlt, Definitionsbereich vergessen, falsche Variable, Antwort ohne Einheit).",
              "coverage": "new",
              "levels": {
                "1": "nur x bestimmt, y vergessen",
                "2": "Zielfunktion mit zwei Variablen abgeleitet",
                "3": "Randwerte nicht geprüft bzw. Nebenbedingung falsch umgestellt"
              },
              "typeHint": "Fehlersuche (Urteil, Zeile wählen, korrigieren; bedingte Schritte)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k11-5-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-k11-gehege",
              "title": "Gehege am Zaun",
              "description": "Zielfunktion der Fläche aufstellen (Termfeld), mit A′(x) = 0 die besten Seiten und die größte Fläche bestimmen, entdecken, dass in jeder Richtung der halbe Zaun steht, und das Ergebnis auf eine andere Zaunlänge ohne Rechnung übertragen. Gleicher Sachkontext wie `extremwert-rechteck-zaun`, die Knobelidee ist die Entdeckung und ihre Anwendung.",
              "coverage": "new",
              "levels": {
                "1": "Gehege an einer Mauer, drei Zaunseiten",
                "2": "ein Trennzaun (an der Mauer oder frei auf der Wiese)",
                "3": "zwei Trennzäune, Zielfunktion mit Bruch"
              },
              "typeHint": "Termfeld (Zielfunktion), Zahlenlücken mit Einheit, Auswahl der Beobachtung, Übertragung als Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-parameter",
              "title": "Parameter retten",
              "description": "Einen Parameter so bestimmen, dass der Graph eine waagerechte Tangente hat, und dann prüfen, ob dort wirklich ein Extrempunkt liegt oder ein Sattelpunkt. Mit Wertetabelle von f′ und Begründung zur Auswahl.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = c·x³ + a·x, meist ein Extrempunkt, manchmal a = 0 und ein Sattelpunkt",
                "2": "f(x) = x³ + b·x² + a·x, in etwa jeder dritten Aufgabe ein Sattelpunkt",
                "3": "a und b gesucht aus Punkt und waagerechter Tangente, in etwa jeder dritten Aufgabe ein Sattelpunkt"
              },
              "typeHint": "Zahlenlücken, Tabelle mit Lücken, Auswahl (Art des Punktes, Begründung mit Rückmeldung je Option)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-aussagen",
              "title": "Was verraten die Faktoren?",
              "description": "Aussagen über Nullstellen und Extrempunkte eines Produkts aus Linearfaktoren prüfen (Mehrfachauswahl mit Rückmeldung je Aussage, Aussagen und Stellen wechseln von Aufgabe zu Aufgabe), dann den Extrempunkt zwischen den Nullstellen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = ±x²(x − s), vier Aussagen",
                "2": "doppelte (selten dreifache) Nullstelle an beliebiger Stelle, fünf Aussagen, auch y-Wert des Extrempunkts",
                "3": "meist dreifache Nullstelle (Sattelpunkt) mit vierter Potenz"
              },
              "typeHint": "Mehrfachauswahl, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-k11-wendestelle",
              "title": "Wendestelle aus f′ finden",
              "description": "Aus Tabelle oder Graph der Ableitung die Wendestellen von f als Stellen der größten oder kleinsten Steigung finden und deuten.",
              "coverage": "new",
              "levels": {
                "1": "f′ nur als Wertetabelle (Parabel), eine Wendestelle, größte oder kleinste Steigung",
                "2": "Wertetabelle einer Kurve dritten Grades, zwei Wendestellen, Stelle mit der größeren Steigung",
                "3": "Graph von f′, zwei Wendestellen, Warum-Auswahl, Krümmung zwischen den Wendestellen"
              },
              "typeHint": "Tabelle oder Koordinatensystem mit f′ (Anzeige), Zahlenlücken (bei zwei Wendestellen mit Bedingung, verschieden), Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-extremwert-werkstatt",
              "title": "Spiel: Extremwert-Werkstatt",
              "description": "Gehege an Wänden, Fenster und Laufbahn, Rechteck unter einer Parabel: Zielfunktion aus vier Karten wählen, Extremstelle aus A′(x) = 0 berechnen und eintippen, in der schwersten Stufe die größte Fläche mit Randbedingung angeben (Rand oder Innenpunkt). Danach zeigt die App Graph und Ableitung; ein Regler dient nur der Anschauung.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Zielfunktion wählen, Extremstelle berechnen, Randwert beachten), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        },
        {
          "id": "k11-streifzug-stetigkeit-und-differenzierbarkeit",
          "number": "",
          "title": "Streifzug: Stetigkeit und Differenzierbarkeit",
          "blocks": [
            {
              "id": "stetigkeit-graph-erkennen",
              "title": "Sprung, Lücke, Knick oder glatt: Stellen am Graphen klassifizieren",
              "description": "Auffälligkeiten an markierten Stellen benennen (stetig, differenzierbar).",
              "coverage": "new",
              "levels": {
                "1": "Graph mit einer Sprungstelle",
                "2": "Sprung, Lücke und stetige Stelle in einem Bild",
                "3": "Knick (stetig, aber nicht differenzierbar), Betragsfunktion, Umkehrung „stetig ⇒ differenzierbar“ widerlegen"
              },
              "typeHint": "Funktionsgraph (Anzeige mit offenen/gefüllten Punkten) mit Auswahl je markierter Stelle, Aussagen wahr/falsch",
              "digital": "gut"
            },
            {
              "id": "stetigkeit-grenzwerte-ablesen",
              "title": "Links- und rechtsseitigen Grenzwert ablesen und vergleichen",
              "description": "Werte an einer Stelle aus Graph bzw. Wertetabelle bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Graph abschnittsweise linear, Gitterpunkte",
                "2": "Wertetabelle mit h → 0, Werte nähern sich",
                "3": "Funktion mit Lücke, Funktionswert weicht ab"
              },
              "typeHint": "Zahlfelder (linksseitig, rechtsseitig, Funktionswert), Auswahl (stetig ja/nein)",
              "digital": "gut"
            },
            {
              "id": "stetigkeit-abschnittsweise",
              "title": "Abschnittsweise definierte Funktion auf Stetigkeit prüfen und Parameter bestimmen",
              "description": "Werte beider Teile an der Nahtstelle vergleichen, Parameter aus der Stetigkeitsbedingung.",
              "coverage": "new",
              "levels": {
                "1": "zwei lineare Stücke, Nahtstelle im Kopf (3 Schritte)",
                "2": "lineares und quadratisches Stück (3 Schritte)",
                "3": "Parameter so bestimmen, dass die Funktion stetig ist (3 Schritte)"
              },
              "typeHint": "Kette (Zahlfelder linker/rechter Wert, Auswahl, Zahlfeld Parameter)",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "diffbar-abschnitt-pruefen",
              "title": "Differenzierbarkeit abschnittsweiser Funktionen rechnerisch prüfen",
              "description": "f′ links und rechts an der Nahtstelle vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Parabelstück an Gerade, Steigung gleich (4 Schritte)",
                "2": "zwei Parabelstücke mit Knick (4 Schritte)",
                "3": "Parameter so bestimmen, dass stetig und differenzierbar (4 Schritte)"
              },
              "typeHint": "Kette (Stetigkeit, f′ links, f′ rechts, Vergleich; Zahlfelder, Auswahl)",
              "digital": "gut (ohne TR)"
            }
          ],
          "optional": true
        }
      ]
    }
  ]
};
