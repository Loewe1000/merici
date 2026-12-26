// Die Werkhalle: Leuchttisch mit Bogen, Drehteller zum Falten, Förderband, Altpapierkiste und Schnipp. Kennt keine Regeln.
import * as THREE from "three";
import { Bau, wuerfel } from "../../spielwerk/bau.js";
import { baueWelt, KURVE, leinwand, matt } from "../../spielwerk/welt.js";
import { baueRoboter } from "./roboter.js";
import { baueStoffe } from "./stoffe.js";

const D = 0.1, // Dicke der Pappe auf dem Tisch
  P = 0.06, // Dicke einer Klappe
  GROSS = 1.95, // Größe der fertigen Schachtel auf dem Teller
  KISTE = 1.0, // und auf dem Band
  TELLER = 0.22,
  ROBO = 1.25;
const klemm = (x) => Math.max(0, Math.min(1, x));

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0xeadcc2,
      umgebung: 0.38,
      sonne: { farbe: 0xfff0d6, staerke: 2.1, ort: [-7, 17, 8] },
      licht: { oben: 0xfff6e6, unten: 0x7c8f8c, staerke: 0.95 },
      schatten: 13,
      oeffnung: 26,
    }),
    { szene } = w,
    st = baueStoffe();
  // Mit jedem neuen Bogen verfallen alle laufenden Bewegungen: Sie rühren nichts mehr an, und was auf sie wartet, geht nicht weiter
  w.kamera.near = 4;
  let runde = 0;
  const { lauf, funken } = w,
    laufHier = (dauer, tu, ...mehr) => {
      const n = runde;
      return new Promise((fertig) => void lauf(dauer, (k) => n === runde && tu(k), ...mehr).then(() => n === runde && fertig()));
    };
  w.lauf = laufHier;
  w.funken = (...a) => {
    w.lauf = lauf; // Funken räumen sich selbst weg
    const v = funken(...a);
    w.lauf = laufHier;
    return v;
  };

  // ---- Halle ----
  // Schneidematte: Linien als Textur, denn sehr schmale Körper schimmern durch das, was darauf steht
  const karo = leinwand(256, 256, (g) => {
    g.fillStyle = "#4a8486";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#5b9496";
    g.fillRect(126, 0, 4, 256);
    g.fillRect(0, 126, 256, 4);
  });
  karo.wrapS = karo.wrapT = THREE.RepeatWrapping;
  karo.repeat.set(30, 20);
  const bank = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), matt(0xffffff, 0.88, { map: karo }));
  bank.rotation.x = -Math.PI / 2;
  bank.position.y = -0.26;
  bank.receiveShadow = true;
  szene.add(bank);

  const teller = new THREE.Group();
  {
    const b = new Bau();
    b.rolle(1.5, 1.62, 0.3, 0xf3ead6, { n: 56, p: [0, -0.1, 0] });
    b.ring(1.5, 0.05, 0xd9593c, { r: [Math.PI / 2, 0, 0], p: [0, 0.05, 0], n: 56 });
    b.rolle(1.32, 1.32, 0.04, 0xe3d6ba, { n: 56, p: [0, 0.06, 0] });
    teller.add(b.netz());
    szene.add(teller);
  }
  const kiste = new THREE.Group(),
    knuell = [];
  {
    const b = new Bau();
    for (const [x, z, bx, bz] of [[0, 0.68, 1.9, 0.09], [0, -0.68, 1.9, 0.09], [0.91, 0, 0.09, 1.3], [-0.91, 0, 0.09, 1.3]]) {
      b.kasten(bx, 0.95, bz, 0x3f8a92, { p: [x, 0.22, z] });
      b.kasten(bx + 0.06, 0.09, bz + 0.06, 0xf3ead6, { p: [x, 0.72, z] });
    }
    b.kasten(1.8, 0.05, 1.3, 0x24434d, { p: [0, -0.2, 0] });
    kiste.add(b.netz());
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.49), matt(0xffffff, 0.8, { map: st.altpapier }));
    schild.position.set(0, 0.42, 0.9);
    schild.rotation.x = -0.6;
    kiste.add(schild);
    for (let i = 0; i < 9; i++) {
      const k = new Bau();
      k.brocken(0.36, i % 3 ? 0xc69458 : 0xb58349, { fein: 2, beule: 0.55 });
      const m = k.netz();
      m.position.set(((i % 3) - 1) * 0.55, 0.12 + Math.floor(i / 3) * 0.2 + (i % 2) * 0.06, i % 2 ? 0.26 : -0.24);
      m.rotation.set(i, i * 2, i * 3);
      m.visible = false;
      kiste.add(m);
      knuell.push(m);
    }
    szene.add(kiste);
  }
  // Wand mit Regal
  const wand = new THREE.Group();
  {
    const b = new Bau();
    b.kasten(60, 14, 0.4, 0xeadcc2, { p: [0, 5, -0.6] });
    b.kasten(60, 0.5, 0.5, 0xd5c09a, { p: [0, -0.1, -0.2] });
    for (let k = -3; k <= 3; k++) {
      const x = k * 7.5;
      b.kasten(6.4, 0.16, 1.1, 0xb8834d, { p: [x, 1.75, 0.1] });
      for (const s of [-2.6, 2.6]) b.kasten(0.12, 0.6, 0.8, 0x9a6a3b, { p: [x + s, 1.4, 0] });
      let u = x - 2.7;
      const farben = [0xc99a62, 0xd9c7a2, 0x6fa3a4, 0xd99a7c, 0xb98a50];
      while (u < x + 2.5) {
        const ro = wuerfel(0.34, 0.2),
          h = wuerfel(1.7, 0.9);
        b.rolle(ro, ro, h, farben[Math.floor(wuerfel(4.99))], { p: [u + ro, 1.83 + h / 2, 0.1], n: 20 });
        b.rolle(ro * 0.35, ro * 0.35, h + 0.02, 0x7a5a38, { p: [u + ro, 1.83 + h / 2, 0.1], n: 12 });
        u += ro * 2 + 0.12;
      }
    }
    wand.add(b.netz());
    szene.add(wand);
  }
  const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), matt(0xf0c24a, 0.42));
  {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.292, 0.03, 8, 40), matt(0xd9593c, 0.5));
    ring.rotation.x = 0.5;
    kugel.add(ring);
    kugel.castShadow = true;
    szene.add(kugel);
  }
  const robo = baueRoboter();
  robo.g.scale.setScalar(ROBO);
  szene.add(robo.g);

  // ---- je Level ----
  let bogen = null, // { breite, hoehe, felder: Map Nummer → Netz }
    tisch = null,
    band = null,
    lage = null,
    plaetze = 4,
    fertige = [],
    fliegend = new Set(),
    sicht = "alles",
    roboFrei = true,
    feiert = false,
    druck = null, // Netz auf dem Leuchttisch
    kreisel = null, // Schachtel, die sich langsam dreht
    punkte = null,
    platzUnten = false; // die Erklärkarte liegt unten auf der Bühne
  const zellForm = new THREE.BoxGeometry(1, D, 1);
  {
    // Deckfläche als eigene Gruppe ans Ende
    const i = [...zellForm.index.array],
      deckel = i.splice(12, 6);
    zellForm.setIndex([...i, ...deckel]);
    zellForm.clearGroups();
    zellForm.addGroup(0, 30, 0);
    zellForm.addGroup(30, 6, 1);
  }
  const mitte = (i) => [(i % bogen.breite) - bogen.breite / 2 + 0.5, Math.floor(i / bogen.breite) - bogen.hoehe / 2 + 0.5];

  /** Wo steht was: quer nebeneinander, hochkant übereinander */
  function ordne() {
    if (!bogen) return;
    const f = r.frei(),
      hoch = r.$("blatt").clientHeight > r.$("blatt").clientWidth, // nicht die freie Fläche: Das Ergebnis braucht mehr Platz
      B = Math.max(bogen.breite, hoch ? 7 : 5) / 2,
      H = bogen.hoehe / 2;
    lage = hoch
      ? { hoch, falt: [0.35, -H - 3.25], kiste: [3.2, -H - 1.45], robo: [-2.9, 1.15, -H - 2.0], band: { x: 0, z: -H - 6.6, b: 2 * B + 1.6 } }
      : { hoch, falt: [B + 3.3, 0.1], kiste: [B + 4.75, 2.2], robo: [B + 1, 1.15, 3], band: { x: 2.9, z: -Math.max(H, 2.2) - 1.75, b: 2 * B + 6.6 } };
    lage.kompakt = !hoch && f.h < 420;
    teller.position.set(lage.falt[0], -0.02, lage.falt[1]);
    kiste.position.set(lage.kiste[0], -0.03, lage.kiste[1]);
    wand.position.z = lage.band.z - 1.7;
    if (!fliegend.size) kugel.position.set(lage.falt[0], TELLER - 0.14 + 0.3, lage.falt[1]);
    if (feiert) robo.g.position.set(...feierplatz());
    else if (roboFrei) robo.g.position.set(...lage.robo);
    w.sonne.target.position.set(hoch ? 0 : 2.5, 0, hoch ? -3 : 0);
    w.sonne.position.set(hoch ? -8 : -5, 17, hoch ? 6 : 8);
    baueBand();
    fertige.forEach((k, i) => k.position.set(...platz(i)));
    stelle(0);
  }
  const platz = (i) => {
    const n = Math.max(plaetze, fertige.length),
      a = Math.min(1.5, (lage.band.b - 1.2) / n);
    return [lage.band.x + (i - (n - 1) / 2) * a, 0.28, lage.band.z];
  };
  /** Schnipp schwebt nach dem Sieg neben der letzten Schachtel */
  const feierplatz = () => {
    const [x, , z] = platz(Math.max(plaetze, fertige.length) - 1);
    return [x + 1.75, 1.75, z + 0.15];
  };
  function baueBand() {
    if (band) w.entsorge(band);
    const { x, z, b } = lage.band,
      t = new Bau();
    t.kasten(b, 0.34, 1.5, 0x24434d, { p: [x, 0.04, z] });
    for (const s of [-1, 1]) {
      t.kasten(b + 0.1, 0.42, 0.12, 0xf3ead6, { p: [x, 0.08, z + s * 0.8] });
      t.rolle(0.21, 0.21, 1.5, 0x24434d, { p: [x + (s * b) / 2, 0.04, z], r: [Math.PI / 2, 0, 0], n: 20 });
    }
    for (let i = 0; i < plaetze; i++) {
      // Stellplätze für das Ziel
      const [u] = platz(i),
        q = 0.54;
      for (const s of [-1, 1]) {
        t.kasten(2 * q, 0.012, 0.05, 0xf3ead6, { p: [u, 0.217, z + s * q] });
        t.kasten(0.05, 0.012, 2 * q, 0xf3ead6, { p: [u + s * q, 0.217, z] });
      }
    }
    band = t.netz();
    szene.add(band);
  }
  function blick(name) {
    const B = bogen.breite / 2 + 0.45,
      H = bogen.hoehe / 2 + 0.45,
      [fx, fz] = lage.falt;
    if (lage.kompakt && name === "bogen") return { min: [-B, 0, -H], max: [B, 0.1, H], richtung: [0, 1.7, 1], rand: [6, 10, platzUnten ? 52 : 8, 10] };
    const { z } = lage.band,
      M = Math.max(B, 3.95);
    if (name === "ende") {
      // Band mit allen Schachteln und Schnipp
      const l = platz(0)[0] - 0.9,
        r2 = feierplatz()[0] + 0.95,
        mehr = Math.max(0, (lage.hoch ? 7 : lage.kompakt ? 6 : 10) - (r2 - l)) / 2;
      return { min: [l - mehr, 0, z - 0.8], max: [r2 + mehr, 2.7, z + 1], richtung: [0, 0.62, 1], rand: 12 };
    }
    if (name === "beides") {
      // Netz auf dem Tisch und Schachtel auf dem Teller, darunter bleibt Platz für die Erklärkarte
      const u = r.$("karte").offsetHeight + 24;
      if (lage.kompakt) return { min: [-B, 0, -H], max: [fx + 1.8, 0.6, H], richtung: [0, 1.5, 1], rand: [8, 8, u, 8] };
      if (lage.hoch) return { min: [-M, 0, fz - 1.1], max: [M, 2, H - 1], richtung: [0, 1.35, 1], rand: [4, 8, u, 8] };
    }
    if (lage.kompakt && name === "falten") return { min: [fx - 2.3, 0, z - 0.4], max: [fx + 2.3, 1.2, fz + 1.7], richtung: [0, 1.15, 1], rand: 6 };
    if (lage.hoch) return { min: [-M, 0, z - 0.95], max: [M, 0.6, H], richtung: [0, 1.35, 1], rand: [4, 8, 10, 8] };
    return { min: [-B - 0.1, 0, lage.band.z - 1], max: [lage.kiste[0] + 1.05, 0.5, Math.max(H, 3.2)], richtung: [0, 1.45, 1], rand: [2, 14, 12, 14] };
  }
  const stelle = (dauer) => w.zeige(blick(sicht), dauer);

  // ---- Markierung: Schnittlinien durchgezogen, Faltlinien gestrichelt ----
  let marke = null,
    markiert = new Set();
  function aussehen(i) {
    const z = bogen.felder.get(i);
    if (!z) return;
    const an = markiert.has(i),
      g = z.userData.griff ? 1 : 0;
    z.material = an ? [st.markeSeite, st.marke[g]] : z.userData.abfall ? [st.seite, st.abfall[g]] : [st.seite, st.pappe[g]];
    z.position.y = an ? 0.1 : z.userData.abfall ? 0.015 : 0.05;
  }
  function markiere(felder) {
    const alt = markiert;
    markiert = new Set(felder);
    for (const i of new Set([...alt, ...felder])) aussehen(i);
    if (marke) w.entsorge(marke);
    marke = null;
    if (!felder.length) return;
    const b = new Bau(),
      y = 0.158,
      f = 0x173f4b;
    for (const i of felder) {
      const [x, z] = mitte(i);
      for (const [dx, dz, n] of [[1, 0, i + 1], [-1, 0, i - 1], [0, 1, i + bogen.breite], [0, -1, i - bogen.breite]]) {
        const am = dx && Math.floor(n / bogen.breite) !== Math.floor(i / bogen.breite);
        if (!am && markiert.has(n)) {
          if (dx < 0 || dz < 0) continue; // jede Faltkante nur einmal
          for (let k = -2; k <= 2; k++) {
            if (dx) b.kasten(0.045, 0.012, 0.11, f, { p: [x + 0.5, y, z + k * 0.2] });
            else b.kasten(0.11, 0.012, 0.045, f, { p: [x + k * 0.2, y, z + 0.5] });
          }
        } else b.kasten(dx ? 0.085 : 1.085, 0.025, dx ? 1.085 : 0.085, f, { p: [x + dx / 2, y, z + dz / 2] });
      }
    }
    marke = b.netz({ schatten: false });
    szene.add(marke);
  }

  /** Punkte auf den gemeinten Kästchen (Einführung, Tipp). unten: Auf kleinen Bildschirmen macht die Bühne Platz für die Erklärkarte */
  function hinweis(felder, unten = true) {
    platzUnten = unten && felder.length > 0;
    if (punkte) w.entsorge(punkte);
    else if (!felder.length) return;
    punkte = null;
    if (!felder.length) return void (lage.kompakt && unten && stelle(0.2));
    const b = new Bau();
    for (const i of felder) {
      const [x, z] = mitte(i);
      b.rolle(0.15, 0.15, 0.02, 0x24707a, { p: [x, D + 0.012, z], n: 24 });
    }
    punkte = b.netz({ schatten: false });
    szene.add(punkte);
    if (lage.kompakt && unten) void stelle(0);
  }

  /** Zeigt am Ort des Ausschnitts, was aus jedem Kästchen wurde. arten: je Feld { paar, griff }, { fehler } oder null */
  function drucke(felder, arten) {
    if (druck) w.entsorge(druck);
    druck = null;
    if (!felder.length) return;
    druck = new THREE.Group();
    felder.forEach((i, k) => {
      const [x, z] = mitte(i),
        a = arten[k],
        karte = !a ? st.leer : a.fehler !== undefined ? st.fehler[a.fehler] : (a.griff ? st.druckGriff : st.buchstabe)[a.paar],
        m = new THREE.Mesh(new THREE.PlaneGeometry(0.93, 0.93), matt(0xffffff, 0.8, { map: karte }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, bogen.felder.has(i) ? 0.158 : 0.014, z);
      m.receiveShadow = true;
      druck.add(m);
    });
    szene.add(druck);
    return w.lauf(0.25, (k) => druck?.children.forEach((m) => m.scale.setScalar(0.6 + 0.4 * k)));
  }

  // ---- Ein Netz aus Klappen, das sich falten lässt ----
  function baueNetz(plan, griffe, papier) {
    const g = new THREE.Group(),
      dreher = new THREE.Group(),
      boden = new THREE.Group(),
      form = new THREE.BoxGeometry(0.975, P, 0.975),
      gelenke = [],
      klappen = [];
    dreher.position.y = 0.5;
    boden.position.y = -0.5;
    g.add(dreher);
    dreher.add(boden);
    for (const i of plan.folge) {
      const { von, seite } = plan.teile[i],
        gel = new THREE.Group(),
        fl = griffe.includes(i) ? 1 : 0,
        o = (papier ? st.papier : st.blatt)[fl],
        s = papier ? st.papierSeite : st.seite,
        k = new THREE.Mesh(form, [s, s, o, o, s, s]);
      k.castShadow = k.receiveShadow = true;
      if (seite) {
        gel.position.set(seite[0] / 2, 0, seite[1] / 2);
        k.position.set(seite[0] / 2, 0, seite[1] / 2);
        klappen[von].add(gel);
      } else boden.add(gel);
      gel.add(k);
      klappen[i] = k;
      gelenke[i] = gel;
    }
    const tief = Math.max(...plan.tiefe),
      S = 0.3;
    return {
      g,
      dreher,
      klappen,
      plan,
      griffe,
      /** 0 flach, 1 gefaltet. Außen liegende Klappen beginnen etwas später */
      stelle(k) {
        gelenke.forEach((gel, i) => {
          const s = plan.teile[i].seite;
          if (!s) return;
          const a = (KURVE.sanft(klemm(k * (1 + S * (tief - 1)) - S * (plan.tiefe[i] - 1))) * plan.winkel[i] * Math.PI) / 180;
          gel.rotation.set(s[1] * -a, 0, s[0] * a);
        });
      },
    };
  }
  /** Mitte des flachen Netzes gegenüber seinem Bodenquadrat */
  function versatz(plan, felder) {
    const p = felder.map(mitte),
      q = p[plan.wurzel],
      m = (k) => (Math.min(...p.map((a) => a[k])) + Math.max(...p.map((a) => a[k]))) / 2,
      gr = Math.max(...[0, 1].map((k) => Math.max(...p.map((a) => a[k])) - Math.min(...p.map((a) => a[k])) + 1));
    return { boden: q, dx: q[0] - m(0), dz: q[1] - m(1), gr };
  }
  /** Schicht auf der Außenseite (unten) oder innen einer Klappe */
  function belag(klappe, material, innen = false) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), material);
    m.rotation.x = innen ? -Math.PI / 2 : Math.PI / 2;
    m.position.y = innen ? P / 2 + 0.006 : -P / 2 - 0.006;
    klappe.add(m);
    return m;
  }

  const s = {
    w,
    robo,
    /** Unterbricht alles und legt einen neuen Bogen auf. felder: je Kästchen "pappe", "griff" oder null */
    richteEin({ breite, hoehe, felder, plaetze: n }) {
      runde++;
      for (const d of [...fliegend, ...fertige]) w.entsorge(d);
      fliegend = new Set();
      fertige = [];
      if (bogen) for (const z of bogen.felder.values()) z.removeFromParent();
      if (marke) w.entsorge(marke);
      if (tisch) w.entsorge(tisch);
      hinweis([]);
      void drucke([]);
      kreisel = null;
      feiert = false;
      marke = null;
      markiert = new Set();
      for (const k of knuell) k.visible = false;
      kugel.visible = true;
      kugel.scale.setScalar(1);
      plaetze = n;
      sicht = "bogen";
      roboFrei = true;
      robo.arme.visible = false;
      robo.arme.scale.setScalar(1);
      robo.g.scale.setScalar(ROBO);
      robo.werkzeug.visible = true;
      robo.schnippe(false);
      robo.miene(0);
      bogen = { breite, hoehe, felder: new Map() };
      // Leuchttisch
      tisch = new THREE.Group();
      const b = new Bau(),
        B = breite + 0.5,
        H = hoehe + 0.5;
      b.kasten(B + 0.5, 0.26, H + 0.5, 0xf3ead6, { p: [0, -0.17, 0] });
      for (const s of [-1, 1]) {
        b.kasten(B + 0.5, 0.12, 0.25, 0xf3ead6, { p: [0, 0.02, s * (H / 2 + 0.125)] });
        b.kasten(0.25, 0.12, H, 0xf3ead6, { p: [s * (B / 2 + 0.125), 0.02, 0] });
        for (const t of [-1, 1]) b.rolle(0.07, 0.07, 0.03, 0xd9593c, { p: [s * (B / 2 + 0.125), 0.09, t * (H / 2 + 0.125)], n: 16 });
      }
      tisch.add(b.netz());
      const licht = new THREE.Mesh(new THREE.PlaneGeometry(B, H), matt(0xffffff, 0.6, { emissive: 0xfff6dd, emissiveIntensity: 0.75 }));
      licht.rotation.x = -Math.PI / 2;
      licht.position.y = 0.004;
      licht.receiveShadow = true;
      tisch.add(licht);
      szene.add(tisch);
      felder.forEach((art, i) => {
        if (!art) return;
        const m = new THREE.Mesh(zellForm);
        m.userData = { griff: art === "griff", abfall: false };
        m.castShadow = m.receiveShadow = true;
        bogen.felder.set(i, m);
        const [x, z] = mitte(i);
        m.position.set(x, 0, z);
        aussehen(i);
        szene.add(m);
      });
      ordne();
    },
    markiere,
    hinweis,
    drucke,
    abfall(felder) {
      for (const i of felder) if (bogen.felder.has(i)) bogen.felder.get(i).userData.abfall = true;
      for (const i of bogen.felder.keys()) aussehen(i);
    },
    /** Kästchen unter dem Zeiger, auch wenn dort keine Pappe mehr liegt. Neben dem Bogen null */
    feldUnter(e) {
      const p = w.aufEbene(e, D);
      if (!p) return null;
      const x = Math.floor(p.x + bogen.breite / 2),
        y = Math.floor(p.z + bogen.hoehe / 2);
      return x < 0 || y < 0 || x >= bogen.breite || y >= bogen.hoehe ? null : y * bogen.breite + x;
    },
    /** Bildschirmpunkt eines Kästchens, dazu eine Kantenlänge in Pixeln */
    punkt(i) {
      const [x, z] = mitte(i);
      return { ...w.schirm([x, D, z]), e: w.massstab([x, D, z]) };
    },
    /** Rechteck um Kästchen, für den Ring der Einführung */
    rahmen(felder) {
      const p = felder.flatMap((i) => {
        const [x, z] = mitte(i);
        return [w.schirm([x - 0.5, D, z - 0.5]), w.schirm([x + 0.5, D, z + 0.5])];
      });
      const x0 = Math.min(...p.map((q) => q.x)),
        y0 = Math.min(...p.map((q) => q.y));
      return { x: x0, y: y0, b: Math.max(...p.map((q) => q.x)) - x0, h: Math.max(...p.map((q) => q.y)) - y0 };
    },
    /** Rechteck um den Drehteller mit Platz für die Schachtel */
    tellerRahmen() {
      if (lage.kompakt && sicht === "bogen") return null;
      const [x, z] = lage.falt,
        a = w.schirm([x - 1.7, 0, z]),
        b = w.schirm([x + 1.7, 0, z]),
        o = w.schirm([x, 2.1, z - 1]).y;
      return { x: a.x, y: o, b: b.x - a.x, h: w.schirm([x, 0, z + 1.6]).y - o };
    },
    tellerPunkt: () => w.schirm([lage.falt[0], 2.1, lage.falt[1]]),
    /** Wohin die Kamera sieht: „bogen“, „falten“ (auf kleinen Bildschirmen näher am Teller), „beides“ (Einführung), „ende“ (Band) */
    sieh(name, dauer = 0.45) {
      const alt = JSON.stringify(blick(sicht));
      sicht = name;
      return JSON.stringify(blick(name)) !== alt ? stelle(dauer) : Promise.resolve();
    },
    /** Rechteck um Kästchen und Drehteller zusammen */
    paarRahmen(felder) {
      const a = s.rahmen(felder),
        b = s.tellerRahmen() ?? a,
        x = Math.min(a.x, b.x),
        y = Math.min(a.y, b.y);
      return { x, y, b: Math.max(a.x + a.b, b.x + b.b) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
    },
    /** Schachtel auf dem Teller langsam drehen, null hält an */
    dreheLangsam(netz) {
      kreisel = netz?.g ?? null;
    },
    /** Schnipp fährt die Schnittlinie ab, danach schwebt das Netz über dem Tisch */
    async schneideAus(felder, plan, griffe, dauer) {
      const weg = umriss(felder).map(([x, z]) => new THREE.Vector3(x, 0.16, z)),
        spitze = (p) => p.clone().add(new THREE.Vector3(0, 1.28 * ROBO, -0.34 * ROBO));
      roboFrei = false;
      robo.schau(0, -1);
      await w.fahre(robo.g, { ort: spitze(weg[0]).toArray() }, 0.3);
      robo.schnippe(true);
      const n = weg.length,
        halb = Math.min(n, 60);
      await w.lauf(dauer, (k) => {
        const q = k * halb,
          i = Math.min(n - 1, Math.floor(q)),
          p = weg[i].clone().lerp(weg[(i + 1) % n], q - i);
        robo.g.position.copy(spitze(p));
      }, KURVE.sanft);
      robo.schnippe(false);
      const v = versatz(plan, felder),
        netz = baueNetz(plan, griffe, false);
      markiere([]);
      for (const i of felder) {
        bogen.felder.get(i).removeFromParent();
        bogen.felder.delete(i);
      }
      netz.g.position.set(v.boden[0], 0.14, v.boden[1]);
      szene.add(netz.g);
      fliegend.add(netz.g);
      void w.fahre(robo.g, { ort: lage.robo }, 0.5).then(() => (roboFrei = !robo.arme.visible));
      robo.schau(1, 0);
      return Object.assign(netz, v);
    },
    /** Papierabzug zum Probefalten */
    abzug(felder, plan, griffe) {
      const v = versatz(plan, felder),
        netz = baueNetz(plan, griffe, true);
      netz.g.position.set(v.boden[0], 0.2, v.boden[1]);
      szene.add(netz.g);
      fliegend.add(netz.g);
      robo.schau(1, 0);
      return Object.assign(netz, v);
    },
    /** Zum Drehteller tragen und um die Kugel falten. Mit bis < 1 klemmt es vorher: Eine Linie reißt auf */
    async falte(netz, dauer, landet, bis = 1) {
      const [fx, fz] = lage.falt,
        flach = Math.min(1.2, 4.4 / netz.gr);
      await w.fahre(netz.g, { ort: [fx + netz.dx * flach, 0.75, fz + netz.dz * flach], gross: flach, bogen: 0.8 }, 0.45);
      const start = kugel.position.clone(),
        q = new THREE.Vector3();
      await w.lauf(dauer, (t) => {
        const k = t * bis;
        // Ausdehnung im Grundriss: So bleibt das Netz über dem Teller und wächst, während es kleiner zusammenklappt
        netz.stelle(k);
        netz.g.rotation.y = netz.plan.dreh * KURVE.sanft(klemm(t * 1.15));
        netz.g.scale.setScalar(1);
        netz.g.position.set(0, 0, 0);
        netz.g.updateMatrixWorld(true);
        let x0 = 9, x1 = -9, z0 = 9, z1 = -9, y1 = 0;
        for (const m of netz.klappen) {
          m.getWorldPosition(q);
          x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); y1 = Math.max(y1, q.y);
        }
        const m = KURVE.sanft(klemm(k * 4)),
          e = KURVE.sanft(klemm(k * 4 - 3)), // am Ende steht das Bodenquadrat in der Mitte
          g = Math.min(GROSS, flach + (4.4 / (Math.max(x1 - x0, z1 - z0, y1 * 1.4) + 1) - flach) * m);
        netz.g.scale.setScalar(g);
        const y = 0.75 + (TELLER + 0.06 - 0.75) * KURVE.sanft(klemm(k * 1.6 - 0.6)),
          rest = (g * (1 - e)) / 2;
        netz.g.position.set(fx - (x0 + x1) * rest, y, fz - (z0 + z1) * rest);
        // Die Kugel hüpft auf das Bodenquadrat und bleibt darin liegen
        const h = klemm(k / 0.45),
          ziel = netz.g.position;
        kugel.position.lerpVectors(start, ziel, h);
        kugel.position.y = Math.max(kugel.position.y + 0.36 * h + Math.sin(h * Math.PI) * 1.3, ziel.y + 0.33);
      }, KURVE.gerade);
      landet?.();
      if (bis < 1) {
        netz.bis = bis;
        await w.lauf(0.5, (k) => netz.stelle(bis + 0.07 * Math.sin(k * 19) * (1 - k)), KURVE.gerade);
        return;
      }
      netz.g.scale.setScalar(GROSS);
      netz.g.position.set(fx, TELLER + 0.06, fz);
      await w.lauf(0.16, (k) => netz.g.scale.setScalar(GROSS * (1 + 0.05 * Math.sin(k * Math.PI))), KURVE.gerade);
    },
    /** Gegenüberliegende Flächen bekommen dieselbe Farbe und denselben Buchstaben, dabei dreht sich die Schachtel einmal */
    async zeigePaare(netz, paare, dauer) {
      const mats = [];
      paare.forEach((p, nr) => {
        for (const i of p) {
          const m = matt(0xffffff, 0.75, { map: (netz.griffe.includes(i) ? st.buchstabeGriff : st.buchstabe)[nr], transparent: true, opacity: 0 });
          belag(netz.klappen[i], m);
          mats.push(m);
        }
      });
      const a = netz.g.rotation.y;
      await w.lauf(dauer, (k) => {
        for (const m of mats) m.opacity = klemm(k * 2.5);
        netz.g.rotation.y = a + (Math.PI * 2 + 0.45) * k;
      }, KURVE.sanft);
      for (const m of mats) m.transparent = false;
    },
    /** Farbe auf die Klappen, die sich eine Fläche teilen, ein Paar nach dem anderen. Der Teller dreht sie nach vorn */
    async zeigeDoppelte(netz, gruppen) {
      for (const [nr, gruppe] of gruppen.entries()) {
        const m = matt(0xffffff, 0.7, { map: st.fehler[gruppen.length > 1 ? nr + 1 : 0], transparent: true, opacity: 0, depthWrite: false }),
          n = netz.plan.teile[gruppe[0]].n,
          a = netz.g.rotation.y,
          z = n[1] ? a : 0.35 - Math.atan2(n[0], n[2]),
          d = Math.atan2(Math.sin(z - a), Math.cos(z - a));
        for (const i of gruppe) {
          belag(netz.klappen[i], m);
          belag(netz.klappen[i], m, true);
        }
        await w.lauf(0.7, (k) => {
          m.opacity = 0.94 * klemm(k * 2.5);
          netz.g.rotation.y = a + d * KURVE.sanft(k);
        }, KURVE.gerade);
        if (nr < gruppen.length - 1) await w.warte(0.35);
      }
    },
    /** Rot auf die vier Quadrate, die sich nicht zur Ecke falten lassen */
    async zeigeBlock(netz, felder) {
      const m = matt(0xffffff, 0.7, { map: st.fehler[0], transparent: true, opacity: 0, depthWrite: false });
      for (const i of felder) {
        belag(netz.klappen[i], m);
        belag(netz.klappen[i], m, true);
      }
      await w.lauf(0.35, (k) => (m.opacity = 0.94 * k));
    },
    /** Schleife oder ausgeklappte Griffe */
    async schmuecke(netz, trage) {
      const g = new THREE.Group();
      if (trage) {
        for (const i of trage) {
          const h = new Bau();
          h.ring(0.2, 0.05, 0xd9593c, { bogen: Math.PI, n: 20, r: [Math.PI / 2, 0, 0], p: [0, -P / 2, 0] });
          const m = h.netz();
          netz.klappen[i].add(m);
          m.scale.setScalar(0.01);
          void w.fahre(m, { gross: 1 }, 0.3, KURVE.feder);
        }
        // Griffe nach links und rechts drehen, damit Schnipp zugreifen kann
        const n = netz.plan.teile[trage[0]].n,
          a = netz.g.rotation.y;
        await w.lauf(0.4, (k) => {
          netz.g.rotation.y = a + (Math.round(a / (Math.PI * 2)) * Math.PI * 2 - a) * k;
          netz.dreher.rotation.set(0, n[2] ? (Math.PI / 2) * k : 0, n[1] ? (Math.PI / 2) * k : 0);
        });
        return;
      }
      const b = new Bau(),
        f = 0xfdf3dc,
        o = 0.548;
      b.kasten(1.09, 1.09, 0.13, f);
      b.kasten(0.13, 1.09, 1.09, f);
      for (const s of [-1, 1]) {
        b.ring(0.13, 0.045, f, { p: [s * 0.15, o + 0.09, 0], s: [1.15, 0.8, 1], r: [0, 0.4 * s, s * 0.35], n: 24 });
        b.kasten(0.24, 0.03, 0.08, f, { p: [s * 0.16, o + 0.02, 0.13], r: [0, s * 0.6, 0] });
      }
      b.kugel(0.065, 0xf0dcb0, { p: [0, o + 0.07, 0], n: 14 });
      const m = b.netz();
      g.add(m);
      netz.dreher.add(g);
      g.scale.set(1, 0.01, 1);
      await w.fahre(g, { gross: 1 }, 0.28, KURVE.feder);
    },
    async aufsBand(netz, trage, dauer) {
      kugel.visible = false;
      fertige.push(netz.g);
      fliegend.delete(netz.g);
      const p = platz(fertige.length - 1);
      if (fertige.length > plaetze) baueBand();
      fertige.slice(0, -1).forEach((k, i) => void w.fahre(k, { ort: platz(i) }, 0.3));
      if (!trage) {
        const voll = Math.PI * 2 * Math.round((netz.g.rotation.y - 0.45) / (Math.PI * 2));
        await w.fahre(netz.g, { ort: p, gross: KISTE, bogen: 1.6, dreh: [0, 0.45 + voll, 0] }, dauer);
      } else {
        // Schnipp trägt sie an den Griffen
        roboFrei = false;
        robo.werkzeug.visible = false;
        const f = netz.g.position.toArray(),
          ueber = ([x, y, z], g) => [x, y + 1.6 * g, z];
        robo.arme.scale.setScalar((0.5 * GROSS) / 1.3);
        await w.fahre(robo.g, { ort: ueber(f, GROSS), gross: 1.3 }, 0.3);
        robo.arme.visible = true;
        await w.lauf(dauer * 1.5, (k) => {
          const g = GROSS + (KISTE - GROSS) * k,
            q = f.map((a, i) => a + (p[i] - a) * k);
          q[1] += Math.sin(k * Math.PI) * 0.5;
          netz.g.position.set(...q);
          netz.g.scale.setScalar(g);
          netz.g.rotation.z = Math.sin(k * Math.PI * 2) * 0.05;
          robo.g.position.set(...ueber(q, g));
          robo.g.scale.setScalar(0.5 * g + 0.3);
          robo.arme.scale.setScalar((0.5 * g) / (0.5 * g + 0.3));
        });
        robo.arme.visible = false;
        robo.arme.scale.setScalar(1);
        robo.werkzeug.visible = true;
        void w.fahre(robo.g, { ort: lage.robo, gross: ROBO }, 0.4).then(() => (roboFrei = true));
      }
      s.neueKugel();
    },
    neueKugel() {
      const [x, z] = lage.falt;
      kugel.visible = true;
      kugel.position.set(x, 3.4, z);
      return w.fahre(kugel, { ort: [x, TELLER + 0.16, z] }, 0.45, KURVE.huepf);
    },
    /** Die Kugel fällt aus der offenen Seite */
    async kullere(netz) {
      const n = netz.plan.auf ?? [0, 1, 0],
        a = netz.g.rotation.y,
        r3 = [n[0] * Math.cos(a) + n[2] * Math.sin(a), n[1], n[2] * Math.cos(a) - n[0] * Math.sin(a)],
        von = kugel.position.clone(),
        aus = von.clone().add(new THREE.Vector3(r3[0] * 1.5, r3[1] ? 2.1 : 0, r3[2] * 1.5)),
        ende = [lage.falt[0] - (lage.hoch ? 1 : 0.1), 0.05, lage.falt[1] + (lage.hoch ? 2 : 2.4)];
      await w.lauf(0.32, (k) => kugel.position.lerpVectors(von, aus, k), KURVE.raus);
      await w.fahre(kugel, { ort: ende, bogen: r3[1] ? 0.5 : 0.15, dreh: [5, 0, 3] }, 0.55, KURVE.raus);
    },
    /** Zerdrücken und ins Altpapier */
    async wegwerfen(netz, nr, leer = false) {
      const g = netz.g;
      await w.fahre(g, { gross: [GROSS * 0.55, GROSS * 0.38, GROSS * 0.5], dreh: [0.3, g.rotation.y + 0.6, 0.2] }, 0.22, KURVE.rein);
      const [x, z] = lage.kiste;
      await w.fahre(g, { ort: [x, 0.5, z], bogen: 1.6, gross: 0.3, dreh: [2, 3, 2] }, 0.45);
      fliegend.delete(g);
      w.entsorge(g);
      for (let i = nr * 2; i < nr * 2 + 2; i++) if (knuell[i]) knuell[i].visible = true;
      if (leer) return s.neueKugel();
      await w.fahre(kugel, { ort: [lage.falt[0], TELLER + 0.16, lage.falt[1]], bogen: 0.9, dreh: [0, 0, 0] }, 0.35);
    },
    /** Papierabzug: wieder aufklappen und verschwinden */
    async verschwinde(netz) {
      if (kugel.position.y > 0.5) void w.fahre(kugel, { ort: [lage.falt[0], TELLER + 0.16, lage.falt[1]] }, 0.4);
      const gross = netz.g.scale.x;
      await w.lauf(0.4, (k) => (netz.stelle((netz.bis ?? 1) * (1 - k)), netz.g.scale.setScalar(gross * (1 - 0.6 * k))));
      await w.fahre(netz.g, { gross: 0.01 }, 0.15);
      fliegend.delete(netz.g);
      w.entsorge(netz.g);
      kugel.position.set(lage.falt[0], TELLER + 0.16, lage.falt[1]);
    },
    async jubel() {
      robo.miene(1);
      robo.schau(-1, 0);
      feiert = true;
      void w.fahre(robo.g, { ort: feierplatz(), gross: ROBO, bogen: 0.8 }, 0.7);
      if (w.ruhig) return;
      fertige.forEach((k, i) => void w.fahre(k, { bogen: 0.7, ort: k.position.toArray() }, 0.4, KURVE.sanft, i * 0.09));
      const [x, , z] = platz(0),
        [u] = platz(Math.max(0, fertige.length - 1));
      const bunt = [0xd9633f, 0xe9b63c, 0x2f8c94, 0xfdf3dc];
      for (const q of [x, (x + u) / 2, u]) void w.funken([q, 1.4, z], bunt, { n: 26, tempo: 4.5, dauer: 1.5, groesse: 0.17 });
    },
    schnipsel(felder) {
      if (w.ruhig) return;
      const [x, z] = mitte(felder[2]);
      void w.funken([x, 0.4, z], [0xcc9a5e, 0xe3c08c, 0xcfe7ee], { n: 14, tempo: 2.4, dauer: 0.6, groesse: 0.09 });
    },
    beende: () => w.beende(),
  };
  /** Eckpunkte der Schnittlinie in Fahrtrichtung */
  function umriss(felder) {
    const da = new Set(felder),
      von = new Map();
    for (const i of felder) {
      const x = i % bogen.breite,
        y = Math.floor(i / bogen.breite),
        nb = (dx, dy) => x + dx >= 0 && x + dx < bogen.breite && da.has((y + dy) * bogen.breite + x + dx);
      if (!nb(0, -1)) von.set(`${x},${y}`, [x + 1, y]);
      if (!nb(1, 0)) von.set(`${x + 1},${y}`, [x + 1, y + 1]);
      if (!nb(0, 1)) von.set(`${x + 1},${y + 1}`, [x, y + 1]);
      if (!nb(-1, 0)) von.set(`${x},${y + 1}`, [x, y]);
    }
    const start = von.keys().next().value.split(",").map(Number),
      weg = [start];
    for (let p = von.get(start.join()); p.join() !== start.join() && weg.length < 40; p = von.get(p.join())) weg.push(p);
    return weg.map(([x, y]) => [x - bogen.breite / 2, y - bogen.hoehe / 2]);
  }
  w.jeBild((dt, t) => {
    robo.lebe(dt, t, w.ruhig);
    if (kreisel) kreisel.rotation.y += dt * 0.8;
  });
  let alt = "";
  r.beiMass(() => {
    const f = r.frei(),
      neu = [f.b, f.h].map(Math.round).join();
    if (neu !== alt && bogen) ordne();
    alt = neu;
  });
  return s;
}
