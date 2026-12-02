// Rechen-Formate der Physik, schlank aus vorhandenen Lückenarten gebaut:
//   einheit-umrechnen   groesse (unitMode exact), Umrechnungskette als Tipp          zehnerpotenz-vorsatz  match / number / groesse / sort
//   einheiten-check     choice (Dimensionsprobe über si.ts)                          schaetzen             choice bzw. number mit Bereich (Faktor)
//   messunsicherheit    number, choice, match
// Zahlen rechnet immer die Funktion (si.ts), nie der Aufruf; stimmt eine Angabe des Aufrufs nicht (Kette, Dimension), wirft sie.
import { convert, dimName, parseQuantity, parseUnit, relDiff, sameDim, type Dim } from "@schule/luecken/src/content/si";
import type { Content, Level, NumberGap, Rng } from "../types";
import { einheitTex, gleichungMath } from "./formelLatex";
import { type Aufgabe, intro, ordnen, punktZahl, rund, step, symbolMath, tabelle, uMath, wahl, zahlGap, zahlText, zg, zuordnen } from "./formatkit";

// ---------------------------------------------------------------------------
// einheit-umrechnen

export interface UmrechnenSpec {
  stufe: Level;
  wert: number; von: string; nach: string;
  /** Formelzeichen und Name der Größe, wenn der Text sie nennt ("v", "Geschwindigkeit") */
  symbol?: string;
  /** Umrechnungskette als Tipp: jeder Bruch ist physikalisch 1 ("1000 m" über "1 km"); das Produkt mit der Maßzahl muss das Ergebnis geben */
  kette?: { zaehler: string; nenner: string }[];
  /** zusätzliche Einheiten in der Leiste (typische falsche) */
  units?: string[];
}

/** Ergebnis der Umrechnung (auf 10 gültige Ziffern) */
export function umrechnenErgebnis(spec: Pick<UmrechnenSpec, "wert" | "von" | "nach">): number {
  const e = convert(spec.wert, spec.von, spec.nach);
  if (e === null) throw new Error(`einheit-umrechnen: ${spec.von} und ${spec.nach} haben nicht dieselbe Dimension`);
  return rund(e, 10);
}

/** Tipp aus der Umrechnungskette: „1 min sind 60 s“, „1 km sind 1000 m“; null ohne Kette */
function ketteTipp(kette: { zaehler: string; nenner: string }[] | undefined): string | null {
  if (!kette?.length) return null;
  const saetze = kette.flatMap((f) => {
    const z = parseQuantity(f.zaehler), n = parseQuantity(f.nenner);
    if (!z || !n) return [];
    if (Math.abs(z.value - 1) < 1e-9) return [`1 ${z.unitText} sind ${zahlText(n.value)} ${n.unitText}`];
    if (Math.abs(n.value - 1) < 1e-9) return [`1 ${n.unitText} sind ${zahlText(z.value)} ${z.unitText}`];
    return [`${zahlText(z.value)} ${z.unitText} sind ${zahlText(n.value)} ${n.unitText}`];
  });
  return saetze.length ? `${saetze.join(". ")}.` : null;
}

/** Kette als Formel: 72 km/h · (1000 m)/(1 km) · (1 h)/(3600 s) = 20 m/s; wirft, wenn ein Bruch nicht 1 ist oder das Produkt nicht stimmt */
/** Mikro als dasselbe Zeichen µ (U+00B5) wie auf den Einheitenknöpfen, nicht als griechisches My mit Leerraum */
export const mikro = (latex: string): string => latex.replace(/\\mu\s*([A-Za-z]+)/g, "\\text{µ$1}");
/** einfache Einheit (mA, µA, kW): als Klartext statt als Formel, dann bleibt sie in fetten Fragen fett und µ steht ohne Leerraum */
// einbuchstabige Einheiten (A, W, J) nicht als Klartext: Die Formelerkennung setzt sie sonst kursiv wie ein Formelzeichen
const einfach = (u: string): boolean => u.length > 1 && /^[A-Za-zµΩ°]+$/.test(u);
const einheitKlar = (u: string): string => (einfach(u) || /^[A-Za-zΩ]$/.test(u) ? u : mikro(uMath(u)));
/** Leerzeichen + Einheit: bei einem Buchstaben (A) geschützt, sonst setzt die Formelerkennung ihn kursiv */
const vorEinheit = (u: string): string => (/^[A-Za-zΩ]$/.test(u) ? "\u00A0" : " ") + einheitKlar(u);

