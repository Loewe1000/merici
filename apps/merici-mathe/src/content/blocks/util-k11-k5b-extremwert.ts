// Klasse 11 · Kapitel 5.7 Extremwertprobleme mit Nebenbedingungen, Teil 1 (Blöcke extremwert-strategie, extremwert-zielfunktion-aufstellen,
// extremwert-zahlenprobleme, extremwert-rechteck-zaun, extremwert-rechteck-unter-funktion, extremwert-rand-definitionsbereich).
// Ketten: jeder Schritt hat eigene Prüfung, eigenen Tipp, eigene typische Fehler; Folgeschritte zeigen das RICHTIGE Vorergebnis als Anzeige.
// Alle Zahlen so gewählt, dass Extremstellen und Werte ganz bzw. halbzahlig werden.

import type { BlockDef, Content, EquationGap, Inline, Rng, SelectGap } from "../types";
import { at, blk, choice, coin, derive, disp, fmt, lm, nn, pick, pin, polyTex, randInt, retry, shuffle, step, text, tf, trim, wl, wlShow, type Poly } from "./util-k11-k5";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { firstDerivStep, fxV, matchBuild, misN, numMist, pinV, polyTextV, ptGaps, selFixed, selShuf, tv } from "./util-k11-k5b";

export const extremwertBlocks: BlockDef[] = [];

/** Geschlecht der Sachkontext-Nomen (für „Ein/Eine …“) */
export const GEN: Record<string, "m" | "f" | "n"> = {
  Beet: "n", Gehege: "n", Bolzplatz: "m", "Schulhof-Feld": "n", Hühnerauslauf: "m", Pferdekoppel: "f", Sandkasten: "m", Terrasse: "f", Gemüsegarten: "m", Spielfeld: "n",
  Kaninchenauslauf: "m", "Schulgarten-Beet": "n", Koppel: "f", Auslauf: "m", Gemüsebeet: "n", Schulgarten: "m", Schild: "n", Fenster: "n", Werbetafel: "f", Tafel: "f",
  Hochbeet: "n", Stiftebox: "f", Schmuckkästchen: "n", Bastelschachtel: "f", Pappschachtel: "f", Geschenkbox: "f", Verpackung: "f", Behälter: "m", Transportbox: "f", Aquarium: "n", Regentonne: "f", Schachtel: "f", Kiste: "f", Torbogen: "m", Brücke: "f", Tunnel: "m", Zisterne: "f", Futtertrog: "m",
};
const art = (c: string) => (GEN[c] === "f" ? "Eine" : "Ein");
/** „Ein Beet“ / „Eine Pferdekoppel“ */
export const ein = (c: string) => `${art(c)} ${c}`;
/** Akkusativ mit kleinem Artikel („für einen Sandkasten“, „für eine Koppel“, „für ein Beet“); das Nomen bleibt unverändert */
export const akk = (c: string) => `${GEN[c] === "f" ? "eine" : GEN[c] === "m" ? "einen" : "ein"} ${c}`;
/** „Der/Die/Das“, „Er/Sie/Es“, „Seine/Ihre“ je Kontext */
export const der = (c: string) => (GEN[c] === "f" ? "Die" : GEN[c] === "m" ? "Der" : "Das");
export const pron = (c: string) => (GEN[c] === "f" ? "Sie" : GEN[c] === "m" ? "Er" : "Es");
export const poss = (c: string) => (GEN[c] === "f" ? "Ihre" : "Seine");
/** Sachkontext passend zur Größe (Zaunlänge in m): kleine Flächen Beet-Kontexte, große Gehege-Kontexte */
export const ctxBySize = (rng: Rng, L: number): string => pick(rng, L <= 24 ? ["Hochbeet", "Sandkasten", "Beet"] : L < 60 ? ["Beet", "Gemüsegarten", "Gehege", "Terrasse"] : L < 90 ? ["Gehege", "Schulgarten", "Hühnerauslauf"] : ["Bolzplatz", "Pferdekoppel", "Gehege", "Spielfeld"]);
/** „Ein rechteckiges Beet“ / „Eine rechteckige Pferdekoppel“ */
export const rect = (c: string) => `${art(c)} rechteckig${GEN[c] === "f" ? "e" : GEN[c] === "m" ? "er" : "es"} ${c}`;

// ---------------------------------------------------------------------------
// Bausteine

/** Zahlfeld mit Einheit */
const nu = (answer: number, unit: string, mist: Parameters<typeof numMist>[1] = [], extra: Record<string, unknown> = {}) => nn(answer, numMist(answer, mist), { unit, ...extra });

/** Ableitungsfehler für Zielfunktionen (Faktor vergessen, Konstante bleibt) mit Variable v */
function dMist(src: Poly, v: string): NonNullable<import("../types").TermGap["mistakes"]> {
  const s = trim(src);
  const out: NonNullable<import("../types").TermGap["mistakes"]> = [];
  out.push({ term: pinV(trim(s.slice(1)), v), message: `Der Exponent wird zum Faktor vor ${v} – und der Exponent selbst wird um 1 kleiner.`, tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: `Du hast den Exponenten gesenkt, ihn aber nicht als Faktor vor ${v} geschrieben.`, row: 0 });
  out.push({ term: pinV(trim(s.map((c, i) => i * c)), v), message: "Der Exponent muss um 1 kleiner werden: aus x² wird x.", tag: "Exponent nicht gesenkt", code: "k11.ableitung-exponent", why: "Du hast den Faktor gebildet, den Exponenten aber stehen lassen.", row: 0 });
  return out.filter((m) => m.term.length > 0);
}

/** Schritt „Bilde die Ableitung“ der Zielfunktion */
function ableitStep(name: string, v: string, p: Poly, given: Content[]): ReturnType<typeof step> {
  const d = derive(p);
  const s = step(`Bilde ${name}′.`, [...given, text(`${name}′(${v}) = `, tv(pinV(d, v), v, { mistakes: dMist(p, v) }))], `${name} hat Grad ${p.length - 1}. Welcher Exponent wird beim Ableiten zum Faktor?`, `${name}′(${v}) = ${polyTextV(d, v)}.`,
    [wl("Ableiten", "Exponent als Faktor, Exponent um 1 kleiner; eine Zahl ohne Variable fällt weg.", fxV(`${name}'`, d, v))]);
  return { ...s, hintRetry: `${firstDerivStep(p, v)} ${(p[0] ?? 0) !== 0 ? `Der Summand ohne ${v} fällt weg.` : `Leite die übrigen Summanden genauso ab.`}` };
}

/** Schritt „Löse Z′ = 0“ für eine Extremstelle */
function stelleStep(name: string, v: string, d: Poly, xs: number[], given: Content[], unit = "", hint = `Setze ${polyTextV(d, v)} gleich 0. Was bedeutet diese Stelle für den Graphen von ${name}?`): ReturnType<typeof step> {
  const other = retry(() => { const t = xs.map((x) => -x).find((x) => !xs.includes(x)); return t ?? xs[0]; });
  const vzMsg = `Aus ${polyTextV(d, v)} = 0 folgt ${v} = ${fmt(xs[0])}, nicht ${v} = ${fmt(other)}: Prüfe das Vorzeichen.`;
  const s = step(`Löse ${name}′(${v}) = 0.`, [...given, text(`${name}′(${v}) = 0 ergibt ${v} = `, nn(xs[0], numMist(xs[0], [[other, vzMsg, "Du hast das Vorzeichen der Lösung vertauscht.", "Setze die Lösung in die Ableitung ein: Kommt 0 heraus?", "k11.nullfaktor"], [xs[0] * 2, "Teile am Ende noch durch den Faktor vor der Variablen.", "Du hast zu früh aufgehört zu rechnen.", "Setze die Lösung in die Ableitung ein.", "k11.halbe-loesung"]]), { unit }))],
    hint, `${v} = ${fmt(xs[0])}${unit ? " " + unit : ""}.`, [wl("Gleichung", `${name}′(${v}) = 0.`, `${polyTex(d, { v })}=0`), wl("Lösen", `${v} = ${fmt(xs[0])}.`)]);
  const c0 = d[0] ?? 0, c1 = d[1] ?? 0;
  return { ...s, hintRetry: `Die Gleichung ${polyTextV([0, c1], v)} = ${fmt(-c0)} gehört zu ${name}′(${v}) = 0. Welche Zahl ergibt sich für ${v}?` };
}

/** Auswahl „Maximum/Minimum/keine Aussage“ (feste Optionen) */
const MAXMIN = ["Maximum", "Minimum", "keine Aussage"];
function maxMinGap(ans: number, name: string): SelectGap {
  return selFixed(MAXMIN, ans, (i) => (i === 2 ? `Der Wert von ${name}″ ist nicht 0, also liefert das Kriterium eine Aussage.` : `Schau auf das Vorzeichen von ${name}″: Negativ heißt Rechtskurve, also Maximum; positiv heißt Minimum.`), { tag: "Art", code: "k11.art-vertauscht" });
}

// ---------------------------------------------------------------------------
// Figuren (Kästchen, y nach unten)

type Fig = Extract<Content, { t: "figure" }>;
/** Zaun: kind "frei" (vier Seiten), "mauer" (Mauer oben), "mittel" (vier Seiten und Mittelzaun parallel zu x).
 *  compact = heutige Fassung (weniger Rand, alle vier Seiten beschriftet); zählt wie die frühere (keyLike) */
function zaunFigAt(kind: "frei" | "mauer" | "mittel", wallLabel: string, compact: boolean): Fig {
  // kompakt: wenig Rand über und unter dem Rechteck (nur Platz für die Beschriftungen)
  const x0 = 2, x1 = 11, y0 = compact ? 0.9 : 1.5, y1 = compact ? 5.3 : 6.5;
  const items: Fig["items"] = [];
  if (kind === "mauer") {
    items.push({ k: "segment", from: [x0 - 0.6, y0], to: [x1 + 0.6, y0], color: "muted", label: wallLabel });
    items.push({ k: "segment", from: [x0, y0], to: [x0, y1], label: "x" }, { k: "segment", from: [x0, y1], to: [x1, y1], label: "y" }, { k: "segment", from: [x1, y1], to: [x1, y0], label: "x" });
  } else {
    items.push({ k: "polygon", points: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], sideLabels: compact ? ["y", "x", "y", "x"] : ["y", "x", null, null] });
    if (kind === "mittel") items.push({ k: "segment", from: [(x0 + x1) / 2, y0], to: [(x0 + x1) / 2, y1], dashed: true, label: "x" });
  }
  return { t: "figure", width: 13, height: compact ? 6.2 : 8, items };
}
function zaunFig(kind: "frei" | "mauer" | "mittel", wallLabel = "Mauer"): Fig {
  return keyLike(zaunFigAt(kind, wallLabel, true), zaunFigAt(kind, wallLabel, false));
}

// ===========================================================================
// 32. extremwert-strategie

const STRAT = [
  ["Zielgröße festlegen", "Festlegen, was möglichst groß oder klein werden soll", "Die Größe bestimmen, die extrem werden soll"],
  ["Nebenbedingung aufstellen", "Den Zusammenhang zwischen den Größen aufschreiben", "Die Bedingung notieren, die die Größen verbindet"],
  ["Zielfunktion mit einer Variablen bilden", "Die Nebenbedingung in die Zielgröße einsetzen", "Die Zielgröße nur noch durch eine Variable ausdrücken"],
  ["Extremum berechnen", "Die Ableitung gleich null setzen und lösen", "Die Extremstelle mit der Ableitung bestimmen"],
  ["Antwort formulieren", "Das Ergebnis im Sachzusammenhang aufschreiben", "Die Frage der Aufgabe mit einem Antwortsatz beantworten"],
];
/** Rückmeldung, wenn zwei benachbarte Schritte vertauscht wurden (Paar i, i + 1) */
const STRAT_MSG = [
  "Zuerst muss klar sein, welche Größe extrem werden soll. Danach kommt der Zusammenhang zwischen den Größen.",
  "Die Zielfunktion brauchst du erst, wenn du die Nebenbedingung hast: Sie wird dort eingesetzt.",
  "Abgeleitet wird erst, wenn die Zielfunktion nur noch eine Variable enthält.",
  "Die Antwort steht am Ende: Erst rechnen, dann den Satz schreiben.",
];
function sortNode(rng: Rng, lines: string[], direction: string, msgs: string[]): { node: Extract<Content, { t: "sort" }>; order: number[] } {
  const order = retry(() => { const o = shuffle(rng, lines.map((_, i) => i)); return o.some((v, i) => v !== i) && o.some((v, i) => v !== lines.length - 1 - i) ? o : null; });
  const items = order.map((i) => lines[i]);
  const answer = lines.map((_, j) => order.indexOf(j));
  const mistakes: NonNullable<Extract<Content, { t: "sort" }>["mistakes"]> = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    const swapped = [...answer];
    [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
    mistakes.push({ order: swapped, message: msgs[i] ?? "Prüfe die Reihenfolge: Was braucht man zuerst?", tag: "Reihenfolge", code: "k11.strategie-reihenfolge" });
  }
  mistakes.push({ order: [...answer].reverse(), message: "Genau umgekehrt: Am Anfang steht die Zielgröße, am Ende die Antwort.", tag: "umgekehrt", code: "k11.strategie-umgekehrt" });
  return { node: { t: "sort", items, answer, direction, mistakes }, order };
}

interface Zaun { L: number; mode: "mauer" | "umfang"; ctx: string; intro: string }
function zaunProblem(rng: Rng): Zaun {
  const mode = coin(rng) ? "mauer" : "umfang";
  const L = pick(rng, [12, 16, 24, 28, 36, 40, 44, 48, 56, 60, 64, 72, 80, 100, 120, 160]);
  const ctx = ctxBySize(rng, L);
  if (mode === "mauer") return { L, mode, ctx, intro: `${ein(ctx)} liegt an einer Mauer und wird an den anderen drei Seiten mit ${L} m Zaun begrenzt. Der Flächeninhalt soll möglichst groß sein.` };
  return { L, mode, ctx, intro: `${rect(ctx)} soll mit ${L} m Zaun rundum begrenzt werden. Der Flächeninhalt soll möglichst groß sein.` };
}
function zaunLines(z: Zaun): string[] {
  if (z.mode === "mauer") {
    const L = z.L;
    return ["Zielgröße: A = x · y", `Nebenbedingung: 2x + y = ${L}`, `Zielfunktion: A(x) = ${L}x − 2x²`, `Definitionsbereich: 0 < x < ${fmt(L / 2)}`, `Extremum: A′(x) = 0 ergibt x = ${fmt(L / 4)}`, `Antwort: ${fmt(L / 4)} m breit und ${fmt(L / 2)} m lang`];
  }
  const L = z.L, h = L / 2;
  return ["Zielgröße: A = x · y", `Nebenbedingung: 2x + 2y = ${L}`, `Zielfunktion: A(x) = ${fmt(h)}x − x²`, `Definitionsbereich: 0 < x < ${fmt(h)}`, `Extremum: A′(x) = 0 ergibt x = ${fmt(L / 4)}`, `Antwort: Quadrat mit der Seitenlänge ${fmt(L / 4)} m`];
}

function stratL1(rng: Rng) {
  const lines = STRAT.map((v) => pick(rng, v));
  const { node } = sortNode(rng, lines, "vom ersten zum letzten Schritt", STRAT_MSG);
  const s = step("Bringe die Schritte eines Extremwertproblems in die richtige Reihenfolge.", [node], "Welcher Schritt kommt direkt vor dem Ableiten?", lines.map((l, i) => `${i + 1}. ${l}`).join(" "),
    lines.map((l, i) => wl(`Schritt ${i + 1}`, l)));
  return { context: "strat1", steps: [{ ...s, hintRetry: `Vor dem Ableiten brauchst du eine Funktion mit nur einer Variablen. Welcher Schritt liefert sie?` }] };
}

