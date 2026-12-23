// 3D-Szene „Kraft auf Ströme“: Leiterschaukel im liegenden Hufeisenmagneten und Stromwaage (Leiterrahmen am Kraftsensor, Magnet auf Drehteller).
// Koordinaten in m: y nach oben, Leiter längs z (zum Betrachter). Pfeile zeigen Stromrichtung I und Feldrichtung B, nie die Kraft.
// Nordpol rot, Südpol grün. Rechnung in physik.ts.
import { ConeGeometry, CylinderGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial, Vector3, type Sprite } from "three";
import { anzeigeText } from "../kern/geraete";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, fasenQuader, grundplatte, kabel, kontaktschatten, stativstange } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, ausschlag, normalisiere, sensorKraft, type StromZustand } from "./physik";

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

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: StromZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  let ansicht = opts.ansicht;
  let posen = posenFuer(z);
  const B = baueBuehne(host, { label: opts.label, poses: posen, start: opts.ansicht, zoom: [0.25, 1.5], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.0 });
  scene.add(hemisphaerenlicht({ staerke: 0.75 }));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.5, 1, 0.8);
  scene.add(sonne);

  const block = (b: number, h: number, t: number) => bs.geometrie(`sw-block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, 0.002));
  const zyl = (r: number, l: number) => bs.geometrie(`sw-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(14, 8)));
  const rot = ms.blech(0xc62828), gruen = ms.blech(0x2e7d32), stahl = ms.blech(0x8b929c);
  const feldMat = bs.material("sw-feld", () => new MeshBasicMaterial({ color: 0x3b82f6 }));
  const stromMat = bs.material("sw-strom", () => new MeshBasicMaterial({ color: 0xf59e0b }));

  const quader = (g: Group, m: typeof rot, b: number, h: number, t: number, x: number, y: number, zz = 0) => {
    const mesh = new Mesh(block(b, h, t), m);
    mesh.position.set(x, y, zz);
    g.add(mesh);
    return mesh;
  };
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

  const gp = grundplatte(bs, 0.52, 0.32, { material: ms.blech(0x3a4049) });
  scene.add(gp.gruppe, kontaktschatten(bs, 0.52, 0.32, 0.8));

  // ---- Netzgerät mit Anzeige des Stroms
  const netz = digitalGeraet(bs, "netz", 0.11);
  netz.gruppe.position.set(0.19, Y_PLATTE, 0.08);
  netz.gruppe.rotation.y = -0.35;
  const netzName = schild("Netzgerät", 0.018);
  netzName.position.set(0, 0.09, 0);
  netz.gruppe.add(netzName);
  scene.add(netz.gruppe);

  // ======== Leiterschaukel: liegendes Hufeisen (Rücken links, Öffnung nach rechts), Stab längs z in der Lücke
  const schaukel = new Group();
  scene.add(schaukel);
  const magnetS = new Group();
  const POL = 0.05; // halbe Lücke in y
  const oben = quader(magnetS, rot, 0.11, 0.024, 0.075, 0.005, Y_LEITER + POL);
  const unten = quader(magnetS, gruen, 0.11, 0.024, 0.075, 0.005, Y_LEITER - POL);
  quader(magnetS, stahl, 0.028, 2 * POL + 0.024, 0.075, -0.064, Y_LEITER);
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
  // Stativ mit Querstange, daran die beiden Zuleitungen (Schaukel)
  const Y_AUF = Y_LEITER + K.pendel;
  const L_STAB = 0.15;
  const stativ = stativstange(bs, { hoehe: Y_AUF - Y_PLATTE + 0.015 });
  stativ.position.set(-0.15, Y_PLATTE, 0);
  schaukel.add(stativ);
  const traeger = new Mesh(zyl(0.004, 0.15), ms.alu);
  traeger.rotation.z = Math.PI / 2;
  traeger.position.set(-0.075, Y_AUF, -L_STAB / 2);
  const traeger2 = new Mesh(zyl(0.004, L_STAB + 0.012), ms.kunststoffSchwarz);
  traeger2.rotation.x = Math.PI / 2;
  traeger2.position.set(0, Y_AUF, 0);
  // isolierend, sonst wären die beiden Aufhängungen kurzgeschlossen
  const traeger3 = new Mesh(zyl(0.004, L_STAB), ms.kunststoffSchwarz);
  traeger3.rotation.x = Math.PI / 2;
  traeger3.position.set(-0.15, Y_AUF, 0);
  const traeger4 = new Mesh(zyl(0.004, 0.15), ms.alu);
  traeger4.rotation.z = Math.PI / 2;
  traeger4.position.set(-0.075, Y_AUF, L_STAB / 2);
  schaukel.add(traeger, traeger2, traeger3, traeger4);
  const pendel = new Group();
  pendel.position.set(0, Y_AUF, 0);
  for (const zz of [-L_STAB / 2, L_STAB / 2]) {
    const d = new Mesh(zyl(0.0012, K.pendel), ms.kupfer);
    d.position.set(0, -K.pendel / 2, zz);
    pendel.add(d);
  }
  const stab = new Mesh(zyl(0.0045, L_STAB), ms.kupfer);
  stab.rotation.x = Math.PI / 2;
  stab.position.y = -K.pendel;
  const iPfeilS = pfeil(0.06, stromMat);
  iPfeilS.position.set(0, -K.pendel, L_STAB / 2 + 0.04);
  const iSchildS = schild("I", 0.026, 0xfbbf24);
  iSchildS.position.set(0.02, -K.pendel + 0.018, L_STAB / 2 + 0.04);
  pendel.add(stab, iPfeilS, iSchildS);
  schaukel.add(pendel);
  // Zuleitungen: Rot steckt am Pluspol. Beim Umpolen (stromUm) sind die Enden vertauscht, sichtbar ist das passende Paar.
  // Grundzustand: Rot hinten, der Strom fließt im Stab nach vorn (+z) wie der Pfeil I
  const PLUS = new Vector3(0.16, Y_PLATTE + 0.02, 0.1), MINUS = new Vector3(0.21, Y_PLATTE + 0.02, 0.05);
  const paareS = [-1, 1].map((plusSeite) => {
    const paar = new Group();
    const ende = (seite: number) => new Vector3(0, Y_AUF + 0.004, (seite * L_STAB) / 2);
    const via = (seite: number, dy: number) => [new Vector3(0.14, Y_AUF + dy, seite * 0.09)];
    paar.add(
      kabel(bs, PLUS, ende(plusSeite), "rot", { via: via(plusSeite, 0.03), durchhang: 0.01 }),
      kabel(bs, MINUS, ende(-plusSeite), "blau", { via: via(-plusSeite, 0.02), durchhang: 0.01 }),
    );
    schaukel.add(paar);
    return paar;
  });

  // ======== Stromwaage: Magnet auf Drehteller (U nach oben offen), Leiterrahmen am Kraftsensor
  const waage = new Group();
  scene.add(waage);
  const magnetW = new Group();
  const teller = new Mesh(bs.geometrie("sw-teller", () => new CylinderGeometry(0.085, 0.09, 0.012, bs.seg(36, 20))), ms.kunststoffSchwarz);
  teller.position.y = Y_PLATTE + 0.006;
  magnetW.add(teller);
  const ARM = 0.062, YA = Y_PLATTE + 0.012;
  quader(magnetW, stahl, 2 * ARM + 0.022, 0.022, 0.1, 0, YA + 0.011);
  const links = quader(magnetW, rot, 0.022, 0.08, 0.1, -ARM, YA + 0.06);
  const rechts = quader(magnetW, gruen, 0.022, 0.08, 0.1, ARM, YA + 0.06);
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
  const stativW = stativstange(bs, { hoehe: Y_SENSOR - Y_PLATTE + 0.02 });
  stativW.position.set(-0.17, Y_PLATTE, -0.06);
  const arm = new Mesh(zyl(0.004, 0.17), ms.alu);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-0.09, Y_SENSOR + 0.012, -0.06);
  const armZ = new Mesh(zyl(0.004, 0.06), ms.alu);
  armZ.rotation.x = Math.PI / 2;
  armZ.position.set(-0.004, Y_SENSOR + 0.012, -0.03);
  const sensor = digitalGeraet(bs, "sensor", 0.1);
  sensor.gruppe.position.set(0, Y_SENSOR, 0);
  waage.add(stativW, arm, armZ, sensor.gruppe);
  const rahmen = new Group();
  waage.add(rahmen);
  const schenkel = [new Mesh(zyl(0.0028, 1), ms.kupfer), new Mesh(zyl(0.0028, 1), ms.kupfer)];
  const quer = new Mesh(zyl(0.0048, 1), ms.kupfer);
  quer.rotation.x = Math.PI / 2;
  const oberQuer = new Mesh(zyl(0.004, 1), ms.kunststoffSchwarz);
  oberQuer.rotation.x = Math.PI / 2;
  const halter = new Mesh(zyl(0.0015, 0.03), ms.alu);
  const iPfeilW = pfeil(0.05, stromMat);
  const iSchildW = schild("I", 0.026, 0xfbbf24);
  rahmen.add(...schenkel, quer, oberQuer, halter, iPfeilW, iSchildW);
  // Zuleitungen an die oberen Enden der beiden Kupferschenkel: je Rahmenbreite ein Paar, sichtbar ist das passende
  const Y_RAHMEN = Y_SENSOR - 0.035;
  // Grundzustand: Rot vorn, der Strom fließt im unteren Leiter nach hinten (−z); beim Umpolen die Enden vertauscht
  const zuleitungen = K.breiten.map((l) =>
    [1, -1].map((plusSeite) => {
      const paar = new Group();
      paar.add(
        kabel(bs, PLUS, new Vector3(0.003, Y_RAHMEN, (plusSeite * l) / 2), "rot", { via: [new Vector3(0.12, Y_RAHMEN - 0.02, plusSeite * 0.1)], durchhang: 0.015 }),
        kabel(bs, MINUS, new Vector3(0.003, Y_RAHMEN, (-plusSeite * l) / 2), "blau", { via: [new Vector3(0.15, Y_RAHMEN - 0.01, -plusSeite * 0.09)], durchhang: 0.015 }),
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
    iPfeilW.position.set(0, Y_LEITER - 0.017, 0);
    zeige(iPfeilW, 0, 0, -is);
    iSchildW.position.set(0.022, Y_LEITER - 0.024, 0);
    iPfeilW.visible = iSchildW.visible = z.I > 0;
    sensor.anzeige.zeige(anzeigeText(sensorKraft(z), K.sensor, 1000), "mN");
    B.hintergrund(FARBEN[modus]);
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
