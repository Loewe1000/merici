// Die Springerin, der Drache und die Edelsteine. Alle Figuren schauen nach +z, Füße bei y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const PI = Math.PI,
  DUNKEL = 0x231a2b,
  WEISS = 0xffffff,
  HAUT = 0xe0a07a,
  HAAR = 0x2c2238,
  JACKE = 0xf1e4cd,
  LEDER = 0x6b4032,
  UMHANG = 0x8b3fa8,
  UMHANG_TIEF = 0x5c2676,
  GRUEN = 0x3f9468,
  GRUEN_HELL = 0x74bd78,
  GRUEN_TIEF = 0x256a55,
  BAUCH = 0xf2dfa4,
  HORN = 0xf6e8cc,
  ZACKE = 0xe9b949;

const teil = (b, eltern, p = [0, 0, 0], o) => {
  const m = b.netz(o);
  m.position.set(...p);
  eltern.add(m);
  return m;
};
/** Bogen als Strich: Mund, Braue, geschlossenes Auge */
const strich = (b, p, r, w, auf, dick, bogen = 2.4, farbe = DUNKEL) =>
  b.ring(r, dick, farbe, { p, r: [0, w, auf ? (PI - bogen) / 2 : PI + (PI - bogen) / 2], bogen, n: 14, m: 6 });

