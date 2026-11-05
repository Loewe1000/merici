// Kapitel „Energie“ (Physik Klasse 7), neue Übungen nach NEUE-AUFGABENTYPEN.md (Entwurf 3):
//   N3 wer-bin-ich    „Wer bin ich?“ (Abschnitt 1.2): drei Hinweise nacheinander, Bildkarten, genau ein Gerät trifft alle
//   N4 vorhersage     „Was passiert, wenn …?“ (Abschnitt 1.5): Vorhersage ohne Wertung, danach beobachten und erklären (beides wird gewertet)
//   N5 wer-hat-recht  „Wer hat recht?“ (Abschnitt 1.1): Klassenchat, wer hat recht, danach der Grund
// Fachsprache und Energie-Modell wie im Unterricht (neun Energiearten, Batterie und Akku speichern chemische Energie, Energie strömt in
// die Umgebung). Die Geräte-Tabelle von N3 ist eine eigene, weil sie auch Alltagsgeräte mit Akku und mit zwei Zielen kennt (Föhn, Fernseher,
// Kerze); wo ein Gerät auch in energie-geraete.ts steht, ist das Modell dasselbe.
import { createSim, energiesAt, type SimOptions } from "../physik/sims";
import { kaestchenText, type KontenWerte, type KontoId } from "../physik/konten";
import type { SceneId } from "../physik/scenes";
import type { BewegungContent, BlockDef, Content, EnergyForm, FlowBox, FlowContent, KontenMistake, KontenStelle, Level, Rng, Step, WorkedLine } from "../types";
import { FAELLE_1, FAELLE_2, FAELLE_3, FAELLE_BEIDE, GRUND_ALT } from "./energie-6-recht-daten";
import { boxOf, cap, chainOf, choiceOf, E, G, kette, line, listWords, pick, shuffled, step, text, type Opt } from "./util-energie";

type Gen = ReturnType<BlockDef["generate"]>;
type Chain = FlowContent["chain"];
type ChoiceNode = Extract<Content, { t: "choice" }>;

/** Die ersten Zufallszahlen aufeinanderfolgender Startwerte hängen zusammen: einige verwerfen, damit die Startwerte 1…8 verschiedene Aufgaben ergeben (wie energie-zufall.ts) */
const WARM = { wer: 13, vorhersage: 13, recht: 13 };
const warm = (rng: Rng, n: number) => { for (let i = 0; i < n; i++) rng(); };

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

// ===========================================================================
// N3 wer-bin-ich


export interface Geraet {
  /** Bildname: /bilder/<id>.webp */
  id: string;
  name: string;
  det: "der" | "die" | "das";
  /** aufgenommene Energieart (bei Geräten mit Akku oder Batterie: die chemische Energie des Speichers) */
  ein: EnergyForm;
  /** abgegebene nützliche Energiearten (genau diese Menge) */
  ziel: EnergyForm[];
  /** Energie, die nebenbei in die Umgebung strömt (genau diese Menge; Gong, Glocke, Türklingel: nie) */
  umg: EnergyForm[];
  speicher?: "Akku" | "Batterie";
  /** Energieflussdiagramm für die Auflösung */
  fluss: () => Chain;
}

const kasten = (name: string, env: EnergyForm[] = [], extra: Partial<FlowBox> = {}): FlowBox => ({ name, picture: "", ...(env.length ? { env } : {}), ...extra });
const AKKU: FlowBox = { name: "Akku", storage: true, picture: "batterie" };
const motorKette = (): Chain => ["chemisch", AKKU, "elektrisch", boxOf(G.motor), "bewegung"];

/** Geräte mit Bild (Bildnamen laut Absprache; „ventilator“ hat noch kein Bild und fehlt deshalb) */
export const GERAETE: Geraet[] = [
  { id: "foehn", name: "Föhn", det: "der", ein: "elektrisch", ziel: ["thermisch", "bewegung"], umg: ["schall"], fluss: () => ["elektrisch", kasten("Föhn", ["schall"]), ["thermisch", "bewegung"]] },
  { id: "heizluefter", name: "Heizlüfter", det: "der", ein: "elektrisch", ziel: ["thermisch", "bewegung"], umg: ["schall"], fluss: () => ["elektrisch", kasten("Heizlüfter", ["schall"]), ["thermisch", "bewegung"]] },
  { id: "wasserkocher", name: "Wasserkocher", det: "der", ein: "elektrisch", ziel: ["thermisch"], umg: [], fluss: () => ["elektrisch", boxOf(G.wasserkocher), "thermisch"] },
  { id: "toaster", name: "Toaster", det: "der", ein: "elektrisch", ziel: ["thermisch"], umg: [], fluss: () => ["elektrisch", kasten("Toaster"), "thermisch"] },
  { id: "buegeleisen", name: "Bügeleisen", det: "das", ein: "elektrisch", ziel: ["thermisch"], umg: [], fluss: () => ["elektrisch", kasten("Bügeleisen"), "thermisch"] },
  { id: "mixer", name: "Mixer", det: "der", ein: "elektrisch", ziel: ["bewegung"], umg: ["thermisch", "schall"], fluss: () => ["elektrisch", kasten("Mixer", ["thermisch", "schall"]), "bewegung"] },
  { id: "radio", name: "Radio", det: "das", ein: "elektrisch", ziel: ["schall"], umg: ["thermisch"], fluss: () => ["elektrisch", kasten("Radio", ["thermisch"]), "schall"] },
  { id: "lautsprecher-ab", name: "Lautsprecher", det: "der", ein: "elektrisch", ziel: ["schall"], umg: ["thermisch"], fluss: () => ["elektrisch", boxOf(G.lautsprecher), "schall"] },
  { id: "fernseher", name: "Fernseher", det: "der", ein: "elektrisch", ziel: ["strahlung", "schall"], umg: ["thermisch"], fluss: () => ["elektrisch", kasten("Fernseher", ["thermisch"]), ["strahlung", "schall"]] },
  { id: "led", name: "LED", det: "die", ein: "elektrisch", ziel: ["strahlung"], umg: ["thermisch"], fluss: () => ["elektrisch", boxOf(G.led), "strahlung"] },
  { id: "tuerklingel", name: "Türklingel", det: "die", ein: "elektrisch", ziel: ["schall"], umg: [], fluss: () => ["elektrisch", kasten("Türklingel"), "schall"] },
  { id: "gasherd", name: "Gasherd", det: "der", ein: "chemisch", ziel: ["thermisch"], umg: [], fluss: () => ["chemisch", kasten("Gasherd"), "thermisch"] },
  { id: "kerze-ab", name: "Kerze", det: "die", ein: "chemisch", ziel: ["thermisch", "strahlung"], umg: [], fluss: () => ["chemisch", boxOf(G.kerze), ["thermisch", "strahlung"]] },
  { id: "automotor", name: "Automotor", det: "der", ein: "chemisch", ziel: ["bewegung"], umg: ["thermisch", "schall"], fluss: () => ["chemisch", kasten("Automotor", ["thermisch", "schall"]), "bewegung"] },
  { id: "taschenlampe", name: "Taschenlampe", det: "die", ein: "chemisch", ziel: ["strahlung"], umg: ["thermisch"], speicher: "Batterie", fluss: () => chainOf(kette("taschenlampe")) },
  { id: "akkuschrauber", name: "Akkuschrauber", det: "der", ein: "chemisch", ziel: ["bewegung"], umg: ["thermisch", "schall"], speicher: "Akku", fluss: motorKette },
  { id: "elektroauto", name: "Elektroauto", det: "das", ein: "chemisch", ziel: ["bewegung"], umg: ["thermisch", "schall"], speicher: "Akku", fluss: motorKette },
  { id: "kurbeltaschenlampe", name: "Kurbeltaschenlampe", det: "die", ein: "bewegung", ziel: ["strahlung"], umg: ["thermisch", "schall"], fluss: () => ["bewegung", boxOf(G.dynamo), "elektrisch", boxOf(G.lampe), "strahlung"] },
  { id: "fahrraddynamo", name: "Fahrraddynamo", det: "der", ein: "bewegung", ziel: ["elektrisch"], umg: ["thermisch", "schall"], fluss: () => ["bewegung", boxOf(G.dynamo), "elektrisch"] },
  { id: "turbine", name: "Turbine", det: "die", ein: "thermisch", ziel: ["bewegung"], umg: ["thermisch", "schall"], fluss: () => ["thermisch", kasten("Turbine", ["thermisch", "schall"]), "bewegung"] },
  { id: "mikrofon", name: "Mikrofon", det: "das", ein: "schall", ziel: ["elektrisch"], umg: ["thermisch"], fluss: () => ["schall", kasten("Mikrofon", ["thermisch"]), "elektrisch"] },
];

