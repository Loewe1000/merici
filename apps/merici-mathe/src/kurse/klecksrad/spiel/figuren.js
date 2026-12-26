// Hamster (läuft nach +x), Katze und Gans (schlafen auf Decken, schauen nach +z). Unterseite bei y = 0, Längen in Metern.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { KURVE } from "../../spielwerk/welt.js";

const PI = Math.PI,
  DUNKEL = 0x211a1c,
  WEISS = 0xffffff,
  misch = (a, b, k) => a + (b - a) * k,
  stufe = THREE.MathUtils.smoothstep;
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
const verlauf = (liste) => {
  const f = liste.map(([wo, farbe]) => [wo, new THREE.Color(farbe)]);
  return (c, x, y) => {
    c.copy(f[0][1]);
    for (let i = 1; i < f.length; i++) c.lerp(f[i][1], stufe(y, f[i - 1][0], f[i][0]));
  };
};

// ---------- Hamster: etwa 0,65 lang, 0,5 hoch ----------
const PELZ = 0xc9743a,
  PELZ_TIEF = 0x96502a,
  CREME = 0xf8e6c6,
  LEDER = 0x4a3a35;
export function baueHamster() {
  const g = new THREE.Group(),
    dreh = gruppe(g),
    leib = gruppe(dreh, [0, 0.235, 0]);
  teil(
    new Bau()
      .kugel(0.205, verlauf([[-0.13, CREME], [-0.02, PELZ], [0.2, PELZ_TIEF]]), { p: [-0.07, 0.015, 0], s: [1.3, 1, 0.98], n: 36, m: 26 })
      .kugel(0.036, 0xe9a58e, { p: [-0.335, -0.005, 0], n: 14, m: 10 }),
    leib,
  );
  const kopf = gruppe(leib, [0.185, 0.075, 0]);
  teil(
    new Bau()
      .kugel(0.152, verlauf([[-0.1, CREME], [0, PELZ], [0.15, PELZ]]), { p: [0, 0.01, 0], s: [1.05, 0.98, 1.08], n: 34, m: 26 })
      .kugel(0.082, CREME, { p: [0.062, -0.048, 0.078], s: [1, 0.88, 1], n: 24, m: 18 })
      .kugel(0.082, CREME, { p: [0.062, -0.048, -0.078], s: [1, 0.88, 1], n: 24, m: 18 })
      .kugel(0.052, CREME, { p: [0.13, -0.012, 0], s: [1, 0.8, 1.1], n: 20, m: 14 })
      .kugel(0.019, 0xe0705f, { p: [0.18, 0.012, 0], s: [0.8, 0.8, 1.2], n: 14, m: 10 })
      .kasten(0.016, 0.034, 0.034, 0xfffdf4, { p: [0.146, -0.045, 0] }),
    kopf,
  );
  // Lederkappe mit Brille
  teil(
    new Bau()
      .kugel(0.163, LEDER, { p: [-0.018, 0.04, 0], s: [1.02, 0.92, 1.06], r: [0, 0, 0.28], n: 34, m: 20 })
      .ring(0.166, 0.014, 0x2f2523, { p: [-0.012, 0.062, 0], r: [PI / 2, 0.28, 0], n: 40, m: 8 }),
    kopf,
    [-0.014, 0.012, 0],
  );
  const brille = new Bau();
  for (const s of [-1, 1])
    brille
      .ring(0.04, 0.012, 0xd9a441, { p: [0.122, 0.118, s * 0.052], r: [0, PI / 2 - s * 0.35, 0], n: 22, m: 8 })
      .kugel(0.037, 0x9fd3dc, { p: [0.12, 0.118, s * 0.052], s: [0.5, 1, 1], r: [0, -s * 0.35, 0], n: 18, m: 12 });
  teil(brille, kopf);
  const ohren = [-1, 1].map((s) => {
    const o = gruppe(kopf, [-0.045, 0.135, s * 0.115]);
    teil(
      new Bau()
        .kugel(0.05, PELZ_TIEF, { p: [0, 0.018, 0], s: [0.45, 1, 1], n: 18, m: 12 })
        .kugel(0.034, 0xe9a58e, { p: [0.014, 0.018, 0], s: [0.4, 1, 1], n: 16, m: 10 }),
      o,
    );
    o.rotation.x = s * 0.5;
    return o;
  });
  const gesicht = {};
  const miene = (name, tu) => {
    const b = new Bau();
    for (const s of [-1, 1]) tu(b, s);
    gesicht[name] = teil(b, kopf, [0, 0, 0], { schatten: false });
    gesicht[name].visible = false;
  };
  miene("wach", (b, s) =>
    b
      .kugel(0.033, DUNKEL, { p: [0.116, 0.04, s * 0.088], s: [0.75, 1.08, 0.85], n: 20, m: 16 })
      .kugel(0.0105, WEISS, { p: [0.139, 0.054, s * 0.094], n: 10, m: 8 }),
  );
  miene("froh", (b, s) => b.ring(0.026, 0.0075, DUNKEL, { p: [0.13, 0.034, s * 0.09], r: [0, PI / 2 - s * 0.6, 0.2], bogen: PI - 0.4, n: 16, m: 6 }));
  miene("zu", (b, s) => b.ring(0.026, 0.0075, DUNKEL,
    { p: [0.13, 0.05, s * 0.09], r: [0, PI / 2 - s * 0.6, PI + 0.2], bogen: PI - 0.4, n: 16, m: 6 }));
  const beine = [
    [0.13, 0.1],
    [0.13, -0.1],
    [-0.17, 0.11],
    [-0.17, -0.11],
  ].map(([x, z], i) => {
    const b = gruppe(leib, [x, -0.1, z]);
    teil(
      new Bau()
        .kugel(i < 2 ? 0.05 : 0.075, i < 2 ? PELZ : PELZ_TIEF, { p: [0, -0.015, 0], s: [0.9, 1.1, 0.75], n: 18, m: 12 })
        .rolle(0.036, 0.03, 0.09, i < 2 ? PELZ : PELZ_TIEF, { p: [0.004, -0.07, 0], n: 16 })
        .kugel(0.038, 0xe9a58e, { p: [0.02, -0.112, 0], s: [1.35, 0.6, 0.95], n: 16, m: 10 }),
      b,
    );
    return b;
  });
  let schritt = 0,
    lid = 2,
    seite = 1;
  const u = {
    miene: "wach",
    tempo: 0,
    huepf: 0,
    /** 1 = nach rechts, −1 = nach links */
    richtung: 1,
    lebe(dt, zeit) {
      schritt += dt * Math.min(26, 7 + Math.abs(u.tempo) * 5) * (Math.abs(u.tempo) > 0.05 ? 1 : 0);
      const lauf = Math.min(1, Math.abs(u.tempo) / 1.5),
        s = Math.sin(schritt);
      seite = misch(seite, u.richtung, Math.min(1, dt * 14));
      dreh.rotation.y = (1 - seite) * -1.32 - 0.42 * seite; // dreht sich über die Seite zum Betrachter hin
      leib.position.y = 0.235 + lauf * Math.abs(s) * 0.022 + Math.sin(zeit * 2.1) * 0.003 + u.huepf;
      leib.rotation.z = lauf * Math.sin(schritt + 0.8) * 0.09;
      kopf.rotation.z = -leib.rotation.z * 0.8 + (1 - lauf) * Math.sin(zeit * 1.3) * 0.03;
      beine.forEach((b, i) => (b.rotation.z = lauf * Math.sin(schritt + (i < 2 ? 0 : 2.2) + (i % 2) * 0.7) * 0.95));
      ohren.forEach((o, i) => (o.rotation.z = -lauf * 0.35 + (i ? 0.05 : -0.05) * Math.sin(zeit * 1.7)));
      lid -= dt;
      if (lid < -0.12) lid = 1.8 + Math.random() * 3;
      const jetzt = lid < 0 && u.miene === "wach" ? "zu" : u.miene;
      for (const k in gesicht) gesicht[k].visible = k === jetzt;
    },
  };
  g.userData = u;
  return g;
}

