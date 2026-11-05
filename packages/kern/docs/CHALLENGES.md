# Challenges: Teams in der Klasse

Challenges und „Klasse gegen Klasse“ sind eine Plattform-Funktion: Sie laufen in Merici (Mathe), Angelektron (Physik) und Nutrotto (Informatik) mit demselben Code im Kern.

| Teil | Ort |
|---|---|
| Server (Routen, Stand, Regeln) | `packages/kern/server/challenge/challenges.ts`, `duels.ts` |
| Tabellen (Textbausteine, wie `courseSchemaSql`) | `packages/kern/server/challenge/challenge-schema.ts` |
| Schnittstelle zum Fach (Server) | `packages/kern/server/challenge/subject.ts`, Bausteine für Block-Fächer in `block-subject.ts` |
| Fach der App (Server) | Weiche `server/challenge.app.ts` jeder App |
| Vertrag Client und Server | `packages/kern/src/shared/challenge-types.ts`, `duel-types.ts` |
| Teamnamen | `packages/kern/src/shared/teamNames.ts`, Wörter je App in `src/shared/teamWords.app.ts` |
| Oberfläche | `packages/kern/src/ui/challenge/*`; Schnittstelle zum Fach in `subject.ts`, Weiche `src/ui/challenge.app.ts` jeder App |
| Einbindung in der App | Routen in `server/api.ts` (`challengeRoutes`, `duelRoutes`), Migration (Merici Schema 44/45, Angelektron 45, Nutrotto 4), Router (`teacherChallenges`, `teacherChallenge`, `teacherDuel`), `App.tsx`, Reiter „Challenges“ und Klasseneinstellung in `Teacher.tsx`, Karten auf der Startseite der Kinder in `Book.tsx` |

Der Endpunkt-Vertrag steht unten in `challenge-types.ts` und `duel-types.ts`.

Ziel: Gemeinsam üben macht Spaß und spornt an, ohne dass Einzelne bloßgestellt werden. Teams sammeln richtige Aufgaben. Sichtbar ist nur, was ein Team geschafft hat, nie, wer wie viel beigetragen hat. Das gilt auch für die Lehrkraft.

Grundsatz: Es gibt keine Ranglisten von Kindern und keinen Zeitdruck. Challenges sind ein freiwilliger Rahmen für Teams.

## Ablauf

### Einstellung je Klasse

Im Klassenreiter „Einstellungen“ gibt es zwei Schalter:

- Challenges an oder aus (Standard: aus)
- Wie die Teams entstehen: „Zufällig, ausgewogen“ (Standard), „Ganz zufällig“ oder „Kinder wählen selbst“

### Anlegen

Die Lehrkraft legt die Challenge im Reiter „Challenges“ oben an. Dabei legt sie fest:

- **Klasse**
- **Anzahl der Teams:** 2 bis 6, jedes Team braucht mindestens 3 Kinder (bei 9 Kindern also höchstens 3 Teams; der Dialog zeigt es, der Server prüft es). Vorschlag: 3 bis 5 Kinder je Team.
- **Was zählt:** „Punkte“ (Stufe je Aufgabe) oder „Aufgaben“ (jede richtige Aufgabe 1).
- **Thema (optional):** mehrere Kapitel und/oder Abschnitte aus demselben Buch (`topics`, höchstens 30), Auswahl wie bei „Wer ist zuerst sicher“. Dann zählen nur Aufgaben aus der Vereinigung dieser Übungen; eine leere Liste heißt kein Thema. Der Server füllt `label` je Eintrag und liefert `topicsLabel` (z. B. „Kapitel 2 komplett · 1.3, 1.4“). Ältere Daten mit einem einzelnen `topic` gelten als Liste mit einem Eintrag. Bei „zuerst sicher“ zählt der Anteil über die Vereinigung (Stand beim Start und Zuwachs entsprechend), und der Jahrgang jedes Eintrags muss zu allen Klassen passen.
- **Zeitraum:** Standard ist heute plus 6 Tage.
- **Tagesziel je Kind:** Standard 15 Punkte bzw. 6 Aufgaben. Das Ziel des Teams ist dieser Wert mal Teamgröße. Je Kind und Tag zählen höchstens 2 mal Ziel je Kind (Standard 30 Punkte bzw. 12 Aufgaben).
- **Zeitfenster:** Standard 7 bis 20 Uhr.

