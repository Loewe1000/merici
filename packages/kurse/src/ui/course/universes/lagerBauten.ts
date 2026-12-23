/**
 * Greifarm-Lager: alles, worauf Kisten stehen. Rampe mit nummerierten Plätzen, Hilfsregal, Stapelschächte, Stäbe für Hanoi, Förderband und
 * der Suchbaum als Holzgerüst vor einem Segel. Starre Teile landen in einem gemeinsamen `Bau`, nur Bewegliches bekommt eigene Netze.
 */
import * as THREE from "three";
import { Bau, dielen, FARBE, Q, weltMaterial, type V3 } from "../welt";
import { AUX_Y, AUX_Z, BELT_STEP, BELT_TOP, KAI_Y, rightEdge, SPACING, type LagerLayout } from "./lagerLayout";
import { beschriftung, HOLZDUNKEL, type Wort } from "./lagerKisten";

/** Schräge Leiste vor einer Reihe: Oberkante hinten bei z = VORN, sie fällt zur Kamera hin ab und trägt die Nummern. */
const VORN = 0.6;
const FALL = 0.34;
/** Breite Lager sieht man von weiter weg: Dort ist die Leiste tiefer und die Schrift größer, wenn davor kein Abstellplatz liegt. */
const leisteTief = (L: LagerLayout, tauschplatz: boolean) => (L.tower || L.beltSlot >= 0 || (L.count > 8 && !tauschplatz) ? 0.5 : 0.24);
const BOHLEN = ["#d5a066", "#cc9459", "#dbaa71"];

export interface Bauten {
  /** Rahmen um einen Platz (Schlüssel wie in state.seen): sichtbar, sobald die Kamera ihn gelesen hat */
  marken: Map<string, THREE.Object3D>;
  /** Lattenband: Verschiebung der Latten in Weltmaß */
  band: ((weg: number) => void) | null;
  baum: Suchbaum | null;
}

export function baueLager(scene: THREE.Scene, L: LagerLayout, mat: THREE.Material, renderer: THREE.WebGLRenderer, zeigt: { nummern: boolean; tauschplatz: boolean }, neu: () => void): Bauten {
  const b = new Bau();
  const marken = new Map<string, THREE.Object3D>();
  const tief = leisteTief(L, zeigt.tauschplatz);
  const lang = Math.hypot(FALL, tief);
  const kipp = Math.atan2(tief, FALL);
  // Gelesener Platz: leuchtender Rahmen am Boden (vorn breiter, er schaut unter der Kiste hervor) und ein Rand um die Nummer auf dunklem Grund
  const rahmenForm = rahmen(new Bau(), MARKE, 0.1, 0.055)
    .quader(1.17, 0.03, 0.12, MARKE, { p: [0, 0.015, 0.575] }, 0)
    .quader(1.06, lang - 0.02, 0.012, MARKE, { p: [0, -FALL / 2, VORN + tief / 2 + 0.004], r: [-kipp, 0, 0] }, 0)
    .quader(0.94, lang - 0.12, 0.012, "#6e2600", { p: [0, -FALL / 2 + 0.006 * Math.sin(kipp), VORN + tief / 2 + 0.004 + 0.006 * Math.cos(kipp)], r: [-kipp, 0, 0] }, 0)
    .geometrie();
  const markenMaterial = weltMaterial({ emissive: "#ff6a00", emissiveIntensity: 0.1 });
  const marke = (key: string, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(rahmenForm, markenMaterial);
    m.position.set(x, y + 0.012, z);
    m.visible = false;
    m.receiveShadow = true;
    scene.add(m);
    marken.set(key, m);
  };
  const schrift = (worte: Wort[], links: number, rechts: number, y: number, z: number) => {
    const breite = rechts - links;
    const m = beschriftung(worte.map((w) => ({ ...w, x: w.x - (links + rechts) / 2 })), breite, lang, renderer, neu);
    m.position.set((links + rechts) / 2, y - FALL / 2 + 0.03 * Math.sin(kipp), z + VORN + tief / 2 + 0.03 * Math.cos(kipp));
    m.rotation.x = -kipp;
    scene.add(m);
  };

  // ---- Rampe mit der vorderen Reihe
  const links = Math.min(-0.72, L.xMin - 0.15);
  const rechts = rightEdge(L) + (L.tower ? 0.3 : 0.72);
  rampe(b, links, rechts, 0, 0, L.zBack, -KAI_Y, VORN + tief);
  const worte: Wort[] = [];
  for (let i = 0; i < L.count; i++) {
    const x = i * SPACING;
    const stapel = L.stacks.includes(i);
    if (i === L.beltSlot) {
      const ende = x - L.beltCapacity * BELT_STEP;
      // Ein kurzes Band hat weniger Platz für die drei Wörter.
      const wort = Math.min(0.8, L.beltCapacity * 0.125);
      worte.push({ text: String(i), x }, { text: "vorn", x: x - 0.42, wort, rand: "right" }, { text: "Band", x: (x + ende) / 2 - 0.1, wort }, { text: "hinten", x: ende - 0.33, wort, rand: "left" });
    } else {
      worte.push({ text: String(i), x });
      platz(b, x, 0, 0, stapel);
      if (stapel) (L.discs ? stab : schacht)(b, x, L.pfosten);
      marke(`f${i}`, x, 0, 0);
    }
  }
  schrift(worte, links, rechts, 0, 0);
  if (L.stacks.length) stapelSchilder(b, scene, L, renderer, neu);

  // ---- Hilfsregal: höhere Rampe dahinter
  if (L.aux) {
    const ende = (L.aux - 1) * SPACING + 0.72;
    rampe(b, -0.72, ende, AUX_Y, -AUX_Z, L.zBack, AUX_Y, -AUX_Z + VORN + 0.08);
    for (let i = 0; i < L.aux; i++) {
      platz(b, i * SPACING, AUX_Y, -AUX_Z, false);
      marke(`a${i}`, i * SPACING, AUX_Y, -AUX_Z);
    }
    schrift(Array.from({ length: L.aux }, (_, i) => ({ text: String(i), x: i * SPACING })), -0.72, ende, AUX_Y, -AUX_Z);
    tafel(b, scene, "Hilfsregal", (L.aux - 1) * SPACING - 0.85, AUX_Y, L.zBack + 0.12, renderer, neu);
  }

  const band = L.beltSlot >= 0 ? foerderband(scene, b, L) : null;
  const baum = L.tower ? new Suchbaum(scene, b, L, mat, marken, markenMaterial, zeigt.nummern, renderer, neu) : null;
  scene.add(b.netz(mat));
  return { marken, band, baum };
}

