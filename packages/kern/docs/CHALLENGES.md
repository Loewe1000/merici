# Challenges: Teams in der Klasse

Challenges und „Klasse gegen Klasse“ sind eine Plattform-Funktion: Sie laufen in Merici Mathe, Merici Physik und Merici Informatik mit demselben Code im Kern.

| Teil | Ort |
|---|---|
| Server (Routen, Stand, Regeln) | `packages/kern/server/challenge/challenges.ts`, `duels.ts` |
| Tabellen (Textbausteine, wie `courseSchemaSql`) | `packages/kern/server/challenge/challenge-schema.ts` |
| Schnittstelle zum Fach (Server) | `packages/kern/server/challenge/subject.ts`, Bausteine für Block-Fächer in `block-subject.ts` |
| Fach der App (Server) | Weiche `server/challenge.app.ts` jeder App |
| Vertrag Client und Server | `packages/kern/src/shared/challenge-types.ts`, `duel-types.ts` |
| Teamnamen | `packages/kern/src/shared/teamNames.ts`, Wörter je App in `src/shared/teamWords.app.ts` |
| Oberfläche | `packages/kern/src/ui/challenge/*`; Schnittstelle zum Fach in `subject.ts`, Weiche `src/ui/challenge.app.ts` jeder App |
| Einbindung in der App | Routen in `server/api.ts` (`challengeRoutes`, `duelRoutes`), Migration (Mathe Schema 44/45, Physik 45, Informatik 4), Router (`teacherChallenges`, `teacherChallenge`, `teacherDuel`), `App.tsx`, Reiter „Challenges“ und Klasseneinstellung in `Teacher.tsx`, Karten auf der Startseite der Kinder in `Book.tsx` |

Der Endpunkt-Vertrag steht unten in `challenge-types.ts` und `duel-types.ts`.

Ziel: Gemeinsam üben macht Spaß und spornt an, ohne dass Einzelne bloßgestellt werden. Teams sammeln richtige Aufgaben. Sichtbar ist nur, was ein Team geschafft hat, nie, wer wie viel beigetragen hat. Das gilt auch für die Lehrkraft.

Grundsatz: Es gibt keine Ranglisten von Kindern und keinen Zeitdruck. Challenges sind ein freiwilliger Rahmen für Teams.

„x üben gerade“: Lehrkraft-Seiten zeigen die Zahl gesamt und je Team bzw. Klasse (`GET /api/challenges/:id/practicing`, `GET /api/duels/:id/practicing`, alle 15 s), die Karte des Kindes nur die anderen aus dem eigenen Team bzw. der eigenen Klasse und nur im Zählfenster (`practicingNow`, mit den Karten alle 60 s). Immer nur Zahlen, nie Namen; bei 0 steht nichts da. Gezählt wird nach derselben Regel wie „Gerade aktiv“ (`server/live.ts`): laufende Runde, letzte Sicherung höchstens 5 Minuten her, und die aktuelle Aufgabe gehört zu einer Übung, die für diese Challenge zählt (Themen- und Jahrgangsregel wie bei den Punkten). Kurs-Level haben keine Übung: Bei einer Regel zählen sie hier nicht mit.

Seite der Schüler:in (nur Lehrkraft, `GET /api/classes/:id/students/:sid/challenge-status`): je laufender Challenge, ob Üben für dieses Kind gerade zählt und warum nicht. Nur der Zustand (Zeitfenster, Tagesmaximum, Übungen mit erreichtem Deckel, Themenregel), keine Mengen.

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
- Kinder ohne Team kommen beim Start auf die kleinsten Teams (bei Gleichstand zufällig).
- Beim Start muss jedes Team mindestens 3 Kinder haben, sonst bleibt die Challenge in `forming` (die Lehrkraft verteilt neu).

### Ende

- Nach dem letzten Tag ist die Challenge automatisch beendet (`ended`). Die Lehrkraft kann sie auch vorher beenden.
- Danach sieht die Klasse noch 7 Tage lang das Ergebnis.

## Punkte

Gezählt werden die Runden, die die Punktequellen des Fachs liefern (siehe „Punkte je Fach“), das sind in Mathe und Physik die Runden aus `results`: alle Übungsrunden (frei, Hausaufgabe, Serie, Plan).