Die Challenge beginnt im Zustand `forming`.

### Teams bilden

**Zufällig, ausgewogen** (Standard):

- Stärke eines Kindes ist sein Fleiß der letzten 6 Wochen vor dem Anlegen bzw. Neu-Mischen: die zählenden Punkte nach denselben Regeln wie die Challenge (Punktequellen des Fachs, Zählart, Deckel je Übung und Tag, Höchstmenge je Kind und Tag, Jahrgangsfilter ohne Thema; das Thema der Challenge zählt dafür nicht).
- Die Kinder werden nach Stärke in Gruppen von etwa „Teamzahl“ Kindern geteilt (stärkste zuerst). Kinder ohne Punkte kommen in die mittlere Gruppe.
- Jede Gruppe wird gemischt und reihum auf die Teams verteilt (je Kind ein Team, das in dieser Gruppe noch am wenigsten hat, bei Gleichstand zufällig). Die Teamgrößen unterscheiden sich um höchstens 1. „Neu mischen“ ergibt wieder ausgewogene, aber andere Teams.
- Die Stärke existiert nur während des Verteilens im Speicher: Sie wird weder gespeichert noch an Lehrkraft oder Kinder geliefert, auch nicht in Antworten. Die Lehrkraft sieht nur den Hinweis „Teams sind ausgewogen gemischt.“
- Technisch steht der Modus als `team_mode = 'random'` mit `balanced = 1` (Klasseneinstellung, Spalte wird bei jedem Öffnen nachgerüstet) bzw. `balanced: true` im `settings_json` (Challenge); in der API heißt er `balanced`. Bestehende Einstellungen und Challenges mit `random` bleiben „ganz zufällig“.

**Ganz zufällig:**

- Der Server mischt die Kinder gleichmäßig auf die Teams.
- Die Lehrkraft kann neu mischen und Kinder per Antippen tauschen.
- Namen und Bilder kann sie würfeln.

**Kinder wählen selbst:**

- Auf ihrer Startseite sehen die Kinder die Teams (Name, Bild, Größe) und tippen eins an. Ein Team darf höchstens aufgerundet „Kinder geteilt durch Teams“ Kinder haben, danach ist es voll.
- Ein Team kann seinen Namen würfeln.
- Die Lehrkraft sieht, wer noch kein Team hat.

### Start

- Die Lehrkraft tippt auf „Challenge starten“. Ab dann zählen die Punkte (`running`).
- Kinder ohne Team kommen beim Start auf die kleinsten Teams.
- Beim Start muss jedes Team mindestens 3 Kinder haben, sonst bleibt die Challenge in `forming` (die Lehrkraft verteilt neu).

### Ende

- Nach dem letzten Tag ist die Challenge automatisch beendet (`ended`). Die Lehrkraft kann sie auch vorher beenden.
- Danach sieht die Klasse noch 7 Tage lang das Ergebnis.

## Punkte

Gezählt werden die Runden, die die Punktequellen des Fachs liefern (siehe „Punkte je Fach“), das sind in Mathe und Physik die Runden aus `results`: alle Übungsrunden (frei, Hausaufgabe, Serie, Plan).

