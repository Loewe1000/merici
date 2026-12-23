import * as THREE from "three";
import { Bau, bretterwand, eimer, FARBE, fass, kiste, misch, Q, schein, zahnrad } from "../welt";
import type { Kunst } from "./automatArt";

/**
 * Die Erfinderwerkstatt um die Maschine: Bretterwand mit Werkzeug, Regalen, Rohren und Zahnrädern, Werkbank mit Schubladen, Lampen.
 * Alles Feste steckt in wenigen Netzen; nur die Wandzahnräder drehen sich, solange das Band läuft.
 *
 * Maße: x nach rechts, y nach oben, Bankplatte y = 0 von z = −2 bis 1,05; davor liegt eine Stufe tiefer (y = LEISTE) das Band.
 */
export const WAND_Z = -2;
export const LEISTE = -0.82;

export interface Raum {
  /** Dreht die Wandräder weiter; `weg` ist die gelaufene Strecke des Bands */
  dreh(weg: number): void;
  abend(an: 0 | 1): void;
}

function werkzeug(b: Bau, x: number, y: number, z: number): void {
  // Lochbrett mit Hammer, Säge, Schraubenschlüssel und Schraubendrehern
  b.quader(2.5, 1.5, 0.08, "#b97f49", { p: [x, y, z] }, 0.04).quader(2.62, 0.1, 0.12, FARBE.holzDunkel, { p: [x, y + 0.76, z] }, 0.03).quader(2.62, 0.1, 0.12, FARBE.holzDunkel, { p: [x, y - 0.76, z] }, 0.03);
  const v = z + 0.09;
  b.quader(0.09, 0.86, 0.08, FARBE.holzHell, { p: [x - 0.95, y - 0.1, v] }, 0.03).quader(0.42, 0.18, 0.14, FARBE.metall, { p: [x - 0.95, y + 0.4, v] }, 0.03);
  b.platte([[-0.5, 0], [0.42, 0.12], [0.42, 0.3], [-0.5, 0.2]], 0.03, FARBE.metallHell, { p: [x - 0.08, y + 0.26, v] }).quader(0.24, 0.3, 0.08, FARBE.rot, { p: [x + 0.4, y + 0.46, v] }, 0.05);
  b.quader(0.1, 0.62, 0.05, "#b9c4cb", { p: [x - 0.45, y - 0.28, v] }, 0.03).ring(0.1, 0.045, "#b9c4cb", { p: [x - 0.45, y - 0.62, v] }).ring(0.1, 0.045, "#b9c4cb", { p: [x - 0.45, y + 0.08, v] });
  [FARBE.rot, FARBE.petrol, FARBE.gelb, FARBE.blau].forEach((f, i) => b.rohr(0.055, 0.05, 0.26, f, { p: [x - 0.08 + i * 0.24, y - 0.16, v] }, 10).rohr(0.02, 0.02, 0.36, FARBE.metallHell, { p: [x - 0.08 + i * 0.24, y - 0.46, v] }, 6));
}
function regal(b: Bau, x: number, y: number, breit: number): void {
  b.quader(breit, 0.1, 0.62, FARBE.holzDunkel, { p: [x, y, WAND_Z + 0.36] }, 0.03);
  for (const s of [-1, 1]) b.quader(0.08, 0.36, 0.4, FARBE.messing, { p: [x + s * (breit / 2 - 0.24), y - 0.2, WAND_Z + 0.26] }, 0.03);
}
function schraubglas(b: Bau, x: number, y: number, z: number, farbe: string, r = 0.15): void {
  b.rohr(r, r, 0.34, farbe, { p: [x, y + 0.17, z] }, 14).rohr(r * 0.9, r * 0.9, 0.08, FARBE.messing, { p: [x, y + 0.38, z] }, 14).rohr(r * 1.02, r * 1.02, 0.12, FARBE.creme, { p: [x, y + 0.17, z] }, 14);
}

