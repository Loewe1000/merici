// Geisterlicht und unsichtbare Tinte: kein eigenes Licht, die Tinte liest nur Blickrichtung und Stärke aus gemeinsamen Uniforms.
// Das Licht gehört zur Hilfe (Taste H): kostenlos, ohne Vorrat. Drei Arten Schrift: Botensprüche in der Burg (SIGNS), Tippfelder an der Station, Weg- und Handzeichen (game/marken.js).
//   G = createGhostlight({ scene, E, camera, audio })
//   G.an(bool)   Licht an oder aus     G.level  0…1, weich     G.update(dt, t, { weit, aus })   weit: an einer Station, die Tinte leuchtet im ganzen Bild und bis 16 m; aus: gerade kein Licht
//   G.addInk({ x, y, z, ry, rx, rz, w, h, W, H, draw(ctx, W, H), parent, color, onSeen, id }) → ink     ink.neu(draw) malt dieselbe Tinte noch einmal, ink.weg() nimmt sie fort
//   G.felder(id, leucht | null, parent)      Tippfelder I und II einer Station anlegen oder wegnehmen (leucht wie in BAUPLAN6 2.10, bild und text dürfen fehlen)
//   G.tipp(id, stufe, 'siegel' | 'frei', rest)   Siegel mit Restzeit in Sekunden, oder der Tipp. Beim Wechsel bricht das Siegel auf (0,6 s)
// Tinte wird erst gezeichnet, wenn man ihr nahekommt. Flächen dürfen 1,5 cm vor der Wand liegen: die Tiefe wird um 32 cm vorgezogen, damit vorstehende Steine und Efeu sie nicht zerschneiden.
import * as THREE from 'three';
import { clear } from './raven.js';
import { handText, arrow, corvus, stift as pen, tippfeld, tippsiegel } from './zeichen.js';

const PI = Math.PI, EAST = PI / 2, W = -PI / 2, N = PI;
export const U = { uLevel: { value: 0 }, uWeit: { value: 0 }, uCam: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(0, 0, -1) }, uT: { value: 0 } };
export const VOR = 'vec4 vorn(vec4 w){ vec4 m = viewMatrix * w, p = projectionMatrix * m, q = projectionMatrix * vec4(m.xyz * (1.0 - min(0.5, 0.32 / length(m.xyz))), 1.0); p.z = q.z / q.w * p.w; return p; }';
const VERT = `varying vec2 vUv; varying vec3 vW; ${VOR} void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = vorn(w); }`;
const FRAG = `varying vec2 vUv; varying vec3 vW; uniform sampler2D tInk; uniform vec3 uCam, uDir, uTint; uniform float uLevel, uT, uWeit, uK, uGrund;
  void main(){ vec3 v = vW - uCam; float d = length(v), c = dot(v / d, uDir), k = max(smoothstep(0.80, 0.955, c), uWeit) * smoothstep(12.0 + 5.0 * uWeit, 6.5 + 9.0 * uWeit, d) * uLevel * uK; if (k < 0.004) discard;
    float a = texture2D(tInk, vUv).a, s = 0.88 + 0.12 * sin(uT * 1.7 + vW.x * 2.3 + vW.y * 3.1); vec3 col = mix(uTint, vec3(0.85, 1.0, 1.0), smoothstep(0.55, 1.0, a) * 0.75) * 1.5; vec2 e = smoothstep(0.0, 0.05, min(vUv, 1.0 - vUv)); gl_FragColor = vec4(col * min(1.0, a * k * s), uGrund * e.x * e.y * min(1.0, k)); }`; // Schrift leuchtet dazu, uGrund dunkelt die Wand dahinter ab: So liest man sie auch auf hellem Stein

