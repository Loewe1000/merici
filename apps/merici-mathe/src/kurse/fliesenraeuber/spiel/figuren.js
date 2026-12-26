// Die Räuberin: weiße Katze mit Augenmaske, Ringelpulli, Umhang und Sack. Schaut nach +z, y = 0 ist der Boden, etwa 2,1 hoch.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";

const FELL = 0xf4f0f7,
  FELL_TIEF = 0xcfc6dd,
  MASKE = 0x2a1f45,
  PULLI = 0x7b3b76,
  PULLI_HELL = 0xf0e6ee,
  UMHANG = 0x4a2a63,
  FUTTER = 0x9a5a93,
  ROSA = 0xe79ab4,
  GELB = 0xf3e58a,
  DUNKEL = 0x17102a,
  WEISS = 0xffffff,
  SACK = 0xb7a4b8,
  SACK_TIEF = 0x927d97,
  SEIL = 0xe6dbe4;
const seide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }),
  glanz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18 }),
  tuch = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
const netz = (tu, m = seide, schatten = true) => {
  const b = new Bau();
  tu(b);
  const n = b.netz({ schatten });
  n.material = m;
  return n;
};
const drehform = (punkte, n = 32) => new THREE.LatheGeometry(punkte.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** weiche Hülle durch Stützpunkte [Radius, Höhe] */
const huelle = (punkte, n = 32, teile = 28) =>
  new THREE.LatheGeometry(new THREE.SplineCurve(punkte.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(teile)
    .map((p) => new THREE.Vector2(Math.max(0.0001, p.x), p.y)), n);

function sack() {
  const g = new THREE.Group();
  g.add(
    netz((b) => {
      const form = huelle([[0, 0], [0.42, 0.03], [0.56, 0.3], [0.46, 0.66], [0.17, 0.9], [0.13, 0.97], [0.25, 1.1]]),
        p = form.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i)),
          y = p.getY(i),
          f = 1 + Math.sin(a * 5) * 0.035 * Math.min(1, y * 1.6) + Math.sin(a * 3 + 1) * 0.03;
        p.setX(i, p.getX(i) * f);
        p.setZ(i, p.getZ(i) * f);
      }
      form.computeVertexNormals();
      b.dazu(form, SACK_TIEF, { oben: SACK });
    }, tuch),
    netz((b) => {
      b.ring(0.145, 0.035, SEIL, { p: [0, 0.94, 0], r: [Math.PI / 2, 0, 0] })
        .ring(0.145, 0.03, SEIL, { p: [0, 0.99, 0], r: [Math.PI / 2 + 0.1, 0, 0] });
      // Flicken mit Stichen
      b.kasten(0.24, 0.22, 0.02, 0x8a6f9c, { p: [0.16, 0.42, 0.515], r: [-0.12, 0.3, 0.12] });
      for (const [x, y] of [[0.05, 0.5], [0.27, 0.52], [0.06, 0.33], [0.27, 0.34]]) b.kasten(0.05, 0.014, 0.03, SEIL,
        { p: [x, y, 0.55 - x * 0.2], r: [0, 0.3, x * 3] });
    }, stoff),
  );
  return g;
}

