// Fluss, Fähre, Steg und Zirkus (three.js). Kennt keine Regeln: Das Spiel sagt, welche Kiste wohin soll und wie stark die Fähre sich neigt.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { KURVE } from "../../spielwerk/welt.js";
import { baueKiste } from "./kiste.js";
import { baueKapitaenin } from "./tiere.js";

const ROT = 0xc4493a,
  CREME = 0xfbeed3,
  HOLZ = 0xc08a55,
  HOLZ2 = 0xa9733f,
  DUNKEL = 0x7a5232,
  NAVY = 0x2c4668,
  GOLD = 0xe5ae3c;
const GRAD = Math.PI / 180;
/** Plätze an Bord: erst vorn und hinten innen, dann nach außen */
const REIHE = [
  [1.72, 0],
  [1.72, 1],
  [3.14, 0],
  [3.14, 1],
  [4.56, 0],
  [4.56, 1],
];
const platzOrt = (s, i) => {
  const [x, hinten] = REIHE[i];
  return [(s === "links" ? -1 : 1) * x, hinten ? 1.32 : 0.4, hinten ? -0.78 : 0.74];
};
/**
 * rampe: x, z, Größe. Breit und Handy quer: Rampen neben der Fähre. Hoch: Rampen davor.
 * Je kleiner das Bild, desto größer die Kisten am Steg.
 */
const LAGE = {
  breit: {
    steg: [
      [-3.1, 6.8],
      [-0.1, 6.8],
      [3.5, 6.8],
    ],
    gross: [1.6, 1.6, 1.22],
    rampe: [6.75, 0.5, 1],
    stegZ: 7.4,
    blick: { min: [-7.7, -0.3, -1.4], max: [7.7, 3.7, 7.5], richtung: [0, 0.45, 1] },
  },
  handy: {
    steg: [
      [-4.3, 8.2],
      [-0.7, 8.2],
      [3.6, 8.2],
    ],
    gross: [2.3, 2.3, 1.75],
    rampe: [6.75, 0.5, 1.2],
    stegZ: 8.6,
    blick: { min: [-7.7, -0.3, -1.4], max: [7.7, 3.9, 9], richtung: [0, 0.55, 1] },
  },
  hoch: {
    steg: [
      [-3.62, 12.2],
      [-0.55, 12.2],
      [3.55, 12.2],
    ],
    gross: [2.15, 2.15, 1.6],
    rampe: [3.1, 3.7, 1.4],
    stegZ: 13,
    blick: { min: [-5.45, -0.3, -1.4], max: [5.45, 4.1, 13], richtung: [0, 0.5, 1] },
  },
};

