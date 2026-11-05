// Steigung und Fläche deuten (Format „steigung-flaeche“) für Generatoren der Physik:
//   t-v  Fläche = Weg, Steigung = Beschleunigung      t-I  Fläche = Ladung       F-s  Fläche = Arbeit, Steigung = Federhärte
//   t-P  Fläche = Energie                              t-s  Steigung = Geschwindigkeit
// Aus einer Beschreibung (Achsen mit Wert je Kästchen, Bedeutung, Form des Graphen, Stufe) entstehen die Schritte; vorhandene Mittel tragen sie:
//   Deutung  choice          Fläche zeigen  coord + areas (je Abschnitt eine Fläche, A₁, A₂ …)        Steigungsdreieck  coord + slopes
//   Kästchenwert, Kästchen zählen, Teilflächen, Gesamtfläche, Steigung  groesse bzw. Zahlenlücke
// Der Graph ist ein Streckenzug auf Gitterpunkten (ganze Kästchen), damit Kästchen zählen und Dreiecke ablesen gehen. Die Zahlen rechnet die Funktion
// selbst (SI-Faktoren aus si.ts, wirft bei nicht passenden Einheiten), nicht der Generator.
//
// Stufen (Fläche):   1 ein Rechteck oder Dreieck: Kästchenwert, Kästchen zählen, Fläche    2 zwei Abschnitte: Teilflächen mit Formeln, dann die Summe
//                    3 drei Abschnitte (anfahren, fahren, bremsen): Gesamtfläche und mittlere Größe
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
  /** Deutung: eine richtige und falsche Aussagen (mit $…$ für Formelzeichen) */
  deutung: { frage?: string; richtig: string; falsch: string[] };
  /** Name der Mittelung in Stufe 3 (Fläche): „mittlere Geschwindigkeit“, mit Zeichen und Einheit (Fläche durch Breite) */
  mittel?: { symbol: string; name: string; einheit: string };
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
}

const between = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!;
const zl = (v: number, stellen = 4) => zahlText(v, stellen).replace("-", "−");
const index = (i: number) => "₀₁₂₃₄₅₆₇₈₉"[i]!;
const fnLinear = (a: Pt, b: Pt) => { const m = (b[1] - a[1]) / (b[0] - a[0]); return `${m.toFixed(8)}*x${a[1] - m * a[0] < 0 ? "-" : "+"}${Math.abs(a[1] - m * a[0]).toFixed(8)}`; };

/** Knoten in Kästchen: Streckenzug von (0 | y₀) mit n Abschnitten */
function knotenZellen(rng: Rng, art: "flaeche" | "steigung", stufe: Level): { pts: Pt[]; X: number; Y: number } {
  if (art === "flaeche") {
    if (stufe === 1) {
      if (rng() < 0.5) { const x1 = between(rng, 3, 8), h = between(rng, 2, 6); return { pts: [[0, h], [x1, h]], X: x1 + 2, Y: h + 2 }; }
      const x1 = pick(rng, [4, 6, 8]), h = between(rng, 2, 6); return { pts: [[0, 0], [x1, h]], X: x1 + 2, Y: h + 2 };
    }
    if (stufe === 2) {
      // anfahren (Dreieck) und dann gleichmäßig (Rechteck)
      const x1 = pick(rng, [2, 4]), h = between(rng, 2, 6), x2 = x1 + between(rng, 2, 4);
      return { pts: [[0, 0], [x1, h], [x2, h]], X: x2 + 2, Y: h + 2 };
    }
    const x1 = pick(rng, [2, 4]), h = between(rng, 3, 6), x2 = x1 + between(rng, 2, 4), x3 = x2 + pick(rng, [2, 4]);
    return { pts: [[0, 0], [x1, h], [x2, h], [x3, 0]], X: x3 + 2, Y: h + 2 };
  }
  // Steigung: ein Abschnitt (Stufe 1, 2) oder steigen und dann fallen (Stufe 3)
  if (stufe < 3) {
    const x1 = between(rng, 3, 8), h = between(rng, 2, 7);
    const y0 = rng() < 0.5 ? 0 : between(rng, 1, 2);
    return { pts: [[0, y0], [x1, y0 + h]], X: x1 + 2, Y: y0 + h + 2 };
  }
  const x1 = between(rng, 3, 5), h = between(rng, 3, 6), x2 = x1 + between(rng, 3, 5), h2 = between(rng, 1, h - 1);
  return { pts: [[0, 1], [x1, 1 + h], [x2, 1 + h2]], X: x2 + 2, Y: 1 + h + 2 };
}

