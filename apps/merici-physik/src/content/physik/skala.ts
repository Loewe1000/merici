// Messgeräte ablesen (Format „skala-ablesen“) für Generatoren der Physik. Aus Gerät und Stufe entstehen die Schritte:
//   Skalenteil bestimmen (ab Stufe 2)  groesse oder Zahlenlücke      Wert ablesen  groesse oder Zahlenlücke
// Das Gerät ist die Anzeige t: "skala" (ui/content/skala.tsx), die Eingabe steht darunter. Toleranz = halber Skalenteil (absTolerance der groesse
// bzw. tolerance der Zahlenlücke); ein Wert zwischen zwei Strichen darf deshalb mit jedem der beiden Nachbarstriche gelesen werden.
//
// Stufen:  1 Wert liegt genau auf einem Strich, nur ablesen.
//          2 Wert liegt (soweit sinnvoll) zwischen zwei Strichen; zuerst wird der Skalenteil bestimmt.
//          3 schwerer: zwei Messbereiche (Zeigerinstrument), negative Werte, Meniskus, Anfang und Ende beim Lineal.
// Geräte:  zeiger, thermometer, messzylinder, kraftmesser, lineal, messschieber (Nonius, nur erhöhtes Niveau), oszilloskop (Zeitbasis, Spannung je Kästchen).
import type { Content, Level, NumberGap, Rng, SkalaGeraet, Step } from "../types";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { groesseMath, symbolMath } from "./formelLatex";
import { zahlText } from "./ggfra";
import { deZahl, noniusLesen, periodendauer } from "./skalaGeo";

export type SkalaArt = SkalaGeraet["art"];

export interface SkalaSpec {
  art: SkalaArt;
  stufe: Level;
  /** Eingabe als Größe mit Einheit (Standard) oder als Zahl mit fester Einheit hinter dem Feld */
  eingabe?: "groesse" | "zahl";
}

export interface SkalaAufgabe {
  intro: Content[];
  steps: Step[];
  geraet: SkalaGeraet;
  /** gesuchter Messwert in der Einheit des Geräts (beim Oszilloskop die Periodendauer in der Einheit der Zeitbasis) */
  wert: number;
  /** alle gesuchten Zahlen der Schritte mit Toleranz, für den Selbsttest: [Lösung, absolute Toleranz] */
  gesucht: { wert: number; tol: number }[];
}

const clean = (v: number) => Number(v.toPrecision(10));
const between = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!;
/** Toleranz: halber Skalenteil (minimal größer, damit der Rand nicht an Rundung scheitert) */
const halb = (teil: number) => clean(teil * 0.5 * 1.001);
const zl = (v: number, stellen = 4) => zahlText(v, stellen).replace("-", "−");

// ---------------------------------------------------------------------------
// Eingabefelder

interface Frage {
  /** Zeichen der Größe ("U", "θ", "l") */
  symbol: string;
  /** Name der Größe im Satz ("Spannung") */
  name: string;
  einheit: string;
  units: string[];
  unitMode?: "any" | "exact";
  answer: number;
  tol: number;
  /** Nachkommastellen nicht nötig: Eingabe darf Komma haben */
  vorzeichen?: boolean;
}

function eingabe(art: "groesse" | "zahl", f: Frage): Content {
  const answer = clean(f.answer);
  if (art === "zahl") {
    const gap: NumberGap = { gap: "number", answer, decimal: true, ...(answer < 0 || f.vorzeichen ? { signed: true } : {}), tolerance: f.tol, unit: f.einheit };
    return { t: "text", parts: [`${f.name}: `, gap] } as Content;
  }
  return { t: "groesse", draw: { gap: "groesse", answer, unit: f.einheit, unitMode: f.unitMode ?? "any", absTolerance: f.tol, label: `${symbolMath(f.symbol).slice(0, -1)} =$`, units: f.units } } as Content;
}

// ---------------------------------------------------------------------------
// Geräte

