// Der Marder: braunes Fell, heller Kehlfleck, Warnweste, gelber Bauhelm. Schaut nach +z, y = 0 ist der Boden, etwa 2,1 hoch.
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";

const FELL = 0x7d4a2b,
  FELL_HELL = 0x9c6238,
  DUNKEL = 0x3f2418,
  KEHLE = 0xf6e2b8,
  WESTE = 0xd0482c,
  STREIF = 0xf1efe0,
  HELM = 0xf4b92f,
  HELM_TIEF = 0xd9941c,
  NASE = 0x20120e,
  WEISS = 0xffffff,
  ZUNGE = 0xd9736a;
const pelz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }),
  glanz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16 }),
  lack = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }),
  tuch = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
const netz = (tu, m = pelz, schatten = true) => {
  const b = new Bau();
  tu(b);
  const n = b.netz({ schatten });
  n.material = m;
  return n;
};
/** weiche Hülle durch Stützpunkte [Radius, Höhe] */
const huelle = (punkte, n = 32, teile = 30, von = 0, weit = Math.PI * 2) =>
  new THREE.LatheGeometry(
    new THREE.SplineCurve(punkte.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(teile).map((p) => new THREE.Vector2(Math.max(0.0001, p.x), p.y)),
    n, von, weit,
  );
const RUMPF = [[0, 0.3], [0.2, 0.31], [0.32, 0.44], [0.33, 0.62], [0.27, 0.86], [0.22, 1.08], [0.15, 1.24], [0, 1.28]];

export function baueMarder() {
  const g = new THREE.Group(),
    leib = new THREE.Group(),
    kopf = new THREE.Group();
  g.add(leib);
  g.add(
    netz((b) => {
      for (const s of [-1, 1]) {
        b.stange([s * 0.15, 0.48, 0], [s * 0.17, 0.08, 0.02], 0.1, DUNKEL, { r2: 0.14, n: 18 });
        b.kugel(0.15, DUNKEL, { p: [s * 0.18, 0.075, 0.1], s: [0.86, 0.52, 1.35], n: 20 });
      }
    }),
  );
  // Rumpf mit Kehlfleck bis zur Brust
  leib.add(
    netz((b) =>
      b.dazu(huelle(RUMPF, 48, 60), (c, x, y, z) => c.set(z > 0 && Math.abs(x) < 0.05 + (y - 0.42) * 0.19 && y > 0.45 ? KEHLE : FELL),
        { s: [1, 1, 0.9] }),
    ),
  );
  // Weste, vorn offen
  const auf = 0.42;
  leib.add(
    netz((b) => {
      const w = huelle([[0.345, 0.5], [0.352, 0.62], [0.297, 0.86], [0.25, 1.06], [0.2, 1.16]], 44, 60, auf, Math.PI * 2 - auf * 2);
      b.dazu(w, (c, x, y) => c.set((y > 0.62 && y < 0.7) || (y > 0.88 && y < 0.95) ? STREIF : WESTE), { s: [1.03, 1, 0.96] });
    }, tuch),
  );
  // Arme, Drehpunkt Schulter
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.23, 1.06, 0.03);
    a.add(
      netz((b) => {
        b.dazu(huelle([[0, 0.05], [0.075, 0.02], [0.085, -0.1], [0.07, -0.28], [0.07, -0.42], [0, -0.46]], 18, 40),
          (c, x, y) => c.set(y < -0.3 ? DUNKEL : FELL));
        b.kugel(0.088, DUNKEL, { p: [0, -0.47, 0.01], s: [1, 0.95, 1.1], n: 18 });
        for (const k of [-1, 0, 1]) b.kugel(0.032, DUNKEL, { p: [k * 0.045, -0.54, 0.035], n: 10 });
      }),
    );
    leib.add(a);
    return a;
  });
  // Buschiger Schwanz
  const schwanz = new THREE.Group();
  schwanz.position.set(-0.12, 0.42, -0.24);
  schwanz.add(
    netz((b) => {
      const linie = new THREE.CatmullRomCurve3([[0, 0, 0], [-0.3, -0.12, -0.12], [-0.62, 0.08, -0.14], [-0.74, 0.46, -0.1], [-0.62, 0.8, -0.06],
        [-0.5, 0.92, -0.05]].map((p) => new THREE.Vector3(...p)));
      const teile = 56,
        rohr = new THREE.TubeGeometry(linie, teile, 1, 22),
        q = rohr.attributes.position,
        dick = (t) => 0.05 + 0.155 * Math.sin(Math.min(1, t * 0.94 + 0.06) * Math.PI) ** 0.75;
      for (let i = 0; i < q.count; i++) {
        const t = Math.floor(i / 23) / teile,
          m = linie.getPointAt(t),
          f = t >= 1 ? 0.01 : dick(t);
        q.setXYZ(i, m.x + (q.getX(i) - m.x) * f, m.y + (q.getY(i) - m.y) * f, m.z + (q.getZ(i) - m.z) * f);
      }
      rohr.computeVertexNormals();
      b.dazu(rohr, (c, x, y) => c.set(y > 0.62 ? DUNKEL : FELL).lerp(new THREE.Color(DUNKEL), Math.max(0, Math.min(1, (y - 0.4) * 4))));
    }),
  );
  leib.add(schwanz);
  // Kopf
  kopf.position.set(0, 1.24, 0.03);
  leib.add(kopf);
  kopf.add(
    netz((b) => {
      b.dazu(new THREE.SphereGeometry(0.36, 40, 30), (c, x, y, z) => c.set(z > 0.1 && y < -0.06 ? KEHLE : FELL), {
        p: [0, 0.28, 0], s: [1.08, 0.88, 0.98] });
      b.kugel(0.2, FELL_HELL, { p: [0, 0.24, 0.24], s: [0.8, 0.62, 1.05], n: 24 }); // Nasenrücken
      for (const s of [-1, 1]) {
        b.kugel(0.15, KEHLE, { p: [s * 0.2, 0.15, 0.2], s: [1.05, 0.8, 0.9], n: 20 }); // Backen
        b.kugel(0.085, KEHLE, { p: [s * 0.062, 0.175, 0.385], s: [1, 0.8, 0.95], n: 18 }); // Schnauze
        b.kugel(0.135, FELL, { p: [s * 0.36, 0.42, -0.02], s: [0.9, 1, 0.45], r: [0, 0, -s * 0.5], n: 22 });
        b.kugel(0.095, KEHLE, { p: [s * 0.365, 0.42, 0.03], s: [0.85, 0.95, 0.4], r: [0, 0, -s * 0.5], n: 18 });
      }
      b.kugel(0.07, KEHLE, { p: [0, 0.115, 0.33], s: [1, 0.6, 0.8], n: 14 }); // Kinn
    }),
    netz((b) => {
      b.dazu(new THREE.SphereGeometry(0.052, 18, 12), NASE, { p: [0, 0.243, 0.468], s: [1.25, 0.85, 0.75] });
      b.kugel(0.014, WEISS, { p: [0.016, 0.268, 0.497], n: 8, m: 6 });
    }, glanz),
    netz((b) => {
      for (const s of [-1, 1]) for (const k of [-1, 0, 1]) b.stange([s * 0.12, 0.17 + k * 0.02, 0.42], [s * 0.42, 0.16 + k * 0.09, 0.36], 0.006,
        0x2c1a12, { n: 5 });
    }, stoff, false),
  );
  // Helm
  const helm = new THREE.Group();
  helm.add(
    netz((b) => {
      b.dazu(new THREE.SphereGeometry(0.375, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), HELM, { p: [0, 0, 0], s: [1.03, 0.82, 1] });
      b.dazu(new THREE.CylinderGeometry(0.4, 0.42, 0.035, 40), HELM, { p: [0, 0.0, 0], s: [1.02, 1, 1] });
      b.dazu(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 32), HELM, { p: [0, -0.008, 0.2], s: [1.05, 1, 1] }); // Schirm
      for (const x of [-0.1, 0, 0.1]) b.dazu(new THREE.TorusGeometry(0.355, 0.03, 8, 30, Math.PI), HELM_TIEF, {
        p: [x, -0.01, 0], r: [0, Math.PI / 2, 0], s: [1.03, 0.86, 1] });
    }, lack),
  );
  helm.position.set(0, 0.45, -0.01);
  helm.rotation.x = -0.1;
  kopf.add(helm);
  // Augen
  const auge = { x: 0.15, y: 0.335, z: 0.295, r: 0.082 };
  kopf.add(netz((b) => [-1, 1].forEach((s) => b.kugel(auge.r, WEISS, {
    p: [s * auge.x, auge.y, auge.z], n: 24, m: 18, s: [0.95, 1.05, 0.62], r: [0, s * 0.35, 0] })), glanz, false));
  const pupille = netz((b) => [-1, 1].forEach((s) => {
    b.kugel(0.056, NASE, { p: [s * (auge.x - 0.008), auge.y, auge.z + 0.033], n: 18, m: 14, s: [0.9, 1.05, 0.6] });
    b.kugel(0.017, WEISS, { p: [s * (auge.x - 0.008) + 0.018, auge.y + 0.026, auge.z + 0.064], n: 10, m: 8 });
  }), glanz, false);
  kopf.add(pupille);
  const lider = [-1, 1].map((s) => {
    const l = netz((b) => b.dazu(new THREE.SphereGeometry(auge.r * 1.14, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x5e3420,
      { s: [0.97, 1.05, 0.8] }), pelz, false);
    l.position.set(s * auge.x, auge.y, auge.z);
    kopf.add(l);
    return l;
  });
  // Mund: froh, bang oder offen
  const bogen = (dreh, y) => {
      const m = netz((b) => [-1, 1].forEach((s) => b.ring(0.042, 0.009, NASE, {
        p: [s * 0.042, 0, 0], r: [0, 0, dreh], bogen: Math.PI, n: 14, m: 6 })), stoff, false);
      m.position.set(0, y, 0.462);
      return m;
    },
    froh = bogen(Math.PI, 0.165),
    bang = bogen(0, 0.11),
    offen = netz((b) => b.kugel(0.068, 0x5a1f22, { s: [1.2, 0.95, 0.5], n: 18 }).kugel(0.042, ZUNGE, {
      p: [0, -0.028, 0.018], s: [1.1, 0.6, 0.5] }), pelz, false);
  offen.position.set(0, 0.112, 0.4);
  kopf.add(froh, bang, offen);

  // lid: Drehung der Lider (kleiner ist offener), reib: Pfoten reiben, 0 bis 1
  const LAUNEN = {
    ruhig: { lid: -0.62, neig: 0.12, auf: 0, vor: 0, arm: 0.2, vorn: 0.1, reib: 0 },
    denkt: { lid: -0.4, neig: 0.25, auf: 0, vor: 0.12, arm: 0.12, vorn: 0.9, reib: 0.25 },
    reibt: { lid: -0.3, neig: 0.32, auf: 0.25, vor: 0.1, arm: 0.12, vorn: 1.05, reib: 1 },
    froh: { lid: -0.45, neig: 0.05, auf: 1, vor: -0.1, arm: 1.2, vorn: 0.2, reib: 0 },
    aerger: { lid: -0.62, neig: 0.42, auf: 0, vor: 0.16, arm: 0.35, vorn: 0, reib: 0 },
    staunt: { lid: -1.35, neig: 0, auf: 0.75, vor: -0.08, arm: 0.6, vorn: 0.3, reib: 0 },
  };
  let laune = "ruhig",
    zwinkert = 2,
    zu = 0,
    zeigt = 0,
    lacht = 0;
  const jetzt = { ...LAUNEN.ruhig },
    blick = { x: 0, y: 0 },
    soll = { x: 0, y: 0 };
  return {
    g,
    laune: (l) => (laune = l),
    /** wohin er schaut: x nach rechts, y nach oben, je −1 bis 1 */
    schau: (x, y) => ((soll.x = x), (soll.y = y)),
    /** Arm vorstrecken, wenn er eine Karte legt */
    zeige: () => (zeigt = 1),
    lache: () => (lacht = 1),
    tick(dt, zeit) {
      const k = 1 - Math.exp(-dt * 10);
      for (const n in jetzt) jetzt[n] += (LAUNEN[laune][n] - jetzt[n]) * k;
      blick.x += (soll.x - blick.x) * k;
      blick.y += (soll.y - blick.y) * k;
      zwinkert -= dt;
      if (zwinkert < 0) ((zwinkert = 2.4 + Math.random() * 3.5), (zu = 1));
      zu = Math.max(0, zu - dt * 6);
      zeigt = Math.max(0, zeigt - dt * 1.6);
      lacht = Math.max(0, lacht - dt * 0.8);
      const lid = Math.sin(zu * Math.PI),
        beben = lacht > 0 ? Math.sin(zeit * 26) * 0.02 * Math.min(1, lacht * 3) : 0,
        w = Math.sin(zeigt * Math.PI);
      lider.forEach((l, i) => l.rotation.set(jetzt.lid + (1.35 - jetzt.lid) * lid, 0, (i ? 1 : -1) * jetzt.neig));
      pupille.position.set(blick.x * 0.03, blick.y * 0.028, 0);
      kopf.rotation.set(-blick.y * 0.28 - Math.min(1, lacht * 3) * 0.12, blick.x * 0.6, Math.sin(zeit * 0.7) * 0.03);
      const auf = Math.max(jetzt.auf, lacht > 0.1 ? 0.9 : 0);
      froh.visible = auf < 0.35 && laune !== "aerger";
      bang.visible = auf < 0.35 && laune === "aerger";
      offen.visible = !froh.visible && !bang.visible;
      offen.scale.set(1, 0.5 + auf * 0.6, 1);
      const atem = Math.sin(zeit * 2) * 0.011;
      leib.scale.set(1 - atem * 0.5, 1 + atem, 1 - atem * 0.5);
      leib.position.y = beben;
      leib.rotation.x = jetzt.vor;
      const reib = Math.sin(zeit * 9) * 0.13 * jetzt.reib;
      arme[0].rotation.set(-jetzt.vorn - w * 0.9 + reib, jetzt.vorn * 0.55, -jetzt.arm + jetzt.vorn * 0.5 - w * 0.5);
      arme[1].rotation.set(-jetzt.vorn - reib, -jetzt.vorn * 0.55, jetzt.arm - jetzt.vorn * 0.5);
      schwanz.rotation.set(0, Math.sin(zeit * 1.3) * 0.18, Math.sin(zeit * 1.7) * 0.08);
    },
  };
}
