// Was von hier aus nicht zu sehen ist, wird auch nicht gezeichnet. Drei Stufen, alle rechnen vorsichtig (im Zweifel sichtbar):
//   Räume: Gewölbe, Turm, Gruft und Höhle sind geschlossen. Hinaus und hinein sieht man nur durch die Pyramide, die eine offene Tür oder ein Gitter aufspannt.
//     Fenster muss niemand anmelden: beim Aufbau werden die Mauerdreiecke auf die Wandfläche gerastert, was offen bleibt, gilt als Durchblick.
//   Mauern: verdeckt eine einzelne Mauer, Decke oder ein ganzer Bau alle acht Ecken eines Dings, fällt es weg.
//   Standbilder: die unbewegten Teile eines ruhenden Apparats (oder Wegweisers) werden je Material zu einem Netz verschmolzen. Rührt sich ein Teil, sind sofort wieder die echten da.
// Ausgeblendet wird nur, während three.js die Zeichenliste sammelt (onBeforeRender bis zum letzten Kind der Szene). Schattenkarte, Strahlen und Spiellogik sehen immer die vollständige Welt.
import * as THREE from 'three';
import { verkleinere, leereFlaechen } from './speicher.js';
import { spaeter } from './knapp.js';

const B = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
// innen: lichter Raum; tor: Öffnung (tuer = Kennung in E.doors oder fester Quader); block: von außen undurchsichtiger Kern
const RAEUME = [
  { id: 'gewoelbe', innen: [B(-45.5, -1, -25.5, -14.5, 4.6, -12.5)], tore: [{ tuer: 'chain371' }], block: B(-45.6, 0, -25.6, -14.4, 5, -12.4) },
  { id: 'turm', rund: [0, -42.5, 9.4, -1, 14.2], tore: [{ tuer: 'wood123' }], block: B(-6.9, 0, -49.4, 6.9, 14, -35.6) },
  { id: 'gruft', innen: [B(29.5, -1, -3.5, 36, 5, 3.5), B(31.5, -7.4, -1.2, 42.3, 0.2, 1.2), B(42, -7.4, -10, 102, -1, 10)], tore: [{ tuer: 'ivy' }], block: B(29.4, 0, -3.6, 35.6, 4.6, 3.6) },
  { id: 'hoehle', /* decke: Suchband und Höhe des Deckenlochs */ innen: [B(-112, -4, 22, -80, 7.6, 64), B(-80, -4, 35.2, -56.5, 7.2, 44.8)], decke: [3, 12.5, 11], kreis: [-96, 43, 23], /* die Ecken des Quaders liegen draußen */ tore: [{ fest: true, b: B(-56.8, -2, 35, -55.4, 7.6, 45) }, { fest: true, b: B(-105, -5, 63.4, -87, 8, 64.6) }] },
];
// Räume aus ANBAU.sicht (world.js) in Zahlenform dazunehmen, gleiche Kennung ersetzt. Vor dem Bau der Burg rufen
export function raeumeErgaenzen(L) {
  for (const r of L) { const n = { ...r, innen: (r.innen || []).map(q => B(...q)), tore: (r.tore || []).map(t => (Array.isArray(t.b) ? { ...t, fest: true, b: B(...t.b) } : { ...t })), block: r.block ? B(...r.block) : null }, i = RAEUME.findIndex(q => q.id === r.id); if (i < 0) RAEUME.unshift(n); else RAEUME[i] = n; }
}
const V = () => new THREE.Vector3(), durchsichtig = d => d.open || d.kind === 'iron' || d.kind === 'gate';
// Lage eines Quaders: '' = im Freien, i… = ganz im Raum, h… = Hülle (Wand, Decke, Tür), von beiden Seiten zu sehen. Grenzt etwas an mehrere Räume, gehört es zur Hülle aller: 'hgang+werkstatt'
export function lage(b) {
  const L = RAEUME.map(r => lageIn(r, b)).filter(Boolean); return L.length < 2 ? L[0] || '' : 'h' + L.map(l => l.slice(1)).join('+');
}
function lageIn(r, b) {
  if (r.rund) { const [cx, cz, R, y0, y1] = r.rund; const nx = Math.max(b.min.x - cx, 0, cx - b.max.x), nz = Math.max(b.min.z - cz, 0, cz - b.max.z), fx = Math.max(cx - b.min.x, b.max.x - cx), fz = Math.max(cz - b.min.z, b.max.z - cz);
    if (Math.hypot(fx, fz) < R + 0.35 && b.max.y < y1 && b.min.y > y0) return 'i' + r.id; return Math.hypot(nx, nz) < R + 1.2 && b.max.y > y0 ? 'h' + r.id : ''; }
  for (const q of r.innen) if (b.min.x > q.min.x - 0.35 && b.max.x < q.max.x + 0.35 && b.min.z > q.min.z - 0.35 && b.max.z < q.max.z + 0.35 && b.min.y > q.min.y - 0.5 && b.max.y < q.max.y + 0.1) return 'i' + r.id;
  for (const q of r.innen) if (b.min.x < q.max.x + 1.1 && b.max.x > q.min.x - 1.1 && b.min.z < q.max.z + 1.1 && b.max.z > q.min.z - 1.1 && b.min.y < q.max.y + 0.06 && b.max.y > q.min.y - 0.06) return 'h' + r.id;
  return '';
}
const drin = (r, p) => { if (r.rund) { const [cx, cz, R, y0] = r.rund; return Math.hypot(p.x - cx, p.z - cz) < R + 0.4 && p.y > y0 && p.y < r.rund[4]; } return r.innen.some((q, i) => q.containsPoint(p) && !(r.kreis && !i && Math.hypot(p.x - r.kreis[0], p.z - r.kreis[1]) > r.kreis[2])); };

