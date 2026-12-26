// Unbelebtes für den Hafen: Pakete, Schiff, Laderaum, Kran, Kai. Eine Welteinheit ist ein Meter.
import * as THREE from "three";
import { Bau, viereck, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

/** Paketfarben. Blau, Orange und Violett gehören Länge, Breite und Höhe, Rot den Lücken. */
export const FARBEN = [0x2f9a8a, 0xe3b23c, 0xa63d73, 0x6d9a45, 0xe59bb7, 0x66736c, 0xa8744f, 0x8ccfc6, 0xc9c25a];
export const farbtext = (f) => "#" + f.toString(16).padStart(6, "0");
export const LUFT = 0.035; // Spalt zwischen Paketen

let kacheln = null;
/** Blech für 1 m²: Rillen, dunkle Fuge am Rand, damit man die Meter zählen kann */
function blech(rillen) {
  return leinwand(128, 128, (g, b, h) => {
    g.fillStyle = "#f4f4f4";
    g.fillRect(0, 0, b, h);
    if (rillen)
      for (let i = 0; i < 4; i++) {
        const x = 8 + i * 30,
          v = g.createLinearGradient(x, 0, x + 22, 0);
        v.addColorStop(0, "#d2d2d2");
        v.addColorStop(0.25, "#c4c4c4");
        v.addColorStop(0.75, "#fff");
        v.addColorStop(1, "#ececec");
        g.fillStyle = v;
        g.fillRect(x, 0, 22, h);
      }
    g.strokeStyle = "#8d8d8d";
    g.lineWidth = 5;
    g.strokeRect(0, 0, b, h);
  });
}
function schrift(v, hell) {
  return leinwand(256, 112, (g, b, h) => {
    g.font = '700 84px "Jost", sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = hell ? "#2e2a3a" : "#fffdf6";
    g.fillText(v + " m³", b / 2, h / 2 + 5, b - 8);
  });
}
/** Paket mit den Maßen f, Mitte unten im Ursprung. gruppe.userData: { stoffe, rand } für das Röntgenbild */
export function paket(f, farbe, v) {
  if (!kacheln) {
    kacheln = [blech(true), blech(false)];
    for (const t of kacheln) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  const g = new THREE.Group(),
    L = f.l - LUFT,
    B = f.b - LUFT,
    H = f.h - 0.02,
    geo = new THREE.BoxGeometry(L, H, B),
    uv = geo.attributes.uv,
    masse = [
      [f.b, f.h],
      [f.b, f.h],
      [f.l, f.b],
      [f.l, f.b],
      [f.l, f.h],
      [f.l, f.h],
    ];
  for (let i = 0; i < 24; i++) uv.setXY(i, uv.getX(i) * masse[i >> 2][0], uv.getY(i) * masse[i >> 2][1]);
  const wand = new THREE.MeshStandardMaterial({ color: farbe, map: kacheln[0], roughness: 0.62 }),
    deckel = new THREE.MeshStandardMaterial({ color: farbe, map: kacheln[1], roughness: 0.62 }),
    kern = new THREE.Mesh(geo, [wand, wand, deckel, deckel, wand, wand]);
  kern.position.y = H / 2 + 0.01;
  kern.castShadow = kern.receiveShadow = true;
  // Rahmen: Kanten und Ecken wie bei einem Container
  const b = new Bau(),
    d = 0.075,
    c = new THREE.Color(farbe).multiplyScalar(0.72).getHex();
  for (const x of [-1, 1])
    for (const z of [-1, 1]) b.kasten(d, H, d, c, { p: [x * (L / 2 - d / 2 + 0.008), H / 2 + 0.01, z * (B / 2 - d / 2 + 0.008)] });
  for (const y of [d / 2, H - d / 2 + 0.02])
    for (const s of [-1, 1]) {
      b.kasten(L, d, d, c, { p: [0, y, s * (B / 2 - d / 2 + 0.008)] });
      b.kasten(d, d, B, c, { p: [s * (L / 2 - d / 2 + 0.008), y, 0] });
    }
  const rahmen = b.netz();
  rahmen.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  g.add(kern, rahmen);
  const stoffe = [wand, deckel, rahmen.material],
    m = new THREE.MeshBasicMaterial({
      map: schrift(v, 0.3 * (farbe >> 16) + 0.59 * ((farbe >> 8) & 255) + 0.11 * (farbe & 255) > 165),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  stoffe.push(m);
  for (const [breit, ort, dreh] of [
    [f.l, [0, 0, B / 2], 0],
    [f.l, [0, 0, -B / 2], Math.PI],
    [f.b, [L / 2, 0, 0], Math.PI / 2],
    [f.b, [-L / 2, 0, 0], -Math.PI / 2],
  ]) {
    const w = Math.min(breit * 0.8, f.h * 1.5, 1.7),
      t = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.4375), m);
    t.position.set(ort[0] * 1.012, H / 2, ort[2] * 1.012);
    t.rotation.y = dreh;
    g.add(t);
  }
  const rand = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: farbe }));
  rand.position.y = kern.position.y;
  rand.visible = false;
  g.add(rand);
  g.userData = { stoffe, rand };
  return g;
}
/** Paket durchsichtig machen: 1 = fest */
export function klar(g, k) {
  const { stoffe, rand } = g.userData;
  for (const m of stoffe) {
    if (m.transparent !== k < 1 && !m.polygonOffset) ((m.transparent = k < 1), (m.needsUpdate = true));
    m.opacity = k;
    if (!m.polygonOffset) m.depthWrite = k > 0.9;
  }
  rand.visible = k < 0.6;
  g.traverse((d) => d.isMesh && (d.castShadow = k > 0.9 && !d.material.polygonOffset));
}

