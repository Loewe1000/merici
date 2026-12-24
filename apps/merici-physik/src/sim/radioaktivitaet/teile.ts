// Bauteile für „Radioaktivität messen“: Zählrohr, Präparat, Messschiene, Bleibehälter, Greifzange, Elektromagnet, Generator, Vakuumkammer, Zählgeräte.
// Nur Gestalt, keine Physik. Feste Teile werden je Werkstoff zusammengefasst (sammler). Maße in Metern, y nach oben.
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CurvePath, CylinderGeometry, DoubleSide, Group, LineCurve3, Mesh, MeshStandardMaterial,
  QuadraticBezierCurve3, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
} from "three";
import { drehkoerper, rundQuader, type Bausatz, type Profil } from "../ui/bausatz";
import { raendel } from "../ui/laborteile";
import { isolierfarbe, koernung, materialSatz } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import { ring, sammler, type Kleinteil, type Sammler } from "../ui/optikteile";

const Q = Math.PI / 2;

export function werkstoffe(bs: Bausatz) {
  const ms = materialSatz(bs);
  const eigen = (name: string, color: number, metalness: number, roughness: number, extra: Partial<MeshStandardMaterial> = {}) =>
    bs.material(`ra-${name}`, () => koernung(Object.assign(new MeshStandardMaterial({ color, metalness, roughness }), extra), { rau: 0.1 }));
  return {
    ms,
    blei: bs.material("ra-blei", () => koernung(new MeshStandardMaterial({ color: 0x666c76, metalness: 0.6, roughness: 0.52 }), { groesse: 0.006, rau: 0.22, ton: 0.13 })),
    stahl: eigen("stahl", 0xb9bfc7, 0.92, 0.33),
    glimmer: eigen("glimmer", 0xc7a283, 0.35, 0.18),
    silizium: eigen("silizium", 0x8b93a7, 0.9, 0.2),
    matt: eigen("matt", 0x8f969f, 0.7, 0.55),
    schlauch: eigen("schlauch", 0x3b4048, 0, 0.7),
    lack: ms.blech(0x9a2a22),
    rot: ms.isolierung(0xb91c1c),
    glas: bs.material("ra-glas", () => new MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.14, roughness: 0.08, depthWrite: false, envMapIntensity: 0.6, side: DoubleSide })),
    wasser: bs.material("ra-wasser", () => new MeshStandardMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false })),
    organisch: bs.material("ra-organisch", () => new MeshStandardMaterial({ color: 0xe8c96a, transparent: true, opacity: 0.68, roughness: 0.1, depthWrite: false })),
  };
}
export type Stoffe = ReturnType<typeof werkstoffe>;

/** Zylinder entlang x oder z */
const zylX = (r: number, l: number, seg = 24) => new CylinderGeometry(r, r, l, seg).rotateZ(Q);
const zylZ = (r: number, l: number, seg = 24) => new CylinderGeometry(r, r, l, seg).rotateX(Q);
const zyl = (r: number, l: number, seg = 24) => new CylinderGeometry(r, r, l, seg);
const block = (b: number, h: number, t: number, r = 0.0016) => rundQuader(b, h, t, r, 1);
/** Drehteil mit Achse +x, Höhe des Profils = x */
const drehX = (p: Profil, seg = 28) => drehkoerper(p, seg).rotateZ(-Q);
const kurveRohr = (p: Vector3[], r: number, seg = 40) => new TubeGeometry(new CatmullRomCurve3(p, false, "centripetal"), seg, r, 8, false);

/** eine zusammengefasste Baugruppe: `bau` legt Teile in den Sammler; gleiche Namen teilen die Geometrie */
export function baugruppe(bs: Bausatz, name: string, bau: (s: Sammler) => void): Group {
  const merker: Kleinteil[] = [];
  const s = sammler(bs, `ra-${name}`, merker);
  bau(s);
  return s.fertig(new Group());
}

