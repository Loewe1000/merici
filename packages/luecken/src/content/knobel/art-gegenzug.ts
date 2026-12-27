// Brettart „gegenzug“: ein lineares Gleichungssystem mit Lücken, du und der Computer setzen abwechselnd Zahlen ein. Er will am Ende genau eine Lösung,
// du nicht. Der Stand besteht nur aus deinen Zügen; die Antworten des Computers stehen fest und werden nachgerechnet.
import { knobelArt } from "./arten";
import { bruchText, bruch, type Bruch } from "./bruch";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

/** [Zeile, Spalte, Zahl], Zeile und Spalte ab 0 */
export type Einsatz = [number, number, number];
export interface GegenzugBrett { art: "gegenzug"; /** Zahlen vor den Variablen, null = Lücke */ koeffizienten: (number | null)[][]; rechts: number[]; /** Zahlen, die du setzen darfst */ du: number[]; computer: number[] }
/** nur die eigenen Züge, in ihrer Reihenfolge */
export interface GegenzugStand { art: "gegenzug"; zuege: Einsatz[] }
declare module "./typen" {
  interface BrettArten { gegenzug: GegenzugBrett }
  interface StandArten { gegenzug: GegenzugStand }
}
export const ROEMISCH = ["I", "II", "III", "IV"] as const;
export const variablen = (n: number): string[] => (n > 3 ? ["a", "b", "c", "d"] : ["x", "y", "z"]);

const det3 = (m: readonly number[]) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
function det(m: readonly number[]): number {
  if (m.length === 9) return det3(m);
  let s = 0;
  for (let c = 0; c < 4; c++) { const u: number[] = []; for (let y = 1; y < 4; y++) for (let x = 0; x < 4; x++) if (x !== c) u.push(m[y * 4 + x]); s += (c % 2 ? -1 : 1) * m[c] * det3(u); }
  return s;
}

/** Zug als [Feld, Zahl], Felder zeilenweise ab 0 */
type Zug = [number, number];
export interface Spiel { leer: number[]; /** Du kannst den Sieg noch erzwingen (zuege abwechselnd du, Computer) */ gewinnbar(zuege: readonly Zug[]): boolean; /** deine Züge, nach denen das weiter gilt */ gute(zuege: readonly Zug[]): Zug[]; /** Zug des Computers, hängt nur von der Stellung ab */ antwort(zuege: readonly Zug[]): Zug }
/** Alle Stellungen durchgerechnet; gleiche Stellungen nur einmal */
function loeser(brett: GegenzugBrett): Spiel {
  const f: (number | null)[] = brett.koeffizienten.flat(), start = [...f], leer = start.flatMap((v, i) => (v === null ? [i] : [])), n = leer.length;
  const alle = [...new Set([...brett.du, ...brett.computer])].sort((a, b) => a - b), basis = alle.length + 1, pot = leer.map((_, i) => basis ** i), memo = new Int8Array(basis ** n), merk = new Map<number, Zug>();
  const nr = (v: number) => alle.indexOf(v) + 1, meine = brett.du.map(nr), seine = brett.computer.map(nr);
  const g = (code: number, k: number): boolean => {
    if (memo[code]) return memo[code] === 1;
    const ich = k % 2 === 0;
    let r = !ich;
    if (k === n) r = det(f as number[]) === 0;
    else aussen: for (let i = 0; i < n; i++) if (f[leer[i]] === null) for (const z of ich ? meine : seine) {
      f[leer[i]] = alle[z - 1];
      const w = g(code + z * pot[i], k + 1);
      f[leer[i]] = null;
      if (w === ich) { r = ich; break aussen; }
    }
    memo[code] = r ? 1 : 2;
    return r;
  };
  const stelle = (zuege: readonly Zug[]): number => { start.forEach((v, i) => { f[i] = v; }); let code = 0; for (const [z, v] of zuege) { f[z] = v; code += nr(v) * pot[leer.indexOf(z)]; } return code; };
  const gewinnbar = (zuege: readonly Zug[]) => g(stelle(zuege), zuege.length);
  const gute = (zuege: readonly Zug[]): Zug[] => {
    const code = stelle(zuege), out: Zug[] = [];
    leer.forEach((z, i) => { if (f[z] === null) for (const v of brett.du) { f[z] = v; if (g(code + nr(v) * pot[i], zuege.length + 1)) out.push([z, v]); f[z] = null; } });
    return out;
  };
  const antwort = (zuege: readonly Zug[]): Zug => {
    const code = stelle(zuege), da = merk.get(code);
    if (da) return da;
    const frei = leer.filter((z) => f[z] === null);
    let best: Zug = [frei[0], brett.computer[0]], wenig = Infinity;
    for (const z of frei) for (const v of brett.computer) {
      const danach: Zug[] = [...zuege, [z, v]], wert = !gewinnbar(danach) ? -1 : danach.length === n ? 0 : gute(danach).length;
      if (wert < wenig) { wenig = wert; best = [z, v]; }
    }
    merk.set(code, best);
    return best;
  };
  return { leer, gewinnbar, gute, antwort };
}
const spiele = new Map<string, Spiel>();
export function spielVon(brett: GegenzugBrett): Spiel {
  const name = JSON.stringify([brett.koeffizienten, brett.du, brett.computer]);
  let s = spiele.get(name);
  if (!s) { if (spiele.size > 40) spiele.clear(); s = loeser(brett); spiele.set(name, s); }
  return s;
}

