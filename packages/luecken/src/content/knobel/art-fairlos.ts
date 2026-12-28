// Brettart „fairlos“: aus unzuverlässigen Münzen oder Rädern ein gerechtes Los machen. Jedes Ergebnis bekommt eine Person oder bleibt frei (dann wird
// neu geworfen). Niemand kennt die Wahrscheinlichkeiten, also muss es für alle stimmen: gleich wahrscheinliche Ergebnisse werden für sich geteilt.
import { knobelArt } from "./arten";
import { kleineZahlen } from "./deckung";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface FairlosBrett {
  art: "fairlos";
  /** muenze: eine Münze; zwei: erst blaue, dann rote Würfe; raeder: zwei Räder mit je 4 Feldern, eines ist fair; eine: mehrere Münzen, genau eine ist fair */
  quelle: "muenze" | "zwei" | "raeder" | "eine";
  /** Würfe bzw. Münzen */
  wuerfe?: number;
  /** so viele der Würfe sind blau */
  blau?: number;
  namen: string[];
  /** Verhältnis der Chancen; fehlt: alle gleich */
  anteile?: number[];
  /** so viele Ergebnisse dürfen frei bleiben */
  frei: number;
  /** je Ergebnis „.“ = offen oder die Nummer der Person ab 1; Reihenfolge KKK, KKZ, KZK … bzw. A1, A2 … D4 */
  fest: string;
}
/** je Ergebnis 0 = frei, sonst die Nummer der Person ab 1 */
export interface FairlosStand { art: "fairlos"; wem: number[] }
declare module "./typen" { interface BrettArten { fairlos: FairlosBrett } interface StandArten { fairlos: FairlosStand } }

/** Kopf-Muster eines Ergebnisses: true = Kopf */
const seiten = (b: FairlosBrett, i: number): boolean[] => Array.from({ length: b.wuerfe! }, (_, k) => !((i >> (b.wuerfe! - 1 - k)) & 1));
export const ergebnisName = (b: FairlosBrett, i: number): string => (b.quelle === "raeder" ? `${"ABCD"[i >> 2]}${(i & 3) + 1}` : seiten(b, i).map((k, j) => `${b.quelle === "zwei" && j === b.blau ? " " : ""}${k ? "K" : "Z"}`).join(""));
/** Ergebnisse, die bei jeder Verbeulung gleich wahrscheinlich sind (muenze, zwei) bzw. übrig bleiben, wenn alles außer der fairen Quelle festsitzt */
export function gruppen(b: FairlosBrett): number[][] {
  const alle = [...b.fest].map((_, i) => i);
  if (b.quelle === "raeder") return [0, 1, 2, 3].flatMap((k) => [alle.filter((i) => (i & 3) === k), alle.filter((i) => i >> 2 === k)]);
  if (b.quelle === "eine") return Array.from({ length: b.wuerfe! }, (_, m) => 1 << (b.wuerfe! - 1 - m)).flatMap((bit) => alle.filter((i) => !(i & bit)).map((i) => [i, i | bit]));
  const nach = new Map<string, number[]>();
  for (const i of alle) { const s = seiten(b, i), g = b.quelle === "zwei" ? b.blau! : s.length, n = (x: boolean[]) => x.filter(Boolean).length, k = `${n(s.slice(0, g))}.${n(s.slice(g))}`; nach.set(k, [...(nach.get(k) ?? []), i]); }
  return [...nach.values()];
}
const anteile = (b: FairlosBrett): number[] => b.anteile ?? b.namen.map(() => 1);
const zaehle = (wem: readonly number[], in_: readonly number[], p: number): number => in_.filter((i) => wem[i] === p + 1).length;
const gerecht = (b: FairlosBrett, wem: readonly number[], g: readonly number[]): boolean => { const a = anteile(b), z = b.namen.map((_, p) => zaehle(wem, g, p)); return z.every((x, p) => x * a[0] === z[0] * a[p]); };
export const freie = (wem: readonly number[]): number => wem.filter((x) => !x).length;
/** alle Verteilungen, die gerecht sind und nicht zu viel frei lassen */
export function fairlosLoesungen(b: FairlosBrett): number[][] {
  const g = gruppen(b), n = b.fest.length, out: number[][] = [], wem = Array.from({ length: n }, () => -1), a = anteile(b), summe = a.reduce((x, y) => x + y, 0), je = [...b.fest].map((_, i) => g.filter((x) => x.includes(i)));
  // kann eine angefangene Gruppe noch gerecht werden?
  const geht = (x: number[]) => { const offen = x.filter((i) => wem[i] < 0).length, z = a.map((_, p) => zaehle(wem, x, p)), k = Math.max(...z.map((q, p) => Math.ceil(q / a[p]))); return k * summe - z.reduce((s, q) => s + q, 0) <= offen; };
  const geh = (i: number, frei: number) => {
    if (frei > b.frei) return;
    if (i === n) { if (g.every((x) => gerecht(b, wem, x))) out.push([...wem]); return; }
    for (const w of b.fest[i] !== "." ? [Number(b.fest[i])] : [...b.namen.map((_, p) => p + 1), 0]) { wem[i] = w; if (je[i].every(geht)) geh(i + 1, frei + (w ? 0 : 1)); }
    wem[i] = -1;
  };
  geh(0, 0);
  return out;
}

