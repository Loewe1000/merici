// Bauteile der Pendel-Szene: Stativfuß, Schraubenfeder, Schlitzgewichte, Becherglas, Laborboy, Bewegungssensor, Motor, Geräte auf dem Tisch.
// Maße in m, Szenenkoordinaten wie in szene.ts.
import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, InstancedMesh, Material, Matrix4, Mesh,
  MeshStandardMaterial, PlaneGeometry, Quaternion, Shape, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
} from "three";
import { buchse, drehkoerper, rundQuader, stecker, verbinde, type Bausatz } from "../ui/bausatz";
import { drehknopf, gehaeuse, kippschalter, raendel, schrauben } from "../ui/laborteile";
import { isolierfarbe, materialSatz, zufall, type IsolierFarbe } from "../ui/material";
import { glasMaterial } from "../ui/glas";

const netz = (bs: Bausatz, schluessel: string, teile: () => BufferGeometry[], material: Material): Mesh =>
  new Mesh(bs.geometrie(`pd:${schluessel}`, () => verbinde(teile())), material);
const walze = (r: number, l: number, seg = 16) => new CylinderGeometry(r, r, l, seg);
const entlangX = (g: BufferGeometry) => g.rotateZ(Math.PI / 2);
const entlangZ = (g: BufferGeometry) => g.rotateX(Math.PI / 2);

/** Dreifuß aus Guss mit Stellschrauben, Buchse für die Stange und Klemmschraube. Ursprung auf dem Tisch in der Stangenachse */
export function stativfuss(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  const winkel = [20, 160, 270].map((w) => (w * Math.PI) / 180);
  const L = 0.098;
  g.add(
    netz(bs, "fuss-guss", () => [
      drehkoerper([[0, 0.008], [0.024, 0.008], [0.025, 0.012], [0.024, 0.026], [0.015, 0.031], [0.0125, 0.05], [0.0105, 0.053], [0, 0.053]], bs.seg(28, 16)),
      ...winkel.flatMap((w) => [
        rundQuader(L, 0.014, 0.022, 0.006, 2).rotateZ(-0.045).translate(L / 2, 0.018, 0).rotateY(-w),
        walze(0.0125, 0.012, 20).translate(L, 0.015, 0).rotateY(-w),
      ]),
    ], ms.guss),
    netz(bs, "fuss-stell", () => winkel.flatMap((w) => [
      walze(0.003, 0.02, 8).translate(L, 0.012, 0).rotateY(-w),
      raendel(0.0065, 0.005, 14).translate(L, 0.0205, 0).rotateY(-w),
    ]), ms.chrom),
    netz(bs, "fuss-gummi", () => winkel.map((w) => walze(0.009, 0.006, 16).translate(L, 0.003, 0).rotateY(-w)), ms.gummi),
    netz(bs, "fuss-klemme", () => [entlangZ(walze(0.0028, 0.012, 8)).translate(0, 0.04, 0.017), entlangZ(raendel(0.0075, 0.006, 16)).translate(0, 0.04, 0.022)], ms.kunststoffSchwarz),
  );
  return g;
}