/** Leitungsweg: gerade Stücke mit weit ausgerundeten Ecken (kein Überschwingen, keine Haken); `r` = Länge der Ausrundung */
function rundweg(p: Vector3[], r: number): CurvePath<Vector3> {
  const weg = new CurvePath<Vector3>();
  let von = p[0]!;
  for (let i = 1; i < p.length - 1; i++) {
    const ecke = p[i]!, vor = p[i - 1]!, nach = p[i + 1]!;
    // am ersten und letzten Punkt darf die Ausrundung das ganze Stück nutzen, dazwischen die Hälfte
    const d = Math.min(r, ecke.distanceTo(vor) * (i === 1 ? 0.8 : 0.5), ecke.distanceTo(nach) * (i === p.length - 2 ? 0.8 : 0.5));
    const a = ecke.clone().lerp(vor, d / ecke.distanceTo(vor)), b = ecke.clone().lerp(nach, d / ecke.distanceTo(nach));
    weg.add(new LineCurve3(von, a));
    weg.add(new QuadraticBezierCurve3(a, ecke, b));
    von = b;
  }
  weg.add(new LineCurve3(von, p[p.length - 1]!));
  return weg;
}

/** Leitung, deren Weg sich mit dem Zustand ändern darf: neu gebaut nur, wenn sich `schluessel` ändert */
export function zug(mat: MeshStandardMaterial, r: number, beiEntsorgen: (f: () => void) => void) {
  const mesh = new Mesh(new BufferGeometry(), mat);
  let alt = "";
  beiEntsorgen(() => mesh.geometry.dispose());
  return {
    mesh,
    setze(schluessel: string, punkte: () => Vector3[]) {
      if (schluessel === alt) return;
      alt = schluessel;
      mesh.geometry.dispose();
      mesh.geometry = new TubeGeometry(rundweg(punkte(), 0.06), 160, r, 8, false);
    },
  };
}

// ---------------------------------------------------------------- Zählrohr und Präparat

/** Geiger-Müller-Zählrohr, liegend: Glimmerfenster bei x = 0 (zeigt nach −x), Rohr bis 0,088, Sockel bis 0,118, Koaxstecker bis 0,132 */
export function zaehlrohr(bs: Bausatz, w: Stoffe, hoehe: number): Group {
  return baugruppe(bs, `rohr:${hoehe}`, (s) => {
    const { ms } = w, at = [0, hoehe, 0] as const;
    s.teil(w.stahl, drehX([[0.0178, 0.008], [0.018, 0.01], [0.018, 0.086], [0.0172, 0.088]]), at);
    // Schutzring mit offenem Fenster
    s.teil(ms.kunststoffSchwarz, drehX([[0.0138, 0.003], [0.0138, 0.0004], [0.0146, 0], [0.0188, 0], [0.0196, 0.001], [0.0196, 0.0085], [0.0178, 0.0095]]), at);
    s.teil(w.glimmer, zylX(0.0139, 0.0006), [0.0028, hoehe, 0]);
    for (const x of [0.016, 0.082]) s.teil(ms.messing, drehX([[0.018, x], [0.0184, x + 0.0005], [0.0184, x + 0.0025], [0.018, x + 0.003]]), at);
    // Sockel mit Griffrillen und Koaxbuchse
    s.teil(ms.kunststoffSchwarz, drehX([[0.0188, 0.086], [0.0205, 0.088], [0.0205, 0.095], [0.0192, 0.096], [0.0192, 0.099], [0.0205, 0.1], [0.0205, 0.104], [0.0192, 0.105], [0.0192, 0.108], [0.0205, 0.109], [0.0205, 0.115], [0.018, 0.118], [0, 0.118]]), at);
    s.teil(ms.chrom, drehX([[0.0075, 0.117], [0.0075, 0.123], [0.0062, 0.124], [0.0062, 0.128], [0, 0.128]], 20), at);
    s.teil(ms.gummi, drehX([[0.0052, 0.127], [0.0035, 0.137], [0, 0.137]], 14), at);
  });
}

