# Levelformat: eigene Level für Nutrotto

Ein Level ist **ein JSON-Dokument** (`format: 1`). Lehrkräfte und KI schreiben, prüfen und tauschen es, ohne zu programmieren. Das Dokument legt fest: Aufgabentext, Vorrat an Bausteinen, Musterlösung, Tipps, die Welten (Runden) und, wenn gewünscht, wie sie bei jedem Start neu gewürfelt werden.

Alles ist maschinell geprüft, bevor ein Kind das Level sieht: Format, Aufbau der Welt, **Lösbarkeit** (die Musterlösung wird wirklich ausgeführt, in allen Runden und in vielen Zufallswelten) und die Regeln des Inhalts-Audits.

| Datei | Zweck |
|---|---|
| `src/course/levelFormat/schema.ts` | Die Typen (Zod) und alle Feldbeschreibungen: einzige Quelle für TypeScript-Typen, JSON Schema und Prüfung |
| `docs/level.schema.json` | JSON Schema für Editoren und KI, erzeugt mit `npm run levels:schema` |
| `content/levels/beispiele/` | Je Welt ein Beispiel und je ein Beispiel mit Zufall (eingecheckt) |
| `npm run levels:export` | Schreibt **alle** eingebauten Level als Beispiele nach `content/levels/<welt>/<id>.json` (nicht eingecheckt, bei Bedarf erzeugt) |
| `npm run levels:check -- <datei>` | Prüft eine Level-Datei wie die Werkstatt vor dem Einreichen |

## Arbeitsweise: kopieren, anpassen, prüfen

1. Ein eingebautes Level als Vorlage exportieren (`npm run levels:export -- --id um-die-kurve`) oder ein Beispiel kopieren.
2. Neue `id` vergeben (`mein-…`); im Dokument `basedOn: { "id": "um-die-kurve", "version": 1 }` merkt sich das Vorbild.
3. Karte, Setup, Musterlösung, Texte anpassen.
4. `npm run levels:check -- meine-datei.json` zeigt Fehler und Warnungen mit Feldpfad und Zeile.

## Aufbau eines Levels

```json
{
  "format": 1,
  "id": "mein-weg-zur-fahne",
  "title": "Mein Weg zur Fahne",
  "description": "Nutrotto soll zur Fahne laufen. Wie lang der Weg ist, weißt du vorher nicht …",
  "concept": "Solange-Schleife",
  "difficulty": 2,
  "welt": "garten",
  "blocks": ["move", "while"],
  "solution": "while not at_goal():\n    move()",
  "tips": ["Tipp 1 (vage)", "Tipp 2", "Tipp 3 (konkret)"],
  "runden": [ { "name": "Kurzer Weg", "karte": ["~~~~~~", "~>..F~", "~~~~~~"] } ],
  "zufall": { "generator": "garten.gerade", "parameter": { "laenge": [3, 9] } }
}
```

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `format` | ja | immer `1` |
| `id` | ja | eindeutiger Name: kleine Buchstaben, Ziffern, Bindestriche (2 bis 64 Zeichen); darf keinem eingebauten Level gehören |
| `title`, `description`, `concept` | ja | Titel als Handlung; Aufgabentext (60 bis 400 Zeichen); Lernziel in wenigen Worten |
| `subtitle` | nein | Untertitel; ohne Angabe gilt `concept` |
| `difficulty` | ja | 1 (sehr leicht) bis 5 (sehr schwer) |
| `rolle` | nein | `kern` (Standard), `transfer`, `herausforderung` |
| `version`, `basedOn` | nein | Inhaltsversion; Vorbild bei einer Kopie |
| `welt` | ja | `garten`, `lager`, `rakete`, `farm`, `turtle`, `pixel`, `backstube`, `musik`, `archiv`, `automat` |
| `sprache` | nein | Sprache von `starter` und `solution`: `python` (Standard), `sql` (nur Archiv), `automat` (nur Automat, JSON) |
| `blocks` | ja | Vorrat: die Befehle, Sensoren und Sprachbausteine, die angeboten werden (siehe unten) |
| `ablenker` | nein | höchstens zwei Bausteine aus `blocks`, die die Lösung bewusst nicht braucht |
| `starter` | nein | vorgegebener Anfang des Programms |
| `solution` | ja | Musterlösung; sie muss **jede** Runde lösen |
| `hint`, `tips` | `tips` ja | ein Hinweis; genau drei Tipps vom Allgemeinen zum Konkreten, keiner darf die Lösung verraten |
| `check` | nein | Verständnisfrage: `prompt`, `answer`, 1 bis 3 `distractors`, `explanation`, `misconception` (die richtige Antwort wechselt je Level die Stelle) |
| `requirements` | nein | Auflagen an das Programm: `types` (Pflichtbausteine), `maxBlocks`, `maxActions`, `commands` (genaue Befehlszahlen), `nested`, `recursive`, `tragend` (Liste aus `while`, `for`, `if`, `change`, `variable`, `return`: Der Baustein muss die Arbeit tragen; Entfernungsprobe, Schleifen mindestens zweimal, Zählvariable gebraucht; Opt-in), `minFunctions`, `minCalls` (so oft muss eine Funktion beim Lauf aufgerufen werden), `parameter`, `editLimit`, `extraRounds`, `authoredCases`, … |
| `maxBloecke`, `schrittgrenze` | nein | Höchstzahl Blöcke; Programmschritte bis zum Abbruch (Standard 1000 im Garten, 3000 sonst) |
| `kriterien` | nein | Bewertungsraster für Lehrkräfte (nicht für Kinder) |
| `optimaleSchritte` | nein | Länge der Musterlösung in Aktionen (wird sonst gemessen) |
| `nurSicht` | nein (nur Garten) | `true`: „Im Dunkeln“, die Kinder sehen nur Nutrottos Sicht (keine Übersicht, keine Karte als Text, bis das Level geschafft ist). Verlangt mindestens 2 Runden, `zufall` und `requirements.authoredCases: true`; siehe unten |
| `runden` | ja | die Welten, 1 bis 12 (Garten: `karte`, sonst `setup`) |
| `zufall` | nein | Zufall für das ganze Level, siehe unten |
| `erwartet`, `eingaben` | nein (nur Welten außer Garten) | Ziel über Variablen und Ausgaben; Werte für „nächste Eingabe“ |

