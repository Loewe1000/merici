// Geräte des Doppelspaltversuchs (Bank, Reiter, Laser, Fassungen, Quellen, Kamera, Detektoren). Alle Maße in Metern, die Bank liegt entlang +x.
// Feststehendes geht je Werkstoff in einen Sammler (ui/optikteile), damit wenige Draw Calls entstehen.
import { BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Path, Quaternion, Shape, TorusGeometry, TubeGeometry, Vector3, type Material } from "three";
import { drehkoerper, type Profil } from "../ui/bausatz";
import { raendel } from "../ui/laborteile";
import { kasten, ring, walze, type Sammler } from "../ui/optikteile";

const q = Math.PI / 2;

export interface Stoffe {
  /** hell eloxiertes Metall: Halter, Reiter, Kappen */
  eloxal: Material;
  /** dunkel eloxiert: Blenden, Rohre */
  dunkel: Material;
  /** lackiertes Gehäuseblech (dunkelblau) */
  lack: Material;
  alu: Material;
  chrom: Material;
  messing: Material;
  kupfer: Material;
  schwarz: Material;
  gummi: Material;
}

/** Drehteil mit Achse entlang x: Profil aus (Radius, x) */
export const drehX = (profil: Profil, seg = 28): BufferGeometry => drehkoerper(profil, seg).rotateZ(-q);
/** Walze mit Achse entlang x */
export const rolle = (r: number, l: number, seg = 24): BufferGeometry => walze(r, l, seg).rotateZ(q);
/** Ring mit Achse entlang x */
export const ringX = (ri: number, ra: number, d: number, seg = 36): BufferGeometry => ring(ri, ra, d, seg).rotateZ(q);

/** Kabel als Röhre durch die Punkte */
export const schlauch = (punkte: readonly (readonly [number, number, number])[], r = 0.0024, seg = 48): BufferGeometry =>
  new TubeGeometry(new CatmullRomCurve3(punkte.map((p) => new Vector3(...p)), false, "centripetal"), seg, r, 7, false);

/** Zugentlastung am Kabelausgang, Achse x, verjüngt sich in Richtung `s` (+1 oder −1) */
export function tuelle(S: Sammler, w: Stoffe, x: number, y: number, z: number, s: 1 | -1) {
  S.klein(w.schwarz, walze(0.0032, 0.014, 12), [x + s * 0.007, y, z], [0, 0, -s * q]);
  for (let i = 0; i < 3; i++) S.klein(w.schwarz, ringX(0.0025, 0.0048 - i * 0.0005, 0.0018, 14), [x + s * (0.002 + i * 0.0036), y, z]);
}

/** Optische Bank: Profilschiene mit schmalerer Führung, Endkappen und Stellfüßen. Oberseite bei y = 0,016 */
export function bank(S: Sammler, w: Stoffe, x0: number, x1: number) {
  const l = x1 - x0, m = (x0 + x1) / 2;
  S.teil(w.alu, kasten(l, 0.0085, 0.05, 0.0015), [m, 0.00675, 0]);
  S.teil(w.alu, kasten(l, 0.006, 0.03, 0.001), [m, 0.013, 0]);
  for (const k of [-1, 1]) S.klein(w.dunkel, kasten(l - 0.004, 0.0022, 0.001, 0.0004), [m, 0.007, k * 0.0251]);
  for (const x of [x0, x1]) {
    S.teil(w.dunkel, kasten(0.016, 0.017, 0.056, 0.002), [x, 0.0085, 0]);
    for (const k of [-1, 1]) {
      S.klein(w.chrom, walze(0.0028, 0.0015, 12), [x, 0.0175, k * 0.018]);
      S.klein(w.dunkel, walze(0.0012, 0.0018, 6), [x, 0.0176, k * 0.018]);
    }
  }
}

