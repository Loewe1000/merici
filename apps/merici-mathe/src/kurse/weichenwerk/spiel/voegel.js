// Langhalsige Vögel mit gläsernem Hals: Der Hals fasst genau so viele Kugeln, wie der Vogel braucht. Dazu der Kauz, der schläft.
// Blick nach +z, Boden bei y = 0. Vögel stehen so, dass die Kugeln bei z = Z in den Schnabel fallen.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { KORB, LAGE, R, Z } from "./mass.js";

const kugel = (r, n = 28) => new THREE.SphereGeometry(r, n, Math.round(n * 0.75));
const matt = (farbe, rau = 0.6, mehr = {}) => new THREE.MeshStandardMaterial({ color: farbe, roughness: rau, ...mehr });
const misch = (a, b, k) => a + (b - a) * k;
const RUMPF = 1.03; // Unterkante des Halses

const ART = {
  flamingo: {
    leib: 0xf0849a,
    hell: 0xffc2c6,
    fluegel: 0xe2607f,
    spitze: 0x47323f,
    kopf: 0xf59aa9,
    bein: 0xe8788a,
    schnabel: 0xffd3a1,
    ende: 0x3b2a33,
    ring: 0xd99a2b,
  },
  kasuar: {
    leib: 0x33303f,
    hell: 0x4d485e,
    fluegel: 0x26242f,
    spitze: 0x1a1820,
    kopf: 0x2f86b7,
    bein: 0x8d8577,
    schnabel: 0xb9b09c,
    ende: 0x4a4540,
    ring: 0xd8553c,
  },
  strauss: {
    leib: 0x5b4238,
    hell: 0x7a5a4a,
    fluegel: 0x4b362e,
    spitze: 0xfaf1e2,
    kopf: 0xe3b9a0,
    bein: 0xd99c88,
    schnabel: 0xe59a5c,
    ende: 0xc97a45,
    ring: 0x2f7f86,
  },
  kranich: {
    leib: 0x93a3b0,
    hell: 0xd5dde2,
    fluegel: 0xf6f0e4,
    spitze: 0x8a4632,
    kopf: 0xf5efe6,
    bein: 0x4a4b55,
    schnabel: 0xe0a94a,
    ende: 0x6b5030,
    ring: 0xb03a4f,
  },
};
/** Gefieder: helle Brust, zum Rücken hin dunkler, feine Schuppen */
function feder(grund, hell) {
  const a = new THREE.Color(grund),
    b = new THREE.Color(hell);
  return (c, x, y, z) => {
    const reihe = Math.sin(y * 26 + Math.abs(Math.sin(x * 11)) * 2.6);
    c.copy(a)
      .lerp(b, Math.min(1, Math.max(0, z * 0.8 - y * 0.45 - 0.05)))
      .multiplyScalar(1 + (reihe > 0.55 ? -0.09 : 0.02));
  };
}
/** Schnabelhälfte: halber Trichter, am Kopf breit, zur Spitze (y) schmal. Innen roter Rachen, ringsum bleibt der Rand schnabelfarben */
function haelfte(art, vorn) {
  const g = new THREE.SphereGeometry(0.4, 26, 18, 0, Math.PI, 0.02, Math.PI / 2 - 0.02),
    p = g.attributes.position,
    farbe = new Float32Array(p.count * 3),
    tief = new Float32Array(p.count * 3),
    a = new THREE.Color(art.schnabel),
    b = new THREE.Color(art.ende),
    c = new THREE.Color(),
    schlund = new THREE.Color(0x7c1426),
    rand = new THREE.Color(0xd2404f),
    innenrand = new THREE.Color(art.schnabel).lerp(new THREE.Color(0xffffff), 0.15);
  for (let i = 0; i < p.count; i++) {
    // Halbkugel zu einem Löffel mit Spitze ziehen: y zeigt zur Spitze
    const y = p.getY(i) / 0.4,
      eng = (1 - y ** 2.2) ** 0.62,
      w = Math.hypot(p.getX(i), p.getZ(i)) || 1,
      kante = Math.abs(p.getX(i)) / w;
    p.setXYZ(i, (p.getX(i) / w) * eng * 0.36, y * 0.72, (p.getZ(i) / w) * eng * 0.27);
    c.copy(a).lerp(b, Math.min(1, Math.max(0, (y - 0.62) * 6)));
    farbe.set([c.r, c.g, c.b], i * 3);
    c.copy(schlund).lerp(rand, Math.min(1, Math.max(0, y * 1.1 - 0.1)) ** 1.2); // im Schlund dunkel, zur Spitze heller
    c.lerp(innenrand, Math.min(1, Math.max(0, (Math.max(kante, y + 0.04) - 0.84) * 16)));
    tief.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
  g.computeVertexNormals();
  const g2 = g.clone();
  g2.setAttribute("color", new THREE.BufferAttribute(tief, 3));
  const aussen = new THREE.Mesh(g, matt(0xffffff, 0.42, { vertexColors: true })),
    innen = new THREE.Mesh(g2, matt(0xffffff, 0.75, { side: THREE.BackSide, vertexColors: true }));
  aussen.castShadow = true;
  innen.scale.setScalar(0.985);
  const gruppe = new THREE.Group();
  gruppe.add(aussen, innen);
  if (vorn) {
    const zunge = new THREE.Mesh(kugel(0.13, 16), matt(0xf08d98, 0.45));
    zunge.scale.set(0.95, 1.9, 0.45);
    zunge.position.set(0, 0.24, 0.13);
    gruppe.add(zunge);
  } else gruppe.rotation.y = Math.PI;
  const gelenk = new THREE.Group();
  gelenk.add(gruppe);
  return gelenk;
}
function auge(eltern, x, y, z, r, lidfarbe, dreh) {
  const g = new THREE.Group(),
    kern = new THREE.Group(),
    dunkel = matt(0x1c1412, 0.12);
  g.position.set(x, y, z);
  g.rotation.y = dreh;
  const weiss = new THREE.Mesh(kugel(r, 20), matt(0xfffcf4, 0.25)),
    pupille = new THREE.Mesh(kugel(r * 0.58, 16), dunkel),
    glanz = new THREE.Mesh(kugel(r * 0.2, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  weiss.scale.z = 0.62;
  pupille.scale.z = 0.62;
  kern.add(weiss, pupille, glanz);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), matt(lidfarbe));
  const bogen = (hoch, vor) => {
    const p = Array.from({ length: 13 }, (_, i) => {
      const t = i / 6 - 1;
      return new THREE.Vector3(t * r * 0.95, hoch * (0.5 - t * t) * r * 0.85, r * vor - t * t * r * 0.3);
    });
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 14, r * 0.14, 6), matt(0x2a1a16));
  };
  const lacht = bogen(1, 0.6),
    zu = bogen(-0.6, 0.9);
  g.add(kern, lid, lacht, zu);
  eltern.add(g);
  return {
    g,
    setze(offen, froh = false, bx = 0, by = 0, weit = 0) {
      const geschlossen = offen < 0.08;
      kern.visible = !froh && !geschlossen;
      lid.visible = !froh && !geschlossen && offen < 0.97;
      lacht.visible = froh;
      zu.visible = !froh && geschlossen;
      lid.rotation.x = misch(1.3, -1, offen);
      lid.scale.set(1 + weit * 0.2, 1 + weit * 0.2, 0.76 + weit * 0.15);
      kern.scale.setScalar(1 + weit * 0.2);
      pupille.position.set(bx * r * 0.28, by * r * 0.28, r * 0.36);
      glanz.position.set(bx * r * 0.25 - r * 0.2, by * r * 0.25 + r * 0.24, r * 0.7);
    },
  };
}
const glas = () =>
  new THREE.MeshStandardMaterial({
    color: 0xd6eef0,
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    metalness: 0,
    envMapIntensity: 2.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

export function baueVogel(name, braucht) {
  const art = ART[name],
    g = new THREE.Group(),
    leib = new THREE.Group(),
    kopf = new THREE.Group(),
    hoch = Math.ceil(braucht / 5) * LAGE + 0.05,
    oben = RUMPF + hoch;
  g.add(leib);
  const F = feder(art.leib, art.hell),
    b = new Bau();
  // Rumpf mit Bürzel, Halsansatz, Beine
  b.dazu(kugel(0.62, 40), F, { p: [0, 0.68, Z - 0.06], s: [1.08, 0.8, 0.92] });
  b.dazu(new THREE.CylinderGeometry(0.33, 0.52, 0.3, 30), F, { p: [0, RUMPF - 0.12, Z] });
  b.dazu(new THREE.TorusGeometry(0.31, 0.055, 10, 34), art.ring, { p: [0, RUMPF + 0.02, Z], r: [Math.PI / 2, 0, 0] });
  if (name === "strauss" || name === "kranich")
    for (let i = 0; i < 9; i++) {
      // Schwanzfedern
      const w = (i / 8 - 0.5) * 2.2;
      b.dazu(kugel(0.2, 14), name === "strauss" ? art.spitze : art.leib, {
        p: [Math.sin(w) * 0.62, 0.86 + Math.cos(w) * 0.3, Z - 0.5],
        s: [0.7, 1.35, 0.5],
        r: [0, 0, -w],
      });
    }
  if (name === "kasuar")
    for (let i = 0; i < 26; i++) {
      // struppiges Gefieder
      const w = (i / 26) * Math.PI * 2;
      b.dazu(new THREE.ConeGeometry(0.1, 0.42, 6), i % 2 ? art.leib : art.hell, {
        p: [Math.cos(w) * 0.6, 0.5, Z - 0.06 + Math.sin(w) * 0.5],
        r: [Math.PI - Math.sin(w) * 0.25, 0, -Math.cos(w) * 0.25],
      });
    }
  if (name === "kasuar") for (const s of [-1, 1]) b.dazu(kugel(0.1, 14), art.ring, { p: [s * 0.09, RUMPF - 0.12, Z + 0.42], s: [0.85, 1.7, 0.6] });
  if (name === "flamingo") b.dazu(kugel(0.3, 18), art.fluegel, { p: [0, 0.86, Z - 0.6], s: [1.1, 0.8, 0.9] });
  for (const s of [-1, 1]) {
    b.rolle(0.045, 0.045, 0.36, art.bein, { p: [s * 0.2, 0.18, Z], n: 10 });
    for (const t of [-0.45, 0, 0.45])
      b.dazu(new THREE.CapsuleGeometry(0.036, 0.16, 4, 8), art.bein, {
        p: [s * 0.2 + Math.sin(t) * 0.11, 0.035, Z + 0.1 + Math.cos(t) * 0.02],
        r: [Math.PI / 2, 0, -t],
      });
  }
  leib.add(b.netz());
  // Flügel, drehen sich an der Schulter
  const fluegel = [-1, 1].map((s) => {
    const f = new Bau(),
      h = new THREE.Group();
    f.dazu(kugel(0.36, 24), art.fluegel, { p: [0, -0.2, 0], s: [0.34, 1, 0.95] });
    for (let i = 0; i < 3; i++)
      f.dazu(kugel(0.16, 16), i === 1 ? art.spitze : art.fluegel, { p: [0, -0.46 + i * 0.03, -0.2 + i * 0.19], s: [0.42, 1.25, 0.72] });
    const n = f.netz();
    h.add(n);
    h.position.set(s * 0.62, 0.92, Z);
    h.rotation.z = s * 0.14;
    leib.add(h);
    return h;
  });
  // Hals aus Glas
  const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, hoch, 36, 1, true), glas());
  rohr.position.set(0, RUMPF + hoch / 2, Z);
  rohr.renderOrder = 3;
  const reifen = new Bau();
  reifen.dazu(new THREE.TorusGeometry(0.3, 0.045, 10, 34), art.kopf, { p: [0, oben, Z], r: [Math.PI / 2, 0, 0] });
  const licht = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.022, hoch * 0.6, 4, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  licht.position.set(-0.19, RUMPF + hoch * 0.52, Z + 0.22);
  licht.renderOrder = 4;
  leib.add(rohr, licht, reifen.netz({ schatten: false }));
  // Kopf mit zwei Schnabelhälften, die nach oben aufgehen
  kopf.position.set(0, oben + 0.2, Z);
  leib.add(kopf);
  const k = new Bau();
  k.dazu(new THREE.SphereGeometry(0.4, 34, 22, 0, Math.PI * 2, 1.0, Math.PI - 1.0), art.kopf, { s: [1.02, 0.86, 0.96] });
  // Kopfschmuck: liegt beim Warten hinter dem Oberschnabel
  const d = new Bau(),
    schmuck = new THREE.Group();
  if (name === "kasuar") {
    d.dazu(kugel(0.26, 22), 0xc98a3c, { p: [0, 0.22, -0.34], s: [0.42, 1.2, 0.85], r: [-0.45, 0, 0] });
    k.dazu(new THREE.TorusGeometry(0.31, 0.06, 10, 30), art.ring, { p: [0, -0.27, 0], r: [Math.PI / 2, 0, 0] });
  }
  if (name === "kranich") {
    for (let i = 0; i < 17; i++) {
      const w = (i / 16 - 0.5) * 2.5;
      d.stange([Math.sin(w) * 0.12, 0.12, -0.32], [Math.sin(w) * 0.62, 0.16 + Math.cos(w) * 0.62, -0.46], 0.017, 0xe0a83a, { r2: 0.028, n: 6 });
      d.dazu(kugel(0.04, 8), 0xf3c862, { p: [Math.sin(w) * 0.63, 0.17 + Math.cos(w) * 0.63, -0.46] });
    }
    for (const s of [-1, 1]) k.dazu(kugel(0.13, 14), 0xc8394a, { p: [s * 0.3, -0.13, 0.2], s: [0.8, 0.9, 0.5], r: [0, s * 0.9, 0] });
  }
  if (name === "strauss")
    for (let i = 0; i < 9; i++) {
      const w = (i / 8 - 0.5) * 1.8;
      d.stange([Math.sin(w) * 0.2, 0.1, -0.3], [Math.sin(w) * 0.42, 0.42 + (i % 2) * 0.08, -0.4], 0.014, 0x5b4238, { n: 5 });
    }
  if (name === "flamingo") d.dazu(kugel(0.17, 16), art.fluegel, { p: [0, 0.16, -0.34], s: [0.9, 1.2, 0.7] });
  schmuck.add(d.netz());
  kopf.add(k.netz(), schmuck);
  // Der Schnabel sitzt für sich: offen zeigt er nach oben, satt klappt er zu und schwenkt nach vorn
  const schnabel = new THREE.Group(),
    vorn = haelfte(art, true),
    hinten = haelfte(art, false),
    kappe = new THREE.Mesh(new THREE.SphereGeometry(0.4, 30, 16, 0, Math.PI * 2, 0, 1.05), matt(art.kopf, 0.82));
  kappe.scale.set(1.015, 0.855, 0.955);
  kappe.castShadow = true;
  const schlund = new THREE.Mesh(new THREE.CircleGeometry(0.33, 30), matt(0x6e1222, 0.9));
  schlund.rotation.x = -Math.PI / 2;
  schlund.position.y = 0.1;
  const rachen = new THREE.Mesh(kugel(0.27, 22), new THREE.MeshBasicMaterial({ color: 0xa32537 })); // Rot zwischen den Schnabelhälften
  rachen.position.set(0, 0.07, 0.17);
  kopf.add(schlund, rachen);
  schnabel.add(vorn, hinten);
  kopf.add(schnabel, kappe);
  const augen = [-1, 1].map((s) => auge(kopf, s * 0.3, 0.02, 0.24, name === "strauss" ? 0.155 : 0.14, art.kopf, s * 0.55));
  if (name === "strauss")
    for (const s of [-1, 1]) {
      // Wimpern
      const w = new Bau();
      for (let i = 0; i < 4; i++)
        w.stange([(i - 1.5) * 0.06, 0.12, 0.05], [(i - 1.5) * 0.12, 0.24 - Math.abs(i - 1.5) * 0.02, 0.12], 0.012, 0x2a1a16, { n: 5 });
      augen[s < 0 ? 0 : 1].g.add(w.netz({ schatten: false }));
    }

  const v = {
    g,
    art: name,
    braucht,
    hals: RUMPF,
    oben: oben + 0.62, // so hoch ist die Öffnung
    farbe: art.leib,
    /** Unterkante der Kugeln im Hals */
    boden: RUMPF + 0.03,
    zeit: Math.random() * 9,
    froh: 0,
    offen: 1,
    blick: [0, 0],
    stoss: 0,
    aerger: 0,
    satt: false,
    male(dt) {
      v.zeit += dt;
      const t = v.zeit,
        ruhe = Math.sin(t * 1.7) * 0.012;
      v.offen += ((v.satt ? 0 : 1) - v.offen) * Math.min(1, dt * 9);
      v.stoss *= Math.exp(-dt * 11);
      // offen: Oberschnabel nach oben, Unterschnabel hängt nach vorn herunter, dazwischen der Rachen. Beim Schlucken klappt er kurz zusammen
      const o = v.offen,
        auf = o * (1 + Math.sin(t * 2.3) * 0.04) - v.stoss * 0.22;
      vorn.rotation.x = 0.04 + auf * 2.2;
      vorn.position.set(0, 0.1 + o * 0.07, 0.02 + o * 0.35);
      vorn.scale.set(1.04 - o * 0.12, 0.94 - o * 0.2, 1.04 - o * 0.4);
      hinten.rotation.x = -0.04 - auf * 0.3;
      hinten.position.set(0, 0.1 + o * 0.02, -0.02 - o * 0.08);
      hinten.scale.set(1, 1 - o * 0.2, 1);
      schnabel.rotation.x = (1 - o) * 1.8;
      schnabel.scale.set(1 - (1 - o) * 0.36, 1 - (1 - o) * 0.1, 1 - (1 - o) * 0.36);
      schnabel.position.set(0, (o - 1) * 0.03, (1 - o) * 0.12);
      schmuck.position.set(0, -o * 0.02, -o * 0.24);
      schmuck.rotation.x = -o * 0.4;
      kappe.visible = o < 0.6;
      rachen.scale.set(1.04 * o + 0.01, 0.5 * o + 0.01, 0.84 * o + 0.01);
      augen.forEach((a, i) =>
        a.g.position.set((i ? 1 : -1) * (0.27 + v.offen * 0.1), 0.16 + v.offen * 0.03, 0.27 - v.offen * 0.05),
      );
      kopf.rotation.x = v.aerger * Math.sin(t * 17) * 0.05;
      kopf.rotation.z = v.aerger * Math.sin(t * 13) * 0.12 + v.froh * Math.sin(t * 7) * 0.08;
      kopf.position.y = oben + 0.2 - v.stoss * 0.05 + ruhe;
      leib.position.y = v.froh * Math.abs(Math.sin(t * 6.5)) * 0.13;
      leib.scale.set(1 + ruhe * 0.3, 1 - ruhe * 0.3, 1);
      fluegel.forEach((f, i) => {
        const s = i ? 1 : -1;
        f.rotation.z = s * (0.14 + v.froh * (0.75 + Math.sin(t * 21) * 0.5) + v.aerger * 0.4);
      });
      const blinzelt = (t * 0.31 + v.braucht * 0.13) % 1 > 0.965;
      for (const a of augen) a.setze(blinzelt ? 0 : v.aerger ? 0.62 : 0.92, v.satt, 0, v.satt ? 0 : 0.45);
    },
  };
  v.male(0);
  return v;
}