/** Farbspritzer auf dem Fell, anfangs unsichtbar */
function flecken(eltern, orte) {
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.35 }),
    form = new THREE.SphereGeometry(1, 18, 12),
    alle = orte.map(([p, s, r]) => {
      const m = new THREE.Mesh(form, stoff);
      m.position.set(...p);
      m.scale.set(s[0], s[1] * 0.75, s[2]);
      m.rotation.set(...(r ?? [0, 0, 0]));
      eltern.add(m);
      return m;
    });
  const zeige = (farbe) => {
    if (farbe != null) stoff.color.set(farbe);
    alle.forEach((m) => (m.visible = farbe != null));
  };
  zeige(null);
  return zeige;
}

// ---------- Katze: weiß mit grauen Flecken, etwa 1,1 lang ----------
const KATZE = 0xf6f0e6,
  GRAU = 0x6c6a76;
export function baueKatze() {
  const g = new THREE.Group(),
    leib = gruppe(g);
  const fell = (c, x, y, z) => {
    c.set(KATZE);
    const f = Math.sin(x * 6.2 + 0.6) + Math.sin(z * 7 + 1.2) * 0.8 + y * 2.2;
    c.lerp(new THREE.Color(GRAU), stufe(f, 1.0, 1.12));
  };
  teil(
    new Bau()
      .kugel(0.36, fell, { p: [0.08, 0.235, -0.04], s: [1.32, 0.66, 1], n: 44, m: 30 })
      .kugel(0.2, KATZE, { p: [0.38, 0.17, 0.08], s: [1, 0.8, 1.1], n: 26, m: 18 })
      .kugel(0.075, KATZE, { p: [-0.1, 0.06, 0.36], s: [1.7, 0.75, 0.9], r: [0, 0.2, 0], n: 20, m: 14 })
      .kugel(0.075, KATZE, { p: [-0.42, 0.06, 0.3], s: [1.6, 0.75, 0.9], r: [0, -0.3, 0], n: 20, m: 14 }),
    leib,
  );
  const schwanz = gruppe(g, [0.46, 0.09, -0.02]),
    glieder = [];
  let an = schwanz;
  for (let i = 0; i < 20; i++) {
    const s = gruppe(an, i ? [0.038, 0, 0] : [0, 0, 0]);
    teil(new Bau().kugel(0.066 - i * 0.0012, i > 13 ? GRAU : KATZE, { p: [0.02, 0, 0], s: [1.1, 1, 1], n: 16, m: 12 }), s);
    glieder.push(s);
    an = s;
  }
  const kopf = gruppe(g, [-0.3, 0.235, 0.2]);
  teil(
    new Bau()
      .kugel(0.2, (c, x, y, z) => c.set(KATZE).lerp(new THREE.Color(GRAU), stufe(x + y * 0.7, 0.1, 0.12)), { s: [1.1, 0.9, 0.95], n: 34, m: 26 })
      .kugel(0.062, WEISS, { p: [-0.04, -0.055, 0.165], s: [1, 0.8, 0.8], n: 18, m: 12 })
      .kugel(0.062, WEISS, { p: [0.04, -0.055, 0.165], s: [1, 0.8, 0.8], n: 18, m: 12 })
      .kugel(0.021, 0xdd7f7a, { p: [0, -0.018, 0.212], s: [1.25, 0.8, 0.7], n: 14, m: 10 }),
    kopf,
  );
  const ohr = [-1, 1].map((s) => {
    const o = gruppe(kopf, [s * 0.125, 0.125, -0.01]);
    teil(
      new Bau()
        .rolle(0.004, 0.085, 0.16, s > 0 ? GRAU : KATZE, { p: [0, 0.055, 0], s: [1, 1, 0.55], n: 22 })
        .rolle(0.002, 0.052, 0.11, 0xe8a7a0, { p: [0, 0.042, 0.026], s: [1, 1, 0.5], n: 18 }),
      o,
    );
    o.rotation.z = -s * 0.28;
    return o;
  });
  const bart = new Bau();
  for (const s of [-1, 1]) for (const h of [0.02, -0.02]) bart.stange([s * 0.08, -0.05, 0.2], [s * 0.25, -0.05 + h * 2, 0.2], 0.004, 0xcfc6bb,
    { n: 5 });
  teil(bart, kopf, [0, 0, 0], { schatten: false });
  const gesicht = {};
  const miene = (name, tu) => {
    const b = new Bau();
    for (const s of [-1, 1]) tu(b, s);
    gesicht[name] = teil(b, kopf, [0, 0, 0], { schatten: false });
  };
  miene("schlaeft", (b, s) => b.ring(0.036, 0.0085, DUNKEL,
    { p: [s * 0.085, 0.045, 0.168], r: [0, s * 0.45, PI + 0.3], bogen: PI - 0.6, n: 16, m: 6 }));
  const auge = (b, s, hoch) =>
    b
      .kugel(0.046, 0xe3c94c, { p: [s * 0.085, 0.032, 0.155], s: [1, hoch, 0.7], n: 20, m: 16 })
      .kugel(0.026, DUNKEL, { p: [s * 0.085, 0.032, 0.176], s: [0.75, hoch * 1.15, 0.6], n: 16, m: 12 })
      .kugel(0.008, WEISS, { p: [s * 0.085 + 0.012, 0.032 + hoch * 0.016, 0.194], n: 8, m: 6 });
  miene("weit", (b, s) => auge(b, s, 1.15));
  miene("sauer", (b, s) => auge(b, s, 0.72).kugel(0.05, s > 0 ? GRAU : KATZE,
    { p: [s * 0.085, 0.074, 0.16], s: [1.15, 0.5, 0.75], r: [0, 0, s * 0.35], n: 16, m: 10 }));
  const farbig = flecken(g, [
    [[0.02, 0.4, 0.17], [0.13, 0.05, 0.1], [0.5, 0, -0.1]],
    [[0.26, 0.33, 0.24], [0.07, 0.035, 0.06], [0.7, 0, -0.3]],
    [[-0.16, 0.4, 0.08], [0.05, 0.03, 0.05], [0.4, 0, 0.3]],
    [[0.17, 0.2, 0.32], [0.05, 0.06, 0.03]],
  ]);
  let wach = 0,
    soll = 0;
  const u = {
    /** getroffen: hebt den Kopf, erst erschrocken, dann beleidigt */
    triff(farbe) {
      farbig(farbe);
      soll = 1;
      u.miene = "weit";
      u.bis = 0.9;
    },
    sauber() {
      farbig(null);
    },
    schlaf() {
      farbig(null);
      soll = 0;
      u.miene = "schlaeft";
    },
    miene: "schlaeft",
    bis: 0,
    kopf,
    lebe(dt, zeit) {
      wach += (soll - wach) * Math.min(1, dt * 11);
      if (soll && (u.bis -= dt) < 0) u.miene = "sauer";
      const atem = Math.sin(zeit * 1.7);
      leib.scale.set(1, 1 + atem * 0.018 * (1 - wach), 1);
      kopf.position.y = misch(0.2, 0.5, wach) + atem * 0.004;
      kopf.rotation.set(misch(0.3, 0, wach), misch(0.2, 0.25, wach), misch(0.22, u.miene === "sauer" ? 0.1 : 0, wach));
      ohr.forEach((o, i) => (o.rotation.z = -(i ? 1 : -1) * misch(0.28, u.miene === "sauer" ? 0.95 : 0.15, wach)));
      const schlag = soll ? Math.sin(zeit * 7) * 0.12 : Math.sin(zeit * 0.9) * 0.02;
      glieder.forEach((s, i) => (s.rotation.y = i ? misch(-0.07, 0.035, wach) + schlag * 0.3 : misch(-1.15, -0.2, wach)));
      glieder.forEach((s, i) => (s.rotation.z = misch(0, i ? 0.05 : 0.15, wach)));
      for (const k in gesicht) gesicht[k].visible = k === u.miene;
    },
  };
  g.userData = u;
  return g;
}

