// Jahrgang 12, Kapitel 2 „Magnetisches Feld“, zweiter Teil: Hall-Effekt (Herleitung, Anwendung), Felder von Spule und Leiter, Wien-Filter,
// spezifische Ladung des Elektrons (sim-messen am Fadenstrahlrohr), Teilchen in kombinierten Feldern.
import type { BlockDef, Content, SketchContent, SketchItem } from "../types";
import { messreihe, type MessreiheSpec } from "../physik/messreihe";
import { dreifingerLoesung } from "../physik/dreifinger";
import { intro, step, wahl, zuordnen } from "../physik/formatkit";
import { SIM_MESSEN_STANDARD, simMessen, type SimMessenSpec } from "../physik/simMessen";
import { K, helmholtzB } from "../../sim/fadenstrahl/physik";
import {
  R, between, block, formelSchritt, frageSchritt, fragen, gg, herleitungStufen, pick, pickN, rechnen, rund, sg, umrechnenSchritt,
  type Falsch, type Frage, type Gen, type Rel, type Wert,
} from "./jg12-kit";
import { MU0, KT_MU0, achse, dfGap, dfStep, rn, RZ } from "./jg12-magfeld";

/**
 * Hält den Fingerabdruck (taskKey) fest, wenn sich nur der Wortlaut einer Option, Anweisung oder Zuordnung ändert:
 * je neuer Fassung steht die frühere (neu → alt). Unsichtbar für das Kind, zählt nur im Fingerabdruck.
 */
const ALT_TEXTE: Record<string, string> = {
  // Formel-Auswahl: die Optionen werden über gleichungMath gesetzt, deshalb die gerenderte Fassung.
  "$B = \\frac{\\mu_{0}\\cdot \\mu_{\\mathrm{r}}\\cdot N\\cdot l^{2}}{I}$": "$B = \\frac{\\mu_{0}\\cdot \\mu_{\\mathrm{r}}\\cdot N\\cdot l}{I}$",
  "$B = (\\frac{4}{5})^{\\frac{3}{2}}\\cdot \\mu_{0}\\cdot \\frac{n}{I\\cdot R^{2}}$": "$B = (\\frac{4}{5})^{\\frac{3}{2}}\\cdot \\mu_{0}\\cdot \\frac{n}{I\\cdot R}$",
  "$r = q\\cdot \\frac{B}{m\\cdot v\\cdot 2}$": "$r = q\\cdot \\frac{B}{m\\cdot v}$",
  "$m = q\\cdot \\frac{B}{r\\cdot v\\cdot 2}$": "$m = q\\cdot \\frac{B}{r\\cdot v}$",
  "$v = \\frac{2\\cdot B}{E}$": "$v = \\frac{B}{E}$",
  "Die Ladungsträger bewegen sich quer zu den Feldlinien, denn nur dann wirkt die Lorentzkraft": "Die Ladungsträger bewegen sich quer zu den Feldlinien, nur dann wirkt die Lorentzkraft",
  "B = (μ_0 · μ_r · N · l^2) / I": "B = (μ_0 · μ_r · N · l) / I",
  "Je länger die Spule bei gleicher Windungszahl, desto schwächer das Feld: $l$ steht im Nenner, nicht im Quadrat im Zähler.": "Je länger die Spule bei gleicher Windungszahl, desto schwächer das Feld: $l$ steht im Nenner.",
  "Die Steigung nennt die Millitesla je Ampere.": "Die Steigung gibt an, um wie viele Millitesla die Flussdichte je Ampere wächst.",
  "Die Steigung ist die Windungszahl der Spule und hat keine Einheit.": "Die Steigung ist die Windungszahl der Spule.",
  "Die Steigung ist $\\frac{\\mu_{0} \\cdot N}{l}$.": "Die Steigung ist $\\frac{\\mu_{0} \\cdot N}{l}$: Sie sagt, wie stark das Feld je Ampere Stromstärke wächst.",
  "Die Steigung ist die Permeabilitätszahl des Kerns.": "Die Steigung ist die Permeabilitätszahl.",
  "Die Steigung ist $\\frac{\\mu_{0} \\mu_{\\mathrm{r}} N}{l}$.": "Die Steigung ist $\\frac{\\mu_{0} \\cdot \\mu_{\\mathrm{r}} \\cdot N}{l}$: Sie ist um den Faktor $\\mu_{\\mathrm{r}}$ größer als ohne Kern.",
  "Die Steigung ist die größte gemessene Flussdichte im ganzen Versuch.": "Die Steigung ist die größte Flussdichte.",
  "Wie verhalten sich die beiden Felder am Punkt $P$?": "Wie verhalten sich die beiden Felder in der Mitte zwischen den Leitern?",
  "Beide Leiter erzeugen am Punkt $P$ ein Feld ungleich null.": "Beide Leiter erzeugen am Punkt P ein Feld ungleich null.",
  "Es wird in Richtung der magnetischen Kraft abgelenkt.": "Die magnetische Kraft überwiegt, das Teilchen wird in Richtung der magnetischen Kraft abgelenkt.",
  "Es wird zur elektrischen Kraft hin abgelenkt.": "Die elektrische Kraft überwiegt, das Teilchen wird in Richtung der elektrischen Kraft abgelenkt.",
  "Die Ladung kürzt sich in beiden Kräften heraus.": "Die Ladung steht in der elektrischen und in der magnetischen Kraft und kürzt sich heraus.",
  "Weil die Gravitation die Bewegung der Teilchen bestimmt.": "Weil die Gravitation die Bewegung bestimmt.",
  "Sie werden entgegen der elektrischen Kraft abgelenkt, weil die magnetische Kraft überwiegt.": "Sie werden in Richtung der magnetischen Kraft abgelenkt.",
  "Nach dem Umpolen zeigen beide Kräfte in dieselbe Richtung; die magnetische überwiegt nicht.": "Die magnetische Kraft bleibt gleich, die elektrische wirkt jetzt zusätzlich in ihre Richtung.",
  "Es fliegt geradeaus.": "Es fliegt geradeaus, weil keine der beiden Kräfte auf ein neutrales Teilchen wirkt.",
  "$F_{\\mathrm{el}} > F_{\\mathrm{L}} > 0$": "$F_{\\mathrm{el}} > F_{\\mathrm{L}}$",
  "Bei ungleichen Kräften wird das Teilchen zur stärkeren Kraft hin abgelenkt; geradeaus fliegt es nur bei gleich großen Kräften.": "Bei ungleichen Kräften wird das Teilchen zur stärkeren Kraft hin abgelenkt, es fliegt nicht geradeaus.",
  "$F_{\\mathrm{el}} = 0$ und $F_{\\mathrm{L}} = 0$": "$F_{\\mathrm{el}} = 0$",
  "Beide Kräfte sind ungleich 0; im Gleichgewicht sind sie gleich groß und entgegengesetzt.": "Die elektrische Kraft ist ungleich 0 und wird von der Lorentzkraft aufgehoben.",
  "Weil die magnetische Kraft nicht von der Ladung des Teilchens abhängt.": "Weil die magnetische Kraft nicht von der Ladung abhängt.",
  "B = (4/5)^(3/2) · μ_0 · n : (I · R^2)": "B = (4/5)^(3/2) · μ_0 · n : (I · R)",
  "Die Stromstärke steht im Zähler, und der Radius geht nur einfach ein: Mehr Strom erzeugt ein stärkeres Feld.": "Die Stromstärke steht im Zähler: Mehr Strom erzeugt ein stärkeres Feld.",
  "Welche Einheit hat die Steigung, und wie formst du die Gleichung für $\\frac{e}{m}$ um?": "Setze die Steigung in $\\frac{e}{m} = \\frac{2 \\cdot a}{B^{2}}$ ein. Achte auf die Einheit der Steigung.",
  "Die Lorentzkraft": "Die Lorentzkraft $F_{\\mathrm{L}} = e \\cdot v \\cdot B$",
  "$e \\cdot U_{\\mathrm{B}} = 2 \\cdot m \\cdot \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{m^{2}}$": "$e \\cdot U_{\\mathrm{B}} = 2 \\cdot m \\cdot \\frac{e \\cdot B \\cdot r}{m}$",
  "Der Faktor 2 und die Masse stehen an der falschen Stelle: Das Quadrat gehört in den Zähler, im Nenner bleibt $m$.": "Der Faktor $\\frac{1}{2}$ und das Quadrat fehlen.",
  "$\\frac{e}{m} = 2 \\cdot U_{\\mathrm{B}} \\cdot B^{2} \\cdot r^{2} \\cdot m$": "$\\frac{e}{m} = 2 \\cdot U_{\\mathrm{B}} \\cdot B^{2} \\cdot r^{2}$",
  "Die Masse steht im Nenner, nicht als weiterer Faktor im Zähler.": "Die Größen stehen im Nenner, nicht als Produkt im Zähler.",
  "Eine Spirale um die Feldlinien.": "Eine Spirale.",
  "Es läuft auf einer Parabel, weil die Kraft ständig quer zur Bewegung wirkt.": "Es läuft auf einer Parabel.",
  "Für eine Parabel müsste die Kraft quer zur Bewegung stehen; hier wirkt sie längs.": "Für eine Parabel müsste die Kraft quer zur Bewegung stehen.",
  "Nur die magnetische Kraft, weil das Feld die Bewegung krümmt.": "Nur die magnetische Kraft.",
  "Einen ebenen Kreis in der Ebene senkrecht zum Feld.": "Einen ebenen Kreis.",
  "Das Verhältnis $\\frac{m}{q}$.": "Das Verhältnis $\\frac{m}{q}$ der Teilchen.",
  "Es fliegt überall geradeaus.": "Es fliegt überall geradeaus, weil keine Kraft wirkt.",
  "r = q · B : (m · v · 2)": "r = q · B : (m · v)",
  "Zähler und Nenner sind vertauscht, und der Faktor 2 gehört nicht dazu: Masse und Geschwindigkeit stehen oben.": "Zähler und Nenner sind vertauscht: Masse und Geschwindigkeit stehen oben.",
  "m = q · B : (r · v · 2)": "m = q · B : (r · v)",
  "Der Radius steht im Zähler, und der Faktor 2 gehört nicht dazu: Ein größerer Kreis gehört zu einer größeren Masse.": "Der Radius steht im Zähler: Ein größerer Kreis gehört zu einer größeren Masse.",
};

const altInhalt = (content: Content[], alt: Record<string, string>): Content[] => content.map((c) => {
  const neu = (s: string) => alt[s] ?? s;
  if (c.t === "choice") {
    const options = c.options.map(neu);
    if (options.some((o, i) => o !== c.options[i])) return { ...c, keyAs: [{ ...c, options, keyAs: undefined } as Content] } as Content;
  } else if (c.t === "text") {
    let geaendert = false;
    const parts = c.parts.map((p) => {
      if (p && typeof p === "object" && "options" in p && Array.isArray((p as { options?: unknown }).options)) {
        const alt2 = (p as { options: string[] }).options.map(neu);
        if (alt2.some((o, i) => o !== (p as { options: string[] }).options[i])) { geaendert = true; return { ...p, options: alt2 }; }
      }
      return p;
    });
    if (geaendert) return { ...c, keyAs: [{ ...c, parts, keyAs: undefined } as Content] } as Content;
  } else if (c.t === "match") {
    const left = c.left.map(neu), right = c.right.map(neu);
    if (left.some((o, i) => o !== c.left[i]) || right.some((o, i) => o !== c.right[i])) return { ...c, keyAs: [{ ...c, left, right, keyAs: undefined } as Content] } as Content;
  } else if (c.t === "sort") {
    const items = c.items.map(neu);
    if (items.some((o, i) => o !== c.items[i])) return { ...c, keyAs: [{ ...c, items, keyAs: undefined } as Content] } as Content;
  }
  return c;
});

const altStufen = <T extends { instruction: string; content: Content[] }>(steps: T[], alt: Record<string, string>): T[] =>
  steps.map((s) => {
    const content = altInhalt(s.content, alt);
    const anweisung = alt[s.instruction];
    return { ...s, content, ...(anweisung !== undefined ? { keyInstruction: anweisung } : {}) } as T;
  });

/** Wickelt einen Erzeuger so, dass reine Wortlautänderungen den Fingerabdruck nicht verschieben. */
const mitAlt = (g: Gen, alt: Record<string, string> = ALT_TEXTE): Gen => (rng) => {
  const t = g(rng);
  return { ...t, steps: altStufen(t.steps, alt) };
};

const de = (n: number) => String(n).replace(".", ",");

// ---- Faktoren in Worten (Faktorfragen: Distraktoren aus k, 1/k, k², 1/k² und 1)
const faktorText = (f: number, pron = "Sie"): string => {
  const nah = (a: number) => Math.abs(f - a) < 1e-9;
  if (nah(1)) return `${pron} bleibt gleich.`;
  if (nah(2)) return `${pron} verdoppelt sich.`;
  if (nah(3)) return `${pron} verdreifacht sich.`;
  if (nah(4)) return `${pron} vervierfacht sich.`;
  if (nah(9)) return `${pron} wird 9-mal so groß.`;
  if (nah(16)) return `${pron} wird 16-mal so groß.`;
  if (nah(0.5)) return `${pron} halbiert sich.`;
  if (nah(0.25)) return `${pron} viertelt sich.`;
  if (nah(1 / 3)) return `${pron} sinkt auf ein Drittel.`;
  if (nah(1 / 9)) return `${pron} sinkt auf ein Neuntel.`;
  if (nah(1 / 16)) return `${pron} sinkt auf ein Sechzehntel.`;
  return `${pron} wird ${de(Number(f.toPrecision(3)))}-mal so groß.`;
};
const faktorKandidaten = (f: number): number[] => {
  const roh = Math.abs(f - 1) < 1e-9 ? [2, 0.5, 4, 0.25] : [1 / f, f * f, 1 / (f * f), 1, 2, 0.5];
  const out: number[] = [];
  for (const x of roh) {
    if (Math.abs(x - f) < 1e-9 || out.some((y) => Math.abs(y - x) < 1e-9)) continue;
    out.push(x);
    if (out.length === 3) break;
  }
  return out;
};
const faktorFalsch = (f: number, e: string, pron = "Sie"): Falsch[] =>
  faktorKandidaten(f).map((x) => ({ text: faktorText(x, pron), grund: `„${faktorText(x, pron)}“ passt nicht: ${e}` }));