/** Klemmring mit Stiel unter dem liegenden Zählrohr (Stiel bei x = 0,075), von `unten` an */
export function rohrStiel(bs: Bausatz, w: Stoffe, hoehe: number, unten: number, name: string, fuss: (s: Sammler) => void): Group {
  return baugruppe(bs, `rohrstiel:${name}`, (s) => {
    const { ms } = w, x = 0.075;
    s.teil(ms.kunststoffSchwarz, ring(0.0181, 0.0222, 0.012, 32), [x, hoehe, 0], [0, 0, Q]);
    s.teil(ms.kunststoffSchwarz, block(0.012, 0.009, 0.012), [x, hoehe - 0.0245, 0]);
    s.teil(ms.chrom, zylZ(0.0018, 0.008, 10), [x, hoehe - 0.0245, -0.009]);
    s.teil(ms.kunststoffSchwarz, raendel(0.0048, 0.004, 14).rotateX(-Q), [x, hoehe - 0.0245, -0.012]);
    s.teil(ms.chrom, zyl(0.0042, hoehe - 0.028 - unten, 16), [x, (hoehe - 0.028 + unten) / 2, 0]);
    fuss(s);
  });
}

/** Reiter auf der Schiene: Fuß bis knapp an das Maßband (z ≤ 0,012), Klemmschraube hinten */
export function reiterFuss(s: Sammler, w: Stoffe, x: number, laenge = 0.026) {
  const { ms } = w;
  s.teil(ms.alu, block(laenge, 0.011, 0.035, 0.002), [x, 0.0175, -0.0058]);
  s.teil(ms.kunststoffSchwarz, zyl(0.0075, 0.005, 20), [x, 0.025, 0]);
  s.teil(ms.chrom, zylZ(0.0028, 0.01, 10), [x, 0.0175, -0.027]);
  s.teil(ms.kunststoffSchwarz, raendel(0.007, 0.006, 16).rotateX(-Q), [x, 0.0175, -0.03]);
}

/** Präparatstift in der Bleihülse auf Stiel: Öffnung bei (0, H, 0) nach +x, Stiel bei x = −0,02 */
export function praeparatTeile(bs: Bausatz, w: Stoffe, H: number, aufSchiene: boolean): Group {
  return baugruppe(bs, `praeparat:${aufSchiene}`, (s) => {
    const { ms } = w;
    s.teil(w.blei, drehX([[0, -0.04], [0.0145, -0.04], [0.016, -0.0385], [0.016, -0.002], [0.014, 0], [0.0055, 0], [0.0045, -0.004], [0, -0.004]]), [0, H, 0]);
    s.teil(ms.kunststoffSchwarz, zylX(0.0044, 0.0006, 20), [-0.0036, H, 0]);
    // Schaft des Stifts mit Rändelgriff
    s.teil(ms.chrom, zylX(0.004, 0.016, 16), [-0.047, H, 0]);
    s.teil(ms.messing, raendel(0.0068, 0.011, 20).rotateZ(Q), [-0.054, H, 0]);
    // Schelle um die Hülse, Stiel
    s.teil(ms.alu, ring(0.016, 0.0185, 0.008, 32), [-0.02, H, 0], [0, 0, Q]);
    s.teil(ms.alu, block(0.009, 0.008, 0.011), [-0.02, H - 0.021, 0]);
    const unten = aufSchiene ? 0.026 : 0.012;
    s.teil(ms.chrom, zyl(0.0042, H - 0.024 - unten, 16), [-0.02, (H - 0.024 + unten) / 2, 0]);
    if (aufSchiene) reiterFuss(s, w, -0.02, 0.022);
    else s.teil(ms.guss, drehkoerper([[0.022, 0], [0.023, 0.002], [0.023, 0.006], [0.02, 0.009], [0.008, 0.011], [0.0065, 0.016], [0, 0.016]], 28), [-0.02, 0, 0]);
  });
}

// ---------------------------------------------------------------- Schiene, Behälter, Zange

/** Alu-Messschiene, Oberseite bei y = 0,012, x von −0,2 bis 0,22; vorn eine Leiste, auf der das Maßband liegt */
export function schiene(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "schiene", (s) => {
    const { ms } = w;
    s.teil(ms.alu, block(0.42, 0.008, 0.035, 0.0014), [0.01, 0.008, -0.0058]);
    s.teil(ms.alu, block(0.42, 0.004, 0.028, 0.001), [0.01, 0.0099, 0.0255]);
    for (const z of [-0.017, 0.006]) s.teil(ms.kunststoffSchwarz, new BoxGeometry(0.418, 0.0004, 0.0024), [0.01, 0.0121, z]);
    for (const x of [-0.206, 0.226]) {
      s.teil(ms.kunststoffSchwarz, block(0.014, 0.013, 0.068, 0.003), [x, 0.0065, 0.008]);
      for (const z of [-0.006, 0.027]) s.teil(ms.chrom, zyl(0.0032, 0.0012, 14), [x, 0.0134, z]);
    }
  });
}

