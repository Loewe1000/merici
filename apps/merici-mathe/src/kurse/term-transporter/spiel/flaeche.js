// Die Halle auf einer 2D-Leinwand.
//
// Hier steht, was mit dem Aussehen nichts zu tun hat: Platz einteilen, Uhr,
// Finger, Reihenfolge des Zeichnens. Wie Boden, Band, Gerät und Paket aussehen,
// sagt der Stil (plakat.js). Ein Feld ist 100 Einheiten breit.

import { pausiert } from "../../spielwerk/pause.js";
import { zahlText } from "./band.js";
import { BREITE, TIEFE, bahn, bruecken, punktAuf, teile, unterDach } from "./netz.js";

const weich = (t) => t * t * (3 - 2 * t);
const federn = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const E = 100; // Einheiten je Feld
const RAND = { l: 1.55, r: 0.62, o: 0.62, u: 0.62 }; // in Feldern; links warten die Pakete

export class Flaeche {
  constructor(behaelter, ebene, stil) {
    Object.assign(this, { behaelter, ebene, stil, bewegungen: [], schilder: new Set(), pakete: [], schlange: [], arbeit: new Map(), wuchs: new Map(), gehoben: [], t: 0 });
    this.leinwand = document.createElement("canvas");
    this.leinwand.setAttribute("aria-hidden", "true");
    behaelter.appendChild(this.leinwand);
    this.grund = document.createElement("canvas"); // alles, was stillsteht
    this.ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.waechter = new ResizeObserver(() => this.passeAn());
    this.waechter.observe(behaelter);
    let letzte = 0;
    const bild = (t) => { this.uhr = requestAnimationFrame(bild); const dt = Math.min(50, t - letzte); letzte = t; if (!pausiert()) this.tick(dt); };
    this.uhr = requestAnimationFrame(bild);
  }

  beende() { this.waechter.disconnect(); cancelAnimationFrame(this.uhr); this.leere(); }

  // --- Zeit -----------------------------------------------------------------------

  /** `tempo()` wird in jedem Bild gefragt: 3 läuft dreimal so schnell. */
  bewege(ms, tu, kurve = weich, tempo = () => 1) {
    if (this.ruhig) ms = Math.min(ms, 60);
    return new Promise((fertig) => this.bewegungen.push({ ms, t: 0, tu, kurve, tempo, fertig }));
  }

  brichAb() {
    for (const b of this.bewegungen.splice(0)) { b.tu(1); b.fertig(false); }
    this.neu = true;
  }

  tick(dt) {
    for (const b of [...this.bewegungen]) {
      this.neu = true;
      b.t = Math.min(1, b.t + (dt * b.tempo()) / Math.max(1, b.ms));
      b.tu(b.kurve(b.t));
      if (b.t < 1) continue;
      const i = this.bewegungen.indexOf(b);
      if (i >= 0) this.bewegungen.splice(i, 1);
      b.fertig(true);
    }
    if (!this.neu || !this.breite || !this.level) return;
    this.neu = false;
    this.gleite(dt);
    this.zeichne();
    for (const { el, punkt } of this.schilder) {
      const p = punkt();
      el.style.transform = `translate(-50%, -50%) translate(${(this.ist.x + p.c * this.ist.f).toFixed(1)}px, ${(this.ist.y + p.r * this.ist.f).toFixed(1)}px)`;
    }
  }

  // --- Platz ------------------------------------------------------------------------

  setzeFreiraum(frei) { this.frei = frei; this.passeAn(); }

  passeAn() {
    const { clientWidth: b, clientHeight: h } = this.behaelter;
    if (!b || !h) return;
    if (b !== this.breite || h !== this.hoehe) { this.breite = b; this.hoehe = h; this.ist = null; }
    const f = this.frei?.() ?? { x: 0, y: 0, breite: b, hoehe: h };
    const [w, t] = [BREITE - 1 + RAND.l + RAND.r, TIEFE - 1 + RAND.o + RAND.u];
    const d = Math.min(devicePixelRatio, 2);
    const feld = Math.min(f.breite / w, f.hoehe / t);
    this.d = d;
    this.soll = { f: feld, x: f.x + (f.breite - w * feld) / 2 + RAND.l * feld, y: f.y + (f.hoehe - t * feld) / 2 + RAND.o * feld };
    this.frisch = this.neu = true;
  }

