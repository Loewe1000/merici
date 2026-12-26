// Nächtliches Meer genau von oben: Inseln, Türme, Boot, Flaschen, Linien. Kennt keine Regeln, nur Orte auf dem Gitter.
import * as THREE from "three";
import { KURVE } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { zahl } from "../../spielwerk/satz.js";
import { pietsBoot, robbe } from "./figuren.js";
import { FARBE, LAMPE, fels, flasche, glanz, insel, kueste, tonne, turm, zirkel as baueZirkel } from "./modelle.js";
import { FELD } from "./regeln.js";
import { VIEL, baueWasser } from "./wasser.js";
import { bogen, kegel, linie, spur, strecke } from "./zeichnung.js";

const PI = Math.PI,
  NEIGUNG = 0.8, // so weit rücken hohe Dinge nach oben: Die Kamera steht südlich und schaut senkrecht hinab, das Gitter bleibt unverzerrt
  BAHN = 1.02, // Abstand der Fahrrinne am Rand
  CREME = 0xfff3d2,
  FARBNAME = ["rot", "gelb", "blau"];

export function baueSzene(r, w) {
  const { szene, kamera } = w,
    schilder = r.$("schilder");
  let hoch = false,
    gebaut = 0, // Breite des Fensters beim Aufbau
    K = 60, // Pixel je Kästchen
    gross = 1, // am Handy sind Figuren etwas größer
    lage = null,
    welt = null,
    rand = null,
    beiUmbau = null,
    inseln = [],
    flaschen = [];

  // ---------- Gitter und Welt
  const zuWelt = (q) => (hoch ? [q[1] - FELD.h / 2, FELD.b / 2 - q[0]] : [q[0] - FELD.b / 2, FELD.h / 2 - q[1]]),
    zuGitter = (x, z) => (hoch ? [FELD.b / 2 - z, x + FELD.h / 2] : [x + FELD.b / 2, FELD.h / 2 - z]),
    halb = () => (hoch ? [FELD.h / 2, FELD.b / 2] : [FELD.b / 2, FELD.h / 2]),
    steg = () => [-halb()[0] - 0.8, halb()[1] - 0.15]; // Liegeplatz im Hafen, Weltkoordinaten
  const istHoch = () => {
    const f = r.frei();
    return f.b < f.h * 1.05;
  };

  // ---------- Kamera
  function stelle() {
    const c = r.$("bild"),
      B = c.clientWidth,
      H = c.clientHeight,
      f = r.frei();
    if (!B || !H || f.h < 60 || f.b < 60) return;
    const [hx, hz] = halb(),
      knapp = Math.min(f.b, f.h) < 420,
      links = knapp ? 1.4 : 1.35,
      rechts = knapp ? 0.65 : 0.8,
      oben = hoch ? 1.35 : 1.1,
      unten = knapp ? 0.95 : 1.35; // die Fahrrinne unten bleibt über dem Bedienfeld
    K = Math.min(f.b / (2 * hx + links + rechts), f.h / (2 * hz + oben + unten));
    gross = K < 52 ? 1.22 : 1;
    const x = (rechts - links) / 2,
      z = (unten - oben) / 2,
      D = H / (2 * Math.tan((kamera.fov * PI) / 360) * K);
    kamera.aspect = B / H;
    kamera.position.set(x, D, z + NEIGUNG * D);
    kamera.up.set(0, 0, -1);
    kamera.lookAt(x, 0, z + NEIGUNG * D);
    kamera.setViewOffset(B, H, B / 2 - (f.x + f.b / 2), H / 2 - NEIGUNG * D * K - (f.y + f.h / 2), B, H);
    kamera.updateMatrixWorld();
    for (const s of tafeln) lege(s);
  }

  // ---------- Schilder (HTML) an Punkten der Welt
  const tafeln = new Set();
  function lege(s) {
    const p = w.schirm([s.p[0], s.hoehe, s.p[1]]);
    s.e.style.transform = `translate(${p.x + s.dx}px, ${p.y + s.dy}px) translate(-50%, -50%)`;
  }
  /** Schild an einem Punkt der Welt [x, z] */
  function schild(p, html, klasse = "", { hoehe = 0, dx = 0, dy = 0, art = "span" } = {}) {
    const e = document.createElement(art);
    if (art === "button") e.type = "button";
    e.className = "tafel " + klasse;
    e.innerHTML = html;
    schilder.append(e);
    const s = { e, p, hoehe, dx, dy, weg: () => (e.remove(), tafeln.delete(s)), zu: (q) => ((s.p = q), lege(s)) };
    tafeln.add(s);
    lege(s);
    return s;
  }

  // ---------- Feste Teile
  const wasser = baueWasser(),
    U = wasser.material.uniforms;
  szene.add(wasser);
  const piet = pietsBoot(),
    laterne = new THREE.PointLight(0xffc97a, 5, 4, 1.7),
    bootsschein = glanz(0xffd28a, 2.6, 0.34);
  bootsschein.position.y = 0.0;
  szene.add(piet.gruppe, laterne, bootsschein);
  const fracht = new THREE.Group();
  piet.boot.add(fracht);
  const boot = { x: 0, z: 0, kurs: 0, ziel: 0, fahrt: 0 },
    tuerme = [0, 1, 2].map((k) => {
      const g = turm(k);
      g.visible = false;
      szene.add(g);
      const strahl = kegel();
      szene.add(strahl);
      return { g, strahl, insel: null, da: 0, winkel: k * 2.1, kraft: 0 };
    }),
    // zwei mitlaufende Strecken, Farbe je Turm
    strecken = [0, 1, 2].map((k) => {
      const s = strecke(FARBE[k], 0.05);
      s.visible = false;
      szene.add(s);
      return s;
    });
  let gefuehrt = [], // Türme, nach denen Piet gerade fährt
    masse = null, // Schilder mit den Längen
    laufspur = null,
    alteSpuren = [];
  const kurseben = (dx, dz) => -Math.atan2(dz, dx);
  function stelleBoot(x, z, kurs) {
    if (kurs === undefined) {
      const dx = x - boot.x,
        dz = z - boot.z;
      if (Math.hypot(dx, dz) > 1e-5) boot.ziel = kurseben(dx, dz);
    } else boot.ziel = kurs;
    boot.x = x;
    boot.z = z;
  }
  const lampe = (t) => [t.g.position.x, t.g.position.y + LAMPE * t.g.scale.y, t.g.position.z];
  w.jeBild((dt, zeit) => {
    U.zeit.value = zeit;
    const d = Math.atan2(Math.sin(boot.ziel - boot.kurs), Math.cos(boot.ziel - boot.kurs));
    boot.kurs += d * Math.min(1, dt * 9);
    piet.lebe(dt, zeit);
    piet.gruppe.position.x = boot.x;
    piet.gruppe.position.z = boot.z;
    piet.gruppe.scale.setScalar(0.6 * gross);
    piet.boot.rotation.y = boot.kurs;
    piet.leib.rotation.y = Math.cos(boot.kurs) * 0.5;
    laterne.position.set(boot.x, 0.9, boot.z + 0.2);
    bootsschein.position.x = boot.x;
    bootsschein.position.z = boot.z;
    tuerme.forEach((t, k) => {
      const an = t.insel !== null && t.da > 0.99,
        fuehrt = an && gefuehrt.includes(k);
      t.kraft += ((fuehrt ? 0.42 : an ? 0.2 : 0) - t.kraft) * Math.min(1, dt * 5);
      if (!fuehrt && !w.ruhig) t.winkel += dt * 0.45;
      const L = lampe(t),
        ziel = fuehrt ? [boot.x, 0.25, boot.z] : [L[0] + Math.cos(t.winkel) * 2.7, 0.06, L[2] + Math.sin(t.winkel) * 2.7];
      t.strahl.userData.setz(L, ziel, fuehrt ? 0.8 : 1.25, t.g.visible ? t.kraft : 0, fuehrt ? 0 : 1);
      if (fuehrt) t.winkel = Math.atan2(boot.z - L[2], boot.x - L[0]);
      U.licht.value[k].set(t.g.position.x, t.g.position.z, t.g.visible ? t.da : 0);
      strecken[k].visible = fuehrt && lang;
      if (fuehrt && lang) strecken[k].userData.setz([t.g.position.x, t.g.position.z], [boot.x, boot.z]);
    });
    if (masse)
      for (const m of masse) {
        const t = tuerme[m.k].g.position;
        m.s.e.textContent = zahl(Math.round(Math.hypot(boot.x - t.x, boot.z - t.z) * 10) / 10);
        m.s.zu(mitte([t.x, t.z], [boot.x, boot.z], boot.z < t.z - 0.6 ? -m.o : m.o, gefuehrt.length > 2 ? 0.3 : 0.5)); // nie vor dem eigenen Turm
      }
    if (laufspur) laufspur.userData.zeit(zeit);
    for (const s of alteSpuren) s.userData.zeit(zeit);
    flaschen.forEach((f, i) => {
      if (f.weg) return;
      f.g.userData.lage.rotation.z = -0.62 + Math.sin(zeit * 1.1 + i * 1.7) * 0.09;
      f.g.position.y = 0.05 + Math.sin(zeit * 1.4 + i) * 0.018;
      f.ring.scale.setScalar(0.75 + ((zeit * 0.35 + i * 0.37) % 1) * 0.55);
      f.ring.material.opacity = 0.42 * (1 - ((zeit * 0.35 + i * 0.37) % 1));
    });
    for (const x of leben) x(zeit);
  });
  let lang = true; // Strecken zeigen
  const leben = [];
  /** Punkt neben der Mitte einer Strecke */
  function mitte(a, b, o = 0.3, teil = 0.5) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    if (n[1] > 0) n = [-n[0], -n[1]]; // immer oberhalb
    return [a[0] + (b[0] - a[0]) * teil + n[0] * o, a[1] + (b[1] - a[1]) * teil + n[1] * o];
  }

  // ---------- Lage aufbauen
  function kulisse() {
    if (rand) w.entsorge(rand);
    rand = new THREE.Group();
    leben.length = 0;
    const [hx, hz] = halb(),
      z = wuerfel(12);
    U.feld.value.set(-hx, -hz, hx, hz);
    U.mond.value.set(hoch ? 2.2 : 6.6, hoch ? -6.8 : -4.2);
    U.ufer.value = -hx - 1.12;
    rand.add(kueste(z, -hx - 1.0, hz + 5, -hz - 5, steg()));
    const ro = robbe();
    ro.position.set(hx + 1.72, 0, -hz + (hoch ? 2.4 : 1.7));
    ro.scale.setScalar(0.66);
    leben.push(ro.userData.lebe);
    rand.add(ro);
    for (const [x, y] of [[hx + 1.0, -hz - 0.55], [hx + 1.05, hz + 0.3]]) {
      const t = tonne(),
        s = glanz(0xfff0b8, 0.9, 0.5);
      t.position.set(x, 0, y);
      s.position.set(x, 0.6, y - 0.05);
      leben.push((zeit) => ((t.rotation.z = Math.sin(zeit * 1.2 + x + y) * 0.09),
        (s.material.opacity = 0.2 + 0.4 * Math.max(0, Math.sin(zeit * 1.6 + y)))));
      rand.add(t, s);
    }
    for (let i = 0; i < 9; i++) {
      const f = fels(z),
        v = i / 9;
      f.position.set(i < 6 ? hx + 2.2 + z.zahl() * 3.4 : (z.zahl() - 0.3) * 2 * hx, -0.05,
        i < 6 ? -hz - 1 + v * 1.5 * (2 * hz + 2) : -hz - 1.9 - z.zahl());
      f.scale.setScalar(0.6 + z.zahl() * 0.8);
      rand.add(f);
    }
    szene.add(rand);
  }
  function baue(l) {
    const neu = istHoch();
    gebaut = r.$("blatt").clientWidth;
    if (neu !== hoch || !rand) {
      hoch = neu;
      stelle();
      kulisse();
    }
    lage = l;
    if (welt) w.entsorge(welt);
    welt = new THREE.Group();
    szene.add(welt);
    raeumeLinien();
    const z = wuerfel(l.inseln.length * 31 + l.inseln[0][0] * 7 + l.inseln[1][1]);
    const arten = z.mische([0, 1, 2, 3, 4, 5, 1, 4]);
    inseln = l.inseln.map((q, i) => {
      const g = insel(arten[i % 8], z),
        [x, y] = zuWelt(q),
        ring = bogen([0, 0], 0.47, 0.055, CREME, { y: 0.2, deck: 0 });
      g.position.set(x, 0, y);
      g.add(ring);
      welt.add(g);
      return { g, ring, p: [x, y] };
    });
    const felsen = l.felsen.map((q) => {
      const g = fels(z),
        [x, y] = zuWelt(q);
      g.position.set(x, 0, y);
      welt.add(g);
      return [x, y];
    });
    U.land.value.forEach((v, i) => {
      const p = i < inseln.length ? inseln[i].p : felsen[i - inseln.length];
      if (p) v.set(p[0], p[1], i < inseln.length ? 0.56 : 0.47);
      else v.set(99, 99, 0.5);
    });
    if (inseln.length + felsen.length > VIEL) throw new Error("zu viel Land");
    flaschen = l.flaschen.map((q) => {
      const g = flasche(),
        [x, y] = zuWelt(q),
        schein = glanz(0xc9f58a, 1.25, 0.4),
        ring = bogen([0, 0], 0.3, 0.022, 0xe9ffd0, { y: 0 });
      schein.position.set(x, 0.0, y);
      ring.position.set(x, 0.02, y);
      g.position.set(x, 0.05, y);
      g.scale.setScalar(0.92 * gross);
      welt.add(schein, ring, g);
      return { g, schein, ring, p: [x, y], weg: false };
    });
  }
  const raeumeListe = (l) => (l.forEach((x) => w.entsorge(x)), (l.length = 0));
  const zeichnung = [],
    kreise = [],
    marken = [];
  function loescheZeichnung() {
    raeumeListe(zeichnung);
    for (const m of marken.splice(0)) m.weg();
  }
  /** Ringe zu einem Tipp, unabhängig von der übrigen Zeichnung */
  const tippringe = [];
  function merke(punkte = []) {
    raeumeListe(tippringe);
    for (const { q, rad } of punkte) for (const [breite, farbe, y] of [[0.13, 0x0a2434, 0.052], [0.07, 0xffd76a, 0.056]]) {
      const n = bogen(zuWelt(q), rad, breite, farbe, { y });
      szene.add(n);
      tippringe.push(n);
    }
  }
  function raeumeLinien() {
    loescheZeichnung();
    merke();
    raeumeListe(kreise);
    raeumeListe(alteSpuren);
    if (laufspur) w.entsorge(laufspur);
    laufspur = null;
    zirkelWeg();
    ketteWeg();
    fuehreNach([]);
  }

  // ---------- Türme
  function stellTurm(k, i) {
    const t = tuerme[k];
    t.insel = i;
    t.g.visible = i !== null;
    t.da = i === null ? 0 : 1;
    t.g.scale.setScalar(gross === 1 ? 1 : 1.1);
    if (i !== null) t.g.position.set(inseln[i].p[0], 0.13, inseln[i].p[1]);
  }
  /** Turm auf eine Insel setzen oder wegnehmen (i = null) */
  function setzTurm(k, i) {
    const t = tuerme[k],
      s = gross === 1 ? 1 : 1.1;
    if (i === null) {
      t.insel = null;
      return w.lauf(0.16, (x) => ((t.da = 1 - x), t.g.scale.set(s, s * (1 - x) + 0.01, s), x === 1 && t.insel === null && (t.g.visible = false)),
        KURVE.rein);
    }
    t.insel = i;
    t.g.visible = true;
    t.g.position.set(inseln[i].p[0], 0.13, inseln[i].p[1]);
    return w.lauf(0.42, (x) => {
      if (t.insel !== i) return;
      t.g.scale.set(s * (0.75 + 0.25 * x), Math.max(0.01, s * x), s * (0.75 + 0.25 * x));
      t.da = Math.min(1, x);
    }, KURVE.feder);
  }
  /** Turm hängt am Finger (Gitterpunkt q), null: zurück auf seine Insel */
  function greif(k, q) {
    const t = tuerme[k];
    if (!q) return t.insel === null ? undefined : t.g.position.set(inseln[t.insel].p[0], 0.13, inseln[t.insel].p[1]);
    const [x, z] = zuWelt(q);
    t.g.position.set(x, 0.55, z);
  }
  function hebe(i) {
    inseln.forEach((x, j) => (x.ring.material.opacity = j === i ? 1 : 0));
  }

  // ---------- Boot
  function fuehreNach(liste, { laengen = false } = {}) {
    gefuehrt = liste;
    if (masse) for (const m of masse) m.s.weg();
    masse = laengen ? liste.map((k) => ({ k, s: schild([0, 0], "", "mass " + FARBNAME[k]), o: 0.34 })) : null;
  }
  function heim(sofort = true) {
    const [x, z] = steg();
    piet.froh = piet.traurig = piet.holt = 0;
    if (sofort) {
      boot.x = x;
      boot.z = z;
      boot.kurs = boot.ziel = PI / 2;
      return Promise.resolve();
    }
    return aussen([x, z], true);
  }
  /** Weg am Rand entlang in Weltkoordinaten bis p. */
  function aussen(p, insHafen = false) {
    const [hx, hz] = halb(),
      X = hx + BAHN,
      Z = hz + BAHN,
      klemm = ([x, z]) => {
        // nächster Punkt auf der Fahrrinne
        const o = [[-X, z], [X, z], [x, -Z], [x, Z]].map(([a, b]) => [Math.max(-X, Math.min(X, a)), Math.max(-Z, Math.min(Z, b))]);
        return o.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a));
      },
      lauf = ([x, z]) => (z >= Z - 1e-6 ? x + X : x >= X - 1e-6 ? 2 * X + Z - z : z <= -Z + 1e-6 ? 2 * X + 2 * Z + X - x : 4 * X + 2 * Z + z + Z),
      G = 4 * (X + Z),
      ort = (s) => {
        s = ((s % G) + G) % G;
        if (s < 2 * X) return [s - X, Z];
        if (s < 2 * X + 2 * Z) return [X, Z - (s - 2 * X)];
        if (s < 4 * X + 2 * Z) return [X - (s - 2 * X - 2 * Z), -Z];
        return [-X, s - 4 * X - 2 * Z - Z];
      },
      a = klemm([boot.x, boot.z]),
      b = klemm(p),
      sa = lauf(a),
      d0 = (((lauf(b) - sa) % G) + G) % G,
      d = d0 > G / 2 ? d0 - G : d0,
      n = Math.max(2, Math.ceil(Math.abs(d) * 5)),
      punkte = [[boot.x, boot.z], ...Array.from({ length: n + 1 }, (_, i) => ort(sa + (d * i) / n)), p];
    // Ecken runden
    for (let k = 0; k < 6; k++) for (let i = 1; i < punkte.length - 1; i++)
      punkte[i] = [0, 1].map((j) => punkte[i][j] * 0.5 + (punkte[i - 1][j] + punkte[i + 1][j]) * 0.25);
    const laengen = [0];
    for (let i = 1; i < punkte.length; i++) laengen.push(laengen[i - 1] + Math.hypot(punkte[i][0] - punkte[i - 1][0],
      punkte[i][1] - punkte[i - 1][1]));
    const L = laengen.at(-1);
    return w.lauf(Math.min(1.7, 0.25 + L / 8), (k) => {
      const s = L * k;
      let i = 1;
      while (i < laengen.length - 1 && laengen[i] < s) i++;
      const q = (s - laengen[i - 1]) / Math.max(1e-6, laengen[i] - laengen[i - 1]);
      stelleBoot(...[0, 1].map((j) => punkte[i - 1][j] + (punkte[i][j] - punkte[i - 1][j]) * q));
      if (k === 1 && insHafen) boot.ziel = PI / 2;
    });
  }
  function neueSpur() {
    laufspur = spur();
    szene.add(laufspur);
  }
  /** geradeaus von → bis (Gitter). halte: [{ t (Kästchen ab Start), tu() → Versprechen oder nichts }] */
  async function fahre(von, bis, { tempo = 2.6, halte = [] } = {}) {
    const a = zuWelt(von),
      b = zuWelt(bis),
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!laufspur) neueSpur();
    let s = 0;
    for (const h of [...halte, { t: L }]) {
      const von2 = s,
        zu = Math.max(s, Math.min(L, h.t));
      await w.lauf((zu - von2) / tempo, (k) => {
        const t = (von2 + (zu - von2) * k) / (L || 1);
        stelleBoot(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
        laufspur?.userData.dazu(boot.x, boot.z);
      }, KURVE.gerade);
      s = zu;
      const wart = h.tu?.();
      if (wart) await wart;
    }
  }
  /** im Bogen um M (Gitter): Winkel von w0 nach w1, halte: [{ w, tu }] */
  async function kreise_(M, rad, w0, w1, { tempo = 4, halte = [], spurAn = true } = {}) {
    if (!laufspur) neueSpur();
    let s = w0;
    for (const h of [...halte, { w: w1 }]) {
      const von = s;
      await w.lauf((Math.abs(h.w - von) * rad) / tempo, (k) => {
        const x = von + (h.w - von) * k;
        stelleBoot(...zuWelt([M[0] + Math.cos(x) * rad, M[1] + Math.sin(x) * rad]));
        if (spurAn) laufspur?.userData.dazu(boot.x, boot.z);
      }, KURVE.gerade);
      s = h.w;
      const wart = h.tu?.();
      if (wart) await wart;
    }
  }
  /** Flasche in den Kescher und ins Boot */
  function hole(i, nr) {
    const f = flaschen[i],
      a = f.g.position.clone();
    f.weg = true;
    void w.lauf(0.4, (k) => (f.schein.material.opacity = 0.4 * (1 - k)));
    f.ring.visible = false;
    void w.lauf(0.55, (k) => (piet.holt = Math.sin(k * PI)));
    void w.lauf(0.5, (k) => (piet.froh = Math.sin(k * PI)), KURVE.gerade, 0.3);
    w.funken([a.x, 0.2, a.z], [0xd8ffe8, 0x9ff2d6, 0xffffff], { n: 12, tempo: 1.4, dauer: 0.6, groesse: 0.06, schwere: 5 });
    return w.lauf(0.45, (k) => {
      f.g.position.set(a.x + (boot.x - a.x) * k, 0.05 + 1.3 * 4 * k * (1 - k) * 0.6 + 0.25 * k, a.z + (boot.z - a.z) * k);
      f.g.scale.setScalar((0.92 - 0.35 * k) * gross);
      if (k === 1) (f.g.visible = false), lade(nr);
    });
  }
  /** Zahl der Flaschen im Boot */
  function lade(n) {
    while (fracht.children.length > n) w.entsorge(fracht.children.at(-1));
    while (fracht.children.length < n) {
      const i = fracht.children.length,
        g = flasche();
      g.scale.setScalar(0.72);
      g.position.set([-0.52, 0.5, -0.34, 0.68, -0.66, 0.36][i % 6], 0.16 + Math.floor(i / 6) * 0.14, [0.2, -0.14, -0.24, 0.1, -0.1, 0.24][i % 6]);
      g.rotation.y = i * 2.4;
      g.userData.lage.rotation.set(-1.35, 0, 0.3);
      fracht.add(g);
    }
  }
  /** Piet streckt sich vergeblich */
  function streck() {
    void w.lauf(0.9, (k) => ((piet.holt = Math.sin(k * PI) * 1.15), (piet.schau = Math.sin(k * PI) * 0.8)));
    void w.lauf(1.2, (k) => (piet.traurig = Math.sin(k * PI) * 0.8), KURVE.gerade, 0.4);
  }
  function lande() {
    const x = boot.x,
      z = boot.z,
      d = [Math.cos(boot.ziel), -Math.sin(boot.ziel)];
    w.funken([x + d[0] * 0.5, 0.2, z + d[1] * 0.5], [0xe8ffff, 0xbfe9ee, 0xffffff], { n: 34, tempo: 2.4, dauer: 0.8, groesse: 0.09, schwere: 7 });
    void w.lauf(0.9, (k) => (piet.traurig = k), KURVE.sanft, 0.2);
    return w.lauf(0.55, (k) => {
      const s = -0.28 * Math.sin(Math.min(1, k * 1.6) * PI * 0.5) + 0.06 * Math.sin(k * PI * 3) * (1 - k);
      boot.x = x + d[0] * s;
      boot.z = z + d[1] * s;
      piet.gruppe.rotation.z = Math.sin(k * PI * 4) * 0.16 * (1 - k);
    }, KURVE.gerade);
  }

  // ---------- Zirkel und Kette
  const zirkel = baueZirkel();
  zirkel.visible = false;
  szene.add(zirkel);
  let vorKreis = null,
    vorKette = null;
  function zirkelWeg() {
    zirkel.visible = false;
    if (vorKreis) w.entsorge(vorKreis);
    vorKreis = null;
  }
  /** Zirkel mit Spitze in M, zweites Bein bei q (noch kein Kreis) */
  function zirkelAn(M, q) {
    const [x, z] = zuWelt(M),
      [a, b] = zuWelt(q ?? M),
      l = Math.hypot(a - x, b - z);
    zirkel.visible = true;
    zirkel.position.set(x, 0.05, z);
    zirkel.userData.dreh(l < 0.05 ? 0 : kurseben(a - x, b - z));
    zirkel.userData.weite(Math.max(0.35, l));
    if (vorKreis) w.entsorge(vorKreis);
    vorKreis = null;
    if (l > 0.05) {
      vorKreis = linie(CREME, 0.03, 0.9);
      vorKreis.userData.setz([x, z], [a, b]);
      szene.add(vorKreis);
    }
  }
  /** Kreis schlagen; Winkel w0 im Gitter, dort setzt die Mine an */
  async function schlag(M, rad, q) {
    const p = zuWelt(M),
      [a, b] = zuWelt(q),
      w0 = Math.atan2(b - p[1], a - p[0]),
      k0 = bogen(p, rad, 0.045, CREME, { von: w0, weit: 2 * PI, deck: 0.92 });
    if (vorKreis) w.entsorge(vorKreis);
    vorKreis = null;
    const punkt = bogen(p, 0.05, 0.1, CREME, { deck: 0.95 });
    kreise.push(k0, punkt);
    szene.add(k0, punkt);
    k0.userData.teil(0);
    zirkel.visible = true;
    zirkel.position.set(p[0], 0.05, p[1]);
    zirkel.userData.weite(rad);
    await w.lauf(0.75, (k) => {
      zirkel.userData.dreh(-(w0 + 2 * PI * k));
      k0.userData.teil(k);
    });
    zirkelWeg();
  }
  function ketteWeg() {
    if (vorKette) w.entsorge(vorKette);
    vorKette = null;
  }
  /** Kette vom Turm (Insel M) bis q, dort ein Anker */
  function ketteAn(M, q, k = 0) {
    ketteWeg();
    const a = zuWelt(M),
      b = zuWelt(q),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    vorKette = new THREE.Group();
    const n = Math.max(1, Math.round(l / 0.17)),
      netz = new THREE.InstancedMesh(new THREE.TorusGeometry(0.075, 0.022, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.35, metalness: 0.6,
        emissive: 0x8899a8, emissiveIntensity: 0.35 }), n),
      o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      o.position.set(a[0] + (b[0] - a[0]) * t, 0.08, a[1] + (b[1] - a[1]) * t);
      o.rotation.set(i % 2 ? -PI / 2 : -0.5, 0, 0);
      if (i % 2) o.rotation.set(-PI / 2, 0, kurseben(b[0] - a[0], b[1] - a[1]));
      else o.rotation.set(-PI / 2 + 0.9, 0, 0);
      o.scale.set(1.25, 0.8, 1);
      o.updateMatrix();
      netz.setMatrixAt(i, o.matrix);
    }
    const ring = bogen(b, 0.34, 0.05, FARBE[k], { y: 0.05 });
    vorKette.add(netz, ring);
    szene.add(vorKette);
  }

  // ---------- Zeichnung nach der Fahrt
  const dazu = (m) => (zeichnung.push(m), szene.add(m), m);
  const G = {
    linie: (a, b, farbe = CREME, breite = 0.035, deck = 0.95) => dazu(linie(farbe, breite, deck, 0.045).userData.setz(zuWelt(a), zuWelt(b))),
    strecke: (a, b, k) => dazu(strecke(FARBE[k] ?? CREME, 0.045).userData.setz(zuWelt(a), zuWelt(b))),
    hell: (a, b) => dazu(strecke(CREME, 0.032).userData.setz(zuWelt(a), zuWelt(b))),
    kreis: (M, rad, { deck = 0.8, striche = 3, breite = 0.035 } = {}) => dazu(bogen(zuWelt(M), rad, breite, CREME, { deck, striche, y: 0.045 })),
    /** Bogen um M, der bei q durchgeht, halbe Länge in Kästchen */
    bogen: (M, q, halb = 0.62) => {
      const p = zuWelt(M),
        z = zuWelt(q),
        m = Math.atan2(z[1] - p[1], z[0] - p[0]),
        h = halb / Math.hypot(z[0] - p[0], z[1] - p[1]);
      return dazu(bogen(p, Math.hypot(z[0] - p[0], z[1] - p[1]), 0.035, CREME, { von: m - h, weit: 2 * h, deck: 0.85, y: 0.045 }));
    },
    rechterWinkel: (m, u, v) => {
      const s = 0.3,
        P = (a, b) => [m[0] + u[0] * a + v[0] * b, m[1] + u[1] * a + v[1] * b],
        bog = Array.from({ length: 9 }, (_, i) => P(Math.cos((i / 8) * PI / 2) * s, Math.sin((i / 8) * PI / 2) * s));
      for (let i = 1; i < 9; i++) G.linie(bog[i - 1], bog[i], CREME, 0.03);
      const q = P(s * 0.5, s * 0.5);
      dazu(bogen(zuWelt(q), 0.018, 0.036, CREME, { y: 0.045 }));
    },
    punkt: (q, rad = 0.07) => dazu(bogen(zuWelt(q), rad / 2, rad, CREME, { y: 0.06 })),
    ring: (q, rad = 0.42) => dazu(bogen(zuWelt(q), rad, 0.05, 0xffffff, { y: 0.05 })),
    text: (q, html, klasse = "", o) => void marken.push(schild(zuWelt(q), html, klasse, o)),
    /** Länge neben einer Strecke */
    mass: (a, b, k, o = 0.32) => {
      const A = zuWelt(a),
        B = zuWelt(b),
        l = Math.hypot(A[0] - B[0], A[1] - B[1]);
      marken.push(schild(mitte(A, B, o), zahl(Math.round(l * 100) / 100), "mass " + (FARBNAME[k] ?? "")));
    },
  };

  r.beiMass(stelle);
  r.beiMass(() => {
    if (lage && istHoch() !== hoch && r.$("blatt").clientWidth !== gebaut) beiUmbau?.();
  });

  return {
    beiUmbau: (tu) => (beiUmbau = tu),
    baue,
    stellTurm,
    setzTurm,
    greif,
    hebe,
    fuehreNach,
    zeigStrecken: (x) => (lang = x),
    heim,
    aussen: (q) => aussen(zuWelt(q)),
    fahre,
    kreise: kreise_,
    hole,
    lade,
    streck,
    lande,
    zirkelAn,
    zirkelWeg,
    schlag,
    ketteAn,
    ketteWeg,
    zeichne: G,
    loescheZeichnung,
    merke,
    raeumeLinien,
    /** Spur dieser Fahrt bleibt schwach stehen, ältere verschwinden */
    verblasse(behalte = true) {
      raeumeListe(alteSpuren);
      if (laufspur && behalte) laufspur.userData.deck(0.3), alteSpuren.push(laufspur);
      else if (laufspur) w.entsorge(laufspur);
      laufspur = null;
    },
    /** Spur endet hier, die nächste beginnt neu */
    trenneSpur() {
      if (laufspur) alteSpuren.push(laufspur);
      laufspur = null;
    },
    neueFahrt() {
      if (laufspur) laufspur.userData.deck(0.55), alteSpuren.push(laufspur);
      laufspur = null;
    },
    loescheKreise: () => raeumeListe(kreise),
    /** Zirkelkreis ohne Bewegung, nach einem Umbau */
    kreis(M, rad) {
      const p = zuWelt(M),
        neu = [bogen(p, rad, 0.045, CREME, { deck: 0.92 }), bogen(p, 0.05, 0.1, CREME, { deck: 0.95 })];
      kreise.push(...neu);
      szene.add(...neu);
    },
    /** Die Bugwelle drückt eine Flasche zur Seite, danach treibt sie zurück. d: Richtung im Gitter, weit in Kästchen */
    schiebe(i, d, weit) {
      const f = flaschen[i],
        [x0, z0] = zuWelt([0, 0]),
        [x1, z1] = zuWelt(d);
      void w.lauf(1.5, (k) => {
        if (f.weg) return;
        const s = weit * Math.sin(PI * Math.min(1, k) ** 0.75);
        for (const m of [f.g, f.ring, f.schein]) (m.position.x = f.p[0] + (x1 - x0) * s), (m.position.z = f.p[1] + (z1 - z0) * s);
      }, KURVE.gerade);
    },
    /** Flaschen, die noch im Wasser liegen */
    zeigFlaschen(frei) {
      flaschen.forEach((f, i) => {
        f.weg = !frei.includes(i);
        f.g.visible = f.ring.visible = !f.weg;
        f.schein.material.opacity = f.weg ? 0 : 0.4;
        f.g.position.set(f.p[0], 0.05, f.p[1]);
        f.ring.position.set(f.p[0], 0.02, f.p[1]);
        f.schein.position.set(f.p[0], 0, f.p[1]);
        f.g.scale.setScalar(0.92 * gross);
      });
    },
    leuchte(i) {
      const f = flaschen[i];
      void w.lauf(0.8, (k) => f.g.scale.setScalar(gross * (0.92 + Math.sin(k * PI) * 0.3)));
    },
    jubel() {
      void w.lauf(2.4, (k) => (piet.froh = k < 1 ? 1 : 0), KURVE.gerade);
      for (const t of tuerme) if (t.g.visible)
        w.funken(lampe(t), [0xffe39a, 0xfff6da, 0xff9d6b, 0x8ff0d8], { n: 34, tempo: 3, dauer: 1.5, groesse: 0.09, schwere: 3 });
    },
    traurig: () => void w.lauf(0.6, (k) => (piet.traurig = k)),
    munter: () => (piet.traurig = piet.froh = piet.holt = piet.schau = 0),
    /** Gitterpunkt (mit Nachkommastellen) unter dem Finger */
    gitter(e) {
      const p = w.aufEbene(e, 0);
      return p ? zuGitter(p.x, p.z) : [99, 99];
    },
    /** Der Turm ragt nach oben: Abstand des Fingers von Fuß bis Dach */
    zumTurm(q, i) {
      const [x, z] = zuWelt(q),
        [a, b] = inseln[i].p,
        t = Math.max(0, Math.min(1.05, b - z));
      return Math.hypot(x - a, z - (b - t));
    },
    /** Richtung auf dem Bildschirm (Grad, 0 = rechts, im Uhrzeigersinn) für eine Richtung im Gitter */
    grad(d) {
      const a = zuWelt([0, 0]),
        b = zuWelt(d);
      return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI;
    },
    schild: (q, html, klasse, o) => schild(zuWelt(q), html, klasse, o),
    ruecke: (s, q) => s.zu(zuWelt(q)),
    /** Rechteck um einen Gitterpunkt in Pixeln */
    flaeche(q, rad = 0.6, hoehe = 0) {
      const [x, z] = zuWelt(q),
        p = w.schirm([x, 0, z]);
      return { x: p.x - rad * K, y: p.y - rad * K - hoehe * K, b: 2 * rad * K, h: (2 * rad + hoehe) * K };
    },
    schirm: (q) => {
      const [x, z] = zuWelt(q);
      return w.schirm([x, 0, z]);
    },
    kaestchen: () => K,
    hoch: () => hoch,
    beende() {
      for (const s of [...tafeln]) s.weg();
    },
  };
}