- **Was zählt:** richtig gelöste Aufgaben. Ergebnis `first` zählt voll, `second` (richtig im zweiten Versuch) **halb**. Zwillingsaufgaben (`twin`) und falsche Aufgaben zählen nicht.
- **Wert je Aufgabe:** Zählart „Punkte“: die Stufe (1, 2 oder 3). Zählart „Aufgaben“: 1. Angezeigt wird gerundet: Kinder sehen ganze Zahlen, die Lehrkraft eine Nachkommastelle.
- **Welche Übungen:** Mit gewähltem **Thema** nur dessen Übungen. Ohne Thema (Fächer mit Jahrgängen, also Mathe und Physik) die Übungen des **Klassenjahrgangs und eines Jahrgangs darunter**; noch tiefere Jahrgänge zählen nicht, damit Ältere nicht Aufgaben der Klasse 5 sammeln. Übungen ohne bekannten Jahrgang und Klassen ohne Jahrgang zählen ohne Einschränkung. Informatik kennt keine Jahrgänge: dort gibt es nur das Thema.
- **Deckel je Übung:** Je Kind, Übung und Tag zählen höchstens `capPerBlock` Aufgaben (Standard 10).
- **Höchstmenge je Kind und Tag:** über alle Übungen zusammen höchstens `capPerKidDay` (Standard 2 mal Ziel je Kind), damit ein Kind den Tag nicht allein holt.
- **Zeitfenster:** Es zählt nur, was zwischen `fromHour` und `toHour` gespeichert wurde, nach Ortszeit Europe/Berlin.
- **Wer zählt:** Nur Kinder, die beim Speichern der Runde Mitglied des Teams sind. Kinder, die die Klasse später verlassen, behalten ihre Punkte im Team und zählen weiter für die Teamgröße (Ziel bleibt).
- **Tagessieg:** Das Team, dessen Tagessumme sein Tagesziel (Ziel je Kind mal Teamgröße) zuerst erreicht, gewinnt den Tag. Die Balken zeigen den Anteil am eigenen Ziel. Der Zeitpunkt ergibt sich aus den Zeitstempeln der Runden.
- **Berechnung:** Der Stand wird beim Abruf aus den Runden berechnet. Gespeichert wird nur, wer in welchem Team ist.

## Fairness und Schutz vor Fälschung

Ausgangspunkt war eine Prüfung durch „pfiffige Schüler“. Umgesetzt ist:

1. **„Wer ist zuerst sicher“ zählt nur den Zuwachs seit dem Start.** Beim Start (alle Klassen haben zugestimmt) wird je Kind festgehalten, welche Übungen des Themas schon sicher sind (`duel_classes.baseline_json`). Gewählt wurde das Festhalten des Stands und nicht eine Neuberechnung nur aus Runden seit dem Start, weil „sicher“ sich nur im Lernstand sauber berechnen lässt (alle Runden, Stufen, Meisterung): dieselbe Regel wie überall, und das Verständliche bleibt: „Neu sicher seit Start“. Der Wert eines Kindes ist der Anteil der beim Start noch nicht sicheren Übungen, die inzwischen sicher sind. Kinder, bei denen schon alles sicher war, haben nichts mehr zu gewinnen und zählen nicht mit. Der Wert der Klasse ist der Mittelwert über die übrigen Kinder.
   **Jahrgang:** Das Thema muss zum Jahrgang jeder beteiligten Klasse passen (Server prüft; Klassen ohne bekannten Jahrgang zählen nicht mit). Bei verschiedenen Jahrgängen ist nur „Wer übt mehr“ möglich (faire Entscheidung: nicht das Thema des niedrigsten Jahrgangs, damit keine Klasse Stoff übt, den sie noch nicht hatte; der Dialog sperrt „zuerst sicher“ dann und bietet sonst nur Bücher dieses Jahrgangs an). Informatik hat keine Jahrgänge, dort entfällt die Prüfung.