- **Was zählt:** richtig gelöste Aufgaben. Ergebnis `first` zählt voll, `second` (richtig im zweiten Versuch) **halb**. Zwillingsaufgaben (`twin`) und falsche Aufgaben zählen nicht.
- **Wert je Aufgabe:** Zählart „Punkte“: die Stufe (1, 2 oder 3). Zählart „Aufgaben“: 1. Angezeigt wird gerundet: Kinder sehen ganze Zahlen, die Lehrkraft eine Nachkommastelle.
- **Mehr Schritte, mehr Punkte** (`weightSteps`, nur Zählart „Punkte“, bei neuen Challenges an, ältere ohne Feld aus, nur vor dem Start änderbar): Punkte einer richtigen Aufgabe = Stufe mal Faktor nach Schrittzahl (1 Schritt 1, 2 Schritte 1,5, 3 und mehr 2; `stepFactor` in `src/shared/step-weight.ts`), der zweite Versuch zählt weiter halb. Die Schrittzahl steht als `steps` (nur ab 2) im gespeicherten Ergebnis (`items_json`); fehlt sie (ältere Runden, alte Geräte), liest `resultsSource` sie aus dem Lösungsprotokoll (`task.steps`), sonst zählt die Aufgabe 1. Kurs-Level in Merici Informatik haben keine Schritte (immer 1). Deckel je Übung zählen Aufgaben, die Höchstmenge je Kind und Tag Punkte.
- **Welche Übungen:** Mit gewähltem **Thema** nur dessen Übungen. Ohne Thema (Fächer mit Jahrgängen, also Mathe und Physik) die Übungen des **Klassenjahrgangs und eines Jahrgangs darunter**; noch tiefere Jahrgänge zählen nicht, damit Ältere nicht Aufgaben der Klasse 5 sammeln. Übungen ohne bekannten Jahrgang und Klassen ohne Jahrgang zählen ohne Einschränkung. Informatik kennt keine Jahrgänge: dort gibt es nur das Thema.
- **Deckel je Übung:** Je Kind, Übung und Tag zählen höchstens `capPerBlock` Aufgaben (Standard 10).
- **Höchstmenge je Kind und Tag:** über alle Übungen zusammen höchstens `capPerKidDay` (Standard 2 mal Ziel je Kind), damit ein Kind den Tag nicht allein holt.
- **Zeitfenster:** Es zählt nur, was zwischen `fromHour` und `toHour` gespeichert wurde, nach Ortszeit Europe/Berlin. Die Startseite des Kindes zeigt dazu eine kurze Zeile (Karte „Mein Team“, Karte „Klasse gegen Klasse“ bei „Wer übt mehr“, Team-Seite): „Zählt heute bis 20 Uhr“, „Zählt heute ab 7 Uhr“, „Zählt wieder morgen ab 7 Uhr“, „Die Challenge ist vorbei“. Der Client rechnet selbst aus `fromHour`, `toHour`, `startsOn`, `endsOn` (`countingLine` in `kidChallengeUtil.ts`) und wechselt ohne Neuladen.
  - **Zählstand je Kind** (`count` in `StudentChallengeView` und `StudentDuelView`, Berechnung `server/challenge/count-status.ts`, in der home-cards-Antwort): Höchstmenge je Kind und Tag erreicht („Für heute hast du das Maximum erreicht. Morgen zählt es wieder.“), Rest bis dahin („Heute sind noch 12 Punkte möglich.“), Zahl der Übungen mit erreichtem Deckel je Übung („Nimm eine andere Übung.“, ohne Namen der Übungen) und die Themenregel („Es zählen nur Übungen aus …“ bzw. Jahrgangsregel). Der Client setzt daraus einen Status (`countHint`, `KidCountHint.tsx`): Pille „Jetzt zählt’s“ bzw. „Gerade zählt es nicht“, dazu ein kurzer Grund und höchstens eine kleine Zeile (Rest heute, andere Übung, Thema); auf kompakten Karten nur die Pille.
- **Wer zählt:** Nur aktuelle Mitglieder der Klasse, die beim Speichern der Runde schon im Team waren (siehe „Austritt und Beitritt“).
- **Tagessieg:** Das Team, dessen Tagessumme sein Tagesziel (Ziel je Kind mal Teamgröße **an diesem Tag**) zuerst erreicht, gewinnt den Tag. Die Balken zeigen den Anteil am eigenen Ziel. Der Zeitpunkt ergibt sich aus den Zeitstempeln der Runden.
- **Berechnung:** Der Stand wird beim Abruf aus den Runden berechnet. Gespeichert wird, wer in welchem Team ist, und (sobald ein Tag vorbei ist) das Ergebnis dieses Tages (siehe „Festschreiben“).

### Austritt und Beitritt (Team-Challenge, Klasse gegen Klasse)

Die Kinderlisten werden nicht mehr beim Start festgehalten. Es gilt immer die aktuelle Klasse (`memberships`):

- **Austritt:** Das Kind fällt sofort ganz heraus: Teamgröße, Tagesziel, Zahl der Kinder und seine Punkte. Sein Platz im Team (`challenge_members`) wird gelöscht. Bereits abgeschlossene Tage (Tagessiege) sowie beendete Challenges und Duelle bleiben, wie sie waren (siehe „Festschreiben“).
- **Beitritt:** Das Kind ist ab dem Tag seines Beitritts dabei (`memberships.created_at`, Berlin-Tag), seine Punkte zählen erst ab diesem Tag (ab Tagesbeginn, auch Runden vor der Uhrzeit des Beitritts).
  - **Team-Challenge, zufällige oder ausgewogene Teams:** automatisch ins kleinste Team, bei Gleichstand zufällig (`settleChallenges`, beim nächsten Abruf).
  - **Team-Challenge, „Kinder wählen selbst“:** kein automatisches Team. Das Kind wählt auf seiner Karte „Mein Team“ (`POST /api/challenges/:id/join`), die Größenregel (aufgerundet Kinder durch Teams, mit dem neuen Kind gerechnet) gilt wie vorher. Läuft die Challenge schon, darf nur wählen, wer noch kein Team hat; Wechseln gibt es nur vor dem Start. Die Punkte zählen ab dem Tag der Wahl.
  - **Tagesziel:** Ziel je Kind mal Teamgröße des jeweiligen Tages (Mitglieder, die an diesem Tag schon dabei waren). Gäbe es an einem Tag vor dem Start noch niemanden, zählt die heutige Größe.
  - **Wer übt mehr:** Wert der Klasse = Summe über die Tage von (Punkte der Klasse an diesem Tag durch Kinder der Klasse an diesem Tag). Kinder eines Tages sind die aktuellen Mitglieder mit Beitritt bis zu diesem Tag (frühestens ab Beginn des Duells). Der Verlauf (`days`) ist dieselbe Summe bis zum jeweiligen Tag.
  - **Wer ist zuerst sicher:** Anteil über die aktuellen Mitglieder. Wer nach dem Start dazukommt, bekommt beim ersten Abruf seinen Ausgangsstand (`baseline_json`) festgehalten, es zählt nur sein Zuwachs danach (hat er schon alles sicher, zählt er nicht mit). Wer geht, fällt aus dem Mittel.
