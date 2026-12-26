// Alle Dinge der Inselwelt, aus einfachen Körpern gebaut: Ufer, Bewuchs, Schiff, Boote, Kanonen, Figuren, Hai, Kisten und Karten.
import * as THREE from "three";
import { Bau, viereck, wuerfel } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";

const HOLZ = "#a8693a",
  HOLZ_D = "#7a4726",
  HOLZ_H = "#cf9355",
  SAND = "#f0d59a",
  GRAS = "#83bf4a",
  GRAS_D = "#5a9c3c";
export const BLAU = "#2f7fd6",
  ROT = "#df4433",
  CREME = "#fff3d9",
  GOLD = "#f5b52e",
  TINTE = "#3a2a22";
/** Farben der beiden Seiten in Zahlen, Bereichen und Kistenschildern (gleich in spiel.css) */
export const WIR = "#2a6fc7",
  SIE = "#c93c2d";
const PI = Math.PI;

// ---------- Ufer und Inseln ----------
/** Uferlinie: z in Abhängigkeit von x. Vorn unsere Insel, hinten die Pirateninsel. */
export const uferVorn = (x) => {
  const bucht = Math.exp(-(((x - 8.7) / 2.7) ** 4)) * 5; // Haibucht rechts
  return 3.55 + bucht + 0.28 * Math.sin(x * 0.9) + 0.18 * Math.sin(x * 2.3 + 1) + Math.max(0, Math.abs(x) - 13) * 1.3;
};
export const uferHinten = (x) => -4.4 + 0.3 * Math.sin(x * 0.8 + 2) + 0.2 * Math.sin(x * 1.9) - Math.max(0, Math.abs(x + 0.5) - 9.2) ** 1.5 * 1.1;

const _a = new THREE.Color(),
  rauschen = (x, z) =>
    Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.3) * 0.5 + Math.sin(z * 1.3 + x * 0.37 + 2) * 0.35 + Math.sin(x * 2.7 - z * 2.1) * 0.15;
