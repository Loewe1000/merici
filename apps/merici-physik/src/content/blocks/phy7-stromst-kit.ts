// Gemeinsame Hilfen für Physik 7, Abschnitte 4.4 (Stromstärke) und 4.5 (Energiestromstärke P): Auswahl mit Kennungen, Stromstärken schreiben,
// Schaltpläne mit Strommessern (Reihe, Parallel) samt Messwert-Marken, Größenordnungs-Körbe und Schätzschritt.
import type { Content, Level, Rng, SchaltArt, SchaltAufbau, SchaltDraht, SchaltFest, SchaltMarke, Step } from "../types";
import { nameMath } from "../physik/schaltplan";
import { symbolMath } from "../physik/formelLatex";
import { punktZahl, rund, step, uMath, zahlGap, zahlText, zg, zuordnen } from "../physik/formatkit";
import { shuffled } from "./util-common";
import { block, pick, sample, type Gen } from "./phy11-util";
import { aufgabe, koerbe, text, type KorbKarte } from "./phy5-kit";

export { aufgabe, block, koerbe, pick, rund, sample, shuffled, step, text, uMath, zg, zahlText, type Gen, type KorbKarte, type Step };

export const NBSP = " ";

// ---------------------------------------------------------------------------
// Auswahl mit Kennung je falscher Antwort

export interface FalschC { text: string; grund: string; code: string; tag?: string }

/** Auswahl: eine richtige und mehrere falsche Antworten, jede falsche mit Grund (message) und Fehlerkennung (code); gemischt */
export function wahlC(rng: Rng, richtig: string, falsche: FalschC[]): Extract<Content, { t: "choice" }> {
  const alle = [{ text: richtig, ok: true as const }, ...falsche.map((f) => ({ ...f, ok: false as const }))];
  const m = shuffled(rng, alle);
  const mistakes = m.flatMap((a, option) => (a.ok ? [] : [{ option, message: a.grund, code: a.code, ...(a.tag ? { tag: a.tag } : {}) }]));
  return { t: "choice", options: m.map((a) => a.text), answer: [m.findIndex((a) => a.ok)], mistakes };
}