export function umrechnenKette(spec: UmrechnenSpec): string {
  const ergebnis = umrechnenErgebnis(spec);
  const q = (text: string) => {
    const x = parseQuantity(text);
    if (!x) throw new Error(`einheit-umrechnen: „${text}“ nicht lesbar`);
    return x;
  };
  const tex = (x: { value: number; unitText: string }) => `${zahlText(x.value).replace(",", "{,}")}\\,${einheitTex(x.unitText)}`;
  let produkt = spec.wert;
  const faktoren = (spec.kette ?? []).map((f) => {
    const z = q(f.zaehler), n = q(f.nenner);
    if (relDiff(z.si, n.si) > 1e-9) throw new Error(`einheit-umrechnen: ${f.zaehler} und ${f.nenner} sind nicht gleich`);
    produkt *= z.value / n.value;
    return `\\frac{${tex(z)}}{${tex(n)}}`;
  });
  if (relDiff(produkt, ergebnis) > 1e-9) throw new Error(`einheit-umrechnen: Kette gibt ${produkt}, Ergebnis ${ergebnis}`);
  return mikro(`$${zahlText(spec.wert).replace(",", "{,}")}\\,${einheitTex(spec.von)}\\cdot ${faktoren.join("\\cdot ")} = ${zahlText(ergebnis).replace(",", "{,}")}\\,${einheitTex(spec.nach)}$`);
}

export function einheitUmrechnen(spec: UmrechnenSpec, rng: Rng): Aufgabe {
  const ergebnis = umrechnenErgebnis(spec);
  const { wert, von, nach, symbol, stufe } = spec;
  const kette = spec.kette?.length ? umrechnenKette(spec) : null;
  const tippKette = ketteTipp(spec.kette);
  const units = [...new Set([nach, von, ...(spec.units ?? [])])];
  const steps = [];
  const faktor = ergebnis / wert;
  // Einheiten mit Bruchstrich (km/h): Tipp mit Zähler und Nenner; sonst der Faktor zwischen den beiden Einheiten im Lösungsweg
  const zusammengesetzt = von.includes("/") || nach.includes("/");
  const jeEins = Number((faktor).toPrecision(10));
  const faktorSatz = jeEins >= 1 ? `1 ${von} sind ${zahlText(jeEins)} ${nach}.` : `1 ${nach} sind ${zahlText(Number((1 / jeEins).toPrecision(10)))} ${von}.`;
  if (stufe === 3 && Math.abs(faktor - 1) > 1e-12) {
    const g = rund(Math.max(faktor, 1 / faktor), 6);
    const mal = faktor >= 1;
    const op = (maldiv: boolean, z: number) => `Die Zahl wird ${maldiv ? "mit" : "durch"} ${zahlText(z)} ${maldiv ? "multipliziert" : "geteilt"}.`;
    // keyInstruction: Fingerabdruck bleibt (nur der Wortlaut ist verständlicher)
    steps.push(Object.assign(step(
      `Was passiert mit der Zahl vor der Einheit, wenn du von${vorEinheit(von)} in${vorEinheit(nach)} umrechnest?`,
      [wahl(rng, op(mal, g), [
        { text: op(!mal, g), grund: "Das ist die umgekehrte Richtung. Bei einer größeren Einheit wird die Zahl kleiner." },
        op(mal, rund(g * 10, 6)), op(!mal, rund(g * 10, 6)),
      ])],
      "Je kleiner die Einheit, desto größer die Zahl.",
      `Aus${vorEinheit(von)} wird${vorEinheit(nach)}: ${op(mal, g)}`,
    ), { keyInstruction: `Wie verändert sich die Maßzahl, wenn du von ${uMath(von)} in ${uMath(nach)} umrechnest?` }));
  }
  steps.push(step(
    `Rechne ${einfach(von) ? `${zahlText(wert)}\u00A0${von}` : mikro(zg(wert, von, symbol))} in${vorEinheit(nach)} um.`,
    [{ t: "groesse", draw: { gap: "groesse", answer: ergebnis, unit: nach, unitMode: "exact", ...(symbol ? { label: `${symbolMath(symbol).slice(0, -1)} =$` } : {}), units } }],
    stufe === 1 || !zusammengesetzt ? "Je kleiner die Einheit, desto größer die Zahl." : tippKette ?? "Rechne in Schritten: Erst die Einheit im Zähler, dann die im Nenner.",
    kette ?? `${faktorSatz}\n${zg(wert, von, symbol)} = ${zg(ergebnis, nach)}`,
    kette ? { hintShow: [{ t: "text", parts: ["Mit Umrechnungsfaktoren, die gleich 1 sind (Zähler und Nenner sind dieselbe Größe):"] }, { t: "text", parts: [kette.replace(/\s*=\s*[^=]*\$$/, "$")] }] } : {},
  ));
  return { intro: [], steps };
}

