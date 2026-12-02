// Formate zu Kern, Atom, Wellen und Bewegung, schlank aus vorhandenen Lückenarten gebaut (number, groesse, choice, match, table, select):
//   zerfall-nuklid    Zerfallsgleichung, Zerfallsreihe (Tabelle), Halbwertszeit    energieniveau  Übergang, Photonenenergie, Wellenlänge
//   spektrum          Balmer-Linien zuordnen                                       bewegungsbild  Abstände, Bewegungsart, v oder a
//   bahnkurve         Bahnform und Größe (Kreisbahn, Wurf, Ablenkung)              interferenz-ordnungen  Gangunterschied, Lage der Maxima
//   sankey            Energiefluss in Zahlen                                       stehende-welle, interferometer-weg, potenzialtopf-zustand, orbital-zuordnen
// Alle Zahlen rechnet die Funktion aus den Werten des Aufrufs (SI über si.ts, Konstanten unten); Bild-Teile (Nuklidkarte, Schirmbild,
// Stroboskopfoto, Sankey-Band) sind noch nicht gebaut, die Rechen- und Deutungsschritte stehen.
import { parseUnit } from "@schule/luecken/src/content/si";
import type { Level, Rng, SelectGap } from "../types";
import { type Aufgabe, intro, rund, selectGap, step, tabelle, wahl, zahlGap, zahlText, zg, zuordnen } from "./formatkit";

/** Konstanten (CODATA 2018) */
export const KONST = { h: 6.62607015e-34, c: 299792458, e: 1.602176634e-19, me: 9.1093837015e-31, mp: 1.67262192369e-27, g: 9.81, RH: 1.0967758e7 };
/** Photonenenergie mal Wellenlänge in eV·nm */
export const HC_EV_NM = (KONST.h * KONST.c) / KONST.e * 1e9;

const si = (wert: number, einheit: string) => {
  const u = parseUnit(einheit);
  if (!u) throw new Error(`Einheit „${einheit}“ unbekannt`);
  return wert * u.f;
};

// ---------------------------------------------------------------------------
// zerfall-nuklid

const ELEMENTE: Record<number, [string, string]> = {
  1: ["H", "Wasserstoff"], 2: ["He", "Helium"], 3: ["Li", "Lithium"], 4: ["Be", "Beryllium"], 5: ["B", "Bor"], 6: ["C", "Kohlenstoff"], 7: ["N", "Stickstoff"], 8: ["O", "Sauerstoff"],
  9: ["F", "Fluor"], 10: ["Ne", "Neon"], 11: ["Na", "Natrium"], 12: ["Mg", "Magnesium"], 13: ["Al", "Aluminium"], 14: ["Si", "Silicium"], 15: ["P", "Phosphor"],
  16: ["S", "Schwefel"], 17: ["Cl", "Chlor"], 18: ["Ar", "Argon"], 19: ["K", "Kalium"], 20: ["Ca", "Calcium"], 21: ["Sc", "Scandium"], 22: ["Ti", "Titan"], 23: ["V", "Vanadium"], 24: ["Cr", "Chrom"], 25: ["Mn", "Mangan"], 26: ["Fe", "Eisen"], 27: ["Co", "Cobalt"], 28: ["Ni", "Nickel"],
  29: ["Cu", "Kupfer"], 30: ["Zn", "Zink"], 31: ["Ga", "Gallium"], 32: ["Ge", "Germanium"], 33: ["As", "Arsen"], 34: ["Se", "Selen"], 35: ["Br", "Brom"], 36: ["Kr", "Krypton"], 37: ["Rb", "Rubidium"], 38: ["Sr", "Strontium"], 39: ["Y", "Yttrium"], 40: ["Zr", "Zirconium"], 41: ["Nb", "Niob"], 42: ["Mo", "Molybdän"], 43: ["Tc", "Technetium"], 44: ["Ru", "Ruthenium"], 45: ["Rh", "Rhodium"], 46: ["Pd", "Palladium"], 47: ["Ag", "Silber"], 48: ["Cd", "Cadmium"], 49: ["In", "Indium"], 50: ["Sn", "Zinn"], 51: ["Sb", "Antimon"], 52: ["Te", "Tellur"], 53: ["I", "Iod"], 54: ["Xe", "Xenon"], 55: ["Cs", "Caesium"], 56: ["Ba", "Barium"],
  57: ["La", "Lanthan"], 58: ["Ce", "Cer"], 59: ["Pr", "Praseodym"], 60: ["Nd", "Neodym"], 61: ["Pm", "Promethium"], 62: ["Sm", "Samarium"], 63: ["Eu", "Europium"], 64: ["Gd", "Gadolinium"], 65: ["Tb", "Terbium"], 66: ["Dy", "Dysprosium"], 67: ["Ho", "Holmium"], 68: ["Er", "Erbium"], 69: ["Tm", "Thulium"], 70: ["Yb", "Ytterbium"], 71: ["Lu", "Lutetium"], 72: ["Hf", "Hafnium"], 73: ["Ta", "Tantal"], 74: ["W", "Wolfram"], 75: ["Re", "Rhenium"], 76: ["Os", "Osmium"], 77: ["Ir", "Iridium"], 78: ["Pt", "Platin"], 79: ["Au", "Gold"], 80: ["Hg", "Quecksilber"], 81: ["Tl", "Thallium"], 82: ["Pb", "Blei"], 83: ["Bi", "Bismut"], 84: ["Po", "Polonium"], 85: ["At", "Astat"], 86: ["Rn", "Radon"], 87: ["Fr", "Francium"],
  88: ["Ra", "Radium"], 89: ["Ac", "Actinium"], 90: ["Th", "Thorium"], 91: ["Pa", "Protactinium"], 92: ["U", "Uran"], 93: ["Np", "Neptunium"], 94: ["Pu", "Plutonium"],
};
export type ZerfallArt = "alpha" | "beta-" | "beta+" | "gamma";
const ZERFALL: Record<ZerfallArt, { dA: number; dZ: number; name: string; teilchen: string; regel: string }> = {
  alpha: { dA: -4, dZ: -2, name: "α-Zerfall", teilchen: "{}^{4}_{2}\\mathsf{He}", regel: "Beim α-Zerfall gibt der Kern vier Nukleonen ab, davon zwei Protonen." },
  "beta-": { dA: 0, dZ: 1, name: "β⁻-Zerfall", teilchen: "{}^{\\,0}_{-1}\\mathsf{e}", regel: "Beim β⁻-Zerfall wird ein Neutron zu einem Proton. Die Massenzahl bleibt, die Ordnungszahl wächst um 1." },
  "beta+": { dA: 0, dZ: -1, name: "β⁺-Zerfall", teilchen: "{}^{\\,0}_{+1}\\mathsf{e}", regel: "Beim β⁺-Zerfall wird ein Proton zu einem Neutron. Die Massenzahl bleibt, die Ordnungszahl sinkt um 1." },
  gamma: { dA: 0, dZ: 0, name: "γ-Zerfall", teilchen: "\\gamma", regel: "Beim γ-Zerfall gibt der Kern nur Energie ab. Massenzahl und Ordnungszahl bleiben." },
};
export interface Nuklid { A: number; Z: number }
export const tochter = (m: Nuklid, art: ZerfallArt): Nuklid => ({ A: m.A + ZERFALL[art].dA, Z: m.Z + ZERFALL[art].dZ });
const symbol = (Z: number) => { const e = ELEMENTE[Z]; if (!e) throw new Error(`zerfall-nuklid: Element mit Z=${Z} fehlt in der Tabelle`); return e; };
export const nuklidTex = (n: Nuklid) => `{}^{${n.A}}_{${n.Z}}\\mathsf{${symbol(n.Z)[0]}}`;