export function baueKauz(hoechstens) {
  const g = new THREE.Group(),
    leib = new THREE.Group(),
    b = new Bau(),
    y = KORB.h + 0.1;
  g.add(leib);
  leib.position.set(0, y, Z);
  const F = feder(0x8a6248, 0xe4c9a1);
  b.dazu(kugel(0.6, 40), F, { p: [0, 0.55, 0], s: [1.02, 1, 0.86] });
  for (const s of [-1, 1]) {
    b.dazu(new THREE.ConeGeometry(0.15, 0.36, 12), 0x7a543d, { p: [s * 0.4, 1.12, 0], r: [0, 0, -s * 0.5], s: [1, 1, 0.6] });
    b.dazu(kugel(0.3, 26), 0xf1dfc0, { p: [s * 0.22, 0.76, 0.38], s: [0.95, 1, 0.42], r: [0, s * 0.35, 0] });
    b.dazu(kugel(0.36, 22), 0x6d4a36, { p: [s * 0.56, 0.45, 0], s: [0.32, 1.05, 0.85], r: [0, 0, s * 0.1] });
    for (const t of [-0.08, 0, 0.08]) b.dazu(new THREE.CapsuleGeometry(0.035, 0.12, 4, 8), 0xe0a83a, { p: [s * 0.2 + t, 0, 0.42], r: [0.3, 0, 0] });
  }
  b.dazu(new THREE.ConeGeometry(0.08, 0.2, 12), 0xe0a83a, { p: [0, 0.63, 0.55], r: [2.6, 0, 0] });
  leib.add(b.netz());
  // Zipfelmütze
  const m = new Bau();
  m.dazu(new THREE.TorusGeometry(0.33, 0.075, 12, 30), 0xfaf1e2, { p: [0, 0, 0], r: [Math.PI / 2, 0, 0] });
  m.dazu(new THREE.ConeGeometry(0.33, 0.55, 26, 1), 0x2f7f86, { p: [0, 0.27, 0] });
  m.dazu(kugel(0.09, 16), 0xfaf1e2, { p: [0, 0.56, 0] });
  const muetze = m.netz();
  muetze.position.set(0, 1.08, 0);
  leib.add(muetze);
  const augen = [-1, 1].map((s) => auge(leib, s * 0.22, 0.78, 0.47, 0.18, 0xd9bb91, s * 0.3)),
    stange = new Bau();
  for (const z of [Z + 0.42]) stange.rolle(0.045, 0.045, KORB.b + 0.24, 0xc99a45, { p: [0, y - 0.05, z], r: [0, 0, Math.PI / 2], n: 12 });
  stange.kasten(KORB.b + 0.2, 0.06, 0.3, 0x7a4a2c, { p: [0, y - 0.04, Z] });
  g.add(stange.netz());
  const v = {
    g,
    art: "kauz",
    hoechstens,
    oben: y + 1.62,
    zeit: 0,
    wach: false,
    stoss: 0,
    offen: 0,
    farbe: 0x8a6248,
    male(dt) {
      v.zeit += dt;
      v.stoss *= Math.exp(-dt * 9);
      v.offen += ((v.wach ? 1 : 0) - v.offen) * Math.min(1, dt * 10);
      const atem = Math.sin(v.zeit * 1.5) * 0.022;
      leib.scale.set(1 + atem * 0.4 + v.stoss * 0.05, 1 + atem - v.stoss * 0.07, 1 + atem * 0.4);
      leib.rotation.z = v.offen * Math.sin(v.zeit * 19) * 0.05;
      muetze.rotation.z = 0.12 + Math.sin(v.zeit * 1.5) * 0.05;
      muetze.position.y = 1.08 + v.offen * 0.12;
      for (const a of augen) a.setze(v.offen, false, 0, 0.2, v.offen);
    },
  };
  v.male(0);
  return v;
}
