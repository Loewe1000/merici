/**
 * Netzwerkzentrale: Modelle des Dioramas (Bauweise wie Treibgut, siehe ../welt). Jedes Modell steht mit den Füßen auf y = 0, blickt nach
 * +z und ist EIN Netz. Nur Weiche, Fahnen, Lampen und Päckchen bewegen sich einzeln.
 */
import { Bau, Q, bretterwand, dielen, FARBE, zahnrad, type V3 } from "../welt";

/** Leitungen nach Nummer des Anschlusses: Farbe des Rohrs und dunklere Farbe der Nummernschilder (weiße Schrift darauf ist gut lesbar). */
export const LEITUNG = [
  { rohr: "#3f86c6", schild: "#2b5f93" },
  { rohr: "#ee9040", schild: "#a8500e" },
  { rohr: "#9d7ccb", schild: "#694799" },
  { rohr: "#2fa79c", schild: "#14695f" },
  { rohr: "#e67f9c", schild: "#a83a5e" },
] as const;
export const leitung = (nr: number) => LEITUNG[(((nr - 1) % LEITUNG.length) + LEITUNG.length) % LEITUNG.length];

export type HausArt = "buero" | "labor" | "bibliothek" | "mensa" | "halle" | "werkstatt" | "internet" | "rechner" | "client" | "dns" | "server" | "serverhaus" | "speicher" | "geraete" | "haus";
/** Höhe, über der das Schild schwebt */
export const HOEHE: Record<HausArt, number> = { buero: 2.45, labor: 2.05, bibliothek: 2.05, mensa: 1.75, halle: 1.75, werkstatt: 1.85, internet: 3.0, rechner: 1.85, client: 1.75, dns: 2.15, server: 2.25, serverhaus: 2.75, speicher: 1.2, geraete: 1.45, haus: 2.05 };

const GLAS = "#a9dcea";
const GLAS_TIEF = "#5b93ab";

/** Haus mit Fensterscheiben als eigenem Netz: Am Abend brennt dahinter Licht. */
class HausBau extends Bau {
  readonly scheiben = new Bau();
}
function fenster(b: HausBau, x: number, y: number, z: number, w = 0.3, h = 0.34): void {
  b.scheiben.quader(w, h, 0.05, GLAS_TIEF, { p: [x, y, z + 0.015] }, 0).quader(w * 0.42, h * 0.8, 0.02, GLAS, { p: [x - w * 0.2, y, z + 0.035] }, 0);
  b.quader(w + 0.09, h + 0.09, 0.05, FARBE.segel, { p: [x, y, z] }, 0.02).quader(w + 0.16, 0.05, 0.11, FARBE.holzHell, { p: [x, y - h / 2 - 0.05, z + 0.03] }, 0.015);
}
function tuer(b: Bau, x: number, z: number, farbe: string, h = 0.62): void {
  b.quader(0.46, h + 0.08, 0.06, FARBE.segel, { p: [x, h / 2 + 0.14, z] }, 0.02).quader(0.34, h, 0.06, farbe, { p: [x, h / 2 + 0.12, z + 0.02] }, 0.02).kugel(0.03, FARBE.messing, { p: [x + 0.1, h / 2 + 0.12, z + 0.06] }, 8).quader(0.62, 0.08, 0.3, FARBE.steinHell, { p: [x, 0.09, z + 0.14] }, 0.02);
}
function sockel(b: Bau, breite: number, tiefe: number): void {
  b.quader(breite, 0.12, tiefe, FARBE.steinHell, { p: [0, 0.05, 0] }, 0.04);
}
/** Gestreifte Markise nach vorn */
function markise(b: Bau, breite: number, y: number, z: number, farbe: string): void {
  const n = Math.round(breite / 0.2);
  for (let i = 0; i < n; i++) b.quader(breite / n, 0.04, 0.46, i % 2 ? farbe : FARBE.segel, { p: [-breite / 2 + ((i + 0.5) * breite) / n, y, z + 0.2], r: [0.42, 0, 0] }, 0.012);
}
/** Satteldach mit First längs x */
function satteldach(b: Bau, breite: number, tiefe: number, y: number, h: number, farbe: string, dunkel: string): void {
  b.platte([[-tiefe / 2 + 0.04, 0], [tiefe / 2 - 0.04, 0], [0, h]], breite - 0.12, FARBE.cremeDunkel, { p: [0, y, 0], r: [0, Q, 0] });
  const lang = Math.hypot(tiefe / 2, h) + 0.16;
  const w = Math.atan2(h, tiefe / 2);
  for (const s of [-1, 1]) {
    b.quader(breite + 0.2, 0.09, lang, farbe, { p: [0, y + h / 2 + 0.03, (s * tiefe) / 4], r: [s * w, 0, 0] }, 0.03);
    for (const q of [-0.3, 0, 0.3]) b.quader(breite + 0.22, 0.03, 0.05, dunkel, { p: [0, y + h / 2 + 0.085 - q * h * 0.92, (s * tiefe) / 4 + (s * q * tiefe) / 2], r: [s * w, 0, 0] }, 0);
  }
  b.quader(breite + 0.24, 0.1, 0.14, dunkel, { p: [0, y + h + 0.07, 0] }, 0.03);
}
function schornstein(b: Bau, x: number, y: number, z: number): void {
  b.quader(0.22, 0.56, 0.22, FARBE.ziegel, { p: [x, y, z] }, 0.03).quader(0.3, 0.08, 0.3, FARBE.steinHell, { p: [x, y + 0.29, z] }, 0.02);
}