/** Reiter auf der Bank mit Klemmschraube vorn, Säulenhalter und polierter Säule bis `oben` */
export function reiterAuf(S: Sammler, w: Stoffe, x: number, oben: number, z = 0, laenge = 0.042) {
  S.teil(w.eloxal, kasten(laenge, 0.012, 0.058, 0.002), [x, 0.022, z]);
  for (const k of [-1, 1]) S.teil(w.eloxal, kasten(laenge, 0.012, 0.005, 0.001), [x, 0.0135, z + k * 0.0285]);
  S.klein(w.chrom, walze(0.0026, 0.012, 8), [x, 0.018, z + 0.036], [q, 0, 0]);
  S.klein(w.schwarz, raendel(0.0075, 0.007, 18).rotateX(q), [x, 0.018, z + 0.038]);
  const h = Math.max(0.006, Math.min(0.022, (oben - 0.028) * 0.55));
  S.teil(w.dunkel, walze(0.0095, h, 20), [x, 0.028 + h / 2, z]);
  S.klein(w.alu, walze(0.0103, 0.0028, 20), [x, 0.028 + h, z]);
  S.klein(w.messing, raendel(0.0045, 0.005, 14).rotateZ(q), [x - 0.009, 0.028 + h * 0.55, z]);
  const unten = 0.028 + h;
  if (oben > unten) S.teil(w.chrom, walze(0.0055, oben - unten, 16), [x, (oben + unten) / 2, z]);
}

/** Laserkopf von x0 bis x1 (Strahlaustritt), Achse in Höhe y, mit Netzkabel nach hinten unten */
export function laserKopf(S: Sammler, w: Stoffe, x0: number, x1: number, y: number) {
  S.teil(w.lack, drehX([[0.0222, x0 + 0.016], [0.024, x0 + 0.018], [0.024, x1 - 0.018], [0.0222, x1 - 0.016]], 32), [0, y, 0]);
  S.teil(w.eloxal, drehX([[0, x0], [0.019, x0], [0.0235, x0 + 0.004], [0.0252, x0 + 0.006], [0.0252, x0 + 0.017], [0.022, x0 + 0.017]], 32), [0, y, 0]);
  S.teil(w.eloxal, drehX([[0.022, x1 - 0.017], [0.026, x1 - 0.017], [0.026, x1 - 0.004], [0.0235, x1], [0, x1]], 32), [0, y, 0]);
  S.klein(w.chrom, ringX(0.008, 0.0125, 0.003), [x1 + 0.0005, y, 0]);
  for (let i = 0; i < 4; i++) S.klein(w.dunkel, ringX(0.0238, 0.0247, 0.002), [x0 + 0.024 + i * 0.006, y, 0]);
  for (const a of [0, 1, 2, 3]) {
    const t = q / 2 + a * q;
    S.klein(w.chrom, rolle(0.0022, 0.0016, 10), [x1 + 0.0003, y + 0.0185 * Math.sin(t), 0.0185 * Math.cos(t)]);
  }
  tuelle(S, w, x0, y - 0.008, 0, -1);
  S.klein(w.gummi, schlauch([[x0 - 0.012, y - 0.008, 0], [x0 - 0.032, y - 0.03, -0.008], [x0 - 0.04, 0.02, -0.05], [x0 - 0.035, 0.0035, -0.11], [x0 - 0.02, 0.0035, -0.24], [x0 - 0.02, -0.02, -0.29], [x0 - 0.02, -0.09, -0.295]], 0.0026));
}

/** Klemmringe, in denen ein Rohr vom Radius r auf den Reitern liegt */
export function klemmring(S: Sammler, w: Stoffe, x: number, y: number, r: number) {
  S.teil(w.eloxal, ringX(r, r + 0.0048, 0.011), [x, y, 0]);
  S.teil(w.eloxal, kasten(0.014, 0.007, 0.018, 0.001), [x, y - r - 0.0045, 0]);
  S.klein(w.chrom, raendel(0.0042, 0.005, 12), [x, y + r + 0.0035, 0]);
}

