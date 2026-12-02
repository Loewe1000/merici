// Steigung und Fläche deuten (Format „steigung-flaeche“) für Generatoren der Physik:
//   t-v  Fläche = Weg, Steigung = Beschleunigung      t-I  Fläche = Ladung       F-s  Fläche = Arbeit, Steigung = Federhärte
//   t-P  Fläche = Energie                              t-s  Steigung = Geschwindigkeit
// Aus einer Beschreibung (Achsen mit Wert je Kästchen, Bedeutung, Form des Graphen, Stufe) entstehen die Schritte; vorhandene Mittel tragen sie:
//   Deutung  choice          Fläche zeigen  coord + areas (je Abschnitt eine Fläche, A₁, A₂ …)        Steigungsdreieck  coord + slopes
//   Kästchenwert, Teilflächen-Tabelle, Gesamtfläche, mittlere Größe, Steigung  groesse
// Der Graph ist ein Streckenzug auf Gitterpunkten (ganze Kästchen). Die Knoten werden so gewählt, dass Steigung und Fläche glatt sind
// (höchstens zwei Nachkommastellen). Nur bei einem krummen Graphen zählt das Kind Kästchen; bei Rechteck und Dreieck auf Gitterpunkten
// rechnet es mit Länge mal Höhe bzw. der Dreiecksformel. Die Zahlen rechnet die Funktion selbst (SI-Faktoren aus si.ts, wirft bei nicht
// passenden Einheiten), nicht der Generator. Die Form jedes Abschnitts (rechteck = waagerecht, dreieck = steigend oder fallend) gibt sie
// an den Aufrufer zurück, damit der Text „konstant“ oder „steigt gleichmäßig an“ zur Form passt.
//
// Stufen (Fläche):   1 ein Rechteck oder Dreieck: Kästchenwert, Fläche mit Länge mal Höhe    2 zwei Abschnitte: Teilflächen als Tabelle, dann die Summe
//                    3 drei Abschnitte (anfahren, fahren, bremsen): Teilflächen als Tabelle, Gesamtfläche und mittlere Größe
// Stufen (Steigung): 1 Steigungsdreieck mit beiden Unterschieden gegeben    2 Unterschied nach oben selbst ablesen    3 zwei Abschnitte, beide Unterschiede lesen
import type { Content, Level, NumberGap, Pt, Rng, Step } from "../types";
import { shuffled } from "../blocks/util-common";
import { achsenEinheit, achsenName, produktFaktor, quotientFaktor, sauber } from "./diagramm";
import { achsenZeichen } from "./messreihe";
import { einheitTex, groesseMath, symbolMath } from "./formelLatex";
import { zahlText } from "./ggfra";

/** Achsengröße: Zeichen, Name, Einheit und Wert eines Kästchens */
export interface SfGroesse { symbol: string; name: string; einheit: string; schritt: number }

export interface SteigungFlaecheSpec {
  /** Situation (steht über allen Schritten) */
  aufgabe: string;
  stufe: Level;
  art: "flaeche" | "steigung";
  x: SfGroesse;
  y: SfGroesse;
  /** was Fläche bzw. Steigung ergibt; units = Einheitenleiste (Standard: einheit und die Einheiten der Achsen) */
  ergebnis: { symbol: string; name: string; einheit: string; units?: string[] };
  /** Deutung: eine richtige und falsche Aussagen (mit $…$ für Formelzeichen); falsche mit Grund für die Rückmeldung */
  deutung: { frage?: string; richtig: string; falsch: (string | { text: string; grund: string })[] };
  /** Name der Mittelung in Stufe 3 (Fläche): „mittlere Geschwindigkeit“, mit Zeichen und Einheit (Fläche durch Gesamtzeit) */
  mittel?: { symbol: string; name: string; einheit: string };
  /** eigene Knotenformen in Kästchen statt der Standardformen (z. B. Fahrt mit Pause oder Rückfahrt) */
  eigeneFormen?: Pt[][];
}

