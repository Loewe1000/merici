// Drei Szenen mit EINMALIGEM Ablauf (kein Kreislauf): Bogenschuss, Aufziehauto, Fahrrad (bergab, bremsen).
// Jede Szene zeigt die Energiekonten EINES Gegenstands und endet damit, dass alle Energie als
// thermische Energie (T) in der Umgebung steckt. Reine Rechnung in Kästchen (wie basis.ts); das Zeichnen steht in
// src/ui/content/bewegung/draw-neu.ts.
//
// Aufbau: Jede Szene rechnet ihren ganzen Ablauf einmal im Voraus in eine Tabelle (480 Zeilen je Sekunde, ein Kanal je Konto
// und je Zeichenwert). Die Summe aller Konten ist in JEDER Zeile exakt 8 Kästchen, weil ein Konto immer als Rest zur Summe
// berechnet wird (T bzw. B). Die Simulation liest nur noch die Tabelle (Zeit → Zeile, linear dazwischen): Springen zu einer Stelle,
// Zeitlupe und Abspielen sind darum immer genau dasselbe Bild.
//

import type { Energien, EnergieKey, Marke } from "./basis";
import { Pfad, Sim, abtasten, klemme, verbinde } from "./basis";

const DT = 1 / 480;
const GESAMT = 8;

/** weicher Übergang 0 → 1 */
const glatt = (u: number) => { const x = klemme(u, 0, 1); return x * x * (3 - 2 * x); };

/** Wert einer Reihe zur Zeit t (linear zwischen den Zeilen; vor 0 und nach dem Ende der erste bzw. letzte Wert) */
function lies(r: ArrayLike<number>, t: number, dt = DT) {
  const x = klemme(t / dt, 0, r.length - 1);
  const i = Math.min(Math.floor(x), r.length - 2);
  const u = x - i;
  return r[i] * (1 - u) + r[i + 1] * u;
}

/** Basis der Szenen mit Tabelle und einmaligem Ablauf */
export class ZeitSim extends Sim {
  reihen: Record<string, Float64Array> = {};
  tMarke: number[] = [];
  tEnde = 0;
  /** das Konto T gehört von Anfang an dazu (die Energie strömt am Ende in die Umgebung) */
  tImmer = true;
  t = 0;
  meldung: string | null = null;
  /** Kanäle anlegen (n Zeilen) */
  anlegen(n: number, namen: string[]) {
    this.reihen = {};
    for (const name of namen) this.reihen[name] = new Float64Array(n);
  }
  /** Zeitpunkt, bei dem eine Reihe zum ersten Mal die Bedingung erfüllt */
  erstes(name: string, ab: number, f: (v: number) => boolean) {
    const r = this.reihen[name];
    for (let i = Math.floor(ab / DT); i < r.length; i++) if (f(r[i])) return i * DT;
    return this.tEnde;
  }
  kanal(name: string, t = this.t) {
    return lies(this.reihen[name], t);
  }
  reset() {
    this.t = 0;
    this.zeit = 0;
    this.fertig = false;
    this.durchlaufFertig = false;
    this.treffer = 0;
    this.naechste = 1;
    this.waerme.reset();
  }
  /** Alle Konten stehen von Anfang an da (Spannenergie 0 usw. gehören zum Bild) */
  sichtbareKonten(): EnergieKey[] {
    return this.konten;
  }
  energien(t = this.t): Energien {
    const e: Energien = { hoehe: this.kanal("H", t), bewegung: this.kanal("B", t), thermisch: this.kanal("T", t) };
    if (this.konten.includes("spann")) e.spann = this.kanal("S", t);
    return e;
  }
  schritt(dt: number, stopp = false): number | null {
    const tAlt = this.t;
    let tNeu = Math.min(this.tEnde, tAlt + dt);
    let hit: number | null = null;
    for (let k = 1; k < this.tMarke.length; k++) {
      const tk = this.tMarke[k];
      if (tk > tAlt + 1e-9 && tk <= tNeu + 1e-9) {
        this.treffer = k;
        if (stopp) { hit = k; tNeu = tk; break; }
      }
    }
    this.t = tNeu;
    this.zeit = tNeu;
    const dT = this.kanal("T", tNeu) - this.kanal("T", tAlt);
    if (dT > 0 && this.heizAn) this.heizVerteile(dT, tNeu);
    if (tNeu >= this.tMarke[this.tMarke.length - 1] - 1e-9) this.durchlaufFertig = true;
    if (tNeu >= this.tEnde - 1e-9) this.fertig = true;
    return hit;
  }
  /** Wärme dT, die in diesem Schritt entstand, auf Orte der Szene verteilen (jede Szene überschreibt das) */
  heizVerteile(_dT: number, _t: number) {}
  objektOrt() {
    return this.ort();
  }
  ort(): { x: number; y: number } {
    return { x: 0, y: 0 };
  }
  /** Stelle k: Ort des Objekts zu diesem Zeitpunkt (für Plakette und gestrichelte Linie) */
  markenPunkt(k: number) {
    const p = this.ortBei(this.tMarke[k]);
    return { x: p.x, y: p.y, nx: 0, ny: 1 };
  }
  ortBei(_t: number): { x: number; y: number } {
    return { x: 0, y: 0 };
  }
  /** ZeitSim-Szenen haben nur die Tabelle: Bahn, Murmel und Kollegen gibt es nicht */
  setzeStartHoehe(_h: number) {}
}

