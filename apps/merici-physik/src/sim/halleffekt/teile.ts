// Bauteile des Hall-Versuchs: geblättertes Eisen, Leiterplatte, Polwender, Abgleichkästchen, Hall-Sonde und das Zusammenfassen starrer Teile.
import {
  CylinderGeometry, Group, Material, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry, type Object3D,
} from "three";
import { buchse, drehkoerper, rundQuader, verbinde, type Bausatz } from "../ui/bausatz";
import { koernung, materialSatz, zufall, type IsolierFarbe } from "../ui/material";

/** Alle Meshes unter `wurzel` je Material zu einem Mesh zusammenfassen (wenige Draw Calls). Nur für Teile, die sich nie einzeln bewegen */
export function fasseZusammen(bs: Bausatz, name: string, wurzel: Group, ohneSchatten = false): Group {
  wurzel.updateMatrixWorld(true);
  const zurueck = wurzel.matrixWorld.clone().invert();
  const korb = new Map<Material, BufferGeometry[]>(), alt = new Set<BufferGeometry>();
  wurzel.traverse((o: Object3D) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(zurueck.clone().multiply(m.matrixWorld));
    const mat = m.material as Material;
    let l = korb.get(mat);
    if (!l) korb.set(mat, (l = []));
    l.push(g);
    if (m.geometry.type === "TubeGeometry") alt.add(m.geometry);
  });
  wurzel.clear();
  let i = 0;
  for (const [mat, teile] of korb) {
    const summe = new Mesh(bs.geometrie(`hall-summe:${name}:${i++}`, () => verbinde(teile)), mat);
    summe.userData.ohneSchatten = ohneSchatten;
    wurzel.add(summe);
    for (const g of teile) g.dispose();
  }
  for (const g of alt) g.dispose();
  return wurzel;
}

/** Kachel der Blechung: 16 Bleche zu je 1,5 mm */
const KACHEL = 0.024;
/** Geblättertes Eisen: Die Bleche liegen in der U-Ebene und sind entlang x gestapelt */
export function blechung(bs: Bausatz): MeshStandardMaterial {
  return bs.material("hall-blechung", () => {
    const map = bs.textur("hall-blechung", () => {
      const c = document.createElement("canvas"); c.width = 256; c.height = 8;
      const g = c.getContext("2d")!, z = zufall(31);
      for (let i = 0; i < 16; i++) {
        const t = Math.round(112 + z() * 10);
        g.fillStyle = `rgb(${t},${t + 5},${t + 13})`; g.fillRect(i * 16, 0, 16, 8);
        g.fillStyle = "rgba(10,12,16,0.35)"; g.fillRect(i * 16, 0, 3, 8);
        g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(i * 16 + 3, 0, 2, 8);
      }
      return materialSatz(bs).canvasTextur(c, { farbe: true, wiederholen: true });
    });
    return new MeshStandardMaterial({ map, metalness: 0.6, roughness: 0.42 });
  });
}
/** Eisenblock mit Blechung, Mitte im Ursprung */
export function eisenBlock(bs: Bausatz, b: number, h: number, t: number): BufferGeometry {
  return bs.geometrie(`hall-eisen:${b}:${h}:${t}`, () => {
    const g = rundQuader(b, h, t, 0.0016, 1), p = g.getAttribute("position"), uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / KACHEL, p.getY(i) / KACHEL);
    return g;
  });
}

/** Sechskantmuttern mit Scheibe auf den Seitenflächen (±x) des Blechpakets */
export function pressbolzen(bs: Bausatz, halbeBreite: number, orte: readonly (readonly [number, number])[], mat: Material): Group {
  const gr = new Group();
  const mutter = bs.geometrie("hall-mutter", () => verbinde([
    new CylinderGeometry(0.0065, 0.0065, 0.0012, 14).translate(0, 0.0006, 0),
    new CylinderGeometry(0.0046, 0.0046, 0.0038, 6).translate(0, 0.0031, 0),
    new CylinderGeometry(0.0022, 0.0022, 0.003, 8).translate(0, 0.0064, 0),
  ]));
  for (const s of [-1, 1]) for (const [y, z] of orte) {
    const m = new Mesh(mutter, mat);
    m.rotation.z = -s * Math.PI / 2;
    m.position.set(s * halbeBreite, y, z);
    gr.add(m);
  }
  return gr;
}

