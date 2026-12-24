// Prozedurale Oberflächen und das gemeinsame Oberflächen-Material der Burg.
//
// Alles aus Stein, Holz, Schiefer, Erde … nutzt EIN Shaderprogramm (SurfMaterial, Lambert) und EIN Textur-Array mit 9 Schichten (1024², zusammen 48 MB)
// (R = Helligkeit, G = warm/kalt, BA = Normale). Ein Texturzugriff je Pixel statt neun wie bei klassischem Triplanar.
//   surf(art, farbe, opt)   Material für bewegte und einzelne Netze (localMat): Maserung klebt am Objekt, Maßstab stimmt auch bei Skalierung und Instanzen.
//   BAKED                   Material für Verschmolzenes (worldMat): Farbe, Schicht, Bodenhöhe und Texturlage stecken in den Eckpunkten.
//   Q.detail: 2 = Farbe + Normalen + Glanz, 1 = Farbe + Normalen, 0 = kleine Farbtextur (256²) ohne Relief und Glanz.
import * as THREE from 'three';
import { Q } from './quality.js';

// ------------------------------------------------------------------ Schichten: Meter je Kachel (u, v), Relief, Kontrast, Glanz, Moos
export const LAYERS = {
  quader: { i: 0, u: 4, v: 4, relief: 1.0, kontrast: 1.0, glanz: 0.22, moos: 0.8 },
  bruch: { i: 1, u: 4, v: 4, relief: 1.0, kontrast: 0.95, glanz: 0.16, moos: 0.6 },
  pflaster: { i: 2, u: 4, v: 4, relief: 1.0, kontrast: 1.0, glanz: 0.55, moos: 0.55 },
  fels: { i: 3, u: 6, v: 6, relief: 1.0, kontrast: 0.9, glanz: 0.2, moos: 0.6 },
  dielen: { i: 4, u: 3.2, v: 1.6, relief: 0.9, kontrast: 1.0, glanz: 0.12, moos: 0.15 },
  schiefer: { i: 5, u: 2.4, v: 2, relief: 1.0, kontrast: 1.0, glanz: 0.4, moos: 0.5 },
  erde: { i: 6, u: 4, v: 4, relief: 0.8, kontrast: 0.9, glanz: 0, moos: 0 },
  putz: { i: 7, u: 3, v: 3, relief: 0.7, kontrast: 0.7, glanz: 0.05, moos: 0.15 },
  block: { i: 8, u: 2, v: 2, relief: 1.0, kontrast: 1.0, glanz: 0.24, moos: 0.6 }, // 4 × 8 einzelne behauene Steine: jede Fläche eines Quaders bekommt genau einen, die abgestoßenen Kanten sitzen an den echten Kanten
  metall: { i: 7, u: 0.8, v: 0.8, relief: 0.8, kontrast: 0.8, glanz: 1.6, moos: 0 },
  stoff: { i: 7, u: 1.6, v: 1.6, relief: 0.5, kontrast: 0.5, glanz: 0, moos: 0 },
  licht: { i: 7, u: 1, v: 1, relief: 0, kontrast: 0, glanz: 0, moos: 0, leucht: 1 },
};

const neutral = new THREE.DataArrayTexture(new Uint8Array(9 * 4).map((_, i) => (i % 4 === 0 ? 190 : 128)), 1, 1, 9); neutral.needsUpdate = true;
const dunkel = new THREE.DataTexture(new Uint8Array(4), 1, 1); dunkel.needsUpdate = true;
// gemeinsame Uniformen: Textur-Array, Bodenschatten-Karte (R = oben, G = unter der Erde, B = Turmzimmer), Lage der Karte
export const SURF_U = { tSurf: { value: neutral }, tGround: { value: dunkel }, uGround: { value: new THREE.Vector4(0, 0, 1, 1) } };

