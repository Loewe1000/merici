// Brettart „holzgleichung“: eine Gleichung aus Hölzchen, Ziffern wie auf einer Digitaluhr. Genau ein Hölzchen wird umgelegt. Beweglich sind Ziffern,
// Plus und Minus; x, Malpunkt, Klammern und Gleichheitszeichen sind gedruckt.
import { knobelArt } from "./arten";
import { bruchText, minus, durch, rechneGenau, type Bruch } from "./bruch";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface HolzgleichungBrett { art: "holzgleichung"; /** „5x + 9 = 41“, „6 · (x − 5) = 6x + 54“ */ gleichung: string; /** diese Zahlen setzt das Brett nach „Prüfen“ für x ein */ probe: number[] }
/** zug: [von Zeichen, Strich, nach Zeichen, Strich]; leer = noch nichts umgelegt */
export interface HolzgleichungStand { art: "holzgleichung"; zug: number[] }
declare module "./typen" { interface BrettArten { holzgleichung: HolzgleichungBrett } interface StandArten { holzgleichung: HolzgleichungStand } }

/** Striche: 0 oben, 1 Mitte, 2 unten, 3 links oben, 4 links unten, 5 rechts oben, 6 rechts unten; bei Rechenzeichen 0 quer, 1 hoch */
const ZIFFERN = ["023456", "56", "01245", "01256", "1356", "01236", "012346", "056", "0123456", "012356"];
const RECHEN: Record<string, string> = { "+": "01", "−": "0" };
export interface Holzzeichen { text: string; art: "ziffer" | "rechen" | "druck"; striche: number[] }
export const strichZahl = (z: Holzzeichen): number => (z.art === "ziffer" ? 7 : z.art === "rechen" ? 2 : 0);
/** Gleichung in Zeichen, ohne Leerzeichen */
export const zeichenVon = (gleichung: string): Holzzeichen[] => [...gleichung.replace(/ /g, "")].map((t) => (/\d/.test(t) ? { text: t, art: "ziffer", striche: [...ZIFFERN[Number(t)]].map(Number) } : t in RECHEN ? { text: t, art: "rechen", striche: [...RECHEN[t]].map(Number) } : { text: t, art: "druck", striche: [] }));
/** Zeichen nach dem Umlegen; text "?" = kein lesbares Zeichen */
export function gelegteZeichen(b: Pick<HolzgleichungBrett, "gleichung">, zug: readonly number[]): Holzzeichen[] {
  const z = zeichenVon(b.gleichung);
  if (zug.length !== 4) return z;
  const [von, s, nach, t] = zug;
  z[von] = { ...z[von], striche: z[von].striche.filter((q) => q !== s) };
  z[nach] = { ...z[nach], striche: [...z[nach].striche, t].sort((p, q) => p - q) };
  for (const i of new Set([von, nach])) {
    const form = z[i].striche.join(""), ziffer = ZIFFERN.indexOf(form);
    z[i] = { ...z[i], text: z[i].art === "ziffer" ? (ziffer < 0 ? "?" : String(ziffer)) : Object.keys(RECHEN).find((r) => RECHEN[r] === form) ?? "?" };
  }
  return z;
}
export const zugErlaubt = (b: Pick<HolzgleichungBrett, "gleichung">, zug: readonly number[]): boolean => {
  if (zug.length === 0) return true;
  const z = zeichenVon(b.gleichung), [von, s, nach, t] = zug;
  return zug.length === 4 && !!z[von]?.striche.includes(s) && !!z[nach] && t >= 0 && t < strichZahl(z[nach]) && !z[nach].striche.includes(t);
};
/** „5x + 9 = 41“ aus den Zeichen; null = nicht lesbar */
export function gleichungAus(z: readonly Holzzeichen[]): string | null {
  return z.some((q) => q.text === "?") ? null : z.map((q) => q.text).join("").replace(/[+−=·]/g, " $& ");
}
/** Zahl ohne führende Null? „04“ und „0x“ gelten nicht als richtig geschrieben */
export const nullVorn = (gleichung: string): boolean => /(?<!\d)0/.test(gleichung);
export const seitenBei = (gleichung: string, x: Bruch): [Bruch, Bruch] | null => { const [l, r] = gleichung.split(" = ").map((s) => rechneGenau(s, { x })); return l && r ? [l, r] : null; };
/** Lösung der Gleichung: Zahl, "alle" oder "keine" */
export function holzLoesung(gleichung: string): Bruch | "alle" | "keine" {
  const a = seitenBei(gleichung, [0, 1])!, b = seitenBei(gleichung, [1, 1])!, bei0 = minus(a[0], a[1]), steigt = minus(minus(b[0], b[1]), bei0);
  return steigt[0] === 0 ? (bei0[0] === 0 ? "alle" : "keine") : durch([-bei0[0] || 0, bei0[1]], steigt)!;
}
/** alle Züge mit lesbarem Ergebnis */
export function holzZuege(gleichung: string): { zug: number[]; neu: string }[] {
  const z = zeichenVon(gleichung), aus: { zug: number[]; neu: string }[] = [];
  z.forEach((v, von) => v.striche.forEach((s) => z.forEach((n, nach) => {
    for (let t = 0; t < strichZahl(n); t++) { const zug = [von, s, nach, t]; if (n.striche.includes(t)) continue; const neu = gleichungAus(gelegteZeichen({ gleichung }, zug)); if (neu !== null && !nullVorn(neu)) aus.push({ zug, neu }); }
  })));
  return aus;
}
const lies = (v: Versuch) => { const b = v.brett as Brett as HolzgleichungBrett, z = gelegteZeichen(b, (v.stand as HolzgleichungStand).zug); return { z, gleichung: gleichungAus(z) }; };

