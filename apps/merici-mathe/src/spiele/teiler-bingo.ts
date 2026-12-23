// Teiler-Bingo (Klasse 5, Kapitel 6 Teilbarkeit): Die Karte hat Zahlen, die Aufgabe ist ein Hinweis („teilbar durch 3 und
// durch 4“). Zu jedem Hinweis passt genau eine Zahl der Karte. Die Ablenker sind Zahlen, die den Hinweis fast erfüllen
// (eine Bedingung stimmt nicht), und jede falsche Zahl bekommt gesagt, welche Bedingung bei ihr nicht stimmt.
import { pruefeKarte, waehlePlaetze, type BingoAufgabe, type BingoFeld, type BingoKarte, type KartenForm } from "./bingo";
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

/** eine Zeile der Prüfliste: die Bedingung und das Stück der Zahl, an dem man sie sieht */
export function pruefText(b: Bed, n: number): string {
  const qs = `Quersumme ${String(n).split("").join(" + ")} = ${quersumme(n)}`;
  if (b.art === "stellen") return `${STELLEN[b.s]}: ${String(n).length} ${String(n).length === 1 ? "Ziffer" : "Ziffern"}`;
  if (b.art === "quersumme") return `Quersumme ${b.q}? ${qs}`;
  const k = b.k;
  const woran = k === 3 || k === 9 ? qs : k === 4 ? `letzte zwei Ziffern ${n % 100}` : k === 8 ? `letzte drei Ziffern ${n % 1000}`
    : k === 6 ? `Endziffer ${n % 10}, ${qs}` : k === 12 ? `letzte zwei Ziffern ${n % 100}, ${qs}` : `Endziffer ${n % 10}`;
  return `${b.art === "nicht" ? "nicht " : ""}durch ${k} teilbar: ${woran}`;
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
  // mehrere verneinte Teiler mit „weder, noch“: „durch 2 und 5 nicht teilbar“ liest ein Kind als „nicht durch beide zugleich“
  if (neg.length) {
    const nein = neg.length === 1 ? `nicht durch ${neg[0]}` : `weder ${neg.map((k) => `durch ${k}`).join(" noch ")}`;
    t += ` Sie ist ${pos.length ? "aber " : ""}${nein} teilbar.`;
  }
  return t;
}

/** die Bedingungen einzeln, für die Schildchen auf der Kugel */
export function chips(h: Hinweis): { text: string; art: "ja" | "nein" | "info" }[] {
  return h.bed.map((b) => b.art === "stellen" ? { text: STELLEN[b.s], art: "info" }
    : b.art === "quersumme" ? { text: `Quersumme ${b.q}`, art: "info" }
      : { text: `durch ${b.k}: ${b.art === "teilbar" ? "ja" : "nein"}`, art: b.art === "teilbar" ? "ja" : "nein" });
}

const STUFEN: Record<Stufe, { teiler: number[]; qs: boolean; stellen: boolean; bedingungen: [number, number]; von: number; bis: number; form: KartenForm; karten: number }> = {
  // Endziffernregeln
  1: { teiler: [2, 5, 10], qs: false, stellen: true, bedingungen: [2, 3], von: 10, bis: 9999, form: { groesse: 3, aufgaben: 5, reihen: 1, nieten: 2 }, karten: 2 },
  // Quersumme und Endstücke: 3, 4, 9, 6
  2: { teiler: [3, 4, 6, 9], qs: true, stellen: true, bedingungen: [2, 2], von: 100, bis: 999, form: { groesse: 3, aufgaben: 5, reihen: 1, nieten: 2 }, karten: 2 },
  // zusammengesetzte Teiler 6, 8, 12, drei Bedingungen, vierstellige Zahlen
  3: { teiler: [2, 3, 4, 5, 6, 8, 9, 12], qs: true, stellen: false, bedingungen: [3, 3], von: 1000, bis: 9999, form: { groesse: 3, aufgaben: 5, reihen: 1, nieten: 2 }, karten: 2 },
};
export const TEILER_KARTEN: Record<Stufe, number> = { 1: 2, 2: 2, 3: 2 };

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

/** Gibt es in diesem Zahlenbereich überhaupt eine Zahl, die alle Bedingungen erfüllt? Sonst wäre der Hinweis unerfüllbar
 *  („durch 4 und durch 6, aber nicht durch 12“) und dürfte auch als Niete nicht gerufen werden. */