const D = Q.detail;
const VERT_PARS = `
attribute vec4 aU; attribute vec4 aC; attribute vec4 aS;
uniform vec4 uSurf; uniform vec3 uTile;
varying vec3 vSuv; varying vec4 vSl; varying vec4 vTint; varying vec4 vW; varying float vUp;
`;
// aS.x = Schicht + 1 (0 = Netz ohne eigene Texturlage: Projektion aus der Lage im Objekt), aS.y = Kachelgröße u·10, aS.z = v·10, aS.w = Bits: Moos (0…15) + 16·Glanz (0…15)
const VERT_MAIN = `
  vec4 sP = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    sP = instanceMatrix * sP;
  #endif
  vec4 sW = modelMatrix * sP; vec3 sN = inverseTransformDirection( transformedNormal, viewMatrix ); vUp = sN.y;
  float sKn = step( 127.5, aS.x ), sLa = aS.x - 128.0 * sKn; vec4 sU = aU * mix( 1.0, 1.0 / 256.0, sKn ); // gepackte Netze, siehe knapp.js
  if ( sLa > 0.5 ) {
    vSuv = vec3( sU.xy / ( aS.yz * 0.1 ), sLa - 1.0 ); vTint = vec4( aC.rgb * aC.rgb, aC.a );
    float mo = mod( aS.w, 16.0 ); vSl = vec4( sU.w, sU.w, ( aS.w - mo ) / 16.0 * 0.12, mo / 15.0 ); vW = vec4( sW.xyz, sW.y - sU.z );
  } else {
    vec3 sc = vec3( length( modelMatrix[0].xyz ), length( modelMatrix[1].xyz ), length( modelMatrix[2].xyz ) );
    #ifdef USE_INSTANCING
      sc *= vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) );
      vec3 off = instanceMatrix[3].xyz * 0.37;
    #else
      vec3 off = vec3( 0.0 );
    #endif
    vec3 lp = position * sc + off, an = abs( normal ); vec2 q = an.y > max( an.x, an.z ) ? lp.xz : an.x > an.z ? lp.zy : lp.xy;
    vSuv = vec3( q / uTile.xy, uTile.z ); vSl = vec4( uSurf.xyz, uSurf.w ); vTint = vec4( 1.0, 1.0, 1.0, 0.0 ); vW = vec4( sW.xyz, 9.0 );
  }
`;
const FRAG_PARS = `
precision highp sampler2DArray;
uniform sampler2DArray tSurf; uniform sampler2D tGround; uniform vec4 uGround;
varying vec3 vSuv; varying vec4 vSl; varying vec4 vTint; varying vec4 vW; varying float vUp;
float sGloss = 0.0;
`;
const FRAG_COLOR = `
  float sH = min( vW.w, 9.0 ); vec3 sCol = vTint.rgb;
  #if CC_DETAIL > 0
    vec4 sT = texture( tSurf, vec3( vSuv.xy, floor( vSuv.z + 0.5 ) ) );
    vec4 sM = texture( tSurf, vec3( vW.xz * 0.043 + vW.y * vec2( 0.031, 0.057 ), 7.0 ) );
    float sL = mix( 1.0, sT.r * sT.r * 1.8, vSl.y ), mac = sM.r * sM.r * 1.8;
    sCol *= sL * mix( vec3( 1.0 ), mix( vec3( 0.86, 0.98, 1.14 ), vec3( 1.14, 1.01, 0.86 ), sT.g ), vSl.y );
    sCol *= 0.62 + 0.38 * mac;
    float grime = clamp( 1.25 - sH * 0.55, 0.0, 1.0 ), wet = vSl.w * smoothstep( 0.55, 0.88, grime * 0.62 + ( mac - 0.8 ) * 0.9 + ( 0.5 - sT.r ) * 0.35 + max( vUp, 0.0 ) * 0.10 - step( 0.9, vUp ) * step( sH, 0.04 ) * 0.22 );
    sCol = mix( sCol, vec3( 0.075, 0.115, 0.04 ) * ( 0.45 + 0.75 * sL ), wet * 0.72 );
    sCol *= mix( vec3( 1.0 ), vec3( 0.66, 0.72, 0.74 ), grime * grime * 0.75 * min( 1.0, vSl.w * 3.0 ) );
    sGloss = vSl.z * ( 0.35 + 0.65 * sT.r ) * ( 1.0 - wet );
  #else // nur Fugen und Steine aus der kleinen Textur, mittlere Helligkeit und derselbe dunkle Fuß
    vec4 sT = texture( tSurf, vec3( vSuv.xy, floor( vSuv.z + 0.5 ) ) );
    float grime = clamp( 1.25 - sH * 0.55, 0.0, 1.0 ); sCol *= 0.7 * mix( 1.0, sT.r * sT.r * 1.8, vSl.y ) * mix( vec3( 1.0 ), vec3( 0.66, 0.74, 0.70 ), grime * grime * 0.75 * min( 1.0, vSl.w * 3.0 ) );
  #endif
  sCol *= 1.0 + 0.10 * smoothstep( 2.0, 7.0, sH ) * step( sH, 8.9 );
  float sAO = mix( 0.55, 1.0, smoothstep( -0.05, 0.65, sH ) );
  if ( vUp > 0.6 ) { vec3 g = texture2D( tGround, ( vW.xz - uGround.xy ) * uGround.zw ).rgb; sAO = 1.0 - 0.72 * ( vW.y < -2.0 ? g.g : vW.y > 5.0 ? g.b : g.r ) * ( 1.0 - smoothstep( 0.1, 0.5, sH ) ); }
  diffuseColor.rgb *= sCol * sAO;
  totalEmissiveRadiance += vTint.rgb * vTint.a * 3.0;
`;
const FRAG_NORMAL = `
  #if CC_DETAIL > 0
    vec3 sNg = normal; vec2 nxy = ( sT.ba * 2.0 - 1.0 ) * vSl.x;
    vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 st0 = dFdx( vSuv.xy ), st1 = dFdy( vSuv.xy );
    vec3 q1p = cross( q1, normal ), q0p = cross( normal, q0 ), Tt = q1p * st0.x + q0p * st1.x, Bt = q1p * st0.y + q0p * st1.y; float il = inversesqrt( max( dot( Tt, Tt ), dot( Bt, Bt ) ) + 1e-20 ); normal = normalize( Tt * il * nxy.x + Bt * il * nxy.y + normal );
  #endif
`;
// Glanz: Blinn-Anteil je Licht (Mond auf nassem Pflaster, Fackelschein auf Eisen), nur in der höchsten Stufe
const GLOSS = `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  #if CC_DETAIL > 1
    if ( sGloss > 0.01 ) { vec3 hv = directLight.direction + geometryViewDir; float nh = saturate( dot( geometryNormal, hv ) * inversesqrt( dot( hv, hv ) + 1e-4 ) ); nh *= nh; nh *= nh; nh *= nh; nh *= nh; reflectedLight.directDiffuse += irradiance * sGloss * nh * nh * 0.16 * ( vec3( 0.35 ) + material.diffuseColor * 1.4 ); }
  #endif`;

export function patch(shader) {
  Object.assign(shader.uniforms, SURF_U);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>' + VERT_PARS).replace('#include <fog_vertex>', '#include <fog_vertex>' + VERT_MAIN);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>' + FRAG_PARS).replace('#include <color_fragment>', '#include <color_fragment>' + FRAG_COLOR).replace('#include <normal_fragment_maps>', FRAG_NORMAL)
    .replace('#include <lights_lambert_pars_fragment>', THREE.ShaderChunk.lights_lambert_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', GLOSS));
}

export class SurfMaterial extends THREE.MeshLambertMaterial {
  constructor(o = {}) {
    super(); this.isSurf = true; this.art = 'putz'; this.maps = null; this.defines = { CC_DETAIL: D };
    this.uSurf = new THREE.Vector4(); this.uTile = new THREE.Vector3(1, 1, 7);
    const { art, kachel = 1, ...rest } = o; if (art) this.setArt(art, kachel); this.setValues(rest);
  }
  setArt(art, kachel = 1) { const l = LAYERS[art]; this.art = art; this.kachel = kachel; this.uSurf.set(l.relief, l.kontrast, l.glanz, 0); this.uTile.set(l.u * kachel, l.v * kachel, l.i); return this; }
  onBeforeCompile(shader) { patch(shader); shader.uniforms.uSurf = { value: this.uSurf }; shader.uniforms.uTile = { value: this.uTile }; }
  customProgramCacheKey() { return 'cc-surf-' + D; }
  copy(s) { super.copy(s); if (s.isSurf) { this.art = s.art; this.kachel = s.kachel; this.uSurf = s.uSurf.clone(); this.uTile = s.uTile.clone(); this.moos = s.moos; } return this; }
}
export const surf = (art, color, o = {}) => { const { moos, name, ...r } = o, m = new SurfMaterial({ art, color, ...r }); m.name = name || art; m.moos = moos ?? LAYERS[art].moos; return m; };
// Aliase nach dem Sprachgebrauch der Technik-Kritik
export const localMat = surf;
export const BAKED = Object.assign(new SurfMaterial({ art: 'quader', color: 0xffffff }), { name: 'gebacken' });
export const worldMat = () => BAKED;

// ------------------------------------------------------------------ Netze mit Texturlage: aU (u, v in Metern, Bodenhöhe, Relief), aC (Farbe als Wurzel, Leuchten), aS (Schicht, Kachel, Moos/Glanz)
export function surfCode(mat) { const l = LAYERS[mat.art], k = mat.kachel || 1; return [l.i + 1, Math.round(l.u * k * 10), Math.round(l.v * k * 10), Math.round(Math.min(1, mat.moos ?? l.moos) * 15) + 16 * Math.min(15, Math.round(l.glanz / 0.12))]; }
export function colorCode(c, glow = 0, k = 1) { const f = v => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v * k)))); return [f(c.r), f(c.g), f(c.b), Math.round(255 * glow)]; }
// Ausschnitt der Block-Schicht (eine von 32 Steinflächen) in Metern: [u0, v0, u1, v1]
export const cell = s => { const c = Math.floor(hash(s, 1.7) * 4), r = Math.floor(hash(s, 8.3) * 8); return [(c + 0.012) * 0.5, (r + 0.012) * 0.25, (c + 0.988) * 0.5, (r + 0.988) * 0.25]; };
export const cellUV = (s, la = 0, lb = 0) => { let [a, b, c, d] = cell(s); if (lb && lb < 0.16) b = d - Math.max(0.045, lb * 1.3); if (la > 1.15) c += 0.5 * (Math.round(la / 0.8) - 1); if (lb > 0.75) d += 0.25 * (Math.round(lb / 0.45) - 1); return [[a, b], [c, b], [c, d], [a, d]]; }; // lange Flächen: mehrere Steine nebeneinander
// fester Zufall aus Zahlen (die Burg sieht bei jedem Laden gleich aus)
export const hash = (...a) => { let s = 0; a.forEach((v, i) => (s += v * [12.9898, 78.233, 37.719, 11.13, 5.17, 91.7][i % 6])); s = Math.sin(s) * 43758.5453; return s - Math.floor(s); };

