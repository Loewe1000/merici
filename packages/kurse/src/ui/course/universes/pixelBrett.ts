/**
 * Die Leinwand der Malwelt: Mosaikfelder in einem Holzrahmen mit Spalten- und Zeilennummern. Ein Feld ist eine Szeneneinheit, das Brett
 * liegt um den Ursprung (Spalte 0 links, Zeile 0 hinten), Felder oben bei y = 0. Felder, Schraffur und Zahlen sind je EIN Netz.
 */
import * as THREE from "three";
import { markedAt, numberAt, startColour, type PixelSetup } from "../../../course/universes/pixel";
import { Bau, FARBE, klemme } from "../welt";
import { textur } from "../welt/schild";
import { DICKE, KANTE } from "./pixelAufbau";
import { feldFarbe, helleZahl, LEER, MARKE } from "./pixelFarben";

/** Kantenlänge eines Mosaikfelds; dazwischen liegt die Fuge */
export const FELD = 0.95;
/** Frische Farbe liegt als dünne Schicht auf dem Feld */
const SCHICHT = 0.035;
const NULL = new THREE.Matrix4().makeScale(0, 0, 0);
/** Leiste, bis die Bühne ihre Größe kennt (dann rechnet pixelAufbau.ts) */
const LEISTE_ANFANG = 0.64;
const HOLZ = "#8b5632";
const HOLZ_HELL = "#a3683e";

function zeichne(groesse: number, male: (g: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = groesse;
  male(c.getContext("2d")!, groesse);
  const t = textur(c);
  t.anisotropy = 8;
  return t;
}
const liegend = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });

/** Zahlen 0 bis 24 in einem Bild; jede Zahl ein liegendes Quadrat, Farbe je Zahl änderbar, alles EIN Zeichenaufruf. */
class Zahlen {
  readonly netz: THREE.Mesh;
  private farbe: THREE.BufferAttribute;
  private ort: THREE.BufferAttribute;
  private static bild(): THREE.CanvasTexture {
    return zeichne(1024, (g, s) => {
      const z = s / 5;
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let i = 0; i < 25; i++) {
        g.font = `800 ${z * (i > 9 ? 0.72 : 0.86)}px "DM Sans Variable", system-ui, sans-serif`;
        g.fillText(String(i), ((i % 5) + 0.5) * z, (Math.floor(i / 5) + 0.54) * z);
      }
    });
  }
  constructor(private liste: { wert: number; x: number; y: number; z: number; g: number }[]) {
    const n = liste.length;
    const geo = new THREE.BufferGeometry();
    const uv = new Float32Array(n * 8);
    const index: number[] = [];
    liste.forEach(({ wert }, i) => {
      const [u, v] = [(wert % 5) / 5, 1 - Math.floor(wert / 5) / 5];
      uv.set([u, v, u + 0.2, v, u + 0.2, v - 0.2, u, v - 0.2], i * 8);
      index.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
    });
    this.ort = new THREE.BufferAttribute(new Float32Array(n * 12), 3);
    this.farbe = new THREE.BufferAttribute(new Float32Array(n * 12), 3);
    geo.setAttribute("position", this.ort);
    geo.setAttribute("color", this.farbe);
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(index);
    const mat = liegend(Zahlen.bild());
    mat.vertexColors = true;
    this.netz = new THREE.Mesh(geo, mat);
    this.netz.frustumCulled = false;
    this.netz.renderOrder = 3;
    liste.forEach((_, i) => this.lege(i));
  }
  /** Verschiebt eine Zahl gegen ihren Platz (dx, dz) und ändert ihre Größe */
  lege(i: number, dx = 0, dz = 0, skala = 1, hoehe = 0): void {
    const { x, y, z, g } = this.liste[i];
    const h = (g * skala) / 2;
    const [a, b, o] = [x + dx, z + dz, y + hoehe];
    (this.ort.array as Float32Array).set([a - h, o, b - h, a + h, o, b - h, a + h, o, b + h, a - h, o, b + h], i * 12);
    this.ort.needsUpdate = true;
  }
  faerbe(i: number, farbe: string): void {
    const c = new THREE.Color(farbe);
    for (let k = 0; k < 4; k++) this.farbe.setXYZ(i * 4 + k, c.r, c.g, c.b);
    this.farbe.needsUpdate = true;
  }
  raeume(): void {
    const m = this.netz.material as THREE.MeshBasicMaterial;
    this.netz.geometry.dispose();
    m.map?.dispose();
    m.dispose();
  }
}