// ---- hall-herleitung
const HALL_H = {
  zeilen: [
    { tex: "$v \\perp B$", grund: "Die Ladungsträger bewegen sich quer zu den Feldlinien, denn nur dann wirkt die Lorentzkraft" },
    { tex: "$F_{\\mathrm{L}} = q \\cdot v \\cdot B$", grund: "Lorentzkraft auf einen Ladungsträger, der sich quer zum Magnetfeld bewegt" },
    { tex: "$F_{\\mathrm{el}} = q \\cdot E_{\\mathrm{H}}$", grund: "Kraft des elektrischen Gegenfeldes, das die verschobenen Ladungen aufbauen" },
    { tex: "$F_{\\mathrm{el}} = F_{\\mathrm{L}}$", grund: "Im Gleichgewicht sind die Beträge der beiden entgegengesetzten Kräfte gleich groß" },
    { tex: "$q \\cdot E_{\\mathrm{H}} = q \\cdot v \\cdot B$", grund: "Die beiden Kräfte werden eingesetzt" },
    { tex: "$E_{\\mathrm{H}} = v \\cdot B$", grund: "Die Ladung $q$ steht auf beiden Seiten und kürzt sich heraus" },
    { tex: "$U_{\\mathrm{H}} = E_{\\mathrm{H}} \\cdot b$", grund: "Das Gegenfeld ist homogen, die Spannung ist Feldstärke mal Breite $b$ des Plättchens" },
    { tex: "$U_{\\mathrm{H}} = B \\cdot v \\cdot b$", grund: "Die Feldstärke wird eingesetzt: Die Hallspannung ist das Produkt $B \\cdot v \\cdot b$" },
  ],
  luecken: [
    { f: "Wie lautet die Gleichgewichtsbedingung für die Ladungsträger?", r: "$F_{\\mathrm{el}} = F_{\\mathrm{L}}$", w: [{ text: "$F_{\\mathrm{el}} + F_{\\mathrm{L}} = 0$ mit gleich gerichteten Kräften", grund: "Gleichgewicht heißt gleich große, entgegengesetzte Kräfte; gleich gerichtete Kräfte würden sich verstärken." }, { text: "$F_{\\mathrm{el}} = 2 \\cdot F_{\\mathrm{L}}$", grund: "Im Gleichgewicht sind die Beträge gleich groß, nicht doppelt so groß." }, { text: "$F_{\\mathrm{el}} \\cdot F_{\\mathrm{L}} = 1$", grund: "Im Gleichgewicht sind die Beträge der beiden entgegengesetzten Kräfte gleich." }], h: "Warum werden die Ladungsträger im Gleichgewicht nicht mehr zur Seite geschoben?", e: "Gleichgewicht heißt: gleich große, entgegengesetzte Kräfte." },
    { f: "Welche Zeile folgt, wenn du in $q \\cdot E_{\\mathrm{H}} = q \\cdot v \\cdot B$ durch $q$ teilst?", r: "$E_{\\mathrm{H}} = v \\cdot B$", w: [{ text: "$E_{\\mathrm{H}} = \\frac{v}{B}$", grund: "Beim Teilen durch $q$ bleiben $v$ und $B$ im Produkt stehen." }, { text: "$E_{\\mathrm{H}} = q \\cdot v \\cdot B$", grund: "Beim Teilen durch $q$ darf $q$ nicht stehen bleiben." }, { text: "$E_{\\mathrm{H}} = \\frac{B}{v}$", grund: "Zähler und Nenner sind vertauscht: $v$ und $B$ stehen als Produkt." }], h: "Welche Größe steht auf beiden Seiten als Faktor?", e: "Die Ladung kürzt sich heraus: $E_{\\mathrm{H}} = v \\cdot B$." },
    { f: "Wie hängt die Hallspannung mit der Feldstärke $E_{\\mathrm{H}}$ und der Plättchenbreite $b$ zusammen?", r: "$U_{\\mathrm{H}} = E_{\\mathrm{H}} \\cdot b$", w: [{ text: "$U_{\\mathrm{H}} = \\frac{E_{\\mathrm{H}}}{b}$", grund: "Die Spannung wächst mit der Breite: $b$ steht im Zähler." }, { text: "$U_{\\mathrm{H}} = E_{\\mathrm{H}} \\cdot b^{2}$", grund: "Die Breite geht einfach, nicht im Quadrat ein." }, { text: "$U_{\\mathrm{H}} = \\frac{b}{E_{\\mathrm{H}}}$", grund: "Die Feldstärke steht im Zähler, nicht im Nenner." }], h: "Das Gegenfeld ist homogen. Wie groß ist die Spannung über eine Strecke $b$?", e: "Im homogenen Feld ist die Spannung Feldstärke mal Strecke: $U_{\\mathrm{H}} = E_{\\mathrm{H}} \\cdot b$." },
    { f: "Setze $E_{\\mathrm{H}} = v \\cdot B$ in $U_{\\mathrm{H}} = E_{\\mathrm{H}} \\cdot b$ ein. Welche Zeile erhältst du?", r: "$U_{\\mathrm{H}} = B \\cdot v \\cdot b$", w: [{ text: "$U_{\\mathrm{H}} = \\frac{B \\cdot v}{b}$", grund: "Die Breite steht im Zähler, sie wird nicht geteilt." }, { text: "$U_{\\mathrm{H}} = B \\cdot v$", grund: "Die Breite $b$ fehlt." }, { text: "$U_{\\mathrm{H}} = \\frac{v \\cdot b}{B}$", grund: "Die Flussdichte steht im Zähler, nicht im Nenner." }], h: "Wie kommst du von der Feldstärke über die Breite $b$ zur Spannung?", e: "Einsetzen ergibt $U_{\\mathrm{H}} = v \\cdot B \\cdot b$." },
  ] as { f: string; r: string; w: Falsch[]; h: string; e: string }[],
};
const hallH = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const k = `${pick(rng, ["Durch ein dünnes Plättchen fließt Strom", "Ein Halbleiterplättchen wird von Strom durchflossen", "In einer Hallsonde fließt Strom durch ein Plättchen", "Ein Metallstreifen liegt quer zu einem Magnetfeld und führt Strom", "Ein Plättchen steht senkrecht zu den Feldlinien und wird von Strom durchflossen", "Eine Hallsonde liegt in einem homogenen Magnetfeld"])}. ${pick(rng, ["Leite die Hallspannung her.", "Begründe, wie die Hallspannung zustande kommt und wovon sie abhängt.", "Leite $U_{\\mathrm{H}}$ aus dem Kräftegleichgewicht her.", "Zeige, dass die Hallspannung das Produkt $B \\cdot v \\cdot b$ ist."])}`;
  return herleitungStufen(rng, { aufgabe: k, ...HALL_H }, stufe);
};

// ---- hall-anwenden
interface HallSzene { B: number; v: number; b: number }
/** Feld, Driftgeschwindigkeit und Plättchenbreite in SI; die Hallspannung bleibt glatt */
const HALL_SZENEN: HallSzene[] = [0.1, 0.2, 0.5, 1, 2].flatMap((B) =>
  [0.001, 0.002, 0.005, 0.01, 0.02].flatMap((v) => [0.005, 0.01, 0.02, 0.05].map((b) => ({ B, v, b }))));
const hallL1: Gen = (rng) => {
  const s = pick(rng, HALL_SZENEN);
  return gg(rng, { rel: R.HALL, ziel: "U_H", vals: { B: [s.B, "T"], v: [s.v, "m/s"], b: [s.b, "m"] }, stufe: 1, einheit: "µV", units: ["µV", "mV", "V", "T"], zusammen: false, antwortsatz: false, umrechnen: false, context: "U_H berechnen", namen: { U_H: "Hallspannung", v: "Driftgeschwindigkeit", b: "Breite des Plättchens", B: "magnetische Flussdichte" },
    aufgabe: `Durch ein Metallplättchen der Breite ${sg(s.b, "m", "b")} fließen die Ladungsträger mit der Driftgeschwindigkeit ${sg(s.v, "m/s", "v")}. Das Magnetfeld hat ${sg(s.B, "T", "B")}. Wie groß ist die Hallspannung?`, antwort: "Die Hallspannung beträgt {wert}." });
};
const hallL2: Gen = (rng) => {
  const s = pick(rng, HALL_SZENEN);
  const U = rund(s.B * s.v * s.b, 4);
  return gg(rng, { rel: R.HALL, ziel: "B", vals: { U_H: [U, "V"], v: [s.v, "m/s"], b: [s.b, "m"] }, stufe: 2, einheit: "T", units: ["T", "mT", "µT", "V"], umrechnen: false, context: "B mit der Hallsonde", namen: { U_H: "gemessene Hallspannung", v: "Driftgeschwindigkeit", b: "Breite des Plättchens", B: "magnetische Flussdichte" },
    aufgabe: `Mit einer Hallsonde (Plättchenbreite ${sg(s.b, "m", "b")}, Driftgeschwindigkeit ${sg(s.v, "m/s", "v")}) misst du die Hallspannung ${sg(U, "V", "U_H")}. Wie groß ist die magnetische Flussdichte am Messort?`, antwort: "Die magnetische Flussdichte beträgt {wert}." });
};
const HALL_FAKTOR: { t: string; f: number; e: string }[] = [
  { t: "Das Plättchen wird bei gleicher Stromstärke doppelt so dick.", f: 0.5, e: "Die Dicke steht im Nenner: Eine größere Dicke macht die Hallspannung kleiner." },
  { t: "Das Plättchen wird bei gleicher Stromstärke halb so dick.", f: 2, e: "Die Dicke steht im Nenner: Eine kleinere Dicke macht die Hallspannung größer." },
  { t: "Die Stromstärke wird verdoppelt.", f: 2, e: "Die Stromstärke steht im Zähler: Mehr Strom macht die Hallspannung größer." },
  { t: "Die Stromstärke wird halbiert.", f: 0.5, e: "Die Stromstärke steht im Zähler: Weniger Strom macht die Hallspannung kleiner." },
  { t: "Das Magnetfeld wird verdoppelt.", f: 2, e: "Die Flussdichte steht im Zähler: Ein stärkeres Feld macht die Hallspannung größer." },
  { t: "Das Magnetfeld wird halbiert.", f: 0.5, e: "Die Flussdichte steht im Zähler: Ein schwächeres Feld macht die Hallspannung kleiner." },
  { t: "Stromstärke und Dicke werden beide verdoppelt.", f: 1, e: "Zähler und Nenner wachsen um denselben Faktor: Die Hallspannung ändert sich nicht." },
  { t: "Die Stromstärke wird verdoppelt und die Dicke halbiert.", f: 4, e: "Der Zähler verdoppelt sich, der Nenner halbiert sich: Die Hallspannung wächst auf das Vierfache." },
  { t: "Magnetfeld und Dicke werden beide verdoppelt.", f: 1, e: "Zähler und Nenner wachsen um denselben Faktor: Die Hallspannung ändert sich nicht." },
  { t: "Stromstärke und Magnetfeld werden beide halbiert.", f: 0.25, e: "Beide Größen im Zähler halbieren sich: Die Hallspannung sinkt auf ein Viertel." },
];
interface HallN { B: number; I: number; U: number; d: number }
/** Flussdichte in mT, Strom in A, Hallspannung in mV, Dicke in mm */
const HALL_N: HallN[] = [
  { B: 500, I: 0.1, U: 10, d: 1 },
  { B: 400, I: 0.2, U: 8, d: 1 },
  { B: 300, I: 0.1, U: 5, d: 1 },
  { B: 600, I: 0.05, U: 6, d: 1 },
  { B: 200, I: 0.2, U: 4, d: 1 },
  { B: 500, I: 0.2, U: 8, d: 1 },
  { B: 800, I: 0.1, U: 5, d: 2 },
  { B: 300, I: 0.2, U: 3, d: 2 },
];
const hallL3: Gen = (rng) => {
  const a = pickN(rng, HALL_FAKTOR, 2);
  const s = pick(rng, HALL_N);
  const n = (s.B * 1e-3 * s.I) / (K.e * s.U * 1e-3 * s.d * 1e-3);
  const n22 = rund(n / 1e22, 3);
  return { context: "Dicke, Strom und Ladungsträgerdichte", intro: intro("In einer Hallsonde mit der Dicke $d$ des Plättchens und der Dichte $n$ der Ladungsträger gilt $U_{\\mathrm{H}} = \\frac{B \\cdot I}{n \\cdot e \\cdot d}$ mit $e = 1{,}602\\cdot 10^{-19}\\,\\mathsf{C}$."),
    steps: [
      ...a.map((x) => step(`${x.t} Wie ändert sich die Hallspannung?`, [wahl(rng, faktorText(x.f), faktorFalsch(x.f, x.e))], "Welche Größen stehen im Zähler, welche im Nenner?", `Die Hallspannung ändert sich um den Faktor ${de(x.f)}.`)),
      umrechnenSchritt([{ symbol: "B", wert: s.B, von: "mT", nach: "T" }, { symbol: "d", wert: s.d, von: "mm", nach: "m" }, { symbol: "U_H", wert: s.U, von: "mV", nach: "V" }]),
      step("Berechne die Ladungsträgerdichte $n$. Setze die umgerechneten Werte ein und gib $n$ in Einheiten von $10^{22}\\,\\mathsf{m^{-3}}$ an.",
        [{ t: "text", parts: ["$n =$ ", { gap: "number", answer: n22, decimal: true, relTolerance: 0.05 }, " $\\cdot 10^{22}\\,\\mathsf{m^{-3}}$"] }],
        "Wie stellst du die Formel nach $n$ um, und welche Einheiten setzt du für $B$, $U_{\\mathrm{H}}$ und $d$ ein?",
        `$n = \\frac{${de(s.B)}\\,\\mathsf{mT} \\cdot ${de(s.I)}\\,\\mathsf{A}}{1{,}602\\cdot 10^{-19}\\,\\mathsf{C} \\cdot ${de(s.U)}\\,\\mathsf{mV} \\cdot ${de(s.d)}\\,\\mathsf{mm}}$ ergibt etwa $${de(n22)} \\cdot 10^{22}\\,\\mathsf{m^{-3}}$.`),
    ] };
};

// ---- magf-spule-formel
const SPU: Rel = { gl: "B = (μ_0 · μ_r · N · I) / l", links: "B", rechts: "μ_0*μ_r*N*I/l", sym: ["B", "μ_0", "μ_r", "N", "I", "l"], loes: { I: "B*l/(μ_0*μ_r*N)", N: "B*l/(μ_0*μ_r*I)" },
  falsch: [{ gleichung: "B = (μ_0 · μ_r · N · l^2) / I", grund: "Je länger die Spule bei gleicher Windungszahl, desto schwächer das Feld: $l$ steht im Nenner, nicht im Quadrat im Zähler." }, { gleichung: "B = (μ_0 · N · I) · l", grund: "Je länger die Spule bei gleicher Windungszahl, desto schwächer das Feld." }, { gleichung: "B = (μ_0 · μ_r · I) / (N · l)", grund: "Mehr Windungen verstärken das Feld: $N$ steht im Zähler." }] };
