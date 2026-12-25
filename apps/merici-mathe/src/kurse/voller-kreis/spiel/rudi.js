// Rudi, der Rabe: Körper, Mimik, Flügel. Schaut nach +z, y = 0 sind die Zehen. Etwa 1,75 hoch.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";

const FEDER = 0x2c3350,
  FEDER_HELL = 0x46527e,
  FEDER_TIEF = 0x1d2238,
  SCHNABEL = 0xe9a13a,
  SCHNABEL_TIEF = 0xc67c22,
  STROH = 0xeccb7c,
  STROH_TIEF = 0xcfa54f,
  ROT = 0xcf4038,
  WEISS = 0xfffdf6,
  DUNKEL = 0x1a1720;
const seide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }),
  glanz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 });
const netz = (tu, m = seide, schatten = true) => {
  const b = new Bau();
  tu(b);
  const n = b.netz({ schatten });
  n.material = m;
  return n;
};
/** Feder: flache, spitz zulaufende Kapsel, zeigt nach unten */
const feder = (l, b) => {
  const g = new THREE.SphereGeometry(1, 12, 10),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      s = y < 0 ? 1 - 0.55 * y * y : 1;
    p.setXYZ(i, p.getX(i) * b * s, (y - 1) * (l / 2), p.getZ(i) * 0.05);
  }
  g.computeVertexNormals();
  return g;
};
/** Schnabelhälfte: Kegel, der sich nach vorn biegt */
function schnabel(l, r, biegung, platt) {
  const g = new THREE.ConeGeometry(r, l, 18, 8),
    p = g.attributes.position;
  g.translate(0, l / 2, 0);
  g.rotateX(Math.PI / 2);
  for (let i = 0; i < p.count; i++) {
    const k = p.getZ(i) / l;
    p.setY(i, p.getY(i) * platt - biegung * k * k * l);
  }
  g.computeVertexNormals();
  return g;
}

