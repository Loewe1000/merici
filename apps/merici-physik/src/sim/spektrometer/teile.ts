// Bauteile des Gitterspektrometers (Goniometer): Dreifuß aus Guss mit Stellschrauben, Spaltkopf mit Mikrometerschraube, Kollimator, Gittertisch,
// Fernrohr mit Trieb und Feintrieb, Lampen auf Stativfüßen, Hochspannungsgerät und Gasbrenner. Feste Teile werden je Werkstoff zusammengefasst.
// Alle Funktionen legen ihre Teile in einen Sammler (ui/optikteile); Maße in m, Strahl in der Höhe AXH, Tischplatte bei y = 0.
import { CylinderGeometry, type BufferGeometry, type Material } from "three";
import { drehkoerper, type Profil } from "../ui/bausatz";
import { raendel } from "../ui/laborteile";
import { kasten, ring, walze, type Sammler } from "../ui/optikteile";

export const AXH = 0.09;
export const X_SPALT = -0.3, X_LINSE = -0.075;
/** Radius des Teilkreises und Höhe seiner Oberseite */
export const R_KREIS = 0.135, Y_KREIS = 0.04;

export interface Stoffe { guss: Material; eloxal: Material; schwarz: Material; chrom: Material; alu: Material; messing: Material; gummi: Material }

const Q = Math.PI / 2;
const dreh = (p: Profil, seg = 28): BufferGeometry => drehkoerper(p, seg);
/** Rohr oder Drehteil mit Achse entlang x */
const laengs = (s: Sammler, m: Material, g: BufferGeometry, x: number, y: number, z = 0) => s.teil(m, g, [x, y, z], [0, 0, -Q]);
/** Rändelknopf mit Achse entlang z, Fuß bei z, wächst nach +z (richtung 1) oder −z (−1) */
function knopfZ(s: Sammler, m: Material, kappe: Material, x: number, y: number, z: number, r: number, richtung: 1 | -1 = 1) {
  s.teil(m, raendel(r, r * 0.9, 16), [x, y, z], [richtung * Q, 0, 0]);
  s.teil(kappe, walze(r * 0.55, r * 0.3, 16), [x, y, z + richtung * r], [Q, 0, 0]);
}

/** Schwerer Stativfuß mit polierter Stange bis `oben` */
export function fuss(s: Sammler, w: Stoffe, x: number, z: number, oben: number, r = 0.024) {
  s.teil(w.gummi, walze(r * 0.86, 0.003, 28), [x, 0.0015, z]);
  s.teil(w.guss, dreh([[r, 0.003], [r, 0.008], [r * 0.82, 0.0115], [0.0085, 0.015], [0.0075, 0.024], [0, 0.024]]), [x, 0, z]);
  if (oben > 0.022) s.teil(w.chrom, walze(0.0042, oben - 0.022, 14), [x, (oben + 0.022) / 2, z]);
}

/** Dreifuß aus Guss unter dem Teilkreis, ein Bein trägt die Säule des Kollimators */
export function dreifuss(s: Sammler, deko: Sammler, w: Stoffe) {
  s.teil(w.guss, dreh([[0.05, 0.007], [0.054, 0.012], [0.052, 0.019], [0.034, 0.024], [0.03, 0.03], [0, 0.03]], 40));
  deko.teil(w.messing, ring(0.02, 0.033, 0.003), [0, 0.0298, 0]);
  for (const [grad, l] of [[180, 0.228], [60, 0.12], [-60, 0.162]] as const) {
    const c = Math.cos((grad * Math.PI) / 180), n = -Math.sin((grad * Math.PI) / 180);
    s.teil(w.guss, kasten(l - 0.02, 0.012, 0.026, 0.005), [(c * (l + 0.02)) / 2, 0.015, (n * (l + 0.02)) / 2], [0, Math.atan2(-n, c), 0]);
    const x = c * l, z = n * l;
    s.teil(w.guss, walze(0.0145, 0.016, 24), [x, 0.015, z]);
    s.teil(w.gummi, walze(0.011, 0.004, 20), [x, 0.002, z]);
    deko.teil(w.chrom, walze(0.0032, 0.028, 10), [x, 0.018, z]);
    deko.teil(w.messing, raendel(0.0095, 0.0055, 18), [x, 0.0235, z]);
  }
  // Säule des Kollimators mit Sattel und Rohrschelle
  s.teil(w.guss, dreh([[0.014, 0.019], [0.014, 0.024], [0.0095, 0.03], [0.0085, AXH - 0.03], [0, AXH - 0.03]]), [-0.19, 0, 0]);
  s.teil(w.eloxal, kasten(0.024, 0.01, 0.032, 0.002), [-0.19, AXH - 0.027, 0]);
  s.teil(w.eloxal, ring(0.0222, 0.0252, 0.012), [-0.19, AXH, 0], [0, 0, Q]);
  s.teil(w.chrom, walze(0.003, 0.006, 6), [-0.19, AXH + 0.027, 0]);
}