const MUR1: Wert = [1, "1"];
const SPULE_FRAGEN: Frage[] = [
  { f: "Die Stromstärke in einer langen Spule wird verdoppelt. Wie ändert sich die Flussdichte im Inneren?", r: "Sie verdoppelt sich.", w: faktorFalsch(2, "Die Stromstärke steht im Zähler der Formel: Mehr Strom macht das Feld größer."), h: "Steht die Stromstärke im Zähler oder im Nenner?", e: "Aus $B = \\frac{\\mu_{0} \\cdot \\mu_{\\mathrm{r}} \\cdot N \\cdot I}{l}$ folgt: $B$ wächst mit $I$." },
  { f: "Die Windungszahl wird bei gleicher Länge verdoppelt. Wie ändert sich die Flussdichte?", r: "Sie verdoppelt sich.", w: faktorFalsch(2, "Die Windungszahl steht im Zähler: Mehr Windungen machen das Feld größer."), h: "Steht die Windungszahl im Zähler oder im Nenner?", e: "$B$ wächst mit $N$." },
  { f: "Die Länge der Spule wird bei gleicher Windungszahl verdoppelt. Wie ändert sich die Flussdichte?", r: "Sie halbiert sich.", w: faktorFalsch(0.5, "Die Länge steht im Nenner: Eine längere Spule hat ein schwächeres Feld."), h: "Steht die Länge im Zähler oder im Nenner?", e: "$B$ fällt mit $l$." },
  { f: "Die Permeabilitätszahl des Kerns wird vervierfacht. Wie ändert sich die Flussdichte?", r: "Sie vervierfacht sich.", w: faktorFalsch(4, "Die Permeabilitätszahl steht im Zähler: Ein besserer Kern verstärkt das Feld."), h: "Steht $\\mu_{\\mathrm{r}}$ im Zähler oder im Nenner?", e: "$B$ wächst mit $\\mu_{\\mathrm{r}}$." },
  { f: "Stromstärke und Windungszahl werden beide verdoppelt. Wie ändert sich die Flussdichte?", r: "Sie vervierfacht sich.", w: faktorFalsch(4, "Beide Größen stehen im Zähler und verdoppeln sich."), h: "Wie wirken zwei Verdopplungen im Zähler?", e: "Zwei Faktoren 2 im Zähler ergeben den Faktor 4." },
  { f: "Die Stromstärke wird verdoppelt und die Länge ebenfalls verdoppelt. Wie ändert sich die Flussdichte?", r: "Sie bleibt gleich.", w: faktorFalsch(1, "Der Zähler und der Nenner wachsen um denselben Faktor."), h: "Wie wirkt der gemeinsame Faktor 2, wenn eine Größe im Zähler und eine im Nenner steht?", e: "Der Faktor 2 kürzt sich: $B$ bleibt gleich." },
  { f: "Die Windungszahl und die Länge werden beide halbiert. Wie ändert sich die Flussdichte?", r: "Sie bleibt gleich.", w: faktorFalsch(1, "Windungszahl und Länge werden im selben Verhältnis kleiner."), h: "Wo stehen die beiden Größen in der Formel?", e: "Der Faktor $\\frac{1}{2}$ kürzt sich: $B$ bleibt gleich." },
  { f: "Die Stromstärke wird halbiert und die Permeabilitätszahl verdoppelt. Wie ändert sich die Flussdichte?", r: "Sie bleibt gleich.", w: faktorFalsch(1, "Beide Größen stehen im Zähler, ihre Änderungen heben sich auf."), h: "Wie wirken Halbieren und Verdoppeln im Zähler zusammen?", e: "Die Faktoren $\\frac{1}{2}$ und 2 heben sich auf." },
  { f: "Die Windungszahl wird bei gleicher Länge verdreifacht. Wie ändert sich die Flussdichte?", r: "Sie verdreifacht sich.", w: faktorFalsch(3, "Die Windungszahl steht im Zähler: Dreimal so viele Windungen ergeben ein dreimal so starkes Feld."), h: "Steht die Windungszahl im Zähler?", e: "$B$ wächst mit $N$." },
  { f: "Die Länge wird bei gleicher Windungszahl verdreifacht. Wie ändert sich die Flussdichte?", r: "Sie sinkt auf ein Drittel.", w: faktorFalsch(1 / 3, "Die Länge steht im Nenner: Eine dreimal so lange Spule hat ein drittel so starkes Feld."), h: "Steht die Länge im Zähler oder im Nenner?", e: "$B$ fällt mit $l$." },
];
const spuleL1: Gen = (rng) => ({ ...fragen(rng, SPULE_FRAGEN, 3), context: "je-desto" });
interface SpuleB { N: number; l: number; I: number }
/** Windungen, Länge in cm, Strom in A; ohne Kern */
const SPULEN_B: SpuleB[] = [200, 300, 400, 500, 600, 800, 1000].flatMap((N) =>
  [20, 25, 30, 40, 50].flatMap((l) => [0.5, 1, 1.5, 2].map((I) => ({ N, l, I }))));
const spuleL2: Gen = (rng) => {
  const s = pick(rng, SPULEN_B);
  const B = rund(MU0 * s.N * s.I / (s.l / 100) / 1e-6, 4);
  return rechnen(rng, { stufe: 2, rel: SPU, ziel: "B", context: "B berechnen", vals: { μ_0: [MU0, "T·m/A"], μ_r: MUR1, N: [s.N, "1"], I: [s.I, "A"], l: [s.l, "cm"] }, einheit: "µT", units: ["µT", "mT", "T", "A"], formelNennen: false,
    aufgabe: `Eine lange Spule ohne Kern hat ${s.N} Windungen und die Länge ${sg(s.l, "cm", "l")}; durch sie fließt der Strom ${sg(s.I, "A", "I")}. Verwende ${KT_MU0}, für Luft gilt $\\mu_{\\mathrm{r}} = 1$. Wie groß ist die Flussdichte im Inneren der Spule?`,
    erklaerung: `Das Ergebnis ist ${sg(B, "µT", "B", 4)}.`,
    vor: [umrechnenSchritt([{ symbol: "l", wert: s.l, von: "cm", nach: "m" }])] });
};
interface SpuleI { N: number; l: number; B: number; mur: number }
/** Windungen, Länge in cm, gewünschte Flussdichte in mT, Permeabilitätszahl */
const SPULEN_I: SpuleI[] = [300, 400, 500, 600, 800, 1000].flatMap((N) =>
  [20, 25, 30, 40, 50].flatMap((l) => [0.5, 1, 2, 4].flatMap((B) => [1, 200, 400].map((mur) => ({ N, l, B, mur })))));
const spuleL3: Gen = (rng) => {
  const s = pick(rng, SPULEN_I);
  const I = rund((s.B * 1e-3 * s.l / 100) / (MU0 * s.mur * s.N) * 1e3, 4);
  return rechnen(rng, { stufe: 3, rel: SPU, ziel: "I", context: s.mur === 1 ? "Strom für B (Luft)" : "Strom für B (Eisenkern)", vals: { μ_0: [MU0, "T·m/A"], μ_r: [s.mur, "1"], N: [s.N, "1"], B: [s.B, "mT"], l: [s.l, "cm"] }, einheit: "mA", units: ["mA", "A", "µA", "mT"],
    aufgabe: `Eine Spule mit ${s.N} Windungen und der Länge ${sg(s.l, "cm", "l")} ${s.mur === 1 ? "hat keinen Kern" : `hat einen Eisenkern mit $\\mu_{\\mathrm{r}} = ${s.mur}$`}; verwende ${KT_MU0}. Im Inneren soll die Flussdichte ${sg(s.B, "mT", "B")} entstehen. Welche Stromstärke ist nötig?`,
    erklaerung: `Das Ergebnis ist ${sg(I, "mA", "I", 4)}.`,
    vor: [umrechnenSchritt([{ symbol: "l", wert: s.l, von: "cm", nach: "m" }, { symbol: "B", wert: s.B, von: "mT", nach: "T" }])] });
};

// ---- magf-hallsonde-messreihe
const SONDE_MSG = ["Du misst mit einer Hallsonde die Flussdichte im Inneren einer Spule bei verschiedenen Stromstärken.", "Mit einer Hallsonde misst du, wie die Flussdichte im Inneren einer langen Spule von der Stromstärke abhängt.", "Du stellst verschiedene Stromstärken ein und misst die Flussdichte in der Spule mit einer Hallsonde."];
const sondeL1: Gen = (rng) => {
  const spec: MessreiheSpec = {
    aufgabe: pick(rng, SONDE_MSG),
    stufe: 1, x: { symbol: "I", name: "Stromstärke", einheit: "A" }, y: { symbol: "B", name: "Flussdichte", einheit: "mT" }, xs: pick(rng, [[0.5, 1, 1.5, 2, 2.5, 3], [1, 2, 3, 4, 5, 6]]), modell: "proportional", params: [pick(rng, [0.8, 1, 1.5, 1.6, 2, 3, 4, 5])], rauschen: 0.03,
    steigung: { einheit: "mT/A", units: ["mT/A", "mT", "A", "A/mT"] },
    deutung: { richtig: "Die Steigung nennt die Millitesla je Ampere.", falsch: [
      { text: "Die Steigung ist die Windungszahl der Spule und hat keine Einheit.", grund: "Die Steigung hat die Einheit mT/A; eine Windungszahl hat keine Einheit." },
      { text: "Die Steigung ist die Länge der Spule.", grund: "Die Steigung hat die Einheit mT/A; eine Länge wird in Metern gemessen." },
      { text: "Die Steigung ist die größte Stromstärke.", grund: "Die Steigung hat die Einheit mT/A; eine Stromstärke wird in Ampere gemessen." },
    ] },
  };
  const a = messreihe(spec, rng);
  return { intro: a.intro, steps: a.steps, context: "B gegen I" };
};
const sondeL2: Gen = (rng) => {
  const N = pick(rng, [300, 400, 500, 600, 800, 1000]);
  const slope = pick(rng, [1, 1.5, 2, 3, 4, 5]);
  const a = messreihe({
    aufgabe: `Eine Spule ohne Kern hat ${N} Windungen. Du misst mit der Hallsonde die Flussdichte in ihrem Inneren bei verschiedenen Stromstärken; bestimme daraus die Länge der Spule. Verwende ${KT_MU0}.`,
    stufe: 2, x: { symbol: "I", name: "Stromstärke", einheit: "A" }, y: { symbol: "B", name: "Flussdichte", einheit: "mT" }, xs: pick(rng, [[0.5, 1, 1.5, 2, 2.5, 3], [1, 2, 3, 4, 5, 6]]), modell: "proportional", params: [slope], rauschen: 0.03,
    steigung: { einheit: "mT/A", units: ["mT/A", "mT", "A", "A/mT"] },
    ergebnis: { symbol: "l", name: "Länge der Spule", einheit: "cm", aus: (m) => (MU0 * N) / (m * 1e-3) * 100, formel: `$l = \\frac{\\mu_{0} \\cdot N}{m}$ mit $N = ${N}$` },
    deutung: { richtig: "Die Steigung ist $\\frac{\\mu_{0} \\cdot N}{l}$.", falsch: [
      { text: "Die Steigung ist die Windungszahl.", grund: "Die Steigung hat die Einheit mT/A; eine Windungszahl hat keine Einheit." },
      { text: "Die Steigung ist die Länge der Spule.", grund: "Die Steigung hat die Einheit mT/A; eine Länge wird in Metern gemessen." },
      { text: "Die Steigung ist die Permeabilitätszahl des Kerns.", grund: "Die Steigung hat die Einheit mT/A; die Permeabilitätszahl ist ein Faktor ohne Einheit." },
    ] },
  }, rng);
  return { intro: a.intro, steps: a.steps, context: "Länge aus Steigung" };
};
const sondeL3: Gen = (rng) => {
  const N = pick(rng, [300, 400, 500, 600]), l = pick(rng, [25, 30, 40, 50]);
  const slope = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1]); // mT je mA = T je A
  const mur = rund(slope * (l / 100) / (MU0 * N), 3);
  const a = messreihe({
    aufgabe: `Eine Spule mit ${N} Windungen und der Länge ${sg(l, "cm", "l")} enthält einen Eisenkern. Du misst mit der Hallsonde die Flussdichte im Inneren bei verschiedenen Stromstärken; bestimme daraus die Permeabilitätszahl des Eisens. Verwende ${KT_MU0}.`,
    stufe: 3, x: { symbol: "I", name: "Stromstärke", einheit: "mA" }, y: { symbol: "B", name: "Flussdichte", einheit: "mT" }, xs: [100, 200, 300, 400, 500, 600], modell: "proportional", params: [slope], rauschen: 0.03,
    steigung: { einheit: "mT/mA", units: ["mT/mA", "mT", "mA", "mA/mT"] },
    deutung: { richtig: "Die Steigung ist $\\frac{\\mu_{0} \\mu_{\\mathrm{r}} N}{l}$.", falsch: [
      { text: "Die Steigung ist die Permeabilitätszahl.", grund: "Die Steigung hat die Einheit mT/mA; die Permeabilitätszahl ist ein Faktor ohne Einheit." },
      { text: "Die Steigung ist die Windungszahl.", grund: "Die Steigung hat die Einheit mT/mA; eine Windungszahl hat keine Einheit." },
      { text: "Die Steigung ist die größte gemessene Flussdichte im ganzen Versuch.", grund: "Die Steigung hat die Einheit mT/mA; eine Flussdichte wird in Millitesla gemessen." },
    ] },
  }, rng);
  const steps = [...a.steps, step("Berechne die Permeabilitätszahl $\\mu_{\\mathrm{r}}$ des Kerns aus der Steigung $m$ der Ausgleichsgeraden. Beachte: $1\\,\\mathsf{\\frac{mT}{mA}} = 1\\,\\mathsf{\\frac{T}{A}}$.", [{ t: "text", parts: ["$\\mu_{\\mathrm{r}} =$ ", { gap: "number", answer: mur, decimal: true, relTolerance: 0.12 }] }],
    "Wie löst du die Formel nach $\\mu_{\\mathrm{r}}$ auf, und in welcher Einheit brauchst du $l$?", `$\\mu_{\\mathrm{r}} = \\frac{m \\cdot l}{\\mu_{0} \\cdot N}$ ergibt etwa ${de(mur)}. Der Eisenkern verstärkt das Feld um diesen Faktor.`)];
  return { intro: a.intro, steps, context: "Eisenkern" };
};

