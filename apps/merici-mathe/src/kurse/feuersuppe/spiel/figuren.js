// Die Gäste der Suppenküche: gemeinsames Gerüst (Augen, Mund, Arme, Launen), dazu sieben Körper. Blick nach +z, Sitzfläche bei y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const misch = (a, b, k) => a + (b - a) * k;
const kugel = (r, n = 28) => new THREE.SphereGeometry(r, n, Math.round(n * 0.75));
const matt = (farbe, rau = 0.7) => new THREE.MeshStandardMaterial({ color: farbe, roughness: rau });
/** Fell oder Haut mit feinen Sprenkeln und hellerem Oberteil, damit große runde Flächen nicht wie Plastik wirken */
function haut(grund, hell, staerke = 0.07) {
  const a = new THREE.Color(grund), b = new THREE.Color(hell);
  return (c, x, y, z) => {
    const s = Math.sin(x * 29 + y * 19) * Math.sin(y * 37 - z * 23) * Math.sin(z * 31 + x * 13);
    c.copy(a).lerp(b, Math.min(1, Math.max(0, y * 0.5 + 0.5)) * 0.8).multiplyScalar(1 + s * staerke);
  };
}
/** Haut mit andersfarbigem Bauch oder Gesicht: innen, wo die Ellipse (x, y; rx, ry) vorn liegt */
function mitFleck(aussen, fleck, x0, y0, rx, ry) {
  const f = new THREE.Color(fleck);
  return (c, x, y, z) => {
    aussen(c, x, y, z);
    if (z <= 0) return;
    const d = Math.hypot((x - x0) / rx, (y - y0) / ry);
    c.lerp(f, Math.min(1, Math.max(0, (1 - d) * 7 + 0.5)));
  };
}

/** Auge mit Glanzpunkt, Lid und lachendem Bogen. setze(offen 0 bis 1, weit 0 bis 1, froh) */
function auge(eltern, x, y, z, r, lidfarbe, stoff, dreh = 0) {
  const g = new THREE.Group(), kern = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = dreh;
  const weiss = new THREE.Mesh(kugel(r, 22), matt(0xfffcf4, 0.25)), pupille = new THREE.Mesh(kugel(r * 0.6, 18), matt(0x1c1412, 0.12)),
    glanz = new THREE.Mesh(kugel(r * 0.2, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  weiss.scale.z = 0.62;
  pupille.position.z = r * 0.36;
  pupille.scale.z = 0.62;
  glanz.position.set(-r * 0.2, r * 0.24, r * 0.7);
  kern.add(weiss, pupille, glanz);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), stoff(lidfarbe));
  lid.scale.z = 0.76;
  const bogen = (hoch, vor) => {
    const p = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * 2 - 1;
      p.push(new THREE.Vector3(t * r * 0.95, hoch * (0.5 - t * t) * r * 0.85, r * vor - t * t * r * 0.3));
    }
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 16, r * 0.13, 7), matt(0x2a1a16));
  };
  const lacht = bogen(1, 0.6), zu = bogen(-0.6, 0.92);
  g.add(kern, lid, lacht, zu);
  eltern.add(g);
  return {
    g,
    setze(offen, weit, froh, bx = 0, by = 0) {
      const geschlossen = offen < 0.08;
      kern.visible = !froh && !geschlossen;
      lid.visible = !froh && offen < 0.97;
      lacht.visible = froh;
      zu.visible = !froh && geschlossen;
      lid.rotation.x = misch(1.3, -1.0, offen);
      kern.scale.setScalar(1 + weit * 0.22);
      lid.scale.set(1 + weit * 0.22, 1 + weit * 0.22, 0.76 + weit * 0.17);
      pupille.scale.set(1 - weit * 0.35, 1 - weit * 0.35, 0.62);
      pupille.position.x = bx * r * 0.28;
      pupille.position.y = by * r * 0.28;
      glanz.position.x = -r * 0.2 + bx * r * 0.25;
      glanz.position.y = r * 0.24 + by * r * 0.25;
    },
  };
}

