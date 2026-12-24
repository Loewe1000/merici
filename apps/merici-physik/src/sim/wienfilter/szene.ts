// 3D-Szene zu Wien-Filter (Ablenkröhre mit Leuchtschirm, Kondensator und Spulen) und Massenspektrometer (Vakuumkammer mit Detektor).
// Die Bahnen kommen aus physik.ts, hier werden sie nur gezeichnet. Koordinaten wie im Physik-Kern (m), je Versuch als eigene Gruppe verschoben.
// Schema (setModus): Feldsymbole, Feld- und Kraftpfeile.
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, Group, LinearFilter, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Texture, Vector3,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, buchse, rundQuader, spule } from "../ui/bausatz";
import { glasMaterial, glasStil, glasteil } from "../ui/glas";
import { kanone as baueKanone } from "../ui/kanone";
import { digitalGeraet } from "../ui/messgeraete3d";
import { labor, standschatten } from "../ui/labor";
import { materialSatz, type IsolierFarbe } from "../ui/material";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { kammer, roehrenStaender, roehrenTeile, spektroEinbau, verschmelzen, zug } from "./teile";
import { K, feldE, normalisiere, peaks, spulenB, spuren, tempoVon, type WienZustand } from "./physik";

const POSEN: Record<number, Record<string, Pose>> = {
  0: {
    aufbau: { az: 20, el: 13, dist: 0.66, ziel: [0, -0.04, 0], schmal: 0.95 },
    vorn: { az: 0, el: 0, dist: 0.42, ziel: [0.01, 0, 0] },
  },
  1: {
    aufbau: { az: 14, el: 10, dist: 0.98, ziel: [0, 0.005, 0], schmal: 1.05 },
    vorn: { az: 0, el: 0, dist: 0.86, ziel: [0, 0.005, 0] },
  },
};
/** Verschiebung der Physik-Koordinaten in die Szene je Versuch */
const VERSATZ: [number, number, number][] = [[-0.08, 0, 0], [-0.19, -0.04, 0]];
const SPURFARBEN = [0x4c8dff, 0x2fd39a, 0xff6a5c];
const UP = new Vector3(0, 1, 0);
const GRUND = { real: 0x0b111b, schema: 0xf1f4f8 };
/** Höhe der Tischplatte je Versuch (Szene): die Netzgeräte stehen darauf */
const TISCH = [-0.17, -0.25];

function pfeil(farbe: number) {
  const mat = new MeshBasicMaterial({ color: farbe });
  const schaft = new Mesh(new CylinderGeometry(1, 1, 1, 10), mat);
  const spitze = new Mesh(new ConeGeometry(1, 1, 14), mat);
  const gruppe = new Group();
  gruppe.add(schaft, spitze);
  return {
    gruppe,
    setze(von: [number, number, number], richtung: [number, number, number], laenge: number) {
      gruppe.visible = laenge > 0.003;
      const kopf = Math.min(0.012, laenge * 0.45);
      schaft.scale.set(0.0015, Math.max(1e-4, laenge - kopf), 0.0015);
      schaft.position.set(0, (laenge - kopf) / 2, 0);
      spitze.scale.set(0.0048, kopf, 0.0048);
      spitze.position.set(0, laenge - kopf / 2, 0);
      gruppe.position.set(...von);
      gruppe.quaternion.setFromUnitVectors(UP, new Vector3(...richtung).normalize());
    },
  };
}