// ---------------------------------------------------------------------------
// zehnerpotenz-vorsatz

const VORSATZ: Record<string, { name: string; exp: number }> = {
  p: { name: "Piko", exp: -12 }, n: { name: "Nano", exp: -9 }, "µ": { name: "Mikro", exp: -6 }, m: { name: "Milli", exp: -3 }, c: { name: "Zenti", exp: -2 },
  k: { name: "Kilo", exp: 3 }, M: { name: "Mega", exp: 6 }, G: { name: "Giga", exp: 9 }, T: { name: "Tera", exp: 12 },
};
const potenz = (e: number) => `$10^{${e}}$`;

export type VorsatzSpec =
  /** Vorsätze den Zehnerpotenzen zuordnen */
  | { art: "vorsaetze"; vorsaetze: string[] }
  /** Schreibweise wechseln: wert einheit = m · 10^e einheit = Zahl Vorsatz+einheit (Grundeinheit ohne Vorsatz, z. B. "A") */
  | { art: "schreibweise"; wert: number; einheit: string; vorsatz: string }
  /** Größenordnungen vergleichen: aufsteigend ordnen */
  | { art: "vergleich"; werte: { wert: number; einheit: string }[] };

export function zehnerpotenzVorsatz(spec: VorsatzSpec, rng: Rng): Aufgabe {
  if (spec.art === "vorsaetze") {
    const paare = spec.vorsaetze.map((v) => {
      const x = VORSATZ[v];
      if (!x) throw new Error(`zehnerpotenz-vorsatz: Vorsatz ${v} unbekannt`);
      return { links: `${x.name} ($\\mathsf{${v === "µ" ? "\\mu" : v}}$)`, rechts: potenz(x.exp) };
    });
    return { intro: [], steps: [step(
      "Ordne jedem Vorsatz die Zehnerpotenz zu.",
      [zuordnen(rng, paare)],
      "Kilo bedeutet tausend. Milli ist der tausendste Teil. Mikro ist noch einmal 1000-mal kleiner.",
      spec.vorsaetze.map((v) => `${VORSATZ[v]!.name} ${v}: ${potenz(VORSATZ[v]!.exp)}`).join(", "),
    )] };
  }
  if (spec.art === "vergleich") {
    const mitSi = spec.werte.map((w) => {
      const u = parseUnit(w.einheit);
      if (!u) throw new Error(`zehnerpotenz-vorsatz: Einheit ${w.einheit} unbekannt`);
      return { ...w, si: w.wert * u.f };
    });
    const geordnet = [...mitSi].sort((a, b) => a.si - b.si);
    if (geordnet.some((w, i) => i > 0 && relDiff(w.si, geordnet[i - 1].si) < 1e-9)) throw new Error("zehnerpotenz-vorsatz: zwei Werte sind gleich");
    return { intro: [], steps: [step(
      "Ordne die Größen von der kleinsten zur größten.",
      [ordnen(rng, geordnet.map((w) => zg(w.wert, w.einheit)), "von klein nach groß")],
      "Rechne alle Größen in dieselbe Einheit um, dann vergleichst du nur Zahlen.",
      geordnet.map((w) => zg(w.wert, w.einheit)).join(" < "),
    )] };
  }
  const x = VORSATZ[spec.vorsatz];
  if (!x) throw new Error(`zehnerpotenz-vorsatz: Vorsatz ${spec.vorsatz} unbekannt`);
  const mitVorsatz = spec.vorsatz + spec.einheit;
  const e = Math.floor(Math.log10(Math.abs(spec.wert)) + 1e-12);
  const mant = rund(spec.wert / 10 ** e, 6);
  const klein = rund(spec.wert / 10 ** x.exp, 6);
  return { intro: [], steps: [
    step(
      `Schreibe ${zg(spec.wert, spec.einheit)} mit einer Zehnerpotenz: Die Zahl vor der Zehnerpotenz liegt zwischen 1 und 10.`,
      [{ t: "text", parts: [`${zahlText(spec.wert)} `, uMath(spec.einheit), " = ", zahlGap(mant), " · ", { pow: { base: 10, exp: zahlGap(e, { signed: true }) } }, " ", uMath(spec.einheit)] }],
      "Wie oft musst du das Komma verschieben, bis genau eine Ziffer ungleich null vor dem Komma steht? Nach rechts ergibt eine negative Hochzahl.",
      `${zahlText(spec.wert)} = ${zahlText(mant)} · 10^${e}`,
    ),
    step(
      `Gib die Größe mit dem Vorsatz ${x.name} (${spec.vorsatz}) an.`,
      [{ t: "groesse", draw: { gap: "groesse", answer: klein, unit: mitVorsatz, unitMode: "exact", units: [mitVorsatz, spec.einheit, ...Object.keys(VORSATZ).filter((v) => v !== spec.vorsatz).slice(0, 3).map((v) => v + spec.einheit)] } }],
      `${x.name} bedeutet ${potenz(x.exp)}. Die Zahl wird entsprechend ${x.exp < 0 ? "größer" : "kleiner"}.`,
      zg(klein, mitVorsatz),
    ),
  ] };
}

