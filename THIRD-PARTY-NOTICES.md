# Drittanbieter-Hinweise / Third-party notices

Merici bringt alle Schriften lokal mit und lädt zur Laufzeit nichts von fremden Servern nach. Dieses Dokument nennt die
mitgelieferten Schriften und die wichtigsten Bibliotheken mit ihren Lizenzen. Die vollständige Liste aller Pakete steht in
`package-lock.json`; die Lizenztexte liegen in den jeweiligen Paketen unter `node_modules/`.

**English:** Merici ships all fonts locally. The tables below list the bundled fonts and the main libraries with their licenses.

## Schriften

| Schrift | Verwendung | Lizenz | Ort |
|---|---|---|---|
| [Lexend](https://www.lexend.com/) | Oberfläche (Standardschrift) | SIL Open Font License 1.1 | `packages/luecken/src/assets/fonts/Lexend-*.woff2` |
| [OpenDyslexic](https://opendyslexic.org/) | wählbare Lesehilfe | SIL Open Font License 1.1 | `packages/luecken/src/assets/fonts/OpenDyslexic-*.woff2` |
| [STIX Two Math](https://github.com/stipub/stixfonts) | Formelsatz (Mathe, Physik) | SIL Open Font License 1.1 | `packages/luecken/src/assets/fonts/STIXTwoMath-Regular.woff2` |
| [Fira Math](https://github.com/firamath/firamath) | Formelsatz (Alternative) | SIL Open Font License 1.1 | `packages/luecken/src/assets/fonts/FiraMath-Regular.woff2` |
| [Source Sans 3](https://github.com/adobe-fonts/source-sans) | PDF-Ausgabe (Typst) | SIL Open Font License 1.1 | `apps/*/server/typst/fonts/` und `packages/kern/typst/fonts/`: `SourceSans3-VariableFont_wght.ttf` |
| [New Computer Modern Sans Math](https://ctan.org/pkg/newcomputermodern) | Formelsatz (Alternative) | GUST Font License (LPPL-nah) | `packages/luecken/src/assets/fonts/NewCMSansMath-Regular.woff2` |
| [Jost](https://indestructibletype.com/Jost.html) | Kurs „Term-Transporter“ | SIL Open Font License 1.1 | `apps/merici-mathe/src/kurse/term-transporter/spiel/schriften/` (mit Lizenztext) |
| [KaTeX-Schriften](https://github.com/KaTeX/katex-fonts) | Formeln im Kurs „Term-Transporter“ | MIT | `apps/merici-mathe/src/kurse/term-transporter/spiel/schriften/` (mit Lizenztext) |

Die SIL Open Font License 1.1 erlaubt die freie Nutzung, Weitergabe und Einbettung der Schriften, solange die Schriften
nicht für sich allein verkauft werden und die Lizenz mitgeliefert wird: <https://openfontlicense.org>.
Die GUST Font License entspricht im Kern der LaTeX Project Public License: <https://www.gust.org.pl/projects/e-foundry/licenses>.
Die Schriften stehen NICHT unter den Lizenzen PolyForm Noncommercial oder CC BY-NC-SA 4.0 dieses Projekts.

## Crypto-Castle

Das Spiel in `packages/crypto-castle/` ist eine Bearbeitung von „The Mystery of Crypto-Castle“ (Tobias Fuchs und Dr. Wolfgang Pfeffer, CC BY-NC-SA) und steht
unter CC BY-NC-SA 4.0. Es bringt mit:

| Teil | Lizenz | Dateien |
|---|---|---|
| [KayKit Dungeon Pack](https://kaylousberg.com) von Kay Lousberg | CC0 1.0 | `spiel/assets/kaykit/` |
| [Castle Kit](https://kenney.nl) von Kenney | CC0 1.0 | `spiel/assets/kenney/` |
| [three.js](https://threejs.org) r160 | MIT | `spiel/vendor/three/` |
| Caveat, Cinzel, Courier Prime, IM Fell English, UnifrakturMaguntia | SIL Open Font License 1.1 | `spiel/vendor/schriften/`, `werkstatt/fund/ttf/` |

## Programme

| Programm | Verwendung | Lizenz |
|---|---|---|
| [Typst](https://typst.app/) | PDF-Ausgabe (Gesprächsbögen, Klassenberichte; im Docker-Image eingebunden, nicht im Repository) | Apache-2.0 |
| [Node.js](https://nodejs.org/) | Laufzeit des Servers (SQLite über `node:sqlite`) | MIT |

## Wichtigste npm-Bibliotheken

| Paket | Lizenz | Verwendung |
|---|---|---|
| react, react-dom | MIT | Oberfläche |
| hono, @hono/node-server | MIT | Server und API |
| openid-client | MIT | Anmeldung über OpenID Connect |
| nodemailer | MIT-0 | Versand der E-Mail-Benachrichtigungen (SMTP) |
| @modelcontextprotocol/sdk | MIT | MCP-Zugang für KI-Werkzeuge (optional) |
| zod | MIT | Prüfung von Daten |
| lucide-react | ISC | Symbole |
| mathlive | MIT | Eingabe von Formeln |
| temml | MIT | Darstellung von Formeln (MathML) |
| tex2typst | Apache-2.0 | Umwandlung von Formeln für die PDF-Ausgabe |
| three | MIT | 3D-Darstellungen (Körper, Simulationen) |
| qrcode-generator | MIT | QR-Codes für Links |
| blockly, @blockly/keyboard-navigation | Apache-2.0 | Blockprogrammierung (Merici Informatik) |
| @codemirror/* , @lezer/highlight | MIT | Code-Editor (Merici Informatik) |
| acorn | MIT | Analyse von JavaScript (Merici Informatik) |
| vite, @vitejs/plugin-react | MIT | Entwicklung und Build |
| typescript | Apache-2.0 | Typprüfung |
| tsx, concurrently | MIT | Entwicklungswerkzeuge |

Sollte ein Eintrag fehlen oder falsch sein, bitte als Issue melden.