// Sammelt Bauteile zu einem einzigen Netz. Jedes Teil bekommt Farbe, Schicht und Texturlage in Metern; Holz läuft längs der langen Kante.
// Große Bauteilsammlungen hängen oft noch an einer Funktion, die längst fertig ist. Nach dem Verschmelzen der Welt leert die Engine sie (spart rund 30 MB)
const GROSS = []; export function leereKits() { for (const k of GROSS) { k.p = []; k.n = []; k.u = []; k.c = []; k.s = []; k.i = []; } GROSS.length = 0; }
export class Kit {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3(); this.ground = null; this.v = new THREE.Vector3(); }
  get count() { return this.p.length / 3; }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, order = 'YXZ') { this.m.makeRotationFromEuler(new THREE.Euler(rx, ry, rz, order)).setPosition(x, y, z); this.nm.setFromMatrix4(this.m); return this; }
  // Fläche aus 3 oder 4 Punkten (gegen den Uhrzeigersinn), uv in Metern
  face(pts, uvs, mat, tint = 1, nrm) {
    const b = this.count, v = this.v, w = pts.map(q => v.set(...q).applyMatrix4(this.m).toArray());
    const cc = colorCode(mat.color, LAYERS[mat.art].leucht || 0, tint), sc = surfCode(mat); let N = nrm;
    if (!N) { const [a, d, e] = w, x1 = d[0] - a[0], y1 = d[1] - a[1], z1 = d[2] - a[2], x2 = e[0] - a[0], y2 = e[1] - a[1], z2 = e[2] - a[2]; const n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = Math.hypot(...n) || 1; N = n.map(k => k / l); if (l < 1e-9) return this; }
    w.forEach((q, k) => { this.p.push(...q); this.n.push(...(Array.isArray(N[0]) ? v.set(...N[k]).applyMatrix3(this.nm).normalize().toArray() : N)); this.u.push(uvs[k][0], uvs[k][1], this.ground ?? -99, LAYERS[mat.art].relief); this.c.push(...cc); this.s.push(...sc); });
    this.i.push(b, b + 1, b + 2); if (pts.length === 4) this.i.push(b, b + 2, b + 3); return this;
  }
  // Quader um den Ursprung der aktuellen Lage. o: { x, y, z, top (Verjüngung oben), uv: 'welt' (Fuge läuft durch), seed, tint, skip: 'xXyYzZ' }
  box(w, h, d, mat, o = {}) {
    const { x = 0, y = 0, z = 0, bev = 0, skip = '', tint = 1, seed = 0 } = o, X = w / 2, Y = h / 2, Z = d / 2;
    const tx = o.topX ?? X, tz = o.topZ ?? Z; // obere Kanten (für Schrägen)
    const wood = mat.art === 'dielen', stein = mat.art === 'block', s1 = hash(seed, w, h, d, x) * 9, s2 = hash(seed + 3, x, y, z) * 9;
    const P = [[-X, -Y, Z], [X, -Y, Z], [tx, Y, tz], [-tx, Y, tz], [X, -Y, -Z], [-X, -Y, -Z], [-tx, Y, -tz], [tx, Y, -tz]].map(q => [q[0] + x, q[1] + y, q[2] + z]);
    const L = { x: w, y: h, z: d }, long = w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z';
    const F = (k, ids, a, b) => { if (skip.includes(k)) return; let la = L[a], lb = L[b], sw = false; if (wood && (b === long || (a !== long && lb > la))) sw = true;
      const uv = stein ? cellUV(seed * 3.1 + x + y * 2 + z + k.charCodeAt(0) * 0.7, la, lb) : [[0, 0], [la, 0], [la, lb], [0, lb]].map(([p, q]) => { if (sw) [p, q] = [q, p]; const l2 = sw ? la : lb; if (wood) { const n = Math.max(1, Math.round(l2 / 0.24)), row = n < 5 ? Math.floor(s2 % (5 - n)) : 0; return [p + s1, (row + (n === 1 ? 0.06 + 0.88 * (q / l2) : (q / l2) * n)) * 0.2]; } return o.uv === 'null' ? [p, q] : [p + s1, q + s2]; });
      this.face(ids.map(i => P[i]), uv, mat, tint); };
    F('Z', [0, 1, 2, 3], 'x', 'y'); F('z', [4, 5, 6, 7], 'x', 'y'); F('X', [1, 4, 7, 2], 'z', 'y'); F('x', [5, 0, 3, 6], 'z', 'y'); F('Y', [3, 2, 7, 6], 'x', 'z'); F('y', [5, 4, 1, 0], 'x', 'z');
    return this;
  }
  // Rotationskörper: profil = [[r, y], …] von unten nach oben (Außenseite), n Seiten, weich = runde Normalen, uk = Umfangs-Maßstab je Ring
  lathe(profil, n, mat, { a0 = 0, sweep = Math.PI * 2, weich = true, tint = 1, seed = 0, ring = false } = {}) {
    const off = hash(seed, n) * 5, stein = mat.art === 'block'; let v0 = 0;
    for (let k = 0; k < profil.length - 1; k++) {
      const [r0, y0] = profil[k], [r1, y1] = profil[k + 1], sl = Math.hypot(r1 - r0, y1 - y0), ny = (r0 - r1) / (sl || 1), nr = (y1 - y0) / (sl || 1); if (sl < 1e-5) continue; const vh = stein ? Math.min(0.242, Math.max(0.05, sl)) : sl;
      const C = (ring ? (r0 + r1) / 2 : Math.max(...profil.map(q => q[0]))) * sweep, tile = LAYERS[mat.art].u, U = sweep > 6.2 ? Math.max(1, Math.round(C / tile)) * tile : C; // geschlossener Umfang ohne Naht
      for (let i = 0; i < n; i++) { const a = a0 + sweep * i / n, b = a0 + sweep * (i + 1) / n, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), m = (a + b) / 2;
        const N = weich ? [[sa * nr, ny, ca * nr], [sb * nr, ny, cb * nr], [sb * nr, ny, cb * nr], [sa * nr, ny, ca * nr]] : Array(4).fill([Math.sin(m) * nr, ny, Math.cos(m) * nr]);
        const ro = ring && !stein ? k * 0.7 : 0; if (stein) v0 = Math.floor(hash(k, seed, n) * 8) * 0.25 + 0.004; this.face([[sa * r0, y0, ca * r0], [sb * r0, y0, cb * r0], [sb * r1, y1, cb * r1], [sa * r1, y1, ca * r1]], [[U * i / n + off + ro, v0], [U * (i + 1) / n + off + ro, v0], [U * (i + 1) / n + off + ro, v0 + vh], [U * i / n + off + ro, v0 + vh]], mat, tint, N); }
      v0 += sl;
    } return this;
  }
  geometry() {
    if (this.p.length > 9000) GROSS.push(this); // siehe leereKits
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(this.u, 4));
    g.setAttribute('aC', new THREE.Uint8BufferAttribute(this.c, 4, true)); g.setAttribute('aS', new THREE.Uint8BufferAttribute(this.s, 4)); g.setIndex(this.i); return g;
  }
}

