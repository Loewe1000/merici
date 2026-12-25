// Waldrand am Abend: gemalter Hintergrund, Theke, Schiene mit Vordach, Laternen, Glühwürmchen.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

function tanne(c, x, y, h, farbe) {
  c.fillStyle = farbe;
  c.fillRect(x - h * 0.018, y - h * 0.12, h * 0.036, h * 0.14);
  c.beginPath();
  c.moveTo(x, y - h);
  const n = 7, rand = [];
  for (let i = 1; i <= n; i++) {
    const yy = y - h + (h * 0.93 * i) / n, b = h * 0.2 * (i / n) ** 0.85;
    rand.push([b, yy], [b * 0.62, yy - h * 0.012]); // Zweigspitze, dann wieder herein
  }
  for (const [b, yy] of rand) c.lineTo(x + b, yy);
  for (const [b, yy] of rand.reverse()) c.lineTo(x - b, yy);
  c.fill();
}
/** Boden bei 0.62 der Höhe, die Mitte bleibt hell und ruhig */
function malWald(c, b, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [o, f] of [[0, "#46527a"], [0.22, "#756b90"], [0.4, "#c08c8f"], [0.52, "#eab98d"], [0.62, "#f3d2a0"], [0.7, "#b9a886"],
    [1, "#5e7463"]]) g.addColorStop(o, f);
  c.fillStyle = g;
  c.fillRect(0, 0, b, h);
  c.fillStyle = "#fff4d9";
  for (let i = 0; i < 70; i++) {
    c.globalAlpha = wuerfel(0.7, 0.2);
    c.beginPath(); c.arc(wuerfel(b), wuerfel(h * 0.26), wuerfel(2, 0.8), 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const [n, fuss, hoch, farbe, dunst] of [[50, 0.62, 0.12, "#cfaa9c", 0.55], [30, 0.63, 0.19, "#ad9f95", 0.5],
    [15, 0.645, 0.33, "#86958c", 0.45]]) {
    for (let i = 0; i < n; i++) {
      const x = ((i + wuerfel(0.85, 0.15)) / n) * b, rand = Math.min(1, Math.abs(x / b - 0.5) * 3.4);
      tanne(c, x, h * (fuss + 0.012), h * hoch * wuerfel(1.12, 0.78) * (0.42 + rand * 0.66), farbe);
    }
    const d = c.createLinearGradient(0, h * (fuss - 0.13), 0, h * (fuss + 0.005));
    d.addColorStop(0, "rgba(243,210,160,0)"); d.addColorStop(1, `rgba(243,210,160,${dunst})`);
    c.fillStyle = d;
    c.fillRect(0, h * (fuss - 0.13), b, h * 0.135);
    const w = c.createLinearGradient(0, h * fuss, 0, h);
    w.addColorStop(0, "#d9c394"); w.addColorStop(0.18, "#a9ab80"); w.addColorStop(1, "#5e7463");
    c.fillStyle = w;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= b; x += 16) c.lineTo(x, h * (fuss + Math.sin(x * 0.006 + n) * 0.004));
    c.lineTo(b, h);
    c.fill();
  }
}

