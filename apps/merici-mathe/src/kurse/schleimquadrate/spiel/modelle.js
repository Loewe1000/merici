// Modelle rund um das Labor: Wände, Platten, Tor, Pumpe, Messer, Wachroboter, Garten bei Nacht
import * as THREE from "three";
import { Bau, stoff } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";

/** Kammer innen, Wandstärke, Abstand der Kammermitten, Wandhöhe */
export const INNEN = 8.4,
  WAND = 2.2,
  RASTER = INNEN + WAND,
  HOCH = 1.25;
export const FARBE = {
  wand: 0x1f5563,
  wandOben: 0x2a6775,
  sockel: 0x234d58,
  pfosten: 0xf2a044,
  metall: 0xb9c7cc,
  dunkel: 0x22333b,
  an: 0x4fd08a,
  aus: 0xf2a044,
};

const kastenRund = (b, h, t, r = 0.18) => {
  const f = new THREE.Shape(),
    x = b / 2 - r,
    z = t / 2 - r;
  f.absarc(x, z, r, 0, Math.PI / 2);
  f.absarc(-x, z, r, Math.PI / 2, Math.PI);
  f.absarc(-x, -z, r, Math.PI, Math.PI * 1.5);
  f.absarc(x, -z, r, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(f, {
    depth: h - 0.16,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 2,
    curveSegments: 5,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.08, 0);
  return g;
};
export { kastenRund };

/** waende: [{ x, z, laengs: "x" | "z", breite (Öffnung, 0 = keine) }], ecken: [[x, z]] */
export function baueWaende(waende, ecken) {
  const b = new Bau();
  for (const [x, z] of ecken) b.kasten(WAND, HOCH, WAND, FARBE.wand, { p: [x, HOCH / 2, z], oben: FARBE.wandOben });
  for (const w of waende) {
    // Die Wand endet kurz vor der Kante, damit nichts in derselben Ebene liegt
    const frei = (INNEN - w.breite) / 2,
      teile = w.breite
        ? [
            [-1, frei - 0.1],
            [1, frei - 0.1],
          ]
        : [[0, INNEN]];
    for (const [seit, l] of teile) {
      const m = seit * (INNEN / 2 - l / 2),
        p = w.laengs === "x" ? [w.x + m, 0, w.z] : [w.x, 0, w.z + m],
        s = w.laengs === "x" ? [l, HOCH, WAND] : [WAND, HOCH, l];
      if (l > 0.01) b.kasten(...s, FARBE.wand, { p: [p[0], HOCH / 2, p[2]], oben: FARBE.wandOben });
      if (!seit) continue;
      // Kante der Öffnung: Hier misst man die Breite
      const k = Math.min(0.26, frei),
        n = seit * (w.breite / 2 + k / 2),
        q = w.laengs === "x" ? [w.x + n, w.z] : [w.x, w.z + n];
      b.kasten(...(w.laengs === "x" ? [k, HOCH + 0.1, WAND + 0.14] : [WAND + 0.14, HOCH + 0.1, k]), FARBE.pfosten, {
        p: [q[0], HOCH / 2 + 0.05, q[1]],
      });
    }
  }
  return b.netz();
}

/** Fliesen, die von unten leuchten */
export function bodenbild() {
  return leinwand(256, 256, (g, b) => {
    const v = g.createRadialGradient(b / 2, b / 2, 20, b / 2, b / 2, b * 0.75);
    v.addColorStop(0, "#f4fbf4");
    v.addColorStop(1, "#c5e2da");
    g.fillStyle = v;
    g.fillRect(0, 0, b, b);
    g.strokeStyle = "#a9cfc6";
    g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      g.beginPath();
      g.moveTo((i * b) / 4, 0);
      g.lineTo((i * b) / 4, b);
      g.moveTo(0, (i * b) / 4);
      g.lineTo(b, (i * b) / 4);
      g.stroke();
    }
  });
}

/** Druckplatte, genau so groß wie ihre Seite */
export function bauePlatte(seite) {
  const gruppe = new THREE.Group(),
    rand = new THREE.MeshStandardMaterial({ color: FARBE.aus, roughness: 0.5, emissive: FARBE.aus, emissiveIntensity: 0.15 }),
    flaeche = new THREE.MeshStandardMaterial({ color: 0x35525c, roughness: 0.55 });
  const unten = new THREE.Mesh(new THREE.BoxGeometry(seite, 0.3, seite), rand),
    oben = new THREE.Mesh(new THREE.BoxGeometry(seite - 0.5, 0.3, seite - 0.5), flaeche);
  unten.position.y = 0.15;
  oben.position.y = 0.17;
  unten.castShadow = unten.receiveShadow = oben.receiveShadow = true;
  // Pfeile zur Mitte: Hier wird gedrückt
  const b = new Bau();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      d = seite * 0.3;
    b.dazu(new THREE.ConeGeometry(0.42, 0.7, 3), 0x7fa0a9, { p: [Math.sin(a) * d, 0.34, Math.cos(a) * d], r: [-Math.PI / 2, 0, a], s: [1, 1, 0.12] });
  }
  const pfeile = b.netz({ schatten: false });
  gruppe.add(unten, oben, pfeile);
  return {
    gruppe,
    seite,
    hoehe: 0.34,
    an(ja) {
      rand.color.set(ja ? FARBE.an : FARBE.aus);
      rand.emissive.set(ja ? FARBE.an : FARBE.aus);
      rand.emissiveIntensity = ja ? 0.55 : 0.15;
      gruppe.position.y = ja ? -0.2 : 0;
    },
  };
}

