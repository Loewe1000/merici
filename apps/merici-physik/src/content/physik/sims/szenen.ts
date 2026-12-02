// aus dem Bewegungslabor (gleicher Autor): die sieben Szenen – Skatepark, Fadenpendel, Achterbahn mit Looping, Flummi,
// Trampolin, Federpendel und die Murmelbahn aus dem Experiment. Reine Physik in Kästchen; das Zeichnen steht in
// src/ui/content/bewegung/draw.ts.
import type { EnergieKey } from "./basis";
import { BahnSim, HuepfSim, Pfad, Sim, TAU, abtasten, bewege, klemme, verbinde } from "./basis";

export class Skatepark extends BahnSim {
  constructor() {
    super();
    this.id = "skatepark";
    this.titel = "Skatepark";
    this.art = "Pflicht";
    this.text = "Eine Skaterin f\xE4hrt in der Halfpipe hin und her.";
    this.objektHoehe = 1;
    this.tafel = { seite: "rechts", abstand: 1.4 };
    this.konten = ["hoehe", "bewegung", "thermisch"];
    this.skala = 8;
    this.g = 39.24;
    this.mu = 0.035;
    this.schalter = [{ id: "reibung", label: "Reibung" }];
    const W = 7;
    this.form = (x: number) => 8 * (x / W) ** 2;
    this.pfad = new Pfad(abtasten((x) => [x, this.form(x)], -7.55, 7.55, 0.015));
    const s = (x: number) => this.pfad.naechstes(x, this.form(x));
    this.marken = [
      { name: "A", s: s(-7), art: "start", text: "ganz oben links" },
      { name: "B", s: s(-W / Math.SQRT2), art: "durchgang", text: "halb hoch" },
      { name: "C", s: s(0), art: "durchgang", text: "ganz unten", ort: [1.35, 0.8] },
      { name: "D", s: s(W / Math.SQRT2), art: "durchgang", text: "halb hoch" },
      { name: "E", s: s(7), art: "umkehr", text: "ganz oben rechts" }
    ];
    this.ansicht = { mx: 600, my: 610, k: 56 };
    this.reset();
  }
  /** Start aus der Ruhe in dieser Höhe (Kästchen, höchstens 8): Die Stelle A rückt an den Start. */
  setzeStartHoehe(h: number) {
    const x = -7 * Math.sqrt(klemme(h, 0.5, 8) / 8);
    this.startHoehe = h;
    this.marken[0] = { ...this.marken[0], s: this.pfad.naechstes(x, this.form(x)), text: "Start" };
    this.reset();
  }
}
export class Pendel extends BahnSim {
  constructor() {
    super();
    this.id = "pendel";
    this.titel = "Fadenpendel";
    this.art = "Pflicht";
    this.text = "Eine Stahlkugel schwingt an einem langen Faden.";
    this.objektHoehe = 0;
    this.tafel = { seite: "rechts", abstand: 1.8 };
    this.konten = ["hoehe", "bewegung", "thermisch"];
    this.skala = 8;
    this.g = 39.24;
    this.mu = 0.03;
    this.schalter = [{ id: "reibung", label: "Reibung" }];
    this.L = 11;
    const a = Math.acos(1 - 8 / this.L);
    this.winkel = a;
    this.pfad = new Pfad(abtasten((t) => [this.L * Math.sin(t), this.L * (1 - Math.cos(t))], -1.45, 1.45, 15e-4));
    const s = (t: number) => this.pfad.naechstes(this.L * Math.sin(t), this.L * (1 - Math.cos(t)));
    const h = Math.acos(1 - 4 / this.L);
    this.marken = [
      { name: "A", s: s(-a), art: "start", text: "ganz links" },
      { name: "B", s: s(-h), art: "durchgang", text: "halb hoch" },
      { name: "C", s: s(0), art: "durchgang", text: "ganz unten" },
      { name: "D", s: s(h), art: "durchgang", text: "halb hoch" },
      { name: "E", s: s(a), art: "umkehr", text: "ganz rechts" }
    ];
    this.ansicht = { mx: 600, my: 600, k: 46 };
    this.reset();
  }
  /** Start aus der Ruhe in dieser Höhe (Kästchen, höchstens 8; kleinerer Startwinkel): Die Stelle A rückt an den Start. */
  setzeStartHoehe(h: number) {
    const t = Math.acos(1 - klemme(h, 0.5, 8) / this.L);
    this.startHoehe = h;
    this.winkel = t;
    this.marken[0] = { ...this.marken[0], s: this.pfad.naechstes(this.L * Math.sin(-t), this.L * (1 - Math.cos(t))), text: "Start" };
    this.reset();
  }
  heizBahn(dE: any) {
    const p = this.objektPunkt();
    this.heiz(0, this.L, dE * 0.15, 0.45);
    this.heiz(p.x, p.y, dE * 0.85, 0.55);
  }
}
export class Achterbahn extends BahnSim {
  constructor() {
    super();
    this.tafel = { seite: "oben", abstand: 0.9 };
    this.id = "achterbahn";
    this.titel = "Achterbahn mit Looping";
    this.art = "Sprinter";
    this.text = "Ein Wagen ohne Gegenr\xE4der rollt durch einen Looping. Wie hoch muss er starten, damit er oben nicht herausf\xE4llt?";
    this.konten = ["hoehe", "bewegung", "thermisch"];
    this.skala = 10;
    this.g = 39.24;
    this.mu = 0.03;
    this.schalter = [{ id: "reibung", label: "Reibung" }];
    this.regler = [{ id: "start", label: "Starth\xF6he", min: 3, max: 9, schritt: 0.5, einheit: "K\xE4stchen" }];
    this.optionen.start = 8;
    this.R = 2;
    this.L1 = 9;
    this.cx = 11;
    this.xE0 = 13.5;
    this.LE = 9;
    this.hE = 9.5;
    this.ansicht = { mx: 112, my: 600, k: 45 };
    this.baue();
    this.reset();
  }
  reset() {
    super.reset();
    this.phase = "bahn";
    this.meldung = null;
  }
  schritt(dt: any, stopp = false) {
    if (this.phase === "absturz") return this.fallen(dt);
    if (this.phase === "liegt") {
      this.zeit += dt;
      return null;
    }
    const r = super.schritt(dt, stopp);
    const z = this.z, s0 = this.sLoop, s1 = s0 + TAU * this.R;
    if (z.s > s0 + 0.05 && z.s < s1 - 0.05) {
      const p = this.pfad.at(z.s), eb = z.Emech - p.y;
      if (p.y > this.R + 0.05 && eb < (p.y - this.R) / 2 - 1e-6) {
        this.phase = "absturz";
        this.pos = { x: p.x, y: p.y };
        const v = z.v;
        this.vel = { x: v * p.tx, y: v * p.ty };
        this.drehung = Math.atan2(p.ty * Math.sign(v || 1), p.tx * Math.sign(v || 1));
      }
    }
    return r;
  }
  fallen(dt: any) {
    this.zeit += dt;
    const n = Math.max(1, Math.ceil(dt / 5e-4)), h = dt / n, g = this.g, R = this.R;
    for (let i = 0; i < n; i++) {
      this.vel.y -= g * h;
      this.pos.x += this.vel.x * h;
      this.pos.y += this.vel.y * h;
      this.drehung += 4 * h;
      const d = Math.hypot(this.pos.x - this.cx, this.pos.y - R);
      if (d >= R && this.pos.y < R || this.pos.y <= 0) {
        if (d >= R) {
          const f = R / d;
          this.pos.x = this.cx + (this.pos.x - this.cx) * f;
          this.pos.y = R + (this.pos.y - R) * f;
        }
        this.pos.y = Math.max(0, this.pos.y);
        const eb = this.z.Emech - this.pos.y;
        this.z.Eth += eb;
        this.z.Emech = this.pos.y;
        this.heiz(this.pos.x, this.pos.y, eb, 0.5);
        this.phase = "liegt";
        this.fertig = true;
        this.meldung = "Der Wagen ist aus dem Looping gefallen! Oben hatte er zu wenig Bewegungsenergie.";
        return null;
      }
    }
    return null;
  }
  energien() {
    if (this.phase === "absturz" || this.phase === "liegt") return { hoehe: Math.max(0, this.pos.y), bewegung: Math.max(0, this.z.Emech - this.pos.y), thermisch: this.z.Eth };
    return super.energien();
  }
  huegel(x: any) {
    return this.h0 * (1 + Math.cos(Math.PI * x / this.L1)) / 2;
  }
  endhuegel(x: any) {
    return this.hE * (1 - Math.cos(Math.PI * (x - this.xE0) / this.LE)) / 2;
  }
  baue() {
    const hA = this.optionen.start ?? 8;
    const xA = 0.8;
    this.h0 = hA / ((1 + Math.cos(Math.PI * xA / this.L1)) / 2);
    const { R, cx, L1, xE0, LE } = this;
    const huegel = abtasten((x) => [x, this.huegel(x)], -0.4, L1, 0.02);
    const flach1 = abtasten((x) => [x, 0], L1, cx, 0.02);
    const loop = abtasten((t) => [cx + R * Math.sin(t), R - R * Math.cos(t)], 0, TAU, 8e-3);
    const flach2 = abtasten((x) => [x, 0], cx, xE0, 0.02);
    const ende = abtasten((x) => [x, this.endhuegel(x)], xE0, xE0 + LE, 0.02);
    this.pfad = new Pfad(verbinde(huegel, flach1, loop, flach2, ende));
    const sHuegel = (x: number) => {
      let best = 0, d = Infinity;
      for (let i = 0; i < this.pfad.p.length; i++) {
        const p = this.pfad.p[i];
        if (p[0] > L1 + 0.1) break;
        const dd = (p[0] - x) ** 2;
        if (dd < d) {
          d = dd;
          best = i;
        }
      }
      return this.pfad.s[best];
    };
    const sLoopStart = this.pfad.naechstes(cx, 0);
    this.sLoop = sLoopStart;
    const xE = xE0 + LE / Math.PI * Math.acos(Math.max(-1, 1 - 2 * hA / this.hE));
    this.marken = [
      { name: "A", s: sHuegel(xA), art: "start", text: "Start" },
      { name: "B", s: sHuegel(L1 - 0.4), art: "durchgang", text: "unten vor dem Looping" },
      { name: "C", s: sLoopStart + Math.PI * R, art: "durchgang", text: "oben im Looping", ort: [0, 0.95] },
      { name: "D", s: sLoopStart + TAU * R + 2.3, art: "durchgang", text: "unten nach dem Looping" },
      { name: "E", s: this.pfad.naechstes(xE, this.endhuegel(xE)), art: "umkehr", text: "Umkehrpunkt rechts" }
    ];
  }
}
export class Flummi extends HuepfSim {
  constructor() {
    super();
    this.waermeSkala = 0.3;
    this.rahmen = { x0: 400, y0: 25, x1: 935, y1: 650 };
    this.id = "flummi";
    this.titel = "Flummi";
    this.art = "Wahl";
    this.tafel = { seite: "rechts" };
    this.text = "Ein Flummi f\xE4llt aus dem Regal auf den Boden und springt wieder hoch.";
    this.konten = ["hoehe", "bewegung", "spann", "thermisch"];
    this.skala = 8;
    this.g = 39.24;
    this.h0 = 8;
    this.kontaktDauer = 0.12;
    this.verlust = 0.2;
    this.schalter = [{ id: "reibung", label: "Reibung" }];
    this.marken = [
      { name: "1", text: "oben im Regal" },
      { name: "2", text: "f\xE4llt (halbe H\xF6he)" },
      { name: "3", text: "ber\xFChrt den Boden" },
      { name: "4", text: "am st\xE4rksten zusammengedr\xFCckt" },
      { name: "5", text: "steigt (halbe H\xF6he)" },
      { name: "6", text: "wieder oben" }
    ];
    this.ansicht = { mx: 640, my: 610, k: 56 };
    this.plaetze = [[0, 8, 0], [1, 4, 0], [2, 0, 0], [3, 0, 1], [4, 4, 1], [5, 8, 1]];
    this.plaetzeX = -2.3;
    this.reset();
  }
  heizAufprall(dE: any) {
    if (!(dE > 0)) return;
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) this.heiz(x, -0.08, dE * 0.1, 0.22);
    this.ballWaerme = (this.ballWaerme ?? 0) + dE * 0.5;
  }
}
export class Trampolin extends HuepfSim {
  constructor() {
    super();
    this.objektHoehe = 1;
    this.tafel = { seite: "rechts", abstand: 4.6 };
    this.waermeSkala = 0.5;
    this.rahmen = { x0: 330, y0: 15, x1: 880, y1: 650 };
    this.id = "trampolin";
    this.titel = "Trampolin";
    this.art = "Wahl";
    this.text = "Ein Kind springt auf dem Trampolin.";
    this.konten = ["hoehe", "bewegung", "spann", "thermisch"];
    this.skala = 8;
    this.g = 39.24;
    this.h0 = 8;
    this.kontaktDauer = 0.32;
    this.verlust = 0.15;
    this.schalter = [{ id: "reibung", label: "Reibung" }];
    this.marken = [
      { name: "1", text: "ganz oben" },
      { name: "2", text: "f\xE4llt (halbe H\xF6he)" },
      { name: "3", text: "ber\xFChrt das Sprungtuch" },
      { name: "4", text: "tiefster Punkt" },
      { name: "5", text: "steigt (halbe H\xF6he)" },
      { name: "6", text: "wieder oben" }
    ];
    this.ansicht = { mx: 640, my: 520, k: 48 };
    this.plaetze = [[0, 8, 0], [1, 4, 0], [2, 0, 0], [3, 0, 1], [4, 4, 1], [5, 8, 1]];
    this.reset();
  }
  heizAufprall(dE: any) {
    if (!(dE > 0)) return;
    const xs = [-2.4, -1.2, 0, 1.2, 2.4], gw = xs.map((x) => Math.exp(-(x * x) / 4)), sg = gw.reduce((a, b) => a + b);
    xs.forEach((x, i) => this.heiz(x, -0.35, dE * 0.6 * gw[i] / sg, 0.45));
    this.heiz(-3.4, 0, dE * 0.2, 0.4);
    this.heiz(3.4, 0, dE * 0.2, 0.4);
  }
}
export class Federpendel extends Sim {
  constructor() {
    super();
    this.rahmen = { x0: 455, y0: 15, x1: 880, y1: 665 };
    this.id = "federpendel";
    this.titel = "Federpendel";
    this.art = "Wahl";
    this.tafel = { seite: "rechts", abstand: 4.6 };
    this.text = "Ein Gewicht h\xE4ngt an einer Feder und schwingt auf und ab.";
    this.konten = ["hoehe", "bewegung", "spann", "thermisch"];
    this.skala = 8;
    this.g = 39.24;
    this.H = 8;
    this.gamma = 0.22;
    this.schalter = [{ id: "reibung", label: "Reibung" }];
    this.marken = [
      { name: "1", text: "ganz oben, Feder entspannt" },
      { name: "2", text: "Mitte, abw\xE4rts" },
      { name: "3", text: "ganz unten" },
      { name: "4", text: "Mitte, aufw\xE4rts" },
      { name: "5", text: "wieder oben" }
    ];
    this.kf = 2 / this.H;
    this.w0 = Math.sqrt(this.g * this.kf);
    this.masse = 1;
    this.anker = this.H + this.masse + 2.8;
    this.ansicht = { mx: 640, my: 590, k: 44 };
    this.plaetze = [[0, 8, 0], [1, 4, 0], [2, 0, 0], [3, 4, 1], [4, 8, 1]];
    this.reset();
  }
  reset() {
    this.t = 0;
    this.zeit = 0;
    this.naechste = 1;
    this.treffer = 0;
    this.fertig = false;
    this.EthAlt = 0;
    this.durchlaufFertig = false;
    this.ansatz = { t0: 0, u0: this.H / 2, v0: 0, g: this.optionen.reibung ? this.gamma : 0 };
    this.waerme.reset();
    this.setzeZeit(0);
  }
  /** Reibung umschalten, ohne die Bewegung zu unterbrechen: Lösung vom jetzigen Zustand aus neu ansetzen. */
  reibungLive(an: any) {
    this.ansatz = { t0: this.t, u0: this.y - this.H / 2, v0: this.v, g: an ? this.gamma : 0 };
  }
  objektOrt() {
    return { x: 0, y: this.y + this.masse / 2 };
  }
  bahn(t: any) {
    const { t0, u0, v0, g } = this.ansatz, tau = t - t0, wd = Math.sqrt(this.w0 ** 2 - g * g), e = Math.exp(-g * tau);
    const c1 = u0, c2 = (v0 + g * u0) / wd, co = Math.cos(wd * tau), si = Math.sin(wd * tau);
    return { y: this.H / 2 + e * (c1 * co + c2 * si), v: e * ((c2 * wd - g * c1) * co - (c1 * wd + g * c2) * si) };
  }
  setzeZeit(t: any) {
    const b = this.bahn(t);
    this.y = b.y;
    this.v = b.v;
  }
  schritt(dt: any, stopp = false) {
    const tA = this.t, tN = tA + dt, a = this.bahn(tA), b = this.bahn(tN), mitte = this.H / 2;
    const such = (f: (t: number) => number) => {
      let lo = tA, hi = tN;
      const s0 = Math.sign(f(lo));
      for (let i = 0; i < 40; i++) {
        const m = (lo + hi) / 2;
        if (Math.sign(f(m)) === s0) lo = m;
        else hi = m;
      }
      return hi;
    };
    let hit = null, tHit = tN;
    const pruefe: Record<number, () => number | false> = {
      1: () => a.y > mitte && b.y <= mitte && such((t: number) => this.bahn(t).y - mitte),
      2: () => a.v < 0 && b.v >= 0 && such((t: number) => this.bahn(t).v),
      3: () => a.y < mitte && b.y >= mitte && such((t: number) => this.bahn(t).y - mitte),
      4: () => a.v > 0 && b.v <= 0 && such((t: number) => this.bahn(t).v)
    };
    const umkehrHoehe: Record<number, number> = { 2: 0, 4: this.H };
    for (const k of this.durchlaufFertig ? [1, 2, 3, 4] : [this.naechste]) {
      const t = pruefe[k]?.();
      if (!t) continue;
      if (!this.locker && k in umkehrHoehe && Math.abs(this.bahn(t).y - umkehrHoehe[k]) > 0.3) {
        this.durchlaufFertig = true;
        continue;
      }
      hit = k;
      tHit = t;
      break;
    }
    if (hit !== null) {
      if (!this.durchlaufFertig) {
        this.naechste++;
        if (this.naechste >= this.marken.length) this.durchlaufFertig = true;
      }
      this.treffer = hit;
    }
    this.t = hit !== null && stopp ? tHit : tN;
    this.zeit = this.t;
    this.setzeZeit(this.t);
    const Eth = this.energien().thermisch, dE = Eth - this.EthAlt;
    this.EthAlt = Eth;
    if (dE > 0) {
      const oben = this.y + this.masse;
      for (let i = 1; i <= 4; i++) this.heiz(0, oben + (this.anker - oben) * i / 5, dE * 0.2, 0.3);
      this.heiz(0, this.y + this.masse / 2, dE * 0.2, 0.9);
    }
    if (this.optionen.reibung && Math.hypot(this.y - this.H / 2, this.v / this.w0) < 0.02) this.fertig = true;
    return hit !== null && stopp ? hit : null;
  }
  energien() {
    const y = this.y, s = this.H - y;
    const eh = Math.max(0, y), es = this.kf * s * s / 2, eb = this.v * this.v / (2 * this.g);
    return { hoehe: eh, bewegung: eb, spann: es, thermisch: Math.max(0, this.H - eh - es - eb) };
  }
}
export class Kugelbahn extends Sim {
  constructor() {
    super();
    this.waermeSkala = 0.2;
    this.id = "kugelbahn";
    this.titel = "Murmelbahn aus dem Experiment";
    this.art = "Experiment";
    this.text = "Die Murmel f\xE4llt durch das Loch, rollt hinunter, springt ab und landet wieder in der Schale.";
    this.konten = ["hoehe", "bewegung", "chemisch", "thermisch"];
    this.skala = 15;
    this.g = 60;
    this.r = 0.28;
    this.schalter = [{ id: "sockel", label: "Blick in den Sockel" }, { id: "batterie", label: "Batterie eingelegt", an: true }, { id: "leer", label: "Batterie wird leer", an: true }];
    this.optionen.batterie = true;
    this.optionen.leer = true;
    this.kapazitaet = 9;
    this.ziel = 9;
    this.mu = 0.05;
    this.muBahn = 0.02;
    this.hA = 6;
    this.rim = 2;
    this.hRim = 6.9;
    this.restSchwung = 0.4;
    this.ansicht = { mx: 484, my: 575, k: 58 };
    this.baue();
    this.reset();
  }
  trichter(x: any) {
    return this.hA + Math.min(Math.abs(x), this.rim) * (this.hRim - this.hA) / this.rim;
  }
  baue() {
    const rb = 1.5, lipW = 20 * Math.PI / 180, R = 4 / (1 + Math.sin(lipW));
    const ke = this.ziel - 4, v = Math.sqrt(2 * this.g * ke);
    let x = 0, y = 4, vx = -Math.sin(lipW) * v, vy = Math.cos(lipW) * v;
    for (let i = 0; i < 4e4; i++) {
      const h = 2e-4;
      vy -= this.g * h;
      x += vx * h;
      y += vy * h;
      if (vy < 0 && y <= this.hRim) break;
    }
    const xLip = this.rim + 0.06 - x;
    const xArc = xLip - R * Math.cos(lipW);
    this.xArc = xArc;
    this.R = R;
    this.xLip = xLip;
    this.yLip = R + R * Math.sin(lipW);
    const xF = 3, bez = (t: number): [number, number] => {
      const u = 1 - t;
      return [3 * u * t * t * 1.1 + t ** 3 * xF, u ** 3 * this.hA + 3 * u * u * t * 2.4];
    };
    void rb;
    const abfall = abtasten(bez, 0, 1, 2e-3);
    const flach = abtasten((x2) => [x2, 0], xF, xArc, 0.02);
    const rampe = abtasten((t) => [xArc + R * Math.cos(t), R + R * Math.sin(t)], -Math.PI / 2, lipW, 6e-3);
    this.pfad = new Pfad(verbinde(abfall, flach, rampe));
    this.xFlach = xF;
    this.xB = (xF + xArc) / 2;
    this.sB = this.pfad.naechstes(this.xB, 0);
    this.lipT = { tx: -Math.sin(lipW), ty: Math.cos(lipW) };
    this.marken = [
      { name: "A", text: "oben im Loch, Murmel ruht", ort: [-0.85, -1.15] },
      { name: "B", text: "ganz unten am Magneten", ort: [0, 0.95] },
      { name: "C", text: "an der Absprungkante", ort: [0.75, 0.15] },
      { name: "D", text: "h\xF6chster Punkt im Flug", ort: [0.75, 0.45] }
    ];
    this.reset();
    for (let i = 0; i < 4e3 && !this.scheitel; i++) this.schritt(1 / 240);
    this.D = this.scheitel ?? { x: 4, y: 8.4 };
  }
  reset() {
    this.batt = this.optionen.batterie === false ? 0 : this.kapazitaet;
    this.z = { s: 0, v: 0, Emech: this.hA, Eth: 0, ruhe: false };
    this.phase = "bahn";
    this.pos = { x: 0, y: this.hA };
    this.vel = { x: 0, y: 0 };
    this.naechste = 1;
    this.treffer = 0;
    this.fertig = false;
    this.zeit = 0;
    this.puls = -1;
    this.landung = null;
    this.scheitel = null;
    this.runde = 0;
    this.durchlaufFertig = false;
    this.waerme.reset();
  }
  get Emech() {
    return this.z.Emech;
  }
  marke(k: any, stopp: any) {
    if (!this.durchlaufFertig) {
      if (k !== this.naechste) return null;
      this.naechste++;
      if (this.naechste >= this.marken.length) this.durchlaufFertig = true;
    }
    this.treffer = k;
    return stopp ? k : null;
  }
  schritt(dt: any, stopp = false) {
    const EthAlt = this.z.Eth;
    const r = this.schrittIntern(dt, stopp);
    const dE = this.z.Eth - EthAlt;
    if (dE > 0) this.heiz(this.pos.x, this.pos.y - this.r, dE, this.phase === "trichter" ? 0.35 : 0.5);
    return r;
  }
  schrittIntern(dt: any, stopp: any) {
    this.zeit += dt;
    const g = this.g;
    if (this.phase === "bahn" || this.phase === "nachlauf") {
      const mu = this.phase === "nachlauf" ? this.mu : this.muBahn;
      let rueck = null;
      const r = bewege(this.z, this.pfad, g, mu, dt, (sAlt: number, sNeu: number, _vAlt: number, vNeu: number) => {
        if (this.phase === "bahn" && vNeu > 0 && sAlt < this.sB && sNeu >= this.sB) {
          const zielB = this.ziel + this.muBahn * (this.pfad.L - this.sB);
          const d = Math.min(this.batt, Math.max(0, zielB - this.z.Emech));
          if (d > 0) {
            if (this.optionen.leer !== false) this.batt -= d;
            this.z.Emech += d;
            this.puls = this.zeit;
            this.z.v = Math.sqrt(2 * g * (this.z.Emech - this.pfad.at(sNeu).y));
          }
          const m = this.marke(1, stopp);
          if (m) {
            this.z.s = this.sB;
            this.z.v = Math.sqrt(2 * g * Math.max(0, this.z.Emech));
            return m;
          }
        }
        if (this.phase === "bahn" && sNeu >= this.pfad.L - 1e-6 && vNeu >= 0) {
          rueck = "abflug";
          return -1;
        }
        return null;
      });
      const p = this.pfad.at(this.z.s);
      this.pos = { x: p.x, y: p.y };
      if (r === 1) return 1;
      if (rueck === "abflug") {
        const v = Math.sqrt(2 * g * Math.max(0, this.z.Emech - this.yLip));
        this.phase = "flug";
        this.pos = { x: this.xLip, y: this.yLip };
        this.vel = { x: this.lipT.tx * v, y: this.lipT.ty * v };
        const m = this.marke(2, stopp);
        if (m) return m;
      }
      if (this.z.ruhe) this.fertig = true;
      return null;
    }
    if (this.phase === "flug") {
      const n = Math.max(1, Math.ceil(dt / 5e-4)), h = dt / n;
      for (let i = 0; i < n; i++) {
        const vyAlt = this.vel.y;
        this.vel.y -= g * h;
        this.pos.x += this.vel.x * h;
        this.pos.y += this.vel.y * h;
        if (vyAlt > 0 && this.vel.y <= 0) {
          this.scheitel = { x: this.pos.x, y: this.pos.y };
          const m = this.marke(3, stopp);
          if (m) {
            this.vel.y = 0;
            return m;
          }
        }
        if (this.vel.y < 0 && Math.abs(this.pos.x) <= this.rim && this.pos.y <= this.trichter(this.pos.x)) {
          this.pos.y = this.trichter(this.pos.x);
          this.landung = { x: this.pos.x, y: this.pos.y };
          this.phase = "trichter";
          this.tTrichter = 0;
          this.ED = this.z.Emech;
          this.xD = this.pos.x;
          this.EthD = this.z.Eth;
          return null;
        }
        if (this.pos.y <= 0) {
          const x = klemme(this.pos.x, this.xFlach, this.xArc);
          const keV = this.vel.y ** 2 / (2 * g);
          const keH = this.vel.x ** 2 / (2 * g);
          this.z.Eth += keV + Math.max(0, this.pos.y);
          this.z.Emech = keH;
          this.z.s = this.pfad.naechstes(x, 0);
          this.z.v = this.vel.x;
          this.z.ruhe = false;
          this.phase = "nachlauf";
          this.pos = { x, y: 0 };
          return null;
        }
      }
      return null;
    }
    if (this.phase === "trichter") {
      this.tTrichter += dt;
      const u = Math.min(1, this.tTrichter / 1.5);
      const Eende = this.hA + this.restSchwung;
      const Eneu = this.ED - (this.ED - Eende) * u;
      this.z.Eth = this.EthD + (this.ED - Eneu);
      this.z.Emech = Eneu;
      const x = this.xD * (1 - u) ** 0.8 * Math.cos(4 * Math.PI * u);
      this.pos = { x, y: this.trichter(x) };
      if (u >= 1) {
        this.phase = "bahn";
        this.pos = { x: 0, y: this.hA };
        this.z.Emech = Eende;
        this.z.s = 0;
        this.z.v = Math.sqrt(2 * g * this.restSchwung);
        this.z.ruhe = false;
        this.runde++;
        const m = this.marke(0, stopp);
        if (m !== null) {
          this.z.v = 0;
          return m;
        }
      }
      return null;
    }
    return null;
  }
  energien() {
    const y = this.pos.y;
    return { hoehe: Math.max(0, y), bewegung: Math.max(0, this.z.Emech - y), chemisch: this.batt, thermisch: this.z.Eth };
  }
  // Ohne leer werdende Batterie (Dauerbetrieb für die Animation) lassen sich Batterie und
  // thermische Energie nicht sinnvoll als Säulen zeigen – dann nur Höhe und Bewegung.
  sichtbareKonten(): EnergieKey[] {
    return this.optionen.sockel && this.optionen.leer !== false ? this.konten : ["hoehe", "bewegung"];
  }
  objektOrt() {
    return { x: this.pos.x, y: this.pos.y };
  }
  // Genaue Lage der Stellen (Kugelmitte); die Plakette sitzt um m.ort versetzt daneben
  markenPunkt(k: any) {
    if (k === 0) return { x: 0, y: this.hA, nx: 0, ny: 1 };
    if (k === 1) return { x: this.xB, y: 0, nx: 0, ny: 1 };
    if (k === 2) return { x: this.xLip, y: this.yLip, nx: 0, ny: 1 };
    return { x: this.D.x, y: this.D.y, nx: 0, ny: 1 };
  }
}