// Figuren und Kulisse der Sommernacht: Würmchen, Falter, Igel, Eule, Pfosten, Glas, Wald. Vorne ist +z, oben +y.
import * as THREE from "three";
import { Bau, stoff, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

const PI = Math.PI;
export const FARBE = { gelb: 0xffd24d, blau: 0x8cc9ff, faden: 0xffefb8 };

let schein;
/** weicher runder Lichtfleck, wird addiert */
export function lichtfleck() {
  schein ??= leinwand(128, 128, (g, b) => {
    const v = g.createRadialGradient(b / 2, b / 2, 0, b / 2, b / 2, b / 2);
    v.addColorStop(0, "rgba(255,255,255,1)");
    v.addColorStop(0.25, "rgba(255,255,255,.42)");
    v.addColorStop(0.6, "rgba(255,255,255,.1)");
    v.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = v;
    g.fillRect(0, 0, b, b);
  });
  return schein;
}
const leuchte = (farbe, deck = 1) =>
  new THREE.MeshBasicMaterial({ map: lichtfleck(), color: farbe, transparent: true, opacity: deck, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false });
/** Lichtfleck, der flach auf dem Boden liegt */
export function bodenlicht(farbe, r, deck) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), leuchte(farbe, deck));
  m.rotation.x = -PI / 2;
  return m;
}
export function funkel(farbe, r, deck) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: lichtfleck(), color: farbe, transparent: true, opacity: deck, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false }),
  );
  s.scale.setScalar(2 * r);
  return s;
}

/** Zwei große Augen mit Glanzpunkt; zu: geschlossene Bögen */
function augen(b, { y, z, x, r, zu = false, iris }) {
  for (const s of [-1, 1]) {
    if (zu) {
      b.ring(r * 0.75, r * 0.17, 0x2a1b14, { p: [s * x, y + r * 0.35, z], r: [0.15, s * 0.25, PI], bogen: PI, n: 10, m: 5 });
      continue;
    }
    b.kugel(r, 0xffffff, { p: [s * x, y, z], n: 14, m: 10 });
    if (iris) b.kugel(r * 0.86, iris, { p: [s * x, y, z + r * 0.24], n: 14, m: 10 });
    b.kugel(r * 0.6, 0x1c1410, { p: [s * x * 0.96, y, z + r * (iris ? 0.57 : 0.5)], n: 12, m: 8 });
    b.kugel(r * 0.2, 0xffffff, { p: [s * x * 0.96 - r * 0.2, y + r * 0.26, z + r * (iris ? 1.08 : 1)], n: 8, m: 6 });
  }
}

const teile = {};
const einmal = (name, tu) => (teile[name] ??= tu());