/** Partie mit den Antworten des Computers; null = ein Zug geht nicht */
export function partie(brett: GegenzugBrett, zuege: readonly Einsatz[]): { zuege: Einsatz[]; feld: (number | null)[]; voll: boolean } | null {
  const n = brett.rechts.length, spiel = spielVon(brett), feld = brett.koeffizienten.flat(), folge: Zug[] = [];
  for (const [y, x, v] of zuege) {
    const z = y * n + x;
    if (y >= n || x >= n || feld[z] !== null || !brett.du.includes(v)) return null;
    feld[z] = v; folge.push([z, v]);
    if (folge.length < spiel.leer.length) { const a = spiel.antwort(folge); feld[a[0]] = a[1]; folge.push(a); }
  }
  return { zuege: folge.map(([z, v]) => [Math.floor(z / n), z % n, v]), feld, voll: folge.length === spiel.leer.length };
}

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
export interface Ausgang {
  art: "eine" | "keine" | "viele";
  /** genau eine Lösung: Werte der Variablen */ werte?: Bruch[];
  /** sonst: so viel mal jede Gleichung zusammengezählt ergibt links 0, rechts summe */ faktoren?: number[]; summe?: number;
}
/** Ausgang des vollen Systems: Gauß mit ganzen Zahlen, die Faktoren der Gleichungen laufen mit */
export function ausgang(m: readonly number[], rechts: readonly number[]): Ausgang {
  const n = rechts.length, z = rechts.map((b, y) => [...m.slice(y * n, y * n + n), b, ...rechts.map((_, k) => (k === y ? 1 : 0))]);
  const klein = (r: number[]) => { const t = r.reduce((a, b) => ggt(a, b), 0) || 1; return r.map((v) => v / t); };
  let k = 0;
  for (let c = 0; c < n; c++) {
    const p = z.findIndex((r, i) => i >= k && r[c] !== 0);
    if (p < 0) continue;
    [z[k], z[p]] = [z[p], z[k]];
    for (let i = 0; i < n; i++) if (i !== k && z[i][c] !== 0) { const a = z[k][c], b = z[i][c]; z[i] = klein(z[i].map((v, j) => v * a - z[k][j] * b)); }
    k++;
  }
  if (k === n) return { art: "eine", werte: z.map((r, i) => bruch(r[n], r[i])) };
  const rest = z.slice(k), r = rest.find((q) => q[n] !== 0) ?? rest[0], um = (r.slice(n + 1).find((v) => v !== 0) ?? 1) < 0 ? -1 : 1;
  return { art: r[n] === 0 ? "viele" : "keine", faktoren: r.slice(n + 1).map((v) => v * um || 0), summe: r[n] * um || 0 };
}
/** „2·I − III“ */
export const faktorText = (faktoren: readonly number[]): string => faktoren.flatMap((v, i) => (v ? [`${v < 0 ? "−" : "+"} ${Math.abs(v) === 1 ? "" : `${Math.abs(v)}·`}${ROEMISCH[i]}`] : [])).join(" ").replace(/^\+ /, "").replace(/^− /, "−");
export const loesungsText = (werte: readonly Bruch[]): string => werte.map((w, i) => `${variablen(werte.length)[i]} = ${bruchText(w)}`).join(", ");

/** Was sieht man dem vollen System an? Paar gleicher oder vielfacher Zeilen oder Spalten, Zeile oder Spalte aus Nullen */
export interface Grund { was: "zeile" | "spalte"; nummern: number[]; text: string }
export function grund(m: readonly number[]): Grund | null {
  const n = Math.sqrt(m.length), R = Array.from({ length: n }, (_, i) => i), VA = variablen(n), Z = R.map((y) => R.map((x) => m[y * n + x])), S = R.map((x) => R.map((y) => m[y * n + x]));
  const paare = R.flatMap((i) => R.filter((j) => j > i).map((j): [number, number] => [i, j])), null0 = (v: number[]) => v.every((c) => c === 0), gleich = (u: number[], v: number[]) => u.every((c, i) => c === v[i]), viel = (u: number[], v: number[]) => paare.every(([i, j]) => u[i] * v[j] === u[j] * v[i]);
  const y0 = Z.findIndex(null0), x0 = S.findIndex(null0);
  if (y0 >= 0) return { was: "zeile", nummern: [y0], text: `In Gleichung ${ROEMISCH[y0]} stehen links nur Nullen.` };
  if (x0 >= 0) return { was: "spalte", nummern: [x0], text: `Vor $${VA[x0]}$ stehen nur Nullen.` };
  for (const [a, b] of paare) if (gleich(Z[a], Z[b])) return { was: "zeile", nummern: [a, b], text: `${ROEMISCH[a]} und ${ROEMISCH[b]} sind links gleich.` };
  for (const [a, b] of paare) if (gleich(S[a], S[b])) return { was: "spalte", nummern: [a, b], text: `Vor $${VA[a]}$ und $${VA[b]}$ stehen überall dieselben Zahlen.` };
  for (const [a, b] of paare) if (viel(Z[a], Z[b])) return { was: "zeile", nummern: [a, b], text: Z[a].filter((c) => c).length === 1 ? `In ${ROEMISCH[a]} und ${ROEMISCH[b]} kommt nur noch $${VA[Z[a].findIndex((c) => c)]}$ vor.` : `Die linken Seiten von ${ROEMISCH[a]} und ${ROEMISCH[b]} sind Vielfache voneinander.` };
  for (const [a, b] of paare) if (viel(S[a], S[b])) return { was: "spalte", nummern: [a, b], text: `Die Zahlen vor $${VA[a]}$ und $${VA[b]}$ sind Vielfache voneinander.` };
  return null;
}

