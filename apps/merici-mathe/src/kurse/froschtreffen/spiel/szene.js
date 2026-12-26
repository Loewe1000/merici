// Der Weg mit seinen Feldern, Kängurus, Emu, Beeren und Bögen (three.js). Kennt keine Regeln: bekommt Felder und Sprünge genannt.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { KURVE, leinwand } from "../../spielwerk/welt.js";
import { FARBE, baueEmu, baueKaenguru } from "./figuren.js";
import { baueLand } from "./land.js";

const BAHN = 1.62, // Abstand der Bahnen
  VORN = 0.95,
  HOCH = 1.18, // Dicke der Platten
  HELL = ["#f6e4c3", "#e9cfa1"],
  klemme = (x, a, b) => Math.max(a, Math.min(b, x));

export function baueSzene(r, w) {
  const { szene } = w,
    land = baueLand(w),
    ding = new THREE.Group(), // Weg, Bögen, Spuren: hochkant in die Tiefe gezogen
    leute = new THREE.Group(), // Figuren und Beeren: nie verzerrt
    schilder = r.$("schilder");
  szene.add(ding, leute);
  let lage = null,
    figuren = [],
    beeren = new Map(),
    boegen = [],
    marken = [],
    zeichen = [], // HTML am Ort: { e, ort }
    gross = 1,
    mitte = 0, // Mitte des Ausschnitts
    breite = 10, // Felder im Ausschnitt
    ganz = true,
    dehn = 1, // so viel tiefer sind die Bahnen hochkant
    folgt = null,
    zuege = [];

  // Bewegungen auf eigener Uhr: stopp() räumt sie ab, ohne den Himmel anzuhalten
  const zug = (dauer, tu, kurve = KURVE.sanft, nach = 0) =>
    new Promise((fertig) => {
      if (dauer + nach <= 0) return tu(1), fertig();
      zuege.push({ t: -nach, dauer, tu, kurve, fertig });
    });

  // ---------- Kamera ----------
  function blick() {
    if (!lage) return;
    const f = r.frei(),
      hoch = f.h > f.b * 0.85,
      px = f.b / (lage.ende + 2.6),
      tablet = f.b >= 640,
      mind = !tablet ? 24.5 : hoch ? 34 : 20;
    dehne(hoch ? (tablet ? 2 : 1.2) : 1);
    ganz = px >= mind;
    breite = ganz ? lage.ende + 2.6 : f.b / mind;
    const halb = breite / 2;
    mitte = ganz ? lage.ende / 2 : klemme(mitte, halb - 1.3, lage.ende + 1.3 - halb);
    const p = f.b / breite;
    gross = klemme(Math.min(!hoch ? Math.max(108, f.h * 0.2) : tablet ? 150 : 122, f.h * 0.27) / (3.1 * p), 0.72, 1.5);
    for (const g of figuren) g.g.scale.setScalar(gross);
    // Kasten so hoch, dass der Weg unten in der freien Fläche liegt und oben Platz für die Gleichung bleibt
    const einheiten = f.h / p,
      tief = (figuren.length - 1) * BAHN * dehn,
      vorn = VORN * dehn,
      richtung = hoch ? [0, 0.66, 1] : [0, 0.5, 1];
    const n = Math.hypot(richtung[1], 1), c = 1 / n, s = richtung[1] / n;
    const oben = Math.max(4.2, (einheiten * (hoch ? 1 : 0.93) - (tief + vorn) * s) / c - 1.5);
    void w.zeige({ min: [mitte - halb, -1.35 - 40 / p, -tief - 0.8], max: [mitte + halb, Math.min(oben - 40 / p, hoch ? 40 : 15), vorn], richtung,
      rand: [0, 0, ganz ? 0 : 34, 0] });
    land.passe(breite, lage.ende / 2);
  }
  function dehne(neu) {
    if (neu === dehn) return;
    dehn = ding.scale.z = neu;
    for (const f of figuren) f.g.position.z = bahnZ(f.i);
    for (const b of beeren.values()) b.g.position.z = 0.28 * dehn;
  }
  r.beiMass(() => (blick(), schildLage()));
  /** Ausschnitt so verschieben, dass Feld x in der Mitte liegt */
  function schau(x) {
    if (ganz) return;
    const h = breite / 2,
      neu = klemme(x, h - 1.3, lage.ende + 1.3 - h);
    if (Math.abs(neu - mitte) < 0.004) return;
    mitte = neu;
    blick();
    schieber?.();
  }
  let schieber = null;

  // ---------- Weg ----------
  function weg() {
    const n = lage.ende + 1,
      tief = figuren.length * BAHN + VORN - 0.55,
      b = new Bau(),
      c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const nass = lage.ort && i >= lage.ort[0] && i <= lage.ort[1],
        f = nass ? (i % 2 ? 0x8fcfcb : 0xa6dbd4) : c.set(HELL[i % 2]).getHex(),
        z = VORN - tief / 2;
      b.kasten(0.97, HOCH, tief, f, { p: [i, -HOCH / 2, z] });
      b.kasten(0.97, HOCH, 0.05, nass ? (i % 2 ? 0x6fc3c2 : 0x86d0cc) : i % 2 ? 0xdcbb87 : 0xeacf9f, { p: [i, -HOCH / 2, VORN + 0.01] });
    }
    // Trennlinien zwischen den Bahnen
    for (let i = 1; i < figuren.length; i++) b.kasten(n - 0.03, 0.02, 0.05, 0xc99f69, { p: [lage.ende / 2, 0.005, -BAHN * (i - 0.5)] });
    b.kasten(n + 0.5, 0.5, tief + 0.35, 0xb86f45, { p: [lage.ende / 2, -HOCH - 0.08, VORN - tief / 2] });
    ding.add(b.netz());
    const B = 110, H = 130,
      tafel = leinwand(B * n, H, (g) => {
        g.textAlign = "center";
        g.textBaseline = "middle";
        for (let i = 0; i < n; i++) {
          g.font = "700 78px Jost";
          g.fillStyle = "#43271a";
          g.save();
          g.translate(B * (i + 0.5), H * 0.54);
          g.scale(i > 9 ? 0.94 : 1, 1.14); // die Front ist schräg von oben zu sehen
          g.fillText(String(i), 0, 0);
          g.restore();
        }
      }),
      zahlen = new THREE.Mesh(new THREE.PlaneGeometry(n, HOCH), new THREE.MeshBasicMaterial({ map: tafel, transparent: true, toneMapped: false,
        fog: false }));
    zahlen.position.set(lage.ende / 2, -HOCH / 2, VORN + 0.06);
    zahlen.renderOrder = 3;
    ding.add(zahlen);
    if (lage.ort) wasserloch(-tief + VORN);
  }
  function wasserloch(hinten) {
    const [a, e] = lage.ort,
      m = (a + e) / 2,
      l = (e - a + 1) / 2,
      see = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x3fa3ad, roughness: 0.12, metalness: 0.1 })),
      b = new Bau();
    see.rotation.x = -Math.PI / 2;
    see.scale.set(l * 1.45, 2.5, 1);
    see.position.set(m, -1.12, hinten - 2.4);
    see.receiveShadow = true;
    ding.add(see);
    b.dazu(new THREE.TorusGeometry(1, 0.06, 8, 48), 0xe8c492, { p: [m, -1.15, hinten - 2.4], r: [Math.PI / 2, 0, 0], s: [l * 1.47, 2.55, 3] });
    for (let i = 0; i < 16; i++) {
      const s = i % 2 ? 1 : -1,
        x = m + s * l * (1.12 + 0.24 * Math.sin(i * 2.4)),
        z = hinten - 2.3 - 1.5 * Math.cos(i * 1.7),
        h = 1.3 + 0.7 * Math.abs(Math.sin(i * 3.1));
      b.stange([x, -1.2, z], [x + 0.12 * s, -1.2 + h, z], 0.045, 0x6f9a4d, { r2: 0.02, n: 5 });
      if (i % 3 === 0) b.kugel(0.09, 0x8a5533, { p: [x + 0.12 * s, -1.2 + h, z], s: [1, 2.6, 1], n: 8, m: 8 });
    }
    for (const [x, z] of [[-0.45, -2.7], [0.3, -1.9], [0.55, -3.2]])
      b.rolle(0.34, 0.34, 0.05, 0x7bb35c, { p: [m + x * l, -1.08, hinten + z], n: 18 });
    ding.add(b.netz());
  }
  function beere(feld) {
    const b = new Bau();
    for (const [x, y, z, s] of [[-0.2, 0.2, 0.05, 0.21], [0.2, 0.2, 0.08, 0.21], [0, 0.25, -0.18, 0.2], [0, 0.47, 0, 0.21]]) {
      b.kugel(s, 0xd21f4c, { p: [x, y, z], n: 18, m: 14, oben: 0xe8476b });
      b.kugel(s * 0.22, 0xffdfe4, { p: [x - s * 0.4, y + s * 0.62, z + s * 0.62], n: 8, m: 6 });
    }
    for (const s of [-1, 1]) b.kugel(1, 0x4f8a3a, { p: [0.17 * s, 0.7, 0], s: [0.2, 0.05, 0.11], r: [0, 0, 0.45 * s], n: 12, m: 8 });
    b.stange([0, 0.62, 0], [0.03, 0.82, 0], 0.03, 0x4a6b2c);
    const g = new THREE.Group();
    g.add(b.netz());
    g.position.set(feld, 0, 0.28 * dehn);
    leute.add(g);
    beeren.set(feld, { g, da: true });
  }

  // ---------- Figuren ----------
  const bahnZ = (i) => -BAHN * dehn * i;
  function neueFigur(art, i, feld, vor) {
    const g = art === "emu" ? baueEmu() : baueKaenguru(art),
      f = { g, art, i, feld, vor, blick: vor ? -0.4 : Math.PI + 0.4, weg: false, takt: i * 1.3, blinzel: 1 + i * 0.7, hochk: 1, nr: 0 };
    g.position.set(feld, 0, bahnZ(i));
    g.rotation.y = f.blick;
    leute.add(g);
    return f;
  }
  const haltung = (f, name, k = 1) => f.g.userData.haltung?.(name, k);

  function neu(l) {
    zuege = [];
    folgt = null;
    for (const z of zeichen.splice(0)) z.e.remove();
    for (const k of [...ding.children, ...leute.children]) w.entsorge(k);
    beeren = new Map();
    boegen = [];
    marken = [];
    lage = l;
    figuren = [];
    figuren = l.figuren.map((f, i) => neueFigur(f.art, i, f.feld, f.vor));
    mitte = 0;
    weg();
    l.beeren.forEach(beere);
    blick();
    schau(l.figuren[0].feld + breite * 0.25);
    blick();
  }

  // ---------- Bögen ----------
  const bogenHoehe = (d) => 0.95 + 0.42 * Math.min(7, Math.abs(d));
  function bogen(i, von, nach) {
    const h = bogenHoehe(nach - von),
      z = -BAHN * i + (i ? -0.1 : 0.12),
      punkte = Array.from({ length: 21 }, (_, q) => {
        const k = q / 20;
        return new THREE.Vector3(von + (nach - von) * k, 0.06 + h * 4 * k * (1 - k), z);
      }),
      netz = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte), 30, i ? 0.055 : 0.075, 7),
        new THREE.MeshBasicMaterial({ color: FARBE[figuren[i].art], transparent: true, opacity: 0.95, toneMapped: false, fog: false,
          depthWrite: false }),
      );
    netz.renderOrder = 1;
    netz.geometry.setDrawRange(0, 0);
    ding.add(netz);
    const b = { netz, i };
    boegen.push(b);
    return b;
  }
  const bogenTeil = (b, k) => b.netz.geometry.setDrawRange(0, Math.floor(30 * k) * 42);
  function spur(i, feld) {
    const m = new THREE.Group(),
      s = new THREE.MeshBasicMaterial({ color: FARBE[figuren[i].art], transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
    for (const q of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), s);
      e.rotation.x = -Math.PI / 2;
      e.scale.set(2, 0.85, 1);
      e.position.set(0, 0, q * 0.27);
      m.add(e);
    }
    m.position.set(feld, 0.02, -BAHN * i);
    ding.add(m);
    marken.push({ g: m, s, i });
  }
  function spurenWeg() {
    for (const b of boegen.splice(0)) w.entsorge(b.netz);
    for (const m of marken.splice(0)) w.entsorge(m.g);
    for (const z of zeichen.splice(0)) z.e.remove();
  }
  /** Bögen des letzten Laufs blass, dabei bleiben die genannten kräftig: [{ i, nr }] mit nr = der wievielte Sprung */
  function blass(kraeftig = [], wert = 0.3) {
    const nr = {};
    for (const b of boegen) {
      nr[b.i] = (nr[b.i] ?? 0) + 1;
      const k = kraeftig.some((q) => q.i === b.i && q.nr === nr[b.i]);
      b.netz.material.opacity = k ? 1 : wert;
    }
    for (const m of marken) if (m.s) m.s.opacity = Math.min(m.s.opacity, 0.4);
  }

  // ---------- Schilder am Ort ----------
  function schildLage() {
    const f = r.frei(),
      rand = { true: -99, false: -99 }; // rechter Rand des Schilds davor, damit sich keine zwei überdecken
    for (const z of zeichen) {
      const p = w.schirm(z.unten ? [z.x, z.ort[1], VORN * dehn] : z.ort),
        halb = z.e.offsetWidth / 2 + 2,
        drin = p.x > -10 && p.x < f.b + 10,
        x = klemme(Math.max(p.x, rand[z.unten] + halb), halb + 2, f.b - halb - 2);
      if (drin) rand[z.unten] = x + halb;
      z.e.style.transform = `translate(${x}px, ${p.y}px) translate(-50%, ${z.unten ? "0" : "-100%"})`;
      z.e.style.visibility = drin ? "" : "hidden";
    }
  }
  /** kleines Schild über Feld x (auch zwischen zwei Feldern), ohne Höhe unter der Feldnummer */
  function schild(x, html, art = "", hoch = 0) {
    const e = document.createElement("div");
    e.className = "am " + art;
    e.innerHTML = html;
    schilder.append(e);
    zeichen.push({ e, x, unten: !hoch, ort: [x, hoch || -HOCH - 0.14, 0] });
    zeichen.sort((a, b) => a.x - b.x);
    schildLage();
    return e;
  }
  /** Feld golden: hier war ein Treffen. art "rot": hier hat der Emu gepickt */
  function goldfeld(x, farbe = 0xf6c445) {
    const s = new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 1, toneMapped: false }),
      g = new THREE.Group(),
      v = new THREE.Mesh(new THREE.PlaneGeometry(0.97, HOCH), s),
      tief = figuren.length * BAHN + VORN - 0.55,
      o = new THREE.Mesh(new THREE.PlaneGeometry(0.97, tief), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.55,
        depthWrite: false }));
    v.position.set(x, -HOCH / 2, VORN + 0.045);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, 0.012, VORN - tief / 2);
    g.add(v, o);
    ding.add(g);
    marken.push({ g });
  }

  // ---------- Bewegung ----------
  /** Alle springen gleichzeitig. zuege: [{ i, von, nach, raus }] */
  function sprung(liste, dauer) {
    for (const f of figuren) f.nr++;
    for (const s of liste) {
      const f = figuren[s.i],
        d = s.nach - s.von,
        h = bogenHoehe(d),
        b = bogen(s.i, s.von, s.nach),
        z = bahnZ(s.i);
      s.lauf = (k) => {
        const an = klemme(k / 0.16, 0, 1),
          t = klemme((k - 0.16) / 0.74, 0, 1),
          aus = klemme((k - 0.9) / 0.1, 0, 1);
        f.g.position.set(s.von + d * t, h * 4 * t * (1 - t), z);
        bogenTeil(b, t);
        if (f.art === "emu") f.g.userData.lauf(t);
        else if (k < 0.16) haltung(f, "duckt", 0.5);
        else if (t < 0.7) haltung(f, "fliegt", 0.34);
        else if (t < 1) haltung(f, "landet", 0.34);
        else haltung(f, "steht", 0.5);
        f.hochk = t <= 0 ? 1 - 0.14 * an : t < 1 ? 1.05 : 1 - 0.13 * Math.sin(aus * Math.PI);
        if (k === 1) {
          f.hochk = 1;
          haltung(f, "steht");
          if (s.raus) f.g.visible = false;
          else spur(s.i, s.nach);
        }
      };
    }
    const rot = liste.find((s) => s.i === 0);
    return zug(dauer, (k) => {
      for (const s of liste) s.lauf(k);
      if (rot && !rot.raus) schau(figuren[0].g.position.x + breite * 0.12);
    }, KURVE.gerade);
  }
  /** Rot trifft die Partner mit den Nummern liste auf Feld x: zusammenrücken, abklatschen, zurück */
  async function klatsch(liste, x, dauer = 0.85) {
    const orte = [[1.35, -0.75, Math.PI + 0.75], [-1.45, -0.95, -0.15], [0.1, -2.1, -Math.PI / 2 - 0.5]].map(([a, b, d]) => [a * gross, b * gross,
      d]),
      wer = liste.map((i, n) => {
        const f = figuren[i];
        return { f, von: [f.g.position.x, f.g.position.z, f.g.rotation.y], nach: [x + orte[n][0], orte[n][1], orte[n][2]] };
      }),
      rot = figuren[0],
      t = dauer * 0.28;
    const stelle = (k) => {
      for (const q of wer) {
        q.f.g.position.set(q.von[0] + (q.nach[0] - q.von[0]) * k, Math.sin(k * Math.PI) * 0.7, q.von[1] + (q.nach[1] - q.von[1]) * k);
        q.f.g.rotation.y = q.von[2] + (q.nach[2] - q.von[2]) * k;
      }
    };
    await zug(t, stelle);
    let knall = false;
    await zug(dauer * 0.5, (k) => {
      const y = Math.sin(k * Math.PI) * 0.95 * gross;
      for (const f of [rot, ...wer.map((q) => q.f)]) {
        f.g.position.y = y;
        haltung(f, k < 0.8 ? "klatscht" : "steht", 0.3);
      }
      if (k > 0.45 && !knall) {
        knall = true;
        void w.funken([x + 0.5 * gross, 2.6 * gross, 0.6], [0xf6c445, 0xfff4d6, FARBE.rot, FARBE[wer[0].f.art]], { n: 22, tempo: 3.4, dauer: 0.7,
          groesse: 0.2 });
        r.klang.rausch({ dauer: 0.09, staerke: 0.34, von: 1800, guete: 0.7 });
        r.klang.glocke(740);
      }
    }, KURVE.gerade);
    for (const f of [rot, ...wer.map((q) => q.f)]) (haltung(f, "steht"), (f.g.position.y = 0));
    await zug(t, (k) => stelle(1 - k));
  }
  async function pickt(x) {
    const e = figuren.find((f) => f.art === "emu"),
      rot = figuren[0],
      z0 = e.g.position.z;
    goldfeld(x, 0xd9503a);
    await zug(0.22, (k) => e.g.position.set(x - 1.7 * gross * k, 0, z0 + (-0.5 - z0) * k));
    e.g.rotation.y = -0.15;
    for (let n = 0; n < 3; n++) {
      await zug(0.24, (k) => e.g.userData.pick(Math.sin(k * Math.PI)), KURVE.gerade);
      r.klang.klack();
      if (!n) void w.funken([x, 1.6 * gross, 0.3], [0xf6e4c3, 0xc4703c, 0xffffff], { n: 16, tempo: 2.6, dauer: 0.7, groesse: 0.16 });
      haltung(rot, "staunt");
      rot.g.userData.miene(false);
      void zug(0.2, (k) => (rot.g.position.y = Math.sin(k * Math.PI) * 0.7));
    }
  }
  function friss(x) {
    const b = beeren.get(x);
    if (!b?.da) return;
    b.da = false;
    void w.funken([x, 0.6, 0.4], [0xd21f4c, 0xf06a86, 0x4f8a3a], { n: 12, tempo: 2.4, dauer: 0.55, groesse: 0.15 });
    void zug(0.16, (k) => b.g.scale.setScalar(Math.max(0.01, 1 - k))).then(() => (b.g.visible = false));
  }
  /** Alle zurück an den Start. felder: je Figur das Startfeld */
  async function heim(felder, dauer = 0.5) {
    const wer = figuren.map((f, i) => ({ f, i, von: f.g.position.x, nach: felder[i], da: f.g.visible }));
    for (const b of beeren.values()) if (!b.da) ((b.da = true), (b.g.visible = true), void zug(0.25, (k) => b.g.scale.setScalar(Math.max(0.01, k))));
    for (const q of wer) {
      q.f.g.visible = true;
      q.f.feld = q.nach;
      q.f.g.userData.miene?.(true);
      haltung(q.f, "steht");
      q.f.g.userData.pick?.(0);
    }
    const m0 = mitte, ziel = felder[0] + breite * 0.25;
    await zug(dauer, (k) => {
      for (const q of wer) {
        q.f.g.position.set(q.von + (q.nach - q.von) * k, Math.sin(k * Math.PI) * Math.min(3, Math.abs(q.nach - q.von) * 0.2), bahnZ(q.i));
        q.f.g.rotation.y = q.f.blick;
      }
      if (!ganz) schau(m0 + (ziel - m0) * k);
    });
  }
  /** Nach dem Sieg steht jeder wieder dort, wo ihr euch getroffen habt. felder: je Figur, null bleibt, wo er ist */
  async function versammle(felder, dauer = 0.5) {
    const wer = figuren.flatMap((f, i) => {
      if (felder[i] === null) return [];
      const mit = felder.slice(1, i).filter((x) => x === felder[i]).length, // stehen schon welche auf dem Feld, dann daneben
        nach = felder[i] + (i && felder[i] === felder[0] ? [1.3, -1.5, 2.6][mit] * gross : 0),
        von = f.g.visible ? f.g.position.x : f.vor ? lage.ende + 3 : -3;
      f.g.visible = true;
      f.g.rotation.y = i && nach > felder[0] ? Math.PI + 0.5 : -0.4;
      return [{ f, von, nach }];
    });
    const m0 = mitte;
    await zug(dauer, (k) => {
      for (const q of wer) q.f.g.position.set(q.von + (q.nach - q.von) * k, Math.sin(k * Math.PI) * 1.6, bahnZ(q.f.i));
      if (!ganz) schau(m0 + (felder[0] - m0) * k);
    });
  }
  /** Am Morgen hüpfen alle von außen auf ihr Startfeld */
  function herein(dauer = 0.7) {
    for (const f of figuren) {
      const meine = ++f.nr, // am Start gilt nur die letzte Bewegung
        weit = (f.vor ? -1 : 1) * (4 + f.i);
      void zug(dauer, (k) => {
        if (meine !== f.nr) return;
        f.g.position.set(f.feld + weit * (1 - k), Math.abs(Math.sin(k * Math.PI * 2)) * 0.9, bahnZ(f.i));
      }, KURVE.gerade);
    }
  }
  /** Rot hüpft auf ein neues Startfeld (Rad gedreht). Nur die letzte Bewegung gilt */
  function start(x) {
    const f = figuren[0], von = f.g.position.x, meine = ++f.nr;
    f.feld = x;
    if (Math.abs(von - x) < 0.01) return Promise.resolve();
    if (!ganz && Math.abs(x - mitte) > breite * 0.42) schau(x + breite * 0.25);
    return zug(0.2, (k) => {
      if (meine !== f.nr) return;
      f.g.position.set(von + (x - von) * k, Math.sin(k * Math.PI) * 0.55, 0);
    });
  }
  async function jubel(sekunden = 1.3) {
    const wer = figuren.filter((f) => f.g.visible && f.art !== "emu");
    const x = figuren[0].g.visible ? figuren[0].g.position.x : mitte;
    void w.funken([klemme(x, mitte - breite / 2 + 2, mitte + breite / 2 - 2), 2.5, 0.5], [0xf6c445, 0xd21f4c, 0x2c8443, 0x1f63b5, 0xfff4d6],
      { n: 60, tempo: 6, dauer: 1.5, groesse: 0.24 });
    await zug(sekunden, (k) => {
      for (const f of wer) {
        const t = (k * 3 + f.i * 0.17) % 1;
        f.g.position.y = k === 1 ? 0 : Math.sin(t * Math.PI) * 0.9;
        haltung(f, k === 1 ? "steht" : "klatscht", 0.25);
      }
    }, KURVE.gerade);
  }
  /** nachts sind alle Augen zu */
  let nachts = false;
  function schlaf(an) {
    nachts = an;
    for (const f of figuren) if (f.art !== "emu") haltung(f, an ? "trauert" : "steht");
  }
  function traurig(an = true) {
    for (const f of figuren) if (f.art === "rot") (haltung(f, an ? "trauert" : "steht"), f.g.userData.miene(!an));
  }

  w.jeBild((dt, zeit) => {
    for (const z of [...zuege]) {
      z.t += dt;
      if (z.t < 0 || !zuege.includes(z)) continue;
      const k = Math.min(1, z.t / z.dauer);
      z.tu(k === 1 ? 1 : z.kurve(k));
      if (k < 1) continue;
      zuege = zuege.filter((q) => q !== z);
      z.fertig();
    }
    for (const f of figuren) {
      const atem = w.ruhig ? 0 : Math.sin(zeit * 2.1 + f.takt) * 0.012;
      f.g.scale.set(gross * (2 - f.hochk) ** 0.5, gross * (f.hochk + atem), gross);
      f.blinzel -= dt;
      if (f.blinzel < 0) f.blinzel = 2.4 + Math.random() * 3;
      f.g.userData.blinzle?.(nachts || f.blinzel < 0.11);
      if (f.g.userData.kind && !w.ruhig) f.g.userData.kind.position.y = 1.24 + Math.sin(zeit * 3.3) * 0.018;
    }
    if (zeichen.length) schildLage();
  });

  return {
    neu, heim, versammle, herein, start, sprung, klatsch, pickt, friss, blass, spurenWeg, schild, goldfeld, jubel, traurig, schlaf,
    zeit: land.zeit,
    warte: (s) => zug(s, () => {}),
    stopp: () => (zuege = []),
    /** Ausschnitt am kleinen Bildschirm: { von, bis } in Feldern oder null */
    ausschnitt: () => (ganz ? null : { von: mitte - breite / 2, bis: mitte + breite / 2 }),
    schau,
    mitte: () => mitte,
    pxFeld: () => r.frei().b / breite,
    beiSchub: (tu) => (schieber = tu),
    /** Rechteck einer Figur auf dem Schirm (für den Ring der Einführung) */
    flaeche(i) {
      const g = figuren[i].g.position, a = w.schirm([g.x - 1.9 * gross, 0, g.z]), b = w.schirm([g.x + 1.3 * gross, 3.3 * gross, g.z]);
      return { x: a.x, y: b.y, b: b.x - a.x, h: a.y - b.y };
    },
    /** Rechteck der Felder a bis b */
    felder(a, b) {
      const p = w.schirm([a - 0.5, 0, VORN * dehn]), q = w.schirm([b + 0.5, -HOCH, VORN * dehn]);
      return { x: p.x, y: p.y, b: q.x - p.x, h: q.y - p.y };
    },
    oben: () => w.schirm([mitte, 4.4, bahnZ(figuren.length - 1)]).y,
    beende: () => (zuege = []),
  };
}