export interface SteigungFlaecheAufgabe {
  intro: Content[];
  steps: Step[];
  /** Knoten des Graphen in Achsenwerten */
  knoten: Pt[];
  /** Flächen der Abschnitte (Einheit des Ergebnisses) bzw. Steigungen der Abschnitte */
  teile: number[];
  /** Gesamtfläche (Fläche) bzw. null */
  gesamt: number | null;
  /** Form je Abschnitt: rechteck = waagerechter Verlauf, dreieck = steigender oder fallender Verlauf */
  formen: ("rechteck" | "dreieck")[];
  /** rechteck nur, wenn der ganze Verlauf waagerecht ist, sonst dreieck */
  gesamtForm: "rechteck" | "dreieck";
}

const zl = (v: number, stellen = 4) => zahlText(v, stellen).replace("-", "−");
const index = (i: number) => "₀₁₂₃₄₅₆₇₈₉"[i]!;
const fnLinear = (a: Pt, b: Pt) => { const m = (b[1] - a[1]) / (b[0] - a[0]); return `${m.toFixed(8)}*x${a[1] - m * a[0] < 0 ? "-" : "+"}${Math.abs(a[1] - m * a[0]).toFixed(8)}`; };

/** glatt: höchstens zwei Nachkommastellen */
const glatt = (v: number) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6;

/** alle Knotenformen einer Stufe als Streckenzug auf ganzen Kästchen */
function kandidaten(art: "flaeche" | "steigung", stufe: Level): { pts: Pt[]; X: number; Y: number }[] {
  const out: { pts: Pt[]; X: number; Y: number }[] = [];
  if (art === "flaeche") {
    if (stufe === 1) {
      for (let x1 = 3; x1 <= 8; x1++) for (let h = 2; h <= 6; h++) out.push({ pts: [[0, h], [x1, h]], X: x1 + 2, Y: h + 2 });
      for (const x1 of [4, 6, 8]) for (let h = 2; h <= 6; h++) out.push({ pts: [[0, 0], [x1, h]], X: x1 + 2, Y: h + 2 });
    } else if (stufe === 2) {
      for (const x1 of [2, 4]) for (let h = 2; h <= 6; h++) for (let w = 2; w <= 4; w++) out.push({ pts: [[0, 0], [x1, h], [x1 + w, h]], X: x1 + w + 2, Y: h + 2 });
    } else {
      for (const x1 of [2, 4]) for (let h = 3; h <= 6; h++) for (let w = 2; w <= 4; w++) for (const w2 of [2, 4]) out.push({ pts: [[0, 0], [x1, h], [x1 + w, h], [x1 + w + w2, 0]], X: x1 + w + w2 + 2, Y: h + 2 });
    }
  } else if (stufe < 3) {
    for (let x1 = 3; x1 <= 8; x1++) for (let h = 2; h <= 7; h++) for (let y0 = 0; y0 <= 2; y0++) out.push({ pts: [[0, y0], [x1, y0 + h]], X: x1 + 2, Y: y0 + h + 2 });
  } else {
    for (let x1 = 3; x1 <= 5; x1++) for (let h = 3; h <= 6; h++) for (let w = 3; w <= 5; w++) for (let h2 = 1; h2 <= h - 1; h2++) out.push({ pts: [[0, 1], [x1, 1 + h], [x1 + w, 1 + h2]], X: x1 + w + 2, Y: 1 + h + 2 });
  }
  return out;
}

