// Der Bau unter der Erde: Moosboden, Wände, Laternen, Baumwurzeln und die lange Reihe kleiner Dominosteine bis zum Gong.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { leinwand, matt } from "../../spielwerk/welt.js";

const WAND = 0x54392f,
  HOLZ = 0x9a6638,
  HOLZ_TIEF = 0x6d4425,
  MESSING = 0xe3ae45;

// ---------- Kulisse ----------
const moosBild = () =>
  leinwand(1024, 1024, (g, b, h) => {
    const zufall = (() => ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7))();
    // unregelmäßiger Fleck
    const rand = (r) => {
      g.beginPath();
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * Math.PI * 2,
          e = Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, -1 / 5),
          k = r * e * (1 + 0.016 * Math.sin(a * 7) + 0.012 * Math.sin(a * 13 + 1));
        g.lineTo(b / 2 + Math.cos(a) * k * b, h / 2 + Math.sin(a) * k * h);
      }
      g.closePath();
    };
    g.fillStyle = "#38593f";
    rand(0.468);
    g.fill();
    g.fillStyle = "#467350";
    rand(0.452);
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = ["#3f6a49", "#4d7d57", "#437050"][i % 3];
      g.globalAlpha = 0.32;
      g.beginPath();
      g.ellipse(zufall() * b, zufall() * h, 3 + zufall() * 9, 2 + zufall() * 4, zufall() * 3, 0, 7);
      g.fill();
    }
    g.restore();
  });
const erdBild = () =>
  leinwand(512, 512, (g, b) => {
    g.fillStyle = "#5d4338";
    g.fillRect(0, 0, b, b);
    let s = 5;
    const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      g.fillStyle = ["#553c32", "#664b3f", "#5b4136"][i % 3];
      g.globalAlpha = 0.6;
      g.beginPath();
      g.ellipse(z() * b, z() * b, 3 + z() * 14, 2 + z() * 8, z() * 3, 0, 7);
      g.fill();
    }
  });

/** Höhe des Bodens: hinten steigt er für das Mosaik sanft an */
export const hoehe = (z) => Math.max(0, (-7.9 - z) * 0.24);

function laterne() {
  const g = new THREE.Group(),
    licht = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }));
  const b = new Bau();
  b.rolle(0.09, 0.13, 2.7, HOLZ_TIEF, { p: [0, 1.35, 0] }).stange([0, 2.55, 0], [0.62, 2.72, 0], 0.06, HOLZ_TIEF);
  b.stange([0.55, 2.7, 0], [0.55, 2.42, 0], 0.018, 0x3b2a22);
  b.rolle(0.07, 0.26, 0.16, MESSING, { p: [0.55, 2.36, 0], n: 16 }).rolle(0.24, 0.24, 0.06, MESSING, { p: [0.55, 1.83, 0], n: 16 });
  for (let i = 0; i < 4; i++) b.stange([0.55 + Math.cos(i * 1.571) * 0.21, 1.84, Math.sin(i * 1.571) * 0.21],
    [0.55 + Math.cos(i * 1.571) * 0.21, 2.3, Math.sin(i * 1.571) * 0.21], 0.02, MESSING);
  licht.position.set(0.55, 2.07, 0);
  g.add(b.netz(), licht);
  g.userData.licht = licht;
  return g;
}
const schein = leinwand(128, 128, (g, b) => {
  const v = g.createRadialGradient(b / 2, b / 2, 2, b / 2, b / 2, b / 2);
  v.addColorStop(0, "rgba(255,214,130,1)");
  v.addColorStop(0.35, "rgba(255,190,100,0.38)");
  v.addColorStop(1, "rgba(255,170,80,0)");
  g.fillStyle = v;
  g.fillRect(0, 0, b, b);
});