// Beliebiges Netz auf das Oberflächen-Format bringen. pick(r, g, b) -> { mat, color, glow } erlaubt Farben aus einer Palettentextur.
export function surfGeometry(geo, mat, { scale = 1, seed = 0, grain = null } = {}) {
  const src = geo.index ? geo.toNonIndexed() : geo, P = src.attributes.position, Nn = src.attributes.normal, n = P.count, u = new Float32Array(n * 4), c = new Uint8Array(n * 4), s = new Uint8Array(n * 4);
  const mats = Array.isArray(mat) ? mat : null, m0 = mats ? null : mat, comp = (mats || mat.art === 'dielen' || mat.art === 'block') ? components(P) : null;
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), fn = new THREE.Vector3(), T = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    const m = mats ? mats[i / 3] : m0, sc = surfCode(m.mat || m), cc = m.code || colorCode(m.color, LAYERS[m.art].leucht || 0), wood = (m.mat || m).art === 'dielen';
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); d.fromBufferAttribute(P, i + 2); fn.crossVectors(e1.subVectors(b, a), e2.subVectors(d, a)).normalize();
    const C = wood && comp ? comp[i / 3] : null; let G = grain || (C && C.axis);
    const block = (m.mat || m).art === 'block' && comp ? comp[i / 3] : null, ce = block ? cell(block.id + seed + (Math.abs(fn.x) > 0.6 ? 0.3 : Math.abs(fn.y) > 0.6 ? 0.6 : 0)) : null;
    for (let k = 0; k < 3; k++) {
      const q = k === 0 ? a : k === 1 ? b : d; let U, V;
      if (G) { if (Math.abs(fn.dot(G)) > 0.75) { T.set(G.y, G.z, G.x).cross(G).normalize(); e1.crossVectors(G, T); U = q.dot(T); V = q.dot(e1); } else { T.crossVectors(fn, G).normalize(); U = q.dot(G); V = q.dot(T); }
        if (C) { const w = Math.max(0.02, C.width * scale), v = V * scale + w * 4.5, cnt = Math.max(1, Math.round(w / 0.24)); V = (Math.floor(C.id * 7 + seed) % 4) * 0.2 + (cnt === 1 ? 0.012 + 0.176 * (v / w - Math.floor(v / w)) : v) ; U = U * scale + C.id * 1.7; } }
      else { const ax = Math.abs(fn.x), ay = Math.abs(fn.y), az = Math.abs(fn.z); if (ay > ax && ay > az) { U = q.x; V = q.z; } else if (ax > az) { U = q.z; V = q.y; } else { U = q.x; V = q.y; } if (block) { const { mn, mx } = block, i0 = ay > ax && ay > az ? 0 : ax > az ? 2 : 0, i1 = ay > ax && ay > az ? 2 : 1, su = mx[i0] - mn[i0], sv = mx[i1] - mn[i1], sw = sv > su * 1.6; let p = (U - mn[i0]) / (su || 1), r = (V - mn[i1]) / (sv || 1); if (sw) [p, r] = [r, p]; const l = Math.max(su, sv) * scale, w = Math.min(su, sv) * scale; U = ce[0] + p * (ce[2] - ce[0] + 0.5 * (l > 1.15 ? Math.round(l / 0.8) - 1 : 0)); V = ce[1] + r * (ce[3] - ce[1] + 0.25 * (w > 0.75 ? Math.round(w / 0.45) - 1 : 0)); } else { U = U * scale + seed * 1.3; V = V * scale + seed * 0.7; } }
      u.set([U, V, -99, LAYERS[(m.mat || m).art].relief], (i + k) * 4); c.set(cc, (i + k) * 4); s.set(sc, (i + k) * 4);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', P.clone()); if (Nn) g.setAttribute('normal', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => Nn.array.length === n * 3 && !Nn.normalized ? Nn.array[i] : Nn.getComponent(Math.floor(i / 3), i % 3)), 3)); else g.computeVertexNormals();
  g.setAttribute('aU', new THREE.BufferAttribute(u, 4)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4)); return g;
}
// Zusammenhängende Teile eines Netzes mit Längsachse (für die Holzmaserung): je Dreieck { id, axis, width }
export function components(P) {
  const n = P.count, key = new Map(), par = [], id = new Int32Array(n); const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 500)},${Math.round(P.getY(i) * 500)},${Math.round(P.getZ(i) * 500)}`; let v = key.get(k); if (v === undefined) { v = par.length; par.push(v); key.set(k, v); } id[i] = v; }
  for (let i = 0; i < n; i += 3) { const a = find(id[i]); par[find(id[i + 1])] = a; par[find(id[i + 2])] = a; }
  const G = new Map(); for (let i = 0; i < n; i++) { const r = find(id[i]); let g = G.get(r); if (!g) G.set(r, (g = { id: G.size, pts: [] })); g.pts.push(P.getX(i), P.getY(i), P.getZ(i)); }
  for (const g of G.values()) { const p = g.pts, N = p.length / 3; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; mn[k] = Math.min(mn[k], p[i]); mx[k] = Math.max(mx[k], p[i]); }
    const c = mn.map((v, k) => (v + mx[k]) / 2), M = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < p.length; i += 3) { const x = p[i] - c[0], y = p[i + 1] - c[1], z = p[i + 2] - c[2]; M[0] += x * x; M[1] += y * y; M[2] += z * z; M[3] += x * y; M[4] += x * z; M[5] += y * z; } for (let k = 0; k < 6; k++) M[k] /= N;
    const { val, vec } = eigen3(M), o = [0, 1, 2].sort((a, b) => val[b] - val[a]); let ax = o[0]; if (val[o[0]] - val[o[1]] < val[o[1]] - val[o[2]] && val[o[2]] > 0.08 * val[o[1]]) ax = o[2]; // Fass: Achse mit eigenem Trägheitswert
    const A = new THREE.Vector3(vec[0][ax], vec[1][ax], vec[2][ax]).normalize(); for (const e of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const E = new THREE.Vector3(...e); if (Math.abs(A.dot(E)) > 0.985) A.copy(E); }
    const S = [0, 1, 2].filter(k => k !== ax).map(k => Math.sqrt(Math.max(0, val[k])) * 2); g.mn = mn; g.mx = mx; g.axis = A; g.width = Math.max(...S); }
  const out = []; for (let i = 0; i < n; i += 3) out.push(G.get(find(id[i]))); return out;
}
function eigen3([xx, yy, zz, xy, xz, yz]) { // Jacobi-Verfahren für symmetrische 3×3-Matrizen
  const A = [[xx, xy, xz], [xy, yy, yz], [xz, yz, zz]], V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 12; it++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) { if (Math.abs(A[p][q]) < 1e-10) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
    for (let k = 0; k < 3; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; } for (let k = 0; k < 3; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; } for (let k = 0; k < 3; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; } }
  return { val: [A[0][0], A[1][1], A[2][2]], vec: V };
}
// Netze im Oberflächen-Format verschmelzen: list = [{ geo, matrix, tint (Farbe), ground }]
const v3 = new THREE.Vector3(), n3 = new THREE.Matrix3();
export function mergeSurf(list) {
  let nv = 0, ni = 0; for (const { geo } of list) { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
  const p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), u = new Float32Array(nv * 4), c = new Uint8Array(nv * 4), s = new Uint8Array(nv * 4), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, q = 0;
  for (const { geo, matrix, tint, ground } of list) {
    const A = geo.attributes, k = A.position.count, neg = matrix.determinant() < 0, e = matrix.elements, P = A.position.array, N = A.normal.array, ns = A.normal.itemSize; n3.getNormalMatrix(matrix);
    for (let i = 0; i < k; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], t = (o + i) * 3; p[t] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[t + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[t + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      v3.set(N[i * ns], N[i * ns + 1], N[i * ns + 2]).applyMatrix3(n3).normalize(); if (!(v3.lengthSq() > 0.5)) v3.set(0, 1, 0); const w = (o + i) * 4; n[w] = Math.round(v3.x * 127); n[w + 1] = Math.round(v3.y * 127); n[w + 2] = Math.round(v3.z * 127); }
    u.set(A.aU.array, o * 4); if (ground !== undefined) for (let i = 0; i < k; i++) if (u[(o + i) * 4 + 2] < -90) u[(o + i) * 4 + 2] = ground;
    c.set(A.aC.array, o * 4); s.set(A.aS.array, o * 4); if (tint && (tint.r !== 1 || tint.g !== 1 || tint.b !== 1)) { const f = [tint.r, tint.g, tint.b].map(Math.sqrt); for (let i = 0; i < k; i++) for (let j = 0; j < 3; j++) c[(o + i) * 4 + j] *= f[j]; }
    const I = geo.index ? geo.index.array : null, m = I ? I.length : k; for (let i = 0; i < m; i += 3) { const a = I ? I[i] : i, b = I ? I[i + 1] : i + 1, d = I ? I[i + 2] : i + 2; ix[q++] = o + a; ix[q++] = o + (neg ? d : b); ix[q++] = o + (neg ? b : d); }
    o += k;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(u, 4)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

// ------------------------------------------------------------------ Texturen auf der Grafikkarte zeichnen
const NOISE = `
float h1( float p ){ p = fract( p * 0.1031 ); p *= p + 33.33; p *= p + p; return fract( p ); }
float h2( vec2 p ){ vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec2 h22( vec2 p ){ return vec2( h2( p ), h2( p + 71.7 ) ); }
float vn( vec2 p, vec2 per ){ vec2 i = floor( p ), f = fract( p ); f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); vec2 a = mod( i, per ), b = mod( i + 1.0, per ); return mix( mix( h2( a ), h2( vec2( b.x, a.y ) ), f.x ), mix( h2( vec2( a.x, b.y ) ), h2( b ), f.x ), f.y ); }
float fbm( vec2 uv, vec2 per ){ float s = 0.0, a = 0.5; for( int i = 0; i < 5; i++ ){ s += a * vn( uv * per, per ); per *= 2.0; uv += 0.137; a *= 0.5; } return s / 0.97; }
float inbox( vec2 q, vec2 hf, float r ){ vec2 d = abs( q ) - hf + r; return r - length( max( d, 0.0 ) ) - min( max( d.x, d.y ), 0.0 ); }
// Voronoi mit echtem Kantenabstand: xy = Zellkennung, z = Abstand zur Kante, Versatz zum Kern in off
vec3 voro( vec2 uv, vec2 n, float jit, out vec2 off ){ vec2 x = uv * n, c = floor( x ), f = x - c, mg, mr; float md = 9.0;
  for( int j = -1; j <= 1; j++ ) for( int i = -1; i <= 1; i++ ){ vec2 g = vec2( i, j ), o = 0.5 + ( h22( mod( c + g, n ) ) - 0.5 ) * jit, r = g + o - f; float d = dot( r, r ); if( d < md ){ md = d; mr = r; mg = g; } }
  float e = 9.0; for( int j = -2; j <= 2; j++ ) for( int i = -2; i <= 2; i++ ){ vec2 g = mg + vec2( i, j ), o = 0.5 + ( h22( mod( c + g, n ) ) - 0.5 ) * jit, r = g + o - f; if( dot( mr - r, mr - r ) > 1e-4 ) e = min( e, dot( 0.5 * ( mr + r ), normalize( r - mr ) ) ); }
  off = -mr; return vec3( mod( c + mg, n ), e ); }
