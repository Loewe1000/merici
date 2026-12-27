// Brettart „rollmuenze“: Münzen im Sechseckraster zusammenlegen. Eine lose Münze rollt einmal außen herum; ein Schritt ist ein Bogen von 60° um eine
// liegende Münze und dreht sie um 120°, denn ihre Mitte läuft auf dem doppelten Radius.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

/** Plätze: innen 5 Reihen zu 5, dazu ringsum einer Rand. Nummer = Reihe * 7 + Platz, beide von 0 bis 6, Reihe 0 oben (Rand) */
export const BREIT = 7;
export interface RollmuenzeBrett {
  art: "rollmuenze"; /** welche Reihen einen halben Platz nach rechts rücken: 0 = die mit gerader Nummer, 1 = die mit ungerader */ versatz: 0 | 1; fest: number[]; /** dort darf keine Münze liegen oder rollen */ kaugummi: number[]; dazu: number;
  /** genau so viele Drehungen; fehlt = irgendeine ganze Zahl */ drehungen?: number; /** Plätze, die Tipp 3 markiert */ tippfelder?: number[];
}
/** liegt = Nummern der selbst gelegten Münzen, aufsteigend */
export interface RollmuenzeStand { art: "rollmuenze"; liegt: number[] }
declare module "./typen" {
  interface BrettArten { rollmuenze: RollmuenzeBrett }
  interface StandArten { rollmuenze: RollmuenzeStand }
}
export const innen = (i: number): boolean => { const x = i % BREIT, y = Math.floor(i / BREIT); return x > 0 && x < BREIT - 1 && y > 0 && y < BREIT - 1; };
/** Mitte eines Platzes in Münzdurchmessern, y nach unten */
export const mitte = (i: number, versatz: number): [number, number] => { const y = Math.floor(i / BREIT); return [(i % BREIT) + (y % 2 === versatz ? 0.5 : 0), (y * Math.sqrt(3)) / 2]; };

// Schräge Koordinaten (q, r): r = Reihe nach unten, q so, dass die sechs Nachbarn immer dieselben Schritte sind
type Ort = [number, number];
const RUND: Ort[] = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
const ort = (i: number, versatz: number): Ort => { const y = Math.floor(i / BREIT); return [(i % BREIT) - Math.floor((y + (versatz ? 0 : 1)) / 2), y]; };
const name = ([q, r]: Ort) => `${q},${r}`, plus = (a: Ort, b: Ort): Ort => [a[0] + b[0], a[1] + b[1]];
/** Mitte eines Orts in Münzdurchmessern (auch außerhalb des Bretts) */
const stelle = ([q, r]: Ort, versatz: number): [number, number] => [q + Math.floor((r + (versatz ? 0 : 1)) / 2) + (((r % 2) + 2) % 2 === versatz ? 0.5 : 0), (r * Math.sqrt(3)) / 2];

export interface Rollen { /** Bögen der Reihe nach: Mitte der rollenden Münze am Anfang und am Ende, Münze, um die sie rollt */ schritte: { von: [number, number]; bis: [number, number]; um: [number, number] }[]; ende: "rum" | "klemmt" | "kaugummi" }
/** Alle Münzen über Nachbarn verbunden? */
export function haengtZusammen(muenzen: readonly number[], versatz: number): boolean {
  const da = new Map(muenzen.map((i) => { const o = ort(i, versatz); return [name(o), o] as const })), start = da.values().next().value;
  if (!start) return true;
  const stapel = [start];
  da.delete(name(start));
  while (stapel.length) { const a = stapel.pop()!; for (const d of RUND) { const n = plus(a, d), o = da.get(name(n)); if (o) { da.delete(name(n)); stapel.push(o); } } }
  return da.size === 0;
}
/** Eine Münze rollt außen herum, Beginn unter der untersten Reihe links. kaugummi: dort bleibt sie kleben */
export function rolle(muenzen: readonly number[], versatz: number, kaugummi: readonly number[] = []): Rollen {
  const da = new Set(muenzen.map((i) => name(ort(i, versatz)))), klebt = new Set(kaugummi.map((i) => name(ort(i, versatz))));
  const unten = Math.max(...muenzen.map((i) => Math.floor(i / BREIT))), erste = Math.min(...muenzen.filter((i) => Math.floor(i / BREIT) === unten));
  let um = ort(erste, versatz), platz = plus(um, [0, 1]);
  const schritte: Rollen["schritte"] = [], war = new Set<string>();
  if (klebt.has(name(platz))) return { schritte, ende: "kaugummi" };
  // gegen den Uhrzeigersinn um die Figur: RUND läuft im Uhrzeigersinn, weil y nach unten zeigt
  for (let anfang = "", n = 0; n < 400; n++) {
    const k = RUND.findIndex((d) => name(plus(um, d)) === name(platz)), weiter = RUND[(k + 5) % 6], ziel = plus(um, weiter), nische = plus(platz, weiter);
    // liegt am Ziel oder in der Nische davor eine Münze, wird sie zum Drehpunkt
    if (da.has(name(ziel))) { um = ziel; continue; }
    if (da.has(name(nische))) { um = nische; continue; }
    const jetzt = `${name(platz)}|${name(um)}`;
    if (!anfang) anfang = jetzt; else if (jetzt === anfang) return { schritte, ende: "rum" };
    if (war.has(name(platz))) return { schritte, ende: "klemmt" };
    war.add(name(platz));
    schritte.push({ von: stelle(platz, versatz), bis: stelle(ziel, versatz), um: stelle(um, versatz) });
    platz = ziel;
    if (klebt.has(name(platz))) return { schritte, ende: "kaugummi" };
  }
  return { schritte, ende: "klemmt" };
}
/** „4 1/3“ */
export const drehText = (schritte: number): string => `${Math.floor(schritte / 3) || (schritte % 3 ? "" : "0")}${schritte % 3 ? ` ${schritte % 3}/3` : ""}`.trim();