/** Mund mit Formen "froh", "flach", "auf", "weit". Beim Huhn und bei der Schnecke andere Maße */
function mund(eltern, y, z, b, dunkel = 0x3a1a16) {
  const linie = (f) => {
    const p = [];
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * 2 - 1;
      p.push(new THREE.Vector3(t * b, f(t) * b, -(Math.abs(t) ** 1.6) * b * 0.42));
    }
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 26, Math.max(0.022, b * 0.085), 7), matt(dunkel));
  };
  const loch = (sx, sy) => {
    const g = new THREE.Group(), a = new THREE.Mesh(kugel(b * 0.8, 22), matt(0x5b1620, 0.6)),
      zunge = new THREE.Mesh(kugel(b * 0.5, 16), matt(0xe0707a, 0.5));
    a.scale.set(sx, sy, 0.42);
    zunge.scale.set(sx, sy * 0.55, 0.36);
    zunge.position.set(0, -b * 0.36 * sy, b * 0.17);
    g.add(a, zunge);
    return g;
  };
  const formen = { froh: linie((t) => t * t * 0.42 - 0.2), flach: linie((t) => Math.sin(t * 6.5) * 0.12),
    traurig: linie((t) => 0.16 - t * t * 0.4), auf: loch(0.62, 0.62),
    weit: loch(1.05, 0.88) },
    g = new THREE.Group();
  g.position.set(0, y, z);
  g.add(...Object.values(formen));
  eltern.add(g);
  return { g, form: (art) => { for (const k in formen) formen[k].visible = k === art; } };
}

/** Arm an der Schulter, zeigt in Ruhe nach vorn unten auf die Theke */
function arm(eltern, x, y, z, laenge, dick, farbe, pfote, stoff, fluegel) {
  const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CapsuleGeometry(dick, laenge, 8, 16), stoff(farbe)),
    p = new THREE.Mesh(kugel(dick * 1.35, 16), stoff(pfote));
  g.position.set(x, y, z);
  a.position.y = -laenge / 2;
  p.position.y = -laenge - dick * 0.5;
  a.castShadow = p.castShadow = true;
  if (fluegel) { // drei Federn statt einer Pfote
    a.scale.set(0.55, 1, 1.25);
    p.visible = false;
    for (const i of [-1, 0, 1]) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(dick * 0.5, laenge * 0.45, 6, 12), a.material);
      f.position.set(0, -laenge - dick * 0.55, i * dick * 0.75);
      f.rotation.x = -i * 0.35;
      f.scale.x = 0.7;
      f.castShadow = true;
      g.add(f);
    }
  }
  g.add(a, p);
  eltern.add(g);
  return g;
}

