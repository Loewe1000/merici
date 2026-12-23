// Frachthafen (Klasse 6, Kapitel 2 „Brüche und Dezimalzahlen addieren und subtrahieren“): Container mit Dezimalgewichten
// werden auf ein Schiff geladen. Das Rechnen ist der Spielzug: Die Summe an Bord zeigt erst die Hafenwaage beim Ablegen.
// Ersetzt das frühere Dezimal-Domino (Block spiel-dezimal-domino, Spiel-Id domino-dezimal bleibt).
//   Stufe 1: Zielgewicht treffen, Zehntel.
//   Stufe 2: Gleichgewicht: links liegt Ladung, rechts gleich schwer laden (Zehntel und Hundertstel gemischt).
//   Stufe 3: Umladen: Container von Bord nehmen (Minus) und vom Kai laden (Plus), bis drei Nachkommastellen.
// Vor jeder Fahrt wählt das Kind das Schiff: Küstenboot (leichter, weniger Punkte) oder Sturmfrachter (mehr Container
// oder Nachkommastellen, mehr Punkte, die Zulage gibt es nur beim ersten Wiegen). Wer mit möglichst wenigen Kranfahrten
// lädt, bekommt den Kran-Bonus.
// Alle Gewichte sind ganze Tausendstel (Tonnen · 1000), ohne Gleitkommafehler.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { dezText, ganz, mische, waehle } from "./domino";

export type Art = "laden" | "gleich" | "umladen";

export interface Fracht {
  art: Art;
  /** nur „gleich“: Ladung links (fest) */
  links: number[];
  /** nur „umladen“: Container, die schon an Bord sind (darf man abladen) */
  bord: number[];
  kai: number[];
  ziel: number;
  /** eine Lösung: Indizes, die man von Bord nimmt, und Indizes vom Kai (nur für Tests) */
  loesung: { ab: number[]; dazu: number[] };
}
export interface Ladung { ab: number[]; dazu: number[] }
export const leer = (): Ladung => ({ ab: [], dazu: [] });

export const RUNDEN: Record<GegnerStufe, number> = { 1: 4, 2: 3, 3: 3 };
export const FEHLER: Record<GegnerStufe, number> = { 1: 3, 2: 3, 3: 3 };

/** Tausendstel als Text mit so wenig Nachkommastellen wie möglich */
export function tText(t: number): string {
  let stellen = 3, w = t;
  while (stellen > 0 && w % 10 === 0) { w /= 10; stellen--; }
  return dezText(w, stellen);
}
export const stellen = (t: number) => (t % 1000 === 0 ? 0 : t % 100 === 0 ? 1 : t % 10 === 0 ? 2 : 3);

const summe = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
/** alle Container, die bei dieser Ladung auf dem Schiff (rechts) liegen */
export const anBord = (f: Fracht, l: Ladung): number[] => [...f.bord.filter((_, i) => !l.ab.includes(i)), ...l.dazu.map((i) => f.kai[i])];
export const gewicht = (f: Fracht, l: Ladung): number => summe(anBord(f, l));
/** > 0: zu schwer, < 0: zu leicht, 0: passt */
export const vergleich = (f: Fracht, l: Ladung): number => Math.sign(gewicht(f, l) - f.ziel);

const teilmengen = (n: number): number[][] => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => i).filter((i) => m & (1 << i)));

/** alle Ladungen, die das Ziel treffen */
export function loesungen(f: Fracht): Ladung[] {
  const out: Ladung[] = [];
  for (const ab of teilmengen(f.bord.length)) for (const dazu of teilmengen(f.kai.length)) {
    if (vergleich(f, { ab, dazu }) === 0 && (ab.length || dazu.length)) out.push({ ab, dazu });
  }
  return out;
}

/** Zahl mit `s` Nachkommastellen (letzte Ziffer nie 0) */
function zahl(rnd: () => number, s: number, von: number, bis: number): number {
  const einheit = 10 ** (3 - s);
  let n = ganz(rnd, 1, 10 ** s - 1);
  if (n % 10 === 0) n++;
  return ganz(rnd, von, bis) * 1000 + n * einheit;
}

/** Container, die wie ein richtiger aussehen: Stellen vertauscht, Komma verschoben, um ein Zehntel daneben */
function fallen(rnd: () => number, x: number, art: Art, maxStellen: number): number[] {
  const s = stellen(x), z = x / 10 ** (3 - s), t = String(z);
  const out = [x + 100, x - 100, x + 1000, x - 1000];
  if (t.length >= 2) out.push(Number(t.slice(0, -2) + t[t.length - 1] + t[t.length - 2]) * 10 ** (3 - s));
  if (maxStellen > s) out.push(x - x % 1000 + (x % 1000) / 10); // 3,4 → 3,04
  if (art !== "laden") out.push(x + 10, x - 10);
  return mische(rnd, out.filter((y) => y > 0 && y < 30000 && y !== x && stellen(y) <= maxStellen));
}

/** Kai auffüllen: erst Fallen zu den Lösungscontainern, dann Zufall; keiner doppelt und keiner allein schon die Lösung */
function fuelle(rnd: () => number, richtig: number[], anzahl: number, art: Art, maxStellen: number, verboten: Set<number>): number[] {
  const kai = [...richtig];
  const gern = richtig.flatMap((x) => fallen(rnd, x, art, maxStellen).slice(0, 1));
  const rest = richtig.flatMap((x) => fallen(rnd, x, art, maxStellen).slice(1));
  for (const y of [...gern, ...rest]) if (kai.length < anzahl && !kai.includes(y) && !verboten.has(y)) kai.push(y);
  while (kai.length < anzahl) {
    const y = zahl(rnd, ganz(rnd, 1, maxStellen), 1, 9);
    if (!kai.includes(y) && !verboten.has(y)) kai.push(y);
  }
  return mische(rnd, kai);
}