2. **Thema und Zählart** auch für Team-Challenges und „Wer übt mehr“ (siehe oben, „Punkte“). Standard ohne Thema bei Team-Challenges: Klassenjahrgang und ein Jahrgang darunter.
3. **Tagesziel je Teamgröße** mit Höchstmenge je Kind und Tag (siehe oben).
4. **Einfrieren:** Beim Start einer Klasse gegen Klasse wird die Kinderliste je Klasse festgehalten (`kids_json`). Der Nenner „Punkte je Kind“ ist diese Zahl. Neuzugänge zählen weder im Nenner noch mit ihren Punkten. Kinder, die die Klasse verlassen, zählen mit ihren Punkten weiter (der genaue Zeitpunkt des Austritts wird nicht gespeichert, ihre Runden im Zeitraum zählen daher alle). Der Sieger wird beim Ende festgeschrieben, auch bei „Wer übt mehr“ (`winner_json`; bei Gleichstand steht dort `null`). Danach ändert keine Neuberechnung den Sieger. Team-Challenges: Punkte entfernter Kinder bleiben dem Team. Duelle aus der Zeit vor dem Einfrieren werten wie bisher mit der aktuellen Klasse.
5. **Teamgröße:** Mindestens 3 Kinder je Team (beim Anlegen geprüft, der Dialog sperrt zu hohe Teamzahlen, der Start prüft es noch einmal). Bei Selbstwahl höchstens aufgerundet Kinder durch Teams.
6. **Zweiter Versuch zählt halb.**
7. **Antworten für Kinder** (`/api/my-challenges`): Mitglieder und Namen nur für das eigene Team. Andere Teams zeigen Name, Bild, Farbe, Größe und Punkte. Punkte sind ganze Zahlen, `wonAt` ist leer.
8. **Sieger bei „zuerst sicher“ nach Zeitpunkt der Runde:** Nach jedem gespeicherten Ergebnis (`POST /api/results`) prüft der Server laufende Duelle der Klasse des Kindes (`duelsAfterRound`). Erreicht eine Klasse damit das Ziel, steht der Sieger mit dem Zeitpunkt dieser Runde fest. Erreichen mehrere Klassen das Ziel, ehe jemand es bemerkt (z. B. durch gelöste Kurs-Level, die diese Prüfung nicht auslösen), gilt ersatzweise die letzte Runde der Klasse im Thema; es entscheidet der frühere Zeitpunkt, nicht der höhere Wert. Diese Ersatzregel ist eine Näherung: Übt eine Klasse nach Erreichen des Ziels weiter, kann ihr Zeitpunkt zu spät liegen.
9. **Schutz gegen Fälschung ohne Prüfung der Antworten auf dem Server:**
   - **Bremse:** Höchstens 20 gespeicherte Runden je Kind und Stunde (`POST /api/results` antwortet sonst mit 429 und einem freundlichen Text). Gezählt wird in `results` mit Serverzeit.
   - **Mindestzeit je Aufgabe:** Aus dem Runden-Protokoll (`log_json`) zählt eine Aufgabe nicht, wenn ihre letzte Prüfung weniger als 3 Sekunden nach der letzten Prüfung der Aufgabe davor liegt.
   - **Zurückgehaltene Runden:** Beginnt das Protokoll mehr als eine Stunde vor dem Speichern, zählt die Runde nicht für Challenges und Duelle (für den Lernstand schon).
   - **Grenzen:** Vom Gerät des Kindes kommen nur die `at`-Zeitstempel der Prüfungen im Protokoll (`CheckLog.at`). Sie sind kein Beweis: Wer das Protokoll selbst baut, kann sie setzen. Der Server selbst setzt nur `created_at` (Speicherzeitpunkt) und sieht kein Aufgabenende. Für die erste Aufgabe einer Runde gibt es keine Mindestzeit (es fehlt ein Startzeitpunkt). Ohne Protokoll (Protokolle sind ausgeschaltet oder verworfen) lässt sich nichts prüfen, die Runde zählt dann. Kurs-Level in Informatik stammen von der Prüfung auf dem Server und werden so nicht gefiltert; die Bremse gilt nur für Übungsrunden. Solange der Server die Antworten nicht selbst prüft, bleiben die Maßnahmen eine Hürde gegen einfache Tricks, kein Schutz gegen bewusste Fälschung.