function pilz(b, x, z, k, farbe) {
  const y = hoehe(z);
  b.rolle(0.1 * k, 0.15 * k, 0.5 * k, 0xf1e2c8, { p: [x, y + 0.25 * k, z], n: 12 });
  b.dazu(new THREE.SphereGeometry(0.34 * k, 20, 10, 0, 7, 0, Math.PI / 2), farbe, { p: [x, y + 0.44 * k, z], s: [1, 0.85, 1] });
  for (const [a, h] of [[0.4, 0.5], [2.2, 0.7], [3.9, 0.45], [5.2, 0.8]])
    b.kugel(0.05 * k, 0xfff1dc, { p: [x + Math.cos(a) * 0.33 * k * Math.cos(h), y + (0.44 + 0.29 * Math.sin(h)) * k, z
      + Math.sin(a) * 0.33 * k * Math.cos(h)], n: 8, m: 6 });
}

export function baueHoehle(w) {
  const g = new THREE.Group();
  w.szene.add(g);
  // Boden mit sanfter Rampe
  const erde = erdBild();
  erde.wrapS = erde.wrapT = THREE.RepeatWrapping;
  erde.repeat.set(12, 12);
  const form = new THREE.PlaneGeometry(90, 90, 90, 90).rotateX(-Math.PI / 2),
    p = form.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hoehe(p.getZ(i)));
  form.computeVertexNormals();
  const boden = new THREE.Mesh(form, new THREE.MeshStandardMaterial({ map: erde, roughness: 0.95 }));
  boden.position.y = -0.03;
  boden.receiveShadow = true;
  const moos = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 14).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: moosBild(), roughness: 1, transparent: true }));
  moos.position.set(0, 0.012, 4.2);
  moos.receiveShadow = true;
  g.add(boden, moos);
  // Wand aus Felsbrocken, davor Wurzeln
  const b = new Bau();
  for (let i = 0; i < 46; i++) {
    const a = Math.PI * (-0.12 + (1.24 * i) / 45),
      r = 15.5 + wuerfel() * 1.5,
      x = Math.cos(a) * r * 0.98,
      z = -5.5 - Math.sin(a) * r * 0.92;
    for (let k = 0; k < 4; k++) b.brocken(1.9 + wuerfel() * 0.9, k % 2 ? WAND : 0x5f4438,
      { p: [x + Math.cos(a) * k * 0.8, hoehe(z) + 0.3 + k * 1.8, z - Math.sin(a) * k * 0.7], beule: 0.36 });
  }
  g.add(b.netz({ schatten: false }));
  const wurzel = (punkte, dick, farbe = 0x8c6240) => {
    const k = new THREE.CatmullRomCurve3(punkte.map((q) => new THREE.Vector3(...q))),
      t = new THREE.TubeGeometry(k, 26, dick, 9),
      o = t.attributes.position,
      m = new THREE.Vector3();
    for (let i = 0; i <= 26; i++) {
      k.getPointAt(i / 26, m);
      const f = 1 - 0.85 * (i / 26);
      for (let j = 0; j <= 9; j++) {
        const n = i * 10 + j;
        o.setXYZ(n, m.x + (o.getX(n) - m.x) * f, m.y + (o.getY(n) - m.y) * f, m.z + (o.getZ(n) - m.z) * f);
      }
    }
    b.dazu(t, farbe, { rausch: 0.1 });
  };
  // Wurzeln kommen oben aus der Wand und liegen auf ihr
  for (const [x, s, d] of [[-9.5, 1, 0.42], [-5.4, -1, 0.34], [-2.9, -1, 0.42], [4.6, -1, 0.36], [7.4, 1, 0.46], [10.8, -1, 0.34]]) {
    const z = -5.5 - Math.sqrt(Math.max(1, 1 - (x / 15.2) ** 2)) * 13.4 * Math.sqrt(Math.max(0.05, 1 - (x / 15.4) ** 2)) + 0.3;
    wurzel([[x, 9.5, z - 1], [x + s * 0.5, 7.2, z + 0.1], [x - s * 0.3, 5.4, z + 0.5], [x + s * 0.8, 3.6, z + 0.8], [x + s * 0.3, 2.4, z + 1.2]], d);
    wurzel([[x + s * 0.2, 6.6, z + 0.2], [x + s * 1.4, 5.4, z + 0.6], [x + s * 1.9, 4.1, z + 1]], d * 0.6);
  }
  for (const [x, z, k, f] of [[-9.6, 1.6, 1.3, 0xcf5a3c], [-10.3, 2.5, 0.9, 0xd9793f], [10.2, 0.6, 1.1, 0xcf5a3c], [10.9, 1.5, 0.8, 0xd9793f],
    [-10.9, -5.2, 1.2, 0x5f8fa8],
    [10.6, -8.4, 1.4, 0x5f8fa8], [11.4, -7.6, 0.9, 0x7fb0bd], [-10.6, -13.6, 1.1, 0xcf5a3c], [9.2, 6.8, 1.2, 0x5f8fa8],
      [-9.4, 7.4, 1, 0x7fb0bd]]) pilz(b, x, z, k, f);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * (10 + wuerfel() * 2.6),
      z = -4 + Math.sin(a) * (11.4 + wuerfel() * 2);
    if ((z < -7 && Math.abs(x) < 10) || (z > -2 && Math.abs(x) < 9.4)) continue;
    b.brocken(0.2 + wuerfel() * 0.4, 0x7d6454, { p: [x, hoehe(z) + 0.05, z] });
  }
  g.add(b.netz());

  // Laternen
  const laternen = [[-9.2, -2.6, 0], [9.9, -4.4, Math.PI], [-10.2, -9.6, 0], [8.7, -10.4, Math.PI], [-4.6, -16.2, 0], [9.5, 4.4, Math.PI],
    [-9.6, 4.8, 0]].map(([x, z, d]) => {
    const l = laterne(),
      halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: schein, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        opacity: 0.55 }));
    l.position.set(x, hoehe(z), z);
    l.rotation.y = d;
    halo.position.set(0.55, 2.07, 0);
    halo.scale.setScalar(3);
    l.add(halo);
    g.add(l);
    return { halo, hell: 0.55, soll: 0.55, x, z };
  });
  const warm = [[-7, 3, -5], [7, 3.4, -9]].map((o) => {
    const l = new THREE.PointLight(0xffb45e, 20, 17, 1.7);
    l.position.set(...o);
    g.add(l);
    return l;
  });

  const reihe = baueReihe(g);
  const gong = baueGong(g);
  return {
    g,
    reihe,
    gong,
    tick(dt, zeit) {
      laternen.forEach((l, i) => {
        l.hell += (l.soll - l.hell) * (1 - Math.exp(-dt * 6));
        l.halo.material.opacity = l.hell + Math.sin(zeit * 5 + i * 2) * 0.03;
        l.halo.scale.setScalar(2.4 + l.hell * 1.7);
      });
      warm.forEach((l, i) => (l.intensity = 12 + laternen[i].hell * 14));
      gong.tick(dt);
    },
    laternen: (hell) => laternen.forEach((l) => (l.soll = hell ? 1 : 0.55)),
  };
}