export function insel(ufer, richtung) {
  const b = new Bau(),
    sand = [
      [-1.4, -0.7],
      [0, 0.02],
      [0.35, 0.2],
      [1.4, 0.34],
      [2.3, 0.38],
      [3.0, 0.42],
    ],
    gras = [
      [3.7, 0.62],
      [4.3, 0.68],
      [5, 0.71],
      [5.8, 0.74],
      [6.7, 0.77],
      [7.7, 0.8],
      [9, 0.84],
      [11, 0.88],
      [14, 0.94],
      [19, 1],
      [30, 1],
    ],
    stufen = [...sand, ...gras],
    n = sand.length;
  const xs = [];
  for (let x = -26; x <= 26; x += 0.65) xs.push(x);
  const h = (x, i) =>
    i < 2 ? 0 : i < n ? Math.sin(x * 1.7 + i * 2.1) * 0.04 : Math.sin(x * 1.1 + i * 1.7) * 0.05 + Math.sin(x * 2.9 + i * 2.3) * 0.03;
  const versatz = (x, i) => (i >= n - 1 ? Math.sin(x * 0.7) * 0.5 + Math.sin(x * 1.9 + 1) * 0.22 : 0);
  const punkt = (x, i) => [x, stufen[i][1] + h(x, i), ufer(x) + richtung * (stufen[i][0] + versatz(x, i))];
  const streifen = (von, bis, farbe, rausch) => {
    const t = [];
    for (let i = von; i < bis; i++)
      for (let k = 0; k < xs.length - 1; k++) {
        const A = punkt(xs[k], i),
          B = punkt(xs[k + 1], i),
          C = punkt(xs[k + 1], i + 1),
          D = punkt(xs[k], i + 1);
        t.push(...(richtung > 0 ? viereck(A, D, C, B) : viereck(A, B, C, D)));
      }
    b.dreiecke(t, farbe, { rausch });
  };
  // nasser Sand am Wasser, trockener weiter oben; Wiese mit weichen hellen und dunklen Flecken
  streifen(
    0,
    n - 1,
    (c, x, y, z) =>
      c
        .set("#d9b478")
        .lerp(_a.set("#f6dfa8"), Math.min(1, Math.max(0, y - 0.05) * 4))
        .lerp(_a.set("#e9c680"), 0.3 + 0.3 * rauschen(x * 1.4, z * 1.4)),
    0.05,
  );
  streifen(n - 1, n, "#6aa63c", 0.05);
  streifen(n, stufen.length - 1, (c, x, y, z) => c.set("#6fb03f").lerp(_a.set("#a5d556"), 0.5 + 0.5 * rauschen(x, z)), 0.05);
  return b.netz({ schatten: false });
}
/** Band entlang eines Ufers: Schaum und flaches Wasser */
export function uferband(ufer, richtung, innen, aussen, farbe, deckkraft) {
  const pos = [],
    uv = [],
    idx = [];
  let n = 0;
  for (let x = -26; x <= 26; x += 0.25) {
    const z = ufer(x),
      w = Math.sin(x * 3.1) * 0.06 + Math.sin(x * 7.3) * 0.04;
    pos.push(x, 0, z - richtung * innen, x, 0, z - richtung * (aussen + w));
    uv.push(x, 0, x, 1);
    if (n) {
      const a = n * 2;
      idx.push(a - 2, a - 1, a, a - 1, a + 1, a);
      if (richtung < 0) idx.splice(-6, 6, a - 2, a, a - 1, a - 1, a, a + 1);
    }
    n++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { zeit: { value: 0 }, farbe: { value: new THREE.Color(farbe) }, d: { value: deckkraft }, schaum: { value: deckkraft > 0.6 ? 1 : 0 } },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float zeit,d,schaum; uniform vec3 farbe;
      void main(){ float w=sin(v.x*2.3+zeit*.9)*.12+sin(v.x*5.1-zeit*.7)*.07; float r=.62+w+.12*sin(zeit*1.1+v.x*.4);
      float a=schaum>.5? smoothstep(r+.05,r,v.y)*mix(1.,.55,step(.5,fract(v.x*.7+w))*step(.35,v.y)) : (1.-v.y)*(1.-v.y);
      gl_FragColor=vec4(farbe,a*d);
      #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(g, m);
}

// ---------- Pflanzen, Steine, Kram ----------
export function palme(b, x, z, y, h, neig, dreh) {
  let p = [x, y - 0.2, z];
  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 6,
      q = [x + Math.cos(dreh) * neig * t * t, y + h * t, z + Math.sin(dreh) * neig * t * t];
    b.stange(p, q, 0.17 - 0.012 * i, i % 2 ? "#b07b48" : "#9a683b", { n: 7, r2: 0.13 - 0.012 * i, flach: true });
    p = q;
  }
  for (let k = 0; k < 8; k++) {
    const a = dreh + (k * PI) / 4 + wuerfel(0.25),
      l = h * 0.52 + wuerfel(0.35),
      c = Math.cos(a),
      si = Math.sin(a),
      T = [];
    const reihe = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4,
        w = Math.sin(PI * (0.16 + 0.84 * t)) * 0.36,
        r = l * t,
        yy = p[1] + 0.32 * Math.sin(t * PI * 0.8) - t * t * l * 0.55;
      reihe.push([
        [p[0] + c * r - si * w, yy - 0.12, p[2] + si * r + c * w],
        [p[0] + c * r, yy + 0.05, p[2] + si * r],
        [p[0] + c * r + si * w, yy - 0.12, p[2] + si * r - c * w],
      ]);
    }
    for (let i = 0; i < 4; i++) {
      const A = reihe[i],
        B = reihe[i + 1];
      T.push(...viereck(A[0], B[0], B[1], A[1]), ...viereck(A[1], B[1], B[2], A[2]));
    }
    b.dreiecke(T, k % 2 ? "#4fae4a" : "#69c04d", { rausch: 0.15 });
    b.dreiecke(
      T.map(([a1, b1, c1]) => [a1, c1, b1]),
      "#3f9440",
      {},
    );
  }
  for (let k = 0; k < 3; k++)
    b.kugel(0.13, "#7a4a2a", { p: [p[0] + Math.cos(k * 2.1) * 0.2, p[1] - 0.1, p[2] + Math.sin(k * 2.1) * 0.2], n: 8, m: 6 });
}
export const busch = (b, x, z, y, g, f = GRAS_D) => {
  b.brocken(g, f, { p: [x, y + g * 0.4, z], oben: "#8fce52" });
  b.brocken(g * 0.7, f, { p: [x + g * 0.8, y + g * 0.25, z + g * 0.3], oben: "#9ad658" });
};
export const baum = (b, x, z, y, g) => {
  b.stange([x, y - 0.1, z], [x + 0.1, y + g * 1.1, z], 0.16 * g, HOLZ_D);
  b.brocken(g * 0.85, "#3f8d3f", { p: [x, y + g * 1.7, z], oben: "#7fc64c", fein: 2, beule: 0.2 });
  b.brocken(g * 0.55, "#4a9a42", { p: [x + g * 0.6, y + g * 1.4, z + 0.2], oben: "#8fd052" });
};
export const stein = (b, x, z, y, g) => b.brocken(g, "#8d97a3", { p: [x, y, z], s: [1.2, 0.75, 1], oben: "#c3cad1", r: [0, wuerfel(6), 0] });
export function fass(b, x, z, y, g = 1, liegt = false) {
  const p = [
    [0.26, -0.4],
    [0.33, -0.2],
    [0.36, 0],
    [0.33, 0.2],
    [0.26, 0.4],
    [0, 0.4],
  ].map(([a, c]) => new THREE.Vector2(a * g, c * g));
  const r = liegt ? [PI / 2, 0, 0.6] : [0, 0, 0],
    q = [x, y + (liegt ? 0.32 : 0.4) * g, z];
  b.dazu(new THREE.LatheGeometry(p, 12), "#b9743c", { p: q, r, flach: true, rausch: 0.16 });
  for (const k of [-0.24, 0.24]) {
    const v = new THREE.Vector3(0, k * g, 0).applyEuler(new THREE.Euler(...r));
    b.rolle(0.335 * g, 0.335 * g, 0.06 * g, "#59636e", { p: [q[0] + v.x, q[1] + v.y, q[2] + v.z], r, n: 12 });
  }
}
export function kisteKlein(b, x, z, y, g, dreh = 0, farbe = HOLZ_H) {
  b.kasten(g, g, g, farbe, { p: [x, y + g / 2, z], r: [0, dreh, 0] });
  for (const k of [0.08, 0.92]) b.kasten(g * 1.06, g * 0.14, g * 1.06, HOLZ, { p: [x, y + g * k, z], r: [0, dreh, 0] });
}
export function truhe(b, x, z, y, dreh) {
  const o = (px, py, pz, r = [0, 0, 0]) => {
    const c = Math.cos(dreh),
      s = Math.sin(dreh);
    return { p: [x + px * c + pz * s, y + py, z - px * s + pz * c], r: [r[0], dreh, r[2]] };
  };
  b.kasten(1, 0.5, 0.62, "#9b5a2c", o(0, 0.25, 0));
  b.kasten(1.04, 0.1, 0.66, GOLD, o(0, 0.48, 0));
  b.dazu(new THREE.CylinderGeometry(0.33, 0.33, 1, 12, 1, false, 0, PI), "#a8642f", { p: o(0, 0.62, -0.38).p, r: [PI * 0.28, dreh, PI / 2] });
  for (let i = 0; i < 16; i++)
    b.rolle(0.09, 0.09, 0.035, i % 3 ? GOLD : "#ffd75e", {
      ...o(wuerfel(0.8) - 0.4, 0.52 + wuerfel(0.13), wuerfel(0.4) - 0.2),
      r: [wuerfel(1), 0, wuerfel(1)],
      n: 10,
    });
}
export function kugelberg(b, x, z, y) {
  for (const [a, c, h] of [
    [0, 0, 0],
    [0.4, 0, 0],
    [0.2, 0.34, 0],
    [0.8, 0, 0],
    [0.6, 0.34, 0],
    [0.4, 0.68, 0],
    [0.2, 0.12, 0.3],
    [0.6, 0.12, 0.3],
    [0.4, 0.45, 0.3],
    [0.4, 0.22, 0.6],
  ])
    b.kugel(0.2, "#3d434c", { p: [x + a, y + 0.19 + h, z + c], n: 12, m: 8 });
}
export function fackel(b, x, z, y) {
  b.stange([x, y - 0.1, z], [x, y + 1.3, z], 0.06, HOLZ_D);
  b.rolle(0.14, 0.09, 0.22, "#4a4f57", { p: [x, y + 1.35, z] });
}
export function huette(b, x, z, y) {
  for (const [a, c] of [
    [-1.5, -1],
    [1.5, -1],
    [-1.5, 1],
    [1.5, 1],
  ])
    b.stange([x + a, y - 0.2, z + c], [x + a, y + (c < 0 ? 2.3 : 1.8), z + c], 0.09, HOLZ_D);
  for (let i = 0; i < 9; i++) b.kasten(0.34, 1.9, 0.08, i % 2 ? "#c88a50" : "#b97a42", { p: [x - 1.36 + i * 0.34, y + 1, z - 1] });
  for (let i = 0; i < 8; i++) b.kasten(0.46, 0.09, 2.7, i % 2 ? CREME : ROT, { p: [x - 1.6 + i * 0.46, y + 2.12, z], r: [0.22, 0, 0] });
  b.kasten(2.6, 0.12, 0.7, HOLZ_H, { p: [x, y + 0.85, z + 0.4] });
  for (const a of [-1.1, 1.1]) b.kasten(0.14, 0.85, 0.5, HOLZ, { p: [x + a, y + 0.42, z + 0.4] });
  for (let i = 0; i < 5; i++) b.rolle(0.07, 0.1, 0.3, ["#3aa57a", "#d95b3f", "#4d8fd6"][i % 3], { p: [x - 0.9 + i * 0.42, y + 1.06, z + 0.4], n: 8 });
}
export function streu(b, anzahl, x0, x1, z0, z1, y, ufer, richtung, ohne = []) {
  for (let i = 0; i < anzahl; i++) {
    const x = wuerfel(x1, x0),
      z = wuerfel(z1, z0);
    if (ohne.some(([a, b, c, d]) => Math.abs(x - a) < c && Math.abs(z - b) < d)) continue;
    const innen = richtung * (z - ufer(x));
    if (innen < 0.5) continue;
    const h = innen > 4.3 ? y + 0.3 : y,
      art = Math.floor(wuerfel(5));
    if (innen > 4.3) {
      if (art < 3)
        for (let k = 0; k < 3; k++)
          b.rolle(0, 0.05, 0.35, "#5fa53c", { p: [x + k * 0.09, h + 0.12, z + (k % 2) * 0.08], r: [0, 0, (k - 1) * 0.35], n: 4 });
      else {
        b.rolle(0.015, 0.015, 0.22, "#4c8f36", { p: [x, h + 0.1, z], n: 4 });
        b.kugel(0.075, ["#ff9ac0", "#ffd84d", "#ffffff"][Math.floor(wuerfel(3))], { p: [x, h + 0.24, z], n: 7, m: 5, s: [1, 0.7, 1] });
      }
    } else if (art === 0)
      for (let k = 0; k < 5; k++)
        b.dazu(new THREE.ConeGeometry(0.06, 0.24, 5), "#ff8a5c", {
          p: [x + Math.cos(k * 1.257) * 0.1, h + 0.04, z + Math.sin(k * 1.257) * 0.1],
          r: [0, -k * 1.257, -PI / 2],
        });
    else if (art === 1) b.kugel(0.12, "#ffd9d0", { p: [x, h + 0.03, z], s: [1, 0.5, 0.8], n: 8, m: 6 });
    else b.brocken(wuerfel(0.17, 0.08), "#c9b183", { p: [x, h, z], fein: 0, oben: "#e8d8ae" });
  }
}

