// Bühne des Stromkreis-Labors: flache Zeichnung (Canvas 2D, ohne three.js) in drei Ansichten. Wirklichkeit: Bauteile von oben. Elektronengas:
// Röhrenbild, Farbe und Dichte zeigen den Druck. Höhe: Stufenbild, dieselben Rohre liegen auf der Höhe ihres Drucks bzw. Potenzials.
// Rechnung und Bewegung kommen aus physik.ts und lauf.ts, hier wird nur gezeichnet. Maße in Zeichenpunkten, eingepasst in die freie Fläche der Bühne.
import { schilderAn } from "../ui/schilder";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { ZIELE, bruecke, type Ziel } from "./bruecke";
import { ortVon, streu } from "./gas";
import { STRECKEN, bauteilAb, baueLauf } from "./lauf";
import { DRAHT, GAS, HOEHE, K, LAMPE, LEER, PLAETZE, REAL, WIDERSTAND, helligkeit, normalisiere, teilAuf, type Knoten, type PlatzNr, type StromZustand } from "./physik";

const X = { bat: 96, a: 246, b: 410, c: 574 }, OBEN = 62, UNTEN = 252;
/** Bildausschnitt, der immer ganz zu sehen ist */
const BILD = { x: 8, y: 14, b: 674, h: 280 };
/** Meter auf dem Brett je Zeichenpunkt (die Teilchenzahl in gas.ts gilt je Meter) */
const JE_PUNKT = 0.13 / (X.b - X.a);
/** Stufenbild: Lage von Höhe 1 und 0, Abstand der Rückleitung zu ihrer Höhe */
const H1 = 58, H0 = 246, BECKEN = 30;

type RGB = readonly [number, number, number];
const BLAU: RGB = [37, 99, 235], MITTE: RGB = [139, 148, 163], ROT: RGB = [217, 45, 32], WEISS: RGB = [255, 255, 255], DUNKEL: RGB = [20, 26, 36];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB) => `rgb(${c.map(Math.round).join()})`;
const druckFarbe = (p: number): RGB => (p < 0.5 ? mix(BLAU, MITTE, p * 2) : mix(MITTE, ROT, p * 2 - 1));
/** Farben hell und dunkel. TON auf Vorrat (65 Druckstufen): voll für Teilchen, hell für die Füllung der Rohre, rand für ihren Rand */
const palette = (dunkel: boolean) => {
  const papier: RGB = dunkel ? [18, 24, 33] : [245, 247, 250];
  return {
    INK: dunkel ? "#e8edf4" : "#1c2430", GRAU: dunkel ? "#a9b4c2" : "#5b6675", PAPIER: css(papier), PLUS: dunkel ? "#ff8f84" : "#b3261e", MINUS: dunkel ? "#8db4ff" : "#1d4ed8",
    GITTER: dunkel ? "#2e3947" : "#ccd4de", GITTER_RAND: dunkel ? "#55637a" : "#a4aebb",
    TON: Array.from({ length: 65 }, (_, i) => {
      const c = druckFarbe(i / 64);
      return dunkel ? { voll: css(mix(c, WEISS, 0.5)), hell: css(mix(c, papier, 0.58)), rand: css(mix(c, WEISS, 0.2)) } : { voll: css(c), hell: css(mix(c, WEISS, 0.68)), rand: css(mix(c, DUNKEL, 0.25)) };
    }),
  };
};
const istDunkel = () => getComputedStyle(document.documentElement).colorScheme.trim() === "dark";
const komma = (v: number, n: number) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n).replace(".", ",");

