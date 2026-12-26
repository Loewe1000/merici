// Das Land rings um den Weg: rote Erde, Felsen, Eukalyptus, Termitenhügel, Windrad. Nur Kulisse.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

/** Himmel und Licht je Lauf: Morgen, Mittag, Abend, Nacht */
export const ZEITEN = [
  { oben: 0x7cc4d6, unten: 0xfdeccb, sonne: 0xffe6c0, kraft: 2.3, hell: 0xfff1dc, boden: 0xb07a58, licht: 0.95, raum: 0.3 },
  { oben: 0x4fb0d2, unten: 0xdcf1ea, sonne: 0xfff6e6, kraft: 2.6, hell: 0xffffff, boden: 0xb98563, licht: 1.0, raum: 0.3 },
  { oben: 0x6d7fb8, unten: 0xffc58f, sonne: 0xffb978, kraft: 2.2, hell: 0xffdcc0, boden: 0x9a6a6a, licht: 0.9, raum: 0.26 },
  { oben: 0x141d45, unten: 0x5a5a98, sonne: 0x9fb4f0, kraft: 1.0, hell: 0x8f9ad6, boden: 0x4a3d63, licht: 0.8, raum: 0.12 },
];

export function baueLand(w) {
  const { szene } = w,
    gruppe = new THREE.Group(), // wächst und schrumpft mit dem Ausschnitt
    vorn = new Bau(); // Büschel und Steine vor dem Weg
  szene.add(gruppe);

  // Der Himmel ist ein Bild hinter allem. Die Kamera schaut von oben: Das Land endet an einer Kante, dahinter ragen die Felsen auf.
  const bild = document.createElement("canvas"),
    g2 = bild.getContext("2d"),
    himmel = new THREE.CanvasTexture(bild),
    sterne = Array.from({ length: 170 }, () => [wuerfel(1024), wuerfel(330), wuerfel(1.9, 0.7)]);
  bild.width = bild.height = 1024;
  himmel.colorSpace = THREE.SRGBColorSpace;
  szene.background = himmel;

  const RAND = -25, // Kante des Landes
    erdForm = new THREE.PlaneGeometry(260, 120, 130, 24),
    ep = erdForm.attributes.position;
  for (let i = 0; i < ep.count; i++) {
    const x = ep.getX(i), hinten = Math.max(0, (ep.getY(i) - 50) / 10);
    ep.setY(i, ep.getY(i) + hinten * (0.9 * Math.sin(x * 0.21) + 0.5 * Math.sin(x * 0.47 + 1)));
  }
  const erde = new THREE.Mesh(erdForm, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, map: erdBild() }));
  erde.rotation.x = -Math.PI / 2;
  erde.position.set(15, -1.18, RAND + 60);
  erde.receiveShadow = true;
  gruppe.add(erde);

  const b = new Bau(),
    fels = new THREE.SphereGeometry(1, 96, 40, 0, Math.PI * 2, 0, Math.PI / 2),
    fp = fels.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i),
      a = Math.atan2(z, x),
      rille = 1 + 0.02 * Math.sin(a * 38) * (1 - y) + 0.03 * Math.sin(a * 9 + 1);
    fp.setXYZ(i, x * rille, Math.pow(y, 0.5) * (1 + 0.05 * Math.sin(x * 5)), z * rille);
  }
  fels.computeVertexNormals();
  b.dazu(fels, 0xa84c33, { p: [21, -9.2, -34], s: [9.5, 9.6, 6], oben: 0xd07448 });
  b.dazu(fels, 0xb2583c, { p: [31.5, -10, -37], s: [5.5, 8.6, 5], oben: 0xd58255 });
  b.dazu(fels, 0xbf7a5c, { p: [-6, -13, -43], s: [15, 8.6, 6], oben: 0xdda07e });
  b.dazu(fels, 0xbf7a5c, { p: [52, -13, -43], s: [14, 9.2, 6], oben: 0xdda07e });
  b.dazu(fels, 0xbf7a5c, { p: [-40, -13, -43], s: [16, 9.6, 6], oben: 0xdda07e });
  b.dazu(fels, 0xbf7a5c, { p: [86, -13, -43], s: [18, 9.8, 6], oben: 0xdda07e });
  gruppe.add(b.netz({ schatten: false }));

  // Bäume, Hügel, Büschel
  const d = new Bau();
  const baum = (x, z, g = 1, k = 0) => {
    const s = (p) => [x + p[0] * g, -1.2 + p[1] * g, z + p[2] * g],
      st = { n: 10, r2: 0.16 * g };
    d.stange(s([0, 0, 0]), s([0.25, 2.6, 0]), 0.27 * g, 0xeadfcd, st);
    d.stange(s([0.25, 2.5, 0]), s([-0.7, 4.4, 0.1]), 0.15 * g, 0xe3d5c0, { n: 8, r2: 0.08 * g });
    d.stange(s([0.25, 2.5, 0]), s([1.1, 4.7, -0.1]), 0.15 * g, 0xe3d5c0, { n: 8, r2: 0.08 * g });
    const gruen = [0x7f9a63, 0x8ca66a, 0x6f8d5e];
    for (const [i, [px, py, pz, r]] of [[-1.0, 4.9, 0.1, 1.15], [1.35, 5.2, -0.1, 1.3], [0.15, 5.9, 0, 1.35], [-0.2, 4.7, 0.6, 0.75], [2.1, 4.6,
      0.3, 0.7]].entries())
      d.kugel(r * g, gruen[(i + k) % 3], { p: s([px, py, pz]), s: [1.15, 0.72, 1], n: 18, m: 12, oben: 0xb3c486 });
  };
  baum(-4.5, -13, 1.1);
  baum(13.5, -21, 1.0, 1);
  baum(35.5, -12, 1.15, 2);
  baum(-15, -18, 1.4, 1);
  baum(45, -19, 1.35);
  baum(2.5, -23, 0.8, 2);
  baum(-26, -14, 1.5);
  baum(56, -14, 1.5, 1);
  const huegel = (x, z, h) => {
    for (const [dx, k] of [[0, 1], [0.55, 0.62], [-0.5, 0.45]])
      d.dazu(new THREE.ConeGeometry(0.62 * k * h * 0.5, 1.9 * k * h * 0.6, 9, 3), 0xb5623f, { p: [x + dx * h * 0.5, -1.2 + 0.95 * k * h * 0.6, z],
        flach: true, rausch: 0.1, oben: 0xcf7f55 });
  };
  huegel(-21, -11, 2.4);
  huegel(23.5, -14, 1.9);
  huegel(41, -9, 2.1);
  huegel(30, -20.5, 1.7);
  const bueschel = (x, z, g) => {
    const wohin = z > 0 ? vorn : d;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 7 + wuerfel(), l = g * wuerfel(1.1, 0.7), n = 0.35 + 0.5 * wuerfel();
      wohin.dazu(new THREE.ConeGeometry(0.06 * g, l, 4), i % 3 ? 0xc9b25a : 0xa7a352,
        { p: [x + Math.cos(a) * 0.22 * g, -1.2 + l * 0.42, z + Math.sin(a) * 0.2 * g], r: [Math.sin(a) * n, 0, -Math.cos(a) * n] });
    }
  };
  for (let i = 0; i < 46; i++) {
    const hinten = i % 3 !== 0;
    bueschel(-32 + i * 1.75 + wuerfel(2), hinten ? -8 - wuerfel(17) : 4.2 + wuerfel(4), wuerfel(1.15, 0.7));
  }
  for (let i = 0; i < 22; i++)
    (i % 3 ? d : vorn).brocken(wuerfel(0.42, 0.16), i % 2 ? 0xbd6a45 : 0xa9573a, { p: [-30 + i * 3.7 + wuerfel(2), -1.12, i % 3
      ? -7.5 - wuerfel(12) : 3.6 + wuerfel(3)], s: [1.3, 0.8, 1] });
  // Windrad mit Wassertank
  const wx = 6.5, wz = -15.5;
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) d.stange([wx + a * 1.1, -1.2, wz + c * 1.1], [wx + a * 0.18, 8.2, wz + c * 0.18],
    0.07, 0x8a7a6c);
  for (const h of [1.2, 3.6, 5.8]) {
    const r = 1.1 - ((h + 1.2) / 9.4) * 0.92;
    d.stange([wx - r, h, wz + r], [wx + r, h, wz + r], 0.05, 0x8a7a6c);
    d.stange([wx - r, h, wz + r], [wx + r * 0.75, h + 2.1, wz + r * 0.75], 0.04, 0x8a7a6c);
  }
  d.rolle(1.5, 1.5, 1.7, 0x9fb0ae, { p: [wx + 3.4, -0.35, wz], n: 24 });
  for (const h of [-0.9, -0.3, 0.3]) d.ring(1.51, 0.05, 0x7f908f, { p: [wx + 3.4, h, wz], r: [Math.PI / 2, 0, 0], n: 28 });
  gruppe.add(d.netz());
  szene.add(vorn.netz());
  const rad = new Bau();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    rad.kasten(0.34, 1.05, 0.03, i % 2 ? 0xd8dcd6 : 0xc3cbc6, { p: [Math.sin(a) * 1.15, Math.cos(a) * 1.15, 0], r: [0.35, 0, -a] });
  }
  rad.ring(1.1, 0.03, 0x8a7a6c, { n: 32 });
  rad.kugel(0.16, 0xc8553a);
  const rn = rad.netz();
  rn.position.set(wx, 8.4, wz + 0.5);
  gruppe.add(rn);
  const fahne = new Bau();
  fahne.stange([0, 0, 0], [0, 0, -1.6], 0.05, 0x8a7a6c);
  fahne.kasten(0.05, 0.7, 0.9, 0xc8553a, { p: [0, 0, -1.9] });
  const fn = fahne.netz();
  fn.position.set(wx, 8.4, wz + 0.4);
  fn.rotation.y = 0.9;
  gruppe.add(fn);

  if (!w.ruhig) w.jeBild((dt) => (rn.rotation.z -= dt * 0.5));

  const A = new THREE.Color(), B = new THREE.Color(),
    WOLKEN = [[150, 215, 1], [640, 120, 1.25], [905, 235, 0.85], [360, 90, 0.7]];
  let jetzt = 0;
  function setze(a, z, k, nacht) {
    const m = (n) => A.set(a[n]).lerp(B.set(z[n]), k),
      zahl = (n) => a[n] + (z[n] - a[n]) * k,
      v = g2.createLinearGradient(0, 0, 0, 430);
    v.addColorStop(0, "#" + m("oben").getHexString());
    v.addColorStop(1, "#" + m("unten").getHexString());
    g2.globalAlpha = 1;
    g2.fillStyle = v;
    g2.fillRect(0, 0, 1024, 1024);
    g2.fillStyle = "#fff8ea";
    g2.globalAlpha = 0.5 * (1 - nacht * 0.8);
    for (const [x, y, s] of WOLKEN)
      for (const [dx, dy, rx, ry] of [[-34, 4, 30, 9], [0, -4, 42, 15], [36, 3, 32, 10]])
        (g2.beginPath(), g2.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, 7), g2.fill());
    g2.fillStyle = "#fff3cf";
    g2.globalAlpha = nacht;
    if (nacht) for (const [x, y, s] of sterne) (g2.beginPath(), g2.ellipse(x, y, s * 0.75, s, 0, 0, 7), g2.fill());
    himmel.needsUpdate = true;
    w.sonne.color.copy(m("sonne"));
    w.sonne.intensity = zahl("kraft");
    w.himmelslicht.color.copy(m("hell"));
    w.himmelslicht.groundColor.copy(m("boden"));
    w.himmelslicht.intensity = zahl("licht");
    szene.environmentIntensity = zahl("raum");
  }
  setze(ZEITEN[0], ZEITEN[0], 0, 0);
  let nr = 0;
  return {
    /** Landschaft zum Ausschnitt passend machen: breite in Feldern, mitte des Wegs */
    passe(breite, mitte) {
      const k = Math.max(0.68, Math.min(1.15, breite / 33));
      gruppe.scale.setScalar(k);
      gruppe.position.set(mitte - 15 * k, -1.18 * (1 - k), -8 * (1 - k));
    },
    /** Tageszeit 0 bis 3, weich in `dauer` Sekunden */
    zeit(z, dauer = 0) {
      const alt = jetzt, meine = ++nr;
      jetzt = z;
      return w.lauf(alt === z ? 0 : dauer, (k) => meine === nr && setze(ZEITEN[alt], ZEITEN[z], k, z === 3 ? k : alt === 3 ? 1 - k : 0));
    },
  };
}
function erdBild() {
  const t = leinwand(512, 512, (g, b, h) => {
    g.fillStyle = "#dc9a68";
    g.fillRect(0, 0, b, h);
    for (let i = 0; i < 260; i++) {
      const x = wuerfel(b), y = wuerfel(h), r = wuerfel(46, 10), v = g.createRadialGradient(x, y, 0, x, y, r);
      const f = i % 2 ? "242,190,136" : "200,122,78";
      v.addColorStop(0, `rgba(${f},.16)`);
      v.addColorStop(1, `rgba(${f},0)`);
      g.fillStyle = v;
      for (const dx of [-b, 0, b]) for (const dy of [-h, 0, h]) (g.save(), g.translate(dx, dy), g.fillRect(x - r, y - r, 2 * r, 2 * r), g.restore());
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(11, 5.2);
  return t;
}
