// Himmel, Mond- und Umgebungslicht, Wetterleuchten. dawn (0…1) = Fortschritt der Nacht: 0 = tiefe Nacht, 0,62 = erstes Grau, 1 = Sonnenaufgang
// Der Mond wandert mit dem Fortschritt vom Burgturm (Nordwest) über das Meer (Südwest); die Sonne geht im Südosten über dem Meer auf.
import * as THREE from 'three';
import { Q } from './quality.js';

export const FOG_OUT = 0x1b2840;
export const MOON_DIR = new THREE.Vector3(-0.38, 0.5, -0.78).normalize(); // wird laufend nachgeführt
export const SUN_DIR = new THREE.Vector3(0.36, 0.1, 0.93).normalize();
const V = () => new THREE.Vector3(), C = h => new THREE.Color(h);
// Gemeinsame Uniforms: nature.js (Wasser, Nebelkarten, Strahlen) liest dieselben Farben wie der Himmel
export const SKY = {
  uTime: { value: 0 }, uFlash: { value: 0 }, uFlashDir: { value: V().set(0, 0.3, -1) }, uStars: { value: 1 }, uSunK: { value: 0 }, uMoonK: { value: 1 },
  uZen: { value: C(0) }, uHor: { value: C(0) }, uGlow: { value: C(0) }, uCloudL: { value: C(0) }, uCloudD: { value: C(0) }, uFogC: { value: C(0) },
  uMoon: { value: MOON_DIR }, uSun: { value: SUN_DIR }, uKey: { value: V().copy(MOON_DIR) }, uKeyC: { value: C(0) }, uNoise: { value: null },
};
// Stufen der Nacht. zen/hor: Himmel oben/am Horizont, glow: Schein auf der Seeseite, cl/cd: Wolken hell/dunkel, fog: Nebel im Freien, hs/hg: Umgebungslicht von oben/unten, hi: dessen Stärke, key/ki: Mond- oder Sonnenlicht
const NIGHT = [
  { d: 0.00, zen: 0x0b1737, hor: 0x2a4270, glow: 0x24386a, cl: 0x9db4e0, cd: 0x131d38, fog: 0x1b2a45, hs: 0x7f9fe0, hg: 0x39373f, hi: 1.55, key: 0xa9c4ff, ki: 3.0, star: 1, dens: 0.0125 },
  { d: 0.30, zen: 0x0d1a3e, hor: 0x2f4776, glow: 0x3a4a80, cl: 0xa3b8e4, cd: 0x17223f, fog: 0x1f2f4d, hs: 0x82a2e1, hg: 0x3b3941, hi: 1.6, key: 0xacc6fd, ki: 2.9, star: 0.95, dens: 0.0122 },
  { d: 0.62, zen: 0x1c3262, hor: 0x546b9c, glow: 0x9a7890, cl: 0xb6b8d6, cd: 0x33416a, fog: 0x37496b, hs: 0x97b0e2, hg: 0x4b474f, hi: 1.95, key: 0xb4c8f5, ki: 1.9, star: 0.45, dens: 0.011 },
  { d: 0.74, zen: 0x355791, hor: 0xa28f9c, glow: 0xee9560, cl: 0xf0ae92, cd: 0x5d5c80, fog: 0x6f7088, hs: 0xb0bde0, hg: 0x625857, hi: 2.2, key: 0xffa05c, ki: 0.0, star: 0.08, dens: 0.010 },
  { d: 1.00, zen: 0x4a83c4, hor: 0xeabf8e, glow: 0xffa850, cl: 0xffdcae, cd: 0xa4838f, fog: 0xb79f96, hs: 0xc0cee9, hg: 0x7d6750, hi: 2.1, key: 0xffb870, ki: 4.4, star: 0, dens: 0.0075 },
];
for (const n of NIGHT) for (const k of ['zen', 'hor', 'glow', 'cl', 'cd', 'fog', 'hs', 'hg', 'key']) n[k] = C(n[k]);
const mood = { zen: C(0), hor: C(0), glow: C(0), cl: C(0), cd: C(0), fog: C(0), hs: C(0), hg: C(0), key: C(0), hi: 0, ki: 0, star: 0, dens: 0 };
function moodAt(d) {
  let i = 0; while (i < NIGHT.length - 2 && d > NIGHT[i + 1].d) i++; const a = NIGHT[i], b = NIGHT[i + 1], k = Math.min(1, Math.max(0, (d - a.d) / (b.d - a.d)));
  for (const n in mood) if (mood[n].isColor) mood[n].lerpColors(a[n], b[n], k); else mood[n] = a[n] + (b[n] - a[n]) * k; return mood;
}
// Stimmung je Zone (zoneAt in world.js): Anteil am Licht im Freien, eigener Nebel. day: wie stark der Morgen hineinscheint
const ZONES = {
  out: { hemi: 1, sun: 1 },
  indoor: { hemi: Q.name === 'niedrig' ? 0.55 : 0.4, sun: 1, low: 0.15, fog: C(0x0f1219), dens: 0.018, day: 0.1, hs: C(0x8f9cc0), hg: C(0x4a3d33) },
  cave: { hemi: 0.42, sun: 1, low: 0.5, fog: C(0x0f1c2b), dens: 0.017, day: 0.5, hs: C(0x7fb0dc), hg: C(0x34404a) },
  dark: { hemi: Q.name === 'niedrig' ? 1.35 : 0.3, sun: 0, low: 0, fog: C(0x0a0909), dens: 0.034, day: 0, hs: C(0x8a90a8), hg: C(0x4a3a2e) },
};