interface Konfig {
  geraet: SkalaGeraet;
  caption?: string;
  /** Satz zur Lage (steht mit dem Gerät über allen Schritten) und die Anweisung des Ablese-Schritts */
  situation: string;
  anweisung: string;
  frage: Frage;
  /** Wert eines kleinen Skalenteils in der Einheit der Frage und Hinweis zum Zählen */
  teil: number;
  teilHinweis: string;
  hinweis: string;
  /** Ableseregel im Erklärtext */
  erklaerung: (wert: string) => string;
}

/** Stelle auf der Skala: k-ter Strich (k ganzzahlig) oder dazwischen (k + 0,5) */
const stelle = (rng: Rng, n: number, zwischen: boolean, lo = 3, hi = n - 3) => between(rng, lo, hi) + (zwischen ? 0.5 : 0);

function zeigerKonfig(stufe: Level, rng: Rng): Konfig {
  const spannung = rng() < 0.5;
  const einheit = spannung ? "V" : "A";
  const bereiche = stufe === 3
    ? (spannung ? [{ max: 3, teile: 30, zahlenJe: 10 }, { max: 15, teile: 30, zahlenJe: 10 }] : [{ max: 0.6, teile: 30, zahlenJe: 10 }, { max: 3, teile: 30, zahlenJe: 10 }])
    : stufe === 2
      ? [spannung ? { max: 10, teile: 50, zahlenJe: 5 } : { max: 1, teile: 20, zahlenJe: 4 }]
      : [spannung ? { max: 6, teile: 30, zahlenJe: 5 } : { max: 1, teile: 20, zahlenJe: 4 }];
  const bereich = stufe === 3 ? between(rng, 0, 1) : 0;
  const b = bereiche[bereich]!;
  const k = stelle(rng, b.teile, stufe >= 2);
  const teil = clean(b.max / b.teile);
  const wert = clean(k * teil);
  const zwei = bereiche.length > 1;
  const sym = spannung ? "U" : "I";
  const name = spannung ? "Spannung" : "Stromstärke";
  return {
    geraet: { art: "zeiger", einheit, bereiche, bereich, wert },
    caption: zwei ? `Eingestellt ist der Messbereich 0 bis ${deZahl(b.max)} ${einheit}.` : undefined,
    situation: `An einem ${spannung ? "Spannungs" : "Strom"}messgerät ${zwei ? `ist der Messbereich 0 bis ${deZahl(b.max)} ${einheit} eingestellt` : "zeigt der Zeiger einen Wert an"}.`,
    anweisung: `Lies die ${name} ab.`,
    frage: { symbol: sym, name, einheit, units: spannung ? ["V", "mV", "A", "W"] : ["A", "mA", "V", "W"], answer: wert, tol: halb(teil) },
    teil,
    teilHinweis: `Zähle die kleinen Skalenteile zwischen zwei Zahlen auf der Skala für den Messbereich bis ${deZahl(b.max)} ${einheit}. Teile den Unterschied der Zahlen durch diese Anzahl.${zwei ? " Lies nur die Skala ab, die zum eingestellten Messbereich gehört." : ""}`,
    hinweis: `Lies den Wert an der Skala ab, die zum eingestellten Messbereich gehört. Gehe vom letzten Strich mit Zahl bis zum Zeiger und zähle die Skalenteile.`,
    erklaerung: (w) => `Der Zeiger steht bei ${w}.`,
  };
}

