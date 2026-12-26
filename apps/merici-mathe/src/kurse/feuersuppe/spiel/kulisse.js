// Küche eines Gasthauses am Abend: gemauerter Herd vorn, Theke, Wand mit Rundfenster, Regal, Laternen, Empore für hochkant.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

const HOLZ = 0x9a5f38, DUNKEL = 0x5e3a28;
/** Putz mit Lichthöfen, ein paar Ziegeln und Holzverkleidung unten. Boden der Wand bei 0.84 der Höhe */
function malWand(c, b, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [o, f] of [[0, "#153a50"], [0.35, "#1f5568"], [0.62, "#2b6a78"], [1, "#1f4f5e"]]) g.addColorStop(o, f);
  c.fillStyle = g;
  c.fillRect(0, 0, b, h);
  for (let i = 0; i < 520; i++) { // Putz
    c.globalAlpha = wuerfel(0.07, 0.02);
    c.fillStyle = i % 2 ? "#7fb9c4" : "#0f2f42";
    c.beginPath();
    c.ellipse(wuerfel(b), wuerfel(h * 0.8), wuerfel(70, 14), wuerfel(26, 6), wuerfel(3), 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  for (const [x0, y0, n] of [[0.1, 0.52, 5], [0.86, 0.2, 5], [0.66, 0.62, 3], [0.3, 0.16, 3]]) { // abgeplatzte Stellen
    for (let r = 0; r < n; r++) for (let k = 0; k < n - Math.abs(r - (n >> 1)); k++) {
      c.fillStyle = ["#8c5a48", "#7d4f42", "#9b6a54"][(r * 3 + k) % 3];
      c.globalAlpha = 0.62;
      c.beginPath();
      c.roundRect(b * x0 + (k - n / 2 + (r % 2) * 0.5 + Math.abs(r - (n >> 1)) * 0.5) * 52, h * y0 + r * 25, 48, 21, 5);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  for (const [x, y, r] of [[0.24, 0.3, 430], [0.76, 0.3, 430], [0.5, 0.86, 760]]) { // Laternen und Glut
    const l = c.createRadialGradient(b * x, h * y, 10, b * x, h * y, r);
    l.addColorStop(0, "rgba(255,196,110,.5)"); l.addColorStop(0.45, "rgba(255,170,90,.18)"); l.addColorStop(1, "rgba(255,160,80,0)");
    c.fillStyle = l;
    c.fillRect(0, 0, b, h);
  }
}
function malNacht(c, b, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#1e2a55"); g.addColorStop(0.55, "#5a4a86"); g.addColorStop(0.85, "#d98a72"); g.addColorStop(1, "#f0b578");
  c.fillStyle = g;
  c.fillRect(0, 0, b, h);
  c.fillStyle = "#fff6d8";
  for (let i = 0; i < 40; i++) { c.globalAlpha = wuerfel(0.9, 0.3); c.beginPath(); c.arc(wuerfel(b), wuerfel(h * 0.6), wuerfel(2.6, 1), 0, 7);
    c.fill(); }
  c.globalAlpha = 1;
  c.beginPath(); c.arc(b * 0.66, h * 0.32, b * 0.11, 0, 7); c.fill();
  c.fillStyle = "#e8dcae";
  for (const [x, y, r] of [[0.63, 0.3, 0.02], [0.69, 0.35, 0.028], [0.66, 0.26, 0.015]]) { c.beginPath(); c.arc(b * x, h * y, b * r, 0, 7); c.fill();
    }
  c.fillStyle = "#2c2f55";
  for (let i = 0; i < 9; i++) {
    const x = (i / 8) * b, q = h * wuerfel(0.34, 0.16);
    c.beginPath(); c.moveTo(x, h - q); c.lineTo(x + q * 0.34, h); c.lineTo(x - q * 0.34, h); c.fill();
  }
}
const schein = () => leinwand(128, 128, (c) => {
  const r = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, "#ffdf9ccc"); r.addColorStop(0.4, "#ffc36a44"); r.addColorStop(1, "#ffc36a00");
  c.fillStyle = r; c.fillRect(0, 0, 128, 128);
});
/** Feuerloch: dunkler Schacht, Flammen, Glut und zwei Scheite */
function malGlut(c, b, h) {
  c.fillStyle = "#2c0f0b";
  c.fillRect(0, 0, b, h);
  const g = c.createRadialGradient(b / 2, h * 0.98, 8, b / 2, h * 0.86, h * 0.8);
  g.addColorStop(0, "#ffc65a"); g.addColorStop(0.35, "#f07a28"); g.addColorStop(0.7, "#8c2c14"); g.addColorStop(1, "#8c2c1400");
  c.fillStyle = g;
  c.fillRect(0, 0, b, h);
  const flamme = (x, y, br, ho, farbe) => {
    c.fillStyle = farbe;
    c.beginPath();
    c.moveTo(x, y - ho);
    c.bezierCurveTo(x + br * 0.25, y - ho * 0.6, x + br, y - ho * 0.45, x + br * 0.8, y);
    c.lineTo(x - br * 0.8, y);
    c.bezierCurveTo(x - br, y - ho * 0.4, x - br * 0.1, y - ho * 0.55, x, y - ho);
    c.fill();
  };
  for (const [x, k] of [[0.24, 0.62], [0.5, 1], [0.76, 0.72]]) {
    flamme(b * x, h * 0.86, b * 0.17, h * 0.62 * k, "#f7892b");
    flamme(b * x, h * 0.86, b * 0.1, h * 0.4 * k, "#ffc94f");
    flamme(b * x, h * 0.86, b * 0.05, h * 0.2 * k, "#fff0b0");
  }
  c.lineCap = "round";
  for (const [x1, y1, x2, y2] of [[0.14, 0.93, 0.7, 0.84], [0.86, 0.94, 0.3, 0.86]]) {
    c.lineWidth = h * 0.085; c.strokeStyle = "#3d1a12";
    c.beginPath(); c.moveTo(b * x1, h * y1); c.lineTo(b * x2, h * y2); c.stroke();
    c.lineWidth = h * 0.016; c.strokeStyle = "#ff8a35";
    c.beginPath(); c.moveTo(b * x1, h * (y1 - 0.03)); c.lineTo(b * x2, h * (y2 - 0.03)); c.stroke();
  }
}
/** Bretter nebeneinander in x-Richtung */
function bretter(b, breit, y, z, dick, tief, farbe) {
  for (let x = -breit / 2; x < breit / 2;) {
    const l = wuerfel(4.4, 2.8);
    b.kasten(l - 0.03, dick, tief, new THREE.Color(farbe).multiplyScalar(wuerfel(1.08, 0.9)).getHex(), { p: [x + l / 2, y, z] });
    x += l;
  }
}

export function baueKulisse(w) {
  const wand = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), new THREE.MeshStandardMaterial({ map: leinwand(2048, 1210, malWand), roughness: 1 }));
  wand.position.set(0, 6, -7);
  wand.receiveShadow = true;
  w.szene.add(wand);

  // ---------- Theke und Herd ----------
  const t = new Bau();
  for (let i = 0; i < 3; i++) bretter(t, 40, 0.4, 0.56 - i * 0.6, 0.2, 0.58, 0xb87545);
  t.kasten(40, 0.12, 0.1, 0x7d4a2b, { p: [0, 0.26, 0.84] });
  for (let x = -20; x < 20; x += 0.86) t.kasten(0.83, 2.4, 0.14, new THREE.Color(0x7d4a2e).multiplyScalar(wuerfel(1.1, 0.86)).getHex(),
    { p: [x, -1, 0.72] });
  // Herdplatte und Ziegel davor
  t.kasten(40, 0.16, 2.5, 0x3a3535, { p: [0, -0.08, 2.72] });
  t.kasten(40, 0.05, 0.08, 0x6a5f58, { p: [0, -0.01, 3.95] });
  for (let r = 0; r < 6; r++) for (let x = -20 + (r % 2) * 0.45; x < 20; x += 0.9)
    t.kasten(0.86, 0.34, 0.3, new THREE.Color([0xa9583f, 0x98503b, 0xb5684a][(r * 5 + Math.round(x * 3) + 90) % 3]).multiplyScalar(wuerfel(1.08,
      0.88)).getHex(), { p: [x, -0.36 - r * 0.37, 3.74] });
  t.kasten(40, 2.4, 0.2, 0xcab49a, { p: [0, -1.35, 3.72] });
  w.szene.add(t.netz());

  // ---------- Rundfenster und Regal (Gruppen, damit hochkant anders gehängt werden kann) ----------
  const fenster = new THREE.Group(), f = new Bau();
  const glas = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48),
    new THREE.MeshBasicMaterial({ map: leinwand(512, 512, malNacht), toneMapped: false }));
  f.ring(1.52, 0.17, HOLZ, { m: 12, n: 48 });
  f.kasten(3, 0.1, 0.1, HOLZ, { p: [0, 0, 0.03] });
  f.kasten(0.1, 3, 0.1, HOLZ, { p: [0, 0, 0.03] });
  f.kasten(2.7, 0.16, 0.6, 0xb87545, { p: [0, -1.62, 0.25] });
  for (const [x, farbe] of [[-0.75, 0x4f8a4a], [0.7, 0x67a04f]]) {
    f.rolle(0.24, 0.18, 0.34, 0xc4694a, { p: [x, -1.36, 0.3], n: 18 });
    for (let i = 0; i < 9; i++) f.kugel(0.13, farbe,
      { p: [x + Math.cos(i * 0.7) * 0.2, -1.08 + (i % 3) * 0.12, 0.3 + Math.sin(i * 0.7) * 0.16], s: [1, 0.7, 1] });
  }
  fenster.add(glas, f.netz());
  w.szene.add(fenster);

  const regal = new THREE.Group(), q = new Bau();
  for (const y of [0, 1.25]) {
    q.kasten(4.2, 0.13, 0.7, 0xa9683e, { p: [0, y, 0] });
    for (const x of [-1.7, 1.7]) q.kasten(0.1, 0.36, 0.5, DUNKEL, { p: [x, y - 0.22, -0.06] });
  }
  const G = [0x3f7f86, 0xe0a13e, 0xb8463c, 0x7d9a4e, 0xe7d3ac, 0x7a4f7f];
  for (let i = 0; i < 6; i++) { // Gläser mit Deckel
    const x = -1.65 + i * 0.66, r = [0.21, 0.26, 0.19, 0.24, 0.2, 0.25][i], h = [0.62, 0.5, 0.74, 0.56, 0.7, 0.48][i];
    q.rolle(r, r * 0.92, h, G[i], { p: [x, 0.07 + h / 2, 0], n: 22 });
    q.rolle(r * 0.78, r * 0.86, 0.1, 0x8a5230, { p: [x, 0.12 + h, 0], n: 18 });
    if (i % 2) q.rolle(r * 1.02, r * 0.98, h * 0.4, 0xf3e6c8, { p: [x, 0.07 + h * 0.46, 0], n: 22 });
  }
  for (let i = 0; i < 4; i++) q.dazu(new THREE.CylinderGeometry(0.42, 0.3, 0.05, 32), [0xf1e4cb, 0x86b0ae, 0xf1e4cb, 0xd98a5f][i],
    { p: [-1.4 + i * 0.86, 1.74, -0.1], r: [1.36, 0, 0] });
  regal.add(q.netz());
  w.szene.add(regal);

  // ---------- Decke: Balken, Zöpfe aus Chili und Knoblauch, Laternen ----------
  const decke = new THREE.Group(), d = new Bau();
  d.kasten(44, 0.62, 0.7, 0x6d4530, { p: [0, 0.3, 0] });
  d.kasten(44, 0.06, 0.74, 0x4c2f22, { p: [0, -0.02, 0] });
  const zopf = (x, art) => {
    d.stange([x, 0, 0.1], [x, -1.7, 0.1], 0.025, 0xc9a870);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, y = -0.35 - i * 0.105;
      if (art) d.dazu(new THREE.ConeGeometry(0.075, 0.42, 9), i % 4 ? 0xcf3526 : 0xe6622c,
        { p: [x + Math.cos(a) * 0.15, y - 0.12, 0.12 + Math.sin(a) * 0.13], r: [Math.PI - Math.sin(a) * 0.5, 0, Math.cos(a) * 0.55] });
      else if (i % 2) d.kugel(0.15, i % 4 === 1 ? 0xf3e7d6 : 0xe4cfc8, { p: [x + Math.cos(a) * 0.13, y, 0.12 + Math.sin(a) * 0.1], s: [1, 0.92, 1] });
    }
  };
  zopf(-2.3, 1);
  zopf(2.5, 0);
  zopf(-7.4, 0);
  zopf(7.4, 1);
  for (const [x, r] of [[-6.2, 0.44], [6.2, 0.5]]) { // Pfannen
    d.stange([x, 0, 0.1], [x, -0.95, 0.1], 0.045, 0x3a3030);
    d.rolle(r, r * 0.9, 0.1, 0xb96a45, { p: [x, -0.95 - r, 0.1], r: [Math.PI / 2, 0, 0], n: 30 });
    d.rolle(r * 0.8, r * 0.8, 0.02, 0x8d4a30, { p: [x, -0.95 - r, 0.16], r: [Math.PI / 2, 0, 0], n: 30 });
  }
  decke.add(d.netz({ schatten: false }));
  const S = schein(), laternen = [-1, 1].map(() => {
    const g = new THREE.Group(), b = new Bau();
    b.stange([0, 0, 0], [0, -0.75, 0], 0.028, 0x33272a);
    b.rolle(0.08, 0.42, 0.3, 0xb96a45, { p: [0, -0.86, 0], n: 28 });
    const birne = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe3a0 })),
      hof = new THREE.Sprite(new THREE.SpriteMaterial({ map: S, transparent: true, depthWrite: false })),
      licht = new THREE.PointLight(0xffb35c, 13, 12, 1.7);
    birne.position.y = -1.04;
    hof.position.set(0, -1.05, 0.3);
    hof.scale.setScalar(3.1);
    licht.position.set(0, -1.25, 0.9);
    g.add(b.netz({ schatten: false }), birne, hof, licht);
    decke.add(g);
    return g;
  });
  w.szene.add(decke);

  // ---------- Glut unter der Herdplatte ----------
  const glut = [];
  const gl = new THREE.MeshBasicMaterial({ map: leinwand(256, 294, malGlut), toneMapped: false }), bogen = new THREE.Shape();
  bogen.moveTo(-0.62, -1.2); bogen.lineTo(-0.62, -0.4); bogen.absarc(0, -0.4, 0.62, Math.PI, 0, true); bogen.lineTo(0.62, -1.2);
  const loch = new THREE.ShapeGeometry(bogen, 20), rand = new THREE.TorusGeometry(0.66, 0.09, 8, 24, Math.PI),
    ort = loch.attributes.position, uv = loch.attributes.uv,
    randStoff = new THREE.MeshStandardMaterial({ color: 0xd8c2a4, roughness: 0.9 });
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (ort.getX(i) + 0.62) / 1.24, (ort.getY(i) + 1.2) / 1.42);
  const herd = new THREE.Group();
  w.szene.add(herd);
  function feuerloecher(xs) {
    for (const x of herd.children.slice()) x.removeFromParent();
    glut.length = 0;
    for (const x of xs) {
      const a = new THREE.Mesh(loch, gl), b = new THREE.Mesh(rand, randStoff);
      a.position.set(x, -0.35, 3.9);
      b.position.set(x, -0.75, 3.92);
      herd.add(a, b);
      glut.push(a);
    }
  }
  const herdlicht = new THREE.PointLight(0xff7a2e, 18, 9, 1.6);
  herdlicht.position.set(0, 0.6, 4.6);
  w.szene.add(herdlicht);

  // ---------- Empore: hochkant warten die nächsten Gäste oben ----------
  const empore = new THREE.Group(), e = new Bau();
  for (let i = 0; i < 3; i++) bretter(e, 30, -0.1, -0.1 - i * 0.6, 0.2, 0.58, 0xa9683e);
  e.kasten(30, 0.36, 0.16, 0x7d4a2e, { p: [0, -0.16, 0.24] });
  e.kasten(30, 0.13, 0.16, 0xb87545, { p: [0, 0.96, 0.16] });
  for (let x = -14; x < 14; x += 0.46) e.rolle(0.055, 0.055, 0.96, 0x8d5636, { p: [x, 0.46, 0.16], n: 10 });
  empore.add(e.netz());
  w.szene.add(empore);

  w.jeBild((dt, z) => {
    const k = 0.86 + Math.sin(z * 7) * 0.07 + Math.sin(z * 11.3) * 0.05;
    gl.color.setRGB(k + 0.06, k, k * 0.95);
    herdlicht.intensity = 18 * k;
  });
  return {
    /** decke, fenster, regal: Orte. empore: Höhe oder null */
    stelle(o) {
      decke.position.set(0, o.decke[0], o.decke[1]);
      laternen.forEach((l, i) => l.position.set((i * 2 - 1) * o.laterne, 0, 0.3));
      fenster.position.set(...o.fenster);
      regal.position.set(...o.regal);
      empore.visible = o.empore !== null;
      if (o.empore !== null) empore.position.set(...o.empore);
      feuerloecher(o.glut);
    },
  };
}
