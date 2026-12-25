// 3D-Szene: Zentralkraftgerät (Motor, drehender Alu-Profilarm mit Maßband, Wagen mit Scheiben, Faden zum Kraftsensor in der Achse, Lichtschranke am Stativ, Anzeigen)
// und Luftkissentisch mit Scheibe am Faden. Maßstäblich, 1 Einheit = 1 m. Bauteile in teile.ts.
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { anzeigeText, LICHTSCHRANKE } from "../kern/geraete";
import { bausatzVon, fasenQuader, kabel, stecker } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { labor, standschatten } from "../ui/labor";
import { materialSatz, type IsolierFarbe } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { FAHNE_R, SENSOR, gemesseneDauer, normalisiere, ort, radius, sensorKraft, type KreisZustand } from "./physik";
import {
  armProfil, fasse, gabelSchranke, gegenGewicht, gleitScheibe, kraftSensor, luftTisch, messWagen, motorEinheit, scheibenGeometrie, sensorStecker,
  stiftGeometrie, unbekannterKoerper,
} from "./teile";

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
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  labor(B, { licht: "hell", tisch: { art: "holz", breite: 1.66, tiefe: 1.3, z: 0.03 }, radius: 0.66, mitte: [0, 0.06, 0.06] });

  const schild = (text: string, x: number, y: number, zz: number, ziel: Group | typeof scene) => {
    const s = beschriftung([{ text }], 0.04);
    s.position.set(x, y, zz);
    ziel.add(s);
    return s;
  };
  const fadenMat = new MeshStandardMaterial({ color: 0xf2e9c8, roughness: 0.8 });
  const fadenGeo = () => bs.geometrie("kr-faden", () => new CylinderGeometry(0.0022, 0.0022, 1, 6).rotateZ(-Math.PI / 2).translate(0.5, 0, 0));

  // ---- Zentralkraftgerät
  const geraet = new Group();
  scene.add(geraet);
  /** alles, was sich nie bewegt: wird am Ende je Werkstoff zusammengefasst */
  const fest = new Group();
  geraet.add(fest);
  motorEinheit(bs, fest);
  fest.add(standschatten(bs, 0.17, 0.17));

  const arm = new Group();
  arm.position.y = HOEHE;
  geraet.add(arm);
  const armFest = new Group();
  arm.add(armFest);
  armProfil(bs, armFest);
  kraftSensor(bs, armFest);
  const band = massband(bs, 0.45);
  band.position.set(0, 0.0004, 0.014);
  const fahne = new Mesh(bs.geometrie("kr-fahne", () => fasenQuader(0.004, 0.055, 0.016, 0.001)), ms.kunststoffSchwarz);
  fahne.position.set(FAHNE_R, 0.02, 0);
  arm.add(band);
  armFest.add(fahne);
  fasse(bs, armFest, "arm");
  const faden = new Mesh(fadenGeo(), fadenMat);
  faden.position.set(0.02, 0.026, 0);
  arm.add(faden);

  const gegengewicht = gegenGewicht(bs);
  arm.add(gegengewicht);

  const wagen = messWagen(bs);
  const stift = new Mesh(stiftGeometrie(bs), ms.chrom);
  const scheiben = Array.from({ length: 4 }, (_, i) => {
    const m = new Mesh(scheibenGeometrie(bs), ms.messing);
    m.position.y = 0.04 + 0.0078 * i;
    wagen.add(m);
    return m;
  });
  const unbekannt = unbekannterKoerper(bs);
  wagen.add(stift, unbekannt);
  const fragezeichen = schild("m = ?", 0, 0.13, 0, wagen);
  arm.add(wagen);

  const schranke = gabelSchranke(bs, HOEHE + 0.035);
  schranke.gruppe.position.set(0, 0, FAHNE_R);
  fest.add(schranke.gruppe);
  schild("Lichtschranke", 0.18, HOEHE + 0.06, FAHNE_R, geraet);

  const anzeige = (name: string, titel: string, x: number, zz: number, buchsen = false) => {
    const g = digitalGeraet(bs, name, 0.18, { buchsen });
    g.gruppe.position.set(x, 0, zz);
    const s = standschatten(bs, 0.18, 0.09);
    s.position.x = x;
    s.position.z = zz;
    fest.add(g.gruppe, s);
    return { ...g, name: schild(titel, x, 0.15, zz, geraet) };
  };
  const tGeraet = anzeige("kr-T", "Umlaufdauer", 0.4, 0.46);
  const fGeraet = anzeige("kr-F", "Kraftsensor", -0.4, 0.46);
  // Netzgerät für den Motor und Leitungen: Motor, Lichtschranke und Kraftsensor (über Schleifkontakte an der Welle)
  const netz = anzeige("kr-U", "Netzgerät", -0.52, -0.3, true);
  const v = (x: number, y: number, zz: number) => new Vector3(x, y, zz);
  // Netzgerät zum Motor: Stecker in den Frontbuchsen und in den Buchsen an der linken Sockelseite
  const motorLeitung = (farbe: IsolierFarbe, buchse: Vector3, zz: number, via: Vector3[]) => {
    const mund = buchse.clone().add(netz.gruppe.position);
    const vorn = stecker(bs, farbe), hinten = stecker(bs, farbe);
    vorn.rotation.y = Math.PI;
    vorn.position.copy(mund).add(v(0, 0, 0.019));
    hinten.rotation.y = Math.PI / 2;
    hinten.position.set(-0.11, 0.019, zz);
    fest.add(vorn, hinten, kabel(bs, v(mund.x, mund.y, mund.z + 0.018), v(-0.108, 0.019, zz), farbe, {
      via: [v(mund.x, mund.y - 0.004, mund.z + 0.045), ...via], glatt: true, boden: 0, radius: 0.0028, stecker: false,
    }));
  };
  motorLeitung("rot", netz.buchsen.rot, -0.045, [v(-0.5, 0.004, -0.15), v(-0.36, 0.004, -0.08), v(-0.22, 0.004, -0.07), v(-0.145, 0.014, -0.047)]);
  motorLeitung("schwarz", netz.buchsen.schwarz, -0.015, [v(-0.42, 0.004, -0.14), v(-0.32, 0.004, -0.035), v(-0.21, 0.004, -0.02), v(-0.145, 0.014, -0.016)]);
  // Messleitungen: hinten in die Geräte
  const messLeitung = (von: Vector3, x: number, via: Vector3[]) => {
    const s = sensorStecker(bs);
    s.position.set(x, 0.035, 0.415);
    fest.add(s, kabel(bs, von, v(x, 0.035, 0.388), "schwarz", { via: [...via, v(x, 0.031, 0.368)], glatt: true, boden: 0, radius: 0.0028, stecker: false }));
  };
  messLeitung(v(-0.04, 0.019, 0.098), -0.38, [v(-0.045, 0.01, 0.13), v(-0.09, 0.004, 0.19), v(-0.24, 0.004, 0.25), v(-0.36, 0.004, 0.31)]);
  const aus = schranke.ausgang.clone().add(schranke.gruppe.position);
  messLeitung(aus, 0.36, [v(aus.x + 0.022, aus.y - 0.006, aus.z + 0.002), v(0.046, 0.07, 0.496), v(0.066, 0.012, 0.506), v(0.095, 0.004, 0.51), v(0.13, 0.004, 0.5), v(0.2, 0.004, 0.46), v(0.29, 0.004, 0.35)]);
  schild("Sensor", 0, HOEHE + 0.09, 0, geraet);

  // Die Netze der Geräteanzeigen und die umschaltbare Lampe bleiben dabei erhalten
  fasse(bs, fest, "geraet");

  // ---- Luftkissentisch mit Scheibe
  const luft = new Group();
  scene.add(luft);
  luftTisch(bs, luft);
  luft.add(standschatten(bs, 1.02, 1.02, 0, 0.3));
  const puck = gleitScheibe(bs);
  const faden2 = new Mesh(fadenGeo(), fadenMat);
  faden2.position.y = 0.066;
  luft.add(puck, faden2);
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
