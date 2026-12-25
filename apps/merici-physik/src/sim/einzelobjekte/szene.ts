// 3D-Szene des Doppelspalts mit einzelnen Quantenobjekten (three.js): optische Bank und Säulenhalter auf einer Lochrasterplatte, Geräte aus teile.ts. Aufbau „Spalt und Kamera“: Quelle (Laser mit Graufilter,
// Elektronenkanone, Neutronenführung oder Ofen mit Geschwindigkeitsfilter), Spaltblende, evakuiertes Rohr bei Teilchen, Einzelteilchen-Kamera mit Monitor und
// Zählgerät. Aufbau „Strahlteiler und Zähler“: Lichtquelle, Strahlteilerwürfel, Detektoren A und B (bei Photonenpaaren dazu Auslösedetektor T), Koinzidenzzähler.
// Das Kamerabild auf dem Monitor zeigt genau die Treffer der Anzeige (sichtbar.liste). Längen nicht maßstäblich. Koordinaten: Bank entlang +x.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry,
  SRGBColorSpace, TorusGeometry, Vector3, type BufferGeometry, type Material, type Object3D, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, rundQuader } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { anzeigeRahmen, gehaeuse, raendel } from "../ui/laborteile";
import { isolierfarbe, materialSatz } from "../ui/material";
import { kasten as quader, ring, saeule, sammler, walze, type Kleinteil, type Sammler } from "../ui/optikteile";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, anzeigeFarbe, normalisiere, sichtbar, verteilung, zaehlAnteil, zaehlung, type EinzelZustand } from "./physik";
import {
  bank, blendenRahmen, filterFassung, flansch, kameraTeile, kammerGlas, kammerTeile, kanonenTeile, klemmring, laserKopf, neutronenTeile, ofenTeile, pumpeTeile, reiterAuf,
  ringX, rolle, sattel, schlauch, schlitzScheibe, tuelle, type Stoffe,
} from "./teile";

const Y = 0.12;
const BG = { real: 0x0a0e16, schema: 0xf1f4f8 };