// ---------------------------------------------------------------------------
// einheiten-check

export type EinheitenCheckSpec =
  /** Welche Formel kann stimmen? Kandidaten mit der Einheit, die beim Einsetzen der Einheiten herauskommt; tipp = eigene Rückmeldung */
  | { art: "formel"; frage: string; gesucht: string; kandidaten: { gleichung: string; symbole?: string[]; einheit: string; tipp?: string }[] }
  /** Ergänze die Einheit: ausdruck (z. B. "N·m") ergibt ergebnis (z. B. "J"); falsche mit anderer Dimension, als Text oder mit eigenem Tipp */
  | { art: "einheit"; frage: string; ausdruck: string; ergebnis: string; falsche: (string | { einheit: string; tipp: string })[] };

/** Name der Größe zu einer Dimension („Kraft“) oder null */
const groessenName = (d: Dim): string | null => dimName(d);

export function einheitenCheck(spec: EinheitenCheckSpec, rng: Rng): Aufgabe {
  if (spec.art === "formel") {
    const ziel = parseUnit(spec.gesucht);
    if (!ziel) throw new Error(`einheiten-check: Einheit ${spec.gesucht} unbekannt`);
    const zielName = groessenName(ziel.d);
    const alle = spec.kandidaten.map((k) => {
      const u = parseUnit(k.einheit);
      if (!u) throw new Error(`einheiten-check: Einheit ${k.einheit} unbekannt`);
      return { ...k, ok: sameDim(u.d, ziel.d), u };
    });
    const richtige = alle.filter((k) => k.ok);
    if (richtige.length !== 1) throw new Error(`einheiten-check: ${richtige.length} passende Formeln, nötig genau eine`);
    const gl = (k: { gleichung: string; symbole?: string[] }) => gleichungMath(k.gleichung, k.symbole ?? []);
    const grund = (k: typeof alle[number]) => {
      if (k.tipp) return k.tipp;
      const name = groessenName(k.u.d);
      return `Hier kommt ${uMath(k.einheit)} heraus${name ? `, die Einheit für ${name}` : ""}. Gesucht ist ${uMath(spec.gesucht)}${zielName ? ` (${zielName})` : ""}.`;
    };
    return { intro: [], steps: [step(
      spec.frage,
      [wahl(rng, gl(richtige[0]), alle.filter((k) => !k.ok).map((k) => ({ text: gl(k), grund: grund(k) })))],
      "Setze für jede Größe ihre Einheit ein und rechne mit den Einheiten wie mit Zahlen. Es muss die gesuchte Einheit herauskommen.",
      `Richtig ist ${gl(richtige[0])}: Die Einheiten ergeben ${uMath(richtige[0].einheit)}.`,
    )] };
  }
  const ausdruck = parseUnit(spec.ausdruck), ergebnis = parseUnit(spec.ergebnis);
  if (!ausdruck || !ergebnis) throw new Error("einheiten-check: Einheit unbekannt");
  if (!sameDim(ausdruck.d, ergebnis.d)) throw new Error(`einheiten-check: ${spec.ausdruck} ist nicht ${spec.ergebnis}`);
  const falsche = spec.falsche.map((f) => (typeof f === "string" ? { einheit: f } : f));
  for (const f of falsche) { const u = parseUnit(f.einheit); if (!u || sameDim(u.d, ergebnis.d)) throw new Error(`einheiten-check: ${f.einheit} ist unbekannt oder gleichwertig`); }
  const name = groessenName(ergebnis.d);
  const grund = (f: { einheit: string; tipp?: string }) => {
    if (f.tipp) return f.tipp;
    const u = parseUnit(f.einheit)!;
    const falschName = groessenName(u.d);
    return `${uMath(f.einheit)}${falschName ? ` ist die Einheit für ${falschName}` : " gehört zu einer anderen Größe"}. Beim Ausrechnen von ${uMath(spec.ausdruck)} kommt ${uMath(spec.ergebnis)}${name ? ` (${name})` : ""} heraus.`;
  };
  return { intro: [], steps: [step(
    spec.frage,
    [wahl(rng, uMath(spec.ergebnis), falsche.map((f) => ({ text: uMath(f.einheit), grund: grund(f) })))],
    "Schreibe die Einheit als Bruch und kürze, was oben und unten gleich ist. Du kannst auch Einheiten einsetzen, die du kennst: 1 N = 1 kg·m/s².",
    `${uMath(spec.ausdruck)} ergibt ${uMath(spec.ergebnis)}${name ? ` (${name})` : ""}.`,
  )] };
}