/** Bildnamen, die es laut Absprache unter public/bilder gibt */
export const BILD_NAMEN = ["foehn", "wasserkocher", "buegeleisen", "mixer", "akkuschrauber", "mikrofon", "pflanze", "gasherd", "heizluefter", "automotor", "turbine", "radio", "fernseher", "elektroauto", "fahrraddynamo", "tuerklingel", "kuehlschrank", "led", "toaster", "taschenlampe", "kurbeltaschenlampe", "kerze-ab", "lautsprecher-ab"] as const;

export type HinweisArt = "ein" | "ziel" | "umg" | "speicher";
/** Ein Hinweis: der Text und wann ein Gerät dazu passt (exakt = genau diese Menge; weit = enthält die genannten Energiearten) */
export interface Hinweis { art: HinweisArt; text: string; exakt: (g: Geraet) => boolean; weit: (g: Geraet) => boolean; teile?: (string | { bold: string })[] }

/**
 * Welche Energieart ein Hinweis „Ich nehme … auf“ meint: Die Taschenlampe ist ein Gerät mit Batterie. Die Lampe darin bekommt elektrische Energie von
 * der Batterie; „Ich nehme chemische Energie auf“ nennt man bei ihr nicht (sie bekommt stattdessen den Hinweis „In mir steckt eine Batterie“).
 */
export const einHinweisArt = (g: Geraet): EnergyForm => (g.speicher ? "elektrisch" : g.ein);

const both = (art: HinweisArt, textOf: string, test: (g: Geraet) => boolean): Hinweis => ({ art, text: textOf, exakt: test, weit: test });
const hEin = (f: EnergyForm): Hinweis => both("ein", `Ich nehme ${E(f)} auf.`, (g) => einHinweisArt(g) === f);
const hZiel = (set: EnergyForm[]): Hinweis => ({ art: "ziel", text: set.length === 1 ? `Mein einziges Ziel ist ${E(set[0])}.` : `Meine Ziele sind ${listWords(set.map(E))}.`, exakt: (g) => sameSet(g.ziel, set), weit: (g) => sameSet(g.ziel, set) });
const hUmg = (set: EnergyForm[]): Hinweis => ({
  art: "umg",
  // Nie „Nebenbei strömt keine Energie in die Umgebung“: fachlich schief (auch Toaster und Kerze geben Energie ab). Geräte ohne Nebenstrom bekommen keinen Umgebungs-Hinweis.
  // Rückmeldung eines Kindes: „nur … in die Umgebung“ deutlicher, damit man bei thermischer Energie nicht ein Gerät wählt, dessen Ziel sie ist (Föhn, Bügeleisen)
  text: set.length === 1 ? `Nebenbei strömt nur ${E(set[0])} in die Umgebung. Sie ist nicht mein Ziel.` : `Nebenbei strömen nur ${listWords(set.map(E))} in die Umgebung. Sie sind nicht mein Ziel.`,
  teile: set.length === 1
    ? ["Nebenbei strömt ", { bold: "nur" }, ` ${E(set[0])} `, { bold: "in die Umgebung" }, ". Sie ist nicht mein Ziel."]
    : ["Nebenbei strömen ", { bold: "nur" }, ` ${listWords(set.map(E))} `, { bold: "in die Umgebung" }, ". Sie sind nicht mein Ziel."],
  exakt: (g) => sameSet(g.umg, set),
  weit: (g) => sameSet(g.umg, set),
});
const hSpeicher = (s: "Akku" | "Batterie"): Hinweis => both("speicher", s === "Akku" ? "In mir steckt ein Akku." : "In mir steckt eine Batterie.", (g) => g.speicher === s);

/** der Hinweis dieser Art, der auf das Gerät passt (null: gibt es nicht) */
function hinweisVon(g: Geraet, art: HinweisArt): Hinweis | null {
  switch (art) {
    case "ein": return g.speicher ? hSpeicher(g.speicher) : hEin(g.ein);
    case "ziel": return hZiel(g.ziel);
    case "umg": return g.umg.length ? hUmg(g.umg) : null;
    case "speicher": return g.speicher ? hSpeicher(g.speicher) : null;
  }
}

/** alle Hinweise, die es gibt (Text → Hinweis), für den Selbsttest */
export function alleHinweise(): Map<string, Hinweis> {
  const out = new Map<string, Hinweis>();
  const add = (h: Hinweis | null) => { if (h) out.set(h.text, h); };
  for (const g of GERAETE) for (const art of ["ein", "ziel", "umg", "speicher"] as const) add(hinweisVon(g, art));
  return out;
}

const ENERGIE_ARTEN: HinweisArt[] = ["ein", "ziel", "umg"];

/**
 * Geräte, bei denen das Kind den Schall nicht ableiten kann (Kurbeltaschenlampe, Fahrraddynamo surren nur leise): Sie bekommen keinen Umgebungs-Hinweis,
 * und sie werden nie an einem Umgebungs-Hinweis geprüft (weder ausgeschieden noch bestätigt). So folgt jeder Ausschluss aus dem, was das Kind wissen kann.
 */
export const SCHALL_UNKLAR: readonly string[] = ["kurbeltaschenlampe", "fahrraddynamo"];

/** Ähnlichkeit als Zahl (für Stufe 3: möglichst ähnliche Geräte als Mitspieler) */
const aehnlichkeit = (a: Geraet, b: Geraet) => (a.ein === b.ein ? 2 : 0) + (a.ziel.some((f) => b.ziel.includes(f)) ? 2 : 0) + (a.umg.some((f) => b.umg.includes(f)) ? 1 : 0);

/**
 * Wer-bin-ich-Aufgabe: Karten, Zielgerät und die Hinweise (drei, bei Geräten ohne Nebenstrom nur zwei: Alle Hinweise nennen Energie). Jede Karte passt zu jedem Hinweis eindeutig oder nicht (Gerätetabelle, `exakt`).
 * Schrittweise Ausschließen: Hinweis 1 lässt eine Teilmenge der Karten übrig, Hinweis 2 eine kleinere, Hinweis 3 genau das gesuchte Gerät.
 */
export interface WerBinIch { cards: Geraet[]; target: Geraet; hints: Hinweis[] }

/** Karten, die zu den ersten k Hinweisen alle passen */
export function uebrig(cards: readonly Geraet[], hints: readonly Hinweis[], k: number): Geraet[] {
  return cards.filter((g) => hints.slice(0, k).every((h) => h.exakt(g)));
}

/** Anzahl der Karten je Stufe: leicht 4, mittel 6, schwer 6 */
export const KARTEN_ANZAHL: Record<Level, number> = { 1: 4, 2: 6, 3: 6 };

/**
 * Erfüllt die Auswahl die Regeln? Hinweis 1 streicht mindestens eine Karte und lässt bei drei Hinweisen mindestens drei, bei zwei mindestens zwei übrig,
 * Hinweis 2 streicht wieder mindestens eine und lässt (bei drei Hinweisen) mindestens zwei, der letzte Hinweis lässt genau das gesuchte Gerät.
 */
export function werBinIchGueltig(w: WerBinIch): boolean {
  const m = w.hints.length;
  if (m < 2 || m > 3 || !w.cards.includes(w.target)) return false;
  const c = w.hints.map((_, k) => uebrig(w.cards, w.hints, k + 1));
  if (c[m - 1].length !== 1 || c[m - 1][0] !== w.target) return false;
  let davor = w.cards.length;
  for (let k = 0; k < m - 1; k++) {
    if (c[k].length < (k === 0 && m === 3 ? 3 : 2) || c[k].length >= davor) return false;
    davor = c[k].length;
  }
  return c[m - 1].length < davor;
}