/** Runde Filterfassung (Rändelrand, Haltering, Gradstriche) um die Mitte (x, y), Öffnung ri */
export function filterFassung(S: Sammler, w: Stoffe, x: number, y: number, ri: number) {
  S.teil(w.eloxal, ringX(ri, ri + 0.0085, 0.009, 44), [x, y, 0]);
  S.teil(w.alu, ringX(ri - 0.001, ri + 0.0025, 0.0115, 44), [x, y, 0]);
  S.klein(w.dunkel, ringX(ri + 0.0083, ri + 0.0095, 0.006, 44), [x, y, 0]);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI;
    S.klein(w.chrom, kasten(0.0006, i % 6 === 0 ? 0.0045 : 0.0026, 0.0007, 0.0002).translate(0, ri + 0.0056, 0).rotateX(a), [x - 0.0046, y, 0]);
  }
  S.teil(w.eloxal, kasten(0.012, 0.009, 0.016, 0.001), [x, y - ri - 0.011, 0]);
}

/** Blendenhalter: Rahmen mit Schrauben und Federklammern um die Spaltplatte (0,008 × 0,1 × 0,085) */
export function blendenRahmen(S: Sammler, w: Stoffe, x: number, y: number) {
  for (const k of [-1, 1]) {
    S.teil(w.eloxal, kasten(0.012, 0.009, 0.101, 0.0015), [x, y + k * 0.053, 0]);
    S.teil(w.eloxal, kasten(0.012, 0.099, 0.008, 0.0015), [x, y, k * 0.0465]);
    for (const h of [-1, 1]) {
      S.klein(w.chrom, rolle(0.0032, 0.002, 12), [x - 0.0065, y + h * 0.053, k * 0.0445]);
      S.klein(w.dunkel, rolle(0.0014, 0.0024, 6), [x - 0.0066, y + h * 0.053, k * 0.0445]);
    }
    S.klein(w.chrom, kasten(0.0016, 0.012, 0.006, 0.0005), [x - 0.0052, y + k * 0.045, 0.028]);
  }
  S.teil(w.eloxal, kasten(0.012, 0.012, 0.02, 0.0015), [x, y - 0.062, 0]);
}

/** Vakuumflansch mit Schraubenkranz um ein Rohr vom Radius r */
export function flansch(S: Sammler, w: Stoffe, x: number, y: number, r: number, schrauben = 8) {
  S.teil(w.alu, ringX(r - 0.0012, r + 0.0062, 0.011, 44), [x, y, 0]);
  S.klein(w.gummi, ringX(r - 0.0012, r + 0.0012, 0.0128, 44), [x, y, 0]);
  for (let i = 0; i < schrauben; i++) {
    const a = ((i + 0.5) / schrauben) * 2 * Math.PI;
    S.klein(w.chrom, rolle(0.0028, 0.015, 6), [x, y + (r + 0.0031) * Math.sin(a), (r + 0.0031) * Math.cos(a)]);
  }
}

/** Sattel, auf dem ein Rohr liegt; Oberkante des Rohrbodens bei `unten` */
export function sattel(S: Sammler, w: Stoffe, x: number, unten: number) {
  S.teil(w.eloxal, kasten(0.024, 0.008, 0.042, 0.0015), [x, unten - 0.006, 0]);
  for (const k of [-1, 1]) S.teil(w.eloxal, kasten(0.024, 0.012, 0.008, 0.0015), [x, unten + 0.001, k * 0.019], [-k * 0.55, 0, 0]);
}

/** Elektronenkanone: Sockel mit Stiften, Wehnelt-Zylinder, Anode mit Loch, Haltestäbe, Zuleitungen */
export function kanonenTeile(S: Sammler, w: Stoffe, y: number) {
  S.teil(w.schwarz, drehX([[0, -0.484], [0.012, -0.484], [0.019, -0.48], [0.019, -0.464], [0.014, -0.46], [0, -0.46]]), [0, y, 0]);
  S.teil(w.dunkel, drehX([[0.006, -0.46], [0.011, -0.46], [0.011, -0.446], [0.0065, -0.445], [0.006, -0.446]]), [0, y, 0]);
  S.teil(w.messing, ringX(0.0055, 0.022, 0.005), [-0.36, y, 0]);
  S.teil(w.messing, drehX([[0.0048, -0.375], [0.008, -0.375], [0.0105, -0.362], [0.0055, -0.362]]), [0, y, 0]);
  for (const k of [-1, 1]) {
    S.teil(w.chrom, rolle(0.0016, 0.104, 8), [-0.412, y - 0.008, k * 0.017]);
    S.klein(w.chrom, rolle(0.0012, 0.028, 8), [-0.497, y, k * 0.008]);
    durchfuehrung(S, w, y, k * 0.008 - 0.004);
    S.klein(w.gummi, schlauch([[-0.522, y, k * 0.008 - 0.004], [-0.532, y - 0.025, k * 0.012 - 0.015], [-0.53, 0.03, -0.06], [-0.515, 0.0035, -0.12 - k * 0.008], [-0.5, 0.0035, -0.24], [-0.5, -0.02, -0.29], [-0.5, -0.09, -0.295]], 0.0024));
  }
}