function versuch(rnd: () => number, stufe: GegnerStufe, runde: number, gross?: boolean): Fracht | null {
  if (stufe === 1) {
    const k = gross ?? runde >= 3 ? 3 : 2;
    const teile = Array.from({ length: k }, () => zahl(rnd, 1, 1, runde === 0 ? 5 : 9));
    const ziel = summe(teile);
    if (new Set(teile).size !== k) return null;
    // ab der zweiten Runde mit Übertrag
    if (runde > 0 && summe(teile.map((x) => x % 1000)) < 1000) return null;
    const kai = fuelle(rnd, teile, 6, "laden", 1, new Set([ziel]));
    return { art: "laden", links: [], bord: [], kai, ziel, loesung: { ab: [], dazu: teile.map((x) => kai.indexOf(x)) } };
  }
  if (stufe === 2) {
    const links = [zahl(rnd, 2, 1, 6), zahl(rnd, 1, 1, 6)];
    const ziel = summe(links);
    const k = gross === undefined ? (runde === 0 ? 2 : waehle(rnd, [2, 3])) : gross ? 3 : 2;
    const teile: number[] = [];
    let rest = ziel;
    for (let i = 0; i < k - 1; i++) {
      const x = zahl(rnd, waehle(rnd, [1, 2]), 0, Math.max(1, Math.floor(rest / 1000) - 1));
      teile.push(x); rest -= x;
    }
    teile.push(rest);
    if (rest < 200 || stellen(rest) > 2 || new Set(teile).size !== k || teile.some((x) => links.includes(x))) return null;
    if (!teile.some((x) => stellen(x) === 1) || !teile.some((x) => stellen(x) === 2)) return null;
    const kai = fuelle(rnd, teile, 7, "gleich", 2, new Set([ziel, ...links]));
    return { art: "gleich", links, bord: [], kai, ziel, loesung: { ab: [], dazu: teile.map((x) => kai.indexOf(x)) } };
  }
  const maxS = gross ?? runde > 0 ? 3 : 2;
  const bord = [zahl(rnd, waehle(rnd, [1, 2]), 2, 8), zahl(rnd, 2, 2, 8), zahl(rnd, maxS, 1, 6)];
  const raus = ganz(rnd, 0, 2);
  const neu = Array.from({ length: gross ?? runde === 2 ? 2 : 1 }, () => zahl(rnd, waehle(rnd, [1, 2, maxS]), 1, 7));
  const ziel = summe(bord) - bord[raus] + summe(neu);
  if (new Set([...bord, ...neu]).size !== bord.length + neu.length) return null;
  const kai = fuelle(rnd, neu, 5, "umladen", maxS, new Set([...bord, ziel]));
  return { art: "umladen", links: [], bord, kai, ziel, loesung: { ab: [raus], dazu: neu.map((x) => kai.indexOf(x)) } };
}

/** `gross`: true = Sturmfrachter, false = Küstenboot; ohne Angabe nach der Runde */
export function erzeugeFracht(rnd: () => number, stufe: GegnerStufe, runde: number, gross?: boolean): Fracht {
  for (let i = 0; i < 4000; i++) {
    const f = versuch(rnd, stufe, runde, gross);
    if (!f) continue;
    const alle = loesungen(f);
    // kein Ein-Container-Treffer beim Laden; beim Umladen muss man in jeder Lösung abladen und laden
    if (f.art !== "umladen" && alle.some((l) => l.dazu.length < (gross ? 3 : 2))) continue;
    if (f.art === "umladen" && alle.some((l) => !l.ab.length || !l.dazu.length)) continue;
    return f;
  }
  throw new Error(`Frachthafen Stufe ${stufe}: keine Ladung gefunden`);
}

/** kleinste Zahl an Kranfahrten, mit der man das Ziel trifft */
export const wenigsteFahrten = (f: Fracht): number => Math.min(...loesungen(f).map((l) => l.ab.length + l.dazu.length));

/** Punkte für ein abgefahrenes Schiff: Die Zulagen gibt es nur, wenn die erste Wiegung passt */
export function fahrtPunkte(gross: boolean, erstes: boolean, kranBonus: boolean): number {
  if (!erstes) return 100;
  return (gross ? 200 : 100) + 50 + (kranBonus ? 50 : 0);
}

/** Rückmeldung nach dem Wiegen; die Rechnung selbst zeigt die Stellenwerttafel */
export function urteil(f: Fracht, l: Ladung): string {
  const v = vergleich(f, l);
  if (v === 0) return "Genau das richtige Gewicht. Gute Fahrt!";
  return (v > 0 ? "Zu schwer." : "Zu leicht.") + " Rechne auf der Tafel nach, Komma unter Komma.";
}

/** Zeilen der schriftlichen Rechnung: alle Zahlen auf gleich viele Stellen aufgefüllt */
export function tafel(werte: readonly number[], ziel: number): { zeilen: { text: string; nullen: string }[]; summe: string; ziel: string } {
  const s = Math.max(1, ...werte.map(stellen), stellen(ziel));
  const voll = (t: number) => dezText(t / 10 ** (3 - s), s);
  const zeile = (t: number) => {
    const n = s - Math.max(1, stellen(t));
    const text = voll(t);
    return { text: text.slice(0, text.length - n), nullen: text.slice(text.length - n) };
  };
  return { zeilen: werte.map(zeile), summe: voll(summe(werte)), ziel: voll(ziel) };
}