function thermometerKonfig(stufe: Level, rng: Rng): Konfig {
  const [min, max, teil, zahlenJe, halbOk] = stufe === 1 ? [0, 40, 1, 10, false] : stufe === 2 ? [36, 41, 0.1, 10, false] : [-20, 40, 2, 5, true];
  const n = Math.round((max - min) / teil);
  let k = stelle(rng, n, halbOk && stufe === 3, 2, n - 2);
  let wert = clean(min + k * teil);
  if (wert === 0) { k += 1; wert = clean(min + k * teil); }
  return {
    geraet: { art: "thermometer", einheit: "°C", min, max, teil, zahlenJe, wert },
    situation: stufe === 2 ? "Ein Fieberthermometer zeigt die Körpertemperatur an." : stufe === 3 ? "Ein Außenthermometer zeigt die Lufttemperatur an." : "Ein Thermometer zeigt die Temperatur im Zimmer an.",
    anweisung: stufe === 3 ? "Lies die Temperatur ab. Sie kann auch unter null liegen." : "Lies die Temperatur ab.",
    frage: { symbol: "θ", name: "Temperatur", einheit: "°C", units: ["°C", "K", "J"], unitMode: "exact", answer: wert, tol: halb(teil), vorzeichen: stufe === 3 },
    teil,
    teilHinweis: "Zähle die kleinen Skalenteile zwischen zwei Zahlen. Teile den Unterschied der beiden Zahlen durch diese Anzahl.",
    hinweis: stufe === 3 ? "Achte auf das Vorzeichen: Über der Null stehen die Zahlen positiv, darunter negativ. Die Flüssigkeit steigt mit der Temperatur." : "Lies am oberen Rand der roten Flüssigkeit ab. Gehe vom nächsten Strich mit Zahl aus und zähle die Skalenteile.",
    erklaerung: (w) => `Die Flüssigkeit endet bei ${w}.`,
  };
}

function messzylinderKonfig(stufe: Level, rng: Rng): Konfig {
  const [max, teil, zahlenJe, halbOk] = stufe === 1 ? [100, 2, 5, false] : stufe === 2 ? [250, 5, 10, false] : [50, 1, 10, true];
  const n = Math.round(max / teil);
  const k = stelle(rng, n, halbOk, 3, n - 3);
  const wert = clean(k * teil);
  return {
    geraet: { art: "messzylinder", einheit: "ml", max, teil, zahlenJe, wert },
    situation: "Ein Messzylinder ist mit Wasser gefüllt.",
    anweisung: "Lies das Volumen des Wassers ab.",
    frage: { symbol: "V", name: "Volumen", einheit: "ml", units: ["ml", "cm³", "l", "g"], answer: wert, tol: halb(teil) },
    teil,
    teilHinweis: "Zähle die kleinen Skalenteile zwischen zwei Zahlen. Teile den Unterschied der beiden Zahlen durch diese Anzahl.",
    hinweis: "Lies auf Höhe der tiefsten Stelle der gebogenen Wasseroberfläche ab (Meniskus), nicht am Rand, wo das Wasser am Glas hochsteigt.",
    erklaerung: (w) => `Die tiefste Stelle der Wasseroberfläche liegt bei ${w}.`,
  };
}

function kraftmesserKonfig(stufe: Level, rng: Rng): Konfig {
  const [max, teil, zahlenJe, halbOk] = stufe === 1 ? [5, 0.2, 5, false] : stufe === 2 ? [2, 0.05, 4, false] : [4, 0.1, 10, true];
  const n = Math.round(max / teil);
  const k = stelle(rng, n, halbOk, 3, n - 3);
  const wert = clean(k * teil);
  return {
    geraet: { art: "kraftmesser", einheit: "N", max, teil, zahlenJe, wert },
    situation: "An einem Kraftmesser hängt ein Wägestück.",
    anweisung: "Lies die Kraft ab, mit der das Wägestück zieht.",
    frage: { symbol: "F", name: "Kraft", einheit: "N", units: ["N", "kg", "g", "m"], unitMode: "exact", answer: wert, tol: halb(teil) },
    teil,
    teilHinweis: "Zähle die kleinen Skalenteile zwischen zwei Zahlen. Teile den Unterschied der beiden Zahlen durch diese Anzahl.",
    hinweis: "Lies an der roten Marke ab. Je größer die Kraft, desto weiter wird die Feder gedehnt und desto weiter unten steht die Marke.",
    erklaerung: (w) => `Die rote Marke steht bei ${w}.`,
  };
}

