// Die Zollhalle in 3D: Bänder, Plätze, Hunde, Kraken, Kasse und der Lauf der Koffer. Kennt weder Preise noch Regeln.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { KURVE } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { HOCH, bandStoff, bandWeg, baueBand, baueWeiche, linie, weg } from "./baender.js";
import { baueHund, baueKrake } from "./figuren.js";
import { baueKulisse } from "./kulisse.js";
import { STUECK, baueLadung } from "./ladung.js";

// x läuft mit den Koffern nach rechts, der Ast „bellt“ liegt hinten (−z), „still“ vorn
const MASSE = {
  quer1: { links: -9.4, hund0: -5.6, gabel0: -4.2, ast: -2.3, krake1: -0.7, tor: 4.6, zA: 2.0, sicht: [[-9.2, 0, -4.1], [6.6, 1, 3.5]],
    blick: [0, 1.06, 1], kasse: [-7.9, 3.05, 0.76] },
  hoch1: { links: -6.4, hund0: -3.5, gabel0: -2.3, ast: -0.6, krake1: 0.6, tor: 4.4, zA: 2.7, sicht: [[-6.1, 0, -4.9], [5.4, 1, 4.6]],
    blick: [0, 1.5, 1], kasse: [-4.9, 3.9] },
  quer2: { links: -10.6, hund0: -7.0, gabel0: -5.7, ast: -3.9, krake1: -3.1, hund1: -0.35, gabel1: 0.95, ast2: 2.8, krake2: 4, tor: 8.0, zA: 2.8,
    zB: 1.4,
    sicht: [[-10.4, 0, -5.9], [9.7, 1, 5.1]], blick: [0, 1.12, 1], kasse: [-9.1, 3.9] },
  hoch2: { links: -7.4, hund0: -5.0, gabel0: -3.9, ast: -2.4, krake1: -1.9, hund1: 0.85, gabel1: 1.95, ast2: 3.3, krake2: 3.9, tor: 7.2, zA: 3.9,
    zB: 1.95,
    sicht: [[-7.1, 0, -7.6], [7.1, 1, 6.7]], blick: [0, 1.7, 1], kasse: [-6, 5.6] },
};
const LAGEN = [26, 21, 16, 12, 9, 7, 5, 4]; // Kleidungsstücke je Lage im Haufen
const HINTEN = -1.28; // so weit stehen Hunde und Kraken hinter der Bandmitte

