// Physik 7, Abschnitt 1.8 Energie im Haushalt: gemeinsame Bausteine der Übungen (phy7-haus-*.ts): Energieflussbild des Hauses (Format „sankey“),
// Auswahl mit Gründen und Kennungen, Namen für den Klassenchat. Jahrgang 7: Prozent und MJ pro Tag, kein kWh, keine Leistungsgleichung.
import type { Content, Rng, SankeyBild, SankeyGap } from "../types";
import { aufgabe, block, bubble, einName, koerbe, pick, sample, shuffled, step, text, type Gen, type KorbKarte } from "./phy5-kit";

export { aufgabe, block, bubble, einName, koerbe, pick, sample, shuffled, step, text, type Gen, type KorbKarte };

// ---------------------------------------------------------------------------
// Auswahl mit Gründen und Kennungen

/** falsche Antwort mit Grund (Rückmeldung), Kennung der Fehlvorstellung und Stichwort */
export interface FalschC { text: string; grund: string; code: string; tag?: string }
type Choice = Extract<Content, { t: "choice" }>;

/** Einfachauswahl: eine richtige Antwort, die falschen mit Grund und Kennung; gemischt */
export function wahlC(rng: Rng, richtig: string, falsche: FalschC[], cards?: Content[]): Choice {
  const alle = [{ text: richtig, f: null as FalschC | null }, ...falsche.map((f) => ({ text: f.text, f }))];
  const m = shuffled(rng, alle);
  return {
    t: "choice", options: m.map((a) => a.text), answer: [m.findIndex((a) => a.f === null)],
    mistakes: m.flatMap((a, option) => (a.f ? [{ option, message: a.f.grund, code: a.f.code, tag: a.f.tag ?? "falsche Antwort" }] : [])),
    ...(cards ? { cards } : {}),
  };
}

/** Wahl der richtigen Reihenfolge der Antwortkarten (Bildkarten): die Optionen bleiben „A“, „B“ … */
export function karten(rng: Rng, richtig: Content, falsche: { bild: Content; grund: string; code: string; tag?: string }[]): Choice {
  const alle = [{ bild: richtig, f: null as (typeof falsche)[number] | null }, ...falsche.map((f) => ({ bild: f.bild, f }))];
  const m = shuffled(rng, alle);
  return {
    t: "choice", options: m.map((_, i) => `Bild ${"ABCD"[i]}`), answer: [m.findIndex((a) => a.f === null)], cards: m.map((a) => a.bild),
    mistakes: m.flatMap((a, option) => (a.f ? [{ option, message: a.f.grund, code: a.f.code, tag: a.f.tag ?? "falsches Bild" }] : [])),
  };
}

export interface MehrC { text: string; grund: string; code: string; tag?: string }
/** Mehrfachauswahl: richtige (Rückmeldung, wenn vergessen) und falsche (Rückmeldung, wenn gewählt) Optionen; gemischt */
export function mehrfachC(rng: Rng, richtige: MehrC[], falsche: MehrC[]): Choice {
  const m = shuffled(rng, [...richtige.map((o) => ({ o, ok: true })), ...falsche.map((o) => ({ o, ok: false }))]);
  return {
    t: "choice", multiple: true, options: m.map((a) => a.o.text),
    answer: m.flatMap((a, i) => (a.ok ? [i] : [])),
    mistakes: m.map((a, option) => ({ option, message: a.o.grund, code: a.o.code, tag: a.o.tag ?? (a.ok ? "vergessen" : "falsch gewählt") })),
  };
}

/** drei verschiedene Vornamen für den Klassenchat */
export function dreiNamen(rng: Rng): [string, string, string] {
  const alle = ["Mia", "Lea", "Emma", "Lina", "Hanna", "Ida", "Nele", "Zoe", "Ella", "Maja", "Ben", "Tim", "Finn", "Paul", "Noah", "Luis", "Emil", "Theo", "Ole", "Jonas"];
  const [a, b, c] = shuffled(rng, alle);
  return [a!, b!, c!];
}

export const FAMILIEN = ["Berger", "Yilmaz", "Kowalski", "Schmidt", "Nguyen", "Hansen", "Fischer", "Petersen", "Wagner", "Lorenz", "Krüger", "Albers"];

// ---------------------------------------------------------------------------
// Energieflussbild des Hauses (Format „sankey“): Beispiel-Helfer, von den Übungen benutzt

/** Anteile am Eingang in Prozent; Summe 100 */
export interface HausAnteile { heizung: number; warm: number; strom: number; verlust: number }

/**
 * Anteile eines Hauses würfeln: Nutzen in 5-Prozent-Schritten; Heizung ist der größte Posten und breiter als der Verlust
 * (kein Gleichstand beim „breitesten Band“). Für Vergleichsbilder (vorher, nachher) einmal würfeln und mehrfach verwenden.
 */
export function hausAnteile(rng: Rng, verlust?: number): HausAnteile {
  const v = verlust ?? pick(rng, [10, 15, 20, 25]);
  const rest = 100 - v;
  const kombis = [10, 15, 20].flatMap((w) => [10, 15, 20].map((s) => [w, s] as const)).filter(([w, s]) => rest - w - s > Math.max(v, w, s));
  const [warm, strom] = pick(rng, kombis.length ? kombis : [[10, 10] as const]);
  return { heizung: rest - warm - strom, warm, strom, verlust: v };
}

