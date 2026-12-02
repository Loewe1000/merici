// Gemeinsame Hilfen der Optik-Blöcke von Physik 5 (phy5-optik-licht.ts, -spiegel.ts, -loch.ts, -linse.ts): Auswahlfragen, Lückensätze mit
// Auswahl, faire Versuche, Strahlengang-Szenen. Rein qualitativ.
import type { Content, Punkt2, Rng, StrahlGap, StrahlSzene, Step } from "../types";
import { selectGap } from "../physik/formatkit";
import { ordnenGemischt, pick, sample, shuffled, step, wahl, type Falsch } from "./phy5-kit";

export { ordnenGemischt, pick, sample, shuffled, step, wahl, type Falsch };

export interface Frage { frage: string; richtig: string; falsch: Falsch[]; hint: string; erkl?: string }
export const frageSchritt = (rng: Rng, f: Frage, vorher: Content[] = []): Step => step(f.frage, [...vorher, wahl(rng, f.richtig, f.falsch)], f.hint, f.erkl ?? f.richtig);
export const fragen = (rng: Rng, pool: readonly Frage[], n: number, vorher: Content[] = []): Step[] => sample(rng, pool, n).map((f) => frageSchritt(rng, f, vorher));

export const rp = (p: Punkt2): Punkt2 => [Number(p[0].toPrecision(4)), Number(p[1].toPrecision(4))];
export const de = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
/** Zufallszahl aus von, von + schritt, … bis (einschließlich) */
export const zahl = (rng: Rng, von: number, bis: number, schritt = 1) => von + schritt * Math.floor(rng() * (Math.round((bis - von) / schritt) + 1));

export const strahlBild = (szene: StrahlSzene, caption?: string): Content => ({ t: "strahlengang", szene, ...(caption ? { caption } : {}) });
export const strahlGap = (szene: StrahlSzene, draw: StrahlGap): Content => ({ t: "strahlengang", szene, draw });

/** Spiegelt eine Szene links und rechts (x → breite − x); Spiegel und Linien behalten ihre Seite, der Schraffur-Seite wird durch Vertauschen der Endpunkte Rechnung getragen */
export const flipP = (p: Punkt2, breite: number): Punkt2 => [breite - p[0], p[1]];

/** Satz mit Auswahl: teile = Text oder { richtig, falsch } (Auswahl im Text); falsch je Option mit Grund: { text, grund } (Denkanstoß als Frage, nie die Lösung) */
export type Teil = string | { richtig: string; falsch: Falsch[] };
export function luecken(rng: Rng, teile: Teil[]): Content {
  return { t: "text", parts: teile.map((t) => (typeof t === "string" ? t : selectGap(rng, t.richtig, t.falsch))) };
}
export const satzAus = (teile: Teil[]) => teile.map((t) => (typeof t === "string" ? t : t.richtig)).join("");

// ---------------------------------------------------------------------------
// Fairer Versuch: Welcher Aufbau ändert nur eine Sache?

export interface Variable { name: string; werte: [string, string] }
export interface FairSpec {
  frage: string;
  /** erste Variable ist die, deren Wirkung untersucht wird */
  variablen: Variable[];
  hint: string;
  erkl: string;
}

/** Schritt mit drei Aufbauten (einer fair, zwei nicht); Texte „Versuch A: … Versuch B: …“ */
export function fairerVersuch(rng: Rng, spec: FairSpec): Step {
  const v = spec.variablen;
  const text = (a: number[], b: number[]) => {
    const zeile = (w: number[]) => v.map((x, i) => x.werte[w[i]!]!).join(", ");
    return `Versuch A: ${zeile(a)}. Versuch B: ${zeile(b)}.`;
  };
  const gleich = v.map(() => 0);
  const richtig = text(gleich, v.map((_, i) => (i === 0 ? 1 : 0)));
  const mehr = text(gleich, v.map((_, i) => (i <= 1 ? 1 : 0)));
  const alles = text(gleich, v.map(() => 1));
  const nichts = text(gleich, v.map((_, i) => (i === 0 ? 0 : 1)));
  const [v0, v1] = [v[0]!, v[1]];
  const falsche: Falsch[] = [
    { text: mehr, grund: v1 ? `Hier ändern sich ${v0.name} und ${v1.name}. Woran liegt dann ein Unterschied?` : `Hier ändert sich mehr als eine Sache. Woran liegt dann ein Unterschied?` },
    { text: alles, grund: "Hier ändert sich alles auf einmal. Woran erkennst du dann, welche Sache den Unterschied macht?" },
    { text: nichts, grund: `Hier bleibt ${v0.name} in beiden Versuchen gleich. Was kannst du so darüber herausfinden?` },
  ].filter((f, i, all) => all.findIndex((g) => g.text === f.text) === i);
  const zwei = sample(rng, falsche, 2);
  return step(spec.frage, [wahl(rng, richtig, zwei)], spec.hint, `${richtig} ${spec.erkl}`);
}