**Bausteine in `blocks`**:

- Sprache (in jeder Welt): `repeat`, `if`, `while`, `for`, `set`, `change`, `math`, `logic`, `write`, `define`, `call`, `return`, `read`, `number`, `textPart`, `length`, `lists`, `item`, `append`, `setItem`, `collected`
- Garten: `move`, `left`, `right`, `collect`, `build`, `interact`, `putDown`, `senseAhead`, `senseHere`, `babyNumber`, `backCount`
- Die anderen Welten: die Befehle und Sensoren der Welt (`grab`, `arm_right`, `crate_value`, `till`, …). Die Prüfung nennt bei einem unbekannten Namen alle erlaubten.

Der Vorrat soll genau die Bausteine der Musterlösung enthalten, plus höchstens zwei Ablenker. Was frühere Level eines Kurses eingeführt haben, gehört nicht dazu: Ein eigenes Level hat keine Kursreihenfolge.

Programme (`starter`, `solution`) stehen als **Python** in der Lehrsprache der App. Die Befehle heißen wie in den Blöcken und sind **deutsch** (snake_case: `arm_rechts()`, `weg_frei_vorne()`, `gehe(50)`); beim Lesen sind **deutsche und englische Namen gleichwertig** (`arm_right()` und `front_clear()` gehen weiter, auch gemischt), beim Export schreibt die App deutsch. Die vollständige Namenstabelle steht in `docs/AUFGABENTEXTE.md` (Abschnitt 1.0), die Welten und ihre Befehle beschreibt `docs/WELTEN.md`. Die Einträge in `blocks` sind dagegen interne Bezeichner (`grab`, `armRight`, `senseAhead`), keine Code-Namen.

**Menü-Einträge im Vorrat (Garten).** Die Sensor-Blöcke „vorne ist …?“ (`senseAhead`) und „hier ist …?“ (`senseHere`) wachsen mit dem Kurs. Steht in `blocks` nur `senseAhead`, bietet das Menü alle Einträge (Weg frei, Karotte, Wasser mit `build`, Schalter/Station mit `interact`, Eis, Fels, Tor zu). Nennt `blocks` zusätzlich einzelne Einträge (`ice`, `rock`, `gateShut`, `turnipHere`, `babyHere`, `nestHere`, `burrowHere`), gelten nur diese; spätere Level desselben Kurses behalten sie (Blöcke werden nie weniger). Entwürfe mit den alten Einzelblöcken (Weg vorne frei, Wasser vorne?, Schalter vorne?, Station vorne?) werden beim Laden zu diesen Blöcken.

## Runden und Zufall

Eine **Runde** ist eine Welt (Karte oder Setup). Die erste Runde sieht das Kind zuerst. Die Runden 2 bis n kommen nur dran, wenn das Level Zufall hat oder `requirements.authoredCases` auf `true` steht; sonst gilt nur Runde 1 (die Prüfung weist darauf hin). Die Musterlösung muss jede geschriebene Runde lösen.

**`zufall`** würfelt die Welt bei jedem Start neu, aus dem Weltschlüssel des Kindes (gleicher Schlüssel, gleiche Welt). Ein Zufall ist ein **benannter Generator** mit Einstellungen:

```json
"zufall": { "generator": "lager.zufall", "parameter": { "anzahl": [3, 6], "werte": [1, 9] } }
```

