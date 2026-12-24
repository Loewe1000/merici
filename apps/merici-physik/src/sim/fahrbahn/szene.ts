// 3D-Szene der Fahrbahn: Luftkissenbahn mit Maßband, Gleiter mit Fahne und Massestücken, zwei Lichtschranken, Haltemagnet am Start, Zeitmessgerät,
// Umlenkrolle mit Faden und Zugstück am Ende, Kraftsensor. Die Bahn lässt sich um den Start neigen. Maßstäblich, 1 Einheit = 1 m.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from "three";
import { bausatzVon, rundQuader, verbinde } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { labor, standschatten } from "../ui/labor";
import { materialSatz } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { FAHNE, gemesseneZeit, lage, normalisiere, vorbei, type FahrbahnZustand } from "./physik";
import {
  gabelschranke, geblaese, gleiterKoerper, haken, haltemagnet, holzklotz, kraftsensor, laborboy, rueckBuchsen, scheibenStapel, schiene, schrankenKabel, stellfuesse,
  umlenkrolle,
} from "./teile";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 4, el: 16, dist: 1.72, ziel: [0.06, 0.06, 0], schmal: 1.3, schmalQuer: 1.05 },
  nah: { az: 16, el: 16, dist: 0.8, ziel: [-0.45, 0.14, 0], schmal: 1.1 },
};
/** x des Startpunkts (s = 0: Vorderkante der Fahne) und Höhe der Fahrfläche */
const X0 = -0.6, HOEHE = 0.1;
const GLEITER = 0.14;
/** Laborboy unter dem Zeitmessgerät, hoch genug, dass die Schranken die Anzeige nicht verdecken */
const BOY = { x: 0.15, z: -0.19, hoehe: 0.13 };
/** Länge der entspannten Abschussfeder */
const FEDER = 0.025;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: FahrbahnZustand = normalisiere(opts.zustand);
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.35, 4], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  // Holztisch (endet kurz vor der Rolle, das Zugstück hängt frei daneben)
  labor(B, { licht: "hell", tisch: { art: "holz", breite: 1.62, tiefe: 0.56, x: -0.075, z: -0.04 }, radius: 0.85, mitte: [-0.05, 0.06, -0.04] });
  const schatten = (b: number, t: number, x: number, z: number) => { const m = standschatten(bs, b, t, 0); m.position.x = x; m.position.z = z; scene.add(m); return m; };

  // Bahn: Drehpunkt am Start, damit sich die Neigung zum Ende hin auswirkt
  const bahn = new Group();
  bahn.position.set(X0, HOEHE, 0);
  scene.add(bahn);
  const rel = (x: number) => x - X0;
  bahn.add(schiene(bs, rel(-0.78)));
  const band = massband(bs, 1.35);
  band.rotation.x = Math.PI / 2;
  band.position.set(0, -0.0175, 0.0262);
  bahn.add(band);
  // Stellfüße und Gebläse mit Schlauch
  const fuesse = stellfuesse(bs, -0.65, 0.6, HOEHE - 0.035);
  scene.add(fuesse.gruppe);
  schatten(0.04, 0.17, -0.65, 0);
  schatten(0.05, 0.09, 0.6, 0);
  const luft = geblaese(bs, HOEHE - 0.0175);
  // links neben dem Verfahrweg der Schranken, sonst kreuzen deren Stäbe den Schlauch
  luft.position.set(-0.68, 0, -0.17);
  scene.add(luft);
  schatten(0.12, 0.1, -0.68, -0.17);

  // Haltemagnet und Abschussfeder am Start
  const magnet = haltemagnet(bs);
  magnet.position.set(rel(X0 - GLEITER - 0.015), 0.025, 0);
  bahn.add(magnet);
  // Abschussfeder beim Anstoßversuch: Windungen zwischen Magnetblock und Gleiter
  const feder = new Mesh(bs.geometrie("fb-feder", () => verbinde(Array.from({ length: 6 }, (_, i) =>
    new TorusGeometry(0.01, 0.0018, 8, 20).rotateY(Math.PI / 2).translate(0.001 + 0.0045 * i, 0.022, 0)))), ms.chrom);
  feder.position.x = rel(X0 - GLEITER);
  // Haltewinkel der Feder, bleibt auf der Bahn, wenn der Magnet nicht gezeigt wird
  const federHalter = new Mesh(bs.geometrie("fb-federhalter", () => rundQuader(0.002, 0.034, 0.028, 0.0008, 1).translate(rel(X0 - GLEITER) - 0.0008, 0.017, 0)), ms.alu);
  bahn.add(feder, federHalter);

  // Gleiter: Vorderkante der Fahne bei x = 0 der Gruppe
  const gleiter = new Group();
  const korpus = gleiterKoerper(bs, GLEITER, FAHNE);
  const fahne = new Mesh(bs.geometrie("fb-fahne", () => new BoxGeometry(FAHNE, 0.072, 0.0015)), ms.kunststoffSchwarz);
  fahne.position.set(-FAHNE / 2, 0.072, 0);
  // Zusatzmassen: große Scheiben zu 50 g und daneben kleine zu 5 g, damit jede Änderung zu sehen ist
  const massen = scheibenStapel(bs, "gross", 0.018, 0.0068, 0.0075, 0.04, 6);
  massen.gruppe.position.x = -0.095;
  const kleine = scheibenStapel(bs, "klein", 0.011, 0.0032, 0.004, 0.038, 9);
  kleine.gruppe.position.x = -0.064;
  const klotz = holzklotz(bs);
  klotz.position.set(-0.095, 0.054, 0);
  const klotzName = beschriftung([{ text: "Klotz" }], 0.03);
  klotzName.position.set(-0.095, 0.11, 0.02);
  const sensor = new Group();
  const dose = kraftsensor(bs);
  dose.position.set(-0.035, 0.047, 0);
  const sensorName = beschriftung([{ text: "Kraftsensor" }], 0.03);
  sensorName.position.set(-0.01, 0.135, 0.02);
  sensor.add(dose, sensorName);
  gleiter.add(korpus, fahne, massen.gruppe, kleine.gruppe, klotz, klotzName, sensor);
  bahn.add(gleiter);

  // Umlenkrolle am Ende, Faden und Zugstück
  const rolle = umlenkrolle(bs);
  rolle.position.set(rel(0.79), 0.006, 0);
  bahn.add(rolle);
  const fadenMat = bs.material("fb-faden", () => new MeshStandardMaterial({ color: 0xf1ead6, roughness: 0.8 }));
  const faden = () => new Mesh(bs.geometrie("fb-faden", () => new CylinderGeometry(0.0012, 0.0012, 1, 6).translate(0, -0.5, 0)), fadenMat);
  const faden1 = faden(), faden2 = faden();
  scene.add(faden1, faden2);
  const zugstueck = new Group();
  const zugTeile = scheibenStapel(bs, "zug", 0.02, 0.0048, 0.0055, 0, 10);
  // Scheiben von oben (−14 mm) nach unten: der Stapel steht auf seiner untersten Scheibe
  const zugTeller = new Mesh(bs.geometrie("fb-zugteller", () => new CylinderGeometry(0.009, 0.009, 0.003, 18)), ms.chrom);
  const zugHaken = haken(bs);
  const zugName = beschriftung([{ text: "Zugstück" }], 0.03);
  zugName.position.set(-0.09, -0.06, 0);
  zugstueck.add(zugHaken, zugTeile.gruppe, zugTeller, zugName);
  scene.add(zugstueck);

  // Zeitmessgerät auf einem Laborboy hinter der Bahn
  const geraet = digitalGeraet(bs, "fb-zeit", 0.18);
  geraet.gruppe.position.set(BOY.x, BOY.hoehe, BOY.z);
  const boy = laborboy(bs, 0.2, BOY.hoehe, 0.1);
  boy.position.set(BOY.x, 0, BOY.z);
  // Buchsen der beiden Schrankenkabel auf der Rückwand (Gerät 9 cm tief)
  const ziele = [-0.045, 0.045].map((dx) => new Vector3(BOY.x + dx, BOY.hoehe + 0.035, BOY.z - 0.045));
  scene.add(boy, geraet.gruppe, rueckBuchsen(bs, ziele));
  schatten(0.2, 0.1, BOY.x, BOY.z);

  // Lichtschranken, jede mit Kabel zur Rückseite des Zeitmessgeräts
  const schranke = (name: string, ziel: Vector3) => {
    const g = gabelschranke(bs, 0.08 + HOEHE - 0.012);
    const t = beschriftung([{ text: name }], 0.035);
    t.position.set(0, HOEHE + (name.endsWith("1") ? 0.165 : 0.235), 0);
    const fussSchatten = standschatten(bs, 0.036, 0.1, 0);
    g.gruppe.add(t, fussSchatten);
    let ort = 0;
    const kabel = new Mesh(schrankenKabel(bs, ort, ziel, BOY.x), ms.gummi);
    const setOrt = (x: number) => {
      if (x === ort) return;
      ort = g.gruppe.position.x = x;
      kabel.geometry = schrankenKabel(bs, x, ziel, BOY.x);
    };
    scene.add(g.gruppe, kabel);
    return { ...g, name: t, kabel, setOrt };
  };
  const l1 = schranke("Schranke 1", ziele[0]!), l2 = schranke("Schranke 2", ziele[1]!);
  const l2allein = beschriftung([{ text: "Schranke" }], 0.035);
  l2allein.position.set(0, HOEHE + 0.19, 0);
  // Schild der einzelnen Schranke statt „Schranke 2“
  l2.gruppe.add(l2allein);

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
    fuesse.setEnde(HOEHE + (0.6 - X0) * Math.sin(winkel) - 0.035 * Math.cos(winkel));
    const { s } = lage(z, t);
    // Die Fahne steht am Start bei x = X0 (Vorderkante)
    gleiter.position.x = s;
    magnet.visible = z.halt === 1 || t === 0;
    const gramm = Math.round(z.zu * 1000);
    massen.setze(z.klotz ? 0 : Math.floor(gramm / 50));
    kleine.setze(z.klotz ? 0 : Math.round((gramm % 50) / 5));
    feder.visible = federHalter.visible = z.versuch === 0;
    // Die Feder ist am Start zusammengedrückt und entspannt sich mit dem Gleiter
    feder.scale.x = Math.min(1, Math.max(0.12, s / FEDER));
    klotz.visible = klotzName.visible = z.klotz === 1;
    sensor.visible = z.sensor === 1;
    const zug = z.versuch === 1;
    rolle.visible = faden1.visible = faden2.visible = zugstueck.visible = zug;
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
      const k = Math.min(10, n);
      zugTeile.setze(k);
      zugTeile.gruppe.position.y = -0.014 - 0.0055 * (k - 1);
      zugTeller.position.y = -0.0185 - 0.0055 * (k - 1);
    }
    const x1 = X0 + z.s1, x2 = X0 + z.s2;
    l1.gruppe.visible = l1.kabel.visible = z.zwei === 1;
    l1.setOrt(x1);
    l2.setOrt(x2);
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
