// Das Weichenwerk: Weichen, Bretter mit Rinnen und Stiften, Behälter auf der Schiene, Körbe. Maße aus mass.js.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { BREIT, FACH, FIRST, imKasten, KORB, masse, PLATTE, R, rinne, stifte, UNTEN, Z } from "./mass.js";
import { NETZE } from "./regeln.js";

export const FARBE = { links: "#1b6771", rechts: "#e3a32c", schriftL: "#ffffff", schriftR: "#33241a", kugeln: [0xd8344f, 0xee6f7d, 0x8f2350] };
const LACK = 0x1f4f58,
  LACK_HELL = 0x2c6a74,
  MESSING = 0xd0a045,
  EMAIL = "#fbf3e0";
const messing = () => new THREE.MeshStandardMaterial({ color: MESSING, roughness: 0.28, metalness: 0.75, envMapIntensity: 1.5 });
const TIEFE = 0.34;

// ---------- Weiche ----------
/** Bruch mit Bruchstrich auf eine Leinwand, Mitte bei x, y */
function malBruch(c, [z, n], x, y, g, farbe) {
  c.fillStyle = farbe;
  c.font = `500 ${g}px Mathe`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.strokeStyle = farbe;
  c.lineWidth = g * 0.045; // etwas kräftiger, damit die Zahlen auch klein lesbar bleiben
  c.lineJoin = "round";
  for (const [t, h] of [
    [z, -0.17],
    [n, 0.92],
  ]) {
    c.fillText(t, x, y + g * h);
    c.strokeText(t, x, y + g * h);
  }
  c.fillRect(x - g * 0.31, y - g * 0.045, g * 0.62, g * 0.1);
}
const PX = 256; // je Welteinheit
const tafel = (links, rechts) =>
  leinwand(BREIT * PX, (PLATTE + FIRST) * PX, (c, b, h) => {
    const a = links[0] / links[1],
      gross = (anteil) => Math.min(0.56, (anteil * BREIT - 0.08) / 0.62) * PX, // schmale Seiten: Der Bruch bleibt mit Abstand in seiner Fläche
      y = (g) => FIRST * PX + PLATTE * PX * 0.5 - g * 0.17;
    c.fillStyle = "#0a4650"; // dunkler als FARBE, weil das Licht der Halle aufhellt
    c.fillRect(0, 0, b * a, h);
    c.fillStyle = "#d58a10";
    c.fillRect(b * a, 0, b * (1 - a), h);
    malBruch(c, links, (b * a) / 2, y(gross(a)), gross(a), FARBE.schriftL);
    malBruch(c, rechts, (b * (1 + a)) / 2, y(gross(1 - a)), gross(1 - a), "#150b05");
  });