- Die Welt kommt vom Generator, das Ziel vom Level: Die Musterlösung muss **jede** gewürfelte Welt lösen. Die Prüfung würfelt viele Welten (Standard 20) und meldet Weltschlüssel und Grund, wenn die Lösung eine nicht löst.
- Fehlende Einstellungen füllt der Standard. Jede Einstellung hat ein deutsches Etikett und Grenzen (Tabelle unten), damit die Werkstatt ein Formular daraus bauen kann.
- In allen Welten außer dem Garten darf eine Runde eigenes `zufall` haben; `"zufall": null` hält eine Runde fest.
- `"zufall": { "generator": "runden.auswahl" }` (alle Welten) wählt bei jedem Start eine der geschriebenen Runden. So lassen sich Sonderfälle (leere Liste, Gleichstand) als Runden schreiben.
- Im Garten ersetzt ein Karten-Generator die Karte; die Runde in `runden` bleibt die Vorlage für Weltschlüssel 0.
- Variable Welten nur, wenn das Reagieren auf Unbekanntes das Lernziel ist: sonst hat ein Level eine feste Welt, damit Lösungen vergleichbar sind.

### Zufallsgeneratoren

<!-- GENERATOREN:START (erzeugt von npm run levels:schema, nicht von Hand ändern) -->

**`runden.auswahl`** (alle Welten): Wählt bei jedem Start eine der geschriebenen Runden. Keine Einstellungen.

**`garten.vorbild`** (garten): Zufallswelt wie in einem eingebauten Level. Die Welten wechseln wie in dem gewählten eingebauten Level (Weglängen, Abbiegungen, Karotten, Stationen). Die Musterlösung der jeweiligen Welt kommt mit.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `level` | Eingebautes Level | Auswahl: `auftrag-erster-buchstabe`, `auftragsliste`, `bis-zum-ziel`, `ein-plan-drei-welten`, `expedition-schleusentor`, `expedition-wechselweg`, `gartenmodul`, `giessauftrag-lesen`, … (alle in level.schema.json) | `"auftrag-erster-buchstabe"` |

**`garten.gerade`** (garten): Gerader Weg mit zufälliger Länge. Ein gerader Weg zur Fahne; Länge und Karotten am Weg wechseln. Die Musterlösung des Levels muss jede Länge lösen (z. B. mit einer Schleife).

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `laenge` | Länge des Wegs in Schritten | Bereich [von, bis], Werte 2 bis 14 | `[3,8]` |
| `karotten` | Anteil der Schritte mit Karotte (0 = keine Karotten) | Zahl 0 bis 1 | `0` |

**`garten.ecken`** (garten): Weg mit zufälligen Ecken. Ein Weg aus geraden Stücken und Abbiegungen; Zahl und Länge der Stücke und die Drehrichtung wechseln.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `stuecke` | Zahl der geraden Stücke | Bereich [von, bis], Werte 2 bis 6 | `[2,3]` |
| `laenge` | Länge eines Stücks | Bereich [von, bis], Werte 1 bis 8 | `[2,5]` |
| `drehung` | Abbiegen | Auswahl: `gemischt` (links und rechts gemischt), `L` (immer links), `R` (immer rechts) | `"gemischt"` |

**`lager.zufall`** (lager): Zufällige Kisten im Lager. Bei jedem Start stehen andere Kisten im Regal: Zahl der Kisten, Werte und freie Plätze wechseln. Das Ziel (sortiert, Zielreihe, Antwort …) gibt das `setup` vor und muss für jede Reihe gelten. Voraussetzung: Das setup braucht ein Ziel, das für jede Reihe gilt (z. B. `sorted: true`, `maxLast: true`, `expectOutput: "max"`).

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `anzahl` | Zahl der Kisten (von … bis …) | Bereich [von, bis], Werte 1 bis 40 | `[3,6]` |
| `werte` | Werte der Kisten (kleinster und größter Wert) | Bereich [von, bis], Werte 0 bis 999 | `[1,9]` |
| `leer` | Freie Plätze am Ende | ganze Zahl 0 bis 20 | `0` |
| `art` | Art der Runde (Für Sonderformen mit eigener Aufstellung) | Auswahl: `zeile`, `selectionDup`, `search`, `sortedSearch`, `reverse`, `parity`, `band`, `rangier`, … (alle in level.schema.json) | `"zeile"` |

**`rakete.treiben`** (rakete): Asteroiden in der eigenen Spur. Asteroiden liegen in der Spur der Rakete; ausgewichen wird immer nach rechts. Höhe und Zahl der Ausweichmanöver wechseln.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `breite` | Zahl der Spuren | ganze Zahl 1 bis 9 | `5` |
| `hoehe` | Zahl der Reihen | ganze Zahl 1 bis 30 | `6` |
| `dichte` | Anteil der Asteroiden (0 = keine, 1 = voll) | Zahl 0 bis 1 | `0.3` |
| `maxHoehe` | Größte Zahl der Reihen (Wenn gesetzt, wird die Höhe zwischen „Reihen“ und diesem Wert gewürfelt) | ganze Zahl 1 bis 40 | nicht gesetzt |
| `minAusweichen` | Mindestzahl Ausweichmanöver | ganze Zahl 0 bis 20 | nicht gesetzt |
| `ausweichChance` | Wahrscheinlichkeit eines Asteroiden in der Spur | Zahl 0 bis 1 | nicht gesetzt |

