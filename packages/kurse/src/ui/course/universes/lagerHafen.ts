/**
 * Greifarm-Lager: der Hafen rundherum. Steinerner Kai, dahinter der Fluss von Treibgut mit Boot und treibenden Stämmen, am anderen Ufer
 * Speicherhäuser und Bäume. Reine Kulisse: Sie bleibt hinter und neben der Rampe und zeigt keine Zahlen, keine Kisten.
 */
import * as THREE from "three";
import { Bau, baum, busch, dielen, FARBE, fass, fels, laterne, Q, schein, schilf, wasserMaterial, wiese, wolke, zufall, type V3 } from "../welt";
import { KAI_Y, rightEdge, type LagerLayout } from "./lagerLayout";

const WASSER_Y = -1.15;
export interface Hafen {
  /** Laternen an oder aus, Wasser dunkler */
  abend(an: 0 | 1): void;
  /** Leises Leben: Wasser, Boot, Stämme (Zeit in Sekunden) */
  lebe(zeit: number): void;
}

export function baueHafen(scene: THREE.Scene, L: LagerLayout, mat: THREE.Material): Hafen {
  const links = Math.min(-0.95, L.xMin - 0.3);
  const rechts = rightEdge(L) + 1.1;
  const mitte = (links + rechts) / 2;
  const halb = (rechts - links) / 2;
  const kante = L.zBack - 1.5;
  const ufer = kante - 7.2;
  const b = new Bau();

  // ---- Kai: Bohlen vor und unter der Rampe, daneben Steinplatten, hinten eine Kaimauer
  const deck = halb * 2 + 3.4;
  dielen(b, deck, 3.6, { x: mitte, y: KAI_Y, z: 2.55, brett: 0.52, farben: ["#b98350", "#b07a47", "#c08c59"] });
  const pflaster = wiese(90, 26, mat, { hell: "#dccfb0", dunkel: "#bfb08f", feld: 0.9 });
  pflaster.position.set(mitte, KAI_Y - 0.03, kante + 13);
  scene.add(pflaster);
  for (let i = 0; i < 56; i++) {
    const x = mitte - 28 + i + zufall(i) * 0.1;
    b.quader(0.95, 0.3, 0.62, i % 3 ? FARBE.stein : FARBE.steinHell, { p: [x, KAI_Y - 0.05, kante + 0.25] }, 0.06);
  }
  b.quader(90, 1.6, 0.4, FARBE.steinDunkel, { p: [mitte, KAI_Y - 0.95, kante + 0.2] }, 0);
  const seil = (a: V3, c: V3, durch: number) => b.schlauch([a, [(a[0] + c[0]) / 2, Math.min(a[1], c[1]) - durch, (a[2] + c[2]) / 2], c], 0.035, FARBE.kork);
  const poller = (x: number, z: number): V3 => {
    b.rohr(0.15, 0.19, 0.42, FARBE.metallDunkel, { p: [x, KAI_Y + 0.2, z] }, 14).rohr(0.22, 0.2, 0.1, FARBE.metallDunkel, { p: [x, KAI_Y + 0.45, z] }, 14).ring(0.18, 0.045, FARBE.kork, { p: [x, KAI_Y + 0.16, z], r: [Q, 0, 0] }).ring(0.18, 0.045, FARBE.kork, { p: [x, KAI_Y + 0.25, z], r: [Q + 0.08, 0, 0] });
    return [x, KAI_Y + 0.3, z];
  };
  let nr = 0;
  for (let x = mitte - halb - 1.8; x <= mitte + halb + 1.9; x += Math.max(2.6, (halb * 2 + 3.6) / 5)) {
    const p = poller(x, kante + 0.35);
    seil(p, [x + 0.3, WASSER_Y + 0.1, kante - 0.2], -0.25);
    if (nr++ % 4 === 1) moewe(b, x, KAI_Y + 0.5, kante + 0.35, nr % 8 < 4 ? 0.7 : -0.8);
  }

  // ---- Gegenstände auf dem Kai: Fässer, Säcke, Taurollen, Anker. Keine Kisten, die gehören zur Aufgabe.
  const sack = (x: number, z: number, y = KAI_Y, w = 0) => b.kugel(0.3, "#e4cfa1", { p: [x, y + 0.2, z], s: [1.15, 0.75, 0.85], r: [0, w, 0] }, 12).kugel(0.08, "#cdb684", { p: [x + 0.3 * Math.cos(w), y + 0.3, z - 0.3 * Math.sin(w)], s: [1, 0.8, 0.8] }, 8);
  const taurolle = (x: number, z: number, s = 1) => { for (let i = 0; i < 4; i++) b.ring((0.3 - i * 0.02) * s, 0.055 * s, i % 2 ? FARBE.kork : "#c9985e", { p: [x + (zufall(i) - 0.5) * 0.03, KAI_Y + (0.055 + i * 0.095) * s, z], r: [Q, 0, 0] }); };
  fass(b, links - 0.95, KAI_Y, 0.35, 1.15);
  fass(b, links - 0.6, KAI_Y, -0.45, 1.15);
  fass(b, links - 1.45, KAI_Y, -0.35, 1.05);
  taurolle(links - 0.7, 1.5);
  sack(rechts + 0.75, 0.2);
  sack(rechts + 1.35, 0.1, KAI_Y, 0.9);
  sack(rechts + 1.05, 0.15, KAI_Y + 0.36, 0.3);
  fass(b, rechts + 0.9, KAI_Y, -0.9, 1.15);
  taurolle(rechts + 0.5, 1.75, 0.9);
  // Ein Tau liegt lose vor der Rampe.
  b.schlauch(Array.from({ length: 9 }, (_, i) => [links - 0.7 + ((rechts - links + 1.3) * i) / 8, KAI_Y + 0.045, 2.32 + Math.sin(i * 1.9) * 0.12 + (i % 8 ? 0 : -0.2)] as V3), 0.045, FARBE.kork);
  // Anker, an die Kaimauer gelehnt
  const ax = rechts + 1.9;
  b.rohr(0.045, 0.045, 1.15, FARBE.metall, { p: [ax, KAI_Y + 0.62, 0.9], r: [-0.3, 0, 0] }, 9).ring(0.11, 0.03, FARBE.metall, { p: [ax, KAI_Y + 1.26, 0.7] }).quader(0.6, 0.07, 0.07, FARBE.holzDunkel, { p: [ax, KAI_Y + 1.02, 0.78] }, 0.02);
  b.teil(new THREE.TorusGeometry(0.42, 0.05, 7, 18, Math.PI), FARBE.metall, { p: [ax, KAI_Y + 0.5, 0.94], r: [-0.3, 0, Math.PI], glatt: true });

  // ---- anderes Ufer
  const land = wiese(90, 30, mat, { hoehe: (x, z) => (z < 8 ? Math.min(5.5, (8 - z) * 0.3) * (0.75 + 0.35 * Math.sin(x * 0.21 + 1)) : 0) });
  land.position.set(mitte, WASSER_Y + 0.45, ufer - 15);
  scene.add(land);
  b.quader(90, 0.6, 0.14, FARBE.erde, { p: [mitte, WASSER_Y + 0.14, ufer] }, 0).quader(90, 0.05, 0.5, FARBE.sand, { p: [mitte, WASSER_Y + 0.46, ufer - 0.2] }, 0);
  const boden = WASSER_Y + 0.45;
  for (let i = 0; i < 40; i++) {
    const x = mitte - 24 + i * 1.22 + zufall(i) * 0.7;
    b.klumpen(0.15 + zufall(i * 3) * 0.2, i % 3 ? FARBE.stein : FARBE.steinDunkel, { p: [x, WASSER_Y + 0.05, ufer + 0.12 + zufall(i * 5) * 0.2], s: [1.3, 0.8, 1], r: [0, i, 0] });
    if (i % 4 === 1) schilf(b, x + 0.6, ufer + 0.1, WASSER_Y + 0.1, 5 + (i % 3));
  }
  const hausX = rechts - 0.4;
  for (let i = 0; i < 64; i++) {
    const x = mitte - 26 + (i % 16) * 3.3 + zufall(i) * 2;
    const reihe = Math.floor(i / 16);
    const z = ufer - 2.6 - reihe * 2.7 - zufall(i * 9) * 1.4;
    if (reihe < 2 && x > hausX - 3.4 && x < hausX + 5.4) continue;
    baum(b, x, z, boden + Math.max(0, (ufer - 7 - z) * 0.26), 1 + zufall(i * 4) * 0.7, i);
  }
  for (let i = 0; i < 14; i++) busch(b, mitte - 17 + i * 2.6 + zufall(i) * 1.2, ufer - 0.9 - zufall(i * 3) * 0.7, boden, 0.9 + zufall(i) * 0.5, i);
  speicher(b, hausX - 1.6, boden, ufer - 3.1, 2.5, 3.3, FARBE.ziegel, FARBE.rotDunkel, 1);
  speicher(b, hausX + 1.1, boden, ufer - 3.4, 2.6, 4.1, "#efe0bd", FARBE.petrolDunkel, 2);
  speicher(b, hausX + 3.8, boden, ufer - 3.1, 2.5, 3.1, "#b85644", FARBE.rotDunkel, 3);
  // Steg vor den Speichern
  dielen(b, 7.6, 1.1, { x: hausX + 1.1, y: boden + 0.12, z: ufer + 0.25, brett: 0.36 });
  for (let i = 0; i < 5; i++) b.rohr(0.09, 0.09, 1.1, FARBE.holzDunkel, { p: [hausX - 2.5 + i * 1.8, WASSER_Y + 0.3, ufer + 0.75] }, 8);
  fels(b, mitte - halb - 5, ufer + 0.9, WASSER_Y, 0.5);
  for (const [x, y, g] of [[-13, 9, 1.5], [2, 10.5, 1.9], [15, 9.4, 1.4]] as const) wolke(b, mitte + x, y, ufer - 26, g);

  // ---- Laternen
  const lampen: V3[] = [laterne(b, links - 0.35, KAI_Y, 1.05, 1.15), laterne(b, rechts + 0.35, KAI_Y, 1.05, 1.15), laterne(b, hausX - 3.4, boden, ufer - 0.8, 1.3), laterne(b, hausX + 5.6, boden, ufer - 0.8, 1.3)];
  scene.add(b.netz(mat));
  const scheine = lampen.map((p, i) => {
    const s = schein(FARBE.lampe, i < 2 ? 1.1 : 1.6, 0.75);
    s.position.set(p[0], p[1], p[2] + 0.2);
    scene.add(s);
    return s;
  });
  // Zwei warme Lichter ohne Schatten hellen am Abend die Kisten auf.
  const lichter = [links - 0.2, rechts + 0.2].map((x) => {
    const l = new THREE.PointLight("#ffc98a", 0, halb * 2 + 9, 1.2);
    l.position.set(x, 2.3, 3.4);
    scene.add(l);
    return l;
  });

  // ---- Wasser, Boot, Stämme
  const wasser = wasserMaterial();
  const flaeche = new THREE.Mesh(new THREE.PlaneGeometry(90, kante - ufer + 0.8), wasser);
  flaeche.rotation.x = -Q;
  flaeche.position.set(mitte, WASSER_Y, (kante + ufer) / 2);
  scene.add(flaeche);
  const kahn = boot().netz(mat);
  // Links vom ersten Platz: Hinter dem wartenden Greifer bleibt ruhiges Wasser.
  const bootX = links - 2.1;
  kahn.position.set(bootX, WASSER_Y - 0.05, kante - 2.1);
  kahn.rotation.y = 0.1;
  scene.add(kahn);
  const stamm = new Bau().rohr(0.17, 0.19, 1.3, FARBE.rinde, { r: [0, 0, Q] }, 9);
  for (const s of [-1, 1]) stamm.rohr(0.145, 0.145, 0.03, FARBE.holzHell, { p: [s * 0.655, 0, 0], r: [0, 0, Q] }, 9);
  const form = stamm.rohr(0.035, 0.05, 0.22, FARBE.rinde, { p: [0.2, 0.18, 0], r: [0, 0, -0.6] }, 6).kugel(0.09, FARBE.laubHell, { p: [0.28, 0.27, 0], s: [1, 0.5, 1] }, 8).geometrie();
  const staemme = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(form, mat);
    scene.add(m);
    return m;
  });
  const weite = Math.max(34, halb * 3 + 18);
  const lebe = (zeit: number) => {
    wasser.uniforms.zeit.value = zeit;
    wasser.uniforms.weg.value = zeit * 0.28;
    kahn.position.y = WASSER_Y - 0.05 + Math.sin(zeit * 1.1) * 0.035;
    kahn.rotation.z = Math.sin(zeit * 0.9) * 0.018;
    kahn.rotation.x = Math.sin(zeit * 0.75 + 1) * 0.02;
    staemme.forEach((m, i) => {
      m.position.set(mitte - weite / 2 + ((zeit * 0.28 + i * weite * 0.37 + 9) % weite), WASSER_Y + 0.05 + Math.sin(zeit * 1.3 + i * 2) * 0.03, ufer + 1.5 + i * 0.85);
      m.rotation.set(Math.sin(zeit * 0.8 + i) * 0.12, 0.25 - i * 0.3, 0);
    });
  };
  lebe(3);
  return {
    lebe,
    abend(an) {
      scheine.forEach((s) => (s.visible = !!an));
      lichter.forEach((l) => (l.intensity = an * (6.5 + halb * 1.1)));
      wasser.uniforms.abend.value = an * 0.85;
    },
  };
}

