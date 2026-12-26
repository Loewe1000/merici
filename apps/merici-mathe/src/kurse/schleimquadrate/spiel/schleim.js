// Ein Schleim: weiches Quadrat mit genauer Seitenlänge. Verformt sich beim Rutschen, Verschmelzen und Steckenbleiben.
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export const HAUT = [
  { haut: 0xf4433f, kern: 0x9c1430 }, // Koralle
  { haut: 0xf7a400, kern: 0xb06000 }, // Bernstein
  { haut: 0x7d45e6, kern: 0x43179c }, // Veilchen
  { haut: 0x0d9fd6, kern: 0x04597f }, // Wasserblau
];
export const hoehe = (s) => 1.5 + 0.19 * s;

const N = 20,
  M = 7;
/** Gitterpunkte dichter am Rand, damit die Rundungen glatt sind */
const dicht = (t) => Math.sin((t * Math.PI) / 2) * 0.55 + t * 0.45;
function gitter() {
  const g = new THREE.BoxGeometry(2, 2, 2, N, M, N),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, dicht(p.getX(i)), dicht(p.getY(i)), dicht(p.getZ(i)));
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  return mergeVertices(g, 1e-4);
}
let grund = null;

/** Punkte des ruhenden Schleims mit Seite s: senkrechte Wände, runde Kanten, leicht gewölbt */
function forme(roh, ziel, s, h) {
  const R = Math.min(0.2 * s, 0.95),
    a = s / 2 - R,
    b = h / 2 - Math.min(R, h * 0.42),
    Ry = h / 2 - b;
  for (let i = 0; i < roh.length; i += 3) {
    const x = roh[i] * (s / 2),
      y = roh[i + 1] * (h / 2),
      z = roh[i + 2] * (s / 2),
      cx = Math.max(-a, Math.min(a, x)),
      cy = Math.max(-b, Math.min(b, y)),
      cz = Math.max(-a, Math.min(a, z));
    let dx = (x - cx) / R,
      dy = (y - cy) / Ry,
      dz = (z - cz) / R;
    const l = Math.hypot(dx, dy, dz) || 1,
      auf = Math.abs(roh[i]) > 0.999 || Math.abs(roh[i + 1]) > 0.999 || Math.abs(roh[i + 2]) > 0.999 ? l : 1;
    dx /= auf;
    dy /= auf;
    dz /= auf;
    const u = roh[i],
      v = roh[i + 2],
      oben = roh[i + 1] > 0 ? 1 : 0;
    ziel[i] = cx + dx * R;
    ziel[i + 1] = cy + dy * Ry + h / 2 + oben * 0.1 * h * (1 - u * u) * (1 - v * v);
    ziel[i + 2] = cz + dz * R;
  }
}

const weiss = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }),
  dunkel = () => new THREE.MeshStandardMaterial({ color: 0x1d1a2b, roughness: 0.3 });

