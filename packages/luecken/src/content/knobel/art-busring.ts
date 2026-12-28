// Brettart „busring“: der Fahrplan einer Stunde als Uhrring mit 12 Plätzen im Abstand von 5 Minuten. Rot und Blau fahren gleich oft. Zuerst kommt der
// Bus, in dessen Lücke man gerät: Es zählen die Minuten vor jedem Bus. Mit zweiter Haltestelle kommen beide Farben dort verschieden spät an.
import { knobelArt } from "./arten";
import { bruch } from "./bruch";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface BusringBrett {
  art: "busring";
  /** Abfahrten je Farbe in einer Stunde */
  je: number;
  /** 12 Plätze ab Minute 0: „.“ frei, r oder b fest, x gesperrt */
  fest: string;
  /** Anteil der Minuten, in denen Rot zuerst kommt, als [Zähler, Nenner]; mit fahrt gilt derselbe Anteil an der zweiten Haltestelle für Blau */
  anteil: [number, number];
  /** mittlere Wartezeit in Minuten höchstens */
  warten?: number;
  /** Fahrzeit bis zur zweiten Haltestelle in Plätzen zu 5 Minuten: [Rot, Blau] */
  fahrt?: [number, number];
}
export interface BusringStand { art: "busring"; /** 12 Plätze: „.“, r oder b */ plan: string }
declare module "./typen" { interface BrettArten { busring: BusringBrett } interface StandArten { busring: BusringStand } }

const FARBE = { r: "Rot", b: "Blau" } as const;
export type Linie = keyof typeof FARBE;
export const linieName = (l: Linie): string => FARBE[l];
export const minute = (i: number): string => String(i * 5).padStart(2, "0");
export const zahlVon = (plan: string, l: string): number => [...plan].filter((z) => z === l).length;
/** je Platz die Farbe des nächsten Busses für die 5 Minuten davor; leerer Plan: „.“ */
export function naechster(plan: string): string { const n = plan.length; return [...plan].map((_, i) => { for (let k = 0; k < n; k++) if ("rb".includes(plan[(i + k) % n])) return plan[(i + k) % n]; return "."; }).join(""); }
/** Lücken in Plätzen vor den Bussen einer Farbe, der Reihe nach; ohne Farbe: alle */
export const luecken = (plan: string, l?: Linie): number[] => [...plan].flatMap((z, i) => { if (z === "." || (l && z !== l)) return []; let k = 1; while (plan[(i - k + 12) % 12] === ".") k++; return [k]; });
/** mittlere Wartezeit in Minuten */
export const wartezeit = (plan: string): number => (luecken(plan).reduce((s, l) => s + l * l, 0) * 25) / 120;
/** Plan an der zweiten Haltestelle; „2“ = dort stehen zwei Busse zugleich */
export function schulplan(plan: string, [r, b]: [number, number]): string {
  const neu = Array.from({ length: 12 }, () => ".");
  [...plan].forEach((z, i) => { if (z === ".") return; const j = (i + (z === "r" ? r : b)) % 12; neu[j] = neu[j] === "." ? z : "2"; });
  return neu.join("");
}
export const anteilText = (plan: string, l: Linie): string => { const [z, n] = bruch(zahlVon(naechster(plan), l), 12); return n === 1 ? `${z}` : `${z}/${n}`; };
const reicht = (plan: string, l: Linie, [z, n]: [number, number]) => zahlVon(naechster(plan), l) * n >= 12 * z;
/** was am Plan nicht stimmt, wenn alle Busse gesetzt sind */
const klappt = (b: BusringBrett, plan: string): boolean => {
  if (!reicht(plan, "r", b.anteil) || (b.warten !== undefined && wartezeit(plan) > b.warten)) return false;
  if (!b.fahrt) return true;
  const s = schulplan(plan, b.fahrt);
  return !s.includes("2") && reicht(s, "b", b.anteil);
};
/** alle Fahrpläne, die passen */
export function busringLoesungen(b: BusringBrett): string[] {
  const out: string[] = [], geh = (i: number, plan: string, r: number, bl: number) => {
    if (r > b.je || bl > b.je || (12 - i) < 2 * b.je - r - bl) return;
    if (i === 12) { if (klappt(b, plan)) out.push(plan); return; }
    const f = b.fest[i];
    if (f !== ".") { geh(i + 1, plan + (f === "x" ? "." : f), r + (f === "r" ? 1 : 0), bl + (f === "b" ? 1 : 0)); return; }
    geh(i + 1, `${plan}.`, r, bl); geh(i + 1, `${plan}r`, r + 1, bl); geh(i + 1, `${plan}b`, r, bl + 1);
  };
  geh(0, "", 0, 0);
  return out;
}
export const minutenVon = (plan: string, l: string): string[] => [...plan].flatMap((z, i) => (z === l ? [minute(i)] : []));