const STRAT_NAMES = ["Zielgröße festlegen", "Nebenbedingung aufstellen", "Zielfunktion mit einer Variablen bilden", "Definitionsbereich angeben", "Extremum berechnen", "Antwort formulieren"];
const STRAT_HINT: Record<string, string> = {
  "Zielgröße festlegen": "Die Zielgröße ist die Größe, die extrem werden soll.",
  "Nebenbedingung aufstellen": "Die Nebenbedingung ist der Zusammenhang zwischen den Größen.",
  "Zielfunktion mit einer Variablen bilden": "In die Zielgröße wird die Nebenbedingung eingesetzt.",
  "Definitionsbereich angeben": "Der Definitionsbereich sagt, welche Werte für die Variable zulässig sind.",
  "Extremum berechnen": "Die Extremstelle findet man mit der Ableitung.",
  "Antwort formulieren": "Die Antwort beantwortet die Frage im Sachzusammenhang.",
};
/** Terme zusammenhalten: geschützte Leerzeichen um +, −, =, · (kein Umbruch „2x / + 2y = 80“ auf dem Handy) */
const nbTerm = (line: string) => line.replace(/ ([+−=·<]) /g, "\u00a0$1\u00a0");

function stratL2(rng: Rng) {
  const z = zaunProblem(rng);
  const lines = zaunLines(z);
  const m = matchBuild(rng, STRAT_NAMES.map((n, i) => ({ key: n, left: n, right: lines[i] })), [], (l) => `${STRAT_HINT[l] ?? "Prüfe, was zu diesem Schritt gehört."} Diese Zeile gehört zu einem anderen Schritt.`, "k11.strategie-zuordnen");
  const s = step("Ordne jedem Schritt die passende Zeile des Problems zu.", [text(z.intro), keyless(zaunFig(z.mode === "mauer" ? "mauer" : "frei")), keyLike({ ...m.node, right: m.node.right.map(nbTerm) }, m.node)], `Der Zaun ist ${z.L} m lang. Welche Zeile entsteht erst aus der Nebenbedingung?`, lines.map((l, i) => `${STRAT_NAMES[i]}: ${l}`).join("; "), m.worked);
  return { context: "strat2-" + z.mode, steps: [{ ...s, hintRetry: `Stelle ${z.mode === "mauer" ? `2x + y = ${z.L}` : `2x + 2y = ${z.L}`} nach y um. Dann setzt du y in A = x · y ein.` }] };
}

function stratL3(rng: Rng) {
  const z = zaunProblem(rng);
  const lines = zaunLines(z);
  const NAMES = ["Zielgröße festlegen", "Nebenbedingung aufstellen", "Zielfunktion bilden", "Definitionsbereich angeben", "Extremum berechnen", "Antwort formulieren"];
  if (coin(rng)) {
    const miss = randInt(rng, 0, 5);
    const shown = lines.filter((_, i) => i !== miss);
    const right = NAMES[miss];
    const c = choice(rng, right, NAMES.filter((n) => n !== right), Object.fromEntries(NAMES.filter((n) => n !== right).map((n) => [n, "Dieser Schritt steht schon in der Rechnung."])));
    const s = step("Welcher Schritt fehlt?", [text(z.intro), keyless(zaunFig(z.mode === "mauer" ? "mauer" : "frei")), ...shown.map((l, i) => keyLike(text(`(${i + 1}) ${nbTerm(l)}`), text(`(${i + 1}) ${l}`))), c], `Die Rechnung zeigt ${shown.length} Schritte. Welcher der übrigen fehlt?`, `Es fehlt: ${right}.`, [wl("Vergleich", `Die Rechnung enthält keinen Schritt „${right}“.`)]);
    return { context: "strat3m-" + z.mode, steps: [{ ...s, hintRetry: `Ein Extremwertproblem hat sechs Schritte: Zielgröße, Nebenbedingung, Zielfunktion, Definitionsbereich, Extremum, Antwort. Welcher davon kommt in der Rechnung nicht vor?` }] };
  }
  const extras = ["Den Graphen der Zielfunktion zeichnen", "Alle Längen in Zentimeter umrechnen", "Die Nebenbedingung zusätzlich ableiten", "Die Zielfunktion mit der Nebenbedingung multiplizieren"];
  const ex = pick(rng, extras);
  const pos = randInt(rng, 1, 5);
  const shown = [...lines.slice(0, pos), ex, ...lines.slice(pos)];
  const opts = shown.map((l, i) => `(${i + 1}) ${l}`);
  const c: Extract<Content, { t: "choice" }> = { t: "choice", options: opts, answer: [pos], mistakes: opts.map((_, i) => i).filter((i) => i !== pos).map((i) => ({ option: i, message: "Dieser Schritt wird gebraucht, um das Problem zu lösen.", tag: "nötiger Schritt", code: "k11.strategie-ueberfluessig" })) };
  const s = step("Welcher Schritt ist überflüssig?", [text(z.intro), keyless(zaunFig(z.mode === "mauer" ? "mauer" : "frei")), // die Schritte nur als nummerierte Karten (nicht vorher noch einmal als Textzeilen); zählt wie früher Zeilen + Auswahl
    keyLike({ ...c, options: c.options.map(nbTerm) } as Content, [...shown.map((l, i) => text(`(${i + 1}) ${l}`)), c])], `Der Zaun ist ${z.L} m lang. Welcher der 7 Schritte wird für die Lösung nicht gebraucht?`, `Überflüssig ist: ${ex}.`, [wl("Begründung", `„${ex}“ gehört nicht zu den Schritten eines Extremwertproblems.`)]);
  return { context: "strat3u-" + z.mode, steps: [{ ...s, hintRetry: `Sechs Schritte gehören zur Lösung: Zielgröße, Nebenbedingung, Zielfunktion, Definitionsbereich, Extremum, Antwort. Welcher Schritt gehört zu keinem davon?` }] };
}
extremwertBlocks.push(blk("extremwert-strategie", (level, rng) => (level === 1 ? stratL1(rng) : level === 2 ? stratL2(rng) : stratL3(rng))));

// ===========================================================================
// 33. extremwert-zielfunktion-aufstellen

function eqGap(answer: string, vars: string[], mistakes: NonNullable<EquationGap["mistakes"]>): EquationGap {
  return { gap: "equation", answer, vars, form: "model", mistakes };
}

function zielL1(rng: Rng) {
  const U = pick(rng, [20, 24, 28, 30, 32, 36, 40, 44, 48, 52, 60, 64]), h = U / 2;
  const ctx = pick(rng, ["Beet", "Hochbeet", "Sandkasten", "Terrasse", "Gemüsegarten", "Gehege"]);
  const A: Poly = [0, h, -1];
  const head: Content[] = [text(`${rect(ctx)} hat den Umfang ${U} m. Seiten x und y, der Flächeninhalt soll möglichst groß werden. Es gilt y = ${h} − x.`)];
  const s1 = step("Nenne die Zielgröße.", [...head, text("A = ", tf("xy", { vars: ["x", "y"], mistakes: [
    { term: "2x+2y", message: "Das ist der Umfang, nicht der Flächeninhalt. Gefragt ist die Fläche.", tag: "Umfang", code: "k11.zielgroesse-falsch", why: "Du hast die Formel für den Umfang genommen." },
    { term: "x+y", message: "Das ist die halbe Umfangsformel. Der Flächeninhalt eines Rechtecks ist Länge mal Breite.", tag: "Summe", code: "k11.zielgroesse-falsch", why: "Du hast die Seiten addiert statt multipliziert." }] }))],
    `Der Umfang ist ${U} m, die Seiten x und y. Welches Produkt beschreibt die Fläche?`, "A = x · y.", [wl("Zielgröße", "Der Flächeninhalt eines Rechtecks ist A = x · y.")]);
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`A = x · y, y = ${h} − x.`), text("A(x) = ", tf(pin(A), { mistakes: [
    { term: `x(${h}+x)`, message: "Setze y = " + h + " − x ein: Das Vorzeichen bleibt wie in der Nebenbedingung.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast beim Einsetzen das Vorzeichen geändert." },
    { term: `x(${U}-x)`, message: `Die Nebenbedingung lautet y = ${h} − x.`, tag: "falsche Nebenbedingung", code: "k11.nb-umstellen", why: "Du hast eine andere Zahl als in der Nebenbedingung genommen." },
    { term: `${h}-x`, message: "Das ist die Seite y, nicht der Flächeninhalt. Multipliziere mit x.", tag: "nur y", code: "k11.zielgroesse-falsch", why: "Du hast nur die zweite Seite hingeschrieben." }], fraction: true }))],
    `Setze y = ${h} − x in A = x · y ein. Was wird daraus?`, `A(x) = ${polyText0(A)}.`, [wl("Einsetzen", `y = ${h} − x in A = x · y.`, `A(x)=x(${h}-x)`), wl("Ausmultiplizieren", `A(x) = ${polyText0(A)}.`)]);
  const s3 = step("Bestimme den Definitionsbereich.", [...head, disp(`A(x)=x(${h}-x)`), text(`Es gilt 0 < x < `, nn(h, numMist(h, [[U, "Beide Seiten müssen größer als 0 bleiben: Wie groß darf x höchstens werden?", "Du hast den ganzen Umfang genommen.", `Es gilt y = ${h} − x. Wann ist y gleich 0?`, "k11.def-bereich"], [h / 2, "Prüfe: x darf so groß werden, bis y gleich 0 wird.", "Du hast die Hälfte zu viel geteilt.", `Es gilt y = ${h} − x.`, "k11.def-bereich"]]), { unit: "m" }))],
    `Bei y = ${h} − x: Wann wird y gleich 0?`, `0 < x < ${fmt(h)}.`, [wl("Bedingung", `y = ${h} − x > 0 ergibt x < ${h}.`), wl("Ergebnis", `0 < x < ${fmt(h)}.`)]);
  return { context: "ziel1", steps: [
    s1,
    { ...s2, hintRetry: `Setze y = ${h} − x in x · y ein: x · (${h} − x). Multipliziere dann aus.` },
    { ...s3, hintRetry: `Die zweite Seite ist y = ${h} − x. Eine Länge muss positiv bleiben.` },
  ] };
}
const polyText0 = (p: Poly) => polyTextV(p, "x");

function zielL2(rng: Rng) {
  if (coin(rng)) {
    const L = pick(rng, [40, 60, 80, 100, 120]);
    const ctx = ctxBySize(rng, L);
    const A: Poly = [0, L, -2];
    const wk = pick(rng, [["an einer Mauer", "Mauer"], ["an einem Bach", "Bach"], ["an der Hauswand", "Hauswand"]]);
    const head: Content[] = [text(`${ein(ctx)} liegt ${wk[0]}. An den drei anderen Seiten stehen ${L} m Zaun (zwei Seiten der Länge x, eine Seite der Länge y).`), zaunFig("mauer", wk[1])];
    const s1 = step("Stelle die Nebenbedingung auf.", [...head, text("Nebenbedingung: ", eqGap(`2x+y=${L}`, ["x", "y"], [
      { equation: `x+y=${L}`, message: "Zähle alle Zaunstücke: Wie oft kommt x vor?", tag: "x nur einmal", code: "k11.nb-umstellen", why: "Du hast nur ein Stück der Länge x gezählt." },
      { equation: `2x+2y=${L}`, message: "An der Mauer steht kein Zaun: Wie viele Seiten der Länge y gibt es?", tag: "zwei y", code: "k11.nb-umstellen", why: "Du hast auch die Mauerseite mitgezählt." },
      { equation: `2x+y=${2 * L}`, message: "Die gesamte Zaunlänge steht rechts vom Gleichheitszeichen.", tag: "falsche Länge", code: "k11.nb-umstellen", why: "Du hast eine andere Zaunlänge genommen." }]))],
      `Der Zaun ist ${L} m lang. Wie oft kommt x vor, wie oft y?`, `2x + y = ${L}.`, [wlShow("Skizze", `Die Skizze zeigt den Zaun (${L} m) und die Seite ohne Zaun (${wk[1]}).`, [zaunFig("mauer", wk[1])]), wl("Zaunstücke", "Zwei Seiten der Länge x und eine Seite der Länge y.", `2x+y=${L}`)]);
    const s2 = step("Bilde die Zielfunktion.", [...head, disp(`A=x\\cdot y\\qquad y=${L}-2x`), text("A(x) = ", tf(pin(A), { mistakes: [
      { term: `x(${L}-x)`, message: "Zähle alle Zaunstücke: Wie oft kommt x vor?", tag: "falsche Nebenbedingung", code: "k11.nb-umstellen", why: "Du hast y = " + L + " − x eingesetzt statt y = " + L + " − 2x." },
      { term: `${L}-2x`, message: "Das ist die Seite y, nicht der Flächeninhalt. Multipliziere mit x.", tag: "nur y", code: "k11.zielgroesse-falsch", why: "Du hast nur die zweite Seite hingeschrieben." },
      { term: `2x+2(${L}-2x)`, message: "Gefragt ist die Fläche A = x · y, nicht der Umfang.", tag: "Umfang", code: "k11.zielgroesse-falsch", why: "Du hast den Umfang statt der Fläche genommen." }], fraction: true }))],
      `Setze y = ${L} − 2x in A = x · y ein. Was wird daraus?`, `A(x) = ${polyText0(A)}.`, [wl("Einsetzen", `y = ${L} − 2x in A = x · y.`, `A(x)=x(${L}-2x)`), wl("Ausmultiplizieren", `A(x) = ${polyText0(A)}.`)]);
    const s3 = step("Bestimme den Definitionsbereich.", [...head, disp(`A(x)=x(${L}-2x)`), text("Es gilt 0 < x < ", nn(L / 2, numMist(L / 2, [[L, "Beide Seiten müssen größer als 0 bleiben. Wann wird y gleich 0?", "Du hast die ganze Zaunlänge genommen.", `Es gilt y = ${L} − 2x.`, "k11.def-bereich"], [L / 4, "Das ist die Stelle des größten Flächeninhalts, nicht die Grenze des Bereichs.", "Du hast die Extremstelle genommen.", "Wann wird y gleich 0?", "k11.def-bereich"]]), { unit: "m" }))],
      `Bei y = ${L} − 2x: Wann wird y gleich 0?`, `0 < x < ${fmt(L / 2)}.`, [wl("Bedingung", `y = ${L} − 2x > 0 ergibt x < ${fmt(L / 2)}.`), wl("Ergebnis", `0 < x < ${fmt(L / 2)}.`)]);
    return { context: "ziel2-zaun", steps: [
      { ...s1, hintRetry: `Die drei Zaunstücke sind zwei Seiten x und eine Seite y. Zusammen ergeben sie ${L} m.` },
      { ...s2, hintRetry: `Setze y = ${L} − 2x in x · y ein: x · (${L} − 2x). Multipliziere dann aus.` },
      { ...s3, hintRetry: `y = ${L} − 2x wird 0, wenn 2x = ${L} ist.` },
    ] };
  }
  // Rechteck mit Ecke auf einer Geraden
  const m = pick(rng, [1, 2, 3, 4]), k = pick(rng, [2, 3, 4, 5]), n = 2 * m * k;
  const line: Poly = [n, -m];
  const A: Poly = [0, n, -m];
  const head: Content[] = [text(`Ein Rechteck liegt im ersten Quadranten. Eine Ecke ist der Ursprung O(0 | 0), die Seiten liegen auf den Achsen. Die gegenüberliegende Ecke P(u | h) liegt auf der Geraden y = ${polyTextV(line, "x")}. Die Breite ist u, die Höhe h.`)];
  const s1 = step("Drücke die Höhe durch u aus.", [...head, text("h = ", tv(pinV(line, "u"), "u", { mistakes: [
    { term: pinV([n, m], "u"), message: "Die Gerade fällt: Das Vorzeichen vor u stimmt nicht.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast das Vorzeichen der Steigung vertauscht." },
    { term: pinV([0, -m], "u"), message: "Der Achsenabschnitt der Geraden fehlt.", tag: "Achsenabschnitt", code: "k11.nb-umstellen", why: "Du hast den Summanden ohne u weggelassen." }] }))],
    `Die Gerade ist y = ${polyTextV(line, "x")}. Welchen y-Wert hat sie an der Stelle u?`, `h = ${polyTextV(line, "u")}.`, [wl("Gerade", `Der y-Wert der Geraden bei x = u ist h = ${polyTextV(line, "u")}.`)]);
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`A = u · h, h = ${polyTextV(line, "u")}.`), text("A(u) = ", tv(pinV(A, "u"), "u", { mistakes: [
    { term: pinV(line, "u"), message: "Das ist die Höhe h, nicht der Flächeninhalt. Multipliziere mit u.", tag: "nur h", code: "k11.zielgroesse-falsch", why: "Du hast nur die Höhe hingeschrieben." },
    { term: `u(${n}+${m}u)`, message: "Setze h = " + polyTextV(line, "u") + " ein: Das Vorzeichen bleibt.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast beim Einsetzen das Vorzeichen geändert." }] }))],
    `Setze h = ${polyTextV(line, "u")} in A = u · h ein. Was wird daraus?`, `A(u) = ${polyTextV(A, "u")}.`, [wl("Einsetzen", `A(u) = u · (${polyTextV(line, "u")}).`), wl("Ausmultiplizieren", `A(u) = ${polyTextV(A, "u")}.`)]);
  const s3 = step("Bestimme den Definitionsbereich.", [...head, disp(`A(u)=u(${polyTex(line, { v: "u" })})`), text("Es gilt 0 < u < ", nn(n / m, numMist(n / m, [[n, "Die Breite endet dort, wo die Gerade die x-Achse schneidet (h = 0).", "Du hast den y-Achsenabschnitt genommen.", "Löse h = 0 nach u.", "k11.def-bereich"], [k, "Das ist die Stelle des größten Flächeninhalts, nicht die Grenze des Bereichs.", "Du hast die Extremstelle genommen.", "Wann wird h gleich 0?", "k11.def-bereich"]])))],
    `Bei h = ${polyTextV(line, "u")}: Wann wird h gleich 0?`, `0 < u < ${fmt(n / m)}.`, [wl("Bedingung", `h = ${polyTextV(line, "u")} > 0 ergibt u < ${fmt(n / m)}.`), wl("Ergebnis", `0 < u < ${fmt(n / m)}.`)]);
  return { context: "ziel2-gerade", steps: [
    { ...s1, hintRetry: `Setze in y = ${polyTextV(line, "x")} für x die Variable u ein. Der y-Wert ist dann h.` },
    { ...s2, hintRetry: `Mit h = ${polyTextV(line, "u")} wird A = u · h zu u · (${polyTextV(line, "u")}). Multipliziere aus.` },
    { ...s3, hintRetry: `h = ${polyTextV(line, "u")} wird 0, wenn die Gerade die x-Achse schneidet.` },
  ] };
}