/** Spaltkopf, Ringe und Trieb des Kollimators (das Rohr selbst ist durchsichtig und liegt in der Szene) */
export function kollimator(s: Sammler, w: Stoffe) {
  // Spaltkopf: Flansch, zwei Schneiden und Mikrometerschraube für die Spaltbreite
  laengs(s, w.eloxal, ring(0.017, 0.027, 0.007), X_SPALT + 0.0065, AXH);
  laengs(s, w.messing, ring(0.0215, 0.0245, 0.008), X_SPALT + 0.0135, AXH);
  for (const q of [1, -1]) {
    s.teil(w.eloxal, kasten(0.005, 0.05, 0.022, 0.001), [X_SPALT, AXH, q * 0.0118]);
    for (const h of [-0.017, 0.017]) s.teil(w.chrom, walze(0.0022, 0.002, 8), [X_SPALT - 0.003, AXH + h, q * 0.0155], [0, 0, Q]);
  }
  s.teil(w.chrom, walze(0.0042, 0.016, 14), [X_SPALT + 0.002, AXH, 0.032], [Q, 0, 0]);
  s.teil(w.alu, walze(0.0062, 0.008, 18), [X_SPALT + 0.002, AXH, 0.043], [Q, 0, 0]);
  knopfZ(s, w.schwarz, w.chrom, X_SPALT + 0.002, AXH, 0.047, 0.0072);
  // Objektivfassung
  laengs(s, w.eloxal, ring(0.0212, 0.0258, 0.014), X_LINSE - 0.008, AXH);
  laengs(s, w.messing, ring(0.0212, 0.0262, 0.003), X_LINSE - 0.001, AXH);
  // Trieb zum Scharfstellen unter dem Rohr
  s.teil(w.eloxal, kasten(0.018, 0.012, 0.022, 0.002), [-0.125, AXH - 0.026, 0]);
  s.teil(w.chrom, walze(0.0026, 0.04, 8), [-0.125, AXH - 0.028, 0], [Q, 0, 0]);
  for (const q of [1, -1] as const) knopfZ(s, w.schwarz, w.chrom, -0.125, AXH - 0.028, q * 0.018, 0.0085, q);
}

/** Gittertisch mit drei Stellschrauben und Rahmen für das Strichgitter */
export function gittertisch(s: Sammler, deko: Sammler, w: Stoffe) {
  s.teil(w.eloxal, walze(0.031, 0.003, 36), [0, Y_KREIS + 0.0018, 0]);
  for (const g of [90, 210, 330]) {
    const x = 0.024 * Math.cos((g * Math.PI) / 180), z = 0.024 * Math.sin((g * Math.PI) / 180);
    deko.teil(w.chrom, raendel(0.0048, 0.0038, 14), [x, Y_KREIS + 0.0033, z]);
  }
  s.teil(w.messing, dreh([[0.012, 0.0032], [0.012, 0.007], [0.035, 0.007], [0.036, 0.008], [0.036, 0.011], [0.035, 0.012], [0, 0.012]], 40), [0, Y_KREIS, 0]);
  s.teil(w.eloxal, kasten(0.013, 0.012, 0.05, 0.002), [0, Y_KREIS + 0.018, 0]);
  for (const q of [1, -1]) {
    s.teil(w.eloxal, kasten(0.0044, 0.06, 0.0046, 0.0008), [0, AXH + 0.005, q * 0.0212]);
    deko.teil(w.messing, raendel(0.0034, 0.0032, 12), [0, Y_KREIS + 0.024, q * 0.0142]);
  }
  s.teil(w.eloxal, kasten(0.0044, 0.005, 0.047, 0.0008), [0, AXH + 0.0362, 0]);
}

/** Arm, der sich um das Gitter dreht: Nabe, Leiste und Feintrieb. Er trägt den Nonius (in der Szene) */
export function schwenkarm(s: Sammler, w: Stoffe) {
  s.teil(w.eloxal, kasten(0.17, 0.006, 0.022, 0.0012), [0.11, Y_KREIS + 0.0105, 0]);
  for (const x of [0.178, 0.19]) s.teil(w.schwarz, walze(0.0026, 0.0012, 10), [x, Y_KREIS + 0.0138, -0.005]);
  // Feintrieb: Lagerbock an der Armseite, Spindel, geteilte Trommel und Rändelknopf
  s.teil(w.eloxal, kasten(0.016, 0.01, 0.009, 0.0018), [0.168, Y_KREIS + 0.01, 0.013]);
  s.teil(w.chrom, walze(0.0042, 0.008, 12), [0.168, Y_KREIS + 0.01, 0.02], [Q, 0, 0]);
  s.teil(w.alu, walze(0.0082, 0.006, 24), [0.168, Y_KREIS + 0.01, 0.026], [Q, 0, 0]);
  knopfZ(s, w.messing, w.chrom, 0.168, Y_KREIS + 0.01, 0.029, 0.0112);
}