/** Glühwürmchen (art 0) oder Leuchtfalter (art 1), etwa 0,7 hoch, Mitte im Ursprung */
export function tierchen(art) {
  const g = new THREE.Group(),
    leib = new THREE.Group(),
    farbe = art ? FARBE.blau : FARBE.gelb;
  const kopf = new THREE.Mesh(
    einmal("kopf" + art, () => {
      const b = new Bau();
      if (art) {
        b.kugel(0.085, 0x34466b, { p: [0, 0.04, 0.02], s: [1, 1.9, 1] });
        b.kugel(0.115, 0x46608f, { p: [0, 0.17, 0.05] });
        augen(b, { y: 0.18, z: 0.12, x: 0.055, r: 0.05 });
      } else {
        b.kugel(0.17, 0x5a3324, { p: [0, 0.15, 0.03], s: [1.08, 0.94, 0.95], oben: 0x7a4a30 });
        b.kugel(0.135, 0x6b3d2a, { p: [0, 0.02, -0.02], s: [1.1, 0.7, 1] });
        augen(b, { y: 0.16, z: 0.13, x: 0.078, r: 0.07 });
        for (const s of [-1, 1]) b.kugel(0.028, 0xe58a6a, { p: [s * 0.13, 0.085, 0.15], s: [1, 0.7, 0.5], n: 8, m: 6 });
        b.ring(0.035, 0.009, 0x2a1410, { p: [0, 0.095, 0.185], r: [0, 0, PI], bogen: PI, n: 8, m: 5 });
      }
      for (const s of [-1, 1]) {
        const y = art ? 0.26 : 0.29;
        b.stange([s * 0.04, y, 0.03], [s * 0.12, y + 0.13, 0.05], 0.011, art ? 0x46608f : 0x5a3324, { n: 5 });
        b.kugel(0.03, farbe, { p: [s * 0.12, y + 0.14, 0.05], n: 8, m: 6 });
      }
      return b.netz({ empfang: false }).geometry;
    }),
    stoff,
  );
  leib.add(kopf);
  const licht = einmal("licht" + art, () => new THREE.MeshStandardMaterial({ color: art ? 0x5fb0ff : 0xffb21f, emissive: art ? 0x4a9cf5 : 0xff9d0a,
    emissiveIntensity: art ? 0.55 : 0.75, roughness: 0.5, side: THREE.DoubleSide }));
  const fluegel = [];
  if (art) {
    // Falter: vier runde Flügel, sie sind das Licht
    const form = einmal("falter", () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0.02);
      s.bezierCurveTo(0.12, 0.34, 0.42, 0.36, 0.38, 0.12);
      s.bezierCurveTo(0.36, 0.0, 0.2, -0.03, 0.13, -0.04);
      s.bezierCurveTo(0.34, -0.08, 0.3, -0.33, 0.16, -0.27);
      s.bezierCurveTo(0.06, -0.23, 0.02, -0.12, 0, 0.02);
      return new THREE.ShapeGeometry(s, 8);
    });
    const punkt = einmal("falterpunkt", () => new THREE.MeshBasicMaterial({ color: 0xeaf6ff, toneMapped: false, side: THREE.DoubleSide }));
    for (const s of [-1, 1]) {
      const f = new THREE.Group(),
        m = new THREE.Mesh(form, licht),
        p = new THREE.Mesh(einmal("punktform", () => new THREE.CircleGeometry(0.055, 14)), punkt);
      m.scale.x = s;
      p.position.set(s * 0.26, 0.17, 0.012);
      f.add(m, p);
      f.position.set(s * 0.03, 0.04, -0.03);
      leib.add(f);
      fluegel.push([f, s]);
    }
  } else {
    const bauch = new THREE.Mesh(einmal("bauch", () => new THREE.SphereGeometry(0.19, 20, 14)), licht);
    bauch.position.set(0, -0.12, 0);
    bauch.scale.set(1, 1.12, 0.95);
    leib.add(bauch);
    const ringe = einmal("ringe", () => {
      const b = new Bau();
      for (const [y, r] of [[-0.07, 0.185], [-0.17, 0.182]]) b.ring(r, 0.011, 0xe29a1e, { p: [0, y, 0], r: [PI / 2, 0, 0], n: 22, m: 5 });
      return b.netz().geometry;
    });
    leib.add(new THREE.Mesh(ringe, stoff));
    const glas = einmal("fluegelstoff",
      () => new THREE.MeshBasicMaterial({ color: 0xeef8ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    for (const s of [-1, 1]) {
      const f = new THREE.Group(),
        m = new THREE.Mesh(einmal("fluegel", () => new THREE.CircleGeometry(0.15, 16)), glas);
      m.scale.set(1.25, 0.62, 1);
      m.position.set(s * 0.17, 0, 0);
      f.add(m);
      f.position.set(s * 0.1, 0.06, -0.1);
      f.rotation.z = s * 0.45;
      leib.add(f);
      fluegel.push([f, s]);
    }
  }
  const hof = funkel(art ? 0x5fa8ff : 0xffb640, 0.85, 0.6);
  hof.position.z = -0.2;
  g.add(leib, hof);
  return {
    gruppe: g,
    leib,
    hof,
    /** Flattern und Atmen. t: Zeit, wild: 0 bis 1 */
    lebe(t, wild = 0) {
      const schlag = Math.sin(t * (art ? 7 + wild * 16 : 26)) * (art ? 0.5 : 0.35);
      for (const [f, s] of fluegel) f.rotation.y = s * (art ? -0.25 + schlag : schlag);
      hof.material.opacity = 0.58 + 0.12 * Math.sin(t * 1.7);
    },
    weg() {
      g.removeFromParent();
      hof.material.dispose();
    },
  };
}

const STACHEL = [0x5d4030, 0x7a5540];
function stacheln(b, n, passt, mitte, r, lang) {
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, w = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(w) * q, y, Math.sin(w) * q);
    if (!passt(d)) continue;
    const ort = d.clone().multiply(new THREE.Vector3(...r)).add(new THREE.Vector3(...mitte)),
      geo = new THREE.ConeGeometry(0.037, lang, 4, 1, true);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0),
      d.clone().add(new THREE.Vector3(0, 0.25, -0.35)).normalize()));
    geo.translate(ort.x, ort.y, ort.z);
    b.dazu(geo, STACHEL[i % 2], { oben: 0xd9bd97 });
  }
}
/** Igel, steht auf dem Boden, etwa 0,8 breit. zeige("schlaf" | "wach" | "kugel") */
export function igel() {
  const g = new THREE.Group(),
    leib = (zu) => {
      const b = new Bau();
      b.kugel(0.33, 0x6b4a38, { p: [0, 0.25, -0.06], s: [1.06, 0.82, 1.02] });
      b.kugel(0.225, 0xe9c79c, { p: [0, 0.2, 0.2], s: [1.12, 0.92, 0.85] }); // Gesicht
      b.kugel(0.1, 0xe9c79c, { p: [0, 0.155, 0.39], s: [0.95, 0.8, 1.15] });
      b.kugel(0.05, 0x241a18, { p: [0, 0.185, 0.5], n: 12, m: 8 });
      b.kugel(0.015, 0xffffff, { p: [-0.015, 0.21, 0.535], n: 6, m: 5 });
      for (const s of [-1, 1]) {
        b.kugel(0.07, 0xc08e68, { p: [s * 0.185, 0.36, 0.2], s: [1, 1, 0.6], n: 12, m: 8 });
        b.kugel(0.04, 0xe8a58c, { p: [s * 0.185, 0.36, 0.235], s: [1, 1, 0.5], n: 10, m: 6 });
        b.kugel(0.045, 0xf0a088, { p: [s * 0.155, 0.16, 0.33], s: [1, 0.7, 0.5], n: 10, m: 6 });
        b.kugel(0.075, 0xc99a72, { p: [s * 0.17, 0.04, 0.2], s: [0.9, 0.6, 1.3], n: 10, m: 6 });
      }
      augen(b, { y: zu ? 0.25 : 0.265, z: zu ? 0.372 : 0.335, x: 0.095, r: 0.058, zu });
      stacheln(b, 170, (d) => d.y > -0.35 && d.z < 0.32 + d.y * 0.12, [0, 0.25, -0.06], [0.33, 0.27, 0.32], 0.17);
      return b.netz().geometry;
    };
  const formen = {
    schlaf: einmal("igelschlaf", () => leib(true)),
    wach: einmal("igelwach", () => leib(false)),
    kugel: einmal("igelkugel", () => {
      const b = new Bau();
      b.kugel(0.27, 0x6b4a38, { p: [0, 0, 0] });
      stacheln(b, 130, () => true, [0, 0, 0], [0.26, 0.26, 0.26], 0.17);
      return b.netz().geometry;
    }),
  };
  const m = new THREE.Mesh(formen.schlaf, stoff);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return {
    gruppe: g,
    leib: m,
    zeige(form) {
      m.geometry = formen[form];
      m.position.y = form === "kugel" ? 0.36 : 0;
    },
  };
}

