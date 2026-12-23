// Lösungen mit Rechenweg für die Lehrkraftseite. Ohne DOM, in node prüfbar (dev/system_test.mjs: jede Station jeder Auswahl hat einen Rechenweg).
//   loesungFuer(schloss, B)   B: Spielplan aus chapters.js → Text, Absätze mit \n getrennt. Beginnt mit dem Ergebnis.
// Vorrang: WAHL (hängt von der Auswahl ab) vor LOESUNGEN_… der Pakete.
import { LOESUNGEN_RAUM } from './index.js';
import { WERKZEUGE } from '../chapters.js';
import { quizFuer } from '../content.js';

const WAHL = {
  p3: w => (w.asy.includes(3) ? '2409. Drei Siegel hängen am Portal. 4209 passt zu Annas, 2490 zu Emils und 2409 zu Berts öffentlichem Schlüssel.' : '2409. Auf der Rückseite des Mond-Wappens steht die Kennzahl 207. Nur die Kassette mit Schloss 207 geht mit dem eigenen Schlüssel auf, darin liegt 2409.'),
  prahl: w => { const Z = { cod: ['Turm', 5, 'Wahr sind „Mit fünf Bit gibt es 32 verschiedene Zahlen.“ (4) und „101010 heißt 42.“ (1). Ein Bild aus Nullen und Einsen ist nur codiert. Lauflängen lohnen sich, wenn leer und voll selten wechseln.'], sym: ['Eule', 6, 'Wahr sind „Bei Caesar verändern 25 Schlüssel den Text.“ (4) und „Alle Schlüssel durchprobieren heißt Brute Force.“ (2). Bei der Transposition wird jeder Buchstabe umgestellt. Geheim bleiben muss vor allem der Schlüssel.'], asy: ['Mond', 4, 'Wahr sind „Zwölf Boten brauchen zwölf Schlüsselpaare.“ (3) und „Große Fracht reist symmetrisch verschlüsselt.“ (1). Anna verschließt für Bert mit Berts öffentlichem Schlüssel. Den privaten Schlüssel gibt man niemandem.'] };
    return Object.keys(Z).filter(k => w[k].length).map(k => `${Z[k][0]}: ${Z[k][1]}. ${Z[k][2]}`).join('\n'); },
  kahn: w => `${w.asy.includes(3) ? 'Den Brief zuerst mit dem Prägestempel siegeln. ' : ''}Brief und ein eigenes offenes Schloss 207 in die Truhe legen, Berts Schloss 582 davorhängen, Truhe in den Kahn, Hebel. Der eigene Schlüssel 207 bleibt am Ufer. Bert antwortet im Schloss 207, und das öffnet nur der eigene Schlüssel.`,
  ketten: (w, B) => `${B.ketten.tafeln.map((t, i) => `„${t.text}“ → ${WERKZEUGE[B.ketten.werkzeuge[i]]}`).join('\n')}\nBleibt übrig: ${WERKZEUGE[B.ketten.werkzeuge.at(-1)]}`,
  quiz: w => `Vier Fragen. Die Antworten stehen im Spiel in wechselnder Reihenfolge.\n${quizFuer(w.asy).map((f, i) => `${i + 1}. ${f.q}\n→ ${f.a[f.ok]}. ${f.why[f.ok]}`).join('\n')}`,
};
export const loesungFuer = (d, B) => (WAHL[d] ? WAHL[d](B.w, B) : LOESUNGEN_RAUM[d] || '');
