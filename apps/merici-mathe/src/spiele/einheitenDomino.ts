// Einheiten-Domino (Klasse 5, Kapitel 1 „Natürliche Zahlen und Größen“): Größenangaben, die gleich viel sind, aber anders
// aussehen, gehören zusammen (1,5 kg und 1 500 g, 2 h 30 min und 150 min). Baustein: domino.ts.
//   Stufe 1: offene Kette, ganze Zahlen, Nachbareinheiten (3 m und 300 cm), ein Fangstein (30 cm).
//   Stufe 2: Kreis, Kommaschreibweise und gemischte Angaben (2 h 30 min, 1,5 kg), Ablenker mit Komma- und Zeitfehlern.
//   Stufe 3: Kreis aus 10 Steinen, Einheiten weiter auseinander, Nullen mitten in der Angabe (4 kg 50 g, 4,05 kg).
import { NBSP, dezText, ganz, ganzText, waehle, type DominoSpiel, type Haelfte, type Paar } from "./domino";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

interface Einheit { n: string; f: number }
interface Groesse { key: string; name: string; einheiten: Einheit[]; maxDez: number; /** Paare (groß, klein) für gemischte Angaben */ gemischt: [string, string][] }

const GROESSEN: Groesse[] = [
  { key: "L", name: "Länge", maxDez: 3, einheiten: [{ n: "mm", f: 1 }, { n: "cm", f: 10 }, { n: "dm", f: 100 }, { n: "m", f: 1000 }, { n: "km", f: 1_000_000 }], gemischt: [["m", "cm"], ["km", "m"], ["cm", "mm"]] },
  { key: "G", name: "Gewicht", maxDez: 3, einheiten: [{ n: "mg", f: 1 }, { n: "g", f: 1000 }, { n: "kg", f: 1_000_000 }, { n: "t", f: 1_000_000_000 }], gemischt: [["kg", "g"], ["t", "kg"], ["g", "mg"]] },
  { key: "Z", name: "Zeit", maxDez: 2, einheiten: [{ n: "s", f: 1 }, { n: "min", f: 60 }, { n: "h", f: 3600 }, { n: "d", f: 86400 }], gemischt: [["h", "min"], ["min", "s"], ["d", "h"]] },
  { key: "E", name: "Geld", maxDez: 2, einheiten: [{ n: "ct", f: 1 }, { n: "€", f: 100 }], gemischt: [["€", "ct"]] },
];
const gr = (key: string) => GROESSEN.find((g) => g.key === key)!;

const mit = (zahl: string, e: Einheit) => `${zahl}${NBSP}${e.n}`;
const wertVon = (g: Groesse, q: number): Haelfte["wert"] => `${g.key}:${q}`;

/** q Basiseinheiten als Zahl in der Einheit e, mit so wenig Nachkommastellen wie nötig; null, wenn es nicht aufgeht */
function einfach(g: Groesse, q: number, e: Einheit): string | null {
  if (q <= 0) return null;
  for (let d = 0; d <= g.maxDez; d++) {
    const z = q * 10 ** d;
    if (z % e.f === 0) {
      const text = dezText(z / e.f, d);
      // Euro: immer zwei Nachkommastellen, wenn überhaupt Cent dabei sind
      return mit(g.key === "E" && d === 1 ? dezText((z / e.f) * 10, 2) : text, e);
    }
  }
  return null;
}

/** „3 m 45 cm“ (beide Teile ungleich 0) */
function gemischt(q: number, gross: Einheit, klein: Einheit): string | null {
  const gz = Math.floor(q / gross.f), rest = q - gz * gross.f;
  if (gz < 1 || rest <= 0 || rest % klein.f !== 0) return null;
  return `${mit(ganzText(gz), gross)} ${mit(ganzText(rest / klein.f), klein)}`;
}

/** Zeit mit Komma nur als 0,5 h und 1,5 h: alles andere hieße, Dezimalzahlen mal 60 oder 24 zu rechnen (zu schwer für Klasse 5) */
const kommaErlaubt = (g: Groesse, text: string) => g.key !== "Z" || !text.includes(",") || text === `0,5${NBSP}h` || text === `1,5${NBSP}h`;