// ---- Eigene Zeichnungen, die übrigen Hilfen stehen in zeichen.js
const claw = (x, cx, cy, s, a) => { x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath(); for (const b of [-0.6, 0, 0.6]) { x.moveTo(0, 0); x.lineTo(Math.sin(b) * s, -Math.cos(b) * s); } x.moveTo(0, 0); x.lineTo(0, s * 0.6); x.stroke(); x.restore(); };
const envelope = (x, cx, cy, w, open) => { const h = w * 0.62; x.strokeRect(cx - w / 2, cy - h / 2, w, h); x.beginPath(); x.moveTo(cx - w / 2, cy - h / 2); x.lineTo(cx, cy + (open ? -h * 1.05 : h * 0.12)); x.lineTo(cx + w / 2, cy - h / 2); x.stroke(); };

// ---- Botenzeichen in der Burg: Wege und Geschichten, nie Lösungen. [x, y, z, ry, Breite, Bildmaß, Zeichnung, rx?]
const under = (text, art, ty = 0.74, size = 66) => (x, w, h) => { pen(x, 7); art(x, w, h); handText(x, text, w / 2, h * ty, size, w * 0.94); };
export const SIGNS = [
  { id: 'wege', x: -3.85, y: 2.35, z: -9.485, ry: 0, w: 2.7, W: 768, H: 400, draw: (x, w, h) => { pen(x, 8); corvus(x, w / 2 - 10, h * 0.36, 62); arrow(x, w * 0.33, h * 0.34, w * 0.1, h * 0.34, 28); arrow(x, w * 0.67, h * 0.34, w * 0.9, h * 0.34, 28); handText(x, 'Eule', w * 0.2, h * 0.16, 56, 200); handText(x, 'Mond', w * 0.8, h * 0.16, 56, 200); handText(x, 'Jeder Weg hat sein Wappen.\nBoten lesen auch im Dunkeln.', w / 2, h * 0.79, 62, w * 0.94); } },
  { id: 'aussen', x: 4.5, y: 1.35, z: 31.45, ry: 0, w: 2.5, W: 768, H: 340, draw: under('Zur Höhle: Weg nach Westen.\nOhne Wappen ein kurzer Ausflug.', (x, w, h) => { arrow(x, w * 0.78, h * 0.24, w * 0.24, h * 0.24, 34, 0.1); }, 0.68) },
  { id: 'brief', x: -25.3, y: 2.0, z: 13.485, ry: N, w: 2.3, W: 768, H: 420, draw: under('Dreimal versiegelt.\nViermal geöffnet.', (x, w, h) => { envelope(x, w * 0.3, h * 0.28, 150); envelope(x, w * 0.68, h * 0.33, 150, true); }, 0.77, 70) },
  { id: 'kette', x: -31.4, y: 2.5, z: -11.485, ry: 0, w: 2.2, W: 768, H: 330, draw: under('Hinter der Kette:\nEmils Gewölbe', (x, w, h) => { arrow(x, w * 0.8, h * 0.24, w * 0.2, h * 0.24, 34, -0.08); }, 0.7, 72) },
  { id: 'brunnen', x: -45.485, y: 1.9, z: 18.6, ry: EAST, w: 1.9, W: 640, H: 400, draw: under('Unten ist es trocken.\nMeistens.', (x, w, h) => { x.beginPath(); let a = w * 0.3, b = h * 0.12; x.moveTo(a, b); for (let i = 0; i < 4; i++) { x.lineTo((a += 44), b); x.lineTo(a, (b += 36)); } x.stroke(); arrow(x, w * 0.68, h * 0.12, w * 0.8, h * 0.44, 26); }, 0.76) },
  { id: 'zaehlung', x: -34.485, y: 2.1, z: -15.2, ry: EAST, w: 2.0, W: 700, H: 400, draw: under('Briefe getragen: 211\nUngeöffnet: 0', (x, w, h) => { for (let k = 0; k < 4; k++) { const o = w * (0.2 + k * 0.17); x.beginPath(); for (let i = 0; i < 4; i++) { x.moveTo(o + i * 18, h * 0.12); x.lineTo(o + i * 18 - 4, h * 0.4); } x.moveTo(o - 14, h * 0.36); x.lineTo(o + 66, h * 0.16); x.stroke(); } }, 0.72, 72) },
  { id: 'zehen', x: 9.485, y: 2.1, z: -28.7, ry: W, w: 2.3, W: 768, H: 420, draw: under('Zehn Finger, darum zehn Ziffern.\nEin Rabe hat acht Zehen.', (x, w, h) => { claw(x, w * 0.36, h * 0.32, 78, -0.12); claw(x, w * 0.62, h * 0.32, 78, 0.12); }, 0.78) },
  { id: 'feuer', x: 20.8, y: 2.2, z: -14.515, ry: N, w: 2.4, W: 768, H: 400, draw: under('Feuer an, Feuer aus.\nMehr braucht eine Nachricht nicht.', (x, w, h) => { for (let i = 0; i < 5; i++) { const cx = w * (0.22 + i * 0.14), on = [1, 0, 1, 1, 0][i]; x.beginPath(); x.moveTo(cx - 24, h * 0.36); x.lineTo(cx + 24, h * 0.36); x.lineTo(cx + 12, h * 0.44); x.lineTo(cx - 12, h * 0.44); x.closePath(); x.stroke(); if (on) { x.beginPath(); x.moveTo(cx, h * 0.08); x.quadraticCurveTo(cx + 26, h * 0.24, cx, h * 0.33); x.quadraticCurveTo(cx - 26, h * 0.24, cx, h * 0.08); x.fill(); } } }, 0.76) },
  { id: 'turm', polar: [1.05, 9.27], y: 1.95, w: 1.35, W: 600, H: 480, draw: under('Hinauf.\nNicht zählen, rechnen.', (x, w, h) => { x.beginPath(); for (let a = 0; a < 15; a += 0.2) { const r = 86 - a * 3.4; x[a ? 'lineTo' : 'moveTo'](w * 0.4 + Math.cos(a) * r, h * 0.4 + Math.sin(a) * r * 0.32 - a * 10); } x.stroke(); arrow(x, w * 0.72, h * 0.48, w * 0.72, h * 0.12, 30); }, 0.76, 64) },
  { id: 'anna', x: 21.6, y: 2.1, z: -9.485, ry: 0, w: 2.3, W: 768, H: 380, draw: under('Anna sagte: Trau nur dem,\nwas du nachprüfen kannst.', (x, w, h) => { const cx = w / 2, cy = h * 0.25; x.beginPath(); x.moveTo(cx - 70, cy + 40); x.lineTo(cx - 78, cy - 34); x.lineTo(cx - 34, cy + 4); x.lineTo(cx, cy - 52); x.lineTo(cx + 34, cy + 4); x.lineTo(cx + 78, cy - 34); x.lineTo(cx + 70, cy + 40); x.closePath(); x.stroke(); }, 0.72) },
  { id: 'mitte', x: 42.515, y: -4.9, z: 3.4, ry: EAST, w: 2.0, W: 700, H: 380, draw: under('Hier saß er.\nGenau in der Mitte.', (x, w, h) => { for (const k of [0.16, 0.5, 0.84]) { x.beginPath(); x.arc(w * k, h * 0.2, 26, 0, 7); x[k === 0.5 ? 'fill' : 'stroke'](); x.beginPath(); x.arc(w * k, h * 0.46, 46, PI, 0); x[k === 0.5 ? 'fill' : 'stroke'](); } x.setLineDash([14, 16]); x.beginPath(); x.moveTo(w * 0.24, h * 0.32); x.lineTo(w * 0.41, h * 0.32); x.moveTo(w * 0.59, h * 0.32); x.lineTo(w * 0.76, h * 0.32); x.stroke(); x.setLineDash([]); }, 0.77, 70) },
  { id: 'unterschrift', x: 81.485, y: -4.9, z: -2.75, ry: W, w: 1.55, W: 600, H: 440, draw: under('Eine Unterschrift\nist nicht geheim.\nDas ist ihr Sinn.', (x, w, h) => { x.beginPath(); x.moveTo(w * 0.2, h * 0.24); x.bezierCurveTo(w * 0.3, -10, w * 0.34, h * 0.4, w * 0.44, h * 0.18); x.bezierCurveTo(w * 0.52, h * 0.02, w * 0.5, h * 0.38, w * 0.62, h * 0.2); x.bezierCurveTo(w * 0.7, h * 0.08, w * 0.72, h * 0.3, w * 0.84, h * 0.18); x.moveTo(w * 0.24, h * 0.34); x.lineTo(w * 0.8, h * 0.31); x.stroke(); }, 0.7, 62) },
  { id: 'strand', x: -96, y: 0.075, z: 55.5, ry: 0, rx: -PI / 2, w: 2.4, W: 640, H: 720, draw: (x, w, h) => { pen(x, 9); for (let i = 0; i < 6; i++) claw(x, w * (0.5 + (i % 2 ? 0.09 : -0.09)), h * (0.86 - i * 0.1), 44, PI); handText(x, 'zum Wasser', w / 2, h * 0.12, 84, w * 0.9); } },
];

