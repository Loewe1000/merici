// 3D-Szene „Kraft auf Ströme“: Leiterschaukel im liegenden Hufeisenmagneten und Stromwaage (Leiterrahmen am Kraftsensor, Magnet auf Drehteller).
// Koordinaten in m: y nach oben, Leiter längs z (zum Betrachter). Pfeile zeigen Stromrichtung I und Feldrichtung B, nie die Kraft.
// Nordpol rot, Südpol grün. Rechnung in physik.ts.
import { ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3, type Sprite } from "three";
import { anzeigeText } from "../kern/geraete";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, stativstange } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { koernung, materialSatz } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, ausschlag, normalisiere, sensorKraft, type StromZustand } from "./physik";
import { drehtellerFuss, drehtellerScheibe, hufeisenLiegend, hufeisenStehend, klemme, kraftsensor, leitungsRohr, netzStecker, rahmenKlemme, schaukelGestell, stabKlemmen, waageHalter } from "./teile";

const SCHAUKEL: Record<string, Pose> = {
  aufbau: { az: 28, el: 18, dist: 0.82, ziel: [0.01, 0.09, 0], schmal: 1.0 },
  vorn: { az: 0, el: 2, dist: 0.62, ziel: [0.0, 0.075, 0], schmal: 0.85 },
  oben: { az: 0, el: 82, dist: 0.7, ziel: [0, 0.06, 0], schmal: 0.85 },
};
const WAAGE: Record<string, Pose> = {
  aufbau: { az: 34, el: 18, dist: 0.78, ziel: [0.02, 0.15, 0], schmal: 1.05 },
  vorn: { az: 0, el: 4, dist: 0.74, ziel: [0.02, 0.15, 0], schmal: 0.95 },
  oben: { az: 0, el: 84, dist: 0.62, ziel: [0, 0.07, 0], schmal: 0.9 },
};
const posenFuer = (z: StromZustand) => (z.versuch === 1 ? WAAGE : SCHAUKEL);
const FARBEN = { real: 0x0b1018, schema: 0xf1f4f8 };
/** Höhe der Leitermitte im Magneten */
const Y_LEITER = 0.07;
const Y_PLATTE = 0.018;
/** Oberseite des Labortischs: hier liegt der untere Schenkel des Hufeisenmagneten auf */
const Y_TISCH = 0.008;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: StromZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  let ansicht = opts.ansicht;
  let posen = posenFuer(z);
  const B = baueBuehne(host, { label: opts.label, poses: posen, start: opts.ansicht, zoom: [0.25, 1.5], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, { licht: "hell", tisch: { art: "holz", breite: 0.9, tiefe: 0.56, y: Y_TISCH }, radius: 0.36, mitte: [0, 0.1, 0], sonne: [-0.3, 1.5, 0.45] });

  const zyl = (r: number, l: number) => bs.geometrie(`sw-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(14, 8)));
  const rot = ms.blech(0xc62828), gruen = ms.blech(0x2e7d32);
  const feldMat = bs.material("sw-feld", () => new MeshBasicMaterial({ color: 0x3b82f6 }));
  const stromMat = bs.material("sw-strom", () => new MeshBasicMaterial({ color: 0xf59e0b }));

  // helleres Kupfer als die Stäbe aus dem Materialsatz: der Leiter muss sich vor Magnet und Raum abheben
  const kupfer = bs.material("sw-kupfer", () => koernung(new MeshStandardMaterial({ color: 0xe0935c, metalness: 0.55, roughness: 0.35, emissive: 0x3a1a0a }), { rau: 0.12 }));

  /** Pfeil entlang +y, um die Mitte; die Gruppe wird in die gewünschte Richtung gedreht */
  const pfeil = (laenge: number, mat: MeshBasicMaterial, r = 0.0022) => {
    const g = new Group();
    const schaft = new Mesh(zyl(r, laenge - 0.012), mat);
    schaft.position.y = -0.006;
    const spitze = new Mesh(bs.geometrie(`sw-spitze:${r}`, () => new ConeGeometry(r * 3, 0.014, 14)), mat);
    spitze.position.y = laenge / 2 - 0.007;
    g.add(schaft, spitze);
    return g;
  };
  const zeige = (g: Group, x: number, y: number, zz: number) => g.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(x, y, zz).normalize());
  const schilder: Sprite[] = [];
  const schild = (text: string, h: number, farbe = 0xffffff) => {
    const s = beschriftung([{ text }], h);
    s.material.color.setHex(farbe);
    schilder.push(s);
    return s;
  };

  // ---- Netzgerät mit Anzeige des Stroms, steht auf dem Tisch
  const netz = digitalGeraet(bs, "netz", 0.11);
  netz.gruppe.position.set(0.19, Y_TISCH, 0.05);
  netz.gruppe.rotation.y = -0.35;
  const netzName = schild("Netzgerät", 0.018);
  netzName.position.set(0, 0.09, 0);
  netz.gruppe.add(netzName);
  scene.add(netz.gruppe);
  const netzSchatten = standschatten(bs, 0.11, 0.055, Y_TISCH);
  netzSchatten.position.x = 0.19;
  netzSchatten.position.z = 0.05;
  netzSchatten.rotation.y = -0.35;
  lab.kulisse.add(netzSchatten);
  netz.gruppe.updateMatrixWorld(true);

  // ======== Leiterschaukel: liegendes Hufeisen (Rücken links, Öffnung nach rechts), Stab längs z in der Lücke
  const schaukel = new Group();
  scene.add(schaukel);
  const magnetS = new Group();
  const POL = 0.05; // halbe Lücke in y
  // ein Bügel: obere und untere Hälfte lackiert (beim Wenden tauschen die Farben), blanke Polschuhe an den Enden
  const { oben, unten } = hufeisenLiegend(bs, magnetS, Y_LEITER, rot, gruen);
  const nordS = schild("N", 0.022), suedS = schild("S", 0.022);
  magnetS.add(nordS, suedS);
  const felderS = [-0.02, 0.04].flatMap((x) => [-0.025, 0.025].map((zz) => {
    const p = pfeil(0.05, feldMat, 0.0016);
    p.position.set(x, Y_LEITER, zz);
    magnetS.add(p);
    return p;
  }));
  const bSchild = schild("B", 0.026, 0x60a5fa);
  bSchild.position.set(0.075, Y_LEITER + 0.022, 0.03);
  magnetS.add(bSchild);
  magnetS.position.y = 0;
  schaukel.add(magnetS);
  // Stativ mit Muffe, daran der Rahmen mit den beiden Zuleitungen (Schaukel)
  const Y_AUF = Y_LEITER + K.pendel;
  const L_STAB = 0.15;
  const stativ = stativstange(bs, { hoehe: Y_AUF - Y_TISCH + 0.015 });
  stativ.position.set(-0.15, Y_TISCH, 0);
  schaukel.add(stativ);
  schaukelGestell(bs, schaukel, Y_AUF, L_STAB);
  const pendel = new Group();
  pendel.position.set(0, Y_AUF, 0);
  for (const zz of [-L_STAB / 2, L_STAB / 2]) {
    const d = new Mesh(zyl(0.0016, K.pendel), kupfer);
    d.position.set(0, -K.pendel / 2, zz);
    pendel.add(d);
  }
  const stab = new Mesh(zyl(0.0045, L_STAB), kupfer);
  stab.rotation.x = Math.PI / 2;
  stab.position.y = -K.pendel;
  stabKlemmen(bs, pendel, -K.pendel, L_STAB / 2);
  const iPfeilS = pfeil(0.06, stromMat);
  iPfeilS.position.set(0, -K.pendel, L_STAB / 2 + 0.04);
  const iSchildS = schild("I", 0.026, 0xfbbf24);
  iSchildS.position.set(0.02, -K.pendel + 0.018, L_STAB / 2 + 0.04);
  pendel.add(stab, iPfeilS, iSchildS);
  schaukel.add(pendel);
  // Zuleitungen: Rot steckt am Pluspol. Beim Umpolen (stromUm) sind die Enden vertauscht, sichtbar ist das passende Paar.
  // Grundzustand: Rot hinten, der Strom fließt im Stab nach vorn (+z) wie der Pfeil I
  const stecker = netzStecker(bs, netz.gruppe, 0.11);
  const Y_KABEL = Y_TISCH + 0.0018;
  const P = (x: number, y: number, zz: number) => new Vector3(x, y, zz);
  /** Weg auf dem Tisch: links bzw. rechts am Netzgerät vorbei nach hinten und dort hoch, die Anzeige bleibt frei */
  const weg = (pol: "plus" | "minus", y: number, zz: number) =>
    pol === "plus"
      ? [P(0.118, Y_KABEL, 0.082), P(0.108, Y_KABEL, 0.05 + zz * 0.2), P(0.11, y * 0.45, 0.025 + zz * 0.4), P(0.103, y - 0.018, zz * 0.8)]
      : zz > 0.04
        // Ziel weit vorn: ohne Umweg nach hinten, sonst knickt das Kabel in der Draufsicht spitz zurück
        ? [P(0.25, Y_KABEL, 0.09), P(0.262, y * 0.45, 0.055), P(0.17, y - 0.012, zz * 0.8)]
        : [P(0.248, Y_KABEL, 0.088), P(0.272, Y_KABEL, 0.052), P(0.238, y * 0.45, 0.025 + zz * 0.35), P(0.16, y - 0.012, zz * 0.8)];
  /** Kabel vom Netzgerät zur Klemme bei (0, y, zz): Stecker in beiden Buchsen */
  const leitung = (pol: "plus" | "minus", y: number, zz: number) => {
    const farbe = pol === "plus" ? "rot" : "blau";
    const g = new Group();
    const punkte = [stecker[pol].start, stecker[pol].vor, ...weg(pol, y, zz), P(0.065, y, zz), P(0.027, y, zz)];
    g.add(leitungsRohr(bs, punkte, farbe, Y_KABEL), stecker.stecker(pol, farbe), klemme.stecker(bs, farbe, y, zz));
    return g;
  };
  const paareS = [-1, 1].map((plusSeite) => {
    const paar = new Group();
    paar.add(
      leitung("plus", Y_AUF, (plusSeite * L_STAB) / 2),
      leitung("minus", Y_AUF, (-plusSeite * L_STAB) / 2),
    );
    schaukel.add(paar);
    return paar;
  });

  // ======== Stromwaage: Magnet auf Drehteller (U nach oben offen), Leiterrahmen am Kraftsensor
  const waage = new Group();
  scene.add(waage);
  const magnetW = new Group();
  drehtellerFuss(bs, waage, Y_TISCH, Y_PLATTE);
  drehtellerScheibe(bs, magnetW, Y_PLATTE);
  const ARM = 0.062, YA = Y_PLATTE + 0.012;
  const { links, rechts } = hufeisenStehend(bs, magnetW, YA, ARM, rot, gruen);
  const nordW = schild("N", 0.022), suedW = schild("S", 0.022);
  magnetW.add(nordW, suedW);
  const felderW = [-0.03, 0.03].map((zz) => {
    const p = pfeil(0.075, feldMat, 0.0016);
    p.position.set(0, Y_LEITER + 0.022, zz);
    magnetW.add(p);
    return p;
  });
  const bSchildW = schild("B", 0.026, 0x60a5fa);
  bSchildW.position.set(0.02, Y_LEITER + 0.042, 0.035);
  magnetW.add(bSchildW);
  waage.add(magnetW);
  const Y_SENSOR = 0.26;
  const stativW = stativstange(bs, { hoehe: Y_SENSOR - Y_TISCH + 0.02 });
  stativW.position.set(-0.17, Y_TISCH, -0.06);
  const sensor = kraftsensor(bs, 0.1);
  sensor.gruppe.position.set(0, Y_SENSOR, 0);
  waage.add(stativW, sensor.gruppe);
  waageHalter(bs, waage, Y_SENSOR + 0.012);
  const rahmen = new Group();
  waage.add(rahmen);
  const schenkel = [new Mesh(zyl(0.0028, 1), kupfer), new Mesh(zyl(0.0028, 1), kupfer)];
  const quer = new Mesh(zyl(0.0048, 1), kupfer);
  quer.rotation.x = Math.PI / 2;
  const oberQuer = new Mesh(zyl(0.004, 1), ms.kunststoffSchwarz);
  oberQuer.rotation.x = Math.PI / 2;
  const halter = new Mesh(zyl(0.002, 0.036), ms.chrom);
  const haenger = rahmenKlemme(bs);
  const klemmen = [klemme.block(bs), klemme.block(bs)];
  const iPfeilW = pfeil(0.05, stromMat);
  const iSchildW = schild("I", 0.026, 0xfbbf24);
  rahmen.add(...schenkel, quer, oberQuer, halter, haenger, ...klemmen, iPfeilW, iSchildW);
  // Zuleitungen an die oberen Enden der beiden Kupferschenkel: je Rahmenbreite ein Paar, sichtbar ist das passende
  const Y_RAHMEN = Y_SENSOR - 0.035;
  // Grundzustand: Rot vorn, der Strom fließt im unteren Leiter nach hinten (−z); beim Umpolen die Enden vertauscht
  const zuleitungen = K.breiten.map((l) =>
    [1, -1].map((plusSeite) => {
      const paar = new Group();
      paar.add(
        leitung("plus", Y_RAHMEN, (plusSeite * l) / 2),
        leitung("minus", Y_RAHMEN, (-plusSeite * l) / 2),
      );
      waage.add(paar);
      return paar;
    }),
  );

  let breite = -1;
  const rahmenBauen = (l: number) => {
    if (l === breite) return;
    breite = l;
    const unterY = Y_LEITER, oberY = Y_RAHMEN, h = oberY - unterY;
    schenkel.forEach((s, i) => { s.scale.y = h; s.position.set(0, unterY + h / 2, (i ? 1 : -1) * (l / 2)); });
    quer.scale.y = l; quer.position.set(0, unterY, 0);
    oberQuer.scale.y = l + 0.008; oberQuer.position.set(0, oberY, 0);
    halter.position.set(0, oberY + 0.018, 0);
    haenger.position.set(0, oberY, 0);
    klemmen.forEach((k, i) => k.position.set(0, oberY, (i ? 1 : -1) * (l / 2)));
  };

  const anwenden = () => {
    const w = z.versuch === 1;
    schaukel.visible = !w;
    waage.visible = w;
    netz.anzeige.zeige(z.I.toFixed(1).replace(".", ","), "A");
    const mu = z.magnetUm ? -1 : 1;
    // Schaukel: Nord oben, Feld nach unten; Strom nach vorn (+z)
    oben.material = z.magnetUm ? gruen : rot;
    unten.material = z.magnetUm ? rot : gruen;
    nordS.position.set(0.065, Y_LEITER + mu * POL, 0.045);
    suedS.position.set(0.065, Y_LEITER - mu * POL, 0.045);
    for (const p of felderS) zeige(p, 0, -mu, 0);
    const is = z.stromUm ? -1 : 1;
    zeige(iPfeilS, 0, 0, is);
    iPfeilS.visible = iSchildS.visible = z.I > 0;
    // Waage: Nord links, Feld nach +x; Strom im unteren Leiter nach hinten (−z)
    links.material = z.magnetUm ? gruen : rot;
    rechts.material = z.magnetUm ? rot : gruen;
    magnetW.rotation.y = -((90 - z.winkel) * Math.PI) / 180;
    nordW.position.set(-mu * ARM, YA + 0.115, 0.04);
    suedW.position.set(mu * ARM, YA + 0.115, 0.04);
    for (const p of felderW) zeige(p, mu, 0, 0);
    rahmenBauen(z.l);
    paareS.forEach((p, i) => { p.visible = i === (z.stromUm ? 1 : 0); });
    zuleitungen.forEach((paare, i) => paare.forEach((p, j) => { p.visible = K.breiten[i] === z.l && j === (z.stromUm ? 1 : 0); }));
    iPfeilW.position.set(0, Y_LEITER - 0.0115, 0);
    zeige(iPfeilW, 0, 0, -is);
    iSchildW.position.set(0.022, Y_LEITER - 0.024, 0);
    iPfeilW.visible = iSchildW.visible = z.I > 0;
    sensor.anzeige.zeige(anzeigeText(sensorKraft(z), K.sensor, 1000), "mN");
    B.hintergrund(FARBEN[modus]);
    lab.setSchema(modus === "schema");
  };

  // gedämpftes Schwingen zum neuen Ausschlag
  let phi = (ausschlag(z) * Math.PI) / 180, omega = 0;
  pendel.rotation.z = phi;
  B.beiSchritt((dt) => {
    const ziel = (ausschlag(z) * Math.PI) / 180;
    omega += (-(K.g / K.pendel) * (phi - ziel) - 4.5 * omega) * dt;
    phi += omega * dt;
  });
  B.beiZeichnen(() => { pendel.rotation.z = phi; });

  anwenden();
  return {
    setZustand(neu: SimZustand) {
      z = normalisiere(neu);
      anwenden();
      const p = posenFuer(z);
      if (p !== posen) { posen = p; B.setzePosen(p, ansicht); }
    },
    setModus(m) { modus = m; anwenden(); },
    setAnsicht(id) { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() {
      for (const s of schilder) { s.material.map?.dispose(); s.material.dispose(); }
      B.dispose();
    },
  };
};
