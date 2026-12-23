// Feuer, Funken, Rauch, Staub und Effekt-Stöße. Alles in drei Zeichenaufrufen, die Bewegung rechnet die Grafikkarte.
// createFx({ scene, camera, E, Q }) -> { update(dt, t, { zone, flash }), burst(art, position, opts), flames }
//
// Flammen: E.flames = [{ x, y, z, s, owner, color, on }]
//   x, y, z  Fußpunkt der Flamme (Weltkoordinaten) · s  Größe, 1 = 0,42 m hoch (Fackel etwa 1,2, Kerze 0,3) · h  statt s: Höhe in Metern
//   owner    Objekt, das zur Flamme gehört: ist es unsichtbar, geht die Flamme aus · on: false löscht sie von Hand (weich)
//   color    Farbe (THREE.Color oder Zahl), ohne Angabe Feuer · smoke: false ohne Rauch und Funken
//   Alte Einträge { m: Kegelnetz } werden ebenfalls verstanden, der Kegel wird versteckt.
// burst(art, pos, { color, scale, dir, floor }): unlock | dust | magic | water | embers | confetti | chain | smoke
import * as THREE from 'three';
import { visibleChain } from './lights.js';

// Flammenbild: flame(p, zeit, zufall, farbton) mit p.x −1…1 und p.y 0…1. Liefert vormultiplizierte Farbe. Auch von viewmodel.js benutzt.
export const FLAME_GLSL = `
  float fh(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + 1.0), f.x), f.y); }
  float tongue(vec2 p, float cx, float w, float h){ float y = p.y / h, r = sqrt(clamp(y * 1.6 + 0.12, 0.0, 1.0)) * pow(clamp(1.0 - y, 0.0, 1.0), 0.8) * w; return (y < -0.08 ? -1.0 : 1.0) * r - abs(p.x - cx); }
  // s ≥ 1: Kerze, nur eine ruhige Zunge
  vec4 flame(vec2 p, float t, float s, vec3 tint){
    if (s >= 1.0) { p.x = p.x * 1.55 + (fn(vec2(s * 17.0, p.y * 1.5 - t * 0.9)) - 0.5) * 0.5 * max(p.y, 0.0); float q = p.y, k = tongue(p, 0.0, 0.62, 0.92 + 0.05 * sin(t * 2.0 + s * 40.0)), g = smoothstep(0.12, 0.34, k + 0.06 - q * 0.12), e = smoothstep(0.0, 0.07, k) * smoothstep(-0.06, 0.05, q); vec3 c = mix(tint * vec3(1.5, 1.3, 1.1), mix(tint, vec3(1.0, 0.88, 0.6), 0.75) * 2.0, g); c = mix(c, tint * 0.3 + vec3(0.03, 0.08, 0.24), smoothstep(0.2, 0.0, q) * 0.8); return vec4(c * e, e * 0.85); }
    float y = max(p.y, 0.0);
    p.x += (fn(vec2(s * 17.0, y * 2.2 - t * 1.7)) - 0.5) * 0.95 * y + (fn(vec2(p.x * 2.4 + s * 9.0, y * 5.0 - t * 3.1)) - 0.5) * 0.42 * y;
    float a = 0.86 + 0.14 * sin(t * 2.3 + s * 40.0), b = 0.5 + 0.17 * sin(t * 3.1 + s * 70.0), c = 0.46 + 0.17 * sin(t * 2.7 + s * 110.0);
    float d = tongue(p, 0.0, 0.62, a); d = max(d, tongue(p, -0.3 - 0.12 * y, 0.36, b)); d = max(d, tongue(p, 0.31 + 0.1 * y, 0.34, c));
    vec2 q = p - vec2(0.16 * sin(s * 50.0 + floor(t * 1.1 + s * 7.0) * 2.4), a * 0.8 + 0.3 * fract(t * 1.1 + s * 7.0)); d = max(d, 0.075 * (1.0 - fract(t * 1.1 + s * 7.0)) - length(q * vec2(1.3, 0.7))); // abgelöstes Flämmchen
    float body = smoothstep(0.0, 0.045, d), mid = smoothstep(0.1, 0.17, d + 0.05 - y * 0.1), core = smoothstep(0.22, 0.33, d + 0.05 - y * 0.26);
    vec3 deep = tint * tint * 0.95, col = mix(deep, tint * vec3(1.65, 1.35, 1.1), mid); col = mix(col, mix(tint, mix(vec3(1.0, 0.86, 0.55), vec3(0.5, 0.82, 1.0), smoothstep(0.0, 0.4, tint.b - tint.r)), 0.7) * 2.1, core);
    col = mix(col, tint * 0.45 + vec3(0.03, 0.07, 0.2), smoothstep(0.13, 0.0, y) * (1.0 - core * 0.8) * 0.8);
    float al = body * (0.62 + 0.38 * mid) * smoothstep(-0.06, 0.05, p.y);
    return vec4(col * al, al * 0.93); }`;
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'; // damit es auch ohne Nachbearbeitung stimmt
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const FIRE = new THREE.Color(1, 0.46, 0.13), GOLD = new THREE.Color(1, 0.58, 0.16);
// Arten im Teilchen-Shader
const K = { halo: 0, sparkLoop: 1, smokeLoop: 2, mote: 10, spark: 11, puff: 12, drop: 13, leaf: 14, ring: 15, link: 16, ember: 17, flash: 18, grit: 19 };

