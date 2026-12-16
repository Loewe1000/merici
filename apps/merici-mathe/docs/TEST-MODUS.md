# Testmodus

In der App heißt es „Test“. Intern heißt es `exam`, denn „Prüfung“ ist in Merici schon die Qualitätsprüfung der Aufgaben.

Gedacht ist der Test für kleine Tests und Ersatzleistungen ohne Note.

## Rahmen

- **Sicherheit am iPad:** Die Schule sperrt die iPads per MDM (Apple Classroom bzw. Jamf Teacher) auf Merici. Merici sorgt nur dafür, dass während eines Tests nichts anderes zu sehen ist.
- **Antworten werden im Browser geprüft**, wie beim Üben. Die Lösungen sind also auf dem Gerät. Das ist bewusst so entschieden (iPad, MDM). Eine Prüfung auf dem Server ist ein mögliches Später.
- **Keine Rückmeldung während des Tests:** kein Richtig oder Falsch, keine Tipps, kein „So geht’s“, keine Lösung, kein Lösungsweg.

## Ablauf

### 1. Anlegen

- **Wo:** Seite „Verteilen“, Reiter „Tests“. Dort entsteht der Test im Editor (Aufgaben, Punkte, Einstellungen). Danach „Verteilen“ an genau eine Klasse. Ergebnis: `POST /api/exams` mit Zustand `planned`.
- **Momentaufnahme:** Beim Verteilen werden die Aufgaben des Tests kopiert. Spätere Änderungen im Editor ändern den verteilten Test nicht.
- **Punkte:** Standard ist die Anzahl der Schritte einer Aufgabe. Die Lehrkraft kann das je Aufgabe im Editor ändern.
- **Einstellungen:**
  - eigene Werte je Kind bei gleicher Form (Standard an)
  - Springen zwischen den Aufgaben (Standard an)
  - Startcode (Standard aus, die Lehrkraft startet selbst)
  - Bearbeitungszeit (Standard aus)

### 2. Gleiche Form

- **Wenn „eigene Werte“ an ist:**
  - Je Aufgabe wird beim Anlegen `formKey(item.task)` gespeichert.
  - Beim Start eines Kindes zieht der Server neue Aufgaben (`generateLike`), bis die Form passt.
  - Klappt das nicht, bekommt das Kind die Aufgabe der Lehrkraft.
- **Form:** Schritte, Art der Knoten und Lücken, Anzahl der Optionen, Anweisungstext mit maskierten Zahlen. Die Funktionen stehen in `src/content/formKey.ts`.
- **Lösungsart:** Variiert z. B. „Fehler in Zeile 2“ oder „kein Fehler“, muss die Form das mit abbilden. Sonst bekommen Kinder verschieden schwere Aufgaben.

### 3. Durchführen

- **Starten:** Die Lehrkraft öffnet die Steuerseite (aus „Ausgeteilt“) und tippt auf „Test starten“. Der Zustand wird `open`, der Code wird erzeugt und groß angezeigt.
- **Startseite des Kindes:** Eine Karte „Test: …“ erscheint. Ist der Startcode an, muss das Kind ihn eingeben. Dann folgt `POST /api/exams/:id/start`.
- **Ab dem Start** hat das Kind einen offenen Versuch. Der Server beantwortet jede andere API-Anfrage mit `423 { code: "exam-active", examId }`. Erlaubt sind nur:
  - `/api/me`
  - `/api/config`
  - `/api/exams/:id/*`
  - `/api/logout`
  - `/api/client-error`
  - `/api/konto/aktivitaet` (Abmelden nach Inaktivität)

  Der Client zeigt dann nur die Testseite, ohne Navigation.
- **Die Testseite:**
  - Aufgaben nacheinander. Mit `navigation` gibt es eine Leiste „1 2 3 …“ zum Springen, die bearbeiteten Aufgaben sind markiert, ohne richtig oder falsch.
  - Die Schritte einer Aufgabe stehen untereinander. Der nächste Schritt erscheint, sobald der vorige ausgefüllt ist, unabhängig davon, ob er richtig ist.
  - Jede Eingabe wird still geprüft (CheckLog mit Status je Lücke und Fehlercodes) und laufend gespeichert (`PUT /answer`, idempotent je Aufgabe).
  - Mit `navigation` bleiben Antworten bis zur Abgabe änderbar.
- **Abgeben:** „Abgeben“ öffnet eine Bestätigung („3 Aufgaben sind noch leer“). Danach `POST /submit`. Das Kind sieht nur „Abgegeben“, keine Punkte, und ist wieder frei.
- **Zeit:**
  - Mit `minutes` endet die Zeit für jedes Kind `minutes` Minuten nach seinem Start. Dann wird automatisch abgegeben.
  - Es zählt die Uhr des Servers. Der Client zeigt nur die Restzeit an.
- **Ausfall:** Bei leerem Akku, verlorenem Netz oder Neuladen geht `GET /run` mit den gespeicherten Antworten weiter. Die Zeit läuft dabei weiter.
- **Beenden:** Die Lehrkraft tippt auf „Test beenden“, der Zustand wird `closed`. Alle offenen Versuche gelten als abgegeben.
- **Nachschreiben:** Die Lehrkraft setzt den Versuch eines Kindes zurück (`reset`) oder legt einen neuen Test an.

### 4. Nachkorrektur

- **Wertung je Schritt:** Jeder Schritt bekommt einen Anteil von 0 bis 1. Alle Felder zählen gleich, derselbe Fehlercode in mehreren Feldern eines Schritts zählt nur einmal.
- **Wertung je Aufgabe:** Punkte = item.points × Mittel der Schrittanteile, auf Viertel gerundet.
- **Hinweise:**
  - `same-mistake`: Dieser Fall wird oben automatisch milder gewertet und angezeigt („Derselbe Fehler in 3 Feldern, als ein Fehler gewertet“).
  - `empty`: Der Schritt ist leer.
- **Ansicht:**
  - nach Aufgabe gruppiert
  - je Aufgabe die häufigsten falschen Antworten gebündelt, mit „für alle mit dieser Antwort“
  - darunter die einzelnen Kinder
  - Punkte überschreiben (0 bis Maximum in Vierteln) mit kurzer Begründung
  - „geprüft“ je Kind und die Anzeige „23 von 30 geprüft“
- **Freigeben** (`release`): Danach sehen die Kinder ihre Prozentzahl und je Aufgabe ihre Punkte. Hat die Lehrkraft eine Begründung geschrieben, sehen sie die auch. Andere Kinder sehen sie nie.
- **Download:** `export.csv` mit Name, Punkten je Aufgabe, Summe und Prozent.

## Daten (Schema 43)

### `exams`

| Spalte | Inhalt |
|---|---|
| id | |
| class_id | |
| worksheet_id | |
| teacher_id | |
| title | |
| settings_json | |
| items_json | |
| state | |
| code | |
| created_at | |
| opened_at | |
| closed_at | |
| released_at | |

### `exam_attempts`

| Spalte | Inhalt |
|---|---|
| exam_id | |
| student_id | |
| started_at | |
| deadline_at | |
| submitted_at | |
| tasks_json | |
| answers_json | |
| overrides_json | |
| reviewed | |

Primärschlüssel ist (exam_id, student_id). Das ist zugleich die Sperre gegen einen zweiten Versuch.

## Später

- Start zu einer festgelegten Uhrzeit
- Antworten auf dem Server prüfen (Lösungen nicht ausliefern)
- Folgefehler über Schritte hinweg erkennen
- Nachteilsausgleich (mehr Zeit für einzelne Kinder)
- PDF je Kind
