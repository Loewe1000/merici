// Nachbearbeitung. createPost(renderer, scene, camera, Q) -> { render(dt, t), setSize(), setPixelRatio(p), outline(objekte), set({ ghost, hurt, dawn, focus, danger, zone }), composer }
//
// Ablauf „hoch“ und „mittel“: Szene in ein HalfFloat-Ziel mit Kantenglättung → Verdeckung (nur hoch, halbe Auflösung, aus der Tiefe gerechnet,
// die Szene wird dafür nicht noch einmal gezeichnet) → Lichtschein (1/2, 1/4, 1/8) → ein Schlussbild mit allem Übrigen.
// „niedrig“: Szene direkt auf den Bildschirm, danach ein einziges Rechteck, das die Farben multipliziert (Vignette, Geisterlicht, Abblenden).
// Umriss: das anvisierte Objekt wird in die Schablone (Stencil) gezeichnet, danach eine etwas größere Hülle in Gold, wo die Schablone frei ist.
// Zwei kleine Aufrufe je Teil, keine zweite Szene, keine Linien im Inneren.
// Schimmer: schimmer(objekte) legt dieselbe Hülle pulsierend um die Dinge des aktuellen Teilschritts, höchstens 16 Teile. → die Objekte, die keine Hülle bekommen können (InstancedMesh)
import * as THREE from 'three';

const TRI = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: TRI, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const MAXHULL = 28, MAXSCHIMMER = 16, GOLD = [1.5, 0.92, 0.3], BLAU = [0.02, 0.32, 0.95];

