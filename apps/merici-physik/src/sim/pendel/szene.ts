// 3D-Szene zum Pendel: Stativ, Schraubenfeder mit Massestück oder Fadenpendel, Bewegungssensor auf dem Tisch, Maßstab, Wasserbad oder Pappscheibe,
// beim Erreger ein Motor, der den Aufhänger bewegt. Die Ruhelage liegt immer in gleicher Höhe (der Aufhänger wird dafür am Stativ verschoben),
// die Auslenkung ist maßstäblich. Die Bauteile stehen in teile.ts.
import { BoxGeometry, type BufferGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { bausatzVon, drehkoerper, muffe, rundQuader, verbinde } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { labor, standschatten } from "../ui/labor";
import { materialSatz } from "../ui/material";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { G, auslenkung, erreger, federkonstante, normalisiere, type PendelZustand } from "./physik";
import {
  aufhaenger, erregerMotor, haken, kraftsensor, laborboy, leitung, massestueck, massstabKoerper, oese, pappscheibe, sensorLiegend, sensorSeitlich,
  stativfuss, tischgeraet, wasserbecher, wendel,
} from "./teile";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 14, el: 10, dist: 1.5, ziel: [-0.04, 0.43, 0], schmal: 1.15 },
  nah: { az: 8, el: 6, dist: 0.62, ziel: [-0.03, 0.31, 0], schmal: 1.15 },
};
/** Höhe der Ruhelage (Mitte des Massestücks) */
const RUHE = 0.3;
/** Höhe der Unterseite des Aufhängersensors unter dem Arm */
const SENSOR_HOEHE = 0.042;
/** Kamera beim Fadenpendel: Die Kugel hängt auf 20 cm Höhe, die ganze Länge soll im Bild sein */
const fadenPosen = (l: number): Record<string, Pose> => {
  const p: Pose = { az: 10, el: 6, dist: Math.max(1.15, 1.75 * l + 0.7), ziel: [-0.04, 0.19 + l / 2, 0], schmal: 1.15 };
  return { aufbau: p, nah: p };
};
const FEDER_LAENGE = 0.11;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: PendelZustand = normalisiere(opts.zustand);
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 3], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(0x1c2433);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  labor(B, { licht: "hell", tisch: { art: "holz", breite: 1.3, tiefe: 0.6, x: -0.04, z: -0.02 }, radius: 0.5, mitte: [-0.04, 0.32, 0], sonne: [-0.3, 1.5, 0.32] });

  // Stativ: Dreifuß, verchromte Stange, Muffe mit Querarm
  const fuss = stativfuss(bs);
  fuss.position.set(-0.19, 0, -0.02);
  const stange = new Mesh(bs.geometrie("pendel-stange", () => drehkoerper([[0.0068, 0.045], [0.0068, 1.19], [0.005, 1.194], [0, 1.194]], bs.seg(20, 12))), ms.chrom);
  stange.position.set(-0.19, 0, -0.02);
  const fussSchatten = standschatten(bs, 0.17, 0.14);
  fussSchatten.position.x = -0.19;
  scene.add(fuss, stange, fussSchatten);
  const kopf = new Group();
  scene.add(kopf);
  const klemme = muffe(bs);
  klemme.position.set(-0.19, 0, -0.02);
  const arm = new Mesh(bs.geometrie("pendel-arm", () => new CylinderGeometry(0.005, 0.005, 0.22, 14).rotateZ(Math.PI / 2)), ms.chrom);
  arm.position.set(-0.095, 0, -0.01);
  const haengung = aufhaenger(bs);
  kopf.add(klemme, arm, haengung);

  // Motor des Erregers mit Exzenterscheibe
  const motor = new Group();
  const scheibe = new Mesh(bs.geometrie("pendel-exz", () => verbinde([
    new CylinderGeometry(0.018, 0.018, 0.006, 32).rotateX(Math.PI / 2),
    new TorusGeometry(0.0165, 0.0015, 6, 32).translate(0, 0, 0.003),
    new CylinderGeometry(0.006, 0.006, 0.009, 16).rotateX(Math.PI / 2),
  ])), ms.messing);
  scheibe.position.set(0, 0.022, 0.018);
  const zapfen = new Mesh(bs.geometrie("pendel-zapfen", () => new CylinderGeometry(0.003, 0.003, 0.014, 10).rotateX(Math.PI / 2)), ms.chrom);
  const motorName = beschriftung([{ text: "Erreger" }], 0.03);
  motorName.position.set(0.075, 0.04, 0);
  motor.add(erregerMotor(bs), scheibe, zapfen, motorName);
  kopf.add(motor);

  // Feder: Wendel aus Stahldraht (runder Querschnitt in jeder Länge) mit Ösen, oben und unten in kurze Haken eingehängt
  const WINDUNGEN = 24, R = 0.015, DRAHT = 0.0014;
  const stahl = bs.material("pendel-federstahl", () => new MeshStandardMaterial({ color: 0xc4ccd6, metalness: 0.9, roughness: 0.26 }));
  const federWendel = wendel(WINDUNGEN, R, DRAHT, bs.seg(16, 10), bs.seg(7, 5), stahl);
  B.beiEntsorgen(() => federWendel.geometrie.dispose());
  const oeseOben = oese(bs, R, DRAHT, 1, stahl), oeseUnten = oese(bs, R, DRAHT, -1, stahl);
  const feder = new Group();
  feder.add(federWendel.mesh, oeseOben, oeseUnten);
  scene.add(feder);
  const draht = () => new Mesh(bs.geometrie("pendel-draht", () => new CylinderGeometry(0.0013, 0.0013, 1, 6).translate(0, -0.5, 0)), ms.alu);
  // oben Stift mit Haken in der Öse, unten ein Haken zwischen Öse und Gewichtsteller
  const oben = draht(), hakenOben = haken(bs, 0.0013, stahl), unten = haken(bs, 0.0013, stahl);
  scene.add(oben, hakenOben, unten);

  // Massestück: Gewichtsteller mit Schlitzgewichten zu je 50 g
  const masse = massestueck(bs);
  const stueck = masse.gruppe;
  B.beiEntsorgen(() => masse.scheiben.dispose());
  const pappe = pappscheibe(bs);
  stueck.add(pappe);
  scene.add(stueck);
  // Fadenpendel: Messingkugel mit Öse am Faden
  const kugel = new Mesh(bs.geometrie("pendel-kugel", () => new SphereGeometry(1, bs.seg(32, 20), bs.seg(22, 14))), ms.messing);
  const kugelOese = new Mesh(bs.geometrie("pendel-kugeloese", () => verbinde([
    new CylinderGeometry(0.0032, 0.0042, 0.004, 14).translate(0, 0.0012, 0),
    new TorusGeometry(0.0028, 0.0008, 6, 16).translate(0, 0.0055, 0),
  ])), ms.chrom);
  const faden = new Mesh(bs.geometrie("pendel-faden", () => new CylinderGeometry(0.0009, 0.0009, 1, 6).translate(0, -0.5, 0)), ms.isolierung(0xe8e0c8));
  scene.add(kugel, kugelOese, faden);

  // Wasserbad: Becherglas auf einem Laborboy, die Wasseroberfläche liegt über dem höchsten Punkt des Massestücks
  const bad = new Group();
  bad.add(laborboy(bs), wasserbecher(bs), standschatten(bs, 0.17, 0.16));
  scene.add(bad);

  // Bewegungssensor: beim Federpendel unter dem Stück, beim Fadenpendel seitlich in Höhe der Kugel
  const sensor = new Group();
  const sensorName = beschriftung([{ text: "Sensor" }], 0.03);
  sensorName.position.set(0.085, 0.02, 0);
  sensor.add(sensorLiegend(bs), standschatten(bs, 0.08, 0.07), sensorName);
  scene.add(sensor);
  const seite = new Group();
  const seitenName = beschriftung([{ text: "Sensor" }], 0.03);
  seitenName.position.set(0.21, 0.26, 0);
  const seitenSchatten = standschatten(bs, 0.09, 0.09);
  seitenSchatten.position.x = 0.21;
  seite.add(sensorSeitlich(bs), seitenSchatten, seitenName);
  scene.add(seite);

  // Messinterface und Frequenzgenerator hinten auf dem Tisch, dorthin laufen alle Kabel
  const interfaceGeraet = tischgeraet(bs, "interface", ["schwarz", "gelb"]);
  interfaceGeraet.gruppe.position.set(0.14, 0, -0.17);
  const generator = tischgeraet(bs, "generator", ["rot", "schwarz"]);
  generator.gruppe.position.set(-0.06, 0, -0.2);
  scene.add(interfaceGeraet.gruppe, generator.gruppe);
  const muendung = (g: typeof generator, i: 0 | 1) => g.buchsen[i].clone().add(g.gruppe.position);
  const v = (x: number, y: number, zz: number) => new Vector3(x, y, zz);
  const vorStecker = (m: Vector3) => [m.clone().add(v(0, -0.004, 0.045)), m.clone().add(v(0, 0, 0.022)), m];
  const sensorKabel = leitung(bs, "schwarz", 0.0023, true);
  const seitenKabel = leitung(bs, "schwarz", 0.0023, true);
  const kraftKabel = leitung(bs, "gelb", 0.0023, true);
  const motorRot = leitung(bs, "rot", 0.0023, true), motorSchwarz = leitung(bs, "schwarz", 0.0023, true);
  const leitungen = [sensorKabel, seitenKabel, kraftKabel, motorRot, motorSchwarz];
  for (const l of leitungen) scene.add(l.gruppe);
  B.beiEntsorgen(() => { for (const l of leitungen) l.dispose(); });
  const mSensor = muendung(interfaceGeraet, 0), mKraft = muendung(interfaceGeraet, 1);
  sensorKabel.setze([v(0, 0.013, -0.036), v(0.002, 0.004, -0.07), v(0.05, 0.003, -0.085), ...vorStecker(mSensor)]);
  seitenKabel.setze([v(0.205, 0.175, -0.036), v(0.222, 0.1, -0.045), v(0.23, 0.006, -0.06), v(0.2, 0.003, -0.085), ...vorStecker(mSensor)]);

  // Sensor am Aufhänger (Kraftmessung und Wasserbad): sitzt unter dem Arm, die Feder hängt daran
  const oberSensor = new Group();
  const kraftName = beschriftung([{ text: "Kraftsensor" }], 0.03);
  kraftName.position.set(0.11, -0.022, 0);
  oberSensor.add(kraftsensor(bs), kraftName);
  kopf.add(oberSensor);
  const kraftWeg = (h: number) => kraftKabel.setze([
    v(-0.032, h - 0.022, 0), v(-0.11, h - 0.038, -0.006), v(-0.185, h - 0.075, -0.03), v(-0.205, 0.09, -0.05),
    v(-0.17, 0.004, -0.085), v(-0.02, 0.003, -0.11), v(0.11, 0.003, -0.09), ...vorStecker(mKraft).slice(1),
  ]);
  const motorWeg = (h: number) => [motorRot, motorSchwarz].forEach((l, i) => {
    const d = i * 0.007, m = muendung(generator, i as 0 | 1);
    l.setze([v(-0.083, h + 0.033 - d, -0.02), v(-0.13, h + 0.035 - d, -0.035), v(-0.21 - d, h - 0.03, -0.04), v(-0.215 - d, 0.12, -0.05),
      v(-0.18, 0.004, -0.11 - d), v(-0.11, 0.003, -0.1 - d), ...vorStecker(m)]);
  });

  // Höhe, für die die Kabel am Arm zuletzt verlegt wurden
  let kraftHoehe = NaN, motorHoehe = NaN;

  // Schnur des Erregers: vom Exzenterzapfen über eine Rolle zur Feder
  const rolle = new Mesh(bs.geometrie("pendel-rolle", () => verbinde([
    new TorusGeometry(0.008, 0.0016, 8, 24),
    new CylinderGeometry(0.0072, 0.0072, 0.002, 24).rotateX(Math.PI / 2),
    new CylinderGeometry(0.0028, 0.0028, 0.006, 12).rotateX(Math.PI / 2),
  ])), ms.messing);
  rolle.position.set(0, 0.012, 0.004);
  const schnur1 = draht(), schnur2 = draht();
  kopf.add(rolle, schnur1, schnur2);
  const d = new Vector3(), runter = new Vector3(0, -1, 0), ueberRolle = new Vector3(0.002, 0.018, 0.012), zumHaken = new Vector3();
  const spanne = (m: Mesh, von: Vector3, nach: Vector3) => {
    d.subVectors(nach, von);
    m.position.copy(von);
    m.scale.y = d.length();
    m.quaternion.setFromUnitVectors(runter, d.normalize());
  };

  // Marke in Höhe der Ruhelage
  const marke = new Group();
  const rot = bs.material("pendel-markenrot", () => new MeshStandardMaterial({ color: 0xe0362c, roughness: 0.5, emissive: 0x5a0d08 }));
  const zeigerGerade = bs.geometrie("pendel-marke", () => new BoxGeometry(0.13, 0.0035, 0.002).translate(0.008, 0, 0));
  // Mit Pappscheibe läuft der Zeiger hinter ihr vorbei, an der Skala bleibt er, wo er ist
  const zeigerGekroepft = bs.geometrie("pendel-marke-kroepf", () => verbinde([
    new BoxGeometry(0.029, 0.0035, 0.002).translate(-0.0425, 0, 0),
    new BoxGeometry(0.101, 0.0035, 0.002).translate(0.0225, 0, -0.016),
    new BoxGeometry(0.002, 0.0035, 0.018).translate(-0.028, 0, -0.008),
  ]));
  const zeiger = new Mesh<BufferGeometry>(zeigerGerade, rot);
  const schieber = new Mesh(bs.geometrie("pendel-schieber", () => new BoxGeometry(0.007, 0.011, 0.007)), rot);
  schieber.position.set(-0.047, 0, -0.003);
  const markeName = beschriftung([{ text: "Mitte" }], 0.03);
  markeName.position.set(0.1, 0, 0);
  marke.add(zeiger, schieber, markeName);
  marke.position.set(-0.01, RUHE, -0.04);
  scene.add(marke);
  // Halter des Maßstabs: Querstab mit Muffe am Stativ
  const halterStab = new Mesh(bs.geometrie("pendel-halterstab", () => new CylinderGeometry(0.004, 0.004, 0.125, 12).rotateZ(Math.PI / 2)), ms.chrom);
  halterStab.position.set(-0.13, RUHE - 0.07, -0.053);
  const halterMuffe = muffe(bs);
  halterMuffe.position.set(-0.19, RUHE - 0.07, -0.02);
  const halterSteg = new Mesh(bs.geometrie("pendel-haltersteg", () => rundQuader(0.016, 0.016, 0.03, 0.003, 1)), ms.guss);
  halterSteg.position.set(-0.19, RUHE - 0.07, -0.043);
  const halter0 = new Group();
  halter0.add(halterStab, halterMuffe, halterSteg);
  scene.add(halter0);

  // Maßstab hinter dem Stück: Striche alle 1 cm um die Ruhelage
  const massstab = new Group();
  massstab.add(massstabKoerper(bs));
  const striche = new Mesh(bs.geometrie("pendel-striche", () => verbinde(Array.from({ length: 17 }, (_, i) => {
    const k = i - 8;
    return new BoxGeometry(k % 5 === 0 ? 0.018 : 0.01, 0.0012, 0.001).translate(-0.005, k * 0.01, 0.0022);
  }))), bs.material("pendel-strich", () => new MeshStandardMaterial({ color: 0x1b2230, roughness: 0.8 })));
  striche.userData.ohneSchatten = true;
  massstab.add(striche);
  for (let k = -5; k <= 5; k += 5) {
    const t = beschriftung([{ text: String(k) }], 0.028, { mess: true });
    t.position.set(-0.032, k * 0.01, 0.003);
    massstab.add(t);
  }
  massstab.position.set(-0.07, RUHE, -0.045);
  scene.add(massstab);

  const scheibenZahl = () => Math.max(1, Math.min(10, Math.round(z.m / 0.05)));
  const massHoehe = () => 0.012 + 0.0062 * scheibenZahl();
  let poseSchluessel = "";
  const pose = () => {
    const s = z.versuch === 1 ? `f${z.l}` : "feder";
    if (s === poseSchluessel) return;
    const erst = poseSchluessel === "";
    poseSchluessel = s;
    if (z.versuch === 1) B.setzePosen(fadenPosen(z.l), "aufbau");
    else if (!erst) B.setzePosen(POSEN, "aufbau");
  };
  const zeichne = () => {
    const t = opts.uhr.t;
    const y = auslenkung(z, t), s = erreger(z, t);
    const faden1 = z.versuch === 1;
    const nass = !faden1 && z.daempfer === 2 && z.versuch === 0;
    const amArm = !faden1 && (z.kraft === 1 || nass);
    feder.visible = oben.visible = hakenOben.visible = unten.visible = stueck.visible = !faden1;
    kugel.visible = faden.visible = faden1;
    bad.visible = !faden1 && z.daempfer === 2;
    pappe.visible = !faden1 && z.daempfer === 1;
    zeiger.geometry = pappe.visible ? zeigerGekroepft : zeigerGerade;
    generator.gruppe.visible = motorRot.gruppe.visible = motorSchwarz.gruppe.visible = z.versuch === 2;
    motor.visible = rolle.visible = schnur1.visible = schnur2.visible = z.versuch === 2;
    massstab.visible = halter0.visible = !faden1;
    marke.visible = !faden1 && z.daempfer !== 2;
    sensor.visible = z.sensor === 1 && !faden1 && !amArm && !bad.visible;
    seite.visible = z.sensor === 1 && faden1;
    oberSensor.visible = kraftKabel.gruppe.visible = amArm;
    sensorKabel.gruppe.visible = sensor.visible;
    seitenKabel.gruppe.visible = seite.visible;
    interfaceGeraet.gruppe.visible = sensor.visible || seite.visible || amArm;
    // in der Ebene der Feder wird geklemmt, wenn direkt am Arm aufgehängt wird
    haengung.visible = !amArm && z.versuch !== 2;
    kugelOese.visible = faden1;
    if (faden1) {
      const r = 0.018 + 0.03 * (z.m - 0.1), top = 0.2 + z.l;
      const w = Math.asin(Math.max(-0.9, Math.min(0.9, y / z.l)));
      kopf.position.y = top;
      faden.position.set(0, top, 0);
      faden.scale.y = z.l;
      faden.rotation.z = w;
      kugel.scale.setScalar(r);
      kugel.position.set(z.l * Math.sin(w), top - z.l * Math.cos(w), 0);
      kugelOese.rotation.z = w;
      kugelOese.position.set((z.l - r) * Math.sin(w), top - (z.l - r) * Math.cos(w), 0);
      return;
    }
    const h = massHoehe(), n = scheibenZahl();
    const dehnung = (z.m * G) / federkonstante(z);
    // Aufhänger so hoch, dass die Ruhelage in Höhe RUHE liegt
    const halter = RUHE + h / 2 + 0.03 + FEDER_LAENGE + dehnung + 0.007;
    const haltePunkt = halter + s - (amArm ? SENSOR_HOEHE : 0);
    const mitte = RUHE + y;
    const oberkante = mitte + h / 2;
    kopf.position.y = halter;
    zapfen.position.set(0.012 * Math.sin(2 * Math.PI * z.fE * t), 0.022 + 0.012 * Math.cos(2 * Math.PI * z.fE * t), 0.026);
    if (z.versuch === 2) {
      spanne(schnur1, zapfen.position, ueberRolle);
      spanne(schnur2, ueberRolle, zumHaken.set(0, s, 0));
    }
    oben.position.set(0, haltePunkt, 0);
    oben.scale.y = 0.0083;
    const federOben = haltePunkt - 0.022, federUnten = oberkante + 0.03;
    feder.position.set(0, federOben, 0);
    const laenge = Math.max(0.03, federOben - federUnten);
    federWendel.setze(laenge);
    oeseUnten.position.y = -laenge;
    hakenOben.position.set(0, federOben + 0.0107, 0);
    unten.position.set(0, oberkante + 0.0192, 0);
    masse.setze(n, h);
    pappe.position.y = -h / 2 - 0.002;
    if (amArm && halter !== kraftHoehe) kraftWeg((kraftHoehe = halter));
    if (z.versuch === 2 && halter !== motorHoehe) motorWeg((motorHoehe = halter));
    stueck.position.set(0, mitte, 0);
  };
  B.beiZeichnen(() => zeichne());
  pose();
  zeichne();

  return {
    setZustand(neu) { z = normalisiere(neu); pose(); zeichne(); },
    setModus() { /* nur eine Darstellung */ },
    setAnsicht: (id) => B.setAnsicht(id),
    zuruecksetzen: () => B.zuruecksetzen(),
    dispose: () => B.dispose(),
  };
};
