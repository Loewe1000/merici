// Kulisse: Marmorboden, Beete für die Fliesen, Teppich, Rückwand mit Fenstern, Mondlicht und Diebesgut.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand, matt } from "../../spielwerk/welt.js";

const marmor = () =>
  leinwand(512, 512, (g, b) => {
    const q = b / 2;
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const hell = (x + y) % 2;
      g.fillStyle = hell ? "#383a6e" : "#2f3160";
      g.fillRect(x * q, y * q, q, q);
      g.save();
      g.beginPath();
      g.rect(x * q, y * q, q, q);
      g.clip();
      g.strokeStyle = hell ? "#474a83" : "#3b3e72";
      for (let i = 0; i < 5; i++) {
        g.lineWidth = 1 + (i % 3);
        g.globalAlpha = 0.45;
        g.beginPath();
        const a = x * q + ((i * 83 + y * 40) % q);
        g.moveTo(a, y * q);
        g.bezierCurveTo(a + 60, y * q + 70, a - 50, y * q + 150, a + 40 - i * 12, y * q + q);
        g.stroke();
      }
      g.restore();
    }
    g.strokeStyle = "#23254c";
    g.lineWidth = 4;
    for (const p of [0, q, b]) {
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, b);
      g.moveTo(0, p);
      g.lineTo(b, p);
      g.stroke();
    }
  });
/** Lichtfleck eines Bogenfensters auf dem Boden */
const mondfleck = () =>
  leinwand(256, 512, (g, b, h) => {
    g.filter = "blur(7px)";
    g.fillStyle = "#c3d3ff";
    g.beginPath();
    g.moveTo(30, h - 30);
    g.lineTo(30, 150);
    g.arc(b / 2, 150, b / 2 - 30, Math.PI, 0);
    g.lineTo(b - 30, h - 30);
    g.fill();
    g.globalCompositeOperation = "destination-out";
    g.fillRect(b / 2 - 7, 0, 14, h);
    for (const y of [150, 270, 390]) g.fillRect(0, y - 6, b, 12);
  });
const teppichBild = (b, t) =>
  leinwand(Math.round(b * 48), Math.round(t * 48), (g, W, H) => {
    g.fillStyle = "#54305f";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#8b5a96";
    g.lineWidth = 9;
    g.strokeRect(16, 16, W - 32, H - 32);
    g.strokeStyle = "#734681";
    g.lineWidth = 4;
    g.strokeRect(32, 32, W - 64, H - 64);
  });
const schattenBild = () =>
  leinwand(256, 128, (g, b, h) => {
    g.filter = "blur(6px)";
    g.fillStyle = "#15163a";
    g.fillRect(13, 11, b - 26, h - 22);
  });