// ---- magf-leiter-feld
const LF_FRAGEN: Frage[] = [
  { f: "Der Abstand vom geraden Leiter wird halbiert. Wie ändert sich das Magnetfeld?", r: "Es verdoppelt sich.", w: faktorFalsch(2, "Das Feld fällt mit dem Abstand: Ein kleinerer Abstand macht das Feld größer.", "Es"), h: "Steht der Abstand im Zähler oder im Nenner?", e: "Aus $B \\sim \\frac{I}{r}$ folgt: Halber Abstand bedeutet doppeltes Feld." },
  { f: "Der Abstand vom geraden Leiter wird verdreifacht. Wie ändert sich das Magnetfeld?", r: "Es sinkt auf ein Drittel.", w: faktorFalsch(1 / 3, "Das Feld fällt mit dem Abstand: Ein größerer Abstand macht das Feld kleiner.", "Es"), h: "Steht der Abstand im Zähler oder im Nenner?", e: "Aus $B \\sim \\frac{I}{r}$ folgt: Dreifacher Abstand bedeutet ein Drittel des Feldes." },
  { f: "Der Abstand vom geraden Leiter wird vervierfacht. Wie ändert sich das Magnetfeld?", r: "Es viertelt sich.", w: faktorFalsch(0.25, "Das Feld ist umgekehrt proportional zum Abstand.", "Es"), h: "Wird das Feld bei größerem Abstand stärker oder schwächer?", e: "Aus $B \\sim \\frac{I}{r}$ folgt: Vierfacher Abstand bedeutet ein Viertel des Feldes." },
  { f: "Die Stromstärke im Leiter wird verdoppelt. Wie ändert sich das Magnetfeld?", r: "Es verdoppelt sich.", w: faktorFalsch(2, "Die Stromstärke steht im Zähler: Mehr Strom macht das Feld stärker.", "Es"), h: "Steht die Stromstärke im Zähler oder im Nenner?", e: "Aus $B \\sim \\frac{I}{r}$ folgt: $B$ wächst mit $I$." },
  { f: "Die Stromstärke im Leiter wird halbiert. Wie ändert sich das Magnetfeld?", r: "Es halbiert sich.", w: faktorFalsch(0.5, "Die Stromstärke steht im Zähler: Weniger Strom macht das Feld schwächer.", "Es"), h: "Steht die Stromstärke im Zähler?", e: "Aus $B \\sim \\frac{I}{r}$ folgt: $B$ fällt mit $I$." },
  { f: "Stromstärke und Abstand werden beide verdoppelt. Wie ändert sich das Magnetfeld?", r: "Es bleibt gleich.", w: faktorFalsch(1, "Die Stromstärke steht im Zähler, der Abstand im Nenner; beide wachsen um denselben Faktor.", "Es"), h: "Wo stehen die beiden Größen in der Formel?", e: "Der Faktor 2 kürzt sich: $B$ bleibt gleich." },
  { f: "Stromstärke und Abstand werden beide halbiert. Wie ändert sich das Magnetfeld?", r: "Es bleibt gleich.", w: faktorFalsch(1, "Zähler und Nenner werden im selben Verhältnis kleiner.", "Es"), h: "Wo stehen die beiden Größen in der Formel?", e: "Der Faktor $\\frac{1}{2}$ kürzt sich: $B$ bleibt gleich." },
  { f: "Die Stromstärke wird verdoppelt und der Abstand halbiert. Wie ändert sich das Magnetfeld?", r: "Es vervierfacht sich.", w: faktorFalsch(4, "Der Zähler verdoppelt sich, der Nenner halbiert sich.", "Es"), h: "In welche Richtung wirken die beiden Änderungen?", e: "Der Faktor 2 im Zähler und der Faktor 2 aus dem halben Abstand ergeben 4." },
  { f: "Die Stromstärke wird verdreifacht und der Abstand ebenfalls verdreifacht. Wie ändert sich das Magnetfeld?", r: "Es bleibt gleich.", w: faktorFalsch(1, "Zähler und Nenner wachsen um denselben Faktor.", "Es"), h: "Wo stehen die beiden Größen in der Formel?", e: "Der Faktor 3 kürzt sich: $B$ bleibt gleich." },
  { f: "Die Stromstärke im Leiter wird verdreifacht. Wie ändert sich das Magnetfeld?", r: "Es verdreifacht sich.", w: faktorFalsch(3, "Die Stromstärke steht im Zähler: Dreimal so viel Strom ergibt ein dreimal so starkes Feld.", "Es"), h: "Steht die Stromstärke im Zähler?", e: "Aus $B \\sim \\frac{I}{r}$ folgt: $B$ wächst mit $I$." },
];
const leiterfeldL1: Gen = (rng) => ({ ...fragen(rng, LF_FRAGEN, 3), context: pick(rng, ["Strom und Abstand", "Leiterfeld", "Gerader Leiter"]) });
interface LF { B1: number; r1: number; k: number }
/** Flussdichte in µT, Abstand in cm, Faktor des neuen Abstands */
const abstandText = (k: number): string => {
  if (Math.abs(k - 0.5) < 1e-9) return "halb so groß";
  if (Math.abs(k - 0.25) < 1e-9) return "ein Viertel so groß";
  if (Math.abs(k - 2) < 1e-9) return "doppelt so groß";
  if (Math.abs(k - 3) < 1e-9) return "dreimal so groß";
  if (Math.abs(k - 4) < 1e-9) return "viermal so groß";
  return `${de(k)}-mal so groß`;
};
const LF_SZENEN: LF[] = [40, 60, 80, 90, 100, 120, 150, 200, 240].flatMap((B1) =>
  [1, 2, 3, 4].flatMap((r1) => [0.5, 0.25, 2, 3, 4].map((k) => ({ B1, r1, k }))));
const leiterfeldL2: Gen = (rng) => {
  const s = pick(rng, LF_SZENEN);
  const B2 = rund(s.B1 / s.k, 4);
  const tip = "Ist die Flussdichte proportional oder antiproportional zum Abstand?";
  return { context: "Abstand ändern", intro: intro(`Im Abstand ${sg(s.r1, "cm", "r_1")} von einem langen, geraden Leiter misst du die Flussdichte ${sg(s.B1, "µT", "B_1")}.`),
    steps: [step(`Wie groß ist die Flussdichte im Abstand ${sg(rund(s.r1 * s.k, 4), "cm", "r_2")}? Die Stromstärke bleibt gleich.`, [{ t: "groesse", draw: { gap: "groesse", answer: B2, unit: "µT", unitMode: "any", relTolerance: 0.02, label: "$B_{2} =$", units: ["µT", "mT", "T", "cm"] } }],
      tip,
      `Der Abstand wird ${abstandText(s.k)}. $B \\sim \\frac{1}{r}$, also ist $B_{2} = \\frac{B_{1}}{${de(s.k)}}$ und damit ${sg(B2, "µT", "B_2")}.`)] };
};
interface ZL { B1: number; r1: number; r2: number; f: number; gleich: boolean }
/** Flussdichte von Leiter 1 in µT, Abstände in cm, Verhältnis der Stromstärken, gleiche oder entgegengesetzte Richtung */
const ZL_SZENEN: ZL[] = [40, 60, 80, 90, 120, 150, 200, 240].flatMap((B1) =>
  [2, 3, 4].flatMap((r1) => [1, 1.5, 2].flatMap((f) =>
    [true, false].map((gleich) => ({ B1, r1, r2: 10 - r1, f, gleich })))))
  .filter((x) => Math.abs(x.B1 - x.B1 * x.f * x.r1 / x.r2) > 1e-9);
const stromText = (f: number): string => {
  if (Math.abs(f - 1) < 1e-9) return "genauso groß wie in Leiter 1";
  if (Math.abs(f - 0.5) < 1e-9) return "halb so groß wie in Leiter 1";
  if (Math.abs(f - 2) < 1e-9) return "doppelt so groß wie in Leiter 1";
  if (Math.abs(f - 3) < 1e-9) return "dreimal so groß wie in Leiter 1";
  return `${de(f)}-mal so groß wie in Leiter 1`;
};
const leiterfeldL3: Gen = (rng) => {
  const s = pick(rng, ZL_SZENEN);
  const B2 = rund(s.B1 * s.f * s.r1 / s.r2, 4);
  const ges = s.gleich ? Math.abs(s.B1 - B2) : s.B1 + B2;
  return { context: s.gleich ? "gleicher Strom" : "Gegenstrom", intro: intro(`Zwei lange, parallele Leiter sind ${sg(10, "cm")} voneinander entfernt. Am Punkt $P$ zwischen ihnen, ${sg(s.r1, "cm", "r_1")} von Leiter 1 und ${sg(s.r2, "cm", "r_2")} von Leiter 2, erzeugt Leiter 1 dort ${sg(s.B1, "µT")}. In Leiter 2 ist die Stromstärke ${stromText(s.f)}; der Strom fließt ${s.gleich ? "in dieselbe Richtung" : "in entgegengesetzte Richtungen"}.`),
    steps: [
      step("Wie groß ist die Flussdichte von Leiter 2 am Punkt $P$?", [{ t: "groesse", draw: { gap: "groesse", answer: B2, unit: "µT", unitMode: "any", relTolerance: 0.02, label: "$B_{2} =$", units: ["µT", "mT", "T", "A"] } }],
        "Wie ändert sich das Feld mit der Stromstärke und wie mit dem Abstand?",
        `$B_{2} = B_{1} \\cdot \\frac{I_{2}}{I_{1}} \\cdot \\frac{r_{1}}{r_{2}}$, also ${sg(B2, "µT", "B_2")}.`),
      step("Wie verhalten sich die beiden Felder am Punkt $P$?", [wahl(rng, s.gleich ? "Sie haben entgegengesetzte Richtung und subtrahieren sich." : "Sie haben dieselbe Richtung und addieren sich.", s.gleich
        ? [
          { text: "Sie haben dieselbe Richtung und addieren sich.", grund: "Bei gleicher Stromrichtung zeigen die Felder zwischen den Leitern entgegengesetzt, sie addieren sich nicht." },
          { text: "Sie stehen senkrecht aufeinander.", grund: "Beide Felder stehen senkrecht zur Verbindungslinie der Leiter, nicht senkrecht zueinander." },
          { text: "Sie sind immer null.", grund: "Beide Leiter erzeugen am Punkt $P$ ein Feld ungleich null." },
        ]
        : [
          { text: "Sie haben entgegengesetzte Richtung und subtrahieren sich.", grund: "Bei Gegenstrom zeigen die Felder zwischen den Leitern in dieselbe Richtung, sie subtrahieren sich nicht." },
          { text: "Sie stehen senkrecht aufeinander.", grund: "Beide Felder stehen senkrecht zur Verbindungslinie der Leiter, nicht senkrecht zueinander." },
          { text: "Sie sind immer null.", grund: "Beide Leiter erzeugen am Punkt $P$ ein Feld ungleich null." },
        ])],
        "Rechte-Hand-Regel für beide Leiter: Welche Richtung hat das Feld zwischen den Leitern?", s.gleich ? "Bei gleicher Stromrichtung zeigen die Felder zwischen den Leitern entgegengesetzt." : "Bei Gegenstrom zeigen die Felder zwischen den Leitern in dieselbe Richtung."),
      step("Wie groß ist die resultierende Flussdichte am Punkt $P$?", [{ t: "groesse", draw: { gap: "groesse", answer: ges, unit: "µT", unitMode: "any", relTolerance: 0.02, label: "$B =$", units: ["µT", "mT", "T", "A"] } }],
        "Addieren oder subtrahieren sich die Beträge?", s.gleich
          ? `${de(rund(Math.max(s.B1, B2), 4))} µT − ${de(rund(Math.min(s.B1, B2), 4))} µT = ${de(rund(ges, 4))} µT.`
          : `${de(rund(s.B1, 4))} µT + ${de(rund(B2, 4))} µT = ${de(rund(ges, 4))} µT.`),
    ] };
};

// ===========================================================================
// 2.5 Elektronen haben eine Masse

// ---- ladtr-wien-filter
const wienL1: Gen = (rng) => {
  const ladung = pick(rng, ["positiv", "negativ"] as const);
  const s = between(rng, 0, 5);
  const e = pick(rng, [0, 1, 2, 3, 4, 5].filter((i) => achse(i) !== achse(s)));
  const kraft = ladung === "positiv" ? e ^ 1 : e;
  const gap = dfGap(ladung, { strom: s, kraft }, ["feld"]);
  const o = dreifingerLoesung(gap);
  const teilchen = ladung === "positiv" ? "Positiv geladene Teilchen" : "Elektronen";
  const eKraft = ladung === "positiv" ? e : e ^ 1;
  const zusatz = ladung === "positiv" ? "" : " Bei einem Elektron zeigt die elektrische Kraft entgegen der Feldrichtung.";
  return { intro: [], context: "Richtung von B", steps: [dfStep(`${teilchen} fliegen ${rn(s)} durch einen Wien-Filter, in dem das elektrische Feld ${rn(e)} zeigt.${zusatz} In welche Richtung muss das Magnetfeld zeigen, damit die Teilchen geradeaus durchfliegen?`, gap, "Teilchen",
    "In welche Richtung zeigt die elektrische Kraft? In welche Richtung muss die magnetische Kraft zeigen? Wie findest du mit der rechten Hand die Feldrichtung?", `Die elektrische Kraft zeigt ${rn(eKraft)}. Die magnetische Kraft muss ${rn(kraft)} zeigen. Daumen ${RZ[s]}, Mittelfinger ${RZ[kraft]}: Der Zeigefinger zeigt ${rn(o.feld)}.${ladung === "negativ" ? " Bei einem Elektron kehrst du das Ergebnis der rechten Hand um." : ""}`)] };
};
interface WienPaar { E: number; B: number }
/** elektrische Feldstärke in V/m, Flussdichte in T; die Auswahlgeschwindigkeit bleibt glatt */
const WIEN_PAARE: WienPaar[] = [2000, 3000, 4000, 5000, 6000, 8000, 10000].flatMap((E) =>
  [0.005, 0.01, 0.02].map((B) => ({ E, B })));