**`rakete.streuung`** (rakete): Verstreute Asteroiden. Asteroiden liegen verstreut, die Rakete startet in der Mitte und muss mehrmals nach links und rechts ausweichen.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `breite` | Zahl der Spuren | ganze Zahl 1 bis 9 | `5` |
| `reihen` | Zahl der Reihen (von … bis …) | Bereich [von, bis], Werte 1 bis 40 | `[6,9]` |
| `dichte` | Anteil der Asteroiden (0 = keine, 1 = voll) | Zahl 0 bis 1 | `0.3` |
| `minAusweichen` | Mindestzahl Ausweichmanöver | ganze Zahl 0 bis 20 | nicht gesetzt |
| `minLinks` | Mindestzahl Ausweichmanöver nach links | ganze Zahl 0 bis 20 | nicht gesetzt |

**`rakete.rueckkehr`** (rakete): Ausweichen und zurück in die Stationsspur. Einzelne Asteroiden in der Stationsspur; danach muss die Rakete in die Stationsspur zurück.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `breite` | Zahl der Spuren | ganze Zahl 1 bis 9 | `5` |
| `stationsspur` | Spur der Station (von links, ab 0) | ganze Zahl 0 bis 8 | `2` |
| `reihen` | Zahl der Reihen | Bereich [von, bis], Werte 1 bis 40 | `[6,9]` |
| `dichte` | Anteil der Asteroiden (0 = keine, 1 = voll) | Zahl 0 bis 1 | `0.3` |

**`rakete.frei`** (rakete): Freies Feld, Station in anderer Spur. Keine Asteroiden; die Station liegt bei jedem Start in einer anderen Spur.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `breite` | Zahl der Spuren | ganze Zahl 1 bis 9 | `5` |
| `reihen` | Zahl der Reihen | Bereich [von, bis], Werte 1 bis 40 | `[5,8]` |

**`rakete.funkfeld`** (rakete): Zufällige Stationsspur mit Asteroiden. Die Stationsspur wechselt und Asteroiden sind verstreut; es gibt immer einen Weg.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `breite` | Zahl der Spuren | ganze Zahl 1 bis 9 | `5` |
| `reihen` | Zahl der Reihen | Bereich [von, bis], Werte 1 bis 40 | `[6,9]` |
| `dichte` | Anteil der Asteroiden (0 = keine, 1 = voll) | Zahl 0 bis 1 | `0.3` |

**`rakete.attrappen`** (rakete): Feste Route mit Attrappen. Die Route ist fest (F geradeaus, L links, R rechts); abseits davon liegen zufällige Asteroiden.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `route` | Route (Buchstaben F, L, R, z. B. FFRFFLFF) | Text (nur F, L und R) | `"FFRFFLFF"` |
| `dichte` | Anteil der Asteroiden (0 = keine, 1 = voll) | Zahl 0 bis 1 | `0.3` |

**`rakete.funkspruch`** (rakete): Zufälliger Funkspruch. Der Funkspruch (und ein Schlüssel) kommt bei jedem Start neu aus dem Pool der Welt. Voraussetzung: Das setup braucht ein `funk`-Feld mit der Art des Funkspruchs. Keine Einstellungen.

**`turtle.start`** (turtle): Zufälliger Startpunkt der Schildkröte. Start (und Blickrichtung) wechseln; die Zielfigur wandert mit.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `x` | Start waagerecht (von … bis …) | Bereich [von, bis], Werte -400 bis 400 | `[-50,50]` |
| `y` | Start senkrecht (von … bis …) | Bereich [von, bis], Werte -400 bis 400 | `[-50,50]` |
| `richtungen` | Mögliche Blickrichtungen (in Grad, 0 = nach oben) | Liste aus: `0`, `90`, `180`, `270` | `[0]` |

**`pixel.groesse`** (pixel): Zufällige Größe der Leinwand. Breite und Höhe der Leinwand wechseln.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `breite` | Breite in Feldern | Bereich [von, bis], Werte 1 bis 40 | `[3,6]` |
| `hoehe` | Höhe in Feldern | Bereich [von, bis], Werte 1 bis 40 | `[3,6]` |
| `quadratisch` | Quadratisch | true oder false | `false` |
| `ungerade` | Ungerade Höhe | true oder false | `false` |

**`pixel.tuerme`** (pixel): Zufällige Türme. Türme zufälliger Höhe stehen auf der Leinwand.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `breite` | Breite in Feldern | Bereich [von, bis], Werte 1 bis 40 | `[3,6]` |
| `hoehe` | Höhe in Feldern | Bereich [von, bis], Werte 1 bis 40 | `[3,6]` |

**`pixel.listentuerme`** (pixel): Zufällige Türme aus einer Liste. Die Turmhöhen kommen als Liste über „nächste Eingabe“.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `breite` | Breite in Feldern | Bereich [von, bis], Werte 1 bis 40 | `[3,6]` |
| `hoehe` | Höhe in Feldern | Bereich [von, bis], Werte 1 bis 40 | `[3,6]` |