const HAEUSER: Record<Exclude<HausArt, "rechner" | "client" | "server" | "serverhaus" | "speicher" | "dns" | "geraete">, (b: HausBau) => void> = {
  buero(b) {
    sockel(b, 1.95, 1.55);
    b.quader(1.75, 1.95, 1.35, FARBE.creme, { p: [0, 1.07, 0] }, 0.05);
    for (const y of [0.78, 1.4, 1.98]) b.quader(1.8, 0.07, 1.4, y > 1.9 ? FARBE.blauDunkel : "#d8b98c", { p: [0, y + 0.03, 0] }, 0.02);
    for (const y of [1.13, 1.72]) for (const x of [-0.55, 0, 0.55]) fenster(b, x, y, 0.69, 0.32, 0.36);
    for (const x of [-0.6, 0.6]) fenster(b, x, 0.5, 0.69, 0.3, 0.3);
    for (const y of [0.5, 1.13, 1.72]) for (const s of [-1, 1]) b.scheiben.quader(0.05, 0.34, 0.7, GLAS_TIEF, { p: [s * 0.875, y, 0] }, 0);
    tuer(b, 0, 0.69, FARBE.blau, 0.56);
    b.quader(0.7, 0.05, 0.34, FARBE.blau, { p: [0, 0.8, 0.84] }, 0.02).quader(1.5, 0.12, 1.1, FARBE.metallHell, { p: [0, 2.09, 0] }, 0.03).quader(0.42, 0.24, 0.36, FARBE.metall, { p: [-0.38, 2.24, -0.1] }, 0.04).rohr(0.11, 0.11, 0.04, FARBE.dunkel, { p: [-0.38, 2.37, -0.1] }, 12).quader(0.3, 0.16, 0.3, FARBE.gras, { p: [0.42, 2.2, 0.1] }, 0.05);
  },
  labor(b) {
    sockel(b, 2.1, 1.6);
    b.quader(1.9, 1.05, 1.4, "#e6f1ee", { p: [0, 0.62, 0] }, 0.06).quader(1.96, 0.12, 1.46, FARBE.petrol, { p: [0, 1.17, 0] }, 0.03);
    for (const x of [-0.62, 0.62]) fenster(b, x, 0.66, 0.71, 0.42, 0.44);
    tuer(b, 0, 0.71, FARBE.petrol, 0.6);
    // Kuppel und Abzüge
    b.kugel(0.52, GLAS, { p: [-0.36, 1.2, 0], s: [1, 0.95, 1] }, 18).ring(0.52, 0.04, FARBE.segel, { p: [-0.36, 1.24, 0], r: [Q, 0, 0] }).ring(0.5, 0.025, FARBE.segel, { p: [-0.36, 1.22, 0] }).ring(0.5, 0.025, FARBE.segel, { p: [-0.36, 1.22, 0], r: [0, Q, 0] });
    for (const [x, h] of [[0.4, 0.5], [0.66, 0.66]] as const) b.rohr(0.09, 0.1, h, FARBE.metallHell, { p: [x, 1.2 + h / 2, -0.25] }, 10).kegel(0.16, 0.12, FARBE.petrolDunkel, { p: [x, 1.28 + h, -0.25] }, 10);
    // Kolben als Zeichen des Hauses
    b.profil([[0, 0], [0.2, 0], [0.22, 0.05], [0.07, 0.26], [0.07, 0.4], [0.1, 0.42], [0, 0.42]], "#7fd6b4", { p: [0.52, 1.22, 0.42] }, 14);
  },
  bibliothek(b) {
    sockel(b, 2.2, 1.7);
    b.quader(1.9, 1.15, 1.3, FARBE.ziegel, { p: [0, 0.68, -0.08] }, 0.04);
    for (const s of [-1, 1]) for (const x of [0.42, 0.82]) b.rohr(0.085, 0.1, 1.02, FARBE.segel, { p: [s * x, 0.68, 0.68] }, 12).quader(0.25, 0.08, 0.25, FARBE.segel, { p: [s * x, 1.2, 0.68] }, 0.02).quader(0.25, 0.08, 0.25, FARBE.segel, { p: [s * x, 0.17, 0.68] }, 0.02);
    b.quader(2.08, 0.14, 1.72, FARBE.segel, { p: [0, 1.29, 0.02] }, 0.03);
    b.platte([[-1.04, 0], [1.04, 0], [0, 0.5]], 1.6, FARBE.segel, { p: [0, 1.36, 0.02] }).platte([[-0.74, 0], [0.74, 0], [0, 0.34]], 0.05, FARBE.ziegel, { p: [0, 1.42, 0.84] });
    for (const s of [-1, 1]) b.quader(1.24, 0.08, 1.74, FARBE.rotDunkel, { p: [s * 0.53, 1.65, 0.02], r: [0, 0, -s * 0.448] }, 0.02);
    // Aufgeschlagenes Buch im Giebel
    b.quader(0.2, 0.2, 0.04, FARBE.papier, { p: [-0.1, 1.55, 0.89], r: [0, 0.3, 0] }, 0.01).quader(0.2, 0.2, 0.04, FARBE.papier, { p: [0.1, 1.55, 0.89], r: [0, -0.3, 0] }, 0.01);
    for (const x of [-0.62, 0.62]) fenster(b, x, 0.72, 0.58, 0.24, 0.5);
    tuer(b, 0, 0.58, FARBE.holzDunkel, 0.7);
    for (let i = 0; i < 2; i++) b.quader(1.2 - i * 0.16, 0.07, 0.2, FARBE.steinHell, { p: [0, 0.04 + i * 0.05, 0.98 - i * 0.12] }, 0.02);
  },
  mensa(b) {
    sockel(b, 2.2, 1.6);
    b.quader(2, 0.95, 1.35, "#f7dc9f", { p: [0, 0.58, 0] }, 0.05).quader(2.12, 0.14, 1.48, FARBE.rotDunkel, { p: [0, 1.11, 0] }, 0.03);
    b.quader(1.1, 0.46, 0.06, FARBE.segel, { p: [-0.36, 0.62, 0.68] }, 0.02);
    b.scheiben.quader(1, 0.36, 0.06, GLAS_TIEF, { p: [-0.36, 0.62, 0.7] }, 0).quader(0.34, 0.3, 0.02, GLAS, { p: [-0.62, 0.62, 0.735] }, 0);
    tuer(b, 0.62, 0.68, FARBE.rot, 0.58);
    markise(b, 2, 0.98, 0.7, FARBE.rot);
    schornstein(b, 0.66, 1.4, -0.3);
    // Topf auf dem Dach
    b.profil([[0, 0], [0.24, 0], [0.27, 0.06], [0.27, 0.24], [0, 0.24]], FARBE.metallHell, { p: [-0.3, 1.18, 0] }, 16).rohr(0.29, 0.29, 0.04, FARBE.metall, { p: [-0.3, 1.44, 0] }, 16).kugel(0.05, FARBE.rot, { p: [-0.3, 1.5, 0] }, 8).ring(0.05, 0.02, FARBE.metall, { p: [-0.59, 1.34, 0] }).ring(0.05, 0.02, FARBE.metall, { p: [-0.01, 1.34, 0] });
  },
  halle(b) {
    sockel(b, 2.2, 1.6);
    b.quader(2, 0.72, 1.36, "#cfe0c8", { p: [0, 0.46, 0] }, 0.04);
    b.rohr(0.72, 0.72, 2.08, FARBE.orange, { p: [0, 0.8, 0], r: [0, 0, Q], s: [0.95, 1, 1] }, 24);
    for (const x of [-0.96, -0.48, 0, 0.48, 0.96]) b.ring(0.73, 0.035, FARBE.segel, { p: [x, 0.8, 0], r: [0, Q, 0], s: [1, 0.95, 1] });
    for (const x of [-0.66, 0.66]) fenster(b, x, 0.56, 0.71, 0.4, 0.26);
    tuer(b, 0, 0.71, FARBE.holzDunkel, 0.54);
    b.rohr(0.03, 0.04, 0.5, FARBE.metallHell, { p: [0, 1.66, 0] }, 8).kugel(0.09, FARBE.messing, { p: [0, 1.94, 0] }, 12);
  },
  werkstatt(b) {
    sockel(b, 2.2, 1.6);
    bretterwand(b, 2, 1, { y: 0.1, z: 0.62, brett: 0.25, farben: [FARBE.holzHell, FARBE.holz] });
    b.quader(1.96, 1, 1.2, FARBE.holz, { p: [0, 0.6, -0.04] }, 0.03);
    for (let i = 0; i < 3; i++) b.platte([[-0.35, 0], [0.35, 0], [-0.35, 0.44]], 1.4, i % 2 ? "#5c8f93" : FARBE.petrol, { p: [-0.66 + i * 0.67, 1.1, 0] }).quader(0.03, 0.34, 1.2, GLAS, { p: [-1.02 + i * 0.67, 1.3, 0] }, 0);
    b.quader(0.9, 0.66, 0.05, FARBE.metall, { p: [-0.4, 0.46, 0.7] }, 0.02);
    for (const y of [0.24, 0.4, 0.56, 0.72]) b.quader(0.9, 0.03, 0.03, FARBE.metallHell, { p: [-0.4, y, 0.735] }, 0);
    zahnrad(b, 0.24, 9, FARBE.messing, [0.56, 0.72, 0.74], 0.08);
  },
  /** Postamt fürs Internet: Turm mit Weltkugel und Schüssel */
  internet(b) {
    b.rohr(1.02, 1.1, 0.16, FARBE.steinHell, { p: [0, 0.07, 0] }, 24);
    b.quader(1.6, 0.8, 1.1, FARBE.gelb, { p: [0, 0.52, -0.05] }, 0.06).quader(1.7, 0.1, 1.2, FARBE.segel, { p: [0, 0.95, -0.05] }, 0.03);
    b.rohr(0.42, 0.56, 1.0, FARBE.creme, { p: [0, 1.46, -0.1] }, 18).ring(0.47, 0.05, FARBE.rot, { p: [0, 1.62, -0.1], r: [Q, 0, 0] }).rohr(0.56, 0.48, 0.12, FARBE.rotDunkel, { p: [0, 2.0, -0.1] }, 18);
    b.kugel(0.44, "#4aa3c9", { p: [0, 2.46, -0.1] }, 20);
    for (const [x, y, z, r] of [[-0.2, 0.16, 0.33, 0.17], [0.2, -0.05, 0.37, 0.15], [-0.06, -0.24, 0.35, 0.12], [0.34, 0.2, 0.16, 0.14], [-0.38, -0.08, 0.12, 0.15]] as const) b.klumpen(r, FARBE.gras, { p: [x, 2.46 + y, z - 0.1], s: [1, 0.8, 0.45] });
    b.ring(0.54, 0.028, FARBE.messing, { p: [0, 2.46, -0.1], r: [1.15, 0.35, 0] }).ring(0.54, 0.028, FARBE.messing, { p: [0, 2.46, -0.1], r: [1.15, -0.6, 0.4] });
    tuer(b, 0, 0.5, FARBE.rotDunkel, 0.52);
    for (const s of [-1, 1]) b.quader(0.42, 0.3, 0.05, FARBE.weiss, { p: [s * 0.53, 0.56, 0.51] }, 0.02).platte([[-0.2, 0.14], [0.2, 0.14], [0, -0.03]], 0.03, FARBE.cremeDunkel, { p: [s * 0.53, 0.56, 0.54] }).kugel(0.035, FARBE.rot, { p: [s * 0.53, 0.55, 0.56] }, 8);
    b.rohr(0.03, 0.03, 0.4, FARBE.metall, { p: [0.62, 1.15, -0.15] }, 8).profil([[0, 0], [0.14, 0.03], [0.27, 0.12], [0.25, 0.13], [0.13, 0.06], [0, 0.04]], FARBE.segel, { p: [0.66, 1.34, -0.1], r: [0.7, 0, -0.5] }, 16);
  },
  haus(b) {
    sockel(b, 1.9, 1.6);
    b.quader(1.65, 0.95, 1.3, FARBE.creme, { p: [0, 0.58, 0] }, 0.05);
    satteldach(b, 1.75, 1.5, 1.03, 0.62, FARBE.rot, FARBE.rotDunkel);
    for (const x of [-0.52, 0.52]) fenster(b, x, 0.66, 0.66);
    tuer(b, 0, 0.66, FARBE.petrol, 0.6);
    schornstein(b, 0.52, 1.6, -0.3);
  },
};

