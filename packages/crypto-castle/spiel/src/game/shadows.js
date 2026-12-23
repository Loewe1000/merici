// Lauscher: wenige gesetzte Auftritte auf Verbindungswegen (KONZEPT 2.3). Sie flüstern, was unverschlüsselt verschickt wurde.
// createShadows({ scene, E, player, camera, audio, Q, blocked, onHit(dirX, dirZ), onBanish(pos) }) -> { nearest, update(dt, t, { ghost: 0…1, active, solved, ruhig }), setEnabled(bool), spots, state }
// Der erste zeigt sich nur und weicht zurück. Geisterlicht im Lichtkegel löst sie auf, vier Sekunden Stillstand vertreibt sie, Feuer und Apparate sind sicher. ruhig: An einem offenen Raumrätsel und kurz nach dem Lösen kommt keiner, wer schon da ist, geht wortlos.
import * as THREE from 'three';
import { clear } from './raven.js';
import { PLACES } from '../mech/placement.js';

// home: Auftrittsort, near: Auslöser (Abstand der Figur), need: erst nach diesem Schloss, area: [x0, z0, x1, z1] der Figur
export const SPOTS = [
  { id: 'hof', home: [-41.8, 28], near: 15, need: 'well', area: [-46, 14, -26, 30], text: '„Wir treffen uns am Brunnen.“ Danke für den Hinweis.' },
  { id: 'durchgang', home: [-20, -3.4], near: 12, need: 'chain371', area: [-26, -6, -2, 10], text: '„Der Bote reitet bei Sonnenaufgang.“ Das stand offen im Brief.' },
  { id: 'turm', home: [-4, -47.2], near: 13, need: 'wood123', area: [-10, -52, 10, -33], text: '„Mein Passwort ist der Name meiner Katze.“ Wir kennen die Katze.' },
  { id: 'pfad', home: [20.4, 7.2], near: 11, need: 'ivy', area: [12, -10, 32, 10], text: '„Nur für dich bestimmt.“ Das lesen wir immer zuerst.' },
  { id: 'kammer', home: [65.4, 2.1], near: 9, y: -7, need: 'mitm', area: [54, -7, 68, 7], text: '„Ich schicke dir den Schlüssel gleich mit.“ Sehr freundlich.' },
  { id: 'klippe', home: [-37, 46.2], near: 13, need: 'eule', area: [-50, 34, -16, 52], text: '„Sag es bitte nicht weiter.“ Unverschlüsselt.' },
  { id: 'grotte', home: [-92.6, 33], near: 12, need: 'p3', area: [-100, 24, -80, 46], text: '„Das liest doch sowieso niemand.“ Doch. Wir.' },
];