/** Bohlenrampe von links bis rechts, Oberkante y, Reihe bei z; vorn die dunkle Nummernleiste, Kanten aus Stein */
function rampe(b: Bau, links: number, rechts: number, y: number, z: number, hinten: number, hoch: number, fuss: number) {
  const [mitte, breite] = [(links + rechts) / 2, rechts - links];
  const tiefe = z + VORN - hinten;
  dielen(b, breite, tiefe, { x: mitte, y, z: (z + VORN + hinten) / 2, brett: 0.4, farben: BOHLEN });
  b.quader(breite - 0.04, hoch - 0.06, tiefe - 0.04, FARBE.steinDunkel, { p: [mitte, y - 0.08 - (hoch - 0.06) / 2, (z + VORN + hinten) / 2] }, 0);
  // Leiste: Keil mit dunklem Brett, oben und unten eine helle Kante
  const keil = [[0, 0.01], [-(fuss - z - VORN), -FALL], [0, -FALL]] as [number, number][];
  b.platte(keil, breite, HOLZDUNKEL, { p: [mitte, y, z + VORN], r: [0, Q, 0] });
  b.quader(breite, 0.05, 0.07, FARBE.holzHell, { p: [mitte, y - 0.012, z + VORN - 0.01] }, 0.015);
  if (hoch > FALL + 0.05) b.quader(breite, hoch - FALL, fuss - z - VORN + 0.02, FARBE.stein, { p: [mitte, y - FALL - (hoch - FALL) / 2, (fuss + z + VORN) / 2] }, 0.02);
  for (const x of [links, rechts]) b.quader(0.12, hoch + 0.03, tiefe + 0.06, FARBE.steinHell, { p: [x, y - hoch / 2 + 0.012, (z + VORN + hinten) / 2] }, 0.03);
}