// Kachelbares Rauschen (256²): R weiche Wolken, G zweite Wolken, B Zellen, A Weißrauschen
function noiseTexture() {
  const N = 256, data = new Uint8Array(N * N * 4); let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const layer = oct => { const out = new Float32Array(N * N); let amp = 1, sum = 0;
    for (let o = 0, f = 4; o < oct; o++, f *= 2, amp *= 0.52) { const g = new Float32Array(f * f).map(rnd); sum += amp;
      for (let y = 0; y < N; y++) { const v = y * f / N, y0 = v | 0, ty = v - y0, sy = ty * ty * (3 - 2 * ty), r0 = y0 * f, r1 = ((y0 + 1) % f) * f;
        for (let x = 0; x < N; x++) { const u = x * f / N, x0 = u | 0, tx = u - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % f, a = g[r0 + x0], b = g[r0 + x1], c = g[r1 + x0], d = g[r1 + x1]; out[y * N + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy); } } }
    for (let i = 0; i < out.length; i++) out[i] /= sum; return out; };
  const a = layer(6), b = layer(5), pts = []; for (let i = 0; i < 64; i++) pts.push([(i % 8 + rnd()) * 32, ((i >> 3) + rnd()) * 32]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, cx = x >> 5, cy = y >> 5; let m = 1e9; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const p = pts[((cy + j + 8) % 8) * 8 + (cx + k + 8) % 8]; let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); m = Math.min(m, dx * dx + dy * dy); }
    data[i * 4] = Math.min(255, Math.max(0, ((a[i] - 0.5) * 1.7 + 0.5) * 255)); data[i * 4 + 1] = Math.min(255, Math.max(0, ((b[i] - 0.5) * 1.7 + 0.5) * 255)); data[i * 4 + 2] = Math.min(255, Math.sqrt(m) * 7.5); data[i * 4 + 3] = rnd() * 255; }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const skyFrag = `varying vec3 vDir; uniform vec3 uZen, uHor, uGlow, uCloudL, uCloudD, uFogC, uMoon, uSun, uFlashDir; uniform float uTime, uFlash, uStars, uSunK, uMoonK; uniform sampler2D uNoise;
  float h1(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  vec4 nz(vec2 p){ return textureLod(uNoise, p, 0.0); }
  // Sterne: je Würfelseite ein Raster, in jeder Zelle höchstens ein runder Stern mit eigener Größe
  vec3 stars(vec3 d, float n, float dens, float size){ vec3 a = abs(d); float f; vec2 u; if (a.x > a.y && a.x > a.z) { u = d.yz / a.x; f = d.x > 0.0 ? 1.0 : 2.0; } else if (a.y > a.z) { u = d.xz / a.y; f = 3.0; } else { u = d.xy / a.z; f = d.z > 0.0 ? 4.0 : 5.0; }
    u *= n; vec2 c = floor(u); float r = h1(vec3(c, f * 7.0 + n)); if (r > dens) return vec3(0.0); float q = r / dens, q2 = fract(q * 17.3), q3 = fract(q * 71.7);
    vec2 o = fract(u) - (0.3 + 0.4 * vec2(q2, q3)); float s = size * (0.45 + 0.9 * q3 * q3), g = smoothstep(s, s * 0.25, length(o));
    float tw = 0.72 + 0.28 * sin(uTime * (1.2 + 2.0 * q2) + q * 60.0); return mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.86, 0.66), q2 * q2) * g * tw * (0.3 + q3 * q3 * 1.3); }
  void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0); vec2 n2 = normalize(d.xz + 1e-5), s2 = normalize(uSun.xz);
    float side = dot(n2, s2) * 0.5 + 0.5, m = dot(d, uMoon), sm = max(dot(d, uSun), 0.0);
    vec3 col = mix(uHor, uZen, 1.0 - exp(-h * 4.2)); col = mix(uFogC, col, smoothstep(0.0, 0.10, h));
    col = mix(col, uGlow, pow(side, 5.0) * exp(-h * 5.5) * (0.35 + 0.55 * uSunK + 0.25 * (1.0 - uStars)));
    // Sterne und Milchstraße
    if (uStars > 0.02 && h > 0.0) { float band = 1.0 - abs(dot(d, normalize(vec3(0.62, 0.34, 0.71)))) * 2.6; float mw = max(band, 0.0) * nz(d.xz * 0.55 + d.y * 0.3).r; float ex = smoothstep(0.03, 0.28, h) * uStars;
      col += (stars(d, 34.0, 0.13, 0.085) * 1.5 + stars(d, 92.0, 0.05 + 0.20 * max(band, 0.0), 0.13) * 0.6) * ex; col += vec3(0.07, 0.085, 0.15) * mw * mw * ex * 1.6; }
    // Mond: Scheibe mit Meeren und Kratern, Hof
    float ang = acos(clamp(m, -1.0, 1.0)), R = 0.046; vec3 mo = vec3(0.0); float disc = 0.0;
    if (ang < R * 1.05) { vec3 t = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), b = cross(t, uMoon); vec2 p = vec2(dot(d, t), dot(d, b)) / R; float rr = length(p); disc = smoothstep(1.0, 0.95, rr);
      vec2 q = p * (1.0 + 0.25 * rr * rr); float mare = smoothstep(0.42, 0.66, nz(q * 0.11 + vec2(0.31, 0.62)).r), cr = nz(q * 0.30 + 0.2).b, cr2 = nz(q * 0.62 + 0.7).b;
      float s = 1.0 - 0.42 * mare; s *= 1.0 - 0.20 * (1.0 - smoothstep(0.10, 0.24, cr)) + 0.10 * (smoothstep(0.20, 0.26, cr) - smoothstep(0.27, 0.36, cr)); s *= 1.0 - 0.10 * (1.0 - smoothstep(0.1, 0.25, cr2)); s *= 1.0 - 0.32 * pow(rr, 3.0);
      mo = vec3(1.0, 0.975, 0.90) * s * 1.15; }
    float hof = exp(-max(ang - R, 0.0) * 15.0) * 0.34 + exp(-max(ang - R, 0.0) * 4.2) * 0.13 + 0.013 * smoothstep(0.05, 0.0, abs(ang - 0.21));
    vec3 moonGlow = vec3(0.55, 0.70, 1.0) * hof * uMoonK;
    // Wolken: zwei ziehende Lagen, zum Mond bzw. zur Sonne hin aufgehellt
    float ca = 0.0, li = 0.0; if (d.y > 0.0) { vec2 cu = d.xz / (d.y + 0.22) * 0.105; vec2 mv = vec2(uTime * 0.00075, uTime * 0.0003);
      float k0 = nz(cu + mv).r, c1 = k0 * 0.62 + nz(cu * 2.7 - mv * 1.6).g * 0.38, c2 = nz(cu * 2.1 + mv * 2.0 + 0.4).g; vec2 ld = (uSunK > 0.4 ? uSun.xz : uMoon.xz) * 0.022; float cs = c1 + (nz(cu + mv + ld).r - k0) * 1.1;
      ca = smoothstep(0.50, 0.74, c1) * 0.92 + smoothstep(0.55, 0.85, c2) * 0.22; ca = min(ca, 0.95) * smoothstep(0.015, 0.20, d.y); li = clamp(0.35 + (c1 - cs) * 4.5, 0.0, 1.0); }
    float nearM = pow(max(m, 0.0), 10.0) * uMoonK, nearS = pow(sm, 6.0) * uSunK, thin = 1.0 - smoothstep(0.35, 0.95, ca);
    vec3 cc = mix(uCloudD, uCloudL, li * (0.16 + 0.35 * uSunK + 0.55 * nearM + 0.5 * nearS) + thin * (0.10 + 0.75 * nearM + 0.6 * nearS)); cc = mix(cc, mix(uGlow, uCloudL, li), pow(side, 3.0) * (1.0 - uStars) * 0.55 * exp(-h * 2.0));
    float fl = uFlash * (0.10 + 1.6 * pow(max(dot(d, normalize(uFlashDir)), 0.0), 6.0)); cc += vec3(0.62, 0.70, 1.0) * fl * (0.4 + li);
    col = mix(col, max(col, mo * (0.35 + 0.65 * uStars)), disc * uMoonK) + moonGlow * (1.0 - 0.55 * ca); col += vec3(1.0, 0.62, 0.28) * uSunK * (pow(sm, 60.0) * 0.55 + pow(sm, 8.0) * 0.22) + vec3(1.0, 0.86, 0.62) * uSunK * smoothstep(0.99925, 0.9996, sm) * 3.0;
    col = mix(col, cc, ca * (1.0 - 0.35 * disc)); col += vec3(0.30, 0.36, 0.55) * fl * 0.35;
    #ifndef LOW
    // Ferne Berge und Hügel (landseitig), davor Waldkante
    float az = atan(d.x, d.z) / 6.2831853, land = 1.0 - smoothstep(-0.10, 0.42, n2.y);
    if (d.y < 0.24) { float e1 = nz(vec2(az * 3.0, 0.13)).r, e2 = nz(vec2(az * 13.0, 0.37)).r, dx = 0.004; float H = (0.045 + 0.20 * e1 * e1 + 0.028 * e2) * (0.25 + 0.75 * land), Hb = 0.045 + 0.20 * pow(nz(vec2((az + dx) * 3.0, 0.13)).r, 2.0) + 0.028 * nz(vec2((az + dx) * 13.0, 0.37)).r;
      float in1 = smoothstep(H + 0.0016, H - 0.0016, d.y), sl = clamp((H - Hb) * 26.0 + 0.45 + (nz(vec2(az * 40.0, d.y * 5.0)).r - 0.5) * 1.1, 0.0, 1.0), snow = smoothstep(0.075, 0.13, d.y + (nz(vec2(az * 24.0, d.y * 3.0)).g - 0.5) * 0.06);
      vec3 mt = mix(uHor * 0.55 + uFogC * 0.15, uHor * 0.95 + uCloudL * 0.10, sl * (0.35 + 0.65 * snow)); mt = mix(uFogC, mt, smoothstep(-0.01, 0.085, d.y)); col = mix(col, mt, in1 * smoothstep(0.02, 0.25, land));
      float H2 = 0.018 + 0.052 * nz(vec2(az * 5.0 + 0.3, 0.71)).r;
      for (int i = 0; i < 2; i++) { float w = i == 0 ? 251.0 : 157.0, q = az * w + float(i) * 0.37, z = fract(sin(floor(q) * 12.9898 + float(i)) * 43758.5453), t = abs(fract(q) * 2.0 - 1.0); H2 = max(H2, 0.018 + 0.052 * nz(vec2(az * 5.0 + 0.3, 0.71)).r + (0.002 + 0.017 * z * z) * uStars * (1.0 - t)); } // Wipfel verschieden hoch, am Morgen eine weiche Linie
      float in2 = smoothstep(H2 + 0.0008, H2 - 0.0008, d.y) * smoothstep(0.1, 0.5, land);
      col = mix(col, mix(uFogC, uFogC * vec3(0.40, 0.46, 0.50), smoothstep(-0.015, 0.045, d.y)), in2); }
    #endif
    gl_FragColor = vec4(col, 1.0); }`;