/** Rumpf aus einem Umriss, der nach unten schmaler wird */
function rumpf(b, umriss, stufen) {
  for (let i = 0; i < stufen.length - 1; i++) {
    const [y0, s0, farbe] = stufen[i],
      [y1, s1] = stufen[i + 1],
      l = [];
    umriss.forEach(([x, z], j) => {
      const [x2, z2] = umriss[(j + 1) % umriss.length],
        p = (a, c, y, s) => [a * (1 - (1 - s) * 0.35), y, c * s];
      l.push(...viereck(p(x, z, y0, s0), p(x2, z2, y0, s0), p(x2, z2, y1, s1), p(x, z, y1, s1)));
    });
    b.dreiecke(l, farbe);
  }
}
/** Schiff um den Laderaum: Deck auf y = 0, Bug rechts, Brücke links. Gibt { netz, kapitaen: [x, y, z], bug: [x, y, z] } */
export function schiff({ l, b: tief }) {
  const b = new Bau(),
    W = tief / 2 + 0.95,
    hinten = -l / 2 - 3.7,
    vorn = l / 2 + 1.2,
    spitze = l / 2 + 4,
    um = [];
  for (let i = 0; i <= 6; i++) um.push([hinten + 0.5 - 0.5 * Math.sin((i / 6) * Math.PI), W * -Math.cos((i / 6) * Math.PI) * 0.98]);
  for (let i = 0; i <= 14; i++) {
    const t = -1 + (i / 14) * 2,
      a = Math.abs(t) ** 1.7;
    um.push([spitze + (vorn - spitze) * a, -W * t]);
  }
  um.reverse();
  rumpf(b, um, [
    [-1.9, 0.8, 0x9c3b34],
    [-0.95, 0.93, 0xe9e2d2],
    [-0.83, 0.94, 0x24506a],
    [0.02, 1, 0x24506a],
  ]);
  // Deck als Fächer
  const mitte = [0, 0.02, 0];
  b.dreiecke(
    um.map((p, i) => [mitte, [um[(i + 1) % um.length][0], 0.02, um[(i + 1) % um.length][1]], [p[0], 0.02, p[1]]]),
    0xb98a5c,
    { rausch: 0 },
  );
  b.dreiecke(
    um.map((p, i) => [mitte, [p[0], 0.02, p[1]], [um[(i + 1) % um.length][0], 0.02, um[(i + 1) % um.length][1]]]),
    0xb98a5c,
  );
  // Schanzkleid, am Laderaum unterbrochen
  um.forEach((p, i) => {
    const q = um[(i + 1) % um.length],
      bug = Math.min(p[0], q[0]) >= vorn - 0.01,
      heck = Math.max(p[0], q[0]) < hinten + 0.7;
    if (!bug && !heck) return;
    const h = (x) => (bug ? 0.28 + Math.max(0, x - vorn) * 0.16 : 0.42);
    const A = [p[0], 0, p[1]],
      B = [q[0], 0, q[1]],
      C = [q[0], h(q[0]), q[1]],
      D = [p[0], h(p[0]), p[1]];
    b.dreiecke([...viereck(A, B, C, D), ...viereck(D, C, B, A)], 0x24506a);
    b.stange(D, C, 0.045, 0xf3ead8, { n: 6 });
  });
  for (const s of [-1, 1]) b.stange([hinten + 0.6, 0.02, s * W * 0.98], [vorn, 0.02, s * W * 0.98], 0.05, 0xf3ead8, { n: 6 });
  // Brücke: Podest mit Bullaugen, dahinter Steuerhaus und Schornstein
  const bx = -l / 2 - 2.15;
  b.kasten(1.9, 1.1, Math.min(tief, 3.6), 0xf6efe0, { p: [bx, 0.57, -0.1] });
  b.kasten(2.05, 0.1, Math.min(tief, 3.6) + 0.16, 0xc9593f, { p: [bx, 1.16, -0.1] });
  const vz = Math.min(tief, 3.6) / 2 - 0.1;
  for (const x of [-0.5, 0.35])
    b.rolle(0.2, 0.2, 0.05, 0x24506a, { p: [bx + x, 0.6, vz + 0.02], r: [Math.PI / 2, 0, 0], n: 20 }).rolle(0.14, 0.14, 0.06, 0xffd98a, {
      p: [bx + x, 0.6, vz + 0.03],
      r: [Math.PI / 2, 0, 0],
      n: 20,
    });
  const hz = -vz + 0.35;
  b.kasten(1.5, 1.15, 1, 0xf6efe0, { p: [bx - 0.1, 1.78, hz] }).kasten(1.75, 0.12, 1.25, 0xc9593f, { p: [bx - 0.1, 2.41, hz] });
  for (const x of [-0.38, 0.22]) b.kasten(0.46, 0.46, 0.04, 0xffd98a, { p: [bx - 0.02 + x, 1.95, hz + 0.51] });
  b.kasten(0.04, 0.46, 0.6, 0xffd98a, { p: [bx + 0.66, 1.95, hz] });
  b.rolle(0.24, 0.27, 1, 0xe3b23c, { p: [bx - 0.85, 2.4, hz + 0.9], n: 20 }).rolle(0.25, 0.25, 0.22, 0x2a2f3c, {
    p: [bx - 0.85, 2.85, hz + 0.9],
    n: 20,
  });
  // Bugspill und Rettungsring
  b.rolle(0.2, 0.24, 0.34, 0x5a6472, { p: [l / 2 + 1.9, 0.19, 0], n: 16 }).rolle(0.28, 0.28, 0.07, 0x3e4754, { p: [l / 2 + 1.9, 0.38, 0], n: 16 });
  for (let i = 0; i < 8; i++)
    b.ring(0.2, 0.055, i % 2 ? 0xfaf3e4 : 0xcf4a40, {
      p: [bx - 0.62 + 1.75 * 0.9, 0.62, vz + 0.05],
      r: [0, 0, (i * Math.PI) / 4],
      bogen: Math.PI / 4,
      n: 4,
    });
  return { netz: b.netz(), kapitaen: [bx - 0.02, 1.21, vz - 0.55], bug: [l / 2 + 1.9, 0.42, 0], schlot: [bx - 0.85, 3.1, hz + 0.9] };
}