const abtaster = new THREE.Raycaster(),
  RUNTER = new THREE.Vector3(0, -1, 0);
const bodenhoehe = (boden, x, z) => (abtaster.set(new THREE.Vector3(x, 9, z), RUNTER), abtaster).intersectObject(boden)[0]?.point.y ?? 0.7;
/** Trampelpfad: heller Streifen, der dem Boden folgt. punkte: [x, z], ausfransend und blass, damit er hinter der Karte ruhig bleibt. */
export function pfad(b, boden, punkte, breite, farbe = "#c9c77a") {
  const k = new THREE.CatmullRomCurve3(punkte.map(([x, z]) => new THREE.Vector3(x, 0, z))),
    n = 60,
    q = 4,
    reihe = [];
  for (let i = 0; i <= n; i++) {
    const p = k.getPoint(i / n),
      t = k.getTangent(i / n),
      w = breite * (0.5 + 0.09 * Math.sin(i * 0.9) + 0.06 * Math.sin(i * 2.3)) * Math.min(1, 0.25 + 6 * Math.min(i / n, 1 - i / n));
    reihe.push(
      Array.from({ length: q + 1 }, (_, j) => {
        const u = (j / q) * 2 - 1,
          x = p.x - t.z * u * w,
          z = p.z + t.x * u * w;
        return [x, bodenhoehe(boden, x, z) + 0.035, z];
      }),
    );
  }
  const l = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) l.push(...viereck(reihe[i][j], reihe[i][j + 1], reihe[i + 1][j + 1], reihe[i + 1][j]));
  b.dreiecke(l, farbe, { rausch: 0.05 });
}
/** Grasbüschel und kleine helle Blumen, einzeln gesetzt: [x, z, größe, blumen] */
export function wiese(b, boden, liste) {
  for (const [x, z, g, blumen] of liste) {
    const y = bodenhoehe(boden, x, z);
    for (let i = 0; i < 5; i++)
      b.rolle(0, 0.05 * g, (0.3 + 0.12 * (i % 2)) * g, "#7fb948", {
        p: [x + (i - 2) * 0.09 * g, y + 0.14 * g, z + (i % 2) * 0.1 * g],
        r: [0, 0, (2 - i) * 0.24],
        n: 4,
      });
    for (let i = 0; i < blumen; i++) {
      const a = i * 2.4 + x,
        r = (0.22 + 0.1 * i) * g,
        u = x + Math.cos(a) * r * 1.4,
        v = z + Math.sin(a) * r;
      b.rolle(0.014, 0.014, 0.2 * g, "#6fa845", { p: [u, y + 0.1 * g, v], n: 4 });
      b.kugel(0.075 * g, i % 3 ? "#f4f2dc" : "#f3e6a0", { p: [u, y + 0.22 * g, v], n: 7, m: 5, s: [1, 0.6, 1] });
    }
  }
}
export function taurolle(b, x, z, y, g = 1) {
  for (let i = 0; i < 4; i++)
    b.ring((0.34 - (i === 3 ? 0.1 : 0)) * g, 0.065 * g, i % 2 ? "#e3cd97" : "#d2b87c", {
      p: [x + (i % 2) * 0.03, y + (0.07 + 0.11 * Math.min(i, 2.4)) * g, z],
      r: [PI / 2, 0, i],
      n: 18,
      m: 6,
    });
  b.stange([x + 0.3 * g, y + 0.06, z], [x + 0.85 * g, y + 0.05, z + 0.25 * g], 0.06 * g, "#d2b87c");
}
export function karteAlt(b, x, z, y, dreh) {
  // Schatzkarte
  const c = Math.cos(dreh),
    s = Math.sin(dreh),
    o = (u, v, h = 0) => ({ p: [x + u * c + v * s, y + h, z - u * s + v * c], r: [0, dreh, 0] });
  b.kasten(1.15, 0.03, 0.8, "#f0dba4", o(0, 0, 0.02));
  b.rolle(0.07, 0.07, 0.86, "#e2c787", { p: o(-0.58, 0, 0.06).p, r: [PI / 2, 0, -dreh] });
  b.rolle(0.07, 0.07, 0.86, "#e2c787", { p: o(0.58, 0, 0.06).p, r: [PI / 2, 0, -dreh] });
  for (let i = 0; i < 6; i++) b.kasten(0.09, 0.02, 0.035, "#8a5a2c", o(-0.4 + i * 0.12, Math.sin(i) * 0.14, 0.04));
  for (const k of [-1, 1]) {
    const q = o(0.36, 0.05, 0.045);
    q.r = [0, dreh + k * 0.8, 0];
    b.kasten(0.24, 0.02, 0.055, ROT, q);
  }
  b.brocken(0.17, "#7cbf4c", { ...o(-0.22, 0.2, 0.035), s: [1, 0.1, 0.7], fein: 1 });
}
export function feuerstelle(b, x, z, y) {
  for (let i = 0; i < 9; i++)
    b.brocken(0.13, "#8d97a3", { p: [x + Math.cos(i * 0.7) * 0.46, y + 0.05, z + Math.sin(i * 0.7) * 0.46], oben: "#c3cad1" });
  for (let i = 0; i < 4; i++)
    b.stange(
      [x + Math.cos(i * 1.57) * 0.32, y + 0.05, z + Math.sin(i * 1.57) * 0.32],
      [x - Math.cos(i * 1.57) * 0.05, y + 0.36, z - Math.sin(i * 1.57) * 0.05],
      0.06,
      HOLZ_D,
    );
}
export function anker(b, x, z, y, dreh, g = 1) {
  const c = Math.cos(dreh),
    s = Math.sin(dreh),
    P = (u, v) => [x + (u * c + v * s) * g, y + 0.08, z + (-u * s + v * c) * g],
    F = "#4d5865";
  b.stange(P(0, -0.7), P(0, 0.55), 0.075 * g, F)
    .stange(P(-0.34, -0.45), P(0.34, -0.45), 0.06 * g, HOLZ_H)
    .ring(0.13 * g, 0.045 * g, F, { p: P(0, -0.82), r: [PI / 2, 0, 0] });
  for (const k of [-1, 1])
    b.stange(P(0, 0.55), P(k * 0.36, 0.36), 0.075 * g, F).stange(P(k * 0.36, 0.36), P(k * 0.5, 0.08), 0.06 * g, F, { r2: 0.02 });
}
/** Kleine Krabbe, läuft seitwärts */
export function krabbe() {
  const g = new THREE.Group(),
    b = new Bau(),
    F = "#f0603c";
  b.kugel(0.2, F, { p: [0, 0.17, 0], s: [1.35, 0.7, 1], oben: "#ff8a5c" });
  for (const s of [-1, 1]) {
    for (const k of [-0.1, 0.02, 0.14]) b.stange([s * 0.18, 0.15, k], [s * 0.42, 0.01, k * 1.7], 0.03, "#d84c2c");
    b.stange([s * 0.2, 0.18, 0.12], [s * 0.36, 0.22, 0.3], 0.04, F)
      .kugel(0.1, F, { p: [s * 0.36, 0.25, 0.36], s: [0.8, 1, 1.1] })
      .stange([s * 0.07, 0.27, 0.12], [s * 0.08, 0.4, 0.15], 0.02, F)
      .kugel(0.05, "#ffffff", { p: [s * 0.08, 0.42, 0.15], n: 8, m: 6 })
      .kugel(0.028, "#241d28", { p: [s * 0.085, 0.43, 0.19], n: 6, m: 5 });
  }
  g.add(b.netz());
  return g;
}
export function fisch() {
  const g = new THREE.Group(),
    b = new Bau();
  b.kugel(0.22, "#ff9f43", { s: [1.7, 0.95, 0.6], oben: "#ffd23e" })
    .dazu(new THREE.ConeGeometry(0.2, 0.3, 4), "#ff7d3b", { p: [-0.46, 0, 0], r: [0, 0, -PI / 2], s: [1, 1, 0.3] })
    .dazu(new THREE.ConeGeometry(0.12, 0.22, 4), "#ff7d3b", { p: [0, 0.24, 0], s: [1, 1, 0.3] });
  for (const s of [-1, 1])
    b.kugel(0.05, "#ffffff", { p: [0.22, 0.05, s * 0.1], n: 8, m: 6 }).kugel(0.028, "#241d28", { p: [0.235, 0.055, s * 0.135], n: 6, m: 5 });
  g.add(b.netz());
  return g;
}
export function falter(farbe) {
  const g = new THREE.Group();
  g.userData.fl = [-1, 1].map((s) => {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(0.13, 7).translate(s * 0.12, 0, 0),
      new THREE.MeshLambertMaterial({ color: farbe, emissive: farbe, emissiveIntensity: 0.25, side: THREE.DoubleSide }),
    );
    m.rotation.x = -PI / 2;
    const q = new THREE.Group();
    q.add(m);
    g.add(q);
    return q;
  });
  return g;
}
/** Flamme: zwei Kegel, die flackern, und ein weicher Schein */
const schein = () =>
  leinwand(64, 64, (c) => {
    const v = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, "#ffd98acc");
    v.addColorStop(0.4, "#ffa53f55");
    v.addColorStop(1, "#ff8a2a00");
    c.fillStyle = v;
    c.fillRect(0, 0, 64, 64);
  });
