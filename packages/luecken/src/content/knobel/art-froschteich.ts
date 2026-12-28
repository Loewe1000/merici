// Brettart „froschteich“: ein Frosch springt über Steine und landet immer genauso weit dahinter (Punktspiegelung). Drei Formen:
// "stein" = feste Reihenfolge, genau einen Stein versetzen; "platz" = Platz und Reihenfolge wählen; "folge" = nur die Reihenfolge wählen, kein Sprung hinaus.
import { knobelArt } from "./arten";
import { ortText } from "./raum";
import { knobelRegel, type Versuch } from "./regeln";
import type { Zelle } from "./typen";

export interface FroschteichBrett { art: "froschteich"; form: "stein" | "platz" | "folge"; xMax: number; yMax: number; steine: Zelle[]; /** „stein“: hier sitzt er zu Beginn; „folge“: sein Zuhause */ start?: Zelle }
/** steine nur bei „stein“ (jetzige Lage), folge = Nummern der Steine ab 0 in der Reihenfolge der Sprünge */
export interface FroschteichStand { art: "froschteich"; start: Zelle | null; steine?: Zelle[]; folge: number[] }
declare module "./typen" {
  interface BrettArten { froschteich: FroschteichBrett }
  interface StandArten { froschteich: FroschteichStand }
}

const gleich = (a: readonly number[], b: readonly number[]): boolean => a[0] === b[0] && a[1] === b[1];
export const imTeich = (b: FroschteichBrett, [x, y]: readonly number[]): boolean => x >= 0 && y >= 0 && x <= b.xMax && y <= b.yMax;
export const sprung = (von: readonly number[], stein: readonly number[]): Zelle => [2 * stein[0] - von[0], 2 * stein[1] - von[1]];
/** Start und alle Landungen */
export const landungen = (start: Zelle, steine: readonly Zelle[], folge: readonly number[]): Zelle[] => folge.reduce<Zelle[]>((weg, i) => [...weg, sprung(weg.at(-1)!, steine[i])], [start]);
export const steineVon = (b: FroschteichBrett, s: FroschteichStand): Zelle[] => s.steine ?? b.steine;
export const folgeVon = (b: FroschteichBrett, s: FroschteichStand): number[] => (b.form === "stein" ? b.steine.map((_, i) => i) : s.folge);
/** Nummern der versetzten Steine */
export const versetzt = (b: FroschteichBrett, s: FroschteichStand): number[] => steineVon(b, s).flatMap((p, i) => (gleich(p, b.steine[i]) ? [] : [i]));
/** Warum geht dieser Sprung nicht? null = er geht */
export function sperre(b: FroschteichBrett, s: FroschteichStand, stein: number): string | null {
  if (!s.start) return "Setze zuerst den Frosch auf seinen Platz.";
  if (s.folge.includes(stein)) return `Über Stein ${stein + 1} ist er schon gesprungen.`;
  const hier = landungen(s.start, b.steine, s.folge).at(-1)!;
  if (gleich(hier, b.steine[stein])) return `Er sitzt gerade auf Stein ${stein + 1}. Darüber kann er nicht springen.`;
  return b.form === "folge" && !imTeich(b, sprung(hier, b.steine[stein])) ? `Der Sprung über Stein ${stein + 1} führt aus dem Teich.` : null;
}
/** Alle Lösungen: „platz“ zu jeder Reihenfolge höchstens ein Start, „folge“ durch Weiterspringen */
export function froschLoesungen(b: FroschteichBrett): FroschteichStand[] {
  const out: FroschteichStand[] = [], n = b.steine.length;
  if (b.form === "stein") {
    for (let i = 0; i < n; i++) for (let x = 0; x <= b.xMax; x++) for (let y = 0; y <= b.yMax; y++) {
      const steine = b.steine.map((p, k): Zelle => (k === i ? [x, y] : p));
      if (!b.steine.some((p) => gleich(p, [x, y])) && gleich(landungen([0, 0], steine, steine.map((_, k) => k)).at(-1)!, [0, 0])) out.push({ art: "froschteich", start: b.start!, steine, folge: [] });
    }
    return out;
  }
  const starts: Zelle[] = b.form === "folge" ? [b.start!] : Array.from({ length: (b.xMax + 1) * (b.yMax + 1) }, (_, i): Zelle => [i % (b.xMax + 1), Math.floor(i / (b.xMax + 1))]).filter((p) => !b.steine.some((s) => gleich(p, s)));
  const weiter = (start: Zelle, hier: Zelle, folge: number[]) => {
    if (folge.length === n) { if (gleich(hier, start)) out.push({ art: "froschteich", start, folge }); return; }
    for (let i = 0; i < n; i++) { if (folge.includes(i) || gleich(hier, b.steine[i])) continue; const nach = sprung(hier, b.steine[i]); if (imTeich(b, nach)) weiter(start, nach, [...folge, i]); }
  };
  for (const s of starts) weiter(s, s, []);
  return out;
}