const von = (v: Versuch): [BusringBrett, string] => [v.brett as Brett as BusringBrett, (v.stand as BusringStand).plan];
const leer = (b: BusringBrett) => b.fest.replaceAll("x", ".");
const bruchText = ([z, n]: [number, number]) => `${z}/${n}`;
knobelArt("busring", {
  leer: (b) => ({ art: "busring", plan: leer(b) }),
  istStand: (w) => typeof w.plan === "string" && /^[.rb]{12}$/.test(w.plan),
  passt: (b, s) => s.plan.length === 12 && [...s.plan].every((z, i) => b.fest[i] === "." || z === leer(b)[i]) && zahlVon(s.plan, "r") <= b.je && zahlVon(s.plan, "b") <= b.je,
  fehlt: (b, s) => {
    for (const l of ["r", "b"] as const) { const n = zahlVon(s.plan, l); if (n !== b.je) return `${FARBE[l]} hat ${n === 1 ? "eine Abfahrt" : `${n || "keine"} Abfahrten`}, es sollen ${b.je} sein.`; }
    const i = b.fahrt ? schulplan(s.plan, b.fahrt).indexOf("2") : -1;
    return i < 0 ? null : `An der Schule stehen zur Minute ${minute(i)} zwei Busse zugleich.`;
  },
  brettText: (b) => `Uhrring mit 12 Plätzen im Abstand von 5 Minuten, je ${b.je} Abfahrten für Rot und Blau.${(["r", "b"] as const).map((l) => (b.fest.includes(l) ? ` ${FARBE[l]} fest zur Minute ${minutenVon(b.fest, l).join(", ")}.` : "")).join("")}${b.fest.includes("x") ? ` Gesperrt: Minute ${minutenVon(b.fest, "x").join(", ")}.` : ""} Verlangt: Rot zuerst mit mindestens ${bruchText(b.anteil)}${b.warten === undefined ? "" : `, mittlere Wartezeit höchstens ${String(b.warten).replace(".", ",")} Minuten`}${b.fahrt ? `, an der Schule Blau zuerst mit mindestens ${bruchText(b.anteil)}. Fahrzeit bis dorthin: Rot ${b.fahrt[0] * 5}, Blau ${b.fahrt[1] * 5} Minuten` : ""}.`,
  standText: (_, s) => `Rot: ${minutenVon(s.plan, "r").join(", ") || "nichts"}; Blau: ${minutenVon(s.plan, "b").join(", ") || "nichts"}`,
  nachbarn: (b, l) => [...l.plan].flatMap((z, i) => (z === "." || b.fest[i] !== "." ? [] : [...l.plan].flatMap((y, j) => { if (y !== "." || b.fest[j] !== ".") return []; const p = [...l.plan]; p[i] = "."; p[j] = z; return [{ ...l, plan: p.join("") }]; }))),
  teile: (s) => [...s.plan].flatMap((z, i) => (z === "." ? [] : [`${z}${i}`])),
  verraet: (b, l, tipp) => [...l.plan].every((z, i) => z === "." || b.fest[i] !== "." || new RegExp(`\\b${minute(i)}\\b`).test(tipp)),
  maengel: (b) => (!/^[.rbx]{12}$/.test(b.fest) ? ["Busring: Der Fahrplan braucht 12 Plätze."] : []),
});
/** Rot (und an der zweiten Haltestelle Blau) kommt oft genug zuerst, und die Wartezeit ist kurz genug; stellen = [[0]] Markt oder [[1]] Schule */
knobelRegel("busring.passt", (v) => {
  const [b, plan] = von(v), soll = bruchText(b.anteil), w = wartezeit(plan);
  if (!reicht(plan, "r", b.anteil)) return { text: `${b.fahrt ? "Am Markt kommt Rot" : "Rot kommt"} mit ${anteilText(plan, "r")} zuerst, gesucht sind mindestens ${soll}.`, stellen: [[0]] };
  if (b.warten !== undefined && w > b.warten) return `Die mittlere Wartezeit ist ${w.toFixed(2).replace(/0$/, "").replace(".", ",")} Minuten, sie soll höchstens ${String(b.warten).replace(".", ",")} sein.`;
  if (b.fahrt) { const s = schulplan(plan, b.fahrt); if (!reicht(s, "b", b.anteil)) return { text: `An der Schule kommt Blau mit ${anteilText(s, "b")} zuerst, gesucht sind mindestens ${soll}.`, stellen: [[1]] }; }
  return null;
});
