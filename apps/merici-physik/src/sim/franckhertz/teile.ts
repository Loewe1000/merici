// Gerätebau für die Franck-Hertz-Szene: Anschlusssockel, Betriebsgerät mit zwei Zeigerinstrumenten (Spiegelskala, Glas), Stabthermometer, Zutaten für Ofen und Röhre.
// Nur Darstellung. Maße in m, alles über den Bausatz geteilt und dort wieder freigegeben.
import { BufferGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, BoxGeometry } from "three";
import { rundQuader, verbinde, type Bausatz } from "../ui/bausatz";
import { anzeigeRahmen, drehknopf, gehaeuse, schrauben } from "../ui/laborteile";
import { materialSatz } from "../ui/material";

/** Anschlusssockel unter Röhre oder Ofen: lackiertes Blech auf Gummifüßen, vorn eine eingesetzte Frontplatte mit Schrauben. Oberkante bei `oben`, Tisch bei `tisch` */
export function sockel(bs: Bausatz, halbX: number, halbZ: number, oben: number, tisch: number, id: string): Group {
  const ms = materialSatz(bs), gr = new Group();
  const fuss = 0.006, unten = tisch + fuss, h = oben - unten, my = (oben + unten) / 2;
  gr.add(new Mesh(bs.geometrie(`fh-sockel:${id}`, () => rundQuader(2 * halbX, h, 2 * halbZ, 0.0022, 2).translate(0, my, 0)), ms.blech(0x3d4856)));
  gr.add(new Mesh(bs.geometrie(`fh-sockel-front:${id}`, () => rundQuader(2 * halbX - 0.008, h - 0.006, 0.0012, 0.0005, 1).translate(0, my, halbZ + 0.0002)), ms.blech(0x68717d)));
  gr.add(schrauben(bs, `fh-sockel:${id}`, [-1, 1].flatMap((x) => [-1, 1].map((y) => [x * (halbX - 0.008), my + y * (h / 2 - 0.007), halbZ + 0.0008] as const)), 0.0017));
  gr.add(new Mesh(bs.geometrie(`fh-sockel-fuss:${id}`, () => verbinde([-1, 1].flatMap((x) => [-1, 1].map((z) =>
    new CylinderGeometry(0.0062, 0.0072, fuss * 1.15, 14).translate(x * (halbX - 0.012), tisch + fuss * 0.575, z * (halbZ - 0.011)))))), ms.gummi));
  return gr;
}

export const BETRIEB = { breite: 0.092, hoehe: 0.15, tiefe: 0.06 };

/** Zifferblatt mit Teilung, Spiegelbogen und Einheit (ohne Zahlen: die Werte liest man im Bedienfeld ab) */
function zifferblatt(bs: Bausatz, id: "u" | "i") {
  return bs.textur("fh-blatt-" + id, () => {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 352;
    const g = c.getContext("2d")!;
    g.scale(2, 2);
    g.fillStyle = "#f1eee3"; g.fillRect(0, 0, 256, 176);
    const bogen = (r: number, b: number, farbe: string) => { g.strokeStyle = farbe; g.lineWidth = b; g.beginPath(); g.arc(128, 136, r, (-141 * Math.PI) / 180, (-39 * Math.PI) / 180); g.stroke(); };
    // Spiegelbogen unter der Teilung: dunkles Band mit zwei Glanzstreifen
    bogen(89, 11, "#8e9ba8"); bogen(91.5, 3, "#c3ced8"); bogen(86.5, 1.5, "#e4ebf0"); bogen(95, 0.8, "#4a5058");
    bogen(98, 1.4, "#222");
    g.strokeStyle = "#222";
    for (let i = 0; i <= 50; i++) {
      const a = ((-50 + 2 * i) * Math.PI) / 180, r = 118, l = i % 10 === 0 ? 20 : i % 5 === 0 ? 15 : 9;
      g.lineWidth = i % 10 === 0 ? 2.4 : 1.1;
      g.beginPath(); g.moveTo(128 + r * Math.sin(a), 136 - r * Math.cos(a)); g.lineTo(128 + (r - l) * Math.sin(a), 136 - (r - l) * Math.cos(a)); g.stroke();
    }
    g.fillStyle = "#1c1c1c"; g.textBaseline = "alphabetic";
    const teile: [string, string, number][] = id === "u"
      ? [["U", "italic bold 40px sans-serif", 0], ["1", "bold 24px sans-serif", 5], [" in V", "bold 40px sans-serif", 0]]
      : [["I", "italic bold 40px sans-serif", 0], [" in nA", "bold 40px sans-serif", 0]];
    let w = 0;
    for (const [t, f] of teile) { g.font = f; w += g.measureText(t).width; }
    let x = 128 - w / 2;
    for (const [t, f, tief] of teile) { g.font = f; g.fillText(t, x, 169 + tief); x += g.measureText(t).width; }
    return materialSatz(bs).canvasTextur(c, { farbe: true });
  });
}