- **Ältere Duelle:** Haben sie `duel_classes.kids_json` (beim Start festgehaltene Kinder), zählen diese Kinder weiter ab dem Beginn des Duells, auch wenn ihr `created_at` später liegt. Neue Duelle schreiben `kids_json` nicht mehr.

### Festschreiben

Damit Austritt, Beitritt und Bearbeiten nur heute und später wirken, schreibt der Server abgeschlossene Tage fest:

- **Team-Challenge:** `challenges.frozen_json` = `{ days: { Datum: ChallengeDay } }` (Punkte, Sieger, Zeitpunkt und `goals` je Team an dem Tag). Tage vor heute werden beim ersten Abruf festgeschrieben, bei beendeter Challenge alle.
- **Wer übt mehr:** `duels.frozen_json.days` = Zuwachs je Klasse und Tag (Punkte durch Kinder des Tages). Beim Beenden werden alle Tage festgeschrieben. **Wer ist zuerst sicher:** `frozen_json.final` = Endstand beim Beenden (der Sieger steht ohnehin in `winner_json`).
- **Zeitpunkte:** (1) vor jedem Austritt (`beforeLeavingClass` in `leave.ts`, aufgerufen beim Herausnehmen aus der Klasse und beim Entfernen einer IServ-Mitgliedschaft in der Anmeldung), (2) vor jeder Änderung durch „Bearbeiten“, (3) bei jedem Abruf. Der Katalog kommt über `catalog-registry.ts` (die Routen tragen ihn ein).
- **Grenze:** Verschwindet eine Mitgliedschaft auf anderem Weg (SQL, Löschen der Klasse), ohne dass jemand die Tage seit Mitternacht gesehen hat, rechnet der nächste Abruf diese Tage ohne das Kind.

### Bearbeiten

Menüpunkt „Bearbeiten“ auf den Detailseiten (Dialoge `EditChallengeDialog`, `EditDuelDialog`); Endpunkte `PATCH /api/challenges/:id` und `PATCH /api/duels/:id`. Gesperrte Felder stehen im Dialog sichtbar, aber ausgegraut mit kurzem Grund; der Server lehnt sie mit 409 ab.

| | änderbar | fest |
|---|---|---|
| Team-Challenge (vor dem Start und laufend) | Titel, Enddatum (nicht vor heute, nicht vor dem Beginn, höchstens 60 Tage), Zeitfenster `fromHour`/`toHour`, Tagesziel je Kind (die Höchstmenge je Kind und Tag folgt, solange sie 2 mal Ziel war) | Thema, Zählart, Startdatum, Klasse, Teamzahl; Teams nur vor dem Start mischbar |
| Klasse gegen Klasse, bevor zwei Klassen zugestimmt haben (`invited`) | alles: Titel, Art, Zählart, Thema, Ziel, Zeitraum, Zeitfenster; Klassen hinzufügen, Klassen ohne Zustimmung entfernen (nur die einladende Lehrkraft) | Klassen, die schon zugestimmt haben |
| Klasse gegen Klasse, läuft | Enddatum (nicht vor heute), bei „Wer übt mehr“ das Zeitfenster; Klassen hinzufügen, Klassen ohne Zustimmung entfernen | alles andere |
| beendet | nichts | alles |

- **Klassen hinzufügen und entfernen (nur Klasse gegen Klasse, nur die einladende Lehrkraft):** Im Dialog „Bearbeiten“ gibt es den Abschnitt „Klassen“ (`addClassIds`, `removeClassIds` in `PATCH /api/duels/:id`). Geht bei eingeladenen und laufenden Duellen, nicht bei beendeten oder abgelehnten (409).
  - **Hinzufügen:** gleiche Klassenauswahl wie beim Anlegen (`DuelClassPicker`). Höchstens 4 Klassen insgesamt (abgelehnte zählen nicht, eingeladene schon), sonst 400. Eigene Klassen (Rechte wie beim Verteilen) sind sofort dabei. Klassen anderer Lehrkräfte bekommen die übliche Einladung (Reiter „Challenges“, auch bei laufendem Duell) und müssen zustimmen. Eine früher abgelehnte Klasse lässt sich neu einladen.
  - **Entfernen:** nur Klassen, die noch nicht zugestimmt haben (sonst 409). Es bleiben mindestens zwei Klassen (sonst 400). Im Zustand `invited` startet das Duell, sobald nach dem Entfernen alle übrigen zugestimmt haben.
  - **Laufendes Duell:** Es läuft für die übrigen Klassen unverändert weiter. Eine neue Klasse, die noch nicht zugestimmt hat, steht in `Duel.invited` („eingeladen“) und nicht in `Duel.classes`: nicht im Ranking, nicht im Verlauf, nicht in den Kinderkarten, ihre Kinder sehen das Duell noch nicht. Der Start des Duells (`startedAt`) richtet sich nur nach den Klassen von Anfang an; `duel_classes.added_at` markiert die nachträglichen.
  - **Wer übt mehr:** Die neue Klasse zählt rückwirkend ab Beginn des Duells, mit derselben Rechnung je Tag wie die anderen (Punkte des Tages durch Kinder des Tages). Ihre Tage werden bei der nächsten Berechnung festgeschrieben, die festgeschriebenen Werte der anderen Klassen bleiben (`saveFrozen` führt je Datum und je Klasse zusammen).
  - **Wer ist zuerst sicher:** Die neue Klasse bekommt ihren Ausgangsstand (`baseline_json`) beim Hinzufügen (eigene Klasse) bzw. bei der Zustimmung (fremde Klasse), es zählt nur der Zuwachs danach. Ein schon feststehender Sieger bleibt. Das Thema muss zum Jahrgang der neuen Klasse passen (400).
  - **Hinweis:** Auch eine Klassenänderung setzt `edited_json`; die anderen Lehrkräfte sehen „Geändert von … am …“ und die neue Klasse in der Liste bzw. unter „Eingeladen“.