let scheinTex = null;
export function flamme(g = 1) {
  const f = new THREE.Group();
  [
    ["#ff7a22", 0.17, 0.52],
    ["#ffd23e", 0.1, 0.32],
  ].forEach(([c, r, h], i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color: c }));
    m.position.z = i * 0.07;
    f.add(m);
  });
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: (scheinTex ??= schein()), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  s.scale.setScalar(1.9);
  s.position.y = 0.2;
  f.add(s);
  f.scale.setScalar(g);
  f.userData.g = g;
  return f;
}
// ---------- Boje, Schiff, Boot ----------
export function bojeGeo(farbe) {
  const b = new Bau();
  b.kugel(0.36, farbe, { p: [0, 0.06, 0], s: [1, 0.72, 1], n: 18, m: 10 }) // Schwimmkörper, unten im Wasser
    .rolle(0.365, 0.365, 0.1, CREME, { p: [0, 0.07, 0], n: 18 })
    .rolle(0.15, 0.27, 0.16, CREME, { p: [0, 0.33, 0], n: 14 })
    .rolle(0.035, 0.035, 0.34, "#4a525e", { p: [0, 0.6, 0], n: 8 })
    .kugel(0.12, GOLD, { p: [0, 0.8, 0], n: 12, m: 8 });
  return b.netz();
}
const SCHAEDEL = [
  [0, 0.06, 0.21, 0.19],
  [0, -0.13, 0.12, 0.1],
];
function schaedel(b, x, y, z, g) {
  for (const [a, c, r, h] of SCHAEDEL) b.kugel(1, "#ffffff", { p: [x + a * g, y + c * g, z], s: [r * g, h * g, 0.04], n: 12, m: 8 });
  for (const k of [-1, 1]) {
    b.kugel(1, "#2a2430", { p: [x + k * 0.08 * g, y + 0.05 * g, z + 0.03], s: [0.055 * g, 0.06 * g, 0.03], n: 8, m: 6 });
    b.kasten(0.6 * g, 0.07 * g, 0.03, "#ffffff", { p: [x, y - 0.2 * g, z - 0.02], r: [0, 0, k * 0.5] });
  }
}
/** Rumpf aus Querschnitten entlang x. L halbe Länge, B halbe Breite, H Höhe */
function rumpf(b, L, B, H, farben) {
  const N = 12,
    S = [];
  for (let i = 0; i <= N; i++) {
    const t = -1 + (2 * i) / N,
      w = B * (t > 0 ? Math.sqrt(Math.max(0, 1 - t ** 2.6)) : 0.72 + 0.28 * Math.cos(t * PI * 0.5)),
      d = H * (0.8 + 0.34 * t * t + (t < -0.4 ? 0.2 : 0)),
      x = L * t * (t > 0 ? 1.08 : 1);
    S.push([1, 0.78, 0.42, -0.35].map((h, k) => [x * [1, 0.99, 0.96, 0.88][k], d * h, w * [1, 1.04, 0.98, 0.55][k]]));
  }
  for (let i = 0; i < N; i++)
    for (let k = 0; k < 3; k++)
      for (const s of [1, -1]) {
        const f = ([x, y, z]) => [x, y, z * s],
          A = f(S[i][k]),
          C = f(S[i][k + 1]),
          D = f(S[i + 1][k + 1]),
          E = f(S[i + 1][k]);
        b.dreiecke(s > 0 ? viereck(A, C, D, E) : viereck(A, E, D, C), farben[k], { rausch: 0.1 });
      }
  const heck = S[0];
  for (let k = 0; k < 3; k++) {
    const m = ([x, y, z]) => [x, y, -z];
    b.dreiecke(viereck(heck[k], m(heck[k]), m(heck[k + 1]), heck[k + 1]), farben[k]);
  }
  for (let i = 0; i < N; i++) {
    const f = ([x, y, z], s) => [x, y - H * 0.16, z * s * 0.95];
    b.dreiecke(viereck(f(S[i][0], 1), f(S[i + 1][0], 1), f(S[i + 1][0], -1), f(S[i][0], -1)), i % 2 ? "#d9a565" : "#cb9455");
  }
  return S;
}
function segel(b, x, y, h, w1, w2, farbe, bauch = 0.3, streif) {
  const n = 6,
    R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      w = w1 + (w2 - w1) * t;
    R.push(
      [0, 0.25, 0.5, 0.75, 1].map((q) => [
        x + (q - 0.5) * 2 * w,
        y - h * t,
        0.12 + bauch * Math.sin(PI * (0.15 + 0.8 * t)) * (0.4 + 0.6 * Math.sin(PI * q)),
      ]),
    );
  }
  for (let i = 0; i < n; i++)
    for (let q = 0; q < 4; q++) b.dreiecke(viereck(R[i][q], R[i + 1][q], R[i + 1][q + 1], R[i][q + 1]), streif && i % 2 ? streif : farbe);
}
/** Das große Zielschiff, Breitseite zu uns. */
export function schiff() {
  const g = new THREE.Group(),
    b = new Bau(),
    HD = "#6d3f27";
  rumpf(b, 1.35, 0.5, 0.72, [GOLD, "#8c4f2e", HD]);
  b.kasten(0.62, 0.5, 0.86, "#8c4f2e", { p: [-1.02, 0.98, 0] })
    .kasten(0.74, 0.08, 0.98, GOLD, { p: [-1.02, 1.25, 0] })
    .kasten(0.7, 0.07, 0.94, GOLD, { p: [-1.02, 0.76, 0] });
  for (const k of [-0.18, 0.12]) b.kasten(0.17, 0.2, 0.06, "#ffe07a", { p: [-1.02 + k, 1.0, 0.43] });
  for (const k of [-0.5, -0.05, 0.4]) {
    b.kasten(0.2, 0.18, 0.05, "#3b2418", { p: [k, 0.42, 0.49] });
    b.rolle(0.055, 0.065, 0.24, "#30353d", { p: [k, 0.42, 0.56], r: [PI / 2, 0, 0], n: 10 });
  }
  b.stange([1.2, 0.85, 0], [2.05, 1.3, 0], 0.05, HOLZ_H);
  b.kugel(0.13, GOLD, { p: [1.5, 0.8, 0] });
  for (const [x, h] of [
    [-0.62, 2.9],
    [0.16, 3.35],
    [0.86, 2.7],
  ]) {
    b.stange([x, 0.3, 0], [x, h, 0], 0.07, HOLZ_H, { r2: 0.045 });
    b.rolle(0.16, 0.12, 0.14, HOLZ_D, { p: [x, h - 0.45, 0] });
  }
  for (const [x, h, w] of [
    [0.16, 2.72, 0.62],
    [0.16, 1.75, 0.72],
    [-0.62, 2.3, 0.4],
    [0.86, 2.1, 0.42],
  ])
    b.stange([x - w, h, 0.08], [x + w, h, 0.08], 0.035, HOLZ_D);
  for (const [a, c] of [
    [
      [0.16, 3.2, 0],
      [2, 1.28, 0],
    ],
    [
      [-0.62, 2.8, 0],
      [-1.3, 1.25, 0.4],
    ],
    [
      [0.16, 3.2, 0],
      [-0.62, 2.8, 0],
    ],
    [
      [0.86, 2.6, 0],
      [0.16, 3.2, 0],
    ],
  ])
    b.stange(a, c, 0.012, "#5a4632", { n: 4 });
  b.rolle(0.09, 0.09, 0.18, "#ffd75e", { p: [-1.38, 1.42, 0], n: 8 });
  for (const x of [-0.1, 0.45]) fass(b, x, 0, 0.45, 0.45);
  g.add(b.netz());
  const s = new Bau();
  segel(s, 0.16, 2.7, 0.9, 0.55, 0.66, "#3b3550", 0.24);
  segel(s, 0.16, 1.72, 0.72, 0.68, 0.74, "#4a4364", 0.2);
  segel(s, -0.62, 2.28, 0.95, 0.34, 0.42, "#ebe0c8", 0.2, "#d6493a");
  segel(s, 0.86, 2.08, 0.9, 0.36, 0.44, "#ebe0c8", 0.2, "#d6493a");
  schaedel(s, 0.16, 2.3, 0.43, 1.35);
  const sn = s.netz({ beidseitig: true });
  g.add(sn);
  const f = flagge("#3b3550");
  f.position.set(0.16, 3.36, 0);
  g.add(f);
  g.userData = { flagge: f, segel: sn };
  return g;
}
export function flagge(farbe, g = 1) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7 * g, 0.4 * g, 8, 2),
    new THREE.MeshStandardMaterial({ color: farbe, side: THREE.DoubleSide, roughness: 0.9 }),
  );
  m.geometry.translate(0.35 * g, 0, 0);
  m.castShadow = true;
  const p = m.geometry.attributes.position,
    x0 = p.array.slice();
  m.userData.weh = (t) => {
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((x0[i * 3] * 7) / g - t * 6) * 0.1 * x0[i * 3]);
    p.needsUpdate = true;
  };
  return m;
}
/** Boot aus zwei Teilen, je gewonnener Schuss kommt eines dazu: erst der Rumpf, dann Mast und Segel. */
export function boot(farbe) {
  const g = new THREE.Group(),
    t = [];
  const r = new Bau();
  rumpf(r, 1.05, 0.46, 0.56, [farbe, HOLZ_H, HOLZ]);
  r.kasten(0.16, 0.06, 0.8, HOLZ_D, { p: [-0.4, 0.4, 0] }).kasten(0.16, 0.06, 0.8, HOLZ_D, { p: [0.45, 0.4, 0] });
  t.push(r.netz());
  const m = new Bau();
  m.stange([0.05, 0.2, 0], [0.05, 2.35, 0], 0.07, HOLZ_H, { r2: 0.05 })
    .stange([-0.75, 0.78, 0.05], [0.85, 0.78, 0.05], 0.045, HOLZ_D)
    .stange([-0.5, 2.05, 0.05], [0.6, 2.05, 0.05], 0.04, HOLZ_D)
    .stange([0.05, 2.3, 0], [1.1, 0.5, 0], 0.014, "#5a4632", { n: 4 })
    .kugel(0.1, GOLD, { p: [0.05, 2.4, 0] });
  segel(m, 0.05, 2.02, 1.2, 0.5, 0.76, CREME, 0.24, farbe);
  t.push(m.netz({ beidseitig: true }));
  const geist = t.map((n) => {
    // Geist: erst nur die Tiefe, dann eine helle Schicht. So sieht man klar die Form statt vieler Flächen übereinander.
    const k = new THREE.Group(),
      tief = new THREE.Mesh(n.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })),
      hell = new THREE.Mesh(
        n.geometry,
        new THREE.MeshLambertMaterial({
          color: new THREE.Color(farbe).lerp(new THREE.Color("#ffffff"), 0.35),
          emissive: farbe,
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.6,
          side: THREE.DoubleSide,
        }),
      );
    tief.renderOrder = 5;
    hell.renderOrder = 6;
    tief.material.transparent = true;
    k.add(tief, hell);
    g.add(k);
    return k;
  });
  t.forEach((n) => {
    n.visible = false;
    g.add(n);
  });
  g.userData = { teile: t, geist };
  return g;
}

