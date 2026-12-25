// Kulisse der Monsterküche: Wand, Regal, Herd, Backofen, Pfannen, Tisch. Alles selbst gebaut, steht still bis auf Dampf und Pfannen.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand, matt } from "../../spielwerk/welt.js";

export const WAND = -4.6;
const KUPFER = 0xc9713a,
  HOLZ = 0x9a6238,
  EISEN = 0x3a3d45,
  CREME = 0xeee0c4;

export function baueKueche(w) {
  const g = new THREE.Group();
  w.szene.add(g);

  // Wand: oben Putz, unten Fliesen, ruhig hinter den Monstern
  const putz = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), matt(0x3f6a6b, 0.95));
  putz.position.set(0, 12, WAND);
  putz.receiveShadow = true;
  const fliesen = leinwand(256, 256, (c) => {
    c.fillStyle = "#4f7d7d";
    c.fillRect(0, 0, 256, 256);
    for (const [x, y, f] of [[0, 0, "#416f70"], [128, 0, "#447374"], [-64, 128, "#467576"], [64, 128, "#3f6c6e"], [192, 128, "#437172"]]) {
      c.fillStyle = f;
      c.beginPath();
      c.roundRect(x + 4, y + 4, 120, 120, 10);
      c.fill();
    }
  });
  fliesen.wrapS = fliesen.wrapT = THREE.RepeatWrapping;
  fliesen.repeat.set(34, 3);
  const spiegel = new THREE.Mesh(new THREE.PlaneGeometry(68, 6), new THREE.MeshStandardMaterial({ map: fliesen, roughness: 0.45 }));
  spiegel.position.set(0, 0.2, WAND + 0.02);
  spiegel.receiveShadow = true;
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(70, 24), matt(0x6b4a35, 0.95));
  boden.rotation.x = -Math.PI / 2;
  boden.position.set(0, -2.8, 4);
  g.add(putz, spiegel, boden);

  const x = new Bau();
  x.kasten(68, 0.16, 0.12, CREME, { p: [0, 3.24, WAND + 0.06] });
  // Regal mit Gläsern über der Wand
  const regal = (mx, y, b) => {
    x.kasten(b, 0.14, 0.7, HOLZ, { p: [mx, y, WAND + 0.36], oben: 0xb77b4b });
    for (const s of [-1, 1]) x.kasten(0.1, 0.45, 0.4, HOLZ, { p: [mx + s * (b / 2 - 0.4), y - 0.28, WAND + 0.22] });
  };
  const glas = (mx, y, farbe, h = 0.6, r = 0.25) =>
    x.rolle(r, r, h, farbe, { p: [mx, y + h / 2 + 0.07, WAND + 0.38], n: 18 }).rolle(r * 0.85, r * 0.85, 0.12, HOLZ,
      { p: [mx, y + h + 0.13, WAND + 0.38], n: 18 });
  const bunt = [0xb86a4c, 0xd2a24c, 0x7f9a5a, 0x9d6b84, 0xcfae84, 0x6c8f9c];
  for (const [mx, y, b, n] of [[-9.2, 5.6, 4.4, 5], [9.2, 5.6, 4.4, 5], [0, 7.3, 6.4, 7]]) {
    regal(mx, y, b);
    for (let i = 0; i < n; i++) glas(mx - b / 2 + 0.6 + i * ((b - 1.2) / (n - 1)), y, bunt[(i * 5 + n) % 6], 0.5 + ((i * 7) % 4) * 0.11,
      0.22 + ((i * 3) % 3) * 0.035);
  }
  // Pfannenstange
  x.stange([-13, 5.1, WAND + 0.55], [13, 5.1, WAND + 0.55], 0.05, EISEN, { n: 8 });
  // Herd links mit Töpfen
  const hx = -9.3;
  x.kasten(4.6, 3.6, 2, 0x8d4a3c, { p: [hx, -0.9, WAND + 1.05], oben: 0xa9594a }).kasten(4.8, 0.16, 2.2, EISEN, { p: [hx, 0.98, WAND + 1.1] });
  for (const i of [-1, 0, 1]) x.kugel(0.13, CREME, { p: [hx + i * 0.9, 0.5, WAND + 2.1] });
  const topf = (mx, r, h, farbe) => {
    x.rolle(r, r * 0.92, h, farbe, { p: [mx, 1.06 + h / 2, WAND + 1.2], n: 26 }).ring(r, 0.05, farbe,
      { p: [mx, 1.06 + h, WAND + 1.2], r: [Math.PI / 2, 0, 0], n: 26 });
    for (const s of [-1, 1]) x.ring(0.15, 0.045, farbe, { p: [mx + s * (r + 0.08), 1.06 + h * 0.72, WAND + 1.2], n: 12 });
  };
  topf(hx - 1.05, 0.75, 1.15, KUPFER);
  topf(hx + 1.1, 0.62, 0.8, 0x4d6f8f);
  // Backofen rechts
  const ox = 9.3;
  x.kasten(4.6, 5, 1.8, 0x8d4a3c, { p: [ox, -0.2, WAND + 0.95], oben: 0xb0604e }).kasten(4.9, 0.3, 2.1, CREME, { p: [ox, 2.4, WAND + 1] });
  x.kasten(3.3, 2.1, 0.16, EISEN, { p: [ox, 0.75, WAND + 1.88] }).stange([ox - 1.3, 2.0, WAND + 2.1], [ox + 1.3, 2.0, WAND + 2.1], 0.07, CREME);
  // Hocker und Küchenschrank unten, damit die Wand nicht ins Leere läuft
  x.kasten(13.6, 2.6, 1.3, 0xa56b42, { p: [0, -1.75, WAND + 0.7], oben: 0xb27a4e }).kasten(13.8, 0.14, 1.5, CREME, { p: [0, -0.4, WAND + 0.75] });
  g.add(x.netz());

  // Glut im Ofen
  const glut = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 1.5),
    new THREE.MeshBasicMaterial({
      map: leinwand(128, 72, (c, b, h) => {
        const v = c.createRadialGradient(b / 2, h, 4, b / 2, h * 0.9, b * 0.6);
        v.addColorStop(0, "#ffe08a");
        v.addColorStop(0.4, "#f58a34");
        v.addColorStop(1, "#7a2418");
        c.fillStyle = v;
        c.fillRect(0, 0, b, h);
        c.strokeStyle = "#5a1c14";
        c.lineWidth = 3;
        for (let i = 1; i < 6; i++) c.beginPath(), c.moveTo(0, i * 12), c.lineTo(b, i * 12), c.stroke();
      }),
    }),
  );
  glut.position.set(ox, 0.75, WAND + 1.97);
  g.add(glut);
  const ofenlicht = new THREE.PointLight(0xff8a3c, 34, 16, 1.8);
  ofenlicht.position.set(6.6, 1.6, 0.6);
  g.add(ofenlicht);

  // Pfannen an Haken: dagegen fliegt, was nicht schmeckt
  const pfannen = [-5.9, -1.95, 1.95, 5.9].map((px, i) => {
    const h = new THREE.Group(),
      r = i % 3 ? 0.62 : 0.52,
      p = new Bau();
    p.ring(0.11, 0.03, EISEN, { p: [0, -0.1, 0], n: 14 }).stange([0, -0.18, 0], [0, -1.0, 0], 0.065, EISEN);
    p.dazu(new THREE.CylinderGeometry(r, r * 0.86, 0.2, 36), 0x9c4a22, { p: [0, -1.0 - r, 0], r: [Math.PI / 2, 0, 0] });
    p.dazu(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.02, 36), 0x4c2a20, { p: [0, -1.0 - r, 0.1], r: [Math.PI / 2, 0, 0] });
    p.dazu(new THREE.RingGeometry(r * 0.62, r * 0.7, 24, 1, 1.9, 1.1), 0x8a5a48, { p: [0, -1.0 - r, 0.115] });
    p.ring(r, 0.055, 0xd07a40, { p: [0, -1.0 - r, 0.1], n: 36 });
    h.add(p.netz());
    h.position.set(px, 5.1, WAND + 0.62);
    g.add(h);
    return { h, ort: new THREE.Vector3(px, 4.1 - r, WAND + 0.75), schwung: 0, t: 9 };
  });

  // Dampf über den Töpfen
  const weich = leinwand(64, 64, (c) => {
      const v = c.createRadialGradient(32, 32, 2, 32, 32, 30);
      v.addColorStop(0, "#ffffff66");
      v.addColorStop(1, "#ffffff00");
      c.fillStyle = v;
      c.fillRect(0, 0, 64, 64);
    }),
    dampf = w.ruhig
      ? []
      : Array.from({ length: 10 }, (_, i) => {
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: weich, transparent: true, depthWrite: false }));
          g.add(s);
          return { s, x: hx + (i % 2 ? -1.05 : 1.1), t: i / 10 };
        });
  w.jeBild((dt, zeit) => {
    for (const d of dampf) {
      const k = (zeit * 0.16 + d.t) % 1;
      d.s.position.set(d.x + Math.sin(k * 7 + d.t * 20) * 0.22, 2.1 + k * 2.6, WAND + 1.3);
      d.s.scale.setScalar(0.7 + k * 1.5);
      d.s.material.opacity = Math.sin(k * Math.PI) * 0.75;
    }
    if (!w.ruhig) ofenlicht.intensity = 34 + Math.sin(zeit * 7) * 3 + Math.sin(zeit * 11.3) * 2;
    for (const p of pfannen) {
      p.t += dt;
      p.h.rotation.z = p.schwung * Math.exp(-p.t * 1.6) * Math.sin(p.t * 9);
    }
  });

  // Tisch und Theke
  const holz = leinwand(1024, 256, (c) => {
    const t = ["#b9824f", "#b27a48", "#bd8855", "#ae7644"];
    for (let i = 0; i < 4; i++) {
      c.fillStyle = t[i];
      c.fillRect(0, i * 64, 1024, 64);
      c.strokeStyle = "#8f5f3666";
      c.lineWidth = 1.5;
      for (let j = 1; j < 5; j++) {
        c.beginPath();
        c.moveTo(0, i * 64 + j * 12);
        c.bezierCurveTo(300, i * 64 + j * 12 + ((i * 7 + j * 5) % 9) - 4, 700, i * 64 + j * 12 - ((i * 5 + j * 3) % 9) + 4, 1024, i * 64 + j * 12);
        c.stroke();
      }
      c.fillStyle = "#7c5230";
      c.fillRect(0, i * 64, 1024, 2.5);
    }
  });
  const platte = new THREE.Mesh(new THREE.BoxGeometry(1, 0.24, 3),
    [matt(0x9a6338), matt(0x9a6338), new THREE.MeshStandardMaterial({ map: holz, roughness: 0.7 }), matt(0x7a4b2a), matt(0xa56c3f), matt(0x7a4b2a)]);
  platte.position.set(0, -0.12, 2.5);
  const schuerze = new THREE.Mesh(new THREE.BoxGeometry(1, 0.62, 0.14), matt(0x8b5730));
  schuerze.position.set(0, -0.54, 3.78);
  const theke = new THREE.Group(),
    tb = new Bau();
  tb.kasten(4.1, 0.2, 1.3, 0xb27a48, { p: [0, 1.9, -0.95], oben: 0xc08a56 }).kasten(3.8, 4.6, 0.9, 0x93603a, { p: [0, -0.5, -1.05], oben: 0x9f6a42 });
  theke.add(tb.netz());
  for (const m of [platte, schuerze]) m.castShadow = m.receiveShadow = true;
  g.add(platte, schuerze, theke);

  // Stapel Teller: je Portion einer
  const teller = Array.from({ length: 14 }, (_, i) => {
    const p = new Bau();
    p.dazu(new THREE.CylinderGeometry(0.46, 0.28, 0.075, 30), i % 2 ? 0xf4ead6 : 0xe9d9bd, { p: [0, 0.04, 0] }).ring(0.45, 0.022, 0x4f7f8c,
      { p: [0, 0.075, 0], r: [Math.PI / 2, 0, 0], n: 30 });
    const m = p.netz();
    m.position.y = i * 0.082;
    m.rotation.y = i;
    return m;
  });
  const stapel = new THREE.Group();
  stapel.add(...teller);
  g.add(stapel);

  return {
    pfannen,
    stosse(p, kraft = 0.4) {
      p.schwung = kraft;
      p.t = 0;
    },
    tisch(breite, mitTheke) {
      platte.scale.x = breite;
      holz.repeat.x = breite / 12;
      schuerze.scale.x = breite - 0.4;
      theke.visible = mitTheke;
    },
    stapelOrt: (p) => stapel.position.set(...p),
    portionen: (n) => teller.forEach((t, i) => (t.visible = i < n)),
  };
}