/** Steigung bzw. Fläche in der Einheit des Ergebnisses, mit den SI-Faktoren der Achsen */
function werte(spec: SteigungFlaecheSpec, pts: Pt[]): { teile: number[]; gesamt: number | null; kasten: number | null; zellen: number[] | null; mittel: number | null } {
  const { x, y, art, stufe, ergebnis: erg } = spec;
  const wo = `steigung-flaeche (${x.symbol}-${y.symbol})`;
  const n = pts.length - 1;
  if (art === "steigung") {
    const faktor = quotientFaktor(y.einheit, x.einheit, erg.einheit, wo);
    const teile = Array.from({ length: n }, (_, i) => sauber((((pts[i + 1]![1] - pts[i]![1]) * y.schritt) / ((pts[i + 1]![0] - pts[i]![0]) * x.schritt)) * faktor));
    return { teile, gesamt: null, kasten: null, zellen: null, mittel: null };
  }
  const kasten = sauber(x.schritt * y.schritt * produktFaktor(x.einheit, y.einheit, erg.einheit, wo));
  const zellen = Array.from({ length: n }, (_, i) => ((pts[i + 1]![0] - pts[i]![0]) * (pts[i]![1] + pts[i + 1]![1])) / 2);
  const teile = zellen.map((z) => sauber(z * kasten));
  const gesamt = sauber(teile.reduce((a, b) => a + b, 0));
  let mittel: number | null = null;
  if (stufe === 3 && spec.mittel) {
    const dauer = (pts[n]![0] - pts[0]![0]) * x.schritt;
    mittel = sauber((gesamt * quotientFaktor(erg.einheit, x.einheit, spec.mittel.einheit, wo)) / dauer);
  }
  return { teile, gesamt, kasten, zellen, mittel };
}

/** glatt: Steigung und Fläche ohne lange Nachkommastellen, dazu die abgelesenen Unterschiede */
function istGlatt(spec: SteigungFlaecheSpec, pts: Pt[]): boolean {
  const w = werte(spec, pts);
  if (w.kasten !== null && !glatt(w.kasten)) return false;
  if (w.gesamt !== null && !glatt(w.gesamt)) return false;
  if (w.mittel !== null && !glatt(w.mittel)) return false;
  if (!w.teile.every(glatt)) return false;
  for (let i = 0; i + 1 < pts.length; i++) {
    if (!glatt((pts[i + 1]![0] - pts[i]![0]) * spec.x.schritt)) return false;
    if (!glatt((pts[i + 1]![1] - pts[i]![1]) * spec.y.schritt)) return false;
  }
  return true;
}

/** Knoten in Kästchen: die erste gezogene Form, deren Steigung und Fläche glatt sind */
function knotenZellen(rng: Rng, spec: SteigungFlaecheSpec): { pts: Pt[]; X: number; Y: number } {
  const liste = spec.eigeneFormen
    ? shuffled(rng, spec.eigeneFormen.map((pts) => ({ pts, X: Math.max(...pts.map((p) => p[0]!)) + 2, Y: Math.max(...pts.map((p) => p[1]!)) + 2 })))
    : shuffled(rng, kandidaten(spec.art, spec.stufe));
  return liste.find((k) => istGlatt(spec, k.pts)) ?? liste[0]!;
}

