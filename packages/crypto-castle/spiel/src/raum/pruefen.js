// Lichttisch (cert), Prüfpult (sig), Hash-Mühle (altar), Geisterprüfung (quiz). RAUM: Rätsel im Raum (Vertrag in raum.js). ORTE: Apparate mit Kamerafahrt (Vertrag in mech/core.js), { kennung: [make, platz] }
import { cert } from './pruefen_licht.js';
import { sig } from './pruefen_pult.js';
import { muehle } from './pruefen_muehle.js';
import { geist } from '../mech/geist.js';
export const RAUM = {
  cert: [cert, { x: 61.5, y: -7, z: 0, ry: 0, modul: 'a2', radius: 8 }],
  sig: [sig, { x: 76, y: -7, z: 0, ry: 0, modul: 'a3', radius: 8 }],
};
export const ORTE = {
  altar: [muehle, { x: 71.4, y: -5.4, z: -3.3, ry: 0, maxDist: 16, free: true, solid: [[-0.62, 0.02, 0.32], [0, 0.02, 0.32], [0.62, 0.02, 0.32]] }],
  quiz: [geist, { x: 97.6, y: -5.0, z: 0, ry: -Math.PI / 2, gone: true }],
};
export const DEMOS = { cert, sig };