export function baueRudi() {
  const g = new THREE.Group(),
    rumpf = new THREE.Group(),
    kopf = new THREE.Group();
  g.add(rumpf);
  // Rumpf mit Brust, Schwanz und Halstuch
  rumpf.add(
    netz((b) => {
      b.dazu(new THREE.SphereGeometry(0.46, 28, 22), FEDER, { p: [0, 0.62, 0], s: [1, 1.12, 0.95], r: [0.18, 0, 0], oben: FEDER });
      b.dazu(new THREE.SphereGeometry(0.36, 24, 18), FEDER_HELL, { p: [0, 0.58, 0.17], s: [0.98, 1.12, 0.8], r: [0.12, 0, 0] });
      for (let i = -2; i <= 2; i++) b.dazu(feder(0.72, 0.12), i % 2 ? FEDER : FEDER_TIEF, { p: [i * 0.07, 0.48, -0.32], r: [0.85, 0, i * 0.2] });
      // kleine Brustfedern
      for (const [x, y] of [[-0.12, 0.66], [0.12, 0.66], [0, 0.52], [-0.2, 0.5], [0.2, 0.5]]) b.dazu(feder(0.15, 0.06), FEDER,
        { p: [x, y, 0.445 - x * x * 1.2 - (0.6 - y) ** 2], r: [-0.1, x * 1.4, 0] });
    }),
    netz((b) => {
      b.dazu(new THREE.TorusGeometry(0.27, 0.075, 12, 28), ROT, { p: [0, 1.0, 0.03], r: [Math.PI / 2 + 0.12, 0, 0] });
      b.dazu(new THREE.ConeGeometry(0.17, 0.28, 3), ROT, { p: [0, 0.86, 0.36], r: [Math.PI - 0.25, Math.PI, 0], s: [1.25, 1, 0.3] });
      for (const [x, y] of [[-0.07, 0.9], [0.06, 0.92], [0, 0.82]]) b.kugel(0.02, WEISS, { p: [x, y, 0.42 - (0.9 - y) * 0.2], s: [1, 1, 0.5] });
    }, stoff),
  );
  // Beine
  g.add(
    netz((b) => {
      for (const s of [-1, 1]) {
        b.stange([s * 0.16, 0.24, 0.02], [s * 0.18, 0.04, 0.04], 0.035, SCHNABEL_TIEF);
        for (const a of [-0.5, 0, 0.5, Math.PI]) b.stange([s * 0.18, 0.035, 0.04],
          [s * 0.18 + Math.sin(a) * 0.15, 0.025, 0.04 + Math.cos(a) * 0.16], 0.032, SCHNABEL_TIEF, { r2: 0.018 });
      }
    }, stoff),
  );
  // Flügel, Drehpunkt an der Schulter
  const fluegel = [-1, 1].map((s) => {
    const f = new THREE.Group();
    f.position.set(s * 0.38, 0.86, -0.02);
    f.add(
      netz((b) => {
        b.dazu(new THREE.SphereGeometry(0.2, 16, 12), FEDER, { p: [s * 0.03, -0.1, 0], s: [0.6, 1.1, 1] });
        for (let i = 0; i < 5; i++) b.dazu(feder(0.62 - i * 0.05, 0.1), i % 2 ? FEDER_HELL : FEDER,
          { p: [s * (0.055 - i * 0.004), 0, 0.12 - i * 0.075], r: [0.28 + i * 0.06, Math.PI / 2, 0] });
      }),
    );
    rumpf.add(f);
    return f;
  });
  // Kopf
  kopf.position.set(0, 1.08, 0.04);
  rumpf.add(kopf);
  kopf.add(
    netz((b) => {
      b.dazu(new THREE.SphereGeometry(0.36, 30, 24), FEDER, { p: [0, 0.2, 0], s: [1.06, 0.98, 1] });
      // Federschopf hinten und Wangen
      for (const s of [-1, 0, 1]) b.dazu(feder(0.26, 0.06), FEDER_TIEF, { p: [s * 0.1, 0.36, -0.27], r: [1.9, 0, s * 0.5] });
      for (const s of [-1, 1]) b.dazu(feder(0.2, 0.07), FEDER_HELL, { p: [s * 0.31, 0.16, 0.1], r: [0.2, s * 1.2, s * 0.5] });
    }),
  );
  const oben = netz((b) => b.dazu(schnabel(0.5, 0.155, 0.17, 0.86), SCHNABEL, { p: [0, 0.15, 0.27] })
    .kugel(0.017, SCHNABEL_TIEF, { p: [-0.06, 0.235, 0.41] }).kugel(0.017, SCHNABEL_TIEF, { p: [0.06, 0.235, 0.41] }), glanz),
    unten = new THREE.Group();
  unten.position.set(0, 0.1, 0.27);
  unten.add(netz((b) => b.dazu(schnabel(0.37, 0.125, 0.05, 0.5), SCHNABEL_TIEF)));
  kopf.add(oben, unten);
  // Augen
  const auge = { x: 0.155, y: 0.31, z: 0.255, r: 0.125 };
  kopf.add(netz((b) => [-1, 1].forEach((s) => b.kugel(auge.r, WEISS, { p: [s * auge.x, auge.y, auge.z], n: 22, m: 16, s: [1, 1.1, 0.8] })), glanz,
    false));
  const pupille = netz(
    (b) =>
      [-1, 1].forEach((s) => {
        b.kugel(0.068, DUNKEL, { p: [s * (auge.x - 0.012), auge.y, auge.z + 0.055], n: 18, m: 14 });
        b.kugel(0.022, WEISS, { p: [s * (auge.x - 0.012) + 0.026, auge.y + 0.034, auge.z + 0.112], n: 10, m: 8 });
      }),
    glanz,
    false,
  );
  kopf.add(pupille);
  const lider = [-1, 1].map((s) => {
    const l = netz((b) => b.dazu(new THREE.SphereGeometry(auge.r * 1.12, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), FEDER_HELL,
      { s: [1, 1.1, 0.9] }), seide, false);
    l.position.set(s * auge.x, auge.y, auge.z);
    kopf.add(l);
    return l;
  });
  const brauen = [-1, 1].map((s) => {
    const l = netz((b) => b.dazu(new THREE.CapsuleGeometry(0.024, 0.13, 4, 8), FEDER_TIEF, { r: [0, 0, Math.PI / 2] }), stoff, false);
    l.position.set(s * auge.x, auge.y + 0.165, auge.z + 0.07);
    kopf.add(l);
    return l;
  });
  // Strohhut
  const hut = netz((b) => {
    const krempe = new THREE.LatheGeometry([[0, 0.02], [0.25, 0.02], [0.42, -0.005], [0.5, -0.04], [0.5, -0.06], [0.42, -0.03],
      [0, -0.01]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
    b.dazu(krempe, STROH);
    b.dazu(new THREE.SphereGeometry(0.265, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), STROH, { s: [1, 0.82, 1], oben: 0xf6dd9c });
    b.rolle(0.268, 0.274, 0.075, ROT, { p: [0, 0.055, 0], n: 30 });
    b.dazu(new THREE.TorusGeometry(0.5, 0.018, 6, 40), STROH_TIEF, { p: [0, -0.05, 0], r: [Math.PI / 2, 0, 0] });
    // Gänseblümchen im Band
    for (let i = 0; i < 7; i++) b.kugel(0.032, WEISS,
      { p: [0.17 + Math.cos(i * 0.9) * 0.045, 0.075 + Math.sin(i * 0.9) * 0.045, 0.225], s: [1, 1, 0.4] });
    b.kugel(0.03, SCHNABEL, { p: [0.17, 0.075, 0.24], s: [1, 1, 0.6] });
  }, stoff);
  hut.position.set(0, 0.5, -0.06);
  hut.rotation.set(-0.24, 0, 0.1);
  kopf.add(hut);

  const LAUNEN = {
    ruhig: { lid: -0.75, neig: 0, braue: 0, hoch: 0, auf: 0 },
    denkt: { lid: -0.4, neig: 0.15, braue: 0.22, hoch: -0.01, auf: 0 },
    froh: { lid: -1.15, neig: 0, braue: -0.18, hoch: 0.012, auf: 0.42 },
    aerger: { lid: -0.15, neig: 0.42, braue: 0.42, hoch: -0.03, auf: 0.1 },
    staunt: { lid: -1.4, neig: 0, braue: -0.28, hoch: 0.018, auf: 0.2 },
  };
  let laune = "ruhig",
    zwinkert = 2,
    zu = 0,
    schlag = 0, // 0 = Flügel angelegt, 1 = fliegt
    flug = 0;
  const jetzt = { ...LAUNEN.ruhig },
    blick = { x: 0, y: 0 },
    soll = { x: 0, y: 0 };
  return {
    g,
    kopf,
    hut,
    laune: (l) => (laune = l),
    /** wohin er schaut: x nach rechts, y nach oben, je −1 bis 1 */
    schau: (x, y) => ((soll.x = x), (soll.y = y)),
    fliegt: (an) => (schlag = an ? 1 : 0),
    /** Schnabelspitze in Weltkoordinaten */
    spitze: (v = new THREE.Vector3()) => kopf.localToWorld(v.set(0, 0.08, 0.72)),
    tick(dt, zeit) {
      const k = 1 - Math.exp(-dt * 11);
      for (const n in jetzt) jetzt[n] += (LAUNEN[laune][n] - jetzt[n]) * k;
      blick.x += (soll.x - blick.x) * k;
      blick.y += (soll.y - blick.y) * k;
      flug += (schlag - flug) * (1 - Math.exp(-dt * 14));
      zwinkert -= dt;
      if (zwinkert < 0) ((zwinkert = 2 + Math.random() * 3.5), (zu = 1));
      zu = Math.max(0, zu - dt * 6);
      const lid = Math.sin(zu * Math.PI);
      lider.forEach((l, i) => l.rotation.set(jetzt.lid + (1.3 - jetzt.lid) * lid, 0, (i ? 1 : -1) * jetzt.neig));
      brauen.forEach((l, i) => ((l.rotation.z = (i ? 1 : -1) * jetzt.braue), (l.position.y = auge.y + 0.165 + jetzt.hoch)));
      pupille.position.set(blick.x * 0.045, blick.y * 0.035, 0);
      kopf.rotation.set(-blick.y * 0.28, blick.x * 0.62, 0);
      unten.rotation.x = jetzt.auf * (laune === "froh" ? 0.75 + 0.25 * Math.sin(zeit * 9) : 1);
      const atem = Math.sin(zeit * 2.1) * 0.012 * (1 - flug);
      rumpf.scale.set(1 - atem * 0.6, 1 + atem, 1 - atem * 0.6);
      rumpf.rotation.x = flug * 0.5;
      const auf = Math.sin(zeit * 26) * 0.75;
      fluegel.forEach((f, i) => f.rotation.set(0, 0, (i ? 1 : -1) * (0.1 + atem * 3 + flug * (1.35 + auf))));
    },
  };
}