/** Das kleine „z“ über einem schlafenden Igel */
export function schnarch() {
  const t = einmal("zett", () =>
    leinwand(64, 64, (g) => {
      g.fillStyle = "#dfe9ff";
      g.font = '700 54px "Jost"';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("z", 32, 30);
    }),
  );
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }));
}

/** Pfosten mit Laterne an der Spitze, Fuß im Ursprung */
export function pfosten() {
  const g = new THREE.Group(),
    m = new THREE.Mesh(
      einmal("pfosten", () => {
        const b = new Bau();
        b.rolle(0.05, 0.062, 0.5, 0xc79a66, { p: [0, 0.25, 0], oben: 0xf0d6a6, n: 12 });
        b.ring(0.056, 0.016, 0x8a5a34, { p: [0, 0.4, 0], r: [PI / 2, 0, 0], n: 16 });
        b.ring(0.12, 0.035, 0x6d5138, { p: [0, 0.01, 0], r: [PI / 2, 0, 0], n: 18, s: [1, 1, 0.8] });
        return b.netz().geometry;
      }),
      stoff,
    ),
    lampe = new THREE.Mesh(einmal("lampe", () => new THREE.SphereGeometry(0.085, 16, 12)),
      einmal("lampenstoff", () => new THREE.MeshBasicMaterial({ color: 0xfff3c9, toneMapped: false }))),
    hof = funkel(FARBE.faden, 0.3, 0.55);
  m.castShadow = true;
  lampe.position.y = 0.55;
  hof.position.y = 0.55;
  g.add(m, lampe, hof);
  return g;
}