/** Element-Auswahl: das richtige und drei Nachbarn aus der Tabelle */
function elementWahl(rng: Rng, Z: number): SelectGap {
  const nah = Object.keys(ELEMENTE).map(Number).filter((z) => z !== Z).sort((a, b) => Math.abs(a - Z) - Math.abs(b - Z)).slice(0, 3);
  return selectGap(rng, symbol(Z)[1], nah.map((z) => symbol(z)[1]));
}

/** Grund, warum eine gewählte Zerfallsart nicht passt (Denkfrage zum ausgesandten Teilchen) */
const ARTGRUND: Record<ZerfallArt, string> = {
  alpha: "Beim α-Zerfall wird ein Heliumkern ausgesandt. Steht rechts ein Heliumkern?",
  "beta-": "Beim β⁻-Zerfall wird ein Elektron ausgesandt. Steht rechts ein Elektron mit der Ladung −1?",
  "beta+": "Beim β⁺-Zerfall wird ein Positron ausgesandt. Steht rechts ein Teilchen mit der Ladung +1?",
  gamma: "Beim γ-Zerfall wird nur Energie abgegeben. Steht rechts nur γ?",
};

export interface ZerfallGleichungSpec { stufe: Level; mutter: Nuklid; art: ZerfallArt }

export function zerfallGleichung(spec: ZerfallGleichungSpec, rng: Rng): Aufgabe {
  const z = ZERFALL[spec.art], t = tochter(spec.mutter, spec.art);
  const gleichung = `$${nuklidTex(spec.mutter)}\\;\\rightarrow\\;?\\;+\\;${z.teilchen}$`;
  const steps = [];
  if (spec.stufe >= 2) steps.push(step(
    "Welche Art Zerfall zeigt die Gleichung?",
    [{ t: "text", parts: [gleichung] }, wahl(rng, z.name, (Object.keys(ZERFALL) as ZerfallArt[]).filter((a) => a !== spec.art).map((a) => ({ text: ZERFALL[a].name, grund: ARTGRUND[a] })))],
    "Schau, welches Teilchen der Kern aussendet: ein Heliumkern, ein Elektron, ein Positron oder nur Energie.",
    `Es wird ${z.teilchen === "\\gamma" ? "ein γ-Quant" : `$${z.teilchen}$`} ausgesendet: ${z.name}.`,
  ));
  const wrongA = spec.art === "alpha" ? [{ value: spec.mutter.A, message: "Der Kern gibt beim α-Zerfall einen Heliumkern ab. Die Massenzahl wird kleiner." }, { value: spec.mutter.A - 2, message: "Ein Heliumkern hat die Massenzahl 4, nicht 2." }] : [];
  steps.push(step(
    "Ergänze den Tochterkern. Beide Seiten der Gleichung müssen gleich viele Nukleonen und gleich viel Ladung haben.",
    [{ t: "text", parts: [gleichung] }, { t: "text", parts: ["Tochterkern: Massenzahl ", zahlGap(t.A, { mistakes: wrongA }), ", Ordnungszahl ", zahlGap(t.Z)] }],
    "Massenzahl und Ordnungszahl bleiben insgesamt erhalten: Mutterkern = Tochterkern + Teilchen.",
    `${z.regel}\n$${nuklidTex(spec.mutter)}\\;\\rightarrow\\;${nuklidTex(t)}\\;+\\;${z.teilchen}$`,
  ));
  steps.push(step(
    `Welches Element ist der Tochterkern? Die Ordnungszahl sagt es dir.`,
    [{ t: "text", parts: ["Der Tochterkern ist ein Kern von ", elementWahl(rng, t.Z), "."] }],
    "Die Ordnungszahl ist die Zahl der Protonen. Jedes Element hat eine eigene.",
    `Ordnungszahl ${t.Z}: ${symbol(t.Z)[1]} (${symbol(t.Z)[0]}).`,
  ));
  return { intro: [], steps };
}

export interface ZerfallReiheSpec { start: Nuklid; folge: ZerfallArt[] }

export function zerfallReihe(spec: ZerfallReiheSpec, rng: Rng): Aufgabe {
  let k = spec.start;
  const rows = spec.folge.map((art, i) => {
    k = tochter(k, art);
    return { art, k, zeile: [[String(i + 1)], [ZERFALL[art].name], [zahlGap(k.A)], [zahlGap(k.Z)], [elementWahl(rng, k.Z)]] };
  });
  return { intro: intro(`Ein Kern ${`$${nuklidTex(spec.start)}$`} zerfällt in mehreren Schritten.`), steps: [step(
    "Fahre die Zerfallsreihe Schritt für Schritt nach. Der Tochterkern eines Schritts ist der Mutterkern des nächsten.",
    [tabelle(["Schritt", "Zerfall", "Massenzahl", "Ordnungszahl", "Element"], rows.map((r) => r.zeile))],
    "Rechne nacheinander: Wende die Regel des Zerfalls auf den Kern aus der Zeile davor an.",
    rows.map((r) => `${ZERFALL[r.art].name}: $${nuklidTex(r.k)}$`).join("\n"),
  )] };
}

