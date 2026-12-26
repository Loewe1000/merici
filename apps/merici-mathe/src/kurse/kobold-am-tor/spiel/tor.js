// Das große Tor mit der Torzahl. Es geht auf, solange der Steinling genug trägt.
import * as THREE from "three";
import { Teile, schein } from "./teile.js";
import { zahlTafel } from "./schrift.js";

const FELS = "#6f5a92",
  FELS2 = "#8b74ab";

export function baueTor(szene) {
  const g = new THREE.Group();
  g.position.set(7.45, 0, 3.3);
  g.rotation.order = "YXZ";
  g.rotation.set(-0.3, -0.5, 0);
  g.scale.setScalar(1.04);
  szene.add(g); // leicht nach hinten geneigt, damit man die Türflügel von oben sieht
  const w = new Teile(41),
    S = "#a393bd",
    S2 = "#8878a8",
    GOLD = "#ffc94f";
  // Vorderseite schaut nach +z der Gruppe, also schräg zum Steg und zur Kamera
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      w.kiste(0.86 - i * 0.03, 0.74, 0.95, i % 2 ? S : S2, { x: d * 1.42, y: 0.37 + i * 0.72, z: 0, wackel: 0.05, ry: (i - 1.5) * 0.05 });
    w.kiste(1.02, 0.2, 1.1, GOLD, { x: d * 1.42, y: 2.98, z: 0 });
    w.kegel(0.42, 0.75, "#a24fc0", { x: d * 1.62, y: 4.25, z: 0, n: 6 });
    w.ball(0.13, GOLD, { x: d * 1.62, y: 4.68 });
    w.zyl(0.42, 0.46, 0.5, S, { x: d * 1.62, y: 3.65, n: 6 });
  }
  w.kiste(2.5, 0.55, 0.92, S, { y: 2.98, z: 0, wackel: 0.04 });
  w.kiste(0.5, 0.75, 1.05, GOLD, { y: 2.98, z: 0.02 });
  w.kiste(3.9, 0.24, 1.15, S2, { y: 3.32, z: 0 });
  for (let i = 0; i < 2; i++) w.kiste(2.7 - i * 0.5, 0.3, 0.7, i % 2 ? S : S2, { x: i * 0.12, y: -0.04, z: 0.75 + i * 0.6, rx: 0.3 });
  for (const d of [-1, 1]) {
    w.kiste(0.5, 1.15, 0.07, "#c23f8a", { x: d * 1.42, y: 1.95, z: 0.56 });
    w.kegel(0.27, 0.3, "#c23f8a", { x: d * 1.42, y: 1.24, z: 0.56, rx: Math.PI, sz: 0.2, n: 4, ry: Math.PI / 4 });
    w.ball(0.13, GOLD, { x: d * 1.42, y: 2.05, z: 0.6, fein: 0, sz: 0.5 });
    w.kiste(0.62, 0.08, 0.1, GOLD, { x: d * 1.42, y: 2.54, z: 0.57 });
  }
  // Felsen drumherum, damit das Tor im Berg sitzt
  for (const [x, y, z, s] of [
    [2.6, 0.8, -0.5, 1.2],
    [3.2, 0.6, 0.6, 0.9],
    [1.5, 1.2, -2.6, 1.6],
    [-0.9, 1.2, -2.7, 1.3],
    [0.2, 2.2, -3, 1.6],
    [3.4, 1.6, -1.8, 1.6],
    [-2.1, 0.2, -1.9, 0.7],
  ])
    w.fels(s, s > 1.3 ? FELS2 : FELS, { x, y, z, sy: 1.2 });
  g.add(w.netz());
  // Schatzkammer dahinter
  const s = new Teile(42);
  s.ball(0.95, "#ffc23d", { y: 0.05, z: -1.2, sy: 0.75, fein: 2, wackel: 0.07, rauh: 0.1 });
  for (let i = 0; i < 8; i++)
    s.ball(0.2, ["#ff5f7e", "#58d6e6", "#e58af0", "#7fe39a"][i % 4], { x: -0.8 + i * 0.23, y: 0.55 + (i % 3) * 0.12, z: -0.95, fein: 0 });
  g.add(s.netz());
  const licht = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9), new THREE.MeshBasicMaterial({ color: "#ffb531" }));
  licht.position.set(0, 1.4, -1.75);
  g.add(licht);
  const glanz = schein("#ffd36a", 8, 0);
  glanz.position.set(0, 1.6, 0.6);
  g.add(glanz);
  // Zwei Flügel mit Beschlag
  const fluegel = [-1, 1].map((d) => {
    const p = new THREE.Group();
    p.position.set(d * 1.02, 0.1, 0.12);
    const t = new Teile(43);
    for (let i = 0; i < 3; i++)
      t.kiste(0.33, [2.37, 2.64, 2.74][i], 0.18, i % 2 ? "#a3593a" : "#8a4630", {
        x: -d * (0.17 + i * 0.34),
        y: 1.3 + (i === 0 ? -0.12 : 0),
        z: 0,
      });
    for (const y of [0.5, 1.35, 2.1]) t.kiste(0.98, 0.17, 0.26, "#4c4668", { x: -d * 0.5, y });
    for (const y of [0.5, 1.35, 2.1]) for (const x of [0.15, 0.5, 0.85]) t.ball(0.07, GOLD, { x: -d * x, y, z: 0.15, fein: 0 });
    t.ring(0.17, 0.045, GOLD, { x: -d * 0.82, y: 0.98, z: 0.2 });
    p.add(t.netz());
    g.add(p);
    return p;
  });
  // Torzahl
  const schild = zahlTafel(2.45, "mindestens");
  schild.position.set(-0.25, 4.75, 0.4);
  g.add(schild);
  const stelle = (auf) => {
    fluegel[0].rotation.y = 1.9 * auf;
    fluegel[1].rotation.y = -1.9 * auf;
    glanz.material.opacity = 0.75 * Math.max(0, auf);
  };
  let soll = 0,
    ist = 0,
    v = 0,
    wackel = 0;
  return {
    g,
    schild,
    zeige: (b) => schild.zeige(b),
    /** Offen oder zu: Die Flügel folgen von selbst, sofort ohne Bewegung */
    stelle(offen, sofort = false) {
      soll = offen ? 1 : 0;
      if (sofort) stelle((ist = soll));
      if (sofort) v = 0;
    },
    /** Jemand rennt gegen das geschlossene Tor */
    ruettle: () => (wackel = 1),
    tick(dt, t) {
      const h = Math.min(dt, 0.04);
      v += ((soll - ist) * 120 - v * 13) * h;
      ist = Math.max(0, ist + v * h);
      wackel *= Math.exp(-dt * 6);
      stelle(ist + (wackel > 0.02 ? Math.abs(Math.sin(t * 45)) * 0.06 * wackel : 0));
    },
  };
}
