import * as THREE from "three";
import { MAX_LINES, mergeSegments, TURTLE_COLOURS, type TurtleSeg } from "../../../course/universes/turtle";
import { FARBE } from "../welt";

/**
 * Eigene Linien und Zielfigur. Beide sind Instanzen: Auch 400 Linien eines Fraktals kosten nur zwei Zeichenaufrufe (Strecken und runde
 * Gelenke). Verdeckt die Schildkröte eine Linie, scheint sie durch den Panzer hindurch (`durch`), der Reiter bleibt davon frei.
 */
export const farbeVon = (name?: string): string => TURTLE_COLOURS[name ?? "black"] ?? TURTLE_COLOURS.black;
/** Reihenfolge: Welt und Schildkröte 0, Zielspur (jeweils mit ihrem Durchschein), durchscheinende Linien, eigene Linien (sie selbst verdecken nichts Durchscheinendes), Reiter und Pinsel */
export const REIHE = { spur: 1, durch: 5, linien: 6, reiter: 10 };
/** So deutlich scheinen verdeckte Linien durch den Panzer */
export const SCHEIN = 0.8;

const PLATZ = MAX_LINES + 8;
/** Querschnitt der Farbwulst: Abstand von der Mitte, Höhe, Helligkeit (der Rand ist dunkel und hebt die Linie vom Sand ab) */
const PROFIL: [number, number, number][] = [[0.5, 0, 0.42], [0.47, 0.13, 0.5], [0.38, 0.25, 0.95], [0.2, 0.34, 1.08], [0, 0.37, 1.12]];

function mitFarben(ecken: number[], hell: number[], index: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(ecken, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(hell.flatMap((v) => [v, v, v]), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** Strecke der Länge 1 längs z */
function wulst(): THREE.BufferGeometry {
  const quer = [...PROFIL, ...PROFIL.slice(0, -1).reverse().map(([x, y, h]) => [-x, y, h] as [number, number, number])];
  const [ecken, hell, index]: number[][] = [[], [], []];
  for (const z of [-0.5, 0.5]) for (const [x, y, h] of quer) { ecken.push(x, y, z); hell.push(h); }
  const n = quer.length;
  for (let i = 0; i < n - 1; i++) index.push(i, i + 1, n + i, i + 1, n + i + 1, n + i);
  return mitFarben(ecken, hell, index);
}
/** Rundes Gelenk mit demselben Querschnitt: Enden und Ecken */
function gelenk(rund = 14): THREE.BufferGeometry {
  const [ecken, hell, index]: number[][] = [[], [], []];
  for (const [r, y, h] of PROFIL) for (let i = 0; i < rund; i++) { const w = (i / rund) * Math.PI * 2; ecken.push(Math.cos(w) * r, y, Math.sin(w) * r); hell.push(h); }
  for (let k = 0; k < PROFIL.length - 1; k++) for (let i = 0; i < rund; i++) { const j = (i + 1) % rund, a = k * rund, b = a + rund; index.push(a + i, b + i, a + j, a + j, b + i, b + j); }
  return mitFarben(ecken, hell, index);
}

const [M, Q, P, S, C, OBEN] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color(), new THREE.Vector3(0, 1, 0)];
const lage = (x: number, y: number, z: number, drehung: number, breite: number, hoch: number, lang: number) =>
  M.compose(P.set(x, y, z), Q.setFromAxisAngle(OBEN, drehung), S.set(breite, hoch, lang));

/** Zeichnet nur, was vor der Instanz verdeckt ist: halb durchsichtig, aber in der Liste der festen Teile (vor dem Reiter) */
const durchscheinend = (m: THREE.Material, deckkraft: number) =>
  Object.assign(m, { opacity: deckkraft, depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });

/** Zwilling mit denselben Instanzen und anderem Material */
function zwilling(von: THREE.InstancedMesh, mat: THREE.Material): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(von.geometry, mat, 1);
  m.instanceMatrix = von.instanceMatrix;
  m.instanceColor = von.instanceColor;
  m.frustumCulled = false;
  m.renderOrder = REIHE.durch;
  return m;
}
const instanzen = (geo: THREE.BufferGeometry, mat: THREE.Material, zahl: number) => {
  const m = new THREE.InstancedMesh(geo, mat, zahl);
  m.frustumCulled = false;
  m.count = 0;
  for (let i = 0; i < zahl; i++) m.setColorAt(i, C.set("#ffffff"));
  return m;
};

export class Linien {
  readonly gruppe = new THREE.Group();
  /** Breite in Schritten */
  breite = 2.6;
  private readonly stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
  private readonly strecken = instanzen(wulst(), this.stoff, PLATZ);
  private readonly gelenke = instanzen(gelenk(), this.stoff, PLATZ * 2);
  private readonly durch: THREE.InstancedMesh[];
  private liste: TurtleSeg[] = [];

  constructor() {
    const schein = durchscheinend(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), SCHEIN);
    this.durch = [this.strecken, this.gelenke].map((m) => zwilling(m, schein));
    for (const m of [this.strecken, this.gelenke]) { m.castShadow = m.receiveShadow = true; m.renderOrder = REIHE.linien; }
    this.gruppe.add(this.strecken, this.gelenke, ...this.durch);
  }
  private eine(i: number, s: TurtleSeg): void {
    const { breite } = this;
    const [dx, dz] = [s.x2 - s.x1, s.y1 - s.y2];
    // Jede neue Linie liegt einen Hauch höher: Kreuzungen flimmern nicht, die jüngste liegt oben.
    const y = 0.01 * breite + i * 0.0012 * breite;
    this.strecken.setMatrixAt(i, lage((s.x1 + s.x2) / 2, y, -(s.y1 + s.y2) / 2, Math.atan2(dx, dz), breite, breite, Math.max(1e-4, Math.hypot(dx, dz))));
    this.gelenke.setMatrixAt(2 * i, lage(s.x1, y, -s.y1, 0, breite, breite, breite));
    this.gelenke.setMatrixAt(2 * i + 1, lage(s.x2, y, -s.y2, 0, breite, breite, breite));
    C.set(farbeVon(s.colour));
    this.strecken.setColorAt(i, C);
    this.gelenke.setColorAt(2 * i, C);
    this.gelenke.setColorAt(2 * i + 1, C);
  }
  private zaehle(n: number): void {
    this.strecken.count = this.durch[0].count = n;
    this.gelenke.count = this.durch[1].count = n * 2;
    for (const m of [this.strecken, this.gelenke]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; m.visible = n > 0; }
    for (const m of this.durch) m.visible = n > 0;
  }
  setze(liste: TurtleSeg[]): void {
    this.liste = liste.slice(0, PLATZ);
    this.liste.forEach((s, i) => this.eine(i, s));
    this.zaehle(this.liste.length);
  }
  /** Die letzte Linie wächst gerade und endet bei (x, y), also an der Pinselspitze. */
  wachse(x: number, y: number): void {
    const i = this.liste.length - 1;
    if (i < 0) return;
    this.eine(i, { ...this.liste[i], x2: x, y2: y });
    this.zaehle(i + 1);
  }
}