// ---------- Kanone ----------
export function kanone(farbe) {
  const g = new THREE.Group(),
    b = new Bau();
  for (const s of [-1, 1]) {
    b.kasten(0.2, 0.42, 1.5, farbe, { p: [s * 0.36, 0.55, 0.1] }).kasten(0.2, 0.3, 0.8, farbe, { p: [s * 0.36, 0.85, -0.1] });
    for (const z of [-0.42, 0.62]) {
      b.rolle(0.34, 0.34, 0.16, HOLZ_D, { p: [s * 0.58, 0.34, z], r: [0, 0, PI / 2], n: 16 })
        .rolle(0.26, 0.26, 0.18, HOLZ_H, { p: [s * 0.58, 0.34, z], r: [0, 0, PI / 2], n: 16 })
        .rolle(0.09, 0.09, 0.22, GOLD, { p: [s * 0.58, 0.34, z], r: [0, 0, PI / 2] });
    }
  }
  b.kasten(0.7, 0.16, 1.2, HOLZ_D, { p: [0, 0.45, 0.1] });
  g.add(b.netz());
  const rohr = new Bau(),
    P = [
      [0, -0.75],
      [0.2, -0.72],
      [0.36, -0.55],
      [0.38, -0.2],
      [0.34, 0.2],
      [0.29, 0.9],
      [0.37, 0.95],
      [0.37, 1.12],
      [0.23, 1.14],
      [0.21, 0.7],
      [0, 0.7],
    ].map(([a, c]) => new THREE.Vector2(a, c));
  rohr.dazu(new THREE.LatheGeometry(P, 20), "#4a525e", { r: [-PI / 2, 0, 0] });
  for (const [z, r] of [
    [0.45, 0.39],
    [-0.2, 0.365],
    [-1.02, 0.385],
  ])
    rohr.rolle(r, r, 0.09, GOLD, { p: [0, 0, z], r: [PI / 2, 0, 0], n: 20 });
  rohr.kugel(0.13, "#4a525e", { p: [0, 0, 0.8] }).stange([0, 0.32, 0.4], [0.03, 0.56, 0.5], 0.03, "#e9d9b0");
  const r = new THREE.Group();
  r.add(rohr.netz());
  r.position.set(0, 1.05, 0);
  r.rotation.x = 0.24;
  g.add(r);
  g.userData.rohr = r;
  return g;
}