// ---------------------------------------------------------------------------
// schaetzen

export interface SchaetzenSpec {
  stufe: Level;
  /** Frage ("Wie schwer ist ...?") */
  frage: string;
  /** realistischer Wert und Einheit */
  wert: number; einheit: string;
  /** erlaubter Faktor nach oben und unten (Standard 3) */
  faktor?: number;
  /** Bezugsgrößen als Hilfe (Stufe 2) */
  bezug?: { name: string; wert: number; einheit: string }[];
  /** realer Vergleich für die Rückmeldung */
  vergleich: string;
}

export function schaetzen(spec: SchaetzenSpec, rng: Rng): Aufgabe {
  const f = spec.faktor ?? 3;
  const lo = rund(spec.wert / f, 3), hi = rund(spec.wert * f, 3);
  const bereich = `Alles von ${zg(lo, spec.einheit, undefined, 2)} bis ${zg(hi, spec.einheit, undefined, 2)} gilt als gute Schätzung.`;
  const hilfe: Content[] = spec.stufe === 2 && spec.bezug?.length
    ? [tabelle(["Zum Vergleich", "Größe"], spec.bezug.map((b) => [[b.name], [zg(b.wert, b.einheit)]]), true)]
    : [];
  if (spec.stufe === 1) {
    // Größenordnung: nächste Zehnerpotenz auf der logarithmischen Skala
    const k = Math.round(Math.log10(spec.wert));
    const opt = (e: number) => `$10^{${e}}\\,${einheitTex(spec.einheit)}$`;
    // Rückmeldung ohne den Richtwert (der stünde in spec.vergleich): Vergleich mit einem bekannten Wert
    const b = spec.bezug?.[0];
    const vergleiche = b ? `Zum Vergleich: ${b.name} etwa ${zg(b.wert, b.einheit)}.` : "Vergleiche mit etwas, das du gut kennst.";
    const falsche = [k - 2, k - 1, k + 1, k + 2].map((e) => ({ text: opt(e), grund: `Das ist ${e > k ? "viel zu groß" : "viel zu klein"}. ${vergleiche}` }));
    return { intro: intro(spec.frage), steps: [step(
      "Welche Größenordnung passt?",
      [wahl(rng, opt(k), falsche)],
      "Die Größenordnung ist die nächste Zehnerpotenz. Vergleiche mit etwas, das du gut kennst.",
      `${spec.vergleich} Die Größenordnung ist ${opt(k)}.`,
    )] };
  }
  const gap: NumberGap = zahlGap(spec.wert, { decimal: true, unit: spec.einheit, accept: `${punktZahl(lo)} <= x <= ${punktZahl(hi)}`, width: 6 });
  return { intro: intro(spec.frage), steps: [step(
    `Schätze in ${uMath(spec.einheit)}. Eine Schätzung bis zum Faktor ${f} nach oben oder unten ist gut.`,
    [...hilfe, { t: "text", parts: ["Meine Schätzung: ", gap] }],
    "Vergleiche mit etwas, dessen Wert du kennst: Ist die Sache größer oder kleiner, und ungefähr wie viel?",
    `${spec.vergleich} ${bereich}`,
  )] };
}