// ---------- Körper ----------
// Jeder Bauplan bekommt { leib, kopf, netz(bau, eltern), stoff } und liefert { hoehe, augen: [[x, y, z, r, dreh]], mund: [y, z, breite], lid, arme }
const PLAN = {
  maus({ leib, kopf, netz }) {
    const F = haut(0x8f8496, 0xb5a9b8), ROSA = 0xf0a5a0, b = new Bau(), k = new Bau();
    b.dazu(kugel(0.8, 40), mitFleck(F, 0xf1e6da, 0, -0.05, 0.5, 0.62), { p: [0, 0.75, 0], s: [0.95, 1.1, 0.9] });
    b.dazu(new THREE.TorusGeometry(0.5, 0.15, 12, 30), (c, x, y) => c.set(Math.sin(Math.atan2(y, x) * 12) > 0.3 ? 0xf7dc8c : 0xe0a72e),
      { p: [0, 1.42, 0.04], r: [1.42, 0, 0] });
    b.dazu(new THREE.CapsuleGeometry(0.13, 0.4, 6, 12), 0xe0a72e, { p: [0.3, 1.1, 0.72], r: [-0.2, 0, 0.25], s: [1, 1, 0.5] });
    kopf.position.y = 1.95;
    k.dazu(kugel(0.72, 40), F, { s: [1.05, 0.95, 0.95] });
    k.dazu(kugel(0.42, 26), 0xf1e6da, { p: [0, -0.2, 0.55], s: [0.95, 0.72, 1.05] });
    k.dazu(kugel(0.13, 18), 0xe4717a, { p: [0, -0.06, 1.0], s: [1.2, 0.9, 0.9] });
    k.dazu(kugel(0.035, 8), 0xffffff, { p: [-0.05, 0, 1.1] });
    for (const s of [-1, 1]) {
      k.dazu(new THREE.CylinderGeometry(0.52, 0.52, 0.13, 32), F, { p: [s * 0.74, 0.66, -0.1], r: [1.45, 0, -s * 0.2] });
      k.dazu(new THREE.TorusGeometry(0.5, 0.075, 10, 32), F, { p: [s * 0.74, 0.66, -0.06], r: [-0.12, s * 0.2, 0] });
      k.dazu(kugel(0.42, 24), ROSA, { p: [s * 0.75, 0.66, -0.02], s: [1, 1, 0.2], r: [-0.12, s * 0.2, 0] });
      for (const w of [-0.16, 0.06, 0.28]) k.stange([s * 0.3, -0.2, 0.78], [s * 0.92, -0.2 + w, 0.62], 0.011, 0x4c4350);
      k.dazu(kugel(0.14, 14), ROSA, { p: [s * 0.52, -0.18, 0.46], s: [1, 0.7, 0.4], r: [0, s * 0.7, 0] });
    }
    for (const s of [-1, 1]) k.kasten(0.09, 0.14, 0.05, 0xfffdf5, { p: [s * 0.05, -0.36, 0.93] });
    netz(b, leib);
    netz(k, kopf);
    return { hoehe: 3.0, augen: [[-0.29, 0.13, 0.57, 0.17, -0.25], [0.29, 0.13, 0.57, 0.17, 0.25]], mund: [-0.32, 0.88, 0.17], lid: 0x7f7487,
      arme: { x: 0.62, y: 1.25, l: 0.62, d: 0.13, f: 0x9d92a3, p: ROSA } };
  },
  schnecke({ leib, kopf, netz, stoff }) {
    const F = haut(0xd9b56a, 0xf3dfa4, 0.05), b = new Bau(), k = new Bau();
    b.dazu(new THREE.CapsuleGeometry(0.52, 1.0, 12, 32), mitFleck(F, 0xfaedc4, 0, -0.1, 0.32, 1.1), { p: [0, 0.7, 0.05], s: [1, 1, 0.95] });
    b.dazu(kugel(0.72, 36), F, { p: [0, 0.2, 0], s: [1.1, 0.8, 1] });
    // Haus: Spirale aus immer kleineren Kugeln und ein Wulst mit Streifen
    const A = new THREE.Color(0xc2506a), B = new THREE.Color(0xf0b98e);
    const haus = new Bau();
    haus.dazu(kugel(1.12, 150), (c, x, y) => {
      const r = Math.hypot(x, y), a = Math.atan2(y, x);
      c.copy(A).lerp(B, Math.min(1, Math.max(0, Math.sin(r * 9.5 - a) * 5 + 0.3)));
    }, { s: [1, 1, 0.72] });
    haus.dazu(new THREE.TorusGeometry(1.02, 0.17, 12, 48), 0xa83f58, { s: [1, 1, 1.1] });
    const h = netz(haus, leib);
    h.position.set(0.72, 1.28, -1.02);
    h.rotation.set(-0.05, 0.3, -0.2);
    kopf.position.y = 1.72;
    k.dazu(kugel(0.66, 40), F, { s: [1.05, 0.88, 0.95] });
    for (const s of [-1, 1]) k.dazu(kugel(0.16, 14), 0xf09a7c, { p: [s * 0.47, -0.12, 0.43], s: [1, 0.7, 0.4], r: [0, s * 0.8, 0] });
    netz(k, kopf);
    const stiele = [-1, 1].map((s) => {
      const st = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.62, 8, 14), stoff(0xe9cd87)),
        o = new THREE.Mesh(kugel(0.27, 24), stoff(0xeed596));
      st.position.set(s * 0.27, 0.42, 0.12);
      m.position.y = 0.36;
      o.position.set(0, 0.82, 0);
      m.castShadow = o.castShadow = true;
      st.add(m, o);
      st.rotation.z = -s * 0.24;
      kopf.add(st);
      return st;
    });
    return { hoehe: 3.2, stiele, augen: [[0, 0.84, 0.15, 0.2, 0], [0, 0.84, 0.15, 0.2, 0]], an: stiele, mund: [-0.2, 0.6, 0.24], lid: 0xdcb974,
      arme: null };
  },
  frosch({ leib, kopf, netz }) {
    const F = haut(0x4f8f3c, 0x86bf55, 0.06), b = new Bau(), k = new Bau();
    b.dazu(kugel(0.86, 40), mitFleck(F, 0xe9edb6, 0, 0, 0.58, 0.8), { p: [0, 0.72, 0], s: [1.05, 1.02, 0.9] });
    // Fliege am Hals
    for (const s of [-1, 1]) b.dazu(new THREE.ConeGeometry(0.2, 0.34, 20), 0xd2503f,
      { p: [s * 0.2, 1.36, 0.72], r: [0, 0, s * 1.571], s: [1, 1, 0.5] });
    b.dazu(kugel(0.1, 14), 0xa93628, { p: [0, 1.36, 0.76] });
    kopf.position.y = 1.86;
    k.dazu(kugel(0.92, 48), mitFleck(F, 0xd9e6a0, 0, -0.62, 0.95, 0.42), { s: [1.18, 0.72, 0.95] });
    for (const s of [-1, 1]) {
      k.dazu(kugel(0.36, 26), F, { p: [s * 0.52, 0.56, 0.22] });
      k.dazu(kugel(0.17, 14), 0xe98d6b, { p: [s * 0.8, -0.16, 0.5], s: [1, 0.62, 0.35], r: [0, s * 0.9, 0] });
      k.dazu(kugel(0.03, 8), 0x33602a, { p: [s * 0.1, 0.12, 0.88] });
    }
    for (const [x, y, z, r] of [[-0.3, 0.52, -0.3, 0.12], [0.2, 0.62, -0.12, 0.09], [0.75, 0.32, -0.1, 0.12]]) k.dazu(kugel(r, 12), 0x3f7a33,
      { p: [x, y, z], s: [1, 0.5, 1] });
    netz(b, leib);
    netz(k, kopf);
    return { hoehe: 2.95, augen: [[-0.53, 0.62, 0.42, 0.24, -0.12], [0.53, 0.62, 0.42, 0.24, 0.12]], mund: [-0.2, 0.86, 0.52], lid: 0x5b9c45,
      arme: { x: 0.78, y: 1.15, l: 0.62, d: 0.14, f: 0x67a748, p: 0x86bf55 } };
  },
  igel({ leib, kopf, netz }) {
    const G = 0xf0d3a6, b = new Bau(), k = new Bau(), st = new Bau();
    b.dazu(kugel(0.84, 40), haut(0xe6c391, G, 0.04), { p: [0, 0.75, 0], s: [1.02, 1.05, 0.9] });
    for (const y of [0.55, 0.85]) b.kugel(0.055, 0xf3cf6b, { p: [-0.33 - (y - 0.55) * 0.2, y, 0.79] });
    const hell = new THREE.Color(G); // blaue Weste
    b.dazu(new THREE.SphereGeometry(0.87, 160, 60, 0, Math.PI * 2, 0.5, 1.5), (c, x, y, z) => { // offen über dem Bauch
        const auf = z > 0.2 ? Math.min(1, Math.max(0, (0.24 + (y + 0.3) * 0.24 - Math.abs(x)) / 0.035 + 0.5)) : 0;
        c.set(0x3d6e86).lerp(hell, auf);
      },
      { p: [0, 0.75, 0], s: [1.04, 1.05, 0.92] });
    kopf.position.y = 1.92;
    k.dazu(kugel(0.76, 40), haut(0xe6c391, G, 0.04), { s: [1.02, 0.94, 0.95] });
    k.dazu(kugel(0.34, 24), 0xf8e6c6, { p: [0, -0.16, 0.66], s: [0.95, 0.72, 1.15] });
    k.dazu(kugel(0.145, 18), 0x2a1c1a, { p: [0, -0.04, 1.06], s: [1.15, 0.92, 0.9] });
    k.dazu(kugel(0.035, 8), 0xffffff, { p: [-0.05, 0.04, 1.17] });
    for (const s of [-1, 1]) {
      k.dazu(kugel(0.19, 16), 0xd9a878, { p: [s * 0.62, 0.46, 0.28], s: [1, 1, 0.55] });
      k.dazu(kugel(0.15, 14), 0xeb9a7c, { p: [s * 0.52, -0.16, 0.5], s: [1, 0.7, 0.4], r: [0, s * 0.7, 0] });
    }
    // Stacheln rundum, vorn als Haarkranz
    const n = 190, o = new THREE.Object3D(), D = new THREE.Color(0x5b3a28), H = new THREE.Color(0xc79a68);
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (z > 0.2 && y < 0.62 - Math.max(0, 0.28 - z)) continue;
      if (z > 0.62) continue;
      o.position.set(x * 0.72, y * 0.68 + 0.04, z * 0.7 - 0.1);
      o.lookAt(x * 3, y * 3 + 0.9, z * 3 - 1.6);
      const geo = new THREE.ConeGeometry(0.1, 0.52, 7);
      geo.rotateX(Math.PI / 2);
      geo.translate(0, 0, 0.2);
      st.dazu(geo, (c, X, Y, Z) => c.copy(D).lerp(H, Math.max(0, (Z - 0.12) / 0.34)),
        { p: o.position.toArray(), r: o.rotation.toArray().slice(0, 3) });
    }
    netz(b, leib);
    netz(k, kopf);
    netz(st, kopf);
    return { hoehe: 2.95, augen: [[-0.29, 0.14, 0.62, 0.165, -0.2], [0.29, 0.14, 0.62, 0.165, 0.2]], mund: [-0.3, 0.98, 0.17], lid: 0xd2a877,
      arme: { x: 0.72, y: 1.2, l: 0.62, d: 0.14, f: 0x3d6e86, p: 0xe6c391 } };
  },
  huhn({ leib, kopf, netz, stoff }) {
    const W = haut(0xeadfcd, 0xfffaf0, 0.03), ROT = 0xd13b34, b = new Bau(), k = new Bau();
    b.dazu(kugel(0.95, 40), W, { p: [0, 0.75, -0.02], s: [1.05, 1.0, 1.0] });
    b.dazu(new THREE.ConeGeometry(0.66, 1.1, 36, 1, true), W, { p: [0, 1.5, 0.02] });
    for (let i = 0; i < 13; i++) { // Halsfedern
      const a = (i / 13) * Math.PI * 2;
      b.dazu(kugel(0.2, 12), i % 2 ? 0xf6ecd9 : 0xe2d3b8,
        { p: [Math.sin(a) * 0.52, 1.36, Math.cos(a) * 0.5], s: [0.8, 1.4, 0.45], r: [0.35 * Math.cos(a), a, 0] });
    }
    kopf.position.y = 2.05;
    k.dazu(kugel(0.6, 36), W, { s: [1, 1, 0.98] });
    for (const [x, y, r] of [[-0.02, 0.66, 0.2], [0.0, 0.76, 0.22], [0.02, 0.62, 0.19]]) k.dazu(kugel(r, 18), ROT,
      { p: [x, y, 0.3 - (y === 0.76 ? 0.28 : y === 0.62 ? 0.54 : 0)], s: [0.55, 1.15, 1] });
    for (const s of [-1, 1]) {
      k.dazu(kugel(0.13, 14), ROT, { p: [s * 0.09, -0.36, 0.62], s: [0.8, 1.45, 0.6] });
      k.dazu(kugel(0.14, 14), 0xf0a08c, { p: [s * 0.4, -0.12, 0.44], s: [1, 0.7, 0.35], r: [0, s * 0.7, 0] });
    }
    netz(b, leib);
    netz(k, kopf);
    // Schnabel aus zwei Hälften, geht als Mund auf
    const halb = (oben) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.46, 24, 1, false, 0, Math.PI), stoff(oben ? 0xf0a62c : 0xd98a1e)), g = new THREE.Group();
      m.rotation.set(Math.PI / 2, oben ? -Math.PI / 2 : Math.PI / 2, 0, "XYZ");
      m.position.z = 0.2;
      m.material.side = THREE.DoubleSide;
      m.castShadow = true;
      g.position.set(0, -0.06, 0.52);
      g.add(m);
      kopf.add(g);
      return g;
    };
    const oben = halb(true), unten = halb(false);
    const schlund = new THREE.Mesh(kugel(0.15, 14), matt(0x7a1f28));
    schlund.position.set(0, -0.06, 0.54);
    kopf.add(schlund);
    return { hoehe: 2.95, augen: [[-0.26, 0.14, 0.47, 0.16, -0.35], [0.26, 0.14, 0.47, 0.16, 0.35]], mund: [-0.06, 0.6, 0.2], lid: 0xf1d9bd,
      schnabel(auf) { oben.rotation.x = -auf * 0.55; unten.rotation.x = auf * 0.6; schlund.visible = auf > 0.1; },
      arme: { x: 0.88, y: 1.25, l: 0.6, d: 0.22, f: 0xf4ead8, p: 0xf4ead8, fluegel: true } };
  },
  yeti({ leib, kopf, netz }) {
    const F = haut(0x9fc3da, 0xdfeef6, 0.05), b = new Bau(), k = new Bau(),
      zotte = (z, x, y, zz, r, l, dreh, f) => z.dazu(new THREE.ConeGeometry(r, l, 9), f, { p: [x, y, zz], r: dreh }),
      locke = (z, x, y, zz, a, r, l, f) => { // hängende Strähne, oben rund, unten spitz
        const g = new THREE.SphereGeometry(r, 12, 10), q = g.attributes.position;
        for (let i = 0; i < q.count; i++) {
          const t = Math.max(0, -q.getY(i) / r);
          q.setXYZ(i, q.getX(i) * (1 - t * 0.55), q.getY(i) * (q.getY(i) < 0 ? l / r - 0.4 : 1), q.getZ(i) * (1 - t * 0.55) * 0.6);
        }
        g.computeVertexNormals();
        z.dazu(g, f, { p: [x, y, zz], r: [0, a, 0] });
      };
    b.dazu(kugel(1.0, 40), F, { p: [0, 0.8, 0], s: [1.12, 1.08, 0.92] });
    for (let r = 0; r < 6; r++) for (let i = 0; i < 26; i++) { // Zottelfell
      const a = ((i + r * 0.5) / 26) * Math.PI * 2, y = 1.62 - r * 0.24, q = Math.sqrt(Math.max(0.1, 1 - ((y - 0.8) / 1.08) ** 2));
      locke(b, Math.sin(a) * q * 1.07, y - 0.13, Math.cos(a) * q * 0.88, a, 0.17, 0.5, r % 2 ? 0xb4d6ee : 0xdcf0fd);
    }
    kopf.position.y = 2.1;
    k.dazu(kugel(0.92, 44), F, { s: [1.08, 0.95, 0.92] });
    k.dazu(kugel(0.66, 36), 0x7fa9c4, { p: [0, -0.06, 0.4], s: [1.06, 0.86, 0.78] });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) { // Mähne ums Gesicht
      const a = ((i + r * 0.5) / 24) * Math.PI * 2, w = 0.78 + r * 0.16;
      zotte(k, Math.sin(a) * w, Math.cos(a) * w * 0.86, 0.42 - r * 0.24, 0.16, 0.52, [0.5 * Math.cos(a), -0.2 * Math.sin(a), -a],
        (i + r) % 2 ? 0xe4f4fe : 0xbcdbf0);
    }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9 + r * 4; i++) { // Schopf: beim Schlafen sieht man ihn von oben
      const n = 9 + r * 4, a = ((i + r * 0.5) / n) * Math.PI * 2, hoch = 1.42 - r * 0.32, q = Math.cos(hoch);
      if (Math.cos(a) * q > 0.62) continue; // das Gesicht bleibt frei
      locke(k, Math.sin(a) * q * 0.96, Math.sin(hoch) * 0.87 - 0.05, Math.cos(a) * q * 0.82 - 0.05, a, 0.2, 0.5, r % 2 ? 0xbcdbf0 : 0xe4f4fe);
    }
    for (const s of [-1, 1]) {
      k.dazu(new THREE.ConeGeometry(0.17, 0.52, 18), 0xe8c98c, { p: [s * 0.56, 0.98, 0.05], r: [0, 0, -s * 0.42], oben: 0x9b7440 });
      k.kasten(0.12, 0.17, 0.06, 0xfffdf3, { p: [s * 0.18, -0.26, 0.9], r: [-0.1, 0, 0] });
      k.dazu(kugel(0.13, 14), 0xc99bb4, { p: [s * 0.45, -0.18, 0.78], s: [1, 0.7, 0.35], r: [0, s * 0.6, 0] });
    }
    k.dazu(kugel(0.12, 16), 0x3b5d78, { p: [0, 0.02, 0.93], s: [1.3, 0.8, 0.7] });
    netz(b, leib);
    netz(k, kopf);
    return { hoehe: 3.35, augen: [[-0.27, 0.2, 0.8, 0.175, -0.12], [0.27, 0.2, 0.8, 0.175, 0.12]], mund: [-0.26, 0.9, 0.26], lid: 0x6f9ab6,
      arme: { x: 0.95, y: 1.35, l: 0.72, d: 0.23, f: 0xcbe4f4, p: 0x6f9fc0 } };
  },
  drache({ leib, kopf, netz }) {
    const L = haut(0x6b4a97, 0xa07cc9, 0.05), GELB = 0xf3d27c, ORA = 0xec8a3a, b = new Bau(), k = new Bau();
    b.dazu(kugel(0.92, 44), mitFleck(L, GELB, 0, -0.1, 0.52, 0.95), { p: [0, 0.8, 0], s: [1.05, 1.12, 0.92] });
    for (let i = 0; i < 4; i++) b.dazu(new THREE.TorusGeometry(0.46, 0.022, 6, 24, 1.6), 0xd9ab4c,
      { p: [0, 0.5 + i * 0.26, 0.42], r: [1.571, 0, 0.77], s: [1, 1, 1] });
    for (const s of [-1, 1]) { // Flügel mit Fingern
      const o = [s * 0.7, 1.35, -0.45], spitzen = [[s * 1.6, 2.35, -0.85], [s * 1.95, 1.6, -0.85], [s * 1.55, 0.95, -0.7]];
      const d = [];
      for (let i = 0; i < 2; i++) {
        const m = [(spitzen[i][0] + spitzen[i + 1][0]) / 2 - s * 0.22, (spitzen[i][1] + spitzen[i + 1][1]) / 2, -0.78];
        d.push([o, spitzen[i], m], [o, m, spitzen[i + 1]], [o, m, spitzen[i]], [o, spitzen[i + 1], m]);
      }
      b.dreiecke(d, ORA);
      for (const p of spitzen) b.stange(o, p, 0.05, 0x6b4a97, { r2: 0.02 });
    }
    kopf.position.y = 2.06;
    k.dazu(kugel(0.8, 44), L, { s: [1.05, 0.96, 0.95] });
    k.dazu(kugel(0.5, 32), haut(0x8a66b6, 0xb08fd4, 0.04), { p: [0, -0.18, 0.62], s: [1.12, 0.72, 0.98] });
    for (const s of [-1, 1]) {
      k.dazu(new THREE.TorusGeometry(0.075, 0.035, 8, 18), 0x5a3c82, { p: [s * 0.2, 0.05, 1.06], r: [-0.4, s * 0.2, 0] });
      k.dazu(new THREE.ConeGeometry(0.15, 0.6, 18), GELB, { p: [s * 0.46, 0.92, -0.08], r: [-0.3, 0, -s * 0.32], oben: 0xfff1c4 });
      k.dazu(new THREE.ConeGeometry(0.24, 0.52, 4), ORA, { p: [s * 0.98, 0.16, -0.1], r: [0, 0, -s * 1.35], s: [1, 1, 0.35] });
      k.dazu(kugel(0.14, 14), 0xe98fae, { p: [s * 0.56, -0.14, 0.56], s: [1, 0.7, 0.35], r: [0, s * 0.7, 0] });
      k.dazu(new THREE.ConeGeometry(0.05, 0.13, 10), 0xfffdf3, { p: [s * 0.3, -0.4, 0.98], r: [Math.PI, 0, 0] });
    }
    for (const [y, z, r] of [[0.78, 0.34, 0.15], [0.86, 0.02, 0.19], [0.74, -0.34, 0.2], [0.42, -0.66, 0.2]]) {
      const a = Math.atan2(z, y);
      k.dazu(new THREE.ConeGeometry(r, r * 2.1, 14), ORA, { p: [0, y * 1.02, z * 1.02], r: [a, 0, 0], s: [0.45, 1, 1] });
    }
    netz(b, leib);
    netz(k, kopf);
    return { hoehe: 3.35, augen: [[-0.32, 0.28, 0.64, 0.19, -0.16], [0.32, 0.28, 0.64, 0.19, 0.16]], mund: [-0.32, 1.04, 0.3], lid: 0x7d59a9,
      arme: { x: 0.8, y: 1.25, l: 0.62, d: 0.15, f: 0x8a66b6, p: 0xa07cc9 } };
  },
};
export const ARTEN = Object.keys(PLAN);

