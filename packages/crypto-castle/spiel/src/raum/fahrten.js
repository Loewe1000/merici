// Botenbahn (ivy), Umladetisch (mitm), Schwere Fracht (fracht) und das Pult im Mausoleum (gitter). RAUM: begehbare Rätsel (Vertrag in raum.js). PULTE: Schreibpulte mit Walzen (mech/blattpult.js), { kennung: [eintrag, platz] }
import { ivy } from './fahrten_bahn.js';
import { mitm } from './fahrten_umladen.js';
import { fracht } from './fahrten_fracht.js';
export const RAUM = {
  ivy: [ivy, { x: 15, y: 0, z: -3.2, modul: 'a1', radius: 14 }],
  mitm: [mitm, { x: 48, y: -7, z: -3.6, modul: 'a2', radius: 8 }],
  fracht: [fracht, { x: 84, y: -7, z: 0, modul: 'a1', radius: 14 }],
};
export const ORTE = {};
// Zwei Zahlen aus Annas Pergament, die erste falsche wird erklärt
const LINKS = { 72: 'Niemand braucht einen Schlüssel mit sich selbst.', 78: 'Du hast 12 · 13 gerechnet. Jeder hat aber nur 11 Partner.', 11: 'So viele braucht ein einzelner Bote.' };
export const gitterFehler = e => { const [l, r] = [e.slice(0, 2), e.slice(2)]; return l === '12' && r === '66' ? 'Links und rechts sind vertauscht.' : l !== '66' ? LINKS[+l] || 'Die linke Zahl stimmt nicht. Prüfe deine Formel mit fünf Boten: 10 müssen es sein.' : r === '24' ? '24 einzelne Schlüssel. Gefragt sind Paare.' : 'Die rechte Zahl stimmt nicht. Prüfe deine Formel mit fünf Boten: 5 müssen es sein.'; };
export const PULTE = {
  gitter: [{ titel: 'Schlüssel für zwölf Boten', fund: 'fund5', walzen: '0-9', loesung: '6612', gruppen: [[2, 'gemeinsame Schlüssel'], [2, 'Schlüsselpaare']], fehler: gitterFehler },
    { x: 31.4, y: 1.35, z: 2.0, ry: -Math.PI / 2, free: true, solid: [[-0.25, 0, 0.32], [0.25, 0, 0.32]], gitter: 'tor_gitter' }],
};