knobelArt("holzgleichung", {
  leer: () => ({ art: "holzgleichung", zug: [] }),
  istStand: (w) => Array.isArray(w.zug) && (w.zug.length === 0 || w.zug.length === 4) && w.zug.every((n) => Number.isInteger(n) && n >= 0 && n < 30),
  passt: (b, s) => zugErlaubt(b, s.zug),
  fehlt: (_, s) => (s.zug.length ? null : "Du hast noch kein Hölzchen umgelegt."),
  brettText: (b) => `Aus Hölzchen gelegt: ${b.gleichung}. Ziffern wie auf einer Digitaluhr, ein Hölzchen darf umgelegt werden.`,
  standText: (b, s) => (s.zug.length ? gleichungAus(gelegteZeichen(b, s.zug)) ?? `${gelegteZeichen(b, s.zug).map((z) => z.text).join("")} (? ist kein lesbares Zeichen)` : "nichts umgelegt"),
  nachbarn: (b, l) => { const z = zeichenVon(b.gleichung); return z.flatMap((n, nach) => Array.from({ length: strichZahl(n) }, (_, t) => t).filter((t) => !n.striche.includes(t) && (nach !== l.zug[2] || t !== l.zug[3])).map((t) => ({ ...l, zug: [l.zug[0], l.zug[1], nach, t] }))); },
  teile: (s) => (s.zug.length ? [`v${s.zug[0]}.${s.zug[1]}`, `v${s.zug[0]}`, `n${s.zug[2]}.${s.zug[3]}`, `n${s.zug[2]}`] : []),
});

/** alle Zeichen lesbar */
knobelRegel("holz.lesbar", (v) => {
  const { z, gleichung } = lies(v), kaputt = z.flatMap((q, i) => (q.text === "?" ? [i] : []));
  if (gleichung === null) { const ziffer = z[kaputt[0]].art === "ziffer"; return { text: kaputt.length > 1 ? "Die markierten Zeichen kann man nicht lesen." : `Das markierte Zeichen ist ${ziffer ? "keine Ziffer" : "kein Rechenzeichen"}.`, stellen: kaputt.map((i) => [i]) }; }
  return nullVorn(gleichung) ? "Keine Zahl soll mit 0 beginnen." : null;
});
/** x ist die Lösung. Daten: x */
knobelRegel("holz.loesung", (v, d) => {
  const { gleichung } = lies(v), x = Number(d.x), s = gleichung && seitenBei(gleichung, [x, 1]);
  if (!s) return "Die Gleichung ist nicht lesbar.";
  if (minus(s[0], s[1])[0] !== 0) return `Für x = ${String(x).replace("-", "−")} ist links ${bruchText(s[0])} und rechts ${bruchText(s[1])}. Beide Seiten sollen gleich sein.`;
  return holzLoesung(gleichung) === "alle" ? `Deine Gleichung stimmt für jede Zahl. Sie soll nur für x = ${String(x).replace("-", "−")} stimmen.` : null;
});
/** für jede Zahl richtig */
knobelRegel("holz.immer", (v) => {
  const { gleichung } = lies(v), l = gleichung ? holzLoesung(gleichung) : "keine";
  return l === "alle" ? null : l === "keine" ? "Das stimmt für keine Zahl. Es soll für jede Zahl stimmen." : `Das stimmt nur für x = ${bruchText(l)}. Es soll für jede Zahl stimmen.`;
});
