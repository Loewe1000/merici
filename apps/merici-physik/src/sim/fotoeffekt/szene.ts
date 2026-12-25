// 3D-Szene des Fotoeffekts (three.js), drei Aufbauten auf dem Labortisch, je nach Versuch (Geräte in teile.ts):
//  0  Hallwachs: Elektroskop mit Zinkplatte, Glühlampe oder Quecksilberlampe am Stativ, Glasscheibe im Halter
//  1  Fotozelle: auf der optischen Bank Quecksilberlampe, Filterrad und Vakuum-Fotozelle (Gehäuse vorn offen); Netzgerät, Spannungsmesser parallel dazu,
//     Messverstärker mit Strommesser (Zeiger)
//  2  LED: Netzgerät, Leuchtdiode mit Vorwiderstand auf der Steckplatte, zwei Vielfachmessgeräte
// Die Anzeigen der Geräte sind gemalte Flächen und zeigen genau das, was auch in die Messtabelle gehört. Die Physik rechnet physik.ts.
// Koordinaten in m, y nach oben, Blick von +z. Licht in der Fotozelle läuft von links nach rechts.
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NormalBlending, PlaneGeometry, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3,
} from "three";
import type { SimZustand } from "../kern/typen";
import { spektralRgb } from "../kern/welle";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, drehkoerper, muffe, stativstange } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { raendel, stab } from "../ui/laborteile";
import type { Kleinteil } from "../ui/optikteile";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { elektroskopLadung } from "./elektroskop";
import {
  buchsenAn, buendle, draehtchen, kasten, laborKabel, netzgeraet, netzleitung, ring, sammler, schiene, steckplatte, vielfachGeraet, walze, werkstoffe,
  widerstandsKoerper, zeigerGehaeuse, type Ende, type Ort,
} from "./teile";
import { K, ereignis, fotostrom, grenzspannung, ledSpannung, ledStrom, ledVon, linie, normalisiere, spannungAblesen, stromAblesen, uvAmPlatte, type FotoZustand } from "./physik";