export interface HalbwertszeitSpec {
  /** Anfangsaktivität und Einheit, z. B. 800 Bq */
  a0: number; aEinheit: string;
  /** Halbwertszeit und Einheit */
  T: number; tEinheit: string;
  /** Anzahl der Zeilen der Messtabelle (Zeitschritt T/2) */
  zeilen: number;
}

export function halbwertszeit(spec: HalbwertszeitSpec, rng: Rng): Aufgabe {
  const werte = Array.from({ length: spec.zeilen }, (_, i) => ({ t: (spec.T / 2) * i, a: rund(spec.a0 * 0.5 ** (i / 2), 3) }));
  const n = 3;
  const k = Math.ceil(Math.log2(100));
  return { intro: intro("Eine radioaktive Probe wird immer wieder gemessen. Die Tabelle zeigt die Aktivität."), steps: [
    step("Lies aus der Tabelle die Halbwertszeit ab: Nach welcher Zeit ist die Aktivität auf die Hälfte gesunken?",
      [tabelle(["Zeit", "Aktivität"], werte.map((w) => [[zg(w.t, spec.tEinheit)], [zg(w.a, spec.aEinheit, undefined, 3)]]), true),
        { t: "groesse", draw: { gap: "groesse", answer: spec.T, unit: spec.tEinheit, unitMode: "any", relTolerance: 0.06, label: "$T_{\\mathrm{H}} =$", units: [spec.tEinheit, spec.aEinheit] } }],
      "Suche den Anfangswert. Dann die Zeile, in der nur noch die Hälfte steht.",
      `Anfangs ${zg(spec.a0, spec.aEinheit)}, die Hälfte ${zg(spec.a0 / 2, spec.aEinheit)} bei ${zg(spec.T, spec.tEinheit)}.`),
    step(`Wie groß ist die Aktivität nach ${n} Halbwertszeiten?`,
      [{ t: "text", parts: ["Aktivität: ", zahlGap(rund(spec.a0 / 2 ** n, 6), { unit: spec.aEinheit, relTolerance: 0.02 })] }],
      "Bei jeder Halbwertszeit wird die Aktivität halbiert.",
      `${zahlText(spec.a0)} : 2 : 2 : 2 = ${zahlText(spec.a0 / 8, 4)}`),
    step("Nach wie vielen Halbwertszeiten ist weniger als ein Hundertstel (1 %) der Aktivität übrig?",
      [wahl(rng, `${k}`, [k - 2, k - 1, k + 1, k + 3].map((x) => `${x}`))],
      "Halbiere immer wieder und merke dir, wann du unter 1 % kommst. Zehn Halbierungen sind etwa tausendmal weniger.",
      `Nach ${k - 1} Halbwertszeiten sind noch ${zahlText(100 / 2 ** (k - 1), 3)} % da, nach ${k} nur noch ${zahlText(100 / 2 ** k, 3)} %.`),
  ] };
}

// ---------------------------------------------------------------------------
// energieniveau und spektrum

const REGION = (lambdaNm: number) => (lambdaNm < 380 ? "ultraviolett" : lambdaNm > 780 ? "infrarot" : "sichtbares Licht");

export interface EnergieniveauSpec {
  stufe: Level;
  /** Energien der Niveaus in eV, Grundzustand zuerst (Niveau 1) */
  niveaus: number[];
  /** Übergang von Niveau (1-basiert) nach Niveau */
  von: number; nach: number;
}

export function uebergang(spec: Pick<EnergieniveauSpec, "niveaus" | "von" | "nach">) {
  const dE = Math.abs(spec.niveaus[spec.von - 1] - spec.niveaus[spec.nach - 1]);
  if (dE === 0) throw new Error("energieniveau: Übergang ohne Energieunterschied");
  return { dE: rund(dE, 6), lambda: rund(HC_EV_NM / dE, 6), emission: spec.niveaus[spec.von - 1] > spec.niveaus[spec.nach - 1] };
}

export function energieniveau(spec: EnergieniveauSpec, rng: Rng): Aufgabe {
  const u = uebergang(spec);
  const E = (n: number) => zg(spec.niveaus[n - 1], "eV", `E_${n}`, 5);
  const steps = [];
  const tab = tabelle(["Niveau", "Energie"], spec.niveaus.map((e, i) => [[String(i + 1)], [zg(e, "eV", undefined, 5)]]), true);
  if (spec.stufe >= 2) steps.push(step(
    `Ein Atom geht vom Niveau ${spec.von} auf das Niveau ${spec.nach}. Wird dabei ein Photon aufgenommen oder ausgesendet?`,
    [tab, wahl(rng, u.emission ? "ausgesendet (Emission)" : "aufgenommen (Absorption)", [u.emission ? "aufgenommen (Absorption)" : "ausgesendet (Emission)"])],
    "Vergleiche die Energien: Geht das Atom auf ein tieferes Niveau, gibt es Energie ab.",
    u.emission ? `${E(spec.von)} liegt über ${E(spec.nach)}: Das Atom gibt Energie ab.` : `${E(spec.von)} liegt unter ${E(spec.nach)}: Das Atom braucht Energie.`));
  steps.push(step(
    `Wie groß ist die Energie des Photons beim Übergang von Niveau ${spec.von} nach Niveau ${spec.nach}?`,
    [...(spec.stufe >= 2 ? [] : [tab]), { t: "groesse", draw: { gap: "groesse", answer: u.dE, unit: "eV", unitMode: "any", relTolerance: 0.01, label: "$E_{\\mathrm{Ph}} =$", units: ["eV", "J", "nm", "Hz"] } }],
    "Die Photonenenergie ist der Unterschied der beiden Niveau-Energien.",
    `$${zahlText(Math.max(...[spec.von, spec.nach].map((n) => spec.niveaus[n - 1])), 5).replace(",", "{,}")}-(${zahlText(Math.min(...[spec.von, spec.nach].map((n) => spec.niveaus[n - 1])), 5).replace(",", "{,}")})$ = ${zg(u.dE, "eV")}`));
  steps.push(step(
    "Welche Wellenlänge hat das Photon? Benutze $E = h \\cdot f$ und $c = \\lambda \\cdot f$. Für Energien in Elektronvolt gilt: $E \\cdot \\lambda = 1240\\,\\mathsf{eV}\\cdot\\mathsf{nm}$.",
    [{ t: "groesse", draw: { gap: "groesse", answer: u.lambda, unit: "nm", unitMode: "any", relTolerance: 0.02, label: "$\\lambda =$", units: ["nm", "m", "eV", "Hz"] } }],
    "Teile 1240 eV·nm durch die Photonenenergie in eV.",
    `$\\lambda = \\frac{1240\\,\\mathsf{eV}\\cdot\\mathsf{nm}}{${zahlText(u.dE, 4).replace(",", "{,}")}\\,\\mathsf{eV}}$ = ${zg(u.lambda, "nm", undefined, 4)}`));
  if (spec.stufe >= 3) steps.push(step(
    "In welchen Bereich des Spektrums fällt das Photon?",
    [wahl(rng, REGION(u.lambda), ["ultraviolett", "sichtbares Licht", "infrarot"].filter((r) => r !== REGION(u.lambda)))],
    "Sichtbares Licht hat Wellenlängen von etwa 380 nm bis 780 nm. Kürzere Wellen sind ultraviolett, längere infrarot.",
    `${zg(u.lambda, "nm", undefined, 3)} liegt im Bereich ${REGION(u.lambda)}.`));
  return { intro: [], steps };
}