export function createPost(renderer, scene, camera, Q) {
  const direct = !Q.msaa && !Q.bloom && !Q.ao, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, size = new THREE.Vector2();
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); quad.frustumCulled = false; const qScene = new THREE.Scene(), qCam = new THREE.Camera(); qScene.add(quad); qScene.matrixWorldAutoUpdate = false;
  const blit = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); };
  const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, ...o });
  const state = { ghost: 0, hurt: 0, dawn: 0, focus: 0, danger: 0, zone: 'out' }, now = { ghost: 0, hurt: 0, dawn: 0, focus: 0, danger: 0, warm: 0 };

  // ---------------------------------------------------------------- Ziele
  let main = null, bl = [], up = [], ao = null, ao2 = null;
  if (!direct) { main = target({ depthBuffer: true, stencilBuffer: true, samples: Q.msaa }); if (Q.ao) { main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type); main.depthTexture.format = THREE.DepthStencilFormat; main.depthTexture.minFilter = main.depthTexture.magFilter = THREE.NearestFilter; }
    if (Q.bloom) { bl = [target(), target(), target()]; up = [target(), target()]; } if (Q.ao) { ao = target({ format: THREE.RGFormat }); ao2 = target({ format: THREE.RGFormat }); } }

  // ---------------------------------------------------------------- Lichtschein: nur was wirklich hell ist
  const mDown0 = pass(`uniform sampler2D tex; uniform vec2 px; varying vec2 vUv;
    vec4 s(vec2 o){ vec3 c = min(texture2D(tex, vUv + o * px).rgb, vec3(12.0)); float l = max(c.r, max(c.g, c.b)), k = clamp(l - 0.75, 0.0, 0.7); k = max(k * k / 1.4, l - 1.1) / max(l, 1e-4); return vec4(c * k, 1.0) / (1.0 + l); }
    void main(){ vec4 c = s(vec2(-1.0, -1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0, 1.0)); gl_FragColor = vec4(c.rgb / c.a, 1.0); }`, { tex: { value: null }, px: { value: new THREE.Vector2() } });
  const mDown = pass(`uniform sampler2D tex; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = texture2D(tex, vUv).rgb * 4.0; c += texture2D(tex, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(tex, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(tex, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(tex, vUv + px).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }`, { tex: { value: null }, px: { value: new THREE.Vector2() } });
  const mUp = pass(`uniform sampler2D tex, base; uniform vec2 px; uniform float k; varying vec2 vUv;
    vec3 s(float x, float y){ return texture2D(tex, vUv + px * vec2(x, y)).rgb; }
    void main(){ vec3 c = s(-2.0, 0.0) + s(2.0, 0.0) + s(0.0, 2.0) + s(0.0, -2.0) + 2.0 * (s(-1.0, 1.0) + s(1.0, 1.0) + s(-1.0, -1.0) + s(1.0, -1.0)); gl_FragColor = vec4(c / 12.0 * k + texture2D(base, vUv).rgb, 1.0); }`, { tex: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });

  // ---------------------------------------------------------------- Umgebungsverdeckung aus der Tiefe
  const DEPTH = `uniform sampler2D tDepth; uniform vec2 px, uNF, uProj, uFull; vec2 snap(vec2 uv){ return (floor(uv * uFull) + 0.5) / uFull; } float lin(vec2 uv){ float d = texture2D(tDepth, uv).r; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); } vec3 pos(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * uProj * z, -z); }`;
  const dU = { tDepth: { value: null }, px: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() }, uProj: { value: new THREE.Vector2() }, uFull: { value: new THREE.Vector2() } };
  const mAO = pass(`${DEPTH} varying vec2 vUv;
    void main(){ vec2 U = snap(vUv + px * 0.01); float z = lin(U); if (z > 48.0 || z < 0.42) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; } vec2 ex = vec2(1.0 / uFull.x, 0.0), ey = vec2(0.0, 1.0 / uFull.y); vec3 p = pos(U, z);
      float l = lin(U - ex), r = lin(U + ex), b = lin(U - ey), t = lin(U + ey);
      vec3 dx = abs(l - z) < abs(r - z) ? p - pos(U - ex, l) : pos(U + ex, r) - p, dy = abs(b - z) < abs(t - z) ? p - pos(U - ey, b) : pos(U + ey, t) - p;
      vec3 n = normalize(cross(dx, dy)); vec2 g = floor(mod(gl_FragCoord.xy, 4.0)); float ph = mod(g.x * 5.0 + g.y * 7.0 + g.x * g.y * 2.0, 16.0) / 16.0; // 4×4-Muster, das der Weichzeichner genau mittelt
      float R = 0.75, rad = min(R / (uProj.y * z) * 0.5, 0.16), s = 0.0; vec2 asp = vec2(px.x / px.y, 1.0);
      for (int i = 0; i < 7; i++) { float a = (float(i) + ph) * 2.39996 + ph * 6.283, k = (float(i) + 0.3 + ph * 0.6) / 7.0; vec2 uv = snap(U + vec2(cos(a), sin(a)) * asp * rad * k); // genau auf die Bildpunkte der Tiefe, sonst verdeckt sich die Fläche selbst in Streifen
        float zs = lin(uv); if (zs < 0.42) continue; vec3 v = pos(uv, zs) - p; float vv = dot(v, v), f = max(0.0, 1.0 - vv / (R * R)); s += f * f * max(0.0, dot(v, n) - 0.012 * z) / (vv + 0.012); }
      float o = clamp(1.0 - s * R * 0.42 / 7.0 * 2.0, 0.0, 1.0); gl_FragColor = vec4(mix(o, 1.0, smoothstep(26.0, 48.0, z)), z, 0.0, 1.0); }`, dU);
  const mBlur = pass(`uniform sampler2D tex; uniform vec2 px; varying vec2 vUv;
    void main(){ float z = texture2D(tex, vUv).g, w = 0.0, s = 0.0; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec2 q = texture2D(tex, vUv + (vec2(float(x), float(y)) - 1.5) * px).rg; float k = max(0.02, 1.0 - abs(q.g - z) * 14.0 / (0.4 + z)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, z, 0.0, 1.0); }`, { tex: { value: null }, px: { value: new THREE.Vector2() } });

  // ---------------------------------------------------------------- Schlussbild
  const LOOK = 'uniform float uTime, uGhost, uHurt, uDawn, uFocus, uDanger, uWarm, uCalm, uAsp;';
  const lookU = { uTime: { value: 0 }, uGhost: { value: 0 }, uHurt: { value: 0 }, uDawn: { value: 0 }, uFocus: { value: 0 }, uDanger: { value: 0 }, uWarm: { value: 0 }, uCalm: { value: calm ? 1 : 0 }, uAsp: { value: 1.7 } };
  const VIG = `float vignette(float d){ return 1.0 - (0.28 + 0.12 * uDanger + 0.1 * uGhost) * smoothstep(0.12, 0.62, d) - uFocus * (0.1 + 0.32 * smoothstep(0.05, 0.4, d)) - uHurt * (0.26 + 0.4 * smoothstep(0.0, 0.42, d)) - uDanger * 0.22 * smoothstep(0.1, 0.5, d); }`;
  const mFinal = pass(`uniform sampler2D tex, tBloom, tAO; uniform float uBloom; varying vec2 vUv; ${LOOK} ${VIG}
    void main(){ vec2 c = vUv - 0.5; float d = dot(c, c) * 1.25; vec2 uv = vUv;
      if (uGhost > 0.01) { float e = smoothstep(0.2, 0.6, d) * uGhost * (1.0 - uCalm); uv += normalize(c + 1e-5) * vec2(1.0, uAsp) * e * 0.0024 * sin(d * 22.0 - uTime * 1.5 + 1.3 * sin(atan(c.y, c.x) * 3.0 + uTime * 0.5)); }
      vec3 col = texture2D(tex, uv).rgb;
      #ifdef USE_AO
        float ao = texture2D(tAO, uv).r, br = max(col.r, max(col.g, col.b)); ao = mix(ao, 1.0, smoothstep(0.35, 1.1, br)); col *= mix(vec3(ao), vec3(1.0), vec3(0.06, 0.04, 0.0) * (1.0 - ao)); // Feuer und Leuchtendes nicht abdunkeln
      #endif
      col += texture2D(tBloom, uv).rgb * uBloom; col = max(col, 0.0);
      float cool = smoothstep(0.02, 0.3, col.b - col.r * 1.15);                                   // Geisterschrift und blaues Leuchten behalten ihre Farbe
      if (uGhost > 0.001) { float l = dot(col, vec3(0.3, 0.55, 0.15)); vec3 g = l * vec3(0.5, 0.82, 1.3) + vec3(0.001, 0.0035, 0.009); col = mix(col, g, uGhost * 0.88 * (1.0 - 0.8 * cool)); col += vec3(0.05, 0.16, 0.34) * uGhost * smoothstep(0.2, 0.62, d) * (0.36 + 0.12 * sin(uTime * 0.9 + c.x * 7.0) * (1.0 - uCalm)); }
      col = mix(col, vec3(dot(col, vec3(0.3, 0.55, 0.15))) * vec3(0.92, 0.95, 1.1), uHurt * 0.55 + uDanger * 0.22); col *= max(vignette(d), 0.0);
      #ifdef TONE_MAPPING
        col = toneMapping(col);
      #endif
      float l = dot(col, vec3(0.25, 0.6, 0.15)); col = mix(vec3(l), col, 0.9 + 0.05 * uDawn);
      vec3 lo = mix(vec3(0.86, 0.96, 1.16), vec3(0.96, 0.96, 1.05), max(uWarm * 0.7, uDawn)), hi = mix(vec3(1.04, 1.0, 0.94), vec3(1.08, 1.0, 0.89), max(uWarm * 0.4, uDawn)); // Schatten kühl, Lichter warm; mit dem Morgen wärmer
      col *= mix(mix(lo, hi, smoothstep(0.02, 0.4, l)), vec3(1.0), uGhost); col = clamp(col, 0.0, 1.0);
      gl_FragColor = linearToOutputTexel(vec4(col, 1.0));
      gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; } // unter einer Helligkeitsstufe: verhindert Streifen im Nachthimmel, ist nicht als Korn sichtbar`,
    { tex: { value: null }, tBloom: { value: null }, tAO: { value: null }, uBloom: { value: Q.bloom ? 0.5 : 0 }, ...lookU }, { toneMapped: true, defines: Q.ao ? { USE_AO: 1 } : {} });
  // „niedrig“: Bild mal Farbe
  const mLow = pass(`varying vec2 vUv; ${LOOK} ${VIG} void main(){ vec2 c = vUv - 0.5; float d = dot(c, c) * 1.25; vec3 k = vec3(max(vignette(d), 0.0)); k = pow(k, vec3(0.6)); k *= mix(vec3(1.0), vec3(0.42, 0.74, 1.0), uGhost); k *= mix(vec3(0.95, 0.985, 1.0), vec3(1.0, 0.97, 0.93), max(uWarm, uDawn) * (1.0 - uGhost)); gl_FragColor = vec4(k, 1.0); }`, lookU,
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });

  // ---------------------------------------------------------------- Umriss
  const farbe = () => ({ uW: { value: 0.003 }, uA: { value: 0 }, uM: { value: 0.001 }, uC: { value: new THREE.Vector3(...GOLD) } }), hullU = farbe(), schU = farbe();
  const hullMat = (mask, u = hullU, ref = 1) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, colorWrite: !mask, uniforms: { uW: mask ? u.uM : u.uW, uA: u.uA, uC: u.uC },
    stencilWrite: true, stencilRef: ref, stencilFunc: mask ? THREE.AlwaysStencilFunc : THREE.NotEqualStencilFunc, stencilZPass: mask ? THREE.ReplaceStencilOp : THREE.KeepStencilOp, stencilZFail: mask ? THREE.ReplaceStencilOp : THREE.KeepStencilOp, // auch wo eine Aufschrift knapp davor liegt, sonst malt die Hülle über die Buchstaben
    vertexShader: `attribute vec3 aDir; uniform float uW; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalMatrix * aDir; float l = length(n); if (l > 1e-6) mv.xy += n.xy / l * uW * -mv.z; mv.xyz *= 0.999; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA; uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, uA); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` });
  const blau = new THREE.Vector3(...BLAU), mMask = hullMat(true), mHull = hullMat(false), hullGeo = new WeakMap(), noDir = new THREE.BufferGeometry(); noDir.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); noDir.setAttribute('aDir', new THREE.Float32BufferAttribute(9, 3));
  const hullMesh = (mat, order) => { const m = new THREE.Mesh(noDir, mat); m.visible = false; m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; m.updateMatrixWorld = m.updateWorldMatrix = () => {}; m.raycast = () => {}; m.userData.dyn = true; scene.add(m); return m; };
  const hulls = Array.from({ length: MAXHULL }, () => [hullMesh(mMask, 8), hullMesh(mHull, 9)]), sMask = hullMat(true, schU, 2), sHull = hullMat(false, schU, 2), glanz = Array.from({ length: MAXSCHIMMER }, () => [hullMesh(sMask, 6), hullMesh(sHull, 7)]);
  // Hülle: gleiche Punkte, dazu je Ecke die über alle anliegenden Flächen gemittelte Richtung (sonst klaffen Kanten auf)
  function hullOf(geo) {
    let h = hullGeo.get(geo); if (h) return h; const P = geo.attributes.position, n = P.count, ix = geo.index, key = new Map(), id = new Int32Array(n), sum = []; if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox, s = bb.getSize(new THREE.Vector3()), mx = Math.max(s.x, s.y, s.z) || 1, q = 2e4 / mx, flat = Math.min(s.x, s.y, s.z) < mx * 0.004, dir = new Float32Array(n * 3);
    if (flat) { const c = bb.getCenter(new THREE.Vector3()), r = [s.x, s.y, s.z]; for (let i = 0; i < n; i++) [P.getX(i) - c.x, P.getY(i) - c.y, P.getZ(i) - c.z].forEach((v, k) => { dir[i * 3 + k] = r[k] < mx * 0.004 ? 0 : v / (r[k] / 2); }); }
    else {
      for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * q)},${Math.round(P.getY(i) * q)},${Math.round(P.getZ(i) * q)}`; let j = key.get(k); if (j === undefined) { j = sum.length; key.set(k, j); sum.push([0, 0, 0, []]); } id[i] = j; }
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), T = ix ? ix.count : n, at = i => (ix ? ix.getX(i) : i);
      for (let i = 0; i + 2 < T; i += 3) { const u = at(i), v = at(i + 1), w = at(i + 2); a.fromBufferAttribute(P, u); b.fromBufferAttribute(P, v).sub(a); c.fromBufferAttribute(P, w).sub(a); b.cross(c); if (b.lengthSq() < 1e-16) continue; b.normalize();
        for (const j of [id[u], id[v], id[w]]) { const e = sum[j]; if (e[3].length < 12 && !e[3].some(o => o[0] * b.x + o[1] * b.y + o[2] * b.z > 0.95)) { e[3].push([b.x, b.y, b.z]); e[0] += b.x; e[1] += b.y; e[2] += b.z; } } }
      for (let i = 0; i < n; i++) { const e = sum[id[i]]; dir[i * 3] = e[0]; dir[i * 3 + 1] = e[1]; dir[i * 3 + 2] = e[2]; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3)); if (ix) g.setIndex(ix); h = { g, flat, mx }; hullGeo.set(geo, h); return h;
  }
  let shown = null, showN = 0; const solid = m => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && m.geometry.attributes.position && !Array.isArray(m.material) && m.material.visible !== false && !m.userData.noAO && !m.userData.noOutline;
  function gather(o, out) { // ein anvisiertes Einzelteil steht für das ganze Ding: alle Teile mit derselben Aktion bekommen den Umriss
    if (!o || o === scene) return; const it = o.userData.interact; if (!it) { o.traverseVisible(m => { if (solid(m)) out.push(m); }); return; }
    let root = o; for (let p = o.parent; p && p !== scene; p = p.parent) { let ok = true; p.traverse(m => { if (m.userData.interact && m.userData.interact !== it) ok = false; }); if (!ok) break; root = p; }
    root.traverseVisible(m => { if (solid(m) && (m.userData.interact === it || m === o)) out.push(m); });
  }
  function outline(list) {
    const o = list && list[0]; if (o === shown && (list ? list.length : 0) === showN) return; shown = o; showN = list ? list.length : 0; hullU.uA.value = 0; let parts = []; for (const x of list || []) gather(x, parts);
    lege(hulls, parts);
  }
  function lege(paare, parts) { let L = parts.map(m => ({ m, h: hullOf(m.geometry) })); if (L.length > paare.length) L = L.sort((a, b) => b.h.mx - a.h.mx).slice(0, paare.length);
    paare.forEach((pair, i) => { const x = L[i]; for (const h of pair) { h.visible = !!x; h.geometry = x ? x.h.g : noDir; h.userData.src = x ? x.m : null; } }); }
  // Unsichtbare Klickflächen sind hier erlaubt: Liegt ein Ding fest in einem großen Netz, zeigt der Umriss seiner Fläche, wo es ist
  let gSig = '', ohne = [], kraft = 1; function schimmer(list, k = 1) { kraft = k;
    const sig = list.map(o => o.id).join(); if (sig === gSig) return ohne; gSig = sig; ohne = []; schU.uA.value = 0; const parts = new Set(); for (const o of list) { const p = []; gather(o, p); if (!p.length && o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position) p.push(o); p.length ? p.forEach(m => parts.add(m)) : ohne.push(o); } lege(glanz, [...parts]); return ohne; }

  // ---------------------------------------------------------------- Größe
  let W = 0, H = 0;
  function resize() {
    renderer.getDrawingBufferSize(size); camera.userData.pr = renderer.getPixelRatio(); const w = Math.max(2, size.x), h = Math.max(2, size.y); lookU.uAsp.value = w / h; if (w === W && h === H) return; W = w; H = h; if (direct) return;
    const half = k => [Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))]; main.setSize(w, h); bl.forEach((t, i) => t.setSize(...half(2 << i))); up.forEach((t, i) => t.setSize(...half(2 << i))); if (ao) { ao.setSize(...half(2)); ao2.setSize(...half(2)); }
  }
  resize(); if (main && !Q.ao) renderer.properties.get(main).__ignoreDepthValues = true; // Tiefe nicht aus dem Mehrfachziel kopieren, sie wird nicht gebraucht
  renderer.info.autoReset = false; if (!direct) renderer.setRenderTarget(main); // main.js übersetzt gleich danach alle Shader: mit diesem Ziel entstehen sofort die richtigen Fassungen
  const ease = (k, to, dt, up, down) => { now[k] += (to - now[k]) * (1 - Math.exp(-dt * (to > now[k] ? up : down))); return now[k]; }, WARM = { out: 0, cave: 0.25, indoor: 0.7, dark: 1 };

  function render(dt) {
    const sicht = scene.userData.sicht; if (sicht && !sicht.warm) sicht.sofort(renderer, () => render(0)); // Rückfall, falls api.warm nicht vorher lief
    renderer.info.reset(); lookU.uTime.value += dt;
    lookU.uGhost.value = ease('ghost', state.ghost, dt, 20, 20); lookU.uHurt.value = ease('hurt', Math.min(1, state.hurt * 1.4), dt, 7, 3); lookU.uDawn.value = state.dawn * state.dawn; lookU.uFocus.value = ease('focus', state.focus, dt, 4, 5); lookU.uDanger.value = ease('danger', state.danger, dt, 3, 2); lookU.uWarm.value = ease('warm', WARM[state.zone] ?? 0, dt, 1.5, 1.5);
    hullU.uA.value += (1 - hullU.uA.value) * Math.min(1, dt * 14); const px1 = 2 * Math.tan(camera.fov * Math.PI / 360) / innerHeight; hullU.uM.value = px1 * 1.8; hullU.uW.value = px1 * 4.8; schU.uM.value = px1 * 1.8; schU.uW.value = px1 * 6; schU.uC.value.set(...GOLD).lerp(blau, now.ghost);
    const puls = kraft * (calm ? 0.8 : 0.55 + 0.33 * Math.sin(lookU.uTime.value * 2 * Math.PI / 1.7)); schU.uA.value += (puls - schU.uA.value) * Math.min(1, dt * 14); for (const pair of [...hulls, ...glanz]) for (const h of pair) if (h.visible && h.userData.src) h.matrixWorld = h.userData.src.matrixWorld; // dieselbe Matrix, damit der Umriss jeder Bewegung folgt
    if (direct) { renderer.setRenderTarget(null); renderer.render(scene, camera); renderer.autoClear = false; blit(mLow, null); renderer.autoClear = true; return; }
    renderer.setRenderTarget(main); renderer.render(scene, camera); renderer.autoClear = false; const sh = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
    if (Q.ao) { const t = Math.tan(camera.fov * Math.PI / 360); dU.tDepth.value = main.depthTexture; dU.px.value.set(1 / ao.width, 1 / ao.height); dU.uFull.value.set(W, H); dU.uNF.value.set(camera.near, camera.far); dU.uProj.value.set(t * camera.aspect, t); blit(mAO, ao); mBlur.uniforms.tex.value = ao.texture; mBlur.uniforms.px.value.copy(dU.px.value); blit(mBlur, ao2); mFinal.uniforms.tAO.value = ao2.texture; }
    if (Q.bloom) { mDown0.uniforms.tex.value = main.texture; mDown0.uniforms.px.value.set(1 / W, 1 / H); blit(mDown0, bl[0]);
      for (let i = 1; i < 3; i++) { mDown.uniforms.tex.value = bl[i - 1].texture; mDown.uniforms.px.value.set(1 / bl[i - 1].width, 1 / bl[i - 1].height); blit(mDown, bl[i]); }
      for (let i = 1; i >= 0; i--) { const s = i === 1 ? bl[2] : up[1]; mUp.uniforms.tex.value = s.texture; mUp.uniforms.base.value = bl[i].texture; mUp.uniforms.px.value.set(1 / s.width, 1 / s.height); mUp.uniforms.k.value = 1.1; blit(mUp, up[i]); } mFinal.uniforms.tBloom.value = up[0].texture; }
    mFinal.uniforms.tex.value = main.texture; blit(mFinal, null); renderer.autoClear = true; renderer.shadowMap.needsUpdate = sh;
  }
  const api = { state, render, outline, schimmer, get puls() { return schU.uA.value; }, setSize: resize, setPixelRatio: resize, set(o) { Object.assign(state, o); } };
  api.warm = fortschritt => { if (!direct) renderer.setRenderTarget(main); return scene.userData.sicht.vorwaermen(renderer, camera, () => render(0), fortschritt); }; // vor dem ersten Bild aufrufen: await post.warm(k => …)
  api.composer = { setPixelRatio: resize, setSize: resize }; // main.js spricht die Pixeldichte über composer an
  return api;
}