/** Ansichten je Versuch (Hallwachs, Fotozelle, LED): Der Aufbau ist je Versuch verschieden groß */
const POSEN_JE_VERSUCH: readonly Record<string, Pose>[] = [
  { aufbau: { az: 4, el: 12, dist: 0.86, ziel: [0.08, 0.175, 0], schmal: 0.95, schmalQuer: 1.02 }, messblick: { az: 0, el: 8, dist: 0.6, ziel: [0.04, 0.165, 0], schmal: 1.1, schmalQuer: 1.05 } },
  { aufbau: { az: 6, el: 22, dist: 0.78, ziel: [-0.035, 0.085, 0], schmal: 0.95, schmalQuer: 1.02 }, messblick: { az: 0, el: 14, dist: 0.4, ziel: [0.145, 0.09, 0.06], schmal: 1.2, schmalQuer: 1.05 } },
  { aufbau: { az: 6, el: 22, dist: 0.68, ziel: [-0.025, 0.08, 0], schmal: 0.95, schmalQuer: 1.02 }, messblick: { az: 0, el: 10, dist: 0.38, ziel: [0.125, 0.11, 0.06], schmal: 1.15, schmalQuer: 1.05 } },
];
const FARBEN = { real: 0x10141b, schema: 0xf1f4f8 } as const;
/** Höhe der Tischplatte */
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
  g.font = `bold ${Math.round(h * 0.58)}px ui-monospace, Menlo, monospace`; g.textAlign = "right";
  g.fillText(text, w * 0.72, h * 0.74);
  g.font = `bold ${Math.round(h * 0.31)}px Arial, sans-serif`; g.textAlign = "left";
  g.fillText(einheit, w * 0.735, h * 0.74);
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let ansicht = opts.ansicht;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN_JE_VERSUCH[normalisiere(opts.zustand).versuch]!, start: opts.ansicht, zoom: [0.2, 1.6], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  let z: FotoZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const bs = bausatzVon(B);
  const lab = labor(B, { licht: "gedimmt", helligkeit: 1.35, radius: 0.4, mitte: [0, 0.1, 0], tisch: { art: "holz", breite: 1.1, tiefe: 0.6, y: P } });
  const himmel = scene.children.find((o): o is HemisphereLight => o instanceof HemisphereLight)!;
  const w = werkstoffe(bs);
  const merker: Kleinteil[] = [];
  const Q = Math.PI / 2;

  const stahl = w.chrom;
  const zink = w.std("zink", 0x9aa7b3, 0.75, 0.55);
  const kathodenMetall = bs.material("fo-kathode", () => new MeshStandardMaterial({ color: 0xc9b37a, metalness: 0.75, roughness: 0.4, side: DoubleSide }));
  const glas = bs.material("fo-glas", () => new MeshStandardMaterial({ color: 0xbfe0ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide }));

  const mesh = (wo: Group, geo: BufferGeometry, mat: MeshStandardMaterial | MeshBasicMaterial, x = 0, y = 0, zz = 0): Mesh => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, zz);
    wo.add(m);
    return m;
  };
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

  /** Kontaktschatten, Netzleitungen: nur in der Realansicht */
  const deko: Group[] = [];
  const dekoIn = (wo: Group) => { const g = new Group(); wo.add(g); deko.push(g); return g; };
  const schatten = (wo: Group, b: number, t: number, x: number, zz: number) => { const m = standschatten(bs, b, t, P, 0.4); m.position.x = x; m.position.z = zz; wo.add(m); };
  const stelle = <T extends Group>(wo: Group, g: T, x: number, y: number, zz: number): T => { g.position.set(x, y, zz); wo.add(g); return g; };

  /** Netzgerät (Versuch 1 und 2). Die Spannung liest man am Messgerät, nicht am Netzgerät */
  const netz = (wo: Group, name: string, x: number, zz: number) => {
    const n = netzgeraet(bs, w, name, merker);
    stelle(wo, n.gruppe, x, P, zz);
    const d = dekoIn(wo);
    schatten(d, 0.15, 0.11, x, zz);
    netzleitung(bs, d, w, [[x - 0.03, P + 0.03, zz - 0.045], [x - 0.031, P + 0.022, zz - 0.085], [x - 0.04, P + 0.004, zz - 0.13], [x - 0.065, P + 0.003, -0.29], [x - 0.07, P - 0.07, -0.325]]);
    schild(wo, "Netzgerät", x, P + 0.105, zz + 0.03);
    return n.knopf;
  };

  /** Zeigerinstrument im Gehäuse; gibt die Zeigerfläche zurück */
  // Randschilder stehen etwas nach innen, damit sie am Handy im Bild bleiben
  const messgeraet = (wo: Group, key: string, titel: string, x: number, zz: number): Tafel => {
    stelle(wo, zeigerGehaeuse(bs, w, key, key === "i", merker), x, P, zz);
    schatten(dekoIn(wo), 0.16, 0.08, x, zz);
    // Das Blatt ist etwas breiter als die Skala, damit „−1,0“ ganz darauf steht
    const t = tafel(wo, key, 0.124, 0.08, 794, 512, x, P + 0.064, zz + 0.0262);
    schild(wo, titel, key === "i" ? x - 0.048 : x, key === "i" ? P + 0.137 : P + 0.125, zz, 0.014);
    if (key === "i") netzleitung(bs, dekoIn(wo), w, [[x + 0.035, P + 0.03, zz - 0.025], [x + 0.036, P + 0.022, zz - 0.045], [x + 0.038, P + 0.013, zz - 0.068], [x + 0.045, P + 0.003, zz - 0.13], [x + 0.055, P + 0.003, -0.29], [x + 0.057, P - 0.07, -0.325]]);
    return t;
  };

  // =================================================================================================
  // Versuch 1: Fotozelle
  const zelle = new Group();
  scene.add(zelle);
  const yS = P + 0.13; // Höhe des Lichtwegs
  const xZ = -0.055;
  stelle(zelle, schiene(bs, w, -0.345, 0.008, merker), 0, P, 0);
  schatten(dekoIn(zelle), 0.4, 0.075, -0.17, 0);
  const bank = sammler(bs, "zelle", merker);
  const yR = P + 0.012; // Oberseite der Schiene
  /** Reiter auf der Schiene mit Klemmschraube vorn */
  const reiterAuf = (x: number, b: number) => {
    bank.teil(w.schwarz, kasten(b, 0.012, 0.056, 0.0025), [x, yR + 0.006, 0]);
    bank.teil(w.chrom, walze(0.0025, 0.008, 8), [x, yR + 0.006, 0.031], [Q, 0, 0]);
    bank.teil(w.schwarz, raendel(0.0065, 0.005, 16).rotateX(Q), [x, yR + 0.006, 0.034]);
  };
  /** Säule auf dem Reiter mit Halter */
  const stiel = (x: number, oben: number) => {
    bank.teil(w.schwarz, walze(0.0105, 0.018, 20), [x, yR + 0.021, 0]);
    bank.teil(w.chrom, walze(0.0062, oben - yR - 0.012, 16), [x, (oben + yR + 0.012) / 2, 0]);
  };

  // Quecksilberlampe: Blechgehäuse mit Lüftungsschlitzen, Lüftungshaube und Lichtrohr mit Blendenringen
  reiterAuf(-0.295, 0.05);
  stiel(-0.295, yS - 0.06);
  bank.teil(w.lack, kasten(0.085, 0.11, 0.08, 0.007), [-0.295, yS - 0.008, 0]);
  bank.teil(w.schwarz, kasten(0.06, 0.008, 0.056, 0.003), [-0.295, yS + 0.05, 0]);
  bank.teil(w.lack, kasten(0.068, 0.006, 0.064, 0.0028), [-0.295, yS + 0.06, 0]);
  for (let i = 0; i < 6; i++) bank.teil(w.schwarz, kasten(0.052, 0.0033, 0.0014, 0.0006), [-0.298, yS - 0.04 + i * 0.0085, 0.0403]);
  for (const y of [yS + 0.035, yS - 0.052]) for (const x of [-0.33, -0.26]) bank.teil(w.chrom, walze(0.0024, 0.0016, 10), [x, y, 0.0404], [Q, 0, 0]);
  bank.teil(w.alu, ring(0.012, 0.022, 0.006, 28), [-0.2497, yS, 0], [0, 0, Q]);
  bank.teil(w.schwarz, walze(0.0158, 0.022, 28), [-0.237, yS, 0], [0, 0, Q]);
  bank.teil(w.schwarz, ring(0.0112, 0.0175, 0.005, 28), [-0.2285, yS, 0], [0, 0, Q]);
  const hgKern = zylinder(zelle, 0.011, 0.002, bs.material("fo-hg", () => new MeshBasicMaterial({ color: 0xbfa8ff })), -0.2255, yS, 0, "x");
  const hgFleck = fleck(zelle, 0.05, -0.222, yS, 0);
  hgFleck.material.color.setHex(0x8f7bff);
  netzleitung(bs, dekoIn(zelle), w, [[-0.31, yS - 0.045, -0.04], [-0.315, yS - 0.06, -0.075], [-0.33, P + 0.02, -0.12], [-0.34, P + 0.004, -0.2], [-0.348, P + 0.003, -0.29], [-0.352, P - 0.07, -0.325]]);
  schild(zelle, "Quecksilberlampe", -0.24, yS + 0.085, 0, 0.0155);

  // Filterrad: fünf Gläser in Fassungen, das gewählte steht oben im Lichtweg. Die Scheibe steht quer zum Lichtweg, gelagert an einem Arm dahinter
  const rad = new Group();
  rad.position.set(-0.17, yS - 0.036, 0);
  zelle.add(rad);
  const rs = sammler(bs, "rad", merker);
  rs.teil(w.lack, walze(0.054, 0.006, 48), [0, 0, 0], [0, 0, Q]);
  rs.teil(w.alu, ring(0.0535, 0.0565, 0.0075, 48), [0, 0, 0], [0, 0, Q]);
  rs.teil(w.chrom, walze(0.011, 0.01, 24), [0, 0, 0], [0, 0, Q]);
  rs.teil(w.schwarz, raendel(0.0075, 0.008, 18).rotateZ(Q), [-0.005, 0, 0]);
  K.linien.forEach((l, i) => {
    const a = (i / K.linien.length) * Math.PI * 2, y = Math.cos(a) * 0.036, zz = Math.sin(a) * 0.036;
    const m = bs.material(`fo-filter:${i}`, () => new MeshBasicMaterial({ color: lichtFarbe(l.nm), side: DoubleSide }));
    zylinder(rad, 0.0115, 0.0072, m, 0, y, zz, "x", 20);
    rs.teil(w.alu, ring(0.0115, 0.015, 0.0085, 24), [0, y, zz], [0, 0, Q]);
    const b = a + Math.PI / K.linien.length;
    rs.teil(w.schwarz, walze(0.0028, 0.008, 10), [0, Math.cos(b) * 0.05, Math.sin(b) * 0.05], [0, 0, Q]);
  });
  rs.fertig(rad);
  reiterAuf(-0.157, 0.028);
  bank.teil(w.schwarz, walze(0.009, 0.016, 18), [-0.157, yR + 0.02, 0]);
  bank.teil(w.chrom, walze(0.005, yS - 0.036 - yR - 0.012, 16), [-0.157, (yS - 0.036 + yR + 0.012) / 2, 0]);
  bank.teil(w.schwarz, kasten(0.012, 0.018, 0.018, 0.004), [-0.157, yS - 0.036, 0]);
  bank.teil(w.chrom, walze(0.0035, 0.02, 12), [-0.165, yS - 0.036, 0], [0, 0, Q]);
  schild(zelle, "Filterrad", -0.165, yS + 0.048, 0, 0.0155);

  // Fotozelle: Schutzgehäuse vorn offen mit Lichtfenster links, darin der Glaskolben auf seinem Sockel
  reiterAuf(xZ, 0.06);
  // Anschlusskasten mit den beiden Buchsen (vorn Anode, hinten Kathode)
  bank.teil(w.lack, kasten(0.066, 0.02, 0.068, 0.004), [xZ, yR + 0.021, 0]);
  buchsenAn(bs, zelle, [[xZ - 0.018, yR + 0.021, 0.034, "blau"]]);
  const hinten = new Group();
  hinten.position.set(xZ + 0.018, yR + 0.021, -0.034);
  hinten.rotation.y = Math.PI;
  zelle.add(hinten);
  buchsenAn(bs, hinten, [[0, 0, 0, "rot"]]);
  bank.teil(w.chrom, walze(0.0085, yS - 0.065 - yR - 0.03, 18), [xZ, (yS - 0.065 + yR + 0.03) / 2, 0]);
  bank.teil(w.lack, kasten(0.11, 0.007, 0.09, 0.0028), [xZ, yS - 0.0615, 0]);
  bank.teil(w.lack, kasten(0.11, 0.007, 0.09, 0.0028), [xZ, yS + 0.0615, 0]);
  bank.teil(w.lack, kasten(0.11, 0.12, 0.006, 0.0022), [xZ, yS, -0.042]);
  bank.teil(w.lack, kasten(0.007, 0.12, 0.09, 0.0028), [xZ + 0.052, yS, 0]);
  for (const s of [-1, 1]) bank.teil(w.lack, kasten(0.007, 0.038, 0.09, 0.0028), [xZ - 0.052, yS + s * 0.04, 0]);
  // Fensterrahmen am Lichteintritt und Schrauben
  for (const s of [-1, 1]) {
    bank.teil(w.alu, kasten(0.004, 0.005, 0.064, 0.0012), [xZ - 0.0565, yS + s * 0.0235, 0]);
    bank.teil(w.alu, kasten(0.004, 0.042, 0.005, 0.0012), [xZ - 0.0565, yS, s * 0.0295]);
    for (const t of [-1, 1]) bank.teil(w.chrom, walze(0.0022, 0.0015, 10), [xZ + s * 0.047, yS + t * 0.0615, 0.0455], [Q, 0, 0]);
  }
  // Sockel des Kolbens aus Isolierstoff, Zuleitungen zu Kathode und Anode
  bank.teil(w.schwarz, walze(0.031, 0.013, 32), [xZ, yS - 0.0515, 0]);
  bank.teil(w.messing, ring(0.0305, 0.0335, 0.004, 32), [xZ, yS - 0.046, 0]);
  for (const g of draehtchen([[xZ + 0.028, yS - 0.031, 0], [xZ + 0.022, yS - 0.046, 0]], 0.0009)) bank.teil(w.chrom, g);
  bank.fertig(zelle);
  mesh(zelle, bs.geometrie("fo-kolben", () => new CylinderGeometry(0.034, 0.034, 0.077, 32, 1, true)), glas, xZ, yS - 0.0075, 0);
  mesh(zelle, bs.geometrie("fo-kuppel", () => new SphereGeometry(0.034, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1)), glas, xZ, yS + 0.031, 0);
  zylinder(zelle, 0.004, 0.008, glas, xZ, yS + 0.052, 0);
  mesh(zelle, bs.geometrie("fo-kathode", () => new CylinderGeometry(0.028, 0.028, 0.064, 24, 1, true, Math.PI * 0.12, Math.PI * 0.76)), kathodenMetall, xZ, yS, 0);
  zylinder(zelle, 0.0022, 0.082, stahl, xZ - 0.012, yS - 0.006, 0, "y", 10);
  mesh(zelle, bs.geometrie("fo-anodenkopf", () => new TorusGeometry(0.004, 0.0012, 8, 18)), stahl, xZ - 0.012, yS + 0.038, 0);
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
  const knopfZelle = netz(zelle, "a", 0.12, -0.11);
  const voltmeter = messgeraet(zelle, "u", "Spannung", 0.07, 0.075);
  const amperemeter = messgeraet(zelle, "i", "Messverstärker", 0.225, 0.045);
  // Verdrahtung: Netzgerät, Fotozelle und Messverstärker in Reihe, der Spannungsmesser parallel zum Netzgerät
  const vorn: Ort = [0, 0, 1];
  const yN = P + 0.024, zN = -0.11 + 0.0524, yM = P + 0.013;
  const netzRot: Ende = { muendung: [0.134, yN, zN], raus: vorn }, netzSchwarz: Ende = { muendung: [0.162, yN, zN], raus: vorn };
  const boden = P + 0.001;
  const draehte = new Group();
  draehte.add(
    laborKabel(bs, "rot", { muendung: [xZ + 0.018, yR + 0.021, -0.0406], raus: [0, 0, -1] }, netzRot, [[0.0, P + 0.005, -0.085], [0.045, P + 0.003, -0.045], [0.1, P + 0.003, -0.012]], boden),
    laborKabel(bs, "blau", { muendung: [xZ - 0.018, yR + 0.021, 0.0406], raus: vorn }, { muendung: [0.211, yM, 0.0766], raus: vorn },
      [[-0.06, P + 0.003, 0.11], [0.0, P + 0.003, 0.15], [0.1, P + 0.003, 0.16], [0.18, P + 0.003, 0.14]], boden),
    laborKabel(bs, "schwarz", { muendung: [0.239, yM, 0.0766], raus: vorn }, netzSchwarz,
      [[0.29, P + 0.003, 0.11], [0.32, P + 0.003, 0.03], [0.29, P + 0.003, -0.025], [0.22, P + 0.003, -0.02]], boden),
    laborKabel(bs, "rot", { muendung: [0.056, yM, 0.1066], raus: vorn }, { ...netzRot, stapel: true },
      [[0.022, P + 0.003, 0.128], [-0.012, P + 0.003, 0.1], [-0.012, P + 0.003, 0.062], [0.01, P + 0.003, 0.037], [0.03, P + 0.003, 0.01], [0.07, P + 0.004, -0.02]], boden),
    laborKabel(bs, "schwarz", { muendung: [0.084, yM, 0.1066], raus: vorn }, { ...netzSchwarz, stapel: true },
      [[0.125, P + 0.003, 0.13], [0.148, P + 0.003, 0.085], [0.149, P + 0.003, 0.02]], boden),
  );
  zelle.add(draehte);
  buendle(bs, "draht-zelle", [draehte], zelle, merker);

  // =================================================================================================
  // Versuch 2: LED
  const ledTeil = new Group();
  scene.add(ledTeil);
  const knopfLed = netz(ledTeil, "b", -0.23, -0.04);
  // Steckplatte mit Vorwiderstand und Leuchtdiode
  stelle(ledTeil, steckplatte(bs, w), -0.06, P, 0.02);
  schatten(dekoIn(ledTeil), 0.15, 0.1, -0.06, 0.02);
  const xLed = -0.035, yLed = P + 0.072, yB = P + 0.016;
  const st = sammler(bs, "steck", merker);
  st.teil(w.std("widerstand", 0xd8b684, 0.05, 0.5), widerstandsKoerper(bs).clone(), [-0.09, P + 0.027, 0.02]);
  for (const [i, f] of [0x8b4513, 0x111111, 0xd97706, 0xc9a227].entries()) st.teil(w.std(`ring:${f}`, f, i === 3 ? 0.8 : 0.1, 0.4), walze(0.0053, 0.0022, 16), [-0.0945 + i * 0.0035 + (i === 3 ? 0.003 : 0), P + 0.027, 0.02], [0, 0, Q]);
  for (const g of [
    ...draehtchen([[-0.102, P + 0.027, 0.02], [-0.11, P + 0.027, 0.02], [-0.11, yB, 0.02]]),
    ...draehtchen([[-0.078, P + 0.027, 0.02], [-0.071, P + 0.027, 0.02], [-0.071, yB, 0.02]]),
    ...draehtchen([[-0.071, yB + 0.002, 0.02], [-0.055, yB + 0.004, 0.02], [xLed - 0.008, yB + 0.002, 0.02]]),
    ...draehtchen([[xLed - 0.008, yB, 0.02], [xLed - 0.008, yB + 0.014, 0.02], [xLed - 0.004, yB + 0.022, 0.02], [xLed - 0.004, yLed - 0.009, 0.02]]),
    ...draehtchen([[xLed + 0.008, yB, 0.02], [xLed + 0.008, yB + 0.014, 0.02], [xLed + 0.004, yB + 0.022, 0.02], [xLed + 0.004, yLed - 0.009, 0.02]]),
  ]) st.teil(w.alu, g);
  /** Stecker einer Steckbrücke im Loch; das Kabel setzt oben an */
  const stift = (x: number, zz: number, farbe: "rot" | "blau"): Ende => {
    st.teil(w.ms.isolierung(farbe === "rot" ? 0xc4271f : 0x1f4fb4), kasten(0.0052, 0.011, 0.0052, 0.0014), [x, yB + 0.0055, zz]);
    return { muendung: [x, yB + 0.009, zz], raus: [0, 1, 0], stift: true };
  };
  const inPlus = stift(-0.11, 0.0265, "rot"), anodeU = stift(xLed - 0.008, 0.028, "rot"), katodeI = stift(xLed + 0.008, 0.027, "blau"), katodeU = stift(xLed + 0.008, 0.0135, "blau");
  st.fertig(ledTeil);
  const ledMat = new MeshStandardMaterial({ color: 0xff0000, emissive: 0x000000, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.85 });
  mesh(ledTeil, bs.geometrie("fo-led", () => drehkoerper([[0, -0.009], [0.0132, -0.009], [0.0132, -0.006], [0.0108, -0.006], [0.0108, 0.008], [0.0101, 0.0122], [0.0081, 0.0158], [0.0049, 0.0185], [0, 0.0196]], bs.seg(28, 18), { hart: false })), ledMat, xLed, yLed, 0.02);
  // Kelch mit Kristall im Innern
  mesh(ledTeil, bs.geometrie("fo-led-kelch", () => drehkoerper([[0, -0.009], [0.0012, -0.009], [0.0012, 0.001], [0.0042, 0.005], [0.003, 0.005], [0, 0.003]], 12)), stahl, xLed, yLed, 0.02);
  const ledFleck = fleck(ledTeil, 0.13, xLed, yLed + 0.004, 0.035);
  const ledSchild = new Group();
  ledTeil.add(ledSchild);
  schild(ledSchild, "Leuchtdiode", xLed, yLed + 0.055, 0.02);
  // Vielfachmessgeräte mit gelbem Schutzrahmen
  const vielfach = (x: number, art: "U" | "I", titel: string): Tafel => {
    stelle(ledTeil, vielfachGeraet(bs, w, art, merker), x, P, 0.055);
    schatten(dekoIn(ledTeil), 0.125, 0.07, x, 0.055);
    const t = tafel(ledTeil, `dmm:${titel}`, 0.078, 0.038, 512, 250, x, P + 0.117, 0.0779);
    // Das rechte Schild rückt etwas nach innen: am Handy bliebe es sonst nicht ganz im Bild
    schild(ledTeil, titel, art === "I" ? x - 0.022 : x, P + 0.17, 0.055, 0.0155);
    return t;
  };
  const dmmU = vielfach(0.065, "U", "Spannung");
  const dmmI = vielfach(0.185, "I", "Stromstärke");
  const dose = (x: number): Ende => ({ muendung: [x, P + 0.021, 0.0818], raus: vorn });
  const zL = -0.04 + 0.0524;
  const draehteLed = new Group();
  draehteLed.add(
    laborKabel(bs, "rot", { muendung: [-0.216, P + 0.024, zL], raus: vorn }, inPlus, [[-0.195, P + 0.004, 0.07], [-0.15, P + 0.004, 0.06], [-0.13, P + 0.027, 0.042]], boden),
    laborKabel(bs, "blau", katodeI, dose(0.171), [[-0.012, P + 0.031, 0.058], [0.0, P + 0.012, 0.084], [0.012, P + 0.003, 0.115], [0.055, P + 0.003, 0.14], [0.12, P + 0.003, 0.145]], boden),
    laborKabel(bs, "schwarz", dose(0.199), { muendung: [-0.188, P + 0.024, zL], raus: vorn },
      [[0.215, P + 0.003, 0.14], [0.14, P + 0.003, 0.185], [-0.05, P + 0.003, 0.175], [-0.165, P + 0.003, 0.085]], boden),
    laborKabel(bs, "rot", anodeU, dose(0.051), [[-0.035, P + 0.031, 0.058], [-0.016, P + 0.008, 0.088], [0.0, P + 0.003, 0.11], [0.04, P + 0.003, 0.125]], boden),
    laborKabel(bs, "schwarz", dose(0.079), katodeU, [[0.108, P + 0.003, 0.118], [0.127, P + 0.003, 0.085], [0.124, P + 0.003, 0.025], [0.08, P + 0.003, -0.008], [0.025, P + 0.004, -0.02], [0.01, P + 0.027, -0.002]], boden),
  );
  ledTeil.add(draehteLed);
  buendle(bs, "draht-led", [draehteLed], ledTeil, merker);

  // =================================================================================================
  // Versuch 0: Hallwachs
  const hw = new Group();
  scene.add(hw);
  const xE = 0.04, yE = P + 0.105;
  const es = sammler(bs, "esk-fest", merker);
  // Gussfuß mit Säule
  es.teil(w.guss, drehkoerper([[0, 0], [0.056, 0], [0.058, 0.003], [0.056, 0.008], [0.042, 0.012], [0.018, 0.016], [0.013, 0.02], [0.011, 0.03], [0, 0.03]], bs.seg(40, 24)), [xE, P, 0]);
  es.teil(stahl, walze(0.0075, 0.012, 20), [xE, P + 0.033, 0]);
  es.teil(w.schwarz, walze(0.0105, 0.007, 20), [xE, yE - 0.0745, 0]);
  // Gehäuse: lackierte Trommel, vorn und hinten ein verchromter Ring mit Schrauben, Erdbuchse an der Seite
  es.teil(stahl, new TorusGeometry(0.068, 0.0055, 12, bs.seg(64, 40)), [xE, yE, 0.0125]);
  es.teil(stahl, new TorusGeometry(0.068, 0.0055, 12, bs.seg(64, 40)), [xE, yE, -0.0125]);
  for (const a of [0.79, 2.36, 3.93, 5.5]) es.teil(w.schwarz, walze(0.0024, 0.002, 10), [xE + Math.cos(a) * 0.068, yE + Math.sin(a) * 0.068, 0.018], [Q, 0, 0]);
  es.teil(w.messing, walze(0.006, 0.008, 16), [xE + 0.073, yE - 0.012, 0], [0, 0, Q]);
  es.teil(w.schwarz, raendel(0.0065, 0.006, 16).rotateZ(-Q), [xE + 0.077, yE - 0.012, 0]);
  // Isolator oben (Bernstein) mit Flansch, Stab, Klemmschraube unter der Platte
  es.teil(w.schwarz, walze(0.013, 0.006, 24), [xE, yE + 0.0685, 0]);
  es.teil(w.std("bernstein", 0xb7791f, 0.1, 0.3), drehkoerper([[0, 0], [0.0095, 0], [0.0095, 0.004], [0.0078, 0.006], [0.0095, 0.008], [0.0095, 0.012], [0.0078, 0.014], [0.0095, 0.016], [0.0095, 0.019], [0, 0.019]], 24), [xE, yE + 0.0715, 0]);
  es.teil(stahl, walze(0.0035, 0.038, 12), [xE, yE + 0.09, 0]);
  es.teil(w.messing, walze(0.0068, 0.009, 18), [xE, yE + 0.105, 0]);
  es.teil(stahl, walze(0.0018, 0.008, 8), [xE, yE + 0.105, 0.009], [Q, 0, 0]);
  es.teil(w.schwarz, raendel(0.0046, 0.005, 14).rotateX(Q), [xE, yE + 0.105, 0.012]);
  // Stab im Innern, an dem der Zeiger gelagert ist
  es.teil(stahl, kasten(0.005, 0.085, 0.003, 0.0008), [xE, yE + 0.008, -0.004]);
  es.fertig(hw);
  mesh(hw, bs.geometrie("fo-esk-wand", () => new CylinderGeometry(0.068, 0.068, 0.025, 56, 1, true).rotateX(Math.PI / 2)), bs.material("fo-esk-wand", () => new MeshStandardMaterial({ color: 0x59616e, metalness: 0.55, roughness: 0.42, side: DoubleSide })), xE, yE, 0);
  const skalaE = tafel(hw, "esk", 0.128, 0.128, 512, 512, xE, yE, -0.01);
  skalaE.mesh.geometry = bs.geometrie("fo-esk-blatt", () => new CircleGeometry(0.064, 48));
  mesh(hw, bs.geometrie("fo-esk-glas", () => new CircleGeometry(0.066, 48)), glas, xE, yE, 0.014).renderOrder = 4;
  const zeiger = new Group();
  zeiger.position.set(xE, yE + 0.012, 0.001);
  hw.add(zeiger);
  const zs = sammler(bs, "esk-zeiger", merker);
  const nadel = w.std("zeiger", 0x11151c, 0.4, 0.4);
  zs.teil(nadel, new CylinderGeometry(0.0021, 0.0009, 0.058, 8), [0, -0.026, 0]);
  zs.teil(nadel, walze(0.0028, 0.011, 8), [0, 0.0075, 0]);
  zs.fertig(zeiger);
  zylinder(hw, 0.005, 0.008, stahl, xE, yE + 0.012, 0.002, "z", 14);
  const yPlatte = yE + 0.112;
  mesh(hw, bs.geometrie("fo-zinkplatte", () => drehkoerper([[0, -0.0025], [0.0535, -0.0025], [0.055, -0.001], [0.055, 0.001], [0.0535, 0.0025], [0, 0.0025]], bs.seg(56, 32))), zink, xE, yPlatte, 0);
  schatten(dekoIn(hw), 0.14, 0.1, xE, 0);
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
  stange.position.set(xL + 0.02, P, -0.045);
  hw.add(stange);
  // Muffe an der Stange, Querstab bis zur Lampe
  const mu = muffe(bs);
  mu.position.set(xL + 0.02, yL, -0.045);
  mu.rotation.y = Math.PI;
  hw.add(mu);
  hw.add(stab(bs, new Vector3(xL + 0.02, yL, -0.045), new Vector3(xL + 0.02, yL, -0.012), 0.0045, stahl));
  schatten(dekoIn(hw), 0.14, 0.14, xL + 0.02, -0.045);
  const kopf = new Group();
  kopf.position.set(xL, yL, 0);
  kopf.rotation.z = Math.atan2(yL - yPlatte, xL - xE);
  hw.add(kopf);
  const hgKopf = new Group(), gluehKopf = new Group();
  kopf.add(hgKopf, gluehKopf);
  // Quecksilberlampe: Gehäuse mit Kühlrippen, Blendrohr vorn
  const hs = sammler(bs, "hgkopf", merker);
  hs.teil(w.lack, kasten(0.072, 0.052, 0.058, 0.008), [0.014, 0, 0]);
  for (let i = 0; i < 6; i++) hs.teil(w.schwarz, kasten(0.0045, 0.058, 0.052, 0.0018), [-0.006 + i * 0.0095, 0, 0]);
  hs.teil(w.schwarz, ring(0.0185, 0.0235, 0.009, 32), [-0.026, 0, 0], [0, 0, Q]);
  hs.teil(w.alu, ring(0.018, 0.0205, 0.002, 32), [-0.031, 0, 0], [0, 0, Q]);
  hs.fertig(hgKopf);
  const hwKern = zylinder(hgKopf, 0.018, 0.003, bs.material("fo-hw-kern", () => new MeshBasicMaterial({ color: 0x4b4568 })), -0.0282, 0, 0, "x", 20);
  // Glühlampe: Fassung mit Gewindering und birnenförmigem Kolben
  const gs = sammler(bs, "gluehkopf", merker);
  gs.teil(w.schwarz, walze(0.02, 0.028, 28), [0.024, 0, 0], [0, 0, Q]);
  gs.teil(w.schwarz, ring(0.012, 0.022, 0.006, 28), [0.008, 0, 0], [0, 0, Q]);
  gs.teil(w.messing, walze(0.0135, 0.012, 24), [0.0035, 0, 0], [0, 0, Q]);
  for (let i = 0; i < 3; i++) gs.teil(w.messing, ring(0.012, 0.0148, 0.0018, 24), [-0.001 + i * 0.0038, 0, 0], [0, 0, Q]);
  gs.fertig(gluehKopf);
  const birneMat = new MeshBasicMaterial({ color: 0x6b6450 });
  mesh(gluehKopf, bs.geometrie("fo-birne", () => drehkoerper([[0, -0.037], [0.012, -0.0345], [0.021, -0.027], [0.025, -0.0145], [0.0225, -0.003], [0.015, 0.006], [0.0118, 0.012], [0.0118, 0.016]], bs.seg(32, 20), { hart: false }).rotateZ(-Math.PI / 2)), birneMat, -0.001, 0, 0);
  netzleitung(bs, dekoIn(hw), w, [[xL + 0.04, yL + 0.008, -0.012], [xL + 0.075, yL + 0.01, -0.04], [xL + 0.075, yL - 0.09, -0.08], [xL + 0.07, P + 0.02, -0.11], [xL + 0.09, P + 0.004, -0.13], [xL + 0.17, P + 0.003, -0.14], [0.54, P + 0.003, -0.14], [0.58, P - 0.07, -0.14]]);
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
  const fenster = bs.material("fo-fenster", () => new MeshStandardMaterial({ color: 0x9fd4ff, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false }));
  mesh(scheibe, bs.geometrie("fo-scheibe", () => kasten(0.005, 0.115, 0.09, 0.001)), fenster);
  const sc = sammler(bs, "scheibe", merker);
  const kante = w.std("glaskante", 0x6fae9f, 0.3, 0.2);
  sc.teil(kante, kasten(0.0054, 0.0018, 0.09, 0.0006), [0, 0.0575, 0]);
  for (const zz of [-0.045, 0.045]) sc.teil(kante, kasten(0.0054, 0.115, 0.0018, 0.0006), [0, 0, zz]);
  sc.teil(w.alu, kasten(0.013, 0.012, 0.098, 0.002), [0, -0.0595, 0]);
  sc.teil(w.schwarz, raendel(0.0042, 0.004, 14).rotateZ(-Q), [0.0065, -0.0595, 0]);
  sc.fertig(scheibe);
  const glasSchild = schild(hw, "Glasscheibe", 0, 0, 0.05, 0.012);
  const glasStab = zylinder(hw, 0.005, 1, stahl, 0, 0, 0);
  const glasFuss = mesh(hw, bs.geometrie("fo-glasfuss", () => drehkoerper([[0, 0], [0.03, 0], [0.031, 0.004], [0.027, 0.008], [0.01, 0.012], [0.009, 0.02], [0, 0.02]], bs.seg(32, 20))), w.guss);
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
    for (const d of deko) d.visible = !schema;
    lab.setSchema(schema);
    w.setSchema(schema);
    // Beim LED-Versuch ist es heller als bei den Versuchen mit Lichtstrahl
    if (!schema && z.versuch === 2) {
      lab.sonne.intensity *= 1.45;
      himmel.intensity *= 1.5;
      scene.environmentIntensity *= 1.25;
      scene.backgroundIntensity *= 2.2;
    }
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
      glasStab.visible = glasFuss.visible = z.glas;
      glasFuss.position.set(gx + 0.02, P, 0);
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
      if (z.versuch !== vorher) B.setzePosen(POSEN_JE_VERSUCH[z.versuch]!, ansicht);
      zeichnen();
      bewegen();
    },
    setModus(m) { if (m === modus) return; modus = m; zeichnen(); },
    setAnsicht(id) { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