export interface SpektrumSpec { stufe: Level; /** untere Bahn der Serie (2 = Balmer) */ nf: number; /** obere Bahnen */ ni: number[] }
export const linie = (nf: number, ni: number) => rund(1e9 / (KONST.RH * (1 / nf ** 2 - 1 / ni ** 2)), 3);

export function spektrum(spec: SpektrumSpec, rng: Rng): Aufgabe {
  const linien = spec.ni.map((n) => ({ n, l: linie(spec.nf, n) }));
  if (new Set(linien.map((x) => x.l)).size !== linien.length) throw new Error("spektrum: zwei Linien gleich");
  const uebergangTex = (n: number) => `$${n}\\rightarrow ${spec.nf}$`;
  const steps = [step(
    `Das Wasserstoffatom sendet Licht aus, wenn es von einer höheren Bahn auf die Bahn ${spec.nf} springt. Ordne jeder Linie ihren Sprung zu (Bahn vorher → Bahn nachher).`,
    [zuordnen(rng, linien.map((x) => ({ links: zg(x.l, "nm", undefined, 3), rechts: uebergangTex(x.n) })))],
    "Je größer der Sprung, desto mehr Energie hat das Photon und desto kürzer ist seine Wellenlänge.",
    linien.map((x) => `${uebergangTex(x.n)}: ${zg(x.l, "nm", undefined, 3)}`).join("\n"))];
  const kurz = linien.reduce((a, b) => (b.l < a.l ? b : a));
  if (spec.stufe >= 2) steps.push(step(
    `Welche Frequenz hat die Linie mit ${zg(linien[0].l, "nm", undefined, 3)}? Benutze $c = \\lambda \\cdot f$ mit $c = 3{,}00\\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$.`,
    [{ t: "groesse", draw: { gap: "groesse", answer: rund(KONST.c / (linien[0].l * 1e-9), 6), unit: "THz", unitMode: "any", relTolerance: 0.02, label: "$f =$", units: ["THz", "Hz", "nm", "m"] } }],
    "Frequenz = Lichtgeschwindigkeit geteilt durch Wellenlänge. Rechne die Wellenlänge zuerst in Meter um.",
    zg(KONST.c / (linien[0].l * 1e-9) / 1e12, "THz", "f", 4)));
  if (spec.stufe >= 3) steps.push(step(
    "Welcher Sprung sendet das Photon mit der größten Energie aus?",
    [wahl(rng, uebergangTex(kurz.n), linien.filter((x) => x !== kurz).map((x) => uebergangTex(x.n)))],
    "Große Energie heißt kurze Wellenlänge.",
    `${uebergangTex(kurz.n)}: Das ist die kürzeste Wellenlänge, ${zg(kurz.l, "nm", undefined, 3)}.`));
  return { intro: [], steps };
}

// ---------------------------------------------------------------------------
// bewegungsbild

/** Kurzform der Bewegungsart für das Feld art im Aufruf */
export type BewegungsbildArt = "gleich" | "beschleunigt" | "verzoegert";

export interface BewegungsbildSpec {
  stufe: Level; aufgabe: string;
  /** Zeit zwischen zwei Bildern in Sekunden */
  dt: number;
  /** Einheit der Orte */
  einheit: string;
  /** Orte auf den Bildern (vom Foto abgelesen), mindestens drei */
  orte: number[];
  /** Bewegungsart; ohne Angabe aus den Orten bestimmt. Die Orte müssen dazu passen. */
  art?: BewegungsbildArt;
}

export type BewegungsArt = "gleichförmig" | "beschleunigt" | "verzögert";
export function bewegungsart(orte: number[]): BewegungsArt {
  const d = orte.slice(1).map((x, i) => rund(x - orte[i], 8));
  if (d.some((x) => x <= 0)) throw new Error("bewegungsbild: Orte müssen wachsen");
  if (d.every((x) => Math.abs(x - d[0]) < 1e-9)) return "gleichförmig";
  if (d.every((x, i) => i === 0 || x > d[i - 1])) return "beschleunigt";
  if (d.every((x, i) => i === 0 || x < d[i - 1])) return "verzögert";
  throw new Error("bewegungsbild: weder gleichförmig noch gleichmäßig schneller oder langsamer");
}

const ART: Record<BewegungsbildArt, BewegungsArt> = {
  gleich: "gleichförmig",
  beschleunigt: "beschleunigt",
  verzoegert: "verzögert",
};

/** Tipp zur Bewegungsart: nennt den Vergleich der Abstände, aber nicht den Fachbegriff */
const ART_TIPP: Record<BewegungsArt, string> = {
  gleichförmig: "Vergleiche die Abstände: Bleiben sie von Bild zu Bild gleich? Was heißt das für die Geschwindigkeit?",
  beschleunigt: "Vergleiche die Abstände: Werden sie von Bild zu Bild größer? Was heißt das für die Geschwindigkeit?",
  verzögert: "Vergleiche die Abstände: Werden sie von Bild zu Bild kleiner? Was heißt das für die Geschwindigkeit?",
};

