// 3D-Szene der Induktion (three.js), vier Aufbauten, je nach Versuch umgeschaltet: (0) Leiterschleife wird zwischen Polschuhen in ein begrenztes Feld gezogen,
// (1) lange Feldspule mit Induktionsspule, (2) Spule dreht sich zwischen zwei Magneten (Generator), (3) Thomson-Ring auf dem Eisenkern.
// Die Bewegung kommt aus den geschlossenen Funktionen von physik.ts, abgelesen an der Uhr der Simulation (opts.uhr): Szene und Diagramme laufen im Gleichschritt.
// Immer sichtbar: Pole mit N und S, Feldtönung und Feldpfeile (mehr Pfeile und kräftigere Tönung bei größerem B), Spulenringe passend zur Windungszahl,
// Beschriftungen der Bauteile. Schema: Fläche im Feld, Geschwindigkeit, Normalenvektor der Spule, Ringstrom und Kraft. Koordinaten in m: y nach oben.
// Aussehen: Labortisch mit Schatten (ui/labor), Geräte und Halterungen aus teile.ts, Spulen mit Kupferlackdraht, Buchsen und Kabel.
// Halterungen, Schrauben, Antrieb und Kabel gibt es nur in der Realansicht (Gruppe `detail`).
// Speicher: Jeder Versuch wird erst beim Umschalten gebaut und beim Verlassen vollständig entsorgt (Geometrien, eigene Materialien, Beschriftungen).
import {
  BackSide, BufferAttribute, ConeGeometry, Curve, CylinderGeometry, DoubleSide, Group, InstancedMesh, Material, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  PlaneGeometry, Quaternion, TubeGeometry, Vector3, BoxGeometry, type Sprite,
} from "three";
import { baueBuehne, entsorgeMaterial, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { bausatzVon, buchse, drehkoerper, fasenQuader, kabel, spule, stecker } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { materialSatz, type IsolierFarbe } from "../ui/material";
import { rechteckspule, verbinde } from "../ui/rechteckspule";
import { ader, aluRing, anschluss2, bock, halter1, joch0, joch2, kleinGeraet, kurbel, schlitten, spulenFuss, steckerOben } from "./teile";
import { MU0 } from "../kern/schaltung";
import { K, eintauchlaenge, feldSpule, normalisiere, omega, ringHoehe, stromFeld, vorderkante, type InduktionZustand } from "./physik";

const POSEN: Record<number, Record<string, Pose>> = {
  // schmal: Abstandsfaktor im Handy-Hochformat (Breite unter 500 px), der Aufbau füllt dort sonst nur ein Drittel der Höhe
  0: { aufbau: { az: 24, el: 30, dist: 0.54, ziel: [0.05, -0.012, 0.02], schmal: 0.85 }, draufsicht: { az: 0, el: 84, dist: 0.4, ziel: [0.07, 0, 0], schmal: 0.85 }, schema: { az: 20, el: 40, dist: 0.56, ziel: [0.06, -0.005, 0], schmal: 0.85 } },
  1: { aufbau: { az: 14, el: 24, dist: 0.66, ziel: [0, -0.004, 0.02], schmal: 0.92 }, draufsicht: { az: 0, el: 62, dist: 0.6, ziel: [0, 0, 0.01], schmal: 0.92 }, schema: { az: 40, el: 35, dist: 0.7, ziel: [0, 0, 0], schmal: 0.92 } },
  2: { aufbau: { az: 30, el: 26, dist: 0.64, ziel: [0.01, -0.008, 0.03], schmal: 0.9 }, draufsicht: { az: 0, el: 85, dist: 0.42, ziel: [0, 0, 0.01], schmal: 0.9 }, schema: { az: 25, el: 40, dist: 0.58, ziel: [0, 0.05, 0], schmal: 0.9 } },
  3: { aufbau: { az: 20, el: 16, dist: 0.66, ziel: [0.025, 0.165, 0], schmal: 0.85 }, draufsicht: { az: 0, el: 5, dist: 0.64, ziel: [0.025, 0.165, 0], schmal: 0.85 }, schema: { az: 25, el: 18, dist: 0.68, ziel: [0.025, 0.165, 0], schmal: 0.85 } },
};
const FARBEN = { real: { bg: 0x0b1018, text: 0xffffff }, schema: { bg: 0xf1f4f8, text: 0x1c2733 } };
const UP = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
/** Farbe einer Beschriftung auf dunklem Grund (Realansicht), wenn sie im Schema die dunklere Farbe hat */
const AUF_DUNKEL: Record<number, number> = { 0x1c2733: 0xffffff, 0x2563eb: 0x86b4ff, 0xd23b2f: 0xff8f86, 0x138a5c: 0x52d9a0, 0xd97706: 0xffb752 };
const FELD_SCHEMA = 0x2563eb, FELD_REAL = 0x86b4ff;
const klemme = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Zahl der gezeichneten Spulenringe der Induktionsspule (Versuch 1) und der Generatorspule (Versuch 2) je Windungszahl: mehr Windungen, mehr Ringe */
const ringeInduktion = (n: number) => (n <= 100 ? 3 : n <= 200 ? 5 : n <= 500 ? 8 : 12);
const ringeGenerator = (n: number) => 2 * (1 + Math.round(Math.log2(n / 50)));
const versuchNr = (v: number) => (v === 4 ? 0 : v);

/** Eigene Dinge eines Aufbaus, die beim Verlassen freigegeben werden (Materialien mit eigenem Zustand und Beschriftungen) */
interface Register { mats: Material[]; etiketten: Sprite[] }
/** Ein Versuch: Gruppe der Szene, nur im Schema sichtbare Teile, reine Dekoration (nur Realansicht) und die Hooks zum Zeichnen und Umstellen */
interface Aufbau {
  gruppe: Group;
  schema: Group;
  detail: Object3D[];
  reg: Register;
  /** Höhe der Tischoberseite dieses Aufbaus */
  tisch: number;
  zeichne(t: number): void;
  ansicht(draufsicht: boolean): void;
  /** Zustand im selben Versuch geändert (alt = vorheriger Zustand) */
  aenderung(alt: InduktionZustand): void;
  farbe(schemaAn: boolean): void;
  /** Aufräumen über die Standardfreigabe hinaus */
  weg?(): void;
}

/** Schraubenlinie um die x-Achse (Drahtmitte der Feldspule): von x0 bis x1, `windungen` volle Umläufe mit Radius r */
class Schraube extends Curve<Vector3> {
  constructor(private readonly r: number, private readonly x0: number, private readonly x1: number, private readonly windungen: number) { super(); }
  getPoint(t: number, ziel = new Vector3()): Vector3 {
    const w = t * this.windungen * 2 * Math.PI;
    return ziel.set(this.x0 + t * (this.x1 - this.x0), this.r * Math.cos(w), this.r * Math.sin(w));
  }
}

/** Pfeil: Schaft und Spitze, mit Lage und Richtung setzbar (wenige Pfeile, nur im Schema) */
class Pfeil {
  readonly gruppe = new Group();
  private readonly schaft: Mesh;
  private readonly spitze: Mesh;
  constructor(farbe: number, dicke: number, eigen: <T extends Material>(m: T) => T) {
    const m = eigen(new MeshBasicMaterial({ color: farbe }));
    this.schaft = new Mesh(new CylinderGeometry(dicke, dicke, 1, 8), m);
    this.spitze = new Mesh(new ConeGeometry(dicke * 3, dicke * 8, 10), m);
    this.gruppe.add(this.schaft, this.spitze);
  }
  faerbe(farbe: number) { ((this.schaft.material) as MeshBasicMaterial).color.setHex(farbe); }
  setze(von: Vector3, richtung: Vector3, laenge: number) {
    const l = Math.max(1e-4, laenge);
    this.gruppe.position.copy(von);
    this.gruppe.quaternion.setFromUnitVectors(UP, richtung.clone().normalize());
    this.schaft.scale.y = l; this.schaft.position.y = l / 2;
    this.spitze.position.y = l + (this.spitze.geometry as ConeGeometry).parameters.height / 2;
  }
}

/** Feldpfeile als zwei InstancedMesh (Schäfte, Spitzen): zwei Draw Calls für alle Pfeile, die Zahl der sichtbaren folgt B */
class FeldPfeile {
  readonly schaft: InstancedMesh;
  readonly spitze: InstancedMesh;
  private readonly mat: MeshBasicMaterial;
  constructor(readonly max: number, farbe: number, dicke: number, eigen: <T extends Material>(m: T) => T) {
    // halb durchsichtig: dichte Feldpfeile verdecken dahinter liegende Teile nicht
    this.mat = eigen(new MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.6, depthWrite: false }));
    this.schaft = new InstancedMesh(new CylinderGeometry(dicke, dicke, 1, 6).translate(0, 0.5, 0), this.mat, max);
    this.spitze = new InstancedMesh(new ConeGeometry(dicke * 3, dicke * 8, 8).translate(0, dicke * 4, 0), this.mat, max);
    this.schaft.frustumCulled = false; this.spitze.frustumCulled = false;
    this.schaft.count = 0; this.spitze.count = 0;
  }
  setze(i: number, von: Vector3, richtung: Vector3, laenge: number) {
    const d = richtung.clone().normalize(), q = new Quaternion().setFromUnitVectors(UP, d);
    this.schaft.setMatrixAt(i, new Matrix4().compose(von, q, new Vector3(1, laenge, 1)));
    this.spitze.setMatrixAt(i, new Matrix4().compose(von.clone().addScaledVector(d, laenge), q, new Vector3(1, 1, 1)));
    this.schaft.instanceMatrix.needsUpdate = true; this.spitze.instanceMatrix.needsUpdate = true;
  }
  zeige(n: number) { this.schaft.count = n; this.spitze.count = n; }
  faerbe(farbe: number) { this.mat.color.setHex(farbe); }
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: InduktionZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  // Handy-Hochformat: Versuch 0 etwas nach rechts im Bild, damit die Beschriftung der Schleife links vom Feld nicht abgeschnitten wird
  const schmalBild = host.clientWidth < 500;
  const posenFuer = (nr: number): Record<string, Pose> => {
    const p = POSEN[nr]!;
    if (nr !== 0 || !schmalBild) return p;
    return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { ...v, ziel: [v.ziel[0] - (k === "draufsicht" ? 0.04 : 0.025), v.ziel[1], v.ziel[2]] as const }]));
  };
  const poseTabelle: Record<string, Pose> = { ...posenFuer(versuchNr(z.versuch)) };
  let ansichtId = opts.ansicht;
  const B = baueBuehne(host, { label: opts.label, poses: poseTabelle, start: ansichtId, zoom: [0.2, 1.5], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(FARBEN[modus].bg);
  // Ein Tisch für alle Versuche, seine Höhe folgt je Aufbau der Standfläche der Geräte
  const lab = labor(B, { licht: "hell", tisch: { art: "stein", breite: 1.15, tiefe: 0.66 }, radius: 0.32, mitte: [0, -0.03, 0.02] });
  const uhr = opts.uhr;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);

  // Eigene Dinge des gerade gebauten Aufbaus: Materialien und Beschriftungen werden beim Verlassen freigegeben.
  // Geteiltes (Materialsatz, bs.material, bs.geometrie) gehört dem Bausatz und lebt, bis die Bühne entsorgt wird.
  let reg: Register = { mats: [], etiketten: [] };
  const eigen = <T extends Material>(m: T): T => { reg.mats.push(m); return m; };
  const einheit = new BoxGeometry(1, 1, 1);
  /** Quader mit Fase (geteilte Geometrie je Maß) */
  const fq = (b: number, h: number, t: number, fase: number, mat: Material, x = 0, y = 0, zz = 0): Mesh => {
    const m = new Mesh(bs.geometrie(`fq:${b}:${h}:${t}:${fase}`, () => fasenQuader(b, h, t, fase)), mat);
    m.position.set(x, y, zz);
    return m;
  };
  const zyl = (r: number, h: number, mat: Material, x: number, y: number, zz: number, seg = 14): Mesh => {
    const m = new Mesh(bs.geometrie(`zyl:${r}:${h}:${seg}`, () => new CylinderGeometry(r, r, h, bs.seg(seg, Math.round(seg * 0.6)), 1)), mat);
    m.position.set(x, y, zz);
    return m;
  };
  const lack = (farbe: number) => bs.material(`lack:${farbe}`, () => new MeshStandardMaterial({ color: farbe, roughness: 0.42, metalness: 0.1 }));

  // Beschriftungen: im Schema dunkel, in der Realansicht hell; `fest` (Pol-Buchstaben) bleiben weiß
  const etiketten: { s: Sprite; schema: number; real: number }[] = [];
  function beschr(teile: TextTeil[], h: number, farbe = 0x1c2733, fest = false): Sprite {
    const s = beschriftung(teile, h);
    etiketten.push({ s, schema: farbe, real: fest ? farbe : AUF_DUNKEL[farbe] ?? 0xffffff });
    reg.etiketten.push(s);
    s.material.color.setHex(modus === "real" ? etiketten[etiketten.length - 1]!.real : farbe);
    return s;
  }
  function entferne(s: Sprite | null) {
    if (!s) return;
    const i = etiketten.findIndex((e) => e.s === s);
    if (i >= 0) etiketten.splice(i, 1);
    const j = reg.etiketten.indexOf(s);
    if (j >= 0) reg.etiketten.splice(j, 1);
    s.parent?.remove(s);
    s.material.map?.dispose();
    s.material.dispose();
  }
  const mitN = (text: string, n: number): TextTeil[] => [{ text: `${text}, ` }, { text: "N", kursiv: true }, { text: ` = ${n}` }];
  /** Grafikspeicher einer Gruppe freigeben, ohne die Dinge zu zerstören, die später wieder gebraucht werden (die Geometrien bleiben im Bausatz und laden sich bei Bedarf neu) */
  const gpuFrei = (o: Object3D) => o.traverse((c) => {
    const m = c as Mesh;
    if (m.isMesh && m.geometry !== einheit) m.geometry.dispose();
    if ((m as unknown as InstancedMesh).isInstancedMesh) (m as unknown as InstancedMesh).dispose();
  });

  /** Lage des Steckerkabelendes vor einer Buchse, deren Mündung bei `mund` liegt und nach `dir` zeigt */
  const steckerEnde = (mund: Vector3, dir: Vector3) => mund.clone().addScaledVector(dir, 0.023);
  /** Kontaktschatten unter einem Gerät: Mitte (x, z), Tisch auf Höhe y */
  const schatten = (breite: number, tiefe: number, x: number, y: number, zz: number): Mesh => {
    const m = standschatten(bs, breite, tiefe, y, 0.45);
    m.position.x = x; m.position.z = zz;
    return m;
  };
  const bockLack = bs.material("ind:bocklack", () => new MeshStandardMaterial({ color: 0x23272e, roughness: 0.5, metalness: 0.35 }));
  const lackStahl = bs.material("ind:jochlack", () => new MeshStandardMaterial({ color: 0x3f4854, roughness: 0.45, metalness: 0.45 }));

  /** Zuleitung zwischen zwei Buchsenmündungen mit Stecker an beiden Enden; `tief` = Höhe, auf der das Kabel dazwischen liegt,
   *  `weg` ersetzt den mittleren Punkt (Kabel um ein Gerät herum) */
  const zuleitung = (ziel: Object3D, a: Vector3, da: Vector3, b: Vector3, db: Vector3, farbe: IsolierFarbe, tief: number, weg?: Vector3[]) => {
    const va = steckerEnde(a, da), vb = steckerEnde(b, db);
    for (const [v, d] of [[va, da], [vb, db]] as const) { const p = stecker(bs, farbe); p.position.copy(v); p.quaternion.setFromUnitVectors(Z, d.clone().negate()); ziel.add(p); }
    const mitte = va.clone().add(vb).multiplyScalar(0.5); mitte.y = tief;
    const via = weg ?? [mitte];
    // aus einem stehenden Stecker läuft das Kabel in einem runden Bogen zur Seite, sonst gerade aus dem Stecker
    const austritt = (v: Vector3, d: Vector3, hin: Vector3): Vector3[] => {
      if (d.y < 0.9) return [v.clone().addScaledVector(d, 0.016)];
      const quer = hin.clone().sub(v).setY(0).normalize();
      return [v.clone().addScaledVector(d, 0.02), v.clone().addScaledVector(d, 0.03).addScaledVector(quer, 0.014)];
    };
    ziel.add(kabel(bs, va, vb, farbe, { via: [...austritt(va, da, via[0]!), ...via, ...austritt(vb, db, via[via.length - 1]!).reverse()], stecker: false, durchhang: 0.004, boden: tief - 0.012, radius: 0.0018, glatt: true }));
  };
  /** Gerät der Sammlung: „messen“ mit Zeigerinstrument (Nullpunkt in der Mitte), „quelle“ mit Taster und Kontrolllampe. Zwei Buchsen oben. Boden bei (x, y, z) */
  const kasten = (art: "messen" | "quelle", name: string, x: number, y: number, zz: number) => {
    const lampe = art === "quelle" ? eigen(new MeshStandardMaterial({ color: 0x2f3a33, emissive: 0x35d07f, emissiveIntensity: 0, roughness: 0.35 })) : null;
    const g = kleinGeraet(bs, art, x, y, zz, lampe);
    const et = beschr([{ text: name }], 0.012);
    et.position.set(x, y - 0.004, zz + 0.032);
    g.gruppe.add(et);
    return g;
  };

  // =================== Versuch 0: Leiterschleife im Feld ===================
  const baue0 = (): Aufbau => {
    const g0 = new Group();
    const detail: Object3D[] = [];
    const poleBreite = 0.1, poleDick = 0.03, poleY = 0.075;
    // der obere Pol wird in der Draufsicht durchsichtig, damit die Schleife im Feld zu sehen ist
    const nordOben = eigen(new MeshStandardMaterial({ color: 0xd23b2f, roughness: 0.42, metalness: 0.1 }));
    const sued = lack(0x2563eb);
    // Magnetblöcke (lackiert) mit Polschuhen aus Stahl zur Feldseite, getragen vom Joch; Polfläche bei |y| = poleY − poleDick / 2
    const schuh = 0.006, blockY = poleY + schuh / 2;
    const schuhOben = eigen(ms.alu.clone());
    g0.add(
      fq(K.feldLaenge, poleDick - schuh, poleBreite, 0.004, nordOben, K.feldLaenge / 2, blockY), fq(K.feldLaenge, poleDick - schuh, poleBreite, 0.004, sued, K.feldLaenge / 2, -blockY),
      fq(K.feldLaenge, schuh, poleBreite, 0.0018, schuhOben, K.feldLaenge / 2, poleY - poleDick / 2 + schuh / 2), fq(K.feldLaenge, schuh, poleBreite, 0.0018, ms.alu, K.feldLaenge / 2, -(poleY - poleDick / 2 + schuh / 2)),
    );
    const joch = joch0(bs, K.feldLaenge, lackStahl);
    g0.add(joch.gruppe, joch.schrauben); detail.push(joch.schrauben);
    const boden = -0.1;
    const sch = schatten(0.17, 0.15, K.feldLaenge / 2, boden, -0.005);
    g0.add(sch); detail.push(sch);
    const poleN0 = beschr([{ text: "N" }], 0.02, 0xffffff, true), poleS0 = beschr([{ text: "S" }], 0.02, 0xffffff, true);
    poleN0.position.set(K.feldLaenge - 0.018, poleY, poleBreite / 2 + 0.004); poleS0.position.set(K.feldLaenge - 0.018, -poleY, poleBreite / 2 + 0.004);
    const polDruf = beschr([{ text: "oben N, unten S" }], 0.016);
    polDruf.position.set(K.feldLaenge / 2, 0, 0.075);
    g0.add(poleN0, poleS0, polDruf);
    const feldText0 = beschr([{ text: "B", kursiv: true }, { text: ": Feld von N nach S" }], 0.014, 0x2563eb);
    feldText0.position.set(K.feldLaenge / 2, 0.118, 0);
    g0.add(feldText0);
    // Feldbereich: Tönung und Pfeile wachsen mit B
    const feldMat0 = eigen(new MeshBasicMaterial({ color: FELD_SCHEMA, transparent: true, opacity: 0.1, depthWrite: false }));
    const feldBox0 = new Mesh(einheit, feldMat0);
    // etwas kleiner als der Raum zwischen den Polen: deckungsgleiche Flächen mit den Polen würden flackern (Z-Kampf)
    feldBox0.scale.set(K.feldLaenge - 0.003, 2 * (poleY - poleDick / 2) - 0.003, poleBreite - 0.003); feldBox0.position.set(K.feldLaenge / 2, 0, 0);
    g0.add(feldBox0);
    const feldPfeile0 = new FeldPfeile(40, FELD_SCHEMA, 0.0014, eigen);
    // regelmäßiges Raster gleich langer Pfeile (nx Spalten in Bewegungsrichtung, nz Reihen quer): ein homogenes Feld, bei größerem B dichter
    const rasterPfeile0 = (f: number) => {
      const nx = Math.round(3 + 5 * f), nz = Math.round(2 + 2 * f);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        feldPfeile0.setze(j * nx + i, new Vector3(0.012 + (i + 0.5) * (0.096 / nx), poleY - poleDick / 2, -0.034 + (j + 0.5) * (0.068 / nz)), new Vector3(0, -1, 0), 0.105);
      }
      feldPfeile0.zeige(nx * nz);
    };
    g0.add(feldPfeile0.schaft, feldPfeile0.spitze);
    const schleife = new Group();
    const rahmen = new Group();
    schleife.add(rahmen);
    // Haltestab der Schleife, geführt von einem Schlitten auf einer Schiene
    const fuehrung = schlitten(bs, boden);
    g0.add(fuehrung.gruppe); detail.push(fuehrung.gruppe);
    // im Schema nur der schlichte Stab
    const stab = new Mesh(bs.geometrie("ind0:stab", () => new CylinderGeometry(0.0032, 0.0032, 0.12, 10).rotateZ(Math.PI / 2)), ms.kunststoffGrau);
    stab.position.set(-K.a / 2 - 0.06, 0, 0);
    schleife.add(stab);
    let etSchleife: Sprite | null = null;
    let spuleR: ReturnType<typeof rechteckspule> | null = null;
    const baueRahmen = () => {
      if (spuleR) { rahmen.remove(spuleR.mesh); spuleR.geometrie.dispose(); }
      spuleR = rechteckspule(bs, { breite: K.a, tiefe: K.b, windungen: z.N, abstand: 0.0032, draht: 0.0015, ecke: 0.007 });
      rahmen.add(spuleR.mesh);
      entferne(etSchleife);
      etSchleife = beschr(mitN("Schleife", z.N), 0.0125);
      setzeEtSchleife();
      g0.add(etSchleife);
    };
    // fest vor dem Feld (läuft nicht mit): nie über Pol, Pol-„N“ oder Haltestab; im Aufbau über dem Haltestab am Start, von oben hinter der Schleife auf der Platte
    const setzeEtSchleife = () => { if (etSchleife) { const d = ansichtId === "draufsicht"; etSchleife.position.set(d ? -0.042 : -0.07, d ? 0 : 0.034, d ? -0.047 : 0); } };
    g0.add(schleife);
    const flaeche = new Mesh(new PlaneGeometry(1, 1), eigen(new MeshBasicMaterial({ color: 0x138a5c, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false })));
    flaeche.rotation.x = -Math.PI / 2;
    flaeche.position.y = 0.003;
    g0.add(flaeche);
    const schema0 = new Group();
    const vPfeil = new Pfeil(0xd23b2f, 0.0025, eigen);
    schema0.add(vPfeil.gruppe);
    const bV = beschr([{ text: "v", kursiv: true }], 0.03, 0xd23b2f), bA = beschr([{ text: "A", kursiv: true }], 0.03, 0x138a5c);
    schema0.add(bV, bA);
    g0.add(schema0);

    const mess0 = kasten("messen", "Messverstärker", -0.015, -0.1, 0.11);
    g0.add(mess0.gruppe);
    detail.push(...mess0.deko);
    const adern = (["rot", "schwarz"] as IsolierFarbe[]).map((farbe, i) => {
      const a = ader(bs, farbe, boden), p = steckerOben(bs, farbe, mess0.buchsen[i]!);
      g0.add(a.netz, p); // die Zuleitungen bleiben auch im Schema
      return { ...a, von: mess0.buchsen[i]!.clone().setY(mess0.buchsen[i]!.y + 0.015), nach: new Vector3() };
    });

    let dr = false;
    const aktualisiereFeld = () => {
      const b = z.magnet === 1 ? 0.5 : z.B;
      rasterPfeile0(klemme(b / K.bMax, 0, 1));
      // von oben kräftigere Tönung, sonst wird die blaue Fläche auf der Platte schlammig
      feldMat0.opacity = (0.04 + (0.2 * b) / K.bMax) * (dr ? 1.5 : 1);
    };
    baueRahmen(); aktualisiereFeld();
    return {
      gruppe: g0, schema: schema0, detail, reg, tisch: boden,
      zeichne(t) {
        const xf = vorderkante(z, t);
        schleife.position.set(xf - K.a / 2, 0, 0);
        stab.visible = modus === "schema";
        // im Schema ohne Schlitten: die Zuleitungen sitzen am Ende des schlichten Stabs
        const gefuehrt = fuehrung.setze(xf - K.a - 0.12, xf - K.a), ende = modus === "schema" ? xf - K.a - 0.12 : gefuehrt;
        // Schema: die Adern enden im schlichten Stab; Realansicht: in den Tüllen am Klemmkopf
        const imSchema = modus === "schema";
        adern.forEach((a, i) => { const q = (i ? -1 : 1) * (imSchema ? 0.0016 : 0.003); a.setze(a.von, a.nach.set(ende + (imSchema ? 0.002 : -0.009), q, q)); });
        // Zeiger: beim Eintauchen nach links, beim Austauchen nach rechts, sonst in der Mitte
        mess0.zeige(-(eintauchlaenge(z, t + 0.002) - eintauchlaenge(z, t - 0.002)) / (0.004 * z.v) * 0.7);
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
      },
      ansicht(d) {
        dr = d; aktualisiereFeld(); setzeEtSchleife();
        for (const [m, o] of [[nordOben, 0.07], [schuhOben, 0.05]] as const) { m.transparent = d; m.opacity = d ? o : 1; m.depthWrite = !d; m.needsUpdate = true; }
        // von oben liegen N und S übereinander: ein gemeinsamer Hinweis statt zwei Buchstaben, und der Feldtext rückt hinter die Pole
        poleN0.visible = !d; poleS0.visible = !d; polDruf.visible = d;
        feldText0.position.set(K.feldLaenge / 2, d ? -0.09 : -0.158, d ? -0.092 : 0.06);
      },
      aenderung(alt) {
        if (alt.N !== z.N) baueRahmen();
        if (alt.B !== z.B || alt.magnet !== z.magnet) aktualisiereFeld();
      },
      farbe(schemaAn) {
        const fc = schemaAn ? FELD_SCHEMA : FELD_REAL;
        feldPfeile0.faerbe(fc); feldMat0.color.setHex(fc);
      },
    };
  };

  // =================== Versuch 1: Feldspule und Induktionsspule ===================
  const baue1 = (): Aufbau => {
    const g1 = new Group();
    const detail: Object3D[] = [];
    const L = 0.3, rF = 0.0455, ft = 0.005;
    const plattenTop = -0.062;
    for (const [x, breite] of [[-0.14, 0.04], [0.138, 0.05]] as const) { const sch = schatten(breite, 0.11, x, plattenTop, 0); g1.add(sch); detail.push(sch); }
    // Feldspule: schwarzer Spulenkörper (rauchfarbenes Rohr, durch das die Induktionsspule zu sehen bleibt) mit Endflanschen,
    // darauf Kupferlackdraht als Schraubenlinie, Windungsabstand etwa 1,2 Drahtdicken (echte Röhre statt Streifentextur: kein Moiré)
    const flansche = new Mesh(bs.geometrie(`ind1:flansche:${bs.seg(64, 40)}`, () => {
      const a = drehkoerper([[0.041, -ft / 2], [0.053, -ft / 2], [0.053, ft / 2], [0.041, ft / 2], [0.041, -ft / 2]], bs.seg(64, 40)).rotateZ(-Math.PI / 2);
      const b = a.clone();
      a.translate(-L / 2 + ft / 2, 0, 0); b.translate(L / 2 - ft / 2, 0, 0);
      return verbinde([a, b]);
    }), ms.kunststoffSchwarz);
    // Sichtfenster: in der Mitte (|x| < 0,04) trägt das Rohr keinen Draht, dort sieht man die Induktionsspule; ein Draht auf der Rückseite verbindet die beiden Hälften
    const rDraht = 0.0018, fenster = 0.04, windH = 24, x0 = L / 2 - ft - rDraht;
    const rohr = new Mesh(bs.geometrie(`ind1:rohr:${bs.seg(64, 40)}`, () => new CylinderGeometry(rF - rDraht - 0.0001, rF - rDraht - 0.0001, L - 0.002, bs.seg(64, 40), 1, true).rotateZ(-Math.PI / 2)),
      bs.material("ind1:rohr", () => new MeshStandardMaterial({ color: 0x0c0d10, metalness: 0, roughness: 0.5, transparent: true, opacity: 0.42, depthWrite: false })));
    // Kupferlack, dunkler und weniger glänzend (sonst wirkt die Wicklung wie Gummi); die Helligkeit schwankt je Windung leicht über Vertexfarben
    const feldMat = bs.material("ind1:feldspule3", () => new MeshStandardMaterial({ color: 0xb8651f, vertexColors: true, metalness: 0.6, roughness: 0.45, emissive: 0xff7a1a, emissiveIntensity: 0 }));
    const radialF = bs.seg(8, 6), umlauf = bs.seg(20, 12);
    const draht = new Group();
    for (const sg of [-1, 1]) {
      const geo = bs.geometrie(`ind1:draht2:${sg}:${umlauf}`, () => {
        const g = new TubeGeometry(new Schraube(rF, sg * x0, sg * fenster, windH), windH * umlauf, rDraht, radialF, false);
        // je Windung ein fester Helligkeitsfaktor von 0,92 bis 1,08 (Ring i der Röhre gehört zur Windung ⌊i / umlauf⌋)
        const n = g.getAttribute("position").count, farbe = new Float32Array(n * 3);
        for (let v = 0; v < n; v++) {
          const w = Math.floor(Math.floor(v / (radialF + 1)) / umlauf);
          const r = Math.abs(Math.sin((w + 1) * 12.9898 + sg * 78.233) * 43758.5453) % 1;
          const f = 0.92 + 0.16 * r;
          farbe[3 * v] = f; farbe[3 * v + 1] = f; farbe[3 * v + 2] = f;
        }
        g.setAttribute("color", new BufferAttribute(farbe, 3));
        return g;
      });
      draht.add(new Mesh(geo, feldMat));
    }
    const bruecke = new Mesh(bs.geometrie("ind1:bruecke2", () => {
      const g = new CylinderGeometry(rDraht, rDraht, 2 * fenster + 0.002, 8).rotateZ(-Math.PI / 2).translate(0, 0, -rF);
      g.setAttribute("color", new BufferAttribute(new Float32Array(g.getAttribute("position").count * 3).fill(1), 3));
      return g;
    }), feldMat);
    draht.add(bruecke);
    g1.add(flansche, rohr, draht);
    // Sattel links, Klemmblock rechts mit zwei Buchsen; Stativfuß mit Haltestab für die Induktionsspule links außen
    const sattelY = plattenTop + 0.012;
    for (const [x, breite] of [[-0.14, 0.02], [0.138, 0.032]] as const) { const b = bock(bs, breite, plattenTop, bockLack); b.gruppe.position.x = x; g1.add(b.gruppe); detail.push(b.schrauben); }
    // helle Anschlussplatte am rechten Bock, darauf die beiden Buchsen der Feldspule
    const platte = fq(0.002, 0.022, 0.05, 0.0006, ms.alu, 0.1546, sattelY, 0);
    g1.add(platte); detail.push(platte);
    const bx = 0.1556;
    const dirX = new Vector3(1, 0, 0);
    // zwei getrennte Stromkreise: Netzgerät nur an der Feldspule, Messverstärker nur an der Induktionsspule
    const netz1 = kasten("quelle", "Netzgerät", 0.145, plattenTop, 0.105);
    const mess1 = kasten("messen", "Messverstärker", -0.09, plattenTop, 0.105);
    g1.add(netz1.gruppe, mess1.gruppe);
    detail.push(...netz1.deko, ...mess1.deko);
    ([[0.014, "rot", 1], [-0.014, "schwarz", 0]] as [number, IsolierFarbe, number][]).forEach(([zz, f, i]) => {
      const bu = buchse(bs, f);
      bu.rotation.y = Math.PI / 2; bu.position.set(bx, sattelY, zz);
      detail.push(bu); g1.add(bu);
      const lg = new Group();
      // außen herum nach vorn und von hinten oben in die Stecker (ohne Schleife zurück unter die Buchsen)
      const bu1 = netz1.buchsen[i ? 0 : 1]!, t0 = plattenTop;
      const weg = [i === 0 ? new Vector3(0.174, t0 + 0.004, 0.056) : new Vector3(0.204, t0 + 0.004, 0.05)];
      zuleitung(lg, new Vector3(bx + 0.0066, sattelY, zz), dirX, bu1, UP, f, plattenTop + 0.02, weg);
      g1.add(lg); detail.push(lg);
    });
    (["rot", "schwarz"] as IsolierFarbe[]).forEach((f, i) => {
      const lg = new Group();
      zuleitung(lg, new Vector3(-0.198, 0.004, i ? -0.0095 : 0.0095), new Vector3(-1, 0, 0), mess1.buchsen[i]!, UP, f, -0.012);
      g1.add(lg); detail.push(lg);
    });
    const post = halter1(bs, -0.175, plattenTop);
    const stab = new Mesh(bs.geometrie("ind1:stab", () => new CylinderGeometry(0.003, 0.003, 0.175, 10).rotateZ(Math.PI / 2)), ms.kunststoffGrau);
    stab.position.set(-0.0875, 0, 0);
    g1.add(post, stab);
    detail.push(post);
    const innen = new Group();
    g1.add(innen);
    let etInnen: Sprite | null = null;
    let innenS: ReturnType<typeof spule> | null = null;
    // Beschriftung der Induktionsspule, nie auf dem Orange: im Aufbau unter der Feldspule, von oben davor zwischen den Geräten, in der Schemaansicht darüber
    const setzeEtInnen = () => { if (etInnen) { const [x, y, zz] = ansichtId === "draufsicht" ? [0.028, 0, 0.082] : ansichtId === "schema" ? [0.075, 0.105, -0.02] : [0.02, -0.045, 0.085]; etInnen.position.set(x!, y!, zz!); } };
    const baueInnen = () => {
      if (innenS) { innen.remove(innenS.gruppe); gpuFrei(innenS.gruppe); }
      const n = ringeInduktion(z.Ni);
      // Die Zahl der sichtbaren Drahtreihen ist die Zahl der Ringe: breite = n × Drahtabstand
      innenS = spule(bs, { radius: 0.0235, breite: n * 0.0042, tiefe: 0.009, draht: 0.0042, band: false, anschluss: false });
      innenS.gruppe.rotation.y = Math.PI / 2;
      innen.add(innenS.gruppe);
      entferne(etInnen);
      etInnen = beschr(mitN("Induktionsspule", z.Ni), 0.015, 0x138a5c);
      setzeEtInnen();
      g1.add(etInnen);
    };
    const etFeldSpule = beschr([{ text: "Feldspule" }], 0.015);
    etFeldSpule.position.set(-0.115, 0.09, 0);
    g1.add(etFeldSpule);
    const schema1 = new Group();
    // im Schema statt des Stativs nur ein schlichter Pfosten
    schema1.add(fq(0.016, 0.07, 0.016, 0.002, ms.kunststoffSchwarz, -0.175, plattenTop + 0.035));
    const feldPfeile1: Pfeil[] = [];
    for (let k = 0; k < 6; k++) { const p = new Pfeil(0x2563eb, 0.002, eigen); schema1.add(p.gruppe); feldPfeile1.push(p); }
    const bB1 = beschr([{ text: "B", kursiv: true }], 0.035, 0x2563eb); bB1.position.set(0.175, 0, 0); schema1.add(bB1);
    g1.add(schema1);
    baueInnen();
    return {
      gruppe: g1, schema: schema1, detail, reg, tisch: plattenTop,
      zeichne(t) {
        netz1.an(true);
        // bei t = 0 (Uhr steht, z. B. vor einer Vorhersage) noch kein Ausschlag
        mess1.zeige(t > 0 && t < K.rampe ? -z.Idot / K.idMax * 0.8 : 0);
        const I = stromFeld(z, t);
        feldMat.emissiveIntensity = Math.min(0.6, I / 4);
        const bmax = (MU0 * K.nS * 4) / K.lS;
        const f = 0.1 + 0.9 * Math.min(1, feldSpule(z, t) / bmax);
        feldPfeile1.forEach((p, k) => p.setze(new Vector3(-0.125 + k * 0.05 - 0.02 * f, 0, 0), new Vector3(1, 0, 0), 0.04 * f));
      },
      ansicht(d) {
        // Feldspule von oben: beide Beschriftungen rücken hinter die Spule (im Bild nach oben), frei von Windungen und voneinander
        etFeldSpule.position.set(-0.1, d ? 0.03 : 0.09, d ? -0.075 : 0);
        setzeEtInnen();
      },
      aenderung(alt) { if (alt.Ni !== z.Ni) baueInnen(); },
      farbe() { /* Feldpfeile gibt es nur im Schema */ },
      weg() { feldMat.emissiveIntensity = 0; },
    };
  };

  // =================== Versuch 2: Generator ===================
  const baue2 = (): Aufbau => {
    const g2 = new Group();
    const detail: Object3D[] = [];
    const nord = lack(0xd23b2f), sued = lack(0x2563eb);
    const plattenTop = -0.074;
    const sch = schatten(0.33, 0.16, 0, plattenTop, -0.008);
    g2.add(sch); detail.push(sch);
    // Magnetblöcke mit Polschuhen auf Sockeln, Joch aus lackiertem Stahl bis auf den Tisch
    g2.add(fq(0.044, 0.1, 0.1, 0.004, nord, -0.103, 0), fq(0.044, 0.1, 0.1, 0.004, sued, 0.103, 0));
    const joch = joch2(bs, plattenTop, lackStahl);
    g2.add(joch.gruppe, joch.schrauben); detail.push(joch.schrauben);
    const poleN2 = beschr([{ text: "N" }], 0.026, 0xffffff, true), poleS2 = beschr([{ text: "S" }], 0.026, 0xffffff, true);
    poleN2.position.set(-0.1, 0, 0.056); poleS2.position.set(0.1, 0, 0.056);
    g2.add(poleN2, poleS2);
    // nur die Rückseiten der Tönung: sie liegen hinter den Magnetflächen, der N-Pol bleibt deckend rot (kein Schleier über der Innenfläche)
    const feldMat2 = eigen(new MeshBasicMaterial({ color: FELD_SCHEMA, transparent: true, opacity: 0.1, depthWrite: false, side: BackSide }));
    const feldBox2 = new Mesh(einheit, feldMat2);
    // etwas kleiner als der Raum zwischen den Polen: deckungsgleiche Flächen mit den Polblöcken flackerten als rotes Quadrat (Z-Kampf)
    feldBox2.scale.set(0.146, 0.098, 0.098); g2.add(feldBox2);
    const feldPfeile2 = new FeldPfeile(25, FELD_SCHEMA, 0.0014, eigen);
    for (let k = 0; k < 25; k++) {
      const idx = (k * 7) % 25, i = idx % 5, j = Math.floor(idx / 5);
      feldPfeile2.setze(k, new Vector3(-0.075, (i - 2) * 0.02, (j - 2) * 0.02), new Vector3(1, 0, 0), 0.13);
    }
    g2.add(feldPfeile2.schaft, feldPfeile2.spitze);
    const feldText2 = beschr([{ text: "B", kursiv: true }, { text: ": Feld von N nach S" }], 0.014, 0x2563eb);
    feldText2.position.set(-0.04, -0.116, 0.07); // unter dem N-Sockel, links der Mitte: frei von Feldpfeilen, Magneten, S-Pol und anderen Beschriftungen
    g2.add(feldText2);
    // Lagerung: unten ein Lagerblock auf der Platte, oben ein Arm vom Joch mit Lagerring; Schleifringe auf der Achse, Bürsten am Arm
    const lagerH = 0.031;
    g2.add(fq(0.026, lagerH, 0.026, 0.002, ms.kunststoffSchwarz, 0, plattenTop + lagerH / 2));
    g2.add(fq(0.022, 0.014, 0.062, 0.002, ms.kunststoffSchwarz, 0, 0.056, -0.025), zyl(0.0102, 0.014, ms.kunststoffSchwarz, 0, 0.056, 0));
    // Bürstenhalter am Arm: Pfosten mit zwei dünnen Bürsten, die auf den Schleifringen liegen
    g2.add(fq(0.007, 0.04, 0.0096, 0.001, ms.kunststoffSchwarz, 0.018, 0.0765, 0), fq(0.01, 0.003, 0.007, 0.0005, ms.alu, 0.0127, 0.0775, 0), fq(0.01, 0.003, 0.007, 0.0005, ms.alu, 0.0127, 0.0885, 0));
    const dreh = new Group();
    const spulenRahmen = new Group();
    dreh.add(spulenRahmen);
    const achse = new Mesh(bs.geometrie("ind2:achse", () => new CylinderGeometry(0.0036, 0.0036, 0.155, 16)), ms.chrom);
    achse.position.y = 0.0175;
    dreh.add(achse);
    for (const y of [0.0775, 0.0885]) dreh.add(zyl(0.0078, 0.005, ms.messing, 0, y, 0, 24));
    dreh.add(zyl(0.0058, 0.022, ms.kunststoffSchwarz, 0, 0.083, 0, 16));
    const antrieb = kurbel(bs, plattenTop);
    g2.add(antrieb.gruppe); detail.push(antrieb.gruppe);
    dreh.add(antrieb.scheibe); detail.push(antrieb.scheibe);
    const klotz = anschluss2(bs, plattenTop);
    g2.add(klotz); detail.push(klotz);
    let joche: Mesh[] = [];
    let etSpule: Sprite | null = null;
    // Von oben läge die Beschriftung über der Achse mitten auf der Spule: dann rückt sie hinter die Spule (im Bild nach oben)
    const etSpuleSetzen = () => { if (etSpule) etSpule.position.set(ansichtId === "draufsicht" ? 0 : -0.06, ansichtId === "draufsicht" ? 0.03 : 0.098, ansichtId === "draufsicht" ? -0.08 : 0); };
    let spuleR: ReturnType<typeof rechteckspule> | null = null;
    const baueSpule = () => {
      if (spuleR) { spulenRahmen.remove(spuleR.mesh); spuleR.geometrie.dispose(); }
      // Windungsebene yz (Seiten 0,04 m in y und 0,06 m in z), die Windungen liegen in Richtung x nebeneinander
      spuleR = rechteckspule(bs, { breite: 0.04, tiefe: 0.06, windungen: ringeGenerator(z.Ng), abstand: 0.0035, draht: 0.0015, ecke: 0.006 });
      spuleR.mesh.rotation.z = Math.PI / 2;
      spuleR.mesh.scale.setScalar(1.2); // Drehspule gut sichtbar: 20 % größer als die Rohmaße
      spulenRahmen.add(spuleR.mesh);
      // Spulenträger: oben und unten ein Steg, der die Windungen auf der Achse hält
      for (const j of joche) spulenRahmen.remove(j);
      const breit = (ringeGenerator(z.Ng) - 1) * 0.0035 * 1.2 + 0.008;
      joche = [-1, 1].map((v) => fq(breit, 0.006, 0.014, 0.0015, ms.kunststoffSchwarz, 0, v * 0.0252));
      spulenRahmen.add(...joche);
      entferne(etSpule);
      etSpule = beschr(mitN("Drehspule", z.Ng), 0.014);
      etSpuleSetzen();
      g2.add(etSpule);
    };
    g2.add(dreh);
    // Anschlussklotz rechts neben dem Joch, von dort Kabel zum Messverstärker
    const px = 0.18, py = plattenTop + 0.012;
    const dirX = new Vector3(1, 0, 0);
    const mess2 = kasten("messen", "Messverstärker", 0.09, plattenTop, 0.125);
    g2.add(mess2.gruppe);
    detail.push(...mess2.deko);
    ([[-0.026, "rot", 0], [-0.064, "schwarz", 1]] as [number, IsolierFarbe, number][]).forEach(([zz, f, i]) => {
      const lg = new Group();
      zuleitung(lg, new Vector3(px + 0.0066, py, zz), dirX, mess2.buchsen[i]!, UP, f, plattenTop + 0.012);
      g2.add(lg); detail.push(lg);
    });
    const schema2 = new Group();
    const nPfeil = new Pfeil(0x138a5c, 0.0028, eigen);
    schema2.add(nPfeil.gruppe);
    const bN = beschr([{ text: "n", kursiv: true }], 0.03, 0x138a5c);
    schema2.add(bN);
    g2.add(schema2);
    const aktualisiereFeld = () => {
      const b = z.magnet === 1 ? 0.5 : z.B;
      feldPfeile2.zeige(klemme(Math.round((25 * b) / K.bMax), 3, 25));
      feldMat2.opacity = 0.04 + (0.2 * b) / K.bMax;
    };
    baueSpule(); aktualisiereFeld();
    return {
      gruppe: g2, schema: schema2, detail, reg, tisch: plattenTop,
      zeichne(t) {
        const th = omega(z) * t;
        dreh.rotation.y = th;
        antrieb.rad.rotation.y = th * antrieb.uebersetzung;
        mess2.zeige(Math.sin(th) * 0.9);
        nPfeil.setze(new Vector3(0, 0, 0), new Vector3(Math.cos(th), 0, -Math.sin(th)), 0.07);
        bN.position.set(Math.cos(th) * 0.095, 0.0, -Math.sin(th) * 0.095);
      },
      ansicht() { etSpuleSetzen(); },
      aenderung(alt) {
        if (alt.Ng !== z.Ng) baueSpule();
        if (alt.B !== z.B || alt.magnet !== z.magnet) aktualisiereFeld();
      },
      farbe(schemaAn) {
        const fc = schemaAn ? FELD_SCHEMA : FELD_REAL;
        feldPfeile2.faerbe(fc); feldMat2.color.setHex(fc);
      },
    };
  };

  // =================== Versuch 3: Thomson-Ring ===================
  const baue3 = (): Aufbau => {
    const g3 = new Group();
    const detail: Object3D[] = [];
    // Standfläche: Höhe, auf der Spule, Kern und Netzgerät stehen
    const top = 0.021;
    const sch = schatten(0.14, 0.14, 0, top, 0);
    g3.add(sch); detail.push(sch);
    // Spule mit schwarzem Körper und Kupferlackdraht, Achse senkrecht; der Anschlussblock zeigt nach vorn rechts (zur Kamera)
    const phi = -60;
    const sp = spule(bs, { radius: 0.0235, breite: 0.078, tiefe: 0.012, draht: 0.0024, band: true, anschlussWinkel: phi });
    sp.gruppe.position.y = 0.066;
    sp.gruppe.rotation.x = -Math.PI / 2;
    g3.add(sp.gruppe);
    detail.push(sp.detail);
    // breite Wickelflansche oben und unten wie bei den anderen Spulen (Spulenkörper reicht von y = 0,025 bis 0,107)
    g3.add(zyl(0.0385, 0.004, ms.kunststoffSchwarz, 0, top + 0.002, 0, 32), zyl(0.0385, 0.004, ms.kunststoffSchwarz, 0, 0.109, 0, 32));
    const fuss = spulenFuss(bs, top);
    g3.add(fuss); detail.push(fuss);
    // Eisenkern: kurzer, dunkler gebürsteter Stahl (der Ring springt bei kleiner Spannung gerade vom Kern, bei großer weit darüber)
    const stahl = bs.material("ind3:stahl2", () => { const m = ms.alu.clone(); m.color.setHex(0x6b7078); m.metalness = 0.45; m.roughness = 0.5; return m; });
    const kern3 = new Mesh(bs.geometrie("ind3:kern3", () => drehkoerper([[0, -0.135], [0.0145, -0.135], [0.0145, 0.1335], [0.013, 0.135], [0, 0.135]], bs.seg(32, 20))), stahl);
    kern3.position.y = top + 0.135;
    const netz3 = kasten("quelle", "Netzgerät mit Taster", 0.13, top, 0.035);
    g3.add(kern3, netz3.gruppe);
    detail.push(...netz3.deko);
    const ringMat = bs.material("ind3:ring", () => new MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.85, roughness: 0.28 }));
    const ringZu = new Mesh(aluRing(bs, 0), ringMat);
    // der aufgeschnittene Ring: Lücke deutlich, zur Kamera (rechts vorn) gedreht
    const ringAuf = new Mesh(aluRing(bs, 0.8), ringMat);
    for (const r of [ringZu, ringAuf]) { r.rotation.x = Math.PI / 2; }
    ringAuf.rotation.z = 1.45;
    const ringHalter = new Group();
    ringHalter.add(ringZu, ringAuf);
    const etRingZu = beschr([{ text: "Ring" }], 0.016), etRingAuf = beschr([{ text: "Ring" }], 0.016);
    etRingZu.position.set(-0.055, 0.012, 0); etRingAuf.position.set(-0.055, 0.012, 0);
    ringHalter.add(etRingZu, etRingAuf);
    const yRuhe = 0.111 + 0.0055 + 0.001;
    g3.add(ringHalter);
    // Kabel an den Buchsen des Anschlussblocks, seitlich nach rechts hinten
    g3.updateMatrixWorld(true);
    const nl = new Vector3(Math.cos((phi * Math.PI) / 180), Math.sin((phi * Math.PI) / 180), 0).transformDirection(sp.gruppe.matrixWorld);
    sp.buchsenPunkte.forEach((p, i) => {
      const mund = p.clone().applyMatrix4(sp.gruppe.matrixWorld);
      const f: IsolierFarbe = i === 0 ? "rot" : "schwarz";
      const lg = new Group();
      // Weg über den Tisch hinter das Netzgerät und von hinten oben in die Stecker, nie durch das Gehäuse
      const bu = netz3.buchsen[i]!;
      const weg = i === 0
        ? [new Vector3(0.068, top + 0.004, 0.052), new Vector3(0.084, top + 0.003, 0.006), new Vector3(bu.x - 0.014, top + 0.024, -0.008), new Vector3(bu.x - 0.009, top + 0.068, 0.006)]
        : [new Vector3(0.056, top + 0.003, 0.038), new Vector3(0.08, top + 0.003, -0.016), new Vector3(bu.x + 0.014, top + 0.024, -0.012), new Vector3(bu.x + 0.009, top + 0.068, 0.006)];
      zuleitung(lg, mund, nl, bu, UP, f, top + 0.012, weg);
      g3.add(lg); detail.push(lg);
    });
    const etSpule3 = beschr([{ text: "Spule" }], 0.016), etKern3 = beschr([{ text: "Eisenkern" }], 0.016);
    etSpule3.position.set(-0.066, 0.066, 0); etKern3.position.set(-0.082, 0.27, 0);
    g3.add(etSpule3, etKern3);
    const schema3 = new Group();
    const kraft3 = new Pfeil(0x138a5c, 0.0028, eigen);
    const feld3: Pfeil[] = [];
    for (const y of [0.118, 0.148, 0.178]) { const p = new Pfeil(0x2563eb, 0.0016, eigen); p.setze(new Vector3(0.016, y, 0), new Vector3(0, 1, 0), 0.03); schema3.add(p.gruppe); feld3.push(p); }
    const stromPfeile: Pfeil[] = [];
    for (let k = 0; k < 4; k++) { const p = new Pfeil(0xd97706, 0.0022, eigen); schema3.add(p.gruppe); stromPfeile.push(p); }
    const bF = beschr([{ text: "F", kursiv: true }], 0.03, 0x138a5c), bBr = beschr([{ text: "B", kursiv: true }], 0.03, 0x2563eb), bI = beschr([{ text: "I", kursiv: true }, { text: "Ring", tief: true }], 0.03, 0xd97706);
    schema3.add(kraft3.gruppe, bF, bBr, bI);
    g3.add(schema3);
    return {
      gruppe: g3, schema: schema3, detail, reg, tisch: top,
      zeichne(t) {
        const h = ringHoehe(z, t);
        ringHalter.position.y = yRuhe + h;
        ringZu.visible = z.ring === 0; ringAuf.visible = z.ring === 1;
        etRingZu.visible = z.ring === 0; etRingAuf.visible = z.ring === 1;
        const an = z.an;
        netz3.an(an);
        kraft3.gruppe.visible = an && z.ring === 0 && h > 0.001;
        kraft3.setze(new Vector3(0.0, yRuhe + h + 0.02, 0), new Vector3(0, 1, 0), 0.08);
        bF.position.set(-0.03, yRuhe + h + 0.075, 0);
        bBr.position.set(0.04, 0.185, 0);
        bI.position.set(0.045, yRuhe + h + 0.02, 0.0);
        const zeigeStrom = an && z.ring === 0 && t < 1.2;
        stromPfeile.forEach((p, k) => {
          p.gruppe.visible = zeigeStrom;
          const w = (k * Math.PI) / 2;
          const pos = new Vector3(Math.cos(w) * 0.025, yRuhe + h, -Math.sin(w) * 0.025);
          const tang = new Vector3(Math.sin(w), 0, Math.cos(w));
          p.setze(pos.addScaledVector(tang, -0.011), tang, 0.014);
        });
      },
      ansicht() { /* keine ansichtsabhängigen Teile */ },
      aenderung() { /* Zustand wirkt nur im Zeichnen */ },
      farbe() { /* keine umzufärbenden Teile */ },
    };
  };

  // =================== Aktualisieren ===================
  const BAUER = [baue0, baue1, baue2, baue3];
  let aktiv!: Aufbau;
  /** Alten Aufbau aus der Szene nehmen und alles freigeben, was nur ihm gehörte */
  const entsorgeAufbau = (a: Aufbau) => {
    a.weg?.();
    scene.remove(a.gruppe);
    a.gruppe.traverse((c) => { const s = c as Sprite; if (s.isSprite) { s.material.map?.dispose(); s.material.dispose(); } });
    for (const s of a.reg.etiketten) { const i = etiketten.findIndex((e) => e.s === s); if (i >= 0) etiketten.splice(i, 1); }
    gpuFrei(a.gruppe);
    for (const m of a.reg.mats) entsorgeMaterial(m);
  };
  const ansichtAnwenden = () => aktiv.ansicht(ansichtId === "draufsicht");
  const hell = () => {
    const schemaAn = modus === "schema";
    lab.setSchema(schemaAn);
    lackStahl.color.setHex(schemaAn ? 0xb4bdc8 : 0x3f4854);
    bockLack.color.setHex(schemaAn ? 0xc3cbd5 : 0x23272e);
    aktiv.schema.visible = schemaAn;
    for (const d of aktiv.detail) d.visible = !schemaAn;
    for (const e of etiketten) e.s.material.color.setHex(schemaAn ? e.schema : e.real);
    aktiv.farbe(schemaAn);
  };
  const setzeVersuch = () => {
    const nr = versuchNr(z.versuch);
    if (aktiv) entsorgeAufbau(aktiv);
    reg = { mats: [], etiketten: [] };
    aktiv = BAUER[nr]!();
    scene.add(aktiv.gruppe);
    lab.kulisse.position.y = aktiv.tisch;
    Object.assign(poseTabelle, posenFuer(nr));
    B.setAnsicht(ansichtId);
    ansichtAnwenden();
    hell();
  };

  B.beiZeichnen(() => aktiv.zeichne(uhr.t));
  setzeVersuch();

  return {
    setZustand(neu) {
      const alt = z;
      z = normalisiere(neu);
      if (alt.versuch !== z.versuch) setzeVersuch();
      else { aktiv.aenderung(alt); hell(); }
      // Thomson-Ring: Zum Umbauen (Ring, Spannung) geht die Spule aus. Sonst spränge der Ring bei eingeschalteter Spule, obwohl sich kein Fluss ändert.
      // Hier in der Szene, weil sie immer da ist (die Diagramme können ausgeblendet sein).
      if (z.versuch === 3 && z.an && (alt.versuch !== 3 || alt.ring !== z.ring || alt.U0 !== z.U0)) opts.onAendern("an", false);
    },
    setModus(m) { modus = m; B.hintergrund(FARBEN[m].bg); hell(); },
    setAnsicht(id) { ansichtId = id; B.setAnsicht(id); ansichtAnwenden(); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
