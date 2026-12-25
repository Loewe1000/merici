// 3D-Szene zum Fallversuch: Fallapparat (Stativ mit Auslöser, Höhenskala, Lichtschranke, Kurzzeitmesser, Fallröhre) oder Abschussgerät
// auf dem Versuchstisch mit Maßband und Kohlepapier. Höhen und Weiten sind maßstäblich, die Kugeln vergrößert.
import { BoxGeometry, type BufferGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from "three";
import { bausatzVon, buchse, fasenQuader, muffe, stativstange } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { labor, standschatten } from "../ui/labor";
import { stab } from "../ui/laborteile";
import { materialSatz } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { STUFEN, bildOrt, dauer, fallhoehe, gemessen, hoeheFall, normalisiere, wurfOrt, wurfweite, type FallZustand } from "./physik";
import {
  auffangschale, becherGeometrie, buchseMitStecker, durchfuehrungsBlock, gabelSchranke, knaeuelGeometrie, koerperStoffe, leitung, magnet, massstab, pumpe,
  roehrenFlansche, saugstutzen, stativfuss, steckerVorn, werfer, werferFuss,
} from "./teile";

/** Höhe der Tischplatte am Fallapparat (die Lichtschranke liegt bei y = 0) */
const TISCH = -0.04;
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
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, { licht: "hell", tisch: { art: "holz", breite: 2.2, tiefe: 0.7, x: 0.82 } });
  /** Tisch und Schattenbereich zum Aufbau: Der Fallapparat ist 2 m hoch, das Abschussgerät steht auf der langen Platte */
  let lage = -1;
  const richte = (versuch: number) => {
    if (lage === versuch) return;
    lage = versuch;
    lab.kulisse.position.set(versuch ? 0 : -0.7, versuch ? 0 : TISCH, 0);
    const [mx, my, r] = versuch ? [0.8, 0.3, 1.1] : [0.05, 0.95, 1.05];
    const { sonne } = lab, kam = sonne.shadow.camera;
    sonne.target.position.set(mx!, my!, 0);
    sonne.position.set(mx! - 1.15, my! + 2.4, 1.45);
    kam.left = kam.bottom = -r! * 1.25; kam.right = kam.top = r! * 1.25; kam.near = 0.5; kam.far = 6;
    kam.updateProjectionMatrix();
    sonne.target.updateMatrixWorld();
  };

  const stahl = ms.chrom;
  const stoff = koerperStoffe(bs);
  const stoffe = [stahl, stoff.holz, stoff.styropor, stoff.papier, stoff.knaeuel];
  const kugelGeo = bs.geometrie("fall-kugel", () => new SphereGeometry(1, 28, 20));
  const knaeuelGeo = knaeuelGeometrie(bs);
  const blattGeo = bs.geometrie("fall-blatt", () => new BoxGeometry(0.151, 0.002, 0.214));
  /** dargestellte Radien (etwas vergrößert, damit man sie sieht) */
  const RADIEN = [0.055, 0.055, 0.075, 0, 0.07];

  // ---------------- Fallapparat
  const fall = new Group();
  scene.add(fall);
  const STANGE = new Vector3(-0.2, 0, -0.06);
  const fuss = stativfuss(bs);
  fuss.position.set(STANGE.x, TISCH, STANGE.z);
  const stange = stativstange(bs, { hoehe: 2.16, radius: 0.009, fuss: false });
  stange.position.set(STANGE.x, TISCH + 0.03, STANGE.z);
  fall.add(fuss, stange);
  // Gabellichtschranke am Nullpunkt: zwei Köpfe und der Strahl dazwischen, darunter die Auffangschale
  const strahlMat = new MeshStandardMaterial({ color: 0xff4d3d, emissive: 0x9a1b10 });
  const strahl = new Mesh(bs.geometrie("fall-strahl", () => new CylinderGeometry(0.002, 0.002, 0.155, 8).rotateZ(Math.PI / 2)), strahlMat);
  strahl.userData.ohneSchatten = true;
  const schrankeName = beschriftung([{ text: "Lichtschranke" }], 0.06);
  schrankeName.position.set(0, -0.11, 0.14);
  fall.add(gabelSchranke(bs, TISCH), auffangschale(bs, TISCH), strahl, schrankeName);
  // Höhenskala: Nullpunkt an der Höhe der Lichtschranke
  const skala = massstab(bs, -0.11, -0.05, STANGE, TISCH);
  fall.add(skala.gruppe);
  for (let k = 0; k <= 20; k += 4) {
    const t = beschriftung([{ text: `${k * 10}` }], 0.11, { mess: true });
    t.position.set(-0.32, k / 10, -0.045);
    fall.add(t);
  }
  const cm = beschriftung([{ text: "cm" }], 0.09, { mess: true });
  cm.position.set(-0.32, 2.12, -0.045);
  fall.add(cm);
  // Auslöser (Elektromagnet) an Stab und Muffe
  const halter = new Group();
  const klemme = muffe(bs);
  klemme.position.set(STANGE.x, 0.034, STANGE.z);
  klemme.rotation.y = -Math.atan2(-STANGE.z, -STANGE.x);
  const arm = stab(bs, new Vector3(STANGE.x, 0.034, STANGE.z), new Vector3(-0.014, 0.034, -0.004), 0.0055, ms.chrom);
  const spule = magnet(bs);
  const magnetName = beschriftung([{ text: "Auslöser" }], 0.06);
  magnetName.position.set(0.15, 0.04, 0);
  halter.add(klemme, arm, spule, magnetName);
  // Durchführung des Stabs durch die Wand der Fallröhre
  const durchfuehrung = new Mesh(bs.geometrie("fall-durchfuehrung", () => new CylinderGeometry(0.014, 0.014, 0.014, 18).rotateZ(Math.PI / 2)), ms.gummi);
  durchfuehrung.position.set(-0.153, 0.034, -0.046);
  durchfuehrung.rotation.y = klemme.rotation.y;
  halter.add(durchfuehrung);
  // Leitungen zum Auslöser: oben vom Magneten zur Stange, an der Stange hinunter (Länge folgt der Höhe)
  const adern = (["rot", "schwarz"] as const).map((farbe, i) => {
    const x = STANGE.x + (i ? 0.006 : -0.006), z = STANGE.z - 0.013;
    halter.add(leitung(bs, [new Vector3(i ? 0.007 : -0.007, 0.06, -0.004), new Vector3(i ? -0.006 : -0.018, 0.068, -0.012),
      // oben auf dem Stab entlang (vor dem Maßstab, durch die Gummitülle) und hinter der Muffe zur Stange
      ...[-0.05, -0.11, -0.153, -0.17].map((px) => new Vector3(px, 0.0425, STANGE.z + 0.056 * ((px - STANGE.x) / 0.186) + (i ? -0.003 : 0.003))),
      new Vector3(x, 0.045, STANGE.z - 0.02), new Vector3(x, 0.02, z)], farbe));
    const ader = new Mesh(bs.geometrie("fall-ader", () => new CylinderGeometry(0.0022, 0.0022, 1, 6).translate(0, 0.5, 0)), ms.isolierung(farbe === "rot" ? 0xc4271f : 0x17181b));
    ader.position.set(x, TISCH + 0.07, z);
    fall.add(ader);
    return ader;
  });
  fall.add(halter);
  const koerper = new Mesh<BufferGeometry, MeshStandardMaterial>(kugelGeo, stahl);
  fall.add(koerper);
  // Stroboskopspur: wo der Körper alle 0,1 s war
  const spurMat = new MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x4a3200, transparent: true, opacity: 0.4, depthWrite: false });
  const fallSpur = Array.from({ length: 16 }, () => {
    const m = new Mesh(kugelGeo, spurMat);
    fall.add(m);
    return m;
  });
  // Fallröhre mit Pumpe (nur leer gepumpt)
  const roehre = new Group();
  const glas = new Mesh(new CylinderGeometry(0.16, 0.16, 2.16, 48, 1, true), new MeshStandardMaterial({ color: 0xbfe3ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.14, depthWrite: false, side: DoubleSide }));
  glas.position.y = TISCH + 1.09;
  const saugpumpe = pumpe(bs);
  saugpumpe.position.set(-0.46, TISCH, -0.02);
  const SAUG = Math.atan2(-0.75, 0.66);
  const niedrig = (x: number, zz: number) => new Vector3(x, TISCH + 0.011, zz);
  const schlauch = leitung(bs, [new Vector3(-0.52, 0.066, -0.02), new Vector3(-0.525, 0.098, -0.005), new Vector3(-0.515, 0.055, 0.05), niedrig(-0.45, 0.1), niedrig(-0.32, 0.13), niedrig(-0.22, 0.165), niedrig(-0.178, 0.157), new Vector3(-0.15, TISCH + 0.012, 0.132)], "schwarz", TISCH + 0.01, 0.009);
  const pumpeName = beschriftung([{ text: "Pumpe" }], 0.06);
  pumpeName.position.set(-0.46, 0.14, -0.02);
  const pumpeSchatten = standschatten(bs, 0.18, 0.11, TISCH);
  pumpeSchatten.position.x = -0.46; pumpeSchatten.position.z = -0.02;
  roehre.add(glas, roehrenFlansche(bs, TISCH, TISCH + 2.17), saugstutzen(bs, TISCH, SAUG), saugpumpe, schlauch, pumpeName, pumpeSchatten);
  fall.add(roehre);
  // Kurzzeitmesser mit Buchsen für Start (Auslöser) und Stopp (Lichtschranke)
  const zaehler = digitalGeraet(bs, "zaehler", 0.22, { buchsen: false });
  const uhrOrt = new Vector3(0.34, TISCH, 0.12);
  zaehler.gruppe.position.copy(uhrOrt);
  fall.add(zaehler.gruppe);
  const vorn = uhrOrt.z + zaehler.buchsen.rot.z;
  const boden = TISCH + 0.0025;
  // Lichtschranke: zwei Buchsen hinten an der Schiene. Ohne Röhre gehen die Leitungen direkt dorthin, in der Röhre durch die Vakuumdurchführung
  const DURCH = Math.atan2(0.65, -0.76);
  const nachAussen = new Vector3(Math.sin(DURCH), 0, Math.cos(DURCH)), seitlich = new Vector3(Math.cos(DURCH), 0, -Math.sin(DURCH));
  const frei = new Group();
  fall.add(frei);
  roehre.add(durchfuehrungsBlock(bs, TISCH, DURCH));
  ([["rot", -0.062], ["schwarz", -0.034], ["gelb", 0.012], ["blau", 0.04]] as const).forEach(([farbe, dx], i) => {
    const muendung = new Vector3(uhrOrt.x + dx, TISCH + 0.028, vorn);
    const b = buchse(bs, farbe);
    b.scale.setScalar(1.2);
    b.position.set(muendung.x, muendung.y, vorn - 0.0076);
    fall.add(b);
    const a = steckerVorn(bs, fall, muendung, farbe);
    // um das Gerät herum nach hinten
    const r = i * 0.009;
    const weg = [a, new Vector3(a.x + 0.004, a.y - 0.006, a.z + 0.02), new Vector3(a.x + 0.03, boden, a.z + 0.045 + r), new Vector3(0.48 + r, boden, a.z + 0.02 + r), new Vector3(0.5 + r, boden, 0.02), new Vector3(0.45 + r, boden, -0.17 - r)];
    if (i < 2) {
      // Start: hinter der Röhre vorbei zum Fuß der Stange
      const x = STANGE.x + (i ? 0.006 : -0.006);
      weg.push(new Vector3(0.12, boden, -0.235 - r), new Vector3(-0.1, boden, -0.21 - r), new Vector3(x, TISCH + 0.02, STANGE.z - 0.035), new Vector3(x, TISCH + 0.072, STANGE.z - 0.013));
      fall.add(leitung(bs, weg, farbe, boden));
      return;
    }
    // Stopp: zur Schiene der Lichtschranke
    const gelb = i === 2, sx = gelb ? 0.068 : 0.04, hoch = TISCH + 0.0085;
    const ende = buchseMitStecker(bs, fall, new Vector3(sx, hoch, -0.099), farbe, Math.PI);
    const zurSchiene = [new Vector3(sx, hoch, ende.z - 0.014), ende];
    frei.add(leitung(bs, [...weg, new Vector3(0.22, boden, -0.15 - r), ...zurSchiene], farbe, boden));
    const quer = seitlich.clone().multiplyScalar(gelb ? -0.012 : 0.012);
    const aussen = buchseMitStecker(bs, roehre, nachAussen.clone().multiplyScalar(0.1925).add(quer).setY(TISCH + 0.012), farbe, DURCH);
    roehre.add(
      leitung(bs, [...weg, aussen.clone().addScaledVector(nachAussen, 0.028).setY(boden), aussen], farbe, boden),
      leitung(bs, [nachAussen.clone().multiplyScalar(0.149).add(quer).setY(hoch), new Vector3(sx + 0.022, hoch, gelb ? -0.128 : -0.138), ...zurSchiene], farbe, TISCH + 0.005),
    );
  });
  const uhrSchatten = standschatten(bs, 0.23, 0.12, TISCH);
  uhrSchatten.position.x = uhrOrt.x; uhrSchatten.position.z = uhrOrt.z;
  const schaleSchatten = standschatten(bs, 0.13, 0.13, TISCH + 0.003);
  const fussSchatten = standschatten(bs, 0.17, 0.23, TISCH, 0.35);
  fussSchatten.position.x = STANGE.x - 0.07; fussSchatten.position.z = STANGE.z;
  fall.add(uhrSchatten, schaleSchatten, fussSchatten);

  // ---------------- Abschussgerät
  const wurf = new Group();
  scene.add(wurf);
  const band = massband(bs, 1.9);
  band.position.set(0, 0.002, 0.14);
  const bandEnden = new Mesh(bs.geometrie("fall-bandende", () => fasenQuader(0.012, 0.005, 0.03, 0.0015)), ms.chrom);
  bandEnden.position.set(-0.006, 0.0025, 0.14);
  const bandDose = new Mesh(bs.geometrie("fall-banddose", () => fasenQuader(0.055, 0.026, 0.055, 0.009)), ms.blech(0x2a2d34));
  bandDose.position.set(1.93, 0.013, 0.14);
  const unterlage = new Mesh(bs.geometrie("fall-unterlage", () => new BoxGeometry(1.53, 0.0006, 0.2)), stoff.papier);
  unterlage.position.set(1, 0.0003, 0);
  const papier = new Mesh(bs.geometrie("fall-kohle", () => new BoxGeometry(1.5, 0.001, 0.18)), new MeshStandardMaterial({ color: 0x343a46, roughness: 0.55, metalness: 0.15 }));
  papier.position.set(1, 0.001, 0);
  const klebeMat = bs.material("fall:klebeband", () => new MeshStandardMaterial({ color: 0xcdb98a, roughness: 0.6, transparent: true, opacity: 0.85 }));
  for (const x of [0.25, 1.75]) for (const zz of [-0.09, 0.09]) {
    const k = new Mesh(bs.geometrie("fall-klebestreifen", () => new BoxGeometry(0.05, 0.0006, 0.022)), klebeMat);
    k.position.set(x, 0.0018, zz);
    k.rotation.y = (x < 1) === (zz < 0) ? 0.75 : -0.75;
    wurf.add(k);
  }
  const papierName = beschriftung([{ text: "Kohlepapier" }], 0.06);
  papierName.position.set(1.45, 0.07, -0.12);
  wurf.add(band, bandEnden, bandDose, unterlage, papier, papierName);
  const saeule = new Mesh(bs.geometrie("fall-saeule", () => new CylinderGeometry(0.011, 0.011, 1, 20).translate(0, 0.5, 0)), ms.chrom);
  saeule.position.set(-0.12, 0, 0);
  const geraet = new Group();
  const geraetName = beschriftung([{ text: "Abschussgerät" }], 0.06);
  geraetName.position.set(-0.08, 0.1, 0);
  // Halteklotz des Geräts auf der Säule
  const sattel = new Mesh(bs.geometrie("fall-sattel", () => fasenQuader(0.036, 0.03, 0.04, 0.006)), ms.guss);
  sattel.position.set(-0.12, -0.052, 0);
  geraet.add(werfer(bs), sattel, geraetName);
  const wFuss = werferFuss(bs);
  wFuss.position.set(-0.12, 0, 0);
  const wSchatten = standschatten(bs, 0.12, 0.14);
  wSchatten.position.x = -0.13;
  // Auftreffplatten (nur mit zweiter Kugel): Sie leuchten beim Aufschlag
  const plattenMat = new MeshStandardMaterial({ color: 0x8b95a7, roughness: 0.4, metalness: 0.5 });
  const platten = [0, 1].map(() => {
    const m = new Mesh(bs.geometrie("fall-platte", () => fasenQuader(0.11, 0.008, 0.07, 0.002)), plattenMat);
    const rahmen = new Mesh(bs.geometrie("fall-plattenrahmen", () => fasenQuader(0.128, 0.006, 0.074, 0.002)), ms.kunststoffSchwarz);
    rahmen.position.y = -0.002;
    m.add(rahmen);
    wurf.add(m);
    return m;
  });
  wurf.add(saeule, geraet, wFuss, wSchatten);
  const geworfen = new Mesh(kugelGeo, stahl);
  const partner = new Mesh(kugelGeo, ms.messing);
  // zweiter Haltemagnet an einem Winkel vom Gerät
  const partnerMagnet = new Group();
  const pm = magnet(bs);
  pm.scale.setScalar(0.62);
  pm.position.y = -0.015;
  const oben = 0.014, R = 0.035; // R: dargestellter Radius der geworfenen Kugeln
  // Winkel: vom Magneten nach hinten, vor die Wange des Geräts und dort in einen Klemmblock
  const hx = -0.098, klemmY = -R - 0.02;
  const block = new Mesh(bs.geometrie("fall-klemmblock", () => fasenQuader(0.022, 0.026, 0.016, 0.003)), ms.guss);
  block.position.set(hx, klemmY, -0.05);
  const raendelKnopf = new Mesh(bs.geometrie("fall-klemmknopf", () => new CylinderGeometry(0.007, 0.007, 0.008, 14).rotateX(Math.PI / 2)), ms.kunststoffSchwarz);
  raendelKnopf.position.set(hx, klemmY, -0.038);
  const tuelle = new Mesh(bs.geometrie("fall-tuelle", () => new CylinderGeometry(0.006, 0.007, 0.007, 12)), ms.gummi);
  tuelle.position.set(-0.13, -R + 0.0265 - 0.015, -0.06); // auf der Oberkante der Wange
  partnerMagnet.add(pm, block, raendelKnopf, tuelle,
    stab(bs, new Vector3(0, oben, 0), new Vector3(hx, oben, 0), 0.0045, ms.chrom),
    stab(bs, new Vector3(hx, oben, 0), new Vector3(hx, oben, -0.05), 0.0045, ms.chrom),
    stab(bs, new Vector3(hx, oben + 0.002, -0.05), new Vector3(hx, klemmY, -0.05), 0.0045, ms.chrom));
  // Anschlussleitungen vom Magneten ins Gerät
  (["rot", "schwarz"] as const).forEach((farbe, i) => {
    const s = i ? 1 : -1;
    partnerMagnet.add(leitung(bs, [new Vector3(s * 0.0045, 0.022, -0.0025), new Vector3(s * 0.003 - 0.012, 0.034, -0.012), new Vector3(-0.07, 0.03, -0.035 + s * 0.003),
      new Vector3(-0.128 + s * 0.003, 0.012, -0.058), new Vector3(-0.13 + s * 0.0025, tuelle.position.y, -0.06)], farbe, -Infinity, 0.0016));
  });
  wurf.add(geworfen, partner, partnerMagnet);
  const wurfSpurMat = new MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x4a3200, transparent: true, opacity: 0.55 });
  const spur = Array.from({ length: 10 }, () => {
    const m = new Mesh(kugelGeo, wurfSpurMat);
    m.scale.setScalar(0.016);
    wurf.add(m);
    return m;
  });
  // Abdrücke auf dem Kohlepapier: je Schuss ein Punkt
  const punktMat = new MeshStandardMaterial({ color: 0xffd34d, emissive: 0x6b4e00, roughness: 0.6 });
  const punkte = new Map<number, Mesh>();

  const becher = new Group();
  const wand = new Mesh(becherGeometrie(bs), new MeshStandardMaterial({ color: 0xd9534f, roughness: 0.35, side: DoubleSide }));
  const becherName = beschriftung([{ text: "Becher" }], 0.06);
  becherName.position.set(0, 0.11, 0);
  becher.add(wand, becherName, standschatten(bs, 0.07, 0.07, 0.0015));
  wurf.add(becher);

  let ansicht = opts.ansicht;
  const zeichne = () => {
    const t = opts.uhr.t;
    richte(z.versuch);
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
      for (const a of adern) a.scale.y = Math.max(0.01, halter.position.y + 0.02 - a.position.y);
      roehre.visible = durchfuehrung.visible = z.luft === 0;
      frei.visible = skala.halter.visible = z.luft !== 0;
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