/** Lösungsweg zur Bewegungsart: nennt die Beobachtung und die Zuordnung */
const ART_WEG: Record<BewegungsArt, string> = {
  gleichförmig: "Die Abstände bleiben gleich. Bei gleicher Zeit heißt das: Die Geschwindigkeit ändert sich nicht, die Bewegung ist gleichförmig.",
  beschleunigt: "Die Abstände werden größer. Bei gleicher Zeit heißt das: Die Geschwindigkeit wächst, die Bewegung ist beschleunigt.",
  verzögert: "Die Abstände werden kleiner. Bei gleicher Zeit heißt das: Die Geschwindigkeit sinkt, die Bewegung ist verzögert.",
};

export function bewegungsbild(spec: BewegungsbildSpec, rng: Rng): Aufgabe {
  if (spec.orte.length < 3) throw new Error("bewegungsbild: mindestens drei Bilder");
  const erkannt = bewegungsart(spec.orte);
  if (spec.art && ART[spec.art] !== erkannt) throw new Error(`bewegungsbild: art „${spec.art}“ passt nicht zu den Orten (${erkannt})`);
  const art = spec.art ? ART[spec.art] : erkannt;
  const d = spec.orte.slice(1).map((x, i) => rund(x - spec.orte[i], 8));
  const uV = `${spec.einheit}/s`, uA = `${spec.einheit}/s²`;
  // Nur zwei bis drei Bildpaare abfragen: Stufe 1 zwei, ab Stufe 2 drei. Die übrigen Abstände stehen als Wert da.
  const paare = Math.min(spec.stufe === 1 ? 2 : 3, d.length);
  const zeilen = d.map((x, i) => [[`${i + 1} → ${i + 2}`], [zg(spec.orte[i], spec.einheit) + " → " + zg(spec.orte[i + 1], spec.einheit)], [i < paare ? zahlGap(x, { unit: spec.einheit }) : zg(x, spec.einheit)]]);
  const steps = [step(
    `Die Orte auf den Bildern sind gemessen. Ergänze die ersten ${paare === 2 ? "beiden" : "drei"} Abstände in der Tabelle. Zwischen zwei Bildern vergehen ${zg(spec.dt, "s")}.`,
    [tabelle(["Bilder", "Ort", "Abstand"], zeilen)],
    "Ziehe den Ort des früheren Bildes vom Ort des späteren Bildes ab.",
    d.slice(0, paare).map((x, i) => `${i + 1} → ${i + 2}: ${zg(x, spec.einheit)}`).join(", "))];
  const richtig = art === "gleichförmig" ? "gleichförmig (immer gleiche Abstände)" : art === "beschleunigt" ? "beschleunigt (die Abstände werden größer)" : "verzögert (die Abstände werden kleiner)";
  steps.push(step(
    "Wie bewegt sich der Körper?",
    [wahl(rng, richtig, [
      { text: "gleichförmig (immer gleiche Abstände)", grund: "Die Abstände sind nicht bei jedem Bild gleich groß." },
      { text: "beschleunigt (die Abstände werden größer)", grund: "Die Abstände werden nicht von Bild zu Bild größer." },
      { text: "verzögert (die Abstände werden kleiner)", grund: "Die Abstände werden nicht von Bild zu Bild kleiner." },
      { text: "in Ruhe (kein Abstand)", grund: "Die Bilder zeigen verschiedene Orte, der Körper bewegt sich also." },
    ].filter((o) => o.text !== richtig))],
    ART_TIPP[art],
    ART_WEG[art]));
  if (spec.stufe >= 2) {
    if (art === "gleichförmig") {
      const v = rund(d[0] / spec.dt, 8);
      steps.push(step("Wie schnell ist der Körper? Teile den Abstand zwischen zwei Bildern durch die Zeit zwischen zwei Bildern.",
        [{ t: "groesse", draw: { gap: "groesse", answer: v, unit: uV, unitMode: "any", label: "$v =$", units: [uV, uA, spec.einheit, "s"] } }],
        "Geschwindigkeit ist Weg durch Zeit.", `$v = \\frac{${zahlText(d[0]).replace(",", "{,}")}\\,${spec.einheit}}{${zahlText(spec.dt).replace(",", "{,}")}\\,\\mathsf{s}}$ = ${zg(v, uV)}`));
    } else {
      // Beschleunigung aus den beiden ersten Geschwindigkeiten: a = (v₂ − v₁) / Δt
      const v1 = rund(d[0] / spec.dt, 8);
      const v2 = rund(d[1] / spec.dt, 8);
      const a = rund((v2 - v1) / spec.dt, 8);
      const vz = art === "verzögert";
      steps.push(step(
        `Berechne die Geschwindigkeit zwischen Bild 1 und 2 und zwischen Bild 2 und 3. Wie groß ist die Beschleunigung?${vz ? " Beim Abbremsen ist die Beschleunigung negativ." : ""}`,
        [{ t: "groesse", draw: { gap: "groesse", answer: a, unit: uA, unitMode: "any", label: "$a =$", units: [uA, uV, spec.einheit, "s"] } }],
        "Wie stark ändert sich die Geschwindigkeit in jedem Zeitschritt?",
        [
          `$v_1 = \\frac{${zahlText(d[0]).replace(",", "{,}")}\\,${spec.einheit}}{${zahlText(spec.dt).replace(",", "{,}")}\\,\\mathsf{s}}$ = ${zg(v1, uV)}`,
          `$v_2 = \\frac{${zahlText(d[1]).replace(",", "{,}")}\\,${spec.einheit}}{${zahlText(spec.dt).replace(",", "{,}")}\\,\\mathsf{s}}$ = ${zg(v2, uV)}`,
          `$a = \\frac{v_2 - v_1}{\\Delta t} = \\frac{(${zahlText(v2).replace(",", "{,}")} - ${zahlText(v1).replace(",", "{,}")})\\,\\mathsf{\\frac{${spec.einheit}}{s}}}{${zahlText(spec.dt).replace(",", "{,}")}\\,\\mathsf{s}}$ = ${zg(a, uA)}`,
        ].join("\n")));
    }
  }
  return { intro: intro(spec.aufgabe), steps };
}

// ---------------------------------------------------------------------------
// bahnkurve

