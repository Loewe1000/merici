// 3D-Welt der Dorfstraße. Kennt keine Regeln: bekommt Orte in Metern, Farben und Abläufe.
import * as THREE from "three";
import { baueWelt, KURVE, leinwand } from "../../spielwerk/welt.js";
import { baueDorf, baueWolken } from "./dorf.js";
import { baueGans, baueHamster, baueKatze } from "./figuren.js";
import { baueRad, INNEN } from "./rad.js";
import { DRUCK, LANG, STEIN } from "./regeln.js";

export const FARBEN = [0xd9306a, 0x0f938c, 0xf0a614, 0x7a4bbd];
const GRAU = 0x7f8b98,
  LINKS = -2.2, // so weit reicht das Bild bei ganzer Straße
  RECHTS = LANG + 2.2,
  TIERZ = -1.42;

const SICHTBAR = DRUCK - 0.025; // etwas kürzer gezeichnet: Was knapp daneben liegt, sieht auch so aus
/** Umriss eines Abdrucks: in Fahrtrichtung genau begrenzt, quer mit Spritzern. Liegt flach auf der Straße */
function druckForm(saat) {
  let s = saat * 7919 + 17;
  const zu = () => (s = (s * 16807) % 2147483647) / 2147483647,
    N = 40,
    f = new THREE.Shape(),
    punkte = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * 2 * Math.PI,
        k = 0.86 + zu() * 0.14;
      return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7 * k,
        Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * 0.46 * (0.9 + zu() * 0.12)];
    }),
    weit = Math.max(...punkte.map((p) => Math.abs(p[0])));
  punkte.forEach(([x, y], i) => f[i ? "lineTo" : "moveTo"]((x / weit) * SICHTBAR, y));
  const formen = [f];
  for (let i = 0; i < 6; i++) {
    const r = 0.022 + zu() * 0.03,
      c = new THREE.Shape();
    c.absellipse((zu() * 2 - 1) * (SICHTBAR - r), (i % 2 ? 1 : -1) * (0.5 + zu() * 0.2), r, r * 1.4, 0, Math.PI * 2);
    formen.push(c);
  }
  return new THREE.ShapeGeometry(formen, 10).rotateX(-Math.PI / 2);
}

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0xbfe0e8,
    umgebung: 0.32,
    oeffnung: 7,
    schatten: 12.5,
    sonne: { farbe: 0xffe9c4, staerke: 2.5, ort: [-6, 17, 11] },
    licht: { oben: 0xfff8ea, unten: 0xa08a66, staerke: 1.0 },
    nebel: { farbe: 0xd3e6e4, von: 0.98, bis: 1.75, relativ: true },
  });
  const { szene, kamera } = w;
  w.sonne.position.x += 7;
  w.sonne.target.position.set(7, 0, -1);
  const band = baueDorf(w);
  const wolken = baueWolken(w),
    rad = baueRad(),
    hamster = baueHamster(),
    tiere = { katze: baueKatze(), gans: baueGans() };
  szene.add(rad.g, hamster);

  // Decken, auf denen die Tiere schlafen: genau so breit wie der Bereich, der sauber bleiben muss
  const decken = Object.fromEntries(
    [["katze", "#c8453a"], ["gans", "#3f6fa8"]].map(([art, farbe]) => {
      const t = leinwand(256, 256, (g, b) => {
        g.fillStyle = "#fbf3e4";
        g.fillRect(0, 0, b, b);
        g.fillStyle = farbe;
        g.globalAlpha = 0.55;
        g.fillRect(0, 0, b / 2, b);
        g.fillRect(0, 0, b, b / 2);
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 1.5), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
      m.receiveShadow = true;
      m.position.set(0, 0.017, TIERZ);
      // Streifen quer über die Spur und am Maßband: hier darf kein Abdruck hin
      const z = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.32 }));
      z.position.y = 0.006;
      const kante = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.07), new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false }));
      kante.position.set(0, -0.055, 1.02);
      szene.add(m, z, kante, tiere[art]);
      return [art, { m, z, t, kante }];
    }),
  );
  for (const t of Object.values(tiere)) t.scale.setScalar(1.08);

  // Steine: bündig in der Spur, zwei Hälften für zwei Farben
  const halb = new THREE.BoxGeometry(2 * STEIN - 0.03, 0.05, 0.56),
    fuge = new THREE.MeshStandardMaterial({ color: 0x55606c, roughness: 1 }),
    steine = Array.from({ length: 9 }, () => {
      const g = new THREE.Group(),
        rand = new THREE.Mesh(new THREE.BoxGeometry(2 * STEIN, 0.04, 1.18), fuge),
        teile = [-1, 1].map((s) => {
          const m = new THREE.Mesh(halb, new THREE.MeshStandardMaterial({ color: GRAU, roughness: 0.75 }));
          m.position.set(0, -0.008, s * 0.288);
          m.receiveShadow = true;
          return m;
        });
      rand.position.y = -0.012;
      rand.receiveShadow = true;
      g.add(rand, ...teile);
      g.visible = false;
      szene.add(g);
      return { g, teile, ganz: true };
    });

  // Abdrücke
  const dForm = [1, 2, 3, 4].map(druckForm),
    dStoff = FARBEN.map((f) => new THREE.MeshStandardMaterial({ color: f, roughness: 0.3 })),
    dBlass = FARBEN.map((f) => new THREE.MeshStandardMaterial({ color: f, roughness: 0.8, transparent: true, opacity: 0.26, depthWrite: false })),
    druck = Array.from({ length: 64 }, (_, i) => {
      const m = new THREE.Mesh(dForm[i % 4], dStoff[0]);
      m.visible = false;
      m.receiveShadow = true;
      m.position.y = 0.022 + (i % 16) * 0.0012;
      szene.add(m);
      return m;
    });
  let dNr = 0,
    nass = []; // Abdrücke des laufenden Laufs

  // ---------- Kamera ----------
  let oben = 0, // Platz für den Plan über der Bühne (Pixel)
    unten = 0, // Platz für Schilder unter dem Maßband
    folge = false,
    mitte = 0, // Weltmitte des Ausschnitts
    sichtbar = 20,
    grund = 0;
  const kameraNeu = new Set();
  function stelle() {
    // Das Maßband sitzt am unteren Rand der freien Fläche, darüber füllt das Dorf den Rest
    const f = r.frei(),
      breit = folge ? Math.max(8.2, f.b / 78) : RECHTS - LINKS,
      hoch = (((f.h - oben - unten - 10) * breit) / (f.b - 12) - 0.4) / 0.92 - 0.62,
      halb = folge ? breit / 2 : 0;
    grund = folge ? 7.5 : (LINKS + RECHTS) / 2;
    w.zeige({
      min: [folge ? grund - halb : LINKS, -0.62, VORNE],
      max: [folge ? grund + halb : RECHTS, Math.max(4.1, hoch), 0],
      richtung: [0, 0.42, 1],
      rand: [oben + 6, folge ? 2 : 6, unten + 4, folge ? 2 : 6],
    });
    sichtbar = folge ? Math.min(RECHTS - LINKS, f.b / w.massstab([grund, 0, 0])) : RECHTS - LINKS;
    const m = klemme(mitte);
    mitte = grund;
    if (folge) schiebe(m);
    for (const tu of kameraNeu) tu();
  }
  const VORNE = 1,
    klemme = (m) => Math.max(LINKS + sichtbar / 2, Math.min(RECHTS - sichtbar / 2, m));
  function schiebe(m) {
    kamera.position.x += m - mitte;
    mitte = m;
    kamera.updateMatrixWorld();
  }
  r.beiMass(stelle);

  // ---------- Leben ----------
  let zeitX = 0;
  w.jeBild((dt, zeit) => {
    const h = hamster.userData,
      schnell = (rad.x - zeitX) / Math.max(dt, 1e-3);
    zeitX = rad.x;
    h.tempo += (schnell - h.tempo) * Math.min(1, dt * 16);
    // läuft ein Stück die Lauffläche hinauf, wenn er schiebt
    const a = Math.max(-0.32, Math.min(0.32, (h.tempo * 0.035) / Math.max(0.6, rad.r))),
      ri = rad.r - INNEN;
    hamster.position.set(rad.x + Math.sin(a) * ri, rad.r - Math.cos(a) * ri, 0.06);
    hamster.rotation.z = a;
    h.lebe(dt, zeit);
    for (const t of Object.values(tiere)) if (t.visible) t.userData.lebe(dt, zeit);
  });

  let eile = 1,
    fahrt = null; // { x0, x1, dauer, t, je, fertig }
  w.jeBild((dt) => {
    const f = fahrt;
    if (!f) return;
    f.t = Math.min(f.dauer, f.t + dt * eile);
    const k = f.t / f.dauer,
      a = 0.16, // anfahren, gleichmäßig, bremsen
      v = 1 / (1 - a),
      s = k < a ? (v * k * k) / (2 * a) : k > 1 - a ? 1 - (v * (1 - k) ** 2) / (2 * a) : v * (k - a / 2);
    rad.stelle(f.x0 + (f.x1 - f.x0) * s);
    f.je?.(rad.x);
    if (folge) schiebe(misch(mitte, klemme(rad.x + sichtbar * 0.12 * Math.sign(f.x1 - f.x0)), Math.min(1, dt * 7 * eile)));
    if (folge) for (const tu of kameraNeu) tu();
    if (k >= 1) {
      fahrt = null;
      f.fertig();
    }
  });
  const misch = (a, b, k) => a + (b - a) * k;
  const fahre = (x1, dauer, je) =>
    new Promise((fertig) => {
      if (Math.abs(x1 - rad.x) < 0.01) return fertig();
      fahrt = { x0: rad.x, x1, dauer, t: 0, je, fertig };
    });

  const sz = {
    w,
    rad,
    hamster: hamster.userData,
    beiKamera(tu) {
      kameraNeu.add(tu);
    },
    /** Platz oben (Plan) und unten (Schilder) in Pixeln; mit: Kamera fährt mit */
    rahmen(o, u, mit, klein) {
      band(klein);
      oben = o;
      unten = u;
      folge = mit;
      stelle();
    },
    folgt: () => folge,
    /** Straße von Hand verschieben (Pixel) */
    ziehe(px) {
      if (!folge || fahrt) return;
      schiebe(klemme(mitte - px / w.massstab([mitte, 0, 0])));
      for (const tu of kameraNeu) tu();
    },
    schaue(x, dauer = 0.4) {
      if (!folge) return Promise.resolve();
      const von = mitte;
      return w.lauf(dauer, (k) => {
        if (fahrt) return;
        schiebe(misch(von, klemme(x), k));
        for (const tu of kameraNeu) tu();
      });
    },
    fenster: () => [mitte - sichtbar / 2, mitte + sichtbar / 2],
    eile: (x) => (eile = x),

    baue(lage) {
      fahrt = null;
      wolken.weg();
      steine.forEach((s, i) => {
        const q = lage.steine[i];
        s.g.visible = !!q;
        if (!q) return;
        s.g.position.x = q.x;
        s.ganz = (q.farben ?? 1) < 2;
        s.teile.forEach((m) => m.material.color.set(GRAU));
        // ganzer Stein: Hälften stoßen aneinander, geteilter: deutliche Fuge und zwei Grautöne
        s.teile.forEach((m, j) => {
          m.scale.z = s.ganz ? 1.03 : 0.9;
          m.position.z = (j ? 1 : -1) * (s.ganz ? 0.288 : 0.32);
        });
      });
      for (const art of ["katze", "gans"]) {
        const t = lage.tiere.find((q) => q.art === art),
          d = decken[art];
        tiere[art].visible = d.m.visible = d.z.visible = d.kante.visible = !!t;
        if (!t) continue;
        const breit = t.bis - t.von,
          x = (t.von + t.bis) / 2;
        d.m.scale.x = d.z.scale.x = d.kante.scale.x = breit;
        d.m.position.x = d.z.position.x = d.kante.position.x = x;
        d.t.repeat.set(breit * 2, 3);
        tiere[art].position.set(x - 0.04, 0.032, TIERZ - 0.05);
        tiere[art].userData.schlaf();
      }
      druck.forEach((m) => (m.visible = false));
      dNr = 0;
      nass = [];
      rad.stelle(0);
      rad.frisch(1);
      zeitX = 0;
      hamster.userData.miene = "wach";
      hamster.userData.richtung = 1;
      hamster.userData.huepf = 0;
      if (folge) (schiebe(klemme(-9)), kameraNeu.forEach((tu) => tu()));
    },
    stellRad(radius, winkel, farbe) {
      rad.groesse(radius);
      rad.setze(winkel, FARBEN[farbe]);
      rad.stelle(rad.x);
    },
    /** frische Farbe auftragen, wenn der Reifen trocken ist */
    frisch: () => (rad.nass > 0.99 ? Promise.resolve() : w.lauf(0.25, (k) => rad.frisch(k), KURVE.feder)),
    /** rollt bis zum Ende der Straße. je(x) in jedem Bild */
    rolle(dauer, je) {
      nass = [];
      hamster.userData.richtung = 1;
      return fahre(LANG, dauer, je);
    },
    /** rollt mit trockenem Klecks zum Start zurück */
    async heim(dauer) {
      if (rad.x < 0.01) return;
      hamster.userData.richtung = -1;
      rad.frisch(0);
      await fahre(0, dauer);
      hamster.userData.richtung = 1;
    },
    druck(x, farbe) {
      const m = druck[dNr++ % druck.length];
      m.visible = true;
      m.material = dStoff[farbe];
      m.position.x = x;
      m.userData.farbe = farbe;
      nass.push(m);
      void w.lauf(0.16, (k) => m.scale.set(1, 1, 0.5 + 0.5 * k), KURVE.raus);
      void w.funken([x, 0.05, 0.1], [FARBEN[farbe]], { n: 9, tempo: 1.7, dauer: 0.42, groesse: 0.07, schwere: 11, hoch: 0.8 });
    },
    /** Farbe läuft über den Stein. nr: wievielte Farbe */
    faerbe(i, farbe, nr) {
      const s = steine[i],
        teile = s.ganz ? s.teile : [s.teile[nr]],
        von = teile.map((m) => m.material.color.clone()),
        nach = new THREE.Color(FARBEN[farbe]);
      void w.funken([s.g.position.x, 0.1, 0], [FARBEN[farbe], 0xffffff], { n: 16, tempo: 3, dauer: 0.6, groesse: 0.09, hoch: 0.9 });
      void w.lauf(0.3, (k) => teile.forEach((m, j) => m.material.color.lerpColors(von[j], nach, k)));
      void w.lauf(0.4, (k) => (s.g.position.y = Math.sin(k * Math.PI) * 0.05), KURVE.gerade);
    },
    bekleckse(art, x, farbe) {
      const t = tiere[art];
      void w.funken([x, 0.25, -0.75], [FARBEN[farbe]], { n: 26, tempo: 2.6, dauer: 0.6, groesse: 0.11, hoch: 0.9 });
      t.userData.triff(FARBEN[farbe]);
      const y = t.position.y;
      void w.lauf(0.35, (k) => (t.position.y = y + Math.sin(k * Math.PI) * 0.16), KURVE.gerade);
    },
    /** Schauer. alles: ganze Straße sauber, sonst nur die frische Farbe dieses Laufs (Spuren bleiben blass), grau: Steine, die wieder grau werden */
    regen({ alles = false, grau = [] } = {}) {
      const [a, b] = sz.fenster();
      return wolken.regne(Math.max(a, LINKS), Math.min(b, RECHTS), () => {
        if (alles) druck.forEach((m) => (m.visible = false));
        else for (const m of nass) m.material = dBlass[m.userData.farbe];
        for (const t of Object.values(tiere)) t.userData.sauber();
        const ziel = new THREE.Color(GRAU);
        for (const { i, nr } of grau) {
          const s = steine[i],
            teile = s.ganz ? s.teile : nr == null ? s.teile : [s.teile[nr]],
            von = teile.map((m) => m.material.color.clone());
          void w.lauf(0.6, (k) => teile.forEach((m, j) => m.material.color.lerpColors(von[j], ziel, k)));
        }
      });
    },
    schlaft: () => Object.values(tiere).forEach((t) => t.userData.schlaf()),
    async feiere() {
      hamster.userData.miene = "froh";
      const x = rad.x;
      for (let i = 0; i < 2; i++) {
        void w.funken([x, 0.6, 0.3], FARBEN, { n: 46, tempo: 6, dauer: 1.2, groesse: 0.13, hoch: 1 });
        const hoch = Math.min(0.32, (rad.r - 0.4) * 0.6 + 0.04);
        await w.lauf(0.36, (k) => (hamster.userData.huepf = 4 * k * (1 - k) * hoch), KURVE.gerade);
      }
    },
    traurig: () => (hamster.userData.miene = "zu"),
    munter: () => (hamster.userData.miene = "wach"),
    /** Ort am Maßband auf dem Schirm */
    amBand: (x) => w.schirm([x, -0.62, 1.02]),
    aufSpur: (x, z = 0.82) => w.schirm([x, 0.01, z]),
    radMitte: () => w.schirm([rad.x, rad.r, 0.4]),
    stopp() {
      fahrt = null;
      w.stopp();
      steine.forEach((s) => (s.g.position.y = 0)); // mitten im Hüpfer abgebrochen
      for (const t of Object.values(tiere)) t.position.y = 0.032;
      wolken.weg();
    },
  };
  return sz;
}
