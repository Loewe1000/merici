// Die Grubenmonster. Rote: gedrungen, Hörner, Grubenlampe. Blaue: schmal, ein großes Auge, lange Arme. Blick nach +z, Füße bei y = 0.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";

const ELFENBEIN = 0xf3e3c0,
  DUNKEL = 0x1c1512,
  LEDER = 0x5d4130,
  MESSING = 0xc99a45,
  WEISS = 0xfffaf0;
const haut = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }),
  nass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16 }),
  licht = new THREE.MeshBasicMaterial({ color: 0xffeeb8, toneMapped: false });
const c1 = new THREE.Color(),
  c2 = new THREE.Color();
const klemme = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  weich = (x, a, b) => ((t) => t * t * (3 - 2 * t))(klemme((x - a) / (b - a)));

/** Drehkörper aus [Radius, Höhe], glatt durch die Punkte */
function leib(punkte, platt = 0.94) {
  const k = new THREE.SplineCurve(punkte.map(([r, y]) => new THREE.Vector2(r, y))),
    g = new THREE.LatheGeometry(k.getPoints(34).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 40);
  g.scale(1, 1, platt);
  g.rotateY(Math.PI); // Naht nach hinten
  g.computeVertexNormals();
  return g;
}
/** Gebogener, spitz oder stumpf zulaufender Schlauch durch Punkte */
function schlauch(punkte, r0, r1, n = 18) {
  const k = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p))),
    g = new THREE.TubeGeometry(k, n, 1, 12),
    p = g.attributes.position,
    m = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    k.getPointAt(i / n, m);
    const r = r0 + (r1 - r0) * (i / n);
    for (let j = 0; j <= 12; j++) {
      const q = i * 13 + j;
      p.setXYZ(q, m.x + (p.getX(q) - m.x) * r, m.y + (p.getY(q) - m.y) * r, m.z + (p.getZ(q) - m.z) * r);
    }
  }
  g.computeVertexNormals();
  return g;
}
const netz = (tu, material = haut, schatten = true) => {
  const b = new Bau();
  tu(b);
  const n = b.netz({ schatten });
  n.material = material;
  return n;
};
const kapsel = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);

