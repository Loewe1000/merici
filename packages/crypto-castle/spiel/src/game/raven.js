// Kolk, der Burgrabe: begleitet die Spielfigur, fliegt bei Hinweisen voraus und wartet am Ziel.
// createRaven({ scene, E, camera, audio, say, player, Q, netz }) ->     netz: wege.flugnetz(), Wegpunkte durch die Räume
//   update(dt, t, { active, area, station }) · hintTo([x, y, z]) · rufe() krächzt und hüpft auf der Stelle, dazu ein warmer Schein, bis er wegfliegt · talk(text) · dismiss() · flyTo([x, y, z]) (Vorspann) · place([x, y, z]) sofort hinsetzen · group
// Sitzplätze entstehen aus der Kollisionswelt (Fässer, Laternen, Kisten, Pfosten); ein Strahl nach unten sucht die sichtbare Oberkante, damit er nie schwebt.
// Flugwege: draußen über die Mauern, drinnen entlang des Bodennetzes aus wege.js und der Wendeltreppe in ROUTES (geschlossene Türen sperren von selbst).
import * as THREE from 'three';
import { zoneAt, TOWER } from '../world.js';
import { PLACES } from '../mech/placement.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const turn = (a, b, r, dt) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-r * dt)); };

// Freie Sicht zwischen zwei Punkten (gegen Mauern, Türen, Möbel). pad: Mindestabstand, low: niedrige Hindernisse zählen mit
export function clear(E, a, b, pad = 0, tall = 0) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, A = dx * dx + dz * dz;
  for (const c of E.colliders) {
    if (!c.on || (tall && c.y1 - c.y0 < tall)) continue; const y0 = c.y0 - pad, y1 = c.y1 + pad;
    if (c.ring) { // runde Turmmauer: in kleinen Schritten prüfen
      const n = Math.ceil(Math.sqrt(A) / 0.25) + 1; for (let i = 0; i <= n; i++) { const k = i / n, x = a.x + dx * k - c.cx, z = a.z + dz * k - c.cz, y = a.y + dy * k, d = Math.hypot(x, z); if (y < y0 || y > y1 || d < c.rIn - pad || d > c.rOut + pad) continue; const an = Math.atan2(x, z); if (c.gaps.some(g => Math.abs(((an - g.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < g.half && (g.y1 === undefined || y < g.y1))) continue; return false; } continue; }
    if (c.circle) { const r = c.r + pad, ox = a.x - c.cx, oz = a.z - c.cz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - r * r; let t0 = 0, t1 = 1; if (A < 1e-9) { if (C > 0) continue; } else { const D = B * B - A * C; if (D < 0) continue; const q = Math.sqrt(D); t0 = Math.max(0, (-B - q) / A); t1 = Math.min(1, (-B + q) / A); if (t0 > t1) continue; } const ya = a.y + dy * t0, yb = a.y + dy * t1; if (Math.max(ya, yb) > y0 && Math.min(ya, yb) < y1) return false; continue; }
    let t0 = 0, t1 = 1, hit = true; for (const [o, d, lo, hi] of [[a.x, dx, c.x0 - pad, c.x1 + pad], [a.z, dz, c.z0 - pad, c.z1 + pad], [a.y, dy, y0, y1]]) { if (Math.abs(d) < 1e-9) { if (o <= lo || o >= hi) { hit = false; break; } continue; } let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 >= t1) { hit = false; break; } } if (hit) return false;
  }
  return true;
}

// Wegpunkte durch Innenräume; 'o' = hier beginnt der freie Himmel
const tw = (a, r, y) => [TOWER.x + Math.sin(a) * r, y, TOWER.z + Math.cos(a) * r], STAIR = []; for (let k = 0; k <= 19; k++) { const s = Math.PI * 3 * k / 19; STAIR.push(tw(0.571 + s, 2.7, 9 * k / 19 + 1.6)); }
const ROUTES = [
  [[0, 2.1, -29.8, 'o'], [0, 2.1, -33.8], tw(0.35, 6.4, 2.2), ...STAIR, tw(4.3, 2.9, 10.6), [-3.2, 10.6, -42.5]],
];
const outside = p => p.y > -0.5 && zoneAt(p.x, Math.min(p.y, 4), p.z) === 'out';

// ----------------------------------------------------------------- Gestalt
function loft(out, rings, n, col, { ox = 0, oy = 0, oz = 0 } = {}) { // Ringe [z, y, rx, ry, x?] zu einem facettierten Körper verbinden
  const P = (i, j) => { const [z, y, rx, ry, x = 0] = rings[i], a = (j / n) * Math.PI * 2 + (i % 2) * Math.PI / n; return [ox + x + Math.cos(a) * rx, oy + y + Math.sin(a) * ry, oz + z]; };
  const tri = (a, b, c) => { out.p.push(...a, ...b, ...c); const k = col((a[0] + b[0] + c[0]) / 3 - ox, (a[1] + b[1] + c[1]) / 3 - oy, (a[2] + b[2] + c[2]) / 3 - oz); for (let i = 0; i < 3; i++) out.c.push(...k); };
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j), d = P(i + 1, j + 1); if (i % 2) { tri(a, b, d); tri(a, d, c); } else { tri(a, b, c); tri(b, d, c); } }
}
const quill = (out, x, y, z, ang, L, w, col, up = 0) => { // einzelne Feder: breite Fahne mit leicht erhöhtem Kiel
  const c = Math.cos(ang), s = Math.sin(ang), at = (l, q, h) => [x + c * l - s * q, y + h, z + s * l + c * q], T = (a, b, d, k) => { out.p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) out.c.push(...k); }, k2 = col.map(v => v * 0.68);
  const r0 = at(0, 0, 0.004), r1 = at(L * 0.7, 0, 0.01 + up * 0.7), tip = at(L, 0, up); for (const [q, k] of [[w, col], [-w, k2]]) { const a = at(0, q * 0.85, 0), b = at(L * 0.68, q, up * 0.6), e = at(L * 0.9, q * 0.62, up * 0.88); T(r0, r1, b, k); T(r0, b, a, k); T(r1, e, b, k); T(r1, tip, e, k); } };