const VERT = `attribute vec3 aP; varying vec3 vO, vN, vV; varying float vA; uniform float uT, uArm, uMove;
  void main(){ vec3 p = position, n = normal; vA = aP.z;
    if (abs(aP.x) > 0.5) { vec3 s = vec3(aP.x * 0.25, 1.42, 0.0); p -= s; float a = -uArm * (0.75 + 0.25 * sin(uT * 0.9 + aP.x)), c = cos(a), q = sin(a); p.yz = mat2(c, q, -q, c) * p.yz; n.yz = mat2(c, q, -q, c) * n.yz; p += s; p.y += sin(uT * 1.3 + p.z * 5.0 + aP.x) * 0.02 * aP.y; }
    else { float l = clamp(1.0 - p.y / 1.5, 0.0, 1.0), an = atan(p.x, p.z), f = sin(an * 9.0 + sin(uT * 0.7) * 0.6) * 0.055 * l; p.xz *= 1.0 + f; p.x += sin(uT * 1.1 + p.y * 2.6) * 0.07 * l; p.z += cos(uT * 0.9 + p.y * 2.1) * 0.06 * l - uMove * l * l * 0.55; n = normalize(n + vec3(cos(an) , 0.0, -sin(an)) * cos(an * 9.0) * 0.55 * l); }
    vO = p; vN = normalize(mat3(modelMatrix) * n); vec4 w = modelMatrix * vec4(p, 1.0); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `varying vec3 vO, vN, vV; varying float vA; uniform float uT, uFade, uGone, uEye, uLit;
  float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float ns(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
  void main(){ vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(vV); float r = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
    float w = ns(vO * vec3(5.0, 3.2, 5.0) + vec3(0.0, -uT * 0.55, 0.0)), g = ns(vO * vec3(17.0, 6.0, 17.0) + 7.0) * 0.5 + ns(vO * vec3(38.0, 15.0, 38.0)) * 0.22 + w * 0.28;
    float fold = 0.5 + 0.5 * sin(atan(vO.x, vO.z) * 9.0 + w * 3.0); vec3 col = mix(vec3(0.0008, 0.0014, 0.004), vec3(0.004, 0.0075, 0.02), clamp(n.y * 0.5 + 0.5, 0.0, 1.0) * (0.4 + 0.6 * fold)) + vec3(0.035, 0.085, 0.19) * r * (0.25 + 0.75 * w);
    float a = smoothstep(0.0, 0.8, vO.y + (w - 0.5) * 1.15) * vA; if (abs(vO.x) > 0.2 && vO.z > -0.3) a *= 0.55 + 0.45 * smoothstep(0.25, 0.6, w + r * 0.3);
    vec2 q = (vO.xy - vec2(0.0, 1.80 + 0.012 * sin(vO.x * 60.0))) / vec2(0.104 + 0.02 * smoothstep(1.85, 1.7, vO.y), 0.185); float face = step(0.06, vO.z) * step(vA, 1.5) * (1.0 - smoothstep(0.86, 1.02, length(q))); col = mix(col, vec3(0.0, 0.001, 0.003), face); col += vec3(0.02, 0.06, 0.14) * step(0.06, vO.z) * smoothstep(0.22, 0.0, abs(length(q) - 1.08)) * (0.35 + 0.65 * smoothstep(1.7, 1.98, vO.y));
    vec2 e = vec2(abs(vO.x) - 0.047, vO.y - 1.815 + (abs(vO.x) - 0.047) * -0.32); float ey = exp(-dot(e * vec2(1.0, 2.3), e * vec2(1.0, 2.3)) * 5200.0) + 0.22 * exp(-dot(e, e) * 700.0); ey *= step(0.0, vO.z) * uEye; col += vec3(0.75, 1.0, 1.15) * ey * 2.6; a = max(a, min(1.0, ey));
    if (uGone > 0.001) { float k = g + face * 0.35 * (1.0 - uGone) - uGone * 1.12; if (k < 0.0) discard; col += vec3(0.16, 0.55, 0.9) * pow(smoothstep(0.09, 0.0, k), 2.0) * 1.5; }
    col += vec3(0.02, 0.045, 0.075) * uLit * (0.1 + 1.9 * r); a *= uFade * 0.94; if (a < 0.01) discard; gl_FragColor = vec4(col, a); }`;

function cloak() { // Umhang mit Kapuze (Ringe von oben nach unten) und zwei lange Ärmel mit Fingern
  const R = [[2.24, 0.006, 0.01, -0.16], [2.17, 0.045, 0.075, -0.1], [2.07, 0.095, 0.135, -0.035], [1.97, 0.128, 0.165, 0.005], [1.84, 0.148, 0.18, 0.022], [1.7, 0.15, 0.165, 0.015], [1.58, 0.145, 0.135, -0.005], [1.5, 0.19, 0.145, -0.03], [1.4, 0.24, 0.165, -0.045], [1.15, 0.235, 0.18, -0.05], [0.8, 0.26, 0.22, -0.06], [0.45, 0.33, 0.31, -0.11], [0.18, 0.41, 0.42, -0.18], [0, 0.48, 0.52, -0.26]], n = 44, p = [], a = [], ix = [];
  R.forEach(([y, rx, rz, oz], i) => { for (let j = 0; j <= n; j++) { const t = j / n * Math.PI * 2; p.push(Math.sin(t) * rx, y, Math.cos(t) * rz + oz); a.push(0, 0, 1); if (i && j) { const o = i * (n + 1) + j; ix.push(o - n - 2, o - 1, o - n - 1, o - n - 1, o - 1, o); } } });
  const tube = (s, pts, m = 9) => { const b = p.length / 3; pts.forEach(([x, y, z, r, k], i) => { for (let j = 0; j <= m; j++) { const t = j / m * Math.PI * 2; p.push(s * x + Math.cos(t) * r, y + Math.sin(t) * r * 0.35, z + Math.sin(t) * r); a.push(s, k, 1); if (i && j) { const o = b + i * (m + 1) + j; ix.push(o - m - 2, o - m - 1, o - 1, o - m - 1, o, o - 1); } } }); };
  for (const s of [-1, 1]) { tube(s, [[0.17, 1.45, -0.02, 0.07, 0], [0.245, 1.2, 0.02, 0.066, 0.2], [0.262, 0.93, 0.04, 0.085, 0.5], [0.262, 0.68, 0.05, 0.125, 0.8]]); for (let f = -1.5; f <= 1.5; f++) tube(s, [[0.262 + f * 0.018, 0.76, 0.05, 0.011, 0.8], [0.264 + f * 0.03, 0.56, 0.07, 0.009, 0.9], [0.262 + f * 0.026, 0.38 + Math.abs(f) * 0.03, 0.12, 0.002, 1]], 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

export function createShadows({ scene, E, player: P, camera, audio, onHit, onBanish }) {
  const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: { value: 0 }, uFade: { value: 0 }, uGone: { value: 0 }, uEye: { value: 0 }, uArm: { value: 0 }, uMove: { value: 0 }, uLit: { value: 0 } } }), U = mat.uniforms;
  const m = new THREE.Mesh(cloak(), mat); m.userData.dyn = true; m.frustumCulled = false; m.visible = false; m.scale.setScalar(1.06); scene.add(m);
  const mechs = Object.values(PLACES).map(([, p]) => p), eye = new THREE.Vector3(), chest = new THREE.Vector3(), fwd = new THREE.Vector3(), to = new THREE.Vector3(), cd = {}; let on = true, chk = 0, rest = 6;
  const S = { mode: 'none', spot: null, t: 0, still: 0, burn: 0, speed: 0, x: 0, y: 0, z: 0, yaw: 0, harmless: false, seen: 0 };
  const say = (w, t, d) => E.api && E.api.say && E.api.say(w, t, d, { neben: true }), flags = () => (E.gameState || {}).flags;
  const shy = () => S.harmless || !on, safe = () => fireNear(4.2) || mechs.some(p => Math.abs(p.y - P.y) < 3 && Math.hypot(p.x - P.x, p.z - P.z) < 3.2);
  const fireNear = r => E.lightSpecs.some(s => s.intensity > 0 && s.color.r > s.color.b && Math.abs(s.position.y - P.y) < 5 && Math.hypot(s.position.x - P.x, s.position.z - P.z) < r);
  const floor = (x, z, y) => { const f = E.floorAt(x, z, y + 0.6); return f === -Infinity ? null : f; };
  const free = (x, z, y) => !E.colliders.some(c => { if (!c.on || c.y1 < y + 0.3 || c.y0 > y + 1.8) return false; const r = 0.38; if (c.ring) { const d = Math.hypot(x - c.cx, z - c.cz); return d > c.rIn - r && d < c.rOut + r; } if (c.circle) return Math.hypot(x - c.cx, z - c.cz) < c.r + r; return x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r; });
  function step(tx, tz, v, dt) { // gleiten, an Hindernissen seitlich ausweichen
    const dx = tx - S.x, dz = tz - S.z, d = Math.hypot(dx, dz); if (d < 0.05) return 0; const s = Math.min(d, v * dt), a = Math.atan2(dx, dz); for (const o of [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]) { const x = S.x + Math.sin(a + o) * s, z = S.z + Math.cos(a + o) * s, y = floor(x, z, S.y); if (y === null || Math.abs(y - S.y) > 0.45 || !free(x, z, y)) continue; S.x = x; S.z = z; S.y += (y - S.y) * Math.min(1, dt * 8); return s; } return 0; }
  function begin(sp) { S.spot = sp; S.mode = 'rise'; S.t = 0; S.still = S.burn = S.speed = S.whisper = 0; S.x = sp.home[0]; S.z = sp.home[1]; S.y = sp.y ?? E.floorAt(S.x, S.z, 3); S.yaw = Math.atan2(P.x - S.x, P.z - S.z); U.uGone.value = 0; const f = flags(); S.harmless = !f || !f.lauscher; }
  const leave = (cool, how = 'back') => { if (S.mode === how) return; S.mode = how; S.t = 0; cd[S.spot.id] = cool; };
  const A = {
    nearest: 1e9, spots: SPOTS, state: S, mesh: m, cool: cd,
    setEnabled(v) { on = !!v; }, begin: id => begin(SPOTS.find(s => s.id === id)),
    update(dt, t, { ghost = 0, active = true, solved = [], ruhig = false }) {
      for (const k in cd) cd[k] -= dt; rest -= dt; A.nearest = 1e9; if (S.mode === 'none') { m.visible = false; if (!active || ruhig || rest > 0 || (chk -= dt) > 0) return; chk = 0.3; eye.set(P.x, P.y + 1.6, P.z);
        for (const s of SPOTS) { if ((cd[s.id] || 0) > 0 || !(solved.includes(s.need) || (s.need === 'eule' && solved.includes('owl')))) continue; const [x0, z0, x1, z1] = s.area; if (P.x < x0 || P.x > x1 || P.z < z0 || P.z > z1) continue; const y = s.y ?? E.floorAt(s.home[0], s.home[1], 3), d = Math.hypot(P.x - s.home[0], P.z - s.home[1]); if (Math.abs(P.y - y) > 2.5 || d > s.near || d < 4.5 || safe()) continue; if (!clear(E, eye, chest.set(s.home[0], y + 1.6, s.home[1]))) continue; begin(s); break; } return; }
      S.t += dt; m.visible = true; if (ruhig && (S.mode === 'rise' || S.mode === 'lurk' || S.mode === 'hunt')) leave(30); const dx = P.x - S.x, dz = P.z - S.z, d = Math.hypot(dx, dz), vis = S.mode === 'rise' || S.mode === 'lurk' || S.mode === 'hunt'; eye.copy(camera.position); chest.set(S.x, S.y + 1.35, S.z); const los = clear(E, eye, chest); if (vis && on) A.nearest = S.harmless ? Math.max(6, d) : d;
      // Blick des Spielers und Geisterlicht
      camera.getWorldDirection(fwd); to.subVectors(chest, eye); const dd = to.length(), aim = to.dot(fwd) / dd; if (vis && aim > 0.8 && dd < 16 && los) S.seen += dt; const lit = vis && ghost > 0.4 && aim > 0.84 && dd < 9 && los ? 1 : 0; S.burn = Math.max(0, S.burn + dt * (lit ? 1 / 1.1 : -0.8)); U.uLit.value += (lit - U.uLit.value) * Math.min(1, dt * 8);
      if (vis && S.burn >= 1) { S.mode = 'gone'; S.t = 0; cd[S.spot.id] = 1e9; audio.play('vanish', { pos: chest.clone() }); onBanish && onBanish(chest.clone()); const f = flags(); if (f && !f.gebannt) { f.gebannt = true; say('Kolk', 'Weg. Licht mögen sie nicht, und verschlüsselte Post auch nicht.'); } }
      // Flüstern und Kolks Erklärung beim ersten Mal
      if (vis && !S.whisper && S.t > 0.9 && d < 14) { S.whisper = 1; audio.play('whisper', { pos: chest.clone() }); say('Lauscher', S.spot.text, 4.4); const f = flags(); if (f && !f.lauscher && S.harmless) { f.lauscher = true; say('Kolk', 'Ein Lauscher. Er sammelt alles, was unverschlüsselt durch die Burg geht.', 4.6); say('Kolk', 'Mit <kbd>H</kbd> machst du das blaue Licht an, das vertreibt ihn. Oder du bleibst still stehen.', 0); } }
      if (S.mode === 'hunt' && (S.wt = (S.wt ?? 3) - dt) < 0) { S.wt = 4 + Math.random() * 2.5; audio.play('whisper', { pos: chest.clone(), vol: 0.7, rate: 0.9 + Math.random() * 0.2 }); }
      let v = 0; const still = P.speed < 0.25; if (vis) S.still = still && S.t > 1.2 ? S.still + dt : 0;
      const leash = Math.hypot(P.x - S.spot.home[0], P.z - S.spot.home[1]);
      if (S.mode === 'rise' && S.t > 1.5) { S.mode = 'lurk'; S.t = 1.5; }
      if (S.mode === 'lurk') { if (shy()) { if (d < 7 || S.t > 13) leave(S.harmless ? 70 : 150); } else if (S.t > 2.9 && active) S.mode = 'hunt'; if (d > 20) leave(40); }
      if (S.mode === 'hunt') { if (shy() || !active || S.still > 4 || leash > 15 || safe() || S.t > 26) leave(S.still > 4 ? 120 : 60); else { S.speed += (1.95 * (1 - 0.75 * Math.min(1, S.burn * 2)) - S.speed) * Math.min(1, dt * 1.6); v = step(P.x, P.z, S.speed, dt) / Math.max(dt, 1e-3); if (d < 0.95 && Math.abs(P.y - S.y) < 1.6) { onHit(dx / (d || 1), dz / (d || 1)); leave(90, 'pass'); } } }
      if (S.mode === 'back') { const k = Math.max(d, 0.1); S.speed += (2.4 - S.speed) * Math.min(1, dt * 2); v = -step(S.x - dx / k * 3, S.z - dz / k * 3, S.speed, dt) / Math.max(dt, 1e-3); }
      if (S.mode === 'pass') v = 2.5;
      const out = S.mode === 'back' ? 2.4 : S.mode === 'pass' ? 0.9 : S.mode === 'gone' ? 1.5 : 0; if (out && S.t > out) { S.mode = 'none'; rest = 20; S.speed = 0; m.visible = false; return; }
      U.uT.value = t; U.uFade.value = S.mode === 'rise' ? Math.min(1, S.t / 1.4) : S.mode === 'back' || S.mode === 'pass' ? Math.max(0, 1 - S.t / out) : 1; U.uGone.value = S.mode === 'gone' ? Math.min(1, S.t / 1.4) : S.burn * 0.38; U.uEye.value += ((vis ? (S.mode === 'hunt' ? 1.25 : 0.95) : S.mode === 'back' ? 0.5 : 0) - U.uEye.value) * Math.min(1, dt * 4);
      const reach = S.mode === 'hunt' ? 0.35 + 0.75 * Math.max(0, 1 - d / 5) : S.mode === 'pass' ? 1.2 : S.burn > 0.1 ? 0.8 : 0.08; U.uArm.value += (reach - U.uArm.value) * Math.min(1, dt * 3); U.uMove.value += (THREE.MathUtils.clamp(v / 2.4, -0.6, 1) - U.uMove.value) * Math.min(1, dt * 3);
      let q = Math.atan2(dx, dz) - S.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); if (S.mode !== 'pass') S.yaw += q * Math.min(1, dt * 4); m.position.set(S.x, S.y + 0.1 + Math.sin(t * 1.4) * 0.035, S.z); m.rotation.set(U.uMove.value * 0.13, S.yaw, 0);
    },
  };
  return A;
}
