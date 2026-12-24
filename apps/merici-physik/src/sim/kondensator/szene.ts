// 3D-Szene des Plattenkondensators (three.js): zwei Metallplatten auf Isolierfüßen, Dielektrikum zum Einschieben, Probekugel am Faden (schwingt zum
// Ausschlag, tan α = q·E/(m·g)). Schema: Ladungen auf den Platten, Feldlinien von Plus nach Minus, Kraftpfeil, Abstand d. In der Realansicht stehen Netzgerät, Trennschalter, Messverstärker und ein Maßstab am Plattenabstand.
// Die Zeichnung ist nicht maßstäblich: Der sichtbare Abstand wächst aber deutlich mit d (ohne Probeladung 10 mm Szene je 1 mm, im Feldversuch 4 mm je 1 mm).
// Koordinaten in Szeneneinheiten (≈ m): Plattennormale ist x (linke Platte positiv), y nach oben, Blick der Ansicht „Seitenblick“ von +z.
// Realansicht auf dem Labortisch (ui/labor, teile.ts): gebürstete Aluplatten mit Klemmbuchsen auf Isolierstützen in Reitern auf einer Schiene, Maßstab auf zwei Füßen,
// Netzgerät, Messerschalter, Messverstärker, Stativ auf Gussfüßen. Dekoration hängt in der Gruppe `detail` (nur Realansicht); Gradbogen, Faden und Schema bleiben schlicht.
import {
  BoxGeometry, BufferGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, EdgesGeometry, Group, InstancedMesh,
  LineBasicMaterial, LineSegments, RingGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector3, type Sprite,
} from "three";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { bausatzVon, fasenQuader, muffe, rundQuader, verbinde } from "../ui/bausatz";
import { glasMaterial, glasStil } from "../ui/glas";
import { labor, standschatten } from "../ui/labor";
import { kordelschraube } from "../ui/laborteile";
import { materialSatz } from "../ui/material";
import { buendle, geraet, klemmbuchse, leitung, messerschalter, reiterStuetze, schiene, SCHIENE_HALB, stativFuss, steckerIn } from "./teile";
import { K, kraftProbe, normalisiere, type KondZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  // Der Azimut bleibt klein: Aus schrägem Blick verdeckt die vordere Platte die Probekugel im Spalt
  aufbau: { az: 10, el: 16, dist: 1.18, ziel: [-0.02, 0.02, 0], schmal: 1.02 },
  // Seitenansicht (beim Ablesen am Gradbogen „Gradbogen“): von vorn, nah genug, dass Teilung und Zahlen des Gradbogens zu erkennen sind
  messblick: { az: 0, el: 0, dist: 0.5, ziel: [0.01, 0.035, 0], schmal: 0.65 },
  schema: { az: 18, el: 10, dist: 0.95, ziel: [0, 0.01, 0], schmal: 0.7 },
};
/** Ohne Gradbogen zeigt die Seitenansicht beide Platten ganz */
const POSEN_SEITE: Record<string, Pose> = { ...POSEN, messblick: { az: 0, el: 0, dist: 1.1, ziel: [0, -0.005, 0], schmal: 1.15 } };
const posenFuer = (z: KondZustand) => (z.ablesen === 3 ? POSEN : POSEN_SEITE);
const FARBEN = { real: { bg: 0x0b1018, text: 0xffffff }, schema: { bg: 0xf1f4f8, text: 0x1c2733 } };
const MAX_LADUNG = 64;
const RASTER = 8;

/** Szeneneinheiten je mm Plattenabstand ohne Probeladung (gilt auch für den Maßstab) */
const VIS = 0.01;
const seite = (A: number) => 0.3 * Math.sqrt(A / 0.025);
/** Sichtbarer Plattenabstand: ohne Probeladung proportional zu d, im Feldversuch so weit, dass Kugel und Gradbogen zwischen die Platten passen */
const abstandVis = (z: KondZustand) => (z.probe ? 0.05 + z.d * 1000 * 0.004 : Math.max(0.01, z.d * 1000 * VIS));
/** Länge des Fadens; die Kugel hängt in der Mitte der Platten (Aufhängepunkt auf Höhe `FADEN`) */
const FADEN = 0.06;

// ---- Gradbogen (Messhilfe): Viertelkreis hinter dem Faden, Null senkrecht unter dem Aufhängepunkt, Ausschlag nach +x. Teilung 1°, lange Striche alle 5° und 10°, Zahlen alle 10°.
// Die Skala (Rand mit Teilstrichen nach innen) sitzt bei `rand` knapp innerhalb der Kugelbahn (Kugel: Abstand FADEN vom Aufhängepunkt, Radius 0,011): Der Faden kreuzt die Skala vor der Kugel.
// Die Zahlen stehen außerhalb der Kugelbahn (Radius `zahlR`), mit dünnen Leitstrichen alle 10° von der Skala bis zum äußeren Bogen `aussen`; 0° und 90° sind lange, kräftige Striche.
// Striche, Rand und Ziffern (Sieben-Segment-Schrift, doppelt gezogen) sind Linien-Geometrie, die Ziffern also keine Schilder: Der Schalter „Beschriftung“ blendet sie nicht aus.
const GRAD = { rand: 0.0485, aussen: 0.0735, platte: 0.0925, zahlR: 0.0825, zifferH: 0.0098, zifferB: 0.0045, zifferLuecke: 0.0015, z: -0.0125 };
/** Länge der senkrechten Bezugslinie (Lot) vom Aufhängepunkt nach unten; darunter läuft der lange Nullstrich der Skala */
const LOT = 0.045;
/** Segmente a bis g einer Ziffer (oben, oben rechts, unten rechts, unten, unten links, oben links, Mitte) */
const SEGMENTE = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abfgcd"];