const gitter = (grund, linie, d) =>
  leinwand(128, 128, (g, b, h) => {
    g.fillStyle = grund;
    g.fillRect(0, 0, b, h);
    g.strokeStyle = linie;
    g.lineWidth = d;
    g.strokeRect(0, 0, b, h);
  });
/** Laderaum: Boden und Wände mit Metergitter, Rahmen aus Stahl. waende: [{ netz, glas, n: [x, z] }] zeigt je nach Blick Blech oder Glas */
export function laderaum({ l, b: t, h }) {
  const gruppe = new THREE.Group(),
    flaeche = (b, c, grund, linie) => {
      const m = gitter(grund, linie, 5);
      m.wrapS = m.wrapT = THREE.RepeatWrapping;
      m.repeat.set(b, c);
      const n = new THREE.Mesh(new THREE.PlaneGeometry(b, c), new THREE.MeshStandardMaterial({ map: m, roughness: 0.9 }));
      n.receiveShadow = true;
      return n;
    };
  const boden = flaeche(l, t, "#efe2c4", "#b79f72");
  boden.rotation.x = -Math.PI / 2;
  boden.position.y = 0.035;
  gruppe.add(boden);
  const waende = [
    [0, 1, l],
    [0, -1, l],
    [1, 0, t],
    [-1, 0, t],
  ].map(([nx, nz, breit]) => {
    const netz = flaeche(breit, h, "#dde3ea", "#9fadbb");
    netz.position.set((nx * l) / 2, h / 2, (nz * t) / 2);
    netz.rotation.y = nz === 1 ? Math.PI : nz === -1 ? 0 : (-nx * Math.PI) / 2;
    const glas = new THREE.Mesh(
      netz.geometry,
      new THREE.MeshBasicMaterial({ color: 0xcfeaf5, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }),
    );
    glas.position.copy(netz.position);
    glas.rotation.copy(netz.rotation);
    glas.renderOrder = 5;
    gruppe.add(netz, glas);
    return { netz, glas, n: [nx, nz] };
  });
  const b = new Bau(),
    d = 0.07,
    n = d / 2 - 0.008, // Leisten stehen etwas vor der Wand, in derselben Ebene flimmert die Kante
    F = 0xfff1d0;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.kasten(d, h + 0.03, d, F, { p: [x * (l / 2 + d / 2), h / 2, z * (t / 2 + d / 2)] });
  for (const s of [-1, 1]) {
    b.kasten(l + 2 * d, d, d, F, { p: [0, h, s * (t / 2 + n)] }).kasten(d, d, t + 2 * d, F, { p: [s * (l / 2 + n), h, 0] });
    b.kasten(l + 2 * d - 0.016, d, d, 0x8a6a45, { p: [0, 0.03, s * (t / 2 + n)] }).kasten(d, d, t + 2 * d - 0.016, 0x8a6a45, {
      p: [s * (l / 2 + n), 0.03, 0],
    });
  }
  gruppe.add(b.netz({ empfang: false }));
  return { gruppe, waende };
}