/** Eule auf ihrem Baumstumpf. kopf dreht sich, lider blinzeln, fluegel heben sich */
export function eule() {
  const g = new THREE.Group(),
    b = new Bau();
  b.rolle(0.62, 0.74, 0.55, 0x4c3a33, { p: [0, 0.27, 0], n: 18, oben: 0x6d5344 });
  b.rolle(0.55, 0.6, 0.05, 0xc7a27a, { p: [0, 0.57, 0], n: 18 });
  b.ring(0.34, 0.018, 0x9c7a58, { p: [0, 0.6, 0], r: [PI / 2, 0, 0] }).ring(0.17, 0.016, 0x9c7a58, { p: [0, 0.6, 0], r: [PI / 2, 0, 0] });
  for (const [x, z, r] of [[-0.6, 0.42, 0.16], [0.66, 0.3, 0.2], [0.3, 0.68, 0.13]]) b.kugel(r, 0x35614f, { p: [x, 0.05, z], s: [1, 0.6, 1] });
  g.add(b.netz());
  const vogel = new THREE.Group();
  vogel.position.y = 0.58;
  const l = new Bau();
  l.kugel(0.4, 0x7b6796, { p: [0, 0.42, 0], s: [1, 1.12, 0.92], n: 24, m: 18 });
  l.kugel(0.31, 0xe6d6e8, { p: [0, 0.36, 0.14], s: [0.98, 1.08, 0.82], n: 20, m: 14 });
  for (const [x, y] of [[-0.1, 0.45], [0.1, 0.45], [0, 0.35], [-0.16, 0.33], [0.16, 0.33], [-0.08, 0.24], [0.08, 0.24]])
    l.ring(0.045, 0.013, 0xa58db5, { p: [x, y, 0.36 - Math.abs(x) * 0.35 - Math.abs(y - 0.36) * 0.22], r: [0.1, x * 1.6, PI], bogen: PI, n: 8,
      m: 5 });
  for (const s of [-1, 1]) for (const d of [-0.06, 0, 0.06]) l.kugel(0.04, 0xe9a23b, { p: [s * 0.14 + d, 0.02, 0.32], s: [0.8, 0.7, 1.4], n: 8,
    m: 6 });
  vogel.add(l.netz());
  const kopf = new THREE.Group();
  kopf.position.set(0, 0.88, 0.02);
  const k = new Bau();
  k.kugel(0.37, 0x86719f, { p: [0, 0.04, 0], s: [1.12, 0.88, 0.94], n: 24, m: 18 });
  for (const s of [-1, 1]) {
    k.kugel(0.2, 0xf3e8f0, { p: [s * 0.16, 0.05, 0.21], s: [1, 1, 0.62], n: 20, m: 14 });
    k.dazu(new THREE.ConeGeometry(0.09, 0.26, 10), 0x6a5687, { p: [s * 0.28, 0.35, 0.02], r: [0.1, 0, -s * 0.42] });
  }
  augen(k, { y: 0.06, z: 0.27, x: 0.155, r: 0.125, iris: 0xf0a93a });
  k.dazu(new THREE.ConeGeometry(0.055, 0.15, 10), 0xe9a23b, { p: [0, -0.05, 0.39], r: [PI - 0.25, 0, 0] });
  kopf.add(k.netz());
  const lid = new Bau();
  for (const s of [-1, 1]) lid.kugel(0.137, 0xa793bb, { p: [s * 0.155, 0.06, 0.275], n: 16, m: 12, s: [1.02, 1.02, 1.14] });
  const lider = lid.netz();
  lider.visible = false;
  kopf.add(lider);
  vogel.add(kopf);
  const fluegel = [-1, 1].map((s) => {
    const f = new THREE.Group(),
      q = new Bau();
    q.kugel(0.3, 0x65527f, { p: [s * 0.03, -0.25, 0], s: [0.38, 1.05, 0.75], n: 18, m: 12 });
    q.kugel(0.2, 0x574570, { p: [s * 0.05, -0.38, -0.02], s: [0.4, 1, 0.75], n: 14, m: 10 });
    f.add(q.netz());
    f.position.set(s * 0.37, 0.68, 0);
    vogel.add(f);
    return f;
  });
  g.add(vogel);
  return { gruppe: g, vogel, kopf, lider, fluegel };
}

