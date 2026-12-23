# Gemeinsame Grundlage der Kurs-Welten

Maßstab ist Treibgut (`ui/treibgut`). Diese Bausteine kommen von dort und gelten für alle Welten.

| Datei | Inhalt |
| --- | --- |
| `farben.ts` | `FARBE` (eine Palette für alle), `istDunkel()`, `beiThemaWechsel()` |
| `bau.ts` | `Bau` (Modell = ein Netz mit Farben je Ecke), `weltMaterial()`, `leuchtMaterial()`, `schein()`, `zufall()` |
| `natur.ts` | `baum`, `busch`, `schilf`, `fels`, `blume`, `wolke`, `wiese()`, `wasserMaterial()` |
| `dinge.ts` | `dielen`, `bretterwand`, `kiste`, `fass`, `laterne`, `zaun`, `eimer`, `zahnrad`, `fahne` |
| `schild.ts` | `schild()` (zur Kamera), `aufschrift()`, `bodenschrift()`, `weg()` |
| `stimmung.ts` | `stimmung(stage, …)`: Tag und Abend (dunkles Erscheinungsbild), drinnen und draußen |
| `bewegung.ts` | `Regie`: `fahre()`, `immer()`, `teilchen.wirf()`; `verlauf` (Kurven) |
| `welt.css` | Farben `--w-…` für 2D, Papier, Holz, Tafel, Rahmen der Bühne, kleine Bewegungen |

## Regeln

1. Alles, was sich nicht einzeln bewegt, kommt in EIN `Bau`-Netz. Ziel: höchstens 150 Zeichenaufrufe je Bild samt Schatten, keine
   Echtzeit-Punktlichter mit Schatten, Pixelverhältnis höchstens 1,75.
2. Gezeichnet wird nur bei Bedarf (`Regie`). Kein eigenes `requestAnimationFrame` in Dauerschleife.
3. Bei `prefers-reduced-motion` stehen alle Endzustände sofort da; nichts bewegt sich von allein.
4. Randlose 3D-Bühne: `createStage(…, { randlos: true })` und Klasse `w-voll` am äußersten Element der Ansicht. Die Leiste mit dem Stand schwebt
   darüber, der eingepasste Kasten bleibt darunter frei.
5. Lesbarkeit vor Stimmung: Zahlen, Raster, Zielbilder und Beschriftungen brauchen klaren Kontrast, bei Tag und am Abend.
6. Neue gemeinsame Bausteine hier ergänzen, nicht in einer Welt verstecken.