type Form = "ganzGross" | "komma" | "klein" | "gemischt";

interface Wahl { g: Groesse; gross: Einheit; klein: Einheit; q: number; gz: number; rest: number }

function ziehe(rnd: () => number, stufe: GegnerStufe, g: Groesse): Wahl {
  const paareEinh = g.einheiten.map((_, i) => i).filter((i) => i >= 1);
  const gi = waehle(rnd, paareEinh);
  const abstand = stufe === 1 ? 1 : stufe === 2 ? waehle(rnd, [1, 1, 2]) : waehle(rnd, [1, 2, 2, 3]);
  const kleinIdx = Math.max(0, gi - abstand);
  const gross = g.einheiten[gi], klein = g.einheiten[kleinIdx];
  const verh = gross.f / klein.f;
  const gz = stufe === 1 ? ganz(rnd, 1, 9) : ganz(rnd, 1, stufe === 2 ? 12 : 30);
  let rest = 0;
  if (stufe >= 2) {
    // Rest in kleinen Einheiten: meist ein „runder“ Bruchteil (halb, viertel, zehntel), sonst eine beliebige Zahl
    const runde = [verh / 2, verh / 4, (verh * 3) / 4, verh / 5, verh / 10, (verh * 3) / 10, (verh * 7) / 10, verh / 20, verh / 100].filter((x) => Number.isInteger(x) && x >= 1);
    rest = rnd() < 0.7 && runde.length ? waehle(rnd, runde) : ganz(rnd, 1, Math.min(verh - 1, 99));
  }
  return { g, gross, klein, q: gz * gross.f + rest * klein.f, gz, rest };
}

function formen(w: Wahl): Partial<Record<Form, string>> {
  const out: Partial<Record<Form, string>> = {};
  const { g, gross, klein, q } = w;
  const kl = einfach(g, q, klein);
  if (kl && !kl.includes(",")) out.klein = kl;
  if (q % gross.f === 0) { const t = einfach(g, q, gross); if (t && !t.includes(",")) out.ganzGross = t; }
  else { const t = einfach(g, q, gross); if (t && t.includes(",") && kommaErlaubt(g, t)) out.komma = t; const gm = gemischt(q, gross, klein); if (gm && g.gemischt.some(([a, b]) => a === gross.n && b === klein.n)) out.gemischt = gm; }
  return out;
}

/** typische Fehler: Komma oder Null verrutscht, Teile einfach hintereinander geschrieben (3 m 5 cm = 35 cm) */
function ablenkerFuer(w: Wahl): Haelfte[] {
  const { g, gross, klein, q } = w;
  const out: Haelfte[] = [];
  const add = (text: string | null, qq: number, grund?: string) => { if (text && qq > 0 && kommaErlaubt(g, text)) out.push({ text, wert: wertVon(g, qq), grund }); };
  const ZEHN = "Prüfe das Komma und die Nullen beim Umrechnen.";
  for (const mal of [10, 100, 0.1, 0.01]) {
    const qq = q * mal;
    if (!Number.isInteger(qq)) continue;
    add(einfach(g, qq, klein), qq, ZEHN);
    add(einfach(g, qq, gross), qq, ZEHN);
  }
  if (w.rest > 0) {
    // Zahlen hintereinander geschrieben: 2 h 30 min → 230 min; 3 m 5 cm → 35 cm
    const hint = Number(`${w.gz}${w.rest}`);
    add(mit(ganzText(hint), klein), hint * klein.f, "Die Zahlen einfach hintereinander zu schreiben genügt nicht. Wie viele kleine Einheiten hat die große?");
    // Komma statt Einheitenwechsel: 2 h 30 min → 2,3 h
    const verk = Number(`${w.gz}.${w.rest}`);
    const qq = Math.round(verk * gross.f);
    if (Number.isInteger(verk * gross.f)) add(einfach(g, qq, gross), qq, "Der Teil nach dem Komma ist nicht die Zahl der kleinen Einheiten. Rechne in die kleine Einheit um.");
  }
  return out;
}

