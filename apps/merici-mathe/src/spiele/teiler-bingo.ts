// Teiler-Bingo (Klasse 5, Kapitel 6 Teilbarkeit): Die Karte hat Zahlen, die Aufgabe ist ein Hinweis („teilbar durch 3 und
// durch 4“). Zu jedem Hinweis passt genau eine Zahl der Karte. Die Ablenker sind Zahlen, die den Hinweis fast erfüllen
// (eine Bedingung stimmt nicht), und jede falsche Zahl bekommt gesagt, welche Bedingung bei ihr nicht stimmt.
import { alleReihen, pruefeKarte, type BingoAufgabe, type BingoFeld, type BingoKarte, type KartenForm } from "./bingo";
import { ganzZufall, mischen, zahl } from "./ui/runden";

export type Stufe = 1 | 2 | 3;

/** Einzelbedingung an eine Zahl */
export type Bed =
  | { art: "teilbar"; k: number }
  | { art: "nicht"; k: number }
  | { art: "quersumme"; q: number }
  | { art: "stellen"; s: number };

export const quersumme = (n: number) => String(n).split("").reduce((a, c) => a + Number(c), 0);
const STELLEN = ["", "einstellig", "zweistellig", "dreistellig", "vierstellig"];

export function erfuellt(b: Bed, n: number): boolean {
  switch (b.art) {
    case "teilbar": return n % b.k === 0;
    case "nicht": return n % b.k !== 0;
    case "quersumme": return quersumme(n) === b.q;
    case "stellen": return String(n).length === b.s;
  }
}

/** Warum erfüllt die Zahl die Bedingung nicht? Ein Denkanstoß mit den Zahlen, ohne die gesuchte Zahl zu nennen. */
export function warum(b: Bed, n: number): string {
  const z = zahl(n), e = n % 10, s = quersumme(n);
  switch (b.art) {
    case "stellen": return `${z} ist ${STELLEN[String(n).length]}. Gesucht ist eine ${STELLEN[b.s]}e Zahl.`;
    case "quersumme": return `Die Quersumme von ${z} ist ${s}, nicht ${b.q}.`;
    case "nicht": return `${z} ist durch ${b.k} teilbar. Das soll bei der gesuchten Zahl nicht so sein.`;
    case "teilbar": {
      const k = b.k;
      if (k === 2) return `${z} endet auf ${e}. Eine Zahl mit dieser Endziffer ist nicht durch 2 teilbar.`;
      if (k === 5) return `${z} endet auf ${e}. Durch 5 teilbar sind nur Zahlen mit der Endziffer 0 oder 5.`;
      if (k === 10) return `${z} endet auf ${e}. Durch 10 teilbar sind nur Zahlen mit der Endziffer 0.`;
      if (k === 3 || k === 9) return `Die Quersumme von ${z} ist ${s}. ${s} ist nicht durch ${k} teilbar, also auch ${z} nicht.`;
      if (k === 4) return `Die letzten zwei Ziffern von ${z} sind ${n % 100}. ${n % 100} ist nicht durch 4 teilbar, also auch ${z} nicht.`;
      if (k === 8) return `Die letzten drei Ziffern von ${z} sind ${n % 1000}. ${n % 1000} ist nicht durch 8 teilbar, also auch ${z} nicht.`;
      if (k === 6) return n % 2 !== 0 ? `${z} ist ungerade, also nicht durch 2 und nicht durch 6 teilbar.` : `Die Quersumme von ${z} ist ${s}. Sie ist nicht durch 3 teilbar, also ist ${z} nicht durch 6 teilbar.`;
      if (k === 12) return n % 3 !== 0 ? `Die Quersumme von ${z} ist ${s}. Sie ist nicht durch 3 teilbar, also ist ${z} nicht durch 12 teilbar.` : `Die letzten zwei Ziffern von ${z} sind ${n % 100}. Sie sind nicht durch 4 teilbar, also ist ${z} nicht durch 12 teilbar.`;
      return `${z} ist nicht durch ${k} teilbar.`;
    }
  }
}

/** Hinweis: bis zu drei Einzelbedingungen */
export interface Hinweis { bed: Bed[] }

