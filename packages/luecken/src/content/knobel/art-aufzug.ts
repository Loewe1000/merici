// Brettart „aufzug“: ein Haus mit Stockwerken über und unter 0. Der Aufzug startet in 0 und fährt mit wenigen Knöpfen („+ 3“, „− 1“); er soll in
// jedem Stockwerk genau einmal halten. Der Stand ist die Liste der Fahrten. Fährt er aus dem Haus oder hält er doppelt, ist dort Schluss.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export interface AufzugBrett {
  art: "aufzug";
  von: number;
  bis: number;
  /** Knöpfe, mit Vorzeichen: [3, −1] */
  knoepfe: number[];
  /** jede Fahrtlänge (Betrag) darf nur einmal vorkommen */
  einmal?: true;
  /** hier soll der Aufzug zuletzt halten */
  ende?: number;
}
export interface AufzugStand { art: "aufzug"; fahrten: number[] }
declare module "./typen" { interface BrettArten { aufzug: AufzugBrett } interface StandArten { aufzug: AufzugStand } }

export const stockwerke = (b: Pick<AufzugBrett, "von" | "bis">): number => b.bis - b.von + 1;
/** Halte der Reihe nach (vorn 0); fehler = die letzte Fahrt ging nicht, der Aufzug bleibt davor stehen */
export function aufzugLauf(b: AufzugBrett, fahrten: readonly number[]): { halte: number[]; fehler: { was: "raus" | "doppelt"; stock: number } | null } {
  const halte = [0];
  for (const f of fahrten) {
    const stock = halte[halte.length - 1] + f;
    if (stock < b.von || stock > b.bis) return { halte, fehler: { was: "raus", stock } };
    if (halte.includes(stock)) return { halte, fehler: { was: "doppelt", stock } };
    halte.push(stock);
  }
  return { halte, fehler: null };
}
/** Darf dieser Knopf jetzt gedrückt werden? Ob die Fahrt gut geht, zeigt sich danach. */
export const kannFahren = (b: AufzugBrett, s: AufzugStand, knopf: number): boolean =>
  s.fahrten.length < stockwerke(b) - 1 && !aufzugLauf(b, s.fahrten).fehler && !(b.einmal && s.fahrten.some((f) => Math.abs(f) === Math.abs(knopf)));
export const stockText = (n: number): string => String(n).replace("-", "−");
export const fahrtText = (n: number): string => `${n < 0 ? "−" : "+"}${Math.abs(n)}`;

const passt = (b: AufzugBrett, s: AufzugStand): boolean => s.fahrten.length < stockwerke(b) && s.fahrten.every((f, i) => b.knoepfe.includes(f) && kannFahren(b, { ...s, fahrten: s.fahrten.slice(0, i) }, f));

knobelArt("aufzug", {
  leer: () => ({ art: "aufzug", fahrten: [] }),
  istStand: (w) => Array.isArray(w.fahrten) && w.fahrten.length <= 12 && w.fahrten.every((f) => Number.isInteger(f) && f !== 0 && Math.abs(f) <= 20),
  passt,
  fehlt: (_, s) => (s.fahrten.length ? null : "Drücke zuerst einen Knopf."),
  brettText: (b) => `Haus mit den Stockwerken ${stockText(b.von)} bis ${b.bis}, der Aufzug startet in 0. Knöpfe: ${b.knoepfe.map(fahrtText).join(", ")}.${b.einmal ? " Jede Fahrtlänge nur einmal." : ""}${b.ende === undefined ? "" : ` Zuletzt in ${stockText(b.ende)}.`}`,
  standText: (b, s) => { const { halte, fehler } = aufzugLauf(b, s.fahrten); return `Fahrten ${s.fahrten.map(fahrtText).join(", ") || "keine"}; hält in ${halte.map(stockText).join(", ")}${fehler ? `, dann ${fehler.was === "raus" ? "aus dem Haus" : "noch einmal"} in ${stockText(fehler.stock)}` : ""}`; },
  nachbarn: (b, l) => {
    const aus: AufzugStand[] = [{ ...l, fahrten: l.fahrten.slice(0, -1) }];
    // eine Fahrt anders, danach nur so weit, wie es geht
    l.fahrten.forEach((_, i) => b.knoepfe.forEach((k) => { const s = { ...l, fahrten: [...l.fahrten.slice(0, i), k] }; if (k !== l.fahrten[i] && passt(b, s)) aus.push(s); }));
    return aus;
  },
  teile: (s) => s.fahrten.map((f, i) => `${s.fahrten.slice(0, i).join(",")}>${f}`),
});

/** Jedes Stockwerk genau einmal, zuletzt im verlangten. Die Regel liest alles aus dem Brett. */
knobelRegel("aufzug.alle", (v) => {
  const b = v.brett as Brett as AufzugBrett, { halte, fehler } = aufzugLauf(b, (v.stand as AufzugStand).fahrten), n = stockwerke(b);
  if (fehler?.was === "raus") return `Stockwerk ${stockText(fehler.stock)} gibt es nicht. Das Haus geht von ${stockText(b.von)} bis ${b.bis}.`;
  if (fehler) return `In Stockwerk ${stockText(fehler.stock)} hält der Aufzug zweimal. Es soll jedes Stockwerk genau einmal sein.`;
  if (halte.length < n) return `Der Aufzug hat in ${halte.length} von ${n} Stockwerken gehalten. Es sollen alle sein.`;
  return b.ende !== undefined && halte[n - 1] !== b.ende ? `Der Aufzug hält zuletzt in ${stockText(halte[n - 1])}, es soll ${stockText(b.ende)} sein.` : null;
});

/** alle Lösungen: Fahrten, die jedes Stockwerk einmal treffen */
export function aufzugLoesungen(b: AufzugBrett, hoechstens = 60): number[][] {
  const n = stockwerke(b) - 1, aus: number[][] = [], da = new Set([0]), fahrten: number[] = [];
  const geh = (stock: number) => {
    if (aus.length >= hoechstens) return;
    if (fahrten.length === n) { if (b.ende === undefined || stock === b.ende) aus.push([...fahrten]); return; }
    for (const k of b.knoepfe) {
      const ziel = stock + k;
      if (ziel < b.von || ziel > b.bis || da.has(ziel) || (ziel === b.ende && fahrten.length < n - 1) || (b.einmal && fahrten.some((f) => Math.abs(f) === Math.abs(k)))) continue;
      da.add(ziel); fahrten.push(k); geh(ziel); fahrten.pop(); da.delete(ziel);
    }
  };
  geh(0);
  return aus;
}
