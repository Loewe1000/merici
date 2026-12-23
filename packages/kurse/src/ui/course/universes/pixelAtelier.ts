/**
 * Das Atelier um die Leinwand: Dielenboden, Malertuch, Wand mit Fenster, Staffelei mit dem Zielbild und Malerkram an freien Stellen.
 * Maß: 1 = 100 Bildpunkte in der Grundansicht, Ursprung unter der Leinwandmitte auf dem Boden. So bleibt alles gleich groß, auch wenn die
 * Felder je nach Aufgabe groß oder klein sind. Bei neuer Bühnengröße wird das Atelier neu gebaut.
 */
import * as THREE from "three";
import { Bau, dielen, eimer, FARBE, misch, Q, schein, zufall, type V3 } from "../welt";
import { textur } from "../welt/schild";
import { DICKE, KOSINUS, SINUS, zielFeld, ZIEL_KOPF, ZIEL_RAND, type Aufbau, type Kasten } from "./pixelAufbau";
import { LEER, pixelFill } from "./pixelFarben";

const DIELEN = ["#dfb883", "#d8ae77", "#e4c08e", "#d3a76f"];
const KLECKSE = [FARBE.rot, FARBE.gelb, FARBE.blau, FARBE.glas, FARBE.rosa, FARBE.petrol];
/** Abstand des Malerkrams vom Bildrand (Bildpunkte), größer als die runden Ecken der Bühne */
const DINGRAND = 9;
/** Neigung einer Fläche, die genau zur Kamera schaut */
const ZUR_KAMERA = -Math.atan2(SINUS, KOSINUS);

export interface Atelier {
  gruppe: THREE.Group;
  abend(a: 0 | 1): void;
  dispose(): void;
}

/** Unregelmäßiger Farbklecks, flach auf dem Boden */
function klecks(b: Bau, x: number, z: number, r: number, farbe: string, k: number, y = 0.006): void {
  const n = 22;
  const form = new THREE.Shape(Array.from({ length: n }, (_, i) => {
    const w = (i / n) * Math.PI * 2;
    const q = r * (0.72 + 0.2 * Math.sin(w * 3 + k) + 0.16 * zufall(k * 31 + i));
    return new THREE.Vector2(Math.cos(w) * q, Math.sin(w) * q);
  }));
  b.teil(new THREE.ShapeGeometry(form), farbe, { p: [x, y, z], r: [-Q, 0, 0] });
  for (let i = 0; i < 3; i++) {
    const w = zufall(k * 7 + i) * 6.28;
    b.rohr(r * 0.13, r * 0.13, 0.004, farbe, { p: [x + Math.cos(w) * r * (1.15 + i * 0.16), y, z + Math.sin(w) * r * (1.15 + i * 0.16)] }, 10);
  }
}