/** Bauchiges Glas, Boden im Ursprung, etwa 2 hoch */
export function glas() {
  const g = new THREE.Group(),
    p = [[0, 0.04], [0.62, 0.04], [0.8, 0.12], [0.88, 0.32], [0.9, 0.9], [0.86, 1.3], [0.7, 1.55], [0.6, 1.64], [0.6, 1.78], [0.66, 1.83],
      [0.66, 1.9], [0.6, 1.93]].map((q) => new THREE.Vector2(...q)),
    form = new THREE.LatheGeometry(new THREE.SplineCurve(p.slice(1, -4)).getPoints(28).concat(p.slice(-4)), 40);
  const s = (seite, deck) => new THREE.MeshStandardMaterial({ color: 0xcfe9f5, transparent: true, opacity: deck, roughness: 0.08, metalness: 0.1,
    side: seite, depthWrite: false, envMapIntensity: 3 });
  const hinten = new THREE.Mesh(form, s(THREE.BackSide, 0.16)),
    vorn = new THREE.Mesh(form, s(THREE.FrontSide, 0.13));
  hinten.renderOrder = 1;
  vorn.renderOrder = 6;
  const b = new Bau();
  b.rolle(0.66, 0.6, 0.06, 0x3f6470, { p: [0, 0.05, 0], n: 36 });
  b.ring(0.635, 0.03, 0xd9eef6, { p: [0, 1.9, 0], r: [PI / 2, 0, 0], n: 40 });
  b.ring(0.615, 0.035, 0xc79a66, { p: [0, 1.7, 0], r: [PI / 2, 0, 0], n: 32 }).ring(0.617, 0.035, 0xb58550,
    { p: [0, 1.75, 0], r: [PI / 2, 0.03, 0], n: 32 });
  b.kugel(0.07, 0xc79a66, { p: [0.1, 1.71, 0.63] }).stange([0.1, 1.7, 0.64], [0.22, 1.42, 0.8], 0.025, 0xc79a66).stange([0.1, 1.7, 0.64],
    [0, 1.45, 0.82], 0.025, 0xb58550);
  const streif = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.75),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false }));
  streif.position.set(-0.55, 0.85, 0.7);
  streif.rotation.y = -0.65;
  streif.renderOrder = 7;
  const stein = new Bau();
  stein.brocken(1.12, 0x2f4a4a, { p: [0, -0.16, 0], s: [1.05, 0.2, 1], fein: 2, beule: 0.12, oben: 0x46655f });
  const fest = b.netz();
  fest.castShadow = true;
  g.add(stein.netz(), hinten, fest, vorn, streif);
  return g;
}

