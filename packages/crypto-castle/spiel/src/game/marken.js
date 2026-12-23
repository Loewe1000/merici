// Alles, was in der Welt zum Ziel führt. Welches Ziel gilt, sagt fuehrung.js, den Weg kennt wege.js.
//   const M = createMarken({ scene, E, camera, post, wege, F, S, P, raum(x, y, z) → Name, titel(name) → Name des Ziels, wurzel(id) → Netz einer Station })
//   M.update(dt, t, { geht, an, blau })   geht: Es wird gelaufen (Zielmarke) · an: Hilfe an (Spur, Wegzeichen, Handzeichen) · blau: Stärke des blauen Lichts 0…1
//   M.weg         { punkte, zu, tueren, meter } vom Spieler zum Ziel oder null; zu: die geschlossene Tür, vor der er endet     M.neu()  gleich neu rechnen     M.stand()  für Prüfungen
// Immer:           Zielmarke zu Orten (F.marke), nie zu Fundstücken. Dinge des aktuellen Teilschritts glimmen schwach, wenn man schon davor steht (NAHE). Zielmarke ab 6 m, unter 4 m weg (teil.nah: auch ganz nah, sonst wenn eine Wand dazwischen ist). Sie sitzt am Ziel oder, wenn man es nicht sieht, am fernsten sichtbaren Punkt des Wegs. Dicht davor kommt sie wieder, wenn das Ziel länger als eine Sekunde nicht im Bild ist: ein Pfeil am Rand.
// Nur mit Licht:   Zielmarke auch zu Dingen, Schimmer (post.schimmer) bis 12 m; wo keine Hülle geht, im Gehen ein Lichtring am Boden. Lichtspur auf dem Boden, Pfeile an Knicken und alle 8 m (jeder dritte mit Rabe), neben Türen ein Pfeil an der Wand mit dem Namen des nächsten Raums, Hände vor den nötigen Dingen.
// Alle Zeichen stecken in einem Netz mit einer Leinwand, die Spur ist ein zweites: zwei Zeichenaufrufe.
import * as THREE from 'three';
import { U, VOR } from './ghostlight.js';
import { visibleChain } from '../gfx/lights.js';
import { arrow, corvus, hand, kreis, stift, handText } from './zeichen.js';

const { hypot, atan2, sin, cos, PI, min, max, abs, round, ceil } = Math, HOCH = 0.045, MAXZEICHEN = 24, NAHE = 2.6, LW = 1024, LH = 1024, TUERTEXTE = 6;
const spitze = (a, b) => atan2(b[0] - a[0], b[2] - a[2]); // Richtung am Boden