function waehle(level: Level, rng: Rng): WerBinIch {
  const n = KARTEN_ANZAHL[level];
  // erst das gesuchte Gerät (gleichverteilt), dann Hinweise würfeln und die Karten gezielt dazu zusammenstellen
  for (const target of shuffled(rng, GERAETE)) {
    const others = GERAETE.filter((g) => g !== target);
    for (let attempt = 0; attempt < 40; attempt++) {
      // Geräte ohne Nebenstrom (Toaster, Gasherd, Türklingel …) und mit unklarem Schall bekommen keinen Umgebungs-Hinweis: Sie haben nur zwei Hinweise
      const arts = shuffled(rng, ENERGIE_ARTEN.filter((a) => a !== "umg" || (target.umg.length > 0 && !SCHALL_UNKLAR.includes(target.id))));
      const hints = arts.map((art) => hinweisVon(target, art));
      if (hints.some((h) => !h)) break;
      if (new Set(hints.map((h) => h!.text)).size !== hints.length) continue;
      const m = hints.length;
      // Mitspieler nach dem Hinweis, an dem sie ausscheiden: A = passen zu allen außer dem letzten, B = passen zu 1, nicht zu 2; C = passen nicht zu 1
      // Kurbeltaschenlampe und Fahrraddynamo dürfen nur mitspielen, wenn kein Hinweis, den das Kind für sie prüft, ein Umgebungs-Hinweis ist
      // (sie scheiden an Hinweis 1 (C), 2 (B) oder 3 (A) aus und werden bis dahin an jedem Hinweis geprüft)
      const umgAt = hints.findIndex((h) => h!.art === "umg");
      const mitspieler = (ausAt: number) => (g: Geraet) => !SCHALL_UNKLAR.includes(g.id) || umgAt < 0 || umgAt > ausAt;
      const order = (list: Geraet[]) => (level === 3 ? shuffled(rng, list).sort((x, y) => aehnlichkeit(target, y) - aehnlichkeit(target, x)) : shuffled(rng, list));
      const passt = (g: Geraet, k: number) => hints.slice(0, k).every((h) => h!.exakt(g));
      // erst mischen, dann streichen: Aufgaben ohne diese Geräte behalten ihre Zufallsfolge
      const A = m === 3 ? order(others.filter((g) => passt(g, 2) && !hints[2]!.exakt(g))).filter(mitspieler(2)) : [];
      const B = order(others.filter((g) => passt(g, 1) && !hints[1]!.exakt(g))).filter(mitspieler(1));
      const C = order(others.filter((g) => !hints[0]!.exakt(g))).filter(mitspieler(0));
      const mixes: [number, number, number][] = [];
      if (m === 3) {
        for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) {
          const c = n - 1 - a - b;
          if (c >= 1 && a <= A.length && b <= B.length && c <= C.length && (n > 4 || (a === 1 && b === 1))) mixes.push([a, b, c]);
        }
      } else {
        for (let b = 1; b <= 3; b++) {
          const c = n - 1 - b;
          if (c >= 1 && b <= B.length && c <= C.length) mixes.push([0, b, c]);
        }
      }
      if (!mixes.length) continue;
      const [a, b, c] = pick(rng, mixes);
      const w = { cards: shuffled(rng, [target, ...A.slice(0, a), ...B.slice(0, b), ...C.slice(0, c)]), target, hints: hints as Hinweis[] };
      if (werBinIchGueltig(w)) return w;
    }
  }
  throw new Error("kein passender Zufallswert");
}

const image = (g: Geraet): Content => ({ t: "image", src: `/bilder/${g.id}.webp`, alt: g.name, width: 120, align: "center", frame: false });
const art = (g: Geraet) => `${g.det} ${g.name}`;

/** Wortformen zu einem Gerät (für Denkanstöße ohne Lösung) */
const AKK = { der: "den", die: "die", das: "das" } as const;
const ER = { der: "er", die: "sie", das: "es" } as const;
const IHM = { der: "ihm", die: "ihr", das: "ihm" } as const;
const SEIN = { der: "sein", die: "ihr", das: "sein" } as const;

/** Denkanstoß zu einer Karte und einem Hinweis: fragt nach dem, was zu prüfen ist, und nennt weder die Lösung noch ob die Karte passt */
function denkanstoss(c: Geraet, h: Hinweis, auch = false): string {
  const wer = `${AKK[c.det]} ${c.name}`;
  const kopf = auch ? `Prüfe auch ${wer}` : `Prüfe ${wer}`;
  switch (h.art) {
    case "ein": return `${kopf}: Was nimmt ${ER[c.det]} auf?`;
    case "ziel": return `${kopf}: Was ist ${SEIN[c.det]} Ziel?`;
    case "umg": return `${kopf}: Was strömt bei ${IHM[c.det]} nebenbei in die Umgebung?`;
    case "speicher": return `${kopf}: Steckt ein Speicher in ${IHM[c.det]}?`;
  }
}

/** „Beim Föhn“, „Bei der Kerze“ und „Im Föhn“, „In der Kerze“ */
const BEI = (c: Geraet) => (c.det === "die" ? `Bei der ${c.name}` : `Beim ${c.name}`);
const IN = (c: Geraet) => (c.det === "die" ? `In der ${c.name}` : `Im ${c.name}`);
/** Zusatz, warum ein Gerät mit zwei Zielen mehr als eines hat (nur Geräte, bei denen es nicht aus dem Namen folgt) */
const ZIELE_GRUND: Record<string, string> = {
  foehn: " Die Luft wird erwärmt und bewegt.",
  heizluefter: " Die Luft wird erwärmt und bewegt.",
  fernseher: " Er zeigt ein Bild und macht Ton.",
  "kerze-ab": " Sie leuchtet und wärmt.",
};

/** gleiche Sätze nur einmal („Die Luft wird erwärmt und bewegt.“ bei Föhn und Heizlüfter) */
const einmal = (t: string): string => { const seen = new Set<string>(); return (t.match(/[^.]+\.\s?/g) ?? [t]).filter((x) => { const k = x.trim(); if (seen.has(k)) return false; seen.add(k); return true; }).join("").trim(); };

/**
 * Sachsatz zu einer Karte und einem Hinweis: Was gilt bei dem Gerät, und passt es zum Hinweis? Steht nur im Lösungsweg und in der Rückmeldung nach dem
 * zweiten Versuch (nie in der ersten Rückmeldung) und bezieht sich nur auf diesen einen Hinweis.
 */
function fakt(c: Geraet, h: Hinweis): string {
  switch (h.art) {
    case "ein": return `${cap(art(c))} nimmt ${E(einHinweisArt(c))} auf.`;
    case "ziel": return c.ziel.length === 1
      ? `${BEI(c)} ist ${E(c.ziel[0])} das Ziel.`
      : `${BEI(c)} sind ${listWords(c.ziel.map(E))} die Ziele.${ZIELE_GRUND[c.id] ?? ""}`;
    case "umg": return c.umg.length
      ? `${BEI(c)} ${c.umg.length > 1 ? "strömen" : "strömt"} nebenbei ${listWords(c.umg.map(E))} in die Umgebung.`
      : `${BEI(c)} strömt in unserem Modell nebenbei nichts in die Umgebung.`;
    case "speicher": return c.speicher ? `${IN(c)} steckt ${c.speicher === "Akku" ? "ein Akku" : "eine Batterie"}.` : `${IN(c)} steckt weder ein Akku noch eine Batterie.`;
  }
}

/** Satz zur Auflösung: was das Gerät aufnimmt, abgibt und nebenbei in die Umgebung schickt */
function beschreibung(g: Geraet): string {
  const umg = g.umg.length ? ` Nebenbei ${g.umg.length > 1 ? "strömen" : "strömt"} ${listWords(g.umg.map(E))} in die Umgebung.` : "";
  // Taschenlampe: Gerät mit Batterie, die Lampe darin bekommt elektrische Energie von der Batterie
  if (g.id === "taschenlampe") return `${cap(art(g))} ist ein Gerät mit Batterie. Die Lampe darin bekommt elektrische Energie von der Batterie. Ihr Ziel ist ${listWords(g.ziel.map(E))}.${umg}`;
  if (g.speicher) return `${cap(art(g))} ist ein Gerät mit ${g.speicher === "Akku" ? "Akku" : "Batterie"}. Der Motor darin bekommt elektrische Energie vom ${g.speicher === "Akku" ? "Akku" : "Speicher"}. Sein Ziel ist ${listWords(g.ziel.map(E))}.${umg}`;
  return `${cap(art(g))} nimmt ${E(g.ein)} auf und gibt ${listWords(g.ziel.map(E))} ab.${umg}`;
}

const namen = (list: readonly Geraet[]) => listWords(list.map((g) => g.name));

