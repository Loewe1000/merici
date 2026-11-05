// 3D-Szene der Induktion (three.js), vier Aufbauten, je nach Versuch umgeschaltet: (0) Leiterschleife wird zwischen Polschuhen in ein begrenztes Feld gezogen,
// (1) lange Feldspule mit Induktionsspule, (2) Spule dreht sich zwischen zwei Magneten (Generator), (3) Thomson-Ring auf dem Eisenkern.
// Die Bewegung kommt aus den geschlossenen Funktionen von physik.ts, abgelesen an der Uhr der Simulation (opts.uhr): Szene und Diagramme laufen im Gleichschritt.
// Immer sichtbar: Pole mit N und S, Feldtönung und Feldpfeile (mehr Pfeile und kräftigere Tönung bei größerem B), Spulenringe passend zur Windungszahl,
// Beschriftungen der Bauteile. Schema: Fläche im Feld, Geschwindigkeit, Normalenvektor der Spule, Ringstrom und Kraft. Koordinaten in m: y nach oben.
import {
  AmbientLight, BoxGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  SphereGeometry, TorusGeometry, Vector3, type Sprite,
} from "three";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { MU0 } from "../kern/schaltung";
import { K, eintauchlaenge, feldSpule, normalisiere, omega, ringHoehe, stromFeld, vorderkante, type InduktionZustand } from "./physik";

const POSEN: Record<number, Record<string, Pose>> = {
  0: { aufbau: { az: 28, el: 30, dist: 0.5, ziel: [0.06, -0.005, 0] }, draufsicht: { az: 0, el: 84, dist: 0.4, ziel: [0.07, 0, 0] }, schema: { az: 20, el: 40, dist: 0.56, ziel: [0.06, -0.005, 0] } },
  1: { aufbau: { az: 30, el: 22, dist: 0.6, ziel: [0, 0, 0] }, draufsicht: { az: 0, el: 62, dist: 0.6, ziel: [0, 0, 0.01] }, schema: { az: 40, el: 35, dist: 0.62, ziel: [0, 0, 0] } },
  2: { aufbau: { az: 35, el: 24, dist: 0.5, ziel: [0, 0.01, 0] }, draufsicht: { az: 0, el: 85, dist: 0.42, ziel: [0, 0, 0] }, schema: { az: 25, el: 40, dist: 0.58, ziel: [0, 0.03, 0] } },
  3: { aufbau: { az: 30, el: 18, dist: 0.7, ziel: [0, 0.15, 0] }, draufsicht: { az: 0, el: 5, dist: 0.5, ziel: [0, 0.15, 0] }, schema: { az: 30, el: 20, dist: 0.66, ziel: [0, 0.15, 0] } },
};
const FARBEN = { real: { bg: 0x0b1018, text: 0xffffff }, schema: { bg: 0xf1f4f8, text: 0x1c2733 } };
const UP = new Vector3(0, 1, 0);
/** Farbe einer Beschriftung auf dunklem Grund (Realansicht), wenn sie im Schema die dunklere Farbe hat */
const AUF_DUNKEL: Record<number, number> = { 0x1c2733: 0xffffff, 0x2563eb: 0x86b4ff, 0xd23b2f: 0xff8f86, 0x138a5c: 0x52d9a0, 0xd97706: 0xffb752 };
const FELD_SCHEMA = 0x2563eb, FELD_REAL = 0x86b4ff;
const klemme = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Zahl der gezeichneten Spulenringe der Induktionsspule (Versuch 1) und der Generatorspule (Versuch 2) je Windungszahl: mehr Windungen, mehr Ringe */
const ringeInduktion = (n: number) => (n <= 100 ? 3 : n <= 200 ? 5 : n <= 500 ? 8 : 12);
const ringeGenerator = (n: number) => 2 * (1 + Math.round(Math.log2(n / 50)));

