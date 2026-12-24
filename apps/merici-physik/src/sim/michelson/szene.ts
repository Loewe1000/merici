// 3D-Szene des Michelson-Interferometers auf der Lochrasterplatte im dunklen Optiklabor. Koordinaten in m: y nach oben.
// Laser vorn (läuft nach −z), Strahlteiler in der Mitte, Spiegel 1 hinten, Spiegel 2 rechts an der Mikrometerschraube, Linse und Schirm links.
// Bei Mikrowellen: Sender, Teilerplatte, zwei Metallplatten und Empfänger an denselben Stellen. Rechnung in physik.ts.
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace,
  Vector3, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, rundQuader, stecker } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { raendel } from "../ui/laborteile";
import { isolierfarbe, materialSatz, zufall } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { kasten, leitung, ring, saeule, sammler, spiegelFassung, walze, type Kleinteil } from "../ui/optikteile";
import { empfang, erwaermungK, helligkeit, normalisiere, type MiZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 30, el: 40, dist: 1.0, ziel: [0, 0.075, -0.01], schmal: 1.0 },
  oben: { az: 0, el: 86, dist: 1.05, ziel: [0, 0.02, -0.03], schmal: 0.95 },
  schirm: { az: 66, el: 20, dist: 0.62, ziel: [-0.12, 0.07, 0], schmal: 1.0 },
};
const FARBEN = { real: 0x0b1018, schema: 0xf1f4f8 };
const Y0 = 0.018;
/** Höhe des Strahls */
const Y = 0.085;
const M1 = new Vector3(0, Y, -0.17);
const M2 = new Vector3(0.19, Y, 0);
const QUELLE = new Vector3(0, Y, 0.17);
const SCHIRM = new Vector3(-0.23, Y, 0);

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: MiZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 1.8], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  // Dunkles Optiklabor: die Lochrasterplatte ist der Tisch, ihre Oberseite liegt bei Y0
  const lab = labor(B, { licht: "dunkel", helligkeit: 1.7, tisch: { art: "optik", breite: 0.8, tiefe: 0.625, dicke: 0.04, y: Y0, x: 0.02, z: 0.0125 }, radius: 0.34, mitte: [0, Y0, 0] });

  const schwarz = ms.kunststoffSchwarz, alu = ms.alu, chrom = ms.chrom, messing = ms.messing;
  // Halter aus hell eloxiertem Metall, damit sie sich von der dunklen Lochplatte abheben
  const eloxal = bs.material("mi-eloxal", () => new MeshStandardMaterial({ color: 0x626b77, metalness: 0.6, roughness: 0.42, envMapIntensity: 2, emissive: 0x0e1115 }));
  const w = { schwarz: eloxal, chrom, alu, messing };
  /** Netze mit Kleinteilen, die im Schema fehlen */
  const kleinteile: Kleinteil[] = [];
  const sammeln = (name: string) => sammler(bs, name, kleinteile);
  const bild = (name: string, breite: number, hoch: number, malen: (g: CanvasRenderingContext2D) => void) => bs.textur(name, () => {
    const c = document.createElement("canvas");
    c.width = breite; c.height = hoch;
    malen(c.getContext("2d")!);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    return t;
  });
  // Spiegelung als schräger Verlauf mit hellem Band
  const spiegelBild = bild("mi-spiegelbild", 128, 128, (g) => {
    const v = g.createLinearGradient(0, 0, 128, 128);
    for (const [o, f] of [[0, "#e8f1fb"], [0.28, "#9fb0c6"], [0.44, "#ffffff"], [0.52, "#c3d2e6"], [0.62, "#66768e"], [1, "#344054"]] as const) v.addColorStop(o, f);
    g.fillStyle = v; g.fillRect(0, 0, 128, 128);
  });
  const spiegelMat = bs.material("mi-spiegel", () => new MeshStandardMaterial({ map: spiegelBild, emissiveMap: spiegelBild, emissive: 0xffffff, emissiveIntensity: 0.3, metalness: 0.85, roughness: 0.08, envMapIntensity: 3 }));
  const glas = bs.material("mi-glas", () => new MeshStandardMaterial({ color: 0x9fd4ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.34, depthWrite: false, envMapIntensity: 2.5, emissive: 0x16344c }));
  const schilder: Sprite[] = [];
  const schild = (g: Group | typeof scene, text: string, x: number, y: number, zz: number, h = 0.022) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    schilder.push(s);
    g.add(s);
    return s;
  };
  const gruppe = (in_: Group | typeof scene) => { const g = new Group(); in_.add(g); return g; };

  // Im Schema statt der Lochplatte eine schlichte helle Platte
  const schemaPlatte = new Mesh(bs.geometrie("mi-schemaplatte", () => rundQuader(0.58, 0.012, 0.46, 0.002, 1).translate(0, Y0 - 0.006, 0)), ms.blech(0xc9d0d9));
  scene.add(schemaPlatte);
  /** reine Dekoration, im Schema weg */
  const deko = gruppe(scene);

  // ---- Strahlen: Zylinder zwischen zwei Punkten
  const strahlMat = bs.material("mi-strahl", () => new MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.85 }));
  const strahlen = new Group();
  scene.add(strahlen);
  const strahl = (a: Vector3, b: Vector3, r: number, versatz = 0) => {
    const d = b.clone().sub(a);
    const m = new Mesh(bs.geometrie("mi-einheit", () => new CylinderGeometry(1, 1, 1, 8)), strahlMat);
    m.scale.set(r, d.length(), r);
    m.position.copy(a).addScaledVector(d, 0.5).add(new Vector3(versatz, 0, versatz));
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    strahlen.add(m);
    return m;
  };
  const MITTE = new Vector3(0, Y, 0);
  strahl(QUELLE.clone().setZ(0.13), MITTE, 0.0018);
  strahl(MITTE, M1, 0.0018);
  const zuM2 = strahl(MITTE, M2, 0.0018);
  const zumSchirm = strahl(MITTE, new Vector3(-0.08, Y, 0), 0.0024);
  // hinter der Linse weitet sich das Licht
  const kegel = new Mesh(bs.geometrie("mi-kegel", () => new ConeGeometry(0.045, 0.15, 24, 1, true)), bs.material("mi-kegelmat", () => new MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.14, side: DoubleSide, depthWrite: false })));
  kegel.rotation.z = -Math.PI / 2;
  kegel.position.set(-0.155, Y, 0);
  strahlen.add(kegel);

  // Lichtschein um die Strahlen und Auftreffpunkte
  const scheinMat = bs.material("mi-schein", () => new MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.16, depthWrite: false, blending: AdditiveBlending }));
  const schein = new Group();
  scene.add(schein);
  for (const m of [...strahlen.children].filter((o) => o !== kegel) as Mesh[]) {
    const h = new Mesh(m.geometry, scheinMat);
    h.position.copy(m.position);
    h.quaternion.copy(m.quaternion);
    h.scale.set(m.scale.x * 2.8, m.scale.y, m.scale.z * 2.8);
    schein.add(h);
  }
  const punktGeo = bs.geometrie("mi-punkt", () => new SphereGeometry(0.0032, 12, 8));
  const punkt = (x: number, y: number, zz: number) => { const m = new Mesh(punktGeo, strahlMat); m.position.set(x, y, zz); strahlen.add(m); return m; };
  punkt(0, Y, 0);
  const punkt1 = punkt(0, Y, M1.z + 0.0042);
  const punkt2 = punkt(M2.x - 0.0042, Y, 0);

  // ======== Licht: Laser, Strahlteiler, Spiegel, Linse, Schirm
  const licht = new Group();
  scene.add(licht);
  // Helium-Neon-Laser: Rohrgehäuse mit Endkappen, Austrittsblende mit Verschluss, in zwei Ringhaltern auf Säulen
  const laser = sammeln("laser");
  const q = Math.PI / 2;
  laser.teil(ms.blech(0x2c4a7c), walze(0.024, 0.13, 40), [0, Y, 0.2], [q, 0, 0]);
  for (const zz of [0.1325, 0.2695]) {
    laser.teil(schwarz, walze(0.027, 0.015, 40), [0, Y, zz], [q, 0, 0]);
    laser.klein(alu, ring(0.024, 0.0275, 0.003, 40), [0, Y, zz + (zz < 0.2 ? 0.009 : -0.009)], [q, 0, 0]);
  }
  laser.teil(messing, ring(0.0035, 0.011, 0.004, 28), [0, Y, 0.1242], [q, 0, 0]);
  laser.klein(chrom, walze(0.0022, 0.008, 10), [0, Y + 0.03, 0.133]);
  laser.klein(schwarz, raendel(0.0055, 0.005, 16), [0, Y + 0.032, 0.133]);
  for (const zz of [0.165, 0.245]) {
    laser.teil(alu, ring(0.0242, 0.0305, 0.012, 40), [0, Y, zz], [q, 0, 0]);
    laser.teil(alu, kasten(0.02, 0.008, 0.014), [0, Y - 0.031, zz]);
    for (const a of [q, q + 2.1, q - 2.1]) laser.klein(chrom, walze(0.0035, 0.006, 10), [0.032 * Math.cos(a), Y + 0.032 * Math.sin(a), zz], [0, 0, a - q]);
    saeule(laser, w, 0, zz, Y0, Y - 0.034, Math.PI);
  }
  laser.fertig(licht);
  // Warnzeichen auf dem Rohr und Netzkabel nach hinten über die Tischkante
  const warnbild = bs.textur("mi-warnung", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f2c81d"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = g.fillStyle = "#14140f"; g.lineWidth = 9; g.lineJoin = "round";
    g.beginPath(); g.moveTo(64, 18); g.lineTo(112, 104); g.lineTo(16, 104); g.closePath(); g.stroke();
    g.beginPath(); g.arc(64, 74, 8, 0, 7); g.fill();
    g.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; g.beginPath(); g.moveTo(64, 74); g.lineTo(64 + 21 * Math.cos(a), 74 + 21 * Math.sin(a)); g.stroke(); }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  });
  const warnung = new Mesh(bs.geometrie("mi-warnflaeche", () => new CylinderGeometry(0.0243, 0.0243, 0.028, 16, 1, true, q + 0.15, 1.1).rotateX(q)), bs.material("mi-warnmat", () => new MeshStandardMaterial({ map: warnbild, roughness: 0.5 })));
  warnung.position.set(0, Y, 0.205);
  const netz = new Group();
  const gummi = ms.isolierung(isolierfarbe("schwarz"));
  netz.add(leitung(bs, "netz", [new Vector3(0, Y, 0.276), new Vector3(0, Y - 0.012, 0.293), new Vector3(0.012, Y0 + 0.004, 0.308), new Vector3(0.042, Y0 + 0.004, 0.328), new Vector3(0.05, Y0 - 0.12, 0.34)], gummi, 0.003));
  deko.add(netz);
  licht.add(warnung);
  const laserSchild = schild(licht, "Laser", 0.02, Y + 0.055, 0.21);
  // Strahlteiler unter 45° auf einer Säule: beim Licht eine runde Glasplatte in Alufassung, bei Mikrowellen eine eckige matte Platte in einer Klemmleiste
  const fest = sammeln("teiler");
  saeule(fest, w, 0, 0, Y0, Y - 0.04, -0.75 * Math.PI);
  fest.fertig(gruppe(scene));
  const optik = sammeln("teileroptik");
  optik.teil(alu, ring(0.031, 0.037, 0.009, 44), [0, Y, 0], [q, Math.PI / 4, 0]);
  optik.teil(eloxal, kasten(0.022, 0.01, 0.014), [0, Y - 0.039, 0], [0, Math.PI / 4, 0]);
  const teilerOptik = optik.fertig(gruppe(scene));
  const teiler = new Mesh(bs.geometrie("mi-teiler", () => new CylinderGeometry(0.031, 0.031, 0.004, 40).rotateX(q)), glas);
  teiler.position.copy(MITTE);
  teiler.rotation.y = Math.PI / 4;
  teilerOptik.add(teiler);
  const teilerWelle = gruppe(scene);
  teilerWelle.rotation.y = Math.PI / 4;
  const leisteT = sammeln("teilerleiste");
  leisteT.teil(eloxal, kasten(0.056, 0.012, 0.016), [0, Y - 0.039, 0]);
  for (const k of [-1, 1]) leisteT.klein(chrom, walze(0.0028, 0.019, 10), [k * 0.018, Y - 0.039, 0], [q, 0, 0]);
  leisteT.fertig(teilerWelle);
  const acryl = bs.material("mi-acryl", () => new MeshStandardMaterial({ color: 0xd9d3bd, roughness: 0.75, transparent: true, opacity: 0.42, depthWrite: false, emissive: 0x2b2a22 }));
  const scheibe = new Mesh(bs.geometrie("mi-teilerplatte", () => rundQuader(0.09, 0.08, 0.004, 0.0012, 1)), acryl);
  scheibe.position.y = Y + 0.004;
  teilerWelle.add(scheibe);
  const teilerSchild = schild(scene, "Strahlteiler", -0.02, Y + 0.06, 0.02);
  const spiegel = (name: string) => {
    const t = sammeln(name), g = new Group();
    spiegelFassung(t, w, spiegelMat);
    return t.fertig(g);
  };
  const s1 = spiegel("spiegel1");
  s1.position.copy(M1);
  const s2 = spiegel("spiegel2");
  s2.position.copy(M2);
  s2.rotation.y = -q;
  licht.add(s1, s2);
  const spiegelFuss = sammeln("spiegelfuss");
  saeule(spiegelFuss, w, M1.x, M1.z - 0.012, Y0, Y - 0.036, 0);
  saeule(spiegelFuss, w, M2.x + 0.012, M2.z, Y0, Y - 0.036, -q);
  spiegelFuss.fertig(gruppe(licht));
  schild(licht, "Spiegel 1", M1.x, Y + 0.058, M1.z);
  // Metallstab mit Heizwicklung an Spiegel 2, am Ende fest eingespannt
  const stabT = sammeln("stab");
  const sx = M2.x + 0.05;
  stabT.teil(alu, walze(0.006, 0.075, 20), [sx, Y, 0], [0, 0, q]);
  stabT.teil(ms.isolierung(0xe8e2d2), walze(0.0072, 0.05, 20), [sx, Y, 0], [0, 0, q]);
  for (let i = 0; i < 17; i++) stabT.teil(ms.kupferBlank, ring(0.0068, 0.0098, 0.0019, 22), [sx - 0.0232 + i * 0.0029, Y, 0], [0, 0, q]);
  for (const dx of [-0.028, 0.028]) stabT.teil(messing, ring(0.0055, 0.0112, 0.005, 24), [sx + dx, Y, 0], [0, 0, q]);
  const stab = stabT.fertig(gruppe(licht));
  const stuetzT = sammeln("stuetze");
  const stx = M2.x + 0.085;
  stuetzT.teil(alu, kasten(0.014, 0.022, 0.028, 0.003), [stx, Y, 0]);
  stuetzT.teil(chrom, walze(0.0045, 0.006, 12), [stx, Y + 0.0135, 0.0065]);
  saeule(stuetzT, w, stx, 0, Y0, Y - 0.01, 0);
  // Fühlerkopf oben in der Einspannung: Messinghülse mit Knickschutz
  stuetzT.teil(messing, walze(0.0036, 0.013, 14), [stx, Y + 0.0175, -0.0065]);
  stuetzT.teil(schwarz, new CylinderGeometry(0.0024, 0.0038, 0.01, 14), [stx, Y + 0.029, -0.0065]);
  const stuetze = stuetzT.fertig(gruppe(licht));
  const stabSchild = schild(licht, "Metallstab", M2.x + 0.07, Y - 0.01, 0.07, 0.019);
  schild(licht, "Spiegel 2", M2.x, Y + 0.058, M2.z);
  const thermo = digitalGeraet(bs, "thermometer", 0.11);
  thermo.gruppe.position.set(0.3, Y0, -0.11);
  thermo.gruppe.rotation.y = -0.35;
  // Stecker in der Frontbuchse eines Messgeräts (Buchse bei x = ±0,022). `ende`: dort beginnt das Kabel, `bogen`: Stützpunkt davor
  const einstecken = (in_: Group, geraet: Group, dx: number, farbe: "rot" | "schwarz") => {
    const dreh = geraet.rotation.y, vorn = new Vector3(Math.sin(dreh), 0, Math.cos(dreh));
    const dose = new Vector3(dx, 0.0133, 0.0283).applyAxisAngle(new Vector3(0, 1, 0), dreh).add(geraet.position);
    const zapfen = stecker(bs, farbe);
    zapfen.scale.setScalar(0.75);
    zapfen.position.copy(dose).addScaledVector(vorn, 0.018);
    zapfen.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), vorn.clone().negate());
    in_.add(zapfen);
    return { ende: dose.clone().addScaledVector(vorn, 0.022), bogen: dose.clone().addScaledVector(vorn, 0.042).setY(Y0 + 0.01) };
  };
  // Zwei Adern vom Fühlerkopf in die rote und die schwarze Buchse des Thermometers
  const fuehler = new Group();
  for (const [dx, farbe] of [[-0.022, "rot"], [0.022, "schwarz"]] as const) {
    const dose = einstecken(fuehler, thermo.gruppe, dx, farbe);
    fuehler.add(leitung(bs, `fuehler-${farbe}`, [
      new Vector3(stx + dx * 0.07, Y + 0.033, -0.0065), new Vector3(stx - 0.004 + dx * 0.1, Y + 0.026, -0.019), new Vector3(stx - 0.008 + dx * 0.25, Y - 0.022, -0.033), dose.bogen.setY(Y0 + 0.018), dose.ende,
    ], ms.isolierung(isolierfarbe(farbe))));
  }
  licht.add(thermo.gruppe, fuehler);
  const thermoSchild = schild(licht, "Thermometer", 0.3, Y0 + 0.095, -0.11, 0.019);

  // Mikrometerschraube rechts: Hülse mit Längsstrich, Trommel mit Teilung und Rändelgriff, Spindel drückt über den Hebel auf den Spiegel
  const skala = (name: string, breite: number, hoch: number, malen: (g: CanvasRenderingContext2D) => void) => bs.material(name, () => new MeshStandardMaterial({
    map: bs.textur(name, () => {
      const c = document.createElement("canvas");
      c.width = breite; c.height = hoch;
      const g = c.getContext("2d")!;
      g.fillStyle = "#cfd4da"; g.fillRect(0, 0, breite, hoch);
      g.fillStyle = "#17191d";
      malen(g);
      const t = new CanvasTexture(c);
      t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
      return t;
    }), metalness: 0.55, roughness: 0.36,
  }));
  const huelseMat = skala("mi-huelse", 256, 128, (g) => {
    // Längsstrich vorn oben mit Millimeterstrichen
    g.fillRect(31, 0, 2, 128);
    for (let y = 6; y < 128; y += 9) g.fillRect(y % 2 ? 33 : 17, y, 14, 2);
  });
  const trommelMat = skala("mi-trommel", 512, 64, (g) => {
    for (let i = 0; i < 50; i++) g.fillRect((i / 50) * 512, 0, 2.5, i % 5 === 0 ? 34 : 20);
  });
  const schraube = new Group();
  schraube.position.set(0.245, Y, 0);
  const huelse = new Mesh(bs.geometrie("mi-huelsenrohr", () => new CylinderGeometry(0.0085, 0.0085, 0.035, 32, 1, true).rotateZ(q)), huelseMat);
  const trommel = new Group();
  const tm = new Mesh(bs.geometrie("mi-trommelrohr", () => new CylinderGeometry(0.0138, 0.0138, 0.018, 48, 1, true).rotateZ(q)), trommelMat);
  tm.position.x = -0.005;
  const griffT = sammeln("trommelgriff");
  griffT.teil(chrom, ring(0.0085, 0.0138, 0.001, 40), [-0.0139, 0, 0], [0, 0, q]);
  griffT.teil(alu, raendel(0.0145, 0.012, 30).rotateZ(-q), [0.004, 0, 0]);
  griffT.teil(chrom, walze(0.0075, 0.006, 20), [0.019, 0, 0], [0, 0, q]);
  griffT.teil(schwarz, kasten(0.001, 0.009, 0.0018, 0.0004), [0.0222, 0, 0]);
  trommel.add(tm);
  griffT.fertig(trommel);
  trommel.position.x = 0.028;
  schraube.add(huelse, trommel);
  licht.add(schraube);
  // Bock: Klemmring um die Hülse auf einer Säule; davor der Hebel im Lagerblock und die Spindel
  const bockT = sammeln("bock");
  const lx = M2.x + 0.0345;
  bockT.teil(schwarz, ring(0.0087, 0.0145, 0.012, 32), [0.236, Y, 0], [0, 0, q]);
  bockT.teil(schwarz, kasten(0.012, 0.009, 0.016), [0.236, Y - 0.017, 0]);
  bockT.klein(chrom, raendel(0.0045, 0.005, 14), [0.236, Y + 0.0145, 0]);
  saeule(bockT, w, 0.236, 0, Y0, Y - 0.018, -q);
  bockT.teil(chrom, walze(0.0032, 0.228 - lx, 14), [(lx + 0.228) / 2, Y, 0], [0, 0, q]);
  bockT.teil(chrom, new SphereGeometry(0.0034, 12, 8), [lx, Y, 0]);
  bockT.teil(messing, kasten(0.0045, Y - Y0 - 0.002, 0.011, 0.0015), [M2.x + 0.029, (Y + Y0) / 2 + 0.005, 0]);
  bockT.teil(chrom, walze(0.0018, M2.x + 0.029 - (M2.x + 0.019), 10), [M2.x + 0.024, Y, 0], [0, 0, q]);
  bockT.teil(schwarz, kasten(0.014, 0.014, 0.02), [M2.x + 0.031, Y0 + 0.007, 0]);
  bockT.teil(chrom, walze(0.0028, 0.022, 12), [M2.x + 0.029, Y0 + 0.011, 0], [q, 0, 0]);
  const bock = bockT.fertig(gruppe(licht));
  const schraubenSchild = schild(licht, "Mikrometerschraube", 0.25, Y - 0.01, 0.07, 0.019);
  // Linse in Fassung
  const linse = new Mesh(bs.geometrie("mi-linse", () => new SphereGeometry(0.022, 32, 16).scale(0.22, 1, 1)), glas);
  linse.position.set(-0.08, Y, 0);
  licht.add(linse);
  const linseT = sammeln("linse");
  linseT.teil(alu, ring(0.022, 0.029, 0.01, 40), [-0.08, Y, 0], [0, 0, q]);
  linseT.teil(eloxal, kasten(0.014, 0.01, 0.018), [-0.08, Y - 0.031, 0]);
  saeule(linseT, w, -0.08, 0, Y0, Y - 0.033, q * 3);
  linseT.fertig(gruppe(licht));
  const linsenSchild = schild(licht, "Linse", -0.08, Y + 0.045, 0.01);
  // Schirm mit Ringen (Leinwand als Textur)
  const leinwand = document.createElement("canvas");
  leinwand.width = leinwand.height = 192;
  const tex = bs.textur("mi-ringe", () => new CanvasTexture(leinwand));
  tex.colorSpace = SRGBColorSpace;
  const flaeche = new Mesh(bs.geometrie("mi-schirmflaeche", () => new PlaneGeometry(0.12, 0.12)), bs.material("mi-schirmmat", () => new MeshBasicMaterial({ map: tex })));
  flaeche.position.copy(SCHIRM).add(new Vector3(0.004, 0, 0));
  flaeche.rotation.y = Math.PI / 2;
  licht.add(flaeche);
  // Schirm im Alurahmen, unten in einer Nutleiste mit zwei Klemmschrauben
  const schirmT = sammeln("schirm");
  schirmT.teil(schwarz, kasten(0.006, 0.128, 0.128, 0.001), [SCHIRM.x - 0.001, Y, 0]);
  for (const k of [-1, 1]) {
    schirmT.teil(alu, kasten(0.0095, 0.132, 0.006, 0.0015), [SCHIRM.x + 0.001, Y, k * 0.0635]);
    schirmT.teil(alu, kasten(0.0095, 0.006, 0.121, 0.0015), [SCHIRM.x + 0.001, Y + k * 0.063, 0]);
    schirmT.teil(eloxal, kasten(0.028, 0.012, 0.016), [SCHIRM.x, Y0 + 0.006, k * 0.073]);
    schirmT.klein(chrom, raendel(0.0055, 0.006, 16), [SCHIRM.x + 0.006, Y0 + 0.012, k * 0.074]);
  }
  schirmT.teil(eloxal, kasten(0.022, 0.0068, 0.136), [SCHIRM.x, Y0 + 0.0034, 0]);
  schirmT.fertig(gruppe(licht));
  schild(licht, "Schirm", SCHIRM.x, Y + 0.09, 0);

  // ======== Küvette in Arm 1 mit Schlauch, Pumpe und Manometer
  const kuevette = new Group();
  scene.add(kuevette);
  const rohr = new Mesh(bs.geometrie("mi-rohr", () => new CylinderGeometry(0.0155, 0.0155, 0.07, 32, 1, true).rotateX(q)), glas);
  rohr.position.set(0, Y, -0.095);
  kuevette.add(rohr);
  const kueT = sammeln("kuevette");
  for (const k of [-1, 1]) {
    const zz = -0.095 + k * 0.035;
    kueT.teil(alu, ring(0.0125, 0.0195, 0.009, 36), [0, Y, zz], [q, 0, 0]);
    kueT.teil(chrom, ring(0.0125, 0.0145, 0.0015, 32), [0, Y, zz + k * 0.0052], [q, 0, 0]);
    const fenster = new Mesh(bs.geometrie("mi-fenster", () => new CylinderGeometry(0.0128, 0.0128, 0.002, 28).rotateX(q)), glas);
    fenster.position.set(0, Y, zz);
    kuevette.add(fenster);
  }
  // Schlauchstutzen oben, Auflage im Prisma auf der Säule
  for (const k of [-1, 1]) {
    kueT.teil(messing, walze(0.0042, 0.007, 12), [k * 0.012, Y + 0.0125, -0.095]);
    kueT.teil(messing, walze(0.0026, 0.01, 12), [k * 0.012, Y + 0.019, -0.095]);
    kueT.teil(alu, kasten(0.008, 0.012, 0.03), [k * 0.012, Y - 0.018, -0.095]);
  }
  kueT.teil(alu, kasten(0.034, 0.007, 0.03), [0, Y - 0.026, -0.095]);
  saeule(kueT, w, 0, -0.095, Y0, Y - 0.029, 0);
  kueT.fertig(gruppe(kuevette));
  const mano = digitalGeraet(bs, "manometer", 0.11);
  mano.gruppe.position.set(-0.15, Y0, -0.16);
  mano.gruppe.rotation.y = 0.35;
  const anschluss = new Vector3(0.062, 0.035, 0).applyAxisAngle(new Vector3(0, 1, 0), 0.35).add(mano.gruppe.position);
  const manoT = sammeln("manostutzen");
  manoT.teil(messing, walze(0.0042, 0.014, 12), [0.057, 0.035, 0], [0, 0, q]);
  manoT.fertig(mano.gruppe);
  const austritt = new Vector3(0.012, 0, 0).applyAxisAngle(new Vector3(0, 1, 0), 0.35).add(anschluss);
  kuevette.add(mano.gruppe, leitung(bs, "mano", [
    new Vector3(-0.012, Y + 0.022, -0.095), new Vector3(-0.015, Y + 0.035, -0.1), new Vector3(-0.031, Y + 0.022, -0.128), new Vector3(-0.055, Y - 0.024, -0.168), austritt, anschluss,
  ], gummi, 0.003));
  schild(kuevette, "Küvette", 0.06, Y + 0.035, -0.1);
  schild(kuevette, "Manometer", -0.15, Y0 + 0.095, -0.16, 0.019);

  // ======== Mikrowellen
  const mw = new Group();
  scene.add(mw);
  // Sender und Empfänger: Hornantenne mit Hohlleiter und Flansch vor dem Elektronikkasten
  const mwT = sammeln("mw");
  const hornMat = bs.material("mi-hornmat", () => new MeshStandardMaterial({ color: 0xaab3c0, metalness: 0.85, roughness: 0.34, side: DoubleSide }));
  const horn = (x: number, zz: number, drehung: number) => {
    const c = Math.cos(drehung), n = Math.sin(drehung);
    const teil = (m: typeof alu | typeof hornMat, g: BufferGeometry, l: number, y = 0, quer = 0) => mwT.teil(m, g, [x + n * l + c * quer, Y + y, zz + c * l - n * quer], [0, drehung, 0]);
    // Öffnung zeigt nach +z der Gruppe
    teil(hornMat, new CylinderGeometry(0.038, 0.014, 0.056, 4, 1, true).rotateY(Math.PI / 4).rotateX(q), 0.007);
    for (const k of [-1, 1]) {
      teil(alu, kasten(0.059, 0.004, 0.003, 0.001), 0.035, k * 0.0275);
      teil(alu, kasten(0.004, 0.051, 0.003, 0.001), 0.035, 0, k * 0.0275);
    }
    teil(alu, kasten(0.02, 0.02, 0.02), -0.028);
    teil(alu, kasten(0.032, 0.032, 0.004, 0.001), -0.021);
    for (const a of [-1, 1]) for (const d of [-1, 1]) mwT.klein(chrom, walze(0.0022, 0.0025, 8).rotateX(q), [x + n * -0.0182 + c * d * 0.012, Y + a * 0.012, zz + c * -0.0182 - n * d * 0.012], [0, drehung, 0]);
    teil(ms.blech(0x2456b8), kasten(0.048, 0.042, 0.048, 0.004), -0.062);
    teil(schwarz, kasten(0.05, 0.044, 0.004, 0.0015), -0.086);
    teil(chrom, ring(0.002, 0.0055, 0.004, 16).rotateX(q), -0.089, -0.008);
  };
  horn(0, 0.16, Math.PI);
  horn(-0.17, 0, Math.PI / 2);
  saeule(mwT, w, 0, 0.215, Y0, Y - 0.021, Math.PI);
  saeule(mwT, w, -0.228, 0, Y0, Y - 0.021, q);
  mwT.fertig(gruppe(mw));
  schild(mw, "Sender", 0.02, Y + 0.06, 0.2);
  schild(mw, "Empfänger", -0.2, Y + 0.065, 0);
  // Metallplatten: unten in einer Klemmleiste auf einer Säule
  // gebürstetes Aluminium
  const buerste = bild("mi-buerste", 256, 256, (g) => {
    const zz = zufall(23);
    g.fillStyle = "#c3cbd6"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = zz() < 0.5 ? `rgba(255,255,255,${0.05 + zz() * 0.16})` : `rgba(60,72,90,${0.04 + zz() * 0.11})`;
      g.fillRect(zz() * 256 - 60, zz() * 256, 40 + zz() * 180, 0.7 + zz());
    }
  });
  // UV der Quader in Metern: eine Kachel über die ganze Platte
  buerste.repeat.set(1 / 0.11, 1 / 0.11);
  buerste.offset.set(0.5, 0.5);
  const plattenMat = bs.material("mi-platte", () => new MeshStandardMaterial({ map: buerste, emissiveMap: buerste, emissive: 0xffffff, emissiveIntensity: 0.09, metalness: 0.65, roughness: 0.42, envMapIntensity: 2.4 }));
  const platte = (x: number, zz: number, quer: boolean) => {
    const g = new Group();
    g.position.set(x, Y, zz);
    if (quer) g.rotation.y = q;
    const t = sammeln(quer ? "platte2" : "platte1");
    t.teil(plattenMat, kasten(0.11, 0.1, 0.005, 0.0012), [0, 0, 0]);
    // Kantenfalz oben und seitlich, zwei durchgehende Schrauben
    t.teil(alu, kasten(0.11, 0.0045, 0.0075, 0.0012), [0, 0.04775, 0]);
    for (const k of [-1, 1]) {
      t.teil(alu, kasten(0.0045, 0.0955, 0.0075, 0.0012), [k * 0.05275, -0.00225, 0]);
      t.klein(chrom, walze(0.0038, 0.0078, 14), [k * 0.04, -0.035, 0], [q, 0, 0]);
      t.klein(schwarz, walze(0.0016, 0.0083, 6), [k * 0.04, -0.035, 0], [q, 0, 0]);
    }
    t.teil(eloxal, kasten(0.05, 0.012, 0.018), [0, -0.0495, 0]);
    for (const k of [-1, 1]) t.klein(chrom, walze(0.0032, 0.004, 10), [k * 0.016, -0.0495, k * 0.0105], [q, 0, 0]);
    saeule(t, w, 0, 0, Y0 - Y, -0.054, quer ? Math.PI : 0);
    t.fertig(g);
    mw.add(g);
    return g;
  };
  platte(0, -0.175, false);
  const p2 = platte(M2.x, 0, true);
  schild(mw, "Platte 1", 0.085, Y + 0.035, -0.175);
  const p2Schild = schild(mw, "Platte 2", M2.x, Y + 0.085, 0);
  // Ausschnitt 18 bis 32 cm: Die Mitte der Platte steht über dem Wert, den die Ableseskala im Panel zeigt (250 mm bei s = 50 mm)
  const band = massband(bs, 0.14, 18);
  band.position.set(M2.x - 0.07, Y0 + 0.002, 0.075);
  mw.add(band);
  const strom = digitalGeraet(bs, "ampere", 0.11);
  strom.gruppe.position.set(-0.19, Y0, 0.14);
  strom.gruppe.rotation.y = 0.3;
  mw.add(strom.gruppe);

  // Kabel des Empfängers zum Messgerät, Versorgung des Senders nach hinten
  for (const [dx, farbe, dz] of [[-0.022, "rot", -0.006], [0.022, "schwarz", 0.006]] as const) {
    const dose = einstecken(mw, strom.gruppe, dx, farbe);
    mw.add(leitung(bs, `empfang-${farbe}`, [
      new Vector3(-0.257, Y - 0.006, dz), new Vector3(-0.283, Y - 0.028, dz + 0.01), new Vector3(-0.284 - dx * 0.2, Y0 + 0.004, 0.1), new Vector3(dx < 0 ? -0.25 : -0.19, Y0 + 0.004, 0.2 - dx * 0.3), dose.bogen, dose.ende,
    ], ms.isolierung(isolierfarbe(farbe))));
  }
  // Versorgung des Senders nach hinten, im Schema weg
  const senderNetz = gruppe(mw);
  senderNetz.add(leitung(bs, "sender", [new Vector3(0.008, Y, 0.249), new Vector3(0.022, Y - 0.02, 0.27), new Vector3(0.05, Y0 + 0.004, 0.29), new Vector3(0.082, Y0 + 0.004, 0.328), new Vector3(0.09, Y0 - 0.12, 0.34)], gummi, 0.0025));

  // Handvakuumpumpe (liegt auf der Platte) mit Schlauch zur Küvette
  const pumpT = sammeln("pumpe");
  const px = 0.11, py = Y0 + 0.0175, pz = -0.17, blau = ms.blech(0x1d4ed8);
  pumpT.teil(blau, walze(0.015, 0.058, 28), [px, py, pz], [0, 0, q]);
  for (const k of [-1, 1]) pumpT.teil(schwarz, walze(0.0175, 0.01, 28), [px + k * 0.031, py, pz], [0, 0, q]);
  pumpT.teil(messing, walze(0.0032, 0.014, 12), [px - 0.042, py, pz], [0, 0, q]);
  pumpT.teil(chrom, walze(0.0035, 0.02, 12), [px + 0.045, py, pz], [0, 0, q]);
  pumpT.teil(schwarz, raendel(0.011, 0.007, 20).rotateZ(-q), [px + 0.053, py, pz]);
  pumpT.teil(schwarz, kasten(0.012, 0.014, 0.012), [px + 0.012, py + 0.017, pz]);
  pumpT.teil(schwarz, kasten(0.056, 0.006, 0.014, 0.0028), [px - 0.01, py + 0.025, pz], [0, 0, 0.12]);
  pumpT.fertig(gruppe(kuevette));
  kuevette.add(leitung(bs, "pumpe", [
    new Vector3(0.012, Y + 0.022, -0.095), new Vector3(0.016, Y + 0.038, -0.099), new Vector3(0.036, Y + 0.018, -0.128), new Vector3(0.042, py + 0.016, -0.164), new Vector3(px - 0.064, py, pz), new Vector3(px - 0.047, py, pz),
  ], gummi, 0.003));
  const pumpSchatten = standschatten(bs, 0.09, 0.045, Y0, 0.5);
  pumpSchatten.position.x = px;
  pumpSchatten.position.z = pz;
  kuevette.add(pumpSchatten);

  const zeichneRinge = () => {
    const g = leinwand.getContext("2d")!;
    const farbe = z.laser === 2 ? [40, 255, 90] : [255, 40, 40];
    g.fillStyle = "#0a0a0c";
    g.fillRect(0, 0, 192, 192);
    const v = g.createRadialGradient(96, 96, 0, 96, 96, 92);
    for (let i = 0; i <= 48; i++) {
      const r = i / 48, h = helligkeit(z, r) * (1 - 0.6 * r * r);
      v.addColorStop(r, `rgb(${farbe.map((c) => Math.round(8 + (c - 8) * h)).join(",")})`);
    }
    g.fillStyle = v;
    g.beginPath();
    g.arc(96, 96, 92, 0, 2 * Math.PI);
    g.fill();
    tex.needsUpdate = true;
  };

  let gezeichnet = "";
  const anwenden = () => {
    const welle = z.versuch === 1;
    const schema = modus === "schema";
    lab.setSchema(schema);
    schemaPlatte.visible = schema;
    deko.visible = !schema;
    netz.visible = !welle;
    senderNetz.visible = pumpSchatten.visible = !schema;
    for (const k of kleinteile) k.geo.setDrawRange(0, schema ? k.ohne : Infinity);
    teilerOptik.visible = !welle;
    teilerWelle.visible = welle;
    // bei der Küvette neben dem Fuß, damit die Anzeige des Manometers frei bleibt
    if (z.versuch === 2) teilerSchild.position.set(0.055, Y - 0.042, 0.022);
    else teilerSchild.position.set(-0.02, Y + 0.06, 0.02);
    warnung.visible = !schema;
    schein.visible = !schema && !welle;
    punkt1.visible = punkt2.visible = !welle;
    licht.visible = !welle;
    mw.visible = welle;
    kuevette.visible = z.versuch === 2;
    kegel.visible = !welle;
    schraube.visible = bock.visible = z.versuch === 0 || z.versuch === 1;
    stab.visible = stuetze.visible = stabSchild.visible = z.versuch === 3;
    thermo.gruppe.visible = fuehler.visible = thermoSchild.visible = z.versuch === 3;
    thermo.anzeige.zeige(erwaermungK(z).toFixed(2).replace(".", ","), "K");
    schraubenSchild.visible = z.versuch === 0;
    laserSchild.visible = linsenSchild.visible = true;
    const farbe = welle ? 0x22c3ee : z.laser === 2 ? 0x22ee55 : 0xff3030;
    strahlMat.color.setHex(farbe);
    (kegel.material as MeshBasicMaterial).color.setHex(farbe);
    scheinMat.color.setHex(farbe);
    strahlMat.opacity = modus === "schema" ? 1 : welle ? 0.5 : 0.8;
    // Spiegelweg sichtbar übertrieben
    s2.position.x = M2.x + (z.versuch === 3 ? -z.w * 3e-5 : z.x * 2e-5);
    punkt2.position.x = s2.position.x - 0.0042;
    trommel.rotation.x = (z.x / 500) * 2 * Math.PI * 4;
    p2.position.x = M2.x + (z.s - 50) / 1000;
    p2Schild.position.x = p2.position.x;
    // Mikrowellen: Strahl endet an der verschobenen Platte und läuft bis in das Horn des Empfängers
    const l2 = welle ? p2.position.x : M2.x, lS = welle ? 0.145 : 0.08;
    zuM2.scale.y = l2; zuM2.position.x = l2 / 2;
    zumSchirm.scale.y = lS; zumSchirm.position.x = -lS / 2;
    mano.anzeige.zeige(String(z.p), "hPa");
    strom.anzeige.zeige(String(empfang(z)), "µA");
    const schluessel = `${z.laser}:${helligkeit(z).toFixed(3)}:${helligkeit(z, 0.5).toFixed(3)}`;
    if (!welle && schluessel !== gezeichnet) { gezeichnet = schluessel; zeichneRinge(); }
    B.hintergrund(FARBEN[modus]);
  };

  anwenden();
  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); anwenden(); },
    setModus(m) { modus = m; anwenden(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() {
      for (const s of schilder) { s.material.map?.dispose(); s.material.dispose(); }
      B.dispose();
    },
  };
};