export function baueSzene(r, w) {
  let m = null,
    art = "",
    zwei = false,
    welt = null, // Halle samt Bändern
    hunde = {},
    plaetze = {}, // Ast → { krake, kiste, … }
    gabeln = {}, // "", b, s → { gruppe, weiche }
    gerade = {},
    podeste = {},
    lauf = null,
    auftrag = null, // letzter Lauf mit allen Angaben: Nach dem Drehen läuft er an derselben Stelle weiter
    kasse = null,
    umbau = () => {},
    anlage = null;
  const ladung = baueLadung(w.szene),
    tier = new THREE.Group(); // Hunde bleiben über den Levelwechsel stehen
  w.szene.add(tier);
  for (const n of ["bello", "mimi", "otto", "rosi"]) {
    hunde[n] = { ...baueHund(n), platz: null };
    hunde[n].g.visible = false;
    tier.add(hunde[n].g);
  }

  const hoch = () => {
      const f = r.frei();
      return f.b / Math.max(1, f.h) < 1.45;
    },
    zVon = (p) => (p === "" ? 0 : (p[0] === "b" ? -1 : 1) * m.zA + (p[1] ? (p[1] === "b" ? -1 : 1) * m.zB : 0)),
    xHund = (p) => (p === "" ? m.hund0 : m.hund1),
    xKrake = (p) => (p.length === 1 ? m.krake1 : m.krake2);

  /** Weg bis zu einem Ende der Anlage */
  function wegZu(p, gegabelt) {
    const z = zVon(p[0] ?? ""),
      e = [[m.links - 3, 0], [m.gabel0, 0], [m.ast, z]];
    if (gegabelt && p.length === 2) e.push([m.gabel1, z], [m.ast2, zVon(p)]);
    e.push([m.tor + 16, zVon(p)]);
    return weg(e);
  }

  function podest() {
    const b = new Bau();
    b.rolle(0.62, 0.68, 0.3, 0x8a5c34, { p: [0, 0.15, 0], n: 26 });
    b.ring(0.63, 0.045, 0xf2c14e, { p: [0, 0.27, 0], r: [Math.PI / 2, 0, 0], n: 32 });
    b.rolle(0.55, 0.6, 0.14, 0xb5483a, { p: [0, 0.35, 0], n: 26 });
    // Pfotenabdruck: Hier gehört ein Hund hin
    b.rolle(0.15, 0.15, 0.012, 0xf6e3c0, { p: [0, 0.426, 0.08], s: [1.15, 1, 0.95], n: 18 });
    for (const [x, z] of [[-0.2, -0.1], [-0.07, -0.21], [0.07, -0.21], [0.2, -0.1]]) b.rolle(0.062, 0.062, 0.012, 0xf6e3c0,
      { p: [x, 0.426, z], n: 12 });
    return b.netz();
  }
  function kiste() {
    const b = new Bau();
    b.kasten(1.0, 0.08, 0.72, 0x9b6b3f, { p: [0, 0.06, 0] });
    for (const z of [-0.37, 0.37]) for (const y of [0.18, 0.42]) b.kasten(1.08, 0.19, 0.05, 0xc09055, { p: [0, y, z] });
    for (const x of [-0.53, 0.53]) for (const y of [0.18, 0.42]) b.kasten(0.05, 0.19, 0.72, 0xb28247, { p: [x, y, 0] });
    for (const x of [-0.5, 0.5]) for (const z of [-0.34, 0.34]) b.kasten(0.09, 0.56, 0.09, 0x8a5c34, { p: [x, 0.28, z] });
    return b.netz();
  }
  /** Kasse: ein Glas auf der Waage mit Münzen, der Messingring zeigt das Ziel */
  function baueKasse() {
    const g = new THREE.Group(),
      b = new Bau(),
      HOEHE = 2.5;
    b.rolle(0.86, 0.95, 0.24, 0x8a5c34, { p: [0, 0.12, 0], n: 30 });
    b.ring(0.76, 0.05, 0xd9a441, { p: [0, 0.27, 0], r: [Math.PI / 2, 0, 0], n: 34 });
    b.ring(0.74, 0.045, 0xd9a441, { p: [0, 0.3 + HOEHE, 0], r: [Math.PI / 2, 0, 0], n: 34 });
    // Messingstäbe halten beide Ringe, das Glas allein sieht man kaum
    for (const a of [0.4, 1.97, 3.54, 5.11]) {
      const [x, z] = [Math.cos(a) * 0.76, Math.sin(a) * 0.76];
      b.stange([x, 0.24, z], [x, 0.3 + HOEHE, z], 0.032, 0xd9a441, { n: 8 });
    }
    const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, HOEHE, 34, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xcfe9ec, transparent: true, opacity: 0.24, roughness: 0.08, side: THREE.DoubleSide,
          depthWrite: false })),
      gold = new THREE.MeshStandardMaterial({ color: 0xf0b93a, roughness: 0.36, metalness: 0.35 }),
      saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 1, 30), gold),
      N = 26,
      obenauf = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), gold, N),
      ziel = new Bau().ring(0.75, 0.05, 0xc8402f, { r: [Math.PI / 2, 0, 0], n: 36 }).netz(),
      d = new THREE.Object3D();
    glas.position.y = 0.3 + HOEHE / 2;
    glas.renderOrder = 3;
    for (let i = 0; i < N; i++) {
      const a = i * 2.39996,
        q = 0.52 * Math.sqrt((i + 0.4) / N);
      d.position.set(Math.cos(a) * q, 0.02 + ((i * 7) % 5) * 0.022, Math.sin(a) * q);
      d.rotation.set(((i * 13) % 7) * 0.09 - 0.27, 0, ((i * 5) % 7) * 0.09 - 0.27);
      d.updateMatrix();
      obenauf.setMatrixAt(i, d.matrix);
    }
    saeule.castShadow = obenauf.castShadow = true;
    g.add(b.netz(), saeule, obenauf, ziel, glas);
    let ist = 0,
      soll = 0;
    const HZIEL = 1.9; // Höhe des Rings
    ziel.position.y = 0.3 + HZIEL;
    const k = {
      g,
      /** anteil: 1 = genau das Ziel */
      setze(anteil, sofort) {
        soll = Math.max(0, Math.min(HOEHE - 0.12, anteil * HZIEL));
        if (sofort) ist = soll;
      },
      ring: () => g.localToWorld(new THREE.Vector3(0.8, 0.3 + HZIEL, 0)),
      oben: () => g.localToWorld(new THREE.Vector3(0, 0.3 + ist, 0)),
      tick(dt) {
        ist += (soll - ist) * Math.min(1, dt * 9);
        saeule.visible = obenauf.visible = ist > 0.02;
        saeule.scale.y = Math.max(0.01, ist);
        saeule.position.y = 0.28 + ist / 2;
        obenauf.position.y = 0.28 + ist;
      },
    };
    k.tick(0);
    return k;
  }

  /** Umbau beim Drehen: Halle neu, Lauf und Beute bleiben */
  function bauUm() {
    const alt = auftrag,
      weit = alt?.weit ?? 0,
      vorbei = !lauf;
    baue(zwei, true);
    if (!alt) return;
    starteLauf(alt);
    // stumm vorspulen, bis wieder genauso viele Koffer am Ziel sind wie vorher
    alt.still = true;
    for (let i = 0; i < 4000 && lauf && (vorbei || STUECK - lauf.offen < weit); i++) (ladung.tick(0.03), rollen(0.03));
    alt.still = false;
  }
  function baue(mitZweien = zwei, drehen = false) {
    if (!drehen) auftrag = null;
    zwei = mitZweien;
    const neu = (hoch() ? "hoch" : "quer") + (zwei ? 2 : 1);
    if (neu === art) return blick();
    art = neu;
    m = MASSE[art];
    lauf = null;
    ladung.leere();
    if (welt) w.entsorge(welt);
    welt = new THREE.Group();
    plaetze = {};
    gabeln = {};
    gerade = {};
    podeste = {};
    welt.add(baueKulisse({ links: m.links, rechts: m.tor, hinten: -(m.zA + (m.zB ?? 0)) - 2.9, vorn: m.zA + (m.zB ?? 0) + 1.2 }));
    const stueck = (w0, s0, s1) => {
        const p = [];
        for (let s = s0; s < s1 - 0.05; s += 0.22) p.push(w0.punkt(s).slice(0, 2));
        p.push(w0.punkt(s1).slice(0, 2));
        return baueBand(linie(p));
      },
      stell = (netz, x, z, eltern = welt) => (netz.position.set(x, 0, z), eltern.add(netz), netz);
    // Anfang und erste Gabelung
    welt.add(baueBand(weg([[m.links - 3, 0], [m.gabel0 - 0.8, 0]])));
    podeste[""] = stell(podest(), m.hund0, HINTEN);
    const w0 = baueWeiche();
    stell(w0.g, m.gabel0, 0);
    gabeln[""] = { zeiger: w0.zeiger, x: m.gabel0, z: 0 };
    for (const a of ["b", "s"]) {
      const z = zVon(a),
        ganz = wegZu(a, false),
        s0 = ganz.beiX(m.gabel0) + 0.78;
      if (!zwei) welt.add(stueck(ganz, s0, ganz.lang));
      else {
        const trenn = ganz.beiX(m.gabel1 - 0.8);
        welt.add(stueck(ganz, s0, trenn));
        gerade[a] = stueck(ganz, trenn, ganz.lang);
        welt.add(gerade[a]);
        podeste[a] = stell(podest(), m.hund1, z + HINTEN);
        // zweite Gabelung: kommt aus dem Boden, wenn hier ein Hund steht
        const g = new THREE.Group(),
          we = baueWeiche();
        stell(we.g, m.gabel1, z, g);
        for (const c of ["b", "s"]) {
          const q = wegZu(a + c, true);
          g.add(stueck(q, q.beiX(m.gabel1) + 0.78, q.lang));
          platz(a + c, g);
        }
        welt.add(g);
        gabeln[a] = { g, zeiger: we.zeiger, x: m.gabel1, z, da: 0, soll: 0 };
      }
      platz(a, welt);
    }
    kasse = baueKasse();
    kasse.g.position.set(m.kasse[0], 0, m.kasse[1]);
    kasse.g.scale.setScalar(m.kasse[2] ?? 1); // Wo das Band davor läuft, ist das Glas kleiner
    welt.add(kasse.g);
    w.szene.add(welt);
    if (anlage) stelle(anlage, true);
    blick();
  }
  function platz(p, eltern) {
    const krake = baueKrake(),
      k = kiste(),
      z = zVon(p) + HINTEN - 0.02;
    krake.g.position.set(xKrake(p), 0, z);
    k.position.set(xKrake(p) + 1.32, 0, z - 0.02);
    eltern.add(krake.g, k);
    plaetze[p] = { krake, x: xKrake(p), z: zVon(p) };
  }
  const blick = () => w.zeige({ min: m.sicht[0], max: m.sicht[1], richtung: m.blick, rand: 4 });

  // ---------- Anlage hinstellen
  const istHund = (x) => !!x && x in hunde;
  /** Hunde und Kraken nach der Anlage, sofort oder mit Hüpfern */
  function stelle(neu, sofort = false) {
    anlage = neu;
    for (const [n, h] of Object.entries(hunde)) {
      const p = Object.keys(neu).find((x) => neu[x] === n && (x === "" || (zwei && x.length === 1 && istHund(neu[""])))) ?? null;
      if (p === null) {
        if (h.platz !== null || sofort) hopsWeg(h, sofort);
        h.platz = null;
        continue;
      }
      const ort = [xHund(p), 0.42, zVon(p) + HINTEN];
      if (sofort) (h.g.position.set(...ort), h.g.scale.setScalar(1), (h.g.visible = true));
      else if (h.platz !== p) {
        // springt von hinten aufs Kissen
        const von = [ort[0] - 0.5, 0, ort[2] - 0.85];
        if (!h.g.visible) (h.g.position.set(...von), h.g.scale.setScalar(0.6));
        h.g.visible = true;
        h.freu(0.35);
        void w.fahre(h.g, { ort, gross: 1, bogen: 0.7 }, 0.38, KURVE.sanft);
      }
      h.platz = p;
    }
    for (const [p, x] of Object.entries(plaetze)) x.krake.wach(neu[p] === "auf" && (p.length === 1 || istHund(neu[p[0]])), sofort);
    for (const a of ["b", "s"]) {
      const f = gabeln[a];
      if (!f) continue;
      f.soll = istHund(neu[a]) ? 1 : 0;
      if (sofort) f.da = f.soll;
    }
    gabelnStellen(sofort ? 1 : 0);
  }
  function hopsWeg(h, sofort) {
    if (sofort || !h.g.visible) return void (h.g.visible = false);
    const p = h.g.position;
    void w.fahre(h.g, { ort: [p.x - 0.5, 0, p.z - 0.85], gross: 0.5, bogen: 0.5 }, 0.26).then(() => h.platz === null && (h.g.visible = false));
  }
  function gabelnStellen(dt) {
    for (const a of ["b", "s"]) {
      const f = gabeln[a];
      if (!f) continue;
      f.da += Math.sign(f.soll - f.da) * Math.min(Math.abs(f.soll - f.da), dt * 3.6);
      const k = KURVE.sanft(f.da);
      f.g.visible = f.da > 0;
      f.g.position.y = -2.4 * (1 - k);
      gerade[a].visible = f.da < 1;
      gerade[a].position.y = -0.85 * k;
    }
  }

  // ---------- Lauf
  /** Verteilt STUECK Koffer nach größtem Rest auf die Klassen, damit die Mengen im Bild stimmen */
  function verteile(klassen) {
    const ganz = klassen.reduce((s, k) => s + k.n, 0),
      l = klassen.map((k) => ({ ...k, soll: (k.n / ganz) * STUECK, da: Math.floor((k.n / ganz) * STUECK) }));
    let rest = STUECK - l.reduce((s, k) => s + k.da, 0);
    for (const k of [...l].sort((x, y) => y.soll - y.da - (x.soll - x.da))) if (rest-- > 0) k.da++;
    for (const k of l) if (k.n > 0 && !k.da) (k.da = 1), l.reduce((a, b) => (b.da > a.da ? b : a)).da--;
    return l;
  }
  /**
   * klassen: [{ platz, auf, kaese, n }] mit n echten Koffern.
   * tu(ereignis): { art: "hund" | "auf" | "zu", platz, klasse, anteil (Anteil dieser Klasse, der schon durch ist) }
   * Das Versprechen endet, wenn der letzte Koffer seine letzte Station hinter sich hat.
   */
  function starte(klassen, { tempo = 1, geheim = false, saat = 3, tu = () => {} } = {}) {
    return new Promise((fertig) => {
      auftrag = { klassen, tempo, geheim, saat, tu, fertig, weit: 0, still: false };
      starteLauf(auftrag);
    });
  }
  function starteLauf(o) {
    const { klassen, tempo, geheim, saat } = o;
    ladung.leere();
    const z = wuerfel(saat),
      l = verteile(klassen),
      TEMPO = 7 * tempo,
      REIHE = 0.7;
    // gut gemischt: jede Klasse gleichmäßig über den Tag verteilt
    const reihe = l.flatMap((k, i) => Array.from({ length: k.da }, (_, j) => ({ k: i, w: (j + z.zahl()) / k.da }))).sort((a, b) => a.w - b.w);
    const durch = {};
    const teile = reihe.map((x, i) => {
      const k = l[x.k],
        weg0 = wegZu(k.platz, k.platz.length === 2),
        st = [{ s: weg0.beiX(m.hund0), art: "hund", platz: "", bellt: k.platz[0] === "b" }];
      if (k.platz.length === 2) st.push({ s: weg0.beiX(m.hund1), art: "hund", platz: k.platz[0], bellt: k.platz[1] === "b" });
      st.push({ s: weg0.beiX(xKrake(k.platz)), art: k.auf ? "auf" : "zu", platz: k.platz });
      return { i, klasse: x.k, k, bahn: weg0, st, nr: 0, start: weg0.beiX(m.links - 0.6) - Math.floor(i / 2) * REIHE - (i % 2) * 0.32,
        spur: i % 2 ? 1 : -1, offen: -1, raus: weg0.beiX(m.tor + 13) };
    });
    lauf = { teile, t: 0, tempo: TEMPO, geheim, offen: teile.length, liegt: {}, durch, o, tu: (x) => o.tu({ ...x, still: o.still }) };
  }
  /** Platz in der Käsekiste oder auf dem Boden */
  function ablage(p, istKaese) {
    const o = plaetze[p],
      n = ((lauf.liegt[p + istKaese] ??= 0), lauf.liegt[p + istKaese]++);
    if (istKaese) {
      const e = Math.floor(n / 9);
      return [o.x + 1.32 - 0.3 + (n % 3) * 0.3, 0.12 + e * 0.17, o.z + HINTEN - 0.24 + (Math.floor(n / 3) % 3) * 0.23, ((n * 5) % 7) * 0.3 - 1];
    }
    // Kleiderhaufen vor dem eigenen Band, rechts neben der Kiste des nächsten Astes: Lage auf Lage, oben immer kleiner
    let e = 0,
      i = n;
    while (i >= LAGEN[e] && e < LAGEN.length - 1) i -= LAGEN[e++];
    const a = n * 2.39996,
      q = Math.sqrt((i + 0.6) / LAGEN[e]) * (1 - e * 0.1);
    return [o.x + 2.75 + Math.cos(a) * q * 0.82, 0.07 + e * 0.085, o.z + 1.3 + Math.sin(a) * q * 0.34, a, 0];
  }
  function rollen(dt) {
    if (!lauf) return;
    const L = lauf;
    L.t += dt;
    let da = 0;
    for (const x of L.teile) {
      const s = x.start + L.tempo * L.t;
      if (s > x.raus) {
        if (!x.fort) (ladung.weg(x.i), ladung.duft(x.i, 0, 0, 0, 0, 0), (x.fort = true));
        continue;
      }
      if (s < 1) continue; // noch im Schiff
      da++;
      const [px, pz] = ladung.lege(x.i, x.bahn, Math.max(0.01, s), x.spur, x.offen < 0 ? 0 : Math.min(1, (L.t - x.offen) * L.tempo * 0.9));
      while (x.nr < x.st.length && s >= x.st[x.nr].s) station(x, x.st[x.nr++], px, pz);
      if (x.duftet) ladung.duft(x.i, px, HOCH, pz, L.t * 1.4 + x.i, Math.min(1, (s - x.duftet) / 1.6));
    }
    ladung.neu();
    if (!da && !L.offen) lauf = null;
  }
  function station(x, st, px, pz) {
    const L = lauf;
    if (st.art === "hund") {
      const h = Object.values(hunde).find((q) => q.platz === st.platz);
      if (L.o.still) void 0;
      else if (st.bellt) (h?.belle(), schall(h));
      else if (x.k.kaese && h?.name === "rosi") h.staune();
      gabeln[st.platz].ziel = st.bellt ? -1 : 1;
      const q = st.platz + "|" + x.klasse;
      L.durch[q] = (L.durch[q] ?? 0) + 1;
      L.tu({ art: "hund", platz: st.platz, bellt: st.bellt, hund: h?.name, klasse: x.klasse, anteil: L.durch[q] / x.k.da });
      return;
    }
    if (st.art === "auf") {
      x.offen = L.t;
      if (!L.o.still) plaetze[st.platz].krake.greif();
      ladung.wirf(x.i, x.k.kaese, [px, HOCH + 0.25, pz], ablage(st.platz, x.k.kaese), x.k.kaese ? 1.1 : 0.75);
    } else if (x.k.kaese && !L.geheim) x.duftet = x.st.at(-1).s;
    L.durch[x.klasse] = (L.durch[x.klasse] ?? 0) + 1;
    L.offen--;
    L.tu({ art: st.art, platz: st.platz, kaese: x.k.kaese, klasse: x.klasse, anteil: L.durch[x.klasse] / x.k.da });
    L.o.weit = Math.max(L.o.weit, STUECK - L.offen);
    if (!L.offen) void w.warte(0.75).then(L.o.fertig);
  }

  // Schallbögen vor der Schnauze
  const bogenStoff = new THREE.MeshBasicMaterial({ color: 0xfff4d8, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    boegen = Array.from({ length: 6 }, () => {
      const b = new THREE.Group();
      for (const q of [0.2, 0.33]) b.add(new THREE.Mesh(new THREE.RingGeometry(q, q + 0.055, 18, 1, -0.6, 1.2), bogenStoff));
      b.visible = false;
      b.userData.t = 1;
      w.szene.add(b);
      return b;
    });
  let bogenNr = 0;
  function schall(h) {
    if (!h) return;
    const vorige = boegen[(bogenNr + 5) % 6];
    if (vorige.visible && vorige.userData.t < 0.35 && vorige.userData.h === h) return;
    const b = boegen[bogenNr++ % 6];
    b.userData = { t: 0, h };
    b.position.copy(h.schnauze()).add(new THREE.Vector3(0.16, 0.05, 0.1));
    b.quaternion.copy(w.kamera.quaternion);
    b.visible = true;
  }

  // Markierung: Hierhin darf der Hund
  const ringStoff = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.95 }),
    ringe = ["", "b", "s"].map(() => {
      const q = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.07, 10, 40), ringStoff);
      q.rotation.x = Math.PI / 2;
      q.visible = false;
      w.szene.add(q);
      return q;
    });

  w.jeBild((dt, t) => {
    if (!m) return;
    for (const h of Object.values(hunde)) if (h.g.visible) h.tick(dt, t);
    for (const p of Object.values(plaetze)) p.krake.tick(dt, t);
    gabelnStellen(dt);
    for (const [a, f] of Object.entries(gabeln)) {
      const ziel = Math.atan2((f.ziel ?? 0) * (a === "" ? m.zA : m.zB), (a === "" ? m.ast - m.gabel0 : m.ast2 - m.gabel1));
      f.zeiger.rotation.y += (-ziel - f.zeiger.rotation.y) * Math.min(1, dt * 16);
    }
    if (lauf) bandStoff().map.offset.x -= (dt * lauf.tempo) / 1.3;
    ladung.tick(dt);
    rollen(dt);
    kasse?.tick(dt);
    for (const b of boegen) {
      if (!b.visible) continue;
      b.userData.t += dt * 4.5;
      b.scale.setScalar(0.7 + b.userData.t * 0.8);
      if (b.userData.t >= 1) b.visible = false;
    }
    ringe.forEach((q) => q.visible && q.scale.setScalar(1 + Math.sin(t * 4) * 0.04));
  });

  let alt = "";
  r.beiMass(() => {
    if (!m) return;
    const neu = (hoch() ? "hoch" : "quer") + (zwei ? 2 : 1);
    if (neu === art) return blick();
    clearTimeout(alt);
    alt = setTimeout(() => {
      bauUm();
      umbau();
    }, 60);
  });

  const punkt = (x, y, z) => w.schirm([x, y, z]);
  return {
    baue,
    stelle,
    starte,
    beiUmbau: (tu) => (umbau = tu),
    istHoch: () => art.startsWith("hoch"),
    mass: () => m,
    kasse: (anteil, sofort) => kasse.setze(anteil, sofort),
    kasseRing: () => w.schirm(kasse.ring()),
    leereBaender() {
      lauf = auftrag = null;
      ladung.leere();
      for (const f of Object.values(gabeln)) f.ziel = 0;
    },
    laeuft: () => !!lauf,
    /** Schirmpunkte für die Schilder */
    orte: {
      /** Linke Kante des Schilds am Ende eines Astes: auf dem Band hinter der Krake */
      ende: (p) => punkt(xKrake(p) + 0.8, HOCH, zVon(p)),
      ast(p) {
        const v = p.at(-1) === "b" ? -1 : 1,
          // Am Handy ist neben dem zweiten Hund kein Platz: Dort liegt das Schild hinter der Weiche auf dem Band
          eng = p.length === 2 && w.massstab([0, 0, 0]) < 36,
          g = p.length === 1 ? [m.gabel0, 0, m.ast, zVon(p)] : [m.gabel1, zVon(p[0]), m.ast2, zVon(p)];
        if (eng) return punkt(g[0] + (g[2] - g[0]) * 0.62, HOCH, g[1] + (g[3] - g[1]) * 0.72);
        return punkt(g[0] + (g[2] - g[0]) * 0.55 - 0.75, 0.6, g[1] + (g[3] - g[1]) * 0.62 + v * 0.62);
      },
      hund: (p) => punkt(xHund(p), 1.2, zVon(p) + HINTEN),
      krake: (p) => punkt(xKrake(p), 0.9, zVon(p) + HINTEN),
      nase: (p) => punkt(m.hund1 - 0.45, HOCH, zVon(p)),
      podest: (p) => punkt(xHund(p), 0.45, zVon(p) + HINTEN),
    },
    einheit: () => w.massstab([0, 0, 0]),
    markiere(l) {
      ["", "b", "s"].forEach((p, i) => {
        ringe[i].visible = l.includes(p) && (p === "" || zwei);
        if (ringe[i].visible) ringe[i].position.set(xHund(p), 0.46, zVon(p) + HINTEN);
      });
    },
    belle: (n) => (hunde[n]?.belle(), schall(hunde[n])),
    freu(gut) {
      for (const h of Object.values(hunde)) if (h.platz !== null) h.freu(gut ? 1 : 0);
      for (const p of Object.values(plaetze)) if (gut && p.krake.istWach()) p.krake.freu();
    },
    muenzen(farben) {
      const q = kasse.oben();
      return w.funken([q.x, q.y + 0.4, q.z], farben, { n: 40, tempo: 5, dauer: 1.3, groesse: 0.17, hoch: 0.9 });
    },
    beende() {
      ladung.beende();
      bandWeg();
      bogenStoff.dispose();
      ringStoff.dispose();
    },
  };
}