// ---------- Die lange Reihe ----------
const H = 1.12, // Höhe eines kleinen Steins
  T = 0.17,
  B = 0.6,
  SPALTEN = 23,
  ZEILEN = 11,
  X0 = -7.5,
  DX = 0.64,
  Z0 = -8.3,
  DZ = -0.62;
/** Zeilen von oben nach unten (pixelbild.js) mittig in das Feld: "Spalte,Zeile" → "w" oder "z", Zeile 0 ist vorn */
function mosaik(bild) {
  const an = new Map(),
    breit = Math.max(0, ...bild.map((z) => z.length)),
    x0 = Math.floor((SPALTEN - breit) / 2),
    y0 = Math.floor((ZEILEN - bild.length) / 2);
  bild.forEach((zeile, i) => [...zeile].forEach((c, x) => c !== "." && an.set(`${x0 + x},${y0 + bild.length - 1 - i}`, c)));
  return an;
}
function baueReihe(g) {
  const kurve = new THREE.CatmullRomCurve3([[8.75, -1.3], [9.35, -3.4], [8.1, -5.7], [4.4, -6.9], [0, -7], [-4.4, -6.95], [-7.6, -7.1],
    [-8.85, -8.4], [-8.9, -11], [-8.9, -14.4]]
      .map(([x, z]) => new THREE.Vector3(x, 0, z))),
    schluss = new THREE.CatmullRomCurve3([[X0 + SPALTEN * DX - 0.1, -14.5], [8.15, -14.75], [8.6, -15.6], [7.7, -16.4], [5.2, -16.8],
      [2.2, -16.75]].map(([x, z]) => new THREE.Vector3(x, 0, z))),
    st = [];
  const auf = (k, abstand, tu) => {
    const l = k.getLength(),
      n = Math.round(l / abstand);
    for (let i = 0; i <= n; i++) {
      const q = k.getPointAt(i / n),
        d = k.getTangentAt(i / n);
      tu(q, Math.atan2(-d.z, d.x), i, n);
    }
  };
  // Zeiten: eine Welle läuft die Reihe entlang, von ihr zweigen links die Zeilen des Mosaiks ab
  const TAKT = 0.052;
  let stammZeit = 0;
  const ab = Array(ZEILEN).fill(0);
  auf(kurve, 0.62, (q, f, i) => {
    st.push({ x: q.x, z: q.z, f, t: i * TAKT, bild: null });
    stammZeit = i * TAKT;
    for (let r = 0; r < ZEILEN; r++) if (!ab[r] && q.x < -8 && q.z <= Z0 + r * DZ + 0.3) ab[r] = stammZeit + 0.05;
  });
  for (let r = 0; r < ZEILEN; r++)
    for (let s = 0; s < SPALTEN; s++) st.push({ x: X0 + s * DX, z: Z0 + r * DZ, f: 0, t: ab[r] + s * 0.045, bild: `${s},${r}`, s, r });
  const nachher = ab[ZEILEN - 1] + SPALTEN * 0.045;
  let ende = nachher;
  auf(schluss, 0.62, (q, f, i, n) => {
    if (!i) return;
    st.push({ x: q.x, z: q.z, f, t: nachher + i * TAKT, bild: null, gross: i === n });
    ende = nachher + i * TAKT;
  });
  const n = st.length,
    koerper = new THREE.InstancedMesh(new THREE.BoxGeometry(T, H, B), matt(0xffffff, 0.6), n),
    ruecken = new THREE.InstancedMesh(new THREE.PlaneGeometry(B - 0.05, H - 0.05).rotateY(-Math.PI / 2).translate(-T / 2 - 0.006, 0, 0),
      matt(0xffffff, 0.55), n);
  koerper.castShadow = koerper.receiveShadow = ruecken.receiveShadow = true;
  koerper.frustumCulled = ruecken.frustumCulled = false;
  g.add(koerper, ruecken);
  st.forEach((s, i) => koerper.setColorAt(i, new THREE.Color(s.bild ? 0x9a6b45 : 0xf0dcb4)));
  const M = new THREE.Matrix4(),
    K = new THREE.Matrix4(),
    farbe = new THREE.Color();
  const setze = (i, winkel) => {
    const s = st[i],
      k = s.gross ? 1.45 : 1,
      c = Math.cos(s.f),
      e = -Math.sin(s.f);
    M.makeRotationY(s.f);
    M.setPosition(s.x + (c * T) / 2, hoehe(s.z), s.z + (e * T) / 2);
    M.multiply(K.makeRotationZ(-winkel));
    M.multiply(K.makeScale(1, k, 1));
    M.multiply(K.makeTranslation(-T / 2, H / 2, 0));
    koerper.setMatrixAt(i, M);
    ruecken.setMatrixAt(i, M);
  };
  const FLACH = Math.PI / 2 - Math.asin(T / 0.64) * 0.92;
  let gesetzt = "";
  const winkel = (s, t) => {
    const k = Math.max(0, Math.min(1, (t - s.t) / 0.2));
    return (s.gross ? 0.62 : s.bild && s.s === SPALTEN - 1 && s.r < ZEILEN - 1 ? Math.PI / 2 : FLACH) * k ** 1.9;
  };
  const reihe = {
    dauer: ende + 0.2,
    anzahl: n,
    /** Welle zur Zeit t (Sekunden nach dem ersten Stein) */
    zeit(t) {
      if (String(t) === gesetzt) return;
      gesetzt = String(t);
      for (let i = 0; i < n; i++) setze(i, winkel(st[i], t));
      koerper.instanceMatrix.needsUpdate = ruecken.instanceMatrix.needsUpdate = true;
    },
    /** wie viele Steine zwischen zwei Zeiten kippen (für den Klang) */
    kippen: (a, b) => st.reduce((s, x) => s + (x.t >= a && x.t < b), 0),
    bild(zeilen) {
      const an = mosaik(zeilen);
      st.forEach((s, i) => {
        if (s.bild === null) farbe.set([0xd9803f, 0xe3a948, 0xc75f3d][Math.floor(i / 3) % 3]);
        else farbe.set({ w: 0xffb52e, z: 0xfff3d8 }[an.get(s.bild)] ?? ((s.s + s.r) % 2 ? 0x1f5f63 : 0x246a6c));
        ruecken.setColorAt(i, farbe);
      });
      ruecken.instanceColor.needsUpdate = true;
    },
  };
  reihe.bild([]);
  reihe.zeit(-1);
  return reihe;
}