function instanced(cap, attrs) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [k, n] of Object.entries(attrs)) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; return g;
}

export function createFx({ scene, camera, E, Q }) {
  E.useFlameShader = true; let time = 0;
  const uTime = { value: 0 }, uFog = { value: 0.014 };
  // ---------------------------------------------------------------- Flammen
  const flameMat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: { uTime, uFog },
    vertexShader: `attribute vec4 iP; attribute vec4 iC; attribute float iS; varying vec2 vP; varying vec3 vC; varying float vS, vA; uniform float uFog;
      void main(){ vec3 c = iP.xyz, toC = cameraPosition - c; float d = length(toC), h = iP.w * (0.25 + 0.75 * iC.a); toC /= max(d, 1e-3);
        vec3 r = cross(vec3(0.0, 1.0, 0.0), toC); r = length(r) < 0.05 ? vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) : normalize(r);
        vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.3));
        vP = vec2(position.x * 2.0, (position.y + 0.5) * 1.4 - 0.1); vC = iC.rgb; vS = iS; float f = uFog * d; vA = iC.a * exp(-f * f * 0.6);
        vec3 w = c + r * vP.x * h * 0.5 + up * vP.y * h + toC * min(h * 0.12, d * 0.3);
        gl_Position = iC.a < 0.01 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float uTime; varying vec2 vP; varying vec3 vC; varying float vS, vA; ${FLAME_GLSL}
      void main(){ vec4 f = flame(vP, uTime * 0.8 + vS * 31.0, vS, vC); if (f.a < 0.004) discard; gl_FragColor = f * vA; ${OUT} }` });
  // ---------------------------------------------------------------- Teilchen (Lichthof, Funken, Rauch und alle Stöße)
  const partMat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: { uTime, uFog },
    vertexShader: `attribute vec4 iP, iV, iC, iT; attribute vec2 iE; varying vec2 vP; varying vec4 vC; varying float vK, vX; uniform float uTime, uFog;
      // iP: Ort, Größe · iV: Geschwindigkeit, Bremsung · iC: Farbe, Art · iT: Beginn, Dauer, Zufall, Fallbeschleunigung · iE: an, Bodenhöhe
      void main(){ float k = iC.a, sd = iT.z, life = iT.y, size = iP.w, a = 1.0, st = 1.0, rot = 0.0; vec3 p = iP.xyz, v = iV.xyz; vec2 e = vec2(1.0); vK = k; vX = sd; vP = position.xy * 2.0; vec3 col = iC.rgb;
        float age = k < 5.0 ? fract(uTime / life + sd) * life : uTime - iT.x, n = age / life; bool dead = iE.x < 0.01 || age < 0.0 || n > 1.0;
        float d0 = distance(cameraPosition, p); vec3 toC = (cameraPosition - p) / max(d0, 1e-3);
        if (k < 0.5) { a = (0.9 + 0.1 * sin(uTime * 3.1 + sd * 40.0)) * smoothstep(0.4, 2.2, d0); p += toC * min(size * 0.3, d0 * 0.4); }
        else if (k < 1.5) { float s2 = fract(sd * 91.7 + floor(uTime / life + sd) * 0.37); p += vec3(sin(age * 3.0 + s2 * 40.0) * 0.10 + (s2 - 0.5) * 0.35 * n, v.y * age, cos(age * 2.6 + s2 * 60.0) * 0.10 + (fract(s2 * 7.3) - 0.5) * 0.35 * n) * iV.w; a = step(s2, 0.62) * smoothstep(0.0, 0.08, n) * (1.0 - n * n); if (d0 > 26.0) dead = true; }
        else if (k < 2.5) { p += vec3(sin(age * 0.7 + sd * 30.0) * 0.12 * n + 0.22 * n * n, v.y * age, 0.1 * n) * iV.w; size *= 0.45 + 1.5 * n; a = smoothstep(0.0, 0.25, n) * (1.0 - n) * (1.0 - n); rot = sd * 6.0 + age * 0.25; if (d0 > 26.0) dead = true; }
        else { float dr = max(iV.w, 0.001), ex = 1.0 - exp(-dr * age); vec3 vt = v * exp(-dr * age) - vec3(0.0, iT.w * (dr > 1.0 ? (1.0 - exp(-dr * age)) / dr : age), 0.0);
          p += v * ex / dr - vec3(0.0, iT.w * (dr > 1.0 ? (age - ex / dr) / dr : 0.5 * age * age), 0.0);
          bool flr = p.y < iE.y; 
          if (k < 10.5) { p.x += sin(age * 2.2 + sd * 50.0) * 0.12; p.z += cos(age * 1.9 + sd * 70.0) * 0.12; a = sin(3.1416 * sqrt(n)); size *= 1.0 - 0.6 * n; }
          else if (k < 11.5 || (k > 12.5 && k < 13.5)) { vec2 vv = (viewMatrix * vec4(vt, 0.0)).xy; float l = length(vv); rot = atan(vv.y, vv.x) - 1.5708; st = 1.0 + min(l * (k < 12.0 ? 0.9 : 0.35), 5.0); a = 1.0 - n * n; if (flr) dead = k > 12.0; if (flr) { p.y = iE.y; st = 1.0; } }
          else if (k < 12.5) { size *= 0.5 + 1.7 * sqrt(n); a = smoothstep(0.0, 0.08, n) * (1.0 - n) * (1.0 - n); rot = sd * 6.0 + age * (sd - 0.5); }
          else if (k < 14.5) { p.x += sin(age * 2.6 + sd * 50.0) * 0.16; p.z += cos(age * 2.1 + sd * 30.0) * 0.16; if (flr) p.y = iE.y; float fl = flr ? 0.8 : age * (3.0 + 4.0 * sd) + sd * 30.0; rot = sd * 20.0 + (flr ? 0.0 : age * 1.7); e = vec2(1.0, max(abs(cos(fl)), 0.12)); col *= 0.45 + 1.7 * pow(abs(cos(fl + 0.5)), 6.0); a = smoothstep(1.0, 0.8, n); }
          else if (k < 15.5) { size *= 0.1 + 0.9 * (1.0 - pow(1.0 - n, 3.0)); a = pow(1.0 - n, 1.6); p += toC * 0.15; }
          else if (k < 16.5) { rot = sd * 9.0 + (flr ? 0.0 : age * 9.0 * (sd - 0.5)); if (flr) p.y = iE.y; e = vec2(0.62, 1.0); a = smoothstep(1.0, 0.75, n); }
          else if (k < 17.5) { p.x += sin(age * 3.1 + sd * 50.0) * 0.09; p.z += cos(age * 2.7 + sd * 70.0) * 0.09; a = smoothstep(0.0, 0.1, n) * (1.0 - n) * (0.75 + 0.25 * sin(age * 13.0 + sd * 40.0)); }
          else if (k < 18.5) { a = pow(1.0 - n, 2.0); p += toC * 0.2; }
          else { if (flr) p.y = iE.y; rot = sd * 20.0 + (flr ? 0.0 : age * 8.0); a = smoothstep(1.0, 0.7, n); } }
        float f = uFog * d0; a *= iE.x * exp(-f * f * 0.6); vC = vec4(col, a); if (dead) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        vec2 q = position.xy * e * vec2(1.0, st) * size; float c = cos(rot), s = sin(rot); q = mat2(c, s, -s, c) * q;
        vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += q; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vP; varying vec4 vC; varying float vK, vX;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.7, 78.2))) * 4375.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
      void main(){ float r = length(vP), g = max(0.0, 1.0 - r), a = 0.0, solid = 0.0; vec3 c = vC.rgb;
        if (vK < 0.5) { a = g * g * g * 0.26 + pow(g, 6.0) * 0.12; }
        else if (vK < 1.5 || (vK > 16.5 && vK < 17.5)) { a = smoothstep(0.0, 0.7, g) * 2.6; c = mix(c, vec3(1.0, 0.85, 0.55), g * 0.6); }
        else if (vK < 2.5 || (vK > 11.5 && vK < 12.5)) { float n = ns(vP * 1.9 + vX * 40.0) * 0.65 + ns(vP * 4.1 - vX * 20.0) * 0.35; a = smoothstep(0.05, 0.75, g * (0.55 + n)) * (vK < 3.0 ? 0.16 : 0.5); solid = 1.0; }
        else if (vK < 10.5) { a = g * g * 1.1 + pow(g, 8.0) * 3.0; }
        else if (vK < 11.5) { a = smoothstep(1.0, 0.0, abs(vP.x)) * smoothstep(1.0, 0.1, abs(vP.y)) * 2.8; c = mix(c, vec3(1.0, 0.9, 0.65), g * 0.7); }
        else if (vK < 13.5) { a = smoothstep(1.0, 0.55, r) * 0.55; c *= 0.7 + 1.6 * smoothstep(0.5, 0.0, length(vP - vec2(-0.2, 0.35))); solid = 0.6; }
        else if (vK < 14.5) { a = step(abs(vP.x) + abs(vP.y) * 0.75 + 0.18 * sin(vP.y * 5.0 + vX * 20.0), 0.9); solid = 1.0; }
        else if (vK < 15.5) { a = smoothstep(0.075, 0.0, abs(r - 0.88)) * 0.75 + smoothstep(0.4, 0.0, abs(r - 0.6)) * 0.07; }
        else if (vK < 16.5) { a = step(abs(length(vec2(vP.x, sign(vP.y) * max(abs(vP.y) - 0.35, 0.0)) ) - 0.45), 0.17); c *= 0.5 + 0.9 * step(0.0, vP.x + vP.y); solid = 1.0; }
        else if (vK < 18.5) { a = g * g * 1.2; }
        else { a = step(max(abs(vP.x), abs(vP.y) * 1.3) + 0.3 * abs(vP.x + vP.y), 0.85); c *= 0.6 + 0.6 * step(vP.x, vP.y); solid = 1.0; }
        a *= vC.a; if (a < 0.003) discard; gl_FragColor = vec4(c * a, clamp(a * solid, 0.0, 1.0)); ${OUT} }` });
  const PART = { iP: 4, iV: 4, iC: 4, iT: 4, iE: 2 };
  const mk = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.userData.dyn = true; o.userData.noAO = true; o.raycast = () => {}; scene.add(o); return o; };
  const nSpark = Math.round(9 * Q.fire), nSmoke = Math.round(4 * Q.fire), PER = 1 + nSpark + nSmoke;
  let flames = null, loops = null, cap = 0, info = [];
  function parse(f) {
    if (f.x === undefined && f.m) { // alter Kegel: Mitte und Höhe ablesen, Kegel verstecken
      const m = f.m, v = new THREE.Vector3(), H = m.geometry.parameters?.height || 0.34; m.scale.set(1, 1, 1); m.updateWorldMatrix(true, false); m.getWorldPosition(v); m.visible = false; m.userData.flameShader = true;
      return { f, x: v.x, y: v.y - H * 0.5, z: v.z, h: H < 0.3 ? 0.34 : H * 1.7, owner: m.parent && m.parent !== scene ? m.parent : null };
    }
    if (f.m) { f.m.visible = false; }
    return { f, x: f.x, y: f.y, z: f.z, h: f.h || 0.42 * (f.s ?? 1), owner: f.owner };
  }
  const colorOf = f => (f.color === undefined || f.color === null ? FIRE : f.color.isColor ? f.color : new THREE.Color(f.color));
  function rebuild() {
    const L = E.flames, n = L.length; if (n > cap) { cap = n + 24; for (const o of [flames, loops]) if (o) { o.geometry.dispose(); o.removeFromParent(); } flames = mk(instanced(cap, { iP: 4, iC: 4, iS: 1 }), flameMat, 12); loops = mk(instanced(cap * PER, PART), partMat, 11); }
    const old = new Map(info.map(i => [i.f, i])); info = L.map(f => { const o = old.get(f), i = o || parse(f); if (!o) { i.on = -1; i.seed = f.seed ?? Math.abs(Math.sin(i.x * 12.9 + i.z * 78.2 + i.y * 3.1) * 43758.5) % 1; } return i; });
    info.forEach(write); flames.geometry.instanceCount = n; loops.geometry.instanceCount = n * PER;
  }
  function write(i, n) { // alle Werte einer Flamme in die Puffer schreiben
    const c = colorOf(i.f), F = flames.geometry.attributes, A = loops.geometry.attributes, on = Math.max(i.on, 0), rich = i.f.smoke === false || i.h < 0.2 ? 0 : 1, small = Math.min(1, i.h / 0.45);
    F.iP.setXYZW(n, i.x, i.y, i.z, i.h); F.iC.setXYZW(n, c.r, c.g, c.b, on); F.iS.setX(n, i.seed + (i.h < 0.2 ? 1 : 0));
    for (let k = 0; k < PER; k++) { const q = n * PER + k, r = (i.seed * 7.13 + k * 0.6180339) % 1;
      if (k === 0) { A.iP.setXYZW(q, i.x, i.y + i.h * 0.42, i.z, Math.min(i.h * 4.6, 1.1 + i.h * 1.8)); A.iV.setXYZW(q, 0, 0, 0, 0); A.iC.setXYZW(q, c.r, c.g, c.b, K.halo); A.iT.setXYZW(q, 0, 1, i.seed, 0); A.iE.setXY(q, on * (Q.bloom ? 0.9 : 0.5), 0); }
      else if (k <= nSpark) { A.iP.setXYZW(q, i.x, i.y + i.h * 0.45, i.z, 0.018 + 0.012 * r); A.iV.setXYZW(q, 0, 0.55 + 0.5 * r, 0, Math.max(0.6, i.h * 1.6)); A.iC.setXYZW(q, c.r, c.g, c.b, K.sparkLoop); A.iT.setXYZW(q, 0, 1.3 + 1.3 * r, r, 0); A.iE.setXY(q, on * rich, 0); }
      else { A.iP.setXYZW(q, i.x, i.y + i.h * 0.85, i.z, i.h * 0.75); A.iV.setXYZW(q, 0, 0.34 + 0.1 * r, 0, Math.max(0.7, i.h * 1.5)); A.iC.setXYZW(q, 0.1 + c.r * 0.05, 0.1 + c.g * 0.05, 0.115 + c.b * 0.05, K.smokeLoop); A.iT.setXYZW(q, 0, 3.6 + r, (k * 0.25 + i.seed) % 1, 0); A.iE.setXY(q, on * rich * small, 0); } }
    for (const a of [F.iP, F.iC, F.iS, A.iP, A.iV, A.iC, A.iT, A.iE]) a.needsUpdate = true;
  }
  function updateFlames(dt) {
    if (!info.length || info.length !== E.flames.length) { if (!E.flames.length) return; rebuild(); }
    for (let n = 0; n < info.length; n++) { const i = info[n], f = i.f, tgt = f.on === false || f.s === 0 || (i.owner && !visibleChain(i.owner)) ? 0 : 1; let dirty = false;
      if (i.on < 0) { i.on = tgt; dirty = true; } else if (i.on !== tgt) { i.on += (tgt - i.on) * Math.min(1, dt * 4); if (Math.abs(tgt - i.on) < 0.01) i.on = tgt; dirty = true; }
      if (f.x !== undefined && (f.x !== i.x || f.y !== i.y || f.z !== i.z || (f.h || 0.42 * (f.s ?? 1)) !== i.h && f.s !== 0)) { i.x = f.x; i.y = f.y; i.z = f.z; i.h = f.h || 0.42 * (f.s ?? 1); dirty = true; }
      const c = f.color, key = c === undefined || c === null ? 0 : c.isColor ? c.getHex() : c; if (i.ck !== key) { i.ck = key; dirty = true; }
      if (dirty) write(i, n); }
  }
  // ---------------------------------------------------------------- Stöße (Ringpuffer)
  const BN = Q.fire > 0.8 ? 640 : Q.fire > 0.5 ? 420 : 260, bursts = mk(instanced(BN, PART), partMat, 13); bursts.geometry.instanceCount = BN; let bi = 0, busy = 0; bursts.visible = false;
  const R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), c0 = new THREE.Color();
  function emit(kind, x, y, z, size, vx, vy, vz, drag, col, life, grav, floor, delay = 0, amt = 1) {
    if (!Q.bloom && (kind === K.flash || kind === K.ring)) amt *= 0.5; // ohne Nachbearbeitung addiert sich Licht stärker
    const A = bursts.geometry.attributes, n = bi; bi = (bi + 1) % BN;
    A.iP.setXYZW(n, x, y, z, size); A.iV.setXYZW(n, vx, vy, vz, drag); A.iC.setXYZW(n, col.r, col.g, col.b, kind); A.iT.setXYZW(n, time + delay, life, Math.random(), grav); A.iE.setXY(n, amt, floor);
    busy = Math.max(busy, time + delay + life);
  }
  // Helligkeit am Ort (Rauch, Staub und Kettenglieder leuchten nicht selbst)
  function litAt(p, out) { out.setRGB(0.16, 0.18, 0.24); for (const l of E.lightPool || []) { const d = l.position.distanceTo(p); if (l.intensity > 0 && d < l.distance) { const k = 0.09 * l.intensity * (1 - d / l.distance) / (1 + d); out.r += l.color.r * k; out.g += l.color.g * k; out.b += l.color.b * k; } } const d = Math.max(0, 1 - camera.position.distanceTo(p) / 9); out.r += 0.3 * d; out.g += 0.22 * d; out.b += 0.14 * d; out.r = Math.min(out.r, 1.1); out.g = Math.min(out.g, 1); out.b = Math.min(out.b, 0.95); return out; }
  const lit = new THREE.Color(), tmpP = new THREE.Vector3(), mul = (r, g, b) => c0.setRGB(lit.r * r, lit.g * g, lit.b * b);
  const ALIAS = { sparks: 'embers', coins: 'confetti', crest: 'magic' };
  const KINDS = {
    // Schloss geht auf: Lichtring, Goldfunken nach vorn oben, langsam sinkende Glut
    unlock(x, y, z, s, o, N, col) { const c = col || GOLD; emit(K.flash, x, y, z, 1.7 * s, 0, 0, 0, 0, c, 0.45, 0, -1e3, 0, 0.8); emit(K.ring, x, y, z, 2.2 * s, 0, 0, 0, 0, c, 0.8, 0, -1e3, 0, 0.8);
      for (let i = 0; i < N(34); i++) { const a = R(6.283), u = R(1.2, 3.4) * s; emit(K.spark, x, y, z, R(0.02, 0.04) * s, Math.cos(a) * u + o.dx * 1.5, Math.sin(a) * u * 0.8 + 1.2, Math.sin(a * 3 + 1) * u * 0.5 + o.dz * 1.5, 1.6, c, R(0.6, 1.3), 6, o.floor); }
      for (let i = 0; i < N(16); i++) emit(K.mote, x + R(-0.5, 0.5) * s, y + R(-0.4, 0.4) * s, z + R(-0.3, 0.3) * s, R(0.05, 0.11) * s, R(-0.3, 0.3), R(0.1, 0.7), R(-0.3, 0.3), 1, c, R(1.2, 2.6), -0.1, -1e3, R(0.35)); },
    dust(x, y, z, s, o, N, col) { const k = col || new THREE.Color(0.42, 0.38, 0.33); mul(k.r, k.g, k.b); const c = c0.clone();
      for (let i = 0; i < N(18); i++) { const a = R(6.283), u = R(0.4, 1.7) * s; emit(K.puff, x + Math.cos(a) * 0.2 * s, y + R(0.05, 0.35) * s, z + Math.sin(a) * 0.2 * s, R(0.45, 0.95) * s, Math.cos(a) * u, R(0.15, 0.8) * s, Math.sin(a) * u, 1.8, c, R(1.3, 2.8), -0.05, -1e3, R(0.12), 0.62); }
      for (let i = 0; i < N(14); i++) { const a = R(6.283), u = R(0.6, 2.2) * s; emit(K.grit, x, y + R(0.1, 0.4), z, R(0.025, 0.06) * s, Math.cos(a) * u, R(0.8, 2.6), Math.sin(a) * u, 0.4, c, R(1.2, 2), 9.8, o.floor); } },
    magic(x, y, z, s, o, N, col) { const c = col || new THREE.Color(0.42, 0.66, 1); emit(K.flash, x, y, z, 2 * s, 0, 0, 0, 0, c, 0.5, 0, -1e3, 0, 0.7); emit(K.ring, x, y, z, 2.6 * s, 0, 0, 0, 0, c, 0.9, 0, -1e3, 0, 0.7); emit(K.ring, x, y, z, 1.6 * s, 0, 0, 0, 0, c, 1.1, 0, -1e3, 0.12, 0.45);
      for (let i = 0; i < N(44); i++) { const a = i * 2.4, u = R(0.6, 1.8) * s, r = R(0.1, 0.5) * s; emit(K.mote, x + Math.cos(a) * r, y + R(-0.6, 0.6) * s, z + Math.sin(a) * r, R(0.05, 0.13) * s, Math.cos(a + 1.2) * u, R(0.3, 1.5), Math.sin(a + 1.2) * u, 1.6, c, R(1, 2.4), -0.3, -1e3, R(0.25)); } },
    water(x, y, z, s, o, N, col) { mul(0.55, 0.75, 0.95); const c = col || c0.clone().addScalar(0.08);
      for (let i = 0; i < N(46); i++) { const a = R(6.283), u = R(0.2, 1.5) * s; emit(K.drop, x + Math.cos(a) * 0.1, y, z + Math.sin(a) * 0.1, R(0.025, 0.055) * s, Math.cos(a) * u, R(1.8, 4) * Math.sqrt(s), Math.sin(a) * u, 0.15, c, 1.4, 9.8, o.floor, R(0.1)); }
      for (let i = 0; i < N(7); i++) { const a = R(6.283); emit(K.puff, x, y + 0.1, z, R(0.4, 0.7) * s, Math.cos(a) * 0.7, R(0.3, 0.9), Math.sin(a) * 0.7, 2, c, R(0.7, 1.3), 0.3, -1e3, 0, 0.45); } },
    embers(x, y, z, s, o, N, col) { const c = col || FIRE; emit(K.flash, x, y, z, 1.6 * s, 0, 0, 0, 0, c, 0.5, 0, -1e3, 0, 0.6);
      for (let i = 0; i < N(46); i++) { const a = R(6.283), u = R(0.1, 0.9) * s; emit(K.ember, x + Math.cos(a) * 0.15 * s, y + R(0.2), z + Math.sin(a) * 0.15 * s, R(0.022, 0.05) * s, Math.cos(a) * u, R(0.7, 2.4), Math.sin(a) * u, 1.1, c, R(1.2, 3), -0.35, -1e3, R(0.3)); } },
    // Goldblättchen
    confetti(x, y, z, s, o, N, col) { const c = col || GOLD; emit(K.flash, x, y, z, 1.8 * s, 0, 0, 0, 0, c, 0.6, 0, -1e3, 0, 0.5);
      for (let i = 0; i < N(96); i++) { const a = R(6.283), u = R(0.3, 2.2) * s; emit(K.leaf, x, y + R(0.2), z, R(0.05, 0.095) * Math.sqrt(s), Math.cos(a) * u, R(2.2, 5.2) * Math.sqrt(s), Math.sin(a) * u, 1.7, c, R(4, 7), 2.4, o.floor, R(0.25)); } },
    // Kette reißt: Funken, fallende Glieder, etwas Staub
    chain(x, y, z, s, o, N) { emit(K.flash, x, y, z, 0.9 * s, 0, 0, 0, 0, GOLD, 0.25, 0, -1e3, 0, 0.8); mul(0.3, 0.31, 0.35); const c = c0.clone();
      for (let i = 0; i < N(26); i++) { const a = R(6.283), u = R(0.8, 3.2) * s; emit(K.spark, x, y, z, R(0.014, 0.028) * s, Math.cos(a) * u + o.dx, R(-0.5, 2.4), Math.sin(a) * u + o.dz, 1.2, GOLD, R(0.4, 0.9), 8, o.floor); }
      for (let i = 0; i < Math.max(8, N(12)); i++) { const a = R(6.283), u = R(0.2, 1.3) * s; emit(K.link, x + R(-0.3, 0.3) * s, y + R(-0.2, 0.2) * s, z, R(0.09, 0.13) * s, Math.cos(a) * u + o.dx * 0.6, R(0.2, 1.8), Math.sin(a) * u + o.dz * 0.6, 0.2, c, R(2, 3), 9.8, o.floor); }
      mul(0.5, 0.47, 0.42); for (let i = 0; i < N(5); i++) emit(K.puff, x + R(-0.2, 0.2), y, z, R(0.4, 0.7) * s, R(-0.4, 0.4), R(0.1, 0.4), R(-0.4, 0.4), 1.5, c0.clone(), R(1, 2), 0, -1e3, 0.05, 0.6); },
    smoke(x, y, z, s, o, N, col) { const k = col || new THREE.Color(0.4, 0.42, 0.48); mul(k.r, k.g, k.b); const c = c0.clone(); for (let i = 0; i < N(16); i++) emit(K.puff, x + R(-0.25, 0.25) * s, y + R(0.3) * s, z + R(-0.25, 0.25) * s, R(0.5, 1) * s, R(-0.35, 0.35), R(0.3, 1.1), R(-0.35, 0.35), 1.1, c, R(1.6, 3.2), -0.1, -1e3, R(0.4), 0.8); },
  };
  function burst(kind, pos, opts = {}) {
    if (!pos) return; const p = tmpP.set(pos.x ?? pos[0], pos.y ?? pos[1], pos.z ?? pos[2]); litAt(p, lit); const col = opts.color === undefined ? null : opts.color.isColor ? opts.color : new THREE.Color(opts.color), s = opts.scale || 1;
    let floor = opts.floor; if (floor === undefined) { floor = E.floorAt ? E.floorAt(p.x, p.z, p.y) : -1e3; if (!(floor > -1e3) || floor > p.y) floor = p.y - 1.4; } floor += 0.03;
    const o = { dx: opts.dir ? opts.dir.x : 0, dz: opts.dir ? opts.dir.z : 0, floor }, N = n => Math.max(3, Math.round(n * (opts.amount || 1) * (0.35 + 0.65 * Q.fire)));
    (KINDS[kind] || KINDS[ALIAS[kind]] || KINDS.magic)(p.x, p.y, p.z, s, o, N, col); for (const a of Object.values(bursts.geometry.attributes)) if (a.isInstancedBufferAttribute) a.needsUpdate = true; bursts.visible = true;
  }
  // ---------------------------------------------------------------- Staub: nur dort zu sehen, wo Licht ist
  const LN = 6, dustN = Math.max(1, Q.dust), rndPos = new Float32Array(dustN * 3).map(() => Math.random()), dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(rndPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime, uCam: { value: new THREE.Vector3() }, uPx: { value: 700 }, uL: { value: Array.from({ length: LN }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: LN }, () => new THREE.Vector3()) } },
    vertexShader: `uniform float uTime, uPx; uniform vec3 uCam; uniform vec4 uL[${LN}]; uniform vec3 uLC[${LN}]; varying vec3 vC;
      void main(){ vec3 p = position; float R = 7.0; p += vec3(sin(uTime * 0.13 + p.y * 20.0) * 0.02 + uTime * 0.002, -uTime * 0.0035 * (0.4 + p.x), cos(uTime * 0.1 + p.x * 20.0) * 0.02);
        vec3 w = (fract(p - uCam / (2.0 * R)) - 0.5) * 2.0 * R + uCam; vC = vec3(0.0);
        for (int i = 0; i < ${LN}; i++) { float k = max(0.0, 1.0 - distance(w, uL[i].xyz) / uL[i].w); vC += uLC[i] * k * k; }
        vec4 mv = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z, px = (0.006 + 0.008 * fract(position.z * 7.0)) * uPx / max(d, 0.3);
        vC *= smoothstep(R, R * 0.5, d) * smoothstep(0.7, 2.2, d) * min(1.0, px * px * 0.5) * (0.55 + 0.45 * sin(uTime * 0.8 + position.x * 60.0)); if (vC.r + vC.g + vC.b < 0.01) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        gl_PointSize = clamp(px, 1.6, 7.0); }`,
    fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC * smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5)), 1.0); ${OUT} }` }));
  dust.frustumCulled = false; dust.visible = Q.dust > 0; dust.renderOrder = 10; dust.raycast = () => {}; scene.add(dust); const du = dust.material.uniforms, size = new THREE.Vector2();
  function updateDust() { if (!dust.visible) return; du.uCam.value.copy(camera.position); du.uPx.value = innerHeight * (camera.userData.pr || 1) / (2 * Math.tan(camera.fov * Math.PI / 360));
    (E.lightPool || []).forEach((l, i) => { if (i >= LN) return; du.uL.value[i].set(l.position.x, l.position.y - 0.4, l.position.z, Math.min(5.5, l.distance * 0.45)); du.uLC.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(Math.min(1, l.intensity / 14) * 0.95); }); }
  updateFlames(0);
  return { burst, kinds: Object.keys(KINDS), get flames() { return flames; },
    update(dt) { time += dt; uTime.value = time; uFog.value = scene.fog ? scene.fog.density : 0; updateFlames(dt); updateDust(); if (bursts.visible && time > busy) bursts.visible = false; } };
}