/** Weiche: Der First des Dachs teilt die Breite im Verhältnis der beiden Brüche. bruch = Anteil nach links. Unterkante Mitte bei 0 */
export function baueWeiche(bruch, fest = false) {
  const a = bruch[0] / bruch[1],
    x = (a - 0.5) * BREIT,
    B = BREIT / 2,
    g = new THREE.Group(),
    andere = [bruch[1] - bruch[0], bruch[1]];
  const form = new THREE.Shape(
    [
      [-B, 0],
      [B, 0],
      [B, PLATTE],
      [x, PLATTE + FIRST],
      [-B, PLATTE],
    ].map((p) => new THREE.Vector2(...p)),
  );
  const geo = new THREE.ExtrudeGeometry(form, { depth: TIEFE, bevelEnabled: false });
  geo.translate(0, 0, -TIEFE / 2);
  const uv = geo.attributes.uv,
    pos = geo.attributes.position,
    nor = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (nor.getZ(i) < -0.5 ? -1 : 1) * (pos.getX(i) / BREIT) + 0.5, pos.getY(i) / (PLATTE + FIRST));
  // Vorderseite und Rückseite tragen eigene Tafeln: umgedreht stimmen links und rechts wieder
  geo.clearGroups();
  const [vorn, hinten, rand] = [[], [], []];
  for (let i = 0; i < pos.count; i += 3) (nor.getZ(i) > 0.5 ? vorn : nor.getZ(i) < -0.5 ? hinten : rand).push(i, i + 1, i + 2);
  geo.setIndex([...vorn, ...hinten, ...rand]);
  geo.addGroup(0, vorn.length, 0);
  geo.addGroup(vorn.length, hinten.length, 1);
  geo.addGroup(vorn.length + hinten.length, rand.length, 2);
  const seite = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, envMapIntensity: 0.35 });
  const m = new THREE.Mesh(geo, [seite(tafel(bruch, andere)), seite(tafel(andere, bruch)), messing()]);
  m.castShadow = true;
  g.add(m);
  // Messingleiste auf dem Dach
  const b = new Bau();
  for (const [p, q] of [
    [
      [-B - 0.04, PLATTE - 0.005],
      [x, PLATTE + FIRST + 0.01],
    ],
    [
      [x, PLATTE + FIRST + 0.01],
      [B + 0.04, PLATTE - 0.005],
    ],
  ]) {
    for (const z of [-TIEFE / 2, TIEFE / 2]) b.stange([p[0], p[1], z], [q[0], q[1], z], 0.028, MESSING, { n: 8 });
  }
  if (fest)
    for (const s of [-1, 1])
      for (const y of [0.09, PLATTE - 0.1]) {
        // festgeschraubt
        b.rolle(0.07, 0.07, 0.05, 0xe8d3a0, { p: [s * (B - 0.1), y, TIEFE / 2 + 0.015], r: [Math.PI / 2, 0, 0], n: 16 });
        b.kasten(0.09, 0.018, 0.012, 0x5e4a22, { p: [s * (B - 0.1), y, TIEFE / 2 + 0.045], r: [0, 0, 0.6 * s] });
      }
  g.add(b.netz());
  g.userData.a = a;
  return g;
}

// ---------- Brett ----------
export const HALB = 4.85; // halbe Breite des Rahmens innen
function band(punkte, mehr = 0) {
  // Umriss einer Rinne
  const glatt = new THREE.CatmullRomCurve3(
      punkte.map(([x, y, b]) => new THREE.Vector3(x, y, b)),
      false,
      "centripetal",
    ).getPoints(26),
    l = [],
    r = [];
  glatt.forEach((p, i) => {
    const q = glatt[Math.min(i + 1, 26)],
      o = glatt[Math.max(i - 1, 0)],
      dx = q.x - o.x,
      dy = q.y - o.y,
      w = Math.hypot(dx, dy) || 1,
      b = p.z + mehr;
    l.push([p.x - (dy / w) * b, p.y + (dx / w) * b * 0.35]);
    r.push([p.x + (dy / w) * b, p.y - (dx / w) * b * 0.35]);
  });
  return [...l, ...r.reverse()];
}
const mitF = (netz, tu) => NETZE[netz].knoten.forEach((k, i) => [0, 1].forEach((s) => tu(i, s)));

