// Welcher Apparat steht wo? Wird aus main.js aufgerufen, nachdem die Welt gebaut ist.
// Jeder Eintrag: [id, Modul-Fabrik, { x, y, z, ry, s, lock, gone, free }]. ry: Blickrichtung der Vorderseite (0 = +z/Süden, π = Norden, π/2 = Osten, −π/2 = Westen)
import { RELATED } from '../content.js';
import * as THREE from 'three';
import * as bits from './bits.js';
import { ORTE, PULTE } from '../raum/index.js'; // Apparate und Pulte der Gebiete (Aufbau der Pulte: blattpult.js)
const PI = Math.PI, EAST = PI / 2, W = -PI / 2;
const VOR3 = [[-0.62, 0.1, 0.36], [0, 0.1, 0.36], [0.62, 0.1, 0.36]]; // Türapparate: niemand läuft hinein, solange sie hängen
export const PLACES = {
  iron: [bits.iron, { x: 9.42, y: 1.7, z: -23, ry: W, gone: true, solid: VOR3 }],
  wood123: [bits.wood123, { x: 0, y: 1.7, z: -31.42, ry: 0, gone: true, solid: VOR3 }],
  tz: [bits.tz, { x: -3.8, y: 10.6, z: -42.5, ry: EAST, gone: true, solid: VOR3 }],
  delta: [bits.delta, { x: -0.6, y: 10.6, z: -49.5, ry: W, gone: true, solid: VOR3 }],
  rgb: [bits.rgb, { x: 9.02, y: 11.25, z: -42.5, ry: W, maxDist: 16 }],
  ...ORTE,
};
export { PULTE };
// Hülle eines Apparats in seinem eigenen Raum, samt Tisch und Beinen
function huelle(g) { const b = new THREE.Box3(), t = new THREE.Box3(), M = new THREE.Matrix4(); g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(); g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return; o.geometry.computeBoundingBox(); b.union(t.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld))); }); return b; }
// Aufstellen, was die Auswahl braucht. B: Spielplan aus chapters.js, raum: Kennungen angemeldeter Raumrätsel (die gehen vor), pult: blattpult()
export function placeMechs({ mm, E, api, B, raum = {}, pult }) {
  const dran = id => !raum[id] && (id === 'vig' ? B.locks.includes('chest517') : B.locks.includes(id)), alle = Object.entries(PLACES).filter(([id]) => dran(id));
  if (pult) for (const [id, [cfg, place]] of Object.entries(PULTE)) if (dran(id)) alle.push([id, [pult(cfg), place]]);
  for (const [id, [make, place]] of alle) {
    if (!make) { console.warn('Apparat fehlt:', id); continue; }
    const it = mm.add(id, make(mm.ctx(id)), place), size = it.mech.size; if (place.gitter) E.closeDoor?.(place.gitter, true); // main.js öffnet es beim Laden wieder, wenn das Pult schon gelöst ist
    // unsichtbarer Kasten um den ganzen Apparat macht ihn aus der Ferne und von der Seite anvisierbar
    const b = huelle(it.mech.group).union(new THREE.Box3(new THREE.Vector3(-size[0] / 2, -size[1] / 2, 0), new THREE.Vector3(size[0] / 2, size[1] / 2, 0.08))), g = b.getSize(new THREE.Vector3()), m = E.hitPlane(1, 1); m.geometry = new THREE.BoxGeometry(g.x, g.y, g.z); b.getCenter(m.position); it.mech.group.add(m); E.interact(m, { label: () => (mm.usable(id) ? it.mech.title : null), use: () => api.lock(id) }); it.hit = m;
    // Kollision der Füße: solid = [[x, z, Radius] im Apparat]; verschwindet mit ihm
    if (place.solid) for (const [sx, sz, r] of place.solid) { const c = Math.cos(place.ry), s = Math.sin(place.ry), col = E.colliderC(place.x + sx * c + sz * s, place.z - sx * s + sz * c, r, place.y - 2.6, place.y + 1); if (place.gone) E.onSolve(place.lock || id, () => { col.on = false; }); }
  }
}
// Fundstücke (DOCS-Kennungen), die am Apparat rechts angeheftet werden
export { RELATED }; // die Einträge kommen aus src/inhalt (RELATED_…), main.js trägt sie ein
for (const [id, [cfg]] of Object.entries(PULTE)) RELATED[id] ||= [cfg.fund]; // das Pergament hängt am Pult rechts auf dem Brett