/** Ofen: beheizter Messingtiegel mit Deckel, Heizwicklung, Düse und Zuleitungen */
export function ofenTeile(S: Sammler, w: Stoffe, y: number) {
  S.teil(w.messing, drehX([[0, -0.497], [0.03, -0.497], [0.036, -0.492], [0.036, -0.412], [0.032, -0.41]], 32), [0, y, 0]);
  S.teil(w.alu, ringX(0.03, 0.043, 0.006), [-0.492, y, 0]);
  S.teil(w.alu, drehX([[0.008, -0.413], [0.044, -0.413], [0.044, -0.402], [0.04, -0.398], [0.012, -0.398], [0.008, -0.401]], 32), [0, y, 0]);
  S.teil(w.dunkel, ringX(0.007, 0.012, 0.005), [-0.3975, y, 0]);
  for (let i = 0; i < 9; i++) S.teil(w.kupfer, new TorusGeometry(0.0378, 0.0026, 6, 28).rotateY(q), [-0.481 + i * 0.0076, y, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * Math.PI;
    S.klein(w.chrom, rolle(0.0026, 0.004, 6), [-0.3965, y + 0.033 * Math.sin(a), 0.033 * Math.cos(a)]);
  }
  for (const k of [-1, 1]) {
    const zd = -0.058 - (k + 1) * 0.008;
    S.klein(w.kupfer, schlauch([[-0.481 + (k + 1) * 0.02, y + 0.01, -0.036], [-0.496, y + 0.008, zd + 0.008], [-0.511, y, zd]], 0.0014, 20));
    durchfuehrung(S, w, y, zd);
    S.klein(w.gummi, schlauch([[-0.522, y, zd], [-0.534, y - 0.02, zd - 0.015], [-0.53, 0.06, -0.11], [-0.53 + k * 0.006, 0.0035, -0.16], [-0.52, 0.0035, -0.24], [-0.52, -0.02, -0.29], [-0.52, -0.09, -0.295]], 0.0026));
  }
}

/** Scheibe des Geschwindigkeitsfilters: offener Schlitz oben, Bohrungen zur Gewichtsersparnis, Achse x */
export function schlitzScheibe(r = 0.055, breite = 0.012, grund = 0.024): BufferGeometry {
  const s = new Shape(), a = Math.asin(breite / 2 / r);
  s.absarc(0, 0, r, q + a, q - a + 2 * Math.PI, false);
  s.lineTo(breite / 2, grund);
  s.lineTo(-breite / 2, grund);
  s.closePath();
  for (let i = 0; i < 5; i++) {
    const w = q + ((i + 1) / 6) * 2 * Math.PI, loch = new Path();
    loch.absarc(0.033 * Math.cos(w), 0.033 * Math.sin(w), 0.0105, 0, 2 * Math.PI, true);
    s.holes.push(loch);
  }
  return new ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 24 }).translate(0, 0, -0.0015).rotateY(q);
}

