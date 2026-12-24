// 3D-Messgeräte für mehrere Versuche, gebaut mit dem Bausatz. Alle stehen mit der Unterseite im Ursprung, Vorderseite zur Kamera (+z), Maße in Metern.
// Werte rechnet kern/geraete.ts; die Geräte zeigen sie nur. Anzeigen sind Leinwand-Texturen und werden nur neu gezeichnet, wenn sich der Text ändert.
import {
  BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, Vector3, type CanvasTexture,
} from "three";
import { buchse, fasenQuader, type Bausatz } from "./bausatz";
import { anzeigeRahmen, drehknopf, gehaeuse } from "./laborteile";
import { SCHRIFT } from "./beschriftung";
import { isolierfarbe, materialSatz } from "./material";

/** Fläche mit gemaltem Bild (Zifferblatt, Skala, Anzeige); `schluessel` teilt gleiche Bilder */
function bildFlaeche(bs: Bausatz, schluessel: string, breite: number, hoehe: number, px: number, py: number, malen: (g: CanvasRenderingContext2D) => void): { mesh: Mesh; tex: CanvasTexture; g: CanvasRenderingContext2D } {
  const c = document.createElement("canvas");
  c.width = px; c.height = py;
  const g = c.getContext("2d")!;
  const tex = bs.textur(schluessel, () => { malen(g); return materialSatz(bs).canvasTextur(c, { farbe: true }); });
  const mat = bs.material(schluessel, () => new MeshBasicMaterial({ map: tex, transparent: true, side: DoubleSide }));
  const mesh = new Mesh(bs.geometrie(`flaeche:${breite}:${hoehe}`, () => new PlaneGeometry(breite, hoehe)), mat);
  return { mesh, tex, g: (tex.image as HTMLCanvasElement).getContext("2d")! };
}