/** Schraubenfeder aus Stahldraht mit runden Querschnitten in jeder Länge: `setze(l)` rechnet nur die vorhandenen Punkte um */
export function wendel(windungen: number, R: number, r: number, jeWindung: number, seiten: number, material: Material): { mesh: Mesh; setze(l: number): void; geometrie: BufferGeometry } {
  const n = windungen * jeWindung, ring = seiten + 1;
  const g = new BufferGeometry();
  const pos = new Float32Array((n + 1) * ring * 3), nor = new Float32Array((n + 1) * ring * 3), idx: number[] = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < seiten; k++) {
    const a = i * ring + k, b = a + ring;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  g.setIndex(idx);
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  const P = g.getAttribute("position")!, N = g.getAttribute("normal")!;
  const T = new Vector3(), A = new Vector3(), Bi = new Vector3();
  let alt = -1;
  const setze = (l: number) => {
    if (Math.abs(l - alt) < 1e-6) return;
    alt = l;
    const w = windungen * 2 * Math.PI;
    for (let i = 0; i <= n; i++) {
      const u = i / n, phi = u * w, c = Math.cos(phi), s = Math.sin(phi);
      T.set(-R * w * s, -l, R * w * c).normalize();
      A.set(c, 0, s);
      Bi.crossVectors(T, A);
      for (let k = 0; k <= seiten; k++) {
        const t = (k / seiten) * 2 * Math.PI, ct = Math.cos(t), st = Math.sin(t);
        const nx = A.x * ct + Bi.x * st, ny = A.y * ct + Bi.y * st, nz = A.z * ct + Bi.z * st;
        P.setXYZ(i * ring + k, R * c + r * nx, -u * l + r * ny, R * s + r * nz);
        N.setXYZ(i * ring + k, nx, ny, nz);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  };
  setze(1);
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false;
  return { mesh, setze, geometrie: g };
}

/** Öse am Federende: Draht vom Windungsanfang (x = R) zur Achse und ein Ring darüber (`sinn` −1: darunter). Ursprung auf der Achse */
export function oese(bs: Bausatz, R: number, r: number, sinn: 1 | -1, material: Material): Mesh {
  return new Mesh(bs.geometrie(`pd:oese:${sinn}`, () => {
    const weg = new CatmullRomCurve3([new Vector3(R, 0, 0), new Vector3(R * 0.65, sinn * 0.003, 0), new Vector3(R * 0.15, sinn * 0.001, 0), new Vector3(0, sinn * 0.002, 0)]);
    return verbinde([new TubeGeometry(weg, 12, r, 6, false), new TorusGeometry(0.0042, r, 6, 20).translate(0, sinn * 0.0062, 0)]);
  }), material);
}

/** Schlitzgewicht: Messingscheibe mit Fase und radialem Schlitz. Dicke 5,8 mm, Mitte im Ursprung, Achse y */
function schlitzscheibe(bs: Bausatz): BufferGeometry {
  return bs.geometrie("pd:schlitzscheibe", () => {
    const R = 0.029, w = 0.0036, k = 0.0007, d = 0.0058;
    const s = new Shape(), a = Math.asin(w / (R - k));
    s.absarc(0, 0, R - k, -Math.PI / 2 + a, (3 * Math.PI) / 2 - a, false);
    s.lineTo(-w, 0);
    s.absarc(0, 0, w, Math.PI, 0, true);
    s.closePath();
    return new ExtrudeGeometry(s, { depth: d - 2 * k, bevelThickness: k, bevelSize: k, bevelSegments: 2, curveSegments: bs.seg(22, 14) })
      .translate(0, 0, -d / 2 + k).rotateX(-Math.PI / 2);
  });
}

/** Massestück: Gewichtsteller mit Haken und bis zu zehn Schlitzgewichten. `setze(n, h)`: Zahl der Scheiben und Höhe des Stapels mit Teller */
export function massestueck(bs: Bausatz): { gruppe: Group; setze(n: number, h: number): void; scheiben: InstancedMesh } {
  const ms = materialSatz(bs), gruppe = new Group();
  const teller = new Mesh(bs.geometrie("pd:teller", () => drehkoerper([[0, -0.003], [0.0295, -0.003], [0.031, -0.0016], [0.031, 0.0018], [0.0298, 0.003], [0.008, 0.003], [0.0055, 0.0045], [0, 0.0045]], bs.seg(32, 20))), ms.alu);
  const scheiben = new InstancedMesh(schlitzscheibe(bs), ms.messing, 10);
  scheiben.frustumCulled = false;
  const stange = new Mesh(bs.geometrie("pd:gewichtstab", () => walze(0.003, 1, 10).translate(0, 0.5, 0)), ms.chrom);
  // Haken: Bund, Schaft und offener Ring, endet 18 mm über dem Stapel
  const haken = netz(bs, "gewichthaken", () => [
    walze(0.0046, 0.004, 14).translate(0, 0.007, 0),
    walze(0.002, 0.006, 8).translate(0, 0.009, 0),
    new TorusGeometry(0.0042, 0.0013, 6, 20, Math.PI * 1.65).rotateZ(-Math.PI * 0.3).translate(0, 0.0135, 0),
  ], ms.chrom);
  gruppe.add(teller, scheiben, stange, haken);
  const m = new Matrix4(), q = new Quaternion(), y = new Vector3(0, 1, 0), eins = new Vector3(1, 1, 1), p = new Vector3();
  let alt = "";
  const setze = (n: number, h: number) => {
    const k = `${n}:${h}`;
    if (k === alt) return;
    alt = k;
    teller.position.y = -h / 2 + 0.003;
    for (let i = 0; i < n; i++) {
      // Schlitze versetzt nach vorn gedreht, wie beim echten Auflegen
      q.setFromAxisAngle(y, i % 2 ? 0.55 : -0.3);
      m.compose(p.set(0, -h / 2 + 0.0092 + 0.0062 * i, 0), q, eins);
      scheiben.setMatrixAt(i, m);
    }
    scheiben.count = n;
    scheiben.instanceMatrix.needsUpdate = true;
    stange.position.y = -h / 2;
    stange.scale.y = h + 0.006;
    haken.position.y = h / 2;
  };
  return { gruppe, setze, scheiben };
}

/** Pappscheibe mit Faserstruktur */
export function pappscheibe(bs: Bausatz): Mesh {
  const map = bs.textur("pd:pappe", () => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!, z = zufall(31);
    g.fillStyle = "#b39062"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { g.fillStyle = z() < 0.5 ? "rgba(95,66,34,0.28)" : "rgba(232,208,166,0.3)"; g.fillRect(z() * 128, z() * 128, 1 + z() * 4, 1); }
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    return t;
  });
  const mat = bs.material("pd:pappe", () => new MeshStandardMaterial({ map, roughness: 0.92 }));
  return new Mesh(bs.geometrie("pd:pappe", () => walze(0.052, 0.003, bs.seg(40, 24))), mat);
}

/** Becherglas mit Bördelrand, darin Wasser (Oberfläche bei y = 0,40). Boden des Glases bei y = 0,16 */
export function wasserbecher(bs: Bausatz): Group {
  const g = new Group(), seg = bs.seg(40, 28);
  const glas = new Mesh(bs.geometrie("pd:becher", () => drehkoerper([[0, 0.1602], [0.064, 0.1602], [0.069, 0.163], [0.07, 0.17], [0.07, 0.424], [0.0725, 0.429], [0.0735, 0.431]], seg, { hart: false })), glasMaterial(bs));
  glas.renderOrder = 5;
  const rand = new Mesh(bs.geometrie("pd:becherrand", () => verbinde([
    new TorusGeometry(0.0725, 0.0016, 8, seg).rotateX(Math.PI / 2).translate(0, 0.431, 0),
    new TorusGeometry(0.069, 0.0012, 6, seg).rotateX(Math.PI / 2).translate(0, 0.162, 0),
  ])), bs.material("pd:glasrand", () => new MeshStandardMaterial({ color: 0xd6ecff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.6, depthWrite: false })));
  const wasserMat = bs.material("pd:wasser", () => new MeshStandardMaterial({ color: 0x3b82d6, roughness: 0.1, transparent: true, opacity: 0.2, depthWrite: false }));
  const wasser = new Mesh(bs.geometrie("pd:wasser", () => walze(0.067, 0.238, seg).translate(0, 0.281, 0)), wasserMat);
  const spiegel = new Mesh(bs.geometrie("pd:wasserspiegel", () => new TorusGeometry(0.0668, 0.0012, 6, seg).rotateX(Math.PI / 2).translate(0, 0.4, 0)),
    bs.material("pd:wasserkante", () => new MeshStandardMaterial({ color: 0xbfe0ff, roughness: 0.1, transparent: true, opacity: 0.75, depthWrite: false })));
  g.add(wasser, spiegel, rand, glas);
  return g;
}

/** Laborboy (Scherenhubtisch), Oberseite bei y = 0,16 */
export function laborboy(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  const zs = [-0.058, 0.058];
  g.add(
    netz(bs, "boy-platten", () => [rundQuader(0.15, 0.012, 0.15, 0.003, 2).translate(0, 0.154, 0), rundQuader(0.15, 0.012, 0.15, 0.003, 2).translate(0, 0.006, 0)], ms.alu),
    netz(bs, "boy-schere", () => zs.flatMap((z) => [-1, 1].map((s) => rundQuader(0.009, 0.19, 0.004, 0.0015, 1).rotateZ(s * 0.82).translate(0, 0.08, z + s * 0.0022))), ms.blech(0x39404c)),
    netz(bs, "boy-bolzen", () => [
      ...zs.flatMap((z) => [[0, 0.08], [-0.066, 0.145], [0.066, 0.145], [-0.066, 0.016], [0.066, 0.016]].map(([x, y]) => entlangZ(walze(0.0045, 0.013, 12)).translate(x!, y!, z))),
      entlangX(walze(0.0034, 0.09, 10)).translate(0.04, 0.08, 0),
      // Querachsen durch die Gelenke verbinden die beiden Scheren, die Spindel greift in den Block auf der mittleren Achse
      ...[[0, 0.08], [-0.066, 0.145], [0.066, 0.145], [-0.066, 0.016], [0.066, 0.016]].map(([x, y]) => entlangZ(walze(0.0032, 0.116, 10)).translate(x!, y!, 0)),
      rundQuader(0.016, 0.014, 0.018, 0.003, 1).translate(0, 0.08, 0),
    ], ms.chrom),
    netz(bs, "boy-rad", () => [entlangX(raendel(0.015, 0.011, 22).translate(0, -0.0055, 0)).translate(0.086, 0.08, 0)], ms.kunststoffSchwarz),
  );
  return g;
}

/** Ultraschall-Bewegungssensor, Wandler zeigt nach oben. Gehäuse 70 × 28 × 60 mm, Unterseite im Ursprung */
export function sensorLiegend(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group(), seg = bs.seg(32, 20);
  g.add(
    netz(bs, "sensor-gehaeuse", () => [rundQuader(0.07, 0.026, 0.06, 0.007, 3).translate(0, 0.015, 0)], ms.blech(0x2f5d8a)),
    ...wandler(bs, seg).map((m) => { m.position.y = 0.028; return m; }),
    netz(bs, "sensor-fuss", () => [...[-0.025, 0.025].flatMap((x) => [-0.02, 0.02].map((z) => walze(0.004, 0.003, 10).translate(x, 0.0015, z))), entlangZ(walze(0.0045, 0.008, 12)).translate(0, 0.013, -0.033)], ms.gummi),
  );
  return g;
}
/** Wandlerkopf mit Kragen, goldener Membran und Schutzgitter, Achse +y, Auflage bei y = 0 */
function wandler(bs: Bausatz, seg: number): Mesh[] {
  const ms = materialSatz(bs);
  return [
    new Mesh(bs.geometrie("pd:wandler-kragen", () => drehkoerper([[0.0245, 0], [0.024, 0.005], [0.022, 0.0065], [0.0195, 0.0065], [0.019, 0.002], [0, 0.002]], seg)), ms.kunststoffSchwarz),
    new Mesh(bs.geometrie("pd:wandler-membran", () => walze(0.0185, 0.001, seg).translate(0, 0.0028, 0)), ms.messing),
    netz(bs, "wandler-gitter", () => [
      ...[0.006, 0.0125].map((r) => new TorusGeometry(r, 0.0007, 5, seg).rotateX(Math.PI / 2).translate(0, 0.0058, 0)),
      ...[0, 1, 2].map((i) => entlangX(walze(0.0007, 0.0392, 6)).rotateY((i * Math.PI) / 3).translate(0, 0.0062, 0)),
    ], ms.chrom),
  ];
}

/** Bewegungssensor auf kurzer Stativstange neben der Kugel (Wandler zeigt nach −x, Mitte bei x = 0,2 und y = 0,2) */
export function sensorSeitlich(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group(), seg = bs.seg(32, 20);
  g.add(
    netz(bs, "seite-fuss", () => [drehkoerper([[0, 0.003], [0.042, 0.003], [0.044, 0.008], [0.04, 0.014], [0.014, 0.018], [0.01, 0.03], [0, 0.03]], seg).translate(0.21, 0, 0)], ms.guss),
    netz(bs, "seite-stange", () => [walze(0.006, 0.165, 14).translate(0.21, 0.098, 0)], ms.chrom),
    netz(bs, "seite-gehaeuse", () => [rundQuader(0.03, 0.07, 0.06, 0.007, 3).translate(0.2, 0.2, 0)], ms.blech(0x2f5d8a)),
    netz(bs, "seite-halter", () => [walze(0.0095, 0.012, 16).translate(0.209, 0.16, 0), entlangZ(walze(0.0045, 0.008, 12)).translate(0.205, 0.175, -0.033)], ms.kunststoffSchwarz),
    netz(bs, "seite-halterschraube", () => [entlangZ(raendel(0.0055, 0.005, 12)).translate(0.209, 0.16, 0.0095)], ms.messing),
    ...wandler(bs, seg).map((m) => { m.rotation.z = Math.PI / 2; m.position.set(0.186, 0.2, 0); return m; }),
  );
  return g;
}

/** Kraftsensor unter dem Querarm: Zapfen zum Arm, blaues Gehäuse, Lastbolzen mit Öse nach unten. Ursprung in der Armachse */
export function kraftsensor(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(
    netz(bs, "kraft-gehaeuse", () => [rundQuader(0.05, 0.028, 0.035, 0.006, 3).translate(0, -0.022, 0)], ms.blech(0x2f5d8a)),
    netz(bs, "kraft-zapfen", () => [walze(0.0045, 0.008, 12).translate(0, -0.006, -0.008), rundQuader(0.014, 0.014, 0.014, 0.003, 1).translate(0, 0, -0.01), walze(0.0022, 0.008, 8).translate(0, -0.038, 0)], ms.chrom),
    netz(bs, "kraft-tuelle", () => [entlangX(walze(0.0042, 0.009, 12)).translate(-0.028, -0.022, 0)], ms.kunststoffSchwarz),
    schrauben(bs, "pd-kraft", [[-0.018, -0.022, 0.0175], [0.018, -0.022, 0.0175]], 0.0024),
  );
  return g;
}

/** Aufhängung am Ende des Querarms: Klemmstück mit Rändelschraube, das bis in die Ebene der Feder (z = 0) reicht. Ursprung in der Feder-Achse */
export function aufhaenger(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(
    netz(bs, "haengeklemme", () => [rundQuader(0.012, 0.013, 0.019, 0.003, 2).translate(0, 0.0005, -0.0065)], ms.alu),
    netz(bs, "haengeschraube", () => [walze(0.0018, 0.006, 8).translate(0, 0.0095, -0.01), raendel(0.0048, 0.0045, 12).translate(0, 0.012, -0.01)], ms.messing),
  );
  return g;
}

/** Erregermotor auf dem Querarm: Motortopf, Getriebe, Welle zur Exzenterscheibe, Klemmung am Arm. Ursprung wie der Querarm (Feder-Achse) */
export function erregerMotor(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group(), seg = bs.seg(28, 18);
  g.add(
    netz(bs, "motor-topf", () => [entlangX(drehkoerper([[0, -0.024], [0.019, -0.024], [0.022, -0.021], [0.022, 0.024], [0, 0.024]], seg)).translate(-0.053, 0.031, -0.018)], ms.blech(0x3b4252)),
    netz(bs, "motor-getriebe", () => [rundQuader(0.038, 0.044, 0.028, 0.005, 2).translate(-0.011, 0.028, -0.016), rundQuader(0.03, 0.008, 0.022, 0.002, 1).translate(-0.045, 0.008, -0.012)], ms.alu),
    netz(bs, "motor-welle", () => [entlangZ(walze(0.0032, 0.018, 10)).translate(0, 0.022, 0.006), entlangZ(walze(0.0075, 0.004, 18)).translate(0, 0.022, -0.001)], ms.chrom),
    netz(bs, "motor-kappe", () => [entlangX(walze(0.0185, 0.007, seg)).translate(-0.08, 0.031, -0.018), rundQuader(0.034, 0.016, 0.026, 0.004, 1).translate(-0.045, -0.001, -0.012)], ms.kunststoffSchwarz),
    schrauben(bs, "pd-motor", [[-0.024, 0.044, -0.002], [-0.024, 0.012, -0.002], [0.002, 0.044, -0.002]], 0.0026),
    // Lagerbock der Umlenkrolle
    netz(bs, "rollenbock", () => [rundQuader(0.006, 0.018, 0.003, 0.001, 1).translate(0, 0.008, -0.003), entlangZ(walze(0.0016, 0.012, 8)).translate(0, 0.012, 0.002)], ms.alu),
  );
  return g;
}

/** Bemalte Frontplatte ohne Schrift: beim Generator Strichskala um den Drehknopf und Sinuszeichen, beim Interface gerahmte Eingangsfelder */
function frontbild(bs: Bausatz, gen: boolean, breite: number, hoehe: number): Mesh {
  const px = 6000; // Bildpunkte je m
  const map = bs.textur(`pd:front:${gen}`, () => {
    const c = document.createElement("canvas"); c.width = Math.round(breite * px); c.height = Math.round(hoehe * px);
    const g = c.getContext("2d")!;
    const X = (x: number) => (x + breite / 2) * px, Y = (y: number) => c.height / 2 - (y - 0.0275) * px;
    g.strokeStyle = g.fillStyle = "#1b2230"; g.lineCap = "round";
    if (gen) {
      for (let i = 0; i <= 10; i++) {
        const w = ((225 - 27 * i) * Math.PI) / 180, lang = i % 5 === 0;
        const r0 = 0.0188, r1 = lang ? 0.0232 : 0.0216;
        g.lineWidth = (lang ? 0.0012 : 0.0008) * px;
        g.beginPath(); g.moveTo(X(-0.038 + r0 * Math.cos(w)), Y(0.027 + r0 * Math.sin(w))); g.lineTo(X(-0.038 + r1 * Math.cos(w)), Y(0.027 + r1 * Math.sin(w))); g.stroke();
      }
      g.lineWidth = 0.0007 * px; g.strokeRect(X(-0.011), Y(0.047), 0.028 * px, 0.017 * px);
      g.lineWidth = 0.0013 * px; g.beginPath();
      for (let i = 0; i <= 32; i++) { const x = -0.007 + (0.02 * i) / 32, y = 0.0385 + 0.0055 * Math.sin((2 * Math.PI * i) / 32); if (i) g.lineTo(X(x), Y(y)); else g.moveTo(X(x), Y(y)); }
      g.stroke();
    } else {
      g.lineWidth = 0.0009 * px;
      for (const x of [-0.028, 0.012, 0.036]) g.strokeRect(X(x - 0.01), Y(0.038), 0.02 * px, 0.029 * px);
      // drittes Feld: Steckbuchse für digitale Sensoren
      g.fillRect(X(-0.035), Y(0.027), 0.014 * px, 0.008 * px);
      g.fillStyle = "#c9a24a"; for (let i = 0; i < 5; i++) g.fillRect(X(-0.0335 + 0.0025 * i), Y(0.0245), 0.001 * px, 0.003 * px);
    }
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    return t;
  });
  const mat = bs.material(`pd:front:${gen}`, () => new MeshStandardMaterial({ map, transparent: true, roughness: 0.6, depthWrite: false }));
  return new Mesh(bs.geometrie(`pd:front:${gen}`, () => new PlaneGeometry(breite, hoehe).translate(0, 0.0275, 0)), mat);
}

/** Gerät auf dem Tisch (Messinterface oder Frequenzgenerator) mit zwei Buchsen. `buchsen`: Mündungen in Koordinaten der Gruppe */
export function tischgeraet(bs: Bausatz, art: "interface" | "generator", farben: readonly [IsolierFarbe, IsolierFarbe]): { gruppe: Group; buchsen: [Vector3, Vector3] } {
  const gen = art === "generator", breite = gen ? 0.15 : 0.11;
  const { gruppe, vorn } = gehaeuse(bs, { breite, hoehe: 0.055, tiefe: 0.07, farbe: gen ? 0x55606e : 0x2f5d8a, schlitze: false });
  const bild = frontbild(bs, gen, breite - 0.012, 0.045);
  bild.position.z = vorn + 0.0002;
  gruppe.add(bild);
  const buchsen = farben.map((f, i) => {
    const b = buchse(bs, f);
    b.position.set((gen ? 0.033 : 0.012) + 0.024 * i, 0.022, vorn);
    gruppe.add(b);
    return new Vector3(b.position.x, b.position.y, vorn + 0.0066);
  }) as [Vector3, Vector3];
  if (gen) {
    const knopf = drehknopf(bs, 0.013);
    knopf.position.set(-0.038, 0.027, vorn);
    const schalter = kippschalter(bs, 0.009);
    schalter.gruppe.position.set(0.003, 0.018, vorn);
    gruppe.add(knopf, schalter.gruppe);
  } else {
    const leuchte = new Mesh(bs.geometrie("pd:leuchte", () => walze(0.0028, 0.002, 14).rotateX(Math.PI / 2)),
      bs.material("pd:leuchte", () => new MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.9, roughness: 0.3 })));
    leuchte.position.set(-0.028, 0.045, vorn + 0.001);
    gruppe.add(leuchte);
  }
  return { gruppe, buchsen };
}