- **Wirkung ab heute:** Vor dem Speichern werden die abgeschlossenen Tage mit der alten Regel festgeschrieben (Zeitfenster, Tagesziel, Teamgrößen). Heute und spätere Tage gelten mit der neuen Regel.
- **Hinweis für die anderen Lehrkräfte:** Jede Änderung der Klasse gegen Klasse speichert `duels.edited_json` (`{ by, at }`). Die Detailseite zeigt den anderen Lehrkräften „Geändert von A. Schulz am 6.11.2026“ (`Duel.edited`). Zustimmungen anderer Klassen bleiben bestehen, der Hinweis ist ihr Signal.

### Wertung und Team des Tages (optional)

Beim Anlegen wählbar, nur vor dem Start änderbar, Standard aus.

- **Ziel zählt mit** (`settings.goalCounts`): Neben den Tagessiegen zählt auch das geschaffte Tagesziel. Wochenwertung je Team = Tagessiege × 2 + Tage mit geschafftem Tagesziel ohne Sieg × 1. Es gewinnt die höchste Wochenwertung, bei Gleichstand mehr Tagessiege, dann mehr Punkte (bzw. Aufgaben), sonst geteilter Sieg. Der Server füllt `standing.score` (Wertung) und `standing.goalsReached` (Tage mit geschafftem Ziel, Siege eingeschlossen). Für Kinder zählen verdeckte Tage der geheimen Phase erst nach der Auflösung. Rangfolge und Gewinner: `src/shared/challenge-score.ts` (`rankTeams`, `leaders`). Ohne die Option zählen wie bisher nur die Tagessiege.
- **Team des Tages** (`settings.teamOfDay`): Der Tagessieger trägt bis zum Ende des Folgetags den Titel „Team des Tages“ und einen Stern, ohne Punkte. `standing.teamOfDay` (`{ teamId, day }` oder `null`); bei geheimer Phase erst nach der Auflösung (auch auf der Lehrkraft-Seite, wegen des Beamers).
- Eingabe: `POST /api/challenges` mit `settings.goalCounts` / `settings.teamOfDay` als Boolean (sonst 400; `false` wird nicht gespeichert). `PATCH` nur im Zustand forming, danach 409.

### Geheime Phase (optional)

Einstellungen (nur beim Anlegen bzw. im Zustand `forming` änderbar, danach 409): `secretFromHour` (ganze Stunde zwischen `fromHour` + 1 und `toHour`; fehlt = aus), `secretDays` (`"every"` = jeden Tag, `"last"` = nur am letzten Tag, Standard `"every"`), `revealHour` (0 bis 12, Standard 8). Ohne `secretFromHour` werden die anderen beiden nicht gespeichert.

- Die Phase eines Tages D läuft von D um `secretFromHour` bis zum nächsten Tag um `revealHour` (Ortszeit Europe/Berlin) oder bis die Lehrkraft aufdeckt. Gezählt wird weiter wie immer; nur die Anzeige für Kinder friert ein.
- Kinder (`/my-challenges`, `/home-cards`, Kindersicht der Lehrkraft): `standing` enthält nur Runden vor dem Beginn der Phase, der Tagessieg des verdeckten Tages ist `null` (auch wenn das Team das Ziel vorher erreicht hat), `wins` und `total` sind entsprechend; `secret` (`day`, `since`, `revealAt`) steht an der Kinderansicht. Persönliche Werte (`count`) und „x üben gerade“ bleiben ehrlich. Nach der Auflösung ist alles wie sonst.
- Festgeschriebene Tage (`frozen_json`): Die Kinderansicht liest und schreibt ab dem verdeckten Tag nichts Festgeschriebenes, so verrät `frozen_json` den Sieger nicht. Die Lehrkraft-Ansicht schreibt den vollständigen Tag fest wie bisher.
- Lehrkraft (`GET /challenges`, `GET /challenges/:id`): vollständige Zahlen, dazu `secret`, solange ein Tag für die Kinder verdeckt ist.
- Letzter Tag: Bei `"last"` (und am letzten Tag bei `"every"`) ist die Auflösung zugleich das Endergebnis: auch nach `endsOn` bleiben den Kindern die verdeckten Runden bis zur Auflösung verborgen.
- Aufdecken: `POST /api/challenges/:id/reveal` (Rechte wie Beenden/Bearbeiten) deckt den gerade verdeckten Tag auf (ohne verdeckten Tag ändert sich nichts, Antwort ist der Stand). Gespeichert wird das in der Tabelle `meta` unter dem Schlüssel `challenge_reveal:<Challenge-ID>:<Tag>` (keine Schemaänderung); beim Löschen der Challenge wird der Schlüssel entfernt.
- Zwischenspeicher: Die Schlüssel der Kinder-Einträge (`studentChallenges`, `classChallengeViews`) enthalten den Beginn der gerade verdeckten Phase (`phaseToken`), Beginn und Auflösung wirken also sofort; das Aufdecken entwertet über den Klassen-Tag. Die Antworten der Lehrkraft (Zahlen) sind gleich geblieben, nur `secret` kann bis zu 60 s nachhängen.
- Uhr für Tests: `studentChallenges`, `classChallengeViews`, `challengeStanding` und `revealChallenge` nehmen `now` als Parameter.

## Alle zusammen (Gemeinschafts-Challenge)

Neben „Gegeneinander“ gibt es beim Anlegen die Art „Alle zusammen“ (`settings.mode: "together"`). Die Teams der Klasse arbeiten gemeinsam an einem Ziel: keine Tagessieger, keine Rangfolge, keine Wertung, kein Team des Tages, keine geheime Phase (mit diesen Einstellungen: 400). Die Art ist nur beim Anlegen wählbar.

