// Frieda, ihre drei Kinder, die Falter und die Eule. Alles schaut nach +z.
import * as THREE from "three";
import { Bau, stoffBeidseitig } from "../../spielwerk/bau.js";

const FELL = 0xc06a35,
  FELL_TIEF = 0x94481f,
  BAUCH = 0xf6cf98,
  ROSA = 0xf4a08e,
  HAUT = 0x6e3547,
  DECKE = 0x8c4459,
  KNOCHEN = 0x8d4a55,
  DUNKEL = 0x2a1720,
  WEISS = 0xfffdf6,
  SCHAL = 0x2fb0a6;
const PI = Math.PI,
  V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const flach = (form, farbe, dicke = 0.03) => {
  const b = new Bau();
  b.dazu(new THREE.ExtrudeGeometry(form, { depth: dicke, bevelEnabled: false, curveSegments: 8 }), farbe);
  return b;
};
function innenfluegel() {
  const f = new THREE.Shape();
  f.moveTo(0, 0.16);
  f.quadraticCurveTo(0.3, 0.26, 0.62, 0.44);
  f.lineTo(0.62, -0.3);
  f.quadraticCurveTo(0.34, -0.12, 0.02, -0.34);
  const b = flach(f, HAUT);
  b.stange([0, 0.15, 0.03], [0.62, 0.43, 0.03], 0.05, FELL_TIEF, { r2: 0.042, n: 8 });
  return b;
}
function aussenfluegel() {
  const f = new THREE.Shape();
  f.moveTo(0, 0);
  f.quadraticCurveTo(0.5, 0.2, 0.98, -0.1);
  f.quadraticCurveTo(0.78, -0.28, 0.8, -0.62);
  f.quadraticCurveTo(0.56, -0.5, 0.42, -0.86);
  f.quadraticCurveTo(0.24, -0.62, 0, -0.74);
  const b = flach(f, HAUT);
  for (const [x, y] of [[0.96, -0.1], [0.79, -0.6], [0.42, -0.84]]) b.stange([0, 0, 0.03], [x, y, 0.03], 0.034, KNOCHEN, { r2: 0.012, n: 6 });
  b.kugel(0.055, FELL_TIEF, { p: [0, 0, 0.03], n: 10, m: 8 }).stange([0, 0.02, 0.03], [0.02, 0.15, 0.06], 0.028, 0xf0dcc0, { r2: 0.004, n: 6 });
  return b;
}
/** Gesicht und Rumpf in einem runden Körper mit Radius 0.6 */
function rumpf(b) {
  b.kugel(0.6, FELL, { s: [1.04, 0.98, 0.94], n: 30, m: 22, oben: 0xd07a40 });
  b.kugel(0.44, BAUCH, { p: [0, -0.24, 0.2], s: [0.98, 0.78, 0.92], n: 24, m: 18 });
  // Schnauze
  b.kugel(0.2, 0xfbdcae, { p: [0, -0.09, 0.5], s: [1.35, 0.82, 0.72], n: 20, m: 14 });
  b.kugel(0.075, ROSA, { p: [0, 0.0, 0.645], s: [1.25, 0.85, 0.7], n: 14, m: 10 });
  for (const v of [-1, 1]) b.kugel(0.085, 0xf08a6a, { p: [v * 0.37, -0.11, 0.42], s: [1.1, 0.7, 0.45], r: [0, v * 0.6, 0], n: 12, m: 8 });
  // zotteliges Fell an den Wangen und auf dem Kopf
  for (const v of [-1, 1])
    for (let i = 0; i < 3; i++) b.rolle(0.005, 0.085, 0.24, FELL_TIEF,
      { p: [v * (0.57 - i * 0.03), -0.02 - i * 0.14, 0.12], r: [0, 0, v * (-1.75 - i * 0.22)], n: 8 });
  for (const [x, l, r] of [[-0.09, 0.2, 0.45], [0.0, 0.27, 0.05], [0.09, 0.2, -0.4]])
    b.rolle(0.006, 0.075, l, FELL_TIEF, { p: [x * 1.3, 0.64, 0.12], r: [0.25, 0, r], n: 8 });
  return b;
}
function ohr(knick) {
  const b = new Bau();
  b.kugel(0.27, FELL_TIEF, { p: [0, 0.3, 0], s: [0.82, 1.5, 0.42], n: 18, m: 14 });
  b.kugel(0.2, ROSA, { p: [0, 0.3, 0.075], s: [0.78, 1.52, 0.35], n: 18, m: 14 });
  if (knick) b.kugel(0.14, FELL_TIEF, { p: [0.07, 0.62, 0.07], s: [1.1, 0.75, 0.75], r: [0.5, 0, -0.6], n: 12, m: 10 });
  else b.rolle(0.01, 0.12, 0.22, FELL_TIEF, { p: [0, 0.72, 0], n: 10 });
  return b;
}
const bogenmund = (b, r, d, y, z, weit = 0.7) => b.ring(r, d, DUNKEL, { p: [0, y, z], r: [0.25, 0, PI + weit / 2], bogen: PI - weit, n: 16, m: 6 });

