// Form „plusmal“ des Zahlenbretts: dieselben Zahlen in zwei Rechnungen untereinander (Plus und Mal bzw. Minus und Geteilt), die Ergebnisse mit
// gleichem Nenner, dazwischen das Zeichen <, = oder >. Alles genau als Bruch.
import { knobelForm } from "./arten";
import { bruch, bruchLesen, bruchText, durch, mal, minus, plus, vergleiche, type Bruch } from "./bruch";
import { knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

/** Zahl in den Rechnungen: steht fest, ein Feld (ganze Zahl), Bruch aus zwei Feldern oder Zähler gesucht und Nenner fest */
export type Glied = { fest: string } | { feld: string } | { bruch: [string, string] } | { zaehler: string; nenner: number };
export interface PlusmalAngabe { glieder: Glied[]; /** Minus und Geteilt statt Plus und Mal */ minus?: true }
declare module "./typen" {
  interface ZahlenFormen { plusmal: true }
  interface ZahlenBrett { plusmal?: PlusmalAngabe }
}

/** Zahl eines Glieds, wie sie dasteht: [Zähler, Nenner] ungekürzt; null = noch leer oder Nenner 0 */
export function gliedZahl(brett: ZahlenBrett, stand: Stand, g: Glied): [number, number] | null {
  const feld = (name: string): number | null => { const t = stand.art === "zahlen" ? stand.texte[brett.felder.findIndex((f) => f.name === name)] : ""; return t ? Number(t) : null; };
  if ("fest" in g) { const [z, n = 1] = g.fest.split("/").map(Number); return [z, n]; }
  const [z, n] = "feld" in g ? [feld(g.feld), 1] : "bruch" in g ? [feld(g.bruch[0]), feld(g.bruch[1])] : [feld(g.zaehler), g.nenner];
  return z === null || !n ? null : [z, n];
}
export const alsText = ([z, n]: readonly [number, number]): string => (n === 1 ? String(z) : `${z}/${n}`);

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
const kgv = (a: number, b: number): number => (a / ggt(a, b)) * b;

export interface Beide { oben: Bruch; unten: Bruch; /** −1, 0, 1: oben kleiner, gleich, größer */ zeichen: number; /** Ergebnisse mit gleichem Nenner */ texte: [string, string] }
/** beide Ergebnisse; null = es fehlt noch eine Zahl oder ein Ergebnis gibt es nicht */
export function rechneBeide(brett: ZahlenBrett, stand: Stand): Beide | null {
  const a = brett.plusmal!, werte = a.glieder.map((g) => gliedZahl(brett, stand, g));
  if (werte.some((w) => !w)) return null;
  const b = werte.map((w) => bruch(w![0], w![1])), oben = b.slice(1).reduce(a.minus ? minus : plus, b[0]), unten = b.slice(1).reduce<Bruch | null>((x, y) => x && (a.minus ? durch(x, y) : mal(x, y)), b[0]);
  if (!unten) return null;
  const n = kgv(oben[1], unten[1]), text = (x: Bruch) => (n === 1 ? String(x[0]) : `${(x[0] * n) / x[1]}/${n}`).replace("-", "−");
  return { oben, unten, zeichen: vergleiche(oben, unten), texte: [text(oben), text(unten)] };
}

knobelForm("zahlen", "plusmal", {
  brettText: ({ plusmal: p }) => { const zahl = (g: Glied) => ("fest" in g ? g.fest : "feld" in g ? "_" : "bruch" in g ? "_/_" : `_/${g.nenner}`); return `Dieselben Zahlen in zwei Rechnungen: ${p!.glieder.map(zahl).join(p!.minus ? " − " : " + ")} und ${p!.glieder.map(zahl).join(p!.minus ? " : " : " · ")}.`; },
  standText: (brett, s) => brett.plusmal!.glieder.map((g) => { const z = gliedZahl(brett, s, g); return z ? alsText(z) : "?"; }).join(" und "),
  maengel: (brett) => (brett.plusmal && brett.plusmal.glieder.every((g) => !("fest" in g) || bruchLesen(g.fest)) ? [] : ["Plusmal: Glieder fehlen"]),
});

/** Keine der Zahlen ist ganz */
knobelRegel("plusmal.keineGanzen", (v) => {
  if (v.brett.art !== "zahlen" || !v.brett.plusmal) return null;
  for (const g of v.brett.plusmal.glieder) { const z = gliedZahl(v.brett, v.stand, g); if (z && z[0] % z[1] === 0) return `${alsText(z)} ist die ganze Zahl ${z[0] / z[1]}. Keine der beiden darf ganz sein.`; }
  return null;
});
/** Beide Rechnungen ergeben dasselbe */
knobelRegel("plusmal.gleich", (v) => {
  if (v.brett.art !== "zahlen" || !v.brett.plusmal) return null;
  const b = rechneBeide(v.brett, v.stand), [p, m] = v.brett.plusmal.minus ? ["Minus", "Geteilt"] : ["Plus", "Mal"];
  return !b ? "Eine Zahl fehlt noch." : b.zeichen === 0 ? null : `${p} ergibt ${b.texte[0]}, ${m} ergibt ${b.texte[1]}. Beides soll gleich sein.`;
});
export const kuerze = ([z, n]: readonly [number, number]): string => bruchText(bruch(z, n));