/** Ding für eine freie Stelle: Bauplan um den Fußpunkt (x, z); `k` wechselt die Farben */
type Ding = (b: Bau, x: number, z: number, k: number) => void;
function pinselglas(b: Bau, x: number, z: number, k: number, s = 1): void {
  b.profil([[0, 0], [0.13, 0], [0.145, 0.14], [0.125, 0.27], [0.105, 0.27], [0.11, 0.05], [0, 0.05]].map(([a, h]) => [a * s, h * s] as [number, number]), k % 2 ? "#a9d7d2" : FARBE.creme, { p: [x, 0, z] }, 16);
  for (let i = 0; i < 5; i++) {
    const w = i * 1.26 + k;
    const [kx, kz] = [Math.cos(w) * 0.32, Math.sin(w) * 0.32];
    const o: V3 = [x + Math.cos(w) * 0.09 * s, 0.33 * s, z + Math.sin(w) * 0.09 * s];
    b.rohr(0.014 * s, 0.018 * s, 0.4 * s, i % 2 ? FARBE.holz : FARBE.rotDunkel, { p: o, r: [kz, 0, -kx] }, 7);
    const t = 0.24 * s;
    b.kugel(0.036 * s, KLECKSE[(i + k) % KLECKSE.length], { p: [o[0] + kx * t, o[1] + t, o[2] + kz * t], r: [kz, 0, -kx], s: [0.8, 1.5, 0.8] }, 8);
  }
}
function tube(b: Bau, x: number, z: number, farbe: string, w: number, s = 1): void {
  b.quader(0.13 * s, 0.07 * s, 0.3 * s, FARBE.creme, { p: [x, 0.04 * s, z], r: [0, w, 0] }, 0.03)
    .quader(0.135 * s, 0.075 * s, 0.13 * s, farbe, { p: [x, 0.04 * s, z], r: [0, w, 0] }, 0.03)
    .rohr(0.028 * s, 0.034 * s, 0.07 * s, FARBE.dunkel, { p: [x + Math.sin(w) * 0.18 * s, 0.04 * s, z + Math.cos(w) * 0.18 * s], r: [Q, 0, -w] }, 9);
}
const DINGE: Ding[] = [
  (b, x, z) => { eimer(b, x - 0.27, 0, z - 0.02, pixelFill.red, 1.15); eimer(b, x + 0.26, 0, z - 0.08, pixelFill.blue, 1.15); eimer(b, x + 0.01, 0, z + 0.2, pixelFill.yellow, 1); klecks(b, x + 0.3, z + 0.27, 0.1, pixelFill.blue, 5); },
  (b, x, z, k) => pinselglas(b, x, z + 0.06, k, 1.05),
  (b, x, z, k) => { tube(b, x - 0.24, z, KLECKSE[k % 6], 0.5); tube(b, x + 0.03, z + 0.05, KLECKSE[(k + 2) % 6], -0.25); tube(b, x + 0.27, z - 0.04, KLECKSE[(k + 3) % 6], 0.9); klecks(b, x - 0.05, z + 0.26, 0.07, KLECKSE[(k + 2) % 6], k); },
  (b, x, z, k) => { eimer(b, x, 0, z, k % 2 ? pixelFill.green : FARBE.rosa, 1.15); b.quader(0.05, 0.02, 0.5, FARBE.holzHell, { p: [x + 0.03, 0.385, z - 0.02], r: [0.05, 0.6, 0] }, 0.01); },
  // Farbwanne mit Rolle
  (b, x, z) => { b.quader(0.62, 0.05, 0.42, FARBE.metallHell, { p: [x, 0.025, z], r: [0, 0.2, 0] }).quader(0.52, 0.03, 0.32, pixelFill.green, { p: [x, 0.05, z], r: [0, 0.2, 0] }, 0.01).rohr(0.065, 0.065, 0.3, FARBE.segel, { p: [x + 0.05, 0.12, z], r: [Q, 0, -0.6] }, 14).schlauch([[x + 0.15, 0.12, z + 0.12], [x + 0.26, 0.13, z + 0.1], [x + 0.3, 0.14, z - 0.05], [x + 0.42, 0.15, z - 0.16]], 0.016, FARBE.metallDunkel).rohr(0.03, 0.03, 0.2, FARBE.rot, { p: [x + 0.45, 0.15, z - 0.19], r: [Q, 0, -0.72] }, 9); },
  // Leinwandrollen im Korb
  (b, x, z) => { b.rohr(0.25, 0.2, 0.34, "#c99a5b", { p: [x, 0.17, z + 0.1] }, 16); for (const h of [0.06, 0.17, 0.28]) b.ring(0.225 + h * 0.08, 0.016, "#a87940", { p: [x, h, z + 0.1], r: [Q, 0, 0] }); [[-0.08, 0.03, 0.12], [0.09, -0.02, -0.1], [0, 0.13, 0.02], [0.02, -0.12, -0.02]].forEach(([dx, dz, n], i) => b.rohr(0.06, 0.06, 0.62, i % 2 ? FARBE.creme : FARBE.segel, { p: [x + dx, 0.42, z + 0.1 + dz], r: [n * 0.6, 0, -n] }, 12).rohr(0.028, 0.028, 0.625, FARBE.holz, { p: [x + dx, 0.42, z + 0.1 + dz], r: [n * 0.6, 0, -n] }, 8)); },
  // Topfpflanze
  (b, x, z) => { b.profil([[0, 0], [0.17, 0], [0.24, 0.3], [0.2, 0.3], [0, 0.26]], FARBE.ziegel, { p: [x, 0, z + 0.12] }, 16); for (let i = 0; i < 11; i++) { const w = i * 2.4; const n = 0.35 + (i % 4) * 0.2; b.teil(new THREE.SphereGeometry(0.1, 10, 7), i % 3 ? FARBE.laub : FARBE.laubHell, { p: [x + Math.cos(w) * n * 0.36, 0.52 + 0.2 * (1 - n), z + 0.12 + Math.sin(w) * n * 0.36], r: [Math.sin(w) * n, -w, -Math.cos(w) * n], s: [2.1, 0.28, 0.95], glatt: true }); } },
  // Hocker mit Palette
  (b, x, z) => { for (let i = 0; i < 3; i++) { const w = i * 2.1 + 0.5; b.rohr(0.028, 0.034, 0.5, FARBE.holzDunkel, { p: [x + Math.cos(w) * 0.2, 0.25, z + 0.12 + Math.sin(w) * 0.2], r: [Math.sin(w) * 0.16, 0, -Math.cos(w) * 0.16] }, 8); } b.rohr(0.33, 0.33, 0.06, FARBE.holz, { p: [x, 0.52, z + 0.12] }, 24); palette(b, x, 0.56, z + 0.12, 1.1); },
];
function palette(b: Bau, x: number, y: number, z: number, s: number): void {
  b.rohr(0.23 * s, 0.23 * s, 0.022, "#eacb98", { p: [x, y, z], s: [1.15, 1, 0.82] }, 24);
  [pixelFill.red, pixelFill.yellow, pixelFill.blue, pixelFill.green, "#ffffff"].forEach((f, i) => { const w = -0.5 + i * 0.95; b.kugel(0.045 * s, f, { p: [x + Math.cos(w) * 0.165 * s, y + 0.012, z - Math.sin(w) * 0.115 * s], s: [1, 0.4, 0.9] }, 10); });
}