Regeln (eine Rechnung für Server und Oberfläche: `src/shared/together.ts`, `togetherOf`):
- Anteil eines Teams = Ziel je Kind × Kinder des Teams; Tagesziel = Summe der Anteile.
- Je Tag bringt ein Team höchstens Anteil × (1 + Spielraum) ein. Spielraum: „Alle müssen mitmachen“ (0 %) oder „Fast alle“ (25 %, Standard). Dahinter gelten die Regeln je Kind wie bisher.
- Tageswert = Summe der gedeckelten Beiträge, höchstens das Tagesziel.
- Gesamtziel: gewählt als „Tagesziel an x von y Tagen“ (`togetherDays`, Standard gut die Hälfte der Tage: 7 → 4), gerechnet und angezeigt als Punkte x × Tagesziel; es zählt die Summe der Tageswerte.
- Geschafft nur, wenn das Gesamtziel erreicht ist und jedes Team an mindestens 2 Tagen seinen vollen Anteil gebracht hat („voll dabei“). Ergebnis: `standing.together.reached`.

Einstellungen `mode`, `togetherSlack` (0 oder 25), `togetherDays` nur im Zustand forming änderbar; wird der Zeitraum verkürzt, folgt `togetherDays`. Stand: `ChallengeStanding.together` (`TogetherStanding`) für Lehrkraft und Kinder, `wins` 0, `winner` null; Kinder bekommen ganze Zahlen. Anzeige `TogetherView.tsx` (gestapelte Tagesbalken in Teamfarben mit Ziellinie, Gesamtbalken, „voll dabei“ je Team), generisch über Einheiten, damit die Klassen-Variante sie wiederverwendet.

## Fairness und Schutz vor Fälschung

Ausgangspunkt war eine Prüfung durch „pfiffige Schüler“. Umgesetzt ist:

1. **„Wer ist zuerst sicher“ zählt nur den Zuwachs seit dem Start.** Beim Start (alle Klassen haben zugestimmt) wird je Kind festgehalten, welche Übungen des Themas schon sicher sind (`duel_classes.baseline_json`). Gewählt wurde das Festhalten des Stands und nicht eine Neuberechnung nur aus Runden seit dem Start, weil „sicher“ sich nur im Lernstand sauber berechnen lässt (alle Runden, Stufen, Meisterung): dieselbe Regel wie überall, und das Verständliche bleibt: „Neu sicher seit Start“. Der Wert eines Kindes ist der Anteil der beim Start noch nicht sicheren Übungen, die inzwischen sicher sind. Kinder, bei denen schon alles sicher war, haben nichts mehr zu gewinnen und zählen nicht mit. Der Wert der Klasse ist der Mittelwert über die übrigen Kinder.
   **Jahrgang:** Das Thema muss zum Jahrgang jeder beteiligten Klasse passen (Server prüft; Klassen ohne bekannten Jahrgang zählen nicht mit). Bei verschiedenen Jahrgängen ist nur „Wer übt mehr“ möglich (faire Entscheidung: nicht das Thema des niedrigsten Jahrgangs, damit keine Klasse Stoff übt, den sie noch nicht hatte; der Dialog sperrt „zuerst sicher“ dann und bietet sonst nur Bücher dieses Jahrgangs an). Informatik hat keine Jahrgänge, dort entfällt die Prüfung.
2. **Thema und Zählart** auch für Team-Challenges und „Wer übt mehr“ (siehe oben, „Punkte“). Standard ohne Thema bei Team-Challenges: Klassenjahrgang und ein Jahrgang darunter.
3. **Tagesziel je Teamgröße** mit Höchstmenge je Kind und Tag (siehe oben).
4. **Festschreiben statt Einfrieren:** Die Kinderlisten werden nicht mehr beim Start festgehalten (siehe „Austritt und Beitritt“): Wer geht, fällt sofort heraus, wer kommt, zählt ab seinem Beitrittstag. Festgeschrieben werden abgeschlossene Tage und der Endstand (siehe „Festschreiben“). Der Sieger wird beim Ende festgeschrieben, auch bei „Wer übt mehr“ (`winner_json`; bei Gleichstand steht dort `null`). Danach ändert keine Neuberechnung den Sieger. Neu: Der Ausgangsstand (`baseline_json`) bei „zuerst sicher“ entsteht beim Start für alle, danach beim ersten Erscheinen für jedes neue Kind.
5. **Teamgröße:** Mindestens 3 Kinder je Team (beim Anlegen geprüft, der Dialog sperrt zu hohe Teamzahlen, der Start prüft es noch einmal). Bei Selbstwahl höchstens aufgerundet Kinder durch Teams.
6. **Zweiter Versuch zählt halb.**
7. **Antworten für Kinder** (`/api/my-challenges`): Mitglieder und Namen nur für das eigene Team. Andere Teams zeigen Name, Bild, Farbe, Größe und Punkte. Punkte sind ganze Zahlen, `wonAt` ist leer.
8. **Sieger bei „zuerst sicher“ nach Zeitpunkt der Runde:** Nach jedem gespeicherten Ergebnis (`POST /api/results`) prüft der Server laufende Duelle der Klasse des Kindes (`duelsAfterRound`). Erreicht eine Klasse damit das Ziel, steht der Sieger mit dem Zeitpunkt dieser Runde fest. Erreichen mehrere Klassen das Ziel, ehe jemand es bemerkt (z. B. durch gelöste Kurs-Level, die diese Prüfung nicht auslösen), gilt ersatzweise die letzte Runde der Klasse im Thema; es entscheidet der frühere Zeitpunkt, nicht der höhere Wert. Diese Ersatzregel ist eine Näherung: Übt eine Klasse nach Erreichen des Ziels weiter, kann ihr Zeitpunkt zu spät liegen.
9. **Schutz gegen Fälschung ohne Prüfung der Antworten auf dem Server:**
   - **Keine Rundenbremse:** `POST /api/results` wird nie blockiert (früher 429 ab 20 Runden je Stunde; dabei ging die Runde verloren, und eine Lehrkraft schafft ehrlich etwa 50 Runden je Stunde). Der Schutz liegt in den Deckeln beim Zählen: `capPerBlock` (je Kind, Übung und Tag), `capPerKidDay` (je Kind und Tag) und die Mindestzeit je Aufgabe.
   - **Mindestzeit je Aufgabe:** Aus dem Runden-Protokoll (`log_json`) zählt eine Aufgabe nicht, wenn ihre letzte Prüfung weniger als 3 Sekunden nach der letzten Prüfung der Aufgabe davor liegt.
   - **Zurückgehaltene Runden:** Beginnt das Protokoll mehr als eine Stunde vor dem Speichern, zählt die Runde nicht für Challenges und Duelle (für den Lernstand schon).
   - **Grenzen:** Vom Gerät des Kindes kommen nur die `at`-Zeitstempel der Prüfungen im Protokoll (`CheckLog.at`). Sie sind kein Beweis: Wer das Protokoll selbst baut, kann sie setzen. Der Server selbst setzt nur `created_at` (Speicherzeitpunkt) und sieht kein Aufgabenende. Für die erste Aufgabe einer Runde gibt es keine Mindestzeit (es fehlt ein Startzeitpunkt). Ohne Protokoll (Protokolle sind ausgeschaltet oder verworfen) lässt sich nichts prüfen, die Runde zählt dann. Kurs-Level in Informatik stammen von der Prüfung auf dem Server und werden so nicht gefiltert. Solange der Server die Antworten nicht selbst prüft, bleiben die Maßnahmen eine Hürde gegen einfache Tricks, kein Schutz gegen bewusste Fälschung.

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