export function baueRaeuberin() {
  const g = new THREE.Group(),
    leib = new THREE.Group(),
    kopf = new THREE.Group();
  g.add(leib);
  // Beine und Pfoten
  g.add(
    netz((b) => {
      for (const s of [-1, 1]) {
        b.stange([s * 0.13, 0.76, 0], [s * 0.16, 0.1, 0.02], 0.09, MASKE, { r2: 0.13, n: 18 });
        b.kugel(0.17, FELL, { p: [s * 0.17, 0.09, 0.09], s: [0.82, 0.6, 1.25], n: 20 });
        for (const z of [-0.06, 0.05]) b.kugel(0.02, FELL_TIEF, { p: [s * 0.17 + z * 0.9, 0.095, 0.29], s: [0.5, 1.6, 0.6], n: 8, m: 6 });
      }
    }),
  );
  // Rumpf mit Ringeln
  const rumpfForm = huelle([[0, 0.6], [0.24, 0.62], [0.3, 0.76], [0.25, 0.98], [0.225, 1.2], [0.13, 1.34]], 40, 110);
  leib.add(
    netz((b) =>
      b.dazu(rumpfForm, (c, x, y) => c.set(y < 0.7 ? MASKE : Math.floor((y - 0.7) / 0.08) % 2 ? PULLI_HELL : PULLI), { s: [1.06, 1, 0.92] }),
    ),
  );
  // Umhang
  const umhang = new THREE.Group();
  umhang.position.set(0, 1.3, -0.03);
  umhang.add(
    netz((b) => {
      const n = 18,
        h = 9,
        teile = [],
        P = (i, j) => {
          const a = Math.PI * (0.98 + (1.04 * i) / n),
            k = j / h,
            r = 0.2 + 0.4 * k ** 0.8 + Math.sin(i * 1.4) * 0.028 * k;
          return [Math.cos(a) * r * 1.08, -k * 0.98 - Math.sin((i / n) * Math.PI) * 0.06 * k, Math.sin(a) * r * 0.9];
        };
      for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) teile.push([P(i, j), P(i + 1, j), P(i + 1, j + 1)],
        [P(i, j), P(i + 1, j + 1), P(i, j + 1)]);
      b.dreiecke(teile, UMHANG);
    }, tuch),
    netz((b) => {
      b.ring(0.2, 0.06, FUTTER, { p: [0, 0.01, 0.03], r: [Math.PI / 2, 0, 0], n: 28 });
      b.kugel(0.055, SEIL, { p: [0, -0.02, 0.235], n: 14 });
    }),
  );
  leib.add(umhang);
  // Arme, Drehpunkt Schulter
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.2, 1.2, 0.02);
    a.add(
      netz((b) => {
        const arm = huelle([[0, 0.06], [0.07, 0.03], [0.085, -0.08], [0.078, -0.3], [0.09, -0.5], [0, -0.53]], 18, 90);
        b.dazu(arm, (c, x, y) => c.set(Math.floor((y + 1.2) / 0.08) % 2 ? PULLI_HELL : PULLI));
        b.kugel(0.115, FELL, { p: [0, -0.58, 0.01], s: [1, 1.05, 1.05], n: 18 });
        b.kugel(0.045, FELL, { p: [-s * 0.09, -0.54, 0.05], n: 12 });
      }),
    );
    leib.add(a);
    return a;
  });
  // Schwanz: Schlauch, dessen Ringe jedes Bild der Schwanzlinie folgen
  const RINGE = 26,
    RUND = 12,
    schwanz = netz((b) => b.dazu(new THREE.CylinderGeometry(1, 1, 1, RUND, RINGE, false).toNonIndexed(), (c, x, y) =>
      c.set(y > 0.22 ? MASKE : FELL)));
  schwanz.frustumCulled = false;
  leib.add(schwanz);
  const grundform = schwanz.geometry.attributes.position.array.slice(),
    linie = (t, zeit) => [
      -0.1 - t * 0.6 - Math.sin(t * Math.PI) * 0.2 + Math.sin(zeit * 1.7 - t * 2.4) * 0.15 * t,
      0.74 - Math.sin(t * 2.6) * 0.18 + t * t * 1.05,
      -0.26 - Math.sin(t * Math.PI) * 0.26,
    ];
  function schwaenzle(zeit) {
    const { position: p, normal: N } = schwanz.geometry.attributes,
      A = new THREE.Vector3(),
      B = new THREE.Vector3(),
      q = new THREE.Vector3(),
      m = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const x = grundform[i * 3],
        y = grundform[i * 3 + 1] + 0.5,
        z = grundform[i * 3 + 2],
        r = (0.085 + 0.02 * y) * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 0.9) / 0.1) ** 2));
      m.set(...linie(y, zeit));
      A.set(...linie(y + 0.02, zeit)).sub(m).normalize();
      B.set(0, 0, 1).cross(A).normalize();
      q.copy(A).cross(B);
      p.setXYZ(i, m.x + (B.x * x + q.x * z) * r, m.y + (B.y * x + q.y * z) * r, m.z + (B.z * x + q.z * z) * r);
      N.setXYZ(i, B.x * x + q.x * z, B.y * x + q.y * z, B.z * x + q.z * z);
    }
    p.needsUpdate = N.needsUpdate = true;
  }
  // Kopf
  kopf.position.set(0, 1.36, 0.04);
  kopf.scale.setScalar(0.94);
  leib.add(kopf);
  const R = 0.46;
  kopf.add(
    netz((b) => {
      b.dazu(new THREE.SphereGeometry(R, 36, 28), FELL, { p: [0, 0.32, 0], s: [1.14, 0.95, 1] });
      for (const s of [-1, 1]) {
        b.kugel(0.2, FELL, { p: [s * 0.3, 0.16, 0.16], s: [1.05, 0.8, 0.9], n: 20 }); // Backen
        b.kugel(0.115, FELL, { p: [s * 0.08, 0.17, 0.43], s: [1, 0.78, 0.8], n: 18 }); // Schnauze
        const ohr = new THREE.ConeGeometry(0.21, 0.42, 20, 4);
        b.dazu(ohr, FELL, { p: [s * 0.31, 0.76, -0.02], r: [-0.05, 0, -s * 0.38], s: [1, 1, 0.55] });
        b.dazu(ohr, ROSA, { p: [s * 0.305, 0.735, 0.055], r: [-0.02, 0, -s * 0.38], s: [0.62, 0.74, 0.35] });
      }
      b.kugel(0.09, FELL_TIEF, { p: [0, 0.08, 0.4], s: [1, 0.6, 0.7], n: 14 });
      b.dazu(new THREE.SphereGeometry(0.048, 14, 10), ROSA, { p: [0, 0.235, 0.515], s: [1.25, 0.8, 0.7] });
      // drei Haarspitzen
      for (const s of [-1, 0, 1]) b.dazu(new THREE.ConeGeometry(0.06, 0.2, 10), FELL_TIEF,
        { p: [s * 0.075, 0.77, 0.06], r: [0.35, 0, -s * 0.5], s: [1, 1, 0.6] });
    }),
    netz((b) => {
      for (const s of [-1, 1]) for (const k of [-1, 0, 1]) b.stange([s * 0.2, 0.17 + k * 0.025, 0.43], [s * 0.62, 0.17 + k * 0.1, 0.36], 0.008,
        WEISS, { n: 5 });
    }, stoff, false),
  );
  // Augenmaske: Band aus einer etwas größeren Kugel, hinten geknotet
  kopf.add(
    netz((b) => {
      const band = new THREE.SphereGeometry(R * 1.025, 56, 14, 0, Math.PI * 2, Math.PI * 0.33, Math.PI * 0.225),
        p = band.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setY(i, p.getY(i) + Math.abs(p.getX(i)) * 0.1);
      band.computeVertexNormals();
      b.dazu(band, MASKE, { p: [0, 0.32, 0], s: [1.14, 0.95, 1] });
      for (const s of [-1, 1]) b.dazu(new THREE.ConeGeometry(0.07, 0.3, 8), MASKE,
        { p: [s * 0.09, 0.27, -0.52], r: [0.5, 0, s * 0.6], s: [1, 1, 0.3] });
    }, tuch),
  );
  const auge = { x: 0.185, y: 0.375, z: 0.385, r: 0.125 };
  kopf.add(
    netz((b) => [-1, 1].forEach((s) =>
      b.kugel(auge.r, GELB, { p: [s * auge.x, auge.y, auge.z], n: 24, m: 18, s: [1.05, 1.02, 0.72], r: [0, s * 0.3, 0] })), glanz, false),
  );
  const pupille = netz(
    (b) =>
      [-1, 1].forEach((s) => {
        b.kugel(0.072, DUNKEL, { p: [s * (auge.x - 0.008), auge.y, auge.z + 0.047], n: 18, m: 14, s: [0.72, 1.05, 0.75] });
        b.kugel(0.022, WEISS, { p: [s * (auge.x - 0.008) + 0.022, auge.y + 0.036, auge.z + 0.098], n: 10, m: 8 });
      }),
    glanz,
    false,
  );
  kopf.add(pupille);
  const lider = [-1, 1].map((s) => {
    const l = netz((b) => b.dazu(new THREE.SphereGeometry(auge.r * 1.13, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x3b2c5f,
      { s: [1.05, 1.02, 0.8] }), seide, false);
    l.position.set(s * auge.x, auge.y, auge.z);
    kopf.add(l);
    return l;
  });
  // Mund: Bogen nach unten oder oben, dazu offen
  const bogen = (dreh, y) => {
      const m = netz((b) => [-1, 1].forEach((s) =>
        b.ring(0.05, 0.011, DUNKEL, { p: [s * 0.05, 0, 0], r: [0, 0, dreh], bogen: Math.PI, n: 14, m: 6 })), stoff, false);
      m.position.set(0, y, 0.525);
      return m;
    },
    froh = bogen(Math.PI, 0.16),
    bang = bogen(0, 0.085),
    offen = netz((b) => b.kugel(0.075, 0x6b2440, { s: [1.15, 0.9, 0.5], n: 18 }).kugel(0.045, ROSA, { p: [0, -0.03, 0.02], s: [1.1, 0.6, 0.5] }),
      seide, false);
  offen.position.set(0, 0.075, 0.475);
  kopf.add(froh, bang, offen);

  const beute = sack();
  beute.position.set(0.82, 0, 0.02);
  g.add(beute);

  const LAUNEN = {
    ruhig: { lid: -0.62, neig: 0.2, auf: 0, vor: 0, arm: 0.28 },
    denkt: { lid: -0.35, neig: 0.3, auf: 0, vor: 0.14, arm: 0.5 },
    froh: { lid: -0.5, neig: 0.12, auf: 1, vor: -0.08, arm: 1.0 },
    aerger: { lid: -0.25, neig: 0.55, auf: 0, vor: 0.12, arm: 0.2 },
    staunt: { lid: -1.35, neig: 0, auf: 0.7, vor: -0.06, arm: 0.7 },
  };
  let laune = "ruhig",
    zwinkert = 2,
    zu = 0,
    wink = 0,
    voll = 0.62,
    vollJetzt = 0.62;
  const jetzt = { ...LAUNEN.ruhig },
    blick = { x: 0, y: 0 },
    soll = { x: 0, y: 0 };
  return {
    g,
    /** alles außer dem Sack */
    koerper: g.children.filter((t) => t !== beute),
    laune: (l) => (laune = l),
    /** wohin sie schaut: x nach rechts, y nach oben, je −1 bis 1 */
    schau: (x, y) => ((soll.x = x), (soll.y = y)),
    winke: () => (wink = 1),
    /** Füllung des Sacks, 0 bis 1 */
    fuelle: (k, sofort) => ((voll = 0.62 + 0.42 * k), sofort && (vollJetzt = voll)),
    tick(dt, zeit) {
      const k = 1 - Math.exp(-dt * 10);
      for (const n in jetzt) jetzt[n] += (LAUNEN[laune][n] - jetzt[n]) * k;
      blick.x += (soll.x - blick.x) * k;
      blick.y += (soll.y - blick.y) * k;
      vollJetzt += (voll - vollJetzt) * (1 - Math.exp(-dt * 7));
      beute.scale.set(vollJetzt, vollJetzt * (1 + Math.sin(Math.min(1, Math.abs(voll - vollJetzt) * 6) * Math.PI) * 0.1), vollJetzt);
      zwinkert -= dt;
      if (zwinkert < 0) ((zwinkert = 2.2 + Math.random() * 3.5), (zu = 1));
      zu = Math.max(0, zu - dt * 6);
      wink = Math.max(0, wink - dt * 1.7);
      const lid = Math.sin(zu * Math.PI);
      lider.forEach((l, i) => l.rotation.set(jetzt.lid + (1.35 - jetzt.lid) * lid, 0, (i ? 1 : -1) * jetzt.neig));
      pupille.position.set(blick.x * 0.04, blick.y * 0.032, 0);
      kopf.rotation.set(-blick.y * 0.22, blick.x * 0.5, Math.sin(zeit * 0.7) * 0.03);
      froh.visible = jetzt.auf < 0.35 && laune !== "aerger";
      bang.visible = jetzt.auf < 0.35 && laune === "aerger";
      offen.visible = !froh.visible && !bang.visible;
      offen.scale.set(1, 0.5 + jetzt.auf * 0.6 * (laune === "froh" ? 0.8 + 0.2 * Math.sin(zeit * 13) : 1), 1);
      const atem = Math.sin(zeit * 2) * 0.011;
      leib.scale.set(1 - atem * 0.5, 1 + atem, 1 - atem * 0.5);
      leib.rotation.x = jetzt.vor;
      umhang.rotation.x = -jetzt.vor * 0.8 + Math.sin(zeit * 1.3) * 0.025;
      const w = Math.sin(wink * Math.PI);
      arme[0].rotation.set(-w * 1.9, 0, -jetzt.arm - w * 0.35);
      arme[1].rotation.set(-0.25, 0, jetzt.arm * 0.8 + 0.18);
      schwaenzle(zeit);
    },
  };
}