const geo = o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.computeVertexNormals(); return g; };
const mk = () => ({ p: [], c: [] });
function buildRaven() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }); mat.name = 'kolk';
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float kr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * 0.22 + vec3(0.035, 0.06, 0.12) * kr;\n#include <opaque_fragment>'); }; mat.customProgramCacheKey = () => 'kolk'; // kalter Saum, damit der schwarze Vogel vor dunklem Stein lesbar bleibt
  const root = new THREE.Group(), body = new THREE.Group(), add = (o, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo(o), mat); m.position.set(x, y, z); par.add(m); return m; }; root.add(body); body.position.y = 0.2;
  const ink = (x, y, z) => { const up = clamp(y * 6 + 0.45, 0, 1), f = 0.8 + 0.35 * Math.abs(Math.sin(z * 61 + x * 23)); return [(0.02 + 0.014 * up) * f, (0.023 + 0.026 * up) * f, (0.034 + 0.05 * up) * f]; }, horn = () => [0.055, 0.052, 0.058], wingC = [0.025, 0.035, 0.062], wingD = [0.017, 0.021, 0.036];
  // Rumpf mit Kehlfedern
  const b = mk(); loft(b, [[-0.25, 0.012, 0.012, 0.008], [-0.2, 0.004, 0.05, 0.036], [-0.1, -0.008, 0.092, 0.082], [0.01, -0.012, 0.112, 0.106], [0.1, 0, 0.102, 0.1], [0.17, 0.026, 0.078, 0.08], [0.225, 0.052, 0.056, 0.058], [0.25, 0.062, 0.02, 0.02]], 10, ink);
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.27, r = 0.066; b.p.push(Math.cos(a) * r * 0.75, 0.03 + Math.sin(a) * r, 0.2, Math.cos(a + 0.2) * r * 0.75, 0.03 + Math.sin(a + 0.2) * r, 0.205, Math.cos(a) * r * 1.02, 0.0 + Math.sin(a) * r * 1.25, 0.135 + 0.012 * (i % 2)); for (let k = 0; k < 3; k++) b.c.push(0.03, 0.04, 0.066); }
  add(b, body);
  // Schwanz: fünf Federn, gefächert über seine Gruppe
  const tail = new THREE.Group(); tail.position.set(0, 0.008, -0.19); body.add(tail); const feathers = []; for (let i = -2; i <= 2; i++) { const o = mk(); quill(o, 0, Math.abs(i) * -0.004, 0, -Math.PI / 2, 0.27 - Math.abs(i) * 0.03, 0.03, i % 2 ? wingD : wingC); feathers.push(add(o, tail)); }
  // Kopf, Schnabel, Augen
  const neck = new THREE.Group(); neck.position.set(0, 0.066, 0.205); body.add(neck); const h = mk();
  loft(h, [[-0.06, -0.012, 0.03, 0.03], [-0.032, 0, 0.056, 0.056], [0.008, 0.008, 0.064, 0.06], [0.046, 0.006, 0.054, 0.05], [0.074, 0, 0.034, 0.034], [0.086, -0.002, 0.012, 0.012]], 10, ink); loft(h, [[0.062, 0.004, 0.022, 0.024], [0.105, 0.007, 0.019, 0.02], [0.148, 0.002, 0.012, 0.013], [0.18, -0.012, 0.002, 0.003]], 6, horn);
  for (const s of [-1, 1]) quill(h, s * 0.012, 0.022, 0.066, Math.PI / 2 - s * 0.1, 0.05, 0.007, [0.05, 0.06, 0.1]); // Borsten am Schnabelansatz
  add(h, neck); const jaw = new THREE.Group(); jaw.position.set(0, -0.012, 0.062); neck.add(jaw); const j = mk(); loft(j, [[0, -0.002, 0.018, 0.009], [0.05, -0.004, 0.014, 0.008], [0.1, -0.004, 0.003, 0.003]], 6, horn); add(j, jaw);
  const iris = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.55, 0.13) }), black = new THREE.MeshBasicMaterial({ color: 0x050507 }), eyes = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.0535, 0.02, 0.034); e.rotation.y = s * 1.18; const a = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 12), iris), p = new THREE.Mesh(new THREE.CircleGeometry(0.0088, 10), black); a.position.z = 0.006; p.position.z = 0.0072; e.add(a, p); neck.add(e); eyes.push(e); }
  // Angelegte Flügel
  const folded = []; for (const s of [-1, 1]) { const o = mk(); loft(o, [[0.15, 0.03, 0.006, 0.02], [0.1, 0.02, 0.02, 0.066], [0, 0.008, 0.026, 0.08], [-0.12, -0.002, 0.021, 0.06], [-0.24, -0.012, 0.012, 0.032], [-0.35, -0.024, 0.002, 0.006]], 8, (x, y, z) => { const band = Math.floor((z + 0.4) * 21 + y * 14) % 2 ? 1 : 0.6; return [0.024 * band, 0.034 * band, 0.06 * band]; }); const m = add(o, body, s * 0.094, 0.014, 0); m.rotation.set(-0.05, s * -0.09, s * -0.12); folded.push(m); }
  // Schwingen: Arm und Hand, je Seite gespiegelt
  const wings = []; for (const s of [-1, 1]) { const arm = new THREE.Group(), hand = new THREE.Group(); arm.position.set(s * 0.07, 0.05, 0.07); body.add(arm); const o = mk(), q = mk();
    loft(o, [[0.05, 0, 0.13, 0.004, 0.14], [0.028, 0.006, 0.15, 0.016, 0.145], [-0.03, 0.004, 0.15, 0.011, 0.145], [-0.09, 0, 0.14, 0.004, 0.14]], 8, () => wingC); for (let i = 0; i < 7; i++) quill(o, 0.02 + i * 0.043, -0.002 - (i % 2) * 0.003, -0.05, -Math.PI / 2 + 0.03 * i, 0.19 + 0.012 * i, 0.03, i % 2 ? wingC : wingD);
    loft(q, [[0.05, 0, 0.09, 0.003, 0.09], [0.02, 0.004, 0.12, 0.011, 0.1], [-0.04, 0, 0.09, 0.003, 0.08]], 8, () => wingC); for (let i = 0; i < 8; i++) { const k = i / 7; quill(q, 0.03 + k * 0.15, -0.002 - (i % 2) * 0.004, -0.01 + k * 0.035, -Math.PI / 2 + 0.22 + k * 1.25, 0.24 + Math.sin(k * 2.5) * 0.12, 0.026 - k * 0.006, i % 2 ? wingC : wingD, k * 0.03); }
    const flip = g => { if (s < 0) { for (let i = 0; i < g.p.length; i += 3) g.p[i] *= -1; } return g; }; add(flip(o), arm); hand.position.set(s * 0.285, 0, 0); arm.add(hand); add(flip(q), hand); wings.push({ arm, hand, s }); }
  // Beine; links trägt er die Botenkapsel
  const legs = []; const brass = new THREE.MeshLambertMaterial({ color: 0xd9a441, emissive: 0x3a2402 }), red = new THREE.MeshLambertMaterial({ color: 0xa3231c, side: THREE.DoubleSide, emissive: 0x240604 });
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.042, -0.07, -0.005); const o = mk(), hc = () => [0.05, 0.05, 0.058]; const up = [[0, 0, 0.022, 0.022], [0.03, 0, 0.016, 0.016]]; for (const [y0, y1, r0, r1] of [[0, -0.05, 0.026, 0.011], [-0.05, -0.125, 0.0075, 0.0065]]) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b2 = (i + 1) / 6 * Math.PI * 2, A = [Math.cos(a) * r0, y0, Math.sin(a) * r0], B = [Math.cos(b2) * r0, y0, Math.sin(b2) * r0], C = [Math.cos(a) * r1, y1, Math.sin(a) * r1], D = [Math.cos(b2) * r1, y1, Math.sin(b2) * r1]; o.p.push(...A, ...C, ...B, ...B, ...C, ...D); for (let k = 0; k < 6; k++) o.c.push(...hc()); }
    for (const [a, L] of [[Math.PI / 2, 0.062], [Math.PI / 2 - 0.55, 0.05], [Math.PI / 2 + 0.55, 0.05], [-Math.PI / 2, 0.04]]) quill(o, 0, -0.127, 0, a, L, 0.0075, [0.06, 0.06, 0.07]); add(o, g);
    if (s < 0) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.034, 8), brass); cap.position.set(-0.012, -0.083, 0.004); g.add(cap); const rib = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.05), red); rib.position.set(-0.024, -0.1, -0.004); rib.rotation.set(0.3, 0.8, 0.25); g.add(rib); }
    body.add(g); legs.push(g); }
  return { root, body, neck, jaw, eyes, folded, wings, tail, feathers, legs };
}