/** Bestückte Vorderseite der Leiterplatte (Leiterbahnen, Lötaugen, Bohrungen), 90 × 62 mm */
export function leiterplatte(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group(), B = 0.09, H = 0.062;
  const mat = bs.material("hall-platine-vorn", () => {
    const map = bs.textur("hall-platine", () => {
      const c = document.createElement("canvas"); c.width = 720; c.height = 496;
      const g = c.getContext("2d")!, z = zufall(53);
      const X = (mm: number) => (mm + 45) * 8, Y = (mm: number) => (31 - mm) * 8;
      g.fillStyle = "#1d6b47"; g.fillRect(0, 0, 720, 496);
      for (let k = 0; k < 2600; k++) { g.fillStyle = z() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"; g.fillRect(z() * 720, z() * 496, 3, 3); }
      const bahn = (punkte: [number, number][]) => {
        g.lineJoin = g.lineCap = "round";
        for (const [farbe, breite] of [["#14523a", 15], ["#3aa06c", 10]] as const) {
          g.strokeStyle = farbe; g.lineWidth = breite; g.beginPath();
          punkte.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke();
        }
      };
      bahn([[-41, 0], [-41, -20], [-33, -28], [-22, -28]]);
      bahn([[41, 0], [41, -20], [33, -28], [22, -28]]);
      bahn([[0, -26], [-6, -26], [-9, -29], [-12, -29]]);
      bahn([[0, 26], [-28, 26], [-37, 19], [-37, -18], [-30, -25], [-14, -25]]);
      bahn([[0, 26], [28, 26], [37, 19], [37, -18], [30, -25], [14, -25]]);
      const auge = (x: number, y: number, r: number) => {
        g.fillStyle = "#d9c27a"; g.beginPath(); g.arc(X(x), Y(y), r * 8, 0, 7); g.fill();
        g.fillStyle = "#3b3524"; g.beginPath(); g.arc(X(x), Y(y), r * 3, 0, 7); g.fill();
      };
      for (const x of [-22, -12, 12, 22]) auge(x, x === -12 ? -29 : x === 12 ? -28 : -28, 1.8);
      for (const x of [-14, 14]) auge(x, -25, 1.3);
      for (const x of [-40.5, 40.5]) for (const y of [-26.5, 26.5]) auge(x, y, 2.6);
      for (let k = 0; k < 5; k++) auge(20 + k * 3.4, 28.5, 0.8);
      g.strokeStyle = "rgba(235,240,235,0.75)"; g.lineWidth = 2.5;
      g.strokeRect(X(-33.5), Y(18.5), 67 * 8, 37 * 8);
      return materialSatz(bs).canvasTextur(c, { farbe: true });
    });
    return koernung(new MeshStandardMaterial({ map, metalness: 0.15, roughness: 0.45 }), { rau: 0.1 });
  });
  const vorn = new Mesh(bs.geometrie("hall-platine-flaeche", () => new PlaneGeometry(B - 0.001, H - 0.001)), mat);
  vorn.position.z = 0.00102;
  gr.add(new Mesh(bs.geometrie("hall-platine-kern", () => rundQuader(B, H, 0.002, 0.0006, 1)), ms.blech(0x17543a)), vorn);
  // Lötpunkte als kleine Zinnkuppen
  const loet = bs.geometrie("hall-loet", () => new SphereGeometry(0.0014, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2));
  for (const [x, y] of [[-22, -28], [22, -28], [-12, -29], [12, -28], [-14, -25], [14, -25]] as const) {
    const m = new Mesh(loet, ms.alu);
    m.position.set(x / 1000, y / 1000, 0.001);
    gr.add(m);
  }
  return gr;
}

/** Kleine Anschlusshülse mit Zugentlastung am Kontakt, Achse +y, Fuß im Ursprung */
export function loethuelse(bs: Bausatz, farbe: number): Mesh {
  return new Mesh(bs.geometrie("hall-huelse", () => drehkoerper([[0.0022, 0], [0.0026, 0.001], [0.0026, 0.005], [0.0018, 0.0075], [0.0016, 0.0085]], 12)), materialSatz(bs).isolierung(farbe));
}

/** Buchse in Richtung `n` mit Fuß bei `fuss`; gibt die Mündung zurück */
export function setzeBuchse(bs: Bausatz, ziel: Group, farbe: IsolierFarbe, fuss: Vector3, n: Vector3, mass = 0.72): { p: Vector3; n: Vector3 } {
  const b = buchse(bs, farbe);
  b.scale.setScalar(mass);
  b.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), n);
  b.position.copy(fuss);
  ziel.add(b);
  return { p: fuss.clone().addScaledVector(n, 0.0064 * mass), n: n.clone() };
}