## Ansichten

### Kind

- **Startseite:** eine Karte „Mein Team“ mit Tierbild, Teamname und den Balken aller Teams für heute samt Tagesziel. Darunter steht „Tagessiege: 2“.
- **Team-Seite:** Ein Tipp auf die Karte öffnet die Seite. Dort stehen die Mitglieder des eigenen Teams, nur die Namen, die Tage im Überblick und die Regeln in zwei Sätzen.
- **Teams wählen** (nur bei „Kinder wählen selbst“): Die Teams stehen als Karten mit Mitgliedern da, ein Tipp tritt bei. Im eigenen Team kann man den Namen würfeln.

### Lehrkraft

- **Liste:** Oben gibt es den neuen Reiter „Challenges“. Er zeigt laufende Challenges zuerst und hat den Knopf „Neue Challenge“.
- **Detailseite** (für den Beamer):
  - große Balken je Team für heute, mit Ziellinie
  - Tagessiege
  - Teams mit Mitgliedern
  - im Zustand `forming`: mischen, tauschen, würfeln und „Challenge starten“
  - „Beenden“ im ⋯-Menü

## Teamnamen und Bilder

Die Teamnamen stehen in `packages/kern/src/shared/teamNames.ts` (Tiernamen im Plural und die Eigenschaften ab Klasse 10 liefert jede App in `src/shared/teamWords.app.ts`):

- **Aufbau:** Sie bestehen aus Eigenschaft und Tier, z. B. „Die flinken Rechenmäuse“. Jedes Tier hat ein Bild aus `lucide-react` (Schlüssel in `TEAM_ANIMALS`).
- **Stufung nach Alter:**
  - Klasse 5/6: verspielt
  - Klasse 7 bis 9: frech
  - ab Klasse 10: mit Augenzwinkern, gern mit Mathe-Wortspiel
- **Feste Listen:** Es gibt keine freie Eingabe, damit niemand beleidigende Namen wählen kann.
- **Prüfung der Kombinationen:** Jede Kombination muss unauffällig sein.
- **Eindeutigkeit:** Innerhalb einer Challenge kommen Name und Tier nur einmal vor.

## Daten (Merici Schema 44, Angelektron 45, Nutrotto 4; Text in `challenge-schema.ts`)

Die Einstellungen (Zählart, Ziel je Kind, Höchstmenge, Thema) stehen in `challenges.settings_json`.

### `class_challenge_prefs`

| Spalte | Bedeutung |
|---|---|
| `class_id` | Primärschlüssel |
| `enabled` | Challenges an oder aus |
| `team_mode` | wie die Teams entstehen |

### `challenges`

| Spalte | Bedeutung |
|---|---|
| `id` | |
| `class_id` | |
| `teacher_id` | |
| `title` | |
| `team_mode` | |
| `settings_json` | |
| `state` | |
| `starts_on` | |
| `ends_on` | |
| `created_at` | |
| `ended_at` | |

### `challenge_teams`

| Spalte | Bedeutung |
|---|---|
| `id` | |
| `challenge_id` | |
| `name` | |
| `icon` | |
| `color` | |
| `sort` | |

### `challenge_members`

| Spalte | Bedeutung |
|---|---|
| `challenge_id` | |
| `team_id` | |
| `student_id` | |
| `joined_at` | |

Primärschlüssel ist `(challenge_id, student_id)`. Damit ist jedes Kind in einer Challenge in genau einem Team.

## Klasse gegen Klasse

Hier treten ganze Klassen gegeneinander an. Sichtbar sind nur Klassenwerte, nie einzelne Kinder. Den Vertrag regelt `packages/kern/src/shared/duel-types.ts`.

### Ablauf

1. **Einladen:**
   - Im Reiter „Challenges“ wählt die Lehrkraft „Klasse gegen Klasse“.
   - Sie legt fest: ihre Klasse, 1 bis 3 weitere Klassen der Schule (gefiltert nach Jahrgang), die Art und den Zeitraum (Standard: eine Woche).
