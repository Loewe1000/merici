// Figuren des Hubwerks: Roboter, Zahnrad, Fangwagen, Hammer. Blick nach +z, 1 Einheit = 1 m.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

export const FARBE = { messing: 0xd9a441, dunkelmessing: 0x9c6f2c, creme: 0xf6ead0, stahl: 0x59646a, dunkel: 0x2b2f33, rot: 0xc2452d };
const DUNKEL = 0x1f1a1c;
export const MESSING = new THREE.MeshStandardMaterial({
  color: 0xf0ae38,
  roughness: 0.38,
  metalness: 0.45,
  emissive: 0x8a5208,
  emissiveIntensity: 0.4,
});

const teil = (bau, eltern, ort = [0, 0, 0], o) => {
  const m = bau.netz(o);
  m.position.set(...ort);
  eltern.add(m);
  return m;
};

/** Zahnrad um die z-Achse, Mitte im Ursprung */
export function radForm(r = 0.3, dick = 0.12, zaehne = 10) {
  const s = new THREE.Shape(),
    innen = r * 0.78,
    n = zaehne * 4;
  for (let i = 0; i <= n; i++) {
    const a = ((i - 0.5) / n) * Math.PI * 2,
      q = i % 4 < 2 ? r : innen,
      schief = i % 4 === 0 ? 0.03 : i % 4 === 1 ? -0.03 : 0;
    s[i ? "lineTo" : "moveTo"](Math.cos(a + schief) * q, Math.sin(a + schief) * q);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2,
      p = new THREE.Path();
    p.absarc(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46, r * 0.14, 0, Math.PI * 2, true);
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: dick * 0.6,
    bevelEnabled: true,
    bevelThickness: dick * 0.2,
    bevelSize: r * 0.05,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.translate(0, 0, -dick * 0.3);
  return g;
}

const LACK = [
  { haut: 0xf3e4c4, tief: 0xd8b98a, auge: [0.125, 0.09] },
  { haut: 0x9fcfd0, tief: 0x5f9da3, auge: [0.095, 0.125] },
  { haut: 0xf0b39c, tief: 0xc97d66, auge: [0.115, 0.115] },
];
/**
 * Roboter an der Schiene. Ursprung = Stelle auf der Schiene, der Bauch sitzt davor (z = VOR) und seine Mitte auf Höhe der Schiene.
 * tick(t): Leben. haltung(name): "ruhig" | "fahrt" | "schreck" | "schwindel" | "froh". last(n): so viele Räder hängen an der Kette
 */
export const VOR = 0.4;
export function baueRoboter(nr = 0, radGeo) {
  const { haut, tief, auge } = LACK[nr % LACK.length],
    ding = new THREE.Group(),
    leib = new THREE.Group(),
    kopf = new THREE.Group();
  ding.add(leib);
  leib.position.z = VOR;
  leib.add(kopf);
  // Fahrwerk: vier Rollen greifen um die Schiene, zwei Bügel halten den Bauch
  const f = new Bau();
  for (const x of [-0.27, 0.27]) {
    f.stange([x, -0.19, -VOR], [x, -0.19, -0.02], 0.035, FARBE.dunkelmessing).stange([x, 0.19, -VOR], [x, 0.19, -0.02], 0.035, FARBE.dunkelmessing);
  }
  teil(f, leib);
  const rollen = [];
  for (const x of [-0.27, 0.27])
    for (const y of [-0.16, 0.16]) {
      const b = new Bau();
      b.rolle(0.09, 0.09, 0.16, FARBE.dunkel, { r: [Math.PI / 2, 0, 0], n: 18 }).rolle(0.05, 0.05, 0.18, FARBE.messing, {
        r: [Math.PI / 2, 0, 0],
        n: 6,
      });
      const m = teil(b, leib, [x, y, -VOR]);
      m.userData.oben = y > 0;
      rollen.push(m);
    }
  // Bauch: Kugel aus Emaille mit Messingring auf Höhe der Schiene
  const b = new Bau();
  b.kugel(0.36, haut, { s: [1, 1.02, 0.86], n: 36, m: 26 });
  b.ring(0.362, 0.026, FARBE.messing, { r: [Math.PI / 2, 0, 0], n: 44, s: [1, 0.87, 1] });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    b.kugel(0.018, 0xfff0c4, { p: [Math.cos(a) * 0.386, 0, Math.sin(a) * 0.336], n: 8, m: 6 });
  }
  teil(b, leib);
  // untere Schale etwas dunkler
  const u = new Bau();
  const schale = new THREE.SphereGeometry(0.366, 36, 14, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38);
  u.dazu(schale, tief, { s: [1, 1.02, 0.86] });
  teil(u, leib);
  // Augen verschieden groß, in Messingfassungen, wie Bullaugen
  const augen = [-1, 1].map((s, i) => {
    const r = auge[i],
      g = new THREE.Group(),
      q = new Bau();
    g.position.set(s * 0.125, 0.155, 0.255);
    g.rotation.set(-0.32, s * 0.3, 0);
    q.rolle(r * 1.16, r * 1.22, 0.09, FARBE.messing, { r: [Math.PI / 2, 0, 0], n: 28 });
    q.kugel(r, 0xfffdf6, { p: [0, 0, 0.03], s: [1, 1, 0.55], n: 24, m: 18 });
    teil(q, g);
    const p = new Bau();
    p.kugel(r * 0.52, DUNKEL, { s: [1, 1, 0.4], n: 18, m: 14 }).kugel(r * 0.2, 0xffffff, {
      p: [-r * 0.18, r * 0.2, r * 0.2],
      s: [1, 1, 0.4],
      n: 10,
      m: 8,
    });
    const pupille = teil(p, g, [0, 0, 0.03 + r * 0.47], { schatten: false, empfang: false });
    // Lid: halbe Schale, dreht sich beim Blinzeln nach vorn
    const l = new Bau();
    l.dazu(new THREE.SphereGeometry(r * 1.07, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), haut, { s: [1, 1, 0.62] });
    const lid = teil(l, g, [0, 0, 0.03], { schatten: false });
    lid.rotation.x = -0.9;
    kopf.add(g);
    return { pupille, lid, r };
  });
  const mund = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.014, 8, 18, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x5a2f2a, roughness: 0.7 }),
  );
  mund.position.set(0, -0.09, 0.303);
  mund.rotation.set(0.25, 0, Math.PI);
  kopf.add(mund);
  // Aufziehschlüssel auf dem Kopf
  const schluessel = new THREE.Group(),
    k = new Bau();
  k.rolle(0.022, 0.022, 0.13, FARBE.dunkelmessing, { p: [0, 0.05, 0] });
  for (const s of [-1, 1]) k.ring(0.052, 0.018, FARBE.messing, { p: [s * 0.062, 0.14, 0], n: 18, s: [1, 1, 0.8] });
  teil(k, schluessel);
  schluessel.position.set(0, 0.34, 0);
  leib.add(schluessel);
  // Arme
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group(),
      q = new Bau();
    a.position.set(s * 0.33, -0.06, 0.06);
    q.stange([0, 0, 0], [s * 0.1, -0.11, 0.05], 0.028, FARBE.stahl, { n: 10 }).kugel(0.034, FARBE.messing, {});
    q.kugel(0.05, tief, { p: [s * 0.115, -0.13, 0.06], n: 14, m: 10 });
    teil(q, a);
    leib.add(a);
    return a;
  });
  // Kette mit den geholten Rädern, pendelt
  const kette = new THREE.Group(),
    haken = new Bau();
  kette.position.set(0, -0.35, 0.05);
  haken.stange([0, 0.02, 0], [0, -0.1, 0], 0.014, FARBE.dunkelmessing);
  teil(haken, kette);
  leib.add(kette);
  const beute = Array.from({ length: 8 }, (_, i) => {
    const m = new THREE.Mesh(radGeo, MESSING);
    m.scale.setScalar(0.52);
    m.position.set(i % 2 ? 0.035 : -0.035, -0.17 - i * 0.12, 0.02 * (i % 2 ? 1 : -1) * 2);
    m.castShadow = true;
    m.visible = false;
    kette.add(m);
    return m;
  });
  let laune = "ruhig",
    schwung = 0,
    tempoS = 0,
    altY = 0,
    drehung = 0;
  return {
    ding,
    leib,
    nr,
    tick(dt, t, rollt = 0) {
      const v = (t + nr * 1.7) % 3.9,
        zu = laune === "schwindel" ? 0.45 : v < 0.14 ? 1 : 0;
      augen.forEach(({ pupille, lid, r }, i) => {
        lid.rotation.x = -0.9 + zu * 2.1;
        const w = laune === "schwindel" ? t * 9 + i * 2 : 0,
          blick = { ruhig: [Math.sin(t * 0.7 + nr) * 0.25, 0], fahrt: [0.32, 0.05], schreck: [0, -0.32], froh: [0, 0.15] }[laune] ?? [
            Math.cos(w) * 0.35,
            Math.sin(w) * 0.35,
          ];
        pupille.position.x += (blick[0] * r - pupille.position.x) * 0.25;
        pupille.position.y += (blick[1] * r - pupille.position.y) * 0.25;
        pupille.scale.setScalar(laune === "schreck" ? 0.72 : 1);
      });
      drehung -= rollt * 11;
      for (const m of rollen) m.rotation.z = m.userData.oben ? drehung : -drehung;
      schluessel.rotation.y += dt * (laune === "fahrt" ? 5 : laune === "froh" ? 9 : 0.5);
      const y = ding.position.y,
        a = dt ? (y - altY) / dt : 0;
      altY = y;
      tempoS += (-schwung * 42 - tempoS * 3.2 - rollt * 55 + Math.max(-3, Math.min(3, a)) * 0.6) * dt;
      schwung = Math.max(-0.9, Math.min(0.9, schwung + tempoS * dt));
      kette.rotation.z = schwung;
      arme.forEach((g, i) => {
        const s = i ? 1 : -1,
          ziel =
            laune === "schreck"
              ? s * (2.1 + Math.sin(t * 26 + i) * 0.4)
              : laune === "froh"
                ? s * (2.2 + Math.sin(t * 13) * 0.35)
                : laune === "fahrt"
                  ? s * 0.45 + Math.sin(t * 3 + i) * 0.1
                  : Math.sin(t * 1.6 + i) * 0.06;
        g.rotation.z += (ziel - g.rotation.z) * 0.3;
      });
      kopf.position.y = Math.sin(t * 2.2 + nr) * 0.006;
    },
    haltung(neu) {
      laune = neu;
      mund.rotation.z = neu === "schreck" || neu === "schwindel" ? 0 : Math.PI;
      mund.position.y = neu === "schreck" || neu === "schwindel" ? -0.15 : -0.09;
      mund.scale.setScalar(neu === "froh" || neu === "fahrt" ? 1.2 : 1);
    },
    last(n) {
      beute.forEach((m, i) => (m.visible = i < n));
      this.zieheEin(0);
    },
    /** Kette mit den Rädern in den Bauch ziehen, k von 0 bis 1 */
    zieheEin(k) {
      beute.forEach((m, i) => (m.position.y = (-0.17 - i * 0.12) * (1 - k) + 0.33 * k));
    },
  };
}

