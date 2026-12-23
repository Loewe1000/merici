// Krämerladen im Dezimalhof: links das Schreibpult zum Fundstück 2 (strich), rechts das Prüfrad (mech/finale.js). Haus und Rollläden: world/kraemerladen.js
import { pruefrad } from '../mech/finale.js';

const EAST = Math.PI / 2, STRICH = '4637';
export const RAUM = {};
export const ORTE = { pruefrad: [pruefrad, { x: -9.3, y: 1.6, z: -22.6, ry: EAST, s: 0.9, maxDist: 16, solid: [-0.72, -0.36, 0, 0.36, 0.72].map(x => [x, 0, 0.17]) }] };
export const PULTE = {
  strich: [{ titel: 'Der zerrissene Strichcode', fund: 'fund2', walzen: '0-9', loesung: STRICH, gruppen: [[3, 'gelesene Ziffern'], [1, 'Prüfziffer']],
    fehler: e => { const n = [...STRICH].findIndex((c, i) => e[i] !== c); return n < 3 ? `Ziffer ${n + 1} passt nicht zu ihrem Muster. Miss sieben gleich breite Felder ab.` : 'Die drei gelesenen Ziffern stimmen. Rechne die Prüfziffer noch einmal nach.'; } },
  { x: -9.1, y: 1.35, z: -20.6, ry: EAST, free: true, solid: [[-0.25, 0, 0.32], [0.25, 0, 0.32]] }],
};