## Daten (Mathe Schema 44, Physik 45, Informatik 4; Text in `challenge-schema.ts`)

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
   - Haben mindestens zwei Klassen zugestimmt, läuft das Duell (`running`). Klassen, die dann noch nicht geantwortet haben, gelten wie nachträglich hinzugefügte (`added_at`): Sie stehen als „eingeladen“ daneben und steigen mit ihrer Zustimmung ein.
   - „Wer übt mehr“ und „Alle zusammen“ zählen immer ab dem Beginn (`startsOn`), auch an Tagen vor der letzten Zustimmung; „Wer ist zuerst sicher“ hält den Ausgangsstand einer später einsteigenden Klasse bei ihrer Zustimmung fest.
   - Lehnt eine Klasse ab, läuft es mit den übrigen weiter, solange noch zwei Klassen dabei sind. Sonst ist es `declined`.
   - Die einladende Lehrkraft kann auch später Klassen hinzufügen (insgesamt höchstens 4), siehe „Bearbeiten“. Im laufenden Duell gilt dieselbe Einladung: Annehmen oder Ablehnen, das Duell läuft solange für die übrigen Klassen weiter.
3. **Ende:**
   - Nach `endsOn` ist das Duell vorbei, oder die Erstellerin beendet es vorher.
   - Bei `mastery` steht der Sieger fest, sobald eine Klasse das Ziel erreicht. Das Duell läuft trotzdem bis `endsOn` weiter, damit alle Klassen weiterlernen können.

### Arten

**Wer übt mehr** (`practice`):

- Die Punkte zählen wie bei den Team-Challenges (Zählart Punkte oder Aufgaben, zweiter Versuch halb, optional ein Thema, Deckel je Kind, Übung und Tag, Zeitfenster).
- Wert der Klasse = Summe über die Tage von (Punkte der Klasse an dem Tag durch Kinder der Klasse an dem Tag), siehe „Austritt und Beitritt“. Das ergibt „Punkte je Kind“ mit einer Nachkommastelle.
- Gezählt wird ab dem Start.
- Sieger ist am Ende die Klasse mit dem höchsten Wert; er wird beim Ende festgeschrieben.

**Wer ist zuerst sicher** (`mastery`):

- Das Thema ist ein Kapitel oder ein Abschnitt aus dem Buch des Jahrgangs. Es muss zum Jahrgang aller Klassen passen.
- Gemessen wird der **Zuwachs seit dem Start**: Für jedes Kind zählt der Anteil der beim Start noch nicht sicheren Übungen des Themas, die inzwischen sicher sind. Grundlage ist derselbe „sicher“-Stand wie im Lernstand der Lehrkraft.
- Der Wert ist der Mittelwert über die aktuellen Mitglieder, ohne Kinder, die beim Start (bzw. bei ihrem ersten Erscheinen) alles schon konnten.
- Ziel: Standard 80 %. Sieger ist die Klasse, die das Ziel zuerst erreicht; es entscheidet der Zeitpunkt der Runde (siehe „Fairness“).
- Alle Klassen eines Duells bekommen dasselbe Thema.

### Zählregeln „Wer übt mehr“ (optional beim Anlegen)