// ---------- Figuren ----------
const auge = (b, x, y, z, r) => {
  b.kugel(r, "#2a2024", { p: [x, y, z], s: [0.9, 1.1, 0.5], n: 12, m: 10 });
  b.kugel(r * 0.36, "#ffffff", { p: [x + r * 0.3, y + r * 0.42, z + r * 0.42], n: 8, m: 6 });
};
/** art: "waschbaer" (wir) oder "fuchs" (Piratin). Blickt nach +z. */
export function figur(art) {
  const F = art === "fuchs",
    fell = F ? "#ee7f33" : "#8f8b91",
    hell = F ? "#fff0dc" : "#e9e4e2",
    dunkel = F ? "#5a3025" : "#4d4a55",
    jacke = F ? "#b92f3c" : BLAU;
  const g = new THREE.Group(),
    k = new Bau();
  // Beine und Rumpf
  for (const s of [-1, 1])
    k.kugel(0.15, dunkel, { p: [s * 0.17, 0.1, 0.05], s: [1, 0.8, 1.35] }).rolle(0.13, 0.13, 0.25, F ? "#37415a" : "#f4ead2", {
      p: [s * 0.17, 0.27, 0],
    });
  k.kugel(0.38, jacke, { p: [0, 0.66, 0], s: [1, 1.12, 0.88] }).kugel(0.3, F ? CREME : "#ffffff", { p: [0, 0.68, 0.12], s: [0.85, 1.05, 0.88] });
  if (F) {
    k.rolle(0.385, 0.385, 0.1, "#3c2a22", { p: [0, 0.5, 0], n: 18, s: [1, 1, 0.92] }).kasten(0.15, 0.13, 0.06, GOLD, { p: [0, 0.5, 0.36] });
    for (const y of [0.68, 0.84]) for (const s of [-1, 1]) k.kugel(0.035, GOLD, { p: [s * 0.23, y, 0.3], n: 8, m: 6 });
  } else {
    for (const y of [0.52, 0.68, 0.84])
      k.rolle(0.0, 0.0, 0, BLAU).ring(0.31 - Math.abs(y - 0.68) * 0.25, 0.03, BLAU, { p: [0, y, 0.115], r: [PI / 2, 0, 0], s: [0.85, 0.9, 1] });
    k.kugel(0.2, ROT, { p: [0, 1.0, 0.08], s: [1.35, 0.35, 1.2] }).dazu(new THREE.ConeGeometry(0.1, 0.24, 6), ROT, {
      p: [0, 0.9, 0.32],
      r: [PI, 0, 0],
    });
  }
  // Schwanz
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    k.kugel((F ? 0.19 : 0.16) * (1 - 0.45 * Math.abs(t - 0.45)), F ? (i > 3 ? hell : fell) : i % 2 ? dunkel : fell, {
      p: [0.25 + t * 0.45, 0.35 + t * t * 0.6, -0.3 - 0.25 * Math.sin(t * 2.4)],
    });
  }
  const leib = k.netz();
  g.add(leib);
  // Kopf
  const c = new Bau();
  c.kugel(0.44, fell, { s: [1.08, 0.95, 0.95], n: 22, m: 16 });
  for (const s of [-1, 1]) {
    if (F)
      c.dazu(new THREE.ConeGeometry(0.17, 0.42, 5), fell, { p: [s * 0.29, 0.42, -0.02], r: [0, 0, -s * 0.28] })
        .dazu(new THREE.ConeGeometry(0.1, 0.27, 5), dunkel, { p: [s * 0.29, 0.4, 0.07], r: [0, 0, -s * 0.28] })
        .kugel(0.24, hell, { p: [s * 0.2, -0.16, 0.22], s: [1, 0.72, 0.8] });
    else
      c.kugel(0.15, fell, { p: [s * 0.33, 0.33, -0.02], s: [1, 1, 0.6] })
        .kugel(0.09, hell, { p: [s * 0.33, 0.33, 0.06], s: [1, 1, 0.5] })
        .kugel(0.17, dunkel, { p: [s * 0.18, 0.03, 0.31], s: [1.15, 0.8, 0.62], r: [0, 0, s * -0.35] })
        .kugel(0.1, hell, { p: [s * 0.2, 0.2, 0.33], s: [1.5, 0.55, 0.6], r: [0, 0, -s * 0.25] });
  }
  c.kugel(0.17, hell, { p: [0, -0.11, 0.38], s: [1.05, 0.75, F ? 1.35 : 0.95] }).kugel(0.065, "#2a2024", {
    p: [0, -0.03, F ? 0.6 : 0.53],
    s: [1.2, 0.85, 0.9],
  });
  auge(c, 0.17, 0.05, F ? 0.4 : 0.42, 0.075);
  if (F) {
    c.kugel(0.115, "#241d28", { p: [-0.17, 0.05, 0.36], s: [1, 1, 0.5] }).ring(0.43, 0.022, "#241d28", {
      p: [0, 0.1, 0],
      r: [PI / 2 - 0.1, 0.18, 0],
      s: [1.08, 0.97, 1],
    });
  } else auge(c, -0.17, 0.05, 0.42, 0.075);
  const kopf = new THREE.Group();
  kopf.add(c.netz());
  kopf.position.y = 1.36;
  g.add(kopf);
  const huete = [];
  if (F)
    for (const stufe of [1, 2, 3]) {
      const h = new Bau();
      if (stufe === 1)
        h.dazu(new THREE.SphereGeometry(0.46, 18, 10, 0, PI * 2, 0, PI * 0.42), ROT, { p: [0, 0.06, -0.03], s: [1.08, 0.95, 0.98] }).kugel(
          0.09,
          ROT,
          { p: [0.45, 0.12, -0.15] },
        );
      else {
        const f = stufe === 3 ? "#28222f" : "#37415a",
          w = stufe === 3 ? 0.78 : 0.62;
        h.kugel(0.36, f, { p: [0, 0.36, -0.03], s: [1, 0.8, 0.9] });
        for (const s of [1, -1]) {
          const T = [];
          for (let i = 0; i < 8; i++) {
            const q = (j) => {
              const a = -1 + j / 4;
              return [
                [a * w, 0.26 + 0.12 * a * a, s * (0.36 - 0.3 * a * a)],
                [a * w * 1.02, 0.5 + 0.28 * (1 - Math.abs(a)) ** 0.7 + 0.1 * a * a, s * (0.42 - 0.38 * a * a)],
              ];
            };
            const A = q(i),
              B = q(i + 1);
            T.push(...viereck(A[0], B[0], B[1], A[1]));
            h.dreiecke(
              viereck(
                A[1],
                B[1],
                B[1].map((v, n) => v + (n === 1 ? 0.05 : 0)),
                A[1].map((v, n) => v + (n === 1 ? 0.05 : 0)),
              ),
              GOLD,
            );
          }
          h.dreiecke(T, f);
        }
        schaedel(h, 0, 0.56, 0.41, 0.62);
        if (stufe === 3)
          for (let i = 0; i < 5; i++)
            h.kugel(0.13 - i * 0.012, i % 2 ? "#ffd75e" : ROT, { p: [0.5 + i * 0.09, 0.62 + i * 0.13 - i * i * 0.012, -0.05], s: [0.8, 1, 0.5] });
      }
      const n = h.netz({ beidseitig: true });
      n.visible = false;
      kopf.add(n);
      huete.push(n);
    }
  else {
    const h = new Bau();
    h.dazu(new THREE.SphereGeometry(0.4, 18, 10, 0, PI * 2, 0, PI * 0.5), CREME, { p: [0, 0.27, -0.05], s: [0.85, 0.6, 0.85], r: [-0.12, 0, 0] })
      .rolle(0.35, 0.35, 0.09, BLAU, { p: [0, 0.29, -0.04], r: [-0.12, 0, 0], n: 20 })
      .kugel(0.06, ROT, { p: [0, 0.52, -0.08] });
    kopf.add(h.netz());
  }
  const arme = [-1, 1].map((s) => {
    const a = new Bau();
    a.stange([0, 0, 0], [s * 0.1, -0.36, 0.05], 0.1, jacke, { n: 10 })
      .kugel(0.1, jacke)
      .kugel(0.115, dunkel, { p: [s * 0.11, -0.42, 0.06] });
    if (F) a.rolle(0.125, 0.125, 0.08, GOLD, { p: [s * 0.095, -0.33, 0.05], n: 12 });
    const h = new THREE.Group();
    h.add(a.netz());
    h.position.set(s * 0.34, 0.88, 0.02);
    g.add(h);
    return h;
  });
  // Lider zum Blinzeln
  const l = new Bau();
  for (const s of F ? [1] : [-1, 1]) l.kugel(0.095, F ? fell : dunkel, { p: [s * 0.17, 0.06, F ? 0.395 : 0.415], s: [1, 1.1, 0.62], n: 12, m: 8 });
  const lider = l.netz({ schatten: false });
  lider.visible = false;
  kopf.add(lider);
  g.userData = { kopf, arme, huete, leib, lider };
  return g;
}