const block = (bs: Bausatz, b: number, h: number, t: number, fase = 0.002) => bs.geometrie(`block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, fase));
const walze = (bs: Bausatz, r: number, laenge: number, seg = 16) => bs.geometrie(`walze:${r}:${laenge}`, () => new CylinderGeometry(r, r, laenge, bs.seg(seg), 1));

export interface Ziffernfeld {
  mesh: Mesh;
  /** neuer Messwert als Text (kern/geraete `anzeigeText`), Einheit klein daneben */
  zeige(wert: string, einheit?: string): void;
}
/** leuchtende Digitalanzeige; `name` muss je Anzeige einer Szene verschieden sein */
export function ziffernfeld(bs: Bausatz, name: string, breite: number, hoehe: number): Ziffernfeld {
  const px = 384, py = Math.round((px * hoehe) / breite);
  const { mesh, tex, g } = bildFlaeche(bs, `ziffern:${name}`, breite, hoehe, px, py, () => {});
  let alt = "";
  const zeige = (wert: string, einheit = "") => {
    if (alt === `${wert} ${einheit}`) return;
    alt = `${wert} ${einheit}`;
    g.fillStyle = "#0c1a14"; g.fillRect(0, 0, px, py);
    g.fillStyle = "#7dffb0"; g.textBaseline = "middle"; g.textAlign = "right";
    const rand = einheit ? px * 0.22 : px * 0.05;
    let fs = py * 0.72;
    g.font = `600 ${fs}px ui-monospace, Menlo, monospace`;
    const platz = px - rand - px * 0.04, w = g.measureText(wert).width;
    if (w > platz) { fs *= platz / w; g.font = `600 ${fs}px ui-monospace, Menlo, monospace`; }
    g.fillText(wert, px - rand, py * 0.54);
    g.textAlign = "left"; g.font = `600 ${py * 0.36}px ${SCHRIFT}`;
    g.fillText(einheit, px - rand + px * 0.02, py * 0.62);
    tex.needsUpdate = true;
  };
  zeige("0");
  return { mesh, zeige };
}

/** Gehäuse mit Digitalanzeige: Zählgerät, Zähler des Zählrohrs, Teslameter, elektronische Stoppuhr */
export function digitalGeraet(bs: Bausatz, name: string, breite = 0.14, opt: { buchsen?: boolean } = {}): { gruppe: Group; anzeige: Ziffernfeld; /** Mündungen der Buchsen im System des Geräts (Stecker und Kabel dorthin, Richtung +z) */ buchsen: { rot: Vector3; schwarz: Vector3 } } {
  const gruppe = new Group();
  const h = breite * 0.55, t = breite * 0.5;
  const { gruppe: kasten, vorn } = gehaeuse(bs, { breite, hoehe: h, tiefe: t });
  const anzeige = ziffernfeld(bs, name, breite * 0.8, h * 0.4);
  anzeige.mesh.position.set(0, h * 0.67, vorn + 0.0008);
  const rahmen = anzeigeRahmen(bs, breite * 0.8, h * 0.4, breite * 0.018);
  rahmen.position.set(0, h * 0.67, vorn - 0.0002);
  gruppe.add(kasten, rahmen, anzeige.mesh);
  const mass = breite / 0.14;
  if (opt.buchsen !== false) for (const [i, farbe] of ["rot", "schwarz"].entries()) {
    const b = buchse(bs, farbe as "rot" | "schwarz");
    b.scale.setScalar(mass * 0.95);
    b.position.set((i ? 0.2 : -0.2) * breite, h * 0.22, vorn);
    gruppe.add(b);
  }
  const knopf = drehknopf(bs, breite * 0.045);
  knopf.position.set(0.36 * breite, h * 0.23, vorn);
  knopf.rotation.z = -0.7;
  const led = new Mesh(bs.geometrie(`geraet:led:${breite}`, () => new SphereGeometry(breite * 0.014, 12, 8)), bs.material("geraet:led", () => new MeshBasicMaterial({ color: 0x5dff9a })));
  led.position.set(-0.38 * breite, h * 0.23, vorn);
  gruppe.add(knopf, led);
  const muendung = (x: number) => new Vector3(x * breite, h * 0.22, vorn + 0.0063 * mass);
  return { gruppe, anzeige, buchsen: { rot: muendung(-0.2), schwarz: muendung(0.2) } };
}

/** Gabel-Lichtschranke auf Stiel: Die Bahn läuft in x durch die Gabel, der Strahl liegt in z bei `strahlHoehe` */
export function lichtschrankeGeraet(bs: Bausatz, strahlHoehe = 0.08): { gruppe: Group; setUnterbrochen(b: boolean): void } {
  const ms = materialSatz(bs);
  const gruppe = new Group();
  const arm = 0.028, weite = 0.07;
  for (const z of [-1, 1]) {
    const kopf = new Mesh(block(bs, 0.018, arm, 0.016), ms.kunststoffSchwarz);
    kopf.position.set(0, strahlHoehe, z * (weite / 2));
    const steg = new Mesh(block(bs, 0.014, strahlHoehe, 0.014), ms.kunststoffGrau);
    steg.position.set(0, strahlHoehe / 2, z * (weite / 2));
    gruppe.add(kopf, steg);
  }
  const fuss = new Mesh(block(bs, 0.03, 0.01, weite + 0.02), ms.kunststoffGrau);
  fuss.position.y = 0.005;
  const strahlMat = bs.material("schranke:strahl", () => new MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.55 }));
  const strahl = new Mesh(walze(bs, 0.0008, weite - 0.016, 6), strahlMat);
  strahl.rotation.x = Math.PI / 2;
  strahl.position.y = strahlHoehe;
  const lampe = (farbe: number) => bs.material(`schranke:lampe:${farbe}`, () => new MeshBasicMaterial({ color: farbe }));
  const led = new Mesh(bs.geometrie("schranke:led", () => new SphereGeometry(0.0035, 10, 8)), lampe(0x223322));
  led.position.set(0, strahlHoehe + arm / 2 + 0.002, weite / 2);
  gruppe.add(fuss, strahl, led);
  return { gruppe, setUnterbrochen(b) { strahl.visible = !b; led.material = lampe(b ? 0xff5040 : 0x223322); } };
}

/** Federkraftmesser, senkrecht: Der Ursprung ist die obere Öse, das Gerät hängt nach unten. `setAnteil(0…1)` zieht die Hülse mit Haken heraus */
export function kraftmesserGeraet(bs: Bausatz, max: number): { gruppe: Group; setAnteil(a: number): void; hakenY(): number } {
  const ms = materialSatz(bs);
  const gruppe = new Group();
  const L = 0.2, weg = 0.1;
  const oese = new Mesh(bs.geometrie("oese", () => new TorusGeometry(0.008, 0.0015, 8, 20)), ms.alu);
  oese.position.y = -0.008;
  const huelse = new Mesh(walze(bs, 0.013, L), ms.kunststoffGrau);
  huelse.position.y = -0.016 - L / 2;
  const skala = bildFlaeche(bs, `kraftskala:${max}`, 0.022, weg, 128, 580, (g) => {
    g.fillStyle = "#f4f1e6"; g.fillRect(0, 0, 128, 580);
    g.strokeStyle = g.fillStyle = "#111"; g.font = `700 34px ${SCHRIFT}`; g.textBaseline = "middle";
    for (let i = 0; i <= 50; i++) {
      const y = 20 + i * 10.8, lang = i % 10 === 0 ? 56 : i % 5 === 0 ? 42 : 26;
      g.lineWidth = i % 5 === 0 ? 4 : 2;
      g.beginPath(); g.moveTo(0, y); g.lineTo(lang, y); g.stroke();
      if (i % 10 === 0) g.fillText(String(Number(((max * i) / 50).toPrecision(3))).replace(".", ","), 64, y);
    }
  });
  skala.mesh.position.set(0, -0.05 - weg / 2, 0.0135);
  const innen = new Group();
  const stange = new Mesh(walze(bs, 0.005, L), ms.alu);
  stange.position.y = -0.016 - L / 2 - 0.02;
  const marke = new Mesh(walze(bs, 0.0145, 0.003), ms.isolierung(isolierfarbe("rot")));
  marke.position.y = -0.05;
  const haken = new Mesh(bs.geometrie("haken", () => new TorusGeometry(0.01, 0.002, 8, 20, Math.PI * 1.5)), ms.alu);
  haken.position.y = -0.016 - L - 0.03;
  innen.add(stange, marke, haken);
  gruppe.add(oese, huelse, skala.mesh, innen);
  let a = 0;
  return { gruppe, setAnteil(x) { a = Math.max(0, Math.min(1, x)); innen.position.y = -a * weg; }, hakenY: () => -0.016 - L - 0.04 - a * weg };
}

/** Laborwaage mit Teller und Anzeige. Die Last gehört auf `teller` (Höhe der Oberseite) */
export function waagenGeraet(bs: Bausatz, name = "waage"): { gruppe: Group; anzeige: Ziffernfeld; teller: number } {
  const ms = materialSatz(bs);
  const gruppe = new Group();
  const koerper = new Mesh(block(bs, 0.15, 0.036, 0.17, 0.004), ms.kunststoffGrau);
  koerper.position.y = 0.018;
  const teller = new Mesh(walze(bs, 0.06, 0.006, 32), ms.alu);
  teller.position.set(0, 0.043, -0.016);
  const anzeige = ziffernfeld(bs, name, 0.09, 0.024);
  anzeige.mesh.position.set(0, 0.019, 0.0858);
  gruppe.add(koerper, teller, anzeige.mesh);
  return { gruppe, anzeige, teller: 0.046 };
}

/** Maßband oder Lineal, liegt flach entlang +x ab dem Ursprung, Teilung 1 cm, Zahlen alle 10 cm. abCm: Wert am Ursprung (Ausschnitt eines längeren Bands) */
export function massband(bs: Bausatz, laenge: number, abCm = 0): Group {
  const cm = Math.max(1, Math.round(laenge * 100)), px = Math.min(4096, Math.max(512, cm * 16));
  const band = bildFlaeche(bs, `massband:${cm}:${abCm}`, laenge, 0.024, px, 96, (g) => {
    g.fillStyle = "#f2d34a"; g.fillRect(0, 0, px, 96);
    g.strokeStyle = g.fillStyle = "#141414"; g.font = `700 34px ${SCHRIFT}`; g.textBaseline = "bottom";
    const schritt = cm > 300 ? 5 : 1;
    for (let i = 0; i <= cm; i += schritt) {
      const x = (i / cm) * (px - 4) + 2;
      const n = i + abCm;
      g.lineWidth = n % 10 === 0 ? 4 : 2;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, n % 10 === 0 ? 48 : n % 5 === 0 ? 36 : 22); g.stroke();
      if (n % 10 === 0) { g.textAlign = i === 0 ? "left" : i === cm ? "right" : "center"; g.fillText(String(n), x, 92); }
    }
  });
  band.mesh.rotation.x = -Math.PI / 2;
  band.mesh.position.set(laenge / 2, 0.0008, 0);
  const gr = new Group();
  gr.add(band.mesh);
  return gr;
}

/** Teilkreis mit Gradskala, liegt flach (0° zeigt nach +x, gegen den Uhrzeigersinn). `setWinkel(grad)` dreht den Zeiger */
export function teilkreis(bs: Bausatz, radius: number): { gruppe: Group; setWinkel(grad: number): void } {
  const ms = materialSatz(bs);
  const n = 1024, m = n / 2;
  const scheibe = bildFlaeche(bs, "teilkreis", radius * 2, radius * 2, n, n, (g) => {
    g.fillStyle = "#e9e6dc"; g.beginPath(); g.arc(m, m, m - 2, 0, 2 * Math.PI); g.fill();
    g.strokeStyle = g.fillStyle = "#161616"; g.font = `700 30px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 0; i < 360; i++) {
      const a = (-i * Math.PI) / 180, l = i % 10 === 0 ? 44 : i % 5 === 0 ? 32 : 18;
      g.lineWidth = i % 5 === 0 ? 3 : 1.5;
      g.beginPath(); g.moveTo(m + (m - 4) * Math.cos(a), m + (m - 4) * Math.sin(a)); g.lineTo(m + (m - 4 - l) * Math.cos(a), m + (m - 4 - l) * Math.sin(a)); g.stroke();
      if (i % 30 === 0) g.fillText(`${i}°`, m + (m - 76) * Math.cos(a), m + (m - 76) * Math.sin(a));
    }
  });
  scheibe.mesh.rotation.x = -Math.PI / 2;
  scheibe.mesh.position.y = 0.004;
  const zeiger = new Group();
  const nadel = new Mesh(bs.geometrie(`nadel:${radius}`, () => new BoxGeometry(radius * 0.95, 0.002, 0.003).translate(radius * 0.475, 0, 0)), ms.isolierung(isolierfarbe("rot")));
  nadel.position.y = 0.007;
  zeiger.add(nadel, new Mesh(walze(bs, 0.006, 0.012), ms.messing));
  const gruppe = new Group();
  gruppe.add(scheibe.mesh, zeiger);
  return { gruppe, setWinkel(grad) { zeiger.rotation.y = (grad * Math.PI) / 180; } };
}