function werBinIch(level: Level, rng: Rng): Gen {
  warm(rng, WARM.wer);
  const w = waehle(level, rng);
  const { cards, target, hints } = w;
  const flow: Content = { t: "flow", animate: "always", chain: target.fluss() };
  const m = hints.length;
  const sets = hints.map((_, k) => uebrig(cards, hints, k + 1));

  const steps: Step[] = hints.map((_, i) => {
    const shown = hints.slice(0, i + 1);
    // Schritt 1: alle Karten; Schritt 2: nur die Karten, die zu Hinweis 1 passen; Schritt 3: nur die, die zu Hinweis 1 und 2 passen
    const vorher = i === 0 ? cards : sets[i - 1];
    const richtig = sets[i];
    const options = vorher.map((g) => g.name);
    const hintNodes = shown.map((h, k) => (h.teile ? text({ bold: `Hinweis ${k + 1}:` }, " ", ...h.teile) : text({ bold: `Hinweis ${k + 1}:` }, ` ${h.text}`)));
    const h = hints[i];
    const letzter = i === m - 1;
    // `short` (erscheint erst nach dem zweiten Versuch im Lösungsweg) nennt die gewählte bzw. vergessene Karte und sagt, was bei ihr gilt
    const mistakes: NonNullable<ChoiceNode["mistakes"]> = vorher.flatMap((c, option) => {
      const passt = richtig.includes(c);
      const zuViel = { option, message: denkanstoss(c, h), tag: "Hinweis nicht beachtet", code: "wer.hinweis-uebersehen",
        short: letzter ? `${cap(ER[c.det])} passt nicht zu Hinweis ${i + 1}. ${fakt(c, h)}` : `Deine Wahl enthält ${AKK[c.det]} ${c.name}, aber ${ER[c.det]} passt nicht zu Hinweis ${i + 1}. ${fakt(c, h)}` };
      if (letzter) return passt ? [] : [zuViel];
      return passt
        ? [{ option, message: denkanstoss(c, h, true), tag: "Karte vergessen", code: "wer.karte-vergessen", short: `Deine Wahl lässt ${AKK[c.det]} ${c.name} aus, aber ${ER[c.det]} passt zu Hinweis ${i + 1}. ${fakt(c, h)}` }]
        : [zuViel];
    });
    const node: ChoiceNode = {
      t: "choice", options, answer: richtig.map((c) => vorher.indexOf(c)), cards: vorher.map((c) => image(c)),
      ...(letzter ? {} : { multiple: true }), mistakes,
    };
    const content: Content[] = [...hintNodes, node];
    const instruction = i === 0 ? "Tippe alle Karten an, die zu Hinweis 1 passen."
      : letzter ? `Tippe die Karte an, die auch zu Hinweis ${i + 1} passt.` : `Tippe alle Karten an, die auch zu Hinweis ${i + 1} passen.`;
    const hint = i === 0 ? "Prüfe die Karten der Reihe nach: Passt das Gerät zu dem, was der Hinweis sagt?"
      : letzter ? `Prüfe die letzten Karten: Welche passt auch zum ${i === 2 ? "dritten" : "zweiten"} Hinweis?`
        : "Prüfe die Karten, die noch übrig sind, der Reihe nach: Passt jede auch zum neuen Hinweis?";
    // Lösungsweg: nur dieser Schritt
    const worked: WorkedLine[] = [line(`Hinweis ${i + 1}`, `${h.text} Es passen: ${namen(richtig)}.`)];
    // warum die ausgeschiedenen Karten nicht passen (nur zu diesem Hinweis)
    const ausgeschieden = vorher.filter((c) => !richtig.includes(c));
    if (ausgeschieden.length) worked.push(line("Warum die anderen nicht passen", einmal(ausgeschieden.map((c) => fakt(c, h)).join(" "))));
    if (letzter) worked.push(line("Das Gerät", beschreibung(target), [flow]));
    const explanation = letzter
      ? `Nur ${art(target)} passt zu allen ${m === 3 ? "drei" : "zwei"} Hinweisen. Du hast alle Hinweise genau gelesen. ${beschreibung(target)}`
      : `Zu Hinweis ${i + 1} passen: ${namen(richtig)}.`;
    return step(instruction, content, hint, explanation, { worked });
  });
  return {
    context: `wer: ${target.name}`,
    intro: [text(`Ein Gerät beschreibt sich selbst. Du bekommst nacheinander ${m === 3 ? "drei" : "zwei"} Hinweise.`)],
    steps,
  };
}

const werBinIchBlock: BlockDef = { id: "wer-bin-ich", levels: [1, 2, 3], generate: (level, rng) => werBinIch(level, rng) };

// ===========================================================================
// N4 vorhersage

/** Wie hoch ist der höchste Punkt auf der anderen Seite (Umkehrpunkt nach dem ersten Durchgang)? Energien der Simulation dort. */
export function umkehrpunkt(scene: SceneId, options: SimOptions): { hoehe: number; bewegung: number; thermisch: number } | null {
  const sim = createSim(scene, options);
  const dt = 1 / 960;
  let moved = false, dir = 0;
  for (let i = 0; i < 960 * 90; i++) {
    sim.schritt(dt, false);
    if (scene === "flummi" || scene === "trampolin") {
      if (sim.phase === "kontakt") moved = true;
      if (moved && sim.phase === "flug" && sim.v <= 0) { const e = sim.energien(); return { hoehe: e.hoehe, bewegung: e.bewegung, thermisch: e.thermisch }; }
    } else {
      const v = sim.z.v;
      if (!moved && Math.abs(v) > 0.5) { moved = true; dir = Math.sign(v); }
      if (moved && Math.sign(v) !== dir) { const e = sim.energien(); return { hoehe: e.hoehe, bewegung: e.bewegung, thermisch: e.thermisch }; }
    }
    if (sim.fertig) return null;
  }
  return null;
}

/** Fällt der Wagen im Looping aus der Bahn (ohne Reibung)? */
export function wagenFaellt(startHeight: number): boolean {
  const sim = createSim("achterbahn", { startHeight });
  for (let i = 0; i < 240 * 30 && !sim.fertig; i++) sim.schritt(1 / 240, false);
  return !!sim.meldung;
}

/** halbe Kästchen; der Rest zur Summe `total` steht im Konto `rest` (T mit Reibung), die Summe bleibt exakt */
function halbe(werte: KontenWerte, total: number, accounts: KontoId[], rest: KontoId): number[] {
  const out = accounts.map((id) => (id === rest ? 0 : Math.max(0, Math.round((werte[id] ?? 0) * 2) / 2)));
  const sum = out.reduce((a, b) => a + b, 0);
  out[accounts.indexOf(rest)] = Math.max(0, Math.round((total - sum) * 10) / 10);
  return out;
}

type Frage = "hoch" | "viel" | "looping";
interface Szene {
  id: SceneId;
  wer: string;
  Wer: string;
  pro: string;
  Pro: string;
}
const SZENEN: Record<"skatepark" | "pendel" | "flummi", Szene> = {
  skatepark: { id: "skatepark", wer: "die Skaterin", Wer: "Die Skaterin", pro: "sie", Pro: "Sie" },
  pendel: { id: "pendel", wer: "die Pendelkugel", Wer: "Die Pendelkugel", pro: "sie", Pro: "Sie" },
  flummi: { id: "flummi", wer: "der Flummi", Wer: "Der Flummi", pro: "er", Pro: "Er" },
};

const HOCH = ["niedriger", "genauso hoch", "höher"];
const VIEL = ["weniger", "genauso viel", "mehr"];
const JANEIN = ["ja", "nein"];

/** Starthöhe als Satzteil */
const startText = (h: number) => (h === 4 ? "auf halber Höhe" : `in ${h} Kästchen Höhe`);
const bisText = (h: number) => (h === 4 ? "bis auf halbe Höhe" : `bis in ${h} Kästchen Höhe`);

