// 3D-Bühne der Saftbude: Krüge auf der Theke, Kellen an der Schiene, Bärin und Dachs. Kennt keine Regeln, bekommt gesagt, was passiert.
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { baueBaerin, baueDachs } from "./figuren.js";
import { baueKulisse } from "./kulisse.js";
import { baueKelle, baueKrug, baueRollhaken, baueSchnitt, KRUGHOCH, saft } from "./modelle.js";
import { baueHaken } from "./haken.js";

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0x7d6f8c, umgebung: 0.36, oeffnung: 22, schatten: 11,
      sonne: { farbe: 0xffe2b8, staerke: 2.1, ort: [-5, 13, 12] }, licht: { oben: 0xffeedb, unten: 0x8d6a58, staerke: 1.05 },
    }),
    T = w.THREE,
    kulisse = baueKulisse(w),
    baerin = baueBaerin(),
    dachs = baueDachs(),
    haken = baueHaken();
  w.szene.add(baerin.g, dachs.g);
  kulisse.oben.add(haken.g);
  let kruege = [], // { bau, ort, treffer, fassteil }
    kellen = [], // sichtbare Kellen: [dran, nächste …]
    alle = new Set(), // auch die am Haken und die, die gerade gießen oder hinausfahren
    amHaken = null,
    lage = null,
    gewaehlt = "kelle",
    lauf = 0,
    schnitt = null,
    lose = new Set(), // Dinge, die beim Neubeginn weg müssen
    trinkt = Promise.resolve(),
    wartend = 0,
    nebel = false,
    aus = false, // verloren: Die Gesichter bleiben traurig
    klein = false; // Handy: auf den Krügen nur das Ergebnis
  const dazu = (d) => (w.szene.add(d), lose.add(d), d),
    weg = (d) => (lose.delete(d), w.entsorge(d));

  // ---------- Aufstellung ----------
  function aufstellung(n) {
    const f = r.frei(), v = f.b / f.h, H = r.$("blatt").clientHeight;
    if (H < 470 && v > 1) { // Handy quer: nur Krüge und Kellen
      const a = 2.42, h = ((n - 1) * a) / 2, halb = Math.max(h + 1.3, 3.75);
      return { orte: Array.from({ length: n }, (_, i) => [i * a - h, 0, 0]), schiene: 5.0, kelle: [-halb * 0.27, 1.1],
        next: [halb * 0.22, halb * 0.29, 1], haken: -halb * 0.76, laterne: 30,
        baer: [-halb - 1.3, -0.3, -1.9, 0.9], dachs: [halb + 1.2, -0.2, -1.9, 0.9], min: [-halb, -0.12, 0.5], max: [halb, 5.28, 0.5],
          rand: [0, 4, 2, 4] };
    }
    if (v > 1.15) {
      const a = 2.62, h = ((n - 1) * a) / 2, aus = n > 3 ? 7.55 : 6.9, fig = aus - 1.5;
      return { orte: Array.from({ length: n }, (_, i) => [i * a - h, 0, 0]), schiene: 6.15, kelle: [-0.35, 1.22], next: [2.35, 1.42, 0.92],
        haken: -3.0, laterne: aus - 0.55,
        baer: [-fig, -0.5, -1.7, 0.94], dachs: [fig, -0.35, -1.6, 0.98], min: [-aus, -0.85, 0.5], max: [aus, 6.75, 0.5], rand: [0, 6, 0, 6] };
    }
    // Am Handy ist hochkant Luft übrig: Dort hängt die Schiene höher und die Figuren bleiben frei
    const luft = Math.min(1.15, Math.max(0, 7.6 / v - 9.5)), schiene = 8.1 + luft, max = [3.85, 8.7 + luft, 0.5],
      oben = { kelle: [-0.95, 1.22], next: [0.78, 1.2, 1.05], haken: -2.75, schiene, laterne: 30, max };
    if (n < 4) {
      const a = 2.42, h = ((n - 1) * a) / 2;
      return { ...oben, orte: Array.from({ length: n }, (_, i) => [i * a - h, 0, 0]), bord: 1.75, tief: -1.35,
        baer: [-1.85, 1.05, -2.0, 0.86 + 0.09 * luft], dachs: [1.85, 1.3, -1.9, 0.92 + 0.05 * luft],
        min: [-3.75, -0.7, 0.5], rand: [0, 0, 0, 0] };
    }
    return { ...oben, orte: [[-2.42, 0, 0.35], [0, 0, 0.35], [0, 2.75, -1.7], [2.42, 2.75, -1.7]], bord: 2.75, tief: -1.4,
      baer: [-2.45, 2.2, -2.1, 0.71 + 0.1 * luft],
      dachs: [2.45, -0.15, -0.35, 0.84], min: [-3.8, -0.6, 0.5], rand: [0, 0, 0, 0] };
  }
  /** Hier hängt eine Kelle, wenn sie nicht unterwegs ist. ort: Dort liegt ihr Ring im Haken */
  function platz(k) {
    const hell = k.hell ?? 0, [x, s] = lage.kelle, [n0, ab, ns] = lage.next, gross = s * (0.86 + 0.14 * hell);
    if (k === amHaken) return { ort: haken.mulde(), gross: gross * 0.92 };
    const i = kellen.indexOf(k);
    // Die gewählte Kelle hängt an einem etwas längeren Seil
    return i ? { ort: [n0 + (i - 1) * ab, lage.schiene - 0.48, 0.35], gross: ns } : { ort: [x, lage.schiene - 0.5 - 0.15 * hell, 0.1], gross };
  }
  /** Linker und rechter Bildrand auf Höhe der Schiene */
  function bildrand() {
    const p = [0, lage.schiene, 0], x = w.schirm(p).x, m = w.massstab(p), l = -x / m, re = (r.$("blatt").clientWidth - x) / m;
    return Number.isFinite(l + re) ? [l, re] : [-8, 8];
  }
  function stelle() {
    if (!kruege.length) return;
    lage = aufstellung(kruege.length);
    kruege.forEach((k, i) => {
      k.ort = lage.orte[i];
      if (!k.unterwegs) k.bau.g.position.set(...k.ort);
      k.treffer.position.set(k.ort[0], k.ort[1] + 1.2, k.ort[2]);
    });
    haken.g.position.set(lage.haken, 0, 0.62);
    const fig = (f, [x, y, z, s], dreh) => (f.g.position.set(x, y, z), f.g.scale.setScalar(s), (f.g.rotation.y = dreh));
    fig(baerin, lage.baer, lage.baer[0] < -3 ? 0.32 : 0.12);
    fig(dachs, lage.dachs, lage.dachs[0] > 3 ? -0.36 : -0.14);
    kulisse.stelle({ y: lage.schiene, laterne: lage.laterne, bord: lage.bord ?? null, tief: lage.tief, 
      nebel: nebel ? lage.next[0] + 0.6 * lage.next[2] + 1.75 : null }); // die eine sichtbare Kelle bleibt klar
    const eng = r.$("blatt").clientHeight < 470 || r.$("blatt").clientWidth < 560;
    if (eng !== klein) {
      klein = eng;
      for (const k of kruege) if (k.text) k.bau.schreibe(k.text, 1, klein);
    }
    if (schnitt) schnitt.m.position.copy(schnittOrt(schnitt.i));
    w.zeige({ min: lage.min, max: lage.max, richtung: [0, 0.13, 1], rand: lage.rand });
  }
  r.beiMass(stelle);
  const schnittOrt = (i) => new T.Vector3(kruege[i].ort[0], kruege[i].ort[1] + 1.5, kruege[i].ort[2] + 1.15);

  const ziel = new T.Vector3(), oese = new T.Vector3();
  w.jeBild((dt, t) => {
    baerin.bild(dt, t);
    dachs.bild(dt, t);
    haken.bild(dt, t);
    if (lage) for (const k of alle) haengt(k, dt, t);
  });
  /** Ein Bild für eine Kelle: an ihren Platz, Haken und Seil hinterher, dazu ein kleines Pendeln um den Haken */
  function haengt(k, dt, t) {
    const g = k.bau.g, p = g.position, vorn = k === amHaken ? gewaehlt === "haken" : k === kellen[0] && gewaehlt === "kelle",
      amBrett = k === amHaken && !k.fliegt;
    k.hell += ((vorn ? 1 : 0) - k.hell) * Math.min(1, dt * 10);
    if (k.zieht) p.lerp(ziel.set(...k.zieht), 1 - Math.exp(-dt * 24));
    else if (!k.fliegt) {
      const h = platz(k);
      p.set(...h.ort);
      g.scale.setScalar(h.gross);
    }
    // Wer anfährt oder bremst, lässt die Kelle nachschwingen
    const d = Math.min(dt, 0.03) || 0.016, v = Math.max(-14, Math.min(14, (p.x - (k.x ?? p.x)) / d));
    k.x = p.x;
    k.w += (-150 * k.a - 9 * k.w) * d - (v - k.v) * 0.09;
    k.v = v;
    k.a = Math.max(-0.2, Math.min(0.2, k.a + k.w * d));
    const ruhe = w.ruhig ? 0 : Math.sin(t * 1.6 + k.takt) * 0.018;
    g.rotation.set(0, 0, k.kipp + (k.a + ruhe) * Math.max(0, 1 - Math.abs(k.kipp)));
    // Am Brett trägt der Messinghaken, der Rollhaken wartet so lange dahinter
    k.greif = Math.max(0, Math.min(1, k.greif + (amBrett ? -dt : dt) / 0.07));
    k.roll.g.visible = k.greif > 0.02;
    const m = (a, b) => a + (b - a) * k.greif, amSchild = haken.g.visible ? Math.max(0, Math.min(1, (1.3 - Math.abs(p.x - lage.haken)) / 0.4)) : 0;
    const x = m(lage.haken, p.x), z = m(0, p.z - Math.max(0, p.z - 0.3) * amSchild); // hinter dem Brett
    if (k.halt > 0) oese.set(-k.seite * k.bau.oese[0], k.bau.oese[1], 0).multiplyScalar(g.scale.x).applyEuler(g.rotation).add(p);
    // Neigt sich die Kelle, steht die Hülse zwischen Topf und Stielende, näher am schweren Topf
    k.roll.stelle([x, m(lage.schiene - 0.15, p.y), z], lage.schiene, x - 0.65 * Math.sin(k.kipp) * k.bau.topf * g.scale.x, oese, k.halt);
  }
  /** Kelle zu wohin() = { ort, gross } fahren. Eine spätere Bewegung löst die frühere ab. Antwort: angekommen? */
  function bewege(k, wohin, dauer, { kurve = KURVE.sanft, bogen = 0, vor = 0, nach = 0, dabei } = {}) {
    const nr = ++k.nr, p = k.bau.g.position.clone(), s = k.bau.g.scale.x;
    k.fliegt = true;
    k.zieht = null;
    return w.lauf(dauer, (t) => {
      if (k.nr !== nr) return;
      const z = wohin();
      k.bau.g.position.set(p.x + (z.ort[0] - p.x) * t, p.y + (z.ort[1] - p.y) * t + bogen * 4 * t * (1 - t),
        p.z + (z.ort[2] - p.z) * (vor ? t ** 5 : t) + vor * 4 * t * (1 - t));
      k.bau.g.scale.setScalar(s + (z.gross - s) * t);
      dabei?.(t);
    }, kurve, nach).then(() => k.nr === nr);
  }
  const heim = (k, dauer, o) => bewege(k, () => platz(k), dauer, o).then((da) => (da && (k.fliegt = false), da));
  /** Leere Kelle: aufrichten, hoch zur Schiene und hinter den anderen nach links hinaus */
  function hinaus(k) {
    const g = k.bau.g, p = g.position.clone(), kipp = k.kipp, x1 = bildrand()[0] - 0.9, D = 0.32 + (p.x - x1) / 24, nr = ++k.nr;
    return w.lauf(D, (t) => {
      if (k.nr !== nr) return;
      const s = t * D, hoch = KURVE.sanft(Math.min(1, s / 0.28)), v = Math.max(0, (s - 0.1) / (D - 0.1)), x = p.x + (x1 - p.x) * v ** 1.7;
      const vorn = Math.min(1, Math.max(0, lage.haken - 1 - x)); // hinter dem Haken vorbei, vor der Laterne
      k.kipp = kipp * (1 - hoch);
      k.bau.schild.rotation.z = -k.kipp;
      k.bau.schild.scale.setScalar(Math.max(0.001, 1 - s / 0.12)); // leer: Die Zahl gilt nicht mehr und verdeckt keine andere
      k.halt = 1 - KURVE.sanft(Math.min(1, Math.max(0, s - 0.16) / 0.12)); // erst loslassen, wenn sie wieder gerade hängt
      g.position.set(x, p.y + (lage.schiene - 0.42 - p.y) * hoch, p.z + (-0.55 + 0.9 * vorn - p.z) * hoch);
    }, KURVE.gerade).then(() => (alle.delete(k), weg(k.bau.g), weg(k.roll.g)));
  }

  // ---------- Teile ----------
  const treffStoff = new T.MeshBasicMaterial({ visible: false });
  function kelleNeu(k) {
    const bau = baueKelle(k, k.w / 120), t = new T.Mesh(new T.BoxGeometry(1.35, 2.8, 0.8), treffStoff), roll = baueRollhaken();
    t.position.set(0, -0.77, 0.5);
    bau.g.add(t);
    dazu(bau.g);
    dazu(roll.g);
    // nr: laufende Bewegung, kipp: Neigung beim Gießen, seite: dorthin zeigt dabei der Stiel, halt: zweites Seil am Topf,
    // a, w, v: Pendeln, greif: Rollhaken trägt (1) oder wartet (0)
    const neu = { bau, k, roll, fliegt: false, zieht: null, nr: 0, hell: 0, kipp: 0, seite: 1, halt: 0,
      a: 0, w: 0, v: 0, greif: 1, takt: alle.size * 1.3 };
    alle.add(neu);
    return neu;
  }
  const groesse = (fasst) => ({ 90: 0.88, 120: 1, 150: 1.1 })[fasst] ?? 1;
  function krugNeu(i) {
    const k = kruege[i], bau = baueKrug(k.fassteil, groesse(k.fasst));
    dazu(bau.g);
    bau.g.position.set(...k.ort);
    k.bau = bau;
    k.text = null;
    return bau;
  }
  /** Neuer leerer Krug kommt von unten hinter der Theke hervor und hüpft an seinen Platz */
  function krugHolen(i, nach = 0) {
    const k = kruege[i], bau = krugNeu(i);
    k.unterwegs = true;
    bau.g.scale.setScalar(0.01);
    return w.fahre(bau.g, { gross: 1, ort: k.ort, bogen: 0.5 }, 0.34, KURVE.raus, nach).then(() => (k.unterwegs = false));
  }

  const mundDachs = () => {
    const s = dachs.g.scale.x;
    return new T.Vector3(-0.62 * s, 2.15 * s, 1.45 * s).applyEuler(dachs.g.rotation).add(dachs.g.position);
  };
  /** Der volle Krug wandert zum Dachs. Läuft nebenher, zwei Krüge nacheinander warten aufeinander */
  function bringe(bau, stufe) {
    const meine = lauf;
    wartend++;
    trinkt = trinkt.then(async () => {
      if (meine !== lauf) return;
      const flott = wartend > 1 ? 0.6 : 1, z = mundDachs(), s = 0.62;
      dachs.laune("will", 9);
      await w.fahre(bau.g, { ort: [z.x, z.y - 0.7, z.z], gross: s, bogen: 0.9 }, 0.5 * flott);
      if (meine !== lauf) return;
      dachs.laune("trinkt");
      r.klang.rausch({ dauer: 0.7 * flott, staerke: 0.05, von: 420, bis: 900, guete: 4 });
      await w.fahre(bau.g, { dreh: [-1.25, 0, 0.35], ort: [z.x + 0.18, z.y - 0.55, z.z - 0.05] }, 0.24 * flott);
      await w.warte(0.55 * flott);
      if (meine !== lauf) return;
      bau.schaum.visible = false;
      dachs.laune(stufe > 1 ? "jubel" : "satt", 1.1);
      await w.fahre(bau.g, { ort: [z.x - 0.2, z.y - 2.6, z.z + 0.1], dreh: [0.4, 0, 0.6], gross: 0.4 }, 0.28, KURVE.rein);
      weg(bau.g);
    }).then(() => void wartend--);
  }

  function scherben(ort, saefte, g) {
    const n = 20, geo = new T.TetrahedronGeometry(0.34, 0), st = new T.MeshStandardMaterial({ color: 0x2f4c57, roughness: 0.45, flatShading: true }),
      netz = new T.InstancedMesh(geo, st, n), d = new T.Object3D(), c = new T.Color();
    const teile = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, y = 0.3 + Math.random() * 1.8;
      netz.setColorAt(i, c.set(i % 5 === 0 ? 0xc98350 : 0xffffff));
      return { p: [Math.cos(a) * 0.95 * g, y * g, Math.sin(a) * 0.95 * g],
        v: [Math.cos(a) * (1.6 + Math.random() * 2), 1.6 + Math.random() * 3.2, Math.sin(a) * 1.3 + 1.1],
          r: [Math.random() * 6, Math.random() * 6, 5 - Math.random() * 10],
        s: [0.7 + Math.random() * 0.9, 0.5 + Math.random() * 0.7, 0.35] };
    });
    netz.castShadow = true;
    netz.frustumCulled = false;
    dazu(netz);
    const D = 1.5;
    w.lauf(D, (k) => {
      const t = k * D;
      teile.forEach((s, i) => {
        const vy = s.v[1], boden = 0.12, t1 = (vy + Math.sqrt(vy * vy + 2 * 15 * (s.p[1] - boden))) / 15, tt = Math.min(t, t1), rutsch = tt
          + Math.min(0.18, Math.max(0, t - t1)) * 0.5;
        const y = t < t1 ? s.p[1] + vy * t - 7.5 * t * t : boden + Math.max(0, 0.9 * (t - t1) - 5 * (t - t1) ** 2);
        d.position.set(ort[0] + s.p[0] + s.v[0] * rutsch, ort[1] + y, ort[2] + s.p[2] + s.v[2] * rutsch);
        d.rotation.set(s.r[0] + s.r[2] * tt, s.r[1], s.r[2] * tt);
        const g2 = g * (k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1);
        d.scale.set(s.s[0] * g2, s.s[1] * g2, s.s[2] * g2);
        d.updateMatrix();
        netz.setMatrixAt(i, d.matrix);
      });
      netz.instanceMatrix.needsUpdate = true;
    }, KURVE.gerade).then(() => weg(netz));
    w.funken([ort[0], ort[1] + 1.2 * g, ort[2] + 0.4], saefte, { n: 46, tempo: 4.4, dauer: 0.9, groesse: 0.17, schwere: 13 });
    // Pfütze
    const pf = dazu(new T.Mesh(new T.CircleGeometry(1.25 * g, 40),
      new T.MeshStandardMaterial({ color: saefte.at(-1), roughness: 0.12, transparent: true, opacity: 0.85 })));
    pf.rotation.x = -Math.PI / 2;
    pf.position.set(ort[0], ort[1] + 0.015, ort[2] + 0.25);
    w.lauf(2.6, (k) => {
      const e = Math.min(1, k * 7);
      pf.scale.set(0.3 + 0.75 * e, (0.3 + 0.75 * e) * 0.62, 1);
      pf.material.opacity = 0.85 * (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
    }, KURVE.gerade).then(() => weg(pf));
  }

  const s = {
    w, baerin, dachs,
    kruege: () => kruege,
    /** Neuer Abend. l: { kruege: [{ fasst, fassteil }], kellen, haken, nebel } */
    decke(l) {
      lauf++;
      w.stopp();
      for (const d of [...lose]) weg(d);
      alle.clear();
      schnitt = amHaken = null;
      aus = false;
      trinkt = Promise.resolve();
      wartend = 0;
      nebel = !!l.nebel;
      gewaehlt = "kelle";
      lage = aufstellung(l.kruege.length);
      kruege = l.kruege.map((k, i) => ({ ...k, ort: lage.orte[i], bau: null, unterwegs: false }));
      kruege.forEach((k, i) => {
        krugNeu(i);
        k.treffer = dazu(new T.Mesh(new T.BoxGeometry(2.4, 2.9, 1.8), treffStoff));
      });
      kellen = l.kellen.map(kelleNeu);
      kellen[0].hell = 1;
      haken.g.visible = l.haken;
      haken.frei(true);
      baerin.laune("froh");
      dachs.laune("froh");
      stelle();
    },
    /** Welche Kelle wird gegossen: "kelle" oder "haken" */
    waehle(was) {
      gewaehlt = was;
    },
    schreibe(i, was, fort = 1) {
      kruege[i].text = was;
      kruege[i].bau.schreibe(was, fort, klein);
    },
    /** Kreide schreibt das Ergebnis hin */
    async rechne(i, was) {
      const b = kruege[i].bau;
      kruege[i].text = was;
      await w.lauf(0.26, (k) => b.schreibe(was, k, klein), KURVE.gerade);
    },
    /** Kelle (oder die vom Haken) in Krug i gießen; naechste: Kelle, die an der Schiene dazukommt, oder null */
    async giesse(i, vomHaken, naechste) {
      if (schnitt) await (schnitt.i === i ? s.schnittZu() : void s.schnittZu()); // in denselben Krug: erst muss der neue dastehen
      const k = vomHaken ? amHaken : kellen.shift(), krug = kruege[i], b = k.bau, gr = lage.kelle[1] * 0.92, hebel = -b.topf * gr, R = b.R * gr,
        seite = (k.seite = krug.ort[0] > 0.5 && !nebel ? -1 : 1), // rechts zeigt der Stiel zur Mitte, bei Nebel bleibt die Zahl davor
        neigung = lage.schiene < 5.5 ? 1.05 : 1.3; // höchstens 75 Grad: Das Stielende bleibt über dem Topf
      k.fliegt = true;
      if (vomHaken) {
        amHaken = null;
        haken.frei(true);
      }
      const rand = () => krug.ort[1] + krug.bau.rand,
        // Mitte des Kellentopfs seitlich über der Öffnung. Am Handy quer hängen die wartenden Kellen ebenso tief: Dort gießt sie davor
        topf = () => [krug.ort[0] - 0.4 * seite * gr, Math.min(rand() + 1.0, lage.schiene - 0.42 - hebel), krug.ort[2] + (lage.schiene < 5.5 ? 1 : 0.1)],
        // Ring der Kelle, wenn sie sich um a um ihren Topf neigt: Der Rollhaken fährt mit, das Seil gibt nach
        ring = (a) => (([x, y, z]) => [x - Math.sin(a) * hebel, y + Math.cos(a) * hebel, z])(topf());
      // Gießt die Kelle rechts und hoch, kommt ihr die nächste entgegen: Dann wartet die, bis der Saft drin ist. Gleich daneben wartet sie kürzer
      const dx = krug.ort[0] - lage.kelle[0], hoch = lage.schiene - rand() < 4.2;
      if (!vomHaken) s.ruecke(naechste, hoch && dx > 0 ? 0.56 : hoch && dx > -1.7 ? 0.44 : 0.24);
      r.klang.wusch();
      // Zu einem Krug weiter hinten fährt sie erst vor den wartenden Kellen vorbei. Unterwegs kommt das zweite Seil an den Topf
      await bewege(k, () => ({ ort: ring(0), gross: gr }), vomHaken ? 0.32 : 0.28,
        { vor: krug.ort[2] < -1 ? 0.9 : 0, dabei: (t) => (k.halt = Math.max(0, (t - 0.3) / 0.7)) });
      const strahl = dazu(new T.Mesh(new T.CylinderGeometry(0.1, 0.065, 1, 12), new T.MeshStandardMaterial({ color: b.farbe, roughness: 0.2 })));
      strahl.visible = false;
      let klang = false;
      await w.lauf(0.36, (t) => {
        const a = -neigung * seite * KURVE.sanft(Math.min(1, t * 1.6));
        k.kipp = a;
        b.schild.rotation.z = -a; // die Zahl bleibt lesbar
        b.g.position.set(...ring(a));
        const an = t > 0.36 && t < 0.97;
        strahl.visible = an;
        if (!an) return;
        if (!klang) (klang = true), r.klang.rausch({ dauer: 0.32, staerke: 0.13, von: 700, bis: 1500, guete: 2 });
        b.spiegel.visible = false;
        // Der Saft läuft über den unteren Rand des Topfs
        const [x, y] = topf(), n = Math.abs(a), sx = x + seite * (R * (0.25 * Math.sin(n) + 0.9 * Math.cos(n)) + 0.09),
          sy = y + R * (0.25 * Math.cos(n) - 0.9 * Math.sin(n)),
          lang = Math.max(0.1, sy - rand() + 0.45);
        strahl.position.set(sx, sy - lang / 2, krug.ort[2] + 0.1);
        strahl.scale.set(1, lang, 1);
      }, KURVE.gerade);
      weg(strahl);
      void hinaus(k);
      w.fahre(krug.bau.leib, { gross: [krug.bau.groesse * 1.03, krug.bau.groesse * 0.97, krug.bau.groesse * 1.03] },
        0.07).then(() => w.fahre(krug.bau.leib, { gross: krug.bau.groesse }, 0.12));
    },
    /** Schiene rückt nach, sobald die Kelle davor aus dem Weg ist */
    ruecke(naechste, nach) {
      if (naechste) {
        const n = kelleNeu(naechste);
        kellen.push(n);
        const h = platz(n);
        n.bau.g.position.set(Math.max(h.ort[0] + 1, bildrand()[1] + 0.7), h.ort[1], h.ort[2]);
        n.bau.g.scale.setScalar(h.gross);
      }
      for (const k of kellen) void heim(k, 0.32, { nach });
    },
    async haenge(naechste) {
      const k = kellen.shift();
      s.ruecke(naechste, 0.1);
      amHaken = k;
      haken.frei(false);
      if (!(await heim(k, 0.32, { bogen: 0.12 }))) return;
      r.klang.klack();
      haken.ruck();
    },
    /** Krug ist genau voll: Schaum, dann ab zum Dachs. stufe: wievielter voller Krug hintereinander */
    async voll(i, stufe) {
      const k = kruege[i], b = k.bau;
      b.schaum.visible = true;
      b.schaum.scale.setScalar(0.01);
      r.klang.fang(Math.min(10, 2 + stufe * 2));
      r.klang.glocke(990 * 2 ** ((stufe - 1) / 6));
      baerin.laune("jubel", stufe > 1 ? 1.6 : 0.9);
      w.funken([k.ort[0], k.ort[1] + b.rand + 0.2, k.ort[2] + 0.3], [0xffe9c9, 0xffffff, 0xffd873],
        { n: stufe > 1 ? 34 : 18, tempo: 3, dauer: 0.7, groesse: 0.13 });
      await w.fahre(b.schaum, { gross: 1 }, 0.26, KURVE.feder);
      await w.warte(0.34);
      bringe(b, stufe);
      void krugHolen(i, 0.12);
    },
    /** Krug läuft über und zerspringt. Der Schnitt bleibt noch stehen, gespielt werden kann schon weiter: Der nächste Zug schließt ihn */
    async platzt(i, was) {
      const k = kruege[i], b = k.bau, saefte = was.schichten.map((x) => x.farbe);
      // Saft läuft außen herunter, der Krug wackelt
      w.funken([k.ort[0], k.ort[1] + b.rand, k.ort[2] + 0.5], [saefte.at(-1)], { n: 26, tempo: 2.2, dauer: 0.6, groesse: 0.17, schwere: 12 });
      r.klang.platsch();
      baerin.laune("schreck", 99);
      if (!wartend) dachs.laune("trist", 99);
      await w.lauf(0.3, (t) => (b.g.rotation.z = Math.sin(t * 34) * 0.05 * t), KURVE.gerade);
      r.klang.wumms();
      r.klang.rausch({ dauer: 0.25, staerke: 0.25, von: 4200, bis: 2500, guete: 2 });
      weg(b.g);
      scherben(k.ort, saefte, b.groesse);
      const m = dazu(baueSchnitt({ ...was, fassteil: k.fassteil, fasst: k.fasst }));
      m.position.copy(schnittOrt(i));
      m.scale.setScalar(0.01);
      const neu = (schnitt = { m, i });
      void w.warte(1.5).then(() => schnitt === neu && baerin.laune("trist", 99));
      void w.warte(6).then(() => schnitt === neu && s.schnittZu());
      await w.fahre(m, { gross: 1 }, 0.3, KURVE.feder, 0.15);
    },
    /** Schnitt schließen, ein neuer Krug kommt. Versprechen: Er steht da */
    schnittZu() {
      if (!schnitt) return;
      const { m, i, weiter } = schnitt;
      schnitt = null;
      if (!aus) baerin.laune("froh");
      if (!aus && !wartend) dachs.laune("froh");
      void w.fahre(m, { gross: 0.01 }, 0.16).then(() => weg(m));
      weiter?.();
      return krugHolen(i, 0.04);
    },
    /** Den Schnitt vor dem Ergebnis eine Weile stehen lassen, ein Tipp kürzt ab */
    schnittWeg: (dauer) => Promise.race([w.warte(dauer), new Promise((ok) => (schnitt ? (schnitt.weiter = ok) : ok()))]),
    feier() {
      baerin.laune("jubel", 3);
      dachs.laune("jubel", 3);
      const h = lage.max;
      for (const x of [-0.5, 0, 0.5]) w.funken([h[0] * x * 1.2, h[1] * 0.62, 1.5], [0xa83252, 0xf6e8cd, 0xffd873, 0x6f9a3c, 0x7a3a86],
        { n: 40, tempo: 5, dauer: 1.7, groesse: 0.2, schwere: 7 });
    },
    trist() {
      aus = true;
      baerin.laune("trist", 99);
      dachs.laune("trist", 99);
    },
    /** Was liegt unter dem Zeiger: { art: "krug", i } | { art: "haken" } | { art: "kelle" } | null */
    unter(e) {
      const ziele = [...kruege.map((k) => k.treffer), ...(haken.g.visible ? [haken.treffer] : []), ...(kellen[0] ? [kellen[0].bau.g] : []),
        ...(amHaken ? [amHaken.bau.g] : [])],
        t = w.treffer(e, ziele);
      if (!t) return null;
      const i = kruege.findIndex((k) => k.treffer === t.ding);
      if (i >= 0) return { art: "krug", i };
      return { art: t.ding === kellen[0]?.bau.g ? "kelle" : "haken" };
    },
    /** Worauf zeigt der Finger mit einer gezogenen Kelle: Krug (auch knapp darüber) oder Haken */
    unterZug(e) {
      const t = w.treffer(e, [...kruege.map((x) => x.treffer), ...(haken.g.visible ? [haken.treffer] : [])]);
      if (t) return t.ding === haken.treffer ? { art: "haken" } : { art: "krug", i: kruege.findIndex((x) => x.treffer === t.ding) };
      const i = kruege.findIndex((x) => {
        const q = w.aufEbene(e, x.ort[2], [0, 0, 1]);
        return q && Math.abs(q.x - x.ort[0]) < 1.2 && q.y > x.ort[1] && q.y < x.ort[1] + 3.1;
      });
      return i < 0 ? null : { art: "krug", i };
    },
    /** Kelle folgt am Seil dem Finger, über Krug i bleibt sie am Rand stehen: Zahl und Schild des Krugs bleiben frei. was: "kelle" oder "haken" */
    ziehe(was, e, i) {
      const k = was === "haken" ? amHaken : kellen[0];
      if (!k) return;
      const Z = 0.8, q = w.aufEbene(e, Z, [0, 0, 1]), gr = k.bau.g.scale.x;
      if (!q) return;
      k.fliegt = true;
      k.nr++;
      const o = kruege[i]?.ort, hoch = 0.95 * Math.min(1, Math.max(0, (lage.schiene - 1.9 - q.y) / 1.6)); // über dem Finger, nicht darunter
      // Am Bildrand und vor dem Bedienfeld bleibt sie ganz im Bild
      const m = w.massstab([q.x, q.y, Z]), px = w.schirm([q.x, q.y, Z]).x, halb = 0.66 * gr * m, innen = Math.max(halb, Math.min(r.frei().b - halb, px));
      const [x, y, z] = o ? [o[0], o[1] + kruege[i].bau.rand + 0.12 + k.bau.tief * gr, o[2] + 0.5]
        : [q.x + (innen - px) / m, q.y + hoch - k.bau.topf * gr, Z];
      // Höher als bis zur Schiene reicht das Seil nicht, nach unten bleibt die Kelle samt Zahl über der Theke
      k.zieht = [x, Math.min(Math.max(y, 0.12 + k.bau.tief * gr), lage.schiene - 0.42), z];
    },
    /** Finger losgelassen, ohne zu gießen: Das Seil holt die Kelle zurück an ihren Platz */
    lassLos(was) {
      const k = was === "haken" ? amHaken : kellen[0];
      if (k) void heim(k, 0.24, { kurve: KURVE.raus });
    },
    /** Krug unter der gezogenen Kelle hebt sich ein wenig */
    ziele(i) {
      kruege.forEach((k, j) => {
        if (!k.unterwegs) k.bau.leib.position.y = j === i ? 0.12 : 0;
      });
    },
    /** Plätze der Krüge [x, y], hochkant bei vier Krügen in zwei Reihen */
    orte: () => kruege.map((k) => k.ort),
    /** Rechteck in Pixeln für den Ring: "kelle", "haken", "naechste" (alle wartenden), { naechste: Nummer ab 0 } oder Nummer des Krugs */
    rechteck(was) {
      if (!lage) return null;
      const ecke = (x0, y0, x1, y1, z) => ((a, b) => ({ x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y }))(w.schirm([x0, y1, z]), w.schirm([x1, y0, z]));
      if (typeof was === "number") return ((o) => ecke(o[0] - 1.12, o[1], o[0] + 1.12, o[1] + KRUGHOCH, o[2] + 0.4))(kruege[was].ort);
      const [x, g] = lage.kelle, y = lage.schiene;
      if (was === "kelle") return ecke(x - 0.75 * g, y - 2.35 * g, x + 0.75 * g, y - 0.1, 0.9);
      if (was === "haken") return ecke(lage.haken - 0.75, y - 2.25, lage.haken + 0.75, y + 0.2, 0.62);
      const n = lage.next, x0 = n[0] + (was.naechste ?? 0) * n[1];
      if (was.naechste !== undefined) return ecke(x0 - 0.62 * n[2], y - 2.3 * n[2], x0 + 0.62 * n[2], y - 0.1, 0.6);
      const q = ecke(lage.next[0] - 0.62 * lage.next[2], y - 2.3 * lage.next[2], lage.next[0] + lage.next[1] * 2 + 0.62 * lage.next[2], y - 0.1, 0.6);
      return { ...q, b: Math.min(q.b, r.$("blatt").clientWidth - 10 - q.x) };
    },
    /** Punkt zum Tippen in Pixeln (Prüfungen) */
    punkt: (was) => ((q) => ({ x: q.x + q.b / 2, y: q.y + q.h / 2 }))(s.rechteck(was)),
    saft,
    beende: () => w.beende(),
  };
  return s;
}