export function createSicht(E, scene) {
  const S = { an: true, bereit: false, einheiten: [], aussen: [], haken: [], stat: {}, eye: V(), frustum: new THREE.Frustum() };
  const pm = new THREE.Matrix4(), weg = [], eye = S.eye, fr = S.frustum, decker = [], wahl = [], tmp = new THREE.Box3(), hv = V(); let raum = null, nach = false;

  // ------------------------------------------------------------ Aufbau, einmal nach dem Verschmelzen der Burg
  function einheit(o) {
    let ok = false, frei = false, nm = 0; const mech = !!o.userData.mechRoot; o.traverse(m => { if (m.isMesh && m.material.visible !== false) nm++; if (m.isMesh && !(m.material.visible === false && !m.children.length)) ok = true; if (!mech && (m.frustumCulled === false || m.isInstancedMesh || m.isPoints || m.isSprite || m.isLight)) frei = true; });
    if (!ok || frei) return; const b = new THREE.Box3().setFromObject(o); if (b.isEmpty() || !isFinite(b.min.x + b.max.x)) return; const l = o.userData.lage ?? lage(b);
    const pad = mech ? 0.35 : o.name === 'gebacken' ? 0.02 : o.isGroup ? 0.25 : 0.08; S.einheiten.push({ o, b: b.expandByScalar(pad), pad, l, rs: l ? l.slice(1).split('+').map(id => RAEUME.find(r => r.id === id)) : [], innen: l[0] === 'i', p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.x, d: null, mech, bild: mech || nm > 3 ? standbild(o) : null });
  }
  S.bau = () => {
    scene.updateMatrixWorld(true); const besonders = new Set(['himmel', 'meer', 'natur', 'Gelände']);
    for (const o of scene.children) { if (o.isCamera || o.isLight || o.isInstancedMesh || o.isPoints || o.isSprite || o.userData.dyn) continue; if (besonders.has(o.name)) { if (o.name === 'Gelände') bodenBau(o); else S.aussen.push(o); continue; } einheit(o); }
    for (const w of E.wallBoxes) { const p = w.geometry.parameters, c = w.position; if (p.width * p.height < 3 && p.depth * p.height < 3) continue; const e = 0.05, q = B(c.x - p.width / 2 + e, c.y - p.height / 2, c.z - p.depth / 2 + e, c.x + p.width / 2 - e, c.y + p.height / 2 - e, c.z + p.depth / 2 - e); decker.push({ b: q, r: null, col: w.userData.col }); }
    for (const c of E.ceils) decker.push({ b: B(c.x0, c.y + 0.1, c.z0, c.x1, c.y + 0.4, c.z1), r: null }); for (const r of RAEUME) if (r.block) decker.push({ b: r.block, r });
    const t0 = performance.now(); for (const r of RAEUME) { if (r.id === 'gruft' || (!r.rund && r.innen[0].min.y < -1.5 && !r.decke)) continue; /* Kammern unter der Erde haben keine Fenster */ r.tore = r.tore.filter(t => t.tuer || t.fest).concat(fensterSuche(r)); } S.suchzeit = performance.now() - t0;
    for (const d of decker) { d.c = d.b.getCenter(V()); d.g = d.b.getSize(V()); }
    // Schlussstein: letztes Kind der Szene. three.js ruft update() auf, wenn alles davor eingesammelt ist
    const stein = new THREE.Object3D(); stein.isLOD = true; stein.autoUpdate = true; stein.update = zurueck; stein.name = 'schlussstein'; stein.raycast = () => {}; scene.add(stein); S.bereit = true;
  };

  // ------------------------------------------------------------ Fenster finden: je Wand ein Raster von 10 cm, bedeckt von allen undurchsichtigen Dreiecken in Mauerstärke
  function fensterSuche(r) {
    const Z = r.decke ? 0.2 : 0.1, waende = []; if (r.decke) { const q = r.innen[0]; waende.push({ decke: true, u0: q.min.x, u1: q.max.x, y0: q.min.z, y1: q.max.z, w0: r.decke[0], w1: r.decke[1] }); }
    else if (r.rund) { const [cx, cz, R, , y1] = r.rund, um = 2 * Math.PI * R; waende.push({ u0: 0, u1: um, y0: 0.2, y1: y1 - 0.3, w0: R - 0.25, w1: R + 1.4, um, uw: (x, z) => { let a = Math.atan2(x - cx, z - cz); if (a < 0) a += 2 * Math.PI; return [a * R, Math.hypot(x - cx, z - cz)]; }, welt: u => [cx + Math.sin(u / R) * (R + 0.45), cz + Math.cos(u / R) * (R + 0.45)] }); }
    else { const q = r.innen[0], y0 = Math.max(0.2, q.min.y), y1 = q.max.y - 0.2; for (const s of [-1, 1]) { const x = s < 0 ? q.min.x : q.max.x, z = s < 0 ? q.min.z : q.max.z; waende.push({ u0: q.min.z, u1: q.max.z, y0, y1, w0: -0.25, w1: 1.3, uw: (X, Z) => [Z, (X - x) * s], welt: u => [x + s * 0.5, u] }, { u0: q.min.x, u1: q.max.x, y0, y1, w0: -0.25, w1: 1.3, uw: (X, Z) => [X, (Z - z) * s], welt: u => [u, z + s * 0.5] }); } }
    const kern = new THREE.Box3(); if (r.rund) kern.set(V().set(r.rund[0] - r.rund[2] - 1.4, 0, r.rund[1] - r.rund[2] - 1.4), V().set(r.rund[0] + r.rund[2] + 1.4, r.rund[4], r.rund[1] + r.rund[2] + 1.4)); else kern.copy(r.innen[0]).expandByScalar(1.3); if (r.decke) kern.max.y = r.decke[1];
    const netze = scene.children.filter(m => m.isMesh && !m.isInstancedMesh && m.visible && !m.userData.dyn && m.name !== 'Gelände' && m.material.visible && !m.material.transparent && !m.material.alphaTest && tmp.setFromObject(m).intersectsBox(kern)), p = [V(), V(), V()], tri = new THREE.Box3();
    for (const w of waende) { w.n = Math.ceil((w.u1 - w.u0) / Z); w.k = Math.ceil((w.y1 - w.y0) / Z); w.zu = new Uint8Array(w.n * w.k); }
    for (const m of netze) { const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count; for (let t = 0; t + 2 < n; t += 3) { for (let j = 0; j < 3; j++) p[j].fromBufferAttribute(P, I ? I.getX(t + j) : t + j).applyMatrix4(m.matrixWorld); if (!tri.setFromPoints(p).intersectsBox(kern)) continue;
      for (const w of waende) { if (w.decke) { if (Math.min(p[0].y, p[1].y, p[2].y) < w.w0) continue; for (const q of p) { const z = q.z; q.z = q.y; q.y = z; } } /* Decke: z übernimmt die Rolle der Höhe */ const a = w.decke ? [p[0].x, p[0].z] : w.uw(p[0].x, p[0].z), b = w.decke ? [p[1].x, p[1].z] : w.uw(p[1].x, p[1].z), c = w.decke ? [p[2].x, p[2].z] : w.uw(p[2].x, p[2].z); if (Math.min(a[1], b[1], c[1]) < w.w0 || Math.max(a[1], b[1], c[1]) > w.w1) continue; if (w.um) { for (const q of [b, c]) { if (q[0] - a[0] > w.um / 2) q[0] -= w.um; if (a[0] - q[0] > w.um / 2) q[0] += w.um; } }
        const D = (b[0] - a[0]) * (p[2].y - p[0].y) - (c[0] - a[0]) * (p[1].y - p[0].y); if (Math.abs(D) < 1e-6) continue; const i0 = Math.floor((Math.min(a[0], b[0], c[0]) - w.u0) / Z), i1 = Math.ceil((Math.max(a[0], b[0], c[0]) - w.u0) / Z), j0 = Math.max(0, Math.floor((Math.min(p[0].y, p[1].y, p[2].y) - w.y0) / Z)), j1 = Math.min(w.k - 1, Math.ceil((Math.max(p[0].y, p[1].y, p[2].y) - w.y0) / Z));
        for (let i = i0; i <= i1; i++) { const ii = w.um ? (i + w.n) % w.n : i; if (ii < 0 || ii >= w.n) continue; const u = w.u0 + (i + 0.5) * Z - a[0]; for (let j = j0; j <= j1; j++) { const v = w.y0 + (j + 0.5) * Z - p[0].y, s1 = (u * (p[2].y - p[0].y) - v * (c[0] - a[0])) / D, s2 = (v * (b[0] - a[0]) - u * (p[1].y - p[0].y)) / D; if (s1 >= -0.01 && s2 >= -0.01 && s1 + s2 <= 1.01) w.zu[ii * w.k + j] = 1; } } } } }
    const tueren = r.tore.filter(t => t.tuer && E.doors[t.tuer]).map(t => torKiste(t).clone().expandByScalar(1)), L = [];
    for (const w of waende) { const seen = new Uint8Array(w.n * w.k), frei = (i, j) => j >= 0 && j < w.k && (w.um || (i >= 0 && i < w.n)) && !w.zu[((i + w.n) % w.n) * w.k + j];
      for (let i = 0; i < w.n; i++) for (let j = 0; j < w.k; j++) { if (seen[i * w.k + j] || !frei(i, j)) continue; const st = [[i, j]]; seen[i * w.k + j] = 1; let a0 = i, a1 = i, b0 = j, b1 = j, c = 0; while (st.length) { const [x, y] = st.pop(); c++; a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) { const X = x + dx, Y = y + dy; if (!frei(X, Y)) continue; const q = ((X + w.n) % w.n) * w.k + Y; if (!seen[q]) { seen[q] = 1; st.push([X, Y]); } } }
        if (c < 4 || (w.decke && (a0 <= 0 || b0 <= 0 || a1 >= w.n - 1 || b1 >= w.k - 1))) continue; const u0 = w.u0 + (a0 - 1) * Z, u1 = w.u0 + (a1 + 2) * Z, y0 = w.y0 + (b0 - 1) * Z, y1 = w.y0 + (b1 + 2) * Z; if (w.decke) { const h = r.decke[2], g = 0.7; L.push({ b: B(u0 - g, h - 0.2, y0 - g, u1 + g, h + 0.2, y1 + g), e: [[u0 - g, h, y0 - g], [u1 + g, h, y0 - g], [u1 + g, h, y1 + g], [u0 - g, h, y1 + g]], zellen: c }); continue; } const A = w.welt(u0), C = w.welt(u1), b = B(Math.min(A[0], C[0]) - 0.05, y0, Math.min(A[1], C[1]) - 0.05, Math.max(A[0], C[0]) + 0.05, y1, Math.max(A[1], C[1]) + 0.05);
        const mi = b.getCenter(V()); if (tueren.some(d => d.containsPoint(mi)) || (r.innen || []).slice(1).some(q => q.distanceToPoint(mi) < 0.6)) continue; L.push({ b, e: [[A[0], y0, A[1]], [C[0], y0, C[1]], [C[0], y1, C[1]], [A[0], y1, A[1]]], zellen: c }); } }
    return L;
  }

  // ------------------------------------------------------------ Standbild eines Apparats
  const TAUGT = m => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !Array.isArray(m.material) && m.material.visible && !m.material.transparent && !m.material.isShaderMaterial && !m.userData.dyn && !m.userData.live && m.layers.mask === 1 && m.frustumCulled && !m.morphTargetInfluences && m.geometry.drawRange.count === Infinity && !m.userData.noAO;
  const merk = m => Object.entries(m.geometry.attributes).map(([k, a]) => k + a.itemSize + a.array.constructor.name + a.normalized).sort().join() + m.material.uuid + m.renderOrder + m.receiveShadow;
  function standbild(root) { const hauch = []; root.traverse(m => { if (m.isMesh && m.material.transparent && !m.material.isShaderMaterial && !m.material.depthWrite) hauch.push(m); }); return { hauch, root, ruhe: 0, teile: null, netze: [], unruhig: new Map(), aeste: [], n: 0, letzte: null }; }
  function sammle(b) { const L = [], A = new Set(); const go = o => { if (!o.visible) return; if (TAUGT(o) && (b.unruhig.get(o) || 0) < 3) L.push(o); for (const c of o.children) go(c); }; go(b.root); for (const m of L) for (let p = m; p !== b.root; p = p.parent) A.add(p); return [L, [...A]]; }
  const abdruck = m => ({ m, e: m.matrixWorld.elements.slice(), g: m.geometry, mat: m.material, v: m.geometry.attributes.position.version });
  function gleich(t) { const m = t.m, a = t.e, e = m.matrixWorld.elements; if (m.geometry !== t.g || m.material !== t.mat || m.material.transparent || t.g.attributes.position.version !== t.v) return false; for (let i = 0; i < 15; i++) if (Math.abs(a[i] - e[i]) > 1e-5) return false; return true; }
  function baue(b) {
    const [L, A] = sammle(b), G = new Map(); for (const m of L) { const k = merk(m); G.has(k) ? G.get(k).push(m) : G.set(k, [m]); }
    b.teile = []; b.aeste = A; b.n = L.length; b.takt = 0; for (const l of G.values()) { if (l.length < 2) continue; const n = new THREE.Mesh(verschmelze(l), l[0].material); n.receiveShadow = l[0].receiveShadow; n.renderOrder = l[0].renderOrder; n.matrixAutoUpdate = n.matrixWorldAutoUpdate = false; n.visible = false; n.name = 'standbild'; n.raycast = () => {}; n.userData.dyn = true; b.netze.push(n); for (const m of l) b.teile.push(abdruck(m)); }
    if (b.netze.length) { b.halter = new THREE.Group(); b.halter.matrixAutoUpdate = b.halter.matrixWorldAutoUpdate = false; b.halter.name = 'standbild'; b.halter.visible = false; b.halter.userData.dyn = true; b.halter.add(...b.netze); for (const n of b.netze) n.visible = true; scene.children.unshift(b.halter); b.halter.parent = scene; }
  }
  function loese(b) { if (b.halter) { b.halter.removeFromParent(); for (const n of b.netze) n.geometry.dispose(); } b.halter = null; b.netze = []; b.teile = null; b.ruhe = 0; }
  // Liefert true, wenn das Standbild gilt (und die echten Teile verborgen werden dürfen)
  function pruefe(b, budget) {
    if (b.root.userData.aktiv) { if (b.teile) loese(b); b.ruhe = 0; return false; }
    if (b.teile) { let ok = true; for (const t of b.teile) if (!gleich(t)) { ok = false; b.unruhig.set(t.m, (b.unruhig.get(t.m) || 0) + 1); } if (ok) for (const o of b.aeste) if (!o.visible) { ok = false; break; } if (ok && ++b.takt % 90 === 0 && sammle(b)[0].length !== b.n) ok = false; /* neue Teile aufgetaucht */ if (ok) return b.netze.length > 0; loese(b); return false; }
    if (++b.ruhe < S.wart || !budget.n) return false; budget.n--; baue(b); return b.netze.length > 0;
  }
  S.wart = 40; const FERN = 38; // so weit weg sieht man durch eine Tür oder ein Fenster nichts mehr von der Einrichtung

  // Gelände: die Dreiecke liegen einmal nach x und einmal nach z sortiert vor. Gezeichnet wird der kürzere Abschnitt, der das Blickfeld deckt
  const boden = { m: null, reihen: [] }, STREIF = 6;
  function bodenBau(m) {
    const g = m.geometry; g.computeBoundingBox(); const bb = g.boundingBox, P = g.attributes.position, I = g.index.array, n = I.length / 3; boden.m = m;
    for (const ax of ['x', 'z']) { const lo = bb.min[ax], k = Math.max(1, Math.ceil((bb.max[ax] - lo) / STREIF)), nr = new Uint16Array(n), anf = new Uint32Array(k + 1), get = ax === 'x' ? i => P.getX(i) : i => P.getZ(i); for (let t = 0; t < n; t++) { const v = (get(I[t * 3]) + get(I[t * 3 + 1]) + get(I[t * 3 + 2])) / 3; anf[(nr[t] = Math.min(k - 1, Math.floor((v - lo) / STREIF))) + 1]++; }
      for (let i = 0; i < k; i++) anf[i + 1] += anf[i]; const w = anf.slice(), J = new Uint32Array(n * 3); for (let t = 0; t < n; t++) { const q = w[nr[t]]++ * 3; J[q] = I[t * 3]; J[q + 1] = I[t * 3 + 1]; J[q + 2] = I[t * 3 + 2]; }
      const kisten = []; for (let i = 0; i < k; i++) { const b = new THREE.Box3(bb.min.clone(), bb.max.clone()); b.min[ax] = lo + i * STREIF - 1; b.max[ax] = lo + (i + 1) * STREIF + 1; kisten.push(b); } boden.reihen.push({ ax, lo, k, anf, kisten, ix: new THREE.BufferAttribute(J, 1) }); }
  }
  function bodenZeigen() {
    const m = boden.m; if (!m || !m.visible) return; const frei = !raum || raum.id === 'hoehle', schwellen = []; if (!frei) for (const t of raum.tore) { const b = t.b || (E.doors[t.tuer] && torKiste(t)); if (b && (fr.intersectsBox(b) || b.distanceToPoint(eye) < 1)) schwellen.push(b); } // auch unter einer geschlossenen Tür schaut der Boden hervor
    if (!frei && !schwellen.length) return verbirg(m); const weit = frei || binnen.alles || binnen.length > 0; let best = null, len = 1e9, von = 0;
    for (const r of boden.reihen) { let a = r.k, e = -1; if (weit) { for (let i = 0; i < r.k; i++) if (S.sieht(r.kisten[i])) { a = Math.min(a, i); e = i; } } for (const b of schwellen) { a = Math.min(a, Math.max(0, Math.floor((b.min[r.ax] - 1 - r.lo) / STREIF))); e = Math.max(e, Math.min(r.k - 1, Math.floor((b.max[r.ax] + 1 - r.lo) / STREIF))); } if (e < a) return verbirg(m); const n = r.anf[e + 1] - r.anf[a]; if (n < len) { len = n; best = r; von = r.anf[a]; } }
    if (m.geometry.index !== best.ix) m.geometry.index = best.ix; m.geometry.setDrawRange(von * 3, len * 3);
  }

  // ------------------------------------------------------------ je Bild
  function pyramide(t, b) { // Auge → Rechteck der Öffnung (Mittelebene): vier Ebenen durch das Auge
    const dx = b.max.x - b.min.x, dz = b.max.z - b.min.z, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2; const e = t.e || (dx < dz ? [[cx, b.min.y, b.min.z], [cx, b.min.y, b.max.z], [cx, b.max.y, b.max.z], [cx, b.max.y, b.min.z]] : [[b.min.x, b.min.y, cz], [b.max.x, b.min.y, cz], [b.max.x, b.max.y, cz], [b.min.x, b.max.y, cz]]);
    const m = [cx - eye.x, (b.min.y + b.max.y) / 2 - eye.y, cz - eye.z], P = []; for (let i = 0; i < 4; i++) { const p = e[i], q = e[(i + 1) % 4], ax = p[0] - eye.x, ay = p[1] - eye.y, az = p[2] - eye.z, bx = q[0] - eye.x, by = q[1] - eye.y, bz = q[2] - eye.z; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; if (nx * m[0] + ny * m[1] + nz * m[2] < 0) { nx = -nx; ny = -ny; nz = -nz; } P.push(nx, ny, nz); } return P;
  }
  const inPyr = (P, b) => { for (let i = 0; i < 12; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x * ((x > 0 ? b.max.x : b.min.x) - eye.x) + y * ((y > 0 ? b.max.y : b.min.y) - eye.y) + z * ((z > 0 ? b.max.z : b.min.z) - eye.z) < 0) return false; } return true; };
  const torKiste = t => { const c = E.doors[t.tuer].col; return (t.b = B(c.x0, c.y0 - 0.1, c.z0, c.x1, c.y1 + 0.35, c.z1)); };
  // offene Durchblicke eines Raums; alles = das Auge steht in der Öffnung
  function blicke(r) { const L = []; for (const t of r.tore) { const d = t.tuer && E.doors[t.tuer]; if (t.tuer && d && !durchsichtig(d)) continue; if (!t.b && !d) { L.alles = true; continue; } const b = t.b || torKiste(t); if (b.distanceToPoint(eye) < 0.9) { L.alles = true; continue; } if (fr.intersectsBox(b) && !wahl.some(d => d.r !== r && deckt(d, b))) L.push(pyramide(t, b)); } return L; } // Öffnungen, die selbst hinter einer Mauer liegen, zählen nicht
  const durch = (L, b) => { if (L.alles) return true; for (const P of L) if (!b || inPyr(P, b)) return true; return false; };
  function deckt(d, b) { // alle acht Ecken hinter demselben Quader?
    const q = d.b, ox = eye.x, oy = eye.y, oz = eye.z;
    for (let i = 0; i < 8; i++) { const dx = (i & 1 ? b.max.x : b.min.x) - ox, dy = (i & 2 ? b.max.y : b.min.y) - oy, dz = (i & 4 ? b.max.z : b.min.z) - oz; let t0 = 0, t1 = 1, a, c;
      if (dx > 1e-6 || dx < -1e-6) { a = (q.min.x - ox) / dx; c = (q.max.x - ox) / dx; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; } else if (ox < q.min.x || ox > q.max.x) return false; if (t0 > t1) return false;
      if (dy > 1e-6 || dy < -1e-6) { a = (q.min.y - oy) / dy; c = (q.max.y - oy) / dy; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; } else if (oy < q.min.y || oy > q.max.y) return false; if (t0 > t1) return false;
      if (dz > 1e-6 || dz < -1e-6) { a = (q.min.z - oz) / dz; c = (q.max.z - oz) / dz; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; } else if (oz < q.min.z || oz > q.max.z) return false; if (t0 > t1) return false; }
    return true;
  }
  let binnen = null; const vonAussen = new Map();
  // Sieht man den Quader b (im Freien) von hier? Für Bäume und Kleinkram der Natur
  S.sieht = b => fr.intersectsBox(b) && (!binnen || durch(binnen, b));
  S.draussen = () => !binnen || binnen.alles || binnen.length > 0;
  const verbirg = o => { if (o.visible) { o.visible = false; weg.push(o); } };
  function vorher(renderer, sc, camera) {
    if (weg.length) zurueck(); for (const h of S.haken) h.vor && !S.an && h.vor(null); if (!S.an || !S.bereit) return; eye.setFromMatrixPosition(camera.matrixWorld); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    raum = RAEUME.find(r => drin(r, eye)) || null;
    // die zwölf Mauern, die von hier den größten Teil des Blickfelds füllen
    wahl.length = 0; for (const d of decker) { if (d.col && !d.col.on) continue; if ((d.r && d.r === raum) || d.b.distanceToPoint(eye) < 0.25) continue; /* zu dicht: die Nahebene schneidet die Mauer auf */ d.b.clampPoint(eye, hv); const l = Math.max(0.3, hv.distanceTo(eye)); if (l < 0.02 || !fr.intersectsBox(d.b)) continue; const g = d.g, dx = Math.abs(d.c.x - eye.x), dz = Math.abs(d.c.z - eye.z), dy = Math.abs(d.c.y - eye.y), n = Math.hypot(dx, dy, dz) || 1; d.w = (g.y * g.z * dx + g.x * g.z * dy + g.x * g.y * dz) / n / (l * l + 4); wahl.push(d); } wahl.sort((a, b) => b.w - a.w); if (wahl.length > 14) wahl.length = 14;
    binnen = raum ? blicke(raum) : null; vonAussen.clear(); for (const r of RAEUME) if (r !== raum) vonAussen.set(r, blicke(r));
    const regt = E.anims.length > 0 || nach; nach = E.anims.length > 0; let n = 0, zu = 0; const budget = { n: 1 };
    for (const u of S.einheiten) { const o = u.o, ur = u.rs.includes(raum) ? raum : u.rs[0]; if (!o.visible) { if (u.bild && u.bild.halter) u.bild.halter.visible = false; continue; } const p = o.position, q = o.quaternion;
      if (p.x !== u.p.x || p.y !== u.p.y || p.z !== u.p.z || q.x !== u.q.x || q.y !== u.q.y || q.w !== u.q.w || o.scale.x !== u.s) { if (!o.matrixWorldAutoUpdate) o.updateMatrixWorld(true); u.p.copy(p); u.q.copy(q); u.s = o.scale.x; u.b.setFromObject(o).expandByScalar(u.pad); }
      else if (o.isGroup && (regt || u.war) && !o.userData.aktiv) { if (!o.matrixWorldAutoUpdate) o.updateMatrixWorld(true); u.b.setFromObject(o).expandByScalar(u.pad); } u.war = o.userData.aktiv; // etwas bewegt sich: Quader nachmessen
      let da = o.userData.aktiv || fr.intersectsBox(u.b); if (da && !o.userData.aktiv && ur && ur !== raum && (u.innen || o.name !== 'gebacken') && u.b.distanceToPoint(eye) > FERN) da = false; if (da && !o.userData.aktiv) {
        if (ur && ur === raum) da = true; else if (u.innen) { da = (!binnen || durch(binnen, u.b)) && durch(vonAussen.get(ur), u.b); } else if (binnen) da = durch(binnen, u.b);
        if (da) { const offen = ur && ur !== raum && (u.innen || u.rs.some(r => vonAussen.get(r).alles || vonAussen.get(r).length)); if (u.d && wahl.includes(u.d) && !(offen && u.rs.includes(u.d.r)) && deckt(u.d, u.b)) da = false; else { u.d = null; for (const d of wahl) if (!(offen && u.rs.includes(d.r)) && deckt(d, u.b)) { u.d = d; da = false; break; } } if (!da) zu++; } }
      if (da) { n++; if (!o.matrixWorldAutoUpdate) { o.matrixWorldAutoUpdate = true; o.updateMatrixWorld(true); }
        if (u.bild) for (const m of u.bild.hauch) if (m.material.opacity < 0.002 && m.material.transparent) verbirg(m); // erloschene Schimmer kosten sonst je einen Aufruf
        if (u.bild && S.bilder) { if (pruefe(u.bild, budget)) { for (const t of u.bild.teile) verbirg(t.m); u.bild.halter.visible = true; } else if (u.bild.halter) u.bild.halter.visible = false; } }
      else { verbirg(o); o.matrixWorldAutoUpdate = false; if (u.bild && u.bild.halter) u.bild.halter.visible = false; } }
    const da = S.draussen(); if (!da) for (const o of S.aussen) verbirg(o); bodenZeigen();
    for (const h of S.haken) h.vor && h.vor(S, da); S.stat = { raum: raum ? raum.id : '', sichtbar: n, verdeckt: zu, von: S.einheiten.length };
  }
  function zurueck() { for (const o of weg) o.visible = true; weg.length = 0; for (const h of S.haken) h.nach && h.nach(); }
  S.bilder = true; S.raeume = () => RAEUME; S.drin = p => (RAEUME.find(r => drin(r, p)) || { id: '' }).id; scene.userData.sicht = S;

  // ------------------------------------------------------------ Vorwärmen: alles einmal auf die Grafikkarte bringen, solange der Ladebildschirm steht
  function* schritte(renderer, zeichne) {
    const T = new Set(), merke = v => { if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0) T.add(v); else if (Array.isArray(v)) v.forEach(merke); }; merke(scene.environment);
    const alleTexturen = o => { if (o.userData.nie) return; for (const c of o.children) alleTexturen(c); for (const m of [].concat(o.material || [])) { for (const k in m) merke(m[k]); if (m.uniforms) for (const k in m.uniforms) merke(m.uniforms[k].value); } }; alleTexturen(scene); for (const t of T) { verkleinere(t); if (!spaeter(t)) renderer.initTexture(t); yield 0.3; }
    for (const u of S.einheiten) { const b = u.bild; if (!b || b.teile || b.root.userData.aktiv) continue; const v = b.root.visible; b.root.visible = true; b.root.updateMatrixWorld(true); baue(b); b.root.visible = v; yield 0.5; }
    const alle = scene.children.filter(o => !o.isLight && !o.isCamera && !o.isLOD), haufen = [[]]; let n = 0; for (const o of alle) { let k = 0; o.traverse(m => { if (m.isMesh || m.isPoints || m.isSprite) k++; }); if (!k) continue; if (n + k > 60 && n) { haufen.push([]); n = 0; } haufen[haufen.length - 1].push(o); n += k; }
    const an = S.an, sm = renderer.shadowMap, sn = sm.needsUpdate; S.an = false; S.warm = 'laeuft';
    for (const [i, h] of haufen.entries()) { const zur = [], da = new Set(h); sm.needsUpdate = false; for (const o of alle) if (!da.has(o) && o.visible) { zur.push([o, 'visible', true]); o.visible = false; }
      for (const o of h) o.traverse(m => { if (m.isLight || m.userData.nie) return; if (!m.visible) { zur.push([m, 'visible', false]); m.visible = true; } if (m.frustumCulled) { zur.push([m, 'frustumCulled', true]); m.frustumCulled = false; } if (m.isInstancedMesh && !m.count) { zur.push([m, 'count', 0]); m.count = 1; } });
      try { zeichne(); } finally { for (const t of T) if (spaeter(t)) t.dispose(); /* kommt in der Nähe wieder */ for (let k = zur.length - 1; k >= 0; k--) zur[k][0][zur[k][1]] = zur[k][2]; } yield 0.5 + 0.5 * (i + 1) / haufen.length; }
    S.an = an; sm.needsUpdate = sn;
  }
  S.sofort = (renderer, zeichne) => { if (S.warm || !S.bereit) return; S.warm = 'laeuft'; for (const _ of schritte(renderer, zeichne)); S.warm = true; };
  // In Häppchen mit Fortschritt (0…1): erst alle Shader übersetzen lassen, dann Texturen und Netze hochladen
  S.vorwaermen = async (renderer, camera, zeichne, fortschritt = () => {}) => {
    if (!E._dressed) E.dress(); scene.updateMatrixWorld(true); if (S.warm) return; S.warm = 'laeuft'; const luft = () => new Promise(r => setTimeout(r, 0));
    await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 8000))]); fortschritt(0.25); await luft();
    let t = performance.now(); for (const k of schritte(renderer, zeichne)) if (performance.now() - t > 14) { fortschritt(0.25 + 0.75 * k); await luft(); t = performance.now(); } S.warm = true; leereFlaechen(); fortschritt(1);
  };
  scene.onBeforeRender = vorher; scene.onAfterRender = () => { if (boden.m) boden.m.geometry.setDrawRange(0, Infinity); }; return S;
}