/** Speicherhaus: hoher Giebel mit Ladeluken, Kranbalken und Fenstern; blickt nach +z */
function speicher(b: Bau, x: number, y: number, z: number, breit: number, hoch: number, wand: string, dach: string, art: number) {
  const giebel = breit * 0.42;
  const t = 2.4;
  b.quader(breit, hoch, t, wand, { p: [x, y + hoch / 2, z - t / 2] }, 0.03);
  b.platte([[-breit / 2, 0], [breit / 2, 0], [0, giebel]], t, wand, { p: [x, y + hoch, z - t / 2] });
  const l = Math.hypot(breit / 2, giebel) + 0.24;
  const w = Math.atan2(giebel, breit / 2);
  for (const s of [-1, 1]) b.quader(l, 0.13, t + 0.3, dach, { p: [x + (s * breit) / 4 + s * 0.05, y + hoch + giebel / 2 + 0.05, z - t / 2], r: [0, 0, -s * w] }, 0.02);
  b.quader(breit + 0.12, 0.26, t + 0.1, FARBE.stein, { p: [x, y + 0.13, z - t / 2] }, 0.03).quader(breit + 0.08, 0.09, t + 0.08, FARBE.creme, { p: [x, y + hoch, z - t / 2] }, 0.02);
  // Mitte: Ladetor und Luken übereinander, darüber Balken mit Haken
  const luke = (h: number, gross: number) => b.quader(0.62 * gross + 0.12, 0.74 * gross + 0.12, 0.08, FARBE.creme, { p: [x, h, z + 0.01] }, 0.02).quader(0.62 * gross, 0.74 * gross, 0.1, dach, { p: [x, h, z + 0.02] }, 0.02).quader(0.03, 0.74 * gross, 0.12, FARBE.creme, { p: [x, h, z + 0.02] }, 0);
  luke(y + 0.6, 1.15);
  for (let h = 1.65; h < hoch - 0.2; h += 1.05) luke(y + h, 0.9);
  b.quader(0.1, 0.1, 0.6, FARBE.holzDunkel, { p: [x, y + hoch + giebel * 0.5, z + 0.26] }, 0.02).rohr(0.014, 0.014, 0.4, FARBE.dunkel, { p: [x, y + hoch + giebel * 0.5 - 0.22, z + 0.46] }, 5).ring(0.05, 0.017, FARBE.metall, { p: [x, y + hoch + giebel * 0.5 - 0.46, z + 0.46] });
  for (const s of [-1, 1]) for (let h = 0.8; h < hoch - 0.2; h += 1.05) b.quader(0.42, 0.52, 0.06, FARBE.creme, { p: [x + s * breit * 0.33, y + h, z + 0.01] }, 0.015).quader(0.31, 0.41, 0.08, (Math.round(h * 3) + art) % 3 ? "#6fa9bd" : FARBE.lampe, { p: [x + s * breit * 0.33, y + h, z + 0.015] }, 0.01);
}

