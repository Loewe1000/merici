// Paket Binärplatz und Dezimalhof: Kugelfeld (kugeln), Schachfeld auf derselben Fläche (schach), Drei Ringe (ringe), Pult zum Nachtbild (rolle).
// Regeln ohne three.js: binaerplatz_regeln.js. Texte: ../inhalt/binaerplatz.js
import { kugeln } from './binaerplatz_kugeln.js';
import { schach } from './binaerplatz_schach.js';
import { ringe } from './binaerplatz_ringe.js';

export const RAUM = { // kugeln vor schach: das Kugelfeld stellt die Wendeplatten für beide
  kugeln: [kugeln, { x: 19.4, y: 0, z: -22.6, ry: 0, modul: 'c1', radius: 9 }],
  schach: [schach, { x: 19.4, y: 0, z: -22.6, ry: 0, modul: 'c5', radius: 28 }],
  ringe: [ringe, { x: 3.2, y: 0, z: -25.6, ry: 0, modul: 'c6', radius: 5 }],
};
// Emils Nachtbild (Fundstück 1): das Pult steht gleich neben dem Eisengitter
export const PULTE = {
  rolle: [{ titel: 'Emils Nachtbild', fund: 'fund1', walzen: '0-9', loesung: '112', gruppen: [[3, 'Bit zusammen']], fehler: e => ({ 104: 'Fast. Hast du die acht Merkbits addiert? Und reichen 4 Bit für die 16?', 158: 'Du hast immer die Zahlen genommen. Manchmal ist das Bild kürzer.', 150: 'Du hast immer die Zahlen genommen. Manchmal ist das Bild kürzer.', 128: 'Das ist der Weg nur mit Bildern.', 136: 'Das ist der Weg nur mit Bildern.', '096': 'Mit 4 Bit kommst du nur bis 15.' })[e] || 'Prüfe zuerst, ob jede Zahlenreihe zusammen 16 ergibt.' }, { x: 10.95, y: 1.35, z: -19.4, ry: Math.PI / 2, free: true, solid: [[-0.25, 0, 0.32], [0.25, 0, 0.32]] }],
};
export const ORTE = {};
export const DEMOS = { kugeln, schach, ringe };
