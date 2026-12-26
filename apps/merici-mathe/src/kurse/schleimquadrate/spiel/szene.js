// Bühne der Schleimquadrate: Labor von schräg oben, Garten, Schleime und ihre Bewegungen. Kennt keine Regeln.
import * as THREE from "three";
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { baueSchleim, HAUT, hoehe } from "./schleim.js";
import { baueGarten, baueMesser, bauePlatte, bauePumpe, baueRobo, baueTor, baueWaende, bodenbild, HOCH, INNEN, RASTER, WAND } from "./modelle.js";

const RICHTUNGEN = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];
const HELL = new THREE.Color(0xffffff),
  WINK = new THREE.Color(0xffb300);

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x173f3a,
    umgebung: 0.32,
    oeffnung: 20,
    schatten: 30,
    sonne: { farbe: 0xfff3dc, staerke: 1.75, ort: [-14, 30, 14] },
    licht: { oben: 0xe4f1ff, unten: 0x9fd9c4, staerke: 0.75 },
  });
  w.sonne.shadow.normalBias = 0.16;
  const bild = bodenbild();
  let lab = null,
    saat = 1,
    haus = null, // Gruppe mit allem, was zum Labor gehört
    hochkant = false,
    schleime = new Map(), // Kammer → Schleim, -1 = draußen
    alle = new Set(), // auch die, die gerade unterwegs sind
    boeden = [],
    platten = [],
    geraete = [],
    tor = null,
    robo = null,
    winkt = new Set(),
    wechsel = null, // wird gerufen, wenn die Bühne nach einer Drehung neu steht
    zeitwinken = 0;

  const passtHoch = () => {
    const f = r.frei();
    return f.b < f.h * 1.02 && !!lab && lab.gitter[0] > lab.gitter[1];
  };
  /** Mitte eines Gitterfelds in der Welt */
  const feld = ([s, z]) => {
    const [b, h] = lab.gitter,
      p = [(s - (b - 1) / 2) * RASTER, (z - (h - 1) / 2) * RASTER];
    return hochkant ? [p[1], p[0]] : p;
  };
  const mitte = (k) => feld(k < 0 ? lab.aus.ort : lab.ort[k]);
  const plattenhoehe = (k) => {
    const p = platten.find((x) => x.k === k);
    return p ? p.modell.hoehe + p.modell.gruppe.position.y : 0;
  };
  /** Richtungen, in denen eine Kammer offen ist, als "x,z" */
  function offeneSeiten(k) {
    const [x, z] = mitte(k),
      l = new Set();
    const nimm = (o) => l.add(Math.sign(Math.round(o[0] - x)) + "," + Math.sign(Math.round(o[1] - z)));
    for (const s of lab.spalten) if (s.a === k || s.b === k) nimm(mitte(s.a === k ? s.b : s.a));
    if (lab.aus.k === k) nimm(mitte(-1));
    return l;
  }
  /** Wand für Schild und Gerät: oben (-1), sonst unten (1). Nie dieselbe Wand wie das Schild der Kammer darüber */
  function schildwand(k) {
    const auf = offeneSeiten(k);
    if (auf.has("0,-1")) return 1;
    const [x, z] = mitte(k),
      drueber = [...lab.platten, ...lab.geraete].find((y) => Math.abs(mitte(y.k)[0] - x) < 1 && Math.abs(mitte(y.k)[1] - z + RASTER) < 1);
    return drueber && schildwand(drueber.k) === 1 && !auf.has("0,1") ? 1 : -1;
  }

  function baue(neu, st, neueSaat = saat) {
    lab = neu;
    saat = neueSaat;
    hochkant = passtHoch();
    raeume();
    haus = new THREE.Group();
    w.szene.add(haus);
    const [b, h] = hochkant ? [lab.gitter[1], lab.gitter[0]] : lab.gitter,
      halbB = (b * RASTER) / 2,
      halbH = (h * RASTER) / 2;

    // Böden, jeder für sich, damit er winken kann
    const fliese = new THREE.BoxGeometry(INNEN + 0.02, 0.3, INNEN + 0.02);
    boeden = lab.ort.map((_, k) => {
      const [x, z] = mitte(k),
        m = new THREE.MeshStandardMaterial({ map: bild, emissive: 0xffffff, emissiveMap: bild, emissiveIntensity: 0.3, roughness: 0.5 }),
        n = new THREE.Mesh(fliese, m);
      n.position.set(x, -0.15, z);
      n.receiveShadow = true;
      haus.add(n);
      return m;
    });
    // Wände: jede Kante der Kammern einmal
    const waende = new Map(),
      ecken = new Map(),
      durch = new THREE.MeshStandardMaterial({ color: 0xa9cfc6, roughness: 0.6, emissive: 0xa9cfc6, emissiveIntensity: 0.12 });
    lab.ort.forEach((_, k) => {
      const [x, z] = mitte(k);
      for (const [dx, dz] of RICHTUNGEN) {
        const wx = x + (dx * RASTER) / 2,
          wz = z + (dz * RASTER) / 2,
          name = wx.toFixed(1) + "/" + wz.toFixed(1);
        if (!waende.has(name)) waende.set(name, { x: wx, z: wz, laengs: dx ? "z" : "x", breite: 0 });
      }
      for (const dx of [-1, 1])
        for (const dz of [-1, 1]) {
          const e = [x + (dx * RASTER) / 2, z + (dz * RASTER) / 2];
          ecken.set(e.map((q) => q.toFixed(1)).join("/"), e);
        }
    });
    const spalt = (a, c, breite) => {
      const p = mitte(a),
        q = mitte(c),
        x = (p[0] + q[0]) / 2,
        z = (p[1] + q[1]) / 2,
        wd = waende.get(x.toFixed(1) + "/" + z.toFixed(1));
      wd.breite = breite;
      const n = new THREE.Mesh(
        new THREE.BoxGeometry(wd.laengs === "x" ? breite : WAND + 0.02, 0.28, wd.laengs === "x" ? WAND + 0.02 : breite),
        durch,
      );
      n.position.set(x, -0.15, z);
      n.receiveShadow = true;
      haus.add(n);
      return wd;
    };
    for (const s of lab.spalten) spalt(s.a, s.b, s.weite);
    const wa = spalt(lab.aus.k, -1, lab.aus.weite);
    haus.add(baueWaende([...waende.values()], [...ecken.values()]));
    tor = baueTor(lab.aus.weite, lab.platten.length, wa.laengs);
    tor.gruppe.position.set(wa.x, 0, wa.z);
    haus.add(tor.gruppe);

    platten = lab.platten.map((p) => {
      const modell = bauePlatte(p.weite),
        [x, z] = mitte(p.k);
      modell.gruppe.position.set(x, 0, z);
      haus.add(modell.gruppe);
      return { k: p.k, modell };
    });
    geraete = lab.geraete.map((g) => {
      const modell = g.art === "pumpe" ? bauePumpe() : baueMesser(),
        [x, z] = mitte(g.k),
        seit = schildwand(g.k);
      modell.gruppe.position.set(x, 0, z);
      if (seit > 0) modell.gruppe.rotation.y = Math.PI;
      haus.add(modell.gruppe);
      if (g.art === "messer") ((modell.arm.rotation.y = Math.PI / 2), (modell.arm.position.x = -INNEN / 2 + 0.3));
      return { k: g.k, art: g.art, modell, leer: false };
    });

    robo = baueRobo();
    const [rx, rz] = feld(lab.robo);
    robo.gruppe.position.set(rx, -0.2, rz + 0.6);
    robo.gruppe.scale.setScalar(1.25);
    haus.add(robo.gruppe);

    // Garten auf allen freien Feldern und ringsum
    const belegt = [...lab.ort.map((_, k) => mitte(k)), [rx, rz], mitte(-1)],
      leere = [];
    for (let s = 0; s < lab.gitter[0]; s++)
      for (let z = 0; z < lab.gitter[1]; z++) {
        const p = feld([s, z]);
        if (!belegt.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1)) leere.push(p);
      }
    const frei = (x, z, rand, nurHaus) =>
      (nurHaus ? belegt.slice(0, lab.ort.length) : [...belegt, ...leere]).every(
        ([a, c]) => Math.max(Math.abs(a - x), Math.abs(c - z)) > RASTER / 2 + WAND / 2 + rand,
      );
    haus.add(baueGarten(saat, halbB, halbH, frei, leere, mitte(-1)));

    // Schatten decken Labor und Rand ab
    const S = Math.max(halbB, halbH) + 5;
    Object.assign(w.sonne.shadow.camera, { left: -S, right: S, top: S, bottom: -S });
    w.sonne.shadow.camera.updateProjectionMatrix();
    stelle(st);
    zeige();
  }
  function zeige() {
    if (!lab) return;
    const [b, h] = hochkant ? [lab.gitter[1], lab.gitter[0]] : lab.gitter;
    const x = (b * RASTER) / 2 + WAND / 2,
      z = (h * RASTER) / 2 + WAND / 2;
    w.zeige({ min: [-x, 0, -z], max: [x, HOCH, z], richtung: [0, 1.7, 1], rand: 8 });
  }
  function raeume() {
    kehre();
    winkt = new Set();
    if (haus) w.entsorge(haus);
    haus = null;
  }

  // ---------- Schleime ----------
  function neuerSchleim(art, seite) {
    const s = baueSchleim(art, seite);
    alle.add(s);
    w.szene.add(s.gruppe);
    return s;
  }
  function loesche(s) {
    alle.delete(s);
    s.weg();
  }
  function kehre() {
    for (const s of [...alle]) loesche(s);
    schleime = new Map();
  }
  function setzeSchleim(k, a, art) {
    const s = neuerSchleim(art, Math.sqrt(a)),
      [x, z] = mitte(k);
    s.gruppe.position.set(x, k < 0 ? -0.13 : plattenhoehe(k), z);
    schleime.set(k, s);
    return s;
  }
  /** Alles so hinstellen, wie der Stand es sagt. st.farbe: Farbe je Kammer */
  function stelle(st) {
    kehre();
    platten.forEach((p, i) => p.modell.an(!!(st.an & (1 << i))));
    lab.platten.forEach((_, i) => tor.lampe(i, !!(st.an & (1 << i))));
    tor.offen(st.an === (1 << lab.platten.length) - 1);
    geraete.forEach((g, i) => leere(i, !!(st.leer & (1 << i))));
    st.f.forEach((a, k) => a && setzeSchleim(k, a, st.farbe[k]));
    if (st.raus) setzeSchleim(-1, st.raus, st.farbe[lab.ort.length] ?? 0);
  }
  function leere(i, ja) {
    const g = geraete[i];
    g.leer = ja;
    if (g.art === "pumpe") g.modell.griff.position.y = ja ? 0.75 : 1.5;
    else g.modell.kipp.position.y = 0.55;
  }
  const richtung = (a, b) => {
    const p = mitte(a),
      q = mitte(b);
    return [Math.sign(Math.round(q[0] - p[0])), Math.sign(Math.round(q[1] - p[1]))];
  };
  /** Rutscht von Kammer zu Kammer: holt Schwung, legt sich in die Bewegung, federt aus. bis: Anteil des Wegs */
  async function gleite(von, nach, { dauer = 0.52, bis = 1 } = {}) {
    const s = schleime.get(von),
      d = richtung(von, nach),
      p = mitte(von),
      q = mitte(nach),
      y0 = plattenhoehe(von),
      y1 = nach < 0 ? -0.13 : plattenhoehe(nach);
    s.blick = [d[0], d[1]];
    await w.lauf(dauer * 0.24, (k) => {
      s.platt = 1 - 0.1 * Math.sin(k * Math.PI * 0.5);
      s.kippe = [-d[0] * 0.1 * k, -d[1] * 0.1 * k];
      s.gruppe.position.x = p[0] - d[0] * 0.2 * k;
      s.gruppe.position.z = p[1] - d[1] * 0.2 * k;
    });
    r.klang.rausch({ dauer: 0.3, staerke: 0.08, von: 500, bis: 1100, art: "lowpass" });
    await w.lauf(dauer, (k) => {
      const t = k * bis;
      s.gruppe.position.x = p[0] - d[0] * 0.2 * (1 - k) + (q[0] - p[0]) * t;
      s.gruppe.position.z = p[1] - d[1] * 0.2 * (1 - k) + (q[1] - p[1]) * t;
      s.gruppe.position.y = y0 + (y1 - y0) * KURVE.sanft(Math.max(0, Math.min(1, (t - 0.3) / 0.35)));
      const z = Math.sin(k * Math.PI);
      s.platt = 0.9 + 0.1 * k;
      s.kippe = [-d[0] * 0.28 * z, -d[1] * 0.28 * z];
    });
    s.platt = 1;
    s.kippe = [0, 0];
    s.wabbel = 0.7;
    s.blick = [0, 0];
    return s;
  }
  async function bewege(von, nach, o) {
    const s = await gleite(von, nach, o);
    schleime.delete(von);
    schleime.set(nach, s);
  }
  /** Schleim rutscht zu einem anderen, einer nimmt den anderen auf. danach: neue Fläche, beruehrt(): die Häute treffen sich */
  async function verschmelze(von, nach, danach, beruehrt) {
    const ziel = schleime.get(nach),
      s1 = schleime.get(von).seite,
      s0 = ziel.seite,
      s2 = Math.sqrt(danach),
      weg = mitte(von)
        .map((x, i) => Math.abs(x - mitte(nach)[i]))
        .reduce((a, b) => a + b),
      d = richtung(von, nach);
    const s = await gleite(von, nach, { bis: 1 - (s0 / 2 + s1 / 2) / weg });
    const p = s.gruppe.position.clone(),
      q = ziel.gruppe.position.clone();
    ziel.zeigeMund("staunt");
    s.zeigeMund("staunt");
    beruehrt();
    await w.lauf(0.12, (k) => {
      ziel.kippe = [d[0] * 0.18 * k, d[1] * 0.18 * k];
      s.kippe = [d[0] * 0.2 * k, d[1] * 0.2 * k];
    });
    r.klang.ton(150, { dauer: 0.3, staerke: 0.22, bis: 330 });
    r.klang.rausch({ dauer: 0.35, staerke: 0.16, von: 900, bis: 260, art: "lowpass" });
    const gross = s1 > s0 ? s : ziel,
      klein = gross === s ? ziel : s,
      g0 = gross.seite,
      k0 = klein.seite;
    gross.nimmAuf(klein);
    const pg = gross === s ? p : q,
      pk = gross === s ? q : p;
    w.funken([(p.x + q.x) / 2, 1.8, (p.z + q.z) / 2], [HAUT[s.art % 4].haut, HAUT[ziel.art % 4].haut], {
      n: 14,
      tempo: 5,
      dauer: 0.6,
      groesse: 0.35,
    });
    // Erst ganz in die Kammer, dann breiter werden: Im Spalt wäre kein Platz
    await w.lauf(
      0.36,
      (t) => {
        const k = KURVE.raus(Math.min(1, t * 1.7)),
          g = KURVE.sanft(Math.max(0, (t - 0.3) / 0.7));
        gross.setze(g0 + (s2 - g0) * g);
        gross.platt = 1 + 0.25 * Math.sin(t * Math.PI);
        gross.gruppe.position.lerpVectors(pg, q, k);
        klein.setze(Math.max(0.3, k0 * (1 - k * 0.75)));
        klein.gruppe.position.lerpVectors(pk, gross.gruppe.position, k);
        klein.durchsicht(1 - 0.7 * k);
        gross.kippe = [d[0] * 0.18 * (1 - k), d[1] * 0.18 * (1 - k)];
      },
      KURVE.gerade,
    );
    loesche(klein);
    gross.platt = 1;
    gross.kippe = [0, 0];
    gross.wabbel = 1;
    gross.setze(s2);
    schleime.delete(von);
    schleime.set(nach, gross);
    gross.zeigeMund("froh");
    r.klang.ton(210, { dauer: 0.25, staerke: 0.14, bis: 170 });
    await w.warte(0.12);
    return gross.art;
  }
  /** Bleibt im Spalt stecken, zieht sich lang und ploppt zurück. halt: so lange steckt er */
  async function stecke(von, nach, weite, halt = 0.55) {
    const s = schleime.get(von),
      d = richtung(von, nach),
      p = mitte(von),
      y = s.gruppe.position.y,
      wand = INNEN / 2,
      vor = Math.max(0, wand - s.seite / 2 + 0.05);
    const ort = (u) => s.gruppe.position.set(p[0] + d[0] * u, y, p[1] + d[1] * u);
    s.blick = d;
    await w.lauf(0.14, (k) => (ort(-0.3 * k), (s.platt = 1 - 0.08 * k)));
    await w.lauf(0.24, (k) => (ort(-0.3 + (vor + 0.3) * k), (s.platt = 0.92 + 0.08 * k)), KURVE.rein);
    s.zeigeMund("staunt");
    r.klang.ton(120, { dauer: 0.2, staerke: 0.25, bis: 90, art: "triangle" });
    s.klemme = { d, wand: wand - vor, halb: weite / 2, k: 0 };
    const lang = WAND * 0.9; // die Spitze bleibt im Spalt
    await w.lauf(0.42, (k) => (s.klemme.k = lang * k), KURVE.raus);
    r.klang.ton(180, { dauer: halt, staerke: 0.07, bis: 420, art: "sawtooth" });
    await w.lauf(
      halt,
      (k) => {
        s.klemme.k = lang * (1 + 0.08 * k) + Math.sin(k * 40) * 0.1;
        s.gruppe.position.x = p[0] + d[0] * vor + (d[1] ? Math.sin(k * 46) * 0.07 : 0);
        s.gruppe.position.z = p[1] + d[1] * vor + (d[0] ? Math.sin(k * 46) * 0.07 : 0);
      },
      KURVE.gerade,
    );
    // Plopp
    r.klang.ton(240, { dauer: 0.13, staerke: 0.4, bis: 900 });
    r.klang.rausch({ dauer: 0.08, staerke: 0.2, von: 1500 });
    const wo = [p[0] + d[0] * (wand + 0.6), 1.2, p[1] + d[1] * (wand + 0.6)];
    w.funken(wo, [HAUT[s.art % 4].haut, 0xffffff], { n: 16, tempo: 6, dauer: 0.6, groesse: 0.3 });
    await w.lauf(0.14, (k) => ((s.klemme.k = lang * (1 - k)), ort(vor - (vor + 0.5) * k)), KURVE.raus);
    s.klemme = null;
    s.wabbel = 1.5;
    await w.lauf(0.22, (k) => ort(-0.5 * (1 - k)));
    ort(0);
    s.blick = [0, 0];
    s.zeigeMund("froh");
  }
  async function pumpe(i, k, danach) {
    const g = geraete[i],
      s = schleime.get(k),
      a = s.seite,
      z = Math.sqrt(danach);
    s.zeigeMund("staunt");
    for (let n = 1; n <= 3; n++) {
      await w.lauf(0.12, (t) => (g.modell.griff.position.y = 0.75 + 0.75 * t));
      r.klang.rausch({ dauer: 0.2, staerke: 0.2, von: 700, bis: 1500 });
      r.klang.ton(140 + n * 60, { dauer: 0.2, staerke: 0.12, bis: 200 + n * 80 });
      await w.lauf(0.17, (t) => {
        g.modell.griff.position.y = 1.5 - 0.75 * t;
        s.setze(a + ((z - a) * (n - 1 + KURVE.raus(t))) / 3);
      });
      s.wabbel = 0.7;
    }
    leere(i, true);
    s.zeigeMund("froh");
    await w.warte(0.15);
  }
  async function schneide(i, k, danach) {
    const g = geraete[i],
      m = g.modell,
      s = schleime.get(k),
      seit = schildwand(k) > 0 ? -1 : 1, // auf dieser Seite liegt der Abfluss
      a = s.seite,
      z = Math.sqrt(danach),
      [x, zz] = mitte(k);
    s.zeigeMund("staunt");
    const hoch = hoehe(a) + 0.4 - HOCH;
    await w.lauf(0.34, (t) => {
      m.arm.rotation.y = (Math.PI / 2) * (1 - t);
      m.arm.position.x = (-INNEN / 2 + 0.3) * (1 - t);
      m.kipp.position.y = 0.55 + Math.max(0, hoch) * Math.min(1, t * 1.6) + 0.4 * Math.sin(t * Math.PI);
      m.kipp.rotation.x = -0.22 * t;
    });
    await w.lauf(
      0.1,
      (t) => {
        m.kipp.rotation.x = -0.22 + 0.22 * t;
        m.kipp.position.y = 0.55 + Math.max(0, hoch) - (Math.max(0, hoch) + 1.25) * t;
      },
      KURVE.rein,
    );
    r.klang.rausch({ dauer: 0.09, staerke: 0.35, von: 3200 });
    r.klang.klack();
    // zwei Hälften: links bleibt, rechts läuft in den Abfluss
    const halb = neuerSchleim(s.art, a);
    for (const e of halb.gruppe.children.slice(1)) e.visible = false;
    halb.gruppe.position.set(x + (seit * a) / 4, s.gruppe.position.y, zz);
    halb.gruppe.scale.x = s.gruppe.scale.x = 0.5;
    s.gruppe.position.x = x - (seit * a) / 4;
    await w.lauf(0.18, (t) => {
      halb.gruppe.position.x = x + seit * (a / 4 + 0.35 * t);
      s.gruppe.position.x = x - seit * (a / 4 + 0.35 * t);
    });
    r.klang.rausch({ dauer: 0.7, staerke: 0.14, von: 700, bis: 200, art: "lowpass" });
    await w.lauf(0.5, (t) => {
      halb.gruppe.scale.y = Math.max(0.02, 1 - t);
      halb.durchsicht(1 - 0.6 * t);
      m.kipp.position.y = -0.7 + 1.25 * t + Math.max(0, hoch) * Math.sin(t * Math.PI);
      m.arm.rotation.y = (Math.PI / 2) * Math.max(0, t * 2 - 1);
      m.arm.position.x = (-INNEN / 2 + 0.3) * Math.max(0, t * 2 - 1);
    });
    loesche(halb);
    await w.lauf(0.26, (t) => {
      s.gruppe.scale.x = 0.5 + 0.5 * t;
      s.setze(a + (z - a) * t);
      s.gruppe.position.x = x - seit * (a / 4 + 0.35) * (1 - t);
    });
    s.wabbel = 1;
    s.zeigeMund("froh");
    leere(i, true);
  }
  async function raste(i) {
    const { k, modell } = platten[i],
      s = schleime.get(k),
      y = s?.gruppe.position.y ?? 0;
    r.klang.klack();
    await w.lauf(0.14, (t) => {
      modell.gruppe.position.y = -0.2 * t;
      if (s) s.gruppe.position.y = y - 0.2 * t;
    });
    modell.an(true);
    tor.lampe(i, true);
    if (s) s.wabbel = 0.5;
    r.klang.glocke(660);
  }
  async function oeffneTor() {
    r.klang.rausch({ dauer: 0.6, staerke: 0.16, von: 260, bis: 420, art: "lowpass" });
    await w.lauf(0.5, (k) => (tor.tor.position.y = -1.95 * k));
  }
  async function hinaus(von) {
    await bewege(von, -1, { dauer: 0.6 });
    const s = schleime.get(-1),
      [x, z] = mitte(-1);
    w.funken([x, 2, z], [0xffe08a, 0xf6d8e6, 0x7fe3a8, 0xffffff], { n: 46, tempo: 8, dauer: 1.3, groesse: 0.42 });
    for (let i = 0; i < 2; i++) {
      s.platt = 1;
      await w.lauf(0.1, (k) => (s.platt = 1 - 0.18 * k));
      await w.lauf(
        0.36,
        (k) => ((s.gruppe.position.y = -0.13 + 2.2 * 4 * k * (1 - k) * (i ? 0.6 : 1)), (s.platt = 0.82 + 0.3 * Math.min(1, k * 3) - 0.12 * k)),
        KURVE.gerade,
      );
      s.gruppe.position.y = -0.13;
      s.platt = 1;
      s.wabbel = 1.1;
      r.klang.ton(260, { dauer: 0.12, staerke: 0.12, bis: 180 });
    }
  }
  /** Zug zurücknehmen: dasselbe rückwärts, ohne Umwege. Bei Verschmolzenen löst sich einer wieder heraus */
  async function zurueck(e, st) {
    const alt = schleime.get(e.nach),
      p = mitte(e.nach),
      q = mitte(e.von);
    if (alt) loesche(alt);
    schleime.delete(e.nach);
    platten.forEach((x, i) => x.modell.an(!!(st.an & (1 << i))));
    lab.platten.forEach((_, i) => tor.lampe(i, !!(st.an & (1 << i))));
    geraete.forEach((_, i) => leere(i, !!(st.leer & (1 << i))));
    const auf = st.an === (1 << lab.platten.length) - 1;
    tor.offen(auf);
    if (e.dazu) setzeSchleim(e.nach, e.dazu, st.farbe[e.nach]).wabbel = 0.8;
    const s = setzeSchleim(e.von, e.a, st.farbe[e.von]),
      y1 = s.gruppe.position.y,
      y0 = e.nach < 0 ? -0.13 : plattenhoehe(e.nach);
    r.klang.rausch({ dauer: 0.2, staerke: 0.06, von: 1100, bis: 500, art: "lowpass" });
    await w.lauf(0.26, (k) => s.gruppe.position.set(p[0] + (q[0] - p[0]) * k, y0 + (y1 - y0) * k, p[1] + (q[1] - p[1]) * k));
    s.wabbel = 0.6;
  }
  /** Der Roboter fährt vor, alle Schleime erstarren */
  async function alarm() {
    robo.wach(3, true);
    for (const s of schleime.values()) (s.zeigeMund("staunt"), (s.wabbel = 0.6));
    const y = robo.koerper.position.y;
    for (let i = 0; i < 2; i++) {
      r.klang.ton(740, { dauer: 0.22, staerke: 0.12, art: "square", bis: 560 });
      await w.lauf(0.3, (k) => {
        robo.koerper.position.y = y + 0.8 * Math.sin(k * Math.PI);
        w.himmelslicht.color.setHSL(0.02, 0.9 * Math.sin(k * Math.PI), 0.75);
      });
    }
    w.himmelslicht.color.set(0xe4f1ff);
    robo.koerper.position.y = y;
  }

  // ---------- Bild für Bild ----------
  w.jeBild((dt, t) => {
    for (const s of alle) s.jeBild(dt, t);
    robo?.jeBild(dt, t);
    zeitwinken += dt;
    const hell = w.ruhig ? 0.85 : 0.78 + 0.18 * Math.sin(zeitwinken * 4);
    boeden.forEach((m, k) => {
      const an = winkt.has(k);
      m.color.lerpColors(HELL, WINK, an ? hell : 0);
      m.emissive.copy(m.color);
      m.emissiveIntensity = an ? 0.3 + 0.2 * hell : 0.3;
    });
  });
  r.beiMass(() => {
    if (!lab || !haus) return;
    if (passtHoch() !== hochkant) wechsel?.();
  });

  return {
    w,
    baue,
    stelle,
    beiDrehung: (tu) => (wechsel = tu),
    bewege,
    verschmelze,
    stecke,
    pumpe,
    schneide,
    raste,
    oeffneTor,
    hinaus,
    zurueck,
    alarm,
    robo: () => robo,
    winke(liste) {
      winkt = new Set(liste);
      zeitwinken = 0;
    },
    waehle(k) {
      for (const [n, s] of schleime) if (n === k) ((s.wabbel = 0.8), (s.blick = [0, 0]));
    },
    neige(k, dx, dz) {
      const s = schleime.get(k);
      if (s) s.kippe = [dx, dz];
    },
    ruhe() {
      w.himmelslicht.color.set(0xe4f1ff);
    },
    /** Kammer unter dem Zeiger, -1 = Wiese hinter dem Tor, null = daneben. Der Schleim zählt überall dort, wo er zu sehen ist */
    kammerBei(e) {
      const st = w.strahl(e).ray;
      let nah = null;
      for (const [k, s] of schleime) {
        const g = s.gruppe.position,
          a = Math.max(s.seite, 3) / 2,
          kasten = new THREE.Box3(new THREE.Vector3(g.x - a, 0, g.z - a), new THREE.Vector3(g.x + a, hoehe(s.seite), g.z + a)),
          p = st.intersectBox(kasten, new THREE.Vector3());
        if (p && (!nah || p.distanceTo(st.origin) < nah.d)) nah = { k, d: p.distanceTo(st.origin) };
      }
      if (nah) return nah.k;
      const p = w.aufEbene(e, 0);
      if (!p) return null;
      for (const k of [...lab.ort.keys(), -1]) {
        const [x, z] = mitte(k);
        if (Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) <= RASTER / 2) return k;
      }
      return null;
    },
    /** Bildschirmweg in eine der vier Richtungen: Kammer daneben oder null */
    daneben(k, dx, dy, ziele) {
      const waag = Math.abs(dx) > Math.abs(dy),
        d = waag ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      return ziele.find((z) => richtung(k, z).join() === d.join()) ?? null;
    },
    richtung,
    /** Punkte für Schilder, in Pixeln */
    punkte: {
      schleim(k) {
        const s = schleime.get(k);
        if (!s) return null;
        const g = s.gruppe.position,
          h = hoehe(s.seite) * s.platt;
        return w.schirm([g.x + s.kippe[0] * h, g.y + h * 1.06, g.z + s.kippe[1] * h + s.seite * (s.seite < 4 ? 0.3 : s.seite < 4.6 ? 0.26 : 0.2)]);
      },
      /** Vorderkante eines Schleims: { x, y, b } */
      kante(k) {
        const s = schleime.get(k);
        if (!s) return null;
        const g = s.gruppe.position,
          a = w.schirm([g.x - s.seite / 2, g.y, g.z + s.seite / 2]),
          b = w.schirm([g.x + s.seite / 2, g.y, g.z + s.seite / 2]);
        // drunter: Ist unter dem Schleim noch Platz für ein Schild, bevor die Wand kommt?
        return { x: a.x, y: a.y, b: b.x - a.x, drunter: w.schirm([g.x, 0, g.z + INNEN / 2]).y - a.y };
      },
      spalt(nr) {
        const s = lab.spalten[nr] ?? { a: lab.aus.k, b: -1 },
          p = mitte(s.a),
          q = mitte(s.b);
        return w.schirm([(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2]);
      },
      schild(k) {
        const [x, z] = mitte(k),
          art = lab.geraete.find((g) => g.k === k)?.art,
          s = schildwand(k); // neben der Pumpe, im Bild unter dem Hebel des Messers
        return w.schirm([x + (art === "pumpe" ? 0.9 * -s : 0), HOCH, z + (s * (INNEN + WAND)) / 2 + (art === "messer" ? (s > 0 ? 0.95 : 0.6) : 0)]);
      },
      kammer(k) {
        const [x, z] = mitte(k),
          a = w.schirm([x - INNEN / 2, 0, z - INNEN / 2]),
          b = w.schirm([x + INNEN / 2, 0, z + INNEN / 2]);
        return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
      },
      /** Platz für den Ring um eine Kammer oder die Platte darin, ohne die Schilder ringsum anzuschneiden */
      ring(k, nurPlatte) {
        const q = this.kammer(k),
          p = nurPlatte && lab.platten.find((x) => x.k === k),
          rand = p ? (q.b * (1 - (p.weite + 0.6) / INNEN)) / 2 : 9,
          hoch = p ? (rand * q.h) / q.b : rand;
        return { x: q.x + rand, y: q.y + hoch, b: q.b - 2 * rand, h: q.h - 2 * hoch };
      },
      robo() {
        const [x, z] = feld(lab.robo),
          a = w.schirm([x - 3.6, 7.2, z]),
          b = w.schirm([x + 3.6, 0, z + 2.6]);
        return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
      },
    },
    /** Pixel je cm in der Mitte des Labors */
    massstab: () => w.massstab([0, 0, 0]),
    schleim: (k) => schleime.get(k),
    beende() {
      raeume();
      bild.dispose();
      w.beende();
    },
  };
}