export function createSky(scene, renderer, Q) {
  scene.background = null; renderer.setClearColor(0x0b1220); scene.fog = new THREE.FogExp2(FOG_OUT, 0.0125); SKY.uNoise.value = noiseTexture();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 2); scene.add(hemi);
  // Mond und Sonne teilen sich ein Richtungslicht (gleiche Lichtzahl): in der Dämmerung wechselt es bei Stärke 0 die Richtung
  const sun = new THREE.DirectionalLight(0xffffff, 3), HALF = 60, DIST = 170, size = Q.shadow || 512, texel = 2 * HALF / size, center = V().set(1e9, 0, 0), dir = V().copy(MOON_DIR), shadowDir = V();
  sun.castShadow = Q.shadow > 0; sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 5, far: 330 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05 + texel * 0.9; scene.add(sun); scene.add(sun.target);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY, defines: Q.name === 'niedrig' ? { LOW: 1 } : {}, fragmentShader: skyFrag, vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.999999; }' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), mat); sky.name = 'himmel'; sky.frustumCulled = false; sky.renderOrder = 5; /* nach allem Undurchsichtigen: verdeckte Punkte kosten nichts */ scene.add(sky);
  const fogC = C(0), hs = C(0), hg = C(0), fz = V(), qx = V(), qy = V(), UP = V().set(0, 1, 0);
  // Schattenkamera der Figur nachführen: Mitte auf ganze Texel gerundet, damit Schattenkanten nicht wandern
  function follow(p, force) {
    if (!sun.castShadow) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(dir, DIST); return; }
    const far = Math.hypot(p.x - center.x, p.z - center.z), turned = dir.angleTo(shadowDir) > 0.012; if (!force && far < 16 && !turned) return;
    center.set(p.x, 0, p.z); shadowDir.copy(dir); qx.crossVectors(UP, dir).normalize(); qy.crossVectors(dir, qx); const a = Math.round(center.dot(qx) / texel) * texel, b = Math.round(center.dot(qy) / texel) * texel, c = center.dot(dir);
    fz.set(0, 0, 0).addScaledVector(qx, a).addScaledVector(qy, b).addScaledVector(dir, c); sun.target.position.copy(fz); sun.position.copy(fz).addScaledVector(dir, DIST); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); if (sun.intensity > 0.01 || force) renderer.shadowMap.needsUpdate = true;
  }
  let flash = 0, next = 25 + Math.random() * 25, ft = 9, sunK = 1, hemiK = 1, first = true;
  const S = { hemi, sun, sky, flash: 0, onThunder: null, uniforms: SKY,
    strike() { ft = 0; const a = Math.random() * 6.283; SKY.uFlashDir.value.set(Math.cos(a), 0.32, Math.sin(a)); if (S.onThunder) S.onThunder(); },
    // info: { camPos, zone, dawn, bright, instant }
    update(dt, t, info) {
      const z = ZONES[info.zone] || ZONES.out, k = info.instant || first ? 1 : Math.min(1, dt * 2.5), d = Math.min(1, Math.max(0, info.dawn || 0)), M = moodAt(d); first = false;
      // Wetterleuchten: zwei weiche Pulse statt Flackern
      next -= dt; if (info.instant) { ft = 9; next = Math.max(next, 12); } if (next < 0) { next = 35 + Math.random() * 45; if (d < 0.6) S.strike(); }
      ft += dt; flash = ft < 1.6 ? (Math.exp(-ft * 7) * Math.min(1, ft * 25) + 0.65 * Math.exp(-Math.max(0, ft - 0.28) * 4.5) * Math.min(1, Math.max(0, ft - 0.28) * 18)) * (calm ? 0.25 : 0.9) : 0; S.flash = flash;
      // Gestirne
      const mk = Math.min(1, d / 0.62), az = (-154 + 126 * mk * mk * (3 - 2 * mk)) * Math.PI / 180, el = (d < 0.62 ? 31 + 9 * Math.sin(mk * Math.PI) - 11 * mk : 20 - 24 * (d - 0.62) / 0.38) * Math.PI / 180; MOON_DIR.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      const sk = Math.min(1, Math.max(0, (d - 0.74) / 0.26)), se = (-3 + 10.5 * sk) * Math.PI / 180; SUN_DIR.set(0.36 * Math.cos(se), Math.sin(se), 0.933 * Math.cos(se)).normalize();
      if (d < 0.74) dir.copy(MOON_DIR); else dir.set(0.36, 0.235 + 0.1 * sk, 0.93).normalize(); if (dir.y < 0.2) { dir.y = 0.2; dir.normalize(); } // Licht etwas steiler als das Gestirn, sonst werden Schatten endlos
      const U = SKY, day = z.day ?? 1; U.uTime.value = t; U.uFlash.value = flash; U.uZen.value.copy(M.zen); U.uHor.value.copy(M.hor); U.uGlow.value.copy(M.glow); U.uCloudL.value.copy(M.cl); U.uCloudD.value.copy(M.cd); U.uFogC.value.copy(M.fog); U.uStars.value = M.star; U.uSunK.value = sk; U.uMoonK.value = d < 0.62 ? 1 : Math.max(0.12, 1 - (d - 0.62) / 0.3); U.uKey.value.copy(d < 0.72 ? MOON_DIR : SUN_DIR); U.uKeyC.value.copy(M.key).multiplyScalar(M.ki / 3);
      // Licht und Nebel der Zone, gleitend
      const lowSun = Q.shadow ? z.sun : z.low ?? z.sun; // ohne Schattenkarte schiene der Mond durch jede Decke
      hemiK += (z.hemi - hemiK) * k; sunK += (lowSun - sunK) * k; hemi.intensity = M.hi * hemiK * (0.55 + 0.45 * info.bright) + flash * 3.2 * (info.zone === 'out' ? 1 : info.zone === 'dark' ? 0 : 0.25); sun.intensity = M.ki * sunK; sun.color.copy(M.key);
      if (z.hs) { hs.copy(z.hs).lerp(M.hs, day); hg.copy(z.hg).lerp(M.hg, day); fogC.copy(z.fog).lerp(M.fog, day * Math.min(1, d * 1.2)); } else { hs.copy(M.hs); hg.copy(M.hg); fogC.copy(M.fog); }
      hemi.color.lerp(hs, k); hemi.groundColor.lerp(hg, k); scene.fog.color.lerp(fogC, k); const dn = z.dens ? z.dens + (M.dens - z.dens) * day * d : M.dens; scene.fog.density += (dn - scene.fog.density) * k;
      sky.visible = info.zone !== 'dark'; sky.position.copy(info.camPos); follow(info.camPos, info.instant);
    } };
  return S;
}