// ---------------------------------------------------------------------------
// 1. Bogenschuss nach oben

/**
 * Ein Pfeil wird nach oben geschossen (die Bahn ist eine Gerade; oben dreht sich der Pfeil um). Die Energie steckt zuerst als Spannenergie im gespannten Bogen (S), wird beim
 * Abschuss Bewegungsenergie (B) und Höhenenergie (H), im höchsten Punkt ist sie ganz Höhenenergie, beim Fallen wieder Bewegungsenergie.
 * Am Boden wird der Pfeil abgebremst und kippt um: Die Energie strömt als thermische Energie (T) in Pfeil, Boden und Luft.
 * Höhe H = Höhe der Pfeilmitte über dem Boden (Pfeil 2 Kästchen lang), am Anfang 1,5; gespannt: S 6,5 + H 1,5 = 8.
 * Das Konto T spielt erst am Boden eine Rolle: Es wird erst gezeigt, wenn der Pfeil aufgetroffen ist (vorher ist es 0).
 */
export class Bogenschuss extends ZeitSim {
  constructor() {
    super();
    this.id = "bogen";
    this.titel = "Bogenschuss";
    this.art = "Wahl";
    this.text = "Ein Pfeil wird nach oben geschossen und fällt wieder herunter.";
    this.konten = ["hoehe", "bewegung", "spann", "thermisch"];
    this.skala = 8;
    this.g = 39.24;
    this.rahmen = { x0: 330, y0: 30, x1: 830, y1: 692 };
    this.ansicht = { mx: 600, my: 640, k: 56 };
    this.marken = [
      { name: "A", text: "Bogen gespannt, Pfeil in Ruhe", ort: [-2.6, -0.05] },
      { name: "B", text: "Pfeil verlässt den Bogen", ort: [-1.7, 0.75] },
      { name: "C", text: "höchster Punkt", ort: [-1.8, 0] },
      { name: "D", text: "fällt, so hoch wie bei B", ort: [1.8, 0.45] },
      { name: "E", text: "Pfeilspitze berührt den Boden", ort: [2.0, 0.2] },
    ] as Marke[];
    this.baue();
    this.reset();
  }
  baue() {
    const g = this.g, S0 = 6.5, d = 1.5, H0 = 1.5, hold = 0.4, halb = 1;
    this.S0 = S0; this.d = d; this.H0 = H0;
    // Abschuss: Die Sehne gibt den Pfeil über d = 1,5 Kästchen frei. Spannenergie S = S0 (1 − x/d)², dazu hebt sich der Pfeil.
    const h = 2e-5;
    let tau = 0, x = 0, v = 0;
    const xs = [0];
    while (x < d) {
      v += g * (2 * S0 * (1 - x / d) / d - 1) * h;
      x += v * h;
      tau += h;
      xs.push(x);
    }
    const tL = tau;
    const yStart = H0 + d, v1 = Math.sqrt(2 * g * (GESAMT - yStart));
    const t1 = hold + tL, tOben = t1 + v1 / g, tD = t1 + 2 * v1 / g;
    const tE = t1 + (v1 + Math.sqrt(v1 * v1 + 2 * g * (yStart - halb))) / g;
    const kipp = 0.3;
    this.tEnde = tE + kipp;
    const n = Math.ceil(this.tEnde / DT) + 2;
    this.anlegen(n, ["H", "B", "S", "T", "y", "phi", "dx", "bogen", "hand"]);
    const R = this.reihen;
    for (let i = 0; i < n; i++) {
      const t = i * DT;
      let y = H0, S = S0, T = 0, B = 0, phi = 0, dx = 0;
      if (t < hold) { y = H0; S = S0; B = 0; }
      else if (t < t1) {
        const xi = xs[Math.min(xs.length - 1, Math.round((t - hold) / h))];
        y = H0 + xi;
        S = S0 * (1 - xi / d) ** 2;
        B = GESAMT - y - S;
      } else if (t < tE) {
        const s = t - t1;
        y = yStart + v1 * s - 0.5 * g * s * s;
        S = 0;
        B = GESAMT - y;
        phi = Math.PI * glatt((t - (tOben - 0.2)) / 0.4);
      } else {
        const u = klemme((t - tE) / kipp, 0, 1), th = Math.PI * u / 2;
        y = halb * Math.cos(th);
        S = 0;
        B = (GESAMT - 1) * (1 - u) ** 2;
        T = GESAMT - y - B;
        phi = Math.PI - th;
        dx = -halb * Math.sin(th);
      }
      R.H[i] = y; R.S[i] = S; R.B[i] = B; R.T[i] = T;
      R.y[i] = y; R.phi[i] = phi; R.dx[i] = dx;
      R.bogen[i] = S / S0;
      R.hand[i] = t < t1 ? 1 : Math.max(0, 1 - (t - t1) / 0.35);
    }
    this.tMarke = [0, t1, tOben, tD, tE];
    this.tAbschuss = t1;
    this.meldung = "Der Pfeil liegt im Gras. Seine Energie steckt jetzt als thermische Energie in Pfeil, Boden und Luft.";
  }
  /** T erscheint erst, wenn thermische Energie entsteht (der Pfeil trifft den Boden); davor ist die Säule nur Ballast */
  sichtbareKonten(): EnergieKey[] {
    return this.kanal("T") > 1e-6 || this.fertig ? this.konten : this.konten.filter((k) => k !== "thermisch");
  }
  ort() {
    return { x: this.kanal("dx"), y: this.kanal("y") };
  }
  ortBei(t: number) {
    return { x: this.kanal("dx", t), y: this.kanal("y", t) };
  }
  heizVerteile(dT: number) {
    // Der Pfeil stoppt im Boden: Spitze, Boden und ein wenig der Pfeil selbst werden warm
    const x = -0.1;
    this.heiz(x, 0, dT * 0.5, 0.45);
    this.heiz(x + 0.5, 0.05, dT * 0.2, 0.5);
    this.heiz(this.kanal("dx"), Math.max(0.3, this.kanal("y")), dT * 0.3, 0.35);
  }
}

