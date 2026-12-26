// Der Maulwurf: Samtfell, dicke runde Brille, Weste und Fliege, große Grabhände. Schaut nach +z, y = 0 ist der Boden, etwa 2,5 hoch.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";

const FELL = 0x46415c,
  FELL_HELL = 0x6a6384,
  ROSA = 0xf0a2a0,
  ROSA_TIEF = 0xd97a80,
  KRALLE = 0xfff1df,
  MESSING = 0xe0b04a,
  DUNKEL = 0x1a1424,
  WEISS = 0xffffff;
const samt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  glanz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }),
  metall = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.55 });
const netz = (tu, m = samt, schatten = true) => {
  const b = new Bau();
  tu(b);
  const n = b.netz({ schatten });
  n.material = m;
  return n;
};
/** weiche Hülle durch Stützpunkte [Radius, Höhe] */
const huelle = (punkte, n = 36, teile = 32) =>
  new THREE.LatheGeometry(new THREE.SplineCurve(punkte.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(teile)
    .map((p) => new THREE.Vector2(Math.max(0.0001, p.x), p.y)), n);

function hand(s) {
  return netz((b) => {
    b.kugel(0.3, ROSA, { p: [0, 0, 0.12], s: [1.05, 0.5, 0.95], n: 22, m: 16 });
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.36 + s * 0.08,
        x = Math.sin(a) * 0.3,
        z = 0.14 + Math.cos(a) * 0.27;
      b.kugel(0.095, ROSA, { p: [x, -0.01, z], s: [0.95, 0.8, 1.35], r: [0, a, 0], n: 14, m: 10 });
      b.dazu(new THREE.ConeGeometry(0.058, 0.21, 12), KRALLE,
        { p: [x + Math.sin(a) * 0.17, -0.04, z + Math.cos(a) * 0.17], r: [Math.PI / 2 + 0.25, 0, -a] });
    }
    b.kugel(0.15, ROSA_TIEF, { p: [0, 0.075, 0.1], s: [1.1, 0.45, 0.9], n: 16, m: 12 });
  });
}