/** eine Lage der Quellen: so wahrscheinlich ist dann jedes Ergebnis; nur = nur diese kommen überhaupt vor */
export interface LosLage { text: string; satz: string; gewicht: number[]; nur?: number[] }
const pz = (p: number) => Math.round(p * 100);
function lageVon(b: FairlosBrett, p: number, q = p): LosLage {
  const g = b.quelle === "zwei" ? b.blau! : b.wuerfe!;
  return { text: b.quelle === "zwei" ? `Blau ${pz(p)} % Kopf, Rot ${pz(q)} % Kopf` : `Münze mit ${pz(p)} % Kopf`, satz: b.quelle === "zwei" ? `Bei Blau ${pz(p)} % und Rot ${pz(q)} % Kopf` : `Bei ${pz(p)} % Kopf`, gewicht: [...b.fest].map((_, i) => seiten(b, i).reduce((x, k, j) => x * (j < g ? (k ? p : 1 - p) : k ? q : 1 - q), 1)) };
}
const WERTE = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95], ORDNUNG = ["erste", "zweite", "dritte", "vierte"];
/** Lagen, die der Ablauf zeigt */
export function losLagen(b: FairlosBrett): LosLage[] {
  if (b.quelle === "muenze") return Array.from({ length: 19 }, (_, i) => lageVon(b, 0.05 + i * 0.05));
  if (b.quelle === "zwei") return [...WERTE.map((p) => lageVon(b, p, 0.2)), ...WERTE.map((q) => lageVon(b, 0.95, q)).slice(1), ...WERTE.map((p) => lageVon(b, p, 0.95)).reverse().slice(1)];
  return gruppen(b).filter((x) => b.quelle === "raeder" || x[0] === 0 || x[1] === b.fest.length - 1).map((x) => festLage(b, x));
}
function festLage(b: FairlosBrett, x: number[]): LosLage {
  const gewicht = [...b.fest].map((_, i) => (x.includes(i) ? 1 / x.length : 0));
  if (b.quelle === "raeder") { const spalte = x[1] - x[0] > 1, was = spalte ? `Rad 2 bleibt auf ${(x[0] & 3) + 1} stehen` : `Rad 1 bleibt auf ${"ABCD"[x[0] >> 2]} stehen`; return { text: `${was}, Rad ${spalte ? 1 : 2} ist fair`, satz: `Bleibt Rad ${spalte ? 2 : 1} immer auf ${spalte ? (x[0] & 3) + 1 : "ABCD"[x[0] >> 2]} stehen,`, gewicht, nur: x }; }
  const m = b.wuerfe! - 1 - Math.log2(x[1] ^ x[0]), rest = seiten(b, x[0]).flatMap((k, j) => (j === m ? [] : [`${j + 1}.: ${k ? "Kopf" : "Zahl"}`]));
  return { text: `Nur die ${ORDNUNG[m]} ist fair, fest: ${rest.join(", ")}`, satz: `Ist nur die ${ORDNUNG[m]} Münze fair,`, gewicht, nur: x };
}
/** Chance je Person, wenn bei freien Ergebnissen neu geworfen wird */
export function chancen(b: FairlosBrett, wem: readonly number[], l: LosLage): number[] { const c = b.namen.map((_, p) => l.gewicht.reduce((s, g, i) => s + (wem[i] === p + 1 ? g : 0), 0)), s = c.reduce((x, y) => x + y, 0); return c.map((x) => (s ? x / s : 0)); }
/** Lage mit dem größten Unterschied zum verlangten Verhältnis; null = überall gerecht */
export function schlimmste(b: FairlosBrett, wem: readonly number[]): LosLage | null {
  if (gruppen(b).every((g) => gerecht(b, wem, g))) return null;
  const a = anteile(b), summe = a.reduce((x, y) => x + y, 0), P = Array.from({ length: 10 }, (_, i) => 0.05 + i * 0.1), alle = b.quelle === "muenze" ? losLagen(b) : b.quelle === "zwei" ? P.flatMap((p) => P.map((q) => lageVon(b, p, q))) : gruppen(b).map((x) => festLage(b, x));
  let beste = alle[0], weit = -1;
  for (const l of alle) { const d = Math.max(...chancen(b, wem, l).map((c, p) => Math.abs(c - a[p] / summe))); if (d > weit + 1e-9) { weit = d; beste = l; } }
  return beste;
}

