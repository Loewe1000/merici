// Finale in der Höhle: Pult mit Emils Prahlerei (prahl), Uferstationen (chestA, chestB: mech/ufertruhen.js), Kahn (finale_kahn.js), Ketten der Schatzkiste (finale_ketten.js), Prüfrad an der Kiste und Mondportal (mech/finale.js). Regeln: finale_regeln.js.
import { kahn, ORT as UFER } from './finale_kahn.js';
import { ketten, ORT as KISTE } from './finale_ketten.js';
import { prahlTeile, prahlFehler } from './finale_regeln.js';
import { WAHL } from '../inhalt/finale.js';
import { p1, p2, p3, treasure } from '../mech/finale.js';
import { chestA, chestB } from '../mech/ufertruhen.js';

const EAST = Math.PI / 2, PORTAL = { y: 1.7, z: 40, ry: EAST, gone: true, maxDist: 16, solid: [[0, 0, 0.45], [1.34, 0, 0.4]] };
export const RAUM = { kahn: [kahn, UFER], ketten: [ketten, KISTE] };
export const ORTE = {
  p1: [p1, { ...PORTAL, x: -61.2 }], p2: [p2, { ...PORTAL, x: -67.2 }], p3: [p3, { ...PORTAL, x: -73.2 }],
  chestA: [chestA, { x: -107.4, y: 1.9, z: 30, ry: EAST }],
  chestB: [chestB, { x: -107.4, y: 1.9, z: 50, ry: EAST, solid: [[-0.6, 0, 0.22], [0, 0, 0.22], [0.6, 0, 0.22]] }],
  treasure: [treasure, { x: -98.5, y: 2.5, z: 43, ry: EAST, maxDist: 26, solid: [-0.72, -0.36, 0, 0.36, 0.72, 1.1, 1.5].map(x => [x, 0, 0.2]) }],
};
// Summe der wahren Sätze je Wappen: eine Walze für jedes Kapitel der Auswahl. Die Wappen darüber hängen in world/hoehle.js
export const PULTE = {
  prahl: [{ titel: 'Emils Prahlerei', fund: 'fund6', kopf: 0.24 /* Wappen über den Walzen */, walzen: '0-9', loesung: B => prahlTeile(B.w).map(p => p.summe).join(''), gruppen: B => prahlTeile(B.w).map(p => [1, p.name]), fehler: e => prahlFehler(WAHL, e) },
    { x: -77.3, y: 1.35, z: 37.0, ry: 0, free: true, solid: [[-0.25, 0, 0.32], [0.25, 0, 0.32]] }],
};
export const DEMOS = { kahn }; // die Ketten brauchen den Spielplan und die Schatzkiste, sie gibt es nur im Spiel
