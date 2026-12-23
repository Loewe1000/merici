/**
 * Beweise für Treibgut: Geht ein Auftrag wirklich nicht ohne den neuen Baustein?
 * - `loesbar`: Gibt es irgendein Programm, egal wie lang, das alle Strecken schafft, wenn der Greifer nur so viel sieht?
 * - `suche`: Gibt es ein Programm mit höchstens n Blöcken aus diesen Bausteinen? (alle durchprobiert)
 * - `faltung`: So viele Blöcke braucht eine feste Folge mindestens mit „wiederhole“.
 * Beides rechnet mit einer kleinen Nachbildung des Flusses; der Test vergleicht sie mit der echten Welt.
 */
import { zielVon, type Auftrag, type AuftragStrecke } from "../../src/treibgut/auftraege.ts";
import { takteVon } from "../../src/treibgut/pruefe.ts";

export type Aktion = "greife" | "fische" | "hoch" | "runter" | "warte";
export interface Platz { t: number; b: number; h: number; f: number }
export interface Lauf { s: AuftragStrecke; ende: number; h: number; f: number; genau: boolean }
export const laeufe = (a: Auftrag): Lauf[] => a.strecken.map((s) => { const z = zielVon(a, s); return { s, ende: takteVon(a, s), h: z.holz ?? 0, f: z.flasche ?? 0, genau: !!a.genau }; });
export const anfang = (l: Lauf): Platz => ({ t: 0, b: l.s.bahn ?? 2, h: 0, f: 0 });
const da = (l: Lauf, b: number, t: number): string => l.s.fluss?.[b]?.[t] ?? ".";
export function tue(l: Lauf, p: Platz, a: Aktion, n = 1): Platz {
  if (a === "warte") return { ...p, t: p.t + n };
  if (a === "hoch") return p.b > 0 ? { ...p, t: p.t + 1, b: p.b - 1 } : { ...p, t: p.t + 1 };
  if (a === "runter") return p.b < 4 ? { ...p, t: p.t + 1, b: p.b + 1 } : { ...p, t: p.t + 1 };
  if (l.s.welle && ((l.s.uhr ?? 0) + p.t) % l.s.welle === 0) return { ...p, t: p.t + 3 };
  const x = da(l, p.b, p.t);
  if (x === (a === "greife" ? "H" : "F")) return { ...p, t: p.t + 1, h: p.h + (x === "H" ? 1 : 0), f: p.f + (x === "F" ? 1 : 0) };
  return { ...p, t: p.t + 3 };
}
const geschafft = (l: Lauf, p: Platz) => p.h >= l.h && p.f >= l.f;
/** Kann von hier aus noch genug kommen? */
function hoffnung(l: Lauf, p: Platz): boolean {
  let h = p.h, f = p.f;
  for (let t = p.t; t < l.ende; t++) for (let b = 0; b < 5; b++) {
    if (Math.abs(b - p.b) > t - p.t || (l.s.welle && ((l.s.uhr ?? 0) + t) % l.s.welle === 0)) continue;
    const x = da(l, b, t);
    if (x === "H") h++; else if (x === "F") f++;
  }
  return h >= l.h && f >= l.f;
}