const RUSS = new THREE.Color(0x3b3432), GLUT = new THREE.Color(0xff7a62), WEISS = new THREE.Color(0xffffff);
/** Haltung je Laune: Kopf neigt sich vor, Arme hoch, Augen offen, Augen weit, zittert, dicker Bauch */
const HALTUNG = {
  warten: { neig: 0.02, hoch: 0, offen: 1, weit: 0, zitter: 0, mund: "froh" },
  schaut: { neig: 0.1, hoch: 0, offen: 1, weit: 0.15, zitter: 0, mund: "froh" },
  isst: { neig: 0.5, hoch: 0, offen: 0.45, weit: 0, zitter: 0, mund: "auf" },
  froh: { neig: -0.1, hoch: 1, offen: 1, weit: 0, zitter: 0, mund: "weit", lacht: true },
  satt: { neig: 0, hoch: 0, offen: 1, weit: 0, zitter: 0, mund: "froh", lacht: true },
  heiss: { neig: -0.08, hoch: 0.15, offen: 1, weit: 1, zitter: 1, mund: "flach" },
  feuer: { neig: -0.22, hoch: 0.6, offen: 1, weit: 1, zitter: 0.6, mund: "weit" },
  russ: { neig: 0.05, hoch: 0, offen: 1, weit: 0.9, zitter: 0, mund: "auf" },
  muede: { neig: 0.12, hoch: 0, offen: 0.5, weit: 0, zitter: 0, mund: "auf" },
  hungrig: { neig: 0.2, hoch: 0, offen: 0.92, weit: 0.3, zitter: 0, mund: "traurig" },
  voll: { neig: -0.06, hoch: 0, offen: 0.5, weit: 0, zitter: 0, mund: "flach", dick: 1 },
  schlaeft: { neig: 0.5, hoch: 0, offen: 0, weit: 0, zitter: 0, mund: "flach" },
};

