// AUTOMATISCH ERZEUGT aus docs/KATALOG-KLASSE-12.md – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.
// Nur Struktur, Titel und eigene Kurzbeschreibungen.
import type { Book } from "./types";

export const klasse12: Book = {
  "id": "klasse-12",
  "title": "Mathematik Jahrgang 12/13",
  "grade": 12,
  "chapters": [
    {
      "id": "k12-kapitel-1",
      "number": "1",
      "title": "Lineare Gleichungssysteme",
      "sections": [
        {
          "id": "k12-1-1-das-gauss-verfahren",
          "number": "1.1",
          "title": "Das Gauß-Verfahren",
          "blocks": [
            {
              "id": "gauss-stufenform-erkennen",
              "title": "Die Stufenform erkennen",
              "description": "Entscheiden, welche Systeme in Stufenform vorliegen (jede Zeile beginnt eine Variable später, unten steht nur noch die letzte Variable) und woran man das sieht.",
              "coverage": "new",
              "levels": {
                "1": "zwei Systeme, eines in Stufenform, eines mit x in der zweiten Zeile",
                "2": "fehlende Variablen (nicht hingeschrieben), nur zwei Gleichungen",
                "3": "dritte Zeile enthält noch y, vier Variablen, eine Variable fehlt in der ersten Zeile"
              },
              "typeHint": "Mehrfachauswahl unter zwei bis vier Systemen (Formel-Baustein, Bezeichner A–D), zweiter Schritt Begründung als Auswahl",
              "digital": "gut"
            },
            {
              "id": "gauss-stufenform-loesen",
              "title": "Ein LGS in Stufenform von unten nach oben lösen",
              "description": "Aus der letzten Zeile die letzte Variable bestimmen, zurück einsetzen, die übrigen Variablen der Reihe nach berechnen.",
              "coverage": "new",
              "levels": {
                "1": "drei Zeilen, alle Koeffizienten vorhanden, kleine ganzzahlige Lösungen",
                "2": "fehlende Variablen in der Zeile, negative Lösung, eine Lösung ½",
                "3": "vier Variablen x₁ bis x₄, Faktor vor der letzten Variablen"
              },
              "typeHint": "mehrschrittig: Zahlfelder z, y, x in fester Reihenfolge (jeder Schritt geprüft)",
              "digital": "gut"
            },
            {
              "id": "gauss-umformung-erlaubt",
              "title": "Erlaubte Umformungen erkennen",
              "description": "Zu angegebenen Umformungen entscheiden, ob sie die Lösungsmenge erhalten (Zeilen tauschen, mit c ≠ 0 multiplizieren, Gleichung durch Summe/Differenz mit einer anderen ersetzen) oder nicht (mit 0 multiplizieren, nur eine Seite verändern, Gleichung verlieren).",
              "coverage": "new",
              "levels": {
                "1": "vier Umformungen, Gegenbeispiel Multiplikation mit 0",
                "2": "nur eine Seite multipliziert, Gleichung durch sich selbst minus sich selbst ersetzt",
                "3": "Gleichung durch „a · (eigene) + b · (andere)“ ersetzt, erlaubt genau für a ≠ 0"
              },
              "typeHint": "Mehrfachauswahl „erlaubt“ unter vier bis fünf Umformungen, zweiter Schritt Begründung als Auswahl",
              "digital": "gut"
            },
            {
              "id": "gauss-eliminationsschritt",
              "title": "Einen Eliminationsschritt ausführen",
              "description": "Mit welchem Vielfachen wird eine Gleichung verändert, damit eine Variable wegfällt (Operation und Faktor), und wie lautet die neue Gleichung.",
              "coverage": "new",
              "levels": {
                "1": "II − 2·I, gleiche Vorzeichen, positive Koeffizienten",
                "2": "III + 3·I, Vorzeichenwechsel, negative Koeffizienten",
                "3": "2·II − 3·I (beide Zeilen werden vervielfacht), kleinste Faktoren"
              },
              "typeHint": "mehrschrittig: Auswahl der Operation (+/−) und Zahlfeld für den Faktor, dann LGS-Kette mit Lücken für die Koeffizienten der neuen Zeile",
              "digital": "gut"
            },
            {
              "id": "gauss-geschickt",
              "title": "Geschickt eliminieren: Zeilen ordnen und die Reihenfolge wählen",
              "description": "Eine Zeile mit der gewünschten Variablen nach oben tauschen, Zeilen mit Koeffizient 1 oder 0 bevorzugen, die günstigste Variable zum Eliminieren wählen.",
              "coverage": "new",
              "levels": {
                "1": "I ohne x, II mit x (Zeilen tauschen)",
                "2": "Zeile mit Koeffizient 1 oder −1 wählen",
                "3": "eine Variable kommt nur in zwei der drei Gleichungen vor, zuerst diese eliminieren"
              },
              "typeHint": "Auswahl der Zeile bzw. der Variablen, Zahlfeld „Anzahl der nötigen Eliminationsschritte“",
              "digital": "gut"
            },
            {
              "id": "gauss-lgs-von-hand",
              "title": "Ein 3×3-System mit dem Gauß-Verfahren von Hand lösen",
              "description": "Die ganze Kette: x aus II und III eliminieren, y aus III eliminieren, Stufenform, Lösung von unten nach oben.",
              "coverage": "new",
              "levels": {
                "1": "III enthält schon kein x, ganzzahlige kleine Lösung",
                "2": "zwei Eliminationsschritte, negative Lösungswerte",
                "3": "beide Zeilen werden vervielfacht, eine Lösung ½ (hilfsmittelfrei machbar)"
              },
              "typeHint": "mehrschrittig: Faktor-/Koeffizienten-Felder je Eliminationsschritt, Zahlfelder der letzten Zeile, Zahlfelder z, y, x; Tipp und Fehlerhinweise je Schritt",
              "digital": "gut"
            },
            {
              "id": "gauss-probe",
              "title": "Die Probe in allen Gleichungen",
              "description": "Die berechneten Werte in alle drei Ausgangsgleichungen einsetzen und die Gleichheit prüfen; eine falsche Lösung an der Probe erkennen und die verletzte Gleichung benennen.",
              "coverage": "new",
              "levels": {
                "1": "Lösung stimmt in allen drei",
                "2": "falsches Tripel erfüllt nur eine oder zwei der drei Gleichungen, die erfüllten benennen",
                "3": "Vorzeichenfehler in einer Lösungszahl, nach dem Korrigieren erneut prüfen"
              },
              "typeHint": "Zahlfelder für die linken Seiten nach dem Einsetzen, Auswahl der erfüllten Gleichungen",
              "digital": "gut"
            },
            {
              "id": "gauss-fehlersuche",
              "title": "Umformungsfehler finden und korrigieren",
              "description": "Eine vorgerechnete Umformung durchsehen, die fehlerhafte Zeile benennen und den richtigen Koeffizienten angeben.",
              "coverage": "new",
              "levels": {
                "1": "Vorzeichenfehler beim Subtrahieren eines negativen Gliedes",
                "2": "rechte Seite beim Multiplizieren nicht mitvervielfacht",
                "3": "Operation „II − I“ angegeben, aber II + I gerechnet; zwei Zeilen wirken falsch, nur eine ist der erste Fehler"
              },
              "typeHint": "Fehlersuche: Auswahl der fehlerhaften Zeile (Formel-Baustein mit Zeilen), Zahlfeld für den richtigen Koeffizienten",
              "digital": "gut"
            },
            {
              "id": "gauss-matrix-schreibweise",
              "title": "LGS und Zahlenschema (Matrix) ineinander übersetzen",
              "description": "Aus einem LGS das Schema aus Koeffizienten und rechter Seite ablesen, aus dem Schema das LGS aufschreiben (fehlende Variablen = 0), ein Ergebnisschema eines Rechners lesen.",
              "coverage": "new",
              "levels": {
                "1": "3×3 LGS → Schema, alle Variablen vorhanden",
                "2": "Schema → LGS, fehlende Variablen, vier Variablen",
                "3": "Schema nach dem Umformen (Einheitsform oder mit Zeile 0 0 0 | c) lesen: Lösung bzw. Anzahl der Lösungen"
              },
              "typeHint": "Zahlfelder im Schema (senkrechter Strich vor der rechten Seite, feste Feldzahl), LGS aus Schema als Term-/Gleichungsfelder, Auswahl „eindeutig / keine / unendlich viele“",
              "digital": "gut (Schema als Formel-Baustein, keine Rechneranzeige)"
            },
            {
              "id": "gauss-werkzeug-loesen",
              "title": "Ein LGS mit dem digitalen Werkzeug lösen und das Ergebnis eintragen",
              "description": "Koeffizienten in den eigenen Rechner bzw. GeoGebra übertragen, Lösung berechnen, eintragen und mit der Probe in einer Gleichung prüfen.",
              "coverage": "new",
              "levels": {
                "1": "3×3 mit ganzzahliger Lösung, mittelgroße Koeffizienten",
                "2": "3×3 mit Dezimalkoeffizienten, Lösung auf zwei Stellen gerundet",
                "3": "4×4 (Preise, Mengen), Lösung gerundet, Probe"
              },
              "typeHint": "Zahlfelder mit Rundungsvorgabe, danach Probe als Zahlfeld",
              "digital": "eingeschränkt (Rechnen am eigenen Gerät, Ergebnis wird eingetragen)"
            },
            {
              "id": "gauss-sachaufgabe-aufstellen",
              "title": "Ein Sachproblem mit drei Unbekannten als LGS aufstellen und lösen",
              "description": "Unbekannte festlegen, drei Gleichungen aus dem Text bilden, lösen, Ergebnis im Kontext mit Einheit angeben (Preise, Mengen, Alter, Zutaten).",
              "coverage": "new",
              "levels": {
                "1": "zwei Gleichungen gegeben, dritte aufstellen, dann lösen",
                "2": "alle drei Gleichungen selbst, Lösung per Gauß von Hand",
                "3": "Text mit Verhältnis („doppelt so viele wie …“) und Summe, Umformen nötig"
              },
              "typeHint": "mehrschrittig: Auswahl der Variablenbedeutung, Gleichungs-Felder (I bis III), Zahlfelder, Antwort mit Einheit",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-1-2-loesbarkeit-linearer-gleichungssysteme",
          "number": "1.2",
          "title": "Lösbarkeit linearer Gleichungssysteme",
          "blocks": [
            {
              "id": "loesbar-fall-erkennen",
              "title": "Aus der Stufenform die Anzahl der Lösungen erkennen",
              "description": "Die letzte Zeile entscheidet: 0 = c mit c ≠ 0 (keine Lösung), 0 = 0 (unendlich viele), sonst genau eine; bei keiner Lösung die Widerspruchszeile benennen.",
              "coverage": "new",
              "levels": {
                "1": "Stufenform mit „2z = 6“, „0 = 0“ bzw. „0 = 3“ als letzte Zeile",
                "2": "„0z = 5“ statt „0 = 5“ geschrieben, Zeile 0 = 0 zusätzlich vorhanden",
                "3": "vier Zeilen, „0 = 0“ und „0 = 5“ zugleich (Widerspruch gewinnt)"
              },
              "typeHint": "Auswahl der drei Fälle, zweiter Schritt Auswahl der entscheidenden Zeile",
              "digital": "gut"
            },
            {
              "id": "loesbar-fall-bestimmen",
              "title": "Den Fall durch Umformen bestimmen",
              "description": "Ein LGS mit dem Gauß-Verfahren umformen, bis Widerspruch oder Nullzeile sichtbar wird, und die Anzahl der Lösungen angeben; auch bei vier Gleichungen und drei Variablen (überbestimmt).",
              "coverage": "new",
              "levels": {
                "1": "III = I + II macht 0 = 0",
                "2": "gleiche linke Seite, andere rechte Seite ergibt 0 = 2",
                "3": "vier Gleichungen, drei Variablen: die vierte erfüllt die Lösung der ersten drei oder nicht"
              },
              "typeHint": "mehrschrittig: Zahlfelder der umgeformten Zeilen, Auswahl des Falls; bei überbestimmt: Zahlfelder der ersten drei Gleichungen, Einsetzen in die vierte",
              "digital": "gut"
            },
            {
              "id": "loesbar-parameter-loesung",
              "title": "Bei unendlich vielen Lösungen einen Parameter einführen und die Lösungsmenge angeben",
              "description": "Die freie Variable gleich t setzen, die übrigen Variablen in Abhängigkeit von t bestimmen, Lösungsmenge als Tripel aufschreiben; auch bei zwei Gleichungen und drei Variablen.",
              "coverage": "new",
              "levels": {
                "1": "Stufenform mit zwei Zeilen, z = t, kleine ganze Zahlen",
                "2": "zwei Gleichungen, drei Variablen, eine Elimination nötig",
                "3": "drei Gleichungen, die auf eine Nullzeile führen, die freie Variable ist x (Parameter „x = t“ vorgegeben), Brüche in der Lösungsmenge"
              },
              "typeHint": "mehrschrittig: Term-Felder (Variable t, Parameterwahl vorgegeben), Lösungsmenge als Formel mit drei Term-Feldern",
              "digital": "gut"
            },
            {
              "id": "loesbar-loesung-pruefen",
              "title": "Prüfen, ob ein Tripel zur Lösungsmenge gehört",
              "description": "Zu einer Lösungsmenge mit Parameter t entscheiden, ob ein Tripel dazugehört (t aus einer Komponente bestimmen, die anderen prüfen), und eine konkrete Lösung zu einem t angeben.",
              "coverage": "new",
              "levels": {
                "1": "konkrete Lösung zu t = 2 ausrechnen",
                "2": "Tripel gegeben, t aus der ersten Komponente ablesen und die übrigen prüfen",
                "3": "t steckt in der zweiten Komponente (y = 3 − 2t), t ist ein Bruch"
              },
              "typeHint": "Zahlfelder für t, Auswahl „gehört dazu / nicht“, Zahlfelder für eine konkrete Lösung",
              "digital": "gut"
            },
            {
              "id": "loesbar-lgs-konstruieren",
              "title": "Ein LGS mit vorgegebener Lösungsmenge ergänzen",
              "description": "Fehlende Zahlen so wählen, dass ein System genau eine, keine oder unendlich viele Lösungen hat.",
              "coverage": "new",
              "levels": {
                "1": "rechte Seiten so ergänzen, dass (1 | 2 | 3) Lösung ist",
                "2": "dritte Zeile als „2·I − II“ bilden, Anzahl der Lösungen bestimmen",
                "3": "rechte Seite c so, dass das System lösbar ist, oder Koeffizient a so, dass es unendlich viele Lösungen hat"
              },
              "typeHint": "Zahlfelder für fehlende rechte Seiten bzw. einen Koeffizienten (eindeutig bestimmt), dann Auswahl der Anzahl der Lösungen",
              "digital": "gut"
            },
            {
              "id": "loesbar-sachkontext-unterbestimmt",
              "title": "Unterbestimmte Sachaufgaben: alle Lösungen und die sinnvollen unter ihnen",
              "description": "Drei Größen mit nur zwei Angaben (Geldscheine, Münzen, Stückzahlen): Lösungsmenge mit Parameter bestimmen und die natürlichen, sinnvollen Lösungen benennen.",
              "coverage": "new",
              "levels": {
                "1": "Parameter vorgegeben, Tabelle für t = 0 bis 2 füllen",
                "2": "Einschränkung t ∈ ℕ und Nichtnegativität begründen",
                "3": "Anzahl der sinnvollen Lösungen bestimmen"
              },
              "typeHint": "mehrschrittig: Gleichungs-Felder, Term-Felder mit t, Tabelle mit Zahlfeldern für t = 0, 1, 2, Zahlfeld „Anzahl der sinnvollen Lösungen“",
              "digital": "gut"
            },
            {
              "id": "loesbar-zwei-parameter",
              "title": "Eine einzige Gleichung mit drei Variablen: zwei Parameter",
              "description": "Bei zwei freien Variablen zwei Parameter einführen und die Lösungsmenge als Tripel mit s und t angeben.",
              "coverage": "new",
              "levels": {
                "1": "Koeffizient 1 bei x: y = s, z = t",
                "2": "Koeffizient ungleich 1 bei x, Brüche",
                "3": "drei Gleichungen, die alle dieselbe Ebene beschreiben (zwei Nullzeilen), Anzahl der Parameter erkennen"
              },
              "typeHint": "Term-Felder für die Komponenten mit s und t (Parameterwahl vorgegeben), Auswahl „wie viele Parameter?“",
              "digital": "gut"
            },
            {
              "id": "loesbar-parameter-faelle",
              "title": "Fallunterscheidung bei einem LGS mit Parameter",
              "description": "Für welche Werte eines Parameters r hat das System keine, genau eine oder unendlich viele Lösungen; allgemeine Lösung in Abhängigkeit von r.",
              "coverage": "new",
              "levels": {
                "1": "Nullzeile entsteht nur bei einem einzigen Wert von r (Koeffizient r − 2)",
                "2": "Rechte Seite so, dass derselbe Wert r = 2 jetzt keine Lösung gibt, sonst genau eine",
                "3": "allgemeine Lösung x, y, z in Abhängigkeit von r"
              },
              "typeHint": "mehrschrittig: Zahlfelder (Stufenform mit r), Auswahl des Falls je r, Term-Feld für die allgemeine Lösung (Variable r)",
              "digital": "gut",
              "level": "eA"
            }
          ]
        },
        {
          "id": "k12-1-3-bestimmen-ganzrationaler-funktionen",
          "number": "1.3",
          "title": "Bestimmen ganzrationaler Funktionen",
          "blocks": [
            {
              "id": "steckbrief-ansatz-ableitungen",
              "title": "Ansatz und Ableitungen mit Koeffizienten aufschreiben",
              "description": "Den Ansatz (bei Symmetrie verkürzt) wählen und seine Ableitungen f′ und f″ mit den Koeffizienten als Buchstaben angeben.",
              "coverage": "new",
              "levels": {
                "1": "Grad 3: f′ und f″",
                "2": "achsensymmetrischer Ansatz Grad 4 (Auswahl), f′ und f″",
                "3": "punktsymmetrischer Ansatz Grad 5, nur die vorkommenden Koeffizienten"
              },
              "typeHint": "Term-Felder mit den Buchstaben a, b, c und x (höchstens vier Tasten), Auswahl des Ansatzes bei Symmetrie",
              "digital": "gut (keine Zahlfeld-Krücke nötig)"
            },
            {
              "id": "steckbrief-bedingung-uebersetzen",
              "title": "Eigenschaften des Graphen in Bedingungen an f, f′, f″ übersetzen und zählen",
              "description": "Bedingungen zu „Punkt P(a | b)“, „Extrempunkt“, „Wendepunkt“, „Sattelpunkt“, „Steigung m an der Stelle a“, „Normale“ auswählen und die Zahl der Gleichungen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Hochpunkt H(2 | 5): f(2) = 5 und f′(2) = 0",
                "2": "Punktsymmetrie verkleinert die Zahl der Koeffizienten, reichen die Angaben?",
                "3": "Sattelpunkt, Steigung −2 an der Stelle 1, Normale mit Steigung ½ in P"
              },
              "typeHint": "Mehrfachauswahl Bedingungen (Text), zweiter Schritt Zahlfeld „Anzahl der Gleichungen“ bzw. „Koeffizienten im Ansatz“",
              "digital": "gut"
            },
            {
              "id": "steckbrief-gleichung-aufstellen",
              "title": "Aus einer Bedingung die Gleichung für die Koeffizienten bilden",
              "description": "Die Stelle in f, f′ bzw. f″ einsetzen und die Gleichung in a, b, c, d aufschreiben.",
              "coverage": "new",
              "levels": {
                "1": "f(2) = 5 bei Grad 3",
                "2": "f′(−1) = 0 bei Grad 3 (negative Stelle)",
                "3": "f″(½) = 0 bei Grad 3, oder f″ bei achsensymmetrischem Grad 4"
              },
              "typeHint": "Gleichungs-Feld (Gleichung in a, b, c, d; jede gleichwertige Form akzeptiert)",
              "digital": "gut"
            },
            {
              "id": "steckbrief-extrempunkt",
              "title": "Funktion mit vorgegebenem Extrempunkt bestimmen",
              "description": "Bedingungen an f und f′ aufstellen, das System lösen (von Hand oder am Rechner), Term angeben.",
              "coverage": "new",
              "levels": {
                "1": "Grad 3 punktsymmetrisch (zwei Gleichungen), Hochpunkt",
                "2": "Grad 3 mit Tiefpunkt, Punkt und Punkt auf der y-Achse (3×3 von Hand)",
                "3": "Grad 3 ohne Symmetrie, Tiefpunkt, y-Achsenabschnitt und Punkt, Koeffizient ½ (4×4 am Rechner)"
              },
              "typeHint": "mehrschrittig: Gleichungs-Felder (Bedingung I bis III/IV), Zahlfelder der Koeffizienten, Term-Feld",
              "digital": "gut (4×4 am eigenen Rechner bei schwer)"
            },
            {
              "id": "steckbrief-wendepunkt",
              "title": "Funktion mit vorgegebenem Wendepunkt bestimmen",
              "description": "Bedingungen f(xₛ) = y und f″(xₛ) = 0 nutzen, dazu Extremstelle oder weitere Punkte; Term angeben.",
              "coverage": "new",
              "levels": {
                "1": "Grad 3 punktsymmetrisch, Wendepunkt im Ursprung, Steigung und Punkt",
                "2": "Wendepunkt auf der y-Achse und Hochpunkt",
                "3": "Wendepunkt W(1 | 0), Extremstelle bei x = −1 und y-Achsenabschnitt"
              },
              "typeHint": "mehrschrittig wie oben, Term-Feld",
              "digital": "gut"
            },
            {
              "id": "steckbrief-probe-art",
              "title": "Die Art des Extrempunkts in der Probe prüfen",
              "description": "Nach dem Lösen mit f″ (oder dem Vorzeichen von f′) nachweisen, ob an der Stelle ein Hochpunkt, Tiefpunkt oder Sattelpunkt vorliegt; f′(x₀) = 0 allein genügt nicht.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = −x³ + 3x + 2 an x = 1",
                "2": "f″(x₀) = 0, Sattelpunkt über f′ links und rechts",
                "3": "Funktion mit Extremstelle bei x = −2, gefordert „Hochpunkt“, tatsächlich Tiefpunkt"
              },
              "typeHint": "mehrschrittig: Term-Feld f″, Zahlfeld f″(x₀), bei 0 Zahlfelder für f′ links und rechts, Auswahl Hochpunkt / Tiefpunkt / Sattelpunkt",
              "digital": "gut"
            },
            {
              "id": "steckbrief-existenz",
              "title": "Prüfen, ob es die gesuchte Funktion gibt",
              "description": "Das System lösen, die Probe durchführen und entscheiden, ob es keine, genau eine oder unendlich viele Funktionen gibt (Widerspruch, falsche Art, zu wenige Bedingungen mit Parameter).",
              "coverage": "new",
              "levels": {
                "1": "genau eine Funktion, Probe bestätigt",
                "2": "Lösung erfüllt die Art „Tiefpunkt“ nicht, Funktion existiert nicht",
                "3": "zu wenige Bedingungen (Grad 2, zwei Punkte), Koeffizienten in Abhängigkeit von a, Beispiel mit a = −1"
              },
              "typeHint": "mehrschrittig: Zahlfelder, Auswahl „existiert / existiert nicht / unendlich viele“, Term-Felder für den Parameter",
              "digital": "gut"
            },
            {
              "id": "steckbrief-graph-ablesen",
              "title": "Bedingungen aus dem Graphen ablesen und die Funktion bestimmen",
              "description": "Aus einem Funktionsgraphen Extrempunkt, Wendepunkt und Achsenschnittpunkt entnehmen, Bedingungen aufstellen, Term bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Graph dritten Grades, punktsymmetrisch, Extrempunkte ablesen",
                "2": "Hochpunkt und Punkt auf der y-Achse, Wendepunkt erkennbar",
                "3": "Graph vierten Grades, achsensymmetrisch, zwei Tiefpunkte"
              },
              "typeHint": "Graph mit Gitterpunkten, Zahlfelder für abgelesene Punkte, Gleichungs-Felder, Term-Feld",
              "digital": "gut"
            },
            {
              "id": "steckbrief-parameter-anpassen",
              "title": "Durch Variation eines Parameters eine Eigenschaft erreichen",
              "description": "In einer gegebenen Funktion mit einem offenen Koeffizienten den Parameter so wählen, dass eine Eigenschaft gilt (Punkt, Steigung, Wendestelle).",
              "coverage": "new",
              "levels": {
                "1": "Graph geht durch einen Punkt",
                "2": "Steigung an einer Stelle vorgegeben",
                "3": "Wendestelle an vorgegebener Stelle (f″(x₀) = 0)"
              },
              "typeHint": "Zahlfeld für den Parameter, Term-Feld für die angepasste Funktion",
              "digital": "gut"
            },
            {
              "id": "steckbrief-system-deuten",
              "title": "Ein Gleichungssystem als Steckbrief deuten",
              "description": "Zu einem System in Matrixschreibweise die Bedingungen an den Graphen zuordnen und den Grad ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Zeile „1 1 1 1 | 5“ ist f(1) = 5",
                "2": "Zeile „3 2 1 0 | 0“ ist f′(1) = 0",
                "3": "Zeilen „12 −4 1 0 | 0“ und „−6 2 0 0 | 0“ (Extrempunkt und Wendepunkt)"
              },
              "typeHint": "Zuordnen Zeile ↔ Bedingung (Kärtchen), Auswahl des Grades aus der Spaltenzahl",
              "digital": "gut"
            },
            {
              "id": "steckbrief-sachkontext",
              "title": "Modellierung: Funktion aus einem Sachkontext bestimmen",
              "description": "Aus Angaben wie Abwurfhöhe, Scheitelhöhe, Weite (Wurf, Fontäne, Bogen) Bedingungen formulieren, System lösen und mit der Funktion eine Frage beantworten.",
              "coverage": "new",
              "levels": {
                "1": "Parabel mit Scheitelpunkt und Abwurfhöhe als y-Achsenabschnitt",
                "2": "Scheitelhöhe und Weite gegeben, Koordinatensystem wählen",
                "3": "Fontäne oder Brücke aus Scheitel, Nullstelle und Breite, Frage nach der Höhe an einer Stelle"
              },
              "typeHint": "mehrschrittig: Auswahl des Koordinatensystems, Gleichungs-Felder, Zahlfelder, Antwort mit Einheit",
              "digital": "gut"
            },
            {
              "id": "steckbrief-wendetangente",
              "title": "Wendetangente und Symmetrie: Funktionen vierten Grades bestimmen",
              "description": "Aus Wendestelle, Steigung der Wendetangente (auch als Geradengleichung) und Symmetrie die Bedingungen an f, f′, f″ gewinnen und den Term ax⁴ + bx² + c bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Wendepunkt W(1 | 0) und y-Achsenabschnitt, Ansatz achsensymmetrisch",
                "2": "Wendetangente als Gerade y = −8x + 8 gegeben, Punkt und Steigung ablesen",
                "3": "Wendetangenten stehen senkrecht aufeinander, Steigung am rechten Wendepunkt fällt"
              },
              "typeHint": "mehrschrittig: Zahlfelder für xₛ, yₛ, m (aus Text oder Gerade), Gleichungs-Felder, Term-Feld (Brüche als Term)",
              "digital": "gut",
              "level": "eA"
            },
            {
              "id": "steckbrief-grad4-allgemein",
              "title": "Funktionen vierten Grades ohne Symmetrie bestimmen",
              "description": "Fünf Bedingungen (Punkte, Extremstelle, Wendepunkt, Steigung) ergeben ein 5×5-System; Lösung am eigenen Rechner, Term angeben, Probe.",
              "coverage": "new",
              "levels": {
                "1": "drei Bedingungen sind Angaben am y-Achsenabschnitt (viele Nullen)",
                "2": "Extrempunkt, Wendepunkt, Punkt und y-Achsenabschnitt",
                "3": "Tiefpunkt, Wendepunkt mit Wendetangente, Dezimallösung"
              },
              "typeHint": "mehrschrittig: Gleichungs-Felder (fünf Zeilen), Zahlfelder der Koeffizienten (am Rechner gelöst), Probe durch Einsetzen",
              "digital": "eingeschränkt (Lösen am eigenen Rechner/GeoGebra, Ergebnis eintragen)",
              "level": "eA"
            },
            {
              "id": "steckbrief-sachkontext-umformung",
              "title": "Modellierung mit Umformung der Sachangaben in Bedingungen",
              "description": "Angaben aus dem Sachtext (Gefälle in Prozent, Meter und Kilometer, „ohne Knick“, „größte Steigung“) in Bedingungen an f, f′, f″ umformen, Koordinatensystem geschickt wählen, Term bestimmen und die Lösung im Kontext prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Steigung 5 % an einer Stelle vorgegeben (0,05)",
                "2": "Tal und Pass als waagerechte Tangenten (Höhe in m, Entfernung in km)",
                "3": "größte Steigung am Wendepunkt in Prozent"
              },
              "typeHint": "mehrschrittig: Zahlfelder für Umrechnungen (Prozent → Steigung, m/km), Auswahl des Koordinatensystems, Gleichungs-Felder, Term-Feld, Kontrollfrage mit Einheit",
              "digital": "gut",
              "level": "eA"
            }
          ]
        },
        {
          "id": "k12-streifzug-mischungsrechnung",
          "number": "",
          "title": "Streifzug: Mischungsrechnung",
          "blocks": [
            {
              "id": "gemisch-lgs-aufstellen",
              "title": "Mischungsaufgabe als LGS aufstellen und lösen",
              "description": "Masse der Mischung und Masse des gelösten Stoffs (bzw. Gesamtpreis) als zwei Gleichungen für zwei Sorten formulieren, lösen, deuten.",
              "coverage": "new",
              "levels": {
                "1": "zwei Lösungen mit 10 % und 50 %, Mischung 30 %, Gesamtmasse 100 g",
                "2": "Verdünnen mit Wasser (0 %)",
                "3": "Gesamtmasse unbekannt, Verhältnis gesucht; Kaffee-/Teemischung mit Preisen je kg"
              },
              "typeHint": "mehrschrittig: Auswahl der Variablenbedeutung, Gleichungs-Felder (Masse, Stoffmasse bzw. Preis), Zahlfelder mit Einheit",
              "digital": "gut"
            },
            {
              "id": "gemisch-mischungskreuz",
              "title": "Mit dem Mischungskreuz die Anteile bestimmen",
              "description": "Die Anteile der beiden Sorten als Differenzen der Prozentwerte ablesen und kürzen.",
              "coverage": "new",
              "levels": {
                "1": "20 % und 60 % zu 50 %",
                "2": "Verdünnen, Zielwert zwischen Wasser und konzentrierter Lösung",
                "3": "Anteile nicht ganzzahlig, gekürztes Verhältnis gefragt"
              },
              "typeHint": "Mischungskreuz als Formel mit Zahlfeldern, Verhältnis als gekürztes Zahlenpaar",
              "digital": "gut"
            },
            {
              "id": "gemisch-drei-sorten",
              "title": "Mischungen aus drei Sorten",
              "description": "Drei Sorten mit vorgegebener Gesamtmenge, Gesamtpreis und einem weiteren Merkmal (Fettanteil, Säuregehalt) ergeben ein 3×3-System; lösen und deuten.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtmenge und Preis, eine Sorte vorgegeben (2×2)",
                "2": "Gesamtmenge, Preis, Anteil einer Sorte",
                "3": "drei Bedingungen, Dezimallösung, Kontrollfrage"
              },
              "typeHint": "mehrschrittig: Gleichungs-Felder I bis III, Zahlfelder (Rechner), Antwort mit Einheit",
              "digital": "eingeschränkt (Lösen am eigenen Rechner bei schwer)"
            }
          ]
        },
        {
          "id": "k12-1-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-gauss-werkstatt",
              "title": "Spiel: Gauß-Werkstatt",
              "description": "Ein Gleichungssystem steht als Zahlenschema da. Wähle Zeilenoperationen und bringe es in möglichst wenigen Zügen in Stufenform. Danach liest du die Lösungsmenge ab.",
              "coverage": "new",
              "levels": {
                "1": "3×3 eindeutig lösbar, kleine Zahlen, Lösung x, y, z eintragen",
                "2": "auch unlösbare und unterbestimmte Systeme, Lösungsmenge benennen",
                "3": "Zeilentausch nötig, knappes Zugziel, Lösbarkeit und Lösung"
              },
              "typeHint": "Spiel (Zahlenschema mit Zeilenwahl, Faktoren und Rückgängig, danach Zahlfelder oder Auswahl der Lösungsmenge), allein am Tablet",
              "digital": "gut (gewertet werden Stufenform im Zugziel und Lösungsmenge, die App rechnet die Zeilen)",
              "entwurf": true
            },
            {
              "id": "knobel-qlgs-dritte",
              "title": "Die dritte Gleichung entscheidet",
              "description": "Ein Gleichungssystem mit einer Lücke in der letzten Gleichung: Setze so ein, dass es genau eine, keine oder unendlich viele Lösungen gibt, und entdecke, was die rechte Seite entscheidet.",
              "coverage": "new",
              "levels": {
                "1": "zwei Gleichungen mit x und y (zwei Geraden), Lösungspaare bei unendlich vielen Lösungen",
                "2": "drei Gleichungen, III ist aus I und II zusammengesetzt",
                "3": "größere Faktoren, zwei verschiedene rechte Seiten ohne Lösung, danach eine Lösung bei frei gewähltem z"
              },
              "typeHint": "Zahlenlücke in der Formel mit Bedingung (jede passende Zahl zählt, bei „keine Lösung“ zwei verschiedene), Zahlfelder, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qlgs-parabel",
              "title": "Parabel mit versteckten Angaben",
              "description": "Aus wenigen sichtbaren Angaben (Nullstellen, Scheitelpunkt, Punkte gleicher Höhe) die Symmetrie nutzen, die Gleichung angeben und begründen, warum drei Angaben genügen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Nullstellen und y des Scheitelpunkts",
                "2": "eine Nullstelle und der Scheitelpunkt, die zweite folgt aus der Symmetrie",
                "3": "drei Punkte, zwei davon in gleicher Höhe"
              },
              "typeHint": "Zahlfeld für die Mitte bzw. die zweite Nullstelle, Termfeld (jede gleichwertige Form), Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qlgs-legierung",
              "title": "Mischung mit Haken",
              "description": "Zwei Sorten ergeben genau eine Mischung, mit einer dritten Sorte gibt es unendlich viele. Mengen bestimmen und zwei verschiedene Mischungen finden.",
              "coverage": "new",
              "levels": {
                "1": "zwei Sorten, Gesamtmenge und Kupferanteil",
                "2": "dritte Sorte mit fester Menge, danach zwei verschiedene Mengen der dritten Sorte",
                "3": "dazu die Menge, bei der eine Sorte wegfällt"
              },
              "typeHint": "Zahlfelder mit Einheit, Zahlenlücken mit Bedingung (Menge der dritten Sorte, zwei verschiedene)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qlgs-raetsel",
              "title": "Zahlenrätsel mit Schlüssel",
              "description": "Drei oder vier Zahlen aus Angaben wie „doppelt so groß“, „um 4 größer“ und der Summe bestimmen. Eine Zahl dient als Schlüssel, die anderen werden durch sie ausgedrückt.",
              "coverage": "new",
              "levels": {
                "1": "drei Zahlen, zwei Angaben zu einer Zahl plus Summe",
                "2": "Angaben aufeinander bezogen (Kette)",
                "3": "vier Zahlen, eine Zahl als Summe zweier anderer"
              },
              "typeHint": "Zahlfelder (Minus-Taste)",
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
      "id": "k12-kapitel-2",
      "number": "2",
      "title": "Verknüpfung von Funktionen und Wachstum",
      "sections": [
        {
          "id": "k12-2-1-die-natuerliche-exponentialfunktion-und-ihre-ableitung",
          "number": "2.1",
          "title": "Die natürliche Exponentialfunktion und ihre Ableitung",
          "blocks": [
            {
              "id": "efkt-ableitung-vermuten",
              "title": "Die Ableitung von a^x untersuchen und e finden",
              "description": "Aus einer Tabelle von f′(x)/f(x) für verschiedene Basen erkennen, dass das Verhältnis konstant ist, und die Basis wählen, für die es 1 ist.",
              "coverage": "new",
              "levels": {
                "1": "Verhältnis f′(x)/f(x) einer Basis in einer 4-Zeilen-Tabelle berechnen (2^x)",
                "2": "aus fünf Basen die mit f′(0) nahe 1 wählen",
                "3": "Aussagen über f′(0) und die Lage von e beurteilen"
              },
              "typeHint": "Tabelle mit Zahlfeldern (Verhältnis), Auswahl „konstant / nicht konstant“, Auswahl der Basis",
              "digital": "gut (Werte werden vorgegeben)"
            },
            {
              "id": "efkt-graph-eigenschaften",
              "title": "Eigenschaften und Graphen von e^x, c · e^x, e^x + c und e^(x+r)",
              "description": "Monotonie, Krümmung, Wertemenge, Asymptote, kein Extrem- und Wendepunkt (Begründung mit f′ = f = f″); Verschiebung, Streckung, Spiegelung; e^(x+a) als Verschiebung und als Streckung zugleich.",
              "coverage": "new",
              "levels": {
                "1": "Aussagen zu e^x (Wertemenge, Asymptote, Hochpunkt) mit Begründung",
                "2": "Graph zu e^x + c, −e^x, e^(x−2), 3e^x wählen, Asymptote",
                "3": "e^(x+a) = e^a · e^x: welche Streckung entspricht welcher Verschiebung"
              },
              "typeHint": "Mehrfachauswahl Aussagen, Graph zuordnen (coord.graphs), Zahlfeld/Term-Feld Asymptote bzw. Streckfaktor",
              "digital": "gut"
            },
            {
              "id": "efkt-ableiten-summe",
              "title": "Mit e^x und Summen ableiten, f′ und f″",
              "description": "Summen-, Faktor- und Potenzregel zusammen mit (e^x)′ = e^x; e^(x+r) als e^r · e^x; zweite Ableitung und Krümmungsaussage.",
              "coverage": "new",
              "levels": {
                "1": "4e^x + x² und 3e^x − 5",
                "2": "−½e^x + 4x und e^(x+2)",
                "3": "e^x + x² − 4x bis f″, Krümmung für alle x oder nicht"
              },
              "typeHint": "mehrschrittig: Term-Feld f′ (exp), Mehrfachauswahl benutzter Regeln, später f″ und Auswahl Krümmung",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "efkt-tangente",
              "title": "Tangente an e^x und seine Vielfachen, Schnittpunkte mit den Achsen",
              "description": "f(x₀), f′(x₀), Tangentengleichung mit exakten Werten (e, 1/e, e²); Schnittpunkt mit der y-Achse; Tangente durch einen Punkt der x-Achse.",
              "coverage": "new",
              "levels": {
                "1": "e^x bei x₀ = 0 bzw. 1",
                "2": "2e^x bei x₀ = −1",
                "3": "e^x + x bei x₀ = 2 mit y-Achsenabschnitt; Tangente an e^x durch (p | 0): Berührstelle gesucht"
              },
              "typeHint": "mehrschrittig: Term-Feld (Konstanten, Gerade)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-2-2-verkettung-mit-linearen-funktionen",
          "number": "2.2",
          "title": "Verkettung mit linearen Funktionen",
          "blocks": [
            {
              "id": "verkett-erkennen",
              "title": "Innere und äußere Funktion bei linearer Verkettung erkennen",
              "description": "In e^(−3x+1), (2x−5)⁴, sin(0,5x+π) und 1/(x+3)² die innere Funktion kx + r mit k und r angeben.",
              "coverage": "new",
              "levels": {
                "1": "e^(2x), (x+3)⁵",
                "2": "e^(−x+4), 1/(3x−2)",
                "3": "sin(0,5x + π), (7 − 2x)^(−2)"
              },
              "typeHint": "Auswahl der inneren Funktion, Zahlfelder k und r",
              "digital": "gut"
            },
            {
              "id": "verkett-ek-ableiten",
              "title": "Funktionen mit e^(kx+r) ableiten",
              "description": "Faktor k nach vorn, e^(kx+r) bleibt; mit Vorfaktor und Summanden; f″ und das Muster der n-ten Ableitung von e^(kx).",
              "coverage": "new",
              "levels": {
                "1": "e^(3x), 4e^(−2x)",
                "2": "e^(0,5x−1), 2e^(3x+1) − x²",
                "3": "⅓e^(−3x−2) + 2x bis f″, Faktor von f^(n) für 2e^(3x)"
              },
              "typeHint": "mehrschrittig: Zahlfeld k, Term-Feld f′ (exp), f″, Zahlfeld Faktor von f^(n)",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "verkett-potenz-ableiten",
              "title": "Potenzen linearer Terme ableiten",
              "description": "(kx + r)^n, auch mit negativem Exponenten bzw. als Bruch 1/(kx + r)^n.",
              "coverage": "new",
              "levels": {
                "1": "(x + 2)⁴ und (3x)²",
                "2": "(2x − 5)³",
                "3": "¼ · 1/(2x + 2)² als (2x+2)^(−2)"
              },
              "typeHint": "mehrschrittig: Zahlfeld k, Term-Feld mit Potenzen",
              "digital": "gut"
            },
            {
              "id": "verkett-sin-cos-ableiten",
              "title": "sin(kx + r) und cos(kx + r) ableiten",
              "description": "Faktor k und r = Vielfaches von π, Ableitung mit cos bzw. −sin.",
              "coverage": "new",
              "levels": {
                "1": "sin(2x), cos(3x)",
                "2": "sin(2x + π), 2cos(1 − x)",
                "3": "3x + sin(0,5x) − cos(4x − π)"
              },
              "typeHint": "Term-Feld mit `trig: true`, `pi: true`",
              "digital": "gut"
            },
            {
              "id": "verkett-tangente",
              "title": "Tangente an Graphen verketteter Funktionen",
              "description": "f′(x₀) mit der kleinen Kettenregel, Tangentengleichung.",
              "coverage": "new",
              "levels": {
                "1": "(2x − 1)³ bei x₀ = 1",
                "2": "4e^(2x+2) bei x₀ = −1",
                "3": "2sin(2x) bei x₀ = π/2 und e^(−x+1) + 3 bei x₀ = 0"
              },
              "typeHint": "mehrschrittig: Zahlfelder f(x₀), m, Term-Feld Tangente",
              "digital": "gut"
            },
            {
              "id": "verkett-fehlersuche",
              "title": "Fehler beim Ableiten verketteter Funktionen finden",
              "description": "Faktor k vergessen, Exponent bei e ändern, innere statt äußere Funktion ableiten, Exponent n − 1 nicht gebildet.",
              "coverage": "new",
              "levels": {
                "1": "(5 − 2x)⁴ ohne Faktor −2",
                "2": "e^(−0,5x) mit geändertem Exponenten",
                "3": "cos(1 − x) mit fehlendem Vorzeichen des Faktors"
              },
              "typeHint": "Fehlersuche: Auswahl der fehlerhaften Zeile, Auswahl der Fehlerart, Term-Feld",
              "digital": "gut"
            },
            {
              "id": "verkett-parameter-ableiten",
              "title": "Ableiten mit Parametern im Term",
              "description": "Verkettete Funktionen mit Parametern a, k (e^(ax), (ax³ + 1)², a · e^(2ax), e^(ax−1)/a, e^(2x+a)): innere Ableitung, Parameter wie Zahlen behandeln, Ableitung nach x.",
              "coverage": "new",
              "levels": {
                "1": "e^(ax) und a · e^(2x)",
                "2": "(ax³ + 1)² und e^(a²x)",
                "3": "a · e^(ax − 1) und e^(ax−1)/a"
              },
              "typeHint": "mehrschrittig: Term-Feld innere Ableitung, Term-Feld f′ mit Variablen a und x",
              "digital": "gut mit e-Term im Term-Feld",
              "level": "eA"
            }
          ]
        },
        {
          "id": "k12-2-3-verkettung-von-beliebigen-funktionen",
          "number": "2.3",
          "title": "Verkettung von beliebigen Funktionen",
          "blocks": [
            {
              "id": "verknuepf-bilden",
              "title": "Verknüpfungen und Verkettungen zweier Funktionen bilden",
              "description": "(u · v)(x), (u/v)(x) mit Definitionslücke, u(v(x)) und v(u(x)), Reihenfolge, Verkettung im Sachzusammenhang.",
              "coverage": "new",
              "levels": {
                "1": "u = x², v = x + 2: Produkt, Quotient, Definitionslücke",
                "2": "u(x) = (1 − x)², v(x) = 2x + 1: beide Verkettungen",
                "3": "Kosten aus Seitenlänge über die Fläche (Verkettung im Sachkontext)"
              },
              "typeHint": "mehrschrittig: Term-Feld je Verknüpfung, Auswahl „gleich / verschieden“, Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "verknuepf-zerlegen",
              "title": "Innere und äußere Funktion bestimmen",
              "description": "Zu f(x) = (3x² − 1)⁴, 1/(x² + 1), e^(x²), √(1 − 2x) die Funktionen u und v mit f = u(v(x)) angeben; mehrere Zerlegungen erkennen.",
              "coverage": "new",
              "levels": {
                "1": "(x + 3)²",
                "2": "1/(x² − 4) und √(1 − 2x)",
                "3": "(e^x + 1)² mit zwei gültigen Zerlegungen"
              },
              "typeHint": "Auswahl von v(x) und u(x) (je 3–4 Terme)",
              "digital": "gut"
            },
            {
              "id": "verknuepf-graphisch",
              "title": "Verkettete Funktionswerte aus zwei Graphen ablesen",
              "description": "u(v(x₀)) aus den Graphen von u und v bestimmen; grobe Skizze von u(v(x)) wählen.",
              "coverage": "new",
              "levels": {
                "1": "v linear, x₀ = 0 oder 2",
                "2": "u und v nicht linear",
                "3": "Skizze von u(v(x)) aus drei Skizzen wählen"
              },
              "typeHint": "Zahlfelder mit Toleranz (coord.graphs), Auswahl Skizze",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-2-4-kettenregel",
          "number": "2.4",
          "title": "Kettenregel",
          "blocks": [
            {
              "id": "kette-schritte",
              "title": "Die Kettenregel anwenden: Potenzen, Brüche, Wurzeln",
              "description": "Innere Funktion v, Ableitung v′, äußere Ableitung an der Stelle v(x), Zusammenfassen; auch 1/(…) und √(…).",
              "coverage": "new",
              "levels": {
                "1": "(x² + 1)³ mit Gerüst",
                "2": "¼(x² − 5)²",
                "3": "1/(2x² − 1), (15x − 3x²)^(−2), √(x² + 1)"
              },
              "typeHint": "mehrschrittig: Auswahl v(x), Term-Feld v′, Formel mit Lücken, Term-Feld f′",
              "digital": "gut"
            },
            {
              "id": "kette-e-sin-cos",
              "title": "e^(v(x)), sin(v(x)) und cos(v(x)) ableiten",
              "description": "f′ = v′(x) · e^(v(x)) bzw. v′(x) · cos(v(x)) für nichtlineares v.",
              "coverage": "new",
              "levels": {
                "1": "e^(x²) und sin(x²)",
                "2": "2e^(2x³) und cos(4x²)",
                "3": "e^(−x²/2), e^(x² − 4x), sin(x³ − 1)"
              },
              "typeHint": "mehrschrittig: Term-Feld v′, Term-Feld f′ (exp, trig)",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "kette-mehrfach",
              "title": "Mehrfach verschachtelte Funktionen ableiten",
              "description": "Von außen nach innen: (e^x + 1)², e^(sin(2x)), sin(e^(x²)), (x + cos(x²))².",
              "coverage": "new",
              "levels": {
                "1": "(e^x + 1)²",
                "2": "e^(sin(2x))",
                "3": "sin(e^(x²)) und (x + cos(x²))²"
              },
              "typeHint": "mehrschrittig: Auswahl der Schichten außen → innen, Term-Feld Zwischenableitung, Term-Feld f′",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "kette-stelle-tangente",
              "title": "Steigung und Tangente an einer Stelle",
              "description": "f′(x₀) mit u′(v(x₀)) · v′(x₀), Tangentengleichung.",
              "coverage": "new",
              "levels": {
                "1": "(x² − 3)⁴ bei x₀ = 2",
                "2": "e^(x² − 1) bei x₀ = 1",
                "3": "1/(x² + 1) bei x₀ = −1"
              },
              "typeHint": "mehrschrittig: Zahlfelder v(x₀), u′(v(x₀)), v′(x₀), f′(x₀), Term-Feld Tangente",
              "digital": "gut"
            },
            {
              "id": "kette-fehlersuche",
              "title": "Fehler bei der Kettenregel finden",
              "description": "Innere Ableitung vergessen, äußere nicht an v(x) ausgewertet, Exponent von e verändert, Produkt statt Kette.",
              "coverage": "new",
              "levels": {
                "1": "(2x² + 1)³ ohne 4x",
                "2": "e^(x²) mit f′ = 2x · e^(2x)",
                "3": "sin(x²) mit f′ = cos(2x)"
              },
              "typeHint": "Fehlersuche: Auswahl der fehlerhaften Zeile, Auswahl der Fehlerart, Term-Feld",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-2-5-produktregel",
          "number": "2.5",
          "title": "Produktregel",
          "blocks": [
            {
              "id": "produktr-regel",
              "title": "Produkte ableiten",
              "description": "Faktoren u, v mit Ableitungen bestimmen, f′ = u′v + uv′; warum u′ · v′ nicht f′ ergibt.",
              "coverage": "new",
              "levels": {
                "1": "x · e^x und (x² + 7) · e^x",
                "2": "x² · (x + 5) und (3x + 2)√x",
                "3": "x · sin(x), (5 − 3x) · sin(x), sin(x) · cos(x)"
              },
              "typeHint": "mehrschrittig: Term-Feld u′, v′, f′",
              "digital": "gut (e-Term im Term-Feld für leicht)"
            },
            {
              "id": "produktr-ausklammern",
              "title": "Das Ergebnis durch Ausklammern vereinfachen",
              "description": "Mit e^x oder e^(kx) ausklammern, so dass eine Klammer mal e-Faktor entsteht.",
              "coverage": "new",
              "levels": {
                "1": "2x · e^x + x² · e^x",
                "2": "5x⁴e^(3x) + 3x⁵e^(3x)",
                "3": "−2x · e^(−x) − (2 − x²) · e^(−x)"
              },
              "typeHint": "Formel (Klammer · e^…) mit Term-Feld-Lücke",
              "digital": "gut"
            },
            {
              "id": "produktr-extremstellen",
              "title": "Extremstellen von Produkten mit e^x bestimmen",
              "description": "f′ = (…) · e^(kx) null setzen (e^(kx) ≠ 0), f″ bilden, Art und Punkt (exakte Koordinaten).",
              "coverage": "new",
              "levels": {
                "1": "x · e^x",
                "2": "(2x − 3) · e^x",
                "3": "x² · e^(−x) mit zwei Stellen"
              },
              "typeHint": "mehrschrittig: Term-Feld f′, Zahlfeld Stelle, Term-Feld f″, Auswahl Art, Term-Feld y-Wert",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "produktr-kette-linear",
              "title": "Produktregel und Kettenregel bei linearer innerer Funktion",
              "description": "x · e^(3x), (2x + 1) · e^(−x), 5x · (1 − x)², (3x + 2)² · e^(−2x): erst Faktoren, dann Ableitung des verketteten Faktors, zuletzt ausklammern.",
              "coverage": "new",
              "levels": {
                "1": "x · e^(3x)",
                "2": "5x(1 − x)² und (2x + 1) · e^(−x)",
                "3": "(3x + 2)² · e^(−2x)"
              },
              "typeHint": "mehrschrittig: Term-Feld u′, v′ (mit Faktor k), f′",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "produktr-kette-nichtlinear",
              "title": "Produkt- und Kettenregel mit nichtlinearer innerer Funktion",
              "description": "8x · e^(x²), x · e^(−x²), (x² + 2)² · e^(−4x): Faktoren, Kettenregel für den verketteten Faktor, Ausklammern.",
              "coverage": "new",
              "levels": {
                "1": "8x · e^(x²)",
                "2": "x · e^(−x²)",
                "3": "(x² + 2)² · e^(−4x)"
              },
              "typeHint": "mehrschrittig: Term-Feld v′, f′, Formel mit Klammer-Lücke",
              "digital": "gut mit e-Term im Term-Feld",
              "level": "eA"
            },
            {
              "id": "produktr-fehlersuche",
              "title": "Fehler bei der Produktregel finden",
              "description": "Faktorregel mit Produktregel verwechselt, nur einen Faktor abgeleitet, Vorzeichen, Faktor k bei linearer Verkettung vergessen.",
              "coverage": "new",
              "levels": {
                "1": "(2x − 8) · e^x mit f′ = 2e^x",
                "2": "x² sin(3x − 1) ohne Faktor 3",
                "3": "Produkt zweier Faktoren mit u′ · v′ widerlegen (Grad)"
              },
              "typeHint": "Fehlersuche: Auswahl der Zeile, Auswahl der Fehlerart, Term-Feld",
              "digital": "gut"
            },
            {
              "id": "produktr-hoehere-ableitungen",
              "title": "Höhere Ableitungen von (ax + b) · e^x und Verwandten",
              "description": "f′, f″, f‴ bestimmen und das Muster der n-ten Ableitung erkennen.",
              "coverage": "new",
              "levels": {
                "1": "x · e^x bis f″",
                "2": "bis f‴, Muster (x + n) · e^x",
                "3": "(3x − 10)e^x mit Muster und (2x + 20)e^(−x) bis f‴"
              },
              "typeHint": "mehrschrittig: Term-Feld f′ bis f‴, Zahlfeld Konstante in f^(n)",
              "digital": "gut mit e-Term im Term-Feld"
            }
          ]
        },
        {
          "id": "k12-2-6-exponentialgleichungen-und-natuerlicher-logarithmus",
          "number": "2.6",
          "title": "Exponentialgleichungen und natürlicher Logarithmus",
          "blocks": [
            {
              "id": "elog-ln-definition",
              "title": "ln als Lösung von e^x = b",
              "description": "ln(b), ln(e^c) und e^(ln(b)) im Kopf; ln(1) = 0 und ln(e) = 1; nicht definierte Ausdrücke.",
              "coverage": "new",
              "levels": {
                "1": "ln(e³), ln(1), e^(ln(7))",
                "2": "ln(1/e²), ln(√e)",
                "3": "e^(2 ln(3)), e^(−ln(5)), ln(e^(a+1)), nicht definierter Ausdruck"
              },
              "typeHint": "Zahlfelder / Term-Feld (ln, e)",
              "digital": "gut (exakte Werte ohne Rechner)"
            },
            {
              "id": "elog-gleichung",
              "title": "Gleichungen mit e^(kx + r) und a^x lösen",
              "description": "Isolieren, ln anwenden, nach x auflösen; exakte Lösung als Term, danach Näherung mit eigenem Rechner; Fälle mit rechter Seite als Potenz von e ohne Rechner; Stelle mit vorgegebener Steigung.",
              "coverage": "new",
              "levels": {
                "1": "e^x = 15, 3e^x = 12",
                "2": "3 + e^(2x) = 5, e^(2x − 3) = e",
                "3": "2e^(0,5x − 3) = 8, 2^x = 18, f′(x₀) = 6 für e^(2x)"
              },
              "typeHint": "mehrschrittig: Zahlfeld isolierter Wert, Term-Feld exakte Lösung (ln), Zahlfeld mit Rundung",
              "digital": "gut / Rechner nur im Näherungsschritt"
            },
            {
              "id": "elog-keine-loesung",
              "title": "Wann hat e^(…) = b keine Lösung?",
              "description": "Wegen e^(…) > 0 gibt es für b ≤ 0 keine Lösung; auch bei Termen mit Summanden.",
              "coverage": "new",
              "levels": {
                "1": "e^(−x) = −1",
                "2": "3 + e^x = 2",
                "3": "2e^x + e^(−x) = 0"
              },
              "typeHint": "Auswahl „Lösung / keine Lösung“, Begründung als Auswahl",
              "digital": "gut"
            },
            {
              "id": "elog-ableitung-a-hoch-x",
              "title": "Ableitung von a^x über e^(x · ln(a))",
              "description": "a^x als e^(x ln(a)) schreiben, ableiten, (a^x)′ = ln(a) · a^x; auch für a < 1 und mit Faktor im Exponenten.",
              "coverage": "new",
              "levels": {
                "1": "2^x",
                "2": "3^x − 1",
                "3": "7^(2x) und 0,5^x"
              },
              "typeHint": "mehrschrittig: Auswahl Umschreibung, Formel mit Term-Feld-Lücke (ln-Konstante)",
              "digital": "gut"
            },
            {
              "id": "elog-ausklammern",
              "title": "Gleichungen und Nullstellen durch Ausklammern lösen",
              "description": "Nullprodukt mit e^x-Faktor, e^(2x) − 3e^x = 0, x² · e^(3x) − 5x² = 0: Faktor ausklammern, jeden Faktor null setzen.",
              "coverage": "new",
              "levels": {
                "1": "(x − 3)(e^x − 1) = 0",
                "2": "e^(3x) − 9e^x = 0",
                "3": "x² · e^(3x) − 5x² = 0 (Lösung x = 0 mitnehmen)"
              },
              "typeHint": "mehrschrittig: Formel mit Term-Feld-Lücke (Klammer), Auswahl der Lösungsmenge (exakte Werte)",
              "digital": "gut"
            },
            {
              "id": "elog-substitution",
              "title": "Substituieren z = e^x",
              "description": "Quadratische Gleichung in z, Lösung(en) z > 0 auswählen, Rücksubstitution.",
              "coverage": "new",
              "levels": {
                "1": "e^(2x) − 6e^x + 8 = 0",
                "2": "e^(2x) + e^x − 6 = 0 (eine Lösung entfällt)",
                "3": "e^(2x) + 12e^x = 45 und e^x − 2 − 15/e^x = 0"
              },
              "typeHint": "mehrschrittig: Zahlfelder p, q der Gleichung z² + pz + q = 0, Zahlfelder z, Auswahl „verwendbar“, Auswahl Lösungsmenge",
              "digital": "gut (Lösungen kopfrechenfreundlich)"
            },
            {
              "id": "elog-wachstum-modell",
              "title": "Wachstumsmodell B(t) = c · e^(kt): Zeitpunkt und Konstante k",
              "description": "Zeitpunkt für einen Wert, Verdopplung/Halbierung, k aus zwei Werten.",
              "coverage": "new",
              "levels": {
                "1": "Bakterien 2000 · e^(0,4t), Wert 10 000",
                "2": "Halbierung bei 20 · e^(−0,02t)",
                "3": "k aus zwei Messwerten, danach Zeitpunkt"
              },
              "typeHint": "mehrschrittig: Zahlfeld mit Einheit, Term-Feld exakt (ln), Zahlfeld Rundung",
              "digital": "Rechner"
            },
            {
              "id": "elog-fehlersuche",
              "title": "Fehler beim Logarithmieren und Umformen finden",
              "description": "ln(a + b) ≠ ln(a) + ln(b), e^(x+1) ≠ e^x + 1, falsche Ableitung, Potenzgesetze.",
              "coverage": "new",
              "levels": {
                "1": "3 + e^x = 6 mit e^x = 9",
                "2": "ln(e³ · e⁵) = ln(e¹⁵)",
                "3": "f(x) = 2x · e^(3x) mit f′ = 2 · e^(3x) · 3"
              },
              "typeHint": "Fehlersuche: Auswahl der Zeile, Auswahl der Fehlerart",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-2-7-graphen-von-exponentialfunktionen",
          "number": "2.7",
          "title": "Graphen von Exponentialfunktionen",
          "blocks": [
            {
              "id": "efgraph-grenzverhalten",
              "title": "Grenzverhalten und Asymptoten bei Termen mit e^x",
              "description": "Grenzwert für x → ±∞ bei xⁿ · e^(±x), e^x − xⁿ; waagerechte und schiefe Asymptoten, „keine Asymptote“.",
              "coverage": "new",
              "levels": {
                "1": "e^(2x) und x² · e^(−x)",
                "2": "3 − e^(−x) + x (schiefe Asymptote)",
                "3": "x⁴ · e^x für x → −∞, e^x − x³, 3 − e^x/x²"
              },
              "typeHint": "Auswahl je Richtung (+∞, −∞, 0), Auswahl bzw. Term-Feld Asymptotengleichung",
              "digital": "gut"
            },
            {
              "id": "efgraph-symmetrie",
              "title": "Symmetrie bei Funktionen mit e^x",
              "description": "f(−x) bilden und mit f(x) vergleichen (e^x + e^(−x), x · (e^x − e^(−x)), x · e^x).",
              "coverage": "new",
              "levels": {
                "1": "7(e^x + e^(−x)) und e^x + 4",
                "2": "3(e^(−x) − e^x)",
                "3": "x · (e^(2x) − e^(−2x)) und x · e^x"
              },
              "typeHint": "mehrschrittig: Term-Feld f(−x), Auswahl der Symmetrie",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "efgraph-extrempunkte",
              "title": "Extrempunkte von e-Funktionen bestimmen",
              "description": "f′ (Produkt- oder Kettenregel), f′(x) = 0, Art über f″ oder Vorzeichenwechsel, y-Wert exakt.",
              "coverage": "new",
              "levels": {
                "1": "x · e^(−x) und e^x − x",
                "2": "5x · e^(−0,5x)",
                "3": "(3x − 9)e^(0,5x) und 2e^x − 4x"
              },
              "typeHint": "mehrschrittig: Term-Feld f′, Zahlfeld bzw. Term-Feld Stelle, Auswahl Art, Term-Feld y-Wert",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "efgraph-wendepunkte",
              "title": "Wendepunkte von e-Funktionen bestimmen",
              "description": "f″(x) = 0, f‴(x) ≠ 0 bzw. Vorzeichenwechsel, Wendepunkt als Punkt, Krümmungsintervalle.",
              "coverage": "new",
              "levels": {
                "1": "e^x − e^(−x)",
                "2": "x · e^(2x)",
                "3": "2x² − e^(2x) und x · e^(−1,5x)"
              },
              "typeHint": "mehrschrittig: Term-Feld f″, Zahlfeld Stelle, Auswahl Nachweis, Term-Feld y-Wert, Intervall-Feld Krümmung",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "efgraph-graph-und-ableitung",
              "title": "Eigenschaften aus Graph und Graph von f′ ablesen",
              "description": "Extrem-/Wendepunkte näherungsweise ablesen; Aussagen über f aus dem Graphen von f′ (Monotonie, Extremstellen, Wendestellen).",
              "coverage": "new",
              "levels": {
                "1": "Hoch- und Wendepunkt von f ablesen",
                "2": "Aussagen zu f aus dem Graphen von f′",
                "3": "warum drei Aussagen über f falsch sind"
              },
              "typeHint": "Zahlfelder mit Toleranz (coord.graphs), Mehrfachauswahl wahr/falsch",
              "digital": "gut"
            },
            {
              "id": "efgraph-diskussion-vollstaendig",
              "title": "Funktion mit e^x vollständig untersuchen",
              "description": "Achsenschnittpunkte, Verhalten, f′, Extrem- und Wendepunkt, Skizze auswählen.",
              "coverage": "new",
              "levels": {
                "1": "(x + 3) · e^(−x)",
                "2": "8x · e^(−x)",
                "3": "x + 2e^(−x) (schiefe Asymptote, kein Wendepunkt)"
              },
              "typeHint": "mehrschrittig mit ≥ 6 Schritten, Graphauswahl am Ende",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "efgraph-sachkontext",
              "title": "Maximum, Langzeitverhalten und stärkste Änderung im Sachkontext",
              "description": "Zeitpunkt und Wert des Maximums, Wert nach langer Zeit, Wendestelle als Zeitpunkt der stärksten Abnahme, Änderungsrate.",
              "coverage": "new",
              "levels": {
                "1": "Wirkstoffkonzentration c(t) = 12t · e^(−0,5t): Maximum",
                "2": "stärkste Abnahme und Rate",
                "3": "Fieberkurve mit Grundwert, „ständig abnehmend“ begründen"
              },
              "typeHint": "mehrschrittig: Zahlfelder mit Einheit, Auswahl „steigt / fällt“, Auswahl Begründung",
              "digital": "gut / Rechner nur für Rundung"
            },
            {
              "id": "efgraph-kette-nichtlinear",
              "title": "Glockenkurven und Funktionen mit e^(−x²) untersuchen",
              "description": "Symmetrie, Extrem- und Wendepunkte von e^(−x²/2) und x · e^(−x²/2) (Kettenregel mit nichtlinearer innerer Funktion).",
              "coverage": "new",
              "levels": {
                "1": "e^(−x²) (Hochpunkt, Symmetrie)",
                "2": "e^(−x²/2) mit Wendestellen ±1",
                "3": "x · e^(−x²/2) mit Hoch- und Tiefpunkt"
              },
              "typeHint": "mehrschrittig: Term-Feld f′ (exp), Zahlfelder Stellen, Term-Feld y-Wert, Auswahl Symmetrie",
              "digital": "gut mit e-Term im Term-Feld",
              "level": "eA"
            },
            {
              "id": "efgraph-parameter-bedingungen",
              "title": "Parameter aus Bedingungen bestimmen",
              "description": "Modell c · x · e^(−kx) oder a · e^(bx) mit gegebenen Punkten bzw. Extremstelle; ein oder zwei Parameter aus Bedingungen (logarithmieren).",
              "coverage": "new",
              "levels": {
                "1": "c aus P(1 | 6/e)",
                "2": "k aus Hochpunkt bei x = 2",
                "3": "a und b aus zwei Punkten"
              },
              "typeHint": "mehrschrittig: Gleichung als Term-Feld bzw. Gleichungsfeld, Zahlfelder bzw. Term-Feld (exakt) für die Parameter",
              "digital": "gut / Rechner nur für Rundung",
              "level": "eA"
            },
            {
              "id": "efgraph-dreieck-maximum",
              "title": "Extremwertproblem mit e-Funktion",
              "description": "Dreiecksfläche aus O, A(a | 0), P(a | f(a)): Zielfunktion A(a) aufstellen, Maximum bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 2x · e^(−x), a = 2: Fläche",
                "2": "Zielfunktion A(a) = a² · e^(−a)",
                "3": "10x · e^(−x²) mit maximaler Fläche"
              },
              "typeHint": "mehrschrittig: Term-Feld A(a), Term-Feld A′, Zahlfeld a, Term-Feld Fläche",
              "digital": "gut mit e-Term im Term-Feld",
              "level": "eA"
            }
          ]
        },
        {
          "id": "k12-2-8-begrenztes-wachstum",
          "number": "2.8",
          "title": "Begrenztes Wachstum",
          "blocks": [
            {
              "id": "begrw-erkennen",
              "title": "Begrenztes Wachstum erkennen: Schranke, Anfangswert, Restbestand",
              "description": "Aus Term oder Tabelle S, c, f(0), Zu- oder Abnahme zur Schranke; Restbestand mit konstantem Quotient; Gegenbeispiele.",
              "coverage": "new",
              "levels": {
                "1": "50 − 30 · 0,8^x und 10 + 50e^(−0,25x)",
                "2": "Tabelle mit Schranke 60: Restbestände und Quotient",
                "3": "−2e^(−0,1x) und Terme mit c < 0"
              },
              "typeHint": "Zahlfelder S, f(0), Tabelle ≤ 4 Zeilen mit Zahlfeldern (Restbestand, Quotient), Auswahl",
              "digital": "gut"
            },
            {
              "id": "begrw-term-aufstellen",
              "title": "Funktionsterm aus Schranke und zwei Werten bestimmen",
              "description": "c aus f(0), q bzw. k aus einem zweiten Wertepaar; q ↔ k umrechnen.",
              "coverage": "new",
              "levels": {
                "1": "S = 100, f(0) = 10, f(1) = 19",
                "2": "S = 100, f(0) = 200, f(10) = 150",
                "3": "S = 2000, f(0) = 500, f(10) = 800 und Saft 8 °C bei 30 °C Umgebung"
              },
              "typeHint": "mehrschrittig: Zahlfelder c, q bzw. k (Rundung), Term-Feld exakt (ln)",
              "digital": "Rechner (Stufe 1 ohne)"
            },
            {
              "id": "begrw-bestand-zeit",
              "title": "Bestand und Zeitpunkt berechnen",
              "description": "f(t₀) einsetzen, Zeitpunkt für einen Bestand lösen, Zeit bis 95 % der Schranke.",
              "coverage": "new",
              "levels": {
                "1": "f(5)",
                "2": "Zeitpunkt für Bestand 40",
                "3": "Zeit bis 95 % der Schranke"
              },
              "typeHint": "mehrschrittig: Zahlfelder mit Einheit, Term-Feld exakt (ln)",
              "digital": "Rechner"
            },
            {
              "id": "begrw-geschwindigkeit",
              "title": "Wachstumsgeschwindigkeit bestimmen",
              "description": "f′(t) = k · c · e^(−kt) und f′ = k · (S − f); Zeitpunkt für vorgegebene Änderungsrate; Halbierung der Geschwindigkeit.",
              "coverage": "new",
              "levels": {
                "1": "f′(10)",
                "2": "wann beträgt die Geschwindigkeit 0,5 pro Minute",
                "3": "f′ aus f(t), Zeit bis zur Halbierung der Geschwindigkeit"
              },
              "typeHint": "mehrschrittig: Term-Feld f′, Zahlfelder mit Einheit",
              "digital": "Rechner"
            },
            {
              "id": "begrw-graph-zuordnen",
              "title": "Graph und Funktionsgleichung zuordnen",
              "description": "Asymptote, y-Achsenabschnitt und Monotonie nutzen.",
              "coverage": "new",
              "levels": {
                "1": "5 + 4e^(−0,7x) und 5 − 4 · 0,7^x",
                "2": "vier Terme zu vier Graphen",
                "3": "Abnahme oder Zunahme bei S < f(0)"
              },
              "typeHint": "Zuordnung von Graphen (coord.graphs) zu Termen, Zahlfeld Asymptote bzw. f(0)",
              "digital": "gut"
            },
            {
              "id": "begrw-zufluss-abbau",
              "title": "Zufluss und prozentualer Abbau als begrenztes Wachstum",
              "description": "Pro Zeiteinheit fließt konstant etwas zu, ein fester Prozentsatz des Bestands geht ab (Klärbecken, Infusion): Schranke aus der Gleichgewichtsbedingung, Probe durch f′, Zeitpunkt für einen Bestand.",
              "coverage": "new",
              "levels": {
                "1": "Abbau 6 %, Zufluss 90 pro Minute: Schranke",
                "2": "Probe durch f′",
                "3": "Zeitpunkt für 1000 Liter"
              },
              "typeHint": "mehrschrittig: Zahlfelder Zufluss, Abbaurate, Schranke, Term-Feld f′",
              "digital": "gut / Rechner nur für Rundung",
              "level": "eA"
            },
            {
              "id": "begrw-aussagen-pruefen",
              "title": "Aussagen über ein begrenztes Wachstum beurteilen",
              "description": "„immer positiv“, „maximal zu Beginn“, „erreicht nie den Boden“, „kleiner als die Schranke“, „verdoppelt sich in 0,9 s“ als wahr oder falsch begründen.",
              "coverage": "new",
              "levels": {
                "1": "positiv, maximal zu Beginn",
                "2": "Schranke wird nie erreicht",
                "3": "Verdopplungsaussage prüfen"
              },
              "typeHint": "Mehrfachauswahl, zweiter Schritt Begründungsauswahl",
              "digital": "gut",
              "level": "eA"
            }
          ]
        },
        {
          "id": "k12-2-9-logistisches-wachstum",
          "number": "2.9",
          "title": "Logistisches Wachstum",
          "blocks": [
            {
              "id": "logw-modell-graph",
              "title": "Welche Wachstumsart passt? Wirkung der Parameter am Graphen",
              "description": "Aus Beschreibung und Skizze erkennen, ob exponentielles, begrenztes oder logistisches Wachstum vorliegt; k größer: schneller, a größer: später.",
              "coverage": "new",
              "levels": {
                "1": "drei Skizzen I, II, III",
                "2": "Situation beschreiben, Skizze wählen",
                "3": "vier Terme mit verschiedenen a, k zu vier Graphen"
              },
              "typeHint": "Zuordnung Graphen (coord.graphs) und Situationen bzw. Terme, Begründungsauswahl",
              "digital": "gut"
            },
            {
              "id": "logw-parameter",
              "title": "Schranke und Parameter am Term ablesen, a bestimmen",
              "description": "S, a, k im Term S/(1 + a · e^(−kx)); Anfangswert f(0) = S/(1 + a); a aus f(0) und S.",
              "coverage": "new",
              "levels": {
                "1": "50/(1 + 24e^(−0,5x))",
                "2": "S = 200, f(0) = 10 gesucht a",
                "3": "S = 3, f(0) = 0,5"
              },
              "typeHint": "Zahlfelder S, a, k, f(0)",
              "digital": "gut"
            },
            {
              "id": "logw-parameter-k",
              "title": "k aus einem weiteren Wertepaar bestimmen",
              "description": "Gleichung S/(1 + a e^(−kx₁)) = f(x₁) nach k auflösen (ln).",
              "coverage": "new",
              "levels": {
                "1": "S = 100, a = 9, f(1) = 25",
                "2": "S = 50, f(0) = 5, f(2) = 20",
                "3": "S = 200, a = 99, f(1) = 4"
              },
              "typeHint": "mehrschrittig: Zahlfeld Zwischenschritt, Term-Feld exakt (ln), Zahlfeld k (Rundung)",
              "digital": "Rechner (Näherungsschritt)"
            },
            {
              "id": "logw-funktionswert-zeitpunkt",
              "title": "Funktionswert und Zeitpunkt berechnen",
              "description": "f(x₀), und x mit f(x) = c (Zeitpunkt, bis 90 % erreicht sind).",
              "coverage": "new",
              "levels": {
                "1": "f(0) und f(5)",
                "2": "Pflanze 45 cm hoch",
                "3": "Zeitpunkt für 90 % der Schranke"
              },
              "typeHint": "mehrschrittig: Zahlfelder mit Einheit, Term-Feld exakt (ln)",
              "digital": "Rechner"
            },
            {
              "id": "logw-geschwindigkeit-wendepunkt",
              "title": "Wachstumsgeschwindigkeit und Zeitpunkt des größten Wachstums",
              "description": "f′ (Formel vorgegeben) an einer Stelle; Wendestelle x_W = ln(a)/k, Funktionswert S/2, Deutung.",
              "coverage": "new",
              "levels": {
                "1": "f′(0) bzw. an der Wendestelle",
                "2": "x_W und f(x_W) für S = 100, a = 9, k = 1",
                "3": "aus f(0) = 1, f(5) = 10, S = 100"
              },
              "typeHint": "mehrschrittig: Zahlfelder f′(x₀), Term-Feld x_W, Zahlfeld f(x_W), Auswahl Deutung",
              "digital": "gut / Rechner nur für Rundung"
            },
            {
              "id": "logw-sachkontext",
              "title": "Logistisches Wachstum im Sachzusammenhang und an Daten",
              "description": "Schranke aus der Situation (Dorf mit Immunen), Funktionsterm aufstellen; Messwerte modellieren; Regression mit dem eigenen Rechner.",
              "coverage": "new",
              "levels": {
                "1": "Gerücht, 500 Bewohner",
                "2": "Grippe mit Immunen",
                "3": "Messreihe modellieren und mit Regression vergleichen"
              },
              "typeHint": "mehrschrittig: Zahlfelder S, a, k (Rundung), Tabelle ≤ 5 Spalten, Auswahl „Graph passt“",
              "digital": "Rechner (Regression: Bedienung ohne Befehle, Ergebnis eintragen)"
            },
            {
              "id": "logw-eigenschaften-begruenden",
              "title": "Eigenschaften logistischer Funktionen begründen",
              "description": "streng monoton wachsend (f′ > 0), Grenzwerte S und 0, Punktsymmetrie zum Wendepunkt.",
              "coverage": "new",
              "levels": {
                "1": "Monotonie aus f′ > 0",
                "2": "Grenzwert für x → ∞ und x → −∞",
                "3": "Symmetrie zum Wendepunkt"
              },
              "typeHint": "Auswahl der Begründungsbausteine, Zahlfeld",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-2-10-differenzialgleichungen-fuer-wachstumsvorgaenge",
          "number": "2.10",
          "title": "Differenzialgleichungen für Wachstumsvorgänge",
          "blocks": [
            {
              "id": "dglw-typ-zuordnen",
              "title": "Differenzialgleichung, Wachstumsart und Lösungsfunktion zuordnen",
              "description": "Gleichung zu Wachstumsart und zu Lösungsfunktion; die logistische Gleichung erkennen.",
              "coverage": "new",
              "levels": {
                "1": "f′ = −0,1f und f = 5e^(−0,1x)",
                "2": "f′ = 0,1(10 − f) und f = 10 − 5e^(−0,1x)",
                "3": "f′ = 10 − 0,1f, logistische Gleichung, 5e^x/(e^x + 10)"
              },
              "typeHint": "Zuordnung von Kärtchen",
              "digital": "gut"
            },
            {
              "id": "dglw-aus-funktion",
              "title": "Zu einer Funktion die Differenzialgleichung angeben",
              "description": "Aus c · e^(kx) und S − c · e^(−kx) die Gleichung ablesen.",
              "coverage": "new",
              "levels": {
                "1": "0,2e^(0,1x)",
                "2": "100 − 100e^(−0,1x)",
                "3": "10 − 6e^(−0,05x)"
              },
              "typeHint": "mehrschrittig: Auswahl Typ, Formel mit Zahlfeld-Lücken",
              "digital": "gut"
            },
            {
              "id": "dglw-loesung-anfangswert",
              "title": "Lösung mit Anfangswert angeben und Parameter bestimmen",
              "description": "c aus f(0), S und k aus der Gleichung; Parameter einer Lösung durch Einsetzen festlegen.",
              "coverage": "new",
              "levels": {
                "1": "f′ = 0,1f, f(0) = 1",
                "2": "f′ = −0,25f, f(0) = 1000",
                "3": "f′ = 0,1(5 − f), f(0) = 10 und f′ = 6 − 2f"
              },
              "typeHint": "Formel f(x) = c · e^(kx) bzw. S − c · e^(−kx) mit Zahlfeld-Lücken",
              "digital": "gut"
            },
            {
              "id": "dglw-probe",
              "title": "Lösung durch Einsetzen überprüfen",
              "description": "f′ und die rechte Seite getrennt berechnen und vergleichen; falsche Lösung erkennen.",
              "coverage": "new",
              "levels": {
                "1": "f′ = 2f mit 3e^(2x)",
                "2": "f′ = 6 − 2f mit 3 + c · e^(−2x)",
                "3": "f′ = −f² mit a/(x + 1)"
              },
              "typeHint": "mehrschrittig: Term-Feld linke und rechte Seite, Auswahl „ist Lösung“",
              "digital": "gut mit e-Term im Term-Feld"
            },
            {
              "id": "dglw-aufstellen-sach",
              "title": "Differenzialgleichung im Sachzusammenhang aufstellen",
              "description": "Zufluss und prozentualer Abbau, Newtonsches Abkühlungsgesetz: m′ = z − p · m bzw. T′ = k · (T_U − T), Schranke S.",
              "coverage": "new",
              "levels": {
                "1": "Infusion 3 ml/min, Ausscheidung 4 %",
                "2": "Behälter 5 l/s zu, 10 % ab",
                "3": "Saft von 10 °C in 25 °C Raum, nur Abbau ohne Zufluss"
              },
              "typeHint": "mehrschrittig: Auswahl der Größe, Formel mit Zahlfeld-Lücken, Zahlfeld S",
              "digital": "gut"
            },
            {
              "id": "dglw-aenderungsrate-saettigung",
              "title": "Änderungsrate aus der Differenzialgleichung und Sättigungswert",
              "description": "Bei gegebener Menge die momentane Änderungsrate ohne Lösungsfunktion berechnen; f′ = 0 setzen: Gleichgewichtsmenge; Zu- oder Abnahme je nach Startwert.",
              "coverage": "new",
              "levels": {
                "1": "m = 50 ml bei m′ = 3 − 0,04m",
                "2": "Gleichgewicht und Verlauf je nach Startwert",
                "3": "bei welcher Menge ist die Rate halb so groß wie am Start"
              },
              "typeHint": "Zahlfelder mit Einheit, Auswahl Verlauf",
              "digital": "gut"
            },
            {
              "id": "dglw-wachstumsgesetze-vergleichen",
              "title": "Zwei Wachstumsgesetze am gleichen Bestand vergleichen",
              "description": "Wachstumsgeschwindigkeit proportional zum Bestand (I) oder zur Differenz zur Schranke (II): beide Gleichungen, Lösungen, Parameter aus einem Datenpunkt.",
              "coverage": "new",
              "levels": {
                "1": "nur Gleichungen aufstellen",
                "2": "Lösungen mit Anfangswert",
                "3": "Bedingung „nach zehn Jahren 10 000“"
              },
              "typeHint": "mehrschrittig: Formeln mit Lücken beider Gleichungen, Zahlfelder Parameter",
              "digital": "Rechner"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-streifzug-die-ln-funktion-und-ihre-ableitung",
          "number": "",
          "title": "Streifzug: Die ln-Funktion und ihre Ableitung",
          "blocks": [
            {
              "id": "lnfkt-graph-eigenschaften",
              "title": "ln als Spiegelung von e^x, Definitions- und Wertemenge",
              "description": "Punktpaare, Definitions- und Wertemenge, ln(x) = 3, Nullstelle, Graph aus vier Graphen wählen.",
              "coverage": "new",
              "levels": {
                "1": "(1 | e) und (e | 1)",
                "2": "Definitions- und Wertemenge",
                "3": "Graph von ln wählen, ln(x) = 3"
              },
              "typeHint": "Term-Feld (Konstanten), Intervall-Feld, Graphauswahl",
              "digital": "gut"
            },
            {
              "id": "lnfkt-ableitung",
              "title": "ln(x), ln(kx + r) und Summen mit ln ableiten",
              "description": "ln′(x) = 1/x; kleine Kettenregel für ln(kx + r); x · ln(x) mit Produktregel; Herleitung aus e^(ln(x)) = x.",
              "coverage": "new",
              "levels": {
                "1": "x + ln(x)",
                "2": "3 · ln(x + 1) und ln(5x)",
                "3": "x · ln(x) − x, Herleitung ordnen"
              },
              "typeHint": "Term-Feld mit ln und Brüchen, Schritte ordnen für die Herleitung",
              "digital": "gut mit ln im Term-Feld"
            },
            {
              "id": "lnfkt-ableitung-nichtlinear",
              "title": "ln mit nichtlinearer innerer Funktion ableiten",
              "description": "ln(x² + 1), ln(x^k) mit Kettenregel; zwei Wege bei ln(t/x).",
              "coverage": "new",
              "levels": {
                "1": "ln(x² + 1)",
                "2": "ln(x³)",
                "3": "ln(4/x) auf zwei Arten"
              },
              "typeHint": "Term-Feld, Auswahl Weg",
              "digital": "gut mit ln im Term-Feld",
              "level": "eA"
            }
          ]
        },
        {
          "id": "k12-streifzug-die-ableitung-der-umkehrfunktion",
          "number": "",
          "title": "Streifzug: Die Ableitung der Umkehrfunktion",
          "blocks": [
            {
              "id": "umkehrabl-formel",
              "title": "Steigung der Umkehrfunktion: Kehrwert und g′(x) = 1/f′(g(x))",
              "description": "Berührpunkte P(x₀ | y₀) und Q(y₀ | x₀), Steigungen m und 1/m, Formel einsetzen und vereinfachen.",
              "coverage": "new",
              "levels": {
                "1": "x² an x₀ = 2 und √x an y₀ = 4",
                "2": "x³ und ³√x",
                "3": "e^x an x₀ = 1 und ln an y₀ = e, allgemein g′(x)"
              },
              "typeHint": "mehrschrittig: Zahlfelder f′(x₀), Kehrwert, Term-Feld g′(x)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-2-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-funktionsbaukasten",
              "title": "Spiel: Funktionsbaukasten",
              "description": "Ein Zielgraph ist gegeben. Baue aus Bausteinen wie Verschieben, Strecken, e-Funktion und Logarithmus eine Kette, deren Graph genau auf dem Ziel liegt. In Stufe 1 siehst du den Graphen deiner Kette sofort.",
              "coverage": "new",
              "levels": {
                "1": "ein Funktionsbaustein mit Verschiebung oder Streckung, höchstens 3 Bausteine",
                "2": "Verschiebung vor und danach, bis zu 4 Bausteine",
                "3": "Spiegelung, zwei Funktionsbausteine, wenige Bausteine erlaubt"
              },
              "typeHint": "Spiel (Bausteinleiste mit Zahlwahl, Kette, Live-Graph gegen Zielgraph), allein am Tablet",
              "digital": "gut (gewertet wird die Funktion, jede Kette mit demselben Graphen zählt)",
              "entwurf": true
            },
            {
              "id": "knobel-qwachs-verdopplung",
              "title": "Wie lange, bis es sich verdoppelt?",
              "description": "Verdopplungs-, Halbwerts-, Verdreifachungs- oder Vervierfachungszeit mit ln berechnen, mit einer Faustregel (70, 110 bzw. 140 geteilt durch den Prozentsatz) vergleichen und begründen, woher die Regel kommt.",
              "coverage": "new",
              "levels": {
                "1": "Wachstum oder Abnahme um 4 bis 12 % pro Schritt: Verdopplung oder Halbierung, 70er-Regel",
                "2": "4 bis 15 % pro Schritt: Vervierfachung oder Abnahme auf ein Viertel, 140er-Regel",
                "3": "4 bis 15 % pro Schritt: Verdreifachung oder Abnahme auf ein Drittel, 110er-Regel"
              },
              "typeHint": "Zahlfelder mit Rundung (Taschenrechner), Auswahl im Satz, Auswahl der Begründung",
              "digital": "gut (WTR)",
              "entwurf": true
            },
            {
              "id": "knobel-qwachs-glocke",
              "title": "Der Hochpunkt der Glocke",
              "description": "Eine Funktion c · x^n · e^(−kx) mit der Produktregel ableiten, den Hochpunkt bestimmen und begründen, warum der Faktor mit e keine Nullstelle liefert bzw. warum x = 0 kein Hochpunkt ist.",
              "coverage": "new",
              "levels": {
                "1": "x · e^(−kx), ein Hochpunkt",
                "2": "gerade Hochzahl, zweite Nullstelle von f′ bei x = 0 ist ein Tiefpunkt",
                "3": "ungerade Hochzahl, bei x = 0 kein Vorzeichenwechsel von f′"
              },
              "typeHint": "Termfeld mit e-Taste (jede gleichwertige Form), Zahlfelder (x-Wert, y-Wert gerundet mit Rechner), Auswahl der Begründung",
              "digital": "gut (WTR)",
              "entwurf": true
            },
            {
              "id": "knobel-qwachs-modell",
              "title": "Welches Wachstum ist es?",
              "description": "Aus einer Messreihe Differenzen (und bei begrenztem bzw. exponentiellem Wachstum deren Quotienten) berechnen, das passende Modell wählen und die Reihe fortsetzen oder die Grenze bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "gleichmäßig oder exponentiell (Faktor 2 oder 3)",
                "2": "exponentiell oder begrenzt, auch Abnahme auf eine Grenze",
                "3": "begrenzt oder logistisch, größte Änderung finden"
              },
              "typeHint": "Tabelle als Anzeige, Zahlfelder (Minus-Taste), Auswahl des Modells mit gezielter Rückmeldung je falscher Option",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qwachs-dgl",
              "title": "Wie die Funktion, so die Ableitung",
              "description": "Zeigen, dass c · e^(kx) die Gleichung f′ = k · f für jedes c erfüllt, zwei verschiedene Funktionen angeben und mit einem Anfangswert genau eine Funktion festlegen.",
              "coverage": "new",
              "levels": {
                "1": "f′ = f und Vielfache von e^x",
                "2": "f′ = k · f mit passender Hochzahl",
                "3": "zusätzlich f(0) vorgegeben, genau eine Funktion"
              },
              "typeHint": "Termfeld mit e-Taste, Zahlenlücken in der Formel mit Bedingung (c ungleich 0 und 1, zwei verschiedene), Auswahl der Begründung",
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
      "id": "k12-kapitel-3",
      "number": "3",
      "title": "Integralrechnung",
      "sections": [
        {
          "id": "k12-3-1-von-der-aenderungsrate-zur-funktion",
          "number": "3.1",
          "title": "Von der Änderungsrate zur Funktion",
          "blocks": [
            {
              "id": "bestand-flaeche-lesen",
              "title": "Orientierten Flächeninhalt unter geradlinigen Graphen bestimmen",
              "description": "Aus dem Graphen einer Änderungsrate die Bedeutung eines Kästchens (Größe und Einheit) angeben und die Teilflächen über einem Intervall mit Vorzeichen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Rate stückweise konstant, nur positive Werte",
                "2": "Dreiecke und Trapeze, ein Stück unterhalb der Achse",
                "3": "Wechsel der Richtung, Intervall beginnt mitten in einem Teilstück"
              },
              "typeHint": "mehrschrittig: Auswahl der Größe/Einheit, Zahlfelder je Teilfläche mit Vorzeichen (Tabelle), Gesamtwert (Bruch/Dezimalzahl)",
              "digital": "gut (Graph als coord.lines, Teilflächen als Polygone)"
            },
            {
              "id": "bestand-endbestand",
              "title": "Änderung und Bestand zu einem Zeitpunkt aus Anfangsbestand und Rate bestimmen",
              "description": "Gesamtänderung über ein Intervall, Zunahme oder Abnahme, Bestand = Anfangsbestand + orientierter Flächeninhalt; Bestandswerte zu mehreren Zeitpunkten; Bestand kann nicht negativ werden.",
              "coverage": "new",
              "levels": {
                "1": "ein Zeitpunkt, Rate konstant",
                "2": "Tabelle mit vier Zeitpunkten, Zu- und Abfluss in einem Graphen",
                "3": "Bestand darf nicht negativ werden (Tank leer), Zeitpunkt bis zur Leere"
              },
              "typeHint": "mehrschrittig: Zahlfelder (Änderung, Bestand je Zeitpunkt, Tabelle ≤ 4 Spalten), Auswahl „zugenommen/abgenommen“",
              "digital": "gut"
            },
            {
              "id": "bestand-extremzeitpunkt",
              "title": "Zeitpunkt des größten oder kleinsten Bestands und der stärksten Änderung",
              "description": "Wo die Rate das Vorzeichen wechselt, ist der Bestand extremal; der Bestand nimmt dort am stärksten zu, wo die Rate am größten ist; zwei Raten (Zufluss, Abfluss) in einem Koordinatensystem.",
              "coverage": "new",
              "levels": {
                "1": "eine Rate, Zeitpunkt des Vorzeichenwechsels",
                "2": "größter Bestand mit Anfangsbestand, stärkste Zu- und Abnahme (Verwechslung mit Vorzeichenwechsel)",
                "3": "Zufluss und Abfluss, Schnittstelle der Graphen als Extremzeitpunkt, Bestand dort"
              },
              "typeHint": "Auswahl und Zahlfeld (Zeitpunkt, Bestand)",
              "digital": "gut"
            },
            {
              "id": "bestand-weg-ort",
              "title": "Ort und zurückgelegter Weg aus einem Geschwindigkeits-Zeit-Graphen",
              "description": "Orientierter Flächeninhalt = Ortsänderung, gesamter Flächeninhalt = Weg; Bewegung vor und zurück.",
              "coverage": "new",
              "levels": {
                "1": "nur vorwärts, Weg = Ortsänderung",
                "2": "eine Rückwärtsphase",
                "3": "Startposition ≠ 0, Zeitpunkt der Rückkehr zum Start"
              },
              "typeHint": "mehrschrittig: Zahlfelder je Teilintervall (Ort, Weg), Vorzeichen als Auswahl",
              "digital": "gut"
            },
            {
              "id": "bestand-verlauf-zuordnen",
              "title": "Rate-Graph und Bestands-Graph einander zuordnen",
              "description": "Zu einem Graphen der Änderungsrate den zugehörigen Bestandsverlauf (stückweise linear) wählen und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "Rate konstant positiv bzw. null",
                "2": "Rate wechselt das Vorzeichen",
                "3": "zwei ähnliche Kandidaten, die sich nur im Anfangsbestand oder in der Steilheit unterscheiden"
              },
              "typeHint": "Grafik-Kärtchen (coord mit Linienzügen, `choice`)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-3-2-das-integral",
          "number": "3.2",
          "title": "Das Integral",
          "blocks": [
            {
              "id": "riemann-naeherung-rechnen",
              "title": "Rechtecksumme einer Treppenfunktion und Näherung mit n Teilintervallen berechnen",
              "description": "Aus einer gezeichneten Treppenfunktion Breiten und Höhen lesen und die Summe bilden; dann für eine Funktion Δx und die Höhen f(xᵢ) bestimmen (Untersumme und Obersumme).",
              "coverage": "new",
              "levels": {
                "1": "gezeichnete Treppenfunktion, Breite, Höhe, Inhalt je Stufe",
                "2": "x² auf [0; 2], n = 4, Unter- und Obersumme",
                "3": "andere Funktion und Intervall, fallende Funktion (Randpunkte wählen); mit Taschenrechner e^x auf [0; 2]"
              },
              "typeHint": "mehrschrittig: Zahlfelder Δx, Höhen (Tabelle), Summe; ohne Taschenrechner bei Potenzfunktionen, mit Taschenrechner (Rundung) bei e^x",
              "digital": "gut (coord mit Polygonen)"
            },
            {
              "id": "riemann-unter-ober",
              "title": "Untersumme und Obersumme unterscheiden",
              "description": "Bei einer monotonen Funktion erkennen, welche Treppenfunktion von unten und welche von oben annähert; Ungleichung Untersumme ≤ Integral ≤ Obersumme.",
              "coverage": "new",
              "levels": {
                "1": "steigende Funktion, zwei Bilder",
                "2": "fallende Funktion, Vergleich der Summen",
                "3": "Funktion mit Hoch- und Tiefpunkt: Höhen an Minimum- bzw. Maximumstellen, nicht an Intervallrändern"
              },
              "typeHint": "Grafik-Kärtchen zuordnen, Mehrfachauswahl Aussagen",
              "digital": "gut"
            },
            {
              "id": "riemann-verfeinern",
              "title": "Näherungen verfeinern und den Grenzwert schätzen",
              "description": "Aus einer Tabelle (Anzahl der Abschnitte, Untersumme, Obersumme) erkennen, dass die Differenz kleiner wird, und den Grenzwert eingrenzen.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle lesen, Differenz bilden",
                "2": "Grenzwert auf eine Dezimale eingrenzen",
                "3": "Aussage „nach Verdopplung halbiert sich die Differenz“ prüfen"
              },
              "typeHint": "Tabelle mit Zahlfeldern (Differenz), Zahlfeld Grenzwert (Dezimalzahl, Rundungsstelle genannt), Auswahl Aussagen",
              "digital": "gut"
            },
            {
              "id": "integral-schreibweise",
              "title": "Integralschreibweise lesen und anwenden",
              "description": "Obere Grenze, untere Grenze, Integrand und Integrationsvariable benennen; zu einer gefärbten Fläche das Integral aufschreiben.",
              "coverage": "new",
              "levels": {
                "1": "Teile benennen, Grenzen aus dem Bild ablesen",
                "2": "Fläche über [−2; 1] zu x² + 1 aufstellen, Wert geometrisch bei linearem f",
                "3": "Fläche unterhalb der Achse (Vorzeichen), Integrand als Summe in Klammern, Variable t statt x"
              },
              "typeHint": "Formel-Baustein ∫ₐᵇ f(x) dx mit Lücken (Grenzen, Integrand), Zuordnung Namen",
              "digital": "gut (Formel-Baustein mit `\\int`)"
            },
            {
              "id": "integral-geometrisch",
              "title": "Integral mit Rechtecken, Dreiecken und Trapezen bestimmen",
              "description": "Bei geradlinigen Graphen den Wert aus Flächeninhalten ablesen (orientiert).",
              "coverage": "new",
              "levels": {
                "1": "∫ einer Konstanten bzw. f(x) = x von 0 bis b",
                "2": "lineare Funktion mit Nullstelle im Intervall",
                "3": "Betragsfunktion und Funktion aus zwei Teilstücken"
              },
              "typeHint": "mehrschrittig: Zahlfelder je Teilfläche, Gesamtwert",
              "digital": "gut (Graph als coord.lines, Teilflächen als Polygone)"
            },
            {
              "id": "integral-teilflaechen",
              "title": "Integral aus gegebenen Teilflächeninhalten und mit Symmetrie bestimmen",
              "description": "Zu einem Graphen sind die Inhalte der Teilflächen angegeben (zwischen den Nullstellen); das Integral über verschiedene Intervalle zusammensetzen; Punkt- und Achsensymmetrie.",
              "coverage": "new",
              "levels": {
                "1": "Intervall mit einer Teilfläche oberhalb",
                "2": "Intervall über zwei Nullstellen mit Ausgleich, Gesamtintegral",
                "3": "Punktsymmetrie zum Ursprung (Integral über [−a; a] ist 0) und Achsensymmetrie, Aussage „Integral gleich null“"
              },
              "typeHint": "Zahlfelder je Intervall, Vorzeichen je Teilfläche als Auswahl",
              "digital": "gut (coord.areas, Teilflächen beschriftet)"
            }
          ]
        },
        {
          "id": "k12-3-3-der-hauptsatz-der-differenzial-und-integralrechnung",
          "number": "3.3",
          "title": "Der Hauptsatz der Differenzial- und Integralrechnung",
          "blocks": [
            {
              "id": "hauptsatz-stammfkt-pruefen",
              "title": "Eine Stammfunktion durch Ableiten prüfen",
              "description": "Welche der gegebenen Funktionen ist eine Stammfunktion von f? Ableiten, mit f vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 3x² mit x³, x³ + 5, 3x³",
                "2": "ganzrationale Funktion mit mehreren Gliedern und konstanter Verschiebung",
                "3": "f(x) = (x + 1)e^x mit x·e^x (Produktregel)"
              },
              "typeHint": "mehrschrittig: Term-Feld der Ableitung einer Kandidatin, Mehrfachauswahl unter drei bis vier Funktionen",
              "digital": "gut"
            },
            {
              "id": "hauptsatz-integral-einsetzen",
              "title": "Integral mit gegebener Stammfunktion berechnen (Einsetzen der Grenzen)",
              "description": "F(b) − F(a) in geordneten Schritten, auch mit negativen Zahlen und Brüchen; Schreibweise [F(x)]ₐᵇ.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 2x, F(x) = x², Grenzen 0 und 4",
                "2": "negative Grenzen, F(x) = −1/x bzw. x³/3",
                "3": "F(x) = −(1/3)e^(−3x) bzw. −cos(x), Ergebnis als exakter Term"
              },
              "typeHint": "mehrschrittig: Zahlfelder F(b), F(a), Differenz (Bruch)",
              "digital": "gut"
            },
            {
              "id": "hauptsatz-anfangswert",
              "title": "Stammfunktion mit vorgegebenem Funktionswert bestimmen",
              "description": "Aus F(x) = Stammfunktion + c die Konstante c aus F(x₀) = y₀ ermitteln.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 4x³, F(1) = 10",
                "2": "f(x) = eˣ bzw. −3 sin(x) mit F(0) bzw. F(π)",
                "3": "f(x) = 2/x², F(1) = −1 (Konstante mit negativem Anteil)"
              },
              "typeHint": "mehrschrittig: Term-Feld Stammfunktion (bis auf Konstante), Zahlfeld c, Term-Feld F",
              "digital": "gut"
            },
            {
              "id": "hauptsatz-graph-f-und-stammfkt",
              "title": "Graphen von f und einer Stammfunktion F lesen und zeichnen",
              "description": "Aus dem Graphen von f Aussagen über F: Extremstellen von F bei Nullstellen von f mit Vorzeichenwechsel, Monotonie, Wendestellen von F bei Extremstellen von f; Graph von F zuordnen; Graph einer Stammfunktion zeichnen.",
              "coverage": "new",
              "levels": {
                "1": "Nullstellen von f ablesen = waagerechte Tangente von F",
                "2": "Graph von F aus vier Kärtchen zuordnen, Monotonie in Intervallen",
                "3": "Graph von F zeichnen (jede Verschiebung richtig), Aussagen zu F(b) − F(a)"
              },
              "typeHint": "Mehrfachauswahl Aussagen (wahr/falsch), Grafik-Kärtchen (`choice`), Kurve ziehen bis auf Verschiebung",
              "digital": "gut"
            },
            {
              "id": "hauptsatz-begruendung",
              "title": "Den Hauptsatz anschaulich begründen",
              "description": "Bewegung einer Kugel: Der orientierte Flächeninhalt unter v ist die Positionsänderung s(b) − s(a); Schritte der Begründung ordnen bzw. in einem Lückentext ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Lückentext zu s′ = v",
                "2": "Reihenfolge der Begründung mit Treppenfunktion",
                "3": "Warum die Konstante keine Rolle spielt (G(b) − G(a) = F(b) − F(a))"
              },
              "typeHint": "Schritte ordnen (`sort`), Lückentext mit Auswahlfeldern",
              "digital": "gut"
            },
            {
              "id": "hauptsatz-sachkontext",
              "title": "Integral im Sachzusammenhang deuten und Bestand berechnen",
              "description": "Bedeutung von ∫ₐᵇ f(t) dt für Geschwindigkeit, Produktionsrate, Wachstumsgeschwindigkeit; Bestand = Anfangsbestand + Integral.",
              "coverage": "new",
              "levels": {
                "1": "Radfahrer, v in m/s, Integral von 0 bis 8",
                "2": "Produktionsrate in t/h, Wassertank mit Anfangsbestand",
                "3": "Wachstumsgeschwindigkeit eines Baumes mit e^(−kt), Höhe nach 10 Jahren (TR, Rundungsvorgabe)"
              },
              "typeHint": "Auswahl der Deutung, mehrschrittig: Term-Feld Stammfunktion, Zahlfeld Integral (exakt/gerundet), Zahlfeld Bestand",
              "digital": "gut (mit TR bei e-Funktion)"
            },
            {
              "id": "integral-obere-grenze",
              "title": "Integral mit variabler oberer Grenze: Term und Gleichung",
              "description": "∫₀ᵗ f als Term in t (geometrisch bzw. mit Hauptsatz); die Grenze aus dem Wert des Integrals bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "∫₀ᵗ 3 dx, ∫₀ᵗ (x + 1) dx",
                "2": "∫₀ᶻ x dx = 18 (z > 0), ∫₁ᶻ 4x dx = 30",
                "3": "∫₀ᶻ 3eˣ dx = 6 (exakter Wert mit ln)"
              },
              "typeHint": "mehrschrittig: Term-Feld in t bzw. z, Gleichung (Zahlfeld)",
              "digital": "gut"
            },
            {
              "id": "hauptsatz-integral-vs-stammfkt",
              "title": "Integralfunktion und Stammfunktion unterscheiden (Mindestumfang)",
              "description": "Jede Integralfunktion J_a(x) = ∫ₐˣ f(t) dt ist eine Stammfunktion von f, aber nicht jede Stammfunktion ist eine Integralfunktion; J_a(x) = F(x) − F(a).",
              "coverage": "new",
              "levels": {
                "1": "Welche Terme sind Stammfunktionen von 3x², zu welcher unteren Grenze gehört x³ − 27",
                "2": "J_a(x) = F(x) − F(a) bilden",
                "3": "Entscheiden, ob ein gegebener Term eine Integralfunktion ist (hat er eine Nullstelle?)"
              },
              "typeHint": "mehrschrittig: Mehrfachauswahl Stammfunktionen, Zahlfeld untere Grenze, Term-Feld J_a(x), Auswahl ja/nein mit Begründung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-3-4-bestimmen-von-stammfunktionen",
          "number": "3.4",
          "title": "Bestimmen von Stammfunktionen",
          "blocks": [
            {
              "id": "stammf-potenz",
              "title": "Stammfunktion von Potenzfunktionen",
              "description": "x^n mit natürlichem n (einschließlich Faktor), auch mit negativem Exponenten (1/x², 1/x³).",
              "coverage": "new",
              "levels": {
                "1": "x², x⁵, 3x, 2",
                "2": "5x², 4x³ + 3x⁴",
                "3": "1/x², 3/x³ und 1/(2x⁴) (negative Exponenten, Vorzeichen)"
              },
              "typeHint": "Term-Feld mit Potenzen und Brüchen (`powers`, `fraction`), Stammfunktion bis auf Konstante",
              "digital": "gut"
            },
            {
              "id": "stammf-grundfunktionen",
              "title": "Stammfunktion bei Summen mit e^x, sin(x), cos(x)",
              "description": "Summen- und Faktorregel mit Potenzen, eˣ, sin, cos; Brüche als Faktoren.",
              "coverage": "new",
              "levels": {
                "1": "2eˣ + 1",
                "2": "3cos(x) − x, (1/3)eˣ − x²/2",
                "3": "sin(x) − 2/x², x²/2 + sin(x)/4"
              },
              "typeHint": "Term-Feld (`exp`, `trig`, `powers`), bis auf Konstante",
              "digital": "gut"
            },
            {
              "id": "stammf-umformen-summe",
              "title": "Funktionsterm vor dem Integrieren als Summe schreiben",
              "description": "Brüche auseinanderziehen ((x + 2)/x³), einfache Klammern ausmultiplizieren, Potenzgesetze; dann Stammfunktion.",
              "coverage": "new",
              "levels": {
                "1": "(x + 2)/x³",
                "2": "(x³ + 1)/(2x²)",
                "3": "(1 + x + x³)/(3x³), (x² + x)/(2x⁵)"
              },
              "typeHint": "mehrschrittig: Term-Feld Summe (Form „ohne Bruch“), Term-Feld Stammfunktion",
              "digital": "gut"
            },
            {
              "id": "stammf-wurzel",
              "title": "Stammfunktion von Wurzelfunktionen",
              "description": "√x, k·√x und 1/√x als Potenzen mit Bruchexponent (x^(1/2) → (2/3)x^(3/2)).",
              "coverage": "new",
              "levels": {
                "1": "√x",
                "2": "(2/5)√x, 6√x",
                "3": "1/√x und √x − 1 mit Summe"
              },
              "typeHint": "mehrschrittig: Term-Feld Potenzschreibweise (`roots`), Term-Feld Stammfunktion",
              "digital": "gut"
            },
            {
              "id": "stammf-linear-potenz",
              "title": "Lineare Substitution bei Potenzen und Brüchen",
              "description": "(ax + b)ⁿ und 1/(ax + b)ⁿ (n ≥ 2), 1/√(ax + b): Stammfunktion durch Teilen durch die innere Ableitung a.",
              "coverage": "new",
              "levels": {
                "1": "(x − 1)³, (2x + 1)²",
                "2": "(3x − 1)², 3/(1 − 5x)⁴",
                "3": "(2/3)(5 − 4x)⁴, 7/√(3x + 1)"
              },
              "typeHint": "mehrschrittig: Zahlfeld a, Term-Feld Stammfunktion",
              "digital": "gut"
            },
            {
              "id": "stammf-linear-exp-trig",
              "title": "Lineare Substitution bei e-Funktionen, sin und cos",
              "description": "e^(ax + b), sin(ax + b), cos(ax + b) mit Faktor, negativem und gebrochenem a, π im Argument.",
              "coverage": "new",
              "levels": {
                "1": "e^(2x), e^(−x), sin(2x), cos(3x)",
                "2": "e^(4x − 1), (2/5)e^(2 − 5x), 2sin(πx)",
                "3": "(1/5)e^(x/2), 2e^(−x/3), 4cos(x/2 − 1)"
              },
              "typeHint": "mehrschrittig: Zahlfeld a, Term-Feld (`exp`, `trig`, `pi`)",
              "digital": "gut"
            },
            {
              "id": "stammf-probe-fehler",
              "title": "Probe: Substitution erkennen und Fehler beim Bilden einer Stammfunktion finden",
              "description": "Entscheiden, ob die innere Funktion linear ist; Rechenzeilen mit typischen Fehlern (Faktor 1/a vergessen, Exponent nicht erhöht, Vorzeichen bei cos, Vorzeichenfehler beim Einsetzen negativer Grenzen) prüfen.",
              "coverage": "new",
              "levels": {
                "1": "bei welchen Funktionen ist die innere Funktion linear?",
                "2": "Fehlersuche bei Stammfunktionen",
                "3": "Fehlersuche in einer Rechnung mit Grenzen"
              },
              "typeHint": "Mehrfachauswahl „anwendbar“, Fehlersuche (Auswahl der falschen Zeile, Auswahl der Fehlerart), Term-Feld Korrektur",
              "digital": "gut"
            },
            {
              "id": "integral-rechenregeln",
              "title": "Rechenregeln für Integrale nutzen",
              "description": "Faktor herausziehen, Summen aufteilen, Intervall zerlegen (∫ₐᶜ = ∫ₐᵇ + ∫ᵇᶜ), Grenzen vertauschen.",
              "coverage": "new",
              "levels": {
                "1": "Faktorregel und Summenregel bei gegebenen Integralwerten",
                "2": "Intervall zerlegen, Grenzen vertauschen",
                "3": "∫₀¹(x − 2g) + 2∫₀¹ g bei unbekanntem g(x), das nicht integriert werden muss"
              },
              "typeHint": "Zahlfeld (Wert), Auswahl der benutzten Regel, Formel-Baustein mit Lücken",
              "digital": "gut"
            },
            {
              "id": "integral-berechnen",
              "title": "Integral berechnen: Stammfunktion bilden und Grenzen einsetzen",
              "description": "Ganze Kette für einzelne Grundfunktionen und Summen aus Potenzen, e^x, sin, cos, Wurzel und Brüchen.",
              "coverage": "new",
              "levels": {
                "1": "ein Summand: ∫₁³ 3x² dx, ∫₀^π sin(x) dx",
                "2": "Summen: ∫₀² (3x² − eˣ) dx, ∫₁⁴ (√x − 1) dx",
                "3": "∫₁⁵ 3/x³ dx, ∫₁² (1/√x + 1/x²) dx"
              },
              "typeHint": "mehrschrittig: Term-Feld Stammfunktion, Wertfelder F(b), F(a), Wert (Bruch, exakter Term mit e, π, √)",
              "digital": "gut"
            },
            {
              "id": "integral-linear-berechnen",
              "title": "Integral mit linearer innerer Funktion berechnen",
              "description": "Wie `integral-berechnen`, aber mit (ax + b) im Argument bzw. in der Basis.",
              "coverage": "new",
              "levels": {
                "1": "∫₀¹ e^(2x) dx",
                "2": "∫₀^π sin(3x − π) dx, ∫₃⁴ 2/(x + 1)³ dx",
                "3": "∫₁⁴ 3/(2x − 1)² dx, ∫₋₁¹ (1/5)e^(x/2) dx"
              },
              "typeHint": "mehrschrittig: Zahlfeld a, Term-Feld Stammfunktion, Wertfelder",
              "digital": "gut"
            },
            {
              "id": "stammf-ln",
              "title": "ln als Stammfunktion von 1/x und 1/(ax + b)",
              "description": "F(x) = ln(x) und c/x → c·ln(x); (1/a)·ln(ax + b); Summen mit x^n, ohne Betragsstriche (Definitionsbereich x > 0 bzw. ax + b > 0).",
              "coverage": "new",
              "levels": {
                "1": "1/x, 3/x",
                "2": "x + 1/x, 1/(2x + 5)",
                "3": "1/x + 1/x², 3/(2x − 1)"
              },
              "typeHint": "mehrschrittig: Zahlfeld a, Term-Feld mit `ln`, Auswahl Definitionsbereich",
              "digital": "gut",
              "level": "eA"
            },
            {
              "id": "integral-ln-berechnen",
              "title": "Integrale mit 1/x bestimmen (exakter ln-Wert)",
              "description": "Grenzen einsetzen, ln(1) = 0 und ln(e) = 1 nutzen; Ergebnis als exakter Term.",
              "coverage": "new",
              "levels": {
                "1": "∫₁ᵉ 1/x dx",
                "2": "∫₁⁵ 3/x dx = 3 ln(5)",
                "3": "∫₁ᵉ (1/x + 1/x²) dx und ∫₃⁴ 2/(x + 1) dx"
              },
              "typeHint": "mehrschrittig: Term-Feld Stammfunktion, Term-Feld Wert (`ln`, `exact`)",
              "digital": "gut (ohne TR)",
              "level": "eA"
            }
          ]
        },
        {
          "id": "k12-3-5-integral-und-flaecheninhalt",
          "number": "3.5",
          "title": "Integral und Flächeninhalt",
          "blocks": [
            {
              "id": "flinhalt-orient-gesamt",
              "title": "Orientierter und gesamter Flächeninhalt unterscheiden",
              "description": "Aussagen zu Fläche oberhalb, unterhalb und mit Vorzeichenwechsel: Wann ist das Integral negativ, wann gleich dem Flächeninhalt, wann ist der Betrag nötig?",
              "coverage": "new",
              "levels": {
                "1": "Fläche oberhalb bzw. unterhalb",
                "2": "Vorzeichenwechsel in der Mitte",
                "3": "Integral = 0, Flächeninhalt ≠ 0"
              },
              "typeHint": "Mehrfachauswahl Aussagen, Auswahl „A = ∫, −∫ oder Summe der Beträge“ zu Bildern",
              "digital": "gut (coord.areas)"
            },
            {
              "id": "flinhalt-ausdruecke",
              "title": "Flächen durch Integrale ausdrücken und Ausdrücke prüfen",
              "description": "In einem Bild mit Graphen von f und g und markierten Teilflächen A₁ … A₄ die beschriebene Fläche als Summe oder Differenz von Teilflächen ausdrücken; Aussagen mit Integralen auf Richtigkeit prüfen (Grenzen, Reihenfolge f − g, Symmetrie).",
              "coverage": "new",
              "levels": {
                "1": "Fläche zwischen f und Achse, mehrere Teile",
                "2": "Fläche zwischen f und g",
                "3": "Aussagen mit Symmetrie, Reihenfolge und Betrag prüfen"
              },
              "typeHint": "Zuordnen (Beschreibung → Ausdruck), Fehlersuche (richtig/falsch je Zeile, Fehlerart)",
              "digital": "gut (coord.areas mit Beschriftung)"
            },
            {
              "id": "flinhalt-achse-intervall",
              "title": "Fläche zwischen Graph und x-Achse über einem Intervall",
              "description": "Mit Vorzeichenwechsel im Intervall: Nullstellen suchen, Teilintervalle, Teilintegrale, Beträge, Summe.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x − 1 auf [0; 3] bzw. x² − 1 auf [−2; 2]",
                "2": "x² − 2x auf [−1; 3]",
                "3": "x³ − x auf [−1; 2]"
              },
              "typeHint": "mehrschrittig: Auswahl der Teilintervalle, Zahlfelder je Teilintegral, Zahlfeld Gesamtfläche (Bruch)",
              "digital": "gut (coord.areas)"
            },
            {
              "id": "flinhalt-achse-nullstellen",
              "title": "Fläche, die der Graph mit der x-Achse einschließt",
              "description": "Ohne gegebenes Intervall: die Nullstellen begrenzen die Fläche; Symmetrie ausnutzen.",
              "coverage": "new",
              "levels": {
                "1": "3x² − 3, −x² + 4x",
                "2": "0,5x² − 3x, (x − 1)(x + 2)",
                "3": "x⁴ − 4x² (zwei Teilflächen), 5x⁴ − 80"
              },
              "typeHint": "mehrschrittig: Auswahl Intervall, Term-Feld Stammfunktion, Zahlfeld Fläche",
              "digital": "gut"
            },
            {
              "id": "flinhalt-zwischen-graphen",
              "title": "Fläche zwischen zwei Graphen (zwei Schnittstellen oder senkrechte Begrenzung)",
              "description": "Schnittstellen bestimmen bzw. Reihenfolge im Intervall prüfen, Differenzfunktion bilden, Integral berechnen.",
              "coverage": "new",
              "levels": {
                "1": "x² und 9; x² und x",
                "2": "Parabel und Gerade, Parabel und Parabel",
                "3": "senkrechte Geraden x = a, x = b; 1/x² und x/8, 1/√x und x"
              },
              "typeHint": "mehrschrittig: Zahlfelder Schnittstellen bzw. Auswahl „welcher Graph liegt oben“, Term-Feld f − g, Zahlfeld A",
              "digital": "gut (coord.areas)"
            },
            {
              "id": "flinhalt-zwischen-mehrere",
              "title": "Fläche zwischen Graphen mit mehr als zwei Schnittstellen",
              "description": "Teilintervalle, Betrag je Teilfläche, Summe (Graphen schneiden sich in drei Stellen).",
              "coverage": "new",
              "levels": {
                "1": "Schnittstellen gegeben",
                "2": "Schnittstellen aus Gleichung, symmetrischer Fall",
                "3": "ungleiche Teilflächen, Auswahl f − g oder g − f je Teilintervall"
              },
              "typeHint": "mehrschrittig: Zahlfelder Schnittstellen, Teilflächen, Gesamtfläche (Bruch)",
              "digital": "gut"
            },
            {
              "id": "flinhalt-exp-trig",
              "title": "Flächen mit e^x, sin(x) und cos(x)",
              "description": "Flächeninhalte, bei denen der Integrand Exponential- oder trigonometrische Funktion ist; Ergebnis exakt, bei Wunsch mit Taschenrechner gerundet.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = eˣ − 1 auf [0; 2]",
                "2": "sin(x) auf [0; π] und [0; 2π] (Betrag)",
                "3": "sin(x) und cos(x) + 1 auf [π; 2π]"
              },
              "typeHint": "mehrschrittig: Term-Feld Stammfunktion (`exp`, `trig`, `pi`), Term-Feld exakter Wert bzw. Zahlfeld A (Rundungsstelle genannt)",
              "digital": "gut"
            },
            {
              "id": "flinhalt-parameter",
              "title": "Flächeninhalt in Abhängigkeit von einem Parameter",
              "description": "A(t) als Term bestimmen, t aus einem gegebenen Flächeninhalt berechnen; Fläche halbieren mit einer senkrechten Geraden.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = t/x² auf [1; 2], A(t) = t/2, A = 8",
                "2": "Fläche zwischen x² und −x² auf [−t; t]",
                "3": "Parabel 6x − x² mit der Achse, Gerade x = t halbiert die Fläche"
              },
              "typeHint": "mehrschrittig: Term-Feld A(t), Gleichung bzw. Zahlfeld t; in Stufe 3 Prüfung einer Halbierung",
              "digital": "gut"
            },
            {
              "id": "flinhalt-sachkontext",
              "title": "Flächeninhalte im Sachzusammenhang (Querschnitt, Beet, Volumen)",
              "description": "Querschnittsfläche in m², Volumen = Querschnitt · Länge in m³, Einheiten in jeder Rechnung.",
              "coverage": "new",
              "levels": {
                "1": "Beet bzw. Bogen mit f(x) = 4 − x² (Maße in m)",
                "2": "Graben mit Wasserlinie, Volumen bei gegebener Länge",
                "3": "Querschnitt zwischen zwei Graphen (Damm), Menge aus Fläche und Länge"
              },
              "typeHint": "mehrschrittig: Term-Feld Stammfunktion, Zahlfeld Fläche mit Einheit, Zahlfeld Volumen",
              "digital": "gut (coord.areas)"
            },
            {
              "id": "flinhalt-ln-flaeche",
              "title": "Fläche unter Graphen mit 1/x",
              "description": "Integrale mit ln, Fläche zwischen 1/x und einer Geraden bzw. Konstanten; Ergebnis exakt.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 3/x über [2; 5]",
                "2": "f(x) = 1/x − 2 auf [1; 2]",
                "3": "f(x) = 1/x und g(x) = x/e auf [1; e]"
              },
              "typeHint": "mehrschrittig: Term-Feld Stammfunktion (`ln`), Term-Feld exakter Wert (`exact`)",
              "digital": "gut (ohne TR)",
              "level": "eA"
            }
          ]
        },
        {
          "id": "k12-3-6-integralfunktionen",
          "number": "3.6",
          "title": "Integralfunktionen",
          "blocks": [
            {
              "id": "intfkt-wert-bestimmen",
              "title": "Funktionswerte einer Integralfunktion bestimmen",
              "description": "J_u(x) für einzelne x aus dem Graphen von f (orientierter Flächeninhalt), auch links von u.",
              "coverage": "new",
              "levels": {
                "1": "f(t) = t, J₀ für x = 1; 2; 3; 4",
                "2": "J₁(x) mit Werten links von 1",
                "3": "f aus geradlinigen Teilstücken mit Vorzeichenwechsel"
              },
              "typeHint": "Tabelle mit Zahlfeldern (≤ 5 Spalten)",
              "digital": "gut"
            },
            {
              "id": "intfkt-term-bilden",
              "title": "Term einer Integralfunktion bestimmen",
              "description": "J_u(x) = F(x) − F(u) mit Hauptsatz; Term-Feld in x.",
              "coverage": "new",
              "levels": {
                "1": "f(t) = t², u = 0",
                "2": "f(t) = t², u = 2; f(t) = eᵗ + 1, u = 0",
                "3": "f(t) = sin(2t), u = π/2"
              },
              "typeHint": "mehrschrittig: Term-Feld F, Term-Feld F(u), Term-Feld J_u(x) (`exp`, `trig`, `pi`)",
              "digital": "gut"
            },
            {
              "id": "intfkt-stammfkt-vergleich",
              "title": "Integralfunktion oder nur Stammfunktion?",
              "description": "J_u′ = f; entscheiden, ob eine Stammfunktion F eine Integralfunktion ist (genau dann, wenn F eine Nullstelle hat); Anzahl möglicher unterer Grenzen.",
              "coverage": "new",
              "levels": {
                "1": "Graphen von F, Nullstelle ja/nein",
                "2": "F(x) = ½x² + c mit verschiedenen c",
                "3": "Stammfunktion, die die x-Achse nicht schneidet"
              },
              "typeHint": "Mehrfachauswahl, Zahlfeld Anzahl bzw. untere Grenze, Auswahl Begründung",
              "digital": "gut"
            },
            {
              "id": "intfkt-graph-lesen",
              "title": "Graph von f und Integralfunktion J_u lesen",
              "description": "Aussagen über J_u aus dem Graphen von f: Nullstellen von J_u, Monotonie, Extremstellen, Wendestellen; Graph von J_u zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "f positiv/negativ → J steigt/fällt",
                "2": "Extremstelle von J bei Vorzeichenwechsel von f, Graph zuordnen",
                "3": "Wendestellen von J, Aussagen zu Werten und Intervallen"
              },
              "typeHint": "Mehrfachauswahl wahr/falsch, Grafik-Kärtchen, Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "intfkt-extremstelle",
              "title": "Extremstelle einer Integralfunktion bestimmen",
              "description": "Bei f(t) = Term: Nullstelle mit Vorzeichenwechsel von f, Art (Maximum/Minimum), Wert J_u an dieser Stelle.",
              "coverage": "new",
              "levels": {
                "1": "f(t) = 2 − t",
                "2": "f(t) = t² − 4t",
                "3": "f(t) = (1 − t)e^(−t), Wert exakt"
              },
              "typeHint": "mehrschrittig: Zahlfeld Stelle, Auswahl Art, Zahlfeld bzw. Term-Feld Wert",
              "digital": "gut"
            },
            {
              "id": "intfkt-bestand-sachkontext",
              "title": "Bestandsfunktion im Sachzusammenhang",
              "description": "B(x) = B₀ + ∫₀ˣ f(t) dt: Term für Weg, Höhe, Menge; Zeitpunkte, Extremwerte.",
              "coverage": "new",
              "levels": {
                "1": "Zug bremst, v(t) = 30 − 0,5t, Weg s(x)",
                "2": "Wellenbad, Wasserhöhe mit Anfangswert",
                "3": "Fallschirmsprung, Wirkstoffmenge im Körper"
              },
              "typeHint": "mehrschrittig: Term-Feld Bestandsfunktion (`exp`, `trig`), Zahlfelder Zeit/Wert (TR mit Rundung nur bei e-Gleichung)",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-3-7-rotationskoerper-und-ihr-volumen",
          "number": "3.7",
          "title": "Rotationskörper und ihr Volumen",
          "blocks": [
            {
              "id": "rotation-koerper-deuten",
              "title": "Welcher Körper entsteht? Körper und Integral deuten",
              "description": "Rechteck, Dreieck, Halbkreis, Trapez, ringförmige Flächen um die x-Achse; Körper aus einem gegebenen Integral V = π∫ … beschreiben, Auswirkung von 2f auf das Volumen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck → Zylinder, Dreieck → Kegel",
                "2": "Trapez → Kegelstumpf, Halbkreis → Kugel; π∫₀⁵ 2² dx",
                "3": "π∫₀² x² dx (Kegel), Hohlzylinder, Faktor k² bei Streckung"
              },
              "typeHint": "Zuordnen mit Grafik-Kärtchen (coord mit Flächen, Körper als Schrägbild), Auswahl, Zahlfelder (Radius, Höhe), Zahlfeld Faktor",
              "digital": "gut"
            },
            {
              "id": "rotation-zylindersumme",
              "title": "Volumen durch Zylinder annähern",
              "description": "Intervall in n gleich breite Streifen teilen, Radius f(xᵢ), Zylindervolumen π r² Δx, Summe der Zylinder.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = x auf [0; 3], n = 3",
                "2": "f(x) = x + 1 auf [0; 4], n = 4",
                "3": "Vergleich mit dem exakten Kegelvolumen, Differenz"
              },
              "typeHint": "mehrschrittig: Zahlfelder Δx, Radien (Tabelle), Summe als Vielfaches von π",
              "digital": "gut"
            },
            {
              "id": "rotation-formel-aufstellen",
              "title": "Volumenformel V = π∫(f(x))² dx aufstellen",
              "description": "Integrand quadrieren, Grenzen und Faktor π; typische Fehler: Wurzelterm, (f(x) − g(x))² statt f² − g².",
              "coverage": "new",
              "levels": {
                "1": "f(x) = √(x + 1), f(x) = 0,5x + 1",
                "2": "x² − 4, 2e^(−0,4x)",
                "3": "x√(4 − x), (x + 1)(x − 2)"
              },
              "typeHint": "Formel-Baustein mit Lücken (Grenzen, Integrand als Term), Term-Feld Integrand (ausmultipliziert)",
              "digital": "gut"
            },
            {
              "id": "rotation-volumen-berechnen",
              "title": "Volumen bei ganzrationaler, Wurzel-, gebrochenrationaler und e-Funktion berechnen",
              "description": "Integrand ausmultiplizieren, Stammfunktion, Volumen als exaktes Vielfaches von π.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = √(x + 1) auf [−1; 2], f(x) = 2 auf [0; 5]",
                "2": "−x² + 9 mit der x-Achse, √x auf [0; 8], x(x + 2) mit der x-Achse",
                "3": "1/x auf [1; 3], 2e^(−0,4x) auf [0; 5], 1/(x − 1)² auf [2; 5]"
              },
              "typeHint": "mehrschrittig: Term-Feld Integrand, Term-Feld Stammfunktion, Zahlfeld a im Ergebnis a·π (Bruch) bzw. Term-Feld exakt",
              "digital": "gut"
            },
            {
              "id": "rotation-zwischen-graphen",
              "title": "Volumen eines Hohlkörpers (Fläche zwischen zwei Graphen)",
              "description": "V = π∫(f² − g²) dx; Fehler der Form π∫(f − g)² dx erkennen; Sachkontext Glas, Schale.",
              "coverage": "new",
              "levels": {
                "1": "Zylinder minus Kegel (f konstant, g linear)",
                "2": "x² + 1 und x², 0,5x + 2 und 0,5x",
                "3": "x + 2 und √x auf [0; 4]; Glas in cm³"
              },
              "typeHint": "mehrschrittig: Auswahl der richtigen Formel, Term-Feld f² − g², Zahlfeld V (Vielfaches von π)",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-3-8-unbegrenzte-flaechen-uneigentliche-integrale",
          "number": "3.8",
          "title": "Unbegrenzte Flächen – uneigentliche Integrale",
          "blocks": [
            {
              "id": "uneigent-grenzwert",
              "title": "Unbegrenzte Fläche: Flächeninhalt bis z als Term und Grenzwert",
              "description": "Richtung der Unbegrenztheit erkennen, A(z) = ∫ₐᶻ f(x) dx berechnen, Verhalten für z → ∞ bzw. z → 0 (1/z → 0, e^(−cz) → 0, √z → ∞); Existenz entscheiden.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 2/x² über [1; ∞)",
                "2": "3/x² über [2; ∞), e^(−0,5x) über [0; ∞)",
                "3": "nach oben unbegrenzt: 1/x² und 1/√x über (0; 4]"
              },
              "typeHint": "mehrschrittig: Auswahl der Grenzwertbetrachtung, Term-Feld A(z), Auswahl „existiert“, Zahlfeld Grenzwert",
              "digital": "gut"
            },
            {
              "id": "uneigent-potenz",
              "title": "Uneigentliche Integrale bei 1/xᵏ",
              "description": "Für welche k hat die Fläche über [1; ∞) bzw. (0; 1] einen endlichen Inhalt; Wert angeben; k = 1 (ln) gesondert.",
              "coverage": "new",
              "levels": {
                "1": "1/x³ über [1; ∞)",
                "2": "1/x², 1/x, 1/√x über [1; ∞) und (0; 1] vergleichen",
                "3": "x^(−k) allgemein, Fallunterscheidung k < 1, k = 1, k > 1"
              },
              "typeHint": "Auswahl und Zahlfeld, Term-Feld (`ln`)",
              "digital": "gut"
            },
            {
              "id": "uneigent-berechnen",
              "title": "Uneigentliche Integrale bei e-Funktionen und Wurzeln",
              "description": "∫₀^∞ c·e^(−kx) dx = c/k; ∫₋∞⁰ e^(x) dx = 1; 1/√x über (0; 4]; 3/√(7x + 2) über [2; ∞) existiert nicht.",
              "coverage": "new",
              "levels": {
                "1": "∫₀^∞ e^(−x) dx, ∫₀^∞ 3e^(−2x) dx",
                "2": "∫₋∞⁰ eˣ dx, ∫₂^∞ 2e^(−x) dx",
                "3": "∫₋∞⁰ 4e^(0,4x) dx, 3/√(7x + 2) über [2; ∞), 4/√x über (0; 4]"
              },
              "typeHint": "mehrschrittig: Term-Feld F, Auswahl „existiert“, Term-Feld Wert (exakt)",
              "digital": "gut"
            },
            {
              "id": "uneigent-sachkontext",
              "title": "Gesamtmenge bei unbegrenzter Zeit",
              "description": "Leck, Quelle, Bremsvorgang: Wie viel fließt langfristig ab, wie weit fährt das Fahrzeug höchstens, wann sind 99 % erreicht?",
              "coverage": "new",
              "levels": {
                "1": "Abflussrate 2e^(−0,5t), langfristig 4 m³",
                "2": "v(t) = 10e^(−0,1t), höchstens 100 m",
                "3": "Zeitpunkt, an dem 99 % der Gesamtmenge erreicht sind (TR)"
              },
              "typeHint": "mehrschrittig: Term-Feld A(z), Auswahl, Zahlfeld Gesamtmenge mit Einheit, Zeitpunkt mit Taschenrechner",
              "digital": "gut"
            },
            {
              "id": "uneigent-rotation",
              "title": "Unbegrenzte Flächen und Rotationskörper",
              "description": "Hat der Rotationskörper ein endliches Volumen, wenn die Fläche unendlich ist? 1/x (Fläche unbegrenzt, Volumen π), 1/(2x + 1).",
              "coverage": "new",
              "levels": {
                "1": "1/x über [1; ∞): Fläche, Volumen",
                "2": "1/(2x + 1) über [0; ∞)",
                "3": "wahr/falsch-Aussagen mit Gegenbeispiel"
              },
              "typeHint": "Auswahl wahr/falsch, Zahlfeld Volumen, Term-Feld",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-streifzug-analyse-integral",
          "number": "",
          "title": "Streifzug: Analyse: Integral",
          "blocks": [
            {
              "id": "integral-riemann-arten",
              "title": "Untersumme, Obersumme, Riemann-Summe und Integrierbarkeit",
              "description": "Rechtecksummen mit unterschiedlicher Höhenwahl zuordnen; welche Funktionen sind integrierbar (stetig → integrierbar; Treppenfunktion; Dirichlet-Funktion nicht)?",
              "coverage": "new",
              "levels": {
                "1": "drei Bilder zuordnen",
                "2": "ungleiche Breiten → Riemann-Summe, Treppenfunktion",
                "3": "Aussagen zur Gleichheit der Grenzwerte, Dirichlet-Funktion"
              },
              "typeHint": "Zuordnen mit Grafik-Kärtchen, Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "integral-stammfkt-existenz",
              "title": "Hat jede Funktion eine Stammfunktion?",
              "description": "Funktion mit Sprung hat keine Stammfunktion; Begründung über Knick bzw. Sprung der Stammfunktion.",
              "coverage": "new",
              "levels": {
                "1": "Funktion mit Sprung bei x = 1",
                "2": "Knick statt Sprung bei x = 1",
                "3": "Treppenfunktion: integrierbar, aber ohne Stammfunktion"
              },
              "typeHint": "Auswahl, Reihenfolge Begründung, Mehrfachauswahl",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k12-3-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-stausee-manager",
              "title": "Spiel: Stausee-Manager",
              "description": "Der Zufluss in einen Stausee ist über den Tag gegeben. Lege fest, wie viel Wasser du in jedem Block abfließen lässt. Der Pegel ist der Bestand und muss immer im erlaubten Band bleiben.",
              "coverage": "new",
              "levels": {
                "1": "eine Regenspitze, die der Ablauf allein nicht schafft",
                "2": "zusätzlich Trockenzeit mit Restwasser",
                "3": "Turbinenbedarf in zwei Blöcken, Abfluss darf sich nur sanft ändern"
              },
              "typeHint": "Spiel (Säulen für Zufluss und Abfluss mit Plus/Minus je Block, Pegelverlauf mit Band), allein am Tablet",
              "digital": "gut (gewertet wird der Bestand aus Zufluss minus Abfluss, kein Zufall)",
              "entwurf": true
            },
            {
              "id": "knobel-qint-weg",
              "title": "Aus der Geschwindigkeit die Strecke",
              "description": "Aus einem v-t-Diagramm (Beschleunigen, Fahren, Bremsen) die Wege als Flächen berechnen; vorwärts und rückwärts: Position gegen gefahrene Strecke; aus der Beschleunigung die Geschwindigkeit rekonstruieren.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck, Rechteck, Dreieck; kürzerer Bremsweg bei halber Bremszeit",
                "2": "Fläche unter der Zeitachse, Bilanz und Gesamtstrecke",
                "3": "a-t-Diagramm, Geschwindigkeit nach jedem Abschnitt, Zeitpunkt der größten Geschwindigkeit"
              },
              "typeHint": "Koordinatensystem als Anzeige (Linienzug, gefärbte Flächen), Zahlfelder mit Einheit (Minus-Taste), Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qint-gleich",
              "title": "Gleiches Integral, ganz anderer Graph",
              "description": "Zu einer Konstanten eine Treppenfunktion mit demselben Integral finden. Die Höhen sind frei wählbar, nur ihre Summe ist festgelegt. Danach Mittelwert und Begründung.",
              "coverage": "new",
              "levels": {
                "1": "zwei Stufen, Integral einer Konstanten nachbauen",
                "2": "drei Stufen",
                "3": "vier oder fünf Stufen, Integral 0, die erste Höhe ist vorgegeben"
              },
              "typeHint": "Zahlenlücken mit Bedingung (Summe der Höhen, alle verschieden, bei „Integral 0“ nie 0), Zahlfeld, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qint-bilanz",
              "title": "Flächenbilanz und Betrag",
              "description": "Integral und Flächeninhalt berechnen und begründen, warum sie verschieden sind. Von −a bis a ist das Integral 0, von 0 bis a ist es negativ.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = c · x",
                "2": "f(x) = c · x³",
                "3": "f(x) = c · (x³ − a²x), von −a bis a mit Teilintegral als Zwischenschritt oder von 0 bis a"
              },
              "typeHint": "Koordinatensystem mit gefärbten Flächen (Anzeige), Zahlfelder (Minus-Taste), Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qint-stamm",
              "title": "Was sagt der Graph von f über F?",
              "description": "Am Graphen von f ablesen, wo eine Stammfunktion F Hochpunkte, Tiefpunkte und Wendepunkte hat, ohne F zu berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Parabel, Hochpunkt, Tiefpunkt und Wendepunkt von F",
                "2": "Kurve dritten Grades mit drei Nullstellen",
                "3": "doppelte Nullstelle (Terrassenpunkt) und Anzahl der Extrempunkte"
              },
              "typeHint": "Koordinatensystem (Anzeige), Tabelle mit Auswahl je Zeile mit gezielter Rückmeldung je falscher Option, Zahlfeld",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qint-kegel",
              "title": "Rotation und Kegel",
              "description": "Eine rotierende Gerade erzeugt Kegel oder Kegelstumpf. Das Volumen mit dem Integral und mit der Formel berechnen. Beide Wege müssen übereinstimmen.",
              "coverage": "new",
              "levels": {
                "1": "y = m · x von 0 bis h, Vergleich mit der Kegelformel, doppelte Höhe",
                "2": "Kegelstumpf zwischen a und b, kleiner abgeschnittener Kegel",
                "3": "y = m · x + c, Quadrat ausmultiplizieren, Integral und Kegelstumpfformel"
              },
              "typeHint": "Zahlfelder (Faktor vor π, Dezimalzahlen), Koordinatensystem als Anzeige",
              "digital": "gut",
              "level": "eA",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ]
    },
    {
      "id": "k12-kapitel-4",
      "number": "4",
      "title": "Kurvenanpassung und Funktionenscharen",
      "sections": [
        {
          "id": "k12-4-1-modellieren-mit-abschnittsweise-definierten-funktionen",
          "number": "4.1",
          "title": "Modellieren mit abschnittsweise definierten Funktionen",
          "blocks": [
            {
              "id": "abschn-funktionswerte",
              "title": "Abschnittsweise definierte Funktion lesen und auswerten",
              "description": "Zu einer Funktion mit zwei oder drei Teiltermen den zuständigen Term wählen (≤ und < beachten) und Funktionswerte, Nullstellen und den Wert genau an der Nahtstelle bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Teile, lineare und quadratische Terme, Stellen deutlich innerhalb",
                "2": "drei Teile, Stellen genau an der Nahtstelle (≤ bzw. <), Nullstelle des Teilterms nur im zuständigen Intervall",
                "3": "Teilterm mit e-Funktion (Werte wie e^(−ln(2))), Gleichung f(x) = c über alle Teile"
              },
              "typeHint": "mehrschrittig: Auswahl des Teilterms, Zahlfelder Funktionswerte, Lösungsmengen-Feld mit fester Feldzahl für Nullstellen",
              "digital": "gut"
            },
            {
              "id": "abschn-nahtstelle-pruefen",
              "title": "Glatter Anschluss: stetig, knickfrei, ruckfrei prüfen",
              "description": "An der Nahtstelle x₀ f, f′ und f″ der beiden Stücke vergleichen und die höchste erfüllte Ordnung bestimmen (Sprung, Knick, Krümmungsruck, glatt).",
              "coverage": "new",
              "levels": {
                "1": "Gerade und Parabel, nur f und f′ (stetig und knickfrei oder nicht)",
                "2": "kubische Stücke, zusätzlich f″: ruckfrei oder mit Krümmungsruck",
                "3": "Stücke mit e-Funktion an x₀ = 0 bzw. drei Teile mit zwei Nahtstellen (Differenzentabelle, eine Naht glatt, die andere mit Knick)"
              },
              "typeHint": "Kette: Tabelle mit Zahlfeldern (Wert, Steigung, Krümmung links/rechts), Auswahl des Fazits",
              "digital": "gut (ohne TR)"
            },
            {
              "id": "abschn-graph-begriffe",
              "title": "Sprung, Knick und Krümmungsruck erkennen und zuordnen",
              "description": "Am abschnittsweise gezeichneten Graphen Sprung und Knick unterscheiden; Begriffe den Bedingungen an f, f′, f″ und den Folgen im Sachkontext (Lenkrad, Schiene, Fräser) zuordnen; der Krümmungsruck ist nur an den Termen zu erkennen.",
              "coverage": "new",
              "levels": {
                "1": "eine Nahtstelle, deutlicher Sprung oder Knick; Begriffe den Bedingungen zuordnen",
                "2": "zwei Nahtstellen, Knick sehr klein (Steigungen 0,5 und 1); Folge im Sachkontext wählen",
                "3": "Graph wirkt glatt, die Terme zeigen den Krümmungsruck (g″ ≠ h″); „waagerechte Tangente“ als Täuschung"
              },
              "typeHint": "Auswahl je Nahtstelle, Zuordnen Begriff ↔ Bedingung ↔ Folge, Zahlfelder g″, h″",
              "digital": "gut (coord.graphs mit domain, offene Kreise per circles, gefüllte Punkte per dots)"
            },
            {
              "id": "abschn-parameter-bestimmen",
              "title": "Parameter so bestimmen, dass die Funktion stetig und knickfrei ist",
              "description": "Aus g(x₀) = h(x₀) und g′(x₀) = h′(x₀) Gleichungen für a und b aufstellen, lösen und mit einer Probe prüfen; Fall „keine Lösung“ erkennen.",
              "coverage": "new",
              "levels": {
                "1": "nur Stetigkeit, ein Parameter",
                "2": "stetig und knickfrei, zwei Parameter (a·x + b gegen x²), Probe",
                "3": "zwei Nahtstellen, Parameter in beiden Termen bzw. ein Parameter für zwei Bedingungen (Auswahl „auch knickfrei?“, Fall keine Lösung)"
              },
              "typeHint": "mehrschrittig: Gleichungsfelder, Zahlfelder a, b, c, Probe, Auswahl",
              "digital": "gut"
            },
            {
              "id": "abschn-ansatz-bedingungen",
              "title": "Ansatz, Grad und Bedingungen für eine Verbindungskurve",
              "description": "Für das Mittelstück k die Bedingungen an den Nahtstellen zählen (Wert, f′, f″), mit Symmetrie verkürzen, Grad und Ansatz wählen und die Bedingungen als Gleichungen aufschreiben, ohne sie zu lösen (höchstens vier Koeffizienten in den Feldern).",
              "coverage": "new",
              "levels": {
                "1": "stetig und knickfrei, Punktsymmetrie → Grad 3 ungerade, zwei Bedingungen an der rechten Naht",
                "2": "zusätzlich ruckfrei, Achsensymmetrie → Grad 4, drei Bedingungen",
                "3": "keine Symmetrie, Grad 3 mit vier Bedingungen; Folgefrage: ruckfrei verlangt sechs Bedingungen, Grad 5"
              },
              "typeHint": "mehrschrittig: Zahlfeld Anzahl, Auswahl Ansatz, Gleichungsfelder k(x₀) = …, k′(x₀) = …, k″(x₀) = …",
              "digital": "gut"
            },
            {
              "id": "trasse-verbindung-bestimmen",
              "title": "Verbindung zweier Trassen bestimmen und eintragen",
              "description": "Das Gleichungssystem der Verbindungskurve lösen (von Hand bzw. mit GeoGebra), die Koeffizienten eintragen und an einer Stelle probieren; die Gleichungen stehen im Aufgabentext.",
              "coverage": "new",
              "levels": {
                "1": "waagerechte Trassen, Grad 3, Punktsymmetrie, 2 × 2 von Hand",
                "2": "Geraden mit Steigung ±1, achsensymmetrisch, Grad 4, ruckfrei, GeoGebra",
                "3": "Punktsymmetrie, Grad 5, ruckfrei, GeoGebra; Auswahl „keine Extrempunkte im Mittelstück“"
              },
              "typeHint": "mehrschrittig: Term-Felder b, a, k(x) bzw. Zahlfelder mit relativer Toleranz, Probe",
              "digital": "gut (GeoGebra, Ergebnis eintragen mit Toleranz)"
            },
            {
              "id": "trasse-sachkontext",
              "title": "Auffahrt im Sachzusammenhang",
              "description": "Eine gegebene Verbindungskurve (waagerechter Anfang und Ende) auswerten: Höhe, Steigung in Prozent, Hindernis prüfen, größte Steigung an der Wendestelle, Grenzwert nachprüfen.",
              "coverage": "new",
              "levels": {
                "1": "Höhe und Steigung an einer Stelle, Ende waagerecht",
                "2": "Hindernis über der Rampe: Fahrzeugoberkante gegen Unterkante prüfen",
                "3": "größte Steigung (Wendestelle) in Prozent, Grenzwert (z. B. höchstens 35 %) nachprüfen"
              },
              "typeHint": "mehrschrittig: Zahlfelder mit Einheit, Auswahl, Term-Feld k″",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-4-2-modellieren-mit-weiteren-funktionstypen",
          "number": "4.2",
          "title": "Modellieren mit weiteren Funktionstypen",
          "blocks": [
            {
              "id": "modfkt-typ-waehlen",
              "title": "Funktionstyp nach Eigenschaften des Sachkontexts wählen",
              "description": "Aus der Beschreibung (periodisch, nähert sich einem Wert, steigt dann fällt, schwingt mit abnehmender Amplitude) den Typ wählen und an Eigenschaften der Terme begründen (periodisch, Definitionslücke, Grenzwert, Bedingung b < 0).",
              "coverage": "new",
              "levels": {
                "1": "Zuordnen drei klarer Kontexte (Tageslänge, Abkühlung, Wirkstoffspiegel) zu Typen, Begründung",
                "2": "vier Kandidaten-Terme: periodisch? bei t = 0 definiert? Grenzwert für t → ∞? (Mehrfachauswahl)",
                "3": "Bedingung an den Parameter (b < 0) und Begründung, warum ein anderer Typ nicht passt"
              },
              "typeHint": "Zuordnen Kontext ↔ Typ, Mehrfachauswahl, Auswahl mit Begründung",
              "digital": "gut"
            },
            {
              "id": "modfkt-sinus-modell",
              "title": "Sinus-Modell aus Extremwerten und Periode aufstellen",
              "description": "a und d aus Hoch- und Tiefwert, b aus der Periode (2π/p), c aus b·t_H + c = π/2 bzw. b·t_T + c = 3π/2; Funktionsterm angeben; c im Bereich −π < c ≤ π.",
              "coverage": "new",
              "levels": {
                "1": "Hochpunkt bei t = 0, Periode 12 (c = π/2)",
                "2": "Hoch- oder Tiefpunkt bei t > 0, c = π/2 − b·t_H",
                "3": "Uhrzeiten, Periode 12 h 24 min als Bruch (b = 5π/31), c um 2π reduzieren"
              },
              "typeHint": "mehrschrittig: Zahlfelder a, d, Term-Felder mit π-Taste für b, c und f(t)",
              "digital": "gut"
            },
            {
              "id": "modfkt-sinus-sachkontext",
              "title": "Vorhersagen mit einem Sinus-Modell",
              "description": "Uhrzeit in t umrechnen, Wert im Bogenmaß berechnen, höchsten und niedrigsten Wert mit Zeitpunkt, Zeitraum, in dem eine Grenze über- oder unterschritten wird (sin(z) > ½).",
              "coverage": "new",
              "levels": {
                "1": "f(t) zu einer Uhrzeit, Bogenmaß am Rechner",
                "2": "höchster und niedrigster Wert mit Uhrzeit, Wert um 0 Uhr",
                "3": "Zeitraum über einer Grenze (zwei Lösungen) als Intervall, Dauer"
              },
              "typeHint": "mehrschrittig: Zahlfelder (Rundung, TR im Bogenmaß), Auswahl, Intervall-Feld",
              "digital": "gut (TR)"
            },
            {
              "id": "modfkt-exp-gleichungen",
              "title": "Parameter im Ansatz a·t·e^(bt) + c aus Messwerten bestimmen",
              "description": "Aus Grenzwert c und zwei Messwerten zwei Gleichungen aufstellen, den Quotienten bilden (a kürzt sich), b mit ln bestimmen, dann a; im Sachkontext Zeitpunkt und Wert des Maximums (t = −1/b).",
              "coverage": "new",
              "levels": {
                "1": "c = 0, b gegeben, a aus einem Messwert",
                "2": "c ≠ 0, zwei Messwerte, Quotient mit t₂/t₁, b und a",
                "3": "wie mittel, danach Zeitpunkt und Höhe des Maximums im Sachkontext"
              },
              "typeHint": "mehrschrittig: Gleichungsfeld, Zahlfelder mit Rundung (ln-Taste, TR)",
              "digital": "gut (TR)"
            },
            {
              "id": "modfkt-gedaempft",
              "title": "Gedämpfte Schwingung modellieren",
              "description": "a·e^(bt)·cos(ct), b < 0: a aus der Anfangsauslenkung, c = 2π/T aus der Periodendauer, b aus der Auslenkung nach einer Periode; Modelle gegeneinander begründet verwerfen.",
              "coverage": "new",
              "levels": {
                "1": "a und c aus Anfangsauslenkung und Periodendauer",
                "2": "b aus dem Verhältnis nach einer Periode (e^(2b) = 0,6), Höchstausschlag nach drei Perioden",
                "3": "vier Modelle A–D am Graphen: welches passt, warum nicht die anderen (wächst, Definitionslücke bei 0, keine Dämpfung)"
              },
              "typeHint": "mehrschrittig: Zahlfelder, Term-Feld (π-Taste), Gleichungsfeld, Auswahl am Graphen",
              "digital": "gut (π- und ln-Taste, TR)"
            },
            {
              "id": "modfkt-modellkritik",
              "title": "Modell und Gültigkeitsbereich beurteilen",
              "description": "Wo ist das Modell sinnvoll (Definitionsbereich), wo liefert es Unsinn (Extrapolation, negative Menge, nie null), was vereinfacht es?",
              "coverage": "new",
              "levels": {
                "1": "Sinus-Modell für Gezeiten bzw. Tagestemperatur über einen Tag, sinnvoller Zeitraum",
                "2": "Zerfallsmodell nie null: Interpretation; negative Werte für t < 0",
                "3": "quadratisches Modell wird negativ: Nullstelle berechnen, Vereinfachung und Brauchbarkeitsgrenze"
              },
              "typeHint": "Mehrfachauswahl und Auswahl mit Begründung, Zahlfeld Nullstelle",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-4-3-regression",
          "number": "4.3",
          "title": "Regression",
          "blocks": [
            {
              "id": "datenreg-modell-waehlen",
              "title": "Zur Datenlage den Funktionstyp wählen",
              "description": "Aus einer Punktwolke und dem Sachkontext oder aus Differenzen, zweiten Differenzen und Quotienten bei äquidistanten x-Werten entscheiden, ob linear, quadratisch, exponentiell oder periodisch passt.",
              "coverage": "new",
              "levels": {
                "1": "Punktwolke: deutlich linear, quadratisch oder exponentiell, Begründung wählen",
                "2": "Wertetabelle: Differenzen, zweite Differenzen und Quotienten berechnen, Typ wählen",
                "3": "gemessene Werte mit Streuung, Quotienten ungefähr gleich bzw. zweite Differenzen ungefähr gleich; Kontext (Wurf, Wachstum) entscheidet"
              },
              "typeHint": "Auswahl am Streudiagramm (coord.dots), Tabelle mit Zahlfeldern (≤ 5 Spalten), Auswahl mit Begründung",
              "digital": "gut (ohne TR bei kopfrechenfreundlichen Zahlen)"
            },
            {
              "id": "datenreg-linear",
              "title": "Lineare Regression durchführen und deuten",
              "description": "Datentabelle in GeoGebra eingeben, Regressionsgerade bestimmen, m und b eintragen, Steigung und Achsenabschnitt im Sachkontext deuten; mit Hilfsgröße (t², v², T²) linearisieren.",
              "coverage": "new",
              "levels": {
                "1": "5 Punkte, Gerade nahezu exakt (Federlänge), Deutung der Steigung mit Einheit",
                "2": "Messfehler (Kerze), Deutung der Steigung und Bedeutung von b",
                "3": "Hilfsspalte t² bilden, Regression von s gegen t², Plausibilität von b"
              },
              "typeHint": "mehrschrittig: Zahlfelder m, b mit Rundung (Einfügen), Auswahl Deutung",
              "digital": "gut (GeoGebra, Ergebnis eintragen mit Toleranz)"
            },
            {
              "id": "datenreg-quadratisch",
              "title": "Quadratische Regression durchführen und auswerten",
              "description": "Für Fall-, Bremsweg- und Wurfdaten die Regressionsparabel eintragen, mit dem physikalischen Gesetz vergleichen, Höchstpunkt und Nullstelle aus der Gleichung bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Fallstrecke gegen Zeit, a ≈ 4,8, g = 2a",
                "2": "Bremsweg gegen Geschwindigkeit, a auf vier Nachkommastellen, Vergleich mit der Faustregel (v/10)²",
                "3": "Wurfparabel: alle drei Koeffizienten, Zeitpunkt und Höhe des Höchstpunkts, Aufprall (positive Nullstelle)"
              },
              "typeHint": "mehrschrittig: Zahlfelder a, b, c (Rundung), Zahlfelder Folgegrößen, Auswahl Vergleich",
              "digital": "gut (GeoGebra, Ergebnis eintragen)"
            },
            {
              "id": "datenreg-exponentiell",
              "title": "Exponentielle Regression durchführen und deuten",
              "description": "Exponentielle Regression eintragen (a·bˣ), Zeitnull wählen, Wachstumsfaktor deuten, k = ln(b), Verdopplungszeit und momentane Änderungsrate.",
              "coverage": "new",
              "levels": {
                "1": "Bakterien, 5 Messwerte, Faktor b als Prozentsatz deuten",
                "2": "Jahreszahlen in Jahre seit Beginn umrechnen und Bedeutung von a",
                "3": "e^(kx)-Form: k = ln(b), Verdopplungszeit, momentane Änderungsrate zu einem Zeitpunkt"
              },
              "typeHint": "mehrschrittig: Zahlfelder a, b (Rundung), Auswahl Deutung, Zahlfelder mit ln",
              "digital": "gut (GeoGebra, Ergebnis eintragen)"
            },
            {
              "id": "datenreg-prognose",
              "title": "Mit der Regressionsfunktion rechnen und prognostizieren",
              "description": "Wert an einer gegebenen Stelle, Stelle zu einem gegebenen Wert (Gleichung, Lösungsformel, ln), Interpolation und Extrapolation unterscheiden, Prognose beurteilen; die Funktion ist gegeben.",
              "coverage": "new",
              "levels": {
                "1": "lineare Funktion, Wert und Stelle, Interpolation",
                "2": "quadratische Funktion, Zeitpunkt zu einem Wert (positive Lösung wählen)",
                "3": "exponentielle Funktion, Zeitpunkt mit ln, Prognose weit außerhalb beurteilen"
              },
              "typeHint": "mehrschrittig: Zahlfelder (Rundung), Auswahl „Inter-/Extrapolation“ und Beurteilung",
              "digital": "gut (TR)"
            },
            {
              "id": "datenreg-abweichung",
              "title": "Abweichung von Messwerten und Modell bestimmen",
              "description": "Modellwert, absolute und relative Abweichung (bezogen auf den Messwert), größte Abweichung wählen, zwei Modelle über die Summe der Abweichungen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "absolute Abweichung bei drei Punkten",
                "2": "relative Abweichung in Prozent, Stelle der größten relativen Abweichung (≠ größte absolute)",
                "3": "zwei Modelle: Summe der Abweichungen, Auswahl „Modell A passt besser“"
              },
              "typeHint": "mehrschrittig: Tabelle (4 Spalten) mit Zahlfeldern, Auswahl",
              "digital": "gut (ohne TR bei kopfrechenfreundlichen Zahlen)"
            },
            {
              "id": "datenreg-beurteilen",
              "title": "Regressionsergebnisse und Modelle beurteilen",
              "description": "Vorgegebene Ergebnisse (Gleichung, Graph) auf Typwahl, Datenbereich, Extrapolation, Ausreißer und Wirkung der Datenauswahl kritisch prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Gerade geht an einer gekrümmten Punktwolke vorbei – falscher Typ",
                "2": "hohes r², aber Prognose absurd (negative Besucherzahl): Nullstelle berechnen",
                "3": "gleiche Tabelle, zwei Zeiträume mit verschiedenem Vorzeichen der Steigung: Regression mit GeoGebra, Trendwechsel gegen Ausreißer"
              },
              "typeHint": "Mehrfachauswahl, Auswahl mit Begründung, Zahlfelder",
              "digital": "gut (Stufe 3 mit GeoGebra)"
            }
          ]
        },
        {
          "id": "k12-4-4-funktionenscharen",
          "number": "4.4",
          "title": "Funktionenscharen",
          "blocks": [
            {
              "id": "schar-begriff",
              "title": "Parameter, Schar und einzelne Funktion",
              "description": "Zu fₜ(x) die Funktion für einen Wert von t bilden (f₃, f₋₂), Funktionswerte berechnen, Parameter von Variable unterscheiden, Aussagen „für jedes t“ prüfen.",
              "coverage": "new",
              "levels": {
                "1": "fₜ(x) = t·x + 1, f₃ und f₋₂ bei x = 1",
                "2": "fₜ(x) = x² − t²: f₋₂, f₃(2), „f₃ und f₋₃ gleich?“",
                "3": "fₜ(x) = e^(x−t) + t, f₁ und f₀, Aussage „für jedes t“ prüfen"
              },
              "typeHint": "mehrschrittig: Term-Felder mit Variablen x und t, Zahlfeld, Auswahl",
              "digital": "gut"
            },
            {
              "id": "schar-wirkung",
              "title": "Wirkung des Scharparameters am Graphen erkunden",
              "description": "Den Regler so einstellen, dass der Graph zu einer Vorgabe passt (Punkt, Scheitel); Kurven zu Parameterwerten zuordnen; Wirkung des Parameters beschreiben. Der Reglerwert wird nicht angezeigt.",
              "coverage": "new",
              "levels": {
                "1": "fₜ(x) = t·x² durch einen Punkt, Wirkung von t",
                "2": "fₜ(x) = e^(0,5x)(x − t), drei Kurven den Werten t = 1; 2; 3 zuordnen",
                "3": "fₜ(x) = e^(x−t) durch (3 | 1); Kurven, die sich nur um ½t in y-Richtung unterscheiden (Zuordnung am Hochpunkt)"
              },
              "typeHint": "Regler ohne Zahlanzeige (coord.sliders, ein Regler je Aufgabe), Zuordnen mit Grafik-Kärtchen, Auswahl",
              "digital": "gut"
            },
            {
              "id": "schar-gemeinsamkeiten",
              "title": "Gemeinsamkeiten der Graphen und gemeinsame Punkte",
              "description": "Welche Eigenschaften hängen vom Parameter ab (Achsenabschnitt, Steigung, Nullstelle)? Punkte bestimmen, durch die alle Graphen gehen, und Nachweis, dass es keine weiteren gibt.",
              "coverage": "new",
              "levels": {
                "1": "fₜ(x) = t·x + 1: gemeinsamer Achsenabschnitt",
                "2": "fₜ(x) = t·(x² − 4) + 2x: Faktor vor t, Nullstellen, gemeinsame Punkte (±2 | ±4)",
                "3": "fₜ(x) = e^(tx) + x: Punkt (0 | 1) und Aussage „keine weiteren gemeinsamen Punkte“"
              },
              "typeHint": "mehrschrittig: Tabelle mit Auswahlfeldern, Term-Feld, Lösungsmengen-Feld (Zahlen und Paare), Auswahl",
              "digital": "gut"
            },
            {
              "id": "schar-nullstellen",
              "title": "Nullstellen in Abhängigkeit vom Parameter",
              "description": "fₜ(x) = 0 nach x lösen, Fallunterscheidung (t > 0, t = 0, t < 0), Nullstellen als Terme in t; Reihenfolge unter der Voraussetzung t > 0.",
              "coverage": "new",
              "levels": {
                "1": "fₜ(x) = x² − t² (±t) und fₜ(x) = t·x² − 4t (±2, unabhängig von t)",
                "2": "fₜ(x) = x² − 2tx (0 und 2t), Fall t < 0",
                "3": "fₜ(x) = x² − t mit Fallunterscheidung (2; 1; 0 Nullstellen); (x − t)·eˣ"
              },
              "typeHint": "mehrschrittig: Term-Felder kleinere/größere Nullstelle, Tabelle mit Auswahl der Anzahl je Bereich von t",
              "digital": "gut"
            },
            {
              "id": "schar-extrem",
              "title": "Extrempunkte in Abhängigkeit vom Parameter",
              "description": "Kette: f′ bilden (nach x!), f′ = 0 lösen, f″ prüfen, y-Wert; den Extrempunkt als Term in t angeben.",
              "coverage": "new",
              "levels": {
                "1": "fₜ(x) = x² − 2tx (Tiefpunkt (t | −t²))",
                "2": "fₜ(x) = x³ − 3tx², t > 0 (Hochpunkt (0 | 0), Tiefpunkt (2t | −4t³))",
                "3": "fₖ(x) = x·e^(−kx), k > 0 (Hochpunkt (1/k | 1/(ek))) bzw. (x + t)·e^(−x)"
              },
              "typeHint": "mehrschrittig: Term-Felder f′, Stellen, f″, y-Wert, Auswahl der Art",
              "digital": "gut"
            },
            {
              "id": "schar-wende",
              "title": "Wendepunkte in Abhängigkeit vom Parameter",
              "description": "f″ bilden und null setzen, Vorzeichenwechsel prüfen, y-Wert angeben; Bezug zum Extrempunkt.",
              "coverage": "new",
              "levels": {
                "1": "fₜ(x) = x³ − 3tx (Wendepunkt unabhängig von t)",
                "2": "fₜ(x) = x³ − 3tx², t > 0 (Wendepunkt (t | −2t³), Wendetangente)",
                "3": "fₖ(x) = x·e^(−kx) (Wendestelle 2/k), Verhältnis zur Hochpunktstelle"
              },
              "typeHint": "mehrschrittig: Term-Felder f″, Stelle, y-Wert, Auswahl Bedingung",
              "digital": "gut"
            },
            {
              "id": "schar-ortskurve",
              "title": "Ortskurve der Extrem- oder Wendepunkte",
              "description": "x- und y-Koordinate als Terme in t, t aus der x-Gleichung ausdrücken (Elimination), einsetzen; die Ortskurve als Funktionsgleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "Tₜ(t | −t²) → y = −x² (Koordinaten gegeben)",
                "2": "Tₜ(2t | −4t³) → y = −x³/2; Wendepunkte → y = −2x³",
                "3": "Hochpunkt (1 − t | e^(t−1)) → y = e^(−x); Wendepunkte von x·e^(−kx) → y = x/e²; Koordinaten selbst bestimmen"
              },
              "typeHint": "mehrschrittig: Term-Felder x(t), y(t), t(x), y(x)",
              "digital": "gut (Scharkurven und Punkte als Anzeige)"
            },
            {
              "id": "schar-bedingung-parameter",
              "title": "Parameter so bestimmen, dass ein Punkt oder eine Tangente eine Bedingung erfüllt",
              "description": "Extrempunkt auf der x-Achse, Wendepunkt auf der y-Achse, Tangente parallel zur ersten Winkelhalbierenden: Koordinaten als Terme in t, Bedingung als Gleichung, Lösung, Probe.",
              "coverage": "new",
              "levels": {
                "1": "fₜ(x) = x² − 2tx + 4, Tiefpunkt auf der x-Achse (t = ±2)",
                "2": "fₖ(x) = e^(kx) − 2x², Wendepunkt auf der y-Achse (k = 2)",
                "3": "fᵦ(x) = e^(x−b) − x + 2, Extrempunkt auf der x-Achse (b = 3); Tangente parallel zu y = x"
              },
              "typeHint": "mehrschrittig: Term-Felder, Gleichungsfeld, Zahlfeld bzw. Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "schar-bestimmen",
              "title": "Funktionenschar aus wenigen Bedingungen bestimmen",
              "description": "Zu wenige Bedingungen für die Koeffizienten: Gleichungen aufstellen, eine Unbekannte durch den Parameter ausdrücken, Schar fₐ angeben, Bedingung an a (a ≠ 0, a > 0) für die gewünschte Art des Extrempunkts.",
              "coverage": "new",
              "levels": {
                "1": "Grad 2 mit Nullstellen 0 und 2 (fₐ = a·x² − 2a·x), a ≠ 0",
                "2": "Grad 3 punktsymmetrisch mit Tiefpunkt bei x = 2, Bedingung a > 0",
                "3": "Grad 3 mit Wendestelle bei x = 1 und Nullstelle bei x = 3, Gleichungssystem mit Parameter"
              },
              "typeHint": "mehrschrittig: Term- und Gleichungsfelder (höchstens drei Variablen), Auswahl",
              "digital": "gut"
            },
            {
              "id": "schar-sachkontext",
              "title": "Scharen im Sachzusammenhang",
              "description": "Ein Parameter steuert Zeitpunkt und Höhe des Maximums bzw. die Geschwindigkeit des Wachstums: k aus einer Bedingung, Maximum in Abhängigkeit von k, Vergleich im Kontext.",
              "coverage": "new",
              "levels": {
                "1": "cₖ(t) = 12t·e^(−kt): Zeitpunkt des Maximums 1/k, k für „nach 2 h“",
                "2": "Höchstwert 12/(ek), Wert für k = 0,5, k für Höchstwert 6 mg/l",
                "3": "Bₖ(t) = 8 − 2e^(−kt): B(0), Langzeitwert, B′(0) = 2k, k aus einem Messwert, Vergleich zweier k"
              },
              "typeHint": "mehrschrittig: Term-Felder in k, Zahlfelder (ln, Rundung), Auswahl Deutung",
              "digital": "gut (TR)"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-streifzug-modellieren-mit-splines",
          "number": "",
          "title": "Streifzug: Modellieren mit Splines",
          "blocks": [
            {
              "id": "spline-bedingungen-zaehlen",
              "title": "Bedingungen und Unbekannte eines kubischen Splines zählen",
              "description": "Streckenzug, Polynom und kubischer Spline über ihre Bedingungen unterscheiden; Abschnitte, Unbekannte (4n) und Bedingungen (Stützwerte, innere f′ und f″, Randbedingungen) bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "3 Stützpunkte, Verfahren zuordnen, Abschnitte und Unbekannte",
                "2": "4 Stützpunkte, Bilanz mit Randbedingungen (12 = 12)",
                "3": "fehlende Randbedingung: Wirkung (unendlich viele Lösungen)"
              },
              "typeHint": "mehrschrittig: Zuordnen Verfahren ↔ Bedingungen, Zahlfelder, Tabelle, Auswahl",
              "digital": "gut"
            },
            {
              "id": "spline-pruefen",
              "title": "Einen gegebenen Spline an der Stützstelle prüfen",
              "description": "Zwei Teilterme sind angegeben; Funktionswert, f′ und f″ an der inneren Stützstelle vergleichen, Randbedingung nachprüfen, Fehler im zweiten Teilterm finden.",
              "coverage": "new",
              "levels": {
                "1": "zwei Teile, Funktionswert und f′",
                "2": "zusätzlich f″ und Randbedingung f″(0) = 0",
                "3": "Aussage „ist ein Spline?“ mit einem Fehler im zweiten Teilterm, verletzte Bedingung benennen"
              },
              "typeHint": "Kette: Tabelle mit Zahlfeldern s₁, s₂ (Wert, Steigung, Krümmung), Auswahl",
              "digital": "gut (Zahlen kopfrechenfreundlich)"
            }
          ],
          "optional": true,
          "level": "eA"
        },
        {
          "id": "k12-4-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-scharen-detektiv",
              "title": "Spiel: Scharen-Detektiv",
              "description": "Mehrere Kurven einer Funktionenschar liegen im Bild, ihr Parameter t ist verdeckt. Berechne t für jede Kurve aus einem ihrer Punkte. Die gestrichelte Kurve zeigt, was dein t ergibt.",
              "coverage": "new",
              "levels": {
                "1": "zwei Kurven, Verschiebung und Streckung",
                "2": "drei Kurven, Nullstellen, e-Funktion, Hyperbel, Wendepunkt",
                "3": "Extrempunkte markieren und die Ortskurve wählen"
              },
              "typeHint": "Spiel (t je Kurve aus einem Punkt berechnen, Suchkurve als Rückmeldung; in Stufe 3 Auswahl der Ortskurve), allein am Tablet",
              "digital": "gut (gewertet wird t genau und die Ortskurve der Extrempunkte)",
              "entwurf": true
            },
            {
              "id": "knobel-qschar-knick",
              "title": "Glatter Übergang",
              "description": "Eine abschnittsweise definierte Funktion so ergänzen, dass der Übergang knickfrei ist: gleicher Funktionswert und gleiche Steigung. Danach klären, was „knickfrei“ für die Ableitung heißt.",
              "coverage": "new",
              "levels": {
                "1": "erstes Stück c · x², Gerade als zweites Stück",
                "2": "erstes Stück c · x² + d",
                "3": "zweites Stück ist wieder eine Parabel, b und d bestimmen"
              },
              "typeHint": "Koordinatensystem (Anzeige), Zahlfelder (Minus-Taste), Auswahl der Begründung",
              "digital": "gut",
              "level": "eA",
              "entwurf": true
            },
            {
              "id": "knobel-qschar-extrema",
              "title": "Für welches t gibt es Extrempunkte?",
              "description": "Bei einer Schar die Ableitung mit dem Parameter t bilden und Zahlen t finden, für die es zwei (in Stufe 3 drei) Extrempunkte gibt, und eine, für die es keinen (bzw. nur einen) gibt.",
              "coverage": "new",
              "levels": {
                "1": "f_t(x) = x³ − t·x",
                "2": "f_t(x) = x³ + t·x², nur t = 0 hat keinen Extrempunkt",
                "3": "f_t(x) = x⁴ − t·x², drei Extrempunkte oder genau einer"
              },
              "typeHint": "Termfeld mit Parameter, Zahlenlücken mit Bedingung (jede passende Zahl zählt, zwei verschiedene), Auswahl der Begründung",
              "digital": "gut",
              "level": "eA",
              "entwurf": true
            },
            {
              "id": "knobel-qschar-ortskurve",
              "title": "Alle Hochpunkte auf einer Kurve",
              "description": "Hochpunkt H_t einer Schar bestimmen (x und y in Abhängigkeit von t) und die Ortskurve aller Hochpunkte ohne t angeben.",
              "coverage": "new",
              "levels": {
                "1": "f_t(x) = −a·x² + 2a·p·t·x + r mit kleinen Zahlen",
                "2": "zusätzlich ein Glied mit t",
                "3": "Hochpunkt bei x = p·t mit p = 2, 3 oder 4, Glied mit t und Konstante"
              },
              "typeHint": "Termfelder (Parameter t bzw. Variable x), Auswahl der Begründung",
              "digital": "gut",
              "level": "eA",
              "entwurf": true
            },
            {
              "id": "knobel-qschar-residuen",
              "title": "Ist die Gerade ein gutes Modell?",
              "description": "Zu einer gegebenen Regressionsgeraden die Abweichungen der Messwerte berechnen, ihr Vorzeichenmuster erkennen und beurteilen, ob die Gerade zu den Daten passt.",
              "coverage": "new",
              "levels": {
                "1": "sechs Messwerte, meist gekrümmt, Muster der Vorzeichen",
                "2": "sieben Messwerte, gekrümmt oder zufällig streuend",
                "3": "wie Stufe 2, bei gekrümmten Daten schwächere Krümmung mit leichter Streuung"
              },
              "typeHint": "Tabelle (Anzeige), Zahlfelder (Minus-Taste, Dezimalzahlen), Auswahl der Beurteilung mit gezielter Rückmeldung je falscher Option",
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
      "id": "k12-kapitel-5",
      "number": "5",
      "title": "Vektoren – Geraden im Raum",
      "sections": [
        {
          "id": "k12-5-1-punkte-und-figuren-im-raum",
          "number": "5.1",
          "title": "Punkte und Figuren im Raum",
          "blocks": [
            {
              "id": "raum-koord-ablesen",
              "title": "Koordinaten im Schrägbild ablesen und zuordnen",
              "description": "Aus dem Raumbild (Punkt mit Hilfslinien, Wege entlang der Achsen) die drei Koordinaten bestimmen, Buchstaben im Bild Koordinaten zuordnen, passendes Bild zu gegebenen Koordinaten wählen; erkennen, dass zwei Punkte im Bild zusammenfallen können.",
              "coverage": "new",
              "levels": {
                "1": "Punkt in einer Koordinatenebene, Wege eingezeichnet, Koordinaten −3 bis 5",
                "2": "allgemeiner Punkt mit Hilfslinien, negative Koordinaten (x₁ nach hinten), Buchstaben ↔ Tripel zuordnen",
                "3": "ohne Hilfslinien: welche Punkte fallen im Bild zusammen, Bild zu gegebenen Koordinaten wählen (x₁/x₂ vertauscht als Falle)"
              },
              "typeHint": "mehrschrittig: Anzeige Raumbild (coord3), Zahlfelder je Koordinate, PF, Zuordnen Buchstabe ↔ Tripel, Auswahl mit Bild-Kärtchen",
              "digital": "gut (Raumbild; Zeichnen im Schrägbild entfällt)"
            },
            {
              "id": "raum-lage-punkte",
              "title": "Lage von Punkten: Achsen und Koordinatenebenen",
              "description": "Aus den Koordinaten schließen, ob ein Punkt im Raum, in einer Koordinatenebene, auf einer Achse oder im Ursprung liegt, und Punkte mit vorgegebener Lage angeben.",
              "coverage": "new",
              "levels": {
                "1": "Punkte mit einer Null (Ebene) und zwei Nullen (Achse), Lage nennen",
                "2": "fehlende Koordinate ergänzen, Punkt auf der negativen Achse, Ursprung",
                "3": "Punkt gehört zu mehreren Kisten (Achse ⊂ Ebenen), Punkt in zwei Ebenen zugleich angeben"
              },
              "typeHint": "Auswahl (Mehrfach) der Achsen/Ebenen, PF mit Lage-Vorgabe",
              "digital": "gut"
            },
            {
              "id": "raum-eckpunkte",
              "title": "Fehlende Eckpunkte von Quader, Würfel und Pyramide bestimmen",
              "description": "Aus zwei Ecken die übrigen Eckpunkte eines Körpers mit achsenparallelen Kanten bestimmen (Kantenlängen aus den Koordinaten, Spitze über dem Diagonalenschnittpunkt).",
              "coverage": "new",
              "levels": {
                "1": "Quader, A und G gegeben, Grundfläche in der x₁x₂-Ebene",
                "2": "Würfel aus Flächendiagonale, Ecke im Ursprung, Vorzeichen als Falle",
                "3": "gerade Pyramide: Mitte der Grundfläche, Spitze, weitere Ecke, Kantenlänge als Wurzel"
              },
              "typeHint": "mehrschrittig: Kantenlängen (Zahlfelder), PF je Eckpunkt, bei Pyramide Mitte und Spitze",
              "digital": "gut (Raumbild optional)"
            },
            {
              "id": "raum-spiegeln",
              "title": "Punkte spiegeln: Koordinatenebene, Achse, Ursprung, Punkt",
              "description": "Bildpunkt bei Spiegelung an einer Koordinatenebene (ein Vorzeichen wechselt), an einer Achse, am Ursprung und an einem Punkt Z (P′ = 2Z − P).",
              "coverage": "new",
              "levels": {
                "1": "Spiegelung an der x₁x₂-, x₂x₃-, x₁x₃-Ebene",
                "2": "Spiegelung am Ursprung und an einer Achse (zwei Vorzeichen wechseln)",
                "3": "Spiegelung an Z mit Z ≠ O, rückwärts (P′ gegeben)"
              },
              "typeHint": "Auswahl welche Koordinate wechselt, PF, mehrschrittig bei Spiegelung an Z",
              "digital": "gut"
            },
            {
              "id": "raum-mittelpunkt",
              "title": "Mittelpunkt einer Strecke bestimmen",
              "description": "M als Mittelwert jeder Koordinate; B aus A und M; Mitten von Kanten und Flächen am Körper.",
              "coverage": "new",
              "levels": {
                "1": "A, B ganzzahlig mit geraden Summen",
                "2": "Dezimalmitte (1,5 | 0,5 | 1,5), B aus A und M",
                "3": "Würfel aus drei Ecken: Mitte einer Seitenfläche (Diagonalenschnittpunkt) und einer Kante"
              },
              "typeHint": "PF, mehrschrittig bei rückwärts (B = 2M − A)",
              "digital": "gut"
            },
            {
              "id": "raum-abstand",
              "title": "Abstand zweier Punkte im Raum berechnen",
              "description": "d = √(Δ₁² + Δ₂² + Δ₃²) (zweimal Pythagoras): Differenzen, Radikand, Wurzel.",
              "coverage": "new",
              "levels": {
                "1": "pythagoreisches Quadrupel (3 | 4 | 12 → 13)",
                "2": "allgemein, Radikand keine Quadratzahl (√29), negative Differenzen",
                "3": "Teilwurzel (√72 = 6√2), Sachkontext (Drohne zwischen zwei Messpunkten, Maße in m)"
              },
              "typeHint": "mehrschrittig: Zahlfelder Δ, Radikand, Wurzelgruppe/Dezimalzahl (Rundung)",
              "digital": "gut (Quadrupel hilfsmittelfrei)"
            }
          ]
        },
        {
          "id": "k12-5-2-vektoren",
          "number": "5.2",
          "title": "Vektoren",
          "blocks": [
            {
              "id": "vek-bildpunkt",
              "title": "Bildpunkt und Ausgangspunkt bei einer Verschiebung bestimmen",
              "description": "B = A + v⃗ (koordinatenweise addieren), A = B − v⃗, zwei Verschiebungen hintereinander.",
              "coverage": "new",
              "levels": {
                "1": "B gesucht, Vektor mit Nullen",
                "2": "Ausgangspunkt A gesucht, negative Komponenten",
                "3": "Richtungsfalle („v⃗ zeigt von B nach A“), Kette im Sachkontext (Kran, Drohne)"
              },
              "typeHint": "PF, Auswahl der Rechnung, mehrschrittig bei Kette",
              "digital": "gut"
            },
            {
              "id": "vek-aus-punkten",
              "title": "Vektor AB⃗ aus zwei Punkten bestimmen",
              "description": "AB⃗ = b⃗ − a⃗ („Spitze minus Fuß“), Ortsvektor = Punktkoordinaten, Gegenvektor BA⃗ = −AB⃗.",
              "coverage": "new",
              "levels": {
                "1": "nicht negative Koordinaten",
                "2": "negative Koordinaten, Gegenvektor BA⃗",
                "3": "drei Punkte (Wegpunkte einer Drohne), Rückflug als Gegenvektor"
              },
              "typeHint": "VF (Spaltenvektor), Auswahl AB⃗/BA⃗",
              "digital": "gut"
            },
            {
              "id": "vek-pfeile",
              "title": "Pfeile und Vektoren zuordnen",
              "description": "Pfeile, die gleich lang, parallel und gleich gerichtet sind, stellen denselben Vektor dar; Spaltenvektor aus einem Pfeil ablesen; Endpunkt zu verschiedenen Anfangspunkten.",
              "coverage": "new",
              "levels": {
                "1": "zwei Pfeile in der Ebene, ablesen und vergleichen",
                "2": "vier Pfeile, einer mit Gegenrichtung, einer mit anderer Länge (Mehrfachauswahl)",
                "3": "räumliche Pfeile (Raumbild), Anfangspunkt wählen"
              },
              "typeHint": "Anzeige Pfeil (b), VF, Auswahl, Zuordnen",
              "digital": "gut mit Pfeil (b); Ersatz ohne Pfeilspitzen schwach"
            },
            {
              "id": "vek-betrag",
              "title": "Betrag eines Vektors berechnen",
              "description": "|v⃗| = √(v₁² + v₂² + v₃²), Gegenvektor hat denselben Betrag, Vektor mit gegebenem Betrag, Einheitsvektor.",
              "coverage": "new",
              "levels": {
                "1": "Quadratsumme ist Quadratzahl ((2 | 3 | 6) → 7)",
                "2": "keine Quadratzahl (√14), Gegenvektor, Dezimal auf Zehntel",
                "3": "fehlende Komponente bei gegebenem Betrag (zwei Lösungen), Einheitsvektor"
              },
              "typeHint": "mehrschrittig: Quadratsumme (Zahlfeld), Wurzel, solset bei fehlender Komponente, Bruchgruppe",
              "digital": "gut (Quadrupel hilfsmittelfrei)"
            },
            {
              "id": "vek-parallelogramm",
              "title": "Parallelogramme nachweisen und ergänzen",
              "description": "AB⃗ = DC⃗ prüfen, vierte Ecke D = A + BC⃗, Diagonalenmitte, Ecken aus M und zwei Ecken; Reihenfolge der Ecken beachten.",
              "coverage": "new",
              "levels": {
                "1": "Nachweis AB⃗ = DC⃗ (Parallelogramm oder nicht)",
                "2": "vierte Ecke D aus drei Ecken, Probe",
                "3": "Diagonalenmitte, M und zwei Ecken gegeben, Ecken vertauscht (AB⃗ = CD⃗ ist kein Nachweis)"
              },
              "typeHint": "mehrschrittig: VF, PF, Auswahl Fazit",
              "digital": "gut"
            },
            {
              "id": "vek-dreieck-art",
              "title": "Dreiecke mit Beträgen untersuchen",
              "description": "Seitenlängen als Beträge, gleichschenklig/rechtwinklig entscheiden (Pythagoras-Umkehrung mit Quadratsummen).",
              "coverage": "new",
              "levels": {
                "1": "gleichschenklig, Beträge Quadratzahlen",
                "2": "rechtwinklig mit Quadratsummen (9 + 9 = 18)",
                "3": "Spitze nicht bei A, „weder noch“ mit Beinahe-Treffer (14 + 13 ≠ 25)"
              },
              "typeHint": "mehrschrittig: Zahlfelder, Tabelle, Auswahl mit Begründung",
              "digital": "gut"
            },
            {
              "id": "vek-parameter-dreieck",
              "title": "Dreiecke mit Parameter im Punkt untersuchen",
              "description": "Ein Eckpunkt hängt von k ab: Betragsquadrate als Terme in k, Gleichschenkligkeit für alle k zeigen, k für ein gleichseitiges Dreieck bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Betragsquadrat als Term in k",
                "2": "beide Betragsquadrate: gleichschenklig für alle k",
                "3": "k für gleichseitig (quadratische Gleichung, zwei Werte), Probe"
              },
              "typeHint": "mehrschrittig: Term-Feld (vars k), Auswahl, Gleichungsfeld, solset",
              "digital": "gut"
            },
            {
              "id": "vek-fehlersuche",
              "title": "Fehler beim Rechnen mit Punkten und Vektoren finden",
              "description": "Falsche Rechnung zu Mittelpunkt, Abstand, Verbindungsvektor und Betrag erkennen und korrigieren (Fuß − Spitze, Betrag ohne Wurzel, Mittelpunkt ohne :2).",
              "coverage": "new",
              "levels": {
                "1": "Mittelpunkt/Abstand, ein Fehler in drei Zeilen",
                "2": "Verbindungsvektor (Fuß − Spitze) und Betrag",
                "3": "alle Zeilen richtig oder Richtung passt nicht zur Frage (AB⃗ statt BA⃗)"
              },
              "typeHint": "Fehlersuche: Auswahl der falschen Zeile (Formelzeilen), Korrektur als NF/VF",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-5-3-rechnen-mit-vektoren",
          "number": "5.3",
          "title": "Rechnen mit Vektoren",
          "blocks": [
            {
              "id": "vek-addition",
              "title": "Vektoren addieren und subtrahieren",
              "description": "Koordinatenweise Summe und Differenz von zwei bis vier Vektoren, Klammern, Gegenvektor, Nullvektor erkennen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Vektoren, Summe",
                "2": "drei Vektoren, Differenz und Summe gemischt, negative Komponenten",
                "3": "Klammer a⃗ − (b⃗ − c⃗), vier Vektoren, Nullvektor"
              },
              "typeHint": "VF, mehrere Summanden",
              "digital": "gut"
            },
            {
              "id": "vek-linearkombination",
              "title": "Vielfache und Linearkombinationen berechnen",
              "description": "r·a⃗ mit r > 0, < 0, Bruch; r·a⃗ + s·b⃗; fehlende Komponenten ergänzen; Terme mit den Rechengesetzen vereinfachen und Gleichungen nach x⃗ auflösen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Faktoren, 2a⃗ + 3b⃗ in Zwischenschritten",
                "2": "Bruch und Minus (½a⃗ − 3b⃗), fehlende Komponenten",
                "3": "Term mit Klammern vereinfachen, a⃗ + x⃗ = 2b⃗ nach x⃗ auflösen"
              },
              "typeHint": "mehrschrittig: VF, NF für Koeffizienten, Auswahl der Umformung",
              "digital": "gut"
            },
            {
              "id": "vek-kollinear",
              "title": "Kollinearität zweier Vektoren prüfen",
              "description": "b⃗ = r·a⃗ suchen (r aus einer Zeile, Probe in den anderen), Nullkomponenten, Fazit mit Begründung.",
              "coverage": "new",
              "levels": {
                "1": "kollinear, ganzzahliges r",
                "2": "negatives/gebrochenes r, nicht kollinear (zwei Zeilen passen, dritte nicht)",
                "3": "Nullkomponenten (0 | 2 | 4) und (0 | −1 | −2), Zeile zur Faktorbestimmung wählen"
              },
              "typeHint": "mehrschrittig: Faktor (NF/Bruchgruppe), Probe je Zeile, Auswahl",
              "digital": "gut"
            },
            {
              "id": "vek-geometrisch",
              "title": "Addition und Vervielfachen am Pfeilbild",
              "description": "a⃗ + b⃗, a⃗ − b⃗, r·a⃗ im Pfeilbild (Hintereinandersetzen, Gegenpfeil), Wege über mehrere Punkte als Vektorkette.",
              "coverage": "new",
              "levels": {
                "1": "Summe zweier Pfeile, Pfeil an Pfeil",
                "2": "Differenz a⃗ − b⃗ (Pfeil von Spitze zu Spitze)",
                "3": "Linearkombination 2a⃗ − b⃗, Zuordnen Term ↔ Pfeil, Weg A → B → C → D mit Rückwärtsstück"
              },
              "typeHint": "Anzeige Pfeil (b) am Gitter, Auswahl, Zuordnen Term ↔ Pfeil, VF",
              "digital": "gut mit Pfeil (b)"
            },
            {
              "id": "vek-teilpunkte",
              "title": "Teilpunkte einer Strecke mit Vektoren bestimmen",
              "description": "Mittelpunkt als A + ½AB⃗, Drittel-/Viertelpunkte, beliebiges Teilverhältnis, Punkt hinter B.",
              "coverage": "new",
              "levels": {
                "1": "Mittelpunkt",
                "2": "Drittelpunkte, Punkt hinter B im Abstand |AB|",
                "3": "Teilverhältnis 2 : 3, Stütze einer Seilbahn im Sachkontext"
              },
              "typeHint": "VF, PF, Bruchgruppe",
              "digital": "gut"
            },
            {
              "id": "vek-quader-kombination",
              "title": "Verschiebungen am Quader als Linearkombination",
              "description": "Kantenvektoren u⃗, v⃗, w⃗ des Quaders; Wege zwischen Ecken, zu Flächen- und Kantenmitten als Linearkombination.",
              "coverage": "new",
              "levels": {
                "1": "Weg entlang einer Kante (A → B, B → A)",
                "2": "Flächen- und Raumdiagonale (B → D, A → G)",
                "3": "Mitte einer Fläche oder Kante (Koeffizienten ½)"
              },
              "typeHint": "Zahlfelder für drei Koeffizienten (Formel), Anzeige Raumbild",
              "digital": "gut (Raumbild; Ersatz cuboid-figure)"
            },
            {
              "id": "vek-beweis-figur",
              "title": "Vektorbeweise in Figuren führen",
              "description": "Aussagen über Figuren mit Vektoren begründen: Schwerpunkt teilt die Seitenhalbierende 2 : 1 (S = ⅓(a⃗ + b⃗ + c⃗)), Mittelpunkte der Seiten eines Vierecks bilden ein Parallelogramm.",
              "coverage": "new",
              "levels": {
                "1": "Schwerpunkt aus konkreten Ecken berechnen",
                "2": "Teilverhältnis 2 : 1 an Zahlen (Seitenmitte, ⅔ des Weges)",
                "3": "allgemeiner Beweis in Schritten (Kärtchen ordnen), Mittenviereck"
              },
              "typeHint": "mehrschrittig: PF, VF, Ordnen der Beweisschritte (Formel-Kärtchen bzw. Auswahl je Zeile), Lückenformel",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-5-4-geraden-im-raum",
          "number": "5.4",
          "title": "Geraden im Raum",
          "blocks": [
            {
              "id": "gerade-punkte-bestimmen",
              "title": "Punkte zu Parameterwerten und Bestandteile der Gleichung",
              "description": "Stützvektor, Richtungsvektor und Parameter benennen; zu t den Geradenpunkt berechnen; t zu einer Bedingung an eine Koordinate bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "t = 0, 1, 2 (Stützpunkt, Richtungspunkt)",
                "2": "t negativ und Bruch (t = ½: Mitte von P₀ und P₁)",
                "3": "Gleichung ohne Stützvektor, t so, dass x₃ = 12, Kranhaken in 8 m Höhe"
              },
              "typeHint": "Auswahl (Formeloptionen), PF, Zahlfeld t",
              "digital": "gut"
            },
            {
              "id": "gerade-zwei-punkte",
              "title": "Geradengleichung durch zwei Punkte aufstellen",
              "description": "Richtungsvektor AB⃗, Stützvektor = Ortsvektor eines der Punkte, Gleichung als Spaltenvektoren.",
              "coverage": "new",
              "levels": {
                "1": "A, B ganzzahlig, Stützvektor A, Richtung AB⃗",
                "2": "Stützvektor B (Ortsvektor von B), negative Koordinaten",
                "3": "gekürzter Richtungsvektor, Gerade durch den Ursprung"
              },
              "typeHint": "mehrschrittig: VF, GL (feste Vorgabe), freie Wahl mit Prüfung (d)",
              "digital": "gut"
            },
            {
              "id": "gerade-punktprobe",
              "title": "Punktprobe: Liegt ein Punkt auf der Geraden? (und drei Punkte auf einer Geraden)",
              "description": "p⃗ + t·u⃗ = q⃗ zeilenweise; t aus einer Zeile, Probe in den anderen; Fazit mit Begründung; drei Punkte auf einer Geraden (Kollinearität, Teilverhältnis).",
              "coverage": "new",
              "levels": {
                "1": "t ganzzahlig, Punkt liegt auf g",
                "2": "Punkt liegt nicht auf g (dritte Zeile falsch), t Bruch",
                "3": "Zeile ohne t (Richtungskomponente 0), drei Punkte kollinear mit Teilverhältnis"
              },
              "typeHint": "mehrschrittig: t (NF/Bruch), Zeilen-Zahlfelder, Auswahl Fazit",
              "digital": "gut"
            },
            {
              "id": "gerade-gleichungen-erkennen",
              "title": "Verschiedene Gleichungen derselben Geraden",
              "description": "Entscheiden, ob zwei Gleichungen dieselbe Gerade beschreiben (Richtungsvektoren kollinear UND Stützpunkt auf der anderen Geraden); weitere Gleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "Richtungsvektor nur um einen Faktor geändert",
                "2": "anderer Stützvektor aus einem t-Wert, weitere Gleichung gebunden",
                "3": "scheinbar gleich, aber Stützpunkt nicht auf g; weitere Gleichung offen"
              },
              "typeHint": "Auswahl, mehrschrittig mit Zahlfeldern, gebundene Aufgabe, offene Antwort mit Prüfung „gleiche Gerade“ (d)",
              "digital": "gut"
            },
            {
              "id": "gerade-spurpunkte",
              "title": "Spurpunkte einer Geraden berechnen",
              "description": "Durchstoßpunkte durch die Koordinatenebenen: eine Koordinate gleich 0 setzen, t bestimmen, Punkt angeben; Gerade parallel zu einer Ebene hat dort keinen Spurpunkt; Bild ↔ Gleichung.",
              "coverage": "new",
              "levels": {
                "1": "ein Spurpunkt (x₃ = 0), ganzzahliges t",
                "2": "alle drei Spurpunkte, ein t negativ",
                "3": "Richtung mit Nullkomponente (kein Spurpunkt mit einer Ebene), Landepunkt einer Drohne, Bild zur Gleichung"
              },
              "typeHint": "mehrschrittig: t je Ebene (NF), PF, Auswahl „kein Spurpunkt“, Auswahl Raumbild",
              "digital": "gut"
            },
            {
              "id": "gerade-besondere-lage",
              "title": "Besondere Lage von Geraden im Koordinatensystem",
              "description": "Gerade durch den Ursprung, parallel zu einer Achse, in einer Koordinatenebene, Koordinatenachsen als Geraden; Schnitt mit einer Achse.",
              "coverage": "new",
              "levels": {
                "1": "Gerade durch den Ursprung, x₁-Achse",
                "2": "Richtungsvektor (0 | 1 | 0) ⇒ parallel zur x₂-Achse; Gerade in der x₁x₂-Ebene",
                "3": "Schneidet g die x₁-Achse? (x₂ = x₃ = 0 zugleich)"
              },
              "typeHint": "Zuordnen Gleichung ↔ Lage, Auswahl, Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "gerade-bewegung",
              "title": "Geradlinige Bewegung im Raum beschreiben",
              "description": "Ort zum Zeitpunkt t, Zeitpunkt zu einer Bedingung, Geschwindigkeit als Betrag des Richtungsvektors; Gleichung aus zwei Positionen; Bewegung in der Ebene (Wanderweg).",
              "coverage": "new",
              "levels": {
                "1": "Ebene (Wanderweg) oder Raum: Ort nach t Stunden, Geschwindigkeit",
                "2": "Raum (Drohne): Zeitpunkt für eine Höhe, Geschwindigkeit in m/s und km/h",
                "3": "Positionen nach 1 s und 3 s gegeben (Stützvektor aus t₀), Landung/Durchstoß der Bodenebene"
              },
              "typeHint": "mehrschrittig: VF/PF, NF für t, Geschwindigkeit mit Einheit",
              "digital": "gut (TR nur km/h-Umrechnung)"
            }
          ]
        },
        {
          "id": "k12-5-5-gegenseitige-lage-von-geraden-zueinander-parallele-geraden",
          "number": "5.5",
          "title": "Gegenseitige Lage von Geraden – zueinander parallele Geraden",
          "blocks": [
            {
              "id": "lage-vier-faelle",
              "title": "Die vier Lagebeziehungen von Geraden unterscheiden",
              "description": "Parallel (verschieden), identisch, schneidend, windschief an Figuren und Beschreibungen unterscheiden; Parallelität aus Eckpunktkoordinaten rechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Kanten oder Diagonalen eines Würfels, ohne Rechnung am Bild",
                "2": "Richtungsvektoren aus Eckpunkten, EG ∥ AC, EG und FH schneiden sich",
                "3": "drei Aussagen (parallel · gemeinsamer Punkt · kein gemeinsamer Punkt) für drei Paare, ein Paar erfüllt (1) und (3)"
              },
              "typeHint": "Zuordnen Geradenpaar ↔ Lage, Mehrfachauswahl, VF · Anzeige Raumbild (Würfel)",
              "digital": "gut (Raumbild; Ersatz cuboid-figure)"
            },
            {
              "id": "lage-parallel-identisch",
              "title": "Parallel prüfen, identisch oder verschieden",
              "description": "Richtungsvektoren auf Kollinearität prüfen (Faktor r, Probe); danach Punktprobe des Stützpunkts: identisch oder parallel und verschieden.",
              "coverage": "new",
              "levels": {
                "1": "nur Parallelität, Faktor 2",
                "2": "identisch oder verschieden, r negativ/Bruch",
                "3": "Nullkomponenten, scheinbar parallel (zwei Zeilen passen), drei Geraden: g ∥ h identisch, g ∥ i verschieden"
              },
              "typeHint": "mehrschrittig: Faktor (NF/Bruch), Parameter t, Probe, Auswahl Fazit",
              "digital": "gut"
            },
            {
              "id": "lage-parallele-angeben",
              "title": "Parallele Geraden angeben und konstruieren",
              "description": "Parallele zu g durch einen Punkt oder den Ursprung; Gerade durch A und einen Punkt B auf einer Achse parallel zu g (fehlende Koordinate); Mittelparallele zweier paralleler Geraden.",
              "coverage": "new",
              "levels": {
                "1": "Parallele durch einen Punkt Q (gleicher Richtungsvektor)",
                "2": "durch den Ursprung; B auf der x₃-Achse so, dass AB ∥ g",
                "3": "Mittelparallele (Mittelpunkt der Stützpunkte zuerst, Gleichung)"
              },
              "typeHint": "gebundene GL (Stützvektor vorgegeben), NF, Prüfung „Vielfaches von“ (d) bei freier Richtung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-5-6-gegenseitige-lage-von-geraden-nicht-parallele-geraden",
          "number": "5.6",
          "title": "Gegenseitige Lage von Geraden – nicht parallele Geraden",
          "blocks": [
            {
              "id": "lage-entscheidungsbaum",
              "title": "Die Lagebeziehung im Entscheidungsschema bestimmen",
              "description": "Das Schema anwenden (kollinear? ja ⇒ Punktprobe; nein ⇒ LGS) und Aussagen über die Lage begründen (Gegenbeispiele).",
              "coverage": "new",
              "levels": {
                "1": "Schema aus vier Bedingungen ↔ vier Lagen",
                "2": "auf ein Paar anwenden: welche Rechnung ist nötig (Punktprobe sparen)",
                "3": "Aussagen wahr/falsch („nicht kollinear ⇒ windschief“ falsch) mit Gegenbeispiel"
              },
              "typeHint": "Zuordnen Bedingung ↔ Lage, Mehrfachauswahl der Rechnungen, wahr/falsch mit Begründungskärtchen, PF Gegenbeispiel",
              "digital": "gut"
            },
            {
              "id": "lage-lgs-aufstellen",
              "title": "Gleichsetzen und das LGS für r und s aufstellen",
              "description": "Aus p⃗ + r·u⃗ = q⃗ + s·v⃗ die drei Gleichungen zeilenweise aufschreiben, auch in Standardform.",
              "coverage": "new",
              "levels": {
                "1": "Zeilen mit positiven Zahlen",
                "2": "negative Richtungskomponenten, Parameter auf verschiedenen Seiten",
                "3": "Standardform ☐r − ☐s = ☐ mit Vorzeichen, andere Parameternamen"
              },
              "typeHint": "Formel mit Zahlfeldern (☐ + ☐r = ☐ + ☐s)",
              "digital": "gut"
            },
            {
              "id": "lage-schnittpunkt",
              "title": "Schnittpunkt zweier Geraden berechnen",
              "description": "Zwei Gleichungen für r und s lösen, mit der dritten prüfen, Parameter einsetzen, S angeben; Kontrolle in der anderen Geraden.",
              "coverage": "new",
              "levels": {
                "1": "eine Zeile liefert direkt r (Richtungskomponente 0)",
                "2": "Substitution, ganzzahlige Lösungen",
                "3": "Brüche (r = ½), Kontrolle mit h"
              },
              "typeHint": "mehrschrittig: r, s (NF/Bruch), Auswahl Probe, PF",
              "digital": "gut (von Hand, zwei Unbekannte)"
            },
            {
              "id": "lage-windschief",
              "title": "Windschiefe Geraden nachweisen",
              "description": "Richtungsvektoren nicht kollinear, LGS ohne Lösung (Widerspruch in der Prüfzeile), Fazit „windschief“ mit Begründung.",
              "coverage": "new",
              "levels": {
                "1": "r, s aus zwei Zeilen, dritte Zeile ist falsch",
                "2": "Brüche, andere Zeilenwahl (Prüfzeile steht nicht immer unten)",
                "3": "ein Paar ist windschief, ein anderes schneidet sich fast (eine Zahl verschoben)"
              },
              "typeHint": "mehrschrittig: Auswahl Kollinearität, r und s (NF), Auswahl Prüfzeile, Auswahl Fazit",
              "digital": "gut"
            },
            {
              "id": "lage-untersuchen",
              "title": "Lage zweier Geraden vollständig untersuchen",
              "description": "Alle Schritte des Schemas ausführen (bedingte Schritte je nach Kollinearität); die Lage steht nicht im Aufgabentext.",
              "coverage": "new",
              "levels": {
                "1": "zwei sich schneidende Geraden, kleine Zahlen",
                "2": "alle vier Lagen gemischt (identisch, parallel, schneidend, windschief)",
                "3": "Nullkomponenten, Gerade durch den Ursprung, LGS mit 0 = 0 (identisch) bzw. Widerspruch"
              },
              "typeHint": "mehrschrittig mit showIf: Auswahl, Zahlfelder je Zweig, Auswahl Fazit",
              "digital": "gut"
            },
            {
              "id": "lage-gerade-konstruieren",
              "title": "Eine Gerade mit vorgegebener Lage zu g angeben",
              "description": "Gerade h wählen, die g schneidet, zu g parallel (verschieden) oder windschief ist; Nachweis.",
              "coverage": "new",
              "levels": {
                "1": "schneidende Gerade: Stützpunkt aus t = 1, Richtung nicht kollinear wählen",
                "2": "parallel und verschieden: gleiche Richtung, Stützpunkt nicht auf g",
                "3": "windschief: Auswahl aus drei Geraden und Nachweis, alle drei Lagen zuordnen"
              },
              "typeHint": "gebundene Aufgabe, Mehrfachauswahl unter Kandidaten, Nachweis mit Zahlfeldern",
              "digital": "gut (offene Antwort nur als Auswahl)"
            },
            {
              "id": "lage-quader",
              "title": "Lage von Geraden im Quader und Schnittpunkt aus der Figur",
              "description": "Geraden durch Ecken, Kanten- und Flächenmitten: Lage, Schnittpunkt, Dreiecksfläche.",
              "coverage": "new",
              "levels": {
                "1": "Gerade durch zwei Ecken, Schnittpunkt ist eine Ecke",
                "2": "Gerade durch Kantenmitte, Schnittpunkt im Innern (halbzahlige Parameter)",
                "3": "gleichschenkliges Dreieck aus Schnittpunkt und zwei Ecken: Höhe mit Wurzel, Fläche"
              },
              "typeHint": "mehrschrittig: VF, NF r/s, PF · Anzeige Raumbild",
              "digital": "gut (Raumbild; Ersatz cuboid-figure)"
            },
            {
              "id": "lage-sachkontext",
              "title": "Bahnen im Raum: Treffen sie sich?",
              "description": "Zwei Objekte bewegen sich geradlinig: Lage der Bahnen, Schnittpunkt, gleichzeitiges Eintreffen (r = s?), Treffzeitpunkt, Abstand zu einem Zeitpunkt.",
              "coverage": "new",
              "levels": {
                "1": "parallele Bahnen: keine Kollision",
                "2": "Bahnen schneiden sich, Eintreffzeiten verschieden (kein Treffen)",
                "3": "gleiche Zeit t: Treffzeitpunkt und Treffpunkt, Abstand der Drohnen nach 5 s"
              },
              "typeHint": "mehrschrittig: r, s, PF, Auswahl „Zusammenstoß?“, Abstand (TR)",
              "digital": "gut"
            },
            {
              "id": "lage-fehlersuche",
              "title": "Fehler bei Punktprobe, Parallelität und LGS finden",
              "description": "Typische Fehler erkennen und korrigieren: nur eine Zeile geprüft, Stützvektoren statt Richtungsvektoren verglichen, „parallel“ mit „identisch“ verwechselt, Vorzeichenfehler beim Gleichsetzen.",
              "coverage": "new",
              "levels": {
                "1": "Punktprobe: eine Zeile fehlt",
                "2": "Stützvektoren verglichen statt Richtungsvektoren, Vorzeichenfehler beim Umstellen",
                "3": "Richtungsvektoren kollinear, Fazit „identisch“ ohne Punktprobe; eine Rechnung ist ganz richtig"
              },
              "typeHint": "Fehlersuche: Auswahl der Fehlerzeile, NF-Korrektur",
              "digital": "gut"
            },
            {
              "id": "lage-parameter-schnitt",
              "title": "Lage in Abhängigkeit von einem Parameter",
              "description": "In Richtungs- oder Stützvektor steht a: für welches a sind die Geraden parallel, schneiden sie sich; Fallunterscheidung.",
              "coverage": "new",
              "levels": {
                "1": "Parameter im Richtungsvektor von h: parallel für welches a",
                "2": "Parameter im Stützvektor von h: Schnittpunkt für welches a",
                "3": "Fallunterscheidung: für a = 1 schneidend, für a = 2 parallel verschieden, sonst windschief"
              },
              "typeHint": "mehrschrittig: Faktor (NF), a (NF), Auswahl der Lagen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-5-7-ebenen-im-raum-parameterform",
          "number": "5.7",
          "title": "Ebenen im Raum – Parameterform",
          "blocks": [
            {
              "id": "ebene-par-bestandteile",
              "title": "Stützvektor, Spannvektoren und Parameter; ist es überhaupt eine Ebene?",
              "description": "Bestandteile benennen; erkennen, ob eine Gleichung eine Ebene, eine Gerade oder einen Punkt beschreibt; für welches a ist es keine Ebene.",
              "coverage": "new",
              "levels": {
                "1": "Bestandteile einer gegebenen Gleichung nennen",
                "2": "Spannvektoren kollinear: beschreibt eine Gerade",
                "3": "Spannvektor o⃗ (Gerade), beide o⃗ (Punkt); Parameter a, für den keine Ebene entsteht"
              },
              "typeHint": "Auswahl (Formeloptionen), NF, mehrschrittig mit Parameter",
              "digital": "gut"
            },
            {
              "id": "ebene-par-drei-punkte",
              "title": "Parametergleichung aus drei Punkten aufstellen",
              "description": "Prüfen, ob die drei Punkte nicht auf einer Geraden liegen; Stützvektor, zwei Verbindungsvektoren, Gleichung als Spaltenvektoren.",
              "coverage": "new",
              "levels": {
                "1": "A, B, C ganzzahlig, nicht auf einer Geraden",
                "2": "negative Koordinaten, Stützpunkt wählbar (Vorgabe)",
                "3": "Punkte liegen auf einer Geraden: viele Ebenen; Dezimalzahlen"
              },
              "typeHint": "mehrschrittig: VF, Auswahl kollinear?, GL (feste Vorgabe), showIf-Zweig",
              "digital": "gut"
            },
            {
              "id": "ebene-par-gerade-punkt",
              "title": "Ebene aus Gerade und Punkt bzw. aus zwei Geraden",
              "description": "Gerade + Punkt außerhalb, zwei sich schneidende oder parallele Geraden legen eine Ebene fest; zwei windschiefe Geraden und ein Punkt auf der Geraden nicht.",
              "coverage": "new",
              "levels": {
                "1": "Gerade und Punkt außerhalb, Stützvektor wie g",
                "2": "Punkt liegt auf g (keine eindeutige Ebene), zwei sich schneidende Geraden",
                "3": "zwei parallele Geraden, zwei windschiefe Geraden legen keine Ebene fest"
              },
              "typeHint": "mehrschrittig: VF, Auswahl „Ebene vorhanden?“, GL (Vorgabe)",
              "digital": "gut"
            },
            {
              "id": "ebene-par-punktprobe",
              "title": "Punktprobe in der Ebene",
              "description": "p⃗ + r·u⃗ + s·v⃗ = q⃗: zwei Zeilen für r und s, dritte Zeile prüfen; unbekannte Koordinate a so, dass der Punkt in der Ebene liegt.",
              "coverage": "new",
              "levels": {
                "1": "Punkt liegt in E, Spannvektoren mit Nullkomponenten",
                "2": "Punkt liegt nicht in E, negative Parameter",
                "3": "Brüche, Spannvektoren ohne Nullen, unbekannte Koordinate a"
              },
              "typeHint": "mehrschrittig: r, s (NF/Bruch), Probe, Auswahl Fazit",
              "digital": "gut (von Hand, zwei Unbekannte)"
            },
            {
              "id": "ebene-par-weitere-gleichung",
              "title": "Weitere Gleichungen derselben Ebene (auch Koordinatenebenen)",
              "description": "Stützvektor ändern, Spannvektoren vervielfachen/kombinieren, Koordinatenebenen als Gleichung; Nachweis gleicher Ebene durch Punktprobe.",
              "coverage": "new",
              "levels": {
                "1": "Gleichung der x₁x₂-Ebene, zweite Gleichung mit anderem Stützpunkt",
                "2": "Stützvektor aus r = 1, s = 2; Spannvektoren 2u⃗ und −v⃗",
                "3": "beide Spannvektoren neu (u⃗ + v⃗, u⃗ − v⃗), offene Antwort"
              },
              "typeHint": "gebundene GL, mehrschrittig mit Zahlfeldern, offene Antwort mit Prüfung „gleiche Ebene“ (d)",
              "digital": "gut"
            },
            {
              "id": "ebene-par-figur",
              "title": "Ebenengleichung aus der Figur ablesen",
              "description": "Aus einem Quader oder aus Spurpunkten im Raumbild die Ecken ablesen und eine Parametergleichung aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "Seitenfläche eines Quaders",
                "2": "Diagonalebene (Rechteck durch zwei Kanten)",
                "3": "Ebene durch drei Spurpunkte auf den Achsen"
              },
              "typeHint": "Anzeige Raumbild, mehrschrittig: PF, VF, GL",
              "digital": "nur mit Raumbild (kein Ersatz)"
            },
            {
              "id": "ebene-par-sachkontext",
              "title": "Ebenen im Raum modellieren",
              "description": "Eine ebene Fläche (Sonnensegel, Dach, Tischplatte) im Raum: Koordinatensystem wählen, Befestigungspunkte, Parametergleichung, Punktprobe.",
              "coverage": "new",
              "levels": {
                "1": "Koordinatensystem vorgegeben, drei Punkte",
                "2": "Koordinatensystem aus Maßen wählen",
                "3": "Punktprobe: liegt der Haken in der Fläche? (Maße in m)"
              },
              "typeHint": "mehrschrittig: VF, GL, Auswahl Koordinatensystem, Punktprobe mit Einheit",
              "digital": "gut"
            },
            {
              "id": "ebene-par-punktmengen",
              "title": "Punktmengen mit Einschränkungen der Parameter beschreiben",
              "description": "x⃗ = r·a⃗ + s·b⃗ mit Bedingungen: r + s = 1 (Gerade), 0 ≤ r, s ≤ 1 (Parallelogramm), r, s ≥ 0 und r + s ≤ 1 (Dreieck); Eckpunkte angeben.",
              "coverage": "new",
              "levels": {
                "1": "eine Bedingung r = 0 oder s = 0 (Gerade durch O)",
                "2": "r + s = 1 (Gerade durch P und Q), 0 ≤ r, s ≤ 1 (Parallelogramm)",
                "3": "Dreieck, Eckpunkte angeben, Punkt auf dem Rand (r + s = 1)"
              },
              "typeHint": "Zuordnen Bedingung ↔ Punktmenge, Auswahl, PF",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-5-8-zueinander-orthogonale-vektoren-skalarprodukt",
          "number": "5.8",
          "title": "Zueinander orthogonale Vektoren – Skalarprodukt",
          "blocks": [
            {
              "id": "skalar-berechnen",
              "title": "Skalarprodukt berechnen und Orthogonalität prüfen",
              "description": "a⃗ · b⃗ = a₁b₁ + a₂b₂ + a₃b₃ (eine Zahl, kein Vektor), a⃗ · a⃗ = |a⃗|²; a⃗ ⊥ b⃗ ⇔ a⃗ · b⃗ = 0, auch bei Geraden.",
              "coverage": "new",
              "levels": {
                "1": "Vektoren mit ganzen Zahlen und Nullen",
                "2": "negative Komponenten, a⃗ · a⃗, Richtungsvektoren von Geraden",
                "3": "(2a⃗ + b⃗) · c⃗, Wurzelkomponenten (√2 · √2), Nullvektor"
              },
              "typeHint": "mehrschrittig: Produkte (NF), Summe, Auswahl orthogonal",
              "digital": "gut"
            },
            {
              "id": "skalar-koordinate-bestimmen",
              "title": "Fehlende Koordinate für Orthogonalität bestimmen",
              "description": "a⃗ · b⃗ = 0 als Gleichung für die unbekannte Komponente aufstellen und lösen, auch mit Parameter in zwei Komponenten.",
              "coverage": "new",
              "levels": {
                "1": "fehlende Koordinate mit Faktor 1",
                "2": "Faktor ≠ 1, Ergebnis Bruch",
                "3": "Parameter in zwei Komponenten (quadratische Gleichung, zwei Lösungen)"
              },
              "typeHint": "mehrschrittig: Gleichungsfeld, Wert (NF/Bruch), solset, Probe",
              "digital": "gut"
            },
            {
              "id": "skalar-orthogonaler-vektor",
              "title": "Einen zu a⃗ (und b⃗) orthogonalen Vektor angeben",
              "description": "Eine Komponente 0 setzen, zwei tauschen und ein Vorzeichen ändern; orthogonal zu zwei Vektoren gleichzeitig (LGS mit freier Wahl).",
              "coverage": "new",
              "levels": {
                "1": "Ebene: Komponenten tauschen, Vorzeichen ändern",
                "2": "Raum: eine Komponente 0 setzen, Gleichung mit einer Unbekannten",
                "3": "orthogonal zu zwei Vektoren (n₃ = 1 setzen), Probe mit beiden Skalarprodukten"
              },
              "typeHint": "Mehrfachauswahl, Gleichungsfeld, offene Antwort mit Prüfung „orthogonal zu“ (d)",
              "digital": "gut"
            },
            {
              "id": "skalar-rechengesetze",
              "title": "Rechengesetze des Skalarprodukts anwenden",
              "description": "Kommutativ, (r·a⃗)·b⃗ = r·(a⃗·b⃗), distributiv, a⃗ · a⃗ = |a⃗|²; typische Fehler: „Kürzen“, Assoziativgesetz.",
              "coverage": "new",
              "levels": {
                "1": "kommutativ und a⃗ · a⃗ = |a⃗|² am Zahlenbeispiel",
                "2": "(r·a⃗)·b⃗ = r·(a⃗·b⃗), (a⃗ + b⃗)·c⃗ ausmultiplizieren",
                "3": "Gegenbeispiele zu „a⃗·b⃗ = a⃗·c⃗ ⇒ b⃗ = c⃗“ und zum Assoziativgesetz"
              },
              "typeHint": "Zahlfelder, Auswahl wahr/falsch, Gegenbeispiele",
              "digital": "gut"
            },
            {
              "id": "skalar-viereck-dreieck",
              "title": "Vierecke und Dreiecke mit dem Skalarprodukt untersuchen",
              "description": "Diagonalen auf Orthogonalität prüfen, Raute und Quadrat unterscheiden, rechtwinkliges Dreieck mit Skalarprodukt, Quadrat aus Teilangaben ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Diagonalen eines Vierecks in der Ebene: Raute?",
                "2": "Dreieck im Raum rechtwinklig: welcher Winkel?",
                "3": "Quadrat aus A und B ergänzen (zwei Lösungen), Probe mit Skalarprodukt"
              },
              "typeHint": "mehrschrittig: VF, NF, Auswahl Viereck, PF, solset (Paare)",
              "digital": "gut"
            },
            {
              "id": "skalar-mittelsenkrechte",
              "title": "Mittelsenkrechte und Umkreismittelpunkt in der Ebene",
              "description": "Mittelsenkrechte einer Strecke (Mittelpunkt + senkrechter Richtungsvektor), Umkreismittelpunkt als Schnittpunkt zweier Mittelsenkrechten; im Raum ist die Mittelsenkrechte eine Ebene.",
              "coverage": "new",
              "levels": {
                "1": "Mittelsenkrechte von AB mit Gleichung",
                "2": "zwei Mittelsenkrechten, Schnittpunkt (LGS 2 × 2)",
                "3": "Umkreisradius, Probe mit dem dritten Punkt, Raumfrage"
              },
              "typeHint": "mehrschrittig: PF, Zahlfeld, GL (Vorgabe), r/s, PF, Auswahl",
              "digital": "gut"
            },
            {
              "id": "skalar-menge-beschreiben",
              "title": "Mengen von Vektoren beschreiben",
              "description": "Geometrisch beschreiben, welche Vektoren a⃗ · n⃗ = 0 (Ebene durch O), a⃗ · a⃗ = 9 (Kreis, Kugel), a⃗ · a⃗ = 0 (Nullvektor) erfüllen.",
              "coverage": "new",
              "levels": {
                "1": "a⃗ · a⃗ = 9 in der Ebene (Kreis, Radius 3)",
                "2": "a⃗ · n⃗ = 0 im Raum (Ebene durch O senkrecht zu n⃗)",
                "3": "a⃗ · a⃗ = 0 (nur Nullvektor), Ebene und Kugel zugleich (Kreis)"
              },
              "typeHint": "Zuordnen Bedingung ↔ Beschreibung, Auswahl, Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "skalar-beweis",
              "title": "Beweise mit dem Skalarprodukt führen",
              "description": "Gesetze allgemein zeigen (kommutativ, distributiv durch Koordinaten); Behauptung am Quader mit quadratischer Grundfläche beweisen; Schritte ordnen und ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Kommutativität koordinatenweise (Lückenformel)",
                "2": "Distributivgesetz allgemein, Kärtchen ordnen",
                "3": "Diagonale BD ⊥ Raumdiagonale EC im Quader mit quadratischer Grundfläche"
              },
              "typeHint": "Ordnen der Beweisschritte (Formel-Kärtchen bzw. Auswahl je Zeile), Lückenformel, Auswahl der Begründung",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-5-9-winkel-zwischen-vektoren",
          "number": "5.9",
          "title": "Winkel zwischen Vektoren",
          "blocks": [
            {
              "id": "vwinkel-projektion",
              "title": "Zerlegung und Projektion: a⃗ · b⃗ geometrisch deuten",
              "description": "b⃗ in einen zu a⃗ parallelen und einen orthogonalen Anteil zerlegen; a⃗ · b⃗ = |a⃗|·|b⃗∥| mit dem Skalarprodukt vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "a⃗ = (5 | 0 | 0), Anteile ablesen",
                "2": "a⃗ in Achsenrichtung, negative Projektion",
                "3": "a⃗ nicht in Achsenrichtung: b⃗∥ = (a⃗·b⃗)/(a⃗·a⃗)·a⃗, Probe b⃗⊥ · a⃗ = 0"
              },
              "typeHint": "mehrschrittig: VF, NF · Anzeige Pfeil (b) optional",
              "digital": "gut"
            },
            {
              "id": "vwinkel-berechnen",
              "title": "Winkel zwischen zwei Vektoren berechnen",
              "description": "cos(α) = (a⃗·b⃗)/(|a⃗|·|b⃗|), α = cos⁻¹(…) (Gradmaß, Rundung auf Zehntel), Winkel zwischen a⃗ und −b⃗.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Beträge (Quadrupel), Winkel spitz",
                "2": "Raum, Beträge keine Quadratzahlen, stumpfer Winkel",
                "3": "Winkel zwischen a⃗ und −b⃗ (180° − α), Kräfte im Sachkontext"
              },
              "typeHint": "mehrschrittig: Skalarprodukt, Betragsprodukt, Bruch cos(α), α (Rundung)",
              "digital": "gut (TR)"
            },
            {
              "id": "vwinkel-sonderfaelle",
              "title": "Winkel ohne Taschenrechner: Vorzeichen, Sonderfälle, Sonderwinkel",
              "description": "Spitz/rechtwinklig/stumpf aus dem Vorzeichen von a⃗ · b⃗; 0° und 180° bei Kollinearität; cos(α) = ½, 0, −½ ⇒ 60°, 90°, 120°; fehlende Komponente für einen Sonderwinkel.",
              "coverage": "new",
              "levels": {
                "1": "Vorzeichen des Skalarprodukts: spitz, rechter Winkel, stumpf",
                "2": "kollineare Vektoren: 0° bzw. 180° ohne Rechnung",
                "3": "Sonderwinkel 60°/120°/45° und fehlende Komponente für α = 60°"
              },
              "typeHint": "Auswahl, Zahlfelder in Grad, solset",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "vwinkel-dreieck",
              "title": "Winkel im Dreieck (und Viereck) berechnen",
              "description": "Je zwei Vektoren vom richtigen Eckpunkt aus, zwei Winkel, dritter über die Winkelsumme; Winkelsumme als Test, ob ein Viereck eben ist.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck in der Ebene mit ganzzahligen Punkten",
                "2": "Dreieck im Raum, alle drei Winkel",
                "3": "gleichschenkliges Dreieck (Basiswinkel gleich); windschiefes Viereck: Winkelsumme ≠ 360°"
              },
              "typeHint": "mehrschrittig: VF, NF (Rundung, roundSlack), Auswahl",
              "digital": "gut (TR)"
            },
            {
              "id": "vwinkel-geraden-schnitt",
              "title": "Schnittwinkel zweier Geraden bestimmen",
              "description": "Winkel zwischen den Richtungsvektoren; bei stumpfem Winkel der spitze Winkel 180° − α; Geraden durch zwei Punkte.",
              "coverage": "new",
              "levels": {
                "1": "zwei sich schneidende Geraden, Richtungsvektoren gegeben",
                "2": "negatives Skalarprodukt: Schnittwinkel 180° − α",
                "3": "Geraden durch je zwei Punkte, Sachkontext (Wanderwege, Maße in km)"
              },
              "typeHint": "mehrschrittig: Richtungsvektoren, Skalarprodukt, Winkel (Rundung), Auswahl spitz/stumpf",
              "digital": "gut (TR)"
            },
            {
              "id": "vwinkel-quader-diagonalen",
              "title": "Winkel zwischen Diagonalen im Würfel und Quader",
              "description": "Winkel zwischen Kante, Flächendiagonale und Raumdiagonale; zwischen zwei Raumdiagonalen im Quader; Koordinatensystem in einer Ecke.",
              "coverage": "new",
              "levels": {
                "1": "Würfel: Raumdiagonale und Kante (cos(α) = 1/√3)",
                "2": "Würfel: zwei Raumdiagonalen (cos(α) = ⅓)",
                "3": "Quader nur mit Maßen (12 × 8 × 6): Winkel zwischen Raumdiagonalen am Mittelpunkt"
              },
              "typeHint": "mehrschrittig: VF, Skalarprodukt, α (TR) · Anzeige Raumbild",
              "digital": "gut (TR)"
            },
            {
              "id": "vwinkel-fehlersuche",
              "title": "Fehler bei Skalarprodukt und Winkelberechnung finden",
              "description": "Typische Fehler: Betrag im Nenner vergessen, Taschenrechner im Bogenmaß, cos(α) statt α angegeben, Vektoren am falschen Eckpunkt.",
              "coverage": "new",
              "levels": {
                "1": "Nenner ohne |a⃗|·|b⃗|",
                "2": "Winkel im Bogenmaß (1,2 statt 68,9°)",
                "3": "drei Lösungen mit je anderem Fehler (richtig, Bogenmaß, cos(α) statt α), Zuordnen Fehler ↔ Person"
              },
              "typeHint": "Fehlersuche: Auswahl der Fehlerzeile, NF-Korrektur, Zuordnen Fehler ↔ Person",
              "digital": "gut (TR)"
            },
            {
              "id": "vwinkel-koerper-komplex",
              "title": "Winkel in Körpern in zusammengesetzten Figuren bestimmen",
              "description": "Koordinatensystem sinnvoll wählen; Winkel zwischen Kanten, Diagonalen und Seitenhöhen einer Pyramide oder eines Pyramidenstumpfs aus mehreren Teilschritten.",
              "coverage": "new",
              "levels": {
                "1": "gerade Pyramide: Winkel zwischen Kante und Grundkantendiagonale",
                "2": "Pyramidenstumpf (Turmaufsatz, Lampenschirm): Kante gegen Grundkante, Kantenlänge",
                "3": "Seitenfläche: Trapezwinkel, Neigung über die Seitenhöhe, Winkelsumme als Kontrolle"
              },
              "typeHint": "mehrschrittig: PF, VF, α (TR), Auswahl der Kontrolle · Anzeige Raumbild optional",
              "digital": "gut (TR)"
            },
            {
              "id": "vwinkel-koerper-sachkontext",
              "title": "Winkel und Längen in Körpern im Sachkontext",
              "description": "Eine Anlage (Pavillondach, Zeltdach) in ein Koordinatensystem legen und begründen; Neigungswinkel einer Kante zur Bodendiagonalen, Kantenlänge, Volumen, Plausibilität.",
              "coverage": "new",
              "levels": {
                "1": "Koordinatensystem vorgegeben: Winkel zur Bodendiagonalen",
                "2": "Koordinatensystem wählen und begründen, Dachkantenlänge",
                "3": "zusätzlich Volumen mit Einheit, Plausibilitätsprüfung (Größenordnung)"
              },
              "typeHint": "mehrschrittig: PF, Winkel (TR), Volumen mit Einheit, Auswahl Koordinatensystem · Anzeige Raumbild optional",
              "digital": "gut (TR)"
            }
          ]
        },
        {
          "id": "k12-streifzug-vektoren-in-anderen-zusammenhaengen",
          "number": "",
          "title": "Streifzug: Vektoren in anderen Zusammenhängen",
          "blocks": [
            {
              "id": "vekanw-warenliste",
              "title": "Warenlisten und Bestellungen mit Vektoren berechnen",
              "description": "Mengen als Vektoren mit vier bis fünf Komponenten, Gesamtbedarf aus Stückzahlen als Linearkombination, Bestand − Bedarf.",
              "coverage": "new",
              "levels": {
                "1": "zwei Modelle, Gesamtbedarf bei bestimmten Stückzahlen",
                "2": "drei Modelle, vier Teile",
                "3": "Bestand abziehen: negative Zeilen = nachbestellen"
              },
              "typeHint": "mehrschrittig: Vektorfelder mit 4 Feldern, Auswahl der Zeilenbedeutung",
              "digital": "gut"
            },
            {
              "id": "vekanw-kraefte-geschwindigkeiten",
              "title": "Skalare und vektorielle Größen; Kräfte und Geschwindigkeiten addieren",
              "description": "Skalar und vektoriell unterscheiden; Kräfte und Geschwindigkeiten in der Ebene als Vektoren addieren, Betrag und Richtungswinkel.",
              "coverage": "new",
              "levels": {
                "1": "sechs Größen skalar/vektoriell zuordnen, Tempo vs. Geschwindigkeit",
                "2": "zwei senkrechte Geschwindigkeiten (Boot und Strömung): Betrag und Richtung mit tan⁻¹",
                "3": "zwei Kräfte mit Winkel 40°: Komponenten, Summenkraft, Betrag (Kosinussatz als Kontrolle)"
              },
              "typeHint": "Zuordnen (zwei Kisten), VF, Betrag und Winkel (TR)",
              "digital": "gut (TR)"
            }
          ],
          "optional": true
        },
        {
          "id": "k12-5-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "spiel-kollisionskurs",
              "title": "Spiel: Kollisionskurs",
              "description": "Zwei Drohnen fliegen auf Geraden im Raum. Stelle einen Wert ein und starte den Flug. Schneiden sich die Wege? Und stoßen die Drohnen wirklich zusammen, also zur selben Zeit am selben Ort?",
              "coverage": "new",
              "levels": {
                "1": "Wege sollen sich schneiden, die dritte Komponente der Richtung gesucht",
                "2": "Schnittpunkt gegeben, Start so verschieben, dass die Drohnen zusammenstoßen",
                "3": "Schnittpunkt gesucht, Tempo so einstellen, dass beide gleichzeitig ankommen"
              },
              "typeHint": "Spiel (Draufsicht und Seitenansicht mit Flug-Animation, Zeitleiste, ein Wert mit Plus/Minus), allein am Tablet",
              "digital": "gut (gewertet wird die Rechnung mit Parametern t und s)",
              "entwurf": true
            },
            {
              "id": "knobel-qvek-wuerfel",
              "title": "Der fehlende Punkt",
              "description": "Von einem Würfel oder Quader mit achsenparallelen Kanten sind einige Ecken gegeben. Die fehlenden Ecken, Verbindungsvektoren und die Raumdiagonale bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel mit gerader Kantenlänge, G, Vektor BG und Mitte der Raumdiagonalen",
                "2": "Quader mit Ecke C und G, Länge der Raumdiagonalen",
                "3": "nur A und G gegeben, B, E, H und ein Vektor"
              },
              "typeHint": "Punktfelder und Vektorfelder mit gezielten Fehlerhinweisen, Zahlfeld",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qvek-schnitt",
              "title": "Schnittpunkt gesucht",
              "description": "In der Gleichung einer Geraden h fehlt eine Zahl. Sie so wählen, dass h die Gerade g schneidet, den Schnittpunkt bestimmen, und danach erklären, für welche Zahlen die Geraden windschief sind.",
              "coverage": "new",
              "levels": {
                "1": "kleine Richtungsvektoren, Schnittpunkt, windschiefe Lagen",
                "2": "größere Richtungsvektoren",
                "3": "zusätzlich die Parameterwerte r und s am Schnittpunkt"
              },
              "typeHint": "Zahlenlücke in der Geradengleichung mit Bedingung (genau eine Zahl bzw. zwei verschiedene), Punktfeld, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qvek-rechtwinklig",
              "title": "Dreieck mit rechtem Winkel",
              "description": "Ein Punkt C(t | y | z) bewegt sich auf einer Geraden. Für welche t hat das Dreieck ABC einen rechten Winkel bei B, bei C oder bei A? Bei C gibt es zwei Lösungen, und der Satz des Thales erklärt, warum.",
              "coverage": "new",
              "levels": {
                "1": "rechter Winkel bei B, linear in t",
                "2": "rechter Winkel bei C, quadratische Gleichung mit zwei Lösungen",
                "3": "alle drei Ecken nacheinander"
              },
              "typeHint": "Vektorfeld, Zahlfelder, Zahlenlücken mit Bedingung (beide Lösungen, verschieden), Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qvek-senkrecht",
              "title": "Welche Vektoren stehen senkrecht?",
              "description": "Vektoren angeben, die zu einem oder zu zwei gegebenen Vektoren orthogonal sind. Es gibt viele richtige Antworten. Danach Betrag, Richtung und Begründung.",
              "coverage": "new",
              "levels": {
                "1": "orthogonal zu a, auch mit erster Komponente 0",
                "2": "orthogonal zu a und b, Vielfache mit vorgegebener dritter Komponente",
                "3": "Skalarprodukt, Normalenrichtung und ihr Betrag"
              },
              "typeHint": "Vektorfeld mit Regel „orthogonal“ (jeder passende Vektor zählt), Zahlenlücke mit Bedingung in einer Komponente, Auswahl der Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-qvek-schwerpunkt",
              "title": "Schwerpunkt als Mittelwert",
              "description": "Den Schwerpunkt eines Dreiecks oder Tetraeders als Mittelwert der Ortsvektoren der Ecken bestimmen und das Teilungsverhältnis der Seitenhalbierenden (2 : 1) bzw. der Verbindung zum Flächenschwerpunkt (3 : 1) herausfinden.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck, Schwerpunkt, Seitenmitte, Verhältnis",
                "2": "mit der Summe der Ortsvektoren als Zwischenschritt",
                "3": "Tetraeder, Schwerpunkt der Grundfläche, Verhältnis 3 : 1"
              },
              "typeHint": "Punktfelder, Vektorfeld, Zahlfelder für das Verhältnis, Auswahl der Begründung",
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
      "id": "k12-kapitel-6",
      "number": "6",
      "title": "Ebenen und ihre Lagebeziehungen",
      "sections": [
        {
          "id": "k12-6-1-normalengleichung-und-koordinatengleichung-einer-ebene",
          "number": "6.1",
          "title": "Normalengleichung und Koordinatengleichung einer Ebene",
          "blocks": [
            {
              "id": "ebene-nk-normalenvektor",
              "title": "Normalenvektor erkennen und angeben",
              "description": "Aus Koordinaten- und Normalengleichung einen Normalenvektor ablesen; jedes (auch negative) Vielfache ist ein Normalenvektor; bei der Parameterform den Vektor wählen, der auf beiden Spannvektoren senkrecht steht.",
              "coverage": "new",
              "levels": {
                "1": "Koeffizienten ablesen (E: 2x₁ + 5x₂ + 3x₃ = 12), fehlende Variable = Koeffizient 0, Normalengleichung ablesen",
                "2": "Vielfache und Gegenvektor erkennen (Mehrfachauswahl), eigener Vektor mit kleinsten ganzen Zahlen",
                "3": "Parameterform: Vektor senkrecht zu beiden Spannvektoren; Distraktoren: Spannvektor, Stützvektor, nur zu einem Spannvektor senkrecht"
              },
              "typeHint": "Vektorfelder (Spalte, Gruppe `vec`: collinear/orthogonal), Auswahl (Mehrfach)",
              "digital": "gut"
            },
            {
              "id": "ebene-nk-normalengleichung",
              "title": "Normalengleichung aus Punkt und Normalenvektor aufstellen",
              "description": "Stützvektor und Normalenvektor einsetzen, (x⃗ − p⃗) · n⃗ = 0; Reihenfolge, Minus in der Klammer; Ebene durch den Ursprung.",
              "coverage": "new",
              "levels": {
                "1": "P und n⃗ gegeben, ganze Zahlen: Ortsvektor, passende Gleichung wählen",
                "2": "Negative Koordinaten, Null im Normalenvektor, Differenzvektor x⃗ − p⃗",
                "3": "Ebene durch den Ursprung (Klammer entfällt); Sachtext: welcher der drei Vektoren ist der Normalenvektor (Solarmodul, Glasscheibe)"
              },
              "typeHint": "Spaltenvektor-Felder (Ortsvektor, Differenzvektor), Auswahl der Gleichung (Formel-Optionen)",
              "digital": "gut"
            },
            {
              "id": "ebene-nk-zu-koord",
              "title": "Von der Normalengleichung zur Koordinatengleichung",
              "description": "Skalarprodukt p⃗ · n⃗ ausrechnen, d bestimmen, Koordinatengleichung angeben (n⃗ vorgegeben).",
              "coverage": "new",
              "levels": {
                "1": "n⃗ und P gegeben, kleine Zahlen",
                "2": "Normalengleichung in der Klammerform, Nullen im Normalenvektor",
                "3": "n⃗ · x⃗ = n⃗ · p⃗ ohne Klammer, negative Koeffizienten (Vorzeichen von d)"
              },
              "typeHint": "mehrschrittig: Zahlfeld d, Koordinatengleichung als vier Zahlfelder (n⃗ vorgegeben, nur d gesucht)",
              "digital": "gut"
            },
            {
              "id": "ebene-koord-zu-nk",
              "title": "Von der Koordinatengleichung zur Normalengleichung",
              "description": "Punkt der Ebene durch Nullsetzen zweier Koordinaten (bzw. freie Wahl bei fehlender Variable), Normalenvektor aus den Koeffizienten; passende Normalengleichung wählen.",
              "coverage": "new",
              "levels": {
                "1": "2x₁ + 5x₂ + 3x₃ = 12: Punkt (6 | 0 | 0), Normalenvektor, Gleichung wählen",
                "2": "Koeffizient 0 (x₂ fehlt): Punkt frei wählbar, Null an der richtigen Stelle",
                "3": "Gemeinsamer Teiler (4x₁ − 6x₂ + 10x₃ = 8), nur ein ganzzahliger Spurpunkt, Normalenvektor gekürzt oder nicht"
              },
              "typeHint": "Vektorfelder (Punkt der Ebene: Regel `onPlane`; Normalenvektor: `collinear`), Auswahl der Normalengleichung",
              "digital": "gut"
            },
            {
              "id": "ebene-koord-punktprobe",
              "title": "Punktprobe und fehlende Koordinate",
              "description": "Koordinaten einsetzen (Koordinaten- und Normalengleichung), wahr/falsch; fehlende Koordinate oder Parameter so bestimmen, dass der Punkt in der Ebene liegt.",
              "coverage": "new",
              "levels": {
                "1": "Koordinatengleichung, drei Punkte, Tabelle linke Seite und liegt/liegt nicht",
                "2": "Normalengleichung gegeben: Skalarprodukt (P − p⃗) · n⃗ je Punkt",
                "3": "Fehlende Koordinate P(2 | a | 1); Parameter k in der Ebenengleichung; Probe"
              },
              "typeHint": "Tabelle (Zahl- und Auswahl-Lücken), Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "ebene-nk-dieselbe-ebene",
              "title": "Beschreiben zwei Gleichungen dieselbe Ebene?",
              "description": "Vielfaches der Koordinatengleichung (d mitgeprüft), gleiches n⃗ mit anderem d: parallel, nicht identisch; Normalenvektoren verschiedener Länge sind erlaubt.",
              "coverage": "new",
              "levels": {
                "1": "Zweite Gleichung ist ein ganzzahliges Vielfaches (Faktor), identisch oder parallel",
                "2": "Faktor −2 oder ½, d nicht mitgeändert (parallel)",
                "3": "Normalengleichung gegen Koordinatengleichung (d zuerst berechnen)"
              },
              "typeHint": "Auswahl (kollinear?, identisch / parallel / schneidend), Zahlfeld Faktor mit `showIf`",
              "digital": "gut"
            },
            {
              "id": "ebene-nk-aussagen",
              "title": "Aussagen über Normalenvektor und Gleichung beurteilen",
              "description": "Wahr/falsch mit Begründung: Normalenvektoren derselben Ebene kollinear, orthogonal zu einem Spannvektor reicht nicht, nur d verändert ⇒ parallel.",
              "coverage": "new",
              "levels": {
                "1": "Zwei Aussagen zu n⃗",
                "2": "Vier Aussagen gemischt mit Zahlen",
                "3": "Aussagen mit „jeder / es gibt“, Gegenbeispiel wählen"
              },
              "typeHint": "Auswahl (wahr/falsch) mit Begründungs-Auswahl",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-6-2-ebenengleichungen-umformen-das-vektorprodukt",
          "number": "6.2",
          "title": "Ebenengleichungen umformen – das Vektorprodukt",
          "blocks": [
            {
              "id": "vprod-berechnen",
              "title": "Vektorprodukt berechnen",
              "description": "Komponentenweise nach der Kreuzregel, Vorzeichen der mittleren Komponente; Ergebnis kürzen.",
              "coverage": "new",
              "levels": {
                "1": "Einheitsvektoren und Nullen (e⃗₁ × e⃗₂)",
                "2": "Ganze Zahlen −3 bis 4",
                "3": "Ergebnis auf teilerfremde Zahlen kürzen (erste Zahl positiv), negative Zahlen in allen Komponenten"
              },
              "typeHint": "Spaltenvektor-Feld (Ergebnis), feste Lösung",
              "digital": "gut (kleine Zahlen)"
            },
            {
              "id": "vprod-eigenschaften",
              "title": "Eigenschaften des Vektorprodukts nutzen",
              "description": "n⃗ = a⃗ × b⃗ steht auf a⃗ und b⃗ senkrecht (Probe mit Skalarprodukt); a⃗ × b⃗ = o⃗ genau bei kollinearen Vektoren; Rechenregeln b⃗ × a⃗ = −(a⃗ × b⃗), a⃗ × a⃗ = o⃗; Ausdrücke einordnen.",
              "coverage": "new",
              "levels": {
                "1": "Probe zu gegebenem n⃗ (richtig oder fehlerhaft): Skalarprodukte, ist n⃗ Normalenvektor",
                "2": "Nullvektor ⇒ kollinear (Auswahl), a⃗ × b⃗ berechnen und deuten",
                "3": "Rechenregeln: b⃗ × a⃗, a⃗ × a⃗, (2a⃗) × b⃗; Ausdruck als Zahl, Vektor, Nullvektor oder nicht definiert einordnen"
              },
              "typeHint": "Zahlfelder (Skalarprodukte), Spaltenvektor-Feld, Auswahl je Ausdruck",
              "digital": "gut"
            },
            {
              "id": "ebene-umf-par-zu-nk",
              "title": "Parametergleichung in Normalen- und Koordinatengleichung umformen",
              "description": "n⃗ = u⃗ × w⃗, d = n⃗ · p⃗, Koordinatengleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "Spannvektoren mit Nullen (Kreuzprodukt einfach), Stützvektor ≠ o⃗",
                "2": "Allgemeine Spannvektoren, ohne Stützvektor (durch den Ursprung)",
                "3": "Kürzen des Normalenvektors (gemeinsamer Teiler), d mit kürzen"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Feld (n⃗), Koordinatengleichung als offene Antwort (Gruppe `coordEq`, Ersatz: vier Zahlfelder mit Normierung)",
              "digital": "gut"
            },
            {
              "id": "ebene-umf-drei-punkte",
              "title": "Aus drei Punkten die Koordinatengleichung bestimmen",
              "description": "p⃗ = OA⃗, u⃗ = AB⃗, w⃗ = AC⃗, dann n⃗ und Koordinatengleichung; Probe mit einem vierten Punkt.",
              "coverage": "new",
              "levels": {
                "1": "Punkte mit kleinen ganzen Zahlen und Nullen",
                "2": "Punkte mit negativen Koordinaten",
                "3": "Punkte auf den Achsen (Spurpunkte), Kürzen"
              },
              "typeHint": "mehrschrittig: Spaltenvektoren (AB⃗, AC⃗, n⃗), Koordinatengleichung (`coordEq`), Auswahl Probe",
              "digital": "gut"
            },
            {
              "id": "ebene-umf-ohne-vprod",
              "title": "Koordinatengleichung aus drei Punkten ohne Vektorprodukt (Gleichungssystem)",
              "description": "Punkte in n₁x₁ + n₂x₂ + n₃x₃ = d einsetzen, d vorgeben, 3×3-System von Hand lösen.",
              "coverage": "new",
              "levels": {
                "1": "Punkte auf den Achsen (je Gleichung eine Unbekannte)",
                "2": "Punkte in Koordinatenebenen",
                "3": "Allgemeine Punkte, Lösung (1 | 2 | 3) bei d = 6"
              },
              "typeHint": "mehrschrittig: Zahlfelder a, b, c, Koordinatengleichung (`coordEq`), Auswahl Probe",
              "digital": "gut (konstruierte Zahlen)"
            },
            {
              "id": "ebene-umf-koord-zu-par",
              "title": "Von der Koordinatengleichung zur Parametergleichung",
              "description": "Stützpunkt (Spurpunkt) und zwei linear unabhängige Vektoren orthogonal zu n⃗; mehrere richtige Lösungen.",
              "coverage": "new",
              "levels": {
                "1": "Koordinatengleichung mit nur einer Variablen (x₃ = 4)",
                "2": "Zwei Variablen (x₁ + 2x₂ = 6): eine Richtung in x₃-Richtung",
                "3": "Alle drei Koeffizienten ≠ 0"
              },
              "typeHint": "Spaltenvektor-Gruppe `plane` (dieselbe Ebene wie E), Punktfeld `onPlane`",
              "digital": "gut"
            },
            {
              "id": "ebene-umf-gerade-orthogonal",
              "title": "Ebene orthogonal zu einer Geraden durch einen Punkt",
              "description": "Richtungsvektor = Normalenvektor, Punkt als Stützvektor; Koordinaten- und Parametergleichung; Mittelebene einer Strecke.",
              "coverage": "new",
              "levels": {
                "1": "Gerade durch den Ursprung, Normalenvektor = Richtungsvektor",
                "2": "Gerade in Parameterform mit Stützvektor, Punkt P beliebig",
                "3": "Gerade durch zwei Punkte, Ebene durch den Mittelpunkt der Strecke"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Feld, Koordinatengleichung (`coordEq`), Gruppe `plane`",
              "digital": "gut"
            },
            {
              "id": "ebene-umf-gerade-punkt",
              "title": "Ebene aus Gerade und Punkt oder zwei Geraden",
              "description": "Verbindungsvektor und Richtungsvektor als Spannvektoren; zwei sich schneidende oder parallele Geraden legen eine Ebene fest; windschief nicht.",
              "coverage": "new",
              "levels": {
                "1": "Gerade und Punkt (nicht auf g)",
                "2": "Zwei sich schneidende Geraden (windschief in 20 %)",
                "3": "Parallele Geraden, Punkt auf g (keine eindeutige Ebene)"
              },
              "typeHint": "mehrschrittig: Spaltenvektoren, Koordinatengleichung (`coordEq`), Auswahl Lage mit `showIf`",
              "digital": "gut"
            },
            {
              "id": "ebene-umf-geeignete-form",
              "title": "Welche Form der Ebenengleichung ist günstig?",
              "description": "Aufgabentyp ↔ Darstellungsform (Parameterform: Punkte erzeugen, drei Punkte; Normalenform: orthogonal zu g; Koordinatenform: Punktprobe, Spurpunkte, Schnitt mit Gerade), hilfsmittelfrei.",
              "coverage": "new",
              "levels": {
                "1": "Drei Aufgaben, drei Formen",
                "2": "Aufgaben mit zwei möglichen Formen, Begründung wählen",
                "3": "Aufgabenfolge: günstigste Reihenfolge der Umformungen"
              },
              "typeHint": "Auswahl mit Begründungs-Auswahl",
              "digital": "gut"
            },
            {
              "id": "ebene-umf-sachkontext",
              "title": "Ebenen aus Sachsituationen aufstellen (Dach, Zelt, Laser und Glasscheibe)",
              "description": "Koordinatensystem sinnvoll wählen, Punkte der Fläche bestimmen, Koordinatengleichung; Laserstrahl rechtwinklig auf Glasscheibe.",
              "coverage": "new",
              "levels": {
                "1": "Dachfläche durch drei Eckpunkte (Zahlen vorgegeben), Punktprobe Mastfuß",
                "2": "Koordinatensystem selbst wählen (Auswahl) und Eckpunkte der Zeltwand bestimmen",
                "3": "Laserstrahl trifft Glasscheibe rechtwinklig: Normalenvektor, d in dm, Gleichung"
              },
              "typeHint": "mehrschrittig: Auswahl Koordinatensystem, Punktfelder, Koordinatengleichung (`coordEq`), Zahlfeld mit Einheit · Anzeige coord3 (Schuppen, Dach)",
              "digital": "gut"
            },
            {
              "id": "ebene-nk-fehlersuche",
              "title": "Fehler beim Aufstellen von Normalen- und Koordinatengleichungen finden",
              "description": "Typische Fehler: Vorzeichen bei d, n⃗ aus dem Stützvektor, mittlere Komponente im Vektorprodukt, Reihenfolge, Probe fehlt.",
              "coverage": "new",
              "levels": {
                "1": "Vorzeichenfehler bei d",
                "2": "n⃗ aus dem Stützvektor, Vorzeichen in der mittleren Komponente",
                "3": "Drei Lösungen mit je anderem Fehler, eine fehlerfrei in 30 %"
              },
              "typeHint": "Fehlersuche (Formelzeilen): Auswahl der Fehlerzeile, Zahlfeld/Vektorfeld Korrektur, Auswahl Fehlerart je Person",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-6-3-ebenen-veranschaulichen",
          "number": "6.3",
          "title": "Ebenen veranschaulichen",
          "blocks": [
            {
              "id": "spur-punkte-berechnen",
              "title": "Spurpunkte einer Ebene berechnen",
              "description": "Zwei Koordinaten null setzen, dritte ausrechnen; kein Spurpunkt, wenn die Gleichung keine Lösung hat.",
              "coverage": "new",
              "levels": {
                "1": "Alle Koeffizienten ≠ 0, Spurpunkte ganzzahlig",
                "2": "Dezimalzahlen (1,5) und negative Werte",
                "3": "Ebene parallel zu einer Achse (ein oder zwei Spurpunkte fehlen)"
              },
              "typeHint": "mehrschrittig: Punktfelder (Tripel), Auswahl „Spurpunkt vorhanden?“ mit `showIf`",
              "digital": "gut"
            },
            {
              "id": "spur-anzahl-lage",
              "title": "Anzahl der Spurpunkte und besondere Lage erkennen",
              "description": "Aus den Koeffizienten: Schnitt mit jeder Achse (kein/ein Punkt/ganze Achse), Ebene durch den Ursprung, Aussagen über Spurpunkte und Spurgeraden.",
              "coverage": "new",
              "levels": {
                "1": "Gleichungen mit nur einer Variablen (x₃ = 4)",
                "2": "Gleichungen mit zwei Variablen, Ebene durch O enthält eine Achse",
                "3": "Ebenen durch den Ursprung (nur O als Spurpunkt), Aussagen über Spurpunkte und Spurgeraden mit Gegenbeispiel"
              },
              "typeHint": "Tabelle (Auswahl je Achse), Zahlfeld Anzahl, Auswahl (wahr/falsch)",
              "digital": "gut"
            },
            {
              "id": "spur-geraden-bestimmen",
              "title": "Spurgeraden bestimmen",
              "description": "Schnittgerade mit einer Koordinatenebene: zwei Spurpunkte bzw. ein Spurpunkt und die Achsenrichtung; Gleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "Spurgerade in der x₁x₂-Ebene durch zwei Spurpunkte",
                "2": "Spurgerade in der x₂x₃- oder x₁x₃-Ebene",
                "3": "Ebene parallel zu einer Achse: Spurgerade parallel zur Achse"
              },
              "typeHint": "mehrschrittig: Punktfelder, Geradengleichung (`line`)",
              "digital": "gut"
            },
            {
              "id": "ebene-bild-achsenabschnitt",
              "title": "Koordinatengleichung aus den Spurpunkten (bruchfrei)",
              "description": "x₁/u + x₂/v + x₃/w = 1 mit dem kgV bruchfrei machen; bei zwei Spurpunkten (parallel zu einer Achse) oder Spurgeraden.",
              "coverage": "new",
              "levels": {
                "1": "Drei ganzzahlige Spurpunkte, Achsenabschnittsform",
                "2": "kgV mit gemeinsamen Teilern, negative Spurpunkte",
                "3": "Dezimal-Spurpunkte (0,5), zwei Spurpunkte, Spurgeraden"
              },
              "typeHint": "mehrschrittig: Bruchform mit Nenner-Lücken, Zahlfeld kgV, Koordinatengleichung (`coordEq`)",
              "digital": "gut"
            },
            {
              "id": "ebene-bild-aus-bild",
              "title": "Ebene aus dem Schrägbild bestimmen",
              "description": "Spurpunkte aus dem Raumbild an den Achsenmarken ablesen, Koordinatengleichung aufstellen, besondere Lage angeben.",
              "coverage": "new",
              "levels": {
                "1": "Spurdreieck mit drei beschrifteten Punkten",
                "2": "Nur das Ebenenstück mit markierten Achsenpunkten, negative Spurpunkte",
                "3": "Parallel zu einer Achse: Gleichung ohne diese Variable, Lage benennen"
              },
              "typeHint": "Anzeige coord3 (Ebenenstück, Spurpunkte), Punktfelder, Koordinatengleichung (`coordEq`)",
              "digital": "mittel (Ablesen im Schrägbild; Zeichnen entfällt)"
            },
            {
              "id": "ebene-bild-zuordnen",
              "title": "Gleichung und Ebenenausschnitt zuordnen",
              "description": "Zu einem Ebenenstück im Raumbild die richtige Gleichung wählen (Vertauschen der Achsen, Vorzeichen, d).",
              "coverage": "new",
              "levels": {
                "1": "Drei Spurpunkte positiv, vier Koordinatengleichungen",
                "2": "Ähnliche Gleichungen (Vorzeichen eines Koeffizienten)",
                "3": "Gleichungen in Normalen-, Parameter- und Koordinatenform zu einem Bild"
              },
              "typeHint": "Anzeige coord3 (ein Ebenenstück), Auswahl unter Gleichungen",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-6-4-gegenseitige-lage-von-ebenen-und-geraden",
          "number": "6.4",
          "title": "Gegenseitige Lage von Ebenen und Geraden",
          "blocks": [
            {
              "id": "ebene-lage-gerade-entscheiden",
              "title": "Lage von Gerade und Ebene entscheiden",
              "description": "u⃗ · n⃗ berechnen; bei 0 Punktprobe mit dem Stützpunkt; drei Fälle (schneidet / echt parallel / liegt in E).",
              "coverage": "new",
              "levels": {
                "1": "u⃗ · n⃗ ≠ 0 (Schnitt) oder = 0, ja/nein",
                "2": "Alle drei Fälle, ganzzahlig",
                "3": "Ebene mit fehlenden Variablen, g = Koordinatenachse, Normalengleichung"
              },
              "typeHint": "mehrschrittig: Zahlfeld u⃗ · n⃗, Zahlfeld p⃗ · n⃗ (`showIf`), Auswahl (drei Fälle)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-ohne-rechnung",
              "title": "Lage ohne Rechnung aus den Vektoren erkennen",
              "description": "Zuordnen je Gerade: liegt in E / parallel, nicht in E / schneidet orthogonal / schneidet nicht orthogonal; u⃗ ∥ n⃗ und u⃗ ⊥ n⃗ an den Zahlen sehen.",
              "coverage": "new",
              "levels": {
                "1": "Vier Fälle, offensichtliche Vektoren (Vielfache, Aufpunkt der Normalengleichung)",
                "2": "Vier Geraden, Fälle gemischt, Koordinatengleichung statt Normalengleichung",
                "3": "n⃗ aus der Normalengleichung, g in Parameterform mit Stützvektor in E"
              },
              "typeHint": "Auswahl je Gerade (vier Fälle)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-durchstosspunkt-koord",
              "title": "Durchstoßpunkt bei Ebene in Koordinatenform",
              "description": "Allgemeinen Punkt der Geraden einsetzen, Gleichung in t lösen, t einsetzen; Anzahl gemeinsamer Punkte (0, 1, unendlich viele).",
              "coverage": "new",
              "levels": {
                "1": "Gerade durch den Ursprung, kleine Zahlen",
                "2": "Allgemeine Gerade, t ganzzahlig",
                "3": "Negative Koordinaten, drei Fälle (kein, ein, unendlich viele Punkte)"
              },
              "typeHint": "mehrschrittig: Formel-Zahlfelder `☐t + ☐`, Zahlfeld t, Punktfeld D, Probe, Auswahl Anzahl mit `showIf`",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-durchstosspunkt-par",
              "title": "Durchstoßpunkt bei Ebene in Parameterform",
              "description": "Umformen in Koordinatenform (n⃗ = u⃗ × w⃗), dann Gleichung in t; Durchstoßpunkt.",
              "coverage": "new",
              "levels": {
                "1": "Spannvektoren mit Nullen",
                "2": "Allgemeine Spannvektoren",
                "3": "Sachtext (Seil und Hang, Lichtstrahl und Dachfläche) mit Einheiten"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Feld (n⃗), Koordinatengleichung (`coordEq`), Zahlfeld t, Punktfeld D",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-gerade-konstruieren",
              "title": "Gerade mit vorgegebener Lage zur Ebene angeben",
              "description": "Gerade, die E orthogonal schneidet / schneidet, aber nicht orthogonal / parallel (nicht in E) / in E liegt; durch einen Punkt; mehrere richtige Lösungen.",
              "coverage": "new",
              "levels": {
                "1": "Orthogonal schneiden in D (Richtung = n⃗)",
                "2": "Parallel, nicht in E; in E liegend",
                "3": "Durch einen gegebenen Punkt, nicht orthogonal; E durch drei Punkte gegeben"
              },
              "typeHint": "Lage-Gruppe `lageGE` (Stütz- und Richtungsvektor; Ersatz: Vektorgruppen `vec` und Auswahl unter drei Geraden)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-parameter",
              "title": "Lage mit einem Parameter untersuchen",
              "description": "Für welchen Wert von a ist u⃗ · n⃗ = 0, liegt g_a in E; Geradenschar und Büschel, Schnittpunkte bilden eine Gerade.",
              "coverage": "new",
              "levels": {
                "1": "Richtungsvektor mit Parameter a, Wert für „parallel zur Ebene“",
                "2": "Zwei Bedingungen: g_a liegt in E (Richtung und Stützpunkt)",
                "3": "Büschel durch T: Schnittpunkte für zwei Werte von a, Schnittgerade h"
              },
              "typeHint": "mehrschrittig: Formel-Zahlfelder `☐a + ☐`, Zahlfeld a, Punktfelder, Geradengleichung (`line`)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-sachkontext",
              "title": "Durchstoßpunkt und Schatten im Sachkontext",
              "description": "Mast auf einer Dachfläche, Sonnenstrahl, Schattenende und Länge; Laserstrahl auf Glasscheibe; Strahlrichtung aus dem Schatten.",
              "coverage": "new",
              "levels": {
                "1": "Sonnenstrahl und Dach als Koordinatengleichung, Schattenende D",
                "2": "Schattenlänge als Betrag (Rundung auf Zehntel), Laserstrahl",
                "3": "Umgekehrt: zu gegebenem Schatten eine Strahlrichtung angeben"
              },
              "typeHint": "mehrschrittig: Zahlfeld t, Punktfeld D, Zahlfeld Länge (TR, Zehntel, mit Einheit), Spaltenvektor-Feld",
              "digital": "gut (TR)"
            },
            {
              "id": "ebene-lage-wuerfel",
              "title": "Schnittpunkte im Würfel: Raumdiagonale und Ebene",
              "description": "Würfel mit Koordinaten der Ecken; Ebene durch drei Ecken, Gerade durch zwei Ecken, Schnittpunkt; Teilungsverhältnis.",
              "coverage": "new",
              "levels": {
                "1": "Ebene durch B, D, E, Gerade durch A und G (Kante 3, 6 oder 9)",
                "2": "Ebene durch A, F, H, Gerade durch C und E",
                "3": "Teilungsverhältnis der Raumdiagonale (Auswahl)"
              },
              "typeHint": "mehrschrittig: Koordinatengleichung (`coordEq`), Bruch t, Punktfeld · Anzeige coord3 (Würfel, Ebenenstück)",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-6-5-gegenseitige-lage-von-ebenen",
          "number": "6.5",
          "title": "Gegenseitige Lage von Ebenen",
          "blocks": [
            {
              "id": "ebene-lage-ebenen-entscheiden",
              "title": "Lage zweier Ebenen aus den Koordinatengleichungen entscheiden",
              "description": "n⃗₁ und n⃗₂ kollinear? Vielfaches in d: identisch, sonst parallel; sonst Schnittgerade.",
              "coverage": "new",
              "levels": {
                "1": "Koeffizienten auf einen Blick proportional oder nicht",
                "2": "Faktor −2 oder ½, d-Vergleich",
                "3": "Gleichungen mit fehlenden Variablen, mehrere Paare in einer Tabelle"
              },
              "typeHint": "mehrschrittig: Auswahl (kollinear?), Zahlfeld Faktor, Auswahl (schneiden / parallel / identisch)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-schnittgerade-koord",
              "title": "Schnittgerade zweier Ebenen in Koordinatenform",
              "description": "Zwei Gleichungen mit drei Variablen: eine Variable als Parameter, die anderen in t; Gleichung der Schnittgeraden.",
              "coverage": "new",
              "levels": {
                "1": "Eine Gleichung enthält nur zwei Variablen (x₁ − x₃ = 1)",
                "2": "Beide Gleichungen mit drei Variablen, Elimination",
                "3": "Koeffizienten mit Halben im Zwischenschritt, Stützvektor mit Dezimalzahlen"
              },
              "typeHint": "mehrschrittig: Formel-Zahlfelder `x = ☐ + ☐t`, Geradengleichung (`line`)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-schnittgerade-par-koord",
              "title": "Schnittgerade bei Parameterform und Koordinatenform",
              "description": "Allgemeinen Punkt in die Koordinatengleichung einsetzen: Gleichung in r und s liefert die Lage (parallel / identisch / Schnittgerade), dann Geradengleichung.",
              "coverage": "new",
              "levels": {
                "1": "Spannvektoren mit Nullen",
                "2": "Allgemeine Spannvektoren",
                "3": "Ebene durch den Ursprung (kein Stützvektor)"
              },
              "typeHint": "mehrschrittig: Formel-Zahlfelder `☐r + ☐s + ☐`, Auswahl Lage mit `showIf`, Geradengleichung (`line`)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-schnittgerade-par-par",
              "title": "Schnittgerade zweier Ebenen in Parameterform",
              "description": "Eine Ebene in Koordinatenform umwandeln (n⃗ = u⃗ × w⃗), dann Gleichung in r, s; Gerade.",
              "coverage": "new",
              "levels": {
                "1": "Eine Ebene mit achsenparallelen Spannvektoren",
                "2": "Beide Ebenen allgemein",
                "3": "Drei Ebenen: E₃ = E₁ erkennen, gleiche Schnittgerade"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Feld, Koordinatengleichung (`coordEq`), Formel-Zahlfelder, Geradengleichung (`line`)",
              "digital": "gut (konstruierte Zahlen)"
            },
            {
              "id": "ebene-lage-schnittgerade-angeben",
              "title": "Zu einer Schnittgeraden eine zweite Ebene angeben",
              "description": "Eine Ebene angeben, die die Gerade g enthält und von der gegebenen Ebene E₁ verschieden ist (n⃗ ⊥ u⃗, d aus einem Punkt von g).",
              "coverage": "new",
              "levels": {
                "1": "g parallel zu einer Achse",
                "2": "g durch den Ursprung",
                "3": "Allgemeine Gerade, d über die Punktprobe"
              },
              "typeHint": "Spaltenvektor-Feld (orthogonal), Koordinatengleichung (`coordEq`: containsLine, differ; Ersatz: zwei `vec`-Gruppen)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-ebenen-orthogonal",
              "title": "Zueinander orthogonale Ebenen",
              "description": "E ⊥ F, wenn n⃗₁ ⊥ n⃗₂; Koordinatenebenen; zu E orthogonale Ebene durch einen Punkt.",
              "coverage": "new",
              "levels": {
                "1": "Koordinatenebenen und Parallelen: orthogonal oder nicht",
                "2": "Skalarprodukt der Normalenvektoren",
                "3": "Ebene orthogonal zu E durch einen Punkt"
              },
              "typeHint": "Zahlfeld n⃗₁ · n⃗₂, Auswahl, Spaltenvektor-Feld (`vec` orthogonal), Koordinatengleichung (`coordEq`: orthogonalTo, contains)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-parallele-schar",
              "title": "Parallele Ebenen und Ebenenscharen",
              "description": "Ebene parallel zu E durch einen Punkt; Schar E_a: a·x₁ + x₂ = a: besondere Lage, gemeinsame Gerade.",
              "coverage": "new",
              "levels": {
                "1": "Parallele Ebene durch P (d ausrechnen)",
                "2": "Schar: Aussagen, die für jede Ebene gelten (parallel zur x₃-Achse, gemeinsamer Punkt)",
                "3": "Gemeinsame Gerade aller Ebenen der Schar"
              },
              "typeHint": "Zahlfeld d, Koordinatengleichung (`coordEq` oder vier Zahlfelder), Auswahl (Mehrfach), Geradengleichung (`line`)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-lgs-deuten",
              "title": "Lineares Gleichungssystem geometrisch deuten",
              "description": "3×3-System als drei Ebenen: ein Punkt / eine Gerade / keine Lösung; Lösungsmenge bestimmen und deuten (konstruierte Zahlen); Anordnungen deuten.",
              "coverage": "new",
              "levels": {
                "1": "Eindeutig lösbar (Stufenform), drei Ebenen schneiden sich in einem Punkt",
                "2": "Eliminieren: Punkt oder Gerade (Zeile 0 = 0)",
                "3": "Keine Lösung (0 = Zahl): Prisma, zwei parallele Ebenen, drei parallele Ebenen deuten"
              },
              "typeHint": "mehrschrittig: Punktfeld, Geradengleichung (`line`), Auswahl Anzahl und Deutung mit `showIf`",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-dachflaechen",
              "title": "Dachflächen und Schnittgeraden im Sachkontext",
              "description": "Satteldach und Walmdach: Dachebenen aus Punkten oder Gleichungen, Firstgerade als Schnittgerade, Firstpunkt als Schnittpunkt dreier Ebenen.",
              "coverage": "new",
              "levels": {
                "1": "Dach durch zwei Gleichungen gegeben, First ablesen",
                "2": "Aus drei Punkten je Dachfläche die Gleichungen, Firstgerade",
                "3": "Walmdach: drei Ebenen schneiden sich in einem Punkt"
              },
              "typeHint": "mehrschrittig: Koordinatengleichungen (`coordEq`), Geradengleichung (`line`), Zahlfelder · Anzeige coord3 (Haus, Dach)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-aussagen",
              "title": "Aussagen über Lage von Gerade und Ebene beurteilen",
              "description": "Wahr/falsch mit Begründung: u⃗ · n⃗ = 0 ⇒ orthogonal? (falsch), n⃗ Vielfaches von u⃗ ⇒ orthogonal, Normalenvektoren kollinear ⇒ Ebenen parallel, jede Ebene hat Spurgeraden.",
              "coverage": "new",
              "levels": {
                "1": "Zwei Aussagen zu u⃗ und n⃗",
                "2": "Vier Aussagen, Gerade–Ebene und Ebene–Ebene gemischt",
                "3": "„Jede / es gibt / für alle“ mit Gegenbeispiel"
              },
              "typeHint": "Auswahl (wahr/falsch + Begründung, Gegenbeispiel)",
              "digital": "gut"
            },
            {
              "id": "ebene-lage-fehlersuche",
              "title": "Fehler bei Lage, Durchstoßpunkt und Schnittgerade finden",
              "description": "Typische Fehler: u⃗ · n⃗ = 0 als orthogonal gedeutet, t statt D, Punktprobe vergessen, Vorzeichen beim Einsetzen, d vergessen, Parameterwahl und Rückeinsetzen.",
              "coverage": "new",
              "levels": {
                "1": "u⃗ · n⃗ = 0 als „orthogonal“ oder t statt D",
                "2": "Punktprobe vergessen, Vorzeichen beim Einsetzen",
                "3": "Drei Lösungen mit je anderem Fehler (Schnittgerade), eine fehlerfrei in 30 %"
              },
              "typeHint": "Fehlersuche (Formelzeilen): Auswahl der Fehlerzeile, Zahlfeld/Punktfeld Korrektur, Auswahl Fehlerart je Person",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-6-6-projektion-vom-raum-in-die-ebene",
          "number": "6.6",
          "title": "Projektion vom Raum in die Ebene",
          "blocks": [
            {
              "id": "projektion-schatten-koordinatenebene",
              "title": "Schatten auf eine Koordinatenebene bestimmen",
              "description": "Gerade durch die Spitze in Strahlrichtung, Schnitt mit x_i = 0, Schattenpunkt und Schattenlänge.",
              "coverage": "new",
              "levels": {
                "1": "Spitze und Richtung ganzzahlig, Boden, t ganzzahlig",
                "2": "Länge als Betrag mit TR (Zehntel)",
                "3": "Einheiten in jeder Zeile, andere Projektionsebene (Wand)"
              },
              "typeHint": "mehrschrittig: Zahlfeld t, Punktfeld, Zahlfeld Länge (TR, mit Einheit)",
              "digital": "gut (TR)"
            },
            {
              "id": "projektion-bildpunkt-gerade",
              "title": "Bildpunkt über die Gerade berechnen",
              "description": "Gerade durch A in Richtung (−1 | a | b), Schnitt mit der x₂x₃-Ebene, Bildpunkt als Paar.",
              "coverage": "new",
              "levels": {
                "1": "A mit p₁ = 1, v⃗ = (−1 | 2 | 3)",
                "2": "p₁ negativ, t negativ",
                "3": "v₁ ≠ −1 (a, b Brüche), Ergebnis ganz durch Wahl von A"
              },
              "typeHint": "mehrschrittig: Zahlfeld t, Punktfeld (Paar)",
              "digital": "gut"
            },
            {
              "id": "projektion-matrix-anwenden",
              "title": "Bildpunkte mit der Abbildungsmatrix berechnen",
              "description": "Matrix mal Ortsvektor, Zeile für Zeile; Bildpunkte eines Quaders oder einer Pyramide.",
              "coverage": "new",
              "levels": {
                "1": "Ein Punkt, ganze Zahlen",
                "2": "Dezimalzahl und negatives b, zwei Punkte",
                "3": "Quader- oder Pyramidenecken (Tabelle)"
              },
              "typeHint": "Matrix-Vektor-Formel mit Zahlfeldern (Bildpunkt als Paar), Tabelle ≤ 5 Spalten",
              "digital": "gut"
            },
            {
              "id": "projektion-schraegbild-zeichnen",
              "title": "Schrägbild aus den Bildpunkten darstellen",
              "description": "Bildpunkte berechnen und im 2D-Koordinatensystem eintragen (Punkt setzen); Matrix zum Bild wählen.",
              "coverage": "new",
              "levels": {
                "1": "Pyramide: eine Bildecke setzen",
                "2": "Drei Bildecken setzen",
                "3": "Quader: Matrix zum Bild wählen, fehlende Ecken setzen"
              },
              "typeHint": "Anzeige coord (2D) mit Punkt setzen (`gridpoint`), Auswahl der Matrix",
              "digital": "gut (Ersatz für Zeichnen: Punkte setzen)"
            },
            {
              "id": "projektion-matrix-bestimmen",
              "title": "Abbildungsmatrix aus Punkt und Bildpunkt bestimmen",
              "description": "P → P′: a·p₁ + p₂ = p₂′, b·p₁ + p₃ = p₃′; zwei Gleichungen; auch aus einem Schrägbild ablesen.",
              "coverage": "new",
              "levels": {
                "1": "p₁ = 1",
                "2": "p₁ ≠ 1 (a, b ganz oder Halbe)",
                "3": "Aus dem Bild eines Quaders ablesen, Bild einer weiteren Ecke"
              },
              "typeHint": "mehrschrittig: Zahlfelder a, b, Punktfeld · Anzeige coord (2D) bei Stufe 3",
              "digital": "gut"
            },
            {
              "id": "projektion-unverzerrt",
              "title": "Matrix so wählen, dass eine Strecke parallel oder unverzerrt abgebildet wird",
              "description": "A′B′ parallel zu einer Achse; Länge |A′B′| = |AB| (Quadrupel); Eindeutigkeit durch die Aufgabe.",
              "coverage": "new",
              "levels": {
                "1": "A′B′ parallel zur x₂-Achse (b aus einer Gleichung)",
                "2": "Parallel zur x₃-Achse und unverzerrt (a aus Parallelität, b aus der Länge)",
                "3": "Dreieck: eine Seite unverzerrt und parallel, Bild der dritten Ecke"
              },
              "typeHint": "mehrschrittig: Zahlfelder (Gleichung, a, b), Punktfeld",
              "digital": "gut"
            },
            {
              "id": "projektion-eigenschaften",
              "title": "Eigenschaften des Schrägbildes beurteilen",
              "description": "Parallele Strecken bleiben parallel; Parallelogramm ⇒ Parallelogramm; Längen ändern sich; a = b = 0 ist der Aufriss; Bild einer Geraden; Abbildung nicht umkehrbar.",
              "coverage": "new",
              "levels": {
                "1": "Zwei Aussagen",
                "2": "Parallelogramm ABCD abbilden und Parallelität zeigen (Vektoren)",
                "3": "Aussagen mit Gegenbeispiel (Bild einer Geraden, Umkehrbarkeit)"
              },
              "typeHint": "Auswahl (wahr/falsch + Begründung), Spaltenvektor-Felder (2 Komponenten)",
              "digital": "gut"
            },
            {
              "id": "projektion-fehlersuche",
              "title": "Fehler bei der Projektion finden",
              "description": "Typische Fehler: Zeilen vertauscht, p₁ nicht mit a multipliziert, Bild als Tripel, Vorzeichen von t, Dezimalzahl falsch multipliziert.",
              "coverage": "new",
              "levels": {
                "1": "Zeilen vertauscht",
                "2": "Dezimalzahl in der Matrix falsch multipliziert, Vorzeichen von t",
                "3": "Drei Lösungen mit je anderem Fehler"
              },
              "typeHint": "Fehlersuche (Formelzeilen): Auswahl der Fehlerzeile, Zahlfeld/Vektorfeld Korrektur, Auswahl Fehlerart je Person",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-streifzug-dreidimensionale-bildbearbeitung",
          "number": "",
          "title": "Streifzug: Dreidimensionale Bildbearbeitung",
          "blocks": [
            {
              "id": "matrix3-vektor",
              "title": "Matrix mal Vektor im Raum (3×3)",
              "description": "Zeile für Zeile; Bildpunkt eines Punktes; Einheitsmatrix und Nullmatrix erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Einheitsmatrix und Nullmatrix",
                "2": "Diagonalmatrix",
                "3": "Allgemeine 3×3-Matrix mit kleinen ganzen Zahlen"
              },
              "typeHint": "Matrix-Vektor-Formel (Matrix angezeigt, Ergebnisvektor als Felder), Auswahl",
              "digital": "gut"
            },
            {
              "id": "matrix3-streckung-spiegelung",
              "title": "Streckung, Spiegelung und Bildgerade",
              "description": "Zentrische Streckung (z·E), Spiegelung an einer Koordinatenebene, Punktspiegelung (−E): Matrix angeben, Bildpunkt; Hintereinanderausführung; Bildgerade (Stütz- und Richtungsvektor abbilden).",
              "coverage": "new",
              "levels": {
                "1": "Streckung mit Faktor 3 (Diagonalmatrix)",
                "2": "Spiegelung an einer Koordinatenebene, am Ursprung",
                "3": "Streckung und Spiegelung hintereinander, Bildgerade"
              },
              "typeHint": "Matrix (neun Zahlfelder), Spaltenvektor-Felder, Geradengleichung (`line`), Auswahl",
              "digital": "gut"
            },
            {
              "id": "matrix3-drehung",
              "title": "Drehung um eine Koordinatenachse (90° und 180°)",
              "description": "Drehmatrix um die x₁-, x₂-, x₃-Achse für 90° und 180° (cos, sin ∈ {0, ±1}); Bildpunkt; zwei Drehungen hintereinander.",
              "coverage": "new",
              "levels": {
                "1": "Drehung um die x₃-Achse um 90°",
                "2": "Andere Achsen, 180°, Drehung aus Punkt und Bild erkennen",
                "3": "Zwei Drehungen hintereinander (Reihenfolge)"
              },
              "typeHint": "Matrix (neun Zahlfelder), Spaltenvektor-Felder, Auswahl (Achse, Winkel)",
              "digital": "gut"
            },
            {
              "id": "matrix3-projektion-koordinatenebene",
              "title": "Projektion auf eine Koordinatenebene als 3×3-Matrix",
              "description": "Matrix mit Nullzeile (Aufriss/Grundriss), Schrägprojektion (0 0 0; a 1 0; b 0 1); Zusammenhang zur 2×3-Matrix.",
              "coverage": "new",
              "levels": {
                "1": "Senkrechte Projektion auf die x₁x₂-Ebene",
                "2": "Schrägprojektion mit a, b gegeben, Bildebene benennen",
                "3": "Zusammenhang zur 2×3-Matrix, nicht umkehrbar (Auswahl)"
              },
              "typeHint": "Matrix (neun Zahlfelder), Spaltenvektor-Feld, Auswahl",
              "digital": "gut"
            }
          ],
          "optional": true,
          "level": "eA"
        },
        {
          "id": "k12-6-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-ebene-bauen",
              "title": "Ebene nach Vorgaben bauen",
              "description": "Eine Ebene so angeben, dass Bedingungen gelten, zu denen es mehrere richtige Lösungen geben kann: parallel zu E durch einen Punkt, senkrecht auf E durch einen Punkt, durch einen Achsenpunkt parallel zu einer Geraden. Die App prüft die Bedingungen, nicht eine feste Gleichung.",
              "coverage": "new",
              "levels": {
                "1": "Ebene durch P parallel zu E, welche Angaben eine Ebene festlegen",
                "2": "Ebene durch P senkrecht zu E (viele Lösungen), Richtung der Geraden, die in allen solchen Ebenen liegt",
                "3": "Ebene durch einen Achsenpunkt parallel zu einer Geraden, Achsenpunkte aus der Gleichung einer anderen Ebene"
              },
              "typeHint": "Koordinatengleichung als offene Antwort (Gruppe `coordEq` mit Regeln), Spaltenvektor-Feld mit Regel, Zahlfelder, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-ebene-gerade",
              "title": "Gerade nach Lage zur Ebene bauen",
              "description": "Eine Gerade angeben, die eine vorgegebene Lage zu E hat: schneidet schräg, ist parallel, liegt in E, steht senkrecht. Die App prüft die Lage, jede passende Gerade zählt.",
              "coverage": "new",
              "levels": {
                "1": "eine Gerade, die E schräg schneidet, eine, die E nicht trifft",
                "2": "Gerade durch S, die E schräg schneidet, Gerade in E, Aussage über u · n",
                "3": "Lotgerade durch Q, Durchstoßpunkt, Spiegelpunkt von Q an E"
              },
              "typeHint": "Geradengleichung als offene Antwort (Gruppe `lageGE`), Punktfelder, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-ebene-dach",
              "title": "Dachflächen und Dachkante",
              "description": "Dachflächen als Ebenen: Flächen angeben, die eine gegebene Kante enthalten, und aus zwei Flächengleichungen Richtung und einen Punkt der Dachkante bestimmen. Dazu: Wann gibt es keine Kante (parallele oder gleiche Flächen)?",
              "coverage": "new",
              "levels": {
                "1": "zwei verschiedene, nicht waagerechte Ebenen durch die Dachkante g, wie viele Ebenen enthalten g",
                "2": "Richtung und Punkt der Dachkante aus zwei Gleichungen, ist sie waagerecht",
                "3": "unter drei Flächenpaaren das mit Kante finden, Richtung der Kante, Parameter a für „keine Kante“"
              },
              "typeHint": "Koordinatengleichung als offene Antwort (`coordEq`, `containsLine`), Spaltenvektor-Felder mit Regel, Auswahl, Zahlfeld",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-ebene-zuordnen",
              "title": "Welche Ebene ist es?",
              "description": "Ebenengleichungen ihrer Lage zuordnen, ohne zu zeichnen: parallel zu einer Achse, parallel zu einer Koordinatenebene, enthält eine Achse, geht durch den Ursprung. Fehlende Variablen und die rechte Seite entscheiden.",
              "coverage": "new",
              "levels": {
                "1": "drei Ebenen (parallel zu einer Achse, parallel zu einer Koordinatenebene, alle Achsen)",
                "2": "dazu eine Ebene, die eine Achse enthält",
                "3": "fünf Ebenen, auch durch den Ursprung ohne Achse in der Ebene"
              },
              "typeHint": "Tabelle mit Auswahl-Lücken (je Gleichung die passende Lage)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-ebenen-baumeister",
              "title": "Spiel: Ebenen-Baumeister",
              "description": "Baue die Ebene, die der Auftrag verlangt, und gib ihre Koordinatengleichung ein. Die App zeigt deine Ebene im drehbaren Raum und markiert einen Punkt, der nicht passt.",
              "coverage": "new",
              "levels": {
                "1": "Ebene durch einen Punkt mit gegebenem Normalenvektor oder parallel zu einer Ebene",
                "2": "Ebene durch drei Punkte oder mit gegebenen Achsenabschnitten",
                "3": "Ebene, die eine Gerade enthält und senkrecht zu einer Ebene steht, oder parallel zu zwei Richtungen ist"
              },
              "typeHint": "Spiel (vier Zahlfelder für a, b, c, d, drehbares Schrägbild `coord3` mit Ebenenstücken), allein am Tablet",
              "digital": "gut (gewertet wird die Rechnung, Prüfung über Punktprobe und Skalarprodukt)",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ],
      "level": "eA"
    },
    {
      "id": "k12-kapitel-7",
      "number": "7",
      "title": "Abstände und Winkel",
      "sections": [
        {
          "id": "k12-7-1-abstand-eines-punktes-von-einer-ebene",
          "number": "7.1",
          "title": "Abstand eines Punktes von einer Ebene",
          "blocks": [
            {
              "id": "abstand-pe-begriffe",
              "title": "Abstand, Lot, Lotgerade, Lotfußpunkt; Aussagen beurteilen",
              "description": "Eine Skizze (Ebene, Punkt, Lot, schräge Verbindungen) lesen: Welche Strecke gibt den Abstand an? Lot, Lotgerade, Lotfußpunkt benennen; kleinste Entfernung begründen; Aussagen zu Lot und Abstand beurteilen (Lotgerade ist zu jedem Spannvektor orthogonal, Abstand 0 in der Ebene).",
              "coverage": "new",
              "levels": {
                "1": "Skizze: vier Begriffe (Lot, Lotgerade, Lotfußpunkt, Abstand) den Schildern zuordnen",
                "2": "vier Strecken von R zur Ebene: die für den Abstand wählen und begründen",
                "3": "Mehrfachauswahl: vier Aussagen zu Lot, Lotgerade und Abstand beurteilen, falsche begründen"
              },
              "typeHint": "Zuordnung Begriff ↔ Schild, Auswahl (auch Mehrfach), Anzeige Raumbild (coord3)",
              "digital": "gut"
            },
            {
              "id": "abstand-koordinatenebenen-achsen",
              "title": "Abstand von Koordinatenebenen und Koordinatenachsen",
              "description": "Abstand eines Punktes von den drei Koordinatenebenen aus den Koordinaten ablesen (|x₃| usw.); Abstand von den Achsen mit Pythagoras (a√b); Geraden parallel zu einer Koordinatenebene (Abstand = Differenz der konstanten Koordinate).",
              "coverage": "new",
              "levels": {
                "1": "Abstände eines Punktes von den drei Koordinatenebenen",
                "2": "Abstand von einer Koordinatenachse (Wurzel), Auswahl der beteiligten Koordinaten",
                "3": "Punkte mit gleichem Abstand zu zwei Ebenen bzw. gegebenem Achsenabstand (zwei Lösungen); zwei Geraden parallel zur x₁x₂-Ebene"
              },
              "typeHint": "Zahlfelder, Wurzelgruppe a√b, Auswahl",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-lotgerade",
              "title": "Lotgerade durch einen Punkt aufstellen",
              "description": "Stützvektor R, Richtungsvektor n⃗ aus Koordinaten-, Normalen- oder Parametergleichung der Ebene; Vielfache von n⃗ sind erlaubt.",
              "coverage": "new",
              "levels": {
                "1": "E in Koordinatenform, R gegeben (n⃗ ablesen)",
                "2": "E in Normalengleichung, Nullen im Normalenvektor, negative Koordinaten",
                "3": "E in Parameterform (Normalenvektor erst bestimmen), Punkt mit negativen Koordinaten"
              },
              "typeHint": "Gleichung x⃗ = … + t·… (Gruppe `line` „dieselbe Gerade“), Spaltenvektor-Feld (Gruppe `vec`)",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-lotverfahren",
              "title": "Abstand über Lotgerade und Lotfußpunkt",
              "description": "Kette Lotgerade → Gleichung in t → t → Lotfußpunkt F → |RF⃗|; Kontrolle |RF⃗| = |t|·|n⃗|. (Fasst Lotfußpunkt berechnen und Abstand über das Lot zusammen.)",
              "coverage": "new",
              "levels": {
                "1": "Lotgerade gegeben: t, F, Abstand einzeln (|n⃗| = 3)",
                "2": "Lotgerade selbst, ganze Kette, |n⃗| = 5, 7, 9, Null im Normalenvektor",
                "3": "Abstand a√b, E in Parameterform, Sachkontext (Lampe unter Dachschräge)"
              },
              "typeHint": "mehrschrittig: Zahlfeld t, Punktfeld F, Abstand (Zahlfeld bzw. Wurzelgruppe), Gruppe `line`",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-normiert",
              "title": "Abstand mit dem normierten Normalenvektor",
              "description": "d = |n₁r₁ + n₂r₂ + n₃r₃ − d₀| : |n⃗|; |n⃗| ganzzahlig; Normalengleichung (x⃗ − p⃗) · n⃗ = 0; nicht normierter Normalenvektor.",
              "coverage": "new",
              "levels": {
                "1": "|n⃗| = 3, Gleichung schon umgeformt, Abstand ganzzahlig",
                "2": "|n⃗| = 7 oder 9, d₀ negativ, Zähler negativ (Betrag nötig)",
                "3": "Normalengleichung, n⃗ nicht normiert gegeben, Abstand als gekürzter Bruch"
              },
              "typeHint": "mehrschrittig: Zahlfeld |n⃗|, Zahlfeld Zähler, Abstand (Zahlfeld bzw. Bruchgruppe)",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-seite",
              "title": "Auf welcher Seite der Ebene liegt der Punkt?",
              "description": "Vorzeichen von (n⃗ · r⃗ − d₀) : |n⃗| ohne Betrag; gleiche oder verschiedene Seiten; Punkt in der Ebene (Wert 0); Strecke AB schneidet E ohne Schnittpunkt.",
              "coverage": "new",
              "levels": {
                "1": "ein Punkt: Wert ohne Betrag und Seite",
                "2": "zwei Punkte: gleiche oder verschiedene Seite (auch Punkt in E)",
                "3": "Strecke AB schneidet E oder nicht, nur über die Vorzeichen der Zähler"
              },
              "typeHint": "Zahlfeld (Wert ohne Betrag), Auswahl",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-parallele-ebenen",
              "title": "Abstand paralleler Ebenen (auch Gerade parallel zu Ebene)",
              "description": "Parallelität prüfen (n⃗ kollinear), einen Punkt der einen Ebene wählen, Abstand zur anderen; Gerade ∥ E (u⃗ · n⃗ = 0): Abstand eines Geradenpunktes.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Koeffizienten, nur d₀ verschieden",
                "2": "n⃗₂ = k·n⃗₁ (k = ±2, ±3), Normalengleichung gegen Koordinatengleichung",
                "3": "Gerade g und Ebene E: erst u⃗ · n⃗ = 0 prüfen (parallel oder schneidend), dann Abstand"
              },
              "typeHint": "mehrschrittig: Auswahl parallel/nicht, Punktfeld (Gruppe `vec` onPlane), Zahlfeld Abstand",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-ebenen-im-abstand",
              "title": "Ebenen im vorgegebenen Abstand angeben",
              "description": "Parallele Ebenen im Abstand d: n⃗ beibehalten, d₀′ = d₀ ± d·|n⃗| (Seite beachten). Normalenvektor ist vorgegeben (Zahlfelder für d₀, kein coordEq nötig).",
              "coverage": "new",
              "levels": {
                "1": "|n⃗| = 3, d = 2, beide Ebenen",
                "2": "|n⃗| = 7, d = 3, beide Ebenen, Normalengleichung",
                "3": "|n⃗| = 9, d = 6; nur die Ebene auf der Seite, in die n⃗ zeigt"
              },
              "typeHint": "Zahlfelder (|n⃗|, rechte Seiten), Auswahl (Seite)",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-punkt-gegebener-abstand",
              "title": "Punkte mit gegebenem Abstand zur Ebene bestimmen",
              "description": "Punkt P_t auf einer Geraden oder einer Koordinatenachse: Betragsgleichung |…| = d·|n⃗| lösen (zwei Lösungen, Sonderfall: keine/unendlich viele).",
              "coverage": "new",
              "levels": {
                "1": "P_t auf g, eine Lösung durch Vorgabe der Seite",
                "2": "zwei Lösungen (±d·|n⃗|), Gerade g gegeben",
                "3": "Punkte auf einer Koordinatenachse P(a | 0 | 0); Fall „keine“ oder „unendlich viele“ erkennen"
              },
              "typeHint": "mehrschrittig: Zahlfelder (Zähler, t₁, t₂), Punktfeld, Auswahl (Anzahl der Lösungen)",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-pyramide",
              "title": "Pyramidenhöhe und Volumen über den Abstand",
              "description": "Der Abstand der Spitze von der Grundebene ist die Höhe; V = ⅓·G·h mit G aus den Koordinaten oder gegeben.",
              "coverage": "new",
              "levels": {
                "1": "Quadrat in der x₁x₂-Ebene, Spitze S, Höhe an der Koordinate ablesbar",
                "2": "schräge Grundebene (Koordinatengleichung), |n⃗| ganzzahlig, G gegeben",
                "3": "Spitze liegt auf einer Geraden, Volumen gegeben, Spitze gesucht (zwei Lösungen)"
              },
              "typeHint": "mehrschrittig: Zahlfelder G, h (Abstand), V (mit Einheit)",
              "digital": "gut"
            },
            {
              "id": "abstand-pe-fehlersuche",
              "title": "Fehler in Abstandsrechnungen finden",
              "description": "Typische Fehler: n⃗ nicht normiert, Betrag vergessen, d₀ falsches Vorzeichen, |n⃗| falsch, Lotgerade mit u⃗ statt n⃗, Kreuzprodukt falsch.",
              "coverage": "new",
              "levels": {
                "1": "eine Rechnung mit einem Fehler",
                "2": "zwei Rechnungen, eine richtig",
                "3": "Parameterform: Fehler im Normalenvektor (Vektorprodukt)"
              },
              "typeHint": "Auswahl (Zeile mit Fehler), Auswahl Fehlerart, Zahlfeld, Spaltenvektor-Feld",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-7-2-abstand-eines-punktes-von-einer-geraden",
          "number": "7.2",
          "title": "Abstand eines Punktes von einer Geraden",
          "blocks": [
            {
              "id": "abstand-pg-begriffe",
              "title": "Lot auf eine Gerade erkennen",
              "description": "Lotfußpunkt F: RF⃗ ⊥ u⃗ (Skalarprodukt 0); die Hilfsebene durch R senkrecht zu g enthält F.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle der Skalarprodukte lesen: Welcher Punkt ist der Lotfußpunkt?",
                "2": "Skalarprodukte für zwei Punkte ausrechnen, Entscheidung (auch „keiner“)",
                "3": "gegebenen Punkt prüfen („ist F′ der Lotfußpunkt?“), richtigen Parameter angeben"
              },
              "typeHint": "Tabelle, Auswahl, Zahlfelder (Skalarprodukt), Anzeige Raumbild",
              "digital": "gut"
            },
            {
              "id": "abstand-pg-lotfusspunkt",
              "title": "Hilfsebene und Lotfußpunkt auf der Geraden",
              "description": "Hilfsebene H durch R senkrecht zu g (Koeffizienten = u⃗, k = u⃗ · r⃗); Geradenpunkt einsetzen, t bestimmen, Lotfußpunkt F angeben. (Fasst Hilfsebene aufstellen und Lotfußpunkt zusammen.)",
              "coverage": "new",
              "levels": {
                "1": "Hilfsebene gegeben: t, F, Prüfung eines vorgegebenen Punktes (50 % richtig)",
                "2": "Hilfsebene selbst aufstellen, negative Zahlen",
                "3": "Gerade durch zwei Punkte A, B (AB⃗ zuerst bilden)"
              },
              "typeHint": "mehrschrittig: Koordinatengleichung (Gruppe `coordEq`, Ersatz Zahlfeld k), Zahlfeld t, Punktfeld F, Auswahl (Prüfung eines vorgegebenen Punktes)",
              "digital": "gut (coordEq mit Ersatz)"
            },
            {
              "id": "abstand-pg-berechnen",
              "title": "Abstand Punkt–Gerade berechnen",
              "description": "Kette Hilfsebene → t → Lotfußpunkt → |RF⃗|; Abstand a√b oder ganzzahlig; Gerade durch zwei Punkte.",
              "coverage": "new",
              "levels": {
                "1": "Schritte einzeln mit Gerüst, Abstand a√b (RF⃗ = (−2 | 1 | 0))",
                "2": "Abstand ganzzahlig (7), ohne Gerüst",
                "3": "Gerade durch zwei Punkte, Abstand a√b, fünf Schritte"
              },
              "typeHint": "mehrschrittig: Koordinatengleichung (coordEq/Ersatz), Zahlfelder, Punktfeld, Wurzelgruppe a√b",
              "digital": "gut"
            },
            {
              "id": "abstand-pg-funktion",
              "title": "Abstand als Funktion von t – Minimum bestimmen",
              "description": "d²(t) = |R − g(t)|² als quadratische Funktion, Scheitel t₀, Abstand an t₀; F = g(t₀); Modell für zwei gleichförmig bewegte Objekte.",
              "coverage": "new",
              "levels": {
                "1": "d²(t) = 9t² − 36t + 41 gegeben: Scheitel, Abstand",
                "2": "d²(t) selbst aufstellen (ausmultipliziert), t₀, Abstand, Lotfußpunkt",
                "3": "zwei bewegte Objekte (Drohnen): d²(t), Zeitpunkt und kleinster Abstand, Sicherheitsabstand"
              },
              "typeHint": "mehrschrittig: Termfeld d²(t) (vars t, powers, form combined), Zahlfelder t₀, d²(t₀), Wurzelgruppe, Punktfeld",
              "digital": "gut"
            },
            {
              "id": "abstand-pg-parallele-geraden",
              "title": "Abstand zueinander paralleler Geraden",
              "description": "Parallelität prüfen (Richtungsvektoren kollinear), Stützpunkt der einen Geraden zur anderen: Lotverfahren; identische und nicht parallele Geraden erkennen.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Richtungsvektoren, Stützpunkte nahe",
                "2": "Richtungsvektoren Vielfache (u⃗₂ = −2u⃗₁), Entscheidung über die Lage",
                "3": "fast parallel, identisch trotz anderem Stützpunkt, Abstand a√b"
              },
              "typeHint": "mehrschrittig: Auswahl (parallel/identisch/nicht parallel), Zahlfeld t, Zahlfeld bzw. Wurzelgruppe Abstand",
              "digital": "gut"
            },
            {
              "id": "abstand-pg-dreieck",
              "title": "Dreiecks- und Trapezfläche über Abstände",
              "description": "Höhe als Abstand eines Eckpunktes von der Gegenseite, A = ½·g·h; Trapez: A = ½(a + c)·h mit h = Abstand der parallelen Seiten.",
              "coverage": "new",
              "levels": {
                "1": "Dreieck, Seite parallel zu einer Koordinatenachse (Höhe ablesbar)",
                "2": "allgemeines Dreieck, Höhe über den Lotfußpunkt, Flächeninhalt ganzzahlig",
                "3": "Trapez aus vier Punkten, parallele Seiten erkennen, Fläche a√b"
              },
              "typeHint": "mehrschrittig: Zahlfelder (Länge, Höhe, Fläche), Wurzelgruppe, Auswahl (parallele Seiten)",
              "digital": "gut"
            },
            {
              "id": "abstand-pg-sachkontext",
              "title": "Mindestabstand im Sachzusammenhang",
              "description": "Seilbahn, Drohne, Leitung als Gerade g(t) = P + t·v⃗; Mindestabstand, Zeitpunkt, Vergleich mit einem Sicherheitsabstand; Einheiten in jeder Zeile.",
              "coverage": "new",
              "levels": {
                "1": "Bahn durch zwei Punkte (Seilbahn), Abstand ganzzahlig in m",
                "2": "Zeitparameter in s, Betrag der Geschwindigkeit, Zeitpunkt des geringsten Abstands",
                "3": "Sicherheitsabstand prüfen (√41 m gegen 6 m), Entscheidung durch Quadrieren"
              },
              "typeHint": "mehrschrittig: Zahlfelder (t, Betrag der Geschwindigkeit, Abstand mit Einheit), Wurzelgruppe, Auswahl (Entscheidung)",
              "digital": "gut"
            },
            {
              "id": "abstand-pg-verfahren",
              "title": "Lösungsansätze für Abstände beurteilen",
              "description": "Führt der Ansatz zum Abstand Punkt–Gerade? (Hilfsebene/Lotfußpunkt, d²(t) minimieren, Kreuzprodukt, Stützpunktabstand ist falsch); Aufwand abwägen; Formel d = √(|RP⃗|² − (RP⃗ · u⃗₀)²) als Vergleich.",
              "coverage": "new",
              "levels": {
                "1": "zwei Ansätze, einer falsch (Abstand der Stützpunkte)",
                "2": "vier Ansätze (0 bis 3 richtig)",
                "3": "Ansätze auswerten, gleiche Ergebnisse vergleichen, Formel mit Pythagoras"
              },
              "typeHint": "Auswahl (auch Mehrfach), Zahlfeld",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-7-3-abstand-zueinander-windschiefer-geraden",
          "number": "7.3",
          "title": "Abstand zueinander windschiefer Geraden",
          "blocks": [
            {
              "id": "abstand-wg-lage",
              "title": "Lage klären: windschief, parallel oder schneidend – passendes Verfahren",
              "description": "Lage nach Kapitel 5 entscheiden und das Verfahren wählen: windschief → Hilfsebene durch g parallel zu h; parallel → Punkt–Gerade; schneidend/identisch → Abstand 0.",
              "coverage": "new",
              "levels": {
                "1": "Lage bekannt, Verfahren zuordnen",
                "2": "Lage selbst untersuchen (Richtungsvektoren, Gleichungssystem), Abstand 0 bei Schnitt",
                "3": "drei Geraden, eine ohne Stützvektor (h: x⃗ = t·v⃗): genau ein windschiefes Paar"
              },
              "typeHint": "mehrschrittig: Auswahl Lage, Auswahl Verfahren, Zahlfeld Abstand 0",
              "digital": "gut"
            },
            {
              "id": "abstand-wg-normalenvektor",
              "title": "Gemeinsamen Normalenvektor der Richtungsvektoren bestimmen",
              "description": "n⃗ = u⃗ × v⃗ oder Gleichungssystem u⃗ · n⃗ = 0, v⃗ · n⃗ = 0 (Teilschritt von 7.3).",
              "coverage": "new",
              "levels": {
                "1": "u⃗, v⃗ mit Nullen, Vektorprodukt einfach",
                "2": "negative Komponenten, Kürzen",
                "3": "Gleichungssystem ohne Vektorprodukt (c = 1), oder u⃗ × v⃗ mit ganzzahligem Betrag"
              },
              "typeHint": "Spaltenvektor-Felder, Gruppe `vec` (Regel orthogonal zu [u⃗, v⃗]), Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "abstand-wg-berechnen",
              "title": "Abstand windschiefer Geraden über Hilfsebene und Punkt",
              "description": "Kette n⃗ → Hilfsebene E durch P ∈ g, parallel zu h (d₀ = n⃗ · p⃗) → Punkt Q von h → d(Q; E); Abstand ganzzahlig oder a√b. (Fasst Hilfsebene aufstellen zusammen.)",
              "coverage": "new",
              "levels": {
                "1": "n⃗ gegeben, |n⃗| = 3, Schritte einzeln mit Gerüst",
                "2": "Kette ohne Gerüst, negative Zahlen, |n⃗| = 7",
                "3": "Abstand a√b (|n⃗|² = 6), Nenner rational machen"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Feld, Koordinatengleichung (coordEq/Ersatz Zahlfeld d₀), Zahlfeld bzw. Wurzelgruppe Abstand",
              "digital": "gut (coordEq mit Ersatz)"
            },
            {
              "id": "abstand-wg-formel",
              "title": "Direkte Formel d = |(q⃗ − p⃗) · n⃗₀|",
              "description": "Skalarprodukt des Verbindungsvektors PQ⃗ mit dem normierten Normalenvektor; Betrag; Deutung als Projektion von PQ⃗ auf n⃗₀.",
              "coverage": "new",
              "levels": {
                "1": "PQ⃗ und n⃗₀ gegeben (|n⃗| = 3)",
                "2": "Vektorprodukt und Betrag selbst, Abstand 6",
                "3": "Formel begründen (Auswahl), Abstand als Bruch 30/7"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Felder, Zahlfelder, Bruchgruppe, Auswahl (Begründung)",
              "digital": "gut"
            },
            {
              "id": "abstand-wg-lotfusspunkte",
              "title": "Fußpunkte des gemeinsamen Lotes bestimmen",
              "description": "Punkte G auf g und H auf h, GH⃗ senkrecht zu u⃗ und v⃗: zwei Gleichungen in s und t lösen; Fußpunkte, Abstand = |GH⃗|; Vergleich mit der Hilfsebenen-Methode.",
              "coverage": "new",
              "levels": {
                "1": "Gleichungen gegeben, u⃗ ⊥ v⃗ (entkoppelt), s und t lösen",
                "2": "Gleichungen selbst, gekoppelt, kleine Zahlen",
                "3": "vollständig, Vergleich mit der Hilfsebenen-Methode, GH⃗ ∥ u⃗ × v⃗"
              },
              "typeHint": "mehrschrittig: Termfelder (Skalarprodukte in s und t), Zahlfelder s, t, Punktfelder G, H, Zahlfeld Abstand",
              "digital": "gut"
            },
            {
              "id": "abstand-wg-koerper",
              "title": "Abstand windschiefer Kanten in Körpern",
              "description": "Würfel, Quader oder Pyramide im Koordinatensystem: zwei windschiefe Kanten oder Diagonalen; Abstand; Plausibilität (kleiner als die Kantenlänge).",
              "coverage": "new",
              "levels": {
                "1": "Würfel (Kante 4): Flächendiagonale und Kante in verschiedenen Flächen (2√2)",
                "2": "Quader 6 × 4 × 3: Raumdiagonale und Kante (2,4)",
                "3": "gerade Pyramide: Grundkante und Seitenkante (4,8)"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Felder (Gruppe `vec`), Zahlfeld bzw. Wurzelgruppe, Anzeige Raumbild",
              "digital": "gut"
            },
            {
              "id": "abstand-wg-parameter",
              "title": "Parameter so bestimmen, dass die Geraden einen gegebenen Abstand haben",
              "description": "Abstand windschiefer Geraden als Funktion eines Parameters a (g: (6 | 0 | 2) + t·(a | 3 | 0) und die x₃-Achse): d(a) = 18 : √(9 + a²); Wert einsetzen, d(a) = c lösen, Maximum.",
              "coverage": "new",
              "levels": {
                "1": "Abstand als Funktion von a vorgegeben, Wert einsetzen",
                "2": "Gleichung d(a) = c lösen (zwei Lösungen)",
                "3": "d(a) selbst aufstellen, größter Abstand (a = 0), Begründung"
              },
              "typeHint": "Zahlfelder (a₁, a₂), Termfeld d(a) (roots, fraction, powers), Auswahl (Begründung)",
              "digital": "mittel (Termfeld mit Wurzel/Bruch)"
            },
            {
              "id": "abstand-wg-ansaetze",
              "title": "Ansätze, Aussagen und Rechnungen beurteilen",
              "description": "Abstand ≠ Stützpunktabstand; gemeinsames Lot; Hilfsebene; typische Rechenfehler (Kreuzprodukt, q statt p, Betrag, Normierung). (Fasst Ansätze und Fehlersuche zusammen.)",
              "coverage": "new",
              "levels": {
                "1": "zwei Aussagen (wahr/falsch) mit Begründung",
                "2": "Rechnung mit einem Fehler (Kreuzprodukt, Hilfsebene durch Q, Betrag), richtigen Abstand angeben",
                "3": "Ansätze auf Eignung prüfen (Hilfsebene, Lotfußpunkte, Stützpunkte), Aufwand abwägen"
              },
              "typeHint": "Auswahl (wahr/falsch, Mehrfach), Auswahl Fehlerzeile und -art, Zahlfeld",
              "digital": "gut"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-7-4-schnittwinkel",
          "number": "7.4",
          "title": "Schnittwinkel",
          "blocks": [
            {
              "id": "schnittw-begriff",
              "title": "Schnittwinkel: spitz oder stumpf, Betrag und Wahl der Vektoren; Aussagen beurteilen",
              "description": "Schnittwinkel liegt zwischen 0° und 90°; Winkel α und 180° − α; unabhängig von Richtung und Vielfachen; Gerade–Ebene: Winkel zwischen u⃗ und n⃗ ergänzt ihn zu 90°. Hilfsmittelfrei. (Fasst Aussagen zusammen.)",
              "coverage": "new",
              "levels": {
                "1": "Winkel zwischen Richtungsvektoren gegeben (z. B. 120°): Schnittwinkel der Geraden",
                "2": "Ebenen: Winkel der Normalenvektoren; Gerade–Ebene: 90° − Winkel(u⃗, n⃗)",
                "3": "Mehrfachauswahl: Aussagen zu Betrag, Eindeutigkeit, 0° und 90° beurteilen"
              },
              "typeHint": "Zahlfelder (Winkel), Auswahl (auch Mehrfach)",
              "digital": "gut"
            },
            {
              "id": "schnittw-formelwahl",
              "title": "Welche Formel für welchen Schnittwinkel?",
              "description": "Zuordnung Situation ↔ Formel: Gerade–Gerade (cos, u⃗, v⃗), Ebene–Ebene (cos, n⃗₁, n⃗₂), Gerade–Ebene (sin, u⃗, n⃗); Betragsstriche; Verwechslung sin/cos und ihre Folge.",
              "coverage": "new",
              "levels": {
                "1": "drei Situationen, drei Formeln (je eine Auswahl)",
                "2": "Formel mit Lücken (cos/sin, Betragsstriche, Vektoren)",
                "3": "Einheitsvektoren: vereinfachte Formel; Folge der Verwechslung von sin und cos"
              },
              "typeHint": "Auswahl (Formeln als `$…$`), Formel-Baustein mit Auswahl-Lücken",
              "digital": "gut"
            },
            {
              "id": "schnittw-ebenen",
              "title": "Schnittwinkel zweier Ebenen berechnen",
              "description": "Normalenvektoren ablesen bzw. bestimmen, Skalarprodukt, Beträge, cos(α), α mit dem Taschenrechner (auf 0,1°); auch gegen die x₁x₂-Ebene.",
              "coverage": "new",
              "levels": {
                "1": "beide in Koordinatenform, Skalarprodukt positiv; Ebene gegen x₁x₂-Ebene",
                "2": "Skalarprodukt negativ (Betrag nötig), Nullen",
                "3": "eine Ebene in Parameterform (Normalenvektor n⃗ = u⃗ × w⃗), eine in Koordinatenform"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Felder, Zahlfelder (Rundung, TR), Wurzelgruppe",
              "digital": "gut (TR)"
            },
            {
              "id": "schnittw-gerade-ebene",
              "title": "Schnittwinkel Gerade–Ebene berechnen (Sinus)",
              "description": "u⃗ · n⃗, Beträge, sin(α), Winkel; Verwechslung mit cos erkennen; Winkel höchstens 90°; Gerade gegen Koordinatenebenen.",
              "coverage": "new",
              "levels": {
                "1": "g und E in Koordinatenform, Skalarprodukt positiv",
                "2": "Skalarprodukt negativ, Betrag",
                "3": "E in Parameterform, g durch zwei Punkte; Gerade gegen die Koordinatenebenen"
              },
              "typeHint": "mehrschrittig: Zahlfelder, Bruchgruppe (sin(α)), Winkel (TR)",
              "digital": "gut (TR)"
            },
            {
              "id": "schnittw-sonderfaelle",
              "title": "Sonderfälle ohne Taschenrechner (30°, 45°, 60°, 90°)",
              "description": "Exakte Werte cos/sin ∈ {½, √2/2, √3/2, 0}; Winkel aus dem Quotienten erkennen; Gerade–Ebene mit sin; orthogonale und parallele Lage.",
              "coverage": "new",
              "levels": {
                "1": "Quotient gegeben (½, √2/2, √3/2): Winkel wählen",
                "2": "Vektoren so, dass 30°, 45° oder 60° herauskommt; Winkel angeben",
                "3": "Quotient mit Wurzel vereinfachen (3 : (3√2) = √2/2 → 45°)"
              },
              "typeHint": "Zahlfelder, Auswahl, Wurzelgruppe",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "schnittw-koerper",
              "title": "Winkel in Körpern: Dachflächen, Seitenflächen, Kanten gegen die Grundfläche",
              "description": "Körper im Koordinatensystem, Normalenvektoren aus Punkten (Vektorprodukt), Schnittwinkel; stumpfer Winkel Dach–Wand durch 180° − α.",
              "coverage": "new",
              "levels": {
                "1": "Pyramide: Seitenfläche gegen Grundfläche (53,1°), Kante gegen Grundfläche",
                "2": "Satteldach: Neigung, Winkel Dach–Wand, stumpfer Winkel im Innern",
                "3": "benachbarte Seitenflächen bzw. Dachflächen (Walmdach), Winkel im Innern"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Felder (Gruppe `vec`), Bruchgruppe, Zahlfelder (TR), Anzeige Raumbild",
              "digital": "gut (TR)"
            },
            {
              "id": "schnittw-parameter",
              "title": "Parameter so bestimmen, dass ein vorgegebener Winkel entsteht",
              "description": "Gleichung sin(α) = … bzw. cos(α) = … mit Parameter lösen (Quadrieren, zwei Lösungen, Wurzel stehen lassen). Hilfsmittelfrei bei 45° und 60°.",
              "coverage": "new",
              "levels": {
                "1": "g: (3 | 4 | c), 45° zur x₁x₂-Ebene, Gleichung vorgegeben, c > 0",
                "2": "Gleichung selbst, c² lösen, zwei Vorzeichen",
                "3": "60° (c = ±2√6) und Ebene mit Parameter k"
              },
              "typeHint": "Zahlfelder (c², c₁, c₂), Wurzelgruppe, Auswahl (Lösungsanzahl)",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "schnittw-konstruieren",
              "title": "Gerade oder Ebene mit vorgegebenem Schnittwinkel angeben",
              "description": "Zu a⃗ einen Vektor mit Winkel θ wählen: zwei Geraden, zwei Ebenen, Gerade und Ebene (Winkel zwischen u⃗ und n⃗ = 90° − α).",
              "coverage": "new",
              "levels": {
                "1": "Geraden: Richtungsvektor mit 45°, 60° oder 90° zu a⃗",
                "2": "Ebenen: Normalenvektor einer zweiten Ebene mit 60°",
                "3": "Gerade und Ebene: Richtungsvektor mit Schnittwinkel 30° zur Ebene"
              },
              "typeHint": "Spaltenvektor-Feld (neue Regel `angle`; Ersatz: Mehrfachauswahl unter fünf Vektoren)",
              "digital": "gut (angle mit Ersatz)"
            },
            {
              "id": "schnittw-sachkontext",
              "title": "Schnittwinkel im Sachzusammenhang",
              "description": "Rampe, Hang, Seile am Mast, Dachneigung: Winkel Seil–Hangebene, Neigung einer Ebene gegen die Waagerechte; Grenzwert prüfen (mindestens 45°).",
              "coverage": "new",
              "levels": {
                "1": "Rampe mit zwei Punkten: Winkel zur Waagerechten",
                "2": "Hangebene gegeben, zwei Seile, beide Winkel",
                "3": "Seil muss mindestens 45° zum Hang bilden: Entscheidung über sin²(α) ≥ ½"
              },
              "typeHint": "mehrschrittig: Spaltenvektor-Felder, Zahlfelder (Winkel, TR), Auswahl (Entscheidung)",
              "digital": "gut (TR)"
            },
            {
              "id": "schnittw-fehlersuche",
              "title": "Fehler bei Schnittwinkelrechnungen finden",
              "description": "Typische Fehler: cos statt sin bei Gerade–Ebene, Betragsstriche vergessen, Betragsprodukt falsch, Rechner im Bogenmaß, Spannvektoren statt Normalenvektoren.",
              "coverage": "new",
              "levels": {
                "1": "eine Rechnung mit einem Fehler (cos statt sin)",
                "2": "zwei Rechnungen, eine richtig",
                "3": "Parameterform: Fehler im Normalenvektor oder Winkel der Spannvektoren"
              },
              "typeHint": "Auswahl (Zeile mit Fehler), Auswahl Fehlerart, Zahlfeld, Spaltenvektor-Feld",
              "digital": "gut (TR)"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-streifzug-kugelgeometrie-fakultativ",
          "number": "",
          "title": "Streifzug: Kugelgeometrie · fakultativ",
          "blocks": [
            {
              "id": "kugelgeo-kreise",
              "title": "Großkreis und Kleinkreis unterscheiden",
              "description": "Eine Kugel wird von einer Ebene geschnitten: durch M → Großkreis, sonst Kleinkreis; Radius aus dem Abstand a der Ebene von M: r² = R² − a².",
              "coverage": "new",
              "levels": {
                "1": "Ebene durch M oder nicht: Großkreis, Kleinkreis, Punkt, leer",
                "2": "Kleinkreisradius aus R und a (13, 5 → 12)",
                "3": "Aussagen über Großkreise (Radius, Anzahl, Eindeutigkeit)"
              },
              "typeHint": "Auswahl (auch Mehrfach), Zahlfelder (r², r), Anzeige Figur (Querschnitt)",
              "digital": "gut"
            },
            {
              "id": "kugelgeo-gradnetz",
              "title": "Gradnetz der Erde: Längen- und Breitenkreise",
              "description": "Äquator, Pole, Nullmeridian; Längenkreise sind Großkreise, Breitenkreise außer dem Äquator Kleinkreise; Punkte gleichen Abstands von Nord- und Südpol.",
              "coverage": "new",
              "levels": {
                "1": "Welche Kreise sind Großkreise? (Äquator, Meridiane)",
                "2": "Breitenkreis 48° N: Klein- oder Großkreis; Abstand von den Polen",
                "3": "Begründung: Breitenkreise sind keine kürzesten Verbindungen"
              },
              "typeHint": "Auswahl (auch Mehrfach), Anzeige Figur",
              "digital": "gut"
            },
            {
              "id": "kugelgeo-koordinaten",
              "title": "Geografische Länge und Breite: Grad, Minuten, Sekunden",
              "description": "Länge λ und Breite φ; Angabe in Grad, Minuten, Sekunden; Umrechnung ↔ Dezimalgrad; Vorzeichen (N/O positiv); Differenzen.",
              "coverage": "new",
              "levels": {
                "1": "45° 30′ → 45,5° (Minuten mit endlicher Dezimalzahl)",
                "2": "Dezimalgrad → Grad und Minuten; Himmelsrichtung mit Vorzeichen",
                "3": "Sekunden (48° 15′ 36″ → 48,26°), Differenz zweier Breitenangaben"
              },
              "typeHint": "Zahlfelder (Grad, Minuten, Dezimalgrad), Auswahl (N/S, O/W)",
              "digital": "gut"
            },
            {
              "id": "kugelgeo-abstand-grosskreis",
              "title": "Sphärischer Abstand auf einem Großkreis berechnen",
              "description": "Mittelpunktswinkel α aus den Koordinaten (Sonderfälle), Bogenlänge b = α/360° · U mit U = 40 000 km.",
              "coverage": "new",
              "levels": {
                "1": "zwei Punkte auf dem Äquator, Längendifferenz 90°",
                "2": "gleicher Längengrad, Breitendifferenz (verschiedene Hemisphären addieren)",
                "3": "Gegenmeridiane: Weg über den Pol, α = 180° − φ₁ − φ₂"
              },
              "typeHint": "mehrschrittig: Zahlfeld α, Bogenlänge (km, Rundung auf ganze km)",
              "digital": "gut (TR zum Runden)"
            },
            {
              "id": "kugelgeo-breitenkreis",
              "title": "Umfang eines Breitenkreises und Vergleich mit dem Großkreis",
              "description": "Breitenkreis bei φ hat den Umfang U·cos(φ); Bogen zwischen zwei Längenkreisen (Näherung); Vergleich mit dem Großkreisbogen (der Großkreis ist kürzer). (Fasst kürzesten Weg zusammen.)",
              "coverage": "new",
              "levels": {
                "1": "Breitenkreis 60° N: Umfang = ½ Äquatorumfang",
                "2": "Bogen zwischen zwei Längenkreisen auf dem Breitenkreis",
                "3": "Vergleich: Weg über den Pol gegen den Breitenkreis, Unterschied in km"
              },
              "typeHint": "mehrschrittig: Zahlfelder (Umfang, Bogen, Unterschied), Auswahl (kürzer/länger)",
              "digital": "gut (hilfsmittelfrei bei 60°)"
            },
            {
              "id": "kugelgeo-sachaufgaben",
              "title": "Entfernungen auf dem Globus im Sachzusammenhang",
              "description": "Flugroute, Schiffsweg, Forschungsboot: sphärischer Abstand, Fahr-/Flugzeit bei gegebener Geschwindigkeit; Seemeile (1′ ≈ 1 852 m); nur Sonderfälle. (Fasst Seemeile zusammen.)",
              "coverage": "new",
              "levels": {
                "1": "Seemeile: 1° in km, 1′ in m",
                "2": "gleicher Längengrad, Fahrzeit bei gegebener Geschwindigkeit (Knoten)",
                "3": "Weg über den Pol, Flugzeit, Umweg gegenüber dem Breitenkreis"
              },
              "typeHint": "mehrschrittig: Zahlfelder mit Einheit (Winkel, Strecke, Zeit), Rundung",
              "digital": "gut (TR)"
            }
          ],
          "optional": true,
          "level": "eA"
        },
        {
          "id": "k12-7-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-abstand-seiten",
              "title": "Punkte und Ebenen im vorgegebenen Abstand",
              "description": "Mehrere richtige Lösungen: Punkte auf einer Achse, die von E einen gegebenen Abstand haben (je Seite einer), parallele Ebenen im gegebenen Abstand, Mittelebene und Teilebene zwischen zwei parallelen Ebenen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Achsenpunkte im Abstand k von E, wie viele gibt es",
                "2": "rechte Seite von F im Abstand k von E (zwei Möglichkeiten), Formel für den Abstand paralleler Ebenen",
                "3": "Abstand zweier paralleler Ebenen, Mittelebene, Ebene im Verhältnis 2 : 1"
              },
              "typeHint": "Zahlfelder mit Bedingung (`accept`, `distinct`), Koordinatengleichung als offene Antwort (`coordEq`), Zahlfeld, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-lot-weg",
              "title": "Der kürzeste Weg zur Geraden",
              "description": "Lotfußpunkt von P auf g und Abstand bestimmen, danach nachprüfen, dass jeder andere Punkt der Geraden weiter von P entfernt ist (Pythagoras im Dreieck P F Q).",
              "coverage": "new",
              "levels": {
                "1": "Gerade parallel zu einer Achse, ganzzahliger Abstand",
                "2": "allgemeine Richtung, Quadrat der Entfernung zu einem anderen Punkt Q, Begründung",
                "3": "Abstand² nicht quadratisch, Quadrat der Entfernung zu Q, Begründung"
              },
              "typeHint": "Punktfeld, Zahlfelder, Auswahl (Begründung)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-winkel-gerade-ebene",
              "title": "Gerade im vorgegebenen Winkel zur Ebene",
              "description": "Einen Richtungsvektor angeben, bei dem eine Gerade E unter 30°, 45° oder 60° schneidet. Die App prüft den Winkel, jede passende Richtung zählt. Dazu die Formel mit dem Sinus.",
              "coverage": "new",
              "levels": {
                "1": "Richtung für den Winkel, Auswahl der Formel",
                "2": "Richtung und eine zweite, andere Richtung",
                "3": "dazu den Schnittwinkel einer gegebenen Richtung auf eine Dezimale"
              },
              "typeHint": "Spaltenvektor-Feld mit Winkelregel (`vec`, `angle`), Auswahl, Zahlfeld mit Toleranz",
              "digital": "gut (Stufe 3 mit Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-kugel-beruehrt",
              "title": "Kugel berührt Ebene",
              "description": "Radius und Berührpunkt aus Mittelpunkt und Ebene, und umgekehrt: für welche Ebenen n · x = c berührt eine Kugel mit gegebenem Radius (zwei Lösungen, eine je Seite).",
              "coverage": "new",
              "levels": {
                "1": "Ebene parallel zu einer Koordinatenebene",
                "2": "Ebene mit ganzzahligem Normalenbetrag, Radius und Berührpunkt",
                "3": "beide Ebenen mit festem Normalenvektor, Begründung"
              },
              "typeHint": "Zahlfelder, Punktfeld, Zahlfelder mit Bedingung (`accept`, `distinct`), Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-lotsen",
              "title": "Spiel: Lotsen-Spiel",
              "description": "Eine Drohne soll auf dem kürzesten Weg zur Landefläche fliegen. Gib den Lotfußpunkt ein. Die App zeigt dir, wie viel länger dein Weg ist als der kürzeste.",
              "coverage": "new",
              "levels": {
                "1": "Landefläche ist eine Ebene, Fußpunkt ganzzahlig",
                "2": "Landestreifen ist eine Gerade",
                "3": "zwei Landeflächen, beide Abstände (Punkt-Ebene) berechnen, dann auf der näheren landen"
              },
              "typeHint": "Spiel (Fußpunkt als drei Zahlfelder, drehbares Schrägbild `coord3`), allein am Tablet",
              "digital": "gut (Prüfung über Punktprobe und Abstand)",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ],
      "level": "eA"
    },
    {
      "id": "k12-kapitel-8",
      "number": "8",
      "title": "Zufallsexperimente und Zufallsgrößen",
      "sections": [
        {
          "id": "k12-8-1-wahrscheinlichkeit-zufallsgroesse-erwartungswert",
          "number": "8.1",
          "title": "Wahrscheinlichkeit – Zufallsgröße – Erwartungswert",
          "blocks": [
            {
              "id": "zgroesse-verteilung-pruefen",
              "title": "Wahrscheinlichkeitsverteilung prüfen und ergänzen",
              "description": "Prüfen, ob eine Tabelle eine Wahrscheinlichkeitsverteilung ist (alle Werte in [0; 1], Summe 1), eine fehlende Wahrscheinlichkeit über die Summe 1 ergänzen (auch wenn dabei ein unmöglicher Wert herauskommt), Schätzungen zu einem Zufallsgerät auf Verträglichkeit prüfen.",
              "coverage": "new",
              "levels": {
                "1": "vier Werte, einer fehlt (Dezimalzahl), Eigenschaften ankreuzen",
                "2": "Brüche und Prozent gemischt, die Lücke kann negativ werden – dann keine Verteilung",
                "3": "drei Schätzungen zu einem unfairen Würfel, welche kann eine Verteilung sein (Summe 100,5 %), Reparatur"
              },
              "typeHint": "Mehrfachauswahl (Aussagen), Zahlfeld, Auswahl (Grund), Tabelle",
              "digital": "gut"
            },
            {
              "id": "zgroesse-verteilung-aufstellen",
              "title": "Zufallsgröße festlegen und Verteilung als Tabelle aufstellen",
              "description": "Werte von X nennen, Ergebnisse zu X zusammenfassen und P(X = k) als Bruch angeben (Münzen, Urne, Glücksrad mit Winkeln, Differenz zweier Würfel); Gewinn = Auszahlung − Einsatz als Zufallsgröße.",
              "coverage": "new",
              "levels": {
                "1": "Anzahl Wappen bei drei Münzen (Ergebnisse als Hilfe), Urne mit vier Kugeln",
                "2": "Glücksrad mit Winkeln und Einsatz, erst Gewinn je Sektor, dann P(G = g)",
                "3": "Betrag der Differenz zweier Würfel (Anzahlen von 36, zwei P gekürzt)"
              },
              "typeHint": "Mehrfachauswahl (Werte), Tabelle mit Bruchfeldern (≤ 5 Spalten bei 375 px; mehr Werte senkrecht), Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "zgroesse-verteilung-saeulen",
              "title": "Wahrscheinlichkeitsverteilung als Säulendiagramm lesen und zeichnen",
              "description": "Aus einem Säulendiagramm P(X = k) ablesen, die fehlende Säule aus der Tabelle ergänzen und die Säulen ziehen (ohne Wertanzeige), ein Diagramm einer Zufallsgröße zuordnen und Form beschreiben.",
              "coverage": "new",
              "levels": {
                "1": "vier Säulen ablesen, P(X ≥ 3) summieren",
                "2": "fehlenden Wert ergänzen, dann vier Säulen ziehen",
                "3": "Diagramm einer Zufallsgröße zuordnen (Augensumme zweier Würfel, vier Münzen, unfairer Würfel), Säulenhöhe ablesen, Flächeninhalt 1"
              },
              "typeHint": "Säulendiagramm (Anzeige und Ziehen mit Rastung 0,05), Zahlfelder, Auswahl",
              "digital": "gut (Ziehen nur bei Zehnteln/Zwanzigsteln, Achtel und 36stel nur ablesen)"
            },
            {
              "id": "zgroesse-haeufigkeit-passt",
              "title": "Häufigkeitsverteilung und Wahrscheinlichkeitsverteilung vergleichen",
              "description": "Relative Häufigkeiten einer Versuchsreihe neben die Wahrscheinlichkeiten stellen; beurteilen, ob eine Liste zu einer Verteilung passt (zufällige Schwankung gegen unplausible Abweichung) und welche Verteilung zu welcher Reihe gehört.",
              "coverage": "new",
              "levels": {
                "1": "50 Drehungen, relative Häufigkeiten, normal oder nicht",
                "2": "drei Listen zu vier Münzen (je 80 Versuche), erwartete Anzahlen, welche Liste ist unwahrscheinlich",
                "3": "drei Messreihen (je 1 000) zu drei Verteilungen zuordnen, passt eine vierte zu einer?"
              },
              "typeHint": "Tabelle mit Zahlfeldern, Auswahl mit Begründung, Zuordnen",
              "digital": "gut"
            },
            {
              "id": "zgroesse-ereignis-pxk",
              "title": "Wahrscheinlichkeiten aus der Verteilung: P(X ≥ k), P(X > k), P(X ≤ k)",
              "description": "Ereignisse der Zufallsgröße in Worten und als Ungleichung, Wahrscheinlichkeit durch Addieren oder über das Gegenereignis.",
              "coverage": "new",
              "levels": {
                "1": "P(X = 2), P(X ≥ 2) aus vier Werten",
                "2": "P(X ≥ 1) über 1 − P(X = 0), kürzeste Rechnung wählen",
                "3": "„höchstens zwei, aber mindestens eins“, Aussagen wie P(X ≥ 1) < P(X ≥ 2) als falsch erkennen"
              },
              "typeHint": "Zuordnen, Bruch- und Zahlfelder, Auswahl, Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "erwwert-berechnen",
              "title": "Erwartungswert aus der Verteilungstabelle berechnen",
              "description": "E(X) = μ = x₁ · P(X = x₁) + … + xₙ · P(X = xₙ) in den Schritten Produkte bilden und addieren; Ergebnis als Bruch oder Dezimalzahl.",
              "coverage": "new",
              "levels": {
                "1": "drei Werte, Zehntel, ganzzahlig (Mittel der Werte ≠ E(X))",
                "2": "negative Werte (Gewinn), Brüche mit Nenner 8",
                "3": "sechs Werte als Prozent, E(X) in Kunden pro Stunde, Deutung"
              },
              "typeHint": "Tabelle mit Produktzeile/-spalte (Zahl- oder Bruchfelder), Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "erwwert-deuten",
              "title": "Erwartungswert deuten: Mittelwert, Prognose, Spiele vergleichen",
              "description": "Das Mittel aus relativen Häufigkeiten mit E(X) vergleichen; E(X) als Wert „auf lange Sicht“, X muss ihn nicht annehmen; zwei Spiele über E(G) vergleichen; Fehlvorstellungen erkennen.",
              "coverage": "new",
              "levels": {
                "1": "x̄ aus relativen Häufigkeiten und E(X), warum nicht gleich",
                "2": "Aussagen zu E(X) (Würfel, Rad, Los)",
                "3": "zwei Spiele mit gleichem Einsatz, E(G) beider, Entscheidung; „bei 50 Spielen verliere ich genau …“ als Fehlvorstellung"
              },
              "typeHint": "Zahlfelder, Mehrfachauswahl (Aussagen richtig/falsch), Auswahl (Entscheidung)",
              "digital": "gut"
            },
            {
              "id": "erwwert-faires-spiel",
              "title": "Faires Spiel: Einsatz und Auszahlung bestimmen",
              "description": "Den Einsatz berechnen, bei dem E(G) = 0 ist; bei vorgegebenem Einsatz entscheiden, ob das Spiel fair ist; rückwärts eine unbekannte Auszahlung oder Wahrscheinlichkeit so bestimmen, dass es fair wird.",
              "coverage": "new",
              "levels": {
                "1": "Augenzahl in Euro, Einsatz 3,50 €",
                "2": "Glücksrad mit drei Auszahlungen in Cent",
                "3": "Auszahlung a (oder Wahrscheinlichkeit p) so, dass das Spiel fair ist, danach geänderter Einsatz"
              },
              "typeHint": "Zahlfelder (Euro/Cent), Gleichungsfeld, Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-8-2-mehrstufige-zufallsexperimente-pfadregel",
          "number": "8.2",
          "title": "Mehrstufige Zufallsexperimente – Pfadregel",
          "blocks": [
            {
              "id": "pfad-ergebnismenge",
              "title": "Ergebnismenge und Ereignisse in Mengenschreibweise",
              "description": "Ω eines mehrstufigen Experiments als Menge von Folgen angeben, Ereignisse in Worten und als Teilmenge zuordnen, Gegenereignis als Menge, Anzahl der Ergebnisse.",
              "coverage": "new",
              "levels": {
                "1": "zweimal Glücksrad, vier Ergebnisse, Ereignisse als Menge",
                "2": "dreimal Münze, „genau einmal Zahl“, Gegenereignis",
                "3": "ohne Zurücklegen aus drei Kugeln, „mindestens eine rote“ und Gegenereignis als Menge"
              },
              "typeHint": "Mehrfachauswahl (Kärtchen), Zuordnen, Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "pfad-schnitt-notation",
              "title": "Pfadregel mit P(E ∩ F) anwenden (mit und ohne Zurücklegen)",
              "description": "„E und F“ als E ∩ F lesen und schreiben, P(E ∩ F) mit der Pfadregel berechnen; ohne Zurücklegen sinkt der Nenner; drei Stufen.",
              "coverage": "new",
              "levels": {
                "1": "Urne mit Zurücklegen, Pfad antippen, Produkt",
                "2": "ohne Zurücklegen, Äste der 2. Stufe ergänzen",
                "3": "drei Stufen (Losbude), P(E ∩ F ∩ G)"
              },
              "typeHint": "Baumdiagramm (Pfad antippen, Lücken), Formel-Baustein mit Bruchlücken, Auswahl",
              "digital": "gut"
            },
            {
              "id": "pfad-mindestens-hoechstens",
              "title": "Mindestens, höchstens, genau – mit Pfad- und Gegenereignis rechnen",
              "description": "Gegenereignis in Worten, Potenzprodukt (1/5)³, Summe von Pfaden bei 3 bis 5 Stufen mit gleichem p; ohne Binomialkoeffizient.",
              "coverage": "new",
              "levels": {
                "1": "drei Würfe, „mindestens ein Treffer“ über 1 − (1/5)³",
                "2": "„genau ein Treffer“ und „höchstens zwei“, Pfade antippen",
                "3": "fünf Würfe, „mindestens zweimal“ als 1 − P(0) − P(1) (oder vier Würfe mit p = 1/3)"
              },
              "typeHint": "Auswahl, Formel-Baustein mit Potenz-Lücken, Baum (Pfade antippen), Bruch-/Zahlfelder",
              "digital": "gut (Stufe 3 mit Rundung: TR)"
            },
            {
              "id": "pfad-pfade-zaehlen",
              "title": "Pfade mit k Treffern zählen und ihre Wahrscheinlichkeit angeben",
              "description": "Wie viele Pfade führen zu „genau k Treffern“ (n ≤ 4), welche Wahrscheinlichkeit hat jeder (pᵏ · (1 − p)ⁿ⁻ᵏ) und wie ergibt sich P(X = k) – ohne Formel von Bernoulli.",
              "coverage": "new",
              "levels": {
                "1": "drei Stufen, Pfade zu „genau ein Treffer“ antippen und zählen",
                "2": "Wahrscheinlichkeit eines Pfades, P(X = 1) = 3 · …",
                "3": "vier Stufen, alle Pfade mit zwei Treffern angeben (6), P(X = 2)"
              },
              "typeHint": "Baumdiagramm (Pfade antippen), Mehrfachauswahl (Kärtchen), Zahlfeld, Formel-Baustein mit Potenzlücken",
              "digital": "gut"
            },
            {
              "id": "pfad-verteilung-aus-baum",
              "title": "Verteilung einer Zufallsgröße aus dem Baum bestimmen",
              "description": "Zu jedem Pfad den Wert von X notieren (Trefferzahl, Gewinn), Pfade mit gleichem Wert zusammenfassen und die Wahrscheinlichkeiten addieren.",
              "coverage": "new",
              "levels": {
                "1": "zweimal Glücksrad, X = Anzahl „blau“",
                "2": "dreistufig, p = 0,6, Anzahl der Pfade und P(X = k)",
                "3": "Gewinn mit Einsatz bei drei Drehungen (−1, 0, 2, 5), Pfade mit gleichem Gewinn zusammenfassen"
              },
              "typeHint": "Baumdiagramm mit Wertfeldern an den Pfadenden, Tabelle mit Bruch- und Zahlfeldern",
              "digital": "gut"
            },
            {
              "id": "pfad-erwartungswert",
              "title": "Erwartungswert einer aus dem Baum gewonnenen Zufallsgröße",
              "description": "E(X) aus der Verteilung berechnen und mit der Anschauung (n · p) vergleichen; Ziehen mit und ohne Zurücklegen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "zweimal Münze, E(X) = 1",
                "2": "dreimal Glücksrad mit p = 1/4, E(X) = 3/4 = 3 · p",
                "3": "Urne 4 rot/3 blau, zwei Züge ohne Zurücklegen: E(X) = 8/7, gleich wie mit Zurücklegen, Verteilung verschieden"
              },
              "typeHint": "Tabelle mit Bruchfeldern, Auswahl (Plausibilität)",
              "digital": "gut"
            },
            {
              "id": "pfad-gewinnspiel",
              "title": "Mehrstufiges Gewinnspiel: Verteilung, Erwartungswert, Fairness",
              "description": "Ein Spiel mit zwei oder drei Stufen vollständig analysieren: Ergebnisse, Verteilung des Gewinns, E(G), Entscheidung bzw. Einsatz für ein faires oder gewinnbringendes Spiel.",
              "coverage": "new",
              "levels": {
                "1": "Münze zweimal, Auszahlung bei zwei gleichen Seiten, Einsatz 50 Cent",
                "2": "Glücksrad mit drei Farben (½, ¼, ¼), Auszahlung bei gleicher Farbe, fairer Einsatz",
                "3": "drei Drehungen mit gestaffelten Auszahlungen, Einsatz so, dass 5 Cent für den Anbieter bleiben"
              },
              "typeHint": "Baumdiagramm (Pfadenden mit Gewinn), Tabelle, Zahlfelder (Euro), Auswahl",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-8-3-varianz-und-standardabweichung-bei-zufallsgroessen",
          "number": "8.3",
          "title": "Varianz und Standardabweichung bei Zufallsgrößen",
          "blocks": [
            {
              "id": "varianz-haeufigkeit-wahrscheinlichkeit",
              "title": "Kenngrößen der Häufigkeits- und der Wahrscheinlichkeitsverteilung gegenüberstellen",
              "description": "Dieselbe Rechnung mit relativen Häufigkeiten (x̄, s²) und mit Wahrscheinlichkeiten (μ, V); x̄ und s liegen bei vielen Versuchen nahe bei μ und σ; welche Zahl gehört wozu.",
              "coverage": "new",
              "levels": {
                "1": "Symbole x̄, s, μ, σ den Rechnungen „aus Daten“ / „aus Wahrscheinlichkeiten“ zuordnen",
                "2": "x̄, s² und μ, V für Gewinn 0, 1, 2 (50 Drehungen)",
                "3": "„σ ist genau gleich s“ als falsch begründen, welche Reihe liefert den zuverlässigeren Wert"
              },
              "typeHint": "Tabelle mit Auswahl-Lücken, Zahlfelder (zwei Rechnungen), Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "varianz-berechnen",
              "title": "Varianz und Standardabweichung aus der Verteilung berechnen",
              "description": "Kette μ → Abweichungen (xᵢ − μ)² → mit P gewichten → V → σ = √V; exakt oder auf die genannte Stelle gerundet.",
              "coverage": "new",
              "levels": {
                "1": "drei Werte, μ und V ganzzahlig, σ = √V stehen lassen",
                "2": "vier Werte (−10, 0, 5, 10), V = 31 €², σ ≈ 5,6 €",
                "3": "Gewinn −2, 0, 1, 4 mit μ = −1/2, V = 13/4, σ = √13/2 ≈ 1,80"
              },
              "typeHint": "Tabelle mit Zahl-/Bruchfeldern je Schritt, Formel-Baustein (Wurzel exakt)",
              "digital": "gut (σ gerundet: TR)"
            },
            {
              "id": "varianz-deuten",
              "title": "Streuung deuten und Verteilungen vergleichen",
              "description": "V hat die Einheit „Quadrat“, σ die von X; V = 0 bei sicherem Ergebnis; ohne Rechnung abschätzen, welche Verteilung stärker streut, dann bestätigen; Aussagen zu Spielen mit gleichem E(X).",
              "coverage": "new",
              "levels": {
                "1": "Einheit von V und σ, V = 0",
                "2": "zwei Diagramme mit gleichem μ, welche streut stärker, V beider",
                "3": "zwei Spiele mit E(G) = 0 (σ = 1 €, σ ≈ 1,7 €), Aussagen zu 10 Spielen beurteilen"
              },
              "typeHint": "Auswahl, Mehrfachauswahl, Verteilungsdiagramme (Anzeige), Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "varianz-experiment",
              "title": "Verteilung, Erwartungswert und Standardabweichung eines Experiments bestimmen",
              "description": "Die ganze Kette an einem Experiment: Verteilung (Urne mit und ohne Zurücklegen, vier Münzen, Augensumme), danach μ, V, σ.",
              "coverage": "new",
              "levels": {
                "1": "Urne 2 rot/1 blau, drei Züge mit Zurücklegen, μ = 2, V = 2/3, σ = √6/3",
                "2": "vier Münzen, V = 1",
                "3": "zwei Kugeln ohne Zurücklegen (μ = 6/5, σ = 3/5) bzw. Augensumme zweier Würfel (σ ≈ 2,42)"
              },
              "typeHint": "Tabelle mit Bruchfeldern, Formel-Baustein mit Wurzelbruch",
              "digital": "gut (σ gerundet: TR)"
            },
            {
              "id": "varianz-einsatz-faktor",
              "title": "Wirkung von Einsatz und Auszahlung auf Erwartungswert und Streuung",
              "description": "Der Einsatz verschiebt alle Werte (E(G) ändert sich, V nicht); eine Auszahlung auf das Dreifache vervielfacht E und σ (V mal 9); erst rechnen, dann die Regel erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Einsatz 1 € auf 2 €, μ und V neu",
                "2": "alle Werte verdoppelt, μ, V, σ",
                "3": "Auszahlung mal 3 und Einsatz 1 €, E(G), V(G), σ(G) ohne neue Tabelle"
              },
              "typeHint": "Zahlfelder (μ, V vorher/nachher), Auswahl (Regel)",
              "digital": "gut"
            },
            {
              "id": "varianz-summe-wiederholungen",
              "title": "Wiederholungen: Summe und Mittelwert",
              "description": "Bei n unabhängigen Wiederholungen hat die Summe E = n · μ und V = n · V, der Mittelwert σ/√n; an Beispielen prüfen, nicht beweisen.",
              "coverage": "new",
              "levels": {
                "1": "Summe zweier Wiederholungen eines Glücksrads, V verdoppelt sich",
                "2": "Treffer bei drei Würfen, n · p und n · p · (1 − p) bestätigen",
                "3": "Messwert mit σ = 2: Mittel aus n = 4, 16, 64, wie viele Messungen für σ ≤ 0,5"
              },
              "typeHint": "Tabelle, Zahlfelder, Formel-Baustein",
              "digital": "gut (Stufe 2: TR)"
            }
          ]
        },
        {
          "id": "k12-8-4-vierfeldertafel-bedingte-wahrscheinlichkeit",
          "number": "8.4",
          "title": "Vierfeldertafel – bedingte Wahrscheinlichkeit",
          "blocks": [
            {
              "id": "bedingt-notation-lesen",
              "title": "Schreibweise P_E(F) lesen und in Worten sagen",
              "description": "Bedingendes und bedingtes Ereignis unterscheiden; P_E(F), P_F(E), P_Ē(F) in Worten wiedergeben, eine Frage in der Schreibweise notieren (Index setzen).",
              "coverage": "new",
              "levels": {
                "1": "dreimal Münze, E „erster Wurf Zahl“, F „dreimal Zahl“",
                "2": "Test mit K und T, P_T(K) und P_K̄(T) in Worten",
                "3": "Frage in Worten („Rad fahren – im Chor“) in die Schreibweise bringen"
              },
              "typeHint": "Zuordnen (Notation ↔ Satz), Auswahl, Formel-Baustein mit Auswahl-Lücken",
              "digital": "gut"
            },
            {
              "id": "bedingt-tafel-wahrscheinlichkeiten",
              "title": "Vierfeldertafel mit Wahrscheinlichkeiten lesen und ergänzen",
              "description": "In einer Tafel mit Wahrscheinlichkeiten P(E), P(F), P(E ∩ F), P(E ∩ F̄) ablesen und fehlende Felder über die Summen ergänzen; vom Text über Anzahlen zur Tafel mit Wahrscheinlichkeiten.",
              "coverage": "new",
              "levels": {
                "1": "zwei Felder fehlen, Werte in Prozent",
                "2": "nur P(E), P(F), P(E ∩ F) gegeben, Ränder und drei Felder",
                "3": "Fabrik aus dem Text (Frühschicht 300 Teile, 2 % Ausschuss …), Tafel in Anzahlen und in Wahrscheinlichkeiten"
              },
              "typeHint": "Vierfeldertafel mit Lückenfeldern (Prozent/Dezimal), Auswahl",
              "digital": "gut (Köpfe „nicht E“, siehe Formatlücken)"
            },
            {
              "id": "bedingt-aus-tafel",
              "title": "Bedingte Wahrscheinlichkeiten aus der Tafel berechnen",
              "description": "P_E(F), P_F(E), P_Ē(F) als Anteil des Zellinhalts an der Zeilen- bzw. Spaltensumme; die richtige Bezugsgröße wählen.",
              "coverage": "new",
              "levels": {
                "1": "Tafel in Anzahlen (n = 30), P_C(R) als Bruch",
                "2": "Tafel mit Wahrscheinlichkeiten (0,1; 0,5; 0,05; 0,35): P_E(F) = 1/6, P_F(E) = 2/3, P_Ē(F) = 1/8",
                "3": "richtige Gleichung zur Frage wählen, drei der sechs Kombinationen"
              },
              "typeHint": "Vierfeldertafel (Köpfe antippbar), Bruchfelder (gekürzt), Auswahl",
              "digital": "gut"
            },
            {
              "id": "bedingt-formel",
              "title": "Bedingte Wahrscheinlichkeit mit der Formel berechnen",
              "description": "P_E(F) = P(E ∩ F) : P(E) und P(E ∩ F) = P(E) · P_E(F) anwenden, wenn Wahrscheinlichkeiten gegeben sind; fehlende Größe umstellen.",
              "coverage": "new",
              "levels": {
                "1": "P(E) = 0,6, P(E ∩ F) = 0,3 → P_E(F)",
                "2": "P(F) und P_F(E) → P(E ∩ F)",
                "3": "P(E) aus P(E ∩ F) und P_E(F), danach P_Ē(F) = 19/30"
              },
              "typeHint": "Formel-Baustein mit Bruchlücken und Auswahl-Lücken, Auswahl (Formel)",
              "digital": "gut"
            },
            {
              "id": "bedingt-baum-tafel",
              "title": "Baumdiagramm und Vierfeldertafel verbinden",
              "description": "Zu einer Tafel zwei Bäume mit vertauschter Verzweigung; die Äste der zweiten Stufe sind die bedingten Wahrscheinlichkeiten, die Pfadenden P(E ∩ F); aus einem Baum die Tafel erzeugen.",
              "coverage": "new",
              "levels": {
                "1": "Baum E/Ē aus der Tafel, Äste der 2. Stufe, Pfadenden als Probe",
                "2": "derselbe Sachverhalt mit F zuerst",
                "3": "Baum gegeben (P(A) = 0,4, P_A(K) = 0,6, P_B(K) = 0,2), Tafel und Baum mit K zuerst"
              },
              "typeHint": "Baumdiagramm (zwei Stufen, Lücken an Ästen und Pfadenden), Vierfeldertafel mit Lücken",
              "digital": "gut"
            },
            {
              "id": "bedingt-sachtext",
              "title": "Bedingte Wahrscheinlichkeiten aus Sachtexten modellieren",
              "description": "Aus einem Text mit Anteilen Tafel oder Baum aufstellen und die gesuchte bedingte Wahrscheinlichkeit bestimmen (auch umgekehrte Richtung).",
              "coverage": "new",
              "levels": {
                "1": "Kurs mit 14 Schülerinnen und 10 Schülern, Chor",
                "2": "Fabrik, P_Ausschuss(Frühschicht) = 1/2",
                "3": "nur Prozentangaben, Hilfsmenge 1 000 Personen, P_Chor(Rad) = 5/8"
              },
              "typeHint": "Auswahl der Darstellung, Tafel/Baum mit Lücken, Bruchfeld",
              "digital": "gut"
            },
            {
              "id": "bedingt-vertauschen",
              "title": "Bedingendes und bedingtes Ereignis nicht verwechseln",
              "description": "P_E(F) und P_F(E) an einer Tafel berechnen und vergleichen; Aussagen wie „die meisten Chorsänger fahren Rad“ in Notation fassen und eine passende Zahl finden; Fehlschlüsse erkennen.",
              "coverage": "new",
              "levels": {
                "1": "Kurs mit 30 Personen, P_C(R) und P_R(C), gleich oder verschieden",
                "2": "zwei gegensätzlich klingende Aussagen, wie viele fahren Rad und singen im Chor",
                "3": "Schlagzeile „Die meisten Fahrradunfälle passieren bei Trockenheit“ mit Tafel beurteilen"
              },
              "typeHint": "Tafel, Bruchfelder, Auswahl, Zahlfeld mit Bedingung (mehrere richtige Antworten)",
              "digital": "gut (Zahlfeld prüft über eine Bedingung)"
            },
            {
              "id": "bedingt-test-kenngroessen",
              "title": "Tests: Sensitivität, Spezifität und Aussagekraft eines positiven Ergebnisses",
              "description": "Aus Prävalenz, Sensitivität P_K(+) und Spezifität P_K̄(−) die Tafel für z. B. 10 000 Personen aufstellen und P_+(K) bestimmen; das überraschend kleine P_+(K) bei seltener Krankheit deuten; zweiter Test.",
              "coverage": "new",
              "levels": {
                "1": "Tafel mit Wahrscheinlichkeiten, P_K(+) = 9/10 und P_+(K) = 9/14",
                "2": "1 % krank, Sensitivität 95 %, Spezifität 90 %: P_+(K) ≈ 8,8 %",
                "3": "0,5 %, 98 %, 97 %, 20 000 Personen, danach zweiter gleichwertiger Test: P(K) nach zwei positiven Tests ≈ 84,3 %"
              },
              "typeHint": "Vierfeldertafel in Anzahlen, Baum, Zahlfelder (Prozent, Rundung genannt)",
              "digital": "gut (TR)"
            },
            {
              "id": "bedingt-deuten",
              "title": "Bedeutung bedingter Wahrscheinlichkeiten im Kontext beurteilen",
              "description": "Welche der Wahrscheinlichkeiten P_K(+), P_K̄(+), P_+(K), P_−(K̄) soll bei einem guten Test groß, welche klein sein; Aussagen wie P_+(K) > P(K) prüfen; Aussagen zu einer Reihenuntersuchung aus der Tafel beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "Bedeutung von P_K(+) und P_K̄(+) (richtig positiv, falscher Alarm)",
                "2": "P_−(K) und „positiv macht Krankheit wahrscheinlicher“ aus der Tafel, auch Test ohne Aussage",
                "3": "vier Aussagen zu einer Reihenuntersuchung, welche folgen aus der Tafel"
              },
              "typeHint": "Zuordnen, Mehrfachauswahl (Aussagen richtig/falsch), Bruchfelder",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-8-5-stochastische-unabhaengigkeit",
          "number": "8.5",
          "title": "Stochastische Unabhängigkeit",
          "blocks": [
            {
              "id": "unabh-teilvorgaenge-baum",
              "title": "Teilvorgänge im Baum auf Unabhängigkeit untersuchen",
              "description": "Im Baum die Wahrscheinlichkeiten der zweiten Stufe vergleichen: gleiche Werte auf allen Ästen = unabhängig; P_E(F) = P(F) im Baum prüfen; Ziehen mit und ohne Zurücklegen.",
              "coverage": "new",
              "levels": {
                "1": "Urne mit 6 roten und 4 blauen Kugeln, zwei Züge mit und ohne Zurücklegen",
                "2": "zwei Dosen mit verschiedener oder gleicher Füllung, Dosenwahl und Kugelfarbe",
                "3": "4 rote und 4 blaue ohne Zurücklegen: P(2. Zug rot) = 1/2 und trotzdem abhängig"
              },
              "typeHint": "Baumdiagramm mit Lücken, Auswahl (unabhängig/abhängig mit Begründung), Bruchfelder",
              "digital": "gut"
            },
            {
              "id": "unabh-pruefen",
              "title": "Unabhängigkeit prüfen: Definition und Produktkriterium",
              "description": "P_E(F) = P(F) bzw. P(E ∩ F) = P(E) · P(F) mit Zahlen entscheiden (Tafel, Würfel, Münzen); exakter Vergleich, knappe Fälle.",
              "coverage": "new",
              "levels": {
                "1": "Tafel mit 100 Personen, Anteile vergleichen",
                "2": "zwei Würfel, „1. Würfel 6“ und „Summe 7“ bzw. „Summe 8“",
                "3": "knappe Tafel (0,38 gegen 0,372), wie viele in E ∩ F für Unabhängigkeit"
              },
              "typeHint": "Bruch- und Zahlfelder, Auswahl, Tafel",
              "digital": "gut"
            },
            {
              "id": "unabh-vierfeldertafel",
              "title": "Unabhängigkeit an der Vierfeldertafel erkennen und herstellen",
              "description": "An Zeilen und Spalten erkennen, ob die Anteile in allen Zeilen gleich sind; eine Tafel konstruieren, in der zwei Merkmale unabhängig sind; Wirkung einer Änderung eines Feldes.",
              "coverage": "new",
              "levels": {
                "1": "Tafel mit Gesamtzahl 100, Anteile pro Zeile gleich",
                "2": "zwei Schulen (240, 180, 360, 270), danach wechselt eine Schülerin",
                "3": "Tafel selbst füllen: P(E) = 0,4, P(F) = 0,3, unabhängig – alle vier Felder"
              },
              "typeHint": "Vierfeldertafel mit Lücken, Bruchfelder, Auswahl",
              "digital": "gut"
            },
            {
              "id": "unabh-modellannahme",
              "title": "Unabhängigkeit als Modellannahme: rechnen und kritisch prüfen",
              "description": "Bei als unabhängig angenommenen Vorgängen P(E ∩ F) = P(E) · P(F) berechnen und begründen, wann die Annahme fragwürdig ist; „nach Treffer kommt Niete“ als Fehlschluss.",
              "coverage": "new",
              "levels": {
                "1": "zwei Taschenlampen mit 90 %: beide leuchten, mindestens eine",
                "2": "zwei Pakete im selben Lieferwagen, Argumente gegen die Annahme",
                "3": "drei Würfe mit p = 0,7, wann ist Abhängigkeit zu erwarten, Fehlschluss erkennen"
              },
              "typeHint": "Zahlfelder, Mehrfachauswahl (Argumente), Auswahl",
              "digital": "gut"
            },
            {
              "id": "unabh-lernen-erfahrung",
              "title": "Aus Beobachtungen lernen: Wirkung von E auf F und von F auf E",
              "description": "Bei abhängigen Ereignissen P_E(F) und P(F) vergleichen: die Beobachtung verändert die Einschätzung; die Wirkung in beide Richtungen angeben.",
              "coverage": "new",
              "levels": {
                "1": "zwei Würfel, P(F) und P_E(F)",
                "2": "auch P_F(E), beide Richtungen",
                "3": "Urne ohne Zurücklegen, die Beobachtung des 2. Zugs verändert die Einschätzung des 1. (Wissen, nicht Zeit)"
              },
              "typeHint": "Bruchfelder, Auswahl (steigt/sinkt/bleibt)",
              "digital": "gut"
            },
            {
              "id": "unabh-aequivalenz",
              "title": "Gleichwertige Kriterien der Unabhängigkeit und Gegenereignisse",
              "description": "P_E(F) = P(F) ⇔ P_F(E) = P(E) ⇔ P(E ∩ F) = P(E) · P(F) ⇔ P_E(F) = P_Ē(F); Gegenereignisse unabhängiger Ereignisse sind unabhängig; Lückenketten statt freier Beweise.",
              "coverage": "new",
              "levels": {
                "1": "Zahlen: P_E(F) = P(F) → P(E ∩ F), P_F(E)",
                "2": "Lückenkette P_E(F) = P(F) ⇒ P(E ∩ F) = P(E) · P(F) ⇒ P_F(E) = P(E)",
                "3": "Gegenereignisse (P(E ∩ F̄) = P(E) · P(F̄)), welche Aussagen sind gleichwertig (nicht: unvereinbar)"
              },
              "typeHint": "Formel-Baustein (Lückenketten mit Auswahl), Zahlfelder, Mehrfachauswahl",
              "digital": "gut (schwerer Block, siehe Kapitelkopf)"
            },
            {
              "id": "unabh-kausal-stochastisch",
              "title": "Kausale und stochastische Abhängigkeit unterscheiden",
              "description": "Eine stochastische Abhängigkeit sagt nichts über eine Ursache; gemeinsame Ursache; kausal verbunden, aber stochastisch unabhängig; Fehlschlüsse benennen.",
              "coverage": "new",
              "levels": {
                "1": "Regenschirme und nasse Straßen, Zuordnen zu Ursache/gemeinsame Ursache",
                "2": "zwei Würfel: „Summe 7“ und „mindestens eine 6“ abhängig, ohne Ursache; „1. Münze Wappen“ und „beide gleich“ unabhängig",
                "3": "Schlagzeile mit Tafel (Bücher und Lesen), welche Folgerung ist erlaubt"
              },
              "typeHint": "Zuordnen, Mehrfachauswahl, Auswahl mit Begründung",
              "digital": "gut (schwerer Block)"
            },
            {
              "id": "unabh-beguenstigung",
              "title": "Gegenseitige Begünstigung: P_E(B) > P(B) ⇔ P_B(E) > P(E)",
              "description": "Begünstigt E das Ereignis B, so begünstigt B auch E; an einer Tafel prüfen, eine Zahl so wählen, dass E das Ereignis B begünstigt, algebraisch begründen (Lückenkette).",
              "coverage": "new",
              "levels": {
                "1": "Tafel mit Zahlen, beide Ungleichungen prüfen",
                "2": "wie viele von 40 in E gehören zu B, damit E das Ereignis B begünstigt",
                "3": "Lückenkette x : (x + y) > (x + u) ⇒ x : (x + u) > (x + y) mit x + y + u + v = 1"
              },
              "typeHint": "Vierfeldertafel, Bruchfelder, Zahlfeld mit Bedingung, Formel-Baustein (Lückenkette)",
              "digital": "gut (schwerer Block)"
            }
          ]
        },
        {
          "id": "k12-8-6-simulation-von-zufallsexperimenten",
          "number": "8.6",
          "title": "Simulation von Zufallsexperimenten",
          "blocks": [
            {
              "id": "simul-zufallszahlen",
              "title": "Zufallszahlen den Ergebnissen zuordnen",
              "description": "Zu einer Wahrscheinlichkeit festlegen, welche Zufallszahlen „Treffer“ bedeuten (reelle Zahl < 0,6; Würfelaugen 1 bis 4; ganze Zahlen 1 bis 7 von 20), und gegebene Listen auswerten.",
              "coverage": "new",
              "levels": {
                "1": "reelle Zufallszahlen aus [0; 1[, p = 0,6, Liste von 8 Zahlen",
                "2": "Würfel als Zufallsgerät für p = 2/3 und p = 1/4",
                "3": "p = 0,35 mit ganzen Zahlen von 1 bis 20, falsche Zuordnung (1 bis 6) erkennen, Liste auswerten"
              },
              "typeHint": "Auswahl der Zuordnung, Tabelle mit Auswahl-Lücken, Zahlfeld Anzahl",
              "digital": "gut"
            },
            {
              "id": "simul-plan",
              "title": "Eine Simulation planen",
              "description": "Zu einem Vorgang Zufallsgerät und Zuordnung wählen, Zählregel und Ablauf formulieren, Fehler im Plan erkennen; mehrstufige Vorgänge (vier Befragte, „mindestens zwei“).",
              "coverage": "new",
              "levels": {
                "1": "Münzwurf nachbilden, Schritte ordnen",
                "2": "Korbwerferin mit 75 %, Fehler im Plan finden",
                "3": "Partei mit 1/3, vier Wähler, „mindestens zwei“, Anzahl der Zufallszahlen insgesamt, warum simulieren (Überbuchung)"
              },
              "typeHint": "Auswahl, Sortieren (Schritte), Mehrfachauswahl (Fehler), Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "simul-ergebnis-eintragen",
              "title": "Simulation durchführen, Ergebnis eintragen und mit der Rechnung vergleichen",
              "description": "n Wiederholungen erzeugen und zählen (Anleitung in Worten, keine Befehle), k/n eintragen und mit dem exakten Wert vergleichen; vor dem Eintragen die plausible Spanne einschätzen.",
              "coverage": "new",
              "levels": {
                "1": "Liste von 20 Freiwürfen (p = 0,91), Fehlwürfe zählen, relative Häufigkeit",
                "2": "200 Würfe mit zwei Würfeln, Augensumme mindestens 9, Vergleich mit 5/18",
                "3": "drei Würfel, Augensumme mindestens 12, 500 Wiederholungen, Vergleich mit 81/216 = 3/8"
              },
              "typeHint": "Zahlfelder (exakt bei Liste, Bedingungsband bei eigener Simulation), Bruchfeld, Auswahl",
              "digital": "eingeschränkt (Simulation im eigenen Gerät; Liste in der Aufgabe als Ersatz)"
            },
            {
              "id": "simul-kenngroessen",
              "title": "Kenngrößen einer simulierten Liste mit μ und σ vergleichen",
              "description": "Mittelwert und empirische Standardabweichung der simulierten Werte bestimmen und eintragen (Toleranzband); mit E(X) und σ vergleichen; deuten, warum sie nicht gleich sind.",
              "coverage": "new",
              "levels": {
                "1": "Glücksrad 1 €, 3 €, 5 €: μ = 2,50 €, Mittel einer Liste mit 20 Werten",
                "2": "100 Drehungen simulieren, x̄ und s eintragen, σ berechnen",
                "3": "200 Würfe mit vier Münzen (x̄ ≈ 2, s ≈ 1), bei 20 Würfen größere Abweichung?"
              },
              "typeHint": "Zahlfelder (exakt bei Liste, Bedingungsband bei eigener Simulation), Auswahl (Deutung)",
              "digital": "eingeschränkt (Ersatzliste in der Aufgabe)"
            },
            {
              "id": "simul-ergebnisse-beurteilen",
              "title": "Simulationsergebnisse beurteilen",
              "description": "Aussagen zu Simulationen prüfen: jede Simulation liefert andere Werte, größere n schwanken weniger, eine Simulation beweist nichts, deckt aber Auffälliges auf (drei Würfel: Summe 10 gegen Summe 9).",
              "coverage": "new",
              "levels": {
                "1": "zwei Simulationen mit n = 50 liefern 0,38 und 0,44",
                "2": "n = 100 und n = 1 000, welche schwanken stärker, Spannweite",
                "3": "drei Würfel, 27 Möglichkeiten für Summe 10, 25 für Summe 9, bei 100 Würfen nicht sicher zu sehen"
              },
              "typeHint": "Mehrfachauswahl (Aussagen), Auswahl mit Begründung, Zahlfelder (Anzahlen der Möglichkeiten)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k12-streifzug-bedingte-wahrscheinlichkeiten-und-lernen-aus-erfahrung",
          "number": "",
          "title": "Streifzug: Bedingte Wahrscheinlichkeiten und Lernen aus Erfahrung",
          "blocks": [
            {
              "id": "bayes-gesamtwahrscheinlichkeit",
              "title": "Totale Wahrscheinlichkeit eines Indizes am Baum bestimmen",
              "description": "P(I) als Summe der Pfade zu I über alle Hypothesen (P(A) · P_A(I) + P(B) · P_B(I) + P(C) · P_C(I)); Baum mit zwei oder drei Hypothesen auf der ersten Stufe.",
              "coverage": "new",
              "levels": {
                "1": "zwei Behälter, gleiche a-priori-Wahrscheinlichkeiten",
                "2": "drei Behälter (1, 3, 4 rote von 5), P(rot) = 8/15",
                "3": "ungleiche a-priori-Wahrscheinlichkeiten (0,2; 0,5; 0,3), P(rot) = 0,58"
              },
              "typeHint": "Baumdiagramm (erste Stufe 2–3 Äste), Bruchfelder, Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "bayes-posteriori",
              "title": "Wahrscheinlichkeit einer Hypothese nach einer Beobachtung",
              "description": "P_I(A) = P(A) · P_A(I) : P(I) berechnen und mit der a-priori-Wahrscheinlichkeit vergleichen; medizinischer Test als zweiter Kontext.",
              "coverage": "new",
              "levels": {
                "1": "zwei Behälter, ein Zug rot",
                "2": "drei Behälter, rot gezogen: 1/8, 3/8, 1/2 (Summe als Probe)",
                "3": "Sechsfeldertafel, Regel von Bayes; Test (1 %, 95 %, 90 %): 19/217 ≈ 8,8 %"
              },
              "typeHint": "Bruchfelder, Auswahl (wächst/sinkt), Sechsfeldertafel",
              "digital": "gut (Testvariante mit TR)"
            },
            {
              "id": "bayes-folge",
              "title": "Mehrere Beobachtungen nacheinander verarbeiten",
              "description": "Das a-posteriori-Ergebnis nach einem Zug wird die neue a-priori-Verteilung; Folge von Beobachtungen rechnen und das Muster beschreiben.",
              "coverage": "new",
              "levels": {
                "1": "zwei Züge, zwei Behälter",
                "2": "drei Züge (rot, weiß, weiß), drei Behälter, Brüche",
                "3": "fünf Beobachtungen, welche Hypothese liegt vorn (Prozent auf ganze), was bedeutet eine Folge von Beobachtungen"
              },
              "typeHint": "Tabelle (Zeile je Zug, ≤ 5 Spalten) mit Bruchfeldern, Auswahl",
              "digital": "gut (Stufe 3 mit TR)"
            }
          ],
          "optional": true
        },
        {
          "id": "k12-8-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-fair-wuerfel",
              "title": "Das faire Pausenspiel",
              "description": "Zwei Würfel, Auszahlung je nach Ereignis. Auszahlungen so festlegen, dass der Erwartungswert dem Einsatz entspricht. Bei gleich wahrscheinlichen Ereignissen gibt es viele Lösungen, die App prüft die Summe.",
              "coverage": "new",
              "levels": {
                "1": "zwei gleich wahrscheinliche Ereignisse, Summe der Auszahlungen finden",
                "2": "eine unbekannte Auszahlung bei verschieden wahrscheinlichen Ereignissen, Wirkung eines höheren Einsatzes",
                "3": "mittlere Auszahlung aus der ganzen Tabelle, Einsatz mit Gewinn für den Veranstalter"
              },
              "typeHint": "Zahlfelder mit Bedingung (`accept`, `sum`), Tabelle mit Zahlfeld, Auswahl",
              "digital": "gut (Stufe 3 mit Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-erwartung-gleich",
              "title": "Gleicher Erwartungswert, verschiedene Streuung",
              "description": "Verteilungen mit vorgegebenem Erwartungswert angeben, deren Werte nah am Erwartungswert (kleine Streuung) oder weit davon entfernt (große Streuung) liegen. Zeigt, dass der Erwartungswert die Streuung nicht festlegt.",
              "coverage": "new",
              "levels": {
                "1": "zwei gleich wahrscheinliche Werte",
                "2": "vier gleich wahrscheinliche Werte",
                "3": "Erwartungswert und Standardabweichung einer Verteilung berechnen, dazu eine Verteilung mit gleichem Erwartungswert und größerer Standardabweichung"
              },
              "typeHint": "Tabelle mit Zahlfeldern und Bedingungen (`accept`, `sum`, `family`), Zahlfelder, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-test-positiv",
              "title": "Das positive Testergebnis",
              "description": "Mit natürlichen Häufigkeiten die Wahrscheinlichkeit bestimmen, bei positivem Test wirklich krank zu sein, und erklären, warum sie so klein ist. Stufe 3: zweiter positiver Test.",
              "coverage": "new",
              "levels": {
                "1": "1 000 oder 2 000 Personen, häufige Krankheit",
                "2": "10 000 oder 20 000 Personen, seltene Krankheit",
                "3": "dazu ein zweiter, unabhängiger positiver Test"
              },
              "typeHint": "Vierfeldertafel mit Zahlfeldern, Zahlfelder (Rundung), Auswahl",
              "digital": "gut (Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-unabhaengig-tafel",
              "title": "Unabhängig oder nur zufällig gleich?",
              "description": "Vierfeldertafel mit gegebenen Randwerten so füllen, dass A und B unabhängig sind, und einen Wert angeben, bei dem sie es nicht sind. Dazu: sich ausschließende Ereignisse sind nicht unabhängig.",
              "coverage": "new",
              "levels": {
                "1": "unabhängige Tafel füllen, Ausschließen und Unabhängigkeit unterscheiden",
                "2": "dazu ein Wert für P(A ∩ B), der Unabhängigkeit verletzt",
                "3": "P(B) aus P(A) und P(A ∪ B) bei Unabhängigkeit, Gegenereignis"
              },
              "typeHint": "Vierfeldertafel mit Zahlfeldern, Zahlfeld mit Bedingung (`accept`), Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-geburtstag",
              "title": "Geburtstagsparadox",
              "description": "Mit dem Gegenereignis die Wahrscheinlichkeit für zwei gleiche Geburtstage berechnen und die kleinste Gruppengröße über einer Schwelle finden, erst mit wenigen Tagen im Jahr, dann mit 365. Begründung über die Zahl der Paare.",
              "coverage": "new",
              "levels": {
                "1": "Jahr mit 6 bis 16 Tagen, Schwelle 50 %",
                "2": "Jahr mit 15 bis 50 Tagen, Schwellen 50 % bis 80 %",
                "3": "365 Tage und andere Längen, Schwellen bis 90 %"
              },
              "typeHint": "Zahlfelder (Rundung), Auswahl",
              "digital": "gut (Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "spiel-fairness-labor",
              "title": "Spiel: Fairness-Labor",
              "description": "Ein Pausenspiel ist noch unfair. Setze die Gewinne so, dass der Erwartungswert 0 ist. Danach laufen 1000 Spiele und zeigen, wie der Durchschnitt auf 0 zuläuft.",
              "coverage": "new",
              "levels": {
                "1": "Glücksrad mit drei Feldern, ein Gewinn gesucht, Beiträge der Zeilen live",
                "2": "zwei Würfel, zwei Gewinne mit einer Bedingung gesucht",
                "3": "zwei Ziehungen ohne Zurücklegen, Wahrscheinlichkeiten mit der Pfadregel selbst rechnen"
              },
              "typeHint": "Spiel (Gewinn-Zahlfelder in einer Tabelle, Simulations-Diagramm), allein am Tablet",
              "digital": "gut (gewertet wird der exakte Erwartungswert, nicht die Simulation)",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ]
    },
    {
      "id": "k12-kapitel-9",
      "number": "9",
      "title": "Binomialverteilung",
      "sections": [
        {
          "id": "k12-9-1-bernoulli-experimente",
          "number": "9.1",
          "title": "Bernoulli-Experimente",
          "blocks": [
            {
              "id": "bernoulli-kette-erkennen",
              "title": "Bernoulli-Kette erkennen und das Modell beurteilen",
              "description": "Zu einer Situation die drei Voraussetzungen (genau zwei Ergebnisse je Durchführung, gleiche Trefferwahrscheinlichkeit, Unabhängigkeit) prüfen, die verletzte benennen und im Sachzusammenhang beurteilen, was das für die Rechnung heißt (Eignung des Modells; früher zwei Blöcke).",
              "coverage": "new",
              "levels": {
                "1": "Münze, Würfel (Sechs / Augenzahl notieren), Glücksrad rot oder nicht rot: drei Bedingungen prüfen",
                "2": "Kartenziehen ohne Zurücklegen (zwei Voraussetzungen verletzt), Glücksrad mit drei Farben, nur „rot“ notiert",
                "3": "Beurteilung im Sachzusammenhang: Regentage in Folge, Spieler wird nach Fehlwurf nervös, Anfahren einer Maschine, Familie, laufende Produktion (passt); Folgerung für die Rechnung"
              },
              "typeHint": "Auswahl je Situation (Mehrfachauswahl der erfüllten Bedingungen), Auswahl der verletzten Voraussetzung und der Folgerung",
              "digital": "gut"
            },
            {
              "id": "bernoulli-parameter-angeben",
              "title": "Zufallsgröße, Länge n und Trefferwahrscheinlichkeit p angeben",
              "description": "Im Sachkontext festlegen, was „Treffer“ heißt und was X zählt, und n und p (Bruch aus Zufallsgerät, Prozent, Winkel) angeben; das Gegenteil als Treffer ergibt 1 − p.",
              "coverage": "new",
              "levels": {
                "1": "Würfel 8-mal, Treffer „Sechs“: n = 8, p = 1/6",
                "2": "Anteil in Prozent im Text (Retoure 24 %), 15 Bestellungen; Glücksrad mit Winkel",
                "3": "Treffer = Gegenteil (verspätet / pünktlich): X und Y mit n = 25, p = 0,12 bzw. 0,88; Y = n − X"
              },
              "typeHint": "Auswahl (was X zählt), Zahlfeld n, Bruch-/Zahlfeld p, Zuordnen",
              "digital": "gut"
            },
            {
              "id": "bernoulli-ergebnisse-notieren",
              "title": "Ergebnisse als 0-1-Folgen zu einem Ereignis angeben",
              "description": "Alle Ergebnisse (n ≤ 5) aufschreiben, die zu „genau k Treffer“, „nur im j-ten Versuch Niete“, „mindestens/höchstens“ oder einer Positionsbedingung gehören, und die Anzahl nennen.",
              "coverage": "new",
              "levels": {
                "1": "n = 3, „genau zwei Treffer“ (3 Folgen)",
                "2": "n = 4: „nur im ersten Versuch Niete“, „genau ein Treffer“",
                "3": "n = 5: „mindestens vier Treffer“ (6), „erste zwei Treffer, Rest höchstens ein Treffer“ (4), „höchstens zwei“ (16, nur Anzahl)"
              },
              "typeHint": "Mehrfachauswahl (Kärtchen mit 0-1-Folgen), Zahlfeld Anzahl",
              "digital": "gut"
            },
            {
              "id": "bernoulli-pfadwahrscheinlichkeit",
              "title": "Wahrscheinlichkeit eines einzelnen Ergebnisses p^k · (1 − p)^(n − k)",
              "description": "Zu einer 0-1-Folge Trefferzahl k und Nietenzahl bestimmen und die Wahrscheinlichkeit als Potenzprodukt schreiben; erkennen, dass die Reihenfolge der Treffer keine Rolle spielt (Kapitel 8 rechnet Pfade n ≤ 4; hier 0-1-Folgen, n bis 8, rückwärts).",
              "coverage": "new",
              "levels": {
                "1": "n = 4, p = 1/3, Folge 0110: (1/3)² · (2/3)² = 4/81",
                "2": "n = 5, p = 1/4, Folge 10010 (27/1024); Vergleich zweier Folgen",
                "3": "rückwärts: aus 0,3³ · 0,7⁵ Trefferzahl und Länge bestimmen (n = 8), gleich wahrscheinliche Folgen wählen"
              },
              "typeHint": "Zahlfelder, Formel-Baustein mit Lücken (Bruch-Gruppen und Exponenten), Bruchfeld, Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "bernoulli-naehrung",
              "title": "Ziehen ohne Zurücklegen: Näherung durch eine Bernoulli-Kette",
              "description": "Beim Ziehen ohne Zurücklegen entscheiden, ob sich die Trefferwahrscheinlichkeit merklich ändert; bei großer Menge die Wahrscheinlichkeit des zweiten (und späteren) Zuges berechnen und die Näherung beurteilen. *(KC-Hinweis „weitere Situationen“ nur eA – Inhalt steht im GK-Buch, deshalb ohne Tag; Annahme A1, vorläufig.)*",
              "coverage": "new",
              "levels": {
                "1": "Urne mit 12 Kugeln (4 rot): 3/11 gegen 4/11, p ändert sich",
                "2": "Los-Trommel mit 800 Losen (5 % Gewinne): 39/799 ≈ 0,0488 gegen 40/799 ≈ 0,0501, Näherung brauchbar; kleine Menge nicht",
                "3": "Stichprobe von 20 aus 600 Kindern (30 %): p für das 20. Kind 0,277 … 0,310; Klasse mit 30 Kindern: 0 … 0,818"
              },
              "typeHint": "Bruch-/Zahlfelder (mit Rundung), Auswahl (Näherung zulässig?)",
              "digital": "gut (TR ab Stufe 2)"
            }
          ]
        },
        {
          "id": "k12-9-2-binomialkoeffizienten",
          "number": "9.2",
          "title": "Binomialkoeffizienten",
          "blocks": [
            {
              "id": "binkoeff-pfade-zaehlen",
              "title": "Anzahl der Pfade mit k Treffern bestimmen",
              "description": "Die Zahl der 0-1-Folgen mit genau k Einsen auf n Plätzen (n ≤ 6) durch systematisches Zählen bestimmen, die Tafel „Pfade je Trefferzahl“ füllen, Summe 2ⁿ und Symmetrie als Probe nutzen (Aufzählen der Folgen steht in `bernoulli-ergebnisse-notieren`; früher auch Herleitung, jetzt eigener Block).",
              "coverage": "new",
              "levels": {
                "1": "n = 4: Tafel 1 | 4 | ☐ | 4 | 1, Summe 16",
                "2": "n = 5: Lücken bei k = 1, 2, 3, Summe 32, Symmetrie",
                "3": "n = 6 mit der Summe 64 als Nebenbedingung: k = 3 aus 64 − 2 · (1 + 6 + 15) = 20"
              },
              "typeHint": "Tabelle (k | Anzahl) mit Zahlfeldern, Zahlfeld Summe, Auswahl",
              "digital": "gut"
            },
            {
              "id": "binkoeff-herleitung",
              "title": "Herleitung: Möglichkeiten für k Einsen auf n Plätzen",
              "description": "Nachvollziehen, warum (n über k) = n · (n − 1) · … : k! (erst unterscheidbare Einsen, dann Reihenfolge ignorieren) und zur Fakultätsform n! : (k! · (n − k)!) kürzen.",
              "coverage": "new",
              "levels": {
                "1": "2 Einsen auf 6 Plätzen: (6 · 5) : 2 = 15",
                "2": "3 Einsen auf 7 Plätzen: (7 · 6 · 5) : (3 · 2 · 1) = 35",
                "3": "Fakultätsform für n = 8, k = 3: 8! : (3! · 5!) = 56, Kürzen von 5!"
              },
              "typeHint": "Formel-Baustein mit Lücken (Zähler-/Nennerfaktoren in beliebiger Reihenfolge), Zahlfelder, Auswahl",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "binkoeff-berechnen-formel",
              "title": "Binomialkoeffizient mit der Formel berechnen (ohne Rechner)",
              "description": "n! und 0! für kleine n; (n über k) = n · (n − 1) · … : k! durch Kürzen; Sonderfälle (n über 0), (n über n); günstigere Form (n über n − k).",
              "coverage": "new",
              "levels": {
                "1": "a! für a 3–7, 0!; (6 über 2) mit Gerüst",
                "2": "(10 über 4) = 210, (9 über 3), (12 über 2): Ansatz selbst, dann Ergebnis",
                "3": "(11 über 8) = (11 über 3) = 165, (12 über 5): günstigere Form wählen"
              },
              "typeHint": "Zahlfelder, Formel-Baustein mit Lücken (Anfang n/k, Zähler), Auswahl",
              "digital": "gut (hilfsmittelfrei, n ≤ 12)"
            },
            {
              "id": "binkoeff-rechner",
              "title": "Binomialkoeffizient mit dem Rechner bestimmen",
              "description": "Größere Binomialkoeffizienten mit der Rechnerfunktion (nCr) bzw. GeoGebra/Tabellenkalkulation (Bedienung ohne Befehle) bestimmen und als ganze Zahl eintragen; Plausibilität über Symmetrie.",
              "coverage": "new",
              "levels": {
                "1": "(20 über 4) = 4 845",
                "2": "(30 über 5) = 142 506, (25 über 12) = 5 200 300; plausibler Wert",
                "3": "(40 über 37) = (40 über 3) = 9 880, (48 über 6) = 12 271 512; gleichwertiger Koeffizient"
              },
              "typeHint": "Zahlfeld (ganze Zahl), Auswahl",
              "digital": "gut (TR)"
            },
            {
              "id": "binkoeff-eigenschaften",
              "title": "Symmetrie, Randwerte und Pascal-Dreieck",
              "description": "(n über k) = (n über n − k), (n über 0) = (n über n) = 1, (n über 1) = n; Pascal-Dreieck ergänzen; Zusammenhang mit den Koeffizienten von (a + b)ⁿ.",
              "coverage": "new",
              "levels": {
                "1": "Symmetrie: (10 über 8) aus (10 über 2) = 45; Randwerte",
                "2": "Zeile 6 aus Zeile 5 ergänzen; (7 über 3) + (7 über 4) = (8 über 4) = 70",
                "3": "(a + b)⁴: 1, 4, 6, 4, 1; (x − 2)³ = x³ − 6x² + 12x − 8"
              },
              "typeHint": "Zahlfelder, Auswahl-Lücken, Tabelle (Dreieck zeilenweise), Formel-Baustein, Term-Feld",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "binkoeff-auswahl",
              "title": "Anzahl der Auswahlmöglichkeiten bestimmen",
              "description": "Aus n Objekten k auswählen, wenn die Reihenfolge keine Rolle spielt; entscheiden, ob (n über k) passt oder die Reihenfolge zählt.",
              "coverage": "new",
              "levels": {
                "1": "2 aus 5 Chören = 10",
                "2": "3 Referenten aus 12 = 220, 4 Karten aus 32 = 35 960",
                "3": "Podest (Reihenfolge: 8 · 7 · 6) gegen Staffel ((8 über 3) = 56); zwei Gruppen zu je 3 aus 6 (÷ 2 = 10)"
              },
              "typeHint": "Auswahl (Ansatz, Zählweise), Zahlfeld",
              "digital": "gut (Stufe 2 TR)"
            },
            {
              "id": "binkoeff-laplace-ziehen",
              "title": "Wahrscheinlichkeit beim Ziehen ohne Zurücklegen mit Binomialkoeffizienten",
              "description": "Günstige durch mögliche Auswahlen teilen, beides mit Binomialkoeffizienten (Lotterie, Packung mit defekten Teilen).",
              "coverage": "new",
              "levels": {
                "1": "8 Lose, 2 Gewinne, beide gezogen: 1/28",
                "2": "30 Bauteile, 3 defekt, 2 geprüft, beide in Ordnung: 117/145 ≈ 0,807",
                "3": "„5 aus 30“, genau 3 Richtige: 500/23 751 ≈ 0,021"
              },
              "typeHint": "Formel-Baustein mit Binomialkoeffizient-Lücken, Bruch-/Zahlfeld",
              "digital": "gut (Stufe 2/3 TR)"
            }
          ]
        },
        {
          "id": "k12-9-3-die-formel-von-bernoulli",
          "number": "9.3",
          "title": "Die Formel von Bernoulli",
          "blocks": [
            {
              "id": "binform-faktoren-erklaeren",
              "title": "Bedeutung der Faktoren im Term (n über k) · p^k · (1 − p)^(n − k)",
              "description": "P(X = k) als „Anzahl der Pfade mal Wahrscheinlichkeit eines Pfades“ verstehen (Brücke zur Formel) und jedem Faktor seine Rolle zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel 5-mal, genau 2 Sechsen: 10 Folgen · (1/6)² · (5/6)³",
                "2": "Term (8 über 3) · 0,35³ · 0,65⁵ im Kontext: Faktoren zuordnen, Zahl der Nieten",
                "3": "Term (12 über 4) · 0,8⁴ · 0,2⁸ im Kontext deuten (Aussagen prüfen)"
              },
              "typeHint": "Zahlfelder, Formel-Baustein mit Lücken, Zuordnen (Formel-Kärtchen), Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "binform-term-aufstellen",
              "title": "Term für P(X = k) lesen, ergänzen und zu einer Situation aufstellen",
              "description": "Aus einem Term n, p, k ablesen; fehlende Stellen ergänzen; zu einer Situation n, p, k festlegen und den passenden Term wählen bzw. aufstellen (erst Parameter, dann Term).",
              "coverage": "new",
              "levels": {
                "1": "Term lesen (n = 9, p = 0,3, k = 4) bzw. mit Lücken ergänzen",
                "2": "Kreisel mit 8 Feldern, 5-mal, genau zweimal die Drei; Spam 15 %: Term mit Gerüst aufstellen",
                "3": "Ausschuss 6 %, 20 Leuchtdioden, genau 18 in Ordnung: Parameterzeile und Term aus vier ähnlichen"
              },
              "typeHint": "Zahl-/Bruchfelder, Formel-Baustein mit Lücken (`\\binom` mit Lücken), Auswahl (Terme als Formel)",
              "digital": "gut"
            },
            {
              "id": "binform-berechnen-exakt",
              "title": "P(X = k) hilfsmittelfrei als Bruch berechnen",
              "description": "Für n ≤ 5 und einfaches p (1/2, 1/3, 2/3, 1/4, 3/4, 1/5) den Term als Bruch berechnen und kürzen.",
              "coverage": "new",
              "levels": {
                "1": "n = 4, p = 1/2, k = 2: 3/8",
                "2": "n = 4, p = 1/3, k = 1: 32/81",
                "3": "n = 5, p = 2/3, k = 3: 80/243"
              },
              "typeHint": "Zahlfeld, Bruchfelder (`reduce`), Formel-Baustein (Potenzen)",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "binform-berechnen-rechner",
              "title": "P(X = k) mit dem Rechner berechnen",
              "description": "n, p, k bestimmen, Term aufstellen, mit dem Rechner bzw. GeoGebra/Tabellenkalkulation berechnen und mit der verlangten Rundung eintragen; Plausibilität gegen μ.",
              "coverage": "new",
              "levels": {
                "1": "n = 10, p = 0,5, k = 4 → 0,205",
                "2": "12 Nutzer, 35 % Podcast, genau 5 → 20,4 %",
                "3": "25 Fahrräder, 8 % Defekt, genau 3 → 18,8 %; passt das zu μ = 2?"
              },
              "typeHint": "Auswahl (Parameter), Zahlfelder mit Rundungsvorgabe (`round`, Prozent), Auswahl",
              "digital": "gut (TR)"
            },
            {
              "id": "binform-verteilung-tabelle",
              "title": "Binomialverteilung als Tabelle aufstellen",
              "description": "Für n = 4 und einfaches p alle P(X = k), k = 0 … 4, als gekürzte Brüche bestimmen; Summe 1 als Probe; μ aus der Tabelle gleich n · p (Verbindung zu Kapitel 8).",
              "coverage": "new",
              "levels": {
                "1": "n = 4, p = 1/2: 1/16, 1/4, 3/8, 1/4, 1/16",
                "2": "n = 4, p = 1/3 mit drei Lücken: 32/81, 8/27, 8/81",
                "3": "n = 4, p = 1/4: Lücken, höchste Säule, μ aus der Tabelle = 1 = n · p"
              },
              "typeHint": "Tabelle (2 Spalten, 5 Zeilen) mit Bruchfeldern, Bruchfeld Summe, Zahlfeld, Auswahl",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "binform-fehlersuche",
              "title": "Fehler beim Anwenden der Formel finden",
              "description": "In einer Rechnung (Binomialkoeffizient fehlt, Exponenten vertauscht, n statt (n über k), „mindestens“ mit „genau“ verwechselt) die fehlerhafte Zeile finden, den Fehler benennen, richtig rechnen; Fehlerzeilen wirklich falsch, Richtigzeilen wirklich richtig.",
              "coverage": "new",
              "levels": {
                "1": "Binomialkoeffizient fehlt (0,311 statt 0,0207)",
                "2": "Exponenten vertauscht, 5 · … statt (5 über 2); (5 über 3) statt (5 über 2) ist kein Fehler",
                "3": "drei Rechnungen zu „mindestens eine Sechs in 5 Würfen“, eine richtig (0,598)"
              },
              "typeHint": "Auswahl (Zeile, Fehlertyp), Zahlfeld (`round`)",
              "digital": "gut (TR)"
            }
          ]
        },
        {
          "id": "k12-9-4-kumulierte-wahrscheinlichkeiten",
          "number": "9.4",
          "title": "Kumulierte Wahrscheinlichkeiten",
          "blocks": [
            {
              "id": "binkum-ereignis-schreibweise",
              "title": "Ereignis in Worten, als Wertebereich und in Schreibweise",
              "description": "„höchstens“, „weniger als“, „mindestens“, „mehr als“, „zwischen … und …“ ↔ P(X ≤ k) usw.; die zugehörigen Trefferzahlen am Zahlenstrahl; gleichwertige Schreibweisen.",
              "coverage": "new",
              "levels": {
                "1": "Zuordnen: höchstens / mindestens / weniger als / genau",
                "2": "Zahlenstrahl n = 12: „weniger als vier“ → {0, …, 3}, „mehr als sieben“",
                "3": "zwei Grenzen: „mindestens drei und höchstens acht“, „mehr als zwei, aber weniger als acht“; gleichwertige Schreibweise"
              },
              "typeHint": "Zuordnen (Wort ↔ Schreibweise), Mehrfachauswahl der Trefferzahlen 0 … n, `numberline` als Anzeige, Auswahl",
              "digital": "gut"
            },
            {
              "id": "binkum-umformen",
              "title": "Auf kumulierte Wahrscheinlichkeiten umformen",
              "description": "Jedes Ereignis als Differenz oder Gegenereignis kumulierter Werte schreiben (P(X ≥ k) = 1 − P(X ≤ k − 1) …) und gleichwertige Ereignisse paaren.",
              "coverage": "new",
              "levels": {
                "1": "P(X < 6) = P(X ≤ 5), P(X ≥ 4) = 1 − P(X ≤ 3)",
                "2": "P(3 ≤ X ≤ 8) = P(X ≤ 8) − P(X ≤ 2), P(2 < X ≤ 9)",
                "3": "Puzzle mit 8 Karten, zwei Paare nur über zwei Umformungsschritte"
              },
              "typeHint": "Formel-Baustein mit Lücken (Grenzen), Zuordnen (Puzzle)",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "binkum-tabelle-ablesen",
              "title": "Kumulierte Wahrscheinlichkeiten aus einer Tabelle ablesen und verknüpfen",
              "description": "Aus einem Tabellenauszug P(X ≤ k) (im Aufgabenkopf, vom Generator berechnet) die gesuchte Wahrscheinlichkeit für ein Ereignis bilden; die Tabelle ist hier der Gegenstand (Annahme A5).",
              "coverage": "new",
              "levels": {
                "1": "P(X ≤ 7), P(X < 7) direkt",
                "2": "P(X ≥ 6) = 1 − P(X ≤ 5) = 0,5836",
                "3": "P(4 ≤ X ≤ 7) = 0,6652; reicht die Tabelle?"
              },
              "typeHint": "Tabelle (2 Spalten, ≤ 6 Zeilen, Anzeige), Zahlfelder (vierstellig, aus der Tabelle), Auswahl (Umformung)",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "binkum-rechner",
              "title": "Ereignisse mit dem Rechner berechnen: höchstens, mindestens, mehr als, zwischen",
              "description": "Ereignis in kumulierte Werte umformen, mit dem Rechner (kumulierte Binomialverteilung, Bedienung ohne Befehle) die Werte bestimmen und das Ergebnis berechnen; Kette mit eigener Prüfung je Schritt.",
              "coverage": "new",
              "levels": {
                "1": "P(X ≤ 8) bei n = 20, p = 0,5 = 0,252 (Kontrollwert für die Bedienung im Aufgabenkopf)",
                "2": "P(X ≥ 6), n = 15, p = 0,3 → 0,278 mit Zwischenwert 0,7216",
                "3": "P(10 ≤ X ≤ 14), n = 25, p = 0,4 → 54,1 %; P(8 < X < 13) → 57,3 %"
              },
              "typeHint": "Auswahl (Umformung), Formel-Baustein mit Lücken (Grenzen), Zahlfelder (`round`, Prozent)",
              "digital": "gut (TR)"
            },
            {
              "id": "binkum-sachkontext",
              "title": "Wahrscheinlichkeiten im Sachzusammenhang berechnen, vergleichen und beurteilen",
              "description": "Aus einem Text n, p und das Ereignis bestimmen, umformen, rechnen und den Satz im Kontext sagen; zwei Wahrscheinlichkeiten vergleichen; Behauptungen („sicher“) prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Saatgut 85 %, 14 Samen, mindestens zwölf: 64,8 %",
                "2": "Retoure 18 %, 30 Bestellungen, höchstens 3: 18,6 %; „mehr als“",
                "3": "Vergleich zweier Ereignisse (81,6 % gegen 85,0 %); „22 Kabel, sicher mindestens 20 funktionsfähig“: nur 62,0 %"
              },
              "typeHint": "Auswahl (Parameter, Ereignis, Umformung, Satz), Zahlfeld (Prozent, `round`)",
              "digital": "gut (TR)"
            },
            {
              "id": "binkum-reihenfolge-ereignisse",
              "title": "Ereignisse mit Reihenfolge: Pfade zählen statt Binomialkoeffizient",
              "description": "Bei Bedingungen an bestimmte Versuche („die ersten drei Treffer“, „genau dreimal in Folge“) die Zahl der passenden Pfade bestimmen und mit p^k · (1 − p)^(n − k) multiplizieren; erkennen, dass (n über k) hier nicht passt.",
              "coverage": "new",
              "levels": {
                "1": "n = 6, p = 0,5: erste zwei Versuche Treffer, sonst Nieten (1 Pfad)",
                "2": "n = 8, p = 0,7: genau dreimal in Folge Niete, sonst Treffer (6 Pfade, 0,027)",
                "3": "zwei Teilereignisse (n = 10, p = 0,8): erste fünf höchstens eine Niete, letzte fünf mindestens zwei Treffer: 0,732"
              },
              "typeHint": "Zahlfeld Anzahl, Formel-Baustein mit Lücken, Zahlfelder (Rundung), Auswahl",
              "digital": "gut (TR ab Stufe 2)"
            }
          ]
        },
        {
          "id": "k12-9-5-problemloesen-mit-der-binomialverteilung",
          "number": "9.5",
          "title": "Problemlösen mit der Binomialverteilung",
          "blocks": [
            {
              "id": "binprob-ansatz-aufstellen",
              "title": "Gesuchte Größe erkennen und Ungleichung ansetzen",
              "description": "Aus dem Text die Variante (n, p oder k gesucht), die gegebenen Größen und die Ungleichung (P(X ≥ 1) ≥ 0,9; P(X ≤ k) ≤ 0,05 …) bestimmen; noch nicht lösen.",
              "coverage": "new",
              "levels": {
                "1": "„Wie oft würfeln, mit mindestens 90 % mindestens eine Sechs“: n gesucht, P(X ≥ 1) ≥ 0,9",
                "2": "Test mit 25 Fragen, Raten höchstens 5 %: k gesucht, P(X ≥ k) ≤ 0,05",
                "3": "Fragen ↔ Variante zuordnen; „mehr als 12“ ↔ P(X ≥ 13)"
              },
              "typeHint": "Auswahl (gesuchte Größe), Formel-Baustein mit Auswahl-Lücke (Relationszeichen), Zuordnen",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "binprob-n-gegenereignis",
              "title": "Mindestanzahl n bei „mindestens einmal“: Gegenereignis, Probieren, Logarithmus",
              "description": "P(X ≥ 1) ≥ β wird zu (1 − p)ⁿ ≤ 1 − β; kleinste ganze Zahl n bestimmen (aufrunden). Logarithmus nur in Stufe 3 (Annahme A3).",
              "coverage": "new",
              "levels": {
                "1": "p = 1/2, β = 0,9: Probieren (n = 4), hilfsmittelfrei",
                "2": "p = 0,15, β = 0,95: 0,85ⁿ ≤ 0,05, Kontrollwert 0,0536, n = 19",
                "3": "p = 0,04, β = 0,99: Logarithmus, Richtung (ln(0,96) < 0), n ≥ 112,8, n = 113"
              },
              "typeHint": "Formel-Baustein mit Lücken (Ungleichung), Zahlfeld n, Auswahl",
              "digital": "gut (TR ab Stufe 2)"
            },
            {
              "id": "binprob-n-tabelle",
              "title": "Mindestanzahl n bei k > 1 durch Probieren",
              "description": "Bei P(X ≥ k) ≥ β (k ≥ 2) durch Einsetzen mehrerer n die kleinste Zahl finden; Monotonie in n; Eingrenzen. Tabelle im Kopf nur in Stufe 1.",
              "coverage": "new",
              "levels": {
                "1": "p = 0,3, P(X ≥ 2) ≥ 0,8 mit Tabelle: n = 9",
                "2": "p = 0,12, P(X ≥ 5) ≥ 0,9 mit Rechner: n = 65",
                "3": "p = 0,2, P(X ≥ 3) ≥ 0,9: n = 25, Monotonie; P(X = 2) ≥ 0,27 gilt nur für n = 16 … 24"
              },
              "typeHint": "Tabelle (Anzeige, Stufe 1), Zahlfelder (Kontrollwerte), Zahlfeld n, Auswahl",
              "digital": "gut (TR ab Stufe 2)"
            },
            {
              "id": "binprob-p-bestimmen",
              "title": "Trefferwahrscheinlichkeit p durch Probieren bestimmen",
              "description": "Zu fest vorgegebenem n und k die Grenze für p (kleinster bzw. größter Wert mit zwei Nachkommastellen) ermitteln; Richtung klären: größeres p macht P(X ≥ k) größer, P(X ≤ k) kleiner. Tabelle im Kopf nur in Stufe 1.",
              "coverage": "new",
              "levels": {
                "1": "n = 10, P(X ≥ 2) ≥ 0,8, Tabelle (Schritt 0,05): 0,25 reicht noch nicht, 0,30 ja",
                "2": "Rechner: p = 0,27 (0,7981) knapp zu klein, p = 0,28 (0,8170); n = 60, P(X ≤ 5) ≥ 0,8: p = 0,06",
                "3": "„P(X < 6) ≥ 0,9“ bei n = 40: Verschiebung, Richtung, p = 0,08"
              },
              "typeHint": "Tabelle (Stufe 1), Zahlfelder (Kontrollwerte), Zahlfeld p, Auswahl",
              "digital": "gut (TR ab Stufe 2)"
            },
            {
              "id": "binprob-k-bestimmen",
              "title": "Grenze k bestimmen (Mindestzahl, Höchstzahl, Bestehensgrenze)",
              "description": "Die kleinste bzw. größte Trefferzahl k bestimmen, für die eine Schranke gilt; Umformung P(X ≥ k) ≤ α ⇔ P(X ≤ k − 1) ≥ 1 − α.",
              "coverage": "new",
              "levels": {
                "1": "Tabelle n = 20, p = 0,3: größtes k mit P(X ≤ k) ≤ 0,1: k = 2",
                "2": "Bestehensgrenze: 25 Fragen, p = 1/4, Raten höchstens 5 %: k = 11",
                "3": "„mehr als k Treffer“ (n = 40, p = 0,2) mit Gewinnwahrscheinlichkeit ≤ 4 %: k = 13"
              },
              "typeHint": "Tabelle (Stufe 1), Auswahl (Umformung), Zahlfelder (Kontrollwerte), Zahlfeld k",
              "digital": "gut (TR ab Stufe 2)"
            },
            {
              "id": "binprob-modellketten",
              "title": "Zusammengesetzte Situationen: Binomialwahrscheinlichkeit als Stufe der nächsten",
              "description": "Eine Binomialwahrscheinlichkeit wird zum p der nächsten Stufe (Packung ohne Defekt, dann mehrere Packungen) bzw. zwei Gruppen mit verschiedenem p werden kombiniert.",
              "coverage": "new",
              "levels": {
                "1": "Packung mit 10 Ladekabeln, 2,5 % defekt: 0,7763",
                "2": "12 Packungen, genau 10 ohne Defekt: 26,3 %",
                "3": "zwei Maschinen (15 Teile 5 %, 5 Teile 8 %), höchstens ein defektes: 67,9 %"
              },
              "typeHint": "Auswahl (Modellierung), Zahlfelder (vierstellig, Prozent)",
              "digital": "gut (TR)"
            },
            {
              "id": "binprob-entscheidung",
              "title": "Anwendung: Überbuchung und Planung",
              "description": "Risiko berechnen und die größte Zahl Reservierungen bestimmen, damit eine Risikogrenze eingehalten wird; Pläne mit zwei Kriterien vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Kino mit 20 Plätzen, 21 Reservierungen, 80 % erscheinen: Risiko 0,9 %",
                "2": "größte Reservierungszahl bei Risiko ≤ 5 %: 22 (4,8 %; bei 23: 13,3 %)",
                "3": "zwei Pläne (22 oder 23 Reservierungen): Risikogrenze und erwartete Gäste (17,6)"
              },
              "typeHint": "Auswahl, Zahlfelder (Prozent, `round`)",
              "digital": "gut (TR)"
            }
          ]
        },
        {
          "id": "k12-9-6-kenngroessen-bei-binomialverteilten-zufallsgroessen",
          "number": "9.6",
          "title": "Kenngrößen bei binomialverteilten Zufallsgrößen",
          "blocks": [
            {
              "id": "binkenn-histogramm-parameter",
              "title": "Säulendiagramm einer Binomialverteilung zu den Parametern zuordnen",
              "description": "Aus Lage des Gipfels, Symmetrie und Breite erkennen, zu welchen n und p ein Diagramm gehört; „Glocke steht rechts“ ⇒ p > 0,5.",
              "coverage": "new",
              "levels": {
                "1": "zwei Diagramme (n = 10, p = 0,2 / 0,5), Gipfel ablesen",
                "2": "drei Diagramme (n = 20, p = 0,3 / 0,5 / 2/3), Symmetrie",
                "3": "gleiches μ, verschiedenes n (Breite); Parameter p aus dem Bild"
              },
              "typeHint": "Säulendiagramm (Anzeige, aus Generator), Auswahl, Zuordnen mit Grafik-Kärtchen, Zahlfeld",
              "digital": "gut (Format: `coord` mit Rechtecken)"
            },
            {
              "id": "binkenn-abhaengigkeit",
              "title": "Wirkung von n und p auf μ und σ",
              "description": "Wie ändern sich μ, σ und das Bild, wenn n oder p geändert wird; n vervierfachen verdoppelt σ; p nahe 0 oder 1 gibt kleineres σ.",
              "coverage": "new",
              "levels": {
                "1": "n verdoppeln: μ, Bild",
                "2": "n vervierfachen, neunfachen: σ verdoppelt, verdreifacht",
                "3": "p = 0,1 gegen 0,5 bei n = 100 (σ = 3 gegen 5); Aussagen wahr/falsch"
              },
              "typeHint": "Zahlfelder, Auswahl, Mehrfachauswahl (wahr/falsch)",
              "digital": "gut (hilfsmittelfrei bei schönen n)"
            },
            {
              "id": "binkenn-erwartungswert",
              "title": "Erwartungswert μ = n · p berechnen und deuten",
              "description": "μ aus n und p bestimmen und im Kontext deuten; μ muss kein möglicher Wert sein; die wahrscheinlichste Trefferzahl bei nicht ganzzahligem μ.",
              "coverage": "new",
              "levels": {
                "1": "n = 40, p = 1/4: μ = 10; Deutung",
                "2": "120 Fahrgäste, 35 %: μ = 42; Deutung im Kontext",
                "3": "n = 30, p = 0,35: μ = 10,5; P(10) = 0,1502 > P(11) = 0,1471: Gipfel bei 10"
              },
              "typeHint": "Zahlfelder (`unit`), Auswahl (Deutung), Zahlfelder (`round`)",
              "digital": "gut (Stufe 3 TR)"
            },
            {
              "id": "binkenn-varianz-sigma",
              "title": "Varianz und Standardabweichung berechnen",
              "description": "V = n · p · (1 − p) und σ = √V; σ als Wurzel stehen lassen, wenn sie nicht aufgeht, sonst gerundet; Einheit von σ gleich Einheit von X.",
              "coverage": "new",
              "levels": {
                "1": "n = 100, p = 0,5: V = 25, σ = 5",
                "2": "n = 200, p = 0,1: V = 18, σ = 3√2 bzw. 4,24",
                "3": "n = 250, p = 0,04 (Fehlerquote): V = 9,6, σ = 3,10; Deutung"
              },
              "typeHint": "Zahlfelder, Formel-Baustein (Wurzel-Gruppe), Auswahl (Deutung)",
              "digital": "gut (hilfsmittelfrei bei Quadratzahlen, sonst TR)"
            },
            {
              "id": "binkenn-parameter-rueckwaerts",
              "title": "Parameter aus Kenngrößen bestimmen",
              "description": "Aus μ und p bzw. μ und V bzw. n und V die fehlenden Parameter bestimmen (n · p = μ, n · p · (1 − p) = V); zwei mögliche p bei gegebenem n und V.",
              "coverage": "new",
              "levels": {
                "1": "μ = 30, p = 0,3 → n = 100",
                "2": "μ = 24, V = 9,6 → 1 − p = 0,4, p = 0,6, n = 40",
                "3": "n = 50, V = 10: p(1 − p) = 0,2 → p = 0,276 oder 0,724"
              },
              "typeHint": "Zahlfelder, Gleichungsfeld, Auswahl",
              "digital": "gut (hilfsmittelfrei bei schönen Zahlen; Stufe 3 TR)"
            },
            {
              "id": "binkenn-umgebung-wahrscheinlichkeit",
              "title": "Wahrscheinlichkeit für das σ-Intervall berechnen und mit der Sigma-Regel vergleichen",
              "description": "P(μ − zσ ≤ X ≤ μ + zσ) mit ganzzahligen Grenzen berechnen; Deutung; Güte der Näherung gegen 68,3 / 95,4 % und Laplace-Bedingung σ > 3 (Annahme A6).",
              "coverage": "new",
              "levels": {
                "1": "n = 100, p = 0,5, 1σ: [45; 55] → 72,9 %",
                "2": "n = 40, p = 0,3, 2σ: [7; 17] → 94,4 %; 1σ in ganzen Prozent",
                "3": "Lieferdienst n = 150, p = 0,2, 2σ: [21; 39] → 94,8 % gegen 95,4 %; n = 25, p = 0,8 (σ = 2): 79,3 % gegen 68,3 %"
              },
              "typeHint": "Zahlfelder (σ, Grenzen von … bis, kumulierte Werte, Prozent), Auswahl",
              "digital": "gut (TR)"
            }
          ]
        },
        {
          "id": "k12-9-7-die-sigma-regeln",
          "number": "9.7",
          "title": "Die Sigma-Regeln",
          "blocks": [
            {
              "id": "sigmareg-regeln-zuordnen",
              "title": "Sigma-Regeln und Sicherheitswahrscheinlichkeit zuordnen",
              "description": "Faktoren z ↔ Wahrscheinlichkeiten β; Intervallform und Begriffe „Prognoseintervall“, „Sicherheitswahrscheinlichkeit“.",
              "coverage": "new",
              "levels": {
                "1": "1σ, 2σ, 3σ ↔ 68,3 / 95,4 / 99,7 %",
                "2": "1,64 · 1,96 · 2,58 ↔ 90 · 95 · 99 % (Tabelle im Kopf)",
                "3": "Faktor für 99 %, breiter/schmaler bei gleichem n, p; Länge des 95 %-Intervalls bei σ = 5"
              },
              "typeHint": "Zuordnen, Zahlfelder, Auswahl (Tabelle der Regeln im Kopf nur Stufe 2/3, Nachschlagen)",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "sigmareg-intervall-berechnen",
              "title": "Prognoseintervall [μ − z · σ; μ + z · σ] berechnen",
              "description": "Aus n, p und β das ganzzahlige Prognoseintervall bestimmen (untere Grenze aufrunden, obere abrunden; Regel in Worten am Feld, Annahme A4).",
              "coverage": "new",
              "levels": {
                "1": "n = 100, p = 0,5, β = 68,3 % → [45; 55]",
                "2": "n = 400, p = 0,25, β = 95,4 % → [83; 117]",
                "3": "n = 900, p = 0,3, β = 90 % ([248; 292]) und 99 % ([235; 305]); Begründung der Rundung"
              },
              "typeHint": "Zahlfelder (μ, σ auf Hundertstel, von … bis ganzzahlig), Auswahl",
              "digital": "gut (hilfsmittelfrei bei σ ganzzahlig, sonst TR)"
            },
            {
              "id": "sigmareg-prognose-deuten",
              "title": "Prognoseintervall deuten; Näherung und Aussagekraft beurteilen",
              "description": "Aussagen zu β-Prognoseintervallen beurteilen („mit etwa 95 %“, „sicher“ falsch), erwartete Anzahl außerhalb liegender Stichproben, Laplace-Bedingung σ > 3, Abhängigkeit von β.",
              "coverage": "new",
              "levels": {
                "1": "Würfel 600-mal, [82; 118]: Aussagen zu 95,4 %",
                "2": "50 Gruppen: im Mittel 2,3 außerhalb",
                "3": "σ ≤ 3 (n = 30, p = 0,9: σ = 1,64); verträglich bei 99,7 %, nicht bei 95,4 %: Folgerung"
              },
              "typeHint": "Mehrfachauswahl (richtig/falsch), Zahlfeld, Auswahl",
              "digital": "gut (Stufe 3 TR)"
            },
            {
              "id": "sigmareg-skizze",
              "title": "Histogramm einer Binomialverteilung nach Augenmaß bestimmen",
              "description": "Aus μ und σ die Lage der Glocke (Gipfel bei μ, Wendestellen bei μ ± σ) und die Höhe der höchsten Säule ≈ 0,4/σ bestimmen und die passende Skizze wählen.",
              "coverage": "new",
              "levels": {
                "1": "n = 40, p = 0,5: μ = 20, σ = 3,16, Höhe ≈ 0,13",
                "2": "n = 50, p = 0,2: richtige Skizze aus drei",
                "3": "Skizzen zu n = 20, 80, 180 ordnen (σ wächst mit √n, Höhe fällt)"
              },
              "typeHint": "Säulendiagramm (Anzeige), Zahlfelder, Auswahl, Zuordnen mit Kärtchen",
              "digital": "gut (Format: `coord` mit Rechtecken, I-2)"
            },
            {
              "id": "sigmareg-vertraeglichkeit",
              "title": "Verträglichkeit eines p mit einer Stichprobe prüfen",
              "description": "Zu einer behaupteten Wahrscheinlichkeit p und einer Stichprobe (n, k) das β-Prognoseintervall bestimmen und entscheiden, ob p verträglich ist; Entscheidung im Satz.",
              "coverage": "new",
              "levels": {
                "1": "Würfel 300-mal, 57 Sechsen, β = 95,4 %: [38; 62], verträglich",
                "2": "Keimrate 92 % behauptet, 150 Samen, 130 keimen: bei 95 % nein, bei 99 % ja",
                "3": "Umfrage 15 %, 300 Befragte, 60: verträglich nur bei 99,7 % ([27; 63])"
              },
              "typeHint": "Zahlfelder (μ, σ, von … bis), Auswahl, Mehrfachauswahl (β)",
              "digital": "gut (TR)"
            },
            {
              "id": "sigmareg-mehrere-stichproben",
              "title": "Mehrere Stichproben: Wahrscheinlichkeit für „mindestens eine außerhalb“",
              "description": "Bei m unabhängigen Stichproben die Wahrscheinlichkeit, dass mindestens eine das 95,4 %-Intervall verlässt: 1 − 0,954^m; Zusammenhang mit der Binomialverteilung.",
              "coverage": "new",
              "levels": {
                "1": "5 Stichproben: 0,790 innerhalb, 0,210 mindestens eine außerhalb",
                "2": "20 Stichproben: 61,0 %",
                "3": "wie viele Stichproben für mindestens 90 %: 49; „fast sicher wird eine auffällig“"
              },
              "typeHint": "Zahlfelder (`round`), Formel-Baustein, Auswahl",
              "digital": "gut (TR)"
            }
          ]
        },
        {
          "id": "k12-9-8-prognosen-durch-simulation-ermitteln",
          "number": "9.8",
          "title": "Prognosen durch Simulation ermitteln",
          "blocks": [
            {
              "id": "binsim-histogramm-vergleichen",
              "title": "Stichproben-Histogramm und Binomialverteilung vergleichen",
              "description": "Häufigkeitsverteilungen aus wenigen Stichproben streuen stark um die Binomialverteilung; mit mehr Stichproben nähert sich das Bild (Beziehung Häufigkeitsverteilung ↔ Binomialverteilung).",
              "coverage": "new",
              "levels": {
                "1": "drei Histogramme zu 50, 500, 5 000 Stichproben ordnen",
                "2": "Aussagen: „höchster Balken immer bei μ“ als Fehlvorstellung (50 Stichproben)",
                "3": "Stichprobenliste (30 Werte als Tabelle): Mittelwert, p schätzen, p = 0,5 vereinbar?"
              },
              "typeHint": "Säulendiagramm (Anzeige, relative Häufigkeit), Zuordnen, Mehrfachauswahl, Tabelle",
              "digital": "gut (Format: `coord` mit Rechtecken, I-2)"
            },
            {
              "id": "binsim-ablauf",
              "title": "Ablauf der Simulation für ein Prognoseintervall",
              "description": "Die Schritte in die richtige Reihenfolge bringen; aus einer Anteils-Tabelle f(x) das kleinste x mit f(x) ≥ β und das Intervall bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Reihenfolge der Schritte",
                "2": "Tabelle f(8) … f(11), β = 0,954, μ = 40: x = 10, [30; 50]",
                "3": "Tabelle mit Plateau (f(9) = f(10)): x = 11, [29; 51]; Vergleich mit dem 2σ-Intervall [31; 49]"
              },
              "typeHint": "Sortieren, Tabelle (x | Anteil), Zahlfelder, Auswahl",
              "digital": "gut (hilfsmittelfrei, Tabelle gegeben)"
            },
            {
              "id": "binsim-zufallswerte-erzeugen",
              "title": "Binomial-Zufallswerte im eigenen Gerät erzeugen und auswerten",
              "description": "Arbeitsauftrag in Worten (GeoGebra/Tabellenkalkulation: Spalte mit Binomial-Zufallswerten, z. B. 200 Werte), Anteil im Intervall bzw. Mittelwert bestimmen und eintragen; Prüfung mit Toleranzband aus dem Binomial-Quantil.",
              "coverage": "new",
              "levels": {
                "1": "Anteil im 1σ-Intervall bei n = 100, p = 0,5 (Band 0,62 … 0,82)",
                "2": "Mittelwert der 200 Werte (Band 48,9 … 51,1); Wirkung von 2 000 statt 200 Werten",
                "3": "Anteil im 2σ-Intervall (Band 0,91 … 1,00); Vergleich mit 0,954 (exakt 0,965)"
              },
              "typeHint": "Zahlfeld mit `accept` (Toleranzband), Auswahl",
              "digital": "ok (Zufall, Toleranzband)"
            },
            {
              "id": "binsim-intervall-simulation",
              "title": "Prognoseintervall durch Simulation ermitteln",
              "description": "Mit einer eigenen Simulation (n, p, β gegeben) das kleinste x bestimmen, das Intervall [μ − x; μ + x] eintragen, mit dem σ-Intervall und dem exakten Wert vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "n = 100, p = 0,4, β = 95,4 %: x ≈ 10 (Band 8 … 11)",
                "2": "n = 200, p = 0,25, β = 90 %: x ≈ 10; Vergleich mit 1,64σ",
                "3": "n = 400, p = 0,1, β = 99 %: x ≈ 15 (Band 13 … 19); Zufall erklären; exakt P(25 ≤ X ≤ 55) = 99,0 %"
              },
              "typeHint": "Zahlfelder (`accept` je Feld), Auswahl",
              "digital": "ok (Zufall, Toleranzband)"
            },
            {
              "id": "binsim-vertraeglichkeit-simulation",
              "title": "Verträglichkeit durch Simulation prüfen",
              "description": "Wie `sigmareg-vertraeglichkeit`, aber das Intervall stammt aus der Simulation: Intervall eintragen, Entscheidung begründen, mit dem σ-Intervall vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel 300-mal, 60 Sechsen, Intervall [38; 62] aus Simulation gegeben",
                "2": "Münze 100-mal, 62-mal Zahl, β = 95,4 %: eigene Simulation, nicht verträglich",
                "3": "zwei Messungen (k = 44 und k = 66): eine verträglich; Vergleich mit dem σ-Intervall"
              },
              "typeHint": "Zahlfelder (`accept`), Auswahl, Mehrfachauswahl",
              "digital": "ok (Zufall, Toleranzband)"
            },
            {
              "id": "binsim-nicht-binomial",
              "title": "Simulation, wenn keine Binomialverteilung vorliegt",
              "description": "Begründen, dass eine Zufallsgröße (Augensumme mehrerer Würfel) nicht binomialverteilt ist; durch Simulation Mittel, Standardabweichung und [m − 2s; m + 2s] bestimmen und mit einer Binomialverteilung gleicher Kenngrößen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "begründen: mehr als zwei Ergebnisse je Versuch",
                "2": "Augensumme von drei Würfeln: Mittel ≈ 10,5, s ≈ 3,0 (Bänder)",
                "3": "fünf Würfel: [m − 2s; m + 2s] (Bänder); μ = 17,5, V = 14,58 → p = 0,167, n = 105"
              },
              "typeHint": "Auswahl, Zahlfelder (`accept`), Zahlfelder (exakt: n, p)",
              "digital": "ok (Zufall, Toleranzband)"
            }
          ]
        },
        {
          "id": "k12-9-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-bin-mindestens",
              "title": "Wie oft mindestens?",
              "description": "Mit dem Gegenereignis die kleinste Zahl von Versuchen bestimmen, bei der mindestens ein Treffer (später zwei) mit hoher Wahrscheinlichkeit auftritt.",
              "coverage": "new",
              "levels": {
                "1": "Würfel, Münze, Glücksrad, Karten: Ungleichung wählen, kleinstes n",
                "2": "kleine Trefferwahrscheinlichkeit, dann die höhere Schwelle",
                "3": "mindestens zwei Treffer, Begründung"
              },
              "typeHint": "Zahlfeld mit Hinweisen zur Nachbarzahl, Auswahl (Ungleichung, Begründung)",
              "digital": "gut (Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-bin-wahrscheinlichster",
              "title": "Der wahrscheinlichste Wert",
              "description": "Erwartungswert und wahrscheinlichster Wert einer Binomialverteilung unterscheiden. Stufe 3: Wann gibt es zwei gleich wahrscheinliche Werte?",
              "coverage": "new",
              "levels": {
                "1": "kleine Beispiele: Erwartungswert, drei Wahrscheinlichkeiten, wahrscheinlichster Wert",
                "2": "Erwartungswert keine ganze Zahl, drei Wahrscheinlichkeiten berechnen",
                "3": "zwei gleich hohe Werte erkennen und begründen"
              },
              "typeHint": "Zahlfelder (Rundung), Zahlfelder mit Bedingung (`accept`, `distinct`), Auswahl",
              "digital": "gut (ab Stufe 2 Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-bin-lotto",
              "title": "Sechser im Lotto?",
              "description": "Die Wahrscheinlichkeit für mindestens einen Hauptgewinn bei vielen Ziehungen als „1 zu …“ angeben, die Näherung n · p begründen, und die Zahl der Jahre bis zu einer Wahrscheinlichkeit von 50 %, 90 % oder 99 % bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein bis vier Jahre, Ansatz mit dem Gegenereignis",
                "2": "5 bis 40 Jahre, Begründung der Näherung",
                "3": "Jahre bis zu einer Wahrscheinlichkeit von 50 %, 90 % oder 99 %"
              },
              "typeHint": "Zahlfelder mit relativer Toleranz, Auswahl",
              "digital": "gut (Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-bin-bernoulli",
              "title": "Bernoulli oder nicht?",
              "description": "Situationen als Bernoulli-Kette einordnen (feste Zahl der Versuche, zwei Ausgänge, gleichbleibendes p, unabhängig), auch Ziehen ohne Zurücklegen aus kleiner und großer Menge.",
              "coverage": "new",
              "levels": {
                "1": "vier Situationen, ja oder nein",
                "2": "fünf Situationen, Bedingungen benennen",
                "3": "dazu „keine Kette, aber gute Näherung“, Näherungswert für Ziehen ohne Zurücklegen"
              },
              "typeHint": "Tabelle mit Auswahl-Lücken, Mehrfachauswahl, Zahlfeld (Rundung)",
              "digital": "gut (Stufe 3 Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-bin-verdaechtig",
              "title": "Die verdächtige Stichprobe",
              "description": "Passt eine Stichprobe zur Behauptung des Herstellers? P(X ≥ k) berechnen und mit 5 % vergleichen. Stufe 3: kleinste Anzahl k, ab der man die Behauptung ablehnt, und was das Irrtumsrisiko bedeutet.",
              "coverage": "new",
              "levels": {
                "1": "kleine Stichprobe, Wahrscheinlichkeit und Entscheidung",
                "2": "größere Stichproben (150 bis 300)",
                "3": "kleinstes k bei höchstens 5 % Irrtumsrisiko, Deutung"
              },
              "typeHint": "Zahlfelder (Rundung), Auswahl (Entscheidung, Deutung)",
              "digital": "gut (Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "spiel-sigma-wanderung",
              "title": "Spiel: Sigma-Wanderung",
              "description": "Eine Maschine zählt Treffer bei n Versuchen. Setze die Zone um den Erwartungswert so, dass etwa 68 % oder 95 % der Ergebnisse darin liegen. Danach siehst du an 200 Stichproben, wie deine Zone abschneidet.",
              "coverage": "new",
              "levels": {
                "1": "bekanntes p, glatte Standardabweichung, Zone für 68 %",
                "2": "krumme Zahlen, Zone für 68 % oder 95 %",
                "3": "p verdeckt, erst mit Stichproben erforschen, dann Zone für 95 %"
              },
              "typeHint": "Spiel (Zone mit zwei Zahlfeldern, Stichproben-Maschine mit Säulendiagramm), allein am Tablet",
              "digital": "gut (gewertet wird die Binomialverteilung, nicht der Zufall)",
              "entwurf": true
            },
            {
              "id": "spiel-pruefplan",
              "title": "Spiel: Prüfplan-Planer",
              "description": "Eine Fabrik prüft Lieferungen mit einer Stichprobe. Stelle n und c so ein, dass gute Lieferungen fast immer angenommen und schlechte fast nie angenommen werden. Bleibe dabei im Budget.",
              "coverage": "new",
              "levels": {
                "1": "Live-Kurve, großzügiges Budget",
                "2": "P(X ≤ c) selbst rechnen, dann Test mit Zahlen (begrenzt), knapperes Budget",
                "3": "wenige Tests nur mit Haken, knappes Budget, höhere Sicherheit"
              },
              "typeHint": "Spiel (n und c mit Plus- und Minus-Knöpfen, Kurve der Annahmewahrscheinlichkeit mit Zielzonen), allein am Tablet",
              "digital": "gut (gewertet wird die kumulierte Binomialverteilung)",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        },
        {
          "id": "k12-streifzug-formatluecken-grob-gegen-src-content-types-ts-src-ui-content-docs-formate-8-10-md-formate-11-md",
          "number": "",
          "title": "Streifzug: Formatlücken (grob gegen `src/content/types.ts`, `src/ui/content/*`, `docs/FORMATE-8-10.md`, `FORMATE-11.md`)",
          "blocks": [
            {
              "id": "weitvert-hypergeometrisch",
              "title": "Hypergeometrische Verteilung: Ziehen ohne Zurücklegen berechnen",
              "description": "Zu Urne mit N Kugeln, M markiert, n gezogen ohne Zurücklegen: P(X = k) mit der Formel aufstellen und berechnen (Bedeutung der drei Binomialkoeffizienten).",
              "coverage": "new",
              "levels": {
                "1": "Urne mit 8 Kugeln, 3 rot, 2 gezogen, genau eine rote: 15/28",
                "2": "12 Teilnehmende, 4 gute Sänger, 5 zugelost, mindestens zwei: 19/33 ≈ 0,576",
                "3": "40 Teile, 4 defekt, 6 geprüft, höchstens ein defektes: 0,900"
              },
              "typeHint": "Formel-Baustein mit Lücken (`\\binom`), Zahl-/Bruchfeld",
              "digital": "gut (Stufe 2/3 TR)"
            },
            {
              "id": "weitvert-hypergeo-binomial",
              "title": "Hypergeometrisch oder binomial? Näherung und Erwartungswert",
              "description": "Entscheiden, welche Verteilung zum Experiment passt; den Erwartungswert n · M/N bestimmen; bei großer Menge die Näherung durch die Binomialverteilung (p = M/N) beurteilen (Annahme A7).",
              "coverage": "new",
              "levels": {
                "1": "vier Situationen ↔ binomial / hypergeometrisch",
                "2": "μ = n · M/N = 1,5 (5 aus 20, 6 markiert)",
                "3": "N = 400 gegen N = 20 (n = 5, Anteil 0,25): 0,3975 / 0,4402 gegen 0,3955: Näherung gut bzw. schlecht"
              },
              "typeHint": "Zuordnen, Zahlfelder, Auswahl",
              "digital": "gut (Stufe 3 TR)"
            },
            {
              "id": "weitvert-poisson",
              "title": "Poisson-Näherung für seltene Ereignisse",
              "description": "P(X = k) ≈ μ^k/k! · e^(−μ) mit μ = n · p für große n, kleine p berechnen und mit der Binomialverteilung vergleichen (Streifzug, Annahme A2: Poisson bleibt).",
              "coverage": "new",
              "levels": {
                "1": "n = 200, p = 0,01: μ = 2, P(X = 2) ≈ 0,2707 gegen 0,2720",
                "2": "n = 100, p = 0,02: P(X = 3) 0,1804 gegen 0,1823; p nicht klein: schlecht",
                "3": "200 Tickets, 5 % erscheinen nicht, μ = 10: P(X ≤ 4) 0,0293 gegen 0,0264"
              },
              "typeHint": "Zahlfelder (`round`), Auswahl",
              "digital": "gut (TR)"
            }
          ]
        }
      ]
    },
    {
      "id": "k12-kapitel-10",
      "number": "10",
      "title": "Normalverteilung, Konfidenzintervalle",
      "sections": [
        {
          "id": "k12-10-1-die-normalverteilung",
          "number": "10.1",
          "title": "Die Normalverteilung",
          "blocks": [
            {
              "id": "normv-diskret-stetig",
              "title": "Diskrete und stetige Zufallsgrößen unterscheiden",
              "description": "Bei einer beschriebenen Zufallsgröße entscheiden, ob sie zählt (diskret) oder misst (stetig); begründen, warum man bei stetigen Zufallsgrößen Intervalle betrachtet (P(X = a) = 0) und Histogramme statt Säulendiagrammen braucht.",
              "coverage": "new",
              "levels": {
                "1": "vier Alltagssituationen (zählen oder messen): diskret oder stetig",
                "2": "Grenzfälle: gerundet angegebene Körpergröße, große Zählung, Wartezeit; passende Diagrammart",
                "3": "Aussagen beurteilen: P(X = a) = 0, aber jeder Messwert möglich; P(X < a) = P(X ≤ a); Intervalle statt Einzelwerte"
              },
              "typeHint": "Zuordnen (SEL-Zeilen diskret/stetig), Auswahl, Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "normv-glockenkurve-parameter",
              "title": "Gauß’sche Glockenkurve: Gestalt, μ und σ ablesen und deuten",
              "description": "Eigenschaften von φ(x) = (1 : √(2π)) · e^(−x²/2) benennen (Symmetrie, Hochpunkt ≈ 0,4, Wendestellen ±1, Fläche 1); bei φ_{μ;σ} μ (Stelle des Hochpunkts) und σ (Abstand Hochpunkt–Wendestelle bzw. Höhe 0,4 : σ) bestimmen; Wirkung der Parameter deuten.",
              "coverage": "new",
              "levels": {
                "1": "Standardkurve: Symmetrieachse, Höhe des Hochpunkts, Aussagen über Wendestellen und Fläche",
                "2": "μ und σ aus dem Graphen (Wendepunkte als Punkte markiert, Hochpunkt nicht), μ = 12, σ = 2 u. a.",
                "3": "drei Kurven (gleiches σ bzw. gleiches μ) zu Parametern zuordnen, σ aus der Höhe, Wirkung von σ deuten"
              },
              "typeHint": "coord mit `graphs`, Zahlfelder, Mehrfachauswahl, Zuordnen",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "normv-ereignis-flaeche",
              "title": "Ereignisse als Flächen deuten, in Φ-Ausdrücken schreiben, mit Symmetrie umformen",
              "description": "P(X ≤ a), P(X ≥ b), P(a ≤ X ≤ b) als schraffierte Fläche erkennen und umgekehrt; P(X = a) = 0; Schreibweise mit Φ_{μ;σ}; aus einem gegebenen Wert mit Symmetrie und Komplement weitere Wahrscheinlichkeiten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Fläche links, rechts, zwischen → Ereignis; P(X < a) = P(X ≤ a)",
                "2": "Ereignis in Worten → Fläche; P(X = a) = 0; Text → Ereignis",
                "3": "Φ-Schreibweise ergänzen (1 − Φ(b), Φ(b) − Φ(a)); aus P(X ≤ 240) = 0,1056 die Werte P(X ≥ 260) und P(240 ≤ X ≤ 260) ableiten"
              },
              "typeHint": "coord mit `areas` und `graphs`, Auswahl, Formel-Baustein mit Lücken, Zahlfelder",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "normv-sigma-regeln",
              "title": "Exakte Sigma-Regeln der Normalverteilung",
              "description": "Mit der Tabelle (1σ ≈ 68,3 %, 2σ ≈ 95,4 %, 3σ ≈ 99,7 %) Wahrscheinlichkeiten für Intervalle μ ± z · σ und für die Randbereiche (halbe Restfläche) bestimmen; rückwärts: wie viele σ ist ein Intervall breit.",
              "coverage": "new",
              "levels": {
                "1": "μ = 40, σ = 4: P(36 ≤ X ≤ 44), P(32 ≤ X ≤ 48), P(28 ≤ X ≤ 52)",
                "2": "Randbereich P(X ≥ 44) = (100 % − 68,3 %) : 2; P(μ ≤ X ≤ μ + 2σ); Intervall [24; 56] bei σ = 8: wie viele σ",
                "3": "Teilbereiche addieren und subtrahieren (34,15 % + 47,7 %), P(X ≥ μ + 3σ) ≈ 0,15 %"
              },
              "typeHint": "Zahlfelder (Prozent), Auswahl, coord mit `areas`",
              "digital": "gut (hilfsmittelfrei, Tabelle als Hilfe)"
            },
            {
              "id": "normv-wahrscheinlichkeit-rechner",
              "title": "Wahrscheinlichkeiten mit dem eigenen Gerät bestimmen",
              "description": "Zu μ, σ und einem Ereignis (bis, ab, zwischen zwei Grenzen) P mit dem eigenen Gerät (Bedienung ohne Befehle) bestimmen; Randfälle über Gegenereignis oder Summe zweier Ränder; „wie viele von N“.",
              "coverage": "new",
              "levels": {
                "1": "Füllmenge Honigglas μ = 250 g, σ = 3 g: P(X ≤ 246) auf vier Stellen",
                "2": "P(X ≥ 256) und P(X < 244) im Vergleich (Symmetrie); P(246 ≤ X ≤ 255)",
                "3": "Saftkarton: Anteil zu leichter und zu schwerer Packungen (Summe zweier Ränder), Hochrechnung auf 2 000 Packungen"
              },
              "typeHint": "Zahlfeld (vierstellig oder Prozent mit Rundung) mit Toleranz, Auswahl (Ereignis)",
              "digital": "gut (TR)"
            },
            {
              "id": "normv-intervall-umkehr",
              "title": "Grenze, z-Faktor und ganzzahlige Intervallgrenzen zu gegebener Wahrscheinlichkeit",
              "description": "Umkehrfunktion des Geräts: zu P(X ≤ k) = q bzw. P(X ≥ k) = q die Grenze k; zum symmetrischen Intervall mit P = β die Randfläche (1 − β) : 2 ansetzen und k bestimmen; z = k : σ zu beliebigem β (75 %, 80 %, 85 %) bestimmen; für gezählte Größen auf ganze Zahlen runden („mindestens β“).",
              "coverage": "new",
              "levels": {
                "1": "einseitig: Akkulaufzeit μ = 11,5 h, σ = 1,2 h: P(X ≤ k) = 0,1, k auf eine Dezimale (Richtungshinweise)",
                "2": "symmetrisches Intervall mit β = 0,8: Randfläche 0,1, untere und obere Grenze",
                "3": "z zu β = 0,75 bzw. 0,85 (zwei Stellen); ganzzahlige Grenzen „mindestens 80 %“ und tatsächliche Wahrscheinlichkeit"
              },
              "typeHint": "Zahlfeld (Rundung), Auswahl (Ansatz: welche Fläche), Mehrschritt",
              "digital": "gut (TR)"
            },
            {
              "id": "normv-mu-sigma-bestimmen",
              "title": "Unbekannten Parameter μ oder σ bestimmen",
              "description": "Aus einer Vorgabe (z. B. höchstens 2 % unter einer Grenze) den Erwartungswert (bei bekanntem σ) bzw. die Standardabweichung (bei bekanntem μ) berechnen: Grenze standardisieren, z aus dem Gerät, Ergebnis auf eine Dezimale.",
              "coverage": "new",
              "levels": {
                "1": "μ gesucht: Zuckertüte, σ = 2,5 g, P(X < 495) = 0,02: z ≈ −2,05, μ ≈ 500,1",
                "2": "σ gesucht: μ = 280 min, P(X > 300) = 0,1: z ≈ 1,28, σ ≈ 15,6",
                "3": "Abfüllanlage „höchstens 1 % unterfüllt“, Wirkung auf Mittelwert und Kosten; zwei Bedingungen mit gegebenen z-Werten (zwei Gleichungen)"
              },
              "typeHint": "Mehrschritt (Zahlfeld z, Ansatz als Auswahl, Zahlfeld Parameter)",
              "digital": "gut (TR)"
            },
            {
              "id": "normv-naeherung-parameter",
              "title": "Von der Binomial- zur Normalverteilung: Parameter und Laplace-Bedingung",
              "description": "Aus n und p die Parameter μ = n · p und σ = √(n · p · (1 − p)) der Näherungskurve bestimmen; Säulendiagramme zeigen Glockenform; Laplace-Bedingung σ > 3 prüfen und beurteilen, ob die Näherung brauchbar ist.",
              "coverage": "new",
              "levels": {
                "1": "n = 100, p = 0,5; n = 400, p = 0,2; n = 900, p = 0,1: μ und σ (abbrechend)",
                "2": "n = 50, p = 0,3 (σ ≈ 3,24) und n = 20, p = 0,5 (σ ≈ 2,24): Näherung brauchbar?",
                "3": "kleinstes n für σ > 3 bei p = 0,08 (123; Nachbarwert-Hinweise); welche Säulendiagramme sehen symmetrisch aus"
              },
              "typeHint": "Zahlfelder (μ; σ), Auswahl, coord (Säulen als Rechtecke)",
              "digital": "gut (Stufe 1 hilfsmittelfrei)"
            },
            {
              "id": "normv-stetigkeitskorrektur",
              "title": "Stetigkeitskorrektur: Integrationsgrenzen angeben",
              "description": "Für ein Ereignis der Binomialverteilung (genau k, höchstens, mindestens, zwischen; auch < und >) die Grenzen der Näherung mit Normalverteilung mit ± 0,5 angeben; Begründung am Balken der Breite 1.",
              "coverage": "new",
              "levels": {
                "1": "P(X = 38) → 37,5 bis 38,5; P(35 ≤ X ≤ 41) → 34,5 bis 41,5",
                "2": "einseitig: P(X ≤ 20) → 20,5; P(X ≥ 55) → 54,5; P(X < 30) → 29,5 (Richtungshinweise)",
                "3": "P(18 < X ≤ 25); Fehlersuche (richtig/falsch gesetzte Grenzen); warum 0,5 und nicht 1"
              },
              "typeHint": "Formel-Baustein (Φ-Ausdruck, endliche Grenzen als Zahlfelder), Auswahl, coord (Balken)",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "normv-naeherung-rechnen",
              "title": "Binomialverteilung durch die Normalverteilung nähern, mit dem exakten Wert vergleichen, Güte beurteilen",
              "description": "Bei erfüllter Laplace-Bedingung P(a ≤ X ≤ b) mit Stetigkeitskorrektur über Φ_{μ;σ}(b + 0,5) − Φ_{μ;σ}(a − 0,5) berechnen, mit dem exakten Wert vergleichen, relative Abweichung in Prozent angeben und die Güte beurteilen (σ > 3, Schiefe bei p nahe 0, ohne Korrektur schlechter).",
              "coverage": "new",
              "levels": {
                "1": "n = 160, p = 0,45: nur Näherungswert mit gegebenen μ, σ und Grenzen",
                "2": "n = 140, p = 0,25, P(30 ≤ X ≤ 40): volle Kette (μ, σ, Bedingung, Näherung, exakt, Differenz)",
                "3": "Sachkontext (nicht angetretene Plätze, n = 180, p = 0,08, mindestens 18); relative Abweichung; Güte-Vergleich; ohne Stetigkeitskorrektur"
              },
              "typeHint": "Mehrschritt (μ, σ, Grenzen, Näherung, exakt, Abweichung), Zahlfelder (vierstellig), Auswahl",
              "digital": "gut (TR)"
            },
            {
              "id": "normv-glockenfunktion-analysis",
              "title": "Extrem- und Wendestellen der Glockenfunktion nachweisen",
              "description": "Für φ_{μ;σ} mit konkreten Zahlen die erste und zweite Ableitung bilden (Kettenregel, Produktregel) und zeigen: Hochpunkt bei x = μ, Wendestellen bei x = μ ± σ.",
              "coverage": "new",
              "levels": {
                "1": "g(x) = e^(−x²/2): Ableitungen aus Auswahl, Stellen 0 und ±1",
                "2": "f(x) = e^(−(x − 3)²/8): f′, f″ als Term, Hochpunkt 3, Wendestellen 1 und 5, σ = 2",
                "3": "f(x) = k · e^(−(x − 5)²/18): allgemein mit Konstante, Wendestellen 5 ± 3"
              },
              "typeHint": "Auswahl, Term-Feld mit `exp`, Zahlfelder",
              "digital": "mittel (hilfsmittelfrei)"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-10-2-modellieren-mit-der-normalverteilung",
          "number": "10.2",
          "title": "Modellieren mit der Normalverteilung",
          "blocks": [
            {
              "id": "normmod-glockenform-erkennen",
              "title": "Passt eine Normalverteilung? Häufigkeitsverteilungen beurteilen",
              "description": "Aus Histogrammen und Beschreibungen entscheiden, ob eine Normalverteilung als Modell geeignet ist (annähernd eingipflig, symmetrisch, keine harte Grenze), und begründen.",
              "coverage": "new",
              "levels": {
                "1": "drei Histogramme (glockenförmig, schief, zweigipflig): welches ist annähernd normalverteilt, mit Begründung",
                "2": "Situationen (Körpergröße, Pannen pro Tag, Wartezeit, Füllmenge): passt oder passt nicht, mit Grund",
                "3": "Dauer mit kleinem Mittelwert: x̄ − 2s < 0, Folgen für das Modell; Aussage „alle Messdaten sind normalverteilt“"
              },
              "typeHint": "Auswahl (Histogramm als coord-Rechtecke), SEL-Zeilen (Situation), Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "normmod-histogramm-dichte",
              "title": "Histogramm, Dichte und Glockenkurve vergleichen",
              "description": "Im Histogramm mit Häufigkeitsdichte und eingezeichneter Glockenkurve ablesen: Flächeninhalt = relative Häufigkeit, Gesamtfläche = 1; Ursache einer schlecht passenden Kurve nennen.",
              "coverage": "new",
              "levels": {
                "1": "Klassenbreite 1: relative Häufigkeit aus der Säulenhöhe; Summe aller Flächen",
                "2": "Klassenbreite 2: Höhe 0,12 bedeutet Anteil 0,24; zwei Klassen zusammen",
                "3": "ungleiche Klassenbreiten: warum Dichte; Kurve passt nicht (μ verschoben, σ zu klein, Daten schief)"
              },
              "typeHint": "coord (Rechtecke + `graphs`), Zahlfelder, Auswahl",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "normmod-parameter",
              "title": "Mittelwert und Standardabweichung als Schätzwerte für μ und σ",
              "description": "Aus Urliste, Häufigkeitstabelle bzw. klassierten Daten x̄ und s (Division durch n) bestimmen und als Parameter μ und σ der Modellierung angeben; Rundung vorgegeben.",
              "coverage": "new",
              "levels": {
                "1": "Urliste mit 8 Messwerten: x̄ und s auf zwei Stellen; welche Größe schätzt σ",
                "2": "Häufigkeitstabelle (Wert | Anzahl): x̄ und s",
                "3": "klassierte Daten: Klassenmitten, x̄ und s; ungleiche Klassenbreiten (Dichte → relative Häufigkeit)"
              },
              "typeHint": "Zahlfelder (x̄, s) mit Toleranz, Tabelle (≤ 5 Spalten), Auswahl",
              "digital": "gut (TR)"
            },
            {
              "id": "normmod-wahrscheinlichkeit-modell",
              "title": "Wahrscheinlichkeiten im Modell berechnen und mit den Daten vergleichen",
              "description": "Im Modell μ = x̄, σ = s Wahrscheinlichkeiten bestimmen, mit der relativen Häufigkeit der Daten vergleichen, hochrechnen („wie viele von N“).",
              "coverage": "new",
              "levels": {
                "1": "Reaktionszeit μ = 252 ms, σ = 31 ms: Anteil unter 230 ms in ganzen Prozent",
                "2": "x̄ und s aus kurzer Liste, P über 300 ms im Modell, relative Häufigkeit der Liste daneben",
                "3": "klassierte Geschwindigkeiten: P(X > 55), „etwa jeder Dritte“, Hochrechnung auf 2 000 Fahrzeuge"
              },
              "typeHint": "Mehrschritt, Zahlfeld (vierstellig oder Prozent), Auswahl (Deutung)",
              "digital": "gut (TR)"
            },
            {
              "id": "normmod-sigma-anteil-guete",
              "title": "Güte der Modellierung: Anteil in [x̄ − s; x̄ + s]",
              "description": "Aus den Daten den Anteil innerhalb einer (zwei) Standardabweichung(en) vom Mittelwert bestimmen, mit 68,3 % (95,4 %) vergleichen, Güte der Modellierung beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "Liste mit 20 Werten, x̄ und s gegeben: Grenzen, Anzahl der Werte im Intervall",
                "2": "Anteil in Prozent und Vergleich mit 68,3 %; [x̄ − 2s; x̄ + 2s] mit 95,4 %",
                "3": "zwei Listen (glockenförmig, schief): Anteile, x̄ − 2s negativ, Beurteilung der Modelle"
              },
              "typeHint": "Zahlfelder (Anzahl, Prozent), Auswahl (Beurteilung)",
              "digital": "gut (TR)"
            },
            {
              "id": "normmod-sachkontext-pruefen",
              "title": "Aussagen mit der Normalverteilung überprüfen",
              "description": "Zeitungs- und Alltagsaussagen („gut zwei Drittel liegen zwischen …“, „nur 2 % darüber“) mit Sigma-Regeln oder Gerät gegen ein Modell (μ, σ) prüfen; Modellannahmen benennen.",
              "coverage": "new",
              "levels": {
                "1": "Ruhepuls μ = 68, σ = 9: Anteil im Intervall [59; 77] (68,3 %), „gut zwei Drittel“ stimmt",
                "2": "Anteil über 86 (2,3 %) und über 77 (15,9 %): welche Aussagen stimmen",
                "3": "Wartezeit μ = 3 min, σ = 2,5 min: P(X < 0) = 11,5 %, Modell ungeeignet; wann plausibel für Dauern"
              },
              "typeHint": "Auswahl (stimmt/stimmt nicht), Zahlfelder (Anteile), Mehrfachauswahl",
              "digital": "gut (Stufe 1 hilfsmittelfrei)"
            },
            {
              "id": "normmod-simulation",
              "title": "Normalverteilte Daten simulieren und modellieren",
              "description": "Mit dem eigenen Gerät Augensummen mehrerer Würfel oder Mittelwerte vieler Münzwürfe simulieren, x̄ und s bestimmen und modellieren; Ergebnis liegt in einem Toleranzband; Wirkung des Stichprobenumfangs auf die Streuung der Mittelwerte deuten.",
              "coverage": "new",
              "levels": {
                "1": "Summe von 6 Würfeln, 120-mal: x̄ liegt um 21 (Band)",
                "2": "s und Anteil der Summen zwischen 17 und 25 aus der Simulation (Band); Normalverteilung mit Stetigkeitskorrektur zum Vergleich",
                "3": "Anteil Kopf bei 20, 80, 180 Würfen: s sinkt wie 1/√n; vierfache Wurfzahl halbiert s"
              },
              "typeHint": "Zahlfeld mit Toleranz (`accept`), Auswahl, Mehrschritt",
              "digital": "gut (TR/Tabellenkalkulation, Ergebnis mit Band)"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-10-3-prognoseintervalle-fuer-relative-haeufigkeiten",
          "number": "10.3",
          "title": "Prognoseintervalle für relative Häufigkeiten",
          "blocks": [
            {
              "id": "prognrel-herleitung",
              "title": "Vom absoluten zum relativen Prognoseintervall",
              "description": "Aus dem Prognoseintervall der Trefferzahl durch Division durch n das Intervall für die relative Häufigkeit herleiten; √(n · p · (1 − p)) : n = √(p · (1 − p) : n); die Formel als Mittelpunkt p und Radius r lesen.",
              "coverage": "new",
              "levels": {
                "1": "n = 100, p = 0,5, z = 2: [40; 60] → relativ [0,4; 0,6] durch Division",
                "2": "n = 400, p = 0,5: σ = 10, r absolut 20 → relativ 0,05; Formel r = z · √(p(1 − p)) : √n mit Zahlen ergänzen",
                "3": "Termumformung in Schritten ordnen; Fehlerzeile suchen (Division nur des Mittelpunkts, n statt √n)"
              },
              "typeHint": "Formel-Baustein mit Lücken, Zahlfelder, Sortieren, Auswahl",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "prognrel-intervall-berechnen",
              "title": "Prognoseintervall für relative Häufigkeiten berechnen",
              "description": "Für p, n und β das Intervall I_β = [p − z · √(p(1 − p) : n); p + z · √(p(1 − p) : n)] bestimmen (z aus der Tabelle), Grenzen auf drei Dezimalen; auf Laplace-Bedingung σ > 3 achten.",
              "coverage": "new",
              "levels": {
                "1": "p = 0,5, n = 100, 25, 400 ohne Rechner: Radius und Intervall (z = 1, 2, 3)",
                "2": "p = 0,25, n = 200, 95,4 %: Prüfung σ > 3, z, Radius, Intervall",
                "3": "Retourenquote p = 0,12, n = 500, 90 % und 99 % im Vergleich; Intervall in absoluten Zahlen"
              },
              "typeHint": "Zahlfelder (Radius, von … bis …) mit Toleranz, Auswahl (z)",
              "digital": "gut (Stufe 1 hilfsmittelfrei)"
            },
            {
              "id": "prognrel-n-gesetz",
              "title": "Das 1/√n-Gesetz verstehen",
              "description": "Wirkung von n und β auf die Länge des Prognoseintervalls: n vervierfachen halbiert r, verneunfachen drittelt ihn, größeres β vergrößert r; Aussagen zur Länge als wahr/falsch beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "n = 100 → 400: Radius 0,1 → 0,05; 900",
                "2": "n vervierfacht und β von 95,4 % auf 99,7 %: Faktor 3 : 4; Verdoppeln von n: 1 : √2",
                "3": "Aussagen (je größer β, desto größer das Intervall; Gesetz ist Näherung); wie viel mehr Versuche für halbe Breite (Faktor 4)"
              },
              "typeHint": "Zahlfelder (Faktor, Radius), Auswahl, Zuordnen, Mehrfachauswahl",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "prognrel-n-bestimmen",
              "title": "Stichprobenumfang für gewünschte Genauigkeit bestimmen",
              "description": "Zu vorgegebenem Radius r und β den Umfang n aus z · √(p(1 − p)) : √n ≤ r berechnen (quadrieren, aufrunden); „reichen 2 000?“ prüfen; Berechnung exakt.",
              "coverage": "new",
              "levels": {
                "1": "p = 0,5, z = 2, r = 0,05: √n ≥ 20 → n ≥ 400",
                "2": "p = 0,4, z = 1,64, r = 0,03: n ≥ 717,2 → 718 (Nachbarwert-Hinweis)",
                "3": "Umfrage (p = 0,35, r = 0,02): reichen 2 000?; schlechtester Fall p = 0,5 (2 401); halbe Breite → vierfaches n"
              },
              "typeHint": "Mehrschritt (Ungleichung, √n, n), Zahlfeld (aufgerundet), Auswahl",
              "digital": "gut (Stufe 1 hilfsmittelfrei)"
            },
            {
              "id": "prognrel-vertraeglichkeit",
              "title": "Verträglichkeit einer Wahrscheinlichkeitsangabe mit einer relativen Häufigkeit",
              "description": "Prüfen, ob die beobachtete relative Häufigkeit h im β-Prognoseintervall der angenommenen Wahrscheinlichkeit p liegt; Zweifelsgrade (kein Anlass, Zweifel, starker Zweifel) aus dem Abstand in σ_rel.",
              "coverage": "new",
              "levels": {
                "1": "p = 0,5, n = 100, Intervall [0,4; 0,6] gegeben, h = 0,56: verträglich",
                "2": "Ausschussquote p = 0,04, n = 500, h = 0,062: Intervall, h außerhalb, Zweifelsgrad",
                "3": "p = 0,25, n = 200: Abstand d = |h − p| : σ_rel, drei h-Werte → drei Zweifelsgrade; „außerhalb des 68,3 %-Intervalls: noch kein Anlass“"
              },
              "typeHint": "Mehrschritt (Intervall, h im Intervall?), Zahlfelder, Auswahl, Zuordnen",
              "digital": "gut (Stufe 1 hilfsmittelfrei)"
            },
            {
              "id": "prognrel-deuten",
              "title": "Bedeutung des Prognoseintervalls im Sachzusammenhang deuten",
              "description": "Die richtige Deutung wählen (bei vielen Stichproben liegt h in etwa β der Fälle im Intervall); Fehlvorstellungen erkennen; Gesetz der großen Zahlen: relative Häufigkeit schwankt, Streuung nimmt ab.",
              "coverage": "new",
              "levels": {
                "1": "Münzwürfe, 95,4 %-Intervall [0,4; 0,6]: Was bedeutet das (Auswahl)",
                "2": "Aussagen ordnen („bei 5 % der Serien außerhalb“, „nächste Serie sicher drin“); h driftet bei langen Serien?",
                "3": "Korrektur „mit 95,4 % verlässt der Graph den Trichter nie“ (gilt für festes n); Gespräch: wer hat recht"
              },
              "typeHint": "Auswahl mit Begründungskärtchen, Zuordnen (richtig/falsch), Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "prognrel-wurzeltrichter",
              "title": "Wurzeltrichter lesen",
              "description": "Aus den Randkurven f_±(n) = p ± z · √(p(1 − p)) : √n das Prognoseintervall für gegebenes n ablesen; Randkurven den Termen zuordnen; ablesen, ab welchem n der Radius unter einen Wert fällt.",
              "coverage": "new",
              "levels": {
                "1": "Trichter p = 0,5, z = 1: Intervall bei n = 100 und n = 400 ablesen",
                "2": "Kurven den Termen zuordnen; ab wann ist r ≤ 0,05",
                "3": "p = 0,25, z = 2: Intervall ablesen; Wirkung von z; Faktor der Verengung bei vierfachem n"
              },
              "typeHint": "coord mit `graphs` (zwei Randkurven, Mittellinie), Zahlfelder, Zuordnen, Auswahl",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "prognrel-simulation",
              "title": "Prognoseintervall durch Simulation prüfen",
              "description": "Mit dem eigenen Gerät eine Bernoulli-Kette (n = 100, p = 0,25) vielfach wiederholen, den Anteil der relativen Häufigkeiten im 95,4 %-Prognoseintervall bestimmen und mit β vergleichen; Ergebnis liegt in einem Toleranzband.",
              "coverage": "new",
              "levels": {
                "1": "Intervall berechnen; Anteil bei 200 Wiederholungen (Band 0,89 … 1)",
                "2": "n = 50, p = 0,4, 68,3 %: Intervall, Trefferzahlen 17 … 23, Anteil (Band)",
                "3": "Abweichung Simulation ↔ β erklären (Zufall, Näherung, Ganzzahligkeit); mehr Wiederholungen: Band enger"
              },
              "typeHint": "Zahlfeld mit Toleranz (`accept`), Auswahl, Mehrschritt",
              "digital": "gut (TR/Tabellenkalkulation)"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-10-4-konfidenzintervalle",
          "number": "10.4",
          "title": "Konfidenzintervalle",
          "blocks": [
            {
              "id": "konfint-idee",
              "title": "Schluss von der Stichprobe auf die Gesamtheit: Prognose- und Konfidenzintervall unterscheiden",
              "description": "Prognoseintervall (p bekannt, h gesucht) und Konfidenzintervall (h bekannt, p gesucht) unterscheiden; Punkt- und Intervallschätzung; Gemeinsamkeiten und Unterschiede (Mittelpunkt, feste ↔ zufällige Grenzen).",
              "coverage": "new",
              "levels": {
                "1": "Münze mit bekanntem p ↔ Umfrage mit Ergebnis: Prognose- oder Konfidenzintervall",
                "2": "Qualitätskontrolle: bekannte ↔ unbekannte Ausschussquote; Punkt- oder Intervallschätzung",
                "3": "fest oder zufällig (p, h, Grenzen); „p liegt mit Wahrscheinlichkeit β im Intervall“ als ungenau; Aussagen zu Prognose/Konfidenz/beides"
              },
              "typeHint": "Zuordnen (Situation → Prognose/Konfidenz), Auswahl, Mehrfachauswahl",
              "digital": "gut"
            },
            {
              "id": "konfint-vertraeglichkeit-pruefen",
              "title": "Welche Wahrscheinlichkeiten sind mit der Stichprobe verträglich?",
              "description": "Zu einer Stichprobe (n, h) für mehrere p prüfen, ob h im Prognoseintervall von p liegt; daraus die Grenzen des Konfidenzintervalls eingrenzen („Konfidenzintervall = alle verträglichen p“); Wirkung des Niveaus.",
              "coverage": "new",
              "levels": {
                "1": "h = 0,5, n = 100, 95,4 %: p = 0,55, 0,6, 0,65: verträglich (Intervall mit Gerüst)",
                "2": "132 von 300 nutzen Leihräder: p-Liste 0,36 … 0,52, welche gehören zum Konfidenzintervall, untere Grenze eingrenzen",
                "3": "228 von 1 000, behauptet p = 0,25, Niveaus 68,3 %, 95 %, 99 %: Entscheidung hängt vom Niveau ab"
              },
              "typeHint": "Tabelle (p | verträglich?, Zeilen gemischt), SEL, Mehrfachauswahl, Zahlfelder",
              "digital": "gut (Stufe 1 hilfsmittelfrei)"
            },
            {
              "id": "konfint-grafisch",
              "title": "Konfidenz- und Prognoseintervall grafisch ablesen",
              "description": "Im Diagramm der Randkurven f_±(p) = p ± z · √(p(1 − p) : n) („Ellipse“) zu gegebenem p das Prognoseintervall (senkrechter Schnitt) und zu gegebenem h das Konfidenzintervall (waagerechter Schnitt) ablesen; Veränderung bei anderem β erklären.",
              "coverage": "new",
              "levels": {
                "1": "n = 20, z = 2: Prognoseintervall zu p = 0,4 (senkrechter Schnitt)",
                "2": "Konfidenzintervall zu h = 0,4 (waagerechter Schnitt); welche Kurve liefert die untere Grenze",
                "3": "höheres β (z = 3): Intervall, Länge, Kurven den Gleichungen zuordnen"
              },
              "typeHint": "coord mit `graphs` (zwei Kurven + Diagonale), `hlines`/`vlines`, Zahlfelder (Toleranz), Auswahl",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "konfint-gleichungen-aufstellen",
              "title": "Gleichungen für die Konfidenzgrenzen aufstellen",
              "description": "Aus h, n und z die beiden Gleichungen aufstellen, deren Lösungen die Grenzen des Konfidenzintervalls sind (p + z · … = h für die untere Grenze, p − z · … = h für die obere); die Vorzeichen verstehen.",
              "coverage": "new",
              "levels": {
                "1": "n = 250, h = 0,38, z = 1,96: beide Gleichungen mit Lücken",
                "2": "Welche Gleichung liefert die untere Grenze (Begründung über das Prognoseintervall)?",
                "3": "Fehlersuche: h statt p unter der Wurzel, vertauschte Vorzeichen, Wurzel fehlt; Fehlerart zuordnen"
              },
              "typeHint": "Formel-Baustein mit Lücken (Vorzeichen, z, n, h), Zuordnen, Auswahl",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "konfint-grenzen-berechnen",
              "title": "Konfidenzintervall berechnen",
              "description": "Die beiden Gleichungen mit dem eigenen Gerät (Gleichungslöser; Bedienung ohne Befehle) lösen und das Intervall mit drei Dezimalen angeben; z aus β wählen.",
              "coverage": "new",
              "levels": {
                "1": "n = 420, h = 0,27, 95 %: untere Grenze mit Gerüst, obere Grenze",
                "2": "h = 0,2, n = 90, 95,4 %: z, beide Grenzen (Näherungsformel weicht deutlich ab)",
                "3": "Wahlumfrage n = 260, h = 0,62: Grenzen und Aussage; Symmetrieprobe h = 0,12 und h = 0,88"
              },
              "typeHint": "Mehrschritt (z, untere, obere Grenze), Zahlfelder mit Toleranz",
              "digital": "gut (TR)"
            },
            {
              "id": "konfint-naeherungsformel",
              "title": "Näherungsformel h ± z · √(h(1 − h) : n)",
              "description": "Das Konfidenzintervall näherungsweise mit der Formel berechnen (ohne Gleichung) und mit dem exakten Intervall vergleichen; erklären, warum es nur eine Näherung ist (h statt p unter der Wurzel) und wann sie gut ist.",
              "coverage": "new",
              "levels": {
                "1": "h = 0,5, n = 100, z = 2: r = 0,1 und [0,4; 0,6] ohne Rechner",
                "2": "h = 0,15, n = 200, 95 %: Näherung [0,101; 0,199] gegen exakt, Differenz der Grenzen",
                "3": "wann ungenau: n = 80, h = 0,1125; kleines n und h nahe 0 oder 1; Auswahl guter Paare (n; h)"
              },
              "typeHint": "Zahlfelder (Radius, Grenzen, Differenz zum exakten Wert), Auswahl",
              "digital": "gut (Stufe 1 hilfsmittelfrei)"
            },
            {
              "id": "konfint-sachkontext-umfrage",
              "title": "Konfidenzintervall im Sachkontext interpretieren",
              "description": "Aus Umfrage- oder Prüfdaten (x von n) das Konfidenzintervall bestimmen und Aussagen dazu bewerten (Gesamtheit, Plausibilität eines Werts, Hochrechnung); Zahlen im Sachzusammenhang.",
              "coverage": "new",
              "levels": {
                "1": "Bürgerentscheid 57 von 150: 95,4 %- und 99,7 %-Intervall mit Gerüst",
                "2": "Qualitätsprüfung 17 von 300 Leuchtdioden: Intervall, ist 3 % plausibel, Hochrechnung auf 10 000",
                "3": "Wahlumfrage: Mehrheit (> 50 %) folgt / folgt nicht (548 von 1 000, 408 von 800); welche Aussagen folgen"
              },
              "typeHint": "Mehrschritt (h, Intervall, Entscheidung), Zahlfelder, Auswahl (Aussagen)",
              "digital": "gut (TR)"
            },
            {
              "id": "konfint-laenge-umfang",
              "title": "Länge des Konfidenzintervalls: Einfluss von n, h und β",
              "description": "Die Länge des Konfidenzintervalls für wachsendes n (30, 300, 3 000), verschiedene h (0,5; 0,3; 0,1) und Niveaus β vergleichen; Erkenntnis formulieren (je größer n, desto kürzer; am längsten bei h = 0,5; größeres β → länger).",
              "coverage": "new",
              "levels": {
                "1": "h = 0,5, n = 100, 400, 1 600 (z = 2): Längen 0,2 | 0,1 | 0,05; Faktor",
                "2": "h = 1/3, n = 30, 300, 3 000 (z = 1,96): Näherungslängen; Faktor √10 zwischen den Zeilen",
                "3": "h = 0,5, 0,3, 0,1 bei n = 100: Längen vergleichen; Aussagen („zehnfacher Umfang → etwa ein Drittel“, n = 3 unbrauchbar)"
              },
              "typeHint": "Tabelle (≤ 5 Spalten) mit Zahlfeldern (Länge), Zuordnen, Auswahl",
              "digital": "gut (TR bzw. hilfsmittelfrei)"
            },
            {
              "id": "konfint-fehlersuche",
              "title": "Fehlersuche bei Prognose- und Konfidenzintervall",
              "description": "Zwei Rechnungen zur selben Frage vergleichen und den Fehler finden (h statt p unter der Wurzel beim Prognoseintervall, p statt h bei der Näherung, n statt √n, falsches z); begründen, welche Rechnung zur Definition passt.",
              "coverage": "new",
              "levels": {
                "1": "Rechnung mit z = 1,96 statt 2 bei 95,4 %: Fehlerzeile, richtiger Radius",
                "2": "zwei Schülerrechnungen zum Prognoseintervall (p = 0,25, n = 200): h statt p unter der Wurzel; welche passt zur Definition",
                "3": "Ist p = 0,81 mit h = 0,8 (n = 10 000) verträglich: beide Wege, Fehler in einer dritten Rechnung"
              },
              "typeHint": "Auswahl (Fehlerzeile), Zahlfeld (richtiger Wert), Zuordnen (Fehlerart)",
              "digital": "gut (TR)"
            },
            {
              "id": "konfint-ueberdeckung",
              "title": "Überdeckungsrate: Bedeutung der Sicherheitswahrscheinlichkeit",
              "description": "Eine Grafik vieler Konfidenzintervalle zu bekanntem wahren p ansehen und zählen, wie viele p überdecken; die Sicherheitswahrscheinlichkeit als relative Häufigkeit deuten; Intervallgrenzen als zufällige Größen erläutern.",
              "coverage": "new",
              "levels": {
                "1": "20 Intervalle, p = 0,45: wie viele überdecken p; Anteil",
                "2": "100 Intervalle, 93 überdecken: passt es zu β = 95 %; erwartete Anzahl bei 68,3 %",
                "3": "Deutungen („bei 95 % der Stichproben überdeckt das Intervall p“); erwartete Anzahl bei 90 % von 50"
              },
              "typeHint": "coord mit `lines` (Intervalle waagerecht, eine Farbe) und `vlines` (p), Zahlfelder (Anzahl, Anteil), Auswahl (Deutung)",
              "digital": "gut"
            },
            {
              "id": "konfint-simulation",
              "title": "Überdeckungsrate durch Simulation bestimmen",
              "description": "Mit dem eigenen Gerät eine Bernoulli-Kette (n = 100, p = 0,6) vielfach simulieren, jeweils das 95,4 %-Konfidenzintervall bestimmen und den Anteil der überdeckenden Intervalle ermitteln; Ergebnis liegt in einem Toleranzband.",
              "coverage": "new",
              "levels": {
                "1": "Ablauf der Simulation ordnen (Kärtchen), erwarteter Anteil ≈ 0,95",
                "2": "1 000 Wiederholungen: Anteil im Band 0,92 … 0,985",
                "3": "warum die Rate bei kleinem n oder p nahe 0 kleiner als β ausfällt; Streuung des Anteils bei 10 und 1 000 Wiederholungen"
              },
              "typeHint": "Zahlfeld mit Toleranz (`accept`), Auswahl, Sortieren",
              "digital": "gut (TR/Tabellenkalkulation, Ergebnis mit Band)"
            }
          ],
          "level": "eA"
        },
        {
          "id": "k12-streifzug-exponentialverteilung-fakultativ",
          "number": "",
          "title": "Streifzug: Exponentialverteilung – fakultativ",
          "blocks": [
            {
              "id": "expvert-modell-dichte",
              "title": "Wann ist eine Zufallsgröße exponentialverteilt? Dichte, Normierung und λ",
              "description": "Histogramm und Situation (Wartezeit, Lebensdauer) der Exponentialverteilung zuordnen (abfallend, nicht symmetrisch); aus ∫ von 0 bis ∞ von c · e^(−λx) dx = 1 den Faktor c = λ herleiten; λ aus μ = 1 : λ bestimmen; Dichte aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "Welches Histogramm passt zur Dauer von Telefongesprächen (abfallend); μ = 4 Jahre → λ = 0,25",
                "2": "∫ von 0 bis ∞ von c · e^(−0,5x) dx = 1: c = 0,5, Dichte 0,5 · e^(−0,5x)",
                "3": "allgemeines λ: c = λ zeigen (Schritte ordnen); welche Funktion ist eine Dichte; μ = 1,5 Jahre → λ = 2/3"
              },
              "typeHint": "Auswahl (Histogramm), Formel-Baustein mit Lücken, Zahlfeld, Term-Feld mit `exp`",
              "digital": "gut (hilfsmittelfrei)"
            },
            {
              "id": "expvert-wahrscheinlichkeit",
              "title": "Wahrscheinlichkeiten der Exponentialverteilung berechnen",
              "description": "P(a ≤ X ≤ b) = [−e^(−λx)] von a bis b bzw. P(X ≤ b) = 1 − e^(−λb), P(X > b) = e^(−λb) mit dem eigenen Gerät berechnen; Fläche unter der abfallenden Kurve am Graphen deuten.",
              "coverage": "new",
              "levels": {
                "1": "λ = 0,2, P(X ≤ 7,5) mit Ansatz (1 − e^(−1,5))",
                "2": "P(3 ≤ X ≤ 5) und P(X > 10)",
                "3": "Gerät fällt mit q = 0,15 innerhalb eines Jahres aus: λ, P(länger als 3 Jahre), Anteil von 100 Geräten"
              },
              "typeHint": "Zahlfeld (vier Stellen) mit Toleranz, Auswahl (Ansatz), coord mit `areas` und `graphs` (exp)",
              "digital": "gut (TR)"
            },
            {
              "id": "expvert-halbwertszeit",
              "title": "Halbwertszeit bestimmen",
              "description": "Die Zeit t mit P(X ≤ t) = 0,5 aus 1 − e^(−λt) = 0,5 durch Logarithmieren lösen (t = ln(2) : λ); λ aus „P(0 ≤ X ≤ 1) = q“ bestimmen (λ = −ln(1 − q)); Median ≠ Erwartungswert.",
              "coverage": "new",
              "levels": {
                "1": "λ = 0,2: Umformung 0,5 = e^(−0,2t) mit Gerüst; t ≈ 3,5 Jahre",
                "2": "λ = 0,05: t ≈ 13,9; λ aus P(0 ≤ X ≤ 1) = 0,05 (0,0513), μ ≈ 19,5",
                "3": "Vergleich μ = 5 und t = 3,5 (Faktor 0,69); Zeit, nach der 90 % ausgefallen sind (11,5)"
              },
              "typeHint": "Mehrschritt (Gleichung umformen, Zahlfeld t), Term-Feld (e-Gleichung), Auswahl (Deutung)",
              "digital": "gut (TR)"
            }
          ],
          "optional": true,
          "level": "eA"
        },
        {
          "id": "k12-10-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-sigma-rueckwaerts",
              "title": "Sigma-Regeln vorwärts und rückwärts",
              "description": "Bereiche um μ für 68,3 %, 95,4 % und 99,7 % bestimmen, rückwärts aus den Grenzen die Zahl der σ, σ und μ ermitteln, und angeben, wie groß σ höchstens sein darf.",
              "coverage": "new",
              "levels": {
                "1": "Bereich und Randanteil bei bekannten μ und σ",
                "2": "Zahl der σ aus den Grenzen, Anteil, größtes erlaubtes σ",
                "3": "μ und σ aus Bereich und Anteil, dann der 99,7-%-Bereich"
              },
              "typeHint": "Zahlfelder, Zahlfeld mit Bedingung (`accept`)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-stichprobe-reicht",
              "title": "Wie viele reichen?",
              "description": "Halbe Breite eines 95-%-Konfidenzintervalls aus n berechnen und die nötige Stichprobengröße für eine gewünschte Breite bestimmen, mit und ohne Vorwissen über den Anteil. Warum rechnet man mit 0,5?",
              "coverage": "new",
              "levels": {
                "1": "halbe Breite für gegebenes n, Wirkung einer vervierfachten Stichprobe",
                "2": "n für halbe Breite 1 bis 5 Prozentpunkte bei h = 0,5, Begründung",
                "3": "erst ohne, dann mit Vorwissen über den Anteil, Begründung"
              },
              "typeHint": "Zahlfelder (Rundung), Zahlfeld (aufrunden), Auswahl",
              "digital": "gut (Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-konfidenz-aussage",
              "title": "Was sagt ein Konfidenzintervall?",
              "description": "Das Intervall berechnen (Stufe 1 mit der Näherungsformel, ab Stufe 2 exakt mit dem Gleichungslöser) und aus mehreren Aussagen die richtige Lesart wählen: Das Verfahren trifft auf lange Sicht in etwa 95 % der Stichproben den wahren Anteil. Dazu Wirkung von n und vom Niveau auf die Breite.",
              "coverage": "new",
              "levels": {
                "1": "Intervall berechnen, Lesart wählen",
                "2": "dazu: wie viele von vielen Intervallen enthalten p",
                "3": "dazu Faktor der Breite bei vervierfachter Stichprobe, 99 % statt 95 %"
              },
              "typeHint": "Zahlfelder (Rundung), Zahlfeld, Auswahl",
              "digital": "gut (Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "knobel-normal-oder-expo",
              "title": "Normal, exponentiell oder keins von beiden?",
              "description": "Messreihen der passenden Verteilung zuordnen (Glocke, abfallend, diskret oder gemischt). Dazu die Gedächtnislosigkeit der Exponentialverteilung und die Zeit, nach der der Anruf mit 50 % gekommen ist.",
              "coverage": "new",
              "levels": {
                "1": "fünf Messreihen: normal, exponentiell oder keins von beiden",
                "2": "fünf Messreihen, dazu bedingte Wartezeit und Begründung",
                "3": "mehr Messreihen ohne passende Verteilung, dazu die Zeit bis 50 %"
              },
              "typeHint": "Tabelle mit Auswahl-Lücken, Zahlfelder (Rundung), Auswahl",
              "digital": "gut (ab Stufe 2 Taschenrechner)",
              "entwurf": true
            },
            {
              "id": "spiel-glocken-passer",
              "title": "Spiel: Glockenkurven-Passer",
              "description": "Messdaten liegen als Histogramm vor. Stelle μ und σ einer Glocke so ein, dass sie passt. Manche Daten sind gar nicht normalverteilt: Dann passt keine Glocke.",
              "coverage": "new",
              "levels": {
                "1": "Passungsbalken und Glocke live",
                "2": "ohne Live-Anzeige, μ und σ aus dem Histogramm ablesen, Glocke erst beim Prüfen",
                "3": "auch schiefe, zweigipflige und gleichmäßige Daten: „Keine Glocke passt“ sagen und den Grund nennen"
              },
              "typeHint": "Spiel (Histogramm mit Glocke, μ und σ mit Plus- und Minus-Knöpfen, Passungsbalken), allein am Tablet",
              "digital": "gut (gewertet wird die Überdeckung von Säulen und Glocke)",
              "entwurf": true
            },
            {
              "id": "spiel-konfidenz-faenger",
              "title": "Spiel: Konfidenz-Fänger",
              "description": "Eine Umfrage soll einen unbekannten Anteil schätzen. Wähle Niveau und Stichprobe, lass 50 Umfragen laufen und sieh, welche Intervalle den wahren Anteil verfehlen. Dann gib den billigsten passenden Plan ab.",
              "coverage": "new",
              "levels": {
                "1": "Niveau 95 % fest, nur n wählen, ungünstigster Fall p = 0,5",
                "2": "Niveau mitwählen, mehr Sicherheit kostet mehr Befragte",
                "3": "Anteil grob bekannt, damit weniger Befragte genügen"
              },
              "typeHint": "Spiel (Niveau und Stichprobenumfang wählen, 50 Intervalle als Balken über der Anteilsachse), allein am Tablet",
              "digital": "gut (gewertet wird die Rechnung, die Simulation ist Anschauung)",
              "entwurf": true
            }
          ],
          "optional": true,
          "knobeln": true
        }
      ],
      "level": "eA"
    }
  ]
};