/** Gemalter Rahmen um einen Platz (Kante außen 1,14) */
function rahmen(b: Bau, farbe: string, dick: number, hoch: number, lage: V3 = [0, 0, 0], halb = 0.535): Bau {
  for (const s of [-1, 1]) b.quader(halb * 2 + dick, hoch, dick, farbe, { p: [lage[0], lage[1] + hoch / 2, lage[2] + s * halb] }, 0).quader(dick, hoch, halb * 2 - dick, farbe, { p: [lage[0] + s * halb, lage[1] + hoch / 2, lage[2]] }, 0);
  return b;
}
function platz(b: Bau, x: number, y: number, z: number, stapel: boolean) {
  b.quader(1.02, 0.012, 1.02, stapel ? "#b9d5d3" : "#a9743f", { p: [x, y + 0.002, z] }, 0);
  rahmen(b, stapel ? FARBE.petrolDunkel : SEGELWEISS, 0.055, 0.022, [x, y, z]);
}
const SEGELWEISS = "#fff4d9";
const MARKE = "#ff7a12";

/** „Stapel“ oder „Stab“ auf einem Schild hinten oben, über den Kisten; vorn steht wie überall nur die Nummer. */
function stapelSchilder(b: Bau, scene: THREE.Scene, L: LagerLayout, renderer: THREE.WebGLRenderer, neu: () => void) {
  // Steht ein Stapel allein, darf sein Schild breiter sein als der Platz: In langen Lagern bleibt das Wort so lesbar.
  const k = L.stacks.length === 1 ? 1.65 : 1;
  const y = L.pfosten + (L.discs ? 0.12 : 0.02 - 0.22 * k);
  // Das breite Schild hängt vor den Führungen, die es sonst durchkreuzen.
  const z = k > 1 ? -0.545 : -0.62;
  const [erster, letzter] = [Math.min(...L.stacks) * SPACING, Math.max(...L.stacks) * SPACING];
  for (const i of L.stacks) {
    const x = i * SPACING;
    b.quader(1.1 * k, 0.4 * k, 0.07, HOLZDUNKEL, { p: [x, y, z] }, 0.025);
    for (const s of [-1, 1]) {
      b.quader(1.1 * k + 0.04, 0.045, 0.09, FARBE.holzHell, { p: [x, y + s * 0.2 * k, z] }, 0.015);
      if (L.discs) b.quader(0.07, y, 0.07, FARBE.petrol, { p: [x + s * 0.47, y / 2, z - 0.04] }, 0.015);
    }
  }
  const m = beschriftung(L.stacks.map((i) => ({ text: L.discs ? "Stab" : "Stapel", x: i * SPACING - (erster + letzter) / 2, wort: 0.86 })), letzter - erster + 1.1 * k, 0.36 * k, renderer, neu);
  m.position.set((erster + letzter) / 2, y, z + 0.045);
  scene.add(m);
}

/** Stapelschacht: hinten zwei hohe Führungen mit Querholz, vorn nur niedrige Winkel, damit keine Zahl verdeckt ist */
function schacht(b: Bau, x: number, h: number) {
  for (const s of [-1, 1]) {
    b.quader(0.1, h, 0.1, FARBE.petrol, { p: [x + s * 0.57, h / 2, -0.6] }, 0.02).kugel(0.075, FARBE.messing, { p: [x + s * 0.57, h + 0.03, -0.6] }, 10)
      .quader(0.07, 0.12, 0.2, FARBE.petrol, { p: [x + s * 0.57, 0.06, 0.5] }, 0.015);
  }
  for (let y = 0.5; y < h - 0.5; y += 1) b.quader(1.06, 0.07, 0.05, FARBE.creme, { p: [x, y, -0.62] }, 0.012);
}
/** Stab für Hanoi-Scheiben auf einem runden Fuß */
function stab(b: Bau, x: number, h: number) {
  b.rohr(0.055, 0.055, h, FARBE.holzDunkel, { p: [x, h / 2, 0] }, 14).kugel(0.09, FARBE.messing, { p: [x, h + 0.03, 0] }, 14).rohr(0.5, 0.52, 0.02, FARBE.petrol, { p: [x, 0.012, 0] }, 36);
}

/** Namenstafel auf zwei Pfosten hinter dem Hilfsregal */
function tafel(b: Bau, scene: THREE.Scene, text: string, x: number, y: number, z: number, renderer: THREE.WebGLRenderer, neu: () => void) {
  const m = beschriftung([{ text, x: 0, wort: 0.92 }], 2.5, 0.46, renderer, neu);
  m.position.set(x, y + 1.68, z + 0.06);
  scene.add(m);
  b.quader(2.7, 0.52, 0.09, HOLZDUNKEL, { p: [x, y + 1.68, z] }, 0.03);
  for (const s of [-1, 1]) b.quader(2.78, 0.06, 0.12, FARBE.holzHell, { p: [x, y + 1.68 + s * 0.27, z] }, 0.02).quader(0.12, 2, 0.12, FARBE.holz, { p: [x + s * 1.2, y + 1, z - 0.06] }, 0.03);
}