/** Warnzeichen (gelb, schwarzes Strahlenzeichen) als gebogenes Etikett */
function warnzeichen(bs: Bausatz, r: number, h: number): Mesh {
  const mat = bs.material("ra-warn", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f2c200"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = g.fillStyle = "#151515"; g.lineWidth = 6; g.strokeRect(5, 5, 118, 118);
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
      g.beginPath(); g.arc(64, 64, 46, a - 0.52, a + 0.52); g.arc(64, 64, 15, a + 0.52, a - 0.52, true); g.fill();
    }
    g.beginPath(); g.arc(64, 64, 9, 0, 2 * Math.PI); g.fill();
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    return new MeshStandardMaterial({ map: t, roughness: 0.55 });
  });
  const bogen = h / r;
  return new Mesh(bs.geometrie(`ra-warn:${r}:${h}`, () => new CylinderGeometry(r, r, h, 14, 1, true, -bogen / 2, bogen)), mat);
}

/** Bleibehälter mit dickwandigem Topf und Deckel mit Knauf, Ursprung am Boden */
export function behaelter(bs: Bausatz, w: Stoffe): Group {
  const g = baugruppe(bs, "behaelter", (s) => {
    const { ms } = w;
    s.teil(w.blei, drehkoerper([[0.029, 0], [0.031, 0.002], [0.031, 0.046], [0.0295, 0.048], [0.024, 0.048]], 36));
    s.teil(ms.kunststoffSchwarz, zyl(0.0295, 0.0016, 36), [0, 0.0488, 0]);
    s.teil(w.blei, drehkoerper([[0.0325, 0.0495], [0.033, 0.051], [0.033, 0.058], [0.03, 0.0615], [0.012, 0.0635], [0, 0.0635]], 36));
    s.teil(ms.messing, drehkoerper([[0.0045, 0.063], [0.0045, 0.068], [0.009, 0.07], [0.009, 0.0745], [0.0065, 0.077], [0, 0.077]], 20));
  });
  const z = warnzeichen(bs, 0.0313, 0.028);
  z.position.y = 0.025;
  g.add(z);
  return g;
}

/** Greifzange für Präparate: zwei gekreuzte Stahlschenkel mit Niet, gebogene Backen (+x), Ringgriffe mit rotem Überzug (−x); liegt flach */
export function zange(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "zange", (s) => {
    const { ms } = w;
    for (const q of [-1, 1]) {
      const y = 0.0042 + q * 0.0011;
      const p = (x: number, z: number) => new Vector3(x, y, q * z);
      s.teil(ms.chrom, kurveRohr([p(-0.05, 0.016), p(-0.02, 0.009), p(0.022, 0), p(0.05, -0.008), p(0.072, -0.008), p(0.082, -0.0016)], 0.0022, 40));
      s.teil(w.rot, new TorusGeometry(0.0105, 0.0032, 8, 24).rotateX(Q).scale(1.25, 1, 1), [-0.062, 0.0042, q * 0.0175]);
      s.teil(w.rot, kurveRohr([p(-0.05, 0.016), p(-0.038, 0.0132), p(-0.026, 0.0104)], 0.0034, 8));
      s.teil(ms.chrom, block(0.008, 0.005, 0.0024, 0.001), [0.082, 0.0042, q * 0.0017]);
    }
    s.teil(ms.messing, zyl(0.0038, 0.0078, 18), [0.022, 0.0042, 0]);
    s.teil(ms.chrom, zyl(0.0014, 0.0086, 10), [0.022, 0.0043, 0]);
  });
}

// ---------------------------------------------------------------- Zählgeräte

export interface Geraet { gruppe: Group; anzeige: ReturnType<typeof digitalGeraet>["anzeige"] }
/** Koaxbuchse an der Rückwand (System des Geräts) */
export const EINGANG = new Vector3(-0.03, 0.022, -0.052);