/** Neutronen: Abschirmziegel im Stahlrahmen (Eckwinkel, Schrauben, Tragegriff) auf einem Untergestell, dazu das Führungsrohr mit Kragen */
export function neutronenTeile(S: Sammler, w: Stoffe, stein: Material, stein2: Material, y: number) {
  const x0 = -0.51, x1 = -0.37, m = (x0 + x1) / 2, u = y - 0.07, o = y + 0.07;
  // Untergestell: vier Profilbeine mit Fußplatten, Querträger und Tragplatte
  for (const x of [-0.492, -0.388]) {
    for (const z of [-0.052, 0.052]) {
      S.teil(w.alu, kasten(0.022, 0.04, 0.022, 0.002), [x, 0.023, z]);
      S.teil(w.eloxal, kasten(0.032, 0.005, 0.034, 0.0012), [x, 0.0025, z + Math.sign(z) * 0.006]);
      S.klein(w.chrom, walze(0.0028, 0.002, 8), [x + 0.011, 0.0058, z + Math.sign(z) * 0.018]);
      S.klein(w.chrom, walze(0.0028, 0.002, 8), [x - 0.011, 0.0058, z + Math.sign(z) * 0.018]);
    }
    S.teil(w.alu, kasten(0.016, 0.012, 0.104, 0.0015), [x, 0.03, 0]);
  }
  S.teil(w.eloxal, kasten(0.15, 0.007, 0.15, 0.0015), [m, u - 0.0035, 0]);
  // drei Lagen Ziegel, versetzt, mit sichtbaren Fugen
  const h = (o - u) / 3;
  for (let i = 0; i < 3; i++) {
    const laengen = i === 1 ? [0.034, 0.07, 0.036] : [0.07, 0.07];
    let x = x0;
    laengen.forEach((b, j) => {
      for (const k of [-1, 1]) S.teil((i + j) % 2 ? stein2 : stein, kasten(b - 0.0028, h - 0.0028, 0.0686, 0.0035), [x + b / 2, u + h * (i + 0.5), k * 0.035]);
      x += b;
    });
  }
  // Stahlrahmen: Winkel an den Kanten, Schrauben an den Ecken
  for (const x of [x0, x1]) for (const z of [-0.07, 0.07]) S.teil(w.eloxal, kasten(0.009, o - u + 0.004, 0.009, 0.0012), [x, y, z]);
  for (const v of [u, o]) {
    for (const z of [-0.07, 0.07]) S.teil(w.eloxal, kasten(x1 - x0, 0.008, 0.008, 0.0012), [m, v, z]);
    for (const x of [x0, x1]) S.teil(w.eloxal, kasten(0.008, 0.008, 0.14, 0.0012), [x, v, 0]);
    for (const x of [x0 + 0.004, x1 - 0.004]) S.klein(w.chrom, walze(0.0034, 0.002, 8), [x, v, 0.0748], [q, 0, 0]);
  }
  // Tragegriff auf dem Deckel
  for (const x of [m - 0.032, m + 0.032]) S.teil(w.chrom, walze(0.0035, 0.018, 10), [x, o + 0.011, 0]);
  S.teil(w.schwarz, rolle(0.0058, 0.072, 14), [m, o + 0.022, 0]);
  // Strahlkanal mit Kragen und Führungsrohr
  S.teil(w.alu, drehX([[0.012, -0.372], [0.018, -0.372], [0.018, -0.325], [0.012, -0.325]]), [0, y, 0]);
  S.teil(w.alu, ringX(0.017, 0.031, 0.007), [-0.36, y, 0]);
  S.teil(w.eloxal, ringX(0.017, 0.022, 0.006), [-0.33, y, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * Math.PI;
    S.klein(w.chrom, rolle(0.0025, 0.01, 6), [-0.36, y + 0.025 * Math.sin(a), 0.025 * Math.cos(a)]);
  }
}

/** Einzelteilchen-Kamera: gekühltes Gehäuse (0,11 × 0,105 × 0,11) mit Anschlussring vorn, Kühlrippen oben und seitlich, Lüfter und Buchsen hinten */
export function kameraTeile(S: Sammler, w: Stoffe, x: number, y: number) {
  S.teil(w.lack, kasten(0.092, 0.105, 0.11, 0.008), [x - 0.001, y, 0]);
  S.teil(w.eloxal, kasten(0.01, 0.108, 0.113, 0.003), [x - 0.05, y, 0]);
  S.teil(w.eloxal, kasten(0.01, 0.108, 0.113, 0.003), [x + 0.049, y, 0]);
  // Anschluss zum Rohr mit Rändelring
  S.teil(w.schwarz, drehX([[0.03, x - 0.068], [0.04, x - 0.068], [0.04, x - 0.062], [0.036, x - 0.055]], 36), [0, y, 0]);
  S.teil(w.alu, raendel(0.0405, 0.008, 40).rotateZ(q), [x - 0.055, y, 0]);
  for (let i = 0; i < 9; i++) S.teil(w.alu, kasten(0.0042, 0.011, 0.096, 0.001), [x - 0.035 + i * 0.0085, y + 0.0575, 0]);
  for (let i = 0; i < 6; i++) S.klein(w.dunkel, kasten(0.066, 0.0045, 0.003, 0.001), [x, y - 0.03 + i * 0.012, 0.0562]);
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    S.klein(w.chrom, rolle(0.0028, 0.0015, 10), [x - 0.0555, y + a * 0.045, c * 0.047]);
    S.klein(w.chrom, rolle(0.0028, 0.0015, 10), [x + 0.0548, y + a * 0.045, c * 0.047]);
  }
  // Lüftergitter und Buchsen hinten
  for (const r of [0.009, 0.017, 0.025]) S.klein(w.schwarz, ringX(r - 0.0018, r, 0.002, 28), [x + 0.0548, y + 0.012, 0]);
  for (const z of [-0.026, 0.026]) {
    S.klein(w.chrom, rolle(0.0058, 0.007, 14), [x + 0.057, y - 0.033, z]);
    S.klein(w.schwarz, rolle(0.0045, 0.016, 12), [x + 0.067, y - 0.033, z]);
  }
  S.teil(w.eloxal, kasten(0.04, 0.006, 0.04, 0.001), [x, y - 0.0535, 0]);
}