**`pixel.daten`** (pixel): Zufällige Daten (Balken, Bits, Bilder). Bei jedem Start entstehen neue Daten der gewählten Art.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `art` | Art der Daten | Auswahl: `barOne`, `barTwo`, `barPair`, `barScaled`, `barHoriz`, `barMax`, `barSum`, `barCount`, … (alle in level.schema.json) | `"barOne"` |

**`musik.karte`** (musik): Zufällige Notenkarte. Bei jedem Start liegt eine neue Notenkarte als Eingabe bereit. Die Melodie, die gespielt werden soll, und die erwartete Ausgabe passen sich der Karte an.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `form` | Form der Eingabe | Auswahl: `folge` (Erst die Anzahl, dann die Töne), `ende` (Die Töne, am Ende eine −1), `liste` (Eine Liste mit allen Tönen) | `"folge"` |
| `ziel` | Was das Programm tun soll | Auswahl: `spielen` (Alle Töne spielen), `krebs` (Alle Töne rückwärts spielen), `hoechster` (Nur den höchsten Ton spielen und ausgeben), `transponieren` (Alle Töne höher spielen (die Verschiebung kommt als erste Eingabe)) | `"spielen"` |
| `anzahl` | Zahl der Töne (von … bis …) | Bereich [von, bis], Werte 1 bis 14 | `[3,7]` |
| `tonhoehe` | Tonhöhen (Zahlen von … bis …; 0 ist c, 7 das hohe c) | Bereich [von, bis], Werte 0 bis 14 | `[0,7]` |
| `verschiebung` | Verschiebung (nur beim Höherspielen) | Bereich [von, bis], Werte 1 bis 6 | nicht gesetzt |
| `zaehlen` | Anzahl der Töne ausgeben | true oder false | `false` |

**`archiv.zufall`** (archiv): Neue Daten bei jedem Start. Die Tabellen der Naturstation werden bei jedem Start neu erzeugt. Die Musterabfrage (`reference`) bestimmt, was gesucht ist; ihr Ergebnis wird auf den neuen Daten berechnet. Keine Einstellungen.

**`automat.woerter`** (automat): Zufällige Testwörter. Zu den festen Testwörtern kommen bei jedem Start zufällige dazu.

| Einstellung | Bedeutung | Werte | Standard |
|---|---|---|---|
| `anzahl` | Zahl der zufälligen Wörter | ganze Zahl 1 bis 40 | `4` |
| `minLaenge` | Kürzeste Länge | ganze Zahl 0 bis 40 | `0` |
| `maxLaenge` | Längste Länge | ganze Zahl 1 bis 40 | `6` |
| `extra` | Nur zum Ansehen (Die Wörter werden gezeigt, zählen aber nicht fürs Bestehen) | true oder false | `false` |

<!-- GENERATOREN:ENDE -->

## Garten

`runden[].karte` ist die Welt als Text, eine Zeile je Eintrag, alle gleich lang. Spalte 1 und Zeile 1 sind oben links.

| Zeichen | Bedeutung |
|---|---|
| `~` | Wasser (nicht begehbar, außer eine Brücke wird gebaut) |
| `.` | Land |
| `#` | Fels |
| `^` `>` `v` `<` | Start, Blickrichtung oben, rechts, unten, links |
| `F` | Fahne (Ziel) |
| `k` | Karotte; `sammeln()` erntet sie vom Feld davor, Betreten tritt sie platt |
| `f` | Fahne mit Karotte |
| `=` | Schilfstelle: Wasserfeld mit Schilf am Ufer; nur hier darf `bauen` (Block „Brücke bauen“) eine Brücke legen; die Brücke sinkt wieder, sobald Nutrotto ihr Feld verlässt (neu bauen ist möglich) |
| `i` | Eis (begehbar): wer darauf tritt, rutscht in Blickrichtung weiter, bis das nächste Feld nicht begehbar ist (Fels, Wasser ohne Brücke, Rand, geschlossenes Tor, stehendes Steintor) oder bis er auf das erste Feld ohne Eis kommt |
| `1` bis `9` | Jungtier mit dieser Nummer (auf Land, jede Nummer höchstens einmal). `sammeln` auf dem Feld setzt es auf Nutrottos Rücken (höchstens 3) |
| `N` | Nest (höchstens eines). `ablegen` im Nest setzt alle Jungtiere vom Rücken ins Nest |
| `A` bis `E` | Bau-Eingang: jeder Buchstabe steht genau zweimal (ein Paar). Wer ein Bau-Feld betritt (von jeder Seite), kommt am Partnerloch heraus und schaut dorthin, wohin sich dieser Eingang öffnet. Die Öffnungsrichtungen stehen in `baue` (Pflicht) |
| `r` `s` `t` | Riegelrübe; ihr Steintor ist `R` `S` `T` (auf Land) oder `X` `Y` `Z` (über Wasser, kippt als Brücke). `sammeln` auf dem Rübenfeld frisst die Rübe, das Tor kippt um (einmalig) |