/** art: Nummer in HAUT. Gruppe steht mit der Mitte ihrer Grundfläche im Ursprung */
export function baueSchleim(art, seite) {
  grund ??= gitter();
  const farbe = HAUT[art % HAUT.length],
    geo = grund.clone(),
    roh = grund.attributes.position.array,
    p = geo.attributes.position,
    ruhe = new Float32Array(roh.length),
    gruppe = new THREE.Group();
  const haut = new THREE.MeshPhysicalMaterial({
    color: farbe.haut,
    emissive: farbe.haut,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.1,
  });
  const koerper = new THREE.Mesh(geo, haut);
  koerper.castShadow = koerper.receiveShadow = true;
  koerper.frustumCulled = false;
  gruppe.add(koerper);
  // Bläschen im Inneren, bei verschmolzenen auch in der Farbe des anderen
  const blasen = new THREE.Group();
  gruppe.add(blasen);
  const stoffe = {};
  const blase = (f, x, y, z, r) => {
    stoffe[f] ??= new THREE.MeshStandardMaterial({ color: f, roughness: 0.4, emissive: f, emissiveIntensity: 0.25 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), stoffe[f]);
    b.position.set(x, y, z);
    b.scale.setScalar(r);
    blasen.add(b);
  };
  const muster = [
    [-0.33, 0.35, 0.3, 0.05],
    [0.35, 0.55, 0.16, 0.035],
    [0.3, 0.3, -0.34, 0.06],
    [-0.36, 0.6, -0.1, 0.03],
    [0.05, 0.25, 0.38, 0.03],
    [-0.12, 0.4, -0.38, 0.045],
  ];
  muster.forEach(([x, y, z, r]) => blase(farbe.kern, x, y, z, r));

  // Gesicht: Augen sitzen oben auf, der Mund vorn
  const gesicht = new THREE.Group(),
    W = weiss(),
    D = dunkel();
  gruppe.add(gesicht);
  const augen = [-1, 1].map((seit) => {
    const a = new THREE.Group(),
      ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), W),
      pupille = new THREE.Group(),
      stern = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), D),
      glanz = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), W);
    ball.castShadow = true;
    stern.scale.z = 0.35;
    stern.position.z = 0.86;
    glanz.position.set(-0.2, 0.24, 1.08);
    pupille.add(stern, glanz);
    pupille.rotation.x = -0.85; // schaut zur Kamera hinauf
    a.add(ball, pupille);
    a.userData = { seit, pupille };
    gesicht.add(a);
    return a;
  });
  const rohr = (r, d, bogen) => new THREE.Mesh(new THREE.TorusGeometry(r, d, 8, 16, bogen), D),
    lachen = rohr(1, 0.17, Math.PI),
    staunen = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10), D),
    zu = rohr(1, 0.17, Math.PI);
  lachen.rotation.z = Math.PI;
  staunen.scale.set(1, 1.15, 0.3);
  const muende = { froh: lachen, staunt: staunen, muede: zu };
  gesicht.add(lachen, staunen, zu);

  const z = {
    gruppe,
    art,
    seite,
    kippe: [0, 0], // neigt sich beim Rutschen nach hinten
    wabbel: 0, // Stärke, klingt ab
    platt: 1, // Höhe mal platt, Seite bleibt
    klemme: null, // { d: [x, z], wand, halb, k }: Vorderteil steckt im Spalt
    blick: [0, 0],
    phase: Math.random() * 6,
    alt: "",
    zwinker: 2 + Math.random() * 4,
    mund: "froh",
    /** neue Seite, sofort */
    setze(s) {
      z.seite = s;
      z.alt = "";
    },
    zeigeMund(m) {
      z.mund = m;
      for (const n in muende) muende[n].visible = n === m;
    },
    /** Bläschen des anderen Schleims kommen dazu */
    nimmAuf(anderer) {
      const f = HAUT[anderer.art % HAUT.length].haut;
      if (f === farbe.haut) return;
      const v = anderer.phase;
      for (let i = 0; i < 5; i++)
        blase(f, 0.36 * Math.cos(v + i * 1.26), 0.35 + 0.1 * (i % 3), 0.36 * Math.sin(v + i * 1.26), 0.05 + 0.012 * (i % 3));
    },
    durchsicht(o) {
      haut.opacity = 0.88 * o;
    },
    jeBild(dt, zeit) {
      z.wabbel *= Math.exp(-dt * 3.2);
      if (z.wabbel < 0.002) z.wabbel = 0;
      const s = z.seite,
        h = hoehe(s) * z.platt,
        atem = Math.sin(zeit * 1.7 + z.phase) * 0.012;
      const kennung = [s, h, z.kippe, z.wabbel, z.klemme?.k].join();
      if (kennung !== z.alt) {
        z.alt = kennung;
        forme(roh, ruhe, s, h);
        verforme(p.array, ruhe, z, h, zeit);
        p.needsUpdate = true;
        geo.computeVertexNormals();
        blasen.scale.set(s, h * 0.95, s);
        // Bläschen bleiben rund
        for (const b of blasen.children) {
          b.userData.r ??= b.scale.x;
          const r = b.userData.r * s;
          b.scale.set(r / s, r / (h * 0.95), r / s);
        }
      }
      const at = 1 + atem;
      koerper.scale.set(1, at, 1);
      setzeGesicht(s, h * at, dt);
    },
    weg() {
      gruppe.removeFromParent();
      geo.dispose();
      haut.dispose();
      W.dispose();
      D.dispose();
      for (const f in stoffe) stoffe[f].dispose();
      gruppe.traverse((d) => d !== koerper && d.geometry?.dispose());
    },
  };
  function setzeGesicht(s, h, dt) {
    const r = Math.min(0.92, 0.115 * s + 0.16),
      y = h * 1.06 + r * 0.28,
      tz = -s * (s < 3.6 ? 0.34 : 0.22),
      kx = z.kippe[0] * h,
      kz = z.kippe[1] * h;
    z.zwinker -= dt;
    if (z.zwinker < -0.13) z.zwinker = 2.5 + Math.random() * 4;
    const lid = z.mund === "muede" ? 0.12 : z.zwinker < 0 ? 0.12 : 1;
    let vx = 0,
      vz = 0;
    if (z.klemme) {
      vx = z.klemme.d[0] * z.klemme.k * 0.5;
      vz = z.klemme.d[1] * z.klemme.k * 0.3;
    }
    for (const a of augen) {
      a.position.set(a.userData.seit * r * 1.12 + kx + vx, y, tz + kz + vz);
      a.scale.set(r, r * lid, r);
      a.userData.pupille.rotation.set(-0.85 + z.blick[1] * 0.45, z.blick[0] * 0.55, 0);
    }
    const m = Math.min(0.62, 0.075 * s + 0.1);
    for (const n in muende) {
      const x = muende[n];
      x.position.set(vx * 0.4 + kx * 0.4, h * (n === "froh" ? 0.6 : 0.52), s / 2 - 0.02);
      if (n === "staunt") x.scale.set(m, m * 1.15, m * 0.3);
      else x.scale.setScalar(m * (n === "muede" ? 0.8 : 1));
    }
  }
  z.zeigeMund("froh");
  z.jeBild(0, 0);
  return z;
}