`;
const HEIGHT = `
varying vec2 vUv; uniform float uK;
${NOISE}
// Ergebnis: x = Höhe (m), y = Helligkeit, z = warm/kalt
vec3 quader( vec2 uv ){
  vec2 w = vec2( fbm( uv, vec2( 9.0 ) ), fbm( uv + 0.37, vec2( 9.0 ) ) ) - 0.5; vec2 q = fract( uv + w * 0.011 );
  float sum = 0.0, y0 = 0.0, hh = 0.0, row = 0.0; for( int i = 0; i < 9; i++ ) sum += 0.68 + 0.64 * h1( float( i ) * 7.3 + 1.0 );
  float acc = 0.0; for( int i = 0; i < 9; i++ ){ float t = ( 0.68 + 0.64 * h1( float( i ) * 7.3 + 1.0 ) ) / sum; if( q.y >= acc && q.y < acc + t ){ y0 = acc; hh = t; row = float( i ); } acc += t; }
  float n = 5.0 + floor( h1( row * 3.1 + 5.0 ) * 2.99 ), x = q.x * n + h1( row * 9.7 ) * n, j = floor( x );
  #define BB( k ) ( ( k ) + ( h2( vec2( mod( k, n ), row + 11.0 ) ) - 0.5 ) * 0.62 )
  if( x < BB( j ) ) j -= 1.0; else if( x >= BB( j + 1.0 ) ) j += 1.0;
  float a = BB( j ), b = BB( j + 1.0 ); vec2 id = vec2( mod( j, n ), row ); float ph = hh * 4.0, by = ( q.y - y0 ) * 4.0;
  if( h2( id + 40.0 ) > 0.86 && ph > 0.42 ){ ph *= 0.5; if( by > ph ){ by -= ph; id += 60.0; } }
  vec2 hf = vec2( ( b - a ) / n * 2.0, ph * 0.5 ), p = vec2( ( x - ( a + b ) * 0.5 ) / n * 4.0, by - hf.y ); float r1 = h2( id ), r2 = h2( id + 17.0 );
  float nz = fbm( uv, vec2( 26.0 ) ), lo = fbm( uv + 0.71, vec2( 7.0 ) );
  float d = inbox( p, hf - 0.013, 0.035 + 0.05 * r2 ) - smoothstep( 0.55, 0.78, lo ) * 0.035 * smoothstep( 0.3, 0.7, nz ) - ( nz - 0.5 ) * 0.02;
  float in1 = smoothstep( -0.002, 0.012, d ), h = smoothstep( 0.0, 0.05, d ) * 0.026 + smoothstep( 0.0, 0.2, d ) * 0.010 + in1 * ( dot( p, h22( id + 5.0 ) - 0.5 ) * 0.045 + ( r1 - 0.5 ) * 0.012 );
  float hau = fbm( uv + r1, vec2( 40.0, 17.0 ) ); h += in1 * ( hau - 0.5 ) * 0.008; float cr = abs( fbm( uv + 0.21, vec2( 5.0 ) ) - 0.5 ); float riss = smoothstep( 0.012, 0.0, cr ) * step( 0.84, r2 ) * smoothstep( 0.0, 0.3, p.x * ( r1 - 0.5 ) * 8.0 + 0.1 ) * in1; h -= riss * 0.012;
  float L = 0.70 + 0.55 * r1 + ( r2 > 0.9 ? 0.22 : 0.0 ) - ( r2 < 0.08 ? 0.22 : 0.0 ); L *= 0.86 + 0.14 * p.y / hf.y + 0.30 * ( lo - 0.5 ) + 0.18 * ( hau - 0.5 ); L *= 1.0 - 0.45 * riss;
  return vec3( h, mix( 0.40 + 0.2 * nz, L, in1 ), mix( 0.62, 0.5 + ( h2( id + 29.0 ) - 0.5 ) * 0.95, in1 ) ); }
