// 3D-Szene zum Fallversuch: Fallapparat (Stativ mit Auslöser, Höhenskala, Lichtschranke, Kurzzeitmesser, Fallröhre) oder Abschussgerät
// auf dem Versuchstisch mit Maßband und Kohlepapier. Höhen und Weiten sind maßstäblich, die Kugeln vergrößert.
import { BoxGeometry, type BufferGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import { bausatzVon, fasenQuader, grundplatte, muffe, stativstange } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { STUFEN, bildOrt, dauer, fallhoehe, gemessen, hoeheFall, normalisiere, wurfOrt, wurfweite, type FallZustand } from "./physik";

const POSEN: Pose[][] = [
  [{ az: 12, el: 5, dist: 4.15, ziel: [0.02, 0.99, 0], schmal: 0.95 }, { az: 16, el: 12, dist: 1.25, ziel: [0.05, 0.2, 0], schmal: 1.1 }],
  [{ az: 4, el: 10, dist: 2.7, ziel: [0.65, 0.55, 0], schmal: 1.5, schmalQuer: 1.2 }, { az: 4, el: 28, dist: 1.6, ziel: [0.9, 0.05, 0], schmal: 1.4 }],
];
/** Aufprall mit zweiter Kugel: beide Auftreffplatten (bei 0 und bis etwa 1,25 m) ganz im Bild */
const NAH_BEIDE: Pose = { az: 4, el: 24, dist: 2.15, ziel: [0.6, 0.08, 0], schmal: 1.45 };
const posen = (v: number, partner: number) => ({ aufbau: POSEN[v]![0]!, nah: v === 1 && partner === 1 ? NAH_BEIDE : POSEN[v]![1]! });

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: FallZustand = normalisiere(opts.zustand);
  const B = baueBuehne(host, { label: opts.label, poses: posen(z.versuch, z.partner), start: opts.ansicht, zoom: [0.3, 6], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(0x1c2433);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.3 });
  scene.add(hemisphaerenlicht({ staerke: 1.15 }));
  const sonne = new DirectionalLight(0xffffff, 1.4);
  sonne.position.set(0.8, 2.2, 1.4);
  scene.add(sonne);

  const stahl = ms.alu;
  const holz = ms.holz;
  const weiss = new MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.95, side: DoubleSide });
  const stoffe = [stahl, holz, weiss, weiss, weiss];
  const kugelGeo = bs.geometrie("fall-kugel", () => new SphereGeometry(1, 24, 16));
  const knaeuelGeo = bs.geometrie("fall-knaeuel", () => new IcosahedronGeometry(1, 0));
  const blattGeo = bs.geometrie("fall-blatt", () => new BoxGeometry(0.21, 0.002, 0.297));
  /** dargestellte Radien (etwas vergrößert, damit man sie sieht) */
  const RADIEN = [0.055, 0.055, 0.075, 0, 0.07];

  // ---------------- Fallapparat
  const fall = new Group();
  scene.add(fall);
  const gp = grundplatte(bs, 0.8, 0.45);
  gp.gruppe.position.set(0.05, -gp.oberseite - 0.03, 0);
  const stange = stativstange(bs, { hoehe: 2.2, radius: 0.009 });
  stange.position.set(-0.2, -0.03, -0.06);
  fall.add(gp.gruppe, stange);
  const sockel = new Mesh(bs.geometrie("fall-sockel", () => fasenQuader(0.22, 0.018, 0.16, 0.003)), ms.blech(0x2a2d34));
  sockel.position.y = -0.028;
  fall.add(sockel);
  // Lichtschranke am Nullpunkt: zwei Pfosten und der Strahl dazwischen
  const strahlMat = new MeshStandardMaterial({ color: 0xff4d3d, emissive: 0x9a1b10 });
  for (const x of [-0.09, 0.09]) {
    const pfosten = new Mesh(bs.geometrie("fall-pfosten", () => fasenQuader(0.025, 0.05, 0.035, 0.003)), ms.blech(0x2f5d8a));
    pfosten.position.set(x, -0.004, 0);
    fall.add(pfosten);
  }
  const strahl = new Mesh(bs.geometrie("fall-strahl", () => new CylinderGeometry(0.0025, 0.0025, 0.155, 8).rotateZ(Math.PI / 2)), strahlMat);
  const schrankeName = beschriftung([{ text: "Lichtschranke" }], 0.06);
  schrankeName.position.set(0, -0.11, 0.14);
  fall.add(strahl, schrankeName);
  // Höhenskala: Nullpunkt an der Höhe der Lichtschranke
  const leiste = new Mesh(bs.geometrie("fall-leiste", () => new BoxGeometry(0.05, 2.08, 0.008)), new MeshStandardMaterial({ color: 0xf4f0df, roughness: 0.7 }));
  leiste.position.set(-0.11, 1.04, -0.05);
  fall.add(leiste);
  const strich = new MeshStandardMaterial({ color: 0x1b2230, roughness: 0.8 });
  for (let k = 0; k <= 20; k++) {
    const s = new Mesh(bs.geometrie(`fall-strich:${k % 2}`, () => new BoxGeometry(k % 2 ? 0.02 : 0.036, 0.004, 0.002)), strich);
    s.position.set(-0.11, k / 10, -0.045);
    fall.add(s);
    if (k % 4 === 0) {
      const t = beschriftung([{ text: `${k * 10}` }], 0.11, { mess: true });
      t.position.set(-0.32, k / 10, -0.045);
      fall.add(t);
    }
  }
  const cm = beschriftung([{ text: "cm" }], 0.09, { mess: true });
  cm.position.set(-0.32, 2.12, -0.045);
  fall.add(cm);
  // Auslöser mit Arm
  const halter = new Group();
  const klemme = muffe(bs);
  klemme.position.set(-0.2, 0, -0.06);
  const arm = new Mesh(bs.geometrie("fall-arm", () => new CylinderGeometry(0.006, 0.006, 0.2, 10).rotateZ(Math.PI / 2)), ms.alu);
  arm.position.set(-0.1, 0.03, -0.03);
  const magnet = new Mesh(bs.geometrie("fall-magnet", () => new CylinderGeometry(0.022, 0.022, 0.05, 20)), ms.blech(0x8a2f2f));
  magnet.position.y = 0.025;
  const magnetName = beschriftung([{ text: "Auslöser" }], 0.06);
  magnetName.position.set(0.15, 0.04, 0);
  halter.add(klemme, arm, magnet, magnetName);
  fall.add(halter);
  const koerper = new Mesh<BufferGeometry, MeshStandardMaterial>(kugelGeo, stahl);
  fall.add(koerper);
  // Stroboskopspur: wo der Körper alle 0,1 s war
  const spurMat = new MeshStandardMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.35, depthWrite: false });
  const fallSpur = Array.from({ length: 16 }, () => {
    const m = new Mesh(kugelGeo, spurMat);
    fall.add(m);
    return m;
  });
  // Fallröhre mit Pumpe (nur leer gepumpt)
  const roehre = new Group();
  const glas = new Mesh(new CylinderGeometry(0.16, 0.16, 2.16, 32, 1, true), new MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.14, depthWrite: false, side: DoubleSide }));
  glas.position.y = 1.06;
  const pumpe = new Mesh(bs.geometrie("fall-pumpe", () => fasenQuader(0.16, 0.11, 0.12, 0.008)), ms.blech(0x3b4252));
  pumpe.position.set(0.38, 0.03, -0.08);
  const pumpeName = beschriftung([{ text: "Pumpe" }], 0.06);
  pumpeName.position.set(0.38, 0.14, -0.08);
  roehre.add(glas, pumpe, pumpeName);
  fall.add(roehre);
  const zaehler = digitalGeraet(bs, "zaehler", 0.22);
  zaehler.gruppe.position.set(0.34, -0.03, 0.12);
  fall.add(zaehler.gruppe);

  // ---------------- Abschussgerät
  const wurf = new Group();
  scene.add(wurf);
  const tisch = new Mesh(bs.geometrie("fall-tisch", () => fasenQuader(2.2, 0.05, 0.6, 0.006)), ms.holz);
  tisch.position.set(0.82, -0.025, 0);
  const band = massband(bs, 1.9);
  band.position.set(0, 0.002, 0.14);
  const papier = new Mesh(bs.geometrie("fall-papier", () => new BoxGeometry(1.5, 0.001, 0.18)), new MeshStandardMaterial({ color: 0x343a46, roughness: 0.8 }));
  papier.position.set(1, 0.001, 0);
  const papierName = beschriftung([{ text: "Kohlepapier" }], 0.06);
  papierName.position.set(1.45, 0.07, -0.12);
  wurf.add(tisch, band, papier, papierName);
  const saeule = new Mesh(bs.geometrie("fall-saeule", () => new CylinderGeometry(0.012, 0.012, 1, 12).translate(0, 0.5, 0)), ms.alu);
  saeule.position.set(-0.12, 0, 0);
  const geraet = new Group();
  const kasten = new Mesh(bs.geometrie("fall-werfer", () => fasenQuader(0.16, 0.07, 0.07, 0.008)), ms.blech(0x2f5d8a));
  kasten.position.set(-0.11, -0.005, 0);
  const lauf = new Mesh(bs.geometrie("fall-lauf", () => new CylinderGeometry(0.022, 0.022, 0.05, 18).rotateZ(Math.PI / 2)), ms.messing);
  lauf.position.set(-0.03, 0, 0);
  const geraetName = beschriftung([{ text: "Abschussgerät" }], 0.06);
  geraetName.position.set(-0.08, 0.1, 0);
  geraet.add(kasten, lauf, geraetName);
  const klemmFuss = new Mesh(bs.geometrie("fall-zwinge", () => fasenQuader(0.09, 0.035, 0.11, 0.006)), ms.blech(0x2a2d34));
  klemmFuss.position.set(-0.14, 0.018, 0);
  // Auftreffplatten (nur mit zweiter Kugel): Sie leuchten beim Aufschlag
  const plattenMat = new MeshStandardMaterial({ color: 0x8b95a7, roughness: 0.5 });
  const platten = [0, 1].map(() => {
    const m = new Mesh(bs.geometrie("fall-platte", () => fasenQuader(0.11, 0.008, 0.07, 0.002)), plattenMat);
    wurf.add(m);
    return m;
  });
  wurf.add(saeule, geraet, klemmFuss);
  const geworfen = new Mesh(kugelGeo, stahl);
  const partner = new Mesh(kugelGeo, ms.messing);
  const partnerMagnet = new Mesh(bs.geometrie("fall-magnet-klein", () => new CylinderGeometry(0.018, 0.018, 0.03, 16)), ms.blech(0x8a2f2f));
  wurf.add(geworfen, partner, partnerMagnet);
  const R = 0.035;
  const spur = Array.from({ length: 10 }, () => {
    const m = new Mesh(kugelGeo, new MeshStandardMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55 }));
    m.scale.setScalar(0.016);
    wurf.add(m);
    return m;
  });
  // Abdrücke auf dem Kohlepapier: je Schuss ein Punkt
  const punktMat = new MeshStandardMaterial({ color: 0xffd34d, emissive: 0x6b4e00, roughness: 0.6 });
  const punkte = new Map<number, Mesh>();

  const becher = new Group();
  const wand = new Mesh(new CylinderGeometry(0.04, 0.035, 0.045, 24, 1, true), new MeshStandardMaterial({ color: 0xd9534f, roughness: 0.6, side: DoubleSide }));
  wand.position.y = 0.0225;
  const becherName = beschriftung([{ text: "Becher" }], 0.06);
  becherName.position.set(0, 0.11, 0);
  becher.add(wand, becherName);
  wurf.add(becher);

  let ansicht = opts.ansicht;
  const zeichne = () => {
    const t = opts.uhr.t;
    fall.visible = z.versuch === 0;
    wurf.visible = z.versuch === 1;
    if (z.versuch === 0) {
      const s = fallhoehe(z), blatt = z.koerper === 3, r = blatt ? 0.001 : RADIEN[z.koerper]!;
      koerper.geometry = blatt ? blattGeo : z.koerper === 4 ? knaeuelGeo : kugelGeo;
      koerper.material = stoffe[z.koerper]!;
      koerper.scale.setScalar(blatt ? 1 : r);
      const y = hoeheFall(z, t);
      koerper.position.set(0, y + r, 0);
      halter.position.y = s + 2 * r;
      roehre.visible = z.luft === 0;
      const unten = z.los > 0 && t >= dauer(z);
      strahlMat.emissive.setHex(unten ? 0x220502 : 0x9a1b10);
      fallSpur.forEach((m, i) => {
        const tk = i * 0.1;
        m.visible = !blatt && z.los > 0 && tk <= t && tk < dauer(z);
        if (!m.visible) return;
        m.scale.setScalar(r * 0.8);
        m.position.set(0, hoeheFall(z, tk) + r, 0);
      });
      zaehler.anzeige.zeige((!z.los ? 0 : unten ? gemessen(z) : t).toFixed(3).replace(".", ","), "s");
      return;
    }
    const video = z.video === 1;
    becher.visible = z.sperre === 1;
    const da = z.los > 0 && t >= dauer(z);
    platten.forEach((m) => { m.visible = z.partner === 1; });
    platten[0]!.position.set(STUFEN[z.stufe]! * dauer(z), 0.005, 0);
    platten[1]!.position.set(0, 0.005, 0.09);
    plattenMat.color.setHex(da ? 0x4ade80 : 0x8b95a7);
    plattenMat.emissive.setHex(da ? 0x14532d : 0x000000);
    becher.position.set(z.becher, 0, 0);
    const tt = video ? bildOrt(z, z.bild).t : z.los ? t : 0;
    const o = wurfOrt({ ...z, los: 1 }, tt);
    saeule.scale.y = Math.max(0.02, z.h - 0.02);
    geraet.position.y = z.h + R;
    geworfen.scale.setScalar(R);
    geworfen.position.set(o.x, o.y + R, 0);
    partner.visible = partnerMagnet.visible = z.partner === 1;
    partner.scale.setScalar(R);
    partner.position.set(0, o.y + R, 0.09);
    partnerMagnet.position.set(0, z.h + 2 * R + 0.015, 0.09);
    spur.forEach((m, i) => {
      m.visible = video && i <= z.bild;
      if (!m.visible) return;
      const p = bildOrt(z, i);
      m.position.set(p.x, Math.max(0, z.h - p.y) + R, 0);
    });
    if (z.los > 0 && !video && t >= dauer(z) && !punkte.has(z.lauf)) {
      const m = new Mesh(bs.geometrie("fall-abdruck", () => new CylinderGeometry(0.009, 0.009, 0.002, 14)), punktMat);
      m.position.set(wurfweite(z), 0.004, 0);
      punkte.set(z.lauf, m);
      wurf.add(m);
    }
  };
  B.beiZeichnen(() => zeichne());
  zeichne();

  return {
    setZustand(neu) {
      const alt = z;
      z = normalisiere(neu);
      // Anderes Gerät oder andere Stufe: neues Papier
      if (alt.stufe !== z.stufe || alt.versuch !== z.versuch) { for (const m of punkte.values()) wurf.remove(m); punkte.clear(); }
      if (alt.versuch !== z.versuch) ansicht = "aufbau";
      if (alt.versuch !== z.versuch || alt.partner !== z.partner) B.setzePosen(posen(z.versuch, z.partner), ansicht);
      zeichne();
    },
    setModus() { /* nur eine Darstellung */ },
    setAnsicht: (id) => { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen: () => B.zuruecksetzen(),
    dispose: () => B.dispose(),
  };
};