const zelle = (p: unknown): p is Zelle => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 20);
const fehlende = (b: FroschteichBrett, s: FroschteichStand) => b.steine.flatMap((_, i) => (s.folge.includes(i) ? [] : [`Stein ${i + 1}`]));
const reihung = (t: readonly string[]): string => (t.length < 2 ? t.join("") : `${t.slice(0, -1).join(", ")} und ${t.at(-1)}`);

knobelArt("froschteich", {
  leer: (b) => ({ art: "froschteich", start: b.form === "platz" ? null : b.start!, ...(b.form === "stein" ? { steine: b.steine } : {}), folge: [] }),
  istStand: (w) => (w.start === null || zelle(w.start)) && (w.steine === undefined || (Array.isArray(w.steine) && w.steine.length <= 9 && w.steine.every(zelle))) && Array.isArray(w.folge) && w.folge.length <= 9 && w.folge.every((n) => Number.isInteger(n) && n >= 0 && n < 9),
  passt: (b, s) => {
    if (s.start && !imTeich(b, s.start)) return false;
    if (b.form === "stein") return !!s.start && !s.folge.length && s.steine?.length === b.steine.length && s.steine.every((p, i) => imTeich(b, p) && !s.steine!.slice(0, i).some((q) => gleich(p, q)));
    if (s.steine || (b.form === "folge" && (!s.start || !gleich(s.start, b.start!))) || (s.start && b.steine.some((p) => gleich(p, s.start!)))) return false;
    return s.folge.every((i, k) => i < b.steine.length && sperre(b, { ...s, folge: s.folge.slice(0, k) }, i) === null);
  },
  fehlt: (b, s) => {
    if (b.form === "stein") return null;
    if (!s.start) return "Setze zuerst den Frosch auf seinen Platz.";
    const f = fehlende(b, s);
    return !f.length ? null : f.length === b.steine.length ? "Der Frosch ist noch über keinen Stein gesprungen." : f.length > 3 ? `${f.length} Steine fehlen noch.` : `${reihung(f)} ${f.length === 1 ? "fehlt" : "fehlen"} noch.`;
  },
  brettText: (b) => `Teich mit Koordinaten von (0 | 0) bis (${b.xMax} | ${b.yMax}). Steine: ${b.steine.map((p, i) => `${i + 1} bei ${ortText(p)}`).join(", ")}.${b.start ? ` ${b.form === "folge" ? "Zuhause" : "Frosch am Anfang"}: ${ortText(b.start)}.` : ""}`,
  standText: (b, s) => {
    if (b.form === "stein") { const v = versetzt(b, s); return `Frosch bei ${ortText(s.start!)}, ${v.length ? `versetzt: ${v.map((i) => `Stein ${i + 1} nach ${ortText(s.steine![i])}`).join(", ")}` : "kein Stein versetzt"}`; }
    return s.start ? `Platz ${ortText(s.start)}, Steine ${s.folge.map((i) => i + 1).join(", ") || "noch keine"}` : "noch kein Platz";
  },
  nachbarn: (b, l) => {
    if (b.form === "stein") return versetzt(b, l).flatMap((i) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]): FroschteichStand => ({ ...l, steine: l.steine!.map((p, k): Zelle => (k === i ? [p[0] + dx, p[1] + dy] : p)) })));
    const tausch = l.folge.slice(1).map((_, i): FroschteichStand => ({ ...l, folge: l.folge.map((q, k) => (k === i ? l.folge[i + 1] : k === i + 1 ? l.folge[i] : q)) }));
    const rueck = b.form === "platz" && l.start ? [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]): FroschteichStand => ({ ...l, start: [l.start![0] + dx, l.start![1] + dy] })) : [];
    // oft liegt kein Tausch im Teich: dann ein anderer ganzer Weg oder einer, dem Steine fehlen
    return [...rueck, ...tausch, ...(b.form === "folge" ? irrweg(b) : [])];
  },
  teile: (s) => [...(s.start ? [`s${s.start.join()}`] : []), ...(s.steine ?? []).map((p, i) => `${i}:${p.join()}`), ...s.folge.map((n, i) => `f${i}:${n}`)],
  maengel: (b) => (b.steine.length >= 3 && b.steine.length <= 9 && b.steine.every((p) => imTeich(b, p)) && (b.form === "platz") === (b.start === undefined) ? [] : ["Froschteich: drei bis neun Steine im Teich, start nur bei „stein“ und „folge“"]),
});
/** ein vollständiger Weg im Teich, der nicht nach Hause führt */
function irrweg(b: FroschteichBrett): FroschteichStand[] {
  const n = b.steine.length, start = b.start!; let da: number[] | null = null;
  const weiter = (hier: Zelle, folge: number[]) => {
    if (da) return;
    if (folge.length === n) { if (!gleich(hier, start)) da = folge; return; }
    for (let i = 0; i < n; i++) { if (folge.includes(i) || gleich(hier, b.steine[i])) continue; const nach = sprung(hier, b.steine[i]); if (imTeich(b, nach)) weiter(nach, [...folge, i]); }
  };
  weiter(start, []);
  return da ? [{ art: "froschteich", start, folge: da }] : [];
}