// ---------- Springerin, etwa 1,55 hoch ----------
export function baueHeldin() {
  const g = new THREE.Group(),
    leib = new THREE.Group(),
    kopf = new THREE.Group();
  g.add(leib);
  // Rumpf: Jacke, Gürtel, Halstuch
  teil(
    new Bau()
      .rolle(0.17, 0.235, 0.44, JACKE, { p: [0, 0.55, 0], n: 22 })
      .kugel(0.172, JACKE, { p: [0, 0.76, 0], s: [1.02, 0.6, 0.95], n: 20, m: 12 })
      .rolle(0.232, 0.236, 0.075, LEDER, { p: [0, 0.42, 0], n: 22 })
      .kasten(0.09, 0.08, 0.04, 0xe9b949, { p: [0, 0.42, 0.225] })
      .kugel(0.235, 0x3d4a6b, { p: [0, 0.36, 0], s: [1, 0.55, 0.95], n: 20, m: 12 })
      .ring(0.135, 0.062, UMHANG, { p: [0, 0.8, 0.0], r: [PI / 2, 0, 0], n: 22, m: 10 })
      .kasten(0.018, 0.3, 0.012, 0xcdb896, { p: [0, 0.6, 0.208], r: [-0.13, 0, 0] }),
    leib,
  );
  kopf.position.set(0, 0.86, 0);
  leib.add(kopf);
  teil(
    new Bau()
      .kugel(0.315, HAUT, { p: [0, 0.27, 0.02], s: [1, 0.97, 0.95], n: 30, m: 22 })
      .kugel(0.07, HAUT, { p: [-0.31, 0.24, 0.0], s: [0.6, 1, 0.8], n: 12, m: 10 })
      .kugel(0.07, HAUT, { p: [0.31, 0.24, 0.0], s: [0.6, 1, 0.8], n: 12, m: 10 })
      .kugel(0.034, 0xcf8763, { p: [0, 0.2, 0.32], s: [1.1, 0.8, 0.8], n: 12, m: 8 })
      // Haare: Kappe hinten, Pony, Strähnen an den Schläfen
      .dazu(new THREE.SphereGeometry(0.345, 30, 18, 0, PI * 2, 0, PI * 0.56), HAAR, { p: [0, 0.29, -0.025], r: [-0.55, 0, 0] })
      .kugel(0.2, HAAR, { p: [0.1, 0.49, 0.17], s: [1.1, 0.5, 0.72], r: [0.5, 0, -0.32], n: 20, m: 12 })
      .kugel(0.16, HAAR, { p: [-0.13, 0.48, 0.17], s: [1.05, 0.5, 0.75], r: [0.5, 0, 0.45], n: 20, m: 12 })
      .kugel(0.08, HAAR, { p: [-0.29, 0.3, 0.12], s: [0.6, 1.5, 0.75], n: 14, m: 10 })
      .kugel(0.08, HAAR, { p: [0.29, 0.3, 0.12], s: [0.6, 1.5, 0.75], n: 14, m: 10 })
      // Schutzbrille auf der Stirn
      .ring(0.332, 0.025, LEDER, { p: [0, 0.43, -0.01], r: [PI / 2 - 0.42, 0, 0], n: 34, m: 8 })
      .rolle(0.082, 0.082, 0.06, 0xd9b25a, { p: [-0.095, 0.55, 0.265], r: [PI / 2 - 0.55, 0, 0], n: 20 })
      .rolle(0.082, 0.082, 0.06, 0xd9b25a, { p: [0.095, 0.55, 0.265], r: [PI / 2 - 0.55, 0, 0], n: 20 })
      .rolle(0.06, 0.06, 0.02, 0x8fe3ea, { p: [-0.095, 0.57, 0.299], r: [PI / 2 - 0.55, 0, 0], n: 20 })
      .rolle(0.06, 0.06, 0.02, 0x8fe3ea, { p: [0.095, 0.57, 0.299], r: [PI / 2 - 0.55, 0, 0], n: 20 }),
    kopf,
  );
  // Zopf schwingt nach
  const zopf = new THREE.Group();
  zopf.position.set(0, 0.42, -0.3);
  kopf.add(zopf);
  teil(
    new Bau()
      .kugel(0.055, UMHANG, { n: 12, m: 10 })
      .kugel(0.12, HAAR, { p: [0, -0.1, -0.06], s: [0.9, 1.2, 0.9], n: 16, m: 12 })
      .kugel(0.1, HAAR, { p: [0, -0.25, -0.09], s: [0.85, 1.25, 0.85], n: 16, m: 12 })
      .kugel(0.065, HAAR, { p: [0, -0.39, -0.07], s: [0.8, 1.5, 0.8], n: 14, m: 10 }),
    zopf,
  );
  // Gesichter
  const gesicht = {},
    miene = (name, tu) => {
      const b = new Bau();
      tu(b);
      gesicht[name] = teil(b, kopf, [0, 0, 0], { schatten: false });
      gesicht[name].visible = false;
    },
    auge = (b, v, gross = 1, dy = 0) =>
      b
        .kugel(0.082, WEISS, { p: [v * 0.125, 0.285, 0.265], s: [0.85, 1.12 * gross, 0.5], r: [0, v * 0.36, 0], n: 18, m: 14 })
        .kugel(0.052, DUNKEL, { p: [v * 0.12, 0.28 + dy, 0.298], s: [0.9, 1.15 * (gross > 1 ? 0.8 : 1), 0.42], r: [0, v * 0.36, 0], n: 16, m: 12 })
        .kugel(0.017, WEISS, { p: [v * 0.12 + 0.018, 0.307 + dy, 0.318], n: 10, m: 8 }),
    braue = (b, v, y, neig) => b.kugel(0.055, HAAR, { p: [v * 0.128, y, 0.29], s: [1.25, 0.26, 0.4], r: [0, v * 0.4, v * neig], n: 12, m: 8 });
  miene("ruhig", (b) => {
    for (const v of [-1, 1]) (auge(b, v), braue(b, v, 0.405, -0.12));
    strich(b, [0.012, 0.158, 0.3], 0.07, 0, false, 0.012, 1.9);
  });
  miene("zu", (b) => {
    for (const v of [-1, 1]) (strich(b, [v * 0.125, 0.3, 0.3], 0.052, v * 0.36, false, 0.012, 2.4), braue(b, v, 0.405, -0.12));
    strich(b, [0.012, 0.158, 0.3], 0.07, 0, false, 0.012, 1.9);
  });
  miene("froh", (b) => {
    for (const v of [-1, 1]) (strich(b, [v * 0.125, 0.265, 0.3], 0.06, v * 0.36, true, 0.015, 2.7), braue(b, v, 0.425, -0.2));
    b.kugel(0.075, 0x7a2536, { p: [0, 0.128, 0.29], s: [1.15, 0.75, 0.4], n: 16, m: 10 });
    b.kugel(0.05, 0xf3f0ea, { p: [0, 0.158, 0.305], s: [1.25, 0.32, 0.4], n: 14, m: 8 });
  });
  miene("schreck", (b) => {
    for (const v of [-1, 1]) (auge(b, v, 1.25), braue(b, v, 0.445, -0.42));
    b.kugel(0.05, 0x6a2030, { p: [0, 0.12, 0.3], s: [0.85, 1.25, 0.4], n: 14, m: 10 });
  });
  miene("grummel", (b) => {
    for (const v of [-1, 1]) (auge(b, v, 0.8, 0.01), braue(b, v, 0.365, 0.38));
    strich(b, [0, 0.105, 0.3], 0.055, 0, true, 0.013, 1.9);
  });
  // Ruß nach dem Bad in der Lava
  const russ = teil(
    new Bau()
      .kugel(0.09, 0x3a2c30, { p: [-0.21, 0.15, 0.2], s: [1, 0.8, 0.4], r: [0, -0.8, 0.3], n: 12, m: 8 })
      .kugel(0.06, 0x3a2c30, { p: [0.23, 0.2, 0.2], s: [1, 0.7, 0.4], r: [0, 0.85, 0], n: 12, m: 8 })
      .kugel(0.055, 0x3a2c30, { p: [0.05, 0.07, 0.262], s: [1.2, 0.5, 0.4], n: 12, m: 8 }),
    kopf, [0, 0, 0], { schatten: false },
  );
  russ.visible = false;
  // Arme und Beine an ihren Gelenken
  const arm = [-1, 1].map((v) => {
      const a = new THREE.Group();
      a.position.set(v * 0.185, 0.74, 0);
      leib.add(a);
      teil(new Bau()
        .stange([0, 0, 0], [0, -0.2, 0.02], 0.062, JACKE, { r2: 0.07, n: 14 }).kugel(0.07, JACKE, { n: 14, m: 10 })
        .stange([0, -0.19, 0.02], [0, -0.34, 0.05], 0.05, JACKE, { r2: 0.062, n: 14 }).kugel(0.06, JACKE, { p: [0, -0.195, 0.02], n: 14, m: 10 })
        .rolle(0.062, 0.066, 0.06, LEDER, { p: [0, -0.335, 0.05], n: 14 }).kugel(0.07, LEDER, { p: [0, -0.4, 0.06], n: 14, m: 10 }), a);
      return a;
    }),
    bein = [-1, 1].map((v) => {
      const a = new THREE.Group(),
        u = new THREE.Group();
      a.position.set(v * 0.1, 0.36, 0);
      leib.add(a);
      teil(new Bau().stange([0, 0.02, 0], [0, -0.17, 0], 0.082, 0x3d4a6b, { r2: 0.1, n: 14 })
        .kugel(0.082, 0x3d4a6b, { p: [0, -0.17, 0], n: 14, m: 10 }), a);
      u.position.set(0, -0.17, 0);
      a.add(u);
      teil(new Bau().rolle(0.092, 0.082, 0.14, LEDER, { p: [0, -0.07, 0], n: 16 }).rolle(0.102, 0.102, 0.035, 0x8a5641, { p: [0, -0.01, 0], n: 16 })
        .kugel(0.1, LEDER, { p: [0, -0.135, 0.05], s: [0.95, 0.62, 1.45], n: 16, m: 10 })
        .kasten(0.17, 0.03, 0.27, 0x3a2430, { p: [0, -0.18, 0.05] }), u);
      return { a, u };
    });
  // Umhang: Tuch aus Streifen, das nachweht
  const S = 8,
    Z = 9,
    tuch = new THREE.PlaneGeometry(1, 1, S, Z),
    farbe = new Float32Array(tuch.attributes.position.count * 3),
    c1 = new THREE.Color(UMHANG), c2 = new THREE.Color(UMHANG_TIEF), c = new THREE.Color();
  for (let i = 0; i < farbe.length / 3; i++) c.copy(c1).lerp(c2, Math.floor(i / (S + 1)) / Z * 0.75).toArray(farbe, i * 3);
  tuch.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
  const umhang = new THREE.Mesh(tuch, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  umhang.castShadow = true;
  umhang.position.set(0, 0.79, -0.1);
  umhang.frustumCulled = false;
  leib.add(umhang);

  // Haltung: Zielwerte, denen der Körper weich folgt
  const HALTUNG = {
    steh: { arm: [0.12, 0.12], heb: [0.16, 0.16], bein: [0, 0], knie: [0, 0], tief: 0, neig: 0 },
    hocke: { arm: [-0.9, -0.9], heb: [0.35, 0.35], bein: [-0.95, -0.95], knie: [1.5, 1.5], tief: -0.12, neig: 0.42 },
    flug: { arm: [-1.2, -1.0], heb: [1.25, 1.25], bein: [-0.85, 0.75], knie: [0.5, 0.9], tief: 0, neig: 0.3 },
    jubel: { arm: [-0.1, -0.1], heb: [2.65, 2.65], bein: [0, 0], knie: [0, 0], tief: 0, neig: -0.08 },
    schulter: { arm: [-0.55, -0.55], heb: [0.75, 0.75], bein: [0, 0], knie: [0, 0], tief: 0, neig: 0 },
    haenge: { arm: [-0.35, 0.3], heb: [0.7, 0.7], bein: [0.35, -0.35], knie: [0.45, 0.35], tief: 0, neig: 0.35 },
  };
  const h = structuredClone(HALTUNG.steh);
  let ziel = HALTUNG.steh,
    laune = "",
    wunsch = "ruhig",
    lid = 2,
    wehen = 0,
    alt = null;
  const u = {
    leib, kopf, russ,
    haltung: (n) => (ziel = HALTUNG[n]),
    miene: (n) => (wunsch = n),
    /** wind: Geschwindigkeit nach vorn (Einheiten je Sekunde) */
    lebe(dt, zeit) {
      const k = Math.min(1, dt * 16),
        misch = (a, b) => a + (b - a) * k;
      for (const n of ["arm", "heb", "bein", "knie"]) h[n] = h[n].map((x, i) => misch(x, ziel[n][i]));
      h.tief = misch(h.tief, ziel.tief);
      h.neig = misch(h.neig, ziel.neig);
      const atem = Math.sin(zeit * 2.1) * 0.012;
      leib.position.y = h.tief + (ziel === HALTUNG.steh ? atem * 0.5 : 0);
      leib.rotation.x = h.neig;
      kopf.rotation.x = -h.neig * 0.7 + atem;
      arm.forEach((a, i) => a.rotation.set(h.arm[i], 0, (i ? 1 : -1) * (h.heb[i] + atem)));
      bein.forEach((b, i) => (b.a.rotation.set(h.bein[i], 0, 0), b.u.rotation.set(h.knie[i], 0, 0)));
      const p = g.position,
        v = alt && dt ? Math.min(12, Math.hypot(p.x - alt.x, p.y - alt.y) / dt) : 0;
      alt = p.clone();
      wehen += (Math.min(1, v / 7) - wehen) * Math.min(1, dt * 9);
      zopf.rotation.x = 0.15 + wehen * 1.1 + Math.sin(zeit * 1.7) * 0.05;
      const pos = tuch.attributes.position;
      for (let j = 0; j <= Z; j++)
        for (let i = 0; i <= S; i++) {
          const t = j / Z,
            q = i / S - 0.5,
            welle = Math.sin(zeit * (2 + wehen * 9) - t * 4.2 + q * 2.4) * t * (0.025 + wehen * 0.075),
            w = 0.16 + wehen * 1.25; // Winkel vom Rücken weg
          const breit = 0.36 + t * 0.46;
          pos.setXYZ(j * (S + 1) + i, q * breit, -t * 0.66 * Math.cos(w * (0.55 + t * 0.45)) + welle * 0.4,
            -0.05 - t * 0.66 * Math.sin(w * (0.55 + t * 0.45)) - welle + Math.abs(q) * Math.abs(q) * 0.5 * (1 - t * 0.5));
        }
      pos.needsUpdate = true;
      tuch.computeVertexNormals();
      if ((lid -= dt) < 0) lid = 2 + Math.random() * 3.5;
      const n = wunsch === "ruhig" && lid < 0.13 ? "zu" : wunsch;
      if (n !== laune) {
        laune = n;
        for (const m of Object.keys(gesicht)) gesicht[m].visible = m === n;
      }
    },
  };
  g.userData = u;
  return g;
}

// ---------- Drache: schaut nach +x, halb in der Lava, Vorderpfoten bei x = 0 ----------
/** runder Schlauch mit wechselnder Dicke und Farbe entlang einer Kurve */
function schlauch(b, punkte, dick, farbe, n = 22) {
  const k = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p)));
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      p = k.getPoint(t),
      s = t * (dick.length - 1),
      j = Math.min(dick.length - 2, Math.floor(s)),
      r = dick[j] + (dick[j + 1] - dick[j]) * (s - j);
    b.kugel(r, farbe, { p: [p.x, p.y, p.z], n: 22, m: 16 });
  }
  return b;
}
const _g = new THREE.Color(GRUEN), _h = new THREE.Color(GRUEN_HELL), _t = new THREE.Color(GRUEN_TIEF);

