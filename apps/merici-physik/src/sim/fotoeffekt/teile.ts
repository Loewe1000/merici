// Geräte des Fotoeffekts: Netzgerät, Zeigerinstrument, Vielfachmessgerät, Steckplatte, optische Bank. Nur Form und Werkstoff; Anzeigen und
// Bewegungen setzt szene.ts. Starre Teile werden je Werkstoff zusammengefasst (sammler), damit wenige Draw Calls entstehen.
import { BufferGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, type Material, PlaneGeometry, Quaternion, Vector3 } from "three";
import { drehkoerper, buchse, kabel, rundQuader, stecker, type Bausatz } from "../ui/bausatz";
import { gehaeuse, raendel } from "../ui/laborteile";
import { koernung, materialSatz, type IsolierFarbe } from "../ui/material";
import { kasten, ring, sammler, walze, type Kleinteil } from "../ui/optikteile";

export type Ort = readonly [number, number, number];
const Q = Math.PI / 2;

/** Werkstoffe der Szene. Lacke und Netzgehäuse sind im Schema deutlich heller, damit dunkle Schilder davor lesbar bleiben (`setSchema`) */
export function werkstoffe(bs: Bausatz) {
  const ms = materialSatz(bs);
  const std = (key: string, color: number, metalness: number, roughness: number) =>
    bs.material(`fo-${key}`, () => koernung(new MeshStandardMaterial({ color, metalness, roughness }), { rau: 0.1, ton: 0.03 }));
  const lack = std("lack", 0x455064, 0.25, 0.45), lackGrau = std("lack-grau", 0x78818e, 0.3, 0.45);
  // Netzgerät: eigene Werkstoffe für Blechgehäuse sowie Schlitze und Füße, weil sie im Schema mit aufhellen
  const netzBlech = bs.material("fo-netzblech", () => ms.blech(0x56616f).clone()), netzSchlitz = bs.material("fo-netzschlitz", () => ms.gummi.clone());
  const schlitzReal = netzSchlitz.color.getHex();
  return {
    ms, std, lack, lackGrau, netzBlech, netzSchlitz,
    schwarz: ms.kunststoffSchwarz, chrom: ms.chrom, alu: ms.alu, messing: ms.messing, gummi: ms.gummi, guss: ms.guss,
    front: std("front", 0xb9c0c8, 0.35, 0.45),
    weiss: std("weiss", 0xe9e7df, 0, 0.55),
    holster: std("holster", 0xe0ad18, 0.05, 0.5),
    dunkel: std("dunkel", 0x262a31, 0.1, 0.55),
    setSchema(schema: boolean) {
      lack.color.setHex(schema ? 0xc2cad4 : 0x455064);
      lackGrau.color.setHex(schema ? 0xd3d8df : 0x78818e);
      netzBlech.color.setHex(schema ? 0xc2cad4 : 0x56616f);
      netzSchlitz.color.setHex(schema ? 0x97a1ae : schlitzReal);
    },
  };
}
export type Werk = ReturnType<typeof werkstoffe>;