/** Bildschirm mit Tastatur; der leuchtende Schirm (`SCHIRM`) ist ein eigenes Netz. */
export const SCHIRM: Record<"rechner" | "client", { p: V3; b: number; h: number }> = {
  rechner: { p: [0, 1.0, 0.375], b: 0.98, h: 0.68 },
  client: { p: [0, 1.0, 0.375], b: 1.06, h: 0.68 },
};
function rechner(b: Bau, gehaeuse: string, akzent: string, breite: number): void {
  dielen(b, 2, 1.7, { y: 0.14, brett: 0.34 });
  b.quader(breite + 0.28, 1.0, 0.72, gehaeuse, { p: [0, 1.0, 0] }, 0.09).quader(breite + 0.06, 0.76, 0.05, FARBE.dunkel, { p: [0, 1.0, 0.35] }, 0.05).quader(breite * 0.72, 0.7, 0.3, FARBE.cremeDunkel, { p: [0, 1.0, -0.42] }, 0.08);
  b.rohr(0.17, 0.26, 0.28, akzent, { p: [0, 0.37, 0] }, 14).rohr(0.42, 0.44, 0.07, akzent, { p: [0, 0.2, 0] }, 18);
  b.kugel(0.035, FARBE.rot, { p: [breite / 2 - 0.02, 0.56, 0.36] }, 8).kugel(0.035, FARBE.gelb, { p: [breite / 2 - 0.14, 0.56, 0.36] }, 8);
  b.quader(1.05, 0.09, 0.36, FARBE.creme, { p: [-0.1, 0.2, 0.62], r: [0.08, 0, 0] }, 0.03);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) b.quader(0.11, 0.04, 0.075, i === 6 && r === 2 ? akzent : FARBE.metallHell, { p: [-0.52 + i * 0.138, 0.255 - r * 0.009, 0.52 + r * 0.1], r: [0.08, 0, 0] }, 0);
  b.kugel(0.1, FARBE.creme, { p: [0.68, 0.18, 0.62], s: [0.8, 0.55, 1.1] }, 12);
}
function schrank(b: Bau, x: number, z: number, h: number, farbe: string, n: number): void {
  b.quader(0.92, h, 0.8, farbe, { p: [x, h / 2 + 0.1, z] }, 0.06).quader(0.76, h - 0.2, 0.05, FARBE.metallDunkel, { p: [x, h / 2 + 0.1, z + 0.39] }, 0.03);
  const f = (h - 0.28) / n;
  for (let i = 0; i < n; i++) {
    const y = 0.24 + (i + 0.5) * f;
    b.quader(0.68, f * 0.76, 0.06, FARBE.metallHell, { p: [x, y, z + 0.41] }, 0.02);
    for (let k = 0; k < 3; k++) b.quader(0.1, f * 0.18, 0.02, FARBE.metallDunkel, { p: [x - 0.24 + k * 0.14, y - f * 0.12, z + 0.445] }, 0);
    b.kugel(0.032, i % 3 === 1 ? FARBE.gelb : "#6be08a", { p: [x + 0.26, y + f * 0.1, z + 0.45] }, 8);
  }
}
/** Aufgeschlagenes Verzeichnis (Telefonbuch des Netzes) */
function buch(b: Bau, y: number, z: number, s: number, neigung = 0.62): void {
  const c = Math.cos(neigung), n = Math.sin(neigung);
  const ort = (u: number, v: number, w: number): V3 => [u * s, y + (v * n + w * c) * s, z + (-v * c + w * n) * s];
  b.quader(1.5 * s, 0.07 * s, 1.0 * s, FARBE.rotDunkel, { p: ort(0, 0, -0.05), r: [neigung, 0, 0] }, 0.03);
  for (const q of [-1, 1]) {
    b.quader(0.68 * s, 0.1 * s, 0.9 * s, FARBE.papier, { p: ort(q * 0.35, 0, 0.03), r: [neigung, 0, q * 0.07] }, 0.03);
    for (let i = 0; i < 5; i++) b.quader((i % 2 ? 0.44 : 0.5) * s, 0.015 * s, 0.035 * s, i === 0 ? FARBE.rot : FARBE.metall, { p: ort(q * 0.35 - (i % 2 ? 0.03 : 0), 0.3 - i * 0.14, 0.095), r: [neigung, 0, q * 0.07] }, 0);
    for (let i = 0; i < 3; i++) b.quader(0.08 * s, 0.05 * s, 0.17 * s, [FARBE.gelb, FARBE.gras, FARBE.blau][i], { p: ort(q * 0.72, 0.28 - i * 0.24, 0.02), r: [neigung, 0, 0] }, 0.01);
  }
}