/** Kleiner offener Haken aus Federdraht, quer zu den Ösen. Ursprung in der Bogenmitte, Ansatz oben */
export function haken(bs: Bausatz, r: number, material: Material): Mesh {
  return new Mesh(bs.geometrie("pd:haken", () => new TorusGeometry(0.003, r, 6, 20, Math.PI * 1.55).rotateZ(Math.PI / 2).rotateY(Math.PI / 2)), material);
}

/** Kabel als glatter Schlauch mit Steckern, dessen Verlauf sich mit der Höhe des Querarms ändern darf: neu gebaut wird nur bei geänderten Punkten */
export function leitung(bs: Bausatz, farbe: IsolierFarbe, boden: number, steckerAmEnde: boolean): { gruppe: Group; setze(punkte: readonly Vector3[]): void; dispose(): void } {
  const gruppe = new Group();
  const mesh = new Mesh(new BufferGeometry(), materialSatz(bs).isolierung(isolierfarbe(farbe)));
  gruppe.add(mesh);
  const st = steckerAmEnde ? stecker(bs, farbe) : null;
  if (st) gruppe.add(st);
  let alt = "";
  const setze = (punkte: readonly Vector3[]) => {
    const k = punkte.map((p) => p.toArray().map((w) => w.toFixed(4)).join(",")).join(";");
    if (k === alt) return;
    alt = k;
    // die Kurve kann nach unten ausschwingen: auf Tischhöhe halten
    const glatt = new CatmullRomCurve3([...punkte], false, "centripetal").getSpacedPoints(64);
    for (const p of glatt) p.y = Math.max(p.y, boden);
    mesh.geometry.dispose();
    mesh.geometry = new TubeGeometry(new CatmullRomCurve3(glatt, false, "centripetal"), bs.seg(64, 32), 0.0022, 6, false);
    if (st) {
      const ende = punkte[punkte.length - 1]!;
      st.position.copy(ende).add(new Vector3(0, 0, 0.019));
      st.rotation.y = Math.PI;
    }
  };
  return { gruppe, setze, dispose: () => mesh.geometry.dispose() };
}

/** Maßstab (Teile ohne Striche und Zahlen): Körper, Endkappen, Halteklemme auf dem Querstab. Ursprung in der Skalenmitte */
export function massstabKoerper(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(
    netz(bs, "lineal", () => [rundQuader(0.028, 0.17, 0.003, 0.001, 1)], bs.material("pd:lineal", () => new MeshStandardMaterial({ color: 0xe9e3cc, roughness: 0.62 }))),
    netz(bs, "lineal-kappen", () => [-1, 1].map((s) => rundQuader(0.031, 0.007, 0.0052, 0.0016, 1).translate(0, s * 0.088, 0)), ms.messing),
    netz(bs, "lineal-klemme", () => [rundQuader(0.022, 0.018, 0.012, 0.003, 2).translate(0, -0.07, -0.0075)], ms.guss),
  );
  return g;
}