export function createMarken({ scene, E, camera, post, wege, F, S, P, raum = () => '', titel = () => '', wurzel = () => null }) {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, v = new THREE.Vector3(), w = new THREE.Vector3(), ray = new THREE.Raycaster();
  const netz = (mat, order) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; m.visible = false; m.renderOrder = order; m.raycast = () => {}; m.userData.dyn = true; scene.add(m); return m; };

  // ------------------------------------------------------------ Leinwand: Pfeil, Pfeil mit Rabe, Hand, Ring, darunter die Türnamen
  const cv = document.createElement('canvas'); cv.width = LW; cv.height = LH; const x = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; const namen = []; let nr = 0;
  const KACHEL = { pfeil: [0, 0, 256, 256], rabe: [256, 0, 256, 256], hand: [512, 0, 256, 256], ring: [768, 0, 256, 256] };
  const mal = (k, fn) => { const [a, b, br, ho] = k; x.save(); x.beginPath(); x.rect(a, b, br, ho); x.clip(); x.clearRect(a, b, br, ho); x.translate(a, b); x.shadowColor = '#fff'; x.shadowBlur = 7; stift(x, 22); fn(br, ho); x.restore(); tex.needsUpdate = true; };
  mal(KACHEL.pfeil, () => arrow(x, 128, 222, 128, 34, 84)); mal(KACHEL.rabe, () => { arrow(x, 128, 128, 128, 26, 62); x.shadowBlur = 4; corvus(x, 134, 186, 60); });
  mal(KACHEL.hand, () => { stift(x, 13); kreis(x, 128, 128, 112); hand(x, 130, 130, 62); }); mal(KACHEL.ring, () => { stift(x, 15); kreis(x, 128, 128, 104); });
  const tuerKachel = (name, links) => { const n = (links ? '<' : '>') + name; let i = namen.indexOf(n); const k = i => [(i % 2) * 512, 256 + (i >> 1) * 256, 512, 256]; if (i < 0) { i = nr++ % TUERTEXTE; namen[i] = n; mal(k(i), b => { stift(x, 10); arrow(x, b * (links ? 0.8 : 0.2), 60, b * (links ? 0.2 : 0.8), 60, 44); handText(x, name, b / 2, 170, 104, b - 36); }); } return k(i); };

  // ------------------------------------------------------------ Zeichen: Vierecke in Weltkoordinaten. aTon 0 = Geistertinte, 1 = warmer Ring (immer zu sehen)
  const zMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, tInk: { value: tex }, uPuls: { value: 0 } },
    vertexShader: `attribute float aTon; varying vec2 vUv; varying vec3 vW; varying float vTon; ${VOR} void main(){ vUv = uv; vTon = aTon; vW = position; gl_Position = vorn(vec4(position, 1.0)); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vW; varying float vTon; uniform sampler2D tInk; uniform vec3 uCam; uniform float uLevel, uT, uPuls;
      void main(){ float d = distance(vW, uCam), a = texture2D(tInk, vUv).a, k = mix(uLevel * smoothstep(19.0, 11.0, d), uPuls * smoothstep(13.0, 10.0, d), vTon) * a; if (k < 0.004) discard;
        vec3 b = mix(vec3(0.227, 0.651, 1.0), vec3(0.85, 1.0, 1.0), smoothstep(0.55, 1.0, a) * 0.75) * 1.5; gl_FragColor = vec4(mix(b, vec3(1.5, 0.92, 0.3), vTon), k * (0.88 + 0.12 * sin(uT * 1.7 + vW.x * 2.3))); }` }), zeichen = netz(zMat, 5);
  let blauZ = [], ringZ = [], zSig = '';
  // { m: [x, y, z], r: Vektor nach rechts, o: Vektor nach oben, b, h, k: Kachel, ton }
  function legeZeichen() {
    const L = [...blauZ, ...ringZ], sig = L.map(q => q.m.map(n => n.toFixed(2)) + q.k.join()).join('|'); if (sig === zSig) return; zSig = sig; const p = [], u = [], t = [], ix = []; L.forEach((q, i) => { for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { for (let n = 0; n < 3; n++) p.push(q.m[n] + q.r[n] * a * q.b + q.o[n] * b * q.h); u.push((q.k[0] + (a + 0.5) * q.k[2]) / LW, 1 - (q.k[1] + (0.5 - b) * q.k[3]) / LH); t.push(q.ton || 0); } ix.push(...[0, 1, 2, 0, 2, 3].map(n => n + i * 4)); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aTon', new THREE.Float32BufferAttribute(t, 1)); g.setIndex(ix); zeichen.geometry.dispose(); zeichen.geometry = g;
  }
  const amBoden = (p, a, b, k) => ({ m: [p[0], p[1] + HOCH, p[2]], r: [-cos(a), 0, sin(a)], o: [sin(a), 0, cos(a)], b, h: b, k }); // a: wohin „oben“ zeigt

  // ------------------------------------------------------------ Lichtspur: Band auf dem Boden, Tropfen wandern zum Ziel
  const sMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uAb: { value: 0 }, uLang: { value: 0 }, uLauf: { value: 0 } },
    vertexShader: `attribute vec2 aS; varying vec2 vS; varying vec3 vW; ${VOR} void main(){ vS = aS; vW = position; gl_Position = vorn(vec4(position, 1.0)); }`,
    fragmentShader: `varying vec2 vS; varying vec3 vW; uniform vec3 uCam; uniform float uLevel, uAb, uLang, uLauf;
      void main(){ float q = abs(vS.x), d = distance(vW, uCam), f = fract(vS.y / 1.3 - uLauf), kern = exp(-q * q * 9.0), tropf = smoothstep(0.0, 0.62, f) * smoothstep(1.0, 0.86, f) * smoothstep(0.95, 0.15, q / (0.35 + 0.65 * f));
        float k = (kern * 0.16 + tropf * 0.8) * smoothstep(uAb + 0.5, uAb + 1.7, vS.y) * smoothstep(0.0, 0.7, uLang - vS.y) * smoothstep(55.0, 30.0, d) * uLevel; if (k < 0.004) discard; gl_FragColor = vec4(mix(vec3(0.08, 0.36, 0.95), vec3(0.4, 0.8, 1.0), tropf * kern * f) * 0.95, k); }` }), spur = netz(sMat, 4);
  let bahn = []; // Punkte alle 20 cm auf dem Boden: [x, y, z, Meter]
  function rund(L) { if (L.length < 3) return L; const o = [L[0]]; for (let i = 1; i < L.length - 1; i++) { const [a, b, c] = [L[i - 1], L[i], L[i + 1]], q = (p, r) => { const d = hypot(p[0] - b[0], p[2] - b[2]) || 1, k = min(0.5, r / d); return b.map((n, j) => n + (p[j] - n) * k); }; o.push(q(a, 0.45), q(a, 0.2).map((n, j) => (n + q(c, 0.2)[j]) / 2), q(c, 0.45)); } o.push(L[L.length - 1]); return o; }
  function legeSpur(L) {
    bahn = []; let m = 0, y = L[0][1]; const R = rund(L); for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], d = hypot(b[0] - a[0], b[2] - a[2]), n = max(1, ceil(d / 0.2)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const f = k / n, X = a[0] + (b[0] - a[0]) * f, Z = a[2] + (b[2] - a[2]) * f, h = E.floorAt(X, Z, y + 0.35); if (Number.isFinite(h) && abs(h - y) < 1) y = h; const v0 = bahn[bahn.length - 1]; if (v0) m += hypot(X - v0[0], y - v0[1], Z - v0[2]); bahn.push([X, y, Z, m]); } }
    const p = [], s = [], ix = [], B = 0.24; bahn.forEach((q, i) => { const a = bahn[max(0, i - 1)], b = bahn[min(bahn.length - 1, i + 1)], r = spitze(a, b), dx = cos(r) * B, dz = -sin(r) * B; p.push(q[0] - dx, q[1] + HOCH, q[2] - dz, q[0] + dx, q[1] + HOCH, q[2] + dz); s.push(-1, q[3], 1, q[3]); if (i) { const n = i * 2; ix.push(n - 2, n - 1, n, n - 1, n + 1, n); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2)); g.setIndex(ix); spur.geometry.dispose(); spur.geometry = g; sMat.side = THREE.DoubleSide; sMat.uniforms.uLang.value = m; return m;
  }
  const fortschritt = () => { let d = 1e9, m = 0; for (const q of bahn) { const e = (q[0] - P.x) ** 2 + (q[2] - P.z) ** 2 + ((q[1] - P.y) * 0.7) ** 2; if (e < d) { d = e; m = q[3]; } } return { m, ab: Math.sqrt(d) }; };

  // ------------------------------------------------------------ Wegzeichen und Handzeichen
  const bA = new THREE.Box3(), bB = new THREE.Box3(), kugel = new THREE.Box3(), ball = new THREE.Sphere();
  function kleinteile() { const l = []; scene.traverseVisible(o => { if (!o.isMesh || o.isInstancedMesh || o === zeichen || o === spur || o.material?.visible === false) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < 1.6) l.push(o); }); return l; } // Schilder, Zettel, Sprüche: davor und dahinter hat ein Wegzeichen nichts zu suchen
  function wandSchild(T, L, klein) { // Fläche neben der Tür, auf der Seite, von der man kommt
    const D = E.doors[T.id], c = D && D.col, A = L[T.i], m = c && c.x0 !== undefined ? [(c.x0 + c.x1) / 2, D.pivot.position.y, (c.z0 + c.z1) / 2] : T.a.map((n, i) => (n + T.b[i]) / 2), quer = D ? D.axis === 'x' : abs(T.a[2] - T.b[2]) > abs(T.a[0] - T.b[0]), halb = D && c.x0 !== undefined ? (quer ? c.x1 - c.x0 : c.z1 - c.z0) / 2 : 1.6;
    const s = quer ? Math.sign(A[2] - m[2]) || 1 : Math.sign(A[0] - m[0]) || 1, n = quer ? [0, 0, s] : [s, 0, 0], hinten = [m[0] - n[0] * 2.4, m[1], m[2] - n[2] * 2.4], name = raum(...hinten); if (!name) return null;
    for (const seite of [1, -1]) for (const weit of [1.05, 1.5, 2, 2.6, 3.2]) { const q = (halb + weit) * seite, o = [m[0] + (quer ? q : 0) + n[0] * 2.2, m[1] + 1.95, m[2] + (quer ? 0 : q) + n[2] * 2.2]; let gut = true, tief = null;
      for (const [dq, dy] of [[0, 0], [-0.55, 0.28], [0.55, 0.28], [-0.55, -0.28], [0.55, -0.28]]) { v.set(o[0] + (quer ? dq : 0), o[1] + dy, o[2] + (quer ? 0 : dq)); w.set(-n[0], 0, -n[2]); ray.set(v, w); ray.far = 4.2; const h = ray.intersectObjects(E.solids, false).find(h => visibleChain(h.object)); if (!h) { gut = false; break; } tief ??= h.distance; if (abs(h.distance - tief) > 0.14) { gut = false; break; } tief = min(tief, h.distance); }
      if (!gut) continue; const X = o[0] - n[0] * tief, Z = o[2] - n[2] * tief; bA.min.set(X - (quer ? 0.68 : 0.3), o[1] - 0.36, Z - (quer ? 0.3 : 0.68)); bA.max.set(X + (quer ? 0.68 : 0.3), o[1] + 0.36, Z + (quer ? 0.3 : 0.68)); if (klein.some(k => (k.geometry.boundingBox || k.geometry.computeBoundingBox(), bB.copy(k.geometry.boundingBox).applyMatrix4(k.matrixWorld).intersectsBox(bA)))) continue; const r = quer ? [s, 0, 0] : [0, 0, -s], zurTuer = quer ? -seite * s : seite * s; // zeigt der Pfeil nach rechts zur Tür?
      return { m: [o[0] - n[0] * (tief - 0.015), o[1], o[2] - n[2] * (tief - 0.015)], r, o: [0, 1, 0], b: 1.25, h: 0.62, k: tuerKachel(name, zurTuer < 0) }; }
    return null;
  }
  function legeWegzeichen(R, dinge) {
    blauZ = []; const L = R.punkte;
    for (const d of dinge) { if (blauZ.length >= 8) break; const p = wege.platzVor(d.p, P); if (!p) continue; const a = spitze(p, d.p), e = hypot(d.p[0] - p[0], d.p[2] - p[2]), k = min(0.35, max(0, e - 0.75)), q = [p[0] + sin(a) * k, p[1], p[2] + cos(a) * k]; if (blauZ.some(z => hypot(z.m[0] - q[0], z.m[2] - q[2]) < 0.75 && abs(z.m[1] - q[1]) < 1)) continue; blauZ.push(amBoden(q, a, 0.72, KACHEL.hand)); }
    const klein = R.tueren.length ? kleinteile() : []; for (const T of R.tueren.slice(0, TUERTEXTE)) { const z = wandSchild(T, L, klein); if (z) blauZ.push(z); }
    let seit = 3, n = 0; for (let i = 0; i < bahn.length && blauZ.length < MAXZEICHEN; i++) { const q = bahn[i]; if (i) seit += q[3] - bahn[i - 1][3]; const a = bahn[max(0, i - 6)], b = bahn[min(bahn.length - 1, i + 6)], r0 = spitze(a, q), r1 = spitze(q, b), k = abs(((r1 - r0 + PI * 3) % (PI * 2)) - PI) > 0.5; if (q[3] < 1.5 || bahn[bahn.length - 1][3] - q[3] < 1.6) continue; if (!(k && seit > 3) && seit < 8) continue; const z = bahn[min(bahn.length - 1, i + (k ? 5 : 0))], s = spitze(q, b), X = z[0] + cos(s) * -0.75, Z = z[2] + sin(s) * 0.75, y = wege.steht(X, z[1], Z), rechts = y !== null && abs(y - z[1]) < 0.3; blauZ.push(amBoden(rechts ? [X, y, Z] : z, s, 0.95, ++n % 3 === 0 ? KACHEL.rabe : KACHEL.pfeil)); seit = 0; }
    legeZeichen();
  }
  // ------------------------------------------------------------ Ablauf
  let R = null, z = null, zName = '', wo = [1e9, 0, 0], tuerSig = 0, uhr = 0, dreck = true, licht = false, ort = null, sitz = null, rest = 0, gezeigt = false, fern = false, weg = 0, pfad = [];
  const M = {
    get weg() { return R; }, get ziel() { return z; }, neu() { dreck = true; },
    stand: () => ({ ziel: z && z.p, name: zName, meter: R ? round(rest) : null, ort: ort && ort.map(n => +n.toFixed(1)), zu: R?.zu ?? null, zeichen: blauZ.length, ringe: ringZ.length, spur: spur.visible, marke: gezeigt }),
    update(dt, t, { geht, an, blau = 0 }) {
      if (an !== licht) { licht = an; dreck = true; } sMat.uniforms.uLauf.value = ruhig ? 0 : (sMat.uniforms.uLauf.value + dt * 0.75) % 1000; zMat.uniforms.uPuls.value = post.puls;
      if ((uhr -= dt) <= 0) { uhr = 0.15; takt(geht); }
      spur.visible = blau > 0.01 && geht && !!R && bahn.length > 1; zeichen.visible = geht && ((blau > 0.01 && blauZ.length > 0) || ringZ.length > 0); if (spur.visible) sMat.uniforms.uAb.value += (fortschritt().m - sMat.uniforms.uAb.value) * min(1, dt * 6);
      if (geht && z) marke(dt); else if (gezeigt) { gezeigt = false; S.marke(null); }
    },
  };
  function takt(geht) {
    const voll = licht || !!F.schritt?.einweisung, n = F.ziel(licht), teil = F.teil; if (!n) { if (z) { z = R = null; blauZ = []; ringZ = []; post.schimmer([]); legeZeichen(); } return; }
    // Schimmer und Ringe
    const auf = o => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; }, alle = licht && n.fehlt ? [n] : F.schimmer(), reich = voll ? 12 : NAHE, nah = alle.filter(d => d.obj && auf(d.obj) && hypot(d.p[0] - P.x, d.p[1] - P.y - 1, d.p[2] - P.z) < reich); if (!alle.length && teil.allein) { const g = wurzel(F.schritt.done.find(d => F.zustand(d) !== 'geloest') || F.schritt.done[0]); if (g && auf(g) && hypot(g.position.x - P.x, g.position.y - P.y - 1, g.position.z - P.z) < reich) nah.push({ obj: g, p: n.p }); }
    if (!geht) for (let i = nah.length; i--;) if (kugel.setFromObject(nah[i].obj).getBoundingSphere(ball).radius > camera.position.distanceTo(ball.center) * 0.28) nah.splice(i, 1); // an der Station füllt das ganze Pult das Bild, ein Rahmen darum sagt nichts
    const ohne = post.schimmer(nah.map(d => d.obj), voll ? 1 : 0.35), punkte = alle.filter(d => !d.obj).map(d => d.p); for (const o of ohne) { if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); v.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld); } else o.getWorldPosition(v); punkte.push(v.toArray()); }
    ringZ = !voll ? [] : punkte.slice(0, 6).map(p => { const y = E.floorAt(p[0], p[2], p[1] + 0.2); return Number.isFinite(y) ? { ...amBoden([p[0], y, p[2]], 0, 1.25, KACHEL.ring), ton: 1 } : null; }).filter(Boolean);
    const hin = voll ? n : F.marke(); if (!hin) { if (z) { z = R = null; bahn = []; blauZ = []; } dreck = true; legeZeichen(); return; }
    // Weg: neu bei neuem Ziel, nach 1,5 m, wenn sich eine Tür bewegt hat oder man von der Spur abkommt
    let ts = 0; for (const id in E.doors) if (E.doors[id].open) ts++; const neuZiel = !z || String(z.name) !== String(hin.name) || hypot(z.p[0] - hin.p[0], z.p[1] - hin.p[1], z.p[2] - hin.p[2]) > 0.4, weit = hypot(P.x - wo[0], P.z - wo[2]); if (neuZiel || dreck || ts !== tuerSig || (licht ? (weit > 2.5 && fortschritt().ab > 1.8) || sMat.uniforms.uAb.value > 28 : weit > 1.5)) {
      dreck = false; tuerSig = ts; wo = [P.x, P.y, P.z]; z = hin; zName = titel(hin); R = wege.route(P, hin.p); legePfad(); if (neuZiel) sitz = null;
      if (licht && R && R.punkte.length > 1) { sMat.uniforms.uAb.value = -2; legeSpur(R.punkte); legeWegzeichen(R, R.zu ? [] : alle.length ? alle : [hin]); } else { bahn = []; blauZ = []; if (licht && R && !R.zu) legeWegzeichen(R, alle.length ? alle : [hin]); }
    } else z = hin; legeZeichen();
    // Wo sitzt die Zielmarke? Am Ziel oder vor der geschlossenen Tür, wenn man sie sieht, sonst so weit vorn auf dem Weg, wie man sehen kann. Auf Treppen führt sie Stück für Stück hinauf, nie zwei Meter über die Füße hinaus
    ort = z.p; rest = luft(); if (!R) return; const D = R.zu && E.doors[R.zu], c = D?.col, n0 = naechster(), l = pfad.length - 1; rest = pfad[l][3] - pfad[n0][3] + hypot(pfad[n0][0] - P.x, pfad[n0][2] - P.z);
    if (c?.x0 !== undefined) ort = [(c.x0 + c.x1) / 2, D.pivot.position.y + 1.3, (c.z0 + c.z1) / 2]; if (sieht(ort) && rest < 2 * hypot(ort[0] - P.x, ort[2] - P.z) + 3) { rest = max(rest, luft()); return; }
    let i = n0, da = -1; for (; i <= l && pfad[i][3] - pfad[n0][3] < 40; i++) if (abs(pfad[i][1] - P.y) < 2 && sieht([pfad[i][0], pfad[i][1] + 1.3, pfad[i][2]], 0.3)) da = i; else if (da >= 0) break; while (da < l && (da < 0 || pfad[da][3] - pfad[n0][3] < 2.4)) da = max(da, n0) + 1; da = min(da, l); ort = [pfad[da][0], pfad[da][1] + 1.3, pfad[da][2]];
  }
  const luft = () => hypot(z.p[0] - P.x, z.p[1] - P.y - 1, z.p[2] - P.z), naechster = () => { let d = 1e9, n = 0; pfad.forEach((q, i) => { const e = hypot(q[0] - P.x, (q[1] - P.y) * 1.5, q[2] - P.z); if (e < d) { d = e; n = i; } }); return n; };
  function legePfad() { pfad = []; if (!R) return; let m = 0; R.punkte.forEach((b, i, L) => { const a = L[i - 1] || b, d = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = max(1, ceil(d / 0.8)); for (let k = i ? 1 : n; k <= n; k++) pfad.push([...a.map((q, j) => q + (b[j] - q) * k / n), m + d * k / n]); m += d; }); } // der Weg alle 80 cm: [x, y, z, Meter]
  function sieht(p, luft = 1.2) { v.copy(camera.position); w.set(p[0], p[1] + 0.2, p[2]).sub(v); const l = w.length(); ray.set(v, w.normalize()); ray.far = max(0.1, l - luft); return !ray.intersectObjects(E.wallBoxes, false).length && !ray.intersectObjects(Object.values(E.doors).filter(d => !d.open).map(d => d.parts), true).length; }
  function marke(dt) {
    if (!ort) return; const amZiel = ort === z.p, d = amZiel ? luft() : max(luft(), rest); fern = d > (fern ? 4 : 6); v.set(ort[0], ort[1] + (amZiel ? 0.5 : 0.4), ort[2]); sitz = sitz ? sitz.lerp(v, min(1, dt * 5)) : v.clone(); v.copy(sitz).applyMatrix4(camera.matrixWorldInverse); if (abs(v.z) < 0.02) v.z = -0.02; /* genau neben der Kamera wäre die Bildstelle unendlich */ v.applyMatrix4(camera.projectionMatrix); const hinten = v.z > 1; let X = v.x, Y = v.y; if (hinten) { X = -X; Y = -1; }
    weg = d < 1.2 || !hinten && abs(X) < 0.9 && abs(Y) < 1.2 ? 0 : weg + dt; if (!F.teil?.nah && !fern && weg < 1) { if (gezeigt) { gezeigt = false; S.marke(null); } return; } gezeigt = true;
    S.marke({ name: zName, meter: round(rest), x: X, y: Y, rand: hinten || abs(X) > 0.96 || abs(Y) > 0.92 });
  }
  return M;
}
