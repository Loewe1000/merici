// Brettart „farbdreieck“: Töpfe mit Rot, Gelb und Blau, gemischt wird immer aus zwei Töpfen zu gleichen Teilen. Im Dreieck liegt die Mischung genau in der
// Mitte zwischen beiden. Ein Ton ist ein Text aus drei Anteilen in Vierundsechzigsteln, z. B. "16-0-48", und benennt den Topf zugleich.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export interface FarbdreieckBrett { art: "farbdreieck"; /** Töpfe am Anfang */ toepfe: string[]; ziele: string[]; /** so oft darf gemischt werden */ mischungen: number }
export interface FarbdreieckStand { art: "farbdreieck"; paare: [string, string][] }
declare module "./typen" {
  interface BrettArten { farbdreieck: FarbdreieckBrett }
  interface StandArten { farbdreieck: FarbdreieckStand }
}

export const GRUNDFARBEN = ["Rot", "Gelb", "Blau"] as const;
export const anteile = (ton: string): number[] => ton.split("-").map(Number);
export const mitte = (a: string, b: string): string => { const q = anteile(b); return anteile(a).map((n, i) => (n + q[i]) / 2).join("-"); };
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
/** gekürzte Teile: [1, 0, 3] */
export const rezept = (ton: string): number[] => { const t = anteile(ton), g = t.reduce(ggt, 0) || 1; return t.map((n) => n / g); };
/** „1 Rot, 3 Blau“, eine Grundfarbe allein nur „Rot“ */
export const rezeptText = (ton: string): string => { const r = rezept(ton), da = r.filter((n) => n > 0).length; return r.flatMap((n, i) => (n ? [da === 1 ? GRUNDFARBEN[i] : `${n} ${GRUNDFARBEN[i]}`] : [])).join(", "); };
export const gemischt = (s: FarbdreieckStand): string[] => s.paare.map(([a, b]) => mitte(a, b));
export const fehlende = (b: FarbdreieckBrett, s: FarbdreieckStand): string[] => { const da = gemischt(s); return b.ziele.filter((z) => !da.includes(z)); };

const TON = /^\d{1,2}-\d{1,2}-\d{1,2}$/, klammer = (ton: string) => { const t = rezeptText(ton); return t.includes(" ") ? `(${t})` : t; };
const zeile = ([a, b]: readonly [string, string]) => `${klammer(a)} mit ${klammer(b)}`;

knobelArt("farbdreieck", {
  leer: () => ({ art: "farbdreieck", paare: [] }),
  istStand: (w) => Array.isArray(w.paare) && w.paare.length <= 8 && w.paare.every((p) => Array.isArray(p) && p.length === 2 && p.every((t) => typeof t === "string" && TON.test(t))),
  passt: (b, s) => {
    const da = [...b.toepfe];
    return s.paare.length <= b.mischungen && s.paare.every(([p, q]) => { const neu = da.includes(p) && da.includes(q) ? mitte(p, q) : ""; if (!neu || da.includes(neu)) return false; da.push(neu); return true; });
  },
  fehlt: (b, s) => { const n = b.mischungen - s.paare.length; return !n || !fehlende(b, s).length ? null : n === 1 ? "Eine Mischung hast du noch." : `Du hast noch ${n} Mischungen.`; },
  brettText: (b) => `Töpfe: ${b.toepfe.map(rezeptText).join("; ")}. Bestellt: ${b.ziele.map(rezeptText).join("; ")}. Erlaubt sind ${b.mischungen} Mischungen aus je zwei Töpfen zu gleichen Teilen.`,
  standText: (_, s) => s.paare.map(zeile).join("; ") || "nichts gemischt",
  nachbarn: (b, l) => { const da = [...b.toepfe, ...gemischt(l).slice(0, -1)], vorn = l.paare.slice(0, -1); return b.toepfe.slice(1).flatMap((t) => (da.includes(mitte(b.toepfe[0], t)) ? [] : [{ art: "farbdreieck" as const, paare: [...vorn, [b.toepfe[0], t] as [string, string]] }])); },
  // gleiche Töne, egal in welcher Reihenfolge
  teile: gemischt,
});

/** Alle bestellten Töne sind dabei */
knobelRegel("farbdreieck.ziel", (v) => {
  const b = v.brett as Brett as FarbdreieckBrett, n = fehlende(b, v.stand as FarbdreieckStand).length, von = b.ziele.length;
  if (!n) return null;
  return `${von === 1 ? "Der bestellte Farbton ist noch nicht dabei." : n === von ? "Von den bestellten Farbtönen ist noch keiner dabei." : "Einer der bestellten Farbtöne fehlt noch."} Alle Mischungen sind verbraucht.`;
});
