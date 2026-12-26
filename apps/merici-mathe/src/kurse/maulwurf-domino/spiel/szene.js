// 3D-Bühne: Steine, Schlange, Halter des Maulwurfs, Rest, Schiefertafel, Kamera und das große Umfallen. Kennt keine Regeln.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Bau } from "../../spielwerk/bau.js";
import { baueWelt, KURVE, leinwand, matt } from "../../spielwerk/welt.js";
import { baueHoehle } from "./hoehle.js";
import { baueMaulwurf } from "./maulwurf.js";
import { feinste, groesse, istHoch, male } from "./schrift.js";
import { sichtbar } from "./thema.js";

const L = 3, // Stein: Länge, Tiefe, Dicke
  D = 1,
  T = 0.34,
  SPALT = 0.07,
  TINTE = "#2b1a12",
  MESSINGTON = 0xe3ae45,
  ENDFARBE = { links: "#2c69ad", rechts: "#b23a2a" }, // wie in spiel.css
  /** Farbe je Wert, erscheint erst, wenn zwei Hälften liegen */
  FARBEN = ["#f3bd55", "#7cc6b4", "#ee9a80", "#94b9e6", "#c5a6e2", "#adcb70", "#e6a7c0", "#b9b39f"];
const BLICK = [0, 1.55, 1],
  NEIG = 0.72; // Steine im Halter lehnen sich zur Kamera

