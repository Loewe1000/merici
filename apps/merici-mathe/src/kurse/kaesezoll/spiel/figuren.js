// Die vier Zollhunde und die Krake, die Koffer aufmacht. Alle sitzen mit dem Gesicht nach vorn (+z) am Band.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const DUNKEL = 0x2b2320,
  WEISS = 0xfdf8ee;
export const NAME = { bello: "Bello", mimi: "Mimi", otto: "Otto", rosi: "Rosi" };

const ART = {
  bello: { fell: 0xf6ead7, fleck: 0xa9622f, schnauze: 0xfff7ea, ohr: 0x7d4422, band: 0xc8402f, gross: 1, ton: 260 },
  mimi: { fell: 0xf0c793, fleck: 0xe0a765, schnauze: 0xfce9cf, ohr: 0xd9985a, band: 0x2f9a92, gross: 0.8, ton: 620 },
  otto: { fell: 0x8d7f78, fleck: 0x6d605b, schnauze: 0xd8cabd, ohr: 0x5a4e4a, band: 0x3c5a9a, gross: 1.06, ton: 130 },
  rosi: { fell: 0xe9a3a4, fleck: 0xd98a8f, schnauze: 0xfbd9d3, ohr: 0xd67f86, band: 0x6f4a8f, gross: 1, ton: 400 },
};
export const TON = Object.fromEntries(Object.entries(ART).map(([n, a]) => [n, a.ton]));

function auge(b, x, y, z, r) {
  b.kugel(r, WEISS, { p: [x, y, z], s: [1, 1.12, 0.6] });
  b.kugel(r * 0.66, DUNKEL, { p: [x * 0.94, y - r * 0.06, z + r * 0.36], s: [1, 1.1, 0.55] });
  b.kugel(r * 0.24, 0xffffff, { p: [x * 0.94 + r * 0.24, y + r * 0.3, z + r * 0.72], n: 8, m: 6 });
}
/** Locken aus kleinen Kugeln auf einem Ball */
function locken(b, mitte, r, farbe, n = 26, dick = 0.36) {
  for (let i = 0; i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n,
      w = i * 2.39996,
      q = Math.sqrt(1 - h * h);
    b.kugel(r * dick, farbe, { p: [mitte[0] + Math.cos(w) * q * r * 0.82, mitte[1] + h * r * 0.82, mitte[2] + Math.sin(w) * q * r * 0.82], n: 9,
      m: 7 });
  }
  b.kugel(r * 0.86, farbe, { p: mitte });
}

