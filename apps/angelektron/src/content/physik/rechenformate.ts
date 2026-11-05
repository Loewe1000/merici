// Rechen-Formate der Physik, schlank aus vorhandenen Lückenarten gebaut:
//   einheit-umrechnen   groesse (unitMode exact), Umrechnungskette als Tipp          zehnerpotenz-vorsatz  match / number / groesse / sort
//   einheiten-check     choice (Dimensionsprobe über si.ts)                          schaetzen             choice bzw. number mit Bereich (Faktor)
//   messunsicherheit    number, choice, match
// Zahlen rechnet immer die Funktion (si.ts), nie der Aufruf; stimmt eine Angabe des Aufrufs nicht (Kette, Dimension), wirft sie.
import { convert, dimName, parseQuantity, parseUnit, relDiff, sameDim } from "@schule/luecken/src/content/si";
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

/** Kette als Formel: 72 km/h · (1000 m)/(1 km) · (1 h)/(3600 s) = 20 m/s; wirft, wenn ein Bruch nicht 1 ist oder das Produkt nicht stimmt */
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
  return `$${zahlText(spec.wert).replace(",", "{,}")}\\,${einheitTex(spec.von)}\\cdot ${faktoren.join("\\cdot ")} = ${zahlText(ergebnis).replace(",", "{,}")}\\,${einheitTex(spec.nach)}$`;
}