/** Körper unter der Decke: Halbmesser in Höhe y */
const umfang = (y) => 0.63 * Math.sqrt(Math.max(0.12, 1 - ((y + 0.04) / 0.68) ** 2));
/**
 * Ein Flügel als Decke: liegt vom Rücken über die Seite bis vorn über die Mitte, oben Arm und Daumen, unten Bögen zwischen den Fingerknochen.
 * v = −1 links, 1 rechts. Winkel 0 ist vorn.
 */
function flugdecke(v, dick) {
  const b = new Bau(),
    N = 36,
    M = 9,
    von = 3.1,
    bis = -0.42,
    knochen = [0.02, 0.36, 0.68, 1],
    punkt = (i, j, mehr = 0) => {
      const s = i / N,
        a = bis + (von - bis) * s,
        vorn = Math.exp(-((a / 0.75) ** 2)),
        oben = 0.08 - 0.42 * vorn - (a < 0 ? 0.1 * (a / bis) : 0),
        k = knochen.findIndex((x) => x >= s),
        f = k > 0 ? (s - knochen[k - 1]) / (knochen[k] - knochen[k - 1]) : 0,
        unten = -0.66 + 0.07 * Math.sin(Math.PI * f) * (1 - vorn) - 0.13 * vorn, // vorn bis unter den Bauch
        y = oben + (unten - oben) * (j / M),
        R = umfang(y) + dick + mehr + 0.03 * Math.sin(Math.PI * f);
      return [v * Math.sin(a) * R, y, Math.cos(a) * R];
    },
    dreiecke = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const [p, q, r2, t] = [punkt(i, j), punkt(i + 1, j), punkt(i + 1, j + 1), punkt(i, j + 1)];
    dreiecke.push(...(v > 0 ? [[p, r2, q], [p, t, r2]] : [[p, q, r2], [p, r2, t]]));
  }
  b.dreiecke(dreiecke, DECKE);
  const { position: ort, normal } = b.teile[0].attributes; // weich gerundet statt Facetten
  for (let i = 0; i < ort.count; i++) normal.setXYZ(i, ...V3(ort.getX(i), ort.getY(i) * 0.8, ort.getZ(i)).normalize().toArray());
  for (let i = 0; i < N; i++) b.stange(punkt(i, 0, 0.01), punkt(i + 1, 0, 0.01), 0.036, FELL_TIEF, { n: 7 });
  for (const s of knochen.slice(0, 3)) {
    const i = Math.round(s * N);
    for (let j = 0; j < (s > 0.5 ? M - 3 : M); j++) b.stange(punkt(i, j, 0.008), punkt(i, j + 1, 0.008), 0.026 - j * 0.0014, 0xb5677a, { r2: 0.0246 - j * 0.0014, n: 6 });
  }
  if (dick > 0.05) b.kugel(0.046, FELL_TIEF, { p: punkt(0, 0, 0.01), n: 12, m: 10 }); // rundes Ende des äußeren Arms
  return b.netz().geometry;
}