function linealKonfig(stufe: Level, rng: Rng): Konfig {
  const max = 12;
  const von = stufe === 3 ? clean(between(rng, 12, 40) / 10) : 0;
  const bis = clean(von + between(rng, 25, 70) / 10 + (stufe === 2 ? 0.05 : 0));
  const laenge = clean(bis - von);
  return {
    geraet: { art: "lineal", max, von, bis },
    situation: stufe === 3 ? "Ein Gegenstand liegt an einem Lineal, aber nicht am Anfang der Skala." : "Ein Gegenstand liegt am Anfang eines Lineals.",
    anweisung: stufe === 3 ? "Bestimme die Länge des Gegenstands." : "Lies die Länge des Gegenstands ab.",
    frage: { symbol: "l", name: "Länge", einheit: "cm", units: ["cm", "mm", "m", "s"], answer: laenge, tol: halb(0.1) },
    teil: 0.1,
    teilHinweis: "Zähle die kleinen Striche zwischen zwei Zentimeterzahlen. Ein kleiner Strich ist ein Millimeter. Das sind 0,1 Zentimeter.",
    hinweis: stufe === 3 ? "Lies zuerst den Anfang und das Ende des Gegenstands ab. Die Länge ist der Unterschied: Ende minus Anfang." : "Lies am rechten Ende des Gegenstands ab. Gehe vom letzten Strich mit Zahl aus und zähle die Millimeter.",
    erklaerung: (w) => `Der Gegenstand ist ${w} lang.`,
  };
}

function messschieberKonfig(_stufe: Level, rng: Rng): Konfig {
  const wert = clean(between(rng, 80, 340) / 10);
  return {
    geraet: { art: "messschieber", max: 40, wert },
    situation: "Ein Gegenstand steckt zwischen den Backen eines Messschiebers.",
    anweisung: "Bestimme seine Dicke auf ein Zehntel Millimeter.",
    frage: { symbol: "d", name: "Dicke", einheit: "mm", units: ["mm", "cm", "m", "ml"], answer: wert, tol: halb(0.1) },
    teil: 0.1,
    teilHinweis: "",
    hinweis: "Lies zuerst auf der oberen Skala die ganzen Millimeter links vom Nullstrich des Schiebers ab. Suche dann den Strich des Schiebers, der genau auf einen Strich der oberen Skala trifft. Diese Nummer gibt die Zehntelmillimeter an.",
    erklaerung: (w) => `Die Dicke beträgt ${w}.`,
  };
}

const KONFIG: Record<Exclude<SkalaArt, "oszilloskop">, (stufe: Level, rng: Rng) => Konfig> = {
  zeiger: zeigerKonfig, thermometer: thermometerKonfig, messzylinder: messzylinderKonfig, kraftmesser: kraftmesserKonfig, lineal: linealKonfig, messschieber: messschieberKonfig,
};

// ---------------------------------------------------------------------------
// Oszilloskop

