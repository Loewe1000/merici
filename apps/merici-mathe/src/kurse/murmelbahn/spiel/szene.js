// Spielzimmer mit Steckwand, Bahnen, Murmel, Sternen (three.js). Einheit = eine Einheit im Koordinatensystem.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { punkte, wert, uebergaenge, gekuerzt, R } from "./bahn.js";

export const ZM = 0.5; // Ebene, in der die Murmel rollt
/** Farbe je Name (f, g, h), gleich in Rampe, Formel und Karte: welt für die 3D-Rinne, text für Schrift und Hilfslinien. fest = vorgegebene Kurve */
export const FARBEN = {
  f: { welt: 0xe0482f, text: "#bf3420" },
  g: { welt: 0x2f7fe0, text: "#1d5fb4" },
  h: { welt: 0x8a57d8, text: "#6c3dbb" },
  fest: { welt: 0x6d7682, text: "#4d5661" },
};
const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mat = (farbe, rau = 0.75, mehr = {}) => new THREE.MeshStandardMaterial({ color: farbe, roughness: rau, ...mehr });

function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function baueSzene(canvas) {
  const re = new THREE.WebGLRenderer({ canvas, antialias: true });
  re.setPixelRatio(Math.min(devicePixelRatio, 2));
  re.shadowMap.enabled = true;
  re.shadowMap.type = THREE.PCFSoftShadowMap;
  re.toneMapping = THREE.ACESFilmicToneMapping;
  re.toneMappingExposure = 1.08;
  const sz = new THREE.Scene();
  sz.background = new THREE.Color(0x2b6f78);
  const pm = new THREE.PMREMGenerator(re);
  sz.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  sz.environmentIntensity = 0.3;
  const kam = new THREE.PerspectiveCamera(14, 1, 5, 260);
  const sonne = new THREE.DirectionalLight(0xffe9c4, 3.0);
  sonne.position.set(-5.5, 13, 20);
  sonne.target.position.set(0, 3, 0);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -15, right: 15, top: 13, bottom: -11, near: 2, far: 50 });
  sonne.shadow.bias = -0.0006;
  sonne.shadow.normalBias = 0.07;
  sz.add(sonne, sonne.target, new THREE.HemisphereLight(0xfff1d8, 0xa8784a, 0.8));
  const lege = (geo, m, x, y, z, eltern = sz, dreh = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.z = dreh;
    o.castShadow = o.receiveShadow = true;
    eltern.add(o);
    return o;
  };
  const kiste = (b, h, t, m, x, y, z, e = sz, r = 0.08) => lege(new RoundedBoxGeometry(b, h, t, 3, r), m, x, y, z, e);

  // Zimmerwand mit Streifentapete
  const tapete = leinwand(512, 512, (g, b, h) => {
    g.fillStyle = "#3d8f95";
    g.fillRect(0, 0, b, h);
    g.fillStyle = "#47999e";
    for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, h);
    g.fillStyle = "#5aa9aa";
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        g.beginPath();
        g.arc(i * 128 + 96, j * 128 + (i % 2) * 64 + 32, 7, 0, 7);
        g.fill();
      }
  });
  tapete.wrapS = tapete.wrapT = THREE.RepeatWrapping;
  tapete.repeat.set(9, 6);
  const stube = new THREE.Group();
  sz.add(stube); // Tisch und Spielzeug, hochkant unter dem Brett
  const wand = lege(new THREE.PlaneGeometry(76, 50), mat(0xffffff, 0.95, { map: tapete }), 0, 4, -0.5);
  wand.castShadow = false;
  // Tisch
  const holzT = (dunkel) =>
    leinwand(1024, 256, (g, b, h) => {
      g.fillStyle = dunkel ? "#a9683a" : "#d59a5e";
      g.fillRect(0, 0, b, h);
      for (let i = 0; i < 90; i++) {
        g.strokeStyle = `rgba(90,45,15,${0.04 + 0.09 * Math.random()})`;
        g.lineWidth = 1 + 2 * Math.random();
        const y = Math.random() * h;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(b / 3, y + 14 * Math.random() - 7, b / 1.5, y + 14 * Math.random() - 7, b, y);
        g.stroke();
      }
    });
  const tischT = holzT(false);
  tischT.wrapS = tischT.wrapT = THREE.RepeatWrapping;
  tischT.repeat.set(4, 2);
  const holz = mat(0xffffff, 0.6, { map: tischT }),
    rahmenH = mat(0xffffff, 0.55, { map: holzT(true) });
  lege(new THREE.BoxGeometry(76, 16, 12), holz, 0, -9.25, 5.2, stube);

  // Steckwand mit Koordinatensystem
  let achsSterne = [],
    grob = false;
  const PX = 128,
    malePlan = (g, b, h) => {
      const X = (x) => (x + 8.5) * PX,
        Y = (y) => h - (y + 0.5) * PX;
      g.fillStyle = "#ffefc8";
      g.fillRect(0, 0, b, h);
      g.strokeStyle = "#ad9262";
      g.lineWidth = 4;
      for (let x = -8; x <= 8; x++) {
        g.beginPath();
        g.moveTo(X(x), 0);
        g.lineTo(X(x), h);
        g.stroke();
      }
      for (let y = 0; y <= 9; y++) {
        g.beginPath();
        g.moveTo(0, Y(y));
        g.lineTo(b, Y(y));
        g.stroke();
      }
      const tinte = "#1f1b16",
        zif = `500 ${grob ? 88 : 56}px Mathe, sans-serif`,
        kur = "italic 60px Mathe, sans-serif";
      g.strokeStyle = g.fillStyle = tinte;
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(X(0), h);
      g.lineTo(X(0), Y(9.3));
      g.moveTo(0, Y(0));
      g.lineTo(X(8.32), Y(0));
      g.stroke();
      const pfeil = (x, y, dx, dy) => {
        g.beginPath();
        g.moveTo(x + dx * 34, y + dy * 34);
        g.lineTo(x - dy * 15, y + dx * 15);
        g.lineTo(x + dx * 7, y + dy * 7);
        g.lineTo(x + dy * 15, y - dx * 15);
        g.fill();
      };
      pfeil(X(8.22), Y(0), 1, 0);
      pfeil(X(0), Y(9.2), 0, -1);
      g.lineWidth = 5;
      for (let x = -8; x <= 8; x++)
        if (x) {
          g.beginPath();
          g.moveTo(X(x), Y(0) - 11);
          g.lineTo(X(x), Y(0) + 11);
          g.stroke();
        }
      for (let y = 1; y <= 9; y++) {
        g.beginPath();
        g.moveTo(X(0) - 11, Y(y));
        g.lineTo(X(0) + 11, Y(y));
        g.stroke();
      }
      g.font = zif;
      g.textAlign = "center";
      g.textBaseline = "middle";
      // Minus als eigener Strich, sonst verschwindet es auf dem Beamer. Liegt ein Stern auf der y-Achse, rückt die Zahl zur Seite.
      const st = grob ? 2 : 1,
        tief = grob ? 36 : 38; // Handy: nur jede zweite Zahl, dafür groß genug zum Lesen
      for (let x = -8; x <= 8; x += st)
        if (x) {
          g.fillText(String(Math.abs(x)), X(x) + (x < 0 ? (grob ? 14 : 9) : 0), Y(0) + tief);
          if (x < 0) grob ? g.fillRect(X(x) - 56, Y(0) + 32, 40, 8) : g.fillRect(X(x) - 37, Y(0) + 35, 29, 6);
        }
      g.textAlign = "right";
      for (let y = st; y <= 9; y += st)
        g.fillText(String(y), X(0) - Math.max(20, ...achsSterne.filter((p) => Math.abs(p[1] - y) < 0.5).map((p) => 62 - p[0] * PX)), Y(y) + 3);
      g.fillText("0", X(0) - 18, Y(0) + tief);
      g.textAlign = "center";
      g.font = kur;
      g.fillText("x", X(8) + 34, Y(0) - 40);
      g.fillText("y", X(0) + 42, Y(9) - 18);
    };
  const plan = leinwand(17 * PX, 10 * PX, malePlan);
  document.fonts
    ?.load("52px Mathe")
    .then(() => document.fonts.load("italic 60px Mathe"))
    .then(() => maleNeu())
    .catch(() => {});
  function maleNeu() {
    const c = plan.image;
    malePlan(c.getContext("2d"), c.width, c.height);
    plan.needsUpdate = true;
  }
  const ruecken = kiste(18, 11, 0.4, rahmenH, 0, 4.5, -0.26, sz, 0.18);
  const brett = lege(new THREE.PlaneGeometry(17, 10), mat(0xffffff, 0.9, { map: plan }), 0, 4.5, 0);
  brett.castShadow = false;
  for (const y of [9.72, -0.72]) kiste(17.4, 0.5, 0.7, rahmenH, 0, y, 0.1, sz, 0.14);
  const holme = [-1, 1].map((v) => kiste(0.5, 10.94, 0.7, rahmenH, v * 8.74, 4.5, 0.1, sz, 0.14)),
    nieten = [];
  for (const v of [-1, 1])
    for (const y of [-0.72, 9.72]) {
      const n = lege(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 20), mat(0xe9c46a, 0.3, { metalness: 0.7 }), v * 8.74, y, 0.5);
      n.rotation.x = Math.PI / 2;
      nieten.push([n, v]);
    }

  // Wimpelkette
  const farben = [0xf25f4c, 0xffc83d, 0x4fc3a1, 0x5b8def, 0xff8fa3],
    wimpel = [];
  const dreieck = new THREE.Shape(
    [
      [-0.42, 0],
      [0.42, 0],
      [0, -0.95],
    ].map((p) => new THREE.Vector2(...p)),
  );
  for (let i = -16; i <= 16; i++) {
    const x = i * 1.05,
      w = lege(
        new THREE.ExtrudeGeometry(dreieck, { depth: 0.03, bevelEnabled: false }),
        mat(farben[(i + 20) % 5], 0.9, { side: THREE.DoubleSide }),
        x,
        12.1 - 1.1 * Math.abs(Math.cos((i * Math.PI) / 11)),
        0.55,
      );
    wimpel.push(w);
  }

  // Spielzeug auf dem Tisch
  const klotz = (text, farbe, x, y, z, dreh) => {
    const t = leinwand(128, 128, (g) => {
      g.fillStyle = "#f7e3bf";
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = farbe;
      g.lineWidth = 14;
      g.strokeRect(9, 9, 110, 110);
      g.fillStyle = farbe;
      g.font = "800 78px ui-rounded, system-ui";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 64, 70);
    });
    const o = kiste(1.1, 1.1, 1.1, mat(0xffffff, 0.7, { map: t }), x, y, z, stube, 0.1);
    o.rotation.y = dreh;
    return o;
  };
  const kloetze = [
    klotz("x²", "#2f7fe0", -11.4, -0.7, 1.6, 0.3),
    klotz("+", "#e8503a", -12.8, -0.7, 1.2, -0.25),
    klotz("π", "#23a56b", -12, 0.4, 1.3, 0.12),
  ];
  const topf = new THREE.Group();
  topf.position.set(12, -1.25, 0.9);
  stube.add(topf);
  lege(new THREE.CylinderGeometry(0.8, 0.58, 1.2, 20), mat(0xd9653b), 0, 0.6, 0, topf);
  lege(new THREE.CylinderGeometry(0.88, 0.88, 0.22, 20), mat(0xe37a50), 0, 1.2, 0, topf);
  for (let i = 0; i < 11; i++) {
    const w = i * 2.4,
      b = lege(
        new THREE.IcosahedronGeometry(0.5 + 0.18 * (i % 3), 0),
        mat([0x3fa35a, 0x57b96b, 0x2f8d4e][i % 3], 0.85, { flatShading: true }),
        Math.cos(w) * 0.55,
        1.75 + i * 0.14,
        Math.sin(w) * 0.45,
        topf,
      );
    b.rotation.set(i, i * 2, 0);
  }
  const stifte = new THREE.Group();
  stifte.position.set(10.1, -1.25, 2);
  stube.add(stifte);
  lege(new THREE.CylinderGeometry(0.55, 0.5, 1.1, 24), mat(0x3b5b92, 0.5), 0, 0.55, 0, stifte);
  farben.forEach((f, i) => {
    const s = new THREE.Group();
    s.position.set(-0.24 + i * 0.12, 1.2, (i % 2) * 0.2 - 0.1);
    s.rotation.z = 0.24 - i * 0.12;
    stifte.add(s);
    lege(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6), mat(f, 0.5), 0, 0.2, 0, s);
    lege(new THREE.ConeGeometry(0.08, 0.2, 6), mat(0xf3d7a5), 0, 1, 0, s);
  });
  for (let i = 0; i < 9; i++)
    lege(
      new THREE.SphereGeometry(0.17 + 0.05 * (i % 3), 20, 14),
      mat(farben[i % 5], 0.12),
      -9.5 + i * 2.2 + (i % 2) * 0.6,
      -1.08,
      3.1 + (i % 3) * 0.7,
      stube,
    );

  // Kleiner Roboter, der mitfiebert
  const robo = new THREE.Group();
  robo.position.set(9.95, 0.35, 1.1);
  robo.scale.setScalar(0.92);
  robo.rotation.y = -0.45;
  const blau = mat(0x35b6c4, 0.4),
    hell = mat(0xf4f7f7, 0.4),
    dunkel = mat(0x1d3540, 0.35),
    gelb = mat(0xffc83d, 0.4);
  const hocker = kiste(2, 1.4, 1.6, mat(0xf25f4c, 0.6), 9.95, -0.55, 1.1, stube);
  hocker.rotation.y = -0.2;
  kiste(1.05, 0.95, 0.8, blau, 0, 0.85, 0, robo, 0.2);
  lege(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 20), gelb, 0, 0.9, 0.41, robo).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    kiste(0.32, 0.5, 0.42, dunkel, s * 0.28, 0.25, 0, robo, 0.1);
  }
  const kopf = new THREE.Group();
  kopf.position.set(0, 1.75, 0);
  robo.add(kopf);
  kiste(1.25, 0.95, 0.95, hell, 0, 0, 0, kopf, 0.25);
  kiste(1.02, 0.62, 0.1, dunkel, 0, 0, 0.45, kopf, 0.05);
  const augen = [-0.24, 0.24].map((x) =>
    lege(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: 0x8ff7ff }), x, 0.02, 0.48, kopf),
  );
  lege(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), dunkel, 0, 0.62, 0, kopf);
  lege(new THREE.SphereGeometry(0.11, 14, 10), mat(0xf25f4c, 0.3), 0, 0.84, 0, kopf);
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.62, 1.15, 0);
    robo.add(a);
    kiste(0.24, 0.72, 0.28, blau, 0, -0.3, 0, a, 0.1);
    lege(new THREE.SphereGeometry(0.17, 14, 10), hell, 0, -0.7, 0, a);
    a.rotation.z = s * 0.25;
    return a;
  });
  stube.add(robo);

  // Startrichter und Murmel
  const richter = new THREE.Group();
  sz.add(richter);
  const messing = mat(0xe9b949, 0.28, { metalness: 0.75 });
  const oben = lege(
    new THREE.CylinderGeometry(0.36, 0.2, 0.26, 28, 1, true),
    Object.assign(messing.clone(), { side: THREE.DoubleSide }),
    0,
    -0.12,
    0,
    richter,
  );
  oben.castShadow = true;
  lege(new THREE.TorusGeometry(0.36, 0.045, 10, 32), messing, 0, 0.01, 0, richter).rotation.x = Math.PI / 2;
  const arm = lege(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 12), messing, 0, 0, -0.3, richter);
  arm.rotation.x = Math.PI / 2;
  const murmelT = leinwand(256, 128, (g, b, h) => {
    g.fillStyle = "#19a7e0";
    g.fillRect(0, 0, b, h);
    g.lineWidth = 26;
    for (const [c, o] of [
      ["#ffffff", 0],
      ["#ffd23f", 40],
      ["#ff5d73", 92],
    ]) {
      g.strokeStyle = c;
      g.beginPath();
      for (let x = 0; x <= b; x += 8) g.lineTo(x, h / 2 + Math.sin(((x + o * 2) / b) * 6.283 * 2) * 34 + o / 2 - 20);
      g.stroke();
    }
  });
  const murmel = lege(
    new THREE.SphereGeometry(R * 1.06, 32, 24),
    new THREE.MeshPhysicalMaterial({ map: murmelT, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 2.2 }),
    0,
    0,
    ZM,
  );

  // Sterne
  const sf = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.17 : 0.36,
      w = Math.PI / 2 + (i * Math.PI) / 5;
    sf[i ? "lineTo" : "moveTo"](Math.cos(w) * r, Math.sin(w) * r);
  }
  sf.closePath();
  const sternG = new THREE.ExtrudeGeometry(sf, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 });
  sternG.center();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc21a, roughness: 0.3, metalness: 0.35, emissive: 0xff9a00, emissiveIntensity: 0.3 });
  const zacken = (k) => {
    const l = [];
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 ? 0.21 : 0.43) * k,
        w = Math.PI / 2 + (i * Math.PI) / 5;
      l.push(new THREE.Vector2(Math.cos(w) * r, Math.sin(w) * r));
    }
    return l;
  };
  const randG = new THREE.ShapeGeometry(new THREE.Shape(zacken(1.12))),
    randM = new THREE.MeshBasicMaterial({ color: 0x8f5a00, toneMapped: false }); // schmale dunkle Kante statt Schein
  const umrissF = new THREE.Shape(zacken(1.05));
  umrissF.holes.push(new THREE.Path(zacken(0.8).reverse()));
  const umrissG = new THREE.ShapeGeometry(umrissF),
    umrissM = new THREE.MeshBasicMaterial({ color: 0x9a8152, toneMapped: false });
  let sterne = [];
  // Funken
  const N = 260,
    funkM = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.11), new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0x332200 }), N);
  funkM.frustumCulled = false;
  sz.add(funkM);
  const funk = Array.from({ length: N }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), g: 1 }));
  let fi = 0;
  const f3 = new THREE.Color(),
    dummy = new THREE.Object3D();
  const funken = (x, y, z, n, kraft, palette = [0xffd23f, 0xffa51f, 0xfff2b0], g = 9) => {
    if (ruhig) return;
    for (let i = 0; i < n; i++) {
      const f = funk[fi],
        w = Math.random() * 6.28,
        k = kraft * (0.35 + Math.random());
      f.l = 0.7 + Math.random() * 0.7;
      f.p.set(x, y, z);
      f.v.set(Math.cos(w) * k, Math.sin(w) * k + kraft * 0.4, Math.random() * k * 0.8);
      f.g = g;
      funkM.setColorAt(fi, f3.set(palette[i % palette.length]));
      fi = (fi + 1) % N;
    }
    if (funkM.instanceColor) funkM.instanceColor.needsUpdate = true;
  };
  // Spur des letzten Laufs
  const spurM = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.055, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0x37322c, transparent: true, opacity: 0.8, toneMapped: false }),
    400,
  );
  spurM.count = 0;
  spurM.frustumCulled = false;
  sz.add(spurM);

  // Bahnstücke: Holzrinne entlang der Kurve, dazu der ganze Graph als feine Linie auf dem Brett
  const bahnen = new THREE.Group(),
    linien = new THREE.Group();
  sz.add(bahnen, linien);
  const PROFIL = [
    [0.1, 0.1],
    [0.1, -0.16],
    [0.92, -0.16],
    [0.92, 0.04],
    [0.85, 0.04],
    [0.85, 0],
    [0.18, 0],
    [0.18, 0.1],
  ];
  function rinne(l, farbe) {
    const g = new THREE.Group(),
      pos = [],
      idx = [],
      n = l.length,
      k = PROFIL.length;
    const norm = l.map((p, i) => {
      const a = l[Math.max(0, i - 1)],
        b = l[Math.min(n - 1, i + 1)],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy) || 1;
      return [-dy / d, dx / d];
    });
    for (let j = 0; j < k; j++) {
      const A = PROFIL[j],
        B = PROFIL[(j + 1) % k],
        o = pos.length / 3;
      for (let i = 0; i < n; i++) for (const [z, h] of [A, B]) pos.push(l[i][0] + norm[i][0] * h, l[i][1] + norm[i][1] * h, z);
      for (let i = 0; i < n - 1; i++) {
        const a = o + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = mat(farbe, 0.42, { side: THREE.DoubleSide });
    const o = new THREE.Mesh(geo, m);
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
    const s = new THREE.Shape(PROFIL.map(([z, h]) => new THREE.Vector2(z, h)));
    for (const i of [0, n - 1]) {
      const c = new THREE.Mesh(new THREE.ShapeGeometry(s), m);
      const [nx, ny] = norm[i];
      c.matrixAutoUpdate = false;
      c.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(nx, ny, 0), new THREE.Vector3(i ? ny : -ny, i ? -nx : nx, 0));
      c.matrix.setPosition(l[i][0], l[i][1], 0);
      g.add(c);
    }
    return g;
  }
  const weg = (g) => {
    g.traverse((o) => {
      o.geometry?.dispose();
      if (o.material && !o.material.map) o.material.dispose();
    });
    g.clear();
  };
  // Alles vor dem Brett wird so versetzt, dass es auf dem Schirm genau über seinem Gitterwert liegt
  const auge = new THREE.Vector3(0.5, 6, 60),
    vorn = (x, y, z) => {
      const k = (auge.z - z) / auge.z;
      return [auge.x + (x - auge.x) * k, auge.y + (y - auge.y) * k, z];
    };
  const strich = (x1, y1, x2, y2, farbe, dick, z = 0.03) => {
    [x1, y1] = vorn(x1, y1, z);
    [x2, y2] = vorn(x2, y2, z);
    const l = Math.hypot(x2 - x1, y2 - y1),
      o = new THREE.Mesh(new THREE.PlaneGeometry(l + dick * 0.6, dick), new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false }));
    o.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
    o.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    linien.add(o);
  };
  const kreis = (x, y, farbe, r = 0.12) => {
    for (const [q, f, z] of [
      [r + 0.045, 0xfff8e6, 0.985],
      [r, farbe, 0.99],
    ]) {
      const o = new THREE.Mesh(new THREE.CircleGeometry(q, 24), new THREE.MeshBasicMaterial({ color: f, toneMapped: false }));
      o.position.set(...vorn(x, y, z));
      linien.add(o);
    }
  };
  const blass = new THREE.Color(0xe9dcc0),
    sichtbarY = (y) => y > -0.45 && y < 9.45;
  /** sichtbare Stücke einer Kurve (am Brettrand abgeschnitten) */
  const stuecke = (t) => {
    const l = [];
    let a = null;
    for (const p of punkte(t)) {
      if (sichtbarY(p[1])) {
        if (!a) l.push((a = []));
        a.push(p);
      } else a = null;
    }
    return l.filter((q) => q.length > 1);
  };
  /** zeichnet alle Teile. t.farbe = Eintrag aus FARBEN, zahl = gerade verstellte Größe des gewählten Teils. Gibt Beschriftungen { x, y, html-Angaben } zurück */
  function zeigeTeile(teile, gewaehlt, zahl, sichtbar, laeuft) {
    weg(bahnen);
    weg(linien);
    const klein = E < 30,
      dick = klein ? 1.7 : 1; // Handy: nur die Formen, die Zahlen stehen schon in der Gleichung
    const naehte = uebergaenge(teile),
      kurz = gekuerzt(teile, naehte);
    if (sichtbar) for (const n of naehte) if (n.glatt) bahnen.add(rinne(n.punkte, 0xa8703c));
    teile.forEach((t, i) => {
      if (!sichtbar && t.typ !== "fest") return;
      const c = new THREE.Color(t.farbe.welt);
      if (!laeuft && gewaehlt >= 0 && i !== gewaehlt) c.lerp(blass, 0.28);
      for (const l of stuecke(kurz[i])) bahnen.add(rinne(l, c));
      const fest = t.typ === "fest";
      if (!fest && (laeuft || i !== gewaehlt)) return; // die feste Kurve läuft immer gestrichelt weiter: Dort sieht man, dass die Tangente sie nur berührt
      let laenge = 0;
      for (let x = -8.4, dx; x < 8.4; x += dx) {
        const a = wert(t, x);
        dx = 0.06 / Math.hypot(1, (wert(t, x + 0.01) - a) / 0.01);
        const b = wert(t, x + dx);
        if (!sichtbarY(a) || !sichtbarY(b) || (fest && x > t.von && x + dx < t.bis)) {
          laenge = 0;
          dx = Math.max(dx, 0.02);
          continue;
        }
        laenge += Math.hypot(dx, b - a);
        if (laenge % 0.42 < 0.26) strich(x, a, x + dx, b, t.farbe.text, fest ? 0.035 : 0.05);
      }
    });
    const t = teile[gewaehlt];
    if (!t || !sichtbar || laeuft) return [];
    // Hilfszeichen nur zu der Zahl, die gerade verstellt wird: Man sieht, was sie am Graphen bedeutet
    const marken = [],
      p = t.p,
      F = t.farbe.text,
      D = 0.06,
      OBEN = 0.97,
      m = (x, y, art, w) => {
        if (!klein || art === "punkt" || art === "x0" || art === "platz") marken.push({ x, y, art, w });
      };
    const quer = (y) => {
        for (let x = -8; x < 8; x += 0.5) strich(x, y, x + 0.25, y, F, 0.04);
      },
      hoch = (x, y0, y1) => {
        for (let y = y0; y < y1 - 0.05; y += 0.4) strich(x, y, x, Math.min(y1, y + 0.2), F, 0.04);
      };
    const dreieck = (st) => {
      if (!st) return;
      const n = Number.isInteger(st) ? 1 : Number.isInteger(st * 2) ? 2 : 4;
      let best = null,
        bw = 1e9;
      for (const br of [n, 1])
        for (let x = Math.ceil(t.von); x + br <= t.bis + 0.01; x++) {
          const y = wert(t, x),
            y2 = y + st * br,
            u = Math.min(y, y2),
            o = Math.max(y, y2);
          let w = Math.abs(x + br / 2 - (t.von + t.bis) / 2) * 0.12 + (br === n ? 0 : 3);
          if (u < 0.25 || o > 8.9) w += 20;
          if (x + br > 7) w += 6;
          if (x < (t.typ === "gerade" ? 1 : 0.4) && x + br + 0.8 > -0.7) w += t.typ === "gerade" ? 4 : 1.6; // nicht über der y-Achse, ihren Zahlen und dem y-Achsenabschnitt
          for (const s of sterne) if (s.x > x - 0.6 && s.x < x + br + 0.9 && s.y > u - 0.6 && s.y < o + 0.7) w += 2.5;
          if (w < bw) {
            bw = w;
            best = [x, y, br];
          }
        }
      if (!best || bw > 19) return;
      const [x, y, br] = best;
      const dk = (zahl === "b" ? 0.045 : D) * dick;
      strich(x, y, x + br, y, F, dk, OBEN);
      strich(x + br, y, x + br, y + st * br, F, dk, OBEN);
      m(x + br / 2, y + (st > 0 ? -0.36 : 0.36), "zahl", br);
      m(x + br + 0.4, y + (st * br) / 2, "bruch", st * br);
      for (let i = 0; i <= br; i++) m(x + i, y, "platz");
      m(x + br, y + (st * br) / 2, "platz");
    };
    // y-Achsenabschnitt: Strecke von 0 bis b auf der y-Achse mit ihrer Zahl, wie die Katheten des Steigungsdreiecks
    const abschnitt = (b) => {
      if (!sichtbarY(b)) return;
      if (b) strich(0, 0, 0, b, F, (zahl === "b" ? 0.12 : 0.08) * (klein ? 1.3 : 1), OBEN);
      kreis(0, b, F, (zahl === "b" ? 0.16 : 0.13) * (klein ? 1.35 : 1));
      if (!b) return;
      let best = null,
        bw = 1e9;
      const br = Number.isInteger(b) ? 0.62 : 0.8; // Schild (0 | b) am Punkt: rechts neben der Achse, auf der freien Seite der Rampe, nicht auf einem Stern
      for (const seite of [1, -1])
        for (const dy of [0.5, -0.55, 0.75, -0.8, 1.05, -1.1]) {
          const x = seite * (br + 0.2),
            y = b + dy;
          if (y < 0.4 || y > 9) continue;
          let w = Math.abs(dy) + (seite < 0 ? 1.5 : 0);
          for (let i = -4; i <= 4; i++) w += Math.max(0, 0.42 - Math.abs(wert(t, x + (i * br) / 4) - y)) * 4;
          for (const s of sterne) {
            const d = Math.hypot(Math.max(0, Math.abs(s.x - x) - br), Math.max(0, Math.abs(s.y - y) - 0.22));
            w += Math.max(0, 0.5 - d) * 12;
          }
          if (w < bw) {
            bw = w;
            best = [x, y];
          }
        }
      if (best) {
        m(...best, "ort", b);
        m(best[0] - br / 2, best[1], "platz");
        m(best[0] + br / 2, best[1], "platz");
      }
      for (let y = 0.5; y < b; y++) m(0, y, "platz");
    };
    if (t.typ === "gerade") {
      dreieck(p.m);
      abschnitt(p.b);
    }
    if (t.typ === "tangente") {
      const y = wert(t, p.x0);
      if (zahl !== "bis") dreieck(p.m);
      hoch(p.x0, 0, y);
      kreis(p.x0, y, F);
      m(p.x0 - 0.42, y + 0.38, "punkt", "P");
      m(p.x0 + (p.x0 === 0 ? 0.42 : 0.4), 0.36, "x0");
    }
    if (t.typ === "parabel") {
      if (zahl === "d") hoch(p.d, 0, 9);
      if (zahl === "e") quer(p.e);
      if (zahl === "a") {
        strich(p.d, p.e, p.d + 1, p.e, F, D, OBEN);
        strich(p.d + 1, p.e, p.d + 1, p.e + p.a, F, D, OBEN);
        m(p.d + 0.55, p.e + (p.a > 0 ? -0.36 : 0.36), "zahl", 1);
        m(p.d + 1.45, p.e + Math.max(-1.5, Math.min(1.5, p.a / 2)) - (p.a > 0 && p.a < 0.6 ? 0.1 : 0), "zahl", p.a);
      }
      if (sichtbarY(p.e)) {
        kreis(p.d, p.e, F);
        m(p.d - 0.4, p.e + (p.a > 0 ? -0.34 : 0.34), "punkt", "S");
      }
    }
    if (t.typ === "sinus") {
      quer(p.e);
      if (zahl === "a") {
        let x = p.d + Math.PI / 2;
        while (x - 2 * Math.PI > t.von) x -= 2 * Math.PI;
        if (x > 7.4) x -= 2 * Math.PI;
        while (x < Math.max(t.von, -7.4)) x += 2 * Math.PI;
        strich(x, p.e, x, p.e + p.a, F, D, OBEN);
        kreis(x, p.e + p.a, F, 0.08);
        m(x + 0.55, p.e + p.a / 2, "zahl", p.a);
      }
      if (zahl === "d") {
        hoch(p.d, 0, p.e);
        kreis(p.d, p.e, F);
      }
    }
    if (t.typ === "exp") {
      quer(p.e);
      const y0 = p.e + p.a,
        y1 = p.e + p.a * p.b;
      if (zahl === "a" && sichtbarY(y0)) {
        strich(0, p.e, 0, y0, F, D + 0.02, OBEN);
        kreis(0, y0, F, 0.09);
        m(0.5, p.e + p.a / 2, "zahl", p.a);
      }
      if (zahl === "b" && sichtbarY(y0) && sichtbarY(y1)) {
        for (const [x, y] of [
          [0, y0],
          [1, y1],
        ]) {
          strich(x, p.e, x, y, F, D, OBEN);
          kreis(x, y, F, 0.09);
        }
        m(0.62, Math.max(y0, y1) + 0.42, "mal", p.b);
      }
    }
    return marken;
  }

  // Griffe an den Enden des gewählten Teils
  const griffe = [0, 1].map(() => {
    const g = lege(new THREE.SphereGeometry(0.25, 24, 16), mat(0xffffff, 0.35), 0, 0, 1.05);
    g.visible = false;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 8, 32), new THREE.MeshBasicMaterial({ toneMapped: false }));
    g.add(ring);
    return { g, ring, ort: null };
  });
  /** Griff k an das sichtbare Ende von Teil t setzen, null = weg */
  function setzeGriff(k, t) {
    const q = griffe[k],
      l = t && stuecke(t);
    q.ort = null;
    q.g.visible = !!l?.length;
    if (!q.g.visible) return;
    q.ort = k ? l.at(-1).at(-1) : l[0][0];
    q.g.position.set(...vorn(...q.ort, 1.4));
    q.ring.material.color.set(t.farbe.text);
  }

  let W = 1,
    H = 1,
    MX = 0,
    E = 50,
    mitteY = 0,
    zug = 0,
    hochkant = false,
    breit = 0,
    hoch = 0;
  const blick = { x: 0, y: 0, e: 50 }; // wohin die Kamera im Lauf gerückt ist (Einheiten) und ihr Maßstab
  /** seite = Breite des Bedienfelds rechts (Handy quer). Brett frontal einpassen: E = Bildpunkte je Einheit, mitteY = Höhe der Brettmitte auf dem Schirm */
  function groesse(w, h, dock, kopfzeile, seite = 0) {
    W = w;
    H = h;
    MX = (w - seite) / 2;
    hochkant = w < h;
    if (w !== breit || h !== hoch) re.setSize((breit = w), (hoch = h), false); // legt den Bildspeicher neu an, darum nur wenn nötig
    kam.aspect = w / h;
    const frei = H - dock - kopfzeile,
      br = hochkant ? 17.72 : 18.3;
    E = Math.min(frei / 11.15, (W - seite) / br);
    const rest = frei - 11 * E;
    mitteY = kopfzeile + 5.5 * E + (hochkant ? Math.max(Math.min(rest * 0.34, 0.55 * E), Math.min(rest - 3.3 * E, 1.3 * E)) : rest / 2);
    if (grob !== E < 30) {
      grob = E < 30;
      maleNeu();
    }
    auge.z = H / (2 * Math.tan((kam.fov * Math.PI) / 360) * E);
    holme.forEach((o, i) => {
      const v = i ? 1 : -1;
      o.scale.x = hochkant ? 0.6 : 1;
      o.position.x = v * (hochkant ? 8.66 : 8.74);
    });
    nieten.forEach(([n, v]) => {
      n.position.x = v * (hochkant ? 8.66 : 8.74);
      n.scale.setScalar(hochkant ? 0.75 : 1);
    });
    ruecken.scale.x = hochkant ? 0.975 : 1;
    wimpel.forEach((o, i) => {
      o.position.y = (hochkant ? 11.5 : 12.1) - (hochkant ? 0.5 : 1.1) * Math.abs(Math.cos(((i - 16) * Math.PI) / 11));
    });
    // hochkant steht das Spielzeug unter dem Brett, sofern dort Platz ist
    const unterkante = 4.5 - (H - dock - mitteY) / E,
      tisch = hochkant ? Math.min(-1.25, unterkante + 0.75) : -1.25,
      platz = -1 - tisch;
    stube.position.y = tisch + 1.25;
    const da = !hochkant || platz > 2.5;
    robo.visible = topf.visible = stifte.visible = da;
    hocker.visible = !hochkant;
    robo.position.x = hochkant ? 6 : 9.95;
    roboY = hochkant ? -1.22 : 0.35;
    topf.visible = !hochkant;
    stifte.position.x = hochkant ? 3.4 : 10.1;
    [
      [-6.2, -0.7],
      [-7.6, -0.7],
      [-6.8, 0.4],
    ].forEach(([x, y], i) => {
      const k = kloetze[i];
      k.position.x = hochkant ? x : [-11.4, -12.8, -12][i];
      k.visible = !hochkant || platz > (i === 2 ? 2.4 : 1.3);
    });
    stelleKamera();
  }
  let roboY = 0.35;
  function stelleKamera() {
    const e = (blick.e = E * (1 + (hochkant ? 0.025 : 0.05) * zug));
    kam.position.set(auge.x, auge.y, H / (2 * Math.tan((kam.fov * Math.PI) / 360) * e));
    kam.rotation.set(0, 0, 0);
    kam.setViewOffset(W, H, W / 2 - MX + (blick.x - auge.x) * e, H / 2 + (auge.y - 4.5 - blick.y) * e - mitteY, W, H);
  }
  /** Im Lauf geht das Bild mit der Murmel mit, danach weich zurück. Gibt true, solange es sich bewegt */
  function folge(dt, folgt) {
    const an = folgt && !ruhig,
      m = murmel.position,
      breit = hochkant ? 0.25 : 0.5,
      k = Math.min(1, dt * (an ? 2.5 : 4)),
      klemm = (w) => Math.max(-1, Math.min(1, w)),
      vor = [zug, blick.x, blick.y];
    zug += ((an ? 1 : 0) - zug) * k;
    blick.x += ((an ? klemm(m.x / 7) * breit : 0) - blick.x) * k;
    blick.y += ((an ? klemm((m.y - 4.5) / 4) * 0.2 : 0) - blick.y) * k;
    if (!an && zug < 0.002 && Math.abs(blick.x) + Math.abs(blick.y) < 0.002) zug = blick.x = blick.y = 0;
    stelleKamera();
    return zug !== vor[0] || blick.x !== vor[1] || blick.y !== vor[2];
  }
  let jubel = 0;
  function bild(dt, zeit, folgt) {
    const bewegt = folge(dt, folgt);
    sterne.forEach((s, i) => {
      if (s.weg) {
        s.voll.scale.multiplyScalar(Math.max(0, 1 - dt * 9));
        s.voll.visible = s.voll.scale.x > 0.02;
      } else s.voll.rotation.y = ruhig ? 0 : Math.sin(zeit * 1.3 + i) * 0.22;
    });
    wimpel.forEach((w, i) => {
      w.rotation.x = ruhig ? 0 : Math.sin(zeit * 1.3 + i * 0.5) * 0.12;
    });
    jubel = Math.max(0, jubel - dt);
    const j = jubel > 0 && !ruhig ? Math.abs(Math.sin(zeit * 11)) : 0;
    robo.position.y = roboY + 0.15 + j * 0.45;
    arme.forEach((a, i) => {
      const s = i ? 1 : -1;
      a.rotation.z += ((jubel > 0 ? s * 2.6 : s * 0.25) - a.rotation.z) * Math.min(1, dt * 12);
    });
    const bx = murmel.position.x - robo.position.x,
      by = murmel.position.y - 2.2 - stube.position.y;
    kopf.rotation.y = THREE.MathUtils.clamp(bx * 0.07, -0.7, 0.2);
    kopf.rotation.x = THREE.MathUtils.clamp(-by * 0.07, -0.4, 0.3);
    richter.rotation.z += ((folgt ? -0.9 : 0) - richter.rotation.z) * Math.min(1, dt * 9);
    const zu = Math.sin(zeit * 0.9) > 0.985;
    augen.forEach((a) => a.scale.set(1, zu ? 0.1 : 1, 0.5));
    funk.forEach((f, i) => {
      if (f.l > 0) {
        f.l -= dt;
        f.v.y -= f.g * dt;
        f.p.addScaledVector(f.v, dt);
        dummy.position.copy(f.p);
        dummy.rotation.set(f.l * 9, f.l * 7, i);
        dummy.scale.setScalar(Math.max(0, Math.min(1, f.l * 2)));
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix();
      funkM.setMatrixAt(i, dummy.matrix);
    });
    funkM.instanceMatrix.needsUpdate = true;
    re.render(sz, kam);
    return bewegt;
  }
  const setzeForm = (s, art) => {
    s.weg = false;
    s.voll.visible = art === "voll";
    s.umriss.visible = art !== "voll";
    s.voll.scale.setScalar(1);
  };
  return {
    groesse,
    bild,
    zeigeTeile,
    griffe,
    setzeGriff,
    murmel,
    funken,
    richter,
    setzeSterne(l) {
      sterne.forEach((s) => sz.remove(s.o));
      funk.forEach((f) => {
        f.l = 0;
      });
      jubel = 0;
      achsSterne = l.filter((p) => p[0] > -0.8 && p[0] < 0.3);
      maleNeu();
      sterne = l.map(([x, y]) => {
        const o = new THREE.Group(),
          voll = new THREE.Group(),
          g = new THREE.Mesh(sternG, gold),
          rand = new THREE.Mesh(randG, randM),
          umriss = new THREE.Mesh(umrissG, umrissM);
        rand.position.z = -0.1;
        voll.add(g, rand);
        umriss.visible = false;
        o.add(voll, umriss);
        o.ort = [x, y];
        sz.add(o);
        return { o, x, y, voll, umriss, weg: false };
      });
      this.ordne();
    },
    /** Sterne liegen vor den Rampen, damit man sie beim Bauen immer ganz sieht */
    ordne() {
      sterne.forEach((s) => s.o.position.set(...vorn(s.x, s.y, 1.15)));
    },
    holeStern(i) {
      sterne[i].weg = true;
      jubel = 0.8;
    },
    /** getroffene Sterne als Umriss, die übrigen voll. Ohne Angabe: alle voll */
    zeigeSterne(getroffen = []) {
      sterne.forEach((s, i) => setzeForm(s, getroffen.includes(i) ? "umriss" : "voll"));
    },
    feiern(s) {
      jubel = s;
    },
    /** Punktspur eines Laufs bis zum Takt n (Standard: ganz), alt = blasser, weil seitdem etwas verstellt wurde */
    spur(weg, n = weg?.length ?? 0, alt = false) {
      const z = Math.min(400, Math.floor(n / 6));
      for (let i = 0; i < z; i++) {
        const [x, y] = weg[i * 6];
        dummy.position.set(...vorn(x, y, 0.95));
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        spurM.setMatrixAt(i, dummy.matrix);
      }
      spurM.count = z;
      spurM.instanceMatrix.needsUpdate = true;
      spurM.material.opacity = alt ? 0.32 : 0.8;
    },
    welt(px, py) {
      return [(px - MX) / blick.e + blick.x, 4.5 + blick.y - (py - mitteY) / blick.e];
    },
    /** Ort auf dem Schirm bei ruhender Kamera, schirmJetzt: während sie noch mitgeht */
    schirm(x, y) {
      return [MX + x * E, mitteY - (y - 4.5) * E];
    },
    schirmJetzt(x, y) {
      return [MX + (x - blick.x) * blick.e, mitteY - (y - 4.5 - blick.y) * blick.e];
    },
    einheit: () => E,
    beende() {
      sz.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) {
          m.map?.dispose();
          m.dispose();
        }
      });
      sz.environment.dispose();
      pm.dispose();
      re.dispose();
      re.forceContextLoss();
    },
  };
}