const bakelit = (bs: Bausatz) => bs.material("hall-bakelit", () => koernung(new MeshStandardMaterial({ color: 0x3a1f17, metalness: 0.05, roughness: 0.3 }), { groesse: 0.008, rau: 0.14, ton: 0.16 }));

/** Sockel des Polwenders aus Bakelit (50 × 22 × 38 mm) mit Schaltwalze und Schrauben, Unterseite im Ursprung */
export function wenderSockel(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group(), bk = bakelit(bs);
  const sockel = new Mesh(bs.geometrie("hall-wender-sockel", () => rundQuader(0.05, 0.019, 0.038, 0.004, 3).translate(0, 0.0125, 0)), bk);
  const boden = new Mesh(bs.geometrie("hall-wender-boden", () => rundQuader(0.056, 0.004, 0.043, 0.0016, 1).translate(0, 0.002, 0)), bk);
  const dom = new Mesh(bs.geometrie("hall-wender-dom", () => drehkoerper([[0.013, 0.022], [0.013, 0.025], [0.011, 0.028], [0.006, 0.031], [0, 0.0315]], 24, { hart: false })), bk);
  const achse = new Mesh(bs.geometrie("hall-wender-achse", () => new CylinderGeometry(0.004, 0.004, 0.02, 12).rotateX(Math.PI / 2).translate(0, 0.031, 0)), ms.chrom);
  gr.add(sockel, boden, dom, achse);
  const schraube = bs.geometrie("hall-wender-schraube", () => new CylinderGeometry(0.0022, 0.0024, 0.0016, 12).translate(0, 0.0226, 0));
  for (const x of [-0.019, 0.019]) for (const z of [-0.013, 0.013]) { const m = new Mesh(schraube, ms.messing); m.position.set(x, 0, z); gr.add(m); }
  return gr;
}
/** Schalthebel, Drehpunkt im Ursprung */
export function wenderHebel(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(
    new Mesh(bs.geometrie("hall-hebel", () => new CylinderGeometry(0.0022, 0.003, 0.022, 12).translate(0, 0.006, 0)), ms.chrom),
    new Mesh(bs.geometrie("hall-hebelgriff", () => drehkoerper([[0.0028, 0.012], [0.0045, 0.016], [0.0062, 0.022], [0.0055, 0.0265], [0.003, 0.029], [0, 0.0295]], 18, { hart: false })), ms.kunststoffSchwarz),
  );
  return gr;
}