/** `rechtsFrei`: rechts steht der Keller oder die Ausgabetafel, dort hängt kein Werkzeug. */
export function baueRaum(kunst: Kunst, wurzel: THREE.Group, rechtsFrei: boolean): Raum {
  const wand = new Bau();
  bretterwand(wand, 34, 9, { y: -1.2, z: WAND_Z - 0.06, brett: 0.62, farben: ["#fbecd0", "#f5e2bf", "#fdf1da", "#f2dcb4"], pfosten: false });
  wand.quader(34, 1.0, 0.08, "#5d938d", { p: [0, 0.45, WAND_Z + 0.02] }, 0.02).quader(34, 0.12, 0.16, FARBE.holzDunkel, { p: [0, 0.98, WAND_Z + 0.05] }, 0.03);
  for (let i = -13; i <= 13; i++) wand.quader(0.98, 0.7, 0.04, "#6fa59d", { p: [i * 1.18, 0.45, WAND_Z + 0.07] }, 0.05);
  for (const x of [-8.6, -4.85, 4.85, 8.6]) wand.quader(0.3, 8, 0.26, FARBE.holzDunkel, { p: [x, 3, WAND_Z + 0.08] }, 0.04);
  wand.quader(34, 0.34, 0.4, FARBE.holzDunkel, { p: [0, 5.35, WAND_Z + 0.12] }, 0.04);
  const w = wand.netz(kunst.mat);
  w.castShadow = false;
  wurzel.add(w);

  const b = new Bau();
  // Werkbank: Platte, tiefere Leiste für das Band, Front mit Schubladen
  for (let i = 0; i < 5; i++) b.quader(26, 0.16, 0.6, i % 2 ? "#bd8149" : FARBE.holz, { p: [0, -0.08, WAND_Z + 0.33 + i * 0.61] }, 0.02);
  b.quader(26, 0.72, 0.1, "#a86d3f", { p: [0, -0.48, 1.04] }, 0.02).quader(26, 0.12, 0.16, FARBE.holzDunkel, { p: [0, -0.06, 1.06] }, 0.03);
  for (let i = 0; i < 2; i++) b.quader(26, 0.16, 0.78, i ? FARBE.holz : "#bd8149", { p: [0, LEISTE - 0.08, 1.46 + i * 0.79] }, 0.02);
  b.quader(26, 0.2, 0.12, FARBE.holzDunkel, { p: [0, LEISTE - 0.1, 2.68] }, 0.04).quader(26, 5, 0.1, "#9a6238", { p: [0, LEISTE - 2.7, 2.56] }, 0);
  for (let i = -5; i <= 5; i++) {
    b.quader(2.16, 0.92, 0.12, "#bb7f49", { p: [i * 2.4, LEISTE - 0.86, 2.62] }, 0.05).quader(2.16, 1.4, 0.12, "#b27743", { p: [i * 2.4, LEISTE - 2.1, 2.62] }, 0.05)
      .teil(new THREE.TorusGeometry(0.2, 0.045, 8, 16, Math.PI), FARBE.messing, { p: [i * 2.4, LEISTE - 0.8, 2.72], r: [0, 0, Math.PI], glatt: true });
  }
  // Rohre: von der Decke hinter der Maschine und quer unter dem Balken
  b.schlauch([[-8, 4.85, WAND_Z + 0.3], [0, 4.85, WAND_Z + 0.3], [8, 4.85, WAND_Z + 0.3]], 0.1, "#c9784a").schlauch([[1.95, 4.85, WAND_Z + 0.32], [1.95, 3, WAND_Z + 0.3], [1.95, 0.4, WAND_Z + 0.3]], 0.085, "#c9784a");
  for (const y of [4.4, 2.6, 0.9]) b.rohr(0.13, 0.13, 0.14, FARBE.messing, { p: [1.95, y, WAND_Z + 0.31] }, 14);
  b.ring(0.2, 0.05, FARBE.rot, { p: [1.95, 1.7, WAND_Z + 0.5] }).quader(0.36, 0.05, 0.05, FARBE.rot, { p: [1.95, 1.7, WAND_Z + 0.5] }, 0).quader(0.05, 0.36, 0.05, FARBE.rot, { p: [1.95, 1.7, WAND_Z + 0.5] }, 0);
  if (!rechtsFrei) {
    werkzeug(b, 3.25, 3.4, WAND_Z + 0.1);
    regal(b, 3.25, 2.12, 2.4);
    [FARBE.petrol, FARBE.gelb, FARBE.rot].forEach((f, i) => schraubglas(b, 2.45 + i * 0.4, 2.17, WAND_Z + 0.36, f));
    kiste(b, 3.95, 2.17, WAND_Z + 0.36, 0.42);
  }
  // Außen (nur auf breiten Bildern zu sehen): Regal, Fässer, Kisten, Farbeimer.
  const fern = new Bau();
  for (const s of [-1, 1]) {
    regal(fern, s * 6.8, 2.6, 2.8);
    regal(fern, s * 6.8, 3.9, 2.8);
    [FARBE.rot, FARBE.creme, FARBE.petrol, FARBE.gelb].forEach((f, i) => schraubglas(fern, s * 6.8 - 0.96 + i * 0.44, 2.65, WAND_Z + 0.36, f));
    kiste(fern, s * 6.8 + 0.95, 2.65, WAND_Z + 0.36, 0.52);
    zahnrad(fern, 0.4, 12, FARBE.messing, [s * 6.8 - 0.7, 4.42, WAND_Z + 0.3], 0.12);
    kiste(fern, s * 6.8 + 0.5, 3.95, WAND_Z + 0.36, 0.6, FARBE.creme, FARBE.rotDunkel);
    fass(fern, s * 6.2, 0, -0.7, 1.5);
    kiste(fern, s * 7.5, 0, -0.5, 1.0);
    kiste(fern, s * 7.4, 0.86, -0.5, 0.66, FARBE.creme, FARBE.rotDunkel);
    eimer(fern, s * 5.55, 0, 0.5, s < 0 ? FARBE.petrol : FARBE.rot, 1.2);
  }
  // Lampen mit Emailleschirm
  const lampen: [number, number, number][] = [[-5.6, 4.5, 0.2], [5.6, 4.5, 0.2]];
  for (const [x, y, z] of lampen) fern.rohr(0.03, 0.03, 3, FARBE.dunkel, { p: [x, y + 1.7, z] }, 8).profil([[0.08, 0.34], [0.16, 0.28], [0.62, 0], [0.66, -0.03], [0.58, 0], [0.12, 0.22]], FARBE.rot, { p: [x, y, z] }, 26).kugel(0.16, FARBE.lampe, { p: [x, y - 0.02, z] });
  for (const teil of [b, fern]) {
    const m = teil.netz(kunst.mat);
    m.castShadow = false;
    wurzel.add(m);
  }

  const raeder = ([[-1.2, 3.68, 0.52, 14, FARBE.messing], [-0.2, 3.22, 0.62, 16, "#c9784a"], [0.72, 3.7, 0.42, 11, FARBE.rot]] as [number, number, number, number, string][]).map(([x, y, r, z, f]) => {
    const rad = new Bau();
    zahnrad(rad, r, z, f, [0, 0, 0], 0.14);
    rad.ring(r * 0.62, 0.05, FARBE.holzDunkel, { p: [0, 0, 0.06] });
    for (let i = 0; i < 5; i++) rad.rohr(r * 0.13, r * 0.13, 0.16, "#a96f41", { p: [Math.cos((i * 2 * Math.PI) / 5) * r * 0.42, Math.sin((i * 2 * Math.PI) / 5) * r * 0.42, 0], r: [Q, 0, 0] }, 12);
    const m = rad.netz(kunst.mat);
    m.position.set(x, y, WAND_Z + 0.22);
    m.userData.r = r;
    wurzel.add(m);
    return m;
  });
  const scheine = lampen.map(([x, y, z]) => {
    const s = schein("#ffd08a", 2.6, 0);
    s.position.set(x, y - 0.3, z + 0.1);
    wurzel.add(s);
    return s;
  });
  const wandlicht = schein("#ffb765", 4.6, 0);
  wandlicht.scale.set(1.25, 0.9, 1);
  wandlicht.position.set(0.1, 2.6, WAND_Z + 0.12);
  wurzel.add(wandlicht);
  // Sanftes Licht von vorn, damit Wand und Fronten nicht im Schatten der hohen Sonne liegen
  const vorn = new THREE.DirectionalLight("#fff3dc", 0);
  vorn.position.set(-2, 3, 9);
  wurzel.add(vorn);
  return {
    dreh(weg) {
      raeder.forEach((r, i) => (r.rotation.z = ((i % 2 ? 1 : -1) * weg * 0.32) / (r.userData.r as number)));
    },
    abend(an) {
      scheine.forEach((s) => (s.material.opacity = misch(0.16, 0.8, an)));
      vorn.intensity = an ? 0.25 : 0.75;
      wandlicht.material.opacity = an ? 0.36 : 0;
    },
  };
}
