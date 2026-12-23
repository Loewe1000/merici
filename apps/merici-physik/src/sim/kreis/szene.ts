// 3D-Szene: Zentralkraftgerät (Motor, drehende Schiene mit Maßband, Wagen mit Scheiben, Faden zum Kraftsensor in der Achse, Lichtschranke, Anzeigen)
// und Luftkissentisch mit Scheibe am Faden. Maßstäblich, 1 Einheit = 1 m.
import { CatmullRomCurve3, CylinderGeometry, DirectionalLight, Group, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from "three";
import { anzeigeText, LICHTSCHRANKE } from "../kern/geraete";
import { bausatzVon, fasenQuader, grundplatte, kontaktschatten } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, lichtschrankeGeraet, massband } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { FAHNE_R, SENSOR, gemesseneDauer, normalisiere, ort, radius, sensorKraft, type KreisZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 0, el: 36, dist: 1.85, ziel: [0, 0.07, 0.06], schmal: 1.05, schmalQuer: 0.95 },
  oben: { az: 0, el: 84, dist: 1.9, ziel: [0, 0.05, 0.03] },
};
/** Höhe der Fahrfläche der Schiene und der Tischplatte */
const HOEHE = 0.11;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: KreisZustand = normalisiere(opts.zustand);
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.5, 4], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(0x1c2433);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.25 });
  scene.add(hemisphaerenlicht({ staerke: 1.15 }));
  const sonne = new DirectionalLight(0xffffff, 1.4);
  sonne.position.set(0.5, 1.2, 1);
  scene.add(sonne);

  const tisch = grundplatte(bs, 1.4, 1.15);
  tisch.gruppe.position.set(0, -tisch.oberseite, 0.03);
  const schatten = kontaktschatten(bs, 0.9, 0.9, 0.5);
  schatten.position.set(0, 0.0008, 0);
  scene.add(tisch.gruppe, schatten);

  const schild = (text: string, x: number, y: number, zz: number, ziel: Group | typeof scene) => {
    const s = beschriftung([{ text }], 0.04);
    s.position.set(x, y, zz);
    ziel.add(s);
    return s;
  };
  const walze = (name: string, r: number, h: number) => bs.geometrie(`kr-${name}`, () => new CylinderGeometry(r, r, h, 32));
  const fadenMat = new MeshStandardMaterial({ color: 0xf2e9c8, roughness: 0.8 });
  const fadenGeo = () => bs.geometrie("kr-faden", () => new CylinderGeometry(0.0022, 0.0022, 1, 6).rotateZ(-Math.PI / 2).translate(0.5, 0, 0));

  // ---- Zentralkraftgerät
  const geraet = new Group();
  scene.add(geraet);
  const motor = new Mesh(bs.geometrie("kr-motor", () => fasenQuader(0.16, 0.06, 0.16, 0.012)), ms.blech(0x34405a));
  motor.position.y = 0.03;
  const achse = new Mesh(walze("achse", 0.012, 0.05), ms.alu);
  achse.position.y = 0.08;
  geraet.add(motor, achse);

  const arm = new Group();
  arm.position.y = HOEHE;
  geraet.add(arm);
  const schiene = new Mesh(bs.geometrie("kr-schiene", () => fasenQuader(0.92, 0.016, 0.05, 0.004)), ms.alu);
  schiene.position.y = -0.008;
  const band = massband(bs, 0.45);
  band.position.set(0, 0.0004, 0.014);
  const sensor = new Mesh(bs.geometrie("kr-sensor", () => fasenQuader(0.05, 0.04, 0.05, 0.006)), ms.blech(0x8a2f3b));
  sensor.position.y = 0.02;
  const fahne = new Mesh(bs.geometrie("kr-fahne", () => fasenQuader(0.004, 0.055, 0.016, 0.001)), ms.kunststoffSchwarz);
  fahne.position.set(FAHNE_R, 0.02, 0);
  arm.add(schiene, band, sensor, fahne);
  const faden = new Mesh(fadenGeo(), fadenMat);
  faden.position.set(0.02, 0.026, 0);
  arm.add(faden);

  const gegengewicht = new Mesh(bs.geometrie("kr-gegen", () => fasenQuader(0.04, 0.03, 0.046, 0.005)), ms.messing);
  gegengewicht.position.y = 0.015;
  arm.add(gegengewicht);

  const wagen = new Group();
  const korpus = new Mesh(bs.geometrie("kr-wagen", () => fasenQuader(0.07, 0.022, 0.046, 0.005)), ms.blech(0x2f6db5));
  korpus.position.y = 0.024;
  wagen.add(korpus);
  for (const x of [-0.022, 0.022]) for (const zz of [-0.024, 0.024]) {
    const rad = new Mesh(walze("rad", 0.01, 0.006), ms.kunststoffSchwarz);
    rad.rotation.x = Math.PI / 2;
    rad.position.set(x, 0.01, zz);
    wagen.add(rad);
  }
  const stift = new Mesh(walze("stift", 0.004, 0.05), ms.alu);
  stift.position.y = 0.055;
  const scheiben = Array.from({ length: 4 }, (_, i) => {
    const m = new Mesh(walze("scheibe", 0.019, 0.007), ms.messing);
    m.position.y = 0.04 + 0.0078 * i;
    wagen.add(m);
    return m;
  });
  const unbekannt = new Mesh(bs.geometrie("kr-x", () => fasenQuader(0.045, 0.035, 0.04, 0.005)), ms.blech(0x8a2f3b));
  unbekannt.position.y = 0.053;
  wagen.add(stift, unbekannt);
  const fragezeichen = schild("m = ?", 0, 0.13, 0, wagen);
  arm.add(wagen);

  const schranke = lichtschrankeGeraet(bs, HOEHE + 0.035);
  schranke.gruppe.position.set(0, 0, FAHNE_R);
  scene.add(schranke.gruppe);
  const schrankeName = schild("Lichtschranke", 0.18, HOEHE + 0.06, FAHNE_R, scene);

  const anzeige = (name: string, titel: string, x: number, zz: number) => {
    const g = digitalGeraet(bs, name, 0.18);
    g.gruppe.position.set(x, 0, zz);
    scene.add(g.gruppe);
    return { ...g, name: schild(titel, x, 0.15, zz, scene) };
  };
  const tGeraet = anzeige("kr-T", "Umlaufdauer", 0.4, 0.46);
  const fGeraet = anzeige("kr-F", "Kraftsensor", -0.4, 0.46);
  // Netzgerät für den Motor und Leitungen: Motor, Lichtschranke und Kraftsensor (über Schleifkontakte im Sockel)
  const netz = anzeige("kr-U", "Netzgerät", -0.52, -0.3);
  const kabel = (name: string, punkte: [number, number][]) => {
    const m = new Mesh(bs.geometrie(`kr-kabel-${name}`, () => new TubeGeometry(new CatmullRomCurve3(punkte.map(([x, zz]) => new Vector3(x, 0.006, zz))), 48, 0.004, 8)), ms.kunststoffSchwarz);
    scene.add(m);
    return m;
  };
  const leitungen = [
    kabel("netz", [[-0.52, -0.25], [-0.36, -0.14], [-0.08, -0.05]]),
    kabel("kraft", [[-0.06, 0.07], [-0.2, 0.3], [-0.4, 0.42]]),
    kabel("zeit", [[0.07, FAHNE_R + 0.01], [0.2, 0.52], [0.38, 0.49]]),
  ];
  const sensorName = schild("Sensor", 0, HOEHE + 0.09, 0, scene);

  // ---- Luftkissentisch mit Scheibe
  const luft = new Group();
  scene.add(luft);
  const platte = new Mesh(bs.geometrie("kr-luft", () => fasenQuader(1.0, 0.05, 1.0, 0.012)), ms.blech(0x3b4a63));
  platte.position.y = 0.025;
  luft.add(platte);
  const loch = walze("loch", 0.0025, 0.001);
  for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) {
    const m = new Mesh(loch, ms.kunststoffSchwarz);
    m.position.set(i * 0.072, 0.0505, k * 0.072);
    luft.add(m);
  }
  const zapfen = new Mesh(walze("zapfen", 0.012, 0.03), ms.alu);
  zapfen.position.y = 0.065;
  const puck = new Mesh(walze("puck", 0.035, 0.022), ms.blech(0x2f6db5));
  const faden2 = new Mesh(fadenGeo(), fadenMat);
  faden2.position.y = 0.066;
  luft.add(zapfen, puck, faden2);
  const spur = new Mesh(fadenGeo(), bs.material("kr:spur", () => new MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x8a5200 })));
  spur.position.y = 0.053;
  spur.scale.set(1, 2, 2);
  luft.add(spur);
  const scheibeName = schild("Scheibe", 0, 0.13, 0, luft);

  const zeichne = () => {
    const t = opts.uhr.t;
    const scheibe = z.versuch === 1;
    geraet.visible = !scheibe;
    luft.visible = scheibe;
    for (const g of [netz.gruppe, netz.name, ...leitungen, schranke.gruppe, schrankeName, tGeraet.gruppe, tGeraet.name, fGeraet.gruppe, fGeraet.name, sensorName]) g.visible = !scheibe;
    const o = ort(z, t);
    if (scheibe) {
      puck.position.set(o.x, 0.062, -o.y);
      scheibeName.position.set(o.x, 0.13, -o.y);
      faden2.visible = !o.frei;
      faden2.rotation.y = Math.atan2(o.y, o.x);
      faden2.scale.x = Math.hypot(o.x, o.y);
      spur.visible = o.frei;
      if (o.frei) {
        const a = ort({ ...z, schnitt: false }, 1.25);
        const d = new Vector3(o.x - a.x, 0, -(o.y - a.y));
        spur.position.set(a.x, 0.053, -a.y);
        spur.rotation.y = Math.atan2(-d.z, d.x);
        spur.scale.x = Math.max(1e-4, d.length());
      }
      return;
    }
    const phi = Math.atan2(o.y, o.x);
    arm.rotation.y = phi;
    const r = radius(z);
    wagen.position.x = r;
    gegengewicht.position.x = -r;
    netz.anzeige.zeige(anzeigeText(z.U, 0.1), "V");
    faden.scale.x = Math.max(0.01, r - 0.035 - 0.02);
    const n = Math.round((z.m - 0.05) / 0.05);
    scheiben.forEach((m, i) => { m.visible = !z.unbek && i < n; });
    stift.visible = !z.unbek && n > 0;
    unbekannt.visible = fragezeichen.visible = z.unbek === 1;
    // Die Fahne steht vorn (bei 270°) in der Lichtschranke
    const vorn = ((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    schranke.setUnterbrochen(Math.abs(vorn - 1.5 * Math.PI) < 0.03);
    tGeraet.anzeige.zeige(anzeigeText(gemesseneDauer(z), LICHTSCHRANKE.aufloesung), "s");
    const F = sensorKraft(z);
    fGeraet.anzeige.zeige(z.verdeckt ? "– – –" : F === null ? "OL" : anzeigeText(F, SENSOR.aufloesung), "N");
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