/** Portalkran hinter dem Schiff: { gruppe (fährt längs), katze (fährt quer), seile, geschirr } */
export function kran() {
  const gruppe = new THREE.Group(),
    b = new Bau(),
    G = 0x6fa796,
    D = 0x4d7d6e,
    hoch = 15;
  for (const x of [-1, 1]) {
    b.stange([x * 1.5, 0, -3.2], [x * 0.7, hoch, -4], 0.16, G, { n: 8 }).stange([x * 1.5, 0, -6.4], [x * 0.7, hoch, -4.8], 0.16, G, { n: 8 });
    b.stange([x * 1.42, 1.6, -3.3], [x * 1.42, 1.6, -6.2], 0.09, D)
      .stange([x * 1.25, 4.6, -3.5], [x * 1.42, 1.6, -6.2], 0.07, D)
      .stange([x * 1.25, 4.6, -3.5], [x * 1.25, 4.6, -5.7], 0.08, D);
    b.kasten(0.5, 0.36, 0.9, 0x3a4152, { p: [x * 1.5, 0.18, -3.2] }).kasten(0.5, 0.36, 0.9, 0x3a4152, { p: [x * 1.5, 0.18, -6.4] });
  }
  b.stange([-1.25, 4.6, -3.5], [1.25, 4.6, -3.5], 0.09, D).stange([-1.42, 1.6, -6.2], [1.42, 1.6, -6.2], 0.09, D);
  b.kasten(0.5, 0.5, 16, G, { p: [0, hoch, 1] });
  gruppe.add(b.netz());
  const seile = [],
    geschirr = new THREE.Group(),
    stoff = new THREE.MeshStandardMaterial({ color: 0x3a3440, roughness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), stoff);
    s.position.set((i & 1 ? 1 : -1) * 0.22, 0.5, (i & 2 ? 1 : -1) * 0.12);
    seile.push(s);
    geschirr.add(s);
  }
  const g = new Bau().kasten(0.86, 0.14, 0.42, 0xf0b13a, { p: [0, 0.07, 0] }).kasten(0.3, 0.16, 0.3, 0x3a4152, { p: [0, 0.2, 0] });
  for (const x of [-0.36, 0.36]) g.kasten(0.1, 0.12, 0.44, 0x3a4152, { p: [x, 0, 0] });
  geschirr.add(g.netz());
  return { gruppe, seile, geschirr, hoch };
}

