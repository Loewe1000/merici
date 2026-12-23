# Mitarbeit an Merici

Danke, dass du mitmachen willst. Mitarbeit ist ausdrücklich erwünscht, besonders von Lehrkräften: Aufgaben-Ideen, typische
Fehler von Kindern, Hinweise auf unklare Aufgaben und natürlich Code.

**English:** Contributions are welcome. Open an issue for ideas and bugs, or a pull request for changes. Before submitting, run
the type check and the relevant tests (see "Prüfungen"). Texts for pupils are German; please avoid dashes as sentence
punctuation and write functions with parentheses, for example `sin(30°)`.

## Ideen und Fehler melden

Ein Issue mit einem Beispiel genügt: Welche Aufgabe, welche Eingabe, was hat die App gesagt, was wäre besser gewesen?
Bitte keine Namen von Kindern und keine Zugangsdaten in Issues schreiben.

## Wie Aufgaben gebaut werden

- Inhalte sind gegliedert in **Jahrgang, Kapitel, Abschnitt, Block**. Ein Block übt **genau eine Kompetenz**, geübt an vielen
  verschiedenen Beispielen in drei Stufen (leicht, mittel, schwer).
- Zu jedem Block gehört ein **Generator** (`apps/<app>/src/content/blocks/`). Er erzeugt aus einem Zufallswert eine Aufgabe mit
  Lösung, Tipps, Lösungsweg und gezielten Hinweisen auf typische Fehler. Gleicher Wert, gleiche Aufgabe.
- **Block-IDs sind dauerhaft.** Sie stehen in der Datenbank und dürfen nie umbenannt werden.
- Regeln und Maßstab: `apps/<app>/docs/AUFGABEN-REGELN.md` und `AUFGABEN-LEITFADEN.md` (Mathe, Physik), Eingabearten und
  Inhaltstypen in `INHALTSTYPEN.md`. Kurz: Eingabehilfen verraten nie die Lösung, eine Lücke hat genau eine richtige Antwort,
  nur was im Abschnitt vorkommt, nichts aus späteren Kapiteln vorwegnehmen.
- **Aufgaben-Fingerabdruck (`taskKey`):** Jede Aufgabe hat einen Schlüssel, aus dem der Lernstand erkennt, welche Aufgabe gemeint ist.
  Änderungen an der **Darstellung** dürfen ihn nie ändern. Eine bewusste **Inhaltsänderung** darf ihn ändern; dann muss der
  Schnappschuss aktualisiert werden (Mathe: `npx tsx scripts/dump-tasks.ts --keys-digest` in `apps/merici-mathe`).
- Gemeinsames gehört in ein Paket (`packages/kern`, `packages/luecken`, `packages/kurse`), nicht als Kopie in eine App.
  Fachliches meldet die App über ihre Weichen `*.app.ts` an, siehe [packages/kern/README.md](packages/kern/README.md).

## Prüfungen vor einem Pull Request

Im Ordner der betroffenen App (`apps/merici-mathe`, `apps/merici-physik` oder `apps/merici-informatik`):

```sh
npx tsc --noEmit -p .          # Typen der Oberfläche
npx tsc --noEmit -p server     # Typen des Servers
npm run test:server            # Server-Tests
npx tsx src/content/selftest.ts --changed    # Selbsttest der geänderten Aufgaben (Mathe, Physik)
```

- `--changed` prüft nur Aufgaben, deren Code sich gegenüber `origin/main` geändert hat (auch über Importe). Mit Block-IDs statt
  `--changed` lassen sich einzelne Blöcke prüfen. Der volle Selbsttest (`npm run test:content`) dauert lange.
- Änderungen im Kern gelten für alle Apps: zusätzlich `npm run check:kern` und die Typprüfung jeder App.
- `npm run check:<app>` führt alle Prüfungen einer App aus (Informatik: `npm run test:content` und `npm run audit:content` statt
  `--changed`).
- Aufgaben mit `npx tsx scripts/dump-tasks.ts <block-id>` als Text ausgeben und lesen, so wie eine Lehrkraft es tun würde.

## Stil

- Texte für Kinder: Deutsch, Du-Form, typografische Anführungszeichen („…“), kurze Sätze.
- **Keine Gedankenstriche** („—“ oder „ – “) in App-Texten: Punkt oder Komma verwenden.
- **Funktionen immer mit Klammern:** `sin(30°)`, `tan(α)`, `ln(x)`, nie `sin 30°` oder `ln x`.
- Steht vor einer Rechnung eine Beschriftung mit Doppelpunkt („x = −2:“), kommt die Rechnung in eine eigene Zeile.
- Keine externen Schriften, Skripte oder Dienste einbinden: alles wird lokal ausgeliefert.
- Keine Namen echter Personen, Schulen oder Marken in Aufgaben. Keine Texte oder Abbildungen aus Schulbüchern übernehmen.
- Code und Kommentare auf Deutsch oder Englisch, Dateinamen ohne Leerzeichen.

## Lizenz

Mit einem Beitrag stimmst du zu, dass Code unter der Lizenz PolyForm Noncommercial 1.0.0 ([LICENSE](LICENSE)) und Inhalte (Aufgaben, Texte, Bilder)
unter CC BY-NC-SA 4.0 ([LICENSE-CONTENT.md](LICENSE-CONTENT.md)) stehen, und versicherst, dass du die Rechte daran hast.
