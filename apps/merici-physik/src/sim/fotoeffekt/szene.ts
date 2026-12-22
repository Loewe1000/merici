// 3D-Szene des Fotoeffekts (three.js), drei Aufbauten auf einer Grundplatte, je nach Versuch:
//  0  Hallwachs: Elektroskop mit Zinkplatte, Glühlampe oder Quecksilberlampe am Stativ, Glasscheibe im Halter
//  1  Fotozelle: Quecksilberlampe im Gehäuse, Filterrad, Vakuum-Fotozelle (Gehäuse vorn offen), Netzgerät für die Gegenspannung, Spannungsmesser (Zeiger),
//     Messverstärker mit Strommesser (Zeiger)
//  2  LED: Netzgerät, Leuchtdiode mit Vorwiderstand auf der Steckplatte, zwei Vielfachmessgeräte
// Die Anzeigen der Geräte sind gemalte Flächen und zeigen genau das, was auch in die Messtabelle gehört. Die Physik rechnet physik.ts.
// Koordinaten in m, y nach oben, Blick von +z. Licht in der Fotozelle läuft von links nach rechts.
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NormalBlending, PlaneGeometry, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3,
} from "three";
import type { SimZustand } from "../kern/typen";
import { spektralRgb } from "../kern/welle";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, buchse, fasenQuader, grundplatte, kabel, kontaktschatten, stativstange } from "../ui/bausatz";
import { hemisphaerenlicht, umgebung, type IsolierFarbe } from "../ui/material";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { elektroskopLadung } from "./elektroskop";
import { K, ereignis, fotostrom, grenzspannung, ledSpannung, ledStrom, ledVon, linie, normalisiere, spannungAblesen, stromAblesen, uvAmPlatte, type FotoZustand } from "./physik";

/** Ansichten je Versuch (Hallwachs, Fotozelle, LED): Der Aufbau ist je Versuch verschieden groß */
const POSEN_JE_VERSUCH: readonly Record<string, Pose>[] = [
  { aufbau: { az: 4, el: 12, dist: 0.86, ziel: [0.08, 0.175, 0], schmal: 0.95, schmalQuer: 1.02 }, messblick: { az: 0, el: 8, dist: 0.6, ziel: [0.04, 0.165, 0], schmal: 1.1, schmalQuer: 1.05 } },
  { aufbau: { az: 6, el: 22, dist: 0.78, ziel: [-0.035, 0.085, 0], schmal: 0.95, schmalQuer: 1.02 }, messblick: { az: 0, el: 14, dist: 0.4, ziel: [0.145, 0.09, 0.06], schmal: 1.2, schmalQuer: 1.05 } },
  { aufbau: { az: 6, el: 22, dist: 0.68, ziel: [-0.025, 0.08, 0], schmal: 0.95, schmalQuer: 1.02 }, messblick: { az: 0, el: 10, dist: 0.38, ziel: [0.125, 0.11, 0.06], schmal: 1.15, schmalQuer: 1.05 } },
];
const FARBEN = { real: 0x10141b, schema: 0xf1f4f8 } as const;
/** Höhe der Oberseite der Grundplatte */
const P = 0.018;

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const farbeVon = (nm: number): number => { const c = spektralRgb(nm * 1e-9); const k = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255); return (k(c[0]) << 16) | (k(c[1]) << 8) | k(c[2]); };
/** Die ultraviolette Linie ist unsichtbar: Sie wird als blasses Violett gezeigt */
const lichtFarbe = (nm: number): number => (nm < 390 ? 0x8b5cf6 : farbeVon(nm));

/** Gemalte Fläche (Gerätefront, Anzeige): `neu` malt sie mit anderem Inhalt neu */
interface Tafel { mesh: Mesh; neu(kennung: string, malen: (g: CanvasRenderingContext2D, w: number, h: number) => void): void }

