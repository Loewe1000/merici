// Der Locher: ein Handstempel mit Gesicht. Stahlring unten, roter Lack, Holzknauf. Hüpft auf das Blatt und locht mit dem ganzen Körper.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { matt } from "../../spielwerk/welt.js";

const ROT = 0xd8452f,
  STAHL = 0xc4ccd2,
  HOLZ = 0xd9a562,
  DUNKEL = 0x2a2230;

export function baueLocher() {
  const g = new THREE.Group(),
    leib = new THREE.Group();
  g.add(leib);
  const rund = (punkte, farbe, rau, metall = 0) => {
    const m = new THREE.Mesh(
      new THREE.LatheGeometry(
        new THREE.CatmullRomCurve3(punkte.map(([x, y]) => new THREE.Vector3(x, y, 0)))
          .getPoints(48)
          .map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)),
        48,
      ),
      new THREE.MeshStandardMaterial({ color: farbe, roughness: rau, metalness: metall }),
    );
    m.castShadow = true;
    leib.add(m);
    return m;
  };
  rund(
    [
      [0.3, 0],
      [0.4, 0.01],
      [0.42, 0.1],
      [0.42, 0.3],
      [0.44, 0.4],
    ],
    STAHL,
    0.3,
    0.75,
  );
  rund(
    [
      [0.44, 0.38],
      [0.62, 0.42],
      [0.82, 0.66],
      [0.88, 1.0],
      [0.8, 1.38],
      [0.56, 1.66],
      [0.3, 1.78],
      [0.24, 1.86],
    ],
    ROT,
    0.32,
  );
  rund(
    [
      [0.22, 1.82],
      [0.24, 1.9],
      [0.42, 1.98],
      [0.53, 2.16],
      [0.48, 2.36],
      [0.28, 2.48],
      [0, 2.51],
    ],
    HOLZ,
    0.55,
  );
  const b = new Bau();
  b.ring(0.45, 0.045, 0xf4e6cf, { p: [0, 0.4, 0], r: [Math.PI / 2, 0, 0], n: 40, m: 10 });
  b.ring(0.26, 0.05, 0xf4e6cf, { p: [0, 1.82, 0], r: [Math.PI / 2, 0, 0], n: 32, m: 10 });
  leib.add(b.netz());
  // Arme
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group(),
      t = new Bau();
    t.stange([0, 0, 0], [s * 0.34, -0.2, 0.05], 0.07, ROT, { n: 12 });
    t.kugel(0.125, 0xf4e6cf, { p: [s * 0.4, -0.23, 0.06], n: 18 });
    a.add(t.netz());
    a.position.set(s * 0.8, 0.95, 0.1);
    leib.add(a);
    return a;
  });
  // Gesicht
  const gesicht = new THREE.Group(),
    weiss = new THREE.MeshBasicMaterial({ color: 0xffffff }),
    schwarz = matt(DUNKEL, 0.25),
    lack = matt(ROT, 0.4);
  gesicht.position.set(0, 1.12, 0);
  leib.add(gesicht);
  const augen = [-1, 1].map((s) => {
    const a = new THREE.Group(),
      ball = new THREE.Mesh(new THREE.SphereGeometry(0.225, 28, 20), matt(0xfffdf6, 0.35)),
      p = new THREE.Mesh(new THREE.SphereGeometry(0.125, 22, 16), schwarz),
      q = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 8), weiss),
      lid = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lack);
    ball.scale.z = 0.55;
    p.scale.z = 0.5;
    p.position.z = 0.09;
    lid.scale.z = 0.62;
    lid.rotation.x = -1.35;
    a.add(ball, p, q, lid);
    a.position.set(s * 0.27, 0.12, 0.78);
    a.rotation.y = s * 0.25;
    a.userData = { p, q, lid };
    gesicht.add(a);
    return a;
  });
  const mund = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 10, 24, Math.PI), schwarz);
  mund.position.set(0, -0.2, 0.86);
  gesicht.add(mund);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 12), matt(0xf08a6c, 0.8));
    w.scale.set(1, 0.65, 0.25);
    w.position.set(s * 0.5, -0.14, 0.7);
    w.rotation.y = s * 0.62;
    gesicht.add(w);
  }
  let laune = 0.4,
    ziel = 0.4,
    blick = [0, 0],
    jubelt = 0;
  const setze = () => {
    mund.rotation.z = laune < 0 ? 0 : Math.PI;
    mund.position.y = laune < 0 ? -0.33 : -0.2;
    mund.scale.set(1 + Math.max(0, laune) * 0.3, 0.35 + Math.abs(laune) * 0.8, 1);
  };
  setze();
  return {
    g,
    leib,
    /** −1 traurig bis 1 froh */
    miene: (x) => (ziel = x),
    /** Blick, −1 bis 1 nach rechts und oben */
    schau: (x, y) => (blick = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]),
    jubel: (an) => (jubelt = an ? 1 : 0),
    lebe(dt, t, ruhig) {
      const f = Math.min(1, dt * 7);
      if (Math.abs(ziel - laune) > 0.01) {
        laune += (ziel - laune) * f;
        setze();
      }
      const zu = t % 4.1 < 0.14 || (t + 1.3) % 9.7 < 0.12,
        lid = zu ? 0.25 : -1.35 + Math.max(0, -laune) * 0.45;
      for (const a of augen) {
        const { p, q, lid: l } = a.userData;
        p.position.x += (blick[0] * 0.085 - p.position.x) * f;
        p.position.y += (blick[1] * 0.08 - p.position.y) * f;
        q.position.set(p.position.x + 0.045, p.position.y + 0.055, 0.155);
        l.rotation.x += (lid - l.rotation.x) * Math.min(1, dt * 24);
      }
      arme.forEach((a, i) => {
        const s = i ? 1 : -1,
          w = jubelt ? 1.5 + Math.sin(t * 11 + i) * 0.25 : laune < -0.2 ? -0.5 : Math.sin(t * 1.7 + i) * 0.06;
        a.rotation.z += (s * w - a.rotation.z) * f;
      });
      if (!ruhig) gesicht.position.y = 1.12 + Math.sin(t * 1.9) * 0.012;
    },
  };
}