// ---------------------------------------------------------------------------
// messunsicherheit

export interface MessunsicherheitSpec {
  stufe: Level;
  /** Text der Aufgabe (Versuch, Größe) */
  aufgabe: string;
  symbol: string; name: string; einheit: string;
  /** Wiederholungsmessungen */
  werte: number[];
  /** Abstand zweier Teilstriche der Skala (Ablesegenauigkeit = die Hälfte); fehlt: Schritt entfällt */
  skalenteil?: number;
  /** Literaturwert für die relative Abweichung */
  literatur?: number;
  /** Fehlerquellen, zu ordnen */
  quellen?: { text: string; art: "systematisch" | "zufällig" }[];
}

/** kaufmännisch auf n gültige Ziffern runden; Fließkomma-Reste (0,074999…) gelten als 0,075 */
function aufZiffern(x: number, n: number): number {
  if (x === 0) return 0;
  const stelle = Math.floor(Math.log10(Math.abs(x)) + 1e-12);
  const faktor = 10 ** (n - 1 - stelle);
  return Number((Math.round(Number((x * faktor).toPrecision(12))) / faktor).toPrecision(12));
}

/** kaufmännisch auf dez Nachkommastellen runden */
function aufDez(x: number, dez: number): number {
  const faktor = 10 ** dez;
  return Number((Math.round(Number((x * faktor).toPrecision(12))) / faktor).toPrecision(12));
}

/**
 * Kennzahlen der Messreihe: Mittelwert, Spannweite, Unsicherheit (halbe Spannweite, mindestens die Ablesegenauigkeit),
 * auf eine gültige Ziffer gerundete Unsicherheit und auf dieselbe Stelle gerundeter Mittelwert.
 */
export function messKennzahlen(werte: number[], skalenteil?: number) {
  const n = werte.length;
  const mittel = werte.reduce((a, b) => a + b, 0) / n;
  const spann = Math.max(...werte) - Math.min(...werte);
  const ablesung = skalenteil !== undefined ? skalenteil / 2 : 0;
  const unsicher = Math.max(spann / 2, ablesung);
  if (unsicher === 0) throw new Error("messunsicherheit: alle Messwerte gleich und kein Skalenteil angegeben");
  const stelle = Math.floor(Math.log10(unsicher) + 1e-12);
  const u1 = aufZiffern(unsicher, 1);
  const dez = Math.max(0, -stelle);
  return { mittel, spann, unsicher, u1, dez, x1: aufDez(mittel, dez) };
}