/** Falsche Formeln: eine Option ist länger als die richtige, damit die Länge nicht verrät. */
const WIEN_FALSCH: Rel["falsch"] = [
  { gleichung: "v = (2 · B) : E", grund: "Zähler und Nenner sind vertauscht, und der Faktor 2 gehört nicht dazu: Die elektrische Feldstärke steht oben." },
  { gleichung: "v = E · B", grund: "Im Wien-Filter heben sich $q \\cdot E$ und $q \\cdot v \\cdot B$ auf. Setze beide gleich: Musst du teilen oder malnehmen?" },
  { gleichung: "E = v : B", grund: "Im Wien-Filter ist $v = \\frac{E}{B}$. Musst du zum Umstellen nach $E$ teilen oder malnehmen?" },
];
const wienL2: Gen = (rng) => {
  const s = pick(rng, WIEN_PAARE);
  return gg(rng, { rel: R.VEB, ziel: "v", vals: { E: [s.E, "V/m"], B: [s.B, "T"] }, stufe: 2, einheit: "km/s", units: ["km/s", "m/s", "cm/s", "V/m"], umrechnen: false, falsche: WIEN_FALSCH, context: "Auswahlgeschwindigkeit", namen: { v: "ausgewählte Geschwindigkeit", E: "elektrische Feldstärke", B: "magnetische Flussdichte" },
    aufgabe: `In einem Wien-Filter herrscht ein elektrisches Feld mit ${sg(s.E, "V/m", "E")} und ein dazu senkrechtes Magnetfeld mit ${sg(s.B, "T", "B")}. Welche Geschwindigkeit haben die Teilchen, die den Filter ungehindert passieren?`, antwort: "Die Teilchen haben die Geschwindigkeit {wert}." });
};
const WIEN_3: Frage[] = [
  { f: "Ein Teilchen im Wien-Filter ist schneller als die Auswahlgeschwindigkeit $\\frac{E}{B}$. Was geschieht mit ihm?", r: "Es wird in Richtung der magnetischen Kraft abgelenkt.", w: [{ text: "Die elektrische Kraft überwiegt, das Teilchen wird in Feldrichtung abgelenkt.", grund: "Die magnetische Kraft wächst mit der Geschwindigkeit, die elektrische nicht." }, { text: "Es fliegt geradeaus durch.", grund: "Geradeaus fliegt nur ein Teilchen mit genau $v = \\frac{E}{B}$." }, { text: "Es bleibt im Filter stehen.", grund: "Die Kräfte bremsen das Teilchen nicht bis zum Stillstand ab." }], h: "Welche der beiden Kräfte wächst mit der Geschwindigkeit?", e: "Bei $v > \\frac{E}{B}$ ist $q \\cdot v \\cdot B > q \\cdot E$. Die Kräfte heben sich nicht auf, das Teilchen wird abgelenkt." },
  { f: "Ein Teilchen im Wien-Filter ist langsamer als $\\frac{E}{B}$. Was geschieht mit ihm?", r: "Es wird zur elektrischen Kraft hin abgelenkt.", w: [{ text: "Die magnetische Kraft überwiegt.", grund: "Bei kleiner Geschwindigkeit ist die magnetische Kraft klein." }, { text: "Es fliegt geradeaus durch.", grund: "Geradeaus fliegt nur ein Teilchen mit genau $v = \\frac{E}{B}$." }, { text: "Es wird beschleunigt, bis es $\\frac{E}{B}$ erreicht.", grund: "Die Kräfte ändern die Richtung, sie stellen keine feste Geschwindigkeit ein." }], h: "Wie groß ist die magnetische Kraft bei kleiner Geschwindigkeit?", e: "Bei $v < \\frac{E}{B}$ ist die magnetische Kraft kleiner als die elektrische, die Kräfte heben sich nicht auf." },
  { f: "Warum kommt es auf die Ladung des Teilchens nicht an, ob es den Wien-Filter passiert?", r: "Die Ladung kürzt sich in beiden Kräften heraus.", w: [{ text: "Weil sich Ladungen nicht im Feld bewegen.", grund: "Ladungen bewegen sich im Feld, nur das Gleichgewicht hängt nicht von ihnen ab." }, { text: "Weil das Magnetfeld nur auf neutrale Teilchen wirkt.", grund: "Das Magnetfeld wirkt auf geladene Teilchen, nicht auf neutrale." }, { text: "Weil die Masse die Ladung ausgleicht.", grund: "Masse und Ladung sind verschiedene Größen und gleichen sich nicht aus." }], h: "Was folgt, wenn du beide Kräfte gleichsetzt?", e: "$q \\cdot E = q \\cdot v \\cdot B$ gibt $v = \\frac{E}{B}$ ohne $q$." },
  { f: "Warum hängt die Auswahlgeschwindigkeit nicht von der Masse des Teilchens ab?", r: "Die Masse kommt in keiner der beiden Kräfte vor.", w: [{ text: "Weil schwere Teilchen schneller sind.", grund: "Die Masse bestimmt die Beschleunigung, nicht die Auswahlgeschwindigkeit." }, { text: "Weil die Gravitation die Bewegung der Teilchen bestimmt.", grund: "Die Gewichtskraft ist hier viel kleiner als die elektrischen und magnetischen Kräfte." }, { text: "Weil die Masse die Ladung aufhebt.", grund: "Masse und Ladung sind verschieden und heben sich nicht auf." }], h: "Schreibe die beiden Kräfte auf. Kommt die Masse darin vor?", e: "Beide Kräfte enthalten keine Masse. Deshalb wählt der Filter nach der Geschwindigkeit, nicht nach der Masse." },
  { f: "Du verdoppelst die elektrische Feldstärke und lässt $B$ gleich. Wie ändert sich die Auswahlgeschwindigkeit?", r: "Sie verdoppelt sich.", w: [{ text: "Sie halbiert sich.", grund: "Die Feldstärke steht im Zähler von $v = \\frac{E}{B}$." }, { text: "Sie bleibt gleich.", grund: "Die Auswahlgeschwindigkeit ändert sich mit der Feldstärke." }, { text: "Sie vervierfacht sich.", grund: "Die Geschwindigkeit wächst linear mit $E$, nicht mit ihrem Quadrat." }], h: "Wie wirkt eine Änderung von $E$ im Zähler des Bruchs?", e: "$v = \\frac{E}{B}$ ist proportional zu $E$." },
  { f: "Du verdoppelst die magnetische Flussdichte und lässt $E$ gleich. Wie ändert sich die Auswahlgeschwindigkeit?", r: "Sie halbiert sich.", w: [{ text: "Sie verdoppelt sich.", grund: "Die Flussdichte steht im Nenner von $v = \\frac{E}{B}$." }, { text: "Sie bleibt gleich.", grund: "Die Auswahlgeschwindigkeit ändert sich mit der Flussdichte." }, { text: "Sie wird zu null.", grund: "Bei endlicher Flussdichte bleibt die Geschwindigkeit größer als null." }], h: "Wie wirkt eine Änderung von $B$ im Nenner des Bruchs?", e: "$v = \\frac{E}{B}$ ist antiproportional zu $B$." },
  { f: "Du verdoppelst $E$ und $B$ gleichzeitig. Wie ändert sich die Auswahlgeschwindigkeit?", r: "Sie bleibt gleich.", w: [{ text: "Sie verdoppelt sich.", grund: "Beide Größen verdoppeln sich, ihr Verhältnis bleibt gleich." }, { text: "Sie halbiert sich.", grund: "Beide Größen verdoppeln sich, ihr Verhältnis bleibt gleich." }, { text: "Sie vervierfacht sich.", grund: "Der Faktor 2 kürzt sich in $v = \\frac{E}{B}$." }], h: "Was bleibt vom Bruch $\\frac{E}{B}$, wenn Zähler und Nenner beide verdoppelt werden?", e: "$\\frac{2 \\cdot E}{2 \\cdot B} = \\frac{E}{B}$." },
  { f: "Du halbierst die elektrische Feldstärke und lässt $B$ gleich. Wie ändert sich die Auswahlgeschwindigkeit?", r: "Sie halbiert sich.", w: [{ text: "Sie verdoppelt sich.", grund: "Die Feldstärke steht im Zähler: Eine kleinere Feldstärke ergibt eine kleinere Geschwindigkeit." }, { text: "Sie bleibt gleich.", grund: "Die Auswahlgeschwindigkeit ändert sich mit der Feldstärke." }, { text: "Sie viertelt sich.", grund: "Die Geschwindigkeit fällt linear mit $E$, nicht mit ihrem Quadrat." }], h: "Wie wirkt eine Änderung von $E$ im Zähler des Bruchs?", e: "$v = \\frac{E}{B}$ ist proportional zu $E$." },
  { f: "Du polst das elektrische Feld um, das Magnetfeld bleibt gleich. Was geschieht mit Teilchen, die vorher geradeaus flogen?", r: "Sie werden in Richtung der elektrischen Kraft abgelenkt.", w: [{ text: "Sie fliegen weiter geradeaus.", grund: "Die elektrische Kraft zeigt jetzt in die andere Richtung und hebt die magnetische nicht mehr auf." }, { text: "Sie werden entgegen der elektrischen Kraft abgelenkt, weil die magnetische Kraft überwiegt.", grund: "Nach dem Umpolen zeigen beide Kräfte in dieselbe Richtung; die magnetische überwiegt nicht." }, { text: "Sie bleiben stehen.", grund: "Die Kräfte bremsen die Teilchen nicht bis zum Stillstand ab." }], h: "Wie ändert sich die Richtung der elektrischen Kraft beim Umpolen?", e: "Die elektrische Kraft kehrt sich um, die magnetische nicht. Die Kräfte heben sich nicht mehr auf." },
  { f: "Ein neutrales Teilchen fliegt durch den Wien-Filter. Was geschieht mit ihm?", r: "Es fliegt geradeaus.", w: [{ text: "Es wird vom elektrischen Feld abgelenkt.", grund: "Das elektrische Feld wirkt nur auf geladene Teilchen." }, { text: "Es wird vom Magnetfeld abgelenkt.", grund: "Das Magnetfeld wirkt nur auf bewegte geladene Teilchen." }, { text: "Es bleibt im Filter stehen.", grund: "Ohne Kraft behält es seine Geschwindigkeit bei." }], h: "Welche Kräfte wirken auf ein Teilchen ohne Ladung?", e: "Beide Kräfte sind proportional zur Ladung. Ohne Ladung wirkt keine Kraft." },
];

// ---- ladtr-wien-herleitung
const WIEN_H = {
  zeilen: [
    { tex: "$v \\perp B$ und $v \\perp E$", grund: "Die Teilchen fliegen quer zu beiden Feldern, nur dann wirken die Kräfte quer zur Bewegung" },
    { tex: "$F_{\\mathrm{el}} = q \\cdot E$", grund: "Elektrische Kraft auf die Ladung im Feld" },
    { tex: "$F_{\\mathrm{L}} = q \\cdot v \\cdot B$", grund: "Lorentzkraft auf das Teilchen, das sich senkrecht zum Magnetfeld bewegt" },
    { tex: "$F_{\\mathrm{el}} = F_{\\mathrm{L}}$", grund: "Bedingung für geradlinige Bewegung: Die Kräfte sind gleich groß und entgegengesetzt" },
    { tex: "$q \\cdot E = q \\cdot v \\cdot B$", grund: "Die beiden Kräfte werden eingesetzt" },
    { tex: "$E = v \\cdot B$", grund: "Teilen durch $q$: Die Ladung kürzt sich heraus" },
    { tex: "$v = \\frac{E}{B}$", grund: "Teilen durch $B$: Die Auswahlgeschwindigkeit folgt" },
  ],
  luecken: [
    { f: "Wie lautet die Bedingung für das geradlinige Durchfliegen?", r: "$F_{\\mathrm{el}} = F_{\\mathrm{L}}$", w: [{ text: "$F_{\\mathrm{el}} > F_{\\mathrm{L}} > 0$", grund: "Bei ungleichen Kräften wird das Teilchen zur stärkeren Kraft hin abgelenkt; geradeaus fliegt es nur bei gleich großen Kräften." }, { text: "$F_{\\mathrm{el}} < F_{\\mathrm{L}}$", grund: "Bei ungleichen Kräften wird das Teilchen zur stärkeren Kraft hin abgelenkt." }, { text: "$F_{\\mathrm{el}} = 0$ und $F_{\\mathrm{L}} = 0$", grund: "Beide Kräfte sind ungleich 0; im Gleichgewicht sind sie gleich groß und entgegengesetzt." }], h: "Was muss für die beiden Kräfte gelten, damit das Teilchen geradeaus fliegt?", e: "Gleichgewicht der Kräfte, die Richtung ändert sich nicht." },
    { f: "Welche Zeile folgt, wenn du $q \\cdot E = q \\cdot v \\cdot B$ durch $q$ teilst?", r: "$E = v \\cdot B$", w: [{ text: "$E = \\frac{v}{B}$", grund: "Beim Teilen durch $q$ bleiben $v$ und $B$ im Produkt stehen." }, { text: "$E = q \\cdot v \\cdot B$", grund: "Beim Teilen durch $q$ darf $q$ nicht stehen bleiben." }, { text: "$E = \\frac{B}{v}$", grund: "Zähler und Nenner sind vertauscht: $v$ und $B$ stehen als Produkt." }], h: "Welche Größe steht auf beiden Seiten als Faktor?", e: "Die Ladung kürzt sich heraus: $E = v \\cdot B$." },
    { f: "Welche Zeile folgt, wenn du $E = v \\cdot B$ durch $B$ teilst?", r: "$v = \\frac{E}{B}$", w: [{ text: "$v = E \\cdot B$", grund: "Beim Teilen durch $B$ entsteht ein Bruch, kein Produkt." }, { text: "$v = \\frac{B}{E}$", grund: "Zähler und Nenner sind vertauscht: Die elektrische Feldstärke steht oben." }, { text: "$v = \\frac{q \\cdot E}{B}$", grund: "Die Ladung ist schon herausgekürzt und gehört nicht mehr in die Gleichung." }], h: "Was erhältst du, wenn du beide Seiten durch $B$ teilst?", e: "$v = \\frac{E}{B}$." },
    { f: "Warum hängt die Auswahlgeschwindigkeit nicht von der Ladung ab?", r: "Die Ladung steht auf beiden Seiten und kürzt sich heraus.", w: [{ text: "Weil die Ladung im Wien-Filter immer null ist.", grund: "Im Filter fliegen geladene Teilchen, sonst wirkten keine Kräfte." }, { text: "Weil die elektrische Kraft nicht von der Ladung abhängt.", grund: "Die elektrische Kraft ist $q \\cdot E$, sie hängt von der Ladung ab." }, { text: "Weil die magnetische Kraft nicht von der Ladung des Teilchens abhängt.", grund: "Die Lorentzkraft ist $q \\cdot v \\cdot B$, sie hängt von der Ladung ab." }], h: "Was geschieht mit $q$, wenn du beide Kräfte gleichsetzt?", e: "$q$ steht in beiden Kräften und kürzt sich beim Gleichsetzen." },
  ] as { f: string; r: string; w: Falsch[]; h: string; e: string }[],
};
const wienH = (stufe: 1 | 2 | 3): Gen => (rng) => herleitungStufen(rng, { aufgabe: `${pick(rng, ["Teilchen durchfliegen einen Wien-Filter, in dem ein elektrisches und ein magnetisches Feld senkrecht aufeinander stehen.", "Ein Geschwindigkeitsfilter besteht aus gekreuzten elektrischen und magnetischen Feldern.", "In einem Wien-Filter werden geladene Teilchen nach ihrer Geschwindigkeit ausgewählt.", "Ein Teilchenstrahl durchläuft ein Gebiet mit gekreuztem E- und B-Feld.", "Vor einem Massenspektrometer steht ein Wien-Filter.", "Geladene Teilchen fliegen senkrecht zu zwei gekreuzten Feldern."])} ${pick(rng, ["Leite die Geschwindigkeit her, mit der die Teilchen geradeaus fliegen.", "Zeige, bei welcher Geschwindigkeit die Teilchen nicht abgelenkt werden.", "Leite die Auswahlgeschwindigkeit her.", "Begründe, welche Geschwindigkeit der Filter auswählt."])}`, ...WIEN_H }, stufe);

