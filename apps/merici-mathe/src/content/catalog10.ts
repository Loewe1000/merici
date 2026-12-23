// AUTOMATISCH ERZEUGT aus docs/KATALOG-KLASSE-10.md – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.
// Nur Struktur, Titel und eigene Kurzbeschreibungen.
import type { Book } from "./types";

export const klasse10: Book = {
  "id": "klasse-10",
  "title": "Mathematik Klasse 10",
  "grade": 10,
  "chapters": [
    {
      "id": "k10-kapitel-1",
      "number": "1",
      "title": "Vierfeldertafeln",
      "sections": [
        {
          "id": "k10-streifzug-abgedreht",
          "number": "",
          "title": "Streifzug: Glücksräder mit Winkeln",
          "blocks": [
            {
              "id": "kreisel-winkel-wkt",
              "title": "Wahrscheinlichkeiten aus Mittelpunktswinkeln berechnen",
              "description": "Aus den Winkeln eines Glücksrads die Wahrscheinlichkeit eines Feldes oder eines Ereignisses bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Vielfache von 30°",
                "2": "beliebige Winkel, Bruch kürzen",
                "3": "Ereignis aus mehreren Feldern, Gegenereignis"
              },
              "typeHint": "Glücksrad mit beschrifteten Winkeln, Bruchfeld bzw. Dezimalzahl",
              "digital": "gut"
            },
            {
              "id": "kreisel-gestalten",
              "title": "Glücksräder mit vorgegebenen Wahrscheinlichkeiten gestalten",
              "description": "Die Felder so einstellen, dass vorgegebene Wahrscheinlichkeiten entstehen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Felder (1/4 und 3/4)",
                "2": "drei Felder",
                "3": "Wahrscheinlichkeiten als Prozent bzw. Dezimalzahl"
              },
              "typeHint": "Kreisdiagramm einstellen (Grenzen ziehen, keine Grad- oder Prozentanzeige)",
              "digital": "gut"
            },
            {
              "id": "kreisel-versuchsreihe",
              "title": "Wahrscheinlichkeiten durch Versuchsreihen schätzen",
              "description": "Einen unregelmäßigen Kreisel simulieren und die relative Häufigkeit als Schätzwert nutzen.",
              "coverage": "new",
              "levels": {
                "1": "100 Würfe auswerten",
                "2": "zwei Versuchsreihen vergleichen",
                "3": "Aussagen zur Genauigkeit beurteilen"
              },
              "typeHint": "Zufallsgenerator mit Strichliste, Zahleingabe mit Toleranz",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k10-1-1-vierfeldertafeln",
          "number": "1.1",
          "title": "Vierfeldertafeln",
          "blocks": [
            {
              "id": "vierfeld-merkmale-erkennen",
              "title": "Merkmale und Ausprägungen einer Vierfeldertafel bestimmen",
              "description": "Aus einer kurzen Erhebung die beiden Merkmale und ihre Ausprägungen erkennen und die Kopfzeile und Kopfspalte der Tafel beschriften.",
              "coverage": "new",
              "levels": {
                "1": "zwei Merkmale stehen wörtlich im Text (Klasse 10a / 10b; Mensa ja / nein)",
                "2": "Gegenausprägung muss gebildet werden („mit Fahrradhelm“ → „ohne Fahrradhelm“), ein Ablenker-Kärtchen",
                "3": "drei Größen im Text, nur zwei sind Merkmale der Tafel; Summenzeile und -spalte richtig platzieren"
              },
              "typeHint": "Vierfeldertafel mit Auswahl-Lücken in Kopfzeile und Kopfspalte (Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "vierfeld-absolut-eintragen",
              "title": "Angaben aus einem Text in die richtigen Felder eintragen",
              "description": "Zahlen aus einer Beschreibung dem passenden inneren Feld oder Randfeld zuordnen, bevor ergänzt wird.",
              "coverage": "new",
              "levels": {
                "1": "vier innere Felder stehen im Text",
                "2": "zwei Randsummen und zwei innere Felder, Reihenfolge im Text vertauscht",
                "3": "Angabe „davon“ oder „unter den …“ muss dem richtigen Feld zugeordnet werden (60 der 140 Mädchen), eine Angabe bezieht sich auf die Gesamtzahl"
              },
              "typeHint": "Vierfeldertafel mit Zahllücken, nur die im Text genannten Felder werden abgefragt",
              "digital": "gut"
            },
            {
              "id": "vierfeld-absolut-ergaenzen",
              "title": "Vierfeldertafeln mit absoluten Häufigkeiten vervollständigen",
              "description": "Fehlende Einträge über Zeilen- und Spaltensummen schrittweise ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "vier innere Felder gegeben, nur Summen fehlen",
                "2": "zwei innere Felder und zwei Randsummen gegeben, Reihenfolge der Schritte frei",
                "3": "nur ein inneres Feld, zwei Randsummen und die Gesamtzahl gegeben; Summe nur über einen Umweg erreichbar"
              },
              "typeHint": "Vierfeldertafel ausfüllen (alle leeren Felder sind Lücken)",
              "digital": "gut"
            },
            {
              "id": "vierfeld-relativ-umrechnen",
              "title": "Absolute in relative Häufigkeiten umrechnen",
              "description": "Jeden Eintrag durch die Gesamtzahl teilen und die Tafel mit Anteilen (Dezimalzahl oder Prozent) angeben; umgekehrt aus Anteilen und Gesamtzahl die Anzahlen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtzahl 100 oder 200 (ohne TR)",
                "2": "Gesamtzahl 400 oder 250, Dezimalzahlen; umgekehrt aus Prozenttafel und Gesamtzahl die Anzahlen bestimmen",
                "3": "Gesamtzahl wie 1 237, auf 0,1 % runden (TR), Summe der gerundeten Werte kontrollieren"
              },
              "typeHint": "zwei Vierfeldertafeln nebeneinander, rechte mit Lücken (Prozent, Toleranz Rundung auf 0,1 %)",
              "digital": "gut"
            },
            {
              "id": "vierfeld-relativ-ergaenzen",
              "title": "Vierfeldertafeln mit relativen Häufigkeiten vervollständigen",
              "description": "Fehlende Anteile ergänzen; unten rechts steht immer 1 bzw. 100 %.",
              "coverage": "new",
              "levels": {
                "1": "Prozentwerte mit ganzen Zahlen, drei innere Felder gegeben",
                "2": "Dezimalschreibweise (0,12; 0,35), Randwerte gemischt gegeben",
                "3": "nur zwei Randwerte und ein inneres Feld gegeben, 100 % muss selbst genutzt werden"
              },
              "typeHint": "Vierfeldertafel ausfüllen (Prozent- oder Dezimalfelder)",
              "digital": "gut"
            },
            {
              "id": "vierfeld-anteile-bezug",
              "title": "Anteile mit dem richtigen Bezug bilden",
              "description": "Unterscheiden, ob ein Anteil an allen, an einer Zeile oder an einer Spalte gesucht ist, und den passenden Bruch aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "Anteil an allen (inneres Feld durch Gesamtzahl)",
                "2": "Anteil innerhalb einer Gruppe („Wie viel Prozent der Busfahrer frühstücken?“)",
                "3": "zwei ähnlich klingende Fragen mit vertauschtem Bezug vergleichen und beide Anteile angeben"
              },
              "typeHint": "Bruchfeld (Zähler und Nenner als Lücken) und Prozentfeld; mittel mit Zuordnen Frage → Bruch",
              "digital": "gut"
            },
            {
              "id": "vierfeld-text-prozente",
              "title": "Vierfeldertafeln aus Prozentangaben aufstellen",
              "description": "Aus Angaben wie „40 % sind Mädchen, von ihnen spielen 25 % ein Instrument“ die Anteile der inneren Felder durch Multiplizieren bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Produkt aus zwei glatten Anteilen (50 % von 40 %)",
                "2": "beide Gruppen mit eigenem Anteil, Rest ergänzen",
                "3": "eine Angabe bezieht sich auf die Gesamtheit, die andere auf eine Teilgruppe (gemischte Bezüge), Rundung auf 0,1 %"
              },
              "typeHint": "Vierfeldertafel mit Prozentlücken; leicht mit Zwischenschritt „☐ % von ☐ %“ im Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "vierfeld-fehler-finden",
              "title": "Fehler in Vierfeldertafeln finden",
              "description": "Eine vorgegebene Tafel prüfen und den typischen Fehler erkennen (Anteile innerhalb einer Gruppe direkt eingetragen, Summen passen nicht).",
              "coverage": "new",
              "levels": {
                "1": "eine Randsumme falsch addiert",
                "2": "Summe der relativen Häufigkeiten ist nicht 100 %",
                "3": "Anteil innerhalb einer Gruppe als Anteil an allen eingetragen (Tafel wirkt stimmig, Randwerte passen nicht zum Text)"
              },
              "typeHint": "fehlerhaftes Feld antippen, Begründung als Auswahl, Korrektur als Zahleingabe",
              "digital": "gut"
            },
            {
              "id": "vierfeld-sechsfeld",
              "title": "Mehrfeldertafeln auswerten",
              "description": "Tafeln mit einem Merkmal mit drei Ausprägungen (Sechsfeldertafel) ergänzen und Anteile daraus bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "fünf von sechs inneren Feldern gegeben",
                "2": "nur Randsummen und drei innere Felder gegeben",
                "3": "Anteil innerhalb einer Spalte bestimmen und zwei Spalten vergleichen"
              },
              "typeHint": "2×3-Tafel mit Randsummen ausfüllen, danach Zahl- oder Prozenteingabe",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-1-2-vierfeldertafeln-und-wahrscheinlichkeit",
          "number": "1.2",
          "title": "Vierfeldertafeln und Wahrscheinlichkeit",
          "blocks": [
            {
              "id": "vierfeld-wkt-merkmal",
              "title": "Wahrscheinlichkeit für eine Ausprägung ablesen",
              "description": "Die Wahrscheinlichkeit für ein Merkmal aus der Randsumme und der Gesamtzahl bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtzahl 20, 25 oder 50, Bruch kürzen",
                "2": "Tafel muss erst vervollständigt werden",
                "3": "Tafel mit relativen Häufigkeiten, Wahrscheinlichkeit direkt ablesen und begründen, warum das erlaubt ist"
              },
              "typeHint": "Vierfeldertafel (Anzeige), Bruchfeld und Prozentfeld mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "vierfeld-wkt-und",
              "title": "Wahrscheinlichkeit für zwei Merkmale zugleich bestimmen",
              "description": "Die Wahrscheinlichkeit, dass beide Ausprägungen zutreffen, aus einem inneren Feld bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "passendes inneres Feld ist markiert",
                "2": "Ereignis in Worten („ein Junge, der nicht mit dem Bus kommt“)",
                "3": "Ereignis mit „oder“ (zwei innere Felder addieren) bzw. Gegenereignis nutzen"
              },
              "typeHint": "Bruchfeld, danach Prozentfeld (auf 0,1 % gerundet)",
              "digital": "gut"
            },
            {
              "id": "vierfeld-wkt-bedingt",
              "title": "Wahrscheinlichkeit mit Zusatzwissen bestimmen",
              "description": "Wenn bekannt ist, dass ein Merkmal zutrifft, nur noch diese Zeile oder Spalte als Gesamtheit nehmen.",
              "coverage": "new",
              "levels": {
                "1": "Bezugsgruppe antippen und Bruch angeben",
                "2": "nur Bruchfeld, Formulierung „Man weiß schon, dass …“",
                "3": "zwei Fragen mit vertauschter Bedingung im Vergleich („Mädchen unter den Radfahrenden“ gegen „Radfahrende unter den Mädchen“)"
              },
              "typeHint": "Vierfeldertafel mit hervorhebbarer Zeile/Spalte (Kind tippt die Bezugsgruppe an), dann Bruchfeld",
              "digital": "gut"
            },
            {
              "id": "vierfeld-wkt-ereignis-zuordnen",
              "title": "Einer Wahrscheinlichkeit das passende Ereignis zuordnen",
              "description": "Zu einem gegebenen Bruch erkennen, welches Feld im Zähler und welche Gruppe im Nenner steht, und das Ereignis in Worten wählen.",
              "coverage": "new",
              "levels": {
                "1": "drei Brüche mit Gesamtzahl im Nenner",
                "2": "zusätzlich Brüche mit Randsumme im Nenner",
                "3": "gekürzte Brüche, bei denen Zähler und Nenner erst zurückgeführt werden müssen"
              },
              "typeHint": "Zuordnen (Bruch ↔ Ereignisbeschreibung)",
              "digital": "gut"
            },
            {
              "id": "vierfeld-wkt-vergleichen",
              "title": "Gruppen anhand von Wahrscheinlichkeiten vergleichen",
              "description": "Mit Anteilen innerhalb der Gruppen entscheiden, welche Gruppe häufiger ein Merkmal hat (Lernmethode A oder B, Training oder nicht).",
              "coverage": "new",
              "levels": {
                "1": "gleich große Gruppen",
                "2": "verschieden große Gruppen, absolute Zahlen täuschen, Aussage einer Werbung („halbiert das Risiko“) mit der Tafel prüfen",
                "3": "überraschender Befund beim Zusammenfassen von Teilgruppen (Simpson-Effekt: in jeder Teilgruppe ist A besser, insgesamt B)"
              },
              "typeHint": "zwei Prozentfelder, danach Auswahl mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "vierfeld-wkt-stolperstelle",
              "title": "Typische Fehler beim Nenner erkennen",
              "description": "Rechnungen prüfen, in denen die falsche Gesamtheit als Nenner gewählt wurde.",
              "coverage": "new",
              "levels": {
                "1": "Gesamtzahl statt Gruppengröße im Nenner",
                "2": "Randsumme der falschen Richtung im Nenner",
                "3": "Zähler ist eine Randsumme statt eines inneren Feldes, Ergebnis wirkt plausibel"
              },
              "typeHint": "Richtig/Falsch, dann Korrektur im Bruchfeld",
              "digital": "gut"
            },
            {
              "id": "vierfeld-erwartung-variabilitaet",
              "title": "Erwartete Anzahlen berechnen und Schwankungen einschätzen",
              "description": "Aus Wahrscheinlichkeiten erwartete absolute Häufigkeiten für eine Stichprobe berechnen und beurteilen, ob beobachtete Zahlen im Rahmen des Zufalls liegen.",
              "coverage": "new",
              "levels": {
                "1": "erwartete Anzahlen für 100 bzw. 1 000 Personen",
                "2": "Stichprobe von 400, Abweichung zur Gesamtbevölkerung begründen (Auswahl)",
                "3": "20 simulierte Stichproben ansehen und entscheiden, ob eine beobachtete Tafel auffällig ist"
              },
              "typeHint": "Vierfeldertafel mit erwarteten Anzahlen (Lücken), danach Auswahl; schwer mit Zufallsgenerator (n Stichproben simulieren)",
              "digital": "eingeschränkt (echte Befragungen bleiben analog; Simulation als Ersatz)"
            }
          ]
        },
        {
          "id": "k10-1-3-vierfeldertafeln-und-baumdiagramme",
          "number": "1.3",
          "title": "Vierfeldertafeln und Baumdiagramme",
          "blocks": [
            {
              "id": "vierfeld-baum-aus-tafel",
              "title": "Baumdiagramm aus einer Vierfeldertafel aufstellen",
              "description": "Die erste Stufe aus den Randwerten, die zweite Stufe durch Teilen der inneren Felder durch die Randwerte bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "absolute Häufigkeiten, Brüche als Astbeschriftung",
                "2": "relative Häufigkeiten, Dezimalzahlen, 2. Stufe durch Division",
                "3": "auf drei Nachkommastellen runden (TR), Summe je Verzweigung kontrollieren"
              },
              "typeHint": "Baumdiagramm mit Lücken an den Ästen (Bruch- oder Dezimalfelder), Tafel als Anzeige",
              "digital": "gut"
            },
            {
              "id": "vierfeld-baum-reihenfolge",
              "title": "Die Verzweigungsreihenfolge wählen",
              "description": "Zu einer Tafel beide möglichen Baumdiagramme erkennen und entscheiden, welches Baumdiagramm eine gegebene Frage direkt beantwortet.",
              "coverage": "new",
              "levels": {
                "1": "Frage passt eindeutig zur ersten Stufe",
                "2": "beide Bäume ausfüllen",
                "3": "Aussage aus einem Gespräch prüfen („drei Viertel der Sieger haben trainiert“ gegen „drei Viertel der Trainierenden haben gesiegt“)"
              },
              "typeHint": "Auswahl aus zwei Baumgerüsten, danach Astlücken",
              "digital": "gut"
            },
            {
              "id": "vierfeld-tafel-aus-baum",
              "title": "Vierfeldertafel aus einem Baumdiagramm aufstellen",
              "description": "Mit der Pfadmultiplikationsregel die inneren Felder berechnen und die Tafel vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "Pfadwahrscheinlichkeiten stehen schon am Pfadende",
                "2": "Pfade selbst multiplizieren (0,4 · 0,3)",
                "3": "Wahrscheinlichkeit einer Ausprägung der 2. Stufe über die Summe zweier Pfade bestimmen und in der Tafel wiederfinden"
              },
              "typeHint": "Baumdiagramm (Anzeige), Vierfeldertafel mit Lücken",
              "digital": "gut"
            },
            {
              "id": "vierfeld-baum-ergaenzen",
              "title": "Fehlende Wahrscheinlichkeiten im Baumdiagramm ergänzen",
              "description": "Gegenwahrscheinlichkeiten an Verzweigungen und fehlende Pfadwerte ergänzen, auch rückwärts aus einem Pfadwert.",
              "coverage": "new",
              "levels": {
                "1": "nur Gegenwahrscheinlichkeiten (1 − p)",
                "2": "ein Astwert aus Pfadwert und erstem Ast berechnen (0,12 : 0,4)",
                "3": "nur zwei Pfadwerte und eine Randwahrscheinlichkeit bekannt, Tafel als Hilfe"
              },
              "typeHint": "Baumdiagramm mit Lücken an Ästen und Pfadenden",
              "digital": "gut"
            },
            {
              "id": "vierfeld-baum-absolut",
              "title": "Mit absoluten Häufigkeiten im Baum rechnen",
              "description": "Eine Situation für eine gedachte Gruppe (1 000 oder 10 000 Personen) mit erwarteten Anzahlen darstellen und damit Anteile bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "1 000 Personen, glatte Prozentsätze",
                "2": "10 000 Personen, eine Stufe mit 2 % oder 5 %",
                "3": "aus dem Anzahl-Baum die Anzahl in einer Teilgruppe der zweiten Stufe bestimmen und als Anteil angeben"
              },
              "typeHint": "Baumdiagramm mit Anzahlen an den Knoten (Lücken), danach Bruchfeld",
              "digital": "gut"
            },
            {
              "id": "vierfeld-baum-umkehren",
              "title": "Umgekehrtes Baumdiagramm aufstellen",
              "description": "Aus Baum und Tafel das Baumdiagramm mit vertauschter Verzweigung bilden und Wahrscheinlichkeiten in der anderen Richtung ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Tafel ist vollständig gegeben",
                "2": "Tafel muss aus dem ersten Baum berechnet werden",
                "3": "nur den gesuchten Ast des umgekehrten Baums angeben (TR, auf 0,1 % runden)"
              },
              "typeHint": "zwei Baumdiagramme und Tafel; der umgekehrte Baum hat Lücken",
              "digital": "gut"
            },
            {
              "id": "vierfeld-test-positiv",
              "title": "Testergebnisse richtig deuten",
              "description": "Bei einem Test mit kleiner Fehlerquote bestimmen, wie wahrscheinlich ein positives Ergebnis tatsächlich zutrifft, und das überraschende Ergebnis erklären.",
              "coverage": "new",
              "levels": {
                "1": "Schätzung aus Auswahl, danach Tafel mit vorgegebenen Randwerten",
                "2": "vollständige Tafel aus Häufigkeit der Krankheit und zwei Fehlerquoten",
                "3": "Häufigkeit der Krankheit wird variiert (0,1 % → 1 %) bzw. ein Zweittest nach positivem Ersttest ausgewertet, Veränderung des Ergebnisses beschreiben"
              },
              "typeHint": "Anzahl-Tafel für 100 000 Personen ausfüllen, dann Prozentfeld und Auswahl der Erklärung",
              "digital": "gut"
            },
            {
              "id": "vierfeld-baum-aussagen",
              "title": "Aussagen zu Baum und Tafel prüfen",
              "description": "Aussagen zu Anteilen und Wahrscheinlichkeiten mit Baumdiagramm oder Tafel als richtig oder falsch einordnen.",
              "coverage": "new",
              "levels": {
                "1": "Aussage lässt sich direkt an einem Ast ablesen",
                "2": "Aussage erfordert Pfadaddition",
                "3": "vertauschte Bedingungen in Zeitungsaussagen erkennen"
              },
              "typeHint": "Richtig/Falsch je Aussage mit Begründungskärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-1-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-vf-simpson",
              "title": "Das Nierenstein-Paradox",
              "description": "Zwei Behandlungen (oder zwei Spieler) in zwei Gruppen vergleichen: Wer liegt in jeder Gruppe vorn, wer insgesamt? Erklären, warum sich das Ergebnis dreht.",
              "coverage": "new",
              "levels": {
                "1": "Quoten je Gruppe und insgesamt berechnen, wer liegt in den Gruppen vorn und wer insgesamt",
                "2": "dazu der Anteil der Fälle je Gruppe, Auswahl der Erklärung",
                "3": "zusätzlich die Gesamtquote bei gleicher Verteilung der Fälle"
              },
              "typeHint": "Tabelle mit Prozentlücken (auf ganze Prozent), Auswahl der Erklärung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-vf-unmoeglich",
              "title": "Unmögliche Umfrage",
              "description": "Aus den Einzelzahlen einer Umfrage berechnen, wie viele beides mögen, und entscheiden, ob die Umfrage überhaupt stimmen kann.",
              "coverage": "new",
              "levels": {
                "1": "eine Umfrage, „mindestens eines“ und „beides“ berechnen, möglich oder unmöglich",
                "2": "drei Umfragen, eine davon unmöglich",
                "3": "nur die Einzelzahlen bekannt, größtes und kleinstes „beides“ und größtes „keines“"
              },
              "typeHint": "Zahlenlücken (auch negativ), Auswahl mit Begründung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-vf-unabhaengig",
              "title": "Wann sind zwei Merkmale unabhängig?",
              "description": "Die Vierfeldertafel so füllen, dass zwei Merkmale unabhängig sind, und erkennen, wann sich das ändert.",
              "coverage": "new",
              "levels": {
                "1": "Tafel unabhängig füllen, Auswahl „was heißt unabhängig“",
                "2": "danach eine zweite Angabe zu „beides“, Anteile in beiden Gruppen vergleichen",
                "3": "aus A und „A und B“ die Zahl mit B bei Unabhängigkeit bestimmen, dann die Tafel"
              },
              "typeHint": "Vierfeldertafel mit Zahlenlücken, Prozentlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-vf-fehlt",
              "title": "Was fehlt noch?",
              "description": "Entscheiden, welche weitere Angabe reicht, um eine ganze Vierfeldertafel zu füllen, und wie viele Zahlen man mindestens kennen muss.",
              "coverage": "new",
              "levels": {
                "1": "bekannt sind die Gesamtzahl und zwei Randsummen",
                "2": "mindestens eine der beiden Angaben ist ein inneres Feld",
                "3": "zwei beliebige Angaben bekannt"
              },
              "typeHint": "Mehrfachauswahl mit Rückmeldung je Option, Zahlenlücke",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-kommissar-vierfeld",
              "title": "Spiel: Kommissar Vierfeld",
              "description": "Ein Kriminalfall mit Hinweiskarten. Fülle die verdeckte Vierfeldertafel aus den Hinweisen („Von den Personen mit Brille tragen 60 % eine Mütze“) und finde mit der Aussage des Zeugen die Gruppe des Täters. Passt die Tafel nicht, nennt die App den Hinweis, den du noch einmal prüfen sollst.",
              "coverage": "new",
              "levels": {
                "1": "drei Hinweise mit absoluten Zahlen, kleinste Gruppe gesucht",
                "2": "drei Hinweise, einer mit Prozent einer Teilgruppe, der Zeuge nennt einen Prozentanteil",
                "3": "vier Hinweise, meist Prozente, auch von allen Personen, drei Fälle"
              },
              "typeHint": "Spiel (Hinweiskarten, Vierfeldertafel mit Zahlfeldern und Randsummen, Täter antippen), allein am Tablet",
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
      "id": "k10-kapitel-2",
      "number": "2",
      "title": "Potenzen",
      "sections": [
        {
          "id": "k10-2-1-potenzen",
          "number": "2.1",
          "title": "Potenzen",
          "blocks": [
            {
              "id": "pot-produkt-potenz",
              "title": "Zwischen Produkt und Potenz wechseln",
              "description": "Produkte gleicher Faktoren als Potenz schreiben und Potenzen als Produkt ausschreiben, auch mit negativen Zahlen, Brüchen und Variablen.",
              "coverage": "new",
              "levels": {
                "1": "natürliche Basis (5 · 5 · 5 · 5)",
                "2": "negative Basis mit Klammer, Bruch als Basis (2/3 · 2/3 · 2/3)",
                "3": "gemischte Produkte mit Variablen (x · x · y · x · y als x^☐ y^☐)"
              },
              "typeHint": "Formel-Baustein mit Basis- und Exponentenfeld (☐^☐) bzw. Anzahl der Faktoren",
              "digital": "gut"
            },
            {
              "id": "pot-berechnen",
              "title": "Potenzen im Kopf berechnen",
              "description": "Potenzen mit natürlicher Basis, negativer Basis, Bruch- und Dezimalbasis ohne Taschenrechner berechnen.",
              "coverage": "new",
              "levels": {
                "1": "2⁵, 3⁴, 10⁶, a⁰ und a¹",
                "2": "(−2)⁵, (−3)⁴, (1/2)⁴",
                "3": "0,2³, 1,5², (−2/3)³, Anzahl der Nachkommastellen begründen"
              },
              "typeHint": "Zahlfeld bzw. Bruchfeld (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "pot-vorzeichen",
              "title": "Vorzeichen von Potenzen bestimmen",
              "description": "Entscheiden, ob eine Potenz positiv oder negativ ist, und (−a)ⁿ von −aⁿ unterscheiden.",
              "coverage": "new",
              "levels": {
                "1": "(−4)² gegen (−4)³",
                "2": "−4² gegen (−4)²",
                "3": "Terme wie −(−2)⁴ und (−1)¹⁰¹ berechnen, Regel aus Kärtchen bilden"
              },
              "typeHint": "Auswahl (positiv / negativ) je Potenz, schwer mit Zahlfeldern",
              "digital": "gut"
            },
            {
              "id": "pot-vorrang",
              "title": "Terme mit Potenzen nach den Vorrangregeln berechnen",
              "description": "Potenzen vor Punkt- und Strichrechnung berechnen.",
              "coverage": "new",
              "levels": {
                "1": "3 · 2³, 50 − 4²",
                "2": "2 + 6² : 4, 10³ · 3²",
                "3": "Klammern und negative Zahlen ((−2)³ · 5 − 3²)"
              },
              "typeHint": "Rechenkette im Formel-Baustein mit Zwischenergebnis-Lücken (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "pot-luecke",
              "title": "Fehlende Basis oder fehlenden Exponenten bestimmen",
              "description": "In Gleichungen wie ☐³ = 64 oder 3^☐ = 81 die fehlende Zahl finden.",
              "coverage": "new",
              "levels": {
                "1": "Quadrat- und Kubikzahlen bis 1 000",
                "2": "Exponent gesucht (2^☐ = 128), Bruchbasis (☐³ = 8/27)",
                "3": "negative Ergebnisse (☐³ = −125), Faktor davor (3 · 2^☐ = 96)"
              },
              "typeHint": "Formel-Baustein mit einer Lücke (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "pot-verdopplung-sachkontext",
              "title": "Vervielfachungsprozesse mit Potenzen beschreiben",
              "description": "Situationen, in denen sich eine Anzahl je Schritt vervielfacht (Weiterleiten, Falten, Zellteilung), mit einer Potenz beschreiben und berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Verdoppeln, Anzahl nach 5 Schritten",
                "2": "jeder gibt an 3 weiter, Anzahl nach 6 Schritten, Startwert ungleich 1",
                "3": "nach wie vielen Schritten wird eine Grenze (1 Million) erstmals überschritten (Probieren, TR)"
              },
              "typeHint": "Formel-Baustein „☐ · ☐^☐“ und Zahlfeld; schwer durch Probieren mit dem eigenen Taschenrechner",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-2-2-zehnerpotenzen",
          "number": "2.2",
          "title": "Zehnerpotenzen",
          "blocks": [
            {
              "id": "wiss-gross",
              "title": "Große Zahlen in wissenschaftlicher Schreibweise angeben",
              "description": "Große Zahlen in die Form r · 10ᵐ bringen und umgekehrt ausschreiben.",
              "coverage": "new",
              "levels": {
                "1": "Stufenzahlen und glatte Werte (30 000; 7 · 10⁴)",
                "2": "Zahlen mit mehreren Ziffern (2 450 000), Zahlwörter (3,6 Milliarden)",
                "3": "fehlender Faktor oder Exponent in Gleichungen (☐ · 10⁵ = 382 000)"
              },
              "typeHint": "Zehnerpotenz-Feld (☐ · 10^☐, Mantisse mit Komma) bzw. Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "wiss-klein",
              "title": "Kleine Zahlen mit negativen Exponenten schreiben",
              "description": "Dezimalzahlen zwischen 0 und 1 als r · 10⁻ᵐ schreiben und zurückverwandeln.",
              "coverage": "new",
              "levels": {
                "1": "0,01; 0,001; 0,005",
                "2": "0,000 47; 3,2 · 10⁻⁴ ausschreiben",
                "3": "10⁻⁶ mit Faktor und Einheit (Durchmesser eines Haares in Metern), Kommaverschiebung begründen"
              },
              "typeHint": "Zehnerpotenz-Feld mit Vorzeichen-Taste im Exponenten",
              "digital": "gut"
            },
            {
              "id": "wiss-normieren",
              "title": "Zahlen in die Normform bringen",
              "description": "Darstellungen wie 45 · 10⁴ oder 0,3 · 10⁻² in die Form mit 1 ≤ r < 10 umwandeln.",
              "coverage": "new",
              "levels": {
                "1": "Faktor mit zwei Stellen (23 · 10³)",
                "2": "Faktor kleiner 1 (0,8 · 10⁵), negative Exponenten",
                "3": "Produkte wie 4 · 5 · 10⁷ normieren"
              },
              "typeHint": "Zehnerpotenz-Feld; Formhinweis bei r außerhalb [1; 10)",
              "digital": "gut"
            },
            {
              "id": "wiss-ordnen",
              "title": "Zahlen in Zehnerpotenz-Schreibweise vergleichen und ordnen",
              "description": "Zahlen mit verschiedenen Faktoren und Exponenten der Größe nach ordnen.",
              "coverage": "new",
              "levels": {
                "1": "alle normiert, verschiedene Exponenten",
                "2": "gleiche Exponenten, verschiedene Faktoren, eine Zahl nicht normiert",
                "3": "negative Exponenten und negative Zahlen gemischt"
              },
              "typeHint": "Sortieren (Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "wiss-vorsilben",
              "title": "Größen mit Vorsilben umrechnen",
              "description": "Vorsilben von Nano bis Tera als Zehnerpotenzen deuten und Größen in eine andere Einheit umrechnen.",
              "coverage": "new",
              "levels": {
                "1": "Kilo, Mega, Milli (5 km in m, 3 MW in W)",
                "2": "Mikro, Nano, Giga (400 nm in m)",
                "3": "Umrechnen zwischen zwei Vorsilben (2,5 GB in kB, 0,3 µs in ns)"
              },
              "typeHint": "Zahlfeld bzw. Zehnerpotenz-Feld mit Einheit, Tabelle Vorsilbe ↔ Potenz",
              "digital": "gut"
            },
            {
              "id": "wiss-rechnen",
              "title": "Mit Zahlen in wissenschaftlicher Schreibweise rechnen",
              "description": "Faktoren und Zehnerpotenzen getrennt multiplizieren bzw. dividieren, beim Addieren erst auf gleiche Exponenten bringen.",
              "coverage": "new",
              "levels": {
                "1": "2 · 10³ · 4 · 10⁵",
                "2": "Division, negative Exponenten, Ergebnis normieren",
                "3": "Summe 6,2 · 10⁵ + 3 · 10⁴"
              },
              "typeHint": "Formel-Baustein mit Zwischenschritt „(☐ · ☐) · 10^☐“ und Ergebnis im Zehnerpotenz-Feld (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "wiss-anzeige",
              "title": "Taschenrechner-Anzeigen deuten",
              "description": "Anzeigen wie „7.2E11“ oder „2.1 ×10⁻⁷“ als Zahl in wissenschaftlicher Schreibweise lesen.",
              "coverage": "new",
              "levels": {
                "1": "positive Exponenten",
                "2": "negative Exponenten",
                "3": "Anzeige mit Rundung deuten und plausibel beurteilen"
              },
              "typeHint": "Anzeige als schlichte Textzeile (z. B. „7.2E11“, keine Nachbildung eines Geräts), Zehnerpotenz-Feld",
              "digital": "gut"
            },
            {
              "id": "wiss-sachaufgaben",
              "title": "Sachaufgaben mit sehr großen und kleinen Zahlen lösen",
              "description": "Aufgaben aus Astronomie, Biologie und Technik mit Zehnerpotenzen lösen (Lichtjahr, Zellgröße, Speicherplatz).",
              "coverage": "new",
              "levels": {
                "1": "ein Produkt (Anzahl mal Masse eines Teilchens)",
                "2": "Quotient zweier Größen (wie oft passt …)",
                "3": "Einheitenwechsel und zwei Rechenschritte (Strecke in einem Jahr bei gegebener Geschwindigkeit)"
              },
              "typeHint": "Zehnerpotenz-Feld mit Einheit, TR",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-2-3-potenzen-mit-ganzzahligen-exponenten",
          "number": "2.3",
          "title": "Potenzen mit ganzzahligen Exponenten",
          "blocks": [
            {
              "id": "potganz-muster",
              "title": "Potenzen über ein Muster fortsetzen",
              "description": "In einer Folge 3³, 3², 3¹, … den Exponenten jeweils um 1 senken, durch die Basis teilen und so a⁰ und a⁻ⁿ begründen.",
              "coverage": "new",
              "levels": {
                "1": "Basis 2 oder 10, bis a⁻²",
                "2": "Basis 3 oder 5, bis a⁻³",
                "3": "negative Basis, Vorzeichen der Werte im Muster"
              },
              "typeHint": "Tabelle bzw. Pfeilkette mit Lücken (Wert und Operator „: 3“)",
              "digital": "gut"
            },
            {
              "id": "potganz-negativ-berechnen",
              "title": "Potenzen mit negativen Exponenten berechnen",
              "description": "a⁻ⁿ als Bruch schreiben und den Wert angeben.",
              "coverage": "new",
              "levels": {
                "1": "2⁻³, 10⁻², 5⁻¹",
                "2": "(−3)⁻², (−2)⁻³",
                "3": "0,5⁻², (2/3)⁻², (1/4)⁻¹"
              },
              "typeHint": "Formel-Baustein a⁻ⁿ = 1/☐ = ☐ (Bruchfeld bzw. Dezimalfeld, ohne TR)",
              "digital": "gut"
            },
            {
              "id": "potganz-als-potenz",
              "title": "Brüche als Potenz mit negativem Exponenten schreiben",
              "description": "Kehrwerte von Potenzen als Potenz mit negativem Exponenten angeben.",
              "coverage": "new",
              "levels": {
                "1": "1/5³",
                "2": "1/16 als Potenz von 2 bzw. 4, 1/(x · x · x)",
                "3": "a³/b² ohne Bruchstrich (a^☐ b^☐)"
              },
              "typeHint": "Exponentenfeld mit Vorzeichen (1/7⁴ = 7^☐)",
              "digital": "gut"
            },
            {
              "id": "potganz-bruchbasis",
              "title": "Potenzen von Brüchen mit negativem Exponenten vereinfachen",
              "description": "(a/b)⁻ⁿ = (b/a)ⁿ nutzen.",
              "coverage": "new",
              "levels": {
                "1": "(1/2)⁻³",
                "2": "(3/4)⁻², 0,2⁻²",
                "3": "(−2/5)⁻³"
              },
              "typeHint": "Bruchfeld (Zähler, Nenner) und Wert",
              "digital": "gut"
            },
            {
              "id": "potganz-vergleichen",
              "title": "Potenzen mit ganzzahligen Exponenten vergleichen",
              "description": "Zwischen zwei Potenzen < oder > setzen, ohne auszurechnen, wo möglich.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Basis größer 1, verschiedene Exponenten",
                "2": "Basis zwischen 0 und 1 (0,5⁻³ gegen 0,5⁻²)",
                "3": "negative Basis mit geraden und ungeraden Exponenten"
              },
              "typeHint": "Auswahl-Lücke (<, =, >)",
              "digital": "gut"
            },
            {
              "id": "potganz-fehler",
              "title": "Fehler beim Rechnen mit Potenzen finden",
              "description": "Vorgerechnete Aufgaben prüfen: −2² = 4, a⁻² = −a², (a+b)⁰ = 0 …",
              "coverage": "new",
              "levels": {
                "1": "negativer Exponent als negatives Vorzeichen gedeutet",
                "2": "Klammer bei negativer Basis vergessen",
                "3": "0⁰ „berechnet“, Ausnahme begründen (Auswahl)"
              },
              "typeHint": "Richtig/Falsch, fehlerhafte Stelle wird nach dem 2. Versuch markiert, Korrektur als Zahl- oder Term-Feld",
              "digital": "gut"
            },
            {
              "id": "potganz-gleichung",
              "title": "Einfache Gleichungen mit Potenzen lösen",
              "description": "Gleichungen wie 2ˣ = 1/8 oder x⁻² = 1/49 durch Überlegen lösen.",
              "coverage": "new",
              "levels": {
                "1": "10ˣ = 0,001",
                "2": "3ˣ = 1/27, x⁻² = 1/25 (zwei Lösungen, Mehrfach-Zahlfeld)",
                "3": "(2/3)ˣ = 27/8, 2,5 · 10ˣ = 0,025"
              },
              "typeHint": "Zahlfeld (mit Vorzeichen), ohne TR",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-2-4-potenzgesetze",
          "number": "2.4",
          "title": "Potenzgesetze",
          "blocks": [
            {
              "id": "potgesetz-gleiche-basis-mal",
              "title": "Potenzen mit gleicher Basis multiplizieren",
              "description": "aᵐ · aⁿ = aᵐ⁺ⁿ begründen und anwenden.",
              "coverage": "new",
              "levels": {
                "1": "2⁴ · 2³ ausschreiben und zusammenfassen",
                "2": "negative Exponenten (x⁵ · x⁻⁷), Zahlen und Variablen",
                "3": "Variablen im Exponenten (aⁿ⁺¹ · aⁿ⁻¹), mehrere Faktoren"
              },
              "typeHint": "Exponentenfeld (a^☐); leicht mit Ausschreiben als Produkt (Anzahl der Faktoren)",
              "digital": "gut"
            },
            {
              "id": "potgesetz-gleiche-basis-durch",
              "title": "Potenzen mit gleicher Basis dividieren",
              "description": "aᵐ : aⁿ = aᵐ⁻ⁿ anwenden, auch als Bruch geschrieben.",
              "coverage": "new",
              "levels": {
                "1": "5⁶ : 5²",
                "2": "y³/y⁸, 10⁻² : 10³",
                "3": "a²ⁿ/(aⁿ⁻¹), Bruch mit Zahlfaktor (12x⁵/4x² als ☐ x^☐)"
              },
              "typeHint": "Exponentenfeld",
              "digital": "gut"
            },
            {
              "id": "potgesetz-potenzieren",
              "title": "Potenzen potenzieren",
              "description": "(aᵐ)ⁿ = a^(m · n) anwenden, auch mit negativen Exponenten.",
              "coverage": "new",
              "levels": {
                "1": "(3²)⁴",
                "2": "(x⁻²)³, (a³)⁻²",
                "3": "((−2)³)² Vorzeichen, Zahl als Potenz mit kleinerer Basis schreiben (8⁴ = 2^☐)"
              },
              "typeHint": "Exponentenfeld",
              "digital": "gut"
            },
            {
              "id": "potgesetz-gleicher-exponent",
              "title": "Potenzen mit gleichem Exponenten verrechnen",
              "description": "aⁿ · bⁿ = (a · b)ⁿ und aⁿ : bⁿ = (a/b)ⁿ nutzen, um geschickt zu rechnen.",
              "coverage": "new",
              "levels": {
                "1": "2³ · 5³ = 10^☐",
                "2": "12⁴ : 4⁴, 0,25³ · 4³",
                "3": "negative Exponenten (5⁻² · 2⁻²), Variablen (((xy)³)/y³)"
              },
              "typeHint": "Formel-Baustein (☐)^☐ und Wert (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "potgesetz-welches-gesetz",
              "title": "Das passende Potenzgesetz erkennen",
              "description": "Zu einer Umformung angeben, welches Gesetz genutzt wurde, bzw. gleichwertige Terme einander zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "vier Umformungen, je ein Gesetz",
                "2": "äquivalente Terme mit Zahlen",
                "3": "Terme mit zwei Gesetzen nacheinander"
              },
              "typeHint": "Zuordnen (Term ↔ Term bzw. Umformung ↔ Gesetz)",
              "digital": "gut"
            },
            {
              "id": "potgesetz-summen",
              "title": "Summen von Potenzen richtig behandeln",
              "description": "Erkennen, dass sich Summen nicht mit den Potenzgesetzen zusammenfassen lassen, und gleiche Potenzen ausklammern bzw. zusammenfassen.",
              "coverage": "new",
              "levels": {
                "1": "3 · 2⁴ + 5 · 2⁴",
                "2": "2³ + 2² gegen 2⁵ vergleichen (Werte)",
                "3": "Variablen (4a³ − a³ + 2a²), höchste Potenz ausklammern"
              },
              "typeHint": "Koeffizientenfeld (☐ · 4^☐) bzw. Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "potgesetz-terme",
              "title": "Terme mit Potenzen vereinfachen",
              "description": "Mehrere Gesetze kombinieren und Klammern mit Potenzen auflösen.",
              "coverage": "new",
              "levels": {
                "1": "(2x)³, x² · x³ · y",
                "2": "(a²b)³ : (ab²)",
                "3": "negative Exponenten in Zähler und Nenner, Ergebnis ohne negative Exponenten"
              },
              "typeHint": "Term-Feld mit Formanforderung (eine Potenz je Variable) bzw. Exponentenfelder",
              "digital": "gut"
            },
            {
              "id": "potgesetz-fehler",
              "title": "Fehler bei Potenzgesetzen finden",
              "description": "Typische Fehler wie 2³ · 3² = 6⁵, (a+2)³ = a³ + 8 oder 2⁶ + 2⁶ = 2¹² erkennen und korrigieren.",
              "coverage": "new",
              "levels": {
                "1": "Exponenten multipliziert statt addiert",
                "2": "verschiedene Basen „zusammengelegt“",
                "3": "Summe wie Produkt behandelt, Klammer mit Summe potenziert"
              },
              "typeHint": "fehlerhafte Umformung antippen, Korrektur im Formel-Baustein",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-2-5-n-te-wurzeln-und-potenzen-mit-rationalen-exponenten",
          "number": "2.5",
          "title": "n-te Wurzeln und Potenzen mit rationalen Exponenten",
          "blocks": [
            {
              "id": "nwurzel-berechnen",
              "title": "n-te Wurzeln im Kopf berechnen",
              "description": "Kubik-, vierte und fünfte Wurzeln aus passenden Zahlen, Brüchen und Dezimalzahlen ziehen.",
              "coverage": "new",
              "levels": {
                "1": "∛27, ∜16, ⁵√32",
                "2": "∛(8/125), ∜0,0081",
                "3": "∛0,001, ⁶√64, gemischt mit Quadratwurzeln"
              },
              "typeHint": "Zahl- bzw. Bruchfeld (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "nwurzel-definition",
              "title": "Die n-te Wurzel als Lösung von xⁿ = a deuten",
              "description": "Entscheiden, welche Lösungen eine Gleichung xⁿ = a hat und welche davon ⁿ√a ist; erkennen, dass Wurzeln aus negativen Zahlen nicht definiert sind.",
              "coverage": "new",
              "levels": {
                "1": "x³ = 8, x⁴ = 81 (zwei Lösungen)",
                "2": "x³ = −27 (Lösung −3, aber ∛(−27) nicht definiert), x⁴ = −16",
                "3": "Aussagen über gerade und ungerade n als richtig oder falsch einordnen"
              },
              "typeHint": "Lösungsmengen-Feld (Mehrfach-Zahlfeld mit Vorzeichen bzw. „keine Lösung“) und Auswahl",
              "digital": "gut"
            },
            {
              "id": "nwurzel-einschachteln",
              "title": "n-te Wurzeln abschätzen",
              "description": "Angeben, zwischen welchen natürlichen Zahlen eine Wurzel liegt, und das Ergebnis mit dem Taschenrechner prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Kubikwurzeln bis 1 000",
                "2": "vierte Wurzeln",
                "3": "Wert auf Tausendstel mit TR und Probe durch Potenzieren"
              },
              "typeHint": "zwei Zahlfelder („☐ < ∛50 < ☐“), schwer zusätzlich TR-Wert mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "potrat-umschreiben",
              "title": "Wurzeln und Potenzen mit rationalen Exponenten ineinander umwandeln",
              "description": "ⁿ√aᵐ als a^(m/n) schreiben und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "√7 = 7^☐, ∛x",
                "2": "∜5³, a^(2/5) als Wurzel",
                "3": "negative Exponenten (1/∛a²), Dezimalexponent (x^0,75), ungekürzter Bruch im Exponenten gibt einen Formhinweis"
              },
              "typeHint": "Formel-Baustein mit Bruchexponent-Feld bzw. Wurzelexponent- und Radikandenfeld",
              "digital": "gut"
            },
            {
              "id": "potrat-berechnen",
              "title": "Potenzen mit rationalen Exponenten im Kopf berechnen",
              "description": "Zuerst die Wurzel ziehen, dann potenzieren.",
              "coverage": "new",
              "levels": {
                "1": "9^(1/2), 8^(1/3), 16^(1/4)",
                "2": "8^(2/3), 27^(4/3)",
                "3": "16^(−3/4), (1/32)^(2/5)"
              },
              "typeHint": "Zahl- bzw. Bruchfeld, leicht mit Zwischenschritt (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "potrat-taschenrechner",
              "title": "Wurzeln und Potenzen mit dem Taschenrechner berechnen",
              "description": "Werte auf eine vorgegebene Stelle runden, vorher überschlagen und die Tastenfolge wählen.",
              "coverage": "new",
              "levels": {
                "1": "⁵√100, 3^(2/3) auf Hundertstel",
                "2": "Klammersetzung bei 5^(−3/5) (richtige Tastenfolge wählen)",
                "3": "Überschlag vor der Rechnung, falsches Ergebnis wegen fehlender Klammer erkennen"
              },
              "typeHint": "Zahlfeld mit Rundungstoleranz (eigener Taschenrechner), mittel mit Auswahl der Tastenfolge",
              "digital": "gut"
            },
            {
              "id": "potrat-basis-bestimmen",
              "title": "Die Basis einer Potenz mit rationalem Exponenten bestimmen",
              "description": "Gleichungen wie x^(2/3) = 16 oder x^(3/4) = 27 im Kopf lösen.",
              "coverage": "new",
              "levels": {
                "1": "x^(1/2) = 6, x^(1/3) = 4",
                "2": "x^(2/3) = 4",
                "3": "x^(4/3) = 81, x^(−1/2) = 1/5"
              },
              "typeHint": "Zahlfeld (ohne TR)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-2-6-rechnen-mit-potenzen-und-wurzeln",
          "number": "2.6",
          "title": "Rechnen mit Potenzen und Wurzeln",
          "blocks": [
            {
              "id": "potrat-gesetze",
              "title": "Potenzgesetze mit rationalen Exponenten anwenden",
              "description": "Produkte, Quotienten und Potenzen von Potenzen mit Bruchexponenten zusammenfassen und das Ergebnis als Wurzel schreiben.",
              "coverage": "new",
              "levels": {
                "1": "a^(1/4) · a^(3/4)",
                "2": "x^(2/3) : x^(1/6), (a^(3/4))²",
                "3": "gleiche Exponenten (a^(1/3) · b^(1/3)), Ergebnis ohne Bruch im Exponenten"
              },
              "typeHint": "Bruchexponent-Feld, danach Wurzelform (Wurzelexponent und Radikand)",
              "digital": "gut"
            },
            {
              "id": "nwurzel-gesetze",
              "title": "Wurzelgesetze für n-te Wurzeln anwenden",
              "description": "ⁿ√a · ⁿ√b = ⁿ√ab, ⁿ√a : ⁿ√b = ⁿ√(a/b) und ᵐ√(ⁿ√a) = ᵐⁿ√a nutzen, um geschickt zu rechnen (Quadratwurzeln: Klasse 9, `wurzel-produkt`).",
              "coverage": "new",
              "levels": {
                "1": "∛4 · ∛16, ∜8 · ∜2",
                "2": "∛250 : ∛2, √(√81)",
                "3": "Variablen (∛(4x) · ∛(2x²)), verschachtelte Wurzeln als eine Wurzel"
              },
              "typeHint": "Zahlfeld bzw. Wurzelfelder (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "nwurzel-teilweise-ziehen",
              "title": "n-te Wurzeln teilweise ziehen",
              "description": "Den Radikanden in ein Produkt mit einer Kubikzahl bzw. vierten Potenz zerlegen und die Wurzel so weit wie möglich ziehen (Quadratwurzeln: Klasse 9, `wurzel-teilweise`).",
              "coverage": "new",
              "levels": {
                "1": "∛16, ∛54",
                "2": "∛250, ∜48, ∛(16/27)",
                "3": "Variablen (∛(16a⁴), √(48a³) mit a > 0)"
              },
              "typeHint": "Koeffizientenfeld ☐ⁿ√☐ mit Formhinweis bei nicht vollständig gezogener Wurzel",
              "digital": "gut"
            },
            {
              "id": "nwurzel-faktor-hinein",
              "title": "Faktoren unter die Wurzel bringen",
              "description": "Ausdrücke wie 3√2 als eine Wurzel schreiben, um Wurzeln zu vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "2√5, 4√3",
                "2": "½√8, 2∛3",
                "3": "Wurzelterme durch Hineinziehen der Größe nach ordnen"
              },
              "typeHint": "Radikandenfeld (3√2 = √☐), schwer mit Sortieren",
              "digital": "gut"
            },
            {
              "id": "nwurzel-zusammenfassen",
              "title": "Summen mit n-ten Wurzeln zusammenfassen",
              "description": "Gleiche Wurzeln ausklammern; vorher teilweise radizieren, wo nötig (Quadratwurzeln: Klasse 9, `wurzel-zusammenfassen`).",
              "coverage": "new",
              "levels": {
                "1": "4∛2 + 5∛2",
                "2": "∛2 + ∛16, ∛54 − ∛2",
                "3": "Quadrat- und Kubikwurzeln gemischt, mit Brüchen (½∛16 + √18 − ∛2 − √2)"
              },
              "typeHint": "Koeffizientenfeld ☐ⁿ√☐",
              "digital": "gut"
            },
            {
              "id": "nwurzel-summe-fehler",
              "title": "n-te Wurzeln und Potenzen aus Summen nicht aufteilen",
              "description": "Erkennen, dass ⁿ√(a + b) ≠ ⁿ√a + ⁿ√b und (a + b)^(1/n) ≠ a^(1/n) + b^(1/n), und Beispiele vergleichen (Quadratwurzeln: Klasse 9, `wurzel-summe-regel`).",
              "coverage": "new",
              "levels": {
                "1": "∛(8 + 19) gegen ∛8 + ∛19",
                "2": "Potenzen mit rationalem Exponenten ((64 + 61)^(1/3), (a + b)^(1/2))",
                "3": "vorgerechnete Umformungen mit diesem Fehler bei Potenzen und n-ten Wurzeln finden"
              },
              "typeHint": "Zahlfelder für beide Seiten, danach Auswahl (<, =, >) und Richtig/Falsch-Karten",
              "digital": "gut"
            },
            {
              "id": "nwurzel-nenner-rational",
              "title": "Nenner rational machen",
              "description": "Brüche mit Wurzeln im Nenner so erweitern, dass im Nenner keine Wurzel mehr steht.",
              "coverage": "new",
              "levels": {
                "1": "1/(√2), 6/(√3)",
                "2": "5/(2√5), a/(√a)",
                "3": "2/(∛2) bzw. binomische Formel im Nenner (1/(√3 − 1))"
              },
              "typeHint": "Formel-Baustein (☐√☐)/☐",
              "digital": "gut"
            },
            {
              "id": "nwurzel-gleichungen",
              "title": "Einfache Potenz- und Wurzelgleichungen lösen",
              "description": "Gleichungen wie ∛x = 3, x^(1/2) = 6 oder x⁵ = 100 mit der Umkehroperation lösen.",
              "coverage": "new",
              "levels": {
                "1": "√x = 4, ∛x = 2",
                "2": "√(4x) = 8, x^(1/3) = 5",
                "3": "x⁴ = 50 (zwei Lösungen, TR), (x^(1/4))³ = 8"
              },
              "typeHint": "Zahlfeld bzw. Lösungsmengen-Feld, schwer mit TR",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-streifzug-wurzelgleichungen",
          "number": "",
          "title": "Streifzug: Wurzelgleichungen",
          "blocks": [
            {
              "id": "wurzelgleichung-kopf",
              "title": "Einfache Wurzelgleichungen im Kopf lösen",
              "description": "Gleichungen wie √x = 7 oder √(x − 1) = 5 durch Überlegen lösen.",
              "coverage": "new",
              "levels": {
                "1": "√x = 9, ∛a = 2",
                "2": "√(x + 3) = 4, √x = −2 (keine Lösung)",
                "3": "∛(x − 2) = −3"
              },
              "typeHint": "Lösungsmengen-Feld (Zahl oder leere Menge)",
              "digital": "gut"
            },
            {
              "id": "wurzelgleichung-definitionsbereich",
              "title": "Den Definitionsbereich bestimmen",
              "description": "Angeben, für welche x der Radikand nicht negativ ist.",
              "coverage": "new",
              "levels": {
                "1": "√(x − 5)",
                "2": "√(3x + 6), √(8 − 2x)",
                "3": "zwei Wurzeln in einer Gleichung (Schnittmenge)"
              },
              "typeHint": "Ungleichungsfeld „x ≥ ☐“ bzw. offene Antwort mit Bedingung",
              "digital": "gut"
            },
            {
              "id": "wurzelgleichung-quadrieren",
              "title": "Wurzelgleichungen durch Quadrieren lösen",
              "description": "Die Wurzel isolieren, quadrieren, die entstehende Gleichung lösen und die Probe machen.",
              "coverage": "new",
              "levels": {
                "1": "√(2x − 4) = 6",
                "2": "√(x + 5) + 3 = 7, Wurzeln auf beiden Seiten",
                "3": "nach dem Quadrieren entsteht eine lineare Gleichung über binomische Formel (√(x² + 7) = x + 1)"
              },
              "typeHint": "Umformungskette (Rechenbefehl wählen, auch „quadrieren“), Probe als Zahlfeld, Lösungsmenge",
              "digital": "gut"
            },
            {
              "id": "wurzelgleichung-probe",
              "title": "Scheinlösungen durch die Probe erkennen",
              "description": "Prüfen, ob eine gefundene Zahl die Ausgangsgleichung erfüllt, und die richtige Lösungsmenge angeben.",
              "coverage": "new",
              "levels": {
                "1": "Lösung ist richtig",
                "2": "Scheinlösung durch negatives Ergebnis (√x + 4 = 1)",
                "3": "vorgerechnete Lösungen mit fehlender Probe beurteilen"
              },
              "typeHint": "Probe im Formel-Baustein (beide Seiten als Zahl), danach Lösungsmengen-Feld",
              "digital": "gut"
            },
            {
              "id": "wurzelgleichung-zahlenraetsel",
              "title": "Zahlenrätsel mit Wurzeln lösen",
              "description": "Einen Text („Addiert man zu einer Zahl 6 und zieht die Wurzel, erhält man 5“) als Gleichung schreiben und lösen.",
              "coverage": "new",
              "levels": {
                "1": "eine Rechenoperation unter der Wurzel",
                "2": "Vielfaches einer Zahl unter der Wurzel",
                "3": "Wurzel auf beiden Seiten, Probe nötig"
              },
              "typeHint": "Gleichungsfeld (Modellgleichung), danach Zahlfeld",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k10-2-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-pot-endziffer",
              "title": "Mit welcher Ziffer endet die Riesenzahl?",
              "description": "Den Takt der Endziffern von Potenzen erkennen und damit die Endziffer und die Stellenzahl riesiger Zahlen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Endziffern von a¹ bis a⁴, dann Endziffer von a hoch N",
                "2": "Länge des Takts bestimmen, dann Endziffer (auch Basen mit kürzerem Takt)",
                "3": "2^k mit 2¹⁰ ≈ 10³ abschätzen, Stellenzahl und Endziffer"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-pot-falten",
              "title": "Papier bis zum Mond",
              "description": "Ein Blatt immer wieder falten: Dicke nach 10, 20, 30 Faltungen berechnen und herausfinden, wie viele Faltungen bis zu einem Ziel nötig sind.",
              "coverage": "new",
              "levels": {
                "1": "Ziele bis 3 km (Türme und Berge)",
                "2": "Ziele bis 585 km, dann doppelt so dickes Papier",
                "3": "Ziele im Weltall oder rund um die Erde, Dicke nach 30 Faltungen in Kilometern, doppelt so dickes Papier"
              },
              "typeHint": "Tabelle mit Zahlenlücken (Taschenrechner), Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-pot-turm",
              "title": "Potenzturm",
              "description": "Zwei Potenztürme mit denselben Zahlen aber anderer Klammerung ausrechnen und vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "kleine Zahlen, Faktor zwischen beiden Werten",
                "2": "Leseregel für Potenztürme",
                "3": "Faktor zwischen beiden Werten und Leseregel"
              },
              "typeHint": "Zahlenlücken, Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-pot-fermi",
              "title": "Wie viele Sekunden bist du alt?",
              "description": "Mit Zehnerpotenzen schätzen: Sekunden eines Tages, eines Jahres, eines Lebens. Die Antwort zählt, wenn sie im passenden Bereich liegt.",
              "coverage": "new",
              "levels": {
                "1": "Sekunden von Tag, Jahr und Lebensalter",
                "2": "Tage und Jahre einer sehr großen Sekundenzahl (eine halbe bis fünf Milliarden)",
                "3": "Herzschläge im bisherigen Leben"
              },
              "typeHint": "Zahlenlücken mit Bedingung (Bereich), Zahlenlücken mit Rundung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-potenz-duell",
              "title": "Spiel: Potenz-Duell",
              "description": "Du und die App habt je sieben Karten mit Potenzen. Die App legt eine Karte, du antwortest mit einer von dir, die größere gewinnt die Runde. Ordne erst deine Karten nach Größe, dann gilt: Wer fünf Runden holt, gewinnt das Duell. Spare dir die starken Karten. Gegen eine sehr große Karte darfst du eine kleine abgeben.",
              "coverage": "new",
              "levels": {
                "1": "natürliche Hochzahlen, auch 0 und 1",
                "2": "negative Hochzahlen und Brüche als Basis",
                "3": "rationale Hochzahlen und Wurzeln (27^(2/3), 4^(−1/2))"
              },
              "typeHint": "Spiel (Karten der Größe nach antippen, dann Karten ausspielen), allein am Tablet",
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
      "id": "k10-kapitel-3",
      "number": "3",
      "title": "Exponentielle Zusammenhänge",
      "sections": [
        {
          "id": "k10-3-1-exponentielles-wachstum",
          "number": "3.1",
          "title": "Exponentielles Wachstum",
          "blocks": [
            {
              "id": "expwachs-erkennen",
              "title": "Lineares und exponentielles Wachstum an Tabellen erkennen",
              "description": "Differenzen und Quotienten benachbarter Werte bilden und entscheiden: linear, exponentiell oder keins von beiden.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Werte, Faktor 2 oder 3, Differenz 5",
                "2": "Dezimalwerte, Faktor 1,5, Tabelle mit „keins von beiden“ (Differenzen und Quotienten wechseln)",
                "3": "nur annähernd konstante Quotienten (gerundete Messwerte), Entscheidung „näherungsweise exponentiell“"
              },
              "typeHint": "Wertetabelle mit Lückenzeilen für Differenzen und Quotienten, dann Auswahl (linear / exponentiell / keins)",
              "digital": "gut"
            },
            {
              "id": "expwachs-tabelle-ergaenzen",
              "title": "Tabellen exponentiellen Wachstums ergänzen",
              "description": "Den Wachstumsfaktor aus zwei benachbarten Werten bestimmen und fehlende Werte vorwärts und rückwärts ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "aufeinanderfolgende Zeitpunkte, Faktor ganzzahlig, nur vorwärts",
                "2": "Startwert fehlt (rückwärts teilen), Faktor 2,5",
                "3": "Lücken zwischen den gegebenen Werten (B(1) und B(3) gegeben, Faktor über Wurzel), Zeitschritte 2 und 4"
              },
              "typeHint": "Wertetabelle ausfüllen, Wachstumsfaktor als eigenes Feld",
              "digital": "gut"
            },
            {
              "id": "expwachs-rekursiv",
              "title": "Wachstum rekursiv beschreiben und berechnen",
              "description": "Eine rekursive Formel für lineares (B(n) = B(n − 1) + c) oder exponentielles Wachstum (B(n) = b · B(n − 1)) aufstellen und damit Bestände Schritt für Schritt berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Formel gegeben, drei Bestände berechnen",
                "2": "Formel zu einer Tabelle aufstellen (Art selbst erkennen)",
                "3": "Formel zu einem Sachtext (monatliche Einzahlung gegen monatliches Wachstum um den Faktor 1,2) aufstellen und B(4) berechnen"
              },
              "typeHint": "Formel-Baustein mit Lücken für b bzw. c und Startwert, danach Tabelle mit Beständen",
              "digital": "gut"
            },
            {
              "id": "expwachs-explizit",
              "title": "Die explizite Formel B(n) = B(0) · bⁿ aufstellen",
              "description": "Anfangsbestand und Wachstumsfaktor aus Tabelle, Text oder Formel bestimmen und die explizite Formel angeben.",
              "coverage": "new",
              "levels": {
                "1": "B(0) und b aus einer Formel ablesen (B(n) = 40 · 1,5ⁿ)",
                "2": "aus einer Tabelle mit B(0)",
                "3": "aus zwei Werten, die nicht bei n = 0 beginnen (B(2) und B(3) gegeben)"
              },
              "typeHint": "Formel-Baustein „B(n) = ☐ · ☐ⁿ“",
              "digital": "gut"
            },
            {
              "id": "expwachs-berechnen",
              "title": "Bestände mit der expliziten Formel berechnen",
              "description": "Bestände zu ganzzahligen und nicht ganzzahligen Zeitpunkten berechnen, auch nach Umrechnen der Zeiteinheit.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Zeitpunkte",
                "2": "Zeitpunkt 2,5 oder in anderer Einheit (Wachstum pro Woche, gefragt nach 10 Tagen → n = 10/7)",
                "3": "rückwärts in die Vergangenheit (negative n) und Wert zu einer Uhrzeit"
              },
              "typeHint": "Zahlfeld mit Rundungstoleranz (TR)",
              "digital": "gut"
            },
            {
              "id": "expwachs-faktor-umrechnen",
              "title": "Wachstumsfaktoren auf andere Zeitschritte umrechnen",
              "description": "Aus dem Faktor pro Woche den Faktor pro Tag bzw. pro Jahr bestimmen und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "Faktor pro Tag → pro Woche (Potenzieren)",
                "2": "Faktor pro Woche → pro Tag (7. Wurzel, TR)",
                "3": "zwei Arten vergleichen, deren Faktoren sich auf verschiedene Zeitspannen beziehen"
              },
              "typeHint": "Zahlfeld mit Rundungstoleranz, leicht mit Formel-Baustein (b_Tag = ⁷√b_Woche)",
              "digital": "gut"
            },
            {
              "id": "expwachs-situation",
              "title": "Wachstumsarten in Sachsituationen erkennen",
              "description": "Beschreibungen den Kategorien linear, exponentiell oder keins von beiden zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "feste Zunahme pro Jahr gegen Verdreifachung pro Stunde",
                "2": "Zunahme um einen festen Prozentsatz ist exponentiell",
                "3": "Zunahme um einen festen Prozentsatz des Anfangswerts ist linear (einfache Zinsen), eigene Beispielsätze einordnen"
              },
              "typeHint": "Zuordnen in drei Gruppen",
              "digital": "gut"
            },
            {
              "id": "expwachs-graph",
              "title": "Graphen exponentiellen Wachstums erkennen und zeichnen",
              "description": "Punkte einer Wertetabelle eintragen, den Graphen exponentiellen Wachstums von Geraden und Parabeln unterscheiden und den Schnittpunkt mit der y-Achse deuten.",
              "coverage": "new",
              "levels": {
                "1": "Graph zu B(n) = 2ⁿ aus vier wählen",
                "2": "vier Tabellen, zwei davon exponentiell, Graphen zuordnen",
                "3": "Punkte einer Tabelle mit Achsenschritt 50 setzen und begründen, warum der y-Achsenabschnitt der Anfangsbestand ist"
              },
              "typeHint": "Punkte im Koordinatensystem setzen bzw. Auswahl aus vier Graphen",
              "digital": "gut"
            },
            {
              "id": "expwachs-fehler",
              "title": "Fehler in Wachstumsformeln finden",
              "description": "Formeln zu Sachtexten prüfen: vertauschte Faktoren, Summe statt Produkt, falscher Anfangswert.",
              "coverage": "new",
              "levels": {
                "1": "Wachstumsfaktor und Anfangswert vertauscht",
                "2": "50 + 3ⁿ statt 50 · 3ⁿ",
                "3": "Faktor bezieht sich auf sechs Wochen, Formel nutzt ihn pro Woche"
              },
              "typeHint": "Richtig/Falsch, Korrektur im Formel-Baustein",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-3-2-prozentuale-wachstumsrate-und-zinseszins",
          "number": "3.2",
          "title": "Prozentuale Wachstumsrate und Zinseszins",
          "blocks": [
            {
              "id": "wrate-faktor-rate",
              "title": "Wachstumsrate und Wachstumsfaktor ineinander umrechnen",
              "description": "Zu einer prozentualen Zunahme den Faktor angeben und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "10 %, 25 %, 3 %",
                "2": "0,5 %, 120 %, Faktor 1,004",
                "3": "Raten über 100 % (Faktor 3,5) und Faktoren wie 1,0025"
              },
              "typeHint": "Tabelle mit Lücken (r % ↔ b)",
              "digital": "gut"
            },
            {
              "id": "wrate-um-auf-faktor",
              "title": "„um“, „auf“ und „Faktor“ unterscheiden",
              "description": "Beschreibungen desselben Wachstums („wächst um 60 %“, „wächst auf 160 %“, „wächst um den Faktor 1,6“) einander zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "Raten unter 100 %",
                "2": "Raten über 100 % („um 200 %“ = Faktor 3)",
                "3": "Ablenker „um den Faktor 2“ gegen „um 2 %“"
              },
              "typeHint": "Zuordnen in Gruppen (je drei gleichwertige Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "wrate-bestand-berechnen",
              "title": "Bestände mit prozentualer Wachstumsrate berechnen",
              "description": "Die explizite Formel mit b = 1 + r/100 aufstellen und Bestände berechnen.",
              "coverage": "new",
              "levels": {
                "1": "ganzzahlige Zeitpunkte, Rate 5 % oder 10 %",
                "2": "Zeitpunkte in anderer Einheit (Rate pro Tag, gefragt nach 36 Stunden)",
                "3": "Rate gesucht, wenn sich der Bestand in n Schritten um einen Prozentsatz verändert hat"
              },
              "typeHint": "Formel-Baustein, dann Zahlfeld mit Rundungstoleranz (TR)",
              "digital": "gut"
            },
            {
              "id": "zinsformel-kapital",
              "title": "Kapital nach n Jahren berechnen",
              "description": "Das Endkapital mit der Zinseszinsformel berechnen und die Zinsen angeben.",
              "coverage": "new",
              "levels": {
                "1": "Laufzeit 2 oder 3 Jahre, Zinssatz 2 % (auch als Tabelle Jahr für Jahr)",
                "2": "Laufzeit 10 Jahre, Zinssatz 1,5 %",
                "3": "Zinsen insgesamt und Anteil der Zinseszinsen daran"
              },
              "typeHint": "Formel-Baustein K(n) = ☐ · ☐^☐, Geldfeld",
              "digital": "gut"
            },
            {
              "id": "zinsformel-zinssatz",
              "title": "Den Zinssatz bestimmen",
              "description": "Aus Anfangskapital, Endkapital und Laufzeit mit der n-ten Wurzel den Zinssatz berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Laufzeit 2 Jahre (Quadratwurzel), glatter Zinssatz",
                "2": "Laufzeit 5 bis 10 Jahre",
                "3": "zwei Anlagen mit verschiedenen Laufzeiten nach dem Zinssatz vergleichen"
              },
              "typeHint": "Umformungskette (: K(0), n-te Wurzel, − 1) mit Lücken, Prozentfeld mit Toleranz (TR)",
              "digital": "gut"
            },
            {
              "id": "zinsformel-anfangskapital",
              "title": "Das Anfangskapital zurückrechnen",
              "description": "Aus Endkapital, Zinssatz und Laufzeit das nötige Startkapital bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Laufzeit 1 oder 2 Jahre",
                "2": "Laufzeit 8 Jahre",
                "3": "Sparziel mit Zinsänderung nach einigen Jahren (zwei Formeln nacheinander)"
              },
              "typeHint": "Geldfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "zinsformel-pruefen",
              "title": "Prüfen, ob gleichbleibend verzinst wurde",
              "description": "Aus einer Folge von Kontoständen die Quotienten bilden und entscheiden, ob ein fester Zinssatz vorliegt.",
              "coverage": "new",
              "levels": {
                "1": "aufeinanderfolgende Jahre, gleichbleibend",
                "2": "ein Jahr weicht ab",
                "3": "Kontostände nur nach 5, 10 und 20 Jahren gegeben (Wurzel über die Zwischenzeit)"
              },
              "typeHint": "Tabelle mit Quotientenzeile, dann Auswahl und ggf. Prozentfeld",
              "digital": "gut"
            },
            {
              "id": "zinsformel-angebote",
              "title": "Geldanlagen vergleichen",
              "description": "Angebote mit verschiedenen Zinssätzen, Laufzeiten oder steigenden Zinssätzen vergleichen und das bessere wählen.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Laufzeit, verschiedene Zinssätze",
                "2": "Stufenzins (jedes Jahr ein anderer Satz) gegen festen Zins",
                "3": "durchschnittlicher Zinssatz einer Stufenanlage (geometrisches Mittel) statt arithmetischem Mittel"
              },
              "typeHint": "Geldfelder, dann Auswahl mit Begründungskärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-3-3-exponentielle-abnahme",
          "number": "3.3",
          "title": "Exponentielle Abnahme",
          "blocks": [
            {
              "id": "expabnahme-faktor",
              "title": "Abnahmefaktor und Abnahmerate bestimmen",
              "description": "Zu „nimmt um r % ab“ bzw. „auf r %“ den Faktor angeben und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "um 10 %, 20 %, 50 %",
                "2": "um 2,5 %, auf 92 %",
                "3": "Faktor 0,35 als Rate deuten, gemischt mit Zunahmen"
              },
              "typeHint": "Tabelle (Rate ↔ Faktor)",
              "digital": "gut"
            },
            {
              "id": "expabnahme-erkennen",
              "title": "Exponentielle Abnahme an Tabellen erkennen",
              "description": "Quotienten bilden und prüfen, ob sie konstant und kleiner als 1 sind; dann rekursive und explizite Formel angeben.",
              "coverage": "new",
              "levels": {
                "1": "Faktor 0,5",
                "2": "Faktor 0,8 oder 0,9, lineare Abnahme als Ablenker",
                "3": "gerundete Messwerte (Schaumhöhe, Abkühlung), Faktor als Mittelwert"
              },
              "typeHint": "Tabelle mit Quotientenzeile, Auswahl, danach Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "expabnahme-berechnen",
              "title": "Bestände bei exponentieller Abnahme berechnen",
              "description": "Mit B(n) = B(0) · (1 − r/100)ⁿ Werte berechnen, auch in anderer Zeiteinheit.",
              "coverage": "new",
              "levels": {
                "1": "ganze Zeitschritte",
                "2": "Rate pro 10 Minuten, gefragt nach 1 Stunde",
                "3": "Rate pro Stunde aus Rate pro 10 Minuten bestimmen und vergleichen"
              },
              "typeHint": "Zahlfeld mit Rundungstoleranz (TR)",
              "digital": "gut"
            },
            {
              "id": "expabnahme-halbwertszeit",
              "title": "Halbwertszeiten ablesen und nutzen",
              "description": "Am Graphen ablesen, wann der Bestand halbiert ist, und mit der Halbwertszeit Bestände nach mehreren Halbwertszeiten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Bestand nach 1, 2, 3 Halbwertszeiten (Halbieren)",
                "2": "Halbwertszeit am Graphen ablesen und prüfen, dass sie überall gleich ist",
                "3": "aus der Halbwertszeit den Faktor pro Jahr bestimmen (b = (1/2)^(1/T), TR)"
              },
              "typeHint": "Graph mit Ablesen (Toleranz) bzw. Tabelle nach Halbwertszeiten",
              "digital": "gut"
            },
            {
              "id": "expabnahme-graph-zuordnen",
              "title": "Graphen und Tabellen von Zu- und Abnahme zuordnen",
              "description": "Graphen den Wertetabellen zuordnen und jeweils Zunahme oder Abnahme begründen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Zunahmen, zwei Abnahmen, deutlich verschieden",
                "2": "lineare und exponentielle Abnahme gemischt",
                "3": "Gemeinsamkeiten und Unterschiede als Satzkarten den Arten zuordnen"
              },
              "typeHint": "Zuordnen (Graph ↔ Tabelle), dann Auswahl",
              "digital": "gut"
            },
            {
              "id": "expabnahme-fehler",
              "title": "Fehler bei Abnahmeformeln finden",
              "description": "Typische Fehler erkennen: Faktor 0,15 statt 0,85 bei „um 15 %“, falsche rekursive Formel.",
              "coverage": "new",
              "levels": {
                "1": "Rate statt Faktor eingesetzt",
                "2": "B(n) = B(n − 1) − 0,15 (Abnahme um feste Menge statt Prozent)",
                "3": "Wirkung mehrerer Maßnahmen mit Wachstum dazwischen beurteilen"
              },
              "typeHint": "Richtig/Falsch, Korrektur im Formel-Baustein",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-3-4-exponentialfunktionen",
          "number": "3.4",
          "title": "Exponentialfunktionen",
          "blocks": [
            {
              "id": "expfkt-eigenschaften",
              "title": "Eigenschaften von f(x) = bˣ angeben",
              "description": "Schnittpunkt S(0 | 1), steigend oder fallend, Asymptote und Lage in den Quadranten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "b = 2 bzw. b = 0,5",
                "2": "Ordnen nach der Steilheit („je größer b, desto …“)",
                "3": "Spiegelung an der y-Achse ((1/b)ˣ), Funktionswert bei x + 2 aus f(x) bestimmen (Faktor b²)"
              },
              "typeHint": "Lückentext mit Auswahl (steigend / fallend) und Zahlfeldern",
              "digital": "gut"
            },
            {
              "id": "expfkt-basis-punkt",
              "title": "Die Basis aus einem Punkt bestimmen",
              "description": "Ohne Rechnung entscheiden, ob Zu- oder Abnahme vorliegt, und dann die Basis b aus einem Punkt P(x | y) des Graphen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "P(2 | 9), P(3 | 8)",
                "2": "P(−2 | 1/9), P(−3 | 27)",
                "3": "P(4 | 2,0736) mit TR (vierte Wurzel)"
              },
              "typeHint": "Auswahl, dann Zahlfeld (ohne TR in leicht und mittel)",
              "digital": "gut"
            },
            {
              "id": "expfkt-graph-zuordnen",
              "title": "Funktionsgleichungen und Graphen zuordnen",
              "description": "Mehrere Exponentialfunktionen den Graphen zuordnen und begründen.",
              "coverage": "new",
              "levels": {
                "1": "bˣ mit zwei Zunahmen und zwei Abnahmen",
                "2": "a · bˣ mit negativem a",
                "3": "a · bˣ + c mit verschiedenen Asymptoten"
              },
              "typeHint": "Zuordnen (Gleichung ↔ Graph)",
              "digital": "gut"
            },
            {
              "id": "expfkt-skizzieren",
              "title": "Graphen von Exponentialfunktionen skizzieren",
              "description": "Aus Schnittpunkt mit der y-Achse, einem weiteren Punkt und der Asymptote den Graphen skizzieren, ohne Wertetabelle.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 2ˣ, f(x) = 0,5ˣ",
                "2": "f(x) = 3 · 2ˣ, f(x) = −0,5ˣ",
                "3": "f(x) = 2ˣ − 3, f(x) = 0,25ˣ + 2 (ohne TR)"
              },
              "typeHint": "Graph ziehen (zwei Anfasser: Punkt auf der y-Achse und Punkt bei x = 1, Asymptote als verschiebbare Linie; keine Werteanzeige, Prüfung mit Toleranz)",
              "digital": "gut"
            },
            {
              "id": "expfkt-streckung",
              "title": "Streckung und Spiegelung durch den Faktor a beschreiben",
              "description": "Die Wirkung von a in f(x) = a · bˣ auf den Graphen (Streckung, Stauchung, Spiegelung an der x-Achse) und den Schnittpunkt S(0 | a) angeben.",
              "coverage": "new",
              "levels": {
                "1": "S(0 | a) angeben",
                "2": "a aus einer Wertetabelle bestimmen (Vergleich mit 2ˣ)",
                "3": "prüfen, ob eine Tabelle zu einer Funktion a · bˣ gehört, und die Gleichung angeben"
              },
              "typeHint": "Lückentext mit Auswahl und Zahlfeldern, mittel mit Streckfaktor aus Wertetabelle",
              "digital": "gut"
            },
            {
              "id": "expfkt-verschiebung",
              "title": "Verschiebung durch c beschreiben",
              "description": "Die Asymptote y = c und den Schnittpunkt S(0 | a + c) angeben und Punkte auf dem Graphen prüfen.",
              "coverage": "new",
              "levels": {
                "1": "f(x) = 2ˣ + 4",
                "2": "f(x) = 3 · 0,5ˣ − 2",
                "3": "Aussage „f(1) = b + c“ allgemein prüfen, mehrere Punkte testen"
              },
              "typeHint": "Zahlfelder, Auswahl (Punkt liegt auf dem Graphen ja / nein)",
              "digital": "gut"
            },
            {
              "id": "expfkt-parameter-ablesen",
              "title": "Funktionsgleichungen aus Angaben aufstellen",
              "description": "Aus Asymptote, Schnittpunkt mit der y-Achse und einem weiteren Punkt die Gleichung f(x) = a · bˣ + c angeben.",
              "coverage": "new",
              "levels": {
                "1": "c = 0, S und f(1) gegeben",
                "2": "Asymptote y = 2, S(0 | 5), f(1) = 11",
                "3": "Angaben aus einem Graphen ablesen; Sachsituation (Abkühlen auf Raumtemperatur)"
              },
              "typeHint": "Formel-Baustein „f(x) = ☐ · ☐ˣ + ☐“ (Vorzeichen-Taste)",
              "digital": "gut"
            },
            {
              "id": "expfkt-zwei-punkte",
              "title": "Gleichung aus zwei Punkten bestimmen",
              "description": "Aus zwei Punkten des Graphen von f(x) = a · bˣ zuerst b über den Quotienten, dann a bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Punkte bei x = 0 und x = 1 (ohne TR)",
                "2": "Punkte bei x = 1 und x = 3 (Quadratwurzel, ohne TR)",
                "3": "Punkte bei x = 2 und x = 7 (TR), Sachdaten"
              },
              "typeHint": "Umformungskette mit Lücken (Quotient, Wurzel), dann Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "expfkt-parameter-wirkung",
              "title": "Die Wirkung von Parametern beschreiben",
              "description": "Beschreiben, wie sich Graph, Asymptote und Schnittpunkt verändern, wenn a, b, c oder eine Verschiebung in x-Richtung (bˣ⁻ᵈ) variiert wird.",
              "coverage": "new",
              "levels": {
                "1": "nur c variiert",
                "2": "a variiert, auch negativ",
                "3": "Verschiebung in x-Richtung als Streckung deuten (2ˣ⁻³ = 1/8 · 2ˣ)"
              },
              "typeHint": "Parameter-Regler ohne Zahlanzeige mit Vorher-Nachher-Graph, dann Satzkarten zuordnen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-3-5-wachstumsvorgaenge-modellieren",
          "number": "3.5",
          "title": "Wachstumsvorgänge modellieren",
          "blocks": [
            {
              "id": "wmodell-art-zuordnen",
              "title": "Wachstumsmodelle Situationen zuordnen",
              "description": "Zu Sachsituationen und Datenbildern das passende Modell wählen: exponentiell, exponentielle Abnahme, begrenzt, linear.",
              "coverage": "new",
              "levels": {
                "1": "drei deutlich verschiedene Verläufe",
                "2": "begrenztes Wachstum von oben und von unten",
                "3": "S-förmiger Verlauf passt zu keinem der Modelle vollständig (Auswahl „nur abschnittsweise“)"
              },
              "typeHint": "Zuordnen (Situation ↔ Diagramm ↔ Modellname)",
              "digital": "gut"
            },
            {
              "id": "wmodell-begrenzt-erkennen",
              "title": "Begrenztes Wachstum an Tabellen erkennen",
              "description": "Die Differenzen zur Grenze bilden und prüfen, ob sie mit festem Faktor abnehmen.",
              "coverage": "new",
              "levels": {
                "1": "Grenze gegeben, Faktor 0,5",
                "2": "Annäherung von oben, Faktor 0,8",
                "3": "Grenze selbst aus den Daten vermuten"
              },
              "typeHint": "Tabelle mit Differenzzeile und Quotientenzeile, Auswahl",
              "digital": "gut"
            },
            {
              "id": "wmodell-begrenzt-gleichung",
              "title": "Gleichungen für begrenztes Wachstum aufstellen",
              "description": "Mit Grenze S, Anfangswert f(0) und Faktor b die Gleichung f(x) = S − (S − f(0)) · bˣ angeben.",
              "coverage": "new",
              "levels": {
                "1": "S, f(0) und b direkt gegeben",
                "2": "b aus f(0) und f(1) bestimmen",
                "3": "Differenz nimmt um r % ab und f(0) liegt über S (Abkühlen eines heißen Getränks)"
              },
              "typeHint": "Formel-Baustein mit Lücken für S, (S − f(0)) und b",
              "digital": "gut"
            },
            {
              "id": "wmodell-begrenzt-graph",
              "title": "Graphen begrenzten Wachstums deuten",
              "description": "Gleichungen den Graphen zuordnen, Grenze und Anfangswert ablesen und Werte im Sachkontext deuten.",
              "coverage": "new",
              "levels": {
                "1": "Grenze und Startwert ablesen",
                "2": "vier Gleichungen mit gleicher Grenze, verschiedenen Faktoren zuordnen",
                "3": "Zeitpunkt ablesen, an dem ein Wert erstmals überschritten wird, und mit der Gleichung prüfen (TR)"
              },
              "typeHint": "Zuordnen bzw. Graph mit Ablesen (Toleranz)",
              "digital": "gut"
            },
            {
              "id": "wmodell-ueberlagerung-rekursiv",
              "title": "Überlagertes Wachstum rekursiv berechnen",
              "description": "Mit B(n) = b · B(n − 1) + c (Sparplan mit Einzahlung, Medikament mit Abbau und Nachgabe) die Bestände Schritt für Schritt berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Formel gegeben, drei Schritte (TR)",
                "2": "Formel aus Sachtext (2 % Zinsen und 500 € Einzahlung pro Jahr)",
                "3": "Abnahme mit Nachgabe (10 % Abbau, 5 mg Nachgabe pro Stunde), zeigen, dass die Quotienten nicht konstant sind"
              },
              "typeHint": "Tabelle mit Lücken, Formel-Baustein für die rekursive Formel",
              "digital": "gut"
            },
            {
              "id": "wmodell-ueberlagerung-parameter",
              "title": "Parameter der Überlagerung bestimmen",
              "description": "Aus einer Tabelle bei bekanntem b die Konstante c bzw. bei bekanntem c den Faktor b bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "c gesucht, b ganzzahlig",
                "2": "b gesucht, c gegeben",
                "3": "fehlerhafte Formel zu einer Tabelle erkennen (Zeitschritte nicht gleich lang)"
              },
              "typeHint": "Zahlfeld, Kontrolle durch Einsetzen in die Tabelle",
              "digital": "gut"
            },
            {
              "id": "wmodell-grenze-iterativ",
              "title": "Die Grenze bei überlagertem Wachstum bestimmen",
              "description": "Erkennen, dass sich B(n) = b · B(n − 1) + c mit 0 < b < 1 einem festen Wert nähert, und die Grenze G als Wert bestimmen, der sich nicht mehr ändert (G = b · G + c).",
              "coverage": "new",
              "levels": {
                "1": "Grenze aus einer langen Tabelle ablesen",
                "2": "G aus G = b · G + c berechnen (b = 0,5; c = 10)",
                "3": "Einfluss des Startwerts beschreiben (Annäherung von oben oder unten), Grenze zu einer Sachsituation deuten"
              },
              "typeHint": "Tabellenblatt-Ansicht mit vielen Schritten (Anzeige), dann Gleichungsfeld und Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "wmodell-tabellenkalkulation",
              "title": "Wachstumsprozesse mit einer Tabellenkalkulation simulieren",
              "description": "Die Formel für die nächste Zelle angeben (etwa =B2*1,08+20) und aus der Simulation Aussagen ablesen.",
              "coverage": "new",
              "levels": {
                "1": "richtige Formel aus drei wählen",
                "2": "Formel für B3 eintippen",
                "3": "ab welchem Schritt wird eine Schwelle überschritten, Veränderung eines Parameters vorhersagen"
              },
              "typeHint": "Tabellenblatt-Ansicht mit Formelfeld (geprüft durch Auswertung), dann Zahlfeld",
              "digital": "eingeschränkt (Arbeit mit echter Tabellenkalkulation bleibt am Rechner; in der App vereinfachtes Tabellenblatt)"
            },
            {
              "id": "wmodell-bewerten",
              "title": "Modelle beurteilen",
              "description": "Entscheiden, für welchen Zeitraum ein Modell passt, und Grenzen eines Modells begründen.",
              "coverage": "new",
              "levels": {
                "1": "exponentielles Modell sagt unrealistisch große Werte voraus",
                "2": "zwei Modelle für zwei Zeiträume (erst exponentiell, dann begrenzt)",
                "3": "Prognosen aus zwei Modellen vergleichen und die Abweichung deuten"
              },
              "typeHint": "Auswahl mit Begründungskärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-3-6-exponentialgleichungen-und-logarithmus",
          "number": "3.6",
          "title": "Exponentialgleichungen und Logarithmus",
          "blocks": [
            {
              "id": "logarithmus-definition",
              "title": "Logarithmus und Potenz ineinander umschreiben",
              "description": "x = log_b(a) als bˣ = a schreiben und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "log₂(8) = 3 ↔ 2³ = 8",
                "2": "log₁₀(0,01) = −2, log₅(1) = 0",
                "3": "log_b(a) mit Bruch- oder Wurzelwerten (log₄(2) = 1/2)"
              },
              "typeHint": "Formel-Baustein mit Lücken (Basis, Exponent, Potenzwert)",
              "digital": "gut"
            },
            {
              "id": "logarithmus-kopf",
              "title": "Logarithmen im Kopf bestimmen",
              "description": "Einfache Logarithmen ohne Taschenrechner über die passende Potenz bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "log₂(32), log₃(81), log₁₀(1000)",
                "2": "log₂(1/8), log₁₀(0,001), log₇(7)",
                "3": "log₄(8), log₉(3), log₀,₅(16)"
              },
              "typeHint": "Zahlfeld bzw. Bruchfeld (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "logarithmus-taschenrechner",
              "title": "Logarithmen mit dem Taschenrechner berechnen",
              "description": "log_b(a) berechnen, sinnvoll runden und durch Potenzieren prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Ergebnis ganzzahlig, Probe",
                "2": "auf Hundertstel runden",
                "3": "nur lg vorhanden: log_b(a) = lg(a)/lg(b) nutzen"
              },
              "typeHint": "Zahlfeld mit Rundungstoleranz (eigener Taschenrechner mit log-Taste), Probe als Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "logarithmus-ordnen",
              "title": "Logarithmen der Größe nach ordnen",
              "description": "Logarithmen ohne Taschenrechner abschätzen und ordnen.",
              "coverage": "new",
              "levels": {
                "1": "gleiche Basis, verschiedene Werte",
                "2": "gleicher Wert, verschiedene Basen (log₂(256), log₄(256), log₁₆(256))",
                "3": "Einschachteln zwischen ganzen Zahlen (3 < log₂(10) < 4)"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "expgl-grafisch",
              "title": "Exponentialgleichungen grafisch lösen",
              "description": "Die Lösung von bˣ = r als x-Koordinate des Schnittpunkts mit der Geraden y = r ablesen.",
              "coverage": "new",
              "levels": {
                "1": "2ˣ = 8 (ganzzahlig)",
                "2": "3ˣ = 7 (Näherung ablesen)",
                "3": "5 − 2ˣ = 3 bzw. Gleichung mit zwei Exponentialfunktionen, passende Grafik wählen"
              },
              "typeHint": "Graph mit waagerechter Geraden, Zahlfeld mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "expgl-loesen",
              "title": "Exponentialgleichungen mit dem Logarithmus lösen",
              "description": "Die Gleichung auf die Form bˣ = r bringen und dann logarithmieren.",
              "coverage": "new",
              "levels": {
                "1": "5ˣ = 125 (ohne TR), 2ˣ = 20 (TR)",
                "2": "4 · 1,5ˣ = 30",
                "3": "120 + 5 · 2ˣ = 440, 2ˣ⁺³ = 40, 0,5ˣ⁻² = 1/32"
              },
              "typeHint": "Umformungskette (Rechenbefehle inklusive „log_b“), Ergebnis mit Rundungstoleranz",
              "digital": "gut"
            },
            {
              "id": "expgl-sachaufgaben",
              "title": "Zeitpunkte in Wachstumsprozessen berechnen",
              "description": "Verdopplungszeit, Halbwertszeit oder den Zeitpunkt berechnen, zu dem ein Bestand eine Schwelle erreicht.",
              "coverage": "new",
              "levels": {
                "1": "Verdopplungszeit bei 5 % Wachstum pro Jahr",
                "2": "wann werden 10 % des Anfangsbestands unterschritten",
                "3": "Zeitpunkt, an dem zwei Bestände gleich groß sind (zwei Exponentialfunktionen)"
              },
              "typeHint": "Gleichungsfeld (Modellgleichung), dann Zahlfeld mit Toleranz und Antwortsatz-Lücke",
              "digital": "gut"
            },
            {
              "id": "logarithmus-regeln",
              "title": "Rechenregeln für Logarithmen prüfen",
              "description": "Entscheiden, welche Gleichungen mit Logarithmen stimmen (Produkt, Quotient, Potenz), und fehlende Werte ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "log(a · b) = log(a) + log(b) mit Zahlen prüfen",
                "2": "Potenzregel log(aⁿ) = n · log(a)",
                "3": "falsche Regeln (log(a + b), log(a)/log(b)) widerlegen"
              },
              "typeHint": "Richtig/Falsch je Gleichung, danach Lücken",
              "digital": "gut"
            },
            {
              "id": "expgl-fehler",
              "title": "Fehler beim Lösen von Exponentialgleichungen finden",
              "description": "Vorgerechnete Lösungen prüfen: Faktor vor der Potenz nicht zuerst abgetrennt, Logarithmus falsch angewendet.",
              "coverage": "new",
              "levels": {
                "1": "2 · 3ˣ = 18 als 6ˣ = 18 gerechnet",
                "2": "Summand vor dem Logarithmieren nicht abgezogen",
                "3": "log einer Summe gliedweise gebildet"
              },
              "typeHint": "fehlerhafte Zeile antippen, Korrektur im Formel-Baustein",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-streifzug-regression",
          "number": "",
          "title": "Streifzug: Regression",
          "blocks": [
            {
              "id": "expreg-modell-waehlen",
              "title": "Ein passendes Modell für Messwerte wählen",
              "description": "Anhand einer Tabelle oder Punktwolke begründet entscheiden, welcher Funktionstyp die Daten am besten beschreibt.",
              "coverage": "new",
              "levels": {
                "1": "deutlich linear gegen deutlich exponentiell",
                "2": "begrenztes Wachstum mit erkennbarer Grenze",
                "3": "vier Gleichungen zu einer Tabelle, passende durch Einsetzen von zwei Werten finden"
              },
              "typeHint": "Auswahl mit Begründungskärtchen, Punktwolke im Koordinatensystem",
              "digital": "gut"
            },
            {
              "id": "expreg-schritte-ordnen",
              "title": "Schritte einer Regression bei begrenztem Wachstum ordnen",
              "description": "Grenze wählen, Differenzen bilden, Exponential-Regression der Differenzen, Rückrechnen.",
              "coverage": "new",
              "levels": {
                "1": "vier Schritte",
                "2": "sechs Schritte",
                "3": "sechs Schritte mit einem überflüssigen Kärtchen"
              },
              "typeHint": "Sortieren (Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "expreg-anpassen",
              "title": "Eine Kurve an Messwerte anpassen",
              "description": "Den Graphen einer Modellfunktion durch Ziehen so an eine Punktwolke anpassen, dass er möglichst gut passt, und danach die Parameter aus zwei Punkten bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "exponentielles Wachstum, wenig Streuung",
                "2": "exponentielle Abnahme mit Streuung",
                "3": "begrenztes Wachstum, Grenze zuerst festlegen"
              },
              "typeHint": "Graph ziehen (Anfasser, keine Parameteranzeige; Prüfung über mittlere Abweichung mit Toleranz), dann Formel-Baustein",
              "digital": "eingeschränkt (die Regression selbst läuft in GeoGebra auf dem eigenen Gerät; in der App Anpassung per Hand)"
            },
            {
              "id": "expreg-ergebnis-exponentiell",
              "title": "Exponentielle Regression mit GeoGebra durchführen und eintragen",
              "description": "Zu einer Datentabelle in GeoGebra eine exponentielle Regression durchführen, a und b von f(x) = a · bˣ eintragen und das Modell für eine Vorhersage nutzen.",
              "coverage": "new",
              "levels": {
                "1": "5 Wertepaare exponentiellen Wachstums, a und b auf zwei Nachkommastellen",
                "2": "exponentielle Abnahme mit Streuung, Wert zu einem späteren Zeitpunkt vorhersagen",
                "3": "Zeitachse erst umrechnen (Jahreszahlen → Jahre seit Beobachtungsbeginn), dann Regression, Wachstumsrate in Prozent angeben"
              },
              "typeHint": "Regressionsergebnis eintragen (Datentabelle in der Aufgabe, Parameterfelder „f(x) = ☐ · ☐ˣ“ mit Toleranz bzw. Rundungsvorgabe), danach Zahlfeld mit Toleranz",
              "digital": "eingeschränkt (die Regression rechnen die Kinder in GeoGebra auf dem eigenen Gerät; die App prüft nur das eingetragene Ergebnis)"
            },
            {
              "id": "expreg-ergebnis-vergleichen",
              "title": "Lineare und exponentielle Regression vergleichen",
              "description": "Für dieselben Daten in GeoGebra eine lineare und eine exponentielle Regression durchführen, beide Gleichungen eintragen und begründet das passendere Modell wählen.",
              "coverage": "new",
              "levels": {
                "1": "deutlich exponentielle Daten",
                "2": "beide Modelle passen im Messbereich ähnlich gut, Vorhersagen weit außerhalb vergleichen",
                "3": "begrenztes Wachstum – Grenze vorgegeben, Regression der Differenzen zur Grenze durchführen, Parameter eintragen und zurückrechnen"
              },
              "typeHint": "Regressionsergebnis eintragen (zwei Zeilen „f(x) = ☐x + ☐“ und „g(x) = ☐ · ☐ˣ“ mit Toleranz), danach Auswahl mit Begründungskärtchen",
              "digital": "eingeschränkt (Regression in GeoGebra auf dem eigenen Gerät; die App prüft die eingetragenen Parameter)"
            },
            {
              "id": "expreg-beurteilen",
              "title": "Ergebnisse einer Regression beurteilen",
              "description": "Vorgegebene Regressionsergebnisse (Gleichung und Graph) prüfen und den gewählten Modelltyp beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "lineare Regression für deutlich gekrümmte Daten",
                "2": "exponentielle Regression für Daten, die sich einer Grenze nähern",
                "3": "passendes Modell und fehlerhafte Datenübertragung unterscheiden"
              },
              "typeHint": "Auswahl mit Begründungskärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-3-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-exp-seerosen",
              "title": "Seerosen",
              "description": "Wachstum rückwärts denken: Wann war der Teich halb, zu einem Viertel oder zu einem Achtel bedeckt, und was ändert sich bei mehr Seerosen?",
              "coverage": "new",
              "levels": {
                "1": "Verdopplung, halb voll und Bruchteile, Fehlvorstellung „halb nach halber Zeit“",
                "2": "Prozent einige Tage davor, mehr Seerosen zu Beginn, halb voll",
                "3": "Verdreifachung, Tag mit einem Drittel und mit einem kleineren Anteil"
              },
              "typeHint": "Zahlenlücken, Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-exp-ueberholt",
              "title": "Wer überholt wen?",
              "description": "Eine Anlage mit festem Zuwachs und eine mit Prozenten vergleichen und das Jahr bestimmen, ab dem die prozentuale Anlage vorn liegt.",
              "coverage": "new",
              "levels": {
                "1": "gleicher Start, Tabelle und Jahr des Überholens",
                "2": "dazu die Erklärung durch Auswahl",
                "3": "die prozentuale Anlage startet niedriger"
              },
              "typeHint": "Tabelle mit Geldlücken (Taschenrechner), Zahlenlücke, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-exp-plusminus",
              "title": "Plus 50 Prozent, minus 50 Prozent",
              "description": "Anstieg und Fallen um denselben Prozentsatz hintereinander, den Rückweg bestimmen und erklären, warum der Grundwert wechselt.",
              "coverage": "new",
              "levels": {
                "1": "erst plus, dann minus, Gesamtveränderung in Prozent",
                "2": "nach −q % wieder auf den alten Preis, Warum-Frage",
                "3": "drei Jahre plus, drei Jahre minus"
              },
              "typeHint": "Zahlenlücken (auch negativ), Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-exp-72",
              "title": "Die 72er-Regel",
              "description": "Die Faustregel für die Verdopplungszeit mit der genauen Rechnung vergleichen, ihre Grenzen finden und verstehen, woher die Zahl 72 kommt.",
              "coverage": "new",
              "levels": {
                "1": "drei Zinssätze, Faustregel und genaue Zeit",
                "2": "drei Zinssätze, dazu die Probe mit dem Wachstumsfaktor",
                "3": "100 · ln(2), warum 72, wo die Regel versagt"
              },
              "typeHint": "Tabelle mit Zahlenlücken (Taschenrechner), Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-exp-kurve",
              "title": "Die Kurve durch zwei Punkte",
              "description": "Aus zwei Punkten die Basis b einer Exponentialfunktion bestimmen und den Graphen zeichnen.",
              "coverage": "new",
              "levels": {
                "1": "ein Punkt auf der y-Achse, b > 1",
                "2": "b < 1, keiner der Punkte auf der y-Achse, erst b und a",
                "3": "b größer oder kleiner als 1, Punkte bei x = 1 und x = 3"
              },
              "typeHint": "Zahlenlücke, Kurve zeichnen (Exponentialgraph mit zwei Anfassern)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-exp-algenbluete",
              "title": "Spiel: Algenblüte",
              "description": "Im See wachsen die Algen jede Woche um denselben Prozentsatz. Plane für 12 Wochen Maßnahmen (Filter und Nährstoffsperre, ab der mittleren Stufe auch ein Sonnensegel), damit es nach Woche 12 nicht zu viele Algen sind. Ab der mittleren Stufe kommen die Punkte nur Woche für Woche dazu: Was lohnt sich wann?",
              "coverage": "new",
              "levels": {
                "1": "Filter und Nährstoffsperre, Vorschau der Kurve beim Planen",
                "2": "zusätzlich Sonnensegel, 3 neue Punkte je Woche, Sonnensegel erst ab Woche 4, ohne Vorschau (selbst rechnen mit Taschenrechner)",
                "3": "knappes Budget und ein Höchstwert, der in jeder Woche gilt"
              },
              "typeHint": "Spiel (Maßnahmen auf Wochen legen, Kurve im Diagramm, Wachstumsfaktor und Rate selbst rechnen), allein am Tablet",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-exp-mal-tausend",
              "title": "Spiel: Mal-Tausend",
              "description": "Start bei 1. Abwechselnd mit einer Zahl von 2 bis 9 multiplizieren. Wer zuerst mindestens 1000 erreicht, gewinnt. Im Kern ein Strategiespiel mit Wachstumsnachspann: Danach vier Fragen zu Sofortsieg, sicherer Zahl, Zügen mit ·9 und Verdopplungen.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Faktor antippen), gegen die App oder zu zweit an zwei Tablets, mit Entdeckung nach dem Spiel",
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
      "id": "k10-kapitel-4",
      "number": "4",
      "title": "Kreisberechnungen",
      "sections": [
        {
          "id": "k10-4-1-umfang-eines-kreises",
          "number": "4.1",
          "title": "Umfang eines Kreises",
          "blocks": [
            {
              "id": "kreisumfang-pi-naeherung",
              "title": "Die Kreiszahl π über Vielecke annähern",
              "description": "Umfänge regelmäßiger n-Ecke im Einheitskreis berechnen bzw. aus einer Tabelle ablesen und erkennen, dass sie sich mit wachsendem n einem festen Wert nähern.",
              "coverage": "new",
              "levels": {
                "1": "Sechseck im Kreis (Seite = Radius), Umfang 6r mit 2πr vergleichen",
                "2": "Tabelle für n = 12, 24, 48 mit Formel u = 2 · n · r · sin(180°/n) fortsetzen",
                "3": "umbeschriebene n-Ecke ergänzen, π zwischen zwei Werten einschachteln"
              },
              "typeHint": "Tabelle (n, Seitenlänge, Umfang) mit Lücken; Figur mit einbeschriebenem n-Eck; TR",
              "digital": "gut"
            },
            {
              "id": "kreisumfang-berechnen",
              "title": "Den Umfang eines Kreises berechnen",
              "description": "Den Umfang aus Radius oder Durchmesser berechnen und sinnvoll runden.",
              "coverage": "new",
              "levels": {
                "1": "Durchmesser gegeben",
                "2": "Radius gegeben, verschiedene Einheiten",
                "3": "Maße aus einer Karo-Zeichnung ablesen, Ergebnis in anderer Einheit"
              },
              "typeHint": "Zahlfeld mit Einheit und Rundungstoleranz (TR); Kreisfigur mit Maßangabe",
              "digital": "gut"
            },
            {
              "id": "kreisumfang-rueckwaerts",
              "title": "Radius und Durchmesser aus dem Umfang berechnen",
              "description": "Die Formel nach d oder r umstellen und berechnen.",
              "coverage": "new",
              "levels": {
                "1": "d aus u",
                "2": "r aus u, Einheiten umrechnen",
                "3": "Umfang eines Baumstamms in cm → Durchmesser in m"
              },
              "typeHint": "Umformungskette mit Lücken, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kreisumfang-zuordnen",
              "title": "Radius, Durchmesser und Umfang zusammenstellen",
              "description": "Kärtchen mit Radien, Durchmessern und Umfängen zu Dreiergruppen desselben Kreises ordnen.",
              "coverage": "new",
              "levels": {
                "1": "drei Kreise, ganzzahlige Radien",
                "2": "vier Kreise, gerundete Umfänge",
                "3": "fünf Kreise mit Ablenkerkärtchen (u = πr)"
              },
              "typeHint": "Zuordnen in Gruppen (Radius – Durchmesser – Umfang)",
              "digital": "gut"
            },
            {
              "id": "kreisumfang-ueberschlag",
              "title": "Umfänge überschlagen und Aussagen prüfen",
              "description": "Mit π ≈ 3 überschlagen und Behauptungen zu Kreisumfängen beurteilen.",
              "coverage": "new",
              "levels": {
                "1": "Überschlag für d = 20 cm",
                "2": "Aussagen mit verwechseltem Radius und Durchmesser",
                "3": "Seil um den Äquator um 1 m verlängert – wie groß ist der Abstand? (Zunahme des Radius unabhängig vom Kreis)"
              },
              "typeHint": "Auswahl des besten Überschlags bzw. Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "kreisumfang-sachaufgaben",
              "title": "Sachaufgaben zum Kreisumfang lösen",
              "description": "Räder und Umdrehungen, Laufbahnen aus Rechteck und Halbkreisen, kreisförmige Wege.",
              "coverage": "new",
              "levels": {
                "1": "Weg bei einer Umdrehung eines Rades",
                "2": "Anzahl der Umdrehungen für eine Strecke",
                "3": "Geschwindigkeit aus Umdrehungen pro Minute (Einheitenwechsel)"
              },
              "typeHint": "Zahlfeld mit Einheit (TR), leicht mit Zwischenschritt",
              "digital": "gut"
            },
            {
              "id": "kreisumfang-boegen",
              "title": "Längen von Linien aus Kreisbögen berechnen",
              "description": "Linien aus Halb- und Viertelkreisbögen (Spiralen, Wellenlinien) berechnen.",
              "coverage": "new",
              "levels": {
                "1": "zwei Halbkreisbögen",
                "2": "Wellenlinie aus Halbkreisen verschiedener Größe",
                "3": "Spirale aus Halbkreisen mit wachsendem Radius"
              },
              "typeHint": "Figur auf Karo mit Kreisbögen (Anzeige), Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "kreisumfang-fehler",
              "title": "Fehler bei Umfangsberechnungen finden",
              "description": "Rechnungen mit vertauschtem Radius und Durchmesser oder falscher Formel prüfen.",
              "coverage": "new",
              "levels": {
                "1": "u = π · r gerechnet",
                "2": "2 · Radius als Weg um die Erde",
                "3": "Schnurlänge beim Kreisen mit Radius und Umlaufweg verwechselt"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Zahlfeld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-4-2-flaecheninhalt-eines-kreises",
          "number": "4.2",
          "title": "Flächeninhalt eines Kreises",
          "blocks": [
            {
              "id": "kreisflaeche-schaetzen",
              "title": "Kreisflächen schätzen und einschachteln",
              "description": "Den Flächeninhalt über Kästchenzählen oder zwischen einbeschriebenem und umbeschriebenem Quadrat abschätzen.",
              "coverage": "new",
              "levels": {
                "1": "Kreis zwischen zwei Quadraten (2r² < A < 4r²)",
                "2": "Kästchen zählen, Ergebnis mit πr² vergleichen",
                "3": "einbeschriebenes Sechseck als untere Schranke berechnen"
              },
              "typeHint": "Kreis auf Karo (Anzeige), zwei Zahlfelder für untere und obere Schranke bzw. Auswahl",
              "digital": "gut"
            },
            {
              "id": "kreisflaeche-berechnen",
              "title": "Den Flächeninhalt eines Kreises berechnen",
              "description": "A aus Radius oder Durchmesser berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Radius gegeben",
                "2": "Durchmesser gegeben (Hälfte zuerst)",
                "3": "Radius aus einer Karo-Zeichnung, Ergebnis in m² bzw. km²"
              },
              "typeHint": "Zahlfeld mit Einheit (TR), Kreisfigur mit Maß",
              "digital": "gut"
            },
            {
              "id": "kreisflaeche-rueckwaerts",
              "title": "Radius aus dem Flächeninhalt bestimmen",
              "description": "A = πr² nach r umstellen; nur die positive Lösung ist sinnvoll.",
              "coverage": "new",
              "levels": {
                "1": "A = 314 cm² (≈ 100π)",
                "2": "beliebige Werte, Durchmesser gesucht",
                "3": "Reichweite eines Senders zu gegebener Versorgungsfläche"
              },
              "typeHint": "Umformungskette (: π, Wurzel), Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kreisflaeche-aus-umfang",
              "title": "Flächeninhalt aus dem Umfang berechnen",
              "description": "Aus dem Umfang zuerst den Radius, dann den Flächeninhalt bestimmen und fehlende Kreisgrößen in einer Tabelle ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "eine Größe gegeben, eine gesucht",
                "2": "je Spalte eine andere Größe gegeben",
                "3": "Seil fester Länge als Kreis ausgelegt, eingeschlossene Fläche"
              },
              "typeHint": "Tabelle (d, r, u, A) mit Lücken (TR)",
              "digital": "gut"
            },
            {
              "id": "kreisflaeche-veraenderung",
              "title": "Veränderungen von Umfang und Fläche beschreiben",
              "description": "Beschreiben, wie sich Umfang und Flächeninhalt ändern, wenn der Radius verdoppelt, verdreifacht oder halbiert wird.",
              "coverage": "new",
              "levels": {
                "1": "Radius verdoppelt",
                "2": "Radius gedrittelt, Umfang halbiert",
                "3": "Pizza mit doppelter Fläche – um welchen Faktor größerer Durchmesser (√2)"
              },
              "typeHint": "Lückentext mit Faktor-Feldern (Umfang · ☐, Fläche · ☐), Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "kreisring-flaeche",
              "title": "Flächeninhalte von Kreisringen berechnen",
              "description": "A = π(r₁² − r₂²) nutzen, auch aus Außendurchmesser und Wandstärke.",
              "coverage": "new",
              "levels": {
                "1": "beide Radien gegeben",
                "2": "Außendurchmesser und Ringbreite gegeben",
                "3": "Anteil des Rings an der Gesamtfläche in Prozent (Zielscheibe, Verkehrszeichen)"
              },
              "typeHint": "Kreisring-Figur (Anzeige), Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kreisflaeche-zusammengesetzt",
              "title": "Zusammengesetzte Figuren mit Kreisteilen berechnen",
              "description": "Umfang und Flächeninhalt von Figuren aus Rechtecken, Quadraten, Halb- und Viertelkreisen bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Rechteck mit aufgesetztem Halbkreis",
                "2": "Quadrat mit ausgeschnittenem Viertelkreis",
                "3": "Kleeblatt aus Quadrat und vier Halbkreisen, Term in r angeben (Term-Feld)"
              },
              "typeHint": "Figur auf Karo mit Kreisteilen (Anzeige, Teilflächen gefärbt), Zahlfelder, leicht mit Zwischenschritten",
              "digital": "gut"
            },
            {
              "id": "kreisflaeche-sachaufgaben",
              "title": "Sachaufgaben zur Kreisfläche lösen",
              "description": "Preis pro Fläche vergleichen, Materialbedarf und Anteile berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Stoffbedarf für eine runde Decke",
                "2": "Welche Pizzagröße ist pro Euro günstiger?",
                "3": "Anteil eines Kreises an einer rechteckigen Rasenfläche in Prozent"
              },
              "typeHint": "Zahlfelder mit Einheit, Auswahl (TR)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-4-3-kreisausschnitt-kreisbogen",
          "number": "4.3",
          "title": "Kreisausschnitt, Kreisbogen",
          "blocks": [
            {
              "id": "kreisausschnitt-anteil",
              "title": "Kreisausschnitte als Anteil am Vollkreis deuten",
              "description": "Zum Öffnungswinkel den Bruchteil des Kreises angeben und umgekehrt.",
              "coverage": "new",
              "levels": {
                "1": "90°, 180°, 120°",
                "2": "45°, 72°, 150°",
                "3": "Anteil als Prozent und Winkel aus Anteil (15 % → 54°)"
              },
              "typeHint": "Kreisausschnitt-Figur (Anzeige), Bruchfeld bzw. Winkelfeld",
              "digital": "gut"
            },
            {
              "id": "kreisausschnitt-flaeche",
              "title": "Den Flächeninhalt eines Kreisausschnitts berechnen",
              "description": "A_α aus Radius und Öffnungswinkel berechnen.",
              "coverage": "new",
              "levels": {
                "1": "bequeme Winkel (90°, 60°)",
                "2": "beliebige Winkel, Durchmesser gegeben",
                "3": "mehrere Ausschnitte eines Kreises (Farbfelder eines runden Glücksrads mit verschiedenen Winkeln)"
              },
              "typeHint": "Zahlfeld (TR), Figur mit Maßen",
              "digital": "gut"
            },
            {
              "id": "kreisbogen-laenge",
              "title": "Die Länge eines Kreisbogens berechnen",
              "description": "b_α aus Radius und Öffnungswinkel berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Viertel- und Halbkreisbogen",
                "2": "beliebige Winkel",
                "3": "Umfang eines Kreisausschnitts (Bogen + 2 Radien)"
              },
              "typeHint": "Zahlfeld (TR), Figur",
              "digital": "gut"
            },
            {
              "id": "kreisausschnitt-rueckwaerts",
              "title": "Winkel oder Radius eines Ausschnitts bestimmen",
              "description": "Die Formeln nach α bzw. r umstellen.",
              "coverage": "new",
              "levels": {
                "1": "α aus Bogenlänge und Radius",
                "2": "r aus Fläche und Winkel",
                "3": "α und r aus Bogenlänge und Fläche (A = b · r / 2)"
              },
              "typeHint": "Umformungskette mit Lücken, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kreisausschnitt-tabelle",
              "title": "Fehlende Größen von Kreisausschnitten ergänzen",
              "description": "Tabellen mit α, r, b_α und A_α vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "α und r gegeben",
                "2": "je Spalte zwei andere Größen gegeben",
                "3": "nur b_α und A_α gegeben"
              },
              "typeHint": "Tabelle mit Lücken (TR)",
              "digital": "gut"
            },
            {
              "id": "kreisausschnitt-zusammengesetzt",
              "title": "Figuren aus Kreisausschnitten berechnen",
              "description": "Umfang und Flächeninhalt von Figuren aus Ausschnitten, Ringausschnitten und Vielecken bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Viertelkreis an Rechteck",
                "2": "Ausschnitt eines Kreisrings (gebogener Beetstreifen)",
                "3": "Kreissegment (Ausschnitt minus Dreieck) mit gegebenem Winkel"
              },
              "typeHint": "Figur (Anzeige), Zahlfelder (TR)",
              "digital": "gut"
            },
            {
              "id": "kreisausschnitt-fehler",
              "title": "Fehler bei Kreisausschnitten finden",
              "description": "Vorgerechnete Lösungen prüfen: falscher Radius beim Ringausschnitt, 360° statt 180° in der Bogenformel.",
              "coverage": "new",
              "levels": {
                "1": "Bogenformel mit 360°",
                "2": "Durchmesser als Radius",
                "3": "Ringausschnitt als voller Ausschnitt des großen Kreises berechnet"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Zahlfeld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-streifzug-wege-zu-pi",
          "number": "",
          "title": "Streifzug: Wege zu Pi",
          "blocks": [
            {
              "id": "pi-summenformel",
              "title": "Näherungswerte für π mit einer Summenformel berechnen",
              "description": "Die ersten Glieder einer vorgegebenen Summen- oder Produktformel berechnen und den Näherungswert mit π vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "drei Glieder, Teilsummen teilweise vorgegeben",
                "2": "fünf Glieder",
                "3": "zwei Formeln vergleichen, welche schneller gegen π geht"
              },
              "typeHint": "Tabelle mit Teilsummen (TR), Abweichung als Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "pi-monte-carlo",
              "title": "π mit der Monte-Carlo-Methode schätzen",
              "description": "Zufällig verteilte Punkte in einem Quadrat zählen und über den Anteil im Viertelkreis π schätzen.",
              "coverage": "new",
              "levels": {
                "1": "100 Punkte, Anzahl im Viertelkreis vorgegeben",
                "2": "Punkte selbst zählen (Rastergrafik)",
                "3": "Wirkung der Punktanzahl auf die Genauigkeit beurteilen (100 gegen 10 000)"
              },
              "typeHint": "Zufallsgenerator (Punkte per Knopf), Zählfelder, Formel-Baustein π ≈ 4 · ☐/☐",
              "digital": "eingeschränkt (Punkte werden simuliert statt von Hand gesetzt)"
            },
            {
              "id": "pi-historisch",
              "title": "Historische Näherungen für π beurteilen",
              "description": "Überlieferte Werte (3; 3 1/8; 22/7; 355/113) mit π vergleichen und die Abweichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "drei Werte nach Genauigkeit ordnen",
                "2": "Abweichung in Prozent",
                "3": "aus einer Beschreibung (Umfang 30, Durchmesser 10) den verwendeten Wert erschließen"
              },
              "typeHint": "Sortieren nach Genauigkeit, Zahlfeld für Abweichung",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k10-4-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-kreis-seil",
              "title": "Das Seil um die Erde",
              "description": "Ein Seil wird länger gemacht und überall gleich weit abgehoben: Wie groß ist der Abstand, und warum hängt er nicht vom Radius ab?",
              "coverage": "new",
              "levels": {
                "1": "verschiedene Bälle und ein Apfel",
                "2": "Erde, Mond, Mars oder Jupiter",
                "3": "Erde, dazu die umgekehrte Frage (wie viel länger bei gegebenem Abstand) und der Tennisball"
              },
              "typeHint": "Zahlenlücken (Taschenrechner), Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kreis-pizza",
              "title": "Pizza-Preis",
              "description": "Zwei Pizzen verschiedener Größe vergleichen und einen Preis nennen, bei dem die große je Quadratzentimeter billiger ist.",
              "coverage": "new",
              "levels": {
                "1": "doppelter Durchmesser, vierfache Fläche",
                "2": "andere Durchmesser, Flächenfaktor",
                "3": "bei gegebenem Preis den kleinsten Durchmesser bestimmen"
              },
              "typeHint": "Tabelle mit Flächenlücken, Zahlenlücke mit Bedingung (Preisbereich)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kreis-hippokrates",
              "title": "Die Möndchen des Hippokrates",
              "description": "Flächen von Dreieck und Halbkreisen berechnen und entdecken, dass die Möndchen so groß sind wie das Dreieck.",
              "coverage": "new",
              "levels": {
                "1": "gerade Kathetenlängen",
                "2": "ungerade Kathetenlängen",
                "3": "zuerst die Hypotenuse selbst berechnen"
              },
              "typeHint": "Tabelle mit Flächenlücken (Taschenrechner), Zahlenlücke, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-kreis-karton",
              "title": "Münzen im Karton",
              "description": "Wie viel Prozent bleiben leer, wenn gleich große Münzen ein Quadratraster füllen, und warum hängt das nicht von der Zahl der Münzen ab?",
              "coverage": "new",
              "levels": {
                "1": "4 bis 25 Münzen",
                "2": "zwei Anordnungen im selben Karton vergleichen",
                "3": "Radius aus der Kartongröße, freie Fläche, Prozent"
              },
              "typeHint": "Tabelle und Zahlenlücken mit Rundung, Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-kreis-rad-rennen",
              "title": "Spiel: Rad-Rennen",
              "description": "Ein Rad soll genau am Ziel stehen bleiben. Bestimme, wie oft es sich drehen muss oder wie groß sein Radius ist. Dann rollt es als Animation los und zeigt, wie nah du warst.",
              "coverage": "new",
              "levels": {
                "1": "Radius gegeben, Umdrehungen gesucht",
                "2": "Umdrehungen gegeben, Radius gesucht",
                "3": "zwei Räder auf einer Achse sollen gleichzeitig am Ziel ankommen"
              },
              "typeHint": "Spiel (Zahlfeld für Umdrehungen oder Radius, Roll-Animation mit Zielmarke), allein am Tablet",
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
      "id": "k10-kapitel-5",
      "number": "5",
      "title": "Körperberechnungen",
      "sections": [
        {
          "id": "k10-5-1-zylinder-netz-und-oberflaecheninhalt",
          "number": "5.1",
          "title": "Zylinder – Netz und Oberflächeninhalt",
          "blocks": [
            {
              "id": "zylinder-begriffe",
              "title": "Zylinder und ihre Teile benennen",
              "description": "Grundfläche, Deckfläche, Mantelfläche, Radius und Höhe an Zylinderbildern zuordnen und gerade von schiefen Zylindern unterscheiden.",
              "coverage": "new",
              "levels": {
                "1": "gerader Zylinder, drei Flächen benennen",
                "2": "Radius und Höhe an liegenden Zylindern",
                "3": "Alltagsgegenstände als (Teil-)Zylinder erkennen, schiefer Zylinder"
              },
              "typeHint": "Zylinder-Figur mit Beschriftungslücken (Kärtchen) bzw. Auswahl",
              "digital": "gut"
            },
            {
              "id": "zylinder-netz",
              "title": "Zylindernetze erkennen und ergänzen",
              "description": "Entscheiden, ob ein Netz zu einem Zylinder gehört (Rechteckbreite = Umfang des Kreises), und fehlende Maße angeben.",
              "coverage": "new",
              "levels": {
                "1": "passendes Netz aus drei wählen",
                "2": "Rechteckbreite zu gegebenem Radius berechnen (Etikett einer Dose)",
                "3": "Netz mit falscher Rechteckbreite erkennen und korrigieren"
              },
              "typeHint": "Netz-Figur (Anzeige), Auswahl bzw. Zahlfelder",
              "digital": "eingeschränkt (Netze zeichnen und basteln bleibt analog; in der App Erkennen und Bemaßen)"
            },
            {
              "id": "zylinder-mantel",
              "title": "Die Mantelfläche eines Zylinders berechnen",
              "description": "M = 2πrh berechnen, auch als Etikett- oder Werbefläche.",
              "coverage": "new",
              "levels": {
                "1": "r und h gegeben",
                "2": "Durchmesser und Höhe in verschiedenen Einheiten",
                "3": "Umfang und Höhe gegeben (Werbesäule), Anzahl der Plakate"
              },
              "typeHint": "Zahlfeld mit Einheit (TR)",
              "digital": "gut"
            },
            {
              "id": "zylinder-oberflaeche",
              "title": "Den Oberflächeninhalt eines Zylinders berechnen",
              "description": "O = 2G + M berechnen, mit Maßen aus Figur, Netz oder Text.",
              "coverage": "new",
              "levels": {
                "1": "Zwischenschritte abgefragt",
                "2": "nur Ergebnis, Maße aus einem Netz",
                "3": "offener Zylinder (ohne Deckel) oder Rohr mit Innen- und Außenfläche"
              },
              "typeHint": "Formel-Baustein mit Zwischenschritten G = ☐, M = ☐, O = ☐ (TR)",
              "digital": "gut"
            },
            {
              "id": "zylinder-oberflaeche-rueckwaerts",
              "title": "Höhe oder Radius aus dem Oberflächeninhalt bestimmen",
              "description": "Die Formel für O nach h umstellen bzw. für r eine quadratische Gleichung lösen.",
              "coverage": "new",
              "levels": {
                "1": "h aus M und r",
                "2": "h aus O und r",
                "3": "r aus O und h (quadratische Gleichung, nur positive Lösung)"
              },
              "typeHint": "Umformungskette mit Lücken, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "zylinder-oberflaeche-veraenderung",
              "title": "Veränderungen der Oberfläche untersuchen",
              "description": "Prüfen, wie sich Mantel- und Oberfläche ändern, wenn Höhe oder Radius verdoppelt bzw. halbiert werden.",
              "coverage": "new",
              "levels": {
                "1": "Höhe verdoppelt → Mantel verdoppelt",
                "2": "Oberfläche verdoppelt sich nicht (Zahlenbeispiel)",
                "3": "Radius halbiert, Höhe verdoppelt"
              },
              "typeHint": "Faktor-Felder bzw. Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "zylinder-oberflaeche-sachaufgaben",
              "title": "Sachaufgaben zur Zylinderoberfläche lösen",
              "description": "Materialbedarf für Dosen, Farbe für Säulen, gewalzte Fläche.",
              "coverage": "new",
              "levels": {
                "1": "Blechbedarf einer Dose",
                "2": "Materialbedarf mit Verschnitt in Prozent",
                "3": "zwei Dosen gleichen Inhalts nach dem Materialverbrauch vergleichen"
              },
              "typeHint": "Zahlfeld mit Einheit, Antwortsatz (TR)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-2-volumen-eines-zylinders",
          "number": "5.2",
          "title": "Volumen eines Zylinders",
          "blocks": [
            {
              "id": "zylinder-volumen",
              "title": "Das Volumen eines Zylinders berechnen",
              "description": "V = πr²h aus Radius oder Durchmesser und Höhe berechnen.",
              "coverage": "new",
              "levels": {
                "1": "r und h gegeben",
                "2": "d gegeben, liegender Zylinder",
                "3": "verschiedene Einheiten, Ergebnis in Litern"
              },
              "typeHint": "Zahlfeld mit Einheit (TR), Figur mit Maßen",
              "digital": "gut"
            },
            {
              "id": "zylinder-volumen-rueckwaerts",
              "title": "Höhe oder Radius aus dem Volumen bestimmen",
              "description": "V = πr²h nach h oder r umstellen.",
              "coverage": "new",
              "levels": {
                "1": "h gesucht",
                "2": "r gesucht (Wurzel)",
                "3": "Füllhöhe einer Getränkedose aus Inhalt in ml und Durchmesser"
              },
              "typeHint": "Umformungskette mit Lücken, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "zylinder-volumen-tabelle",
              "title": "Fehlende Zylindergrößen ergänzen",
              "description": "Tabellen mit r, d, h und V vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "je Spalte r und h gegeben",
                "2": "V gegeben, einmal h, einmal r gesucht",
                "3": "Einheiten gemischt (mm³ und cm)"
              },
              "typeHint": "Tabelle mit Lücken (TR)",
              "digital": "gut"
            },
            {
              "id": "zylinder-volumen-veraenderung",
              "title": "Volumenänderungen beschreiben",
              "description": "Angeben, wie sich das Volumen ändert, wenn r oder h vervielfacht werden.",
              "coverage": "new",
              "levels": {
                "1": "h verdoppelt",
                "2": "r verdoppelt (Faktor 4)",
                "3": "r halbiert und h vervierfacht, drei verschiedene Zylinder mit 1 m³ angeben (offene Antwort, geprüft durch Einsetzen)"
              },
              "typeHint": "Faktor-Feld (V · ☐)",
              "digital": "gut"
            },
            {
              "id": "zylinder-volumen-sachaufgaben",
              "title": "Sachaufgaben zum Zylindervolumen lösen",
              "description": "Füllmengen, Wasserstände und Massen (Dichte) berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Inhalt einer Regentonne in Litern",
                "2": "Wasserstand bei 80 % Füllung",
                "3": "Masse eines Stahlkörpers aus zwei Zylindern über die Dichte, prüfen, ob eine Verpackung viel größer als ihr Inhalt ist"
              },
              "typeHint": "Zahlfeld mit Einheit, Antwortsatz (TR)",
              "digital": "gut"
            },
            {
              "id": "zylinder-volumen-fehler",
              "title": "Fehler bei Volumenberechnungen finden",
              "description": "Typische Fehler erkennen: Durchmesser statt Radius, Quadrieren vergessen, Klammer im Taschenrechner.",
              "coverage": "new",
              "levels": {
                "1": "Durchmesser eingesetzt",
                "2": "r · 2 statt r²",
                "3": "falsche Tastenfolge (h = V : π · r²) deuten"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Zahlfeld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-3-pyramide-netz-und-oberflaecheninhalt",
          "number": "5.3",
          "title": "Pyramide – Netz und Oberflächeninhalt",
          "blocks": [
            {
              "id": "pyramide-begriffe",
              "title": "Pyramiden beschreiben",
              "description": "Grundfläche, Seitenflächen, Spitze, Körperhöhe, Seitenhöhe und Seitenkante benennen; Ecken, Kanten und Flächen zählen.",
              "coverage": "new",
              "levels": {
                "1": "quadratische Pyramide, Teile benennen",
                "2": "Pyramiden mit drei-, fünf- und sechseckiger Grundfläche, Ecken/Kanten/Flächen",
                "3": "Anzahl für n-eckige Grundfläche als Term (Term-Feld)"
              },
              "typeHint": "Pyramiden-Figur mit Beschriftungslücken (Kärtchen), Zahlfelder",
              "digital": "gut"
            },
            {
              "id": "pyramide-netz",
              "title": "Pyramidennetze erkennen und ergänzen",
              "description": "Entscheiden, ob ein Netz eine Pyramide ergibt, und fehlende Seitenflächen ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "passendes Netz aus drei wählen",
                "2": "fehlende Seitenfläche an die richtige Kante legen",
                "3": "Netze nach der Größe ihres Flächeninhalts ordnen (erst schätzen)"
              },
              "typeHint": "Netz-Figur auf Karo (Anzeige), Auswahl bzw. Netz-Baukasten (Dreiecke an Kanten anlegen)",
              "digital": "eingeschränkt (Netze zeichnen und Modelle bauen bleibt analog; in der App Anlegen fertiger Flächen)"
            },
            {
              "id": "pyramide-schraegbild",
              "title": "Schrägbilder von Pyramiden zeichnen",
              "description": "Zu einer Grundfläche im Schrägbild die Spitze über dem richtigen Punkt setzen und die Kanten ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Spitze über dem Mittelpunkt einer quadratischen Grundfläche",
                "2": "rechteckige Grundfläche, fehlende Ecke D ergänzen",
                "3": "schiefe Pyramide bzw. Pyramide im Würfel (Spitze in einer Ecke der Deckfläche)"
              },
              "typeHint": "Koordinatensystem bzw. Karo mit Grundfläche, Punkt setzen (Spitze) und verbinden",
              "digital": "eingeschränkt (Zeichnen mit Geodreieck bleibt analog; Ersatz: Punkt setzen)"
            },
            {
              "id": "pyramide-hoehen",
              "title": "Seitenhöhe und Seitenkante berechnen",
              "description": "Mit dem Satz des Pythagoras aus Körperhöhe und Grundkante die Seitenhöhe bzw. aus Seitenhöhe und Grundkante die Seitenkante bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Seitenhöhe aus h und a/2",
                "2": "rechteckige Grundfläche, beide Seitenhöhen",
                "3": "Körperhöhe aus Seitenkante (über die halbe Diagonale)"
              },
              "typeHint": "Figur mit hervorgehobenem Stützdreieck, Formel-Baustein, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "pyramide-oberflaeche",
              "title": "Den Oberflächeninhalt einer Pyramide berechnen",
              "description": "O = G + M für quadratische, rechteckige und dreieckige Grundflächen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "quadratische Grundfläche, Seitenhöhe gegeben",
                "2": "rechteckige Grundfläche, zwei Seitenhöhen",
                "3": "nur Körperhöhe gegeben, gleichseitiges Dreieck als Grundfläche"
              },
              "typeHint": "Zwischenschritte G = ☐, M = ☐, O = ☐ (TR)",
              "digital": "gut"
            },
            {
              "id": "pyramide-oberflaeche-rueckwaerts",
              "title": "Fehlende Pyramidenmaße aus der Oberfläche bestimmen",
              "description": "Aus O und a die Seitenhöhe bzw. die Körperhöhe bestimmen; Tabellen ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "h_a aus O und a",
                "2": "h aus O und a",
                "3": "a aus O und h_a (quadratische Gleichung)"
              },
              "typeHint": "Tabelle (a, s, h, h_a, O) mit Lücken (TR)",
              "digital": "gut"
            },
            {
              "id": "pyramide-oberflaeche-fehler",
              "title": "Fehler bei Pyramidenoberflächen finden",
              "description": "Typische Fehler erkennen: Körperhöhe statt Seitenhöhe, nur zwei Seitenflächen gezählt, Einheit falsch.",
              "coverage": "new",
              "levels": {
                "1": "Einheit cm statt cm²",
                "2": "Körperhöhe als Dreieckshöhe verwendet",
                "3": "Seitenkante als Seitenhöhe verwendet"
              },
              "typeHint": "fehlerhafte Zeile antippen, Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-4-volumen-einer-pyramide",
          "number": "5.4",
          "title": "Volumen einer Pyramide",
          "blocks": [
            {
              "id": "cavalieri-anwenden",
              "title": "Den Satz von Cavalieri anwenden",
              "description": "Entscheiden, ob zwei Körper nach dem Satz von Cavalieri gleiches Volumen haben, und schiefe Prismen und Zylinder berechnen.",
              "coverage": "new",
              "levels": {
                "1": "gerader und schiefer Quader",
                "2": "schiefer Zylinder berechnen",
                "3": "Körperpaar mit gleicher Grundfläche und Höhe, aber verschiedenen Querschnitten"
              },
              "typeHint": "Auswahl je Körperpaar mit Begründungskärtchen, Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "pyramide-prisma-drittel",
              "title": "Pyramide und Prisma vergleichen",
              "description": "Erkennen, dass eine Pyramide ein Drittel des Prismas mit gleicher Grundfläche und Höhe hat.",
              "coverage": "new",
              "levels": {
                "1": "Volumen der Pyramide aus Prismavolumen",
                "2": "Prismavolumen aus Pyramidenvolumen",
                "3": "Würfel in drei gleiche Pyramiden zerlegen, Volumen jeder Pyramide"
              },
              "typeHint": "Anzeige (Zerlegung eines Prismas in drei Pyramiden bzw. Umfüllversuch), Bruchfeld und Zahlfeld",
              "digital": "eingeschränkt (Umfüllversuch mit Hohlkörpern bleibt analog; in der App als Bildfolge)"
            },
            {
              "id": "pyramide-volumen",
              "title": "Das Volumen einer Pyramide berechnen",
              "description": "V = 1/3 · G · h für verschiedene Grundflächen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "quadratische Grundfläche",
                "2": "rechteckige oder dreieckige Grundfläche",
                "3": "sechseckige Grundfläche (aus Dreiecken)"
              },
              "typeHint": "Zwischenschritt G = ☐, dann V (TR)",
              "digital": "gut"
            },
            {
              "id": "pyramide-volumen-hoehe",
              "title": "Körperhöhe bestimmen und Volumen berechnen",
              "description": "Die Körperhöhe aus Seitenkante bzw. Seitenhöhe mit dem Satz des Pythagoras bestimmen und dann das Volumen berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Seitenhöhe und Grundkante gegeben",
                "2": "Seitenkante bei quadratischer Grundfläche (halbe Diagonale)",
                "3": "Seitenkante bei rechteckiger Grundfläche"
              },
              "typeHint": "Formel-Baustein mit Zwischenschritten (Diagonale, Höhe, Volumen), TR",
              "digital": "gut"
            },
            {
              "id": "pyramide-volumen-rueckwaerts",
              "title": "Höhe oder Grundkante aus dem Volumen bestimmen",
              "description": "V = 1/3 · G · h nach h bzw. a umstellen.",
              "coverage": "new",
              "levels": {
                "1": "h aus V und G",
                "2": "a aus V und h (quadratische Grundfläche)",
                "3": "Volumen verdoppeln durch Ändern der Höhe bzw. der Grundkante vergleichen"
              },
              "typeHint": "Umformungskette, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "pyramide-sachaufgaben",
              "title": "Sachaufgaben zu Pyramiden lösen",
              "description": "Dachflächen, Glaspyramiden, Zeltvolumen und Materialbedarf mit Verschnitt berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Volumen eines pyramidenförmigen Zeltes",
                "2": "Blechbedarf für ein Turmdach mit 5 % Verschnitt",
                "3": "Pyramide in halber Höhe abgeschnitten – Veränderung von Volumen und Oberfläche in Prozent"
              },
              "typeHint": "Zahlfeld mit Einheit, Antwortsatz (TR)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-5-kegel-netz-und-oberflaecheninhalt",
          "number": "5.5",
          "title": "Kegel – Netz und Oberflächeninhalt",
          "blocks": [
            {
              "id": "kegel-begriffe",
              "title": "Kegel beschreiben",
              "description": "Grundfläche, Spitze, Höhe, Mantellinie und Mantelfläche benennen und am Netz wiederfinden.",
              "coverage": "new",
              "levels": {
                "1": "Teile am Kegel benennen",
                "2": "Mantellinie im Netz als Radius des Kreisausschnitts erkennen",
                "3": "Mantelbogen = Umfang der Grundfläche begründen (Auswahl)"
              },
              "typeHint": "Kegel-Figur und Kegelnetz mit Beschriftungslücken (Kärtchen)",
              "digital": "gut"
            },
            {
              "id": "kegel-mantellinie",
              "title": "Mantellinie, Radius oder Höhe berechnen",
              "description": "Im Stützdreieck (r, h, s) mit dem Satz des Pythagoras die fehlende Größe bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "s aus r und h",
                "2": "h aus s und r",
                "3": "r aus s und dem Verhältnis h : r"
              },
              "typeHint": "Figur mit Stützdreieck, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kegel-netz",
              "title": "Kegelnetze untersuchen",
              "description": "Den Mittelpunktswinkel des Mantels (α = 360° · r / s) berechnen und entscheiden, ob ein Netz einen Kegel ergibt.",
              "coverage": "new",
              "levels": {
                "1": "Halbkreis als Mantel, r aus s bestimmen",
                "2": "α aus r und s",
                "3": "Netz auf Karo prüfen (Bogenlänge passt zum Grundkreis?)"
              },
              "typeHint": "Netz-Figur (Anzeige), Zahlfeld für α bzw. Auswahl",
              "digital": "eingeschränkt (Kegel aus Karton bauen bleibt analog; in der App Berechnen und Prüfen)"
            },
            {
              "id": "kegel-oberflaeche",
              "title": "Den Oberflächeninhalt eines Kegels berechnen",
              "description": "O = πr² + πrs berechnen, wenn nötig nach Berechnen der Mantellinie.",
              "coverage": "new",
              "levels": {
                "1": "r und s gegeben",
                "2": "r und h gegeben (s zuerst)",
                "3": "Umfang der Grundfläche und Höhe gegeben (spitze Papiertüte, nur Mantel)"
              },
              "typeHint": "Zwischenschritte G = ☐, M = ☐, O = ☐ (TR)",
              "digital": "gut"
            },
            {
              "id": "kegel-oberflaeche-rueckwaerts",
              "title": "Fehlende Kegelmaße aus der Oberfläche bestimmen",
              "description": "s aus M und r bzw. r aus O und s bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "s aus M und r",
                "2": "s aus O und r",
                "3": "r aus O und s (quadratische Gleichung)"
              },
              "typeHint": "Umformungskette, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kegel-sachaufgaben",
              "title": "Sachaufgaben zu Kegeloberflächen lösen",
              "description": "Material für Hüte, Lampenschirme, Turmdächer und Papiertüten berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Mantelfläche eines Hutes",
                "2": "Dachfläche mit Kosten pro m²",
                "3": "Blechkosten und Verkaufspreis eines Lampenschirms (mehrere Schritte)"
              },
              "typeHint": "Zahlfeld mit Einheit, Antwortsatz (TR)",
              "digital": "gut"
            },
            {
              "id": "kegel-oberflaeche-fehler",
              "title": "Fehler bei Kegeloberflächen finden",
              "description": "Typische Fehler erkennen: Radius des Mantels (s) und Radius der Grundfläche vertauscht, Höhe statt Mantellinie.",
              "coverage": "new",
              "levels": {
                "1": "Höhe statt Mantellinie",
                "2": "G mit s statt r berechnet",
                "3": "Mantel als ganzer Kreis mit Radius s berechnet"
              },
              "typeHint": "fehlerhafte Zeile antippen, Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-6-volumen-eines-kegels",
          "number": "5.6",
          "title": "Volumen eines Kegels",
          "blocks": [
            {
              "id": "kegel-volumen",
              "title": "Das Volumen eines Kegels berechnen",
              "description": "V = 1/3 · πr²h aus Radius oder Durchmesser und Höhe berechnen.",
              "coverage": "new",
              "levels": {
                "1": "r und h gegeben",
                "2": "d und h, Ergebnis in Litern",
                "3": "r und s gegeben (h zuerst)"
              },
              "typeHint": "Zahlfeld mit Einheit (TR), leicht mit Zwischenschritt G",
              "digital": "gut"
            },
            {
              "id": "kegel-volumen-rueckwaerts",
              "title": "Höhe oder Radius aus dem Volumen bestimmen",
              "description": "Die Formel nach h bzw. r umstellen.",
              "coverage": "new",
              "levels": {
                "1": "h gesucht",
                "2": "r gesucht",
                "3": "Füllstandsmarken für 100 ml, 200 ml und 300 ml an einem kegelförmigen Glas (Radius wächst mit der Höhe)"
              },
              "typeHint": "Umformungskette, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kegel-tabelle",
              "title": "Fehlende Kegelgrößen ergänzen",
              "description": "Tabellen mit r, h, s, G, V und O vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "r und h gegeben",
                "2": "s und h gegeben",
                "3": "V und G gegeben bzw. O und r gegeben"
              },
              "typeHint": "Tabelle mit Lücken (TR)",
              "digital": "gut"
            },
            {
              "id": "kegel-volumen-veraenderung",
              "title": "Volumenänderungen beim Kegel beschreiben",
              "description": "Angeben, wie sich das Volumen ändert, wenn r oder h verändert werden, und Füllhöhen deuten.",
              "coverage": "new",
              "levels": {
                "1": "h halbiert, r bleibt",
                "2": "r und h verdoppelt (Faktor 8)",
                "3": "Kegelglas bis zur halben Höhe gefüllt – welcher Anteil des Volumens? (1/8)"
              },
              "typeHint": "Faktor-Feld, Auswahl",
              "digital": "gut"
            },
            {
              "id": "kegel-volumen-vergleich",
              "title": "Kegel, Zylinder und Pyramide vergleichen",
              "description": "Volumen von Kegel und Zylinder bzw. Pyramide mit gleicher Grundfläche und Höhe vergleichen und Doppelkegel berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Kegel ist ein Drittel des Zylinders",
                "2": "welcher von drei Körpern hat das größte Volumen (erst schätzen)",
                "3": "Doppelkegel mit gegebener Gesamthöhe"
              },
              "typeHint": "Schätzen per Auswahl, dann Zahlfelder (TR)",
              "digital": "gut"
            },
            {
              "id": "kegel-volumen-fehler",
              "title": "Fehler beim Kegelvolumen finden",
              "description": "Typische Fehler erkennen: Faktor 1/3 vergessen, Mantellinie statt Höhe.",
              "coverage": "new",
              "levels": {
                "1": "1/3 vergessen",
                "2": "s statt h eingesetzt",
                "3": "G als 2πr berechnet"
              },
              "typeHint": "Richtig/Falsch, Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-7-volumen-einer-kugel",
          "number": "5.7",
          "title": "Volumen einer Kugel",
          "blocks": [
            {
              "id": "kugel-volumen",
              "title": "Das Volumen einer Kugel berechnen",
              "description": "V = 4/3 · πr³ aus Radius oder Durchmesser berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Radius gegeben",
                "2": "Durchmesser gegeben, Ergebnis in Litern",
                "3": "Radius als Vielfaches von π (Ergebnis als Term mit π)"
              },
              "typeHint": "Zahlfeld mit Einheit (TR)",
              "digital": "gut"
            },
            {
              "id": "kugel-radius-aus-volumen",
              "title": "Den Radius aus dem Volumen bestimmen",
              "description": "V = 4/3 · πr³ nach r umstellen (dritte Wurzel).",
              "coverage": "new",
              "levels": {
                "1": "Volumen ≈ 4/3 · π · 27 (r = 3)",
                "2": "beliebige Werte",
                "3": "Radius aus Masse und Dichte (Stahlkugel)"
              },
              "typeHint": "Umformungskette (· 3, : 4π, Kubikwurzel), Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kugel-volumen-veraenderung",
              "title": "Volumenänderungen bei Kugeln beschreiben",
              "description": "Angeben, wie sich das Volumen bei doppeltem oder dreifachem Radius ändert, und umgekehrt den Radius bei doppeltem Volumen.",
              "coverage": "new",
              "levels": {
                "1": "Radius verdoppelt (Faktor 8)",
                "2": "Radius verdreifacht, Durchmesser halbiert",
                "3": "Volumen verdoppelt → Radius · ∛2"
              },
              "typeHint": "Faktor-Feld",
              "digital": "gut"
            },
            {
              "id": "kugel-halbkugel-hohlkugel",
              "title": "Halbkugeln und Hohlkugeln berechnen",
              "description": "Volumen von Halbkugeln und Hohlkugeln (Differenz zweier Kugeln) bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Halbkugel",
                "2": "Hohlkugel mit Innen- und Außenradius",
                "3": "Hohlkugel mit Wanddicke und Innenradius, Formel in Termen (Term-Feld)"
              },
              "typeHint": "Figur (Anzeige), Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kugel-masse",
              "title": "Massen von Kugeln über die Dichte berechnen",
              "description": "Mit m = ρ · V Massen berechnen und Kugeln aus verschiedenen Materialien vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "eine Kugel mit gegebener Dichte",
                "2": "vier Kugeln nach der Masse ordnen",
                "3": "Anzahl gleich großer Kugeln, die aus einem Metallquader gegossen werden können"
              },
              "typeHint": "Zahlfeld mit Einheit, Sortieren (erst schätzen)",
              "digital": "gut"
            },
            {
              "id": "kugel-volumen-fehler",
              "title": "Fehler beim Kugelvolumen finden",
              "description": "Typische Fehler erkennen: r² statt r³, Faktor 4/3 vergessen, Einheit cm².",
              "coverage": "new",
              "levels": {
                "1": "Einheit falsch",
                "2": "r² statt r³",
                "3": "Durchmesser eingesetzt und Faktor falsch"
              },
              "typeHint": "fehlerhafte Zeile antippen, Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-8-oberflaecheninhalt-einer-kugel",
          "number": "5.8",
          "title": "Oberflächeninhalt einer Kugel",
          "blocks": [
            {
              "id": "kugel-oberflaeche",
              "title": "Den Oberflächeninhalt einer Kugel berechnen",
              "description": "O = 4πr² aus Radius oder Durchmesser berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Radius gegeben",
                "2": "Durchmesser gegeben",
                "3": "Halbkugel mit und ohne Grundkreis"
              },
              "typeHint": "Zahlfeld mit Einheit (TR)",
              "digital": "gut"
            },
            {
              "id": "kugel-radius-aus-oberflaeche",
              "title": "Den Radius aus dem Oberflächeninhalt bestimmen",
              "description": "O = 4πr² nach r umstellen.",
              "coverage": "new",
              "levels": {
                "1": "O ≈ 4π · 25 (r = 5)",
                "2": "beliebige Werte",
                "3": "Radius aus dem Volumen, dann Oberfläche (Öltank mit gegebenem Fassungsvermögen)"
              },
              "typeHint": "Umformungskette, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "kugel-tabelle",
              "title": "Fehlende Kugelgrößen ergänzen",
              "description": "Tabellen mit r, d, V und O vervollständigen.",
              "coverage": "new",
              "levels": {
                "1": "r gegeben",
                "2": "d oder O gegeben",
                "3": "V gegeben (dritte Wurzel)"
              },
              "typeHint": "Tabelle mit Lücken (TR)",
              "digital": "gut"
            },
            {
              "id": "kugel-oberflaeche-veraenderung",
              "title": "Veränderungen der Kugeloberfläche beschreiben",
              "description": "Angeben, wie sich die Oberfläche bei verändertem Radius ändert, und Oberfläche und Volumen vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Radius verdoppelt (Faktor 4)",
                "2": "Oberfläche verdoppelt → Radius · √2",
                "3": "Ballon mit 500-fachem Volumen – Faktor der Oberfläche"
              },
              "typeHint": "Faktor-Feld, Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "kugel-sachaufgaben",
              "title": "Sachaufgaben zu Kugeln lösen",
              "description": "Anstrichflächen, Kuppeldächer mit Verschnitt, Himmelskörper.",
              "coverage": "new",
              "levels": {
                "1": "Farbbedarf für einen kugelförmigen Behälter",
                "2": "Halbkugel-Kuppel mit 8 % Überlappung",
                "3": "Masse eines Blechdachs über Fläche, Dicke und Dichte"
              },
              "typeHint": "Zahlfeld mit Einheit, Antwortsatz (TR)",
              "digital": "gut"
            },
            {
              "id": "kugel-vergleich-koerper",
              "title": "Kugel, Zylinder und Kegel vergleichen",
              "description": "Volumen und Oberfläche einer Kugel mit dem umbeschriebenen Zylinder und dem einbeschriebenen Kegel vergleichen (3 : 2 : 1).",
              "coverage": "new",
              "levels": {
                "1": "Volumen von Zylinder und Kugel mit r = 3",
                "2": "Verhältnis der drei Volumen",
                "3": "Höhe eines Zylinders mit gleichem Radius und gleichem Volumen wie die Kugel"
              },
              "typeHint": "Zahlfelder und Verhältnisfeld (☐ : ☐ : ☐)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-9-zusammengesetzte-koerper",
          "number": "5.9",
          "title": "Zusammengesetzte Körper",
          "blocks": [
            {
              "id": "koerperzus-zerlegen",
              "title": "Zusammengesetzte Körper in Teilkörper zerlegen",
              "description": "Die Grundkörper benennen, aus denen ein Gegenstand oder ein Körperbild besteht.",
              "coverage": "new",
              "levels": {
                "1": "Zylinder mit Kegel",
                "2": "Halbkugel, Zylinder und Kegel",
                "3": "Restkörper erkennen (Quader mit Zylinderbohrung, ausgeschnittene Halbkugel)"
              },
              "typeHint": "Mehrfachauswahl (Teilkörper)",
              "digital": "gut"
            },
            {
              "id": "koerperzus-volumen",
              "title": "Volumen zusammengesetzter Körper berechnen",
              "description": "Die Volumen der Teilkörper berechnen und addieren.",
              "coverage": "new",
              "levels": {
                "1": "Würfel mit aufgesetzter Pyramide",
                "2": "Zylinder mit Kegel und Halbkugel",
                "3": "Maße müssen aus der Zeichnung erschlossen werden (Gesamthöhe minus Teilhöhe)"
              },
              "typeHint": "Zwischenschritte je Teilkörper, Gesamtvolumen (TR)",
              "digital": "gut"
            },
            {
              "id": "koerperzus-oberflaeche",
              "title": "Oberflächen zusammengesetzter Körper berechnen",
              "description": "Nur die außen sichtbaren Flächen addieren und Berührungsflächen abziehen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel mit Halbkugel (Kreisfläche zweimal abziehen)",
                "2": "Zylinder mit Kegel",
                "3": "drei Teilkörper mit zwei Berührungsflächen"
              },
              "typeHint": "Zwischenschritte mit Lücken, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "restkoerper-volumen",
              "title": "Volumen von Restkörpern berechnen",
              "description": "Das Volumen herausgeschnittener Teile vom Ausgangskörper abziehen (Rohre, Bohrungen, Aushöhlungen).",
              "coverage": "new",
              "levels": {
                "1": "Rohr als Differenz zweier Zylinder",
                "2": "Quader mit Zylinderbohrung",
                "3": "Würfel, aus dem eine Pyramide und daraus ein Kegel geschnitten wird (Abfall in Prozent)"
              },
              "typeHint": "Zwischenschritte, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "restkoerper-oberflaeche",
              "title": "Oberflächen von Restkörpern berechnen",
              "description": "Ausgeschnittene Flächen abziehen und neue Innenflächen hinzurechnen.",
              "coverage": "new",
              "levels": {
                "1": "Quader mit durchgehender Zylinderbohrung",
                "2": "Würfel mit halbzylindrischer Rinne",
                "3": "Körper mit zwei Aussparungen verschiedener Form"
              },
              "typeHint": "Zwischenschritte, Zahlfeld (TR)",
              "digital": "gut"
            },
            {
              "id": "koerperzus-aussagen",
              "title": "Aussagen über zusammengesetzte Körper prüfen",
              "description": "Aussagen zu Volumen und Oberfläche zusammengesetzter Körper und Restkörper als richtig oder falsch einordnen.",
              "coverage": "new",
              "levels": {
                "1": "Volumen ist die Summe der Teilvolumen",
                "2": "Oberfläche ist nicht die Summe der Teiloberflächen",
                "3": "Restkörper kann eine größere Oberfläche haben als der Ausgangskörper"
              },
              "typeHint": "Richtig/Falsch mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "koerperzus-sachaufgaben",
              "title": "Sachaufgaben zu zusammengesetzten Körpern lösen",
              "description": "Masse, Materialbedarf und Kosten von Gegenständen aus mehreren Körpern berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Volumen einer Spielfigur aus Halbkugel und Kegel",
                "2": "Wassertank aus Quader und Halbzylinder, Füllhöhe bei 2/3",
                "3": "Gebäude mit Durchgang, zu dämmende Oberfläche"
              },
              "typeHint": "Zahlfeld mit Einheit, Antwortsatz (TR)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-5-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-koerper-archimedes",
              "title": "Archimedes' Lieblingsfigur",
              "description": "Kegel, Kugel und Zylinder mit gleichem Radius und passender Höhe vergleichen und das Verhältnis 1 : 2 : 3 entdecken.",
              "coverage": "new",
              "levels": {
                "1": "Volumen mit Taschenrechner, Verhältnis",
                "2": "Volumen als Vielfache von π",
                "3": "Volumen in Drittel von π · r³, Verdopplung des Radius"
              },
              "typeHint": "Tabelle mit Volumenlücken, Zahlenlücken, Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-koerper-dose",
              "title": "Die beste Dose",
              "description": "Zylinder mit festem Volumen und verschiedenen Radien vergleichen und die Form mit der kleinsten Oberfläche finden.",
              "coverage": "new",
              "levels": {
                "1": "Volumen zwischen 250 cm³ und 2 Litern, drei Radien, welcher ist am besten",
                "2": "dazu der genaue beste Radius",
                "3": "Höhe zu Radius beim Optimum, warum echte Dosen anders aussehen"
              },
              "typeHint": "Tabelle mit Zahlenlücken (Taschenrechner), Auswahl, Zahlenlücken",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-koerper-kegelglas",
              "title": "Das halb volle Kegelglas",
              "description": "Wie viel Prozent fasst ein Kegelglas, das bis zur halben Höhe gefüllt ist? Ähnlichkeit und die dritte Potenz.",
              "coverage": "new",
              "levels": {
                "1": "Füllhöhe halb, Drittel oder Viertel",
                "2": "Füllhöhe in Fünfteln oder Zehnteln",
                "3": "wie hoch muss man für die halbe Menge füllen"
              },
              "typeHint": "Zahlenlücken (Taschenrechner), Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-koerper-pyramiden",
              "title": "Drei Pyramiden füllen einen Würfel",
              "description": "Einen Würfel oder Quader in Pyramiden mit gemeinsamer Spitze zerlegen und damit die Formel V = ⅓ · G · h verstehen und prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Würfel",
                "2": "Quader mit drei verschiedenen Kanten",
                "3": "Pyramiden mit kleinerer Höhe, wie viele füllen den Würfel"
              },
              "typeHint": "Zahlenlücken, Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-koerper-verpackung",
              "title": "Spiel: Verpackungs-Designer",
              "description": "Entwirf eine Dose, einen Karton, eine Geschenkpackung oder eine Trinkflasche für ein vorgegebenes Volumen. Stelle die Maße mit zwei Reglern ein, rechne das Volumen aus und mache die Füllprobe. Passt der Körper zum Auftrag, rechnest du seine Oberfläche.",
              "coverage": "new",
              "levels": {
                "1": "Zylinder, Quader und offener Eimer",
                "2": "Spitztüte (Kegel mit Mantellinie s), Geschenkpackung (Pyramide mit Seitenhöhe s) und Zylinder",
                "3": "zusammengesetzte Körper: Trinkflasche (Zylinder mit Halbkugel), Keksdose (Zylinder mit Kegeldeckel), Eistüte (Kegel mit Halbkugel)"
              },
              "typeHint": "Spiel (Regler für Radius oder Seite und Höhe, Vorderansicht der Form, zwei Zahlfelder mit Toleranz 2 %), allein am Tablet",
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
      "id": "k10-kapitel-6",
      "number": "6",
      "title": "Periodische Vorgänge",
      "sections": [
        {
          "id": "k10-6-1-periodische-vorgaenge",
          "number": "6.1",
          "title": "Periodische Vorgänge",
          "blocks": [
            {
              "id": "periode-erkennen",
              "title": "Periodische Vorgänge erkennen",
              "description": "Bei Graphen, Tabellen und Beschreibungen entscheiden, ob ein periodischer Vorgang vorliegt.",
              "coverage": "new",
              "levels": {
                "1": "Sinuskurve gegen Gerade",
                "2": "Zickzack- und Treppenfunktionen, einmaliger Ausschlag",
                "3": "fast periodische Messreihe (Herzschlag) beurteilen, Alltagsbeispiele einordnen"
              },
              "typeHint": "Auswahl je Graph bzw. Zuordnen in zwei Gruppen",
              "digital": "gut"
            },
            {
              "id": "periode-ablesen",
              "title": "Periode und Amplitude ablesen",
              "description": "Am Graphen die Periodenlänge und die Amplitude bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Mittelwert auf der x-Achse, ganzzahlige Periode",
                "2": "Mittelwert nicht bei 0 (Amplitude = halber Abstand von Maximum und Minimum)",
                "3": "Periode über mehrere Wiederholungen mitteln, Achsen in Sekunden und Millisekunden"
              },
              "typeHint": "Graph mit Gitter, zwei Zahlfelder mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "periode-kreisbewegung",
              "title": "Kreisbewegungen als periodischen Vorgang darstellen",
              "description": "Zur Drehung eines Punktes auf einem Kreis (Riesenrad, Zeigerspitze) Höhen zu Zeitpunkten bestimmen und als Graph darstellen.",
              "coverage": "new",
              "levels": {
                "1": "Viertel-Umdrehungen (tiefster, mittlerer, höchster Punkt)",
                "2": "Achtel-Umdrehungen, Höhen am Kreis ablesen",
                "3": "Graph über zwei Umdrehungen, Zeitpunkte zu einer gegebenen Höhe (mehrere Lösungen)"
              },
              "typeHint": "Kreisfigur mit Drehwinkel (Anzeige), Wertetabelle mit Lücken, Punkte im Koordinatensystem setzen",
              "digital": "gut"
            },
            {
              "id": "periode-werte-ablesen",
              "title": "Werte an periodischen Graphen ablesen",
              "description": "Zu einem Zeitpunkt den Wert und zu einem Wert alle passenden Zeitpunkte ablesen, auch über die gezeichnete Periode hinaus.",
              "coverage": "new",
              "levels": {
                "1": "Wert zu einem Zeitpunkt im gezeichneten Bereich",
                "2": "zwei Zeitpunkte zu einem Wert",
                "3": "Wert nach vielen Perioden (Zeitpunkt minus Vielfaches der Periode)"
              },
              "typeHint": "Graph mit Ablesen, Zahlfelder mit Toleranz, Mehrfach-Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "periode-skizzieren",
              "title": "Periodische Graphen mit gegebenen Eigenschaften skizzieren",
              "description": "Einen Graphen mit vorgegebener Periode, Amplitude oder kleinstem und größtem Wert skizzieren.",
              "coverage": "new",
              "levels": {
                "1": "Periode 4, Amplitude 2, Mittelwert 0",
                "2": "kleinster Wert 1, größter Wert 5",
                "3": "Seilbahn-ähnlicher Vorgang mit Pausen (stückweise, Periode aus Fahrt- und Standzeiten)"
              },
              "typeHint": "Punkte setzen (Hoch-, Tief- und Nulldurchgangspunkte), Verbinden als Kurve",
              "digital": "gut"
            },
            {
              "id": "periode-fehler",
              "title": "Fehler beim Ablesen von Periode und Amplitude finden",
              "description": "Typische Fehler erkennen: Amplitude als Abstand von Maximum und Minimum, Periode als Abstand zweier Nullstellen.",
              "coverage": "new",
              "levels": {
                "1": "Amplitude verdoppelt",
                "2": "halbe Periode abgelesen",
                "3": "Amplitude vom falschen Mittelwert gemessen"
              },
              "typeHint": "Richtig/Falsch mit Markierung im Graphen, Korrektur",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-6-2-sinusfunktion-und-kosinusfunktion",
          "number": "6.2",
          "title": "Sinusfunktion und Kosinusfunktion",
          "blocks": [
            {
              "id": "einheitskreis-ablesen",
              "title": "Sinus- und Kosinuswerte am Einheitskreis ablesen",
              "description": "Zu einem Winkel den Punkt P auf dem Einheitskreis bestimmen und seine Koordinaten als cos(α) und sin(α) ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Winkel im I. Quadranten",
                "2": "Winkel im II. und III. Quadranten (negative Werte)",
                "3": "Winkel einstellen, dann ablesen (Punkt auf dem Kreis ziehen, keine Winkelanzeige)"
              },
              "typeHint": "Einheitskreis auf Gitter mit Winkel (Anzeige), zwei Zahlfelder mit Toleranz (Vorzeichen-Taste)",
              "digital": "gut"
            },
            {
              "id": "einheitskreis-sonderwinkel",
              "title": "Werte für besondere Winkel angeben",
              "description": "sin und cos für 0°, 90°, 180°, 270° und 360° am Einheitskreis bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "0° und 90°",
                "2": "alle fünf Winkel",
                "3": "Winkel wie 450° und −90°"
              },
              "typeHint": "Tabelle mit Lücken (ohne TR)",
              "digital": "gut"
            },
            {
              "id": "einheitskreis-vorzeichen",
              "title": "Vorzeichen in den Quadranten bestimmen",
              "description": "Für Winkel zwischen 0° und 360° angeben, ob Sinus und Kosinus positiv oder negativ sind, und Winkelbereiche zu Bedingungen finden.",
              "coverage": "new",
              "levels": {
                "1": "Winkel mitten im Quadranten",
                "2": "Winkel nahe an Quadrantengrenzen (179°, 271°)",
                "3": "Winkelbereiche mit sin(α) ≥ 0,5 bzw. cos(α) ≤ 0 angeben; Ausblick: Vorzeichen des Tangens am Einheitskreis"
              },
              "typeHint": "Auswahl (+ / −) je Winkel bzw. Tabelle der Quadranten; schwer mit Intervall-Feldern",
              "digital": "gut"
            },
            {
              "id": "einheitskreis-gleiche-werte",
              "title": "Winkel mit gleichem Sinus- oder Kosinuswert finden",
              "description": "Mit der Symmetrie am Einheitskreis zu einem Winkel weitere Winkel mit gleichem Sinuswert (180° − α, α + 360°) bzw. gleichem Kosinuswert (360° − α, −α) finden.",
              "coverage": "new",
              "levels": {
                "1": "Winkel zwischen 0° und 180° mit gleichem Sinus",
                "2": "Winkel über 360° und negative Winkel",
                "3": "Kosinus und Sinus gemischt, Beziehungen wie sin(180° + α) = −sin(α) ergänzen (Auswahl +/−)"
              },
              "typeHint": "Zuordnen in Gruppen (Winkelkärtchen) bzw. Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "sinusfkt-graph-ablesen",
              "title": "Werte am Graphen der Sinus- und Kosinusfunktion ablesen",
              "description": "Koordinaten von Punkten auf dem Graphen ablesen und zu einem Funktionswert alle Winkel in einem Bereich finden.",
              "coverage": "new",
              "levels": {
                "1": "Punkte auf Hoch-, Tief- und Nullstellen",
                "2": "Zwischenwerte, Kosinusfunktion",
                "3": "alle Winkel von −360° bis 720° zum Wert 0,5"
              },
              "typeHint": "Graph (Winkel in Grad auf der Achse), Zahlfelder mit Toleranz, Mehrfach-Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "sinusfkt-eigenschaften",
              "title": "Eigenschaften der Sinus- und Kosinusfunktion angeben",
              "description": "Periode, Amplitude, Nullstellen, Hoch- und Tiefpunkte und Symmetrien benennen und Aussagen prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Periode, Amplitude, größter und kleinster Wert",
                "2": "Nullstellen und Hochpunkte in einem Bereich",
                "3": "Aussagen wie „unendlich viele Nullstellen“, „sin(−α) = −sin(α)“ begründet prüfen"
              },
              "typeHint": "Lückentext mit Zahlfeldern bzw. Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "kosinusfkt-verschiebung",
              "title": "Die Kosinusfunktion als verschobene Sinusfunktion erkennen",
              "description": "Erkennen, dass der Graph der Kosinusfunktion aus dem der Sinusfunktion durch Verschiebung um 90° nach links entsteht.",
              "coverage": "new",
              "levels": {
                "1": "Verschiebung aus beiden Graphen ablesen",
                "2": "cos(α) = sin(α + ☐) ergänzen",
                "3": "weitere gültige Verschiebungen (nach rechts um 270°) angeben, Aussagen prüfen"
              },
              "typeHint": "zwei Graphen (Anzeige), Verschiebungs-Feld (um ☐° nach links / rechts)",
              "digital": "gut"
            },
            {
              "id": "einheitskreis-taschenrechner",
              "title": "Sinus und Kosinus mit dem Taschenrechner berechnen",
              "description": "Werte für beliebige Winkel berechnen und mit der Lage am Einheitskreis vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "Winkel zwischen 0° und 180°",
                "2": "Winkel über 360° und negative Winkel",
                "3": "Vorzeichen vorher vorhersagen, dann rechnen und vergleichen"
              },
              "typeHint": "Zahlfeld mit Rundungstoleranz (eigener Taschenrechner im Gradmaß)",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-streifzug-paare-suchen",
          "number": "",
          "title": "Streifzug: Paare suchen",
          "blocks": [
            {
              "id": "sinwerte-exakt",
              "title": "Exakte Sinus- und Kosinuswerte zuordnen",
              "description": "Besonderen Winkeln (Vielfache von 30° und 45°) ihren exakten Sinus- oder Kosinuswert zuordnen.",
              "coverage": "new",
              "levels": {
                "1": "90° bis 180°, nur Sinus (Werte bis 90° kennen die Kinder aus Klasse 9, `trig-sonderwerte`)",
                "2": "0° bis 360°, Sinus und Kosinus",
                "3": "verschiedene Schreibweisen desselben Werts (1/√2, √2/2, 0,7071) und Bogenmaß"
              },
              "typeHint": "Zuordnen als Paar-Spiel (Winkelkärtchen ↔ Wertkärtchen, auch Dezimalnäherungen)",
              "digital": "gut"
            },
            {
              "id": "sinwerte-winkel-finden",
              "title": "Zu einem exakten Wert alle Winkel finden",
              "description": "Zu Werten wie sin(α) = √3/2 alle Winkel zwischen 0° und 360° angeben.",
              "coverage": "new",
              "levels": {
                "1": "sin(α) = 1/2",
                "2": "cos(α) = −√2/2",
                "3": "Werte im Bogenmaß als Vielfache von π angeben"
              },
              "typeHint": "Mehrfach-Zahlfeld (Reihenfolge egal)",
              "digital": "gut"
            }
          ],
          "optional": true
        },
        {
          "id": "k10-6-3-winkel-im-bogenmass",
          "number": "6.3",
          "title": "Winkel im Bogenmaß",
          "blocks": [
            {
              "id": "bogenmass-umrechnen",
              "title": "Zwischen Grad- und Bogenmaß umrechnen",
              "description": "Winkel vom Gradmaß ins Bogenmaß umrechnen und umgekehrt, als Vielfaches von π und als Dezimalzahl.",
              "coverage": "new",
              "levels": {
                "1": "90°, 180°, 360°, 45° ↔ π/2, π, 2π, π/4",
                "2": "30°, 120°, 270°, 5π/3",
                "3": "beliebige Winkel auf zwei Nachkommastellen, Winkel über 360° und negative Winkel"
              },
              "typeHint": "π-Vielfachen-Feld (☐/☐ · π) bzw. Zahlfeld mit Rundungstoleranz",
              "digital": "gut"
            },
            {
              "id": "bogenmass-paare",
              "title": "Grad- und Bogenmaß-Angaben zuordnen",
              "description": "Kärtchen mit Winkeln im Grad- und im Bogenmaß zu Paaren ordnen.",
              "coverage": "new",
              "levels": {
                "1": "Vielfache von 90°",
                "2": "Vielfache von 30° und 45°, gemischt mit Dezimalzahlen",
                "3": "Dezimalzahlen ohne π (2,62 ↔ 150°)"
              },
              "typeHint": "Zuordnen (Paare)",
              "digital": "gut"
            },
            {
              "id": "bogenmass-bogenlaenge",
              "title": "Das Bogenmaß als Bogenlänge deuten",
              "description": "Erkennen, dass das Verhältnis von Bogenlänge und Radius nur vom Winkel abhängt, und Bogenlängen am Kreis mit b = x · r berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Quotient b : r für drei Radien berechnen",
                "2": "Bogenlänge aus Bogenmaß und Radius",
                "3": "Winkel im Bogenmaß aus Bogenlänge und Radius, dann ins Gradmaß"
              },
              "typeHint": "Kreisausschnitte mit verschiedenen Radien (Anzeige), Tabelle mit Quotientenzeile, Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "bogenmass-graph",
              "title": "Sinus- und Kosinusgraphen im Bogenmaß lesen",
              "description": "Am Graphen mit π-Einteilung Nullstellen, Hoch- und Tiefpunkte in einem Bereich angeben und fehlende Koordinaten ablesen.",
              "coverage": "new",
              "levels": {
                "1": "Nullstellen der Sinusfunktion von 0 bis 2π",
                "2": "Hoch- und Tiefpunkte der Kosinusfunktion von −π bis 3π",
                "3": "fehlende x-Koordinaten zu gegebenem y-Wert (zwei Lösungen je Periode)"
              },
              "typeHint": "Graph mit x-Achse in Vielfachen von π/2 (Anzeige), π-Vielfachen-Felder bzw. Zahlfelder mit Toleranz",
              "digital": "gut"
            },
            {
              "id": "bogenmass-gleichung-loesen",
              "title": "Gleichungen sin(x) = c und cos(x) = c lösen",
              "description": "Mit Skizze und Taschenrechner alle Lösungen in einem Intervall angeben und die Lösungsmenge periodisch beschreiben.",
              "coverage": "new",
              "levels": {
                "1": "sin(x) = 1, cos(x) = 0 (exakt, ohne TR)",
                "2": "sin(x) = 0,8 für 0 ≤ x ≤ 2π (zweite Lösung über π − x₁)",
                "3": "cos(x) = −0,4 für 0 ≤ x ≤ 4π, alle Lösungen mit k angeben"
              },
              "typeHint": "Mehrfach-Zahlfeld mit Rundungstoleranz; schwer mit Feld „x ≈ ☐ + k · 2π“",
              "digital": "gut"
            },
            {
              "id": "bogenmass-modus",
              "title": "Grad- und Bogenmaß beim Taschenrechner unterscheiden",
              "description": "Erkennen, welche Ergebnisse durch den falschen Winkelmodus entstanden sind, und die richtigen Werte angeben.",
              "coverage": "new",
              "levels": {
                "1": "sin(90°) im Bogenmaß-Modus gerechnet",
                "2": "sin(π) im Gradmodus",
                "3": "Umrechnungsformel für eine Tabellenkalkulation wählen"
              },
              "typeHint": "Richtig/Falsch, Korrektur als Zahlfeld",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-6-4-sinusfunktionen-mit-parametern",
          "number": "6.4",
          "title": "Sinusfunktionen mit Parametern",
          "blocks": [
            {
              "id": "sinparam-verschiebung-x",
              "title": "Verschiebungen in x-Richtung beschreiben",
              "description": "Den Graphen von sin(x − c) als Verschiebung um c nach rechts bzw. links erkennen.",
              "coverage": "new",
              "levels": {
                "1": "sin(x − 1), sin(x + 2)",
                "2": "Verschiebung um π/2, π/4",
                "3": "sin(x + 1,5) = sin(x − (−1,5)) deuten, drei Graphen zuordnen"
              },
              "typeHint": "Zuordnen (Graph ↔ Gleichung) bzw. Auswahl „um ☐ nach links / rechts“",
              "digital": "gut"
            },
            {
              "id": "sinparam-verschiebung-y",
              "title": "Verschiebungen in y-Richtung beschreiben",
              "description": "Den Graphen von sin(x) + d als Verschiebung nach oben oder unten erkennen.",
              "coverage": "new",
              "levels": {
                "1": "sin(x) + 1",
                "2": "sin(x) − 1,5",
                "3": "größter und kleinster Wert und Mittellinie angeben"
              },
              "typeHint": "Zuordnen bzw. Lückentext mit Auswahl",
              "digital": "gut"
            },
            {
              "id": "sinparam-amplitude",
              "title": "Die Amplitude durch den Faktor a verändern",
              "description": "Den Graphen von a · sin(x) als Streckung in y-Richtung erkennen und die Amplitude angeben.",
              "coverage": "new",
              "levels": {
                "1": "2 · sin(x), 0,5 · sin(x)",
                "2": "drei Graphen mit a = 2; 0,5; 1/3 zuordnen",
                "3": "negatives a (Spiegelung an der x-Achse)"
              },
              "typeHint": "Zuordnen, Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "sinparam-periode",
              "title": "Die Periode durch den Faktor b verändern",
              "description": "Den Graphen von sin(b · x) als Streckung oder Stauchung in x-Richtung erkennen und die Periode p = 2π/b berechnen.",
              "coverage": "new",
              "levels": {
                "1": "sin(2x), sin(0,5x)",
                "2": "sin(3x), sin(x/4), sin(2/3 · x)",
                "3": "b aus der Periode bestimmen (p = 5 → b = 2π/5)"
              },
              "typeHint": "π-Vielfachen-Feld für die Periode, Zuordnen",
              "digital": "gut"
            },
            {
              "id": "sinparam-ablesen",
              "title": "Parameter aus der Funktionsgleichung ablesen",
              "description": "Die Gleichung in die Form a · sin(b · (x − c)) + d bringen und a, b, c, d sowie Amplitude und Periode angeben.",
              "coverage": "new",
              "levels": {
                "1": "3 · sin(2x) + 1",
                "2": "sin(2x − π) umformen zu sin(2(x − π/2))",
                "3": "1,5 · sin(3x + π) − 1 (c negativ), Gradmaß-Argument sin(2α − 40°)"
              },
              "typeHint": "Formel-Baustein mit Parameterfeldern, Umformen des Arguments mit Lücken",
              "digital": "gut"
            },
            {
              "id": "sinparam-gleichung-aus-graph",
              "title": "Funktionsgleichungen aus Graphen bestimmen",
              "description": "Aus einem Graphen Amplitude, Periode und Verschiebungen ablesen und eine passende Gleichung angeben.",
              "coverage": "new",
              "levels": {
                "1": "nur a und b verändert",
                "2": "zusätzlich d",
                "3": "alle vier Parameter, mehrere richtige Gleichungen (Prüfung durch Vergleich der Funktionswerte)"
              },
              "typeHint": "Formel-Baustein „f(x) = ☐ · sin(☐ · (x − ☐)) + ☐“ mit π-Vielfachen-Feldern",
              "digital": "gut"
            },
            {
              "id": "sinparam-skizzieren",
              "title": "Graphen allgemeiner Sinusfunktionen skizzieren",
              "description": "Aus den Parametern Nullstellen, Hoch- und Tiefpunkte bestimmen und den Graphen ohne Wertetabelle skizzieren.",
              "coverage": "new",
              "levels": {
                "1": "2 · sin(x) von 0 bis 2π",
                "2": "3 · sin(4x) von 0 bis π",
                "3": "sin(0,5x) − 1 bzw. 2 · sin(2(x − π/4)) (ohne TR)"
              },
              "typeHint": "Punkte setzen (Hoch-, Tief-, Nulldurchgangspunkte, keine Koordinatenanzeige), App verbindet zur Kurve",
              "digital": "gut"
            },
            {
              "id": "sinparam-steckbrief",
              "title": "Gleichungen zu einem Steckbrief aufstellen",
              "description": "Aus einer Beschreibung („um π/4 nach links verschoben, Periode π, Amplitude 3, um 1 nach unten verschoben“) die Gleichung bilden.",
              "coverage": "new",
              "levels": {
                "1": "zwei Angaben",
                "2": "drei Angaben",
                "3": "vier Angaben, Stauchung als Faktor b deuten"
              },
              "typeHint": "Formel-Baustein mit Parameterfeldern",
              "digital": "gut"
            },
            {
              "id": "sinparam-fehler",
              "title": "Fehler beim Ablesen von Parametern finden",
              "description": "Vorgegebene Lösungen prüfen: Periode statt b eingesetzt, Amplitude als Abstand von Hoch- und Tiefpunkt, Vorzeichen von c.",
              "coverage": "new",
              "levels": {
                "1": "Amplitude doppelt so groß abgelesen",
                "2": "b = Periode statt b = 2π/p",
                "3": "sin(2x − π/2) als Verschiebung um π/2 gedeutet"
              },
              "typeHint": "Richtig/Falsch, Korrektur im Formel-Baustein",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-6-5-periodische-vorgaenge-modellieren",
          "number": "6.5",
          "title": "Periodische Vorgänge modellieren",
          "blocks": [
            {
              "id": "sinmodell-parameter",
              "title": "Parameter aus Daten bestimmen",
              "description": "Aus größtem und kleinstem Wert und der Periode einer Messreihe a, b und d berechnen.",
              "coverage": "new",
              "levels": {
                "1": "Werte glatt, Periode 12 Monate (b = π/6)",
                "2": "Periode 24 Stunden bzw. 12,4 Stunden",
                "3": "Messwerte mit Lücken, Maximum und Minimum aus Nachbarwerten schätzen"
              },
              "typeHint": "Tabelle bzw. Punktwolke (Anzeige), Formel-Baustein mit Lücken für a, b, d",
              "digital": "gut"
            },
            {
              "id": "sinmodell-verschiebung",
              "title": "Die Verschiebung in x-Richtung bestimmen",
              "description": "Die Stelle ablesen, an der der Graph die Mittellinie steigend schneidet, und c festlegen.",
              "coverage": "new",
              "levels": {
                "1": "Minimum bei x = 0 (Verschiebung um eine Viertelperiode)",
                "2": "Temperaturkurve mit Minimum im Januar",
                "3": "Zeitangaben in Uhrzeit (Hochwasser um 11:40 Uhr) in Stunden umrechnen"
              },
              "typeHint": "Graph mit Mittellinie, Zahlfeld mit Toleranz, dann vollständige Gleichung",
              "digital": "gut"
            },
            {
              "id": "sinmodell-auswerten",
              "title": "Mit Sinusmodellen Werte bestimmen und deuten",
              "description": "Mit einer Modellgleichung Werte zu Zeitpunkten berechnen und Zeitpunkte zu Werten (auch mit Hilfe des Graphen) bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Wert zu einem Zeitpunkt",
                "2": "fehlende Monatswerte einer Tabelle berechnen",
                "3": "Zeitpunkte des nächsten Hoch- und Niedrigwassers"
              },
              "typeHint": "Zahlfeld mit Toleranz (TR im Bogenmaß), Antwortsatz",
              "digital": "gut"
            },
            {
              "id": "sinmodell-frequenz",
              "title": "Periode und Frequenz umrechnen",
              "description": "Mit f = 1/T zwischen Periodenlänge und Frequenz wechseln und Schwingungsgleichungen aufstellen.",
              "coverage": "new",
              "levels": {
                "1": "Periode 0,01 s → Frequenz",
                "2": "Frequenz 440 Hz → Periode in ms",
                "3": "Gleichung einer Schwingung mit gegebener Frequenz und Amplitude (b = 2π · f)"
              },
              "typeHint": "Zahlfeld mit Einheit, Formel-Baustein",
              "digital": "gut"
            },
            {
              "id": "sinmodell-bewerten",
              "title": "Sinusmodelle beurteilen",
              "description": "Prüfen, ob ein Sinusmodell eine Situation angemessen beschreibt, und Fehlerquellen benennen.",
              "coverage": "new",
              "levels": {
                "1": "gleichmäßige Hin- und Rückfahrt (Zickzack) statt Sinuskurve",
                "2": "Tageslänge nahe dem Polarkreis (Werte 0 und 24 h begrenzen)",
                "3": "Modellwerte und Messwerte vergleichen, größte Abweichung finden"
              },
              "typeHint": "Auswahl mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "sinmodell-regression",
              "title": "Sinusmodelle mit Regression anpassen",
              "description": "Eine Sinuskurve per Hand an Messwerte anpassen und mit dem Ergebnis einer Sinus-Regression aus GeoGebra vergleichen.",
              "coverage": "new",
              "levels": {
                "1": "saubere Daten, eine Periode",
                "2": "Daten mit Streuung",
                "3": "Daten über mehrere Perioden mit Ausreißer, Sinus-Regression in GeoGebra durchführen, Parameter eintragen und mit der eigenen Anpassung vergleichen"
              },
              "typeHint": "Graph ziehen (Anfasser für Hoch- und Tiefpunkt, keine Parameteranzeige, Prüfung mit Toleranz); schwer zusätzlich Regressionsergebnis eintragen (Parameterfelder a, b, c, d mit Toleranz)",
              "digital": "eingeschränkt (die Regression läuft in GeoGebra auf dem eigenen Gerät; in der App Anpassen per Hand und Eintragen des Ergebnisses)"
            }
          ]
        },
        {
          "id": "k10-6-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-per-riesenrad",
              "title": "Das Riesenrad",
              "description": "Wie lange ist man pro Fahrt über einer bestimmten Höhe? Aus der Höhenformel einen Kosinuswert, daraus einen Winkel und damit eine Zeit bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "Höhen über und unter der Mitte, Zeit über dieser Höhe",
                "2": "andere Höhen, Zeit unter dieser Höhe",
                "3": "Zeit über der Höhe in ganzen Sekunden"
              },
              "typeHint": "Zahlenlücken mit Rundung (Taschenrechner auf DEG)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-per-hafen",
              "title": "Das Hafenfenster",
              "description": "Wann ist der Wasserstand hoch genug, dass ein Schiff auslaufen darf? Zeitfenster aus einer Sinusfunktion bestimmen.",
              "coverage": "new",
              "levels": {
                "1": "ein Zeitfenster",
                "2": "dazu das zweite Zeitfenster nach der Periode",
                "3": "dazu die Gesamtzeit pro Tag"
              },
              "typeHint": "Zahlenlücken (Winkel, Uhrzeiten)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-per-loesungen",
              "title": "Wie viele Lösungen?",
              "description": "Gleichungen wie sin(x) = 0,5 in einem Winkelbereich lösen, auch wenn der Taschenrechner nur eine Lösung nennt.",
              "coverage": "new",
              "levels": {
                "1": "Bereich von 360°, sin oder cos mit ±0,5, dazu eine Gleichung mit Sonderfall",
                "2": "dasselbe über 720°",
                "3": "Bereich von 1 080°, Anzahl und größte Lösung, Warum-Frage"
              },
              "typeHint": "Zahlenlücken (geordnete Lösungen), Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-per-zeiger",
              "title": "Wann stehen die Zeiger übereinander?",
              "description": "Aus den Winkelgeschwindigkeiten der Uhrzeiger berechnen, wann sie übereinander, gegenüber oder im rechten Winkel stehen.",
              "coverage": "new",
              "levels": {
                "1": "gegenüber oder übereinander, Winkel je Minute",
                "2": "gegenüber oder übereinander, Winkel in mehreren Minuten",
                "3": "rechter Winkel zum ersten oder zweiten Mal, Anzahl 22"
              },
              "typeHint": "Zahlenlücken mit Rundung, Zahlenlücke für die Anzahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-per-wellenreiter",
              "title": "Spiel: Wellenreiter",
              "description": "Stelle Amplitude, Faktor b, Verschiebung und Mittellinie der Wellenbahn f(x) = a · sin(b · (x − c)) + d ein, damit der Gleiter durch die Ringe fliegt. Am Ende auch Kosinuskurven mit Hindernis.",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Parameter einstellen, Ringe auf einer Achse im Bogenmaß treffen), allein am Tablet",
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
      "id": "k10-kapitel-7",
      "number": "7",
      "title": "Zahlbereiche und Grenzprozesse",
      "sections": [
        {
          "id": "k10-7-1-zahlbereiche",
          "number": "7.1",
          "title": "Zahlbereiche",
          "blocks": [
            {
              "id": "zahlbereich-rational-irrational",
              "title": "Rationale und irrationale Zahlen unterscheiden",
              "description": "Entscheiden, ob eine Zahl rational oder irrational ist, und die passende Begründung wählen.",
              "coverage": "new",
              "levels": {
                "1": "Brüche, abbrechende Dezimalzahlen, √2, π",
                "2": "periodische Dezimalzahlen, √(25/4), ∛64, Dezimalzahl mit erkennbarem nichtperiodischem Muster",
                "3": "Terme wie √2 · √8 oder 5 − 2 · √(36 − 4,8²) auswerten und einordnen"
              },
              "typeHint": "Auswahl (rational / irrational) mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "zahlbereich-einordnen",
              "title": "Zahlen den Zahlbereichen zuordnen",
              "description": "Zahlen in ein Mengendiagramm mit ℕ, ℤ, ℚ und ℝ einsortieren (jeweils der kleinste Zahlbereich).",
              "coverage": "new",
              "levels": {
                "1": "natürliche, negative und gebrochene Zahlen, π",
                "2": "√100, √(64/25), 0,3̅",
                "3": "∛(−1), 0,101 001 000 1…, √0,04"
              },
              "typeHint": "Zuordnen per Ziehen in verschachtelte Bereiche (Mengendiagramm)",
              "digital": "gut"
            },
            {
              "id": "zahlbereich-aussagen",
              "title": "Aussagen über Zahlbereiche prüfen",
              "description": "Aussagen wie „−3 ∈ ℚ“ oder „eine ganze Zahl ist immer auch eine natürliche Zahl“ beurteilen und Lücken mit nie, manchmal, immer füllen.",
              "coverage": "new",
              "levels": {
                "1": "Element-Aussagen mit einfachen Zahlen",
                "2": "Aussagen zwischen Zahlbereichen",
                "3": "für welche Bereiche gilt eine Eigenschaft (Mitte zweier Zahlen, Gegenzahl, Kehrwert) – Mehrfachauswahl"
              },
              "typeHint": "Richtig/Falsch bzw. Auswahl-Lücken (nie / manchmal / immer auch)",
              "digital": "gut"
            },
            {
              "id": "zahlbereich-beispiele",
              "title": "Zahlen mit vorgegebenen Eigenschaften angeben",
              "description": "Eigene Beispiele angeben (irrationale Zahl zwischen 2 und 3, rationale Zahl, die Wurzel aus einem Bruch ist) bzw. eine Dezimalzahl rational oder irrational fortsetzen.",
              "coverage": "new",
              "levels": {
                "1": "rationale Zahl zwischen zwei Brüchen",
                "2": "Dezimalzahl periodisch fortsetzen",
                "3": "irrationale Zahl zwischen 1,41 und 1,42 als Wurzel angeben"
              },
              "typeHint": "offene Antwort, geprüft durch Bedingung; Fortsetzung als Auswahl der Ziffernfolge",
              "digital": "gut"
            },
            {
              "id": "zahlbereich-ordnen",
              "title": "Reelle Zahlen ordnen",
              "description": "Wurzeln, Brüche, periodische und nichtperiodische Dezimalzahlen der Größe nach ordnen.",
              "coverage": "new",
              "levels": {
                "1": "Wurzeln und ganze Zahlen",
                "2": "Brüche und periodische Dezimalzahlen dicht beieinander (1/3; 0,333; 0,3̅)",
                "3": "negative Wurzeln und Brüche gemischt"
              },
              "typeHint": "Sortieren",
              "digital": "gut"
            },
            {
              "id": "zahlbereich-widerspruchsbeweis",
              "title": "Einen Widerspruchsbeweis nachvollziehen",
              "description": "Die Schritte des Beweises, dass √2 (oder √3) irrational ist, in die richtige Reihenfolge bringen und Lücken ergänzen.",
              "coverage": "new",
              "levels": {
                "1": "Schritte ordnen, Gerüst mit Überschriften",
                "2": "Lücken im Beweis füllen (gerade / ungerade)",
                "3": "Beweis für √10 aus Kärtchen mit einem falschen Kärtchen bauen"
              },
              "typeHint": "Sortieren (Beweiskärtchen), danach Lückentext mit Auswahl",
              "digital": "gut"
            },
            {
              "id": "zahlbereich-wurzel-zahlengerade",
              "title": "Irrationale Zahlen auf der Zahlengeraden darstellen",
              "description": "√2 als Diagonale eines Einheitsquadrats auf die Zahlengerade übertragen und weitere Wurzeln konstruieren.",
              "coverage": "new",
              "levels": {
                "1": "√2",
                "2": "√8 als Diagonale eines Quadrats mit Seite 2",
                "3": "3√2 bzw. √5 über ein Rechteck 1 × 2"
              },
              "typeHint": "Figur mit Zirkelbogen (Anzeige), Punkt auf der Zahlengeraden setzen (Toleranz, keine Zahlenanzeige)",
              "digital": "eingeschränkt (Konstruktion mit Zirkel bleibt analog; Ersatz: Punkt setzen)"
            },
            {
              "id": "zahlbereich-periodisch-bruch",
              "title": "Periodische Dezimalzahlen in Brüche umwandeln",
              "description": "Rein- und gemischt-periodische Dezimalzahlen mit dem Differenzverfahren in Brüche umwandeln.",
              "coverage": "new",
              "levels": {
                "1": "0,4̅, 0,1̅2̅",
                "2": "0,3̅4̅5̅, 2,7̅",
                "3": "gemischt-periodisch (0,12̅)"
              },
              "typeHint": "Umformungskette mit Lücken (· 100, Differenz, : 99), Bruchfeld mit Kürzen",
              "digital": "gut"
            },
            {
              "id": "zahlbereich-fehler",
              "title": "Fehlerhafte Begründungen korrigieren",
              "description": "Begründungen zur Irrationalität prüfen („√9 ist irrational, weil es eine Wurzel ist“, „3,3̅ ist irrational, weil es nicht abbricht“).",
              "coverage": "new",
              "levels": {
                "1": "Wurzel aus Quadratzahl",
                "2": "periodische Zahl als irrational bezeichnet",
                "3": "viele Nachkommastellen, aber abbrechend"
              },
              "typeHint": "Richtig/Falsch mit Korrekturkärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-7-2-grenzprozesse",
          "number": "7.2",
          "title": "Grenzprozesse",
          "blocks": [
            {
              "id": "heron-vergleich",
              "title": "Heron-Verfahren und Intervallschachtelung als Grenzprozesse deuten",
              "description": "An vorgegebenen Tabellen beider Verfahren (aus Klasse 9 bekannt, `wurzel-heron`, `wurzel-intervall`) erkennen, dass sich die Werte √a beliebig dicht nähern, und die Annäherung vergleichen; das Verfahren selbst wird nicht erneut geübt.",
              "coverage": "new",
              "levels": {
                "1": "ablesen, ab welchem Schritt die erste Nachkommastelle stabil ist",
                "2": "Annäherung von oben (Heron) gegen Einschachteln von beiden Seiten beschreiben",
                "3": "Tabellenblatt-Formeln für das Heron-Verfahren (=(A2+B2)/2, =C2/A3) zuordnen und begründen, warum der Grenzwert irrational ist"
              },
              "typeHint": "zwei Tabellen (Anzeige), Zahlfeld für den Abstand zum Grenzwert, Auswahl mit Begründungskärtchen",
              "digital": "gut"
            },
            {
              "id": "folge-glieder",
              "title": "Glieder von Zahlenfolgen berechnen",
              "description": "Zu einer Bildungsvorschrift aₙ die ersten Glieder berechnen und in einer Tabelle oder einem Diagramm darstellen.",
              "coverage": "new",
              "levels": {
                "1": "aₙ = 1/n, aₙ = 2 + 1/n",
                "2": "aₙ = n/(n + 1), aₙ = 5 − 1/n²",
                "3": "aₙ = (−1)ⁿ/n (abwechselndes Vorzeichen)"
              },
              "typeHint": "Tabelle mit Lücken (Brüche oder Dezimalzahlen), Punkte setzen",
              "digital": "gut"
            },
            {
              "id": "folge-grenzwert-vermuten",
              "title": "Grenzwerte von Folgen vermuten",
              "description": "Aus Tabelle oder Graph eine Vermutung für den Grenzwert angeben oder erkennen, dass die Folge keinen Grenzwert hat.",
              "coverage": "new",
              "levels": {
                "1": "aₙ = 3 + 1/n",
                "2": "aₙ = 0,5 − (1/n)², aₙ = 5 + n² (divergent)",
                "3": "Grenzwert in Limes-Schreibweise angeben (lim aₙ = ☐), Folge von unten bzw. oben"
              },
              "typeHint": "Zahlfeld bzw. Auswahl „kein Grenzwert“",
              "digital": "gut"
            },
            {
              "id": "folge-graph-zuordnen",
              "title": "Folgen und Graphen zuordnen",
              "description": "Bildungsvorschriften den Punktdiagrammen zuordnen und Grenzwerte angeben.",
              "coverage": "new",
              "levels": {
                "1": "drei Folgen mit verschiedenen Grenzwerten",
                "2": "Annäherung von oben und von unten",
                "3": "eine divergente Folge darunter"
              },
              "typeHint": "Zuordnen (Vorschrift ↔ Diagramm), Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "folge-abstand",
              "title": "Abstand zum Grenzwert untersuchen",
              "description": "Bestimmen, ab welchem Glied der Abstand zum Grenzwert kleiner als 0,1, 0,01 oder 0,001 ist.",
              "coverage": "new",
              "levels": {
                "1": "aₙ = 1/n (Abstand < 0,01 ab n = 101)",
                "2": "aₙ = 2 + 3/n",
                "3": "exponentielle Folge aₙ = 50 − 20 · 0,6ⁿ (TR bzw. Logarithmus)"
              },
              "typeHint": "Tabellenblatt-Ansicht bzw. Zahlfeld",
              "digital": "gut"
            },
            {
              "id": "grenzwert-null-komma-neun",
              "title": "0,9̅ = 1 als Grenzprozess verstehen",
              "description": "Die Folge 0,9; 0,99; 0,999; … als 1 − 0,1ⁿ schreiben und erklären, warum 0,9̅ gleich 1 ist.",
              "coverage": "new",
              "levels": {
                "1": "Glieder und Abstand zu 1 berechnen",
                "2": "Folge als 1 − 0,1ⁿ erkennen",
                "3": "Aussagen zu 0,9̅ < 1 begründet widerlegen (auch über 1/3 = 0,3̅)"
              },
              "typeHint": "Tabelle mit Lücken, Lückentext mit Auswahl, Richtig/Falsch",
              "digital": "gut"
            },
            {
              "id": "grenzwert-exponentiell",
              "title": "Zerfall und begrenztes Wachstum als Grenzprozess deuten",
              "description": "Den Grenzwert von Folgen wie aₙ = 50 − 20 · 0,6ⁿ oder bₙ = 10 + 4 · 0,5ⁿ angeben und im Sachkontext deuten.",
              "coverage": "new",
              "levels": {
                "1": "aₙ = 0,5ⁿ → 0",
                "2": "Folgen der Form S ± k · bⁿ",
                "3": "Funktion f(x) = 8 · 0,4ˣ mit Abstand zur Asymptote kleiner 0,01 (ab welchem x)"
              },
              "typeHint": "Zahlfeld, Auswahl der Deutung",
              "digital": "gut"
            },
            {
              "id": "asymptote-verhalten",
              "title": "Das Verhalten von Graphen am Rand untersuchen",
              "description": "Beschreiben, wie sich f(x) = 1/x, 1/x² oder 2 + 1/x³ verhalten, wenn x immer größer wird, immer kleiner wird oder sich 0 nähert, und Asymptoten angeben.",
              "coverage": "new",
              "levels": {
                "1": "1/x für große x",
                "2": "1/x² für x → 0 von beiden Seiten",
                "3": "2 + 1/x³, Gleichungen von zwei Funktionen mit vorgegebener Asymptote angeben (offene Antwort)"
              },
              "typeHint": "Graph (Anzeige), Lückentext mit Auswahl (wird immer größer / immer kleiner / nähert sich ☐), Asymptoten-Gleichungen",
              "digital": "gut"
            },
            {
              "id": "grenzwert-vergleich",
              "title": "Grenzprozesse vergleichen",
              "description": "Verschiedene Näherungsverfahren (Heron-Verfahren, n-Ecke im Kreis, 0,9; 0,99; …, radioaktiver Zerfall, begrenztes Wachstum) ihrem Grenzwert zuordnen und Gemeinsamkeiten benennen.",
              "coverage": "new",
              "levels": {
                "1": "drei Verfahren und Grenzwerte",
                "2": "fünf Verfahren",
                "3": "Unterschiede benennen (Annäherung von oben, von unten, abwechselnd; Grenzwert irrational oder rational)"
              },
              "typeHint": "Zuordnen (Verfahren ↔ Grenzwert ↔ Darstellung), Satzkarten zu Gemeinsamkeiten",
              "digital": "gut"
            },
            {
              "id": "folge-fehler",
              "title": "Fehlschlüsse bei Grenzwerten erkennen",
              "description": "Argumente wie „unendlich durch unendlich geht nicht“ oder „abwechselndes Vorzeichen heißt divergent“ prüfen.",
              "coverage": "new",
              "levels": {
                "1": "Folge mit wachsendem Nenner hat Grenzwert 0",
                "2": "n/(n² + 1) hat Grenzwert 0 trotz wachsendem Zähler",
                "3": "(−1)ⁿ · 10/n konvergiert gegen 0"
              },
              "typeHint": "Richtig/Falsch mit Begründungskärtchen",
              "digital": "gut"
            }
          ]
        },
        {
          "id": "k10-7-knobeln",
          "number": "",
          "title": "Knobeln und Spielen",
          "blocks": [
            {
              "id": "knobel-zahl-periode",
              "title": "Periodenlänge-Detektiv",
              "description": "Erkennen, wann 1/n endlich ist, Periodenlängen bestimmen und begründen, warum die Periode nie länger als n − 1 ist.",
              "coverage": "new",
              "levels": {
                "1": "drei endliche Brüche 1/n nennen, Begründung",
                "2": "Periodenlängen aus Dezimalzahlen ablesen, längste Periode wählen",
                "3": "mögliche Reste, Periodenlänge von 1/n, Schubfach-Begründung"
              },
              "typeHint": "Zahlenlücken mit Bedingung (verschieden), Tabelle mit Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zahl-neuner",
              "title": "Ist 0,999… gleich 1?",
              "description": "Mit dem Abziehverfahren periodische Dezimalzahlen in Brüche verwandeln und damit zeigen, dass 0,999… genau 1 ist.",
              "coverage": "new",
              "levels": {
                "1": "Periode mit einer Ziffer",
                "2": "Periode mit zwei Ziffern",
                "3": "0,d999… ergibt eine endliche Dezimalzahl"
              },
              "typeHint": "Zahlenlücken, Bruchfeld, Auswahl mit Rückmeldung",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zahl-achilles",
              "title": "Achilles und die Schildkröte",
              "description": "Die Teilstrecken von Zeno berechnen, die Zeit des Einholens bestimmen und verstehen, warum unendlich viele Teilstrecken endlich lang sind.",
              "coverage": "new",
              "levels": {
                "1": "Teilstrecken, Einholzeit, Strecke",
                "2": "dazu die Auswahl zu Zenos Behauptung",
                "3": "wie viel fehlt nach vier Teilstrecken"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zahl-koch",
              "title": "Die Koch-Schneeflocke",
              "description": "Anzahl der Kanten, Umfang und Fläche der Kochschen Schneeflocke berechnen: unbegrenzter Umfang bei begrenzter Fläche.",
              "coverage": "new",
              "levels": {
                "1": "Kanten und Kantenlänge, Umfang nach Schritt 2 oder 3",
                "2": "Umfang bis Schritt 3 oder 4, Faktor 4/3, unbegrenzt",
                "3": "Fläche, Grenzwert 1,6"
              },
              "typeHint": "Tabelle mit Zahlenlücken, Zahlenlücken, Auswahl",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "knobel-zahl-wurzel",
              "title": "Warum manche Wurzeln nicht rational sind",
              "description": "Den Widerspruchsbeweis mit Lücken ergänzen: Aus Auswahllisten die passenden Terme und Wörter wählen.",
              "coverage": "new",
              "levels": {
                "1": "√2, √3, √5 oder √7, zwei Lücken",
                "2": "√2, √3, √5 oder √7, vier Lücken",
                "3": "√3, √5, √7 oder √11, fünf Lücken"
              },
              "typeHint": "Auswahllücken im Beweistext",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-zahl-zwischen-duell",
              "title": "Spiel: Zwischen-Duell",
              "description": "Auf dem Zahlenstrahl stehen 0 und 1. Abwechselnd einen neuen Bruch nennen, der zwischen den Nachbarn des zuletzt genannten Bruchs liegt. Wer keinen mehr findet, verliert. Danach: Warum gewinnt, wer klug zählt, und was wäre ohne Nennergrenze?",
              "coverage": "new",
              "levels": {},
              "typeHint": "Spiel (Bruchkachel antippen, Zahlenstrahl mit Lücke), gegen die App oder zu zweit an zwei Tablets, mit Entdeckung nach dem Spiel (Gerade oder ungerade, Dichtheit der Brüche)",
              "digital": "gut",
              "entwurf": true
            },
            {
              "id": "spiel-zahl-folgenfaenger",
              "title": "Spiel: Folgenfänger",
              "description": "Eine Folge wird als Punktreihe gezeigt. Lege die Linie y = g auf den Grenzwert und ein Band darum, das die Glieder einfängt. Die App färbt die Punkte im Band. Das Band zählt nur, wenn die Linie auf dem Grenzwert liegt.",
              "coverage": "new",
              "levels": {
                "1": "Bandbreite vorgegeben, Linie auf den Grenzwert und alle Glieder ab n = 20 ins Band",
                "2": "Linie auf den Grenzwert, Bandbreite vorgegeben (bis ±0,01), kleinstes n finden, ab dem alle Glieder im Band liegen",
                "3": "Band mit höchstens ±0,1 wählen oder erkennen, dass bei Folgen ohne Grenzwert kein schmales Band passt"
              },
              "typeHint": "Spiel (Linie mit Schieber, Tippen ins Bild oder Plus und Minus, Bandbreite, Zahlfeld für n, Punktdiagramm der Folge), allein am Tablet",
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