/** Umriss eines Dings auf dem Schirm (Bildpunkte, vom Fußpunkt aus), aus dem fertigen Modell gemessen: So steht es immer ganz im Bild. */
const umrisse: Kasten[] = [];
function umriss(nr: number): Kasten {
  if (umrisse[nr]) return umrisse[nr];
  const b = new Bau();
  DINGE[nr](b, 0, 0, 0);
  const g = b.geometrie();
  const o = g.attributes.position;
  let [x0, x1, y0, y1] = [0, 0, 0, 0];
  for (let i = 0; i < o.count; i++) {
    const [x, y] = [o.getX(i) * 100, (o.getZ(i) * SINUS - o.getY(i) * KOSINUS) * 100];
    [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
  }
  g.dispose();
  return (umrisse[nr] = { x: x0, y: y0, b: x1 - x0, h: y1 - y0 });
}
const trifft = (a: Kasten, b: Kasten, rand = 0) => a.x < b.x + b.b + rand && b.x < a.x + a.b + rand && a.y < b.y + b.h + rand && b.y < a.y + a.h + rand;

/** Fußlinie der Wand auf dem Schirm: knapp über der Leinwand */
const wandLinie = (p: Aufbau): number => Math.min(p.brett.y - 10, Math.max(p.oben * 0.62, p.oben + (p.brett.y - p.oben) * 0.55));

/** Wo der Malerkram steht (Fußpunkte in Bildpunkten): Dinge mit Nummer und Farbwechsel `k`, Farbkleckse mit Halbmesser `r` */
export interface Kram {
  plan: Aufbau;
  dinge: { nr: number; k: number; x: number; y: number }[];
  kleckse: { nr: number; r: number; x: number; y: number }[];
}
/** So weit (Bildpunkte) darf ein Ding rücken, wenn sich die Bühne ändert; sonst wird es weggeräumt */
const RUECKEN = 90;

/**
 * Jede freie Stelle neben Leinwand, Zielbild, Zettel und Nutrotto bekommt höchstens ein Ding. Mit `vorher` bleibt der bisherige Malerkram und
 * rückt nur so weit wie nötig; neuer kommt nicht dazu.
 */
export function planeKram(p: Aufbau, vorher: Kram | null = null): Kram {
  const wandY = wandLinie(p);
  const belegt: Kasten[] = [{ x: p.brett.x - 6, y: p.brett.y - 4, b: p.brett.b + 12, h: p.brett.h + 14 }, { ...p.ziel, h: p.ziel.h + 24 }];
  if (p.zettel) belegt.push(p.zettel);
  if (p.figur) belegt.push(p.figur);
  const hoechstens = Math.round(3 + (p.breite * p.hoehe) / 90000);
  const kram: Kram = { plan: p, dinge: [], kleckse: [] };
  const stelleAuf = (nr: number, k: number, alt?: { x: number; y: number }) => {
    const d = umriss(nr);
    if (kram.dinge.length >= hoechstens || d.h > (p.hoehe - wandY) * 0.36) return;
    let best: { wert: number; x: number; y: number } | null = null;
    for (let y = wandY + 8 - d.y; y <= p.hoehe - DINGRAND - d.y - d.h; y += 7)
      for (let x = DINGRAND - d.x; x <= p.breite - DINGRAND - d.x - d.b; x += 7) {
        const weit = alt ? Math.hypot(x - alt.x, y - alt.y) : 0;
        const platz = { x: x + d.x, y: y + d.y, b: d.b, h: d.h };
        if (weit > RUECKEN || belegt.some((q) => trifft(platz, q, 5))) continue;
        // gern am Rand der Bühne und verteilt, nicht mitten im Raum
        const rand = Math.min(platz.x, p.breite - platz.x - d.b, (p.hoehe - platz.y - d.h) * 1.2, (platz.y - wandY) * 1.1);
        const wert = alt ? -weit : -rand + zufall(k * 97 + Math.round(x / 11) * 3 + Math.round(y / 11) * 7) * 60;
        if (!best || wert > best.wert) best = { wert, x, y };
      }
    if (!best) return;
    const { x, y } = best as { x: number; y: number };
    belegt.push({ x: x + d.x, y: y + d.y, b: d.b, h: d.h });
    kram.dinge.push({ nr, k, x, y });
  };
  const kleckse = (nr: number, r: number, x: number, y: number): boolean => {
    const platz = { x: x - r * 1.5, y: y - r * 1.5, b: r * 3, h: r * 3 };
    if (y < wandY + 24 || belegt.some((q) => trifft(platz, q, 16))) return false;
    belegt.push(platz);
    kram.kleckse.push({ nr, r, x, y });
    return true;
  };
  if (vorher) {
    const alt = vorher.plan;
    // Was unten stand, bleibt am unteren Rand
    const ort = ({ x, y }: { x: number; y: number }) => ({ x: (x / alt.breite) * p.breite, y: y > alt.hoehe * 0.6 ? y + p.hoehe - alt.hoehe : (y / alt.hoehe) * p.hoehe });
    for (const d of vorher.dinge) stelleAuf(d.nr, d.k, ort(d));
    for (const k of vorher.kleckse) { const o = ort(k); kleckse(k.nr, k.r, o.x, o.y); }
    return kram;
  }
  [0, 6, 7, 1, 5, 4, 2, 3, 1, 2].forEach((nr, k) => stelleAuf(nr, k));
  for (let i = 0; i < 6; i++) {
    const r = 10 + zufall(i * 11) * 13;
    for (let v = 0; v < 12; v++)
      if (kleckse(i, r, misch(r * 1.5 + DINGRAND, p.breite - r * 1.5 - DINGRAND, zufall(i * 17 + v)), misch(wandY + 24, p.hoehe - r * 1.5 - DINGRAND, zufall(i * 23 + v * 3)))) break;
  }
  return kram;
}

export function baueAtelier(kram: Kram, ziel: string[][], holz: THREE.Material): Atelier {
  const p = kram.plan;
  const gruppe = new THREE.Group();
  const b = new Bau();
  /** Höhe der Leinwandebene über dem Boden */
  const tief = (DICKE * p.u) / 100;
  const X = (px: number) => (px - p.mitte.x) / 100;
  /** Tiefe eines Bodenpunkts (oder eines Punkts in Höhe y) aus seiner Zeile auf dem Schirm */
  const Z = (py: number, y = 0) => ((py - p.mitte.y) / 100 + (y - tief) * KOSINUS) / SINUS;

  // Wand mit Fenster und Holzverkleidung
  const wandY = wandLinie(p);
  const wz = Z(wandY);
  const [links, rechts] = [X(-260), X(p.breite + 260)];
  const vorn = Z(p.hoehe + 260);
  dielen(b, rechts - links, vorn - wz, { x: (links + rechts) / 2, z: (wz + vorn) / 2, brett: 0.52, farben: DIELEN });
  const bw = rechts - links;
  const mx = (links + rechts) / 2;
  b.quader(bw, 5, 0.1, "#fff8e6", { p: [mx, 2.5, wz - 0.12] }, 0);
  const n = Math.round(bw / 0.36);
  for (let i = 0; i < n; i++) b.quader((bw / n) * 0.95, 0.62, 0.05, i % 2 ? "#c9ece2" : "#bbe4d8", { p: [links + ((i + 0.5) * bw) / n, 0.31, wz - 0.05] }, 0.015);
  b.quader(bw, 0.07, 0.12, FARBE.weiss, { p: [mx, 0.64, wz - 0.04] }, 0.02).quader(bw, 0.13, 0.1, FARBE.weiss, { p: [mx, 0.065, wz - 0.02] }, 0.02);

  // Malertuch mit alten Farbspritzern; die Leinwand liegt darauf
  const tuch = new THREE.Shape();
  const tx = X(p.brett.x + p.brett.b / 2);
  const [tb, th] = [p.brett.b / 200 + 0.2, (p.brett.h / SINUS) / 200 + 0.2];
  const ecken: [number, number][] = [];
  for (const [ax, az, bx, bz] of [[-tb, -th, tb, -th], [tb, -th, tb, th], [tb, th, -tb, th], [-tb, th, -tb, -th]]) for (let i = 0; i < 8; i++) { const t = i / 8; const k = (zufall(ecken.length * 3.1) - 0.5) * 0.09; ecken.push([ax + (bx - ax) * t + (az === bz ? 0 : k), az + (bz - az) * t + (az === bz ? k : 0)]); }
  ecken.forEach(([x, z], i) => (i ? tuch.lineTo(x, -z) : tuch.moveTo(x, -z)));
  const tz = Z(p.brett.y + p.brett.h / 2);
  b.teil(new THREE.ExtrudeGeometry(tuch, { depth: 0.012, bevelEnabled: false }), "#f4ead6", { p: [tx, 0.004, tz + 0.03], r: [-Q, 0, 0] });
  for (let i = 0; i < 26; i++) {
    const seite = i % 4;
    const t = zufall(i * 5 + 2) * 2 - 1;
    const aus = 0.07 + zufall(i * 3) * 0.07;
    b.rohr(0.016 + zufall(i) * 0.024, 0.02, 0.006, KLECKSE[i % 6], { p: [tx + (seite < 2 ? t * tb : (seite === 2 ? -1 : 1) * (tb - aus)), 0.02, tz + 0.03 + (seite < 2 ? (seite ? -1 : 1) * (th - aus) : t * th)] }, 9);
  }

  // Staffelei mit dem Zielbild, genau zur Kamera geneigt
  const staffelei = new Bau();
  const [zb, zh] = [p.ziel.b / 100, p.ziel.h / 100];
  const [kopf, leiste] = [ZIEL_KOPF / 100, ZIEL_RAND / 100];
  const bildH = zh - kopf;
  // Der Holzrahmen sitzt genau um die Felder, auch bei sehr schmalen Bildern
  const rb = (zielFeld(p.ziel, ziel[0].length, ziel.length) * ziel[0].length + 2 * ZIEL_RAND) / 100;
  for (const s of [-1, 1]) staffelei.quader(0.055, zh + 0.34, 0.04, FARBE.holzDunkel, { p: [s * Math.max(rb, 0.6) * 0.3, -0.12, -0.09], r: [0, 0, s * 0.09] }, 0.012);
  staffelei.quader(Math.max(rb, 0.6) + 0.12, 0.07, 0.13, FARBE.holz, { p: [0, -zh / 2 - 0.03, 0.02] }, 0.02);
  staffelei.quader(rb, bildH, 0.05, "#a3683e", { p: [0, -kopf / 2, -0.02] }, 0.025).quader(rb - leiste * 1.15, bildH - leiste * 1.15, 0.052, FARBE.messing, { p: [0, -kopf / 2, -0.018] }, 0.01);
  const halter = new THREE.Group();
  // Kein geworfener Schatten: Er fiele auf die Leinwand und sähe dort aus wie ein bemaltes Feld
  const gestell = staffelei.netz(holz);
  gestell.castShadow = false;
  halter.add(gestell);
  const bild = new THREE.Mesh(new THREE.PlaneGeometry(zb, zh), new THREE.MeshBasicMaterial({ map: zielBild(ziel, p.ziel), transparent: true, depthWrite: false, toneMapped: false }));
  // Nach dem Lampenschein gezeichnet; die durchsichtigen Ränder neben dem Schild dürfen ihn nicht ausstanzen
  bild.renderOrder = 4;
  bild.position.z = 0.012;
  halter.add(bild);
  halter.rotation.x = ZUR_KAMERA;
  // so weit nach vorn (und oben) gerückt, dass auch die Oberkante vor der Wand steht; auf dem Schirm bleibt der Ort gleich
  const ruhe = (zh / 2 + 0.3) * KOSINUS + 0.12;
  const fehlt = wz + 0.2 + (zh / 2 + 0.2) * SINUS - Z(p.ziel.y + p.ziel.h / 2, ruhe);
  const hy = ruhe + Math.max(0, fehlt) * (SINUS / KOSINUS);
  halter.position.set(X(p.ziel.x + p.ziel.b / 2), hy, Z(p.ziel.y + p.ziel.h / 2, hy));
  gruppe.add(halter);
  // Stattdessen ein weicher Schatten unter den Füßen
  const fuss = schein("#2f1c12", 1, 0.5);
  fuss.material.blending = THREE.NormalBlending;
  fuss.renderOrder = 2;
  fuss.rotation.x = -Q;
  fuss.scale.set(zb / 2, 0.13, 1);
  fuss.position.set(halter.position.x, 0.024, Z(p.ziel.y + p.ziel.h + 27));
  gruppe.add(fuss);

  // Malerkram und alte Farbkleckse auf den Dielen
  for (const d of kram.dinge) DINGE[d.nr](b, X(d.x), Z(d.y), d.k);
  for (const k of kram.kleckse) klecks(b, X(k.x), Z(k.y), k.r / 100, KLECKSE[k.nr % 6], k.nr + 1);
  const raum = b.netz(holz);
  gruppe.add(raum);

  // Fenster in der Wand und sein Licht auf dem Boden
  const fenster: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  const himmel = [himmelBild(false), himmelBild(true)];
  const rahmen = new Bau();
  const abstand = 3.1;
  for (let x = X(p.breite) - 1.15; x > X(0) - 1; x -= abstand) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.2), new THREE.MeshBasicMaterial({ map: himmel[0], toneMapped: false }));
    f.position.set(x, 1.95, wz - 0.062);
    gruppe.add(f);
    fenster.push(f);
    for (const s of [-1, 1]) rahmen.quader(0.12, 2.44, 0.12, FARBE.weiss, { p: [x + s * 0.88, 1.95, wz - 0.03] }, 0.02).quader(1.88, 0.12, 0.12, FARBE.weiss, { p: [x, 1.95 + s * 1.16, wz - 0.03] }, 0.02);
    rahmen.quader(0.06, 2.2, 0.08, FARBE.weiss, { p: [x, 1.95, wz - 0.03] }, 0.01).quader(1.7, 0.06, 0.08, FARBE.weiss, { p: [x, 2.1, wz - 0.03] }, 0.01).quader(2, 0.07, 0.26, FARBE.holzHell, { p: [x, 0.76, wz + 0.04] }, 0.02);
  }
  const lichtMaterial = new THREE.MeshBasicMaterial({ color: "#fff4d6", transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const lichter = new Bau();
  for (const f of fenster)
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const schraeg = 0.55;
      const [x0, z0] = [f.position.x - 0.9 + i * 0.86, wz + 0.4 + j * 1.5];
      const ecke = (dx: number, dz: number) => [x0 + dx - (z0 - wz + dz) * schraeg, 0.021, z0 + dz];
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([...ecke(0, 0), ...ecke(0, 1.4), ...ecke(0.78, 1.4), ...ecke(0, 0), ...ecke(0.78, 1.4), ...ecke(0.78, 0)]), 3));
      lichter.teil(g, "#ffffff");
    }
  const licht = new THREE.Mesh(lichter.geometrie(), lichtMaterial);
  gruppe.add(rahmen.netz(holz), licht);

  // Abends brennt Licht: warmer Schein an der Wand und bei Nutrotto
  const lampen = new THREE.Group();
  const lampe = (x: number, y: number, z: number, r: number, staerke: number) => { const s = schein(FARBE.lampe, r, staerke); s.position.set(x, y, z); s.rotation.x = -Q; lampen.add(s); };
  lampe(X(p.ziel.x + p.ziel.b / 2), 0.025, Z(p.ziel.y + p.ziel.h * 0.7), Math.max(1.3, p.ziel.b / 80), 0.34);
  if (p.figur) lampe(X(p.figur.x + p.figur.b / 2), 0.025, Z(p.figur.y + p.figur.h * 0.65), 1.4, 0.3);
  gruppe.add(lampen);

  return {
    gruppe,
    abend(a) {
      for (const f of fenster) f.material.map = himmel[a];
      licht.visible = !a;
      lampen.visible = !!a;
    },
    dispose() {
      gruppe.removeFromParent();
      himmel.forEach((h) => h.dispose());
      gruppe.traverse((o) => {
        const netz = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
        netz.geometry?.dispose();
        // Das Weltmaterial gehört der ganzen Szene
        if (netz.material && (netz.material as THREE.Material) !== holz) { netz.material.map?.dispose(); netz.material.dispose(); }
      });
    },
  };
}

