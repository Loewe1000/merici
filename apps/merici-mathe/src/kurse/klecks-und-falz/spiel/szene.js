// Schreibtisch mit Schneidematte, Blatt, Locher und dem Fenster dahinter. Kennt keine Regeln.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { baueWelt, KURVE, leinwand, matt } from "../../spielwerk/welt.js";
import { baueLocher } from "./locher.js";
import { bauePapier, welt } from "./papier.js";
import { LOCH, ZEICHEN, baueEbene } from "./zeichnung.js";

const HINTEN = -13,
  FENSTER = [0, 7.6, HINTEN + 0.75]; // Mitte des aufgehängten Blattes

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0xb98a5a,
      umgebung: 0.36,
      sonne: { farbe: 0xffedcf, staerke: 2.2, ort: [-8, 17, -4] },
      licht: { oben: 0xfff4e2, unten: 0xa07a52, staerke: 1.0 },
      schatten: 12,
      oeffnung: 14,
    }),
    { szene } = w;
  w.kamera.near = 4;
  const vonVorn = new THREE.DirectionalLight(0xfff1dc, 1.1); // für Gesicht, Wand und Fenster, wirft keinen Schatten
  vonVorn.position.set(2, 5, 30);
  szene.add(vonVorn);

  // ---- Tisch und Matte ----
  const holz = leinwand(1024, 1024, (g, b, h) => {
    const z = wuerfel(8);
    g.fillStyle = "#b9824f";
    g.fillRect(0, 0, b, h);
    for (let brett = 0; brett < 4; brett++) {
      g.fillStyle = ["#bd8652", "#b57d4a", "#c08a56", "#b8804e"][brett];
      g.fillRect(0, brett * 256, b, 256);
      for (let i = 0; i < 34; i++) {
        const y = brett * 256 + z.zahl() * 256,
          a = z.zahl() * 7;
        g.strokeStyle = z.zahl() < 0.6 ? "#8f5d3022" : "#e0b07a22";
        g.lineWidth = 1 + z.zahl() * 4;
        g.beginPath();
        for (let x = 0; x <= b; x += 64) g.lineTo(x, y + Math.sin((x / b) * Math.PI * 2 + a) * 6);
        g.stroke();
      }
      g.fillStyle = "#7a4c2655";
      g.fillRect(0, brett * 256, b, 3);
    }
  });
  holz.wrapS = holz.wrapT = THREE.RepeatWrapping;
  holz.repeat.set(4, 2.2);
  const tisch = new THREE.Mesh(new THREE.PlaneGeometry(96, 52), matt(0xffffff, 0.7, { map: holz }));
  tisch.rotation.x = -Math.PI / 2;
  tisch.position.set(0, -0.14, HINTEN + 26);
  tisch.receiveShadow = true;
  szene.add(tisch);

  const M = 10.6,
    matte = new THREE.Shape(),
    k = 0.45,
    m2 = M / 2;
  matte.moveTo(-m2 + k, -m2);
  for (const [x, y, a, b] of [
    [m2, -m2, 0, 1],
    [m2, m2, -1, 0],
    [-m2, m2, 0, -1],
    [-m2, -m2, 1, 0],
  ]) {
    const vor = [x - (b ? Math.sign(x) * k : 0), y + (a ? -Math.sign(y) * 0 : 0)];
    matte.lineTo(b ? vor[0] : x, b ? y : y - Math.sign(y) * k);
    matte.quadraticCurveTo(x, y, x + a * k, y + b * k);
  }
  const mg = new THREE.ExtrudeGeometry(matte, { depth: 0.12, bevelEnabled: false, curveSegments: 10 }),
    mu = mg.attributes.uv;
  for (let i = 0; i < mu.count; i++) mu.setXY(i, mu.getX(i) / M + 0.5, mu.getY(i) / M + 0.5);
  const mattenbild = leinwand(2048, 2048, (g, b) => {
    const z = b / M,
      X = (x) => (x - 4.5 + m2) * z,
      Y = (y) => (4.5 - y + m2) * z;
    g.fillStyle = "#2f6c5f";
    g.fillRect(0, 0, b, b);
    g.strokeStyle = "#a9d3c038";
    g.lineWidth = 2;
    for (let i = -1; i < 10; i++) {
      g.beginPath();
      g.moveTo(X(i + 0.5), Y(-0.4));
      g.lineTo(X(i + 0.5), Y(9.4));
      g.moveTo(X(-0.4), Y(i + 0.5));
      g.lineTo(X(9.4), Y(i + 0.5));
      g.stroke();
    }
    g.fillStyle = "#e9f5ea";
    g.font = `700 ${0.42 * z}px Jost`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 1; i <= 8; i++) (g.fillText(i, X(i), Y(0.12) + 0.03 * z), g.fillText(i, X(0.12), Y(i) + 0.03 * z));
  });
  const mattenteil = new THREE.Mesh(mg, [matt(0xffffff, 0.85, { map: mattenbild }), matt(0x214e45, 0.9)]);
  mattenteil.rotation.x = -Math.PI / 2;
  mattenteil.position.y = -0.12;
  mattenteil.receiveShadow = mattenteil.castShadow = true;
  szene.add(mattenteil);

  // ---- Leuchttisch (ab Kapitel 2 anstelle der Matte): Rahmen, leuchtende Scheibe, Schalter mit Kabel ----
  const scheibenbild = leinwand(1024, 1024, (g, b) => {
    const z = b / M,
      X = (x) => (x - 4.5 + m2) * z,
      Y = (y) => (4.5 - y + m2) * z,
      v = g.createRadialGradient(b / 2, b / 2, b * 0.2, b / 2, b / 2, b * 0.74);
    v.addColorStop(0, "#f4fdff");
    v.addColorStop(0.7, "#dff3f6");
    v.addColorStop(1, "#b9dde4");
    g.fillStyle = v;
    g.fillRect(0, 0, b, b);
    g.strokeStyle = "#5f93a040";
    g.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(X(i + 0.5), Y(0.5));
      g.lineTo(X(i + 0.5), Y(8.5));
      g.moveTo(X(0.5), Y(i + 0.5));
      g.lineTo(X(8.5), Y(i + 0.5));
      g.stroke();
    }
    g.fillStyle = "#24505c";
    g.font = `700 ${0.42 * z}px Jost`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 1; i <= 8; i++) (g.fillText(i, X(i), Y(0.12) + 0.03 * z), g.fillText(i, X(0.12), Y(i) + 0.03 * z));
  });
  const leuchttisch = new THREE.Group(),
    glas = new THREE.MeshBasicMaterial({ map: scheibenbild, toneMapped: false }),
    platte = new THREE.Mesh(mg, [glas, matt(0x9fc3ca, 0.6)]);
  platte.rotation.x = -Math.PI / 2;
  platte.position.y = -0.12;
  leuchttisch.add(platte);
  {
    const b = new Bau(),
      R = m2 + 0.2;
    for (const s of [-1, 1]) {
      b.kasten(0.44, 0.34, 2 * R + 0.44, 0x4a4f63, { p: [s * R, -0.02, 0] });
      b.kasten(2 * R, 0.34, 0.44, 0x4a4f63, { p: [0, -0.02, s * R] });
    }
    // Schalter am Rahmen, von ihm führt das Kabel über den Tisch nach hinten
    b.kasten(0.3, 0.12, 0.7, 0xe9e4d6, { p: [R, 0.18, -3.4] });
    b.kasten(0.2, 0.1, 0.3, 0xe0793a, { p: [R, 0.26, -3.55] });
    let von = [R + 0.2, -0.06, -4.6];
    for (let i = 1; i <= 14; i++) {
      const bis = [R + 0.2 + i * 0.42, -0.06, -4.6 - Math.sin(i * 0.36) * 1.1 - i * 0.22];
      b.stange(von, bis, 0.07, 0x3a3f50, { n: 8 });
      von = bis;
    }
    const n = b.netz();
    n.castShadow = n.receiveShadow = true;
    leuchttisch.add(n);
  }
  leuchttisch.visible = false;
  szene.add(leuchttisch);

  // ---- Kram auf dem Tisch ----
  {
    const b = new Bau();
    // umgekipptes Tintenfass
    const fass = { r: [0, 0.5, Math.PI / 2 - 0.12] };
    b.rolle(0.95, 1.02, 1.35, 0x3a4a8c, { ...fass, p: [-8.6, 0.85, -2.6], n: 36 });
    b.rolle(0.55, 0.55, 0.3, 0x2c3a72, { ...fass, p: [-7.95, 0.95, -2.95], n: 30 });
    b.rolle(1.03, 1.03, 0.62, 0xf3e6c8, { ...fass, p: [-8.62, 0.85, -2.6], n: 36 });
    // Bleistift und Radiergummi
    b.stange([-9.6, 0.1, 3.2], [-6.9, 0.1, 5.4], 0.17, 0xe9b23a, { n: 6 });
    b.stange([-6.9, 0.1, 5.4], [-6.55, 0.1, 5.69], 0.17, 0xf0d3a4, { r2: 0.05, n: 12 });
    b.stange([-6.62, 0.1, 5.63], [-6.52, 0.1, 5.71], 0.065, 0x33363d, { r2: 0.015, n: 10 });
    b.stange([-9.6, 0.1, 3.2], [-9.85, 0.1, 3], 0.18, 0xd97b84, { n: 16 });
    // Teller mit Keksen
    b.rolle(1.75, 1.2, 0.16, 0xf7f1e4, { p: [8.9, -0.04, -4.2], n: 48 });
    b.ring(1.68, 0.07, 0x5f9fb8, { p: [8.9, 0.05, -4.2], r: [Math.PI / 2, 0, 0], n: 48 });
    for (const [x, z, y] of [
      [8.4, -4.4, 0.16],
      [9.4, -3.8, 0.16],
      [8.95, -4.5, 0.38],
    ]) {
      b.rolle(0.68, 0.72, 0.22, 0xc98a45, { p: [x, y, z], n: 26 });
      for (let i = 0; i < 6; i++)
        b.kugel(0.085, 0x5a3420, {
          p: [x + Math.cos(i * 2.4) * (0.15 + i * 0.07), y + 0.11, z + Math.sin(i * 2.4) * (0.15 + i * 0.07)],
          n: 10,
          m: 8,
        });
    }
    szene.add(b.netz());
    const lache = new THREE.Mesh(
      new THREE.ShapeGeometry(
        (() => {
          const f = new THREE.Shape();
          for (let i = 0; i <= 40; i++) {
            const a = (i / 40) * Math.PI * 2,
              q = 1.05 + 0.2 * Math.sin(a * 3 + 1) + 0.13 * Math.sin(a * 5);
            f[i ? "lineTo" : "moveTo"](Math.cos(a) * q * 1.1, Math.sin(a) * q * 0.8);
          }
          return f;
        })(),
      ),
      new THREE.MeshStandardMaterial({ color: 0x24297a, roughness: 0.12 }),
    );
    lache.rotation.x = -Math.PI / 2;
    lache.position.set(-7.1, -0.13, -3.5);
    lache.receiveShadow = true;
    szene.add(lache);
  }

  // ---- Wand und Fenster ----
  {
    const b = new Bau(),
      W = 0xe7d3b4,
      R = 0xfaf4e6,
      z = HINTEN;
    b.kasten(100, 6, 0.6, W, { p: [0, -1.9, z] });
    b.kasten(100, 14, 0.6, W, { p: [0, 22.4, z] });
    for (const s of [-1, 1]) b.kasten(34, 40, 0.6, W, { p: [s * 32.5, 8, z] });
    b.kasten(32, 0.5, 2.4, R, { p: [0, 1.25, z + 0.7] });
    b.kasten(32, 0.55, 0.9, R, { p: [0, 15.2, z] });
    for (const x of [-15.3, -5.7, 5.7, 15.3]) b.kasten(0.5, 14, 0.7, R, { p: [x, 8, z] });
    szene.add(b.netz());
    const himmel = leinwand(1024, 512, (g, br, h) => {
      const v = g.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, "#6fb7e6");
      v.addColorStop(0.6, "#cfeaf2");
      v.addColorStop(1, "#fff0c9");
      g.fillStyle = v;
      g.fillRect(0, 0, br, h);
      const s = g.createRadialGradient(620, 150, 10, 620, 150, 330);
      s.addColorStop(0, "#fffdf0");
      s.addColorStop(0.14, "#fff6cfee");
      s.addColorStop(1, "#fff0b000");
      g.fillStyle = s;
      g.fillRect(0, 0, br, h);
      g.fillStyle = "#ffffffc8";
      for (const [x, y, q] of [
        [180, 120, 1],
        [860, 90, 0.8],
        [420, 60, 0.6],
      ])
        for (const [a, c, d] of [
          [0, 0, 34],
          [38, 6, 26],
          [-36, 8, 24],
          [70, 14, 16],
        ]) {
          g.beginPath();
          g.arc(x + a * q, y + c * q, d * q, 0, 7);
          g.fill();
        }
      for (const [y, f, a] of [
        [360, "#9cc98e", 0],
        [400, "#76b06f", 2],
        [445, "#559a5c", 4],
      ]) {
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= br; x += 16) g.lineTo(x, y + Math.sin(x / 120 + a) * 18 + Math.sin(x / 47 + a) * 5);
        g.lineTo(br, h);
        g.fill();
      }
    });
    const draussen = new THREE.Mesh(new THREE.PlaneGeometry(64, 32), new THREE.MeshBasicMaterial({ map: himmel, toneMapped: false }));
    draussen.position.set(0, 9, HINTEN - 9);
    szene.add(draussen);
  }

  // ---- Blatt, Zeichenebene, Locher ----
  const blatt = new THREE.Group(),
    papier = bauePapier(),
    leiste = baueEbene(),
    stift = leiste.getContext("2d"),
    tex = new THREE.CanvasTexture(leiste);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const ebene = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }),
  );
  ebene.rotation.x = -Math.PI / 2;
  ebene.position.y = 0.2;
  ebene.renderOrder = 3;
  blatt.add(papier.gruppe, ebene);
  szene.add(blatt);
  const locher = baueLocher();
  szene.add(locher.g);

  const glanz = leinwand(128, 128, (g) => {
      const v = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      v.addColorStop(0, "#fff8dc");
      v.addColorStop(0.3, "#ffeeb080");
      v.addColorStop(1, "#ffe08000");
      g.fillStyle = v;
      g.fillRect(0, 0, 128, 128);
    }),
    scheine = new THREE.Group(),
    galerie = new THREE.Group();
  scheine.visible = false;
  szene.add(scheine, galerie);

  let amFenster = false,
    karte = 0,
    platz = { ort: [6.8, 0, 1.6], gross: 1 },
    frueher = [],
    runde = 0;

  const hochkant = () => r.$("bild").clientHeight > r.$("bild").clientWidth;
  const flachesHandy = () => !hochkant() && r.frei().h < 420,
    sims = () => (flachesHandy() ? [5.4, 2.8, HINTEN + 1.7] : [hochkant() ? 2.9 : 6.6, 1.5, HINTEN + 1.7]);
  /** Kamera nach Lage des Bildes. karte: so viel Breite braucht eine Erklärkarte links */
  function ansicht(dauer = 0) {
    const f = r.frei(),
      hoch = hochkant(),
      schmal = flachesHandy();
    if (amFenster) {
      // Am flachen Handy hängt das Blatt links, der Locher schaut rechts unten herein
      const [von, bis, unten] = schmal ? [-4.3, 6.6, 2.75] : hoch ? [-4.6, 4.6, 1.5] : [-8.6, 8.6, 1.9];
      if (!dauer && scheine.visible) locher.g.position.set(...sims());
      ordneGalerie(hoch);
      return w.zeige({ min: [von, unten, FENSTER[2]], max: [bis, 11.9, FENSTER[2]], richtung: [0, 0.06, 1], rand: hoch ? 4 : 2 }, dauer);
    }
    const luft = f.h - (f.b - 12) * 0.985,
      oben = hoch ? Math.max(4, luft * 0.62) : schmal ? 2 : 6;
    platz = hoch
      ? f.b < 560
        ? { ort: [3.1, 0, -4.75], gross: 0.6 }
        : { ort: [0.1, 0, -4.5], gross: 0.5 }
      : schmal
        ? { ort: [-5.75, 0, 2.4], gross: 0.7 }
        : { ort: [6.35, 0, 1.4], gross: 1.05 };
    if (!unterwegs) stelleLocher();
    const wo = schmal ? [oben, 2, 2, Math.max(2, f.b - f.h * 1.02)] : [oben, hoch || karte ? 6 : Math.max(6, (f.b - f.h) * 0.28), 4, 6 + karte];
    return w.zeige({ min: [-4.72, 0, -4.05], max: [4.06, 0.1, 4.74], richtung: [0, 1, hoch ? 0.2 : schmal ? 0.16 : 0.4], rand: wo }, dauer);
  }
  let unterwegs = false;
  function stelleLocher() {
    locher.g.position.set(...platz.ort);
    locher.g.scale.setScalar(platz.gross);
    locher.g.rotation.set(-0.62, platz.ort[0] < 0 ? 0.25 : -0.25, 0);
  }
  r.beiMass(() => ansicht());
  w.jeBild((dt, t) => {
    locher.lebe(dt, t, w.ruhig);
    if (scheine.visible) scheine.children.forEach((s, i) => (s.material.opacity = 0.3 + 0.1 * Math.sin(t * 1.6 + i)));
  });

  /** Papierscheiben fliegen aus dem Loch */
  const scheibe = new THREE.CircleGeometry(LOCH * 0.62, 20);
  function flocken(ort, farben) {
    const teile = farben
      .flatMap((f) => [f, f])
      .map((farbe, i) => {
        const m = new THREE.Mesh(scheibe, new THREE.MeshStandardMaterial({ color: farbe, side: THREE.DoubleSide, roughness: 0.9 })),
          a = Math.random() * 7,
          v = 2 + Math.random() * 2.4;
        m.scale.setScalar(i % 2 ? 0.55 : 0.9);
        m.castShadow = true;
        szene.add(m);
        return { m, v: [Math.cos(a) * v, 6 + Math.random() * 3.5, Math.sin(a) * v], d: [Math.random() * 9 - 4, Math.random() * 9 - 4] };
      });
    void w
      .lauf(
        1,
        (k) => {
          for (const { m, v, d } of teile) {
            m.position.set(ort[0] + v[0] * k, Math.max(0.14, ort[1] + v[1] * k - 9 * k * k), ort[2] + v[2] * k);
            m.rotation.set(d[0] * k * (1 - k) - Math.PI / 2, d[1] * k * (1 - k), 0);
            m.material.transparent = true;
            m.material.opacity = k < 0.75 ? 1 : (1 - k) * 4;
          }
        },
        KURVE.gerade,
        0,
        true,
      )
      .then(() => teile.forEach(({ m }) => (m.removeFromParent(), m.material.dispose())));
  }

  function kleinesBlatt({ l, f }, ruecken) {
    const t = leinwand(160, 160, (g) => {
      g.fillStyle = ruecken[f % ruecken.length][0];
      g.fillRect(0, 0, 160, 160);
      g.globalCompositeOperation = "destination-out";
      for (const i of l) (g.beginPath(), g.arc(((i % 8) + 0.5) * 20, (7.5 - Math.floor(i / 8)) * 20, 7.2, 0, 7), g.fill());
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, toneMapped: false }));
  }
  function ordneGalerie(hoch) {
    const orte = hoch
      ? [-3.6, -1.7, 0.2].map((x) => [x, -5.05])
      : [
          [-1, 1],
          [1, 1],
          [-1, -1],
          [1, -1],
          [-2, 1],
          [2, 1],
          [-2, -1],
          [2, -1],
        ].map(([x, y]) => [Math.sign(x) * (3.8 + Math.abs(x) * 4.1), y * 2.15]);
    galerie.children.forEach((m, i) => {
      m.visible = !!orte[i];
      m.scale.setScalar(hoch ? 0.5 : 1);
      if (orte[i]) m.position.set(orte[i][0], FENSTER[1] + orte[i][1], FENSTER[2] - 0.2);
      m.rotation.z = (((i * 37) % 7) - 3) * 0.012;
    });
  }

  return {
    w,
    papier,
    locher,
    ansicht,
    /** Neues Blatt auf der Matte. frisch: es gleitet herein */
    neu(blattbild, pack) {
      runde++;
      amFenster = unterwegs = false;
      scheine.visible = false;
      scheine.clear();
      blatt.position.set(0, 0, 0);
      blatt.rotation.set(0, 0, 0);
      papier.leuchte(blattbild.licht ? 0.6 : 0);
      mattenteil.visible = !blattbild.licht;
      leuchttisch.visible = !!blattbild.licht;
      papier.durchlicht(blattbild.licht ? 1 : 0);
      papier.male(blattbild);
      papier.liege(pack);
      locher.jubel(false);
      locher.miene(0.4);
      locher.schau(-0.6, -0.4);
      locher.leib.scale.set(1, 1, 1);
      locher.leib.position.set(0, 0, 0);
      ansicht();
      stelleLocher();
      if (w.ruhig) return;
      blatt.position.set(-13, 0.6, 1.5);
      blatt.rotation.y = 0.35;
      void w.fahre(blatt, { ort: [0, 0, 0], dreh: [0, 0, 0] }, 0.5, KURVE.raus);
    },
    /** tu(g) malt die Zeichenebene neu; ohne tu bleibt sie leer */
    zeichne(tu) {
      stift.clearRect(0, 0, ZEICHEN, ZEICHEN);
      tu?.(stift);
      tex.needsUpdate = true;
      ebene.visible = !!tu;
    },
    async falte(vor, nach, dauer) {
      await w.lauf(dauer, (k) => papier.rolle(vor, nach, k), KURVE.sanft);
      papier.liege(nach);
    },
    async klappeAuf(vor, nach, dauer) {
      await w.lauf(dauer, (k) => papier.rolle(vor, nach, 1 - k), KURVE.sanft);
      papier.liege(vor);
    },
    /** Kästchen unter dem Zeiger, mit Nachkommastellen */
    zelle(e) {
      const p = w.aufEbene(e, papier.oben());
      return p && [p.x + 4.5, 4.5 - p.z];
    },
    schirm: (p, h = papier.oben()) => w.schirm(welt(p, h)),
    schauZu(p) {
      const q = locher.g.position;
      locher.schau((p[0] - 4.5 - q.x) / 5, (q.z - 4.5 + p[1]) / 5);
    },
    /** Der Locher springt auf das Kästchen und locht. tu() genau im Moment des Durchschlags */
    async loche(p, farben, tu, tempo = 1) {
      const oben = papier.oben(),
        ziel = welt(p, oben),
        g = locher.g,
        l = locher.leib,
        k = 0.92;
      unterwegs = true;
      locher.miene(0.7);
      await w.fahre(g, { ort: [ziel[0], oben + 1.5, ziel[2]], dreh: [0, 0, 0], gross: k, bogen: 1.2 }, 0.34 / tempo, KURVE.sanft);
      await w.lauf(0.11 / tempo, (q) => (g.position.y = oben + 1.5 * (1 - q)), KURVE.rein);
      tu();
      flocken(ziel, farben);
      await w.lauf(
        0.2 / tempo,
        (q) => {
          const z = Math.sin(q * Math.PI) * 0.24;
          l.scale.set(1 + z * 0.6, 1 - z, 1 + z * 0.6);
        },
        KURVE.gerade,
      );
      await w.fahre(
        g,
        { ort: platz.ort, dreh: [-0.62, platz.ort[0] < 0 ? 0.25 : -0.25, 0], gross: platz.gross, bogen: 1.4 },
        0.36 / tempo,
        KURVE.sanft,
      );
      unterwegs = false;
      locher.miene(0.4);
      stelleLocher();
    },
    stimmung(x) {
      locher.miene(x);
      locher.jubel(x > 0.8);
      if (x > 0.8 && !w.ruhig) void w.lauf(0.9, (q) => (locher.leib.position.y = Math.abs(Math.sin(q * Math.PI * 2)) * 0.7), KURVE.gerade);
    },
    /** Blatt ans Fenster hängen. alte: [{ l: Löcher, f: Farbe }] der schon geschafften Blätter */
    async zumFenster(loecher, alte, ruecken) {
      const n = runde;
      if (alte !== frueher) {
        frueher = alte;
        for (const m of [...galerie.children]) w.entsorge(m);
        alte.forEach((a) => galerie.add(kleinesBlatt(a, ruecken)));
      }
      amFenster = unterwegs = true;
      papier.schattenAn(false);
      void w.fahre(locher.g, { ort: sims(), dreh: [-0.05, -0.3, 0], gross: 0.95, bogen: 3 }, w.ruhig ? 0 : 1.1);
      void ansicht(w.ruhig ? 0 : 1.15);
      await w.fahre(blatt, { ort: FENSTER, dreh: [Math.PI / 2, 0, 0], bogen: 1.5 }, w.ruhig ? 0 : 1.1);
      if (n !== runde) return;
      for (const i of loecher) {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: glanz, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }),
        );
        s.position.set((i % 8) - 3.5 + FENSTER[0], Math.floor(i / 8) - 3.5 + FENSTER[1], FENSTER[2] + 0.3);
        s.scale.setScalar(1.2);
        scheine.add(s);
      }
      scheine.visible = true;
      await w.lauf(0.4, papier.leuchte);
    },
    amFenster: () => amFenster,
    /** Breite für eine Erklärkarte links vom Blatt freihalten */
    karte(b) {
      if (b === karte) return;
      karte = b;
      ansicht(w.ruhig ? 0 : 0.35);
    },
    sterne: (p) => void w.funken(welt(p, 0.4), ["#ffd34d", "#f0a010", "#fff3c4"], { n: 14, tempo: 3, dauer: 0.8, groesse: 0.16 }),
    beende() {
      runde++;
      scheibe.dispose();
      w.beende();
    },
  };
}