export function baueKulisse(w) {
  const wald = new THREE.Mesh(new THREE.PlaneGeometry(46, 31.4),
    new THREE.MeshBasicMaterial({ map: leinwand(2048, 1400, malWald), toneMapped: false, fog: false }));
  wald.position.set(0, 5.4, -14);
  w.szene.add(wald);

  // ---------- Theke ----------
  const HOLZ = 0xa8693c, brett = (b, breit, y, z, tief, hell = 1) => {
    let x = -breit / 2;
    while (x < breit / 2) {
      const l = wuerfel(3.6, 2.4), f = new THREE.Color(HOLZ).multiplyScalar(hell * wuerfel(1.08, 0.9));
      b.kasten(l - 0.03, 0.26, tief, f.getHex(), { p: [x + l / 2, y, z] });
      x += l;
    }
  };
  const theke = new Bau();
  for (let i = 0; i < 5; i++) brett(theke, 46, -0.13, 1.55 - i * 0.78, 0.76, 1.08 - i * 0.03);
  for (let x = -23; x < 23; x += 0.82) theke.kasten(0.79, 11, 0.16, new THREE.Color(0x7d4a2b).multiplyScalar(wuerfel(1.1, 0.88)).getHex(),
    { p: [x, -5.78, 1.7] });
  w.szene.add(theke.netz());
  /** zweites Brett, nur wenn die Krüge in zwei Reihen stehen */
  const regal = new Bau();
  for (let i = 0; i < 2; i++) brett(regal, 46, -0.13, -i * 0.74, 0.72, 1);
  for (let x = -23; x < 23; x += 0.93) regal.kasten(0.9, 3, 0.14, new THREE.Color(0x8d5a37).multiplyScalar(wuerfel(1.08, 0.9)).getHex(),
    { p: [x, -1.75, 0.18] });
  const bord = regal.netz();
  w.szene.add(bord);

  // ---------- Schiene und Vordach ----------
  const oben = new THREE.Group(), s = new Bau();
  s.stange([-24, 0.05, 0], [24, 0.05, 0], 0.085, 0x5b3a26, { n: 10 });
  s.kasten(48, 0.34, 0.5, 0x8a5533, { p: [0, 0.42, -0.1] });
  oben.add(s.netz());
  const dach = new Bau(), BR = 1.15;
  for (let i = -20; i < 20; i++) {
    const f = i % 2 ? 0xf6e8cd : 0xa83252, x = (i + 0.5) * BR;
    dach.kasten(BR, 0.08, 1.8, f, { p: [x, 0.95, 0.35], r: [0.42, 0, 0] });
    dach.dazu(new THREE.CylinderGeometry(BR / 2, BR / 2, 0.07, 20, 1, false, -Math.PI / 2, Math.PI), f,
      { p: [x, 0.62, 1.18], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.72] });
  }
  oben.add(dach.netz({ empfang: false }));
  w.szene.add(oben);

  // ---------- Laternen ----------
  const laternen = [-1, 1].map(() => {
    const g = new THREE.Group(), b = new Bau();
    b.stange([0, 0, 0], [0, -0.5, 0], 0.025, 0x3a2a20);
    b.rolle(0.1, 0.3, 0.2, 0x3a2a20, { p: [0, -0.6, 0], n: 8 });
    b.rolle(0.3, 0.26, 0.09, 0x3a2a20, { p: [0, -1.36, 0], n: 8 });
    for (let i = 0; i < 4; i++) b.stange([Math.cos(i * 1.571 + 0.785) * 0.27, -0.7, Math.sin(i * 1.571 + 0.785) * 0.27],
      [Math.cos(i * 1.571 + 0.785) * 0.24, -1.34, Math.sin(i * 1.571 + 0.785) * 0.24], 0.022, 0x3a2a20);
    g.add(b.netz());
    const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.62, 16),
      new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.92 }));
    glas.position.y = -1.02;
    const schein = new THREE.Sprite(new THREE.SpriteMaterial({
      map: leinwand(128, 128, (c) => {
        const r = c.createRadialGradient(64, 64, 4, 64, 64, 64);
        r.addColorStop(0, "#ffdf9ccc"); r.addColorStop(0.4, "#ffcf7a44"); r.addColorStop(1, "#ffcf7a00");
        c.fillStyle = r; c.fillRect(0, 0, 128, 128);
      }), depthWrite: false, transparent: true,
    }));
    schein.scale.setScalar(3.4);
    schein.position.set(0, -1.02, -0.4);
    const licht = new THREE.PointLight(0xffb45e, 14, 11, 1.8);
    licht.position.set(0, -1.05, 0.9);
    g.add(glas, schein, licht);
    oben.add(g);
    return { g, licht, schein };
  });

  // ---------- Glühwürmchen ----------
  const n = w.ruhig ? 0 : 22, funkel = [];
  const fm = new THREE.SpriteMaterial({ map: laternen[0].schein.material.map, color: 0xf6ff9a, transparent: true, depthWrite: false });
  for (let i = 0; i < n; i++) {
    const p = new THREE.Sprite(fm.clone());
    p.userData = { x: wuerfel(13, -13), y: wuerfel(8, 0.5), z: wuerfel(-5, -11), t: wuerfel(20) };
    w.szene.add(p);
    funkel.push(p);
  }
  // Nebelschwaden für den Abend mit wenig Sicht
  const nebel = new THREE.Group(), nt = leinwand(256, 128, (c) => {
    for (const [x, y, r] of [[80, 74, 54], [128, 60, 58], [180, 74, 50]]) {
      const g = c.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, "#f5e9dcd9"); g.addColorStop(1, "#f5e9dc00");
      c.fillStyle = g; c.fillRect(0, 0, 256, 128);
    }
  });
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: nt, transparent: true, depthWrite: false, opacity: 0.95 }));
    p.scale.set(wuerfel(4.6, 3.4), wuerfel(2.3, 1.7), 1);
    p.userData = { x: (i % 5) * 0.95, y: -0.7 - Math.floor(i / 3) * 0.55, t: i };
    nebel.add(p);
  }
  nebel.visible = false;
  oben.add(nebel);

  w.jeBild((dt, t) => {
    for (const p of funkel) {
      const u = p.userData;
      p.position.set(u.x + Math.sin(t * 0.3 + u.t) * 0.8, u.y + Math.sin(t * 0.43 + u.t * 2) * 0.5, u.z);
      const k = Math.max(0, Math.sin(t * 1.1 + u.t * 3));
      p.scale.setScalar(0.18 + k * 0.22);
      p.material.opacity = k;
    }
    laternen.forEach((l, i) => {
      l.licht.intensity = 14 + Math.sin(t * 5 + i * 2) * 0.6 + Math.sin(t * 8.3 + i) * 0.4;
      l.g.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.025;
    });
    if (nebel.visible) for (const p of nebel.children) p.position.set(p.userData.x + Math.sin(t * 0.35 + p.userData.t) * 0.3, p.userData.y
      + Math.sin(t * 0.5 + p.userData.t * 2) * 0.12, 1);
  });

  return {
    oben,
    /** Schiene in Höhe y, Laternen bei ±x, zweites Brett in Höhe b (oder null), Nebel ab x (oder null) */
    stelle({ y, laterne, bord: b, nebel: nx, tief = -1.75 }) {
      oben.position.set(0, y, 0);
      laternen.forEach((l, i) => l.g.position.set(i ? laterne : -laterne, 0.2, -0.6));
      bord.visible = b !== null;
      if (b !== null) bord.position.set(0, b, tief);
      nebel.visible = nx !== null;
      if (nx !== null) nebel.position.x = nx;
    },
  };
}