/** Fläche mit gemaltem Aufdruck (Skalen, Zeichen, Lochraster), leicht über dem Gehäuse */
export function aufdruck(bs: Bausatz, key: string, breite: number, hoehe: number, pxProM: number, malen: (g: CanvasRenderingContext2D, m: number) => void): Mesh {
  const tex = bs.textur(`fo-druck:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = Math.round(breite * pxProM); c.height = Math.round(hoehe * pxProM);
    malen(c.getContext("2d")!, pxProM);
    const t = materialSatz(bs).canvasTextur(c, { farbe: true });
    t.anisotropy = 8;
    return t as CanvasTexture;
  });
  const mat = bs.material(`fo-druck:${key}`, () => new MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, metalness: 0, depthWrite: false }));
  const m = new Mesh(bs.geometrie(`fo-druck:${key}`, () => new PlaneGeometry(breite, hoehe)), mat);
  m.userData.ohneSchatten = true;
  return m;
}

/** Buchsen an mehreren Stellen, Mündung nach +z */
export function buchsenAn(bs: Bausatz, wo: Group, orte: readonly (readonly [number, number, number, IsolierFarbe])[]) {
  for (const [x, y, z, f] of orte) {
    const b = buchse(bs, f);
    b.position.set(x, y, z);
    wo.add(b);
  }
}

/**
 * Ende eines Laborkabels: Mündung der Buchse und Richtung aus ihr heraus. `stapel`: zweiter Stecker sitzt auf dem ersten.
 * `stift`: Steckbrücke auf der Steckplatte, ohne Bananenstecker (das Kabel setzt an der Mündung an, die Hülse baut die Szene)
 */
export interface Ende { muendung: Ort; raus: Ort; stapel?: boolean; stift?: boolean }
/** Laborkabel mit Steckern, die in den Buchsen stecken; liegt auf dem Tisch auf */
export function laborKabel(bs: Bausatz, farbe: IsolierFarbe, von: Ende, nach: Ende, via: readonly Ort[], boden: number): Group {
  const punkt = (e: Ende, d: number) => new Vector3(...e.muendung).addScaledVector(new Vector3(...e.raus), d + (e.stapel ? 0.013 : 0));
  const ansatz = (e: Ende) => punkt(e, e.stift ? 0 : 0.015);
  const knick = (e: Ende) => { const p = punkt(e, e.stift ? 0.015 : 0.04); if (!e.stift) p.y -= 0.004; return p; };
  const g = kabel(bs, ansatz(von), ansatz(nach), farbe, { via: [knick(von), ...via.map((v) => new Vector3(...v)), knick(nach)], glatt: true, boden, radius: 0.0022, stecker: false });
  for (const e of [von, nach]) {
    if (e.stift) continue;
    const s = stecker(bs, farbe);
    s.position.copy(ansatz(e));
    s.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...e.raus).negate());
    g.add(s);
  }
  return g;
}

/** Fasst starre Kabel, Stecker und Buchsen je Werkstoff zusammen (wenige Draw Calls, auch im Schattendurchgang) */
export function buendle(bs: Bausatz, name: string, gruppen: readonly Group[], ziel: Group, merker: Kleinteil[]) {
  const s = sammler(bs, name, merker);
  for (const g of gruppen) {
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      s.teil(m.material as Material, m.geometry.clone().applyMatrix4(m.matrixWorld));
      // Kabelröhren gehören nur diesem Netz (Stecker und Buchsen teilt der Bausatz)
      if (m.geometry.type === "TubeGeometry") m.geometry.dispose();
    });
    g.removeFromParent();
  }
  s.fertig(ziel);
}

/** Netzleitung mit Zugentlastung am Gerät: läuft nach hinten vom Tisch */
export function netzleitung(bs: Bausatz, wo: Group, w: Werk, punkte: readonly Ort[]) {
  const [a, b] = [new Vector3(...punkte[0]!), new Vector3(...punkte[1]!)];
  const tuelle = new Mesh(bs.geometrie("fo-tuelle", () => drehkoerper([[0.0062, 0], [0.0062, 0.004], [0.0048, 0.006], [0.0048, 0.008], [0.0056, 0.008], [0.0034, 0.02], [0, 0.02]], bs.seg(16, 10))), w.gummi);
  tuelle.position.copy(a);
  tuelle.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
  wo.add(tuelle, kabel(bs, a, new Vector3(...punkte[punkte.length - 1]!), "schwarz", { via: punkte.slice(1, -1).map((p) => new Vector3(...p)), glatt: true, stecker: false, radius: 0.0031 }));
}

/**
 * Netzgerät mit Drehknopf für die Spannung. Ursprung auf dem Tisch in der Gehäusemitte; der Knopf (Rückgabe) dreht um z.
 * Buchsen bei x = 0,014 (rot) und 0,042 (schwarz), y = 0,024, z = 0,047
 */
export function netzgeraet(bs: Bausatz, w: Werk, name: string, merker: Kleinteil[]): { gruppe: Group; knopf: Group } {
  const g = new Group();
  const blech = w.ms.blech(0x56616f);
  const geh = gehaeuse(bs, { breite: 0.13, hoehe: 0.085, tiefe: 0.09, farbe: 0x56616f });
  geh.gruppe.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    if (m.material === blech) m.material = w.netzBlech;
    else if (m.material === w.gummi) m.material = w.netzSchlitz;
  });
  g.add(geh.gruppe);
  const s = sammler(bs, `netz:${name}`, merker);
  // Skala um den Knopf, Kontrollleuchte, Netzschalter
  for (let i = 0; i <= 10; i++) {
    const a = -2 + i * 0.4;
    s.teil(w.schwarz, kasten(0.0009, i % 5 === 0 ? 0.0055 : 0.0035, 0.0005, 0.0002), [-0.028 + Math.sin(a) * 0.0232, 0.05 + Math.cos(a) * 0.0232, 0.0459], [0, 0, -a]);
  }
  s.teil(w.chrom, ring(0.0036, 0.0058, 0.003, 18), [0.04, 0.066, 0.047], [Q, 0, 0]);
  s.teil(w.schwarz, kasten(0.012, 0.018, 0.004, 0.0015), [0.012, 0.062, 0.047]);
  s.teil(w.lackGrau, kasten(0.008, 0.012, 0.005, 0.0015), [0.012, 0.0635, 0.0495], [-0.22, 0, 0]);
  s.fertig(g);
  const lampe = new Mesh(bs.geometrie("fo-kontrolle", () => walze(0.0036, 0.004, 14).rotateX(Q)), bs.material("fo-lampe-an", () => new MeshStandardMaterial({ color: 0x1d6b37, emissive: 0x4ade80, emissiveIntensity: 1.4 })));
  lampe.position.set(0.04, 0.066, 0.0475);
  g.add(lampe);
  buchsenAn(bs, g, [[0.014, 0.024, 0.0458, "rot"], [0.042, 0.024, 0.0458, "schwarz"]]);
  const knopf = new Group();
  knopf.position.set(-0.028, 0.05, 0.046);
  const k = sammler(bs, `netzknopf:${name}`, merker);
  k.teil(w.schwarz, raendel(0.0152, 0.0125, 30).rotateX(Q));
    k.teil(w.alu, walze(0.0115, 0.0012, 28), [0, 0, 0.0128], [Q, 0, 0]);
  k.teil(w.weiss, kasten(0.0022, 0.011, 0.0007, 0.0003), [0, 0.0062, 0.0137]);
  k.fertig(knopf);
  g.add(knopf);
  return { gruppe: g, knopf };
}

/**
 * Zeigerinstrument im Aufbaugehäuse. Ursprung auf dem Tisch in der Gehäusemitte; die Skala (0,124 × 0,08) sitzt in szene.ts bei y = 0,064, z = 0,0262.
 * Buchsen bei x = ∓0,014, y = 0,013. `verstaerker`: mit Messbereichsschalter an der Seite
 */
export function zeigerGehaeuse(bs: Bausatz, w: Werk, name: string, verstaerker: boolean, merker: Kleinteil[]): Group {
  const g = new Group(), s = sammler(bs, `zeiger:${name}`, merker);
  s.teil(w.lack, kasten(0.136, 0.108, 0.05, 0.007), [0, 0.058, 0]);
  for (const x of [-0.052, 0.052]) s.teil(w.gummi, kasten(0.022, 0.005, 0.044, 0.0015), [x, 0.0025, 0]);
  // Rahmen um die Skala
  s.teil(w.schwarz, kasten(0.1306, 0.0035, 0.004, 0.001), [0, 0.10575, 0.0262]);
  s.teil(w.schwarz, kasten(0.1306, 0.0033, 0.004, 0.001), [0, 0.0222, 0.0262]);
  for (const x of [-0.0637, 0.0637]) s.teil(w.schwarz, kasten(0.0032, 0.087, 0.004, 0.001), [x, 0.064, 0.0262]);
  // Nullpunktschraube zwischen den Buchsen
  s.teil(w.chrom, walze(0.0038, 0.002, 16), [0, 0.0125, 0.0256], [Q, 0, 0]);
  s.teil(w.schwarz, kasten(0.0058, 0.0009, 0.0008, 0.0002), [0, 0.0125, 0.0269], [0, 0, 0.5]);
  if (verstaerker) {
    // Messbereichsschalter und Nullabgleich an der rechten Seite
    for (const [y, r] of [[0.074, 0.012], [0.038, 0.008]] as const) {
      s.teil(w.alu, walze(r * 1.25, 0.002, 24), [0.069, y, 0], [0, 0, Q]);
      s.teil(w.schwarz, raendel(r, 0.01, 22).rotateZ(-Q), [0.069, y, 0]);
    }
  }
  s.fertig(g);
  buchsenAn(bs, g, [[-0.014, 0.013, 0.025, "rot"], [0.014, 0.013, 0.025, "schwarz"]]);
  return g;
}

/**
 * Vielfachmessgerät mit gelbem Schutzrahmen, Drehschalter mit Skala und zwei Buchsen (x = ∓0,014, y = 0,021, z = 0,022).
 * Ursprung auf dem Tisch in der Gerätemitte; die Anzeige (0,078 × 0,038) sitzt in szene.ts bei y = 0,117, z = 0,0229
 */
export function vielfachGeraet(bs: Bausatz, w: Werk, art: "U" | "I", merker: Kleinteil[]): Group {
  const g = new Group(), s = sammler(bs, `dmm:${art}`, merker);
  s.teil(w.holster, kasten(0.096, 0.15, 0.032, 0.012), [0, 0.075, -0.001]);
  // Stoßschutz: Wulst an den Seiten und oben, unten ein Standfuß
  for (const x of [-0.047, 0.047]) s.teil(w.holster, kasten(0.009, 0.146, 0.04, 0.0042), [x, 0.075, 0.002]);
  s.teil(w.holster, kasten(0.098, 0.01, 0.04, 0.0045), [0, 0.146, 0.002]);
  s.teil(w.holster, kasten(0.098, 0.008, 0.04, 0.0035), [0, 0.004, 0.002]);
  s.teil(w.dunkel, kasten(0.083, 0.135, 0.006, 0.002), [0, 0.075, 0.0172]);
  // Rahmen der Anzeige
  s.teil(w.schwarz, kasten(0.083, 0.0028, 0.003, 0.0008), [0, 0.1374, 0.0215]);
  s.teil(w.schwarz, kasten(0.083, 0.0028, 0.003, 0.0008), [0, 0.0966, 0.0215]);
  for (const x of [-0.0403, 0.0403]) s.teil(w.schwarz, kasten(0.0026, 0.041, 0.003, 0.0008), [x, 0.117, 0.0215]);
  // Tasten unter der Anzeige
  for (const x of [-0.024, 0, 0.024]) s.teil(x === 0 ? w.lackGrau : w.weiss, kasten(0.017, 0.0065, 0.004, 0.0018), [x, 0.0902, 0.0208]);
  // Drehschalter: Teller und Griffsteg, zeigt auf V bzw. mA
  const a = art === "U" ? -0.62 : 0.95;
  s.teil(w.schwarz, raendel(0.0168, 0.005, 26).rotateX(Q), [0, 0.058, 0.02]);
  s.teil(w.lackGrau, kasten(0.0085, 0.033, 0.007, 0.003), [0, 0.058, 0.0272], [0, 0, -a]);
  s.teil(w.weiss, kasten(0.0022, 0.01, 0.0008, 0.0003), [Math.sin(a) * 0.01, 0.058 + Math.cos(a) * 0.01, 0.0309], [0, 0, -a]);
  s.fertig(g);
  const druck = aufdruck(bs, "dmm", 0.083, 0.082, 6000, (c, m) => {
    const px = (x: number) => (x + 0.0415) * m, py = (y: number) => (0.089 - y) * m;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#e6e9ee"; c.strokeStyle = "#e6e9ee";
    c.font = `bold ${Math.round(0.0058 * m)}px Arial, sans-serif`;
    for (const [w_, t] of [[-1.57, "OFF"], [-0.62, "V"], [0, "mV"], [0.5, "Ω"], [0.95, "mA"], [1.57, "A"]] as const) {
      c.fillText(t, px(Math.sin(w_) * 0.0275), py(0.058 + Math.cos(w_) * 0.0255));
      c.lineWidth = 0.0007 * m; c.beginPath();
      c.moveTo(px(Math.sin(w_) * 0.0182), py(0.058 + Math.cos(w_) * 0.0182));
      c.lineTo(px(Math.sin(w_) * 0.0208), py(0.058 + Math.cos(w_) * 0.0208)); c.stroke();
    }
    c.font = `bold ${Math.round(0.0046 * m)}px Arial, sans-serif`;
    c.fillText("VΩmA", px(-0.031), py(0.021)); c.fillText("COM", px(0.031), py(0.021));
  });
  druck.position.set(0, 0.048, 0.0204);
  g.add(druck);
  buchsenAn(bs, g, [[-0.014, 0.021, 0.0202, "rot"], [0.014, 0.021, 0.0202, "schwarz"]]);
  return g;
}

/** Steckplatte 0,13 × 0,085 × 0,016 mit Lochraster, Versorgungsschienen und Mittelrinne. Ursprung unten in der Mitte */
export function steckplatte(bs: Bausatz, w: Werk): Group {
  const g = new Group();
  const korpus = new Mesh(bs.geometrie("fo-steck", () => rundQuader(0.13, 0.016, 0.085, 0.0022, 2).translate(0, 0.008, 0)), w.weiss);
  const druck = aufdruck(bs, "steck", 0.126, 0.081, 6000, (c, m) => {
    const W = 0.126 * m, H = 0.081 * m, loch = 0.0019 * m;
    const reihe = (y: number) => {
      for (let x = 0.0065 * m; x < W - 0.004 * m; x += 0.005 * m) {
        c.fillStyle = "#c9c5b8"; c.fillRect(x - loch * 0.85, y - loch * 0.85, loch * 1.7, loch * 1.7);
        c.fillStyle = "#3f434a"; c.fillRect(x - loch / 2, y - loch / 2, loch, loch);
      }
    };
    for (const [y, f] of [[0.004, "#c4271f"], [0.0185, "#1f4fb4"], [0.0625, "#c4271f"], [0.077, "#1f4fb4"]] as const) { c.fillStyle = f; c.fillRect(0.004 * m, y * m, W - 0.008 * m, 0.0008 * m); }
    for (const y of [0.009, 0.014, 0.067, 0.072]) reihe(y * m);
    for (const y of [0.0245, 0.0295, 0.0345, 0.0465, 0.0515, 0.0565]) reihe(y * m);
    c.fillStyle = "#c3bfb2"; c.fillRect(0, H / 2 - 0.0022 * m, W, 0.0044 * m);
  });
  druck.rotation.x = -Q;
  druck.position.y = 0.01615;
  g.add(korpus, druck);
  return g;
}

/** Kohleschichtwiderstand mit verdickten Enden, Achse x, Mitte im Ursprung */
export const widerstandsKoerper = (bs: Bausatz): BufferGeometry => bs.geometrie("fo-widerstand", () =>
  drehkoerper([[0, -0.013], [0.0045, -0.0128], [0.0062, -0.0105], [0.0062, -0.0075], [0.005, -0.0055], [0.005, 0.0055], [0.0062, 0.0075], [0.0062, 0.0105], [0.0045, 0.0128], [0, 0.013]], bs.seg(20, 12), { hart: false }).rotateZ(-Q));

/** Gebogener Anschlussdraht durch die Punkte (gerade Stücke mit runden Ecken) */
export const draehtchen = (p: readonly Ort[], r = 0.0007): BufferGeometry[] => p.slice(1).map((b, i) => {
  const a = new Vector3(...p[i]!), d = new Vector3(...b).sub(a), l = d.length();
  const g = new CylinderGeometry(r, r, l + r, 6).translate(0, l / 2, 0);
  const n = d.normalize(), y = new Vector3(0, 1, 0);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(y, n));
  return g.translate(a.x, a.y, a.z);
}) as BufferGeometry[];

/** Optische Bank von x0 bis x1 (Profilschiene 0,012 hoch), Ursprung der Höhe auf dem Tisch */
export function schiene(bs: Bausatz, w: Werk, x0: number, x1: number, merker: Kleinteil[]): Group {
  const g = new Group(), s = sammler(bs, "bank", merker), l = x1 - x0, m = (x0 + x1) / 2;
  s.teil(w.alu, kasten(l, 0.006, 0.042, 0.0012), [m, 0.003, 0]);
  s.teil(w.alu, kasten(l, 0.0062, 0.026, 0.0016), [m, 0.0089, 0]);
  for (const z of [-0.0165, 0.0165]) s.teil(w.schwarz, kasten(l - 0.004, 0.0008, 0.004, 0.0003), [m, 0.0061, z]);
  for (const x of [x0 - 0.003, x1 + 0.003]) s.teil(w.schwarz, kasten(0.007, 0.013, 0.044, 0.002), [x, 0.0065, 0]);
  return s.fertig(g);
}

export { sammler, walze, kasten, ring };
