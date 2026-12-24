// Spielfigur: Laufen mit fester Geschwindigkeit, Kollision, Kopfwippen, Schritte
//
// Für die Raumrätsel (src/raum/griff.js, tragen.js):
//   P.fuehre(x, z, tempo)  die Figur geht von selbst dorthin und bleibt stehen, die Lauftasten wirken nicht, der Blick bleibt frei. Jedes Bild neu aufrufbar (Mitlaufen am Rad).
//                          Hindernisse halten sie auf wie sonst auch: P.fuehrung.haengt zählt die Sekunden, in denen sie nicht vorankommt.
//   P.lass()               Führung beenden · P.fuehrung  null oder { x, z, v, haengt }
//   P.erreichbar(x, z)     true, wenn die Figur von ihrem Platz aus dorthin gehen kann, ohne um ein Hindernis herumzumüssen (Probe in kleinen Schritten, sie selbst bleibt stehen)
//   Körper mit c.mobil = true (Lore, Regal) werden immer geprüft, auch wenn sie von weit her kommen.
//   P.traeg                Tempo-Faktor (1 = normal), wenn die Figur etwas Schweres trägt
//   P.zugY                 kleine Höhenänderung der Augen (Meter), z. B. im Takt der Kurbel
//   P.rette()              zurück zum letzten sicheren Platz · P.onRettung?()  wird dann gerufen
// Gelände, das steiler als 1,5 ansteigt (gut 56°), ist eine Wand: man kommt nur springend hinauf. Wer länger als 0,45 s keinen Boden unter sich hat, steht wieder am letzten sicheren Platz.
import * as THREE from 'three';
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches; // dann wippt und ruckt der Blick nicht