/** tracht: Farben des Maulwurfs aus dem Thema */
export function baueSzene(r, tracht) {
  const w = baueWelt(r, {
    himmel: 0x2b1a15,
    umgebung: 0.32,
    sonne: { farbe: 0xffe2b8, staerke: 2.1, ort: [-7, 17, 6] },
    licht: { oben: 0xffe9cf, unten: 0x7a5240, staerke: 1.15 },
    schatten: 17,
    nebel: { farbe: 0x2b1a15, von: 1.1, bis: 2.1, relativ: true },
  });
  w.sonne.position.set(-7, 17, 1);
  w.sonne.target.position.set(0, 0, -5);
  const hoehle = baueHoehle(w),
    er = baueMaulwurf(tracht);
  er.g.position.set(0, 0, -4.25);
  er.g.userData.y = 0.35;
  w.szene.add(er.g);
  {
    // Er sitzt in seinem Erdhaufen
    const b = new Bau();
    b.dazu(new THREE.SphereGeometry(1, 40, 16, 0, 7, 0, Math.PI / 2), 0x6b4a3b, { p: [0, -0.02, -5.22], s: [1.75, 0.92, 1.18], rausch: 0.12 });
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        k = 0.86 + 0.12 * Math.sin(i * 5);
      b.brocken(0.13 + 0.07 * Math.sin(i * 3.1) ** 2, i % 2 ? 0x7d5847 : 0x5d4034,
        { p: [Math.cos(a) * 1.75 * k, 0.92 * Math.sqrt(1 - Math.min(0.96, k * k)), -5.22 + Math.sin(a) * 1.18 * k] });
    }
    w.szene.add(b.netz());
  }
  w.jeBild((dt, zeit) => {
    er.tick(dt, zeit);
    hoehle.tick(dt, zeit);
    for (const s of steine) if (!s.steht) for (const h of s.halb) h.rotation.y = -s.g.rotation.y; // Schrift bleibt aufrecht
  });

  // ---------- Bausteine ----------
  const holz = matt(0xe8bd7c, 0.55),
    hell = new THREE.MeshStandardMaterial({ color: 0xffeccb, roughness: 0.7, transparent: true }),
    form = new RoundedBoxGeometry(L, T, D, 4, 0.09),
    schriftForm = new THREE.PlaneGeometry(L / 2 - 0.06, D - 0.06).rotateX(-Math.PI / 2),
    farbForm = new THREE.ShapeGeometry(rund(L / 2 - 0.1, D - 0.15, 0.1), 6).rotateX(-Math.PI / 2),
    rueckForm = new THREE.PlaneGeometry(L - 0.3, D - 0.2).rotateX(Math.PI / 2),
    stegNetz = (() => {
      const b = new Bau();
      // Fuge zwischen den Hälften, kein Punkt: Der läse sich wie ein Malzeichen
      b.kasten(0.035, 0.02, D - 0.24, 0x8a5a2c, { p: [0, T / 2, 0] });
      return b.netz({ schatten: false });
    })();
  const rueckBild = leinwand(590, 176, (g, b, h) => {
    g.strokeStyle = "#a9753f";
    g.lineWidth = 7;
    g.strokeRect(10, 10, b - 20, h - 20);
    g.fillStyle = "#a9753f";
    g.translate(b / 2, h / 2 + 16);
    g.beginPath();
    g.ellipse(0, 12, 34, 27, 0, 0, 7);
    g.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.42;
      g.beginPath();
      g.ellipse(Math.sin(a) * 58, 14 - Math.cos(a) * 58, 9, 19, a, 0, 7);
      g.fill();
    }
  });
  rueckBild.repeat.x = 1;
  const rueckStoff = new THREE.MeshBasicMaterial({ map: rueckBild, transparent: true });
  function rund(b, h, k) {
    const s = new THREE.Shape(),
      x = -b / 2,
      y = -h / 2;
    s.moveTo(x + k, y).lineTo(x + b - k, y).quadraticCurveTo(x + b, y, x + b, y + k).lineTo(x + b, y + h - k).quadraticCurveTo(x + b, y + h, x
      + b - k, y + h);
    s.lineTo(x + k, y + h).quadraticCurveTo(x, y + h, x, y + h - k).lineTo(x, y + k).quadraticCurveTo(x, y, x + k, y);
    return s;
  }
  /** auf dem Tisch darf ein Term etwas breiter sein als in der Hand, dafür ist auch der kürzeste nicht viel größer */
  const schriftPx = (t) => Math.min(136 / feinste(t), groesse(t, 520, 316, 9)),
    schriftLager = new Map();
  function schriftStoff(term) {
    const t = sichtbar(term);
    if (!schriftLager.has(t)) {
      const b = 520,
        h = 340,
        bild = leinwand(b, h, (g) => male(g, t, b / 2, h / 2, schriftPx(t), TINTE));
      schriftLager.set(t, new THREE.MeshBasicMaterial({ map: bild, transparent: true, depthWrite: false }));
    }
    return schriftLager.get(t);
  }
  const farbStoff = FARBEN.map((f) => new THREE.MeshStandardMaterial({ color: f, roughness: 0.7, transparent: true })),
    farbNr = new Map();
  let steine = []; // je Nummer: { g, halb: [Gruppen], farbe: [Netze] }
  function baueStein(terme) {
    const g = new THREE.Group(),
      k = new THREE.Mesh(form, holz);
    k.castShadow = k.receiveShadow = true;
    const rueck = new THREE.Mesh(rueckForm, rueckStoff);
    rueck.position.y = -T / 2 - 0.006;
    g.add(k, stegNetz.clone(), rueck);
    const farbe = [],
      halb = terme.map((t, i) => {
        const h = new THREE.Group(),
          s = new THREE.Mesh(schriftForm, schriftStoff(t)),
          f = new THREE.Mesh(farbForm, hell);
        s.position.y = 0.014;
        s.renderOrder = 2;
        f.position.y = 0.006;
        f.receiveShadow = true;
        h.position.set((i ? 1 : -1) * (L / 4), T / 2, 0);
        h.add(s, f);
        farbe.push(f);
        g.add(h);
        return h;
      });
    w.szene.add(g);
    return { g, halb, farbe, steht: false };
  }

  // ---------- Halter, Rest, Tafel ----------
  const HALTER = 0.94, // Maßstab der Steine im Halter
    JE = 3, // Steine je Stufe
    HZ = -2.78, // vordere Stufe, die hintere liegt höher und weiter hinten
    HTIEF = 0.8,
    HHOCH = 0.62;
  {
    const b = new Bau(),
      breite = 8.76;
    for (let i = 0; i < 2; i++) {
      const z = HZ - i * HTIEF,
        y = 0.12 + i * HHOCH;
      b.kasten(breite, 0.24 + i * HHOCH, HTIEF, i ? 0x8a5a32 : 0x9a6638, { p: [0, y - (i * HHOCH) / 2, z] });
      b.kasten(breite, 0.12, 0.09, 0xb98d56, { p: [0, y + 0.17, z + HTIEF / 2 - 0.04] });
    }
    for (const x of [-1, 1]) b.kasten(0.16, 0.34 + HHOCH, 2 * HTIEF + 0.04, 0x6d4425,
      { p: [x * (breite / 2 + 0.06), 0.17 + HHOCH / 2, HZ - HTIEF / 2] });
    w.szene.add(b.netz());
  }
  /** Schubkarre mit dem Rest */
  const karre = new THREE.Group();
  {
    const b = new Bau();
    b.dazu(new THREE.CylinderGeometry(1.05, 0.72, 0.62, 4, 1), 0xb8412f,
      { p: [0, 0.78, 0], r: [0, Math.PI / 4, 0], s: [1.25, 1, 0.95], flach: true });
    b.dazu(new THREE.CylinderGeometry(0.92, 0.9, 0.06, 4, 1), 0x4a2f22, { p: [0, 1.07, 0], r: [0, Math.PI / 4, 0], s: [1.25, 1, 0.95], flach: true });
    b.rolle(0.3, 0.3, 0.14, 0x3a2a24, { p: [1.05, 0.3, 0], r: [Math.PI / 2, 0, 0], n: 22 }).rolle(0.1, 0.1, 0.18, MESSINGTON,
      { p: [1.05, 0.3, 0], r: [Math.PI / 2, 0, 0], n: 14 });
    for (const s of [-1, 1]) b.stange([1.1, 0.32, s * 0.16], [-1.7, 0.98, s * 0.5], 0.055, 0x9a6638).stange([-0.55, 0.6, s * 0.42],
      [-0.65, 0, s * 0.46], 0.05, 0x9a6638);
    karre.add(b.netz());
    w.szene.add(karre);
  }
  const restSteine = Array.from({ length: 4 }, (_, i) => {
    const m = new THREE.Group(),
      k = new THREE.Mesh(form, holz),
      q = new THREE.Mesh(rueckForm, rueckStoff);
    q.rotation.x = Math.PI;
    q.position.y = T / 2 + 0.006;
    k.castShadow = true;
    m.add(k, q);
    m.scale.setScalar(0.54);
    m.position.set([-0.1, 0.12, -0.05, 0.1][i], 1.22 + i * 0.22, [0.1, -0.08, 0.04, 0][i]);
    m.rotation.y = [0.15, -0.2, 0.1, -0.08][i];
    karre.add(m);
    return m;
  });
  /** Schiefertafel: Enden, an denen der Maulwurf gepasst hat */
  const tafel = new THREE.Group(),
    tafelBild = leinwand(720, 300, () => {}),
    tafelStoff = new THREE.MeshBasicMaterial({ map: tafelBild });
  {
    const b = new Bau();
    b.kasten(3.72, 1.67, 0.1, 0x9a6638, { p: [0, 0.98, 0] });
    for (const s of [-1, 1]) b.kasten(0.14, 0.2, 0.5, 0x6d4425, { p: [s * 1.3, 0.1, 0.05] });
    b.stange([0, 0, -0.95], [0, 1.7, -0.08], 0.07, 0x6d4425);
    const flaeche = new THREE.Mesh(new THREE.PlaneGeometry(3.48, 1.45), tafelStoff);
    flaeche.position.set(0, 0.98, 0.06);
    const kipp = new THREE.Group();
    kipp.add(b.netz(), flaeche);
    kipp.rotation.x = -0.72;
    tafel.add(kipp);
    w.szene.add(tafel);
  }
  function maleTafel(terme) {
    const c = tafelBild.image,
      g = c.getContext("2d"),
      b = c.width,
      h = c.height;
    g.fillStyle = "#2f3b3a";
    g.fillRect(0, 0, b, h);
    g.fillStyle = "#e9efe6";
    g.font = '500 44px "Jost"';
    g.textAlign = "center";
    g.fillText(terme.length ? "Hat nichts für:" : "Hier steht, wofür", b / 2, terme.length ? 58 : 130);
    if (!terme.length) g.fillText("er nichts hat.", b / 2, 188);
    const n = terme.length,
      spalten = n < 3 ? Math.max(1, n) : n < 5 ? 2 : 3,
      zh = (h - 84) / Math.max(1, Math.ceil(n / spalten)),
      px = Math.min(88, ...terme.map((t) => groesse(t, b / spalten - 26, zh, 0.66)));
    terme.forEach((t, i) => male(g, t, (b / spalten) * ((i % spalten) + 0.5), 76 + zh * (Math.floor(i / spalten) + 0.5), px, "#fdf6dc"));
    tafelBild.needsUpdate = true;
  }

  // ---------- Plätze ----------
  let hoch = false, // hochkant: drei Steine je Zeile, Halter in zwei Stufen
    reihe = [], // [{ i, dreh }] wie in den Regeln
    mitte = 0, // Stelle des ersten Steins in der Reihe
    zeile = 1.52, // Abstand der Zeilen
    tuerme = false, // Werte auf den Klammern sind Brüche und brauchen mehr Höhe
    schub = 0; // um so viele Zeilen ist die Schlange nach vorn gerückt
  const halb = () => (hoch ? 1 : 2),
    frei = () => 1; // freie Zeilen zwischen Halter und Anfangszeile
  /** Zelle für den k-ten Stein rechts (k > 0) oder links (k < 0) vom ersten */
  function zelle(k) {
    const h = halb(),
      n = 2 * h + 1,
      a = Math.abs(k);
    if (a <= h) return { s: k, z: 0, aus: k < 0 ? -1 : 1 };
    const m = a - h - 1,
      z = 1 + Math.floor(m / n),
      c = m % n,
      weg = z % 2 ? -1 : 1, // rechter Ast läuft in der ersten Zeile zurück
      s = weg * (c - h);
    return k > 0 ? { s, z: -z, aus: weg } : { s: -s, z, aus: -weg };
  }
  const xVon = (s) => s * (L + SPALT),
    abHalter = () => Math.max(0, zeile - 1.76), // so weit rückt alles nach vorn, damit die Zeile hinter der ersten nicht im Halter steckt
    zVon = (z) => (z + schub) * zeile - 0.02 + abHalter(),
    neuerSchub = (rechts) => Math.max(0, -zelle(rechts).z - frei());
  function lagePlatz(k, dreh) {
    const c = zelle(k),
      erstesLinks = k >= 0 ? c.aus === 1 : c.aus === -1;
    return { ort: [xVon(c.s), T / 2 + 0.02, zVon(c.z)], dreh: [0, erstesLinks !== !!dreh ? 0 : Math.PI, 0], c };
  }
  const halterPlatz = (n, verdeckt) => {
    const alle = imHalter.length,
      je = Math.max(JE, Math.ceil(alle / 2)),
      stufe = 1 - Math.floor(n / je),
      zahl = n < je ? je : alle - je;
    return {
      ort: [((n % je) - (zahl - 1) / 2) * (L * HALTER + 0.06), 0.72 + stufe * HHOCH, HZ + 0.02 - stufe * HTIEF],
      dreh: [verdeckt ? NEIG + Math.PI : NEIG, 0, 0],
      gross: HALTER,
    };
  };
  const setze = (s, q) => {
    s.g.position.set(...q.ort);
    s.g.rotation.set(...q.dreh);
    s.g.scale.setScalar(q.gross ?? 1);
  };

  // ---------- Klammern mit dem gemeinsamen Wert ----------
  const klammern = [],
    klammerForm = new RoundedBoxGeometry(1.24, 0.12, 0.41, 3, 0.05),
    klammerStoff = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.55 });
  function klammerPlatz(j) {
    const a = zelle(j - mitte),
      b = zelle(j + 1 - mitte);
    if (a.z === b.z) return [(xVon(a.s) + xVon(b.s)) / 2, 0.1, zVon(a.z) + zeile / 2 - 0.03];
    return [xVon(a.s) + Math.sign(a.s) * (L / 4), 0.1, (zVon(a.z) + zVon(b.z)) / 2 - 0.03];
  }
  const schildLager = new Map();
  function schildStoff(term) {
    const wert = sichtbar(term);
    if (!schildLager.has(wert)) {
      const bild = istHoch(wert) ? leinwand(330, 120 * TURM, (g, b, h) => male(g, wert, b / 2, h * 0.51, 0.9 * groesse(wert, b, h, 9), "#fff4dc", 0.035))
        : leinwand(330, 120, (g, b, h) => male(g, wert, b / 2, h / 2 + 3, Math.min(98, groesse(wert, b, h, 9)), "#fff4dc", 0.025));
      schildLager.set(wert, new THREE.MeshBasicMaterial({ map: bild, transparent: true, depthWrite: false }));
    }
    return schildLager.get(wert);
  }
  const schildForm = new THREE.PlaneGeometry(1.1, 0.4).rotateX(-Math.PI / 2);
  /** hochkant sind die Steine kleiner im Bild, dafür die Klammern etwas größer, für Brüche außerdem tiefer */
  const TURM = 1.6,
    fuelleKlammer = (g) => {
      const k = hoch ? 1.22 : 1.05;
      for (const x of g.children) x.scale.set(k, 1, g.userData.turm ? k * TURM : k);
    };
  function klammere(a, b, wert) {
    const g = new THREE.Group(),
      k = new THREE.Mesh(klammerForm, klammerStoff),
      s = new THREE.Mesh(schildForm, schildStoff(wert));
    k.castShadow = k.receiveShadow = true;
    s.position.y = 0.07;
    s.renderOrder = 2;
    g.add(k, s);
    g.userData.turm = istHoch(wert);
    fuelleKlammer(g);
    w.szene.add(g);
    klammern.push({ a, b, g, wert, farbe: farbeVon(wert) });
    return g;
  }
  function farbeVon(wert) {
    if (!farbNr.has(wert)) farbNr.set(wert, farbNr.size % FARBEN.length);
    return farbStoff[farbNr.get(wert)];
  }
  /** Naht zwischen den Reihenplätzen j und j + 1: gleiche Farbe, Klammer mit dem Wert */
  function naht(j, wert, sofort) {
    const a = reihe[j],
      b = reihe[j + 1];
    for (const [q, h] of [[a, a.dreh ? 0 : 1], [b, b.dreh ? 1 : 0]]) {
      const f = steine[q.i].farbe[h];
      f.material = farbeVon(wert);
      if (!sofort) (f.scale.setScalar(0.01), void w.fahre(f, { gross: 1 }, 0.28, KURVE.raus));
    }
    const g = klammere(a.i, b.i, wert);
    g.position.set(...klammerPlatz(j));
    if (!sofort) (g.scale.setScalar(0.01), void w.fahre(g, { gross: 1 }, 0.3, KURVE.feder, 0.08));
  }

  // ---------- Die beiden Enden: freier Platz mit Schild A oder B und ein Rand um die offene Hälfte ----------
  const platzBild = leinwand(520, 200, (g, b, h) => {
      g.strokeStyle = "#fff3cf";
      g.lineWidth = 9;
      g.setLineDash([30, 20]);
      g.beginPath();
      g.roundRect(12, 12, b - 24, h - 24, 26);
      g.stroke();
      g.fillStyle = "rgba(255,243,207,0.16)";
      g.fill();
    }),
    flach = (form, map, reihe) => {
      const m = new THREE.Mesh(form, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
      m.renderOrder = reihe;
      m.visible = false;
      w.szene.add(m);
      return m;
    },
    platzForm = new THREE.PlaneGeometry(L, D).rotateX(-Math.PI / 2),
    schildeForm = new THREE.PlaneGeometry(0.66, 0.66).rotateX(-Math.PI / 2),
    randForm = new THREE.PlaneGeometry(L / 2 + 0.02, D + 0.02).rotateX(-Math.PI / 2);
  const plaetze = ["links", "rechts"].map((seite) => {
    const farbe = ENDFARBE[seite],
      m = flach(platzForm, platzBild, 1),
      schild = flach(schildeForm, leinwand(160, 160, (g) => {
        g.fillStyle = farbe;
        g.beginPath();
        g.arc(80, 80, 74, 0, 7);
        g.fill();
        g.fillStyle = "#fff";
        g.font = '700 108px "Jost"';
        g.textAlign = "center";
        g.fillText(seite === "links" ? "A" : "B", 80, 118);
      }), 2),
      rand = flach(randForm, leinwand(330, 254, (g, b, h) => {
        g.strokeStyle = farbe;
        g.lineWidth = 13;
        g.beginPath();
        g.roundRect(8, 8, b - 16, h - 16, 34);
        g.stroke();
      }), 3);
    m.position.y = 0.05;
    schild.position.y = 0.07;
    return { seite, m, schild, rand, an: false, da: false, k: 0, d: 0 };
  });
  const marke = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.02, D + 0.02).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false,
    map: leinwand(580, 260, (g, b, h) => {
      g.strokeStyle = "#ffcf5c";
      g.lineWidth = 15;
      g.beginPath();
      g.roundRect(10, 10, b - 20, h - 20, 40);
      g.stroke();
    }) }));
  marke.visible = false;
  marke.renderOrder = 3;
  w.szene.add(marke);
  const naechster = (seite) => (seite === "links" ? -mitte - 1 : reihe.length - mitte);
  const V = new THREE.Vector3();
  /** offene Hälfte an einem Ende */
  const offen = (seite) => {
    const q = seite === "links" ? reihe[0] : reihe.at(-1);
    return steine[q.i].halb[(seite === "links") === q.dreh ? 1 : 0];
  };
  w.jeBild((dt, zeit) => {
    for (const p of plaetze) {
      const naeher = 1 - Math.exp(-dt * 12);
      p.k += ((p.an ? 1 : 0) - p.k) * naeher;
      p.d += ((p.da ? 1 : 0) - p.d) * naeher;
      p.m.visible = p.schild.visible = p.rand.visible = p.d > 0.02;
      if (p.d <= 0.02) continue;
      p.m.material.opacity = p.d * (0.3 + p.k * (p.nah ? 0.7 : 0.45 + 0.1 * Math.sin(zeit * 3.2)));
      p.m.scale.setScalar(p.nah ? 1.05 : 1);
      p.schild.material.opacity = p.rand.material.opacity = p.d;
      offen(p.seite).getWorldPosition(V);
      p.rand.position.set(V.x, V.y + 0.03, V.z);
    }
  });
  function stellePlaetze() {
    if (!reihe.length) return;
    for (const p of plaetze) {
      const q = lagePlatz(naechster(p.seite), false);
      p.m.position.x = p.schild.position.x = q.ort[0];
      p.m.position.z = p.schild.position.z = q.ort[2];
    }
  }
  const zeigeEnden = (da) => plaetze.forEach((p) => ((p.da = da), da || (p.an = false)));

  // ---------- Kamera ----------
  let ansicht = "spiel";
  let unterkante = 0; // Platz für die Schilder der offenen Enden am Handy
  function spielBild() {
    const unten = Math.max(1, zelle(-mitte - 1).z + schub);
    return {
      min: [hoch ? -4.6 : -7.72, 0, -5.2],
      max: [hoch ? 4.6 : 7.72, hoch ? 3.2 : r.frei().b > 1400 ? 2.6 : 2.2, unten * zeile + zeile / 2 + 0.22 + abHalter()],
      richtung: BLICK,
      rand: [6, 8, 6 + unterkante, 8],
    };
  }
  let tiefste = 0; // vorderer Rand des Bildes, das gerade gezeigt wird
  function zeigeSpiel(dauer = 0) {
    const b = spielBild();
    ansicht = "spiel";
    tiefste = b.max[2];
    return w.zeige(b, dauer);
  }
  function legeAus() {
    hoch = (() => {
      const f = r.frei();
      return f.b / f.h < 1.5;
    })();
    zeile = (hoch && r.frei().b < r.frei().h * 1.15 ? 1.72 : hoch ? 1.6 : 1.52) + (tuerme ? 0.22 : 0);
    unterkante = r.frei().b < 560 && r.frei().b < r.$("blatt").clientHeight * 0.8 && r.$("blatt").clientHeight > 500 ? 46 : 0;
    er.g.position.z = -5.3;
    er.g.userData.y = 0.62;
    er.g.scale.setScalar(0.88);
    karre.position.set(hoch ? -3.3 : -6.35, 0, hoch ? -5.2 : -3.5);
    karre.rotation.y = hoch ? 0.5 : 0.3;
    karre.scale.setScalar(hoch ? 0.8 : 1);
    tafel.position.set(hoch ? 3.2 : 6.25, hoch ? 1 : 0, hoch ? -4.75 : -3.2);
    tafel.scale.setScalar(hoch ? 0.7 : 0.86);
  }
  let verdeckt = false,
    imHalter = []; // Nummern, Platz = Stelle in der Liste (null: schon gelegt)
  /** alles sofort an seinen Platz, zum Beispiel nach dem Drehen des Geräts */
  function ordne() {
    legeAus();
    if (!steine.length || !reihe.length) return;
    gedreht++;
    schub = Math.max(0, neuerSchub(naechster("rechts")));
    richte();
  }
  let gedreht = 0; // so oft wurde alles neu geordnet
  /** Bewegungen fliegen auf ein Ziel zu, das vorher feststand. Hat sich die Bühne inzwischen geändert, danach alles an seinen neuen Platz */
  async function genau(bewege) {
    const vor = gedreht;
    await bewege();
    if (vor !== gedreht && ansicht === "spiel") richte();
  }
  function richte() {
    reihe.forEach((q, j) => setze(steine[q.i], lagePlatz(j - mitte, q.dreh)));
    imHalter.forEach((i, n) => i !== null && setze(steine[i], halterPlatz(n, verdeckt)));
    for (const k of klammern) {
      k.g.position.set(...klammerPlatz(reihe.findIndex((q) => q.i === k.a)));
      fuelleKlammer(k.g);
    }
    stellePlaetze();
  }
  let masse = "";
  r.beiMass(() => {
    const f = r.frei(),
      neu = [Math.round(f.b), Math.round(f.h)].join();
    if (neu === masse) return;
    masse = neu;
    if (ansicht === "spiel") {
      ordne();
      zeigeSpiel();
    } else if (ansicht === "lauf") w.zeige(laufBild(letztesBild));
  });

  // ---------- Bewegungen ----------
  /** Punkt der Welt in Höhe y unter einem Punkt der Bühne, dazu der Maßstab für eine Breite in Pixeln */
  function unter({ x, y, b }, hoeheY = 0.5) {
    const o = r.$("bild").getBoundingClientRect(),
      p = w.aufEbene({ clientX: o.left + x, clientY: o.top + y }, hoeheY) ?? new THREE.Vector3(0, hoeheY, 6);
    return { ort: [p.x, p.y, p.z], gross: b ? Math.max(0.4, Math.min(1.5, b / w.massstab([p.x, p.y, p.z]) / L)) : 1 };
  }
  async function rueckeVor(neu, dauer = 0.4) {
    if (neu === schub) return;
    schub = neu;
    await genau(() => Promise.all([
      ...reihe.map((q, j) => w.fahre(steine[q.i].g, { ort: lagePlatz(j - mitte, q.dreh).ort }, dauer)),
      ...klammern.map((k) => w.fahre(k.g, { ort: klammerPlatz(reihe.findIndex((q) => q.i === k.a)) }, dauer)),
    ]));
  }
  /** wie w.jeBild, endet aber auch beim Abbruch der Partie */
  const begleiter = new Set();
  function begleite(tu) {
    const ab = w.jeBild(tu),
      aus = () => (ab(), begleiter.delete(aus));
    begleiter.add(aus);
    return aus;
  }
  const flug = (s, q, dauer, bogen, kurve = KURVE.sanft) => w.fahre(s.g, { ort: q.ort, dreh: q.dreh, gross: q.gross ?? 1, bogen }, dauer, kurve);

  // ---------- Das große Umfallen ----------
  // Aufstellen auf einer geschwungenen Linie, die am rechten Rand in die Reihe der kleinen Steine übergeht
  const linie = new THREE.CatmullRomCurve3([[7.2, 5.6], [2.6, 6.1], [-3, 5.8], [-6.4, 4.6], [-6.2, 2.7], [-3, 1.7], [1.2, 1.9], [5, 1.8], [7.4, 0.9],
    [8.6, -0.7]]
      .map(([x, z]) => new THREE.Vector3(x, 0, z))),
    linieLang = linie.getLength(),
    SCHRITT = 1.28;
  function standPlatz(j, n) {
    const t = 1 - ((n - 1 - j) * SCHRITT + 0.75) / linieLang,
      p = linie.getPointAt(Math.max(0, t)),
      d = linie.getTangentAt(Math.max(0, t)).setY(0).normalize();
    return { p, d, psi: Math.atan2(-d.z, d.x) };
  }
  const Q1 = new THREE.Quaternion(),
    Q2 = new THREE.Quaternion(),
    HOCHACHSE = new THREE.Vector3(0, 1, 0);
  function pose(platz, winkel) {
    const achse = new THREE.Vector3().crossVectors(HOCHACHSE, platz.d),
      dreh = new THREE.Quaternion().setFromAxisAngle(achse, winkel - Math.PI / 2).multiply(Q2.setFromAxisAngle(HOCHACHSE, platz.psi)),
      zu = platz.d.clone().multiplyScalar(-T / 2).add(new THREE.Vector3(0, L / 2, 0)).applyQuaternion(Q1.setFromAxisAngle(achse, winkel)),
      ort = platz.p.clone().addScaledVector(platz.d, T / 2).add(zu);
    ort.y += 0.02;
    return { ort, dreh };
  }
  let letztesBild = "stand";
  function laufBild(name) {
    const f = r.frei(),
      schmal = f.b / f.h < 1.2;
    return {
      stand: { min: [-6.8, 0, -4.6], max: [8.8, 2.9, 4], richtung: [-0.28, 0.62, 1], rand: 12 },
      weg: { min: [-7.5, 0, -8], max: [9.6, 2, 5], richtung: [0.1, 0.8, 1], rand: 8 },
      bild: schmal ? { min: [-7.7, 0, -17], max: [7.7, 6.4, -7.6], richtung: [0, 0.95, 1], rand: 8 }
        : { min: [-7.2, 0.4, -17], max: [7.2, 6.3, -8], richtung: [0, 0.82, 1], rand: [r.frei().b < 560 ? 0 : -44, 8, 4, 8] },
    }[name];
  }
  const fahrt = (name, dauer) => ((ansicht = "lauf"), (letztesBild = name), w.zeige(laufBild(name), dauer));
  let staende = [];

  const sz = {
    w,
    er,
    hoehle,
    zeigeSpiel,
    /**
     * Neue Partie aufbauen. p: { steine, hand, reihe, rest } aus den Regeln, wertVon(i, hälfte) für die Nähte, bild: Zeilen des Mosaiks.
     * Die eigenen Steine liegen im Bedienfeld und werden hier unsichtbar gehalten.
     */
    async neu(p, o, sofort) {
      for (const s of steine) s.g.removeFromParent();
      for (const k of klammern.splice(0)) k.g.removeFromParent();
      farbNr.clear();
      steine = p.steine.map(baueStein);
      steine.forEach((s) => (s.g.visible = false));
      reihe = p.reihe.map((q) => ({ ...q }));
      mitte = reihe.findIndex((q) => q.i === 0);
      schub = 0;
      verdeckt = !!o.verdeckt;
      imHalter = [...p.hand.er];
      staende = [];
      for (const q of plaetze) Object.assign(q, { an: false, nah: false, da: false, d: 0 });
      marke.visible = false;
      tafel.visible = verdeckt;
      maleTafel([]);
      sz.rest(p.rest.length);
      hoehle.laternen(false);
      const warAuf = ansicht === "lauf";
      if (warAuf) {
        // Rückweg der Kamera: Die kleinen Steine richten sich dabei wieder auf
        void w.lauf(0.7, (k) => hoehle.reihe.zeit(hoehle.reihe.dauer * (1 - k) - 1));
      } else hoehle.reihe.zeit(-1);
      hoehle.reihe.bild(o.bild);
      tuerme = p.steine.some((_, i) => [0, 1].some((h) => istHoch(o.wertVon(i, h))));
      legeAus();
      schub = Math.max(0, neuerSchub(naechster("rechts")));
      stellePlaetze();
      if (warAuf && !sofort) void zeigeSpiel(0.9);
      else zeigeSpiel();
      for (const q of p.reihe) {
        const s = steine[q.i],
          j = p.reihe.indexOf(q);
        s.g.visible = true;
        setze(s, lagePlatz(j - mitte, q.dreh));
        if (j) naht(j - 1, o.wertVon(q.i, q.dreh ? 1 : 0), true);
      }
      imHalter.forEach((i, n) => {
        steine[i].g.visible = true;
        setze(steine[i], halterPlatz(n, verdeckt));
      });
      if (sofort) return zeigeEnden(true);
      const s0 = steine[p.reihe[0].i],
        ziel = lagePlatz(0, false);
      s0.g.position.y = 5;
      s0.g.visible = false;
      const laeufe = imHalter.map((i, n) => {
        const q = halterPlatz(n, verdeckt),
          s = steine[i];
        s.g.position.set(q.ort[0] * 0.25, 1.4, -4);
        s.g.scale.setScalar(0.05);
        return w.fahre(s.g, { ort: q.ort, gross: HALTER, bogen: 0.8 }, 0.34, KURVE.sanft, 0.15 + n * 0.055);
      });
      await genau(() => Promise.all([...laeufe, w.lauf(0.36, (k) => ((s0.g.visible = true), (s0.g.position.y = 5 + (ziel.ort[1] - 5) * k)), KURVE.rein,
        0.3).then(() => r.klang.klack())]));
      zeigeEnden(true);
    },
    /** Schlange und Halter genau auf einen früheren Stand setzen (Rückblick), ohne neue Steine zu bauen */
    zurueck: (stand, o) => genau(async () => {
      const weg = reihe.filter((q) => !stand.reihe.some((x) => x.i === q.i));
      zeigeEnden(false);
      const links = reihe.findIndex((q) => q.i === stand.reihe[0].i);
      const folge = weg.map((q) => ({ q, d: Math.abs(reihe.indexOf(q) - mitte) })).sort((a, b) => b.d - a.d);
      for (const { q } of folge) {
        const s = steine[q.i],
          n = o.erHand.indexOf(q.i);
        for (const k of klammern.filter((x) => x.a === q.i || x.b === q.i)) {
          klammern.splice(klammern.indexOf(k), 1);
          k.g.removeFromParent();
        }
        s.farbe.forEach((f) => (f.material = hell));
        r.klang.ton(300, { dauer: 0.05, staerke: 0.07, bis: 420, art: "triangle" });
        if (n >= 0) {
          imHalter[n] = q.i;
          void flug(s, halterPlatz(n, false), 0.32, 0.8);
        } else {
          const p = s.g.position;
          void w.fahre(s.g, { ort: [p.x * 0.5, 0.5, 9.5], bogen: 0.6 }, 0.34).then(() => (s.g.visible = false));
        }
        await w.warte(0.13);
      }
      mitte -= links;
      reihe = stand.reihe.map((q) => ({ ...q }));
      // Farben der übrigen Nähte wieder zeigen
      for (const q of reihe) steine[q.i].farbe.forEach((f) => (f.material = hell));
      for (const k of klammern) {
        const j = reihe.findIndex((q) => q.i === k.a);
        steine[reihe[j].i].farbe[reihe[j].dreh ? 0 : 1].material = k.farbe;
        steine[reihe[j + 1].i].farbe[reihe[j + 1].dreh ? 1 : 0].material = k.farbe;
      }
      schub = Math.max(0, neuerSchub(naechster("rechts")));
      reihe.forEach((q, j) => void w.fahre(steine[q.i].g, { ort: lagePlatz(j - mitte, q.dreh).ort }, 0.3));
      for (const k of klammern) void w.fahre(k.g, { ort: klammerPlatz(reihe.findIndex((q) => q.i === k.a)) }, 0.3);
      await zeigeSpiel(0.4);
      stellePlaetze();
      zeigeEnden(true);
    }),
    /** Schrift auf Steinen und Klammern erneuern, wenn die Schreibweise der Brüche wechselt */
    beschrifte(terme) {
      steine.forEach((s, i) => s.halb.forEach((h, j) => (h.children[0].material = schriftStoff(terme[i][j]))));
      for (const k of klammern) k.g.children[1].material = schildStoff(k.wert);
    },
    rest: (n) => restSteine.forEach((m, i) => (m.visible = i < n)),
    tafel: maleTafel,
    /** die Steine des Maulwurfs umdrehen */
    async decke(auf) {
      verdeckt = !auf;
      await genau(() => Promise.all(imHalter.map((i, n) => (i === null ? null : w.fahre(steine[i].g,
        { dreh: halterPlatz(n, !auf).dreh, ort: halterPlatz(n).ort, bogen: 0.35 }, 0.4, KURVE.sanft, n * 0.05)))));
    },
    plaetze(an, nah = null) {
      for (const p of plaetze) ((p.an = an), (p.nah = nah === p.seite));
    },
    /** Mitte des freien Platzes in Pixeln mit Breite und Höhe */
    platzRect(seite) {
      const m = plaetze.find((p) => p.seite === seite).m.position,
        a = w.schirm([m.x - L / 2, 0, m.z - D / 2]),
        b = w.schirm([m.x + L / 2, 0, m.z + D / 2]);
      return { x: Math.min(a.x, b.x), y: a.y, b: Math.abs(b.x - a.x), h: b.y - a.y };
    },
    /** offene Hälfte an einem Ende in Pixeln */
    endeRect(seite) {
      const v = offen(seite).getWorldPosition(new THREE.Vector3()),
        a = w.schirm([v.x - L / 4, T, v.z - D / 2]),
        b = w.schirm([v.x + L / 4, T, v.z + D / 2]);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
    },
    steinRect(i) {
      const p = steine[i].g.position,
        a = w.schirm([p.x - L / 2, T, p.z - D / 2]),
        b = w.schirm([p.x + L / 2, T, p.z + D / 2]);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
    },
    /** Rückblick: Dieser Stein wäre es gewesen */
    betone(i) {
      const g = steine[i].g,
        y = g.position.y;
      begleite(() => marke.position.set(g.position.x, g.position.y + T / 2 + 0.04, g.position.z));
      marke.visible = true;
      void w.lauf(1.1, (k) => (g.position.y = y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.35), KURVE.gerade);
    },
    halterRect() {
      const a = w.schirm([-4.4, 1.9, HZ - HTIEF]),
        b = w.schirm([4.4, 0.3, HZ + HTIEF / 2]);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
    },
    /** Schriftgröße eines Terms im Halter in Pixeln, für die Lupe auf kleinen Bildschirmen */
    halterSchrift: (t) => ((schriftPx(t) * feinste(t)) / 520) * (L / 2 - 0.06) * HALTER * w.massstab([0, 0.8, HZ]),
    kopfOrt: () => w.schirm([er.g.position.x, er.g.position.y + 2.75, er.g.position.z + 0.3]),
    tafelRect() {
      const a = w.schirm([tafel.position.x - 1.7 * tafel.scale.x, 2.6 * tafel.scale.x, tafel.position.z]),
        b = w.schirm([tafel.position.x + 1.7 * tafel.scale.x, 0.6, tafel.position.z + 0.4]);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
    },
    /**
     * Stein fliegt an ein Ende. von: { x, y, b } in Pixeln (Hand des Kindes) oder null (aus dem Halter).
     * dreh wie in den Regeln. Danach gehört er zur Schlange.
     */
    async lege(i, seite, dreh, von, wert) {
      const k = naechster(seite),
        s = steine[i];
      zeigeEnden(false);
      const q = lagePlatz(k, dreh),
        vorher = gedreht;
      if (von) {
        const a = unter(von, 0.8);
        setze(s, { ort: a.ort, dreh: [0, 0, 0], gross: a.gross });
        s.g.visible = true;
        await flug(s, q, von.gezogen ? 0.2 : 0.36, von.gezogen ? 0.2 : 0.9, KURVE.sanft);
      } else {
        imHalter[imHalter.indexOf(i)] = null;
        const a = s.g.position.clone(),
          rechts = a.x >= 0 ? 1 : 0;
        const lokal = (p) => [p.x - er.g.position.x, p.y - er.g.position.y, p.z - er.g.position.z + 0.1].map((x) => x / er.g.scale.x);
        er.hand(rechts, lokal(a));
        await w.warte(0.2);
        const hebe = begleite(() => {
          const p = s.g.position,
            z = Math.min(p.z, er.g.position.z + 2.6);
          er.hand(rechts, [Math.max(-2.6, Math.min(2.6, p.x)), p.y - er.g.position.y + 0.28, z - er.g.position.z]);
        });
        await flug(s, { ...q, dreh: q.dreh }, 0.5, 1.1);
        hebe();
        er.hand(rechts, null);
      }
      if (seite === "links") (reihe.unshift({ i, dreh }), mitte++);
      else reihe.push({ i, dreh });
      if (vorher !== gedreht) ordne(); // Gerät im Flug gedreht: Der Platz liegt jetzt woanders
      r.klang.klack();
      void w.lauf(0.16, (x) => s.g.scale.set(1 + 0.05 * Math.sin(x * Math.PI), 1 - 0.18 * Math.sin(x * Math.PI), 1 + 0.05 * Math.sin(x * Math.PI)),
        KURVE.gerade);
      naht(seite === "links" ? 0 : reihe.length - 2, wert);
      // Der nächste freie Platz oben braucht auch noch eine Zeile
      const neu = Math.max(schub, neuerSchub(naechster("rechts")));
      if (neu !== schub) void rueckeVor(neu).then(fertig);
      else fertig();
      void zeigeSpielWennNoetig();
      function fertig() {
        stellePlaetze();
        zeigeEnden(true);
      }
    },
    /** Stein passt nicht: anlegen, wackeln, zurück in die Hand */
    async daneben(i, seite, von, zurueck) {
      const s = steine[i],
        q = lagePlatz(naechster(seite), false),
        a = unter(von, 0.8);
      setze(s, { ort: a.ort, dreh: [0, 0, 0], gross: a.gross });
      s.g.visible = true;
      await flug(s, { ...q, dreh: [0, 0, 0] }, von.gezogen ? 0.2 : 0.36, von.gezogen ? 0.2 : 0.9);
      r.klang.ton(150, { dauer: 0.16, staerke: 0.2, bis: 105, art: "triangle" });
      const x0 = s.g.position.x;
      await w.lauf(0.42, (k) => (s.g.position.x = x0 + Math.sin(k * Math.PI * 5) * 0.13 * (1 - k)), KURVE.gerade);
      const z = unter(zurueck(), 0.8);
      await flug(s, { ort: z.ort, dreh: [0, 0, 0], gross: z.gross }, 0.34, 0.9);
      s.g.visible = false;
    },
    /** Stein vom Rest in die Hand des Kindes */
    async zieh(i, rest, nach) {
      const s = steine[i],
        oben = restSteine[rest],
        a = (oben ?? karre).getWorldPosition(new THREE.Vector3());
      sz.rest(rest);
      setze(s, { ort: [a.x, a.y, a.z], dreh: [Math.PI, 0, 0], gross: 0.54 });
      s.g.visible = true;
      r.klang.wusch();
      const z = unter(nach(), 0.8);
      await w.fahre(s.g, { ort: z.ort, dreh: [0, 0, 0], gross: z.gross, bogen: 1.6 }, 0.55);
      s.g.visible = false;
    },
    /** Er haut auf den Boden, die Steine springen hoch und landen aufrecht in einer Reihe */
    async stelleAuf(zahl) {
      ansicht = "lauf";
      zeigeEnden(false);
      er.laune("aerger");
      er.schau(0, 0);
      const mich = reihe.map((q) => steine[q.i]);
      er.hand(0, [-1.3, 2.7, 0.9]);
      er.hand(1, [1.3, 2.7, 0.9]);
      await w.warte(0.32);
      er.hand(0, [-1.25, 0.5, 1.15]);
      er.hand(1, [1.25, 0.5, 1.15]);
      await w.warte(0.13);
      r.klang.wumms();
      void fahrt("stand", 1.15);
      for (const k of klammern) void w.fahre(k.g, { gross: 0.01, bogen: 0.8 }, 0.25);
      void w.lauf(0.4, (k) => imHalter.forEach((i, n) => i !== null
        && (steine[i].g.position.y = halterPlatz(n).ort[1] + Math.sin(k * Math.PI) * 0.4)), KURVE.gerade);
      staende = mich.map((_, j) => standPlatz(j, mich.length));
      await Promise.all(mich.map((s, j) => {
        const z = pose(staende[j], 0),
          von = s.g.position.clone(),
          dreh = s.g.quaternion.clone(),
          alt = s.halb[0].rotation.y;
        let neu = Math.cos(staende[j].psi) >= -0.01 ? 0 : Math.PI; // entlang des Steins, sonst ragt die Farbe über den Rand
        while (neu - alt > Math.PI) neu -= 2 * Math.PI;
        while (alt - neu > Math.PI) neu += 2 * Math.PI;
        s.steht = true;
        return w.lauf(0.72, (k) => {
          s.g.position.lerpVectors(von, z.ort, k);
          s.g.position.y += (2.1 + (j % 3) * 0.5) * 4 * k * (1 - k);
          s.g.quaternion.slerpQuaternions(dreh, z.dreh, KURVE.sanft(Math.min(1, k * 1.08)));
          for (const h of s.halb) h.rotation.y = alt + (neu - alt) * k;
        }, KURVE.gerade, j * 0.06).then(() => r.klang.ton(210 + j * 14, { dauer: 0.07, staerke: 0.16, bis: 130, art: "triangle" }));
      }));
      for (const k of klammern.splice(0)) k.g.removeFromParent();
      er.hand(0, null);
      er.hand(1, null);
      er.laune("denkt");
      er.schau(0.2, -0.4);
      return zahl;
    },
    /** Rechteck des ersten Steins der stehenden Schlange */
    anfangRect() {
      const p = staende[0]?.p ?? new THREE.Vector3(),
        a = w.schirm([p.x, 0, p.z]),
        b = w.schirm([p.x, L, p.z]);
      return { x: a.x - 34, y: b.y - 6, b: 68, h: a.y - b.y + 12 };
    },
    /** Die Schlange fällt, dann die lange Reihe, am Ende der Gong. tempo(): Zeitfaktor */
    async stosse(tempo) {
      const n = staende.length,
        TAKT = 0.15,
        DAUER = 0.4,
        fall = reihe.map((q) => steine[q.i]),
        grosse = n * TAKT + 0.1,
        ganz = grosse + hoehle.reihe.dauer;
      let t = 0,
        szenen = 0,
        laut = 0;
      const ende = Math.PI / 2 - Math.asin(T / SCHRITT) * 0.95,
        // Abstand zum nächsten Stein, in Kurven an der engeren Seite
        luft = staende.slice(0, -1).map((a, j) => {
          const b = staende[j + 1];
          return Math.max(T, b.p.clone().sub(a.p).dot(a.d) - (D / 2) * Math.sqrt(Math.max(0, 1 - a.d.dot(b.d) ** 2)));
        });
      er.laune("staunt");
      hoehle.laternen(true);
      await new Promise((fertig) => {
        const aus = begleite((dt) => {
          const vor = t;
          t += dt * tempo();
          // von hinten nach vorn: Keiner kippt weiter, als sein Nachbar Platz macht
          for (let j = n - 1, davor = 0; j >= 0 && vor < grosse + 1; j--) {
            const k = Math.max(0, Math.min(1, (t - j * TAKT) / DAUER)),
              frei = j === n - 1 ? 9 : davor + Math.asin((luft[j] * Math.cos(davor) - T) / L);
            davor = Math.max(0, Math.min(frei, (j === n - 1 ? ende + 0.1 : ende) * k ** 2.1));
            if (!davor) continue;
            const z = pose(staende[j], davor);
            fall[j].g.position.copy(z.ort);
            fall[j].g.quaternion.copy(z.dreh);
            if (vor < j * TAKT + 0.24 && t >= j * TAKT + 0.24) r.klang.ton(180 * 2 ** (j / 14),
              { dauer: 0.1, staerke: 0.2, bis: 110, art: "triangle" });
          }
          hoehle.reihe.zeit(t - grosse);
          er.schau(t < grosse ? -0.3 + t / grosse : Math.max(-1, 0.9 - (t - grosse)), t < grosse ? -0.6 : 0.2);
          if (t > grosse - 0.35 && !szenen) ((szenen = 1), void fahrt("weg", 0.9 / tempo()));
          if (t > grosse + 1.45 && szenen === 1) {
            szenen = 2;
            void fahrt("bild", 1.0 / tempo());
            // quer stünde er vor dem Mosaik: Er duckt sich in seinen Erdhaufen
            const y = er.g.userData.y;
            if (!hoch) void w.lauf(0.7, (k) => (er.g.userData.y = y - 1.9 * k));
          }
          laut += hoehle.reihe.kippen(vor - grosse, t - grosse);
          if (laut >= 2) {
            laut = 0;
            r.klang.ton(420 + 500 * Math.min(1, (t - grosse) / hoehle.reihe.dauer) + Math.random() * 60,
              { dauer: 0.045, staerke: 0.06, bis: 260, art: "triangle" });
          }
          if (t < ganz) return;
          aus();
          fertig();
        });
      });
      hoehle.gong.schlage();
      r.klang.ton(98, { dauer: 2.6, staerke: 0.4 });
      r.klang.ton(147, { dauer: 2.2, staerke: 0.2 });
      r.klang.ton(233, { dauer: 1.6, staerke: 0.12 });
      if (!w.ruhig) {
        const o = hoehle.gong.ort;
        void w.funken([o[0], o[1], o[2] + 1], ["#ffd27a", "#ffefcf", "#e58c4a", "#7cc6b4"], { n: 70, tempo: 7, dauer: 1.6, groesse: 0.22 });
        for (const x of [-6, 6]) void w.funken([x, 1.2, -13], ["#ffd27a", "#ee9a80", "#7cc6b4"], { n: 36, tempo: 6, dauer: 1.5, groesse: 0.2 });
      }
      await w.warte(0.7);
    },
    stopp() {
      for (const aus of [...begleiter]) aus();
      er.hand(0, null);
      er.hand(1, null);
      er.laune("ruhig");
      er.schau(0, -0.4);
    },
    /** nur für Prüfungen */
    zahl: () => ({ reihe: reihe.length, schub, hoch, ansicht, halter: imHalter.filter((i) => i !== null).length }),
    ort: (i) => steine[i]?.g.position.toArray(),
    beende() {
      for (const m of [...schriftLager.values(), ...schildLager.values()]) (m.map.dispose(), m.dispose());
      w.beende();
    },
  };
  /** Kamera nur bewegen, wenn die Schlange aus dem Bild wächst */
  const zeigeSpielWennNoetig = () => (Math.abs(spielBild().max[2] - tiefste) < 0.01 ? null : zeigeSpiel(0.5));
  return sz;
}