function oszilloskopAufgabe(stufe: Level, rng: Rng, art: "groesse" | "zahl"): SkalaAufgabe {
  const mikro = stufe === 3;
  const zeitZahl = pick(rng, mikro ? [10, 20, 50, 100] : [0.5, 1, 2, 5, 10]);
  const zeit = mikro ? zeitZahl / 1e6 : zeitZahl / 1e3;
  const zeitText = `${deZahl(zeitZahl)} ${mikro ? "µs" : "ms"}`;
  const spannung = pick(rng, mikro ? [0.5, 1, 2] : [0.5, 1, 2, 5]);
  const periode = pick(rng, stufe === 1 ? [2, 4, 5] : [2, 2.5, 4, 5]);
  const amplitude = stufe === 1 ? between(rng, 1, 3) : between(rng, 2, 7) / 2;
  const phase = stufe === 1 ? 0 : between(rng, 0, Math.round(periode * 2) - 1) / 2;
  const form = stufe === 3 ? pick(rng, ["sinus", "sinus", "dreieck", "rechteck"] as const) : "sinus";
  const geraet: SkalaGeraet = { art: "oszilloskop", zeit, spannung, zeitText, spannungText: `${deZahl(spannung)} V`, kurve: { form, amplitude, periode, phase } };
  const tEin = mikro ? "µs" : "ms";
  const fEin = mikro ? "kHz" : "Hz";
  const T = clean(periodendauer(geraet) * (mikro ? 1e6 : 1e3));
  const f = clean(1 / periodendauer(geraet) / (mikro ? 1e3 : 1));
  const U = clean(amplitude * spannung);
  // Ablesegenauigkeit: ein halber kleiner Strich (0,1 Kästchen)
  const tolT = clean(0.1 * zeit * (mikro ? 1e6 : 1e3) * 1.001);
  const relF = clean((tolT / (T - tolT)) * 1.001);
  const tolU = clean(0.1 * spannung * 1.001);
  const kurve = form === "sinus" ? "Die Kurve" : form === "dreieck" ? "Die Dreieckskurve" : "Die Rechteckkurve";
  const wertT = groesseMath(zl(T), tEin, "T");
  const gesucht: { wert: number; tol: number }[] = [];
  const steps: Step[] = [];

  const feld = (symbol: string, name: string, einheit: string, units: string[], answer: number, tol: number, rel?: number, keySymbol?: string): Content => {
    const bauen = (sym: string): Content => {
      if (rel === undefined) return eingabe(art, { symbol: sym, name, einheit, units, answer, tol });
      return art === "groesse"
        ? ({ t: "groesse", draw: { gap: "groesse", answer: clean(answer), unit: einheit, unitMode: "any", relTolerance: rel, label: `${symbolMath(sym).slice(0, -1)} =$`, units } } as Content)
        : ({ t: "text", parts: [`${name}: `, { gap: "number", answer: clean(answer), decimal: true, relTolerance: rel, unit: einheit } satisfies NumberGap] } as Content);
    };
    const node = bauen(symbol);
    // geändertes Formelzeichen (U_max → U_0): die frühere Fassung bleibt der Fingerabdruck
    return keySymbol !== undefined && keySymbol !== symbol ? keyLike(node, bauen(keySymbol)) : node;
  };

  if (stufe >= 2) {
    gesucht.push({ wert: periode, tol: 0.15 });
    steps.push({
      instruction: `${kurve} wiederholt sich. Wie viele Kästchen lang ist eine Periode? Miss von einer Stelle der Kurve bis zur nächsten gleichen Stelle, zum Beispiel von einem Hochpunkt zum nächsten.`,
      content: [{ t: "text", parts: ["Eine Periode: ", { gap: "number", answer: periode, decimal: true, tolerance: 0.15, unit: "Kästchen" } satisfies NumberGap] }],
      hint: "Suche zwei Stellen, an denen die Kurve gleich aussieht, zum Beispiel zwei Hochpunkte. Zähle die Kästchen dazwischen. Ein kleiner Strich ist 0,2 Kästchen.",
      explanation: `Das Raster hat 10 Kästchen nach rechts und 8 nach oben, jedes Kästchen ist in fünf kleine Striche geteilt. Eine Periode ist ${zl(periode)} Kästchen lang.`,
    });
  }
  gesucht.push({ wert: T, tol: tolT });
  steps.push({
    instruction: stufe === 1
      ? "Lies ab, wie lang eine Periode der Kurve ist, und rechne mit der Zeitbasis unter dem Schirm. Gib die Periodendauer $T$ an."
      : "Rechne die Länge einer Periode mit der Zeitbasis in die Periodendauer $T$ um.",
    content: [feld("T", "Periodendauer", tEin, mikro ? ["µs", "ms", "kHz", "V"] : ["ms", "s", "Hz", "V"], T, tolT)],
    hint: "Die Periodendauer ist die Zeit für eine Periode. Multipliziere die Zahl der Kästchen mit der Zeit je Kästchen.",
    explanation: `${zl(periode)} Kästchen mal ${zeitText} je Kästchen ergibt ${wertT}.`,
  });
  if (stufe >= 2) {
    gesucht.push({ wert: f, tol: relF * f });
    steps.push({
      instruction: "Berechne die Frequenz $f$ der Spannung aus der Periodendauer.",
      content: [feld("f", "Frequenz", fEin, mikro ? ["kHz", "Hz", "µs", "V"] : ["Hz", "kHz", "ms", "V"], f, 0, relF)],
      hint: `Die Frequenz ist der Kehrwert der Periodendauer: $f = \\frac{1}{T}$. Rechne mit ${wertT}.`,
      explanation: `$f = \\frac{1}{T}$, also ${groesseMath(zl(f), fEin, "f")}.`,
    });
  }
  gesucht.push({ wert: U, tol: tolU });
  steps.push({
    instruction: "Lies den Scheitelwert der Spannung ab: den größten Wert der Kurve, gemessen von der mittleren waagerechten Linie aus. Zähle die Kästchen nach oben und rechne mit der Spannung je Kästchen.",
    content: [feld("U_0", "Scheitelwert", "V", ["V", "mV", "A", "Hz"], U, tolU, undefined, "U_max")],
    hint: "Zähle die Kästchen von der Mitte bis zum Hochpunkt der Kurve. Multipliziere mit der Spannung je Kästchen.",
    explanation: `${zl(amplitude)} Kästchen mal ${deZahl(spannung)} V je Kästchen ergibt ${groesseMath(zl(U), "V", "U_0")}.`,
  });
  if (stufe === 3) {
    gesucht.push({ wert: clean(2 * U), tol: clean(2 * tolU) });
    steps.push({
      instruction: "Bestimme auch die Spannung zwischen dem tiefsten und dem höchsten Punkt der Kurve, die Spitze-Spitze-Spannung $U_{ss}$.",
      content: [feld("U_ss", "Spitze-Spitze-Spannung", "V", ["V", "mV", "A", "Hz"], 2 * U, clean(2 * tolU))],
      hint: "Die Kurve liegt symmetrisch zur mittleren Linie. Die Spitze-Spitze-Spannung ist doppelt so groß wie der Scheitelwert.",
      explanation: `$U_{ss} = 2 \\cdot U_{0}$, also ${groesseMath(zl(2 * U), "V", "U_ss")}.`,
    });
  }
  const intro: Content[] = [{ t: "text", parts: ["Auf dem Schirm eines Oszilloskops siehst du eine Wechselspannung. Die Einstellungen stehen unter dem Schirm."] }, { t: "skala", geraet }];
  return { intro, steps, geraet, wert: T, gesucht };
}