/** Satz zum Start (ohne Reibung zu erwähnen); h = 8 ist die Standardhöhe ganz oben */
function startSatz(id: SceneId, h: number, rng: Rng): string {
  const oben = h === 8;
  switch (id) {
    case "skatepark": return pick(rng, oben ? ["Die Skaterin startet ganz oben.", "Die Skaterin rollt ganz oben los."] : [`Die Skaterin startet ${startText(h)} statt ganz oben.`, `Die Skaterin rollt nicht ganz oben, sondern ${startText(h)} los.`, `Heute startet die Skaterin ${startText(h)}, nicht ganz oben.`]);
    case "pendel": return pick(rng, oben ? ["Du ziehst die Pendelkugel ganz hoch und lässt sie los.", "Die Pendelkugel wird ganz nach oben gezogen und losgelassen."] : [`Du ziehst die Pendelkugel nur ${bisText(h)} hoch und lässt sie los.`, `Die Pendelkugel wird nur ${bisText(h)} hochgezogen und dann losgelassen.`, `Du hebst die Pendelkugel nur ${bisText(h)} an und lässt sie los.`]);
    default: return pick(rng, oben ? ["Der Flummi fällt aus dem obersten Fach.", "Du lässt den Flummi aus dem obersten Fach fallen."] : [`Der Flummi fällt nicht aus dem obersten Fach, sondern aus ${h} Kästchen Höhe.`, `Du lässt den Flummi aus ${h} Kästchen Höhe fallen.`, `Du hältst den Flummi in ${h} Kästchen Höhe und lässt ihn los.`]);
  }
}
/** Satz, der sagt, dass nichts bremst (ohne das Wort „Reibung“) */
const glattSatz = (id: SceneId, rng: Rng): string => pick(rng, id === "skatepark" ? ["Die Bahn ist ganz glatt.", "Nichts bremst die Skaterin.", "Die Rollen laufen ganz ohne Bremse."] : id === "pendel" ? ["Nichts bremst die Kugel.", "Die Kugel schwingt völlig ungebremst.", "Der Faden bremst die Kugel nicht."] : ["Nichts bremst den Flummi.", "Der Flummi springt völlig ungebremst.", "Der Boden bremst den Flummi nicht."]);
const echtSatz = (rng: Rng): string => pick(rng, ["Diesmal ist es „wie in echt“.", "Jetzt läuft die Szene „wie in echt“.", "Dabei gilt „wie in echt“."]);
const frageHoch = (id: SceneId, rng: Rng): string => pick(rng, id === "flummi" ? ["Wie hoch springt er nach dem ersten Aufprall, verglichen mit seiner Fallhöhe?", "Wie hoch springt er nach dem Aufprall wieder hoch, verglichen mit seiner Fallhöhe?"] : id === "pendel" ? ["Wie hoch schwingt sie auf der anderen Seite, verglichen mit ihrem Start?", "Wie hoch kommt sie auf der anderen Seite hinauf, verglichen mit ihrem Start?"] : ["Wie hoch kommt sie auf der anderen Seite, verglichen mit ihrem Start?", "Wie hoch fährt sie auf der anderen Seite hinauf, verglichen mit ihrem Start?"]);

interface VorhersageFall {
  scene: SceneId;
  friction: boolean;
  startHeight?: number;
  frage: Frage;
  /** Fragetext (ohne „Reibung“) */
  text: string;
  options: string[];
  /** Index der wahren Antwort */
  wahr: number;
  /** Erklärungssätze: [richtig, Irrtum A, Irrtum B] samt Rückmeldung zu den Irrtümern */
  erklaerung?: { opts: [string, string, string]; hinweise: [string, string]; richtig: string; tipp: string };
  /** Konten zeichnen (Stufe 3) */
  konten?: { accounts: KontoId[]; total: number; stellen: { label: string; caption: string; answer: number[]; mistakes: KontenMistake[]; draw: boolean; fixed?: KontenWerte }[]; rund: boolean };
  showKonten: boolean;
}

function erklaerungHoch(s: Szene, wahr: string, level: Level): NonNullable<VorhersageFall["erklaerung"]> {
  const sie = s.pro;
  if (level === 1) {
    return {
      // drei gleich gebaute Sätze ähnlicher Länge: „Weil …, kommt sie …“ (die richtige Erklärung ist nicht länger als die Irrtümer)
      opts: [
        `Weil die Höhenenergie unten nur zu Bewegungsenergie wird und die Summe gleich bleibt, kommt ${sie} genauso hoch.`,
        `Weil unten der Schwung zur Höhenenergie noch dazukommt und die Summe größer wird, kommt ${sie} höher.`,
        `Weil die Energie auf dem Weg nach und nach weniger wird und die Summe kleiner wird, kommt ${sie} niedriger.`,
      ],
      hinweise: ["Oben kommt kein Schwung dazu. Zähle am Start und unten alle Energiearten zusammen und vergleiche.", "Hier bremst nichts. Auf dem Weg strömt keine Energie in die Umgebung."],
      richtig: `Die Energie bleibt gleich: Aus Höhenenergie wird Bewegungsenergie und wieder Höhenenergie. ${s.Pro} kommt ${wahr}.`,
      tipp: `Welche Energieart hat ${s.wer} ganz oben, welche ganz unten? Was passiert mit der Summe?`,
    };
  }
  return {
    // drei gleich gebaute Sätze ähnlicher Länge: „Die Summe aller Konten …, weil …“
    opts: [
      "Die Summe aller Konten bleibt gleich, weil oben die Bewegungsenergie wieder 0 ist und alles in der Höhenenergie steckt.",
      "Die Summe aller Konten wird größer, weil oben noch Bewegungsenergie übrig ist und zur Höhenenergie dazukommt.",
      `Die Summe aller Konten wird kleiner, weil Reibung ${s.wer} bremst und oben weniger Energie in der Höhe steckt.`,
    ],
    hinweise: [`Wie schnell ist ${s.wer} ganz oben, wenn ${s.pro} kurz stillsteht? Kann die Summe dadurch größer werden?`, "Hier ist alles ganz glatt, nichts bremst. Auf dem Weg strömt keine Energie in die Umgebung."],
    richtig: `Die Summe der Energie bleibt gleich. Oben ist die Bewegungsenergie 0 und alles steckt wieder in der Höhenenergie. ${s.Pro} kommt ${wahr}.`,
    tipp: "Rechne die Konten oben und am Start zusammen. Was ändert sich an der Summe?",
  };
}

function erklaerungViel(s: Szene): NonNullable<VorhersageFall["erklaerung"]> {
  const fall = s.id === "flummi" ? "beim Fallen" : s.id === "pendel" ? "beim Runterschwingen" : "beim Runterfahren";
  return {
    // drei gleich gebaute Sätze ähnlicher Länge: „Weil …, steckt unten … in der Bewegung als am Start in der Höhe.“
    opts: [
      `Weil ${fall} alle Höhenenergie zu Bewegungsenergie wird, steckt unten genauso viel in der Bewegung wie am Start in der Höhe.`,
      `Weil ${s.wer} unten am allerschnellsten ist, steckt dort noch mehr Energie in der Bewegung als am Start in der Höhe.`,
      `Weil ${s.pro} unten gar keine Höhenenergie mehr hat, steckt dort noch weniger Energie in der Bewegung als am Start in der Höhe.`,
    ],
    hinweise: ["Die Geschwindigkeit sagt, wie viel Bewegungsenergie da ist, nicht wie viel Energie insgesamt da ist. Was ist mit der Summe?", "Wohin ist die Höhenenergie gegangen, wenn die Höhe 0 ist? Zähle am Start und unten alle Konten zusammen."],
    richtig: `Die Höhenenergie vom Start steckt unten ganz in der Bewegungsenergie. Es ist genauso viel.`,
    tipp: "Vergleiche die Summe der Konten am Start und unten.",
  };
}

function erklaerungLooping(h: number, faellt: boolean): NonNullable<VorhersageFall["erklaerung"]> {
  if (faellt) {
    return {
      // drei gleich gebaute Sätze ähnlicher Länge: „Weil …, …“
      opts: [
        "Weil der Wagen so hoch startet wie der Looping, steckt oben alles in der Höhenenergie und er fällt heraus.",
        "Weil der Wagen unten viel Bewegungsenergie hat, reicht sie bis ganz nach oben und er bleibt auf der Bahn.",
        "Weil gleiche Höhe gerade so reicht, kommt der Wagen oben an und rollt einfach auf der Bahn weiter.",
      ],
      hinweise: ["Oben im Looping hat der Wagen auch Höhenenergie. Prüfe, wie viel Bewegungsenergie dann noch übrig ist.", "Oben müsste der Wagen noch Bewegungsenergie haben, sonst bleibt er nicht auf der Bahn. Prüfe, wie viel übrig bleibt."],
      richtig: "Oben im Looping steckt die ganze Energie in der Höhenenergie, für die Bewegung bleibt nichts übrig. Der Wagen fällt heraus.",
      tipp: "Wie viel Höhenenergie hat der Wagen oben im Looping? Wie viel Energie hat er insgesamt?",
    };
  }
  const rest = h - 4;
  return {
    // drei gleich gebaute Sätze ähnlicher Länge: „Weil …, …“
    opts: [
      `Weil oben von den ${h} Kästchen nur 4 in der Höhenenergie stecken, bleiben ${rest} für die Bewegung und er bleibt auf der Bahn.`,
      "Weil der Wagen bei jedem Start über dem Looping oben viel zu schnell ist, fällt er heraus und bleibt nicht auf der Bahn.",
      "Weil die Höhenenergie oben schon reicht, braucht der Wagen dort keine Bewegungsenergie und bleibt auf der Bahn.",
    ],
    hinweise: ["Je mehr Bewegungsenergie oben übrig ist, desto sicherer bleibt der Wagen auf der Bahn.", "Oben auf dem Kopf stehend braucht der Wagen Bewegungsenergie, sonst fällt er heraus."],
    richtig: `Von den ${h} Kästchen steckt oben 4 in der Höhenenergie, die übrigen ${rest} in der Bewegung. Der Wagen bleibt auf der Bahn.`,
    tipp: "Wie viele Kästchen bleiben für die Bewegung übrig, wenn du die Höhenenergie oben abziehst?",
  };
}