/** Zählgerät, Stoppuhr oder Vielkanalanalysator: Anzeige vorn, Tasten darunter; `eingang`: Koaxbuchse hinten mit Stecker */
export function geraet(bs: Bausatz, w: Stoffe, name: string, art: "zaehler" | "uhr" | "mca"): Geraet {
  const d = digitalGeraet(bs, name, 0.13, { buchsen: false });
  d.gruppe.add(baugruppe(bs, `tasten:${art}`, (s) => {
    const { ms } = w, v = 0.0331, y = 0.0164;
    const xs = art === "uhr" ? [] : art === "zaehler" ? [-0.028, -0.008, 0.012] : [-0.028, -0.01];
    xs.forEach((x, i) => {
      s.teil(ms.chrom, ring(0.0052, 0.0068, 0.0018, 20), [x, y, v + 0.0006], [Q, 0, 0]);
      s.teil(i === 0 ? w.rot : ms.kunststoffGrau, zylZ(0.0049, 0.004, 20), [x, y, v + 0.0016]);
    });
    if (art === "mca") {
      // großes Stellrad für die Markierung
      s.teil(ms.kunststoffSchwarz, raendel(0.0105, 0.008, 28).rotateX(Q), [0.017, y + 0.001, v]);
      s.teil(ms.alu, zylZ(0.0072, 0.0012, 24), [0.017, y + 0.001, v + 0.0086]);
    }
    if (art !== "uhr") {
      const [x, ey] = [EINGANG.x, EINGANG.y];
      s.teil(ms.chrom, zylZ(0.0068, 0.008, 18), [x, ey, -0.0364]);
      s.teil(ms.kunststoffSchwarz, zylZ(0.0058, 0.012, 16), [x, ey, -0.046]);
    }
  }));
  return { gruppe: d.gruppe, anzeige: d.anzeige };
}

// ---------------------------------------------------------------- Elektromagnet

/** Elektromagnet mit C-Joch: Mitte der Polschuhe bei (0, H, 0), Luftspalt H ± 0,015. Anschlussklemmen hinten bei (±0,012, 0,03, −0,072) */
export function elektromagnet(bs: Bausatz, w: Stoffe, H: number): Group {
  return baugruppe(bs, "magnet", (s) => {
    const { ms } = w;
    s.teil(ms.guss, block(0.07, 0.012, 0.042, 0.003), [0, 0.006, -0.056]);
    s.teil(w.lack, block(0.032, H + 0.052, 0.018, 0.003), [0, 0.012 + (H + 0.052) / 2, -0.055]);
    for (const q of [-1, 1]) {
      s.teil(w.lack, block(0.032, 0.015, 0.066, 0.003), [0, H + q * 0.0565, -0.0245 + 0.0015]);
      // Kern und Polschuh
      s.teil(w.stahl, zyl(0.0135, 0.03, 28), [0, H + q * 0.036, 0]);
      const pol = drehkoerper([[0, 0], [0.018, 0], [0.02, 0.0015], [0.02, 0.0045], [0.0136, 0.01]], 32);
      if (q < 0) pol.rotateZ(Math.PI);
      s.teil(w.stahl, pol, [0, H + q * 0.015, 0]);
      // Spule: Wangen und Wicklung
      for (const y of [0.0255, 0.0485]) s.teil(ms.kunststoffSchwarz, ring(0.0137, 0.034, 0.0022, 40), [0, H + q * y, 0]);
      s.teil(ms.kupfer, drehkoerper([[0.0142, -0.0105], [0.0302, -0.0105], [0.0316, -0.009], [0.0316, 0.009], [0.0302, 0.0105], [0.0142, 0.0105]], 40, { kachel: [0.05, 0.0144] }), [0, H + q * 0.037, 0]);
      s.teil(ms.chrom, zyl(0.0045, 0.002, 6), [0, H + q * 0.0645, -0.02]);
    }
    s.teil(ms.kunststoffSchwarz, block(0.044, 0.018, 0.009), [0, 0.03, -0.068]);
    for (const [x, m] of [[-0.012, w.rot], [0.012, ms.isolierung(isolierfarbe("blau"))]] as const) {
      s.teil(m, zylZ(0.0055, 0.006, 18), [x, 0.03, -0.0745]);
      s.teil(m, zylZ(0.0045, 0.014, 16), [x, 0.03, -0.083]);
    }
  });
}