/** Weg einer Strecke: Stützpunkte mit ihrer Stelle q */
type Weg = [q: number, x: number, y: number][];
const PLAN: readonly (readonly [number, number, number, number])[] = [
  [X.bat, OBEN, X.bat, UNTEN], [X.bat, OBEN, X.a, OBEN], [X.a, OBEN, X.b, OBEN], [X.b, OBEN, X.b, UNTEN],
  [X.b, OBEN, X.c, OBEN], [X.c, OBEN, X.c, UNTEN], [X.c, UNTEN, X.b, UNTEN], [X.b, UNTEN, X.bat, UNTEN],
];
const ECKEN: readonly (readonly [Knoten, number, number])[] = [["P", X.bat, OBEN], ["A", X.a, OBEN], ["B", X.b, OBEN], ["C", X.c, OBEN], ["M", X.bat, UNTEN], ["M", X.b, UNTEN], ["M", X.c, UNTEN]];

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: StromZustand = normalisiere(opts.zustand);
  let { INK, GRAU, PAPIER, PLUS, MINUS, GITTER, GITTER_RAND, TON } = palette(istDunkel());
  const ton = (p: number) => TON[Math.round(Math.min(1, Math.max(0, p)) * 64)]!;
  const schrift = getComputedStyle(host).fontFamily;
  const lauf = baueLauf(z);
  const { pIst, fluss, lies } = lauf;
  host.toggleAttribute("data-flach", true);
  const canvas = document.createElement("canvas");
  canvas.className = "sim-canvas sk-flach";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Stromkreis als flache Zeichnung. Bauteile setzt du mit den Tasten auf den Plätzen ein.");
  host.appendChild(canvas);
  // Tasten über den Plätzen und dem Schalter: für Finger, Maus, Tastatur und Bildschirmleser
  const tasten = new Map<Ziel, HTMLButtonElement>();
  for (const ziel of ZIELE) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "sk-ziel"; b.disabled = true;
    b.addEventListener("click", () => bruecke.onTippen?.(ziel, b));
    host.appendChild(b); tasten.set(ziel, b);
  }
  const g = canvas.getContext("2d")!;
  const ruhig = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  /** 0: Lage wie auf dem Brett, 1: Stufenbild */
  let stufig = z.modell === HOEHE ? 1 : 0;
  let hebelW = z.schalter ? 0 : 1;
  const hell: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let mass = 1, dx0 = 0, dy0 = 0, neu = true;

  // ---- Lage
  const yStufe = (p: number) => H0 + (H1 - H0) * p;
  /** Die Rückleitung liegt etwas außerhalb ihrer Höhe, sonst deckte sie Leitungen auf derselben Höhe zu */
  const yRueck = () => (lauf.technisch() ? H0 + BECKEN : H1 - BECKEN);
  /** Im Stufenbild rücken die Plätze auseinander: Dort stehen alle Bauteile senkrecht nebeneinander, mit ihren Werten dazwischen */
  const breit = (x: number) => (x === X.a ? 200 : x === X.b ? 392 : x === X.c ? 598 : x);
  /** Hat die Sicherung getrennt, beginnt die Leitung im Stufenbild neben der Batterie statt mitten auf ihr */
  const getrennt = () => (lauf.e.kurzschluss ? 36 : 0);
  const wege: Weg[] = STRECKEN.map(() => []);
  const legeWege = () => {
    STRECKEN.forEach((s, k) => {
      const [u1, y1, u2, y2] = PLAN[k]!, x1 = u1 + (breit(u1) - u1) * stufig, x2 = u2 + (breit(u2) - u2) * stufig, a = pIst[s.von], b = pIst[s.bis], leer = lauf.teil(s) === LEER;
      const ab = s.art === "batterie" ? 0.12 : bauteilAb(leer), bis = s.art === "batterie" ? 0.88 : 1 - ab;
      const ya = yStufe(a), yb = yStufe(b), xm = (x1 + x2) / 2, r = yRueck();
      let ziel: [number, number][];
      if (s.art === "leitung") ziel = [[x1, r], [x1 + (x2 - x1) * ab, r], [x1 + (x2 - x1) * bis, r], [x2, r]];
      else if (x1 === x2) {
        // senkrecht: an einer Lücke ein kurzer Stummel, sonst fällt der ganze Unterschied am Bauteil ab
        const st = leer ? Math.sign(yb - ya || 1) * Math.min(14, Math.abs(yb - ya) / 4) : 0;
        ziel = [[x1, ya], [x1, ya + st], [x1, yb - st], [x1, r]];
      } else ziel = leer ? [[x1, ya], [xm - 26, ya], [xm + 26, yb], [x2, yb]] : [[x1, ya], [xm, ya], [xm, yb], [x2, yb]];
      if (s.art === "schalter") ziel[0]![0] += getrennt();
      wege[k] = [0, ab, bis, 1].map((q, i) => [q, x1 + (x2 - x1) * q + (ziel[i]![0] - x1 - (x2 - x1) * q) * stufig, y1 + (y2 - y1) * q + (ziel[i]![1] - y1 - (y2 - y1) * q) * stufig]);
    });
  };
  const ort = { x: 0, y: 0, nx: 0, ny: 1 };
  const bei = (k: number, q: number) => {
    const w = wege[k]!;
    let i = 1;
    while (i < 3 && q > w[i]![0]) i++;
    const [q0, x0, y0] = w[i - 1]!, [q1, x1, y1] = w[i]!, t = (q - q0) / (q1 - q0), l = Math.hypot(x1 - x0, y1 - y0);
    ort.x = x0 + (x1 - x0) * t; ort.y = y0 + (y1 - y0) * t;
    if (l > 0.01) { ort.nx = -(y1 - y0) / l; ort.ny = (x1 - x0) / l; }
    return ort;
  };
  const laenge = (k: number) => { const w = wege[k]!; let l = 0; for (let i = 1; i < 4; i++) l += Math.hypot(w[i]![1] - w[i - 1]![1], w[i]![2] - w[i - 1]![2]); return l; };
  /** Zeichenpunkte je Einheit von q an der Stelle q: Im Stufenbild sind die Abschnitte verschieden lang */
  const dehnung = (k: number, q: number) => { const w = wege[k]!; let i = 1; while (i < 3 && q > w[i]![0]) i++; return Math.hypot(w[i]![1] - w[i - 1]![1], w[i]![2] - w[i - 1]![2]) / (w[i]![0] - w[i - 1]![0]); };
  const kVon = (p: PlatzNr) => p + 1;
  const mitte = (k: number): [number, number] => { bei(k, 0.5); return [ort.x, ort.y]; };
  /** Das Bauteil steht senkrecht im Bild */
  const steht = (k: number) => PLAN[k]![0] === PLAN[k]![2] || stufig > 0.5;

  // ---- Zeichenhilfen
  const linie = (x1: number, y1: number, x2: number, y2: number, b: number, farbe: string | CanvasGradient, kappe: CanvasLineCap = "round") => { g.lineWidth = b; g.strokeStyle = farbe; g.lineCap = kappe; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const kreis = (x: number, y: number, r: number, fuell: string | null, rand?: string, b = 2.5) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); if (fuell) { g.fillStyle = fuell; g.fill(); } if (rand) { g.lineWidth = b; g.strokeStyle = rand; g.stroke(); } };
  const kasten = (x: number, y: number, b: number, h: number, r: number, fuell: string | null, rand?: string, s = 2.5) => { g.beginPath(); g.roundRect(x - b / 2, y - h / 2, b, h, r); if (fuell) { g.fillStyle = fuell; g.fill(); } if (rand) { g.lineWidth = s; g.strokeStyle = rand; g.stroke(); } };
  const text = (t: string, x: number, y: number, gr: number, farbe: string = INK, lage: CanvasTextAlign = "center", saum = true) => {
    g.font = `650 ${gr}px ${schrift}`; g.textAlign = lage; g.textBaseline = "middle"; g.lineJoin = "round";
    if (saum) { g.lineWidth = 4; g.strokeStyle = PAPIER; g.strokeText(t, x, y); }
    g.fillStyle = farbe; g.fillText(t, x, y);
  };
  const gedreht = (x: number, y: number, senkrecht: boolean, f: () => void) => { g.save(); g.translate(x, y); if (senkrecht) g.rotate(Math.PI / 2); f(); g.restore(); };
  const schein = (x: number, y: number, h: number, r: number) => {
    if (h < 0.01) return;
    const v = g.createRadialGradient(x, y, 0, x, y, r);
    v.addColorStop(0, `rgba(255,200,30,${0.95 * h})`); v.addColorStop(0.45, `rgba(255,205,50,${0.5 * h})`); v.addColorStop(1, "rgba(255,215,80,0)");
    g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  };
  const weich = (h: number) => (h <= 0 ? 0 : 0.25 + 0.75 * h);

  // ---- Felder der leeren Plätze: gestrichelt
  const felder = () => {
    for (const p of PLAETZE) {
      const k = kVon(p), [x, y] = mitte(k);
      // ein freier Platz trägt schon den Rahmen seiner Taste
      if (teilAuf(z, p) !== LEER || !tasten.get(p)!.disabled) continue;
      gedreht(x, y, steht(k), () => { g.setLineDash([6, 5]); kasten(0, 0, 74, 48, 10, null, GITTER_RAND, 2); g.setLineDash([]); });
    }
  };
  /** Tasten über ihre Bauteile legen */
  const legeTasten = () => {
    for (const [ziel, b] of tasten) {
      const k = ziel === "schalter" ? 1 : kVon(ziel), [x, y] = mitte(k), s = steht(k), lang = Math.max(48, 84 * mass), kurz = Math.max(44, 58 * mass);
      const w = (s ? kurz : lang) + (ziel === "schalter" && !s ? 36 * mass : 0), h = s ? lang : kurz;
      const lage = `translate(${(dx0 + x * mass - w / 2).toFixed(1)}px,${(dy0 + y * mass - h / 2).toFixed(1)}px)`;
      if (b.style.transform !== lage) b.style.transform = lage;
      const mw = `${w.toFixed(1)}px`, mh = `${h.toFixed(1)}px`;
      if (b.style.width !== mw) b.style.width = mw;
      if (b.style.height !== mh) b.style.height = mh;
    }
  };

  // ---- Wirklichkeit von oben, flach gezeichnet
  const wirklich = () => {
    STRECKEN.forEach((s, k) => {
      const t = lauf.teil(s), [x1, y1, x2, y2] = PLAN[k]!;
      const stueck = (a: number, b: number, breite: number, f: string) => linie(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a, x1 + (x2 - x1) * b, y1 + (y2 - y1) * b, breite, f);
      const doppelt = (a: number, b: number) => { stueck(a, b, 8, "#3b4656"); stueck(a, b, 4, "#8b97a8"); };
      if (s.art === "leitung") { doppelt(0, 1); return; }
      const ab = s.art === "batterie" ? 0.2 : t === LEER ? 0.29 : t === DRAHT ? 0.24 : 0.4;
      doppelt(0, ab); doppelt(1 - ab, 1);
      if (s.platz && t === DRAHT) { stueck(ab, 1 - ab, 10, "#7a3d12"); stueck(ab, 1 - ab, 6, "#e08a3c"); }
    });
    for (const [, x, y] of ECKEN) kreis(x, y, 7, "#d5a845", "#6d531a", 2);
    // Batteriekasten mit vier Zellen
    const by = (OBEN + UNTEN) / 2;
    kasten(X.bat, by, 62, 128, 9, "#2b3442", INK, 2);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const x = X.bat + sx * 14, y = by + sy * 30, o = sx < 0 ? -1 : 1;
      kasten(x, y, 23, 50, 4, "#2f7d57"); kasten(x, y + o * 18, 23, 14, 4, "#d5a845"); kasten(x, y + o * 27, 9, 5, 2, "#c9d0da");
    }
    // Hebelschalter
    const [hx, hy] = [(X.bat + X.a) / 2, OBEN];
    kasten(hx, hy, 96, 30, 7, "#dfe4eb", GRAU, 2);
    for (const d of [-32, 32]) kasten(hx + d, hy, 12, 20, 3, "#d5a845", "#6d531a", 1.5);
    g.save(); g.translate(hx - 32, hy); g.rotate(-0.62 * hebelW);
    linie(0, 0, 60, 0, 7, "#8a6a1f"); linie(0, 0, 60, 0, 4, "#e6c266"); linie(62, 0, 80, 0, 12, "#c4271f"); g.restore();
    kreis(hx - 32, hy, 4, INK);
    for (const p of PLAETZE) {
      const k = kVon(p), [x, y] = mitte(k), t = teilAuf(z, p);
      if (t === LAMPE) {
        schein(x, y, weich(hell[p]!), 74);
        kasten(x, y, 50, 50, 9, "#cfd6df", GRAU, 2); kreis(x, y, 20, hell[p]! > 0 ? css(mix([238, 243, 250], [255, 214, 64], weich(hell[p]!))) : "#eef3fa", INK);
        gedreht(x, y, steht(k), () => { g.beginPath(); g.moveTo(-13, 0); g.lineTo(-8, 0); for (let i = 0; i < 4; i++) g.lineTo(-6 + i * 4, i % 2 ? 6 : -6); g.lineTo(8, 0); g.lineTo(13, 0); g.lineWidth = 2.5; g.strokeStyle = hell[p]! > 0 ? "#a34a00" : "#6b5a48"; g.stroke(); });
      }
      if (t === WIDERSTAND) gedreht(x, y, steht(k), () => { kasten(0, 0, 66, 24, 10, "#e3cfa2", "#6d5a30", 2); g.fillStyle = "#7a4a22"; g.fillRect(-18, -11, 6, 22); g.fillRect(12, -11, 6, 22); });
    }
  };

  // ---- Rohre (Röhrenbild und Stufenbild): erst alle Ränder, dann alle Füllungen, so wachsen die Rohre an den Abzweigen zusammen
  /** Abschnitte einer Strecke mit einheitlichem Querschnitt: Zuleitung, Bauteil, Ableitung */
  const zonen = (k: number, f: (p0: number, p1: number, flaeche: number, x0: number, y0: number, x1: number, y1: number) => void) => {
    const s = STRECKEN[k]!, w = wege[k]!;
    // Gleichartige Abschnitte in einer Linie werden zusammen gezeichnet, sonst sind die Nähte zu sehen
    let alt: { p: number; fl: number; x0: number; y0: number; x1: number; y1: number } | null = null;
    const fertig = () => { if (alt) f(alt.p, alt.p, alt.fl, alt.x0, alt.y0, alt.x1, alt.y1); alt = null; };
    for (let i = 1; i < 4; i++) {
      const [q0, x0, y0] = w[i - 1]!, [q1, x1, y1] = w[i]!;
      const m = lies(s, (q0 + q1) / 2);
      if (!m.da || Math.hypot(x1 - x0, y1 - y0) < 0.05) { if (!m.da) fertig(); continue; }
      const fl = m.flaeche, lose = m.lose, p0 = lose ? 0.5 : lies(s, q0 + 1e-4).p, p1 = lose ? 0.5 : lies(s, q1 - 1e-4).p;
      if (Math.abs(p1 - p0) >= 0.01) { fertig(); f(p0, p1, fl, x0, y0, x1, y1); continue; }
      if (alt && alt.fl === fl && Math.abs(alt.p - p0) < 0.01 && Math.abs((alt.x1 - alt.x0) * (y1 - y0) - (alt.y1 - alt.y0) * (x1 - x0)) < 0.01) { alt.x1 = x1; alt.y1 = y1; } else { fertig(); alt = { p: p0, fl, x0, y0, x1, y1 }; }
    }
    fertig();
  };
  /** Farbe eines Abschnitts: einheitlich oder als Verlauf */
  const verlauf = (art: "voll" | "hell" | "rand", p0: number, p1: number, x0: number, y0: number, x1: number, y1: number): string | CanvasGradient => {
    if (Math.abs(p1 - p0) < 0.01) return ton(p0)[art];
    const v = g.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i <= 8; i++) v.addColorStop(i / 8, ton(p0 + ((p1 - p0) * i) / 8)[art]);
    return v;
  };
  const rohrBreite = () => (stufig > 0 ? 28 - 8 * stufig : 28);
  const rohre = () => {
    const W = rohrBreite();
    for (const gang of [0, 1]) {
      STRECKEN.forEach((s, k) => {
        zonen(k, (p0, p1, fl, x0, y0, x1, y1) => {
          const m = (gang ? 0.4 : 2.6) / Math.hypot(x1 - x0, y1 - y0), ex = (x1 - x0) * m, ey = (y1 - y0) * m;
          linie(x0 - ex, y0 - ey, x1 + ex, y1 + ey, W * Math.sqrt(fl) + (gang ? 0 : 5), verlauf(gang ? "hell" : "rand", p0, p1, x0, y0, x1, y1), "butt");
        });
        // Knicke im Stufenbild runden
        if (stufig > 0.02) for (const i of [1, 2]) { const [q, x, y] = wege[k]![i]!, w = lies(s, q + (i === 1 ? -0.01 : 0.01)); if (w.da) kreis(x, y, W / 2 + (gang ? 0 : 2.5), gang ? ton(w.lose ? 0.5 : w.p).hell : ton(w.lose ? 0.5 : w.p).rand); }
      });
      for (const [kn, x, y] of eckenLage()) { const p = lauf.e.v[kn] === null ? 0.5 : pIst[kn]; kreis(x, y, W / 2 + (gang ? 0 : 2.5), gang ? ton(p).hell : ton(p).rand); }
    }
  };
  const eckenLage = (): [Knoten, number, number][] => ECKEN.map(([k, x, y]) => [k, x + (breit(x) - x) * stufig + (k === "P" ? getrennt() * stufig : 0), y + ((k === "M" ? yRueck() : yStufe(pIst[k])) - y) * stufig]);
  const teilchen = () => {
    const W = rohrBreite(), r0 = 2.7;
    STRECKEN.forEach((s, k) => {
      const f = fluss[k]!, ganz = Math.floor(f.phase), rest = f.phase - ganz;
      if (laenge(k) < 6) return;
      for (let i = 0; i < f.n; i++) {
        const q = ortVon(i + rest, f.su), nr = i - ganz, w = lies(s, q);
        if (!w.da) continue;
        const platz = Math.max(0, (W * Math.sqrt(w.flaeche)) / 2 - r0 - 1.5);
        const quer = platz * (2 * streu(nr, k + 1) - 1 + (ruhig ? 0 : 0.12 * Math.sin(phase * 3 + nr)));
        bei(k, q);
        kreis(ort.x + ort.nx * quer, ort.y + ort.ny * quer, r0, ton(w.lose ? 0.5 : w.p).voll);
      }
    });
  };
  // ---- Bauteile im Modell
  const bauteile = () => {
    const by = mitte(0)[1], ladung = lauf.technisch() ? 1 : -1;
    // Batterie als Pumpe: Der Pfeil zeigt, wohin sie die Teilchen schiebt
    const x = X.bat - 38;
    kasten(X.bat, by, 46, 74, 10, null, INK, 3);
    if (z.modell === GAS) { linie(x, by - 16, x, by + 16, 3.5, INK); for (const d of [-6, 6]) linie(x, by - 17 * ladung, x + d, by - 9 * ladung, 3.5, INK); }
    const sy = mitte(1)[1], links = bei(1, z.schalter ? 0.3 : 0.29).x, ly = ort.y;
    if (!steht(1)) {
      if (hebelW > 0.02) { g.save(); g.translate(links, sy); g.rotate(-0.55 * hebelW); linie(0, 0, 64, 0, 6, INK); g.restore(); }
    } else if (!z.schalter) { linie(links, ly, links + 26, ly - 20, 6, INK); kreis(links, ly, 4, INK); }
    for (const p of PLAETZE) {
      const k = kVon(p), [x, y] = mitte(k), t = teilAuf(z, p);
      if (t === LAMPE) kreis(x, y, 25, null, INK, 3);
      if (t === WIDERSTAND) gedreht(x, y, steht(k), () => kasten(0, 0, 66, 30, 6, null, INK, 3));
    }
  };
  /** Lichtschein liegt unter Rohren und Zeichen */
  const licht = () => { for (const p of PLAETZE) if (teilAuf(z, p) === LAMPE) { const [x, y] = mitte(kVon(p)); schein(x, y, weich(hell[p]!), 66); } };
  /** Stufenbild: Linien je Volt, links beschriftet */
  const stufenGitter = () => {
    g.save(); g.globalAlpha *= stufig;
    for (let v = 0; v <= K.U; v++) {
      const y = yStufe(v / K.U);
      linie(66, y, 640, y, v % K.U ? 1.2 : 2, v % K.U ? GITTER : GITTER_RAND, "butt");
      text(`${v} V`, 60, y, 14, GRAU, "right", false);
    }
    text(lauf.technisch() ? "Potenzial" : "Druck", 74, yStufe(1) - 22, 14, GRAU, "right", false);
    g.restore();
  };

  // ---- Schilder
  const schilder = () => {
    const real = z.modell === REAL, e = lauf.e, stufen = stufig > 0.5;
    for (const p of PLAETZE) {
      const k = kVon(p), [x, y] = mitte(k), s = steht(k), t = teilAuf(z, p);
      const w = e.platz[p], u = `${komma(w.u, 1)} V`, i = `${komma(w.i, 2)} A`;
      // Stufenbild ohne Höhenunterschied: Alles liegt auf einer Linie, Nummer und Wert stehen darunter oder darüber
      if (stufen && Math.abs(yStufe(pIst[STRECKEN[k]!.von]) - yStufe(pIst[STRECKEN[k]!.bis])) < 26) {
        const r = y < (H0 + H1) / 2 ? 1 : -1, bauteil = t === LAMPE || t === WIDERSTAND;
        text(String(p), x, y + r * (bauteil ? 40 : 26), 16, GRAU);
        if (z.werte && bauteil) text(u, x, y + r * 60, 17);
        continue;
      }
      if (stufen && t !== LEER) {
        text(String(p), x + 31, z.werte ? y - 11 : y, 16, GRAU, "left");
        if (z.werte) text(u, x + 31, y + 9, 17, INK, "left");
        continue;
      }
      if (t === LEER) text(String(p), x, y, 20, GRAU);
      else if (s) text(String(p), x - 36, y, 16, GRAU);
      else text(String(p), x, y - 38, 16, GRAU);
      if (!z.werte || (t !== LAMPE && t !== WIDERSTAND)) continue;
      const zeilen = real ? [u, i] : [i];
      if (s) zeilen.forEach((q, n) => text(q, x + 32, y + (n - (zeilen.length - 1) / 2) * 20, 17, INK, "left"));
      else text(zeilen.join(", "), x, y + 40, 17);
    }
    const [sx, sy] = mitte(1);
    if (!stufen) text("Schalter", sx, sy - (z.schalter ? 34 : 46), 15, GRAU);
    const [bx, by] = mitte(0), po = real || !stufen ? -1 : lauf.technisch() ? -1 : 1, ab = 50, zx = bx + (real ? 44 : 32);
    text("+", zx, by + po * ab, 24, PLUS); text("−", zx, by - po * ab, 24, MINUS);
    if (z.werte) text(z.modell === GAS ? `${komma(e.iGesamt, 2)} A` : `${komma(K.U, 1)} V`, bx + 40, by, 17, INK, "left");
    if (e.kurzschluss) { kasten(X.b - 80, stufen ? 150 : (OBEN + UNTEN) / 2, 236, 34, 17, "#ffd23f"); text("Kurzschluss: Sicherung aus", X.b - 80, stufen ? 150 : (OBEN + UNTEN) / 2, 16, "#20170a", "center", false); }
  };

  let phase = 0;
  const zeichne = () => {
    const pr = canvas.width / Math.max(1, host.clientWidth);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = PAPIER; g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(pr * mass, 0, 0, pr * mass, pr * dx0, pr * dy0);
    legeWege();
    legeTasten();
    const real = z.modell === REAL;
    if (!real) STRECKEN.forEach((_, k) => lauf.zaehle(k, (q) => dehnung(k, q) * JE_PUNKT));
    if (stufig > 0.01) stufenGitter();
    felder();
    if (real) wirklich();
    else { licht(); rohre(); teilchen(); bauteile(); }
    if (schilderAn()) schilder();
  };

  // ---- Größe: oben liegt die Kopfzeile, unten etwas Luft
  const groesse = () => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight), pr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * pr); canvas.height = Math.round(h * pr);
    const oben = 24, unten = 24, frei = Math.max(120, h - oben - unten);
    mass = Math.min((w - 16) / BILD.b, frei / BILD.h);
    dx0 = (w - BILD.b * mass) / 2 - BILD.x * mass; dy0 = oben + (frei - BILD.h * mass) / 2 - BILD.y * mass;
    neu = true; zeichne();
  };

  // ---- Bedienung
  const beschrifte: NonNullable<typeof bruecke.tasten> = (frei, name, offen) => {
    for (const [ziel, b] of tasten) {
      b.disabled = !frei(ziel);
      b.setAttribute("aria-label", name(ziel));
      if (ziel === "schalter") b.setAttribute("aria-pressed", String(z.schalter));
      else { b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", String(offen === ziel)); }
    }
    neu = true;
  };
  bruecke.tasten = beschrifte;

  let raf = 0, letzte = 0, schilderVorher = schilderAn();
  const bild = (jetzt: number) => {
    raf = requestAnimationFrame(bild);
    const dt = letzte ? Math.min(0.1, (jetzt - letzte) / 1000) : 0;
    letzte = jetzt; phase += dt;
    const k = 1 - Math.exp(-dt * 9);
    let rest = lauf.schritt(dt);
    const folge = (ist: number, soll: number) => { if (Math.abs(soll - ist) < 2e-3) return soll; rest = true; return ist + (soll - ist) * k; };
    stufig = folge(stufig, z.modell === HOEHE ? 1 : 0);
    hebelW = folge(hebelW, z.schalter ? 0 : 1);
    for (const p of PLAETZE) hell[p] = folge(hell[p]!, teilAuf(z, p) === LAMPE ? helligkeit(lauf.e.platz[p].p) : 0);
    if (schilderAn() !== schilderVorher) { schilderVorher = schilderAn(); rest = true; }
    // Ohne Bewegung im Bild wird nicht neu gezeichnet
    if (rest || neu || z.modell === GAS || z.modell === HOEHE) { neu = false; zeichne(); }
  };
  // Heller und dunkler Modus der App
  const faerbe = () => { ({ INK, GRAU, PAPIER, PLUS, MINUS, GITTER, GITTER_RAND, TON } = palette(istDunkel())); neu = true; };
  const system = window.matchMedia?.("(prefers-color-scheme: dark)"), wurzel = new MutationObserver(faerbe);
  system?.addEventListener("change", faerbe);
  wurzel.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const beobachter = new ResizeObserver(groesse);
  beobachter.observe(host);
  groesse();
  raf = requestAnimationFrame(bild);

  return {
    setZustand(roh) { z = normalisiere(roh); lauf.setze(z); neu = true; },
    setModus() { /* nur eine Darstellung */ },
    setAnsicht() { /* fester Blick */ },
    zuruecksetzen() { /* fester Blick */ },
    dispose() {
      cancelAnimationFrame(raf); beobachter.disconnect(); wurzel.disconnect(); system?.removeEventListener("change", faerbe); canvas.remove(); tasten.forEach((b) => b.remove()); host.removeAttribute("data-flach");
      if (bruecke.tasten === beschrifte) bruecke.tasten = null;
    },
  };
};
