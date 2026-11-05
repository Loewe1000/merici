// 3D-Szene des Plattenkondensators (three.js): zwei Metallplatten auf Isolierfüßen, Dielektrikum zum Einschieben, Probekugel am Faden (schwingt zum
// Ausschlag, tan α = q·E/(m·g)). Schema: Ladungen auf den Platten, Feldlinien von Plus nach Minus, Äquipotenzialflächen mit Spannungswerten, Kraftpfeil, Abstand d.
// Die Zeichnung ist nicht maßstäblich: Abstand und Plattengröße sind so gewählt, dass die Probekugel zwischen den Platten sichtbar bleibt.
// Koordinaten in Szeneneinheiten (≈ m): Plattennormale ist x (linke Platte positiv), y nach oben, Blick der Ansicht „Seitenblick“ von +z.
import {
  AmbientLight, BoxGeometry, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, EdgesGeometry, Float32BufferAttribute, Group, InstancedMesh, Line,
  LineBasicMaterial, LineSegments, RingGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, type Sprite,
} from "three";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, feldstaerke, kraftProbe, normalisiere, spannung, type KondZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  // Der Azimut bleibt klein: Aus schrägem Blick verdeckt die vordere Platte die Probekugel im Spalt
  aufbau: { az: 10, el: 16, dist: 1.0, ziel: [0, 0.03, 0] },
  // Seitenansicht (beim Ablesen am Gradbogen „Gradbogen“): von vorn, nah genug, dass Teilung und Zahlen des Gradbogens zu erkennen sind
  messblick: { az: 0, el: 0, dist: 0.5, ziel: [0.01, 0.035, 0] },
  schema: { az: 10, el: 12, dist: 1.45, ziel: [0, 0.14, 0] },
};
const FARBEN = { real: { bg: 0x0b1018, text: 0xffffff }, schema: { bg: 0xf1f4f8, text: 0x1c2733 } };
const MAX_LADUNG = 64;
const RASTER = 8;

const seite = (A: number) => 0.3 * Math.sqrt(A / 0.025);
/** Sichtbarer Plattenabstand (nicht maßstäblich): so weit, dass die Probekugel auch bei 69° Ausschlag noch zwischen den Platten bleibt */
const abstandVis = (d: number) => 0.14 + d * 1000 * 0.005;
/** Länge des Fadens; die Kugel hängt in der Mitte der Platten (Aufhängepunkt auf Höhe `FADEN`) */
const FADEN = 0.06;
const deZahl = (v: number) => String(Math.round(v)).replace("-", "−");

// ---- Gradbogen (Messhilfe): Viertelkreis hinter dem Faden, Null senkrecht unter dem Aufhängepunkt, Ausschlag nach +x. Teilung 1°, lange Striche alle 5° und 10°, Zahlen alle 10°.
// Die Skala sitzt am Rand bei `RAND` knapp innerhalb der Kugelbahn (Kugel: Abstand FADEN vom Aufhängepunkt, Radius 0,011): Der Faden kreuzt die Skala vor der Kugel.
// Striche, Rand und Ziffern (Sieben-Segment-Schrift) sind eine einzige Linien-Geometrie, die Ziffern also keine Schilder: Der Schalter „Beschriftung“ blendet sie nicht aus.
const GRAD = { rand: 0.0485, platte: 0.0615, zahlR: 0.0555, zifferH: 0.0065, zifferB: 0.003, zifferLuecke: 0.001, z: -0.0125 };
/** Segmente a bis g einer Ziffer (oben, oben rechts, unten rechts, unten, unten links, oben links, Mitte) */
const SEGMENTE = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abfgcd"];

