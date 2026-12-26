// Die Höhle: Lava, Ufer, Koboldnest, Mineneingang, Fackeln und alles, was sich darin von selbst bewegt.
import * as THREE from "three";
import { Teile, schein, wuerfel } from "./teile.js";

export const LAVA_Y = -2.7;
const FELS = "#6f5a92",
  FELS2 = "#8b74ab",
  FELS3 = "#574577",
  BODEN = "#9a86ad",
  MOOS = "#5fa98a";

// ---------- Lava ----------
const LAVA = /* glsl */ `
  vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  vec3 lava(vec2 p, float t) {
    vec2 q = p + .35 * vec2(sin(p.y * 1.1 + t * .35), cos(p.x * 1.2 - t * .3)), i = floor(q), f = fract(q), best;
    float a = 8., b = 8.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y)), z = h2(i + g);
      float d = length(g + .5 + .4 * sin(t * .22 + 6.28 * z) - f);
      if (d < a) { b = a; a = d; best = z; } else if (d < b) b = d;
    }
    float k = b - a, schale = step(.4, best.x);
    vec3 glut = mix(vec3(.96, .27, .04), vec3(1., .6, .13), smoothstep(.0, .7, 1. - a) + .16 * sin(t + best.y * 20.)),
      kruste = mix(vec3(.60, .17, .12), mix(vec3(.30, .08, .15), vec3(.40, .12, .18), best.y), smoothstep(.12, .42, k));
    kruste += vec3(.10, .05, .05) * smoothstep(.02, .3, (f.y - .5) * (best.x - .2)) * smoothstep(.2, .4, k);
    vec3 c = mix(glut, kruste, schale * smoothstep(.09, .17, k));
    return mix(vec3(1., .76, .27), c, smoothstep(.0, .08, k));
  }`;
/** fluss: der Lavafall. Sonst der See, der unter dem Steg fast erkaltet ist und bei glut = 1 aufglüht */
function lavaMat(fluss) {
  const farbe = fluss
    ? "vec3 c = mix(lava(v + vec2(0., t * 1.1), t), vec3(1., .72, .2), .35);"
    : `vec3 c = lava(v + vec2(t * .05, t * .03), t);
      float ruhe = (1. - smoothstep(5.6, 9.5, max(abs(o.x), abs(o.y)))) * (1. - .82 * glut);
      c = mix(c, vec3(.15, .06, .13) + c * vec3(.20, .10, .08), ruhe);
      c *= mix(1., .62, smoothstep(7., 17., length(o * vec2(.8, 1.))));`;
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, glut: { value: 0 } },
    vertexShader: `varying vec2 v; varying vec2 o;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.);
        o = w.xz;
        v = ${fluss ? "uv * vec2(2.4, 7.)" : "w.xz * .62"};
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform float t; uniform float glut; varying vec2 v; varying vec2 o; ${LAVA}
      void main() { ${farbe} gl_FragColor = vec4(c, 1.); }`,
  });
}

