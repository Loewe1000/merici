// Laterne in der Hand. createViewmodel({ camera, Q }) -> { update(dt, t, { speed, bob, ghost, tipp, out, hidden, nah, yawRate, base }), light (PointLight), group }
// Sie brennt immer. ghost: blaues Licht der Hilfe (0…1), tipp: ein neuer Tipp ist frei, dann glimmt die Flamme bläulich.
// Eine kleine Laterne sehr nah an der Kamera (alles innerhalb von 30 cm, die Figur hält 35 cm Abstand): sie schneidet deshalb nie in Wände.
// Sie hat eigene, einfache Beleuchtung (Flamme innen, Mond von außen) und genau ein echtes Licht für die Umgebung.
// Im Glasgefäß unten schwappt die blaue Flüssigkeit des Geisterlichts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FLAME_GLSL } from './fx.js';

const WARM = new THREE.Color(1, 0.46, 0.13), COLD = new THREE.Color(0.24, 0.56, 1), L_WARM = new THREE.Color(0xffb070), L_COLD = new THREE.Color(0x86b8ff);
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const FL = -0.53; // Höhe der Flammenmitte in Laternenmaß (Aufhängung = 0, Boden ≈ −1,1)

export function createViewmodel({ camera }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
  const light = new THREE.PointLight(L_WARM.clone(), 2.2, 11, 1.6); light.position.set(-0.28, -0.18, 0.1); camera.add(light);
  const rig = new THREE.Group(), swing = new THREE.Group(); rig.add(swing); camera.add(rig); rig.userData.dyn = true;

  // ---------------------------------------------------------------- Bauteile: Farbe und Metallanteil stecken in den Ecken, ein Material für alles
  const part = (g, col, metal, flat = true) => { if (flat && g.index) g = g.toNonIndexed(); if (flat) g.computeVertexNormals(); else if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, c = new THREE.Color(col), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const v = flat && metal < 0.5 ? 0.72 + 0.56 * (Math.abs(Math.sin(Math.floor(i / 6) * 12.9898) * 43758.5) % 1) : 1; a.set([c.r * v, c.g * v, c.b * v, metal], i * 4); }; g.setAttribute('aC', new THREE.BufferAttribute(a, 4)); g.deleteAttribute('uv'); return g; };
  const cyl = (r1, r2, h, s, y, open = false) => new THREE.CylinderGeometry(r1, r2, h, s, 1, open).translate(0, y, 0), IRON = 0x33343a, DARK = 0x1f2026, BRASS = 0x96682a, WOOD = 0x3a2a1b, HIDE = 0x4a2a1a;
  const S = [];
  S.push(part(new THREE.TorusGeometry(0.062, 0.013, 6, 14).translate(0, -0.055, 0), IRON, 1, false)); // Ring
  S.push(part(cyl(0.022, 0.034, 0.05, 6, -0.125), BRASS, 1), part(cyl(0.05, 0.075, 0.05, 6, -0.165), DARK, 1), part(cyl(0.075, 0.09, 0.022, 6, -0.196), BRASS, 1)); // Knauf und Kamin
  S.push(part(cyl(0.085, 0.262, 0.12, 6, -0.262), IRON, 1), part(cyl(0.272, 0.262, 0.026, 6, -0.333), DARK, 1), part(cyl(0.215, 0.215, 0.02, 6, -0.355), BRASS, 1)); // Haube
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2;
    S.push(part(new THREE.BoxGeometry(0.024, 0.4, 0.024).rotateY(-a).translate(x, -0.555, z), IRON, 1)); // Streben
    S.push(part(new THREE.OctahedronGeometry(0.021).translate(x * 1.29, -0.362, z * 1.29), BRASS, 1)); } // Beschläge
  for (const y of [-0.46]) S.push(part(new THREE.TorusGeometry(0.2, 0.008, 4, 6).rotateX(Math.PI / 2).translate(0, y, 0), IRON, 1));
  S.push(part(cyl(0.2, 0.25, 0.04, 6, -0.765), IRON, 1), part(cyl(0.25, 0.2, 0.03, 6, -0.8), BRASS, 1), part(cyl(0.035, 0.05, 0.05, 6, -0.725), DARK, 1)); // Boden und Brenner
  for (let i = 0; i < 4; i++) S.push(part(new THREE.TorusGeometry(0.151, 0.0095, 4, 16, Math.PI * 1.24).rotateZ(-Math.PI * 1.12).rotateY(i * Math.PI / 4 * 1 + 0.2).translate(0, -0.9, 0), IRON, 1)); // Korb ums Gefäß
  S.push(part(cyl(0.05, 0.02, 0.05, 6, -1.06), BRASS, 1), part(new THREE.OctahedronGeometry(0.026).translate(0, -1.105, 0), BRASS, 1));
  const solidMat = new THREE.ShaderMaterial({ uniforms: { uFl: { value: new THREE.Vector3() }, uFire: { value: new THREE.Color() }, uAmb: { value: 1 }, uLiq: { value: new THREE.Vector3() }, uLiqC: { value: new THREE.Color() } },
    vertexShader: 'attribute vec4 aC; varying vec4 vC; varying vec3 vP, vN; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; vN = normalMatrix * normal; vC = aC; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform vec3 uFl, uFire, uLiq, uLiqC; uniform float uAmb; varying vec4 vC; varying vec3 vP, vN;
      void main(){ vec3 n = normalize(vN), v = normalize(-vP), l = uFl - vP; float d = length(l) / 0.1; l /= max(length(l), 1e-5); float w = max(dot(n, l) * 0.75 + 0.25, 0.0), at = 1.0 / (0.35 + d * d * 0.16);
        vec3 m = normalize(vec3(0.55, 0.75, 0.42)), amb = mix(vec3(0.10, 0.10, 0.12), vec3(0.24, 0.27, 0.36), n.y * 0.5 + 0.5) * uAmb; float md = max(dot(n, m), 0.0);
        vec3 c = vC.rgb * (amb + vec3(0.34, 0.4, 0.54) * md * uAmb + uFire * w * at * 1.15);
        float sp = pow(max(dot(n, normalize(l + v)), 0.0), 18.0), sm = pow(max(dot(n, normalize(m + v)), 0.0), 26.0), fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        c += vC.a * (vC.rgb * 0.8 + 0.12) * (uFire * sp * at * 1.6 + vec3(0.5, 0.65, 1.0) * (sm * 0.5 + fr * 0.13) * uAmb);
        vec3 q = uLiq - vP; float ld = length(q) / 0.1; c += vC.rgb * uLiqC * max(dot(n, normalize(q)) * 0.6 + 0.4, 0.0) / (0.4 + ld * ld * 0.9);
        gl_FragColor = vec4(c, 1.0); ${OUT} }` });
  const mesh = (g, m, order, par = swing) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.castShadow = o.receiveShadow = false; o.raycast = () => {}; o.userData.noAO = true; par.add(o); return o; };
  mesh(mergeGeometries(S), solidMat, -6);

  // Tragstab: gebogenes Holz mit eisernem Haken, kommt aus der Bildecke
  const V = (x, y, z) => new THREE.Vector3(x, y, z), rod = new THREE.CatmullRomCurve3([V(-0.74, -1.9, 0.34), V(-0.6, -1.2, 0.17), V(-0.47, -0.55, 0.03), V(-0.4, -0.06, -0.02), V(-0.25, 0.14, -0.02)]), hook = new THREE.CatmullRomCurve3([V(-0.25, 0.14, -0.02), V(-0.13, 0.2, -0.01), V(-0.02, 0.13, 0), V(0.012, 0.03, 0), V(0, -0.012, 0), V(-0.035, -0.012, 0), V(-0.045, 0.025, 0)]);
  const A = [part(new THREE.TubeGeometry(rod, 14, 0.042, 7), WOOD, 0), part(new THREE.TubeGeometry(hook, 20, 0.0145, 6), IRON, 1, false)];
  A.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0.02, 0.2, 0.4, 0.52].map(k => rod.getPointAt(k))), 9, 0.054, 7), HIDE, 0));
  for (const k of [0.53, 0.76, 0.97]) { const p = rod.getPointAt(k), t = rod.getTangentAt(k); A.push(part(new THREE.CylinderGeometry(0.052, 0.052, k > 0.9 ? 0.09 : 0.05, 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), t)).translate(p.x, p.y, p.z), k > 0.9 ? IRON : BRASS, 1)); }
  mesh(mergeGeometries(A), solidMat, -6, rig);

  // Glas und Gefäß
  const glassGeo = (() => { const a = new THREE.CylinderGeometry(0.185, 0.185, 0.38, 6, 1, true).rotateY(Math.PI / 6 * 0).translate(0, -0.555, 0).toNonIndexed(); a.computeVertexNormals(); const b = new THREE.SphereGeometry(0.143, 18, 12).scale(1, 0.98, 1).translate(0, -0.905, 0).toNonIndexed(); [a, b].forEach((g, i) => { g.deleteAttribute('uv'); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)); }); return mergeGeometries([a, b]); })();
  const glassMat = new THREE.ShaderMaterial({ ...PRE, uniforms: { uFire: solidMat.uniforms.uFire, uTilt: { value: new THREE.Vector2() }, uTime: { value: 0 }, uUse: { value: 0 } },
    vertexShader: 'attribute float aK; varying vec3 vP, vN, vL; varying float vK; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; vN = normalMatrix * normal; vL = position; vK = aK; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform vec3 uFire; uniform float uTime, uUse; uniform vec2 uTilt; varying vec3 vP, vN, vL; varying float vK;
      void main(){ vec3 n = normalize(vN), v = normalize(-vP); float f = pow(1.0 - abs(dot(n, v)), 2.5), sp = pow(max(dot(n, normalize(normalize(vec3(0.55, 0.75, 0.42)) + v)), 0.0), 60.0);
        if (vK < 0.5) { float s = smoothstep(0.012, 0.0, abs(fract((vL.x + vL.y * 0.55) * 3.1 + 0.2) - 0.5) - 0.07); vec3 c = uFire * (0.035 + 0.1 * f) + vec3(0.4, 0.55, 0.9) * (f * 0.07 + s * 0.028 + sp * 0.6); gl_FragColor = vec4(c, 0.05); }
        else { float y = (vL.y + 0.905) / 0.14, top = 0.55 + dot(vL.xz, uTilt) * 4.0 + 0.03 * sin(vL.x * 40.0 + uTime * 2.6) * (0.4 + uUse), in0 = smoothstep(0.03, -0.03, y - top), line = smoothstep(0.09, 0.0, abs(y - top));
          float sw = 0.5 + 0.5 * sin(vL.x * 30.0 + sin(vL.y * 34.0 - uTime * 1.3) * 1.7 + uTime * 0.6), core = pow(max(dot(n, v), 0.0), 1.4);
          vec3 liq = mix(vec3(0.004, 0.045, 0.2), vec3(0.05, 0.4, 0.95), core * (0.25 + 0.75 * sw)) * (0.8 + 0.8 * uUse) + vec3(0.25, 0.75, 1.2) * line;
          vec3 c = mix(vec3(0.008, 0.013, 0.025) + uFire * 0.02, liq, in0) + vec3(0.4, 0.58, 0.95) * (f * 0.28 + sp * 1.4); gl_FragColor = vec4(c, mix(0.55, 0.93, in0)); }
        ${OUT} }` });
  mesh(glassGeo, glassMat, 31);

  // Flamme mit Lichthof
  const flameMat = new THREE.ShaderMaterial({ ...PRE, uniforms: { uTime: glassMat.uniforms.uTime, uTint: { value: WARM.clone() }, uOn: { value: 1 }, uLean: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz); gl_Position = projectionMatrix * (c + vec4(position.xy * s, 0.0, 0.0)); }',
    fragmentShader: `uniform float uTime, uOn, uLean; uniform vec3 uTint; varying vec2 vP; ${FLAME_GLSL}
      void main(){ vec2 p = (vP - vec2(0.0, -0.155)) / vec2(0.125, 0.33 * (0.16 + 0.84 * uOn)); p.x -= uLean * max(p.y, 0.0); vec4 f = p.y > -0.1 && p.y < 1.3 ? flame(p, uTime * 0.85, 0.37, uTint) : vec4(0.0); f *= 0.25 + 0.75 * uOn;
        float g = max(0.0, 1.0 - length(vP) / 0.62); f.rgb = f.rgb * 1.05 + uTint * (g * g * g * 0.3 + pow(g, 8.0) * 0.25) * uOn; gl_FragColor = f; ${OUT} }` });
  const flame = mesh(new THREE.PlaneGeometry(1.24, 1.24), flameMat, 30); flame.position.set(0, FL, 0);

  // ---------------------------------------------------------------- Bewegung
  const D = 0.2, SC = 0.061; let base = 2.4, nah = 0, show = 0, on = 1, cold = 0, use = 0, az = 0, vaz = 0, ax = 0, vax = 0, lagX = 0, lagY = 0, pitchPrev = null, spPrev = 0, time = 0, glimm = 0; const e = new THREE.Euler(), v3 = new THREE.Vector3();
  const spring = (x, v, f, dt, k, c) => { v += (-k * x - c * v + f) * dt; return [x + v * dt, v]; };
  function update(dt, t, o) {
    const h = Math.min(dt, 0.04), k = r => 1 - Math.exp(-dt * r); time += dt;
    base += ((o.base ?? 2.4) - base) * k(2.5); nah += ((o.nah ? 1 : 0) - nah) * k(5); show += ((o.hidden ? 0 : 1) - show) * k(o.hidden ? 9 : 5); on += ((o.out ? 0 : 1) - on) * k(o.out ? 6 : 2.2); cold += ((o.ghost || 0) - cold) * k(14); use += ((o.ghost > 0.5 ? 1 : 0) - use) * k(4); glimm += ((o.tipp ? 1 : 0) - glimm) * k(1.5);
    // Trägheit: beim Drehen bleibt die Laterne zurück und schwingt nach, beim Gehen pendelt sie im Schritt
    e.setFromQuaternion(camera.quaternion, 'YXZ'); const pr = pitchPrev === null ? 0 : THREE.MathUtils.clamp((e.x - pitchPrev) / Math.max(dt, 1e-3), -4, 4); pitchPrev = e.x; const yr = THREE.MathUtils.clamp(o.yawRate || 0, -5, 5), sp = Math.min(o.speed || 0, 7), walk = Math.min(1, sp / 4), ph = (o.bob || 0) / 1.65 * Math.PI, acc = THREE.MathUtils.clamp((sp - spPrev) / Math.max(dt, 1e-3), -20, 20); spPrev = sp;
    for (let i = 0; i < 2; i++) { [az, vaz] = spring(az, vaz, (yr * 7 + Math.cos(ph) * walk * 6) * calm, h / 2, 62, 4.2); [ax, vax] = spring(ax, vax, (-acc * 0.9 - pr * 4 + Math.sin(ph * 2) * walk * 4) * calm, h / 2, 58, 4.4); }
    az = THREE.MathUtils.clamp(az, -0.7, 0.7); ax = THREE.MathUtils.clamp(ax, -0.6, 0.6); lagX += (yr * 0.012 - lagX) * k(9); lagY += (-pr * 0.01 - lagY) * k(9);
    const th = Math.tan(camera.fov * Math.PI / 360) * D, asp = camera.aspect, hide = (1 - show) * (1 - show);
    rig.visible = show > 0.02; rig.scale.setScalar(SC); // linke Bildecke; auf schmalen Fenstern rückt sie an den Rand
    rig.position.set(-th * Math.min(asp * 0.82, asp - 0.26) + (lagX + Math.sin(ph) * walk * 0.0035) * calm, -th * 0.46 + (lagY - Math.abs(Math.sin(ph)) * walk * 0.0045 + Math.sin(time * 1.1) * 0.0008) * calm - hide * 0.26, -D);
    rig.rotation.set(0, 0.12, lagX * -2.2 * calm); swing.rotation.set(ax - e.x * 0.55, Math.sin(time * 0.4) * 0.1 * calm + az * 0.35 + 0.18, az + Math.sin(time * 0.9) * 0.012 * calm, 'ZXY');
    // Farbe und Kraft
    const fl = 1 + 0.045 * Math.sin(time * 3.3) + 0.03 * Math.sin(time * 6.1 + 1) + 0.02 * Math.sin(time * 9.7) * Math.sin(time * 1.7), u = solidMat.uniforms;
    flameMat.uniforms.uTint.value.copy(WARM).lerp(COLD, Math.max(cold, glimm * (0.62 + 0.3 * Math.sin(time * 2.4) * calm))); flameMat.uniforms.uOn.value = on; flameMat.uniforms.uLean.value = THREE.MathUtils.clamp(-(yr * 0.16 + az * 0.8), -0.8, 0.8) * calm; glassMat.uniforms.uTime.value = time; glassMat.uniforms.uUse.value = use; glassMat.uniforms.uTilt.value.set(-Math.sin(az) - vaz * 0.02, Math.sin(ax - e.x * 0.55));
    u.uFire.value.copy(flameMat.uniforms.uTint.value).multiplyScalar((0.06 + 0.94 * on) * 1.25 * fl); u.uAmb.value = 0.62 + 0.1 * base / 3; u.uLiqC.value.setRGB(0.1, 0.42, 0.95).multiplyScalar(0.75 * (0.7 + 0.8 * use + 0.6 * glimm));
    rig.updateMatrixWorld(true); camera.updateMatrixWorld(); flame.getWorldPosition(v3).applyMatrix4(camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); u.uFl.value.copy(v3); swing.localToWorld(v3.set(0, -0.905, 0)).applyMatrix4(camera.matrixWorldInverse); u.uLiq.value.copy(v3);
    // das eine echte Licht: Geisterlicht wechselt Farbe und Reichweite
    light.color.copy(L_WARM).lerp(L_COLD, cold); light.distance = 11 - 2 * cold; light.intensity = (0.05 + (base * (1 + 0.25 * cold) - 0.05) * on) * fl; light.position.set(-0.28 + az * 0.06 - 0.35 * nah, -0.18 + 1.1 * nah, 0.1); // vor einem Apparat leuchtet sie von oben links: Der Glanz auf Metall sitzt dann nicht auf der Schrift
  }
  return { light, group: rig, update };
}