/** kleines Netzgerät für den Magneten mit zwei Buchsen vorn (bei x = ∓0,018, y = 0,018, z = 0,03) */
export function netzteil(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "netzteil", (s) => {
    const { ms } = w;
    s.teil(ms.blech(0x3d4856), block(0.08, 0.05, 0.05, 0.004), [0, 0.028, 0]);
    s.teil(ms.blech(0xb9bfc6), block(0.072, 0.042, 0.002, 0.0008), [0, 0.028, 0.0252]);
    for (const x of [-0.03, 0.03]) for (const z of [-0.018, 0.018]) s.teil(ms.gummi, zyl(0.005, 0.004, 12), [x, 0.002, z]);
    s.teil(ms.kunststoffSchwarz, raendel(0.0085, 0.008, 24).rotateX(Q), [-0.014, 0.038, 0.026]);
    s.teil(ms.alu, zylZ(0.006, 0.001, 20), [-0.014, 0.038, 0.0345]);
    s.teil(w.rot, block(0.009, 0.013, 0.004), [0.018, 0.038, 0.027]);
    for (const [x, m] of [[-0.018, w.rot], [0.018, ms.isolierung(isolierfarbe("blau"))]] as const) {
      s.teil(m, zylZ(0.0058, 0.006, 18), [x, 0.018, 0.029]);
      s.teil(m, zylZ(0.0045, 0.014, 16), [x, 0.018, 0.037]);
    }
  });
}

/** Winkelskala flach auf dem Tisch: Bogen von −60° bis 60° mit Strichen alle 5° (Winkel wie die Zahlen: x = r·cos, z = r·sin) */
export function winkelSkala(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "skala", (s) => {
    const { ms } = w, weiss = ms.isolierung(0xeeece4);
    const bogen: Vector3[] = [];
    for (let a = -63; a <= 63; a += 3) bogen.push(new Vector3(0.143 * Math.cos((a * Math.PI) / 180), 0, 0.143 * Math.sin((a * Math.PI) / 180)));
    s.teil(weiss, kurveRohr(bogen, 0.011, 60).scale(1, 0.06, 1), [0, 0.0008, 0]);
    for (let a = -60; a <= 60; a += 5) {
      const lang = a % 30 === 0, zehn = a % 10 === 0, l = lang ? 0.018 : zehn ? 0.013 : 0.007, b = (a * Math.PI) / 180, r = 0.152 - l / 2;
      s.teil(ms.kunststoffSchwarz, new BoxGeometry(l, 0.0004, lang ? 0.0018 : 0.001), [r * Math.cos(b), 0.0017, r * Math.sin(b)], [0, -b, 0]);
    }
  });
}

/** Schwenkarm mit Zeigerspitze, Drehpunkt im Ursprung, Zählrohrstiel bei x = 0,165 */
export function schwenkArm(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "arm", (s) => {
    const { ms } = w;
    s.teil(ms.alu, block(0.17, 0.008, 0.014), [0.085, 0.012, 0]);
    s.teil(ms.alu, zyl(0.016, 0.008, 28), [0, 0.012, 0]);
    s.teil(ms.kunststoffSchwarz, zyl(0.014, 0.008, 28), [0.165, 0.004, 0]);
    s.teil(ms.alu, block(0.022, 0.008, 0.02), [0.165, 0.02, 0]);
    s.teil(w.rot, new CylinderGeometry(0.0002, 0.0045, 0.014, 4).rotateZ(-Q).scale(1, 0.25, 1), [0.1765, 0.012, 0]);
  });
}

/** Drehlager unter dem Schwenkarm, mit Mutter */
export function drehLager(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "lager", (s) => {
    s.teil(w.ms.messing, drehkoerper([[0.014, 0], [0.014, 0.004], [0.011, 0.006], [0.011, 0.008], [0.004, 0.008], [0.004, 0.02], [0, 0.02]], 28));
    s.teil(w.ms.chrom, zyl(0.0065, 0.004, 6), [0, 0.018, 0]);
  });
}

// ---------------------------------------------------------------- Generator