/** Lattenband auf Holzrahmen: Es läuft nach rechts zum Platz unter dem Arm. Links kommt es aus einem Schuppen mit gestreiftem Dach. */
function foerderband(scene: THREE.Scene, b: Bau, L: LagerLayout): (weg: number) => void {
  const ziel = L.beltSlot * SPACING;
  const rechts = ziel + 0.5;
  const links = L.xMin + 0.05;
  const lang = rechts - links;
  const mitte = (links + rechts) / 2;
  for (const s of [-1, 1]) {
    b.quader(lang, 0.17, 0.09, FARBE.rot, { p: [mitte, BELT_TOP - 0.1, s * 0.52] }, 0.025).quader(lang, 0.035, 0.11, FARBE.creme, { p: [mitte, BELT_TOP + 0.005, s * 0.52] }, 0.01);
    const n = Math.max(2, Math.round(lang / 1.3));
    for (let i = 0; i <= n; i++) b.quader(0.12, BELT_TOP - 0.1, 0.11, FARBE.holzDunkel, { p: [links + 0.12 + ((lang - 0.24) * i) / n, (BELT_TOP - 0.1) / 2, s * 0.51] }, 0.02).rohr(0.028, 0.028, 0.02, FARBE.messing, { p: [links + 0.12 + ((lang - 0.24) * i) / n, BELT_TOP - 0.1, s * 0.57], r: [Q, 0, 0] }, 10);
  }
  for (const x of [links + 0.02, rechts - 0.02]) b.rohr(0.13, 0.13, 0.94, FARBE.metall, { p: [x, BELT_TOP - 0.135, 0], r: [Q, 0, 0] }, 16);
  b.quader(lang, 0.1, 0.9, FARBE.dunkel, { p: [mitte, BELT_TOP - 0.13, 0] }, 0);
  // Anschlag am Ende: hier nimmt der Greifer
  b.quader(0.08, 0.2, 1.04, FARBE.gelb, { p: [rechts + 0.03, BELT_TOP - 0.02, 0] }, 0.02);
  // Schuppen über dem hinteren Ende
  const [sx, sb] = [links - 0.02, 0.62];
  for (const s of [-1, 1]) b.quader(sb, 1.05, 0.08, FARBE.holz, { p: [sx, 0.52, s * 0.58] }, 0.02);
  b.quader(0.08, 1.05, 1.12, FARBE.holzDunkel, { p: [sx - sb / 2, 0.52, 0] }, 0.02);
  for (let i = 0; i < 6; i++) b.quader(sb + 0.24, 0.05, 0.235, i % 2 ? FARBE.creme : FARBE.rot, { p: [sx + 0.03, 1.12, (i - 2.5) * 0.23], r: [0, 0, -0.16] }, 0.015);
  // Latten in einem Zeichenaufruf; am Ende tauchen sie ab und kommen hinten wieder. Jede vierte ist hell: So sieht man das Band laufen.
  const n = Math.floor((lang - 0.08) / (BELT_STEP / 4) / 4) * 4;
  const teilung = (lang - 0.08) / n;
  const latten = new THREE.InstancedMesh(new THREE.BoxGeometry(teilung * 0.8, 0.03, 0.9), new THREE.MeshStandardMaterial({ roughness: 0.85 }), n);
  latten.receiveShadow = true;
  latten.frustumCulled = false;
  for (let i = 0; i < n; i++) latten.setColorAt(i, new THREE.Color(i % 4 ? FARBE.holz : FARBE.papier));
  scene.add(latten);
  const lage = new THREE.Matrix4();
  return (strecke) => {
    const weg = strecke * ((4 * teilung) / BELT_STEP);
    for (let i = 0; i < n; i++) latten.setMatrixAt(i, lage.makeTranslation(links + 0.04 + teilung / 2 + ((((i * teilung + weg) % (n * teilung)) + n * teilung) % (n * teilung)), BELT_TOP - 0.02, 0));
    latten.instanceMatrix.needsUpdate = true;
  };
}

