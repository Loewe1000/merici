// 3D-Bühne der Suppenküche: Töpfe auf dem Herd, Schüssel auf der Theke, Gäste dahinter. Kennt keine Regeln, bekommt gesagt, was passiert.
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { baueFeuer } from "./feuer.js";
import { baueGast } from "./figuren.js";
import { baueKulisse } from "./kulisse.js";
import { baueKelle, baueMuetze, baueSchuessel, baueTopf, kupfer, SUPPE, TOPF } from "./modelle.js";

const THEKE = 0.5, HERD = 2.65, SITZ = -1.62;
const GESCHIRR = [0x2f7f88, 0xc8553d, 0xd99b2b, 0x5f7fb8, 0x7d9a4e];
/** Wer sich beim Feuerspeien wie ein Rasensprenger dreht */
const DREHT = new Set(["huhn", "maus"]);

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0x27414e, umgebung: 0.34, oeffnung: 24, schatten: 11,
      sonne: { farbe: 0xffdfb4, staerke: 1.9, ort: [-5, 13, 11] }, licht: { oben: 0xffe9cf, unten: 0x7a5a54, staerke: 0.95 },
    }),
    T = w.THREE, { klang } = r,
    kulisse = baueKulisse(w), feuer = baueFeuer(w), muetze = baueMuetze(), stoff = kupfer();
  w.szene.add(muetze.g);
  let toepfe = [], // { bau, treffer, sorte }
    gaeste = [], // { f (Figur), wo: "dran" | "wartet" | "weg" }
    schuessel = null, i = 0, lage = null, bild = false,
    lose = new Set(), wacht = 0;

  // ---------- Aufstellung ----------
  function aufstellung(n) {
    const f = r.frei(), v = f.b / f.h, H = r.$("blatt").clientHeight, reihe = (a) => Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * a);
    if (v > 1.15) {
      const flach = H < 470, W = flach ? 5.0 : 5.45;
      return {
        toepfe: reihe(n > 3 ? 2.42 : n > 2 ? 2.75 : 3.0), gross: flach ? 1.04 : 1, gast: [flach ? -0.95 : 0, -0.05, SITZ, 1],
        warte: flach ? [[1.78, 0.1, -3.5, 0.84], [5.3, 0.1, -3.7, 0.84]] : [[2.95, 0.1, -3.5, 0.84], [5.3, 0.1, -3.7, 0.84]],
        tuer: [9, 0, -3.8], muetze: [-3.75, THEKE, 0.1, 1], empore: false,
        min: [-W, -0.18, -1], max: [W, flach ? 3.55 : 3.8, 3.6], richtung: [0, 0.42, 1], rand: flach ? [2, 2, 0, 2] : [4, 0, 0, 0],
        kulisse: { decke: [4.75, -5.2], laterne: 0.95, fenster: [-4.1, 3.2, -6.7], regal: [30, 4.0, -6.6], empore: null },
      };
    }
    const luft = Math.min(1.4, Math.max(0, 7 / v - 7.4)), schmal = f.b < 560;
    return {
      toepfe: reihe(n > 3 ? 1.94 : 2.35), gross: n > 3 ? 0.86 : 1, gast: [schmal ? 0.45 : 0, -0.05, SITZ, 1.16],
      warte: [[schmal ? -2.45 : -1.1, 3.3 + luft * 0.5, -4.1, 0.92], [schmal ? 0.62 : 1.95, 3.3 + luft * 0.5, -4.1, 0.92]],
      tuer: [7, 3.3 + luft * 0.5, -4.1], muetze: [-2.75, THEKE, 0.1, 0.95], empore: true,
      min: [-3.95, -0.45, -1], max: [3.95, 5.35 + luft, 3.75], richtung: [0, 0.42, 1], rand: schmal ? [76, 0, 0, 0] : 0,
      kulisse: { decke: [8.4 + luft, -5.6], laterne: 2.9, fenster: [0.3, 4.6 + luft * 0.5, -6.8], regal: [30, 2.6, -6.6],
        empore: [0, 3.3 + luft * 0.5, -3.6] },
    };
  }
  const setze = (f, [x, y, z, s]) => (f.g.position.set(x, y, z), f.g.scale.setScalar(s));
  function setzeGaeste() {
    gaeste.forEach((g, k) => {
      if (g.laeuft) return;
      if (g.wo === "dran") setze(g.f, lage.gast);
      else if (g.wo === "wartet") setze(g.f, lage.warte[k - i - 1] ?? lage.warte[1]);
    });
  }
  function stelle() {
    if (!toepfe.length) return;
    lage = aufstellung(toepfe.length);
    toepfe.forEach((t, k) => {
      t.bau.g.position.set(lage.toepfe[k], 0, HERD);
      t.bau.g.scale.setScalar(lage.gross);
      t.treffer.position.set(lage.toepfe[k], 0.7, HERD);
    });
    kulisse.stelle({ ...lage.kulisse, glut: lage.toepfe });
    muetze.g.position.set(...lage.muetze.slice(0, 3));
    muetze.g.scale.setScalar(lage.muetze[3]);
    if (bild) reiheAuf(0);
    else setzeGaeste();
    if (schuessel) schuessel.g.position.set(lage.gast[0], THEKE, 0.12);
    w.zeige({ min: lage.min, max: lage.max, richtung: lage.richtung, rand: lage.rand });
    dampfe();
  }
  const dampfe = () => feuer.dampfe([...lage.toepfe.map((x) => [x, 1.1, HERD]), ...lage.toepfe.map((x) => [x + 0.2, 1.1, HERD - 0.2]),
    [lage.gast[0], THEKE + 0.7, 0.1]]);
  r.beiMass(stelle);

  w.jeBild((dt, t) => {
    for (const x of toepfe) x.bau.bild(dt, t);
    for (const g of gaeste) if (g.f.g.visible) g.f.bild(dt, t);
    schuessel?.bild(dt, t);
    muetze.bild(dt);
  });

  // ---------- Aufbau ----------
  const unsichtbar = new T.MeshBasicMaterial({ visible: false });
  /** o: { toepfe: [{ sorte, anteil }], gaeste: [art], schuessel: ml } */
  function decke(o) {
    w.stopp();
    feuer.stopp();
    wacht++;
    for (const d of lose) d.removeFromParent();
    lose.clear();
    for (const t of toepfe) (w.entsorge(t.bau.g), w.entsorge(t.treffer));
    for (const g of gaeste) w.entsorge(g.f.g);
    toepfe = o.toepfe.map((t) => {
      const bau = baueTopf(t.sorte, stoff), treffer = new T.Mesh(new T.BoxGeometry(2.1, 2.0, 2.2), unsichtbar);
      bau.fuelle(t.anteil, true);
      w.szene.add(bau.g, treffer);
      return { bau, treffer, sorte: t.sorte };
    });
    gaeste = o.gaeste.map((art) => {
      const f = baueGast(art);
      f.g.visible = false;
      w.szene.add(f.g);
      return { f, wo: "weg", laeuft: false, ende: "warten" };
    });
    muetze.neu();
    muetze.g.visible = true;
    bild = false;
    i = 0;
    neueSchuessel(o.schuessel, o.inhalt);
    gaeste.forEach((g, k) => platziere(g, k));
    stelle();
    gaeste[0].f.setze("schaut");
  }
  function platziere(g, k) {
    g.wo = k === i ? "dran" : k === i + 1 || k === i + 2 ? "wartet" : "weg";
    g.f.g.visible = g.wo !== "weg";
    g.f.g.rotation.set(0, k > i && !lage?.empore ? -0.3 : 0, 0);
  }
  function neueSchuessel(ml, inhalt) {
    if (schuessel) w.entsorge(schuessel.g);
    schuessel = baueSchuessel(ml, GESCHIRR[i % GESCHIRR.length]);
    if (inhalt) {
      schuessel.dazu("gast");
      schuessel.stand(inhalt);
    }
    schuessel.g.position.set(lage?.gast[0] ?? 0, THEKE, 0.12);
    w.szene.add(schuessel.g);
  }

  // ---------- Schöpfen ----------
  /** Kelle aus Topf t in die Schüssel (oder zurück). anteile: Füllstand von Topf und Schüssel danach. Läuft neben anderen Kellen her */
  async function kelle(t, gross, anteilTopf, anteilSchuessel, zurueck = false, sorten = []) {
    const meine = wacht, top = toepfe[t], k = baueKelle(top.sorte, gross), sch = schuessel;
    const a = [lage.toepfe[t], 0.25 + top.bau.oben() * lage.gross, HERD], b = [lage.gast[0], THEKE + sch.h + 0.42, 0.2], von = zurueck ? b : a,
      nach = zurueck ? a : b;
    k.voll(false);
    lose.add(k.g);
    w.szene.add(k.g);
    const y0 = zurueck ? THEKE + 0.25 : a[1] - 0.25;
    if (zurueck) { sch.stand(anteilSchuessel); if (sorten.length) sch.neu(sorten); }
    await w.lauf(0.17, (q) => k.g.position.set(von[0], y0 + 0.9 * (1 - q), von[2]), KURVE.rein);
    k.voll(true);
    klang.rausch({ dauer: 0.16, staerke: 0.12, von: 700, bis: 1500 });
    if (!zurueck) top.bau.fuelle(anteilTopf);
    await w.lauf(0.27, (q) => k.g.position.set(von[0] + (nach[0] - von[0]) * q, y0 + (nach[1] + 0.25 - y0) * KURVE.raus(q) +
      Math.sin(q * Math.PI) * 0.5, von[2] + (nach[2] - von[2]) * q));
    // Kippen und gießen
    const strahl = new T.Mesh(new T.CylinderGeometry(0.075, 0.05, 1, 12),
      new T.MeshStandardMaterial({ color: SUPPE[top.sorte].farbe, roughness: 0.3 })), seite = zurueck ? Math.sign(b[0] - a[0]) ||
        1 : Math.sign(a[0]) || 1;
    lose.add(strahl);
    w.szene.add(strahl);
    strahl.visible = false;
    await w.lauf(0.1, (q) => (k.g.rotation.z = seite * 1.25 * q));
    k.voll(false);
    if (zurueck) top.bau.fuelle(anteilTopf);
    else { sch.dazu(top.sorte); sch.stand(anteilSchuessel); }
    klang.ton(210 + anteilSchuessel * 260, { dauer: 0.14, staerke: 0.12, bis: 330 + anteilSchuessel * 330 });
    klang.rausch({ dauer: 0.18, staerke: 0.09, von: 1500, bis: 900 });
    await w.lauf(0.16, (q) => {
      strahl.visible = true;
      const o = k.g.position.y + 0.12, u = zurueck ? 0.5 : THEKE + 0.2, h = Math.max(0.05, o - u);
      strahl.scale.set(1 - q * 0.5, h, 1 - q * 0.5);
      strahl.position.set(k.g.position.x - seite * 0.24, u + h / 2, k.g.position.z);
    }, KURVE.gerade);
    w.entsorge(strahl);
    lose.delete(strahl);
    if (meine !== wacht) return;
    void w.lauf(0.2, (q) => { k.g.position.y += q * 0.14; k.g.scale.setScalar(1 - q * 0.96); }).then(() =>
      (k.g.removeFromParent(), lose.delete(k.g)));
  }

  // ---------- Gast isst ----------
  const kopf = (f) => f.speie.getWorldPosition(new T.Vector3()).toArray();
  async function isst(f) {
    f.setze("isst");
    [0, 0.17, 0.34].forEach((n) => klang.rausch({ dauer: 0.13, staerke: 0.13, von: 500, bis: 1700, nach: n }));
    await w.lauf(0.5, (q) => (f.g.position.z = lage.gast[2] + Math.sin(Math.min(1, q * 1.4) * Math.PI / 2) * 0.28), KURVE.gerade);
  }
  /** art: "gut", "scharf", "mild", "wenig" (Schärfe stimmt, zu wenig Chili) oder "viel". Das Versprechen endet, wenn die Reaktion vorbei ist */
  async function serviere(art) {
    const f = gaeste[i].f, g = gaeste[i];
    g.laeuft = true;
    await isst(f);
    if (art === "gut") {
      schuessel.stand(0);
      f.setze("froh");
      f.g.position.z = lage.gast[2];
      klang.jubel();
      void w.funken([lage.gast[0], 2.4, -0.4], [0xffd45e, 0x8fd06a, 0xf6f0dc, 0xf28b5b], { n: 26, tempo: 3.6, dauer: 0.9, groesse: 0.13 });
      if (f.art === "drache") void w.warte(0.35).then(() => feuer.speie(f.speie, 0.12, (v) => v.set(0.5, 0.7, 0.6)));
      await w.warte(1.1);
      f.setze("satt");
      g.ende = "froh";
    } else if (art === "scharf") await speit(f, g);
    else if (art === "wenig") await hungert(f, g);
    else if (art === "viel") await platzt(f, g);
    else await schlaeft(f, g);
    f.g.position.x = lage.gast[0]; // falls das Gerät inzwischen gedreht wurde
    f.g.scale.setScalar(lage.gast[3]);
    g.laeuft = false;
  }
  async function speit(f, g) {
    schuessel.stand(0.45);
    f.setze("heiss");
    f.faerbe(1, 0);
    klang.ton(420, { dauer: 0.8, staerke: 0.08, bis: 1700, art: "triangle" });
    let n = 0;
    await w.lauf(0.75, (q) => {
      f.g.position.y = lage.gast[1] + q * 0.12;
      if (q * 9 > n) {
        n++;
        const p = f.kopf.getWorldPosition(new T.Vector3());
        for (const s of [-1, 1]) feuer.pfiff([p.x + s * 0.8, p.y + 0.25, p.z], s);
      }
    }, KURVE.gerade);
    const dreht = DREHT.has(f.art), m = muetze.g.position, a = new T.Vector3();
    f.setze("feuer");
    f.faerbe(0.45, 0);
    klang.rausch({ dauer: 1.25, staerke: 0.5, von: 420, bis: 160, art: "lowpass" });
    klang.rausch({ dauer: 1.1, staerke: 0.2, von: 1500, bis: 500 });
    feuer.speie(f.speie, 1.05, (v, k) => {
      if (dreht) return void v.set(Math.sin(f.g.rotation.y), 0.16, Math.cos(f.g.rotation.y));
      f.speie.getWorldPosition(a);
      v.set(m.x - a.x, m.y + 1.3 - a.y + Math.sin(k * 9) * 0.35, m.z + 0.35 - a.z).normalize();
    });
    if (!dreht) f.g.rotation.y = -0.55;
    await w.lauf(1.05, (q) => {
      if (dreht) f.g.rotation.y = q * Math.PI * 4;
      f.g.position.z = lage.gast[2] - Math.sin(q * Math.PI) * 0.3;
      if (q > 0.45 && !f.sengt) {
        f.sengt = true;
        muetze.brenne();
        feuer.rauch([m.x, m.y + 1.4, m.z], 10);
      }
    }, dreht ? KURVE.sanft : KURVE.gerade);
    f.sengt = false;
    f.g.rotation.y = 0;
    f.g.position.y = lage.gast[1];
    f.setze("russ");
    f.faerbe(0, 1);
    g.ende = "russ";
    const p = kopf(f);
    feuer.rauch([p[0], p[1] + 0.9, p[2] - 0.3], 9, 0.17);
    klang.ton(300, { dauer: 0.3, staerke: 0.1, bis: 90 });
    await w.warte(0.55);
  }
  /** Zu wenig: Schüssel leer, er hebt sie hoch, schüttelt den letzten Tropfen heraus und zeigt sie her */
  async function hungert(f, g) {
    const sch = schuessel.g, y0 = THEKE, z0 = sch.position.z;
    schuessel.stand(0);
    f.g.position.z = lage.gast[2];
    f.setze("hungrig");
    f.blick(0, -0.8);
    await w.warte(0.3);
    await w.lauf(0.4, (q) => {
      sch.position.set(lage.gast[0], y0 + 0.5 * q, z0 + 0.05 * q);
      sch.rotation.x = 1.12 * q;
    }, KURVE.sanft);
    klang.ton(520, { dauer: 0.12, staerke: 0.1, bis: 300, nach: 0.3 });
    void w.warte(0.3).then(() => w.funken([lage.gast[0], y0 + 0.5, z0 + 0.8], [0xf2ab35, 0xd8472b], { n: 3, tempo: 0.5, dauer: 0.6, groesse: 0.13 }));
    await w.lauf(0.6, (q) => {
      sch.rotation.z = Math.sin(q * Math.PI * 6) * 0.16 * (1 - q);
      sch.position.y = y0 + 0.5 + Math.abs(Math.sin(q * Math.PI * 3)) * 0.12;
    }, KURVE.gerade);
    f.blick(0, 0);
    klang.ton(330, { dauer: 0.5, staerke: 0.09, bis: 210, art: "triangle" });
    g.ende = "hungrig";
    await w.warte(0.2);
  }
  /** Zu viel: Der Bauch wird mit jedem Schluck runder, der Rest bleibt stehen, dann ein Rülpser */
  async function platzt(f, g) {
    f.g.position.z = lage.gast[2];
    for (let k = 1; k <= 3; k++) {
      f.bauch(k / 3);
      schuessel.stand(1 - k * 0.2);
      klang.ton(230 - k * 30, { dauer: 0.16, staerke: 0.14, bis: 120 - k * 12 });
      await w.lauf(0.27, (q) => {
        f.g.position.z = lage.gast[2] - 0.09 * (k - 1 + q);
        f.g.position.y = lage.gast[1] + Math.sin(q * Math.PI) * 0.09;
      }, KURVE.gerade);
    }
    f.setze("voll");
    await w.warte(0.3);
    const p = kopf(f);
    feuer.rauch([p[0] + 0.55, p[1] - 0.05, p[2] + 0.3], 6, 0.12);
    klang.ton(105, { dauer: 0.42, staerke: 0.2, bis: 72, art: "sawtooth" });
    await w.lauf(0.45, (q) => (f.g.rotation.z = Math.sin(q * Math.PI * 3) * 0.07 * (1 - q)), KURVE.gerade);
    f.g.rotation.z = 0;
    g.ende = "voll";
  }
  async function schlaeft(f, g) {
    f.setze("muede");
    klang.ton(330, { dauer: 0.75, staerke: 0.08, bis: 170, art: "triangle" });
    await w.lauf(0.75, (q) => (f.g.rotation.z = Math.sin(q * 9) * 0.1 * q), KURVE.gerade);
    f.setze("schlaeft");
    await w.lauf(0.2, (q) => {
      f.g.rotation.set(0.6 * q, 0, f.g.rotation.z * (1 - q));
      f.g.position.set(lage.gast[0], lage.gast[1] - 0.12 * q, lage.gast[2] + 0.28 + 0.12 * q);
    }, KURVE.rein);
    klang.platsch();
    void w.funken([lage.gast[0], THEKE + 0.5, 0.2], [0xf2ab35, 0xfff3df, 0xd8472b], { n: 22, tempo: 3.4, dauer: 0.8, groesse: 0.15 });
    schuessel.stand(0.5);
    g.ende = "schlaeft";
    feuer.schlafe(f.speie);
    klang.ton(95, { dauer: 0.8, staerke: 0.16, bis: 130, art: "triangle", nach: 0.4 });
    klang.ton(240, { dauer: 0.6, staerke: 0.06, bis: 180, nach: 1.3 });
    await w.lauf(0.4, (q) => (f.g.position.y = lage.gast[1] - 0.12 + Math.sin(q * Math.PI) * 0.1));
  }

  // ---------- Wechsel ----------
  /** hüpft in n Sprüngen von hier nach dort */
  function huepfe(f, ziel, dauer, n) {
    const a = f.g.position.clone(), s = f.g.scale.x;
    return w.lauf(dauer, (q) => {
      f.g.position.set(a.x + (ziel[0] - a.x) * q, a.y + (ziel[1] - a.y) * q + Math.abs(Math.sin(q * Math.PI * n)) * 0.42, a.z + (ziel[2] - a.z) * q);
      f.g.scale.setScalar(s + (ziel[3] - s) * q);
    }, KURVE.gerade);
  }
  async function naechster(ml, inhalt) {
    const alt = gaeste[i], schlief = alt.ende === "schlaeft";
    feuer.schlafe(null);
    alt.laeuft = true;
    if (!schlief) alt.f.g.rotation.y = -0.9;
    const alteSchuessel = schuessel;
    schuessel = null;
    const y = alt.f.g.position.y, x0 = alt.f.g.position.x;
    void w.lauf(schlief ? 0.65 : 0.6, (q) => { // schlafend rutscht er mitsamt der Schüssel davon
      alt.f.g.position.set(x0 - 11 * q, y + (schlief ? 0 : Math.abs(Math.sin(q * Math.PI * 4)) * 0.4), alt.f.g.position.z);
      alteSchuessel.g.position.x = x0 - (schlief ? 11 : 9) * q;
    }, KURVE.rein).then(() => {
      alt.f.g.visible = false;
      alt.wo = "weg";
      alt.laeuft = false;
      w.entsorge(alteSchuessel.g);
      lose.delete(alteSchuessel.g);
    });
    lose.add(alteSchuessel.g);
    klang.wusch();
    i++;
    await w.warte(0.18);
    neueSchuessel(ml, inhalt);
    const zu = schuessel.g;
    zu.scale.setScalar(0.01);
    void w.fahre(zu, { gross: 1 }, 0.35, KURVE.feder, 0.25);
    const wege = gaeste.slice(i, i + 3).map((g, k) => {
      const war = g.wo;
      if (war === "weg") {
        setze(g.f, [...lage.tuer, lage.warte[1][3]]);
        g.f.g.visible = true;
      }
      g.wo = k ? "wartet" : "dran";
      g.laeuft = true;
      g.f.g.rotation.y = k && !lage.empore ? -0.3 : 0;
      return huepfe(g.f, k ? lage.warte[k - 1] : lage.gast, k ? 0.5 : 0.6, 3).then(() => (g.laeuft = false));
    });
    [0, 0.2, 0.4].forEach((n) => klang.ton(160, { dauer: 0.08, staerke: 0.1, bis: 90, nach: n }));
    await Promise.all(wege);
    setzeGaeste(); // falls das Gerät inzwischen gedreht wurde
    gaeste[i].f.setze("schaut");
  }

  // ---------- Schlussbild ----------
  function reiheAuf(k) {
    const n = gaeste.length, eng = lage.empore, je = eng ? Math.ceil(n / 2) : n, a = eng ? 7.2 / je : Math.min(2.3, 10.4 / n);
    gaeste.forEach((g, m) => {
      const z = eng && m >= je ? 1 : 0, sp = m - z * je, inReihe = z ? n - je : je, x = (sp - (inReihe - 1) / 2) * a,
        s = eng ? 0.98 : Math.min(1, 0.7 + (7 - n) * 0.1);
      g.f.g.position.set(x, z ? lage.warte[0][1] : -0.05 + (sp % 2 && !eng ? 0.12 : 0), z ? lage.warte[0][2] : SITZ - (sp % 2 && !eng ? 0.75 : 0), 0);
      g.f.g.scale.setScalar(s * (k || 1));
      g.f.g.rotation.set(g.ende === "schlaeft" && !z ? 0.45 : 0, 0, 0);
    });
  }
  /** Alle Gäste kommen noch einmal zusammen, jeder so, wie es ihm ergangen ist */
  function gruppenbild(jubel) {
    bild = true;
    muetze.g.visible = false;
    feuer.schlafe(null);
    if (schuessel) (w.entsorge(schuessel.g), (schuessel = null));
    for (const g of gaeste) {
      g.laeuft = false;
      g.f.g.visible = true;
      g.f.setze(g.ende === "froh" ? (jubel ? "froh" : "satt") : g.ende);
      g.f.faerbe(0, g.ende === "russ" ? 1 : 0);
    }
    reiheAuf(0.01);
    void w.lauf(0.45, (k) => reiheAuf(Math.max(0.01, k)), KURVE.feder);
    const s = gaeste.find((g) => g.ende === "schlaeft");
    if (s) feuer.schlafe(s.f.speie);
    if (jubel) for (const x of [-3, 0, 3]) void w.funken([x * (lage.empore ? 0.7 : 1.2), 3.4, 0], [0xffd45e, 0x8fd06a, 0xf6f0dc, 0xf28b5b, 0xb08fd4],
      { n: 34, tempo: 4.4, dauer: 1.7, groesse: 0.15, schwere: 5 });
  }

  // ---------- Orte für Schilder und Finger ----------
  const s = (p) => w.schirm(p);
  return {
    w, decke, kelle, serviere, naechster, gruppenbild,
    unter(e) {
      const t = w.treffer(e, toepfe.map((x) => x.treffer));
      return t ? toepfe.findIndex((x) => x.treffer === t.ding) : -1;
    },
    /** Bildschirmorte: Topfschilder, Wunsch des Gasts, Wünsche der Wartenden */
    orte: () => ({
      toepfe: lage.toepfe.map((x) => s([x, 0.5 * lage.gross, HERD + 0.95 * lage.gross])),
      gast: s([lage.gast[0] - 1.02 * lage.gast[3], 2.25 * lage.gast[3], lage.gast[2]]),
      warte: lage.warte.map(([x, y, z, q]) => (lage.empore ? s([x, y + 0.42, z + 0.75]) : s([x, y + 0.66 * q, z + 0.8 * q]))),
      empore: lage.empore, je: w.massstab([0, 0.5, HERD]),
    }),
    /** Rechteck eines Topfs oder der Schüssel für die Einführung */
    rechteck(was) {
      const [a, b] = was === "schuessel" ? [[-1, THEKE, 0.5], [1, THEKE + 0.9, 0]] 
        : [[lage.toepfe[was] - 1.1 * lage.gross, -0.05, HERD + 0.5], [lage.toepfe[was] + 1.1 * lage.gross, 1.35 * lage.gross, HERD]], p = s(a),
          q = s(b);
      return { x: p.x, y: q.y, b: q.x - p.x, h: p.y - q.y };
    },
    punkt: (t) => s([lage.toepfe[t], 0.8, HERD]),
    figuren: () => gaeste.map((g) => g.f),
    beende: () => w.beende(),
  };
}