/** Frieda: Gruppe mit userData.regel(…) für Miene, Müdigkeit und Beutel und userData.schlag(zeit, tempo) für die Flügel */
export function frieda() {
  const g = new THREE.Group(),
    leib = new THREE.Group(),
    teil = (b, eltern = leib, p = [0, 0, 0], o) => {
      const m = b.netz(o);
      m.position.set(...p);
      eltern.add(m);
      return m;
    };
  g.add(leib);
  teil(rumpf(new Bau()));
  const ohren = [-1, 1].map((v) => {
    const m = teil(ohr(v > 0), leib, [v * 0.3, 0.42, 0]);
    m.rotation.z = -v * 0.38;
    return m;
  });
  // Augen: Weiß, Pupille mit Glanz, Lid. Alles rund, die Gruppe drückt es flach, dann passt das Lid in jeder Stellung
  const augen = [-1, 1].map((v) => {
    const a = new THREE.Group();
    a.position.set(v * 0.2, 0.17, 0.44);
    a.rotation.y = v * 0.22;
    a.scale.set(0.97, 1.1, 0.74);
    leib.add(a);
    teil(new Bau().kugel(0.185, WEISS, { n: 24, m: 18 }), a, [0, 0, 0], { schatten: false });
    const p = teil(
      new Bau().kugel(0.12, DUNKEL, { s: [1, 1, 0.45], n: 18, m: 12 }).kugel(0.04, WEISS, { p: [0.042, 0.048, 0.04], s: [1, 1, 0.6], n: 10, m: 8 })
        .kugel(0.018, WEISS, { p: [-0.042, -0.048, 0.042], s: [1, 1, 0.6], n: 8, m: 6 }),
      a, [0, 0, 0.142], { schatten: false },
    );
    const lid = teil(new Bau().dazu(new THREE.SphereGeometry(0.212, 26, 14, 0, PI * 2, 0, PI / 2), 0xa9552a), a, [0, 0, 0], { schatten: false });
    // Beim Schlafen: rundes Lid in Fellfarbe mit einem ruhigen Bogen
    const ruht = teil(new Bau().kugel(0.178, 0xc9743c, { n: 22, m: 16, oben: 0xd4824a })
      .ring(0.105, 0.024, DUNKEL, { p: [0, 0.02, 0.152], r: [-0.12, 0, PI + 0.25], bogen: PI - 0.5, n: 20, m: 7 }),
    a, [0, 0, 0], { schatten: false });
    ruht.visible = false;
    return { v, p, lid, ruht, offen: a.children.filter((x) => x !== ruht) };
  });
  // Münder zum Umschalten
  const mund = {
    froh: teil(bogenmund(new Bau(), 0.12, 0.018, -0.105, 0.63)
      .dazu(new THREE.ConeGeometry(0.028, 0.075, 8), WEISS, { p: [0.055, -0.235, 0.645], r: [PI, 0, 0] })),
    satt: teil(new Bau().kugel(0.13, 0x7c2536, { p: [0, -0.2, 0.585], s: [1.05, 0.85, 0.5], n: 18, m: 12 })
      .kugel(0.075, ROSA, { p: [0, -0.25, 0.63], s: [1.1, 0.6, 0.4] })
      .dazu(new THREE.ConeGeometry(0.028, 0.07, 8), WEISS, { p: [0.055, -0.145, 0.66], r: [PI, 0, 0] })),
    bang: teil(new Bau().ring(0.085, 0.018, DUNKEL, { p: [0, -0.27, 0.6], r: [0.2, 0, 0.25], bogen: PI - 0.5, n: 14, m: 6 })),
    schlaeft: teil(bogenmund(new Bau(), 0.055, 0.015, -0.155, 0.645, 0.9)),
    gaehnt: teil(new Bau().kugel(0.14, 0x7c2536, { p: [0, -0.23, 0.585], s: [0.9, 1.3, 0.5], n: 18, m: 12 })
      .kugel(0.085, ROSA, { p: [0, -0.31, 0.62], s: [1, 0.7, 0.4] })),
  };
  // Schal, damit man sie überall erkennt
  const schal = teil(new Bau().ring(0.45, 0.09, SCHAL, { p: [0, -0.4, 0.02], r: [PI / 2, 0, 0], n: 30, m: 10 }));
  const zipfel = teil(
    new Bau().kasten(0.19, 0.42, 0.05, SCHAL, { p: [0, -0.21, 0] }).kasten(0.195, 0.07, 0.056, 0xf7efd9, { p: [0, -0.3, 0] })
      .kasten(0.195, 0.05, 0.056, 0xf7efd9, { p: [0, -0.17, 0] }),
    leib, [-0.36, -0.34, 0.24],
  );
  zipfel.rotation.z = -0.35;
  // Füße
  const fuesse = teil(new Bau().kugel(0.085, HAUT, { p: [-0.17, -0.6, 0.1], s: [1, 0.7, 1.2], n: 10, m: 8 })
    .kugel(0.085, HAUT, { p: [0.17, -0.6, 0.1], s: [1, 0.7, 1.2], n: 10, m: 8 }));
  // Flügel
  const decke = [-1, 1].map((v) => {
    const m = new THREE.Mesh(flugdecke(v, v > 0 ? 0.075 : 0.035), stoffBeidseitig);
    m.castShadow = true;
    m.visible = false;
    leib.add(m);
    return { m, v };
  });
  const fluegel = [-1, 1].map((v) => {
    const a = new THREE.Group(),
      h = new THREE.Group();
    a.position.set(v * 0.46, 0.06, -0.12);
    a.scale.x = v;
    leib.add(a);
    const mi = new THREE.Mesh(innenfluegel().netz().geometry, stoffBeidseitig),
      ma = new THREE.Mesh(aussenfluegel().netz().geometry, stoffBeidseitig);
    mi.castShadow = ma.castShadow = true;
    h.position.set(0.62, 0.44, 0);
    h.add(ma);
    a.add(mi, h);
    return { a, h, v };
  });
  // Beutel: wird mit jedem Falter dicker und leuchtet
  const beutel = new THREE.Group();
  beutel.position.set(0, -0.62, 0.08);
  leib.add(beutel);
  const sack = teil(
    new Bau().kugel(0.34, 0xf0cf8e, { p: [0, -0.4, 0], s: [1, 1.05, 0.95], n: 22, m: 16, oben: 0xd9a860 })
      .rolle(0.12, 0.2, 0.16, 0xd9a860, { p: [0, -0.07, 0], n: 16 })
      .ring(0.125, 0.03, 0xb5622f, { p: [0, -0.05, 0], r: [PI / 2, 0, 0], n: 18 }),
    beutel,
  );
  // Umrisse der Falter im Beutel
  const mitte = V3(0, -0.4, 0),
    umrisse = [[0, -0.1, 0.1], [-0.95, 0.25, -0.5], [0.95, 0.15, 0.5]].map(([a, h, r]) => {
      const g2 = new THREE.Group(),
        d = V3(Math.sin(a), h, Math.cos(a)).normalize();
      falterFormen();
      for (const v of [-1, 1]) {
        const m = new THREE.Mesh(falterForm.f, umrissStoff);
        m.scale.set(v * 0.46, 0.46, 0.46);
        m.rotation.y = v * 0.35;
        g2.add(m);
      }
      g2.position.copy(mitte).addScaledVector(d, 0.365);
      g2.lookAt(V3(0, 0, 0).copy(mitte).addScaledVector(d, 9));
      g2.rotateZ(r);
      beutel.add(g2);
      return g2;
    });
  let miene = "froh",
    muede = 0,
    zu = false,
    blinzel = 0,
    naechstes = 2;
  const zeige = () => {
    for (const [n, m] of Object.entries(mund)) m.visible = n === miene;
  };
  zeige();
  g.userData = {
    leib, beutel, zipfel, ohren, fluegel, fuesse,
    /** miene: froh, satt, bang, gaehnt, schlaeft */
    miene(n) {
      miene = n;
      zeige();
    },
    /** 0 = hellwach, 1 = die Augen fallen fast zu */
    muede: (x) => (muede = x),
    augenZu: (x) => (zu = x),
    fang(n) {
      const s = n ? 0.62 + 0.62 * (1 - Math.exp(-n / 5)) : 0.42;
      beutel.scale.setScalar(s);
      umrisse.forEach((u, i) => (u.visible = n > i));
      sack.material.emissiveIntensity = n ? Math.min(0.8, 0.25 + n * 0.08) : 0;
      return s;
    },
    /** Pupillen: Richtung −1 bis 1 */
    blick(x, y) {
      for (const a of augen) a.p.position.set(x * 0.05, y * 0.05, 0.142);
    },
    /** hüllt sich zum Schlafen in die Flügel: k von 0 bis 1 */
    huelle: 0,
    lebe(dt, zeit, tempo) {
      if ((naechstes -= dt) < 0) [blinzel, naechstes] = [0.16, 1.6 + Math.random() * 3];
      blinzel = Math.max(0, blinzel - dt);
      for (const a of augen) (a.ruht.visible = zu), a.offen.forEach((x) => (x.visible = !zu));
      const lid = zu ? 1 : blinzel > 0 ? 1 : muede * 0.62;
      // müde: außen tiefer
      for (const a of augen) a.lid.rotation.set(-1.2 + lid * 1.9, 0, -a.v * 0.42 * Math.min(1, muede) * (blinzel > 0 ? 0 : 1));
      const s = Math.sin(zeit * tempo),
        k = Math.min(1, g.userData.huelle * 2), // erst klappen die Flügel an, dann legen sie sich um den Bauch
        um = Math.max(0, g.userData.huelle * 2 - 1);
      for (const { m, v } of decke) {
        m.visible = um > 0;
        m.rotation.y = v * (1 - um) * 2.1;
      }
      fuesse.position.set(0, -0.15 * um, 0.17 * um); // gucken unter der Decke hervor
      for (const x of [schal, zipfel]) x.visible = um < 1;
      for (const { a, h, v } of fluegel) {
        a.visible = um < 0.25;
        a.rotation.z = v * ((0.12 + s * 0.62) * (1 - k) - 0.35 * k);
        a.rotation.y = v * (0.15 * (1 - k) - 0.95 * k);
        a.position.z = -0.12 + 0.3 * k;
        h.rotation.z = (-0.1 + Math.sin(zeit * tempo - 0.9) * 0.55) * (1 - k) - 0.35 * k;
        h.rotation.y = -1.35 * k;
      }
      leib.position.y = -s * 0.07 * (1 - k);
      zipfel.rotation.x = Math.sin(zeit * 3) * 0.12 + 0.1;
      beutel.rotation.z = Math.sin(zeit * 2.3) * 0.08;
      ohren.forEach((o, i) => {
        o.rotation.x = Math.sin(zeit * 1.7 + i) * 0.05 * (1 - um) - muede * 0.25;
        o.rotation.z = (i ? -1 : 1) * (0.38 + 0.5 * um); // im Schlaf hängen sie zur Seite
      });
    },
  };
  g.userData.fang(0);
  return g;
}