export function baueDrache() {
  const g = new THREE.Group(),
    rumpf = new THREE.Group(),
    hals = new THREE.Group(),
    kopf = new THREE.Group(),
    kiefer = new THREE.Group();
  g.add(rumpf);
  // Rumpf mit Bauch, Buckel, Zacken
  teil(
    new Bau()
      .kugel(1, (c, x, y) => c.copy(_g).lerp(_t, Math.max(0, y) * 0.75), { p: [-1.35, 0.42, -0.05], s: [1.32, 1.08, 1.02], n: 44, m: 32 })
      .kugel(1, BAUCH, { p: [-0.88, 0.32, 0.1], s: [0.98, 0.86, 0.9], n: 36, m: 26 })
      .ring(0.86, 0.018, 0xd8bd78, { p: [-0.52, 0.3, 0.1], r: [0, PI / 2 - 0.12, 0], s: [1, 0.86, 1], n: 40, m: 6 })
      .ring(0.7, 0.018, 0xd8bd78, { p: [-0.29, 0.3, 0.1], r: [0, PI / 2 - 0.12, 0], s: [1, 0.86, 1], n: 40, m: 6 }),
    rumpf,
  );
  const zacken = new Bau();
  for (const [x, y, gr, w] of [[-2.35, 1.0, 0.2, 0.75], [-1.95, 1.33, 0.25, 0.42], [-1.45, 1.5, 0.28, 0.1], [-0.98, 1.52, 0.25, 0.05]])
    zacken.dazu(new THREE.ConeGeometry(gr, gr * 2, 18), ZACKE, { p: [x, y + 0.08, -0.1], r: [0, 0, w], s: [1, 1, 0.42], oben: 0xf7dd8b });
  teil(zacken, rumpf);
  // Schwanz ragt hinten aus der Lava
  const schwanz = new THREE.Group();
  schwanz.position.set(-2.55, 0, -0.35);
  rumpf.add(schwanz);
  const s = new Bau();
  schlauch(s, [[0, -0.3, 0], [-0.32, 0.15, 0], [-0.42, 0.65, 0], [-0.22, 1.05, 0]], [0.27, 0.22, 0.15, 0.08], GRUEN, 18);
  s.dazu(new THREE.ConeGeometry(0.24, 0.42, 20), ZACKE, { p: [-0.1, 1.26, 0], r: [0, 0, -0.5], s: [1, 1, 0.4], oben: 0xf7dd8b });
  teil(s, schwanz);
  // Flügel, klein und eingeklappt
  const fluegel = [-1, 1].map((v) => {
    const f = new THREE.Shape();
    f.moveTo(0, 0);
    f.quadraticCurveTo(-0.2, 0.75, -0.62, 1.08);
    f.quadraticCurveTo(-0.66, 0.78, -0.95, 0.66);
    f.quadraticCurveTo(-0.76, 0.46, -0.9, 0.18);
    f.quadraticCurveTo(-0.5, 0.2, -0.42, -0.12);
    const a = new THREE.Group();
    a.position.set(-1.3, 1.05, v * 0.72);
    a.rotation.set(v * 0.42, v * -0.15, 0);
    rumpf.add(a);
    teil(new Bau()
      .dazu(new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2,
        curveSegments: 10 }), 0x9c4a55)
      .stange([0, 0, 0.03], [-0.6, 1.07, 0.03], 0.06, GRUEN_TIEF, { r2: 0.035, n: 10 })
      .stange([-0.05, 0.02, 0.05], [-0.93, 0.66, 0.05], 0.035, GRUEN_TIEF, { r2: 0.018, n: 8 })
      .stange([-0.05, 0, 0.05], [-0.88, 0.18, 0.05], 0.035, GRUEN_TIEF, { r2: 0.018, n: 8 })
      .kugel(0.055, HORN, { p: [-0.62, 1.1, 0.03], n: 10, m: 8 }), a);
    return { a, v };
  });
  // Vorderbeine: Pfoten auf dem Stein
  const pfoten = [-1, 1].map((v) => {
    const a = new THREE.Group();
    a.position.set(-0.55, 0.62, v * 0.5);
    rumpf.add(a);
    const b = new Bau();
    schlauch(b, [[0, 0, 0], [0.3, -0.1, v * 0.06], [0.52, -0.36, v * 0.02]], [0.27, 0.21, 0.17], GRUEN, 9);
    b.kugel(0.2, GRUEN_HELL, { p: [0.6, -0.44, v * 0.02], s: [1.25, 0.72, 1.12], n: 20, m: 14 });
    for (const z of [-0.12, 0, 0.12]) b.kugel(0.055, HORN, { p: [0.82, -0.49, v * 0.02 + z], s: [1.5, 0.8, 0.8], n: 12, m: 8 });
    teil(b, a);
    return a;
  });
  // Hals und Kopf
  hals.position.set(-0.78, 1.05, 0);
  rumpf.add(hals);
  const hb = new Bau();
  schlauch(hb, [[0, -0.25, 0], [0.1, 0.25, 0], [0.18, 0.62, 0], [0.32, 0.92, 0]], [0.6, 0.46, 0.38, 0.36],
    (c, x, y) => c.copy(_g).lerp(_h, 0.12 + y * 0.12), 16);
  schlauch(hb, [[0.22, -0.2, 0.05], [0.26, 0.25, 0.05], [0.31, 0.6, 0.04], [0.42, 0.86, 0.04]], [0.46, 0.38, 0.31, 0.27], BAUCH, 14);
  for (const [x, y, gr, w] of [[-0.42, 0.32, 0.19, 0.95], [-0.24, 0.72, 0.16, 1.05]])
    hb.dazu(new THREE.ConeGeometry(gr, gr * 2, 16), ZACKE, { p: [x, y, 0], r: [0, 0, w], s: [1, 1, 0.42], oben: 0xf7dd8b });
  teil(hb, hals);
  kopf.position.set(0.36, 1.12, 0);
  hals.add(kopf);
  const kb = new Bau()
    .kugel(0.56, (c, x, y) => c.copy(_g).lerp(_h, 0.25 + y * 0.35), { p: [0, 0.14, 0], s: [1.02, 0.9, 1.04], n: 36, m: 26 })
    .kugel(0.4, (c, x, y) => c.copy(_g).lerp(_h, 0.45 + y * 0.4), { p: [0.5, 0.05, 0], s: [1.12, 0.66, 1.02], n: 32, m: 22 })
    .kugel(0.13, GRUEN_HELL, { p: [0.82, 0.22, 0.17], s: [1, 0.85, 0.9], n: 16, m: 12 })
    .kugel(0.13, GRUEN_HELL, { p: [0.82, 0.22, -0.17], s: [1, 0.85, 0.9], n: 16, m: 12 })
    .kugel(0.05, 0x1f4a3c, { p: [0.92, 0.25, 0.19], s: [0.6, 1, 0.9], n: 12, m: 8 })
    .kugel(0.05, 0x1f4a3c, { p: [0.92, 0.25, -0.19], s: [0.6, 1, 0.9], n: 12, m: 8 })
    .kugel(0.1, 0xe98f6a, { p: [0.2, -0.05, 0.5], s: [1.1, 0.7, 0.4], n: 14, m: 10 });
  for (const v of [-1, 1]) {
    schlauch(kb, [[-0.2, 0.5, v * 0.26], [-0.36, 0.76, v * 0.33], [-0.62, 0.9, v * 0.35]], [0.1, 0.075, 0.028], HORN, 12);
    kb.kugel(0.17, GRUEN_TIEF, { p: [-0.36, 0.1, v * 0.58], s: [1.5, 0.75, 0.35], r: [0, v * 0.5, 0.35], n: 16, m: 12 });
    kb.dazu(new THREE.ConeGeometry(0.05, 0.13, 12), WEISS, { p: [0.78, -0.13, v * 0.22], r: [PI, 0, 0] });
  }
  teil(kb, kopf);
  kiefer.position.set(0.08, -0.1, 0);
  kopf.add(kiefer);
  teil(
    new Bau()
      .kugel(0.36, BAUCH, { p: [0.36, -0.06, 0], s: [1.15, 0.5, 1], n: 30, m: 18 })
      .kugel(0.3, 0x8f2f42, { p: [0.4, 0.035, 0], s: [1.08, 0.3, 0.92], n: 24, m: 12 })
      .kugel(0.17, 0xe5737c, { p: [0.45, 0.09, 0], s: [1.4, 0.3, 0.85], n: 18, m: 10 }),
    kiefer,
  );
  // Augen mit Lidern
  const augen = [-1, 1].map((v) => {
    const a = new THREE.Group();
    a.position.set(0.24, 0.44, v * 0.3);
    a.rotation.y = v > 0 ? 0.55 : PI - 0.55;
    kopf.add(a);
    teil(new Bau().kugel(0.2, GRUEN_HELL, { p: [0, 0, -0.03], n: 20, m: 14 }).kugel(0.18, 0xfff9e4, { p: [0, 0.01, 0.035], n: 22, m: 16 }), a);
    const p = teil(new Bau().kugel(0.095, DUNKEL, { s: [0.8, 1.1, 0.4], n: 16, m: 12 })
      .kugel(0.03, WEISS, { p: [0.03, 0.045, 0.034], n: 10, m: 8 }), a,
      [0.05, 0, 0.198], { schatten: false });
    if (v < 0) p.position.x = -0.05;
    const lid = teil(new Bau().dazu(new THREE.SphereGeometry(0.212, 26, 14, 0, PI * 2, 0, PI / 2), 0x5aa56f), a,
      [0, 0.005, 0.025], { schatten: false });
    const naht = teil(strich(new Bau(), [0, -0.01, 0.215], 0.13, 0, false, 0.016, 2.3, 0x1f4a3c), a, [0, 0, 0.005], { schatten: false });
    return { a, p, lid, naht };
  });
  const maul = new THREE.Object3D(); // hier hängt, was er festhält
  maul.position.set(0.92, -0.05, 0);
  kopf.add(maul);

  let schlaeft = false, auf = 0, aufZiel = 0, lid = 0.35, blinzel = 3, blick = [0, 0], nick = 0, stolz = 0;
  g.userData = {
    kopf, hals, maul, nase: [0.95, 0.25, 0],
    schlafe: (x) => (schlaeft = x),
    /** Maul 0 zu bis 1 weit auf */
    maulAuf: (x) => (aufZiel = x),
    /** Kopf: gieren (zur Kamera positiv), nicken (nach unten positiv) */
    schau: (y, z = 0) => (blick = [y, z]),
    stolz: (x) => (stolz = x),
    lebe(dt, zeit) {
      const k = Math.min(1, dt * 7), atem = Math.sin(zeit * (schlaeft ? 1.1 : 1.7));
      auf += (aufZiel - auf) * Math.min(1, dt * 16);
      kiefer.rotation.z = -auf * 0.62 - (schlaeft ? 0.05 + 0.05 * atem : 0);
      rumpf.scale.set(1 + atem * 0.008, 1 + atem * 0.018, 1 + atem * 0.014);
      nick += ((schlaeft ? 1.3 : blick[1]) - nick) * k * 0.6;
      hals.rotation.z = -nick * 0.95 + atem * 0.018;
      hals.rotation.y += ((schlaeft ? 0 : blick[0] * 0.3) - hals.rotation.y) * k;
      kopf.rotation.z = (schlaeft ? 1.12 : nick * 0.35) + auf * 0.22 + atem * 0.02;
      kopf.rotation.y += ((schlaeft ? -0.45 : -blick[0]) - kopf.rotation.y) * k * 0.7;
      if ((blinzel -= dt) < 0) blinzel = 2.4 + Math.random() * 4;
      const zu = schlaeft ? 1 : blinzel < 0.14 ? 1 : stolz ? 0.62 : 0.3;
      lid += (zu - lid) * Math.min(1, dt * 18);
      for (const a of augen) {
        a.lid.rotation.x = -1.07 + lid * 2.35;
        a.p.visible = lid < 0.8;
        a.naht.visible = !a.p.visible;
      }
      schwanz.rotation.z = Math.sin(zeit * 0.9) * 0.12;
      schwanz.rotation.y = Math.sin(zeit * 0.7) * 0.3;
      for (const f of fluegel) f.a.rotation.z = Math.sin(zeit * 1.3 + f.v) * 0.04 + auf * 0.18;
      pfoten.forEach((p, i) => (p.rotation.z = Math.sin(zeit * 1.1 + i * 2) * 0.015));
    },
  };
  return g;
}