function paarVon(rnd: () => number, stufe: GegnerStufe, w: Wahl): Paar | null {
  const f = formen(w);
  let paar: [Form, Form] | null = null;
  if (stufe === 1) { if (f.ganzGross && f.klein) paar = ["ganzGross", "klein"]; }
  else {
    const moeglich: [Form, Form][] = [];
    if (f.komma && f.klein) moeglich.push(["komma", "klein"]);
    if (f.gemischt && f.klein) moeglich.push(["gemischt", "klein"]);
    if (f.gemischt && f.komma) moeglich.push(["gemischt", "komma"]);
    if (stufe === 3) {
      // schwerer: Angaben mit Komma und gemischte Angaben gegeneinander, Einheiten weiter auseinander
      if (f.gemischt && f.komma) moeglich.push(["gemischt", "komma"], ["gemischt", "komma"]);
      if (f.ganzGross && f.klein && w.gross.f / w.klein.f >= 100) moeglich.push(["ganzGross", "klein"]);
    }
    if (moeglich.length) paar = waehle(rnd, moeglich);
  }
  if (!paar) return null;
  const [x, y] = paar;
  const a = { text: f[x]!, wert: wertVon(w.g, w.q) }, b = { text: f[y]!, wert: wertVon(w.g, w.q) };
  return { a, b, ablenker: ablenkerFuer(w) };
}

/** Ein Paar; bei ganzen Zahlen oft auch ein Zwilling mit denselben Ziffern, aber zehnfachem Wert (8 € = 800 ct, 80 € = 8000 ct) */
function einPaare(rnd: () => number, stufe: GegnerStufe, g: Groesse): Paar[] {
  const w = ziehe(rnd, stufe, g);
  const p = paarVon(rnd, stufe, w);
  if (!p) return [];
  const out = [p];
  if (w.rest === 0 && rnd() < 0.5) {
    const z = paarVon(rnd, stufe, { ...w, q: w.q * 10, gz: w.gz * 10 });
    if (z) out.push(z);
  }
  return out;
}

/** Wert „L:1500“ zerlegen */
const lies = (wert: string) => { const [k, q] = wert.split(":"); return { g: gr(k), q: Number(q) }; };

function warum(ende: Haelfte, versuch: Haelfte): string {
  const a = lies(ende.wert), b = lies(versuch.wert);
  const paar = `${ende.text} und ${versuch.text}`;
  if (!a.g || !b.g || a.g.key !== b.g.key) return `${paar} sind verschiedene Größen. Hier passt schon die Größenart nicht.`;
  const hoeher = Math.max(a.q, b.q), tiefer = Math.min(a.q, b.q);
  const verh = hoeher / tiefer;
  if (Number.isInteger(verh) && [10, 100, 1000].includes(verh)) return `${paar} sind nicht gleich. Prüfe das Komma und die Nullen.`;
  return `${paar} sind nicht gleich groß. Rechne beide in dieselbe Einheit um.`;
}

export const EINHEITEN_DOMINO: DominoSpiel = {
  id: "domino-einheiten",
  // eine Größenart je Kette, damit die Größenart den Nachfolger nicht verrät (Geld nur in Stufe 1: es hat nur zwei Einheiten)
  paare: (rnd, stufe) => {
    const g = waehle(rnd, stufe === 1 ? GROESSEN : GROESSEN.filter((x) => x.key !== "E"));
    const out: Paar[] = [];
    for (let i = 0; i < 600 && out.length < 40; i++) out.push(...einPaare(rnd, stufe, g));
    // keine Riesenzahlen: höchstens sechs Ziffern je Zahl (sonst wird das Lesen zur Aufgabe)
    const klein = (t: string) => (t.match(/\d+(?:\u202f\d{3})*/g) ?? []).every((z) => z.replace(/\D/g, "").length <= 6);
    return out.filter((p) => klein(p.a.text) && klein(p.b.text)).map((p) => ({ ...p, ablenker: p.ablenker?.filter((h) => klein(h.text)) }));
  },
  spez: {
    1: { steine: 6, kreis: false, ablenker: 1, runden: 2, fehler: 3 },
    2: { steine: 8, kreis: true, ablenker: 2, runden: 2, fehler: 3 },
    3: { steine: 10, kreis: true, ablenker: 3, runden: 1, fehler: 4 },
  },
  warum,
};