/** Pappen a × b mit ganzzahligen Lösungen von V′ = 0 (12x² − 4(a + b)x + ab = 0), Lösung x1 < min/2 */
function pappenPaare(): { a: number; b: number; x1: number; x2: number }[] {
  const out: { a: number; b: number; x1: number; x2: number }[] = [];
  for (let a = 6; a <= 60; a++) for (let b = 6; b <= a; b++) {
    const D = 16 * (a + b) ** 2 - 48 * a * b;
    const r = Math.round(Math.sqrt(D));
    if (r * r !== D) continue;
    const x1 = (4 * (a + b) - r) / 24, x2 = (4 * (a + b) + r) / 24;
    if (Number.isInteger(x1) && Number.isInteger(x2) && x1 > 0 && x1 < b / 2 && x2 >= b / 2) out.push({ a, b, x1, x2 });
  }
  return out;
}
export const PAPPEN = pappenPaare();

function zielL3(rng: Rng) {
  if (coin(rng)) {
    const p = pick(rng, PAPPEN.filter((q) => q.a <= 48));
    const flip = coin(rng);
    const a = flip ? p.b : p.a, b = flip ? p.a : p.b;
    const ctx = pick(rng, Math.min(a, b) < 30 ? ["Stiftebox", "Schmuckkästchen", "Geschenkbox"] : ["Pappschachtel", "Verpackung", "Bastelschachtel"]);
    const V: Poly = trim([0, a * b, -2 * (a + b), 4]);
    const head: Content[] = [text(`Aus einem rechteckigen Karton (${a} cm × ${b} cm) entsteht eine oben offene Schachtel (${ctx}): An jeder Ecke wird ein Quadrat der Seite x herausgeschnitten, dann werden die Seiten hochgeklappt.`), pappeFig(a, b)];
    const s1 = step("Stelle die Volumenformel auf.", [...head, text("V(x) = ", tf(`x(${a}-2x)(${b}-2x)`, { mistakes: [
      { term: `x(${a}-x)(${b}-x)`, message: "An jeder Seite wird x zweimal abgeschnitten: Wie lang ist die Grundseite dann?", tag: "nur einmal x", code: "k11.nb-umstellen", why: "Du hast nur einmal x abgezogen." },
      { term: `(${a}-2x)(${b}-2x)`, message: "Das ist die Grundfläche. Das Volumen ist Grundfläche mal Höhe.", tag: "Höhe vergessen", code: "k11.zielgroesse-falsch", why: "Du hast die Höhe x nicht mit multipliziert." }], fraction: true }))],
      `Aus ${a} cm × ${b} cm wird an jeder Ecke x herausgeschnitten. Wie lang bleiben die beiden Grundseiten?`, `V(x) = x(${a} − 2x)(${b} − 2x).`, [wlShow("Skizze", `Die Skizze zeigt den Karton (${a} cm × ${b} cm) mit den herausgeschnittenen Quadraten der Seite x.`, [pappeFig(a, b)]), wl("Grundfläche", `Länge ${a} − 2x, Breite ${b} − 2x.`), wl("Volumen", `V(x) = x(${a} − 2x)(${b} − 2x).`)]);
    const s2 = step("Multipliziere aus.", [...head, disp(`V(x)=x(${a}-2x)(${b}-2x)`), text("V(x) = ", nn(4, numMist(4, [[-4, "Das Vorzeichen des x³-Gliedes: (−2x) · (−2x) · x ist positiv.", "Du hast das Vorzeichen vertauscht.", "Minus mal Minus ist Plus.", "k11.vorzeichen"]])), "x³ + ", nn(-2 * (a + b), numMist(-2 * (a + b), [[2 * (a + b), "Die x²-Glieder sind negativ: x · (a) · (−2x) usw.", "Du hast das Vorzeichen vergessen.", "Multipliziere vorsichtig mit Minus.", "k11.vorzeichen"], [-(a + b), "Die Faktoren −2x und x ergeben −2 · (Zahl) · x²: Der Faktor 2 bleibt.", "Du hast den Faktor 2 vergessen.", "Multipliziere beide Klammern einzeln.", "k11.ausmultiplizieren"]])), "x² + ", nn(a * b, numMist(a * b, [[-a * b, "Das Produkt der beiden Zahlen in den Klammern ist positiv.", "Du hast das Vorzeichen vertauscht.", "Zahl mal Zahl.", "k11.vorzeichen"]])), "x")],
      `Multipliziere (${a} − 2x)(${b} − 2x) zuerst aus. Was ergibt sich dann mit x?`, `V(x) = ${polyTextV(V, "x")}.`, [wl("Klammern", `(${a} − 2x)(${b} − 2x) = ${polyTextV(trim([a * b, -2 * (a + b), 4]), "x")}.`), wl("Mit x", `V(x) = ${polyTextV(V, "x")}.`)]);
    const lim = Math.min(a, b) / 2;
    const s3 = step("Bestimme den Definitionsbereich.", [...head, disp(`V(x)=${polyTex(V)}`), text("Es gilt 0 < x < ", nn(lim, numMist(lim, [[Math.min(a, b), "Von beiden Seiten werden x abgeschnitten: Die Seite muss größer als 2x bleiben.", "Du hast die ganze Seite genommen.", "Wann wird die kürzere Seite gleich 0?", "k11.def-bereich"], [Math.max(a, b) / 2, "Die kürzere Seite begrenzt x.", "Du hast die längere Seite genommen.", "Welche Seite wird zuerst 0?", "k11.def-bereich"]]), { unit: "cm" }))],
      `Von ${a} cm und ${b} cm werden je 2x abgeschnitten. Welche Seite wird zuerst 0?`, `0 < x < ${fmt(lim)}.`, [wl("Bedingung", `${Math.min(a, b)} − 2x > 0 ergibt x < ${fmt(lim)}.`)]);
    return { context: "ziel3-pappe", steps: [
      { ...s1, hintRetry: `An den Seiten ${a} cm und ${b} cm werden je zwei Stücke x abgeschnitten. Die Grundseiten sind also ${a} − 2x und ${b} − 2x.` },
      { ...s2, hintRetry: `Multipliziere die vier Paare: ${a} · ${b}, ${a} · (−2x), (−2x) · ${b} und (−2x) · (−2x). Fasse danach gleiche Potenzen zusammen.` },
      { ...s3, hintRetry: `Die kürzere Seite ist ${Math.min(a, b)} cm. Sie wird 0, wenn 2x = ${Math.min(a, b)} ist.` },
    ] };
  }
  const V0 = pick(rng, [4, 32, 108, 256]);
  const ctx = pick(rng, ["Aquarium", "Sandkasten", "Regentonne", "Schachtel", "Kiste"]);
  const head: Content[] = [text(`${ein(ctx)} ohne Deckel hat eine quadratische Grundfläche (Seite x) und die Höhe h. Das Volumen ist ${V0} dm³.`), { t: "figure", width: 12, height: 8, items: [{ k: "cuboid", at: [2.5, 2], a: 5, b: 5, c: 4, labels: { a: "x", b: "x", c: "h" }, open: true }] } as Content];
  const O: Poly = [0, 0, 1];
  const s1 = step("Drücke h durch x aus.", [...head, text("h = ", tv(`${V0}/x²`, "x", { mistakes: [
    { term: `${V0}/x`, message: "Das Volumen ist Grundfläche mal Höhe: x² · h = V.", tag: "nb falsch", code: "k11.nb-umstellen", why: "Du hast die Grundfläche x statt x² genommen." },
    { term: `${V0}x²`, message: "Um h zu erhalten, musst du durch die Grundfläche teilen.", tag: "multipliziert", code: "k11.nb-umstellen", why: "Du hast mit x² multipliziert statt dividiert." }] }))],
    `Das Volumen ist ${V0} dm³. Welche Grundfläche hat der Körper mit Seite x?`, `h = ${V0}/x².`, [wl("Volumen", `x² · h = ${V0}.`, `x^{2}\\cdot h=${V0}`), wl("Umstellen", `h = ${V0}/x².`)]);
  const s2 = step("Bilde die Zielfunktion für die Oberfläche.", [...head, text(`Die Oberfläche besteht aus dem Boden (x²) und vier Seitenflächen (x · h). h = ${V0}/x².`), text("O(x) = ", tv(`x²+${4 * V0}/x`, "x", { mistakes: [
    { term: `x²+${V0 * 2}/x`, message: "Es gibt vier Seitenflächen, jede hat den Inhalt x · h.", tag: "zwei Seiten", code: "k11.nb-umstellen", why: "Du hast nur zwei Seitenflächen gezählt." },
    { term: `2x²+${4 * V0}/x`, message: "Der Körper hat keinen Deckel: Es gibt nur einen Boden.", tag: "Deckel", code: "k11.nb-umstellen", why: "Du hast Boden und Deckel gezählt." }] }))],
    `Boden x², vier Seiten je x · h, V = ${V0} dm³. Was ergibt 4 · x · h nach dem Einsetzen?`, `O(x) = x² + ${4 * V0}/x.`, [wl("Teile", "Boden x², vier Seiten je x · h."), wl("Einsetzen", `4 · x · ${V0}/x² = ${4 * V0}/x.`), wl("Ergebnis", `O(x) = x² + ${4 * V0}/x.`)]);
  const s3 = step("Bestimme den Definitionsbereich.", [...head, disp(`O(x)=x^{2}+\\frac{${4 * V0}}{x}`), text("Der Definitionsbereich ist ", selFixed(["x > 0", "x ≥ 0", "beliebig (x ∈ ℝ)"], 0, (i) => i === 1 ? "Bei x = 0 wäre der Boden nicht vorhanden: Die Seite x muss echt größer als 0 sein." : "Eine Seitenlänge kann nicht negativ oder 0 sein: x > 0.", { tag: "Definitionsbereich", code: "k11.def-bereich" }), ".")],
    `x ist die Seitenlänge des Bodens mit V = ${V0} dm³. Welche Werte kann eine Länge annehmen?`, "x > 0: x ist eine Seitenlänge; nach oben gibt es keine Grenze.",
    [wl("Seitenlänge", "x ist eine Länge, also x > 0."), wl("Obergrenze", "Nach oben ist x nicht begrenzt: Für jedes x > 0 liefert h = V/x² eine zulässige Höhe.")]);
  void O;
  return { context: "ziel3-offen", steps: [
    { ...s1, hintRetry: `Das Volumen ist Grundfläche mal Höhe: x² · h = ${V0}. Teile beide Seiten durch x².` },
    { ...s2, hintRetry: `Setze h = ${V0}/x² in 4 · x · h ein und schreibe das Ergebnis als einen Bruch. Der Boden x² kommt anschließend dazu.` },
    s3,
  ] };
}
extremwertBlocks.push(blk("extremwert-zielfunktion-aufstellen", (level, rng) => (level === 1 ? zielL1(rng) : level === 2 ? zielL2(rng) : zielL3(rng))));

/** Pappe mit herausgeschnittenen Quadraten */
function pappeFig(a: number, b: number): Content {
  const W = 11, H = Math.max(5, Math.min(9, Math.round((11 * b) / a))), x0 = 1.5, y0 = 1, q = 1.4;
  const items: Fig["items"] = [{ k: "polygon", points: [[x0, y0], [x0 + W, y0], [x0 + W, y0 + H], [x0, y0 + H]], sideLabels: [`${a} cm`, `${b} cm`, null, null] }];
  ([[x0, y0], [x0 + W - q, y0], [x0 + W - q, y0 + H - q], [x0, y0 + H - q]] as [number, number][]).forEach(([px, py], i) => items.push({ k: "polygon", points: [[px, py], [px + q, py], [px + q, py + q], [px, py + q]], hatch: true, ...(i === 0 ? { label: "x" } : {}) }));
  return { t: "figure", width: W + 4, height: H + 3, items };
}
export { pappeFig };

// ===========================================================================
// 34. extremwert-zahlenprobleme