// ---------- Edelstein ----------
const edelForm = (() => {
  const N = 8, r = 0.27, tafel = 0.15, y1 = 0.13, y2 = 0.24, liste = [],
    P = (rad, y, i, o = 0) => [Math.cos(((i + o) / N) * PI * 2) * rad, y, Math.sin(((i + o) / N) * PI * 2) * rad];
  for (let i = 0; i < N; i++) {
    liste.push([[0, -0.27, 0], P(r, y1 - 0.03, i), P(r, y1 - 0.03, i + 1)]); // Spitze unten
    liste.push([P(r, y1 - 0.03, i), P(r, y1, i), P(r, y1, i + 1)], [P(r, y1 - 0.03, i), P(r, y1, i + 1), P(r, y1 - 0.03, i + 1)]);
    liste.push([P(r, y1, i), P(tafel, y2, i, 0.5), P(r, y1, i + 1)], [P(r, y1, i + 1), P(tafel, y2, i, 0.5), P(tafel, y2, i + 1, 0.5)]);
    liste.push([[0, y2, 0], P(tafel, y2, i + 1, 0.5), P(tafel, y2, i, 0.5)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(liste.flat(2), 3));
  g.computeVertexNormals();
  return g;
})();
export const EDEL = 0x35d6e0;
export function baueEdelstein() {
  const g = new THREE.Group(),
    m = new THREE.Mesh(edelForm.clone(), new THREE.MeshPhysicalMaterial({ color: EDEL, roughness: 0.08, metalness: 0, clearcoat: 1, flatShading: true,
      emissive: 0x0c8fa8, emissiveIntensity: 0.75, side: THREE.DoubleSide }));
  m.castShadow = true;
  g.add(m);
  g.userData = { stein: m };
  return g;
}
