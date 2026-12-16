# Abbildungen mit Typst und CeTZ

Abbildungen für Erklär-Level (und später andere Lese-Seiten) entstehen als `.typ`-Datei mit CeTZ und werden **beim Entwickeln**
zu SVG übersetzt. Die SVGs liegen im Repo; der Server-Build braucht weder Typst noch CeTZ noch Schriften.

- `bild.typ`: gemeinsamer Stil (Schriften Fira Sans und Fira Math, Farben, Strichstärken, Pfeile, Maßpfeile). Jede Abbildung
  importiert ihn mit `#import "/packages/kern/typst/bild.typ": *`.
- `fonts/`: Fira Sans und Fira Math (SIL OFL), Typst läuft mit `--ignore-system-fonts`.
- `packages/`: CeTZ 0.5.2 mit oxifmt, eingecheckt, damit nichts aus dem Netz geladen wird.
- Farben: Die Abbildung zeichnet mit Platzhalterfarben (`ink`, `muted`, `strahl`, …). Das Skript ersetzt sie durch CSS-Variablen
  der App (`var(--ink)` …), damit die Bilder im hellen und dunklen Modus passen.

## Druck vom Server (PDF)

Daneben liegen Vorlagen, die der Server bei jedem Druck übersetzt (im Image liegt dafür Typst): `codekarten.typ` (Anmeldecodes), `gespraechsbogen-ideal.typ` (Fächer)
und `uebersicht-*.typ` für die Verwaltung und „Alle Fächer“. `uebersicht-basis.typ` hält die gemeinsamen Bausteine (Kopf, Tabelle, Wochendiagramm, gezeichnete Zeichen,
Fußzeile), `uebersicht-bogen.typ` den Gesprächsbogen, `uebersicht-elternabend.typ` das Klassenblatt, `uebersicht-ansicht.typ` Kind, Klasse, Schule und Schuljahr.
Die Daten baut `server/kennzahlen/druck-daten.ts` und übergibt sie als JSON; Texte von Personen stehen nie im Quelltext einer Vorlage. Den Lauf (eigenes
Verzeichnis, immer gelöscht, Zeitlimit) macht `server/typst-lauf.ts`. Schrift: Source Sans 3 aus `fonts/`. Ansehen: PDF bauen und mit `pdftoppm` prüfen, für alle
Seiten `scripts/vorschau-bilder.mjs`.

## Abbildungen übersetzen

Übersetzen (in der App): `npx tsx ../../packages/kern/scripts/typst-bilder.ts <ordner-mit-typ> <ausgabe-ordner>`,
mit `--pruefen` nur vergleichen (Fehler, wenn ein SVG nicht zur `.typ`-Datei passt).

Abbildung mit Stufen (Regler): neben `name.typ` liegt `name.stufen.ts` mit `export const stufen = [{ schluessel, inputs }]`.
Für jede Stufe entsteht `name/<schluessel>.svg`; die `.typ`-Datei liest die Werte aus `sys.inputs`.