const NULL = new THREE.Matrix4().makeScale(0, 0, 0);
/** Leere Knoten und ihre Leinen: dunkel genug für das helle Segel, dünner als die Balken belegter Knoten */
const LEER = "#8a6236";
/**
 * Suchbaum: Plattformen aus Holz, durch Balken verbunden, vor einem gespannten Segel (ruhiger Grund für Zahlen und Verbindungen). Leere
 * Knoten sind kleine Ringe an Leinen. Jede Sorte Teil ist ein `InstancedMesh`, auch 31 Knoten kosten so nur vier Zeichenaufrufe.
 */
export class Suchbaum {
  private sorten: { voll: THREE.InstancedMesh; leer: THREE.InstancedMesh; balken: THREE.InstancedMesh; leine: THREE.InstancedMesh };
  private lagen: { platte: THREE.Matrix4; balken: THREE.Matrix4; leine: THREE.Matrix4 }[];
  private zeiger: THREE.Mesh;
  constructor(scene: THREE.Scene, b: Bau, private L: LagerLayout, mat: THREE.Material, marken: Map<string, THREE.Object3D>, markenMaterial: THREE.Material, nummern: boolean, renderer: THREE.WebGLRenderer, neu: () => void) {
    const T = L.tower!;
    const r = Math.min(0.62 * T.scale, 0.6);
    segel(scene, b, T.left - 0.15, T.right + 0.15, T.rootY + 1.15);
    const rl = T.depth > 4 ? 0.19 : r * 0.55;
    const sorte = (bau: Bau) => {
      const m = new THREE.InstancedMesh(bau.geometrie(), mat, T.nodes.length);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    this.sorten = {
      voll: sorte(new Bau().rohr(r, r * 0.94, 0.09, FARBE.holzHell, { p: [0, -0.045, 0] }, 28).ring(r, 0.032, FARBE.holzDunkel, { p: [0, -0.045, 0], r: [Q, 0, 0] }).rohr(r * 0.5, r * 0.28, 0.1, FARBE.holzDunkel, { p: [0, -0.13, 0] }, 16)),
      leer: sorte(new Bau().ring(rl, 0.045, LEER, { p: [0, -0.03, 0], r: [Q, 0, 0] }).rohr(rl, rl, 0.02, "#fffaf0", { p: [0, -0.03, 0] }, 20)),
      balken: sorte(new Bau().rohr(0.075, 0.075, 1, FARBE.holzDunkel, {}, 10)),
      leine: sorte(new Bau().rohr(0.04, 0.04, 1, LEER, {}, 8)),
    };
    this.lagen = T.nodes.map((k, i) => {
      const e = T.nodes[Math.max(0, (i - 1) >> 1)];
      return { platte: new THREE.Matrix4().makeTranslation(k.x, k.y, 0), balken: i ? strebe([e.x, e.y - 0.1, -0.1], [k.x, k.y - 0.1, -0.1]) : NULL, leine: i ? strebe([e.x, e.y - 0.1, -0.16], [k.x, k.y - 0.05, -0.16]) : NULL };
    });
    const markenForm = new Bau().ring(r * 1.06, 0.05, MARKE, { r: [Q, 0, 0] }).geometrie();
    T.nodes.forEach((k, i) => {
      const marke = new THREE.Mesh(markenForm, markenMaterial);
      marke.position.set(k.x, k.y - 0.03, 0);
      marke.visible = false;
      scene.add(marke);
      marken.set(`n${i}`, marke);
    });
    if (nummern) this.nummern(scene, b, r, renderer, neu);
    // Leuchtender Ring: Hier arbeitet der Greifer.
    this.zeiger = new THREE.Mesh(new THREE.TorusGeometry(r * 1.2, 0.055, 10, 40).rotateX(Q), new THREE.MeshBasicMaterial({ color: "#ffd23f", toneMapped: false }));
    this.zeiger.visible = false;
    scene.add(this.zeiger);
  }
  /** Nummer jedes Knotens auf einem dunklen Schildchen unter der Plattform (wie an der Rampe) */
  private nummern(scene: THREE.Scene, b: Bau, r: number, renderer: THREE.WebGLRenderer, neu: () => void) {
    const T = this.L.tower!;
    const [bs, hs] = [T.depth > 4 ? 0.58 : 0.68, T.schild];
    const breite = T.right - T.left;
    const mitte = (T.left + T.right) / 2;
    for (let e = 0; e < T.depth; e++) {
      const erste = 2 ** e - 1;
      const reihe = T.nodes.slice(erste, 2 * erste + 1);
      const z = Math.min(r, 0.42) + 0.06;
      const y = reihe[0].y - 0.13 - hs / 2;
      reihe.forEach((k) => b.quader(bs, hs, 0.05, HOLZDUNKEL, { p: [k.x, y, z] }, 0.04));
      const m = beschriftung(reihe.map((k, i) => ({ text: String(erste + i), x: k.x - mitte })), breite, hs * (T.depth > 4 ? 0.8 : 0.9), renderer, neu);
      m.position.set(mitte, y, z + 0.03);
      scene.add(m);
    }
  }
  zeige(knoten: number[], at: number) {
    const { voll, leer, balken, leine } = this.sorten;
    knoten.forEach((wert, i) => {
      const l = this.lagen[i];
      voll.setMatrixAt(i, wert ? l.platte : NULL);
      leer.setMatrixAt(i, wert ? NULL : l.platte);
      balken.setMatrixAt(i, wert ? l.balken : NULL);
      leine.setMatrixAt(i, wert ? NULL : l.leine);
    });
    for (const m of Object.values(this.sorten)) m.instanceMatrix.needsUpdate = true;
    this.zeiger.visible = at >= 0;
    const k = this.L.tower!.nodes[Math.max(0, at)];
    this.zeiger.position.set(k.x, k.y - 0.05, 0);
  }
}

/** Lage eines Stabs der Länge 1 (längs y), der von a nach c reicht */
function strebe(a: V3, c: V3): THREE.Matrix4 {
  const [von, nach] = [new THREE.Vector3(...a), new THREE.Vector3(...c)];
  const weg = nach.clone().sub(von);
  const lang = weg.length();
  return new THREE.Matrix4().compose(von.addScaledVector(weg, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), weg.normalize()), new THREE.Vector3(1, lang, 1));
}