/** Fälle der Stufen 1 und 2: ohne Reibung */
function fallEinfach(level: Level, rng: Rng): VorhersageFall {
  // Stufe 2: auch Achterbahn und die Bewegungsenergie unten
  if (level === 2 && rng() < 0.3) {
    const ja = rng() < 0.4;
    const h = ja ? pick(rng, [6, 7]) : 4;
    const d = h - 4;
    return {
      scene: "achterbahn", friction: false, startHeight: h, frage: "looping", showKonten: false,
      text: ja ? pick(rng, [`Der Wagen startet ${d} Kästchen höher als der höchste Punkt des Loopings. Schafft er den Looping?`, `Der höchste Punkt des Loopings ist 4 Kästchen hoch. Der Wagen startet in ${h} Kästchen Höhe. Schafft er den Looping?`]) : pick(rng, ["Der Wagen startet genau so hoch wie der höchste Punkt des Loopings. Schafft er den Looping?", "Der höchste Punkt des Loopings ist 4 Kästchen hoch. Der Wagen startet auch in 4 Kästchen Höhe. Schafft er den Looping?"]),
      options: JANEIN, wahr: wagenFaellt(h) ? 1 : 0,
      erklaerung: erklaerungLooping(h, wagenFaellt(h)),
    };
  }
  const s = SZENEN[pick(rng, ["skatepark", "pendel", "flummi"] as const)];
  const h = pick(rng, [3, 4, 5, 6, 7]);
  const viel = level === 2 && rng() < 0.4;
  const start = startSatz(s.id, h, rng);
  const glatt = glattSatz(s.id, rng);
  if (!viel) {
    const e = umkehrpunkt(s.id, { startHeight: h });
    const wahr = !e ? -1 : Math.abs(e.hoehe - h) < 0.15 ? 1 : e.hoehe < h ? 0 : 2;
    return { scene: s.id, friction: false, startHeight: h, frage: "hoch", text: `${start} ${glatt} ${frageHoch(s.id, rng)}`, options: HOCH, wahr, erklaerung: erklaerungHoch(s, HOCH[wahr], level), showKonten: false };
  }
  const wo = s.id === "flummi" ? "kurz vor dem Aufprall" : "ganz unten";
  const bottom = energiesAt(s.id, s.id === "flummi" ? "3" : "C", { startHeight: h });
  const wahr = !bottom ? -1 : Math.abs((bottom.B ?? 0) - h) < 0.15 ? 1 : (bottom.B ?? 0) < h ? 0 : 2;
  return {
    scene: s.id, friction: false, startHeight: h, frage: "viel", showKonten: true,
    text: `${start} ${glatt} Wie viel Bewegungsenergie hat ${s.wer} ${wo}, verglichen mit ${s.id === "flummi" ? "seiner" : "ihrer"} Höhenenergie am Start?`,
    options: VIEL, wahr, erklaerung: erklaerungViel(s),
  };
}

/** Stufe 3: Konten an zwei Stellen zeichnen, mit und ohne Reibung („wie in echt“) */
function fallKonten(rng: Rng): VorhersageFall {
  const wahl = pick(rng, ["skatepark", "pendel", "flummi", "achterbahn"] as const);
  if (wahl === "achterbahn") {
    const h = pick(rng, [6, 7]);
    const b = energiesAt("achterbahn", "B", { startHeight: h }) ?? {};
    const c = energiesAt("achterbahn", "C", { startHeight: h }) ?? {};
    const accounts: KontoId[] = ["H", "B"];
    const vals = (w: KontenWerte) => accounts.map((id) => Math.round((w[id] ?? 0) * 2) / 2);
    return {
      scene: "achterbahn", friction: false, startHeight: h, frage: "looping", showKonten: false,
      text: pick(rng, [`Der Wagen startet ${h - 4} Kästchen höher als der höchste Punkt des Loopings. Schafft er den Looping?`, `Der höchste Punkt des Loopings ist 4 Kästchen hoch. Der Wagen startet in ${h} Kästchen Höhe. Schafft er den Looping?`]),
      options: JANEIN, wahr: wagenFaellt(h) ? 1 : 0,
      konten: {
        accounts, total: h, rund: false,
        stellen: [
          { label: "1", caption: "am Start", answer: accounts.map((id) => (id === "H" ? h : 0)), mistakes: [], draw: false, fixed: { H: h } },
          { label: "2", caption: "unten vor dem Looping", answer: vals(b), mistakes: [{ values: [h, 0], message: "Unten vor dem Looping ist die Höhe 0. Dort kann keine Höhenenergie mehr stecken.", tag: "Start übernommen", code: "konten.andere-stelle" }], draw: true },
          { label: "3", caption: "oben im Looping", answer: vals(c), mistakes: [{ values: [0, h], message: "Oben im Looping ist der Wagen hoch. Dort steckt ein Teil der Energie in der Höhenenergie.", tag: "Höhenenergie vergessen", code: "konten.fehlt" }], draw: true },
        ],
      },
    };
  }
  const s = SZENEN[wahl];
  const friction = rng() < 0.5;
  const h = friction ? pick(rng, [6, 7, 8]) : pick(rng, [4, 5, 6, 7]);
  const accounts: KontoId[] = friction ? ["H", "B", "T"] : ["H", "B"];
  const rest: KontoId = friction ? "T" : "B";
  const opts: SimOptions = { startHeight: h, friction };
  const unten = energiesAt(s.id, s.id === "flummi" ? "3" : "C", opts) ?? {};
  const top = umkehrpunkt(s.id, opts);
  const topWerte: KontenWerte = { H: top?.hoehe ?? 0, B: 0, T: top?.thermisch ?? 0 };
  const bottomAns = halbe(unten, h, accounts, rest);
  const topAns = halbe(topWerte, h, accounts, rest);
  const wahr = top && Math.abs(top.hoehe - h) < 0.15 ? 1 : 0;
  const startAns = accounts.map((id) => (id === "H" ? h : 0));
  const start = startSatz(s.id, h, rng);
  const bedingung = friction ? echtSatz(rng) : glattSatz(s.id, rng);
  const frage = frageHoch(s.id, rng);
  const ortUnten = s.id === "flummi" ? "kurz vor dem Aufprall" : "ganz unten";
  const ortOben = s.id === "flummi" ? "höchster Punkt nach dem Aufprall" : "oben auf der anderen Seite";
  const without = (list: KontenMistake[], answer: number[]) => list.filter((m) => !m.values.every((v, i) => Math.abs(v - answer[i]) < 1e-9));
  const stelleUnten = without([{ values: startAns, message: `${cap(ortUnten)} ist die Höhe 0. Dort kann keine Höhenenergie mehr stecken.`, tag: "Start übernommen", code: "konten.andere-stelle" }], bottomAns);
  const stelleOben = without(friction
    ? [{ values: startAns, message: "Auf dem Weg ist ein Teil der Energie zu thermischer Energie geworden. Oben ist nicht mehr alles Höhenenergie.", tag: "T vergessen", code: "konten.t-fehlt" }]
    : [{ values: accounts.map((id) => (id === "B" ? h : 0)), message: "Oben steht der Körper kurz still. Dann ist die Bewegungsenergie 0.", tag: "Bewegung statt Höhe", code: "konten.umkehrpunkt" }], topAns);
  return {
    scene: s.id, friction, startHeight: h, frage: "hoch", showKonten: false,
    text: `${start} ${bedingung} ${frage}`,
    options: HOCH, wahr,
    konten: {
      accounts, total: h, rund: friction,
      stellen: [
        { label: "1", caption: "am Start", answer: startAns, mistakes: [], draw: false, fixed: { H: h } },
        { label: "2", caption: ortUnten, answer: bottomAns, mistakes: stelleUnten, draw: true },
        { label: "3", caption: ortOben, answer: topAns, mistakes: stelleOben, draw: true },
      ],
    },
  };
}

/** Szenenknoten */
const szeneNode = (f: VorhersageFall, extra: Partial<BewegungContent> = {}): Content => ({
  t: "bewegung", scene: f.scene,
  ...(f.friction ? { friction: true } : {}),
  ...(f.startHeight !== undefined ? { startHeight: f.startHeight } : {}),
  marks: false, ...(f.showKonten ? { showKonten: true } : {}),
  ...extra,
});