// ---------------------------------------------------------------------------
// 2. Aufziehauto

/**
 * Ein Aufziehauto: Die aufgezogene Feder (S) gibt ihre Energie gleichmäßig ab, das Auto wird schneller und fährt (B). Dabei reiben
 * Getriebe und Räder, und der Boden wird gestreift: Jede Fahrt erzeugt thermische Energie (T). Ist die Feder leer, rollt das Auto
 * aus und bleibt stehen: Zum Schluss steckt alles als thermische Energie in der Umgebung.
 */
export class Aufziehauto extends ZeitSim {
  constructor() {
    super();
    this.id = "aufziehauto";
    this.titel = "Aufziehauto";
    this.art = "Wahl";
    this.text = "Ein Aufziehauto fährt los, bis die Feder leer ist, und rollt dann aus.";
    this.konten = ["bewegung", "spann", "thermisch"];
    this.skala = 8;
    this.g = 39.24;
    this.rahmen = { x0: 0, y0: 310, x1: 1100, y1: 690 };
    this.ansicht = { mx: 130, my: 560, k: 54 };
    this.marken = [
      { name: "A", text: "Feder aufgezogen, Auto steht", ort: [-1.2, 3.0] },
      { name: "B", text: "Auto fährt los", ort: [0.9, 2.6] },
      { name: "C", text: "unterwegs, Feder halb leer", ort: [0, 2.6] },
      { name: "D", text: "Feder ist leer", ort: [0, 2.6] },
      { name: "E", text: "Auto steht still", ort: [0, 2.6] },
    ] as Marke[];
    this.baue();
    this.reset();
  }
  baue() {
    const Tf = 3.2, hold = 0.3, m = 1.95, c = 2.6, sub = 8, h = DT / sub;
    const zeilen: { S: number; B: number; T: number; x: number }[] = [];
    let T = 0, x = 0, t = 0, stopp = -1;
    const S = (tt: number) => (tt < hold ? GESAMT : Math.max(0, GESAMT - GESAMT * (tt - hold) / Tf));
    for (let i = 0; i < 4e4; i++) {
      const s = S(t), B = Math.max(0, GESAMT - s - T);
      zeilen.push({ S: s, B, T, x });
      if (s <= 0 && B < 4e-4) { stopp = i; break; }
      for (let j = 0; j < sub; j++) {
        const b = Math.max(0, GESAMT - S(t) - T);
        T += m * Math.sqrt(b) * h;
        x += c * Math.sqrt(b) * h;
        t += h;
      }
    }
    // die letzte Zeile: Auto steht, alles ist T
    const letzte = zeilen[stopp];
    zeilen[stopp] = { S: 0, B: 0, T: GESAMT, x: letzte.x };
    const extra = Math.round(0.25 / DT);
    for (let i = 0; i < extra; i++) zeilen.push({ S: 0, B: 0, T: GESAMT, x: letzte.x });
    const n = zeilen.length;
    this.anlegen(n, ["H", "B", "S", "T", "x", "rad", "schluessel"]);
    const R = this.reihen;
    let rad = 0, xAlt = 0;
    zeilen.forEach((z, i) => {
      R.H[i] = 0; R.S[i] = z.S; R.B[i] = z.B; R.T[i] = z.T; R.x[i] = z.x;
      rad += (z.x - xAlt) / 0.42; xAlt = z.x;
      R.rad[i] = rad;
      R.schluessel[i] = (GESAMT - z.S) * 0.45;
    });
    this.tEnde = (stopp + 1) * DT;
    this.tMarke = [0, hold + Tf / 8, hold + Tf / 2, hold + Tf, this.tEnde];
    this.meldung = "Das Auto steht. Die Spannenergie der Feder steckt jetzt als thermische Energie in Rädern, Getriebe, Boden und Luft.";
  }
  ort() {
    return { x: this.kanal("x"), y: 0 };
  }
  ortBei(t: number) {
    return { x: this.kanal("x", t), y: 1.1 };
  }
  heizVerteile(dT: number) {
    const x = this.kanal("x");
    this.heiz(x, 0.2, dT * 0.45, 0.45);
    this.heiz(x - 0.9, 0.4, dT * 0.12, 0.3);
    this.heiz(x + 0.9, 0.4, dT * 0.12, 0.3);
    this.heiz(x, 0.9, dT * 0.31, 0.5);
  }
}