export function steigungFlaeche(spec: SteigungFlaecheSpec, rng: Rng): SteigungFlaecheAufgabe {
  const { x, y, stufe, art, ergebnis: erg } = spec;
  const { pts, X, Y } = knotenZellen(rng, spec);
  const knoten: Pt[] = pts.map(([px, py]) => [sauber(px * x.schritt), sauber(py * y.schritt)] as Pt);
  const n = knoten.length - 1;
  const wo = `steigung-flaeche (${x.symbol}-${y.symbol})`;
  /** waagerechte Achse benennen: bei Zeit „die Dauer“, sonst der Name der Achse (Akkusativ, gesamt) */
  const xAkk = x.name === "Zeit" ? "die Dauer" : x.name === "Weg" ? "den Weg" : `die ${x.name}`;
  const xGesamt = x.name === "Zeit" ? "die Gesamtzeit" : x.name === "Weg" ? "den gesamten Weg" : `die gesamte ${x.name}`;
  const leiste = erg.units ?? [...new Set([erg.einheit, y.einheit, x.einheit])];
  const sY = symbolMath(erg.symbol);
  const w = werte(spec, pts);
  const teile = w.teile;
  const gesamt = w.gesamt;
  /** Form je Abschnitt: waagerechter Verlauf = rechteck, sonst dreieck (ein Trapez zählt als dreieck) */
  const formen: ("rechteck" | "dreieck")[] = Array.from({ length: n }, (_, i) => (pts[i]![1] === pts[i + 1]![1] ? "rechteck" : "dreieck"));
  const gesamtForm: "rechteck" | "dreieck" = formen.every((f) => f === "rechteck") ? "rechteck" : "dreieck";

  // ---- Diagramm
  const koord = (extra: Record<string, unknown>): Content => ({
    t: "coord", xMin: 0, xMax: sauber(X * x.schritt), xStep: x.schritt, xLabelEvery: x.schritt, yMin: 0, yMax: sauber(Y * y.schritt), yStep: y.schritt, yLabelEvery: y.schritt,
    xLabel: achsenName(x.symbol, x.einheit), yLabel: achsenName(y.symbol, y.einheit), lines: [{ points: knoten }], ...extra,
  }) as Content;
  const abschnittName = (i: number) => (n === 1 ? erg.symbol : `${erg.symbol}${index(i + 1)}`);

  // ---- Deutung (genau einmal je Aufgabe)
  const deuten = (): Step => {
    const opts = shuffled(rng, [
      { text: spec.deutung.richtig, grund: "", richtig: true },
      ...spec.deutung.falsch.map((f) => (typeof f === "string" ? { text: f, grund: "", richtig: false } : { text: f.text, grund: f.grund, richtig: false })),
    ]);
    return {
      instruction: spec.deutung.frage ?? (art === "flaeche" ? "Was bedeutet die Fläche zwischen dem Graphen und der waagerechten Achse?" : "Was bedeutet die Steigung des Graphen?"),
      content: [koord({}), { t: "choice", options: opts.map((o) => o.text), answer: [opts.findIndex((o) => o.richtig)], mistakes: opts.flatMap((o, option) => (o.grund ? [{ option, message: o.grund }] : [])) }],
      hint: art === "flaeche"
        ? `Schau auf die Einheiten der beiden Achsen. Aus ${einheitMath(x.einheit)} mal ${einheitMath(y.einheit)} entsteht die Einheit der Fläche. Welche Größe hat diese Einheit?`
        : "Die Steigung ist der Unterschied nach oben geteilt durch den Unterschied nach rechts. Schau auf die Einheiten: Welche Größe hat diese Einheit?",
      explanation: spec.deutung.richtig,
    };
  };

  const steps: Step[] = [deuten()];

  if (art === "flaeche") {
    // Fläche je Abschnitt: Trapez aus den Höhen (in Kästchen), umgerechnet in die Einheit des Ergebnisses
    const kasten = w.kasten!;
    const zellen = w.zellen!;
    const gesamtF = w.gesamt!;
    const zellenSumme = zellen.reduce((a, b) => a + b, 0);
    const flaechen = knoten.slice(0, -1).map((a, i) => ({ fn: fnLinear(a, knoten[i + 1]!), from: a[0], to: knoten[i + 1]![0], label: n === 1 ? undefined : abschnittName(i) }));
    const mitFlaeche = koord({ areas: flaechen });
    const formName = (f: string) => (f === "rechteck" ? "Rechteck" : f === "dreieck" ? "Dreieck" : "Trapez");
    const formVon = (i: number) => {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      return a[1] === b[1] ? "rechteck" : a[1] === 0 || b[1] === 0 ? "dreieck" : "trapez";
    };
    const breiteHoehe = (i: number) => {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      return { breite: sauber((b[0] - a[0]) * x.schritt), h1: sauber(a[1] * y.schritt), h2: sauber(b[1] * y.schritt) };
    };
    const gapGroesse = (answer: number, label: string, rel = 0.015): Content => ({ t: "groesse", draw: { gap: "groesse", answer: sauber(answer), unit: erg.einheit, unitMode: "any", relTolerance: rel, label, units: leiste } }) as Content;
    /** nur ein krummer Graph (kein Rechteck, kein Dreieck auf Gitterpunkten) wird abgezählt */
    const krumm = formVon(0) === "trapez";

    if (stufe === 1) {
      steps.push({
        instruction: `Ein Kästchen im Diagramm ist ${groesseMath(zl(x.schritt), x.einheit)} breit und ${groesseMath(zl(y.schritt), y.einheit)} hoch. Welche Größe bedeutet ein Kästchen unter dem Graphen?`,
        content: [mitFlaeche, gapGroesse(kasten, "Ein Kästchen =", 0.011)],
        hint: `Multipliziere die Breite mit der Höhe eines Kästchens. Die Einheit ist ${einheitMath(x.einheit)} mal ${einheitMath(y.einheit)}.`,
        explanation: `${groesseMath(zl(x.schritt), x.einheit)} mal ${groesseMath(zl(y.schritt), y.einheit)} ergibt ${groesseMath(zl(kasten), erg.einheit)} je Kästchen.`,
      });
      if (krumm) {
        const zaehlGap: NumberGap = { gap: "number", answer: zellenSumme, decimal: true, tolerance: 0.01, unit: "Kästchen" };
        steps.push({
          instruction: "Zähle die Kästchen, die unter dem Graphen gefärbt sind. Zwei halbe Kästchen ergeben ein ganzes.",
          content: [mitFlaeche, { t: "text", parts: ["Anzahl: ", zaehlGap] }],
          hint: "Zähle erst die ganzen Kästchen und füge die halben dazu.",
          explanation: `Es sind ${zl(zellenSumme)} Kästchen.`,
        });
        steps.push({
          instruction: `Berechne ${sY} aus der Zahl der Kästchen.`,
          content: [mitFlaeche, gapGroesse(teile[0]!, `${sY.slice(0, -1)} =$`)],
          hint: `Multipliziere die Zahl der Kästchen mit dem Wert eines Kästchens, also ${zl(zellenSumme)} mal ${groesseMath(zl(kasten), erg.einheit)}.`,
          explanation: `${zl(zellenSumme)} mal ${groesseMath(zl(kasten), erg.einheit)} ergibt ${groesseMath(zl(gesamtF), erg.einheit, erg.symbol)}.`,
        });
      } else {
        // Rechteck oder Dreieck auf Gitterpunkten: Länge mal Höhe bzw. die Dreiecksformel
        const { breite, h1, h2 } = breiteHoehe(0);
        const hoehe = Math.max(h1, h2);
        const form = formVon(0);
        steps.push({
          instruction: `Berechne ${sY} aus dem Diagramm. Die Fläche ist ein ${formName(form)}. Lies ${form === "rechteck" ? "Länge und Höhe" : "Grundseite und Höhe"} an den Achsen ab.`,
          content: [mitFlaeche, gapGroesse(teile[0]!, `${sY.slice(0, -1)} =$`)],
          hint: form === "rechteck"
            ? "Rechteck: Länge mal Höhe. Welche Länge und welche Höhe liest du am Graphen ab?"
            : "Dreieck: die Hälfte von Länge mal Höhe. Welche Länge und welche Höhe liest du am Graphen ab?",
          explanation: form === "rechteck"
            ? `${groesseMath(zl(breite), x.einheit)} mal ${groesseMath(zl(hoehe), y.einheit)} ergibt ${groesseMath(zl(teile[0]!), erg.einheit, erg.symbol)}.`
            : `Die Hälfte von ${groesseMath(zl(breite), x.einheit)} mal ${groesseMath(zl(hoehe), y.einheit)} ergibt ${groesseMath(zl(teile[0]!), erg.einheit, erg.symbol)}.`,
        });
      }
    } else {
      // Teilflächen als Tabelle: eine Zeile je Abschnitt (Form und Fläche), danach die Summe
      const erklaerung = (i: number) => {
        const { breite, h1, h2 } = breiteHoehe(i);
        const form = formVon(i);
        const flaeche = groesseMath(zl(teile[i]!), erg.einheit);
        if (form === "rechteck") return `Abschnitt ${i + 1} (Rechteck): ${groesseMath(zl(breite), x.einheit)} mal ${groesseMath(zl(h1), y.einheit)} ergibt ${flaeche}.`;
        if (form === "dreieck") return `Abschnitt ${i + 1} (Dreieck): die Hälfte von ${groesseMath(zl(breite), x.einheit)} mal ${groesseMath(zl(Math.max(h1, h2)), y.einheit)} ergibt ${flaeche}.`;
        return `Abschnitt ${i + 1} (Trapez): Mittelwert der Höhen mal ${xAkk} ergibt ${flaeche}.`;
      };
      const tab: Content = {
        t: "table",
        head: [["Abschnitt"], ["Form"], ["Fläche"]],
        rows: teile.map((t, i) => [
          [`${i + 1}`],
          [formName(formVon(i))],
          [{ gap: "number", answer: t, decimal: true, relTolerance: 0.015, unit: erg.einheit } as NumberGap],
        ]),
      };
      steps.push({
        instruction: `Berechne die Fläche in jedem Abschnitt. Lies je Abschnitt ${xAkk} und die Höhe an den Achsen ab.`,
        content: [mitFlaeche, tab],
        hint: `Rechteck: Länge mal Höhe. Dreieck: die Hälfte davon. Welchen Unterschied $\\Delta ${symbolLatexOf(x.symbol)}$ und welche Höhe liest du je Abschnitt ab?`,
        explanation: Array.from({ length: n }, (_, i) => erklaerung(i)).join(" "),
      });
      steps.push({
        instruction: `Berechne die gesamte Fläche unter dem Graphen. Sie ist die Summe der Teilflächen. Gib ${sY} an.`,
        content: [mitFlaeche, gapGroesse(gesamtF, `${sY.slice(0, -1)} =$`)],
        hint: "Addiere die Teilflächen. Alle haben dieselbe Einheit.",
        explanation: `${teile.map((t) => zl(t)).join(" plus ")} ergibt ${groesseMath(zl(gesamtF), erg.einheit, erg.symbol)}.`,
      });
      if (stufe === 3 && spec.mittel) {
        const m = spec.mittel;
        const breiteGes = sauber(knoten[n]![0] - knoten[0]![0]);
        const faktorMittel = quotientFaktor(erg.einheit, x.einheit, m.einheit, wo);
        const mittel = w.mittel ?? sauber((gesamtF * faktorMittel) / breiteGes);
        const umrechnung = faktorMittel === 1 ? "" : ` Rechne die Einheit um: 1 ${einheitMath(erg.einheit)} je ${einheitMath(x.einheit)} sind ${zl(faktorMittel)} ${einheitMath(m.einheit)}.`;
        steps.push({
          instruction: `Berechne die ${m.name} $${symbolLatexOf(m.symbol)}$: Teile die Fläche durch ${xGesamt} (${groesseMath(zl(breiteGes), x.einheit)}).`,
          content: [mitFlaeche, { t: "groesse", draw: { gap: "groesse", answer: mittel, unit: m.einheit, unitMode: "any", relTolerance: 0.015, label: `${symbolMath(m.symbol).slice(0, -1)} =$`, units: [...new Set([m.einheit, y.einheit, erg.einheit, x.einheit])] } } as Content],
          hint: `Die ${m.name} ist die Fläche geteilt durch ${xGesamt}: ${symbolMath(m.symbol)} gleich ${sY} durch ${symbolMath(x.symbol)}.${umrechnung}`,
          explanation: `${groesseMath(zl(gesamtF), erg.einheit)} geteilt durch ${groesseMath(zl(breiteGes), x.einheit)} ergibt ${groesseMath(zl(mittel), m.einheit, m.symbol)}.${umrechnung}`,
        });
      }
    }
  } else {
    // Steigung je Abschnitt in der Einheit des Ergebnisses
    const faktor = quotientFaktor(y.einheit, x.einheit, erg.einheit, wo);
    const umrechnung = faktor === 1 ? "" : ` Rechne die Einheit um: 1 ${einheitMath(y.einheit)} je ${einheitMath(x.einheit)} sind ${zl(faktor)} ${einheitMath(erg.einheit)}.`;
    /** km je min ist der Sonderfall: Der Tipp nennt beide Schritte der Umrechnung (Minuten in Stunden, dann km/min in km/h). */
    const umrechnungTipp = x.einheit === "min" && y.einheit === "km" && faktor !== 1
      ? ` Rechne die Einheit um: 1 min sind $\\frac{1}{60}$ h, also sind 1 km je min ${zl(faktor)} ${einheitMath(erg.einheit)}.`
      : umrechnung;
    const dx = (i: number) => sauber(knoten[i + 1]![0] - knoten[i]![0]);
    const dy = (i: number) => sauber(knoten[i + 1]![1] - knoten[i]![1]);
    const dreiecke = (labels: (i: number) => { dxL: string | NumberGap; dyL: string | NumberGap }) =>
      koord({ slopes: knoten.slice(0, -1).map((a, i) => { const l = labels(i); return { at: a, dx: dx(i), dy: dy(i), dxLabel: l.dxL, dyLabel: l.dyL }; }) });
    const dTxt = (i: number) => `Δ${achsenZeichen(x.symbol)} = ${zl(dx(i))} ${achsenEinheit(x.einheit)}`;
    const dyTxt = (i: number) => `Δ${achsenZeichen(y.symbol)} = ${zl(dy(i))} ${achsenEinheit(y.einheit)}`;
    const gapDy = (i: number): NumberGap => ({ gap: "number", answer: dy(i), decimal: true, signed: true, tolerance: sauber(y.schritt * 0.51), ...mitEinheit(y.einheit) });
    const gapDx = (i: number): NumberGap => ({ gap: "number", answer: dx(i), decimal: true, tolerance: sauber(x.schritt * 0.51), ...mitEinheit(x.einheit) });
    const bruch = `$${symbolLatexOf(erg.symbol)} = \\frac{\\Delta ${symbolLatexOf(y.symbol)}}{\\Delta ${symbolLatexOf(x.symbol)}}$`;
    const gapSteigung = (i: number): Content =>
      ({ t: "groesse", draw: { gap: "groesse", answer: teile[i]!, unit: erg.einheit, unitMode: "any", relTolerance: 0.03, label: `${symbolMath(erg.symbol).slice(0, -1)}${n > 1 ? `_{${i + 1}}` : ""} =$`, units: leiste } }) as Content;
    const steigungErklaerung = (i: number) =>
      `${bruch.slice(0, -1)} = \\frac{${zl(dy(i)).replace(",", "{,}")}\\,${einheitTex(y.einheit)}}{${zl(dx(i)).replace(",", "{,}")}\\,${einheitTex(x.einheit)}}$, also ${groesseMath(zl(teile[i]!), erg.einheit, erg.symbol)}.${umrechnung}`;
    if (stufe === 2 && n > 1) {
      // zwei Abschnitte auf Stufe 2 (z. B. Fahrt mit Pause): Unterschiede beider Abschnitte in einem Schritt, Steigungen in einem weiteren;
      // waagerechte Abschnitte bekommen kein Steigungsdreieck (Kathete 0), ihr Unterschied steht als Feld im Text
      const flach = (i: number) => dy(i) === 0;
      steps.push({
        instruction: `Lies je Abschnitt ab, wie weit der Graph nach oben geht: den Unterschied $\\Delta ${symbolLatexOf(y.symbol)}$ in ${einheitMath(y.einheit)}.`,
        content: [
          koord({ slopes: knoten.slice(0, -1).flatMap((a, i) => (flach(i) ? [] : [{ at: a, dx: dx(i), dy: dy(i), dxLabel: dTxt(i), dyLabel: gapDy(i) }])) }),
          ...Array.from({ length: n }, (_, i) => (flach(i) ? ({ t: "text", parts: [`Im Abschnitt ${i + 1} bleibt der Graph auf gleicher Höhe: Δ${achsenZeichen(y.symbol)} = `, gapDy(i)] } as Content) : null)).filter((x): x is Content => x !== null),
        ],
        hint: "Lies die Werte an den Ecken des Steigungsdreiecks an den Achsen ab. Der Unterschied ist der Endwert minus der Anfangswert; ein waagerechter Abschnitt geht nicht nach oben.",
        explanation: Array.from({ length: n }, (_, i) => `Abschnitt ${i + 1}: ${groesseMath(zl(dy(i)), y.einheit)} nach oben.`).join(" "),
      });
      steps.push({
        instruction: `Berechne die Steigung ${bruch} in jedem Abschnitt.`,
        content: [koord({}), ...Array.from({ length: n }, (_, i) => gapSteigung(i))],
        hint: `Teile den Unterschied nach oben durch den Unterschied nach rechts. Die Einheit entsteht aus beiden Einheiten.${umrechnungTipp}`,
        explanation: Array.from({ length: n }, (_, i) => steigungErklaerung(i)).join(" "),
      });
    } else {
      for (let i = 0; i < n; i++) {
        const nm = n > 1 ? ` im Abschnitt ${i + 1}` : "";
        if (stufe >= 2) {
          steps.push({
            instruction: stufe === 2
              ? `Das Steigungsdreieck ist eingezeichnet. Lies ab, wie weit der Graph nach oben geht, den Unterschied $\\Delta ${symbolLatexOf(y.symbol)}$ in ${einheitMath(y.einheit)}.`
              : `Lies am Steigungsdreieck${nm} beide Unterschiede ab: nach rechts $\\Delta ${symbolLatexOf(x.symbol)}$ und nach oben $\\Delta ${symbolLatexOf(y.symbol)}$ (mit Vorzeichen). Gib sie in ${einheitMath(x.einheit)} und ${einheitMath(y.einheit)} an.`,
            content: [dreiecke((k) => (k === i ? { dxL: stufe === 2 ? dTxt(i) : gapDx(i), dyL: gapDy(i) } : { dxL: "", dyL: "" }))],
            hint: "Lies die Werte an den Ecken des Dreiecks an den Achsen ab. Der Unterschied ist der Endwert minus der Anfangswert.",
            explanation: `${groesseMath(zl(dx(i)), x.einheit)} nach rechts und ${groesseMath(zl(dy(i)), y.einheit)} nach oben.`,
          });
        }
        steps.push({
          instruction: stufe === 1
            ? `Am Steigungsdreieck stehen die Unterschiede. Berechne die Steigung ${bruch} mit Einheit. Sie bedeutet ${erg.name}.`
            : `Berechne die Steigung ${bruch}${nm} mit Einheit.`,
          content: [stufe === 1 ? dreiecke(() => ({ dxL: dTxt(0), dyL: dyTxt(0) })) : koord({}), gapSteigung(i)],
          hint: `Teile den Unterschied nach oben durch den Unterschied nach rechts. Die Einheit entsteht aus beiden Einheiten.${umrechnungTipp}`,
          explanation: steigungErklaerung(i),
        });
      }
    }
  }

  const intro: Content[] = [{ t: "text", parts: [spec.aufgabe] }];
  return { intro, steps, knoten, teile, gesamt, formen, gesamtForm };
}

// ---------------------------------------------------------------------------
// kleine Helfer für Zeichen

const einheitMath = (u: string) => `$${einheitTex(u)}$`;
/** LaTeX eines Zeichens ohne Dollarzeichen */
const symbolLatexOf = (symbol: string) => symbolMath(symbol).slice(1, -1);
/** Einheit hinter einem Zahlenfeld nur, wenn sie ohne Schrägstrich lesbar ist; sonst steht sie als Bruch in der Anweisung */
const mitEinheit = (u: string): { unit?: string } => (u.includes("/") ? {} : { unit: u });
