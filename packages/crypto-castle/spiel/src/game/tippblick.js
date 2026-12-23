// Blick auf die Leuchtschrift einer Station: Drückt man dort H, fährt die Kamera davor, bis die Schrift groß im Bild steht. Sie bleibt, bis man irgendwohin klickt oder eine Taste drückt.
//   const T = createTippblick({ E, scene, camera, rand() → { oben, rechts, unten }, kurz(an), zurueck() })     kurz: Frageleiste auf eine Zeile und Zettelbrett weg, solange die Fahrt dauert
//     T.flaeche({ m, rechts, hoch, b, h, ohneBaum, zurueck })   dieselbe Fahrt vor eine beliebige Fläche (großes Rad von oben). Das Zettelbrett bleibt stehen. ohneBaum: [x, z] des Baums, der so lange nicht gezeichnet wird, fov: eigener Bildwinkel (klein und von weit oben, dann neigt sich nichts)
//     T.zeig(inks)   Felder aus ghostlight.feldVon, false wenn kein Platz ist     T.zu()     T.an     T.update(dt)  nach Apparat und Sitz rufen: Beide stellen die Kamera in jedem Bild neu
import { dunkel } from './wahl.js';
import * as THREE from 'three';
import { clear } from './raven.js';

const DAUER = 0.8, NAH = 0.45, weich = x => x * x * (3 - 2 * x);
export function createTippblick({ E, scene, camera, rand, kurz = () => {}, zurueck = () => {}, ruhig = false }) {
  const V = () => new THREE.Vector3(), ray = new THREE.Raycaster(), m = V(), n = V(), hoch = V(), rechts = V(), p = V(), a = V(), b = V(), q = new THREE.Quaternion(), M = new THREE.Matrix4(); let k = 0, an = false, winkel = 0, frei_ = null, danach = null, breite = 1, hoehe = 1, richtung = null;
  // Abstand, aus dem alle Felder die freie Fläche füllen, und Versatz, der sie dort in die Mitte rückt. Von schräg etwas weiter weg, damit auch die nahe Ecke hineinpasst. Die Projektion der Station gilt weiter
  const lage = () => { const r = rand(!!frei_), e = camera.projectionMatrix.elements, W = Math.max(200, innerWidth - r.rechts), H = Math.max(160, innerHeight - r.oben - r.unten), mx = e[0] * innerWidth / 2, my = e[5] * innerHeight / 2, d = Math.max(NAH, breite * mx / (W * 0.94), hoehe * my / (H * 0.94)) + (richtung ? Math.abs(richtung.dot(rechts)) * breite / 2 + Math.abs(richtung.dot(hoch)) * hoehe / 2 : 0); return { d, x: ((1 - e[8]) / 2 * innerWidth - W / 2) * d / mx, y: (r.oben + H / 2 - (1 + e[9]) / 2 * innerHeight) * d / my }; };
  // Steht ein Balken, ein Schild oder das Gerät selbst zwischen Schrift und Auge? Gemessen am Bild, nicht an den Kollisionskörpern. Vorstehende Steine der Mauer zählen nicht, die Schrift liegt auf ihnen
  const sichtbar = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, fest = o => { const w = Array.isArray(o.material) ? o.material[0] : o.material; return w && w.visible !== false && !w.isShaderMaterial && !o.isSprite && !o.isPoints && sichtbar(o); };
  const frei = (r, d) => { ray.camera = camera; ray.near = 0; for (const [u, v] of [[-0.45, 0.4], [0.45, 0.4], [0, -0.35]]) { b.copy(m).addScaledVector(rechts, u * breite).addScaledVector(hoch, v * hoehe).addScaledVector(n, 0.04); a.copy(m).addScaledVector(r, d); ray.far = a.distanceTo(b) - 0.15; ray.set(a, b.sub(a).normalize()); if (ray.intersectObjects(scene.children, true).some(h => fest(h.object))) return false; } return true; };
  const stelle = l => { M.lookAt(p.copy(m).addScaledVector(richtung, l.d), m, hoch); q.setFromRotationMatrix(M); return p.addScaledVector(a.setFromMatrixColumn(M, 0), l.x).addScaledVector(a.setFromMatrixColumn(M, 1), l.y); };
  const eben = () => { if (!frei_) return; frei_ = null; dunkel(0); E.ohneBaum = null; if (winkel) { camera.fov = winkel; winkel = 0; camera.updateProjectionMatrix(); } };
  const T = {
    get an() { return an; }, get oben() { return !!frei_ && k >= 0.5; }, get grad() { return weich(k); }, // grad: 0 an der Station … 1 vor der Schrift
    zeig(inks) {
      if (!inks.length) return false; eben(); kurz(true); const E3 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], o = inks[0].mesh; o.updateWorldMatrix(true, false); rechts.setFromMatrixColumn(o.matrixWorld, 0).normalize(); hoch.setFromMatrixColumn(o.matrixWorld, 1).normalize(); n.setFromMatrixColumn(o.matrixWorld, 2).normalize();
      const x = [1e9, -1e9], y = [1e9, -1e9]; o.getWorldPosition(m); for (const i of inks) { i.mesh.updateWorldMatrix(true, false); for (const e of E3) { a.set(...e, 0).applyMatrix4(i.mesh.matrixWorld).sub(m); const u = a.dot(rechts), v = a.dot(hoch); x[0] = Math.min(x[0], u); x[1] = Math.max(x[1], u); y[0] = Math.min(y[0], v); y[1] = Math.max(y[1], v); } }
      breite = x[1] - x[0]; hoehe = y[1] - y[0]; m.addScaledVector(rechts, (x[0] + x[1]) / 2).addScaledVector(hoch, (y[0] + y[1]) / 2);
      const waende = { colliders: E.colliders.filter(c => !c.circle && c.y1 - c.y0 >= 2.3 && Math.max(c.x1 - c.x0, c.z1 - c.z0) >= 2) }, heim = camera.position.clone().sub(m).normalize(); richtung = null; const d = lage().d; // nur Mauern: Kisten und Kristalle haben oft viel höhere Körper, als sie aussehen. Gerade davor, sonst schräger, bis nichts mehr im Weg steht
      richtung = [0, 0.3, 0.6, 1].map(t => V().copy(n).lerp(heim, t).normalize()).find(r => r.dot(n) > 0.45 && clear(waende, b.copy(m).addScaledVector(r, Math.min(0.6, d / 2)), p.copy(m).addScaledVector(r, d + 0.15)) && frei(r, d)); if (!richtung) { kurz(false); return false; } an = true; if (ruhig) k = 1; return true;
    },
    flaeche(o) { if (an) return false; frei_ = o; danach = o.zurueck; m.set(...(o.m.toArray?.() || o.m)); rechts.set(...o.rechts); hoch.set(...o.hoch); n.crossVectors(rechts, hoch); richtung = n.clone(); breite = o.b; hoehe = o.h; an = true; if (ruhig) k = 1; return true; },
    zu() { if (!an) return; an = false; const d = danach; danach = null; kurz(false); const flach = !!frei_; if (ruhig) { k = 0; eben(); } if (flach) d?.(); else zurueck(); },
    weg() { an = false; k = 0; kurz(false); eben(); },
    update(dt) { if (!an && k <= 0) return; k = Math.max(0, Math.min(1, k + (an ? dt : -dt) / (frei_ ? 1.1 : DAUER))); if (k <= 0) return eben(); const e = frei_ && !ruhig ? +(k >= 0.5) : weich(k); if (frei_?.fov) { winkel ||= camera.fov; camera.fov = e >= 0.5 ? frei_.fov : winkel; camera.updateProjectionMatrix(); } stelle(lage()); if (frei_ && !ruhig) dunkel(k); camera.position.lerp(p, e); camera.quaternion.slerp(q, e); if (frei_) E.ohneBaum = e >= 0.5 ? frei_.ohneBaum : null; },
  };
  for (const art of ['pointerdown', 'keydown']) addEventListener(art, e => { if (!an || e.repeat || e.target?.closest?.('#modal')) return; if (e.target?.closest?.('#t-hilfe')) return; if (e.target?.closest?.('#tasten')) return T.zu(); e.stopImmediatePropagation(); if (art === 'keydown') e.preventDefault(); T.zu(); }, true); // der erste Klick bringt nur zurück. Den Knopf Hilfe wertet main.js aus
  return T;
}