/** Rolltor im Ausgang, versinkt im Boden. lampen: eine je Platte. laengs "z": Wand läuft in z-Richtung */
export function baueTor(breite, lampen, laengs) {
  const gruppe = new THREE.Group(),
    b = new Bau(),
    n = Math.max(3, Math.round(breite / 0.9));
  for (let i = 0; i < n; i++)
    b.dazu(kastenRund(breite / n - 0.06, 1.7, 0.5, 0.1), i % 2 ? 0xf4efe2 : 0xd8574b, { p: [(i + 0.5) * (breite / n) - breite / 2, 0, 0] });
  const tor = b.netz();
  gruppe.add(tor);
  const birnen = Array.from({ length: lampen }, (_, i) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xd8574b, emissive: 0xd8574b, emissiveIntensity: 0.6, roughness: 0.3 }),
      l = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), m);
    l.position.set(breite / 2 + 0.55 + i * 0.85, HOCH + 0.3, 0);
    if (l.position.x > INNEN / 2 + WAND / 2) l.position.x = -(breite / 2 + 0.55);
    gruppe.add(l);
    return m;
  });
  if (laengs === "z") gruppe.rotation.y = Math.PI / 2;
  return {
    gruppe,
    tor,
    lampe(i, an) {
      birnen[i].color.set(an ? FARBE.an : 0xd8574b);
      birnen[i].emissive.set(an ? FARBE.an : 0xd8574b);
    },
    offen(ja) {
      tor.position.y = ja ? -1.95 : 0;
    },
  };
}

/** Pumpe: Ring im Boden, Zylinder auf der Wand. Wand liegt bei -z */
export function bauePumpe() {
  const gruppe = new THREE.Group(),
    b = new Bau();
  b.ring(1.9, 0.16, 0x4a7fd6, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0], n: 40 });
  b.ring(1.1, 0.1, 0x8fb4ee, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0], n: 32 });
  const ring = b.netz({ schatten: false });
  const k = new Bau();
  k.rolle(0.85, 0.95, 0.4, 0x2c4f96, { p: [0, 0.2, 0], n: 28 });
  k.rolle(0.72, 0.72, 1.3, 0x4a7fd6, { p: [0, 0.95, 0], n: 28, oben: 0x7fa8ec });
  const zylinder = k.netz();
  const h = new Bau();
  h.rolle(0.13, 0.13, 1.1, FARBE.metall, { p: [0, 0.4, 0], n: 12 });
  h.dazu(new THREE.CapsuleGeometry(0.17, 1.3, 6, 12), 0xf4efe2, { p: [0, 1, 0], r: [0, 0, Math.PI / 2] });
  const griff = h.netz();
  const kopf = new THREE.Group();
  kopf.add(zylinder, griff);
  griff.position.y = 1.5;
  kopf.position.set(-INNEN / 2 + 1.2, HOCH, -INNEN / 2 - WAND / 2);
  // Schlauch von der Wand zum Ring
  const s = new Bau();
  const bahn = new THREE.CatmullRomCurve3(
    [
      [-3, HOCH + 0.35, -4.7],
      [-2.7, HOCH + 0.3, -4.2],
      [-2.5, 0.35, -3.75],
      [-1.9, 0.14, -2.6],
      [-1.3, 0.12, -1.4],
    ].map((p) => new THREE.Vector3(...p)),
  );
  s.dazu(new THREE.TubeGeometry(bahn, 24, 0.16, 8), 0x35404a);
  gruppe.add(ring, kopf, s.netz());
  return { gruppe, griff, kopf };
}

