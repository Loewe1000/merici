// Brettart „wurzelturm“: geschachtelte Wurzeln mit leeren Plätzen, √(□ + √(□ + √□)). Karten einsetzen, bis alles zu einer ganzen Zahl zusammenfällt.
// Gerechnet wird von innen: Eine Wurzel, die keine ganze Zahl ist, lässt sich weiter außen nicht mehr retten.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface WurzelturmBrett {
  art: "wurzelturm";
  karten: number[];
  /** Zeichen zwischen den Plätzen, von außen nach innen (ein Platz mehr als Zeichen) */
  zeichen: ("+" | "·")[];
  tuerme: 1 | 2;
  /** Wert jeder Wurzel sofort zeigen, sonst erst nach „Prüfen“ */
  laufend?: true;
}
/** Karte je Platz, Turm für Turm von außen nach innen */
export interface WurzelturmStand { art: "wurzelturm"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { wurzelturm: WurzelturmBrett }
  interface StandArten { wurzelturm: WurzelturmStand }
}

/** eine Wurzel: ihr Platz im Turm (0 = außen), was darunter steht und ihr Wert; null = keine ganze Zahl */
export interface Wurzel { platz: number; karte: number; innen: number | null; unter: number; wert: number | null }
/** Zahlen eines Turms von außen nach innen → Wurzeln von innen nach außen, bis eine keine ganze Zahl ist oder eine Karte fehlt */
export function falle(zeichen: readonly string[], zahlen: readonly (number | null)[]): Wurzel[] {
  const out: Wurzel[] = [];
  let innen: number | null = null;
  for (let platz = zahlen.length - 1; platz >= 0; platz--) {
    const karte = zahlen[platz];
    if (karte === null) break;
    const unter: number = innen === null ? karte : zeichen[platz] === "+" ? karte + innen : karte * innen, w = Math.round(Math.sqrt(unter)), wert = w * w === unter ? w : null;
    out.push({ platz, karte, innen, unter, wert });
    if (wert === null) break;
    innen = wert;
  }
  return out;
}
export const turmZahlen = (brett: WurzelturmBrett, stand: WurzelturmStand, turm: number): (number | null)[] => { const n = brett.zeichen.length + 1; return stand.plaetze.slice(turm * n, (turm + 1) * n).map((k) => (k === null ? null : brett.karten[k])); };
/** Wert des ganzen Turms; null = keine ganze Zahl oder unfertig */
export const turmWert = (zeichen: readonly string[], zahlen: readonly (number | null)[]): number | null => { const f = falle(zeichen, zahlen); return f.length === zahlen.length ? f[f.length - 1].wert : null; };
/** √(4 + √(18 + √49)), leere Plätze als „_“ */
export const turmText = (zeichen: readonly string[], zahlen: readonly (number | null)[]): string => zahlen.reduceRight<string>((innen, z, i) => (innen ? `√(${z ?? "_"} ${zeichen[i]} ${innen})` : `√${z ?? "_"}`), "");

const plaetzeVon = (b: WurzelturmBrett): number => b.tuerme * (b.zeichen.length + 1);
knobelArt("wurzelturm", {
  leer: (b) => ({ art: "wurzelturm", plaetze: Array.from({ length: plaetzeVon(b) }, () => null) }),
  istStand: (w) => Array.isArray(w.plaetze) && w.plaetze.length <= 12 && w.plaetze.every((k) => k === null || (Number.isInteger(k) && (k as number) >= 0 && (k as number) < 20)),
  passt: (b, s) => { const da = s.plaetze.filter((k) => k !== null); return s.plaetze.length === plaetzeVon(b) && da.every((k) => k < b.karten.length) && new Set(da).size === da.length; },
  fehlt: (_, s) => { const n = s.plaetze.filter((k) => k === null).length; return !n ? null : n === 1 ? "Es ist noch 1 Platz frei." : `Es sind noch ${n} Plätze frei.`; },
  brettText: (b) => `${b.tuerme === 2 ? "Zwei Türme, jeder" : "Turm"} ${turmText(b.zeichen, Array.from({ length: b.zeichen.length + 1 }, () => null))}, Karten ${b.karten.join(", ")}`,
  standText: (b, s) => Array.from({ length: b.tuerme }, (_, t) => turmText(b.zeichen, turmZahlen(b, s, t))).join(" und "),
  nachbarn: (b, l) => l.plaetze.flatMap((k, i) => [
    ...l.plaetze.flatMap((q, j) => (j > i ? [{ ...l, plaetze: l.plaetze.map((x, m) => (m === i ? q : m === j ? k : x)) }] : [])),
    ...b.karten.flatMap((_, neu) => (l.plaetze.includes(neu) ? [] : [{ ...l, plaetze: l.plaetze.map((x, m) => (m === i ? neu : x)) }])),
  ]),
  teile: (s) => s.plaetze.flatMap((k, i) => (k === null ? [] : [`${i}:${k}`])),
  verraet: (b, l, tipp) => { const da: string[] = tipp.match(/\d+/g) ?? []; return l.plaetze.every((k) => da.includes(String(b.karten[k!]))); },
  maengel: (b) => (new Set(b.karten).size === b.karten.length ? [] : ["Wurzelturm: Eine Karte kommt doppelt vor."]),
});

const turm = (v: Versuch): [WurzelturmBrett, WurzelturmStand] => [v.brett as WurzelturmBrett, v.stand as WurzelturmStand];
/** Wert des (oberen) Turms; null = keine ganze Zahl */
knobelMessung("wurzelturm.wert", (v) => { const [b, s] = turm(v); return turmWert(b.zeichen, turmZahlen(b, s, 0)); });
/** Jede Wurzel ist eine ganze Zahl. Die Meldung nennt die erste von innen, die stehen bleibt; stellen = [Turm, Platz] */
knobelRegel("wurzelturm.ganz", (v) => {
  const [b, s] = turm(v);
  for (let t = 0; t < b.tuerme; t++) {
    const letzte = falle(b.zeichen, turmZahlen(b, s, t)).at(-1);
    if (!letzte || letzte.wert !== null) continue;
    const { karte, innen, unter, platz } = letzte;
    return { text: innen === null ? `√${unter} ist keine ganze Zahl.` : `${karte} ${b.zeichen[platz]} ${innen} ergibt ${unter}, und √${unter} ist keine ganze Zahl.`, stellen: [[t, platz]] };
  }
  return null;
});
/** Beide Türme ergeben dieselbe Zahl */
knobelRegel("wurzelturm.gleich", (v) => {
  const [b, s] = turm(v), [oben, unten] = [0, 1].map((t) => turmWert(b.zeichen, turmZahlen(b, s, t)));
  return oben === unten ? null : `Der obere Turm ergibt ${oben}, der untere ${unten}. Beide sollen gleich sein.`;
});
