// Sammelt die Texte aller Pakete ein. Ein Paket <name>.js in diesem Ordner exportiert (alles freiwillig, Namen frei wählbar hinter dem Anfang):
//   export const DOCS_RAD = { zettelId: { … wie DOCS in content.js } };
//   export const RELATED_RAD = { raetselId: ['zettelId', …] };                Zettel, die im Notizbuch und in der Nahansicht zum Rätsel gehören
//   export const SPRUECHE_RAD = { raetselId: { … } };                         was Kolk, Emil oder die Lauscher dazu sagen
//   export const SCHRITTE_RAD = { raetselId: { name, ort, min, auftrag, ankunft, … } };   Führung zum Schritt, Felder in game/fuehrung.js (schlägt chapters.js)
//   export const LOESUNGEN_RAD = { raetselId: 'Text' };                       für die Seite der Lehrkraft (schlägt lehrkraft.js)
// und trägt sich unten mit einer Zeile ein. Doppelte Schlüssel meldet die Konsole, der spätere Eintrag gewinnt.
//   import * as rad from './klassisch_rad.js';   →   const PAKETE = [rad];
import * as binaerplatz from './binaerplatz.js';
import * as halle from './halle.js';
import * as hof from './hof.js';
import * as gewoelbe from './gewoelbe.js';
import * as fahrten from './fahrten.js';
import * as pruefen from './pruefen.js';
import * as finale from './finale.js';
import * as laden from './laden.js';
import * as lernen from './lernen.js';
import * as fund from './fund.js';
const PAKETE = [binaerplatz, halle, hof, gewoelbe, fahrten, pruefen, finale, laden, lernen, fund];

// reine Funktion, auch in node benutzbar: alle Exporte einer Sorte zusammenlegen
export function sammle(pakete, anfang) {
  const out = {}; for (const p of pakete) for (const [n, w] of Object.entries(p)) if (n === anfang || n.startsWith(anfang + '_')) for (const [k, v] of Object.entries(w)) { if (k in out) console.warn(`${anfang}: „${k}“ ist doppelt vergeben`); out[k] = v; }
  return out;
}
export const bereit = fund.laden(); // Bilder der Pergamente
export const DOCS_RAUM = sammle(PAKETE, 'DOCS'), RELATED_RAUM = sammle(PAKETE, 'RELATED'), SPRUECHE_RAUM = sammle(PAKETE, 'SPRUECHE'), SCHRITTE_RAUM = sammle(PAKETE, 'SCHRITTE'), LOESUNGEN_RAUM = sammle(PAKETE, 'LOESUNGEN');