export function steigungFlaeche(spec: SteigungFlaecheSpec, rng: Rng): SteigungFlaecheAufgabe {
  const { x, y, stufe, art, ergebnis: erg } = spec;
  const { pts, X, Y } = knotenZellen(rng, art, stufe);
  const knoten: Pt[] = pts.map(([px, py]) => [sauber(px * x.schritt), sauber(py * y.schritt)] as Pt);
  const n = knoten.length - 1;
  const wo = `steigung-flaeche (${x.symbol}-${y.symbol})`;
  const leiste = erg.units ?? [...new Set([erg.einheit, y.einheit, x.einheit])];
  const sY = symbolMath(erg.symbol);

  // ---- Diagramm
  const koord = (extra: Record<string, unknown>): Content => ({
    t: "coord", xMin: 0, xMax: sauber(X * x.schritt), xStep: x.schritt, xLabelEvery: x.schritt, yMin: 0, yMax: sauber(Y * y.schritt), yStep: y.schritt, yLabelEvery: y.schritt,
    xLabel: achsenName(x.symbol, x.einheit), yLabel: achsenName(y.symbol, y.einheit), lines: [{ points: knoten }], ...extra,
  }) as Content;
  const abschnittName = (i: number) => (n === 1 ? erg.symbol : `${erg.symbol}${index(i + 1)}`);

  // ---- Deutung
  const deuten = (): Step => {
    const opts = shuffled(rng, [spec.deutung.richtig, ...spec.deutung.falsch]);
    return {
      instruction: spec.deutung.frage ?? (art === "flaeche" ? "Was bedeutet die Fläche zwischen dem Graphen und der waagerechten Achse?" : "Was bedeutet die Steigung des Graphen?"),
      content: [koord({}), { t: "choice", options: opts, answer: [opts.indexOf(spec.deutung.richtig)] }],
      hint: art === "flaeche"
        ? `Schau auf die Einheiten der beiden Achsen. Die Fläche ist Breite mal Höhe, also ${einheitMath(x.einheit)} mal ${einheitMath(y.einheit)}. Welche Größe hat diese Einheit?`
        : "Die Steigung ist der Unterschied nach oben geteilt durch den Unterschied nach rechts. Schau auf die Einheiten: Welche Größe hat diese Einheit?",
      explanation: spec.deutung.richtig,
    };
  };

  const steps: Step[] = [deuten()];
  let teile: number[] = [];
  let gesamt: number | null = null;

  if (art === "flaeche") {
    // Fläche je Abschnitt: Trapez aus den Höhen (in Kästchen), umgerechnet in die Einheit des Ergebnisses
    const kasten = sauber(x.schritt * y.schritt * produktFaktor(x.einheit, y.einheit, erg.einheit, wo));
    const zellen = Array.from({ length: n }, (_, i) => ((pts[i + 1]![0] - pts[i]![0]) * (pts[i]![1] + pts[i + 1]![1])) / 2);
    teile = zellen.map((z) => sauber(z * kasten));
    gesamt = sauber(teile.reduce((a, b) => a + b, 0));
    const zellenSumme = zellen.reduce((a, b) => a + b, 0);
    const flaechen = knoten.slice(0, -1).map((a, i) => ({ fn: fnLinear(a, knoten[i + 1]!), from: a[0], to: knoten[i + 1]![0], label: n === 1 ? undefined : abschnittName(i) }));
    const mitFlaeche = koord({ areas: flaechen });
    const formVon = (i: number) => {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      return a[1] === b[1] ? "rechteck" : a[1] === 0 || b[1] === 0 ? "dreieck" : "trapez";
    };
    const breiteHoehe = (i: number) => {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      return { breite: sauber((b[0] - a[0]) * x.schritt), h1: sauber(a[1] * y.schritt), h2: sauber(b[1] * y.schritt) };
    };
    const gapGroesse = (answer: number, label: string, rel = 0.015): Content => ({ t: "groesse", draw: { gap: "groesse", answer: sauber(answer), unit: erg.einheit, unitMode: "any", relTolerance: rel, label, units: leiste } }) as Content;

    if (stufe === 1) {
      steps.push({
        instruction: `Ein Kästchen im Diagramm ist ${groesseMath(zl(x.schritt), x.einheit)} breit und ${groesseMath(zl(y.schritt), y.einheit)} hoch. Welche Größe bedeutet ein Kästchen unter dem Graphen?`,
        content: [mitFlaeche, gapGroesse(kasten, "Ein Kästchen =", 0.011)],
        hint: `Multipliziere die Breite mit der Höhe eines Kästchens. Die Einheit ist ${einheitMath(x.einheit)} mal ${einheitMath(y.einheit)}.`,
        explanation: `${groesseMath(zl(x.schritt), x.einheit)} mal ${groesseMath(zl(y.schritt), y.einheit)} ergibt ${groesseMath(zl(kasten), erg.einheit)} je Kästchen.`,
      });
      const zaehlGap: NumberGap = { gap: "number", answer: zellenSumme, decimal: true, tolerance: 0.01, unit: "Kästchen" };
      steps.push({
        instruction: "Zähle die Kästchen, die unter dem Graphen gefärbt sind. Zwei halbe Kästchen ergeben ein ganzes.",
        content: [mitFlaeche, { t: "text", parts: ["Anzahl: ", zaehlGap] }],
        hint: formVon(0) === "dreieck" ? "Die Fläche ist ein Dreieck. Zähle erst die ganzen Kästchen und füge die halben dazu." : "Die Fläche ist ein Rechteck. Zähle die Kästchen in einer Reihe und mal die Zahl der Reihen.",
        explanation: `Es sind ${zl(zellenSumme)} Kästchen.`,
      });
      steps.push({
        instruction: `Berechne ${sY} aus der Zahl der Kästchen.`,
        content: [mitFlaeche, gapGroesse(teile[0]!, `${sY.slice(0, -1)} =$`)],
        hint: `Multipliziere die Zahl der Kästchen mit dem Wert eines Kästchens, also ${zl(zellenSumme)} mal ${groesseMath(zl(kasten), erg.einheit)}.`,
        explanation: `${zl(zellenSumme)} mal ${groesseMath(zl(kasten), erg.einheit)} ergibt ${groesseMath(zl(gesamt), erg.einheit, erg.symbol)}.`,
      });
    } else {
      for (let i = 0; i < n; i++) {
        const { breite, h1, h2 } = breiteHoehe(i);
        const form = formVon(i);
        steps.push({
          instruction: `Berechne ${n > 1 ? `$${symbolSub(erg.symbol, i + 1)}$, ` : ""}die Fläche des ${form === "rechteck" ? "Rechtecks" : form === "dreieck" ? "Dreiecks" : "Trapezes"} unter dem Graphen${n > 1 ? ` im Abschnitt ${i + 1}` : ""}. Lies Breite und Höhe an den Achsen ab.`,
          content: [mitFlaeche, gapGroesse(teile[i]!, `$${symbolSub(erg.symbol, i + 1)} =$`)],
          hint: form === "rechteck" ? "Rechteck: Breite mal Höhe." : form === "dreieck" ? "Dreieck: die Hälfte von Breite mal Höhe." : "Trapez: Mittelwert der beiden Höhen mal Breite.",
          explanation: form === "rechteck"
            ? `${groesseMath(zl(breite), x.einheit)} mal ${groesseMath(zl(h1), y.einheit)} ergibt ${groesseMath(zl(teile[i]!), erg.einheit)}.`
            : form === "dreieck"
              ? `Die Hälfte von ${groesseMath(zl(breite), x.einheit)} mal ${groesseMath(zl(Math.max(h1, h2)), y.einheit)} ergibt ${groesseMath(zl(teile[i]!), erg.einheit)}.`
              : `Mittelwert der Höhen mal Breite: ${groesseMath(zl(teile[i]!), erg.einheit)}.`,
        });
      }
      steps.push({
        instruction: `Berechne die gesamte Fläche unter dem Graphen. Sie ist die Summe der Teilflächen. Gib ${sY} an.`,
        content: [mitFlaeche, gapGroesse(gesamt, `${sY.slice(0, -1)} =$`)],
        hint: "Addiere die Teilflächen. Alle haben dieselbe Einheit.",
        explanation: `${teile.map((t) => zl(t)).join(" plus ")} ergibt ${groesseMath(zl(gesamt), erg.einheit, erg.symbol)}.`,
      });
      if (stufe === 3 && spec.mittel) {
        const m = spec.mittel;
        const breiteGes = sauber(knoten[n]![0] - knoten[0]![0]);
        const mittel = sauber(gesamt * quotientFaktor(erg.einheit, x.einheit, m.einheit, wo) / breiteGes);
        steps.push({
          instruction: `Berechne die ${m.name} $${symbolLatexOf(m.symbol)}$: Teile die Fläche durch die Breite des Diagramms (${groesseMath(zl(breiteGes), x.einheit)}).`,
          content: [mitFlaeche, { t: "groesse", draw: { gap: "groesse", answer: mittel, unit: m.einheit, unitMode: "any", relTolerance: 0.015, label: `${symbolMath(m.symbol).slice(0, -1)} =$`, units: [...new Set([m.einheit, y.einheit, erg.einheit, x.einheit])] } } as Content],
          hint: `Die ${m.name} ist die Fläche durch die Breite: ${symbolMath(m.symbol)} gleich ${sY} durch ${symbolMath(x.symbol)}.`,
          explanation: `${groesseMath(zl(gesamt), erg.einheit)} geteilt durch ${groesseMath(zl(breiteGes), x.einheit)} ergibt ${groesseMath(zl(mittel), m.einheit, m.symbol)}.`,
        });
      }
    }
  } else {
    // Steigung je Abschnitt in der Einheit des Ergebnisses
    const faktor = quotientFaktor(y.einheit, x.einheit, erg.einheit, wo);
    const dx = (i: number) => sauber(knoten[i + 1]![0] - knoten[i]![0]);
    const dy = (i: number) => sauber(knoten[i + 1]![1] - knoten[i]![1]);
    teile = Array.from({ length: n }, (_, i) => sauber((dy(i) / dx(i)) * faktor));
    const dreiecke = (labels: (i: number) => { dxL: string | NumberGap; dyL: string | NumberGap }) =>
      koord({ slopes: knoten.slice(0, -1).map((a, i) => { const l = labels(i); return { at: a, dx: dx(i), dy: dy(i), dxLabel: l.dxL, dyLabel: l.dyL }; }) });
    const dTxt = (i: number) => `Δ${achsenZeichen(x.symbol)} = ${zl(dx(i))} ${achsenEinheit(x.einheit)}`;
    const dyTxt = (i: number) => `Δ${achsenZeichen(y.symbol)} = ${zl(dy(i))} ${achsenEinheit(y.einheit)}`;
    const gapDy = (i: number): NumberGap => ({ gap: "number", answer: dy(i), decimal: true, signed: true, tolerance: sauber(y.schritt * 0.51), ...mitEinheit(y.einheit) });
    const gapDx = (i: number): NumberGap => ({ gap: "number", answer: dx(i), decimal: true, tolerance: sauber(x.schritt * 0.51), ...mitEinheit(x.einheit) });
    const bruch = `$${symbolLatexOf(erg.symbol)} = \\frac{\\Delta ${symbolLatexOf(y.symbol)}}{\\Delta ${symbolLatexOf(x.symbol)}}$`;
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
        content: [stufe === 1 ? dreiecke(() => ({ dxL: dTxt(0), dyL: dyTxt(0) })) : koord({}), { t: "groesse", draw: { gap: "groesse", answer: teile[i]!, unit: erg.einheit, unitMode: "any", relTolerance: 0.03, label: `${symbolMath(erg.symbol).slice(0, -1)}${n > 1 ? `_{${i + 1}}` : ""} =$`, units: leiste } } as Content],
        hint: "Teile den Unterschied nach oben durch den Unterschied nach rechts. Die Einheit entsteht aus beiden Einheiten.",
        explanation: `${bruch.slice(0, -1)} = \\frac{${zl(dy(i)).replace(",", "{,}")}\\,${einheitTex(y.einheit)}}{${zl(dx(i)).replace(",", "{,}")}\\,${einheitTex(x.einheit)}}$, also ${groesseMath(zl(teile[i]!), erg.einheit, erg.symbol)}.`,
      });
    }
  }

  const intro: Content[] = [{ t: "text", parts: [spec.aufgabe] }];
  return { intro, steps, knoten, teile, gesamt };
}

// ---------------------------------------------------------------------------
// kleine Helfer für Zeichen

const einheitMath = (u: string) => `$${einheitTex(u)}$`;
/** LaTeX eines Zeichens ohne Dollarzeichen */
const symbolLatexOf = (symbol: string) => symbolMath(symbol).slice(1, -1);
/** Einheit hinter einem Zahlenfeld nur, wenn sie ohne Schrägstrich lesbar ist; sonst steht sie als Bruch in der Anweisung */
const mitEinheit = (u: string): { unit?: string } => (u.includes("/") ? {} : { unit: u });
/** Zeichen mit Zählindex als LaTeX: A_1 */
const symbolSub = (symbol: string, i: number) => `${symbolLatexOf(symbol)}_{${i}}`;
