// aus dem Bewegungslabor (gleicher Autor): Physikmodell der Szenen – Bahn-Simulationen (Teilchen auf einem Pfad, Reibung,
// exakte Energiebuchführung), Hüpf-Simulationen und Wärmebild-Gitter. Alles in „Kästchen“ (1 Kästchen Höhe = 1 Kästchen
// Höhenenergie), g = 39,24 Kästchen/s². Reine Rechnung ohne Zeichnen (Zeichnen: src/ui/content/bewegung/draw.ts).
export const TAU = Math.PI * 2;
export const klemme = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Energien einer Szene in Kästchen; Konten, die die Szene nicht hat, fehlen */
export interface Energien { hoehe: number; bewegung: number; spann?: number; chemisch?: number; thermisch: number }
export type EnergieKey = keyof Energien;
/** Stelle (A–E / 1–6) einer Szene */
export interface Marke { name: string; text: string; s?: number; art?: "start" | "durchgang" | "umkehr"; ort?: [number, number]; versatz?: number }
export interface Ansicht { mx: number; my: number; k: number }
export interface Rahmen { x0: number; y0: number; x1: number; y1: number }
/** Zustand des Teilchens auf dem Pfad */
export interface Teilchen { s: number; v: number; Emech: number; Eth: number; ruhe: boolean }
export interface PfadPunkt { x: number; y: number; tx: number; ty: number; nx: number; ny: number }