/** Ein Kind hängt kopfüber, Füße bei y = 0. userData.auf(ja): Schnabel auf */
export function kind(schal) {
  const g = new THREE.Group(),
    b = rumpf(new Bau());
  for (const v of [-1, 1]) {
    b.kugel(0.24, FELL_TIEF, { p: [v * 0.34, 0.68, 0], s: [0.85, 1.4, 0.42], r: [0, 0, -v * 0.4], n: 14, m: 10 });
    b.kugel(0.17, ROSA, { p: [v * 0.34, 0.68, 0.07], s: [0.8, 1.4, 0.35], r: [0, 0, -v * 0.4], n: 14, m: 10 });
    b.kugel(0.44, HAUT, { p: [v * 0.4, -0.16, -0.02], s: [0.55, 1.05, 0.95], r: [0, 0, v * 0.12], n: 16, m: 12 });
    b.stange([v * 0.13, -0.5, 0], [v * 0.13, -0.8, 0], 0.04, HAUT);
    b.kugel(0.16, WEISS, { p: [v * 0.19, 0.17, 0.46], s: [1, 1.1, 0.6], n: 16, m: 12 })
      .kugel(0.105, DUNKEL, { p: [v * 0.18, 0.16, 0.54], s: [1, 1.1, 0.5], n: 14, m: 10 })
      .kugel(0.035, WEISS, { p: [v * 0.18 + 0.035, 0.12, 0.59], n: 8, m: 6 });
  }
  b.ring(0.42, 0.08, schal, { p: [0, -0.3, 0.02], r: [PI / 2, 0, 0], n: 22, m: 8 });
  const m = b.netz(),
    // Kopfüber gelesen: Der Bogen ist umgedreht, damit er im Bild lächelt
    zu = new Bau().ring(0.09, 0.02, DUNKEL, { p: [0, -0.24, 0.6], r: [0.25, 0, 0.35], bogen: PI - 0.7, n: 16, m: 6 }).netz(),
    auf = new Bau().kugel(0.15, 0x7c2536, { p: [0, -0.22, 0.56], s: [1, 1, 0.5], n: 14, m: 10 })
      .kugel(0.08, ROSA, { p: [0, -0.27, 0.62], s: [1.1, 0.6, 0.4] }).netz(),
    k = new THREE.Group();
  k.add(m, zu, auf);
  k.rotation.z = PI;
  k.position.y = -0.8;
  g.add(k);
  auf.visible = false;
  g.userData.auf = (ja) => ((auf.visible = ja), (zu.visible = !ja));
  return g;
}

