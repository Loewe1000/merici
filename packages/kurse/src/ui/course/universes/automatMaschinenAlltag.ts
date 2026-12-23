import * as THREE from "three";
import { Bau, FARBE, kiste, klemme, misch, Q, schein, verlauf } from "../welt";
import { SCHRIFT } from "./automatArt";
import { fassung, GELB, glas, GRUEN, type Maschine, Modell, netz, ROT, schrauben, sockel, type Werkzeug, zahlIn } from "./automatModell";

/**
 * Maschinen aus dem Alltag: Drehkreuz, Treppenlicht, Codeschloss, Lastenaufzug, Waschmaschine, Ampel, Parkhaus und
 * Getränkeautomat. Fuß bei y = 0, Front nach +z, höchstens 3,4 breit und 3,2 hoch.
 */

// ------------------------------------------------------------------ Drehkreuz

export function drehkreuz({ kunst }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.4, 1.7);
  b.quader(1.55, 0.04, 1.5, FARBE.petrol, { p: [0.72, 0.2, 0] }, 0.02);
  for (let i = 0; i < 4; i++) b.quader(1.5, 0.03, 0.09, "#5fb4b2", { p: [0.72, 0.215, -0.54 + i * 0.36] }, 0);
  // Säule mit Münzeinwurf
  b.quader(1.16, 2.1, 1.0, FARBE.rot, { p: [-0.98, 1.24, 0] }, 0.12)
    .quader(0.86, 1.5, 0.06, FARBE.creme, { p: [-0.98, 1.3, 0.5] }, 0.05)
    .quader(1.26, 0.12, 1.1, FARBE.messing, { p: [-0.98, 2.32, 0] }, 0.05)
    .quader(0.42, 0.56, 0.06, FARBE.messing, { p: [-0.98, 1.32, 0.54] }, 0.06)
    .quader(0.07, 0.32, 0.03, FARBE.dunkel, { p: [-0.98, 1.36, 0.575] }, 0.01)
    .rohr(0.26, 0.3, 0.12, FARBE.metallDunkel, { p: [-0.98, 2.43, 0] }, 20);
  schrauben(b, -0.98, 1.3, 0.535, 0.36, 0.68);
  // Tor dahinter mit Schild, Rettungsring und Geländer
  b.quader(0.16, 2.9, 0.16, FARBE.holz, { p: [1.56, 1.6, -0.55] }, 0.04).quader(0.16, 2.9, 0.16, FARBE.holz, { p: [-0.32, 1.6, -0.55] }, 0.04)
    .quader(2.3, 0.18, 0.2, FARBE.holzDunkel, { p: [0.62, 3.02, -0.55] }, 0.05).quader(1.66, 0.46, 0.08, FARBE.petrolDunkel, { p: [0.62, 2.68, -0.45] }, 0.06)
    .rohr(0.055, 0.055, 1.2, FARBE.metallHell, { p: [1.5, 0.8, 0.4] }, 12).rohr(0.055, 0.055, 1.1, FARBE.metallHell, { p: [1.5, 1.35, -0.05], r: [Q, 0, 0] }, 12).kugel(0.09, FARBE.messing, { p: [1.5, 1.42, 0.45] });
  for (let i = 0; i < 8; i++) b.teil(new THREE.TorusGeometry(0.3, 0.085, 8, 6, Math.PI / 4), i % 2 ? FARBE.weiss : FARBE.rot, { p: [1.42, 2.02, -0.36], r: [0, 0, (i * Math.PI) / 4], glatt: true });
  const m = new Modell(
    { dreh: 0, frei: 0, wurf: 0, ruck: 0 },
    (t, alt) => {
      const geht = !!t.zeichen && t.zeichen !== "m";
      return { frei: t.endzustand ? 1 : 0, dreh: alt.dreh + (geht && alt.frei ? 1 : 0), wurf: t.zeichen === "m" ? 1 : 0, ruck: geht && !alt.frei ? 1 : 0 };
    },
    (h, stoss, t, u) => {
      kreuz.rotation.y = -(h.dreh + stoss * (h.ruck > 0 ? 0.05 : 0)) * ((2 * Math.PI) / 3);
      muenze.visible = t.zeichen === "m" && u < 0.8;
      muenze.position.y = misch(1.62, 1.38, verlauf.weich(klemme(u / 0.7)));
      muenze.position.z = misch(1.35, 0.56, verlauf.weich(klemme(u / 0.7)));
      muenze.rotation.set(0, Q, u * 5);
      const frei = h.frei > 0.5;
      if (war !== frei) kunst.stelle(licht, (war = frei) ? GRUEN : ROT, true);
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  m.gruppe.add(kunst.text("MÜNZE", 0.7, 0.24, { gewicht: 800, farbe: FARBE.rotDunkel, weite: 0.06, gross: 0.8, luft: 0 }, [-0.98, 1.84, 0.54]));
  m.gruppe.add(kunst.text("FREIBAD", 1.54, 0.36, { gewicht: 800, farbe: FARBE.creme, weite: 0.12, gross: 0.76 }, [0.62, 2.68, -0.4]));
  const licht = kunst.lampe(0.24, [-0.98, 2.58, 0.02]);
  m.gruppe.add(licht);
  // Drei Arme um eine schräge Achse: Einer versperrt immer waagerecht den Weg.
  const achse = new THREE.Group();
  achse.position.set(-0.34, 1.5, 0.22);
  achse.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, -1, 0).normalize());
  const arme = new Bau();
  arme.profil([[0, -0.1], [0.24, -0.1], [0.24, 0.1], [0.12, 0.24], [0, 0.24]], FARBE.messing);
  for (let i = 0; i < 3; i++) {
    const w = Math.PI + (i * 2 * Math.PI) / 3;
    const r = new THREE.Vector3(Math.cos(w), 1, Math.sin(w)).normalize();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), r));
    const p = (l: number): [number, number, number] => [r.x * l, r.y * l, r.z * l];
    arme.rohr(0.065, 0.065, 1.4, "#c9d2d8", { p: p(0.8), r: [e.x, e.y, e.z] }, 12).rohr(0.085, 0.085, 0.26, FARBE.rot, { p: p(1.42), r: [e.x, e.y, e.z] }, 12).kugel(0.085, FARBE.rot, { p: p(1.55) });
  }
  const kreuz = arme.netz(kunst.mat);
  achse.add(kreuz);
  m.gruppe.add(achse);
  const muenze = netz(kunst, m.gruppe, new Bau().rohr(0.15, 0.15, 0.045, "#ffd257", { r: [0, 0, Q] }, 20).rohr(0.1, 0.1, 0.055, FARBE.messing, { r: [0, 0, Q] }, 16), [-0.98, 2, 0.7]);
  return m;
}