// ---------------------------------------------------------------------------
// 3. Fahrrad bergab und Bremsen

/**
 * Ein Fahrrad (mit Fahrerin) rollt ohne zu treten einen Hügel hinunter: Höhenenergie wird Bewegungsenergie, die Rollreibung und der
 * Luftwiderstand geben dabei etwas thermische Energie (T) ab. Unten wird gebremst: Die Bewegungsenergie wird thermische Energie in
 * Bremsen, Felgen und Luft. Am Ende steht das Fahrrad, und alles steckt in der Umgebung. Konten: H, B, T.
 */
export class Fahrrad extends ZeitSim {
  constructor() {
    super();
    this.id = "fahrrad";
    this.titel = "Fahrrad bergab";
    this.art = "Wahl";
    this.text = "Ein Fahrrad rollt einen Hügel hinunter. Unten wird gebremst, bis es steht.";
    this.konten = ["hoehe", "bewegung", "thermisch"];
    this.skala = 8;
    this.g = 10;
    this.rahmen = { x0: 20, y0: 30, x1: 1150, y1: 692 };
    this.ansicht = { mx: 250, my: 610, k: 46 };
    this.marken = [
      { name: "A", text: "oben auf dem Hügel, Fahrrad steht", ort: [-0.8, 2.3] },
      { name: "B", text: "halb hoch am Hang", ort: [0.4, 2.3] },
      { name: "C", text: "unten am Hügel", ort: [0, 2.3] },
      { name: "D", text: "die Bremse wird gezogen", ort: [0, 2.3] },
      { name: "E", text: "das Fahrrad steht", ort: [0, 2.3] },
    ] as Marke[];
    this.baue();
    this.reset();
  }
  baue() {
    const g = this.g, R = 3, tanA = 0.9, alpha = Math.atan(tanA), hold = 0.5;
    const ya = R * (1 - Math.cos(alpha)), xa = (8 - ya) / tanA;
    const cx = xa + R * Math.sin(alpha), cy = R * Math.cos(alpha) + ya;
    const hang = abtasten((x) => [x, 8 - tanA * x], 0, xa, 0.02);
    const bogen = abtasten((p) => [cx + R * Math.sin(p), cy - R * Math.cos(p)], -alpha, 0, 0.004);
    const flach = abtasten((x) => [x, 0], cx, 24, 0.02);
    this.pfad = new Pfad(verbinde(hang, bogen, flach));
    this.xBremse = 12;
    const sBremse = this.pfad.naechstes(this.xBremse, 0);
    const muR = 0.09, muB = 1.2, sub = 8, h = DT / sub;
    // Fahrt: v aus der Energie, Reibung wie in basis.bewege (Abgabe an die Umgebung je Weg = mu); T ist der Rest zur Summe
    let s = 0, v = 0, D = 0, bremst = false, stopp = -1, tBremse = -1;
    const zeilen: { s: number; bremst: number }[] = [];
    for (let i = 0; i < 4e4; i++) {
      const t = i * DT;
      zeilen.push({ s, bremst: bremst ? 1 : 0 });
      if (stopp >= 0) break;
      if (t < hold) continue;
      for (let j = 0; j < sub; j++) {
        const p = this.pfad.at(s);
        if (!bremst && s >= sBremse) { bremst = true; tBremse = t; }
        const mu = muR + (bremst ? muB : 0);
        v += (-g * p.ty - mu * g) * h;
        if (v <= 0) { v = 0; if (s > 1 || bremst) { stopp = i; break; } }
        const ds = v * h;
        s += ds;
        D += mu * ds;
        const b = GESAMT - this.pfad.at(s).y - D;
        if (v > 0.4) v = Math.sqrt(2 * g * Math.max(0, b));
        if (b <= 0 && s > 1) { stopp = i; break; }
      }
    }
    const tStopp = (zeilen.length - 1) * DT;
    this.tEnde = tStopp + 0.3;
    const n = Math.ceil(this.tEnde / DT) + 2;
    this.anlegen(n, ["H", "B", "S", "T", "x", "y", "winkel", "rad", "bremse"]);
    const Ra = this.reihen;
    let rad = 0, sAlt = 0;
    for (let i = 0; i < n; i++) {
      const z = zeilen[Math.min(i, zeilen.length - 1)];
      const nachStopp = i >= zeilen.length - 1;
      const p = this.pfad.at(z.s);
      Ra.H[i] = p.y;
      Ra.B[i] = nachStopp ? 0 : Math.max(0, GESAMT - p.y - 0);
      Ra.x[i] = p.x; Ra.y[i] = p.y; Ra.winkel[i] = Math.atan2(p.ty, p.tx);
      rad += (z.s - sAlt) / 0.5; sAlt = z.s;
      Ra.rad[i] = rad;
      Ra.bremse[i] = nachStopp ? 0 : z.bremst;
    }
    // B und T aus der abgegebenen Energie D(s): zweiter Lauf mit denselben Zeilen
    let Dsum = 0, sPrev = 0;
    for (let i = 0; i < n; i++) {
      const z = zeilen[Math.min(i, zeilen.length - 1)];
      const nachStopp = i >= zeilen.length - 1;
      Dsum += (z.s - sPrev) * (muR + (Ra.bremse[i] > 0.5 ? muB : 0)); sPrev = z.s;
      Ra.B[i] = nachStopp ? 0 : Math.max(0, GESAMT - Ra.H[i] - Dsum);
      Ra.T[i] = GESAMT - Ra.H[i] - Ra.B[i];
    }
    this.sBremse = sBremse;
    // Stellen: A Start, B halb hoch (H = 4), C unten (Ende des Bogens), D Bremse wird gezogen, E Ende
    const tB = this.erstes("H", hold, (hh) => hh <= 4);
    const tC = this.erstes("x", hold, (xx) => xx >= cx - 1e-3);
    this.tMarke = [0, tB, tC, Math.max(tC + 0.05, tBremse), this.tEnde];
    this.tBremse = tBremse;
    this.meldung = "Das Fahrrad steht. Die Energie steckt jetzt als thermische Energie in Bremsen, Reifen, Straße und Luft.";
  }
  ort() {
    return this.ortBei(this.t);
  }
  ortBei(t: number) {
    return { x: this.kanal("x", t), y: this.kanal("y", t) + 1 };
  }
  heizVerteile(dT: number, t: number) {
    const p = { x: this.kanal("x"), y: this.kanal("y") };
    const bremst = this.kanal("bremse", t) > 0.5;
    this.heiz(p.x + 0.9, p.y + 0.6, dT * (bremst ? 0.55 : 0.2), 0.35);
    this.heiz(p.x, p.y + 0.1, dT * (bremst ? 0.25 : 0.5), 0.45);
    this.heiz(p.x + 0.4, p.y + 1.2, dT * (bremst ? 0.05 : 0.3), 0.4);
    this.heiz(p.x + 3.2, p.y + 0.1, dT * (bremst ? 0.15 : 0), 0.8);
  }
}