// ---- ladtr-spez-ladung
const PRINZIP = [
  { s: "Glühkathode", w: "Sie sendet die Elektronen aus, die danach beschleunigt werden." },
  { s: "Beschleunigungsspannung", w: "Sie beschleunigt die Elektronen und legt ihre Energie fest." },
  { s: "Helmholtz-Spulen", w: "Sie erzeugen ein nahezu homogenes Magnetfeld im Inneren." },
  { s: "Lorentzkraft", w: "Sie zwingt die Elektronen auf eine Kreisbahn." },
  { s: "Leuchtspur im Restgas", w: "Das Gas leuchtet entlang der Bahn und macht sie sichtbar." },
  { s: "Messgrößen", w: "Spannung, Spulenstrom und Bahnradius werden gemessen." },
  { s: "Umpolen der Spulen", w: "Die Bahn dreht sich in die andere Richtung." },
  { s: "Evakuiertes Rohr", w: "Es verhindert Stöße der Elektronen mit Luftmolekülen." },
];
const spezL1: Gen = (rng) => {
  const p = pickN(rng, PRINZIP, 5);
  return { context: "Prinzip", intro: intro("Mit dem Fadenstrahlrohr bestimmst du die spezifische Ladung $\\frac{e}{m}$ des Elektrons."),
    steps: [step("Ordne jedem Teil des Versuchs seine Aufgabe zu.", [zuordnen(rng, p.map((x) => ({ links: x.s, rechts: x.w })), pickN(rng, PRINZIP.filter((x) => !p.includes(x)), 1).map((x) => x.w))],
      "Überlege, welcher Teil das Elektron beschleunigt, welcher es auf die Kreisbahn zwingt und was man misst.", p.map((x) => `${x.s}: ${x.w}`).join(" "))] };
};
const HELM: Rel = { gl: "B = (4/5)^(3/2) · μ_0 · n · I : R", links: "B", rechts: "(4/5)^(3/2)*μ_0*n*I/R", sym: ["B", "μ_0", "n", "I", "R"], loes: {},
  falsch: [{ gleichung: "B = (4/5)^(3/2) · μ_0 · n · I · R", grund: "Der Spulenradius steht im Nenner: Ein größerer Radius macht das Feld schwächer." }, { gleichung: "B = (4/5)^(3/2) · μ_0 · n : (I · R^2)", grund: "Die Stromstärke steht im Zähler, und der Radius geht nur einfach ein: Mehr Strom erzeugt ein stärkeres Feld." }, { gleichung: "B = (4/5)^(3/2) · μ_0 · I : (n · R)", grund: "Die Windungszahl steht im Zähler: Mehr Windungen erzeugen ein stärkeres Feld." }] };
const SPULENSTROM = [0.3, 0.4, 0.5, 0.6, 0.75, 0.9, 1, 1.1, 1.25, 1.4, 1.5, 1.6, 1.75, 1.9, 2, 2.2, 2.4, 2.5, 2.75, 3, 3.2];
const spezL2: Gen = (rng) => {
  const I = pick(rng, SPULENSTROM);
  const B = rund(helmholtzB(I) * 1000, 4);
  return rechnen(rng, { stufe: 2, rel: HELM, ziel: "B", context: "B aus dem Spulenstrom", vals: { μ_0: [MU0, "T·m/A"], n: [K.spule.n, "1"], I: [I, "A"], R: [K.spule.R, "m"] }, einheit: "mT", units: ["mT", "T", "µT", "A"], formelNennen: false,
    aufgabe: `Im Fadenstrahlrohr erzeugen zwei Helmholtzspulen mit je ${K.spule.n} Windungen und dem Radius ${sg(K.spule.R, "m", "R")} das Magnetfeld; der Spulenstrom ist ${sg(I, "A", "I")}. Verwende ${KT_MU0}. Wie groß ist die Flussdichte in der Mitte zwischen den Spulen?`,
    erklaerung: `Das Ergebnis ist ${sg(B, "mT", "B", 4)}.`,
    vor: [formelSchritt(rng, HELM)] });
};
const spezL3: Gen = (rng) => {
  for (let i = 0; i < 40; i++) {
    const spec: SimMessenSpec = pick(rng, [{ strom: 1.5, spannungen: [100, 200, 300] }, { strom: 1.5, spannungen: [120, 180, 240] }, { strom: 1.2, spannungen: [100, 150, 200] }, { strom: 1.8, spannungen: [120, 200, 280] }, { strom: 2, spannungen: [100, 150, 200] }, { strom: 1.3, spannungen: [100, 160, 220] }, { strom: 1.7, spannungen: [110, 170, 240] }, SIM_MESSEN_STANDARD]) as SimMessenSpec;
    try {
      const a = simMessen(spec, rng);
      const steps = a.steps.filter((s) => !s.instruction.includes("spezifische Ladung des Elektrons"));
      const em = rund((K.e / K.m) / 1e11, 3);
      const eStep = step("Berechne die spezifische Ladung des Elektrons aus der Steigung $a$ der Ausgleichsgeraden. Rechne die Steigung vorher in $\\mathsf{\\frac{V}{m^{2}}}$ um: $1\\,\\mathsf{cm^{2}} = 10^{-4}\\,\\mathsf{m^{2}}$.",
        [{ t: "text", parts: ["$\\frac{e}{m} =$ ", { gap: "number", answer: em, decimal: true, relTolerance: 0.06 }, " $\\cdot 10^{11}\\,\\mathsf{\\frac{C}{kg}}$"] }],
        "Welche Einheit hat die Steigung, und wie formst du die Gleichung für $\\frac{e}{m}$ um?",
        `Mit der Steigung aus der Auswertung ergibt sich etwa $${de(em)} \\cdot 10^{11}\\,\\mathsf{\\frac{C}{kg}}$. Der Literaturwert ist $1{,}76 \\cdot 10^{11}\\,\\mathsf{\\frac{C}{kg}}$.`);
      return { intro: a.intro, steps: [...steps, eStep], context: `Spulenstrom ${spec.strom} A` };
    } catch { /* anderer Aufbau */ }
  }
  throw new Error("spezL3: kein ablesbarer Aufbau");
};

// ---- ladtr-fadenstrahl-herleitung
const FADEN_H = {
  zeilen: [
    { tex: "$e \\cdot U_{\\mathrm{B}} = \\frac{1}{2} \\cdot m \\cdot v^{2}$", grund: "Energiebilanz: Die Elektronen gewinnen beim Beschleunigen die Bewegungsenergie" },
    { tex: "$e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r}$", grund: "Die Lorentzkraft wirkt als Zentripetalkraft auf der Kreisbahn" },
    { tex: "$e \\cdot B = \\frac{m \\cdot v}{r}$", grund: "Teilen durch $v$: Die Geschwindigkeit kürzt sich auf der rechten Seite" },
    { tex: "$v = \\frac{e \\cdot B \\cdot r}{m}$", grund: "Mit $r$ multiplizieren und durch $m$ teilen" },
    { tex: "$e \\cdot U_{\\mathrm{B}} = \\frac{1}{2} \\cdot m \\cdot \\left(\\frac{e \\cdot B \\cdot r}{m}\\right)^{2}$", grund: "Die Geschwindigkeit $v$ wird in die Energiebilanz eingesetzt" },
    { tex: "$e \\cdot U_{\\mathrm{B}} = \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{2 \\cdot m}$", grund: "Das Quadrat wird ausmultipliziert und gekürzt" },
    { tex: "$U_{\\mathrm{B}} = \\frac{e \\cdot B^{2} \\cdot r^{2}}{2 \\cdot m}$", grund: "Teilen durch $e$: Die Ladung steht nur noch auf der rechten Seite" },
    { tex: "$\\frac{e}{m} = \\frac{2 \\cdot U_{\\mathrm{B}}}{B^{2} \\cdot r^{2}}$", grund: "Mit $2$ multiplizieren und durch $B^{2} \\cdot r^{2}$ teilen" },
  ],
  luecken: [
    { f: "Welche Kraft liefert die Zentripetalkraft auf der Kreisbahn im Magnetfeld?", r: "Die Lorentzkraft", w: [{ text: "Die Gewichtskraft des Elektrons", grund: "Die Gewichtskraft ist gegen die Lorentzkraft verschwindend klein und zeigt nach unten, nicht zum Kreismittelpunkt." }, { text: "Die elektrische Kraft $e \\cdot E$", grund: "Im Fadenstrahlrohr gibt es auf der Kreisbahn kein elektrisches Feld, nur das Magnetfeld." }, { text: "Die Reibung im Restgas", grund: "Die Reibung bremst den Strahl, sie liefert aber keine Kraft zum Kreismittelpunkt." }], h: "Welches Feld wirkt auf der Kreisbahn?", e: "Die Lorentzkraft steht senkrecht zur Geschwindigkeit und zeigt zum Kreismittelpunkt." },
    { f: "Welche Zeile erhältst du aus $e \\cdot v \\cdot B = \\frac{m \\cdot v^{2}}{r}$ nach dem Teilen durch $v$?", r: "$e \\cdot B = \\frac{m \\cdot v}{r}$", w: [{ text: "$e \\cdot B = \\frac{m \\cdot v^{2}}{r}$", grund: "Auf der rechten Seite wurde nicht durch $v$ geteilt." }, { text: "$e \\cdot B = m \\cdot v \\cdot r$", grund: "Beim Teilen durch $v$ bleibt $\\frac{m \\cdot v}{r}$ stehen." }, { text: "$e \\cdot B = \\frac{m}{v \\cdot r}$", grund: "Beim Teilen durch $v$ steht $v$ nicht im Nenner des Bruchs." }], h: "Was bleibt von $\\frac{m \\cdot v^{2}}{r}$, wenn du Zähler und Nenner durch $v$ teilst?", e: "$\\frac{m \\cdot v^{2}}{r \\cdot v} = \\frac{m \\cdot v}{r}$." },
    { f: "Setze $v = \\frac{e \\cdot B \\cdot r}{m}$ in $e \\cdot U_{\\mathrm{B}} = \\frac{1}{2} \\cdot m \\cdot v^{2}$ ein. Welche Zeile erhältst du?", r: "$e \\cdot U_{\\mathrm{B}} = \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{2 \\cdot m}$", w: [{ text: "$e \\cdot U_{\\mathrm{B}} = \\frac{e \\cdot B \\cdot r}{2 \\cdot m}$", grund: "Die Geschwindigkeit wird quadriert, nicht nur eingesetzt." }, { text: "$e \\cdot U_{\\mathrm{B}} = \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{2}$", grund: "Im Nenner steht die Masse $m$, sie kürzt sich nicht vollständig." }, { text: "$e \\cdot U_{\\mathrm{B}} = 2 \\cdot m \\cdot \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{m^{2}}$", grund: "Der Faktor 2 und die Masse stehen an der falschen Stelle: Das Quadrat gehört in den Zähler, im Nenner bleibt $m$." }], h: "Was geschieht mit dem Quadrat der Geschwindigkeit, wenn du $v$ in die Energiebilanz einsetzt?", e: "$\\frac{1}{2} \\cdot m \\cdot \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{m^{2}} = \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{2 \\cdot m}$." },
    { f: "Welche Gleichung für $\\frac{e}{m}$ folgt aus $e \\cdot U_{\\mathrm{B}} = \\frac{e^{2} \\cdot B^{2} \\cdot r^{2}}{2 \\cdot m}$?", r: "$\\frac{e}{m} = \\frac{2 \\cdot U_{\\mathrm{B}}}{B^{2} \\cdot r^{2}}$", w: [{ text: "$\\frac{e}{m} = \\frac{U_{\\mathrm{B}}}{B \\cdot r}$", grund: "Die Gleichung folgt aus dem Quadrat der Geschwindigkeit: $B$ und $r$ stehen im Quadrat, und der Faktor 2 fehlt." }, { text: "$\\frac{e}{m} = \\frac{B^{2} \\cdot r^{2}}{2 \\cdot U_{\\mathrm{B}}}$", grund: "Zähler und Nenner sind vertauscht." }, { text: "$\\frac{e}{m} = 2 \\cdot U_{\\mathrm{B}} \\cdot B^{2} \\cdot r^{2} \\cdot m$", grund: "Die Masse steht im Nenner, nicht als weiterer Faktor im Zähler." }], h: "Wie stellst du die Gleichung nach $\\frac{e}{m}$ um?", e: "Umstellen ergibt $\\frac{e}{m} = \\frac{2 \\cdot U_{\\mathrm{B}}}{B^{2} \\cdot r^{2}}$." },
  ] as { f: string; r: string; w: Falsch[]; h: string; e: string }[],
};
const fadenH = (stufe: 1 | 2 | 3): Gen => (rng) => herleitungStufen(rng, { aufgabe: `${pick(rng, ["Elektronen werden im Fadenstrahlrohr mit der Spannung $U_{\\mathrm{B}}$ beschleunigt und laufen im Magnetfeld auf einer Kreisbahn.", "Im Fadenstrahlrohr laufen Elektronen nach dem Beschleunigen auf einem Kreis.", "Ein Helmholtz-Spulenpaar lenkt den Elektronenstrahl im Fadenstrahlrohr auf eine Kreisbahn.", "Aus Beschleunigungsspannung, Flussdichte und Radius soll die spezifische Ladung folgen.", "Der Elektronenstrahl im Fadenstrahlrohr zeichnet eine leuchtende Kreisbahn.", "Du misst im Fadenstrahlrohr den Radius der Bahn bei bekannter Spannung und bekanntem Feld."])} ${pick(rng, ["Leite eine Gleichung für $\\frac{e}{m}$ her.", "Leite her, wie man $\\frac{e}{m}$ aus $U_{\\mathrm{B}}$, $B$ und $r$ berechnet.", "Bestimme $\\frac{e}{m}$ aus den Messgrößen.", "Zeige, wie die spezifische Ladung des Elektrons aus dem Versuch folgt."])}`, ...FADEN_H }, stufe);

