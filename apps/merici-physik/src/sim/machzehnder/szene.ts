// 3D-Szene des Mach-Zehnder-Interferometers auf der optischen Grundplatte. Koordinaten in m: y nach oben.
// Quelle links, Strahlteiler 1 vorn links, Arm 1 läuft nach hinten und dann nach rechts, Arm 2 nach rechts und dann nach hinten;
// Strahlteiler 2 hinten rechts, D1 dahinter rechts, D2 dahinter hinten. Die Strahlen zeigen nur die Wege des Aufbaus, kein Photon.
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace,
  Vector3, type BufferGeometry, type Material, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, rundQuader } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { gehaeuse, raendel } from "../ui/laborteile";
import { isolierfarbe, materialSatz } from "../ui/material";
import { kasten, leitung, ring, saeule, sammler, spiegelFassung, walze, type Kleinteil, type Sammler } from "../ui/optikteile";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { einzelKlicks, normalisiere, type MzZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 14, el: 50, dist: 0.92, ziel: [0.01, 0.04, -0.035], schmal: 1.05 },
  oben: { az: 0, el: 87, dist: 0.98, ziel: [0.01, 0.02, -0.035], schmal: 1.0 },
};
const SCHEMA_GRUND = 0xf1f4f8;
const Y0 = 0.018;
const Y = 0.075;
const X0 = -0.11, X1 = 0.11, Z0 = 0.07, Z1 = -0.11;
const q = Math.PI / 2;
/** Maßstab der Spiegelfassung (Spiegel etwa so groß wie die Teilerwürfel) */
const FASSUNG = 0.8;
/** Mitte des Zählgeräts auf dem Tisch */
const ZX = 0.214, ZZ = 0.095;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: MzZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 1.8], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  // Dunkles Optiklabor: die Lochrasterplatte ist der Tisch, ihre Oberseite liegt bei Y0
  const lab = labor(B, { licht: "dunkel", helligkeit: 1.7, tisch: { art: "optik", breite: 0.75, tiefe: 0.575, dicke: 0.04, y: Y0, x: 0, z: -0.025 }, radius: 0.3, mitte: [0, Y0, -0.03] });

  const schwarz = ms.kunststoffSchwarz, alu = ms.alu, chrom = ms.chrom, messing = ms.messing;
  // hell eloxiertes Metall, damit sich die Halter von der dunklen Lochplatte abheben
  const eloxal = bs.material("mz-eloxal", () => new MeshStandardMaterial({ color: 0x626b77, metalness: 0.6, roughness: 0.42, envMapIntensity: 2, emissive: 0x0e1115 }));
  const w = { schwarz: eloxal, chrom, alu, messing };
  /** Netze mit Kleinteilen, die im Schema fehlen */
  const kleinteile: Kleinteil[] = [];
  const sammeln = (name: string) => sammler(bs, name, kleinteile);
  const glas = bs.material("mz-glas", () => new MeshStandardMaterial({ color: 0x9fd4ff, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 3, emissive: 0x1d4563 }));
  const kitt = bs.material("mz-kitt", () => new MeshStandardMaterial({ color: 0xcfeaff, metalness: 0.3, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false, side: DoubleSide, emissive: 0x3c6c8c }));
  const bild = (name: string, breite: number, hoch: number, malen: (g: CanvasRenderingContext2D) => void) => bs.textur(name, () => {
    const c = document.createElement("canvas");
    c.width = breite; c.height = hoch;
    malen(c.getContext("2d")!);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    return t;
  });
  // Spiegelung als schräger Verlauf mit hellem Band
  const spiegelBild = bild("mz-spiegelbild", 128, 128, (g) => {
    const v = g.createLinearGradient(0, 0, 128, 128);
    for (const [o, f] of [[0, "#e8f1fb"], [0.28, "#9fb0c6"], [0.44, "#ffffff"], [0.52, "#c3d2e6"], [0.62, "#66768e"], [1, "#344054"]] as const) v.addColorStop(o, f);
    g.fillStyle = v; g.fillRect(0, 0, 128, 128);
  });
  const spiegelMat = bs.material("mz-spiegel", () => new MeshStandardMaterial({ map: spiegelBild, emissiveMap: spiegelBild, emissive: 0xffffff, emissiveIntensity: 0.3, metalness: 0.85, roughness: 0.08, envMapIntensity: 3 }));
  const schilder: Sprite[] = [];
  const schild = (g: Group, text: string, x: number, y: number, zz: number, h = 0.022) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    schilder.push(s);
    g.add(s);
    return s;
  };
  const gruppe = () => { const n = new Group(); scene.add(n); return n; };

  // Im Schema statt der Lochplatte eine schlichte helle Platte
  const schemaPlatte = new Mesh(bs.geometrie("mz-schemaplatte", () => rundQuader(0.6, 0.012, 0.48, 0.002, 1).translate(0, Y0 - 0.006, -0.03)), bs.material("mz-schemamat", () => new MeshStandardMaterial({ color: 0xc9d0d9, roughness: 0.92, metalness: 0 })));
  scene.add(schemaPlatte);
  /** reine Dekoration, im Schema weg */
  const deko = gruppe();

  // ---- Strahlen mit Lichtschein
  const strahlMat = bs.material("mz-strahl", () => new MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.85 }));
  const scheinMat = bs.material("mz-schein", () => new MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.16, depthWrite: false, blending: AdditiveBlending }));
  const scheine: Mesh[] = [];
  const einheit = bs.geometrie("mz-einheit", () => new CylinderGeometry(1, 1, 1, 8));
  const strahl = (g: Group, ax: number, az: number, bx: number, bz: number) => {
    const d = new Vector3(bx - ax, 0, bz - az);
    const m = new Mesh(einheit, strahlMat);
    m.scale.set(0.0018, d.length(), 0.0018);
    m.position.set((ax + bx) / 2, Y, (az + bz) / 2);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    const h = new Mesh(einheit, scheinMat);
    h.position.copy(m.position);
    h.quaternion.copy(m.quaternion);
    h.scale.set(0.0048, m.scale.y, 0.0048);
    scheine.push(h);
    g.add(m, h);
    return m;
  };
  const basis = gruppe();
  strahl(basis, -0.18, Z0, X0, Z0);
  // Arm 1 (mit Spiegel hinten links), Arm 2 (mit Spiegel vorn rechts)
  const arm1a = gruppe(), arm1b = gruppe(), arm2a = gruppe(), arm2b = gruppe();
  strahl(arm1a, X0, Z0, X0, -0.02);
  strahl(arm1b, X0, -0.02, X0, Z1);
  strahl(arm1b, X0, Z1, X1, Z1);
  strahl(arm2a, X0, Z0, 0.065, Z0);
  strahl(arm2b, 0.065, Z0, X1, Z0);
  strahl(arm2b, X1, Z0, X1, Z1);
  const aus1 = gruppe(), aus2 = gruppe();
  strahl(aus1, X1, Z1, 0.2, Z1);
  strahl(aus2, X1, Z1, X1, -0.2);

  // Alles Feststehende, je Werkstoff zusammengefasst
  const fest = sammeln("fest");
  const gummi = ms.isolierung(isolierfarbe("schwarz"));
  const lack = ms.blech(0x2c3a52);

  // ---- Quelle: eloxiertes Gehäuse mit Kühlrippen, Austrittstubus, Rückwandstecker, auf zwei Säulen
  const QX = -0.222;
  fest.teil(lack, kasten(0.068, 0.05, 0.05, 0.004), [QX, Y, Z0]);
  for (const k of [-1, 1]) fest.teil(eloxal, kasten(0.006, 0.053, 0.053, 0.0025), [QX + k * 0.033, Y, Z0]);
  for (let i = 0; i < 7; i++) fest.klein(eloxal, kasten(0.0032, 0.005, 0.042, 0.001), [QX - 0.024 + i * 0.0075, Y + 0.026, Z0]);
  fest.teil(eloxal, ring(0.0045, 0.0105, 0.011, 28), [-0.1825, Y, Z0], [0, 0, q]);
  fest.klein(messing, ring(0.0035, 0.008, 0.0025, 24), [-0.1768, Y, Z0], [0, 0, q]);
  for (const a of [-1, 1]) for (const c of [-1, 1]) fest.klein(chrom, walze(0.0022, 0.0015, 10), [-0.1855, Y + a * 0.018, Z0 + c * 0.018], [0, 0, q]);
  fest.teil(chrom, walze(0.005, 0.01, 16), [-0.263, Y - 0.008, Z0], [0, 0, q]);
  fest.teil(schwarz, walze(0.0042, 0.012, 14), [-0.273, Y - 0.008, Z0], [0, 0, q]);
  fest.teil(eloxal, kasten(0.062, 0.006, 0.034), [QX, Y - 0.028, Z0]);
  for (const dx of [-0.018, 0.018]) saeule(fest, w, QX + dx, Z0, Y0, Y - 0.031, q);
  deko.add(leitung(bs, "mz-netz", [new Vector3(-0.277, Y - 0.008, Z0), new Vector3(-0.296, Y - 0.022, Z0 + 0.002), new Vector3(-0.308, Y0 + 0.004, Z0 + 0.014), new Vector3(-0.355, Y0 + 0.004, Z0 + 0.048), new Vector3(-0.388, Y0 - 0.02, Z0 + 0.062), new Vector3(-0.39, Y0 - 0.12, Z0 + 0.065)], gummi, 0.0028));
  const warnbild = bild("mz-warnung", 128, 128, (g) => {
    g.fillStyle = "#f2c81d"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = g.fillStyle = "#14140f"; g.lineWidth = 9; g.lineJoin = "round";
    g.beginPath(); g.moveTo(64, 18); g.lineTo(112, 104); g.lineTo(16, 104); g.closePath(); g.stroke();
    g.beginPath(); g.arc(64, 74, 8, 0, 7); g.fill();
    g.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; g.beginPath(); g.moveTo(64, 74); g.lineTo(64 + 21 * Math.cos(a), 74 + 21 * Math.sin(a)); g.stroke(); }
  });
  const warnung = new Mesh(bs.geometrie("mz-warnflaeche", () => new PlaneGeometry(0.024, 0.024)), bs.material("mz-warnmat", () => new MeshStandardMaterial({ map: warnbild, roughness: 0.5 })));
  warnung.position.set(QX + 0.008, Y, Z0 + 0.0253);
  deko.add(warnung);
  schild(basis, "Quelle", -0.22, Y + 0.052, Z0 + 0.02);

  // ---- Strahlteiler: verkittete Würfel auf Justiertischen
  const teiler = (x: number, zz: number, s: Sammler, g: Group) => {
    const wuerfel = new Mesh(bs.geometrie("mz-wuerfel", () => rundQuader(0.032, 0.032, 0.032, 0.0012, 1)), glas);
    wuerfel.position.set(x, Y, zz);
    const diag = new Mesh(bs.geometrie("mz-diag", () => new BoxGeometry(0.044, 0.031, 0.0006)), kitt);
    diag.position.set(x, Y, zz);
    diag.rotation.y = Math.PI / 4;
    g.add(diag, wuerfel);
    // Auflage mit vier Eckanschlägen, darunter die Kippplatte mit Justierschrauben
    s.teil(eloxal, kasten(0.042, 0.005, 0.042), [x, Y - 0.0187, zz]);
    for (const a of [-1, 1]) for (const c of [-1, 1]) s.klein(alu, kasten(0.0045, 0.008, 0.0045, 0.001), [x + a * 0.0182, Y - 0.013, zz + c * 0.0182]);
    s.teil(schwarz, kasten(0.038, 0.005, 0.038), [x, Y - 0.0265, zz]);
    for (const [a, c] of [[-1, 1], [1, 1], [1, -1]] as const) {
      s.klein(chrom, walze(0.0018, 0.013, 8), [x + a * 0.015, Y - 0.026, zz + c * 0.015]);
      s.klein(messing, raendel(0.0042, 0.004, 16), [x + a * 0.015, Y - 0.035, zz + c * 0.015]);
    }
    saeule(s, w, x, zz, Y0, Y - 0.029, -0.75 * Math.PI);
  };
  teiler(X0, Z0, fest, basis);
  const teiler2 = gruppe();
  const t2 = sammeln("teiler2");
  teiler(X1, Z1, t2, teiler2);
  t2.fertig(teiler2);
  schild(basis, "Teiler 1", X0 - 0.035, Y + 0.03, Z0 + 0.055, 0.019);
  const t2Schild = schild(basis, "Teiler 2", X1 + 0.05, Y + 0.06, Z1 - 0.01, 0.019);

  // ---- Spiegel in justierbaren Fassungen, unter 45°. Die Spiegelfläche liegt genau im Knick des Strahls
  const fassungT = sammeln("fassung");
  spiegelFassung(fassungT, w, spiegelMat);
  // Die Rückplatte ist in der Fassung ein Kleinteil: ohne sie hinge im Schema nur die dunkle Spiegelrückseite in der Luft
  fassungT.teil(eloxal, kasten(0.0586, 0.0586, 0.0056, 0.0025), [0, 0, -0.016]);
  const fassung = fassungT.fertig(new Group());
  fassung.scale.setScalar(FASSUNG);
  /** `dreh`: Richtung der Spiegelnormale um y */
  const spiegel = (x: number, zz: number, dreh: number) => {
    const g = fassung.clone();
    const n = [Math.sin(dreh), Math.cos(dreh)] as const;
    g.position.set(x - n[0] * 0.004 * FASSUNG, Y, zz - n[1] * 0.004 * FASSUNG);
    g.rotation.y = dreh;
    return { g, fuss: [x - n[0] * 0.016 * FASSUNG, zz - n[1] * 0.016 * FASSUNG] as const };
  };
  // Spiegel von Arm 1 auf einem Stellschlitten: Grundplatte fest, oben der bewegliche Schlitten
  const m1 = spiegel(0, 0, Math.PI / 4);
  const s1 = gruppe();
  s1.position.set(X0, 0, Z1);
  s1.add(m1.g);
  const schlitten = sammeln("schlitten");
  schlitten.teil(eloxal, kasten(0.052, 0.007, 0.05), [0, Y0 + 0.0125, 0]);
  schlitten.teil(chrom, walze(0.0062, Y - 0.029 - (Y0 + 0.016), 18), [m1.fuss[0], (Y - 0.029 + Y0 + 0.016) / 2, m1.fuss[1]]);
  schlitten.teil(schwarz, walze(0.0095, 0.008, 20), [m1.fuss[0], Y0 + 0.02, m1.fuss[1]]);
  for (const a of [-1, 1]) schlitten.klein(chrom, walze(0.003, 0.002, 10), [a * 0.019, Y0 + 0.017, 0.016]);
  schlitten.fertig(s1);
  fest.teil(schwarz, kasten(0.064, 0.009, 0.056), [X0, Y0 + 0.0045, Z1]);
  fest.teil(schwarz, kasten(0.026, 0.009, 0.03), [X0, Y0 + 0.0045, Z1 - 0.04]);
  for (const a of [-1, 1]) {
    fest.klein(chrom, kasten(0.004, 0.003, 0.056, 0.001), [X0 + a * 0.0285, Y0 + 0.01, Z1]);
    fest.klein(chrom, walze(0.0038, 0.0025, 12), [X0 + a * 0.027, Y0 + 0.01, Z1 + 0.022]);
  }
  // Piezo-Element hinter dem Schlitten
  fest.teil(eloxal, kasten(0.02, 0.014, 0.006), [X0, Y0 + 0.0155, Z1 - 0.052]);
  fest.teil(messing, walze(0.0056, 0.016, 18), [X0, Y0 + 0.0155, Z1 - 0.041], [q, 0, 0]);
  fest.teil(chrom, walze(0.0026, 0.012, 12), [X0, Y0 + 0.0125, Z1 - 0.028], [q, 0, 0]);
  deko.add(leitung(bs, "mz-piezo", [new Vector3(X0, Y0 + 0.0155, Z1 - 0.055), new Vector3(X0 - 0.002, Y0 + 0.008, Z1 - 0.07), new Vector3(X0 - 0.025, Y0 + 0.003, Z1 - 0.1), new Vector3(X0 - 0.06, Y0 + 0.003, Z1 - 0.15), new Vector3(X0 - 0.07, Y0 - 0.01, Z1 - 0.21), new Vector3(X0 - 0.07, Y0 - 0.12, Z1 - 0.215)], gummi, 0.0018));
  const m2 = spiegel(X1, Z0, 1.25 * Math.PI);
  scene.add(m2.g);
  saeule(fest, w, m2.fuss[0], m2.fuss[1], Y0, Y - 0.029, -q);
  schild(basis, "Arm 1", X0 - 0.045, Y + 0.02, -0.04);
  schild(basis, "Arm 2", 0.02, Y + 0.02, Z0 + 0.05);

  // ---- Sperrblech: helles gestrahltes Alu mit mattschwarzem Feld auf der bestrahlten Seite, unten in einer Klemmleiste.
  // Der Fuß ist in Strahlrichtung schmal, damit er neben dem Sockel eines Filters Platz hat
  const sperre = gruppe();
  const sp = sammeln("sperre");
  sp.teil(bs.material("mz-sperralu", () => new MeshStandardMaterial({ color: 0x9aa1ab, metalness: 0.45, roughness: 0.6, envMapIntensity: 2, emissive: 0x2a2e34 })), kasten(0.05, 0.05, 0.004, 0.001), [0, Y, 0]);
  sp.teil(eloxal, kasten(0.032, 0.01, 0.012), [0, Y - 0.027, 0]);
  for (const a of [-1, 1]) for (const c of [-1, 1]) sp.klein(chrom, walze(0.0025, 0.0015, 10), [a * 0.01, Y - 0.027, c * 0.0064], [q, 0, 0]);
  sp.teil(eloxal, kasten(0.056, 0.007, 0.012, 0.002), [0.014, Y0 + 0.0035, 0]);
  sp.teil(eloxal, walze(0.0058, 0.012, 18), [0, Y0 + 0.013, 0]);
  sp.teil(chrom, walze(0.0045, Y - 0.031 - (Y0 + 0.019), 16), [0, (Y - 0.031 + Y0 + 0.019) / 2, 0]);
  sp.klein(chrom, walze(0.0046, 0.003, 14), [0.032, Y0 + 0.0085, 0]);
  sp.klein(schwarz, walze(0.0021, 0.0034, 6), [0.032, Y0 + 0.0086, 0]);
  sp.fertig(sperre);
  const sperrFeld = new Mesh(bs.geometrie("mz-sperrfeld", () => rundQuader(0.03, 0.03, 0.0008, 0.0003, 1)), ms.gummi);
  sperrFeld.position.y = Y + 0.003;
  sperre.add(sperrFeld);

  // ---- Polarisationsfilter in Drehfassung mit Gradteilung, der Strich zeigt die Durchlassrichtung
  const halterT = sammeln("filterhalter");
  halterT.teil(schwarz, ring(0.018, 0.0235, 0.008, 36), [0, Y, 0], [q, 0, 0]);
  halterT.teil(alu, ring(0.0172, 0.0197, 0.0096, 36), [0, Y, 0], [q, 0, 0]);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI, lang = i % 6 === 0 ? 0.0036 : 0.0022;
    for (const c of [-1, 1]) halterT.klein(chrom, new BoxGeometry(0.0006, lang, 0.0004), [Math.sin(a) * 0.0215, Y + Math.cos(a) * 0.0215, c * 0.0042], [0, 0, -a]);
  }
  halterT.teil(eloxal, kasten(0.016, 0.01, 0.012), [0, Y - 0.026, 0]);
  halterT.klein(messing, raendel(0.0042, 0.0045, 14), [0.008, Y - 0.026, 0], [0, 0, -q]);
  saeule(halterT, w, 0, 0, Y0, Y - 0.03, 0);
  const halterung = halterT.fertig(new Group());
  const folie = bs.material("mz-folie", () => new MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.5, side: DoubleSide, depthWrite: false }));
  /** `gabel`: Drehung allein des Halters, damit der Klemmfuß frei steht */
  const filterScheibe = (gabel = 0) => {
    const g = gruppe();
    const scheibe = new Mesh(bs.geometrie("mz-scheibe", () => new CylinderGeometry(0.0175, 0.0175, 0.002, bs.seg(28, 16)).rotateX(q)), folie);
    scheibe.position.y = Y;
    const strich = new Mesh(bs.geometrie("mz-strich", () => rundQuader(0.034, 0.0025, 0.003, 0.0006, 1)), bs.material("mz-gelb", () => new MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, emissive: 0x6b5300 })));
    strich.position.y = Y;
    const halter = halterung.clone();
    halter.rotation.y = gabel;
    g.add(halter, scheibe, strich);
    return { g, strich };
  };
  const f1 = filterScheibe(), f2 = filterScheibe(), r1 = filterScheibe(Math.PI), r2 = filterScheibe(Math.PI);
  f1.g.position.set(X0, 0, -0.045);
  f2.g.position.set(0.035, 0, Z0);
  f2.g.rotation.y = q;
  r1.g.position.set(0.158, 0, Z1);
  r1.g.rotation.y = q;
  r2.g.position.set(X1, 0, -0.158);

  // ---- Einzelphotonen-Detektoren: Metallkörper mit Linsentubus, BNC-Buchse hinten
  const linsenGeo = bs.geometrie("mz-linse", () => new SphereGeometry(0.0095, 24, 12).scale(1, 1, 0.28));
  const linsenMat = bs.material("mz-linsenglas", () => new MeshStandardMaterial({ color: 0x5b83b8, metalness: 0.4, roughness: 0.04, envMapIntensity: 3.5, emissive: 0x0f2038 }));
  const linsen = new Group();
  scene.add(linsen);
  /** BNC-Stecker auf der Buchse, die in Richtung (dx, dz) aus dem Gerät zeigt; `p` liegt auf der Gehäusewand */
  const bnc = (p: Vector3, dx: number, dz: number) => {
    const teil = (m: Material, g: BufferGeometry, l: number) => fest.teil(m, g, [p.x + dx * l, p.y, p.z + dz * l], [q, Math.atan2(dx, dz), 0]);
    teil(chrom, walze(0.0062, 0.003, 6), 0.0015);
    teil(chrom, walze(0.0045, 0.008, 16), 0.0065);
    teil(chrom, raendel(0.0056, 0.007, 18).translate(0, -0.0035, 0), 0.01);
    teil(schwarz, new CylinderGeometry(0.0028, 0.0045, 0.012, 14), 0.0195);
    return new Vector3(p.x + dx * 0.025, p.y, p.z + dz * 0.025);
  };
  const detektor = (x: number, zz: number, dreh: number, name: string) => {
    const vx = Math.sin(dreh), vz = Math.cos(dreh);
    const bei = (l: number, quer = 0, y = 0): [number, number, number] => [x + vx * l + vz * quer, Y + y, zz + vz * l - vx * quer];
    fest.teil(lack, kasten(0.045, 0.045, 0.04, 0.004), bei(-0.008), [0, dreh, 0]);
    fest.teil(eloxal, kasten(0.047, 0.047, 0.005, 0.002), bei(0.0115), [0, dreh, 0]);
    fest.teil(eloxal, kasten(0.047, 0.047, 0.005, 0.002), bei(-0.0275), [0, dreh, 0]);
    for (const a of [-1, 1]) for (const c of [-1, 1]) fest.klein(chrom, walze(0.0021, 0.0015, 10), bei(0.0145, a * 0.017, c * 0.017), [q, dreh, 0]);
    // Linsentubus mit Rändelring
    fest.teil(schwarz, ring(0.0095, 0.0125, 0.015, 28).rotateX(q), bei(0.021), [0, dreh, 0]);
    fest.teil(alu, ring(0.0122, 0.0142, 0.005, 28).rotateX(q), bei(0.0185), [0, dreh, 0]);
    fest.teil(alu, ring(0.0092, 0.0128, 0.0018, 28).rotateX(q), bei(0.0286), [0, dreh, 0]);
    const linse = new Mesh(linsenGeo, linsenMat);
    linse.position.set(...bei(0.0255));
    linse.rotation.y = dreh;
    linsen.add(linse);
    // Säule unter dem Körper
    fest.teil(eloxal, kasten(0.02, 0.008, 0.024), bei(-0.008, 0, -0.0255), [0, dreh, 0]);
    const [sx, , sz] = bei(-0.008);
    saeule(fest, w, sx, sz, Y0, Y - 0.029, dreh + q);
    // Leuchtdiode in einer Chromfassung auf dem Deckel
    fest.teil(chrom, ring(0.0048, 0.0072, 0.003, 22), bei(0, 0, 0.0238));
    const led = new Mesh(bs.geometrie("mz-led", () => new SphereGeometry(0.0052, 16, 8, 0, 2 * Math.PI, 0, q).scale(1, 0.75, 1)), bs.material(`mz-led-${name}`, () => new MeshBasicMaterial({ color: 0x14532d })));
    led.position.set(x, Y + 0.0235, zz);
    scene.add(led);
    return { led, buchse: bnc(new Vector3(...bei(-0.03, 0, -0.006)), -vx, -vz) };
  };
  const d1 = detektor(0.215, Z1, -q, "1");
  const d2 = detektor(X1, -0.21, 0, "2");
  const led1 = d1.led, led2 = d2.led;
  schild(basis, "D1", 0.228, Y + 0.056, Z1, 0.034);
  schild(basis, "D2", X1 - 0.04, Y + 0.056, -0.215, 0.034);

  // ---- Zählgerät mit Frontplatte, BNC-Eingänge auf der Rückseite
  const zaehlKasten = gruppe();
  const zg = gehaeuse(bs, { breite: 0.11, hoehe: 0.048, tiefe: 0.07, farbe: 0x565e69, front: 0xc9c6bf, schlitze: false });
  zg.gruppe.position.set(ZX, Y0, ZZ);
  const frontBild = bild("mz-front", 512, 200, (g) => {
    g.fillStyle = "#c9c6bf"; g.fillRect(0, 0, 512, 200);
    g.textAlign = "center"; g.textBaseline = "middle";
    // dunkle Anzeigegläser ohne Ziffern: gezählt wird in der Anzeige der App
    for (const [x, name] of [[24, "D1"], [272, "D2"]] as const) {
      g.fillStyle = "#1b1e22"; g.fillRect(x, 16, 216, 94);
      g.fillStyle = "#0c1a14"; g.fillRect(x + 9, 25, 198, 76);
      g.fillStyle = "rgba(255,255,255,0.09)";
      g.beginPath(); g.moveTo(x + 9, 25); g.lineTo(x + 120, 25); g.lineTo(x + 60, 101); g.lineTo(x + 9, 101); g.closePath(); g.fill();
      g.fillStyle = "#14161a"; g.font = "700 68px system-ui, sans-serif"; g.fillText(name, x + 108, 156);
    }
    // Betriebsleuchte
    g.fillStyle = "#1b1e22"; g.beginPath(); g.arc(256, 156, 16, 0, 7); g.fill();
    g.fillStyle = "#4ade80"; g.beginPath(); g.arc(256, 156, 10, 0, 7); g.fill();
  });
  const front = new Mesh(bs.geometrie("mz-frontflaeche", () => new PlaneGeometry(0.096, 0.0396)), bs.material("mz-frontmat", () => new MeshStandardMaterial({ map: frontBild, roughness: 0.55 })));
  front.position.set(0, 0.0264, zg.vorn + 0.0004);
  zg.gruppe.add(front);
  zaehlKasten.add(zg.gruppe);
  // Deckel: abgesetztes Feld, Eingänge an den BNC-Buchsen beschriftet, Lüftungsschlitze
  const deckelBild = bild("mz-deckel", 520, 320, (g) => {
    g.fillStyle = "#565e69"; g.fillRect(0, 0, 520, 320);
    g.fillStyle = "#3b424c"; g.fillRect(44, 24, 432, 272);
    g.strokeStyle = "#818a96"; g.lineWidth = 4; g.strokeRect(44, 24, 432, 272);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 46px system-ui, sans-serif";
    // Mitten bei x = ∓0,028 m, passend zu den Buchsen hinten
    for (const [x, name] of [[120, "D1"], [400, "D2"]] as const) {
      g.fillStyle = "#e3e7ec"; g.fillText(name, x, 76);
      g.beginPath(); g.moveTo(x - 13, 46); g.lineTo(x + 13, 46); g.lineTo(x, 30); g.closePath(); g.fill();
    }
    g.fillStyle = "#15181d";
    for (let i = 0; i < 9; i++) g.fillRect(108 + i * 36, 150, 16, 118);
  });
  const deckel = new Mesh(bs.geometrie("mz-deckelflaeche", () => new PlaneGeometry(0.104, 0.064).rotateX(-q)), bs.material("mz-deckelmat", () => new MeshStandardMaterial({ map: deckelBild, roughness: 0.6, metalness: 0.15 })));
  deckel.position.set(0, 0.0483, 0);
  zg.gruppe.add(deckel);
  /** Frontfläche, Frontschrauben (drittes Teil des Gehäuses) und Deckel fehlen im Schema */
  const zaehlDetails = [front, deckel, zg.gruppe.children[2]!];
  // Deckelschrauben und Fuge des Deckels
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    fest.klein(chrom, walze(0.0028, 0.0012, 12), [ZX + a * 0.045, Y0 + 0.0485, ZZ + c * 0.026]);
    fest.klein(schwarz, walze(0.0012, 0.0014, 6), [ZX + a * 0.045, Y0 + 0.0486, ZZ + c * 0.026]);
  }
  const hinten = ZZ - 0.035;
  const e1 = bnc(new Vector3(ZX - 0.028, Y0 + 0.022, hinten), 0, -1), e2 = bnc(new Vector3(ZX + 0.028, Y0 + 0.022, hinten), 0, -1);
  const tisch = Y0 + 0.003;
  zaehlKasten.add(
    leitung(bs, "mz-bnc1", [d1.buchse, new Vector3(0.275, Y - 0.028, Z1 + 0.004), new Vector3(0.264, tisch, -0.082), new Vector3(0.232, tisch, -0.047), new Vector3(0.184, tisch, -0.012), new Vector3(0.174, tisch + 0.008, 0.017), e1], gummi, 0.0024),
    leitung(bs, "mz-bnc2", [d2.buchse, new Vector3(X1 + 0.018, Y - 0.035, -0.254), new Vector3(0.155, tisch, -0.247), new Vector3(0.255, tisch, -0.228), new Vector3(0.328, tisch, -0.14), new Vector3(0.33, tisch, -0.05), new Vector3(0.285, tisch, -0.01), new Vector3(0.244, tisch + 0.008, 0.015), e2], gummi, 0.0024),
  );
  fest.fertig(gruppe());
  const schatten = standschatten(bs, 0.13, 0.09, Y0);
  schatten.position.x = ZX;
  schatten.position.z = ZZ;
  deko.add(schatten);
  schild(zaehlKasten, "Zähler", ZX + 0.01, Y0 + 0.085, ZZ - 0.005, 0.019);

  // im Schema glattes Metall ohne Drehrillen an den Fassungen
  const aluGlatt = bs.material("mz-alu-glatt", () => new MeshStandardMaterial({ color: 0xaab2bc, metalness: 0.2, roughness: 0.7 }));
  const aluNetze: Mesh[] = [];
  scene.traverse((o) => { if (o instanceof Mesh && o.material === alu) aluNetze.push(o); });

  let klicks = 0, timer = 0;
  const licht = (led: Mesh, an: boolean) => (led.material as MeshBasicMaterial).color.setHex(an ? 0x4ade80 : 0x14532d);
  const anwenden = () => {
    const schema = modus === "schema";
    lab.setSchema(schema);
    schemaPlatte.visible = schema;
    deko.visible = !schema;
    for (const o of zaehlDetails) o.visible = !schema;
    for (const o of aluNetze) o.material = schema ? aluGlatt : alu;
    for (const k of kleinteile) k.geo.setDrawRange(0, schema ? k.ohne : Infinity);
    for (const h of scheine) h.visible = !schema;
    teiler2.visible = t2Schild.visible = z.bs2 !== 0;
    sperre.visible = z.sperre !== 0;
    sperre.position.set(z.sperre === 1 ? X0 : 0.065, 0, z.sperre === 1 ? -0.02 : Z0);
    sperre.rotation.y = z.sperre === 1 ? 0 : Math.PI / 2;
    // bestrahlte Seite: in Arm 1 von vorn (+z), in Arm 2 von links (örtlich −z)
    sperrFeld.position.z = z.sperre === 2 ? -0.0022 : 0.0022;
    f1.g.visible = f2.g.visible = z.pf;
    r1.g.visible = r2.g.visible = z.rad > 0;
    // Strich: Durchlassrichtung; 0° waagerecht
    f1.strich.rotation.z = ((45 - z.theta / 2) * Math.PI) / 180;
    f2.strich.rotation.z = ((45 + z.theta / 2) * Math.PI) / 180;
    r1.strich.rotation.z = r2.strich.rotation.z = ([0, 0, 45, 90, -45][z.rad]! * Math.PI) / 180;
    arm1b.visible = z.sperre !== 1;
    arm2b.visible = z.sperre !== 2;
    // Arm 1 sichtbar stark übertrieben länger
    const dz = -(z.d / 1600) * 0.006;
    s1.position.z = Z1 + dz;
    const farbe = z.q === 2 ? 0xb91c5c : 0xff3b30;
    strahlMat.color.setHex(farbe);
    strahlMat.opacity = z.zu ? 0 : modus === "schema" ? 1 : z.q === 0 ? 0.85 : 0.5;
    scheinMat.color.setHex(farbe);
    scheinMat.opacity = z.zu ? 0 : z.q === 0 ? 0.16 : 0.1;
    const jetzt = z.q !== 0 && z.modus === 1 ? z.n : 0;
    if (jetzt === klicks + 1) {
      // ein einzelnes Photon: genau eine Diode blinkt (oder keine, wenn es geschluckt wurde)
      window.clearTimeout(timer);
      const vorher = einzelDiode({ ...z, n: jetzt - 1 }), nachher = einzelDiode(z);
      licht(led1, nachher[0] > vorher[0]);
      licht(led2, nachher[1] > vorher[1]);
      timer = window.setTimeout(() => { licht(led1, false); licht(led2, false); }, 500);
    } else if (jetzt !== klicks) { licht(led1, false); licht(led2, false); }
    klicks = jetzt;
    if (schema) B.hintergrund(SCHEMA_GRUND);
  };
  const einzelDiode = (s: MzZustand): [number, number] => {
    const k = einzelKlicks(s);
    return [k.mit.d1 + k.ohne.d1, k.mit.d2 + k.ohne.d2];
  };

  anwenden();
  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); anwenden(); },
    setModus(m) { modus = m; anwenden(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() {
      window.clearTimeout(timer);
      for (const s of schilder) { s.material.map?.dispose(); s.material.dispose(); }
      B.dispose();
    },
  };
};