export type Sicht = "blind" | "greifer" | "fernrohr";
export function loesbar(a: Auftrag, sicht: Sicht, aktionen: readonly Aktion[] = ["greife", "fische", "hoch", "runter", "warte"]): boolean {
  const ls = laeufe(a);
  const sieht = (i: number, p: Platz) => sicht === "blind" ? "" : sicht === "greifer" ? da(ls[i], p.b, p.t) : [0, 1, 2, 3, 4].flatMap((b) => [0, 1, 2, 3, 4].map((n) => da(ls[i], b, p.t + n))).join("");
  const memo = new Map<string, boolean>();
  const geht = (gruppe: [number, Platz][]): boolean => {
    const offen = gruppe.filter(([i, p]) => !geschafft(ls[i], p));
    if (!offen.length) return true;
    if (offen.some(([i, p]) => !hoffnung(ls[i], p))) return false;
    const teile = new Map<string, [number, Platz][]>();
    for (const [i, p] of offen) { const k = sieht(i, p); teile.set(k, [...(teile.get(k) ?? []), [i, p]]); }
    for (const teil of teile.values()) {
      const key = teil.map(([i, p]) => `${i}:${p.t},${p.b},${p.h},${p.f}`).join("|");
      let r = memo.get(key);
      if (r === undefined) { memo.set(key, false); r = aktionen.some((akt) => geht(teil.map(([i, p]) => [i, tue(ls[i], p, akt)]))); memo.set(key, r); }
      if (!r) return false;
    }
    return true;
  };
  return geht(ls.map((l, i) => [i, anfang(l)]));
}

// ------------------------------------------------------------------ alle kurzen Programme

type Knoten =
  | { k: Aktion; n?: number | "i" }
  /** n = 0: noch offen, mindestens `ab` Runden */
  | { k: "wdh"; n: number | "i"; ab: number; body: Folge }
  | { k: "fuer"; von: number; bis: number; body: Folge }
  | { k: "solange" | "wenn"; ding: string; nicht: boolean; body: Folge; sonst?: Folge };
/** `offen`: Hier ist noch nicht entschieden, wie es weitergeht. */
interface Folge { teile: Knoten[]; offen: boolean }
export interface Vorrat { aktionen: readonly Aktion[]; wdh?: boolean; fuer?: boolean; solange?: boolean; wenn?: boolean; /** weiteste Pause und meiste Runden */ warte?: number; runden?: number; dinge?: readonly string[] }

export function zeige(f: Folge, tief = ""): string {
  return f.teile.map((k) => tief + (k.k === "wdh" ? `wiederhole ${k.n}:\n${zeige(k.body, tief + "  ")}` : k.k === "fuer" ? `für i von ${k.von} bis ${k.bis}:\n${zeige(k.body, tief + "  ")}`
    : k.k === "solange" || k.k === "wenn" ? `${k.k} ${k.nicht ? "nicht " : ""}${k.ding}:\n${zeige(k.body, tief + "  ")}${k.sonst ? `\n${tief}sonst:\n${zeige(k.sonst, tief + "  ")}` : ""}` : `${k.k}${"n" in k && k.n !== undefined ? ` ${k.n}` : ""}`)).join("\n");
}
class Loch { constructor(readonly folge: Folge, readonly mitI: boolean, readonly nachPause: boolean) {} }
/** Wie oft wiederholt wird, entscheidet sich erst nach jeder Runde. */
class Runde { constructor(readonly knoten: Extract<Knoten, { k: "wdh" }>, readonly r: number) {} }
const VORBEI = Symbol("vorbei");