export function einheitUmrechnen(spec: UmrechnenSpec, rng: Rng): Aufgabe {
  const ergebnis = umrechnenErgebnis(spec);
  const { wert, von, nach, symbol, stufe } = spec;
  const kette = spec.kette?.length ? umrechnenKette(spec) : null;
  const units = [...new Set([nach, von, ...(spec.units ?? [])])];
  const steps = [];
  const faktor = ergebnis / wert;
  if (stufe === 3 && Math.abs(faktor - 1) > 1e-12) {
    const g = rund(Math.max(faktor, 1 / faktor), 6);
    const mal = faktor >= 1;
    const op = (maldiv: boolean, z: number) => `Die Maßzahl wird ${maldiv ? "mit" : "durch"} ${zahlText(z)} ${maldiv ? "multipliziert" : "geteilt"}.`;
    steps.push(step(
      `Wie verändert sich die Maßzahl, wenn du von ${uMath(von)} in ${uMath(nach)} umrechnest?`,
      [wahl(rng, op(mal, g), [
        { text: op(!mal, g), grund: "Das ist die umgekehrte Richtung. Überlege, ob die neue Einheit größer oder kleiner ist: Bei einer größeren Einheit wird die Maßzahl kleiner." },
        op(mal, rund(g * 10, 6)), op(!mal, rund(g * 10, 6)),
      ])],
      `Eine Einheit ist ${mal ? "kleiner" : "größer"} als die andere. Welche der beiden steckt in der Zahl mit mehr oder weniger Stücken?`,
      `Aus ${uMath(von)} wird ${uMath(nach)}: ${op(mal, g)}`,
    ));
  }
  steps.push(step(
    `Rechne ${zg(wert, von, symbol)} in ${uMath(nach)} um.`,
    [{ t: "groesse", draw: { gap: "groesse", answer: ergebnis, unit: nach, unitMode: "exact", ...(symbol ? { label: `${symbolMath(symbol).slice(0, -1)} =$` } : {}), units } }],
    stufe === 1 ? "Schaue auf die Einheiten: Wie viele Stücke der kleinen Einheit passen in eine große?" : "Rechne in Schritten: Erst die Einheit im Zähler, dann die im Nenner.",
    kette ?? zg(ergebnis, nach, symbol),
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
  /** Welche Formel kann stimmen? Kandidaten mit der Einheit, die beim Einsetzen der Einheiten herauskommt */
  | { art: "formel"; frage: string; gesucht: string; kandidaten: { gleichung: string; symbole?: string[]; einheit: string }[] }
  /** Ergänze die Einheit: ausdruck (z. B. "N·m") ergibt ergebnis (z. B. "J"); falsche mit anderer Dimension */
  | { art: "einheit"; frage: string; ausdruck: string; ergebnis: string; falsche: string[] };

export function einheitenCheck(spec: EinheitenCheckSpec, rng: Rng): Aufgabe {
  if (spec.art === "formel") {
    const ziel = parseUnit(spec.gesucht);
    if (!ziel) throw new Error(`einheiten-check: Einheit ${spec.gesucht} unbekannt`);
    const alle = spec.kandidaten.map((k) => {
      const u = parseUnit(k.einheit);
      if (!u) throw new Error(`einheiten-check: Einheit ${k.einheit} unbekannt`);
      return { ...k, ok: sameDim(u.d, ziel.d), u };
    });
    const richtige = alle.filter((k) => k.ok);
    if (richtige.length !== 1) throw new Error(`einheiten-check: ${richtige.length} passende Formeln, nötig genau eine`);
    const gl = (k: { gleichung: string; symbole?: string[] }) => gleichungMath(k.gleichung, k.symbole ?? []);
    const grund = (k: typeof alle[number]) => `Setze die Einheiten ein: Hier kommt ${uMath(k.einheit)} heraus. Das ist nicht ${uMath(spec.gesucht)}.`;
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
  for (const f of spec.falsche) { const u = parseUnit(f); if (!u || sameDim(u.d, ergebnis.d)) throw new Error(`einheiten-check: ${f} ist unbekannt oder gleichwertig`); }
  const name = dimName(ergebnis.d);
  return { intro: [], steps: [step(
    spec.frage,
    [wahl(rng, uMath(spec.ergebnis), spec.falsche.map((f) => ({ text: uMath(f), grund: `Rechne die Einheiten aus: ${uMath(spec.ausdruck)} ergibt nicht ${uMath(f)}.` })))],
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
  const bereich = `Alles von ${zg(lo, spec.einheit, undefined, 3)} bis ${zg(hi, spec.einheit, undefined, 3)} gilt als gute Schätzung.`;
  const hilfe: Content[] = spec.stufe === 2 && spec.bezug?.length
    ? [tabelle(["Zum Vergleich", "Größe"], spec.bezug.map((b) => [[b.name], [zg(b.wert, b.einheit)]]), true)]
    : [];
  if (spec.stufe === 1) {
    // Größenordnung: nächste Zehnerpotenz auf der logarithmischen Skala
    const k = Math.round(Math.log10(spec.wert));
    const opt = (e: number) => `$10^{${e}}\\,${einheitTex(spec.einheit)}$`;
    const falsche = [k - 2, k - 1, k + 1, k + 2].map((e) => ({ text: opt(e), grund: `Das ist ${e > k ? "viel zu groß" : "viel zu klein"}: Schaue, wie viele Stellen der Wert hat. ${spec.vergleich}` }));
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
    "Vergleiche mit etwas, dessen Wert du kennst. Wie viele davon passen auf oder in die Sache?",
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

/** Kennzahlen der Messreihe (Mittelwert, Spannweite, halbe Spannweite, auf eine Ziffer gerundete Unsicherheit, passend gerundeter Mittelwert) */
export function messKennzahlen(werte: number[]) {
  const n = werte.length;
  const mittel = werte.reduce((a, b) => a + b, 0) / n;
  const spann = Math.max(...werte) - Math.min(...werte);
  const unsicher = spann / 2;
  const stelle = Math.floor(Math.log10(unsicher));
  const u1 = Number((Math.round(unsicher / 10 ** stelle) * 10 ** stelle).toPrecision(6));
  const dez = Math.max(0, -stelle);
  return { mittel, spann, unsicher, u1, dez, x1: Number(mittel.toFixed(dez)) };
}

export function messunsicherheit(spec: MessunsicherheitSpec, rng: Rng): Aufgabe {
  if (spec.werte.length < 3) throw new Error("messunsicherheit: mindestens drei Messwerte");
  const k = messKennzahlen(spec.werte);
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
    // Mittelwert mit anderer Stellenzahl als die Unsicherheit (bei ganzzahliger Unsicherheit eine Stelle mehr statt weniger)
    // Mittelwert und Unsicherheit mit verschiedener Stellenzahl (bei ganzzahliger Unsicherheit: Unsicherheit mit einer Stelle zu viel)
    ungleich: k.dez > 0 ? dop(fest(k.mittel, k.dez - 1), fest(k.u1)) : dop(fest(k.x1), fest(k.u1, 1)),
  };
  const einheit = uMath(spec.einheit);
  const lang = (s: string) => `${s} ${einheit}`;
  const distinct = new Set(Object.values(opts));
  if (distinct.size !== 4) throw new Error(`messunsicherheit: Antworten nicht verschieden (${[...distinct].join(" | ")})`);
  steps.push(step(
    `Gib das Ergebnis für ${sym} mit der Unsicherheit an. Nimm die halbe Spannweite als Unsicherheit und runde sie auf eine gültige Ziffer. Der Mittelwert hat dann dieselbe Stellenzahl.`,
    [wahl(rng, lang(opts.richtig), [
      { text: lang(opts.zuViel), grund: "Das sind viel zu viele Stellen. Die Unsicherheit zeigt, wie genau du sein darfst: Mehr Stellen als die Unsicherheit sind erfunden." },
      { text: lang(opts.ohne), grund: "Du hast die ganze Spannweite genommen. Für die Unsicherheit gilt die halbe Spannweite, der Mittelwert liegt in der Mitte." },
      { text: lang(opts.ungleich), grund: "Mittelwert und Unsicherheit müssen an derselben Dezimalstelle enden." },
    ])],
    "Halbe Spannweite, auf eine Ziffer gerundet. Dann den Mittelwert auf dieselbe Stelle runden.",
    `${sym} = ${lang(opts.richtig)}`,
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