// ---------------------------------------------------------------- Kulisse
function laubbaum(hell) {
  const b = new Bau(),
    f = hell ? [0x1f5a52, 0x2a6e5d, 0x37806a] : [0x194a4b, 0x225c56, 0x2c6d60];
  b.rolle(0.13, 0.24, 1.5, 0x3d3334, { p: [0, 0.75, 0], n: 9 });
  for (const [x, y, z, r, i] of [[0, 2.1, 0, 1, 0], [-0.62, 1.75, 0.25, 0.66, 0], [0.66, 1.85, 0.1, 0.68, 1], [0.1, 2.75, 0.05, 0.72, 1],
    [-0.3, 2.45, 0.5, 0.55, 2], [0.35, 1.7, 0.6, 0.5, 1]])
    b.brocken(r, f[i], { p: [x, y, z], beule: 0.16, oben: f[2] });
  return b.netz();
}
function tanne() {
  const b = new Bau();
  b.rolle(0.1, 0.17, 0.8, 0x3d3334, { p: [0, 0.4, 0], n: 8 });
  for (const [y, r, h] of [[1, 0.95, 1.1], [1.7, 0.76, 1.05], [2.35, 0.55, 0.95], [2.95, 0.34, 0.8]])
    b.dazu(new THREE.ConeGeometry(r, h, 11), 0x16444a, { p: [0, y, 0], oben: 0x2b6a62, flach: true, rausch: 0.15 });
  return b.netz();
}
function farn() {
  const b = new Bau(),
    l = [];
  for (let i = 0; i < 9; i++) {
    const w = (i / 9) * 2 * PI + i * 0.3, c = Math.cos(w), s = Math.sin(w), q = 0.07;
    let v = [0, 0.02, 0];
    for (let k = 1; k <= 4; k++) {
      const r = k * 0.15, h = 0.42 * Math.sin((k / 4) * 2.3), b1 = q * (1 - k / 4.4), p = [c * r, h, s * r];
      l.push([[v[0] - s * b1, v[1], v[2] + c * b1], [p[0] - s * b1, p[1], p[2] + c * b1], [p[0] + s * b1, p[1], p[2] - c * b1]]);
      l.push([[v[0] - s * b1, v[1], v[2] + c * b1], [p[0] + s * b1, p[1], p[2] - c * b1], [v[0] + s * b1, v[1], v[2] - c * b1]]);
      v = p;
    }
  }
  b.dreiecke(l, 0x2a6a58, { oben: 0x4c9a78 });
  return b.netz({ beidseitig: true });
}
function pilz() {
  const b = new Bau();
  for (const [x, z, h, r] of [[0, 0, 0.34, 0.2], [0.24, 0.12, 0.2, 0.13]]) {
    b.rolle(0.035, 0.055, h, 0xe8ddc8, { p: [x, h / 2, z], n: 10 });
    b.dazu(new THREE.SphereGeometry(r, 18, 9, 0, 2 * PI, 0, PI / 2), 0xb5523f, { p: [x, h - 0.02, z], s: [1, 0.75, 1], oben: 0xd9745a });
    for (let i = 0; i < 5; i++) b.kugel(r * 0.15, 0xf6ead6, { p: [x + Math.cos(i * 1.3) * r * 0.6, h + r * 0.52, z + Math.sin(i * 1.3) * r * 0.6],
      s: [1, 0.5, 1], n: 8, m: 6 });
  }
  return b.netz();
}
function gras() {
  const b = new Bau(),
    l = [];
  for (let i = 0; i < 9; i++) {
    const w = i * 2.4, x = Math.cos(w) * 0.13 * (i % 3), z = Math.sin(w) * 0.13 * (i % 3), h = 0.2 + 0.14 * wuerfel();
    l.push([[x - 0.022, 0, z], [x + 0.022, 0, z], [x + Math.cos(w) * 0.11, h, z + Math.sin(w) * 0.09]]);
  }
  b.dreiecke(l, 0x2f6c58, { oben: 0x5fa882 });
  return b.netz({ schatten: false, beidseitig: true });
}
function stein() {
  const b = new Bau();
  b.brocken(0.3, 0x4c6668, { p: [0, 0.1, 0], s: [1.2, 0.7, 1], fein: 2, beule: 0.2, oben: 0x6f8c88 });
  b.brocken(0.16, 0x46605f, { p: [0.38, 0.05, 0.12], s: [1, 0.7, 1], oben: 0x6f8c88 });
  return b.netz();
}
const lose = (saat) => () => (saat = (saat * 16807) % 2147483647) / 2147483647;

/** Wald um die Lichtung. frei(x, y): darf hier etwas stehen, und wie hoch (0 nichts, 1 niedrig, 2 Bäume)? ort: Gitter → Welt */
export function kulisse(ort, frei, [x0, x1, y0, y1], n = 1) {
  const g = new THREE.Group(),
    z = lose(4711),
    o = new THREE.Object3D();
  const streue = (vorlage, anzahl, hoehe, abstand, klein, gross) => {
    const da = [];
    for (let i = 0; i < anzahl * 25 && da.length < anzahl; i++) {
      const x = x0 + (x1 - x0) * z(), y = y0 + (y1 - y0) * z();
      if (frei(x, y) < hoehe || da.some((q) => Math.hypot(q[0] - x, q[1] - y) < abstand)) continue;
      da.push([x, y]);
    }
    const m = new THREE.InstancedMesh(vorlage.geometry, vorlage.material, da.length);
    m.castShadow = vorlage.castShadow;
    m.receiveShadow = true;
    m.frustumCulled = false;
    da.forEach(([x, y], i) => {
      o.position.set(...ort(x, y));
      o.rotation.y = z() * 6;
      o.scale.setScalar(klein + (gross - klein) * z());
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    g.add(m);
  };
  streue(laubbaum(true), 34 * n, 2, 1.75, 0.8, 1.25);
  streue(laubbaum(false), 26 * n, 2, 1.7, 0.9, 1.35);
  streue(tanne(), 30 * n, 2, 1.4, 0.8, 1.35);
  streue(farn(), 60 * n, 1, 0.9, 0.8, 1.5);
  streue(pilz(), 14 * n, 1, 2, 0.8, 1.25);
  streue(stein(), 20 * n, 1, 1.6, 0.6, 1.3);
  streue(gras(), 330 * n, 1, 0.22, 0.7, 1.5);
  return g;
}