const b = (v: Versuch) => v.brett as Brett as GegenzugBrett;
export const zugText = (n: number, [y, x, v]: Einsatz): string => `${ROEMISCH[y]} vor ${variablen(n)[x]}: ${v}`;
/** Gleichung als Text, Lücken als „_“ */
export const gleichungText = (zahlen: readonly (number | null)[], rechts: number): string => `${zahlen.map((v, x) => `${v ?? "_"}${variablen(zahlen.length)[x]}`).join(" + ")} = ${rechts}`;
/** ab dieser Folge mit dem ersten freien Feld zu Ende spielen */
function zuEnde(brett: GegenzugBrett, zuege: Einsatz[]): Einsatz[] {
  const n = brett.rechts.length;
  for (let out = zuege; ; ) { const p = partie(brett, out); if (!p || p.voll) return out; const z = p.feld.indexOf(null); out = [...out, [Math.floor(z / n), z % n, brett.du[0]]]; }
}
knobelArt("gegenzug", {
  leer: () => ({ art: "gegenzug", zuege: [] }),
  istStand: (w) => Array.isArray(w.zuege) && w.zuege.length <= 8 && w.zuege.every((z) => Array.isArray(z) && z.length === 3 && z.every((v) => Number.isInteger(v) && v >= 0 && v <= 9) && z[0] < 4 && z[1] < 4),
  passt: (w, s) => partie(w, s.zuege) !== null,
  fehlt: (w, s) => { const n = partie(w, s.zuege)?.feld.filter((v) => v === null).length ?? 0; return n ? (n === 1 ? "Eine Lücke ist noch leer." : `Es sind noch ${n} Lücken leer.`) : null; },
  brettText: (w) => `Gleichungssystem mit Lücken: ${w.koeffizienten.map((r, y) => `${ROEMISCH[y]}: ${gleichungText(r, w.rechts[y])}`).join("; ")}. Du beginnst und setzt ${w.du.length > 1 ? `${w.du.slice(0, -1).join(", ")} oder ${w.du.at(-1)}` : w.du[0]}, danach setzt der Computer ${w.computer.slice(0, -1).join(", ")} oder ${w.computer.at(-1)}, immer abwechselnd.`,
  standText: (w, s) => partie(w, s.zuege)?.zuege.map((z, i) => `${i % 2 ? "Computer" : "du"} ${zugText(w.rechts.length, z)}`).join(", ") || "noch kein Zug",
  nachbarn: (w, l) => { const erster = l.zuege[0], n = w.rechts.length; return [
    ...l.zuege.map((_, i) => zuEnde(w, l.zuege.slice(0, i))),
    ...w.koeffizienten.flat().flatMap((v, z): Einsatz[][] => (v === null && z !== erster[0] * n + erster[1] ? [zuEnde(w, [[Math.floor(z / n), z % n, w.du[0]]])] : [])),
  ].map((zuege): GegenzugStand => ({ art: "gegenzug", zuege })); },
  teile: (s) => s.zuege.map((z) => z.join(".")),
  maengel: (w) => (w.koeffizienten.length === w.rechts.length && w.koeffizienten.every((r) => r.length === w.rechts.length) && [3, 4].includes(w.rechts.length) && w.koeffizienten.flat().filter((v) => v === null).length <= 9 ? (spielVon(w).gewinnbar([]) ? [] : ["Die Partie ist nicht zu gewinnen."]) : ["Gegenzug: 3 oder 4 Gleichungen, höchstens 9 Lücken"]),
});
/** Das volle System hat nicht genau eine Lösung */
knobelRegel("gegenzug.verdorben", (v) => {
  const p = partie(b(v), (v.stand as GegenzugStand).zuege);
  return p && ausgang(p.feld as number[], b(v).rechts).art === "eine" ? "Das System hat genau eine Lösung. Es soll keine oder unendlich viele haben." : null;
});