/** Variante: 2x + y = S, Produkt x · y groß: x = S/4, y = S/2 (die Zahlen sind verschieden) */
function zahlL1b(rng: Rng) {
  const S = pick(rng, [12, 16, 20, 24, 28, 32, 40, 48]);
  const P: Poly = [0, S, -2], d = derive(P), x0 = S / 4, y0 = S / 2;
  const head: Content[] = [text(pick(rng, [`Zwei Zahlen x und y erfüllen 2x + y = ${S}. Ihr Produkt soll möglichst groß sein.`, `Für zwei Zahlen x und y gilt 2x + y = ${S}. Das Produkt x · y soll möglichst groß werden.`]))];
  const s1 = step("Drücke y durch x aus.", [...head, text("y = ", tv(pinV([S, -2]), "x", { mistakes: [{ term: `${S}-x`, message: "Stelle 2x + y = " + S + " nach y um: Auch der Faktor 2 wandert mit.", tag: "Faktor 2 vergessen", code: "k11.nb-umstellen", why: "Du hast 2x wie x behandelt." }, { term: `${S}+2x`, message: "Das Vorzeichen von 2x wechselt beim Umstellen.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast das Vorzeichen nicht gewechselt." }] }))], `In 2x + y = ${S}: Was bleibt für y übrig, wenn 2x auf die andere Seite wandert?`, `y = ${S} − 2x.`, [wl("Umstellen", `y = ${S} − 2x.`)]);
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`P = x · y, y = ${S} − 2x.`), text("P(x) = ", tf(pin(P), { mistakes: [{ term: `x(${S}-x)`, message: "Setze y = " + S + " − 2x ein: Der Faktor 2 bleibt.", tag: "Faktor 2 vergessen", code: "k11.nb-umstellen", why: "Du hast y = " + S + " − x eingesetzt." }], fraction: true }))], `Setze y = ${S} − 2x in P = x · y ein. Welcher Term mit x² entsteht?`, `P(x) = ${polyText0(P)}.`, [wl("Einsetzen", `P(x) = x(${S} − 2x).`), wl("Ausmultiplizieren", `P(x) = ${polyText0(P)}.`)]);
  const s3 = stelleStep("P", "x", d, [x0], [disp(`P(x)=${polyTex(P)}\\qquad P'(x)=${polyTex(d)}`)]);
  const s4 = step("Gib die beiden Zahlen an.", [text(`P′(x) = 0 ergibt x = ${fmt(x0)}; y = ${S} − 2x.`), text("Die beiden Zahlen sind x = ", nn(x0, numMist(x0, [[y0, "Das ist die zweite Zahl y. Die Extremstelle x steht oben.", "Du hast y und x vertauscht.", "Rechne y aus der Nebenbedingung.", "k11.nur-x"]])), " und y = ", nn(y0, numMist(y0, [[x0, "Setze x in y = " + S + " − 2x ein.", "Du hast x noch einmal genommen.", "Rechne y aus.", "k11.nur-x"]])), ".")], `y = ${S} − 2x: Welche Zahl ergibt sich für x = ${fmt(x0)}?`, `x = ${fmt(x0)}, y = ${fmt(y0)}.`, [wl("Zweite Zahl", `y = ${S} − 2 · ${fmt(x0)} = ${fmt(y0)}.`)]);
  return { context: "zahl1b", steps: [
    { ...s1, hintRetry: `In 2x + y = ${S} bringst du 2x auf die andere Seite. Das Vorzeichen von 2x wechselt dabei.` },
    { ...s2, hintRetry: `Setze y = ${S} − 2x in P = x · y ein: x · (${S} − 2x). Multipliziere aus.` },
    s3,
    { ...s4, hintRetry: `Setze x = ${fmt(x0)} in y = ${S} − 2x ein. Das ergibt die zweite Zahl.` },
  ] };
}

function zahlL1(rng: Rng) {
  if (coin(rng, 0.4)) return zahlL1b(rng);
  const S = pick(rng, [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 44, 50]);
  const h = S / 2;
  const P: Poly = [0, S, -1];
  const head: Content[] = [text(pick(rng, [`Zwei Zahlen x und y haben die Summe ${S}. Ihr Produkt soll möglichst groß sein.`, `Die Summe zweier Zahlen x und y ist ${S}. Ihr Produkt soll möglichst groß werden.`, `Zerlege ${S} in zwei Summanden x und y so, dass ihr Produkt möglichst groß ist.`]))];
  const s1 = step("Drücke y durch x aus.", [...head, text("y = ", tv(`${S}-x`, "x", { mistakes: [{ term: `x-${S}`, message: "Stelle x + y = " + S + " nach y um: Das Vorzeichen von x wechselt.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast das Vorzeichen beim Umstellen nicht gewechselt." }] }))],
    `In x + y = ${S}: Was bleibt für y übrig?`, `y = ${S} − x.`, [wl("Umstellen", `x + y = ${S} ergibt y = ${S} − x.`)]);
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`P = x · y, y = ${S} − x.`), text("P(x) = ", tf(pin(P), { mistakes: [{ term: `${S}-x`, message: "Das ist y, nicht das Produkt. Multipliziere mit x.", tag: "nur y", code: "k11.zielgroesse-falsch", why: "Du hast nur die zweite Zahl hingeschrieben." }, { term: `x+${S}-x`, message: "Gefragt ist das Produkt, nicht die Summe.", tag: "Summe", code: "k11.zielgroesse-falsch", why: "Du hast addiert statt multipliziert." }], fraction: true }))],
    `Setze y = ${S} − x in P = x · y ein. Welcher Term mit x² entsteht?`, `P(x) = ${polyText0(P)}.`, [wl("Einsetzen", `P(x) = x(${S} − x).`), wl("Ausmultiplizieren", `P(x) = ${polyText0(P)}.`)]);
  const d = derive(P);
  const [c0, c1] = d;
  const s3 = stelleStep("P", "x", d, [h], [disp(`P(x)=${polyTex(P)}\\qquad P'(x)=${polyTex(d)}`)], "", `Bringe zuerst die Zahl ohne x auf die andere Seite: Was ergibt ${polyTextV([0, c1], "x")} = ${fmt(-c0)}?`);
  const s4 = step("Gib die beiden Zahlen an.", [text(`P′(x) = 0 ergibt x = ${fmt(h)}; y = ${S} − x.`), text("Die beiden Zahlen sind ", nn(h, numMist(h, [[h * h, "Gesucht sind die Zahlen, nicht das Produkt.", "Du hast das Produkt angegeben.", "Setze x in y = " + S + " − x ein.", "k11.zielgroesse-falsch"]])), " und ", nn(h, numMist(h, [[S, "Setze x = " + fmt(h) + " in y = " + S + " − x ein.", "Du hast die Summe als Zahl genommen.", "Rechne y aus.", "k11.nur-x"]])), ".")],
    `x = ${fmt(h)}: Welche zweite Zahl ergibt y = ${S} − x?`, `${fmt(h)} und ${fmt(h)}.`, [wl("Zweite Zahl", `y = ${S} − ${fmt(h)} = ${fmt(h)}.`)]);
  return { context: "zahl1", steps: [
    { ...s1, hintRetry: `In x + y = ${S} bringst du x auf die andere Seite. Das Vorzeichen von x wechselt dabei.` },
    { ...s2, hintRetry: `Setze y = ${S} − x in P = x · y ein: x · (${S} − x). Multipliziere aus.` },
    s3,
    { ...s4, hintRetry: `Setze x = ${fmt(h)} in y = ${S} − x ein. Beide Zahlen sind dann gleich.` },
  ] };
}

function zahlL2(rng: Rng) {
  if (coin(rng, 0.65)) {
    const S = pick(rng, [6, 8, 10, 12, 14, 16, 18, 20, 24, 30, 36, 40]);
    const Q: Poly = [S * S, -2 * S, 2];
    const head: Content[] = [text(pick(rng, [`Zwei Zahlen x und y haben die Summe ${S}. Die Summe ihrer Quadrate soll möglichst klein sein.`, `Die Summe zweier Zahlen x und y ist ${S}. Die Summe der beiden Quadrate soll so klein wie möglich werden.`, `Zerlege ${S} in zwei Summanden x und y so, dass x² + y² möglichst klein ist.`]))];
    const s1 = step("Drücke y durch x aus.", [...head, text("y = ", tv(`${S}-x`, "x", { mistakes: [{ term: `x-${S}`, message: "Stelle x + y = " + S + " nach y um: Das Vorzeichen von x wechselt.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast das Vorzeichen beim Umstellen nicht gewechselt." }] }))], `In x + y = ${S}: Was bleibt für y übrig?`, `y = ${S} − x.`, [wl("Umstellen", `y = ${S} − x.`)]);
    const s2 = step("Bilde die Zielfunktion.", [...head, text(`Q = x² + y², y = ${S} − x.`), text("Q(x) = ", tv(`x²+(${S}-x)²`, "x", { mistakes: [{ term: `x²+${S}-x`, message: "Auch y wird quadriert: y² = (" + S + " − x)².", tag: "Quadrat vergessen", code: "k11.nb-umstellen", why: "Du hast y nicht quadriert." }, { term: `(x+${S}-x)²`, message: "Die Quadrate werden einzeln addiert: x² + y².", tag: "Summe quadriert", code: "k11.zielgroesse-falsch", why: "Du hast die Summe quadriert." }] }))],
      `Setze y = ${S} − x in Q = x² + y² ein. Was ergibt (${S} − x)²?`, `Q(x) = x² + (${S} − x)².`, [wl("Einsetzen", `Q(x) = x² + (${S} − x)².`)]);
    const d = derive(Q);
    const s3 = step("Löse Q′(x) = 0.", [disp(`Q(x)=x^{2}+(${S}-x)^{2}=${polyTex(Q)}`), text(`Q′(x) = ${polyTextV(d, "x")} = 0 ergibt x = `, nn(S / 2, numMist(S / 2, [[-S / 2, "Prüfe das Vorzeichen der Lösung.", "Du hast das Vorzeichen vertauscht.", "Setze die Lösung in Q′ ein.", "k11.nullfaktor"], [S, "Teile am Ende noch durch den Faktor vor x.", "Du hast zu früh aufgehört.", "Setze die Lösung in Q′ ein.", "k11.halbe-loesung"]])))],
      `In Q′(x) = ${polyTextV(d, "x")} = 0: Welche Lösung liegt zwischen x = 0 und x = ${S}?`, `x = ${fmt(S / 2)}.`, [wl("Ausmultiplizieren", `Q(x) = ${polyTextV(Q, "x")}.`), wl("Ableiten", `Q′(x) = ${polyTextV(d, "x")}.`), wl("Lösen", `x = ${fmt(S / 2)}.`)]);
    const qm = 2 * (S / 2) ** 2;
    const s4 = step("Bestimme die kleinste Summe der Quadrate.", [text(`Die Zahlen sind x = ${fmt(S / 2)} und y = ${fmt(S / 2)}.`), text("Die kleinste Summe der Quadrate ist ", nn(qm, numMist(qm, [[S / 2, "Gesucht ist die Summe der Quadrate, nicht die Zahl selbst.", "Du hast die Stelle genommen.", "Quadriere beide Zahlen und addiere.", "k11.zielgroesse-falsch"], [(S / 2) ** 2, "Es gibt zwei Quadrate, die addiert werden.", "Du hast nur ein Quadrat genommen.", "Addiere beide Quadrate.", "k11.zielgroesse-falsch"]])), ".")],
      `x = ${fmt(S / 2)} und y = ${fmt(S / 2)}: Was ergibt x² + y²?`, `${fmt(qm)}.`, [wl("Einsetzen", `Q = ${fmt(S / 2)}² + ${fmt(S / 2)}² = ${fmt(qm)}.`)]);
    return { context: "zahl2-quad", steps: [
      { ...s1, hintRetry: `In x + y = ${S} bringst du x auf die andere Seite. Das Vorzeichen von x wechselt dabei.` },
      { ...s2, hintRetry: `Setze y = ${S} − x in Q = x² + y² ein: x² + (${S} − x)². Löse die Klammer dann auf.` },
      { ...s3, hintRetry: `Q′(x) = ${polyTextV(d, "x")} = 0 ist linear in x. Bringe die Zahl ohne x auf die andere Seite.` },
      { ...s4, hintRetry: `Setze x = ${fmt(S / 2)} und y = ${fmt(S / 2)} in x² + y² ein. Quadriere zuerst beide Zahlen.` },
    ] };
  }
  const S = pick(rng, [12, 16, 20, 24, 28, 32, 36, 40]);
  const P: Poly = [0, S / 2, -0.5];
  const head: Content[] = [text(pick(rng, [`Zwei Zahlen x und y erfüllen x + 2y = ${S}. Ihr Produkt soll möglichst groß sein.`, `Für zwei Zahlen x und y gilt x + 2y = ${S}. Das Produkt x · y soll möglichst groß werden.`, `Es gilt x + 2y = ${S}. Für welche Zahlen x und y wird das Produkt am größten?`]))];
  const s1 = step("Drücke y durch x aus.", [...head, text("y = ", tv(`(${S}-x)/2`, "x", { mistakes: [{ term: `${S}-x`, message: "Teile auch durch 2: x + 2y = " + S + " ergibt 2y = " + S + " − x.", tag: "Faktor 2 vergessen", code: "k11.nb-umstellen", why: "Du hast nicht durch 2 geteilt." }, { term: `(${S}+x)/2`, message: "Das Vorzeichen von x wechselt beim Umstellen.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast das Vorzeichen nicht gewechselt." }] }))], `In x + 2y = ${S}: Was bleibt für y übrig?`, `y = (${S} − x)/2.`, [wl("Umstellen", `2y = ${S} − x, also y = (${S} − x)/2.`)]);
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`P = x · y, y = (${S} − x)/2.`), text("P(x) = ", tf(pin(P), { mistakes: [{ term: `x(${S}-x)`, message: "Auch y hat den Faktor ½: y = (" + S + " − x)/2.", tag: "Faktor 2 vergessen", code: "k11.nb-umstellen", why: "Du hast die Division durch 2 vergessen." }], fraction: true }))],
    `Setze y = (${S} − x)/2 in P = x · y ein. Welcher Term entsteht?`, `P(x) = ${polyText0(P)}.`, [wl("Einsetzen", `P(x) = x · (${S} − x)/2.`), wl("Ausmultiplizieren", `P(x) = ${polyText0(P)}.`)]);
  const d = derive(P);
  const s3 = stelleStep("P", "x", d, [S / 2], [disp(`P(x)=${polyTex(P)}\\qquad P'(x)=${polyTex(d)}`)]);
  const s4 = step("Gib die beiden Zahlen an.", [text(`P′(x) = 0 ergibt x = ${fmt(S / 2)}; y = (${S} − x)/2.`), text("Die beiden Zahlen sind x = ", nn(S / 2, numMist(S / 2, [])), " und y = ", nn(S / 4, numMist(S / 4, [[S / 2, "Setze x in y = (" + S + " − x)/2 ein: Es bleibt die Hälfte.", "Du hast x noch einmal genommen.", "Rechne y aus.", "k11.nur-x"]])), ".")],
    `x = ${fmt(S / 2)}: Was ergibt y = (${S} − x)/2?`, `x = ${fmt(S / 2)}, y = ${fmt(S / 4)}.`, [wl("Zweite Zahl", `y = (${S} − ${fmt(S / 2)})/2 = ${fmt(S / 4)}.`)]);
  return { context: "zahl2-linear", steps: [
    { ...s1, hintRetry: `Aus x + 2y = ${S} folgt 2y = ${S} − x. Teile dann beide Seiten durch 2.` },
    { ...s2, hintRetry: `Setze y = (${S} − x)/2 in P = x · y ein: x · (${S} − x)/2.` },
    s3,
    { ...s4, hintRetry: `Setze x = ${fmt(S / 2)} in y = (${S} − x)/2 ein. Teile das Ergebnis durch 2.` },
  ] };
}