// ------------------------------------------------------------------ Treppenhauslicht

export function treppenlicht({ kunst }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.4, 1.6);
  b.quader(3.2, 2.8, 0.1, "#f1d9ae", { p: [0, 1.6, -0.6] }, 0.02).quader(0.12, 2.8, 1.25, FARBE.creme, { p: [-1.58, 1.6, -0.02] }, 0.03).quader(3.36, 0.16, 1.4, FARBE.rotDunkel, { p: [0, 3.05, 0] }, 0.05).quader(3.2, 0.1, 0.03, FARBE.holz, { p: [0, 1.0, -0.54] }, 0);
  for (let i = 0; i < 6; i++) b.quader(0.42, 0.26 * (i + 1), 1.05, i % 2 ? "#b97c46" : FARBE.holz, { p: [-0.62 + i * 0.4, 0.18 + 0.13 * (i + 1), 0] }, 0.02).quader(0.45, 0.05, 1.1, FARBE.creme, { p: [-0.63 + i * 0.4, 0.2 + 0.26 * (i + 1), 0] }, 0.02);
  for (let i = 0; i < 6; i += 1) b.rohr(0.025, 0.025, 0.6, FARBE.creme, { p: [-0.62 + i * 0.4, 0.5 + 0.26 * (i + 1), 0.46] }, 8);
  b.rohr(0.045, 0.045, 2.5, FARBE.rot, { p: [0.38, 1.98, 0.46], r: [0, 0, -Math.atan2(0.4, 0.26)] }, 10);
  // Taster und Fenster mit Sensor
  b.quader(0.42, 0.6, 0.06, FARBE.messing, { p: [-1.12, 1.42, -0.53] }, 0.05).quader(0.78, 0.86, 0.08, FARBE.holzDunkel, { p: [1.0, 2.42, -0.54] }, 0.04).rohr(0.02, 0.02, 0.42, FARBE.dunkel, { p: [-0.3, 2.78, 0] }, 6);
  b.profil([[0.06, 0.34], [0.12, 0.3], [0.42, 0.02], [0.44, 0], [0.38, 0.02], [0.1, 0.26]], FARBE.rot, { p: [-0.3, 2.28, 0] }, 22).kugel(0.09, FARBE.metall, { p: [0.47, 2.42, -0.5] });
  const m = new Modell(
    { an: 0, hell: 0, taste: 0 },
    (t) => ({ an: t.endzustand ? 1 : 0, hell: t.zeichen === "h" ? 1 : 0 }),
    (h, stoss, t) => {
      taster.position.z = -0.46 - (t.zeichen === "t" ? 0.07 * stoss : 0);
      sonne.position.y = misch(2.02, 2.46, h.hell);
      (himmel.material as THREE.MeshBasicMaterial).color.set("#3b4f7d").lerp(new THREE.Color("#a7dcef"), h.hell);
      kegel.visible = h.an > 0.02;
      (kegel.material as THREE.MeshBasicMaterial).opacity = 0.34 * h.an;
      schirm.material.opacity = 0.8 * h.an;
      if (war !== h.an > 0.5) kunst.stelle(birne, FARBE.lampe, (war = h.an > 0.5));
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  const taster = netz(kunst, m.gruppe, new Bau().rohr(0.13, 0.13, 0.12, FARBE.rot, { r: [Q, 0, 0] }, 18), [-1.12, 1.42, -0.46]);
  const himmel = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.7), new THREE.MeshBasicMaterial({ color: "#3b4f7d" }));
  himmel.position.set(1.0, 2.42, -0.49);
  const sonne = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: "#ffd257" }));
  sonne.position.set(1.0, 2.1, -0.485);
  m.gruppe.add(himmel, sonne);
  netz(kunst, m.gruppe, new Bau().quader(0.62, 0.05, 0.05, FARBE.holz, { p: [0, 0, 0] }, 0).quader(0.05, 0.74, 0.05, FARBE.holz, {}, 0).quader(0.86, 0.12, 0.2, FARBE.creme, { p: [0, -0.46, 0.03] }, 0.03), [1.0, 2.42, -0.46]);
  const birne = kunst.lampe(0.14, [-0.3, 2.24, 0]);
  const kegel = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.35, 1.9, 28, 1, true), new THREE.MeshBasicMaterial({ color: "#ffe19a", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  kegel.position.set(-0.3, 1.3, 0);
  kegel.renderOrder = 3;
  const schirm = schein("#ffdf9a", 1.5, 0);
  schirm.position.set(-0.3, 2.0, -0.5);
  m.gruppe.add(birne, kegel, schirm);
  m.gruppe.add(kunst.text("t", 0.26, 0.2, { gewicht: 800, farbe: FARBE.tinte, gross: 1, luft: 0 }, [-1.12, 1.2, -0.49]));
  return m;
}

// ------------------------------------------------------------------ Codeschloss

const TASTEN = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
const tasteBei = (i: number): [number, number] => [((i % 3) - 1) * 0.58, 1.6 - Math.floor(i / 3) * 0.37];

export function codeschloss({ kunst }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.0, 1.6);
  b.quader(2.36, 2.3, 0.95, FARBE.messing, { p: [0, 1.33, 0] }, 0.24).quader(2.42, 0.1, 1.0, "#c98d22", { p: [0, 0.42, 0] }, 0.04).quader(2.42, 0.1, 1.0, "#c98d22", { p: [0, 2.24, 0] }, 0.04)
    .quader(1.94, 1.98, 0.06, FARBE.petrolDunkel, { p: [0, 1.3, 0.49] }, 0.08).quader(1.34, 0.42, 0.05, FARBE.dunkel, { p: [-0.18, 2.02, 0.52] }, 0.06);
  schrauben(b, 0, 1.33, 0.47, 1.07, 1.02, "#fff0c0");
  TASTEN.forEach((_, i) => { const [x, y] = tasteBei(i); b.quader(0.48, 0.3, 0.12, FARBE.creme, { p: [x, y, 0.55] }, 0.06); });
  for (const x of [-0.56, 0.56]) b.rohr(0.2, 0.22, 0.12, "#c98d22", { p: [x, 2.5, 0] }, 18);
  fassung(b, 0.74, 2.02, 0.53, 0.13);
  const m = new Modell(
    { auf: 0, taste: 0 },
    (t) => ({ auf: t.endzustand ? 1 : 0, taste: Math.max(0, TASTEN.indexOf(t.zeichen)) }),
    (h, stoss, t, u) => {
      const auf = verlauf.feder(h.auf);
      buegel.position.y = 2.46 + 0.32 * auf;
      buegel.rotation.y = -0.5 * auf;
      const i = TASTEN.indexOf(t.zeichen);
      druck.visible = i >= 0 && !t.anfang && u < 1;
      if (i >= 0) { const [x, y] = tasteBei(i); druck.position.set(x, y, 0.565 - 0.06 * stoss); }
      const offen = t.endzustand;
      schirm.setze(offen ? "OFFEN" : t.gelesen.slice(-6) || "CODE", offen ? "#8df0ad" : t.gelesen ? "#ffc94d" : "#8aa3a0");
      if (war !== offen) kunst.stelle(licht, (war = offen) ? GRUEN : ROT, true);
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  const schirm = kunst.anzeige(1.24, 0.34, { gewicht: 800, gross: 0.84, weite: 0.1, farbe: "#8aa3a0" }, [-0.18, 2.02, 0.555]);
  m.gruppe.add(schirm.netz);
  const ziffern = kunst.tafel(1.7, 1.46, (g, w, h) => {
    g.fillStyle = FARBE.tinte;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `800 ${h * 0.17}px ${SCHRIFT}`;
    TASTEN.forEach((z, i) => { const [x, y] = tasteBei(i); g.fillText(z, w * (0.5 + x / 1.7), h * (0.51 - (y - 1.045) / 1.46)); });
  });
  ziffern.netz.position.set(0, 1.045, 0.615);
  m.gruppe.add(ziffern.netz);
  const druck = netz(kunst, m.gruppe, new Bau().quader(0.5, 0.32, 0.13, FARBE.orange, {}, 0.06));
  const licht = kunst.lampe(0.13, [0.74, 2.02, 0.54]);
  m.gruppe.add(licht);
  // Bügel dreht sich beim Öffnen um sein linkes Bein.
  const buegel = netz(kunst, m.gruppe, new Bau().teil(new THREE.TorusGeometry(0.56, 0.115, 12, 26, Math.PI), "#c3ced5", { p: [0.56, 0.14, 0], glatt: true }).rohr(0.115, 0.115, 0.6, "#c3ced5", { p: [0, -0.14, 0] }, 14).rohr(0.115, 0.115, 0.3, "#c3ced5", { p: [1.12, 0.02, 0] }, 14), [-0.56, 2.46, 0]);
  return m;
}

// ------------------------------------------------------------------ Lastenaufzug

export function aufzug({ kunst }: Werkzeug): Maschine {
  const stock = (i: number) => 0.2 + i * 0.93;
  const b = new Bau();
  sockel(b, 3.4, 1.6);
  // Schacht
  b.quader(1.4, 2.92, 0.08, "#8a5b45", { p: [-0.62, 1.66, -0.62] }, 0);
  for (let i = 0; i < 11; i++) b.quader(1.38, 0.02, 0.02, "#6f4636", { p: [-0.62, 0.36 + i * 0.26, -0.57] }, 0);
  for (const x of [-1.34, 0.1]) for (const z of [-0.55, 0.6]) b.quader(0.1, 2.95, 0.1, FARBE.rotDunkel, { p: [x, 1.65, z] }, 0.02);
  b.quader(1.7, 0.14, 1.4, FARBE.rotDunkel, { p: [-0.62, 3.12, 0.02] }, 0.04);
  // Stockwerke
  for (let i = 0; i < 3; i++) {
    b.quader(1.5, 0.1, 1.25, FARBE.holz, { p: [0.88, stock(i) - 0.03, 0] }, 0.03).quader(1.52, 0.12, 0.06, FARBE.holzDunkel, { p: [0.88, stock(i) - 0.03, 0.63] }, 0.02).quader(1.5, 0.84, 0.06, i % 2 ? FARBE.cremeDunkel : FARBE.creme, { p: [0.88, stock(i) + 0.44, -0.6] }, 0);
    fassung(b, 0.24, Math.max(0.34, stock(i) - 0.03), 0.68, 0.09);
  }
  b.quader(0.1, 2.75, 0.1, FARBE.holzDunkel, { p: [1.6, 1.55, 0.55] }, 0.02).quader(1.62, 0.1, 1.35, FARBE.holzDunkel, { p: [0.88, stock(3) - 0.04, 0] }, 0.03);
  kiste(b, 1.3, stock(0) + 0.02, -0.2, 0.46); kiste(b, 0.86, stock(0) + 0.02, -0.28, 0.36, FARBE.creme); kiste(b, 1.25, stock(1) + 0.02, -0.2, 0.42, FARBE.holzHell, FARBE.rotDunkel);
  b.rohr(0.16, 0.16, 0.42, FARBE.petrol, { p: [1.32, stock(2) + 0.23, -0.2] }, 16).rohr(0.13, 0.13, 0.36, FARBE.messing, { p: [0.98, stock(2) + 0.2, -0.26] }, 16);
  const m = new Modell(
    { hoehe: 0, licht: 0 },
    (t) => {
      const z = zahlIn(t.name);
      const h = /^eg|erd|unten|keller/i.test(t.name) ? 0 : /oben|dach/i.test(t.name) ? 2 : (z ?? t.nummer);
      return { hoehe: klemme(h, 0, 2), licht: klemme(h, 0, 2) };
    },
    (h, stoss, t) => {
      // Wer oben „hoch“ oder unten „runter“ drückt, spürt nur einen Ruck.
      const steht = Math.abs(h.hoehe - h.licht) < 0.01 && Math.abs(h.hoehe - Math.round(h.hoehe)) < 0.01 && !t.anfang;
      const y = stock(0) + h.hoehe * 0.93 + (steht ? stoss * 0.05 * (t.zeichen === "r" ? -1 : 1) : 0);
      korb.position.y = y;
      seil.scale.y = 3.02 - y - 0.8;
      seil.position.y = y + 0.8 + seil.scale.y / 2;
      gewicht.position.y = 2.55 - h.hoehe * 0.93;
      rad.rotation.z = -h.hoehe * 3.4;
      const i = Math.round(h.hoehe);
      if (war !== i) { war = i; lampen.forEach((l, k) => kunst.stelle(l, GELB, k === i)); }
    },
  );
  let war = -1;
  netz(kunst, m.gruppe, b);
  const korb = netz(kunst, m.gruppe, new Bau().quader(1.18, 0.08, 1.0, FARBE.metallDunkel, { p: [0, 0.04, 0] }, 0.02).quader(1.18, 0.07, 1.0, FARBE.messing, { p: [0, 0.8, 0] }, 0.03).quader(1.16, 0.74, 0.05, FARBE.creme, { p: [0, 0.42, -0.46] }, 0)
    .quader(0.06, 0.76, 0.9, FARBE.messing, { p: [-0.56, 0.42, 0] }, 0.02).quader(0.06, 0.76, 0.06, FARBE.messing, { p: [0.56, 0.42, 0.45] }, 0.02).quader(0.56, 0.44, 0.5, FARBE.holzHell, { p: [0, 0.31, 0.05] }, 0.03).quader(0.6, 0.07, 0.54, FARBE.rotDunkel, { p: [0, 0.44, 0.05] }, 0.02).quader(0.6, 0.07, 0.54, FARBE.rotDunkel, { p: [0, 0.16, 0.05] }, 0.02), [-0.62, 0.2, 0]);
  const seil = netz(kunst, m.gruppe, new Bau().rohr(0.022, 0.022, 1, FARBE.dunkel, {}, 6), [-0.62, 2, 0]);
  const gewicht = netz(kunst, m.gruppe, new Bau().quader(0.16, 0.5, 0.3, FARBE.metall, {}, 0.03), [-1.5, 2.5, 0]);
  const rad = netz(kunst, m.gruppe, new Bau().ring(0.26, 0.06, FARBE.messing, {}).quader(0.5, 0.05, 0.05, FARBE.rot, {}, 0).quader(0.05, 0.5, 0.05, FARBE.rot, {}, 0).rohr(0.07, 0.07, 0.14, FARBE.metallDunkel, { r: [Q, 0, 0] }, 12), [-0.62, 3.05, 0.78]);
  const lampen = [0, 1, 2].map((i) => kunst.lampe(0.09, [0.24, Math.max(0.34, stock(i) - 0.03), 0.72]));
  m.gruppe.add(...lampen);
  ["EG", "1. OG", "2. OG"].forEach((name, i) => m.gruppe.add(kunst.text(name, 0.74, 0.27, { grund: "#fff7e2", rand: FARBE.holz, gewicht: 800, gross: 0.8, luft: 0.14 }, [0.72, Math.max(0.34, stock(i) - 0.03), 0.69])));
  return m;
}

// ------------------------------------------------------------------ Waschmaschine

export function waschmaschine({ kunst }: Werkzeug): Maschine {
  const mitte: [number, number, number] = [0, 1.28, 0.66];
  const b = new Bau();
  sockel(b, 3.0, 1.7);
  b.quader(2.5, 2.75, 1.34, FARBE.creme, { p: [0, 1.58, 0] }, 0.14).quader(2.52, 0.62, 0.1, FARBE.rot, { p: [0, 2.58, 0.64] }, 0.05).quader(2.6, 0.1, 1.44, FARBE.holzHell, { p: [0, 2.98, 0] }, 0.04)
    .quader(0.72, 0.34, 0.05, FARBE.cremeDunkel, { p: [-0.78, 2.58, 0.7] }, 0.04).quader(0.3, 0.05, 0.06, FARBE.messing, { p: [-0.78, 2.5, 0.74] }, 0.02).quader(1.0, 0.36, 0.05, FARBE.dunkel, { p: [0.16, 2.58, 0.69] }, 0.05)
    .quader(2.3, 0.12, 0.05, FARBE.cremeDunkel, { p: [0, 0.32, 0.67] }, 0.02);
  b.teil(new THREE.CylinderGeometry(0.76, 0.76, 0.1, 40, 1, true), FARBE.metall, { p: mitte, r: [Q, 0, 0], glatt: true }).teil(new THREE.CircleGeometry(0.74, 36), "#453f45", { p: [mitte[0], mitte[1], 0.68] }).ring(0.76, 0.08, FARBE.metallHell, { p: [mitte[0], mitte[1], 0.7] });
  // Seifenpaket und Korb obenauf
  b.quader(0.42, 0.3, 0.3, FARBE.petrol, { p: [-0.8, 3.18, 0] }, 0.03).quader(0.44, 0.1, 0.31, FARBE.creme, { p: [-0.8, 3.18, 0] }, 0.02);
  fassung(b, 0.92, 2.58, 0.7, 0.13);
  const m = new Modell(
    { tuer: 1, dreh: 0, ruettel: 0 },
    (t, alt) => {
      const n = t.name.toLowerCase();
      const offen = /offen|auf/.test(n) || (!/zu|läuft|laeuft|fertig|wäsch/.test(n) && t.zeichen === "o") || (t.anfang && !/zu|läuft|fertig/.test(n) && !t.endzustand);
      const laeuft = /läuft|laeuft|wasch|wäsch/.test(n) || (!/offen|zu|fertig/.test(n) && t.zeichen === "s");
      return { tuer: offen ? 1 : 0, dreh: alt.dreh + (laeuft || t.zeichen === "f" ? 2.6 : 0), ruettel: laeuft ? 1 : 0 };
    },
    (h, stoss, t, u) => {
      tuer.rotation.y = -1.95 * h.tuer;
      waesche.rotation.z = -h.dreh * Math.PI;
      m.gruppe.rotation.z = h.ruettel * stoss * Math.sin(u * 44) * 0.012;
      schirm.setze(t.name || (t.ausgabe || t.zeichen || "bereit"), t.endzustand ? "#8df0ad" : "#ffc94d");
      if (war !== t.endzustand) kunst.stelle(licht, (war = t.endzustand) ? GRUEN : GELB, war);
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  const w = new Bau();
  ([[0.3, 0.1, FARBE.blau], [-0.24, 0.3, FARBE.rot], [-0.3, -0.2, FARBE.gelb], [0.12, -0.34, FARBE.weiss], [0.04, 0.02, FARBE.glas], [0.42, -0.2, FARBE.rosa]] as [number, number, string][]).forEach(([x, y, f], i) => w.klumpen(0.22, f, { p: [x, y, 0], s: [1.15, 0.85, 0.5], r: [0, 0, i] }));
  for (let i = 0; i < 12; i++) w.kugel(0.03, FARBE.metall, { p: [Math.cos(i * 0.52) * 0.64, Math.sin(i * 0.52) * 0.64, -0.03] }, 6);
  const waesche = netz(kunst, m.gruppe, w, [mitte[0], mitte[1], 0.72]);
  const tuer = new THREE.Group();
  tuer.position.set(-0.8, mitte[1], 0.78);
  netz(kunst, tuer, new Bau().ring(0.7, 0.1, FARBE.messing, { p: [0.8, 0, 0.02] }).ring(0.6, 0.035, FARBE.metallHell, { p: [0.8, 0, 0.07] }).quader(0.16, 0.4, 0.12, FARBE.metall, { p: [0, 0, 0] }, 0.03).quader(0.12, 0.34, 0.12, FARBE.rot, { p: [1.5, 0, 0.09] }, 0.04));
  const scheibe = glas(new THREE.CircleGeometry(0.62, 30), 0.26, "#bfe9f5");
  scheibe.position.set(0.8, 0, 0.05);
  tuer.add(scheibe);
  const schirm = kunst.anzeige(0.94, 0.3, { gewicht: 800, gross: 0.86, farbe: "#ffc94d", luft: 0.1 }, [0.16, 2.58, 0.725]);
  const licht = kunst.lampe(0.13, [0.92, 2.58, 0.71]);
  m.gruppe.add(tuer, schirm.netz, licht);
  return m;
}

// ------------------------------------------------------------------ Ampel am Werkstatttor

/** Fußgängerzeichen: eine Figur, stehend oder gehend */
function fussgaenger(g: CanvasRenderingContext2D, w: number, h: number, geht: boolean, farbe: string): void {
  const u = h / 10;
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = g.fillStyle = farbe;
  g.lineWidth = u * 1.35;
  g.beginPath();
  g.arc(w / 2, u * 2, u * 1.05, 0, 7);
  g.fill();
  const z = (p: [number, number][]) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(w / 2 + x * u, y * u) : g.moveTo(w / 2 + x * u, y * u))); g.stroke(); };
  if (geht) { z([[0, 4], [-0.2, 6.2], [1.7, 9]]); z([[-0.2, 6.2], [-1.8, 8.9]]); z([[0, 4], [1.9, 5.6]]); z([[0, 4], [-1.7, 5.4]]); }
  else { z([[-0.5, 4], [-0.5, 9]]); z([[0.5, 4], [0.5, 9]]); z([[-1.7, 6], [-1.2, 4], [1.2, 4], [1.7, 6]]); }
}

export function ampel({ kunst }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.4, 1.6);
  b.quader(3.1, 0.03, 1.36, "#767b83", { p: [0, 0.2, 0] }, 0);
  for (let i = 0; i < 5; i++) b.quader(0.34, 0.02, 1.0, FARBE.creme, { p: [-1.2 + i * 0.6, 0.222, 0.05] }, 0);
  const kasten = (x: number, y: number, breit: number, hoch: number) => b.quader(breit + 0.16, hoch + 0.16, 0.1, FARBE.creme, { p: [x, y, -0.2] }, 0.12).quader(breit, hoch, 0.5, "#39413f", { p: [x, y, 0] }, 0.12);
  b.rohr(0.1, 0.13, 1.0, FARBE.metallDunkel, { p: [-0.62, 0.6, 0] }, 14).rohr(0.09, 0.12, 1.5, FARBE.metallDunkel, { p: [0.95, 0.9, 0] }, 14).quader(1.6, 0.09, 0.09, FARBE.metallDunkel, { p: [0.2, 1.36, -0.1] }, 0.02);
  kasten(-0.62, 2.0, 0.98, 2.2);
  kasten(0.95, 2.3, 0.86, 1.5);
  const hoehen = [2.72, 2.02, 1.32];
  for (const y of hoehen) b.teil(new THREE.CylinderGeometry(0.33, 0.33, 0.34, 22, 1, true, Q, Math.PI), "#2b3231", { p: [-0.62, y, 0.4], r: [Q, 0, 0], glatt: true });
  b.quader(0.34, 0.46, 0.24, FARBE.gelb, { p: [0.95, 1.12, 0.1] }, 0.05).rohr(0.24, 0.24, 0.1, FARBE.messing, { p: [0.95, 3.2, 0], r: [Q, 0, 0] }, 22).rohr(0.19, 0.19, 0.12, FARBE.creme, { p: [0.95, 3.2, 0], r: [Q, 0, 0] }, 22);
  const FARBEN = [ROT, GELB, GRUEN];
  const m = new Modell(
    { licht: 0, geht: 0, uhr: 0 },
    (t, alt) => {
      const n = t.name.toLowerCase();
      const licht = /gelb|yellow/.test(n) ? 1 : /gr[uü]n|green|frei/.test(n) ? 2 : /rot|red/.test(n) ? 0 : t.nummer % 3;
      return { licht, geht: t.ausgabe === "gehen" ? 1 : t.ausgabe === "stopp" ? 0 : alt.geht, uhr: alt.uhr + (t.zeichen === "z" ? 1 : 0) };
    },
    (h, stoss, t) => {
      taste.position.z = 0.26 - (t.zeichen === "t" ? 0.07 * stoss : 0);
      zeiger.rotation.z = (-h.uhr * Math.PI) / 3;
      const licht = t.name || t.anfang ? Math.round(h.licht) : -1;
      const geht = h.geht > 0.5;
      if (war !== licht) { war = licht; lampen.forEach((l, i) => kunst.stelle(l, FARBEN[i], i === licht)); }
      gehen.material.opacity = geht ? 1 : 0.16;
      stehen.material.opacity = geht ? 0.16 : 1;
    },
  );
  let war = -2;
  netz(kunst, m.gruppe, b);
  const lampen = hoehen.map((y) => kunst.lampe(0.27, [-0.62, y, 0.2]));
  const stehen = kunst.tafel(0.62, 0.62, (g, w, h) => fussgaenger(g, w, h, false, "#ff6a50")).netz;
  const gehen = kunst.tafel(0.62, 0.62, (g, w, h) => fussgaenger(g, w, h, true, "#63e58a")).netz;
  stehen.position.set(0.95, 2.66, 0.27);
  gehen.position.set(0.95, 1.94, 0.27);
  m.gruppe.add(...lampen, stehen, gehen);
  const taste = netz(kunst, m.gruppe, new Bau().rohr(0.11, 0.11, 0.1, FARBE.rot, { r: [Q, 0, 0] }, 18), [0.95, 1.12, 0.26]);
  const zeiger = netz(kunst, m.gruppe, new Bau().quader(0.035, 0.17, 0.03, FARBE.rotDunkel, { p: [0, 0.07, 0] }, 0), [0.95, 3.2, 0.08]);
  return m;
}