/** Generatorflasche (Protactinium): Flasche mit Schulter, zwei Flüssigkeiten, gerändelter Schraubdeckel bis y = 0,107 */
export function flasche(bs: Bausatz, w: Stoffe): Group {
  const g = baugruppe(bs, "flasche", (s) => {
    s.teil(w.wasser, drehkoerper([[0, 0.003], [0.0265, 0.003], [0.0278, 0.006], [0.0278, 0.036], [0, 0.036]], 32));
    s.teil(w.organisch, drehkoerper([[0, 0.0362], [0.0278, 0.0362], [0.0278, 0.07], [0, 0.07]], 32));
    s.teil(w.glas, drehkoerper([[0, 0.001], [0.027, 0.001], [0.03, 0.005], [0.03, 0.074], [0.027, 0.081], [0.0165, 0.087], [0.015, 0.093]], 32, { hart: false }));
    s.teil(w.ms.kunststoffSchwarz, raendel(0.018, 0.016, 34), [0, 0.091, 0]);
    s.teil(w.ms.kunststoffSchwarz, zyl(0.0185, 0.0025, 32), [0, 0.091, 0]);
  });
  const z = warnzeichen(bs, 0.0304, 0.02);
  z.position.y = 0.053;
  z.rotation.y = -0.55;
  g.add(z);
  return g;
}

/** Stativ mit Gussfuß, Stange bei x = 0, Muffe und Ringklemme um das senkrechte Zählrohr bei x = `zu`, Höhe `y` */
export function stativ(bs: Bausatz, w: Stoffe, zu: number, y: number): Group {
  return baugruppe(bs, "stativ", (s) => {
    const { ms } = w;
    s.teil(ms.guss, drehkoerper([[0.038, 0], [0.04, 0.002], [0.04, 0.008], [0.037, 0.011], [0.012, 0.016], [0.009, 0.024], [0, 0.024]], 36));
    s.teil(ms.chrom, zyl(0.0052, 0.236, 18), [0, 0.132, 0]);
    s.teil(ms.chrom, drehkoerper([[0.0052, 0], [0.0032, 0.002], [0, 0.002]], 18), [0, 0.25, 0]);
    s.teil(ms.guss, block(0.022, 0.022, 0.02, 0.003), [0, y, 0]);
    s.teil(ms.chrom, zylZ(0.0024, 0.012, 10), [0, y, 0.015]);
    s.teil(ms.kunststoffSchwarz, raendel(0.0065, 0.006, 16).rotateX(Q), [0, y, 0.019]);
    s.teil(ms.alu, zylX(0.0038, zu - 0.03, 14), [0.011 + (zu - 0.03) / 2, y, 0]);
    s.teil(ms.kunststoffSchwarz, ring(0.0181, 0.0225, 0.012, 32), [zu, y, 0]);
  });
}

/** Drucktasten oben auf der Stoppuhr */
export function uhrTaster(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "taster", (s) => {
    for (const [x, m] of [[-0.043, w.rot], [0.043, w.ms.kunststoffGrau]] as const) {
      s.teil(w.ms.chrom, zyl(0.0095, 0.004, 24), [x, 0.073, 0.006]);
      s.teil(m, drehkoerper([[0.0075, 0.074], [0.0075, 0.081], [0.005, 0.083], [0, 0.083]], 24), [x, 0, 0.006]);
    }
  });
}

// ---------------------------------------------------------------- Vakuumkammer