/** Durchführung für eine Zuleitung an der linken Stirnwand der Vakuumkammer */
function durchfuehrung(S: Sammler, w: Stoffe, y: number, z: number) {
  S.teil(w.chrom, rolle(0.0058, 0.008, 14), [-0.518, y, z]);
  S.klein(w.schwarz, rolle(0.0038, 0.008, 12), [-0.522, y, z]);
}

export const KAMMER_R = 0.098;

/** Glasmantel der Vakuumkammer: unten offen, dort sitzt er auf der Bodenplatte */
export function kammerGlas(laenge: number): BufferGeometry {
  const a = Math.acos(0.092 / KAMMER_R);
  return new CylinderGeometry(KAMMER_R, KAMMER_R, laenge, 48, 1, true, -q + a, 2 * Math.PI - 2 * a).rotateZ(q);
}

/** Stirnplatte der Kammer: rund, unten flach auf der Bank (y = 0,016), mit Öffnung vom Radius `loch` (0 = geschlossen) */
function stirnplatte(y: number, loch: number): BufferGeometry {
  const r = 0.106, unten = 0.016 - y, a = Math.asin(unten / r);
  const s = new Shape();
  s.absarc(0, 0, r, a, Math.PI - a, false);
  s.closePath();
  if (loch > 0) {
    const l = new Path();
    l.absarc(0, 0, loch, 0, 2 * Math.PI, true);
    s.holes.push(l);
  }
  return new ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelOffset: -0.001, bevelSegments: 1, curveSegments: 18 }).translate(0, 0, -0.0025).rotateY(q);
}

/**
 * Vakuumkammer: Bodenplatte auf der Bank (Oberseite y = 0,0285), zwei Stirnplatten, Dichtringe und zwei Zuganker über dem Glas.
 * Alles, was in der Kammer liegt, steht auf der Bodenplatte.
 */