const umrissStoff = new THREE.MeshBasicMaterial({ color: 0xa85a1c, side: THREE.DoubleSide, transparent: true, opacity: 0.75, toneMapped: false });
const leuchtstoff = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
let falterForm = null;
function falterFormen() {
  if (!falterForm) {
    const vorn = new THREE.Shape(),
      hinten = new THREE.Shape();
    vorn.moveTo(0, 0.02);
    vorn.bezierCurveTo(0.12, 0.3, 0.34, 0.36, 0.42, 0.26);
    vorn.bezierCurveTo(0.42, 0.1, 0.24, 0, 0, -0.03);
    hinten.moveTo(0, 0.01);
    hinten.bezierCurveTo(0.22, 0.04, 0.32, -0.08, 0.26, -0.22);
    hinten.bezierCurveTo(0.14, -0.28, 0.04, -0.16, 0, -0.05);
    const b = new Bau();
    b.dazu(new THREE.ShapeGeometry(hinten, 8), 0xffd27a, { p: [0, 0, -0.004] }).dazu(new THREE.ShapeGeometry(vorn, 8), 0xfff1c2);
    b.kugel(0.052, 0xd9743a, { p: [0.26, 0.2, 0.006], s: [1, 1, 0.1], n: 10, m: 6 })
      .kugel(0.024, 0x4a2433, { p: [0.26, 0.2, 0.012], s: [1, 1, 0.1], n: 8, m: 6 });
    b.kugel(0.04, 0xe89a4a, { p: [0.17, -0.13, 0.006], s: [1, 1, 0.1], n: 10, m: 6 });
    const f = b.netz().geometry;
    const k = new Bau();
    k.kugel(0.05, 0xf3b45a, { s: [0.85, 2.6, 0.85], p: [0, -0.02, 0.02], n: 10, m: 8 }).kugel(0.05, 0xffe3a0, { p: [0, 0.13, 0.03], n: 10, m: 8 });
    for (const v of [-1, 1]) k.stange([v * 0.015, 0.16, 0.03], [v * 0.09, 0.28, 0.04], 0.009, 0xf3b45a, { n: 4 });
    falterForm = { f, k: k.netz().geometry };
  }
}
/** Falter mit zwei Flügeln. userData.lebe(zeit) */
export function falter() {
  falterFormen();
  const g = new THREE.Group(),
    links = new THREE.Mesh(falterForm.f, leuchtstoff),
    rechts = new THREE.Mesh(falterForm.f, leuchtstoff),
    schein = new THREE.Sprite(scheinStoff(0xffc45e, 0.36));
  links.scale.x = -1;
  schein.scale.setScalar(1.15);
  schein.position.z = -0.05;
  g.add(new THREE.Mesh(falterForm.k, leuchtstoff), links, rechts, schein);
  const p = Math.random() * 9;
  g.userData.lebe = (zeit) => {
    const s = 0.55 + 0.5 * Math.sin(zeit * 11 + p);
    links.rotation.y = s;
    rechts.rotation.y = -s;
    g.rotation.z = Math.sin(zeit * 1.3 + p) * 0.25;
  };
  return g;
}
const scheine = new Map();
let punkt = null;
/** weicher Lichtschein */
export function scheinStoff(farbe, deck = 0.6) {
  const n = farbe + "/" + deck;
  if (!punkt) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d"),
      v = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    v.addColorStop(0, "#fff");
    v.addColorStop(0.25, "#ffffff90");
    v.addColorStop(0.6, "#ffffff22");
    v.addColorStop(1, "#ffffff00");
    x.fillStyle = v;
    x.fillRect(0, 0, 128, 128);
    punkt = new THREE.CanvasTexture(c);
  }
  if (!scheine.has(n)) scheine.set(n,
    new THREE.SpriteMaterial({ map: punkt, color: farbe, opacity: deck, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  return scheine.get(n);
}
export const scheinBild = () => (scheinStoff(0xffffff), punkt);

/** Schleiereule auf einem Baumstumpf. userData.kopf dreht sich */
export function eule() {
  const g = new THREE.Group(),
    b = new Bau();
  b.rolle(0.3, 0.38, 0.85, 0x6b4a3c, { p: [0, 0.42, 0], n: 12, rausch: 0.12 }).rolle(0.27, 0.27, 0.03, 0xc99a6a, { p: [0, 0.86, 0], n: 12 });
  b.stange([0.2, 0.5, 0.1], [0.62, 0.82, 0.12], 0.07, 0x6b4a3c, { r2: 0.04 });
  for (const [x, z] of [[-0.36, 0.15], [0.3, 0.26], [0, -0.35]]) b.brocken(0.16, 0x5c4034, { p: [x, 0.05, z] });
  b.kugel(0.33, 0xd8a86a, { p: [0, 1.22, 0], s: [0.95, 1.18, 0.9], n: 22, m: 16, oben: 0xc58f55 })
    .kugel(0.27, 0xfff3e0, { p: [0, 1.18, 0.13], s: [0.9, 1.15, 0.75], n: 20, m: 14 });
  for (const v of [-1, 1]) {
    b.kugel(0.22, 0xb67f49, { p: [v * 0.28, 1.2, -0.03], s: [0.5, 1.35, 1], r: [0, 0, v * 0.12], n: 16, m: 12 });
    b.kugel(0.06, 0xe8a03a, { p: [v * 0.11, 0.88, 0.18], s: [1, 0.6, 1.3], n: 8, m: 6 });
  }
  for (const [x, y] of [[-0.08, 1.2], [0.07, 1.12], [-0.02, 1.05], [0.1, 1.27]]) b.kugel(0.018, 0xb67f49, { p: [x, y, 0.33], n: 6, m: 5 });
  g.add(b.netz());
  const kopf = new THREE.Group(),
    k = new Bau();
  kopf.position.y = 1.72;
  k.kugel(0.34, 0xd8a86a, { s: [1.12, 0.95, 0.92], n: 24, m: 16 });
  for (const v of [-1, 1]) {
    k.kugel(0.21, 0xfff8ec, { p: [v * 0.14, 0.01, 0.2], s: [0.95, 1.12, 0.6], r: [0, 0, v * -0.25], n: 18, m: 14 });
    k.kugel(0.095, DUNKEL, { p: [v * 0.135, 0.03, 0.315], s: [1, 1.05, 0.45], n: 14, m: 10 })
      .kugel(0.032, WEISS, { p: [v * 0.135 + 0.03, 0.07, 0.36], n: 8, m: 6 });
  }
  k.rolle(0.01, 0.05, 0.13, 0xf0a63c, { p: [0, -0.07, 0.36], r: [PI - 0.35, 0, 0], n: 8 });
  kopf.add(k.netz());
  const lid = new Bau();
  for (const v of [-1, 1]) lid.dazu(new THREE.SphereGeometry(0.115, 14, 8, 0, PI * 2, 0, PI / 2), 0xe9cfa2,
    { p: [v * 0.135, 0.02, 0.305], s: [1, 1.1, 0.6], r: [0.9, 0, 0] });
  const l = lid.netz({ schatten: false });
  l.visible = false;
  kopf.add(l);
  g.add(kopf);
  g.userData = { kopf, lid: l };
  return g;
}