const lies = (v: Versuch) => ({ b: v.brett as unknown as FroschteichBrett, s: v.stand as unknown as FroschteichStand });
/** Form „stein“: höchstens ein Stein versetzt */
knobelRegel("froschteich.einer", (v) => { const { b, s } = lies(v), n = versetzt(b, s).length; return n > 1 ? `Du hast ${n} Steine versetzt. Erlaubt ist nur einer.` : null; });
/** Am Ende wieder am Start */
knobelRegel("froschteich.heim", (v) => {
  const { b, s } = lies(v), weg = landungen(s.start!, steineVon(b, s), folgeVon(b, s)), ende = weg.at(-1)!;
  if (gleich(ende, s.start!)) return null;
  if (b.form === "folge") return `Er ist über alle Steine gesprungen, sitzt aber bei ${ortText(ende)} statt bei ${ortText(s.start!)}.`;
  if (b.form === "stein") return `Das Ende liegt um ${ortText([ende[0] - s.start![0], ende[1] - s.start![1]])} neben dem Start. Beides soll derselbe Punkt sein.`;
  return `Er startet bei ${ortText(s.start!)} und endet bei ${ortText(ende)}. Beides soll derselbe Punkt sein.`;
});
/** Alle Landungen liegen im Teich */
knobelRegel("froschteich.drin", (v) => { const { b, s } = lies(v), i = landungen(s.start!, steineVon(b, s), folgeVon(b, s)).findIndex((p) => !imTeich(b, p)); return i < 0 ? null : `Der Frosch ist wieder auf seinem Platz. Aber sein ${i}. Sprung führt aus dem Teich.`; });