/** Zeigerinstrument: Skala von min bis max mit Teilstrich `teil`, Zahl alle `je` Striche, Zeiger bei wert (außerhalb: am Anschlag) */
function zeigerBild(g: CanvasRenderingContext2D, w: number, h: number, o: { min: number; max: number; teil: number; je: number; wert: number; einheit: string; stellen: number }) {
  g.fillStyle = "#f4f1e8"; g.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * 1.02, r = h * 0.68, span = (52 * Math.PI) / 180;
  const winkel = (v: number) => -span + 2 * span * (Math.min(1.02, Math.max(-0.02, (v - o.min) / (o.max - o.min))));
  const pt = (a: number, rr: number): [number, number] => [cx + rr * Math.sin(a), cy - rr * Math.cos(a)];
  g.strokeStyle = "#111"; g.fillStyle = "#111";
  g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2 - span, -Math.PI / 2 + span); g.stroke();
  const n = Math.round((o.max - o.min) / o.teil);
  g.font = `bold ${Math.round(h * 0.095)}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i <= n; i++) {
    const v = o.min + i * o.teil, gross = i % o.je === 0, mittel = !gross && o.je % 2 === 0 && i % (o.je / 2) === 0;
    const a = winkel(v), len = h * (gross ? 0.1 : mittel ? 0.075 : 0.05);
    g.lineWidth = gross ? 3 : 1.6;
    g.beginPath(); g.moveTo(...pt(a, r)); g.lineTo(...pt(a, r + len)); g.stroke();
    if (gross) g.fillText(de(Number(v.toFixed(6)), o.stellen), ...pt(a, r + h * 0.175));
  }
  g.font = `bold ${Math.round(h * 0.13)}px Arial, sans-serif`;
  g.fillText(o.einheit, cx, cy - r * 0.45);
  g.strokeStyle = "#c0271d"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(...pt(winkel(o.wert), r + h * 0.11)); g.stroke();
  g.fillStyle = "#222"; g.beginPath(); g.arc(cx, cy, h * 0.07, 0, Math.PI * 2); g.fill();
}

function ziffernBild(g: CanvasRenderingContext2D, w: number, h: number, text: string, einheit: string) {
  g.fillStyle = "#b9c7ae"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#16200f"; g.textBaseline = "alphabetic";
  g.font = `bold ${Math.round(h * 0.62)}px ui-monospace, Menlo, monospace`; g.textAlign = "right";
  g.fillText(text, w * 0.76, h * 0.74);
  g.font = `bold ${Math.round(h * 0.34)}px Arial, sans-serif`; g.textAlign = "left";
  g.fillText(einheit, w * 0.79, h * 0.74);
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  const posen: Record<string, Pose> = { ...POSEN_JE_VERSUCH[normalisiere(opts.zustand).versuch]! };
  let ansicht = opts.ansicht;
  const B = baueBuehne(host, { label: opts.label, poses: posen, start: opts.ansicht, zoom: [0.2, 1.6], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  let z: FotoZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const bs = bausatzVon(B);
  const umg = umgebung(B, { staerke: 0.8 });
  scene.add(hemisphaerenlicht({ staerke: 0.75 }));
  const sonne = new DirectionalLight(0xffffff, 1.1);
  sonne.position.set(0.5, 1, 1.1);
  scene.add(sonne);

  const std = (key: string, color: number, metalness: number, roughness: number) => bs.material(key, () => new MeshStandardMaterial({ color, metalness, roughness }));
  const gehaeuse = std("fo-gehaeuse", 0x2a2e36, 0.25, 0.55);
  const geraetGrau = std("fo-geraet", 0x9aa1ab, 0.35, 0.5);
  const stahl = std("fo-stahl", 0xd5dae2, 0.85, 0.3);
  const zink = std("fo-zink", 0x9fabb6, 0.7, 0.5);
  const kathodenMetall = bs.material("fo-kathode", () => new MeshStandardMaterial({ color: 0xc9b37a, metalness: 0.75, roughness: 0.4, side: DoubleSide }));
  const glas = bs.material("fo-glas", () => new MeshStandardMaterial({ color: 0xbfe0ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide }));

  const mesh = (wo: Group, geo: BufferGeometry, mat: MeshStandardMaterial | MeshBasicMaterial, x = 0, y = 0, zz = 0): Mesh => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, zz);
    wo.add(m);
    return m;
  };
  const quader = (wo: Group, b: number, h: number, t: number, mat: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, zz: number, fase = 0.002) =>
    mesh(wo, bs.geometrie(`q:${b}:${h}:${t}:${fase}`, () => fasenQuader(b, h, t, fase)), mat, x, y, zz);
  const zylinder = (wo: Group, r: number, l: number, mat: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, zz: number, achse: "x" | "y" | "z" = "y", seg = 24) => {
    const geo = bs.geometrie(`z:${r}:${l}:${achse}:${seg}`, () => {
      const g = new CylinderGeometry(r, r, l, bs.seg(seg), 1);
      if (achse === "x") g.rotateZ(Math.PI / 2);
      if (achse === "z") g.rotateX(Math.PI / 2);
      return g;
    });
    return mesh(wo, geo, mat, x, y, zz);
  };

  const tafeln: CanvasTexture[] = [];
  const tafel = (wo: Group, key: string, breite: number, hoehe: number, px: number, py: number, x: number, y: number, zz: number): Tafel => {
    const c = document.createElement("canvas");
    c.width = px; c.height = py;
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 8;
    tafeln.push(tex);
    const mat = new MeshBasicMaterial({ map: tex });
    const m = mesh(wo, bs.geometrie(`tafel:${key}`, () => new PlaneGeometry(breite, hoehe)), mat, x, y, zz);
    let alt = "";
    return {
      mesh: m,
      neu(kennung, malen) {
        if (kennung === alt) return;
        alt = kennung;
        const g = c.getContext("2d")!;
        g.clearRect(0, 0, px, py);
        malen(g, px, py);
        tex.needsUpdate = true;
      },
    };
  };

  const schilder: Sprite[] = [];
  const schild = (wo: Group, text: string, x: number, y: number, zz: number, h = 0.0165) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    wo.add(s);
    schilder.push(s);
    return s;
  };

  /** Weicher Lichtfleck (additiv) um eine Lampe oder LED */
  const fleckTex = bs.textur("fo-fleck", () => {
    const n = 64, c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d")!;
    const v = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    v.addColorStop(0, "rgba(255,255,255,1)"); v.addColorStop(0.35, "rgba(255,255,255,0.5)"); v.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = v; g.fillRect(0, 0, n, n);
    return new CanvasTexture(c);
  });
  const fleck = (wo: Group, groesse: number, x: number, y: number, zz: number): Sprite => {
    const s = new Sprite(new SpriteMaterial({ map: fleckTex, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    s.scale.set(groesse, groesse, 1);
    s.position.set(x, y, zz);
    wo.add(s);
    return s;
  };

  const deko = new Group();
  scene.add(deko);
  const leitung = (wo: Group, von: [number, number, number], nach: [number, number, number], farbe: IsolierFarbe, via: [number, number, number][] = []) => {
    const k = kabel(bs, new Vector3(...von), new Vector3(...nach), farbe, { via: via.map((v) => new Vector3(...v)), durchhang: 0.004, stecker: false, radius: 0.0022 });
    wo.add(k);
  };
  const buchsen = (wo: Group, x: number, y: number, zz: number) => {
    for (const [dx, f] of [[-0.014, "rot"], [0.014, "schwarz"]] as const) {
      const b = buchse(bs, f);
      b.position.set(x + dx, y, zz);
      wo.add(b);
    }
  };

  // ---- Grundplatte und Kontaktschatten
  const gp = grundplatte(bs, 0.7, 0.33, { material: std("fo-platte", 0x3b414c, 0.2, 0.7) });
  scene.add(gp.gruppe);
  deko.add(kontaktschatten(bs, 0.7, 0.33, 0.6));

  // =================================================================================================
  // Netzgerät (Versuch 1 und 2): Drehknopf, Kontrollleuchte, Buchsen. Die Spannung liest man am Messgerät, nicht am Netzgerät.
  const netzgeraet = (wo: Group, x: number, zz: number, titel: string) => {
    quader(wo, 0.13, 0.085, 0.09, geraetGrau, x, P + 0.0425, zz);
    quader(wo, 0.122, 0.076, 0.002, gehaeuse, x, P + 0.0425, zz + 0.0455, 0.0006);
    const knopf = new Group();
    knopf.position.set(x - 0.028, P + 0.05, zz + 0.05);
    wo.add(knopf);
    zylinder(knopf, 0.017, 0.012, gehaeuse, 0, 0, 0.002, "z");
    quader(knopf, 0.003, 0.015, 0.002, stahl, 0, 0.008, 0.0095, 0.0004);
    zylinder(wo, 0.0035, 0.004, bs.material("fo-lampe-an", () => new MeshBasicMaterial({ color: 0x4ade80 })), x + 0.04, P + 0.066, zz + 0.047, "z", 10);
    buchsen(wo, x + 0.028, P + 0.024, zz + 0.047);
    schild(wo, titel, x, P + 0.105, zz + 0.03);
    return knopf;
  };

  /** Zeigerinstrument im Gehäuse; gibt die Zeigerfläche zurück */
  const messgeraet = (wo: Group, key: string, titel: string, x: number, zz: number): Tafel => {
    quader(wo, 0.132, 0.11, 0.05, gehaeuse, x, P + 0.055, zz);
    const t = tafel(wo, key, 0.12, 0.08, 768, 512, x, P + 0.064, zz + 0.0262);
    buchsen(wo, x, P + 0.013, zz + 0.026);
    schild(wo, titel, x, P + 0.125, zz, 0.014);
    return t;
  };

  // =================================================================================================
  // Versuch 1: Fotozelle
  const zelle = new Group();
  scene.add(zelle);
  const yS = P + 0.13; // Höhe des Lichtwegs
  // Quecksilberlampe im Gehäuse mit Lüftungsschlitzen und Austrittsrohr
  quader(zelle, 0.085, 0.11, 0.08, gehaeuse, -0.295, yS - 0.008, 0);
  for (let i = 0; i < 5; i++) quader(zelle, 0.05, 0.002, 0.006, std("fo-schlitz", 0x07080a, 0.2, 0.8), -0.295, yS + 0.0475, -0.024 + i * 0.012, 0.0004);
  zylinder(zelle, 0.008, yS - 0.063 - P, stahl, -0.295, (yS - 0.063 + P) / 2, 0);
  quader(zelle, 0.075, 0.01, 0.075, gehaeuse, -0.295, P + 0.005, 0);
  zylinder(zelle, 0.017, 0.028, gehaeuse, -0.24, yS, 0, "x");
  const hgKern = zylinder(zelle, 0.011, 0.002, bs.material("fo-hg", () => new MeshBasicMaterial({ color: 0xbfa8ff })), -0.2255, yS, 0, "x");
  const hgFleck = fleck(zelle, 0.05, -0.222, yS, 0);
  hgFleck.material.color.setHex(0x8f7bff);
  schild(zelle, "Quecksilberlampe", -0.29, yS + 0.085, 0, 0.0155);
  // Filterrad: fünf Gläser, das gewählte steht oben im Lichtweg. Die Scheibe steht quer zum Lichtweg, ihre Achse liegt darunter
  const rad = new Group();
  rad.position.set(-0.17, yS - 0.036, 0);
  zelle.add(rad);
  zylinder(rad, 0.056, 0.007, gehaeuse, 0, 0, 0, "x", 40);
  zylinder(rad, 0.007, 0.022, stahl, 0, 0, 0, "x", 12);
  K.linien.forEach((l, i) => {
    const a = (i / K.linien.length) * Math.PI * 2;
    const m = bs.material(`fo-filter:${i}`, () => new MeshBasicMaterial({ color: lichtFarbe(l.nm), side: DoubleSide }));
    zylinder(rad, 0.013, 0.009, m, 0, Math.cos(a) * 0.036, Math.sin(a) * 0.036, "x", 20);
  });
  zylinder(zelle, 0.006, yS - 0.04 - P, stahl, -0.17, (yS - 0.036 + P) / 2 - 0.002, 0);
  quader(zelle, 0.05, 0.01, 0.07, gehaeuse, -0.17, P + 0.005, 0);
  schild(zelle, "Filterrad", -0.165, yS + 0.048, 0, 0.0155);
  // Fotozelle: Gehäuse vorn offen, darin der Glaskolben mit großer Kathode (Halbzylinder) und Anodenstab
  const xZ = -0.055;
  quader(zelle, 0.11, 0.006, 0.09, gehaeuse, xZ, yS - 0.062, 0);
  quader(zelle, 0.11, 0.006, 0.09, gehaeuse, xZ, yS + 0.062, 0);
  quader(zelle, 0.11, 0.12, 0.006, gehaeuse, xZ, yS, -0.042);
  quader(zelle, 0.006, 0.12, 0.09, gehaeuse, xZ + 0.052, yS, 0);
  quader(zelle, 0.006, 0.038, 0.09, gehaeuse, xZ - 0.052, yS + 0.04, 0);
  quader(zelle, 0.006, 0.038, 0.09, gehaeuse, xZ - 0.052, yS - 0.04, 0);
  zylinder(zelle, 0.01, yS - 0.065 - P, stahl, xZ, (yS - 0.065 + P) / 2, 0);
  quader(zelle, 0.08, 0.01, 0.08, gehaeuse, xZ, P + 0.005, 0);
  zylinder(zelle, 0.036, 0.086, glas, xZ, yS, 0, "y", 32);
  mesh(zelle, bs.geometrie("fo-kuppel", () => new SphereGeometry(0.036, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2)), glas, xZ, yS + 0.043, 0);
  mesh(zelle, bs.geometrie("fo-kathode", () => new CylinderGeometry(0.028, 0.028, 0.064, 24, 1, true, Math.PI * 0.12, Math.PI * 0.76)), kathodenMetall, xZ, yS, 0);
  zylinder(zelle, 0.0022, 0.07, stahl, xZ - 0.012, yS, 0, "y", 10);
  schild(zelle, "Fotozelle", xZ, yS + 0.1, 0);
  schild(zelle, "Kathode", xZ + 0.075, yS + 0.02, 0.03, 0.0135);
  schild(zelle, "Anode", xZ - 0.026, yS - 0.05, 0.045, 0.0135);
  // Lichtweg
  const strahlMat = new MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.35, depthWrite: false, blending: AdditiveBlending });
  const xStart = -0.226, xEnde = xZ + 0.024;
  zylinder(zelle, 0.0075, xEnde - xStart, strahlMat, (xStart + xEnde) / 2, yS, 0, "x", 14).renderOrder = 3;
  // Elektronen im Kolben
  const elMat = bs.material("fo-elektron", () => new MeshBasicMaterial({ color: 0x6fd3ff }));
  const elGeo = bs.geometrie("fo-elektron", () => new SphereGeometry(0.0028, 8, 6));
  const elektronen = Array.from({ length: 14 }, () => { const m = mesh(zelle, elGeo, elMat); m.visible = false; return m; });
  // Geräte rechts
  const knopfZelle = netzgeraet(zelle, 0.12, -0.11, "Netzgerät");
  const voltmeter = messgeraet(zelle, "u", "Spannung", 0.07, 0.075);
  const amperemeter = messgeraet(zelle, "i", "Messverstärker", 0.225, 0.045);
  const kabelZelle = new Group();
  zelle.add(kabelZelle);
  leitung(kabelZelle, [xZ + 0.02, P + 0.01, -0.035], [0.143, P + 0.024, -0.047], "rot", [[0.03, P + 0.006, -0.04], [0.09, P + 0.006, -0.035]]);
  leitung(kabelZelle, [xZ - 0.02, P + 0.01, 0.035], [0.056, P + 0.013, 0.103], "blau", [[-0.035, P + 0.005, 0.11], [0.02, P + 0.005, 0.13]]);
  leitung(kabelZelle, [0.084, P + 0.013, 0.103], [0.211, P + 0.013, 0.073], "schwarz", [[0.11, P + 0.005, 0.13], [0.17, P + 0.005, 0.12]]);
  leitung(kabelZelle, [0.239, P + 0.013, 0.073], [0.115, P + 0.024, -0.047], "schwarz", [[0.3, P + 0.005, 0.04], [0.26, P + 0.005, -0.04]]);

  // =================================================================================================
  // Versuch 2: LED
  const ledTeil = new Group();
  scene.add(ledTeil);
  const knopfLed = netzgeraet(ledTeil, -0.23, -0.04, "Netzgerät");
  // Steckplatte mit Vorwiderstand und Leuchtdiode
  quader(ledTeil, 0.13, 0.016, 0.085, std("fo-steck", 0xe7e3d6, 0.1, 0.7), -0.06, P + 0.008, 0.02);
  for (let i = -5; i <= 5; i++) for (const zz of [-0.012, 0.012]) quader(ledTeil, 0.003, 0.001, 0.003, std("fo-loch", 0x555a63, 0.3, 0.6), -0.06 + i * 0.01, P + 0.0165, 0.02 + zz, 0.0002);
  zylinder(ledTeil, 0.0055, 0.026, std("fo-widerstand", 0xd8b684, 0.1, 0.6), -0.09, P + 0.027, 0.02, "x", 12);
  for (const [i, f] of [0x8b4513, 0x111111, 0xd97706].entries()) zylinder(ledTeil, 0.0058, 0.0028, std(`fo-ring:${f}`, f, 0.1, 0.5), -0.097 + i * 0.006, P + 0.027, 0.02, "x", 12);
  zylinder(ledTeil, 0.0007, 0.02, stahl, -0.109, P + 0.021, 0.02, "y", 6);
  const xLed = -0.035, yLed = P + 0.072;
  for (const dx of [-0.004, 0.004]) zylinder(ledTeil, 0.0008, 0.05, stahl, xLed + dx, P + 0.04, 0.02, "y", 6);
  const ledMat = new MeshStandardMaterial({ color: 0xff0000, emissive: 0x000000, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.85 });
  zylinder(ledTeil, 0.011, 0.018, ledMat, xLed, yLed, 0.02);
  mesh(ledTeil, bs.geometrie("fo-led-kuppe", () => new SphereGeometry(0.011, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), ledMat, xLed, yLed + 0.009, 0.02);
  const ledFleck = fleck(ledTeil, 0.13, xLed, yLed + 0.004, 0.035);
  const ledSchild = new Group();
  ledTeil.add(ledSchild);
  schild(ledSchild, "Leuchtdiode", xLed, yLed + 0.055, 0.02);
  // Vielfachmessgeräte mit gelbem Schutzrahmen
  const vielfach = (x: number, titel: string): Tafel => {
    quader(ledTeil, 0.098, 0.15, 0.036, std("fo-holster", 0xd6a91e, 0.15, 0.55), x, P + 0.075, 0.055, 0.006);
    quader(ledTeil, 0.086, 0.138, 0.004, gehaeuse, x, P + 0.075, 0.0745, 0.001);
    const t = tafel(ledTeil, `dmm:${titel}`, 0.078, 0.038, 512, 250, x, P + 0.117, 0.0772);
    zylinder(ledTeil, 0.02, 0.008, std("fo-drehknopf", 0x444a55, 0.3, 0.5), x, P + 0.064, 0.0785, "z", 24);
    quader(ledTeil, 0.004, 0.018, 0.002, stahl, x, P + 0.074, 0.083, 0.0005);
    buchsen(ledTeil, x, P + 0.021, 0.077);
    schild(ledTeil, titel, x, P + 0.17, 0.055, 0.0155);
    return t;
  };
  const dmmU = vielfach(0.065, "Spannung");
  const dmmI = vielfach(0.185, "Stromstärke");
  const kabelLed = new Group();
  ledTeil.add(kabelLed);
  leitung(kabelLed, [-0.216, P + 0.024, 0.008], [-0.11, P + 0.016, 0.02], "rot", [[-0.17, P + 0.005, 0.06]]);
  leitung(kabelLed, [xLed + 0.006, P + 0.018, 0.02], [0.171, P + 0.021, 0.077], "blau", [[0.02, P + 0.005, 0.1], [0.12, P + 0.005, 0.14]]);
  leitung(kabelLed, [0.199, P + 0.021, 0.077], [-0.188, P + 0.024, 0.008], "schwarz", [[0.2, P + 0.005, 0.15], [-0.05, P + 0.005, 0.155], [-0.16, P + 0.005, 0.09]]);
  leitung(kabelLed, [xLed - 0.005, P + 0.018, 0.028], [0.051, P + 0.021, 0.077], "rot", [[0.0, P + 0.005, 0.075]]);

  // =================================================================================================
  // Versuch 0: Hallwachs
  const hw = new Group();
  scene.add(hw);
  const xE = 0.04, yE = P + 0.105;
  quader(hw, 0.11, 0.012, 0.08, gehaeuse, xE, P + 0.006, 0);
  zylinder(hw, 0.008, 0.028, stahl, xE, P + 0.026, 0);
  // Gehäuse: Ring mit Rückwand, vorn Glas
  mesh(hw, bs.geometrie("fo-esk-ring", () => new TorusGeometry(0.068, 0.006, 10, 48)), stahl, xE, yE, 0.012);
  mesh(hw, bs.geometrie("fo-esk-ring", () => new TorusGeometry(0.068, 0.006, 10, 48)), stahl, xE, yE, -0.012);
  mesh(hw, bs.geometrie("fo-esk-wand", () => new CylinderGeometry(0.068, 0.068, 0.024, 48, 1, true).rotateX(Math.PI / 2)), bs.material("fo-esk-wand", () => new MeshStandardMaterial({ color: 0x8b93a1, metalness: 0.6, roughness: 0.45, side: DoubleSide })), xE, yE, 0);
  const skalaE = tafel(hw, "esk", 0.128, 0.128, 512, 512, xE, yE, -0.01);
  skalaE.mesh.geometry = bs.geometrie("fo-esk-blatt", () => new CircleGeometry(0.064, 48));
  mesh(hw, bs.geometrie("fo-esk-glas", () => new CircleGeometry(0.066, 48)), glas, xE, yE, 0.014).renderOrder = 4;
  quader(hw, 0.005, 0.085, 0.003, stahl, xE, yE + 0.008, -0.004, 0.0005);
  const zeiger = new Group();
  zeiger.position.set(xE, yE + 0.012, 0.001);
  hw.add(zeiger);
  quader(zeiger, 0.0032, 0.058, 0.002, std("fo-zeiger", 0x11151c, 0.4, 0.4), 0, -0.026, 0, 0.0004);
  zylinder(hw, 0.005, 0.008, stahl, xE, yE + 0.012, 0.002, "z", 14);
  zylinder(hw, 0.01, 0.02, std("fo-bernstein", 0xb7791f, 0.1, 0.35), xE, yE + 0.075, 0);
  zylinder(hw, 0.0035, 0.05, stahl, xE, yE + 0.085, 0, "y", 10);
  const yPlatte = yE + 0.112;
  zylinder(hw, 0.055, 0.005, zink, xE, yPlatte, 0, "y", 48);
  schild(hw, "Zinkplatte", xE - 0.095, yPlatte + 0.002, 0);
  schild(hw, "Elektroskop", xE - 0.115, yE, 0);
  const ladungNeg: Sprite[] = [], ladungPos: Sprite[] = [];
  for (let i = 0; i < 7; i++) {
    for (const [liste, text, farbe] of [[ladungNeg, "−", 0x60a5fa], [ladungPos, "+", 0xf87171]] as const) {
      const s = beschriftung([{ text }], 0.02);
      s.material.color.setHex(farbe);
      s.position.set(xE - 0.042 + i * 0.014, yPlatte + 0.013, 0.02);
      hw.add(s);
      liste.push(s);
    }
  }
  // Lampe am Stativ rechts oben, auf die Platte gerichtet
  const xL = 0.225, yL = yPlatte + 0.05;
  const stange = stativstange(bs, { hoehe: yL - P - 0.02 });
  stange.position.set(xL + 0.02, P, -0.02);
  hw.add(stange);
  const kopf = new Group();
  kopf.position.set(xL, yL, 0);
  kopf.rotation.z = Math.atan2(yL - yPlatte, xL - xE);
  hw.add(kopf);
  const hgKopf = new Group(), gluehKopf = new Group();
  kopf.add(hgKopf, gluehKopf);
  quader(hgKopf, 0.075, 0.052, 0.06, gehaeuse, 0.012, 0, 0);
  const hwKern = zylinder(hgKopf, 0.018, 0.003, bs.material("fo-hw-kern", () => new MeshBasicMaterial({ color: 0x4b4568 })), -0.027, 0, 0, "x", 20);
  zylinder(gluehKopf, 0.02, 0.03, gehaeuse, 0.02, 0, 0, "x", 20);
  const birneMat = new MeshBasicMaterial({ color: 0x6b6450 });
  mesh(gluehKopf, bs.geometrie("fo-birne", () => new SphereGeometry(0.025, 20, 14)), birneMat, -0.012, 0, 0);
  const hwFleck = fleck(kopf, 0.11, -0.035, 0, 0.01);
  const lampenSchild = [schild(hw, "Quecksilberlampe", xL + 0.035, yL - 0.05, 0.03, 0.0155), schild(hw, "Glühlampe", xL + 0.035, yL - 0.05, 0.03, 0.0155), schild(hw, "Lampe aus", xL + 0.035, yL - 0.05, 0.03, 0.0155)];
  const lichtMat = new MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.22, depthWrite: false, blending: AdditiveBlending });
  const lang = Math.hypot(xL - xE, yL - yPlatte) - 0.03;
  const kegel = new Mesh(bs.geometrie("fo-kegel", () => new CylinderGeometry(0.02, 0.048, lang, 24, 1, true).rotateZ(-Math.PI / 2)), lichtMat);
  kegel.position.x = -(lang / 2) - 0.03;
  kopf.add(kegel);
  // Glasscheibe im Halter: im Lichtweg oder daneben abgestellt
  const scheibe = new Group();
  hw.add(scheibe);
  quader(scheibe, 0.006, 0.115, 0.09, bs.material("fo-fenster", () => new MeshStandardMaterial({ color: 0x9fd4ff, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false })), 0, 0, 0, 0.001);
  quader(scheibe, 0.012, 0.01, 0.096, gehaeuse, 0, -0.06, 0);
  const glasSchild = schild(hw, "Glasscheibe", 0, 0, 0.05, 0.012);
  const glasStab = zylinder(hw, 0.005, 1, stahl, 0, 0, 0);
  const flugMat = bs.material("fo-hw-elektron", () => new MeshBasicMaterial({ color: 0x60a5fa }));
  const flug = Array.from({ length: 8 }, () => mesh(hw, elGeo, flugMat));

  // =================================================================================================
  const elektroskopBild = () => skalaE.neu("fest", (g, w, h) => {
    g.fillStyle = "#f4f1e8"; g.fillRect(0, 0, w, h);
    // Gradbogen unten: Der Zeiger hängt an seiner Achse (etwas über der Mitte) und schlägt nach rechts aus
    const cx = w / 2, cy = h / 2 - 0.012 / 0.128 * h, r = h * 0.4;
    g.strokeStyle = "#222"; g.fillStyle = "#222"; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, r, Math.PI / 2 - (70 * Math.PI) / 180, Math.PI / 2); g.stroke();
    g.font = "bold 26px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 0; i <= 7; i++) {
      const a = (i * 10 * Math.PI) / 180;
      g.beginPath(); g.moveTo(cx + r * Math.sin(a), cy + r * Math.cos(a)); g.lineTo(cx + (r + 18) * Math.sin(a), cy + (r + 18) * Math.cos(a)); g.stroke();
      if (i % 2 === 0) g.fillText(String(i), cx + (r + 40) * Math.sin(a), cy + (r + 40) * Math.cos(a));
    }
  });

  const zeichnen = () => {
    zelle.visible = z.versuch === 1;
    ledTeil.visible = z.versuch === 2;
    hw.visible = z.versuch === 0;
    const schema = modus === "schema";
    B.hintergrund(FARBEN[modus]);
    deko.visible = !schema;
    kabelZelle.visible = kabelLed.visible = true;
    umg.setSchema(schema);
    // Auf hellem Grund verschwindet additives Licht: dort gewöhnlich überblenden
    for (const m of [strahlMat, lichtMat, hwFleck.material, hgFleck.material, ledFleck.material]) {
      const art = schema ? NormalBlending : AdditiveBlending;
      if (m.blending !== art) { m.blending = art; m.needsUpdate = true; }
    }
    for (const s of schilder) s.material.color.setHex(schema ? 0x1c2733 : 0xe6edf5);
    if (z.versuch === 1) {
      const l = linie(z);
      const I = stromAblesen(fotostrom(z));
      const u = spannungAblesen(z);
      rad.rotation.x = -(z.filter / K.linien.length) * Math.PI * 2;
      strahlMat.color.setHex(lichtFarbe(l.nm));
      strahlMat.opacity = 0.12 + 0.4 * (z.I / 100) * (l.nm < 390 ? 0.6 : 1);
      hgKern.visible = true;
      hgFleck.material.opacity = 0.35 + 0.5 * (z.I / 100);
      knopfZelle.rotation.z = 1.2 - ((z.Uc - K.ucMin) / (K.ucMax - K.ucMin)) * 4;
      voltmeter.neu(`u${u}`, (g, w, h) => zeigerBild(g, w, h, { min: K.ucMin, max: K.ucMax, teil: 0.05, je: 10, wert: u, einheit: "V", stellen: 1 }));
      amperemeter.neu(`i${I}`, (g, w, h) => zeigerBild(g, w, h, { min: 0, max: 3, teil: 0.1, je: 10, wert: I, einheit: "nA", stellen: 0 }));
    } else if (z.versuch === 2) {
      const I = ledStrom(z);
      const U = z.ablesefehler ? spannungAblesen(z) : ledSpannung(z);
      const farbe = farbeVon(ledVon(z).nm);
      // Helligkeit nach dem Strom (logarithmisch): bei 0,1 mA gerade sichtbar
      const hell = Math.max(0, Math.min(1, Math.log10(Math.max(I, 1e-9) / 0.02) / 2.6));
      ledMat.color.setHex(farbe);
      ledMat.emissive.setHex(farbe);
      ledMat.emissiveIntensity = hell * 1.6;
      ledFleck.material.color.setHex(farbe);
      ledFleck.material.opacity = hell;
      ledFleck.visible = hell > 0.02;
      knopfLed.rotation.z = 2 - (z.Ul / 3.5) * 4;
      dmmU.neu(`u${U.toFixed(2)}`, (g, w, h) => ziffernBild(g, w, h, de(U, 2), "V"));
      dmmI.neu(`i${I.toFixed(2)}`, (g, w, h) => ziffernBild(g, w, h, de(I, I < 9.995 ? 2 : 1), "mA"));
    } else {
      elektroskopBild();
      const an = z.lampe > 0;
      hgKopf.visible = z.lampe !== 1;
      gluehKopf.visible = z.lampe === 1;
      lampenSchild.forEach((s, i) => { s.visible = i === (z.lampe === 2 ? 0 : z.lampe === 1 ? 1 : 2); });
      (hwKern.material as MeshBasicMaterial).color.setHex(z.lampe === 2 ? 0xc4b5fd : 0x3a3650);
      birneMat.color.setHex(z.lampe === 1 ? 0xffe6a8 : 0x6b6450);
      hwFleck.visible = an;
      hwFleck.material.color.setHex(z.lampe === 2 ? 0x8b5cf6 : 0xffc766);
      hwFleck.material.opacity = 0.35 + 0.5 * (z.I / 100);
      kegel.visible = an;
      lichtMat.color.setHex(z.lampe === 2 ? 0x8b5cf6 : 0xffd27a);
      lichtMat.opacity = (z.lampe === 2 ? 0.26 : 0.2) * (0.4 + 0.6 * (z.I / 100));
      // Glas in den Lichtweg (auf 45 % des Wegs von der Platte zur Lampe) oder rechts unten abgestellt
      const gx = z.glas ? xE + (xL - xE) * 0.52 : xL + 0.085;
      const gy = z.glas ? yPlatte + (yL - yPlatte) * 0.52 : P + 0.066;
      scheibe.position.set(gx, gy, 0);
      scheibe.rotation.z = z.glas ? kopf.rotation.z : 0;
      glasStab.visible = z.glas;
      glasStab.position.set(gx + 0.02, (gy - 0.06 + P) / 2, 0);
      glasStab.scale.y = Math.max(0.01, gy - 0.06 - P);
      glasSchild.position.set(gx, z.glas ? gy + 0.085 : gy + 0.08, 0.03);
    }
  };

  const bewegen = () => {
    const t = opts.uhr.t;
    if (z.versuch === 1) {
      const takt = 0.6 / Math.max(0.1, z.I / 100);
      const ug = grenzspannung(z);
      const b = ug > 0 ? z.Uc / ug : 0;
      let k = 0;
      for (let i = Math.max(0, Math.floor((t - 2.2) / takt)); i <= Math.floor(t / takt) && k < elektronen.length; i++) {
        const e = ereignis(z, i);
        const tt = t - e.start - 0.3;
        if (!e.elektron || tt < 0) continue;
        const x = Math.sqrt(e.u) * 1.25 * tt - ((b * 1.25 * 1.25) / 2) * tt * tt;
        if (x < 0 || x >= 1) continue;
        const m = elektronen[k++]!;
        const von = xZ + 0.022, nach = xZ - 0.01;
        m.visible = true;
        m.position.set(von + (nach - von) * x, yS + (e.ort - 0.5) * 0.052 * (1 - 0.5 * x), 0.012 * Math.sin(i * 2.1) * (1 - x));
      }
      for (; k < elektronen.length; k++) elektronen[k]!.visible = false;
    } else if (z.versuch === 0) {
      const q = elektroskopLadung(opts.uhr, z);
      zeiger.rotation.z = ((6 + 50 * q) * Math.PI) / 180;
      const anzahl = Math.ceil(7 * q);
      ladungNeg.forEach((s, i) => { s.visible = z.negativ && i < anzahl; });
      ladungPos.forEach((s, i) => { s.visible = !z.negativ && i < anzahl; });
      // Elektronen sieht man im echten Versuch nicht: nur im Schema
      const licht = modus === "schema" && uvAmPlatte(z) && q > 0;
      flug.forEach((m, i) => {
        m.visible = licht;
        if (!licht) return;
        const ph = (t * 0.8 + i / flug.length) % 1;
        // negativ: die Elektronen fliegen davon; positiv: sie kehren zur Platte zurück
        const hoch = z.negativ ? ph * 0.085 : Math.sin(ph * Math.PI) * 0.028;
        m.position.set(xE - 0.04 + i * 0.011 + (z.negativ ? ph * 0.01 * (i - 3.5) : 0), yPlatte + 0.008 + hoch, 0.012 * Math.sin(i * 2.6));
        m.scale.setScalar(z.negativ ? 1.2 - ph * 0.7 : 1);
      });
    }
  };

  zeichnen();
  bewegen();
  B.beiZeichnen(bewegen);
  B.beiEntsorgen(() => { for (const t of tafeln) t.dispose(); });

  return {
    setZustand(neu: SimZustand) {
      const vorher = z.versuch;
      z = normalisiere(neu);
      if (z.versuch !== vorher) { Object.assign(posen, POSEN_JE_VERSUCH[z.versuch]); B.setAnsicht(ansicht); }
      zeichnen();
      bewegen();
    },
    setModus(m) { if (m === modus) return; modus = m; zeichnen(); },
    setAnsicht(id) { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