  /** Ändert sich der freie Platz mitten im Spiel, gleitet das Bild nach statt zu springen. */
  gleite(dt) {
    const teil = this.ist && !this.ruhig ? 1 - Math.exp(-dt / 90) : 1;
    const vor = this.ist ?? this.soll;
    this.ist = Object.fromEntries(Object.entries(this.soll).map(([k, z]) => [k, Math.abs(z - vor[k]) < 0.05 ? z : vor[k] + (z - vor[k]) * teil]));
    if (this.ist.f !== vor.f || this.ist.x !== vor.x || this.ist.y !== vor.y) this.frisch = true;
    if (this.ist.f !== this.soll.f || this.ist.x !== this.soll.x || this.ist.y !== this.soll.y) this.neu = true;
  }

  hefte(el, punkt) {
    const s = { el, punkt };
    this.schilder.add(s);
    this.ebene.appendChild(el);
    this.neu = true;
    return () => { this.schilder.delete(s); el.remove(); };
  }

  /** In 2D gibt es keine Höhe: „darüber“ heißt ein Stück weiter oben auf dem Blatt. */
  ueber([c, r], y = 0.8, dz = 0) { return { c, r: r + dz + (dz < -1.5 ? 0.12 : -y * 0.12) }; }

  /** Welches Feld liegt unter dem Finger? */
  feld(x, y, { zieht = false } = {}) {
    const k = this.behaelter.getBoundingClientRect();
    const ort = [Math.round((x - k.left - this.ist.x) / this.ist.f), Math.round((y - k.top - this.ist.y) / this.ist.f)];
    return !zieht && unterDach(this.level, ort) ? this.level.tor : ort;
  }

  // --- Aufbau -------------------------------------------------------------------------

  leere() {
    this.brichAb();
    for (const s of this.schilder) s.el.remove();
    this.schilder.clear();
    this.pakete = [];
    this.schlange = [];
    this.arbeit.clear();
    this.wuchs.clear();
    this.gehoben = [];
  }

  baue(level) {
    this.leere();
    this.level = level;
    this.netz = null;
    this.ist = null;
    this.passeAn();
  }

  zeige(netz) {
    const alt = this.netz?.kopierer ?? {};
    this.netz = netz;
    for (const id of Object.keys(netz.kopierer)) {
      if (alt[id]) continue;
      this.wuchs.set(id, 0);
      this.bewege(240, (k) => this.wuchs.set(id, Math.max(0.01, k)), federn);
    }
    const oben = bruecken(netz);
    this.wege = new Map(netz.straenge.map((s) => [s.id, { weg: bahn(this.level, netz, s), oben: oben[s.id], offen: !s.nach }]));
    this.frisch = this.neu = true;
  }

  warte(texte) { this.schlange = texte.slice(0, 4); this.neu = true; }

  raeumePakete() { this.pakete = []; this.arbeit.clear(); this.neu = true; }

  /** Zeichnet die Fahrten zur Zeit t; alles folgt allein aus t. */
  stelleZeit(plaene, t) {
    this.pakete = [];
    this.arbeit.clear();
    for (const { plan, ab, beschrifte } of plaene) {
      const z = t - ab;
      if (z < 0) continue;
      for (const f of plan.fahrten) {
        if (z < f.t0 || z >= f.bis) continue;
        const w = this.wege.get(f.strang);
        const s = Math.min(z - f.t0, w.weg.length - 1 - f.vor);
        this.pakete.push({ text: beschrifte ? beschrifte(f) : zahlText(f.wert), ...punktAuf(w.weg, s), hoch: w.oben.some((k) => Math.abs(s - k - 1) < 0.95) });
      }
      for (const h of plan.halte) if (z >= h.t0 && z < h.t1) this.arbeit.set(h.teil, (z - h.t0) / (h.t1 - h.t0));
    }
    this.t = t;
    this.neu = true;
  }

  blinke(id) { this.bewege(1100, (t) => this.wuchs.set(id, 1 + Math.abs(Math.sin(t * Math.PI * 3)) * 0.16)); }

  /** Rahmt Teile ein, bis die Liste wieder leer ist. */
  hebe(ids) {
    this.gehoben = ids;
    this.neu = true;
    if (ids.length) this.bewege(260, (k) => { this.rahmen = k; });
  }

  // --- Zeichnen --------------------------------------------------------------------------

  /** Der Weg als Linie; `von` und `bis` in Feldern. */
  linie(weg, von, bis) {
    const p = new Path2D();
    const n = Math.max(1, Math.ceil((bis - von) * 8));
    for (let i = 0; i <= n; i++) {
      const s = von + ((bis - von) * i) / n;
      const q = punktAuf(weg, s);
      const mehr = Math.max(0, s - (weg.length - 1)); // ein offenes Ende ragt etwas heraus
      const [x, y] = [(q.c + mehr * q.dc) * E, (q.r + mehr * q.dr) * E];
      p[i ? "lineTo" : "moveTo"](x, y);
    }
    return Object.assign(p, { weg, von, bis });
  }