export function kammerTeile(S: Sammler, w: Stoffe, y: number, x0: number, x1: number, lochLinks: number) {
  const l = x1 - x0, m = (x0 + x1) / 2;
  S.teil(w.alu, kasten(l, 0.013, 0.114, 0.0015), [m, 0.022, 0]);
  for (const [x, loch] of [[x0, lochLinks], [x1, 0.043]] as const) {
    S.teil(w.eloxal, stirnplatte(y, loch), [x, y, 0]);
    for (let i = 0; i < 9; i++) {
      const a = -0.6 + (i / 8) * (Math.PI + 1.2);
      for (const k of [-1, 1]) S.klein(w.chrom, rolle(0.0028, 0.0022, 6), [x + k * 0.0042, y + 0.099 * Math.sin(a), 0.099 * Math.cos(a)]);
    }
  }
  for (const x of [x0 + 0.005, x1 - 0.005]) S.teil(w.alu, ringX(KAMMER_R - 0.0012, KAMMER_R + 0.0032, 0.006, 40), [x, y, 0]);
  for (const k of [-1, 1]) {
    const py = y + 0.102 * Math.cos(0.3), pz = k * 0.102 * Math.sin(0.3);
    S.teil(w.chrom, rolle(0.0022, l, 8), [m, py, pz]);
    for (const [x, s] of [[x0, -1], [x1, 1]] as const) S.klein(w.messing, rolle(0.0048, 0.005, 6), [x + s * 0.0055, py, pz]);
  }
}

/** gewellter Schlauch: Röhre mit aufgesetzten Wellringen */
export function wellSchlauch(S: Sammler, mat: Material, punkte: readonly (readonly [number, number, number])[], r: number, wellen: number) {
  const kurve = new CatmullRomCurve3(punkte.map((p) => new Vector3(...p)), false, "centripetal");
  S.teil(mat, new TubeGeometry(kurve, 28, r * 0.82, 8, false), [0, 0, 0]);
  const zAchse = new Vector3(0, 0, 1);
  for (let i = 0; i <= wellen; i++) {
    const p = kurve.getPointAt(i / wellen);
    const ring3 = new TorusGeometry(r * 0.86, r * 0.2, 4, 10).applyQuaternion(new Quaternion().setFromUnitVectors(zAchse, kurve.getTangentAt(i / wellen)));
    S.klein(mat, ring3, [p.x, p.y, p.z]);
  }
}

/** Pumpstutzen (T-Stück mit Kragen um das Rohr), Wellschlauch und kleine Vorpumpe hinter der Bank */
export function pumpeTeile(S: Sammler, w: Stoffe, x: number, y: number) {
  S.teil(w.alu, ringX(0.042, 0.0485, 0.022, 44), [x, y, 0]);
  S.teil(w.alu, walze(0.012, 0.03, 24), [x, y - 0.059, 0]);
  S.teil(w.alu, walze(0.018, 0.006, 24), [x, y - 0.074, 0]);
  S.klein(w.chrom, walze(0.019, 0.0025, 24), [x, y - 0.0782, 0]);
  const px = x + 0.02, pz = -0.17;
  wellSchlauch(S, w.eloxal, [[x, y - 0.079, 0], [x, 0.03, -0.022], [x, 0.028, -0.06], [x + 0.005, 0.07, -0.105], [px - 0.012, 0.106, -0.145], [px - 0.012, 0.09, pz]], 0.0095, 26);
  // Vorpumpe: Grundplatte, Ölkasten, Motor mit Kühlrippen
  S.teil(w.schwarz, kasten(0.15, 0.008, 0.082, 0.002), [px + 0.012, 0.004, pz]);
  S.teil(w.lack, kasten(0.066, 0.064, 0.064, 0.008), [px - 0.022, 0.04, pz]);
  S.teil(w.alu, walze(0.012, 0.012, 20), [px - 0.012, 0.078, pz]);
  S.klein(w.messing, walze(0.005, 0.008, 10), [px - 0.042, 0.076, pz]);
  S.teil(w.dunkel, rolle(0.028, 0.062, 28), [px + 0.043, 0.04, pz]);
  for (let i = 0; i < 6; i++) S.klein(w.alu, ringX(0.027, 0.0315, 0.0025, 20), [px + 0.022 + i * 0.0085, 0.04, pz]);
  S.klein(w.schwarz, rolle(0.022, 0.008, 24), [px + 0.078, 0.04, pz]);
}