export class Pfad {
  p: [number, number][];
  s: number[];
  L: number;
  constructor(punkte: [number, number][]) {
    this.p = punkte;
    this.s = [0];
    for (let i = 1; i < punkte.length; i++) {
      this.s.push(this.s[i - 1] + Math.hypot(punkte[i][0] - punkte[i - 1][0], punkte[i][1] - punkte[i - 1][1]));
    }
    this.L = this.s[this.s.length - 1];
  }
  index(s: number) {
    let lo = 0, hi = this.s.length - 1;
    while (hi - lo > 1) {
      const m = lo + hi >> 1;
      if (this.s[m] <= s) lo = m;
      else hi = m;
    }
    return lo;
  }
  at(s: number): PfadPunkt {
    s = klemme(s, 0, this.L);
    const i = Math.min(this.index(s), this.p.length - 2);
    const a = this.p[i], b = this.p[i + 1];
    const l = this.s[i + 1] - this.s[i] || 1e-9;
    const u = (s - this.s[i]) / l;
    const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, tx, ty, nx: -ty, ny: tx };
  }
  /** Bogenlänge des Punktes, der (x, y) am nächsten liegt. */
  naechstes(x: number, y: number) {
    let best = 0, d = Infinity;
    for (let i = 0; i < this.p.length; i++) {
      const dd = (this.p[i][0] - x) ** 2 + (this.p[i][1] - y) ** 2;
      if (dd < d) {
        d = dd;
        best = i;
      }
    }
    return this.s[best];
  }
}
export function abtasten(f: (t: number) => [number, number], t0: number, t1: number, schritt = 0.02) {
  const n = Math.max(2, Math.ceil(Math.abs(t1 - t0) / schritt));
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) pts.push(f(t0 + (t1 - t0) * i / n));
  return pts;
}
export function verbinde(...teile: [number, number][][]) {
  const out: [number, number][] = [];
  for (const t of teile) for (const p of t) {
    const l = out[out.length - 1];
    if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 1e-6) out.push(p);
  }
  return out;
}
export function bewege(z: Teilchen, pfad: Pfad, g: number, mu: number, dt: number, pruefe?: (sAlt: number, sNeu: number, vAlt: number, vNeu: number) => number | null): number | null {
  const n = Math.max(1, Math.ceil(dt / 5e-4));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    if (z.ruhe) return null;
    const p = pfad.at(z.s);
    let a = -g * p.ty;
    if (mu > 0) {
      if (Math.abs(z.v) < 0.03 && Math.abs(p.ty) <= mu * 1.05) {
        z.v = 0;
        z.ruhe = true;
        return null;
      }
      a -= mu * g * Math.sign(z.v || a);
    }
    const sAlt = z.s, vAlt = z.v;
    z.v += a * h;
    z.s += z.v * h;
    if (z.s <= 0) {
      z.s = 0;
      z.v = 0;
    }
    if (z.s >= pfad.L) {
      z.s = pfad.L;
      z.v = 0;
    }
    if (mu > 0) {
      const w = mu * Math.abs(z.s - sAlt);
      z.Eth += w;
      z.Emech -= w;
    }
    const ke = z.Emech - pfad.at(z.s).y;
    if (ke < 0) {
      z.s = sAlt;
      z.v = 0;
    } else if (Math.abs(z.v) > 0.4) z.v = Math.sign(z.v) * Math.sqrt(2 * g * ke);
    if (pruefe) {
      const r = pruefe(sAlt, z.s, vAlt, z.v);
      if (r != null) return r;
    }
  }
  return null;
}
/** Wärmebild-Gitter (240 × 140 Felder zu je 5 Logik-Pixeln; Summe bleibt erhalten) */
export class Waerme {
  w: number;
  h: number;
  f: Float32Array;
  leer: boolean;
  tmp?: Float32Array;
  constructor() {
    this.w = 240;
    this.h = 140;
    this.f = new Float32Array(this.w * this.h);
    this.leer = true;
  }
  reset() {
    this.f.fill(0);
    this.leer = true;
  }
  /** Wärme menge (in Kästchen thermischer Energie) bei (px, py) verteilen, Streuradius in px. */
  gib(px: number, py: number, menge: number, radius = 20) {
    const cx = px / 5, cy = py / 5, sg = Math.max(1, radius / 5), R = Math.ceil(3.5 * sg);
    const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(this.w - 1, Math.ceil(cx + R));
    const y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(this.h - 1, Math.ceil(cy + R));
    let summe = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) summe += Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sg * sg));
    if (!summe) return;
    const f = menge * 900 / summe;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.f[y * this.w + x] += f * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sg * sg));
    this.leer = false;
  }
  /**
   * Langsames Ausbreiten. Es geht nichts verloren: keine Abkühlung, und am Rand fließt
   * nichts hinaus. Die Wärme bleibt also im Bild, sie verteilt sich nur allmählich.
   */
  schritt(dt: number) {
    if (this.leer) return;
    const { w, h, f } = this, a = Math.min(0.2, dt * 0.5);
    const g = this.tmp ?? (this.tmp = new Float32Array(w * h));
    for (let y = 0; y < h; y++) {
      const o = y > 0 ? -w : 0, u = y < h - 1 ? w : 0;
      for (let x = 0; x < w; x++) {
        const i = y * w + x, l = x > 0 ? -1 : 0, r = x < w - 1 ? 1 : 0;
        g[i] = f[i] + a * (f[i + l] + f[i + r] + f[i + o] + f[i + u] - 4 * f[i]);
      }
    }
    f.set(g);
  }
  summe() {
    let s = 0;
    for (const v of this.f) s += v;
    return s / 900;
  }
}
/**
 * Basis aller Szenen. Die Unterklassen setzen ihre Felder im Konstruktor (Index-Signatur: wie im Original lose getypt);
 * hier stehen nur die Felder, die Außenstehende (Zeichnen, Prüfen) brauchen.
 */