/** Vakuumkammer: Boden, Ringwand mit Flansch, Klarsichtdeckel mit Rändelschrauben, Präparat links, Halbleiterdetektor rechts, Anschlüsse */
export function vakuumKammer(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "kammer", (s) => {
    const { ms } = w;
    s.teil(w.matt, drehkoerper([[0.073, 0], [0.076, 0.002], [0.076, 0.01], [0.074, 0.012], [0, 0.012]], 56));
    s.teil(w.matt, drehkoerper([[0.0695, 0.012], [0.0695, 0.043], [0.075, 0.045], [0.075, 0.051], [0.074, 0.052], [0.067, 0.052], [0.0655, 0.0505], [0.0655, 0.012]], 56));
    s.teil(ms.guss, zyl(0.0653, 0.0006, 56), [0, 0.0122, 0]);
    s.teil(ms.gummi, ring(0.066, 0.07, 0.0016, 56), [0, 0.0524, 0]);
    s.teil(w.glas, zyl(0.0745, 0.004, 56), [0, 0.0555, 0]);
    s.teil(ms.chrom, new TorusGeometry(0.0745, 0.0007, 6, 72).rotateX(Q), [0, 0.0575, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * Math.PI + 0.3;
      s.teil(ms.kunststoffSchwarz, raendel(0.0045, 0.0055, 14), [0.0705 * Math.cos(a), 0.0575, 0.0705 * Math.sin(a)]);
    }
    // Präparat im Bleihalter
    s.teil(w.blei, drehkoerper([[0.0155, 0.012], [0.0155, 0.015], [0.0138, 0.017], [0.0138, 0.027], [0.0125, 0.028], [0, 0.028]], 28), [-0.035, 0, 0]);
    s.teil(ms.messing, zyl(0.0108, 0.003, 28), [-0.035, 0.029, 0]);
    s.teil(w.matt, zyl(0.005, 0.0006, 20), [-0.035, 0.0307, 0]);
    // Detektor: dunkles Drehteil auf Stütze, Messingrand, Siliziumfläche zum Präparat
    s.teil(ms.kunststoffSchwarz, drehX([[0.0125, 0.0256], [0.0148, 0.027], [0.0148, 0.043], [0.013, 0.045], [0.0055, 0.046], [0.0045, 0.05], [0, 0.05]], 32), [0, 0.029, 0]);
    s.teil(ms.messing, ring(0.0098, 0.0136, 0.0022, 32), [0.0256, 0.029, 0], [0, 0, Q]);
    s.teil(w.silizium, zylX(0.0099, 0.0012, 32), [0.0256, 0.029, 0]);
    s.teil(ms.kunststoffSchwarz, block(0.01, 0.006, 0.012), [0.036, 0.0165, 0]);
    s.teil(w.matt, block(0.024, 0.002, 0.032, 0.0008), [0.036, 0.013, 0]);
    s.teil(ms.kunststoffSchwarz, kurveRohr([new Vector3(0.048, 0.029, 0), new Vector3(0.055, 0.029, -0.01), new Vector3(0.043, 0.03, -0.048), new Vector3(0.035, 0.031, -0.066)], 0.0016, 20));
    // Durchführung hinten mit Koaxstecker
    s.teil(ms.chrom, zylZ(0.0078, 0.012, 18), [0.035, 0.031, -0.0715]);
    s.teil(ms.kunststoffSchwarz, zylZ(0.0058, 0.012, 16), [0.035, 0.031, -0.0825]);
    // Saugstutzen links mit Spannring
    s.teil(w.matt, zylX(0.0095, 0.022, 24), [-0.075, 0.03, -0.02]);
    s.teil(ms.chrom, zylX(0.015, 0.007, 28), [-0.0815, 0.03, -0.02]);
    s.teil(ms.kunststoffSchwarz, block(0.006, 0.009, 0.009), [-0.0815, 0.047, -0.02]);
  });
}

/** Vakuumschlauch mit flachen Rippen vom Stutzen (Weltkoordinaten) in weitem Bogen nach links über die Tischkante */
export function schlauch(bs: Bausatz, w: Stoffe): Group {
  return baugruppe(bs, "schlauch", (s) => {
    const k = new CatmullRomCurve3([
      new Vector3(-0.174, 0.03, -0.02), new Vector3(-0.215, 0.029, -0.02), new Vector3(-0.265, 0.01, -0.032),
      new Vector3(-0.33, 0.0085, -0.06), new Vector3(-0.4, 0.0085, -0.082), new Vector3(-0.448, 0.0085, -0.088), new Vector3(-0.47, -0.035, -0.09),
    ], false, "centripetal");
    s.teil(w.schlauch, new TubeGeometry(k, 80, 0.0078, 10, false));
    const l = k.getLength();
    for (let d = 0.012; d < l - 0.01; d += 0.009) {
      const u = d / l, p = k.getPointAt(u), r = new TorusGeometry(0.0078, 0.0006, 5, 14);
      r.lookAt(k.getTangentAt(u));
      s.teil(w.schlauch, r, [p.x, p.y, p.z]);
    }
    s.teil(w.ms.chrom, zylX(0.0105, 0.012, 20), [-0.176, 0.03, -0.02]);
  });
}
