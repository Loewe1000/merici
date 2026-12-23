// Buchstaben-Mobile (mobile), ASCII-Orgel (orgel), Flaschenpost in der Höhle. RAUM: begehbare Rätsel (Vertrag in raum.js). ORTE: Apparate mit Kamerafahrt (Vertrag in mech/core.js), { kennung: [make, platz] }
import { mobile } from './halle_mobile.js';
import { orgel } from '../mech/bits.js';

// Neben der Orgel hängen an der runden Wand (Mitte der Halle 0 | −42,5) rechts die ASCII-Tabelle, links die Erklärung dazu
function zettel(E) { for (const [id, a, y, w] of [['ascii_table', 0.665, 1.52, 0.92], ['lern_ascii', 1.19, 1.7, 0.92]]) E.doc(id, { x: Math.sin(a) * 9.2, y, z: -42.5 + Math.cos(a) * 9.2, ry: a + Math.PI, w }); }
export const RAUM = { mobile: [ctx => { zettel(ctx.E); return mobile(ctx); }, { x: -5.9, y: 0, z: -39, ry: Math.PI / 2, modul: 'c4', radius: 4, maxDist: 34 }] };
export const ORTE = { orgel: [orgel, { x: 6.7, y: 1.35, z: -36.7, ry: 0.86 + Math.PI, maxDist: 26, free: true, solid: [[-0.62, 0, 0.36], [0, 0, 0.36], [0.62, 0, 0.36]] }] };
export const DEMOS = { mobile: ctx => { ctx.E.doc = () => {}; return mobile(ctx); } };
