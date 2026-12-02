# Leitfaden für Aufgaben

Verbindlich für alle Block-Generatoren (`src/content/blocks/*.ts`). Zielgruppe: Gymnasium in Niedersachsen, Klasse 5 bis 13. Die Beispiele unten stammen aus Klasse 5 (10–11 Jahre); für höhere Jahrgänge gelten die Grundsätze sinngemäß. Die Lernenden üben selbstständig auf dem iPad. Inhaltliche Vorgabe ist der Katalog des Jahrgangs (`docs/KATALOG-KLASSE-<N>.md`).

## 1. Sinnvoll: Jeder Block übt genau eine Kompetenz

- Der Blocktitel ist das Versprechen. Jede Aufgabe des Blocks übt **genau diese Kompetenz**, keine zweite nebenbei.
  - Beispiel: Zu „Brüche erweitern“ gehört kein Kürzen und kein Vergleichen.
- Vorwissen, das der Block voraussetzt, bleibt einfach. Die Schwierigkeit liegt in der Kompetenz selbst, nicht in großen Zahlen drumherum.
- **Stufen:**
  - leicht: Grundidee, kleine Zahlen, Zwischenschritte als eigene Schritte abgefragt (Gerüst)
  - mittel: Standardaufgabe, wie sie im Unterricht geübt wird
  - schwer: Gymnasialniveau, darf fordern (größere Zahlen, Umkehraufgabe, Sonderfall, Begründen durch Auswahl), aber ohne Tricks
- Die Beschreibungen der Stufen im Katalog (`docs/KATALOG-KLASSE-<N>.md`, daraus erzeugt `src/content/catalog*.ts`) sind die Vorgabe.
- **Eindeutigkeit:** Jede Lücke hat genau eine richtige Antwort.
  - Wenn es mehrere gibt (z. B. „nenne einen Teiler“), dann Mehrfachauswahl oder die Aufgabe so formulieren, dass es eindeutig wird („den größten“, „vollständig gekürzt“, „der Größe nach“).
- **Fachlich korrekt:** Fachbegriffe wie im Unterricht üblich (Summand, Faktor, Quotient, Zähler, Nenner, Quader, Kante, Fläche …), keine Rundungsartefakte.
- **Realistische Werte:** kein 3 m großer Hund, keine Tafel Schokolade mit 3 kg.

## 2. Klar verständlich

- **Anweisung:** ein kurzer Satz, das Verb vorne, Du-Form.
  - Gut: „Schreibe als Bruch.“ · „Setze <, > oder = ein.“ · „Färbe 3/4 des Rechtecks.“
  - Nicht: „Überlege dir, wie man … könnte, und trage dann … ein.“
- **Sachaufgaben:** höchstens 2–3 kurze Sätze Situation (als `intro` oder im ersten Satz), dann die Frage. Keine Füllwörter und keine verschachtelten Nebensätze.
- **Zahlen:** Zahlen ab 10 000 mit schmalem Leerzeichen gliedern (`formatNumber`), Kommazahlen mit Komma, Geld mit zwei Nachkommastellen, Einheiten immer dazu.
- **Tipp (`hint`):** der nächste Denkschritt als Frage oder Handgriff mit den Zahlen der Aufgabe, der die Lösung **nicht** verrät („Wie viele Teile hat das Ganze?“).
  - Nicht den Rechenweg vorführen: „Nimm 24 m, ziehe 7 m zweimal ab und halbiere den Rest“ ist zu viel, „Was musst du von 24 m abziehen, bevor du halbierst?“ ist richtig.
  - Höchstens 2 Sätze und 25 Wörter, Klasse 5 und 6 höchstens 12 Wörter je Satz. Die Anweisung nicht wiederholen, die richtige Option nicht nennen.
  - Hilfestufen bleiben getrennt: Tipp, „Noch ein Tipp“ (`hintShow`), Fehlerkarte und Lösungsweg sagen jeweils etwas Neues. Details in `AUFTRAG-TIPPS.md`.
- **Lösungsweg (`explanation`):** 1–2 Zeilen, der Rechenweg in Kurzform („3/4 = 9/12, weil Zähler und Nenner mal 3“).
- **Gezielte Fehlerhinweise (`mistakes`)** für die 1–3 häufigsten Fehler des Blocks, kindgerecht formuliert.
  - Beispiele: nur den Zähler erweitert, Zähler und Nenner vertauscht, Übertrag vergessen, Fläche statt Umfang, Einheit nicht umgerechnet.
  - Das ist wichtiger als jede Deko.