export function baueBrett(netz) {
  const m = masse(netz),
    g = new THREE.Group(),
    oben = m.auslauf + 0.12,
    hoch = oben - UNTEN,
    S = 150;
  // Emailplatte mit eingelassenen Rinnen
  const bild = leinwand(Math.round(HALB * 2 * S), Math.round(hoch * S), (c, b, h) => {
    const X = (x) => (x + HALB) * S,
      Y = (y) => (oben - y) * S,
      zug = (p) => {
        c.beginPath();
        p.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](X(x), Y(y)));
        c.closePath();
      };
    c.fillStyle = EMAIL;
    c.fillRect(0, 0, b, h);
    const einlauf = [
        [-0.24, oben],
        [0.24, oben],
        [0.95, m.plaetze[0].y + PLATTE + 0.14],
        [-0.95, m.plaetze[0].y + PLATTE + 0.14],
      ],
      wege = [einlauf];
    mitF(netz, (k, s) => wege.push(band(rinne(netz, k, s))));
    c.lineJoin = "round";
    c.strokeStyle = "#c7ad7c";
    c.lineWidth = 9;
    for (const w of wege) {
      zug(w);
      c.stroke();
    }
    c.fillStyle = "#eadcbc";
    for (const w of wege) {
      zug(w);
      c.fill();
    }
  });
  const platte = new THREE.Mesh(new THREE.PlaneGeometry(HALB * 2, hoch), new THREE.MeshStandardMaterial({ map: bild, roughness: 0.5 }));
  platte.position.set(0, UNTEN + hoch / 2, 0);
  platte.receiveShadow = true;
  g.add(platte);
  // Rahmen, Säulen, Stifte, Trichter
  const b = new Bau(),
    my = UNTEN + hoch / 2;
  b.kasten(HALB * 2 + 0.5, hoch + 0.4, 0.2, LACK, { p: [0, my, -0.13] });
  for (const s of [-1, 1]) {
    b.kasten(0.3, hoch + 0.44, 0.74, LACK_HELL, { p: [s * (HALB + 0.13), my, 0.14] });
    b.rolle(0.17, 0.21, UNTEN + 0.1, LACK, { p: [s * (HALB + 0.13), (UNTEN + 0.1) / 2 - 0.05, 0.05], n: 24 });
    b.rolle(0.3, 0.34, 0.2, LACK_HELL, { p: [s * (HALB + 0.13), 0.1, 0.05], n: 24 });
    for (const y of [0.24, UNTEN - 0.24]) b.ring(0.22, 0.045, MESSING, { p: [s * (HALB + 0.13), y, 0.05], r: [Math.PI / 2, 0, 0], n: 28 });
    b.kasten(HALB + 0.33 - 0.36, 0.22, 0.8, LACK_HELL, { p: [(s * (HALB + 0.33 + 0.36)) / 2, oben + 0.08, 0.14] }); // in der Mitte der Einlauf
    b.kasten(0.05, 0.26, 0.7, MESSING, { p: [s * 0.36, oben + 0.08, 0.16] });
  }
  // Unterkante mit einer Öffnung je Fach
  const kanten = [-HALB, ...m.faecher.flatMap((x) => [x - 0.3, x + 0.3]), HALB];
  for (let i = 0; i < kanten.length; i += 2)
    b.kasten(kanten[i + 1] - kanten[i], 0.2, 0.74, LACK_HELL, { p: [(kanten[i] + kanten[i + 1]) / 2, UNTEN - 0.02, 0.14] });
  b.kasten(HALB * 2, 0.2, 0.1, LACK, { p: [0, UNTEN - 0.02, 0.05] });
  for (const x of m.faecher)
    for (const s of [-1, 1]) b.kasten(0.05, 0.3, 0.62, MESSING, { p: [x + s * 0.3, UNTEN - 0.03, 0.2], r: [0, 0, -s * 0.16] });
  mitF(netz, (k, s) => {
    for (const [x, y] of stifte(netz, k, s)) {
      b.rolle(0.05, 0.05, 0.5, MESSING, { p: [x, y, 0.25], r: [Math.PI / 2, 0, 0], n: 14 });
      b.kugel(0.052, 0xf3dc9f, { p: [x, y, 0.5], n: 12 });
    }
  });
  const rahmen = b.netz();
  g.add(rahmen);
  // leere Plätze: Halterung, auf die eine Weiche gesteckt wird
  const plaetze = m.plaetze.map((p) => {
    const h = new THREE.Group(),
      t = leinwand(512, 210, (c, w, hh) => {
        c.fillStyle = "#d9c69d";
        c.beginPath();
        c.roundRect(6, 6, w - 12, hh - 12, 30);
        c.fill();
        c.setLineDash([26, 16]);
        c.lineWidth = 7;
        c.strokeStyle = "#7d6a45";
        c.beginPath();
        c.roundRect(10, 10, w - 20, hh - 20, 28);
        c.stroke();
      });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(BREIT, PLATTE), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7 }));
    f.position.set(0, PLATTE / 2, 0.02);
    const z = new Bau();
    for (const s of [-0.5, 0.5]) z.rolle(0.06, 0.06, 0.24, MESSING, { p: [s, PLATTE / 2, 0.13], r: [Math.PI / 2, 0, 0], n: 16 });
    h.add(f, z.netz());
    h.position.set(p.x, p.y, 0);
    g.add(h);
    return h;
  });
  // leuchtende Wege, je Ast eine Fläche
  const wege = NETZE[netz].knoten.map((_, k) =>
    [0, 1].map((s) => {
      const f = new THREE.Mesh(
        new THREE.ShapeGeometry(new THREE.Shape(band(rinne(netz, k, s)).map(([x, y]) => new THREE.Vector2(x, y)))),
        new THREE.MeshBasicMaterial({ color: s ? FARBE.rechts : FARBE.links, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
      );
      f.position.z = 0.015;
      f.visible = false;
      g.add(f);
      return f;
    }),
  );
  return { g, plaetze, wege, masse: m, oben };
}

// ---------- Korb unter einem Fach ohne Vogel ----------
export function baueKorb() {
  const b = new Bau(),
    { b: B, t: T, h: H } = KORB,
    d = 0.022,
    farbe = 0xb98a3e;
  for (const y of [0.02, H])
    for (const s of [-1, 1]) {
      b.kasten(B + 0.08, 0.06, 0.06, farbe, { p: [0, y, Z + s * (T / 2 + 0.03)] });
      b.kasten(0.06, 0.06, T + 0.08, farbe, { p: [s * (B / 2 + 0.03), y, Z] });
    }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 8; i++) b.kasten(d, H, d, farbe, { p: [(i / 8 - 0.5) * (B + 0.04), H / 2, Z + s * (T / 2 + 0.03)] });
    for (let i = 1; i < 4; i++) b.kasten(d, H, d, farbe, { p: [s * (B / 2 + 0.03), H / 2, Z + (i / 4 - 0.5) * T] });
    b.kasten(B, d, d, farbe, { p: [0, H * 0.5, Z + s * (T / 2 + 0.03)] });
  }
  b.kasten(B + 0.06, 0.03, T + 0.06, 0x7a4a2c, { p: [0, 0.015, Z] });
  return b.netz();
}

