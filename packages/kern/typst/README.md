# Abbildungen mit Typst und CeTZ

Abbildungen für Erklär-Level (und später andere Lese-Seiten) entstehen als `.typ`-Datei mit CeTZ und werden **beim Entwickeln**
zu SVG übersetzt. Die SVGs liegen im Repo; der Server-Build braucht weder Typst noch CeTZ noch Schriften.

- `bild.typ`: gemeinsamer Stil (Schriften Fira Sans und Fira Math, Farben, Strichstärken, Pfeile, Maßpfeile). Jede Abbildung
  importiert ihn mit `#import "/packages/kern/typst/bild.typ": *`.
- `fonts/`: Fira Sans und Fira Math (SIL OFL), Typst läuft mit `--ignore-system-fonts`.
- `packages/`: CeTZ 0.5.2 mit oxifmt, eingecheckt, damit nichts aus dem Netz geladen wird.
- Farben: Die Abbildung zeichnet mit Platzhalterfarben (`ink`, `muted`, `strahl`, …). Das Skript ersetzt sie durch CSS-Variablen
  der App (`var(--ink)` …), damit die Bilder im hellen und dunklen Modus passen.

Übersetzen (in der App): `npx tsx ../../packages/kern/scripts/typst-bilder.ts <ordner-mit-typ> <ausgabe-ordner>`,
mit `--pruefen` nur vergleichen (Fehler, wenn ein SVG nicht zur `.typ`-Datei passt).

Abbildung mit Stufen (Regler): neben `name.typ` liegt `name.stufen.ts` mit `export const stufen = [{ schluessel, inputs }]`.
Für jede Stufe entsteht `name/<schluessel>.svg`; die `.typ`-Datei liest die Werte aus `sys.inputs`.