/** Fernrohr samt Säule auf dem Arm */
export function fernrohr(s: Sammler, w: Stoffe) {
  const x0 = 0.15;
  s.teil(w.eloxal, walze(0.0105, 0.006, 24), [x0, Y_KREIS + 0.0165, 0]);
  s.teil(w.chrom, walze(0.0055, AXH - 0.02 - Y_KREIS - 0.0165, 16), [x0, (AXH - 0.02 + Y_KREIS + 0.0165) / 2, 0]);
  s.teil(w.eloxal, kasten(0.022, 0.009, 0.026, 0.002), [x0, AXH - 0.019, 0]);
  laengs(s, w.eloxal, ring(0.016, 0.0188, 0.012), x0, AXH);
  // Objektivfassung mit Taukappe, Rohr, Auszug und Okular
  laengs(s, w.eloxal, ring(0.018, 0.021, 0.014), 0.078, AXH);
  laengs(s, w.messing, dreh([[0.021, 0], [0.0215, 0.001], [0.0215, 0.005], [0.0195, 0.008], [0.0162, 0.012], [0, 0.012]]), 0.085, AXH);
  laengs(s, w.schwarz, walze(0.016, 0.11, 32), 0.151, AXH);
  laengs(s, w.messing, ring(0.0158, 0.0172, 0.004), 0.121, AXH);
  laengs(s, w.messing, dreh([[0.0165, 0], [0.0172, 0.001], [0.0172, 0.005], [0.012, 0.009], [0, 0.009]]), 0.202, AXH);
  laengs(s, w.chrom, walze(0.0092, 0.016, 24), 0.217, AXH);
  laengs(s, w.messing, ring(0.008, 0.0112, 0.004), 0.2245, AXH);
  laengs(s, w.schwarz, raendel(0.0118, 0.013, 26), 0.226, AXH);
  laengs(s, w.gummi, dreh([[0.0105, 0], [0.011, 0.003], [0.0145, 0.01], [0.0138, 0.0115], [0.006, 0.0085], [0, 0.0085]]), 0.239, AXH);
  // Trieb zum Scharfstellen unter dem Rohr
  s.teil(w.eloxal, kasten(0.014, 0.011, 0.02, 0.002), [0.19, AXH - 0.019, 0]);
  s.teil(w.chrom, walze(0.0024, 0.036, 8), [0.19, AXH - 0.021, 0], [Q, 0, 0]);
  for (const q of [1, -1] as const) knopfZ(s, w.schwarz, w.chrom, 0.19, AXH - 0.021, q * 0.016, 0.0075, q);
}

/** Bunsenbrenner mit Luftregler, Schlauchtülle und Halter für das Salzstäbchen. Die Flamme liegt in der Szene */
export function brenner(s: Sammler, w: Stoffe, salz: Material) {
  s.teil(w.guss, dreh([[0.026, 0], [0.026, 0.005], [0.021, 0.008], [0.01, 0.012], [0.009, 0.017], [0, 0.017]]));
  s.teil(w.messing, walze(0.0062, 0.041, 20), [0, 0.0365, 0]);
  s.teil(w.chrom, ring(0.006, 0.009, 0.011), [0, 0.0245, 0]);
  for (const g of [-0.6, 0.9, 2.6]) s.teil(w.schwarz, walze(0.0022, 0.0012, 10), [0.009 * Math.sin(g), 0.0245, 0.009 * Math.cos(g)], [Q, g, 0]);
  s.teil(w.messing, ring(0.0052, 0.0075, 0.004), [0, 0.056, 0]);
  s.teil(w.chrom, walze(0.0036, 0.022, 12), [0, 0.012, -0.018], [Q, 0, 0]);
  // Halter am Brennerrohr, Stäbchen mit Salzperle am Flammenrand
  s.teil(w.chrom, ring(0.0062, 0.0082, 0.004), [0, 0.044, 0]);
  s.teil(w.chrom, walze(0.0011, 0.031, 6), [0, 0.0575, -0.018]);
  s.teil(w.chrom, walze(0.0011, 0.011, 6), [0, 0.044, -0.0125], [Q, 0, 0]);
  s.teil(salz, walze(0.0014, 0.015, 8), [0, 0.0728, -0.0112], [Q, 0, 0]);
}

/** Haltebügel aus Isolierstoff: reicht von der Lampe nach hinten (bis z = −tief), dort sitzt die Buchse */
export function halter(s: Sammler, w: Stoffe, y: number, tief: number, breite = 0.022) {
  s.teil(w.schwarz, kasten(breite, 0.012, tief, 0.0025), [0, y, -tief / 2]);
  s.teil(w.chrom, walze(0.003, 0.0016, 10), [0, y + 0.0068, -tief * 0.6]);
}

/** Blendschirm hinter der Spektralröhre (offen nach vorn und zum Spalt) */
export const schirm = () => new CylinderGeometry(0.023, 0.023, 0.096, 24, 1, true, Math.PI * 0.75, Math.PI);