/** Hebelmesser: Der Arm liegt auf der Wand (bei -z), schwenkt über die Kammer und schlägt herunter. Rechts im Boden der Abfluss */
export function baueMesser() {
  const gruppe = new THREE.Group(),
    b = new Bau();
  b.kasten(INNEN / 2 - 0.5, 0.05, INNEN - 1.2, 0x6f8d92, { p: [INNEN / 4, 0.02, 0] });
  for (let i = 0; i < 9; i++) b.kasten(INNEN / 2 - 1, 0.05, 0.34, 0x24363d, { p: [INNEN / 4, 0.045, -3 + i * 0.75] });
  b.rolle(0.62, 0.7, 0.5, 0x7a3b46, { p: [0, HOCH + 0.25, -INNEN / 2 - WAND / 2], n: 24 });
  const a = new Bau();
  a.kasten(0.34, 0.34, 7.8, 0xd8574b, { p: [0, 0.35, 4.1], oben: 0xe8766a });
  a.dazu(new THREE.CapsuleGeometry(0.28, 1, 6, 12), 0x3a2430, { p: [0, 0.35, 8.3], r: [Math.PI / 2, 0, 0] });
  const klinge = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.75, 7.2),
    new THREE.MeshStandardMaterial({ color: 0xe6eef0, metalness: 0.75, roughness: 0.22 }),
  );
  klinge.position.set(0, -0.05, 4.1);
  klinge.castShadow = true;
  const kipp = new THREE.Group(),
    arm = new THREE.Group();
  kipp.add(a.netz(), klinge);
  kipp.position.y = 0.55;
  arm.add(kipp);
  arm.position.set(0, HOCH + 0.2, -INNEN / 2 - WAND / 2);
  gruppe.add(b.netz(), arm);
  return { gruppe, arm, kipp };
}

/** Der Wachroboter schläft auf seiner Ladeplatte. wach: 0 schläft, 1 blinzelt, 2 schaut, 3 Alarm */
export function baueRobo() {
  const gruppe = new THREE.Group(),
    b = new Bau();
  b.dazu(kastenRund(6.6, 0.3, 5.6, 0.8), 0x4a5d63, {});
  b.dazu(kastenRund(5.4, 0.12, 4.4, 0.6), 0x647b82, { p: [0, 0.28, 0] });
  gruppe.add(b.netz());
  const koerper = new THREE.Group(),
    k = new Bau();
  // Räder, Rumpf wie ein Ei, Bauchband
  for (const x of [-1.45, 1.45]) {
    k.dazu(new THREE.CapsuleGeometry(0.55, 0.9, 6, 16), 0x2b3238, { p: [x, 0.55, 0], r: [Math.PI / 2, 0, 0] });
    k.rolle(0.3, 0.3, 0.75, 0xf2a044, { p: [x * 1.12, 0.55, 0], r: [0, 0, Math.PI / 2], n: 18 });
  }
  k.kugel(1.7, 0xf3efe6, { p: [0, 1.75, 0], s: [1, 0.86, 0.9], n: 32, m: 22 });
  k.ring(1.62, 0.13, 0xe2574c, { p: [0, 1.55, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.92, 1], n: 40 });
  koerper.add(k.netz());
  const kopf = new THREE.Group(),
    q = new Bau();
  q.kugel(1.5, 0xfbf8f0, { p: [0, 0, 0], s: [1.12, 0.78, 0.92], n: 72, m: 48 });
  q.dazu(new THREE.SphereGeometry(1.5, 72, 48), 0x1c2a33, { p: [0, 0.12, 0.3], s: [0.9, 0.55, 0.8] });
  for (const x of [-1.62, 1.62]) q.rolle(0.34, 0.34, 0.3, 0xe2574c, { p: [x, 0, 0], r: [0, 0, Math.PI / 2], n: 18 });
  q.rolle(0.06, 0.06, 0.8, 0x9aa7ab, { p: [0, 1.45, -0.2], n: 8 });
  kopf.add(q.netz());
  kopf.position.set(0, 3.5, 0.15);
  const licht = (f) => new THREE.MeshBasicMaterial({ color: f, toneMapped: false }),
    augen = [-0.5, 0.5].map((x) => {
      const a = new THREE.Group(),
        m = licht(0x7fe3f2),
        auf = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.18, 6, 14), m),
        zu = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 6, 14, Math.PI), m);
      zu.rotation.z = Math.PI;
      auf.scale.z = zu.scale.z = 0.4;
      a.add(auf, zu);
      a.position.set(x, 0.38, 1.38);
      a.rotation.x = -0.5;
      a.userData = { auf, zu, m };
      kopf.add(a);
      return a;
    });
  const lampe = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x7c8a8f, emissive: 0xff3b30, emissiveIntensity: 0, roughness: 0.3 }),
  );
  lampe.position.set(0, 1.95, -0.2);
  kopf.add(lampe);
  koerper.add(kopf);
  koerper.position.y = 0.4;
  gruppe.add(koerper);
  let wach = 0,
    schreck = 0;
  const z = {
    gruppe,
    koerper,
    kopf,
    wach(n, ruck = false) {
      wach = n;
      if (ruck) schreck = 1;
      augen.forEach((a, i) => {
        const auf = n >= 2 || (n === 1 && i === 1);
        a.userData.auf.visible = auf;
        a.userData.zu.visible = !auf;
        a.userData.m.color.set(n >= 3 ? 0xff6a5c : 0x7fe3f2);
      });
    },
    jeBild(dt, t) {
      schreck *= Math.exp(-dt * 4);
      const nick = wach === 0 ? -0.1 + Math.sin(t * 1.3) * 0.03 : -0.42; // wach schaut er zur Kamera hinauf
      kopf.rotation.x += (nick - kopf.rotation.x) * Math.min(1, dt * 7);
      kopf.position.y = 3.5 + (wach === 0 ? Math.sin(t * 1.3) * 0.05 - 0.12 : 0) + schreck * 0.5 * Math.abs(Math.sin(t * 22));
      const schau = wach === 1 ? Math.sin(t * 0.8) * 0.2 : wach === 2 ? Math.sin(t * 1.4) * 0.55 : 0;
      kopf.rotation.y += (schau - kopf.rotation.y) * Math.min(1, dt * 5);
      lampe.material.emissiveIntensity = wach >= 3 ? 1.6 + Math.sin(t * 14) * 1.2 : wach === 2 ? 0.5 + Math.sin(t * 4) * 0.3 : 0;
    },
  };
  z.wach(0);
  return z;
}