Die Nutria-Dinge (`i`, Ziffern, `N`, `A`–`E`, `r s t`, `R S T`, `X Y Z`) stehen nur im Garten und entstehen aus den Zeichen der Karte; nur die Baue brauchen zusätzlich die Liste `baue`: je Buchstabe `{ "id": "A", "oeffnungen": ["W", "O"] }` mit der Richtung der beiden Eingänge (`N` oben, `O` rechts, `S` unten, `W` links). Der erste Eintrag gehört zum Eingang, der in der Karte zuerst kommt (Zeile für Zeile, links vor rechts). Beispiel: `~>kkkA~`, `~AkkkB~` mit `["W", "O"]`: Der Eingang am Reihenende öffnet sich zur Reihe (W), der Ausgang am nächsten Reihenanfang nach rechts (O); Nutrotto schaut dort nach rechts. Ein Ausgang mit `S` lässt ihn nach unten schauen, egal, wie er hineinging. Fehlt `baue`, meldet die Prüfung für jeden Bau einen Fehler. Die Beispiele liegen im Quelltext `src/course/nutriaWerkstatt.ts` (verstecktes Kapitel „Nutria-Werkstatt“, siehe `docs/NUTRIA_MECHANIKEN.md`). Neue Bausteine in `blocks`: `putDown` (Python `ablegen()`, Block „ablegen“), `senseAhead` und `senseHere` (die Menüs „vorne ist …?“ und „hier ist …?“; Python `eis_vorne()`, `fels_vorne()`, `tor_zu_vorne()`, `kante_vorne()`, `wand_vorne()`, `karotte_hier()`, `ruebe_hier()`, `jungtier_hier()`, `nest_hier()`, `bau_hier()`), `babyNumber` (`jungtier_nummer()`) und `backCount` (`ruecken_anzahl()`).

**Nur Nutrottos Sicht (`nurSicht`).** Mit `"nurSicht": true` zeigt die Bühne nur Nutrottos Sicht (Ich-Perspektive, auch vor dem Start); Kameramenü und Ansichtswechsel sind gesperrt („In diesem Level siehst du nur, was Nutrotto sieht.“). Die 2D-Ersatzansicht und der Text für den Bildschirmleser beschreiben nur das Feld vorne und das Feld hier, die Gesamtzahl der Karotten steht erst nach dem Erfolg da. Nach dem Erfolg zeigt der Knopf „Ganze Welt ansehen“ die Übersicht als Auflösung. Wer die Karte nicht sieht, muss mit Sensoren, Schleifen und Bedingungen planen, darum prüft die Prüfung: mindestens 2 Runden (Fehler), `zufall` (bei jedem Start eine andere Runde, Fehler) und `requirements.authoredCases: true` (alle Runden werden bewertet, Fehler); eine Musterlösung ohne Sensor ergibt eine Warnung. Beispiel: `nutria-sicht` in `src/course/nutriaWerkstatt.ts`, der Kurs „Im Dunkeln“ in `src/course/gardenNutria/dunkel.ts` (Hintergrund: `docs/NUTRIA_MECHANIKEN.md`, „Nutrottos Sicht“).

Weitere Felder einer Runde:

- `schalter`: `[{ "id": "tor-1", "position": {"x":2,"z":1}, "tore": [{"x":3,"z":1}] }]` (Koordinaten: `x` Spalte, `z` Zeile, ab 0)
- `stationen`: `[{ "id": "s1", "position": {...}, "art": "beacon|garden|pickup|delivery", "menge": 2 }]`
- `eingaben`: Werte für „nächste Eingabe“; `startwerte`: Variablen vor dem Start
- `erwartet`: Siegbedingung. **Ohne Angabe** gilt: auf der Fahne stehen und alle Karotten sammeln. Felder: `position` (Feld, `"start"`, `false`), `direction`, `collected` (Zahl oder `"all"`), `built` (Brücke irgendwann gebaut, auch wenn sie danach gesunken ist), `activated`, `serviced`, `cargo`, `babiesInNest` (Zahl oder `"all"`: so viele Jungtiere im Nest), `nestOrder` (`"ascending"`: in aufsteigender Nummer ins Nest gekommen), `variables`, `output`, `visited`
- `ziel`, `karotten`, `bruecken`: Lage als Liste, wenn sie sich nicht zeichnen lässt (z. B. Fahne am Start: dann kein `F` und kein `ziel`; mehrere Karotten in bestimmter Reihenfolge: `karotten`). Dann stehen die Zeichen dieser Art nicht in der Karte.
- `musterloesung`: eigene Musterlösung nur dieser Runde
- `hoehen`: Höhenstufen der Felder (siehe unten „Höhen“); fehlt die Liste, ist alles Höhe 0

