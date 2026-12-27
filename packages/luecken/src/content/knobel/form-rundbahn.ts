// Form „rundbahn“ des Zahlenbretts: Läufer starten zusammen auf einer runden Bahn. Je Läufer ein Feld „Runden in einer Stunde“; gesucht ist, an wie
// vielen Stellen sich je zwei treffen (der Start zählt mit). Gelaufen wird erst nach „Prüfen“.
import { knobelForm } from "./arten";
import { knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface LaufPaar { /** Nummern der Läufer */ a: number; b: number; /** laufen die zwei gegeneinander? */ gegen?: true; /** gesuchte Zahl der Stellen */ soll: number; /** in welchem Lauf (0 oder 1) */ lauf?: 1 }
export interface RundbahnAngabe { paare: LaufPaar[]; /** dieser Läufer läuft andersherum: laeufe[Lauf] = Nummer oder null */ gegen: (number | null)[] }
declare module "./typen" {
  interface ZahlenFormen { rundbahn: true }
  interface ZahlenBrett { rundbahn?: RundbahnAngabe }
}

export const ggt = (a: number, b: number): number => { while (b) [a, b] = [b, a % b]; return a; };
export const LAEUFER = ["Rot", "Blau", "Grün"] as const;
export const rundenVon = (stand: Stand): number[] => (stand.art === "zahlen" ? stand.texte.map(Number) : []);
export interface Treffen { /** Stelle auf der Bahn, 0 bis 1 ab dem Start im Uhrzeigersinn */ wo: number; /** erste Begegnung dort, 0 bis 1 der Stunde */ wann: number }
/** alle Stellen, an denen sich zwei treffen; null = immer nebeneinander. gegenA: a läuft andersherum */
export function treffen(ra: number, rb: number, gegen: boolean, aRueckwaerts = false): Treffen[] | null {
  const d = gegen ? ra + rb : Math.abs(ra - rb);
  if (!d) return null;
  // Begegnung k zur Zeit k/d: a hat dann ra·k/d Runden, gezählt in d-tel Runden
  const orte = new Map<number, number>();
  for (let k = 0; k < d; k++) { const ort = (ra * k) % d; if (!orte.has(ort)) orte.set(ort, k / d); }
  return [...orte].map(([ort, wann]) => ({ wo: aRueckwaerts ? (1 - ort / d) % 1 : ort / d, wann }));
}
export const stellenZahl = (ra: number, rb: number, gegen: boolean): number | null => { const d = gegen ? ra + rb : Math.abs(ra - rb); return d ? d / ggt(ra, rb) : null; };
/** was bei jedem Paar herauskommt; null = immer nebeneinander */
export const paarZahlen = (brett: ZahlenBrett, stand: Stand): (number | null)[] => { const r = rundenVon(stand); return brett.rundbahn!.paare.map((p) => stellenZahl(r[p.a], r[p.b], !!p.gegen)); };
const an = (n: number) => `an ${n} ${n === 1 ? "Stelle" : "Stellen"}`;

knobelForm("zahlen", "rundbahn", {
  brettText: (brett) => { const b = brett.rundbahn!; return `Rundbahn, je Läufer die Runden in einer Stunde einstellen: ${brett.felder.map((f) => f.titel).join(", ")}. Gesucht: ${b.paare.map((p) => `${LAEUFER[p.a]} und ${LAEUFER[p.b]} ${p.gegen ? "gegeneinander" : "in dieselbe Richtung"} ${an(p.soll)}`).join("; ")}.`; },
  standText: (brett, s) => brett.felder.map((f, i) => `${f.titel} ${s.texte[i]} ${s.texte[i] === "1" ? "Runde" : "Runden"}`).join(", "),
  maengel: (brett) => (brett.rundbahn && brett.felder.every((f, i) => f.stell === "stufen" && f.von === 1 && brett.start?.[i] === "1") && brett.rundbahn.paare.every((p) => p.b < brett.felder.length && p.a < p.b) ? [] : ["Rundbahn: je Läufer ein Feld mit Stufen von 1 an, Anfang überall 1"]),
});

/** Jedes Paar trifft sich an genau so vielen Stellen; stellen = [[Paar]] */
knobelRegel("rundbahn.stellen", (v) => {
  const brett = v.brett as ZahlenBrett, { paare, gegen } = brett.rundbahn!, zahlen = paarZahlen(brett, v.stand), i = paare.findIndex((p, k) => zahlen[k] !== p.soll);
  if (i < 0) return null;
  const p = paare[i], n = zahlen[i], zwei = `${LAEUFER[p.a]} und ${LAEUFER[p.b]}`, doppelt = gegen.length > 1, soll = p.soll === 1 ? "gesucht ist 1" : `gesucht sind ${p.soll}`;
  const text = n === null ? `${doppelt ? "In dieselbe Richtung laufen sie" : `${zwei} laufen`} immer nebeneinander. ${p.soll === 1 ? "Gesucht ist 1 Stelle" : `Gesucht sind ${p.soll} Stellen`}.`
    : doppelt ? `${p.gegen ? "Gegeneinander" : "In dieselbe Richtung"} treffen sie sich ${an(n)}, ${soll}.` : `${zwei} treffen sich ${an(n)}, ${soll}.`;
  return { text, stellen: [[i]] };
});