function zahlL3(rng: Rng) {
  const d0 = pick(rng, [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
  const mode = pick(rng, ["prod", "quad", "negsum"] as const);
  const orient = mode === "negsum" ? -1 : coin(rng) ? 1 : -1; // y = x + d oder y = x − d
  const Yt = mode === "negsum" ? `-${d0}-x` : orient > 0 ? `x+${d0}` : `x-${d0}`;
  const yTxt = mode === "negsum" ? `−${d0} − x` : `x ${orient > 0 ? "+" : "−"} ${d0}`;
  const what = mode === "quad" ? "Die Summe ihrer Quadrate soll möglichst klein sein" : mode === "prod" ? "Ihr Produkt soll möglichst klein sein" : "Ihr Produkt soll möglichst groß sein";
  const variant = coin(rng);
  const head: Content[] = [text(mode === "negsum" ? (variant ? `Zwei Zahlen x und y haben die Summe −${d0}: y = ${yTxt}. ${what}. Die Zahlen dürfen negativ sein.` : `Die Summe zweier Zahlen x und y ist −${d0}, also y = ${yTxt}. ${what}. Negative Zahlen sind erlaubt.`) : (variant ? `Zwei Zahlen unterscheiden sich um ${d0}: y = ${yTxt}. ${what}. Die Zahlen dürfen negativ sein.` : `Die Zahl y ist um ${d0} ${orient > 0 ? "größer" : "kleiner"} als x, also y = ${yTxt}. ${what}. Negative Zahlen sind erlaubt.`))];
  const P: Poly = mode === "prod" ? [0, orient * d0, 1] : mode === "quad" ? [d0 * d0, orient * 2 * d0, 2] : [0, -d0, -1];
  const name = mode === "quad" ? "Q" : "P";
  const xs = mode === "negsum" ? -d0 / 2 : (-orient * d0) / 2;
  const d = derive(P), d2 = derive(P, 2);
  const wrongSign = mode === "prod" ? `x(x${orient > 0 ? "-" : "+"}${d0})` : mode === "negsum" ? `x(${d0}-x)` : `x²+(x${orient > 0 ? "-" : "+"}${d0})²`;
  const s1 = step("Bilde die Zielfunktion.", [...head, text(`${name}(x) = `, tf(pin(P), { mistakes: mode === "quad" ? [
    { term: `x²+(${Yt})`, message: "Auch y wird quadriert: y² = (" + yTxt + ")².", tag: "Quadrat vergessen", code: "k11.nb-umstellen", why: "Du hast y nicht quadriert." },
    { term: `(x+(${Yt}))²`, message: "Die Quadrate werden einzeln addiert: x² + y².", tag: "Summe quadriert", code: "k11.zielgroesse-falsch", why: "Du hast die Summe quadriert." },
    { term: wrongSign, message: "Setze y genau so ein, wie es in der Nebenbedingung steht.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast beim Einsetzen das Vorzeichen geändert." }] : [
    { term: wrongSign, message: "Setze y genau so ein, wie es in der Nebenbedingung steht.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast beim Einsetzen das Vorzeichen geändert." },
    { term: `x+(${Yt})`, message: "Gefragt ist das Produkt, nicht die Summe.", tag: "Summe", code: "k11.zielgroesse-falsch", why: "Du hast addiert statt multipliziert." }], fraction: true }))],
    `In ${name}(x) mit y = ${yTxt}: Welcher Term entsteht beim Einsetzen?`, `${name}(x) = ${polyText0(P)}.`, [wl("Einsetzen", mode === "quad" ? `Q(x) = x² + (${yTxt})².` : `P(x) = x(${yTxt}).`), wl("Ausmultiplizieren", `${name}(x) = ${polyText0(P)}.`)]);
  const s2 = stelleStep(name, "x", d, [xs], [disp(`${name}(x)=${polyTex(P)}\\qquad ${name}'(x)=${polyTex(d)}`)]);
  const ans2 = d2[0] > 0 ? 1 : 0;
  const s3 = step(`Bestimme ${name}″ und die Art des Extremums.`, [disp(`${name}'(x)=${polyTex(d)}`), text(`${name}″(x) = `, nn(d2[0], numMist(d2[0], [[d[1] ?? null, `Das ist der Faktor vor x in ${name}′. Leite noch einmal ab.`, `Du hast ${name}′ statt ${name}″ genommen.`, `Leite ${name}′ noch einmal ab.`, "k11.zweimal-abgeleitet"]])), ", also ein ", maxMinGap(ans2, name), ".")],
    `Leite ${polyTextV(d, "x")} noch einmal ab. Was sagt das Vorzeichen von ${name}″?`, `${name}″(x) = ${fmt(d2[0])} ${d2[0] > 0 ? "> 0: Minimum" : "< 0: Maximum"}.`, [wl("Zweite Ableitung", `${name}″(x) = ${fmt(d2[0])}.`), wl("Schluss", d2[0] > 0 ? `${name}″ > 0 heißt Minimum.` : `${name}″ < 0 heißt Maximum.`)]);
  const y = mode === "negsum" ? -d0 - xs : xs + orient * d0;
  const s4 = step("Gib die beiden Zahlen an.", [text(`${name}′(x) = 0 ergibt x = ${fmt(xs)}; y = ${yTxt}.`), text("Die Zahlen sind x = ", nn(xs, numMist(xs, [[y, "Das ist die zweite Zahl y. Die Extremstelle x steht oben.", "Du hast y und x vertauscht.", "Rechne y aus der Nebenbedingung.", "k11.nur-x"]])), " und y = ", nn(y, numMist(y, [[xs, `Setze x in y = ${yTxt} ein.`, "Du hast x noch einmal genommen.", "Rechne y aus.", "k11.nur-x"], [-y, "Achte auf das Vorzeichen bei der Nebenbedingung.", "Du hast das Vorzeichen vertauscht.", "Rechne y aus.", "k11.vz"]])), ".")],
    `x = ${fmt(xs)}: Was ergibt y = ${yTxt}?`, `x = ${fmt(xs)}, y = ${fmt(y)}.`, [wl("Zweite Zahl", `y = ${mode === "negsum" ? `−${d0} − (${fmt(xs)})` : `${fmt(xs)} ${orient > 0 ? "+" : "−"} ${d0}`} = ${fmt(y)}.`)]);
  return { context: `zahl3-${mode}`, steps: [
    { ...s1, hintRetry: mode === "quad" ? `Setze y = ${yTxt} in Q = x² + y² ein: x² + (${yTxt})². Löse die Klammer dann auf.` : `Setze y = ${yTxt} in P = x · y ein: x · (${yTxt}). Multipliziere aus.` },
    s2,
    s3,
    { ...s4, hintRetry: `Setze x = ${fmt(xs)} in y = ${yTxt} ein. Das ergibt die zweite Zahl.` },
  ] };
}
extremwertBlocks.push(blk("extremwert-zahlenprobleme", (level, rng) => (level === 1 ? zahlL1(rng) : level === 2 ? zahlL2(rng) : zahlL3(rng))));

// ===========================================================================
// 35. extremwert-rechteck-zaun


function zaun1(rng: Rng) {
  const U = pick(rng, [12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 64, 72, 76, 84, 88, 96, 100]), h = U / 2, x0 = U / 4;
  const ctx = ctxBySize(rng, U);
  const A: Poly = [0, h, -1];
  const head: Content[] = [text(`${rect(ctx)} wird mit ${U} m Zaun rundum begrenzt. Seiten x und y; der Flächeninhalt soll möglichst groß sein.`), zaunFig("frei")];
  const s1 = step("Drücke y durch x aus.", [...head, text("y = ", tv(`${h}-x`, "x", { mistakes: [{ term: `${U}-x`, message: "Der Umfang ist 2x + 2y: Teile durch 2, bevor du nach y umstellst.", tag: "Umfang nicht halbiert", code: "k11.nb-umstellen", why: "Du hast den Umfang nicht durch 2 geteilt." }, { term: `${U}-2x`, message: "Es gibt zwei Seiten der Länge y: 2x + 2y = " + U + " ergibt y = " + h + " − x.", tag: "zwei y", code: "k11.nb-umstellen", why: "Du hast nur ein y gezählt." }] }))],
    `Der Umfang ist ${U} m, also 2x + 2y. Was folgt für y?`, `y = ${h} − x.`, [wlShow("Skizze", `Die Skizze zeigt die rechteckige Fläche mit den Seiten x und y (Umfang ${U} m).`, [zaunFig("frei")]), wl("Umfang", `2x + 2y = ${U}.`), wl("Umstellen", `y = ${h} − x.`)]);
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`A = x · y, y = ${h} − x.`), text("A(x) = ", tv(pinV(A), "x", { mistakes: [{ term: `${h}-x`, message: "Das ist die Seite y, nicht der Flächeninhalt. Multipliziere mit x.", tag: "nur y", code: "k11.zielgroesse-falsch", why: "Du hast nur die zweite Seite hingeschrieben." }, { term: `2x+2(${h}-x)`, message: "Gefragt ist die Fläche, nicht der Umfang.", tag: "Umfang", code: "k11.zielgroesse-falsch", why: "Du hast den Umfang genommen." }] }))],
    `Setze y = ${h} − x in A = x · y ein. Welcher Term entsteht?`, `A(x) = ${polyText0(A)}.`, [wl("Einsetzen", `A(x) = x(${h} − x).`), wl("Ausmultiplizieren", `A(x) = ${polyText0(A)}.`)]);
  const d = derive(A);
  const s3 = stelleStep("A", "x", d, [x0], [disp(`A(x)=${polyTex(A)}\\qquad A'(x)=${polyTex(d)}`)], "m");
  const s4 = step("Berechne die zweite Seite.", [text(`x = ${fmt(x0)} m; y = ${h} − x.`), text("y = ", nu(x0, "m", [[U - x0, "Setze x in y = " + h + " − x ein.", "Du hast mit dem ganzen Umfang gerechnet.", "Rechne y aus.", "k11.nur-x"]]))],
    `x = ${fmt(x0)} m: Was ergibt y = ${h} − x?`, `y = ${fmt(x0)} m.`, [wl("Einsetzen", `y = ${h} m − ${fmt(x0)} m = ${fmt(x0)} m.`)]);
  const s5 = step("Berechne den größten Flächeninhalt.", [text(`x = ${fmt(x0)} m, y = ${fmt(x0)} m.`), text("A = ", nu(x0 * x0, "m²", [[x0 * 4, "Das ist der Umfang, nicht der Flächeninhalt.", "Du hast den Umfang berechnet.", "Flächeninhalt: x · y.", "k11.zielgroesse-falsch"], [2 * x0, "Flächeninhalt: Multipliziere x mit y.", "Du hast addiert.", "Multipliziere beide Seiten.", "k11.zielgroesse-falsch"]]))],
    `x = ${fmt(x0)} m und y = ${fmt(x0)} m: Was ergibt x · y?`, `A = ${fmt(x0 * x0)} m².`, [wl("Einsetzen", `A = ${fmt(x0)} m · ${fmt(x0)} m = ${fmt(x0 * x0)} m².`)]);
  return { context: "zaun1-" + ctx, steps: [
    { ...s1, hintRetry: `Der Umfang ist 2x + 2y = ${U}. Teile zuerst durch 2, dann bleibt x + y = ${h}.` },
    { ...s2, hintRetry: `Setze y = ${h} − x in A = x · y ein: x · (${h} − x). Multipliziere aus.` },
    s3,
    { ...s4, hintRetry: `Setze x = ${fmt(x0)} m in y = ${h} − x ein. Subtrahiere die Zahl von ${h}.` },
    { ...s5, hintRetry: `Multipliziere die beiden Seiten: ${fmt(x0)} m · ${fmt(x0)} m.` },
  ] };
}

function zaun2(rng: Rng) {
  const L = pick(rng, [24, 32, 40, 48, 60, 72, 80, 96, 100, 120]), x0 = L / 4, y0 = L / 2;
  const ctx = ctxBySize(rng, L);
  const wallK = pick(rng, [["an einer Mauer", "Mauer"], ["an einem Bach", "Bach"], ["an der Hauswand", "Hauswand"]]);
  const wall = wallK[0];
  const A: Poly = [0, L, -2];
  const head: Content[] = [text(`${ein(ctx)} liegt ${wall} und wird an den drei anderen Seiten mit ${L} m Zaun begrenzt. Der Flächeninhalt soll möglichst groß sein.`), zaunFig("mauer", wallK[1])];
  const s1 = step("Drücke y durch x aus.", [...head, text("y = ", tv(pinV([L, -2]), "x", { mistakes: [{ term: `${L}-x`, message: "Zähle alle Zaunstücke: Wie oft kommt x vor?", tag: "x nur einmal", code: "k11.nb-umstellen", why: "Du hast nur ein Stück der Länge x gezählt." }, { term: `${L}+2x`, message: "Das Vorzeichen von 2x wechselt beim Umstellen.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast das Vorzeichen nicht gewechselt." }] }))],
    `Der Zaun ist ${L} m lang, also 2x + y = ${L}. Was folgt für y?`, `y = ${L} − 2x.`, [wlShow("Skizze", `Die Skizze zeigt den Zaun (${L} m) und die Seite ohne Zaun (${wallK[1]}).`, [zaunFig("mauer", wallK[1])]), wl("Zaunstücke", `2x + y = ${L}.`), wl("Umstellen", `y = ${L} − 2x.`)]);
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`A = x · y, y = ${L} − 2x.`), text("A(x) = ", tv(pinV(A), "x", { mistakes: [{ term: `x(${L}-x)`, message: "Zähle alle Zaunstücke: Wie oft kommt x vor?", tag: "falsche Nebenbedingung", code: "k11.nb-umstellen", why: "Du hast y = " + L + " − x eingesetzt." }, { term: `${L}-2x`, message: "Das ist die Seite y, nicht der Flächeninhalt. Multipliziere mit x.", tag: "nur y", code: "k11.zielgroesse-falsch", why: "Du hast nur die zweite Seite hingeschrieben." }] }))],
    `Setze y = ${L} − 2x in A = x · y ein. Welcher Term entsteht?`, `A(x) = ${polyText0(A)}.`, [wl("Einsetzen", `A(x) = x(${L} − 2x).`), wl("Ausmultiplizieren", `A(x) = ${polyText0(A)}.`)]);
  const d = derive(A), d2 = derive(A, 2);
  const s3 = step("Bilde A′.", [disp(`A(x)=${polyTex(A)}`), text("A′(x) = ", tv(pinV(d), "x", { mistakes: dMist(A, "x") }))], `In A(x) = ${polyText0(A)}: Welcher Exponent wird beim Ableiten zum Faktor?`, `A′(x) = ${polyText0(d)}.`, [wl("Ableiten", "Exponent als Faktor, Exponent um 1 kleiner.", fxV("A'", d, "x"))]);
  const s4 = stelleStep("A", "x", d, [x0], [disp(`A'(x)=${polyTex(d)}`)], "m");
  const s5 = step("Prüfe die Art des Extremums.", [disp(`A'(x)=${polyTex(d)}`), text("A″(x) = ", nn(d2[0], numMist(d2[0], [[d[1] ?? null, "Das ist der Faktor vor x in A′. Leite noch einmal ab.", "Du hast A′ statt A″ genommen.", "Leite A′ noch einmal ab.", "k11.zweimal-abgeleitet"]])), ", also ein ", maxMinGap(0, "A"), ".")],
    `Leite ${polyText0(d)} noch einmal ab. Was sagt das Vorzeichen von A″?`, `A″(x) = ${fmt(d2[0])} < 0: Maximum.`, [wl("Zweite Ableitung", `A″(x) = ${fmt(d2[0])}.`), wl("Schluss", "A″ < 0 heißt Maximum.")]);
  const s6 = step("Gib Seiten und Flächeninhalt an.", [text(`x = ${fmt(x0)} m; y = ${L} − 2x.`), text("x = ", nu(x0, "m"), ", y = ", nu(y0, "m", [[x0, "Setze x in y = " + L + " − 2x ein.", "Du hast x noch einmal genommen.", "Rechne y aus.", "k11.nur-x"]]), ", A = ", nu(x0 * y0, "m²", [[x0 * y0 * 2, "Flächeninhalt: x · y.", "Du hast doppelt gerechnet.", "Multipliziere x mit y.", "k11.zielgroesse-falsch"], [2 * x0 + y0, "Das ist die Zaunlänge, nicht der Flächeninhalt.", "Du hast die Längen addiert.", "Multipliziere x mit y.", "k11.zielgroesse-falsch"]]))],
    `x = ${fmt(x0)} m: Was ergibt y = ${L} − 2x?`, `x = ${fmt(x0)} m, y = ${fmt(y0)} m, A = ${fmt(x0 * y0)} m².`, [wl("y", `y = ${L} m − 2 · ${fmt(x0)} m = ${fmt(y0)} m.`), wl("Fläche", `A = ${fmt(x0)} m · ${fmt(y0)} m = ${fmt(x0 * y0)} m².`)]);
  return { context: "zaun2-" + ctx, steps: [
    { ...s1, hintRetry: `Drei Zaunstücke ergeben 2x + y = ${L}. Bringe 2x auf die andere Seite.` },
    { ...s2, hintRetry: `Setze y = ${L} − 2x in A = x · y ein: x · (${L} − 2x). Multipliziere aus.` },
    { ...s3, hintRetry: `${firstDerivStep(A)} Leite die übrigen Summanden genauso ab.` },
    s4,
    { ...s5, hintRetry: `Leite A′ noch einmal ab: Aus dem Summanden mit x wird seine Zahl, der Summand ohne x fällt weg.` },
    { ...s6, hintRetry: `Setze x = ${fmt(x0)} m in y = ${L} − 2x ein. Danach multiplizierst du x und y.` },
  ] };
}