- **Höchstmenge je Kind und Tag** (`capPerKidDay`): neue Duelle 30 Punkte bzw. 12 Aufgaben, einstellbar; `null` = unbegrenzt, ältere Duelle ohne Feld bleiben unbegrenzt. Kinder sehen „Heute noch X möglich“.
- **Nur aktive Kinder** (`activeOnly`, Standard aus): Tageswert = Punkte des Tages durch die Kinder, die an diesem Tag mindestens eine zählende Aufgabe gelöst haben (mindestens 1); der Wert ist die Summe der Tageswerte und sinkt nie. Wer nicht jeden Tag üben kann, zieht die Klasse an anderen Tagen nicht herunter. `DuelClass.active` nennt die Kinder, die an mindestens einem Tag geübt haben, `points` die Punkte der Klasse insgesamt, `days[].kids` die Kinder je Tag, `kids` bleibt die Klassengröße. Bis 14.12.2026 galt: alle Punkte bis zum Tag durch die bis dahin aktiven Kinder (der Wert sank, wenn Neue einstiegen); vorher beendete Duelle rechnen weiter so (`ACTIVE_PER_DAY_SINCE`). Festgeschrieben werden je Tag Punkte und mitmachende Kinder (`frozen_json.act`).
- **Geheime Phase nur am letzten Abend** (`secretFromHour`, `revealHour`, Standard 8): ab `secretFromHour` am letzten Tag sehen Kinder Werte und Verlauf nur bis dahin, ohne Sieger; gezählt wird weiter. Lehrkräfte aller beteiligten Klassen sehen die vollständigen Werte plus `standing.secret`, die Seite ist standardmäßig verdeckt. Auflösung = Endergebnis, automatisch am nächsten Morgen um `revealHour` oder durch die einladende Lehrkraft (`POST /api/duels/:id/reveal`, Siegerehrung oder „Ohne Zeremonie auflösen“). Wird das Duell vor Beginn der Phase von Hand beendet, gibt es keine. Die Ergebnis-Mail an die Lehrkräfte geht erst nach der Auflösung.
- Alle drei nur vor dem Start änderbar (invited); danach nur Ende und Zeitfenster (das zur Phase passen muss). Technik: Verdeckung in `hiddenOf` (duels.ts), Auflösung über `meta.duel_reveal:<id>`, Phasen-Token im Cache-Schlüssel.

### Tageswertung (optional, Standard aus)

Nur vor dem Start einstellbar (`practice.dayWins`). Jeden Tag gewinnt die Klasse mit den meisten Punkten je Kind an diesem Tag (gleicher Nenner wie sonst, auch bei „nur aktive Kinder“); Gleichstand an der Spitze oder alle 0: kein Tagessieger. Der heutige Tag ist offen, nach dem Ende sind alle abgeschlossen. Sieger: meiste Tagessiege, bei Gleichstand höherer Gesamtwert, sonst geteilt. `standing.dayWins`, `days[].winner`; in der geheimen Phase hat der verdeckte Tag für Kinder keinen Sieger. Erklärung: „Jeder Tag zählt einzeln, ein Endspurt entscheidet nur den letzten Tag.“ Anlass: Im ersten Duell (6. bis 12.11.2026) kamen rund 70 % der Punkte am letzten Tag, die zurückliegende Klasse hörte ab Tag 4 auf.

Kinderkarte mit Tageswertung (`KidDayBoard.tsx`): der Stand von heute groß (Balken und Zahl je Klasse, die heute allein vorn liegende mit Krone), die Tagessiege klein daneben als Pille mit Pokal und Zahl. Beschriftet nur mit „Heute“ und „Tagessiege“; die Regel steht hinter dem Info-Knopf, ebenso die Zusatzzeile unter „Jetzt zählt's“ (`KidCountHint fold`). Ohne heutigen Stand (geheime Phase, nach dem Ende) bleibt es bei den Balken der Tagessiege. Auf dem Handy stehen Name und Siege über Balken und Zahl.

### Alle zusammen mit mehreren Klassen (kind `together`)

Mehrere Klassen arbeiten gemeinsam an einem Ziel, kein Sieger, Ergebnis geschafft/nicht geschafft. Rechnung über `shared/together.ts` mit Klassen als Einheiten (Anteil = Tagesziel je Kind × Kinder der Klasse, Maximum je Klasse und Tag = Anteil plus Spielraum 0 oder 25 %, je Tag höchstens das Tagesziel aller Klassen, Gesamtziel „Tagesziel an x von y Tagen“ als Punkte, jede Klasse mindestens 2 Tage voll dabei). Einstellungen wie „Wer übt mehr“ plus Tagesziel je Kind, Spielraum und Gesamtziel; keine geheime Phase, keine Tageswertung, kein „nur aktive Kinder“. Gespeichert als `kind 'practice'` mit `settings_json.together` (der CHECK der Tabelle erlaubt nur practice und mastery), nach außen `together` (`kindOf`/`dbKind` in duels.ts). Mail: „Geschafft!“ bzw. „x von y Punkten“, ohne Rangliste.

### Mehr Schritte, mehr Punkte

`weightSteps` (Team-Challenge und Duell, nur Zählart Punkte): Punkte einer richtigen Aufgabe = Stufe × (1 + 0,5 je weiterem Schritt), höchstens doppelt (`shared/step-weight.ts`). Neue Challenges und Duelle: an; ältere ohne Feld: aus; nach dem Start fest. Die Schrittzahl speichert der Client seit 13.11.2026 im Ergebnis (`items_json[].steps`, nur ab 2); ältere Runden: aus dem Lösungsprotokoll, sonst 1×.

### Endspurt, knappes Rennen, Siegerehrung (Lehrkraft-Seiten, Beamer)

Gilt für `TeacherChallenge` und `TeacherDuel`. Alles wird im Client aus vorhandenen Daten gerechnet (Bausteine in `challengeLive.tsx`, Siegerehrung in `Siegerehrung.tsx`).

