// Robbe, Krabben, Möwen und Ball. Die Robbe schaut nach +x, Krabben und Möwen nach +z. Unterseite bei y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const PI = Math.PI,
  DUNKEL = 0x1c2230,
  WEISS = 0xffffff,
  misch = (a, b, k) => a + (b - a) * k;
const teil = (b, eltern, p = [0, 0, 0], o) => {
  const m = b.netz(o);
  m.position.set(...p);
  eltern.add(m);
  return m;
};
const gruppe = (eltern, p = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...p);
  eltern.add(g);
  return g;
};
/** Glatter Körper um eine Linie in der x-y-Ebene. punkte: [x, y, halbe Höhe, halbe Breite] */
function schlauch(punkte, n = 36, m = 24) {
  const kurve = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(p[0], p[1], 0))),
    dick = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(p[2], p[3], 0))),
    pos = [],
    ind = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      p = kurve.getPoint(t),
      d = kurve.getTangent(t),
      r = dick.getPoint(t);
    for (let j = 0; j <= m; j++) {
      const w = (j / m) * PI * 2,
        h = Math.cos(w) * Math.max(0.002, r.x);
      pos.push(p.x - d.y * h, p.y + d.x * h, Math.sin(w) * Math.max(0.002, r.y));
      if (i < n && j < m) {
        const a = i * (m + 1) + j,
          b = a + m + 1;
        ind.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}

// ---------- Robbe, etwa 2 lang und 1,2 hoch ----------
const FELL = new THREE.Color(0x5e7d96),
  FELL_TIEF = new THREE.Color(0x3f5a72),
  BAUCH = new THREE.Color(0xd9e2e4);
const fell = (hell = 0) => (c, x, y, z) => {
  const fleck = Math.sin(x * 11 + 1.3) * Math.sin(y * 13 + z * 5) * Math.sin(z * 9 + x * 4 + 0.6);
  c.copy(FELL).lerp(FELL_TIEF, fleck > 0.33 ? 0.75 : 0);
  if (hell) c.lerp(BAUCH, hell);
};
export function baueRobbe() {
  const g = new THREE.Group(),
    dreh = gruppe(g),
    leib = gruppe(dreh, [-0.7, 0, 0]), // dreht sich um den Bauch hinten
    rumpf = gruppe(leib, [0.7, 0, 0]);
  const form = schlauch([
    [-1.22, 0.13, 0.02, 0.03],
    [-1.12, 0.14, 0.1, 0.13],
    [-0.86, 0.2, 0.18, 0.23],
    [-0.48, 0.3, 0.29, 0.35],
    [-0.1, 0.4, 0.36, 0.39],
    [0.16, 0.6, 0.32, 0.34],
    [0.27, 0.85, 0.25, 0.27],
    [0.31, 1.04, 0.2, 0.22],
    [0.32, 1.12, 0.02, 0.02],
  ]);
  const n = form.attributes.normal,
    ort = form.attributes.position,
    farben = new Float32Array(n.count * 3),
    c = new THREE.Color(),
    f = fell();
  for (let i = 0; i < n.count; i++) {
    f(c, ort.getX(i), ort.getY(i), ort.getZ(i));
    const vorn = ort.getX(i) > 0.05 ? n.getX(i) : 0; // Brust und Bauch hell
    c.lerp(BAUCH, THREE.MathUtils.smoothstep(Math.max(-n.getY(i), vorn), 0.25, 0.7));
    c.toArray(farben, i * 3);
  }
  form.setAttribute("color", new THREE.BufferAttribute(farben, 3));
  const haut = new THREE.Mesh(form, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }));
  haut.castShadow = haut.receiveShadow = true;
  rumpf.add(haut);
  const kopf = gruppe(rumpf, [0.31, 1.03, 0]);
  teil(
    new Bau()
      .kugel(0.29, fell(), { p: [0.02, 0.1, 0], s: [1.04, 0.96, 0.98], n: 34, m: 26 })
      .kugel(0.115, BAUCH, { p: [0.265, 0.035, 0.075], s: [1, 0.86, 0.95], n: 22, m: 16 })
      .kugel(0.115, BAUCH, { p: [0.265, 0.035, -0.075], s: [1, 0.86, 0.95], n: 22, m: 16 })
      .kugel(0.085, 0x8fa3ae, { p: [0.235, -0.055, 0], s: [1, 0.6, 1], n: 18, m: 12 })
      .kugel(0.05, DUNKEL, { p: [0.355, 0.1, 0], s: [0.8, 0.72, 1.15], n: 16, m: 12 }),
    kopf,
  );
  // Stirnband
  teil(new Bau().ring(0.272, 0.034, 0xd8433b, { p: [0, 0.225, 0], r: [PI / 2, 0.24, 0], n: 40, m: 10 }), kopf);
  const schnurr = new Bau();
  for (const v of [-1, 1])
    for (const [i, h] of [0.045, 0.0, -0.05].entries()) schnurr.stange([0.29, 0.03 + h * 0.5, v * 0.13], [0.24 - i * 0.03, 0.03 + h * 1.7,
      v * 0.4], 0.006, 0xf4f1ea, { n: 5 });
  teil(schnurr, kopf, [0, 0, 0], { schatten: false });
  const gesicht = {};
  const miene = (name, tu) => {
    const b = new Bau();
    for (const v of [-1, 1]) tu(b, v);
    gesicht[name] = teil(b, kopf, [0, 0, 0], { schatten: false });
    gesicht[name].visible = false;
  };
  const auge = (b, v, hoch = 1) =>
    b
      .kugel(0.078, DUNKEL, { p: [0.19, 0.135, v * 0.185], s: [0.75, hoch, 0.75], n: 20, m: 16 })
      .kugel(0.024, WEISS, { p: [0.243, 0.17, v * 0.207], n: 12, m: 8 })
      .kugel(0.012, WEISS, { p: [0.252, 0.112, v * 0.19], n: 10, m: 8 });
  const strich = (b, v, zu) =>
    b.ring(0.055, 0.013, DUNKEL, { p: [0.225, 0.13, v * 0.2], r: [0, PI / 2 - v * 0.75, zu ? PI + 0.35 : 0.35], bogen: PI - 0.7, n: 14, m: 6 });
  miene("wach", (b, v) => auge(b, v));
  miene("weit", (b, v) => auge(b, v, 1.25));
  miene("zu", (b, v) => strich(b, v, true));
  miene("froh", (b, v) => strich(b, v, false));
  miene("schmal", (b, v) => auge(b, v, 0.6).kugel(0.07, FELL_TIEF, { p: [0.195, 0.2, v * 0.19], s: [0.9, 0.3, 1.1], r: [v * 0.5, 0, -0.2], n: 14,
    m: 8 }));
  // Vorderflossen am Boden, Schwanzflossen
  const flosse = [-1, 1].map((v) => {
    const a = gruppe(rumpf, [0.1, 0.44, v * 0.29]);
    teil(
      new Bau()
        .kugel(0.3, FELL_TIEF, { p: [0.02, -0.2, v * 0.1], s: [0.42, 1, 0.24], r: [v * 0.32, 0, 0.1], n: 18, m: 14 })
        .kugel(0.17, FELL_TIEF, { p: [0.12, -0.41, v * 0.2], s: [1.15, 0.2, 0.75], n: 16, m: 10 }),
      a,
    );
    return a;
  });
  const schwanz = gruppe(rumpf, [-1.12, 0.14, 0]);
  teil(
    new Bau()
      .kugel(0.24, FELL_TIEF, { p: [-0.18, 0.07, 0.13], s: [1, 0.26, 0.5], r: [0.2, -0.5, -0.35], n: 18, m: 12 })
      .kugel(0.24, FELL_TIEF, { p: [-0.18, 0.07, -0.13], s: [1, 0.26, 0.5], r: [-0.2, 0.5, -0.35], n: 18, m: 12 }),
    schwanz,
  );
  let wunsch = "wach",
    lid = 2;
  const u = {
    dreh, leib, kopf, flosse, schwanz,
    miene: (x) => (wunsch = x),
    /** hebt die Brust (Ausholen > 0, Stoß < 0) */
    neige: 0,
    robbt: 0, // Tempo beim Rutschen
    blick: 0, // Neigung des Kopfs
    lebe(dt, zeit) {
      const takt = Math.sin(zeit * 13),
        laeuft = Math.min(1, Math.abs(u.robbt) / 2);
      leib.rotation.z = u.neige + laeuft * takt * 0.13 + Math.sin(zeit * 1.9) * 0.008;
      leib.position.y = laeuft * Math.max(0, takt) * 0.13;
      kopf.rotation.z = misch(kopf.rotation.z, u.blick - u.neige * 0.75 - laeuft * takt * 0.1, Math.min(1, dt * 9));
      flosse.forEach((a, i) => (a.rotation.z = laeuft * takt * -0.6 + u.neige * -0.5 + (i ? 0.02 : -0.02) * Math.sin(zeit * 1.9)));
      schwanz.rotation.z = -0.1 + Math.sin(zeit * 2.3) * 0.06 - laeuft * takt * 0.35 + u.neige * 0.4;
      lid -= dt;
      if (lid < -0.12) lid = 1.6 + Math.random() * 3;
      const jetzt = lid < 0 && wunsch !== "froh" ? "zu" : wunsch;
      for (const k in gesicht) gesicht[k].visible = k === jetzt;
    },
  };
  g.userData = u;
  return g;
}