export type BahnSpec =
  | { art: "b-feld"; teilchen: "Elektron" | "Proton"; v: { wert: number; einheit: string }; B: { wert: number; einheit: string } }
  | { art: "wurf"; v0: { wert: number; einheit: string }; h: { wert: number; einheit: string } }
  | { art: "e-feld"; teilchen: "Elektron" | "Proton"; U: { wert: number; einheit: string }; d: { wert: number; einheit: string }; v0: { wert: number; einheit: string }; l: { wert: number; einheit: string } };

const TEILCHEN = { Elektron: { m: KONST.me, q: KONST.e }, Proton: { m: KONST.mp, q: KONST.e } };
const FORMEN = ["Kreis", "Parabel", "Gerade", "Spirale"];

export function bahnErgebnis(spec: BahnSpec): { wert: number; einheit: string; form: string } {
  if (spec.art === "b-feld") { const t = TEILCHEN[spec.teilchen]; return { wert: rund((t.m * si(spec.v.wert, spec.v.einheit)) / (t.q * si(spec.B.wert, spec.B.einheit)), 6), einheit: "m", form: "Kreis" }; }
  if (spec.art === "wurf") return { wert: rund(si(spec.v0.wert, spec.v0.einheit) * Math.sqrt((2 * si(spec.h.wert, spec.h.einheit)) / KONST.g), 6), einheit: "m", form: "Parabel" };
  const t = TEILCHEN[spec.teilchen];
  const zeit = si(spec.l.wert, spec.l.einheit) / si(spec.v0.wert, spec.v0.einheit);
  return { wert: rund(0.5 * ((t.q * si(spec.U.wert, spec.U.einheit)) / (t.m * si(spec.d.wert, spec.d.einheit))) * zeit ** 2, 6), einheit: "m", form: "Parabel" };
}

export function bahnkurve(spec: BahnSpec, rng: Rng): Aufgabe {
  const e = bahnErgebnis(spec);
  const beschreibung = spec.art === "b-feld"
    ? `Ein ${spec.teilchen} fliegt mit ${zg(spec.v.wert, spec.v.einheit)} senkrecht in ein Magnetfeld mit ${zg(spec.B.wert, spec.B.einheit)}.`
    : spec.art === "wurf" ? `Ein Ball wird in ${zg(spec.h.wert, spec.h.einheit)} Höhe waagerecht mit ${zg(spec.v0.wert, spec.v0.einheit)} abgeworfen.`
      : `Ein ${spec.teilchen} fliegt mit ${zg(spec.v0.wert, spec.v0.einheit)} in einen Plattenkondensator (Länge ${zg(spec.l.wert, spec.l.einheit)}, Abstand ${zg(spec.d.wert, spec.d.einheit)}, Spannung ${zg(spec.U.wert, spec.U.einheit)}).`;
  const grund = spec.art === "b-feld" ? "Die Lorentzkraft steht immer senkrecht zur Bewegung. Sie ändert nur die Richtung, nicht den Betrag der Geschwindigkeit: Es entsteht eine Kreisbahn."
    : spec.art === "wurf" ? "Waagerecht fliegt der Ball gleichförmig weiter, senkrecht fällt er gleichmäßig beschleunigt. Beides zusammen gibt eine Parabel."
      : "Im Kondensator wirkt eine konstante Kraft quer zur Flugrichtung. Das gibt eine Parabel, wie beim waagerechten Wurf.";
  const frage = spec.art === "b-feld" ? "Wie groß ist der Radius der Bahn? Es gilt $r = \\frac{m \\cdot v}{q \\cdot B}$." : spec.art === "wurf" ? "Wie weit fliegt der Ball waagerecht, bis er am Boden ist? Es gilt $w = v_0 \\cdot \\sqrt{\\frac{2h}{g}}$ mit $g = 9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$." : "Wie weit wird das Teilchen beim Durchqueren nach oben oder unten abgelenkt? Es gilt $y = \\frac{1}{2} \\cdot \\frac{q \\cdot U}{m \\cdot d} \\cdot \\left(\\frac{l}{v_0}\\right)^{2}$.";
  const labelS = spec.art === "b-feld" ? "$r =$" : spec.art === "wurf" ? "$w =$" : "$y =$";
  return { intro: intro(beschreibung), steps: [
    step("Welche Form hat die Bahn?", [wahl(rng, e.form, FORMEN.filter((f) => f !== e.form))],
      "Überlege, in welche Richtung die Kraft wirkt, und ob sie sich ändert.", grund),
    step(frage, [{ t: "groesse", draw: { gap: "groesse", answer: e.wert, unit: "m", unitMode: "any", relTolerance: 0.02, label: labelS, units: ["m", "mm", "cm", "m/s"] } }],
      "Rechne alle Größen zuerst in Grundeinheiten um.", zg(e.wert, "m", undefined, 4)),
  ] };
}

// ---------------------------------------------------------------------------
// interferenz-ordnungen

export interface InterferenzSpec {
  stufe: Level;
  /** Wellenlänge in nm, Spaltabstand in µm, Schirmabstand in m */
  lambda: number; g: number; e: number;
}
/** Lage des Maximums k-ter Ordnung auf dem Schirm in mm */
export const maximumLage = (s: InterferenzSpec, k: number) => {
  const sinus = (k * s.lambda * 1e-9) / (s.g * 1e-6);
  return rund(s.e * Math.tan(Math.asin(sinus)) * 1e3, 6);
};