- **Endspurt:** Am letzten Tag, solange gezählt wird (`endspurt(now, rule)`), steht oben ein Glut-Banner mit „Endspurt!“ und „Noch 2 Std. 15 Min.“ (Minuten, keine Sekunden). Die Seite bekommt einen warmen Schein. Die ruhige Zeitangabe („Letzter Tag, Zählt bis 20 Uhr“) entfällt dann. Farben nur aus den Themenvariablen (`--accent-2`, `--star`).
- **Knappes Rennen:** Nur wenn `isCloseRace` zwischen den beiden Ersten gilt, steht ein Satz wie „Kopf an Kopf: nur 1,3 Punkte je Kind trennen 5a und 5c!“. Untergrenze je Zählart aus `CLOSE_FLOOR` (Team-Challenge und Duell practice: `perKid`, Duell mastery: `points` als Prozentpunkte). Bei großem Abstand, entschiedenem Tag und beendetem Wettbewerb kein Hinweis. Abstände in der Rangliste zeigen nur den Weg zum direkt Vorderen („3,2 bis Platz 2“), leise, und fehlen bei großem Rückstand (mehr als ein Drittel des Werts davor). Nie ein großer Rückstand zum Ersten.
- **Siegerehrung:** Ist der Wettbewerb beendet oder am letzten Tag das Zeitfenster vorbei, erscheint der Knopf „Siegerehrung starten“. Er öffnet eine Vollbild-Ansicht: Countdown 3, 2, 1, dann wachsen die Balken nacheinander von 0 auf den Endwert (letzter Platz zuerst, Sieger zuletzt), danach Sieger-Banner mit Konfetti. Jede Zeile trägt eine anerkennende Angabe (z. B. „340 Aufgaben geschafft“, Tagessiege, „12 von 25 Kindern sicher“), niemand wird als Verlierer bezeichnet. Esc oder × schließt, „Noch einmal“ spielt sie erneut ab. Team-Challenge: Rang zuerst nach Tagessiegen, bei Gleichstand nach Punkten; Balken und große Zahl zeigen das Gesammelte, ohne Tagessieg wird der Sieger nach Punkten gefeiert. Duell practice: Punkte je Kind; mastery: Zielsieger oben. Nur Team- und Klassenwerte. Mit `prefers-reduced-motion`: Countdown ja, Balken stehen sofort da, kein bewegtes Konfetti.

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

Dazu kommen Spalten, die bei jedem Öffnen der Datenbank nachgerüstet werden (`ensureDuelFreezeColumns` in `challenge-schema.ts`, rein additiv, ohne neue Schema-Version): `duel_classes.baseline_json` (Stand der Themen-Übungen je Kind), `duel_classes.kids_json` (nur noch ältere Duelle), `duel_classes.added_at` (nur Klassen, die einem laufenden Duell nachträglich hinzugefügt wurden), `duels.frozen_json`, `duels.edited_json` und `challenges.frozen_json` (siehe „Festschreiben“ und „Bearbeiten“). Duelle ohne diese Werte (aus der Zeit davor) werten mit der aktuellen Klasse.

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

## MCP (Lehrkraft über Claude)

`server/challenge/challenge-mcp.ts`, eingetragen in `apps/*/server/mcp/tools.ts`. Schreibende Werkzeuge gehen im Prozess über dieselben REST-Routen (challengeRoutes, duelRoutes) wie die App, angemeldet als die Lehrkraft des Schlüssels: gleiche Prüfungen, Rechte und Meldungen.

- Lesen: `challenges_auflisten`, `duell_klassen_auflisten`, `challenge_stand` (Bereich ergebnisse).
- Schreiben (Bereich verteilen): `challenge_anlegen`, `duell_anlegen`, `challenge_aendern`, `challenge_steuern` (starten, teams_mischen, aufdecken, beenden, annehmen, ablehnen), `challenge_loeschen`, `challenge_einstellungen`.
- `challenge_aendern` bei einem Duell vor der Zustimmung aller: die Route ersetzt die Einstellungen ganz, das Werkzeug schickt deshalb das Bisherige mit und ändert nur das Angegebene.
- Ausgaben nennen nie Kinder. `challenge_stand` liefert zusätzlich `verteilung` (`server/challenge/spread.ts`): je Team bzw. Klasse und Tag rohe Punkte und Zahl der Kinder mit Punkten, Anteil des letzten Tages, Anteil der drei stärksten Kinder (erst ab 6 Kindern mit Punkten, ohne zu sagen, wer) und Hinweise in `auffaellig`. Gerechnet wird nach der heutigen Regel, maßgeblich bleibt der offizielle Stand.

## Punkte je Fach

Der Kern zählt nicht selbst, was eine Aufgabe wert ist. Jede App meldet in `server/challenge.app.ts` ihre **Punktequellen** (`PointSource.rounds`: Runden der angegebenen Kinder im Zeitraum, jede mit zählenden Einheiten `{ key, points, tasks?, half? }`) und optional ihre **Themen** (`mastery`: `resolveTopic`, `items`, `sure`, `fitsGrade`), die für „Wer ist zuerst sicher“ und für das Thema von Challenges und „Wer übt mehr“ gebraucht werden. Optional liefert `gradeOfUnit` den Jahrgang einer Übung. Der Kern legt darüber die gemeinsamen Regeln: Zeitfenster, Deckel je Kind, Einheit und Tag (`capPerBlock`), Teams, Tagesziel, Klassenwerte.

| App | Punktequellen | „Wer ist zuerst sicher“ |
|---|---|---|
| Mathe (Merici) | `results`: Stufe je richtig gelöster Aufgabe (`first`/`second`, keine Zwillinge) | Anteil sicherer Übungen eines Kapitels/Abschnitts im Buch eines Jahrgangs (`sureState` des Lernstands) |
| Merici Physik | wie Mathe (`results`) | wie Mathe |
| Merici Informatik | `results` der Codierwerkstatt wie Mathe, dazu **Kurs-Level** | Thema ist ein Kapitel/Abschnitt der Codierwerkstatt (wie Mathe) oder ein Kapitel der Programmierkurse |

### Regel für Informatik

Merici Informatik speichert zwei Arten von Arbeit: Übungsrunden der Codierwerkstatt (wie in Mathe mit Stufen) und Kurs-Level (`course_progress`, ein Level ist gelöst oder nicht, ohne Stufe). Ein Level ist eine ganze Programmieraufgabe und dauert länger als eine Aufgabe einer Übung. Deshalb gilt:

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