// ---------- Gans: sitzt mit dem Kopf im Gefieder ----------
export function baueGans() {
  const g = new THREE.Group(),
    leib = gruppe(g),
    W = 0xfdfbf5,
    SCHATTEN = 0xe3ded6,
    SCHNABEL = 0xe88a2a;
  teil(
    new Bau()
      .kugel(0.33, verlauf([[-0.3, SCHATTEN], [-0.05, W], [0.3, W]]), { p: [0.02, 0.27, 0], s: [1.4, 0.8, 0.95], n: 40, m: 28 })
      .kugel(0.2, W, { p: [-0.3, 0.27, 0], s: [1, 1.05, 0.95], n: 26, m: 20 })
      .kugel(0.13, W, { p: [0.47, 0.36, 0], s: [1.5, 0.6, 0.95], r: [0, 0, 0.45], n: 26, m: 18 }),
    leib,
  );
  for (const s of [-1, 1])
    teil(
      new Bau()
        .kugel(0.27, W, { p: [0.09, 0.31, s * 0.235], s: [1.25, 0.6, 0.35], r: [s * 0.12, 0, -0.06], n: 28, m: 18 })
        .kugel(0.2, SCHATTEN, { p: [0.25, 0.24, s * 0.25], s: [1.2, 0.42, 0.32], r: [0, 0, 0.05], n: 24, m: 14 }),
      leib,
    );
  // Hals aus Kugeln entlang einer Linie: zwei Haltungen
  const RUHE = [[-0.4, 0.36, 0], [-0.47, 0.5, 0.03], [-0.38, 0.62, 0.08], [-0.24, 0.63, 0.14], [-0.1, 0.57, 0.19]],
    HOCH = [[-0.42, 0.36, 0], [-0.52, 0.56, 0.02], [-0.5, 0.75, 0.04], [-0.46, 0.93, 0.06], [-0.48, 1.1, 0.09]],
    N = 46,
    perle = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshStandardMaterial({ color: W, roughness: 0.82 }), N);
  perle.castShadow = true;
  perle.frustumCulled = false;
  g.add(perle);
  const kopf = gruppe(g);
  teil(
    new Bau()
      .kugel(0.115, W, { s: [1.12, 0.98, 0.95], n: 28, m: 20 })
      .kugel(0.05, SCHNABEL, { p: [-0.1, 0.02, 0], s: [0.7, 1.05, 1.1], n: 18, m: 12 }),
    kopf,
  );
  const oben = teil(new Bau().rolle(0.022, 0.058, 0.17, SCHNABEL, { p: [-0.185, 0.005, 0], r: [0, 0, PI / 2], s: [0.65, 1, 1], n: 18 }), kopf),
    unten = gruppe(kopf, [-0.1, -0.03, 0]);
  teil(new Bau().rolle(0.018, 0.044, 0.14, 0xd1711d, { p: [-0.075, -0.004, 0], r: [0, 0, PI / 2], s: [0.4, 1, 1], n: 16 }), unten);
  const gesicht = {};
  const miene = (name, tu) => {
    const b = new Bau();
    for (const s of [-1, 1]) tu(b, s);
    gesicht[name] = teil(b, kopf, [0, 0, 0], { schatten: false });
  };
  miene("schlaeft", (b, s) => b.ring(0.024, 0.0065, DUNKEL,
    { p: [-0.045, 0.028, s * 0.104], r: [0, s > 0 ? 0 : PI, PI + 0.3], bogen: PI - 0.6, n: 14, m: 6 }));
  miene("weit", (b, s) => b.kugel(0.026, DUNKEL, { p: [-0.045, 0.034, s * 0.095], n: 16, m: 12 }).kugel(0.0085, WEISS,
    { p: [-0.052, 0.046, s * 0.117], n: 8, m: 6 }));
  miene("sauer", (b, s) =>
    b
      .kugel(0.024, DUNKEL, { p: [-0.045, 0.028, s * 0.096], s: [1, 0.75, 1], n: 16, m: 12 })
      .kugel(0.0075, WEISS, { p: [-0.052, 0.036, s * 0.117], n: 8, m: 6 })
      .stange([-0.085, 0.048, s * 0.1], [-0.005, 0.076, s * 0.108], 0.009, 0x8a7f78, { n: 6 }),
  );
  const farbig = flecken(g, [
    [[-0.08, 0.47, 0.2], [0.11, 0.05, 0.08], [0.8, 0, 0]],
    [[0.2, 0.42, 0.28], [0.08, 0.05, 0.05], [1, 0, -0.1]],
    [[-0.3, 0.34, 0.18], [0.05, 0.06, 0.03]],
    [[0.02, 0.24, 0.33], [0.05, 0.045, 0.02]],
  ]);
  const kurveA = new THREE.CatmullRomCurve3(RUHE.map((p) => new THREE.Vector3(...p))),
    kurveB = new THREE.CatmullRomCurve3(HOCH.map((p) => new THREE.Vector3(...p))),
    a = kurveA.getPoints(N - 1),
    b = kurveB.getPoints(N - 1),
    d = new THREE.Object3D(),
    p = new THREE.Vector3();
  let wach = 0,
    soll = 0;
  const u = {
    triff(farbe) {
      farbig(farbe);
      soll = 1;
      u.miene = "weit";
      u.bis = 0.7;
    },
    sauber() {
      farbig(null);
    },
    schlaf() {
      farbig(null);
      soll = 0;
      u.miene = "schlaeft";
    },
    miene: "schlaeft",
    bis: 0,
    lebe(dt, zeit) {
      wach += (soll - wach) * Math.min(1, dt * 10);
      if (soll && (u.bis -= dt) < 0) u.miene = "sauer";
      leib.scale.y = 1 + Math.sin(zeit * 1.5) * 0.014;
      const k = KURVE.sanft(Math.max(0, Math.min(1, wach)));
      for (let i = 0; i < N; i++) {
        p.lerpVectors(a[i], b[i], k);
        p.x += Math.sin(zeit * 3) * 0.012 * k * (i / N);
        d.position.copy(p);
        d.scale.setScalar(misch(0.125, 0.076, i / (N - 1)));
        d.updateMatrix();
        perle.setMatrixAt(i, d.matrix);
      }
      perle.instanceMatrix.needsUpdate = true;
      kopf.position.copy(p);
      kopf.position.y += 0.03;
      kopf.rotation.set(0, misch(2.7, 0.55, k), misch(0.25, u.miene === "sauer" ? 0.12 : 0, k)); // im Schlaf steckt der Schnabel im Gefieder
      unten.rotation.z = u.miene === "sauer" ? 0.3 + Math.sin(zeit * 9) * 0.12 : k * 0.12;
      oben.visible = true;
      for (const n in gesicht) gesicht[n].visible = n === u.miene;
    },
  };
  g.userData = u;
  return g;
}