export function interferenzOrdnungen(spec: InterferenzSpec, rng: Rng): Aufgabe {
  const k2 = 2;
  const steps = [step(
    `Licht der Wellenlänge ${zg(spec.lambda, "nm")} trifft auf einen Doppelspalt. Beim Maximum k-ter Ordnung ist der Gangunterschied $\\Delta s = k \\cdot \\lambda$. Trage ihn ein.`,
    [tabelle(["Ordnung k", "Gangunterschied"], [0, 1, 2, 3].map((k) => [[String(k)], [zahlGap(k * spec.lambda, { unit: "nm" })]]), true)],
    "Bei jedem Maximum passen ganze Wellenlängen in den Gangunterschied.",
    [0, 1, 2, 3].map((k) => `k = ${k}: ${zg(k * spec.lambda, "nm")}`).join(", "))];
  steps.push(step(
    "Beim ersten dunklen Streifen zwischen dem Maximum nullter und erster Ordnung löschen sich die Wellen aus. Wie groß ist dort der Gangunterschied?",
    [wahl(rng, "eine halbe Wellenlänge", ["eine ganze Wellenlänge", "eineinhalb Wellenlängen", "zwei Wellenlängen"].map((text) => ({ text, grund: "Löschen heißt: Wellenberg trifft Wellental. Das gelingt bei einem halben, nicht bei einem ganzen Vielfachen." })))],
    "Wellenberg auf Wellental gibt Auslöschung. Das ist ein halber Schritt gegenüber dem Maximum.", "Beim Minimum ist der Gangunterschied $\\left(k+\\tfrac{1}{2}\\right)\\cdot\\lambda$, das erste Minimum liegt bei $\\tfrac{1}{2}\\lambda$."));
  if (spec.stufe >= 2) steps.push(step(
    `Der Schirm ist ${zg(spec.e, "m")} entfernt, der Spaltabstand ist ${zg(spec.g, "µm")}. Wie weit liegt das Maximum ${k2}. Ordnung von der Mitte?`,
    [{ t: "groesse", draw: { gap: "groesse", answer: maximumLage(spec, k2), unit: "mm", unitMode: "any", relTolerance: 0.02, label: "$a_{2} =$", units: ["mm", "m", "µm", "nm"] } }],
    "Erst $\\sin\\alpha = \\frac{k\\cdot\\lambda}{g}$, dann $a = e\\cdot\\tan(\\alpha)$. Bei kleinen Winkeln ist $a \\approx e\\cdot\\sin\\alpha$.",
    `$\\sin\\alpha = \\frac{${k2}\\cdot ${zahlText(spec.lambda).replace(",", "{,}")}\\,\\mathsf{nm}}{${zahlText(spec.g).replace(",", "{,}")}\\,\\mathsf{\\mu m}}$, ${zg(maximumLage(spec, k2), "mm", "a", 4)}`));
  return { intro: [], steps };
}

// ---------------------------------------------------------------------------
// sankey

export interface SankeySpec {
  geraet: string;
  zufuhr: { wert: number; einheit: string };
  nutz: { name: string; wert: number };
  /** weitere Bänder; das letzte ist gesucht */
  andere: { name: string; wert: number }[];
}

export function sankey(spec: SankeySpec, rng: Rng): Aufgabe {
  const rest = spec.zufuhr.wert - spec.nutz.wert - spec.andere.reduce((s, b) => s + b.wert, 0);
  if (rest <= 0) throw new Error("sankey: Rest muss positiv sein");
  const eta = rund((spec.nutz.wert / spec.zufuhr.wert) * 100, 6);
  const u = spec.zufuhr.einheit;
  const bänder = [{ name: spec.nutz.name, wert: spec.nutz.wert }, ...spec.andere, { name: "ungenutzt", wert: rest }];
  const breit = bänder.reduce((a, b) => (b.wert > a.wert ? b : a));
  if (bänder.filter((b) => b.wert === breit.wert).length > 1) throw new Error("sankey: zwei gleich breite Bänder");
  return { intro: intro(`Im Energieflussbild für ${spec.geraet} sind die Bänder so breit wie die Energien, die fließen.`), steps: [
    step("Die Summe der Energien, die herauskommen, ist so groß wie die Energie, die hineinfließt. Wie groß ist das fehlende Band?",
      [tabelle(["Band", "Energie"], [[["hinein"], [zg(spec.zufuhr.wert, u)]], [[spec.nutz.name], [zg(spec.nutz.wert, u)]], ...spec.andere.map((b) => [[b.name], [zg(b.wert, u)]]), [["ungenutzt"], [zahlGap(rest, { unit: u })]]], true)],
      "Die Energie bleibt erhalten: Alles, was hineinfließt, kommt wieder heraus.",
      `${zahlText(spec.zufuhr.wert)} − ${zahlText(spec.nutz.wert)}${spec.andere.map((b) => ` − ${zahlText(b.wert)}`).join("")} = ${zahlText(rest)}`),
    step("Wie viel Prozent der hineinfließenden Energie nutzt das Gerät? Das ist der Wirkungsgrad.",
      [{ t: "text", parts: ["Wirkungsgrad: ", zahlGap(eta, { unit: "%", relTolerance: 0.02 })] }],
      "Wirkungsgrad = genutzte Energie durch zugeführte Energie, mal 100.",
      `${zahlText(spec.nutz.wert)} : ${zahlText(spec.zufuhr.wert)} = ${zahlText(eta / 100, 4)}, das sind ${zahlText(eta, 3)} %.`),
    step("Welches Band ist am breitesten?", [wahl(rng, breit.name, bänder.filter((b) => b !== breit).map((b) => b.name))],
      "Das breiteste Band hat den größten Zahlenwert.", `${breit.name}: ${zg(breit.wert, u)}`),
  ] };
}

// ---------------------------------------------------------------------------
// kleine Rechenformate der Oberstufe: stehende-welle, interferometer-weg, potenzialtopf-zustand, orbital-zuordnen

export interface StehendeWelleSpec { stufe: Level; L: number; n: number; /** Wellengeschwindigkeit in m/s (Stufe 2) */ c?: number }
export function stehendeWelle(spec: StehendeWelleSpec): Aufgabe {
  const lam = rund((2 * spec.L) / spec.n, 8);
  const steps = [step(
    `Ein Seil der Länge ${zg(spec.L, "m")} ist an beiden Enden fest. Es schwingt in der ${spec.n}. Eigenschwingung. Wie viele Schwingungsbäuche und wie viele Knoten (die Enden mitgezählt) hat die stehende Welle?`,
    [{ t: "text", parts: ["Bäuche: ", zahlGap(spec.n), ", Knoten: ", zahlGap(spec.n + 1)] }],
    "Zwischen zwei Knoten liegt genau ein Bauch. An den festen Enden sind Knoten.",
    `${spec.n} Bäuche, ${spec.n + 1} Knoten.`),
  step("Wie groß ist die Wellenlänge? Zwischen zwei Knoten passt jeweils eine halbe Wellenlänge.",
    [{ t: "groesse", draw: { gap: "groesse", answer: lam, unit: "m", unitMode: "any", relTolerance: 0.01, label: "$\\lambda =$", units: ["m", "cm", "Hz"] } }],
    "Die Länge des Seils ist so lang wie so viele halbe Wellenlängen, wie Bäuche da sind.", `$\\lambda = \\frac{2\\cdot L}{n}$ = ${zg(lam, "m", undefined, 4)}`)];
  if (spec.c !== undefined && spec.stufe >= 2) {
    const f = rund(spec.c / lam, 8);
    steps.push(step(`Die Welle läuft mit ${zg(spec.c, "m/s")} über das Seil. Welche Frequenz hat diese Eigenschwingung?`,
      [{ t: "groesse", draw: { gap: "groesse", answer: f, unit: "Hz", unitMode: "any", relTolerance: 0.01, label: "$f =$", units: ["Hz", "m", "m/s", "s"] } }],
      "Frequenz = Geschwindigkeit durch Wellenlänge.", `$f = \\frac{c}{\\lambda}$ = ${zg(f, "Hz", undefined, 4)}`));
  }
  return { intro: [], steps };
}

