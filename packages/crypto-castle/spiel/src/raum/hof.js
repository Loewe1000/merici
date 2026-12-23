// Burghof: Riemen am Pfahl (gate894, Skytale), großes Rad und Kellertür (well, Caesar), darunter Emils Maschine (strukto), an der Kettentür der Tresor (chain371). Regeln in hof_regeln.js und mech/strukto_regeln.js.
import { riemen, PLATZ_RIEMEN } from './hof_riemen.js';
import { rad, PLATZ_RAD } from './hof_rad.js';
import { strukto } from '../mech/strukto.js';
import { chain371 } from '../mech/kettentresor.js';
export const RAUM = { gate894: [riemen, { ...PLATZ_RIEMEN, modul: 's1' }], well: [rad, { ...PLATZ_RAD, modul: 's1' }] };
export const ORTE = {
  strukto: [strukto, { x: -45.38, y: -3.35, z: 22.75, ry: Math.PI / 2, maxDist: 24, solid: [[-1.55, 0.05, 0.3], [-0.8, 0, 0.25], [0, 0, 0.25], [0.8, 0, 0.25], [1.55, 0.05, 0.3]] }],
  chain371: [chain371, { x: -41, y: 1.5, z: -11.3, ry: 0, gone: true, maxDist: 24 }],
};