/** Kai, Lichtmasten, Containerstapel, Hafenmeisterei. Kaikante auf z = 0, Fläche auf y = 0 */
export function kai() {
  const g = new THREE.Group();
  const boden = leinwand(1024, 512, (c, b, h) => {
    c.fillStyle = "#6f6a86";
    c.fillRect(0, 0, b, h);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(${wuerfel() > 0.5 ? "255,240,220" : "30,24,50"},${wuerfel(0.06)})`;
      c.fillRect(wuerfel(b), wuerfel(h), wuerfel(46, 6), wuerfel(16, 4));
    }
    c.strokeStyle = "rgba(44,38,66,.45)";
    c.lineWidth = 2;
    for (let x = 0; x <= b; x += 64) c.strokeRect(x, -5, 64, h + 10);
    for (let y = 0; y <= h; y += 64) c.strokeRect(-5, y, b + 10, 64);
    for (const [x, y, r] of [
      [330, 420, 250],
      [720, 410, 270],
      [90, 300, 200],
      [970, 300, 220],
    ]) {
      const v = c.createRadialGradient(x, y, 10, x, y, r);
      v.addColorStop(0, "rgba(255,206,130,.62)");
      v.addColorStop(0.5, "rgba(255,186,110,.24)");
      v.addColorStop(1, "rgba(255,180,100,0)");
      c.fillStyle = v;
      c.fillRect(0, 0, b, h);
    }
    c.fillStyle = "#e9bf55";
    c.fillRect(0, h - 26, b, 9);
    c.fillStyle = "#4a4560";
    for (const y of [330, 212]) c.fillRect(0, y, b, 7);
  });
  const flur = new THREE.Mesh(new THREE.PlaneGeometry(44, 22), new THREE.MeshStandardMaterial({ map: boden, roughness: 0.95 }));
  flur.rotation.x = -Math.PI / 2;
  flur.position.z = -11;
  flur.receiveShadow = true;
  g.add(flur);
  const b = new Bau();
  b.kasten(44, 2.6, 0.5, 0x565073, { p: [0, -1.32, -0.02] }).kasten(44, 0.16, 0.42, 0x8d87a3, { p: [0, 0.02, -0.02] });
  for (let x = -18; x <= 18; x += 3) b.rolle(0.19, 0.19, 1.7, 0x2f2a40, { p: [x, -1.1, 0.34], n: 12 });
  for (const x of [-7.4, 6.6])
    b.rolle(0.15, 0.2, 0.42, 0x39354c, { p: [x, 0.3, -0.5], n: 16 }).rolle(0.24, 0.24, 0.12, 0x4d4864, { p: [x, 0.52, -0.5], n: 16 });
  // Stapel im Hintergrund, gedeckte Farben
  const matt = [0x7c5566, 0x4f6d7d, 0x8a7a5a, 0x5c6a56, 0x7a6884, 0x86604f];
  const stapel = (x, z, n, dreh) => {
    for (let y = 0; y < n; y++) {
      const f = matt[Math.floor(wuerfel(matt.length))];
      b.kasten(2.9, 1.16, 1.25, f, { p: [x + wuerfel(0.12), 0.6 + y * 1.2, z], r: [0, dreh, 0] });
      for (let i = -5; i <= 5; i++)
        if (!dreh) b.kasten(0.05, 1.0, 0.03, new THREE.Color(f).multiplyScalar(0.8).getHex(), { p: [x + i * 0.25, 0.6 + y * 1.2, z + 0.64] });
    }
  };
  for (const [x, z, n] of [
    [-15, -9, 2],
    [-11.8, -9.2, 3],
    [-8.6, -9, 2],
    [-5.2, -10.4, 3],
    [-2, -10.4, 1],
    [4.6, -10.4, 3],
    [7.8, -10.2, 2],
    [11.2, -9, 3],
    [14.4, -9, 1],
    [-13, -13, 3],
    [-3, -14, 3],
    [1.4, -14, 2],
    [9, -14, 3],
    [15, -13, 3],
  ])
    stapel(x, z, n, 0);
  // Hafenmeisterei
  b.kasten(3, 2, 2.2, 0xa5695a, { p: [-9.6, 1, -5] }).kasten(3.3, 0.2, 2.5, 0x4a3550, { p: [-9.6, 2.1, -5] });
  // Lichtmasten
  const masten = [
    [-5.8, -2.4],
    [6.4, -2.6],
  ];
  for (const [x, z] of masten) {
    b.rolle(0.08, 0.13, 8, 0x3f3a52, { p: [x, 4, z], n: 10 }).rolle(0.3, 0.36, 0.3, 0x59536f, { p: [x, 0.15, z], n: 14 });
    b.kasten(1.2, 0.5, 0.2, 0x3f3a52, { p: [x, 8, z + 0.1], r: [0.5, 0, 0] });
  }
  g.add(b.netz());
  const licht = new Bau();
  for (const x of [-10.4, -9.6, -8.8]) licht.kasten(0.5, 0.62, 0.04, 0xffd27a, { p: [x, 1.15, -3.88] });
  for (const [x, z] of masten)
    for (const i of [-0.38, 0, 0.38]) licht.rolle(0.16, 0.16, 0.08, 0xfff0c4, { p: [x + i, 7.94, z + 0.24], r: [Math.PI / 2 + 0.5, 0, 0], n: 14 });
  const ln = licht.netz({ schatten: false, empfang: false });
  ln.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  g.add(ln);
  return g;
}

/** Hafenwasser mit Lichtstreifen: { netz, jeBild(zeit) } */
export function wasser() {
  const t = leinwand(512, 512, (c, b, h) => {
    c.fillStyle = "#1f4a5e";
    c.fillRect(0, 0, b, h);
    for (let i = 0; i < 420; i++) {
      const y = wuerfel(h),
        x = wuerfel(b),
        w = wuerfel(70, 14);
      c.strokeStyle = wuerfel() > 0.35 ? `rgba(120,190,205,${wuerfel(0.22, 0.06)})` : `rgba(12,30,48,${wuerfel(0.3, 0.1)})`;
      c.lineWidth = wuerfel(3.5, 1.5);
      for (const dx of [0, -b])
        (c.beginPath(), c.moveTo(x + dx, y), c.quadraticCurveTo(x + dx + w / 2, y + wuerfel(6, -6), x + dx + w, y), c.stroke());
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 4);
  const g = new THREE.Group(),
    n = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ map: t, roughness: 0.32, metalness: 0.1 }));
  n.rotation.x = -Math.PI / 2;
  n.receiveShadow = true;
  g.add(n);
  const glanz = leinwand(64, 256, (c) => {
    for (let y = 0; y < 256; y += 9) {
      const w = 14 + wuerfel(34),
        k = Math.sin((y / 256) * Math.PI);
      c.fillStyle = `rgba(255,205,130,${0.5 * k})`;
      c.beginPath();
      c.ellipse(32 + wuerfel(10, -10), y, w / 2, 2.6, 0, 0, 7);
      c.fill();
    }
  });
  const streifen = [-7.5, 5.5, 9.5].map((x, i) => {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 9),
      new THREE.MeshBasicMaterial({ map: glanz, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, 0.02, 5 + i);
    g.add(s);
    return s;
  });
  return {
    netz: g,
    jeBild(zeit) {
      t.offset.set(zeit * 0.006, Math.sin(zeit * 0.25) * 0.02);
      streifen.forEach((s, i) => (s.material.opacity = 0.4 + 0.12 * Math.sin(zeit * 1.3 + i * 2)));
    },
  };
}
/** Folienrolle am Kai, Dicke folgt dem Vorrat */
export function folienrolle() {
  const g = new THREE.Group(),
    rolle = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1.5, 32),
      new THREE.MeshStandardMaterial({ color: 0xbfe6ee, roughness: 0.22, metalness: 0.35 }),
    ),
    b = new Bau().rolle(0.12, 0.12, 2, 0x8a6a45, { r: [0, 0, Math.PI / 2], n: 14 });
  rolle.rotation.z = Math.PI / 2;
  rolle.castShadow = true;
  for (const x of [-0.95, 0.95]) b.stange([x, 0, 0], [x, -0.85, 0.4], 0.06, 0x3f3a52).stange([x, 0, 0], [x, -0.85, -0.4], 0.06, 0x3f3a52);
  g.add(rolle, b.netz());
  g.position.y = 0.85;
  return { gruppe: g, setze: (k) => rolle.scale.set(0.14 + 0.52 * Math.sqrt(k), 1, 0.14 + 0.52 * Math.sqrt(k)), rolle };
}