export function createGhostlight({ scene, E, camera, audio }) {
  const plane = new THREE.PlaneGeometry(1, 1), fwd = new THREE.Vector3(), v3 = new THREE.Vector3(), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; let on = false, scan = 0; const felder = new Map(), BRUCH = 0.6;
  const G = {
    level: 0, inks: [], weit: 0, fest: false, get licht() { return on; }, // fest: Prüfung (cc.leucht), überall weit
    an(v) { v = !!v; if (v !== on) { on = v; audio.play(on ? 'ghost_on' : 'ghost_off'); } },
    addInk({ x, y, z, ry = 0, rx = 0, rz = 0, w = 1, h, W: tw = 512, H: th = 256, draw, parent, color = 0x3aa6ff, grund = 0, onSeen, id }) {
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, tInk: { value: blank }, uTint: { value: new THREE.Color(color) }, uK: { value: 1 }, uGrund: { value: grund } } }), m = new THREE.Mesh(plane, mat); m.scale.set(w, h || w * th / tw, 1); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); m.visible = false; m.userData.dyn = true; m.raycast = () => {}; (parent || scene).add(m); m.updateWorldMatrix(true, false); let cv = null;
      const ink = { id, mesh: m, pos: m.getWorldPosition(new THREE.Vector3()), n: new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld), draw, onSeen, look: 0, seen: false, k: mat.uniforms.uK, haengt: !!parent,
        paint() { if (ink.done) return; ink.done = true; const erst = !cv; if (erst) { cv = document.createElement('canvas'); cv.width = tw; cv.height = th; } const g = cv.getContext('2d'); g.clearRect(0, 0, tw, th); g.save(); g.shadowColor = '#fff'; g.shadowBlur = tw * 0.014; ink.draw(g, tw, th); g.restore(); if (erst) { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; mat.uniforms.tInk.value = t; } else mat.uniforms.tInk.value.needsUpdate = true; },
        neu(d) { ink.draw = d; ink.done = false; }, weg() { m.removeFromParent(); G.inks.splice(G.inks.indexOf(ink), 1); if (cv) mat.uniforms.tInk.value.dispose(); mat.dispose(); } }; G.inks.push(ink); return ink;
    },
    felder(id, l, parent) {
      const alt = felder.get(id); if (!l) { if (alt) { alt.inks.forEach(i => i.weg()); felder.delete(id); } return; } if (alt && alt.l === l) return; if (alt) G.felder(id, null);
      const b = l.b || 1, h = b * 0.625, e = new THREE.Euler(l.rx || 0, l.ry || 0, 0, 'YXZ'), inks = [0, 1].map(k => { v3.set(l.unter ? 0 : k * (b + 0.06), l.unter ? -k * (h + 0.06) : 0, 0).applyEuler(e); return G.addInk({ x: l.ort[0] + v3.x, y: l.ort[1] + v3.y, z: l.ort[2] + v3.z, ry: l.ry || 0, rx: l.rx || 0, w: b, h, W: 512, H: 320, parent: l.an === 'welt' ? undefined : parent, grund: 0.88, draw() {} }); });
      inks.forEach((i, k) => Object.assign(i, { id: 'tipp:' + id, stufe: k + 1, was: '', tip: (x, w, hh) => tippfeld(x, w, hh, { stufe: k + 1, text: l.text?.[k], bild: l.bild?.[k] }), siegel: (rest, riss) => (x, w, hh) => tippsiegel(x, w, hh, { stufe: k + 1, rest, riss }) })); felder.set(id, { l, inks });
    },
    feldVon: id => felder.get(id)?.inks || [],
    tipp(id, stufe, zustand, rest = null) {
      const i = felder.get(id)?.inks[stufe - 1]; if (!i) return; const was = zustand === 'frei' ? 'frei' : 'siegel' + (rest === null ? '' : rest < 60 ? 0 : Math.ceil(rest / 60)); if (i.was === was) return; const vor = i.was; i.was = was;
      if (was !== 'frei') { i.bruch = undefined; i.k.value = 1; i.neu(i.siegel(rest)); } else if (vor && i.mesh.visible) { i.bruch = 0; i.neu(i.siegel(null, true)); audio.play('seal', { vol: 0.6 }); } else i.neu(i.tip);
    },
    seen: id => !!G.inks.find(i => i.id === id)?.seen, // Zustand für Tests und Erzählung
    update(dt, t, { weit = 0, aus = false } = {}) {
      const want = on && !aus; G.level += ((want ? 1 : 0) - G.level) * (1 - Math.exp(-dt * (want ? 7 : 5))); if (G.level < 0.002) G.level = 0; G.weit += ((G.fest ? 1 : weit) - G.weit) * Math.min(1, dt * 6);
      U.uLevel.value = G.level; U.uWeit.value = G.weit; U.uT.value = t; camera.getWorldPosition(U.uCam.value); camera.getWorldDirection(fwd); U.uDir.value.copy(fwd); scan -= dt; const chk = scan < 0, R = 13 + 4 * G.weit; if (chk) scan = 0.15;
      for (const i of G.inks) { if (i.haengt && chk) { i.mesh.updateWorldMatrix(true, false); i.mesh.getWorldPosition(i.pos); } const d = i.pos.distanceTo(U.uCam.value);
        if (i.bruch !== undefined) { const v = i.bruch / BRUCH; i.bruch += dt; const n = i.bruch / BRUCH; if (v < 0.5 && n >= 0.5) i.neu(i.tip); i.k.value = n >= 1 ? 1 : n < 0.5 ? 1 + n * 2.4 : (n - 0.5) * 2; if (n >= 1) i.bruch = undefined; }
        if (d < R && !i.done && (G.level > 0.02 || (chk && G.painted !== t))) { i.paint(); G.painted = t; } i.mesh.visible = G.level > 0.01 && d < R;
        if (!chk || !i.mesh.visible || i.seen || d > 8.5 || G.level < 0.5) continue; const c = (i.pos.x - U.uCam.value.x) * fwd.x + (i.pos.y - U.uCam.value.y) * fwd.y + (i.pos.z - U.uCam.value.z) * fwd.z; i.look = c / d > 0.9 && clear(E, U.uCam.value, i.pos.clone().addScaledVector(i.n, 0.2)) ? i.look + 0.15 : 0; if (i.look >= 0.4) { i.seen = true; i.onSeen && i.onSeen(i); } }
    },
  };
  for (const s of SIGNS) { const o = { ...s }; if (s.polar) { const [a, r] = s.polar; o.x = Math.sin(a) * r; o.z = -42.5 + Math.cos(a) * r; o.ry = a + PI; } G.addInk(o); }
  E.ghostlight = G; return G; // auch für Siegel, Lauscher und Erzählung erreichbar
}