/** Fangwagen: Stoffkorb auf Rädern mit Kissen. Ursprung = Mitte am Boden */
export const KORB = 0.62; // Höhe des Randes
export function baueWagen() {
  const ding = new THREE.Group(),
    korb = new THREE.Group(),
    b = new Bau();
  // Wanne aus Segeltuch in einem Messinggestell, vorn niedriger Rand
  const T = 0.42,
    B = 0.78,
    unten = 0.16;
  b.dazu(new THREE.BoxGeometry(B * 2, KORB - unten, 0.04), 0xe9dcc0, { p: [0, (KORB + unten) / 2, T], oben: 0xf7eeda });
  b.dazu(new THREE.BoxGeometry(B * 2, KORB - unten, 0.04), 0xb9a983, { p: [0, (KORB + unten) / 2, -T] });
  for (const s of [-1, 1]) b.dazu(new THREE.BoxGeometry(0.04, KORB - unten, T * 2), 0xd3c4a0, { p: [s * B, (KORB + unten) / 2, 0] });
  b.kasten(B * 2, 0.05, T * 2, FARBE.dunkelmessing, { p: [0, unten, 0] });
  for (const z of [-T, T]) b.stange([-B - 0.03, KORB, z], [B + 0.03, KORB, z], 0.03, FARBE.messing, { n: 10 });
  for (const s of [-1, 1]) {
    b.stange([s * B, KORB, -T], [s * B, KORB, T], 0.03, FARBE.messing, { n: 10 });
    for (const z of [-T, T]) b.stange([s * B, unten, z], [s * B, KORB, z], 0.026, FARBE.messing, { n: 10 });
  }
  b.kasten(0.5, 0.2, 0.02, FARBE.rot, { p: [0, 0.38, T + 0.03] }); // aufgenähter Flicken mit Kreuzstich
  for (const [x, y] of [
    [-0.18, 0.38],
    [0, 0.38],
    [0.18, 0.38],
  ])
    for (const d of [-0.7, 0.7]) b.kasten(0.11, 0.022, 0.012, 0xf7eeda, { p: [x, y, T + 0.045], r: [0, 0, d] });
  teil(b, korb);
  const k = new Bau();
  for (const [x, z, f, r] of [
    [-0.45, 0.05, 0x6fa7a0, 0.1],
    [0.02, -0.05, 0xf1cf86, -0.08],
    [0.46, 0.05, 0xd98a72, 0.12],
  ])
    k.kugel(0.3, f, { p: [x, 0.36, z], s: [1, 0.55, 1.1], r: [0, 0, r], n: 22, m: 14 });
  const kissen = teil(k, korb);
  ding.add(korb);
  const raeder = [-0.55, 0.55].map((x) => {
    const q = new Bau();
    q.rolle(0.12, 0.12, 0.9, FARBE.dunkel, { r: [Math.PI / 2, 0, 0], n: 20 }).rolle(0.05, 0.05, 0.94, FARBE.messing, {
      r: [Math.PI / 2, 0, 0],
      n: 6,
    });
    return teil(q, ding, [x, 0.12, 0]);
  });
  let alt = null,
    feder = 0,
    tempo = 0;
  return {
    ding,
    korb,
    stoss: () => (tempo = -3.4),
    tick(zeit) {
      const x = ding.position.x,
        dt = Math.min(zeit, 0.04); // größere Schritte lassen die Feder aufschaukeln
      if (alt !== null) for (const r of raeder) r.rotation.z -= (x - alt) / 0.12;
      alt = x;
      tempo += (-feder * 180 - tempo * 9) * dt;
      feder += tempo * dt;
      korb.scale.y = 1 + Math.max(-0.3, feder);
      kissen.scale.y = 1 + Math.max(-0.4, feder * 1.5);
    },
  };
}

/** Fallhammer. Ursprung = Mitte der Unterkante, der Stiel reicht bis zur Decke (Länge über stiel.scale.y) */
export function baueHammer(halb) {
  const ding = new THREE.Group(),
    b = new Bau(),
    B = halb * 2;
  b.kasten(B, 0.5, 0.5, 0x3a4247, { p: [0, 0.3, 0], oben: 0x59646a });
  b.kasten(B + 0.05, 0.06, 0.54, FARBE.rot, { p: [0, 0.03, 0] });
  b.kasten(B + 0.05, 0.05, 0.54, FARBE.messing, { p: [0, 0.55, 0] });
  for (const y of [0.18, 0.42]) b.kugel(0.03, FARBE.messing, { p: [0, y, 0.25], n: 10, m: 8 });
  teil(b, ding);
  const s = new Bau();
  s.kasten(B * 0.72, 1, 0.3, 0x8c989c, { p: [0, 0.5, 0] });
  const stiel = teil(s, ding, [0, 0.55, 0]);
  return {
    ding,
    stelle(y, decke) {
      ding.position.y = y;
      stiel.scale.y = Math.max(0.1, decke - y - 0.55);
    },
  };
}