/** Alle Linien des Gradbogens als Paare von Endpunkten (x, y, z), relativ zum Aufhängepunkt; z ist die Lage über der Platte */
function gradbogenLinien(): Float32BufferAttribute {
  const v: number[] = [];
  const strich = (x1: number, y1: number, x2: number, y2: number) => v.push(x1, y1, 0, x2, y2, 0);
  const punkt = (r: number, grad: number): [number, number] => [r * Math.sin((grad * Math.PI) / 180), -r * Math.cos((grad * Math.PI) / 180)];
  // Rand der Skala und die Teilstriche nach innen
  for (let g = 0; g < 90; g++) { const [a, b] = punkt(GRAD.rand, g), [c, d] = punkt(GRAD.rand, g + 1); strich(a, b, c, d); }
  for (let g = 0; g <= 90; g++) {
    const l = g % 10 === 0 ? 0.0065 : g % 5 === 0 ? 0.0047 : 0.003;
    const [a, b] = punkt(GRAD.rand, g), [c, d] = punkt(GRAD.rand - l, g);
    strich(a, b, c, d);
  }
  // Ziffern alle 10°, aufrecht, um den Punkt auf dem Radius `zahlR` zentriert
  const { zifferH: h, zifferB: w, zifferLuecke: lu } = GRAD;
  const seg: Record<string, [number, number, number, number]> = {
    a: [0, h, w, h], b: [w, h, w, h / 2], c: [w, h / 2, w, 0], d: [0, 0, w, 0], e: [0, h / 2, 0, 0], f: [0, h, 0, h / 2], g: [0, h / 2, w, h / 2],
  };
  for (let g = 0; g <= 90; g += 10) {
    const ziffern = String(g).split("").map(Number);
    const breite = ziffern.length * w + (ziffern.length - 1) * lu;
    const [cx, cy] = punkt(GRAD.zahlR, g);
    ziffern.forEach((zf, i) => {
      const x0 = cx - breite / 2 + i * (w + lu), y0 = cy - h / 2;
      for (const k of SEGMENTE[zf]!) { const [a, b, c, d] = seg[k]!; strich(x0 + a, y0 + b, x0 + c, y0 + d); }
    });
  }
  return new Float32BufferAttribute(v, 3);
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 1.6], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  let z: KondZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  B.hintergrund(FARBEN[modus].bg);
  scene.add(new AmbientLight(0xffffff, 0.75));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.6, 1, 0.9);
  scene.add(sonne);

  const metall = new MeshStandardMaterial({ color: 0xaab2bd, metalness: 0.6, roughness: 0.38 });
  const dunkel = new MeshStandardMaterial({ color: 0x2a2f36, metalness: 0.1, roughness: 0.8 });
  const einheit = new BoxGeometry(1, 1, 1);

  // ---- Platten, Füße, Polklemmen
  const platteL = new Mesh(einheit, metall), platteR = new Mesh(einheit, metall);
  const fussL = new Mesh(einheit, dunkel), fussR = new Mesh(einheit, dunkel);
  const klemmeL = new Mesh(new CylinderGeometry(0.012, 0.012, 0.035, 14), new MeshStandardMaterial({ color: 0xd23b2f }));
  const klemmeR = new Mesh(new CylinderGeometry(0.012, 0.012, 0.035, 14), new MeshStandardMaterial({ color: 0x2563eb }));
  scene.add(platteL, platteR, fussL, fussR, klemmeL, klemmeR);
  // Helle Kanten: Die Platten bleiben auch hinter dem durchsichtigen Dielektrikum als Platten erkennbar
  const kantenGeo = new EdgesGeometry(einheit);
  const kantenMat = new LineBasicMaterial({ color: 0xe8eef6 });
  platteL.add(new LineSegments(kantenGeo, kantenMat));
  platteR.add(new LineSegments(kantenGeo, kantenMat));
  const slabKantenMat = new LineBasicMaterial({ color: 0xe8d27a });

  // ---- Dielektrikum
  const slabMat = new MeshStandardMaterial({ color: 0xe8d27a, transparent: true, opacity: 0.32, depthWrite: false });
  const slab = new Mesh(einheit, slabMat);
  slab.add(new LineSegments(kantenGeo, slabKantenMat));
  slab.renderOrder = 4;
  scene.add(slab);

  // ---- Probekugel am Faden
  const kugel = new Mesh(new SphereGeometry(0.011, 20, 14), new MeshStandardMaterial({ color: 0xd23b2f, roughness: 0.4 }));
  // Faden hell und leuchtend (gut zu sehen, gut ablesbar), Gestell dunkel und dünn: Beide sind nicht zu verwechseln
  const fadenMat = new MeshStandardMaterial({ color: 0xffc83d, emissive: 0x6b4a00, roughness: 0.5 });
  const faden = new Mesh(new CylinderGeometry(0.0024, 0.0024, 1, 8), fadenMat);
  const gestellMat = new MeshStandardMaterial({ color: 0x3a424c, metalness: 0.2, roughness: 0.7 });
  const gestell = new Mesh(new CylinderGeometry(0.0015, 0.0015, 1, 8), gestellMat);
  const aufhaenger = new Mesh(new SphereGeometry(0.006, 12, 10), new MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.4 }));
  scene.add(kugel, faden, gestell, aufhaenger);
  // Gradbogen: Platte (Viertelkreis, hinter dem Faden), Teilung und Ziffern als eine Linien-Geometrie, kleiner Halter zum Gestell
  const gradPlatteMat = new MeshStandardMaterial({ color: 0xb9c6d4, roughness: 0.55, metalness: 0.05, side: DoubleSide });
  const gradLinienMat = new LineBasicMaterial({ color: 0x14202c });
  const gradLinienGeo = new BufferGeometry();
  gradLinienGeo.setAttribute("position", gradbogenLinien());
  const gradPlatte = new Mesh(new CircleGeometry(GRAD.platte, 36, -Math.PI / 2, Math.PI / 2), gradPlatteMat);
  const gradLinien = new LineSegments(gradLinienGeo, gradLinienMat);
  gradLinien.position.z = 0.0004;
  const gradHalter = new Mesh(new CylinderGeometry(0.0022, 0.0022, 0.0125 - 0.006, 10), gestellMat);
  gradHalter.rotation.x = Math.PI / 2;
  gradHalter.position.set(0, 0, -(0.006 + 0.0125) / 2);
  const grad = new Group();
  grad.add(gradPlatte, gradLinien, gradHalter);
  grad.position.set(0, FADEN, GRAD.z);
  scene.add(grad);
  // Winkel α: senkrechte Bezugslinie, Bogen vom Lot zum Faden, Beschriftung
  const lotMat = new MeshBasicMaterial({ color: 0x9aa4b2 });
  const lot = new Mesh(new CylinderGeometry(0.0009, 0.0009, 1, 6), lotMat);
  const bogenMat = new MeshBasicMaterial({ color: 0x38bdf8, side: DoubleSide });
  const bogen = new Mesh(new RingGeometry(0.0285, 0.0315, 24, 1, 0, 0.1), bogenMat);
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
  const linienMat = new LineBasicMaterial({ color: 0xe0a21b, transparent: true });
  const feldLinien = new Group();
  const feldPfeile = new Group();
  const FL: [number, number][] = [];
  for (const a of [-0.375, -0.125, 0.125, 0.375]) for (const b of [-0.375, -0.125, 0.125, 0.375]) FL.push([a, b]);
  const linGeo = new BufferGeometry();
  linGeo.setAttribute("position", new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0], 3));
  const kegelGeo = new ConeGeometry(0.007, 0.022, 10);
  const kegelMat = new MeshBasicMaterial({ color: 0xe0a21b, transparent: true });
  for (let k = 0; k < FL.length; k++) {
    feldLinien.add(new Line(linGeo, linienMat));
    const kegel = new Mesh(kegelGeo, kegelMat);
    kegel.rotation.z = -Math.PI / 2;
    feldPfeile.add(kegel);
  }
  schema.add(feldLinien, feldPfeile);

  // ---- Schema: Äquipotenzialflächen
  const ebenen = [1, 2, 3].map((k) => {
    const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: new Color(0xe06060).lerp(new Color(0x6080e0), k / 4), transparent: true, opacity: 0.1, side: DoubleSide, depthWrite: false }));
    m.rotation.y = Math.PI / 2;
    m.renderOrder = 3;
    schema.add(m);
    return m;
  });
  let ebenenText: Sprite[] = [];
  let leitLinien: Mesh[] = [];
  const leitMat = new MeshBasicMaterial({ color: 0x1c2733, transparent: true, opacity: 0.45 });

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

  const aufbau = () => {
    const s = seite(z.A), g = abstandVis(z.d), dick = 0.008;
    const xL = -(g / 2 + dick / 2), xR = g / 2 + dick / 2;
    platteL.scale.set(dick, s, s); platteL.position.set(xL, 0, 0);
    platteR.scale.set(dick, s, s); platteR.position.set(xR, 0, 0);
    fussL.scale.set(0.05, 0.04, 0.09); fussL.position.set(xL, -s / 2 - 0.02, 0);
    fussR.scale.set(0.05, 0.04, 0.09); fussR.position.set(xR, -s / 2 - 0.02, 0);
    klemmeL.position.set(xL, s / 2 + 0.0175, s * 0.35); klemmeR.position.set(xR, s / 2 + 0.0175, s * 0.35);
    // Mit Probekugel sind die Platten leicht durchsichtig: Die Kugel bleibt auch bei großem Ausschlag nahe einer Platte zu sehen
    metall.transparent = z.probe; metall.opacity = z.probe ? 0.6 : 1; metall.needsUpdate = true;
    // Dielektrikum
    // Das Dielektrikum füllt den Spalt und wird von vorn (+z) eingeschoben: Es deckt den Anteil `einschub` der Plattenfläche, bei 0 % ist es nicht im Bild
    const breite = z.einschub * s;
    slab.visible = z.eps !== 1 && z.einschub > 0.001;
    slab.scale.set(Math.max(0.001, g - 0.001), s, Math.max(0.001, breite));
    slab.position.set(0, 0, s / 2 - breite / 2);
    slabMat.color.setHex(z.eps === 2.3 ? 0xe8d27a : z.eps === 3.4 ? 0xc79be0 : 0x9fd8e8);
    // Gestell für den Faden
    const y0 = FADEN;
    const hoch = s / 2 + 0.07 - y0;
    gestell.scale.set(1, hoch, 1); gestell.position.set(0, y0 + hoch / 2, 0);
    kugel.visible = faden.visible = aufhaenger.visible = grad.visible = z.probe;
    aufhaenger.position.set(0, y0, 0);
    // Schema
    const n = Math.max(6, Math.min(MAX_LADUNG, Math.round(6 + 12 * Math.log10(1 + z.Q * 1e9))));
    plusMesh.count = minusMesh.count = n;
    for (let k = 0; k < n; k++) {
      const [a, b] = raster[k]!;
      mat4.makeTranslation(-g / 2 + 0.002, a * s * 0.9, b * s * 0.9); plusMesh.setMatrixAt(k, mat4);
      mat4.makeTranslation(g / 2 - 0.002, a * s * 0.9, b * s * 0.9); minusMesh.setMatrixAt(k, mat4);
    }
    plusMesh.instanceMatrix.needsUpdate = minusMesh.instanceMatrix.needsUpdate = true;
    const E = feldstaerke(z);
    linienMat.opacity = kegelMat.opacity = 0.4 + 0.6 * Math.min(1, E / 2e5);
    FL.forEach(([a, b], k) => {
      const l = feldLinien.children[k]!, p = feldPfeile.children[k]!;
      l.position.set(0, a * s, b * s); l.scale.set(g - 0.004, 1, 1);
      p.position.set(0, a * s, b * s);
    });
    const U = spannung(z);
    ebenen.forEach((m, k) => { m.position.x = -g / 2 + ((k + 1) * g) / 4; m.scale.set(s * 0.92, s * 0.92, 1); });
    for (const t of ebenenText) { schema.remove(t); t.material.map?.dispose(); t.material.dispose(); }
    for (const l of leitLinien) schema.remove(l);
    leitLinien = [];
    // Potenzialwerte über den Platten: treppenförmig (links die höchste Stufe), Text rechts vom Strich zur Fläche: kein Strich läuft durch einen Text
    ebenenText = [1, 2, 3].map((k) => {
      const x = -g / 2 + (k * g) / 4, hoeh = s / 2 + 0.055 + (3 - k) * 0.04;
      const t = beschr([{ text: "φ", kursiv: true }, { text: ` = ${deZahl(U * (1 - k / 4))} V` }], 0.024, 0x1c2733, true);
      t.position.set(x + t.scale.x / 2 + 0.004, hoeh + 0.012, s * 0.3);
      schema.add(t);
      const strich = new Mesh(new CylinderGeometry(0.0012, 0.0012, hoeh - s * 0.46, 6), leitMat);
      strich.position.set(x, (hoeh + s * 0.46) / 2 - 0.004, s * 0.3);
      schema.add(strich);
      leitLinien.push(strich);
      return t;
    });
    // Anschlüsse: + an der linken (roten), − an der rechten (blauen) Klemme
    plusMinus[0]!.position.set(xL - 0.035, s / 2 + 0.0175, s * 0.35); plusMinus[1]!.position.set(xR + 0.035, s / 2 + 0.0175, s * 0.35);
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
    for (const t of ebenenText) t.material.color.setHex(c);
    dBeschr.material.color.setHex(c);
    for (const m of [dLinie, dEnde1, dEnde2]) (m.material as MeshBasicMaterial).color.setHex(c);
    leitMat.color.setHex(c);
    plusMinus[1]!.material.color.setHex(modus === "schema" ? 0x2563eb : 0x60a5fa);
    schema.visible = modus === "schema";
    // Schema: Kugel und Kraftpfeil immer vor den Ladungen der Platten (nie von ihnen überdeckt); der Gestellstab kreuzt die Potenzialwerte nicht
    const vorn = modus === "schema";
    for (const m of [kugel, kraftSchaft, kraftSpitze]) { (m.material as MeshBasicMaterial).depthTest = !vorn; (m.material as MeshBasicMaterial).needsUpdate = true; m.renderOrder = vorn ? 10 : 0; }
    kraftBeschr.renderOrder = 11;
    gestell.visible = z.probe && !vorn;
    // Ohne Probeladung gibt es keinen Kraftpfeil und kein „F“ (die Sichtbarkeit wird hier gesetzt, nicht erst beim Zeichnen)
    kraftSchaft.visible = kraftSpitze.visible = kraftBeschr.visible = z.probe && vorn;
    // Farben für Platten- und Dielektrikumkanten, Bezugslinie und Winkel je nach Hintergrund
    kantenMat.color.setHex(vorn ? 0x5b6572 : 0xe8eef6);
    slabKantenMat.color.setHex(vorn ? 0x8a7a30 : 0xf3e7a8);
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
      bogen.geometry = new RingGeometry(0.0285, 0.0315, Math.max(6, Math.ceil(Math.abs(th) * 14)), 1, -Math.PI / 2 + Math.min(0, th), Math.abs(th));
    }
    bogen.position.set(0, FADEN, 0.005);
    // „α“ neben dem Lot, nicht auf dem Faden, nicht auf der Kugel und nicht auf der Skala
    // links vom Lot auf Höhe des Bogens (rechts vom Lot liegt der Gradbogen mit seinen Strichen)
    alphaBeschr.position.set(-Math.sign(th) * 0.011, FADEN - 0.03, 0.006);
  }

  // ---- Physik des Fadens: festes dt, gedämpftes Pendel um den Ausschlag
  let ziel = 0;
  const l = () => FADEN;
  B.beiSchritt((dt) => {
    const tan = kraftProbe(z) / (K.mProbe * K.g);
    ziel = tan;
    const len = l();
    const a = -(K.g / len) * (Math.sin(theta) - tan * Math.cos(theta)) - 8 * omega;
    omega += a * dt; theta += omega * dt;
    const g = abstandVis(z.d), grenze = Math.asin(Math.min(0.99, (g / 2 - 0.013) / len));
    if (Math.abs(theta) > grenze) { theta = Math.sign(theta) * grenze; omega = 0; }
  });
  B.beiZeichnen(() => {
    // Ohne Probeladung bleibt alles Zubehör (Kraftpfeil, Winkel) unsichtbar: Die Sichtbarkeit setzt hell()
    if (!z.probe) return;
    const len = l(), y0 = FADEN;
    const kx = Math.sin(theta) * len, ky = y0 - Math.cos(theta) * len;
    kugel.position.set(kx, ky, 0);
    // Zylinder vom Aufhängepunkt zur Kugel: Achse y, um z gedreht
    faden.position.set(kx / 2, (y0 + ky) / 2, 0); faden.scale.set(1, len, 1); faden.rotation.z = theta;
    lot.scale.set(1, len, 1); lot.position.set(0, y0 - len / 2, 0.004);
    winkelZeigen(theta);
    // Kraftpfeil in Schema
    const F = kraftProbe(z);
    // Länge wächst mit F, bleibt aber im Spalt (der Pfeil endet vor der rechten Platte)
    const platz = Math.max(0.02, abstandVis(z.d) / 2 - 0.012 - kx - 0.014 - 0.016);
    const laenge = Math.min(platz, 0.02 + 0.1 * Math.min(1, F / 3e-3));
    kraftSchaft.scale.set(1, laenge, 1);
    kraftSchaft.position.set(kx + 0.014 + laenge / 2, ky, 0);
    kraftSpitze.position.set(kx + 0.014 + laenge + 0.008, ky, 0);
    kraftBeschr.position.set(kx + 0.014 + laenge / 2, ky + 0.032, 0);
    void ziel;
  });

  aufbau();
  return {
    setZustand(neu) { z = normalisiere(neu); aufbau(); },
    setModus(m) { modus = m; B.hintergrund(FARBEN[m].bg); hell(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { for (const t of [...ebenenText, ...plusMinus, dBeschr, kraftBeschr, alphaBeschr]) { t.material.map?.dispose(); t.material.dispose(); } fadenMat.dispose(); gestellMat.dispose(); gradPlatteMat.dispose(); gradLinienMat.dispose(); gradLinienGeo.dispose(); gradPlatte.geometry.dispose(); gradHalter.geometry.dispose(); lotMat.dispose(); bogenMat.dispose(); bogen.geometry.dispose(); kantenGeo.dispose(); kantenMat.dispose(); slabKantenMat.dispose(); B.dispose(); },
  };
};