// ---------- Hai, Möwe ----------
export function hai() {
  const g = new THREE.Group(),
    GR = "#6f8fb0",
    WE = "#f2f6f8";
  const o = new Bau();
  o.dazu(new THREE.SphereGeometry(0.75, 18, 10, 0, PI * 2, 0, PI / 2), GR, { s: [0.95, 0.85, 1.3] });
  o.dazu(new THREE.ConeGeometry(0.42, 0.8, 4), "#5f7fa0", { p: [0, 0.85, -0.45], r: [-0.45, 0, 0], s: [0.3, 1, 1] });
  for (const s of [-1, 1]) {
    o.kugel(0.12, "#ffffff", { p: [s * 0.48, 0.42, 0.52] })
      .kugel(0.065, "#1f2430", { p: [s * 0.53, 0.44, 0.61] })
      .stange([s * 0.34, 0.62, 0.6], [s * 0.6, 0.55, 0.42], 0.04, "#4c6884");
  }
  const zaehne = (b, y, dir) => {
    for (let i = 0; i < 9; i++) {
      const a = PI * (0.08 + 0.105 * i);
      b.dazu(new THREE.ConeGeometry(0.075, 0.19, 4), "#ffffff", { p: [Math.cos(a) * 0.62, y, Math.sin(a) * 0.87], r: [dir > 0 ? 0 : PI, 0, 0] });
    }
  };
  o.dazu(new THREE.CircleGeometry(0.7, 20), "#c2424e", { p: [0, 0.005, 0], r: [PI / 2, 0, 0], s: [0.95, 1.28, 1] });
  zaehne(o, -0.08, -1);
  const u = new Bau();
  u.dazu(new THREE.SphereGeometry(0.7, 18, 8, 0, PI * 2, PI / 2, PI / 2), WE, { s: [0.95, 0.5, 1.28] })
    .dazu(new THREE.CircleGeometry(0.68, 20), "#a8323f", { p: [0, -0.005, 0], r: [-PI / 2, 0, 0], s: [0.95, 1.28, 1] })
    .kugel(0.3, "#ff8c94", { p: [0, -0.02, 0.25], s: [1, 0.3, 1.5] });
  zaehne(u, 0.08, 1);
  const ober = new THREE.Group(),
    unter = new THREE.Group();
  ober.add(o.netz({ beidseitig: true }));
  unter.add(u.netz({ beidseitig: true }));
  ober.position.set(0, 0.15, -0.5);
  unter.position.set(0, 0.15, -0.5);
  ober.children[0].position.z = unter.children[0].position.z = 0.5;
  g.add(ober, unter);
  g.userData = { ober, unter };
  return g;
}
export function moewe() {
  const g = new THREE.Group(),
    b = new Bau();
  b.kugel(0.17, "#ffffff", { s: [0.8, 0.8, 1.7] })
    .kugel(0.12, "#ffffff", { p: [0, 0.08, 0.27] })
    .dazu(new THREE.ConeGeometry(0.045, 0.16, 6), "#ffa52e", { p: [0, 0.06, 0.43], r: [PI / 2, 0, 0] });
  g.add(b.netz());
  g.userData.fl = [-1, 1].map((s) => {
    const f = new Bau(),
      T = [
        ...viereck([0, 0, 0.12], [s * 0.42, 0.07, 0.1], [s * 0.42, 0.07, -0.12], [0, 0, -0.14]),
        ...viereck([s * 0.42, 0.07, 0.1], [s * 0.88, 0, -0.08], [s * 0.88, 0, -0.14], [s * 0.42, 0.07, -0.12]),
      ];
    f.dreiecke(T, "#eef2f5");
    const n = f.netz({ beidseitig: true });
    g.add(n);
    return n;
  });
  return g;
}
export function leuchtturm(b, x, z) {
  b.brocken(2.1, "#8d97a3", { p: [x, -0.4, z], s: [1.3, 0.6, 1], oben: "#c3cad1" });
  for (let i = 0; i < 4; i++) b.rolle(0.62 - i * 0.07, 0.69 - i * 0.07, 0.85, i % 2 ? CREME : ROT, { p: [x, 1.1 + i * 0.85, z], n: 14 });
  b.rolle(0.62, 0.62, 0.12, HOLZ_D, { p: [x, 4.1, z], n: 14 })
    .rolle(0.3, 0.3, 0.55, "#ffe27a", { p: [x, 4.4, z] })
    .dazu(new THREE.ConeGeometry(0.48, 0.5, 12), ROT, { p: [x, 4.9, z] });
}