function textur(b: number, h: number, mal: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = b; c.height = h;
  mal(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  return t;
}

/** Feld aus der Ebene heraus: Kreis mit Punkt */
function punktSymbol(): CanvasTexture {
  return textur(64, 64, (g) => {
    g.strokeStyle = g.fillStyle = "#35c98a"; g.lineWidth = 6;
    g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(32, 32, 7, 0, Math.PI * 2); g.fill();
  });
}

/** Jeder n-te Bahnpunkt samt dem letzten, höchstens 70 (die Bahn bleibt dieselbe, der Schlauch braucht weniger Dreiecke) */
function ausgeduennt(p: readonly number[]): number[] {
  const n = p.length / 3, schritt = Math.max(2, Math.ceil((n - 1) / 68)), aus: number[] = [];
  for (let i = 0; i < n - 1; i += schritt) aus.push(p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!);
  if (n) aus.push(...p.slice(-3));
  return aus;
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: WienZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  let ansichtId = opts.ansicht in POSEN[0]! ? opts.ansicht : "aufbau";
  let posenVersuch = z.versuch;
  const B = baueBuehne(host, { label: opts.label, poses: { ...POSEN[z.versuch]! }, start: ansichtId, onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, { licht: "gedimmt", tisch: { art: "holz", breite: 1.25, tiefe: 0.58, y: 0 }, radius: 0.42, mitte: [0.02, -0.06, 0], sonne: [-0.35, 1.3, 0.75], helligkeit: 1.45 });

  const eigen: { dispose(): void }[] = [];
  const merke = <T extends { dispose(): void }>(x: T): T => { eigen.push(x); return x; };
  B.beiEntsorgen(() => eigen.forEach((x) => x.dispose()));
  const flach = (farbe: number, opt: { opacity?: number; additiv?: boolean } = {}) => merke(new MeshBasicMaterial({ color: farbe, transparent: opt.opacity !== undefined || !!opt.additiv, opacity: opt.opacity ?? 1, side: DoubleSide, ...(opt.additiv ? { blending: AdditiveBlending, depthWrite: false } : {}) }));
  const quader = (b: number, h: number, t: number) => merke(new BoxGeometry(b, h, t));
  /** nur Realansicht */
  const deko: Object3D[] = [];
  // Schilder: weiß mit dunklem Saum. Im hellen Schema der Röhre umgekehrt; das Spektrometer bleibt weiß (dunkle Kammerwand, userData.dunklerGrund)
  const schilder: { mat: SpriteMaterial; real: Texture; schema: Texture }[] = [];
  const umkehrbar = (s: Sprite) => {
    const real = merke(s.material.map!);
    const alt = real.image as HTMLCanvasElement;
    const schema = merke(textur(alt.width, alt.height, (g) => {
      g.drawImage(alt, 0, 0);
      const bild = g.getImageData(0, 0, alt.width, alt.height), p = bild.data;
      for (let i = 0; i < p.length; i += 4) {
        p[i] = 255 - p[i]!; p[i + 1] = 255 - p[i + 1]!; p[i + 2] = 255 - p[i + 2]!;
        p[i + 3] = Math.min(255, p[i + 3]! * 1.4);
      }
      g.putImageData(bild, 0, 0);
    }));
    schilder.push({ mat: s.material, real, schema });
  };
  const schild = (text: string, hoehe: number, pos: [number, number, number], in_: Group): Sprite => {
    const s = beschriftung([{ text }], hoehe);
    if (!in_.userData.dunklerGrund) umkehrbar(s);
    s.position.set(...pos);
    in_.add(s);
    return s;
  };

  /** Schild einer Kraft: F mit tiefgestelltem Index */
  const kraft = (index: string, hoehe: number, pos: [number, number, number], in_: Group): Sprite => {
    const s = beschriftung([{ text: "F", kursiv: true }, { text: index, tief: true }], hoehe);
    if (!in_.userData.dunklerGrund) umkehrbar(s);
    s.position.set(...pos);
    in_.add(s);
    return s;
  };

  const rot = ms.isolierung(0xc0392b), blau = ms.isolierung(0x2563c9);
  const stahl = merke(new MeshStandardMaterial({ color: 0xb8c0cc, metalness: 0.8, roughness: 0.35 }));

  // ==== Versuch 0: Ablenkröhre
  const rohr = new Group();
  rohr.position.set(...VERSATZ[0]!);
  scene.add(rohr);
  const glasMat = glasMaterial(bs, "wien-glas");
  const kolben = glasteil(bs, [[0.0001, -0.105], [0.018, -0.104], [0.022, -0.098], [0.022, -0.035], [0.03, -0.015], [0.058, 0.02], [0.068, 0.06], [0.07, 0.13], [0.064, 0.19], [0.046, 0.228], [0.0001, 0.244]], { schluessel: "wien-kolben" });
  kolben.material = glasMat;
  kolben.rotation.z = -Math.PI / 2;
  rohr.add(kolben);
  const kn = baueKanone(bs, {});
  kn.heizen(true);
  rohr.add(kn.gruppe);
  // Sockel, Durchführungen und Ständer mit zwei Halbschalen auf dem Grundbrett
  const tischR = TISCH[0]!;
  const teile = roehrenTeile(bs), staender = roehrenStaender(bs, tischR);
  rohr.add(teile.fest, teile.deko, staender.fest, staender.deko);
  deko.push(teile.deko, staender.deko);
  // Buchsen für die Beschleunigungsspannung an der Stirnseite des Sockels
  for (const [y, farbe] of [[0.011, "rot"], [-0.011, "schwarz"]] as const) {
    const b = buchse(bs, farbe);
    b.position.set(-0.135, y, 0);
    b.rotation.y = -Math.PI / 2;
    rohr.add(b);
  }
  const schatten = standschatten(bs, 0.37, 0.2, tischR, 0.5);
  schatten.position.x = 0.04;
  rohr.add(schatten);
  deko.push(schatten);
  // Leuchtschirm mit Zentimeterraster hinter dem Strahl
  const schirmTex = merke(textur(1050, 450, (g) => {
    g.fillStyle = "#0f231d"; g.fillRect(0, 0, 1050, 450);
    const px = 5000; // Pixel je m
    g.strokeStyle = "rgba(170,240,200,0.45)"; g.lineWidth = 2;
    for (let i = 0; i <= 20; i++) { g.beginPath(); g.moveTo(25 + (i / 100) * px, 0); g.lineTo(25 + (i / 100) * px, 450); g.stroke(); }
    for (let j = -4; j <= 4; j++) { g.lineWidth = j === 0 ? 5 : 2; g.beginPath(); g.moveTo(0, 225 - (j / 100) * px); g.lineTo(1050, 225 - (j / 100) * px); g.stroke(); }
    g.fillStyle = "#d9ffe8"; g.font = "600 30px system-ui, sans-serif"; g.textAlign = "right";
    for (const j of [-4, -2, 0, 2, 4]) g.fillText(`${j}`.replace("-", "−"), 1016, 225 - (j / 100) * px + (j === 4 ? 30 : -6));
    g.fillText("cm", 1048, 440);
  }));
  const schirm = new Mesh(merke(new PlaneGeometry(0.21, 0.09)), merke(new MeshBasicMaterial({ map: schirmTex, transparent: true, opacity: 0.92, side: DoubleSide })));
  schirm.position.set(0.1, 0, -0.005);
  rohr.add(schirm);
  // Kondensatorplatten: unten positiv (rot), oben negativ (blau)
  for (const [y, mat, zeichen] of [[-K.d / 2 - 0.0012, rot, "+"], [K.d / 2 + 0.0012, blau, "−"]] as const) {
    const p = new Mesh(merke(rundQuader(K.L, 0.0024, 0.04, 0.0011, 2)), mat);
    p.position.set(K.L / 2, y, 0.004);
    rohr.add(p);
    schild(zeichen, 0.011, [-0.006, y + Math.sign(y) * 0.008, 0.02], rohr);
  }
  // Blende: zwei Bleche mit Spalt (zur Sichtbarkeit nicht schmaler als gezeichnet)
  const blende = new Group();
  for (const s of [-1, 1]) {
    const h = 0.036;
    const p = new Mesh(merke(rundQuader(0.004, h, 0.024, 0.0012, 2)), stahl);
    p.position.set(K.xBlende, s * (K.blendeHalb + h / 2), 0.004);
    blende.add(p);
  }
  schild("Blende", 0.0095, [K.xBlende, -0.06, 0.02], blende);
  rohr.add(blende);
  // Spulenpaar mit Anschlussbuchsen unten: vorn rot und schwarz, hinten blau und schwarz
  const spulen = ([1, -1] as const).map((s) => {
    const sp = spule(bs, { radius: 0.082, breite: 0.012, tiefe: 0.012, buchsen: [s > 0 ? "rot" : "blau", "schwarz"] });
    sp.gruppe.position.set(K.L / 2, 0, s * 0.082);
    rohr.add(sp.gruppe);
    return sp;
  });
  schild("Spule", 0.0095, [K.L / 2 + 0.075, 0.074, 0.085], rohr);
  schild("Leuchtschirm", 0.0095, [0.17, -0.078, 0.05], rohr);
  schild("Elektronenkanone", 0.0095, [-0.09, 0.043, 0], rohr);
  // Netzgeräte mit Digitalanzeigen, stehen auf dem Tisch
  const GERAET_X = [0.03, 0.14, -0.08];
  const geraete = (["Kondensator", "Spulenstrom", "Beschleunigung"] as const).map((name, i) => {
    const g = digitalGeraet(bs, `wien-${name}`, 0.09);
    g.gruppe.position.set(GERAET_X[i]!, tischR, 0.13);
    const fleck = standschatten(bs, 0.09, 0.045, tischR);
    fleck.position.x = GERAET_X[i]!;
    fleck.position.z = 0.13;
    rohr.add(g.gruppe, fleck);
    deko.push(fleck);
    schild(name, 0.009, [GERAET_X[i]!, -0.108, 0.13], rohr);
    return g;
  });
  // Verkabelung: jedes Kabel steckt an beiden Enden in einer Buchse
  const p3 = (x: number, y: number, z_: number) => new Vector3(x, y, z_);
  /** Lage des Kabelendes (Stecker sitzt in der Buchse) vor der Frontbuchse eines Netzgeräts */
  const vorn = (i: number, seite: "rot" | "schwarz") => geraete[i]!.gruppe.position.clone().add(geraete[i]!.buchsen[seite]).add(p3(0, 0, 0.022));
  /** Punkt gerade vor der Buchse: Das Kabel läuft in Buchsenrichtung heraus, der Stecker sitzt gerade darin */
  const davor = (p: Vector3) => p.clone().add(p3(0, 0, 0.026));
  /** Auflage unter einem Punkt: im Bereich des Grundbretts dessen Oberseite, sonst der Tisch */
  const auflage = (p: Vector3) => (p.x > -0.147 && p.x < 0.227 && p.z > -0.105 && p.z < 0.099 ? yB : yT);
  const leitung = (von: Vector3, nach: Vector3, farbe: IsolierFarbe, via: Vector3[]) => rohr.add(zug(bs, [von, ...via, nach], farbe, true, auflage));
  /** auf dem Tisch und auf dem Grundbrett aufliegend */
  const yT = tischR + 0.0018, yB = tischR + 0.0118;
  for (const s of [-1, 1] as const) {
    const b = buchse(bs, s < 0 ? "rot" : "blau");
    b.position.set(0.018, s * 0.06, 0.012);
    b.rotation.x = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    rohr.add(b);
  }
  // Kondensator: Plus an die untere, Minus an die obere Platte. Über die Brettkante geht es immer oberhalb der Platte
  const [kp, km] = [vorn(0, "rot"), vorn(0, "schwarz")];
  leitung(kp, p3(0.018, -0.089, 0.012), "rot", [davor(kp), p3(-0.004, yT, 0.228), p3(-0.026, yT, 0.175), p3(-0.024, yT + 0.002, 0.118), p3(-0.019, yB, 0.096), p3(-0.004, yB + 0.003, 0.05), p3(0.018, -0.118, 0.012)]);
  leitung(km, p3(0.018, 0.089, 0.012), "blau", [davor(km), p3(0.065, yT, 0.228), p3(0.081, yT, 0.175), p3(0.081, yT + 0.002, 0.118), p3(0.077, yB, 0.095), p3(0.03, yB, 0.02), p3(-0.04, yB, -0.072), p3(-0.078, -0.12, -0.092), p3(-0.08, 0.02, -0.092), p3(-0.05, 0.095, -0.055), p3(0.001, 0.118, 0.002), p3(0.018, 0.117, 0.012)]);
  // beide Spulen in Reihe am selben Netzgerät
  const unterBuchse = (i: number, j: 0 | 1) => spulen[i]!.gruppe.position.clone().add(spulen[i]!.buchsenPunkte[j]).add(p3(0, -0.022, 0));
  const [vr, vs, hb, hs] = [unterBuchse(0, 0), unterBuchse(0, 1), unterBuchse(1, 0), unterBuchse(1, 1)];
  const unter = (p: Vector3) => p.clone().add(p3(0, -0.018, 0));
  const [ip, im] = [vorn(1, "rot"), vorn(1, "schwarz")];
  leitung(ip, vr, "rot", [davor(ip), p3(0.104, yT, 0.228), p3(0.09, yT, 0.18), p3(0.09, yT + 0.002, 0.118), p3(0.09, yB, 0.095), unter(vr)]);
  leitung(vs, hs, "schwarz", [unter(vs), p3(0.028, yB, 0.03), p3(0.028, yB, -0.035), unter(hs)]);
  leitung(hb, im, "blau", [unter(hb), p3(0.14, yB, -0.09), p3(0.205, yB, -0.07), p3(0.234, yB - 0.001, -0.05), p3(0.25, yT, -0.015), p3(0.248, yT, 0.09), p3(0.222, yT, 0.19), p3(0.18, yT, 0.228), davor(im)]);
  // Beschleunigungsspannung an die Elektronenkanone
  const [bp, bm] = [vorn(2, "rot"), vorn(2, "schwarz")];
  leitung(bp, p3(-0.164, 0.011, 0), "rot", [davor(bp), p3(-0.118, yT, 0.225), p3(-0.158, yT, 0.19), p3(-0.183, yT + 0.008, 0.09), p3(-0.2, -0.07, 0.022), p3(-0.193, 0.004, 0.003), p3(-0.188, 0.011, 0)]);
  leitung(bm, p3(-0.164, -0.011, 0), "schwarz", [davor(bm), p3(-0.075, yT, 0.245), p3(-0.12, yT, 0.24), p3(-0.158, yT, 0.15), p3(-0.163, yT + 0.012, 0.07), p3(-0.184, -0.06, 0.008), p3(-0.188, -0.011, 0)]);
  // Strahl und Fleck (bis zu drei Sorten)
  const strahlen = SPURFARBEN.map((f) => {
    const kern = new Roehre(70, f, 0.95), hof = new Roehre(70, f, 0.22);
    const fleck = new Mesh(merke(new SphereGeometry(0.0034, 12, 10)), flach(f, { additiv: true, opacity: 0.95 }));
    rohr.add(kern.mesh, hof.mesh, fleck);
    return { kern, hof, fleck };
  });
  // Schema: Felder und Kräfte
  const schemaRohr = new Group();
  rohr.add(schemaRohr);
  const sym = merke(punktSymbol());
  const symbole = (gruppe: Group, orte: [number, number, number][], groesse: number) => orte.forEach(([x, y, zz]) => {
    const m = new Mesh(merke(new PlaneGeometry(groesse, groesse)), merke(new MeshBasicMaterial({ map: sym, transparent: true, depthWrite: false })));
    m.position.set(x, y, zz);
    gruppe.add(m);
  });
  const bSymbole = new Group();
  symbole(bSymbole, [0.015, 0.04, 0.065, 0.09].flatMap((x) => [-0.014, 0.014].map((y) => [x, y, 0] as [number, number, number])), 0.008);
  schemaRohr.add(bSymbole);
  const ePfeile = [0.028, 0.078].map(() => pfeil(0xffb347));
  ePfeile.forEach((p) => schemaRohr.add(p.gruppe));
  const tE = schild("E", 0.012, [0.09, -0.012, 0.01], schemaRohr);
  schild("B zu dir", 0.01, [0.052, 0.036, 0.01], bSymbole);
  const pEl = pfeil(0xff5d4a), pL = pfeil(0xc98bff), pV = pfeil(0x4c8dff);
  schemaRohr.add(pEl.gruppe, pL.gruppe, pV.gruppe);
  const tEl = kraft("el", 0.012, [0, 0, 0], schemaRohr), tL = kraft("L", 0.012, [0, 0, 0], schemaRohr);

  // ==== Versuch 1: Massenspektrometer
  const spek = new Group();
  spek.position.set(...VERSATZ[1]!);
  spek.userData.dunklerGrund = true;
  scene.add(spek);
  const tischS = TISCH[1]! - VERSATZ[1]![1];
  const wand = merke(new MeshStandardMaterial({ color: 0x1b2431, metalness: 0.45, roughness: 0.6 }));
  const rueck = new Mesh(quader(0.52, 0.37, 0.006), wand);
  rueck.position.set(0.19, 0.055, -0.022);
  spek.add(rueck);
  const gehaeuseK = kammer(bs, tischS), einbau = spektroEinbau(bs);
  spek.add(gehaeuseK.fest, gehaeuseK.deko, einbau.fest, einbau.deko);
  deko.push(gehaeuseK.deko, einbau.deko);
  schild("Ionenquelle", 0.013, [0.085, -0.108, 0.02], spek);
  // Filterplatten (stark vergrößerter Abstand): rechts positiv, links negativ
  for (const [x, mat, zeichen] of [[0.017, rot, "+"], [-0.017, blau, "−"]] as const) {
    const p = new Mesh(merke(rundQuader(0.004, 0.062, 0.028, 0.0015, 2)), mat);
    p.position.set(x, -0.053, 0);
    spek.add(p);
    schild(zeichen, 0.014, [x * 2.1, -0.053, 0.015], spek);
  }
  schild("Filter", 0.013, [0.075, -0.05, 0.02], spek);
  // Spalt und Detektorleiste
  for (const s of [-1, 1]) {
    const p = new Mesh(merke(rundQuader(0.026, 0.006, 0.028, 0.001, 1)), stahl);
    p.position.set(s * 0.0155, -0.006, 0);
    spek.add(p);
  }
  const leisteTex = merke(textur(1600, 80, (g) => {
    g.fillStyle = "#e9edf2"; g.fillRect(0, 0, 1600, 80);
    g.strokeStyle = g.fillStyle = "#1c2733";
    g.font = "600 30px system-ui, sans-serif"; g.textAlign = "center";
    const x = (cm: number) => ((cm - 2) / 38) * 1600;
    for (let cm = 2; cm <= 40; cm++) { g.lineWidth = cm % 5 === 0 ? 4 : 2; g.beginPath(); g.moveTo(x(cm), 80); g.lineTo(x(cm), cm % 5 === 0 ? 46 : 62); g.stroke(); if (cm % 5 === 0) g.fillText(String(cm), Math.min(1580, x(cm)), 36); }
  }));
  const laenge = K.detMax - K.detMin, mitte = (K.detMax + K.detMin) / 2;
  const leiste = new Mesh(merke(new PlaneGeometry(laenge, 0.019)), merke(new MeshBasicMaterial({ map: leisteTex, side: DoubleSide })));
  leiste.position.set(mitte, -0.012, 0.002);
  spek.add(leiste);
  schild("Detektor (cm)", 0.013, [0.33, -0.04, 0.02], spek);
  schild("Vakuumkammer im Magnetfeld", 0.013, [0.34, 0.215, 0.02], spek);
  const striche = [0, 1, 2].map(() => {
    const m = new Mesh(quader(0.0034, 0.019, 0.001), flach(0x111111));
    m.position.set(0, -0.012, 0.004);
    spek.add(m);
    return m;
  });
  const ionen = SPURFARBEN.map((f) => {
    const kern = new Roehre(200, f, 0.95), hof = new Roehre(200, f, 0.18);
    spek.add(kern.mesh, hof.mesh);
    return { kern, hof };
  });
  const anzeigen = (["Kondensator", "Teslameter"] as const).map((name, i) => {
    const g = digitalGeraet(bs, `wien-s-${name}`, 0.11, { buchsen: i === 0 });
    g.gruppe.position.set(0.19 + i * 0.14, tischS, 0.04);
    const fleck = standschatten(bs, 0.11, 0.055, tischS);
    fleck.position.x = 0.19 + i * 0.14;
    fleck.position.z = 0.04;
    spek.add(g.gruppe, fleck);
    deko.push(fleck);
    schild(name, 0.011, [0.19 + i * 0.14, -0.137, 0.08], spek);
    return g;
  });
  // Filterspannung von den Frontbuchsen zu den Durchführungen am Kammerboden: Plus rechts, Minus links
  const filterBuchse = (x: number, farbe: IsolierFarbe) => {
    const b = buchse(bs, farbe);
    b.position.set(x, -0.151, 0);
    b.rotation.x = Math.PI / 2;
    spek.add(b);
    return new Vector3(x, -0.18, 0);
  };
  const [zuPlus, zuMinus] = [filterBuchse(0.03, "rot"), filterBuchse(-0.03, "blau")];
  const vornS = (seite: "rot" | "schwarz") => anzeigen[0]!.gruppe.position.clone().add(anzeigen[0]!.buchsen[seite]).add(new Vector3(0, 0, 0.022));
  const kabelS = (von: Vector3, nach: Vector3, farbe: IsolierFarbe, via: (Vector3 | [number, number, number])[], mitStecker = true) => {
    const k = zug(bs, [von, ...via.map((v) => (Array.isArray(v) ? new Vector3(...v) : v)), nach], farbe, mitStecker, () => yS);
    spek.add(k);
    return k;
  };
  const [sp, sm] = [vornS("rot"), vornS("schwarz")];
  const yS = tischS + 0.0018;
  kabelS(sp, zuPlus, "rot", [davor(sp), [0.14, yS, 0.135], [0.08, yS, 0.1], [0.042, yS, 0.04], [0.03, -0.198, 0.002]]);
  kabelS(sm, zuMinus, "blau", [davor(sm), [0.19, yS, 0.155], [0.12, yS, 0.155], [0.02, yS, 0.12], [-0.022, yS, 0.065], [-0.03, -0.198, 0.003]]);
  // Leitung der Hallsonde: von der Rückseite des Teslameters in den Stutzen am Boden
  const sonde = kabelS(new Vector3(0.35, -0.195, 0.013), new Vector3(0.4, -0.172, -0.002), "schwarz", [[0.36, -0.204, -0.012], [0.392, -0.205, -0.014], [0.4, -0.19, -0.003]], false);
  deko.push(sonde);
  const schemaSpek = new Group();
  schemaSpek.userData.dunklerGrund = true;
  spek.add(schemaSpek);
  symbole(schemaSpek, [-0.045, 0.05, 0.12, 0.19, 0.26, 0.33, 0.4].flatMap((x) => [0.04, 0.1, 0.16, 0.21].map((y) => [x, y, -0.014] as [number, number, number])), 0.016);
  schild("B zu dir", 0.013, [-0.03, 0.222, 0.02], schemaSpek);
  const qEl = pfeil(0xff5d4a), qL = pfeil(0xc98bff);
  schemaSpek.add(qEl.gruppe, qL.gruppe);
  kraft("el", 0.015, [-0.052, -0.072, 0.02], schemaSpek);
  kraft("L", 0.015, [0.052, -0.072, 0.02], schemaSpek);

  // Unbewegtes je Werkstoff zusammenfassen; was nur real oder nur manchmal sichtbar ist, für sich
  verschmelzen(bs, rohr, "rohr", [kn.gruppe, blende, schemaRohr, ...deko]);
  verschmelzen(bs, spek, "spek", [schemaSpek, ...deko, ...striche]);
  verschmelzen(bs, sonde, "sonde");
  verschmelzen(bs, teile.deko, "rohr-deko");
  verschmelzen(bs, staender.deko, "staender-deko");

  const zeichne = () => {
    const spektro = z.versuch === 1;
    rohr.visible = !spektro;
    spek.visible = spektro;
    const schema = modus === "schema";
    B.hintergrund(GRUND[modus]);
    for (const x of schilder) x.mat.map = schema ? x.schema : x.real;
    lab.setSchema(schema);
    lab.kulisse.position.y = TISCH[spektro ? 1 : 0]!;
    for (const d of deko) d.visible = !schema;
    glasStil(glasMat, schema ? { deckkraft: 0.1, rand: 0.45, farbe: 0x4a7fae } : { deckkraft: 0.035, rand: 0.35, farbe: 0xaed8ff });
    schemaRohr.visible = schemaSpek.visible = modus === "schema";
    const de = (v: number, n: number) => v.toFixed(n).replace(".", ",");
    if (!spektro) {
      blende.visible = z.blende;
      geraete[0]!.anzeige.zeige(de(z.UK, 0), "V");
      geraete[1]!.anzeige.zeige(de(z.I, 2), "A");
      geraete[2]!.anzeige.zeige(z.geheim || z.quelle === 1 ? "– – –" : de(z.UB, 0), "V");
      const s = spuren(z);
      strahlen.forEach((st, i) => {
        const x = s[i];
        const farbe = z.quelle === 1 ? SPURFARBEN[i]! : SPURFARBEN[0]!;
        const p = ausgeduennt(x?.punkte ?? []);
        st.kern.stil(farbe, 0.95, true);
        st.hof.stil(farbe, 0.22, true);
        st.kern.setze(p, () => 0.0012);
        st.hof.setze(p, () => 0.0036);
        st.fleck.visible = !!x && x.y !== null;
        if (x && x.y !== null) st.fleck.position.set(K.xs, x.y, 0);
      });
      const E = feldE(z.UK), b = spulenB(z.I), v = z.quelle === 1 ? K.gemischt[1]! : tempoVon(z);
      bSymbole.visible = b > 0;
      ePfeile.forEach((p, i) => p.setze([i ? 0.078 : 0.028, -0.022, 0.012], [0, 1, 0], E > 0 ? 0.044 : 0));
      tE.visible = E > 0;
      // Kräfte auf ein Elektron am Eingang der Felder, gemeinsamer Maßstab (begrenzt)
      const m = 0.045 / Math.max(E, v * b, 4e4);
      pEl.setze([0.006, 0, 0.016], [0, -1, 0], E * m);
      pL.setze([0.006, 0, 0.016], [0, 1, 0], v * b * m);
      pV.setze([-0.004, 0, 0.016], [1, 0, 0], 0.034);
      tEl.visible = E * m > 0.003;
      tL.visible = v * b * m > 0.003;
      tEl.position.set(-0.008, -E * m - 0.006, 0.018);
      tL.position.set(-0.008, v * b * m + 0.006, 0.018);
      return;
    }
    anzeigen[0]!.anzeige.zeige(de(z.U2, 0), "V");
    anzeigen[1]!.anzeige.zeige(de(z.Bm, 0), "mT");
    const ps = peaks(z);
    ionen.forEach((io, i) => {
      const p = ps[i]!;
      const r = p.x / 2;
      const punkte: number[] = [0, -0.094, 0, 0, -0.05, 0];
      for (let k = 0; k <= 90; k++) {
        const w = (Math.PI * k) / 90;
        const x = r - r * Math.cos(w), y = r * Math.sin(w) - 0.006;
        punkte.push(x, y, 0);
        if (x > 0.445 || y > 0.232) break; // Wand der Kammer
      }
      // Sehr seltene Isotope nur hauchdünn
      const d = p.anteil < 0.02 ? 0.0006 : 0.0009 + 0.001 * Math.sqrt(p.anteil);
      io.kern.setze(punkte, () => d);
      io.hof.setze(punkte, () => d * 3);
      const strich = striche[i]!;
      strich.visible = p.sichtbar && p.anteil > 0.02;
      strich.position.x = p.x;
      (strich.material as MeshBasicMaterial).color.setScalar(0.45 * (1 - Math.min(1, p.anteil * 1.2)));
    });
    qEl.setze([0, -0.045, 0.022], [-1, 0, 0], 0.036);
    qL.setze([0, -0.06, 0.022], [1, 0, 0], 0.036);
  };

  const posenSetzen = () => {
    if (posenVersuch === z.versuch) return;
    posenVersuch = z.versuch;
    B.setzePosen({ ...POSEN[z.versuch]! }, ansichtId);
  };
  zeichne();

  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); posenSetzen(); zeichne(); },
    setModus(m) { modus = m; zeichne(); },
    setAnsicht(id) { ansichtId = id in POSEN[0]! ? id : "aufbau"; B.setAnsicht(ansichtId); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