/** Pfeil: Schaft und Spitze, mit Lage und Richtung setzbar */
class Pfeil {
  readonly gruppe = new Group();
  private readonly schaft: Mesh;
  private readonly spitze: Mesh;
  constructor(farbe: number, dicke = 0.0028) {
    const m = new MeshBasicMaterial({ color: farbe });
    this.schaft = new Mesh(new CylinderGeometry(dicke, dicke, 1, 8), m);
    this.spitze = new Mesh(new ConeGeometry(dicke * 3, dicke * 8, 10), m);
    this.gruppe.add(this.schaft, this.spitze);
  }
  /** halb durchsichtig: dichte Feldpfeile verdecken dahinter liegende Teile nicht */
  durchsichtig(o: number) { const m = this.schaft.material as MeshBasicMaterial; m.transparent = true; m.opacity = o; m.depthWrite = false; }
  faerbe(farbe: number) { ((this.schaft.material) as MeshBasicMaterial).color.setHex(farbe); }
  setze(von: Vector3, richtung: Vector3, laenge: number) {
    const l = Math.max(1e-4, laenge);
    this.gruppe.position.copy(von);
    this.gruppe.quaternion.setFromUnitVectors(UP, richtung.clone().normalize());
    this.schaft.scale.y = l; this.schaft.position.y = l / 2;
    this.spitze.position.y = l + (this.spitze.geometry as ConeGeometry).parameters.height / 2;
  }
}