export function haus(art: HausArt, dienst?: "web" | "dns" | "dhcp"): HausBau {
  const b = new HausBau();
  switch (art) {
    case "rechner": rechner(b, FARBE.creme, FARBE.petrol, 0.98); return b;
    case "client":
      rechner(b, "#f5c9a8", FARBE.rot, 1.06);
      b.rohr(0.018, 0.018, 0.42, FARBE.metall, { p: [0.5, 1.68, 0], r: [0, 0, -0.35] }, 6).kugel(0.06, FARBE.rot, { p: [0.575, 1.88, 0] }, 10);
      return b;
    case "server":
      b.quader(1.2, 0.14, 1.1, FARBE.steinHell, { p: [0, 0.06, 0] }, 0.04);
      schrank(b, 0, 0, 1.8, FARBE.blauDunkel, 5);
      b.quader(1, 0.1, 0.88, FARBE.gelb, { p: [0, 1.95, 0] }, 0.03).rohr(0.16, 0.18, 0.12, FARBE.metall, { p: [-0.2, 2.05, 0] }, 12).rohr(0.02, 0.02, 0.34, FARBE.metallHell, { p: [0.28, 2.16, 0] }, 6).kugel(0.055, FARBE.rot, { p: [0.28, 2.34, 0] }, 10);
      return b;
    case "serverhaus": {
      dielen(b, 3.3, 2.3, { y: 0.16, brett: 0.38 });
      bretterwand(b, 3.1, 1.95, { y: 0.14, z: -0.98, brett: 0.31, farben: ["#b9dcd8", "#a7d0cb"] });
      for (const s of [-1, 1]) b.quader(0.16, 2.2, 0.16, FARBE.holzDunkel, { p: [s * 1.5, 1.2, 0.85] }, 0.03);
      const n = 9;
      for (let i = 0; i < n; i++) b.quader(3.5 / n, 0.07, 2.5, i % 2 ? FARBE.segel : FARBE.petrol, { p: [-1.75 + ((i + 0.5) * 3.5) / n, 2.36, -0.05], r: [0.12, 0, 0] }, 0.02);
      schrank(b, -0.92, -0.45, 1.6, FARBE.blauDunkel, 4);
      if (dienst === "dns") {
        b.quader(1.3, 0.62, 0.7, FARBE.holz, { p: [0.62, 0.46, -0.3] }, 0.04);
        buch(b, 1.05, -0.3, 1);
      } else if (dienst === "dhcp") {
        // Schlüsselbrett mit Nummernschildern
        b.quader(1.55, 1.3, 0.08, FARBE.holz, { p: [0.6, 1.25, -0.86] }, 0.03).quader(1.42, 1.17, 0.04, FARBE.kork, { p: [0.6, 1.25, -0.82] }, 0.02);
        for (let i = 0; i < 6; i++) {
          const p: V3 = [0.16 + (i % 3) * 0.45, 1.52 - Math.floor(i / 3) * 0.55, -0.76];
          b.quader(0.36, 0.26, 0.05, [FARBE.gelb, FARBE.segel, FARBE.rosa, FARBE.segel, FARBE.glasHell, FARBE.gelb][i], { p, r: [0, 0, (i % 2 ? 1 : -1) * 0.05] }, 0.03).kugel(0.03, FARBE.messing, { p: [p[0], p[1] + 0.16, p[2] + 0.02] }, 8).quader(0.22, 0.035, 0.02, FARBE.tinte, { p: [p[0], p[1], p[2] + 0.03] }, 0);
        }
      } else schrank(b, 0.18, -0.45, 1.6, FARBE.petrolDunkel, 4), schrank(b, 1.24, -0.45, 1.25, FARBE.blauDunkel, 3);
      // Theke mit Schlitz für die Anfragen
      b.quader(3, 0.55, 0.42, FARBE.holzHell, { p: [0, 0.44, 0.82] }, 0.04).quader(3.1, 0.09, 0.56, FARBE.holzDunkel, { p: [0, 0.74, 0.84] }, 0.03).quader(0.62, 0.1, 0.04, FARBE.dunkel, { p: [-0.9, 0.52, 1.04] }, 0.02);
      return b;
    }
    case "dns":
      dielen(b, 2, 1.7, { y: 0.14, brett: 0.34 });
      for (const s of [-1, 1]) b.quader(0.13, 1.75, 0.13, FARBE.holzDunkel, { p: [s * 0.86, 1.0, -0.5] }, 0.03);
      satteldach(b, 1.95, 1.2, 1.78, 0.32, FARBE.petrol, FARBE.petrolDunkel);
      b.quader(1.05, 0.55, 0.55, FARBE.holz, { p: [0, 0.42, -0.12] }, 0.04).quader(1.15, 0.08, 0.64, FARBE.holzDunkel, { p: [0, 0.72, -0.1] }, 0.02);
      buch(b, 1.08, 0.0, 1.05);
      return b;
    case "speicher":
      b.quader(1.35, 0.1, 0.85, FARBE.holzDunkel, { p: [0, 0.05, 0] }, 0.02).quader(1.25, 0.84, 0.72, FARBE.holz, { p: [0, 0.5, 0] }, 0.05).quader(1.36, 0.09, 0.82, FARBE.holzDunkel, { p: [0, 0.96, 0] }, 0.03);
      for (let i = 0; i < 6; i++) {
        const p: V3 = [-0.4 + (i % 3) * 0.4, 0.7 - Math.floor(i / 3) * 0.38, 0.37];
        b.quader(0.36, 0.32, 0.05, FARBE.holzHell, { p }, 0.02).quader(0.2, 0.1, 0.02, FARBE.papier, { p: [p[0], p[1] + 0.05, p[2] + 0.03] }, 0).kugel(0.03, FARBE.messing, { p: [p[0], p[1] - 0.07, p[2] + 0.04] }, 8);
      }
      return b;
    case "geraete":
      dielen(b, 3.1, 1.6, { y: 0.14, brett: 0.32 });
      // Laptop, Handy, Drucker
      b.quader(0.92, 0.07, 0.6, FARBE.metallHell, { p: [-0.85, 0.2, 0.25] }, 0.03).quader(0.92, 0.62, 0.06, FARBE.metallHell, { p: [-0.85, 0.52, -0.1], r: [-0.2, 0, 0] }, 0.03).quader(0.8, 0.5, 0.03, GLAS_TIEF, { p: [-0.85, 0.525, -0.062], r: [-0.2, 0, 0] }, 0.01).quader(0.74, 0.02, 0.3, FARBE.metallDunkel, { p: [-0.85, 0.24, 0.18] }, 0);
      b.quader(0.42, 0.78, 0.08, FARBE.rot, { p: [0.12, 0.54, 0], r: [-0.16, 0.16, 0] }, 0.04).quader(0.34, 0.62, 0.03, GLAS, { p: [0.127, 0.55, 0.045], r: [-0.16, 0.16, 0] }, 0.01).quader(0.36, 0.1, 0.36, FARBE.holzDunkel, { p: [0.12, 0.18, 0] }, 0.03);
      b.quader(0.84, 0.46, 0.66, FARBE.creme, { p: [1.0, 0.38, 0] }, 0.06).quader(0.6, 0.04, 0.4, FARBE.weiss, { p: [1.0, 0.36, 0.42], r: [0.16, 0, 0] }, 0).quader(0.58, 0.34, 0.03, FARBE.weiss, { p: [1.0, 0.74, -0.14], r: [-0.3, 0, 0] }, 0).quader(0.5, 0.04, 0.05, FARBE.dunkel, { p: [1.0, 0.42, 0.33] }, 0).kugel(0.03, "#6be08a", { p: [1.32, 0.52, 0.33] }, 8);
      return b;
    default: HAEUSER[art](b); return b;
  }
}
/** Haus zum Namen des Netzes; unbekannte Namen bekommen ein Wohnhaus. */
export function hausZuNetz(name: string): HausArt {
  const arten: Record<string, HausArt> = { "Büro": "buero", Labor: "labor", Bibliothek: "bibliothek", Mensa: "mensa", Aula: "halle", Sporthalle: "halle", Werkstatt: "werkstatt", Internet: "internet" };
  return arten[name] ?? "haus";
}