const FRAGE_HINWEIS: Record<Frage, string> = {
  hoch: "Wähle, was du erwartest. Hier zählt nichts als Fehler.",
  viel: "Wähle, was du erwartest. Hier zählt nichts als Fehler.",
  looping: "Wähle, was du erwartest. Hier zählt nichts als Fehler.",
};

/** halbe Kästchen als Zahl mit Komma („4,5“) */
const halbKaestchen = (x: number) => kaestchenText(Math.round(x * 2) / 2);

/**
 * Was die Simulation zeigt, mit dem Wert aus der Simulation („Schau auf den Zollstock: Der Flummi kommt wieder bei 3 Kästchen an.“).
 * Steht im Korrekturschritt, wenn jemand etwas anderes beobachtet hat. Für Schritte mit Konten und für den Looping jeweils der passende Wert.
 */
export function beobachtungKonkret(f: VorhersageFall): string {
  const s = f.scene === "flummi" || f.scene === "pendel" || f.scene === "skatepark" ? SZENEN[f.scene] : undefined;
  const opts: SimOptions = { ...(f.startHeight !== undefined ? { startHeight: f.startHeight } : {}), friction: f.friction };
  if (f.frage === "looping") return wagenFaellt(f.startHeight ?? 0) ? "Schau auf den Wagen im Looping: Oben kann er sich nicht mehr auf der Bahn halten." : "Schau auf den Wagen im Looping: Er kommt oben an und bleibt auf der Bahn.";
  if (!s) return "";
  if (f.frage === "viel") {
    const bottom = energiesAt(s.id, s.id === "flummi" ? "3" : "C", opts);
    return bottom ? `Schau auf die Säulen: ${s.Wer} hat unten ${halbKaestchen(bottom.B ?? 0)} Kästchen Bewegungsenergie. Am Start waren es ${kaestchenText(f.startHeight ?? 8)} Kästchen Höhenenergie.` : "";
  }
  const top = umkehrpunkt(s.id, opts);
  if (!top) return "";
  return `Schau auf den Zollstock: ${s.Wer} kommt ${s.id === "flummi" ? "wieder" : "auf der anderen Seite"} bei ${halbKaestchen(top.hoehe)} Kästchen an. Am Start waren es ${kaestchenText(f.startHeight ?? 8)} Kästchen.`;
}

function vorhersage(level: Level, rng: Rng): Gen {
  warm(rng, WARM.vorhersage);
  const f = level === 3 ? fallKonten(rng) : fallEinfach(level, rng);
  if (f.wahr < 0) throw new Error("Simulation zeigt keine Antwort");
  const freeChoice = (answer: number): ChoiceNode => ({ t: "choice", options: [...f.options], answer: [answer], free: true });
  const wahrText = f.options[f.wahr];

  // Schritt 1: Vorhersage (ohne Wertung)
  const s0 = step(
    "Tippe an, was du erwartest.",
    [szeneNode(f, { noPlay: true }), text(f.text), freeChoice(Math.floor(rng() * f.options.length))],
    FRAGE_HINWEIS[f.frage],
    `Das war deine Vorhersage. Gleich siehst du, was in der Simulation passiert.`,
    { worked: [line("Vorhersage", "Hier gibt es kein Richtig und kein Falsch. Du sagst voraus, was du erwartest, und prüfst es danach."), line("Beobachten", "Im nächsten Schritt spielst du die Simulation ab und liest am Zollstock ab.")] },
  );
  // Schritt 2: Abspielen und beobachten (gewertet: richtig ist, was die Simulation zeigt; falsche Wahl = Fehlversuch mit Denkanstoß ohne Lösung)
  const beob = f.frage === "looping" ? "Spiele die Simulation ab und tippe an, ob der Wagen den Looping geschafft hat." : f.frage === "viel" ? "Spiele die Simulation ab und tippe an, wie viel Bewegungsenergie ganz unten steckt." : "Spiele die Simulation ab und tippe an, wie hoch sie wirklich kommt.";
  const szene = f.scene === "flummi" || f.scene === "pendel" || f.scene === "skatepark" ? SZENEN[f.scene] : undefined;
  const nochmal = f.frage === "looping" ? "Spiel die Simulation noch einmal ab und achte auf den höchsten Punkt des Loopings."
    : f.frage === "viel" ? "Spiel die Simulation noch einmal ab und schau auf die Säulen ganz unten."
      : `Spiel die Simulation noch einmal ab und schau auf den Zollstock, wo ${szene?.pro ?? "sie"} umkehrt.`;
  const beobNode: ChoiceNode = {
    t: "choice", options: [...f.options], answer: [f.wahr],
    mistakes: f.options.flatMap((_, option) => (option === f.wahr ? [] : [{ option, message: nochmal, tag: "falsch beobachtet", code: "vorhersage.beobachtung" }])),
  };
  const s1 = step(
    beob,
    [szeneNode(f), text(f.frage === "looping" ? "Wie ist es ausgegangen?" : f.frage === "viel" ? "Die Säulen laufen mit. Vergleiche unten mit dem Start." : "Lies am Zollstock ab."), beobNode],
    "Spiele die Simulation so oft ab, wie du willst. Halte sie an, wenn du genau hinschauen willst.",
    `In der Simulation: ${wahrText}.`,
    { worked: [line("Beobachtung", `In der Simulation ist es so: ${wahrText}. ${beobachtungKonkret(f)}`)] },
  );
  // Schritt 3: Erklärung (wird gewertet), je nach Vorhersage mit der passenden Zeile davor
  const variant = (predicted: number): Step => {
    const zeilen: Content[] = [text(`Du hast gedacht: ${f.options[predicted]}. Es war: ${wahrText}.`)];
    if (predicted !== f.wahr) zeilen.push(text("Überraschend, oder? Genau dafür beobachten wir."));
    if (f.erklaerung && level < 3) {
      const e = f.erklaerung;
      const opts: Opt[] = [
        { label: e.opts[0], ok: true },
        { label: e.opts[1], ok: false, wrong: { message: e.hinweise[0], tag: "Irrtum" } },
        { label: e.opts[2], ok: false, wrong: { message: e.hinweise[1], tag: "Irrtum" } },
      ];
      const node = choiceOf(rng, opts);
      return {
        ...step(
          "Wähle den Satz, der erklärt, was du gesehen hast.",
          [...zeilen, text(f.frage === "looping" ? "Warum ist es so ausgegangen?" : "Warum ist es so?"), node],
          e.tipp, e.richtig,
          { worked: [line("Ergebnis", `Es war: ${wahrText}.`), line("Erklärung", e.richtig)], showIf: { step: 0, gap: 0, equals: [predicted] } },
        ),
      };
    }
    const k = f.konten!;
    const stellen: KontenStelle[] = k.stellen.map((s) => (s.draw
      ? { label: s.label, caption: s.caption, draw: { gap: "konten" as const, accounts: k.accounts, answer: s.answer, ...(k.rund ? { snap: 0.5 } : {}), ...(s.mistakes.length ? { mistakes: s.mistakes } : {}) } }
      : { label: s.label, caption: s.caption, values: s.fixed }));
    const rund = k.rund ? " Die Werte sind auf halbe Kästchen gerundet." : "";
    const konten: Content = { t: "konten", scale: 8, sum: true, accounts: k.accounts, stellen };
    const unten = k.stellen[1], oben = k.stellen[2];
    const werteText = (st: typeof unten) => k.accounts.map((id, i) => `${id} ${kaestchenText(st.answer[i])}`).join(" · ");
    return step(
      "Zeichne die Säulen an Stelle 2 und an Stelle 3.",
      [...zeilen, text("Wo steckt die Energie? Die Summe aller Säulen an einer Stelle ist immer " + kaestchenText(k.total) + " Kästchen." + rund), szeneNode(f), konten],
      k.accounts.includes("T") ? "Wie hoch ist der Körper an der Stelle? Wie schnell? Wie viel Energie ist schon in die Umgebung gekommen?" : "Wie hoch ist der Körper an der Stelle? Wie schnell? Rechne die Summe nach.",
      `Stelle 2 (${unten.caption}): ${werteText(unten)}. Stelle 3 (${oben.caption}): ${werteText(oben)}. Summe jeweils ${kaestchenText(k.total)}.`,
      {
        worked: [
          line("Höhe ablesen", `Am Start steckt alles in der Höhenenergie: H = ${kaestchenText(k.total)}. Ganz unten ist die Höhe 0, an den anderen Stellen liest du die Höhe am Zollstock ab.`),
          line(`Stelle 2: ${unten.caption}`, `Hier ist ${werteText(unten)}. Die Summe bleibt ${kaestchenText(k.total)}.${rund}`),
          line(`Stelle 3: ${oben.caption}`, k.accounts.includes("T") ? `Hier ist ${werteText(oben)}. Ein Teil der Energie ist zu thermischer Energie geworden und steckt in der Umgebung.${rund}` : `Hier ist ${werteText(oben)}. Alles steckt wieder in der Höhenenergie, genauso viel wie am Start.`),
        ],
        showIf: { step: 0, gap: 0, equals: [predicted] },
      },
    );
  };
  const steps = [s0, s1, ...f.options.map((_, predicted) => variant(predicted))];
  return {
    context: `vorhersage: ${f.scene}${f.friction ? " wie in echt" : ""}`,
    steps,
  };
}