export interface InterferometerSpec { /** Wellenlänge in nm */ lambda: number; /** gezählte Hell-Dunkel-Wechsel */ N: number }
export function interferometerWeg(spec: InterferometerSpec, rng: Rng): Aufgabe {
  const d = rund((spec.N * spec.lambda * 1e-9) / 2, 8);
  return { intro: [], steps: [
    step("Beim Michelson-Interferometer wird ein Spiegel um die Strecke $d$ verschoben. Das Licht geht hin und zurück. Um wie viel ändert sich der Gangunterschied?",
      [wahl(rng, "um $2d$", ["um $d$", "um $\\frac{d}{2}$", "um $4d$"].map((text) => ({ text, grund: "Das Licht läuft den Weg zweimal, hin und zurück." })))],
      "Denke an den Weg des Lichts: zum Spiegel und wieder zurück.", "Der Gangunterschied ändert sich um $2d$."),
    step(`Beim Verschieben laufen ${spec.N} Hell-Dunkel-Wechsel durch das Bild, das Licht hat ${zg(spec.lambda, "nm")}. Wie weit wurde der Spiegel verschoben? Ein Wechsel entspricht einer Wellenlänge Gangunterschied.`,
      [{ t: "groesse", draw: { gap: "groesse", answer: d, unit: "µm", unitMode: "any", relTolerance: 0.01, label: "$d =$", units: ["µm", "nm", "mm", "m"] } }],
      "$2d = N \\cdot \\lambda$, also $d = \\frac{N\\cdot\\lambda}{2}$.", zg(d * 1e6, "µm", "d", 4)),
  ] };
}

export interface PotenzialtopfSpec { stufe: Level; /** Breite in nm */ L: number; n: number }
export const topfEnergie = (L: number, n: number) => rund((n ** 2 * KONST.h ** 2) / (8 * KONST.me * (L * 1e-9) ** 2) / KONST.e, 6);
export function potenzialtopf(spec: PotenzialtopfSpec, rng: Rng): Aufgabe {
  const e1 = topfEnergie(spec.L, 1), en = topfEnergie(spec.L, spec.n);
  const steps = [step(
    `Ein Elektron ist in einem Potenzialtopf der Breite ${zg(spec.L, "nm")} gefangen. Seine Energie im Zustand n ist $E_n = \\frac{n^{2}\\cdot h^{2}}{8\\cdot m\\cdot L^{2}}$. Wie groß ist die Energie im Grundzustand ($n = 1$)?`,
    [{ t: "groesse", draw: { gap: "groesse", answer: e1, unit: "eV", unitMode: "any", relTolerance: 0.02, label: "$E_{1} =$", units: ["eV", "J", "nm", "Hz"] } }],
    "Setze $h = 6{,}63\\cdot 10^{-34}\\,\\mathsf{J\\cdot s}$, $m = 9{,}11\\cdot 10^{-31}\\,\\mathsf{kg}$ und $L$ in Metern ein. Das Ergebnis in Joule teilst du durch $1{,}60\\cdot 10^{-19}$ für Elektronvolt.",
    zg(e1, "eV", "E_1", 4))];
  if (spec.n >= 2) steps.push(step(`Wie groß ist die Energie im Zustand $n = ${spec.n}$? Du brauchst nicht neu zu rechnen: Vergleiche mit dem Grundzustand.`,
    [{ t: "groesse", draw: { gap: "groesse", answer: en, unit: "eV", unitMode: "any", relTolerance: 0.02, label: `$E_{${spec.n}} =$`, units: ["eV", "J", "nm", "Hz"] } }],
    `Die Energie wächst mit dem Quadrat von $n$: Der Zustand $n=${spec.n}$ hat das ${spec.n ** 2}-Fache der Grundzustandsenergie.`, zg(en, "eV", `E_${spec.n}`, 4)));
  steps.push(step("Was passiert mit den Energien, wenn der Topf breiter wird?",
    [wahl(rng, "Die Energien werden kleiner.", [{ text: "Die Energien werden größer.", grund: "$L$ steht im Nenner, und zwar im Quadrat. Ein breiterer Topf gibt kleinere Energien." }, "Die Energien bleiben gleich."])],
    "Schaue, wo $L$ in der Formel steht.", "$L$ steht im Nenner: Je breiter der Topf, desto kleiner die Energie. Das Elektron hat mehr Platz, die Welle ist länger."));
  return { intro: [], steps };
}

export function orbitalZuordnen(rng: Rng): Aufgabe {
  const o = [{ links: "s-Orbital", rechts: "kugelförmig", z: 1 }, { links: "p-Orbital", rechts: "hantelförmig", z: 3 }, { links: "d-Orbital", rechts: "kleeblattförmig mit vier Keulen", z: 5 }];
  return { intro: [], steps: [
    step("Ordne jedem Orbital seine Form zu.", [zuordnen(rng, o)], "Das s-Orbital sieht von allen Seiten gleich aus.", o.map((x) => `${x.links}: ${x.rechts}`).join(", ")),
    step("Wie viele Orbitale dieser Art gibt es in einer Schale?",
      [{ t: "text", parts: ["s: ", zahlGap(1), ", p: ", zahlGap(3), ", d: ", zahlGap(5)] }],
      "Die Zahl steigt um 2: 1, 3, 5. Jedes Orbital fasst zwei Elektronen.", "s: 1, p: 3, d: 5."),
  ] };
}