/** Zielfigur: feine gestrichelte Spur mit hellem Saum. Jede Strecke beginnt und endet mit einem ganzen Strich, damit die Ecken klar sind. */
export class Zielspur {
  readonly gruppe = new THREE.Group();
  private readonly strecken: TurtleSeg[];
  private netze: THREE.InstancedMesh[] = [];
  private dp = 1;
  private dunkel = false;
  private readonly form: THREE.BufferGeometry;
  private readonly stoff = new THREE.MeshBasicMaterial({ toneMapped: false });
  private readonly schein = durchscheinend(new THREE.MeshBasicMaterial({ toneMapped: false }), SCHEIN);

  constructor(ziel: TurtleSeg[], private readonly bunt: boolean) {
    // Doppelt gezogene Seiten zusammenfassen, sonst füllen sich ihre Lücken gegenseitig
    this.strecken = mergeSegments(ziel, bunt);
    const s = new THREE.Shape();
    s.absarc(0, 0.32, 0.18, 0, Math.PI, false);
    s.absarc(0, -0.32, 0.18, Math.PI, Math.PI * 2, false);
    this.form = new THREE.ShapeGeometry(s, 5);
    this.form.rotateX(-Math.PI / 2);
    this.form.scale(1 / 0.36, 1, 1);
  }
  /** `dp`: Schritte je Entwurfspunkt; abends sind die Striche dunkler, der helle Saum bleibt */
  baue(dp = this.dp, abend = this.dunkel): void {
    [this.dp, this.dunkel] = [dp, abend];
    this.raeume();
    const [breit, luecke, takt] = [3.4 * dp, 5.5 * dp, 14.5 * dp];
    const striche: { x: number; z: number; w: number; l: number; breit: number; farbe: string }[] = [];
    for (const s of this.strecken) {
      const [dx, dy] = [s.x2 - s.x1, s.y2 - s.y1];
      const lang = Math.hypot(dx, dy);
      const n = Math.max(1, Math.round((lang + luecke) / takt));
      // Sehr kurze Stufen (Handy): ein Strich mit Luft an beiden Enden, sonst entstünde eine durchgezogene Linie
      const l = n === 1 && lang < takt ? lang * 0.66 : (lang + luecke) / n - luecke;
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0.5 : (i * (l + luecke) + l / 2) / lang;
        striche.push({ x: s.x1 + dx * t, z: -(s.y1 + dy * t), w: Math.atan2(dx, -dy), l, breit: Math.min(breit, l * 0.45), farbe: this.bunt ? farbeVon(s.colour) : abend ? "#5b2c10" : "#8a4f24" });
      }
    }
    if (!striche.length) return;
    const saumBreit = (l: number) => Math.min(3.2 * dp, l * 0.4);
    const saum = instanzen(this.form, this.stoff, striche.length);
    const kern = instanzen(this.form, this.stoff, striche.length);
    striche.forEach((k, i) => {
      saum.setMatrixAt(i, lage(k.x, 0.12 * dp, k.z, k.w, k.breit + saumBreit(k.l), 1, k.l + saumBreit(k.l)));
      saum.setColorAt(i, C.set(FARBE.segel));
      kern.setMatrixAt(i, lage(k.x, 0.2 * dp, k.z, k.w, k.breit, 1, k.l));
      kern.setColorAt(i, C.set(k.farbe));
    });
    saum.count = kern.count = striche.length;
    // Auch unter der Schildkröte bleibt die Spur samt hellem Saum lesbar: Dort liegt oft der Anfang der Figur. Erst der Saum, dann der
    // Kern, sonst übermalt der durchscheinende Saum den Kern.
    this.netze = [saum, kern].flatMap((netz, i) => {
      const durch = zwilling(netz, this.schein);
      durch.count = striche.length;
      netz.renderOrder = REIHE.spur + 2 * i;
      durch.renderOrder = netz.renderOrder + 1;
      return [netz, durch];
    });
    this.gruppe.add(...this.netze);
  }
  private raeume(): void {
    for (const n of this.netze) { n.removeFromParent(); n.dispose(); }
    this.netze = [];
  }
  dispose(): void {
    this.raeume();
    this.form.dispose();
    this.stoff.dispose();
    this.schein.dispose();
  }
}