/** Abgleichkästchen (44 × 20 × 30 mm) mit Alu-Deckplatte und Skalenstrichen. Der Drehknopf kommt getrennt dazu */
export function potiKasten(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(new Mesh(bs.geometrie("hall-poti", () => rundQuader(0.044, 0.019, 0.03, 0.0025, 2).translate(0, 0.0095, 0)), ms.blech(0x3d4856)));
  gr.add(new Mesh(bs.geometrie("hall-poti-deckel", () => rundQuader(0.04, 0.0016, 0.027, 0.0006, 1).translate(0, 0.0196, 0)), ms.alu));
  const strich = bs.geometrie("hall-poti-strich", () => rundQuader(0.0006, 0.0003, 0.0022, 0.0001, 1).translate(0, 0.0205, 0.0125));
  for (let i = -5; i <= 5; i++) { const m = new Mesh(strich, ms.kunststoffSchwarz); m.rotation.y = i * 0.44; gr.add(m); }
  return gr;
}
/** Gerändelter Knopf mit Zeigerstrich, Achse +y, Mitte im Ursprung */
export function potiKnopf(bs: Bausatz, rillen: BufferGeometry): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(
    new Mesh(rillen, ms.kunststoffSchwarz),
    new Mesh(bs.geometrie("hall-knopfkappe", () => new CylinderGeometry(0.0065, 0.007, 0.0014, 20).translate(0, 0.0064, 0)), ms.alu),
    new Mesh(bs.geometrie("hall-knopfzeiger", () => rundQuader(0.0014, 0.0008, 0.0085, 0.0003, 1).translate(0, 0.0074, -0.0042)), ms.isolierung(0xf2f2f2)),
  );
  return gr;
}

/** Hall-Sonde: flacher Stab nach −x, Griffstück, Klemme auf Stativstift mit Fuß. `ort`: Mitte des Griffs */
export function hallSonde(bs: Bausatz, ort: Vector3): Group {
  const ms = materialSatz(bs), gr = new Group();
  const leg = (g: BufferGeometry, m: Material, x: number, y: number, zz: number) => { const mesh = new Mesh(g, m); mesh.position.set(x, y, zz); gr.add(mesh); };
  const { x, y, z } = ort;
  leg(bs.geometrie("hall-sonde-stab", () => rundQuader(0.052, 0.0055, 0.0018, 0.0006, 1)), ms.alu, x - 0.041, y, z);
  leg(bs.geometrie("hall-sonde-griff", () => drehkoerper([[0, -0.018], [0.0035, -0.018], [0.0058, -0.012], [0.0058, 0.012], [0.0045, 0.015], [0.0025, 0.022], [0, 0.022]], 18).rotateZ(-Math.PI / 2)), ms.kunststoffSchwarz, x, y, z);
  leg(bs.geometrie("hall-sonde-klemme", () => rundQuader(0.011, 0.016, 0.016, 0.0018, 1)), ms.guss, x, y - 0.002, z);
  leg(bs.geometrie("hall-sonde-schraube", () => new CylinderGeometry(0.004, 0.004, 0.005, 14).rotateX(Math.PI / 2)), ms.messing, x, y - 0.005, z + 0.0105);
  leg(bs.geometrie(`hall-sonde-stift:${y}`, () => new CylinderGeometry(0.0032, 0.0032, y - 0.008, 12).translate(0, (y - 0.008) / 2 + 0.006, 0)), ms.chrom, x, 0, z);
  leg(bs.geometrie("hall-sonde-fuss", () => drehkoerper([[0.019, 0], [0.02, 0.002], [0.019, 0.007], [0.008, 0.01], [0.006, 0.016], [0, 0.016]], 28)), ms.guss, x, 0, z);
  return gr;
}

/** Runder Messeingang (Ring mit Stecker) an der Frontplatte, Achse +z */
export function sondenStecker(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(
    new Mesh(bs.geometrie("hall-din-ring", () => new TorusGeometry(0.0055, 0.0012, 8, 20)), ms.chrom),
    new Mesh(bs.geometrie("hall-din-stecker", () => drehkoerper([[0.0048, 0], [0.0048, 0.01], [0.0036, 0.013], [0.0022, 0.02], [0, 0.02]], 16).rotateX(Math.PI / 2)), ms.kunststoffSchwarz),
  );
  return gr;
}