/** Auswahl mit Bildkarten; die Karten heißen „Aufbau 1, 2, 3“ (nicht A, B, C: A ist oft der Name des Strommessers), die Rückmeldung nennt den Aufbau */
export function karten(rng: Rng, items: { karte: Content; ok: boolean; grund?: string; code?: string; tag?: string }[], wort = "Aufbau"): Extract<Content, { t: "choice" }> {
  const m = shuffled(rng, items);
  const namen = m.map((_, i) => `${wort} ${i + 1}`);
  const mistakes = m.flatMap((a, option) => (a.ok || !a.grund ? [] : [{ option, message: `${namen[option]}: ${a.grund}`, ...(a.code ? { code: a.code } : {}), ...(a.tag ? { tag: a.tag } : {}) }]));
  return { t: "choice", options: namen, answer: [m.findIndex((a) => a.ok)], cards: m.map((a) => a.karte), ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// Zahlen und Stromstärken

/** deutsche Zahl auf gültige Ziffern, ohne Exponent */
export const dz = (n: number, stellen = 4): string => zahlText(n, stellen);

/** Stromstärke als Text mit geschütztem Leerzeichen: 0,25 A bzw. 250 mA */
export const stromText = (wertA: number, einheit: "A" | "mA" | "µA" | "kA" = "A"): string => {
  const f = { A: 1, mA: 1000, "µA": 1e6, kA: 1e-3 }[einheit];
  return `${dz(rund(wertA * f, 6))}${NBSP}${einheit}`;
};

/** Stromstärke gesetzt (Formel) */
export const stromMath = (wertA: number, einheit: "A" | "mA" | "µA" | "kA" = "A", symbol?: string): string => {
  const f = { A: 1, mA: 1000, "µA": 1e6, kA: 1e-3 }[einheit];
  return zg(rund(wertA * f, 6), einheit, symbol, 6);
};

/** Feldbeschriftung „I₂ =“ */
export const labelFuer = (sym: string): string => `${symbolMath(sym).slice(0, -1)} =$`;

export interface StromFehler { value: number; message: string; tag: string }

/** Größen-Feld für eine Stromstärke (Lösung und typische falsche Werte in A, Anzeigeeinheit A oder mA) */
export function stromFeld(wertA: number, sym: string, anzeige: "A" | "mA", fehler: StromFehler[] = []): Content {
  const f = anzeige === "mA" ? 1000 : 1;
  const answer = rund(wertA * f, 6);
  const seen = new Set<number>([answer]);
  const liste = fehler.flatMap((x) => {
    const v = rund(x.value * f, 6);
    if (!(v > 0) || seen.has(v) || [...seen].some((s) => Math.abs(s - v) <= 0.012 * Math.abs(s))) return [];
    seen.add(v);
    return [{ value: v, message: x.message, tag: x.tag }];
  });
  return { t: "groesse", draw: { gap: "groesse", answer, unit: anzeige, unitMode: "any", label: labelFuer(sym), units: ["A", "mA", "µA", "W"], ...(liste.length ? { fehler: liste } : {}) } };
}

// ---------------------------------------------------------------------------
// Schaltpläne mit Strommessern

export interface Teil { art: SchaltArt; name?: string; zu?: boolean }
export const amp = (name: string): Teil => ({ art: "strommesser", name });
export const lamp = (name: string): Teil => ({ art: "lampe", name });
export const motor = (name: string): Teil => ({ art: "motor", name });
export const schalter = (name: string, zu = true): Teil => ({ art: "schalter", name, zu });
/** Verbraucher nach Art: Lampe oder Motor */
export const verbraucher = (art: "lampe" | "motor", name: string): Teil => (art === "lampe" ? lamp(name) : motor(name));

const fest = (t: Teil, x: number, y: number, dreh: 0 | 90 | 180 | 270): SchaltFest => ({ art: t.art, x, y, dreh, ...(t.name ? { name: t.name } : {}), ...(t.art === "schalter" ? { zu: !!t.zu } : {}) });

/** Reihenschaltung: Batterie links, alle Teile nacheinander, das letzte steht senkrecht (Index im Aufbau: Batterie 0, dann die Teile ab 1) */
export function reiheAufbau(teile: Teil[], marken: { teil: number; symbol: string; wert: string }[] = []): SchaltAufbau {
  const k = teile.length;
  const f: SchaltFest[] = [{ art: "quelle", x: 0, y: 0, dreh: 90, name: "B" }];
  const drahte: SchaltDraht[] = [[0, 0, 1, 0]];
  teile.forEach((t, i) => {
    const letzt = i === k - 1;
    f.push(fest(t, letzt ? 3 * k : 2 + 3 * i, 0, letzt ? 90 : 0));
    drahte.push(letzt ? [i + 1, 1, 0, 1] : [i + 1, 1, i + 2, 0]);
  });
  return { breite: 3 * k + 1, hoehe: 3, fest: f, drahte, ...(marken.length ? { marken: marken as SchaltMarke[] } : {}) };
}

/**
 * Parallelschaltung: Zweige nebeneinander (je ein oder zwei Teile untereinander), vorn = Teil im Hauptstromkreis (Index 1). Zweige mit zwei Teilen: Teile 2 + 2i und
 * 3 + 2i, so geht es weiter; ein Zweig mit nur einem Teil bekommt davor einen Leitungsknoten (Index 2 + 2i, das Teil hat 3 + 2i). Ein einziger Zweig mit zwei Teilen
 * ergibt eine Reihenschaltung in schmaler Form.
 */
export function parallelAufbau(zweige: ([Teil] | [Teil, Teil])[], vorn: Teil, marken: { teil: number; symbol: string; wert: string }[] = [], abstandWahl?: number): SchaltAufbau {
  const abstand = abstandWahl ?? (zweige.length >= 3 || marken.length ? 4 : 3); // mit Messwert-Marken weiter auseinander: rechts vom Zweig steht die Marke, links vom nächsten sein Name
  const f: SchaltFest[] = [{ art: "quelle", x: 0, y: 3, dreh: 90, name: "B" }, fest(vorn, 0, 0, 90)];
  const drahte: SchaltDraht[] = [[0, 0, 1, 1]];
  let oben: [number, number] = [1, 0], unten: [number, number] = [0, 1];
  zweige.forEach((z, i) => {
    const x = abstand * (i + 1), o = f.length;
    if (z.length === 2) { f.push(fest(z[0], x, 0, 90), fest(z[1], x, 3, 90)); drahte.push([o, 1, o + 1, 0]); }
    else { f.push({ art: "knoten", x, y: 0, dreh: 0 }, fest(z[0], x, 3, 90)); drahte.push([o, 0, o + 1, 0]); }
    drahte.push([oben[0], oben[1], o, 0], [unten[0], unten[1], o + 1, 1]);
    oben = [o, 0]; unten = [o + 1, 1];
  });
  return { breite: abstand * zweige.length + 1, hoehe: 6, fest: f, drahte, ...(marken.length ? { marken: marken as SchaltMarke[] } : {}) };
}

/** Anzeige eines Schaltplans (ohne Lücke) */
export const plan = (aufbau: SchaltAufbau, caption?: string): Content => ({ t: "schaltplan", aufbau, ...(caption ? { caption } : {}) });

export const name = nameMath;

// ---------------------------------------------------------------------------
// Größenordnungen: Geräte mit typischem Wert, Körbe, Schätzung

export interface Gerat { name: string; wert: number; korb: number }

/** Schritt „schätze“: Zahlenfeld mit Bereich (Faktor nach oben und unten) */
export function schaetzStep(frage: string, wert: number, einheit: string, faktor: number, vergleich: string, hint: string, regelNennen = true): Step {
  const lo = rund(wert / faktor, 3), hi = rund(wert * faktor, 3);
  const gap = zahlGap(wert, { decimal: true, unit: einheit, accept: `${punktZahl(lo)} <= x <= ${punktZahl(hi)}`, width: 6 });
  return step(
    regelNennen ? `${frage} Eine Schätzung ist gut, wenn sie höchstens ${faktor}-mal zu groß oder zu klein ist.` : `${frage} Es gilt dieselbe Regel wie eben.`,
    [{ t: "text", parts: ["Meine Schätzung: ", gap] }],
    hint,
    `${vergleich} Alles von ${zg(lo, einheit, undefined, 3)} bis ${zg(hi, einheit, undefined, 3)} gilt als gute Schätzung.`,
  );
}

export { type Level };

// ---------------------------------------------------------------------------
// Größe, Formelzeichen und Einheit zuordnen (4.4 und 4.5)

const GROESSEN = [
  { name: "Energie", sym: "E", einheit: "J" }, { name: "Stromstärke", sym: "I", einheit: "A" }, { name: "Energiestromstärke", sym: "P", einheit: "W" },
  { name: "Zeit", sym: "t", einheit: "s" }, { name: "Masse", sym: "m", einheit: "kg" }, { name: "Kraft", sym: "F", einheit: "N" },
  { name: "Höhe", sym: "h", einheit: "m" }, { name: "Geschwindigkeit", sym: "v", einheit: "m/s" }, { name: "Strecke", sym: "s", einheit: "m" }, { name: "Temperatur", sym: "θ", einheit: "°C" },
];

/** zwei Schritte: Größe → Formelzeichen und Größe → Einheit; vier Größen, darunter die Größe mit dem Zeichen muss */
export function groessenZuordnen(rng: Rng, muss: "I" | "P"): { schritte: Step[]; kontext: string } {
  const start = GROESSEN.find((g) => g.sym === muss)!;
  const gewaehlt = [start];
  for (const g of shuffled(rng, GROESSEN.filter((x) => x.sym !== muss))) {
    if (gewaehlt.length < 4 && !gewaehlt.some((x) => x.einheit === g.einheit)) gewaehlt.push(g);
  }
  const gr = shuffled(rng, gewaehlt);
  const paare = (f: (g: (typeof GROESSEN)[number]) => string) => gr.map((g) => ({ links: g.name, rechts: f(g) }));
  return {
    kontext: gr.map((g) => g.sym).join(""),
    schritte: [
      step("Welches Formelzeichen gehört zu welcher Größe?", [zuordnen(rng, paare((g) => symbolMath(g.sym)))], "Oft ist es der Anfangsbuchstabe des Wortes. Manchmal stammt es aus dem Englischen.",
        gr.map((g) => `${g.name}: ${symbolMath(g.sym)}`).join(", ") + "."),
      step("Welche Einheit gehört zu welcher Größe?", [zuordnen(rng, paare((g) => uMath(g.einheit)))], "Denke an Beispiele: Wie wird die Größe im Alltag angegeben?",
        gr.map((g) => `${g.name}: ${uMath(g.einheit)}`).join(", ") + "."),
    ],
  };
}