## 3. Motivierend

- **Abwechslungsreiche, echte Kontexte aus der Welt von 10-Jährigen:**
  - Schule, Klassenfahrt, Sportverein, Haustiere, Zoo, Kochen/Backen, Taschengeld, Minecraft-artiges Bauen (ohne Markennamen), Fahrradtour, Garten, Schwimmbad
  - Niedersachsen: Harz, Heide, Nordsee, Hannover, Braunschweig
- Pro Block mit Sachbezug **mindestens 6–8 verschiedene Kontexte**, damit sich Wiederholungen nicht gleich anfühlen.
- Aufgaben dürfen **neugierig machen**: kleine Rätsel („Ich denke mir eine Zahl …“), Detektiv- oder Knobelcharakter auf Stufe 3, überraschende, aber echte Fakten.
- **Erfolgserlebnisse:** Stufe leicht muss für fast alle schaffbar sein, mit Gerüst in Schritten. Schwer wird es über die Stufen, nicht in der ersten Aufgabe.
- **Keine Abwertung, kein Zeitdruck.** Formulierungen freundlich und sachlich, ohne Babysprache.

## 4. Grundsätze der Lehrkraft

- **Eingabehilfen verraten nie die Lösung.**
  - Kein Zahlenwert an Säulen oder Markern, keine Stepper mit Zahl.
  - Keine Auswahl, bei der man die Antwort am Muster erkennt: Ablenker sind typische Fehler, nicht absurde Werte.
- **Wo möglich eingebettete Eingaben statt Multiple Choice** (die Eingaben sitzen in der Darstellung): Lücke im Term, Zähler/Nenner als Lücken im Bruch, Ziffern im schriftlichen Rechenschema, Kästchen färben, Punkt im Koordinatensystem setzen, Tabelle ausfüllen. Auswahl nur, wenn die Kompetenz ein Entscheiden ist (Eigenschaften, Begriffe, „stimmt das?“).
- **Kopfrechenfreundlich:** Außer in Blöcken zum schriftlichen Rechnen gilt kein Taschenrechner. Zahlen so wählen, dass man sie im Kopf oder mit kurzer Notiz schafft.
- **Realitätscheck** bei Sachaufgaben: Ergebnis muss plausibel sein (keine 7,3 Kinder, kein Rest bei „wie viele Busse“ ohne Aufrunden-Frage).
- **Nur, was laut Katalog in diesem Abschnitt vorkommt.** Nichts vorwegnehmen aus späteren Kapiteln, z. B. keine Dezimalzahlen im Kapitel Brüche vor 7.7, keine Brüche in Kapitel 2.
- **Nicht digital übbare Kompetenzen:** Konstruieren mit Geodreieck, Zeichnen mit Lineal und Messen an echten Gegenständen werden nicht gebaut.
  - Ausnahme: Es gibt eine ehrliche digitale Ersatzform, die dieselbe Kompetenz prüft. Beispiel: „Welche Linie ist parallel zu g?“ statt „Zeichne eine Parallele“ prüft nur das Erkennen und nicht das Zeichnen, deshalb dann den Blocktitel nicht überstrapazieren, sondern im Bericht nennen.

## 5. Technik

- Format: `src/content/types.ts`. Referenz: `src/content/blocks/k1-runden.ts`.
  - Stufe 1 mit Zwischenschritt
  - `mistakes`
  - Rechnen intern in ganzen Zahlen: Kleinsteinheiten, Brüche als Zähler/Nenner-Paare, Dezimalzahlen als ganze Zahl · 10⁻ⁿ
- Gut gemachte Beispiele aus Kapitel 1: `k1-daten.ts`, `k1-groessen.ts`.
- Block-IDs exakt wie im Katalog. `levels` nach den Stufen im Katalog, lückenlos.
- Jede Aufgabe mit Sachkontext setzt `context` (für den Varianz-Test).
- `npm run test:content -- <block-ids>` muss grün sein:
  - Varianz: möglichst ≥ 60 verschiedene Aufgaben je Stufe, Minimum 20
  - Kontexte: ≥ 6 bei Sachaufgaben-Blöcken
- **Review wie eine Mathelehrkraft:** Je Block und Stufe 2–3 Beispiele als Klartext erzeugen (Skript im Scratchpad) und kritisch lesen: fachlich richtig, eindeutig, verständlich, motivierend, realistisch? Erst dann ist ein Block fertig.