// ------------------------------------------------------------------ Router, Switch und Leitungen

/** Höhe der Oberseite, auf der ein Päckchen liegt */
export const GERAET_OBEN = { router: 0.98, switch: 0.74 };
/** Verteilstation; an jeder Richtung `winkel` (0 = +x, gegen den Uhrzeigersinn von oben) sitzt ein Anschluss in der Farbe seiner Leitung. */
export function verteiler(art: "router" | "switch", winkel: { w: number; nr: number }[]): Bau {
  const b = new Bau();
  if (art === "router") {
    b.rohr(1.42, 1.5, 0.2, FARBE.steinHell, { p: [0, 0.1, 0] }, 8).rohr(1.14, 1.2, 0.58, FARBE.petrol, { p: [0, 0.46, 0] }, 28).ring(1.17, 0.06, FARBE.messing, { p: [0, 0.76, 0], r: [Q, 0, 0] }).rohr(1.1, 1.1, 0.1, FARBE.creme, { p: [0, 0.8, 0] }, 28);
    for (let i = 0; i < 16; i++) {
      const w = (i / 16) * Math.PI * 2;
      b.kugel(0.035, i % 2 ? FARBE.messing : FARBE.creme, { p: [Math.cos(w) * 1.185, 0.32, Math.sin(w) * 1.185] }, 6);
    }
    for (const s of [-1, 1]) b.rohr(0.03, 0.045, 1.15, FARBE.metallDunkel, { p: [s * 0.55, 1.3, -0.95], r: [-0.12, 0, -s * 0.18] }, 8).kugel(0.075, FARBE.rot, { p: [s * 0.655, 1.88, -1.02] }, 10);
  } else {
    b.quader(2.6, 0.12, 1.7, FARBE.holzDunkel, { p: [0, 0.06, 0] }, 0.03).quader(2.4, 0.46, 1.5, FARBE.blauDunkel, { p: [0, 0.35, 0] }, 0.1).quader(2.28, 0.05, 1.38, FARBE.blau, { p: [0, 0.59, 0] }, 0.02);
    for (let i = 0; i < 6; i++) b.quader(0.24, 0.18, 0.05, FARBE.metallHell, { p: [-0.85 + i * 0.34, 0.33, 0.75] }, 0.01).quader(0.16, 0.1, 0.03, FARBE.dunkel, { p: [-0.85 + i * 0.34, 0.32, 0.775] }, 0).kugel(0.03, i % 2 ? "#6be08a" : FARBE.gelb, { p: [-0.85 + i * 0.34, 0.49, 0.75] }, 6);
  }
  for (const { w, nr } of winkel) {
    const r = art === "router" ? 1.2 : 1.12;
    const p: V3 = [Math.cos(w) * r, 0.42, -Math.sin(w) * r];
    b.rohr(0.27, 0.27, 0.3, leitung(nr).schild, { p, r: [0, w, -Q] }, 16);
  }
  return b;
}
/** Drehscheibe mit Pfeil (zeigt nach +x) */
export function weiche(r: number): Bau {
  return new Bau().rohr(r, r, 0.07, FARBE.metallHell, {}, 28).ring(r * 0.94, 0.035, FARBE.metall, { p: [0, 0.03, 0], r: [Q, 0, 0] })
    .platte([[-0.62, -0.12], [0.28, -0.12], [0.28, -0.3], [0.82, 0], [0.28, 0.3], [0.28, 0.12], [-0.62, 0.12]].map(([x, y]) => [x * r, y * r] as [number, number]), 0.05, FARBE.rot, { p: [0, 0.055, 0], r: [-Q, 0, 0] });
}
/** Leitung am Boden auf kleinen Sätteln, durch die Punkte [x, z] in Höhe y */
export function rohrbahn(b: Bau, punkte: V3[], farbe: string): void {
  b.schlauch(punkte, 0.15, farbe, undefined, punkte.length * 9);
}
export function sattel(b: Bau, [x, y, z]: V3, richtung: number, boden = 0): void {
  b.quader(0.1, Math.max(0.08, y - boden), 0.46, FARBE.holzDunkel, { p: [x, boden + (y - boden) / 2, z], r: [0, richtung, 0] }, 0.02).ring(0.17, 0.035, FARBE.messing, { p: [x, y, z], r: [0, richtung + Q, 0] });
}
/** Rollenband längs x von x0 bis x1 */
export function laufband(b: Bau, x0: number, x1: number, z: number): void {
  const l = x1 - x0;
  const m = (x0 + x1) / 2;
  b.quader(l, 0.1, 0.72, FARBE.metallDunkel, { p: [m, 0.42, z] }, 0.03);
  for (const s of [-1, 1]) b.quader(l + 0.1, 0.16, 0.09, FARBE.gelb, { p: [m, 0.44, z + s * 0.42] }, 0.03);
  for (let x = x0 + 0.12; x < x1; x += 0.24) b.rohr(0.055, 0.055, 0.7, FARBE.metallHell, { p: [x, 0.47, z], r: [Q, 0, 0] }, 8);
  for (let x = x0 + 0.3; x < x1; x += 1.7) for (const s of [-1, 1]) b.quader(0.12, 0.42, 0.12, FARBE.holzDunkel, { p: [x, 0.2, z + s * 0.38] }, 0.02);
}
export const BAND_OBEN = 0.53;
/** Auslauf am Ende der Leitungen: Rechts kommen sie an, links fallen die Päckchen durch die Klappe aufs Band. */
export function auslauf(b: Bau, x: number, z: number): void {
  b.quader(0.86, 0.16, 1.5, FARBE.steinHell, { p: [x, 0.08, z] }, 0.03);
  for (const s of [-1, 1]) b.quader(0.72, 1.0, 0.3, FARBE.petrol, { p: [x, 0.62, z + s * 0.54] }, 0.05);
  b.quader(0.12, 0.62, 0.8, FARBE.dunkel, { p: [x + 0.26, 0.72, z] }, 0).quader(0.12, 0.42, 1.36, FARBE.petrol, { p: [x + 0.32, 0.35, z] }, 0.03);
  b.quader(0.84, 0.24, 1.46, FARBE.petrol, { p: [x, 1.2, z] }, 0.05).quader(0.96, 0.1, 1.6, FARBE.rot, { p: [x, 1.36, z] }, 0.04).quader(0.05, 0.12, 0.86, FARBE.messing, { p: [x - 0.42, 1.08, z] }, 0.02);
  for (let i = 0; i < 4; i++) b.quader(0.03, 0.2, 0.17, FARBE.gelb, { p: [x - 0.38, 0.99, z - 0.3 + i * 0.2] }, 0.01);
}
/** Drahtkorb für verworfene Pakete */
export function korb(): Bau {
  const b = new Bau();
  b.rohr(0.62, 0.62, 0.06, FARBE.metall, { p: [0, 0.04, 0] }, 20);
  for (const [y, r] of [[0.08, 0.62], [0.38, 0.7], [0.68, 0.78]] as const) b.ring(r, y > 0.6 ? 0.05 : 0.025, y > 0.6 ? FARBE.rotDunkel : FARBE.metallHell, { p: [0, y, 0], r: [Q, 0, 0] });
  for (let i = 0; i < 18; i++) {
    const w = (i / 18) * Math.PI * 2;
    b.rohr(0.018, 0.018, 0.64, FARBE.metallHell, { p: [Math.cos(w) * 0.7, 0.37, Math.sin(w) * 0.7], r: [Math.sin(w) * 0.25, 0, -Math.cos(w) * 0.25] }, 5);
  }
  return b;
}
/** Fahnenmast am Haus; das Tuch (`fahnentuch`) gleitet bei der Ankunft nach oben. */
export const MAST = 1.75;
export function fahnenmast(b: Bau, x: number, z: number): void {
  b.rohr(0.035, 0.045, MAST, FARBE.holzHell, { p: [x, MAST / 2, z] }, 8).kugel(0.075, FARBE.messing, { p: [x, MAST + 0.04, z] }, 10).rohr(0.16, 0.2, 0.1, FARBE.stein, { p: [x, 0.05, z] }, 10);
}
/** Tuch mit Oberkante bei y = 0 */
export function fahnentuch(): Bau {
  return new Bau().platte([[0, 0], [0.78, -0.05], [0.58, -0.27], [0.78, -0.5], [0, -0.5]], 0.035, FARBE.gut, { p: [0.03, 0, 0] }).quader(0.12, 0.12, 0.05, FARBE.segel, { p: [0.28, -0.26, 0] }, 0.03);
}
/** Windmühle am Horizont; die Flügel sind ein eigenes Netz (Mitte `MUEHLE`). */
export const MUEHLE: V3 = [0, 2.35, 0.55];
export function muehle(b: Bau, x: number, z: number, s = 1): void {
  const at = (dx: number, dy: number, dz: number): V3 => [x + dx * s, dy * s, z + dz * s];
  b.rohr(0.5 * s, 0.8 * s, 2.2 * s, FARBE.creme, { p: at(0, 1.1, 0) }, 10).rohr(0.83 * s, 0.86 * s, 0.24 * s, FARBE.stein, { p: at(0, 0.12, 0) }, 10).ring(0.6 * s, 0.05 * s, FARBE.holzDunkel, { p: at(0, 1.55, 0), r: [Q, 0, 0] })
    .kegel(0.68 * s, 0.7 * s, FARBE.rot, { p: at(0, 2.52, 0) }, 10).rohr(0.07 * s, 0.07 * s, 0.5 * s, FARBE.holzDunkel, { p: at(0, 2.35, 0.42), r: [Q, 0, 0] }, 8)
    .quader(0.34 * s, 0.6 * s, 0.1 * s, FARBE.holzDunkel, { p: at(0, 0.45, 0.74), r: [-0.14, 0, 0] }, 0.03).quader(0.24 * s, 0.26 * s, 0.1 * s, GLAS_TIEF, { p: at(0, 1.3, 0.62), r: [-0.14, 0, 0] }, 0.03);
}
export function fluegel(): Bau {
  const b = new Bau().kugel(0.1, FARBE.messing, {}, 10);
  for (let i = 0; i < 4; i++) {
    const w = i * Q;
    const ort = (l: number, q: number): V3 => [Math.cos(w) * l - Math.sin(w) * q, Math.sin(w) * l + Math.cos(w) * q, 0];
    b.quader(1.25, 0.06, 0.05, FARBE.holzDunkel, { p: ort(0.66, 0), r: [0, 0, w] }, 0.01).quader(0.88, 0.26, 0.03, FARBE.segel, { p: ort(0.8, 0.15), r: [0, 0, w] }, 0.01);
  }
  return b;
}
/** Kleines Feld mit Reihen */
export function feld(b: Bau, x: number, z: number, breite: number, tiefe: number): void {
  const n = Math.round(tiefe / 0.42);
  b.quader(breite + 0.3, 0.05, tiefe + 0.3, FARBE.erde, { p: [x, 0.012, z] }, 0.02);
  for (let i = 0; i < n; i++) {
    const zz = z - tiefe / 2 + ((i + 0.5) * tiefe) / n;
    b.quader(breite, 0.12, 0.17, FARBE.erdeDunkel, { p: [x, 0.05, zz] }, 0.05);
    for (let k = 0; k * 0.36 < breite - 0.2; k++) b.klumpen(0.11, i % 2 ? FARBE.laubHell : FARBE.laub, { p: [x - breite / 2 + 0.2 + k * 0.36, 0.17, zz], s: [1, 0.9 + ((k * 7 + i) % 3) * 0.2, 1] });
  }
}