// ---- ladtr-felder-kombination
/** Skizze: gekreuzte Felder, Platten waagerecht, Magnetfeld in die Zeichenebene hinein */
function kombSketch(): SketchContent {
  const items: SketchItem[] = [
    { k: "rect", at: [1, 4.6], w: 7, h: 0.45, fill: "muted", label: "+" },
    { k: "rect", at: [1, 1.0], w: 7, h: 0.45, fill: "muted", label: "−" },
    { k: "line", from: [2.2, 4.6], to: [2.2, 1.45], arrow: true, color: "g2" },
    { k: "line", from: [4.0, 4.6], to: [4.0, 1.45], arrow: true, color: "g2" },
    { k: "line", from: [5.8, 4.6], to: [5.8, 1.45], arrow: true, color: "g2" },
    { k: "line", from: [7.6, 4.6], to: [7.6, 1.45], arrow: true, color: "g2" },
    { k: "text", at: [2.2, 3.9], text: "E", place: "w", color: "g2" },
    { k: "text", at: [3.1, 3.0], text: "⊗", color: "g3" },
    { k: "text", at: [4.9, 3.0], text: "⊗", color: "g3" },
    { k: "text", at: [6.7, 3.0], text: "⊗", color: "g3" },
    { k: "text", at: [3.1, 2.0], text: "⊗", color: "g3" },
    { k: "text", at: [4.9, 2.0], text: "⊗", color: "g3" },
    { k: "text", at: [6.7, 2.0], text: "⊗", color: "g3" },
    { k: "text", at: [8.0, 3.5], text: "B", place: "e", color: "g3" },
    { k: "line", from: [0.4, 3.0], to: [8.6, 3.0], arrow: true, thick: true, color: "g1", label: "v" },
    { k: "mark", at: [0.9, 3.0], label: "−q" },
  ];
  return { t: "sketch", width: 9, height: 5.6, items, alt: "Zwei waagerechte Platten erzeugen ein elektrisches Feld nach unten. Das Magnetfeld zeigt in die Zeichenebene hinein. Ein geladenes Teilchen fliegt waagerecht zwischen den Platten hindurch." };
}
const KOMB_1: Frage[] = [
  { f: "Ein geladenes Teilchen fliegt senkrecht zu den Feldlinien in ein homogenes elektrisches Feld. Welche Bahn beschreibt es?", r: "Eine Parabel.", w: [{ text: "Einen Kreis.", grund: "Für einen Kreis müsste die Kraft immer senkrecht zur Geschwindigkeit stehen; hier hat sie eine feste Richtung." }, { text: "Eine Gerade.", grund: "Die konstante Kraft lenkt das Teilchen quer zur Flugrichtung ab." }, { text: "Eine Spirale um die Feldlinien.", grund: "Eine Spirale entsteht im Magnetfeld bei schrägem Eintritt, nicht im homogenen elektrischen Feld." }], h: "Wie groß ist die Kraft, und in welche Richtung zeigt sie?", e: "Quer zur Flugrichtung wirkt eine konstante Kraft: Die Bahn ist wie beim waagerechten Wurf eine Parabel." },
  { f: "Ein geladenes Teilchen fliegt senkrecht zu den Feldlinien in ein homogenes Magnetfeld. Welche Bahn beschreibt es?", r: "Einen Kreis.", w: [{ text: "Eine Parabel.", grund: "Eine Parabel braucht eine konstante Kraft in eine feste Richtung; die Lorentzkraft dreht mit." }, { text: "Eine Gerade.", grund: "Die Lorentzkraft lenkt das Teilchen ständig zur Seite." }, { text: "Eine Hyperbel.", grund: "Bei konstanter Geschwindigkeit senkrecht zum Feld bleibt der Radius konstant." }], h: "Wie steht die Lorentzkraft zur Geschwindigkeit?", e: "Die Kraft ändert nur die Richtung der Geschwindigkeit, nicht ihren Betrag: Kreisbahn." },
  { f: "Ein Teilchen fliegt parallel zu den Feldlinien in ein homogenes Magnetfeld. Welche Bahn beschreibt es?", r: "Es fliegt geradeaus.", w: [{ text: "Es läuft auf einem Kreis.", grund: "Die Lorentzkraft verschwindet, wenn die Bewegung parallel zum Feld ist." }, { text: "Es läuft auf einer Parabel.", grund: "Ohne Kraft gibt es keine Krümmung der Bahn." }, { text: "Es bleibt stehen.", grund: "Ohne Kraft behält das Teilchen seine Geschwindigkeit." }], h: "Wann verschwindet die Lorentzkraft?", e: "$F_{\\mathrm{L}} = q \\cdot v \\cdot B \\cdot \\sin(\\alpha)$ mit $\\alpha = 0$ ist null." },
  { f: "Ein Teilchen fliegt parallel zu den Feldlinien in ein homogenes elektrisches Feld. Wie verändert sich seine Bewegung?", r: "Es wird schneller oder langsamer, die Bahn bleibt eine Gerade.", w: [{ text: "Es läuft auf einem Kreis.", grund: "Die elektrische Kraft wirkt längs der Bewegung, nicht quer dazu." }, { text: "Es läuft auf einer Parabel, weil die Kraft ständig quer zur Bewegung wirkt.", grund: "Für eine Parabel müsste die Kraft quer zur Bewegung stehen; hier wirkt sie längs." }, { text: "Es wird nicht beeinflusst.", grund: "Die elektrische Kraft wirkt auch bei Bewegung parallel zum Feld." }], h: "In welche Richtung wirkt die elektrische Kraft bei Bewegung parallel zum Feld?", e: "Die Kraft ist parallel zur Bewegung: Der Betrag der Geschwindigkeit ändert sich, die Richtung bleibt." },
  { f: "Auf ein ruhendes geladenes Teilchen wirken ein elektrisches und ein magnetisches Feld. Welche Kraft wirkt auf das Teilchen?", r: "Nur die elektrische Kraft.", w: [{ text: "Nur die magnetische Kraft, weil das Feld die Bewegung krümmt.", grund: "Die Lorentzkraft ist proportional zur Geschwindigkeit; bei $v = 0$ ist sie null." }, { text: "Beide Kräfte wirken.", grund: "Die magnetische Kraft verschwindet bei ruhenden Teilchen." }, { text: "Keine der beiden Kräfte.", grund: "Die elektrische Kraft hängt nicht von der Geschwindigkeit ab." }], h: "Wie hängt die Lorentzkraft von der Geschwindigkeit ab?", e: "Ein ruhendes Teilchen spürt keine Lorentzkraft, wohl aber die elektrische Kraft." },
  { f: "Wie viel Energie nimmt ein Teilchen auf einer Kreisbahn im Magnetfeld auf?", r: "Keine, die Lorentzkraft verrichtet keine Arbeit.", w: [{ text: "Die Energie $q \\cdot v \\cdot B \\cdot r$.", grund: "Die Lorentzkraft steht senkrecht zur Bewegung und verrichtet deshalb keine Arbeit." }, { text: "Genau $\\frac{1}{2} \\cdot m \\cdot v^{2}$ je Umlauf.", grund: "Der Betrag der Geschwindigkeit bleibt konstant, die Energie ändert sich nicht." }, { text: "Sie nimmt mit jedem Umlauf zu.", grund: "Ohne Arbeit bleibt die Energie konstant." }], h: "Wie steht die Kraft zur Bewegungsrichtung?", e: "Kraft senkrecht zur Bewegung: keine Arbeit, der Betrag der Geschwindigkeit bleibt." },
  { f: "Ein Teilchen fliegt schräg zu den Feldlinien in ein homogenes Magnetfeld. Welche Bahn beschreibt es?", r: "Eine Schraubenlinie.", w: [{ text: "Eine Parabel.", grund: "Die Lorentzkraft steht immer senkrecht zur Geschwindigkeit, sie krümmt die Bahn zum Kreis." }, { text: "Eine Gerade.", grund: "Der Anteil der Geschwindigkeit senkrecht zum Feld erzeugt eine Kreisbewegung." }, { text: "Einen ebenen Kreis in der Ebene senkrecht zum Feld.", grund: "Der Anteil parallel zum Feld bleibt erhalten, deshalb entsteht eine Schraube." }], h: "Was bewirken der parallele und der senkrechte Anteil der Geschwindigkeit?", e: "Die parallele Komponente bleibt, die senkrechte erzeugt die Kreisbewegung." },
  { f: "Welche Kraft kann den Betrag der Geschwindigkeit eines geladenen Teilchens ändern?", r: "Die elektrische Kraft.", w: [{ text: "Die magnetische Kraft.", grund: "Die Lorentzkraft steht senkrecht zur Bewegung und ändert nur die Richtung." }, { text: "Beide Kräfte gleichermaßen.", grund: "Die Lorentzkraft steht senkrecht zur Bewegung. Kann sie dann Arbeit verrichten?" }, { text: "Keine der beiden Kräfte.", grund: "Wirkt keine der beiden Kräfte längs der Bahn? Prüfe jede Kraft für sich." }], h: "Welche Kraft hat einen Anteil in Bewegungsrichtung?", e: "Die elektrische Kraft kann längs der Bewegung wirken und Arbeit verrichten." },
];
const KOMB_2: Frage[] = [
  { f: "Ein Elektron läuft im Magnetfeld auf einer Kreisbahn. Wie ändert sich der Radius, wenn die Geschwindigkeit verdoppelt wird?", r: "Er verdoppelt sich.", w: faktorFalsch(2, "Der Radius wächst mit der Geschwindigkeit: $r = \\frac{m \\cdot v}{q \\cdot B}$.", "Er"), h: "Steht $v$ im Zähler oder im Nenner von $r = \\frac{m \\cdot v}{q \\cdot B}$?", e: "$r$ ist proportional zu $v$." },
  { f: "Ein Elektron läuft im Magnetfeld auf einer Kreisbahn. Wie ändert sich der Radius, wenn die Flussdichte verdoppelt wird?", r: "Er halbiert sich.", w: faktorFalsch(0.5, "Die Flussdichte steht im Nenner: Ein stärkeres Feld krümmt die Bahn stärker.", "Er"), h: "Steht $B$ im Zähler oder im Nenner?", e: "$r$ ist antiproportional zu $B$." },
  { f: "Zwei Teilchen mit gleicher Ladung und Geschwindigkeit treten in dasselbe Magnetfeld ein. Das zweite hat die doppelte Masse. Wie verhält sich sein Radius?", r: "Er ist doppelt so groß.", w: faktorFalsch(2, "Die Masse steht im Zähler: Ein schwereres Teilchen lässt sich weniger stark ablenken.", "Er"), h: "Steht die Masse im Zähler oder im Nenner?", e: "$r$ wächst mit $m$." },
  { f: "Zwei Teilchen mit gleicher Masse und Geschwindigkeit treten in dasselbe Magnetfeld ein. Das zweite hat die doppelte Ladung. Wie verhält sich sein Radius?", r: "Er ist halb so groß.", w: faktorFalsch(0.5, "Die Ladung steht im Nenner: Eine größere Ladung krümmt die Bahn stärker.", "Er"), h: "Steht die Ladung im Zähler oder im Nenner?", e: "$r$ fällt mit $q$." },
  { f: "Ein Proton und ein Elektron treten mit derselben Geschwindigkeit in dasselbe Magnetfeld ein. Welches Teilchen läuft auf dem kleineren Kreis?", r: "Das Elektron.", w: [{ text: "Das Proton.", grund: "Das Proton hat die größere Masse, sein Radius ist deshalb größer." }, { text: "Beide auf demselben Kreis.", grund: "Die Massen sind verschieden, deshalb sind auch die Radien verschieden." }, { text: "Das lässt sich ohne die Ladung nicht sagen.", grund: "Beide haben den gleichen Ladungsbetrag, nur die Massen unterscheiden sich." }], h: "Wie unterscheiden sich die Massen bei gleichem Ladungsbetrag?", e: "Das Elektron hat die kleinere Masse, deshalb ist sein Radius kleiner." },
  { f: "Wie ändert sich die Umlaufzeit eines Teilchens im Magnetfeld, wenn seine Geschwindigkeit verdoppelt wird?", r: "Sie bleibt gleich.", w: [{ text: "Sie verdoppelt sich.", grund: "Der Radius wächst mit der Geschwindigkeit, der Umfang und die Geschwindigkeit im selben Verhältnis." }, { text: "Sie halbiert sich.", grund: "Radius und Geschwindigkeit wachsen gemeinsam, die Zeit bleibt gleich." }, { text: "Sie vervierfacht sich.", grund: "Die Umlaufzeit hängt nicht vom Quadrat der Geschwindigkeit ab." }], h: "Wovon hängt die Umlaufzeit ab?", e: "Die Umlaufzeit hängt nicht von der Geschwindigkeit ab." },
  { f: "Ein Teilchen mit größerer Masse läuft bei gleicher Geschwindigkeit und gleicher Ladung im Magnetfeld. Wie verhält sich sein Radius?", r: "Er ist größer.", w: [{ text: "Er ist kleiner.", grund: "Die Masse steht im Zähler: Mehr Masse bedeutet einen größeren Radius." }, { text: "Er ist gleich.", grund: "Die Masse geht in den Radius ein." }, { text: "Er ist null.", grund: "Bei endlicher Masse und Geschwindigkeit bleibt der Radius endlich." }], h: "Steht die Masse im Zähler?", e: "$r = \\frac{m \\cdot v}{q \\cdot B}$ wächst mit $m$." },
  { f: "Wie ändert sich die Bewegungsenergie eines Teilchens auf einer Kreisbahn im Magnetfeld?", r: "Sie bleibt gleich.", w: [{ text: "Sie wächst mit jedem Umlauf.", grund: "Ohne Arbeit bleibt die Energie konstant." }, { text: "Sie sinkt mit jedem Umlauf.", grund: "Die Lorentzkraft bremst das Teilchen nicht ab." }, { text: "Sie verdoppelt sich bei doppelter Geschwindigkeit.", grund: "Die Geschwindigkeit ändert sich auf der Kreisbahn nicht." }], h: "Wie steht die Lorentzkraft zur Bewegungsrichtung?", e: "Kraft senkrecht zur Bewegung: keine Arbeit, die Energie bleibt gleich." },
  { f: "Bei festem Magnetfeld wird die Geschwindigkeit eines Elektrons verdreifacht. Wie ändert sich der Radius?", r: "Er verdreifacht sich.", w: faktorFalsch(3, "Der Radius wächst linear mit der Geschwindigkeit.", "Er"), h: "Steht $v$ im Zähler?", e: "$r = \\frac{m \\cdot v}{q \\cdot B}$ wächst mit $v$." },
];
const KOMB_3: Frage[] = [
  { f: "Ein Teilchen durchläuft einen Wien-Filter und danach ein reines Magnetfeld. Wovon hängt der Radius im zweiten Feld ab?", r: "Vom Verhältnis $\\frac{m}{q}$.", w: [{ text: "Nur von der Geschwindigkeit.", grund: "Die Masse und die Ladung bestimmen den Radius mit." }, { text: "Nur von der elektrischen Feldstärke.", grund: "Im zweiten Feld wirkt kein elektrisches Feld." }, { text: "Von der Dauer des Aufenthalts im Filter.", grund: "Die Dauer ändert den Radius nicht; bei gleichem $v$ und $B$ zählt nur das Verhältnis $\\frac{m}{q}$." }], h: "Was bleibt bei gleichem $v$ und $B$ für den Radius übrig?", e: "Bei gleichem $v$ und $B$ ordnet der Radius nach $\\frac{m}{q}$." },
  { f: "Zwei Isotope haben dieselbe Ladung und dieselbe Geschwindigkeit. Wie unterscheiden sich ihre Bahnen im Magnetfeld?", r: "Das schwerere Isotop läuft auf dem größeren Kreis.", w: [{ text: "Das schwerere Isotop läuft auf dem kleineren Kreis.", grund: "Die Masse steht im Zähler des Radius." }, { text: "Beide laufen auf demselben Kreis.", grund: "Die Massen sind verschieden, deshalb sind auch die Radien verschieden." }, { text: "Das leichtere Isotop wird nicht abgelenkt.", grund: "Beide sind geladen und werden abgelenkt." }], h: "Wie wirkt die Masse auf den Radius?", e: "Bei gleichem $v$, $q$ und $B$ wächst der Radius mit der Masse." },
  { f: "Zwei Teilchen haben dieselbe Masse und Geschwindigkeit, das zweite hat die doppelte Ladung. Wie unterscheiden sich ihre Radien?", r: "Der Radius des zweiten ist halb so groß.", w: [{ text: "Der Radius des zweiten ist doppelt so groß.", grund: "Die Ladung steht im Nenner des Radius." }, { text: "Beide Radien sind gleich.", grund: "Die Ladung geht in den Radius ein." }, { text: "Das zweite Teilchen läuft geradeaus.", grund: "Auch das zweite Teilchen ist geladen und wird abgelenkt." }], h: "Steht die Ladung im Zähler oder im Nenner?", e: "$r = \\frac{m \\cdot v}{q \\cdot B}$ fällt mit $q$." },
  { f: "Ein Teilchen fliegt mit $v = \\frac{E}{B}$ in einen Wien-Filter. Welche Bahn beschreibt es?", r: "Eine Gerade, weil sich die Kräfte aufheben.", w: [{ text: "Eine Parabel.", grund: "Bei aufgehobenen Kräften wirkt keine resultierende Kraft." }, { text: "Einen Kreis.", grund: "Für einen Kreis müsste eine Kraft senkrecht zur Bewegung wirken." }, { text: "Eine Spirale.", grund: "Eine Spirale entsteht nur im Magnetfeld bei schrägem Eintritt." }], h: "Wie groß sind die beiden Kräfte bei dieser Geschwindigkeit?", e: "Bei $F_{\\mathrm{el}} = F_{\\mathrm{L}}$ ist die resultierende Kraft null." },
  { f: "Ein Teilchen ist schneller als $\\frac{E}{B}$ und fliegt in den Wien-Filter. Wohin wird es abgelenkt?", r: "In Richtung der magnetischen Kraft.", w: [{ text: "In Richtung der elektrischen Kraft.", grund: "Bei hoher Geschwindigkeit überwiegt die magnetische Kraft." }, { text: "Es fliegt geradeaus.", grund: "Geradeaus fliegt nur ein Teilchen mit genau $v = \\frac{E}{B}$." }, { text: "Es wird nicht abgelenkt, sondern nur schneller.", grund: "Die Kräfte wirken quer zur Bewegung und lenken ab." }], h: "Welche Kraft überwiegt bei großer Geschwindigkeit?", e: "Bei $v > \\frac{E}{B}$ ist die magnetische Kraft größer." },
  { f: "Was misst ein Massenspektrometer mit einem Wien-Filter und einem Magnetfeld?", r: "Das Verhältnis $\\frac{m}{q}$.", w: [{ text: "Nur die Geschwindigkeit der Teilchen.", grund: "Die Geschwindigkeit wählt der Wien-Filter aus; der Radius hängt zusätzlich von $\\frac{m}{q}$ ab." }, { text: "Die elektrische Feldstärke.", grund: "Die Feldstärke ist eine eingestellte Größe, keine Messgröße der Teilchen." }, { text: "Die Dauer des Flugs durch den Filter.", grund: "Die Dauer wird nicht gemessen; der Radius ordnet die Teilchen nach $\\frac{m}{q}$." }], h: "Was legt der Wien-Filter fest, und wonach ordnet das Magnetfeld?", e: "Bei bekanntem $v$ und $B$ folgt $\\frac{m}{q}$ aus dem Radius." },
  { f: "Du kehrst im Ablenkfeld eines Massenspektrometers die Richtung des Magnetfelds um. Was geschieht mit den Teilchen?", r: "Sie werden zur anderen Seite abgelenkt.", w: [{ text: "Sie fliegen geradeaus.", grund: "Die Lorentzkraft bleibt dem Betrag nach gleich, nur ihre Richtung kehrt sich um." }, { text: "Sie werden stärker abgelenkt.", grund: "Der Betrag der Flussdichte ändert sich nicht." }, { text: "Sie werden langsamer.", grund: "Die Lorentzkraft verrichtet keine Arbeit und ändert den Betrag der Geschwindigkeit nicht." }], h: "Was ändert sich an der Lorentzkraft, wenn $B$ die Richtung wechselt?", e: "Die Kraftrichtung kehrt sich um, der Radius bleibt gleich." },
  { f: "Ein elektrisches Feld beschleunigt ein Elektron, ein Magnetfeld lenkt es danach ab. Welche Kraft ändert den Betrag der Geschwindigkeit?", r: "Die elektrische Kraft.", w: [{ text: "Die magnetische Kraft.", grund: "Die Lorentzkraft steht senkrecht zur Bewegung." }, { text: "Beide Kräfte.", grund: "Die Lorentzkraft steht senkrecht zur Bewegung. Kann sie dann Arbeit verrichten?" }, { text: "Keine der beiden Kräfte.", grund: "Das Elektron wird im elektrischen Feld schneller. Welche Kraft bewirkt das?" }], h: "Welche Kraft wirkt längs der Bewegung?", e: "Nur die elektrische Kraft hat einen Anteil in Bewegungsrichtung." },
  { f: "Ein neutrales Teilchen fliegt durch einen Wien-Filter und ein Magnetfeld. Was geschieht?", r: "Es fliegt überall geradeaus.", w: [{ text: "Es wird im Wien-Filter abgelenkt.", grund: "Beide Kräfte sind proportional zur Ladung; ohne Ladung wirkt keine Kraft." }, { text: "Es wird im Magnetfeld abgelenkt.", grund: "Das Magnetfeld wirkt nur auf geladene Teilchen." }, { text: "Es wird beschleunigt.", grund: "Ohne Kraft ändert sich die Geschwindigkeit nicht." }], h: "Welche Kräfte wirken auf ein Teilchen ohne Ladung?", e: "Ohne Ladung wirken weder elektrische noch magnetische Kraft." },
];
interface KOMB_F { E: number; B: number; v: number }
/** Feldstärke in V/m, Flussdichte in mT, Geschwindigkeit in m/s */
const KOMB_F: KOMB_F[] = [
  { E: 10000, B: 2, v: 4e6 },
  { E: 5000, B: 1, v: 2e6 },
  { E: 20000, B: 4, v: 2e6 },
  { E: 8000, B: 2, v: 2e6 },
  { E: 10000, B: 2, v: 2e6 },
  { E: 15000, B: 2, v: 5e6 },
  { E: 6000, B: 1, v: 4e6 },
  { E: 12000, B: 3, v: 3e6 },
];
interface KOMB_R { v: number; B: number }
/** Geschwindigkeit in m/s, Flussdichte in mT */
const KOMB_R: KOMB_R[] = [
  { v: 4e6, B: 2 },
  { v: 2e6, B: 2 },
  { v: 5e6, B: 1 },
  { v: 3e6, B: 4 },
  { v: 4e6, B: 1 },
  { v: 2e6, B: 1 },
  { v: 5e6, B: 4 },
  { v: 3e6, B: 2 },
];
interface KOMB_M { B: number; r: number; v: number }
/** Flussdichte in mT, Radius in cm, Geschwindigkeit in m/s */
const KOMB_M: KOMB_M[] = [
  { B: 500, r: 5, v: 1e6 },
  { B: 200, r: 5, v: 1e6 },
  { B: 800, r: 10, v: 2e6 },
  { B: 400, r: 8, v: 1e6 },
  { B: 600, r: 6, v: 2e6 },
  { B: 800, r: 4, v: 1e6 },
  { B: 300, r: 10, v: 1.5e6 },
  { B: 500, r: 2, v: 2e6 },
];
const KREIS: Rel = { gl: "r = m · v : (q · B)", links: "r", rechts: "m*v/(q*B)", sym: ["r", "m", "v", "q", "B"], loes: {},
  falsch: [{ gleichung: "r = q · B : (m · v · 2)", grund: "Zähler und Nenner sind vertauscht, und der Faktor 2 gehört nicht dazu: Masse und Geschwindigkeit stehen oben." }, { gleichung: "r = m · v · q · B", grund: "Der Radius wächst mit Masse und Geschwindigkeit, er wird aber nicht mit Ladung und Feld multipliziert." }, { gleichung: "r = q · v · B : m", grund: "Die Masse steht im Zähler, die Ladung im Nenner." }] };