const POSEN_SPALT: Record<string, Pose> = {
  aufbau: { az: -24, el: 22, dist: 1.5, ziel: [0.02, 0.09, 0], schmal: 1.25, schmalQuer: 1.05 },
  nah: { az: -52, el: 16, dist: 0.55, ziel: [-0.12, 0.12, 0], schmal: 1.1 },
  oben: { az: 0, el: 82, dist: 1.5, ziel: [0.02, 0.05, 0], schmal: 1.5, schmalQuer: 1.2 },
};
const POSEN_TEILER: Record<string, Pose> = {
  aufbau: { az: -20, el: 36, dist: 1.3, ziel: [0.04, 0.07, -0.03], schmal: 1.3, schmalQuer: 1.05 },
  nah: { az: -30, el: 40, dist: 0.65, ziel: [0.0, 0.1, -0.02], schmal: 1.2 },
  oben: { az: 0, el: 84, dist: 1.3, ziel: [0.04, 0.05, -0.04], schmal: 1.5, schmalQuer: 1.2 },
};

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: EinzelZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  let ansicht = opts.ansicht;
  const posen = () => (z.versuch === 1 ? POSEN_TEILER : POSEN_SPALT);
  const B = baueBuehne(host, { label: opts.label, poses: { ...posen() }, start: opts.ansicht, zoom: [0.25, 3], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  // Dunkles Optiklabor: die Lochrasterplatte ist der Tisch, ihre Oberseite liegt bei y = 0
  const lab = labor(B, { licht: "dunkel", helligkeit: 2.2, tisch: { art: "optik", breite: 1.34, tiefe: 0.575, dicke: 0.04, y: 0 }, radius: 0.55, mitte: [-0.03, 0.05, 0] });
  const w: Stoffe = {
    // hell eloxiert, damit sich die Halter von der dunklen Lochplatte abheben
    eloxal: bs.material("eo:eloxal-hell", () => new MeshStandardMaterial({ color: 0x626b77, metalness: 0.6, roughness: 0.42, envMapIntensity: 2, emissive: 0x0e1115 })),
    dunkel: bs.material("eo:eloxal", () => new MeshStandardMaterial({ color: 0x1a1c21, metalness: 0.7, roughness: 0.42, envMapIntensity: 1.6 })),
    lack: ms.blech(0x33466a), alu: ms.alu, chrom: ms.chrom, messing: ms.messing, kupfer: ms.kupferBlank, schwarz: ms.kunststoffSchwarz,
    gummi: ms.isolierung(isolierfarbe("schwarz")),
  };
  const saeulenStoffe = { schwarz: w.eloxal, chrom: ms.chrom, alu: ms.alu, messing: ms.messing };
  const rot = bs.material("eo:rot", () => new MeshBasicMaterial({ color: 0xff4030 }));
  /** Netze mit Kleinteilen (Schrauben, Kabel), die im Schema fehlen, und Einzelteile nur für die Realansicht */
  const kleinteile: Kleinteil[] = [];
  const nurReal: Object3D[] = [];
  /** baut Feststehendes je Werkstoff zusammengefasst in die Gruppe */
  const fest = (name: string, ziel: Group, bauen: (S: Sammler) => void) => {
    const S = sammler(bs, `eo:${name}`, kleinteile);
    bauen(S);
    S.fertig(ziel);
  };
  const netz = (parent: Object3D, name: string, geo: () => BufferGeometry, mat: Material, x = 0, y = 0, zz = 0) => {
    const m = new Mesh(bs.geometrie(`eo:${name}`, geo), mat);
    m.position.set(x, y, zz);
    parent.add(m);
    return m;
  };
  const bild2 = (name: string, breite: number, hoch: number, malen: (g: CanvasRenderingContext2D) => void) => bs.textur(`eo:${name}`, () => {
    const c = document.createElement("canvas");
    c.width = breite; c.height = hoch;
    malen(c.getContext("2d")!);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    return t;
  });
  /** gelbes Warnzeichen: Laserstrahl oder Strahlung */
  const warnMat = (art: "laser" | "strahlung") => bs.material(`eo:warn:${art}`, () => new MeshStandardMaterial({ roughness: 0.5, map: bild2(`warn-${art}`, 128, 128, (g) => {
    g.fillStyle = "#f2c81d"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = g.fillStyle = "#14140f"; g.lineWidth = 9; g.lineJoin = "round";
    g.beginPath(); g.moveTo(64, 14); g.lineTo(116, 108); g.lineTo(12, 108); g.closePath(); g.stroke();
    if (art === "laser") {
      g.beginPath(); g.arc(64, 77, 8, 0, 7); g.fill();
      g.lineWidth = 3;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; g.beginPath(); g.moveTo(64, 77); g.lineTo(64 + 21 * Math.cos(a), 77 + 21 * Math.sin(a)); g.stroke(); }
    } else {
      g.beginPath(); g.arc(64, 76, 5, 0, 7); g.fill();
      for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i / 3) * 2 * Math.PI; g.beginPath(); g.arc(64, 76, 25, a - 0.5, a + 0.5); g.arc(64, 76, 9, a + 0.5, a - 0.5, true); g.closePath(); g.fill(); }
    }
  }) }));
  const warnung = (parent: Group, art: "laser" | "strahlung", gr: number, x: number, y: number, zz: number) => {
    const m = netz(parent, `warnflaeche:${gr}`, () => new PlaneGeometry(gr, gr), warnMat(art), x, y, zz);
    nurReal.push(m);
  };

  const spalt = new Group(), teiler = new Group();
  scene.add(spalt, teiler);
  const schilder: Sprite[] = [];
  const schild = (parent: Group, text: string, x: number, y: number, zz = 0) => {
    const s = beschriftung([{ text }], 0.03);
    s.position.set(x, y, zz);
    parent.add(s);
    schilder.push(s);
    return s;
  };

  // ---------------------------------------------------------------- Aufbau 1: Spalt und Kamera
  fest("bank", spalt, (S) => bank(S, w, -0.53, 0.51));
  // Quellen (je eine Gruppe, nur die gewählte sichtbar)
  const laser = new Group(), kanone = new Group(), neutron = new Group(), ofen = new Group();
  spalt.add(laser, kanone, neutron, ofen);
  fest("laser", laser, (S) => {
    laserKopf(S, w, -0.515, -0.324, Y);
    for (const x of [-0.46, -0.38]) { klemmring(S, w, x, Y, 0.024); reiterAuf(S, w, x, Y - 0.03); }
  });
  const laserFenster = new MeshBasicMaterial({ color: 0x4dff66 });
  netz(laser, "laserfenster", () => rolle(0.008, 0.002), laserFenster, -0.323, Y);
  warnung(laser, "laser", 0.022, -0.42, Y, 0.0246);
  schild(laser, "Laser", -0.43, Y + 0.07);
  // Elektronenkanone mit Heizdraht und Anode, sie steht in der Vakuumkammer
  fest("kanone", kanone, (S) => {
    kanonenTeile(S, w, Y);
    klemmring(S, w, -0.47, Y, 0.019);
    reiterAuf(S, w, -0.47, Y - 0.026);
    // Anode in einer Klemme auf dem zweiten Reiter
    klemmring(S, w, -0.36, Y, 0.022);
    reiterAuf(S, w, -0.36, Y - 0.029, 0, 0.03);
  });
  const heiz = netz(kanone, "heizdraht", () => new TorusGeometry(0.0042, 0.0011, 6, 20).rotateY(Math.PI / 2), new MeshBasicMaterial({ color: 0xffa040 }), -0.441, Y);
  heiz.renderOrder = 3;
  schild(kanone, "Elektronenquelle", -0.42, Y + 0.135);
  // Neutronen: Abschirmsteine mit Führung
  const stein = bs.material("eo:abschirmung", () => new MeshStandardMaterial({ color: 0x6b6f76, roughness: 0.9, metalness: 0.1 }));
  const stein2 = bs.material("eo:abschirmung2", () => new MeshStandardMaterial({ color: 0x5c6068, roughness: 0.85, metalness: 0.2 }));
  fest("neutron", neutron, (S) => neutronenTeile(S, w, stein, stein2, Y));
  warnung(neutron, "strahlung", 0.038, -0.463, Y - 0.001, 0.0705);
  schild(neutron, "Neutronenquelle", -0.44, Y + 0.14);
  // Ofen und Geschwindigkeitsfilter: zwei geschlitzte Scheiben auf gemeinsamer Achse, ihre Drehzahl wählt v
  fest("ofen", ofen, (S) => {
    ofenTeile(S, w, Y);
    reiterAuf(S, w, -0.45, Y - 0.04);
    // Achse in zwei Lagerböcken, hinten der Antriebsmotor
    S.teil(w.chrom, rolle(0.0042, 0.1, 14), [-0.335, Y - 0.035, 0]);
    for (const x of [-0.385, -0.296]) {
      S.teil(w.eloxal, quader(0.008, 0.062, 0.02), [x, 0.047, 0]);
      S.teil(w.eloxal, ringX(0.0042, 0.012, 0.009), [x, Y - 0.035, 0]);
      S.teil(w.eloxal, quader(0.018, 0.006, 0.05), [x, 0.019, 0]);
    }
    S.teil(w.dunkel, rolle(0.018, 0.038), [-0.272, Y - 0.035, 0]);
    S.teil(w.alu, rolle(0.0188, 0.005), [-0.252, Y - 0.035, 0]);
    S.teil(w.eloxal, quader(0.026, 0.052, 0.026), [-0.272, 0.042, 0]);
  });
  netz(ofen, "glut", () => rolle(0.007, 0.002), new MeshBasicMaterial({ color: 0xff7a30 }), -0.397, Y).renderOrder = 3;
  const scheiben = [-0.37, -0.32].map((x, i) => {
    const g = new Group();
    g.position.set(x, Y - 0.035, 0);
    ofen.add(g);
    netz(g, "schlitzscheibe", () => schlitzScheibe(), ms.alu);
    fest(`nabe${i}`, g, (S) => {
      S.teil(w.dunkel, ringX(0.004, 0.012, 0.009), [0, 0, 0]);
      for (let k = 0; k < 4; k++) S.klein(w.chrom, rolle(0.0017, 0.011, 6), [0, 0.0085 * Math.sin(k * 1.571 + 0.785), 0.0085 * Math.cos(k * 1.571 + 0.785)]);
    });
    return g;
  });
  schild(ofen, "Ofen mit Geschwindigkeitsfilter", -0.265, Y + 0.11);

  // Graufilter (nur Laser): Rahmen mit dunkler Scheibe
  const filter = new Group();
  spalt.add(filter);
  fest("filter", filter, (S) => { filterFassung(S, w, -0.27, Y, 0.029); reiterAuf(S, w, -0.27, Y - 0.043, 0, 0.032); });
  const filterMat = new MeshBasicMaterial({ color: 0x20242c, transparent: true, opacity: 0.8, side: DoubleSide, depthWrite: false });
  netz(filter, "filterglas", () => rolle(0.029, 0.001, 40), filterMat, -0.27, Y);
  const schildFilter = schild(filter, "Graufilter", -0.27, Y + 0.065);

  // Spaltblende mit zwei hellen Schlitzen (vergrößert) und Welcher-Weg-Detektor
  netz(spalt, "blende", () => rundQuader(0.008, 0.1, 0.085, 0.001, 1), w.dunkel, -0.12, Y);
  const schlitzMat = new MeshBasicMaterial({ color: 0xbfe6ff });
  const schlitze = [-0.009, 0.009].map((dz) => netz(spalt, "schlitz", () => new BoxGeometry(0.001, 0.055, 0.004), schlitzMat, -0.1245, Y, dz));
  fest("blende", spalt, (S) => { blendenRahmen(S, w, -0.12, Y); reiterAuf(S, w, -0.12, Y - 0.066, 0, 0.034); });
  const schildSpalt = schild(spalt, "Doppelspalt", -0.12, Y + 0.085);
  const det = new Group();
  spalt.add(det);
  fest("wegdetektor", det, (S) => {
    S.teil(w.lack, quader(0.028, 0.03, 0.03, 0.004), [-0.085, Y + 0.012, 0.064]);
    // Stutzen endet an der Rohrwand in einer Durchführung mit Kragen
    S.teil(w.schwarz, walze(0.0055, 0.01, 16), [-0.093, Y + 0.012, 0.047], [Math.PI / 2, 0, 0]);
    S.teil(w.alu, ring(0.0052, 0.0095, 0.005, 18), [-0.093, Y + 0.012, 0.043], [Math.PI / 2, 0, 0]);
    S.teil(w.chrom, ring(0.0042, 0.0068, 0.004, 18), [-0.088, Y + 0.029, 0.064]);
    // Säule auf einer Fußplatte neben der Bank
    S.teil(w.chrom, walze(0.0045, Y - 0.011, 14), [-0.085, (Y - 0.011) / 2 + 0.008, 0.064]);
    S.teil(w.eloxal, quader(0.032, 0.008, 0.038), [-0.085, 0.004, 0.064]);
    S.klein(w.messing, raendel(0.0045, 0.005, 14).rotateZ(Math.PI / 2), [-0.094, Y - 0.014, 0.064]);
    // Kabel zur Buchse an der Seite des Zählgeräts
    S.klein(w.gummi, schlauch([[-0.072, Y + 0.008, 0.066], [-0.058, Y - 0.012, 0.072], [-0.056, 0.03, 0.082], [-0.042, 0.004, 0.102], [0.01, 0.004, 0.135], [0.05, 0.006, 0.15], [0.066, 0.026, 0.15], [0.078, 0.03, 0.15]], 0.0022));
    S.klein(w.chrom, rolle(0.005, 0.008, 14), [0.082, 0.03, 0.15]);
  });
  netz(det, "led", () => new SphereGeometry(0.005, 14, 10), rot, -0.088, Y + 0.033, 0.064);
  schild(det, "Weg-Detektor", -0.035, 0.052, 0.12);

  // Rohr zur Kamera: lichtdicht bei Photonen, evakuiertes Glasrohr bei Teilchen
  const rohrMat = new MeshStandardMaterial({ color: 0x9fc0e0, transparent: true, opacity: 0.2, depthWrite: false, roughness: 0.05, envMapIntensity: 3, side: DoubleSide });
  netz(spalt, "rohr", () => new CylinderGeometry(0.043, 0.043, 0.37, 36, 1, true).rotateZ(Math.PI / 2), rohrMat, 0.085, Y);
  fest("rohr", spalt, (S) => {
    for (const x of [-0.1, 0.264]) flansch(S, w, x, Y, 0.043);
    // Schelle über dem Sattel
    S.teil(w.eloxal, ringX(0.043, 0.0475, 0.011, 44), [0.09, Y, 0]);
    S.klein(w.chrom, raendel(0.0042, 0.006, 12), [0.09, Y + 0.0505, 0]);
    sattel(S, w, 0.09, Y - 0.043);
    reiterAuf(S, w, 0.09, Y - 0.052);
  });
  // Pumpstutzen mit Wellschlauch und Vorpumpe: nur bei Teilchen
  const pumpe = new Group();
  spalt.add(pumpe);
  fest("pumpe", pumpe, (S) => pumpeTeile(S, w, 0.2, Y));
  const schildRohr = schild(spalt, "Vakuumrohr", 0.09, Y + 0.075);

  // Bei Teilchen steckt auch der Weg von der Quelle bis zum Spalt im Vakuum: eine Glaskammer auf einer Bodenplatte, sie schließt an das Rohr an.
  // Bei den Neutronen beginnt sie hinter der Abschirmung, das Führungsrohr geht durch die Stirnplatte.
  const kammer = (name: string, x0: number, lochLinks: number) => {
    const g = new Group();
    spalt.add(g);
    const x1 = -0.104;
    netz(g, `kammer:${name}`, () => kammerGlas(x1 - x0), rohrMat, (x0 + x1) / 2, Y);
    fest(`kammer-${name}`, g, (S) => kammerTeile(S, w, Y, x0, x1, lochLinks));
    return g;
  };
  const kammerLang = kammer("lang", -0.512, 0), kammerKurz = kammer("kurz", -0.365, 0.0185);

  // Kamera: gekühltes Gehäuse mit Rippen und Kabeln zu Monitor und Zählgerät
  fest("kamera", spalt, (S) => {
    kameraTeile(S, w, 0.335, Y);
    reiterAuf(S, w, 0.335, Y - 0.056);
    S.klein(w.gummi, schlauch([[0.41, Y - 0.033, -0.026], [0.445, Y - 0.05, -0.04], [0.465, 0.02, -0.07], [0.545, 0.004, -0.085], [0.578, 0.004, -0.14], [0.572, 0.07, -0.17], [0.55, 0.245, -0.127]], 0.0026));
    S.klein(w.gummi, schlauch([[0.41, Y - 0.033, 0.026], [0.435, Y - 0.055, 0.035], [0.43, 0.012, 0.06], [0.41, 0.004, 0.1], [0.34, 0.004, 0.14], [0.29, 0.015, 0.15], [0.262, 0.036, 0.15]], 0.0026));
    S.klein(w.chrom, rolle(0.005, 0.008, 14), [0.259, 0.036, 0.15]);
  });
  schild(spalt, "Einzelteilchen-Kamera", 0.27, Y + 0.105);

  // Monitor hinter der Bank mit dem Kamerabild, Zählgerät davor
  const canvasTex = (w2: number, h: number) => {
    const c = document.createElement("canvas"); c.width = w2; c.height = h;
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    return { c, t, g: c.getContext("2d")! };
  };
  const bild = canvasTex(512, 320);
  const monitor = new Group();
  monitor.position.set(0.48, 0, -0.13);
  monitor.rotation.y = -0.3;
  spalt.add(monitor);
  // Schirm hoch über der Kamera: Kamera und Schild lassen das Trefferbild frei, von oben bleibt er im Bild
  const schirmY = 0.29;
  fest("monitor", monitor, (S) => {
    S.teil(w.schwarz, quader(0.272, 0.182, 0.015, 0.005), [0, schirmY, 0]);
    // helle Alukante um das Gehäuse
    for (const k of [-1, 1]) {
      S.teil(w.alu, quader(0.278, 0.004, 0.012, 0.0012), [0, schirmY + k * 0.0925, 0.001]);
      S.teil(w.alu, quader(0.004, 0.183, 0.012, 0.0012), [k * 0.137, schirmY, 0.001]);
    }
    S.teil(w.dunkel, quader(0.18, 0.11, 0.012, 0.005), [0, schirmY - 0.01, -0.011]);
    S.teil(w.alu, quader(0.026, 0.2, 0.01, 0.003), [0, 0.11, -0.018]);
    S.teil(w.dunkel, rolle(0.008, 0.04, 16), [0, schirmY - 0.065, -0.02]);
    S.teil(w.alu, quader(0.11, 0.009, 0.072, 0.004), [0, 0.0045, -0.006]);
    S.klein(w.chrom, walze(0.0022, 0.002, 10), [0.11, schirmY - 0.0855, 0.008], [Math.PI / 2, 0, 0]);
  });
  netz(monitor, "monitorbild", () => new PlaneGeometry(0.25, 0.156), new MeshBasicMaterial({ map: bild.t }), 0, schirmY, 0.0095);
  const rahmen = anzeigeRahmen(bs, 0.251, 0.157, 0.003);
  rahmen.position.set(0, schirmY, 0.0075);
  monitor.add(rahmen);
  const anzeige = canvasTex(384, 128);
  const zg1 = gehaeuse(bs, { breite: 0.17, hoehe: 0.075, tiefe: 0.08, farbe: 0x4a5464, front: 0x8d949e });
  zg1.gruppe.position.set(0.17, 0, 0.15);
  spalt.add(zg1.gruppe);
  const rahmen1 = anzeigeRahmen(bs, 0.141, 0.048, 0.0025);
  rahmen1.position.set(0.17, 0.042, 0.15 + zg1.vorn);
  spalt.add(rahmen1);
  netz(spalt, "ziffern", () => new PlaneGeometry(0.14, 0.047), new MeshBasicMaterial({ map: anzeige.t }), 0.17, 0.042, 0.15 + zg1.vorn + 0.0006);
  const s1 = standschatten(bs, 0.17, 0.08, 0);
  s1.position.set(0.17, s1.position.y, 0.15);
  spalt.add(s1);
  nurReal.push(s1);

  // Strahl und einzelne Objekte im Flug (stark verlangsamt)
  const strahl = new Roehre(2, 0x4dff66, 0.35);
  spalt.add(strahl.mesh);
  const flugMat = new MeshBasicMaterial({ color: 0xffffff });
  const flug = Array.from({ length: 3 }, () => { const m = new Mesh(bs.geometrie("eo:flug", () => new SphereGeometry(0.006, 12, 10)), flugMat); m.visible = false; scene.add(m); return m; });

  // ---------------------------------------------------------------- Aufbau 2: Strahlteiler
  const laser2 = new Group(), paar = new Group();
  teiler.add(laser2, paar);
  fest("laser2", laser2, (S) => {
    laserKopf(S, w, -0.47, -0.29, Y);
    for (const x of [-0.435, -0.34]) { klemmring(S, w, x, Y, 0.024); saeule(S, saeulenStoffe, x, 0, 0, Y - 0.031, Math.PI / 2); }
    filterFassung(S, w, -0.25, Y, 0.028);
    saeule(S, saeulenStoffe, -0.25, 0, 0, Y - 0.042, -Math.PI / 2);
  });
  netz(laser2, "graufilter2", () => rolle(0.028, 0.008, 40), bs.material("eo:grauglas", () => new MeshBasicMaterial({ color: 0x20242c, transparent: true, opacity: 0.85, depthWrite: false })), -0.25, Y);
  warnung(laser2, "laser", 0.022, -0.39, Y, 0.0246);
  schild(laser2, "Laser mit Graufilter", -0.34, Y + 0.08);
  fest("paar", paar, (S) => {
    S.teil(w.lack, quader(0.12, 0.09, 0.1, 0.008), [-0.38, Y, 0]);
    for (const k of [-1, 1]) S.teil(w.eloxal, quader(0.009, 0.093, 0.103, 0.003), [-0.38 + k * 0.061, Y, 0]);
    S.teil(w.eloxal, quader(0.09, 0.004, 0.07, 0.0015), [-0.38, Y + 0.046, 0]);
    for (const a of [-1, 1]) for (const c of [-1, 1]) S.klein(w.chrom, walze(0.0028, 0.0015, 10), [-0.38 + a * 0.038, Y + 0.0485, c * 0.028]);
    S.teil(w.schwarz, ringX(0.008, 0.015, 0.012), [-0.311, Y, 0]);
    S.klein(w.messing, ringX(0.0065, 0.011, 0.003), [-0.304, Y, 0]);
    tuelle(S, w, -0.4455, Y - 0.02, 0, -1);
    S.klein(w.gummi, schlauch([[-0.458, Y - 0.02, 0], [-0.49, 0.05, -0.01], [-0.51, 0.004, -0.06], [-0.52, 0.004, -0.24], [-0.52, -0.02, -0.29], [-0.52, -0.09, -0.295]], 0.0028));
    for (const x of [-0.42, -0.34]) saeule(S, saeulenStoffe, x, 0, 0, Y - 0.045, Math.PI / 2);
    // Lüftungsschlitze und Fassung der Kontrollleuchte vorn
    for (let i = 0; i < 5; i++) S.klein(w.schwarz, quader(0.004, 0.038, 0.002, 0.0008), [-0.424 + i * 0.01, Y - 0.006, 0.0506]);
    S.klein(w.chrom, walze(0.0065, 0.003, 16), [-0.348, Y + 0.024, 0.0508], [Math.PI / 2, 0, 0]);
    // Halter des Kristalls
    S.teil(w.eloxal, quader(0.03, 0.006, 0.036), [-0.29, Y - 0.018, 0]);
    for (const k of [-1, 1]) S.klein(w.messing, quader(0.02, 0.012, 0.003, 0.0006), [-0.29, Y - 0.01, k * 0.0165]);
    // Fassung: Wangen und Bügel mit Klemmschraube
    for (const k of [-1, 1]) S.teil(w.messing, quader(0.008, 0.038, 0.003, 0.0008), [-0.29, Y + 0.001, k * 0.0175]);
    S.teil(w.messing, quader(0.008, 0.004, 0.038, 0.0008), [-0.29, Y + 0.019, 0]);
    S.klein(w.chrom, raendel(0.0042, 0.006, 12), [-0.29, Y + 0.024, 0]);
    saeule(S, saeulenStoffe, -0.29, 0, 0, Y - 0.021, -Math.PI / 2);
  });
  netz(paar, "kristall", () => rundQuader(0.025, 0.03, 0.03, 0.001, 1), bs.material("eo:kristall", () => new MeshStandardMaterial({ color: 0xc9a6ff, transparent: true, opacity: 0.6, depthWrite: false, roughness: 0.05, envMapIntensity: 3, emissive: 0x2a1848 })), -0.29, Y);
  netz(paar, "kontrollleuchte", () => new SphereGeometry(0.0042, 12, 8), new MeshBasicMaterial({ color: 0x4dff66 }), -0.348, Y + 0.024, 0.0522);
  warnung(paar, "laser", 0.028, -0.353, Y - 0.013, 0.0512);
  schild(paar, "Photonenpaare", -0.38, Y + 0.085);
  // Einzelphotonen-Detektoren: Metallkörper mit Linsentubus zum Strahl, Kabel zum Zähler; `dreh` zeigt zum Strahl
  const linsenMat = bs.material("eo:linse", () => new MeshStandardMaterial({ color: 0x5b83b8, metalness: 0.4, roughness: 0.04, envMapIntensity: 3.5, emissive: 0x0f2038 }));
  const detektorKiste = (parent: Group, kurz: string, x: number, zz: number, dreh: number, name: string, weg: readonly (readonly [number, number, number])[]) => {
    const vx = Math.sin(dreh), vz = Math.cos(dreh);
    const bei = (l: number, quer = 0, y = 0): [number, number, number] => [x + vx * l + vz * quer, Y + y, zz + vz * l - vx * quer];
    fest(`det${kurz}`, parent, (S) => {
      S.teil(w.lack, quader(0.066, 0.062, 0.048, 0.006), bei(-0.011), [0, dreh, 0]);
      S.teil(w.eloxal, quader(0.069, 0.065, 0.006, 0.0025), bei(0.0155), [0, dreh, 0]);
      S.teil(w.eloxal, quader(0.069, 0.065, 0.006, 0.0025), bei(-0.0355), [0, dreh, 0]);
      for (const a of [-1, 1]) for (const c of [-1, 1]) S.klein(w.chrom, walze(0.0025, 0.0015, 10), bei(0.019, a * 0.025, c * 0.023), [Math.PI / 2, dreh, 0]);
      S.teil(w.schwarz, ring(0.0105, 0.0145, 0.015, 28).rotateX(Math.PI / 2), bei(0.025), [0, dreh, 0]);
      S.teil(w.alu, ring(0.0142, 0.0165, 0.005, 28).rotateX(Math.PI / 2), bei(0.022), [0, dreh, 0]);
      S.teil(w.alu, ring(0.0102, 0.0148, 0.002, 28).rotateX(Math.PI / 2), bei(0.0335), [0, dreh, 0]);
      S.teil(w.eloxal, quader(0.028, 0.008, 0.03), bei(-0.011, 0, -0.035), [0, dreh, 0]);
      const [sx, , sz] = bei(-0.011);
      saeule(S, saeulenStoffe, sx, sz, 0, Y - 0.039, dreh + Math.PI / 2);
      S.klein(w.chrom, walze(0.0055, 0.01, 14), bei(-0.043, 0, -0.008), [Math.PI / 2, dreh, 0]);
      S.klein(w.schwarz, walze(0.004, 0.012, 12), bei(-0.052, 0, -0.008), [Math.PI / 2, dreh, 0]);
      S.klein(w.gummi, schlauch([bei(-0.056, 0, -0.008), ...weg], 0.0026, 64));
    });
    netz(parent, "linsenglas", () => new SphereGeometry(0.0108, 24, 12).scale(1, 1, 0.28), linsenMat, ...bei(0.0295)).rotation.y = dreh;
    schild(parent, name, x, Y + 0.075, zz);
  };
  fest("teiler", teiler, (S) => {
    // Auflage mit vier Eckanschlägen, darunter die Kippplatte mit Justierschrauben
    S.teil(w.eloxal, quader(0.064, 0.006, 0.064), [0, Y - 0.028, 0]);
    for (const a of [-1, 1]) for (const c of [-1, 1]) S.klein(w.alu, quader(0.006, 0.012, 0.006, 0.001), [a * 0.0285, Y - 0.02, c * 0.0285]);
    S.teil(w.dunkel, quader(0.056, 0.006, 0.056), [0, Y - 0.04, 0]);
    for (const [a, c] of [[-1, 1], [1, 1], [1, -1]] as const) {
      S.klein(w.chrom, walze(0.0022, 0.018, 8), [a * 0.022, Y - 0.04, c * 0.022]);
      S.klein(w.messing, raendel(0.0055, 0.0055, 16), [a * 0.022, Y - 0.052, c * 0.022]);
    }
    saeule(S, saeulenStoffe, 0, 0, 0, Y - 0.043, Math.PI * 0.75);
  });
  netz(teiler, "wuerfel", () => rundQuader(0.05, 0.05, 0.05, 0.002, 2), ms.glas, 0, Y);
  netz(teiler, "diagonale", () => new PlaneGeometry(0.068, 0.048).rotateY(Math.PI / 4), new MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.45, side: DoubleSide, depthWrite: false }), 0, Y);
  schild(teiler, "Strahlteiler", 0, Y + 0.08, 0.02);
  detektorKiste(teiler, "a", 0.27, 0, -Math.PI / 2, "Detektor A", [[0.345, Y - 0.025, 0.005], [0.36, 0.02, 0.03], [0.36, 0.004, 0.08], [0.33, 0.004, 0.102], [0.31, 0.04, 0.108], [0.31, 0.04, 0.116]]);
  detektorKiste(teiler, "b", 0, -0.19, 0, "Detektor B", [[0.01, Y - 0.04, -0.265], [0.05, 0.004, -0.255], [0.15, 0.004, -0.2], [0.21, 0.004, -0.04], [0.2, 0.004, 0.06], [0.22, 0.03, 0.1], [0.23, 0.04, 0.116]]);
  detektorKiste(paar, "t", -0.2, 0.14, Math.PI, "Auslöser T", [[-0.19, Y - 0.04, 0.214], [-0.14, 0.004, 0.235], [-0.02, 0.004, 0.245], [0.09, 0.004, 0.2], [0.13, 0.015, 0.16], [0.17, 0.035, 0.15]]);
  const zaehler = canvasTex(512, 256);
  const zg2 = gehaeuse(bs, { breite: 0.22, hoehe: 0.12, tiefe: 0.07, farbe: 0x4a5464, front: 0x8d949e });
  zg2.gruppe.position.set(0.28, 0, 0.15);
  teiler.add(zg2.gruppe);
  const rahmen2 = anzeigeRahmen(bs, 0.191, 0.096, 0.0025);
  rahmen2.position.set(0.28, 0.065, 0.15 + zg2.vorn);
  teiler.add(rahmen2);
  netz(teiler, "zaehlerbild", () => new PlaneGeometry(0.19, 0.095), new MeshBasicMaterial({ map: zaehler.t }), 0.28, 0.065, 0.15 + zg2.vorn + 0.0006);
  fest("zaehlerbuchsen", teiler, (S) => {
    for (const x of [0.23, 0.31]) S.klein(w.chrom, walze(0.0055, 0.008, 14), [x, 0.04, 0.112], [Math.PI / 2, 0, 0]);
  });
  fest("zaehlerbuchseT", paar, (S) => S.klein(w.chrom, rolle(0.0055, 0.008, 14), [0.167, 0.035, 0.15]));
  const s2 = standschatten(bs, 0.22, 0.07, 0);
  s2.position.set(0.28, s2.position.y, 0.15);
  teiler.add(s2);
  nurReal.push(s2);
  schild(teiler, "Koinzidenzzähler", 0.28, 0.17, 0.15);
  const strahlA = new Roehre(2, 0x4dff66, 0.5), strahlB = new Roehre(2, 0x4dff66, 0.5), strahlEin = new Roehre(2, 0x4dff66, 0.5), strahlT = new Roehre(2, 0x4dff66, 0.5);
  teiler.add(strahlA.mesh, strahlB.mesh, strahlEin.mesh);
  paar.add(strahlT.mesh);

  // ---------------------------------------------------------------- Zeichnen der Bildschirme
  let bildKey = "", anzeigeKey = "";
  const rgb = () => anzeigeFarbe(z);
  const css = (f: readonly [number, number, number]) => `rgb(${Math.round(f[0] * 255)},${Math.round(f[1] * 255)},${Math.round(f[2] * 255)})`;
  /** schon gezeichnete Treffer: Neue kommen dazu, das Bild wird nicht jedes Mal neu aufgebaut */
  let gezeichnet = 0, gezeichnetListe: unknown = null, letztesBild = 0;
  const monitorZeichnen = () => {
    const L = sichtbar.liste;
    const n = L?.n ?? 0;
    const key = `${z.rate === K.hell}|${z.quelle}|${z.farbe}`;
    const neu = key !== bildKey || L !== gezeichnetListe || n < gezeichnet;
    const jetzt = performance.now();
    if (neu || (n > gezeichnet && jetzt - letztesBild > 120)) {
      letztesBild = jetzt;
      const g = bild.g, W = 512, H = 320;
      if (neu) { g.fillStyle = "#04070c"; g.fillRect(0, 0, W, H); gezeichnet = 0; bildKey = key; gezeichnetListe = L; }
      g.fillStyle = css(rgb());
      if (z.rate === K.hell && L) {
        // ohne Filter: durchgehende Helligkeit
        for (let x = 0; x < W; x++) { g.globalAlpha = helligkeit(x / W); g.fillRect(x, 20, 1, H - 40); }
        g.globalAlpha = 1;
      } else if (L) {
        const r = n > 3000 ? 1.2 : n > 400 ? 2 : 3.5;
        for (let i = gezeichnet; i < n; i++) g.fillRect(((L.orte[i]! + 1) / 2) * W - r / 2, 14 + (((i * 2654435761) >>> 0) / 4294967296) * (H - 28) - r / 2, r, r);
      }
      gezeichnet = n;
      bild.t.needsUpdate = true;
    }
    const k2 = `${n}|${z.rate === K.hell}`;
    if (k2 !== anzeigeKey) {
      anzeigeKey = k2;
      const g = anzeige.g;
      g.fillStyle = "#061009"; g.fillRect(0, 0, 384, 128);
      g.fillStyle = "#6cff8a"; g.textAlign = "right"; g.font = "bold 74px ui-monospace, Menlo, monospace";
      g.fillText(z.rate === K.hell ? "----" : String(n), 368, 82);
      g.font = "26px ui-monospace, Menlo, monospace"; g.textAlign = "left";
      g.fillText("Treffer", 16, 116);
      anzeige.t.needsUpdate = true;
    }
  };
  /** Helligkeit der Spalte x (0 bis 1) im durchgehenden Bild: aus der Rechnung, nicht aus Treffern */
  let hellCache: { key: string; p: Float64Array; max: number } | null = null;
  const helligkeit = (o: number): number => {
    const L = sichtbar.liste!;
    const key = `${L.z.farbe}|${L.z.spalt}|${L.z.bE}|${L.z.detektor}|${L.z.guete}`;
    if (hellCache?.key !== key) {
      const p = verteilung(L.z);
      hellCache = { key, p, max: Math.max(...p) };
    }
    return hellCache.p[Math.min(hellCache.p.length - 1, Math.floor(o * hellCache.p.length))]! / hellCache.max;
  };
  let gezeigterAnteil = 0;
  const zaehlerZeichnen = () => {
    const n = zaehlung(z), g = zaehler.g;
    gezeigterAnteil = zaehlAnteil(z);
    g.fillStyle = "#061009"; g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#6cff8a"; g.font = "bold 50px ui-monospace, Menlo, monospace";
    const zeilen: [string, number][] = [...(n.T !== null ? [["T", n.T] as [string, number]] : []), ["A", n.A], ["B", n.B], ["A·B", n.AB]];
    zeilen.forEach(([name, v], i) => {
      const y = 52 + i * 58;
      g.textAlign = "left"; g.fillText(name, 24, y);
      g.textAlign = "right"; g.fillText(Math.round(v * gezeigterAnteil).toLocaleString("de-DE"), 488, y);
    });
    zaehler.t.needsUpdate = true;
  };

  const strahlen = () => {
    const f = css(rgb());
    const farbe = Number.parseInt(f.slice(4, -1).split(",").map((x) => Number(x).toString(16).padStart(2, "0")).join(""), 16);
    const von = z.quelle === 0 ? -0.32 : z.quelle === 3 || z.quelle === 4 ? -0.395 : -0.35;
    const hell = z.rate === K.hell;
    strahl.setze([von, Y, 0, 0.28, Y, 0], () => (hell ? 0.004 : 0.0016));
    strahl.stil(farbe, hell ? 0.75 : z.quelle === 0 ? 0.3 : 0.14, modus === "real");
    laserFenster.color.setHex(farbe);
    const gruen = 0x4dff66;
    strahlEin.setze([z.kq === 0 ? -0.29 : -0.28, Y, 0, -0.026, Y, 0], () => 0.002);
    strahlA.setze([0.026, Y, 0, 0.235, Y, 0], () => 0.0014);
    strahlB.setze([0, Y, -0.026, 0, Y, -0.155], () => 0.0014);
    strahlT.setze([-0.31, Y, 0, -0.2, Y, 0.11], () => 0.0012);
    for (const s of [strahlEin, strahlA, strahlB, strahlT]) s.stil(gruen, 0.45, modus === "real");
  };

  /** Glas und lichtdichtes Rohr: im Schema hell und durchsichtig */
  const rohrStil = () => {
    const schema = modus === "schema", dicht = z.quelle === 0;
    rohrMat.opacity = schema ? 0.22 : dicht ? 0.5 : 0.2;
    rohrMat.color.setHex(schema ? 0xa9c4de : dicht ? 0x2e333d : 0x9fc0e0);
  };
  const zustandAnwenden = (alt: EinzelZustand | null) => {
    const t = z.versuch === 1;
    spalt.visible = !t;
    teiler.visible = t;
    laser.visible = z.quelle === 0;
    kanone.visible = z.quelle === 1;
    neutron.visible = z.quelle === 2;
    ofen.visible = z.quelle >= 3;
    filter.visible = z.quelle === 0;
    laser2.visible = z.kq === 0;
    paar.visible = z.kq === 1;
    filterMat.opacity = z.rate === K.hell ? 0.08 : 0.85;
    schildFilter.visible = true;
    pumpe.visible = z.quelle !== 0;
    rohrStil();
    schildRohr.visible = z.quelle !== 0;
    kammerLang.visible = z.quelle === 1 || z.quelle >= 3;
    kammerKurz.visible = z.quelle === 2;
    det.visible = z.detektor && !(z.quelle === 0 && z.spalt === 1);
    const eins = z.quelle === 0 && z.spalt === 1;
    schlitze[0]!.visible = !eins;
    schlitze[1]!.position.z = eins ? 0 : 0.009;
    schlitze[1]!.scale.z = eins ? z.bE / K.photon.b : 1;
    if (!alt || alt.spalt !== z.spalt || alt.quelle !== z.quelle) spaltName(eins);
    // bei Teilchen über die Stirnwand der Vakuumkammer
    spaltSchild.position.y = Y + (z.quelle === 0 ? 0.085 : 0.135);
    if (alt && alt.versuch !== z.versuch) B.setzePosen({ ...posen() }, ansicht);
    strahlen();
    if (t) zaehlerZeichnen();
    bildKey = "";
    anzeigeKey = "";
    monitorZeichnen();
  };
  let spaltSchild = schildSpalt;
  const spaltName = (eins: boolean) => {
    spaltSchild.material.map?.dispose(); spaltSchild.material.dispose(); spalt.remove(spaltSchild);
    spaltSchild = schild(spalt, eins ? "Einzelspalt" : "Doppelspalt", -0.12, Y + 0.085);
    spaltSchild.material.color.set(modus === "real" ? 0xe3eaf2 : 0x1c2733);
  };
  const farben = () => {
    const schema = modus === "schema";
    lab.setSchema(schema);
    rohrStil();
    B.hintergrund(BG[modus]);
    for (const o of nurReal) o.visible = !schema;
    for (const k of kleinteile) k.geo.setDrawRange(0, schema ? k.ohne : Infinity);
    for (const s of [...schilder, spaltSchild]) s.material.color.set(schema ? 0x1c2733 : 0xe3eaf2);
  };
  zustandAnwenden(null);
  farben();

  let phase = 0;
  B.beiZeichnen((_a, dt) => {
    if (z.versuch === 0) monitorZeichnen();
    else if (zaehlAnteil(z) !== gezeigterAnteil) zaehlerZeichnen();
    const laeuft = opts.uhr.laeuft && z.rate !== K.hell;
    const t = z.versuch === 1;
    // Scheiben des Geschwindigkeitsfilters drehen sich schneller für größere v
    if (z.quelle >= 3 && !t) for (const s of scheiben) s.rotation.x += dt * (z.v / 25);
    if (!laeuft && !t) { for (const m of flug) m.visible = false; return; }
    phase = (phase + dt * 0.55) % 1;
    const von = new Vector3(z.quelle === 0 ? -0.32 : -0.39, Y, 0);
    for (let i = 0; i < flug.length; i++) {
      const m = flug[i]!;
      m.visible = false;
      // immer höchstens ein Objekt im Aufbau: das ist die Pointe
      if (i > 0 || !(opts.uhr.laeuft || t)) continue;
      m.visible = true;
      if (!t) m.position.set(von.x + (0.28 - von.x) * phase, Y, 0);
      else {
        const zweig = Math.floor((opts.uhr.t + performance.now() / 1818) % 2);
        if (phase < 0.5) m.position.set(-0.28 + 0.56 * phase, Y, 0);
        else if (zweig === 0) m.position.set(0.47 * (phase - 0.5), Y, 0);
        else m.position.set(0, Y, -0.31 * (phase - 0.5));
      }
    }
  });

  return {
    setZustand(neu: SimZustand) { const alt = z; z = normalisiere(neu); zustandAnwenden(alt); farben(); },
    setModus(m) { if (m === modus) return; modus = m; farben(); strahlen(); },
    setAnsicht(id) { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { bild.t.dispose(); anzeige.t.dispose(); zaehler.t.dispose(); B.dispose(); },
  };
};