2. **Zustimmen:**
   - Klassen derselben Lehrkraft gelten sofort als zugestimmt.
   - Klassen anderer Lehrkräfte sehen im Reiter „Challenges“ die Einladung mit „Annehmen“ und „Ablehnen“.
   - Haben alle zugestimmt, läuft das Duell (`running`).
   - Lehnt eine Klasse ab, läuft es mit den übrigen weiter, solange noch zwei Klassen dabei sind. Sonst ist es `declined`.
3. **Ende:**
   - Nach `endsOn` ist das Duell vorbei, oder die Erstellerin beendet es vorher.
   - Bei `mastery` steht der Sieger fest, sobald eine Klasse das Ziel erreicht. Das Duell läuft trotzdem bis `endsOn` weiter, damit alle Klassen weiterlernen können.

### Arten

**Wer übt mehr** (`practice`):

- Die Punkte zählen wie bei den Team-Challenges (Zählart Punkte oder Aufgaben, zweiter Versuch halb, optional ein Thema, Deckel je Kind, Übung und Tag, Zeitfenster).
- Die Summe der Klasse wird durch die Zahl der Kinder beim Start geteilt. Das ergibt „Punkte je Kind“ mit einer Nachkommastelle.
- Gezählt wird ab dem Start.
- Sieger ist am Ende die Klasse mit dem höchsten Wert; er wird beim Ende festgeschrieben.

**Wer ist zuerst sicher** (`mastery`):

- Das Thema ist ein Kapitel oder ein Abschnitt aus dem Buch des Jahrgangs. Es muss zum Jahrgang aller Klassen passen.
- Gemessen wird der **Zuwachs seit dem Start**: Für jedes Kind zählt der Anteil der beim Start noch nicht sicheren Übungen des Themas, die inzwischen sicher sind. Grundlage ist derselbe „sicher“-Stand wie im Lernstand der Lehrkraft.
- Der Wert ist der Mittelwert über die Kinder (Liste beim Start festgehalten), ohne Kinder, die beim Start alles schon konnten.
- Ziel: Standard 80 %. Sieger ist die Klasse, die das Ziel zuerst erreicht; es entscheidet der Zeitpunkt der Runde (siehe „Fairness“).
- Alle Klassen eines Duells bekommen dasselbe Thema.

### Ansichten

- **Lehrkraft:**
  - Der Reiter „Challenges“ hat zwei Abschnitte: „In der Klasse“ (Teams) und „Klasse gegen Klasse“.
  - Offene Einladungen stehen oben.
  - Die Detailseite ist für den Beamer gedacht: große Balken je Klasse und das Ziel (bei `mastery`). Bei `practice` kommt eine kleine Kurve über die Tage dazu.
- **Kind:**
  - Auf der Startseite steht eine Karte „Klasse gegen Klasse“ mit den Balken der Klassen. Die eigene Klasse ist hervorgehoben.
  - Dazu ein kurzer Satz, was zählt.
  - Keine Einzelwerte.

### Daten (Merici Schema 45, in den anderen Apps zusammen mit den Challenge-Tabellen)

Dazu kommen zwei Spalten an `duel_classes`: `kids_json` (Kinder beim Start) und `baseline_json` (Stand der Themen-Übungen je Kind beim Start). Sie werden bei jedem Öffnen der Datenbank nachgerüstet (`ensureDuelFreezeColumns` in `challenge-schema.ts`), ohne neue Schema-Version. Duelle ohne diese Werte (aus der Zeit davor) werten wie bisher.

**`duels`**

| Spalte | Inhalt |
|---|---|
| `id` | |
| `kind` | |
| `title` | |
| `settings_json` | |
| `state` | |
| `starts_on` | |
| `ends_on` | |
| `created_by` | |
| `created_at` | |
| `ended_at` | |

**`duel_classes`**