function zaun3(rng: Rng) {
  const L = pick(rng, [36, 60, 72, 96, 120, 144, 180, 240]), x0 = L / 6, y0 = L / 4;
  const ctx = ctxBySize(rng, L);
  const A: Poly = [0, L / 2, -1.5];
  const head: Content[] = [text(pick(rng, [`${ein(ctx)} (rechteckig) wird durch einen Mittelzaun in zwei gleiche Teile geteilt (drei Zaunstücke der Länge x, zwei der Länge y). Insgesamt sind ${L} m Zaun vorhanden.`, `Für ${akk(ctx)} stehen ${L} m Zaun bereit: rundherum und ein Mittelzaun (drei Stücke der Länge x, zwei der Länge y). Der Flächeninhalt soll möglichst groß werden.`, `${ein(ctx)} soll rechteckig angelegt und durch einen Zaun in der Mitte geteilt werden (drei Zaunstücke der Länge x, zwei der Länge y). Es gibt ${L} m Zaun.`])), zaunFig("mittel")];
  const s1 = step("Bilde die Zielfunktion A(x).", [...head, text("A(x) = ", tv(pinV(A), "x", { mistakes: [{ term: `x(${L}-2x)`, message: "Zähle alle Zaunstücke: 3x + 2y = " + L + ". Stelle nach y um.", tag: "falsche Nebenbedingung", code: "k11.nb-umstellen", why: "Du hast zu wenige Stücke der Länge x gezählt." }, { term: `x(${L}-3x)`, message: "2y = " + L + " − 3x: Teile durch 2, um y zu erhalten.", tag: "Faktor 2 vergessen", code: "k11.nb-umstellen", why: "Du hast nicht durch 2 geteilt." }] }))],
    `3x + 2y = ${L}: Was folgt für y?`, `A(x) = ${polyText0(A)}.`, [wlShow("Skizze", `Die Skizze zeigt die Fläche mit Mittelzaun: drei Stücke der Länge x und zwei der Länge y (${L} m Zaun).`, [zaunFig("mittel")]), wl("Nebenbedingung", `3x + 2y = ${L}, also y = (${L} − 3x)/2.`), wl("Einsetzen", `A(x) = x · (${L} − 3x)/2 = ${polyText0(A)}.`)]);
  const d = derive(A);
  const s2 = step("Bestimme die Extremstelle.", [disp(`A(x)=${polyTex(A)}`), text("A′(x) = 0 ergibt x = ", nn(x0, numMist(x0, [[L / 3, "Teile am Ende durch den Faktor vor x: A′(x) = " + polyTextV(d, "x") + ".", "Du hast zu früh aufgehört.", "Setze die Lösung in A′ ein.", "k11.halbe-loesung"], [L / 4, "Prüfe die Ableitung: Der Faktor vor x ist 3.", "Du hast falsch abgeleitet.", "Leite A(x) noch einmal ab.", "k11.ableitung-potenz"]]), { unit: "m" }))],
    `A hat Grad ${A.length - 1}. Wo wird die Ableitung A′ gleich 0?`, `x = ${fmt(x0)} m.`, [wl("Ableiten", `A′(x) = ${polyText0(d)}.`), wl("Lösen", `x = ${fmt(x0)}.`)]);
  const s3 = step("Bestimme Seiten und Flächeninhalt.", [text(`x = ${fmt(x0)} m; 3x + 2y = ${L}.`), text("x = ", nu(x0, "m"), ", y = ", nu(y0, "m", [[(L - x0) / 2, "Drei Stücke der Länge x: 3x + 2y = " + L + ".", "Du hast nur ein x abgezogen.", "Rechne y mit allen drei Stücken.", "k11.nb-umstellen"]]), ", A = ", nu(x0 * y0, "m²", [[2 * x0 + y0, "Flächeninhalt: x · y.", "Du hast addiert.", "Multipliziere x mit y.", "k11.zielgroesse-falsch"]]))],
    `x = ${fmt(x0)} m: Was ergibt y = (${L} − 3x)/2?`, `x = ${fmt(x0)} m, y = ${fmt(y0)} m, A = ${fmt(x0 * y0)} m².`, [wl("y", `y = (${L} m − 3 · ${fmt(x0)} m)/2 = ${fmt(y0)} m.`), wl("Fläche", `A = ${fmt(x0)} m · ${fmt(y0)} m = ${fmt(x0 * y0)} m².`)]);
  const good = `x = ${fmt(x0)} m, y = ${fmt(y0)} m, A = ${fmt(x0 * y0)} m².`;
  const w1 = `x = ${fmt(y0)} m, y = ${fmt(x0)} m, A = ${fmt(x0 * y0)} m².`, w2 = `x = ${fmt(x0)} m, y = ${fmt(y0)} m, A = ${fmt(x0 * y0)} m.`, w3 = `x = ${fmt(x0)} m, y = ${fmt(y0)} m, A = ${fmt(x0)} m².`;
  const s4 = step("Formuliere das Ergebnis.", [text("Wähle den richtigen Antwortsatz."), choice(rng, good, [w1, w2, w3], {
    [w1]: "Die Seiten x und y sind vertauscht: x ist das Stück, das dreimal vorkommt.",
    [w2]: "Der Flächeninhalt hat die Einheit m², nicht m.",
    [w3]: "Das ist die Stelle x, nicht der Flächeninhalt.",
  })], `3 · x und 2 · y: Welche Einheit hat der Flächeninhalt?`, good, [wl("Antwort", good)]);
  return { context: "zaun3-" + ctx, steps: [
    { ...s1, hintRetry: `Aus 3x + 2y = ${L} folgt 2y = ${L} − 3x. Teile durch 2 und setze y in A = x · y ein.` },
    { ...s2, hintRetry: `A′(x) = ${polyTextV(d, "x")} = 0 ist linear. Bringe die Zahl ohne x auf die andere Seite.` },
    { ...s3, hintRetry: `Setze x = ${fmt(x0)} m in y = (${L} − 3x)/2 ein. Danach multiplizierst du x und y.` },
    { ...s4, hintRetry: `Die Fläche hat die Einheit m², weil x und y in m gemessen werden. Prüfe die Einheit in jedem Satz.` },
  ] };
}
extremwertBlocks.push(blk("extremwert-rechteck-zaun", (level, rng) => (level === 1 ? zaun1(rng) : level === 2 ? zaun2(rng) : zaun3(rng))));

// ===========================================================================
// 36. extremwert-rechteck-unter-funktion

type CoordC = Extract<Content, { t: "coord" }>;
function unterFig(fn: string, xMax0: number, yMax0: number, u: number, h: number, sym: boolean, label = "f"): CoordC {
  const xStep = xMax0 <= 6 ? 1 : 2, yStep = yMax0 <= 10 ? 1 : yMax0 <= 20 ? 2 : yMax0 <= 50 ? 5 : 10;
  const xMax = Math.ceil(xMax0 / xStep) * xStep, yMax = Math.ceil(yMax0 / yStep) * yStep;
  const x0 = sym ? -u : 0;
  return {
    t: "coord", xMin: sym ? -xMax : 0, xMax, yMin: 0, yMax, xStep, yStep, yLabelEvery: yStep * (yMax / yStep > 8 ? 2 : 1),
    graphs: [{ fn, label }], polygons: [{ points: [[x0, 0], [u, 0], [u, h], [x0, h]] }], points: [{ at: [u, h], label: "P" }],
  };
}

function unterL1(rng: Rng) {
  const m = pick(rng, [1, 2, 3, 4]), k = pick(rng, [2, 3, 4, 5]), n = 2 * m * k;
  const line: Poly = [n, -m];
  const A: Poly = [0, n, -m];
  const uS = retry(() => { const v = randInt(rng, 1, 2 * k - 1); return v !== k ? v : null; });
  const fig = unterFig(pinFn(line), 2 * k + 1, n + Math.max(2, Math.round(n * 0.15)), uS, at(line, uS), false, "g");
  const head: Content[] = [text(`Ein Rechteck hat die Ecken O(0 | 0), (u | 0), P(u | h) und (0 | h). Die Ecke P liegt auf der Geraden y = ${polyTextV(line, "x")}. Der Flächeninhalt soll möglichst groß sein.`), fig];
  const s1 = step("Drücke h durch u aus.", [...head, text("h = ", tv(pinV(line, "u"), "u", { mistakes: [{ term: pinV([n, m], "u"), message: "Die Gerade fällt: Das Vorzeichen vor u stimmt nicht.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast das Vorzeichen der Steigung vertauscht." }, { term: pinV([0, -m], "u"), message: "Der Achsenabschnitt der Geraden fehlt.", tag: "Achsenabschnitt", code: "k11.nb-umstellen", why: "Du hast den Summanden ohne u weggelassen." }] }))],
    `P liegt auf y = ${polyTextV(line, "x")}. Welchen y-Wert hat die Gerade an der Stelle u?`, `h = ${polyTextV(line, "u")}.`, [wlShow("Skizze", "Die Skizze zeigt das Rechteck unter der Geraden.", [fig]), wl("Gerade", `h = ${polyTextV(line, "u")}.`)]);
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`A = u · h, h = ${polyTextV(line, "u")}.`), text("A(u) = ", tv(pinV(A, "u"), "u", { mistakes: [{ term: pinV(line, "u"), message: "Das ist die Höhe h, nicht der Flächeninhalt. Multipliziere mit u.", tag: "nur h", code: "k11.zielgroesse-falsch", why: "Du hast nur die Höhe hingeschrieben." }, { term: `u(${n}+${m}u)`, message: "Setze h = " + polyTextV(line, "u") + " ein: Das Vorzeichen bleibt.", tag: "Vorzeichen", code: "k11.nb-umstellen", why: "Du hast beim Einsetzen das Vorzeichen geändert." }] }))],
    `Setze h = ${polyTextV(line, "u")} in A = u · h ein. Welcher Term entsteht?`, `A(u) = ${polyTextV(A, "u")}.`, [wl("Einsetzen", `A(u) = u(${polyTextV(line, "u")}).`), wl("Ausmultiplizieren", `A(u) = ${polyTextV(A, "u")}.`)]);
  const d = derive(A);
  const s3 = stelleStep("A", "u", d, [k], [disp(`A(u)=${polyTex(A, { v: "u" })}\\qquad A'(u)=${polyTex(d, { v: "u" })}`)]);
  const h0 = at(line, k);
  const s4 = step("Gib den Punkt P an.", [text(`u = ${fmt(k)}; P liegt auf der Geraden y = ${polyTextV(line, "x")}.`), text("P(", nn(k, numMist(k, [[h0, "Zuerst kommt die x-Koordinate u.", "Du hast u und h vertauscht.", "Schreibe (u | h).", "k11.xy-vertauscht"]])), " | ", nn(h0, numMist(h0, [[k, "Die Höhe ist der y-Wert der Geraden bei u.", "Du hast u noch einmal genommen.", "Setze u in die Gerade ein.", "k11.nur-x"], [at(d, k), "Die Höhe berechnest du mit der Geraden, nicht mit A′.", "Du hast u in A′ eingesetzt.", "Setze u in die Geradengleichung ein.", "k11.y-in-fs"]])), ")")],
    `u = ${fmt(k)}: Was ergibt y = ${polyTextV(line, "x")} an dieser Stelle?`, `P(${fmt(k)} | ${fmt(h0)}).`, [wl("Höhe", `h = ${polyTextV(line, "x").replace(/x/g, fmt(k))} = ${fmt(h0)}.`)]);
  const s5 = step("Berechne den größten Flächeninhalt.", [text(`u = ${fmt(k)}, h = ${fmt(h0)}.`), text("A = ", nn(m * k * k, numMist(m * k * k, [[k + h0, "Flächeninhalt: u mal h.", "Du hast addiert.", "Multipliziere u mit h.", "k11.zielgroesse-falsch"], [2 * (k + h0), "Das ist der Umfang, nicht der Flächeninhalt.", "Du hast den Umfang berechnet.", "Flächeninhalt: u · h.", "k11.zielgroesse-falsch"]]), { unit: "FE" }))],
    `u = ${fmt(k)} und h = ${fmt(h0)}: Was ergibt u · h?`, `A = ${fmt(m * k * k)} FE.`, [wl("Einsetzen", `A = ${fmt(k)} · ${fmt(h0)} = ${fmt(m * k * k)} FE.`)]);
  return { context: "unter1", steps: [
    { ...s1, hintRetry: `Setze in y = ${polyTextV(line, "x")} für x die Variable u ein. Der y-Wert ist die Höhe h.` },
    { ...s2, hintRetry: `Mit h = ${polyTextV(line, "u")} wird A = u · h zu u · (${polyTextV(line, "u")}). Multipliziere aus.` },
    s3,
    { ...s4, hintRetry: `Setze u = ${fmt(k)} in y = ${polyTextV(line, "x")} ein. Das ergibt die Höhe h.` },
    { ...s5, hintRetry: `Multipliziere u und h: ${fmt(k)} · ${fmt(h0)}.` },
  ] };
}
const pinFn = (p: Poly) => p.map((c, i) => (i === 0 ? String(c) : `${c < 0 ? "-" : "+"}${Math.abs(c)}*x${i > 1 ? "^" + i : ""}`)).join("").replace("+-", "-");

