// 3D-Szene der Fahrbahn: Luftkissenbahn mit Maßband, Gleiter mit Fahne und Massestücken, zwei Lichtschranken, Haltemagnet am Start, Zeitmessgerät,
// Umlenkrolle mit Faden und Zugstück am Ende, Kraftsensor. Die Bahn lässt sich um den Start neigen. Maßstäblich, 1 Einheit = 1 m.
import { BoxGeometry, CylinderGeometry, DirectionalLight, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from "three";
import { bausatzVon, fasenQuader, grundplatte, kontaktschatten } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, lichtschrankeGeraet, massband } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { FAHNE, gemesseneZeit, lage, normalisiere, vorbei, type FahrbahnZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 4, el: 16, dist: 1.5, ziel: [0.02, 0.08, 0], schmal: 1.3, schmalQuer: 1.05 },
  nah: { az: 16, el: 16, dist: 0.8, ziel: [-0.45, 0.14, 0], schmal: 1.1 },
};
/** x des Startpunkts (s = 0: Vorderkante der Fahne) und Höhe der Fahrfläche */
const X0 = -0.6, HOEHE = 0.1;
const GLEITER = 0.14;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: FahrbahnZustand = normalisiere(opts.zustand);
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.35, 4], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(0x1c2433);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.25 });
  scene.add(hemisphaerenlicht({ staerke: 1.15 }));
  const sonne = new DirectionalLight(0xffffff, 1.4);
  sonne.position.set(0.5, 1.2, 1);
  scene.add(sonne);

  // Tisch (endet kurz vor der Rolle, das Zugstück hängt frei daneben)
  const tisch = grundplatte(bs, 1.62, 0.46);
  tisch.gruppe.position.set(-0.075, -tisch.oberseite, 0);
  const schatten = kontaktschatten(bs, 1.6, 0.4, 0.7);
  schatten.position.set(-0.075, 0.0006, 0);
  scene.add(tisch.gruppe, schatten);

  // Bahn: Drehpunkt am Start, damit sich die Neigung zum Ende hin auswirkt
  const bahn = new Group();
  bahn.position.set(X0, HOEHE, 0);
  scene.add(bahn);
  const rel = (x: number) => x - X0;
  const profil = new Mesh(bs.geometrie("fb-profil", () => fasenQuader(1.56, 0.035, 0.05, 0.006)), ms.alu);
  profil.position.set(rel(0), -0.0175, 0);
  bahn.add(profil);
  // Luftlöcher als dunkle Punkte
  const loch = new CylinderGeometry(0.0016, 0.0016, 0.001, 8);
  for (let i = 0; i < 64; i++) for (const zz of [-0.012, 0.012]) {
    const m = new Mesh(loch, ms.kunststoffSchwarz);
    m.position.set(rel(-0.76 + i * 0.024), 0.0006, zz);
    bahn.add(m);
  }
  const band = massband(bs, 1.35);
  band.rotation.x = Math.PI / 2;
  band.position.set(0, -0.0175, 0.0262);
  bahn.add(band);
  // Stützen und Gebläseschlauch
  for (const x of [-0.65, 0.6]) {
    const fuss = new Mesh(bs.geometrie("fb-fuss", () => fasenQuader(0.05, HOEHE - 0.035, 0.09, 0.004)), ms.blech(0x3b4252));
    fuss.position.set(x, (HOEHE - 0.035) / 2, 0);
    scene.add(fuss);
  }
  const geblaese = new Mesh(bs.geometrie("fb-geblaese", () => fasenQuader(0.12, 0.08, 0.1, 0.01)), ms.blech(0x45506a));
  geblaese.position.set(-0.45, 0.04, -0.17);
  const schlauch = new Mesh(bs.geometrie("fb-schlauch", () => new CylinderGeometry(0.014, 0.014, 0.19, 12).rotateX(Math.PI / 2)), ms.kunststoffSchwarz);
  schlauch.position.set(-0.45, 0.055, -0.09);
  scene.add(geblaese, schlauch);

  // Haltemagnet und Abschussfeder am Start
  const magnet = new Mesh(bs.geometrie("fb-magnet", () => fasenQuader(0.03, 0.05, 0.045, 0.004)), ms.blech(0x2f5d8a));
  magnet.position.set(rel(X0 - GLEITER - 0.015), 0.025, 0);
  bahn.add(magnet);
  // Abschussfeder beim Anstoßversuch: Windungen zwischen Magnetblock und Gleiter
  const feder = new Group();
  for (let i = 0; i < 6; i++) {
    const ring = new Mesh(bs.geometrie("fb-windung", () => new TorusGeometry(0.01, 0.0018, 8, 20).rotateY(Math.PI / 2)), ms.alu);
    ring.position.set(rel(X0 - GLEITER) + 0.001 + 0.0045 * i, 0.022, 0);
    feder.add(ring);
  }
  bahn.add(feder);

  // Gleiter: Vorderkante der Fahne bei x = 0 der Gruppe
  const gleiter = new Group();
  const korpus = new Mesh(bs.geometrie("fb-gleiter", () => fasenQuader(GLEITER, 0.032, 0.062, 0.008)), ms.blech(0x2f6db5));
  korpus.position.set(-GLEITER / 2, 0.02, 0);
  const fahne = new Mesh(bs.geometrie("fb-fahne", () => new BoxGeometry(FAHNE, 0.072, 0.0015)), ms.kunststoffSchwarz);
  fahne.position.set(-FAHNE / 2, 0.072, 0);
  const stiel = new Mesh(bs.geometrie("fb-fahnenstiel", () => new BoxGeometry(0.004, 0.02, 0.004)), ms.alu);
  stiel.position.set(-FAHNE / 2, 0.042, 0);
  // Zusatzmassen: große Scheiben zu 50 g und daneben kleine zu 5 g, damit jede Änderung zu sehen ist
  const massen = Array.from({ length: 6 }, (_, i) => {
    const m = new Mesh(bs.geometrie("fb-masse", () => new CylinderGeometry(0.018, 0.018, 0.007, 24)), ms.messing);
    m.position.set(-0.095, 0.04 + 0.0075 * i, 0);
    return m;
  });
  const kleine = Array.from({ length: 9 }, (_, i) => {
    const m = new Mesh(bs.geometrie("fb-masse-klein", () => new CylinderGeometry(0.011, 0.011, 0.0032, 20)), ms.messing);
    m.position.set(-0.064, 0.038 + 0.004 * i, 0);
    return m;
  });
  const klotz = new Mesh(bs.geometrie("fb-klotz", () => fasenQuader(0.05, 0.035, 0.045, 0.004)), ms.blech(0x8a2f3b));
  klotz.position.set(-0.095, 0.054, 0);
  const klotzName = beschriftung([{ text: "Klotz" }], 0.03);
  klotzName.position.set(-0.095, 0.11, 0.02);
  const sensor = new Group();
  const dose = new Mesh(bs.geometrie("fb-sensor", () => fasenQuader(0.03, 0.022, 0.034, 0.003)), ms.blech(0x3b4252));
  dose.position.set(-0.035, 0.047, 0);
  const sensorName = beschriftung([{ text: "Kraftsensor" }], 0.03);
  sensorName.position.set(-0.01, 0.135, 0.02);
  sensor.add(dose, sensorName);
  gleiter.add(korpus, fahne, stiel, ...massen, ...kleine, klotz, klotzName, sensor);
  bahn.add(gleiter);

  // Umlenkrolle am Ende, Faden und Zugstück
  const rolle = new Mesh(bs.geometrie("fb-rolle", () => new TorusGeometry(0.02, 0.0045, 10, 28)), ms.alu);
  rolle.position.set(rel(0.79), 0.006, 0);
  const halter = new Mesh(bs.geometrie("fb-rollenhalter", () => new BoxGeometry(0.055, 0.008, 0.012)), ms.alu);
  halter.position.set(rel(0.765), -0.008, 0.012);
  bahn.add(rolle, halter);
  const fadenMat = new MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.8 });
  const faden = () => new Mesh(bs.geometrie("fb-faden", () => new CylinderGeometry(0.0012, 0.0012, 1, 6).translate(0, -0.5, 0)), fadenMat);
  const faden1 = faden(), faden2 = faden();
  scene.add(faden1, faden2);
  const zugstueck = new Group();
  const zugTeile = Array.from({ length: 10 }, (_, i) => {
    const m = new Mesh(bs.geometrie("fb-zugscheibe", () => new CylinderGeometry(0.02, 0.02, 0.0055, 24)), ms.messing);
    m.position.y = -0.0055 * i - 0.014;
    return m;
  });
  const haken = new Mesh(bs.geometrie("fb-haken", () => new CylinderGeometry(0.002, 0.002, 0.014, 8)), ms.alu);
  haken.position.y = -0.006;
  const zugName = beschriftung([{ text: "Zugstück" }], 0.03);
  zugName.position.set(-0.09, -0.06, 0);
  zugstueck.add(haken, ...zugTeile, zugName);
  scene.add(zugstueck);

  // Lichtschranken
  const schranke = (name: string) => {
    const g = lichtschrankeGeraet(bs, 0.08 + HOEHE - 0.012);
    const t = beschriftung([{ text: name }], 0.035);
    t.position.set(0, HOEHE + (name.endsWith("1") ? 0.165 : 0.235), 0);
    g.gruppe.add(t);
    scene.add(g.gruppe);
    return { ...g, name: t };
  };
  const l1 = schranke("Schranke 1"), l2 = schranke("Schranke 2");
  const l2allein = beschriftung([{ text: "Schranke" }], 0.035);
  l2allein.position.set(0, HOEHE + 0.19, 0);
  // Schild der einzelnen Schranke statt „Schranke 2“
  l2.gruppe.add(l2allein);

  // Zeitmessgerät hinter der Bahn
  const geraet = digitalGeraet(bs, "fb-zeit", 0.18);
  geraet.gruppe.position.set(0.15, 0.085, -0.19);
  const sockel = new Mesh(bs.geometrie("fb-sockel", () => fasenQuader(0.2, 0.085, 0.1, 0.004)), ms.blech(0x3b4252));
  sockel.position.set(0.15, 0.0425, -0.19);
  scene.add(sockel);
  scene.add(geraet.gruppe);

  const de = (v: number, s: number) => v.toFixed(s).replace(".", ",");
  const spanne = (m: Mesh, von: Vector3, nach: Vector3) => {
    const d = nach.clone().sub(von);
    m.position.copy(von);
    m.scale.y = Math.max(1e-4, d.length());
    m.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), d.normalize());
  };
  const zeichne = () => {
    const t = opts.uhr.t;
    const winkel = -(z.neigung * Math.PI) / 180;
    bahn.rotation.z = winkel;
    const { s } = lage(z, t);
    // Die Fahne steht am Start bei x = X0 (Vorderkante)
    gleiter.position.x = s;
    magnet.visible = z.halt === 1 || t === 0;
    const gramm = Math.round(z.zu * 1000);
    massen.forEach((m, k) => { m.visible = k < Math.floor(gramm / 50) && !z.klotz; });
    kleine.forEach((m, k) => { m.visible = k < Math.round((gramm % 50) / 5) && !z.klotz; });
    feder.visible = z.versuch === 0;
    klotz.visible = klotzName.visible = z.klotz === 1;
    sensor.visible = z.sensor === 1;
    const zug = z.versuch === 1;
    rolle.visible = halter.visible = faden1.visible = faden2.visible = zugstueck.visible = zug;
    if (zug) {
      bahn.updateMatrixWorld(true);
      const von = bahn.localToWorld(new Vector3(s, 0.024, 0));
      const oben = bahn.localToWorld(new Vector3(rel(0.79), 0.0265, 0));
      spanne(faden1, von, oben);
      const haengt = bahn.localToWorld(new Vector3(rel(0.81), 0.006, 0));
      const unten = haengt.y - 0.03 - s;
      zugstueck.position.set(haengt.x, unten, 0);
      spanne(faden2, haengt, new Vector3(haengt.x, unten, 0));
      const n = Math.max(1, Math.round(z.mz / 0.005));
      zugTeile.forEach((m, k) => { m.visible = k < n; });
    }
    const x1 = X0 + z.s1, x2 = X0 + z.s2;
    l1.gruppe.visible = z.zwei === 1;
    l1.gruppe.position.x = x1;
    l2.gruppe.position.x = x2;
    l2.name.visible = z.zwei === 1;
    l2allein.visible = z.zwei !== 1;
    for (const [g, ort] of [[l1, z.s1], [l2, z.s2]] as const) g.setUnterbrochen(!z.halt && s >= ort && s < ort + FAHNE);
    const zeit = vorbei(z, z.s2, t) ? gemesseneZeit(z, z.s2) : null;
    geraet.anzeige.zeige(zeit === null ? "– – –" : de(zeit, 3), "s");
  };
  B.beiZeichnen(() => zeichne());
  zeichne();

  return {
    setZustand(neu) { z = normalisiere(neu); zeichne(); },
    setModus() { /* nur eine Darstellung */ },
    setAnsicht: (id) => B.setAnsicht(id),
    zuruecksetzen: () => B.zuruecksetzen(),
    dispose: () => B.dispose(),
  };
};