export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: InduktionZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const poseTabelle: Record<string, Pose> = { ...POSEN[z.versuch === 4 ? 0 : z.versuch]! };
  let ansichtId = opts.ansicht;
  const B = baueBuehne(host, { label: opts.label, poses: poseTabelle, start: ansichtId, zoom: [0.2, 1.5], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(FARBEN[modus].bg);
  scene.add(new AmbientLight(0xffffff, 0.75));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.5, 1, 0.8);
  scene.add(sonne);
  const uhr = opts.uhr;

  const stahl = new MeshStandardMaterial({ color: 0x9aa3ae, metalness: 0.6, roughness: 0.4 });
  const dunkel = new MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.8 });
  const kupfer = new MeshStandardMaterial({ color: 0xb86b2e, metalness: 0.5, roughness: 0.4 });
  const nord = new MeshStandardMaterial({ color: 0xd23b2f, roughness: 0.5 });
  const sued = new MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 });
  const einheit = new BoxGeometry(1, 1, 1);
  const kasten = (w: number, h: number, d: number, mat: MeshStandardMaterial, x = 0, y = 0, zz = 0): Mesh => { const m = new Mesh(einheit, mat); m.scale.set(w, h, d); m.position.set(x, y, zz); return m; };

  // Beschriftungen: im Schema dunkel, in der Realansicht hell; `fest` (Pol-Buchstaben) bleiben weiß
  const etiketten: { s: Sprite; schema: number; real: number }[] = [];
  function beschr(teile: TextTeil[], h: number, farbe = 0x1c2733, fest = false): Sprite {
    const s = beschriftung(teile, h);
    etiketten.push({ s, schema: farbe, real: fest ? farbe : AUF_DUNKEL[farbe] ?? 0xffffff });
    s.material.color.setHex(modus === "real" ? etiketten[etiketten.length - 1]!.real : farbe);
    return s;
  }
  function entferne(s: Sprite | null) {
    if (!s) return;
    const i = etiketten.findIndex((e) => e.s === s);
    if (i >= 0) etiketten.splice(i, 1);
    s.parent?.remove(s);
    s.material.map?.dispose();
    s.material.dispose();
  }
  const mitN = (text: string, n: number): TextTeil[] => [{ text: `${text}, ` }, { text: "N", kursiv: true }, { text: ` = ${n}` }];

  // =================== Versuch 0: Leiterschleife im Feld ===================
  const g0 = new Group();
  const poleBreite = 0.1, poleDick = 0.03, poleY = 0.075;
  // der obere Pol wird in der Draufsicht durchsichtig, damit die Schleife im Feld zu sehen ist
  const nordOben = new MeshStandardMaterial({ color: 0xd23b2f, roughness: 0.5 });
  g0.add(kasten(K.feldLaenge, poleDick, poleBreite, nordOben, K.feldLaenge / 2, poleY), kasten(K.feldLaenge, poleDick, poleBreite, sued, K.feldLaenge / 2, -poleY), kasten(K.feldLaenge, 0.18, 0.012, stahl, K.feldLaenge / 2, 0, -0.056));
  g0.add(kasten(0.5, 0.01, 0.14, dunkel, 0.08, -0.105, 0));
  const poleN0 = beschr([{ text: "N" }], 0.02, 0xffffff, true), poleS0 = beschr([{ text: "S" }], 0.02, 0xffffff, true);
  poleN0.position.set(K.feldLaenge - 0.018, poleY, poleBreite / 2 + 0.004); poleS0.position.set(K.feldLaenge - 0.018, -poleY, poleBreite / 2 + 0.004);
  const polDruf = beschr([{ text: "oben N, unten S" }], 0.016);
  polDruf.position.set(K.feldLaenge / 2, 0, 0.075);
  g0.add(poleN0, poleS0, polDruf);
  const feldText0 = beschr([{ text: "B", kursiv: true }, { text: ": Feld von N nach S" }], 0.014, 0x2563eb);
  feldText0.position.set(K.feldLaenge / 2, 0.118, 0);
  g0.add(feldText0);
  // Feldbereich: Tönung und Pfeile wachsen mit B
  const feldMat0 = new MeshBasicMaterial({ color: FELD_SCHEMA, transparent: true, opacity: 0.1, depthWrite: false });
  const feldBox0 = new Mesh(einheit, feldMat0);
  feldBox0.scale.set(K.feldLaenge, 2 * (poleY - poleDick / 2), poleBreite); feldBox0.position.set(K.feldLaenge / 2, 0, 0);
  g0.add(feldBox0);
  const feldPfeile0: Pfeil[] = [];
  const ZEILEN0 = [-0.04, -0.0125, 0.0125, 0.04];
  for (let k = 0; k < 40; k++) {
    const idx = (k * 17) % 40, i = idx % 10, j = Math.floor(idx / 10);
    const p = new Pfeil(FELD_SCHEMA, 0.0014);
    p.setze(new Vector3(0.009 + i * 0.0113, poleY - poleDick / 2, ZEILEN0[j]!), new Vector3(0, -1, 0), 0.105);
    p.durchsichtig(0.6);
    g0.add(p.gruppe); feldPfeile0.push(p);
  }
  const schleife = new Group();
  const rahmen = new Group();
  schleife.add(rahmen);
  let etSchleife: Sprite | null = null;
  const baueRahmen = () => {
    rahmen.clear();
    const dick = 0.004;
    for (let k = 0; k < z.N; k++) {
      const y = (k - (z.N - 1) / 2) * 0.0032;
      rahmen.add(kasten(K.a, dick, dick, kupfer, 0, y, K.b / 2), kasten(K.a, dick, dick, kupfer, 0, y, -K.b / 2), kasten(dick, dick, K.b, kupfer, K.a / 2, y, 0), kasten(dick, dick, K.b, kupfer, -K.a / 2, y, 0));
    }
    rahmen.add(kasten(0.12, 0.004, 0.004, stahl, -K.a / 2 - 0.06, 0, 0));
    entferne(etSchleife);
    etSchleife = beschr(mitN("Schleife", z.N), 0.014);
    // zwischen Schleife (bis b/2) und Unterkante des oberen Pols, damit es beim Durchlauf nicht über dem Pol-„N“ liegt
    etSchleife.position.set(-K.a / 2 - 0.07, 0.042, 0);
    schleife.add(etSchleife);
  };
  g0.add(schleife);
  const flaeche = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: 0x138a5c, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false }));
  flaeche.rotation.x = -Math.PI / 2;
  flaeche.position.y = 0.003;
  g0.add(flaeche);
  const schema0 = new Group();
  const vPfeil = new Pfeil(0xd23b2f, 0.0025);
  schema0.add(vPfeil.gruppe);
  const bV = beschr([{ text: "v", kursiv: true }], 0.03, 0xd23b2f), bA = beschr([{ text: "A", kursiv: true }], 0.03, 0x138a5c);
  schema0.add(bV, bA);
  g0.add(schema0);
  scene.add(g0);

  // =================== Versuch 1: Feldspule und Induktionsspule ===================
  const g1 = new Group();
  // die große Feldspule ist durchsichtig, damit die kleine Induktionsspule darin zu sehen ist
  const ringGeo = new TorusGeometry(0.045, 0.0026, 6, 32);
  const feldMat = new MeshStandardMaterial({ color: 0xb86b2e, metalness: 0.5, roughness: 0.4, emissive: 0xff7a1a, emissiveIntensity: 0, transparent: true, opacity: 0.6, depthWrite: false });
  for (let k = 0; k < 40; k++) { const r = new Mesh(ringGeo, feldMat); r.rotation.y = Math.PI / 2; r.position.x = -0.15 + (k + 0.5) * (0.3 / 40); g1.add(r); }
  const innen = new Group();
  g1.add(innen);
  const innenGeo = new TorusGeometry(0.025, 0.003, 8, 28);
  const innenMat = new MeshStandardMaterial({ color: 0x1f9d6b, roughness: 0.45, metalness: 0.2 });
  let etInnen: Sprite | null = null;
  const baueInnen = () => {
    innen.clear();
    const n = ringeInduktion(z.Ni);
    for (let k = 0; k < n; k++) { const r = new Mesh(innenGeo, innenMat); r.rotation.y = Math.PI / 2; r.position.x = (k - (n - 1) / 2) * 0.0042; innen.add(r); }
    entferne(etInnen);
    etInnen = beschr(mitN("Induktionsspule", z.Ni), 0.015, 0x138a5c);
    etInnen.position.set(0.045, ansichtId === "draufsicht" ? 0.03 : 0.075, ansichtId === "draufsicht" ? -0.075 : 0);
    g1.add(etInnen);
  };
  g1.add(kasten(0.34, 0.012, 0.12, dunkel, 0, -0.058, 0));
  const etFeldSpule = beschr([{ text: "Feldspule" }], 0.015);
  etFeldSpule.position.set(-0.115, 0.075, 0);
  g1.add(etFeldSpule);
  const schema1 = new Group();
  const feldPfeile1: Pfeil[] = [];
  for (let k = 0; k < 6; k++) { const p = new Pfeil(0x2563eb, 0.002); schema1.add(p.gruppe); feldPfeile1.push(p); }
  const bB1 = beschr([{ text: "B", kursiv: true }], 0.035, 0x2563eb); bB1.position.set(0.175, 0, 0); schema1.add(bB1);
  g1.add(schema1);
  scene.add(g1);

  // =================== Versuch 2: Generator ===================
  const g2 = new Group();
  g2.add(kasten(0.05, 0.1, 0.1, nord, -0.1, 0, 0), kasten(0.05, 0.1, 0.1, sued, 0.1, 0, 0), kasten(0.32, 0.012, 0.16, dunkel, 0, -0.08, 0), kasten(0.012, 0.1, 0.1, stahl, -0.131, 0, 0), kasten(0.012, 0.1, 0.1, stahl, 0.131, 0, 0), kasten(0.274, 0.1, 0.012, stahl, 0, 0, -0.056));
  const poleN2 = beschr([{ text: "N" }], 0.026, 0xffffff, true), poleS2 = beschr([{ text: "S" }], 0.026, 0xffffff, true);
  poleN2.position.set(-0.1, 0, 0.056); poleS2.position.set(0.1, 0, 0.056);
  g2.add(poleN2, poleS2);
  const feldMat2 = new MeshBasicMaterial({ color: FELD_SCHEMA, transparent: true, opacity: 0.1, depthWrite: false });
  const feldBox2 = new Mesh(einheit, feldMat2);
  feldBox2.scale.set(0.15, 0.1, 0.1); g2.add(feldBox2);
  const feldPfeile2: Pfeil[] = [];
  for (let k = 0; k < 25; k++) {
    const idx = (k * 7) % 25, i = idx % 5, j = Math.floor(idx / 5);
    const p = new Pfeil(FELD_SCHEMA, 0.0014);
    p.setze(new Vector3(-0.075, (i - 2) * 0.02, (j - 2) * 0.02), new Vector3(1, 0, 0), 0.13);
    p.durchsichtig(0.6);
    g2.add(p.gruppe); feldPfeile2.push(p);
  }
  const feldText2 = beschr([{ text: "B", kursiv: true }, { text: ": Feld von N nach S" }], 0.014, 0x2563eb);
  feldText2.position.set(0, -0.116, 0.07); // unter dem Sockel: frei von Feldpfeilen, Magneten und anderen Beschriftungen
  g2.add(feldText2);
  const dreh = new Group();
  const spulenRahmen = new Group();
  dreh.add(spulenRahmen);
  const achse = new Mesh(new CylinderGeometry(0.003, 0.003, 0.2, 10), stahl);
  dreh.add(achse);
  let etSpule: Sprite | null = null;
  // Von oben läge die Beschriftung über der Achse mitten auf der Spule: dann rückt sie hinter die Spule (im Bild nach oben)
  const etSpuleSetzen = () => { if (etSpule) etSpule.position.set(0, ansichtId === "draufsicht" ? 0.03 : 0.125, ansichtId === "draufsicht" ? -0.08 : 0); };
  const baueSpule = () => {
    spulenRahmen.clear();
    const n = ringeGenerator(z.Ng), dick = 0.003;
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * 0.0035;
      spulenRahmen.add(kasten(dick, dick, 0.06, kupfer, x, 0.02, 0), kasten(dick, dick, 0.06, kupfer, x, -0.02, 0), kasten(dick, 0.04, dick, kupfer, x, 0, 0.03), kasten(dick, 0.04, dick, kupfer, x, 0, -0.03));
    }
    entferne(etSpule);
    etSpule = beschr(mitN("Drehspule", z.Ng), 0.014);
    etSpuleSetzen();
    g2.add(etSpule);
  };
  g2.add(dreh);
  const schema2 = new Group();
  const nPfeil = new Pfeil(0x138a5c, 0.0028);
  schema2.add(nPfeil.gruppe);
  const bN = beschr([{ text: "n", kursiv: true }], 0.03, 0x138a5c);
  schema2.add(bN);
  g2.add(schema2);
  scene.add(g2);

  // =================== Versuch 3: Thomson-Ring ===================
  const g3 = new Group();
  const spuleMat3 = new MeshStandardMaterial({ color: 0xb86b2e, metalness: 0.5, roughness: 0.4, emissive: 0xff7a1a, emissiveIntensity: 0 });
  const spule3 = new Mesh(new CylinderGeometry(0.04, 0.04, 0.09, 32), spuleMat3);
  spule3.position.y = 0.06;
  const kern3 = new Mesh(new CylinderGeometry(0.011, 0.011, 0.27, 16), stahl);
  kern3.position.y = 0.15;
  const lampe = new Mesh(new SphereGeometry(0.012, 12, 10), new MeshStandardMaterial({ color: 0x555555, emissive: 0xffc83d, emissiveIntensity: 0 }));
  lampe.position.set(0.06, 0.03, 0.04);
  g3.add(kasten(0.14, 0.03, 0.14, dunkel, 0, 0.015, 0), spule3, kern3, lampe);
  const ringMat = new MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.8, roughness: 0.3 });
  const ringZu = new Mesh(new TorusGeometry(0.025, 0.0055, 12, 36), ringMat);
  // der aufgeschnittene Ring: Lücke deutlich, zur Kamera (rechts vorn) gedreht
  const ringAuf = new Mesh(new TorusGeometry(0.025, 0.0055, 12, 36, Math.PI * 2 - 0.8), ringMat);
  for (const r of [ringZu, ringAuf]) { r.rotation.x = Math.PI / 2; }
  ringAuf.rotation.z = 1.45;
  const ringHalter = new Group();
  ringHalter.add(ringZu, ringAuf);
  const etRingZu = beschr([{ text: "Ring" }], 0.016), etRingAuf = beschr([{ text: "Ring" }], 0.016);
  etRingZu.position.set(-0.075, 0.012, 0); etRingAuf.position.set(-0.075, 0.012, 0);
  ringHalter.add(etRingZu, etRingAuf);
  const yRuhe = 0.105 + 0.0055 + 0.001;
  g3.add(ringHalter);
  const etSpule3 = beschr([{ text: "Spule" }], 0.016), etKern3 = beschr([{ text: "Eisenkern" }], 0.016);
  etSpule3.position.set(-0.075, 0.06, 0); etKern3.position.set(-0.085, 0.255, 0);
  g3.add(etSpule3, etKern3);
  const schema3 = new Group();
  const kraft3 = new Pfeil(0x138a5c, 0.0028);
  const feld3: Pfeil[] = [];
  for (const y of [0.13, 0.19, 0.25]) { const p = new Pfeil(0x2563eb, 0.0016); p.setze(new Vector3(0.016, y, 0), new Vector3(0, 1, 0), 0.04); schema3.add(p.gruppe); feld3.push(p); }
  const stromPfeile: Pfeil[] = [];
  for (let k = 0; k < 4; k++) { const p = new Pfeil(0xd97706, 0.0022); schema3.add(p.gruppe); stromPfeile.push(p); }
  const bF = beschr([{ text: "F", kursiv: true }], 0.03, 0x138a5c), bBr = beschr([{ text: "B", kursiv: true }], 0.03, 0x2563eb), bI = beschr([{ text: "I", kursiv: true }, { text: "Ring", tief: true }], 0.03, 0xd97706);
  schema3.add(kraft3.gruppe, bF, bBr, bI);
  g3.add(schema3);
  scene.add(g3);

  // =================== Aktualisieren ===================
  const alle = [g0, g1, g2, g3];
  /** Feld in der Szene: je größer B, desto mehr Pfeile und desto kräftiger die Tönung (der unbekannte Magnet X zeigt eine feste, neutrale Dichte) */
  const aktualisiereFeld = () => {
    const b = z.magnet === 1 ? 0.5 : z.B;
    const n0 = klemme(Math.round((32 * b) / K.bMax), 4, 32), n2 = klemme(Math.round((25 * b) / K.bMax), 3, 25);
    feldPfeile0.forEach((p, k) => { p.gruppe.visible = k < n0; });
    feldPfeile2.forEach((p, k) => { p.gruppe.visible = k < n2; });
    const ton = 0.04 + (0.2 * b) / K.bMax;
    feldMat0.opacity = ton; feldMat2.opacity = ton;
  };
  const ansichtAnwenden = () => {
    const d = ansichtId === "draufsicht";
    nordOben.transparent = d; nordOben.opacity = d ? 0.13 : 1; nordOben.depthWrite = !d; nordOben.needsUpdate = true;
    // von oben liegen N und S übereinander: ein gemeinsamer Hinweis statt zwei Buchstaben, und der Feldtext rückt hinter die Pole
    poleN0.visible = !d; poleS0.visible = !d; polDruf.visible = d;
    // Feldspule von oben: beide Beschriftungen rücken hinter die Spule (im Bild nach oben), frei von Windungen und voneinander
    etFeldSpule.position.set(-0.1, d ? 0.03 : 0.075, d ? -0.075 : 0);
    if (etInnen) etInnen.position.set(0.045, d ? 0.03 : 0.075, d ? -0.075 : 0);
    etSpuleSetzen();
    feldText0.position.set(K.feldLaenge / 2, d ? 0 : -0.158, d ? -0.085 : 0.06);
  };
  const hell = () => {
    const schemaAn = modus === "schema";
    for (const g of [schema0, schema1, schema2, schema3]) g.visible = schemaAn;
    for (const e of etiketten) e.s.material.color.setHex(schemaAn ? e.schema : e.real);
    const fc = schemaAn ? FELD_SCHEMA : FELD_REAL;
    for (const p of [...feldPfeile0, ...feldPfeile2]) p.faerbe(fc);
    feldMat0.color.setHex(fc); feldMat2.color.setHex(fc);
  };
  const setzeVersuch = () => {
    const nr = z.versuch === 4 ? 0 : z.versuch;
    alle.forEach((g, i) => { g.visible = i === nr; });
    Object.assign(poseTabelle, POSEN[nr]!);
    B.setAnsicht(ansichtId);
    baueRahmen(); baueInnen(); baueSpule();
    aktualisiereFeld(); ansichtAnwenden();
    hell();
  };

  const zeichne = () => {
    const t = uhr.t;
    if (z.versuch === 0) {
      const xf = vorderkante(z, t);
      schleife.position.set(xf - K.a / 2, 0, 0);
      const s = eintauchlaenge(z, t);
      flaeche.visible = s > 1e-4;
      if (flaeche.visible) {
        const xA = Math.max(0, xf - K.a), xB = Math.min(K.feldLaenge, xf);
        flaeche.scale.set(xB - xA, K.b, 1); flaeche.position.x = (xA + xB) / 2;
        bA.position.set((xA + xB) / 2, 0.012, K.b / 2 + 0.04);
      }
      bA.visible = flaeche.visible;
      vPfeil.setze(new Vector3(xf + 0.012, 0.02, 0), new Vector3(1, 0, 0), 0.05);
      bV.position.set(xf + 0.075, 0.03, 0);
    } else if (z.versuch === 1) {
      const I = stromFeld(z, t);
      feldMat.emissiveIntensity = Math.min(0.9, I / 4);
      const bmax = (MU0 * K.nS * 4) / K.lS;
      const f = 0.1 + 0.9 * Math.min(1, feldSpule(z, t) / bmax);
      feldPfeile1.forEach((p, k) => p.setze(new Vector3(-0.125 + k * 0.05 - 0.02 * f, 0, 0), new Vector3(1, 0, 0), 0.04 * f));
    } else if (z.versuch === 2) {
      const th = omega(z) * t;
      dreh.rotation.y = th;
      nPfeil.setze(new Vector3(0, 0, 0), new Vector3(Math.cos(th), 0, -Math.sin(th)), 0.07);
      bN.position.set(Math.cos(th) * 0.095, 0.0, -Math.sin(th) * 0.095);
    } else if (z.versuch === 3) {
      const h = ringHoehe(z, t);
      ringHalter.position.y = yRuhe + h;
      ringZu.visible = z.ring === 0; ringAuf.visible = z.ring === 1;
      etRingZu.visible = z.ring === 0; etRingAuf.visible = z.ring === 1;
      const an = z.an;
      (lampe.material as MeshStandardMaterial).emissiveIntensity = an ? 1 : 0;
      spuleMat3.emissiveIntensity = an ? 0.5 : 0;
      kraft3.gruppe.visible = an && z.ring === 0 && h > 0.001;
      kraft3.setze(new Vector3(0.0, yRuhe + h + 0.02, 0), new Vector3(0, 1, 0), 0.08);
      bF.position.set(0.03, yRuhe + h + 0.08, 0);
      bBr.position.set(0.04, 0.262, 0);
      bI.position.set(0.045, yRuhe + h + 0.02, 0.0);
      const zeigeStrom = an && z.ring === 0 && t < 1.2;
      stromPfeile.forEach((p, k) => {
        p.gruppe.visible = zeigeStrom;
        const w = (k * Math.PI) / 2;
        const pos = new Vector3(Math.cos(w) * 0.025, yRuhe + h, -Math.sin(w) * 0.025);
        const tang = new Vector3(Math.sin(w), 0, Math.cos(w));
        p.setze(pos.addScaledVector(tang, -0.011), tang, 0.014);
      });
    }
  };
  B.beiZeichnen(zeichne);
  setzeVersuch();

  return {
    setZustand(neu) {
      const alt = z;
      z = normalisiere(neu);
      if (alt.versuch !== z.versuch) setzeVersuch();
      else {
        if (alt.N !== z.N) { baueRahmen(); hell(); }
        if (alt.Ni !== z.Ni) { baueInnen(); hell(); }
        if (alt.Ng !== z.Ng) { baueSpule(); hell(); }
        if (alt.B !== z.B || alt.magnet !== z.magnet) aktualisiereFeld();
      }
    },
    setModus(m) { modus = m; B.hintergrund(FARBEN[m].bg); hell(); },
    setAnsicht(id) { ansichtId = id; B.setAnsicht(id); ansichtAnwenden(); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