const GEFUNDEN = new Map<string, boolean>();
export function gibtZahl(bed: Bed[], von: number, bis: number): boolean {
  const schluessel = `${von} ${bis} ${JSON.stringify(bed)}`;
  let da = GEFUNDEN.get(schluessel);
  if (da === undefined) {
    da = false;
    for (let x = von; x <= bis && !da; x++) da = bed.every((b) => erfuellt(b, x));
    GEFUNDEN.set(schluessel, da);
  }
  return da;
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
  // Gemischte Zahlen, damit sich die Felder in ihren Eigenschaften unterscheiden:
  // Stufe 1 zwei- bis vierstellig mit vielen Endziffern 0 und 5, Stufe 3 viele Vielfache der gefragten Teiler.
  while (zahlen.size < zellen) {
    let x: number;
    if (stufe === 1) {
      const s = 2 + (zahlen.size % 3);
      x = ganzZufall(rnd, 10 ** (s - 1), 10 ** s - 1);
      const art = ganzZufall(rnd, 0, 3);
      if (art === 0) x -= x % 10;
      else if (art === 1) x = x - (x % 10) + 5;
    } else {
      x = ganzZufall(rnd, cfg.von, cfg.bis);
      if (stufe === 3) x -= x % mischen(rnd, [1, 4, 6, 8, 9, 12, 20])[0];
      if (x < cfg.von) continue;
    }
    zahlen.add(x);
  }
  const felder = mischen(rnd, [...zahlen]);
  // Einzelbedingungen, die auf dieser Karte vorkommen können
  const atome: Bed[] = [];
  for (const k of cfg.teiler) { atome.push({ art: "teilbar", k }, { art: "nicht", k }); }
  if (cfg.qs) for (const q of new Set(felder.map(quersumme))) atome.push({ art: "quersumme", q });
  if (cfg.stellen) for (const s of new Set(felder.map((x) => String(x).length))) atome.push({ art: "stellen", s });
  const hinweise: Hinweis[] = [];
  for (let k = cfg.bedingungen[0]; k <= cfg.bedingungen[1]; k++) for (const bed of kombis(atome, k)) if (sinnvoll(bed)) hinweise.push({ bed });

  // je Zahl: Hinweise, die nur sie erfüllt und die Fast-Treffer (genau eine Bedingung falsch) auf der Karte haben.
  // Nieten: Hinweise, die keine Zahl der Karte erfüllt, die aber Fast-Treffer haben.
  const kandidaten: Hinweis[][] = felder.map(() => []);
  const leer: Hinweis[] = [];
  const mindestNahe = stufe === 3 ? 1 : 2;
  hinweise.forEach((h) => {
    const treffer = felder.flatMap((x, i) => (h.bed.every((b) => erfuellt(b, x)) ? [i] : []));
    // bis zu drei passende Zahlen: dann wählt das Kind, welche es stempelt
    if (treffer.length > 3) return;
    const nahe = felder.filter((x) => h.bed.filter((b) => !erfuellt(b, x)).length === 1).length;
    if (nahe < mindestNahe) return;
    if (treffer.length) for (const i of treffer) kandidaten[i].push(h);
    else if (gibtZahl(h.bed, cfg.von, cfg.bis)) leer.push(h);
  });
  const hatHinweis = felder.map((_, i) => kandidaten[i].length > 0);

  const plaetze = waehlePlaetze(n, cfg.form.aufgaben, cfg.form.reihen, rnd, (i) => hatHinweis[i]);
  if (!plaetze) return null;

  // je Platz einen Hinweis; verschiedene Texte
  const texte = new Set<string>();
  const wahl = new Map<number, Hinweis>();
  for (const i of mischen(rnd, plaetze)) {
    const passend = (x: Hinweis) => felder.filter((z) => x.bed.every((b) => erfuellt(b, z))).length;
    const offen = mischen(rnd, kandidaten[i]).filter((x) => !texte.has(hinweisText(x)));
    // meist ein Hinweis, zu dem mehrere Zahlen passen (Wahl beim Stempeln)
    const h = (rnd() < 0.7 ? offen.find((x) => passend(x) > 1) : offen.find((x) => passend(x) === 1)) ?? offen[0];
    if (!h) return null;
    texte.add(hinweisText(h)); wahl.set(i, h);
  }
  const bf: BingoFeld[] = felder.map((x) => ({ id: String(x), anzeige: zahl(x) }));
  // ziel: Feldnummer des Treffers, bei einer Niete -1
  const aufgabe = (h: Hinweis, ziel: number): BingoAufgabe => {
    const hw: Record<string, string> = {};
    const lobJe: Record<string, string> = {};
    const pruefung: Record<string, { was: string; ok: boolean }[]> = {};
    const typisch: string[] = [];
    const auch: string[] = [];
    felder.forEach((x, j) => {
      const falsch = h.bed.filter((b) => !erfuellt(b, x));
      if (!falsch.length) {
        lobJe[bf[j].id] = `${zahl(x)} passt.`;
        if (j !== ziel) auch.push(bf[j].id);
        return;
      }
      hw[bf[j].id] = warum(falsch[0], x);
      pruefung[bf[j].id] = h.bed.map((b) => ({ was: pruefText(b, x), ok: erfuellt(b, x) }));
      if (falsch.length === 1) typisch.push(bf[j].id);
    });
    const lob = ziel < 0 ? "Keine Zahl der Karte passte." : lobJe[bf[ziel].id];
    return { text: hinweisText(h), chips: chips(h), ziel: ziel < 0 ? "" : bf[ziel].id, auch, hinweise: hw, typisch, allgemein: "Diese Zahl passt nicht zum Hinweis. Prüfe jede Bedingung einzeln.", lob, lobJe, pruefung };
  };
  const aufgaben = [...wahl].map(([i, h]) => aufgabe(h, i));
  const nieten: BingoAufgabe[] = [];
  for (const h of mischen(rnd, leer)) {
    if (nieten.length >= cfg.form.nieten) break;
    if (!texte.has(hinweisText(h))) { texte.add(hinweisText(h)); nieten.push(aufgabe(h, -1)); }
  }
  if (nieten.length < cfg.form.nieten) return null;
  const karte: BingoKarte = { groesse: n, felder: bf, aufgaben, nieten, reihen: cfg.form.reihen };
  return pruefeKarte(karte).length === 0 ? karte : null;
}

export function teilerKarte(stufe: Stufe, rnd: () => number): BingoKarte {
  for (let i = 0; i < 5000; i++) {
    const k = versuchKarte(stufe, rnd);
    if (k) return k;
  }
  throw new Error("Teiler-Bingo: keine gültige Karte gefunden");
}