const MASSE: Rel = { gl: "m = q · B · r : v", links: "m", rechts: "q*B*r/v", sym: ["m", "q", "B", "r", "v"], loes: {},
  falsch: [{ gleichung: "m = q · B : (r · v · 2)", grund: "Der Radius steht im Zähler, und der Faktor 2 gehört nicht dazu: Ein größerer Kreis gehört zu einer größeren Masse." }, { gleichung: "m = v : (q · B · r)", grund: "Zähler und Nenner sind vertauscht: Die Geschwindigkeit steht im Nenner." }, { gleichung: "m = q · v · B · r", grund: "Die Geschwindigkeit steht im Nenner, nicht als Faktor im Zähler." }] };
const ELEKTRON = "Die Elementarladung ist $1{,}602\\cdot 10^{-19}\\,\\mathsf{C}$.";
const komb1: Gen = (rng) => {
  const q = pickN(rng, KOMB_1, 2);
  const s = pick(rng, KOMB_F);
  const Fel = K.e * s.E, Fl = K.e * s.v * s.B * 1e-3;
  const F = rund(Math.abs(Fel - Fl) / 1e-15, 3);
  const fa = rund(Fel / 1e-15, 3), fl = rund(Fl / 1e-15, 3);
  return { context: "Kraft in gekreuzten Feldern", intro: [{ t: "text", parts: [`Ein Elektron fliegt waagerecht durch gekreuzte Felder. Das elektrische Feld zeigt nach unten, das Magnetfeld in die Zeichenebene hinein. ${ELEKTRON}`] }, kombSketch()],
    steps: [
      ...q.map((f) => frageSchritt(rng, f)),
      step(`Das Elektron fliegt mit ${sg(s.v, "m/s", "v")} durch Felder mit ${sg(s.E, "V/m", "E")} und ${sg(s.B, "mT", "B")}. Berechne den Betrag der resultierenden Kraft auf das Elektron in Femtonewton.`,
        [{ t: "groesse", draw: { gap: "groesse", answer: F, unit: "fN", unitMode: "any", relTolerance: 0.02, label: "$F =$", units: ["fN", "pN", "nN", "µN"] } }],
        "Berechne zuerst die elektrische Kraft $F_{\\mathrm{el}} = e \\cdot E$ und die Lorentzkraft $F_{\\mathrm{L}} = e \\cdot v \\cdot B$. Die beiden Kräfte wirken entgegengesetzt.",
        `Die elektrische Kraft ist ${sg(fa, "fN", "F_{el}")} und die Lorentzkraft ${sg(fl, "fN", "F_{L}")}. Die Kräfte wirken entgegengesetzt, also bleibt der Betrag ${sg(F, "fN", "F")}.`),
    ] };
};

const komb2: Gen = (rng) => {
  const f = pick(rng, KOMB_2);
  const s = pick(rng, KOMB_R);
  const r = rund(K.m * s.v / (K.e * s.B * 1e-3) * 100, 4);
  const a = rechnen(rng, { stufe: 2, rel: KREIS, ziel: "r", context: "Radius im Magnetfeld",
    vals: { m: [K.m, "kg"], v: [s.v, "m/s"], q: [K.e, "C"], B: [s.B, "mT"] }, einheit: "cm", units: ["cm", "mm", "m", "mT"], formelNennen: false,
    aufgabe: `Ein Elektron tritt mit ${sg(s.v, "m/s", "v")} senkrecht in ein Magnetfeld mit ${sg(s.B, "mT", "B")} ein. Wie groß ist der Radius seiner Kreisbahn?`,
    erklaerung: `Das Ergebnis ist ${sg(r, "cm", "r", 4)}.`,
    vor: [formelSchritt(rng, KREIS)] });
  return { context: "Radius im Magnetfeld", intro: a.intro, steps: [frageSchritt(rng, f), ...a.steps] };
};

const komb3: Gen = (rng) => {
  const f = pick(rng, KOMB_3);
  const s = pick(rng, KOMB_M);
  const m = rund(K.e * s.B * 1e-3 * s.r * 1e-2 / s.v / 1.66053906660e-27, 4);
  const a = rechnen(rng, { stufe: 3, rel: MASSE, ziel: "m", context: "Masse aus der Bahn",
    vals: { q: [K.e, "C"], B: [s.B, "mT"], r: [s.r, "cm"], v: [s.v, "m/s"] }, einheit: "u", units: ["u", "kg", "g", "mT"],
    aufgabe: `Ein einfach geladenes Teilchen läuft mit ${sg(s.v, "m/s", "v")} auf einer Kreisbahn vom Radius ${sg(s.r, "cm", "r")} in einem Magnetfeld von ${sg(s.B, "mT", "B")}. Wie groß ist seine Masse?`,
    erklaerung: `Das Ergebnis ist ${sg(m, "u", "m", 4)}.` });
  return { context: "Masse aus der Bahn", intro: a.intro, steps: [frageSchritt(rng, f), ...a.steps] };
};

/** KOMB: „Es fliegt geradeaus.“ hat in dieser Übung eine andere frühere Fassung als im Wien-Filter. */
const ALT_KOMB: Record<string, string> = { ...ALT_TEXTE, "Es fliegt geradeaus.": "Es fliegt geradeaus weiter, weil keine Lorentzkraft wirkt." };
/** KOMB Stufe 3: „Es fliegt geradeaus.“ steht dort unverändert; nur in KOMB_1 und im Wien-Filter hat es eine frühere Fassung. */
const ALT_KOMB3: Record<string, string> = { ...ALT_TEXTE, "Es fliegt geradeaus.": "Es fliegt geradeaus." };
/** KOMB Stufe 2: „Sie bleibt gleich.“ steht auch in der Frage zur Umlaufzeit; nur die Frage zur Bewegungsenergie wird zugeordnet. */
const ALT_KOMB2: Record<string, string> = { ...ALT_KOMB, "Sie bleibt gleich.": "Sie bleibt gleich, weil die Lorentzkraft keine Arbeit verrichtet." };
const komb2MitAlt: Gen = (rng) => {
  const t = komb2(rng);
  return { ...t, steps: t.steps.map((s) => ({ ...s, content: altInhalt(s.content, s.instruction.startsWith("Wie ändert sich die Bewegungsenergie") ? ALT_KOMB2 : ALT_KOMB) })) };
};

export const magfeldBBlocks: BlockDef[] = [
  block("hall-herleitung", mitAlt(hallH(1)), mitAlt(hallH(2)), mitAlt(hallH(3))),
  block("hall-anwenden", mitAlt(hallL1), mitAlt(hallL2), mitAlt(hallL3)),
  block("magf-spule-formel", mitAlt(spuleL1), mitAlt(spuleL2), mitAlt(spuleL3)),
  block("magf-hallsonde-messreihe", mitAlt(sondeL1), mitAlt(sondeL2), mitAlt(sondeL3)),
  block("magf-leiter-feld", mitAlt(leiterfeldL1), mitAlt(leiterfeldL2), mitAlt(leiterfeldL3)),
  block("ladtr-wien-filter", mitAlt(wienL1), mitAlt(wienL2), mitAlt((rng) => fragen(rng, WIEN_3))),
  block("ladtr-wien-herleitung", mitAlt(wienH(1)), mitAlt(wienH(2)), mitAlt(wienH(3))),
  block("ladtr-spez-ladung", mitAlt(spezL1), mitAlt(spezL2), mitAlt(spezL3)),
  block("ladtr-fadenstrahl-herleitung", mitAlt(fadenH(1)), mitAlt(fadenH(2)), mitAlt(fadenH(3))),
  block("ladtr-felder-kombination", mitAlt(komb1, ALT_KOMB), komb2MitAlt, mitAlt(komb3, ALT_KOMB3)),
];