/** Linien des Gradbogens als Paare von Endpunkten (x, y, z), relativ zum Aufhängepunkt: `fest` Skala und Ziffern (dunkel), `leit` Leitstriche und äußerer Bogen (heller) */
function gradbogenLinien(): { fest: Float32BufferAttribute; leit: Float32BufferAttribute } {
  const v: number[] = [], w: number[] = [];
  const strich = (x1: number, y1: number, x2: number, y2: number, ziel = v) => ziel.push(x1, y1, 0, x2, y2, 0);
  /** doppelt gezogen (leicht versetzt): wirkt etwa doppelt so dick wie eine Linie */
  const dick = (x1: number, y1: number, x2: number, y2: number) => { strich(x1, y1, x2, y2); strich(x1 + 0.00028, y1 + 0.00022, x2 + 0.00028, y2 + 0.00022); };
  const punkt = (r: number, grad: number): [number, number] => [r * Math.sin((grad * Math.PI) / 180), -r * Math.cos((grad * Math.PI) / 180)];
  // Rand der Skala und die Teilstriche nach innen
  for (let g = 0; g < 90; g++) { const [a, b] = punkt(GRAD.rand, g), [c, d] = punkt(GRAD.rand, g + 1); strich(a, b, c, d); }
  for (let g = 0; g <= 90; g++) {
    const l = g % 10 === 0 ? 0.0085 : g % 5 === 0 ? 0.006 : 0.004;
    const [a, b] = punkt(GRAD.rand, g), [c, d] = punkt(GRAD.rand - l, g);
    if (g % 10 === 0) dick(a, b, c, d); else strich(a, b, c, d);
  }
  // äußerer Bogen und Leitstriche alle 10° (außerhalb der Kugelbahn, hinter der Kugel)
  for (let g = 0; g < 90; g += 2) { const [a, b] = punkt(GRAD.aussen, g), [c, d] = punkt(GRAD.aussen, g + 2); strich(a, b, c, d, w); }
  for (let g = 10; g < 90; g += 10) { const [a, b] = punkt(GRAD.rand, g), [c, d] = punkt(GRAD.aussen, g); strich(a, b, c, d, w); }
  // Ziffern alle 10°, aufrecht, um den Punkt auf dem Radius `zahlR` zentriert
  const { zifferH: h, zifferB: zw, zifferLuecke: lu } = GRAD;
  const seg: Record<string, [number, number, number, number]> = {
    a: [0, h, zw, h], b: [zw, h, zw, h / 2], c: [zw, h / 2, zw, 0], d: [0, 0, zw, 0], e: [0, h / 2, 0, 0], f: [0, h, 0, h / 2], g: [0, h / 2, zw, h / 2],
  };
  for (let g = 0; g <= 90; g += 10) {
    const ziffern = String(g).split("").map(Number);
    const breite = ziffern.length * zw + (ziffern.length - 1) * lu;
    // die Null bleibt auf der Platte (nach rechts verschoben)
    const [px, cy] = punkt(GRAD.zahlR, g);
    const cx = Math.max(px, breite / 2 + 0.002);
    ziffern.forEach((zf, i) => {
      const x0 = cx - breite / 2 + i * (zw + lu), y0 = cy - h / 2;
      for (const k of SEGMENTE[zf]!) { const [a, b, c, d] = seg[k]!; dick(x0 + a, y0 + b, x0 + c, y0 + d); }
    });
  }
  return { fest: new Float32BufferAttribute(v, 3), leit: new Float32BufferAttribute(w, 3) };
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let ansicht = opts.ansicht;
  let posen = posenFuer(normalisiere(opts.zustand));
  const B = baueBuehne(host, { label: opts.label, poses: posen, start: opts.ansicht, zoom: [0.3, 1.6], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  let z: KondZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  B.hintergrund(FARBEN[modus].bg);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  // Tischfläche bei y = 0 der Kulisse; `aufbau` schiebt sie unter die Geräte (die Höhe hängt von der Plattengröße ab)
  const lab = labor(B, { licht: "hell", tisch: { art: "holz", breite: 0.96, tiefe: 0.62 }, radius: 0.42, mitte: [0, -0.08, 0] });
  const einheit = new BoxGeometry(1, 1, 1);
  // Reine Dekoration (Füße, Grundplatte, Stativ, Buchsen, Kabel, Griff): nur in der Realansicht
  const detail = new Group();
  scene.add(detail);

  // ---- Platten: poliertes Aluminium mit abgerundeter Kante (Geometrie je Seitenlänge neu), Kantenlinien nur im Schema
  const platteSchema = bs.material("kond-platte-schema", () => new MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.26 }));
  const platteReal = bs.material("kond-platte", () => { const m = ms.alu.clone(); m.color.setHex(0xf2f4f6); m.metalness = 0.72; m.roughness = 0.36; return m; });
  const platteL = new Mesh(new BufferGeometry(), platteReal), platteR = new Mesh(new BufferGeometry(), platteReal);
  scene.add(platteL, platteR);
  const kantenGeo = new EdgesGeometry(einheit);
  const kantenMat = new LineBasicMaterial({ color: 0xe8eef6 });
  const kantenL = new LineSegments(kantenGeo, kantenMat), kantenR = new LineSegments(kantenGeo, kantenMat);
  platteL.add(kantenL); platteR.add(kantenR);
  const slabKantenMat = new LineBasicMaterial({ color: 0xe8d27a });
  let plattenGeo: BufferGeometry | null = null;
  let plattenS = -1;

  // ---- Schiene mit zwei Reitern, Isolierstützen (Acrylglas), Klemmleiste mit Nut und Klemmbuchse je Platte
  // Von unten: Tisch, Schiene, Reiter, Acrylstütze, Klemmleiste; die Plattenunterkante liegt genau auf der Oberkante der Klemmleiste
  const STAND = 0.082, DICK = 0.008, KLEMME_H = 0.014, BACKE_H = 0.012, STIFT_H = 0.012;
  /** Länge der Klemmleiste als Anteil der Plattenseite */
  const KLEMME_L = 0.46;
  const acryl = bs.material("kond-acryl", () => new MeshStandardMaterial({ color: 0xdde8f2, metalness: 0, roughness: 0.08, transparent: true, opacity: 0.5, depthWrite: false }));
  const klemmeGeo = bs.geometrie("kond-klemme", () => fasenQuader(0.018, KLEMME_H, 1, 0.0015));
  const backeGeo = bs.geometrie("kond-backe", () => fasenQuader(0.003, BACKE_H, 1, 0.0007));
  const plattenTeil = (farbe: "rot" | "blau") => {
    const gr = new Group(), aussen = farbe === "rot" ? -1 : 1;
    const stuetze = reiterStuetze(bs, aussen, STAND - KLEMME_H, acryl);
    const klemme = new Mesh(klemmeGeo, ms.alu);
    // Nut der Klemme: zwei Backen links und rechts der Platte
    const backeA = new Mesh(backeGeo, ms.alu), backeB = new Mesh(backeGeo, ms.alu);
    backeA.position.x = -(DICK / 2 + 0.0015); backeB.position.x = DICK / 2 + 0.0015;
    const bu = klemmbuchse(bs, farbe, STIFT_H);
    // Klemmschraube außen: drückt die Platte in die Nut
    const schraube = kordelschraube(bs, 0.0052, 0.007);
    schraube.rotation.y = aussen * (Math.PI / 2);
    schraube.position.x = aussen * (DICK / 2 + 0.003);
    gr.add(stuetze, klemme, backeA, backeB, bu, schraube);
    return { gr, stuetze, klemme, backeA, backeB, bu, schraube };
  };
  const teilL = plattenTeil("rot"), teilR = plattenTeil("blau");
  const bank = schiene(bs);
  const bankSchatten = standschatten(bs, 2 * SCHIENE_HALB + 0.06, 0.1);
  bank.add(bankSchatten);
  detail.add(teilL.gr, teilR.gr, bank);
  /** die Geräte stehen vor der Ebene der Platten, damit sie das Stativ nicht durchdringen */
  const ZG = 0.07;
  /** der Schalter steht noch weiter vorn, damit seine Leitungen frei von der Schiene bleiben */
  const SCHALTER_Z = 0.05;
  // Stativ außerhalb der Schiene: je eine Stange auf Gussfuß, Muffe, Querstab, Muffe über der Mitte, daran der Isolierstab
  const XS = SCHIENE_HALB + 0.042;
  const stangeGeo = bs.geometrie("kond-stange", () => new CylinderGeometry(0.005, 0.005, 1, bs.seg(16, 10)).translate(0, 0.5, 0));
  const armGeo = bs.geometrie("kond-arm", () => new CylinderGeometry(0.004, 0.004, 1, bs.seg(14, 8)).rotateZ(-Math.PI / 2).translate(0.5, 0, 0));
  const stabGeo = bs.geometrie("kond-isolierstab", () => new CylinderGeometry(0.0032, 0.0032, 1, 10).translate(0, 0.5, 0));
  const fussL = stativFuss(bs), fussR = stativFuss(bs);
  const stange = new Mesh(stangeGeo, ms.chrom), stange2 = new Mesh(stangeGeo, ms.chrom), arm = new Mesh(armGeo, ms.chrom), isolierstab = new Mesh(stabGeo, ms.kunststoffGrau);
  const muffeA = muffe(bs), muffeB = muffe(bs), muffeC = muffe(bs);
  muffeC.rotation.y = Math.PI; // Klemmschraube der rechten Stange zeigt nach hinten
  // Isoliergriff am Dielektrikum: T-Stück aus grauem Kunststoff (keine Kugel, sonst wirkt er wie eine Probeladung), sitzt auf der oberen Kante vorn
  const griffGeo = bs.geometrie("kond-griff", () => verbinde([
    rundQuader(0.005, 0.03, 0.007, 0.001, 1).translate(0, 0.015, 0),
    rundQuader(0.007, 0.007, 0.032, 0.0022, 2).translate(0, 0.0325, 0),
  ]));
  const griff = new Group();
  griff.add(new Mesh(griffGeo, ms.kunststoffGrau));
  // Zwei Auflagestäbe aus Acrylglas von Klemme zu Klemme: darauf gleitet das Dielektrikum
  const auflageGeo = bs.geometrie("kond-auflage", () => new CylinderGeometry(0.0032, 0.0032, 1, 12).rotateZ(Math.PI / 2));
  const auflage1 = new Mesh(auflageGeo, acryl), auflage2 = new Mesh(auflageGeo, acryl);
  const kabelGruppe = new Group();
  let kabelKey = "";
  detail.add(fussL, fussR, stange, stange2, arm, isolierstab, muffeA, muffeB, muffeC, griff, auflage1, auflage2, kabelGruppe);

  // ---- Netzgerät, Messerschalter, Messverstärker: feste Plätze links und rechts auf dem Tisch
  const frontMat = bs.material("kond-front-mat", () => new MeshStandardMaterial({ color: 0x0d1a14, roughness: 0.15 }));
  const netzgeraet = geraet(bs, "rot", frontMat), verstaerker = geraet(bs, "blau", frontMat);
  netzgeraet.add(standschatten(bs, 0.15, 0.09));
  verstaerker.add(standschatten(bs, 0.15, 0.09));
  let netzText: Sprite | null = null, netzWert = "";
  const schild = (text: string, h: number) => beschr([{ text }], h, 0xffffff, true);
  const netzName = schild("Netzgerät", 0.022), verstName = schild("Messverstärker", 0.022);
  // vor der Gehäusevorderkante, damit Buchse und Stecker oben frei bleiben
  netzName.position.set(0, 0.076, 0.042); verstName.position.set(0, 0.076, 0.042);
  netzgeraet.add(netzName);
  verstaerker.add(verstName);
  const { gruppe: schalter, messer: hebel } = messerschalter(bs);
  const schalterName = schild("Schalter", 0.02);
  // vorn unter dem Sockel: So bleiben Messer und Griff auch beim offenen Schalter frei
  schalterName.position.set(0, 0.012, 0.066);
  schalter.add(schalterName, standschatten(bs, 0.09, 0.05));
  detail.add(netzgeraet, verstaerker, schalter);
  // Feste Teile je Werkstoff zusammenfassen
  const eigene = [netzgeraet, verstaerker, schalter, bank, teilL.stuetze, teilR.stuetze, teilL.bu, teilR.bu, teilL.schraube, teilR.schraube, fussL, fussR, griff].flatMap((gr) =>
    buendle(gr, gr === schalter ? [hebel] : []));
  eigene.push(...buendle(hebel));
  // Maßstab unter dem Spalt: Null an der linken Platte, Zeiger an der rechten
  const massMat = new LineBasicMaterial({ color: 0xe8eef6 });
  const massGeo = new BufferGeometry();
  const massStriche = new LineSegments(massGeo, massMat);
  const massZeiger = new Mesh(new ConeGeometry(0.006, 0.016, 8), new MeshBasicMaterial({ color: 0xffc83d }));
  const massBrett = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: 0x24303c, transparent: true, opacity: 0.66, depthWrite: false }));
  // Alurahmen oben und unten und zwei Füße: Der Maßstab steht auf dem Tisch
  const leisteGeo = bs.geometrie("kond-massleiste", () => rundQuader(1, 0.0036, 0.007, 0.0008, 1));
  const massOben = new Mesh(leisteGeo, ms.alu), massUnten = new Mesh(leisteGeo, ms.alu);
  const massFussGeo = bs.geometrie("kond-massfuss", () => verbinde([
    rundQuader(0.008, STAND - 0.04, 0.007, 0.001, 1).translate(0, (STAND - 0.04) / 2, -0.005),
    rundQuader(0.022, 0.006, 0.034, 0.002, 1).translate(0, 0.003, -0.005),
  ]));
  const massFuss1 = new Mesh(massFussGeo, ms.kunststoffSchwarz), massFuss2 = new Mesh(massFussGeo, ms.kunststoffSchwarz);
  detail.add(massOben, massUnten, massFuss1, massFuss2);
  let massTexte: Sprite[] = [];
  let massKey = "";
  detail.add(massBrett, massStriche, massZeiger);
  const massNeu = (s: number, g: number) => {
    const key = `${z.probe}:${g.toFixed(4)}:${s.toFixed(4)}`;
    massZeiger.position.set(g / 2, -s / 2 + 0.012, s / 2 + 0.012);
    massZeiger.rotation.z = Math.PI;
    if (key === massKey) return;
    massKey = key;
    for (const t of massTexte) { detail.remove(t); t.material.map?.dispose(); t.material.dispose(); }
    // Einheit am Maßstab: mm ohne Probeladung (bis 20 mm), cm im Feldversuch (bis 8 cm)
    // ohne Probeladung wie abstandVis, im Feldversuch auf den aktuellen Spalt bezogen
    const bis = z.probe ? 80 : 20, teil = z.probe ? 5 : 1, zahl = z.probe ? 20 : 10;
    const x0 = -g / 2;
    const xVon = (mm: number) => x0 + (z.probe ? (mm / (z.d * 1000)) * g : mm * VIS);
    const y = -s / 2, zz = s / 2 + 0.012;
    const v: number[] = [];
    for (let mm = 0; mm <= bis; mm += teil) v.push(xVon(mm), y, zz, xVon(mm), y - (mm % zahl === 0 ? 0.016 : 0.008), zz);
    v.push(xVon(0), y, zz, xVon(bis), y, zz);
    massGeo.setAttribute("position", new Float32BufferAttribute(v, 3));
    massGeo.computeBoundingSphere();
    massBrett.scale.set(xVon(bis) - x0 + 0.032, 0.042, 1);
    massBrett.position.set((x0 + xVon(bis)) / 2, y - 0.016, zz - 0.001);
    const mb = massBrett.scale.x, mx = massBrett.position.x;
    for (const [leiste, ly] of [[massOben, y + 0.0062], [massUnten, y - 0.0386]] as const) { leiste.scale.x = mb + 0.004; leiste.position.set(mx, ly, zz - 0.003); }
    massFuss1.position.set(mx - mb / 2 + 0.014, y - STAND, zz);
    massFuss2.position.set(mx + mb / 2 - 0.014, y - STAND, zz);
    massTexte = [];
    for (let mm = 0; mm <= bis; mm += zahl) {
      const t = beschr([{ text: mm === bis ? (z.probe ? `${mm / 10} cm` : `${mm} mm`) : String(z.probe ? mm / 10 : mm) }], 0.018, 0xffffff, true);
      t.position.set(xVon(mm), y - 0.028, zz);
      detail.add(t);
      massTexte.push(t);
    }
  };

  // ---- Dielektrikum: Plexiglas mit Fresnel-Rand (Kantenglanz), Geometrie mit Fase je Maß neu
  const glasMat = glasMaterial(bs, "kond-plexi");
  let slabGeo: BufferGeometry | null = null;
  let slabKey = "";
  const slab = new Mesh(new BufferGeometry(), glasMat);
  const slabKanten = new LineSegments(kantenGeo, slabKantenMat);
  slab.add(slabKanten);
  // Der Stoff liegt als Stapel dünner Schichten im Spalt (je 0,5 mm), damit er jeden Abstand ganz füllt
  const schichtMat = new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 });
  const schichten = new LineSegments(new BufferGeometry(), schichtMat);
  slab.add(schichten);
  slab.renderOrder = 4;
  scene.add(slab);

  // ---- Probekugel am Faden: metallisiert (Graphit/Silber), im Schema rot. Faden dünn und hell, Isolierstab grau und dick (nicht zu verwechseln)
  const kugelMat = new MeshStandardMaterial({ color: 0xd23b2f, roughness: 0.4 });
  const kugel = new Mesh(new SphereGeometry(0.011, 24, 16), kugelMat);
  const fadenMat = new MeshStandardMaterial({ color: 0xffc83d, emissive: 0x6b4a00, roughness: 0.5 });
  const faden = new Mesh(new CylinderGeometry(0.0024, 0.0024, 1, 8), fadenMat);
  const gestellMat = new MeshStandardMaterial({ color: 0x3a424c, metalness: 0.2, roughness: 0.7 });
  const aufMatSchema = new MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.4 });
  const aufhaenger = new Mesh(new SphereGeometry(0.006, 12, 10), aufMatSchema);
  scene.add(kugel, faden, aufhaenger);
  // Ohne Schatten: Nichts darf auf Gradbogen, Faden oder Kugel das Ablesen stören
  for (const m of [kugel, faden, aufhaenger]) m.userData.ohneSchatten = true;
  // Gradbogen: Platte (Viertelkreis, hinter dem Faden), Teilung und Ziffern als eine Linien-Geometrie, kleiner Halter zum Gestell
  const gradPlatteMat = new MeshStandardMaterial({ color: 0xb9c6d4, roughness: 0.55, metalness: 0.05, side: DoubleSide });
  const gradLinienMat = new LineBasicMaterial({ color: 0x14202c });
  const gradLeitMat = new LineBasicMaterial({ color: 0x6d7d8e });
  const gradLinienGeo = new BufferGeometry(), gradLeitGeo = new BufferGeometry();
  const gradLin = gradbogenLinien();
  gradLinienGeo.setAttribute("position", gradLin.fest);
  gradLeitGeo.setAttribute("position", gradLin.leit);
  const gradPlatte = new Mesh(new CircleGeometry(GRAD.platte, 40, -Math.PI / 2, Math.PI / 2 + 0.2), gradPlatteMat);
  const gradLinien = new LineSegments(gradLinienGeo, gradLinienMat);
  gradLinien.position.z = 0.0004;
  const gradLeit = new LineSegments(gradLeitGeo, gradLeitMat);
  gradLeit.position.z = 0.0004;
  // Langer Nullstrich (senkrecht unter dem Aufhängepunkt) und langer 90°-Strich (waagerecht): kräftige Streifen vom Aufhängepunkt bis zum äußeren Bogen
  const langGeo = new PlaneGeometry(1, 1);
  const langMat = new MeshBasicMaterial({ color: 0x14202c, side: DoubleSide });
  const lang0 = new Mesh(langGeo, langMat), lang90 = new Mesh(langGeo, langMat);
  lang0.scale.set(0.0011, GRAD.aussen + 0.002, 1); lang0.position.set(0, -(GRAD.aussen + 0.002) / 2, 0.0006);
  lang90.scale.set(GRAD.aussen + 0.002, 0.0011, 1); lang90.position.set((GRAD.aussen + 0.002) / 2, 0, 0.0006);
  const gradHalter = new Mesh(new CylinderGeometry(0.0022, 0.0022, 0.0125 - 0.006, 10), gestellMat);
  gradHalter.rotation.x = Math.PI / 2;
  gradHalter.position.set(0, 0, -(0.006 + 0.0125) / 2);
  const grad = new Group();
  grad.add(gradPlatte, gradLinien, gradLeit, lang0, lang90, gradHalter);
  grad.position.set(0, FADEN, GRAD.z);
  gradPlatte.userData.ohneSchatten = true;
  scene.add(grad);
  // Winkel α: senkrechte Bezugslinie, Bogen vom Lot zum Faden, Beschriftung
  const WB_R = 0.0335; // Radius des Winkelbogens α (innerhalb der Teilstriche)
  const lotMat = new MeshBasicMaterial({ color: 0x9aa4b2 });
  const lot = new Mesh(new CylinderGeometry(0.0009, 0.0009, 1, 6), lotMat);
  const bogenMat = new MeshBasicMaterial({ color: 0x38bdf8, side: DoubleSide });
  const bogen = new Mesh(new RingGeometry(WB_R - 0.0016, WB_R + 0.0016, 24, 1, 0, 0.1), bogenMat);
  const alphaBeschr = beschr([{ text: "α", kursiv: true }], 0.024, 0x38bdf8);
  scene.add(lot, bogen, alphaBeschr);
  let bogenWinkel = 0;
  let theta = 0, omega = 0;

  // ---- Schema: Ladungen
  const schema = new Group();
  scene.add(schema);
  const kugelGeo = new SphereGeometry(0.0085, 10, 8);
  const plusMesh = new InstancedMesh(kugelGeo, new MeshBasicMaterial({ color: 0xd23b2f }), MAX_LADUNG);
  const minusMesh = new InstancedMesh(kugelGeo, new MeshBasicMaterial({ color: 0x2563eb }), MAX_LADUNG);
  schema.add(plusMesh, minusMesh);
  // Rasterpunkte von der Mitte nach außen: wächst die Ladung, füllen sich die Platten gleichmäßig
  const raster: [number, number][] = [];
  for (let i = 0; i < RASTER; i++) for (let j = 0; j < RASTER; j++) raster.push([(i - (RASTER - 1) / 2) / RASTER, (j - (RASTER - 1) / 2) / RASTER]);
  raster.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]) || a[0] - b[0]);
  const mat4 = new Matrix4();

  // ---- Schema: Feldlinien mit Pfeilen
  const linienMat = new MeshBasicMaterial({ color: 0xb86e00 });
  const feldLinien = new Group();
  const feldPfeile = new Group();
  const FL: [number, number][] = [];
  for (const a of [-0.375, -0.125, 0.125, 0.375]) for (const b of [-0.375, -0.125, 0.125, 0.375]) FL.push([a, b]);
  const linGeo = new CylinderGeometry(0.0017, 0.0017, 1, 6).rotateZ(Math.PI / 2);
  const kegelGeo = new ConeGeometry(0.0065, 0.018, 10);
  for (let k = 0; k < FL.length; k++) {
    feldLinien.add(new Mesh(linGeo, linienMat));
    const kegel = new Mesh(kegelGeo, linienMat);
    kegel.rotation.z = -Math.PI / 2;
    feldPfeile.add(kegel);
  }
  schema.add(feldLinien, feldPfeile);

  // ---- Schema: Kraftpfeil an der Kugel und Maßpfeil für d
  const kraftSchaft = new Mesh(new CylinderGeometry(0.0026, 0.0026, 1, 8), new MeshBasicMaterial({ color: 0x138a5c }));
  kraftSchaft.rotation.z = -Math.PI / 2;
  kraftSchaft.scale.set(1, 0.001, 1);
  kraftSchaft.visible = false;
  const kraftSpitze = new Mesh(new ConeGeometry(0.008, 0.02, 10), new MeshBasicMaterial({ color: 0x138a5c }));
  kraftSpitze.rotation.z = -Math.PI / 2;
  kraftSpitze.visible = false;
  const kraftBeschr = beschr([{ text: "F", kursiv: true }], 0.03, 0x138a5c);
  kraftBeschr.visible = false;
  const dLinie = new Mesh(new CylinderGeometry(0.0018, 0.0018, 1, 6), new MeshBasicMaterial({ color: 0x1c2733 }));
  dLinie.rotation.z = Math.PI / 2;
  const dBeschr = beschr([{ text: "d", kursiv: true }], 0.032, 0x1c2733);
  const dEnde1 = new Mesh(new CylinderGeometry(0.0018, 0.0018, 0.03, 6), new MeshBasicMaterial({ color: 0x1c2733 }));
  const dEnde2 = new Mesh(new CylinderGeometry(0.0018, 0.0018, 0.03, 6), new MeshBasicMaterial({ color: 0x1c2733 }));
  const plusMinus = [beschr([{ text: "+" }], 0.05, 0xd23b2f), beschr([{ text: "−" }], 0.05, 0x60a5fa)];
  schema.add(kraftSchaft, kraftSpitze, kraftBeschr, dLinie, dBeschr, dEnde1, dEnde2);
  scene.add(...plusMinus);

  function beschr(teile: TextTeil[], h: number, farbe: number, mess = false): Sprite {
    const s = beschriftung(teile, h, { mess });
    s.material.color.setHex(farbe);
    return s;
  }

  /** Plexiglas: Farbe nach ε_r, in der Realansicht klar mit hellem Rand, im Schema kräftiger getönt */
  const glasFarbe = () => {
    const farbe = z.eps === 2.3 ? 0xe8d27a : z.eps === 3.4 ? 0xc79be0 : 0x9fd8e8;
    // Realansicht: Kunststoff etwas milchiger, Glas (ε_r = 6) klarer mit kräftigem Rand
    const real = z.eps === 6 ? { deckkraft: 0.17, rand: 0.7, farbe } : { deckkraft: 0.27, rand: 0.45, farbe };
    glasStil(glasMat, modus === "real" ? real : { deckkraft: 0.32, rand: 0.2, farbe });
  };
  let fadenDicke = 1;

  /** Mit Probekugel sind die Platten leicht durchsichtig: Die Kugel bleibt auch bei großem Ausschlag nahe einer Platte zu sehen; im Schema sieht man so auch die Ladungen der hinteren Platte */
  const plattenStil = () => {
    const durch = z.probe || modus === "schema";
    // im Schema so durchsichtig, dass Ladungen und Feldlinien nicht hinter den Platten verschwinden
    const dichte = durch ? (modus === "schema" ? 0.35 : 0.85) : 1;
    const mat = modus === "schema" ? platteSchema : platteReal;
    platteL.material = platteR.material = mat;
    if (mat.transparent !== durch) { mat.transparent = durch; mat.needsUpdate = true; }
    mat.opacity = dichte;
    mat.depthWrite = modus !== "schema";
  };

  /** Höhe der Tischfläche bei Plattenseite s */
  const bodenHoehe = (s: number) => -s / 2 - STAND;
  /** Lage der Buchsen auf der Plattenoberkante: hinten (z negativ), von vorn gut zu sehen, Kabel gehen nach hinten ab */
  const zBu = (s: number) => -s * 0.32;

  const kabelWeg = () => {
    for (const k of [...kabelGruppe.children]) {
      kabelGruppe.remove(k);
      if ((k as Mesh).isMesh) (k as Mesh).geometry.dispose();
    }
  };
  /** Kabel: Netzgerät über den Schalter zur linken Platte, rechte Platte zum Messverstärker, Rückleitung hinten herum; nur neu, wenn sich Plattenseite oder Abstand ändern */
  const kabelNeu = (s: number, g: number, xL: number, xR: number, xGeraet: number, xVerst: number, xSchalter: number) => {
    const key = `${s.toFixed(4)}:${g.toFixed(4)}:${xVerst.toFixed(4)}:${bs.leicht}`;
    if (key === kabelKey) return;
    kabelKey = key;
    kabelWeg();
    if (bs.leicht) return;
    const zb = zBu(s), zh = -(s / 2 + 0.035), boden = bodenHoehe(s), yb = boden + 0.0023;
    const v = (x: number, y: number, zz: number) => new Vector3(x, y, zz);
    const unten = v(0, -1, 0), vorwaerts = v(0, 0, 1);
    const oben = s / 2;
    // Kabelende je Stecker: Mündung der Buchse plus Hülsenlänge (0,019), so steckt nur der Stift in der Buchse
    const yG = boden + 0.0951, zG = ZG - 0.014, xN = -xGeraet - 0.046, xM = xVerst + 0.046;
    const zS = ZG + SCHALTER_Z - 0.0416, yS = boden + 0.0095;
    const links = v(xSchalter - 0.022, yS, zS), rechts = v(xSchalter + 0.022, yS, zS);
    for (const [x, farbe, aussen] of [[xL, "rot", -1], [xR, "blau", 1]] as const) {
      const von = v(x, oben + STIFT_H + 0.0241, zb);
      // aus dem Stecker im Bogen nach außen und hinten, zum Schalter (links) oder Messverstärker (rechts)
      const weg = [von, v(x, oben + 0.056, zb), v(x + aussen * 0.03, oben + 0.064, zb - 0.02), v(x + aussen * 0.08, oben * 0.55, zh)];
      // zum Schalter hoch über die Schiene hinweg (sie reicht bis |x| 0,24, |z| 0,025)
      if (aussen < 0) weg.push(v(rechts.x - 0.004, boden + 0.072, -0.048), v(rechts.x, boden + 0.056, 0.022), v(rechts.x, boden + 0.014, zS - 0.028), v(rechts.x, yS, zS - 0.012), rechts);
      else weg.push(v(xM - 0.03, boden + 0.15, zh * 0.5), v(xM, yG + 0.035, zG - 0.004), v(xM, yG, zG));
      kabelGruppe.add(leitung(bs, weg, farbe, yb), steckerIn(bs, farbe, von, unten));
    }
    // Netzgerät zum Schalter
    kabelGruppe.add(
      leitung(bs, [v(xN, yG, zG), v(xN, yG + 0.022, zG - 0.006), v(xN + 0.05, yG - 0.005, zG - 0.04), v(links.x - 0.008, boden + 0.052, 0.024), v(links.x, boden + 0.014, zS - 0.028), v(links.x, yS, zS - 0.012), links], "rot", yb),
      steckerIn(bs, "rot", v(xN, yG, zG), unten), steckerIn(bs, "rot", links, vorwaerts),
      steckerIn(bs, "rot", rechts, vorwaerts), steckerIn(bs, "blau", v(xM, yG, zG), unten),
    );
    // Rückleitung Netzgerät zum Messverstärker, auf dem Tisch hinter den Platten
    const h1 = v(-xGeraet, boden + 0.03, ZG - 0.0556), h2 = v(xVerst, boden + 0.03, ZG - 0.0556);
    kabelGruppe.add(
      leitung(bs, [h1, v(-xGeraet, boden + 0.022, ZG - 0.09), v(-xGeraet + 0.06, yb, zh * 0.7), v(0, yb, zh - 0.02), v(xVerst - 0.06, yb, zh * 0.7), v(xVerst, boden + 0.022, ZG - 0.09), h2], "blau", yb),
      steckerIn(bs, "blau", h1, vorwaerts), steckerIn(bs, "blau", h2, vorwaerts),
    );
    const roh = kabelGruppe.children.flatMap((k) => ((k as Mesh).isMesh ? [(k as Mesh).geometry] : []));
    buendle(kabelGruppe);
    for (const g of roh) g.dispose();
  };

  const aufbau = () => {
    const s = seite(z.A), g = abstandVis(z), dick = DICK;
    const xL = -(g / 2 + dick / 2), xR = g / 2 + dick / 2;
    if (s !== plattenS) {
      plattenS = s;
      const alt = plattenGeo;
      plattenGeo = fasenQuader(dick, s, s, 0.0015);
      platteL.geometry = platteR.geometry = plattenGeo;
      alt?.dispose();
    }
    platteL.position.set(xL, 0, 0); platteR.position.set(xR, 0, 0);
    kantenL.scale.set(dick, s, s); kantenR.scale.set(dick, s, s);
    // Reiter mit Isolierstütze, darüber die Klemmleiste mit Nut. Die Plattenunterkante (-s/2) liegt genau auf der Klemmleiste; die Klemmbuchse sitzt oben hinten (Kabel laufen nach hinten)
    const boden = bodenHoehe(s);
    for (const [t, x] of [[teilL, xL], [teilR, xR]] as const) {
      t.gr.position.set(x, 0, 0);
      t.stuetze.position.y = boden;
      t.klemme.position.y = -s / 2 - KLEMME_H / 2; t.klemme.scale.z = s * KLEMME_L;
      t.backeA.position.y = t.backeB.position.y = -s / 2 + BACKE_H / 2; t.backeA.scale.z = t.backeB.scale.z = s * KLEMME_L;
      t.schraube.position.y = -s / 2 + 0.005;
      t.bu.position.set(0, s / 2 - 0.0005, zBu(s));
    }
    bank.position.y = boden;
    lab.kulisse.position.y = boden;
    // Stativ: je eine Stange auf Gussfuß links und rechts außen, dazwischen der Querstab über dem oberen Rand; in der Mitte der Isolierstab mit dem Aufhängepunkt unten
    const y0 = FADEN;
    const xS = -XS, yA = s / 2 + 0.105;
    for (const [fuss, st, x] of [[fussL, stange, xS], [fussR, stange2, -xS]] as const) {
      fuss.position.set(x, boden, 0);
      st.position.set(x, boden + 0.02, 0); st.scale.y = yA + 0.018 - (boden + 0.02);
    }
    muffeA.position.set(xS, yA, 0);
    muffeB.position.set(0, yA, 0);
    muffeC.position.set(-xS, yA, 0);
    arm.position.set(xS, yA, 0); arm.scale.x = -2 * xS;
    isolierstab.position.set(0, y0, 0); isolierstab.scale.y = yA - y0;
    plattenStil();
    // Dielektrikum
    // Das Dielektrikum füllt den Spalt und wird von vorn (+z) eingeschoben: Es deckt den Anteil `einschub` der Plattenfläche, bei 0 % ist es nicht im Bild
    const breite = z.einschub * s;
    slab.visible = z.eps !== 1 && z.einschub > 0.001;
    const sb = Math.max(0.001, g - 0.001), st = Math.max(0.001, breite);
    const sk = `${sb.toFixed(5)}:${s.toFixed(4)}:${st.toFixed(5)}`;
    if (sk !== slabKey) {
      slabKey = sk;
      const alt = slabGeo;
      slabGeo = fasenQuader(sb, s, st, 0.0012);
      const n = Math.max(1, Math.round((z.d * 1000) / (z.probe ? 5 : 0.5))), v: number[] = [];
      for (let i = 1; i < n; i++) {
        const x = -sb / 2 + (i * sb) / n;
        v.push(x, -s / 2, st / 2, x, s / 2, st / 2, x, s / 2, st / 2, x, s / 2, -st / 2);
      }
      schichten.geometry.dispose();
      schichten.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(v, 3));
      slab.geometry = slabGeo;
      alt?.dispose();
    }
    slabKanten.scale.set(sb, s, st);
    slab.position.set(0, 0, s / 2 - breite / 2);
    griff.visible = slab.visible;
    griff.position.set(0, s / 2, s / 2 - 0.018);
    for (const [a, f] of [[auflage1, 0.18], [auflage2, -0.18]] as const) {
      a.visible = slab.visible;
      a.scale.x = g;
      a.position.set(0, -s / 2 - 0.0032, s * f);
    }
    glasFarbe();
    // Geräte außen, neben dem Ende des Maßstabs. Bei kleinem Abstand im Feldversuch ist der Maßstab rechts länger: Dann rückt der Messverstärker nach außen
    const xG = 0.36;
    const massEnde = z.probe ? -g / 2 + (80 / (z.d * 1000)) * g : -g / 2 + 20 * VIS;
    const xV = Math.min(0.41, Math.max(xG, massEnde + 0.092));
    netzgeraet.position.set(-xG, boden, ZG);
    verstaerker.position.set(xV, boden, ZG);
    const xSch = -xG + 0.117;
    schalter.position.set(xSch, boden, ZG + SCHALTER_Z);
    // Schalter offen, wenn die Quelle getrennt ist
    hebel.rotation.z = z.getrennt ? 0.75 : 0;
    const wert = z.probe ? `${(z.Uq / 1000).toFixed(1).replace(".", ",")} kV` : `${Math.round(z.Uq)} V`;
    if (wert !== netzWert) {
      netzWert = wert;
      if (netzText) { netzgeraet.remove(netzText); netzText.material.map?.dispose(); netzText.material.dispose(); }
      netzText = beschr([{ text: wert }], 0.024, 0x6dffa8, true);
      netzText.position.set(0, 0.044, 0.034);
      netzgeraet.add(netzText);
    }
    kabelNeu(s, g, xL, xR, xG, xV, xSch);
    massNeu(s, g);
    kugel.visible = faden.visible = aufhaenger.visible = grad.visible = z.probe;
    for (const m of [fussL, fussR, stange, stange2, arm, isolierstab, muffeA, muffeB, muffeC]) m.visible = z.probe;
    aufhaenger.position.set(0, y0, 0);
    // Schema
    const n = Math.max(6, Math.min(MAX_LADUNG, Math.round(6 + 12 * Math.log10(1 + z.Q * 1e9))));
    plusMesh.count = minusMesh.count = n;
    // bei engem Spalt werden Ladungen und Pfeile kleiner, damit sie nicht in die Gegenplatte ragen
    const klein = Math.min(1, g / 0.04);
    feldPfeile.children.forEach((p) => p.scale.setScalar(klein));
    for (let k = 0; k < n; k++) {
      const [a, b] = raster[k]!;
      mat4.makeScale(klein, 1, 1).setPosition(-g / 2 + 0.002 * klein, a * s * 0.9, b * s * 0.9); plusMesh.setMatrixAt(k, mat4);
      mat4.makeScale(klein, 1, 1).setPosition(g / 2 - 0.002 * klein, a * s * 0.9, b * s * 0.9); minusMesh.setMatrixAt(k, mat4);
    }
    plusMesh.instanceMatrix.needsUpdate = minusMesh.instanceMatrix.needsUpdate = true;
    FL.forEach(([a, b], k) => {
      const l = feldLinien.children[k]!, p = feldPfeile.children[k]!;
      // im Feldversuch dünner, damit die Stäbe den Gradbogen nicht zudecken
      const dick = z.probe ? 0.5 : 1;
      l.position.set(0, a * s, b * s); l.scale.set(g - 0.004 * klein, dick, dick);
      p.position.set(0, a * s, b * s);
    });
    // Anschlüsse: + an der linken (roten), − an der rechten (blauen) Klemme
    plusMinus[0]!.position.set(xL - 0.035, s / 2 + 0.0175, zBu(s)); plusMinus[1]!.position.set(xR + 0.035, s / 2 + 0.0175, zBu(s));
    // Maßlinie für d: genau unter dem Spalt (von Plattenfläche zu Plattenfläche), mit Endstrichen
    const yd = -s / 2 - 0.065;
    dLinie.scale.set(1, g, 1); dLinie.position.set(0, yd, s * 0.3);
    dEnde1.position.set(-g / 2, yd, s * 0.3); dEnde2.position.set(g / 2, yd, s * 0.3);
    dBeschr.position.set(0, yd - 0.035, s * 0.3);
    hell();
  };

  /** Farbe der Beschriftungen je nach Hintergrund */
  const hell = () => {
    const c = FARBEN[modus].text;
    dBeschr.material.color.setHex(c);
    for (const m of [dLinie, dEnde1, dEnde2]) (m.material as MeshBasicMaterial).color.setHex(c);
    plusMinus[1]!.material.color.setHex(modus === "schema" ? 0x2563eb : 0x60a5fa);
    schema.visible = modus === "schema";
    // Schema: Kugel und Kraftpfeil immer vor den Ladungen der Platten (nie von ihnen überdeckt); der Stativ liegt nur in der Realansicht (Gruppe detail)
    const vorn = modus === "schema";
    detail.visible = !vorn;
    plattenStil();
    lab.setSchema(vorn);
    kantenL.visible = kantenR.visible = vorn;
    slabKanten.visible = vorn;
    // Kugel: Schema rot, Realansicht metallisiert (Graphit); Faden im Schema kräftig, in der Realansicht dünner; Aufhängung: Messingöse statt weißer Kugel
    kugelMat.color.setHex(vorn ? 0xd23b2f : 0x7a828e); kugelMat.metalness = vorn ? 0 : 0.9; kugelMat.roughness = vorn ? 0.4 : 0.24;
    fadenDicke = vorn ? 1 : 0.8;
    aufhaenger.material = vorn ? aufMatSchema : ms.messing;
    aufhaenger.scale.setScalar(vorn ? 1 : 0.6);
    glasFarbe();
    for (const m of [kugel, kraftSchaft, kraftSpitze]) { (m.material as MeshBasicMaterial).depthTest = !vorn; (m.material as MeshBasicMaterial).needsUpdate = true; m.renderOrder = vorn ? 10 : 0; }
    kraftBeschr.renderOrder = 11;
    // Ohne Probeladung gibt es keinen Kraftpfeil und kein „F“ (die Sichtbarkeit wird hier gesetzt, nicht erst beim Zeichnen)
    kraftSchaft.visible = kraftSpitze.visible = kraftBeschr.visible = z.probe && vorn;
    // Farben für Platten- und Dielektrikumkanten, Bezugslinie und Winkel je nach Hintergrund
    kantenMat.color.setHex(vorn ? 0x5b6572 : 0xe8eef6);
    slabKantenMat.color.setHex(vorn ? 0x8a7a30 : 0xf3e7a8);
    schichtMat.color.setHex(vorn ? 0x5b5020 : 0xffffff);
    bogenMat.color.setHex(vorn ? 0x0b6fa8 : 0x38bdf8);
    alphaBeschr.material.color.setHex(vorn ? 0x0b6fa8 : 0x38bdf8);
    lotMat.color.setHex(vorn ? 0x6b7685 : 0x9aa4b2);
    // Gradbogen: im Schema hell (weiß), in der Realansicht grauer Kunststoff; Striche immer dunkel
    gradPlatteMat.color.setHex(vorn ? 0xffffff : 0xb9c6d4);
    winkelZeigen(theta);
  };

  /** Bezugslinie (Lot), Winkelbogen und α nur mit Probeladung und sichtbarem Ausschlag */
  function winkelZeigen(th: number) {
    const an = z.probe && Math.abs(th) > 0.03;
    lot.visible = z.probe;
    bogen.visible = alphaBeschr.visible = an;
    if (!an) return;
    if (Math.abs(th - bogenWinkel) > 0.002) {
      bogenWinkel = th;
      bogen.geometry.dispose();
      bogen.geometry = new RingGeometry(WB_R - 0.0016, WB_R + 0.0016, Math.max(6, Math.ceil(Math.abs(th) * 14)), 1, -Math.PI / 2 + Math.min(0, th), Math.abs(th));
    }
    bogen.position.set(0, FADEN, 0.005);
    // „α“ neben dem Lot, nicht auf dem Faden, nicht auf der Kugel und nicht auf der Skala
    // links vom Lot auf Höhe des Bogens (rechts vom Lot liegt der Gradbogen mit seinen Strichen)
    alphaBeschr.position.set(-Math.sign(th) * 0.0125, FADEN - WB_R, 0.006);
  }

  // ---- Physik des Fadens: festes dt, gedämpftes Pendel um den Ausschlag
  let ziel = 0;
  const l = () => FADEN;
  B.beiSchritt((dt) => {
    if (!z.probe) { theta = 0; omega = 0; return; }
    const tan = kraftProbe(z) / (K.mProbe * K.g);
    ziel = tan;
    const len = l();
    const a = -(K.g / len) * (Math.sin(theta) - tan * Math.cos(theta)) - 8 * omega;
    omega += a * dt; theta += omega * dt;
    const g = abstandVis(z), grenze = Math.asin(Math.min(0.99, (g / 2 - 0.013) / len));
    if (Math.abs(theta) > grenze) { theta = Math.sign(theta) * grenze; omega = 0; }
  });
  B.beiZeichnen(() => {
    // Ohne Probeladung bleibt alles Zubehör (Kraftpfeil, Winkel) unsichtbar: Die Sichtbarkeit setzt hell()
    if (!z.probe) return;
    const len = l(), y0 = FADEN;
    const kx = Math.sin(theta) * len, ky = y0 - Math.cos(theta) * len;
    kugel.position.set(kx, ky, 0);
    // Zylinder vom Aufhängepunkt zur Kugel: Achse y, um z gedreht
    faden.position.set(kx / 2, (y0 + ky) / 2, 0); faden.scale.set(fadenDicke, len, fadenDicke); faden.rotation.z = theta;
    lot.scale.set(1, LOT, 1); lot.position.set(0, y0 - LOT / 2, 0.004);
    winkelZeigen(theta);
    // Kraftpfeil in Schema
    const F = kraftProbe(z);
    // Länge wächst mit F, bleibt aber im Spalt (der Pfeil endet vor der rechten Platte)
    const platz = Math.max(0.02, abstandVis(z) / 2 - 0.012 - kx - 0.014 - 0.016);
    const laenge = Math.min(platz, 0.02 + 0.1 * Math.min(1, F / 8e-4));
    kraftSchaft.scale.set(1, laenge, 1);
    kraftSchaft.position.set(kx + 0.014 + laenge / 2, ky, 0);
    kraftSpitze.position.set(kx + 0.014 + laenge + 0.008, ky, 0);
    kraftBeschr.position.set(kx + 0.014 + laenge / 2, ky + 0.032, 0);
    void ziel;
  });

  aufbau();
  return {
    setZustand(neu) {
      z = normalisiere(neu);
      aufbau();
      const p = posenFuer(z);
      if (p !== posen) { posen = p; B.setzePosen(p, ansicht ?? "aufbau"); }
    },
    setModus(m) { modus = m; B.hintergrund(FARBEN[m].bg); hell(); },
    setAnsicht(id) { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { massGeo.dispose(); massMat.dispose(); massZeiger.geometry.dispose(); (massZeiger.material as MeshBasicMaterial).dispose(); massBrett.geometry.dispose(); (massBrett.material as MeshBasicMaterial).dispose(); for (const t of [...massTexte, netzName, verstName, schalterName, ...(netzText ? [netzText] : []), ...plusMinus, dBeschr, kraftBeschr, alphaBeschr]) { t.material.map?.dispose(); t.material.dispose(); } fadenMat.dispose(); gestellMat.dispose(); gradPlatteMat.dispose(); gradLinienMat.dispose(); gradLinienGeo.dispose(); gradLeitMat.dispose(); gradLeitGeo.dispose(); langGeo.dispose(); langMat.dispose(); gradPlatte.geometry.dispose(); gradHalter.geometry.dispose(); lotMat.dispose(); bogenMat.dispose(); bogen.geometry.dispose(); kantenGeo.dispose(); kantenMat.dispose(); slabKantenMat.dispose(); schichtMat.dispose(); schichten.geometry.dispose(); plattenGeo?.dispose(); slabGeo?.dispose(); kabelWeg(); for (const g of eigene) g.dispose(); kugelMat.dispose(); aufMatSchema.dispose(); B.dispose(); },
  };
};