**Höhen.** Die optionale Liste `hoehen` hat gleich viele Zeilen und Spalten wie `karte`, je Feld eine Ziffer `0` bis `3` (eine Stufe ist ein halbes Feld hoch). Hinunter geht es mit einem Hüpfer über **genau eine** Stufe (ein Schritt; zwei oder mehr Stufen: „Zu tief“), hinauf nur durch einen Bau (die beiden Eingänge dürfen verschieden hoch liegen) oder über die **Rampe** eines Steintors: Steht ein Steintor (`R`, `S`, `T`) genau eine Stufe unter einem Nachbarfeld, lehnt es sich nach dem Fressen der Rübe als Rampe daran und verbindet beide Ebenen in beide Richtungen. Auf Eis rutscht Nutrotto über die Kante, hüpft hinunter und rutscht auf Eis weiter, sonst bleibt er stehen; vor einer Wand hält er an wie vor einem Fels. `bauen` geht nur, wenn die Schilfstelle auf derselben Höhe liegt wie Nutrotto. Neue Sensoren im Menü „vorne ist …?“: Kante (`kante_vorne()`, genau eine Stufe tiefer) und Wand (`wand_vorne()`, höher und nicht über eine Rampe erreichbar); sie erscheinen im Menü, wenn die Runde Höhen hat. „Weg frei“ bleibt wahr bei einer Stufe hinunter. Die Prüfung meldet: falsche Größe oder Ziffern (Fehler), ein Steintor mehr als eine Stufe unter der Wand (Fehler), eine Schilfstelle ohne Ufer auf gleicher Höhe (Fehler) und Felder, die wegen der Einbahnwege nicht erreichbar sind (Warnung). Beispiel (Aufzug nach oben, dort zur Fahne):

```json
"runden": [{
  "name": "Aufzug",
  "karte":  ["~~~~~~~", "~A..kF~", "~#####~", "~>..kA~", "~~~~~~~"],
  "hoehen": ["0000000", "0111110", "0111110", "0000000", "0000000"],
  "baue": [{ "id": "A", "oeffnungen": ["O", "W"] }]
}]
```

**Rampe nur von vorne.** Das gekippte Steintor betritt und verlässt Nutrotto nur in Rampenrichtung: vom Fuß her (Nachbarfeld gegenüber der Wand, gleiche Höhe wie das Tor) oder von oben. Von der Seite verweigert er (Fehler `ramp_side`). Die Prüfung meldet einen Fehler, wenn der Fuß fehlt (Wasser, Fels, Rand, andere Höhe), und warnt, wenn die Musterlösung die Rampe nicht nutzt. Lege den Fuß als kurze Abzweigung um die Ecke vor die Rampe, damit Nutrotto frontal darauf zuläuft. Die Öffnung eines Baus soll auf ein begehbares Feld zeigen (Warnung bei Wasser, Fels, Rand, Wand).

Ein ausführliches Beispiel mit drei Ebenen, Rampe und Eis ist `nutria-hoehen` in `src/course/nutriaWerkstatt.ts`. Regeln im Einzelnen: `docs/HOEHEN_KONZEPT.md` und `docs/NUTRIA_MECHANIKEN.md`.

```json
"runden": [{
  "name": "Mit Brücke",
  "karte": ["~~~~~~", "~>=.F~", "~~~~~~"],
  "erwartet": { "position": { "x": 4, "z": 1 }, "collected": "all", "built": "all" }
}]
```

Vollständiges Beispiel: `content/levels/beispiele/garten.json`, mit Zufall: `zufall-garten.json`.

## Welten außerhalb des Gartens

Hier ist `runden[].setup` das Setup der Welt (JSON). Seine Felder stehen mit Typ und Beschreibung in `docs/level.schema.json` (erzeugt aus den Setup-Typen der Welten in `src/course/universes/`); unbekannte Felder und falsche Typen meldet die Prüfung mit „meintest du …?“. Das Ziel (sortiert, Zielreihe, Zielfigur, Referenzabfrage …) gehört zur Welt und steht im Setup.

| Welt | Wichtigste Felder des `setup` | Beispiel |
|---|---|---|
| `lager` | `crates` (Pflicht, Kisten je Platz, 0 = leer), Ziel: `target`, `sorted`, `maxLast`, `expectOutput`, `answer`; Grenzen: `maxHandling`, `maxTravel`, `maxLooks` | `lager.json` |
| `rakete` | `field` (Pflicht, Zeilen von oben, `.` frei, `#` Asteroid, `*` Stern), `lane` (Startspur), `station`, `stars`; Sonderformen `funk` (Funkraum), `maxQueries` | `rakete.json` |
| `farm` | `size` (Pflicht), `plants`, `tilled`, `stock`, `drone`; Ziel: `goal`, `limit`, `fill`, `harvestEach`, `expectedOutput`, `maxTicks` | `farm.json` |
| `turtle` | `target` (Pflicht, Linien der Zielfigur), `start`, `colours`, `mirrorOk`, `fence` (Zaun als Quadrat ±fence, sonst Zeichenfläche ±200) | `turtle.json` |
| `pixel` | `width`, `height`, `rule` (Pflicht, wie das Zielbild entsteht), `marked`, `numbers`, `image`, `picture`, `output`, `inputs` | `pixel.json` |
| `archiv` | `seed` (Pflicht, Datensatz der Naturstation), `reference` (Pflicht, Musterabfrage; ihr Ergebnis ist das Ziel), `ordered`, `intro`, `allowed`/`forbidden` (gesperrte Klauseln) | `archiv.json` |
| `automat` | `machine`, `kind`, `alphabet`, `mode`, `words` (Pflicht), `reference` (Referenzautomat), `given` (vorgegebener Automat), `maxStates`, `complete` | `automat.json` |

