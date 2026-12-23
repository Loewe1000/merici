// Fester Pool von Punktlichtern: beleuchtet immer die nächsten sichtbaren Feuer (konstante Shader-Kosten).
// Ein Feuer behält sein Licht, bis es ganz ausgeblendet ist. Erst dann übernimmt ein anderes. So springt beim Umsortieren nichts.
import * as THREE from 'three';
import { TOWER } from '../world.js';

export const visibleChain = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
// ruhiges, für jedes Feuer eigenes Flackern um 1 (keine schnellen Sprünge)
export const flicker = (t, p) => 1 + 0.05 * Math.sin(t * 3.1 + p * 7.3) + 0.035 * Math.sin(t * 5.7 + p * 13.1) + 0.025 * Math.sin(t * 9.4 + p * 3.7) * Math.sin(t * 1.3 + p);
export function createLightPool(scene, E, Q) {
  const POOL = Q.pool, pool = []; for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.4); l.userData = { spec: null, w: 0 }; scene.add(l); pool.push(l); }
  E.lightPool = pool; // fx.js beleuchtet damit Staub und Rauch
  // Wände, die Licht abschirmen (große, hohe Kollisionsquader); offene Türen lassen Licht durch
  const occluders = E.colliders.filter(c => !c.circle && !c.ring && c.y1 - c.y0 >= 2.2 && Math.max(c.x1 - c.x0, c.z1 - c.z0) >= 1.5);
  function blocked(a, b) {
    // runder Turm: Mauer und Zwischendecke
    const da = Math.hypot(a.x - TOWER.x, a.z - TOWER.z), db = Math.hypot(b.x - TOWER.x, b.z - TOWER.z);
    if ((da < TOWER.ri) !== (db < TOWER.ri) && !(Math.max(a.y, b.y) < 3.4 && Math.abs(a.x) < 2 && Math.abs(b.x) < 6 && Math.max(a.z, b.z) > TOWER.z + 7)) return true;
    if (da < TOWER.ri && db < TOWER.ri) { if ((a.y < TOWER.y) !== (b.y < TOWER.y)) return true; if (a.y > TOWER.y && (a.x < 0) !== (b.x < 0) && Math.min(da, db) > 4.6) return true; }
    if ((a.y < -0.4) !== (b.y < -0.4) && Math.abs(a.y - b.y) > 3.5) return true; // Erdreich zwischen oben und unten
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    for (const c of occluders) {
      if (!c.on) continue; let t0 = 0.02, t1 = 0.98;
      for (let k = 0; k < 3; k++) { const o = k === 0 ? a.x : k === 1 ? a.y : a.z, d = k === 0 ? dx : k === 1 ? dy : dz, lo = k === 0 ? c.x0 : k === 1 ? c.y0 : c.z0, hi = k === 0 ? c.x1 : k === 1 ? c.y1 : c.z1;
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = 2; break; } continue; }
        let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; } t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) break;
      }
      if (t0 <= t1) return true;
    }
    return false;
  }
  let losI = 0, time = 0, seed = 0; const want = [];
  const lit = (s, p) => s.intensity > 0 && (!s.owner || visibleChain(s.owner)) && (!s.wo || s.wo(p)); // wo(p): brennt nur, wenn die Spielfigur an passender Stelle steht
  return { blocked, pool,
    update(cp, dt) {
      const specs = E.lightSpecs; time += Math.min(dt, 0.1);
      for (let k = 0; k < 16 && specs.length; k++) { const s = specs[losI++ % specs.length]; s._vt = s.position.distanceToSquared(cp) < 1600 && (s.offen?.(cp) || !blocked(cp, s.position)); } // offen(p): dort zählt das Licht auch, wenn man die Flamme selbst nicht sieht
      // Rangliste: Abstand zum Rand des Lichtscheins, wer schon leuchtet, hat einen Vorsprung, ebenso ein Licht mit vor (Meter)
      want.length = 0; for (const s of specs) { if (s._p === undefined) s._p = (seed += 1.618) % 10; if (s._on === undefined) s._on = false; if (!s._vt || !lit(s, cp)) continue; s._d = s.position.distanceTo(cp) - s.distance * 0.3 - (s._slot ? 1.5 : 0) - (s.vor || 0); want.push(s); }
      want.sort((a, b) => a._d - b._d); want.length = Math.min(want.length, POOL);
      const k = 1 - Math.exp(-dt * 5);
      for (const l of pool) { const u = l.userData, stay = u.spec && want.includes(u.spec);
        u.w += ((stay ? 1 : 0) - u.w) * k; if (!stay && u.w < 0.015) { if (u.spec) u.spec._slot = null; u.spec = null; u.w = 0; } }
      for (const s of want) if (!s._slot) { const l = pool.find(x => !x.userData.spec); if (!l) break; l.userData.spec = s; s._slot = l; l.userData.w = k; }
      for (const l of pool) { const { spec: s, w } = l.userData; if (!s) { l.intensity = 0; continue; }
        l.position.copy(s.position); l.color.copy(s.color); l.distance = s.distance; l.decay = s.decay; l.intensity = Math.max(s.intensity, 0) * w * w * (3 - 2 * w) * (s.steady ? 1 : flicker(time, s._p)); }
    },
    // Abstand zum nächsten brennenden Feuer (lädt das Geisterlicht)
    nearestFire(p) { let d = 1e9; for (const s of E.lightSpecs) if (lit(s, p)) d = Math.min(d, s.position.distanceTo(p)); return d; } };
}