/** Ein Hund: { g, name, belle(), still(), tick(dt, zeit), setze(sofort) } */
export function baueHund(name) {
  const a = ART[name],
    g = new THREE.Group(),
    innen = new THREE.Group(),
    kopf = new THREE.Group(),
    kiefer = new THREE.Group(),
    schwanz = new THREE.Group(),
    ohren = [new THREE.Group(), new THREE.Group()],
    rumpf = new Bau(),
    k = new Bau(),
    u = new Bau();
  // Rumpf, sitzend
  rumpf.kugel(0.44, a.fell, { p: [0, 0.5, -0.12], s: [0.95, 1.05, 0.9], oben: a.fell });
  rumpf.kugel(0.36, a.fell, { p: [0, 0.78, 0.0], s: [0.92, 0.95, 0.82] });
  rumpf.kugel(0.28, a.schnauze, { p: [0, 0.62, 0.17], s: [0.9, 1.25, 0.62] });
  for (const s of [-1, 1]) {
    rumpf.kugel(0.27, a.fleck, { p: [0.3 * s, 0.27, -0.06], s: [0.8, 1, 1.15] });
    rumpf.kugel(0.13, a.schnauze, { p: [0.34 * s, 0.08, 0.24], s: [1, 0.62, 1.5] });
    rumpf.stange([0.17 * s, 0.6, 0.18], [0.17 * s, 0.1, 0.34], 0.1, a.fell, { r2: 0.11, n: 12 });
    rumpf.kugel(0.13, a.schnauze, { p: [0.17 * s, 0.08, 0.4], s: [1, 0.66, 1.25] });
  }
  if (name === "bello") rumpf.kugel(0.37, a.fleck, { p: [0, 0.68, -0.2], s: [1, 1.05, 0.8] });
  if (name === "rosi") {
    locken(rumpf, [0, 0.78, 0.02], 0.36, a.fell, 24, 0.3);
    for (const s of [-1, 1]) locken(rumpf, [0.17 * s, 0.2, 0.36], 0.14, a.fleck, 12, 0.4);
  }
  // Halsband mit Marke
  rumpf.ring(0.27, 0.055, a.band, { p: [0, 1.0, 0.05], r: [Math.PI / 2 - 0.22, 0, 0], n: 26 });
  rumpf.kugel(0.075, 0xf2c14e, { p: [0, 0.9, 0.33], s: [1, 1, 0.5] });
  innen.add(rumpf.netz());
  // Schwanz
  const sw = new Bau();
  if (name === "rosi") (sw.stange([0, 0, 0], [0, 0.34, -0.12], 0.05, a.fell), locken(sw, [0, 0.42, -0.14], 0.13, a.fell, 14, 0.42));
  else sw.stange([0, 0, 0], [0, 0.42, -0.16], 0.075, a.fell, { r2: 0.05, n: 10 }).kugel(0.06, name === "bello" ? WEISS : a.fleck,
    { p: [0, 0.43, -0.165] });
  schwanz.add(sw.netz());
  schwanz.position.set(0.12, 0.3, -0.5);
  innen.add(schwanz);
  // Kopf
  const breit = name === "mimi" ? 0.37 : name === "otto" ? 0.42 : 0.39;
  k.kugel(breit, a.fell, { p: [0, 0, 0], s: [1.02, 0.95, 0.95], n: 24, m: 18 });
  if (name === "bello") for (const s of [-1, 1]) k.kugel(0.3, a.fleck, { p: [0.17 * s, 0.09, -0.02], s: [0.95, 1.04, 1.14], n: 20, m: 14 });
  if (name === "otto") k.kugel(0.36, a.fleck, { p: [0, 0.1, -0.06], s: [1.1, 0.95, 1], n: 20, m: 14 });
  if (name === "mimi") k.kugel(0.2, a.schnauze, { p: [0, 0.14, 0.2], s: [0.55, 1.2, 0.9] });
  const lang = name === "mimi" ? 0.13 : name === "otto" ? 0.2 : 0.21,
    vorn = 0.26 + lang * 0.55;
  k.kugel(lang, a.schnauze, { p: [0, -0.1, vorn], s: [1.12, 0.78, 1.15], n: 20, m: 14 });
  if (name === "otto") for (const s of [-1, 1]) k.kugel(0.17, a.schnauze, { p: [0.13 * s, -0.19, 0.31], s: [0.95, 1.05, 0.9] });
  k.kugel(name === "mimi" ? 0.055 : 0.082, DUNKEL, { p: [0, -0.015, vorn + lang * 1.02], s: [1.25, 0.85, 0.8] });
  k.kugel(0.02, 0xffffff, { p: [0.025, 0.02, vorn + lang * 1.02 + 0.05], n: 6, m: 5 });
  const ar = name === "mimi" ? 0.125 : 0.092,
    ax = name === "mimi" ? 0.185 : 0.155,
    ay = name === "mimi" ? 0.05 : 0.1,
    az = name === "mimi" ? 0.285 : 0.315;
  for (const s of [-1, 1]) auge(k, ax * s, ay, az, ar);
  // Lider: schließen beim Blinzeln, bei Otto hängen sie immer
  const lid = new THREE.Group(),
    l = new Bau();
  for (const s of [-1, 1]) l.dazu(new THREE.SphereGeometry(ar * 1.14, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    name === "bello" || name === "otto" ? a.fleck : a.fell, { p: [ax * s, 0, 0], s: [1, 1.12, 0.78] });
  lid.add(l.netz({ schatten: false }));
  lid.position.set(0, ay, az + 0.012);
  kopf.add(lid);
  const hang = name === "otto" ? -0.22 : -1.25; // Drehung der Lider: offen
  // Ohren
  ohren.forEach((o, i) => {
    const s = i ? 1 : -1,
      b = new Bau();
    if (name === "mimi") {
      b.dazu(new THREE.ConeGeometry(0.2, 0.52, 18), a.ohr, { p: [0, 0.22, 0], s: [1, 1, 0.42] });
      b.dazu(new THREE.ConeGeometry(0.13, 0.38, 18), 0xf3a79a, { p: [0, 0.19, 0.055], s: [1, 1, 0.4] });
      o.position.set(0.23 * s, 0.24, -0.02);
      o.rotation.z = -0.42 * s;
    } else if (name === "rosi") {
      locken(b, [0, -0.2, 0], 0.17, a.ohr, 18, 0.42);
      o.position.set(0.39 * s, 0.1, -0.02);
    } else {
      const lg = name === "otto" ? 0.62 : 0.5;
      b.kugel(0.17, a.ohr, { p: [0, -lg * 0.46, 0], s: [0.42, (lg / 0.34) * 1.02, 0.95], n: 18, m: 14 });
      o.position.set(0.36 * s, 0.17, -0.02);
      o.rotation.z = (name === "otto" ? 0.1 : 0.2) * s;
    }
    o.userData.z = o.rotation.z;
    o.add(b.netz());
    kopf.add(o);
  });
  if (name === "rosi") locken(k, [0, 0.36, -0.04], 0.24, a.fell, 24, 0.36);
  if (name === "otto") {
    // Schlafmütze
    k.dazu(new THREE.ConeGeometry(0.3, 0.42, 20), 0x3c5a9a, { p: [0.05, 0.46, -0.06], r: [-0.12, 0, -0.32] });
    k.ring(0.285, 0.06, WEISS, { p: [0.0, 0.28, -0.04], r: [Math.PI / 2 - 0.12, -0.3, 0], n: 26 });
    k.stange([0.14, 0.64, -0.08], [0.36, 0.54, -0.04], 0.07, 0x3c5a9a, { r2: 0.04 });
    k.kugel(0.075, WEISS, { p: [0.4, 0.5, -0.03] });
  }
  kopf.add(k.netz());
  // Unterkiefer mit Zunge
  u.kugel(lang * 0.82, a.schnauze, { p: [0, -0.02, lang * 0.62], s: [1, 0.42, 1.2] });
  u.kugel(lang * 0.5, 0xd9566a, { p: [0, 0.035, lang * 0.8], s: [1, 0.35, 1.35] });
  if (name === "rosi") u.kugel(0.075, 0xe0637a, { p: [0.05, -0.05, lang * 1.55], s: [1, 1.7, 0.5] });
  kiefer.add(u.netz());
  kiefer.position.set(0, -0.2, 0.24);
  kopf.add(kiefer);
  kopf.position.set(0, 1.26, 0.12);
  innen.add(kopf);
  innen.scale.setScalar(a.gross);
  g.add(innen);

  let bell = 0,
    blink = 2 + Math.random() * 3,
    ruhe = 0,
    freude = 0;
  const h = {
    g,
    name,
    /** Schnauze in Weltkoordinaten, dort kommt das Bellen heraus */
    schnauze: () => kopf.localToWorld(new THREE.Vector3(0, -0.05, vorn + lang)),
    belle: () => (bell = 1),
    /** ganz still, weil es interessant riecht */
    staune: () => (ruhe = 1),
    freu: (x = 1) => (freude = x),
    tick(dt, t) {
      bell = Math.max(0, bell - dt * 5.5);
      ruhe = Math.max(0, ruhe - dt * 1.6);
      freude = Math.max(0, freude - dt * 0.35);
      const schub = Math.sin(Math.min(1, bell) * Math.PI),
        zitter = name === "mimi" ? Math.sin(t * 47) * 0.006 : 0,
        atem = Math.sin(t * (name === "otto" ? 1.3 : 2.4) + a.ton) * 0.012;
      innen.scale.set(a.gross * (1 - atem * 0.5), a.gross * (1 + atem + schub * 0.04), a.gross);
      innen.position.set(zitter, Math.abs(Math.sin(t * 9)) * 0.16 * Math.min(1, freude * 2) + schub * 0.05, 0);
      kopf.rotation.x = 0.16 - schub * 0.34 + ruhe * 0.2 + (name === "otto" ? 0.1 + Math.sin(t * 0.9) * 0.05 : Math.sin(t * 1.1 + a.ton) * 0.03);
      kopf.rotation.y = Math.sin(t * 0.7 + a.ton) * 0.1 * (1 - bell);
      kopf.position.z = 0.12 + schub * 0.1;
      kiefer.rotation.x = 0.06 + schub * 0.75 + (name === "rosi" ? 0.12 + ruhe * 0.25 : 0) + freude * 0.2;
      schwanz.rotation.z = Math.sin(t * (6 + freude * 10)) * (name === "otto" ? 0.08 : 0.3 + ruhe * 0.4);
      ohren.forEach((o, i) => (o.rotation.z = o.userData.z + (i ? 1 : -1) * schub * (name === "mimi" ? -0.2 : 0.55)));
      if ((blink -= dt) < 0) blink = 2.4 + Math.random() * 3.5;
      const zu = blink < 0.14 ? 1 : 0;
      lid.rotation.x = zu ? 0.95 : hang - schub * (name === "otto" ? 0.5 : 0);
      lid.visible = zu === 1 || name === "otto";
    },
  };
  h.tick(0, 0);
  return h;
}

const KRAKE = 0xd9604f,
  KRAKE_HELL = 0xf08f74;
/** Fangarm als Röhre, die dünner wird, mit hellen Saugnäpfen */
function arm(b, punkte, dick, spitz = 0.35) {
  const kurve = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p))),
    N = 22,
    geo = new THREE.TubeGeometry(kurve, N, dick, 9, false),
    pos = geo.attributes.position,
    m = new THREE.Vector3(),
    q = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    kurve.getPointAt(i / N, m);
    const f = 1 - (1 - spitz) * (i / N);
    for (let j = 0; j <= 9; j++) {
      const n = i * 10 + j;
      q.fromBufferAttribute(pos, n).sub(m).multiplyScalar(f).add(m);
      pos.setXYZ(n, q.x, q.y, q.z);
    }
  }
  geo.computeVertexNormals();
  b.dazu(geo, KRAKE);
  kurve.getPointAt(1, m);
  b.kugel(dick * spitz, KRAKE, { p: m.toArray(), n: 10, m: 8 });
}
/** Krake im Bottich hinter dem Band: { g, wach(ja, sofort), greif(), tick } */
export function baueKrake() {
  const g = new THREE.Group(),
    tier = new THREE.Group(),
    arme = [new THREE.Group(), new THREE.Group()],
    fass = new Bau(),
    t = new Bau();
  // Bottich
  for (let i = 0; i < 16; i++) {
    const w = (i / 16) * Math.PI * 2;
    fass.kasten(0.265, 0.74, 0.07, i % 2 ? 0x9b6b3f : 0x8a5c34, { p: [Math.sin(w) * 0.62, 0.37, Math.cos(w) * 0.62], r: [0, w, 0] });
  }
  for (const y of [0.16, 0.58]) fass.ring(0.665, 0.035, 0x5b6468, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], n: 30 });
  fass.rolle(0.585, 0.585, 0.02, 0x2f7f8c, { p: [0, 0.6, 0], n: 26 });
  g.add(fass.netz());
  // Kopf
  t.kugel(0.47, KRAKE, { p: [0, 0.62, -0.06], s: [1, 1.12, 0.95], n: 26, m: 20 });
  t.kugel(0.4, KRAKE, { p: [0, 0.24, 0], s: [1.08, 0.7, 1], n: 20, m: 14 });
  for (const [x, y, r] of [[-0.3, 0.86, 0.06], [0.33, 0.78, 0.05], [0.24, 0.92, 0.04]]) t.kugel(r, KRAKE_HELL,
    { p: [x, y, 0.25], s: [1, 1, 0.4], n: 10, m: 8 });
  for (const s of [-1, 1]) {
    t.kugel(0.15, KRAKE, { p: [0.2 * s, 0.52, 0.3], s: [1, 1.05, 0.8] });
    auge(t, 0.2 * s, 0.53, 0.385, 0.115);
  }
  t.ring(0.09, 0.022, 0x8c2f2a, { p: [0, 0.33, 0.395], r: [0.2, 0, Math.PI], bogen: Math.PI, n: 12 });
  // Dienstmütze
  t.rolle(0.34, 0.31, 0.15, 0x24395c, { p: [0, 1.08, -0.05], r: [0.12, 0, 0], n: 24 });
  t.rolle(0.42, 0.36, 0.12, 0x2c466f, { p: [0, 1.2, -0.07], r: [0.12, 0, 0], n: 24 });
  t.dazu(new THREE.SphereGeometry(0.33, 20, 8, 0, Math.PI, 0, Math.PI / 2), 0x18263e, { p: [0, 1.0, 0.02], s: [1, 0.28, 1.3] });
  t.kugel(0.065, 0xf2c14e, { p: [0, 1.12, 0.28], s: [1, 1, 0.5] });
  // ruhende Arme über dem Rand
  for (const s of [-1, 1]) arm(t, [[0.3 * s, 0.2, 0.1], [0.62 * s, 0.3, 0.1], [0.84 * s, 0.06, 0.16], [0.86 * s, -0.24, 0.2],
    [0.98 * s, -0.28, 0.24]], 0.1);
  tier.add(t.netz());
  arme.forEach((a, i) => {
    const s = i ? 1 : -1,
      b = new Bau();
    arm(b, [[0, 0, 0], [0.12 * s, 0.3, 0.3], [0.12 * s, 0.34, 0.72], [0.02 * s, 0.08, 1.02], [-0.1 * s, 0.05, 1.16]], 0.115);
    for (const f of [0.35, 0.55, 0.75]) b.kugel(0.035, KRAKE_HELL, { p: [0.12 * s, 0.2 - f * 0.1, 0.3 + f * 0.7], n: 8, m: 6 });
    a.position.set(0.26 * s, 0.26, 0.24);
    a.add(b.netz());
    tier.add(a);
  });
  tier.position.y = 0.5;
  g.add(tier);
  let da = 0,
    soll = 0,
    griff = 0,
    seite = 0,
    freude = 0;
  const kr = {
    g,
    wach(ja, sofort = false) {
      soll = ja ? 1 : 0;
      if (sofort) da = soll;
    },
    istWach: () => soll === 1,
    greif() {
      griff = 1;
      seite = 1 - seite;
    },
    freu: () => (freude = 1),
    tick(dt, z) {
      da += Math.sign(soll - da) * Math.min(Math.abs(soll - da), dt * 3.2);
      griff = Math.max(0, griff - dt * 5);
      freude = Math.max(0, freude - dt * 0.4);
      const k = da * da * (3 - 2 * da);
      // schlafend ist nur die Mütze über dem Rand zu sehen
      tier.position.y = -0.1 + 0.6 * k + Math.sin(z * 2 + g.position.x) * 0.018 + Math.abs(Math.sin(z * 8)) * 0.12 * freude;
      tier.scale.setScalar(0.72 + 0.28 * k);
      arme.forEach((a, i) => {
        const g2 = i === seite ? Math.sin(griff * Math.PI) : 0;
        a.rotation.x = -0.55 * g2 + Math.sin(z * 1.8 + i * 2) * 0.05 - freude * 0.8;
        a.scale.setScalar(Math.max(0.01, (k - 0.3) / 0.7));
        a.visible = k > 0.3;
      });
    },
  };
  kr.tick(0, 0);
  return kr;
}