// ---------- Ufer und Kram ----------
export function baueHoehle(szene, ruhig) {
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), lavaMat(false));
  lava.rotation.x = -Math.PI / 2;
  lava.position.y = LAVA_Y;
  szene.add(lava);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 9, 1, 6), lavaMat(true));
  fall.position.set(-0.4, 1.6, -11.2);
  fall.rotation.x = -0.18;
  szene.add(fall);
  const rinne = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 5.2), fall.material);
  rinne.rotation.x = -Math.PI / 2 + 0.25;
  rinne.position.set(-0.4, -1.95, -8.7);
  szene.add(rinne);
  const r = wuerfel(5),
    w = new Teile(11),
    l = new Teile(12);

  // Ufer hinten links mit Mineneingang, hinten rechts mit Koboldnest, rechts mit Torfelsen
  const zack = (a) => a.map(([x, z]) => [x + (r() - 0.5) * 0.35, z + (r() - 0.5) * 0.35]);
  w.insel(
    zack([
      [-17, -15],
      [-1.7, -15],
      [-1.7, -6.9],
      [-3, -6.3],
      [-4.4, -6.4],
      [-5.3, -5.8],
      [-5.35, -4.4],
      [-5.4, -2.9],
      [-6.6, -2.2],
      [-8.2, -2.4],
      [-9.4, -1.2],
      [-11, -1.6],
      [-17, -1],
    ]),
    2.6,
    BODEN,
    { y: 0 },
  );
  w.insel(
    zack([
      [0.9, -15],
      [18, -15],
      [18, 0],
      [11, -0.2],
      [9.2, -1.4],
      [7.6, -2.6],
      [6.6, -4.4],
      [5.6, -6],
      [3.6, -6.5],
      [1.9, -6.2],
      [0.9, -7],
    ]),
    2.6,
    BODEN,
  );
  w.insel(
    zack([
      [5.25, 2.9],
      [5.25, 5.2],
      [6.2, 6.6],
      [8, 7.4],
      [18, 8],
      [18, -0.6],
      [10.5, 0],
      [8.2, 0.7],
      [6.4, 1.8],
    ]),
    2.6,
    BODEN,
  );
  // kleine Inseln vorne
  for (const [x, z, s] of [
    [-7.8, 3.6, 1.5],
    [-9.8, 6.4, 1.9],
    [-6.9, 7.6, 1.1],
    [-11.5, 1.6, 1.5],
    [6.2, 9.6, 1.3],
    [-6, 10.4, 1.2],
  ]) {
    w.fels(s, FELS2, { x, y: LAVA_Y + 0.35, z, sy: 0.6 });
    w.fels(s * 0.6, FELS, { x: x + s * 0.7, y: LAVA_Y + 0.3, z: z + 0.5 * s });
    if (s > 1) kristalle(x - 0.1, LAVA_Y + 0.35 + s * 0.5, z, s * 0.55, x < -7 ? "#58d6e6" : "#e58af0");
  }
  function kristalle(x, y, z, s, f) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.35 + r(),
        n = i ? 0.45 + r() * 0.3 : 1;
      w.kristall(0.24 * s * (i ? 0.75 : 1.1), 1.5 * s * n, f, {
        x: x + Math.cos(a) * 0.3 * s * (i ? 1 : 0),
        y,
        z: z + Math.sin(a) * 0.3 * s * (i ? 1 : 0),
        rz: i ? -Math.cos(a) * 0.5 : 0.05,
        rx: i ? Math.sin(a) * 0.5 : 0,
      });
    }
  }
  const pilz = (x, z, s, f = "#ff7b5c", y = 0.12) => {
    w.zyl(0.09 * s, 0.13 * s, 0.4 * s, "#fff0d8", { x, y: y + 0.2 * s, z });
    w.kegel(0.34 * s, 0.3 * s, f, { x, y: y + 0.5 * s, z, n: 8 });
    w.ball(0.055 * s, "#fff3dd", { x: x + 0.12 * s, y: y + 0.52 * s, z: z + 0.14 * s, fein: 0 });
    w.ball(0.045 * s, "#fff3dd", { x: x - 0.14 * s, y: y + 0.5 * s, z: z + 0.12 * s, fein: 0 });
  };

  // Felswand hinten und an den Seiten, unten warm angeleuchtet
  for (let i = 0; i < 46; i++) {
    const x = -18 + i * 0.8;
    if (x > -2 && x < 1.3) continue;
    const h = 1.6 + r() * 1.5;
    w.fels(h, [FELS, FELS2, FELS3][i % 3], { x, y: h * 0.4, z: -11.2 - r() * 1.6, sy: 1.5 });
    w.fels(h * 1.1, FELS3, { x: x + 0.4, y: 3.5 + r(), z: -13.4, sy: 1.5 });
  }
  for (let i = 0; i < 9; i++) {
    w.fels(1.5 + r(), i % 2 ? FELS : FELS2, { x: -13.6 - r(), y: 0.6, z: -10 + i * 1.1, sy: 1.4 });
    w.fels(1.5 + r(), i % 2 ? FELS2 : FELS, { x: 13.4 + r(), y: 0.8, z: -10 + i * 2, sy: 1.5 });
  }
  w.fels(1.7, FELS2, { x: -2.6, y: 1, z: -11, sy: 1.8 });
  w.fels(1.6, FELS2, { x: 1.9, y: 1.1, z: -11, sy: 1.9 });
  // Moos, Kiesel, Pilze, Kristalle
  for (let i = 0; i < 34; i++) {
    const li = i % 2,
      x = li ? -5.8 - r() * 7.5 : 2 + r() * 10.5,
      z = -6.8 - r() * 3.6;
    if (Math.abs(x + 9) < 1.4) continue;
    if (i % 3 === 0) w.ball(0.55 + r() * 0.5, MOOS, { x, y: 0.03, z, sy: 0.16 });
    else w.fels(0.13 + r() * 0.22, FELS2, { x, y: 0.12, z });
  }
  for (const [x, z, s, f] of [
    [-3.1, -8.6, 1.35, "#58d6e6"],
    [-12, -4, 1.4, "#58d6e6"],
    [2.6, -8.9, 1.2, "#e58af0"],
    [11.9, -4.2, 1.5, "#e58af0"],
    [-6.2, -9.2, 1, "#7fe39a"],
    [12, 1.4, 1.1, "#58d6e6"],
    [10.6, 6.2, 1, "#e58af0"],
  ])
    kristalle(x, 0.05, z, s, f);
  for (const [x, z, s] of [
    [-10.6, -2.6, 1.3],
    [-10, -2.1, 0.9],
    [-11.2, -2.2, 0.8],
    [-6, -3.1, 0.8],
    [3.4, -7.2, 1.1],
    [3.9, -7.6, 0.8],
    [6.8, 5.9, 1],
    [7.3, 6.2, 0.7],
    [-4, -7.2, 1],
    [-3.5, -7, 0.7],
    [10, -1.3, 1],
  ])
    pilz(x, z, s, s > 0.95 ? "#ff7b5c" : "#ffb648");
  // Tropfsteine am Rand
  for (const [x, z, h] of [
    [-7.6, -9.6, 1.9],
    [5.2, -9.6, 1.7],
    [10.8, -9.4, 2.3],
    [-11.8, -7.6, 1.7],
  ])
    w.kegel(0.45, h, FELS2, { x, y: h / 2, z, wackel: 0.06 });

  // Mineneingang: Holzrahmen, Schienen, Lore mit Kristallen
  const HOLZ = "#a8693d",
    HOLZ2 = "#7d4a2c",
    EISEN = "#59607a";
  w.kiste(2.2, 2.4, 0.3, "#1c1030", { x: -9.2, y: 1.2, z: -9.75 });
  w.kiste(0.36, 2.7, 0.4, HOLZ, { x: -10.35, y: 1.3, z: -9.45, rz: 0.06 });
  w.kiste(0.36, 2.7, 0.4, HOLZ, { x: -8.05, y: 1.3, z: -9.45, rz: -0.06 });
  w.kiste(3, 0.42, 0.5, HOLZ2, { x: -9.2, y: 2.75, z: -9.4 });
  for (let i = 0; i < 9; i++) w.kiste(1.35, 0.09, 0.22, HOLZ2, { x: -9.2 + i * i * 0.028, y: 0.06, z: -9 + i * 0.55, ry: -i * 0.05 });
  for (const d of [-0.42, 0.42])
    for (let i = 0; i < 8; i++)
      w.kiste(0.09, 0.1, 0.62, "#b9c0d8", { x: -9.2 + d + (i * i + i) * 0.028, y: 0.15, z: -8.75 + i * 0.55, ry: -0.06 - i * 0.045 });
  const lx = -8.95,
    lz = -7.2;
  w.kiste(1.15, 0.62, 1.4, EISEN, { x: lx, y: 0.72, z: lz, wackel: 0.03 });
  w.kiste(1.3, 0.12, 1.55, "#8d95b5", { x: lx, y: 1.06, z: lz });
  for (const [a, b] of [
    [-0.42, -0.45],
    [0.42, -0.45],
    [-0.42, 0.45],
    [0.42, 0.45],
  ])
    w.zyl(0.24, 0.24, 0.12, "#3a3f55", { x: lx + a, y: 0.34, z: lz + b, rz: Math.PI / 2, n: 10 });
  for (let i = 0; i < 7; i++)
    w.ball(0.26, ["#58d6e6", "#ffd45c", "#e58af0"][i % 3], { x: lx + (r() - 0.5) * 0.75, y: 1.14 + r() * 0.12, z: lz + (r() - 0.5) * 1, fein: 0 });
  const fass = (x, z, f = HOLZ) => {
    w.zyl(0.36, 0.36, 0.85, f, { x, y: 0.5, z, n: 10 });
    for (const y of [0.25, 0.75]) w.zyl(0.39, 0.39, 0.09, EISEN, { x, y, z, n: 10 });
  };
  fass(-7, -8.9);
  fass(-6.4, -8.5, "#b97845");
  w.kiste(0.8, 0.7, 0.8, "#c08a52", { x: -11.4, y: 0.4, z: -6.1, ry: 0.4 });
  w.kiste(0.55, 0.5, 0.55, HOLZ, { x: -11.3, y: 1, z: -6.1, ry: 0.9 });

  // Koboldnest: Bretterbude, Kessel, Schatzhaufen, Fahne
  w.kiste(3, 0.22, 2.4, HOLZ2, { x: 8.7, y: 0.2, z: -8.3, ry: -0.2 });
  for (let i = 0; i < 7; i++)
    w.kiste(0.42, 2.1 + r() * 0.35, 0.14, i % 2 ? HOLZ : "#93582f", {
      x: 7.35 + i * 0.44,
      y: 1.3,
      z: -9.35 + i * 0.09,
      ry: -0.2,
      rz: (r() - 0.5) * 0.08,
    });
  for (let i = 0; i < 6; i++)
    w.kiste(0.62, 0.12, 2.5, i % 2 ? "#a24fc0" : "#ffcf5c", { x: 7.15 + i * 0.6, y: 2.66 - i * 0.03, z: -8.5 + i * 0.12, rx: 0.42, ry: -0.2 });
  w.zyl(0.09, 0.09, 2.2, HOLZ2, { x: 7.1, y: 1.1, z: -7.35 });
  w.zyl(0.09, 0.09, 2.2, HOLZ2, { x: 10.2, y: 1.1, z: -6.75 });
  w.ball(0.62, "#3b3350", { x: 5, y: 0.75, z: -8, sy: 0.85 });
  w.ring(0.56, 0.09, "#6a5d86", { x: 5, y: 1.15, z: -8, rx: Math.PI / 2 });
  l.zyl(0.52, 0.52, 0.06, "#8df25e", { x: 5, y: 1.14, z: -8, n: 12 });
  for (const a of [0, 2, 4]) {
    w.zyl(0.09, 0.12, 0.7, HOLZ2, { x: 5 + Math.cos(a) * 0.45, y: 0.2, z: -8 + Math.sin(a) * 0.45, rz: 1.3, ry: a });
  }
  const muenzen = (x, z, s) => {
    w.ball(1 * s, "#f4b63a", { x, y: 0.1, z, sy: 0.55, fein: 2, wackel: 0.06, rauh: 0.1 });
    for (let i = 0; i < 16; i++) {
      const a = r() * 6.3,
        d = Math.sqrt(r()) * 1.15 * s;
      w.zyl(0.14, 0.14, 0.05, i % 3 ? "#ffd75e" : "#ffe99a", {
        x: x + Math.cos(a) * d,
        y: 0.12 + (1.15 * s - d) * 0.45,
        z: z + Math.sin(a) * d,
        rx: r(),
        rz: r(),
        n: 9,
      });
    }
    w.ball(0.2 * s, "#ff5f7e", { x: x + 0.3 * s, y: 0.6 * s, z: z + 0.2, fein: 0 });
    w.ball(0.18 * s, "#58d6e6", { x: x - 0.35 * s, y: 0.52 * s, z: z + 0.3, fein: 0 });
  };
  muenzen(10.9, -5.6, 1.1);
  w.kiste(0.9, 0.5, 0.6, "#a5522f", { x: 9.6, y: 0.35, z: -4.4, ry: 0.5 });
  w.kiste(0.95, 0.14, 0.65, "#ffcf5c", { x: 9.6, y: 0.62, z: -4.4, ry: 0.5 });
  // Knochen
  for (const [x, z, a] of [
    [5.8, -7, 0.5],
    [4.3, -9.2, 2],
  ]) {
    w.zyl(0.05, 0.05, 0.6, "#fff0d8", { x, y: 0.16, z, rz: Math.PI / 2, ry: a });
    for (const d of [-1, 1]) w.ball(0.1, "#fff0d8", { x: x + Math.cos(a) * 0.3 * d, y: 0.16, z: z - Math.sin(a) * 0.3 * d, fein: 0 });
  }

  // Anleger zum Steg, Laternenkette am Nest, Fahnen
  for (let i = 0; i < 3; i++)
    w.kiste(0.3, 0.12, 1.5 + r() * 0.2, i % 2 ? HOLZ : HOLZ2, { x: -5.95 + i * 0.34, y: 0.16 - i * 0.03, z: -4, ry: (r() - 0.5) * 0.1 });
  for (const z of [-4.85, -3.15]) {
    w.zyl(0.08, 0.1, 1, HOLZ2, { x: -5.75, y: 0.5, z });
    w.ball(0.12, "#ffc94f", { x: -5.75, y: 1.04, z, fein: 0 });
  }
  const kette = (a, b, tief, n) => {
    for (let i = 0; i <= n * 3; i++) {
      const t = i / n / 3,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[2] + (b[2] - a[2]) * t,
        y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * tief;
      w.ball(0.045, "#4a2c20", { x, y, z, fein: 0 });
      if (i % 3 === 1) l.ball(0.17, ["#ffd45c", "#ff8a5c", "#8df25e", "#7fdcff"][((i - 1) / 3) % 4], { x, y: y - 0.2, z, sy: 1.25, fein: 1 });
    }
  };
  w.zyl(0.09, 0.11, 2.5, HOLZ2, { x: 3.1, y: 1.2, z: -8.2 });
  kette([3.1, 2.4, -8.2], [7.1, 2.2, -7.35], 0.7, 6);
  kette([-8.05, 2.6, -9.2], [-4.4, 2.2, -8.8], 0.6, 4);
  w.zyl(0.09, 0.11, 2.3, HOLZ2, { x: -4.4, y: 1.1, z: -8.8 });
  // Drachengerippe vorn in der Lava
  const KN = "#f3e3c6",
    KN2 = "#d9c19c";
  for (let i = 0; i < 6; i++) {
    const g = 1.5 - Math.abs(i - 2) * 0.22,
      x = -1.9 + i * 1.02,
      z = 8 + Math.sin(i * 0.8) * 0.35;
    w.ring(g, 0.13, i % 2 ? KN : KN2, { x, y: LAVA_Y + 0.1, z, ry: Math.PI / 2 + 0.12, bogen: Math.PI, n: 9 });
    w.fels(0.32, KN2, { x, y: LAVA_Y + g + 0.12, z, sy: 0.8 });
  }
  w.fels(0.95, KN, { x: -4.1, y: LAVA_Y + 0.75, z: 7.9, sx: 1.25, sy: 0.75, wackel: 0.06 });
  w.fels(0.6, KN2, { x: -5.15, y: LAVA_Y + 0.5, z: 8.15, sx: 1.4, sy: 0.6, wackel: 0.05 });
  for (const d of [-1, 1]) {
    w.kegel(0.2, 1.1, KN2, { x: -3.5, y: LAVA_Y + 1.5, z: 7.9 + d * 0.55, rz: -0.9, rx: d * 0.3, n: 6 });
    w.ball(0.24, "#3a1430", { x: -4.55, y: LAVA_Y + 1, z: 7.9 + d * 0.42, fein: 1 });
  }
  // Floß mit Laterne und Kisten, links vom Steg
  const fl = new Teile(33);
  for (let i = 0; i < 5; i++) fl.zyl(0.2, 0.2, 2.1 + (i % 2) * 0.2, i % 2 ? HOLZ : "#93582f", { x: i * 0.38 - 0.76, y: 0, rx: Math.PI / 2, n: 7 });
  for (const z of [-0.7, 0.7]) fl.kiste(2.1, 0.09, 0.2, HOLZ2, { y: 0.2, z });
  fl.zyl(0.06, 0.08, 1.5, HOLZ2, { x: 0.55, y: 0.85, z: -0.6 })
    .kiste(0.5, 0.07, 0.07, HOLZ2, { x: 0.35, y: 1.55, z: -0.6 })
    .kiste(0.55, 0.5, 0.55, "#c08a52", { x: -0.35, y: 0.45, z: -0.35, ry: 0.3 })
    .ball(0.2, "#58d6e6", { x: -0.35, y: 0.78, z: -0.35, fein: 0 })
    .ball(0.16, "#e58af0", { x: -0.12, y: 0.75, z: -0.25, fein: 0 })
    .ball(0.3, "#f4b63a", { x: 0.1, y: 0.25, z: 0.5, sy: 0.6 });
  const floss = new THREE.Group();
  floss.add(fl.netz(), new Teile(34).ball(0.16, "#ffe58a", { x: 0.14, y: 1.33, z: -0.6 }).netz({ leucht: true }));
  const fs = schein("#ffc35a", 2.2, 0.55);
  fs.position.set(0.14, 1.33, -0.55);
  floss.add(fs);
  floss.position.set(-6.7, LAVA_Y + 0.4, 0.3);
  floss.rotation.y = 0.5;
  szene.add(floss);

  // Fackeln
  const flammen = [];
  for (const [x, z, y] of [
    [-4.7, -7.9, 0],
    [3.1, -6.8, 0],
    [-11.4, -4.9, 0],
    [6.7, -5.4, 0],
    [5.9, 6.3, 0],
    [8.2, 0.9, 0],
  ]) {
    w.zyl(0.08, 0.11, 1.5, HOLZ2, { x, y: y + 0.75, z });
    w.zyl(0.24, 0.14, 0.24, EISEN, { x, y: y + 1.55, z, n: 6 });
    const f = new THREE.Group();
    f.position.set(x, y + 1.68, z);
    f.add(new Teile(3).kegel(0.2, 0.62, "#ff9a2e", { y: 0.28, n: 5 }).kegel(0.11, 0.4, "#fff0a0", { y: 0.2, z: 0.1, n: 5 }).netz({ leucht: true }));
    const s = schein("#ff9440", 2.6, 0.42);
    s.position.y = 0.3;
    f.add(s);
    szene.add(f);
    flammen.push(f);
  }
  szene.add(w.netz(), l.netz({ leucht: true }));
  const glut = schein("#ff7a2a", 7, 0.5);
  glut.position.set(-0.4, 0, -9.6);
  szene.add(glut);
  const nestLicht = new THREE.PointLight("#9dff6a", 9, 6);
  nestLicht.position.set(5, 2, -7.4);
  szene.add(nestLicht);
  for (const [x, y, z, k] of [
    [6.3, 2, -4.9, 16],
    [6.1, 2, 5.6, 8],
    [-6.4, 2.4, -7, 12],
  ]) {
    const p = new THREE.PointLight("#ffa04a", k, 7, 1.6);
    p.position.set(x, y, z);
    szene.add(p);
  }

  // Glutfische springen aus der Lava, Blasen steigen auf und platzen
  const fische = [
    [-6.4, 3.6, 0.9, 0],
    [6.1, 0.9, 0.7, 3.1],
    [4.6, 6.6, 1.1, 5.2],
    [-1.4, 6.3, 1, 7.4],
  ].map(([x, z, s, ab], i) => {
    const g = new Teile(60 + i)
      .ball(0.34, "#ff7a2e", { sx: 1.7, sy: 0.9, sz: 0.7 })
      .ball(0.24, "#ffd45c", { x: 0.16, y: -0.12, sx: 1.4, sy: 0.7, sz: 0.75 })
      .kegel(0.3, 0.5, "#e8452e", { x: -0.72, rz: -Math.PI / 2, sz: 0.35, n: 5 })
      .kegel(0.2, 0.4, "#e8452e", { y: 0.36, x: -0.05, rz: 0.5, sz: 0.35, n: 5 })
      .ball(0.09, "#fff6d8", { x: 0.38, y: 0.1, z: 0.18 })
      .ball(0.045, "#2a1c3f", { x: 0.43, y: 0.12, z: 0.24, fein: 0 })
      .netz();
    const o = new THREE.Group();
    o.add(g);
    o.scale.setScalar(s);
    o.visible = false;
    szene.add(o);
    return { o, x, z, ab, d: i % 2 ? -1 : 1 };
  });
  const BL = 16,
    blasen = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshBasicMaterial({ color: "#ffb43c" }), BL),
    bo = new THREE.Object3D(),
    bp = [...Array(BL)]
      .map((_, i) => ({ x: -8 + r() * 16, z: -4 + r() * 13, ab: r() * 4, s: 0.6 + r() * 0.8 }))
      .map((b, i) => (Math.abs(b.x) < 6.4 && b.z < 6.4 ? { ...b, x: (i % 2 ? 1 : -1) * (6.6 + (i % 4) * 0.7) } : b));
  blasen.frustumCulled = false;
  szene.add(blasen);

  // Fledermäuse
  const fleder = [0, 1, 2].map((i) => {
    const g = new THREE.Group(),
      k = new Teile(20 + i)
        .ball(0.13, "#3a2a55", { fein: 0 })
        .kegel(0.05, 0.13, "#3a2a55", { x: 0.06, y: 0.14 })
        .kegel(0.05, 0.13, "#3a2a55", { x: -0.06, y: 0.14 })
        .netz({ schatten: false });
    g.add(k);
    const fl = [1, -1].map((d) => {
      const p = new THREE.Group();
      p.add(new Teile(30).kiste(0.42, 0.03, 0.24, "#54407a", { x: 0.24 * d }).netz({ schatten: false }));
      g.add(p);
      return p;
    });
    szene.add(g);
    return { g, fl, i };
  });
  // Aufsteigende Glut
  const N = ruhig ? 0 : 36,
    gp = new Float32Array(N * 3),
    gv = [...Array(N)].map(() => 0.4 + r() * 0.9);
  for (let i = 0; i < N; i++) {
    const x = -10 + r() * 21;
    gp.set([x, LAVA_Y + r() * 7, Math.abs(x) < 6 ? 6 + r() * 4 : -8 + r() * 17], i * 3);
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute("position", new THREE.BufferAttribute(gp, 3));
  const funken = new THREE.Points(
    gg,
    new THREE.PointsMaterial({ color: "#ffc35a", size: 0.085, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  funken.frustumCulled = false;
  if (N) szene.add(funken);

  const tick = (dt, t) => {
    const z = ruhig ? 0 : t;
    lava.material.uniforms.t.value = z;
    fall.material.uniforms.t.value = z;
    bp.forEach((b, i) => {
      const p = ((z + b.ab) % 4) / 4,
        g = p < 0.8 ? b.s * Math.sin((p / 0.8) * 1.5) : 0;
      bo.position.set(b.x, LAVA_Y - 0.05 + p * 0.12, b.z);
      bo.scale.set(g, g * 0.75, g);
      bo.updateMatrix();
      blasen.setMatrixAt(i, bo.matrix);
    });
    blasen.instanceMatrix.needsUpdate = true;
    if (ruhig) return;
    floss.position.y = LAVA_Y + 0.4 + Math.sin(t * 1.1) * 0.06;
    floss.rotation.z = Math.sin(t * 0.9) * 0.04;
    floss.rotation.x = Math.cos(t * 0.7) * 0.03;
    for (const f of fische) {
      const p = ((t + f.ab) % 9) / 1.15;
      f.o.visible = p < 1;
      if (p < 1) {
        f.o.position.set(f.x + f.d * (p - 0.5) * 2, LAVA_Y - 0.3 + Math.sin(p * Math.PI) * 2.1, f.z);
        f.o.rotation.set(0, f.d > 0 ? 0 : Math.PI, (0.5 - p) * 2.2);
      }
    }
    flammen.forEach((f, i) => {
      f.scale.set(1 + 0.1 * Math.sin(t * 9 + i), 1 + 0.18 * Math.sin(t * 11 + i * 2), 1);
      f.rotation.z = 0.1 * Math.sin(t * 5 + i);
    });
    fleder.forEach(({ g, fl, i }) => {
      const a = t * (0.3 + i * 0.07) + i * 2.1;
      g.position.set(Math.cos(a) * (7 + i * 1.6), 3 + Math.sin(t + i) * 0.4, -8 + Math.sin(a) * 1.8);
      g.rotation.y = -a;
      fl.forEach((p, k) => (p.rotation.z = (k ? -1 : 1) * Math.sin(t * 14 + i) * 0.7));
    });
    for (let i = 0; i < N; i++) {
      gp[i * 3 + 1] += gv[i] * dt;
      gp[i * 3] += Math.sin(t + i) * 0.12 * dt;
      if (gp[i * 3 + 1] > 4.5) gp[i * 3 + 1] = LAVA_Y;
    }
    gg.attributes.position.needsUpdate = true;
  };
  return Object.assign(tick, {
    glut(v) {
      lava.material.uniforms.glut.value = v;
    },
  });
}
