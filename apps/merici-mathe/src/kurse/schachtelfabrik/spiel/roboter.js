// Schnipp, der schwebende Schneideroboter: Körper, Gesicht mit Mimik, Schere, Greifarme.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { matt } from "../../spielwerk/welt.js";

const HELL = 0xf6f0e2,
  ROT = 0xd9593c,
  DUNKEL = 0x24434d;

export function baueRoboter() {
  const g = new THREE.Group(),
    leib = new THREE.Group(),
    kopf = new THREE.Group();
  g.add(leib);
  leib.rotation.x = -0.5; // schaut schräg nach oben zum Kind
  const b = new Bau();
  b.kugel(0.62, HELL, { s: [1, 0.96, 0.9], n: 40, m: 28 });
  b.ring(0.5, 0.05, ROT, { p: [0, -0.37, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.91, 1], n: 48, m: 12 });
  for (const s of [-1, 1]) {
    b.rolle(0.17, 0.17, 0.12, ROT, { p: [s * 0.62, 0.06, 0], r: [0, 0, Math.PI / 2], n: 24 });
    b.kugel(0.1, HELL, { p: [s * 0.68, 0.06, 0], s: [0.6, 1, 1], n: 18 });
  }
  b.stange([0, 0.55, 0], [0.04, 0.82, 0], 0.022, DUNKEL, { n: 10 });
  b.kugel(0.075, ROT, { p: [0.04, 0.87, 0], n: 18 });
  leib.add(b.netz());
  // Gesichtsfeld
  const schild = new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, 0.86);
  schild.rotateX(Math.PI / 2 - 0.08);
  schild.scale(0.62 * 1.03, 0.595 * 1.0, 0.558 * 1.03);
  const feld = new THREE.Mesh(schild, matt(DUNKEL, 0.4));
  kopf.add(feld);
  leib.add(kopf);
  // Augen
  const weiss = new THREE.MeshBasicMaterial({ color: 0xffffff }),
    schwarz = matt(0x14252b, 0.3),
    augen = [-1, 1].map((s) => {
      const a = new THREE.Group(),
        ball = new THREE.Mesh(new THREE.SphereGeometry(0.135, 24, 18), matt(0xfffdf6, 0.4)),
        pupille = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 14), schwarz),
        glanz = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 8), weiss);
      ball.scale.z = 0.5;
      pupille.scale.z = 0.45;
      pupille.position.set(0, -0.005, 0.05);
      glanz.position.set(0.028, 0.034, 0.09);
      a.add(ball, pupille, glanz);
      a.position.set(s * 0.175, 0.1, 0.535);
      a.rotation.y = s * 0.2;
      a.userData = { pupille, glanz };
      kopf.add(a);
      return a;
    });
  const strich = matt(HELL, 0.6),
    mund = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.019, 10, 20, Math.PI), strich),
    brauen = [-1, 1].map((s) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.11, 4, 8), strich);
      m.position.set(s * 0.18, 0.29, 0.5);
      kopf.add(m);
      return m;
    });
  mund.position.set(0, -0.1, 0.56);
  kopf.add(mund);

  // Schere: zwei Klingen unter dem Leib, Spitze im Ursprung von `werkzeug`
  const werkzeug = new THREE.Group(),
    klingen = [-1, 1].map((s) => {
      const k = new THREE.Group(),
        t = new Bau();
      t.dreiecke([[[0, -0.52, 0.02], [0.02, 0.08, 0.02], [s * 0.1, 0.08, 0.02]], [[0, -0.52, -0.02], [s * 0.1, 0.08, -0.02], [0.02, 0.08, -0.02]],
        [[0, -0.52, 0.02], [0, -0.52, -0.02], [s * 0.1, 0.08, 0.02]], [[0, -0.52, -0.02], [s * 0.1, 0.08, -0.02], [s * 0.1, 0.08, 0.02]]], 0xc9d3d6);
      t.kugel(0.05, DUNKEL, { n: 12 });
      t.ring(0.1, 0.034, ROT, { p: [s * 0.11, 0.19, 0], n: 22 });
      const m = t.netz({ beidseitig: true });
      k.add(m);
      werkzeug.add(k);
      return k;
    });
  werkzeug.position.set(0, -0.5, 0.34);
  werkzeug.scale.setScalar(1.5);
  g.add(werkzeug);

  // Arme zum Tragen: greifen links und rechts in die Griffe
  const arme = new THREE.Group(),
    a = new Bau();
  for (const s of [-1, 1]) {
    a.stange([s * 0.5, -0.1, 0], [s * 1.12, -0.6, 0], 0.05, DUNKEL, { n: 12 });
    a.kugel(0.075, ROT, { p: [s * 1.12, -0.6, 0], n: 16 });
    a.stange([s * 1.12, -0.6, 0], [s * 1.12, -2.15, 0], 0.05, DUNKEL, { n: 12 });
    a.kugel(0.1, ROT, { p: [s * 1.12, -2.2, 0], n: 16 });
  }
  arme.add(a.netz());
  arme.visible = false;
  g.add(arme);

  let schnippt = 0,
    laune = 0, // −1 traurig, 0 ruhig, 1 froh
    ziel = 0,
    schaut = [0, 0];
  const setze = () => {
    mund.rotation.z = laune < -0.1 ? 0 : Math.PI;
    mund.position.y = laune < -0.1 ? -0.2 : -0.11;
    mund.scale.set(1 + Math.max(0, laune) * 0.35, 0.45 + Math.abs(laune) * 0.75, 1);
    brauen.forEach((m, i) => {
      const s = i ? 1 : -1;
      m.rotation.z = Math.PI / 2 + s * (laune < 0 ? laune * 0.5 : -0.12);
      m.position.y = 0.29 + Math.max(0, laune) * 0.02;
    });
  };
  setze();
  return {
    g,
    leib,
    arme,
    werkzeug,
    miene: (x) => (ziel = x),
    schnippe: (an) => (schnippt = an ? 1 : 0),
    /** Blick zur Seite und nach oben, −1 bis 1 */
    schau: (x, y) => (schaut = [x, y]),
    lebe(dt, t, ruhig) {
      if (Math.abs(ziel - laune) > 0.01) {
        laune += (ziel - laune) * Math.min(1, dt * 7);
        setze();
      }
      if (!ruhig) leib.position.y = Math.sin(t * 2.1) * 0.045;
      const zu = t % 3.7 < 0.13 ? 0.12 : 1; // blinzeln
      for (const a of augen) {
        a.scale.y = zu;
        const { pupille: p, glanz: q } = a.userData,
          f = Math.min(1, dt * 6);
        p.position.x += (schaut[0] * 0.042 - p.position.x) * f;
        p.position.y += (schaut[1] * 0.04 - 0.005 - p.position.y) * f;
        q.position.x = p.position.x + 0.028;
        q.position.y = p.position.y + 0.038;
      }
      const w = schnippt ? 0.3 + 0.28 * Math.sin(t * 34) : 0.12;
      klingen[0].rotation.z = w;
      klingen[1].rotation.z = -w;
    },
  };
}