/** Sucht ein Programm mit höchstens `max` Blöcken. Offene Stellen werden erst belegt, wenn der Lauf dort ankommt. */
export function suche(a: Auftrag, max: number, v: Vorrat, grenze = 30_000_000): { fund: string | null; versuche: number } {
  const ls = laeufe(a);
  let versuche = 0;
  const lauf = (l: Lauf, start: Folge): "ja" | "nein" | Loch | Runde => {
    let p = anfang(l);
    const erreicht = () => !l.genau && geschafft(l, p);
    const geh = (f: Folge, i: number | null): void => {
      for (const k of f.teile) {
        if (k.k === "wdh") { const n = k.n === "i" ? i! : k.n; for (let r = 1; !n || r <= n; r++) { const vorher = p; geh(k.body, i); if (p === vorher) break; if (!n && r >= k.ab) throw new Runde(k, r); } }
        else if (k.k === "fuer") { const s = k.bis > k.von ? 1 : -1; for (let x = k.von; x !== k.bis + s; x += s) geh(k.body, x); }
        else if (k.k === "solange") { while ((da(l, p.b, p.t) === k.ding) !== k.nicht) { const vorher = p; geh(k.body, i); if (p === vorher) throw VORBEI; } }
        else if (k.k === "wenn") geh((da(l, p.b, p.t) === k.ding) !== k.nicht ? k.body : k.sonst!, i);
        else {
          p = tue(l, p, k.k, k.k === "warte" ? (k.n === "i" ? i! : k.n) : 1);
          if (erreicht() || p.t >= l.ende || !hoffnung(l, p)) throw VORBEI;
        }
      }
      if (f.offen) throw new Loch(f, i !== null, f.teile.at(-1)?.k === "warte");
    };
    try { geh(start, null); } catch (e) { if (e instanceof Loch || e instanceof Runde) return e; if (e !== VORBEI) throw e; }
    return (l.genau ? p.h === l.h && p.f === l.f : geschafft(l, p)) ? "ja" : "nein";
  };
  const zahlen = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  const start: Folge = { teile: [], offen: true };
  const los = (frei: number): boolean => {
    if (++versuche > grenze) throw new Error(`${a.id}: Suche zu groß`);
    for (const l of ls) {
      const r = lauf(l, start);
      if (r === "ja") continue;
      if (r === "nein") return false;
      if (r instanceof Runde) {
        const k = r.knoten;
        const ab = k.ab;
        if (r.r > 1) { k.n = r.r; if (los(frei)) return true; k.n = 0; }
        if (r.r < (v.runden ?? 13)) { k.ab = r.r + 1; if (los(frei)) return true; k.ab = ab; }
        return false;
      }
      const f = r.folge;
      f.offen = false;
      if (los(frei)) return true;
      if (frei > 0) {
        const nimm = (k: Knoten): boolean => { f.teile.push(k); f.offen = true; if (los(frei - 1)) return true; f.teile.pop(); f.offen = false; return false; };
        const neu = (): Folge => ({ teile: [], offen: true });
        for (const x of v.aktionen) if (x !== "warte") { if (nimm({ k: x })) return true; } else if (!r.nachPause) for (const n of [...zahlen(v.warte ?? 6), ...(r.mitI ? ["i" as const] : [])]) if (nimm({ k: x, n })) return true;
        if (v.wdh && frei > 1) for (const n of [0, ...(r.mitI ? ["i" as const] : [])]) if (nimm({ k: "wdh", n, ab: 1, body: neu() })) return true;
        if (v.fuer && frei > 1 && !r.mitI) for (const n of zahlen(6).slice(1)) for (const [von, bis] of [[1, n], [n, 1]]) if (nimm({ k: "fuer", von, bis, body: neu() })) return true;
        for (const k of ["solange", "wenn"] as const) if (v[k] && frei > 1) for (const ding of v.dinge ?? ["H", "F", "E"]) for (const nicht of [false, true]) if (nimm({ k, ding, nicht, body: neu(), ...(k === "wenn" ? { sonst: neu() } : {}) })) return true;
      }
      f.offen = true;
      return false;
    }
    return true;
  };
  const gefunden = los(max);
  return { fund: gefunden ? zeige(start) : null, versuche };
}

/** Wenigste Blöcke für eine feste Folge (ein Zeichen je Takt, „.“ = warten) nur mit Befehlen, „warte n“ und „wiederhole“ */
export function faltung(folge: string): number {
  const memo = new Map<string, number>();
  const kosten = (s: string): number => {
    if (!s) return 0;
    if (/^\.+$/.test(s) || s.length === 1) return 1;
    let k = memo.get(s);
    if (k !== undefined) return k;
    k = s.length;
    for (let i = 1; i < s.length; i++) k = Math.min(k, kosten(s.slice(0, i)) + kosten(s.slice(i)));
    for (let p = 1; p <= s.length / 2; p++) if (s.length % p === 0 && s.slice(0, p).repeat(s.length / p) === s) k = Math.min(k, 1 + kosten(s.slice(0, p)));
    memo.set(s, k);
    return k;
  };
  return kosten(folge);
}