// ---------- Behälter ----------
export const TANK = { b: 3.5, t: 0.86, h: 1.05 };
/** Ort der n-ten Kugel im Behälter, Boden bei y = 0 */
export const imTank = (n) => imKasten(n, 0, 0.42, Z, TANK.b - 0.08, TANK.t - 0.08);
export function baueTank(schiene) {
  const g = new THREE.Group(),
    { b: B, t: T, h: H } = TANK,
    b = new Bau(),
    y0 = 0.4;
  // Boden, Auslauf, Kanten
  b.kasten(B + 0.12, 0.09, T + 0.12, LACK_HELL, { p: [0, y0 - 0.045, Z] });
  b.dazu(new THREE.CylinderGeometry(0.62, 0.3, 0.3, 4, 1), LACK, { p: [0, 0.22, Z], r: [0, Math.PI / 4, 0] });
  b.kasten(0.46, 0.1, 0.5, MESSING, { p: [0, 0.04, Z] });
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.kasten(0.08, H, 0.08, MESSING, { p: [s * (B / 2 + 0.02), y0 + H / 2, Z + t * (T / 2 + 0.02)] });
  for (const t of [-1, 1]) b.kasten(B + 0.12, 0.08, 0.08, MESSING, { p: [0, y0 + H, Z + t * (T / 2 + 0.02)] });
  for (const s of [-1, 1]) {
    b.kasten(0.08, 0.08, T + 0.12, MESSING, { p: [s * (B / 2 + 0.02), y0 + H, Z] });
    // Aufhängung mit Rollen auf der Schiene
    b.kasten(0.09, schiene - y0 - H + 0.1, 0.09, LACK_HELL, { p: [s * 1.3, (schiene + y0 + H) / 2, Z - 0.08] });
    b.rolle(0.2, 0.2, 0.1, MESSING, { p: [s * 1.3, schiene + 0.2, Z], r: [Math.PI / 2, 0, 0], n: 26 });
    b.rolle(0.07, 0.07, 0.24, LACK, { p: [s * 1.3, schiene + 0.2, Z], r: [Math.PI / 2, 0, 0], n: 14 });
  }
  g.add(b.netz());
  const glas = new THREE.Mesh(
    new THREE.BoxGeometry(B, H, T),
    new THREE.MeshStandardMaterial({ color: 0xdff1ef, transparent: true, opacity: 0.18, roughness: 0.05, envMapIntensity: 2, depthWrite: false }),
  );
  glas.position.set(0, y0 + H / 2, Z);
  glas.renderOrder = 3;
  g.add(glas);
  // Schieber unter dem Auslauf
  const schieber = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.6), messing());
  schieber.position.set(0, -0.03, Z);
  schieber.castShadow = true;
  g.add(schieber);
  return { g, schieber };
}