export function baueGast(art) {
  const g = new THREE.Group(), leib = new THREE.Group(), kopf = new THREE.Group(), stoffe = [];
  const eigen = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  stoffe.push({ m: eigen, f: new THREE.Color(1, 1, 1) });
  const stoff = (farbe) => {
      const m = matt(farbe, 0.8);
      stoffe.push({ m, f: new THREE.Color(farbe) });
      return m;
    },
    netz = (bau, eltern) => {
      const m = bau.netz();
      m.material = eigen;
      eltern.add(m);
      return m;
    };
  const p = PLAN[art]({ leib, kopf, netz, stoff });
  leib.add(kopf);
  g.add(leib);
  const augen = p.augen.map(([x, y, z, r, dreh], i) => auge(p.an?.[i] ?? kopf, x, y, z, r, p.lid, stoff, dreh)),
    m = p.schnabel ? null : mund(kopf, ...p.mund),
    q = p.arme, arme = q ? [-1, 1].map((s) => arm(leib, s * q.x, q.y, 0.15, q.l, q.d, q.f, q.p, stoff, q.fluegel)) : [],
    speie = new THREE.Object3D();
  speie.position.set(0, p.mund[0], p.mund[1] + 0.15);
  kopf.add(speie);

  const ist = { neig: 0, hoch: 0, offen: 1, weit: 0, zitter: 0, dick: 0, rot: 0, russ: 0, bx: 0, by: 0 };
  let dicker = 0; // Bauch wächst beim Essen
  let laune = "warten", ziel = HALTUNG.warten, rot = 0, russ = 0, bx = 0, by = 0, blinz = 1 + Math.random() * 3, hupf = Math.random() * 6;
  const setzeMund = (art2) => (m ? m.form(art2) : p.schnabel({ froh: 0, flach: 0.05, traurig: 0.12, auf: 0.5, weit: 1 }[art2]));
  setzeMund("froh");
  return {
    g, leib, kopf, speie, hoehe: p.hoehe, art,
    get laune() { return laune; },
    setze(neu) {
      laune = neu;
      ziel = HALTUNG[neu];
      setzeMund(ziel.mund);
    },
    /** 0 bis 1: Kopf läuft rot an, Ruß im Gesicht */
    faerbe(r, s = russ) { rot = r; russ = s; },
    /** 0 bis 1: So rund ist der Bauch schon. In der Laune "voll" ist er ganz rund */
    bauch(d) { dicker = d; },
    blick(x, y) { bx = x; by = y; },
    bild(dt, t) {
      const k = Math.min(1, dt * 10);
      for (const n of ["neig", "hoch", "offen", "weit", "zitter"]) ist[n] += (ziel[n] - ist[n]) * k;
      ist.rot += (rot - ist.rot) * Math.min(1, dt * 5);
      ist.russ += (russ - ist.russ) * Math.min(1, dt * 14);
      ist.bx += (bx - ist.bx) * k;
      ist.by += (by - ist.by) * k;
      const atmen = Math.sin(t * (laune === "schlaeft" ? 1.5 : 2.1) + hupf), z = ist.zitter * Math.sin(t * 60) * 0.035;
      ist.dick += ((ziel.dick ?? dicker) - ist.dick) * Math.min(1, dt * 7);
      const rund = 1 + ist.dick * 0.32;
      leib.scale.set((1 + atmen * 0.008) * rund, 1 + atmen * (laune === "schlaeft" ? 0.03 : 0.012), (1 + atmen * 0.01) * (1 + ist.dick * 0.3));
      kopf.scale.set(1 / rund, 1, 1 / (1 + ist.dick * 0.3)); // nur der Bauch, nicht der Kopf
      leib.position.set(z, laune === "froh" ? Math.abs(Math.sin(t * 7)) * 0.42 : 0, 0);
      kopf.rotation.set(ist.neig + atmen * 0.012, z, Math.sin(t * 0.9 + hupf) * 0.035 + (laune === "froh" ? Math.sin(t * 7) * 0.12 : 0));
      const w = Math.sin(t * 13) * ist.hoch * 0.2;
      arme.forEach((a, i) => {
        const s = i ? 1 : -1;
        a.rotation.set(misch(-1.0, -0.5, ist.hoch), 0, s * misch(0.12, 2.35, ist.hoch) + w);
      });
      p.stiele?.forEach((st, i) => {
        const s = i ? 1 : -1;
        st.rotation.set(laune === "schlaeft" ? 0.9 : Math.sin(t * 1.4 + i) * 0.06, 0,
          -s * (0.24 + ist.weit * 0.18) + Math.sin(t * 1.1 + i * 2) * 0.05);
      });
      if (t > blinz) blinz = t + 2 + Math.random() * 3.5;
      const lid = laune === "schlaeft" || laune === "muede" ? 1 : Math.min(1, Math.abs(blinz - t - 0.08) / 0.08);
      for (const a of augen) a.setze(Math.min(ist.offen, lid), ist.weit, !!ziel.lacht, ist.bx, ist.by);
      for (const x of stoffe) {
        x.m.color.copy(WEISS).lerp(GLUT, ist.rot).multiply(x.f).lerp(RUSS, ist.russ * 0.82);
        x.m.emissive.setRGB(ist.rot * 0.34, ist.rot * 0.02, 0);
      }
    },
  };
}