// ------------------------------------------------------------------ Parkhaus

function auto(farbe: string): Bau {
  const b = new Bau();
  b.quader(0.7, 0.26, 1.1, farbe, { p: [0, 0.25, 0] }, 0.09).quader(0.58, 0.24, 0.58, farbe, { p: [0, 0.46, -0.08] }, 0.09).quader(0.5, 0.17, 0.6, "#cfeef5", { p: [0, 0.47, -0.05] }, 0.05).quader(0.6, 0.05, 0.05, FARBE.metallHell, { p: [0, 0.17, 0.55] }, 0.02);
  for (const x of [-1, 1]) {
    b.kugel(0.055, FARBE.lampe, { p: [x * 0.23, 0.28, 0.54] }, 8);
    for (const z of [-0.32, 0.32]) b.rohr(0.13, 0.13, 0.1, FARBE.dunkel, { p: [x * 0.31, 0.13, z], r: [0, 0, Q] }, 14);
  }
  return b;
}

export function parkhaus({ kunst }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.5, 2.0, 0.1);
  b.quader(3.3, 0.03, 1.86, "#757a83", { p: [0, 0.2, 0.1] }, 0);
  // Gebäude: zwei Plätze unten, eine Etage darüber
  b.quader(2.3, 2.75, 0.1, FARBE.cremeDunkel, { p: [0.55, 1.6, -0.76] }, 0).quader(2.4, 0.86, 1.1, FARBE.creme, { p: [0.55, 1.86, -0.2] }, 0.05).quader(2.52, 0.12, 1.24, FARBE.rot, { p: [0.55, 2.34, -0.2] }, 0.04).quader(2.52, 0.1, 1.2, FARBE.rot, { p: [0.55, 1.42, -0.2] }, 0.03);
  for (const x of [-0.6, 0.55, 1.7]) b.quader(0.13, 1.2, 0.2, FARBE.holzDunkel, { p: [x, 0.8, 0.25] }, 0.03);
  for (let i = 0; i < 4; i++) b.quader(0.36, 0.36, 0.05, "#7fb9c4", { p: [-0.25 + i * 0.53, 1.88, 0.36] }, 0.03);
  for (const x of [-0.6, 0.55, 1.7]) b.quader(0.05, 0.015, 1.2, FARBE.creme, { p: [x, 0.222, 0.4] }, 0);
  b.quader(0.1, 0.5, 0.1, FARBE.metallDunkel, { p: [1.08, 2.6, -0.2] }, 0.02).quader(0.66, 0.66, 0.1, FARBE.blau, { p: [1.08, 2.92, -0.2] }, 0.08).quader(1.26, 0.42, 0.1, FARBE.dunkel, { p: [0.02, 2.66, -0.1] }, 0.05);
  // Säule der Schranke
  b.quader(0.36, 0.98, 0.36, FARBE.rot, { p: [-0.72, 0.68, 0.86] }, 0.06).quader(0.42, 0.1, 0.42, FARBE.messing, { p: [-0.72, 1.18, 0.86] }, 0.03);
  const platz: [number, number][] = [[1.12, -0.05], [-0.02, -0.05]];
  const m = new Modell(
    { eins: 0, zwei: 0, arm: 0, ruck: 0 },
    (t, alt) => {
      const n = t.name.toLowerCase();
      let drin = alt.eins + alt.zwei;
      if (n) drin = /leer/.test(n) ? 0 : /voll/.test(n) ? 2 : klemme(zahlIn(n) ?? t.nummer, 0, 2);
      else if (t.ausgabe === "auf") drin = klemme(drin + (t.imKopf === "a" ? -1 : 1), 0, 2);
      return { eins: drin > 0 ? 1 : 0, zwei: drin > 1 ? 1 : 0, arm: t.ausgabe === "auf" ? 1 : t.ausgabe === "zu" || t.anfang ? 0 : alt.arm, ruck: t.ausgabe === "zu" ? 1 : 0 };
    },
    (h, stoss) => {
      arm.rotation.z = -(verlauf.feder(klemme(h.arm)) * 1.25 + h.ruck * stoss * 0.12);
      [h.eins, h.zwei].forEach((d, i) => {
        const a = autos[i];
        a.visible = d > 0.02;
        // erst vor dem Parkhaus entlang, dann in die Lücke
        const [x, z] = platz[i];
        const quer = klemme(d / 0.6);
        a.position.set(misch(-1.95, x, quer), 0.21, misch(0.95, z, klemme((d - 0.5) / 0.5)));
        a.rotation.y = misch(Q, 0, klemme((d - 0.4) / 0.4));
        a.scale.setScalar(klemme(d / 0.12) * 0.92);
      });
      const voll = h.zwei > 0.5;
      const frei = 2 - Math.round(h.eins) - Math.round(h.zwei);
      schirm.setze(voll ? "VOLL" : `${frei} frei`, voll ? "#ff8a70" : "#8df0ad");
      const offen = h.arm > 0.5;
      if (war !== offen) kunst.stelle(licht, (war = offen) ? GRUEN : ROT, true);
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  m.gruppe.add(kunst.text("P", 0.6, 0.6, { gewicht: 800, farbe: "#ffffff", gross: 0.9 }, [1.08, 2.92, -0.14]));
  const schirm = kunst.anzeige(1.2, 0.36, { gewicht: 800, gross: 0.84, farbe: "#8df0ad", luft: 0.1 }, [0.02, 2.66, -0.04]);
  const licht = kunst.lampe(0.14, [-0.72, 1.3, 0.86]);
  m.gruppe.add(schirm.netz, licht);
  const a = new Bau().rohr(0.12, 0.12, 0.14, FARBE.messing, { r: [Q, 0, 0] }, 16);
  for (let i = 0; i < 6; i++) a.quader(0.21, 0.13, 0.07, i % 2 ? FARBE.rot : FARBE.weiss, { p: [-0.16 - i * 0.2, 0, 0.02] }, 0.01);
  const arm = netz(kunst, m.gruppe, a, [-0.72, 1.0, 1.1]);
  const autos = [auto(FARBE.blau), auto(FARBE.orange)].map((x) => netz(kunst, m.gruppe, x));
  return m;
}

// ------------------------------------------------------------------ Getränkeautomat

function flasche(b: Bau, x: number, y: number, z: number, farbe: string): void {
  b.profil([[0, 0], [0.115, 0], [0.125, 0.04], [0.125, 0.28], [0.05, 0.4], [0.05, 0.48], [0, 0.48]], farbe, { p: [x, y, z] }, 12).rohr(0.055, 0.055, 0.05, FARBE.messing, { p: [x, y + 0.49, z] }, 10).rohr(0.129, 0.129, 0.13, FARBE.creme, { p: [x, y + 0.16, z] }, 12);
}

export function getraenke({ kunst }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.1, 1.6);
  b.quader(2.7, 2.95, 1.2, FARBE.rot, { p: [0, 1.66, -0.05] }, 0.14).quader(2.5, 0.42, 0.08, FARBE.creme, { p: [0, 2.8, 0.55] }, 0.08).quader(1.7, 1.52, 0.05, "#5b3a33", { p: [-0.36, 1.78, 0.54] }, 0.05)
    .quader(0.66, 1.52, 0.06, FARBE.rotDunkel, { p: [0.92, 1.78, 0.55] }, 0.06).quader(1.7, 0.56, 0.06, FARBE.rotDunkel, { p: [-0.36, 0.62, 0.55] }, 0.06).quader(1.4, 0.4, 0.05, "#3a2826", { p: [-0.36, 0.6, 0.58] }, 0.04).quader(1.46, 0.07, 0.3, FARBE.messing, { p: [-0.36, 0.4, 0.68] }, 0.02);
  const sorten = [FARBE.orange, FARBE.glas, FARBE.blau, FARBE.gelb];
  for (let r = 0; r < 2; r++) {
    const y = 1.06 + r * 0.74;
    b.quader(1.6, 0.05, 0.3, FARBE.messing, { p: [-0.36, y, 0.66] }, 0.01);
    for (let c = 0; c < 4; c++) flasche(b, -0.93 + c * 0.38, y + 0.03, 0.67, sorten[(c + r * 2) % 4]);
  }
  for (const x of [-1.22, 0.5]) b.quader(0.06, 1.56, 0.32, FARBE.messing, { p: [x, 1.78, 0.68] }, 0.02);
  b.quader(1.78, 0.06, 0.32, FARBE.messing, { p: [-0.36, 2.55, 0.68] }, 0.02).quader(0.54, 0.34, 0.05, FARBE.dunkel, { p: [0.92, 2.3, 0.6] }, 0.04)
    .quader(0.4, 0.26, 0.06, FARBE.messing, { p: [0.92, 1.9, 0.6] }, 0.04).quader(0.24, 0.05, 0.04, FARBE.dunkel, { p: [0.92, 1.9, 0.63] }, 0.01).quader(0.44, 0.24, 0.16, FARBE.messing, { p: [0.92, 1.12, 0.64] }, 0.04).quader(0.34, 0.16, 0.1, "#3a2826", { p: [0.92, 1.15, 0.7] }, 0.02);
  for (let i = 0; i < 4; i++) b.rohr(0.075, 0.075, 0.06, sorten[i], { p: [0.8 + (i % 2) * 0.24, 1.62 - Math.floor(i / 2) * 0.2, 0.6], r: [Q, 0, 0] }, 14);
  const m = new Modell(
    { fall: 0, wechsel: 0 },
    (t) => ({ fall: /G/.test(t.ausgabe) ? 1 : 0, wechsel: /R/.test(t.ausgabe) ? 1 : 0 }),
    (h, stoss, t, u) => {
      const wirft = !!t.zeichen && !t.anfang && u < 0.62;
      muenze.visible = wirft;
      muenze.scale.setScalar(t.zeichen === "z" ? 1.25 : 1);
      muenze.position.set(0.92, misch(2.5, 1.9, klemme(u / 0.55)), misch(1.05, 0.68, klemme(u / 0.55)));
      muenze.rotation.y = u * 9;
      const f = klemme((h.fall - 0.25) / 0.75);
      ware.visible = h.fall > 0.02;
      ware.position.set(-0.36, misch(1.75, 0.58, verlauf.huepf(f)), 0.78);
      ware.rotation.z = Q * klemme(f * 1.4);
      gibt.visible = h.wechsel > 0.5;
      gibt.position.y = misch(1.34, 1.16, klemme(h.wechsel * 2 - 1));
      m.gruppe.rotation.z = h.fall > 0.02 && u < 1 ? stoss * Math.sin(u * 30) * 0.006 : 0;
      schirm.setze(t.name || t.ausgabe || "0 €", /G/.test(t.ausgabe) ? "#8df0ad" : "#ffc94d");
    },
  );
  netz(kunst, m.gruppe, b);
  m.gruppe.add(kunst.text("GETRÄNKE", 2.3, 0.38, { gewicht: 800, farbe: FARBE.rotDunkel, weite: 0.12, gross: 0.86 }, [0, 2.8, 0.6]));
  const scheibe = glas(new THREE.PlaneGeometry(1.66, 1.48), 0.14);
  scheibe.position.set(-0.36, 1.78, 0.85);
  m.gruppe.add(scheibe);
  const schirm = kunst.anzeige(0.5, 0.3, { gewicht: 800, gross: 0.8, farbe: "#ffc94d", luft: 0.06 }, [0.92, 2.3, 0.63]);
  m.gruppe.add(schirm.netz);
  const geld = (r: number) => new Bau().rohr(r, r, 0.04, FARBE.metallHell, { r: [Q, 0, 0] }, 20).rohr(r * 0.68, r * 0.68, 0.05, FARBE.gelb, { r: [Q, 0, 0] }, 18);
  const muenze = netz(kunst, m.gruppe, geld(0.14));
  const gibt = netz(kunst, m.gruppe, geld(0.12), [0.92, 1.16, 0.77]);
  const w = new Bau();
  flasche(w, 0, -0.24, 0, FARBE.orange);
  const ware = netz(kunst, m.gruppe, w);
  return m;
}
