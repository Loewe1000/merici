// 3D-Szene des Franck-Hertz-Versuchs (three.js): Glasröhre mit Glühkathode, Gitter und Auffänger; bei Neon leuchten orange Schichten, bei Quecksilber sitzt die
// Röhre im Ofen (das UV-Licht ist unsichtbar). Das Leuchten kommt aus dem Physik-Kern (physik.ts: leuchtProfil). Schema: Schichten in Falschfarbe, Beschriftung.
// Koordinaten in m: Röhrenachse = x-Achse, Kathode links, Auffänger rechts; Blick von +z.
import {
  AdditiveBlending, NormalBlending, EdgesGeometry, LineBasicMaterial, LineSegments, AmbientLight, BoxGeometry, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry,
  TorusGeometry, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { leuchtProfil, normalisiere, u1, type FhZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 28, el: 14, dist: 0.46, ziel: [0, 0.01, 0] },
  messblick: { az: 0, el: 2, dist: 0.34, ziel: [0.01, 0.01, 0] },
  schema: { az: 0, el: 5, dist: 0.5, ziel: [0, 0.01, 0] },
};
const FARBEN = { real: { bg: 0x05070b }, schema: { bg: 0xf1f4f8 } };
const X_K = -0.085, X_G = 0.065, X_A = 0.08;
const SCHICHTEN = 48;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.12, 1.2], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  let z: FhZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  scene.add(new AmbientLight(0xffffff, 0.75));
  const sonne = new DirectionalLight(0xffffff, 0.9);
  sonne.position.set(0.4, 1, 0.9);
  scene.add(sonne);

  const metall = new MeshStandardMaterial({ color: 0x9aa3ae, metalness: 0.6, roughness: 0.4 });
  const dunkel = new MeshStandardMaterial({ color: 0x22262c, metalness: 0.2, roughness: 0.7 });
  const geraet = new Group();
  scene.add(geraet);

  // Glaskolben
  const glasMat = new MeshBasicMaterial({ color: 0xaed8ff, transparent: true, opacity: 0.1, side: DoubleSide, depthWrite: false });
  const glas = new Mesh(new CylinderGeometry(0.035, 0.035, 0.21, 40, 1, true), glasMat);
  glas.rotation.z = Math.PI / 2;
  glas.renderOrder = 5;
  geraet.add(glas);
  const kappen: Mesh[] = [];
  for (const x of [-0.105, 0.105]) {
    const kappe = new Mesh(new CylinderGeometry(0.036, 0.036, 0.008, 32), dunkel);
    kappe.rotation.z = Math.PI / 2;
    kappe.position.x = x;
    geraet.add(kappe);
    kappen.push(kappe);
  }
  const sockel = new Mesh(new BoxGeometry(0.17, 0.016, 0.07), dunkel);
  sockel.position.y = -0.047;
  geraet.add(sockel);

  // Kathode (Heizung glüht), Gitter, Auffänger mit Zuleitungen
  const kathode = new Mesh(new CylinderGeometry(0.009, 0.009, 0.014, 20), metall);
  kathode.rotation.z = Math.PI / 2;
  kathode.position.x = X_K;
  geraet.add(kathode);
  const gluehen = new Mesh(new CircleGeometry(0.0085, 20), new MeshBasicMaterial({ color: 0xff7a2a, side: DoubleSide }));
  gluehen.rotation.y = Math.PI / 2;
  gluehen.position.x = X_K + 0.0075;
  geraet.add(gluehen);
  const gitter = new Group();
  const ring = new Mesh(new TorusGeometry(0.027, 0.0012, 8, 40), metall);
  ring.rotation.y = Math.PI / 2;
  gitter.add(ring);
  for (let i = -4; i <= 4; i++) {
    const stab = new Mesh(new BoxGeometry(0.0006, 0.054 * Math.cos(Math.asin(Math.abs(i) / 4.6)), 0.0006), metall);
    stab.position.z = (i / 4.6) * 0.027;
    gitter.add(stab);
  }
  gitter.position.x = X_G;
  geraet.add(gitter);
  const auffaenger = new Mesh(new CylinderGeometry(0.025, 0.025, 0.002, 32), metall);
  auffaenger.rotation.z = Math.PI / 2;
  auffaenger.position.x = X_A;
  geraet.add(auffaenger);
  for (const x of [X_K, X_G, X_A]) {
    const draht = new Mesh(new CylinderGeometry(0.0007, 0.0007, 0.04, 6), metall);
    draht.position.set(x, -0.026, 0);
    geraet.add(draht);
  }

  // Leuchtschichten: dünne Scheiben mit additivem Licht
  const farbeNeon = 0xff7a1f, farbeUV = 0x8b5cf6;
  const X_ENDE = X_G - 0.007; // die Leuchtschicht endet kurz vor dem Gitter, damit die Gitterdrähte frei bleiben
  const scheibe = new CylinderGeometry(0.0255, 0.0255, ((X_ENDE - X_K) / SCHICHTEN) * 0.95, 28);
  const schichten = Array.from({ length: SCHICHTEN }, (_, i) => {
    const mat = new MeshBasicMaterial({ color: farbeNeon, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
    const m = new Mesh(scheibe, mat);
    m.rotation.z = Math.PI / 2;
    m.position.x = X_K + ((i + 0.5) * (X_ENDE - X_K)) / SCHICHTEN;
    m.renderOrder = 3;
    geraet.add(m);
    return m;
  });

  // Ofen (nur Quecksilber): Rückwand und Boden mit Heizglühen und ein dünner Rahmen; die Röhre bleibt davor frei sichtbar. Ein Tropfen Quecksilber am Boden.
  const ofen = new Group();
  const ofenMat = new MeshBasicMaterial({ color: 0xffa24a, transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false });
  const wand = new Mesh(new BoxGeometry(0.17, 0.09, 0.002), ofenMat);
  wand.position.z = -0.046;
  ofen.add(wand);
  const boden = new Mesh(new BoxGeometry(0.17, 0.002, 0.09), ofenMat);
  boden.position.y = -0.045;
  ofen.add(boden);
  const rahmen = new LineSegments(new EdgesGeometry(new BoxGeometry(0.17, 0.09, 0.09)), new LineBasicMaterial({ color: 0xd08a3a, transparent: true, opacity: 0.55 }));
  ofen.add(rahmen);
  const tropfen = new Mesh(new SphereGeometry(0.004, 12, 8), new MeshStandardMaterial({ color: 0xd9dee5, metalness: 0.9, roughness: 0.15 }));
  tropfen.position.set(-0.03, -0.0345, 0.01);
  geraet.add(tropfen);
  ofen.position.x = 0;
  geraet.add(ofen);

  // Beschriftung der Realansicht bei Quecksilber: Ofen, Tropfen und der Hinweis, dass das Leuchten unsichtbar ist
  const real = new Group();
  scene.add(real);
  const textReal = (teile: TextTeil[], x: number, y: number, h = 0.011) => {
    const sp = beschriftung(teile, h);
    sp.material.color.setHex(0xe6edf5);
    sp.position.set(x, y, 0.05);
    real.add(sp);
  };
  textReal([{ text: "Ofen" }], 0.085, 0.05, 0.009);
  textReal([{ text: "Quecksilbertropfen" }], -0.03, -0.056, 0.0075);
  // zweizeilig und über der Röhre: unten links sitzt der Knopf „Zurück zur Ansicht“ (gemeinsamer Teil)
  textReal([{ text: "Die Stöße leuchten im UV" }], -0.02, 0.09, 0.0075);
  textReal([{ text: "und sind unsichtbar (siehe Schema)" }], -0.02, 0.08, 0.0075);

  // Schema: Beschriftung
  const schema = new Group();
  scene.add(schema);
  const text = (teile: TextTeil[], x: number, y: number, h = 0.012) => {
    const s: Sprite = beschriftung(teile, h);
    s.material.color.setHex(0x1c2733);
    s.position.set(x, y, 0.04);
    schema.add(s);
  };
  text([{ text: "Kathode" }], X_K, 0.056);
  text([{ text: "Gitter" }], X_G - 0.014, 0.056);
  text([{ text: "Auffänger" }], X_A + 0.022, 0.074);
  text([{ text: "U", kursiv: true }, { text: "1", tief: true }], (X_K + X_G) / 2, -0.07, 0.016);
  text([{ text: "U", kursiv: true }, { text: "2", tief: true }], (X_G + X_A) / 2 + 0.002, -0.07, 0.016);
  const pfeil = new Mesh(new BoxGeometry(X_G - X_K, 0.0012, 0.0012), new MeshBasicMaterial({ color: 0x2563eb }));
  pfeil.position.set((X_K + X_G) / 2, -0.062, 0.03);
  schema.add(pfeil);
  const pfeil2 = new Mesh(new BoxGeometry(X_A - X_G, 0.0012, 0.0012), new MeshBasicMaterial({ color: 0xb8602e }));
  pfeil2.position.set((X_G + X_A) / 2, -0.062, 0.03);
  schema.add(pfeil2);

  const zeichnen = () => {
    const neon = z.gas === 0;
    const { profil, helligkeit } = leuchtProfil(z, SCHICHTEN);
    const schemaAn = modus === "schema";
    for (let i = 0; i < SCHICHTEN; i++) {
      const m = schichten[i]!;
      const mat = m.material as MeshBasicMaterial;
      // Neon: sichtbares Orange; Quecksilber: im Schema in Falschfarbe (UV), in der Realansicht unsichtbar
      const wert = profil[i]! * helligkeit;
      if (neon) { mat.color.setHex(farbeNeon); mat.opacity = schemaAn ? Math.min(0.9, wert * 1.4) : Math.min(0.85, wert * 1.1); }
      else { mat.color.setHex(farbeUV); mat.opacity = schemaAn ? Math.min(0.9, wert * 1.4) : 0; }
      mat.blending = schemaAn ? NormalBlending : AdditiveBlending;
      mat.needsUpdate = true;
    }
    ofen.visible = !neon && modus === "real";
    tropfen.visible = !neon && modus === "real";
    real.visible = !neon && modus === "real";
    for (const k of kappen) k.visible = modus === "real";
    ofenMat.opacity = 0.1; // bei jeder Temperatur halbdurchsichtig: die Röhre bleibt sichtbar
    (gluehen.material as MeshBasicMaterial).color.setHex(u1(z) >= 0 ? 0xff7a2a : 0x663311);
    B.hintergrund(FARBEN[modus].bg);
    glasMat.opacity = modus === "real" ? 0.1 : 0.22;
    glasMat.color.setHex(modus === "real" ? 0xaed8ff : 0x7a8da6);
    schema.visible = schemaAn;
    sockel.visible = modus === "real";
  };
  zeichnen();

  let satz = JSON.stringify([z.gas, u1(z), z.gas === 0 ? z.U2 : z.U2h, z.T]);
  return {
    setZustand(neu: SimZustand) {
      z = normalisiere(neu);
      const s = JSON.stringify([z.gas, u1(z), z.gas === 0 ? z.U2 : z.U2h, z.T]);
      if (s !== satz) { satz = s; zeichnen(); }
    },
    setModus(m) { if (m === modus) return; modus = m; zeichnen(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