vec3 bruch( vec2 uv ){ vec2 w = vec2( fbm( uv, vec2( 8.0 ) ), fbm( uv + 0.37, vec2( 8.0 ) ) ) - 0.5, o; vec3 v = voro( uv + w * 0.03, vec2( 8.0, 13.0 ), 0.82, o ); float r = h2( v.xy + 3.0 ), nz = fbm( uv, vec2( 24.0 ) ); float d = v.z * 0.28 - 0.014 - ( nz - 0.5 ) * 0.018;
  float in1 = smoothstep( -0.002, 0.012, d ), h = in1 * 0.004 + smoothstep( 0.0, 0.045, d ) * 0.022 + smoothstep( 0.0, 0.12, d ) * 0.012 + in1 * ( dot( o, h22( v.xy + 9.0 ) - 0.5 ) * 0.022 + ( nz - 0.5 ) * 0.010 );
  return vec3( h, mix( 0.5 + 0.2 * nz, ( 0.78 + 0.44 * r ) * ( 0.9 + 0.25 * ( nz - 0.5 ) + 0.12 * o.y ), in1 ), mix( 0.6, h2( v.xy + 31.0 ), in1 ) ); }
vec3 pflaster( vec2 uv ){ vec2 w = vec2( fbm( uv, vec2( 7.0 ) ), fbm( uv + 0.37, vec2( 7.0 ) ) ) - 0.5, o; vec3 v = voro( uv + w * 0.035, vec2( 8.0 ), 0.72, o ); float r = h2( v.xy + 3.0 ), nz = fbm( uv, vec2( 30.0 ) ), lo = fbm( uv + 0.6, vec2( 5.0 ) ); float d = v.z * 0.5 - 0.022 - ( nz - 0.5 ) * 0.022;
  float in1 = smoothstep( -0.003, 0.014, d ), h = smoothstep( 0.0, 0.055, d ) * 0.030 + smoothstep( 0.0, 0.2, d ) * 0.010 + in1 * ( dot( o, h22( v.xy + 9.0 ) - 0.5 ) * 0.035 + ( r - 0.5 ) * 0.012 + ( nz - 0.5 ) * 0.007 );
  return vec3( h, mix( 0.34 + 0.25 * nz, ( 0.72 + 0.5 * r ) * ( 0.9 + 0.28 * ( lo - 0.5 ) + 0.16 * ( nz - 0.5 ) ), in1 ), mix( 0.68, h2( v.xy + 31.0 ), in1 ) ); }
