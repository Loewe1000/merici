// Kulisse: Abendhimmel, Hügel, Haus, Hecke, Wiese, Pfosten, Blumen am Rand, Glühwürmchen.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";

export function baueGarten(w) {
  const { szene } = w,
    z = wuerfel(5),
    f = (a, b) => a + (b - a) * z.zahl();
  szene.background = leinwand(512, 512, (g, b, h) => {
    const v = g.createLinearGradient(0, 0, 0, h * 0.72);
    v.addColorStop(0, "#a7a4d2");
    v.addColorStop(0.38, "#d9b3cb");
    v.addColorStop(0.72, "#f7c4a2");
    v.addColorStop(1, "#ffdca0");
    g.fillStyle = v;
    g.fillRect(0, 0, b, h);
    const s = g.createRadialGradient(b * 0.8, h * 0.52, 0, b * 0.8, h * 0.52, h * 0.42);
    s.addColorStop(0, "rgba(255,240,190,.9)");
    s.addColorStop(0.2, "rgba(255,226,160,.5)");
    s.addColorStop(1, "rgba(255,220,160,0)");
    g.fillStyle = s;
    g.fillRect(0, 0, b, h);
    g.filter = "blur(5px)";
    for (const [x, y, l, a] of [[60, 74, 120, 0.4], [330, 48, 150, 0.35], [210, 128, 110, 0.28], [440, 150, 120, 0.3]]) {
      g.fillStyle = `rgba(255,238,226,${a})`;
      for (let i = 0; i < 4; i++) (g.beginPath(), g.ellipse(x + i * l * 0.2, y - (i % 2) * 5, l * 0.24, 7 - (i % 3), 0, 0, 7), g.fill());
    }
    g.filter = "none";
  });

  const mitte = new THREE.Group(),
    seiten = [new THREE.Group(), new THREE.Group()],
    pfosten = [new THREE.Group(), new THREE.Group()];
  szene.add(mitte, ...seiten, ...pfosten);

  // Wiese
  const wiese = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 100, 1, 24).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x7fa257, roughness: 1 }),
  );
  wiese.position.z = -4;
  wiese.receiveShadow = true;
  mitte.add(wiese);
  // Hügel, Hecke mit runden Büschen, in der Mitte ruhig
  const fern = new Bau();
  for (const [x, r, farbe] of [[-24, 13, 0x8f9aa0], [2, 17, 0x9aa3a0], [27, 14, 0x8c9a94]]) fern.kugel(r, farbe, { p: [x, -r * 0.62, -46],
    s: [1.7, 0.72, 0.5], n: 40, m: 20 });
  mitte.add(fern.netz({ schatten: false }));
  const hecke = new Bau();
  for (let i = 0; i < 46; i++) {
    const x = -26 + i * 1.16;
    hecke.kugel(f(0.95, 1.3), z.zahl() < 0.5 ? 0x4f7a4c : 0x5a8752, { p: [x, f(0.35, 0.75), -14 + f(-0.5, 0.5)], s: [1.05, 0.95, 0.8],
      n: 16, m: 12, oben: 0x86a95e });
  }
  mitte.add(hecke.netz());
  // Grasbüschel, vorn weniger
  const gras = new Bau();
  for (let i = 0; i < 240; i++) {
    const x = f(-20, 20),
      zz = f(-12, 0.6),
      h = f(0.14, 0.32);
    for (const d of [-0.5, 0, 0.45]) gras.dreiecke([[[x - 0.03 + d * 0.06, 0, zz], [x + 0.03 + d * 0.06, 0, zz], [x + d * h * 0.9,
      h * (1 - Math.abs(d) * 0.3), zz]]], i % 3 ? 0x6d9449 : 0x94b365);
  }
  mitte.add(gras.netz({ schatten: false, beidseitig: true }));
  const klee = new Bau();
  for (let i = 0; i < 46; i++) {
    const x = f(-16, 16),
      zz = f(-11, -1);
    klee.stange([x, 0, zz], [x, 0.22, zz], 0.012, 0x5d8241, { n: 5 });
    klee.kugel(0.07, i % 3 ? 0xf6e7d4 : 0xe9a6b4, { p: [x, 0.25, zz], s: [1, 0.75, 1], n: 8, m: 6 });
  }
  mitte.add(klee.netz({ schatten: false }));

  // links: Haus mit Licht, rechts: Apfelbaum
  const haus = new Bau();
  haus.kasten(5, 3.2, 3.4, 0xd9b59a, { p: [0, 1.6, 0] });
  haus.dreiecke([[[-2.9, 3.1, 1.9], [2.9, 3.1, 1.9], [2.9, 4.9, 0]], [[-2.9, 3.1, 1.9], [2.9, 4.9, 0], [-2.9, 4.9, 0]]], 0xa9584a);
  haus.kasten(0.6, 1.3, 0.6, 0x9b6455, { p: [1.6, 5, -0.2] });
  haus.kasten(0.95, 1.9, 0.1, 0x7a4b3a, { p: [0.05, 0.95, 1.74] });
  for (const x of [-1.45, 1.5]) haus.kasten(1.15, 1.15, 0.1, 0xfaf0dc, { p: [x, 1.85, 1.72] });
  const hausNetz = haus.netz(),
    licht = new Bau();
  for (const x of [-1.45, 1.5]) for (const a of [-1, 1]) for (const b of [-1, 1]) licht.kasten(0.44, 0.44, 0.04, 0xffd676,
    { p: [x + a * 0.25, 1.85 + b * 0.25, 1.8] });
  const lichtNetz = licht.netz({ schatten: false });
  lichtNetz.material = new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false, fog: false });
  const h = new THREE.Group();
  h.add(hausNetz, lichtNetz);
  h.position.set(2.0, 0, -16.5);
  h.rotation.y = 0.28;
  h.scale.setScalar(0.86);
  seiten[0].add(h);
  const baum = new Bau();
  baum.stange([0, 0, 0], [0.15, 2.6, 0], 0.32, 0x7b5240, { r2: 0.2, n: 10 });
  for (const [x, y, r] of [[-1.1, 3, 1.15], [0.2, 3.7, 1.4], [1.35, 3.0, 1.1], [0.1, 2.75, 1.2]]) baum.kugel(r, 0x587f49, { p: [x, y, 0],
    n: 20, m: 16, oben: 0x9bb562 });
  for (let i = 0; i < 9; i++) baum.kugel(0.15, 0xd4543f, { p: [f(-1.7, 1.9), f(2.3, 4.2), 1.05 + f(-0.1, 0.25)], n: 10, m: 8 });
  const baumNetz = baum.netz();
  baumNetz.position.set(-2.1, 0, -12.6);
  seiten[1].add(baumNetz);

  // Pfosten mit Plattform: oben ist y = 0
  const pfostenForm = (v) => {
    const b = new Bau();
    b.rolle(0.17, 0.21, 12, 0xa06a42, { p: [0, -6.1, -0.05], n: 14, rausch: 0.06 });
    b.kasten(1.75, 0.13, 1.5, 0xc48c58, { p: [v * 0.52, -0.1, -0.42] });
    b.kasten(0.8, 0.25, 0.62, 0xb67c4b, { p: [v * 0.62, 0.09, v < 0 ? -0.6 : -0.9] }); // Stufe für den hinteren Floh
    b.stange([v * 0.85, -0.16, 0], [v * 0.08, -0.85, 0], 0.05, 0x8a5735, { n: 8 });
    for (const y of [-0.42, -0.48, -0.54]) b.ring(0.185, 0.03, 0xe9d3a6, { p: [0, y, -0.05], r: [Math.PI / 2, 0, 0], n: 18, m: 6 });
    return b.netz();
  };
  pfosten[0].add(pfostenForm(-1));
  pfosten[1].add(pfostenForm(1));

  // Blumen am Fuß der Pfosten
  const blume = (b, x, zz, hoch, farbe, blatt) => {
    b.stange([x, 0, zz], [x + 0.06, hoch, zz], 0.03, 0x557c3c, { n: 6 });
    for (const v of [-1, 1]) b.kugel(0.16, 0x638f45, { p: [x + v * 0.15, hoch * (0.35 + 0.1 * v), zz], s: [1.1, 0.32, 0.5], r: [0, 0,
      v * 0.5], n: 10, m: 8 });
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283;
      b.kugel(0.1, farbe, { p: [x + 0.06 + Math.cos(a) * blatt, hoch + Math.sin(a) * blatt, zz + 0.03], s: [1.25, 0.55, 0.35], r: [0, 0, a],
        n: 10, m: 8 });
    }
    b.kugel(blatt * 0.68, 0x7a4a2c, { p: [x + 0.06, hoch, zz + 0.07], s: [1, 1, 0.45], n: 14, m: 10 });
  };
  [-1, 1].forEach((v, i) => {
    const b = new Bau();
    blume(b, v * 0.42, -0.9, 1.25, 0xf0b53a, 0.21);
    blume(b, v * 0.92, -1.3, 0.85, 0xe98a5a, 0.17);
    if (v > 0) blume(b, -0.35, -1.4, 0.75, 0xf2dcc0, 0.15);
    const g = b.netz();
    g.userData.boden = true;
    pfosten[i].add(g);
  });

  // Glühwürmchen
  const N = 16,
    punkte = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1a0,
      toneMapped: false, fog: false, transparent: true, opacity: 0.9 }), N),
    d = new THREE.Object3D(),
    start = Array.from({ length: N }, () => [f(-0.55, 0.55), f(0.1, 1), f(0, 6.3), f(0.4, 1)]);
  punkte.frustumCulled = false;
  szene.add(punkte);
  let lang = 12,
    oben = 3,
    unten = 2.5,
    hell = 0;
  w.jeBild((dt, t) => {
    hell = Math.max(0, hell - dt * 0.25);
    start.forEach(([x, y, p, tempo], i) => {
      d.position.set((x + Math.sin(t * 0.23 * tempo + p) * 0.05) * lang,
        -unten * 0.95 + (y * 0.55 + hell * 0.5) * unten + Math.sin(t * 0.6 * tempo + p) * 0.16, -1.6);
      d.scale.setScalar(Math.max(0.05, 0.55 + 0.6 * Math.sin(t * 1.4 * tempo + p * 3) + hell));
      d.updateMatrix();
      punkte.setMatrixAt(i, d.matrix);
    });
    punkte.instanceMatrix.needsUpdate = true;
  });
  return {
    leuchte: (x) => (hell = x),
    stelle(l, o, u) {
      lang = l;
      oben = o;
      unten = u;
      void oben;
      const boden = -u + 0.06;
      mitte.position.y = boden;
      seiten.forEach((s, i) => {
        s.position.set((i ? 1 : -1) * (l / 2 + 0.95) * 1.32, boden, 0);
        s.scale.set(...Array(3).fill(Math.min(1, 0.36 + l * 0.054))); // hochkant kleiner, sonst liegt das Haus hinter der Leine
      });
      pfosten.forEach((p, i) => {
        p.position.x = (i ? 1 : -1) * (l / 2);
        for (const k of p.children) if (k.userData.boden) k.position.y = boden;
      });
    },
  };
}