// ---------- Krabben ----------
/** art: „flink“ (klein, schmal, lange Augenstiele) oder „gross“ (breit, schwere Scheren, müde Lider) */
export function baueKrabbe(art) {
  const gross = art === "gross",
    F = gross ? { p: 0x7c4a86, t: 0x553062, h: 0xa877ad, b: 0xe8cfe0 } : { p: 0xea6236, t: 0xb23c24, h: 0xff9a5e, b: 0xffdcae },
    g = new THREE.Group(),
    leib = gruppe(g),
    H = 0.44, // Mitte des Panzers
    B = 0.5;
  g.scale.setScalar(gross ? 1.02 : 0.74);
  teil(
    new Bau()
      .kugel(B, (c, x, y, z) => c.set(F.t).lerp(new THREE.Color(F.p), THREE.MathUtils.smoothstep(y, -0.3, 0.12)).lerp(new THREE.Color(F.h),
        THREE.MathUtils.smoothstep(y, 0.2, 0.5) * 0.7),
        { p: [0, 0, -0.03], s: [1.1, gross ? 0.68 : 0.62, 0.74], n: 40, m: 28 })
      .kugel(B * 0.84, F.b, { p: [0, -0.075, 0.075], s: [1.05, 0.55, 0.78], n: 34, m: 22 })
      .ring(0.075, 0.016, DUNKEL, { p: [0, gross ? -0.1 : -0.085, 0.402], r: [0.1, 0, gross ? 0.35 : PI + 0.35], bogen: PI - 0.7, n: 16, m: 6 }),
    leib,
    [0, H, 0],
  );
  const zier = new Bau();
  for (const [x, y, r] of gross ? [[-0.3, 0.2, 0.05], [-0.18, 0.27, 0.035], [0.3, 0.21, 0.045], [0.38, 0.13, 0.03]] : [[-0.22, 0.245, 0.032],
    [0.2, 0.25, 0.036], [0.31, 0.2, 0.024]])
    zier.kugel(r, gross ? 0xe9dcc0 : F.h, { p: [x, y, 0.17], s: [1, 0.75, 1], n: 14, m: 10 });
  if (gross) for (const x of [-0.3, 0.3]) zier.rolle(0.012, 0.022, 0.03, 0x7a6c58, { p: [x, 0.25, 0.18], n: 10 });
  teil(zier, leib, [0, H, 0]);
  // Augen auf Stielen: Pupillen folgen dem Ball
  const augen = [-1, 1].map((v) => {
    const a = gruppe(leib, [v * 0.15, H + 0.24, 0.17]),
      hoch = gross ? 0.15 : 0.25;
    teil(new Bau().stange([0, -0.05, 0], [v * 0.03, hoch, 0.02], 0.04, F.p, { r2: 0.032, n: 12 }), a);
    const kugel = gruppe(a, [v * 0.03, hoch + 0.07, 0.03]);
    teil(new Bau().kugel(0.105, WEISS, { n: 24, m: 18 }), kugel);
    const pupille = gruppe(kugel);
    teil(new Bau().kugel(0.058, DUNKEL, { p: [0, 0, 0.082], s: [1, 1.12, 0.55], n: 18, m: 14 }).kugel(0.019, WEISS, { p: [0.021, 0.028, 0.109],
      n: 10, m: 8 }), pupille, [0, 0, 0], { schatten: false });
    const lid = teil(new Bau().dazu(new THREE.SphereGeometry(0.121, 24, 12, 0, PI * 2, 0, PI / 2), F.p), kugel);
    return { a, kugel, pupille, lid };
  });
  // Scheren: Arm aus zwei Gliedern, bewegliche Backe
  const G = gross ? 1.22 : 1.05,
    farbe = (von, bis) => (c, x, y) => c.set(F.p).lerp(new THREE.Color(F.h), THREE.MathUtils.smoothstep(y, von * G, bis * G)),
    schere = (punkte, v, k) => {
      const g = schlauch(punkte.map(([x, y, a, b]) => [x * k, y * k, a * k, b * k]), 26, 18);
      return v > 0 ? g : g.applyMatrix4(new THREE.Matrix4().makeRotationY(PI)); // gespiegelt durch Drehen, damit die Flächen außen bleiben
    };
  const arm = [-1, 1].map((v) => {
    const s = gruppe(leib, [v * 0.44, H - 0.02, 0.16]);
    teil(new Bau().kugel(0.085, F.t, { n: 16, m: 12 }).stange([0, 0, 0], [v * 0.24, -0.02, 0.1], 0.06, F.p, { r2: 0.07, n: 14 }).kugel(0.075,
      F.t, { p: [v * 0.24, -0.02, 0.1], n: 16, m: 12 }), s);
    const e = gruppe(s, [v * 0.24, -0.02, 0.1]);
    teil(
      new Bau()
        .stange([0, 0, 0], [v * 0.04, 0.17, 0.03], 0.058, F.p, { r2: 0.066, n: 14 })
        .dazu(schere([[0.0, 0.08, 0.05, 0.05], [0.0, 0.17, 0.115, 0.085], [0.035, 0.3, 0.125, 0.09], [0.085, 0.43, 0.075, 0.06], [0.055, 0.55,
          0.036, 0.034], [-0.02, 0.63, 0.004, 0.004]], v, G),
          farbe(0.28, 0.5), { p: [v * 0.04, 0.02, 0.03] }),
      e,
    );
    const backe = gruppe(e, [v * (0.04 - 0.07 * G), 0.02 + 0.25 * G, 0.03]);
    teil(
      new Bau().dazu(schere([[0.03, -0.04, 0.03, 0.03], [-0.035, 0.05, 0.052, 0.05], [-0.06, 0.15, 0.04, 0.04], [-0.02, 0.25, 0.022, 0.022],
        [0.03, 0.3, 0.004, 0.004]], v, G), farbe(0.0, 0.2)),
      backe,
    );
    return { s, e, backe, v };
  });
  const bein = [-1, 1].flatMap((v) =>
    [0, 1, 2].map((i) => {
      const a = gruppe(leib, [v * (0.36 + i * 0.03), H - 0.15, 0.16 - i * 0.15]),
        w = [0.16, 0.25, 0.33][i];
      teil(
        new Bau()
          .stange([0, 0, 0], [v * w, 0.08 + i * 0.03, 0.08 - i * 0.07], 0.052, F.p, { r2: 0.042, n: 12 })
          .kugel(0.043, F.p, { p: [v * w, 0.08 + i * 0.03, 0.08 - i * 0.07], n: 14, m: 10 })
          .stange([v * w, 0.08 + i * 0.03, 0.08 - i * 0.07], [v * (w + 0.13), -0.29, 0.14 - i * 0.12], 0.041, F.t, { r2: 0.014, n: 12 }),
        a,
      );
      return { a, v, i };
    }),
  );
  let lidZeit = 1 + Math.random() * 2;
  const HALT = { ruhe: [0.15, 0.1], hoch: [0.95, 0.75], hecht: [0.2, -1.1], froh: [1.0, 0.95], matt: [-0.55, -0.7] };
  const h = [
    [0.15, 0.1],
    [0.15, 0.1],
  ];
  const u = {
    leib, augen, arm, bein,
    tempo: 0,
    halt: ["ruhe", "ruhe"], // links, rechts im Bild
    auf: gross ? 0.68 : 0.95, // Lider: 1 ganz offen
    blick: [0, 0, 1], // Richtung der Pupillen
    zwick: 0,
    lebe(dt, zeit) {
      const k = Math.min(1, dt * 14),
        lauf = Math.min(1, Math.abs(u.tempo)),
        takt = zeit * (gross ? 11 : 21);
      leib.position.y = Math.abs(Math.sin(takt)) * 0.05 * lauf + Math.sin(zeit * 2 + (gross ? 1 : 0)) * 0.008;
      bein.forEach(({ a, v, i }) => (a.rotation.z = lauf * Math.sin(takt + i * 2.1 + (v > 0 ? PI : 0)) * 0.38));
      arm.forEach((x, i) => {
        const z = HALT[u.halt[i]];
        h[i][0] = misch(h[i][0], z[0], k);
        h[i][1] = misch(h[i][1], z[1], k);
        const w = Math.sin(zeit * 1.7 + i * 2) * 0.05 + (u.halt[i] === "froh" ? Math.sin(zeit * 12 + i * PI) * 0.25 : 0);
        x.s.rotation.z = x.v * (h[i][0] + w);
        x.e.rotation.z = x.v * -(0.35 - h[i][1] * 0.5) + x.v * w;
        x.backe.rotation.z = x.v * (0.15 + 0.22 * Math.max(0, Math.sin(zeit * (u.zwick ? 16 : 1.3) + i)));
      });
      lidZeit -= dt;
      if (lidZeit < -0.12) lidZeit = 1.5 + Math.random() * 3;
      const auf = lidZeit < 0 ? 0 : u.auf;
      for (const a of augen) {
        a.pupille.rotation.y = misch(a.pupille.rotation.y, Math.max(-0.9, Math.min(0.9, u.blick[0])), k);
        a.pupille.rotation.x = misch(a.pupille.rotation.x, -Math.max(-0.5, Math.min(0.8, u.blick[1])), k);
        a.lid.rotation.x = misch(a.lid.rotation.x, 1.2 - auf * 2.2, Math.min(1, dt * 26));
      }
    },
  };
  g.userData = u;
  return g;
}