function baueGong(g) {
  const gestell = new THREE.Group(),
    platte = new THREE.Group(),
    z = -17,
    b = new Bau();
  for (const s of [-1, 1]) b.rolle(0.13, 0.17, 4.6, HOLZ, { p: [s * 2.05, 2.3, 0], n: 14 }).kasten(0.5, 0.24, 1.3, HOLZ_TIEF,
    { p: [s * 2.05, 0.12, 0] });
  b.kasten(5.1, 0.26, 0.3, HOLZ, { p: [0, 4.55, 0] }).kasten(5.6, 0.12, 0.42, 0xb8412f, { p: [0, 4.73, 0] });
  gestell.add(b.netz());
  const m = new THREE.MeshStandardMaterial({ color: MESSING, roughness: 0.32, metalness: 0.55 }),
    scheibe = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.16], [0.34, 0.15], [0.42, 0.06], [1.35, 0.04], [1.5, 0], [1.55, -0.16], [1.48, -0.16],
      [0, -0.1]]
      .map(([x, y]) => new THREE.Vector2(Math.max(x, 0.001), y)), 56), m);
  scheibe.rotation.x = Math.PI / 2;
  scheibe.position.y = -2.2;
  scheibe.castShadow = true;
  const rillen = new Bau();
  for (const q of [0.62, 1.02, 1.36]) rillen.ring(q, 0.022, 0x9a6a1e, { p: [0, -2.2, 0.075 - q * 0.02], n: 48 });
  platte.add(rillen.netz({ schatten: false }));
  const seil = new Bau();
  for (const s of [-1, 1]) seil.stange([s * 0.7, 0, 0], [s * 0.7, -0.9, 0], 0.035, 0xe6d6b4);
  platte.add(scheibe, seil.netz());
  platte.position.y = 4.45;
  gestell.add(platte);
  gestell.position.set(0.55, hoehe(z) - 0.05, z);
  gestell.rotation.y = 0.42;
  gestell.scale.setScalar(0.86);
  g.add(gestell);
  let schwung = 0,
    t = 0;
  return {
    ort: [0.55, hoehe(z) + 1.9, z],
    schlage: () => ((schwung = 0.34), (t = 0)),
    tick(dt) {
      t += dt;
      schwung *= Math.exp(-dt * 0.9);
      platte.rotation.x = -Math.sin(t * 5.2) * schwung;
      m.emissive.setHex(0xffb347);
      m.emissiveIntensity = Math.min(0.55, schwung * 1.6);
    },
  };
}