/** Sonde auf Stiel: Hall-Sonde (flach), Zählrohr (dickes Rohr) oder Mikrofon (Korb). Die empfindliche Stelle liegt in (0, hoehe, 0), sie zeigt nach −x */
export function sonde(bs: Bausatz, art: "hall" | "zaehlrohr" | "mikrofon", hoehe = 0.1): Group {
  const ms = materialSatz(bs);
  const gr = new Group();
  const liegend = (m: Mesh, x: number) => { m.rotation.z = Math.PI / 2; m.position.set(x, hoehe, 0); gr.add(m); };
  if (art === "hall") {
    liegend(new Mesh(walze(bs, 0.0035, 0.09, 10), ms.alu), 0.052);
    const plaettchen = new Mesh(block(bs, 0.014, 0.009, 0.0025, 0.0006), ms.messing);
    plaettchen.position.set(0, hoehe, 0);
    gr.add(plaettchen);
    liegend(new Mesh(walze(bs, 0.009, 0.04), ms.kunststoffSchwarz), 0.11);
  } else if (art === "zaehlrohr") {
    liegend(new Mesh(walze(bs, 0.018, 0.09, 24), ms.alu), 0.045);
    liegend(new Mesh(walze(bs, 0.0185, 0.006, 24), ms.messing), 0.003);
    liegend(new Mesh(walze(bs, 0.02, 0.03, 24), ms.kunststoffSchwarz), 0.103);
  } else {
    const korb = new Mesh(bs.geometrie("mikrofon-korb", () => new SphereGeometry(0.014, bs.seg(20), bs.seg(14))), ms.alu);
    korb.position.set(0, hoehe, 0);
    gr.add(korb);
    liegend(new Mesh(walze(bs, 0.009, 0.09), ms.kunststoffSchwarz), 0.056);
  }
  const stiel = new Mesh(walze(bs, 0.004, hoehe, 10), ms.alu);
  stiel.position.set(0.075, hoehe / 2, 0);
  const fuss = new Mesh(walze(bs, 0.028, 0.008, 24), ms.kunststoffSchwarz);
  fuss.position.set(0.075, 0.004, 0);
  gr.add(stiel, fuss);
  return gr;
}