export function hinweisText(h: Hinweis): string {
  const stellen = h.bed.find((b) => b.art === "stellen") as Extract<Bed, { art: "stellen" }> | undefined;
  const q = h.bed.find((b) => b.art === "quersumme") as Extract<Bed, { art: "quersumme" }> | undefined;
  const pos = h.bed.filter((b): b is Extract<Bed, { art: "teilbar" }> => b.art === "teilbar").map((b) => b.k);
  const neg = h.bed.filter((b): b is Extract<Bed, { art: "nicht" }> => b.art === "nicht").map((b) => b.k);
  let t = `Gesucht ist eine ${stellen ? STELLEN[stellen.s] + "e " : ""}Zahl${q ? ` mit Quersumme ${q.q}` : ""}.`;
  if (pos.length) t += ` Sie ist durch ${pos.join(" und durch ")} teilbar.`;
  if (neg.length) t += ` Sie ist ${pos.length ? "aber " : ""}nicht durch ${neg.join(" und nicht durch ")} teilbar.`;
  return t;
}

const STUFEN: Record<Stufe, { teiler: number[]; qs: boolean; stellen: boolean; bedingungen: [number, number]; von: number; bis: number; form: KartenForm; karten: number }> = {
  // Endziffernregeln
  1: { teiler: [2, 5, 10], qs: false, stellen: true, bedingungen: [2, 2], von: 10, bis: 999, form: { groesse: 3, aufgaben: 4, reihen: 1 }, karten: 2 },
  // Quersumme und Endstücke: 3, 4, 9, 6
  2: { teiler: [3, 4, 6, 9], qs: true, stellen: true, bedingungen: [2, 2], von: 100, bis: 999, form: { groesse: 3, aufgaben: 4, reihen: 1 }, karten: 2 },
  // zusammengesetzte Teiler 6, 8, 12, drei Bedingungen, vierstellige Zahlen
  3: { teiler: [3, 4, 6, 8, 9, 12], qs: true, stellen: false, bedingungen: [3, 3], von: 1000, bis: 9999, form: { groesse: 4, aufgaben: 8, reihen: 2 }, karten: 1 },
};
export const TEILER_KARTEN: Record<Stufe, number> = { 1: 2, 2: 2, 3: 1 };

/** sinnvolle Kombinationen: nichts doppelt gemeint, nichts Unmögliches („durch 4, nicht durch 2“) */
function sinnvoll(bed: Bed[]): boolean {
  const pos = bed.filter((b) => b.art === "teilbar").map((b) => (b as { k: number }).k);
  const neg = bed.filter((b) => b.art === "nicht").map((b) => (b as { k: number }).k);
  for (const a of pos) for (const b of pos) if (a !== b && a % b === 0) return false; // „durch 4 und durch 2“
  for (const k of neg) for (const p of pos) if (p % k === 0) return false; // „durch 4, nicht durch 2“
  for (const a of neg) for (const b of neg) if (a !== b && a % b === 0) return false;
  // Quersumme legt die Teilbarkeit durch 3 und 9 schon fest (und die Teilbarkeit durch 6 und 12 teilweise)
  const qs = bed.find((b) => b.art === "quersumme") as { q: number } | undefined;
  if (qs) for (const k of [...pos, ...neg]) if (k === 3 || k === 9 || ((k === 6 || k === 12) && qs.q % 3 !== 0)) return false;
  if (bed.filter((b) => b.art === "quersumme").length > 1 || bed.filter((b) => b.art === "stellen").length > 1) return false;
  return true;
}

function kombis<T>(xs: T[], k: number): T[][] {
  if (k === 0) return [[]];
  const out: T[][] = [];
  xs.forEach((x, i) => { for (const rest of kombis(xs.slice(i + 1), k - 1)) out.push([x, ...rest]); });
  return out;
}