vec3 fels( vec2 uv ){ vec2 w = vec2( fbm( uv, vec2( 5.0 ) ), fbm( uv + 0.37, vec2( 5.0 ) ) ) - 0.5, o, o2; vec3 v = voro( uv + w * 0.16, vec2( 6.0, 8.0 ), 0.9, o ), v2 = voro( uv + w * 0.10 + 0.5, vec2( 17.0, 22.0 ), 0.95, o2 ); float nz = fbm( uv, vec2( 21.0 ) ), lo = fbm( uv + 0.6, vec2( 3.0 ) );
  float h = dot( o, h22( v.xy + 9.0 ) - 0.5 ) * 0.26 + dot( o2, h22( v2.xy + 5.0 ) - 0.5 ) * 0.055 + ( nz - 0.5 ) * 0.05; h -= smoothstep( 0.07, 0.0, v.z ) * 0.05;
  float str = fbm( vec2( uv.x + w.x * 0.1, uv.y + w.y * 0.12 ), vec2( 3.0, 26.0 ) ); h += ( str - 0.5 ) * 0.035;
  return vec3( h, ( 0.78 + 0.34 * h2( v.xy + 3.0 ) + 0.16 * ( h2( v2.xy ) - 0.5 ) ) * ( 0.86 + 0.5 * ( str - 0.5 ) + 0.35 * ( lo - 0.5 ) ), 0.5 + ( h2( v.xy + 31.0 ) - 0.5 ) * 0.5 + ( lo - 0.5 ) * 0.6 ); }
vec3 dielen( vec2 uv ){ float r = floor( uv.y * 8.0 ), f = fract( uv.y * 8.0 ) - 0.5, k = h1( r * 5.7 + 2.0 ), k2 = h1( r * 3.3 + 8.0 ); float x0 = fract( uv.x - k ), e = min( x0, 1.0 - x0 ) * 3.2; if( r < 4.0 ) e = 9.0;
  vec2 kn = vec2( fract( uv.x - k2 * 1.7 + 0.5 ) - 0.5, f + ( k - 0.5 ) * 0.5 ) * vec2( 3.2, 0.2 ); float ast = exp( -dot( kn * vec2( 0.55, 1.6 ), kn * vec2( 0.55, 1.6 ) ) * 900.0 ), bend = exp( -abs( kn.x ) * 7.0 ) * 0.010 * sign( kn.y );
  float g1 = fbm( vec2( uv.x + k, uv.y - bend / 1.6 ), vec2( 5.0, 150.0 ) ), g2 = fbm( vec2( uv.x + k2, uv.y - bend / 1.6 ), vec2( 3.0, 56.0 ) ); float d = min( ( 0.5 - abs( f ) ) * 0.2 - 0.003, e - 0.003 ) - ( fbm( uv, vec2( 30.0, 16.0 ) ) - 0.5 ) * 0.006;
  float in1 = smoothstep( -0.001, 0.005, d ), h = in1 * 0.004 + smoothstep( 0.0, 0.018, d ) * 0.006 + in1 * ( ( g1 - 0.5 ) * 0.006 + ( g2 - 0.5 ) * 0.006 + f * ( k - 0.5 ) * 0.01 - ast * 0.002 );
  float nag = ( r < 4.0 ? 0.0 : smoothstep( 0.013, 0.008, length( vec2( e - 0.06, ( abs( f ) - 0.27 ) * 0.2 ) ) ) );
  float L = ( 0.72 + 0.5 * k ) * ( 0.92 + 0.6 * ( g2 - 0.5 ) + 0.4 * ( g1 - 0.5 ) ) * ( 1.0 - 0.5 * ast ); return vec3( h + nag * 0.004, mix( 0.16, L * ( 1.0 - 0.65 * nag ), in1 ), 0.45 + ( k2 - 0.5 ) * 0.5 + ( g2 - 0.5 ) * 0.4 ); }
vec3 schiefer( vec2 uv ){ float R = 8.0, N = 10.0, y = uv.y * R, row = floor( y ), f = fract( y ); vec3 best = vec3( -1.0, 0.2, 0.5 );
  for( int k = 1; k >= 0; k-- ){ float rr = mod( row - float( k ), R ), ff = f + float( k ), x = uv.x * N + ( mod( rr, 2.0 ) * 0.5 ) + ( h1( rr + 3.0 ) - 0.5 ) * 0.3, c = floor( x ), jx = fract( x ) - 0.5; vec2 id = vec2( mod( c, N ), rr ); float r = h2( id + 7.0 ), r2 = h2( id + 19.0 );
    float hw = 0.488 - 0.02 * r2, low = 0.02 + 0.16 * r2 * r2 + jx * ( r - 0.5 ) * 0.16 + 0.55 * max( 0.0, abs( jx ) - 0.34 ) + ( fbm( uv, vec2( 40.0 ) ) - 0.5 ) * 0.10; float d = min( ( hw - abs( jx ) ) * 0.24, ( ff - low ) * 0.25 );
    if( d > 0.0 ){ float h = 0.030 * ( 1.6 - ff ) + smoothstep( 0.0, 0.012, d ) * 0.008 + jx * ( r - 0.5 ) * 0.012 + ( fbm( uv + r, vec2( 14.0, 40.0 ) ) - 0.5 ) * 0.006; if( h > best.x ) best = vec3( h, ( 0.62 + 0.75 * r ) * ( 0.94 + 0.30 * ( fbm( uv + r, vec2( 10.0, 30.0 ) ) - 0.5 ) ) * ( 1.0 - 0.45 * smoothstep( 1.0, 1.22, ff ) ), 0.5 + ( r2 - 0.5 ) * 0.9 ); } }
  if( best.x < -0.5 ) best = vec3( -0.012, 0.22, 0.5 ); return best; }
vec3 erde( vec2 uv ){ vec2 o, o2; float lo = fbm( uv, vec2( 4.0 ) ), nz = fbm( uv + 0.2, vec2( 17.0 ) ), hi = fbm( uv + 0.4, vec2( 60.0 ) ); vec3 v = voro( uv + ( nz - 0.5 ) * 0.01, vec2( 20.0 ), 0.9, o ), v2 = voro( uv + ( lo - 0.5 ) * 0.05, vec2( 44.0 ), 0.95, o2 ); float r = h2( v.xy + 3.0 ), rad = 0.12 + 0.24 * h2( v.xy + 8.0 );
  float st = step( 0.80, r ) * smoothstep( rad, rad - 0.10, length( o * vec2( 1.0, 1.3 ) ) ); float kl = h2( v2.xy ); float h = ( lo - 0.5 ) * 0.05 + ( nz - 0.5 ) * 0.045 + ( hi - 0.5 ) * 0.012 + st * 0.030 * ( 1.0 - dot( o, o ) * 3.0 ) + smoothstep( 0.0, 0.2, v2.z ) * 0.006 * kl;
  return vec3( h, mix( 0.62 + 0.42 * lo + 0.40 * nz + 0.18 * ( kl - 0.5 ), 1.25 + 0.3 * h2( v.xy ), st ), mix( 0.35 + 0.4 * nz, 0.25, st ) ); }