// ---------- Ziffernkarten und Kisten ----------
const SCHRIFT = "Jost, system-ui, sans-serif";
const runde = (c, x, y, b, h, r) => {
  c.beginPath();
  c.roundRect(x, y, b, h, r);
};
const PAPIER = "#fdf6e6",
  DUNKEL = "#16384a";
const karteTex = {};
const kartenBild = (z) =>
  (karteTex[z] ??= leinwand(256, 288, (c, b, h) => {
    c.fillStyle = PAPIER;
    c.fillRect(0, 0, b, h);
    c.fillStyle = DUNKEL;
    c.font = `700 236px ${SCHRIFT}`;
    c.textAlign = "center";
    c.fillText(z, b / 2, 228);
  }));
const eckig = (() => {
  const s = new THREE.Shape(),
    b = 0.56,
    h = 0.63,
    r = 0.13;
  s.moveTo(-b + r, -h);
  s.lineTo(b - r, -h);
  s.quadraticCurveTo(b, -h, b, -h + r);
  s.lineTo(b, h - r);
  s.quadraticCurveTo(b, h, b - r, h);
  s.lineTo(-b + r, h);
  s.quadraticCurveTo(-b, h, -b, h - r);
  s.lineTo(-b, -h + r);
  s.quadraticCurveTo(-b, -h, -b + r, -h);
  return s;
})();
const kGeo = new THREE.ExtrudeGeometry(eckig, {
  depth: 0.14,
  bevelEnabled: true,
  bevelSize: 0.03,
  bevelThickness: 0.03,
  bevelSegments: 2,
  curveSegments: 5,
}).translate(0, 0, -0.07);
const vGeo = (() => {
  const g = new THREE.ShapeGeometry(eckig, 6),
    p = g.attributes.position,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 1.12 + 0.5, p.getY(i) / 1.26 + 0.5);
  return g;
})();
let kartenholz = null;
const kartenstoff = {};
/** Karte mit Ziffer. Form, Farbe und Bild teilen sich alle Karten. */
export function karte(ziffer) {
  const g = new THREE.Group(),
    k = new THREE.Mesh(kGeo, (kartenholz ??= new THREE.MeshStandardMaterial({ color: "#d9c79f", roughness: 0.7 })));
  k.castShadow = true;
  const v = new THREE.Mesh(vGeo, (kartenstoff[ziffer] ??= new THREE.MeshStandardMaterial({ map: kartenBild(String(ziffer)), roughness: 0.75 })));
  v.position.z = 0.102;
  v.receiveShadow = true;
  g.add(k, v);
  g.userData = { ziffer };
  return g;
}
/** Kiste mit Schild. Oben offen, die Karte steckt schräg darin. */
export function kiste(farbe) {
  const g = new THREE.Group(),
    b = new Bau(),
    B = 1.36,
    H = 0.78,
    T = 0.95;
  for (let i = 0; i < 3; i++)
    for (const z of [-1, 1]) b.kasten(B, H / 3 - 0.02, 0.09, i % 2 ? "#c4874c" : "#d39a5b", { p: [0, (H * (i + 0.5)) / 3, (z * T) / 2] });
  for (const x of [-1, 1]) b.kasten(0.09, H, T, "#b97b43", { p: [x * (B / 2 - 0.03), H / 2, 0] });
  b.kasten(B - 0.1, 0.05, T - 0.1, "#4b2d1c", { p: [0, 0.32, 0] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.kasten(0.16, H + 0.06, 0.16, farbe, { p: [x * (B / 2 - 0.05), H / 2, z * (T / 2 - 0.02)] });
  g.add(b.netz());
  const rand = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.92),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: leinwand(256, 190, (c, w, h) => {
        c.strokeStyle = "#fff";
        c.lineWidth = 9;
        runde(c, 14, 14, w - 28, h - 28, 26);
        c.stroke();
        c.fillStyle = "#ffffff40";
        c.fill();
      }),
    }),
  );
  rand.rotation.x = -PI / 2;
  rand.position.y = H + 0.06;
  rand.visible = false;
  g.add(rand);
  g.userData.rand = rand;
  return g;
}
const schildTex = {};
export function schild(txt, farbe) {
  schildTex[txt + farbe] ??= leinwand(256, 128, (c, b, h) => {
    c.fillStyle = farbe;
    runde(c, 4, 4, b - 8, h - 8, 24);
    c.fill();
    c.fillStyle = "#ffffff";
    c.font = `700 104px ${SCHRIFT}`;
    c.textAlign = "center";
    c.fillText(txt, b / 2, 101);
  });
  return schildTex[txt + farbe];
}