export function versuchKarte(stufe: Stufe, rnd: () => number): BingoKarte | null {
  const cfg = STUFEN[stufe];
  const n = cfg.form.groesse;
  const zellen = n * n;
  const zahlen = new Set<number>();
  while (zahlen.size < zellen) zahlen.add(ganzZufall(rnd, cfg.von, cfg.bis));
  const felder = mischen(rnd, [...zahlen]);
  // Einzelbedingungen, die auf dieser Karte vorkommen können
  const atome: Bed[] = [];
  for (const k of cfg.teiler) { atome.push({ art: "teilbar", k }, { art: "nicht", k }); }
  if (cfg.qs) for (const q of new Set(felder.map(quersumme))) atome.push({ art: "quersumme", q });
  if (cfg.stellen) for (const s of new Set(felder.map((x) => String(x).length))) atome.push({ art: "stellen", s });
  const hinweise: Hinweis[] = [];
  for (let k = cfg.bedingungen[0]; k <= cfg.bedingungen[1]; k++) for (const bed of kombis(atome, k)) if (sinnvoll(bed)) hinweise.push({ bed });

  // je Zahl: Hinweise, die nur sie erfüllt und die ein Fast-Treffer (genau eine Bedingung falsch) auf der Karte haben
  const kandidaten: Hinweis[][] = felder.map(() => []);
  hinweise.forEach((h) => {
    const treffer = felder.flatMap((x, i) => (h.bed.every((b) => erfuellt(b, x)) ? [i] : []));
    if (treffer.length !== 1) return;
    const i = treffer[0];
    const nahe = felder.flatMap((x, j) => (j !== i && h.bed.filter((b) => !erfuellt(b, x)).length === 1 ? [j] : []));
    if (!nahe.length) return;
    kandidaten[i].push(h);
  });
  const hatHinweis = felder.map((_, i) => kandidaten[i].length > 0);

  // Plätze: volle Reihen, in denen jede Zahl einen Hinweis hat
  const reihen = alleReihen(n).filter((r) => r.every((i) => hatHinweis[i]));
  if (reihen.length < cfg.form.reihen) return null;
  let plaetze = new Set<number>();
  if (cfg.form.reihen === 1) for (const i of mischen(rnd, reihen)[0]) plaetze.add(i);
  else {
    // zwei Reihen, die sich schneiden (Zeile und Spalte), damit es nicht mehr Aufgaben als nötig werden
    const zs = mischen(rnd, reihen.filter((r) => r[1] - r[0] === 1));
    const ss = mischen(rnd, reihen.filter((r) => r[1] - r[0] === n));
    if (!zs.length || !ss.length) return null;
    plaetze = new Set([...zs[0], ...ss[0]]);
  }
  const extras = mischen(rnd, felder.map((_, i) => i).filter((i) => hatHinweis[i] && !plaetze.has(i)));
  while (plaetze.size < cfg.form.aufgaben && extras.length) plaetze.add(extras.pop()!);

  // je Platz einen Hinweis; verschiedene Texte
  const texte = new Set<string>();
  const wahl = new Map<number, Hinweis>();
  for (const i of mischen(rnd, [...plaetze])) {
    const h = mischen(rnd, kandidaten[i]).find((x) => !texte.has(hinweisText(x)));
    if (!h) return null;
    texte.add(hinweisText(h)); wahl.set(i, h);
  }
  const bf: BingoFeld[] = felder.map((x) => ({ id: String(x), anzeige: zahl(x) }));
  const aufgaben: BingoAufgabe[] = [...wahl].map(([i, h]) => {
    const hw: Record<string, string> = {};
    const typisch: string[] = [];
    felder.forEach((x, j) => {
      if (j === i) return;
      const falsch = h.bed.filter((b) => !erfuellt(b, x));
      hw[bf[j].id] = warum(falsch[0], x);
      if (falsch.length === 1) typisch.push(bf[j].id);
    });
    return { text: hinweisText(h), ziel: bf[i].id, hinweise: hw, typisch, allgemein: "Diese Zahl passt nicht zum Hinweis. Prüfe jede Bedingung einzeln." };
  });
  const karte: BingoKarte = { groesse: n, felder: bf, aufgaben, reihen: cfg.form.reihen };
  return pruefeKarte(karte).length === 0 ? karte : null;
}

export function teilerKarte(stufe: Stufe, rnd: () => number): BingoKarte {
  for (let i = 0; i < 5000; i++) {
    const k = versuchKarte(stufe, rnd);
    if (k) return k;
  }
  throw new Error("Teiler-Bingo: keine gültige Karte gefunden");
}