function unterL2(rng: Rng) {
  const m = pick(rng, [1, 2, 3, 4]), a = pick(rng, [1, 2, 3, 4]);
  const c = 3 * m * m;
  const f: Poly = [a * c, 0, -a];
  const ctx = pick(rng, ["Torbogen", "Brücke", "Fenster", "Tunnel", "Beet"]);
  const uS = pick(rng, [m / 2, (3 * m) / 2]);
  const fig = unterFig(pinFn(f), Math.ceil(Math.sqrt(c)) + 1, a * c + 2, uS, at(f, uS), true);
  const head: Content[] = [text(`Unter dem Graphen von f(x) = ${polyTextV(f, "x")} (${ctx}) liegt ein Rechteck, das symmetrisch zur y-Achse ist. Die oberen Ecken P(u | h) und (−u | h) liegen auf dem Graphen. Der Flächeninhalt soll möglichst groß sein.`), fig];
  const H: Poly = f.map((x) => x);
  const s1 = step("Drücke die Höhe h durch u aus.", [...head, text("h = ", tv(pinV(f, "u"), "u", { mistakes: [{ term: pinV([0, 0, -a], "u"), message: "Der Summand ohne u fehlt.", tag: "Konstante vergessen", code: "k11.nb-umstellen", why: "Du hast nur den u²-Teil hingeschrieben." }] }))],
    `P liegt auf f(x) = ${polyTextV(f, "x")}. Was ist f(u)?`, `h = ${polyTextV(f, "u")}.`, [wlShow("Skizze", "Die Skizze zeigt das symmetrische Rechteck unter dem Graphen.", [fig]), wl("Funktionswert", `h = f(u) = ${polyTextV(f, "u")}.`)]);
  const A: Poly = [0, 2 * a * c, 0, -2 * a];
  const s2 = step("Bilde die Zielfunktion.", [...head, text(`Breite 2u, Höhe h = ${polyTextV(H, "u")}.`), text("A(u) = ", tv(pinV(A, "u"), "u", { mistakes: [{ term: pinV([0, a * c, 0, -a], "u"), message: "Das Rechteck reicht von −u bis u: Die Breite ist 2u.", tag: "Breite u", code: "k11.breite-halb", why: "Du hast die Breite u statt 2u genommen." }, { term: pinV(f, "u"), message: "Das ist die Höhe h, nicht der Flächeninhalt. Multipliziere mit der Breite 2u.", tag: "nur h", code: "k11.zielgroesse-falsch", why: "Du hast nur die Höhe hingeschrieben." }] }))],
    `Die Breite ist 2u, die Höhe f(u). Welchen Term ergibt 2u · f(u)?`, `A(u) = ${polyTextV(A, "u")}.`, [wl("Einsetzen", `A(u) = 2u(${polyTextV(H, "u")}).`), wl("Ausmultiplizieren", `A(u) = ${polyTextV(A, "u")}.`)]);
  const d = derive(A);
  const s3 = step("Löse A′(u) = 0.", [disp(`A(u)=${polyTex(A, { v: "u" })}\\qquad A'(u)=${polyTex(d, { v: "u" })}`), text("A′(u) = 0 ergibt u = ", nn(m, numMist(m, [[-m, "Die Breite ist positiv: Nur die positive Lösung gehört zum Rechteck.", "Du hast die negative Lösung genommen.", "Welche Lösung passt zu u > 0?", "k11.def-bereich"], [m * m, "Aus u² = " + m * m + " folgt u durch Wurzelziehen.", "Du hast u² statt u angegeben.", "Ziehe die Wurzel.", "k11.wurzel"]])))],
    `In A′(u) = ${polyTextV(d, "u")} = 0: Welche Lösung liegt bei u > 0?`, `u = ${fmt(m)}.`, [wl("Gleichung", `${polyTextV(d, "u")} = 0.`), wl("Lösen", `u² = ${m * m}, also u = ${fmt(m)} (u > 0).`)]);
  const hh = at(f, m);
  const s4 = step("Bestimme Breite und Höhe.", [text(`u = ${fmt(m)}.`), text("Breite ", nn(2 * m, numMist(2 * m, [[m, "Das Rechteck reicht von −u bis u.", "Du hast u als Breite genommen.", "Breite = 2u.", "k11.breite-halb"]]), { unit: "LE" }), ", Höhe ", nn(hh, numMist(hh, [[at(d, m), "Die Höhe berechnest du mit f, nicht mit A′.", "Du hast u in A′ eingesetzt.", "Setze u in f ein.", "k11.y-in-fs"]]), { unit: "LE" }))],
    `u = ${fmt(m)}: Was ergeben 2u und f(u)?`, `Breite ${fmt(2 * m)}, Höhe ${fmt(hh)}.`, [wl("Höhe", `f(${fmt(m)}) = ${fmt(hh)}.`)]);
  const s5 = step("Berechne den größten Flächeninhalt.", [text(`Breite ${fmt(2 * m)}, Höhe ${fmt(hh)}.`), text("A = ", nn(2 * m * hh, numMist(2 * m * hh, [[m * hh, "Das Rechteck hat die Breite 2u.", "Du hast mit der Breite u gerechnet.", "Breite mal Höhe.", "k11.breite-halb"]]), { unit: "FE" }))],
    `Breite ${fmt(2 * m)}, Höhe ${fmt(hh)}: Was ergibt das Produkt?`, `A = ${fmt(2 * m * hh)} FE.`, [wl("Einsetzen", `A = ${fmt(2 * m)} · ${fmt(hh)} = ${fmt(2 * m * hh)}.`)]);
  return { context: `unter2-${ctx}`, steps: [
    { ...s1, hintRetry: `P liegt auf dem Graphen. Der Funktionswert an der Stelle u ist die Höhe: h = f(u).` },
    { ...s2, hintRetry: `Die Breite ist 2u, die Höhe f(u) = ${polyTextV(H, "u")}. Setze beides in A = Breite · Höhe ein.` },
    { ...s3, hintRetry: `In A′(u) = ${polyTextV(d, "u")} = 0 steht u² neben einer Zahl. Bringe die Zahl auf die andere Seite und ziehe die Wurzel.` },
    { ...s4, hintRetry: `Setze u = ${fmt(m)} in den Funktionsterm ein. Die Höhe ist dann f(u), die Breite das Doppelte von u.` },
    { ...s5, hintRetry: `Multipliziere Breite und Höhe: ${fmt(2 * m)} · ${fmt(hh)}.` },
  ] };
}

function unterL3(rng: Rng) {
  const k = pick(rng, [2, 3, 4, 5]), a = pick(rng, [1, 2]);
  const c = 3 * k * k;
  const bs: number[] = []; for (let b = k + 1; b * b < c; b++) bs.push(b);
  const b = pick(rng, bs);
  const f: Poly = [a * c, 0, -a];
  const A: Poly = [0, a * c, 0, -a];
  const fig = unterFig(pinFn(f), Math.ceil(Math.sqrt(c)) + 1, a * c + 2, b, at(f, b), false);
  const uctx = pick(rng, ["Fenster", "Schild", "Werbetafel", "Beet", "Tafel"]);
  const head: Content[] = [text(`${rect(uctx)} liegt unter dem Graphen von f(x) = ${polyTextV(f, "x")}. ${poss(uctx)} Ecken sind O(0 | 0), (u | 0), P(u | f(u)) und (0 | f(u)); es gilt 0 ≤ u ≤ ${b}. Der Flächeninhalt soll möglichst groß sein.`), fig];
  const d = derive(A);
  const s1 = step("Bilde die Zielfunktion.", [...head, text("A(u) = ", tv(pinV(A, "u"), "u", { mistakes: [{ term: pinV([0, 0, 0, -a], "u"), message: "Fläche = Breite · Höhe: Breite u, Höhe f(u).", tag: "Breite fehlt", code: "k11.zielgroesse-falsch", why: "Du hast u nicht mit der Höhe multipliziert." }, { term: pinV(f, "u"), message: "Das ist die Höhe f(u). Multipliziere mit der Breite u.", tag: "nur Höhe", code: "k11.zielgroesse-falsch", why: "Du hast nur die Höhe hingeschrieben." }] }))],
    `Breite u, Höhe f(u) = ${polyTextV(f, "u")}. Welchen Term ergibt u · f(u)?`, `A(u) = ${polyTextV(A, "u")}.`, [wlShow("Skizze", "Die Skizze zeigt das Rechteck unter dem Graphen mit der Breite u.", [fig]), wl("Einsetzen", `A(u) = u · (${polyTextV(f, "u")}).`), wl("Ausmultiplizieren", `A(u) = ${polyTextV(A, "u")}.`)]);
  const s2 = step("Löse A′(u) = 0 im Bereich.", [disp(`A(u)=${polyTex(A, { v: "u" })}\\qquad A'(u)=${polyTex(d, { v: "u" })}`), text(`Bereich: 0 ≤ u ≤ ${b}.`), text("A′(u) = 0 ergibt u = ", nn(k, numMist(k, [[-k, `u = ${fmt(-k)} liegt nicht im Bereich 0 ≤ u ≤ ${b}.`, "Du hast die negative Lösung genommen.", "Nur positive u gehören zum Rechteck.", "k11.def-bereich"], [k * k, "Aus u² = " + k * k + " folgt u durch Wurzelziehen.", "Du hast u² statt u angegeben.", "Ziehe die Wurzel.", "k11.wurzel"]])))],
    `In A′(u) = ${polyTextV(d, "u")} = 0: Welche Lösung liegt zwischen 0 und ${b}?`, `u = ${fmt(k)}.`, [wl("Gleichung", `${polyTextV(d, "u")} = 0.`), wl("Lösen", `u² = ${k * k}, also u = ${fmt(k)} (im Bereich).`)]);
  const s3 = step("Berechne die Randwerte.", [disp(`A(u)=${polyTex(A, { v: "u" })}`), text("A(0) = ", nn(0, numMist(0, [[a * c, "Setze u = 0 in A(u) ein: Jeder Summand enthält u.", "Du hast nur ein Glied berechnet.", "Setze 0 für u ein.", "k11.einsetzen"]])), `   A(${b}) = `, nn(at(A, b), numMist(at(A, b), [[at(d, b), "Das ist A′, nicht A.", "Du hast u in A′ eingesetzt.", "Setze u in A(u) ein.", "k11.f-statt-fs"]])))],
    `Setze u = 0 und u = ${b} in A(u) = ${polyTextV(A, "u")} ein. Welcher Randwert ist größer?`, `A(0) = 0, A(${b}) = ${fmt(at(A, b))}.`, [wl("Linker Rand", "A(0) = 0."), wl("Rechter Rand", `A(${b}) = ${fmt(at(A, b))}.`)]);
  const hh = at(f, k), Amax = at(A, k);
  const s4 = step("Gib das größte Rechteck an.", [text(`A′(u) = 0 ergibt u = ${fmt(k)}; Randwerte A(0) = 0, A(${b}) = ${fmt(at(A, b))}.`), text("Breite ", nn(k, numMist(k, [[b, "Der größte Wert liegt an der Extremstelle, nicht am Rand.", "Du hast die Randbreite genommen.", "Vergleiche die Werte.", "k11.rand-statt-extrem"]]), { unit: "LE" }), ", Höhe ", nn(hh, numMist(hh, [[at(d, k), "Die Höhe berechnest du mit f.", "Du hast u in A′ eingesetzt.", "Setze u in f ein.", "k11.y-in-fs"]]), { unit: "LE" }), ", Fläche ", nn(Amax, numMist(Amax, [[at(A, b), "Das ist der Randwert. A(" + k + ") ist größer.", "Du hast den Wert am Rand genommen.", "Vergleiche A(" + k + ") mit den Randwerten.", "k11.rand-statt-extrem"]]), { unit: "FE" }))],
    `u = ${fmt(k)}: Was ergeben f(u) und u · f(u)?`, `Breite ${fmt(k)}, Höhe ${fmt(hh)}, Fläche ${fmt(Amax)} FE.`, [wl("Höhe", `f(${fmt(k)}) = ${fmt(hh)}.`), wl("Fläche", `A(${fmt(k)}) = ${fmt(Amax)}; Randwerte 0 und ${fmt(at(A, b))} sind kleiner.`)]);
  return { context: "unter3", steps: [
    { ...s1, hintRetry: `Schreibe A = u · (${polyTextV(f, "u")}). Multipliziere u mit jedem Summanden der Klammer.` },
    { ...s2, hintRetry: `In A′(u) = ${polyTextV(d, "u")} = 0 steht u² neben einer Zahl. Bringe die Zahl auf die andere Seite und ziehe die Wurzel.` },
    { ...s3, hintRetry: `Am linken Rand u = 0 fällt jeder Summand mit u weg. Am rechten Rand setzt du u = ${b} ein.` },
    { ...s4, hintRetry: `Setze u = ${fmt(k)} in f(x) = ${polyTextV(f, "x")} ein: Das ergibt die Höhe. Die Fläche ist u · f(u).` },
  ] };
}
extremwertBlocks.push(blk("extremwert-rechteck-unter-funktion", (level, rng) => (level === 1 ? unterL1(rng) : level === 2 ? unterL2(rng) : unterL3(rng))));

// ===========================================================================
// 37. extremwert-rand-definitionsbereich

const RAND_CTX = [
  { z: "den Flächeninhalt A", w: "der Breite x (in m)", unit: "m", zu: "m²", n: "A", e: [0] },
  { z: "die Wirkstoffmenge M", w: "der Zeit x (in h)", unit: "h", zu: "mg", n: "M", e: [0, 5, 10] },
  { z: "den Gewinn G", w: "der Stückzahl x (in Tausend)", unit: "Tsd. Stück", zu: "Tsd. €", n: "G", e: [-10, -20, -5] },
  { z: "die Temperatur T", w: "der Höhe x (in dm)", unit: "dm", zu: "°C", n: "T", e: [5, 10, 15] },
];

function randFn(rng: Rng, o: { mode: "inside" | "outsideLeft" | "outsideRight"; e?: number[] }) {
  const k = pick(rng, [1, 2, 3, 4]), a = pick(rng, [1, 2]);
  const c = 3 * k * k;
  const e = pick(rng, o.e ?? [0]);
  const A: Poly = [e, a * c, 0, -a];
  let lo = 0, hi = 0;
  if (o.mode === "inside") { lo = 0; hi = k + pick(rng, [1, 2]); }
  else if (o.mode === "outsideLeft") { lo = 0; hi = randInt(rng, 1, k); if (hi === k) hi = k - 1; if (hi < 1) return randFn(rng, o); }
  else { lo = k + pick(rng, [1]); hi = lo + 1; }
  if (o.mode === "outsideRight" && lo * lo >= c) return randFn(rng, o);
  if (o.mode === "inside" && hi * hi > 4 * c) return randFn(rng, o);
  return { k, a, c, A, lo, hi, e };
}

/** Größen wie Fläche oder Wirkstoffmenge dürfen im Bereich nicht negativ werden */
const nonNeg = (ctx: (typeof RAND_CTX)[number], A: Poly, lo: number, hi: number) => { if (ctx.n !== "A" && ctx.n !== "M") return true; for (let x = lo; x <= hi + 1e-9; x += 0.5) if (at(A, x) < 0) return false; return true; };

function randDL1(rng: Rng) {
  const ctx = pick(rng, RAND_CTX);
  const { k, c, A, hi } = retry(() => { const r = randFn(rng, { mode: "inside", e: ctx.e }); return nonNeg(ctx, r.A, r.lo, r.hi) ? r : null; });
  const d = derive(A);
  const nm = ctx.n;
  const head: Content[] = [text(`Die Zielfunktion ${nm}(x) = ${polyTextV(A, "x")} beschreibt ${ctx.z} in Abhängigkeit von ${ctx.w}, 0 ≤ x ≤ ${hi}.`)];
  const s1 = step(`Löse ${nm}′(x) = 0 im Bereich.`, [...head, disp(`${nm}'(x)=${polyTex(d)}`), lm([k], { lead: "x =", mistakes: [{ value: -k, message: `x = ${fmt(-k)} liegt nicht im Bereich 0 ≤ x ≤ ${hi}.`, why: "Du hast eine Lösung eingetragen, die außerhalb des Bereichs liegt.", next: "Prüfe jede Lösung: Liegt sie im Bereich?", code: "k11.def-bereich" }] })],
    `In ${nm}′(x) = ${polyTextV(d, "x")} = 0: Welche Lösung liegt zwischen 0 und ${hi}?`, `x = ${fmt(k)}.`, [wl("Gleichung", `${polyTextV(d, "x")} = 0.`), wl("Bereich", `x = ${fmt(k)} liegt im Bereich, x = ${fmt(-k)} nicht.`)]);
  const s2 = step("Berechne die Randwerte.", [...head, text(`${nm}(0) = `, nn(at(A, 0), numMist(at(A, 0), [[at(A, k), "Setze x = 0 in die Funktion ein.", "Du hast die Extremstelle eingesetzt.", "Setze den Rand x = 0 ein.", "k11.einsetzen"]])), `   ${nm}(${hi}) = `, nn(at(A, hi), numMist(at(A, hi), [[at(d, hi), `Das ist ${nm}′, nicht ${nm}.`, `Du hast ${nm}′ eingesetzt.`, `Setze ${hi} in ${nm}(x) ein.`, "k11.f-statt-fs"]])))],
    `Setze x = 0 und x = ${hi} in ${nm}(x) = ${polyTextV(A, "x")} ein. Welcher Wert ist größer?`, `${nm}(0) = ${fmt(at(A, 0))}, ${nm}(${hi}) = ${fmt(at(A, hi))}.`, [wl("Linker Rand", `${nm}(0) = ${fmt(at(A, 0))}.`), wl("Rechter Rand", `${nm}(${hi}) = ${fmt(at(A, hi))}.`)]);
  const s3 = step("Berechne den Wert an der Extremstelle.", [...head, text(`${nm}(${fmt(k)}) = `, nn(at(A, k), numMist(at(A, k), [[at(d, k), `Das ist ${nm}′(${fmt(k)}) = 0.`, `Du hast ${nm}′ eingesetzt.`, `Setze ${fmt(k)} in ${nm}(x) ein.`, "k11.f-statt-fs"]]), { unit: ctx.zu }))],
    `Was ergibt ${nm}(${fmt(k)}) mit ${polyTextV(A, "x")}?`, `${nm}(${fmt(k)}) = ${fmt(at(A, k))}.`, [wl("Einsetzen", `${nm}(${fmt(k)}) = ${fmt(at(A, k))}.`)]);
  const opts = [0, k, hi].map((x) => `x = ${fmt(x)}`);
  const s4 = step("Wo liegt der größte Wert?", [text(`${nm}(0) = ${fmt(at(A, 0))}, ${nm}(${fmt(k)}) = ${fmt(at(A, k))}, ${nm}(${hi}) = ${fmt(at(A, hi))}.`), text("Der größte Wert liegt bei ", selShuf(rng, opts, 1, (o) => `Vergleiche die drei Werte: ${nm}(${o.slice(4)}) = ${fmt(at(A, Number(o.slice(4).replace("−", "-").replace(",", "."))))}.`, { tag: "falsche Stelle", code: "k11.rand-vergleich" }), ".")],
    `Vergleiche ${nm}(0), ${nm}(${fmt(k)}) und ${nm}(${hi}). Welcher Wert ist am größten?`, `x = ${fmt(k)}.`, [wl("Vergleich", `Der größte Wert ist ${nm}(${fmt(k)}) = ${fmt(at(A, k))}.`)]);
  return { context: "rand1", steps: [
    { ...s1, hintRetry: `Aus ${nm}′(x) = ${polyTextV(d, "x")} = 0 folgt 3x² = ${c}. Ziehe die Wurzel.` },
    { ...s2, hintRetry: `Setze x = 0 in ${nm}(x) ein: Jeder Summand mit x fällt weg. Danach setzt du x = ${hi} ein.` },
    { ...s3, hintRetry: `Setze x = ${fmt(k)} in ${nm}(x) = ${polyTextV(A, "x")} ein.` },
    { ...s4, hintRetry: `Der größte Wert liegt entweder an einem Rand oder an der Extremstelle. Vergleiche die drei Werte.` },
  ] };
}