`sprache` für das Archiv: `sql` (`starter` und `solution` sind SQL-Abfragen). Für den Automaten: `automat` (der Automat als JSON-Text); mit `mode: "program"` ist die Sprache Python.

### Archiv mit eigenen Tabellen (noch nicht spielbar)

Das Format steht schon: `setup.database` mit `tables: [{ "name", "columns", "rows", "primaryKey"?, "foreignKeys"? }]`, dazu `reference` (Musterabfrage) und `ordered` (Reihenfolge zählt). **Versteckte Varianten** sind weitere Runden mit anderen Daten und derselben `reference`. Die Prüfung kontrolliert Spaltenzahlen und meldet dann, dass die Welt eigene Tabellen noch nicht liest (`archiv.create` baut die Datenbank bisher nur aus dem `seed`). Schalter dafür: in `src/course/universes/archiv.ts` `setup.database ?? …` auswerten.

## Was die Prüfung meldet

`npm run levels:check` und `pruefeLevel()` (aus `src/course/levelFormat`) liefern Befunde mit `stufe` (`fehler`, `warnung`, `hinweis`), `pfad` (z. B. `runden[1].karte`), `zeile` (bei Text) und einer deutschen Meldung. **Fehler verhindern das Spielen und Einreichen, Warnungen nicht.**

1. **Format** (Fehler): gültiges JSON mit Zeile und Spalte; Pflichtfelder, Typen, Grenzen, Tippfehler in Feldnamen mit „meintest du …?“.
2. **Aufbau** (Fehler): Karte (gleich lange Zeilen, genau ein Start, bekannte Zeichen; Start, Karotten, Schalter auf Land; Fahne, Karotten, Jungtiere, Nest und Rüben vom Start aus erreichbar, mit Brücken, Toren, Steintoren und Bauen; Baue haben genau zwei Eingänge, jede Rübe genau ein Steintor); Setup der Welt (bekannte Felder, Typen, Auswahlwerte, Pflichtfelder, baut sich auf); Bausteine existieren in der Welt; Ablenker stehen im Vorrat; Zufallsgenerator und Einstellungen gültig; Musterlösung und Starter lesbar (Zeile des Programms); Id nicht vergeben.
3. **Lösbarkeit** (Fehler): Die Musterlösung löst jede Runde und, bei Zufall, viele Zufallswelten (Standard 20, mit Zeitbudget); Auflagen und Schrittgrenze werden mitgeprüft; ein **leeres Programm darf das Level nicht lösen**. Warnung, wenn die Musterlösung fast die ganze Schrittgrenze braucht.
4. **Inhalt** (Warnung; fehlende Bausteine für die Musterlösung sind ein Fehler): Vollständigkeit, Beschreibung 60 bis 400 Zeichen, kein Tipp verrät die Lösung, Blockvorrat nur Lösungsbausteine plus höchstens zwei Ablenker (die Regeln aus `docs/INHALTS_AUDIT.md`, ohne die Kursregeln K4 und K6).

Für KI: Erst das Dokument bauen, dann prüfen und die Meldungen Punkt für Punkt abarbeiten; die Pfade der Meldungen zeigen auf das Feld. Die Musterlösung ist die Quelle der Wahrheit: Was sie nicht löst, ist ein Fehler im Level.

## Was sich (noch) nicht ausdrücken lässt

- **Eigene Tabellen im Archiv**: Format definiert, Welt liest es noch nicht (siehe oben).
- **Neue Regeln und Ziele der Welten**: Befehle, Sensoren und Zielprüfungen (`goal`, `run`, `ask`) sind Code der Welt. Ein Level wählt aus den vorhandenen Zielen im `setup`; neue Zielarten brauchen einen Eingriff in `src/course/universes/`.
- **Zufall**: Garten-Generatoren sind nur `garten.gerade`, `garten.ecken` und `garten.vorbild` (die Zufallswelten eingebauter Level). Die Zufallsregeln der anderen Welten sind die vorhandenen (`setup.random`); Sonderformen mit eigener Aufstellung stehen als Wahl `art` bei `lager.zufall` und `pixel.daten`. Vier Gartenlevel mit eingebautem Sonderzufall (`erntebericht`, `alle-werte`, `bestes-beet`, `auftraege-ordnen`) werden beim Export zu `runden.auswahl` vereinfacht.
- **Weltgrafik und Bilder**: Aussehen der Welt, Kapitelbilder, Loben-Karten gehören nicht zum Level.
- **Kursposition**: Kapitel, Reihenfolge und das Ansammeln der Bausteine über Level hinweg (`toolboxCarried`) sind Kursdaten; ein eigenes Level steht für sich (`blocks` = sichtbarer Vorrat).
- **Mehrere Musterlösungen** je Level; geprüft wird die eine.
