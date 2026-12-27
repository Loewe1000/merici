// Brettart „achterbahn“: Stützen in ganzen Höhen, dazwischen gerade Schienen. Ein Zug fester Länge fährt darüber und soll vorn immer tiefer (höher) stehen als
// hinten. Weil die Schienen gerade sind, genügt der Blick auf die ganzen Stützen.
import { knobelArt } from "./arten";
import { type Fest, hoehenDaneben, istHoehen, passenHoehen, teileHoehen } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export type Lage2 = "tiefer" | "höher";
export interface AchterbahnBrett {
  art: "achterbahn"; stuetzen: number; hoechstens: number; fest: Fest[];
  /** Zuglängen in Feldern; der zweite Zug soll andersherum stehen als der erste */
  zuege: number[];
  /** so steht der erste Zug vorn */
  vorn: Lage2;
  /** so liegt das Ende der Bahn gegenüber dem Anfang */
  ende?: Lage2;
  /** Höhenunterschied benachbarter Stützen */
  schritt?: number;
}
export interface AchterbahnStand { art: "achterbahn"; hoehen: number[] }
declare module "./typen" {
  interface BrettArten { achterbahn: AchterbahnBrett }
  interface StandArten { achterbahn: AchterbahnStand }
}

export const andersherum = (l: Lage2): Lage2 => (l === "tiefer" ? "höher" : "tiefer");
const gilt = (a: number, l: Lage2, b: number) => (l === "tiefer" ? a < b : a > b);
export interface Fahrt { /** Nummer der ersten von zwei Stützen */ steil: number; zuege: { laenge: number; vorn: Lage2; /** hinten steht er hier zum ersten Mal falsch, -1 = nirgends */ halt: number }[]; endeFalsch: boolean }
export function fahrt(b: AchterbahnBrett, h: readonly number[]): Fahrt {
  return {
    steil: b.schritt === undefined ? -1 : h.slice(1).findIndex((x, i) => Math.abs(x - h[i]) > b.schritt!),
    zuege: b.zuege.map((laenge, k) => { const vorn = k ? andersherum(b.vorn) : b.vorn; return { laenge, vorn, halt: h.slice(laenge).findIndex((x, i) => !gilt(x, vorn, h[i])) }; }),
    endeFalsch: !!b.ende && !gilt(h[h.length - 1], b.ende, h[0]),
  };
}

const zuSteil = (b: AchterbahnBrett, h: readonly number[]): string | null => { const i = fahrt(b, h).steil; return i < 0 ? null : `Zwischen Stütze ${i} und ${i + 1} ist der Höhenunterschied ${Math.abs(h[i + 1] - h[i])}, erlaubt sind höchstens ${b.schritt}.`; };

knobelArt("achterbahn", {
  leer: (b) => ({ art: "achterbahn", hoehen: Array.from({ length: b.stuetzen }, (_, i) => b.fest.find((f) => f[0] === i)?.[1] ?? 3) }),
  istStand: (w) => istHoehen(w.hoehen),
  passt: (b, s) => passenHoehen(s.hoehen, b.stuetzen, 0, b.hoechstens, b.fest),
  // zu steil: Der Zug fährt gar nicht erst los, das Stück ist im Bild schon markiert
  fehlt: (b, s) => zuSteil(b, s.hoehen),
  brettText: (b) => `Achterbahn mit den Stützen 0 bis ${b.stuetzen - 1}, Höhen 0 bis ${b.hoechstens}.${b.fest.map(([i, h]) => ` Stütze ${i} ist fest auf Höhe ${h}.`).join("")} ${b.zuege.map((l, k) => `Zug, ${l} Felder lang, vorn ${k ? andersherum(b.vorn) : b.vorn} als hinten.`).join(" ")}${b.ende ? ` Das Ende liegt ${b.ende} als der Anfang.` : ""}${b.schritt ? ` Nachbarstützen unterscheiden sich höchstens um ${b.schritt}.` : ""}`,
  standText: (_, s) => s.hoehen.join(", "),
  nachbarn: (b, l) => hoehenDaneben(l.hoehen, 0, b.hoechstens, b.fest).map((hoehen) => ({ art: "achterbahn", hoehen })),
  teile: (s) => teileHoehen(s.hoehen),
  maengel: (b) => (b.zuege.every((l) => l > 0 && l < b.stuetzen) && b.fest.every(([, h]) => h <= b.hoechstens) ? [] : ["Achterbahn: Ein Zug ist zu lang oder eine feste Stütze zu hoch."]),
});

knobelRegel("achterbahn.faehrt", (v: Versuch) => {
  const b = v.brett as Brett as AchterbahnBrett, h = (v.stand as AchterbahnStand).hoehen, f = fahrt(b, h);
  if (f.steil >= 0) return { text: zuSteil(b, h)!, stellen: [[f.steil, f.steil + 1]] };
  const k = f.zuege.findIndex((z) => z.halt >= 0);
  // der zweite Zug fährt erst, wenn der erste durch ist
  if (k >= 0) { const { halt, laenge, vorn } = f.zuege[k], wer = b.zuege.length < 2 ? "der Zug" : k ? "der lange Zug" : "der kurze Zug"; return { text: `Vorn an Stütze ${halt + laenge}, hinten an Stütze ${halt}: Da steht ${wer} vorn nicht ${vorn} als hinten.`, stellen: [[halt, halt + laenge]] }; }
  return f.endeFalsch ? { text: `Der Anfang liegt auf Höhe ${h[0]}, das Ende auf Höhe ${h[h.length - 1]}. Das Ende soll ${b.ende} liegen.`, stellen: [[0, h.length - 1]] } : null;
});

/** alle Lösungen (höchstens so viele), Spalte für Spalte gebaut */
export function achterbahnLoesungen(b: AchterbahnBrett, hoechstens = 400): number[][] {
  const out: number[][] = [], h: number[] = [];
  const rec = (i: number) => {
    if (out.length >= hoechstens) return;
    if (i === b.stuetzen) { if (!b.ende || gilt(h[i - 1], b.ende, h[0])) out.push([...h]); return; }
    const da = b.fest.find((f) => f[0] === i)?.[1];
    for (let x = da ?? 0; x <= (da ?? b.hoechstens); x++) {
      if (b.schritt !== undefined && i && Math.abs(x - h[i - 1]) > b.schritt) continue;
      if (b.zuege.some((l, k) => i >= l && !gilt(x, k ? andersherum(b.vorn) : b.vorn, h[i - l]))) continue;
      h[i] = x; rec(i + 1);
    }
    h.length = i;
  };
  rec(0);
  return out;
}