function randDL2(rng: Rng) {
  const ctx = pick(rng, RAND_CTX);
  const mode = pick(rng, ["outsideLeft", "outsideRight", "inside", "inside"] as const);
  const inside = mode === "inside";
  const { k, c, A, lo, hi } = retry(() => { const r = randFn(rng, { mode, e: ctx.e }); return nonNeg(ctx, r.A, r.lo, r.hi) ? r : null; });
  const d = derive(A);
  const nm = ctx.n;
  const head: Content[] = [text(`Die Zielfunktion ${nm}(x) = ${polyTextV(A, "x")} beschreibt ${ctx.z} in Abhängigkeit von ${ctx.w}, ${lo} ≤ x ≤ ${hi}.`)];
  const s1 = ableitStep(nm, "x", A, head);
  const lmMist = (xs: number[]) => xs.map((x) => ({ value: x, message: `x = ${fmt(x)} liegt nicht im Bereich ${lo} ≤ x ≤ ${hi}.`, why: "Du hast eine Lösung eingetragen, die außerhalb des Bereichs liegt.", next: "Prüfe jede Lösung: Liegt sie im Bereich?", code: "k11.def-bereich" }));
  const s2 = step(`Löse ${nm}′(x) = 0 im Bereich.`, [...head, disp(`${nm}'(x)=${polyTex(d)}`), lm(inside ? [k] : [], { lead: "x =", mistakes: lmMist(inside ? [-k] : [k, -k]) })],
    `In ${nm}′(x) = ${polyTextV(d, "x")} = 0: Liegt eine Lösung zwischen ${lo} und ${hi}?`, inside ? `x = ${fmt(k)}.` : "Keine Lösung im Bereich.",
    [wl("Lösungen", `${polyTextV(d, "x")} = 0 hat die Lösungen x = ${fmt(k)} und x = ${fmt(-k)}.`), wl("Bereich", inside ? `Nur x = ${fmt(k)} liegt in ${lo} ≤ x ≤ ${hi}.` : `Keine davon liegt in ${lo} ≤ x ≤ ${hi}.`)]);
  const xsV = inside ? [lo, k, hi] : [lo, hi];
  const vals = xsV.map((x) => at(A, x));
  const fields: (string | ReturnType<typeof nn>)[] = [];
  xsV.forEach((x, i) => { if (i) fields.push("   "); fields.push(`${nm}(${fmt(x)}) = `, nn(vals[i], numMist(vals[i], [[at(d, x), `Das ist ${nm}′, nicht ${nm}.`, `Du hast ${nm}′ eingesetzt.`, `Setze ${fmt(x)} in ${nm}(x) ein.`, "k11.f-statt-fs"]]))); });
  const s3 = step(inside ? "Berechne die Werte an den Rändern und an der Extremstelle." : "Berechne die Randwerte.", [...head, text(...fields)],
    inside ? `Setze x = ${lo}, x = ${fmt(k)} und x = ${hi} in ${nm}(x) ein. Welcher Wert ist am größten?` : `Setze x = ${lo} und x = ${hi} in ${nm}(x) ein. Welcher Wert ist am größten?`, xsV.map((x, i) => `${nm}(${fmt(x)}) = ${fmt(vals[i])}`).join(", ") + ".", xsV.map((x, i) => wl(`x = ${fmt(x)}`, `${nm}(${fmt(x)}) = ${fmt(vals[i])}.`)));
  const bi = vals.indexOf(Math.max(...vals)), best = xsV[bi], bv = vals[bi];
  const s4 = step("Gib den größten Wert an.", [text(xsV.map((x, i) => `${nm}(${fmt(x)}) = ${fmt(vals[i])}`).join(", ") + "."), text("Der größte Wert ist ", nn(bv, numMist(bv, [[at(A, k), inside ? "Vergleiche alle drei Werte: Der größte gehört zum größten Wert." : "Die Extremstelle liegt nicht im Bereich.", "Du hast einen falschen Wert genommen.", "Vergleiche die berechneten Werte.", "k11.def-bereich"]]), { unit: ctx.zu }), " bei x = ", nn(best, numMist(best, [[k, `x = ${fmt(k)} liegt nicht im Bereich.`, "Du hast die Extremstelle außerhalb des Bereichs genommen.", "Der größere Wert ist gesucht.", "k11.def-bereich"], [xsV[(bi + 1) % xsV.length], "Das ist eine andere Stelle mit kleinerem Wert.", "Du hast die falsche Stelle genommen.", "Der größte Wert ist gesucht.", "k11.rand-vergleich"]]), { unit: ctx.unit }), ".")],
    `Vergleiche die Werte bei x = ${xsV.map(fmt).join(", ")}. Welcher ist am größten?`, `${fmt(bv)} ${ctx.zu} bei x = ${fmt(best)} ${ctx.unit}.`, [wl("Vergleich", `Der größte Wert ist ${nm}(${fmt(best)}) = ${fmt(bv)}.`)]);
  return { context: `rand2-${mode}`, steps: [
    s1,
    { ...s2, hintRetry: `Aus ${nm}′(x) = ${polyTextV(d, "x")} = 0 folgt 3x² = ${c}. Ziehe die Wurzel, eine Lösung ist negativ.` },
    { ...s3, hintRetry: `Setze die Stellen ${xsV.map(fmt).join(", ")} nacheinander in ${nm}(x) ein. Vergleiche die ${xsV.length === 2 ? "beiden" : "drei"} Werte.` },
    { ...s4, hintRetry: `Der größte Wert liegt am Rand oder an einer Extremstelle im Bereich. Vergleiche die berechneten Werte und nimm den größten.` },
  ] };
}

function randDL3(rng: Rng) {
  const k = pick(rng, [2, 3, 4, 5, 6]);
  const c = 3 * k * k;
  const b = pick(rng, Array.from({ length: k - 1 }, (_, i) => i + 1));
  const ctx = pick(rng, ["Beet", "Fenster", "Schild", "Werbetafel", "Tafel"]);
  const A: Poly = [0, c, 0, -1];
  const d = derive(A);
  const headText = (eqText: string) => text(`${rect(ctx)} liegt unter der Parabel ${eqText}: Eine Ecke ist O(0 | 0), die rechte obere Ecke liegt auf der Parabel. ${pron(ctx)} darf höchstens ${b} m breit sein. Der Flächeninhalt soll möglichst groß sein.`);
  // Parabelgleichung als eine Formel (bricht nicht nach „−x²“ um); zählt wie die frühere Fassung
  const head: Content[] = [keyLike(headText(`$y=${polyTex([c, 0, -1])}$`), headText(`y = ${polyTextV([c, 0, -1], "x")}`))];
  // Skizze: Rechteck mit irgendeiner zulässigen Breite (nicht der Lösung), Breitengrenze als senkrechte Linie, ohne Koordinaten der Ecke
  const u0 = b === 1 ? 0.6 : b - 0.5 * Math.ceil(b / 3);
  // x-Bereich eng um die Breitengrenze (sonst bleibt das Rechteck ein dünner Streifen), die Parabel darf rechts abgeschnitten sein
  const fig = unterFig(`${c}-x^2`, Math.min(Math.sqrt(c), Math.max(3, 2 * b + 1)), c, u0, c - u0 * u0, false, "");
  // Ecke auf der Parabel als gefüllter Punkt genau auf der Rechteckecke (ohne Namen/Koordinaten), Rechteck getönt (auch dunkel
  // sichtbar), Breitengrenze als graue Hilfslinie
  fig.points = [];
  fig.dots = [[u0, c - u0 * u0]];
  fig.polygons = (fig.polygons ?? []).map((pg) => ({ ...pg, fill: "g1" as const }));
  fig.vlines = [{ x: b, color: "aux", label: `x = ${b}` }];
  head.push(keyless(fig));
  const s1 = step("Stelle Zielfunktion und Bereich auf.", [...head, text("A(x) = ", tv(pinV(A), "x", { mistakes: [{ term: pinV([c, 0, -1]), message: "Das ist die Höhe. Der Flächeninhalt ist Breite mal Höhe.", tag: "nur Höhe", code: "k11.zielgroesse-falsch", why: "Du hast nur die Höhe hingeschrieben." }, { term: pinV([0, 0, 0, -1]), message: "Breite x mal Höhe (" + polyTextV([c, 0, -1], "x") + ").", tag: "Höhe unvollständig", code: "k11.zielgroesse-falsch", why: "Du hast mit dem falschen Teil der Höhe multipliziert." }] }), ",  0 ≤ x ≤ ", nn(b, numMist(b, [[c, "Der Bereich wird durch die Breite begrenzt, die in der Aufgabe steht.", "Du hast eine andere Zahl genommen.", `Lies die Aufgabe: Wie breit darf ${pron(ctx).toLowerCase()} höchstens sein?`, "k11.def-bereich"]])))],
    `Die Parabel ist y = ${polyTextV([c, 0, -1], "x")}, die Breite höchstens ${b} m. Welchen Term ergibt x · y?`, `A(x) = ${polyTextV(A, "x")}, 0 ≤ x ≤ ${b}.`, [wl("Zielfunktion", `A(x) = x · (${polyTextV([c, 0, -1], "x")}) = ${polyTextV(A, "x")}.`), wl("Bereich", `0 ≤ x ≤ ${b}.`)]);
  const s2 = step("Löse A′(x) = 0 im Bereich.", [disp(`A(x)=${polyTex(A)}\\qquad A'(x)=${polyTex(d)}`), text(`Bereich: 0 ≤ x ≤ ${b}.`), lm([], { lead: "x =", mistakes: [{ value: k, message: `x = ${fmt(k)} liegt nicht im Bereich 0 ≤ x ≤ ${b}.`, why: "Du hast eine Lösung eingetragen, die außerhalb des Bereichs liegt.", next: "Prüfe jede Lösung: Liegt sie im Bereich?", code: "k11.def-bereich" }, { value: -k, message: `x = ${fmt(-k)} liegt nicht im Bereich.`, why: "Du hast eine Lösung eingetragen, die außerhalb des Bereichs liegt.", next: "Nur x ≥ 0 gehört zum Rechteck.", code: "k11.def-bereich" }] })],
    `In A′(x) = ${polyTextV(d, "x")} = 0: Liegt eine Lösung zwischen 0 und ${b}?`, "Keine Lösung im Bereich.", [wl("Lösungen", `${polyTextV(d, "x")} = 0 hat die Lösungen x = ${fmt(k)} und x = ${fmt(-k)}.`), wl("Bereich", `Keine davon liegt in 0 ≤ x ≤ ${b}.`)]);
  // Randwerte mit Semikolon getrennt (auf dem Handy standen die Felder sonst direkt hintereinander); zählt wie vorher
  const randText = (sep: string) => text("A(0) = ", nn(0, numMist(0, [[at(A, k), "Setze x = 0 ein.", "Du hast die Stelle außerhalb des Bereichs eingesetzt.", "Setze den linken Rand ein.", "k11.def-bereich"]])), `${sep}A(${b}) = `, nn(at(A, b), numMist(at(A, b), [[at(A, k), "Der Rand des Bereichs ist x = " + b + ".", "Du hast die Stelle außerhalb des Bereichs eingesetzt.", `Setze x = ${b} ein.`, "k11.def-bereich"]])));
  const s3 = step("Berechne die Randwerte.", [disp(`A(x)=${polyTex(A)}`), keyLike(randText(";   "), randText("   "))],
    `Setze x = 0 und x = ${b} in A(x) = ${polyTextV(A, "x")} ein. Welcher Randwert ist größer?`, `A(0) = 0, A(${b}) = ${fmt(at(A, b))}.`, [wl("Linker Rand", "A(0) = 0."), wl("Rechter Rand", `A(${b}) = ${fmt(at(A, b))}.`)]);
  const good = `Der größte Flächeninhalt beträgt ${fmt(at(A, b))} m² bei x = ${b} m.`;
  const w1 = `Der größte Flächeninhalt beträgt ${fmt(at(A, k))} m² bei x = ${fmt(k)} m.`, w2 = `Der größte Flächeninhalt beträgt ${fmt(at(A, b))} m² bei x = ${fmt(at(A, b))} m.`, w3 = `Der größte Flächeninhalt beträgt ${fmt(at(A, b))} m bei x = ${b} m.`;
  const s4 = step("Formuliere das Ergebnis.", [text("Wähle den richtigen Antwortsatz."), choice(rng, good, [w1, w2, w3], { [w1]: `x = ${fmt(k)} liegt nicht im zulässigen Bereich: ${der(ctx)} ${ctx} darf höchstens ${b} m breit sein.`, [w2]: "Die Breite ist die Stelle x, nicht der Flächeninhalt.", [w3]: "Der Flächeninhalt hat die Einheit m², nicht m." })],
    `Der Bereich endet bei x = ${b} m. Welche Einheit muss der Flächeninhalt haben?`, good, [wl("Antwort", good)]);
  return { context: "rand3-" + ctx, steps: [
    { ...s1, hintRetry: `Setze y = ${polyTextV([c, 0, -1], "x")} in A = x · y ein und multipliziere die Klammer aus. Die obere Bereichsgrenze ist die größte erlaubte Breite.` },
    { ...s2, hintRetry: `Aus A′(x) = ${polyTextV(d, "x")} = 0 folgt 3x² = ${c}. Prüfe, ob diese Lösung im Bereich 0 ≤ x ≤ ${b} liegt.` },
    { ...s3, hintRetry: `Am linken Rand x = 0 fällt jeder Summand mit x weg. Am rechten Rand setzt du x = ${b} ein.` },
    { ...s4, hintRetry: `Die Breite x wird in m gemessen, die Fläche A in m². Prüfe die Einheit in jedem Satz.` },
  ] };
}
extremwertBlocks.push(blk("extremwert-rand-definitionsbereich", (level, rng) => (level === 1 ? randDL1(rng) : level === 2 ? randDL2(rng) : randDL3(rng))));

export type { Inline };
void coin; void ptGaps; void misN; void randInt; void shuffle;