// ---------------------------------------------------------------------------
// Aufgabe

export function skalaAblesen(spec: SkalaSpec, rng: Rng): SkalaAufgabe {
  const art = spec.eingabe ?? "groesse";
  if (spec.art === "oszilloskop") return oszilloskopAufgabe(spec.stufe, rng, art);
  const k = KONFIG[spec.art](spec.stufe, rng);
  const f = k.frage;
  const gesucht: { wert: number; tol: number }[] = [];
  const steps: Step[] = [];
  const geraet: Content = { t: "skala", geraet: k.geraet, ...(k.caption ? { caption: k.caption } : {}) };
  const wertText = groesseMath(zl(f.answer), f.einheit);
  /** Das Gerät steht mit dem Satz zur Lage über allen Schritten */
  const intro: Content[] = [{ t: "text", parts: [k.situation] }, geraet];

  if (spec.art === "messschieber") {
    const { ganz, strich } = noniusLesen(f.answer);
    gesucht.push({ wert: ganz, tol: 0.001 }, { wert: strich, tol: 0.001 }, { wert: f.answer, tol: f.tol });
    steps.push({
      instruction: "Wie viele ganze Millimeter stehen links vom Nullstrich des Schiebers? Lies auf der oberen Skala ab.",
      content: [{ t: "text", parts: ["Ganze Millimeter: ", { gap: "number", answer: ganz, unit: "mm", tolerance: 0 } satisfies NumberGap] }],
      hint: "Die Zahlen an der oberen Skala sind Zentimeter. Zwischen zwei Zahlen liegen zehn Millimeter-Striche.",
      explanation: `Links vom Nullstrich des Schiebers liegen ${ganz} mm.`,
    }, {
      instruction: "Welcher Strich des Schiebers trifft genau auf einen Strich der oberen Skala? Gib die Nummer des Striches an (0 bis 10).",
      content: [{ t: "text", parts: ["Strich Nummer: ", { gap: "number", answer: strich, tolerance: 0 } satisfies NumberGap] }],
      hint: "Der Nullstrich zählt als Nummer 0. Suche den Strich, der mit einem Strich darüber eine gerade Linie bildet.",
      explanation: `Der Strich Nummer ${strich} trifft auf einen Strich der oberen Skala. Das sind ${strich} Zehntelmillimeter.`,
    }, {
      instruction: k.anweisung + " Setze beide Ablesungen zusammen.",
      content: [eingabe(art, f)],
      hint: "Ganze Millimeter plus Zehntelmillimeter: Aus 12 mm und Strich 4 wird 12,4 mm.",
      explanation: `${ganz} mm plus ${strich} Zehntelmillimeter ergibt ${wertText}.`,
    });
    return { intro, steps, geraet: k.geraet, wert: f.answer, gesucht };
  }

  if (spec.stufe >= 2) {
    const lineal = spec.art === "lineal";
    const einheitTeil = lineal ? "mm" : f.einheit;
    const teilWert = lineal ? 1 : k.teil;
    const units = lineal ? ["mm", "cm", "m", "s"] : f.units;
    gesucht.push({ wert: teilWert, tol: teilWert * 0.011 });
    // relative Toleranz 1 %: das Feld hat keine feste Abweichung, ein Skalenteil ist eine genaue Zahl
    const gap = art === "groesse"
      ? { t: "groesse", draw: { gap: "groesse", answer: clean(teilWert), unit: einheitTeil, unitMode: lineal ? "any" : f.unitMode ?? "any", relTolerance: 0.011, label: "$1\\,\\mathrm{Teil} =$", units } } as Content
      : { t: "text", parts: ["Ein Skalenteil: ", { gap: "number", answer: clean(teilWert), decimal: true, relTolerance: 0.011, unit: einheitTeil } satisfies NumberGap] } as Content;
    steps.push({
      instruction: "Wie groß ist ein kleines Skalenteil, also der Abstand zwischen zwei benachbarten kleinen Strichen?",
      content: [gap],
      hint: k.teilHinweis,
      explanation: `Ein kleines Skalenteil ist ${groesseMath(zl(teilWert), einheitTeil)}. Die Ablesegenauigkeit ist ein halbes Skalenteil.`,
    });
  }

  if (spec.art === "lineal" && spec.stufe === 3) {
    const g = k.geraet as Extract<SkalaGeraet, { art: "lineal" }>;
    gesucht.push({ wert: g.von, tol: halb(0.1) }, { wert: g.bis, tol: halb(0.1) }, { wert: f.answer, tol: f.tol });
    steps.push({
      instruction: "Lies ab, wo der Gegenstand links beginnt.",
      content: [eingabe(art, { ...f, symbol: "l", name: "Anfang", answer: g.von })],
      hint: "Der Anfang des Gegenstands liegt nicht bei 0. Lies seinen linken Rand an der Skala ab.",
      explanation: `Der Gegenstand beginnt bei ${groesseMath(zl(g.von), "cm")}.`,
    }, {
      instruction: "Lies ab, wo der Gegenstand rechts endet.",
      content: [eingabe(art, { ...f, symbol: "l", name: "Ende", answer: g.bis })],
      hint: "Lies den rechten Rand des Gegenstands an der Skala ab.",
      explanation: `Der Gegenstand endet bei ${groesseMath(zl(g.bis), "cm")}.`,
    }, {
      instruction: "Berechne die Länge des Gegenstands.",
      content: [eingabe(art, f)],
      hint: "Länge gleich Ende minus Anfang.",
      explanation: `${groesseMath(zl(g.bis), "cm")} minus ${groesseMath(zl(g.von), "cm")} ergibt ${wertText}.`,
    });
  } else {
    gesucht.push({ wert: f.answer, tol: f.tol });
    steps.push({
      instruction: k.anweisung,
      content: [eingabe(art, f)],
      hint: k.hinweis,
      explanation: `${k.erklaerung(wertText)} Die Ablesegenauigkeit ist ein halbes Skalenteil.`,
    });
  }
  return { intro, steps, geraet: k.geraet, wert: f.answer, gesucht };
}