/** alle Anteile in 5-Prozent-Schritten, vier verschiedene Werte (eindeutig breitestes und schmalstes Band): Heizung 25 bis 50, Warmwasser und Strom 10 bis 25, Abgas 10 bis 25 */
const VIELE: HausAnteile[] = (() => {
  const aus: HausAnteile[] = [];
  for (let h = 25; h <= 50; h += 5) for (let w = 10; w <= 25; w += 5) for (let s = 10; s <= 25; s += 5) for (let v = 10; v <= 25; v += 5) {
    if (h + w + s + v === 100 && new Set([h, w, s, v]).size === 4) aus.push({ heizung: h, warm: w, strom: s, verlust: v });
  }
  return aus;
})();

/** Anteile eines Hauses mit vier verschiedenen Werten; minVerlust: nur Häuser mit so viel Anteil im Abgas */
export function hausAnteileVielfalt(rng: Rng, minVerlust = 0): HausAnteile {
  return pick(rng, VIELE.filter((a) => a.verlust >= minVerlust));
}

export interface HausOpt {
  /** nach der Dämmung: Heizung um so viele Prozentpunkte kleiner (gleich warm, aber weniger thermische Energie geht durch die Hülle nach außen); der Eingang wird kleiner, gleicher Maßstab wie ohne Dämmung */
  daemmung?: number;
  /** Zahlen an die Bänder schreiben (Standard ja) */
  werte?: boolean;
  einheit?: "MJ" | "%";
  /** Gesamtwert des Hauses ohne Dämmung in MJ pro Tag (Vielfaches von 100); nur bei einheit "MJ" (Standard 300) */
  tag?: number;
  /** Band ohne Zahl (0 Heizung, 1 Warmwasser, 2 Strom für Geräte, 3 Umgebung) */
  verdeckt?: number;
  titel?: string;
}

/**
 * Bänder des Hausbildes. Fachlich: Die thermische Energie der Heizung geht durch Wände, Fenster und Dach nach außen; sie ist im Band „Heizung“
 * enthalten und kein eigenes Band (sonst wäre sie doppelt gezählt). Ungenutzt an die Umgebung geht das Abgas des Heizkessels.
 * Eine Dämmung macht deshalb das Band „Heizung“ schmaler: Es bleibt gleich warm, die Heizung muss weniger nachliefern.
 */
export const BAND_HAUS = ["Heizung", "Warmwasser", "Strom für Geräte", "Abgas durch den Schornstein"] as const;

/** Eingang und Bänder eines Hauses; Nutzen: Heizung, Warmwasser, Strom für Geräte; dazu die thermische Energie, die ungenutzt mit dem Abgas an die Umgebung geht */
export function sankeyHausBild(a: HausAnteile, o: HausOpt = {}): SankeyBild {
  const einheit = o.einheit ?? "MJ";
  const faktor = einheit === "MJ" ? (o.tag ?? 300) / 100 : 1;
  const d = o.daemmung ?? 0;
  const v = (n: number) => Math.round(n * faktor * 10) / 10;
  const baender: SankeyBild["baender"] = [
    { name: BAND_HAUS[0], wert: v(a.heizung - d), art: "thermisch" },
    { name: BAND_HAUS[1], wert: v(a.warm), art: "thermisch" },
    { name: BAND_HAUS[2], wert: v(a.strom), art: "elektrisch" },
    { name: BAND_HAUS[3], wert: v(a.verlust), art: "thermisch", umgebung: true },
  ];
  if (o.verdeckt !== undefined) baender[o.verdeckt] = { ...baender[o.verdeckt]!, verdeckt: true };
  return {
    eingang: { name: "Energie für das Haus" },
    baender,
    werte: o.werte ?? true,
    einheit,
    ...(d ? { bezug: 100 * faktor } : {}),
    ...(o.titel ? { titel: o.titel } : {}),
  };
}

/** Anzeige des Hausbildes (ohne Lücke), hervor = Bänder, die markiert werden */
export const sankeyHaus = (a: HausAnteile, o: HausOpt = {}, hervor?: number[], extra: { kompakt?: boolean; caption?: string } = {}): Content => ({
  t: "sankey", bild: sankeyHausBild(a, o), ...(hervor ? { hervor } : {}), ...extra,
});

/** Lücke zum Hausbild: Band antippen (ziel) oder fehlende Zahl ergänzen (verdeckt in o); ohne Angabe zeigt „waehlen“ keine Zahlen */
export function sankeyHausGap(a: HausAnteile, g: Pick<SankeyGap, "modus" | "ziel" | "richtig" | "gesucht" | "toleranz">, o: HausOpt = {}): Content {
  return { t: "sankey", draw: { gap: "sankey", bild: sankeyHausBild(a, { werte: g.modus === "zahl", ...o }), ...g } };
}

/** Zahl mit Komma (deutsch) und Einheit: „270 MJ“, „35 %“ */
export const wertMit = (n: number, einheit: "MJ" | "%"): string => `${String(n).replace(".", ",")} ${einheit}`;