const b = (v: Versuch) => v.brett as Brett as RollmuenzeBrett, alle = (v: Versuch) => [...b(v).fest, ...(v.stand as RollmuenzeStand).liegt];
const lauf = (v: Versuch): Rollen | null => (haengtZusammen(alle(v), b(v).versatz) ? rolle(alle(v), b(v).versatz, b(v).kaugummi) : null);
knobelArt("rollmuenze", {
  leer: () => ({ art: "rollmuenze", liegt: [] }),
  istStand: (w) => Array.isArray(w.liegt) && w.liegt.length <= 12 && w.liegt.every((i, k, l) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < BREIT * BREIT && (!k || (l[k - 1] as number) < (i as number))),
  passt: (w, s) => s.liegt.length <= w.dazu && s.liegt.every((i) => innen(i) && !w.fest.includes(i) && !w.kaugummi.includes(i)),
  fehlt: (w, s) => { const n = w.dazu - s.liegt.length; return n > 0 ? `Es ${n === 1 ? "fehlt noch eine Münze" : `fehlen noch ${n} Münzen`}.` : null; },
  brettText: (w) => { const o = (i: number) => `Reihe ${Math.floor(i / BREIT)} Platz ${i % BREIT}`; return `Fünf Reihen mit je fünf Plätzen für Münzen, die ${w.versatz ? "erste, dritte und fünfte" : "zweite und vierte"} Reihe ist um einen halben Platz nach rechts gerückt. Fest liegen: ${w.fest.map(o).join(", ")}.${w.kaugummi.length ? ` Kaugummi: ${w.kaugummi.map(o).join(", ")}.` : ""} Im Vorrat: ${w.dazu} Münzen.`; },
  standText: (_, s) => s.liegt.map((i) => `${Math.floor(i / BREIT)}|${i % BREIT}`).join(" ") || "nichts gelegt",
  nachbarn: (w, l) => l.liegt.flatMap((_, k) => Array.from({ length: BREIT * BREIT }, (__, i) => i).filter((i) => innen(i) && !w.fest.includes(i) && !w.kaugummi.includes(i) && !l.liegt.includes(i)).map((i): RollmuenzeStand => ({ art: "rollmuenze", liegt: l.liegt.map((x, j) => (j === k ? i : x)).sort((x, y) => x - y) }))).slice(0, 30),
  teile: (s) => s.liegt,
  maengel: (w, l) => (w.tippfelder?.some((i) => !l.liegt.includes(i)) ? ["Auf einem markierten Platz liegt bei der Musterlösung keine Münze"] : []),
});
/** „4 1/3“; null, wenn die Münze nicht herumkommt */
knobelMessung("rollmuenze.drehungen", (v) => { const l = lauf(v); return l?.ende === "rum" ? drehText(l.schritte.length) : null; });
knobelRegel("rollmuenze.zusammen", (v) => (lauf(v) ? null : "Deine Münzen hängen nicht zusammen."));
knobelRegel("rollmuenze.frei", (v) => { const e = lauf(v)?.ende; return e === "klemmt" ? "Die rollende Münze klemmt zwischen zwei Münzen." : e === "kaugummi" ? "Die Münze rollt in den Kaugummi." : null; });
knobelRegel("rollmuenze.drehungen", (v) => {
  const n = lauf(v)!.schritte.length, soll = b(v).drehungen;
  if (soll === undefined) return n % 3 ? `Die Münze dreht sich ${drehText(n)}-mal. Ihr Kopf steht schief.` : null;
  return n === soll * 3 ? null : `Die Münze dreht sich ${drehText(n)}-mal. Gesucht sind genau ${soll} Drehungen.`;
});