/** Schräger Lichtreflex für Glasscheiben (Instrumentengläser, Ofenfenster) */
export function glanz(bs: Bausatz, staerke: number): MeshBasicMaterial {
  const tex = bs.textur("fh-glanz", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const v = g.createLinearGradient(0, 0, 128, 90);
    for (const [p, a] of [[0, 0.1], [0.22, 0.12], [0.3, 0.75], [0.38, 0.1], [0.45, 0.45], [0.5, 0.05], [1, 0.12]] as const) v.addColorStop(p, `rgba(255,255,255,${a})`);
    g.fillStyle = v; g.fillRect(0, 0, 128, 128);
    return materialSatz(bs).canvasTextur(c, { farbe: true });
  });
  return bs.material(`fh-glanz:${staerke}`, () => new MeshBasicMaterial({ map: tex, transparent: true, opacity: staerke, depthWrite: false }));
}

export interface Betriebsgeraet {
  /** Ursprung in der Mitte der Unterseite, Vorderseite +z */
  gruppe: Group;
  /** z der Frontplatte */
  vorn: number;
  zeigeU(anteil: number): void;
  zeigeI(anteil: number): void;
}

/** Rückwand des Betriebsgeräts: eingesetzte Platte mit vier Schrauben, Lüftungsschlitzen und Netzbuchse. Gebaut nach +z, dann nach hinten gedreht */
function rueckseite(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  const z = BETRIEB.tiefe / 2;
  gr.add(new Mesh(bs.geometrie("fh-rueck-platte", () => rundQuader(0.08, 0.13, 0.0012, 0.0005, 1).translate(0, 0.078, z + 0.0002)), ms.blech(0x596474)));
  gr.add(schrauben(bs, "fh-rueck", [-1, 1].flatMap((x) => [-1, 1].map((y) => [x * 0.034, 0.078 + y * 0.059, z + 0.0008] as const)), 0.0019));
  gr.add(new Mesh(bs.geometrie("fh-rueck-dunkel", () => verbinde([
    ...Array.from({ length: 6 }, (_, i) => rundQuader(0.05, 0.0022, 0.0006, 0.0003, 1).translate(0, 0.094 + i * 0.0065, z + 0.001)),
    rundQuader(0.026, 0.019, 0.003, 0.0012, 1).translate(-0.018, 0.033, z + 0.0016),
  ])), ms.kunststoffSchwarz));
  gr.add(new Mesh(bs.geometrie("fh-rueck-stifte", () => verbinde([[-0.0055, -0.002], [0.0055, -0.002], [0, 0.003]].map(([x, y]) =>
    new BoxGeometry(0.0016, 0.0042, 0.001).translate(-0.018 + x!, 0.033 + y!, z + 0.0033)))), ms.messing));
  gr.rotation.y = Math.PI;
  return gr;
}

/** Betriebsgerät: zwei Drehspulinstrumente übereinander (Rahmen, Spiegelskala, Zeiger, Glas), unten Drehknopf, oben Kontrolllampe */
export function betriebsgeraet(bs: Bausatz): Betriebsgeraet {
  const { gruppe: kasten, vorn } = gehaeuse(bs, { ...BETRIEB, farbe: 0x333d4b, front: 0x8d949d });
  const gruppe = new Group();
  gruppe.add(kasten);
  const instrument = (id: "u" | "i", y: number) => {
    const blatt = new Mesh(bs.geometrie("fh-blatt", () => new PlaneGeometry(0.072, 0.0495)),
      bs.material("fh-blatt-" + id, () => new MeshBasicMaterial({ map: zifferblatt(bs, id), color: 0xe4e4e4 })));
    blatt.position.set(0, y, vorn + 0.0005);
    const rahmen = anzeigeRahmen(bs, 0.072, 0.0495, 0.0042);
    rahmen.position.set(0, y, vorn - 0.0003);
    const zeiger = new Group();
    zeiger.position.set(0, y - 0.0135, vorn + 0.0016);
    zeiger.add(new Mesh(bs.geometrie("fh-nadel", () => verbinde([
      new BoxGeometry(0.0009, 0.03, 0.0004).translate(0, 0.015, 0),
      new CylinderGeometry(0.0016, 0.0016, 0.0008, 14).rotateX(Math.PI / 2),
    ])), bs.material("fh-nadel", () => new MeshBasicMaterial({ color: 0xc0261c }))));
    const scheibe = new Mesh(bs.geometrie("fh-blattglas", () => new PlaneGeometry(0.072, 0.0495)), glanz(bs, 0.13));
    scheibe.position.set(0, y, vorn + 0.0033);
    scheibe.renderOrder = 6;
    gruppe.add(blatt, rahmen, zeiger, scheibe);
    return (anteil: number) => { zeiger.rotation.z = (50 - 100 * Math.min(1, Math.max(0, anteil))) * (Math.PI / 180); };
  };
  const zeigeU = instrument("u", 0.112);
  const zeigeI = instrument("i", 0.053);
  const knopf = drehknopf(bs, 0.0058);
  knopf.position.set(0.028, 0.0145, vorn);
  knopf.rotation.z = -0.6;
  const lampe = new Mesh(bs.geometrie("fh-lampe", () => new SphereGeometry(0.0018, 10, 8)), bs.material("fh-lampe", () => new MeshBasicMaterial({ color: 0x5dff9a })));
  lampe.position.set(0.028, 0.1439, vorn);
  gruppe.add(knopf, lampe, rueckseite(bs));
  return { gruppe, vorn, zeigeU, zeigeI };
}