  zeichne() {
    const { stil, d, ist } = this;
    const [b, h] = [Math.round(this.breite * d), Math.round(this.hoehe * d)];
    for (const c of [this.leinwand, this.grund]) if (c.width !== b || c.height !== h) { c.width = b; c.height = h; this.frisch = true; }
    Object.assign(this.leinwand.style, { width: `${this.breite}px`, height: `${this.hoehe}px` });
    const mass = (ist.f * d) / E;
    const [x, y] = [ist.x * d, ist.y * d];
    const richte = (g) => g.setTransform(mass, 0, 0, mass, x, y);
    const wege = [...(this.wege?.values() ?? [])].filter((w) => w.weg.length > 1);
    const ort = (t) => [t.ort[0] * E, t.ort[1] * E];
    const alle = teile(this.level, this.netz ?? { kopierer: {} });

    if (this.frisch) {
      this.frisch = false;
      const g = this.grund.getContext("2d");
      richte(g);
      stil.boden(g, { x0: -x / mass, y0: -y / mass, x1: (b - x) / mass, y1: (h - y) / mass, level: this.level });
      for (const w of wege) stil.band(g, this.linie(w.weg, 0, w.weg.length - 1 + (w.offen ? 0.35 : 0)), {});
      for (const t of alle) if (t.art === "ausgang") stil.ausgang(g, ...ort(t), { name: this.level.ausgaenge.length > 1 ? t.name : "" });
    }

    const g = this.leinwand.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.grund, 0, 0);
    richte(g);
    for (const w of wege) stil.lauf?.(g, this.linie(w.weg, 0, w.weg.length - 1 - (w.offen ? 0 : 0.5)), { t: this.t });
    this.schlange.forEach((text, i) => stil.paket(g, -E, (this.level.tor[1] - i * 0.8) * E, text));
    for (const p of this.pakete) if (!p.hoch) stil.paket(g, p.c * E, p.r * E, p.text);
    for (const w of wege) for (const i of w.oben) {
      const p = this.linie(w.weg, i + 0.42, i + 1.58);
      stil.band(g, p, { bruecke: true });
      stil.lauf?.(g, p, { t: this.t });
    }
    for (const p of this.pakete) if (p.hoch) stil.paket(g, p.c * E, p.r * E, p.text);
    for (const w of wege) {
      if (!w.offen) continue;
      const q = punktAuf(w.weg, w.weg.length - 1);
      g.save();
      g.translate(q.c * E, q.r * E);
      g.rotate(Math.atan2(q.dr, q.dc));
      stil.spitze(g);
      g.restore();
    }
    for (const t of alle) {
      if (t.art === "ausgang" && !this.wuchs.has(t.id)) continue; // liegt schon im Grund, unter den Paketen
      const s = this.wuchs.get(t.id) ?? 1;
      g.save();
      g.translate(...ort(t));
      if (s !== 1) g.scale(s, s);
      const mehr = { arbeit: this.arbeit.get(t.id) ?? null };
      if (t.art === "ausgang") { if (s !== 1) stil.ausgang(g, 0, 0, { name: this.level.ausgaenge.length > 1 ? t.name : "" }); }
      else if (t.art === "tor" && this.level.dach) stil.dach(g, this.level.dach.schild, mehr);
      else stil[t.art](g, t.op, mehr);
      g.restore();
    }
    for (const t of alle) {
      if (!this.gehoben.includes(t.id)) continue;
      g.save();
      g.translate(...ort(t));
      stil.rahmen(g, { k: this.rahmen, dach: t.art === "tor" && !!this.level.dach });
      g.restore();
    }
  }
}

/** Schreibt mittig; das x kursiv in seiner Farbe. `weit` begrenzt die Breite. */
export function schreibe(g, text, x, y, px, { schrift, farbe, xFarbe = farbe, xSchrift = 'italic {px}px "Mathe", Georgia, serif', weit = Infinity, xMass = 1.2 }) {
  const stuecke = text.split(/(x)/).filter(Boolean);
  const art = (t, p) => (t === "x" ? xSchrift.replace("{px}", p * xMass) : schrift.replace("{px}", p));
  const miss = (p) => stuecke.map((t) => { g.font = art(t, p); return g.measureText(t).width; });
  let weiten = miss(px);
  let summe = weiten.reduce((a, b) => a + b, 0);
  if (summe > weit) { px *= weit / summe; weiten = miss(px); summe = weiten.reduce((a, b) => a + b, 0); }
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  let l = x - summe / 2;
  stuecke.forEach((t, i) => {
    g.font = art(t, px);
    g.fillStyle = t === "x" ? xFarbe : farbe;
    g.fillText(t, l, y + px * 0.36);
    l += weiten[i];
  });
}