export class Brett {
  readonly gruppe = new THREE.Group();
  private felder: THREE.InstancedMesh;
  private feldMaterial = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55 });
  private kleckMaterial = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 });
  private schraffur: { netz: THREE.InstancedMesh; rand: THREE.InstancedMesh; nummer: Map<number, number> } | null = null;
  private zahlen: { feld: Zahlen; nummer: Map<number, number> } | null = null;
  private achsen!: Zahlen;
  private rahmen: THREE.Mesh | null = null;
  /** Breite der Leiste mit den Nummern in Feldern */
  private leiste = 0;
  private marken: THREE.InstancedMesh;
  private kleck: THREE.Mesh;
  /** Rand um das Feld des Roboters, roter Rand um das zuletzt falsch bemalte Feld und ruhiger, schmalerer um die früheren */
  private hier: THREE.Mesh;
  private daneben: THREE.Mesh;
  private frueher: THREE.InstancedMesh;
  private farben: string[][] = [];
  private roboter = { col: 0, row: 0 };
  private m = new THREE.Matrix4();
  private c = new THREE.Color();
  /** Ausgleich des Lampenlichts am Abend: die Malfarben bleiben klar */
  private licht = new THREE.Color("#ffffff");

  constructor(private setup: PixelSetup, readonly cols: number, readonly rows: number, private holz: THREE.Material) {
    const { gruppe } = this;
    const feld = new Bau().quader(FELD, 0.16, FELD, "#ffffff", { p: [0, -0.08, 0] }, 0.045).geometrie();
    feld.deleteAttribute("color");
    this.felder = new THREE.InstancedMesh(feld, this.feldMaterial, cols * rows);
    this.felder.receiveShadow = true;
    this.felder.frustumCulled = false;
    gruppe.add(this.felder);

    // Das Schild der aktuellen Spalte und Zeile leuchtet; es ist so groß wie die Leiste des Rahmens
    const schild = new THREE.CylinderGeometry(0.367, 0.383, 0.03, 28);
    this.marken = new THREE.InstancedMesh(schild, new THREE.MeshStandardMaterial({ color: FARBE.gelb, roughness: 0.4 }), 2);
    this.marken.frustumCulled = false;
    this.marken.receiveShadow = true;
    gruppe.add(this.marken);

    const markiert: number[] = [];
    const beziffert: { wert: number; x: number; y: number; z: number; g: number; i: number }[] = [];
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        if (markedAt(setup, col, row)) markiert.push(i);
        const wert = numberAt(setup, col, row);
        if (wert > 0) beziffert.push({ wert, x: this.x(col), y: 0.012, z: this.z(row), g: 0.8, i });
      }
    if (markiert.length) {
      const flaeche = new THREE.PlaneGeometry(FELD, FELD).rotateX(-Math.PI / 2);
      const [netz, rand] = [false, true].map((nurRand) => {
        const n = new THREE.InstancedMesh(flaeche, liegend(zeichne(256, (z, s) => maleSchraffur(z, s, nurRand))), markiert.length);
        n.renderOrder = 1;
        n.frustumCulled = false;
        gruppe.add(n);
        return n;
      });
      this.schraffur = { netz, rand, nummer: new Map(markiert.map((i, k) => [i, k])) };
    }
    if (beziffert.length) {
      this.zahlen = { feld: new Zahlen(beziffert), nummer: new Map(beziffert.map(({ i }, k) => [i, k])) };
      gruppe.add(this.zahlen.feld.netz);
    }

    this.kleck = new THREE.Mesh(kleckGeometrie(), this.kleckMaterial);
    this.kleck.receiveShadow = true;
    this.kleck.visible = false;
    this.kleck.frustumCulled = false;
    gruppe.add(this.kleck);

    const ring = new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2);
    const rahmen = (farbe: string, dick: number) => {
      const r = new THREE.Mesh(ring, liegend(zeichne(256, (z, s) => maleRing(z, s, farbe, dick))));
      r.renderOrder = 2;
      return r;
    };
    this.hier = rahmen("#15747c", 13);
    this.daneben = rahmen(FARBE.fehler, 21);
    this.daneben.visible = false;
    this.frueher = new THREE.InstancedMesh(ring, liegend(zeichne(256, (z, s) => maleRing(z, s, FARBE.fehler, 12, 44))), cols * rows);
    this.frueher.renderOrder = 2;
    this.frueher.frustumCulled = false;
    this.frueher.count = 0;
    this.frueher.visible = false;
    gruppe.add(this.hier, this.daneben, this.frueher);
    this.rahme(LEISTE_ANFANG);
  }
  /** Baut den Rahmen mit den Nummern: oben und links die Leiste (Breite in Feldern, je nach Bühne), rechts und unten eine schmale Kante. */
  rahme(leiste: number): void {
    if (Math.abs(leiste - this.leiste) < 0.005) return;
    this.leiste = leiste;
    const { cols, rows, gruppe } = this;
    if (this.rahmen) {
      this.rahmen.removeFromParent();
      this.rahmen.geometry.dispose();
      this.achsen.netz.removeFromParent();
      this.achsen.raeume();
    }
    // Vier Leisten (seitliche zwischen den langen), innen eine Messingkante, darunter die Fugenplatte
    const bau = new Bau();
    const oben = 0.05;
    const mx = (KANTE - leiste) / 2;
    for (const s of [-1, 1]) {
      const w = s < 0 ? leiste : KANTE;
      bau.quader(cols + leiste + KANTE, DICKE, w - 0.05, HOLZ, { p: [mx, oben - DICKE / 2, s * (rows / 2 + w / 2 + 0.025)] }, 0.07);
      bau.quader(w - 0.05, DICKE - 0.01, rows + 0.1, HOLZ_HELL, { p: [s * (cols / 2 + w / 2 + 0.025), oben - DICKE / 2 - 0.004, 0] }, 0.07);
      bau.quader(cols + 0.14, 0.12, 0.07, FARBE.messing, { p: [0, 0, s * (rows / 2 + 0.035)] }, 0.02);
      bau.quader(0.07, 0.12, rows + 0.14, FARBE.messing, { p: [s * (cols / 2 + 0.035), 0, 0] }, 0.02);
      for (const q of [-1, 1]) bau.rohr(0.05, 0.05, 0.03, FARBE.messing, { p: [s * (cols / 2 + w - 0.13), oben + 0.005, q * (rows / 2 + (q < 0 ? leiste : KANTE) - 0.13)] }, 12);
    }
    bau.quader(cols + 0.1, 0.1, rows + 0.1, "#b9a27f", { p: [0, -0.13, 0] }, 0);
    this.rahmen = bau.netz(this.holz);
    // Nummern: Spalten hinten, Zeilen links
    const g = leiste * 0.9;
    this.achsen = new Zahlen([
      ...Array.from({ length: cols }, (_, i) => ({ wert: i, x: this.x(i), y: oben + 0.02, z: -rows / 2 - leiste / 2, g })),
      ...Array.from({ length: rows }, (_, i) => ({ wert: i, x: -cols / 2 - leiste / 2, y: oben + 0.02, z: this.z(i), g })),
    ]);
    gruppe.add(this.rahmen, this.achsen.netz);
    this.nummern();
  }
  /** Hebt die Nummern der aktuellen Spalte und Zeile hervor */
  private nummern(): void {
    const { col, row } = this.roboter;
    const { leiste } = this;
    for (let i = 0; i < this.cols + this.rows; i++) this.achsen.faerbe(i, i === col || i === this.cols + row ? "#3a2414" : "#fff1d3");
    const lege = (i: number, x: number, z: number) => this.marken.setMatrixAt(i, this.m.makeScale(leiste, 1, leiste).setPosition(x, 0.05, z));
    lege(0, this.x(col), -this.rows / 2 - leiste / 2);
    lege(1, -this.cols / 2 - leiste / 2, this.z(row));
    this.marken.instanceMatrix.needsUpdate = true;
  }
  x(col: number): number { return col - (this.cols - 1) / 2; }
  z(row: number): number { return row - (this.rows - 1) / 2; }
  /** Höhe der Oberfläche eines Felds */
  hoehe(farbe: string): number { return farbe ? SCHICHT : 0; }

  /** Stellt ein Feld ohne Bewegung ein */
  feld(col: number, row: number, farbe: string): void {
    const i = row * this.cols + col;
    (this.farben[row] ??= [])[col] = farbe;
    const y = this.hoehe(farbe);
    this.felder.setMatrixAt(i, this.m.makeTranslation(this.x(col), y, this.z(row)));
    this.felder.setColorAt(i, this.c.set(feldFarbe(farbe)));
    this.felder.instanceMatrix.needsUpdate = true;
    this.felder.instanceColor!.needsUpdate = true;
    this.schraffiere(col, row, farbe);
    this.zahl(col, row, farbe);
  }
  alle(zellen: string[][], ausser?: { col: number; row: number }): void {
    zellen.forEach((zeile, row) => zeile.forEach((farbe, col) => { if (!(ausser?.col === col && ausser.row === row)) this.feld(col, row, farbe); }));
  }
  /** Unberührte markierte Felder sind schraffiert, bemalte behalten nur kleine Eckwinkel (die Farbe bleibt unverfälscht) */
  private schraffiere(col: number, row: number, farbe: string): void {
    const k = this.schraffur?.nummer.get(row * this.cols + col);
    if (k === undefined) return;
    const { netz, rand } = this.schraffur!;
    const frisch = farbe === startColour(this.setup, col, row);
    this.m.makeTranslation(this.x(col), this.hoehe(farbe) + 0.008, this.z(row));
    netz.setMatrixAt(k, frisch ? this.m : NULL);
    rand.setMatrixAt(k, frisch ? NULL : this.m);
    netz.instanceMatrix.needsUpdate = rand.instanceMatrix.needsUpdate = true;
  }
  private zahl(col: number, row: number, farbe: string): void {
    const k = this.zahlen?.nummer.get(row * this.cols + col);
    if (k === undefined) return;
    this.zahlen!.feld.faerbe(k, helleZahl(farbe) ? "#ffffff" : FARBE.tinte);
    // Unter dem Roboter rückt die Zahl klein in die Ecke, damit sie lesbar bleibt
    const hier = this.roboter.col === col && this.roboter.row === row;
    this.zahlen!.feld.lege(k, hier ? -0.355 : 0, hier ? 0.335 : 0, hier ? 0.33 : 1, this.hoehe(farbe));
  }
  /** Der Roboter steht jetzt auf diesem Feld: Nummern am Rahmen und Feldrand folgen */
  stehe(col: number, row: number): void {
    const alt = this.roboter;
    this.roboter = { col, row };
    for (const p of [alt, this.roboter]) this.zahl(p.col, p.row, this.farben[p.row]?.[p.col] ?? "");
    this.nummern();
  }
  /** Der Rand um das Feld fährt mit dem Roboter mit */
  rand(col: number, row: number, hoehe: number): void { this.hier.position.set(this.x(col), hoehe + 0.014, this.z(row)); }
  /** Rote Ränder um alle falsch bemalten Felder; beim neuen (`neu`) lässt `t` von 0 bis 1 den Rand aufspringen, die früheren bleiben ruhig. */
  falsch(felder: Iterable<number>, neu: number | null, t = 1): void {
    const ort = (nummer: number): [number, number, number] => {
      const [col, row] = [nummer % this.cols, Math.floor(nummer / this.cols)];
      return [this.x(col), this.hoehe(this.farben[row]?.[col] ?? "") + 0.018, this.z(row)];
    };
    let n = 0;
    for (const f of felder) if (f !== neu) this.frueher.setMatrixAt(n++, this.m.makeTranslation(...ort(f)));
    this.frueher.count = n;
    this.frueher.visible = n > 0;
    this.frueher.instanceMatrix.needsUpdate = true;
    this.daneben.visible = neu !== null;
    if (neu === null) return;
    this.daneben.position.set(...ort(neu));
    this.daneben.scale.setScalar(1 + 0.45 * Math.sin(Math.PI * klemme(t)) * (1 - klemme(t)));
  }
  /**
   * Farbe breitet sich aus: vom Ansatzpunkt (dx, dz) der Walze läuft ein Klecks mit unruhigem Rand los und füllt das ganze Quadrat.
   * t = 0 nichts, t = 1 volles Feld.
   */
  kleckse(col: number, row: number, farbe: string, t: number, dx: number, dz: number, hoehe: number): void {
    this.kleck.visible = t > 0;
    if (t <= 0) return;
    this.kleckMaterial.color.set(feldFarbe(farbe)).multiply(this.licht);
    const ort = this.kleck.geometry.attributes.position as THREE.BufferAttribute;
    const h = FELD / 2;
    const [ax, az] = [dx * (1 - t), dz * (1 - t)];
    const r = t * t * 0.25 + t * 0.85;
    ort.setXYZ(0, ax, 0, az);
    for (let i = 1; i < ort.count; i++) {
      const w = ((i - 1) / (ort.count - 2)) * Math.PI * 2;
      const [cx, cz] = [Math.cos(w), Math.sin(w)];
      const kante = Math.min(cx > 1e-6 ? (h - ax) / cx : cx < -1e-6 ? (-h - ax) / cx : 9, cz > 1e-6 ? (h - az) / cz : cz < -1e-6 ? (-h - az) / cz : 9);
      const unruhig = r * (1 + (1 - t) * (0.16 * Math.sin(w * 3 + 0.7) + 0.13 * Math.sin(w * 5 + 2) + 0.08 * Math.sin(w * 11)));
      const l = t >= 1 ? kante : Math.min(kante, unruhig);
      ort.setXYZ(i, ax + cx * l, 0, az + cz * l);
    }
    ort.needsUpdate = true;
    this.kleck.position.set(this.x(col), hoehe + 0.006, this.z(row));
  }
  /** Tag (0) oder Abend (1) */
  abend(a: 0 | 1): void {
    this.licht.setRGB(...(a ? [1.34, 1.9, 3] : [1.05, 1.1, 1.26]) as [number, number, number]);
    this.feldMaterial.color.copy(this.licht);
  }
}