/** Möwe, Füße bei y; `dreh` = Blick (0 = zur Kamera) */
function moewe(b: Bau, x: number, y: number, z: number, dreh: number) {
  const [s, c] = [Math.sin(dreh), Math.cos(dreh)];
  const ort = (vor: number, hoch: number, quer = 0): V3 => [x + s * vor + c * quer, y + hoch, z + c * vor - s * quer];
  b.kugel(0.15, FARBE.weiss, { p: ort(0, 0.2), s: [0.8, 0.8, 1.35], r: [-0.12, dreh, 0] }, 12).kugel(0.095, FARBE.weiss, { p: ort(0.15, 0.38) }, 12).kegel(0.032, 0.13, FARBE.orange, { p: ort(0.28, 0.37), r: [Q, 0, -dreh] }, 7);
  for (const q of [-1, 1]) b.kugel(0.12, FARBE.metallHell, { p: ort(-0.05, 0.22, q * 0.085), s: [0.4, 0.62, 1.5], r: [-0.12, dreh, 0] }, 10).kugel(0.016, FARBE.dunkel, { p: ort(0.21, 0.4, q * 0.065) }, 6).rohr(0.013, 0.013, 0.1, FARBE.orange, { p: ort(0, 0.05, q * 0.05) }, 5);
  b.kegel(0.06, 0.16, FARBE.metallDunkel, { p: ort(-0.25, 0.2), r: [-Q - 0.1, 0, dreh] }, 6);
}