/** Himmel hinter dem Fenster: Tag mit Wolken oder Abend mit ersten Sternen */
function himmelBild(abend: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 170;
  c.height = 220;
  const g = c.getContext("2d")!;
  const v = g.createLinearGradient(0, 0, 0, 220);
  v.addColorStop(0, abend ? "#2c3f6b" : FARBE.himmelHoch);
  v.addColorStop(1, abend ? "#d98c66" : "#e4f5f6");
  g.fillStyle = v;
  g.fillRect(0, 0, 170, 220);
  g.fillStyle = abend ? "rgba(255,240,205,.9)" : "rgba(255,255,255,.92)";
  if (abend) for (let i = 0; i < 12; i++) g.fillRect(zufall(i) * 165, zufall(i * 3) * 110, 2.4, 2.4);
  else for (const [x, y, r] of [[40, 150, 20], [64, 142, 26], [90, 152, 19], [120, 80, 15], [140, 74, 19]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = abend ? "#3c4a4a" : FARBE.laubHell;
  for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(i * 29, 222, 20 + zufall(i * 5) * 16, 0, 7); g.fill(); }
  return textur(c);
}

/** Zielbild mit Aufschrift, dreifach aufgelöst; das Raster bleibt fein sichtbar, damit die Felder zählbar sind. */
function zielBild(ziel: string[][], k: Kasten): THREE.CanvasTexture {
  const s = 3;
  const c = document.createElement("canvas");
  c.width = Math.round(k.b * s);
  c.height = Math.round(k.h * s);
  const g = c.getContext("2d")!;
  g.scale(s, s);
  const [cols, rows] = [ziel[0].length, ziel.length];
  const f = zielFeld(k, cols, rows);
  const [x0, y0] = [(k.b - f * cols) / 2, ZIEL_KOPF + (k.h - ZIEL_KOPF - f * rows) / 2];
  g.fillStyle = LEER;
  g.fillRect(x0, y0, cols * f, rows * f);
  ziel.forEach((zeile, row) => zeile.forEach((farbe, col) => { if (farbe) { g.fillStyle = pixelFill[farbe]; g.fillRect(x0 + col * f, y0 + row * f, f, f); } }));
  g.strokeStyle = "rgba(120,104,84,.55)";
  g.lineWidth = 0.8;
  g.beginPath();
  for (let i = 0; i <= cols; i++) { g.moveTo(x0 + i * f, y0); g.lineTo(x0 + i * f, y0 + rows * f); }
  for (let i = 0; i <= rows; i++) { g.moveTo(x0, y0 + i * f); g.lineTo(x0 + cols * f, y0 + i * f); }
  g.stroke();
  // Zwischen zwei bemalten Feldern hell, sonst verschwimmt ein Balken zu einem Stück
  g.strokeStyle = "rgba(255,250,238,.85)";
  g.lineWidth = 1.1;
  g.beginPath();
  ziel.forEach((zeile, row) => zeile.forEach((farbe, col) => {
    if (!farbe) return;
    const [x, y] = [x0 + col * f, y0 + row * f];
    if (zeile[col + 1]) { g.moveTo(x + f, y); g.lineTo(x + f, y + f); }
    if (ziel[row + 1]?.[col]) { g.moveTo(x, y + f); g.lineTo(x + f, y + f); }
  }));
  g.stroke();
  // Schild oben am Bilderrahmen
  g.fillStyle = "#fff6de";
  g.strokeStyle = "#a3683e";
  g.lineWidth = 1.6;
  g.beginPath();
  g.roundRect(k.b / 2 - 38, 1, 76, ZIEL_KOPF, 6);
  g.fill();
  g.stroke();
  g.fillStyle = FARBE.tinte;
  g.font = '700 14px "DM Sans Variable", system-ui, sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("Zielbild", k.b / 2, 1 + ZIEL_KOPF / 2 + 1);
  const t = textur(c);
  t.anisotropy = 8;
  return t;
}