/** Farben seiner Weste und Fliege, damit man die Domino-Spiele auseinanderhält */
export function baueMaulwurf({ weste = 0xc9892b, tief = 0x9a621b, fliege = 0xb8412f } = {}) {
  const g = new THREE.Group(),
    leib = new THREE.Group(),
    kopf = new THREE.Group();
  g.add(leib);
  const bauch = [[0, 0], [0.86, 0.06], [1.08, 0.6], [1, 1.15], [0.74, 1.55], [0.45, 1.78], [0, 1.86]];
  leib.add(
    netz((b) => {
      b.dazu(huelle(bauch), FELL, { s: [1.08, 1, 0.95] });
      b.kugel(0.13, FELL_HELL, { p: [0, 0.4, -1.02], s: [0.7, 0.7, 1.6] });
    }),
    netz((b) => {
      // Weste: etwas größere Hülle, vorn offen
      const w = new THREE.LatheGeometry(new THREE.SplineCurve(bauch.slice(1,
        5).map(([x, y]) => new THREE.Vector2(x * 1.035 + 0.012, y))).getPoints(22), 40,
        0.3, Math.PI * 2 - 0.6);
      b.dazu(w, tief, { s: [1.08, 1, 0.95], oben: weste });
      b.kugel(0.055, MESSING, { p: [-0.4, 0.95, 0.96] }).kugel(0.055, MESSING, { p: [-0.42, 0.62, 1.0] });
    }, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })),
    netz((b) => {
      for (const s of [-1, 1]) b.dazu(new THREE.ConeGeometry(0.17, 0.34, 18), fliege,
        { p: [s * 0.19, 1.47, 0.72], r: [0, 0, s * Math.PI / 2], s: [1, 1, 0.55] });
      b.kugel(0.085, new THREE.Color(fliege).multiplyScalar(0.7).getHex(), { p: [0, 1.47, 0.76] });
    }),
  );
  // Kopf: rund, geht in einen spitzen Rüssel über
  kopf.position.set(0, 1.75, 0.1);
  leib.add(kopf);
  kopf.add(
    netz((b) => {
      b.kugel(0.8, FELL, { p: [0, 0.32, 0], s: [1.08, 0.94, 1], n: 40, m: 30 });
      const ruessel = huelle([[0, 0], [0.5, 0.02], [0.34, 0.34], [0.22, 0.66], [0.13, 0.86], [0, 0.92]], 30, 26);
      b.dazu(ruessel, FELL_HELL, { p: [0, 0.07, 0.42], r: [Math.PI / 2 - 0.12, 0, 0], s: [1, 1, 0.8] });
      for (const s of [-1, 1]) {
        b.kugel(0.25, FELL_HELL, { p: [s * 0.25, -0.04, 0.66], s: [1.1, 0.8, 0.9], n: 20 });
        b.kugel(0.14, FELL, { p: [s * 0.8, 0.52, -0.08], s: [0.5, 1, 1], n: 16 });
        b.kugel(0.085, ROSA_TIEF, { p: [s * 0.85, 0.52, -0.03], s: [0.45, 1, 1], n: 12 });
      }
      // Schopf
      for (const [x, k, l] of [[-0.14, 0.45, 0.3], [0, 0, 0.4], [0.15, -0.45, 0.3]])
        b.dazu(new THREE.ConeGeometry(0.085, l, 10), FELL_HELL, { p: [x, 1.12, 0.12], r: [0.5, 0, k], s: [1, 1, 0.7] });
    }),
    netz((b) => {
      b.kugel(0.17, ROSA, { p: [0, 0.18, 1.33], s: [1.15, 0.9, 0.85], n: 22, m: 16 });
      for (const s of [-1, 1]) b.kugel(0.03, 0x9c4a55, { p: [s * 0.06, 0.15, 1.465], s: [1, 1.2, 0.5], n: 10, m: 8 });
    }, glanz),
    netz((b) => {
      for (const s of [-1, 1]) for (const k of [-1, 0, 1]) b.stange([s * 0.22, 0.12 + k * 0.03, 1.02], [s * 0.72, 0.1 + k * 0.14, 1.12], 0.008,
        0xe9e2f2, { n: 5 });
    }, stoff, false),
  );
  // Brille mit dicken Gläsern, dahinter groß wirkende Augen
  const X = 0.335,
    Y = 0.63,
    Z = 0.76,
    NEIG = -0.32;
  const gesicht = new THREE.Group();
  gesicht.position.set(0, Y, Z);
  gesicht.rotation.x = NEIG;
  kopf.add(gesicht);
  gesicht.add(
    netz((b) => {
      for (const s of [-1, 1]) {
        b.ring(0.315, 0.05, MESSING, { p: [s * X, 0, 0.12], n: 40, m: 12 });
        b.stange([s * (X + 0.3), 0.04, 0.1], [s * 0.86, 0.02, -0.52], 0.032, MESSING, { n: 8 });
      }
      b.ring(0.1, 0.034, MESSING, { p: [0, 0.02, 0.13], bogen: Math.PI, n: 16 });
    }, metall),
    netz((b) => {
      for (const s of [-1, 1]) b.kugel(0.285, WEISS, { p: [s * X, 0, 0.02], s: [1, 1, 0.42], n: 28, m: 20 });
    }, glanz, false),
  );
  const pupille = netz((b) => {
    for (const s of [-1, 1]) {
      b.kugel(0.125, DUNKEL, { p: [s * (X - 0.02), 0, 0.112], s: [1, 1.08, 0.42], n: 22, m: 16 });
      b.kugel(0.04, WEISS, { p: [s * (X - 0.02) + 0.045, 0.055, 0.158], n: 12, m: 8, s: [1, 1, 0.5] });
    }
  }, glanz, false);
  gesicht.add(pupille);
  const lider = [-1, 1].map((s) => {
    const l = netz((b) => b.dazu(new THREE.SphereGeometry(0.3, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), FELL_HELL, { s: [1, 1, 0.56] }), samt, false);
    l.position.set(s * X, 0, 0.02);
    gesicht.add(l);
    return l;
  });
  const glas = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 14, 0, Math.PI * 2, 0, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }));
  glas.rotation.x = Math.PI / 2;
  glas.scale.set(1.2, 0.5, 1.2);
  for (const s of [-1, 1]) {
    const q = glas.clone();
    q.position.set(s * X, 0, 0.1);
    gesicht.add(q);
  }
  // Mund unter dem Rüssel: Zähne und offener Mund
  const mund = new THREE.Group(),
    offen = netz((b) => b.kugel(0.17, 0x5e2233, { s: [1.25, 0.85, 0.6], n: 20 }).kugel(0.09, ROSA_TIEF, { p: [0, -0.07, 0.05], s: [1.2, 0.5, 0.6] }),
      samt, false),
    zaehne = netz((b) => [-1, 1].forEach((s) => b.kasten(0.085, 0.12, 0.04, KRALLE, { p: [s * 0.047, 0, 0] })), glanz, false);
  mund.position.set(0, -0.16, 0.94);
  zaehne.position.set(0, -0.02, 0.1);
  mund.add(offen, zaehne);
  kopf.add(mund);

  // Arme: Schulter fest, Hand dort, wo sie gebraucht wird. Der Ärmel spannt sich dazwischen
  const RUHE = { x: 1.25, y: 0.92, z: 1.02 };
  const arme = [-1, 1].map((s) => {
    const aermel = netz((b) => b.dazu(new THREE.CylinderGeometry(0.2, 0.31, 1, 20, 1), FELL).kugel(0.31, FELL, { p: [0, -0.5, 0], n: 20 }).kugel(0.2,
      FELL, { p: [0, 0.5, 0], n: 16 })),
      h = hand(s);
    g.add(aermel, h);
    return { s, aermel, h, ort: new THREE.Vector3(s * RUHE.x, RUHE.y, RUHE.z), ziel: null };
  });
  const LAUNEN = {
    ruhig: { lid: -1.05, neig: 0, auf: 0, vor: 0, hoch: 0 },
    denkt: { lid: -0.62, neig: 0.16, auf: 0, vor: 0.1, hoch: 0 },
    froh: { lid: -1.1, neig: -0.12, auf: 1, vor: -0.08, hoch: 1 },
    aerger: { lid: -0.62, neig: 0.42, auf: 0.25, vor: 0.12, hoch: 0 },
    staunt: { lid: -1.6, neig: 0, auf: 0.75, vor: -0.1, hoch: 0.35 },
  };
  let laune = "ruhig",
    zwinkert = 2,
    zu = 0,
    huepf = 0;
  const jetzt = { ...LAUNEN.ruhig },
    blick = { x: 0, y: 0 },
    soll = { x: 0, y: 0 },
    v = new THREE.Vector3(),
    q = new THREE.Vector3(),
    AUF = new THREE.Vector3(0, 1, 0);
  return {
    g,
    laune: (l) => (laune = l),
    /** wohin er schaut: x nach rechts, y nach oben, je −1 bis 1 */
    schau: (x, y) => ((soll.x = x), (soll.y = y)),
    /** Hand (0 links, 1 rechts) an einen Ort in seinen Koordinaten, null: zurück */
    hand: (i, ort) => (arme[i].ziel = ort),
    handOrt: (i) => arme[i].ort,
    huepf: () => (huepf = 1),
    tick(dt, zeit) {
      const k = 1 - Math.exp(-dt * 10);
      for (const n in jetzt) jetzt[n] += (LAUNEN[laune][n] - jetzt[n]) * k;
      blick.x += (soll.x - blick.x) * k;
      blick.y += (soll.y - blick.y) * k;
      zwinkert -= dt;
      if (zwinkert < 0) ((zwinkert = 2.4 + Math.random() * 3.6), (zu = 1));
      zu = Math.max(0, zu - dt * 6);
      huepf = Math.max(0, huepf - dt * 2.4);
      const lid = Math.sin(zu * Math.PI),
        sprung = Math.sin(huepf * Math.PI) * 0.4;
      lider.forEach((l, i) => l.rotation.set(jetzt.lid + (0.9 - jetzt.lid) * lid, 0, (i ? 1 : -1) * jetzt.neig));
      pupille.position.set(blick.x * 0.09, blick.y * 0.08, 0);
      kopf.rotation.set(-0.42 - blick.y * 0.16 + jetzt.vor, blick.x * 0.42, Math.sin(zeit * 0.8) * 0.025);
      offen.visible = jetzt.auf > 0.15;
      offen.scale.set(1, 0.4 + jetzt.auf * (laune === "froh" ? 0.8 + 0.2 * Math.sin(zeit * 14) : 0.8), 1);
      const atem = Math.sin(zeit * 1.9) * 0.012;
      leib.scale.set(1 - atem * 0.5, 1 + atem, 1 - atem * 0.5);
      leib.rotation.x = jetzt.vor * 0.6;
      g.position.y = g.userData.y + sprung;
      for (const a of arme) {
        const hoch = jetzt.hoch * (0.75 + 0.25 * Math.sin(zeit * 12 + a.s));
        q.set(a.s * (RUHE.x + 0.2 * hoch), RUHE.y + 1.5 * hoch, RUHE.z - 0.5 * hoch);
        if (a.ziel) q.set(...a.ziel);
        a.ort.lerp(q, 1 - Math.exp(-dt * (a.ziel ? 16 : 9)));
        a.h.position.copy(a.ort);
        a.h.rotation.set(a.ziel ? 0.15 : 0.25 - hoch * 1.5, a.s * -0.12, 0);
        const S = v.set(a.s * 0.8, 1.2, 0.25),
          d = q.copy(a.ort).sub(S),
          l = d.length();
        a.aermel.position.copy(S).addScaledVector(d, 0.5);
        a.aermel.quaternion.setFromUnitVectors(AUF, d.normalize());
        a.aermel.scale.set(1, Math.max(0.3, l - 0.1), 1);
      }
    },
  };
}