/** Stabthermometer im Deckel des Ofens: Gummistopfen, Glasrohr, weißer Skalenstreifen ohne Zahlen, rote Säule. Ursprung auf dem Deckel */
export function thermometer(bs: Bausatz): { gruppe: Group; setAnteil(a: number): void } {
  const ms = materialSatz(bs), gruppe = new Group();
  const L = 0.038, Y0 = 0.007;
  gruppe.add(new Mesh(bs.geometrie("fh-stopfen", () => verbinde([
    new CylinderGeometry(0.0056, 0.0062, 0.005, 16).translate(0, 0.0025, 0),
    new CylinderGeometry(0.0038, 0.0048, 0.004, 16).translate(0, 0.0068, 0),
  ])), ms.gummi));
  const skala = bs.textur("fh-thermo-skala", () => {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = "#eef0ec"; g.fillRect(0, 0, 64, 512);
    g.fillStyle = "#23262b";
    for (let i = 0; i <= 50; i++) g.fillRect(34, 500 - i * 9.6, i % 10 === 0 ? 28 : i % 5 === 0 ? 20 : 12, i % 10 === 0 ? 4 : 2);
    return materialSatz(bs).canvasTextur(c, { farbe: true });
  });
  const streifen = new Mesh(bs.geometrie("fh-thermo-streifen", () => new PlaneGeometry(0.0054, L - 0.008).translate(0, Y0 + L / 2, -0.0004)),
    bs.material("fh-thermo-streifen", () => new MeshBasicMaterial({ map: skala, color: 0xd8d8d8, side: DoubleSide })));
  const saeule = new Mesh(bs.geometrie("fh-thermo-saeule", () => new CylinderGeometry(0.00075, 0.00075, 1, 8).translate(0, 0.5, 0)),
    bs.material("fh-thermo-rot", () => new MeshBasicMaterial({ color: 0xd2281e })));
  saeule.position.set(-0.0007, Y0, 0.0006);
  const rohr = new Mesh(bs.geometrie("fh-thermo-rohr", () => verbinde([
    new CylinderGeometry(0.0034, 0.0034, L, 16, 1, true).translate(0, Y0 + L / 2, 0),
    new SphereGeometry(0.0034, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, Y0 + L, 0),
  ])), bs.material("fh-thermo-glas", () => new MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.22, depthWrite: false })));
  rohr.renderOrder = 6;
  gruppe.add(streifen, saeule, rohr);
  return { gruppe, setAnteil(a) { saeule.scale.y = 0.006 + Math.min(1, Math.max(0, a)) * (L - 0.012); } };
}

type Stab = { x: number; z: number; oben: number };

/** Keramikperlen auf den Haltestäben (über den Durchführungen) */
export function keramikPerlen(orte: readonly Stab[], boden: number): BufferGeometry {
  return verbinde(orte.flatMap(({ x, z }) => [
    new CylinderGeometry(0.0016, 0.0016, 0.0046, 10).translate(x, boden + 0.0055, z),
    new CylinderGeometry(0.0021, 0.0021, 0.0009, 10).translate(x, boden + 0.0082, z),
  ]));
}

/** Klemmhülsen, mit denen die Elektroden auf den Stäben sitzen */
export function klemmHuelsen(orte: readonly Stab[]): BufferGeometry {
  return verbinde(orte.map(({ x, z, oben }) => new CylinderGeometry(0.0013, 0.0013, 0.0042, 8).translate(x, oben - 0.0014, z)));
}