| Spalte | Inhalt |
|---|---|
| `duel_id` | |
| `class_id` | |
| `invited_at` | |
| `accepted_at` | |
| `accepted_by` | |
| `declined_at` | |

Der Primärschlüssel von `duel_classes` ist `(duel_id, class_id)`.

## Punkte je Fach

Der Kern zählt nicht selbst, was eine Aufgabe wert ist. Jede App meldet in `server/challenge.app.ts` ihre **Punktequellen** (`PointSource.rounds`: Runden der angegebenen Kinder im Zeitraum, jede mit zählenden Einheiten `{ key, points, tasks?, half? }`) und optional ihre **Themen** (`mastery`: `resolveTopic`, `items`, `sure`, `fitsGrade`), die für „Wer ist zuerst sicher“ und für das Thema von Challenges und „Wer übt mehr“ gebraucht werden. Optional liefert `gradeOfUnit` den Jahrgang einer Übung. Der Kern legt darüber die gemeinsamen Regeln: Zeitfenster, Deckel je Kind, Einheit und Tag (`capPerBlock`), Teams, Tagesziel, Klassenwerte.

| App | Punktequellen | „Wer ist zuerst sicher“ |
|---|---|---|
| Mathe (Merici) | `results`: Stufe je richtig gelöster Aufgabe (`first`/`second`, keine Zwillinge) | Anteil sicherer Übungen eines Kapitels/Abschnitts im Buch eines Jahrgangs (`sureState` des Lernstands) |
| Physik (Angelektron) | wie Mathe (`results`) | wie Mathe |
| Informatik (Nutrotto) | `results` der Codierwerkstatt wie Mathe, dazu **Kurs-Level** | Thema ist ein Kapitel/Abschnitt der Codierwerkstatt (wie Mathe) oder ein Kapitel der Programmierkurse |

### Regel für Informatik

Nutrotto speichert zwei Arten von Arbeit: Übungsrunden der Codierwerkstatt (wie in Mathe mit Stufen) und Kurs-Level (`course_progress`, ein Level ist gelöst oder nicht, ohne Stufe). Ein Level ist eine ganze Programmieraufgabe und dauert länger als eine Aufgabe einer Übung. Deshalb gilt:

- Ein **erstmals gelöstes Kurs-Level** bringt **6 Punkte** (`COURSE_LEVEL_POINTS`), so viel wie eine Übungsrunde aus 3 Aufgaben der Stufe 2; in der Zählart „Aufgaben“ sind es 3 (`COURSE_LEVEL_TASKS`).
- Es zählt nur das **Ergebnis**: Anzahl der Versuche, benutzte Hilfen und die Verständnisfrage ändern die Punkte nicht. Wer länger braucht, wird nicht schlechter gestellt, wer Hilfe nimmt, nicht bestraft.
- **Einmal je Kind und Level** (Zeitpunkt = erstes Lösen der aktuellen Fassung). Erneutes Lösen bringt nichts, ein Level in neuer Fassung zählt neu. Der Deckel je Übung und Tag spielt deshalb keine Rolle.
- Es zählen nur Level der Kurse, nicht die der Codierwerkstatt als Kurs (die ist ein Übungsformat und zählt über ihre `results`). Zeitfenster und Tagesziel gelten wie sonst.
- „Sicher“ im Kurs-Kapitel: Anteil der **Pflicht-Level**, die das Kind gelöst hat (hat ein Kapitel keine Pflicht-Level, zählen alle). Der Wert der Klasse ist wie sonst der Mittelwert über die Kinder.

### Wo eine Art fehlt

Hat eine App kein `mastery` in der Weiche, blendet die Oberfläche „Wer ist zuerst sicher“ aus (`duelTopics: null` in `src/ui/challenge.app.ts`) und der Server lehnt sie ab. „Wer übt mehr“ und die Team-Challenges brauchen nur eine Punktequelle und gibt es überall.

## Später

- „Wer ist zuerst sicher im Thema X“
- Modi mit Zeitlimit für Routineübungen
