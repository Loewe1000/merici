// 3D-Szene zum Pendel: Stativ, Schraubenfeder mit Massestück oder Fadenpendel, Bewegungssensor auf dem Tisch, Maßstab, Wasserbad oder Pappscheibe,
// beim Erreger ein Motor, der den Aufhänger bewegt. Die Ruhelage liegt immer in gleicher Höhe (der Aufhänger wird dafür am Stativ verschoben),
// die Auslenkung ist maßstäblich.
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, DirectionalLight, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from "three";
import { bausatzVon, fasenQuader, grundplatte, kontaktschatten, muffe, stativstange } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { G, auslenkung, erreger, federkonstante, normalisiere, type PendelZustand } from "./physik";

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
  umgebung(B, { staerke: 1.3 });
  scene.add(hemisphaerenlicht({ staerke: 1.15 }));
  const sonne = new DirectionalLight(0xffffff, 1.4);
  sonne.position.set(0.6, 1.2, 0.9);
  scene.add(sonne);

  const gp = grundplatte(bs, 0.6, 0.34);
  gp.gruppe.position.set(-0.05, -gp.oberseite, 0);
  const schatten = kontaktschatten(bs, 0.6, 0.34, 0.8);
  schatten.position.set(-0.05, -gp.oberseite + 0.0005, 0);
  scene.add(gp.gruppe, schatten);

  // Stativ mit Querarm
  const stativ = stativstange(bs, { hoehe: 1.18, radius: 0.007 });
  stativ.position.set(-0.19, 0, -0.02);
  scene.add(stativ);
  const kopf = new Group();
  scene.add(kopf);
  const klemme = muffe(bs);
  klemme.position.set(-0.19, 0, -0.02);
  const arm = new Mesh(bs.geometrie("pendel-arm", () => new CylinderGeometry(0.005, 0.005, 0.21, 10).rotateZ(Math.PI / 2)), ms.alu);
  arm.position.set(-0.09, 0, -0.01);
  kopf.add(klemme, arm);

  // Motor des Erregers mit Exzenterscheibe
  const motor = new Group();
  const gehaeuse = new Mesh(bs.geometrie("pendel-motor", () => fasenQuader(0.075, 0.045, 0.05, 0.004)), ms.blech(0x3b4252));
  gehaeuse.position.set(-0.04, 0.033, -0.012);
  const scheibe = new Mesh(bs.geometrie("pendel-exz", () => new CylinderGeometry(0.018, 0.018, 0.008, 24).rotateX(Math.PI / 2)), ms.messing);
  scheibe.position.set(0, 0.022, 0.018);
  const zapfen = new Mesh(bs.geometrie("pendel-zapfen", () => new CylinderGeometry(0.003, 0.003, 0.014, 10).rotateX(Math.PI / 2)), ms.kunststoffSchwarz);
  const motorName = beschriftung([{ text: "Erreger" }], 0.03);
  motorName.position.set(0.075, 0.04, 0);
  motor.add(gehaeuse, scheibe, zapfen, motorName);
  kopf.add(motor);

  // Feder: Schraube mit Höhe 1, wird in y gestreckt; Ösen als kurze Drähte
  const WINDUNGEN = 24;
  const punkte = Array.from({ length: WINDUNGEN * 12 + 1 }, (_, i) => {
    const u = i / (WINDUNGEN * 12), w = u * WINDUNGEN * 2 * Math.PI;
    return new Vector3(0.015 * Math.cos(w), -u, 0.015 * Math.sin(w));
  });
  const feder = new Mesh(new TubeGeometry(new CatmullRomCurve3(punkte), WINDUNGEN * (B.leicht ? 8 : 12), 0.0016, 6, false), new MeshStandardMaterial({ color: 0xc9d1dc, metalness: 0.85, roughness: 0.3 }));
  scene.add(feder);
  const draht = () => new Mesh(bs.geometrie("pendel-draht", () => new CylinderGeometry(0.0013, 0.0013, 1, 6).translate(0, -0.5, 0)), ms.alu);
  const oben = draht(), unten = draht();
  scene.add(oben, unten);

  // Massestück: Gewichtsteller mit Schlitzgewichten zu je 50 g
  const stueck = new Group();
  const teller = new Mesh(bs.geometrie("pendel-teller", () => new CylinderGeometry(0.031, 0.031, 0.006, 28)), ms.alu);
  const stab = new Mesh(bs.geometrie("pendel-stab", () => new CylinderGeometry(0.003, 0.003, 1, 10).translate(0, 0.5, 0)), ms.alu);
  const scheiben = Array.from({ length: 10 }, () => new Mesh(bs.geometrie("pendel-scheibe", () => new CylinderGeometry(0.029, 0.029, 0.0058, 28)), ms.messing));
  const haken = new Mesh(bs.geometrie("pendel-haken", () => new CylinderGeometry(0.002, 0.002, 0.018, 8).translate(0, 0.009, 0)), ms.alu);
  stueck.add(teller, stab, haken, ...scheiben);
  const pappe = new Mesh(bs.geometrie("pendel-pappe", () => new CylinderGeometry(0.052, 0.052, 0.003, 32)), new MeshStandardMaterial({ color: 0xb08b58, roughness: 0.9 }));
  stueck.add(pappe);
  scene.add(stueck);
  const kugel = new Mesh(bs.geometrie("pendel-kugel", () => new SphereGeometry(1, 24, 16)), ms.messing);
  const faden = new Mesh(bs.geometrie("pendel-faden", () => new CylinderGeometry(0.0009, 0.0009, 1, 6).translate(0, -0.5, 0)), ms.kunststoffGrau);
  scene.add(kugel, faden);

  // Wasserbad: Becherglas auf einem Laborboy, die Wasseroberfläche liegt über dem höchsten Punkt des Massestücks
  const bad = new Group();
  const platte = () => new Mesh(bs.geometrie("pendel-boyplatte", () => fasenQuader(0.15, 0.012, 0.15, 0.002)), ms.alu);
  const boyOben = platte(), boyUnten = platte();
  boyOben.position.y = 0.154;
  boyUnten.position.y = 0.006;
  bad.add(boyOben, boyUnten);
  for (const s of [-1, 1]) {
    const schere = new Mesh(bs.geometrie("pendel-schere", () => new BoxGeometry(0.008, 0.19, 0.008)), ms.blech(0x3b4252));
    schere.position.set(0, 0.08, 0.05);
    schere.rotation.z = s * 0.82;
    bad.add(schere);
  }
  const glas = new Mesh(new CylinderGeometry(0.07, 0.07, 0.27, 32, 1, true), new MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.2, depthWrite: false, side: 2 }));
  glas.position.y = 0.295;
  const wasser = new Mesh(new CylinderGeometry(0.067, 0.067, 0.24, 32), new MeshStandardMaterial({ color: 0x3b82d6, transparent: true, opacity: 0.28, depthWrite: false }));
  wasser.position.y = 0.28;
  bad.add(glas, wasser);
  scene.add(bad);

  // Bewegungssensor: beim Federpendel unter dem Stück, beim Fadenpendel seitlich in Höhe der Kugel
  const sensor = new Group();
  const dose = new Mesh(bs.geometrie("pendel-sensor", () => fasenQuader(0.07, 0.028, 0.06, 0.006)), ms.blech(0x2f5d8a));
  dose.position.y = 0.014;
  const gitter = new Mesh(bs.geometrie("pendel-gitter", () => new CylinderGeometry(0.02, 0.02, 0.004, 24)), ms.kunststoffSchwarz);
  gitter.position.y = 0.03;
  const sensorName = beschriftung([{ text: "Sensor" }], 0.03);
  sensorName.position.set(0.085, 0.02, 0);
  sensor.add(dose, gitter, sensorName);
  scene.add(sensor);
  const seite = new Group();
  const pfosten = new Mesh(bs.geometrie("pendel-pfosten", () => new CylinderGeometry(0.006, 0.006, 0.2, 10)), ms.alu);
  pfosten.position.set(0.21, 0.1, 0);
  const fuss = new Mesh(bs.geometrie("pendel-pfostenfuss", () => new CylinderGeometry(0.04, 0.044, 0.01, 24)), ms.blech(0x2a2d34));
  fuss.position.set(0.21, 0.005, 0);
  const dose2 = new Mesh(bs.geometrie("pendel-sensor-seite", () => fasenQuader(0.03, 0.07, 0.06, 0.006)), ms.blech(0x2f5d8a));
  dose2.position.set(0.2, 0.2, 0);
  const gitter2 = new Mesh(bs.geometrie("pendel-gitter-seite", () => new CylinderGeometry(0.02, 0.02, 0.004, 24).rotateZ(Math.PI / 2)), ms.kunststoffSchwarz);
  gitter2.position.set(0.183, 0.2, 0);
  const seitenName = beschriftung([{ text: "Sensor" }], 0.03);
  seitenName.position.set(0.21, 0.26, 0);
  seite.add(pfosten, fuss, dose2, gitter2, seitenName);
  scene.add(seite);

  // Sensor am Aufhänger (Kraftmessung und Wasserbad): sitzt unter dem Arm, die Feder hängt daran
  const oberSensor = new Group();
  const kasten = new Mesh(bs.geometrie("pendel-kraftsensor", () => fasenQuader(0.05, 0.03, 0.035, 0.004)), ms.blech(0x2f5d8a));
  kasten.position.y = -0.022;
  const kabelweg = new CatmullRomCurve3([new Vector3(-0.025, -0.022, 0), new Vector3(-0.08, -0.04, 0.01), new Vector3(-0.17, -0.03, 0), new Vector3(-0.19, -0.14, -0.012)]);
  const leitung = new Mesh(new TubeGeometry(kabelweg, 32, 0.0022, 6, false), ms.kunststoffSchwarz);
  const kraftName = beschriftung([{ text: "Kraftsensor" }], 0.03);
  kraftName.position.set(0.11, -0.022, 0);
  const wegName = beschriftung([{ text: "Sensor" }], 0.03);
  wegName.position.set(0.09, -0.022, 0);
  oberSensor.add(kasten, leitung, kraftName, wegName);
  kopf.add(oberSensor);

  // Schnur des Erregers: vom Exzenterzapfen über eine Rolle zur Feder
  const rolle = new Mesh(bs.geometrie("pendel-rolle", () => new TorusGeometry(0.008, 0.0025, 8, 20)), ms.alu);
  rolle.position.set(0, 0.012, 0.004);
  const schnur1 = draht(), schnur2 = draht();
  kopf.add(rolle, schnur1, schnur2);
  const spanne = (m: Mesh, von: Vector3, nach: Vector3) => {
    const d = nach.clone().sub(von);
    m.position.copy(von);
    m.scale.y = d.length();
    m.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), d.normalize());
  };

  // Marke in Höhe der Ruhelage
  const marke = new Group();
  const zeiger = new Mesh(bs.geometrie("pendel-marke", () => new BoxGeometry(0.13, 0.0035, 0.002)), new MeshStandardMaterial({ color: 0xe0362c, roughness: 0.6, emissive: 0x5a0d08 }));
  zeiger.position.set(0.008, 0, 0);
  const markeName = beschriftung([{ text: "Mitte" }], 0.03);
  markeName.position.set(0.1, 0, 0);
  marke.add(zeiger, markeName);
  marke.position.set(-0.01, RUHE, -0.04);
  scene.add(marke);
  // Halter des Maßstabs: Querstab mit Muffe am Stativ
  const halterStab = new Mesh(bs.geometrie("pendel-halterstab", () => new CylinderGeometry(0.004, 0.004, 0.12, 10).rotateZ(Math.PI / 2)), ms.alu);
  halterStab.position.set(-0.13, RUHE - 0.07, -0.045);
  const halterMuffe = muffe(bs);
  halterMuffe.position.set(-0.19, RUHE - 0.07, -0.025);
  const halter0 = new Group();
  halter0.add(halterStab, halterMuffe);
  scene.add(halter0);

  // Maßstab hinter dem Stück: Striche alle 1 cm um die Ruhelage
  const massstab = new Group();
  massstab.add(new Mesh(bs.geometrie("pendel-lineal", () => new BoxGeometry(0.028, 0.17, 0.003)), new MeshStandardMaterial({ color: 0xf4f0df, roughness: 0.7 })));
  const strich = new MeshStandardMaterial({ color: 0x1b2230, roughness: 0.8 });
  for (let k = -8; k <= 8; k++) {
    const s = new Mesh(bs.geometrie(`pendel-strich:${k % 5 === 0}`, () => new BoxGeometry(k % 5 === 0 ? 0.018 : 0.01, 0.0012, 0.001)), strich);
    s.position.set(-0.005, k * 0.01, 0.0022);
    massstab.add(s);
    if (k % 5 === 0) {
      const t = beschriftung([{ text: String(k) }], 0.028, { mess: true });
      t.position.set(-0.032, k * 0.01, 0.003);
      massstab.add(t);
    }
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
    feder.visible = oben.visible = unten.visible = stueck.visible = !faden1;
    kugel.visible = faden.visible = faden1;
    bad.visible = !faden1 && z.daempfer === 2;
    pappe.visible = !faden1 && z.daempfer === 1;
    motor.visible = rolle.visible = schnur1.visible = schnur2.visible = z.versuch === 2;
    massstab.visible = halter0.visible = !faden1;
    marke.visible = !faden1 && z.daempfer !== 2;
    sensor.visible = z.sensor === 1 && !faden1 && !amArm && !bad.visible;
    seite.visible = z.sensor === 1 && faden1;
    oberSensor.visible = amArm;
    kraftName.visible = z.kraft === 1;
    wegName.visible = z.kraft !== 1;
    if (faden1) {
      const r = 0.018 + 0.03 * (z.m - 0.1), top = 0.2 + z.l;
      const w = Math.asin(Math.max(-0.9, Math.min(0.9, y / z.l)));
      kopf.position.y = top;
      faden.position.set(0, top, 0);
      faden.scale.y = z.l;
      faden.rotation.z = w;
      kugel.scale.setScalar(r);
      kugel.position.set(z.l * Math.sin(w), top - z.l * Math.cos(w), 0);
      return;
    }
    const h = massHoehe(), n = scheibenZahl();
    const dehnung = (z.m * G) / federkonstante(z);
    // Aufhänger so hoch, dass die Ruhelage in Höhe RUHE liegt
    const halter = RUHE + h / 2 + 0.03 + FEDER_LAENGE + dehnung;
    const haltePunkt = halter + s - (amArm ? SENSOR_HOEHE : 0);
    const mitte = RUHE + y;
    const oberkante = mitte + h / 2;
    kopf.position.y = halter;
    zapfen.position.set(0.012 * Math.sin(2 * Math.PI * z.fE * t), 0.022 + 0.012 * Math.cos(2 * Math.PI * z.fE * t), 0.026);
    if (z.versuch === 2) {
      const r = new Vector3(0.002, 0.018, 0.012);
      spanne(schnur1, zapfen.position, r);
      spanne(schnur2, r, new Vector3(0, s, 0));
    }
    oben.position.set(0, haltePunkt, 0);
    oben.scale.y = 0.015;
    const federOben = haltePunkt - 0.015, federUnten = oberkante + 0.03;
    feder.position.set(0, federOben, 0);
    feder.scale.y = Math.max(0.03, federOben - federUnten);
    unten.position.set(0, federUnten, 0);
    unten.scale.y = 0.014;
    teller.position.y = -h / 2 + 0.003;
    scheiben.forEach((m, k) => { m.visible = k < n; m.position.y = -h / 2 + 0.0092 + 0.0062 * k; });
    stab.position.y = -h / 2;
    stab.scale.y = h + 0.006;
    haken.position.y = h / 2;
    pappe.position.y = -h / 2 - 0.002;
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