// ----------------------------------------------------------------- Verhalten
export function createRaven({ scene, E, camera, audio, say, player: P, Q, netz = { nodes: [], links: [] } }) {
  const NODES = netz.nodes.map(n => ({ p: V(...n.p), out: n.out })), LINKS = netz.links.map(l => [...l]); ROUTES.forEach(r => r.forEach((p, i) => { NODES.push({ p: V(p[0], p[1], p[2]), out: p[3] === 'o' }); LINKS.push([]); if (i) { const k = NODES.length - 1; LINKS[k].push(k - 1); LINKS[k - 1].push(k); } }));
  { const N = netz.nodes.length; ROUTES.forEach((r, q) => { const e = N + ROUTES.slice(0, q + 1).reduce((a, x) => a + x.length, 0) - 1, l = NODES.slice(0, N).map((n, i) => [n.p.distanceTo(NODES[e].p), i]).sort((a, b) => a[0] - b[0])[0]; if (l && l[0] < 2.5) { LINKS[e].push(l[1]); LINKS[l[1]].push(e); } }); } // oben geht es im Bodennetz weiter
  const B = buildRaven(), g = B.root; g.scale.setScalar(1.12); scene.add(g); g.traverse(o => { o.userData.dyn = true; });
  // weicher Schatten unter den Füßen, Wegschein und Funkenspur beim Vorausfliegen
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.38)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshBasicMaterial({ map: soft, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffc56a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(2.2); scene.add(halo);
  const TN = 48, tp = new Float32Array(TN * 3), tb = new Float32Array(TN).fill(-99), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('born', new THREE.BufferAttribute(tb, 1));
  const trail = new THREE.Points(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'attribute float born; uniform float uT; varying float vA; void main(){ float a = uT - born; vec3 p = position + vec3(sin(born * 37.0), -a * 0.16, cos(born * 53.0)) * vec3(0.12 * a, 1.0, 0.12 * a); vec4 m = modelViewMatrix * vec4(p, 1.0); vA = clamp(1.0 - a / 2.6, 0.0, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(26.0, 90.0 * (0.4 + 0.6 * vA) / max(0.5, -m.z)); }', fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 0.76, 0.38, smoothstep(0.5, 0.0, r) * vA * 0.7); }' })); trail.frustumCulled = false; trail.visible = false; scene.add(trail); let ti = 0, tt = 0;

  // Sitzplätze sammeln
  const mechs = Object.values(PLACES).map(([, p]) => ({ p: V(p.x, p.y, p.z), f: V(Math.sin(p.ry), 0, Math.cos(p.ry)) })), docs = Object.values(E.docMeshes).flat().map(o => o.getWorldPosition(V())), chests = Object.values(E.chests).map(c => c.group.position), doors = new Set(Object.values(E.doors).map(d => d.col));
  const barred = p => mechs.some(m => { const dx = p.x - m.p.x, dz = p.z - m.p.z; if (Math.abs(p.y - m.p.y) > 2.6) return false; const f = dx * m.f.x + dz * m.f.z, s = Math.abs(dx * m.f.z - dz * m.f.x); return Math.hypot(dx, dz) < 0.9 || (f > -0.3 && f < 2.5 && s < 1.3); }) || docs.some(d => d.distanceTo(p) < 0.75) || chests.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 1 && Math.abs(c.y - p.y) < 2);
  const perches = []; for (const c of E.colliders) { if (c.ring || c.noTop || doors.has(c) || c.y1 > 40 || c.y0 < -50) continue; const w = c.circle ? c.r * 2 : c.x1 - c.x0, d = c.circle ? w : c.z1 - c.z0; if (Math.min(w, d) > 2.6 || Math.max(w, d) > 4) continue; const x = c.circle ? c.cx : (c.x0 + c.x1) / 2, z = c.circle ? c.cz : (c.z0 + c.z1) / 2, f = E.floorAt(x, z, Math.max(c.y0, -7) + 0.4), h = c.y1 - f; if (f === -Infinity || h < 0.3 || h > 3.7) continue; const p = V(x, c.y1, z); if (!barred(p)) perches.push({ p, c }); }
  const lm = perches.length; // danach: einzelne schöne Plätze, die keine Kollision haben
  for (const [x, y, z] of [[-3.6, 3.4, 31]]) perches.push({ p: V(x, y, z) });
  // sichtbare Oberkante unter einem Platz (einmal je Platz, Ergebnis gemerkt)
  const ray = new THREE.Raycaster(), down = V(0, -1, 0), sph = new THREE.Sphere();
  function supportAt(x, y, z, up = 0.5, len = 1.3) { const o = V(x, y + up, z); ray.set(o, down); ray.far = len; let best = -Infinity; const mid = V(x, y, z); scene.traverseVisible(m => { if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.position || m.userData.dyn || m === blob) return; const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!mt || mt.visible === false || (mt.transparent && !mt.alphaTest) || mt.isShaderMaterial) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); sph.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); if (sph.center.distanceTo(mid) > sph.radius + 1) return; const h = ray.intersectObject(m, false)[0]; if (h && h.point.y > best) best = h.point.y; }); return best; }
  function settle(s) { if (s.ok !== undefined) return s.ok; const y0 = supportAt(s.p.x, s.p.y, s.p.z), y1 = supportAt(s.p.x, s.p.y, s.p.z + 0.05); s.ok = Number.isFinite(y0) && Math.abs(y0 - y1) < 0.12 && Math.abs(y0 - s.p.y) < 0.75; if (s.ok) s.p.y = Math.max(y0, y1) - 0.006; return s.ok; }
  const freeAt = (x, y, z, r = 0.3) => { for (const c of E.colliders) { if (!c.on || c.y1 < y + 0.05 || c.y0 > y + 0.6) continue; if (c.ring) { const d = Math.hypot(x - c.cx, z - c.cz); if (d > c.rIn - r && d < c.rOut + r) return false; } else if (c.circle) { if (Math.hypot(x - c.cx, z - c.cz) < c.r + r) return false; } else if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false; } return true; };

  const K = { mode: 'perch', pos: V(), yaw: 0, air: 0, lead: null, seat: null, away: 0, stoert: 0, idle: 2, headY: 0, headP: 0, hy: 0, hp: 0, look: 0, flap: 0, talk: 0, beak: 0, hop: null, ruffle: 0, bank: 0, pitch: 0, amp: 1, vy: 0, blind: 0, cawT: 20, tries: 0, hold: 0 };
  const eye = V(), fwd = V(), tmp = V(), tmp2 = V(), head = p => tmp2.set(p.x, p.y + 0.3, p.z);
  const eyePos = () => eye.set(P.x, P.y + 1.6, P.z);
  // Platz in der Nähe der Figur: seitlich vorn, sichtbar, nicht im Weg
  function seatNear(cx, cy, cz, { min = 1.8, max = 8, want = 3.6, see = true } = {}) {
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); eyePos(); const list = [];
    for (const s of perches) { if (s.ok === false || s === K.seat) continue; const dx = s.p.x - cx, dz = s.p.z - cz, d = Math.hypot(dx, dz); if (d < min || d > max || s.p.y - cy > 3.6 || s.p.y - cy < -1.4) continue; if (Math.hypot(s.p.x - P.x, s.p.z - P.z) < 1.5) continue; const side = (dx * fwd.x + dz * fwd.z) / Math.max(d, 0.1); if (side > 0.9 && d < 5) continue; /* nicht mitten ins Bild */ list.push([Math.abs(d - want) + (side < 0 ? 2 : 0) + Math.abs(s.p.y - cy - 1) * 0.5, s]); }
    list.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, s] of list) { if (n > 5) break; const top = tmp.set(s.p.x, s.p.y + 0.35, s.p.z); if (see && !clear(E, top, eye)) continue; n++; if (settle(s) && route(K.pos, s.p)) return s; }
    return groundNear(cx, cy, cz, want * 0.75, see);
  }
  function groundNear(cx, cy, cz, want = 2.6, see = true) { let best = null, bs = 1e9; const base = Math.atan2(fwd.x, fwd.z); eyePos(); for (const r of [want, want * 0.72, want * 1.35]) for (let k = 0; k < 14; k++) { const a = base + (k % 2 ? 1 : -1) * (0.55 + Math.floor(k / 2) * 0.42), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, y = E.floorAt(x, z, cy + 0.5); if (y === -Infinity || Math.abs(y - cy) > 1.2 || Math.hypot(x - P.x, z - P.z) < 1.4 || !freeAt(x, y, z, 0.32)) continue; const p = V(x, y, z); if (barred(p)) continue; if (see && !clear(E, V(x, y + 0.35, z), eye)) continue; const sc = Math.abs(r - want) + k * 0.12; if (sc < bs && route(K.pos, p)) { bs = sc; best = { p, ground: true, ok: true }; } if (best && k > 6) break; } if (best) { const y = supportAt(best.p.x, best.p.y, best.p.z, 0.35, 0.8); if (Number.isFinite(y)) best.p.y = y; } return best; }

  // Flugweg: Liste von Punkten oder null
  function airway(a, b) { for (const h of [Math.max(a.y, b.y) + 0.8, 9.6, 13.5, 24]) { const u = V(a.x, h, a.z), v = V(b.x, h, b.z), d = Math.hypot(b.x - a.x, b.z - a.z), k = Math.min(0.3, 2.2 / Math.max(d, 0.1)); const u2 = u.clone().lerp(v, k), v2 = v.clone().lerp(u, k); if (clear(E, a, u2, 0.2) && clear(E, u2, v2, 0.3) && clear(E, v2, b, 0.2)) return [u2, v2]; if (clear(E, a, u, 0.12) && clear(E, u, v, 0.3) && clear(E, v, b, 0.12)) return [u, v]; } return null; }
  function route(from, to) {
    const a = V(from.x, from.y + 0.32, from.z), b = V(to.x, to.y + 0.32, to.z); if (clear(E, a, b, 0.12)) { const d = a.distanceTo(b), m = a.clone().lerp(b, 0.5); m.y += Math.min(1.1, d * 0.13); return clear(E, a, m, 0.1) && clear(E, m, b, 0.1) ? [m] : []; }
    const oa = outside(a), ob = outside(b); if (oa && ob) { const w = airway(a, b); if (w) return w; }
    const N = NODES.length, dist = Array(N).fill(1e9), prev = Array(N).fill(-1), done = Array(N).fill(false);
    NODES.forEach((n, i) => { const d = n.p.distanceTo(a); if (n.out && oa) { if (airway(a, n.p)) dist[i] = d + 4; } else if (d < 14 && clear(E, a, n.p, 0.1)) dist[i] = d; });
    for (;;) { let u = -1; for (let i = 0; i < N; i++) if (!done[i] && dist[i] < 1e9 && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0) break; done[u] = true; for (const v of LINKS[u]) { const d = dist[u] + NODES[u].p.distanceTo(NODES[v].p); if (d < dist[v] && clear(E, NODES[u].p, NODES[v].p, 0.05)) { dist[v] = d; prev[v] = u; } } if (NODES[u].out) NODES.forEach((n, v) => { if (n.out && v !== u) { const d = dist[u] + NODES[u].p.distanceTo(n.p) + 6; if (d < dist[v]) { dist[v] = d; prev[v] = -2 - u; } } }); }
    let end = -1, best = 1e9; NODES.forEach((n, i) => { if (dist[i] >= 1e9) return; const d = dist[i] + n.p.distanceTo(b); if (d >= best) return; if (n.out && ob ? airway(n.p, b) : n.p.distanceTo(b) < 14 && clear(E, n.p, b, 0.1)) { best = d; end = i; } }); if (end < 0) return null;
    const seq = []; let i = end, hopAir = false; while (i >= 0) { seq.unshift({ p: NODES[i].p, i, air: false }); const pr = prev[i]; if (pr <= -2) { seq[0].air = true; i = -2 - pr; } else i = pr; }
    const pts = []; let last = a, lastOut = oa; for (const s of seq) { if ((s.air || (lastOut && NODES[s.i].out)) && !clear(E, last, s.p, 0.15)) { const w = airway(last, s.p); if (!w) return null; pts.push(...w); } pts.push(s.p.clone()); last = s.p; lastOut = NODES[s.i].out; } if (lastOut && ob && !clear(E, last, b, 0.12)) pts.push(...(airway(last, b) || [])); return pts;
  }
  // Kurve durch die Punkte; schneidet sie eine Ecke, bleibt der Weg eckig
  function curveOf(from, mid, to) { const pts = [from.clone(), ...mid.map(m => V(m.x, m.y - 0.25, m.z)), to.clone()].filter((p, i, l) => !i || p.distanceTo(l[i - 1]) > 0.05); const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); if (pts.length < 3) return c; const s = c.getSpacedPoints(Math.min(90, Math.ceil(c.getLength() / 0.8))).map(p => V(p.x, p.y + 0.3, p.z)); for (let i = 1; i < s.length - 2; i++) if (!clear(E, s[i], s[i + 1], 0.02)) { const L = new THREE.CurvePath(); for (let k = 1; k < pts.length; k++) L.add(new THREE.LineCurve3(pts[k - 1], pts[k])); return L; } return c; }
  function go(seat, { mid, speed, then } = {}) { const w = mid || route(K.pos, seat.p); if (!w) return false; K.schein = false; const c = curveOf(K.pos, w, seat.p), L = c.getLength(); if (L < 0.4) { K.seat = seat; then && then(); return true; } K.fly = { c, L, s: 0, v: 1.2, max: speed || (L > 25 ? 11 : 6.5), seat, then }; K.mode = 'fly'; K.hop = null; audio.play('wing', { pos: K.pos.clone(), vol: 1.1 }); if (Math.random() < 0.35) audio.play('caw', { pos: K.pos.clone(), vol: 0.7 }); return true; }
  const put = s => { K.mode = 'perch'; K.fly = null; K.seat = s; K.pos.copy(s.p); K.air = 0; };
  const inView = p => { tmp.copy(p).project(camera); return tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.2; };
  function follow(force) { const s = seatNear(P.x, P.y, P.z); if (s && go(s)) { K.tries = 0; return true; } // kein Weg (z. B. nach einem Sprung im Raum): ungesehen nachkommen
    if (++K.tries > 2 || force) { K.tries = 0; const keep = K.pos.clone(); eyePos(); const list = perches.filter(q => q.ok !== false && Math.abs(q.p.y - P.y) < 3.5 && Math.hypot(q.p.x - P.x, q.p.z - P.z) < 12 && Math.hypot(q.p.x - P.x, q.p.z - P.z) > 1.8 && clear(E, V(q.p.x, q.p.y + 0.35, q.p.z), eye)).sort((a, b) => (inView(a.p) ? 9 : 0) + a.p.distanceTo(eye) - (inView(b.p) ? 9 : 0) - b.p.distanceTo(eye)); for (const q of list.slice(0, 6)) if (settle(q)) { put(q); return true; } camera.getWorldDirection(fwd); K.pos.set(P.x, P.y, P.z); const gr = groundNear(P.x, P.y, P.z, 2.4); if (gr) { put(gr); return true; } K.pos.copy(keep); } return false; }

  // Platz am Ziel eines Hinweises; lange Wege in Etappen, damit man folgen kann
  const reach = (p, c) => { const k = Math.min(1, 1.1 / Math.max(0.1, Math.hypot(p.x - c.x, p.z - c.z))); return clear(E, V(p.x, p.y + 0.35, p.z), V(c.x + (p.x - c.x) * k, c.y + 1.4, c.z + (p.z - c.z) * k)); }; // das Ziel selbst (Apparat, Truhe) darf im Weg stehen
  const davor = (p, c) => { const x = c.x - P.x, z = c.z - P.z, q = x * x + z * z, k = ((p.x - P.x) * x + (p.z - P.z) * z) / Math.max(q, 0.01); return k > 0 && k < 1 && Math.hypot(p.x - P.x - k * x, p.z - P.z - k * z) < 1; }; // säße zwischen Figur und Ziel
  function targetSeat(t) { const c = V(...t); camera.getWorldDirection(fwd); const near = perches.filter(s => s.ok !== false && !davor(s.p, c) && Math.abs(s.p.y - c.y) < 3.7 && s.p.y > c.y - 1 && Math.hypot(s.p.x - c.x, s.p.z - c.z) < 4.6 && Math.hypot(s.p.x - P.x, s.p.z - P.z) > 1.2).sort((a, b) => a.p.distanceTo(c) - b.p.distanceTo(c)); let n = 0; for (const s of near) { if (n++ > 4) break; if (reach(s.p, c) && settle(s) && route(K.pos, s.p)) return s; }
    for (const strict of [true, false]) for (const r of [1.6, 2.4, 3.2, 4.2]) for (let k = 0; k < 12; k++) { const a = k * 0.5236 + 0.4, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, y = E.floorAt(x, z, c.y + 0.6), p = V(x, y, z); if (y === -Infinity || Math.abs(y - c.y) > 1 || !freeAt(x, y, z, 0.32) || (strict ? barred(p) || davor(p, c) : r < 2) || Math.hypot(x - P.x, z - P.z) < 1.2) continue; if (reach(p, c) && route(K.pos, p)) { const q = supportAt(x, y, z, 0.35, 0.8); if (Number.isFinite(q)) p.y = q; return { p, ground: true, ok: true }; } } return null; }
  function leadOn() { const L = K.lead; if (!L) return; const goal = L.seat ||= targetSeat(L.target); if (!goal) { K.lead = null; if (K.pos.distanceTo(eyePos()) > 8) follow(true); return; } const mid = route(K.pos, goal.p); if (!mid) { K.lead = null; return; }
    const c = curveOf(K.pos, mid, goal.p), len = c.getLength(); if (len > 30) { let bestS = null, bd = 1e9; for (const u of [0.5, 0.42, 0.6, 0.34]) { const at = clamp(u, 14 / len, 20 / len + 0.12), p = c.getPointAt(Math.min(0.95, at)); const f = E.floorAt(p.x, p.z, Math.min(p.y, 2.5)); for (const s of perches) { if (s.ok === false) continue; const d = Math.hypot(s.p.x - p.x, s.p.z - p.z); if (d > 7 || Math.abs(s.p.y - f) > 3.6 || d >= bd || s.p.distanceTo(goal.p) > len - 9 || Math.hypot(s.p.x - P.x, s.p.z - P.z) < 6) continue; if (settle(s) && route(K.pos, s.p) && route(s.p, goal.p)) { bd = d; bestS = s; } } if (bestS) break; } if (bestS) { L.wait = false; go(bestS, { then: () => { L.wait = true; L.stage = true; audio.play('caw', { pos: K.pos.clone() }); } }); return; } }
    L.stage = false; go(goal, { mid, then: () => { L.wait = true; audio.play('caw', { pos: K.pos.clone() }); } }); }

  const R = {
    group: g, state: K, perches,
    // Hinweis: Ziel nennen, vorausfliegen, dort warten
    hintTo(target) { const T = Array.isArray(target) ? target : [target.x, target.y, target.z]; if (Math.hypot(T[0] - P.x, T[2] - P.z) < 4 && Math.abs(T[1] - P.y) < 3) { if (K.pos.distanceTo(eyePos()) > 7 && K.mode !== 'fly') follow(); K.lead = { target: T, seat: K.seat, wait: true, t: 0, near: true }; return; } K.lead = { target: T, wait: false, t: 0 }; if (K.mode !== 'fly') leadOn(); else K.fly.then = leadOn; },
    talk(text, dur) { say('Kolk', text, dur); },
    rufe() { if (K.mode !== 'perch') return; K.schein = true; K.ruffle = 1; K.beak = 1; K.hop = { t: 0, a: K.pos.clone(), b: K.pos.clone(), yaw: K.yaw, h: 0.26 }; audio.play('caw', { pos: K.pos.clone() }); },
    dismiss() { K.lead = null; },
    place(p, yaw, hold = 6) { const s = { p: V(...p), ok: true, ground: true }; put(s); if (yaw !== undefined) K.yaw = yaw; K.hold = hold; },
    flyTo(p, o = {}) { K.hold = o.hold ?? 8; return go({ p: V(...p), ok: true, ground: true }, { mid: (o.via || []).map(q => V(...q)), speed: o.speed, then: o.then }); },
    route, netz: { NODES, LINKS }, clear: (a, b, pad) => clear(E, a, b, pad), curveOf,
    update(dt, t, info) {
      eyePos(); const d = Math.hypot(K.pos.x - P.x, K.pos.z - P.z), dy = Math.abs(K.pos.y - P.y), free = info.active; K.hold = Math.max(0, K.hold - dt);
      if (!K.born) { K.born = true; follow(true); }
      // ---- Entscheidungen
      if (K.mode === 'perch') {
        K.idle -= dt; K.away += dt; const los = (K.chk = (K.chk || 0) - dt) < 0 ? ((K.chk = 0.5), (K.los = d < 14 && dy < 5 && clear(E, V(K.pos.x, K.pos.y + 0.35, K.pos.z), eye))) : K.los; K.blind = los ? 0 : K.blind + dt;
        if (K.lead) { const L = K.lead; L.t += dt; if (L.wait && L.stage && (d < 9 || (los && d < 13))) leadOn(); else if (L.wait && !L.stage && d < 3.4 && dy < 3) { L.met = (L.met || 0) + dt; if (L.met > 6) K.lead = null; } if (L.wait && L.t > 240) K.lead = null; if (d < 1.15 && dy < 1.6 && free && !L.near) { K.lead = null; follow(); } }
        else if (free && !K.hold) { if (d < 1.2 && dy < 1.9) { if (!follow() && K.seat) K.away = 0; } else if ((d > 11 || dy > 4.5 || K.blind > 2.2) && K.away > 0.8) { K.away = 0; follow(d > 46 || dy > 6); } }
        if (!K.hold) { camera.getWorldDirection(fwd); tmp.copy(K.pos).sub(camera.position); const f = tmp.dot(fwd); K.stoert = f > 0 && f < 2.6 && tmp.addScaledVector(fwd, -f).length() < 0.75 ? K.stoert + dt : 0; if (K.stoert > (free ? 1.2 : 0) && K.away > 1) { K.away = K.stoert = 0; if (K.lead?.near) K.lead = null; follow(); } } // nicht im Bild sitzen, weder beim Laufen noch vor Apparaten
        // Leben im Sitzen
        if (K.idle < 0 && !K.hop) { const r = Math.random(); K.idle = 1.4 + Math.random() * 4; if (r < 0.3 && K.seat?.ground && d > 1.8) { const a = Math.random() * 6.28, l = 0.16 + Math.random() * 0.22, x = K.pos.x + Math.sin(a) * l, z = K.pos.z + Math.cos(a) * l, y = E.floorAt(x, z, K.pos.y + 0.3); if (Math.abs(y - K.pos.y) < 0.05 && freeAt(x, y, z)) K.hop = { t: 0, a: K.pos.clone(), b: V(x, K.pos.y, z), yaw: a, h: 0.09 }; } else if (r < 0.42) K.ruffle = 1; else if (r < 0.5 && K.cawT < 0 && free) { audio.play('caw', { pos: K.pos.clone(), vol: 0.55, rate: 0.95 }); K.beak = 0.5; K.cawT = 45 + Math.random() * 60; } } K.cawT -= dt;
        if (K.hop) { const h = K.hop; h.t += dt / 0.24; const k = Math.min(1, h.t); K.pos.lerpVectors(h.a, h.b, k); K.pos.y += Math.sin(k * Math.PI) * h.h; K.yaw = turn(K.yaw, h.yaw, 14, dt); if (k >= 1) { K.pos.copy(h.b); K.hop = null; } }
        else if (d < 14) { const a = Math.atan2(P.x - K.pos.x, P.z - K.pos.z); let q = (a - K.yaw) % 6.283; if (q > 3.1416) q -= 6.283; if (q < -3.1416) q += 6.283; if (Math.abs(q) > 1.15 && K.idle < 1.6) K.hop = { t: 0, a: K.pos.clone(), b: K.pos.clone(), yaw: a - Math.sign(q) * 0.5, h: 0.05 }; }
      } else { // ---- Flug
        const F = K.fly, rest = F.L - F.s; F.v = Math.min(F.max, F.v + dt * 7, 1.5 + Math.sqrt(Math.max(0, rest) * 9)); if (F.s < 1.2) F.v = Math.min(F.v, 2.4 + F.s * 3); F.s = Math.min(F.L, F.s + F.v * dt); const u = F.s / F.L, p = F.c.getPointAt(u), q = F.c.getPointAt(Math.min(1, u + 0.5 / F.L)); tmp.subVectors(q, p); const hor = Math.hypot(tmp.x, tmp.z), oy = K.yaw; if (hor > 0.02) K.yaw = turn(K.yaw, Math.atan2(tmp.x, tmp.z), 7, dt); let w = (K.yaw - oy) / Math.max(dt, 1e-3); if (Math.abs(w) > 8) w = 0; K.bank = damp(K.bank, clamp(-w * 0.35, -0.8, 0.8), 5, dt); K.vy = damp(K.vy, (p.y - K.pos.y) / Math.max(dt, 1e-3), 6, dt); K.pos.copy(p);
        if (K.lead && (tt -= dt) < 0) { tt = 0.055; tp.set([p.x, p.y + 0.22, p.z], ti * 3); tb[ti] = t; ti = (ti + 1) % TN; tg.attributes.position.needsUpdate = tg.attributes.born.needsUpdate = true; K.trailT = t; }
        if (F.s >= F.L - 0.01) { K.mode = 'perch'; K.seat = F.seat; K.pos.copy(F.seat.p); K.away = 0; K.idle = 1.2; K.blind = 0; K.ruffle = 0.7; K.fly = null; audio.play('wing', { pos: K.pos.clone(), vol: 0.6, rate: 1.2 }); F.then && F.then(); }
      }
      // ---- Haltung
      const fly = K.mode === 'fly', rest = fly ? K.fly.L - K.fly.s : 0, land = fly ? clamp(1 - rest / 1.6, 0, 1) : 0; K.air = damp(K.air, fly ? 1 : 0, fly ? 16 : 11, dt); const A = K.air;
      const far = camera.position.distanceTo(K.pos); g.visible = far < 70 && !(info.station && fly && far < 4); /* fliegt nicht vor dem Gerät durchs Bild */ blob.visible = !fly && far < 22 && !!K.seat; if (blob.visible) blob.position.set(K.pos.x, (K.seat ? K.seat.p.y : K.pos.y) + 0.016, K.pos.z);
      g.position.copy(K.pos); g.rotation.set(0, K.yaw, 0);
      const climb = clamp(K.vy / 4, -1, 1), glide = fly ? clamp(-climb * 1.6 - 0.05, 0, 0.92) * (1 - land) : 0; K.amp = damp(K.amp, 1 - glide, 6, dt); const rate = 15 + 6 * Math.max(0, climb) + land * 9, was = K.flap; K.flap += dt * rate * (0.35 + 0.65 * K.amp); if (fly && Math.floor(was / 6.283) !== Math.floor(K.flap / 6.283) && K.amp > 0.35 && far < 26) audio.play('wing', { pos: K.pos.clone(), vol: 0.75 * K.amp });
      K.pitch = damp(K.pitch, fly ? -climb * 0.45 - land * 0.75 : -0.62, 9, dt); B.body.rotation.set(K.pitch, 0, K.bank * A); B.body.position.y = 0.2 + A * 0.05 + (fly ? Math.sin(K.flap + 2.4) * 0.028 * K.amp : 0) + Math.sin(t * 2.1) * 0.0025;
      for (const w of B.wings) { const f = Math.sin(K.flap), f2 = Math.sin(K.flap - 1.0); w.arm.visible = A > 0.12; w.arm.scale.setScalar(clamp(A * 1.25 - 0.1, 0.05, 1)); w.arm.rotation.set(land * 0.3, w.s * (0.12 - 0.25 * (1 - A) - f * 0.1 * K.amp), w.s * (0.16 + f * 0.85 * K.amp + (1 - K.amp) * 0.06)); w.hand.rotation.set(0, w.s * (0.15 + 0.3 * Math.max(0, f) * K.amp), w.s * (f2 * 0.75 * K.amp - 0.05 + (1 - K.amp) * 0.16)); }
      B.folded.forEach((m, i) => { m.visible = A < 0.75; const s = i ? 1 : -1, k = K.ruffle > 0 ? Math.sin(K.ruffle * 26) * 0.16 * K.ruffle : 0; m.rotation.z = s * (-0.12 - A * 0.9 + Math.abs(k)); m.scale.setScalar(1 - A * 0.5); }); K.ruffle = Math.max(0, K.ruffle - dt * 1.5); const puff = 1 + (K.ruffle > 0 ? Math.sin(Math.min(1, K.ruffle) * Math.PI) * 0.08 : 0); B.body.scale.set(puff, puff, 1);
      B.feathers.forEach((f, i) => { f.rotation.y = (i - 2) * (0.05 + A * (0.1 + 0.16 * land + Math.abs(K.bank) * 0.12)); }); B.tail.rotation.x = fly ? -0.1 + land * 0.7 + climb * 0.15 : -0.08 + (K.ruffle > 0 ? Math.sin(K.ruffle * 30) * 0.06 : 0);
      B.legs.forEach(l => { l.rotation.x = -K.pitch * (1 - A) + A * (1.45 - land * 2.0); }); // im Sitz senkrecht, im Flug nach hinten gelegt
      // Kopf: ruckartig wie bei echten Vögeln, oft zum Spieler
      K.look -= dt; if (K.look < 0) { K.look = 0.5 + Math.random() * 1.9; const a = Math.atan2(P.x - K.pos.x, P.z - K.pos.z) - K.yaw, rel = Math.atan2(Math.sin(a), Math.cos(a)), watch = d < 12 && Math.random() < (K.talking ? 0.95 : 0.55); K.headY = fly ? 0 : watch ? clamp(rel, -1.5, 1.5) + (Math.random() - 0.5) * 0.3 : (Math.random() - 0.5) * 2.4; K.headP = fly ? 0 : watch ? clamp(-Math.atan2(P.y + 1.5 - K.pos.y - 0.3, Math.max(1, d)), -0.7, 0.4) : (Math.random() - 0.4) * 0.5; K.tilt = fly ? 0 : (Math.random() < 0.35 ? (Math.random() - 0.5) * 0.9 : 0); }
      K.hy = damp(K.hy, K.headY, 17, dt); K.hp = damp(K.hp, K.headP, 17, dt); K.ht = damp(K.ht || 0, K.tilt || 0, 14, dt);
      // Schnabel folgt den Untertiteln, egal wer sie auslöst
      if ((K.sub = (K.sub || 0) - dt) < 0) { K.sub = 0.12; const s = document.getElementById('subs'), on = !!s && s.className === 'show' && s.firstElementChild?.tagName === 'B' && s.firstElementChild.textContent === 'Kolk' ? s.textContent : ''; if (on && on !== K.line) { K.speak = Math.min(3.4, on.length * 0.045); K.mur = 0; } K.line = on; }
      if (K.speak > 0) { K.speak -= dt; K.talking = true; if ((K.mur -= dt) < 0) { K.mur = 0.34 + Math.random() * 0.3; if (d < 16) audio.play('murmur', { pos: K.pos.clone(), vol: 0.8, rate: 0.9 + Math.random() * 0.25 }); } K.beak = Math.max(K.beak, 0.35 + 0.65 * Math.abs(Math.sin(t * 13) * Math.sin(t * 4.7 + 1))); } else K.talking = false; K.beak = Math.max(0, K.beak - dt * 6);
      B.jaw.rotation.x = K.beak * 0.42; B.neck.rotation.set(-B.body.rotation.x * (fly ? 0.7 : 0.94) + K.hp + (K.talking ? Math.sin(t * 9) * 0.05 : 0), K.hy, K.ht);
      // Wegschein: nur solange er vorausfliegt oder wartet, blendet beim Näherkommen aus
      const want = K.schein ? 0.6 + 0.12 * Math.sin(t * 4) : K.lead && !K.lead.near ? clamp((far - 3.5) / 5, 0, 1) * (0.42 + 0.1 * Math.sin(t * 2.6)) : 0; halo.material.opacity = damp(halo.material.opacity, want, 3, dt); halo.visible = halo.material.opacity > 0.01; halo.position.set(K.pos.x, K.pos.y + 0.3, K.pos.z); halo.scale.setScalar(1.6 + clamp(far / 14, 0, 2.4)); trail.visible = t - (K.trailT ?? -99) < 3; trail.material.uniforms.uT.value = t;
    },
  };
  return R;
}