const vorhersageBlock: BlockDef = { id: "vorhersage", levels: [1, 2, 3], generate: (level, rng) => vorhersage(level, rng) };

// ===========================================================================
// N5 wer-hat-recht

const NAMEN_F = ["Mia", "Lea", "Emma", "Lina", "Hanna", "Ida", "Nele", "Zoe", "Ella", "Maja"];
const NAMEN_M = ["Ben", "Tim", "Finn", "Paul", "Noah", "Luis", "Emil", "Theo", "Ole", "Jonas"];

/** Sprechblase im Klassenchat: fetter Vorname, danach die Aussage (Alltagswörter erlaubt, nur hier) */
const bubble = (name: string, say: string): Content => ({ t: "text", bubble: true, parts: [{ bold: `${name}:` }, ` ${say}`] });

function zweiNamen(rng: Rng): [string, string] {
  const a = pick(rng, rng() < 0.5 ? NAMEN_F : NAMEN_M);
  const pool = [...NAMEN_F, ...NAMEN_M].filter((n) => n !== a && n[0] !== a[0]);
  return [a, pick(rng, pool)];
}

/** Auswahl der Begründungen: Der Fingerabdruck bleibt bei den früheren Wortlauten (GRUND_ALT), wenn eine Begründung nur umformuliert wurde */
function grundNode(node: ChoiceNode): Content {
  if (!node.options.some((o) => GRUND_ALT[o] !== undefined)) return node;
  return { ...node, keyAs: [{ ...node, options: node.options.map((o) => GRUND_ALT[o] ?? o) }] } as Content;
}

function werHatRecht(level: Level, rng: Rng): Gen {
  warm(rng, WARM.recht);
  const [nameA, nameB] = zweiNamen(rng);
  const names = [nameA, nameB];
  // Stufe 3: etwa ein Drittel der Aufgaben, bei denen beide recht haben
  const beide = level === 3 && rng() < 0.4;
  if (beide) {
    const fall = pick(rng, FAELLE_BEIDE);
    const swap = rng() < 0.5;
    const [first, second] = swap ? [fall.b, fall.a] : [fall.a, fall.b];
    const s0 = step(
      "Tippe an, wer recht hat.",
      [text(`Thema im Klassenchat: ${fall.thema}`), bubble(nameA, first), bubble(nameB, second),
        { t: "choice", options: [`${nameA} hat recht`, `${nameB} hat recht`, "Beide haben recht"], answer: [2], mistakes: [
          { option: 0, message: fall.pruefe, tag: "nur eine geprüft", code: "recht.einseitig" },
          { option: 1, message: fall.pruefe, tag: "nur eine geprüft", code: "recht.einseitig" },
        ] }],
      "Was hast du im Unterricht zu diesem Thema gelernt? Vergleiche jede Aussage einzeln damit.",
      "Beide Aussagen stimmen.",
      // Die Zusammenfassung (fall.fix) ist die Antwort auf den zweiten Schritt und steht erst dort
      { worked: [line(`Aussage von ${nameA}`, `Das stimmt: ${first}`), line(`Aussage von ${nameB}`, `Das stimmt auch: ${second}`)] },
    );
    const opts: Opt[] = [
      { label: fall.grund[0], ok: true },
      { label: fall.grund[1], ok: false, wrong: { message: fall.irrtum[0], tag: "Irrtum", code: "recht.beide-irrtum" } },
      { label: fall.grund[2], ok: false, wrong: { message: fall.irrtum[1], tag: "Irrtum", code: "recht.beide-irrtum" } },
    ];
    const s1 = step("Wähle, warum beide Aussagen stimmen.", [grundNode(choiceOf(rng, opts))], fall.tipp, `${fall.grund[0]} ${fall.fix}`, {
      worked: [line("Der Grund", fall.grund[0]), line("Zusammengefasst", fall.fix)],
    });
    return { context: `recht: ${fall.thema} beide`, steps: [s0, s1] };
  }
  const fall = pick(rng, level === 1 ? FAELLE_1 : level === 2 ? FAELLE_2 : FAELLE_3);
  const wrongFirst = rng() < 0.5;
  const wrongName = wrongFirst ? nameA : nameB;
  const rightName = wrongFirst ? nameB : nameA;
  const [first, second] = wrongFirst ? [fall.falsch, fall.ok] : [fall.ok, fall.falsch];
  // Stufe 1 prüft nur die Fachsprache: Die Frage sagt das deutlich, damit Kinder nicht über den Alltagssinn stolpern
  const fach = level === 1;
  const options = level === 3 ? [`${nameA} hat recht`, `${nameB} hat recht`, "Beide haben recht"]
    : fach ? [`${nameA} benutzt die Fachsprache richtig`, `${nameB} benutzt die Fachsprache richtig`] : [`${nameA} hat recht`, `${nameB} hat recht`];
  const answer = names.indexOf(rightName);
  const wrongIndex = names.indexOf(wrongName);
  const mistakes: NonNullable<ChoiceNode["mistakes"]> = [
    // Neutral: der Name der falschen Aussage steht nicht in der Rückmeldung (bei zwei Möglichkeiten wäre sonst die Lösung verraten)
    { option: wrongIndex, message: fall.pruefe, tag: "Aussage nicht geprüft", code: "recht.falsche-aussage" },
    ...(level === 3 ? [{ option: 2, message: fall.pruefe, tag: "Aussage nicht geprüft", code: "recht.falsche-aussage" }] : []),
  ];
  const s0 = step(
    fach ? "Tippe an, wer die Fachsprache aus dem Unterricht richtig benutzt." : "Tippe an, wer recht hat.",
    [text(`Thema im Klassenchat: ${fall.thema}`), bubble(nameA, first), bubble(nameB, second), { t: "choice", options, answer: [answer], mistakes }],
    fach ? "Achte auf die Namen der Energiearten. Welche Aussage benutzt die Wörter aus dem Unterricht?" : "Was hast du im Unterricht zu diesem Thema gelernt? Vergleiche beide Aussagen damit.",
    fach ? `${rightName} benutzt die Fachsprache richtig. Die Aussage von ${wrongName} stimmt so nicht.` : `${rightName} hat recht. Die Aussage von ${wrongName} stimmt so nicht.`,
    // Die richtiggestellte Fassung (fall.fix) ist die Antwort auf den zweiten Schritt und steht erst dort
    { worked: [line(`Aussage von ${rightName}`, `Das stimmt: ${fall.ok}`), line(`Aussage von ${wrongName}`, "Hier stimmt etwas nicht ganz mit dem Unterricht überein.")] },
  );
  const opts: Opt[] = [
    { label: fall.grund[0], ok: true },
    { label: fall.grund[1], ok: false, wrong: { message: fall.irrtum[0], tag: "Irrtum", code: "recht.irrtum" } },
    { label: fall.grund[2], ok: false, wrong: { message: fall.irrtum[1], tag: "Irrtum", code: "recht.irrtum" } },
  ];
  const s1 = step(`Wähle, warum die Aussage von ${wrongName} nicht stimmt.`, [grundNode(choiceOf(rng, opts))], fall.tipp, `${fall.grund[0]} Richtig ist: ${fall.fix}`, {
    worked: [line("Der Grund", fall.grund[0]), line("Richtig gestellt", fall.fix)],
  });
  return { context: `recht: ${fall.thema}`, steps: [s0, s1] };
}

const werHatRechtBlock: BlockDef = { id: "wer-hat-recht", levels: [1, 2, 3], generate: (level, rng) => werHatRecht(level, rng) };

export const energie6NeuBlocks: BlockDef[] = [werBinIchBlock, vorhersageBlock, werHatRechtBlock];