vec3 putz( vec2 uv ){ float lo = fbm( uv, vec2( 3.0 ) ), nz = fbm( uv + 0.2, vec2( 11.0 ) ), st = fbm( uv + vec2( nz * 0.05, lo * 0.04 ), vec2( 9.0, 24.0 ) ); return vec3( ( nz - 0.5 ) * 0.030 + ( st - 0.5 ) * 0.012, 0.55 + 0.62 * lo + 0.30 * ( st - 0.5 ), 0.2 + 0.6 * nz ); }
vec3 block( vec2 uv ){ vec2 q = uv * vec2( 4.0, 8.0 ), id = floor( q ), p = ( q - id - 0.5 ) * vec2( 0.5, 0.25 ); float r1 = h2( id + 3.0 ), r2 = h2( id + 23.0 ), nz = fbm( uv + r1, vec2( 22.0 ) ), lo = fbm( uv + r2, vec2( 7.0 ) ), hi = fbm( uv, vec2( 60.0 ) );
  float d = inbox( p, vec2( 0.25, 0.125 ) - 0.003, 0.02 + 0.03 * r2 ) - ( nz - 0.42 ) * 0.022 - smoothstep( 0.56, 0.75, lo ) * 0.03 * smoothstep( 0.4, 0.7, nz ); float in1 = smoothstep( -0.004, 0.010, d );
  float h = smoothstep( -0.004, 0.030, d ) * 0.016 + smoothstep( 0.0, 0.11, d ) * 0.005 + ( nz - 0.5 ) * 0.012 + ( hi - 0.5 ) * 0.004 + dot( p, h22( id + 5.0 ) - 0.5 ) * 0.02;
  return vec3( h, ( 0.86 + 0.28 * r1 ) * ( 0.94 + 0.30 * ( lo - 0.5 ) + 0.26 * ( nz - 0.5 ) + 0.5 * p.y ) * mix( 0.62, 1.0, in1 ) * ( 1.0 + 0.16 * smoothstep( 0.03, 0.008, d ) * in1 ), 0.5 + ( r2 - 0.5 ) * 0.6 ); }
void main(){ vec3 r; if( uK > 7.5 ) r = block( vUv ); else if( uK < 0.5 ) r = quader( vUv ); else if( uK < 1.5 ) r = bruch( vUv ); else if( uK < 2.5 ) r = pflaster( vUv ); else if( uK < 3.5 ) r = fels( vUv ); else if( uK < 4.5 ) r = dielen( vUv ); else if( uK < 5.5 ) r = schiefer( vUv ); else if( uK < 6.5 ) r = erde( vUv ); else r = putz( vUv ); gl_FragColor = vec4( r, 1.0 ); }`;
// Zweiter Gang: Normalen aus der Höhe, dunkle Vertiefungen, helle Kanten, gemaltes Oberlicht; Helligkeit auf Mittelwert 1
const PACK = `
varying vec2 vUv; uniform sampler2D tH; uniform vec2 uM; uniform float uN, uCav;
void main(){ vec2 e = vec2( 1.0 / uN, 0.0 ); vec4 c = texture2D( tH, vUv ); float hx = textureLod( tH, vUv + e.xy, 0.0 ).r - textureLod( tH, vUv - e.xy, 0.0 ).r, hy = textureLod( tH, vUv + e.yx, 0.0 ).r - textureLod( tH, vUv - e.yx, 0.0 ).r;
  vec3 n = normalize( vec3( - vec2( hx, hy ) * uN / ( 2.0 * uM ), 1.0 ) ); float mean = textureLod( tH, vec2( 0.5 ), 12.0 ).g, c1 = c.r - textureLod( tH, vUv, 3.0 ).r, c2 = c.r - textureLod( tH, vUv, 5.0 ).r;
  float L = c.g / mean * clamp( 1.0 + c1 * uCav * 1.6 + c2 * uCav, 0.45, 1.45 ) + n.y * 0.16; gl_FragColor = vec4( sqrt( clamp( L, 0.0, 1.8 ) / 1.8 ), clamp( c.b, 0.0, 1.0 ), n.xy * 0.5 + 0.5 ); }`;

export let surfTexture = null;
export async function initMaterials(renderer, q = Q) {
  const N = q.detail ? 1024 : 256, // Stufe „niedrig“: 3 MB statt 48
     gl = renderer.getContext(), rt = new THREE.WebGLArrayRenderTarget(N, N, 9, { depthBuffer: false }), T = rt.texture;
  T.wrapS = T.wrapT = THREE.RepeatWrapping; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.generateMipmaps = false; T.anisotropy = q.detail > 1 ? 8 : q.detail ? 4 : 1; T.colorSpace = THREE.NoColorSpace; T.name = 'Oberflächen';
  const h = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const m1 = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: HEIGHT, uniforms: { uK: { value: 0 } }, depthTest: false, depthWrite: false }), m2 = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: PACK, uniforms: { tH: { value: h.texture }, uM: { value: new THREE.Vector2() }, uN: { value: N }, uCav: { value: 14 } }, depthTest: false, depthWrite: false });
  const paint = () => {
    const alt = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false;
    for (const l of ['quader', 'bruch', 'pflaster', 'fels', 'dielen', 'schiefer', 'erde', 'putz', 'block'].map(n => LAYERS[n])) {
      m1.uniforms.uK.value = l.i; quad.material = m1; renderer.setRenderTarget(h); renderer.render(quad, cam);
      m2.uniforms.uM.value.set(l.u, l.v); m2.uniforms.uCav.value = l.i === 3 ? 4 : l.i === 4 ? 40 : 14; quad.material = m2; renderer.setRenderTarget(rt, l.i); renderer.render(quad, cam);
    }
    renderer.setRenderTarget(alt); renderer.autoClear = auto;
    const t = renderer.properties.get(T).__webglTexture; renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); renderer.state.unbindTexture();
  };
  paint(); surfTexture = T; SURF_U.tSurf.value = T; h.dispose(); m1.dispose(); m2.dispose(); quad.geometry.dispose();
}

// Papier und Kreide dicht an einer Flamme: Die Helligkeit läuft weich gegen das 1,1-Fache der eigenen Farbe, damit die Schrift lesbar bleibt
export function gedeckelt(mat) {
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float e = max(max(diffuseColor.r, diffuseColor.g), max(diffuseColor.b, 0.05)), l = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) / e; if (l > 0.6) outgoingLight *= (0.6 + 0.5 * (1.0 - exp((0.6 - l) / 0.5))) / l; }\n#include <opaque_fragment>'); };
  mat.customProgramCacheKey = () => 'gedeckelt'; return mat;
}