export function baueSzene(r, w) {
  const { szene } = w,
    kisten = new Map(), // Nummer → { gruppe, …, ort, ruht }
    faehre = new THREE.Group(), // dreht sich um die Wasserlinie
    welt = new THREE.Group();
  szene.add(welt, faehre);
  let art = null,
    kap = null,
    glocke = null,
    lichter = null,
    zelt = null,
    rampen = [],
    marken = [],
    steg = null,
    schaum = null,
    L = LAGE.breit,
    neigung = 0,
    ziel = 0,
    schwung = 0,
    frei = false, // Neigung kommt gerade aus einem Ablauf
    welle = 0.05,
    welleZiel = 0.05,
    blick = "spiel", // spiel, wasser (nach dem Kippen) oder drueben
    gewaehlt = null;

  // ---- Schilder: liegen als HTML vor der Kiste, wo der gemalte Zettel zu klein oder verdeckt wäre
  const HAUT = r.$("schilder");
  let fern = false; // Bild so klein, dass man Zettel an Bord nicht lesen kann
  function weg(k) {
    k.schild?.remove();
    w.entsorge(k.gruppe);
  }
  function hefte(k, html, klein = "") {
    k.schild ??= HAUT.appendChild(document.createElement("div"));
    k.schild.className = "zettel";
    k.schild.innerHTML = (klein ? `<small>${klein}</small>` : "") + `<b>${html}</b>`;
  }
  const VORN = new THREE.Vector3(),
    MITTE = new THREE.Vector3(0, 0.46, 0.56);
  function richteSchild(k) {
    const amRand = fern && k.ort.art === "rampe",
      an = k.fest || amRand;
    if (amRand && !k.schild) hefte(k, k.daten.text);
    k.blatt.visible = !an && !(fern && k.ort.art === "bord");
    if (!k.schild) return;
    k.schild.hidden = !an || !k.gruppe.visible;
    if (k.schild.hidden) return;
    const p = k.gruppe.localToWorld(VORN.copy(MITTE)),
      { x, y } = w.schirm(p),
      gr = Math.max(14, Math.min(HAUT.clientHeight * (k.ort.art === "wasser" ? 0.034 : 0.05), w.massstab([p.x, p.y, p.z]) * k.gruppe.scale.x * 0.25));
    k.schild.style.fontSize = gr.toFixed(1) + "px";
    k.schild.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    k.schild.style.zIndex = Math.round(100 + p.z * 10);
  }

  // ---- Wasser: Wellen und helle Tupfer im Shader
  const uWasser = {
      uZeit: { value: 0 },
      uWelle: { value: 0.05 },
      uTief: { value: new THREE.Color(0x3f8f97) },
      uHell: { value: new THREE.Color(0xa5d8d2) },
    },
    wasserStoff = new THREE.MeshStandardMaterial({ color: 0x5fadb0, roughness: 0.42 });
  wasserStoff.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uWasser);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uZeit, uWelle; varying vec3 vOrt;")
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 wp = position; float a1 = wp.x * 0.8 + uZeit * 1.1, a2 = wp.z * 1.15 - uZeit * 0.9 + wp.x * 0.3;
        vec3 objectNormal = normalize(vec3(-uWelle * (0.8 * cos(a1) + 0.3 * cos(a2)), 1.0, -uWelle * 1.15 * cos(a2)));`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = position; transformed.y += uWelle * (sin(a1) + sin(a2)); vOrt = transformed;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uZeit, uWelle; uniform vec3 uTief, uHell; varying vec3 vOrt;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float h = clamp(0.5 + vOrt.y / (4.0 * uWelle + 0.02), 0.0, 1.0);
        diffuseColor.rgb = mix(uTief, diffuseColor.rgb, 0.35 + 0.65 * h);
        float q = sin(vOrt.x * 1.05 + 1.4 * sin(vOrt.z * 0.9 + uZeit * 0.35)) * sin(vOrt.z * 2.6 + 1.1 * sin(vOrt.x * 0.7 - uZeit * 0.4));
        diffuseColor.rgb = mix(diffuseColor.rgb, uHell, smoothstep(0.8, 0.9, q) * 0.5);`,
      );
  };
  const wasserNetz = new THREE.PlaneGeometry(110, 70, 110, 80);
  wasserNetz.rotateX(-Math.PI / 2);
  const wasser = new THREE.Mesh(wasserNetz, wasserStoff);
  wasser.position.set(0, -0.1, 0);
  wasser.receiveShadow = true;
  szene.add(wasser);

  // ---- Ufer, Zelt, Steg, Fähre
  function ufer(klein) {
    const b = new Bau(),
      g = new THREE.Group(),
      GRUEN = [0x9dbb7c, 0x8aae72, 0xb0c48a];
    b.kugel(1, 0xe9d3a4, { p: [0, -0.75, -19], s: [46, 1.15, 7.6], n: 48 });
    b.kugel(1, 0x9ebc7b, { p: [0, -1.2, -24], s: [50, 2.2, 10.4], n: 48 });
    for (const [x, z, s, h] of [
      [-24, -38, 15, 7],
      [-6, -44, 18, 6],
      [16, -40, 16, 8],
      [34, -36, 13, 6],
    ])
      b.kugel(1, 0xa9c39a, { p: [x, -1, z], s: [s, h, 6], n: 32 });
    if (!klein)
      for (const [x, z, h] of [
        [-15, -20, 1.2],
        [-12.4, -23, 1.5],
        [-17.5, -23, 1.6],
        [-9.6, -21.5, 1],
        [15.5, -21, 1.3],
        [18.5, -23, 1.6],
        [12.8, -23.5, 1.4],
        [21, -20.5, 1.1],
        [-21, -21, 1.3],
      ]) {
        b.rolle(0.16 * h, 0.22 * h, 1.4 * h, 0x9a7350, { p: [x, 0.9 + 0.6 * h, z] });
        for (const [dx, dy, r] of [
          [0, 2.3, 1.15],
          [-0.7, 1.8, 0.85],
          [0.75, 1.85, 0.85],
        ])
          b.kugel(r * h, GRUEN[Math.abs(Math.round(x + dx)) % 3], { p: [x + dx * h, 0.7 + dy * h, z + 0.2 * dx], n: 18 });
      }
    else {
      // Vom kleinen Boot aus ist das Gras so hoch wie Bäume
      for (let i = 0; i < 70; i++) {
        const x = (i < 35 ? -1 : 1) * wuerfel(24, 7.5),
          z = -18 - wuerfel(6),
          h = wuerfel(5.2, 2.4),
          n = wuerfel(0.5, -0.5);
        b.dazu(new THREE.ConeGeometry(0.17, h, 5), GRUEN[i % 3], { p: [x, 0.4 + h / 2, z], r: [0, 0, n * 0.4], s: [1, 1, 0.5] });
      }
      for (const [x, z, h, f] of [
        [-11.5, -17.6, 1.5, ROT],
        [-13.6, -17, 1, 0xd98a4a],
        [12.6, -17.4, 1.3, 0xd98a4a],
        [14.6, -17.8, 1.8, ROT],
      ]) {
        b.rolle(0.22 * h, 0.3 * h, 1.3 * h, CREME, { p: [x, 0.4 + 0.65 * h, z], n: 16 });
        b.dazu(new THREE.SphereGeometry(0.95 * h, 22, 10, 0, 7, 0, 1.6), f, { p: [x, 0.35 + 1.2 * h, z], s: [1, 0.72, 1] });
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + 0.3;
          b.kugel(0.13 * h, CREME, { p: [x + Math.sin(a) * 0.62 * h, 0.35 + 1.72 * h, z + Math.cos(a) * 0.62 * h], s: [1, 0.6, 1] });
        }
      }
      // Seerosen am Rand
      for (const [x, z, s] of [
        [-10, -3.4, 1.1],
        [-12, 0.4, 0.8],
        [10.5, -4, 1],
        [12.4, -1, 0.8],
        [8.6, -7.6, 0.9],
        [-7.6, -7.4, 0.8],
      ]) {
        b.dazu(new THREE.CylinderGeometry(s, s * 0.96, 0.07, 24, 1, false, 0.3, 5.7), 0x6fa562, { p: [x, 0.05, z], r: [0, x, 0] });
        if (x * z < 20)
          for (let i = 0; i < 9; i++)
            b.kugel(0.17 * s, i < 6 ? 0xf6cdd3 : 0xfff3e6, {
              p: [x + Math.sin(i * 1.05) * 0.2 * s * (i < 6 ? 1 : 0.4), 0.22, z + Math.cos(i * 1.05) * 0.2 * s * (i < 6 ? 1 : 0.4)],
              r: [0.5, i * 1.05, 0],
              s: [0.6, 1.4, 0.45],
            });
      }
    }
    g.add(b.netz({ schatten: false }));

    // Zirkuszelt mit Lichterkette
    zelt = new THREE.Group();
    zelt.position.set(0, 0.35, -21);
    const z = new Bau(),
      R = 3.7,
      H = 2.3,
      N = 48;
    // je Dreieck eine Farbe: Streifen an den Kanten der 48 Felder
    const felder = (r1, r2, h, y) => {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2,
          e = ((i + 1) / N) * Math.PI * 2,
          p = (q, rr, yy) => [Math.sin(q) * rr, yy, Math.cos(q) * rr],
          f = Math.floor(i / 3) % 2 ? ROT : CREME;
        z.dreiecke(
          [
            [p(a, r2, y), p(e, r2, y), p(e, r1, y + h)],
            [p(a, r2, y), p(e, r1, y + h), p(a, r1, y + h)],
          ],
          f,
        );
        if (r1 > 1 && h < 0.5) z.kugel(0.2, f, { p: p((a + e) / 2, r2, y), s: [1.1, 1, 0.5], r: [0, (a + e) / 2, 0], n: 8, m: 6 });
      }
    };
    felder(R, R, H, 0);
    felder(R + 0.02, R + 0.5, 0.35, H - 0.2);
    felder(0.22, R + 0.12, 2.5, H + 0.1);
    z.rolle(0.05, 0.05, 1.5, GOLD, { p: [0, H + 3.2, 0] }).kugel(0.13, GOLD, { p: [0, H + 3.95, 0] });
    z.dreiecke(
      [
        [
          [0.03, H + 3.85, 0],
          [0.03, H + 3.25, 0],
          [1.1, H + 3.55, 0.1],
        ],
        [
          [0.03, H + 3.25, 0],
          [0.03, H + 3.85, 0],
          [1.1, H + 3.55, 0.1],
        ],
      ],
      GOLD,
    );
    for (const s of [-1, 1]) z.kugel(0.55, CREME, { p: [s * 0.95, 0.9, R - 0.06], r: [0, 0, s * 0.2], s: [0.55, 1.9, 0.4] });
    zelt.add(z.netz());
    const tuer = new THREE.Mesh(new THREE.CircleGeometry(1, 24, 0, Math.PI * 2), new THREE.MeshBasicMaterial({ color: 0x6b3a2c, fog: true }));
    tuer.scale.set(0.95, 1.7, 1);
    tuer.position.set(0, 0.5, R + 0.06);
    lichter = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd98a }), 44);
    const o = new THREE.Object3D();
    for (let i = 0; i < 44; i++) {
      const k = i % 22,
        s = i < 22 ? -1 : 1,
        t = k / 21;
      o.position.set(s * (0.4 + 8.4 * t), H + 2.45 - 3.1 * t - Math.sin(t * Math.PI) * 0.75 + (t > 0.98 ? 0.1 : 0), 3.4 * Math.min(1, t * 1.6));
      o.updateMatrix();
      lichter.setMatrixAt(i, o.matrix);
    }
    const mast = new Bau();
    for (const s of [-1, 1]) mast.stange([s * 8.9, 0, 3.4], [s * 8.8, 1.9, 3.4], 0.08, DUNKEL).kugel(0.16, GOLD, { p: [s * 8.8, 1.95, 3.4] });
    zelt.add(tuer, lichter, mast.netz());
    zelt.userData.tuer = tuer;
    if (klein) zelt.scale.setScalar(0.92);
    g.add(zelt);
    // Anleger drüben
    const a = new Bau();
    for (let i = 0; i < 9; i++) a.kasten(1.12, 0.14, 3.6, i % 2 ? HOLZ : HOLZ2, { p: [(i - 4) * 1.16, 0.38, -13.6] });
    for (const x of [-5.1, -1.7, 1.7, 5.1]) a.rolle(0.15, 0.15, 1.6, DUNKEL, { p: [x, 0, -11.9] });
    g.add(a.netz());
    return g;
  }

  function baueSteg(klein) {
    const g = new THREE.Group(),
      b = new Bau();
    for (let i = 0; i < 27; i++)
      b.kasten(1.165, 0.2, 12, [HOLZ, HOLZ2, 0xb58250][(i * 5) % 3], { p: [(i - 13) * 1.17, 0.06, 3.9 + ((i * 7) % 3) * 0.05], rausch: 0.05 });
    b.kasten(32, 0.24, 0.24, DUNKEL, { p: [0, -0.12, -1.98] });
    for (let i = -5; i <= 5; i++) {
      b.rolle(0.17, 0.19, 1.5, DUNKEL, { p: [i * 2.9, -0.1, -2.12], n: 12 }).rolle(0.2, 0.2, 0.08, klein ? 0x86ac74 : CREME, {
        p: [i * 2.9, 0.68, -2.12],
        n: 12,
      });
    }
    g.add(b.netz());
    return g;
  }
  function baueRampe(s) {
    const g = new THREE.Group(),
      b = new Bau();
    for (let i = 0; i < 4; i++) b.kasten(0.44, 0.16, 1.7, i % 2 ? HOLZ : HOLZ2, { p: [(i - 1.5) * 0.47, 0.06, 0] });
    for (const x of [-0.6, 0.6]) b.rolle(0.3, 0.3, 1.8, 0x5c7f86, { p: [x, -0.18, 0], r: [Math.PI / 2, 0, 0], n: 16 });
    g.add(b.netz());
    // Rahmen, der aufleuchtet, wenn eine Kiste gewählt ist
    const f = new THREE.Shape(
      [
        [-0.98, -0.9],
        [0.98, -0.9],
        [0.98, 0.9],
        [-0.98, 0.9],
      ].map((p) => new THREE.Vector2(...p)),
    );
    f.holes.push(
      new THREE.Path(
        [
          [-0.86, -0.78],
          [0.86, -0.78],
          [0.86, 0.78],
          [-0.86, 0.78],
        ].map((p) => new THREE.Vector2(...p)),
      ),
    );
    const m = new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ color: 0xfff1a8, side: THREE.DoubleSide, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.16;
    m.visible = false;
    const pfeil = new THREE.Mesh(
      new THREE.ExtrudeGeometry(
        new THREE.Shape(
          [
            [0, -0.42],
            [0.4, 0.02],
            [0.16, 0.02],
            [0.16, 0.42],
            [-0.16, 0.42],
            [-0.16, 0.02],
            [-0.4, 0.02],
          ].map((p) => new THREE.Vector2(...p)),
        ),
        { depth: 0.12, bevelSize: 0.03, bevelThickness: 0.03 },
      ),
      new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.5 }),
    );
    pfeil.visible = false;
    g.add(m, pfeil);
    marken.push({ m, pfeil, s });
    g.userData.s = s;
    return g;
  }

  function baueFaehre(klein) {
    const b = new Bau(),
      LACK = klein ? 0x3b7f93 : ROT,
      LACK2 = klein ? 0x5da3b2 : 0xdb6c58;
    // Schwimmer und Rumpf
    if (klein) {
      b.dazu(new THREE.CapsuleGeometry(0.62, 9.6, 8, 24), LACK, { p: [0, -0.02, 0], r: [0, 0, Math.PI / 2], s: [1, 1, 2.9] });
      b.dazu(new THREE.CapsuleGeometry(0.2, 9.9, 6, 20), CREME, { p: [0, 0.32, 0], r: [0, 0, Math.PI / 2], s: [0.6, 1, 9.6] });
    } else {
      for (const x of [-4.6, -2.75, -0.92, 0.92, 2.75, 4.6]) {
        b.rolle(0.42, 0.42, 3.5, 0x5c7f86, { p: [x, -0.12, 0], r: [Math.PI / 2, 0, 0], n: 20 });
        b.ring(0.42, 0.035, 0x8fb0b2, { p: [x, -0.12, 1.76], n: 22 }).kugel(0.08, 0x8fb0b2, { p: [x, -0.12, 1.76] });
      }
      b.kasten(11.1, 0.16, 3.5, DUNKEL, { p: [0, 0.22, 0] });
    }
    for (let i = 0; i < 22; i++)
      b.kasten(0.49, 0.12, klein ? 3.1 : 3.6, [HOLZ, 0xcb9762, HOLZ2][(i * 4) % 3], { p: [(i - 10.5) * 0.5, 0.35, 0], rausch: 0.04 });
    // Hintere Stufe wie auf einer Zirkustribüne
    for (const s of [-1, 1]) {
      b.kasten(4.5, 0.9, 1.5, LACK, { p: [s * 3.15, 0.84, -0.86] });
      for (let i = 0; i < 9; i++) b.kasten(0.25, 0.7, 0.03, CREME, { p: [s * (1.15 + i * 0.5), 0.82, -0.1] });
      b.kasten(4.62, 0.09, 1.62, HOLZ, { p: [s * 3.15, 1.28, -0.86] });
      b.rolle(0.09, 0.09, 1.1, CREME, { p: [s * 5.42, 0.9, 1.45], n: 12 }).kugel(0.15, GOLD, { p: [s * 5.42, 1.5, 1.45] });
      b.rolle(0.09, 0.09, 2.1, CREME, { p: [s * 5.42, 1.4, -1.5], n: 12 }).kugel(0.15, GOLD, { p: [s * 5.42, 2.5, -1.5] });
    }
    // Bogenkante vorn
    if (!klein) for (let i = 0; i < 22; i++) b.kugel(0.25, i % 2 ? CREME : LACK2, { p: [(i - 10.5) * 0.5, 0.33, 1.8], s: [1, 1, 0.25], n: 14 });
    // Kommandostand und Mast
    b.rolle(0.72, 0.8, 0.95, klein ? 0x86ac74 : NAVY, { p: [0, 0.86, -0.3], n: 28 }).rolle(0.78, 0.78, 0.08, GOLD, { p: [0, 1.36, -0.3], n: 28 });
    b.rolle(0.07, 0.09, 4.6, CREME, { p: [0, 2.6, -1.3], n: 12 }).kugel(0.17, GOLD, { p: [0, 4.95, -1.3] });
    faehre.add(b.netz());
    // Wimpel vom Mast zu den Pfosten
    const f = new Bau(),
      FARBEN = [ROT, GOLD, 0x3aa7a0, CREME, 0x6b5a8e];
    for (const s of [-1, 1]) {
      const p = (t) => [s * 5.42 * t, 4.8 - 2.4 * t - Math.sin(t * Math.PI) * 0.45, -1.32 - 0.16 * t];
      for (let i = 0; i < 12; i++) {
        f.stange(p(i / 12), p((i + 1) / 12), 0.014, CREME, { n: 5 });
        if (i > 0) {
          const [x, y, z] = p((i + 0.5) / 12);
          f.dreiecke(
            [
              [
                [x - 0.17, y, z],
                [x + 0.17, y, z],
                [x, y - 0.42, z + 0.02],
              ],
            ],
            FARBEN[(i + (s > 0 ? 2 : 0)) % 5],
          );
        }
      }
    }
    faehre.add(f.netz({ beidseitig: true }));
    // Glocke am Galgen rechts neben der Kapitänin
    const g = new Bau();
    g.stange([0.62, 1.4, -0.5], [0.62, 3.0, -0.5], 0.05, DUNKEL).stange([0.62, 2.95, -0.5], [0.62, 2.95, 0.2], 0.05, DUNKEL);
    faehre.add(g.netz());
    glocke = new THREE.Group();
    glocke.position.set(0.62, 2.92, 0.12);
    const q = new Bau();
    q.dazu(
      new THREE.LatheGeometry(
        [
          [0, 0],
          [0.09, -0.02],
          [0.14, -0.12],
          [0.16, -0.26],
          [0.25, -0.36],
          [0.24, -0.39],
          [0, -0.37],
        ].map((p) => new THREE.Vector2(...p)),
        26,
      ),
      GOLD,
      { p: [0, -0.04, 0], s: 1.15 },
    );
    q.kugel(0.07, 0xb07c22, { p: [0, -0.5, 0] }).stange([0, -0.5, 0], [0, -0.78, 0], 0.02, ROT);
    const gn = q.netz({ beidseitig: true });
    gn.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, side: THREE.DoubleSide });
    glocke.add(gn);
    faehre.add(glocke);
    kap = baueKapitaenin(klein);
    kap.gruppe.position.set(-0.05, 1.4, -0.25);
    kap.gruppe.scale.setScalar(0.92);
    faehre.add(kap.gruppe);
  }

  /** heller Wasserrand um die Fähre */
  function schaumRand(b, t) {
    const eck = (P, b1, t1, rr) =>
        P.absarc(b1 - rr, t1 - rr, rr, 0, Math.PI / 2)
          .absarc(-b1 + rr, t1 - rr, rr, Math.PI / 2, Math.PI)
          .absarc(-b1 + rr, -t1 + rr, rr, Math.PI, Math.PI * 1.5)
          .absarc(b1 - rr, -t1 + rr, rr, Math.PI * 1.5, Math.PI * 2),
      g = new THREE.Group();
    for (const [d, o] of [
      [0, 0.55],
      [0.24, 0.28],
    ]) {
      const f = eck(new THREE.Shape(), b + d, t + d, 0.7 + d);
      f.holes.push(eck(new THREE.Path(), b + d - 0.13, t + d - 0.13, 0.57 + d));
      const n = new THREE.Mesh(
        new THREE.ShapeGeometry(f, 10),
        new THREE.MeshBasicMaterial({ color: 0xeaf6f0, transparent: true, opacity: o, depthWrite: false }),
      );
      n.rotation.x = -Math.PI / 2;
      n.renderOrder = 1;
      g.add(n);
    }
    return g;
  }

  /** Baut die Welt für die große Fähre oder das kleine Boot (nur wenn sie wechselt) */
  function baue(klein) {
    if (art !== klein) {
      art = klein;
      for (const d of [...welt.children]) w.entsorge(d);
      for (const d of [...faehre.children]) w.entsorge(d);
      if (schaum) w.entsorge(schaum);
      marken = [];
      uWasser.uTief.value.set(klein ? 0x4a8f78 : 0x3f8f97);
      wasserStoff.color.set(klein ? 0x77b592 : 0x5fadb0);
      baueFaehre(klein);
      steg = baueSteg(klein);
      rampen = ["links", "rechts"].map(baueRampe);
      schaum = schaumRand(5.95, 2.15);
      szene.add(schaum);
      welt.add(ufer(klein), steg, ...rampen);
    }
    for (const k of kisten.values()) weg(k);
    kisten.clear();
    faehre.position.set(0, 0, 0);
    faehre.rotation.set(0, 0, 0);
    neigung = ziel = schwung = 0;
    frei = false;
    blick = "spiel";
    gewaehlt = null;
    kap.laune("ruhig");
    kap.arm(0);
    zelt.userData.tuer.material.color.set(0x6b3a2c);
    lichter.material.color.set(0xf3d9a8);
    steg.visible = true;
    for (const x of rampen) x.visible = true;
    ordne();
  }

  // ---- Aufstellung nach Bildschirm
  function ordne() {
    if (!steg || blick !== "spiel") return;
    const f = r.frei();
    L = LAGE[f.b / f.h < 1.2 ? "hoch" : f.h < 420 ? "handy" : "breit"];
    steg.position.z = L.stegZ;
    rampen.forEach((g, i) => (g.position.set((i ? 1 : -1) * L.rampe[0], 0, L.rampe[1]), g.scale.setScalar(L.rampe[2])));
    void w.zeige(rahmenBlick());
    fern = w.massstab([0, 0, 0]) < 48;
    for (const k of kisten.values()) if (k.ruht) stelleSofort(k);
  }
  const rahmenBlick = () => ({ ...L.blick, rand: innenHoehe() < 420 ? [2, 4, 4, 4] : [8, 10, 10, 10] }),
    innenHoehe = () => r.frei().h;

  /** Ort einer Kiste: { art: "steg", p } | { art: "schlange" } | { art: "rampe", s } | { art: "bord", s, i } → Punkt, Größe, Elternteil */
  function punkt(o) {
    if (o.art === "steg") return { ort: [L.steg[o.p][0], 0.16, L.steg[o.p][1]], gross: L.gross[o.p], in: szene };
    if (o.art === "schlange") return { ort: [L.steg[2][0], 0.16, L.steg[2][1]], gross: L.gross[2], in: szene };
    if (o.art === "rampe") {
      const [x, z, g] = L.rampe;
      return { ort: [o.s === "links" ? -x : x, 0.14 * g, z], gross: 1.05 * g, in: szene };
    }
    return { ort: platzOrt(o.s, o.i), gross: 1, in: faehre };
  }
  function stelleSofort(k) {
    const p = punkt(k.ort);
    p.in.add(k.gruppe);
    k.gruppe.position.set(...p.ort);
    k.gruppe.scale.setScalar(p.gross);
    k.gruppe.rotation.set(0, 0, 0);
    k.ruht = true;
  }
  const b = {
    w,
    baue,
    kisten,
    faehre,
    /** neue Kiste an ihren Ort, sofort oder hereingehüpft */
    neu(nr, daten, ort, sofort) {
      const k = baueKiste(daten, nr);
      k.nr = nr;
      k.ort = ort;
      kisten.set(nr, k);
      stelleSofort(k);
      if (sofort) return Promise.resolve();
      const p = punkt(ort);
      k.gruppe.position.x = p.ort[0] + 7;
      return b.setze(nr, ort, { dauer: 0.55, huepfer: 3 });
    },
    /** Kiste zu einem Ort hüpfen lassen */
    async setze(nr, ort, { dauer = 0.42, bogen = 1.1, huepfer = 1, nach = 0 } = {}) {
      const k = kisten.get(nr);
      if (!k) return;
      k.ort = ort;
      k.ruht = false;
      const lauf = (k.lauf = (k.lauf ?? 0) + 1),
        p = punkt(ort);
      p.in.attach(k.gruppe);
      const a = k.gruppe.position.clone(),
        g0 = k.gruppe.scale.x,
        d0 = k.gruppe.rotation.z;
      if (huepfer > 1) bogen = 0.45;
      await w.lauf(
        dauer,
        (t) => {
          if (lauf !== k.lauf || !kisten.has(nr)) return;
          const z = punkt(k.ort),
            phase = (t * huepfer) % 1,
            hoch = t >= 1 ? 0 : 4 * phase * (1 - phase),
            quetsch = t >= 1 ? 1 : 1 + 0.12 * hoch - (phase < 0.12 || phase > 0.9 ? 0.09 : 0);
          k.gruppe.position.set(a.x + (z.ort[0] - a.x) * t, a.y + (z.ort[1] - a.y) * t + bogen * hoch, a.z + (z.ort[2] - a.z) * t);
          const g = g0 + (z.gross - g0) * t;
          k.gruppe.scale.set(g / Math.sqrt(quetsch), g * quetsch, g / Math.sqrt(quetsch));
          k.gruppe.rotation.z = d0 * (1 - t);
        },
        KURVE.gerade,
        nach,
      );
      if (lauf === k.lauf && kisten.has(nr)) stelleSofort(k);
    },
    /** Kiste folgt dem Finger (Punkt in der Welt) */
    trage(nr, p) {
      const k = kisten.get(nr);
      k.ruht = false;
      k.lauf = (k.lauf ?? 0) + 1;
      szene.attach(k.gruppe);
      k.gruppe.position.copy(p);
      k.gruppe.position.y -= 0.6 * k.gruppe.scale.x;
    },
    /** Neigung aus dem Verhältnis zur Grenze, -1 bis 1: links schwerer ist negativ */
    neige(v) {
      ziel = -v * 7.5 * GRAD;
    },
    wellen(k) {
      welleZiel = 0.035 + 0.075 * k;
    },
    waehle(nr) {
      gewaehlt = nr;
    },
    zeigeRampen(an) {
      for (const m of marken) m.m.visible = m.pfeil.visible = !!an[m.s];
    },
    stimmung(l) {
      for (const k of kisten.values()) if (k.ort.art === "bord") k.laune(l);
      kap.laune(l);
    },
    laune: (nr, l) => kisten.get(nr)?.laune(l),
    /** Schild mit umgerechneter Masse, bleibt bis zur nächsten Fahrt */
    beschrifte(nr, html, klein) {
      const k = kisten.get(nr);
      if (!k) return;
      hefte(k, html, klein);
      k.fest = true;
    },
    /** Fläche einer Kiste auf dem Schirm (für den Ring der Einführung) */
    flaeche(nr) {
      const k = kisten.get(nr);
      if (!k) return null;
      const o = k.gruppe.getWorldPosition(new THREE.Vector3()),
        g = k.gruppe.scale.x,
        a = w.schirm([o.x - 0.7 * g, o.y + 1.02 * g, o.z + 0.55 * g]),
        c = w.schirm([o.x + 0.7 * g, o.y, o.z + 0.55 * g]);
      return { x: a.x, y: a.y, b: c.x - a.x, h: c.y - a.y };
    },
    rampenFlaeche(s) {
      const p = punkt({ art: "rampe", s }).ort,
        g = L.rampe[2],
        a = w.schirm([p[0] - 0.95 * g, 0.15, p[2] - 0.85 * g]),
        c = w.schirm([p[0] + 0.95 * g, 0.15, p[2] + 0.85 * g]);
      return { x: a.x, y: Math.min(a.y, c.y) - 20, b: c.x - a.x, h: Math.abs(c.y - a.y) + 30 };
    },
    /** grobe Trefferfläche: welche der Kisten (Nummern) liegt unter dem Finger? */
    kisteUnter(e, nummern) {
      const t = w.treffer(e, nummern.map((n) => kisten.get(n)?.gruppe).filter(Boolean));
      if (t) return nummern.find((n) => kisten.get(n)?.gruppe === t.ding) ?? null;
      const q = r.$("bild").getBoundingClientRect(),
        x = e.clientX - q.left,
        y = e.clientY - q.top;
      for (const n of nummern) {
        const f = b.flaeche(n);
        if (f && x > f.x - 8 && x < f.x + f.b + 8 && y > f.y - f.h * 0.9 && y < f.y + f.h + 8) return n;
      }
      return null;
    },
    glockeUnter: (e) => !!w.treffer(e, [glocke]),
    /** Seite unter dem Finger: alles oberhalb des Stegs */
    seiteUnter(e) {
      const q = r.$("bild").getBoundingClientRect(),
        y = e.clientY - q.top,
        x = e.clientX - q.left;
      return y < w.schirm([0, 0, L.stegZ - 2.2]).y ? (x < w.schirm([0, 0, 0]).x ? "links" : "rechts") : null;
    },
    /** Ebene parallel zum Bild durch die Kiste: so bleibt sie beim Ziehen unter dem Finger */
    trageEbene(nr) {
      const n = w.kamera.getWorldDirection(new THREE.Vector3()).negate(),
        p = kisten.get(nr).gruppe.getWorldPosition(new THREE.Vector3());
      p.y += 0.6 * kisten.get(nr).gruppe.scale.x;
      p.addScaledVector(n, 2); // vor allem anderen
      return new THREE.Plane().setFromNormalAndCoplanarPoint(n, p);
    },
    async glockeLaeuten() {
      kap.arm(1);
      await w.warte(0.25);
      for (let i = 0; i < 2; i++) {
        r.klang.glocke(740);
        await w.lauf(0.42, (k) => (glocke.rotation.z = Math.sin(k * Math.PI * 2) * 0.5));
      }
      kap.arm(0);
    },
    kippe,
    fahre: ueberfahrt,
    ordne,
  };

  // ---- Kippen: ächzen, rutschen, platschen, auftauchen
  /**
   * Aufstellung im Wasser: links bleibt links, rechts bleibt rechts, wer zuletzt kam, steht vorn. Die Reihen stehen auf Lücke,
   * damit Zettel und Gesichter frei bleiben.
   */
  function wasserplaetze(viele) {
    const breit = L === LAGE.breit,
      spalten = breit ? (viele <= 3 ? viele : viele === 4 ? 2 : 3) : Math.min(2, viele),
      zeilen = Math.ceil(viele / spalten),
      g = 1.6,
      dx = breit ? 2.75 : 2.4,
      dz = L === LAGE.hoch ? 5.4 : breit ? 3.5 : 3.3,
      luecke = zeilen > 1 ? dx * 0.25 : 0,
      innen = 0.35 + dx / 2 + luecke;
    return {
      g,
      ort: (m) => {
        const z = Math.floor(m / spalten);
        return [innen + dx * (m % spalten) + (z % 2 ? luecke : -luecke), 0.6 + dz * z];
      },
      halb: Math.max(5.6, innen + dx * (spalten - 1) + luecke + 0.75 * g),
      tief: 0.6 + dz * (zeilen - 1) + 0.6 * g,
    };
  }
  async function kippe(seite, gueltig, zettel) {
    const v = seite === "links" ? 1 : -1;
    frei = true;
    b.stimmung("bang");
    r.klang.rausch({ dauer: 0.7, staerke: 0.12, von: 240, bis: 520, guete: 5 });
    const von = neigung;
    await w.lauf(0.75, (k) => (neigung = von + (v * 15 * GRAD - von) * k + Math.sin(k * 16) * 0.012), KURVE.sanft);
    if (!gueltig()) return;
    r.klang.ton(330, { dauer: 0.6, staerke: 0.1, bis: 180, art: "triangle" });
    await w.lauf(0.5, (k) => (neigung = v * (15 + 2 * Math.sin(k * 9)) * GRAD));
    if (!gueltig()) return;
    blick = "wasser";
    const alle = [...kisten.values()].filter((k) => k.ort.art === "bord"),
      hoch = L === LAGE.hoch,
      n = { links: 0, rechts: 0 };
    for (const k of alle) n[k.ort.s]++;
    const { g, ort, halb, tief } = wasserplaetze(Math.max(n.links, n.rechts));
    for (const k of kisten.values())
      if (k.ort.art !== "bord")
        void w
          .fahre(k.gruppe, { ort: [k.gruppe.position.x, 0.16, k.gruppe.position.z + 9] }, 0.6)
          .then(() => gueltig() && (k.gruppe.visible = false));
    for (const x of rampen) x.visible = false;
    void w.lauf(0.5, (k) => (steg.position.z = L.stegZ + 9 * k)).then(() => gueltig() && (steg.visible = false));
    // Ansicht: das Wasser vor der Fähre
    void w.zeige(
      { min: [-halb, 0, hoch ? -3 : -2.6], max: [halb, 3.4, tief], richtung: [0, 0.75, 1], rand: 10 },
      0.9,
    );
    void w.lauf(0.8, (k) => (neigung = v * (15 + 34 * k) * GRAD), KURVE.rein);
    void w.lauf(1.2, (k) => (faehre.position.z = -3.4 * k), KURVE.sanft, 0.5);
    await w.warte(0.3);
    if (!gueltig()) return;
    const zaehl = { links: 0, rechts: 0 };
    alle.sort((x, y) => v * (y.ort.s === "links" ? 1 : 0) - v * (x.ort.s === "links" ? 1 : 0));
    await Promise.all(
      alle.map(async (k, i) => {
        const s = k.ort.s,
          m = zaehl[s]++,
          [px, zz] = ort(m),
          zx = (s === "links" ? -1 : 1) * px;
        k.ruht = false;
        k.lauf = (k.lauf ?? 0) + 1;
        szene.attach(k.gruppe);
        const a = k.gruppe.position.clone(),
          d = k.gruppe.rotation.z,
          dreh = v * (1.2 + (i % 3) * 0.9);
        k.laune("bang");
        await w.lauf(
          0.62,
          (t) => {
            k.gruppe.position.set(a.x + (zx - a.x) * t, a.y + 2.6 * t * (1 - t) * 2 + (-0.9 - a.y) * t * t, a.z + (zz - a.z) * t);
            k.gruppe.rotation.z = d + dreh * t;
            k.gruppe.scale.setScalar(1 + (g - 1) * t);
          },
          KURVE.gerade,
          i * 0.09,
        );
        if (!gueltig()) return;
        r.klang.platsch();
        if (!w.ruhig) void w.funken([zx, 0.1, zz], [0xeaf6f0, 0xbfe3dd, 0x8fcac8], { n: 26, tempo: 4.2, dauer: 0.75, groesse: 0.17 });
        ringe(zx, zz);
        zettel(k.nr);
        k.gruppe.visible = false;
        await w.warte(0.3);
        if (!gueltig()) return;
        k.gruppe.visible = true;
        k.laune("empoert");
        k.ort = { art: "wasser", x: zx, z: zz, v: i };
        await w.lauf(
          0.7,
          (t) => {
            k.gruppe.position.set(zx, -1.5 + (1.5 - 0.14 * g) * t, zz);
            k.gruppe.rotation.z = Math.sin(t * 8) * 0.22 * (1 - t);
          },
          KURVE.feder,
        );
        if (gueltig()) k.schwimmt = true;
      }),
    );
    if (!gueltig()) return;
    kap.laune("empoert");
    await w.lauf(0.9, (k) => (neigung = v * 49 * GRAD * (1 - k) * Math.cos(k * 5)), KURVE.raus);
    neigung = ziel = 0;
    frei = false;
  }
  function ringe(x, z) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 40),
      new THREE.MeshBasicMaterial({ color: 0xf2faf5, transparent: true, opacity: 0.8, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.12, z);
    szene.add(m);
    void w
      .lauf(
        1.1,
        (k) => {
          m.scale.setScalar(0.4 + 2.2 * k);
          m.material.opacity = 0.8 * (1 - k);
        },
        KURVE.raus,
      )
      .then(() => w.entsorge(m));
  }

  // ---- Überfahrt zum Zirkus
  async function ueberfahrt(gueltig, viele) {
    blick = "drueben";
    b.stimmung("froh");
    r.klang.rausch({ dauer: 1.6, staerke: 0.1, von: 260, bis: 420, art: "lowpass" });
    const quer = r.frei().b > r.frei().h;
    for (const k of kisten.values()) if (k.ort.art !== "bord") k.laune("empoert");
    void w.zeige(
      quer
        ? { min: [-8.4, 0, -17], max: [8.4, 7.4, -8], richtung: [0, 0.36, 1], rand: 8 }
        : { min: [-6, 0, -17], max: [6, 8, -5], richtung: [0, 0.42, 1], rand: 8 },
      2.2,
    );
    await w.lauf(2.1, (k) => (faehre.position.z = -9.6 * k));
    if (!gueltig()) return;
    r.klang.klack();
    for (const k of kisten.values()) if (k.ort.art !== "bord") k.gruppe.visible = false;
    const an = [...kisten.values()].filter((k) => k.ort.art === "bord"),
      reihen = an.length > 8 ? 2 : 1,
      je = Math.ceil(an.length / reihen);
    await Promise.all(
      an.map(async (k, i) => {
        k.lauf = (k.lauf ?? 0) + 1;
        k.ruht = false;
        const hinten = reihen === 2 && i < je,
          m = hinten || reihen === 1 ? je : an.length - je,
          x = ((i % je) - (m - 1) / 2) * (reihen === 2 ? 1.75 : 1.46);
        szene.attach(k.gruppe);
        await w.fahre(
          k.gruppe,
          { ort: [x, hinten ? 0.6 : 0.46, (hinten ? -16.6 : -14.2) + 0.022 * x * x], bogen: 1.7 },
          0.45,
          KURVE.gerade,
          i * 0.09,
        );
        if (gueltig()) r.klang.fang(i);
      }),
    );
    if (!gueltig()) return;
    // Die Fähre legt wieder ab und gibt den Blick frei
    await w.lauf(0.8, (k) => faehre.position.set(quer ? -10.6 * k : 0, 0, -9.6 + (quer ? 2.4 : 7) * k));
    if (!gueltig()) return;
    if (!viele) return;
    zelt.userData.tuer.material.color.set(0xffcf6b);
    lichter.material.color.set(0xffe08a);
    r.klang.jubel();
    const FARBEN = [ROT, GOLD, 0x3aa7a0, 0x6b5a8e, CREME];
    if (!w.ruhig) for (const x of [-4.5, 0, 4.5]) void w.funken([x, 3.4, -15], FARBEN, { n: 46, tempo: 6, dauer: 2.1, groesse: 0.24, schwere: 5 });
    await w.warte(0.7);
  }

  let speit = 2;
  const ab = w.jeBild((dt, t) => {
    uWasser.uZeit.value = t;
    welle += (welleZiel - welle) * (1 - Math.exp(-dt * 1.5));
    uWasser.uWelle.value = welle;
    if (!kap) return;
    const fern = w.kamera.position.distanceTo(faehre.position);
    szene.fog.near = fern + 5;
    szene.fog.far = fern + 58;
    if (!frei) {
      // Feder: die Fähre schwingt weich in die neue Lage
      const n = Math.max(1, Math.ceil(dt / 0.02));
      for (let i = 0; i < n; i++) {
        schwung += ((ziel - neigung) * 38 - schwung * 5.2) * (dt / n);
        neigung += schwung * (dt / n);
      }
    }
    const wiege = w.ruhig ? 0 : welle;
    faehre.rotation.z = neigung + 0.11 * wiege * Math.sin(t * 1.5);
    faehre.rotation.x = 0.16 * wiege * Math.sin(t * 1.15 + 1);
    faehre.position.y = 0.45 * wiege * Math.sin(t * 1.3);
    schaum.position.set(faehre.position.x, 0.06 + welle * 1.2, faehre.position.z);
    schaum.scale.setScalar(1 + 0.012 * Math.sin(t * 1.7));
    schaum.visible = Math.abs(neigung) < 0.16;
    kap.tick(dt, t);
    for (const g of rampen) g.position.y = 0.03 * Math.sin(t * 1.4 + g.position.x);
    for (const m of marken) if (m.pfeil.visible) m.pfeil.position.y = 1.05 + 0.14 * Math.sin(t * 4);
    for (const k of kisten.values()) {
      k.tick(dt, t);
      richteSchild(k);
      if (k.ort.art === "wasser" && k.schwimmt) {
        const a = k.ort;
        k.gruppe.position.y = -0.14 * k.gruppe.scale.x + 0.06 * Math.sin(t * 1.9 + a.v);
        k.gruppe.rotation.z = 0.06 * Math.sin(t * 1.5 + a.v * 2);
        k.gruppe.position.x = a.x + 0.07 * Math.sin(t * 0.8 + a.v);
      }
      if (k.ruht && k.ort.art === "steg") {
        const h = k.nr === gewaehlt ? 0.32 + 0.05 * Math.sin(t * 5) : 0,
          y = 0.16 + h;
        k.gruppe.position.y += (y - k.gruppe.position.y) * (1 - Math.exp(-dt * 14));
      }
    }
    // Ein nasses Tier spuckt Wasser
    speit -= dt;
    if (speit < 0) {
      speit = 1.6;
      const s = [...kisten.values()].filter((k) => k.schwimmt);
      if (s.length && !w.ruhig) {
        const k = s[Math.floor(t * 7) % s.length],
          p = k.gruppe.position;
        void w.funken([p.x, p.y + 1.6 * k.gruppe.scale.x, p.z + 0.5], [0xd7eeea, 0xa9d8d6], { n: 9, tempo: 1.7, dauer: 0.7, groesse: 0.1, hoch: 1 });
      }
    }
  });
  r.beiMass(ordne);
  b.beende = () => {
    ab();
    HAUT.replaceChildren();
  };
  return b;
}