const GRUEN = [0x2f7a5b, 0x2a6b57, 0x3d8a5e, 0x24604f];
function busch(b, w, x, z, g = 1) {
  for (let i = 0; i < 4; i++) {
    const a = w.zahl() * 7;
    b.kugel((0.8 + w.zahl() * 0.6) * g, w.wahl(GRUEN), {
      p: [x + Math.cos(a) * 0.8 * g, 0.5 * g, z + Math.sin(a) * 0.7 * g],
      s: [1, 0.85, 1],
      n: 12,
      m: 9,
      oben: 0x4fa06c,
    });
  }
}
function baum(b, w, x, z) {
  const g = 0.9 + w.zahl() * 0.5;
  b.rolle(0.25 * g, 0.4 * g, 2 * g, 0x5b4634, { p: [x, g - 0.2, z] });
  for (let i = 0; i < 3; i++)
    b.kugel((1.9 - i * 0.4) * g, GRUEN[i], {
      p: [x + (w.zahl() - 0.5) * 0.6, (2.4 + i * 1.1) * g, z + (w.zahl() - 0.5) * 0.6],
      s: [1, 0.85, 1],
      n: 14,
      m: 10,
      oben: 0x57a870,
    });
}
function blume(b, w, x, z) {
  const f = w.wahl([0xf6d8e6, 0xffe08a, 0xcfd8ff, 0xffffff]);
  b.rolle(0.05, 0.05, 0.6, 0x4fa06c, { p: [x, 0.2, z], n: 5 });
  for (let i = 0; i < 5; i++) b.kugel(0.17, f, { p: [x + Math.cos(i * 1.26) * 0.2, 0.52, z + Math.sin(i * 1.26) * 0.2], s: [1, 0.5, 1], n: 7, m: 5 });
  b.kugel(0.12, 0xf2a044, { p: [x, 0.57, z], n: 7, m: 5 });
}
function pilz(b, x, z, g) {
  b.rolle(0.14 * g, 0.2 * g, 0.6 * g, 0xf3ead8, { p: [x, 0.25 * g, z], n: 10 });
  b.dazu(new THREE.SphereGeometry(0.5 * g, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x6fd6cf, { p: [x, 0.5 * g, z], s: [1, 0.8, 1], oben: 0xb7f3ea });
}
function tank(b, x, z, farbe) {
  b.rolle(1.5, 1.6, 0.5, FARBE.dunkel, { p: [x, 0.2, z], n: 28 });
  b.rolle(1.25, 1.25, 2.2, farbe, { p: [x, 1.5, z], n: 28, oben: 0xeafcf6 });
  b.rolle(1.45, 1.45, 0.35, FARBE.metall, { p: [x, 2.7, z], n: 28 });
}
/**
 * Garten um das Labor. frei(x, z) sagt, ob dort etwas stehen darf (Abstand zu Labor, Weg, Roboter),
 * leere: Mitten leerer Felder, draussen: Wiese hinter dem Tor
 */
export function baueGarten(saat, halbB, halbH, frei, leere, draussen) {
  const w = wuerfel(saat),
    b = new Bau();
  // Rasen mit weichen helleren und dunkleren Flecken, eine einzige Fläche
  const rasen = new THREE.PlaneGeometry(190, 190, 95, 95),
    hell = new THREE.Color(0x27694f),
    tief = new THREE.Color(0x184739),
    v = w.zahl() * 9;
  rasen.rotateX(-Math.PI / 2);
  b.dazu(
    rasen,
    (c, x, _, z) => {
      const n = Math.sin(x * 0.17 + v) + Math.sin(z * 0.21 - v) + Math.sin((x + z) * 0.11 + v * 2) + 0.6 * Math.sin((x - z) * 0.33);
      c.copy(tief).lerp(hell, Math.max(0, Math.min(1, 0.5 + n * 0.22)));
    },
    { p: [0, -0.2, 0] },
  );
  for (let i = 0; i < 240; i++) {
    const a = w.zahl() * 7,
      d = 0.5 + w.zahl() * 1.5,
      x = Math.cos(a) * (halbB + 5) * d,
      z = Math.sin(a) * (halbH + 6) * d;
    if (!frei(x, z, 0.3)) continue;
    for (const n of [-0.18, 0, 0.18])
      b.dazu(new THREE.ConeGeometry(0.09, 0.6 + w.zahl() * 0.3, 4), 0x357f60, { p: [x + n, 0.05, z], r: [0, 0, -n * 1.6], oben: 0x5fae78 });
  }
  for (let i = 0; i < 120; i++) {
    const a = w.zahl() * 7,
      d = 0.75 + w.zahl() * 1.5,
      x = Math.cos(a) * (halbB + 5) * d,
      z = Math.sin(a) * (halbH + 6) * d;
    if (!frei(x, z, 1.9)) continue;
    const art = w.zahl();
    if (art < 0.2 && z < halbH - 2) {
      if (frei(x, z, 3.2)) baum(b, w, x, z); // Kronen ragen nicht über die Wand
    } else if (art < 0.45) busch(b, w, x, z, 0.8 + w.zahl() * 0.6);
    else if (art < 0.8) blume(b, w, x, z);
    else if (art < 0.9) pilz(b, x, z, 0.8 + w.zahl() * 0.7);
    else b.brocken(0.6 + w.zahl() * 0.6, 0x7f9a98, { p: [x, 0.1, z], s: [1.3, 0.7, 1] });
  }
  for (const [i, [x, z]] of leere.entries()) {
    tank(b, x - 1.6, z - 0.8, i % 2 ? 0x9b6cf0 : 0x35b8e0);
    tank(b, x + 1.8, z + 0.4, i % 2 ? 0xffc02e : 0xff6f61);
    b.stange([x - 1.6, 2.9, z - 0.8], [x - 1.6, 3.5, z - 0.8], 0.16, FARBE.metall);
    b.stange([x - 1.6, 3.4, z - 0.8], [x + 1.8, 3.4, z + 0.4], 0.16, FARBE.metall);
    b.stange([x + 1.8, 2.9, z + 0.4], [x + 1.8, 3.5, z + 0.4], 0.16, FARBE.metall);
    busch(b, w, x - 2.6, z + 2.6, 0.7);
  }
  // Wiese hinter dem Tor: hellere Lichtung mit Trittsteinen und Blumenkranz
  const [x0, z0] = draussen;
  b.rolle(RASTER * 0.47, RASTER * 0.47, 0.06, 0x4fa56c, { p: [x0, -0.16, z0], n: 48 });
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    const x = x0 + Math.cos(a) * RASTER * 0.43,
      z = z0 + Math.sin(a) * RASTER * 0.43;
    if (frei(x, z, 0.3, true)) blume(b, w, x, z);
  }
  return b.netz();
}
export { stoff };