export class Sim {
  [key: string]: any;
  declare id: string;
  declare titel: string;
  declare text: string;
  /** Konten der Szene (Schlüssel von Energien) */
  declare konten: EnergieKey[];
  /** Höhe der Säulen in Kästchen (8; Achterbahn 10, weil die Starthöhe bis 9 geht; Murmelbahn 15) */
  declare skala: number;
  declare marken: Marke[];
  declare ansicht: Ansicht;
  declare rahmen?: Rahmen;
  declare g: number;
  declare fertig: boolean;
  declare durchlaufFertig: boolean;
  declare treffer: number;
  optionen: Record<string, any> = {};
  waerme: Waerme = new Waerme();
  /** Wärmebild mitrechnen (nur wenn es angezeigt wird; spart Rechenzeit) */
  heizAn = false;
  /** Thermische Energie dE an der Stelle (x, y) in Weltkoordinaten als Wärme ablegen. */
  heiz(x: number, y: number, dE: number, streu = 0.4) {
    if (!(dE > 0) || !this.heizAn) return;
    const { mx, my, k } = this.ansicht;
    this.waerme.gib(mx + x * k, my - y * k, dE, streu * k);
  }
  /**
   * Springt an Marke k (erster Durchlauf). Liefert false, wenn sie nicht erreicht wird.
   * Mit Reibung erreicht der Körper die Höhe der letzten Umkehrpunkte nicht mehr genau: dann zählt beim zweiten Anlauf
   * („locker“) der tatsächliche Umkehrpunkt als diese Stelle. Die Rechnung für Aufgaben (energiesAt) bleibt streng.
   */
  springeZu(k: number) {
    if (this.springeVersuch(k)) return true;
    this.locker = true;
    if (this.springeVersuch(k)) return true;
    this.locker = false;
    this.reset();
    return false;
  }
  springeVersuch(k: number) {
    this.reset();
    if (k === 0) return true;
    for (let i = 0; i < 6e3; i++) {
      const r = this.schritt(1 / 120, true);
      if (r === k) return true;
      if (this.fertig || this.durchlaufFertig) break;
    }
    return false;
  }
  /** Reibung wirkt sofort, ohne Neustart; alle anderen Schalter starten neu. */
  setzeOption(id: string, wert: any) {
    this.optionen[id] = wert;
    if (id === "reibung" && this.reibungLive) {
      this.reibungLive(wert);
      return;
    }
    this.reset();
  }
  // Bahn- und Hüpf-Simulationen lesen die Reibung bei jedem Schritt – nichts weiter zu tun
  reibungLive(_an?: boolean) {
  }
  reset() {}
  schritt(_dt: number, _stopp = false): number | null { return null; }
  energien(): Energien { return { hoehe: 0, bewegung: 0, thermisch: 0 }; }
  /** Das thermische Konto bleibt sichtbar, solange Energie darauf ist (auch nach dem Ausschalten). */
  sichtbareKonten(): EnergieKey[] {
    return this.konten.filter((k) => k !== "thermisch" || this.optionen.reibung || (this.energien().thermisch ?? 0) > 0.01);
  }
  /** Ort des bewegten Objekts (Weltkoordinaten) – für die schwebende Säulentafel. */
  objektOrt() {
    return { x: 0, y: this.y ?? 0 };
  }
}
export class BahnSim extends Sim {
  reset() {
    this.baue?.();
    const s0 = this.marken[0].s;
    const y0 = this.pfad.at(s0).y;
    this.z = { s: s0, v: 0, Emech: y0, Eth: 0, ruhe: false };
    // niedrigerer Start (setzeStartHoehe): erste Stelle, die der Körper noch vor sich hat
    const danach = this.startHoehe === undefined ? 1 : this.marken.findIndex((m: Marke, i: number) => i > 0 && (m.s as number) > (s0 as number) + 0.05);
    this.naechste = danach < 1 ? 1 : danach;
    this.treffer = 0;
    this.durchlaufFertig = false;
    this.zuletzt = -1;
    this.richtung = 1;
    this.fertig = false;
    this.zeit = 0;
    this.waerme.reset();
  }
  /** Wo entsteht die Wärme? Standard: an der Berührstelle mit der Bahn. */
  heizBahn(dE: any) {
    const p = this.objektPunkt();
    this.heiz(p.x - p.nx * 0.15, p.y - p.ny * 0.15, dE, 0.35);
  }
  pruefer(stopp: any) {
    const umkehrBei = (m: Marke, vAlt: number, vNeu: number, sNeu: number) => vAlt !== 0 && (vNeu === 0 || Math.sign(vNeu) !== Math.sign(vAlt)) && (this.locker || Math.abs(sNeu - m.s!) < 2.5 && Math.abs(this.pfad.at(sNeu).y - this.pfad.at(m.s!).y) < 0.3);
    return (sAlt: number, sNeu: number, vAlt: number, vNeu: number) => {
      if (this.durchlaufFertig) {
        for (let k2 = 0; k2 < this.marken.length; k2++) {
          const m2 = this.marken[k2];
          const hit2 = m2.art === "durchgang" ? (sAlt - m2.s!) * (sNeu - m2.s!) < 0 || sNeu === m2.s && sAlt !== m2.s : umkehrBei(m2, vAlt, vNeu, sNeu);
          if (!hit2 || m2.art === "umkehr" && k2 === this.zuletzt && Math.abs(sNeu - this.zuletztS) < 0.05) continue;
          this.zuletzt = k2;
          this.zuletztS = sNeu;
          this.treffer = k2;
          if (!stopp) return null;
          if (m2.art === "durchgang") {
            this.z.s = m2.s;
            const ke = Math.max(0, this.z.Emech - this.pfad.at(m2.s).y);
            this.z.v = (Math.sign(vNeu) || 1) * Math.sqrt(2 * this.g * ke);
          } else this.z.v = 0;
          return k2;
        }
        return null;
      }
      const m = this.marken[this.naechste];
      if (!m) return null;
      let hit = false;
      if (m.art === "durchgang") hit = sAlt !== sNeu && (sAlt - m.s!) * (sNeu - m.s!) <= 0;
      else if (m.art === "umkehr") {
        hit = umkehrBei(m, vAlt, vNeu, sNeu);
        if (!hit && !this.locker && vAlt !== 0 && (vNeu === 0 || Math.sign(vNeu) !== Math.sign(vAlt))) {
          this.durchlaufFertig = true;
          return null;
        }
      }
      if (!hit) return null;
      const k = this.naechste++;
      this.treffer = k;
      this.zuletzt = k;
      this.zuletztS = sNeu;
      if (this.naechste >= this.marken.length) this.durchlaufFertig = true;
      if (stopp) {
        if (m.art === "durchgang") {
          this.z.s = m.s;
          const ke = Math.max(0, this.z.Emech - this.pfad.at(m.s).y);
          this.z.v = (Math.sign(vNeu) || 1) * Math.sqrt(2 * this.g * ke);
        } else this.z.v = 0;
        return k;
      }
      return null;
    };
  }
  schritt(dt: any, stopp = false) {
    this.zeit += dt;
    const mu = this.optionen.reibung ? this.mu : 0;
    const EthAlt = this.z.Eth;
    const r = bewege(this.z, this.pfad, this.g, mu, dt, this.pruefer(stopp));
    this.heizBahn(this.z.Eth - EthAlt);
    if (this.z.v) this.richtung = Math.sign(this.z.v);
    if (this.z.ruhe) this.fertig = true;
    return r;
  }
  energien() {
    const y = this.pfad.at(this.z.s).y;
    return { hoehe: Math.max(0, y), bewegung: Math.max(0, this.z.Emech - y), thermisch: this.z.Eth };
  }
  objektPunkt() {
    return this.pfad.at(this.z.s);
  }
  objektOrt() {
    if (this.pos && (this.phase === "absturz" || this.phase === "liegt")) return { x: this.pos.x, y: this.pos.y + 0.5 };
    const p = this.objektPunkt();
    return { x: p.x, y: p.y + (this.objektHoehe ?? 0.5) };
  }
  markenPunkt(k: any) {
    const p = this.pfad.at(this.marken[k].s);
    return { x: p.x, y: p.y, nx: p.nx, ny: p.ny };
  }
}
export class HuepfSim extends Sim {
  /** Fall aus dieser Höhe (Kästchen, höchstens die Standardhöhe): Der Körper startet aus der Ruhe. */
  setzeStartHoehe(h: number) {
    this.h0 = klemme(h, 0.5, 8);
    this.reset();
  }
  objektOrt() {
    return { x: 0, y: this.y + (this.objektHoehe ?? 0.45) };
  }
  reset() {
    this.y = this.h0;
    this.v = 0;
    this.phase = "flug";
    this.phi = 0;
    this.E = this.h0;
    this.Eth = 0;
    this.Ek = 0;
    this.EthK = 0;
    this.verlustK = 0;
    this.naechste = 1;
    this.treffer = 0;
    this.fertig = false;
    this.zeit = 0;
    this.durchlaufFertig = false;
    this.waerme.reset();
    this.ballWaerme = 0;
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
    const EthAlt = this.Eth;
    const r = this.schrittIntern(dt, stopp);
    this.heizAufprall(this.Eth - EthAlt);
    if (this.ballWaerme > 1e-3) {
      const ab = this.ballWaerme * (1 - Math.exp(-0.15 * dt));
      this.ballWaerme -= ab;
      this.heiz(0, this.y + 0.45, ab, 0.45);
    }
    return r;
  }
  schrittIntern(dt: any, stopp: any) {
    this.zeit += dt;
    const n = Math.max(1, Math.ceil(dt / 5e-4)), h = dt / n, g = this.g;
    for (let i = 0; i < n; i++) {
      if (this.fertig) return null;
      if (this.phase === "flug") {
        const yAlt = this.y, vAlt = this.v;
        this.v -= g * h;
        this.y += this.v * h;
        if (this.y <= 0 && this.v < 0) {
          this.y = 0;
          this.phase = "kontakt";
          this.phi = 0;
          this.Ek = this.E;
          this.EthK = this.Eth;
          this.verlustK = this.optionen.reibung ? this.verlust : 0;
          const r = this.marke(2, stopp);
          if (r) return r;
          continue;
        }
        const ke = this.E - this.y;
        if (ke < 0) {
          this.y = yAlt;
          this.v = 0;
        } else if (Math.abs(this.v) > 0.4) this.v = Math.sign(this.v) * Math.sqrt(2 * g * ke);
        const mitte = this.h0 / 2;
        if (vAlt < 0 && yAlt !== mitte && (yAlt - mitte) * (this.y - mitte) <= 0) {
          const r = this.marke(1, stopp);
          if (r) {
            if (stopp) {
              this.y = mitte;
              this.v = -Math.sqrt(2 * g * Math.max(0, this.E - mitte));
            }
            return r;
          }
        }
        if (vAlt > 0 && yAlt !== mitte && (yAlt - mitte) * (this.y - mitte) <= 0) {
          const r = this.marke(4, stopp);
          if (r) {
            if (stopp) {
              this.y = mitte;
              this.v = Math.sqrt(2 * g * Math.max(0, this.E - mitte));
            }
            return r;
          }
        }
        if (vAlt > 0 && this.v <= 0) {
          if (!this.locker && Math.abs(this.y - this.h0) > 0.3) {
            if (!this.durchlaufFertig && this.naechste === 5) this.durchlaufFertig = true;
          } else {
            const r = this.marke(5, stopp);
            if (r) {
              if (stopp) this.v = 0;
              return r;
            }
          }
        }
      } else {
        const phiAlt = this.phi;
        this.phi += Math.PI * h / this.kontaktDauer;
        if (phiAlt < Math.PI / 2 && this.phi >= Math.PI / 2) {
          const r = this.marke(3, stopp);
          if (r) {
            if (stopp) this.phi = Math.PI / 2;
            this.zwischen();
            return r;
          }
        }
        this.zwischen();
        if (this.phi >= Math.PI) {
          this.E = this.Ek * (1 - this.verlustK);
          this.Eth = this.EthK + this.Ek * this.verlustK;
          this.phase = "flug";
          this.y = 0;
          if (this.E < 0.05) {
            this.Eth += this.E;
            this.E = 0;
            this.fertig = true;
            this.v = 0;
            return null;
          }
          this.v = Math.sqrt(2 * g * this.E);
        }
      }
    }
    return null;
  }
  zwischen() {
    const u = Math.min(1, this.phi / Math.PI);
    this.Eth = this.EthK + this.Ek * this.verlustK * u;
  }
  energien() {
    if (this.phase === "kontakt") {
      const u = Math.min(1, this.phi / Math.PI);
      const Eeff = this.Ek * (1 - this.verlustK * u);
      return { hoehe: 0, bewegung: Eeff * Math.cos(this.phi) ** 2, spann: Eeff * Math.sin(this.phi) ** 2, thermisch: this.Eth };
    }
    return { hoehe: Math.max(0, this.y), bewegung: Math.max(0, this.E - this.y), spann: 0, thermisch: this.Eth };
  }
  einsinken() {
    return this.phase === "kontakt" ? Math.sin(this.phi) : 0;
  }
  /** In der Zeitlupe läuft der kurze Aufprall noch einmal 5-mal langsamer, damit man die Spannenergie sieht. */
  lupenTempo() {
    return this.phase === "kontakt" ? 0.2 : 1;
  }
}