const von = (v: Versuch): [FairlosBrett, number[]] => [v.brett as Brett as FairlosBrett, (v.stand as FairlosStand).wem], leer = (b: FairlosBrett) => [...b.fest].map((z) => (z === "." ? 0 : Number(z)));
const verteilt = (b: FairlosBrett, wem: readonly number[]) => [...b.namen.map((n, p) => `${n}: ${wem.flatMap((w, i) => (w === p + 1 ? [ergebnisName(b, i)] : [])).join(", ") || "nichts"}`)].join("; ");
knobelArt("fairlos", {
  leer: (b) => ({ art: "fairlos", wem: leer(b) }),
  istStand: (w) => kleineZahlen(w.wem, 4, 16),
  passt: (b, s) => s.wem.length === b.fest.length && s.wem.every((w, i) => w <= b.namen.length && (b.fest[i] === "." || w === Number(b.fest[i]))),
  fehlt: (b, s) => { const n = freie(s.wem); return n <= b.frei ? null : b.frei ? `Es sind ${n} Ergebnisse frei, höchstens ${b.frei} dürfen es sein.` : n === 1 ? "Ein Ergebnis gehört noch niemandem." : `${n} Ergebnisse gehören noch niemandem.`; },
  brettText: (b) => `${{ muenze: `Eine verbeulte Münze, ${b.wuerfe} Würfe`, zwei: `Erst ${b.blau} Würfe mit einer blauen, dann ${b.wuerfe! - (b.blau ?? 0)} mit einer roten Münze, beide verschieden verbeult`, raeder: "Zwei Räder (Rad 1: A bis D, Rad 2: 1 bis 4), eines ist fair", eine: `${b.wuerfe} Münzen, genau eine ist fair` }[b.quelle]}. Ergebnisse verteilen an ${b.namen.join(", ")}${b.anteile ? ` im Verhältnis ${b.anteile.join(" : ")}` : " mit gleichen Chancen"}, frei bleiben höchstens ${b.frei}. Fest: ${verteilt(b, leer(b))}.`,
  standText: (b, s) => verteilt(b, s.wem),
  nachbarn: (b, l) => l.wem.flatMap((w, i) => (b.fest[i] !== "." || !w ? [] : b.namen.flatMap((_, p) => (p + 1 === w ? [] : [{ ...l, wem: l.wem.map((x, k) => (k === i ? p + 1 : x)) }])))),
  teile: (s) => s.wem.map((w, i) => `${i}:${w}`),
  maengel: (b) => (b.fest.length !== (b.quelle === "raeder" ? 16 : 2 ** b.wuerfe!) ? ["Fairlos: Jedes Ergebnis braucht ein Zeichen in fest."] : []),
});
/** gerecht, egal wie die Quellen verbeult sind */
knobelRegel("fairlos.gerecht", (v) => {
  const [b, wem] = von(v), l = schlimmste(b, wem);
  if (!l) return null;
  // genannt wird, wer am weitesten von seinem Anteil weg ist
  const c = chancen(b, wem, l), a = anteile(b), summe = a.reduce((x, y) => x + y, 0), ab = c.map((x, p) => Math.abs(x - a[p] / summe)), p = ab.indexOf(Math.max(...ab));
  return `${l.satz} gewinnt ${b.namen[p]} mit ${pz(c[p])} %, es soll ${a[p]}/${summe} sein.`;
});