function kleckGeometrie(n = 72): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const normale = new Float32Array((n + 2) * 3);
  for (let i = 0; i < n + 2; i++) normale[i * 3 + 1] = 1;
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((n + 2) * 3), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normale, 3));
  g.setIndex(Array.from({ length: n }, (_, i) => [0, i + 2, i + 1]).flat());
  return g;
}
/** Schraffur oder (schon bemalt) vier Eckwinkel. Beides liegt auf einem hellen Saum, damit es auch auf blauen und schwarzen Feldern zu sehen ist. */
function maleSchraffur(g: CanvasRenderingContext2D, s: number, nurEcken: boolean): void {
  g.lineCap = g.lineJoin = "round";
  const zuege: [breite: number, farbe: string][] = nurEcken ? [[0.05, LEER], [0.026, MARKE]] : [[0.105, LEER], [0.055, MARKE]];
  if (nurEcken) {
    const [r, l] = [s * 0.13, s * 0.13];
    for (const [breite, farbe] of zuege) {
      g.lineWidth = s * breite;
      g.strokeStyle = farbe;
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const [ex, ey, dx, dy] = [x ? s - r : r, y ? s - r : r, x ? -l : l, y ? -l : l];
        g.beginPath();
        g.moveTo(ex + dx, ey);
        g.lineTo(ex, ey);
        g.lineTo(ex, ey + dy);
        g.stroke();
      }
    }
    return;
  }
  const rand = s * 0.06;
  g.save();
  g.beginPath();
  g.roundRect(rand, rand, s - 2 * rand, s - 2 * rand, s * 0.05);
  g.fillStyle = "rgba(194,71,122,.13)";
  g.fill();
  g.clip();
  for (const [breite, farbe] of [[0.1, LEER], [0.05, "#c95788"]] as const) {
    g.lineWidth = s * breite;
    g.strokeStyle = farbe;
    for (let i = -s; i < s * 2; i += s * 0.165) {
      g.beginPath();
      g.moveTo(i, s);
      g.lineTo(i + s, 0);
      g.stroke();
    }
  }
  g.restore();
  g.beginPath();
  g.roundRect(rand, rand, s - 2 * rand, s - 2 * rand, s * 0.05);
  for (const [breite, farbe] of zuege) {
    g.lineWidth = s * breite;
    g.strokeStyle = farbe;
    g.stroke();
  }
}
/** Rand um das aktuelle Feld: farbig mit hellem Saum, damit er auf jeder Feldfarbe zu sehen ist */
function maleRing(g: CanvasRenderingContext2D, s: number, farbe: string, dick: number, innen = 21): void {
  for (const [b, f] of [[dick + 11, "#ffffff"], [dick, farbe]] as [number, string][]) {
    g.lineWidth = b;
    g.strokeStyle = f;
    g.beginPath();
    g.roundRect(innen, innen, s - 2 * innen, s - 2 * innen, 18);
    g.stroke();
  }
}