export function baueSaal(w) {
  const g = new THREE.Group();
  w.szene.add(g);
  // Boden
  const bild = marmor();
  bild.wrapS = bild.wrapT = THREE.RepeatWrapping;
  bild.repeat.set(20, 20);
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: bild, roughness: 0.42, metalness: 0.05 }));
  boden.rotation.x = -Math.PI / 2;
  boden.receiveShadow = true;
  g.add(boden);
  // Mondflecken
  const mond = new THREE.MeshBasicMaterial({ map: mondfleck(), transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending,
    depthWrite: false }),
    flecken = [-1, 0, 1].map(() => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 19), mond);
      m.rotation.set(-Math.PI / 2, 0, 0.42);
      g.add(m);
      return m;
    });
  // Rückwand mit Bogenfenstern und Säulen
  const wand = new THREE.Group();
  g.add(wand);
  {
    const b = new Bau();
    b.kasten(150, 16, 1, 0x35376f, { p: [0, 8, -0.5] });
    b.kasten(150, 0.9, 0.5, 0x5b5ea3, { p: [0, 0.45, 0.2] }).kasten(150, 0.25, 0.7, 0x7376bd, { p: [0, 1, 0.25] });
    for (let i = -6; i <= 6; i++) {
      b.rolle(0.75, 0.85, 14, 0x6a6db3, { p: [i * 11 + 5.5, 7, 0.7], n: 20 }).kasten(2.3, 0.8, 1.9, 0x7d80c6, { p: [i * 11 + 5.5, 0.4, 0.7] });
      b.rolle(1.05, 0.95, 0.4, 0x7d80c6, { p: [i * 11 + 5.5, 1, 0.7], n: 20 });
    }
    wand.add(b.netz());
    const licht = new THREE.MeshBasicMaterial({ color: 0xbfd0ff }),
      form = new THREE.Shape();
    form.moveTo(-2.3, 1.7);
    form.lineTo(-2.3, 8);
    form.absarc(0, 8, 2.3, Math.PI, 0, true);
    form.lineTo(2.3, 1.7);
    const fenster = new THREE.InstancedMesh(new THREE.ShapeGeometry(form, 20), licht, 13),
      o = new THREE.Object3D(),
      k = new Bau();
    for (let i = -6; i <= 6; i++) {
      o.position.set(i * 11, 0, 0.06);
      o.updateMatrix();
      fenster.setMatrixAt(i + 6, o.matrix);
      k.kasten(0.16, 9, 0.2, 0x4a4d93, { p: [i * 11, 5.9, 0.12] });
      for (const y of [3.6, 5.8, 8]) k.kasten(4.6, 0.14, 0.2, 0x4a4d93, { p: [i * 11, y, 0.12] });
      k.kasten(5.6, 0.35, 0.8, 0x7d80c6, { p: [i * 11, 1.6, 0.3] });
    }
    wand.add(fenster, k.netz());
  }
  // Teppich
  const teppich = new THREE.Group();
  g.add(teppich);
  let teppichMass = "";
  const beete = new THREE.Group();
  g.add(beete);
  const loch = matt(0x191a3c, 0.95),
    rand = matt(0x8386cf, 0.5);
  // Laterne und Diebesgut
  const gut = new THREE.Group();
  g.add(gut);
  {
    const b = new Bau(),
      silber = 0xc3c6e6,
      tief = 0x8f93c4;
    // Kerzenleuchter
    b.rolle(0.55, 0.7, 0.2, silber, { p: [0, 0.1, 0], n: 24 }).rolle(0.1, 0.16, 2.2, silber, { p: [0, 1.2, 0], n: 14 })
      .kugel(0.24, tief, { p: [0, 1.1, 0] });
    b.ring(0.75, 0.08, silber, { p: [0, 2.35, 0], r: [0, 0, Math.PI], bogen: Math.PI, n: 24 });
    for (const x of [-0.75, 0, 0.75]) {
      b.rolle(0.22, 0.12, 0.18, tief, { p: [x, 2.42, 0], n: 16 }).rolle(0.12, 0.12, 0.75, 0xf6eee0, { p: [x, 2.85, 0], n: 14 });
      b.kugel(0.12, 0xffe2a0, { p: [x, 3.38, 0], s: [0.7, 1.6, 0.7] });
    }
    // Krone
    b.ring(0.62, 0.1, silber, { p: [2.1, 0.12, 0.9], r: [Math.PI / 2, 0, 0], n: 28 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      b.dazu(new THREE.ConeGeometry(0.2, 0.62, 10), silber,
        { p: [2.1 + Math.cos(a) * 0.62, 0.45, 0.9 + Math.sin(a) * 0.62], s: [1, 1, 0.6], r: [0, -a + Math.PI / 2, 0] });
      b.kugel(0.09, 0xa06bc4, { p: [2.1 + Math.cos(a) * 0.62, 0.82, 0.9 + Math.sin(a) * 0.62], n: 10, m: 8 });
    }
    // Vase
    const form = new THREE.LatheGeometry([[0, 0], [0.45, 0], [0.5, 0.15], [0.95, 0.9], [0.8, 1.6], [0.38, 2], [0.36, 2.3], [0.6, 2.55],
      [0.5, 2.56], [0.28, 2.3], [0.28, 1.9]].map((p) => new THREE.Vector2(...p)), 32);
    b.dazu(form, (c, x, y) => c.set(y > 0.75 && y < 1.25 ? 0xdfe2fb : 0x6d5aa8), { p: [-1.9, 0, 0.4] });
    gut.add(b.netz());
  }
  // Dunkelheit über dem Vorrat
  const nacht = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: schattenBild(), transparent: true, opacity: 0, depthWrite: false }));
  nacht.rotation.x = -Math.PI / 2;
  nacht.position.y = 0.9;
  nacht.renderOrder = 5;
  nacht.visible = false;
  g.add(nacht);

  return {
    nacht,
    stelle(p, start, { beetOrt, BREIT, TIEFE }) {
      wand.position.z = -p.t / 2 - 2.6;
      flecken.forEach((m, i) => m.position.set((i - 1) * 15 - 2, 0.02, 1.5));
      // Teppich in der Größe des größten Rechtecks
      const tb = p.rb + 1.1,
        tt = p.rt + 1.1,
        mass = tb + "/" + tt;
      if (mass !== teppichMass) {
        teppichMass = mass;
        teppich.children.slice().forEach((k) => w.entsorge(k));
        const m = new THREE.Mesh(new THREE.BoxGeometry(tb, 0.1, tt),
          [0, 1, 2, 3, 4, 5].map((i) => (i === 2 ? new THREE.MeshStandardMaterial({ map: teppichBild(tb, tt), roughness: 0.95 }) : matt(0x8b5a96))));
        m.receiveShadow = true;
        m.position.y = 0.05;
        const b = new Bau();
        for (const s of [-1, 1]) for (let i = 0; i < tt / 0.36; i++) b.kasten(0.42, 0.05, 0.09, 0xd9c3df,
          { p: [s * (tb / 2 + 0.18), 0.04, -tt / 2 + 0.2 + i * 0.36] });
        teppich.add(m, b.netz({ schatten: false }));
      }
      teppich.position.set(p.x0 + p.rb / 2, 0, p.z0 + p.rt / 2);
      // Beete
      beete.children.slice().forEach((k) => (k.geometry.dispose(), k.removeFromParent()));
      p.beete.forEach((b, i) => {
        if (!b.b) return;
        const D = 0.22;
        for (const [x, z, bx, bz] of [
          [b.x + b.b / 2, b.z - D * 1.2, b.b + D * 3.4, D],
          [b.x + b.b / 2, b.z + b.t + D * 1.2, b.b + D * 3.4, D],
          [b.x - D * 1.2, b.z + b.t / 2, D, b.t + D * 1.4],
          [b.x + b.b + D * 1.2, b.z + b.t / 2, D, b.t + D * 1.4],
        ]) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(bx, 0.1, bz), rand);
          m.position.set(x, 0.05, z);
          m.receiveShadow = true;
          beete.add(m);
        }
        const l = new THREE.InstancedMesh(new THREE.PlaneGeometry(BREIT[i], TIEFE[i]).rotateX(-Math.PI / 2), loch, start[i]),
          o = new THREE.Object3D();
        for (let k = 0; k < start[i]; k++) {
          const [x, z] = beetOrt(i, k);
          o.position.set(x, 0.03, z);
          o.updateMatrix();
          l.setMatrixAt(k, o.matrix);
        }
        l.receiveShadow = true;
        l.frustumCulled = false;
        beete.add(l);
      });
      const vor = p.beete.filter((b) => b.b),
        x0 = vor[0].x,
        x1 = vor.at(-1).x + vor.at(-1).b;
      nacht.position.set((x0 + x1) / 2, 0.95, vor[0].z + p.hoehe / 2 + 0.6);
      nacht.scale.set((x1 - x0) * 1.16 + 2, p.hoehe * 1.3 + 1.6, 1);
      // Diebesgut füllt die freie Ecke links, wenn dort Platz ist
      const platz = p.x0 - 3.6 + p.sicht / 2;
      gut.visible = p.art === "unter" && platz > 6.5;
      gut.position.set(-p.sicht / 2 + platz / 2 + 0.7, 0, p.t / 2 - 4);
    },
  };
}