// ---------- Rot ----------
const ROT = 0xd8442b, ROT_HELL = 0xf0774a, ROT_TIEF = 0x9c2a1e, ROT_BAUCH = 0xf6ad7c;
function rotHaut(c, x, y, z) {
  c.set(ROT_TIEF).lerp(c1.set(ROT), weich(y, 0.05, 0.4)).lerp(c2.set(ROT_HELL), weich(y, 0.45, 0.95) * 0.8);
  const bauch = weich(z, 0.24, 0.34) * (1 - weich(Math.hypot(x / 0.27, (y - 0.24) / 0.2), 0.85, 1.05));
  c.lerp(c1.set(ROT_BAUCH), bauch * 0.85);
}
const teileRot = () => ({
  leib: netz((b) => {
    b.dazu(leib([[0, 0.04], [0.27, 0.06], [0.42, 0.24], [0.44, 0.42], [0.385, 0.64], [0.25, 0.81], [0, 0.88]]), rotHaut);
    for (const s of [-1, 1]) {
      b.kugel(0.135, ROT_TIEF, { p: [s * 0.2, 0.06, 0.14], s: [1, 0.55, 1.35], n: 18 });
      for (const i of [-1, 0, 1]) b.kugel(0.036, ELFENBEIN, { p: [s * 0.2 + i * 0.07, 0.04, 0.3 - Math.abs(i) * 0.02], n: 10 });
      b.dazu(schlauch([[s * 0.24, 0.72, 0], [s * 0.38, 0.84, 0.02], [s * 0.42, 1.0, 0.07]], 0.085, 0.012), (c, x, y) =>
        c.set(0xa77f57).lerp(c1.set(ELFENBEIN), weich(y, 0.8, 0.9)));
      // Warzen an den Seiten
      for (const [y, z, r] of [[0.5, 0.12, 0.034], [0.42, 0.02, 0.045], [0.58, -0.02, 0.028]]) b.kugel(r, ROT_TIEF,
        { p: [s * 0.425 * (1 - (y - 0.4) ** 2), y, z], n: 10, s: [0.5, 1, 1] });
    }
    // Rückenzacken
    for (const [y, z] of [[0.72, -0.27], [0.56, -0.36], [0.38, -0.41]]) b.rolle(0, 0.06, 0.13, ROT_TIEF, { p: [0, y, z], r: [-1.1, 0, 0], n: 10 });
    // Maul mit zwei Hauern von unten
    b.dazu(schlauch([[-0.21, 0.4, 0.335], [-0.1, 0.355, 0.4], [0, 0.345, 0.415], [0.1, 0.355, 0.4], [0.21, 0.4, 0.335]], 0.026, 0.026), 0x4a1212);
    for (const s of [-1, 1]) b.dazu(schlauch([[s * 0.115, 0.335, 0.4], [s * 0.125, 0.4, 0.425], [s * 0.118, 0.45, 0.42]], 0.036, 0.006), ELFENBEIN);
    // Brauenwulst
    for (const s of [-1, 1]) b.dazu(schlauch([[s * 0.02, 0.665, 0.36], [s * 0.13, 0.71, 0.35], [s * 0.26, 0.7, 0.26]], 0.043, 0.026), ROT_TIEF);
  }),
  helm: netz((b) => {
    const kappe = new THREE.SphereGeometry(0.265, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    b.dazu(kappe, LEDER, { p: [0, 0.78, -0.01], s: [1, 0.78, 1], oben: 0x86624a });
    b.ring(0.262, 0.03, 0x46301f, { p: [0, 0.785, -0.01], r: [Math.PI / 2, 0, 0], n: 30 });
    b.dazu(new THREE.BoxGeometry(0.05, 0.02, 0.4), 0x46301f, { p: [0, 0.972, -0.02], r: [0.05, 0, 0] });
    b.rolle(0.085, 0.07, 0.09, MESSING, { p: [0, 0.865, 0.255], r: [Math.PI / 2, 0, 0], n: 20 });
  }),
  lampe: new THREE.Mesh(new THREE.CircleGeometry(0.066, 20).translate(0, 0.865, 0.302), licht),
  weiss: netz((b) => [-1, 1].forEach((s) => b.kugel(0.098, WEISS, { p: [s * 0.125, 0.575, 0.325], n: 22, m: 16, s: [1, 1, 0.75] })), nass, false),
  pupille: netz((b) => [-1, 1].forEach((s) => {
    b.kugel(0.05, DUNKEL, { p: [s * 0.115, 0.57, 0.372], n: 16, m: 12, s: [1, 1.1, 0.7] });
    b.kugel(0.016, WEISS, { p: [s * 0.115 - 0.018, 0.592, 0.404], n: 8, m: 8 });
  }), nass, false),
  lid: netz((b) => [-1, 1].forEach((s) => b.dazu(new THREE.SphereGeometry(0.106, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), ROT,
    { p: [s * 0.125, 0, 0], s: [1, 1, 0.8] })), haut, false),
  lidOrt: [0, 0.575, 0.325],
  arm: [-1, 1].map((s) => netz((b) => {
    b.dazu(kapsel(0.075, 0.17), ROT, { p: [0, -0.11, 0] });
    b.kugel(0.092, ROT_TIEF, { p: [0, -0.26, 0.015], n: 16 });
    for (const i of [-1, 0, 1]) b.kugel(0.036, ROT_TIEF, { p: [i * 0.05, -0.33, 0.04], n: 10 });
    b.kugel(0.036, ROT_TIEF, { p: [-s * 0.08, -0.25, 0.06], n: 10 });
  })),
  schulter: [0.37, 0.5, 0.1],
  ruhe: 0.02,
});

// ---------- Blau ----------
const BLAU = 0x2f7fc4, BLAU_HELL = 0x6cb9e6, BLAU_TIEF = 0x1d4f8a, BLAU_BAUCH = 0xb5e0ee;
function blauHaut(c, x, y, z) {
  c.set(BLAU_TIEF).lerp(c1.set(BLAU), weich(y, 0.05, 0.4)).lerp(c2.set(BLAU_HELL), weich(y, 0.6, 1.1) * 0.75);
  const bauch = weich(z, 0.16, 0.26) * (1 - weich(Math.hypot(x / 0.23, (y - 0.24) / 0.2), 0.85, 1.05));
  c.lerp(c1.set(BLAU_BAUCH), bauch * 0.8);
  if (z < 0.12) c.lerp(c1.set(BLAU_TIEF), weich(Math.sin(y * 34), 0.45, 0.75) * 0.6); // Streifen am Rücken
}
const teileBlau = () => ({
  leib: netz((b) => {
    b.dazu(leib([[0, 0.04], [0.24, 0.06], [0.355, 0.24], [0.33, 0.46], [0.285, 0.7], [0.27, 0.9], [0.17, 1.05], [0, 1.1]]), blauHaut);
    for (const s of [-1, 1]) {
      b.kugel(0.125, BLAU_TIEF, { p: [s * 0.16, 0.05, 0.15], s: [0.9, 0.5, 1.5], n: 18 });
      for (const i of [-1, 1]) b.kugel(0.05, BLAU_TIEF, { p: [s * 0.16 + i * 0.055, 0.04, 0.32], n: 10, s: [0.9, 0.7, 1.1] });
      // Fühler mit Kolben
      b.dazu(schlauch([[s * 0.1, 1.02, -0.02], [s * 0.17, 1.2, -0.03], [s * 0.3, 1.29, 0.02]], 0.032, 0.022), BLAU_TIEF);
      b.kugel(0.062, 0xe9c46a, { p: [s * 0.32, 1.295, 0.025], n: 16 });
    }
    // Schiefes Grinsen mit einem Zahn
    b.dazu(schlauch([[-0.13, 0.475, 0.275], [-0.04, 0.445, 0.315], [0.06, 0.45, 0.315], [0.15, 0.505, 0.27]], 0.02, 0.02), 0x10264a);
    b.dazu(new THREE.ConeGeometry(0.034, 0.075, 10), ELFENBEIN, { p: [0.07, 0.425, 0.322], r: [Math.PI, 0, 0], s: [1, 1, 0.7] });
    // Werkzeuggurt
    b.ring(0.352, 0.034, LEDER, { p: [0, 0.31, 0], r: [Math.PI / 2, 0, 0], n: 36, s: [1, 0.95, 1.25] });
    b.kasten(0.12, 0.1, 0.03, MESSING, { p: [0, 0.31, 0.345] });
    b.kasten(0.07, 0.05, 0.034, LEDER, { p: [0, 0.31, 0.347] });
  }),
  weiss: netz((b) => {
    b.ring(0.178, 0.034, BLAU_TIEF, { p: [0, 0.76, 0.205], n: 34 });
    b.kugel(0.178, WEISS, { p: [0, 0.76, 0.17], n: 28, m: 20, s: [1, 1, 0.75] });
  }, nass, false),
  pupille: netz((b) => {
    b.kugel(0.094, 0xd98a2b, { p: [0, 0.755, 0.262], n: 22, m: 16, s: [1, 1, 0.5] });
    b.kugel(0.056, DUNKEL, { p: [0, 0.755, 0.292], n: 18, m: 14, s: [1, 1.15, 0.5] });
    b.kugel(0.023, WEISS, { p: [-0.032, 0.795, 0.312], n: 10, m: 8, s: [1, 1, 0.6] });
  }, nass, false),
  lid: netz((b) => b.dazu(new THREE.SphereGeometry(0.188, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), BLAU, { s: [1, 1, 0.82] }), haut, false),
  lidOrt: [0, 0.76, 0.17],
  arm: [-1, 1].map((s) => netz((b) => {
    b.dazu(schlauch([[0, 0.02, 0], [s * 0.03, -0.18, 0.01], [0, -0.4, 0.03]], 0.062, 0.05), BLAU, {});
    b.kugel(0.085, BLAU_TIEF, { p: [0, -0.44, 0.035], n: 16 });
    for (const i of [-1, 0, 1]) b.dazu(kapsel(0.03, 0.06), BLAU_TIEF, { p: [i * 0.052, -0.53, 0.045], r: [0, 0, i * 0.2] });
    b.dazu(kapsel(0.03, 0.05), BLAU_TIEF, { p: [-s * 0.09, -0.45, 0.07], r: [0, 0, -s * 0.9] });
  })),
  schulter: [0.29, 0.6, 0.06],
  ruhe: 0.08,
});

let vorlagen = null;
/** art: "rot" | "blau". { g, art, laune(name), schau(x, y), greif(punkt | null), hand(ziel), bild(dt, zeit) } */
export function baueMonster(art, nr = 0) {
  vorlagen ??= { rot: teileRot(), blau: teileBlau() };
  const T = vorlagen[art],
    g = new THREE.Group(),
    leibG = new THREE.Group(),
    lid = new THREE.Group(),
    pupille = T.pupille.clone();
  g.add(leibG);
  for (const t of [T.leib, T.helm, T.lampe, T.weiss]) if (t) leibG.add(t.clone());
  leibG.add(pupille);
  lid.position.set(...T.lidOrt);
  lid.add(T.lid.clone());
  leibG.add(lid);
  const arme = [-1, 1].map((s, i) => {
    const a = new THREE.Group();
    a.position.set(s * T.schulter[0], T.schulter[1], T.schulter[2]);
    a.add(T.arm[i].clone());
    leibG.add(a);
    return a;
  });
  for (const m of leibG.children) m.userData.monster = true;
  let laune = "ruhig",
    seit = 0,
    blinzel = 1 + ((nr * 1.7) % 4),
    zx = 0,
    zy = 0,
    griff = null; // Ziel der rechten Hand in Koordinaten des Monsters
  const phase = nr * 1.3,
    m = {
      g,
      art,
      laune(neu) {
        if (neu !== laune) seit = 0;
        laune = neu;
      },
      schau(x, y) {
        zx = klemme(x, -1, 1);
        zy = klemme(y, -1, 1);
      },
      /** rechte Hand zu einem Weltpunkt strecken, null lässt los */
      greif(p) {
        griff = p && g.worldToLocal(p.clone()).sub(arme[1].position);
      },
      /** Weltpunkt der rechten Hand */
      hand: (ziel = new THREE.Vector3()) => arme[1].localToWorld(ziel.set(0, art === "blau" ? -0.5 : -0.3, 0.04)),
      bild(dt, zeit) {
        seit += dt;
        blinzel -= dt;
        if (blinzel < -0.13) blinzel = 2 + ((zeit * 7 + nr * 3) % 4);
        const n = Math.min(1, dt * 9),
          zu = (a, z) => a + (z - a) * n,
          froh = laune === "froh",
          schade = laune === "schade",
          angst = laune === "fahrt",
          atem = Math.sin(zeit * 2.1 + phase) * 0.012,
          hop = froh ? Math.abs(Math.sin(seit * 7 + phase)) : 0;
        leibG.scale.set(1 - atem - hop * 0.03, 1 + atem + hop * 0.05, 1 - atem - hop * 0.03);
        leibG.position.y = hop * 0.13;
        leibG.rotation.z = zu(leibG.rotation.z, angst ? Math.sin(zeit * 9 + phase) * 0.05 : schade ? Math.sin(seit * 2 + phase) * 0.04 : 0);
        leibG.rotation.y = zu(leibG.rotation.y, zx * 0.35);
        leibG.rotation.x = zu(leibG.rotation.x, schade ? 0.12 : 0);
        pupille.position.x = zu(pupille.position.x, zx * (art === "blau" ? 0.05 : 0.028));
        pupille.position.y = zu(pupille.position.y, zy * (art === "blau" ? 0.045 : 0.026) - (schade ? 0.02 : 0));
        const offen = blinzel < 0 ? 1.5 : schade ? 0.55 : angst || froh ? -0.55 : art === "blau" ? -0.18 : -0.25;
        lid.rotation.x = blinzel < 0 ? offen : zu(lid.rotation.x, offen);
        const [l, r] = arme,
          w = T.ruhe;
        // Arme bleiben über dem eigenen Platz: in Ruhe vor dem Bauch, in der Fahrt am Geländer, beim Jubeln nach oben.
        // Hoch gehen sie vorn herum, sonst schlügen sie den Nachbarn
        const wink = Math.sin(seit * 13 + phase) * 0.08, vor = froh ? -2.75 : angst ? -1.15 : -0.62;
        l.rotation.z = zu(l.rotation.z, froh ? -0.09 - wink : -w);
        l.rotation.x = zu(l.rotation.x, vor);
        if (griff) {
          const lang = griff.length(),
            hl = art === "blau" ? 0.5 : 0.3;
          r.rotation.set(0, 0, zu(r.rotation.z, Math.atan2(griff.x, -griff.y)));
          r.scale.y = zu(r.scale.y, klemme(lang / hl, 0.6, 4));
        } else {
          r.rotation.z = zu(r.rotation.z, froh ? 0.09 - wink : w);
          r.rotation.x = zu(r.rotation.x, vor);
          r.scale.y = zu(r.scale.y, 1);
        }
      },
    };
  return m;
}
export const monsterWeg = () => (vorlagen = null);
