// Hafen am Abend: Schiff mit offenem Laderaum, Kran, Kai. Kennt keine Regeln.
import * as THREE from "three";
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { Bau } from "../../spielwerk/bau.js";
import { moewe, walross } from "./figuren.js";
import { FARBEN, folienrolle, kai, klar, kran, laderaum, LUFT, paket, schiff, wasser } from "./modelle.js";

const SCHWEBE = 1.05; // Abstand zwischen Bordwand und Paket am Kran
const WASSER = -1.15;
const ROT = 0xe0342b;

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x3b3a5e,
    umgebung: 0.34,
    oeffnung: 24,
    schatten: 13,
    nebel: { farbe: 0x4a4668, von: 40, bis: 78 },
    sonne: { farbe: 0xffe3b4, staerke: 2.7, ort: [7, 17, 9] },
    licht: { oben: 0xc9d0f5, unten: 0x5b4a63, staerke: 1.25 },
  });
  w.sonne.shadow.radius = 3;
  const hafen = kai(),
    see = wasser(),
    k = kran(),
    rolle = folienrolle(),
    kapitaen = walross(),
    moewen = [moewe(), moewe(), moewe()];
  const rumpf = new THREE.Group(),
    last = new THREE.Group(),
    feld = new THREE.Group(),
    kaiLast = new THREE.Group(),
    fehl = new THREE.Group();
  see.netz.position.y = WASSER;
  w.szene.add(hafen, see.netz, k.gruppe, k.geschirr, rolle.gruppe, rumpf, last, kaiLast);
  moewen.forEach((m) => w.szene.add(m.gruppe));
  kapitaen.gruppe.scale.setScalar(1.12);

  let raum = { l: 4, b: 3, h: 3 },
    bau = null, // Modell des Schiffs mit den Stellen für Figuren
    wände = [],
    kisten = [], // Pakete im Laderaum: { g, k }
    haengt = null, // Paket am Kran: { g, f, farbe, v }
    ziel = [0, 0], // Mitte des Pakets am Kran
    seil = 0, // so weit ist es abgelassen
    frei = 0, // Paket folgt dem Ziel (0) oder wird geführt (1)
    tiefgang = 0,
    tief = 0,
    schatten = null, // Umriss auf dem Boden
    blick = { az: 0.5, el: 0.5, plan: false },
    hoeheAmKran = 2,
    masse = true,
    luft = 0, // Pixel, die oben für die Erklärkarte frei bleiben
    lauf = 0;
  const schilder = r.$("schilder"),
    zettel = new Map();

  // ---------- Schilder ----------
  function schild(name, html, klasse, wo) {
    let z = zettel.get(name);
    if (!z) {
      z = { e: document.createElement("div"), alt: "" };
      schilder.append(z.e);
      zettel.set(name, z);
    }
    z.e.className = "schild " + klasse;
    if (z.html !== html) z.e.innerHTML = z.html = html;
    z.wo = wo;
  }
  function schildWeg(anfang) {
    for (const [n, z] of zettel) if (n.startsWith(anfang)) (z.e.remove(), zettel.delete(n));
  }
  function schilderLegen() {
    for (const z of zettel.values()) {
      const p = z.wo?.();
      if (!p) {
        if (z.alt !== "weg") ((z.e.style.visibility = "hidden"), (z.alt = "weg"));
        continue;
      }
      const q = w.schirm(p),
        t = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
      if (t !== z.alt) ((z.e.style.transform = t), (z.e.style.visibility = "visible"), (z.alt = t));
    }
  }
  const imSchiff = (x, y, z) => [x + rumpf.position.x, y + rumpf.position.y, z];
  const seite = () => (blick.az >= 0 ? 1 : -1);

  // ---------- Aufbau ----------
  function neuesSchiff(neu, { folie = false } = {}) {
    lauf++;
    raum = neu;
    for (const g of [...rumpf.children]) if (g !== kapitaen.gruppe) w.entsorge(g);
    for (const g of [...kaiLast.children]) w.entsorge(g);
    fehl.clear();
    kisten = [];
    paketWeg();
    schildWeg("");
    schatten = null;
    feld.clear();
    bau = schiff(raum);
    const lr = laderaum(raum);
    wände = lr.waende;
    rumpf.add(bau.netz, lr.gruppe, feld, fehl, kapitaen.gruppe);
    kapitaen.gruppe.position.set(...bau.kapitaen);
    kapitaen.gruppe.rotation.y = 0.55;
    rumpf.position.set(0, 0, 0);
    tief = tiefgang = 0;
    const kante = -raum.b / 2 - 1.75;
    hafen.position.set(0, -0.12, kante);
    k.gruppe.position.z = kante;
    k.gruppe.position.y = -0.12;
    kaiLast.position.set(raum.l / 2 - 1.4, -0.1, kante - 1.5);
    rolle.gruppe.visible = folie;
    rolle.gruppe.position.set(-raum.l / 2 - 1.9, 0.75, kante - 1.6);
    [
      [bau.bug[0], bau.bug[1], 0],
      [-raum.l / 2 - 3.4, 0.44, 0.4],
      [6.6, 0.46, kante - 0.5],
    ].forEach((o, i) => {
      const m = moewen[i];
      m.flieg(false);
      m.sitz = i < 2 ? "schiff" : "kai";
      m.ort = o;
      m.gruppe.position.set(...o);
      m.gruppe.rotation.y = [-0.7, 0.9, -0.3][i];
    });
    for (let y = 0; y <= raum.h; y++)
      schild(
        "hoehe" + y,
        y === raum.h ? `${y} m` : `${y}`,
        "marke hoch",
        () => !blick.plan && masse && imSchiff((-seite() * raum.l) / 2 - seite() * 0.2, y, raum.b / 2 + 0.1),
      );
    schild("laenge", `${raum.l} m`, "marke lang", () => masse && imSchiff(0, 0, raum.b / 2 + 0.52));
    schild("breite", `${raum.b} m`, "marke breit", () => masse && imSchiff(seite() * (raum.l / 2 + 0.5), 0, 0));
    zeigeAlles();
  }
  /** Kamera: Laderaum und Platz für das Paket am Kran */
  function zeigeAlles(dauer = 0) {
    const f = r.frei(),
      schmal = f.b < 520,
      { l, b, h } = raum;
    let v;
    if (blick.plan)
      v = { min: [-l / 2 - 0.7, 0, -b / 2 - 0.4], max: [l / 2 + 0.7, h, b / 2 + 0.7], richtung: [0, Math.sin(1.42), Math.cos(1.42)], rand: 12 };
    else {
      const c = Math.cos(blick.el),
        oben = h + SCHWEBE + Math.max(2, Math.min(3, hoeheAmKran)) + 0.35;
      v = {
        min: [-l / 2 - (schmal ? 0.35 : 2.3), -0.75, -b / 2],
        max: [l / 2 + (schmal ? 0.1 : 0.7), oben, b / 2 + 0.2],
        richtung: [Math.sin(blick.az) * c, Math.sin(blick.el), Math.cos(blick.az) * c],
        rand: schmal ? 4 : 10,
      };
    }
    for (const wa of wände) {
      const offen = blick.plan ? false : wa.n[0] * Math.sin(blick.az) + wa.n[1] * Math.cos(blick.az) > 0.02;
      wa.netz.visible = !offen;
      wa.glas.visible = offen;
    }
    v.rand = [v.rand + luft, v.rand, v.rand, v.rand];
    return w.zeige(v, dauer);
  }

  // ---------- Paket am Kran ----------
  const oben = () => raum.h + SCHWEBE;
  function paketWeg() {
    if (haengt) w.entsorge(haengt.g);
    haengt = null;
    schildWeg("kante");
  }
  /** f.h = null: keine ganze Höhe, dann hängt nur der Bodenrahmen am Kran */
  function haenge(f, farbe, v, x, z, gleich = false) {
    paketWeg();
    let g;
    if (f.h) g = paket(f, FARBEN[farbe], v);
    else {
      const b = new Bau(),
        d = 0.09;
      for (const s of [-1, 1])
        b.kasten(f.l, d, d, FARBEN[farbe], { p: [0, d / 2, s * (f.b / 2 - d / 2)] }).kasten(d, d, f.b, FARBEN[farbe], {
          p: [s * (f.l / 2 - d / 2), d / 2, 0],
        });
      for (let i = 1; i < f.l; i++) b.kasten(0.05, 0.05, f.b, FARBEN[farbe], { p: [i - f.l / 2, 0.05, 0] });
      for (let i = 1; i < f.b; i++) b.kasten(f.l, 0.05, 0.05, FARBEN[farbe], { p: [0, 0.05, i - f.b / 2] });
      g = b.netz();
    }
    w.szene.add(g);
    haengt = { g, f, farbe, v };
    ziel = [x + f.l / 2 - raum.l / 2, z + f.b / 2 - raum.b / 2];
    seil = frei = 0;
    if (gleich) g.position.set(ziel[0], oben(), ziel[1]);
    else g.position.set(k.geschirr.position.x, oben(), k.geschirr.position.z);
    const H = f.h ?? 0.1,
      neu = Math.max(2, Math.min(3, H));
    if (neu !== hoeheAmKran && !blick.plan) ((hoeheAmKran = neu), void zeigeAlles(0.35));
    const p = (dx, dy, dz) => () => !blick.plan && !frei && r.frei().b >= 520 && [g.position.x + dx * seite(), g.position.y + dy, g.position.z + dz];
    schild("kante-l", `${f.l} m`, "kante lang", p(0, -0.16, f.b / 2 + 0.1));
    schild("kante-b", `${f.b} m`, "kante breit", p(f.l / 2 + 0.22, -0.1, 0));
    if (f.h) schild("kante-h", `${f.h} m`, "kante hoch", p(-f.l / 2 - 0.18, f.h / 2, f.b / 2));
  }
  const haengeUm = (x, z) => haengt && (ziel = [x + haengt.f.l / 2 - raum.l / 2, z + haengt.f.b / 2 - raum.b / 2]);
  /** Umriss auf dem, was darunter liegt. felder: [[x, z, y]], geist: { f, x, z, y } oder null */
  const hell = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    durch = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false, depthTest: false }),
    faden = new THREE.LineDashedMaterial({ color: 0xfff1c0, dashSize: 0.14, gapSize: 0.12, transparent: true, opacity: 0.85 }),
    geistStoff = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }),
    geistRand = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  function umriss(felder, f, x, z, geist) {
    if (schatten) (schatten.traverse((d) => d.geometry?.dispose()), schatten.removeFromParent());
    schatten = new THREE.Group();
    for (const m of [hell, durch, geistStoff]) m.color.set(FARBEN[haengt?.farbe ?? 0]);
    const p = [],
      q = (a, y, c) => p.push(a, y, c);
    for (const [cx, cz, y] of felder) {
      const a = cx - raum.l / 2 + 0.05,
        b = cz - raum.b / 2 + 0.05,
        s = 0.9,
        Y = y + 0.045;
      q(a, Y, b);
      q(a, Y, b + s);
      q(a + s, Y, b + s);
      q(a, Y, b);
      q(a + s, Y, b + s);
      q(a + s, Y, b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const eins = new THREE.Mesh(geo, hell),
      zwei = new THREE.Mesh(geo, durch);
    zwei.renderOrder = 6;
    schatten.add(eins, zwei);
    const linien = [],
      hoch = (cx, cz) => felder.find((e) => e[0] === cx && e[1] === cz)[2];
    for (const [ex, ez] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const X = x + ex * f.l - raum.l / 2,
        Z = z + ez * f.b - raum.b / 2;
      linien.push(X, oben() - tiefgang, Z, X, hoch(x + (ex ? f.l - 1 : 0), z + (ez ? f.b - 1 : 0)) + 0.04, Z);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(linien, 3));
    const l = new THREE.LineSegments(lg, faden);
    l.computeLineDistances();
    l.visible = !blick.plan;
    schatten.userData.faden = l;
    schatten.add(l);
    if (geist && f.h && !blick.plan) {
      const kg = new THREE.BoxGeometry(f.l - LUFT, f.h, f.b - LUFT),
        m = new THREE.Mesh(kg, geistStoff),
        e = new THREE.LineSegments(new THREE.EdgesGeometry(kg), geistRand);
      m.position.set(x + f.l / 2 - raum.l / 2, geist.y + f.h / 2 + 0.05, z + f.b / 2 - raum.b / 2);
      e.position.copy(m.position);
      m.renderOrder = 4;
      schatten.add(m, e);
    }
    rumpf.add(schatten);
  }
  const umrissWeg = () => {
    if (schatten) (schatten.traverse((d) => d.geometry?.dispose()), schatten.removeFromParent());
    schatten = null;
  };

  // ---------- Bewegungen ----------
  const folienhaut = () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xc4ecf6,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
      clearcoat: 1,
    });
  async function wickle() {
    const { g, f } = haengt,
      haut = new THREE.Mesh(new THREE.BoxGeometry(f.l + 0.03, 1, f.b + 0.03), folienhaut());
    haut.renderOrder = 3;
    g.add(haut);
    r.klang.rausch({ dauer: 0.5, staerke: 0.12, von: 2600, bis: 5200, art: "highpass" });
    await w.lauf(0.5, (t) => {
      haut.scale.y = Math.max(0.01, f.h * t);
      haut.position.y = (f.h * t) / 2 + 0.01;
      g.rotation.y = Math.sin(t * Math.PI) * 0.12;
      rolle.rolle.rotation.x = t * 9;
    });
    g.rotation.y = 0;
    g.userData.stoffe.push(Object.assign(haut.material, { polygonOffset: true }));
  }
  /** lässt das Paket auf die Höhe y im Laderaum sinken */
  async function senke(y) {
    const g = haengt.g,
      von = oben(),
      bis = () => y + rumpf.position.y;
    frei = 1;
    g.position.set(ziel[0], von, ziel[1]);
    r.klang.rausch({ dauer: 0.35, staerke: 0.1, von: 500, bis: 260 });
    await w.lauf(0.28 + (von - y) * 0.055, (t) => (g.position.y = von + (bis() - von) * t), KURVE.rein);
  }
  /** hebt das eben abgelegte Paket wieder an den Kran */
  async function hebe(y) {
    const g = haengt.g;
    frei = 1;
    r.klang.rausch({ dauer: 0.35, staerke: 0.1, von: 260, bis: 600 });
    await w.lauf(0.4, (t) => g.position.set(ziel[0], y + (oben() - y) * t, ziel[1]));
    if (haengt?.g === g) frei = 0;
  }
  /** Paket am Kran steht jetzt fest im Laderaum */
  function stelle(kiste) {
    const g = haengt.g;
    r.klang.wumms();
    kisteHin(g, kiste);
    haengt = null;
    schildWeg("kante");
    const m = [kiste.x + kiste.l / 2 - raum.l / 2, kiste.y + 0.1 + rumpf.position.y, kiste.z + kiste.b / 2 - raum.b / 2];
    if (!w.ruhig) {
      void w.funken(m, [0xf6ead2, 0xdac9a8], { n: 16, tempo: 2.2, dauer: 0.6, groesse: 0.09, hoch: 0.2 });
      void w
        .lauf(0.5, (t) => (rumpf.rotation.z = Math.sin(t * Math.PI * 3) * 0.012 * (1 - t) * (m[0] > 0 ? -1 : 1)), KURVE.gerade)
        .then(() => (rumpf.rotation.z = 0));
      moewen.forEach(
        (v) => v.sitz === "schiff" && void w.fahre(v.gruppe, { ort: [v.ort[0], v.ort[1] + rumpf.position.y, v.ort[2]], bogen: 0.3 }, 0.35),
      );
    }
  }
  function kisteHin(g, q) {
    g.position.set(q.x + q.l / 2 - raum.l / 2, q.y, q.z + q.b / 2 - raum.b / 2);
    g.rotation.set(0, 0, 0);
    rumpf.add(g);
    kisten.push({ g, k: q });
  }
  /** ohne Bewegung: Laderaum in diesem Stand zeigen */
  function setze(liste, amKai) {
    for (const q of kisten) w.entsorge(q.g);
    for (const g of [...kaiLast.children]) w.entsorge(g);
    kisten = [];
    for (const q of liste) kisteHin(paket(q, FARBEN[q.farbe], q.v), q);
    for (const q of amKai) kaiHin(paket(q, FARBEN[q.farbe], q.v), q);
  }
  function kaiOrt(f) {
    // Berg am Kai: zwei Reihen, dann obendrauf
    const n = kaiLast.children.length;
    let y = 0;
    for (const c of kaiLast.children) if (c.userData.platz === n % 2) y = Math.max(y, c.position.y + c.userData.h);
    return [f.l / 2 + (n % 2) * 2.4, y, (n % 2) * -0.4];
  }
  function kaiHin(g, f) {
    const o = kaiOrt(f),
      n = kaiLast.children.length;
    g.position.set(...o);
    g.rotation.y = [0.12, -0.2, 0.3][n % 3];
    g.userData.h = f.h;
    g.userData.platz = n % 2;
    kaiLast.add(g);
  }
  /** Teil über der Bordwand rot zeigen */
  function ragt(f, y, ueber) {
    const g = haengt.g,
      m = new THREE.Mesh(
        new THREE.BoxGeometry(f.l + 0.02, Math.min(ueber, f.h) + 0.01, f.b + 0.02),
        new THREE.MeshBasicMaterial({ color: ROT, transparent: true, opacity: 0.6, depthWrite: false }),
      );
    m.position.y = f.h - Math.min(ueber, f.h) / 2 + 0.01;
    m.name = "rot";
    g.add(m);
    schild("ragt", `${ueber} m zu hoch`, "rot", () => [g.position.x, g.position.y + f.h + 0.25, g.position.z]);
  }
  async function zumKai(f) {
    const { g } = haengt,
      meine = lauf;
    frei = 1;
    schildWeg("ragt");
    const rot = g.getObjectByName("rot");
    if (rot) w.entsorge(rot);
    const o = kaiOrt(f),
      z = [o[0] + kaiLast.position.x, o[1] + kaiLast.position.y, o[2] + kaiLast.position.z];
    await w.fahre(g, { ort: [g.position.x, oben(), g.position.z] }, 0.35, KURVE.raus);
    if (meine !== lauf) return;
    await w.fahre(g, { ort: [z[0], oben(), z[2]] }, 0.5);
    if (meine !== lauf) return;
    await w.fahre(g, { ort: z }, 0.35, KURVE.rein);
    if (meine !== lauf) return;
    r.klang.klack();
    haengt = null;
    schildWeg("kante");
    kaiHin(g, f);
  }

  // ---------- Lücken ----------
  const lueckeStoff = new THREE.MeshBasicMaterial({
      color: ROT,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
      depthTest: false,
    }),
    lueckeRand = new THREE.LineBasicMaterial({ color: 0xffb3a6, transparent: true, opacity: 0.95, depthTest: false });
  /** liste: [{ zellen: [[x, y, z]], v }] */
  function zeigeLuecken(liste, mitZahl = true) {
    lueckenWeg();
    liste.forEach((q, n) => {
      const da = new Set(q.zellen.map(String)),
        p = [],
        X = raum.l / 2,
        Z = raum.b / 2;
      const kanten = [];
      for (const [x, y, z] of q.zellen)
        for (const [dx, dy, dz] of [
          [1, 0, 0],
          [-1, 0, 0],
          [0, 1, 0],
          [0, -1, 0],
          [0, 0, 1],
          [0, 0, -1],
        ]) {
          if (da.has(String([x + dx, y + dy, z + dz]))) continue;
          const m = [x + 0.5 + dx * 0.47 - X, y + 0.5 + dy * 0.47, z + 0.5 + dz * 0.47 - Z],
            u = dx ? [0, 0.5, 0] : [0.5, 0, 0],
            v = dz ? [0, 0.5, 0] : [0, 0, 0.5],
            e = [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].map(([a, b]) => m.map((c, i) => c + a * u[i] + b * v[i]));
          p.push(...e[0], ...e[1], ...e[2], ...e[0], ...e[2], ...e[3]);
          // Randlinie nur, wo die Fläche aufhört
          [
            [0, 1, v, -1],
            [1, 2, u, 1],
            [2, 3, v, 1],
            [3, 0, u, -1],
          ].forEach(([a, b, r2, s]) => {
            const nb = [x + r2[0] * 2 * s, y + r2[1] * 2 * s, z + r2[2] * 2 * s];
            if (!da.has(String(nb)) || da.has(String([nb[0] + dx, nb[1] + dy, nb[2] + dz]))) kanten.push(...e[a], ...e[b]);
          });
        }
      const g = new THREE.BufferGeometry(),
        kg = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      kg.setAttribute("position", new THREE.Float32BufferAttribute(kanten, 3));
      const m = new THREE.Mesh(g, lueckeStoff),
        l = new THREE.LineSegments(kg, lueckeRand);
      m.renderOrder = 7;
      l.renderOrder = 8;
      fehl.add(m, l);
      if (!mitZahl) return;
      const s = [0, 1, 2].map((i) => q.zellen.reduce((a, c) => a + c[i] + 0.5, 0) / q.zellen.length),
        c = q.zellen.reduce((a, b) => (Math.hypot(...b.map((t, i) => t + 0.5 - s[i])) < Math.hypot(...a.map((t, i) => t + 0.5 - s[i])) ? b : a));
      schild("luecke" + n, `${q.v} m³ leer`, "rot", () => imSchiff(c[0] + 0.5 - X, c[1] + 0.5, c[2] + 0.5 - Z));
    });
  }
  function lueckenWeg() {
    for (const c of fehl.children) c.geometry.dispose();
    fehl.clear();
    schildWeg("luecke");
  }
  const roentgen = (von, bis, dauer = 0.4) => w.lauf(dauer, (t) => kisten.forEach((q) => klar(q.g, von + (bis - von) * t)));

  // ---------- Ankunft und Abfahrt ----------
  async function ankunft() {
    rumpf.position.x = -13;
    await w.lauf(0.9, (t) => (rumpf.position.x = -13 * (1 - t)), KURVE.raus);
  }
  async function abfahrt() {
    const meine = lauf;
    masse = false;
    r.klang.ton(116, { dauer: 1.1, staerke: 0.3, art: "sawtooth" });
    r.klang.ton(146, { dauer: 1.1, staerke: 0.2, art: "sawtooth" });
    kapitaen.stimmung("froh");
    // Möwen landen auf der Ladung
    moewen.forEach((m, i) => {
      const q = kisten[(kisten.length - 1 - i * 2 + kisten.length * 3) % kisten.length].g.position;
      m.flieg(true);
      m.sitz = "ladung";
      m.ort = [q.x * 0.8 + (i - 1) * 0.7, raum.h, (i - 1) * 0.5 * Math.min(1, raum.b / 3)];
      void w
        .fahre(m.gruppe, { ort: [m.ort[0], m.ort[1] + rumpf.position.y, m.ort[2]], bogen: 1.2 }, 0.9, KURVE.sanft, 0.15 * i)
        .then(() => m.flieg(false));
    });
    if (!w.ruhig) void w.funken([0, raum.h + 0.5, 0], FARBEN, { n: 90, tempo: 6, dauer: 1.8, groesse: 0.17 });
    for (let i = 0; i < 5; i++) void rauch(0.25 * i);
    await w.warte(1.5);
    if (meine !== lauf) return;
    void w.lauf(
      9,
      (t) => {
        if (meine === lauf) rumpf.position.x = 17 * t;
      },
      KURVE.sanft,
    );
  }
  async function rauch(nach) {
    const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 14, 10),
        new THREE.MeshBasicMaterial({ color: 0xf2ecf7, transparent: true, opacity: 0.7, depthWrite: false }),
      ),
      s = bau.schlot;
    m.visible = false;
    w.szene.add(m);
    await w.lauf(
      1.3,
      (t) => {
        m.visible = true;
        m.position.set(s[0] + rumpf.position.x - t * 0.7, s[1] + t * 1.7, s[2]);
        m.scale.setScalar(0.6 + t * 1.6);
        m.material.opacity = 0.7 * (1 - t);
      },
      KURVE.raus,
      nach,
    );
    w.entsorge(m);
  }

  w.jeBild((dt, zeit) => {
    see.jeBild(zeit);
    tief += (tiefgang - tief) * Math.min(1, dt * 4);
    rumpf.position.y = -tief + (w.ruhig ? 0 : Math.sin(zeit * 0.9) * 0.012);
    if (haengt && !frei) {
      const n = Math.min(1, dt * 13),
        p = haengt.g.position;
      p.x += (ziel[0] - p.x) * n;
      p.z += (ziel[1] - p.z) * n;
      p.y = oben();
      haengt.g.rotation.z = Math.max(-0.12, Math.min(0.12, (ziel[0] - p.x) * 0.12));
      haengt.g.rotation.x = Math.max(-0.12, Math.min(0.12, -(ziel[1] - p.z) * 0.12));
    }
    // Geschirr sitzt auf dem Paket, sonst wartet es oben
    const o = k.geschirr.position;
    if (haengt) o.set(haengt.g.position.x, haengt.g.position.y + (haengt.f.h ?? 0.1), haengt.g.position.z);
    else o.y += (raum.h + SCHWEBE + 2.4 - o.y) * Math.min(1, dt * 6);
    for (const s of k.seile) ((s.scale.y = Math.max(0.1, k.hoch - o.y)), (s.position.y = s.scale.y / 2 + 0.2));
    k.gruppe.position.x = o.x;
    k.geschirr.visible = k.gruppe.visible = !blick.plan;
    if (haengt) haengt.g.visible = !blick.plan || !!frei;
    kapitaen.schau((o.x + raum.l / 2 + 2) / 7, haengt && !frei ? 0.8 : 0);
    kapitaen.jeBild(dt, zeit);
    for (const m of moewen) {
      if (m.sitz === "ladung" && Math.abs(rumpf.position.x) > 0.01) m.gruppe.position.x = m.ort[0] + rumpf.position.x;
      else if (m.sitz === "schiff") m.gruppe.position.x = m.ort[0] + rumpf.position.x;
      m.jeBild(dt, zeit);
    }
    w.kamera.updateMatrixWorld();
    schilderLegen();
  });

  const treffer = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ visible: false }));
  w.szene.add(treffer);
  return {
    w,
    moewen,
    kapitaen,
    FARBEN,
    neuesSchiff,
    zeigeAlles,
    haenge,
    haengeUm,
    umriss,
    umrissWeg,
    wickle,
    senke,
    hebe,
    stelle,
    setze,
    ragt,
    zumKai,
    zeigeLuecken,
    lueckenWeg,
    roentgen,
    ankunft,
    abfahrt,
    schild,
    schildWeg,
    folie: (anteil) => rolle.setze(Math.max(0, anteil)),
    /** Anteil der Ladung: das Schiff sinkt tiefer */
    laden: (anteil) => (tiefgang = anteil * 0.42),
    masse: (ja) => (masse = ja),
    /** oben so viele Pixel frei halten */
    luft(px) {
      if (px === luft) return;
      luft = px;
      void zeigeAlles(0.4);
    },
    /** Blick drehen: a im Bogenmaß dazu */
    dreh(a, hoch = 0) {
      blick.az = Math.max(-0.4, Math.min(1.1, blick.az + a));
      blick.el = Math.max(0.3, Math.min(0.95, blick.el + hoch));
      void zeigeAlles();
    },
    plan(ja) {
      blick.plan = ja;
      if (schatten) schatten.userData.faden.visible = !ja;
      void zeigeAlles(0);
    },
    istPlan: () => blick.plan,
    /** Höhen der Stapel von oben: [[x, z, y]] in Laderaumkoordinaten */
    hoehenzahlen(liste) {
      schildWeg("oben");
      liste.forEach(([x, z, y], i) => schild("oben" + i, `${y}`, "obenauf", () => blick.plan && imSchiff(x - raum.l / 2, y, z - raum.b / 2)));
    },
    /** Laderaum auf dem Schirm, für den Ring der Einführung */
    feldRechteck() {
      const q = [];
      for (const x of [-1, 1])
        for (const y of [0, raum.h]) for (const z of [-1, 1]) q.push(w.schirm(imSchiff((x * raum.l) / 2, y, (z * raum.b) / 2)));
      const [x0, y0] = ["x", "y"].map((a) => Math.min(...q.map((e) => e[a]))),
        [x1, y1] = ["x", "y"].map((a) => Math.max(...q.map((e) => e[a])));
      return { x: x0, y: y0, b: x1 - x0, h: y1 - y0 };
    },
    /** Quader im Laderaum { l, b, h, x, z, y } von vorn gesehen, für den Ring um den gemeinten Platz */
    platzRechteck(k) {
      const q = [];
      for (const x of [k.x, k.x + k.l])
        for (const y of [k.y, k.y + k.h]) for (const z of [k.z, k.z + k.b]) q.push(w.schirm(imSchiff(x - raum.l / 2, y, z - raum.b / 2)));
      const [x0, y0] = ["x", "y"].map((a) => Math.min(...q.map((e) => e[a]))),
        [x1, y1] = ["x", "y"].map((a) => Math.max(...q.map((e) => e[a])));
      return { x: x0, y: y0, b: x1 - x0, h: y1 - y0 };
    },
    /** Was liegt unter dem Zeiger? { x, z } im Laderaum (auch Kommazahlen) oder null. ebene: Höhe zum Weiterziehen */
    unter(e) {
      treffer.scale.set(raum.l, raum.h, raum.b);
      treffer.position.set(0, raum.h / 2, 0);
      treffer.updateMatrixWorld();
      const amKran = haengt && !blick.plan ? w.treffer(e, [haengt.g]) : null;
      const netze = [...kisten.map((q) => q.g), treffer],
        t = amKran ?? w.treffer(e, netze);
      if (!t) return null;
      // Strahl bis zur ersten Oberseite verfolgen: Boden oder Paket
      let ort = t.punkt;
      if (!amKran) {
        const kk = w.treffer(
          e,
          kisten.map((q) => q.g),
        );
        ort = kk ? kk.punkt : (w.aufEbene(e, rumpf.position.y) ?? t.punkt);
      }
      return { x: ort.x + raum.l / 2, z: ort.z + raum.b / 2, ebene: ort.y, amKran: !!amKran };
    },
    ziehe(e, ebene) {
      const p = w.aufEbene(e, ebene);
      return p && { x: p.x + raum.l / 2, z: p.z + raum.b / 2 };
    },
    beende: w.beende,
  };
}