// ---------- Möwe, etwa 0,5 hoch ----------
export function baueMoewe() {
  const g = new THREE.Group(),
    leib = gruppe(g, [0, 0.13, 0]);
  teil(
    new Bau()
      .kugel(0.17, 0xfdfbf5, { p: [0, 0.14, 0], s: [0.8, 0.85, 1.25], r: [-0.35, 0, 0], n: 24, m: 18 })
      .kugel(0.13, 0x9fb0ba, { p: [-0.09, 0.15, -0.06], s: [0.45, 0.72, 1.5], r: [-0.3, 0.12, 0], n: 18, m: 14 })
      .kugel(0.13, 0x9fb0ba, { p: [0.09, 0.15, -0.06], s: [0.45, 0.72, 1.5], r: [-0.3, -0.12, 0], n: 18, m: 14 })
      .kugel(0.06, 0x2d3440, { p: [0, 0.08, -0.27], s: [0.8, 0.4, 1.6], r: [-0.25, 0, 0], n: 14, m: 10 })
      .stange([-0.04, 0.03, 0.02], [-0.04, -0.13, 0.03], 0.012, 0xe8963a, { n: 6 })
      .stange([0.04, 0.03, 0.02], [0.04, -0.13, 0.03], 0.012, 0xe8963a, { n: 6 }),
    leib,
  );
  const kopf = gruppe(leib, [0, 0.33, 0.12]);
  teil(
    new Bau()
      .kugel(0.105, 0xfdfbf5, { n: 22, m: 16 })
      .rolle(0.004, 0.034, 0.13, 0xf0a63c, { p: [0, -0.02, 0.15], r: [PI / 2 + 0.12, 0, 0], n: 12 })
      .kugel(0.02, DUNKEL, { p: [-0.062, 0.025, 0.075], n: 10, m: 8 })
      .kugel(0.02, DUNKEL, { p: [0.062, 0.025, 0.075], n: 10, m: 8 }),
    kopf,
  );
  g.userData = { kopf, leib };
  return g;
}

// ---------- Ball ----------
export const BALL = 0.21;
export function baueBall() {
  const g = new THREE.Group(),
    farben = [0xfff3d6, 0xf2b23a, 0x2f7fb8].map((f) => new THREE.Color(f)),
    b = new Bau().kugel(
      BALL,
      (c, x, y, z) => {
        const w = Math.atan2(z, x) / (PI * 2) + 0.5;
        c.copy(farben[Math.floor(w * 6 + 1e-4) % 3]);
        if (Math.abs(y) > BALL * 0.93) c.copy(farben[0]);
      },
      { n: 36, m: 24 },
    ),
    m = b.netz();
  g.add(m);
  g.userData.kugel = m;
  return g;
}