// Netze gleicher Bauart und gleichen Materials in Weltkoordinaten zusammenfügen
function verschmelze(list) {
  let nv = 0, ni = 0; for (const m of list) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const g = new THREE.BufferGeometry(), A = list[0].geometry.attributes, ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), n3 = new THREE.Matrix3(), v = V();
  for (const k in A) { const a0 = A[k], s = a0.itemSize, dst = new a0.array.constructor(nv * s), out = new THREE.BufferAttribute(dst, s, a0.normalized); let o = 0;
    for (const m of list) { const a = m.geometry.attributes[k], c = a.count; if (a.isInterleavedBufferAttribute) for (let i = 0; i < c; i++) for (let j = 0; j < s; j++) dst[(o + i) * s + j] = a.data.array[i * a.data.stride + a.offset + j]; else dst.set(a.array.subarray(0, c * s), o * s);
      if (k === 'position') for (let i = o; i < o + c; i++) { v.fromBufferAttribute(out, i).applyMatrix4(m.matrixWorld); out.setXYZ(i, v.x, v.y, v.z); }
      else if (k === 'normal') { n3.getNormalMatrix(m.matrixWorld); for (let i = o; i < o + c; i++) { v.fromBufferAttribute(out, i).applyMatrix3(n3).normalize(); out.setXYZ(i, v.x, v.y, v.z); } }
      else if (k === 'tangent') for (let i = o; i < o + c; i++) { v.fromBufferAttribute(out, i).transformDirection(m.matrixWorld); out.setXYZ(i, v.x, v.y, v.z); }
      o += c; } g.setAttribute(k, out); }
  let o = 0, q = 0; for (const m of list) { const I = m.geometry.index, c = m.geometry.attributes.position.count, n = I ? I.count : c, neg = m.matrixWorld.determinant() < 0; for (let i = 0; i + 2 < n; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; ix[q++] = o + a; ix[q++] = o + (neg ? d : b); ix[q++] = o + (neg ? b : d); } o += c; }
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}
