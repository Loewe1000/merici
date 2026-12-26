// Die Bühne: Himmel, Mondboden, Tafel mit Koordinatensystem, Kanone, Strahl und Splitter. Kennt keine Regeln.
import * as THREE from "three";
import { baueWelt } from "../../spielwerk/welt.js";
import { RICHTUNG } from "./regeln.js";
import { baueHimmel, lichtstube, WELTEN } from "./himmel.js";
import {
  FARBE,
  FELSEN,
  STEIN,
  STEINE,
  basis,
  boden,
  ding,
  foerderturm,
  geruest,
  glanzTextur,
  kristallfarbe,
  landeplatz,
  loren,
  planet,
  rakete,
  ring,
  satellit,
  schein,
  schiene,
  station,
  verschmelze,
} from "./teile.js";

export { STEIN };
const GITTER = 0xb9c0f0,
  R = 6.6, // halbe Breite und Höhe der Tafel
  T = 5.6;
const vieleck = (n) => new THREE.CircleGeometry(1, n);

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0x191340,
      umgebung: 0.5,
      oeffnung: 28,
      sonne: { farbe: 0xffdfb0, staerke: 3, ort: [-7, 9, 12] },
      licht: { oben: 0xbfc8ff, unten: 0x5a3550, staerke: 1.1 },
      schatten: 14,
      nebel: { farbe: 0x4a3a68, von: 1.02, bis: 3.4, relativ: true },
    }),
    { szene, kamera, renderer, ruhig } = w;
  renderer.toneMappingExposure = 1.15;
  szene.environment?.dispose();
  szene.environment = lichtstube(renderer);
  w.sonne.shadow.radius = 4;
  w.sonne.shadow.autoUpdate = false; // jedes dritte Bild reicht
  const gegen = new THREE.DirectionalLight(0xff7ab8, 0.9),
    blitz = new THREE.PointLight(0xffffff, 0, 12, 1.4);
  gegen.position.set(8, -4, 3);
  szene.add(gegen, blitz);

  // ---------- Kulisse ----------
  const himmel = baueHimmel(renderer),
    kulisse = new THREE.Group();
  szene.add(himmel.netz, kulisse);
  let grosser = null,
    grosserRing = null,
    weltNr = -1;
  const mond = planet([0x6b5a7a, 0x8a7690, 0xa9929c, 0xcbb3a8], 1.5),
    links = basis(),
    rechts = landeplatz(),
    sat = verschmelze(satellit()),
    flieger = verschmelze(rakete()),
    turm = foerderturm(8.6),
    grund = boden(),
    zug = loren(),
    baer = links.userData.baer,
    flamme = schein(0xffa040, 1.4, 0.9);
  verschmelze(links, [baer]);
  verschmelze(rechts);
  flamme.position.y = -1;
  flamme.renderOrder = -4;
  flieger.add(flamme);
  kulisse.add(mond, links, rechts, sat, flieger, turm, grund, zug);
  let sa = 7;
  const z = () => (sa = (sa * 16807) % 2147483647) / 2147483647,
    ANZ = 80,
    guertel = FELSEN.slice(0, 3).map((g, i) => {
      const n = new THREE.InstancedMesh(g, STEINE[i], ANZ);
      n.frustumCulled = false;
      kulisse.add(n);
      return n;
    }),
    brocken = Array.from({ length: ANZ * 3 }, () => ({
      x: (z() - 0.5) * 60,
      y: (z() - 0.5) * 5 + (z() - 0.5) * 3,
      z: -8 - 22 * z(),
      r: 0.1 + 0.5 * z() ** 3,
      d: z() * 6,
      v: 0.1 + z() * 0.3,
    })),
    staubOrt = new Float32Array(Array.from({ length: 140 }, () => [(z() - 0.5) * 34, (z() - 0.5) * 24, -7 + z() * 4]).flat()),
    staub = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(staubOrt, 3)),
      new THREE.PointsMaterial({
        ...{ map: glanzTextur(), color: 0xffd9a0, size: 0.16, transparent: true, opacity: 0.4 },
        ...{ blending: THREE.AdditiveBlending, depthWrite: false },
      }),
    );
  staub.frustumCulled = false;
  staub.renderOrder = -4;
  kulisse.add(staub);

  // ---------- Tafel ----------
  const brett = new THREE.Group(),
    flach = new THREE.PlaneGeometry(1, 1);
  szene.add(brett);
  const flaeche = (farbe, deckung = 1, o = {}) =>
    new THREE.MeshBasicMaterial({
      color: farbe,
      transparent: true,
      opacity: deckung,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
      ...o,
    });
  function setz(n, ordnung, wohin = brett) {
    n.renderOrder = ordnung;
    wohin.add(n);
    return n;
  }
  const strich = (farbe, deckung, ordnung, o) => setz(new THREE.Mesh(flach, flaeche(farbe, deckung, o)), ordnung);
  function lege(n, x1, y1, x2, y2, dick) {
    n.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    n.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    n.scale.set(Math.hypot(x2 - x1, y2 - y1) || 1e-4, dick, 1);
    return n;
  }
  {
    const tafel = strich(FARBE.feld, 1, -2),
      fang = setz(new THREE.Mesh(flach, new THREE.ShadowMaterial({ opacity: 0.38, color: 0x05021a, depthWrite: false })), -1.5);
    tafel.scale.set(13.6, 11.5, 1);
    tafel.position.z = -0.4;
    fang.scale.copy(tafel.scale);
    fang.position.z = -0.38;
    fang.receiveShadow = true;
  }
  for (let x = -6; x <= 6; x++) lege(strich(GITTER, 0.3, -1), x, -T, x, T, 0.032);
  for (let y = -5; y <= 5; y++) lege(strich(GITTER, 0.3, -1), -R, y, R, y, 0.032);
  for (const [a, b, c, d] of [
    [-R, -T, R, -T],
    [-R, T, R, T],
    [-R, -T, -R, T],
    [R, -T, R, T],
  ])
    lege(strich(GITTER, 0.45, -1), a, b, c, d, 0.05);
  const achse = (...a) => lege(strich(FARBE.creme, 1, -0.5), ...a);
  achse(-R, 0, 6.5, 0, 0.075);
  achse(0, -T, 0, 5.5, 0.075);
  for (let x = -6; x <= 6; x++) if (x) achse(x, -0.13, x, 0.13, 0.055);
  for (let y = -5; y <= 5; y++) if (y) achse(-0.15, y, 0.15, y, 0.055);
  for (const [x, y, dreh] of [
    [6.52, 0, 0],
    [0, 5.52, Math.PI / 2],
  ]) {
    const n = setz(new THREE.Mesh(vieleck(3), flaeche(FARBE.creme)), -0.4);
    n.position.set(x, y, 0);
    n.rotation.z = dreh;
    n.scale.set(0.2, 0.17, 1);
  }
  /** Achsenzahl. Ein Stück Tafel dahinter unterbricht die Gitterlinie, damit sie nicht durch die Ziffer läuft */
  function zahl(text, x, y) {
    const c = document.createElement("canvas"),
      g = c.getContext("2d"),
      neg = text < 0,
      wort = String(text).replace("-", ""),
      name = /[a-z]/.test(wort);
    c.width = 128;
    c.height = 96;
    g.font = name ? 'italic 84px "Mathe"' : '78px "Mathe"';
    g.textAlign = "center";
    g.fillStyle = "#fbf1e2";
    g.fillText(wort, neg ? 76 : 64, 74);
    if (neg) g.fillRect(18, 45, 32, 6);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const n = new THREE.Group(),
      bild = setz(new THREE.Mesh(flach, flaeche(0xffffff, 1, { map: t, depthTest: false })), 3, n),
      hinter = setz(new THREE.Mesh(flach, flaeche(FARBE.feld)), -0.9, n);
    bild.scale.set(1.333, 1, 1);
    hinter.scale.set(0.62, 0.95, 1);
    n.position.set(x, y, 0);
    n.userData = { x, y, wert: name ? 0 : text };
    brett.add(n);
    return n;
  }
  const xZahlen = [],
    yZahlen = [],
    namen = [zahl("x", 6.36, 0.45), zahl("y", 0.44, 5.3)];
  for (let x = -6; x <= 6; x++) if (x) xZahlen.push(zahl(x, x, 0));
  for (let y = -5; y <= 5; y++) if (y) yZahlen.push(zahl(y, 0, y));

  const gleis = verschmelze(schiene(5.5)),
    stat = station(),
    { turm: rohr, pilot, glut } = stat.userData;
  gleis.position.z = 0.1;
  stat.position.z = 0.05;
  brett.add(gleis, geruest(6.85, T, 8), stat);
  // Der Punkt (0 | b) auf der y-Achse, immer obenauf
  const punkt = new THREE.Group();
  for (const [halb, farbe, o] of [
    [0.165, 0x0a0624, 8.6],
    [0.125, FARBE.b, 8.7],
  ]) {
    setz(new THREE.Mesh(vieleck(28), flaeche(farbe, 1, { depthTest: false })), o, punkt).scale.setScalar(halb);
  }
  brett.add(punkt);

  // ---------- Steigungsdreieck und Richtung ----------
  const dreieck = new THREE.Group(),
    ecken = new THREE.BufferAttribute(new Float32Array(9), 3),
    fuellung = setz(new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", ecken), flaeche(FARBE.m, 0.3)), 0.4, dreieck),
    kanten = [FARBE.m, FARBE.m, FARBE.laser].map((f, i) => setz(new THREE.Mesh(flach, flaeche(f)), 2 - i * 0.01, dreieck)),
    spitze = setz(new THREE.Mesh(vieleck(24), flaeche(FARBE.m)), 2.1, dreieck);
  fuellung.frustumCulled = false;
  spitze.scale.setScalar(0.13);
  brett.add(dreieck);
  // Vor dem Schuss: an beiden Enden des Rohrs ein kurzes Stück Strahl, es dreht sich mit
  const richtung = new THREE.Group();
  for (const s of [-1, 1]) lege(setz(new THREE.Mesh(flach, flaeche(FARBE.laser)), 2, richtung), s * 0.5, 0, s * RICHTUNG, 0, 0.1);
  brett.add(richtung);
  /** Von (0 | b) aus rechts Kästchen zur Seite und hoch Kästchen nach oben. an: false blendet es aus */
  function zeigeDreieck({ b, rechts, hoch, an }) {
    dreieck.visible = an;
    if (!an) return;
    const x = rechts,
      y = b + hoch;
    [
      [0, b],
      [x, b],
      [x, y],
    ].forEach(([p, q], i) => ecken.setXYZ(i, p, q, 0));
    ecken.needsUpdate = true;
    kanten[0].visible = kanten[1].visible = fuellung.visible = spitze.visible = hoch !== 0;
    lege(kanten[0], 0, b, x, b, 0.1);
    lege(kanten[1], x, b, x, y, 0.1);
    lege(kanten[2], 0, b, x, y, 0.09);
    spitze.position.set(x, y, 0);
  }

  // ---------- Dinge im Feld ----------
  let dinge = [];
  const rahmenBild = (() => {
    const c = document.createElement("canvas"),
      g = c.getContext("2d");
    c.width = c.height = 256;
    g.strokeStyle = "#fff";
    g.lineWidth = 6;
    g.setLineDash([20, 15]);
    g.fillStyle = "rgba(255,255,255,.1)";
    g.beginPath();
    g.roundRect(8, 8, 240, 240, 40);
    g.fill();
    g.stroke();
    return new THREE.CanvasTexture(c);
  })();
  function setzeFeld(teile) {
    for (const d of dinge) brett.remove(d.g, d.rahmen ?? d.g);
    dinge = teile.map((t, i) => {
      const g = ding(t.art, i);
      let rahmen = null;
      g.position.set(t.x, t.y, 0);
      brett.add(g);
      if (t.art === "bombe") {
        const [x1, x2] = [Math.max(-R, t.x - 1.45), Math.min(R, t.x + 1.45)],
          [y1, y2] = [Math.max(-T, t.y - 1.45), Math.min(T, t.y + 1.45)];
        rahmen = setz(new THREE.Mesh(flach, flaeche(0xf6e7d2, 0.55, { map: rahmenBild })), -0.95);
        rahmen.scale.set(x2 - x1, y2 - y1, 1);
        rahmen.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
      }
      return { g, t, i, rahmen, da: true, ein: ruhig ? 1 : -i * 0.03 };
    });
    stelle();
  }
  function nimm(i) {
    const d = dinge[i];
    d.da = d.g.visible = false;
    if (d.rahmen) d.rahmen.visible = false;
  }

  // ---------- Strahl und Spuren ----------
  const verlauf = (() => {
      const c = document.createElement("canvas"),
        g = c.getContext("2d"),
        v = g.createLinearGradient(0, 0, 0, 64);
      c.width = 4;
      c.height = 64;
      for (const [k, a] of [
        [0, 0],
        [0.5, 1],
        [1, 0],
      ])
        v.addColorStop(k, `rgba(255,255,255,${a})`);
      g.fillStyle = v;
      g.fillRect(0, 0, 4, 64);
      return new THREE.CanvasTexture(c);
    })(),
    hell = { map: verlauf, blending: THREE.AdditiveBlending },
    strahl = [strich(FARBE.laser, 0.55, 5, hell), strich(0xff9ab4, 0.9, 6, hell), strich(0xffffff, 1, 7, { depthTest: false })],
    spuren = new THREE.Group(),
    ringe = Array.from({ length: 8 }, () => {
      const n = setz(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), flaeche(0xffffff, 0, { depthTest: false })), 6);
      n.userData = { t: 9, dauer: 1, gross: 1 };
      return n;
    }),
    lichter = Array.from({ length: 10 }, () => {
      const s = setz(schein(0xffffff, 1, 0), 6);
      s.userData = { t: 9, dauer: 1, gross: 1 };
      s.material.depthTest = false;
      return s;
    }),
    markringe = Array.from({ length: 6 }, () => {
      const n = setz(new THREE.Mesh(new THREE.RingGeometry(0.45, 0.52, 40), flaeche(FARBE.creme, 1, { depthTest: false })), 4);
      n.visible = false;
      return n;
    });
  brett.add(spuren);
  /** Das Stück der Geraden, das auf der Tafel liegt: [x links, x rechts] */
  function stueck(m, b) {
    const g = m ? [(-T - b) / m, (T - b) / m].sort((p, q) => p - q) : [-R, R];
    return [Math.max(-R, g[0]), Math.min(R, g[1])];
  }
  /** k: wie weit der Strahl schon ist (0 bis 1), dick: 1 voll, 0 aus */
  function zeigeStrahl(m, b, k, dick) {
    const [x1, x2] = stueck(m, b).map((x) => x * k);
    strahl.forEach((s, i) => {
      s.visible = dick > 0 && k > 0;
      lege(s, x1, m * x1 + b, x2, m * x2 + b, [0.62, 0.24, 0.07][i] * dick);
    });
  }
  function spur(m, b, farbe) {
    const [x1, x2] = stueck(m, b),
      n = lege(new THREE.Mesh(flach, flaeche(farbe, 0.75)), x1, m * x1 + b, x2, m * x2 + b, 0.065);
    n.renderOrder = 1;
    spuren.add(n);
  }
  function leereSpuren() {
    for (const n of spuren.children) n.material.dispose();
    spuren.clear();
  }
  let ri = 0,
    li = 0;
  function welle(x, y, farbe, gross = 1.4, dauer = 0.45) {
    const n = ringe[ri++ % ringe.length];
    n.position.set(x, y, 0);
    n.material.color.set(farbe);
    n.userData = { t: 0, gross, dauer };
  }
  function leuchte(x, y, farbe, gross = 3, dauer = 0.4) {
    const n = lichter[li++ % lichter.length];
    n.position.set(x, y, 0.5);
    n.material.color.set(farbe);
    n.userData = { t: 0, gross, dauer };
    blitz.position.set(x, y, 1.6);
    blitz.color.set(farbe);
    blitz.intensity = 40 * Math.min(2, gross / 3);
  }

  // Hilfslinien vom angetippten Ding zu beiden Achsen, ohne Zahlen. Der Abstand nach einem knappen Schuss
  const lot = [strich(0xffffff, 0, 0.6), strich(0xffffff, 0, 0.6)],
    lotStand = { bis: 0, d: 0 },
    abstand = [0, 1, 2].map(() => strich(0xffffff, 1, 4.5, { depthTest: false }));
  function zeigeLot(t) {
    lotStand.bis = t ? w.zeit() + 2 : 0;
    if (!t) return;
    lege(lot[0], t.x, t.y, t.x, 0, 0.06);
    lege(lot[1], t.x, t.y, 0, t.y, 0.06);
  }
  /** Senkrechte Strecke zwischen dem Kristall (x | y) und der Geraden bei y1. Ohne Angabe weg */
  function zeigeAbstand(x, y, y1) {
    for (const n of abstand) n.visible = x !== undefined;
    if (x === undefined) return;
    lege(abstand[0], x, y, x, y1, 0.07);
    lege(abstand[1], x - 0.16, y, x + 0.16, y, 0.07);
    lege(abstand[2], x - 0.16, y1, x + 0.16, y1, 0.07);
  }
  zeigeAbstand();

  // ---------- Splitter ----------
  const NS = 360,
    splitter = new THREE.InstancedMesh(
      new THREE.TetrahedronGeometry(0.11),
      new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.15, metalness: 0.2, envMapIntensity: 0.9 }),
      NS,
    ),
    stand = Array.from({ length: NS }, () => ({ t: 9, l: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), g: 1, heim: false })),
    NULL = new THREE.Matrix4().makeScale(0, 0, 0),
    ton = new THREE.Color(),
    weiss = new THREE.Color(0xffffff),
    heimat = new THREE.Vector3(-7, -6, 1);
  let si = 0;
  splitter.frustumCulled = false;
  brett.add(splitter);
  for (let i = 0; i < NS; i++) {
    splitter.setMatrixAt(i, NULL);
    splitter.setColorAt(i, ton.set(0xffffff));
  }
  function berste(x, y, farbe, n = 20, wucht = 1, heim = 5) {
    for (let k = 0; k < (ruhig ? n / 3 : n); k++) {
      const s = stand[si],
        a = Math.random() * 6.283,
        v = (1.2 + Math.random() * 4) * wucht;
      Object.assign(s, { t: 0, heim: k < heim, l: k < heim ? 1 : 0.5 + Math.random() * 0.7, g: 0.6 + Math.random() * 1.3 });
      s.p.set(x, y, 0.2);
      s.v.set(Math.cos(a) * v, Math.sin(a) * v + 0.8, Math.random() * 3.5);
      splitter.setColorAt(si, ton.set(farbe).lerp(weiss, Math.random() * 0.2));
      si = (si + 1) % NS;
    }
    splitter.instanceColor.needsUpdate = true;
  }
  // Loren: Die Splitter fliegen hinein und bleiben als Kristalle liegen
  const Q = new THREE.Matrix4(),
    q1 = new THREE.Quaternion(),
    e1 = new THREE.Euler(),
    p1 = new THREE.Vector3(),
    s1 = new THREE.Vector3();
  let unterwegs = [],
    fracht = 0;
  function ladeEin(farbe) {
    const wagen = fracht % 3,
      lage = Math.floor(fracht / 3),
      n = zug.userData.ladung[farbe],
      [dx, dz] = [
        [-0.28, 0.1],
        [0.26, -0.08],
        [0, 0.12],
        [-0.14, -0.14],
        [0.36, 0.14],
        [0.08, 0],
      ][lage % 6];
    p1.set(wagen * 1.5 + dx, 1.02 + Math.floor(lage / 5) * 0.2 + (lage % 2) * 0.05, dz);
    q1.setFromEuler(e1.set(0.3 * ((lage % 3) - 1), lage * 1.9, 0.5 * ((lage % 3) - 1)));
    n.setMatrixAt(n.count++, Q.compose(p1, q1, s1.setScalar(0.62)));
    n.instanceMatrix.needsUpdate = true;
    fracht++;
    zug.userData.wagen[wagen].userData.hopp = 1;
  }
  function leereZug() {
    unterwegs = [];
    fracht = 0;
    for (const n of zug.userData.ladung) n.count = 0;
  }

  // ---------- Kamera und Platz ----------
  const ruhe = new THREE.Vector3(),
    eck = new THREE.Vector3();
  let schmal = false,
    kaestchen = 50;
  /** Weltpunkt unter einem Bildpunkt in Tiefe tz */
  function unter(px, py, tz) {
    const B = r.$("bild").clientWidth,
      H = r.$("bild").clientHeight;
    eck
      .set(px * 2 - 1, 1 - py * 2, 0.5)
      .unproject(kamera)
      .sub(kamera.position)
      .normalize();
    const t = (tz - kamera.position.z) / eck.z;
    return B && H ? kamera.position.clone().addScaledVector(eck, t) : new THREE.Vector3();
  }
  function stelle() {
    const c = r.$("bild"),
      B = c.clientWidth,
      H = c.clientHeight;
    if (B < 2 || H < 2) return;
    const hoch = H > B,
      f = r.frei();
    kaestchen = 0;
    schmal = Math.min(f.b / 13.7, f.h / 11.7) < 38;
    const luft = hoch && schmal ? 84 : 4; // Platz für die Liste der Geraden
    void w.zeige({
      min: [schmal ? -6.75 : -7.2, -5.75, 0],
      max: [schmal ? 6.75 : 7.2, 5.95, 0],
      richtung: [0, 0, 1],
      rand: [schmal ? 2 : 4, 4, luft, 4],
    });
    ruhe.copy(kamera.position);
    kaestchen = w.massstab();
    const a = unter(0, 0, -90),
      e = unter(1, 1, -90);
    himmel.netz.position.set((a.x + e.x) / 2, (a.y + e.y) / 2, -90);
    himmel.netz.scale.set((e.x - a.x) * 1.12, (a.y - e.y) * 1.12, 1);
    if (grosser) {
      grosser.position.copy(unter(hoch ? 0.92 : 0.95, hoch ? 0.1 : 0.22, -46));
      grosserRing.position.copy(grosser.position);
      grosserRing.rotation.set(1.25, 0.35, 0);
    }
    mond.position.copy(unter(hoch ? 0.05 : 0.04, hoch ? 0.12 : 0.42, -24));
    // Der Boden liegt knapp unter der Tafel, im Hochformat etwas tiefer
    const unten = unter(0.5, 1, 0.7).y,
      halb = unter(1, 0.5, -2).x,
      by = hoch ? -8.5 : Math.max(-7.4, Math.min(-6.3, unten + 1.7));
    grund.position.y = by;
    zug.position.set(hoch ? -2.2 : Math.min(-9.4, unter(0, 0.5, 0.7).x + 0.75), by + 0.24, 0.7);
    zug.scale.setScalar(hoch ? 1 : 0.62);
    links.position.set(-halb + (hoch ? 2.2 : 1.7), by + (hoch ? 0.35 : 1), hoch ? -1.6 : -2.4);
    links.scale.setScalar(hoch ? 0.85 : 0.95);
    links.rotation.y = 0.35;
    rechts.position.set(halb + (hoch ? -1.5 : -1.6), by + 0.5, -4.2);
    rechts.scale.setScalar(hoch ? 0.95 : 1.3);
    turm.position.set(-halb * (hoch ? 1.1 : 1.13), by + 0.3, -5.5);
    turm.scale.setScalar(hoch ? 1 : 0.7);
    heimat.set(zug.position.x + 1.5 * zug.scale.x, zug.position.y + 0.7, 0.9);
    // Achsenzahlen: am Handy nur jede zweite, dafür größer
    const gr = schmal ? Math.min(0.86, 22 / kaestchen) : 0.62;
    for (const n of [...xZahlen, ...yZahlen, ...namen]) n.scale.setScalar(gr);
    for (const n of xZahlen) n.position.set(n.userData.x - (n.userData.x < 0 ? 0.05 : 0), -0.2 - gr * 0.52, 0);
    // Zahlen der y-Achse stehen links, nur wo dort ein Ding läge, rechts
    const liegt = (x, y) => dinge.some((d) => d.t.x === x && d.t.y === y);
    for (const n of yZahlen) {
      const y = n.userData.y;
      n.position.x = liegt(-1, y) && !liegt(1, y) ? 0.17 + gr * (y < 0 ? 0.55 : 0.36) : -0.17 - gr * 0.42;
      if (y === 5) namen[1].position.x = n.position.x > 0 ? -0.44 : 0.44;
    }
    for (const n of xZahlen) n.visible = !schmal || n.userData.x % 2 === 0;
  }
  r.beiMass(stelle);

  // ---------- Takt ----------
  const ziel = { b: 0, m: 0 },
    ist = { b: 0, dreh: 0 };
  let freude = 0,
    freudeBis = 0,
    laden = 0,
    ruettel = 0,
    zaehler = 0,
    dort = 0;
  w.jeBild((dt, zeit) => {
    const zu = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * dt));
    dort = zu(dort, zeit < freudeBis ? freude : 0, 8);
    ist.b = zu(ist.b, ziel.b, 14);
    ist.dreh = zu(ist.dreh, Math.atan(ziel.m), 14);
    stat.position.y = punkt.position.y = ist.b;
    rohr.rotation.z = richtung.rotation.z = ist.dreh;
    richtung.position.y = ist.b;
    pilot.userData.bewege(zeit, dort);
    pilot.position.y = -0.16 + pilot.userData.hoch * 0.3;
    if (!ruhig || dort) baer.userData.bewege(zeit + 1.7, dort, 0.45);
    baer.position.y = 0.02 + (baer.userData.hoch ?? 0) * 1.6;
    glut.material.opacity = laden;
    glut.scale.setScalar(0.6 + laden * 1.8);
    for (const n of yZahlen) n.visible = n.userData.y !== ziel.b && (!schmal || n.userData.y % 2 === 0);
    for (const u of unterwegs) if ((u.t -= dt) <= 0) ladeEin(u.farbe);
    unterwegs = unterwegs.filter((u) => u.t > 0);
    for (const g of zug.userData.wagen) {
      const h = (g.userData.hopp = zu(g.userData.hopp ?? 0, 0, 7));
      g.scale.set(1 + h * 0.12, 1 - h * 0.16, 1);
    }
    for (const x of dinge) {
      if (!x.da) continue;
      if (x.ein < 1) x.ein = Math.min(1, x.ein + dt * 2.6);
      const e = Math.max(0, x.ein),
        { kopf, schein: licht, funke } = x.g.userData;
      x.g.scale.setScalar(Math.max(0.001, 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2));
      if (ruhig) continue;
      if (x.t.art === "mine") kopf.rotation.z = zeit * 0.4;
      else kopf.rotation.set(Math.sin(zeit * 0.9 + x.i * 1.9) * 0.16, Math.sin(zeit * 0.7 + x.i) * 0.2, 0);
      if (licht) licht.material.opacity = 0.27 + 0.07 * Math.sin(zeit * 1.6 + x.i * 2.4);
      if (funke) funke.scale.setScalar(0.34 + 0.12 * Math.sin(zeit * 15 + x.i));
    }
    lotStand.d = zu(lotStand.d, zeit < lotStand.bis ? 1 : 0, 14);
    for (const n of lot) {
      n.material.opacity = lotStand.d * 0.95;
      n.visible = lotStand.d > 0.02;
    }
    for (const n of [...ringe, ...lichter]) {
      const u = n.userData;
      n.visible = u.t < u.dauer;
      if (!n.visible) continue;
      u.t += dt;
      const k = Math.min(1, u.t / u.dauer);
      n.scale.setScalar(n.isSprite ? u.gross * (0.5 + 0.7 * k) : 0.15 + u.gross * (1 - (1 - k) ** 3));
      n.material.opacity = (1 - k) ** 1.4;
    }
    blitz.intensity *= Math.exp(-6 * dt);
    stand.forEach((s, i) => {
      if (s.t > s.l) return;
      s.t += dt;
      if (s.t >= s.l) return splitter.setMatrixAt(i, NULL);
      const k = s.t / s.l;
      let g = s.g * (1 - k);
      s.p.addScaledVector(s.v, dt);
      s.v.multiplyScalar(Math.exp(-2.4 * dt));
      if (s.heim && k > 0.35) {
        s.p.lerp(heimat, 1 - Math.exp(-27 * (k - 0.35) * dt));
        g = s.g * 1.1;
      }
      splitter.setMatrixAt(i, Q.compose(s.p, q1.setFromEuler(e1.set(s.t * 7 + i, s.t * 5 + i, 0)), s1.setScalar(g)));
    });
    splitter.instanceMatrix.needsUpdate = true;
    if (!ruhig || !zaehler) {
      brocken.forEach((o, i) => {
        const x = ((o.x + zeit * o.v * 0.6 + 90) % 60) - 30;
        p1.set(x * (1 + (-o.z - 8) * 0.02), o.y + x * 0.22 + 2.5, o.z);
        q1.setFromEuler(e1.set(zeit * o.v + o.d, zeit * o.v * 0.7, o.d));
        guertel[i % 3].setMatrixAt((i / 3) | 0, Q.compose(p1, q1, s1.setScalar(o.r * (1 - o.z * 0.02))));
      });
      for (const n of guertel) n.instanceMatrix.needsUpdate = true;
      turm.userData.rad.rotation.z = -zeit * 0.5;
      staub.position.set(Math.sin(zeit * 0.07) * 1.5, ((zeit * 0.12) % 2) - 1, 0);
      if (grosser) grosser.rotation.y = zeit * 0.02;
      mond.rotation.y = zeit * 0.05;
      const t = (zeit * 0.02 + 0.3) % 1;
      flieger.position.set(-26 + 60 * t, -6 + 16 * t + Math.sin(zeit) * 0.2, -16);
      flieger.rotation.set(0, zeit * 0.6, -1.28);
      sat.position.set(12.5 + Math.sin(zeit * 0.2) * 0.6, -3.6, -12);
      sat.rotation.set(0.3, zeit * 0.25, 0.4);
    }
    ruettel = zu(ruettel, 0, 6);
    const s = ruhig ? 0 : ruettel;
    kamera.position.set(ruhe.x + (Math.random() - 0.5) * s, ruhe.y + (Math.random() - 0.5) * s, ruhe.z);
    if (zaehler++ % 3 === 0) w.sonne.shadow.needsUpdate = true;
  });

  return {
    w,
    ziel,
    setzeFeld,
    nimm,
    zeigeDreieck,
    zeigeRichtung: (an) => (richtung.visible = an),
    zeigeStrahl,
    spur,
    leereSpuren,
    zeigeLot,
    zeigeAbstand,
    leereZug,
    kristallfarbe,
    /** Himmel und Planet wechseln (0 bis 2) */
    welt(nr) {
      if (nr === weltNr) return;
      weltNr = nr;
      himmel.male(nr);
      szene.fog.color.set(WELTEN[nr].tief).lerp(new THREE.Color(WELTEN[nr].wolke), 0.6);
      if (grosser) for (const g of [grosser, grosserRing]) w.entsorge(g);
      grosser = planet(WELTEN[nr].planet, 9);
      grosserRing = ring(11.5, 17, WELTEN[nr].ring);
      grosserRing.traverse((n) => (n.renderOrder = -5));
      kulisse.add(grosser, grosserRing);
      stelle();
    },
    /** Ein Kristall zerspringt, seine Splitter fliegen in die Loren */
    zerspringe(i, stark) {
      const { x, y } = dinge[i].t,
        farbe = kristallfarbe(i);
      nimm(i);
      berste(x, y, farbe, 12 + stark * 3, 1 + stark * 0.05);
      welle(x, y, 0xffffff);
      leuchte(x, y, farbe, 2 + stark * 0.3);
      unterwegs.push({ t: 0.9, farbe: i % 3 });
    },
    mine(i) {
      const { x, y } = dinge[i].t;
      nimm(i);
      berste(x, y, FARBE.mine, 26, 1.2, 0);
      leuchte(x, y, FARBE.mine, 4, 0.5);
      ruettel = 0.25;
    },
    bombe(i) {
      const { x, y } = dinge[i].t;
      nimm(i);
      berste(x, y, 0xffb347, 36, 1.7, 0);
      welle(x, y, 0xffd9a0, 2.1, 0.5);
      leuchte(x, y, 0xffa050, 6, 0.55);
      ruettel = 0.35;
    },
    /** Minenstein im Rahmen einer Bombe: verschwindet still */
    raeume(i) {
      const { x, y } = dinge[i].t;
      nimm(i);
      berste(x, y, 0xb9aebf, 14, 0.8, 0);
    },
    markiere: (punkte) => markringe.forEach((n, i) => ((n.visible = !!punkte[i]), punkte[i] && n.position.set(punkte[i].x, punkte[i].y, 0))),
    freue(k, dauer = 1.6) {
      freude = k;
      freudeBis = w.zeit() + dauer;
    },
    lade: (k) => (laden = k),
    /** Punkt der Tafel → Pixel der Bühne */
    schirm: (x, y) => w.schirm([x, y, 0]),
    /** Punkt der Tafel unter dem Zeiger: [x, y] */
    tafel(e) {
      const p = w.aufEbene(e, 0, [0, 0, 1]);
      return p && [p.x, p.y];
    },
    einheit: () => kaestchen,
    schmal: () => schmal,
    beende() {
      himmel.beende();
      w.beende();
    },
  };
}