const glatt = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function verforme(p, ruhe, z, h, zeit) {
  const { wabbel, kippe, klemme, seite: s } = z;
  for (let i = 0; i < p.length; i += 3) {
    let x = ruhe[i],
      y = ruhe[i + 1],
      zz = ruhe[i + 2];
    const v = y / h;
    if (wabbel) {
      const w1 = 1 + wabbel * 0.16 * Math.sin(zeit * 17) * (0.35 + v),
        w2 = 1 + wabbel * 0.16 * Math.sin(zeit * 17 + 2.4) * (0.35 + v);
      x *= w1;
      zz *= w2;
      y *= 1 - wabbel * 0.2 * Math.sin(zeit * 17 + 1.2);
      y += wabbel * 0.12 * h * v * Math.sin(x * 2.2 + zeit * 21) * Math.sin(zz * 2 + zeit * 15);
    }
    x += kippe[0] * y;
    zz += kippe[1] * y;
    if (klemme) {
      const { d, wand, halb, k } = klemme,
        u = x * d[0] + zz * d[1],
        quer = x * d[1] + zz * d[0],
        vorn = Math.max(0, Math.min(1, (u + s * 0.15) / (s * 0.65))),
        u2 = u + k * vorn * vorn - k * 0.12 * (1 - vorn),
        eng = glatt(wand - 1.1, wand + 0.25, u2),
        grenze = s / 2 + (halb * 0.9 - s / 2) * eng,
        q2 = quer * (grenze / (s / 2)) * (1 + 0.05 * k * (1 - vorn));
      x = u2 * d[0] + q2 * d[1];
      zz = u2 * d[1] + q2 * d[0];
      y *= 1 - 0.22 * eng * Math.min(1, k / 2) - 0.03 * k * (1 - vorn);
    }
    p[i] = x;
    p[i + 1] = y;
    p[i + 2] = zz;
  }
}