/** Segeltuch zwischen zwei Masten, leicht gebaucht, mit Nähten und roter Kante. Es bleibt hell und schattenfrei: der Grund für den Baum. */
function segel(scene: THREE.Scene, b: Bau, links: number, rechts: number, hoch: number) {
  const [mitte, breite] = [(links + rechts) / 2, rechts - links];
  const z = -0.95;
  const bahnen = Math.max(6, Math.round(breite / 0.62));
  const unten = 0.16;
  const stoff = new Bau();
  const tuch = (x0: number, x1: number, y0: number, y1: number, farbe: string, vor = 0, ziel = stoff) => {
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 2, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y] = [p.getX(i) + (x0 + x1) / 2, p.getY(i) + (y0 + y1) / 2];
      const [u, v] = [(x - links) / breite, (y - unten) / (hoch - unten)];
      p.setXYZ(i, x, y, z - 0.24 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) + vor);
    }
    g.computeVertexNormals();
    ziel.teil(g, farbe, { glatt: true });
  };
  for (let i = 0; i < bahnen; i++) tuch(links + (breite * i) / bahnen, links + (breite * (i + 1)) / bahnen, unten, hoch, i % 2 ? FARBE.segel : "#f8ecd0");
  tuch(links, rechts, hoch - 0.16, hoch, FARBE.rot, 0.012, b);
  tuch(links, rechts, unten, unten + 0.1, FARBE.rot, 0.012, b);
  const netz = stoff.netz(weltMaterial({ emissive: "#fff0d0", emissiveIntensity: 0.16 }));
  netz.receiveShadow = false;
  scene.add(netz);
  for (const x of [links - 0.12, rechts + 0.12]) b.rohr(0.07, 0.09, hoch + 0.4, FARBE.holzDunkel, { p: [x, (hoch + 0.4) / 2, z] }, 12).kugel(0.11, FARBE.messing, { p: [x, hoch + 0.46, z] }, 12);
  b.rohr(0.055, 0.055, breite + 0.5, FARBE.holz, { p: [mitte, hoch + 0.09, z], r: [0, 0, Q] }, 10);
  for (let i = 0; i <= bahnen; i++) b.ring(0.075, 0.016, FARBE.kork, { p: [links + 0.03 + ((breite - 0.06) * i) / bahnen, hoch + 0.07, z], r: [0, Q, 0] });
}