// ------------------------------------------------------------------ Pakete

/** Päckchen, Mitte unten im Ursprung */
export function paeckchen(): Bau {
  return new Bau().quader(0.62, 0.44, 0.5, "#dba868", { p: [0, 0.22, 0] }, 0.05).quader(0.635, 0.45, 0.1, "#f3e2bd", { p: [0, 0.22, 0] }, 0.02)
    .quader(0.3, 0.02, 0.2, FARBE.weiss, { p: [0.12, 0.445, 0.12] }, 0).quader(0.2, 0.012, 0.025, FARBE.tinteBlau, { p: [0.12, 0.458, 0.09] }, 0).quader(0.2, 0.012, 0.025, FARBE.tinteBlau, { p: [0.12, 0.458, 0.15] }, 0)
    .quader(0.34, 0.24, 0.02, FARBE.weiss, { p: [-0.06, 0.23, 0.255] }, 0).quader(0.24, 0.03, 0.01, FARBE.tinteBlau, { p: [-0.06, 0.27, 0.268] }, 0).quader(0.2, 0.03, 0.01, FARBE.tinteBlau, { p: [-0.08, 0.2, 0.268] }, 0).quader(0.09, 0.09, 0.02, FARBE.rot, { p: [0.21, 0.32, 0.256] }, 0);
}
/**
 * Briefumschlag, schräg zur Kamera gestellt. `aussen`: Anschriftseite mit Marke. `offen`: Lasche hoch, das beschriebene Blatt schaut heraus.
 * `zu`: Rückseite, zugeklebt und mit einem Vorhängeschloss gesichert.
 */