/** Kleiner Lastkahn mit Kajüte, gerefftem Segel und Fässern; Länge 3,6 längs x, Kiel bei y = 0 */
function boot(): Bau {
  const b = new Bau();
  const lang = 3.6;
  const umriss = (k: number): [number, number][] => Array.from({ length: 25 }, (_, i) => {
    const u = i / 12;
    const s = u <= 1 ? 1 : -1;
    const v = u <= 1 ? u : 2 - u;
    return [(v - 0.5) * lang * k, s * 0.66 * k * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * v * 0.98)), 0.55)] as [number, number];
  });
  for (const [k, y, h, farbe] of [[0.84, 0.1, 0.2, FARBE.holzDunkel], [0.92, 0.29, 0.2, FARBE.petrol], [0.98, 0.48, 0.2, FARBE.petrol], [1.02, 0.63, 0.12, FARBE.creme]] as const) b.platte(umriss(k), h, farbe, { p: [0, y, 0], r: [Q, 0, 0] });
  b.platte(umriss(0.92), 0.03, FARBE.holzHell, { p: [0, 0.69, 0], r: [Q, 0, 0] });
  b.quader(0.95, 0.58, 0.72, FARBE.creme, { p: [-0.85, 0.98, 0] }, 0.05).quader(1.12, 0.1, 0.88, FARBE.petrolDunkel, { p: [-0.85, 1.31, 0] }, 0.04);
  for (const x of [-1.07, -0.63]) b.rohr(0.11, 0.11, 0.05, FARBE.messing, { p: [x, 1.02, 0.36], r: [Q, 0, 0] }, 14).rohr(0.08, 0.08, 0.06, "#6fa9bd", { p: [x, 1.02, 0.365], r: [Q, 0, 0] }, 14);
  b.rohr(0.045, 0.06, 2.1, FARBE.holzDunkel, { p: [0.25, 1.7, 0] }, 9).kugel(0.075, FARBE.messing, { p: [0.25, 2.78, 0] }, 9);
  b.rohr(0.035, 0.035, 1.5, FARBE.holz, { p: [0.62, 1.55, 0], r: [0, 0, Q + 0.12] }, 7).rohr(0.1, 0.1, 1.25, FARBE.segel, { p: [0.64, 1.68, 0], r: [0, 0, Q + 0.12] }, 9);
  b.platte([[0, 0], [0.5, -0.13], [0, -0.28]], 0.02, FARBE.gelb, { p: [0.29, 2.7, 0] });
  fass(b, 0.75, 0.7, 0.12, 0.62);
  fass(b, 1.1, 0.7, -0.12, 0.55);
  return b;
}