export function createPlayer({ E, camera, spawn, audio }) {
  const P = { x: spawn.x, z: spawn.z, y: 0, r: 0.35, vx: 0, vz: 0, vy: 0, ground: true, bob: 0, speed: 0, eye: 1.6, kick: 0, steps: 0, land: 0, stepUp: 0, fuehrung: null, traeg: 1, zugY: 0, leer: 0 };
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let near = [], nearX = 1e9, nearZ = 1e9;
  const nearColliders = () => { if (Math.abs(P.x - nearX) + Math.abs(P.z - nearZ) < 2) return near; nearX = P.x; nearZ = P.z; const R = 6, px = P.x, pz = P.z;
    near = E.colliders.filter(c => c.ring || c.mobil ? true : c.circle ? Math.abs(c.cx - px) < R + c.r && Math.abs(c.cz - pz) < R + c.r : c.x0 < px + R && c.x1 > px - R && c.z0 < pz + R && c.z1 > pz - R); return near; };
  const height = () => 1.8;
  // Boden unter der Figur: Gelände, begehbare Flächen und die Oberseiten von Kisten, Tischen, Mauern (nach einem Sprung begehbar)
  function floorY() {
    let f = E.floorAt(P.x, P.z, P.y); const lim = P.y + 0.36, r = 0.2;
    for (const c of nearColliders()) { if (!c.on || c.ring || c.y1 > lim || c.y1 <= f || c.noTop) continue; const inside = c.circle ? Math.hypot(P.x - c.cx, P.z - c.cz) < c.r + r * 0.4 : P.x > c.x0 - r && P.x < c.x1 + r && P.z > c.z0 - r && P.z < c.z1 + r; if (inside) f = c.y1; }
    return f;
  }
  P.settle = (dt, snap = false) => {
    const f = floorY(); if (f === -Infinity) { P.vy = 0; return; }
    if (snap) { P.y = f; P.vy = 0; P.ground = true; return; }
    if (P.vy > 0) { P.y += P.vy * dt; P.vy -= 15 * dt; P.ground = false; return; }
    if (f >= P.y - 0.02) { if (!P.ground && P.vy < -3.5) { P.land = Math.min(1, -P.vy / 9); audio.play('land', { vol: P.land }); } P.y += (f - P.y) * Math.min(1, dt * 18); P.vy = 0; P.ground = true; }
    else if (P.ground && P.y - f < 0.45) { P.y = Math.max(f, P.y - dt * 9); } // Stufen und Hänge hinab ohne Fall
    else { P.vy -= 15 * dt; P.ground = false; P.y = Math.max(f, P.y + P.vy * dt); }
  };
  P.resolve = () => {
    const y0 = P.y + 0.3, y1 = P.y + height(), r = P.r;
    for (const c of nearColliders()) {
      if (!c.on || c.y1 <= y0 || c.y0 >= y1) continue;
      if (c.ring) { const dx = P.x - c.cx, dz = P.z - c.cz, d = Math.hypot(dx, dz); if (d > c.rIn - r && d < c.rOut + r) { const an = Math.atan2(dx, dz);
          if (c.gaps.some(g => Math.abs(((an - g.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < g.half && (g.y1 === undefined || P.y < g.y1))) continue;
          const tg = d < (c.rIn + c.rOut) / 2 ? c.rIn - r : c.rOut + r; if (d > 1e-6) { P.x = c.cx + (dx / d) * tg; P.z = c.cz + (dz / d) * tg; } } continue; }
      if (c.circle) { const dx = P.x - c.cx, dz = P.z - c.cz, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { if (d > 1e-6) { P.x = c.cx + (dx / d) * m; P.z = c.cz + (dz / d) * m; } else P.x += m; } continue; }
      const cx = Math.max(c.x0, Math.min(P.x, c.x1)), cz = Math.max(c.z0, Math.min(P.z, c.z1)), dx = P.x - cx, dz = P.z - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
      if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; P.x += dx * k; P.z += dz * k; }
      else { const o = [P.x - c.x0, c.x1 - P.x, P.z - c.z0, c.z1 - P.z], m = Math.min(...o), i = o.indexOf(m); if (i === 0) P.x = c.x0 - r; else if (i === 1) P.x = c.x1 + r; else if (i === 2) P.z = c.z0 - r; else P.z = c.z1 + r; }
    }
  };
  // Rückstoß (Lauscher)
  P.push = (dx, dz, v = 7) => { const l = Math.hypot(dx, dz) || 1; P.vx = dx / l * v; P.vz = dz / l * v; P.stun = 0.35; };
  P.moveKeys = keys => { let mx = 0, mz = 0; camera.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 1e-6) return [0, 0]; fwd.normalize(); right.crossVectors(fwd, UP);
    if (keys.KeyW || keys.ArrowUp) { mx += fwd.x; mz += fwd.z; } if (keys.KeyS || keys.ArrowDown) { mx -= fwd.x; mz -= fwd.z; } if (keys.KeyD || keys.ArrowRight) { mx += right.x; mz += right.z; } if (keys.KeyA || keys.ArrowLeft) { mx -= right.x; mz -= right.z; }
    if (keys.lauf) { mx += fwd.x * keys.lauf.y + right.x * keys.lauf.x; mz += fwd.z * keys.lauf.y + right.z * keys.lauf.x; const l = Math.hypot(mx, mz); return l > 1 ? [mx / l, mz / l] : [mx, mz]; } // Laufkreuz: halb gedrückt geht halb so schnell
    const l = Math.hypot(mx, mz); return l ? [mx / l, mz / l] : [0, 0]; };
  // ---- Kein Boden: letzter sicherer Platz ----
  const spur = [{ x: spawn.x, y: spawn.y || 0, z: spawn.z }]; let spurT = 0;
  const loch = (x, z) => E.holes.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  // Zu steil? Gemessen wird das Gelände selbst (neuer Ort gegen alten Ort), nicht die Höhe der Figur: die hinkt beim Steigen nach. Flächen (Treppen, Böden) gelten immer.
  const STEIL = 1.5, gel = (x, z) => (E.terrain && !loch(x, z) ? E.terrain(x, z) : null);
  const imHang = (ox, oz) => {
    const n = gel(P.x, P.z); if (n === null) return false; const f = E.floorAt(P.x, P.z, P.y); if (f > n + 1e-3 || (f !== -Infinity && f < n - 1e-3)) return false; // hier trägt eine Fläche
    if (!P.ground) return n > P.y + 0.3 && f === -Infinity; const a = gel(ox, oz), w = Math.hypot(P.x - ox, P.z - oz); if (a === null || w < 1e-5) return f === -Infinity && a !== null; if (P.y > a + 0.7 || P.y < a - 0.7) return f === -Infinity && P.y > a - 0.1;
    const k = Math.max(1, 0.05 / w), m = gel(ox + (P.x - ox) * k, oz + (P.z - oz) * k); return ((m ?? n) - a) / (w * k) > STEIL;
  };
  P.rette = () => { const p = spur.find(s => Math.hypot(s.x - P.x, s.z - P.z) > 0.6) || spur[spur.length - 1]; P.x = p.x; P.y = p.y; P.z = p.z; P.vx = P.vz = P.vy = 0; P.leer = 0; P.stun = 0; P.resetNear(); P.settle(0, true); P.land = 0.5; audio.play('land', { vol: 0.5 }); P.onRettung && P.onRettung(); };
  function boden(dt) {
    if (floorY() === -Infinity || P.y < -60) { if ((P.leer += dt) > 0.45 || P.y < -60) P.rette(); return; }
    P.leer = 0; if (!P.ground || (spurT -= dt) > 0) return; const s = spur[0]; if (Math.hypot(s.x - P.x, s.z - P.z) > 0.8) { spurT = 0.2; spur.unshift({ x: P.x, y: P.y, z: P.z }); spur.length = Math.min(spur.length, 6); }
  }
  // ---- Führung: die Figur geht zu ihrem Platz am Gerät und läuft dort mit ----
  P.fuehre = (x, z, v = 3) => { const f = (P.fuehrung ||= {}); f.x = x; f.z = z; f.v = v; f.haengt ||= 0; }; P.lass = () => { P.fuehrung = null; };
  P.erreichbar = (x, z) => {
    const s = [P.x, P.y, P.z]; let d = Math.hypot(x - P.x, z - P.z), stau = 0, ok = d < 0.12; for (let i = 0; i < 160 && !ok; i++) { const q = Math.min(0.06, d) / d; P.x += (x - P.x) * q; P.z += (z - P.z) * q; P.resolve(); const f = floorY(); if (f === -Infinity || f < P.y - 1) break; P.y = f; const n = Math.hypot(x - P.x, z - P.z); if (n < 0.12) ok = true; stau = n > d - 0.006 ? stau + 1 : 0; if (stau > 5) break; d = n; }
    [P.x, P.y, P.z] = s; return ok;
  };
  const wippen = (ox, oz, dt) => { const real = Math.hypot(P.x - ox, P.z - oz); P.speed += (real / Math.max(dt, 1e-4) - P.speed) * Math.min(1, dt * 12);
    if (P.ground && real > 0.0005) { P.bob += real; const st = Math.floor(P.bob / 1.8); if (st !== P.steps) { P.steps = st; P.onStep && P.onStep(0.65); } }
    P.land = Math.max(0, P.land - dt * 4); P.kick = Math.max(0, P.kick - dt * 2.2); };
  P.update = (dt, keys, active) => {
    if (P.fuehrung) { const f = P.fuehrung, d = Math.hypot(f.x - P.x, f.z - P.z), ox = P.x, oz = P.z, s = Math.min(d, Math.min(f.v, d * 10) * dt), n = Math.max(1, Math.ceil(s / 0.12));
      for (let i = 0; i < n; i++) { const dx = f.x - P.x, dz = f.z - P.z, l = Math.hypot(dx, dz), q = l > 1e-4 ? Math.min(1, s / n / l) : 0; P.x += dx * q; P.z += dz * q; P.resolve(); }
      f.haengt = d > 0.3 && Math.hypot(P.x - ox, P.z - oz) < s * 0.25 ? f.haengt + dt : 0; P.vx = P.vz = 0; P.settle(dt); wippen(ox, oz, dt); return; }
    const [mx, mz] = active ? P.moveKeys(keys) : [0, 0], top = 5 * P.traeg;
    P.stun = Math.max(0, (P.stun || 0) - dt);
    const acc = P.stun ? 2.5 : P.ground ? 13 : 4, k = 1 - Math.exp(-acc * dt);
    P.vx += (mx * top - P.vx) * k; P.vz += (mz * top - P.vz) * k; if (Math.hypot(P.vx, P.vz) < 0.03) P.vx = P.vz = 0;
    const ox = P.x, oz = P.z, dist = Math.hypot(P.vx, P.vz) * dt, n = Math.max(1, Math.ceil(dist / 0.12));
    for (let i = 0; i < n; i++) {
      let hx = P.x, hz = P.z; P.x += P.vx * dt / n; P.resolve(); if (imHang(hx, hz)) { P.x = hx; P.z = hz; P.vx = 0; }
      hx = P.x; hz = P.z; P.z += P.vz * dt / n; P.resolve(); if (imHang(hx, hz)) { P.x = hx; P.z = hz; P.vz = 0; }
      P.settle(dt / n);
    }
    boden(dt); wippen(ox, oz, dt);
  };
  // Kamera auf Augenhöhe (mit Wippen und Landestoß)
  P.eyePos = (v, t) => { const a = RUHIG ? 0 : Math.min(1, P.speed / 4) * (P.ground ? 1 : 0), ph = P.bob / 1.8 * Math.PI, shake = RUHIG ? 0 : P.kick * P.kick * 0.09;
    v.set(P.x, P.y + P.eye + P.zugY + Math.abs(Math.sin(ph)) * 0.045 * a - Math.sin(P.land * Math.PI) * 0.13, P.z); if (shake) { v.x += Math.sin(t * 61) * shake; v.y += Math.sin(t * 73) * shake; } return v; };
  P.resetNear = () => { nearX = 1e9; };
  return P;
}
