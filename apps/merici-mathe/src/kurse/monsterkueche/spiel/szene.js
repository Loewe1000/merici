// 3D-Bühne: Monster am Tisch, fliegende Kekse, Mienenspiel. Kennt keine Regeln, bekommt nur gesagt, was passiert.
import { baueWelt, KURVE, leinwand } from "../../spielwerk/welt.js";
import { ARTEN } from "./arten.js";
import { baueKueche } from "./kueche.js";
import { baueMonster } from "./monster.js";

const KEKS = 0xe3a953;

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0x3f6a6b, umgebung: 0.34, oeffnung: 24, schatten: 11,
      sonne: { farbe: 0xffe6bf, staerke: 2.5, ort: [-6, 13, 13] }, licht: { oben: 0xfff2dc, unten: 0x9a7350, staerke: 1.0 },
    }),
    T = w.THREE,
    kueche = baueKueche(w),
    schilder = r.$("schilder");
  let gaeste = [], // { m, schild, ort, i }
    gewaehlt = 0,
    kekse = new Set(),
    lauf = 0,
    frei0 = 0, // Platz für die Erklärkarte
    staffel = null,
    feier = false; // hochgerissene Arme brauchen mehr Platz

  // ---------- Kekse ----------
  const keksform = (() => {
    const b = 0.72, h = 0.92, f = new T.Shape(), zacken = [7, 9], pkt = [];
    const seite = (x0, y0, x1, y1, n) => {
      const nx = (y1 - y0) / Math.hypot(x1 - x0, y1 - y0), ny = -(x1 - x0) / Math.hypot(x1 - x0, y1 - y0);
      for (let i = 0; i < n * 6; i++) {
        const k = i / (n * 6), a = Math.abs(Math.sin(k * n * Math.PI)) * 0.035;
        pkt.push([x0 + (x1 - x0) * k + nx * a, y0 + (y1 - y0) * k + ny * a]);
      }
    };
    seite(-b / 2, -h / 2, b / 2, -h / 2, zacken[0]);
    seite(b / 2, -h / 2, b / 2, h / 2, zacken[1]);
    seite(b / 2, h / 2, -b / 2, h / 2, zacken[0]);
    seite(-b / 2, h / 2, -b / 2, -h / 2, zacken[1]);
    pkt.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y)));
    const g = new T.ExtrudeGeometry(f, { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 2 });
    g.translate(0, 0, -0.05);
    return g;
  })();
  const teig = new T.MeshStandardMaterial({ color: KEKS, roughness: 0.75 }),
    zifferMat = new Map();
  const zifferStoff = (z) => {
    if (!zifferMat.has(z)) {
      const t = leinwand(160, 200, (c) => {
        c.font = '700 176px "Jost", sans-serif';
        c.textAlign = "center";
        c.textBaseline = "alphabetic";
        c.fillStyle = "#4a2413";
        c.fillText(z, 80, 162);
      });
      zifferMat.set(z, new T.MeshBasicMaterial({ map: t, transparent: true }));
    }
    return zifferMat.get(z);
  };
  const zifferForm = new T.PlaneGeometry(0.62, 0.775);
  /** Die Zahl als Reihe von Keksen */
  function baueKeks(ziffern) {
    const g = new T.Group();
    [...ziffern].forEach((z, i) => {
      const k = new T.Mesh(keksform, teig),
        s = new T.Mesh(zifferForm, zifferStoff(z));
      k.position.x = s.position.x = (i - (ziffern.length - 1) / 2) * 0.8;
      s.position.z = 0.09;
      k.castShadow = true;
      g.add(k, s);
    });
    w.szene.add(g);
    kekse.add(g);
    return g;
  }
  const keksWeg = (k) => {
    k.removeFromParent(); // Form und Farbe gehören allen Keksen
    kekse.delete(k);
  };
  const kruemel = (ort, n = 14) => w.funken(ort, [0xe3a953, 0xc98a3a, 0x8a4f22, 0xf2c980], { n, tempo: 2.4, dauer: 0.7, groesse: 0.1, hoch: 0.4 });

  // ---------- Aufstellung ----------
  function anordnung(n) {
    const reihe = r.frei().b / r.$("blatt").clientHeight > 1.3; // hängt nur am Fenster, nicht an der Höhe des Bedienfelds
    if (n === 1) return { orte: [[0, 0]], rand: 3.1, teller: [2.35, 0, 2.6], tisch: 40 };
    if (n === 2) return { orte: [[-2.15, 0], [2.15, 0]], rand: 4.1, teller: [0, 0, 2.7], tisch: 40 };
    if (reihe) return { orte: [[-4.0, 0], [0, 0], [4.0, 0]], rand: 6.05, teller: [2.0, 0, 2.6], tisch: 40 };
    return { orte: [[-2.05, 0], [0, 1], [2.05, 0]], rand: 3.7, teller: [0, 0, 2.7], tisch: 40, hinten: true };
  }
  function stelle(dauer = 0) {
    if (!gaeste.length) return;
    const a = anordnung(gaeste.length);
    staffel = a;
    kueche.tisch(a.tisch, !!a.hinten);
    kueche.stapelOrt(a.teller);
    const rand = a.rand + (feier && gaeste.length > 2 ? 0.32 : 0);
    let oben = 0;
    gaeste.forEach((g, i) => {
      const [x, h] = a.orte[i];
      g.hinten = !!h; // vorn wächst das Schild nach oben, sonst verschwände es hinter dem Bedienfeld
      g.schild.classList.toggle("hinten", g.hinten);
      g.m.gruppe.position.set(x, h ? 1.55 : -0.45, h ? -2.7 : 0);
      oben = Math.max(oben, g.m.gruppe.position.y + g.m.scheitel);
      g.anker = h ? [x, 1.68, -0.3] : [x, 0.1, 2.8];
    });
    w.zeige({ min: [-rand, -0.42, 0], max: [rand, oben + 0.1, 2], richtung: [0, 0.2, 1], rand: [6 + frei0, 6, 8, 6] }, dauer);
  }
  r.beiMass(() => stelle(feier ? 0.4 : 0));
  w.jeBild((dt, zeit) => {
    for (const g of gaeste) {
      g.m.bild(dt, zeit);
      const p = w.schirm(g.anker);
      g.schild.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, ${g.hinten ? "-50%" : "calc(-100% + 14px)"})`;
    }
  });

  // ---------- Mienen ----------
  const ruhe = (g) => {
    if (g.satt) return g.m.laune("satt"), g.m.schau(null), g.m.schnuppere(false);
    const dran = g.i === gewaehlt;
    g.m.laune(dran && g.lockt ? "neugierig" : "ruhig");
    g.m.schau(dran && g.lockt ? new T.Vector3(g.m.gruppe.position.x * 0.4, -1.5, 6) : null);
    g.m.schnuppere(dran && g.lockt);
  };
  const freut = (g) => g.m.laune("strahlt", { eng: gaeste.length > 2 ? 1 : 0 });
  const mund = (g, tiefer) => g.m.maulOrt(tiefer);
  /** Flugbahn: eine Parabel von a nach b, hoch = Scheitel über der Verbindung */
  function flug(k, a, b, dauer, hoch, dreh, gross, kurve = KURVE.gerade) {
    return w.lauf(dauer, (t) => {
      k.position.lerpVectors(a, typeof b === "function" ? b() : b, t);
      k.position.y += hoch * 4 * t * (1 - t);
      k.rotation.set(dreh[0] * t, dreh[1] * t, dreh[2] * t);
      k.scale.setScalar(gross[0] + (gross[1] - gross[0]) * t);
    }, kurve);
  }

  const s = {
    w,
    gaeste: () => gaeste,
    /** Neue Runde: arten = Namen aus arten.js. Räumt alles Laufende weg. */
    decke(arten) {
      lauf++;
      for (const k of [...kekse]) keksWeg(k);
      for (const g of gaeste) w.entsorge(g.m.gruppe), g.schild.remove();
      gewaehlt = 0;
      feier = false;
      gaeste = arten.map((id, i) => {
        const m = baueMonster(ARTEN[id]),
          schild = document.createElement("div");
        schild.className = "schild";
        schild.innerHTML = `<b>${ARTEN[id].name}</b>`;
        schilder.append(schild);
        w.szene.add(m.gruppe);
        // Trefferfläche, größer als das Monster
        const t = new T.Mesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ visible: false }));
        t.scale.set(m.breite + 0.5, m.hoehe / 2 + 0.6, 1.2);
        t.position.set(0, m.hoehe / 2 + 0.2, 0.4);
        m.gruppe.add(t);
        return { m, schild, i, satt: false, lockt: false, anker: [0, 0, 0] };
      });
      stelle();
      gaeste.forEach((g) => ruhe(g));
      s.waehle(0);
    },
    portionen: (n) => kueche.portionen(n),
    platzOben(px) {
      if (px === frei0) return;
      frei0 = px;
      void stelle(0.25);
    },
    waehle(i) {
      gewaehlt = i;
      for (const g of gaeste) {
        g.schild.classList.toggle("an", g.i === i);
        if (!g.frei) ruhe(g);
      }
    },
    /** Es liegt eine Zahl bereit: Wer dran ist, schnuppert */
    lockt(an) {
      for (const g of gaeste) {
        g.lockt = an;
        if (!g.frei) ruhe(g);
      }
    },
    /** Beim Ziehen: Das Monster unter dem Finger reißt das Maul auf */
    zielt(i) {
      for (const g of gaeste) {
        if (g.satt || g.frei) continue;
        if (g.i === i) g.m.laune("auf", { auf: 0.75 });
        else ruhe(g);
      }
    },
    schild(i, html) {
      gaeste[i].schild.innerHTML = html;
    },
    /** Monster unter dem Zeiger oder null */
    unter(e) {
      const d = w.treffer(e, gaeste.map((g) => g.m.gruppe));
      return d ? gaeste.findIndex((g) => g.m.gruppe === d.ding) : null;
    },
    /** Monster, dessen Maul dem Bildpunkt am nächsten ist */
    naechstes(x, y, darf) {
      let best = null;
      for (const g of gaeste) {
        if (!darf(g.i)) continue;
        const p = w.schirm(mund(g)),
          d = Math.hypot(p.x - x, (p.y - y) * 0.6);
        if (!best || d < best.d) best = { i: g.i, d };
      }
      return best?.i ?? null;
    },
    maulPunkt: (i) => w.schirm(mund(gaeste[i])),
    /** Zahl fliegt von einem Bildpunkt ins Maul und wird gekaut */
    async wirf(i, ziffern, von, tempo = 1) {
      const g = gaeste[i],
        l = lauf,
        k = baueKeks(ziffern),
        a = w.aufEbene({ clientX: von.x, clientY: von.y }, 7, [0, 0, 1]) ?? new T.Vector3(0, -1.5, 7),
        // nah an der Kamera, damit der Keks über die Tischkante kommt
        m0 = 1 / (0.8 * ziffern.length);
      g.frei = true;
      g.m.schnuppere(false);
      g.m.schau(a);
      g.m.laune("auf");
      r.klang.wusch();
      const schau = w.jeBild(() => g.m.schau(k.position.clone()));
      await flug(k, a, () => mund(g, 0.25), 0.62 * tempo, 1.15, [-0.5, 0.25, a.x < g.m.gruppe.position.x ? -0.35 : 0.35],
      [0.75, Math.min(0.75, 1.25 * m0 * g.m.art.maul.b)]);
      schau();
      if (l !== lauf) return;
      keksWeg(k);
      g.m.schau(null);
      g.m.laune("kaut");
      kruemel(mund(g, -0.2).toArray(), 10);
      for (let j = 0; j < 4; j++) {
        r.klang.rausch({ dauer: 0.11, staerke: 0.2, von: 1500 - j * 180, guete: 1.6 });
        await w.warte(0.19 * tempo);
        if (l !== lauf) return;
        if (j === 1) kruemel(mund(g, -0.2).toArray(), 6);
      }
    },
    async schmeckt(i, anzahl, tempo = 1) {
      const g = gaeste[i],
        l = lauf;
      g.m.voll(anzahl);
      freut(g);
      r.klang.fang(2);
      r.klang.ton(784, { dauer: 0.3, nach: 0.1 });
      await w.lauf(0.62 * tempo, (k) => (g.m.leib.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.2 * (1 - k * 0.5)), KURVE.gerade);
      if (l !== lauf) return;
      await w.warte(0.12 * tempo);
      frei(g, l);
    },
    async spuckt(i, ziffern, tempo = 1) {
      const g = gaeste[i],
        l = lauf;
      g.m.laune("ekel");
      r.klang.ton(150, { dauer: 0.4, staerke: 0.16, bis: 95, art: "sawtooth" });
      await w.warte(0.42 * tempo);
      if (l !== lauf) return;
      g.m.laune("spuckt");
      r.klang.rausch({ dauer: 0.35, staerke: 0.3, von: 700, bis: 2600 });
      const k = baueKeks(ziffern),
        a = mund(g, 0.1),
        x = g.m.gruppe.position.x,
        offen = kueche.pfannen.filter((p) => Math.abs(p.ort.x) < staffel.rand + 0.4),
        pf = offen.reduce((b, p) => (Math.abs(Math.abs(p.ort.x - x) - 2) < Math.abs(Math.abs(b.ort.x - x) - 2) ? p : b)),
        s0 = Math.sign(pf.ort.x - x) || 1;
      kruemel(a.toArray(), 12);
      await flug(k, a, pf.ort, 0.78 * tempo, staffel.hinten && x === 0 ? 0.9 : 1.5, [0, 0, -s0 * Math.PI * 4], [0.35, 0.8]);
      if (l !== lauf) return;
      keksWeg(k);
      kueche.stosse(pf, s0 * 0.42);
      kruemel(pf.ort.toArray(), 26);
      r.klang.glocke(392);
      r.klang.klack();
      await w.warte(0.25 * tempo);
      frei(g, l);
    },
    /** Regel erraten: große Freude, dann satt und zufrieden */
    async satt(i) {
      const g = gaeste[i],
        l = lauf;
      g.frei = true;
      g.satt = true;
      g.schild.classList.add("satt");
      g.m.schau(null);
      g.m.schnuppere(false);
      freut(g);
      r.klang.jubel();
      const p = g.m.gruppe.position;
      w.funken([p.x, p.y + g.m.hoehe + 0.2, p.z + 1], [0xffd257, 0xf48bb0, 0x43c6bb, 0xfff8e9, 0xf79a45],
        { n: 40, tempo: 4, dauer: 1.3, groesse: 0.16, schwere: 7 });
      await w.lauf(1.15, (k) => {
        g.m.leib.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.55 * (1 - k * 0.6);
      }, KURVE.gerade);
      if (l !== lauf) return;
      r.klang.ton(120, { dauer: 0.32, staerke: 0.16, bis: 70, art: "sawtooth" });
      frei(g, l);
    },
    /** Falscher Tipp: Kopfschütteln */
    async schmollt(i) {
      const g = gaeste[i],
        l = lauf;
      g.frei = true;
      g.m.schau(null);
      g.m.laune("boese");
      r.klang.schade();
      await w.lauf(0.7, (k) => (g.m.leib.position.x = Math.sin(k * Math.PI * 6) * 0.12 * (1 - k)), KURVE.gerade);
      if (l === lauf) frei(g, l);
    },
    /** Das Monster holt sich selbst eine Zahl: Sie kommt von oben */
    async holt(i, ziffern) {
      const f = r.frei(),
        p = w.schirm(mund(gaeste[i])),
        q = r.$("bild").getBoundingClientRect();
      await s.wirf(i, ziffern, { x: q.left + Math.min(f.x + f.b - 40, p.x + 120), y: q.top + f.y + 10 });
    },
    traurig() {
      for (const g of gaeste) if (!g.satt) (g.frei = true), g.m.laune("traurig"), g.m.schau(null);
    },
    jubel() {
      feier = true;
      void stelle(0.4);
      for (const g of gaeste) (g.frei = true), freut(g);
      const b = staffel.rand;
      if (!w.ruhig) for (const x of [-b * 0.6, 0, b * 0.6]) w.funken([x, 3.4, 1.5], [0xffd257, 0xf48bb0, 0x43c6bb, 0xfff8e9, 0x9c74e0],
        { n: 40, tempo: 3.4, dauer: 1.8, groesse: 0.17, schwere: 4 });
    },
    beende() {
      lauf++;
      for (const m of zifferMat.values()) m.map.dispose(), m.dispose();
      w.beende();
    },
  };
  function frei(g, l) {
    if (l !== lauf) return;
    g.frei = false;
    g.m.leib.position.set(0, 0, 0);
    ruhe(g);
  }
  return s;
}