export function messunsicherheit(spec: MessunsicherheitSpec, rng: Rng): Aufgabe {
  if (spec.werte.length < 3) throw new Error("messunsicherheit: mindestens drei Messwerte");
  const k = messKennzahlen(spec.werte, spec.skalenteil);
  const sym = symbolMath(spec.symbol);
  const steps = [step(
    `Berechne den Mittelwert der ${spec.werte.length} Messungen.`,
    [tabelle(["Messung", `${spec.name}`], spec.werte.map((w, i) => [[String(i + 1)], [zg(w, spec.einheit)]]), true),
      { t: "text", parts: [`Mittelwert: `, zahlGap(rund(k.mittel, 8), { unit: spec.einheit, relTolerance: 0.005 })] }],
    "Addiere alle Messwerte und teile durch ihre Anzahl.",
    `Mittelwert: ${zg(k.mittel, spec.einheit, undefined, 5)}`,
  )];
  steps.push(step(
    "Wie groß ist die Spannweite der Messungen? Die Spannweite ist der größte Wert minus der kleinste Wert.",
    [{ t: "text", parts: ["Spannweite: ", zahlGap(rund(k.spann, 8), { unit: spec.einheit, relTolerance: 0.005 })] }],
    "Suche den größten und den kleinsten Messwert.",
    `Spannweite: ${zg(k.spann, spec.einheit, undefined, 5)}`,
  ));
  if (spec.skalenteil !== undefined) steps.push(step(
    `Das Messgerät hat Teilstriche im Abstand von ${zg(spec.skalenteil, spec.einheit)}. Wie genau kannst du höchstens ablesen? Die Ablesegenauigkeit ist ein halber Skalenteil.`,
    [{ t: "text", parts: ["Ablesegenauigkeit: ", zahlGap(rund(spec.skalenteil / 2, 8), { unit: spec.einheit })] }],
    "Halbiere den Abstand zweier Teilstriche.",
    `${zg(spec.skalenteil, spec.einheit)} : 2 = ${zg(spec.skalenteil / 2, spec.einheit)}`,
  ));
  const dop = (a: string, b: string) => `${a} ± ${b}`;
  // Stellenzahl sichtbar lassen: 5,0 ± 0,3 (nicht 5 ± 0,3), sonst sieht die richtige Antwort wie „ungleiche Stellen“ aus
  const fest = (x: number, dez = k.dez) => x.toFixed(dez).replace(".", ",");
  const opts = {
    richtig: dop(fest(k.x1), fest(k.u1)),
    // zu viele Stellen: ungerundet; hat der Mittelwert nicht mehr Stellen als gerundet (z. B. 5,0), mit Nullen aufgefüllt
    zuViel: (() => {
      const m = Number(k.mittel.toFixed(k.dez + 3)).toString().replace(".", ","), u = Number(k.unsicher.toFixed(k.dez + 3)).toString().replace(".", ",");
      return (m.split(",")[1]?.length ?? 0) > k.dez ? dop(m, u) : dop(fest(k.mittel, k.dez + 2), fest(k.unsicher, k.dez + 2));
    })(),
    ohne: dop(fest(k.x1), fest(k.spann, k.dez + 1)),
    // Mittelwert und Unsicherheit mit verschiedener Stellenzahl (bei ganzzahliger Unsicherheit: Unsicherheit mit einer Stelle zu viel)
    ungleich: k.dez > 0 ? dop(fest(k.mittel, k.dez - 1), fest(k.u1)) : dop(fest(k.x1), fest(k.u1, 1)),
  };
  const einheit = uMath(spec.einheit);
  const lang = (s: string) => `${s} ${einheit}`;
  const distinct = new Set(Object.values(opts));
  if (distinct.size !== 4) throw new Error(`messunsicherheit: Antworten nicht verschieden (${[...distinct].join(" | ")})`);
  const herkunft = spec.skalenteil !== undefined
    ? `halbe Spannweite ${zg(k.spann / 2, spec.einheit)}, mindestens die Ablesegenauigkeit ${zg(spec.skalenteil / 2, spec.einheit)}`
    : `halbe Spannweite ${zg(k.spann / 2, spec.einheit)}`;
  steps.push(step(
    `Gib das Ergebnis für ${sym} mit der Unsicherheit an. ${spec.skalenteil !== undefined ? "Nimm die halbe Spannweite, mindestens aber die Ablesegenauigkeit (halber Skalenteil)." : "Nimm die halbe Spannweite als Unsicherheit."} Runde die Unsicherheit auf eine gültige Ziffer und den Mittelwert auf dieselbe Stelle.`,
    [wahl(rng, lang(opts.richtig), [
      { text: lang(opts.zuViel), grund: "Das sind viel zu viele Stellen. Die Unsicherheit zeigt, wie genau du sein darfst: Mehr Stellen als die Unsicherheit sind erfunden." },
      { text: lang(opts.ohne), grund: spec.skalenteil !== undefined ? "Du hast die ganze Spannweite genommen. Nimm die halbe Spannweite, und mindestens die Ablesegenauigkeit (halber Skalenteil)." : "Du hast die ganze Spannweite genommen. Für die Unsicherheit gilt die halbe Spannweite, der Mittelwert liegt in der Mitte." },
      { text: lang(opts.ungleich), grund: "Mittelwert und Unsicherheit müssen an derselben Dezimalstelle enden." },
    ])],
    "Halbe Spannweite, auf eine gültige Ziffer gerundet. Dann den Mittelwert auf dieselbe Stelle runden.",
    `Unsicherheit: ${herkunft}, also ${zg(k.unsicher, spec.einheit)}, gerundet ${fest(k.u1)} ${einheit}. Mittelwert ${zg(k.mittel, spec.einheit)}, auf dieselbe Stelle gerundet ${fest(k.x1)} ${einheit}: ${sym} = ${lang(opts.richtig)}.`,
    // Der Aufgabentext wurde genauer (Ablesegenauigkeit): der Fingerabdruck bleibt die frühere Fassung
    { keyInstruction: `Gib das Ergebnis für ${sym} mit der Unsicherheit an. Nimm die halbe Spannweite als Unsicherheit und runde sie auf eine gültige Ziffer. Der Mittelwert hat dann dieselbe Stellenzahl.` },
  ));
  if (spec.literatur !== undefined) {
    const abw = rund(Math.abs(k.mittel - spec.literatur) / Math.abs(spec.literatur) * 100, 6);
    steps.push(step(
      `Der Literaturwert ist ${zg(spec.literatur, spec.einheit)}. Wie groß ist die relative Abweichung deines Mittelwerts in Prozent?`,
      [{ t: "text", parts: ["Abweichung: ", zahlGap(abw, { unit: "%", relTolerance: 0.05 })] }],
      "Abweichung = (Mittelwert minus Literaturwert) geteilt durch den Literaturwert, ohne Vorzeichen, mal 100.",
      `${zahlText(Math.abs(k.mittel - spec.literatur), 5)} : ${zahlText(spec.literatur, 5)} = ${zahlText(abw / 100, 4)}, das sind ${zahlText(abw, 3)} %.`,
    ));
  }
  if (spec.quellen && spec.quellen.length >= 2) steps.push(step(
    "Ordne jede Fehlerquelle zu: Ein systematischer Fehler verschiebt alle Messwerte in dieselbe Richtung. Ein zufälliger Fehler streut mal nach oben, mal nach unten.",
    [{ t: "match", left: spec.quellen.map((q) => q.text), right: ["systematisch", "zufällig"], answer: spec.quellen.map((q) => (q.art === "systematisch" ? 0 : 1)) }],
    "Frage dich: Wäre der Fehler bei jeder Messung gleich?",
    spec.quellen.map((q) => `${q.text}: ${q.art}`).join("\n"),
  ));
  return { intro: intro(spec.aufgabe), steps };
}