export function brief(art: "aussen" | "offen" | "zu"): Bau {
  const b = new Bau();
  const w = -0.62;
  const r: V3 = [w, 0, 0];
  const at = (x: number, y: number, z: number): V3 => [x, 0.27 + y * Math.cos(w) - z * Math.sin(w), y * Math.sin(w) + z * Math.cos(w)];
  if (art === "offen") {
    b.quader(0.72, 0.48, 0.03, FARBE.cremeDunkel, { p: at(0, 0, -0.03), r }, 0.01).platte([[-0.35, 0], [0.35, 0], [0, 0.3]], 0.02, FARBE.sand, { p: at(0, 0.23, -0.035), r });
    b.quader(0.58, 0.56, 0.02, FARBE.weiss, { p: at(0, 0.2, 0), r }, 0);
    for (let i = 0; i < 3; i++) b.quader(i === 2 ? 0.28 : 0.42, 0.035, 0.012, FARBE.tinteBlau, { p: at(i === 2 ? -0.07 : 0, 0.4 - i * 0.09, 0.014), r }, 0);
    return b.platte([[-0.36, -0.24], [0.36, -0.24], [0.36, 0.2], [0, -0.02], [-0.36, 0.2]], 0.03, FARBE.creme, { p: at(0, 0, 0.015), r });
  }
  b.quader(0.72, 0.48, 0.07, art === "zu" ? FARBE.creme : FARBE.weiss, { p: at(0, 0, 0), r }, 0.03);
  if (art === "zu") {
    return b.platte([[-0.35, 0.22], [0.35, 0.22], [0, -0.06]], 0.02, FARBE.cremeDunkel, { p: at(0, 0, 0.036), r })
      .ring(0.085, 0.024, FARBE.metallDunkel, { p: at(0, 0.03, 0.085), r }).quader(0.25, 0.2, 0.07, FARBE.rot, { p: at(0, -0.07, 0.085), r }, 0.03).quader(0.035, 0.08, 0.02, FARBE.creme, { p: at(0, -0.07, 0.122), r }, 0);
  }
  for (let i = 0; i < 3; i++) b.quader(i === 2 ? 0.2 : 0.32, 0.03, 0.012, FARBE.tinteBlau, { p: at(i === 2 ? -0.12 : -0.06, 0.04 - i * 0.08, 0.037), r }, 0);
  return b.quader(0.13, 0.15, 0.014, FARBE.rot, { p: at(0.24, 0.12, 0.037), r }, 0);
}
