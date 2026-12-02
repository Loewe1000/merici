// Klasse 10 · Kapitel 5 Körperberechnungen, 5.5–5.9 (Kegel, Kugel, zusammengesetzt)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md. Helfer in util-k10-k5b.ts (Rundungsfelder, Zeichnungen).
// Taschenrechner-Aufgaben: Rundungsvorgabe am Feld (streng); wer mit gerundeten Zwischenwerten weiterrechnet, bekommt
// streng; Werte aus gerundeten Zwischenergebnissen bzw. mit π ≈ 3,14 geben nur eine Anmerkung (kostet keinen Versuch).
import type { BlockDef, Content, FigureItem, Inline, Level, Pt, Rng, SketchContent, Solid3Content, Solid3Part, Step, WorkedLine } from "../types";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { chainTex, m } from "@schule/luecken/src/content/math";
import {
  block, choiceWith, clean, retry, houseBase, convexSolid, euro, multiWith, NAMES, num, pick, randInt, sel, shuffle, st, text, type V3, W,
  prismSolid, sample,
} from "./util-k8-k2";
import {
  arcPts, at, coneItem, coneNet, cylItem, ex, f, type Fig, fr, fu, hDim, hemiItem, PI, reduce, rg, roundPrism, roundTo, scaleFor,
  silhouetteIndex, solidFig, sphereItem, textLeft, textRight, TRIPLES, vDim,
} from "./util-k10-k5b";
import { declutter, figChecked } from "./util-k10-k5";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";

// ===========================================================================
// Gemeinsame Bausteine

const T = (...parts: Inline[]): Content => text(...parts);
const tbl = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows });
/** Zufallszahl mit einer Nachkommastelle */
const d1 = (rng: Rng, lo: number, hi: number) => clean(randInt(rng, Math.round(lo * 10), Math.round(hi * 10)) / 10);
/** ganzzahlig oder halbzahlig */
const half = (rng: Rng, lo: number, hi: number) => clean(randInt(rng, lo * 2, hi * 2) / 2);
const CALC = "";
const CARRY = "Rechne mit den ungerundeten Zwischenergebnissen weiter.";
/** „(3,5 cm)“ – Größe mit Einheit in Klammern, für Hochzahlen: (3,5 cm)² */
const pq = (v: number, unit: string) => `(${fu(v, unit)})`;

/** Schritt mit zweitem Tipp (hintRetry): zeigt nach dem ersten Fehler den ersten Teilschritt. */
const sr = (hintRetry: string, instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step =>
  ({ ...st(instruction, content, hint, explanation, worked), hintRetry });

/** Kegel-Zeichnung (Maße r, h in Zeichen-Kästchen umgerechnet) */
function coneFig(r: number, h: number, labels: { r?: string; h?: string; s?: string; d?: string }, show: ("h" | "r" | "s" | "triangle")[] = ["triangle"], flip = false): Fig {
  const k = scaleFor(Math.max(2 * r, h), 7);
  return solidFig([coneItem(Math.max(1.2, r * k), Math.max(2.2, h * k), labels, show, flip)]);
}

function sphereFig(label: string, show: ("r")[] = ["r"]): Fig {
  return solidFig([sphereItem(3, { r: label }, show)]);
}

// ===========================================================================
// 5.5 Kegel – Netz und Oberflächeninhalt

const WHY: Record<string, string> = {
  h: "Diese Strecke geht von der Spitze senkrecht nach unten und trifft die Grundfläche im rechten Winkel: die **Höhe**.",
  r: "Diese Strecke geht vom Mittelpunkt der Grundfläche bis zu ihrem Rand: der **Radius der Grundfläche**.",
  s: "Diese Strecke läuft außen auf dem Mantel von der Spitze bis zum Rand der Grundfläche: die **Mantellinie**.",
  S: "Das ist ein einzelner Punkt, der oberste des Kegels: die **Spitze**.",
  G: "Das ist die ebene Fläche unten, ein Kreis, auf dem der Kegel steht: die **Grundfläche**.",
  M: "Das ist die gewölbte Fläche außen, die bis zur Spitze läuft: die **Mantelfläche**.",
};

const coneTerms = block("kegel-begriffe", (level, rng) => {
  if (level === 1) {
    const rD = d1(rng, 2.4, 3.6), hD = d1(rng, 5, 7.5);
    const parts = [
      { key: "h", right: "Höhe", kind: "Strecke" },
      { key: "r", right: "Radius der Grundfläche", kind: "Strecke" },
      { key: "s", right: "Mantellinie", kind: "Strecke" },
      { key: "S", right: "Spitze", kind: "Punkt" },
      { key: "G", right: "Grundfläche", kind: "Fläche" },
      { key: "M", right: "Mantelfläche", kind: "Fläche" },
    ];
    // 4 von 6 Teilen, mindestens zwei Strecken
    const use = retry(() => sample(rng, parts, 4), (u) => u.filter((p) => p.kind === "Strecke").length >= 2);
    const numbers = shuffle(rng, use.map((_, i) => String(i + 1)));
    const labelOf = (key: string) => { const i = use.findIndex((p) => p.key === key); return i < 0 ? undefined : numbers[i]; };
    const show: ("h" | "r" | "s")[] = (["h", "r", "s"] as const).filter((k) => labelOf(k));
    const cone = coneItem(rD, hD, { h: labelOf("h"), s: labelOf("s") }, show);
    const items: FigureItem[] = [cone];
    if (labelOf("S")) items.push({ k: "point", at: [0, -hD], label: labelOf("S") });
    if (labelOf("M")) items.push({ k: "text", at: [clean(-0.45 * rD), clean(-0.28 * hD)], text: labelOf("M")! });
    if (labelOf("G")) items.push({ k: "text", at: [clean(-0.45 * rD), clean(0.3 * 0.35 * rD)], text: labelOf("G")! });
    // Radiusnummer direkt über der Radiusstrecke (innerhalb der Grundfläche)
    if (labelOf("r")) items.push({ k: "text", at: [clean(0.5 * rD), -0.4], text: labelOf("r")! });
    const fig = solidFig(items);
    const order = [...use].sort((a, b) => Number(labelOf(a.key)) - Number(labelOf(b.key)));
    const extra = parts.filter((p) => !use.includes(p)).map((p) => p.right);
    const rights = shuffle(rng, [...use.map((p) => p.right), "Durchmesser", pick(rng, extra)]);
    const left = order.map((p) => `${p.kind} ${labelOf(p.key)}`);
    const answer = order.map((p) => rights.indexOf(p.right));
    const idx = (key: string) => order.findIndex((p) => p.key === key);
    const ms: { left: number; right: number; message: string }[] = [];
    const add = (key: string, right: string, message: string) => { if (idx(key) >= 0 && rights.includes(right)) ms.push({ left: idx(key), right: rights.indexOf(right), message }); };
    add("h", "Mantellinie", "Die Mantellinie liegt auf dem Mantel – sie verbindet die Spitze mit dem Rand der Grundfläche.");
    add("s", "Höhe", "Die Höhe steht senkrecht auf der Grundfläche und geht durch ihren Mittelpunkt.");
    add("r", "Durchmesser", "Diese Strecke geht nur vom Mittelpunkt bis zum Rand – das ist der Radius.");
    add("G", "Mantelfläche", "Diese Fläche ist der Kreis unten, auf dem der Kegel steht.");
    add("M", "Grundfläche", "Diese Fläche ist gewölbt und läuft bis zur Spitze.");
    const node: Content = { t: "match", left, right: rights, answer, ...(ms.length ? { mistakes: ms } : {}) };
    return {
      steps: [sr(`Nummer ${labelOf(order[0].key)} gehört zu „${order[0].right}“. Ordne die übrigen Nummern genauso zu.`, "Ordne jeder Nummer den passenden Begriff zu.", [fig, node],
        `Im Bild tragen ${use.filter((p) => p.kind === "Strecke").length} Strecken und ${use.filter((p) => p.kind === "Fläche").length} ${use.filter((p) => p.kind === "Fläche").length === 1 ? "Fläche" : "Flächen"} eine Nummer. ${labelOf("h") ? "Welche der nummerierten Strecken steht senkrecht auf der Grundfläche?" : labelOf("s") ? "Welche der nummerierten Strecken läuft außen von der Spitze zum Rand?" : labelOf("M") ? "Welche der nummerierten Flächen ist gewölbt?" : labelOf("r") ? "Welche der nummerierten Strecken geht vom Mittelpunkt bis zum Rand?" : "Welche der nummerierten Flächen ist die Grundfläche?"}`,
        order.map((p) => `${p.kind} ${labelOf(p.key)}: ${p.right}`).join("; ") + ".",
        order.map((p) => W(`${p.kind} ${labelOf(p.key)}`, WHY[p.key], [`${p.kind} ${labelOf(p.key)} = ${p.right}`])))],
    };
  }
  if (level === 2) {
    const [a, b, c] = pick(rng, TRIPLES.filter((t) => t[2] <= 30));
    const k = pick(rng, c <= 10 ? [0.5, 1, 1.5, 2, 2.5] : [0.5, 1, 1.5]);
    const small = rng() < 0.6 || b > 3 * a;
    const r = clean((small ? a : b) * k), h = clean((small ? b : a) * k), s = clean(c * k);
    const U = pick(rng, ["cm", "cm", "mm", "dm", "m"]);
    // Nicht jedes Maß lässt sich direkt übernehmen: entweder ist der Durchmesser gegeben (y = d : 2) oder die Mantellinie
    // fehlt (x = s über den Satz des Pythagoras aus r und h); die Höhe ist jeweils Ablenker.
    const withDiameter = rng() < 0.5;
    const d = clean(2 * r);
    const cone = withDiameter ? coneFig(r, h, { d: fu(d, U), h: fu(h, U), s: fu(s, U) }, ["h", "s"]) : coneFig(r, h, { r: fu(r, U), h: fu(h, U) });
    const alpha = (360 * r) / s;
    const R = 4.2, rr = (R * r) / s;
    const net = solidFig(coneNet(R, alpha, rr, { sLabel: "x", rLabel: "y", rGap: 0.15 }), 2.2, 1.2);
    const xWrong: [number, string][] = [[h, "Die Höhe kommt im Netz nicht vor. x ist der Radius des Kreisausschnitts – welche Kegelstrecke wird beim Aufrollen dazu?"], [r, "Das ist der Radius der Grundfläche. Der Kreisausschnitt hat einen anderen Radius."]];
    if (!withDiameter) xWrong.push([clean(r + h), "r + h ist nicht die Mantellinie. Die Mantellinie ist die Hypotenuse im rechtwinkligen Dreieck aus r und h."]);
    if (withDiameter) xWrong.push([d, "Das ist der Durchmesser der Grundfläche. x ist der Radius des Kreisausschnitts."]);
    const xLine = withDiameter
      ? { title: "Kreisausschnitt", text: "Beim Aufrollen laufen die geraden Ränder von der Spitze zum Rand der Grundfläche – das ist die Mantellinie.", calc: [`x = s = ${fu(s, U)}`], show: [net] }
      : { title: "Kreisausschnitt", text: "Die geraden Ränder werden beim Aufrollen zur Mantellinie s. Sie ist die Hypotenuse im rechtwinkligen Dreieck aus Radius und Höhe.", calc: [`x = s = √(r² + h²) = √(${f(r)}² + ${f(h)}²) = ${fu(s, U)}`], show: [net] };
    const yLine = withDiameter
      ? W("Grundkreis", "Der Kreis im Netz ist die Grundfläche. y ist ihr Radius, also der halbe Durchmesser.", [`y = r = d : 2 = ${f(d)} : 2 = ${fu(r, U)}`])
      : W("Grundkreis", "Der Kreis im Netz ist die Grundfläche.", [`y = r = ${fu(r, U)}`]);
    return {
      steps: [sr(withDiameter ? `Der Kreisausschnitt wird beim Aufrollen zur Mantellinie, deshalb ist x = s. Welche Strecke im Netz ist dann der Grundkreis?` : `Quadriere zuerst r = ${fu(r, U)} und h = ${fu(h, U)}: ${fu(r * r, U + "²")} und ${fu(h * h, U + "²")}. Addiere die Quadrate, dann Wurzel für x.`, "Das Netz gehört zum Kegel. Wie lang sind die Strecken x und y im Netz?", [cone, net,
        T("x = ", ex(s, { unit: U, wrong: xWrong }),
          "    y = ", ex(r, { unit: U, wrong: [[s, "y ist der Radius des Grundkreises, nicht der des Kreisausschnitts."], [h, "Die Höhe kommt im Netz nicht vor."], [d, "Das ist der Durchmesser. y geht nur vom Mittelpunkt bis zum Rand."]] }))],
        `Am Kegel ist ${withDiameter ? "d = " + fu(d, U) : "r = " + fu(r, U) + " und h = " + fu(h, U)} gegeben. Welche Strecke im Netz wird beim Aufrollen zur Mantellinie?`,
        withDiameter
          ? `Die Ränder des Kreisausschnitts werden zur Mantellinie: x = s = ${fu(s, U)}. Der Kreis ist die Grundfläche mit dem halben Durchmesser als Radius: y = ${f(d)} : 2 = ${fu(r, U)}.`
          : `Die Ränder des Kreisausschnitts werden zur Mantellinie: x = s = √(${f(r)}² + ${f(h)}²) = ${fu(s, U)}. Der Kreis ist die Grundfläche: y = r = ${fu(r, U)}.`,
        [xLine, yLine])],
    };
  }
  // Stufe 3: Bogenlänge = Umfang der Grundfläche
  const r = d1(rng, 2, 8);
  const s = clean(r + d1(rng, 2, 10));
  const alpha = (360 * r) / s;
  const R = 4.2;
  const net = solidFig(coneNet(R, alpha, (R * r) / s, { sLabel: fu(s, "cm"), rLabel: fu(r, "cm"), bLabel: "b", rGap: 0.15 }), 2.6, 1.2);
  const reason = choiceWith(rng, "Beim Aufrollen legt sich der Bogen genau einmal um den Rand der Grundfläche.", [
    { option: "Der Kreisausschnitt hat den Radius s, also ist der Bogen 2 · π · s lang.", message: "$2 \\cdot \\pi \\cdot s$ wäre der Umfang des ganzen Kreises mit Radius s – der Kreisausschnitt ist nur ein Teil davon." },
    { option: "Die Mantelfläche ist genauso groß wie die Grundfläche.", message: "Die Flächen sind verschieden groß. Es geht um Längen: Bogen und Rand der Grundfläche." },
    { option: "Der Bogen ist immer ein Halbkreis.", message: "Nur bei s = 2 · r ist der Kreisausschnitt ein Halbkreis." },
    { option: "Der Bogen ist so lang wie die Mantellinie s.", message: "Die Mantellinie ist der Radius des Kreisausschnitts. Der Bogen liegt nach dem Aufrollen unten am Kegel." },
  ]);
  const b = 2 * PI * r;
  return {
    steps: [
      st("Warum ist der Bogen b des Kreisausschnitts so lang wie der Umfang der Grundfläche?", [net, reason],
        `Stell dir den Ausschnitt mit s = ${fu(s, "cm")} aufgerollt vor: Welche Linie der Grundfläche berührt der Bogen b?`,
        "Beim Aufrollen wird der Bogen zum Rand der Grundfläche. Deshalb ist $b = 2 \\cdot \\pi \\cdot r$.",
        [{ title: "Aufrollen", text: "Du rollst den Kreisausschnitt zu einem Kegelmantel zusammen. Die zwei geraden Ränder treffen sich und bilden die Mantellinie.", show: [net] },
          W("Wo liegt der Bogen?", "Der gebogene Rand liegt nach dem Aufrollen unten. Dort sitzt die Grundfläche, der Bogen läuft also genau einmal um ihren Rand.", [`Bogen b = Rand der Grundfläche`]),
          W("Gleiche Länge", "Der Rand eines Kreises ist sein Umfang. Bogen und Umfang sind dasselbe Stück, also gleich lang.", [`b = u = 2 · π · r`])]),
      sr(`Der Umfang ist 2 · π · r. Rechne zuerst 2 · ${fu(r, "cm")} = ${fu(2 * r, "cm")}, dann mal π.`, `Berechne die Bogenlänge b. ${CALC} Runde auf Zehntel.`, [net, T("b ≈ ", rg(b, 1, { pi: true, unit: "cm", wrong: [[PI * r, "$\\pi \\cdot r$ ist nur der halbe Umfang. Der Bogen ist so lang wie der ganze Umfang der Grundfläche."], [2 * PI * s, "$2 \\cdot \\pi \\cdot s$ ist der Umfang des ganzen Kreises mit Radius s. Der Bogen ist so lang wie der Umfang der Grundfläche."], [PI * r * r, "Das ist der Flächeninhalt der Grundfläche. Gesucht ist eine Länge."]] }))],
        `Der Bogen ist so lang wie der Umfang des Grundkreises. Welchen Umfang hat ein Kreis mit r = ${fu(r, "cm")}?`,
        `b = 2 · π · r = 2 · π · ${fu(r, "cm")} ≈ ${fr(b, 1)} cm`,
        [W("Länge des Bogens", "Der Bogen ist so lang wie der Umfang der Grundfläche, deren Radius r bekannt ist.", [`b = 2 · π · r`]),
          W("Einsetzen", `Setze r = ${fu(r, "cm")} ein und rechne mit dem Taschenrechner.`, [`b = 2 · π · ${fu(r, "cm")}`, `b ≈ ${fr(b, 1)} cm`])]),
    ],
  };
});

const coneSlant = block("kegel-mantellinie", (level, rng) => {
  if (level === 1) {
    const [a, b, c] = pick(rng, TRIPLES);
    const k = c <= 13 ? pick(rng, [0.5, 1, 1.5, 2, 3]) : c <= 26 ? pick(rng, [0.5, 1, 1.5, 2]) : pick(rng, [0.5, 1]);
    const swap = rng() < 0.5;
    const r = clean((swap ? b : a) * k), h = clean((swap ? a : b) * k), s = clean(c * k);
    const unit = s > 60 ? "mm" : pick(rng, ["cm", "cm", "dm", "mm", "m"]);
    const fig = coneFig(r, h, { r: fu(r, unit), h: fu(h, unit), s: "s" });
    return {
      steps: [sr(`Quadriere r = ${fu(r, unit)} und h = ${fu(h, unit)}: ${fu(r * r, unit + "²")} und ${fu(h * h, unit + "²")}. Addiere die beiden Quadrate für s².`, "Berechne die Länge der Mantellinie s.", [fig,
        T("s² = r² + h² = ", ex(s * s, { unit: unit + "²", wrong: [[(r + h) ** 2, "Quadriere r und h einzeln und addiere dann: $r^2 + h^2$."], [2 * r + 2 * h, "$r^2$ bedeutet $r \\cdot r$, nicht 2 · r."], [Math.abs(h * h - r * r), "s ist die längste Seite im Stützdreieck – addiere die Quadrate."]] }),
          "    s = ", ex(s, { unit, wrong: [[r + h, "Im rechtwinkligen Dreieck darfst du die Katheten nicht einfach addieren. Nutze den Satz des Pythagoras."], [s * s, "Das ist $s^2$. Zieh noch die Wurzel."]] }))],
        `r = ${fu(r, unit)} und h = ${fu(h, unit)} sind die Katheten. Welche Seite liegt dem rechten Winkel gegenüber?`,
        `s² = ${pq(r, unit)}² + ${pq(h, unit)}² = ${fu(r * r, unit + "²")} + ${fu(h * h, unit + "²")} = ${fu(s * s, unit + "²")}, also s = √(${fu(s * s, unit + "²")}) = ${fu(s, unit)}.`,
        [W("Stützdreieck", "r und h sind die Katheten, die Mantellinie s ist die Hypotenuse.", ["s² = r² + h²"]),
          W("Einsetzen", "Quadrieren, addieren, Wurzel ziehen.", [`s² = ${pq(r, unit)}² + ${pq(h, unit)}² = ${fu(r * r, unit + "²")} + ${fu(h * h, unit + "²")} = ${fu(s * s, unit + "²")}`, `s = √(${fu(s * s, unit + "²")}) = ${fu(s, unit)}`])])],
    };
  }
  if (level === 2) {
    const r = pick(rng, [randInt(rng, 2, 15), d1(rng, 1.5, 9.5)]);
    const s = clean(r + randInt(rng, 2, 18) + (rng() < 0.3 ? 0.5 : 0));
    const h = Math.sqrt(s * s - r * r);
    const useD = rng() < 0.35;
    const fig = coneFig(r, h, useD ? { h: "h", s: fu(s, "cm") } : { r: fu(r, "cm"), h: "h", s: fu(s, "cm") });
    const given = useD ? [T(`Der Durchmesser der Grundfläche ist d = ${fu(2 * r, "cm")}.`)] : [];
    const wrong: [number, string][] = [
      [Math.sqrt(s * s + r * r), "Die Mantellinie ist die längste Seite. Für h musst du $r^2$ von $s^2$ abziehen."],
      [s - r, "Seitenlängen darf man nicht einfach subtrahieren. Nutze $h^2 = s^2 - r^2$."],
      [s * s - r * r, "Das ist $h^2$. Zieh noch die Wurzel."],
    ];
    if (useD) wrong.push([Math.sqrt(Math.max(0.01, s * s - 4 * r * r)), "Im Stützdreieck steht der Radius, nicht der Durchmesser. Halbiere d zuerst."]);
    return {
      steps: [sr(useD ? `Halbiere den Durchmesser ${fu(2 * r, "cm")} für den Radius. Quadriere dann s = ${fu(s, "cm")} und r = ${fu(r, "cm")}: ${fu(s * s, "cm²")} und ${fu(r * r, "cm²")}.` : `Quadriere s = ${fu(s, "cm")} und r = ${fu(r, "cm")}: ${fu(s * s, "cm²")} und ${fu(r * r, "cm²")}. Ziehe r² von s² ab.`, `Berechne die Höhe h des Kegels. ${CALC} Runde auf Zehntel.`, [...given, fig, T("h ≈ ", rg(h, 1, { unit: "cm", wrong }))],
        `Die Mantellinie ist ${fu(s, "cm")} lang, ${useD ? "der Durchmesser " + fu(2 * r, "cm") : "der Radius " + fu(r, "cm")}. ${useD ? "Welchen Radius setzt du im Stützdreieck ein?" : "Welche Seite im Stützdreieck ist die Hypotenuse?"}`,
        `${useD ? `r = ${fu(2 * r, "cm")} : 2 = ${fu(r, "cm")}. ` : ""}h² = s² − r² = ${pq(s, "cm")}² − ${pq(r, "cm")}² = ${fu(s * s, "cm²")} − ${fu(r * r, "cm²")} = ${fu(s * s - r * r, "cm²")}, h = √(${fu(s * s - r * r, "cm²")}) ≈ ${fr(h, 1)} cm.`,
        [W("Umstellen", "s ist die Hypotenuse: $s^2 = r^2 + h^2$, also $h^2 = s^2 - r^2$.", [`h² = ${pq(s, "cm")}² − ${pq(r, "cm")}² = ${fu(s * s - r * r, "cm²")}`]), W("Wurzel", "Wurzel ziehen und auf Zehntel runden.", [`h ≈ ${fr(h, 1)} cm`])])],
    };
  }
  // Stufe 3: r aus s und dem Verhältnis h : r
  const ratio = pick(rng, [
    { k: 1, kt: "1", ct: "2", text: "Höhe und Radius sind gleich lang." },
    { k: 2, kt: "2", ct: "5", text: "Die Höhe ist doppelt so lang wie der Radius." },
    { k: 3, kt: "3", ct: "10", text: "Die Höhe ist dreimal so lang wie der Radius." },
    { k: 1.5, kt: "1,5", ct: "3,25", text: "Die Höhe ist 1,5-mal so lang wie der Radius." },
    { k: 4 / 3, kt: "4/3", ct: "25/9", text: "Höhe und Radius stehen im Verhältnis h : r = 4 : 3." },
    { k: 3 / 4, kt: "3/4", ct: "25/16", text: "Höhe und Radius stehen im Verhältnis h : r = 3 : 4." },
    { k: 0.5, kt: "0,5", ct: "1,25", text: "Die Höhe ist halb so lang wie der Radius." },
    { k: 2.5, kt: "2,5", ct: "7,25", text: "Die Höhe ist 2,5-mal so lang wie der Radius." },
  ]);
  const s = randInt(rng, 6, 40);
  const r = s / Math.sqrt(1 + ratio.k * ratio.k);
  const h = ratio.k * r;
  const ktT = ratio.k === 4 / 3 ? "$\\frac{4}{3}$" : ratio.k === 3 / 4 ? "$\\frac{3}{4}$" : ratio.kt;
  const ctT = ratio.k === 4 / 3 ? "$\\frac{25}{9}$" : ratio.k === 3 / 4 ? "$\\frac{25}{16}$" : ratio.ct;
  const fig = coneFig(r, h, { r: "r", h: "h", s: fu(s, "cm") });
  return {
    steps: [sr(`Setze h = ${ratio.kt} · r ein: r² + (${ratio.kt} · r)² = ${ratio.ct} · r². Teile ${fu(s * s, "cm²")} durch ${ratio.ct} und ziehe die Wurzel.`, `Berechne Radius und Höhe. ${CALC} Runde auf Zehntel.`, [T(`Ein Kegel hat die Mantellinie s = ${fu(s, "cm")}. ${ratio.text}`), fig,
      T("r ≈ ", rg(r, 1, { unit: "cm", wrong: [[s / (1 + ratio.k), "Die Strecken selbst ergeben nicht s – ihre Quadrate schon: $r^2 + h^2 = s^2$."], [s / ratio.k, "Drücke h durch r aus (z. B. h = 2r) und setze in $r^2 + h^2 = s^2$ ein."], [s / Math.sqrt(2), "Beachte das Verhältnis von h und r."]] }),
        "    h ≈ ", rg(h, 1, { unit: "cm", alts: [ratio.k * roundTo(r, 1)], wrong: [[Math.sqrt(s * s + r * r), "h ist eine Kathete, also kürzer als s."]] }))],
      `Drücke h durch r aus, s = ${fu(s, "cm")} ist die Hypotenuse. Was setzt du für h in r² + h² = s² ein?`,
      `r² + (${ktT} · r)² = ${pq(s, "cm")}², also ${ctT} · r² = ${fu(s * s, "cm²")}, r ≈ ${fr(r, 1)} cm, h ≈ ${fr(h, 1)} cm.`,
      [W("Einsetzen", "h durch r ausdrücken und in den Satz des Pythagoras einsetzen.", [`h = ${ktT} · r`, `r² + (${ktT} · r)² = ${fu(s * s, "cm²")}`, `${ctT} · r² = ${fu(s * s, "cm²")}`]),
        W("Auflösen", "Durch die Zahl teilen, Wurzel ziehen, dann h berechnen.", [`r ≈ ${fr(r, 1)} cm`, `h = ${ktT} · r ≈ ${fr(h, 1)} cm`])])],
  };
});

const coneNetBlock = block("kegel-netz", (level, rng) => {
  const material = pick(rng, ["Karton", "Tonpapier", "Filz", "Pappe", "Bastelpapier", "Moosgummi"]);
  if (level === 1) {
    const s = pick(rng, [randInt(rng, 4, 40), d1(rng, 5, 25)]);
    const r = s / 2;
    const net = solidFig(coneNet(4.2, 180, 2.1, { sLabel: fu(s, "cm"), rLabel: "r", rGap: 0.15 }), 2.6, 1.2);
    return {
      steps: [sr(`Der Bogen ist π · ${fu(s, "cm")} ≈ ${fr(PI * s, 1)} cm lang. Welches r macht 6,28 · r genauso lang?`, "Der Mantel ist ein Halbkreis. Welchen Radius hat die Grundfläche?", [T(`${pick(rng, NAMES)} schneidet aus ${material} einen Halbkreis mit dem Radius ${fu(s, "cm")} aus und rollt ihn zu einem Kegelmantel.`), net,
        T("r = ", ex(r, { unit: "cm", wrong: [[s, "Das ist die Mantellinie. Der Bogen des Halbkreises wird zum Umfang der Grundfläche."], [2 * s, "Die Grundfläche ist kleiner als der Halbkreis."], [s / 4, "Der Bogen des Halbkreises ist $\\pi \\cdot s$ lang. Er wird zum Umfang $2 \\cdot \\pi \\cdot r$."]] }))],
        `Der Halbkreis hat den Radius ${fu(s, "cm")}. Wie lang ist sein Bogen, und welcher Umfang der Grundfläche passt dazu?`,
        `Bogen = π · s = 2 · π · r, also r = s : 2 = ${fu(r, "cm")}.`,
        [W("Bogen", "Der Halbkreis-Bogen ist halb so lang wie ein ganzer Kreis mit Radius s.", [`b = π · ${fu(s, "cm")}`]), W("Umfang", "Er wird zum Umfang der Grundfläche.", [`2 · π · r = π · ${fu(s, "cm")}`, `r = ${fu(s, "cm")} : 2 = ${fu(r, "cm")}`])])],
    };
  }
  if (level === 2) {
    const s = randInt(rng, 6, 30);
    const r = pick(rng, [randInt(rng, 2, s - 2), d1(rng, 1.5, s - 1.5)]);
    const alpha = (360 * r) / s;
    const exact = Math.abs(alpha * 10 - Math.round(alpha * 10)) < 1e-9;
    const net = solidFig(coneNet(4.2, alpha, (4.2 * r) / s, { sLabel: fu(s, "cm"), rLabel: fu(r, "cm"), alphaLabel: "α", rGap: 0.15 }), 2.6, 1.2);
    const wrong: [number, string][] = [
      [(360 * s) / r, "Du hast s und r vertauscht. Der Anteil ist r : s – der Ausschnitt ist kleiner als der ganze Kreis."],
      [(180 * r) / s, "Ein ganzer Kreis hat 360°, nicht 180°."],
      [360 - alpha, "Das ist der Winkel des Stücks, das beim Ausschneiden übrig bleibt."],
    ];
    return {
      steps: [sr(`Der Anteil ist r : s = ${fu(r, "cm")} : ${fu(s, "cm")} ≈ ${fr(r / s, 3)}. Diesen Anteil nimmst du von 360°.`, `Berechne den Mittelpunktswinkel α des Mantels. ${CALC} Runde auf Zehntel.`, [net,
        T("α ≈ ", rg(alpha, 1, { unit: "°", wrong }))],
        `Der Bogen ist so lang wie der Umfang der Grundfläche. Welcher Anteil ist das bei r = ${fu(r, "cm")} und s = ${fu(s, "cm")}?`,
        `α = 360° · r : s = 360° · ${fu(r, "cm")} : ${fu(s, "cm")} ${exact ? "=" : "≈"} ${fr(alpha, 1)}°`,
        [W("Anteil", "Bogen : ganzer Kreisumfang = 2πr : 2πs = r : s.", [`${fu(r, "cm")} : ${fu(s, "cm")}`]), W("Winkel", "Derselbe Anteil von 360°.", [`α = 360° · ${fu(r, "cm")} : ${fu(s, "cm")} ${exact ? "=" : "≈"} ${fr(alpha, 1)}°`])])],
    };
  }
  // Stufe 3: Netz prüfen
  let alpha = 120, s = 6;
  for (let i = 0; i < 100; i++) {
    alpha = pick(rng, [60, 72, 90, 100, 108, 120, 135, 144, 150, 160, 180, 200, 216, 225, 240, 252, 270]);
    s = pick(rng, [4, 5, 6, 8, 9, 10, 12, 15, 18, 20]);
    if (Number.isInteger(clean((s * alpha) / 36))) break;
  }
  const rTrue = (s * alpha) / 360;
  const fits = rng() < 0.5;
  const rGiven = fits ? clean(Math.round(rTrue * 10) / 10) : clean(Math.max(0.5, Math.round((rTrue + pick(rng, [-1, -0.5, 0.5, 1])) * 2) / 2));
  const reallyFits = Math.abs(2 * PI * rGiven - (2 * PI * s * alpha) / 360) < 0.05;
  const b = (2 * PI * s * alpha) / 360, u = 2 * PI * rGiven;
  const net = solidFig(coneNet(4.2, alpha, Math.max(0.5, (4.2 * rGiven) / s), { sLabel: fu(s, "cm"), rLabel: fu(rGiven, "cm"), alphaLabel: `${alpha}°`, rGap: 0.15 }), 2.6, 1.2);
  return {
    steps: [st(`Ergibt das Netz einen Kegel? Vergleiche Bogenlänge und Umfang. ${CALC} Runde auf Zehntel.`, [T(`${pick(rng, NAMES)} hat aus ${material} dieses Kegelnetz gezeichnet.`), net,
      T("Bogenlänge b ≈ ", rg(b, 1, { pi: true, unit: "cm", wrong: [[(PI * s * alpha) / 360, "Der ganze Kreis mit Radius s hat den Umfang $2 \\cdot \\pi \\cdot s$ – davon der Anteil α : 360°."], [2 * PI * s, "Das ist der Umfang des ganzen Kreises. Nimm davon nur den Anteil α : 360°."]] })),
      T("Umfang des Grundkreises u ≈ ", rg(u, 1, { pi: true, unit: "cm", wrong: [[PI * rGiven, "Der Umfang ist $2 \\cdot \\pi \\cdot r$."], [PI * rGiven * rGiven, "Das ist der Flächeninhalt. Gesucht ist der Umfang."]] })),
      T("Das Netz ", sel(["ergibt einen Kegel", "ergibt keinen Kegel"], reallyFits ? 0 : 1), ".")],
      `Der Bogen hängt von α = ${alpha}° und s = ${fu(s, "cm")} ab. Welchen Umfang hat der Grundkreis mit r = ${fu(rGiven, "cm")}?`,
      `b = 2 · π · ${fu(s, "cm")} · ${alpha}° : 360° ≈ ${fr(b, 1)} cm; u = 2 · π · ${fu(rGiven, "cm")} ≈ ${fr(u, 1)} cm. ${reallyFits ? "Beide sind gleich lang – das Netz passt." : "Die Längen sind verschieden – das Netz passt nicht."}`,
      [W("Bogen", "Anteil α : 360° vom Kreis mit Radius s.", [`b ≈ ${fr(b, 1)} cm`]), W("Grundkreis", "Umfang $2 \\cdot \\pi \\cdot r$.", [`u ≈ ${fr(u, 1)} cm`]), W("Vergleich", reallyFits ? "Gleich lang: Der Bogen legt sich genau um den Grundkreis." : "Verschieden lang: Der Bogen passt nicht um den Grundkreis.")])],
  };
});

const coneSurface = block("kegel-oberflaeche", (level, rng) => {
  if (level === 1) {
    const r = half(rng, 2, 12), s = clean(r + half(rng, 2, 16));
    const G = PI * r * r, M = PI * r * s, O = G + M;
    const fig = coneFig(r, Math.sqrt(s * s - r * r), { r: fu(r, "cm"), s: fu(s, "cm") }, ["r", "s"]);
    return {
      steps: [sr(`Quadriere r = ${fu(r, "cm")}, das ergibt ${fu(r * r, "cm²")}. Der Mantel ist π · r · s = π · ${fu(r, "cm")} · ${fu(s, "cm")}.`, `Berechne Grundfläche, Mantelfläche und Oberflächeninhalt. ${CALC} Runde auf Zehntel.`, [fig,
        T("G = π · r² ≈ ", rg(G, 1, { pi: true, unit: "cm²", wrong: [[2 * PI * r, "$2 \\cdot \\pi \\cdot r$ ist der Umfang. Die Grundfläche ist $\\pi \\cdot r^2$."], [PI * s * s, "In die Grundfläche gehört der Radius r, nicht s."]] })),
        T("M = π · r · s ≈ ", rg(M, 1, { pi: true, unit: "cm²", wrong: [[2 * PI * r * s, "Der Mantel ist $\\pi \\cdot r \\cdot s$ – ohne den Faktor 2."], [PI * s * s, "$\\pi \\cdot s^2$ wäre ein ganzer Kreis mit Radius s. Der Mantel ist nur ein Ausschnitt davon."]] })),
        T("O = G + M ≈ ", rg(O, 1, { pi: true, unit: "cm²", alts: [roundTo(G, 1) + roundTo(M, 1)], wrong: [[M, "Das ist nur der Mantel. Zur Oberfläche gehört auch die Grundfläche."]] }))],
      `Gegeben sind r = ${fu(r, "cm")} und s = ${fu(s, "cm")}. Welche Länge brauchst du für den Mantel zusätzlich zum Radius?`,
      `G = π · ${pq(r, "cm")}² ≈ ${fr(G, 1)} cm², M = π · ${fu(r, "cm")} · ${fu(s, "cm")} ≈ ${fr(M, 1)} cm², O ≈ ${fr(O, 1)} cm².`,
      [W("Grundfläche", "Kreis mit Radius r.", [`G = π · ${pq(r, "cm")}² ≈ ${fr(G, 1)} cm²`]), W("Mantel", "Kreisausschnitt: $M = \\pi \\cdot r \\cdot s$.", [`M = π · ${fu(r, "cm")} · ${fu(s, "cm")} ≈ ${fr(M, 1)} cm²`]), W("Oberfläche", "Beide addieren.", [`O ≈ ${fr(O, 1)} cm²`])])],
    };
  }
  if (level === 2) {
    const r = half(rng, 2, 12), h = half(rng, 3, 20);
    const s = Math.sqrt(r * r + h * h);
    const G = PI * r * r, M = PI * r * s, O = G + M;
    const fig = coneFig(r, h, { r: fu(r, "cm"), h: fu(h, "cm"), s: "s" });
    return {
      steps: [sr(`Quadriere r = ${fu(r, "cm")} und h = ${fu(h, "cm")}: ${fu(r * r, "cm²")} und ${fu(h * h, "cm²")}. Addiere beide für s², dann Wurzel.`, `Berechne zuerst s, dann den Oberflächeninhalt. ${CALC} Runde auf Zehntel. ${CARRY}`, [fig,
        T("s ≈ ", rg(s, 1, { unit: "cm", wrong: [[r + h, "Katheten darf man nicht addieren. Nutze $s^2 = r^2 + h^2$."], [Math.sqrt(Math.abs(h * h - r * r)), "s ist die Hypotenuse – addiere die Quadrate."]] })),
        T("M ≈ ", rg(M, 1, { pi: true, unit: "cm²", alts: [PI * r * roundTo(s, 1)], wrong: [[PI * r * h, "Im Mantel steht die Mantellinie s, nicht die Höhe h."], [2 * PI * r * s, "Der Mantel ist $\\pi \\cdot r \\cdot s$ – ohne den Faktor 2."]] })),
        T("O ≈ ", rg(O, 1, { pi: true, unit: "cm²", alts: [roundTo(G, 1) + roundTo(M, 1), G + PI * r * roundTo(s, 1), roundTo(G, 1) + roundTo(PI * r * roundTo(s, 1), 1)], wrong: [[G + PI * r * h, "Im Mantel steht die Mantellinie s, nicht die Höhe h."], [M, "Die Grundfläche fehlt noch."]] }))],
      `Gegeben sind r = ${fu(r, "cm")} und h = ${fu(h, "cm")}. Welche Strecke im Stützdreieck fehlt für den Mantel?`,
      `s = √(${pq(r, "cm")}² + ${pq(h, "cm")}²) ≈ ${fr(s, 1)} cm, M = π · ${fu(r, "cm")} · s ≈ ${fr(M, 1)} cm², O = π · ${pq(r, "cm")}² + M ≈ ${fr(O, 1)} cm².`,
      [W("Mantellinie", "Satz des Pythagoras im Stützdreieck.", [`s = √(${pq(r, "cm")}² + ${pq(h, "cm")}²) ≈ ${fr(s, 1)} cm`]), W("Mantel", "$M = \\pi \\cdot r \\cdot s$", [`M ≈ ${fr(M, 1)} cm²`]), W("Oberfläche", "Grundfläche dazu.", [`G ≈ ${fr(G, 1)} cm²`, `O ≈ ${fr(O, 1)} cm²`])])],
    };
  }
  // Stufe 3: Papiertüte (nur Mantel), Umfang und Höhe
  const ctx = pick(rng, [
    { what: "Eine spitze Papiertüte für Popcorn", u: [30, 45], h: [18, 26] },
    { what: "Eine spitze Tüte für gebrannte Mandeln", u: [20, 30], h: [12, 18] },
    { what: "Eine spitze Pommestüte", u: [28, 40], h: [16, 24] },
    { what: "Eine Tüte für Maronen", u: [25, 36], h: [15, 22] },
    { what: "Eine Spritztüte aus Backpapier", u: [18, 28], h: [14, 20] },
    { what: "Ein Blumentrichter aus Papier", u: [35, 50], h: [20, 30] },
  ]);
  const u = randInt(rng, ctx.u[0], ctx.u[1]), h = randInt(rng, ctx.h[0], ctx.h[1]);
  const r = u / (2 * PI), s = Math.sqrt(r * r + h * h), M = PI * r * s;
  const fig = coneFig(r, h, { h: fu(h, "cm") }, [], true);
  return {
    context: "tuete: " + ctx.what,
    steps: [sr(`Rechne zuerst 2 · π ≈ ${fr(2 * PI, 2)}. Dann teilst du den Umfang ${fu(u, "cm")} durch diese Zahl.`, `Wie viel Papier braucht man für den Mantel? ${CALC} ${CARRY}`, [T(`${ctx.what} hat oben den Umfang ${fu(u, "cm")} und ist ${fu(h, "cm")} tief. Sie ist oben offen.`), fig,
      T("r ≈ ", rg(r, 2, { unit: "cm", wrong: [[u / PI, "$u : \\pi$ ist der Durchmesser. Der Radius ist halb so groß."], [u / 2, "Der Umfang ist $2 \\cdot \\pi \\cdot r$. Teile durch $2 \\cdot \\pi$."]] })),
      T("s ≈ ", rg(s, 1, { unit: "cm", alts: [Math.sqrt(roundTo(r, 2) ** 2 + h * h)], wrong: [[r + h, "Nutze den Satz des Pythagoras: $s^2 = r^2 + h^2$."]] })),
      T("M ≈ ", rg(M, 0, { unit: "cm²", alts: [PI * roundTo(r, 2) * roundTo(s, 1), PI * roundTo(r, 2) * s], wrong: [[M + PI * r * r, "Die Tüte ist oben offen – nur der Mantel wird gebraucht."], [PI * r * h, "Im Mantel steht die Mantellinie s, nicht die Höhe."]] }))],
      `Der obere Rand ist ${fu(u, "cm")} lang, die Tüte ${fu(h, "cm")} tief. Welcher Radius gehört zu diesem Umfang?`,
      `r = ${fu(u, "cm")} : (2π) ≈ ${fr(r, 2)} cm, s = √((${fr(r, 2)} cm)² + ${pq(h, "cm")}²) ≈ ${fr(s, 1)} cm, M = π · r · s ≈ ${fr(M, 0)} cm².`,
      [W("Radius", "$u = 2 \\cdot \\pi \\cdot r$ nach r umstellen.", [`r = ${fu(u, "cm")} : (2π) ≈ ${fr(r, 2)} cm`]), W("Mantellinie", "Stützdreieck.", [`s ≈ ${fr(s, 1)} cm`]), W("Mantel", "Nur der Mantel, denn die Tüte ist offen.", [`M ≈ ${fr(M, 0)} cm²`])])],
  };
});

const coneSurfaceBack = block("kegel-oberflaeche-rueckwaerts", (level, rng) => {
  const r = level === 3 ? half(rng, 2, 12) : d1(rng, 2, 12);
  const s = level === 3 ? clean(r + half(rng, 2, 18)) : clean(r + d1(rng, 2, 18));
  if (level === 1) {
    const Mg = roundTo(PI * r * s, 1);
    const sx = Mg / (PI * r);
    const chain = chainTex([
      { l: "M", r: "\\pi \\cdot r \\cdot s", cmd: [":", "(\\pi \\cdot r)"] },
      { l: "s", r: "M : (\\pi \\cdot r)" },
      { l: "s", r: m`${Mg} : (\pi \cdot ${r}) \approx ${rg(sx, 1, { unit: "cm", wrong: [[Mg / r, "Du hast nur durch r geteilt. Teile durch $\\pi \\cdot r$."], [Mg / (2 * PI * r), "Der Mantel ist $\\pi \\cdot r \\cdot s$, ohne den Faktor 2."], [Mg / PI - r, "Teile durch das Produkt $\\pi \\cdot r$ – nicht erst durch π und dann minus r."]] })}` },
    ]);
    return {
      steps: [sr(`Berechne zuerst π · r = π · ${fu(r, "cm")} ≈ ${fr(PI * r, 2)}. Teile dann M = ${fr(Mg, 1)} cm² durch diese Zahl.`, `Berechne die Mantellinie s. ${CALC} Runde auf Zehntel.`, [T(`Ein Kegel hat den Radius r = ${fu(r, "cm")} und die Mantelfläche M = ${fr(Mg, 1)} cm².`), chain],
        `Gegeben sind M = ${fr(Mg, 1)} cm² und r = ${fu(r, "cm")}. Durch welches Produkt teilst du M, um s allein zu bekommen?`,
        `s = ${fr(Mg, 1)} cm² : (π · ${fu(r, "cm")}) ≈ ${fr(sx, 1)} cm`,
        [W("Formel aufschreiben", "Gegeben sind r und die Mantelfläche M, gesucht ist die Mantellinie s. Die Mantelfläche eines Kegels ist Pi mal r mal s.", [`M = π · r · s`]),
          W("Nach s umstellen", "s steht mit π und r in einem Produkt. Um s allein zu bekommen, teilst du M durch dieses Produkt.", [`s = M : (π · r)`]),
          W("Einsetzen", `Setze M = ${fr(Mg, 1)} cm² und r = ${fu(r, "cm")} ein. Klammer im Taschenrechner nicht vergessen.`, [`s = ${fr(Mg, 1)} cm² : (π · ${fu(r, "cm")})`, `s ≈ ${fr(sx, 1)} cm`])])],
    };
  }
  if (level === 2) {
    const Og = roundTo(PI * r * r + PI * r * s, 1);
    const M = Og - PI * r * r, sx = M / (PI * r);
    return {
      steps: [sr(`Berechne zuerst die Grundfläche G = π · ${pq(r, "cm")}² ≈ ${fr(PI * r * r, 1)} cm². Ziehe sie von O ab, dann bleibt M.`, `Berechne die Mantelfläche und die Mantellinie. ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`Ein Kegel hat den Radius r = ${fu(r, "cm")} und den Oberflächeninhalt O = ${fr(Og, 1)} cm².`),
        chainTex([
          { l: "M", r: m`O - \pi \cdot r^2 \approx ${rg(M, 1, { unit: "cm²", wrong: [[Og - 2 * PI * r, "Abziehen musst du die Grundfläche $\\pi \\cdot r^2$, nicht den Umfang."], [Og, "Das ist die ganze Oberfläche. Zieh die Grundfläche ab."]] })}` },
          { l: "s", r: m`M : (\pi \cdot r) \approx ${rg(sx, 1, { unit: "cm", alts: [roundTo(M, 1) / (PI * r)], wrong: [[Og / (PI * r), "Du hast die ganze Oberfläche geteilt. Zieh vorher die Grundfläche ab."], [M / r, "Teile durch $\\pi \\cdot r$."]] })}` },
        ])],
        `Die Oberfläche ist ${fr(Og, 1)} cm², der Kreis unten hat r = ${fu(r, "cm")}. Was ziehst du ab, bevor du durch π · r teilst?`,
        `M = ${fr(Og, 1)} cm² − π · ${pq(r, "cm")}² ≈ ${fr(M, 1)} cm², s = M : (π · ${fu(r, "cm")}) ≈ ${fr(sx, 1)} cm.`,
        [W("Mantel", "O = G + M, also M = O − G.", [`G = π · ${pq(r, "cm")}² ≈ ${fr(PI * r * r, 1)} cm²`, `M ≈ ${fr(M, 1)} cm²`]), W("Mantellinie", "$M = \\pi \\cdot r \\cdot s$ nach s umstellen.", [`s ≈ ${fr(sx, 1)} cm`])])],
    };
  }
  // Stufe 3: r aus O und s (quadratische Gleichung)
  const Og = roundTo(PI * r * r + PI * r * s, 1);
  const q = Og / PI;
  const rx = (-s + Math.sqrt(s * s + 4 * q)) / 2;
  return {
    steps: [sr(`Teile O = ${fr(Og, 1)} cm² durch π. Dann steht r² + ${f(s)}r auf der einen Seite.`, `Berechne den Radius r. ${CALC} Runde den Bruch O/π auf Hundertstel und r auf Zehntel. ${CARRY}`, [T(`Ein Kegel hat die Mantellinie s = ${fu(s, "cm")} und den Oberflächeninhalt O = ${fr(Og, 1)} cm².`),
      chainTex([
        { l: m`${Og}`, r: m`\pi r^2 + \pi \cdot ${s} \cdot r`, cmd: [":", "\\pi"] },
        { l: m`${rg(q, 2, { wrong: [[Og * PI, "Du musst durch π teilen, nicht mit π malnehmen."]] })}`, r: m`r^2 + ${s}r` },
        { l: "0", r: m`r^2 + ${s}r - \tfrac{O}{\pi}` },
        { l: "r", r: m`${rg(rx, 1, { unit: "cm", alts: [(-s + Math.sqrt(s * s + 4 * roundTo(q, 2))) / 2], wrong: [[Math.sqrt(q), "$r^2 + s \\cdot r$ ist mehr als $r^2$. Löse die quadratische Gleichung, z. B. mit der p-q-Formel."], [q / s, "Das $r^2$ darfst du nicht weglassen. Löse die quadratische Gleichung."], [(s + Math.sqrt(s * s + 4 * q)) / 2, "Achte auf das Vorzeichen: $r = -\\frac{s}{2} + \\sqrt{\\ldots}$."]] })}` },
      ])],
      `Gegeben sind s = ${fu(s, "cm")} und O = ${fr(Og, 1)} cm². Was entsteht, wenn du O durch π teilst?`,
      `O/π ≈ ${fr(q, 2)}; r² + ${f(s)}r − ${fr(q, 2)} = 0; r = −${f(s / 2)} + √(${f(s * s / 4)} + ${fr(q, 2)}) ≈ ${fr(rx, 1)} cm (die negative Lösung passt nicht).`,
      [W("Durch π", "Beide Seiten durch π teilen.", [`O/π ≈ ${fr(q, 2)}`]), W("Normalform", "Alles auf eine Seite bringen.", [`r² + ${f(s)}r − ${fr(q, 2)} = 0`]), W("p-q-Formel", "p = s, q = −O/π; nur die positive Lösung ist ein Radius.", [`r ≈ ${fr(rx, 1)} cm`])])],
  };
});

const coneWord = block("kegel-sachaufgaben", (level, rng) => {
  if (level === 1) {
    // f = Mantellinie : Radius (Form des Kegels), open = welche Seite offen ist
    const ctx = pick(rng, [
      { what: "Ein Partyhut", r: [6, 9], f: [2.2, 3], unit: "cm", open: "unten", flip: false },
      { what: "Ein Zauberhut für das Schultheater", r: [10, 14], f: [2.5, 3.5], unit: "cm", open: "unten", flip: false },
      { what: "Eine Waffeltüte", r: [2.5, 3.5], f: [3, 4], unit: "cm", open: "oben", flip: true },
      { what: "Ein Leitkegel (Verkehrshütchen)", r: [12, 17], f: [3, 3.8], unit: "cm", open: "unten", flip: false },
      { what: "Ein Kegelhut aus Stroh", r: [20, 26], f: [1.2, 1.45], unit: "cm", open: "unten", flip: false },
      { what: "Ein Laternenhut für das Kita-Fest", r: [7, 10], f: [1.8, 2.4], unit: "cm", open: "unten", flip: false },
      { what: "Das Dach eines Spielturms", r: [0.8, 1.2], f: [1.4, 1.9], unit: "m", open: "unten", flip: false },
    ]);
    const dec = ctx.unit === "m" ? 1 : ctx.r[0] < 4 ? 1 : 0;
    const r = dec ? d1(rng, ctx.r[0], ctx.r[1]) : randInt(rng, ctx.r[0], ctx.r[1]);
    const s = ctx.unit === "m" ? roundTo(r * (ctx.f[0] + rng() * (ctx.f[1] - ctx.f[0])), 1) : roundTo(r * (ctx.f[0] + rng() * (ctx.f[1] - ctx.f[0])), dec ? 1 : 0);
    const useD = rng() < 0.4;
    const M = PI * r * s;
    const unit2 = ctx.unit + "²";
    const d = ctx.unit === "m" ? 2 : 0;
    const wrong: [number, string][] = [
      [M + PI * r * r, `Der Kegel ist ${ctx.open} offen – die Grundfläche gehört nicht dazu.`],
      useD ? [2 * PI * r * s, "In die Formel gehört der Radius, nicht der Durchmesser."] : [2 * PI * r * s, "Der Mantel ist $\\pi \\cdot r \\cdot s$ – ohne den Faktor 2."],
    ];
    return {
      context: "hut: " + ctx.what,
      steps: [sr(useD ? `Halbiere den Durchmesser ${fu(2 * r, ctx.unit)}: r = ${fu(r, ctx.unit)}. Multipliziere r · s = ${fu(r, ctx.unit)} · ${fu(s, ctx.unit)}, dann mal π.` : `Multipliziere r · s = ${fu(r, ctx.unit)} · ${fu(s, ctx.unit)}. Dann mal π.`, `Wie viel Material braucht man für den Mantel (ohne Verschnitt)? ${CALC} ${d ? "Runde auf Hundertstel." : "Runde auf ganze " + unit2 + "."}`, [
        T(`${ctx.what} ist kegelförmig und ${ctx.open} offen. ${useD ? `Der Durchmesser der Öffnung ist ${fu(2 * r, ctx.unit)}` : `Der Radius der Öffnung ist ${fu(r, ctx.unit)}`}, die Mantellinie ist ${fu(s, ctx.unit)} lang.`),
        coneFig(r, Math.sqrt(s * s - r * r), { r: useD ? undefined : fu(r, ctx.unit), s: fu(s, ctx.unit) }, ["r", "s"], ctx.flip),
        T("M ≈ ", rg(M, d, { pi: true, unit: unit2, wrong }))],
        `${ctx.what} ist ${ctx.open} offen, ${useD ? "der Durchmesser ist " + fu(2 * r, ctx.unit) : "der Radius ist " + fu(r, ctx.unit)}. Welche Fläche fehlt dadurch?`,
        `${useD ? `r = ${fu(2 * r, ctx.unit)} : 2 = ${fu(r, ctx.unit)}; ` : ""}M = π · ${fu(r, ctx.unit)} · ${fu(s, ctx.unit)} ≈ ${fr(M, d)} ${unit2}`,
        [...(useD ? [W("Radius bestimmen", "Angegeben ist der Durchmesser. In die Formel gehört der Radius, also die Hälfte.", [`r = ${fu(2 * r, ctx.unit)} : 2 = ${fu(r, ctx.unit)}`])] : []),
          W("Was wird gebraucht?", `${ctx.what} ist ${ctx.open} offen. Es fehlt also die Grundfläche, du brauchst nur die Mantelfläche.`, [`M = π · r · s`]),
          W("Einsetzen", "Setze Radius und Mantellinie ein und rechne mit dem Taschenrechner.", [`M = π · ${fu(r, ctx.unit)} · ${fu(s, ctx.unit)}`, `M ≈ ${fr(M, d)} ${unit2}`])])],
    };
  }
  if (level === 2) {
    // h als Vielfaches von r je Bauwerk
    const ctx = pick(rng, [
      { n: "Kirchturms", r: [1.5, 3], k: [2.5, 4] }, { n: "Burgturms", r: [2.5, 4.5], k: [1, 1.8] }, { n: "Aussichtsturms", r: [2, 3.5], k: [0.8, 1.5] },
      { n: "Pavillons im Stadtpark", r: [2.5, 4.5], k: [0.4, 0.8] }, { n: "Wasserturms", r: [3, 5], k: [0.5, 1] }, { n: "Rundturms im Freizeitpark", r: [1.5, 3], k: [1, 2] },
      { n: "Gartenhauses mit rundem Grundriss", r: [1.2, 2], k: [0.5, 1] },
    ]);
    const mat = pick(rng, [{ n: "Schiefer", p: [95, 140] }, { n: "Kupferblech", p: [120, 180] }, { n: "Holzschindeln", p: [60, 90] }, { n: "Zinkblech", p: [70, 110] }, { n: "Dachziegeln", p: [45, 75] }]);
    const r = d1(rng, ctx.r[0], ctx.r[1]), h = Math.max(0.8, roundTo(r * (ctx.k[0] + rng() * (ctx.k[1] - ctx.k[0])), 1));
    const price = randInt(rng, mat.p[0], mat.p[1]);
    const s = Math.sqrt(r * r + h * h), M = PI * r * s;
    const Mr = roundTo(M, 1);
    const Malt = roundTo(PI * r * roundTo(s, 2), 1);
    const costMs = [{ value: roundTo((Mr + roundTo(PI * r * r, 1)) * price, 2), message: "Der Boden wird nicht gedeckt. Rechne nur mit der Dachfläche." }] as { value: number; message: string; remark?: boolean }[];
    if (Malt !== Mr) costMs.push({ value: roundTo(Malt * price, 2), message: "Fast – deine Dachfläche kam aus der gerundeten Mantellinie. Rechne mit der richtig gerundeten Fläche weiter.", remark: true });
    return {
      context: "dach: " + ctx.n,
      steps: [sr(`Quadriere r = ${fu(r, "m")} und h = ${fu(h, "m")}: ${fr(r * r, 2)} und ${fr(h * h, 2)}. Addiere beide für s², dann Wurzel.`, `Berechne die Dachfläche und die Kosten. ${CALC} Runde s auf Hundertstel und M auf Zehntel; rechne für die Kosten mit der gerundeten Fläche weiter.`, [
        T(`Das Dach eines ${ctx.n} ist ein Kegel mit dem Radius ${fu(r, "m")} und der Höhe ${fu(h, "m")}. Es wird mit ${mat.n} gedeckt; 1 m² kostet ${price} €.`),
        coneFig(r, h, { r: fu(r, "m"), h: fu(h, "m"), s: "s" }),
        T("Mantellinie s ≈ ", rg(s, 2, { unit: "m", wrong: [[r + h, "Nutze den Satz des Pythagoras: $s^2 = r^2 + h^2$."]] })),
        T("Dachfläche M ≈ ", rg(M, 1, { pi: true, unit: "m²", alts: [PI * r * roundTo(s, 2)], wrong: [[PI * r * h, "Im Mantel steht die Mantellinie s, nicht die Höhe."], [M + PI * r * r, "Nur der Mantel wird gedeckt, nicht der Boden."]] })),
        T("Kosten: ", num(roundTo(Mr * price, 2), { unit: "€", money: true, mistakes: costMs }))],
        `Das Dach hat r = ${fu(r, "m")} und h = ${fu(h, "m")}. Welche Strecke auf dem Mantel brauchst du für die Fläche?`,
        `s = √(${pq(r, "m")}² + ${pq(h, "m")}²) ≈ ${fr(s, 2)} m; M = π · ${fu(r, "m")} · s ≈ ${fr(M, 1)} m²; Kosten: ${fr(M, 1)} m² · ${price} €/m² = ${euro(Mr * price)}.`,
        [W("Mantellinie", "Stützdreieck aus r, h und s.", [`s ≈ ${fr(s, 2)} m`]), W("Dachfläche", "Nur der Mantel.", [`M ≈ ${fr(M, 1)} m²`]), W("Kosten", "Fläche mal Preis je m².", [`${fr(M, 1)} m² · ${price} €/m² = ${euro(Mr * price)}`])])],
    };
  }
  // Stufe 3: Lampenschirm aus Blech
  const ctx = pick(rng, [
    { obj: "einen kegelförmigen Lampenschirm", r: [12, 20], h: [10, 18] }, { obj: "den kegelförmigen Schirm einer Hängelampe", r: [15, 25], h: [10, 20] },
    { obj: "den kegelförmigen Schirm einer Stehlampe", r: [14, 22], h: [15, 25] }, { obj: "den kegelförmigen Schirm einer Pendelleuchte", r: [10, 18], h: [12, 22] },
    { obj: "den kegelförmigen Schirm einer Werkstattlampe", r: [15, 25], h: [8, 14] }, { obj: "das kegelförmige Dach einer Gartenlaterne", r: [12, 18], h: [8, 14] },
  ]);
  const r = randInt(rng, ctx.r[0], ctx.r[1]), h = randInt(rng, ctx.h[0], ctx.h[1]);
  const waste = pick(rng, [10, 12, 15, 20]);
  const price = randInt(rng, 25, 60), work = randInt(rng, 8, 25);
  const s = Math.sqrt(r * r + h * h), M = PI * r * s;
  const sheet = (M * (1 + waste / 100)) / 10000;
  const sheetR = roundTo(sheet, 2);
  const cost = roundTo(sheet * price, 2);
  const costAlt = roundTo(sheetR * price, 2);
  const remark = (v: number) => (Math.abs(v - cost) > 0.001 ? [{ value: v, message: "Fast – rechne mit der ungerundeten Blechfläche weiter.", remark: true }] : []);
  return {
    context: "lampe: " + ctx.obj,
    steps: [sr(`Quadriere r = ${fu(r, "cm")} und h = ${fu(h, "cm")}: ${fu(r * r, "cm²")} und ${fu(h * h, "cm²")}. Addiere beide für s², dann Wurzel.`, `Berechne Schritt für Schritt. ${CALC} ${CARRY}`, [
      T(`Eine Werkstatt fertigt ${ctx.obj} aus Blech (unten offen): Radius ${fu(r, "cm")}, Höhe ${fu(h, "cm")}. Für den Verschnitt kommen ${waste} % dazu. 1 m² Blech kostet ${price} €, die Arbeit ${work} €.`),
      coneFig(r, h, { r: fu(r, "cm"), h: fu(h, "cm"), s: "s" }),
      T("Mantelfläche M ≈ ", rg(M, 0, { pi: true, unit: "cm²", alts: [PI * r * roundTo(s, 1)], wrong: [[PI * r * h, "Im Mantel steht die Mantellinie s, nicht die Höhe."], [M + PI * r * r, "Der Schirm ist unten offen – ohne Grundfläche."]] })),
      T("Blech mit Verschnitt ≈ ", rg(sheet, 2, { unit: "m²", alts: [(roundTo(M, 0) * (1 + waste / 100)) / 10000], wrong: [[M / 10000, `Der Verschnitt fehlt noch: ${waste} % dazu.`], [(M * (1 + waste / 100)) / 100, "1 m² = 10 000 cm²."]] })),
      T("Blechkosten: ", num(cost, { unit: "€", money: true, mistakes: remark(costAlt) })),
      T("Materialkosten + Arbeit: ", num(roundTo(cost + work, 2), { unit: "€", money: true, mistakes: [{ value: cost, message: "Die Arbeit kommt noch dazu." }, ...remark(roundTo(costAlt + work, 2)).map((m0) => ({ ...m0, value: roundTo(costAlt + work, 2) }))].filter((m0) => Math.abs(m0.value - roundTo(cost + work, 2)) > 0.001) }))],
      `Der Schirm hat r = ${fu(r, "cm")} und h = ${fu(h, "cm")}. Welche Strecke auf dem Mantel fehlt für die Fläche?`,
      `s ≈ ${fr(s, 1)} cm, M ≈ ${fr(M, 0)} cm², mit ${waste} %: ≈ ${fr(sheet, 4)} m² (gerundet ${fr(sheet, 2)} m²), Blech ${euro(cost)}, gesamt ${euro(cost + work)}.`,
      [W("Mantel", "s aus dem Stützdreieck, dann $M = \\pi \\cdot r \\cdot s$.", [`s ≈ ${fr(s, 1)} cm`, `M ≈ ${fr(M, 0)} cm²`]), W("Verschnitt", `${waste} % mehr, dann durch 10 000 (cm² → m²).`, [`${fr(M, 0)} cm² · ${f(1 + waste / 100)} : 10 000 ≈ ${fr(sheet, 4)} m²`]), W("Kosten", "Ungerundete Blechfläche mal Preis, Arbeit dazu.", [`${fr(sheet, 4)} m² · ${price} €/m² ≈ ${euro(cost)}`, `${euro(cost)} + ${work} € = ${euro(cost + work)}`])])],
  };
});

/** Kegelrechnung eines Kindes mit einem Fehler: Zeilen (TeX), Index der ersten falschen Zeile, falsches O */
type ConeErr = "hs" | "Gs" | "Ms2" | "2pi" | "O2G";
const CONE_ERR_WHY: Record<ConeErr, string> = {
  hs: "Im Mantel steht die Mantellinie s, nicht die Höhe h.",
  Gs: "Die Grundfläche ist ein Kreis mit dem Radius r, nicht mit s.",
  Ms2: "Der Mantel ist nur ein Ausschnitt des Kreises mit Radius s: M = π · r · s.",
  "2pi": "Der Mantel ist π · r · s – ohne den Faktor 2.",
  O2G: "Ein Kegel hat nur eine Grundfläche: O = G + M.",
};
function coneSurfaceMistake(level: Level, rng: Rng) {
  const pool: ConeErr[] = level === 1 ? ["hs", "hs", "O2G"] : level === 2 ? ["Gs", "Gs", "hs", "O2G"] : ["Ms2", "Ms2", "2pi", "Gs", "O2G"];
  const err = pick(rng, pool);
  let r: number, h: number, sEx: number;
  if (rng() < 0.5) {
    const [a, b, c] = pick(rng, TRIPLES.filter((t) => t[2] <= 30));
    const swap = rng() < 0.5;
    r = swap ? b : a; h = swap ? a : b; sEx = c;
  } else {
    r = randInt(rng, 2, 12); h = randInt(rng, 3, 20); sEx = Math.sqrt(r * r + h * h);
  }
  const exactS = Math.abs(sEx - Math.round(sEx)) < 1e-9;
  const withS = level !== 1 && rng() < 0.6;
  // ohne s-Zeile ist s gegeben (auf Zehntel); mit s-Zeile rechnet das Kind mit dem gerundeten s weiter
  const s = exactS ? sEx : roundTo(sEx, 1);
  const G = PI * r * r, M = PI * r * (withS ? sEx : s);
  const gFirst = rng() < 0.6;
  const cm2 = "\\,\\text{cm}^2";
  const tn = (v: number) => fr(v, 1).replace(",", "{,}");
  const sT = exactS ? String(s) : tn(s);
  let Gw = PI * r * r, Mw = PI * r * s, gTex = `\\pi \\cdot ${r}^2`, mTex = `\\pi \\cdot ${r} \\cdot ${sT}`;
  if (err === "hs") { Mw = PI * r * h; mTex = `\\pi \\cdot ${r} \\cdot ${h}`; }
  if (err === "Gs") { Gw = PI * s * s; gTex = `\\pi \\cdot ${sT}^2`; }
  if (err === "Ms2") { Mw = PI * s * s; mTex = `\\pi \\cdot ${sT}^2`; }
  if (err === "2pi") { Mw = 2 * PI * r * s; mTex = `2 \\cdot \\pi \\cdot ${r} \\cdot ${sT}`; }
  const lines: { l: string; r: string; wrong: boolean }[] = [];
  if (withS) lines.push({ l: "s", r: `\\sqrt{${r}^2 + ${h}^2} ${exactS ? "=" : "\\approx"} ${sT}\\,\\text{cm}`, wrong: false });
  const gLine = { l: "G", r: `${gTex} \\approx ${tn(Gw)}${cm2}`, wrong: err === "Gs" };
  const mLine = { l: "M", r: `${mTex} \\approx ${tn(Mw)}${cm2}`, wrong: err === "hs" || err === "Ms2" || err === "2pi" };
  lines.push(...(gFirst ? [gLine, mLine] : [mLine, gLine]));
  const Ow = err === "O2G" ? 2 * roundTo(Gw, 1) + roundTo(Mw, 1) : roundTo(Gw, 1) + roundTo(Mw, 1);
  lines.push({ l: "O", r: `${err === "O2G" ? "2 \\cdot G + M" : "G + M"} \\approx ${tn(Ow)}${cm2}`, wrong: err === "O2G" });
  const bad = lines.findIndex((l) => l.wrong);
  return { r, h, s, sEx, exactS, G, M, lines, bad, Ow, withS, err, why: CONE_ERR_WHY[err] };
}

/** Lösungswege zu „Fehler bei Kegeloberflächen“: Schritt 1 (Zeile finden), Schritt 2 (richtig rechnen) */
function coneErrWorked(t: ReturnType<typeof coneSurfaceMistake>, chain: Content, O: number) {
  const sTxt = t.withS && !t.exactS ? "s" : fu(t.s, "cm");
  const wrongPlain: Record<ConeErr, string> = {
    hs: `M = π · ${t.r} · ${t.h}  (statt s steht h)`,
    Gs: `G = π · (${fu(t.s, "cm")})²  (statt r steht s)`,
    Ms2: `M = π · (${fu(t.s, "cm")})²  (statt r · s steht s · s)`,
    "2pi": `M = 2 · π · ${t.r} · ${fu(t.s, "cm")}  (der Faktor 2 ist zu viel)`,
    O2G: `O = 2 · G + M  (die Grundfläche ist doppelt gezählt)`,
  };
  const rightPlain: Record<ConeErr, string> = {
    hs: `M = π · r · s = π · ${fu(t.r, "cm")} · ${sTxt} ≈ ${fr(t.M, 1)} cm²`,
    Gs: `G = π · r² = π · (${fu(t.r, "cm")})² ≈ ${fr(t.G, 1)} cm²`,
    Ms2: `M = π · r · s = π · ${fu(t.r, "cm")} · ${sTxt} ≈ ${fr(t.M, 1)} cm²`,
    "2pi": `M = π · r · s = π · ${fu(t.r, "cm")} · ${sTxt} ≈ ${fr(t.M, 1)} cm²`,
    O2G: `O = G + M ≈ ${fr(t.G, 1)} cm² + ${fr(t.M, 1)} cm² ≈ ${fr(O, 1)} cm²`,
  };
  const before = t.bad > 0 ? [W(t.bad > 1 ? "Zeilen davor" : "Zeile davor", `${t.bad > 1 ? `Die Zeilen (1) bis (${t.bad}) benutzen` : "Zeile (1) benutzt"} die richtigen Formeln und die richtigen Zahlen. ${t.bad > 1 ? "Sie sind" : "Sie ist"} in Ordnung.`)] : [];
  const w1: WorkedLine[] = [
    { title: "Rechnung ansehen", text: "Prüfe Zeile für Zeile: Stimmt die Formel (G = π · r², M = π · r · s, O = G + M)? Stehen die richtigen Zahlen darin?", show: [chain] },
    ...before,
    W(`Zeile (${t.bad + 1}) ist falsch`, t.why, [wrongPlain[t.err], `richtig: ${rightPlain[t.err]}`]),
  ];
  const sLine = t.withS && !t.exactS ? [`s ≈ ${fr(t.sEx, 1)} cm (im Taschenrechner ungerundet weiterrechnen)`] : [];
  const w2: WorkedLine[] = [
    W("Falsche Zeile ersetzen", t.why, [rightPlain[t.err]]),
    W("Grundfläche", "Kreis mit Radius r.", [`G = π · (${fu(t.r, "cm")})² ≈ ${fr(t.G, 1)} cm²`]),
    W("Mantel", "Kreisausschnitt: Radius mal Mantellinie mal π.", [...sLine, `M = π · ${fu(t.r, "cm")} · ${sTxt} ≈ ${fr(t.M, 1)} cm²`]),
    W("Oberfläche", "Eine Grundfläche und der Mantel werden addiert.", [`O = ${fr(t.G, 1)} cm² + ${fr(t.M, 1)} cm² ≈ ${fr(O, 1)} cm²`]),
  ];
  return { w1, w2 };
}

const coneSurfaceErr = block("kegel-oberflaeche-fehler", (level, rng) => {
  const who = pick(rng, NAMES);
  const t = coneSurfaceMistake(level, rng);
  const O = t.G + t.M;
  const chain = chainTex(t.lines.map((l, i) => ({ l: l.l, r: l.r, label: `(${i + 1})` })), { align: "left" });
  const cw = coneErrWorked(t, chain, O);
  const options = t.lines.map((_, i) => `Zeile (${i + 1})`);
  const sGiven = t.exactS ? `${t.s} cm` : `${fr(t.s, 1)} cm`;
  const given = !t.withS ? `r = ${t.r} cm, h = ${t.h} cm und s = ${sGiven}` : `r = ${t.r} cm und h = ${t.h} cm`;
  const choice: Content = {
    t: "choice", options, answer: [t.bad],
    mistakes: options.map((_, i) => i).filter((i) => i !== t.bad).map((i) => ({ option: i, message: "Diese Zeile stimmt. Prüfe Formel und eingesetzte Zahlen der anderen Zeilen." })),
  };
  const alts = [roundTo(t.G, 1) + roundTo(t.M, 1)];
  if (t.withS && !t.exactS) alts.push(t.G + PI * t.r * t.s, roundTo(t.G, 1) + roundTo(PI * t.r * t.s, 1));
  return {
    steps: [
      sr(t.err === "Gs" ? `Berechne zuerst G = π · ${pq(t.r, "cm")}² ≈ ${fr(t.G, 1)} cm². Vergleiche diesen Wert mit der G-Zeile.`
        : t.err === "O2G" ? `Ein Kegel hat G ≈ ${fr(t.G, 1)} cm² und M ≈ ${fr(PI * t.r * t.s, 1)} cm². Wie setzt sich O daraus zusammen, und passt das zur O-Zeile?`
        : `Berechne M = π · r · s mit r = ${fu(t.r, "cm")} und s = ${fu(t.s, "cm")}. Vergleiche mit der M-Zeile.`, "In welcher Zeile steckt der erste Fehler?", [T(`${who} berechnet den Oberflächeninhalt eines Kegels mit ${given}:`), chain, choice],
        `Gegeben sind ${given}. Prüfe jede Zeile mit G=π·r², M=π·r·s und O=G+M.`, `Fehler in Zeile (${t.bad + 1}): ${t.why}`, cw.w1),
      sr(`G = π · ${pq(t.r, "cm")}² ≈ ${fr(t.G, 1)} cm². Wie groß ist der Mantel π · r · s?`, `Berechne den Oberflächeninhalt richtig. ${CALC} Runde auf Zehntel.${t.withS && !t.exactS ? ` ${CARRY}` : ""}`, [chain,
        T("O ≈ ", rg(O, 1, { pi: true, unit: "cm²", alts, wrong: [[t.Ow, "Das ist das Ergebnis mit dem Fehler. Rechne die falsche Zeile neu."]] }))],
        `Rechne G = π · (${fu(t.r, "cm")})² und M = π · r · s getrennt. Was machst du mit beiden Flächen?`, `G = π · (${t.r} cm)² ≈ ${fr(t.G, 1)} cm², M = π · ${t.r} cm · ${t.withS && !t.exactS ? fr(t.sEx, 3) + "…" : f(t.s)} cm ≈ ${fr(t.M, 1)} cm², O ≈ ${fr(O, 1)} cm².`, cw.w2),
    ],
  };
});

// ===========================================================================
// 5.6 Volumen eines Kegels

const coneVolume = block("kegel-volumen", (level, rng) => {
  if (level === 1) {
    const r = pick(rng, [randInt(rng, 2, 15), d1(rng, 1.5, 9.5)]), h = randInt(rng, 3, 25);
    const G = PI * r * r, V = (G * h) / 3;
    return {
      steps: [sr(`Quadriere zuerst r = ${fu(r, "cm")}: r² = ${fu(r * r, "cm²")}. Dann G = π · r².`, `Berechne die Grundfläche und das Volumen. ${CALC} Runde auf Zehntel. ${CARRY}`, [coneFig(r, h, { r: fu(r, "cm"), h: fu(h, "cm") }, ["h", "r"]),
        T("G = π · r² ≈ ", rg(G, 1, { pi: true, unit: "cm²", wrong: [[2 * PI * r, "$2 \\cdot \\pi \\cdot r$ ist der Umfang. Die Grundfläche ist $\\pi \\cdot r^2$."], [PI * r, "Im Quadrat steht r: $\\pi \\cdot r \\cdot r$."]] })),
        T("V = ⅓ · G · h ≈ ", rg(V, 1, { pi: true, unit: "cm³", alts: [(roundTo(G, 1) * h) / 3], wrong: [[G * h, "Beim Kegel fehlt noch der Faktor ⅓ – er hat ein Drittel des Zylindervolumens."], [(G * h) / 2, "Der Faktor ist ⅓, nicht ½."]] }))],
      `r = ${fu(r, "cm")} und h = ${fu(h, "cm")}. Berechne zuerst die Grundfläche, welcher Faktor fehlt dann für das Volumen?`,
      `G = π · ${pq(r, "cm")}² ≈ ${fr(G, 1)} cm²; V = ⅓ · π · ${pq(r, "cm")}² · ${fu(h, "cm")} ≈ ${fr(V, 1)} cm³.`,
      [W("Grundfläche", "Kreis mit Radius r.", [`G = π · ${pq(r, "cm")}² ≈ ${fr(G, 1)} cm²`]), W("Volumen", "Ein Drittel von $G \\cdot h$ – mit dem ungerundeten G.", [`V = ⅓ · π · ${pq(r, "cm")}² · ${fu(h, "cm")} ≈ ${fr(V, 1)} cm³`])])],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, [
      { what: "Ein Trichter", intro: "Ein Trichter ist innen kegelförmig", q: "Wie viele Liter passen hinein, wenn man unten zuhält?", d: [12, 24], h: [10, 20], flip: true },
      { what: "Ein Messbecher", intro: "Ein Messbecher ist innen kegelförmig (Spitze unten)", q: "Wie viele Liter fasst er?", d: [10, 16], h: [12, 20], flip: true },
      { what: "Ein Sandhaufen", intro: "Ein Sandhaufen im Sandkasten ist kegelförmig", q: "Wie viele Liter Sand sind das?", d: [40, 80], h: [15, 30], flip: false },
      { what: "Ein Haufen Vogelfutter", intro: "Ein Haufen Vogelfutter auf dem Futterbrett ist kegelförmig", q: "Wie viele Liter Futter sind das?", d: [14, 22], h: [6, 12], flip: false },
      { what: "Ein Sektglas", intro: "Ein Sektglas ist innen kegelförmig (Spitze unten)", q: "Wie viele Liter passen hinein?", d: [7, 10], h: [8, 12], flip: true },
      { what: "Ein Streusalzhaufen", intro: "Ein Haufen Streusalz im Bauhof ist kegelförmig", q: "Wie viele Liter Salz sind das?", d: [60, 120], h: [30, 60], flip: false },
      { what: "Eine Eiswaffel", intro: "Eine Eiswaffel ist innen kegelförmig", q: "Wie viele Liter Eis passen hinein (ohne Kugel oben)?", d: [5, 7], h: [10, 14], flip: true },
    ]);
    const d = randInt(rng, ctx.d[0], ctx.d[1]), h = randInt(rng, ctx.h[0], ctx.h[1]);
    const r = d / 2, V = (PI * r * r * h) / 3000;
    return {
      context: "kegel: " + ctx.what,
      steps: [sr(`Halbiere den Durchmesser ${fu(d, "cm")}: r = ${fu(r, "cm")}. Rechne dann ⅓ · π · r² · h in cm³ und teile durch 1000.`, `${ctx.q} ${CALC} Runde auf Hundertstel.`, [T(`${ctx.intro}: Durchmesser ${fu(d, "cm")}, Höhe ${fu(h, "cm")}.`),
        coneFig(r, h, { h: fu(h, "cm") }, ["h"], ctx.flip),
        T("V ≈ ", rg(V, 2, { pi: true, unit: "ℓ", wrong: [[(PI * d * d * h) / 3000, "Du hast den Durchmesser als Radius eingesetzt. Halbiere d zuerst."], [(PI * r * r * h) / 1000, "Der Faktor ⅓ fehlt."], [(PI * r * r * h) / 300, "1 ℓ = 1 dm³ = 1000 cm³."]], wrongAnyPlace: [[V * 1000, "Das ist das Volumen in cm³. Rechne in Liter um: 1000 cm³ = 1 ℓ."]] }))],
      `Der Durchmesser ist ${fu(d, "cm")}, die Höhe ${fu(h, "cm")}. Welchen Radius setzt du in die Volumenformel ein?`,
      `r = ${fu(r, "cm")}; V = ⅓ · π · ${pq(r, "cm")}² · ${fu(h, "cm")} ≈ ${fr(V * 1000, 0)} cm³ ≈ ${fr(V, 2)} ℓ.`,
      [W("Radius", "Halber Durchmesser.", [`r = ${fu(d, "cm")} : 2 = ${fu(r, "cm")}`]), W("Volumen", "$V = \\frac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h$", [`V = ⅓ · π · ${pq(r, "cm")}² · ${fu(h, "cm")} ≈ ${fr(V * 1000, 1)} cm³`]), W("Liter", "1000 cm³ = 1 ℓ", [`V ≈ ${fr(V, 2)} ℓ`])])],
    };
  }
  const r = randInt(rng, 2, 14), s = r + randInt(rng, 2, 14);
  const h = Math.sqrt(s * s - r * r), V = (PI * r * r * h) / 3;
  return {
    steps: [sr(`Quadriere s = ${fu(s, "cm")} und r = ${fu(r, "cm")}: ${fu(s * s, "cm²")} und ${fu(r * r, "cm²")}. Ziehe r² von s² ab, dann Wurzel für h.`, `Berechne zuerst die Höhe, dann das Volumen. ${CALC} Runde auf Zehntel. ${CARRY}`, [coneFig(r, h, { r: fu(r, "cm"), s: fu(s, "cm"), h: "h" }),
      T("h ≈ ", rg(h, 1, { unit: "cm", wrong: [[Math.sqrt(s * s + r * r), "s ist die Hypotenuse. Für h ziehst du $r^2$ von $s^2$ ab."], [s - r, "Nutze den Satz des Pythagoras: $h^2 = s^2 - r^2$."]] })),
      T("V ≈ ", rg(V, 1, { pi: true, unit: "cm³", alts: [(PI * r * r * roundTo(h, 1)) / 3], wrong: [[(PI * r * r * s) / 3, "Ins Volumen gehört die Höhe h, nicht die Mantellinie s."], [PI * r * r * h, "Der Faktor ⅓ fehlt."]] }))],
    `Gegeben sind r = ${fu(r, "cm")} und s = ${fu(s, "cm")}. Welche Strecke im Stützdreieck fehlt für das Volumen?`,
    `h = √(${pq(s, "cm")}² − ${pq(r, "cm")}²) ≈ ${fr(h, 1)} cm; V = ⅓ · π · ${pq(r, "cm")}² · h ≈ ${fr(V, 1)} cm³.`,
    [W("Höhe", "Pythagoras im Stützdreieck.", [`h = √(${pq(s, "cm")}² − ${pq(r, "cm")}²) = √(${fu(s * s - r * r, "cm²")}) ≈ ${fr(h, 1)} cm`]), W("Volumen", "$V = \\frac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h$", [`V = ⅓ · π · ${pq(r, "cm")}² · ${fr(h, 1)} cm ≈ ${fr(V, 1)} cm³`])])],
  };
});

const coneVolumeBack = block("kegel-volumen-rueckwaerts", (level, rng) => {
  if (level === 1) {
    const r = randInt(rng, 2, 12), h0 = d1(rng, 3, 25);
    const Vg = roundTo((PI * r * r * h0) / 3, 1);
    const h = (3 * Vg) / (PI * r * r);
    return {
      steps: [sr(`Multipliziere V = ${fr(Vg, 1)} cm³ mit 3: ${fr(3 * Vg, 1)} cm³. Dann teilst du durch π · r².`, `Berechne die Höhe h. ${CALC} Runde auf Zehntel.`, [T(`Ein Kegel hat das Volumen V = ${fr(Vg, 1)} cm³ und den Radius r = ${fu(r, "cm")}.`),
        chainTex([
          { l: "V", r: "\\tfrac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h", cmd: ["\\cdot", "3"] },
          { l: "3V", r: "\\pi \\cdot r^2 \\cdot h", cmd: [":", "(\\pi \\cdot r^2)"] },
          { l: "h", r: m`${rg(h, 1, { unit: "cm", wrong: [[Vg / (PI * r * r), "Das ·3 fehlt: Beim Umstellen wird aus ⅓ ein Faktor 3."], [(Vg / 3) / (PI * r * r), "Mal 3, nicht durch 3: ⅓ auf der rechten Seite wird links zu · 3."], [(3 * Vg) / (PI * r), "Im Nenner steht $r^2$, nicht r."]] })}` },
        ])],
        `V = ${fr(Vg, 1)} cm³ und r = ${fu(r, "cm")} sind bekannt. Was wird aus dem Faktor ⅓, wenn du mit 3 malnimmst?`,
        `h = 3 · ${fr(Vg, 1)} cm³ : (π · ${pq(r, "cm")}²) ≈ ${fr(h, 1)} cm`,
        [W("Mal 3", "Aus ⅓ · … wird links 3V.", [`3V = 3 · ${fr(Vg, 1)} cm³ = ${fr(3 * Vg, 1)} cm³`]), W("Teilen", "Durch $\\pi \\cdot r^2$ teilen.", [`h = ${fr(3 * Vg, 1)} cm³ : (π · ${pq(r, "cm")}²) ≈ ${fr(h, 1)} cm`])])],
    };
  }
  if (level === 2) {
    const r0 = d1(rng, 1.5, 12), h = randInt(rng, 3, 25);
    const Vg = roundTo((PI * r0 * r0 * h) / 3, 0);
    const r = Math.sqrt((3 * Vg) / (PI * h));
    return {
      steps: [sr(`Rechne zuerst 3 · V = 3 · ${fu(Vg, "cm³")} = ${fu(3 * Vg, "cm³")}. Teile durch π · h, dann Wurzel.`, `Berechne den Radius r. ${CALC} Runde auf Zehntel.`, [T(`Ein Kegel ist ${fu(h, "cm")} hoch und hat das Volumen V = ${fu(Vg, "cm³")}.`),
        chainTex([
          { l: "V", r: "\\tfrac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h", cmd: [":", "\\left(\\tfrac{1}{3} \\cdot \\pi \\cdot h\\right)"] },
          { l: "r^2", r: "\\frac{3V}{\\pi \\cdot h}" },
          { l: "r", r: m`${rg(r, 1, { unit: "cm", wrong: [[(3 * Vg) / (PI * h), "Das ist $r^2$. Zieh noch die Wurzel."], [Math.sqrt(Vg / (PI * h)), "Das ·3 fehlt: aus ⅓ wird beim Umstellen · 3."], [Math.sqrt((3 * Vg) / PI) / h, "Teile erst durch $\\pi \\cdot h$ und zieh dann die Wurzel."]] })}` },
        ])],
        `V = ${fu(Vg, "cm³")} und h = ${fu(h, "cm")} sind bekannt. Wie bekommst du r² allein auf eine Seite?`,
        `r² = 3 · ${fu(Vg, "cm³")} : (π · ${fu(h, "cm")}) ≈ ${fr(r * r, 2)} cm², r ≈ ${fr(r, 1)} cm`,
        [W("Umstellen", "Mal 3, durch $\\pi \\cdot h$.", [`r² = 3 · ${fu(Vg, "cm³")} : (π · ${fu(h, "cm")}) ≈ ${fr(r * r, 2)} cm²`]), W("Wurzel", "r ist positiv.", [`r ≈ ${fr(r, 1)} cm`])])],
    };
  }
  // Stufe 3: Füllstandsmarken an einem Kegelglas
  const glass = pick(rng, [
    { what: "Ein Cocktailglas", R: [5, 6], H: [7, 9], step: 50 },
    { what: "Eine Sektschale in Kegelform", R: [4.5, 5.5], H: [6, 8], step: 25 },
    { what: "Ein Messtrichter (unten verschlossen)", R: [6, 7], H: [10, 12], step: 100 },
    { what: "Ein Spitzglas für Eis", R: [4, 5], H: [9, 11], step: 25 },
    { what: "Ein kegelförmiger Messbecher", R: [5.5, 6.5], H: [11, 14], step: 100 },
  ]);
  const R = d1(rng, glass.R[0], glass.R[1]), H = d1(rng, glass.H[0], glass.H[1]);
  const Vt = (PI * R * R * H) / 3;
  const step = [glass.step, 100, 50, 25, 20, 10].find((st0) => 3 * st0 <= 0.9 * Vt) ?? 10;
  const marks = [1, 2, 3].map((i) => i * step);
  const x = (v: number) => H * Math.cbrt(v / Vt);
  return {
    context: "glas: " + glass.what,
    steps: [sr(`Das Gesamtvolumen ist ⅓ · π · ${pq(R, "cm")}² · ${fu(H, "cm")} ≈ ${fr(Vt, 1)} ml. Die Füllung wächst mit x³.`, `In welcher Höhe (von der Spitze aus) gehören die Marken? ${CALC} Runde auf Zehntel.`, [
      T(`${glass.what} ist innen ein auf der Spitze stehender Kegel: oben Radius ${fu(R, "cm")}, Höhe ${fu(H, "cm")}.`),
      coneFig(R, H, { r: fu(R, "cm"), h: fu(H, "cm") }, ["h", "r"], true),
      ...marks.map((v) => T(`${v} ml:  x ≈ `, rg(x(v), 1, { unit: "cm", wrong: [[(H * v) / Vt, "Der Radius wächst mit der Höhe – das Volumen wächst mit x³, nicht mit x."], [H * Math.sqrt(v / Vt), "Das Volumen wächst mit der dritten Potenz der Füllhöhe (r und x wachsen beide)."]] })))],
      `Der volle Kegel hat R = ${fu(R, "cm")} und H = ${fu(H, "cm")}. Wie ändert sich das Volumen, wenn die Füllhöhe x wächst?`,
      `Gesamtvolumen ≈ ${fr(Vt, 1)} ml; x = ${fu(H, "cm")} · ∛(V : ${fr(Vt, 1)} ml): ${marks.map((v) => `${v} ml → ${fr(x(v), 1)} cm`).join(", ")}.`,
      [W("Formel", "Bis zur Höhe x gefüllt: kleiner Kegel mit r = R/H · x.", ["$V(x) = \\frac{1}{3} \\cdot \\pi \\cdot (\\frac{R}{H})^2 \\cdot x^3$"]), W("Umstellen", "Nach x³ auflösen, dritte Wurzel ziehen.", [`x = ${fu(H, "cm")} · ∛(V : ${fr(Vt, 1)} ml)`, ...marks.map((v) => `${v} ml → ${fr(x(v), 1)} cm`)])])],
  };
});

const coneTable = block("kegel-tabelle", (level, rng) => {
  type Row = { r: number; h: number; s: number; G: number; V: number; O: number; given: ("r" | "h" | "s" | "G" | "V" | "O")[] };
  const make = (kind: "rh" | "sh" | "VG" | "Or"): Row => {
    const r = randInt(rng, 2, 9), h = randInt(rng, 3, 15);
    const s = Math.sqrt(r * r + h * h), G = PI * r * r;
    const row: Row = { r, h, s, G, V: (G * h) / 3, O: G + PI * r * s, given: ["r", "h"] };
    if (kind === "sh") {
      const s2 = randInt(rng, 5, 20), h2 = randInt(rng, Math.max(2, Math.ceil(s2 * 0.35)), s2 - 1);
      const r2 = Math.sqrt(s2 * s2 - h2 * h2), G2 = PI * r2 * r2;
      return { r: r2, h: h2, s: s2, G: G2, V: (G2 * h2) / 3, O: G2 + PI * r2 * s2, given: ["s", "h"] };
    }
    if (kind === "VG") {
      const Gg = roundTo(G, 1), Vg = roundTo(row.V, 1);
      const r2 = Math.sqrt(Gg / PI), h2 = (3 * Vg) / Gg, s2 = Math.sqrt(r2 * r2 + h2 * h2);
      return { r: r2, h: h2, s: s2, G: Gg, V: Vg, O: Gg + PI * r2 * s2, given: ["G", "V"] };
    }
    if (kind === "Or") {
      const Og = roundTo(row.O, 1);
      const s2 = (Og - G) / (PI * r), h2 = Math.sqrt(Math.max(0.01, s2 * s2 - r * r));
      return { r, h: h2, s: s2, G, V: (G * h2) / 3, O: Og, given: ["r", "O"] };
    }
    return row;
  };
  const kinds: ("rh" | "sh" | "VG" | "Or")[] = level === 1 ? ["rh", "rh"] : level === 2 ? ["sh", "sh"] : ["VG", "Or"];
  const rows = kinds.map(make);
  const cols = ["r", "h", "s", "G", "V", "O"] as const;
  const units: Record<string, string> = { r: "cm", h: "cm", s: "cm", G: "cm²", V: "cm³", O: "cm²" };
  const wrongFor = (row: Row, c: string): [number, string][] => {
    if (c === "s") return row.given.includes("O") ? [[row.O / (PI * row.r), "Zieh zuerst die Grundfläche ab: $M = O - \\pi \\cdot r^2$, dann $s = M : (\\pi \\cdot r)$."]] : [[row.r + row.h, "Nutze $s^2 = r^2 + h^2$."]];
    if (c === "G") return [[2 * PI * row.r, "Die Grundfläche ist $\\pi \\cdot r^2$, nicht der Umfang."]];
    if (c === "V") return [[row.G * row.h, "Der Faktor ⅓ fehlt."], [(row.G * row.s) / 3, "Ins Volumen gehört h, nicht s."]];
    if (c === "O") return [[PI * row.r * row.s, "Die Grundfläche gehört auch zur Oberfläche."], [row.G + PI * row.r * row.h, "Im Mantel steht s, nicht h."]];
    if (c === "h") return row.given.includes("V") ? [[row.V / row.G, "Beim Kegel ist $V = \\frac{1}{3} \\cdot G \\cdot h$, also h = 3V : G."]] : [[Math.sqrt(row.s * row.s + row.r * row.r), "Für h ziehst du $r^2$ von $s^2$ ab."]];
    if (c === "r") return [[row.G / PI, "Das ist $r^2$. Zieh noch die Wurzel."], [Math.sqrt(row.s * row.s + row.h * row.h), "Für r ziehst du $h^2$ von $s^2$ ab."]];
    return [];
  };
  // Spielraum für gerundete Zwischenwerte: Werte, die auf gerundeten r, h, s beruhen
  const altsFor = (row: Row, c: string) => {
    const rr = roundTo(row.r, 1), hr = roundTo(row.h, 1), sr = roundTo(row.s, 1), Gr = roundTo(row.G, 1);
    const alts: Record<string, number[]> = {
      r: [], h: [Math.sqrt(Math.max(0, sr * sr - rr * rr))], s: [Math.sqrt(rr * rr + hr * hr)],
      G: [PI * rr * rr], V: [(Gr * row.h) / 3, (Gr * hr) / 3, (PI * rr * rr * hr) / 3, (PI * rr * rr * row.h) / 3],
      O: [Gr + PI * rr * sr, Gr + PI * row.r * sr, PI * rr * rr + PI * rr * row.s, PI * rr * rr + PI * rr * sr, PI * rr * rr + PI * rr * Math.sqrt(rr * rr + hr * hr)],
    };
    return alts[c];
  };
  const body: Inline[][][] = rows.map((row) => cols.map((c) => (row.given.includes(c) ? [Number.isInteger(row[c]) ? f(row[c]) : fr(row[c], 1)] : [rg(row[c], 1, { alts: altsFor(row, c), wrong: wrongFor(row, c) })])));
  const head: Inline[][] = cols.map((c) => [`${c} in ${units[c]}`]);
  const worked = rows.map((row, i) => W(`Zeile ${i + 1}`, `gegeben ${row.given.join(" und ")}`, cols.filter((c) => !row.given.includes(c)).map((c) => `${c} ≈ ${fr(row[c], 1)} ${units[c]}`)));
  return {
    steps: [sr(level === 1 ? `In Zeile 1 quadrierst du r = ${fu(rows[0].r, "cm")} und h = ${fu(rows[0].h, "cm")}: ${fr(rows[0].r * rows[0].r, 2)} und ${fr(rows[0].h * rows[0].h, 2)}. Addiere beide für s².` : level === 2 ? `In Zeile 1 ziehst du h² von s² ab: ${fr(rows[0].s * rows[0].s, 2)} − ${fr(rows[0].h * rows[0].h, 2)}. Die Wurzel daraus ergibt r.` : `In Zeile 1 teilst du G durch π und ziehst die Wurzel, das ergibt r. Für h teilst du 3 · V durch G.`, `Ergänze die Tabelle für die Kegel. ${CALC} Runde auf Zehntel. ${CARRY}`, [coneFig(4, 7, { r: "r", h: "h", s: "s" }), tbl(head, body)],
      `In Zeile 1 sind ${level === 1 ? "r = " + fu(rows[0].r, "cm") + " und h = " + fu(rows[0].h, "cm") : level === 2 ? "s = " + fu(rows[0].s, "cm") + " und h = " + fu(rows[0].h, "cm") : "G = " + fr(rows[0].G, 1) + " cm² und V = " + fr(rows[0].V, 1) + " cm³"} gegeben. Welche Größe bestimmst du zuerst?`,
      rows.map((row, i) => `Zeile ${i + 1}: ` + cols.filter((c) => !row.given.includes(c)).map((c) => `${c} ≈ ${fr(row[c], 1)} ${units[c]}`).join(", ")).join("; "),
      worked)],
  };
});

const coneChange = block("kegel-volumen-veraenderung", (level, rng) => {
  if (level === 3) {
    const k = pick(rng, [0.5, 0.6, 0.7, 0.8, 0.9, 0.4, 0.3]);
    const share = clean(k ** 3);
    const g = pick(rng, [
      { n: "Ein kegelförmiges Cocktailglas", v: [150, 250] }, { n: "Ein Martiniglas", v: [120, 200] }, { n: "Ein kegelförmiges Spitzglas", v: [100, 180] },
      { n: "Ein kegelförmiger Messbecher", v: [250, 500] }, { n: "Ein kegelförmiger Partybecher", v: [150, 300] }, { n: "Ein kegelförmiger Eisbecher", v: [120, 250] },
    ]);
    const Vt = randInt(rng, g.v[0] / 10, g.v[1] / 10) * 10;
    const ctx = g.n;
    const fillY = clean(7 - 7 * k), fillW = clean(3.5 * k);
    const glassFig = solidFig([coneItem(3.5, 7, { h: "h" }, ["h"], true), { k: "segment", from: [-fillW, fillY], to: [fillW, fillY], color: "coral" }, ...vDim(4.6, fillY, 7, `${f(k * 100)} % von h`, 1)], 5);
    return {
      context: "glas: " + ctx,
      steps: [sr(`Radius und Höhe der Füllung sind ${f(k)}-mal so groß wie beim ganzen Glas. Für das Volumen rechnest du ${f(k)} · ${f(k)} · ${f(k)}.`, `Welcher Anteil des Volumens ist gefüllt? ${CALC} Runde die Füllmenge auf ganze ml.`, [
        T(`${ctx} (Spitze unten) fasst randvoll ${Vt} ml. Die Flüssigkeit steht bei ${f(k * 100)} % der Höhe.`),
        glassFig,
        T("Anteil: ", ex(share, { wrong: [[k, "Die Füllung ist ein kleinerer Kegel: Radius UND Höhe sind kleiner. Das Volumen ändert sich mit k³."], [clean(k * k), "Es ändern sich Radius (k²) und Höhe (k) – zusammen k³."]] }), "   Füllmenge ≈ ", rg(Vt * share, 0, { unit: "ml", wrong: [[Vt * k, "Das Volumen wächst nicht gleichmäßig mit der Höhe – rechne mit k³."]] }))],
        `Das Glas fasst ${Vt} ml, die Flüssigkeit steht bei ${f(k * 100)} % der Höhe. Wie ändern sich Radius und Höhe der Füllung?`,
        `Radius und Höhe × ${f(k)}, Volumen × ${f(k)}³ = ${f(share)}; ${Vt} ml · ${f(share)} ≈ ${fr(Vt * share, 0)} ml.`,
        [W("Ähnlicher Kegel", "Die Füllung hat dieselbe Form: r und h werden mit demselben Faktor k verkleinert.", [`k = ${f(k)}`]), W("Volumen", "$V = \\frac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h$: $r^2$ bringt k², h bringt k.", [`k³ = ${f(k)}³ = ${f(share)}`, `${Vt} ml · ${f(share)} ≈ ${fr(Vt * share, 0)} ml`])])],
    };
  }
  const V = randInt(rng, 6, 150) * 4;
  const variants = level === 1
    ? [{ t: "die Höhe verdoppelt", k: 2 }, { t: "die Höhe verdreifacht", k: 3 }, { t: "die Höhe halbiert", k: 0.5 }, { t: "die Höhe vervierfacht", k: 4 }, { t: "die Höhe verfünffacht", k: 5 }, { t: "die Höhe geviertelt", k: 0.25 }]
    : [{ t: "der Radius verdoppelt", a: 2, b: 1 }, { t: "der Radius verdreifacht", a: 3, b: 1 }, { t: "Radius und Höhe verdoppelt", a: 2, b: 2, pl: true }, { t: "der Radius halbiert", a: 0.5, b: 1 },
      { t: "der Radius verdoppelt und die Höhe halbiert", a: 2, b: 0.5 }, { t: "Radius und Höhe halbiert", a: 0.5, b: 0.5, pl: true }, { t: "Radius und Höhe verdreifacht", a: 3, b: 3, pl: true }, { t: "der Radius verdreifacht und die Höhe halbiert", a: 3, b: 0.5 }];
  const v0 = pick(rng, variants as { t: string; k?: number; a?: number; b?: number; pl?: boolean }[]);
  const v = { ...v0, k: v0.k ?? clean(v0.a! * v0.a! * v0.b!) };
  const wrong: [number, string][] = level === 1
    ? [[clean(v.k * v.k), "Die Höhe steht nicht im Quadrat – nur der Radius."], [clean(1 / v.k), "Wird die Höhe größer, wird auch das Volumen größer (und umgekehrt)."]]
    : [
      ...(v.b === 1 ? [[v.a!, "Der Radius steht im Quadrat – quadriere seinen Faktor."] as [number, string]] : [[clean(v.a! * v.b!), "Das Volumen ändert sich nicht wie die Längen: r steht im Quadrat."] as [number, string], [clean(v.a! * v.a!), "Auch die Höhe ändert sich – nimm ihren Faktor noch dazu."] as [number, string]]),
      [clean(1 / v.k), "Wird der Kegel größer, wird auch das Volumen größer (und umgekehrt)."],
    ];
  return {
    steps: [sr(level === 1 ? `V = ${V} cm³. In ⅓ · π · r² · h steht h nur einmal, also wächst V im selben Verhältnis wie h.` : v.b === 1 ? `V = ${V} cm³. Im Volumen steht r im Quadrat, h bleibt gleich, also wächst V mit dem Quadrat des Faktors.` : `V = ${V} cm³. Im Volumen steht r im Quadrat und h einmal, nimm also den Radiusfaktor zweimal und den Höhenfaktor einmal.`, `Wie ändert sich das Volumen? Gib den Faktor und das neue Volumen an.`, [
      T(`Ein Kegel hat das Volumen ${V} cm³. Nun ${v.pl ? "werden" : "wird"} ${v.t}.`),
      T("Das Volumen wird mit dem Faktor ", ex(v.k, { wrong }), " multipliziert.   Neues Volumen: ", ex(V * v.k, { unit: "cm³", wrong: wrong.map(([w, msg]) => [V * w, msg] as [number, string]) }))],
      `Das Volumen ${V} cm³ ist gegeben. Welche Faktoren ändern sich, wenn ${v.t} ${v.pl ? "werden" : "wird"}?`,
      `Faktor ${v.a !== undefined ? `${f(v.a)}² · ${f(v.b!)} = ` : ""}${f(v.k)}: ${V} cm³ · ${f(v.k)} = ${f(V * v.k)} cm³.`,
      [W("Formel", "r steht im Quadrat, h einfach.", ["$V = \\frac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h$"]), W("Faktor", `Hier ${v.pl ? "werden" : "wird"} ${v.t}.`, [`Faktor ${f(v.k)}`, `${V} cm³ · ${f(v.k)} = ${f(V * v.k)} cm³`])])],
  };
});

const coneCompare = block("kegel-volumen-vergleich", (level, rng) => {
  if (level === 1) {
    const r = randInt(rng, 2, 9), h = randInt(rng, 4, 15);
    const Vz = PI * r * r * h;
    const back = rng() < 0.4;
    const Vg = roundTo(back ? Vz / 3 : Vz, 1);
    const k = scaleFor(Math.max(2 * r, h), 6);
    const fig = solidFig([cylItem(r * k, h * k, { r: "r", h: "h" }, ["r"]), at(coneItem(r * k, h * k, { r: "r", h: "h" }, ["h", "r"]), [2 * r * k + 3.5, 0])]);
    return {
      steps: [st(back ? "Wie groß ist das Volumen des Zylinders?" : "Wie groß ist das Volumen des Kegels? Runde auf Zehntel.", [
        T(back ? `Kegel und Zylinder haben gleiche Grundfläche und gleiche Höhe. Der Kegel hat das Volumen ${fr(Vg, 1)} cm³.` : `Zylinder und Kegel haben gleiche Grundfläche und gleiche Höhe. Der Zylinder hat das Volumen ${fr(Vg, 1)} cm³.`), fig,
        T(back ? "V(Zylinder) = " : "V(Kegel) ≈ ", back ? ex(Vg * 3, { unit: "cm³", wrong: [[Vg / 3, "Der Zylinder ist größer als der Kegel – dreimal so groß."], [Vg * 2, "Der Kegel ist ein Drittel des Zylinders, nicht die Hälfte."]] }) : rg(Vg / 3, 1, { unit: "cm³", wrong: [[Vg * 3, "Der Kegel ist kleiner als der Zylinder."], [Vg / 2, "Der Kegel ist ein Drittel des Zylinders, nicht die Hälfte."]] }))],
        `Kegel und Zylinder sind gleich hoch und gleich breit. Der ${back ? "Kegel" : "Zylinder"} hat ${fr(Vg, 1)} cm³, wie oft passt der Kegel in den Zylinder?`,
        back ? `V(Zylinder) = 3 · ${fr(Vg, 1)} cm³ = ${fr(Vg * 3, 1)} cm³` : `V(Kegel) = ${fr(Vg, 1)} cm³ : 3 ≈ ${fr(Vg / 3, 1)} cm³`,
        [W("Zusammenhang", "Haben Kegel und Zylinder gleiche Grundfläche und gleiche Höhe, ist der Kegel genau ein Drittel so groß. In den Zylinder passen also 3 Kegel.", ["V(Kegel) = V(Zylinder) : 3"]),
          back
            ? W("Zylinder berechnen", "Gegeben ist der Kegel. Der Zylinder ist dreimal so groß, also malnehmen.", [`V(Zylinder) = 3 · ${fr(Vg, 1)} cm³ = ${fr(Vg * 3, 1)} cm³`])
            : W("Kegel berechnen", "Gegeben ist der Zylinder. Der Kegel ist ein Drittel davon, also teilen.", [`V(Kegel) = ${fr(Vg, 1)} cm³ : 3 ≈ ${fr(Vg / 3, 1)} cm³`])])],
    };
  }
  if (level === 2) {
    // drei Körper (Kegel, Kegel oder Pyramide, Zylinder) in zufälliger Reihenfolge
    for (let tries = 0; ; tries++) {
      type Body = { kind: "Kegel" | "Pyramide" | "Zylinder"; r: number; h: number; V: number };
      const mkBody = (kind: Body["kind"]): Body => {
        const r = kind === "Zylinder" ? randInt(rng, 2, 4) : kind === "Pyramide" ? randInt(rng, 4, 10) : randInt(rng, 2, 7);
        const h = kind === "Zylinder" ? randInt(rng, 3, 8) : randInt(rng, 4, 16);
        const V = kind === "Zylinder" ? PI * r * r * h : kind === "Kegel" ? (PI * r * r * h) / 3 : (r * r * h) / 3;
        return { kind, r, h, V };
      };
      const bodies = shuffle(rng, [mkBody("Kegel"), mkBody(rng() < 0.5 ? "Kegel" : "Pyramide"), mkBody("Zylinder")]);
      const vol = bodies.map((b0) => b0.V);
      const sorted = [...vol].sort((x, y) => y - x);
      if ((sorted[0] - sorted[1]) / sorted[0] < 0.08 && tries < 60) continue;
      const best = vol.indexOf(sorted[0]);
      const k = scaleFor(Math.max(...bodies.map((b0) => Math.max(2 * b0.r, b0.h))), 5.5);
      const L = ["A", "B", "C"];
      const items: FigureItem[] = [];
      let x = 0;
      bodies.forEach((b0, i) => {
        const w = b0.kind === "Pyramide" ? b0.r * k : 2 * b0.r * k;
        const cx = x + (b0.kind === "Pyramide" ? 0 : b0.r * k);
        if (b0.kind === "Kegel") items.push(at(coneItem(b0.r * k, b0.h * k, { r: fu(b0.r, "cm"), h: fu(b0.h, "cm") }, ["r"]), [cx, 0]));
        if (b0.kind === "Zylinder") items.push(at(cylItem(b0.r * k, b0.h * k, { r: fu(b0.r, "cm"), h: fu(b0.h, "cm") }, ["r"]), [cx, 0]));
        if (b0.kind === "Pyramide") { const a0 = clean(b0.r * k); items.push({ k: "solid", shape: "pyramid", at: [clean(x), 0], base: [[0, 0], [a0, 0], [a0, a0], [0, a0]], h: clean(b0.h * k), labels: { a: fu(b0.r, "cm") }, show: ["h"] }, textLeft([clean(x - 0.2), clean(-b0.h * k * 0.5)], `h = ${fu(b0.h, "cm")}`)); }
        const top = b0.kind === "Pyramide" ? -b0.h * k - b0.r * k * 0.25 : -b0.h * k;
        items.push({ k: "text", at: [clean(b0.kind === "Pyramide" ? x + (b0.r * k) * 0.75 : cx), clean(top - 0.8)], text: L[i] });
        x += w + (b0.kind === "Pyramide" ? b0.r * k * 0.5 : 0) + 5;
      });
      const fig = solidFig(items, 3);
      const names = bodies.map((b0, i) => `${b0.kind} ${L[i]}`);
      const pickNode: Content = {
        t: "choice", options: names, answer: [best],
        mistakes: [0, 1, 2].filter((i) => i !== best).map((i) => ({ option: i, message: bodies[i].kind === "Zylinder" ? "Der Zylinder hat keinen Faktor ⅓ – aber prüfe seine Maße. Rechne nach." : "Achte darauf: Der Radius geht im Quadrat ein, die Höhe nur einfach. Rechne nach." })),
      };
      const formula = (b0: Body) => (b0.kind === "Zylinder" ? "π · r² · h" : b0.kind === "Kegel" ? "⅓ · π · r² · h" : "⅓ · a² · h");
      return {
        steps: [
          sr(`A grob: ${bodies[0].kind === "Pyramide" ? "a" : "r"} = ${fu(bodies[0].r, "cm")}, h = ${fu(bodies[0].h, "cm")} in die Formel, das ergibt ≈ ${fr(bodies[0].V, 0)} cm³. Schätze B und C genauso.`, "Schätze zuerst: Welcher Körper hat das größte Volumen?", [fig, pickNode], `A hat ${bodies[0].kind === "Pyramide" ? "a = " + fu(bodies[0].r, "cm") : "r = " + fu(bodies[0].r, "cm")} und h = ${fu(bodies[0].h, "cm")}. Welche Formeln brauchst du für A, B und C?`,
            `${names[best]} hat das größte Volumen.`,
            [W("Formeln", "Der Radius (bei der Pyramide die Seite a) zählt im Quadrat, die Höhe nur einfach. Kegel und Pyramide haben den Faktor ⅓, der Zylinder nicht.", ["Zylinder: π · r² · h", "Kegel: ⅓ · π · r² · h", "Pyramide: ⅓ · a² · h"]),
              W("Grob rechnen", "Ein bloßer Blick auf die Zeichnung täuscht leicht. Rechne jeden Körper grob durch.", bodies.map((b0, i) => `${names[i]}: ${formula(b0)} ≈ ${fr(b0.V, 0)} cm³`)),
              W("Vergleichen", `Das größte Volumen hat ${names[best]}.`, [`${names[best]}: ≈ ${fr(sorted[0], 0)} cm³`])]),
          sr(`Beginne bei A: ${bodies[0].kind === "Pyramide" ? "a" : "r"}² = ${fu(bodies[0].r, "cm")} · ${fu(bodies[0].r, "cm")} = ${fu(bodies[0].r ** 2, "cm²")}. ${bodies[0].kind === "Zylinder" ? "Dann mal π und mal die Höhe." : bodies[0].kind === "Kegel" ? "Dann mal π, mal die Höhe und durch 3." : "Dann mal die Höhe und durch 3."}`, `Prüfe durch Rechnen. ${CALC} Runde auf ganze cm³.`, [fig,
            ...bodies.map((b0, i) => T(`${names[i]}: V ≈ `, rg(b0.V, 0, { pi: b0.kind !== "Pyramide", unit: "cm³", wrong: b0.kind === "Zylinder" ? [[b0.V / 3, "Beim Zylinder gibt es keinen Faktor ⅓."]] : [[b0.V * 3, `Bei der ${b0.kind === "Kegel" ? "Kegelformel" : "Pyramidenformel"} fehlt der Faktor ⅓.`]] })))],
            `Beginne mit A: ${bodies[0].kind} mit ${bodies[0].kind === "Pyramide" ? "a = " + fu(bodies[0].r, "cm") : "r = " + fu(bodies[0].r, "cm")} und h = ${fu(bodies[0].h, "cm")}. Welche Formel gehört dazu?`,
            bodies.map((b0, i) => `${L[i]}: ${formula(b0)} ≈ ${fr(b0.V, 0)} cm³`).join("; ") + ".",
            [...bodies.map((b0, i) => W(names[i], b0.kind === "Zylinder" ? "Grundfläche mal Höhe, ohne den Faktor ⅓." : b0.kind === "Kegel" ? "Ein Drittel von Grundfläche (Kreis) mal Höhe." : "Ein Drittel von Grundfläche (Quadrat mit Seite a) mal Höhe.",
              [b0.kind === "Zylinder" ? `V = π · ${pq(b0.r, "cm")}² · ${fu(b0.h, "cm")}` : b0.kind === "Kegel" ? `V = ⅓ · π · ${pq(b0.r, "cm")}² · ${fu(b0.h, "cm")}` : `V = ⅓ · ${pq(b0.r, "cm")}² · ${fu(b0.h, "cm")}`, `V ≈ ${fr(b0.V, 0)} cm³`])),
              W("Ergebnis", `Der Vergleich bestätigt: ${names[best]} ist am größten.`)]),
        ],
      };
    }
  }
  // Stufe 3: Doppelkegel
  const dk = pick(rng, [
    { n: "Ein Doppelkegel aus Holz", r: [3, 8], f: [1.5, 3] }, { n: "Ein Kreisel in Doppelkegelform", r: [2, 4], f: [1.2, 2] },
    { n: "Eine Christbaumspitze in Doppelkegelform", r: [2, 4], f: [3, 5] }, { n: "Ein Doppelkegel aus Knete", r: [2, 5], f: [1.5, 3] },
    { n: "Eine Holzperle in Doppelkegelform", r: [1, 1.5], f: [1.5, 2.5] }, { n: "Ein Lampenschirm in Doppelkegelform", r: [10, 18], f: [1.2, 2] },
  ]);
  const r = dk.r[1] <= 1.5 ? half(rng, dk.r[0], dk.r[1]) : randInt(rng, dk.r[0], dk.r[1]);
  const H = dk.r[1] <= 1.5 ? roundTo(r * (dk.f[0] + rng() * (dk.f[1] - dk.f[0])), 1) : Math.max(2, Math.round(r * (dk.f[0] + rng() * (dk.f[1] - dk.f[0]))));
  const h1 = clean(H * pick(rng, [0.35, 0.4, 0.45, 0.55, 0.6, 0.65]));
  const V = (PI * r * r * H) / 3;
  const k = scaleFor(Math.max(2 * r, H), 8);
  const up = coneItem(r * k, h1 * k, { r: fu(r, "cm") }, ["r"]);
  const items: FigureItem[] = [up, ...coneBelow(r * k, (H - h1) * k), ...vDim(r * k + 1.2, -h1 * k, (H - h1) * k, fu(H, "cm"), 1)];
  const ctx = dk.n;
  return {
    context: "doppelkegel: " + ctx,
    steps: [sr(`Die beiden Teilhöhen ergeben zusammen ${fu(H, "cm")}. Beide Kegel haben dieselbe Grundfläche π · r², nur die Höhen addieren sich.`, `Berechne das Volumen. ${CALC} Runde auf Zehntel.`, [T(`${ctx} besteht aus zwei Kegeln mit gemeinsamer Grundfläche (r = ${fu(r, "cm")}). Die Gesamthöhe ist ${fu(H, "cm")}; wie sich die Höhe aufteilt, ist nicht bekannt.`), solidFig(items, 3.2),
      T("V ≈ ", rg(V, 1, { pi: true, unit: "cm³", wrong: [[PI * r * r * H, "Beide Teile sind Kegel – der Faktor ⅓ fehlt."], [(2 * PI * r * r * H) / 3, "Die Höhen der beiden Kegel ergeben zusammen H – du brauchst H nicht doppelt."]] }))],
      `Der Doppelkegel hat r = ${fu(r, "cm")} und die Gesamthöhe ${fu(H, "cm")}. Wie hängen die beiden Teilhöhen zusammen?`,
      `V = ⅓ · π · r² · h₁ + ⅓ · π · r² · h₂ = ⅓ · π · r² · (h₁ + h₂) = ⅓ · π · ${pq(r, "cm")}² · ${fu(H, "cm")} ≈ ${fr(V, 1)} cm³`,
      [W("Summe", "Zwei Kegel mit gleicher Grundfläche.", ["$V = \\frac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h_1 + \\frac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h_2$"]), W("Ausklammern", "h₁ + h₂ ist die Gesamthöhe.", [`V = ⅓ · π · ${pq(r, "cm")}² · ${fu(H, "cm")} ≈ ${fr(V, 1)} cm³`])])],
  };
});

const coneVolumeErr = block("kegel-volumen-fehler", (level, rng) => {
  const who = pick(rng, NAMES);
  let r: number, h: number, s: number;
  if (rng() < 0.5) {
    const [a, b, c] = pick(rng, TRIPLES.filter((t) => t[2] <= 30));
    const swap = rng() < 0.5;
    r = swap ? b : a; h = swap ? a : b; s = c;
  } else {
    r = randInt(rng, 2, 15); h = randInt(rng, 3, 25); s = roundTo(Math.sqrt(r * r + h * h), 1);
  }
  const V = (PI * r * r * h) / 3;
  const correct = rng() < 0.4;
  type E = "third" | "half" | "s" | "d" | "2pi";
  const pool: E[] = level === 1 ? ["third", "third", "half"] : level === 2 ? ["s", "s", "third", "d"] : ["2pi", "2pi", "s", "d"];
  const err = pick(rng, pool);
  const n = (v: number) => String(v).replace(".", "{,}");
  let tex = `V = \\tfrac{1}{3} \\cdot \\pi \\cdot ${n(r)}^2 \\cdot ${n(h)}`, Vk = V, why = "";
  if (!correct) {
    if (err === "third") { tex = `V = \\pi \\cdot ${n(r)}^2 \\cdot ${n(h)}`; Vk = PI * r * r * h; why = "Der Faktor ⅓ fehlt – so wäre es das Volumen eines Zylinders."; }
    if (err === "half") { tex = `V = \\tfrac{1}{2} \\cdot \\pi \\cdot ${n(r)}^2 \\cdot ${n(h)}`; Vk = (PI * r * r * h) / 2; why = "Der Faktor beim Kegel ist ⅓, nicht ½."; }
    if (err === "s") { tex = `V = \\tfrac{1}{3} \\cdot \\pi \\cdot ${n(r)}^2 \\cdot ${n(s)}`; Vk = (PI * r * r * s) / 3; why = "Eingesetzt wurde die Mantellinie s statt der Höhe h."; }
    if (err === "d") { tex = `V = \\tfrac{1}{3} \\cdot \\pi \\cdot ${n(2 * r)}^2 \\cdot ${n(h)}`; Vk = (PI * 4 * r * r * h) / 3; why = "Eingesetzt wurde der Durchmesser statt des Radius."; }
    if (err === "2pi") { tex = `V = \\tfrac{1}{3} \\cdot 2 \\cdot \\pi \\cdot ${n(r)} \\cdot ${n(h)}`; Vk = (2 * PI * r * h) / 3; why = "G wurde mit 2 · π · r berechnet – das ist der Umfang, nicht die Grundfläche π · r²."; }
  }
  const wrongPlain = { third: `V = π · ${r}² · ${h}`, half: `V = ½ · π · ${r}² · ${h}`, s: `V = ⅓ · π · ${r}² · ${f(s)}  (s statt h)`, d: `V = ⅓ · π · ${2 * r}² · ${h}  (d statt r)`, "2pi": `V = ⅓ · 2 · π · ${r} · ${h}  (Umfang statt Grundfläche)` }[err];
  const sT = f(s);
  const given = level === 1 ? `r = ${r} cm und h = ${h} cm` : `d = ${2 * r} cm, h = ${h} cm und s = ${sT} cm`;
  const calc = { t: "math" as const, tex: `${tex} \\approx ${fr(Vk, 1).replace(",", "{,}")}\\,\\text{cm}^3` };
  return {
    steps: [
      st("Ist die Rechnung richtig?", [T(`${who} berechnet das Volumen eines Kegels mit ${given}:`), calc,
        { t: "choice", options: ["richtig", "falsch"], answer: [correct ? 0 : 1], mistakes: [{ option: correct ? 1 : 0, message: correct ? "Prüfe noch einmal: Faktor ⅓, Radius, Höhe h – alles passt." : "Vergleiche mit $V = \\frac{1}{3} \\cdot \\pi \\cdot r^2 \\cdot h$: Stimmt jeder Faktor und jede eingesetzte Zahl?" }] }],
        `Gegeben sind ${given}. Stimmen die eingesetzten Zahlen zu ⅓, π und r²?`, correct ? "Die Rechnung ist richtig." : why,
        [W("Formel", "Das Kegelvolumen ist ein Drittel von Grundfläche mal Höhe. Die Grundfläche ist der Kreis π · r².", ["V = ⅓ · π · r² · h"]),
          W("Gegebene Maße", level === 1 ? "Radius und Höhe stehen direkt in der Aufgabe." : "Gegeben ist der Durchmesser. Der Radius ist die Hälfte. Die Mantellinie s wird für das Volumen nicht gebraucht, nur die Höhe h.", level === 1 ? [`r = ${r} cm`, `h = ${h} cm`] : [`r = ${2 * r} cm : 2 = ${r} cm`, `h = ${h} cm`]),
          correct
            ? W("Vergleichen", "Faktor ⅓, π, r² mit dem richtigen Radius und die Höhe h stimmen alle. Die Rechnung ist richtig.", [`V = ⅓ · π · ${r}² · ${h} ≈ ${fr(V, 1)} cm³`])
            : W("Fehler finden", why, [`Im Kasten steht: ${wrongPlain}`, `richtig: V = ⅓ · π · ${r}² · ${h}`])]),
      { ...sr(`Quadriere zuerst r = ${fu(r, "cm")}: r² = ${fu(r * r, "cm²")}. Dann mal π, mal h = ${fu(h, "cm")} und durch 3.`, `Berechne das Volumen richtig. ${CALC} Runde auf Zehntel.`, [calc, T("V ≈ ", rg(V, 1, { pi: true, unit: "cm³", wrong: correct ? [] : [[Vk, "Das ist das Ergebnis mit dem Fehler."]] }))],
        `${err === "s" ? "Rechne mit r = " + fu(r, "cm") + " und der Höhe h. Welche Länge im Kasten gehört nicht in die Formel?" : err === "d" ? "Rechne mit d = " + fu(2 * r, "cm") + ": Welcher Radius gehört in ⅓ · π · r² · h?" : err === "2pi" ? "Rechne mit r = " + fu(r, "cm") + ". Wie berechnest du die Grundfläche aus r?" : "Rechne mit r = " + fu(r, "cm") + " und h = " + fu(h, "cm") + ". Welcher Faktor gehört vor π?"}`, `V = ⅓ · π · (${r} cm)² · ${h} cm ≈ ${fr(V, 1)} cm³`,
        [W("Fehler beheben", correct ? "Hier ist nichts zu verbessern." : why, [`V = ⅓ · π · r² · h`]),
          W("Einsetzen", `Setze r = ${r} cm und h = ${h} cm ein.`, [`V = ⅓ · π · (${r} cm)² · ${h} cm`]),
          W("Ausrechnen", "Mit dem Taschenrechner, π nicht vorher runden.", [`V ≈ ${fr(V, 1)} cm³`])]), showIf: { step: 0, equals: [1] } },
    ],
  };
});

// ===========================================================================
// 5.7 Volumen einer Kugel

const sphereVolume = block("kugel-volumen", (level, rng) => {
  if (level === 1) {
    const r = pick(rng, [randInt(rng, 1, 25), d1(rng, 0.5, 9.5)]);
    const unit = pick(rng, ["cm", "cm", "mm", "m", "dm"]);
    const V = (4 / 3) * PI * r ** 3;
    return {
      steps: [sr(`Rechne zuerst r³ = ${fu(r, unit)} · ${fu(r, unit)} · ${fu(r, unit)} = ${fu(r ** 3, unit + "³")}. Dann mal ⁴⁄₃ · π.`, `Berechne das Volumen der Kugel. ${CALC} Runde auf Zehntel.`, [sphereFig(fu(r, unit)),
        T("V = ⁴⁄₃ · π · r³ ≈ ", rg(V, 1, { pi: true, unit: unit + "³", wrong: [[(4 / 3) * PI * r * r, "Im Volumen steht $r^3$, nicht $r^2$."], [PI * r ** 3, "Der Faktor ⁴⁄₃ fehlt."], [4 * PI * r * r, "Das ist die Oberfläche. Gesucht ist das Volumen."], [(3 / 4) * PI * r ** 3, "Der Faktor ist ⁴⁄₃, nicht ¾."]] }))],
        `Die Kugel hat r = ${fu(r, unit)}. Welche Potenz von r steht im Volumen, welcher Faktor davor?`,
        `V = ⁴⁄₃ · π · ${pq(r, unit)}³ = ⁴⁄₃ · π · ${fu(r ** 3, unit + "³")} ≈ ${fr(V, 1)} ${unit}³`,
        [W("Formel", "Für das Volumen einer Kugel mit dem Radius r gilt diese Formel. Der Radius kommt mit der dritten Potenz vor, weil ein Volumen drei Richtungen hat.", ["V = ⁴⁄₃ · π · r³"]),
          W("Radius einsetzen", `Der Radius der Kugel ist ${fu(r, unit)}. Setze ihn für r ein.`, [`V = ⁴⁄₃ · π · ${pq(r, unit)}³`]),
          W("Dritte Potenz", "Rechne zuerst die Potenz: Radius mal Radius mal Radius.", [`${pq(r, unit)}³ = ${fu(r ** 3, unit + "³")}`]),
          W("Ausrechnen", "Dann multiplizierst du mit π (Taschenrechner) und mit 4 und teilst durch 3. Runde erst am Ende.", [`V = ⁴⁄₃ · π · ${fu(r ** 3, unit + "³")} ≈ ${fr(V, 1)} ${unit}³`]),
          W("Ergebnis", `Das Volumen der Kugel beträgt etwa ${fr(V, 1)} ${unit}³ (auf Zehntel gerundet).`)])],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, [
      { what: "Ein Basketball", d: [23, 25], q: "Wie viele Liter Luft passen hinein?" }, { what: "Ein Wasserball", d: [30, 50], q: "Wie viele Liter Luft passen hinein?" },
      { what: "Ein Gymnastikball", d: [55, 75], q: "Wie viele Liter Luft passen hinein?" }, { what: "Eine kugelförmige Vase", d: [12, 24], q: "Wie viele Liter Wasser passen hinein?" },
      { what: "Ein Fußball", d: [21, 23], q: "Wie viele Liter Luft passen hinein?" }, { what: "Ein kugelförmiges Aquarium", d: [20, 35], q: "Wie viele Liter Wasser passen hinein?" },
      { what: "Eine Bowlingkugel", d: [21, 22], q: "Wie groß ist ihr Volumen in Litern?" }, { what: "Eine Kugel aus Knete", d: [10, 16], q: "Wie groß ist ihr Volumen in Litern?" },
    ]);
    const d = randInt(rng, ctx.d[0], ctx.d[1]);
    const r = d / 2, V = ((4 / 3) * PI * r ** 3) / 1000;
    return {
      context: "kugel: " + ctx.what,
      steps: [sr(`Halbiere den Durchmesser ${fu(d, "cm")}: r = ${fu(r, "cm")}. Rechne dann r³ = ${fu(r ** 3, "cm³")}.`, `${ctx.q} ${CALC} Runde auf Hundertstel.`, [T(`${ctx.what} hat ${ctx.what.includes("Aquarium") || ctx.what.includes("Vase") ? "innen " : ""}den Durchmesser ${fu(d, "cm")}.`), solidFig([sphereItem(3, { d: fu(d, "cm") })]),
        T("V ≈ ", rg(V, 2, { pi: true, unit: "ℓ", wrong: [[((4 / 3) * PI * d ** 3) / 1000, "Du hast den Durchmesser eingesetzt. In der Formel steht der Radius."], [(PI * r ** 3) / 1000, "Der Faktor ⁴⁄₃ fehlt."]], wrongAnyPlace: [[V * 1000, "Das ist das Volumen in cm³. Rechne in Liter um: 1000 cm³ = 1 ℓ."]] }))],
        `Der Durchmesser ist ${fu(d, "cm")}. Welche Länge setzt du in ⁴⁄₃ · π · r³ ein?`,
        `r = ${fu(r, "cm")}; V = ⁴⁄₃ · π · ${pq(r, "cm")}³ ≈ ${fr(V * 1000, 0)} cm³ ≈ ${fr(V, 2)} ℓ`,
        [W("Radius", "Halber Durchmesser.", [`r = ${f(r)} cm`]), W("Volumen", "$V = \\frac{4}{3} \\cdot \\pi \\cdot r^3$", [`V = ⁴⁄₃ · π · ${pq(r, "cm")}³ ≈ ${fr(V * 1000, 1)} cm³`]), W("Liter", "1000 cm³ = 1 ℓ", [`V ≈ ${fr(V, 2)} ℓ`])])],
    };
  }
  // Stufe 3: exakt als Vielfaches von π
  const r = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20]);
  const useD = rng() < 0.4;
  const unit = pick(rng, ["cm", "m", "mm", "dm"]);
  const [p, q] = reduce(4 * r ** 3, 3);
  const num0 = num(p, { decimal: true }), den0 = num(q, { decimal: true });
  const tex = m`V = \frac{${num0}}{${den0}}\,\pi\;\text{${unit}}^3`;
  tex.groups = [{ kind: "frac", num: 0, den: 1, value: [p, q], reduce: "error" }];
  return {
    steps: [sr(useD ? `Halbiere d = ${fu(2 * r, unit)}: r = ${fu(r, unit)}. Rechne dann r³ = ${fu(r ** 3, unit + "³")}.` : `Rechne zuerst r³ = ${fu(r ** 3, unit + "³")}. Dann mal 4 und durch 3, π bleibt stehen.`, `Berechne das Volumen – zuerst auf Zehntel gerundet, dann exakt als Vielfaches von π (vollständig gekürzter Bruch; eine ganze Zahl schreibst du mit dem Nenner 1). ${CALC}`, [T(`Eine Kugel hat ${useD ? `den Durchmesser d = ${fu(2 * r, unit)}` : `den Radius r = ${fu(r, unit)}`}.`),
      T("V ≈ ", rg((4 / 3) * PI * r ** 3, 1, { pi: true, unit: unit + "³", wrong: [
        ...(useD ? [[(4 / 3) * PI * (2 * r) ** 3, "Du hast den Durchmesser eingesetzt. In der Formel steht der Radius."] as [number, string]] : []),
        [PI * r ** 3, "Der Faktor ⁴⁄₃ fehlt."], [(4 / 3) * PI * r * r, "Im Volumen steht $r^3$, nicht $r^2$."], [(PI * r ** 3) / 3, "Der Faktor ist ⁴⁄₃, nicht ⅓."]] })), tex],
      `Die Kugel hat ${useD ? "d = " + fu(2 * r, unit) : "r = " + fu(r, unit)}. Rechne r³ als ganze Zahl, welcher Bruch bleibt vor π?`,
      `${useD ? `r = ${fu(2 * r, unit)} : 2 = ${fu(r, unit)}; ` : ""}V = ⁴⁄₃ · π · ${pq(r, unit)}³ = ⁴⁄₃ · ${fu(r ** 3, unit + "³")} · π = ${q === 1 ? `${p}π (als Bruch: ${p}/1 · π)` : `$\\frac{${p}}{${q}}\\pi$`} ${unit}³`,
      [W("r³", "Zuerst die dritte Potenz.", [`${pq(r, unit)}³ = ${fu(r ** 3, unit + "³")}`]), W("Bruch", "Mal 4, durch 3 – π bleibt stehen.", [q === 1 ? `4 · ${fu(r ** 3, unit + "³")} : 3 = ${fu(p, unit + "³")} (als Bruch: ${p}/1)` : `4 · ${fu(r ** 3, unit + "³")} : 3 = ${p}/${q} ${unit}³`])])],
  };
});

const sphereRadius = block("kugel-radius-aus-volumen", (level, rng) => {
  if (level === 1) {
    const r = randInt(rng, 1, 12);
    const unit = pick(rng, ["cm", "cm", "dm"]);
    const [p, q] = reduce(4 * r ** 3, 3);
    const Vtex = q === 1 ? `${p}\\pi` : `\\frac{${p}}{${q}}\\pi`;
    return {
      steps: [sr(`Multipliziere V mit 3: ${f((3 * p) / q)}π ${unit}³. Dann teilst du durch 4π.`, "Berechne den Radius der Kugel.", [T(`Eine Kugel aus ${pick(rng, ["Holz", "Glas", "Ton", "Wachs", "Kunststoff", "Metall", "Gips"])} hat das Volumen $V = ${Vtex}\\,\\text{${unit}}^3$.`),
        chainTex([
          { l: m`${Vtex}`, r: "\\tfrac{4}{3} \\cdot \\pi \\cdot r^3", cmd: ["\\cdot", "3"] },
          { l: m`${3 * p / q}\pi`, r: "4 \\cdot \\pi \\cdot r^3", cmd: [":", "(4\\pi)"] },
          { l: "r^3", r: m`${ex(r ** 3, { wrong: [[(3 * p) / q, "Teile noch durch 4π."], [(p / q) * (3 / 4) * 4, "Teile durch 4π."]] })}` },
          { l: "r", r: m`${ex(r, { unit, wrong: [[Math.sqrt(r ** 3), "Hier brauchst du die dritte Wurzel, nicht die Quadratwurzel."], [r ** 3 / 3, "Die dritte Wurzel ist nicht „durch 3“."]] })}` },
        ])],
        q === 1 ? `Gegeben ist $V = ${Vtex}$ ${unit}³. Womit multiplizierst du, damit der Bruch ⁴⁄₃ in der Formel verschwindet?`
          : `Gegeben ist $V = \\frac{${p}}{${q}} \\cdot \\pi$ ${unit}³. Was musst du zuerst tun, damit der Nenner 3 verschwindet?`,
        `r³ = 3 · V : (4π) = ${fu(r ** 3, unit + "³")}, r = ∛(${fu(r ** 3, unit + "³")}) = ${fu(r, unit)}`,
        [W("Formel", "Das Volumen der Kugel hängt vom Radius ab. Setze die gegebene Zahl für V in die Formel ein.", ["V = ⁴⁄₃ · π · r³", `${q === 1 ? `${p}π` : `${p}/${q} · π`} = ⁴⁄₃ · π · r³`]),
          W("Bruch und π wegbringen", "Erst mal 3, damit der Nenner 3 verschwindet. Dann durch 4π teilen, damit r³ allein steht.", [`${3 * p / q}π = 4π · r³`, `r³ = ${3 * p / q}π : (4π) = ${fu(r ** 3, unit + "³")}`]),
          W("Dritte Wurzel", `Welche Zahl mal sich selbst mal sich selbst ergibt ${r ** 3}? Probiere: ${r} · ${r} · ${r} = ${r ** 3}.`, [`r = ∛(${r ** 3}) = ${fu(r, unit)}`])])],
    };
  }
  if (level === 2) {
    const r0 = d1(rng, 1.5, 15);
    const V = roundTo((4 / 3) * PI * r0 ** 3, 0);
    const r3 = (3 * V) / (4 * PI), r = Math.cbrt(r3);
    return {
      steps: [sr(`Multipliziere V = ${fu(V, "cm³")} mit 3: ${fu(3 * V, "cm³")}. Teile dann durch 4π.`, `Berechne den Radius. ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`Eine Kugel hat das Volumen V = ${fu(V, "cm³")}.`),
        chainTex([
          { l: "V", r: "\\tfrac{4}{3} \\cdot \\pi \\cdot r^3", cmd: [":", "\\left(\\tfrac{4}{3}\\pi\\right)"] },
          { l: "r^3", r: m`\frac{3 \cdot ${V}}{4\pi} \approx ${rg(r3, 1, { unit: "cm³", wrong: [[(4 * V) / (3 * PI), "Durch ⁴⁄₃ teilen heißt mal ¾: $3V : (4\\pi)$."], [V / PI, "Teile durch $\\frac{4}{3} \\cdot \\pi$, nicht nur durch π."]] })}` },
          { l: "r", r: m`\sqrt[3]{r^3} \approx ${rg(r, 1, { unit: "cm", wrong: [[Math.sqrt(r3), "Hier brauchst du die dritte Wurzel."], [r3 / 3, "Die dritte Wurzel ist nicht „durch 3“."]] })}` },
        ])],
        `V = ${fu(V, "cm³")} ist gegeben. Was muss allein stehen, bevor du die dritte Wurzel ziehst?`,
        `r³ = 3 · ${fu(V, "cm³")} : (4π) ≈ ${fr(r3, 1)} cm³; r = ∛(${fr(r3, 1)} cm³) ≈ ${fr(r, 1)} cm`,
        [W("Umstellen", "Mal 3, durch 4π.", [`r³ ≈ ${fr(r3, 1)} cm³`]), W("Dritte Wurzel", "∛ auf dem Taschenrechner.", [`r = ∛(${fr(r3, 1)} cm³) ≈ ${fr(r, 1)} cm`])])],
    };
  }
  const mat = pick(rng, [
    { n: "Stahl", rho: 7.85, what: "Eine Stahlkugel", m: [100, 4000] }, { n: "Messing", rho: 8.5, what: "Eine Messingkugel", m: [50, 1500] },
    { n: "Blei", rho: 11.3, what: "Ein kugelförmiges Angelblei", m: [5, 60] }, { n: "Glas", rho: 2.5, what: "Eine Glasmurmel", m: [4, 30] },
    { n: "Aluminium", rho: 2.7, what: "Eine Aluminiumkugel", m: [50, 800] }, { n: "Kupfer", rho: 8.9, what: "Eine Kupferkugel", m: [50, 1500] },
    { n: "Eisen", rho: 7.87, what: "Eine Kugel zum Kugelstoßen", m: [3000, 5000] },
  ]);
  const mg = mat.m[1] >= 3000 ? randInt(rng, mat.m[0] / 100, mat.m[1] / 100) * 100 : randInt(rng, mat.m[0], mat.m[1]);
  const V = mg / mat.rho, r = Math.cbrt((3 * V) / (4 * PI));
  const massText = mg >= 1000 ? `${f(mg / 1000)} kg` : `${mg} g`;
  return {
    context: "masse: " + mat.n,
    steps: [sr(mg >= 1000 ? `Rechne ${massText} in Gramm: ${f(mg)} g. Dann teilst du durch die Dichte ${f(mat.rho)} g/cm³.` : `Teile ${f(mg)} g durch die Dichte ${f(mat.rho)} g/cm³. Dann ist V bekannt, r³ = 3V : (4π).`, `Berechne Volumen und Radius. ${CALC} ${CARRY}`, [T(`${mat.what} wiegt ${massText}. ${mat.n} hat die Dichte ${f(mat.rho)} g/cm³.`),
      T("V ≈ ", rg(V, 1, { unit: "cm³", wrong: [[mg * mat.rho, "Masse = Dichte · Volumen, also Volumen = Masse : Dichte."], ...(mg >= 1000 ? [[(mg / 1000) / mat.rho, "Rechne die Masse in Gramm um, die Dichte ist in g/cm³."] as [number, string]] : [])] })),
      T("r ≈ ", rg(r, 2, { unit: "cm", alts: [Math.cbrt((3 * roundTo(V, 1)) / (4 * PI))], wrong: [[Math.sqrt((3 * V) / (4 * PI)), "Für r brauchst du die dritte Wurzel."], [Math.cbrt(V), "Stelle $V = \\frac{4}{3} \\cdot \\pi \\cdot r^3$ zuerst nach $r^3$ um."]] }))],
      `${mat.what} wiegt ${massText} bei ${f(mat.rho)} g/cm³. Welche Rechnung führt von der Masse zum Volumen?`,
      `V = ${mg} g : ${f(mat.rho)} g/cm³ ≈ ${fr(V, 1)} cm³; r = ∛(3 · ${fr(V, 1)} cm³ : (4π)) ≈ ${fr(r, 2)} cm`,
      [W("Volumen", "V = m : ρ (Masse in g).", [`V ≈ ${fr(V, 1)} cm³`]), W("Radius", "$r^3 = 3V : (4\\pi)$, dann dritte Wurzel.", [`r ≈ ${fr(r, 2)} cm`])])],
  };
});

const sphereChange = block("kugel-volumen-veraenderung", (level, rng) => {
  if (level === 3) {
    const v = pick(rng, [{ t: "verdoppelt", k: 2 }, { t: "verdreifacht", k: 3 }, { t: "vervierfacht", k: 4 }, { t: "verzehnfacht", k: 10 }, { t: "halbiert", k: 0.5 }, { t: "verfünffacht", k: 5 }]);
    const obj = pick(rng, [
      { n: "Eine Seifenblase", p: "Ihr", r: [1.5, 6] }, { n: "Ein kugelförmiger Luftballon", p: "Sein", r: [8, 15] }, { n: "Ein Wetterballon", p: "Sein", r: [80, 150] },
      { n: "Eine Kaugummiblase", p: "Ihr", r: [1.5, 5] }, { n: "Ein kugelförmiger Wasserballon", p: "Sein", r: [3, 8] },
    ]);
    const r = obj.r[1] <= 8 ? d1(rng, obj.r[0], obj.r[1]) : randInt(rng, obj.r[0], obj.r[1]);
    const fac = Math.cbrt(v.k);
    return {
      context: "kugel: " + obj.n,
      steps: [sr(`Der Volumenfaktor ist ${f(v.k)}. Ziehe daraus die dritte Wurzel, denn der Radius steht in der Formel hoch 3.`, `Wie ändert sich der Radius? ${CALC} Runde den Faktor auf Hundertstel und den neuen Radius auf Zehntel. ${CARRY}`, [T(`${obj.n} hat den Radius ${fu(r, "cm")}. ${obj.p} Volumen wird ${v.t}; die Form bleibt eine Kugel.`),
        T("Der Radius wird mit dem Faktor ", rg(fac, 2, { wrong: [[v.k, "Das ist der Faktor fürs Volumen. Der Radius steht dort hoch 3."], [Math.sqrt(v.k), "Im Volumen steht $r^3$ – du brauchst die dritte Wurzel."], [v.k / 3, "Die dritte Wurzel ist nicht „durch 3“."]] }), " multipliziert.   Neuer Radius ≈ ", rg(r * fac, 1, { unit: "cm", alts: [r * roundTo(fac, 2)], wrong: [[r * v.k, "Der Radius ändert sich nicht so stark wie das Volumen."]] }))],
        `${obj.n} hat r = ${fu(r, "cm")}, das Volumen wird ${v.t}. Welche Zahl hoch 3 ergibt den Volumenfaktor?`,
        `Faktor ∛${f(v.k)} ≈ ${fr(fac, 2)}; neuer Radius = ${f(r)} cm · ∛${f(v.k)} ≈ ${fr(r * fac, 1)} cm`,
        [W("Zusammenhang", "Das Volumen hängt von r³ ab: V = ⁴⁄₃ · π · r³. Wird r mit einer Zahl a multipliziert, wird r³ mit a³ multipliziert.", ["V neu : V alt = a³"]),
          W("Faktor für r", `Das Volumen wird ${v.t}, der Volumenfaktor ist ${f(v.k)}. Gesucht ist die Zahl a, die dreimal mit sich selbst malgenommen ${f(v.k)} ergibt: die dritte Wurzel.`, [`a³ = ${f(v.k)}`, `a = ∛${f(v.k)} ≈ ${fr(fac, 2)}`]),
          W("Neuer Radius", "Den alten Radius mit dem Faktor malnehmen. Mit dem ungerundeten Faktor im Taschenrechner weiterrechnen.", [`r neu = ${f(r)} cm · ${fr(fac, 2)} ≈ ${fr(r * fac, 1)} cm`])])],
    };
  }
  const V = randInt(rng, 5, 400) * (level === 2 ? 8 : 1);
  const v = level === 1
    ? pick(rng, [{ t: "den doppelten Radius", k: 8, lin: 2, sq: 4 }, { t: "den doppelten Durchmesser", k: 8, lin: 2, sq: 4 }])
    : pick(rng, [{ t: "den dreifachen Radius", k: 27, lin: 3, sq: 9 }, { t: "den halben Durchmesser", k: 0.125, lin: 0.5, sq: 0.25 }, { t: "den halben Radius", k: 0.125, lin: 0.5, sq: 0.25 },
      { t: "den dreifachen Durchmesser", k: 27, lin: 3, sq: 9 }, { t: "den vierfachen Radius", k: 64, lin: 4, sq: 16 }, { t: "den fünffachen Durchmesser", k: 125, lin: 5, sq: 25 }]);
  const wrong: [number, string][] = [[v.lin, "Das Volumen ändert sich stärker: r steht hoch 3."], [v.sq, "Im Volumen steht $r^3$, nicht $r^2$."], [clean(1 / v.k), "Kehrwert erwischt? Überlege, ob die zweite Kugel größer oder kleiner ist."]];
  const obj = pick(rng, ["Holzkugel", "Knetkugel", "Kugel aus Wachs", "Metallkugel", "Glaskugel", "Styroporkugel"]);
  return {
    context: "kugel: " + obj,
    steps: [sr(`Die Länge ändert sich mit dem Faktor ${f(v.lin)}. Im Volumen steht r hoch 3, also rechnest du mit der dritten Potenz dieses Faktors.`, "Gib den Faktor und das Volumen der zweiten Kugel an.", [T(`Eine ${obj} hat das Volumen ${V} cm³. Eine zweite ${obj} hat ${v.t}.`),
      T("Das Volumen wird mit dem Faktor ", ex(v.k, { wrong }), " multipliziert.   Volumen der zweiten Kugel: ", ex(V * v.k, { unit: "cm³", wrong: wrong.map(([w, msg]) => [V * w, msg] as [number, string]) }))],
      `Die Kugel hat ${V} cm³ und bekommt ${v.t}. Mit welcher Potenz des Längenänderungsfaktors rechnest du?`,
      `Faktor ${f(v.lin)}³ = ${f(v.k)}; ${V} cm³ · ${f(v.k)} = ${f(V * v.k)} cm³`,
      [W("Radiusfaktor", v.t.includes("Durchmesser") ? "Der Radius ändert sich wie der Durchmesser." : "Faktor für r.", [`${f(v.lin)}`]), W("Volumenfaktor", "hoch 3", [`${f(v.lin)}³ = ${f(v.k)}`, `${V} cm³ · ${f(v.k)} = ${f(V * v.k)} cm³`])])],
  };
});

const sphereHollow = block("kugel-halbkugel-hohlkugel", (level, rng) => {
  if (level === 1) {
    const c0 = pick(rng, [
      { n: "Eine Salatschüssel", r: [10, 15] }, { n: "Eine Käseglocke aus Glas", r: [10, 15] }, { n: "Ein halbkugelförmiger Blumentopf", r: [8, 20] },
      { n: "Eine Müslischale", r: [6, 8.5] }, { n: "Ein Iglu-Modell", r: [10, 25] }, { n: "Eine halbkugelförmige Kuchenform", r: [9, 13] },
    ]);
    const ctx = c0.n;
    const r = c0.r[1] <= 13 ? d1(rng, c0.r[0], c0.r[1]) : pick(rng, [randInt(rng, c0.r[0], c0.r[1]), half(rng, c0.r[0], c0.r[1])]);
    const V = (2 / 3) * PI * r ** 3;
    return {
      context: "halbkugel: " + ctx,
      steps: [sr(`Rechne zuerst r³ = ${fu(r ** 3, "cm³")}. Dann mal ⅔ · π.`, `Berechne das Volumen der Halbkugel. ${CALC} Runde auf Zehntel.`, [T(`${ctx} hat innen die Form einer Halbkugel mit dem Radius ${fu(r, "cm")}.`), solidFig([hemiItem(3.2, { r: fu(r, "cm") }, ["r"], ctx.includes("Schüssel") || ctx.includes("Schale") || ctx.includes("Blumentopf") || ctx.includes("Kuchenform"))]),
        T("V ≈ ", rg(V, 1, { pi: true, unit: "cm³", wrong: [[(4 / 3) * PI * r ** 3, "Das ist eine ganze Kugel. Die Halbkugel hat die Hälfte."], [(2 / 3) * PI * r * r, "Im Volumen steht $r^3$."], [(4 / 6) * PI * r ** 3 * 2, "Halbiere das Kugelvolumen."]] }))],
        `${ctx} hat r = ${fu(r, "cm")}. Welcher Bruchteil des Kugelvolumens bleibt bei einer Halbkugel?`,
        `V = ⅔ · π · ${pq(r, "cm")}³ ≈ ${fr(V, 1)} cm³`,
        [W("Kugelvolumen", "Eine Halbkugel ist eine halbe Kugel. Zuerst die Formel für die ganze Kugel.", ["V(Kugel) = ⁴⁄₃ · π · r³"]),
          W("Halbieren", "Nimm davon die Hälfte: ⁴⁄₃ halbiert ist ⅔ (Zähler 4 : 2 = 2).", ["V(Halbkugel) = ½ · ⁴⁄₃ · π · r³ = ⅔ · π · r³"]),
          W("Einsetzen", `Setze r = ${fu(r, "cm")} ein: erst hoch 3, dann malnehmen.`, [`V = ⅔ · π · ${pq(r, "cm")}³`, `V ≈ ${fr(V, 1)} cm³`])])],
    };
  }
  const drawHollow = (R: number, r: number, labels: { R: string; r: string }, markW = false): Fig => {
    const RD = 3.2, rD = Math.max(1, (RD * r) / R);
    return solidFig([
      sphereItem(RD, { r: labels.R }, ["r"]),
      { k: "circle", center: [0, 0], r: clean(rD), dashed: true },
      { k: "segment", from: [0, 0], to: [clean(-rD * 0.707), clean(rD * 0.707)], color: "coral", dashed: true },
      textLeft([-rD * 0.707 - 0.2, rD * 0.707 + 0.35], labels.r),
      // Wanddicke w zwischen Innen- und Außenkreis (unten rechts)
      ...(markW ? [{ k: "text", at: [clean(RD + 0.5), 0.55], text: "w" } as FigureItem] : []),
    ], 3.2);
  };
  if (level === 2) {
    const R = half(rng, 4, 20), r = clean(R - pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]));
    const V = (4 / 3) * PI * (R ** 3 - r ** 3);
    return {
      steps: [sr(`Rechne zuerst R³ = ${fu(R ** 3, "cm³")} und r³ = ${fu(r ** 3, "cm³")}. Ziehe r³ von R³ ab, dann mal ⁴⁄₃ · π.`, `Berechne das Volumen des Materials der Hohlkugel. ${CALC} Runde auf Zehntel.`, [T(`Eine Hohlkugel hat den Außenradius ${fu(R, "cm")} und den Innenradius ${fu(r, "cm")}.`), drawHollow(R, r, { R: fu(R, "cm"), r: fu(r, "cm") }),
        T("V ≈ ", rg(V, 1, { pi: true, unit: "cm³", wrong: [[(4 / 3) * PI * (R - r) ** 3, "Du kannst nicht die Radien abziehen. Ziehe die Volumen ab: große Kugel minus kleine Kugel."], [(4 / 3) * PI * R ** 3, "Der Hohlraum muss noch abgezogen werden."], [(4 / 3) * PI * (R ** 3 + r ** 3), "Der Hohlraum wird abgezogen, nicht addiert."]] }))],
        `Außenradius ${fu(R, "cm")}, Innenradius ${fu(r, "cm")}. Welche beiden Kugelvolumen ziehst du voneinander ab?`,
        `V = ⁴⁄₃ · π · ${pq(R, "cm")}³ − ⁴⁄₃ · π · ${pq(r, "cm")}³ = ⁴⁄₃ · π · (${fu(R ** 3, "cm³")} − ${fu(r ** 3, "cm³")}) ≈ ${fr(V, 1)} cm³`,
        [W("Außen", "Volumen der ganzen Kugel.", [`⁴⁄₃ · π · ${pq(R, "cm")}³ ≈ ${fr((4 / 3) * PI * R ** 3, 1)} cm³`]), W("Innen", "Volumen des Hohlraums abziehen.", [`⁴⁄₃ · π · ${pq(r, "cm")}³ ≈ ${fr((4 / 3) * PI * r ** 3, 1)} cm³`, `V ≈ ${fr((4 / 3) * PI * R ** 3, 1)} cm³ − ${fr((4 / 3) * PI * r ** 3, 1)} cm³ ≈ ${fr(V, 1)} cm³`])])],
    };
  }
  // Stufe 3: Formel als Term (Innenradius r, Wanddicke w), dann Zahlen; etwa jede dritte Aufgabe eine Halbkugelschale
  const isHalf = rng() < 0.35;
  const c3 = isHalf
    ? pick(rng, [
      { n: "Eine halbkugelförmige Schale aus Keramik", d: [12, 24], w: [0.5, 1] }, { n: "Eine Salatschüssel aus Holz (Halbkugelschale)", d: [18, 28], w: [0.8, 1.5] },
      { n: "Eine Kuppel aus Beton (Halbkugelschale)", d: [4, 8], w: [0.15, 0.3], u: "m" }, { n: "Ein Gartenbrunnen-Becken aus Stein (Halbkugelschale)", d: [40, 80], w: [3, 6], u: "ℓ" },
    ])
    : pick(rng, [
      { n: "Eine Christbaumkugel aus Glas", d: [5, 10], w: [0.1, 0.2] }, { n: "Eine hohle Stahlkugel", d: [8, 20], w: [0.5, 1.5] },
      { n: "Eine Boje aus Kunststoff", d: [30, 60], w: [0.5, 1.5] }, { n: "Eine hohle Holzkugel", d: [8, 16], w: [0.8, 2] },
      { n: "Eine Kugelvase aus Keramik", d: [12, 24], w: [0.5, 1] }, { n: "Ein Schwimmer aus Kupfer", d: [8, 14], w: [0.1, 0.3] },
    ]);
  const cu = (c3 as { u?: string }).u;
  const di = cu === "m" ? d1(rng, c3.d[0], c3.d[1]) : c3.d[1] <= 10 ? d1(rng, c3.d[0], c3.d[1]) : randInt(rng, c3.d[0], c3.d[1]);
  const w = cu === "m" ? clean(randInt(rng, c3.w[0] * 100, c3.w[1] * 100) / 100) : c3.w[1] <= 2 ? d1(rng, c3.w[0], c3.w[1]) : randInt(rng, c3.w[0], c3.w[1]);
  const ri = clean(di / 2), R = clean(ri + w);
  const fk = isHalf ? "2/3" : "4/3", fkT = isHalf ? "⅔" : "⁴⁄₃";
  const V = ((isHalf ? 2 : 4) / 3) * PI * (R ** 3 - ri ** 3);
  const ctx = c3.n;
  const fig = isHalf
    ? (() => {
      const rD = clean(Math.max(1, (3.2 * ri) / R));
      return solidFig([hemiItem(3.2, { r: "R" }, ["r"], true), { k: "arc", center: [0, 0], r: rD, from: 180, to: 360, dashed: true },
        { k: "segment", from: [0, 0], to: [clean(-rD * 0.707), clean(rD * 0.707)], color: "coral", dashed: true },
        textLeft([-rD * 0.707 - 0.2, rD * 0.707 + 0.35], "r"), { k: "text", at: [3.7, 0.55], text: "w" }], 3.4);
    })()
    : drawHollow(R, ri, { R: "R", r: "r" }, true);
  const term = { gap: "term" as const, answer: `${fk}*((r+w)^3-r^3)`, vars: ["r", "w"], powers: true, fraction: true, width: 16,
    mistakes: [
      { term: `${fk}*w^3`, message: "$(r + w)^3$ ist nicht $r^3 + w^3$. Lass $(r + w)^3$ als Klammer stehen." },
      { term: `${fk}*(r+w)^3`, message: isHalf ? "Das ist die äußere Halbkugel. Der Hohlraum (Radius r) muss abgezogen werden." : "Das ist die volle Außenkugel. Der Hohlraum (Radius r) muss abgezogen werden." },
      { term: "(r+w)^3-r^3", message: `Der Faktor ${fkT} fehlt.` },
      { term: `${fk}*(w^3-r^3)`, message: "Der Außenradius ist r + w, nicht w." },
      ...(isHalf ? [{ term: "4/3*((r+w)^3-r^3)", message: "Das ist eine ganze Hohlkugel. Die Schale ist nur eine Hälfte: ½ · ⁴⁄₃ = ⅔." }] : [{ term: "2/3*((r+w)^3-r^3)", message: "Das wäre nur eine halbe Hohlkugel. Hier ist es eine ganze Kugel." }]),
    ] };
  const unit = cu === "m" ? "m" : "cm";
  // Volumen: Betonkuppel in m³ (Hundertstel), Brunnenbecken in Litern (Zehntel), sonst cm³ (Zehntel)
  const vU = cu === "m" ? "m³" : cu === "ℓ" ? "ℓ" : "cm³";
  const vD = cu === "ℓ" ? 1000 : 1;
  const vR = cu === "m" ? 2 : 1;
  return {
    context: "hohlkugel: " + ctx,
    steps: [
      sr(`Der Außenradius ist R = r + w. Von der Außenkugel ziehst du die Innenkugel mit Radius r ab.`, `Stelle eine Formel für das Materialvolumen auf: Innenradius r, Wanddicke w.`, [T(`${ctx} hat innen den Radius r, die Wand ist w dick.`), fig, m`V = ${term} \cdot \pi`],
        `${ctx}: Die Wanddicke heißt w, innen steht r. Wie groß ist der Außenradius R in Buchstaben?`,
        `V = ${fkT} · ((r + w)³ − r³) · π`,
        [W("Außenradius", "Die Wand kommt zum Innenradius dazu.", ["R = r + w"]), W("Differenz", `${isHalf ? "Halbe Außenkugel minus halbe Innenkugel" : "Außenkugel minus Innenkugel"}.`, [`V = ${fkT} · π · (r + w)³ − ${fkT} · π · r³ = ${fkT} · ((r + w)³ − r³) · π`])]),
      sr(`Halbiere den Innendurchmesser ${fu(di, unit)}: r = ${fu(ri, unit)}. Addiere dann die Wanddicke ${fu(w, unit)} für den Außenradius.`, `Berechne Außenradius und Materialvolumen${vD > 1 ? " (in Litern)" : ""}. ${CALC} Runde auf ${vR === 2 ? "Hundertstel" : "Zehntel"}.`, [T(`${ctx} hat innen den Durchmesser ${fu(di, unit)}. Die Wand ist ${fu(w, unit)} dick.`), fig,
        T("Außenradius R = ", ex(R, { unit, wrong: [[di + w, "Halbiere zuerst den Innendurchmesser."], [ri + 2 * w, "Die Wand kommt zum Radius nur einmal dazu."], [ri, "Das ist der Innenradius."]] })),
        T("Materialvolumen V ≈ ", rg(V / vD, vR, { pi: true, unit: vU, wrongAnyPlace: vD > 1 ? [[V, "Das ist das Volumen in cm³. Rechne in Liter um: 1000 cm³ = 1 ℓ."]] : [], wrong: [
          [((isHalf ? 2 : 4) / 3) * PI * w ** 3 / vD, "Man kann nicht die Wanddicke hoch 3 nehmen. Ziehe die Volumen ab."],
          [((isHalf ? 2 : 4) / 3) * PI * R ** 3 / vD, "Der Hohlraum muss noch abgezogen werden."],
          [((isHalf ? 2 : 4) / 3) * PI * ((di + 2 * w) ** 3 - di ** 3) / vD, "In die Formel gehören Radien, nicht Durchmesser."],
          ...(isHalf ? [[(4 / 3) * PI * (R ** 3 - ri ** 3) / vD, "Das ist eine ganze Hohlkugel – die Schale ist nur die Hälfte."] as [number, string]] : [])] }))],
        `Innen ist d = ${fu(di, unit)}, die Wand ${fu(w, unit)}. Welchen Radius hat der Hohlraum, und was kommt außen dazu?`,
        `r = ${fu(ri, unit)}, R = ${fu(ri, unit)} + ${fu(w, unit)} = ${fu(R, unit)}; V = ${fkT} · π · (${pq(R, unit)}³ − ${pq(ri, unit)}³) ≈ ${vD > 1 ? `${fr(V, 0)} cm³ ≈ ` : ""}${fr(V / vD, vR)} ${vU}`,
        [W("Radien", "Innenradius und Außenradius.", [`r = ${fu(di, unit)} : 2 = ${fu(ri, unit)}`, `R = ${fu(ri, unit)} + ${fu(w, unit)} = ${fu(R, unit)}`]),
          W("Einsetzen", "In die Formel aus Schritt 1.", [`V = ${fkT} · π · (${pq(R, unit)}³ − ${pq(ri, unit)}³) ≈ ${vD > 1 ? `${fr(V, 0)} cm³ ≈ ${fr(V / vD, vR)} ℓ` : `${fr(V, vR)} ${vU}`}`])]),
    ],
  };
});

const MATERIALS = [
  { n: "Holz (Buche)", rho: 0.7 }, { n: "Kork", rho: 0.25 }, { n: "Glas", rho: 2.5 }, { n: "Aluminium", rho: 2.7 }, { n: "Stahl", rho: 7.85 },
  { n: "Messing", rho: 8.5 }, { n: "Kupfer", rho: 8.9 }, { n: "Blei", rho: 11.3 }, { n: "Marmor", rho: 2.7 }, { n: "Kunststoff", rho: 1.2 },
];

const sphereMass = block("kugel-masse", (level, rng) => {
  if (level === 1) {
    const mat = pick(rng, MATERIALS);
    const d = randInt(rng, 2, 20);
    const r = d / 2, V = (4 / 3) * PI * r ** 3, mass = V * mat.rho;
    return {
      context: "masse: " + mat.n,
      steps: [sr(`Halbiere den Durchmesser ${fu(d, "cm")}: r = ${fu(r, "cm")}. Rechne dann r³ = ${fu(r ** 3, "cm³")}.`, `Wie schwer ist die Kugel? ${CALC} ${CARRY}`, [T(`Eine Kugel aus ${mat.n} hat den Durchmesser ${fu(d, "cm")}. Die Dichte ist ${f(mat.rho)} g/cm³.`),
        T("V ≈ ", rg(V, 1, { pi: true, unit: "cm³", wrong: [[(4 / 3) * PI * d ** 3, "In die Formel gehört der Radius, nicht der Durchmesser."]] })),
        T("m ≈ ", rg(mass, 0, { pi: true, unit: "g", alts: [roundTo(V, 1) * mat.rho], wrong: [[V / mat.rho, "Masse = Dichte · Volumen – malnehmen, nicht teilen."]] }))],
        `Die Kugel hat d = ${fu(d, "cm")}, die Dichte ist ${f(mat.rho)} g/cm³. Welchen Radius setzt du in ⁴⁄₃ · π · r³ ein?`,
        `V = ⁴⁄₃ · π · ${pq(r, "cm")}³ ≈ ${fr(V, 1)} cm³; m = ${f(mat.rho)} g/cm³ · V ≈ ${fr(mass, 0)} g`,
        [W("Radius", "In die Kugelformel gehört der Radius, also der halbe Durchmesser.", [`r = ${fu(d, "cm")} : 2 = ${fu(r, "cm")}`]),
          W("Volumen", "Kugelvolumen mit dem Taschenrechner. Das Ergebnis nicht runden, sondern im Rechner behalten.", [`V = ⁴⁄₃ · π · ${pq(r, "cm")}³`, `V ≈ ${fr(V, 1)} cm³`]),
          W("Masse", `Masse = Dichte mal Volumen. ${mat.n} hat die Dichte ${f(mat.rho)} g/cm³: Jeder cm³ wiegt so viel.`, [`m = ${f(mat.rho)} g/cm³ · ${fr(V, 1)} cm³`, `m ≈ ${fr(mass, 0)} g`])])],
    };
  }
  if (level === 2) {
    for (let tries = 0; ; tries++) {
      const mats = sample(rng, MATERIALS, 4);
      const balls = mats.map((mt) => { const d = randInt(rng, 2, 12); return { label: `${mt.n}, d = ${d} cm`, mass: (4 / 3) * PI * (d / 2) ** 3 * mt.rho, rho: mt.rho, d }; });
      const masses = balls.map((b) => b.mass).sort((x, y) => x - y);
      const order = balls.map((_, i) => i).sort((x, y) => balls[x].mass - balls[y].mass);
      if ((masses.some((mm, i) => i > 0 && mm / masses[i - 1] < 1.1) || order.every((v, i) => v === i)) && tries < 60) continue;
      const items = balls.map((b) => b.label);
      const byD = balls.map((_, i) => i).sort((x, y) => balls[x].d - balls[y].d);
      const byRho = balls.map((_, i) => i).sort((x, y) => balls[x].rho - balls[y].rho);
      const mistakes = [
        { order: byD, message: "Nur nach der Größe sortiert? Das Material zählt auch: m = ρ · V." },
        { order: byRho, message: "Nur nach dem Material sortiert? Die Größe zählt stark mit – r steht hoch 3." },
      ].filter((mm) => mm.order.join() !== order.join());
      const heaviest = balls[order[3]];
      // Abstand der Kugeln und Standlinie (die Kugeln liegen mittig um x = 0 nebeneinander)
      const gapB = clean(Math.max(...balls.map((b) => b.d)) * 1.1), groundB = clean((balls.reduce((s, b) => s + b.d, 0) + 3 * gapB) / 2 + gapB * 0.3);
      return {
        steps: [
          sr(`Halbiere den Durchmesser der ersten Kugel: r = ${fu(balls[0].d / 2, "cm")}. Rechne dann r³ = ${fu((balls[0].d / 2) ** 3, "cm³")}.`, "Ordne die Kugeln nach ihrer Masse, die leichteste zuerst. Schätze zuerst, dann rechne nach.", [
            tbl([["Material"], ["Dichte in g/cm³"]], mats.map((mt) => [[mt.n], [f(mt.rho)]])),
            // die vier Kugeln maßstäblich nebeneinander (Größe sichtbar, die Masse nicht)
            // Blick waagerecht, nur als Bild (Kugeln brauchen kein Drehen), alle auf einer Standlinie; je Material eigene Tönung (die vierte grau, da Gelb als Schrift nicht lesbar ist); Namen mittig darunter, bei Platzmangel versetzt
            keyless<Solid3Content>({ t: "solid3d", parts: balls.map((b, i): Solid3Part => ({ shape: "sphere", r: b.d / 2, name: mats[i].n, ...(i === 3 ? { color: "muted" as const } : {}) })), view: { az: 0, el: 0 }, rotatable: false, spread: gapB, segments: [{ from: [-groundB, 0, 0], to: [groundB, 0, 0], color: "muted" }] }),
            { t: "sort", items, answer: order, direction: "leichteste zuerst", mistakes }],
            `Beginne mit ${balls[0].label} und Dichte ${f(balls[0].rho)} g/cm³. Was rechnest du zuerst: Volumen oder Masse?`,
            "Für jede Kugel: Volumen aus dem Radius, dann mal die Dichte – und die Massen vergleichen. Doppelter Durchmesser bringt das Achtfache.",
            [W("Idee", "Die Masse hängt vom Material (Dichte) und von der Größe (Volumen) ab. Beides zählt: m = ρ · V. Beim Volumen steht der Radius hoch 3, die Größe wirkt also stark.", ["m = ρ · V", "V = ⁴⁄₃ · π · r³"]),
              W("Jede Kugel rechnen", "Radius = halber Durchmesser, Volumen ausrechnen, mit der Dichte malnehmen.", balls.map((b) => `${b.label}: V ≈ ${fr((4 / 3) * PI * (b.d / 2) ** 3, 1)} cm³, m ≈ ${fr(b.mass, 0)} g`)),
              W("Ordnen", "Die kleinste Masse zuerst.", order.map((i) => `${balls[i].label}: ≈ ${fr(balls[i].mass, 0)} g`))]),
          sr(`Halbiere d = ${fu(heaviest.d, "cm")}: r = ${fu(heaviest.d / 2, "cm")}. Rechne dann r³ = ${fu((heaviest.d / 2) ** 3, "cm³")}.`, `Wie schwer ist die schwerste Kugel? ${CALC} Runde auf ganze g.`, [T(`Kugel: ${heaviest.label}`), T("m ≈ ", rg(heaviest.mass, 0, { pi: true, unit: "g", wrong: [[(4 / 3) * PI * heaviest.d ** 3 * heaviest.rho, "In die Formel gehört der Radius, nicht der Durchmesser."]] }))],
            `Die schwerste Kugel ist ${heaviest.label}. Welchen Radius setzt du in die Kugelformel ein?`, `m ≈ ${fr(heaviest.mass, 0)} g`,
            [W("Radius", "Halber Durchmesser.", [`r = ${fu(heaviest.d, "cm")} : 2 = ${fu(heaviest.d / 2, "cm")}`]),
              W("Volumen", "Kugelformel mit dem Radius.", [`V = ⁴⁄₃ · π · ${pq(heaviest.d / 2, "cm")}³ ≈ ${fr((4 / 3) * PI * (heaviest.d / 2) ** 3, 1)} cm³`]),
              W("Masse", `Mal die Dichte ${f(heaviest.rho)} g/cm³.`, [`m = ${f(heaviest.rho)} g/cm³ · ${fr((4 / 3) * PI * (heaviest.d / 2) ** 3, 1)} cm³ ≈ ${fr(heaviest.mass, 0)} g`])]),
        ],
      };
    }
  }
  // Stufe 3: Kugeln aus einem Metallblock gießen (Masse und Dichte gegeben)
  for (let tries = 0; ; tries++) {
    const mat = pick(rng, [{ n: "Blei", rho: 11.3 }, { n: "Zinn", rho: 7.3 }, { n: "Messing", rho: 8.5 }, { n: "Stahl", rho: 7.85 }, { n: "Wachs", rho: 0.9 }, { n: "Kupfer", rho: 8.9 }]);
    const a = randInt(rng, 4, 20), b = randInt(rng, 3, 12), c = randInt(rng, 2, 8);
    const mKg = roundTo((a * b * c * mat.rho) / 1000, 2);
    const Vq = (mKg * 1000) / mat.rho;
    const d = pick(rng, [1, 1.2, 1.5, 2, 2.5, 3, 0.8]);
    const Vk = (4 / 3) * PI * (d / 2) ** 3;
    const n = Vq / Vk;
    const frac = n - Math.floor(n);
    const nR = roundTo(Vq, 1) / roundTo(Vk, 2);
    if ((frac < 0.15 || frac > 0.85 || n < 5 || n > 3000 || Math.floor(nR) !== Math.floor(n) || roundTo(Vk, 2) < 0.5 || mKg <= 0) && tries < 300) continue;
    return {
      context: "giessen: " + mat.n,
      steps: [sr(`Rechne ${f(mKg)} kg in Gramm: ${f(mKg * 1000)} g. Teile dann durch ${f(mat.rho)} g/cm³.`, `Wie viele ganze Kugeln kann man gießen (ohne Materialverlust)? ${CALC} ${CARRY}`, [T(`Ein Block aus ${mat.n} wiegt ${f(mKg)} kg (Dichte ${f(mat.rho)} g/cm³). Er wird eingeschmolzen, daraus werden Kugeln mit dem Durchmesser ${fu(d, "cm")} gegossen.`),
        T("Volumen des Blocks ≈ ", rg(Vq, 1, { unit: "cm³", wrong: [[mKg * 1000 * mat.rho, "Volumen = Masse : Dichte – teilen, nicht malnehmen."], [mKg / mat.rho, "Rechne die Masse in Gramm um: 1 kg = 1000 g."]] })),
        T("Volumen einer Kugel ≈ ", rg(Vk, 2, { pi: true, unit: "cm³", wrong: [[(4 / 3) * PI * d ** 3, "In die Formel gehört der Radius."]] })),
        T("Anzahl der Kugeln: ", ex(Math.floor(n), { wrong: [[Math.ceil(n), "Die letzte Kugel wird nicht mehr voll. Runde hier ab."], [Math.floor(Vq / ((4 / 3) * PI * d ** 3)), "Rechne mit dem Radius."]] }))],
        `Der Block wiegt ${f(mKg)} kg bei ${f(mat.rho)} g/cm³. Wie viel Gramm sind das?`,
        `V(Block) = ${f(mKg * 1000)} g : ${f(mat.rho)} g/cm³ ≈ ${fr(Vq, 1)} cm³, V(Kugel) ≈ ${fr(Vk, 2)} cm³; ${fr(Vq, 1)} cm³ : ${fr(Vk, 2)} cm³ ≈ ${fr(n, 1)} → ${Math.floor(n)} Kugeln`,
        [W("Block", "V = m : ρ (m in g).", [`${f(mKg * 1000)} g : ${f(mat.rho)} g/cm³ ≈ ${fr(Vq, 1)} cm³`]), W("Kugel", "r = d : 2", [`V ≈ ${fr(Vk, 2)} cm³`]), W("Anzahl", "Teilen und abrunden.", [`${fr(Vq, 1)} cm³ : ${fr(Vk, 2)} cm³ ≈ ${fr(n, 1)} → ${Math.floor(n)}`])])],
    };
  }
});

const sphereVolumeErr = block("kugel-volumen-fehler", (level, rng) => {
  const who = pick(rng, NAMES);
  type E = "unit" | "sq" | "d" | "f34" | "no43" | "c3";
  const err = pick(rng, (level === 1 ? ["unit", "no43", "c3"] : level === 2 ? ["sq", "sq", "no43", "unit", "c3"] : ["d", "f34", "sq", "no43"]) as E[]);
  const useD = err === "d" || rng() < 0.5;
  const r = randInt(rng, 2, 12), d = 2 * r;
  const V = (4 / 3) * PI * r ** 3;
  const cm = (v: number) => fr(v, 1).replace(",", "{,}");
  const lines: { l: string; r: string }[] = [];
  if (useD) lines.push({ l: "r", r: err === "d" ? `${d}\\,\\text{cm}` : `${d} : 2 = ${r}\\,\\text{cm}` });
  const rr = err === "d" ? d : r;
  let bad = 0, wrongV = V, why = "";
  if (err === "c3") {
    lines.push({ l: "r^3", r: `${r} \\cdot 3 = ${3 * r}\\,\\text{cm}^3` });
    wrongV = (4 / 3) * PI * 3 * r;
    lines.push({ l: "V", r: `\\tfrac{4}{3} \\cdot \\pi \\cdot ${3 * r} \\approx ${cm(wrongV)}\\,\\text{cm}^3` });
    bad = lines.length - 2; why = "r³ heißt r · r · r, nicht r · 3.";
  } else if (err === "sq") {
    lines.push({ l: "r^2", r: `${r}^2 = ${r * r}\\,\\text{cm}^2` });
    wrongV = (4 / 3) * PI * r * r;
    lines.push({ l: "V", r: `\\tfrac{4}{3} \\cdot \\pi \\cdot ${r * r} \\approx ${cm(wrongV)}\\,\\text{cm}^3` });
    bad = lines.length - 2; why = "Im Kugelvolumen steht r³, nicht r².";
  } else {
    lines.push({ l: "r^3", r: `${rr}^3 = ${rr ** 3}\\,\\text{cm}^3` });
    const fTex = err === "f34" ? "\\tfrac{3}{4} \\cdot \\pi" : err === "no43" ? "\\pi" : "\\tfrac{4}{3} \\cdot \\pi";
    wrongV = err === "f34" ? (3 / 4) * PI * rr ** 3 : err === "no43" ? PI * rr ** 3 : (4 / 3) * PI * rr ** 3;
    lines.push({ l: "V", r: `${fTex} \\cdot ${rr ** 3} \\approx ${cm(wrongV)}\\,\\text{cm}^${err === "unit" ? 2 : 3}` });
    bad = err === "d" ? 0 : lines.length - 1;
    why = err === "d" ? "Der Durchmesser wurde als Radius eingesetzt. r = d : 2." : err === "f34" ? "Der Faktor ist ⁴⁄₃, nicht ¾." : err === "no43" ? "Der Faktor ⁴⁄₃ fehlt." : "Die Einheit passt nicht zu einem Volumen.";
  }
  const chain = chainTex(lines.map((l, i) => ({ l: l.l, r: l.r, label: `(${i + 1})` })), { align: "left" });
  const wrongPlain: Record<E, string> = {
    unit: `V ≈ ${fr(V, 1)} cm²  (Einheit ist keine Volumeneinheit)`, sq: `V = ⁴⁄₃ · π · ${r}²  (r² statt r³)`, d: `r = ${d} cm  (Durchmesser statt Radius)`,
    f34: `V = ¾ · π · ${r}³  (¾ statt ⁴⁄₃)`, no43: `V = π · ${r}³  (Faktor ⁴⁄₃ fehlt)`, c3: `r³ = ${r} · 3 = ${3 * r}  (r mal 3 statt r · r · r)`,
  };
  const rightPlain: Record<E, string> = {
    unit: `V ≈ ${fr(V, 1)} cm³`, sq: `V = ⁴⁄₃ · π · ${r}³`, d: `r = ${d} cm : 2 = ${r} cm`, f34: `V = ⁴⁄₃ · π · ${r}³`, no43: `V = ⁴⁄₃ · π · ${r}³`, c3: `r³ = ${r} · ${r} · ${r} = ${r ** 3}`,
  };
  const options = lines.map((_, i) => `Zeile (${i + 1})`);
  const choice: Content = { t: "choice", options, answer: [bad], mistakes: options.map((_, i) => i).filter((i) => i !== bad).map((i) => ({ option: i, message: "Diese Zeile stimmt. Prüfe Formel, Einsetzen und Einheit der anderen Zeilen." })) };
  const fix: Content = err === "unit"
    ? T(`V ≈ ${fr(V, 1)} `, sel(["cm", "cm²", "cm³"], 2))
    : T("V ≈ ", rg(V, 1, { pi: true, unit: "cm³", wrong: [[wrongV, "Das ist das Ergebnis mit dem Fehler."]] }));
  const firstContent: Content[] = [T(`${who} berechnet das Volumen einer Kugel mit ${useD ? `dem Durchmesser ${d} cm` : `dem Radius ${r} cm`}:`), chain, choice];
  const firstHint = `Gegeben ist ${useD ? "d = " + d + " cm" : "r = " + r + " cm"}. ${useD ? "Prüfe zuerst, ob der Radius stimmt, dann r³, den Faktor ⁴⁄₃ und die Einheit cm³." : "Prüfe r³, den Faktor ⁴⁄₃ und die Einheit cm³."}`;
  const firstWorked: WorkedLine[] = [{ title: "Rechnung prüfen", text: "Vergleiche mit der Formel für die Kugel. Prüfe der Reihe nach: Ist der Radius richtig (nicht der Durchmesser)? Steht r hoch 3? Ist der Faktor ⁴⁄₃ da? Passt die Einheit zu einem Volumen?", calc: ["V = ⁴⁄₃ · π · r³"], show: [chain] },
    W(`Zeile (${bad + 1}) ist falsch`, why, [`Im Kasten steht: ${wrongPlain[err]}`, `richtig: ${rightPlain[err]}`])];
  const secondExplain = `V = ⁴⁄₃ · π · (${r} cm)³ ≈ ${fr(V, 1)} cm³`;
  const secondHint = `${err === "unit" ? "Die Zahl " + fr(V, 1) + " stimmt, nur die Einheit nicht. Welche Einheit gehört zu drei Längen?" : "Der Radius ist " + (useD ? d + " cm : 2 = " + r + " cm" : r + " cm") + ". Setze ihn in ⁴⁄₃ · π · r³ ein."}`;
  const secondWorked: WorkedLine[] = err === "unit"
    ? [W("Welche Einheit?", "Eine Länge misst man in cm, eine Fläche in cm² (Quadrate), ein Volumen in cm³ (Würfel).", ["Länge: cm", "Fläche: cm²", "Volumen: cm³"]),
      W("Ergebnis", "Die Rechnung selbst stimmt. Beim Volumen gehört cm³ dahinter, denn drei Längen werden malgenommen (r · r · r).", [`V ≈ ${fr(V, 1)} cm³`])]
    : [...(useD ? [W("Radius", "Gegeben ist der Durchmesser. In die Formel gehört der Radius, die Hälfte.", [`r = ${d} cm : 2 = ${r} cm`])] : []),
      W("r hoch 3", "r³ heißt r · r · r.", [`${r}³ = ${r} · ${r} · ${r} = ${r ** 3}`]),
      W("Einsetzen", "Mit dem Faktor ⁴⁄₃ und π.", [`V = ⁴⁄₃ · π · ${r ** 3}`, `V ≈ ${fr(V, 1)} cm³`])];
  return {
    steps: [
      st("In welcher Zeile steckt der erste Fehler?", firstContent, firstHint, `Fehler in Zeile (${bad + 1}): ${why}`, firstWorked),
      err === "unit"
        ? st("Wähle die richtige Einheit.", [chain, fix], secondHint, secondExplain, secondWorked)
        : sr(`Rechne zuerst r³ = ${r} · ${r} · ${r} = ${r ** 3} cm³. Dann mal ⁴⁄₃ · π.`, `Berechne das Volumen richtig. ${CALC} Runde auf Zehntel.`, [chain, fix], secondHint, secondExplain, secondWorked),
    ],
  };
});

// ===========================================================================
// 5.8 Oberflächeninhalt einer Kugel

const sphereSurface = block("kugel-oberflaeche", (level, rng) => {
  if (level === 3) {
    const c0 = pick(rng, [
      { n: "Eine Halbkugel aus Holz", r: [3, 10] }, { n: "Eine Kuppel aus Kunststoff für ein Modellhaus", r: [5, 15] }, { n: "Eine halbe Styroporkugel", r: [4, 15] },
      { n: "Ein Briefbeschwerer (Halbkugel)", r: [3, 5] }, { n: "Eine Halbkugel aus Beton als Poller", r: [20, 40] }, { n: "Eine Halbkugel aus Seife", r: [2.5, 4] },
    ]);
    const ctx = c0.n;
    const r = c0.r[1] <= 10 ? d1(rng, c0.r[0], c0.r[1]) : randInt(rng, c0.r[0], c0.r[1]);
    const Mh = 2 * PI * r * r, O = 3 * PI * r * r;
    return {
      context: "halbkugel: " + ctx,
      steps: [sr(`Rechne zuerst r² = ${pq(r, "cm")}² ≈ ${fr(r * r, 1)} cm². Die Wölbung ist 2 · π · r², der Grundkreis π · r².`, `Berechne die gewölbte Fläche und die ganze Oberfläche. ${CALC} Runde auf Zehntel.`, [T(`${ctx} hat den Radius ${fu(r, "cm")}.`), solidFig([hemiItem(3.2, { r: fu(r, "cm") }, ["r"])]),
        T("ohne Grundkreis (nur gewölbt): ", rg(Mh, 1, { pi: true, unit: "cm²", wrong: [[4 * PI * r * r, "Das ist die Oberfläche einer ganzen Kugel. Die Wölbung ist die Hälfte."], [PI * r * r, "Das ist nur der Grundkreis."], [O, "Das ist schon mit Grundkreis. Hier ist nur die gewölbte Fläche gefragt."]] })),
        T("mit Grundkreis: ", rg(O, 1, { pi: true, unit: "cm²", alts: [roundTo(Mh, 1) + roundTo(PI * r * r, 1)], wrong: [[Mh, "Der Grundkreis fehlt noch: $\\pi \\cdot r^2$ dazu."], [4 * PI * r * r, "Halbe Kugeloberfläche plus Grundkreis – nicht die ganze Kugeloberfläche."], [2 * PI * r * r + 2 * PI * r, "Der Grundkreis hat den Flächeninhalt $\\pi \\cdot r^2$, nicht den Umfang $2 \\cdot \\pi \\cdot r$."]] }))],
        `${ctx} hat r = ${fu(r, "cm")}. Welche Fläche ist gewölbt, welche liegt als Kreis unten?`,
        `gewölbt: 2 · π · ${pq(r, "cm")}² ≈ ${fr(Mh, 1)} cm²; mit Grundkreis: 3 · π · ${pq(r, "cm")}² ≈ ${fr(O, 1)} cm²`,
        [W("Wölbung", "Halbe Kugeloberfläche: $\\frac{1}{2} \\cdot 4 \\cdot \\pi \\cdot r^2$.", [`2 · π · ${pq(r, "cm")}² ≈ ${fr(Mh, 1)} cm²`]), W("Grundkreis", "$\\pi \\cdot r^2$ dazu.", [`π · ${pq(r, "cm")}² ≈ ${fr(PI * r * r, 1)} cm²`, `O ≈ ${fr(Mh, 1)} cm² + ${fr(PI * r * r, 1)} cm² ≈ ${fr(O, 1)} cm²`])])],
    };
  }
  const useD = level === 2;
  const r = useD ? randInt(rng, 2, 40) / 2 : pick(rng, [randInt(rng, 1, 25), d1(rng, 0.5, 9.5)]);
  const unit = pick(rng, ["cm", "cm", "m", "mm", "dm"]);
  const O = 4 * PI * r * r;
  const wrong: [number, string][] = [[PI * r * r, "Das ist nur ein Kreis. Die Kugeloberfläche ist so groß wie vier solche Kreise."], [4 * PI * r, "Im Oberflächeninhalt steht $r^2$."], [(4 / 3) * PI * r ** 3, "Das ist das Volumen."]];
  if (useD) wrong.push([4 * PI * (2 * r) ** 2, "Du hast den Durchmesser eingesetzt. In $4 \\cdot \\pi \\cdot r^2$ steht der Radius."]);
  return {
    steps: [sr(useD ? `Halbiere den Durchmesser ${fu(2 * r, unit)}: r = ${fu(r, unit)}. Rechne dann r² = ${fu(r * r, unit + "²")}.` : `Rechne zuerst r² = ${fu(r, unit)} · ${fu(r, unit)} = ${fu(r * r, unit + "²")}. Dann mal 4 und mal π.`, `Berechne den Oberflächeninhalt der Kugel. ${CALC} Runde auf Zehntel.`, [solidFig([sphereItem(3, useD ? { d: fu(2 * r, unit) } : { r: fu(r, unit) }, useD ? [] : ["r"])]),
      T("O = 4 · π · r² ≈ ", rg(O, 1, { pi: true, unit: unit + "²", wrong }))],
      `Die Kugel hat ${useD ? "d = " + fu(2 * r, unit) : "r = " + fu(r, unit)}. Wie viele Kreise mit ${useD ? "dem halben Durchmesser als Radius" : "diesem Radius"} bilden die Oberfläche?`,
      `${useD ? `r = ${fu(2 * r, unit)} : 2 = ${fu(r, unit)}; ` : ""}O = 4 · π · ${pq(r, unit)}² ≈ ${fr(O, 1)} ${unit}²`,
      [...(useD ? [W("Radius", "Gegeben ist der Durchmesser. In die Formel gehört der Radius, also die Hälfte.", [`r = ${fu(2 * r, unit)} : 2 = ${fu(r, unit)}`])] : []),
        W("Formel", "Die Oberfläche einer Kugel ist so groß wie vier Kreise mit demselben Radius.", ["O = 4 · π · r²"]),
        W("Einsetzen", `Erst r² rechnen (${fu(r, unit)} · ${fu(r, unit)}), dann mal 4 und mal π.`, [`O = 4 · π · ${pq(r, unit)}²`, `O = 4 · π · ${fu(r * r, unit + "²")}`, `O ≈ ${fr(O, 1)} ${unit}²`])])],
  };
});

const sphereRadiusO = block("kugel-radius-aus-oberflaeche", (level, rng) => {
  if (level === 1) {
    const r = pick(rng, [randInt(rng, 1, 15), half(rng, 1, 10)]);
    const unit = pick(rng, ["cm", "m", "dm", "mm"]);
    return {
      steps: [sr(`Teile ${f(4 * r * r)}π ${unit}² durch 4π. Dann steht r² allein.`, "Berechne den Radius der Kugel.", [T(`Eine Kugel hat den Oberflächeninhalt O = ${f(4 * r * r)}π ${unit}².`),
        chainTex([
          { l: m`${4 * r * r}\pi`, r: "4 \\cdot \\pi \\cdot r^2", cmd: [":", "(4\\pi)"] },
          { l: "r^2", r: m`${ex(r * r, { wrong: [[4 * r * r, "Teile noch durch 4π."], [r * r * 4 / PI, "π steht auf beiden Seiten – es kürzt sich weg."]] })}` },
          { l: "r", r: m`${ex(r, { unit, wrong: [[r * r / 2, "Die Wurzel ist nicht „durch 2“."], [r * r, "Zieh noch die Wurzel."]] })}` },
        ])],
        `Gegeben ist O = ${f(4 * r * r)}π ${unit}². Was bleibt, wenn du durch 4π teilst?`, `r² = ${f(4 * r * r)}π ${unit}² : (4π) = ${fu(r * r, unit + "²")}, r = √(${fu(r * r, unit + "²")}) = ${fu(r, unit)}`,
        [W("Formel", "Die Oberfläche einer Kugel hängt nur vom Radius ab. Setze die gegebene Zahl für O ein.", ["O = 4 · π · r²", `${f(4 * r * r)}π = 4 · π · r²`]),
          W("r² allein", "Auf beiden Seiten steht π. Teile durch 4π, dann bleibt r² übrig.", [`r² = ${f(4 * r * r)}π : (4π) = ${f(r * r)}`]),
          W("Wurzel", `Welche Zahl mal sich selbst ergibt ${f(r * r)}? Probiere: ${f(r)} · ${f(r)} = ${f(r * r)}.`, [`r = √${f(r * r)} = ${fu(r, unit)}`])])],
    };
  }
  if (level === 2) {
    const r0 = d1(rng, 1.5, 25);
    const O = roundTo(4 * PI * r0 * r0, 0);
    const r = Math.sqrt(O / (4 * PI));
    return {
      steps: [sr(`Teile O = ${fu(O, "cm²")} durch π. Danach teilst du noch durch 4.`, `Berechne den Radius. ${CALC} Runde auf Zehntel.`, [T(`Eine Kugel hat den Oberflächeninhalt O = ${fu(O, "cm²")}.`),
        chainTex([
          { l: "O", r: "4 \\cdot \\pi \\cdot r^2", cmd: [":", "(4\\pi)"] },
          { l: "r^2", r: "\\frac{O}{4\\pi}" },
          { l: "r", r: m`\sqrt{\frac{${O}}{4\pi}} \approx ${rg(r, 1, { unit: "cm", wrong: [[O / (4 * PI), "Das ist $r^2$. Zieh noch die Wurzel."], [Math.sqrt(O / PI), "Teile durch 4π, nicht nur durch π."], [Math.sqrt(O / 4), "Teile auch durch π."]] })}` },
        ])],
        `Gegeben ist O = ${fu(O, "cm²")}. Durch welche Zahl musst du O teilen, damit r² allein steht, bevor du die Wurzel ziehst?`, `r = √(${fu(O, "cm²")} : (4π)) ≈ ${fr(r, 1)} cm`,
        [W("Formel", "Setze O in die Kugelformel ein.", ["O = 4 · π · r²", `${fu(O, "cm²")} = 4 · π · r²`]),
          W("r² allein", "Teile durch 4π. Im Taschenrechner steht dafür eine Klammer: O : (4 · π).", [`r² = ${fu(O, "cm²")} : (4 · π) ≈ ${fr(O / (4 * PI), 2)} cm²`]),
          W("Wurzel", "Ziehe die Wurzel (nicht zwischendurch runden).", [`r = √(${fr(O / (4 * PI), 2)} cm²) ≈ ${fr(r, 1)} cm`])])],
    };
  }
  const ctx = pick(rng, ["Ein kugelförmiger Öltank", "Ein Kugelgasbehälter", "Ein kugelförmiger Wasserspeicher", "Ein Kugeltank für Flüssiggas", "Ein kugelförmiger Regenwasserspeicher", "Eine Kugel-Zisterne"]);
  const Vl = randInt(rng, 10, 200) * 100;
  const V = Vl / 1000;
  const r = Math.cbrt((3 * V) / (4 * PI)), O = 4 * PI * r * r;
  return {
    context: "tank: " + ctx,
    steps: [sr(`Rechne ${f(Vl)} ℓ in m³ um: ${f(V)} m³. Dann setzt du in r³ = 3V : (4π) ein.`, `Berechne Radius und Oberfläche. ${CALC} ${CARRY}`, [T(`${ctx} fasst ${f(Vl)} Liter und soll außen gestrichen werden.`),
      T("r ≈ ", rg(r, 2, { unit: "m", wrong: [[Math.cbrt((3 * Vl) / (4 * PI)), "1000 Liter = 1 m³. Rechne das Volumen zuerst in m³ um."], [Math.sqrt((3 * V) / (4 * PI)), "Für r aus dem Volumen brauchst du die dritte Wurzel."]] })),
      T("O ≈ ", rg(O, 1, { unit: "m²", alts: [4 * PI * roundTo(r, 2) ** 2], wrong: [[PI * r * r, "Die Oberfläche ist $4 \\cdot \\pi \\cdot r^2$."]] }))],
      `${ctx} fasst ${f(Vl)} ℓ. Wie viel m³ sind das, und welche Formel löst nach r auf?`,
      `V = ${f(V)} m³; r = ∛(3 · ${f(V)} m³ : (4π)) ≈ ${fr(r, 2)} m; O = 4 · π · r² ≈ ${fr(O, 1)} m²`,
      [W("Einheit", "Liter in m³.", [`${f(Vl)} ℓ = ${f(V)} m³`]), W("Radius", "$r^3 = 3V : (4\\pi)$, dritte Wurzel.", [`r ≈ ${fr(r, 2)} m`]), W("Oberfläche", "$O = 4 \\cdot \\pi \\cdot r^2$", [`O ≈ ${fr(O, 1)} m²`])])],
  };
});

const sphereTable = block("kugel-tabelle", (level, rng) => {
  type Row = { r: number; d: number; V: number; O: number; given: "r" | "d" | "V" | "O" };
  const mk = (given: Row["given"]): Row => {
    if (given === "r" || given === "d") { const r = given === "r" ? pick(rng, [randInt(rng, 1, 15), d1(rng, 0.5, 9.5)]) : randInt(rng, 2, 30) / 2; return { r, d: 2 * r, V: (4 / 3) * PI * r ** 3, O: 4 * PI * r * r, given }; }
    if (given === "O") { const O = roundTo(4 * PI * d1(rng, 1, 7) ** 2, 1); const r = Math.sqrt(O / (4 * PI)); return { r, d: 2 * r, V: (4 / 3) * PI * r ** 3, O, given }; }
    const V = roundTo((4 / 3) * PI * d1(rng, 1, 7) ** 3, 1); const r = Math.cbrt((3 * V) / (4 * PI)); return { r, d: 2 * r, V, O: 4 * PI * r * r, given };
  };
  const kinds: Row["given"][] = level === 1 ? ["r", "r"] : level === 2 ? shuffle(rng, ["d", "O"] as Row["given"][]) : ["V", "V"];
  const rows = kinds.map(mk);
  const cols = ["r", "d", "V", "O"] as const;
  const units: Record<string, string> = { r: "cm", d: "cm", V: "cm³", O: "cm²" };
  const place = (c: string) => (c === "r" || c === "d" ? 2 : 1);
  const cell = (row: Row, c: (typeof cols)[number]): Inline[] => {
    if (row.given === c) return [Number.isInteger(row[c]) ? f(row[c]) : fr(row[c], place(c))];
    const d = place(c);
    const rr = roundTo(row.r, 2);
    const alts: Record<string, number[]> = { r: [row.d / 2], d: [2 * rr], V: [(4 / 3) * PI * rr ** 3], O: [4 * PI * rr * rr] };
    const wrong: [number, string][] = c === "V" ? [[(4 / 3) * PI * row.r ** 2, "Im Volumen steht $r^3$."], [(4 / 3) * PI * row.d ** 3, "Rechne mit dem Radius."]] : c === "O" ? [[PI * row.r * row.r, "Die Kugeloberfläche ist $4 \\cdot \\pi \\cdot r^2$."], [4 * PI * row.d ** 2, "Rechne mit dem Radius."]] : c === "d" ? [[row.r / 2, "Der Durchmesser ist doppelt so lang wie der Radius."]] : [[row.d, "Der Radius ist halb so lang wie der Durchmesser."]];
    return [rg(row[c], d, { alts: row.given === "r" ? [] : alts[c], wrong })];
  };
  const head: Inline[][] = cols.map((c) => [`${c} in ${units[c]}`]);
  return {
    steps: [sr(level === 1 ? `Für d verdoppelst du r = ${fu(rows[0].r, "cm")}. Für V setzt du r = ${fu(rows[0].r, "cm")} in ⁴⁄₃ · π · r³ ein.` : level === 2 ? (rows[0].given === "d" ? `In Zeile 1 halbierst du d = ${f(rows[0].d)} cm für r. Dann rechnest du r³ für das Volumen.` : `In Zeile 1 teilst du O = ${f(rows[0].O)} cm² durch 4π. Dann steht r² allein.`) : `In Zeile 1 rechnest du r³ = 3 · ${f(rows[0].V)} : (4π). Welche Wurzel führt dann zu r?`, `Ergänze die Tabelle. ${CALC} Runde r und d auf Hundertstel, V und O auf Zehntel.${level === 1 ? "" : ` ${CARRY}`}`, [tbl(head, rows.map((row) => cols.map((c) => cell(row, c))))],
      `${level === 1 ? "In Zeile 1 ist r = " + (Number.isInteger(rows[0].r) ? f(rows[0].r) : fr(rows[0].r, 2)) + " cm gegeben." : level === 2 ? "In Zeile 1 ist " + rows[0].given + " = " + (rows[0].given === "d" ? f(rows[0].d) + " cm" : f(rows[0].O) + " cm²") + " gegeben." : "In Zeile 1 ist V = " + (Number.isInteger(rows[0].V) ? f(rows[0].V) : fr(rows[0].V, 1)) + " cm³ gegeben."} Welche Größe bestimmst du zuerst?`,
      rows.map((row, i) => `Zeile ${i + 1}: ` + cols.filter((c) => c !== row.given).map((c) => `${c} ≈ ${fr(row[c], place(c))} ${units[c]}`).join(", ")).join("; "),
      rows.map((row, i) => W(`Zeile ${i + 1}`, `gegeben ${row.given}`, cols.filter((c) => c !== row.given).map((c) => `${c} ≈ ${fr(row[c], place(c))} ${units[c]}`))))],
  };
});

const sphereSurfaceChange = block("kugel-oberflaeche-veraenderung", (level, rng) => {
  if (level === 1) {
    const v = pick(rng, [{ t: "Ihr Radius wird verdoppelt.", k: 2 }, { t: "Ihr Durchmesser wird verdoppelt.", k: 2 }, { t: "Ihr Radius wird verdreifacht.", k: 3 }, { t: "Ihr Radius wird halbiert.", k: 0.5 }, { t: "Ihr Durchmesser wird verfünffacht.", k: 5 }]);
    const O = randInt(rng, 10, 500);
    const fac = v.k * v.k;
    const wrong: [number, string][] = [[v.k, "Die Oberfläche hängt von $r^2$ ab, nicht von r."], [v.k ** 3, "k³ gilt fürs Volumen. Die Oberfläche hängt von $r^2$ ab."]];
    const pool = [
      { text: "Verdoppelt man den Radius, wird die Oberfläche viermal so groß.", ok: true, why: "$O \\sim r^2$: $2^2 = 4$." },
      { text: "Verdoppelt man den Radius, wird die Oberfläche achtmal so groß.", ok: false, why: "Achtmal so groß wird das Volumen. Die Oberfläche wird $2^2 = 4$-mal so groß." },
      { text: "Verdreifacht man den Radius, wird das Volumen 27-mal so groß.", ok: true, why: "$V \\sim r^3$: $3^3 = 27$." },
      { text: "Halbiert man den Radius, wird die Oberfläche halb so groß.", ok: false, why: "$O \\sim r^2$: $(\\frac{1}{2})^2 = \\frac{1}{4}$ – die Oberfläche wird ein Viertel so groß." },
      { text: "Wird eine Kugel größer, wächst das Volumen schneller als die Oberfläche.", ok: true, why: "V wächst mit $r^3$, O nur mit $r^2$." },
      { text: "Oberfläche und Volumen einer Kugel ändern sich immer mit demselben Faktor.", ok: false, why: "O ändert sich mit k², V mit k³." },
      { text: "Verdreifacht man den Durchmesser, wird die Oberfläche neunmal so groß.", ok: true, why: "Der Radius verdreifacht sich auch: $3^2 = 9$." },
      { text: "Verdoppelt man den Durchmesser, wird die Oberfläche doppelt so groß.", ok: false, why: "$O \\sim r^2$: $2^2 = 4$." },
    ];
    const list = retry(() => sample(rng, pool, 3), (l) => l.some((x) => x.ok) && l.some((x) => !x.ok));
    return {
      steps: [
        sr(`Die Länge wird ${f(v.k)}-mal so groß. Quadriere diese Zahl für den Flächenfaktor.`, "Gib den Faktor und die neue Oberfläche an.", [T(`Eine Kugel hat den Oberflächeninhalt ${O} cm². ${v.t}`),
          T("Die Oberfläche wird mit dem Faktor ", ex(fac, { wrong }), " multipliziert.   Neue Oberfläche: ", ex(O * fac, { unit: "cm²", wrong: wrong.map(([w, msg]) => [O * w, msg] as [number, string]) }))],
          `Die Kugel hat ${O} cm², ${v.t.charAt(0).toLowerCase() + v.t.slice(1).replace(/\.$/, "")}. Was passiert dabei mit r²?`, `Faktor ${f(v.k)}² = ${f(fac)}; ${O} cm² · ${f(fac)} = ${f(O * fac)} cm²`,
          [W("Zusammenhang", "In O = 4 · π · r² steht r im Quadrat. Wird r mit einer Zahl k multipliziert, wird r² mit k² multipliziert.", ["O neu : O alt = k²"]),
            W("Faktor für r", v.t.includes("Durchmesser") ? "Der Radius ist die Hälfte des Durchmessers. Er ändert sich also mit demselben Faktor wie der Durchmesser." : "Der Radius ändert sich mit dem genannten Faktor.", [`k = ${f(v.k)}`]),
            W("Faktor für O", "Den Faktor quadrieren und mit der alten Oberfläche malnehmen.", [`k² = ${f(v.k)}² = ${f(fac)}`, `${O} cm² · ${f(fac)} = ${f(O * fac)} cm²`])]),
        sr(`Die Oberfläche hängt von r² ab. Quadriere den Faktor des Radius und prüfe damit jede Aussage.`, "Richtig oder falsch?", [tbl([["Aussage"], ["richtig/falsch"]], list.map((x) => [[x.text], [{ ...sel(["richtig", "falsch"], x.ok ? 0 : 1), mistakes: [{ option: x.ok ? 1 : 0, message: x.why }] }]]))],
          `${v.t} Was wird aus O = 4 · π · r², wenn du den Faktor quadrierst?`, list.map((x) => `${x.ok ? "richtig" : "falsch"}: ${x.why}`).join(" "),
          [W("Merkregel", "Die Oberfläche hängt von r² ab, das Volumen von r³. Ändert sich r um den Faktor k, ändert sich O um k², V um k³. Beim Durchmesser gilt dasselbe wie beim Radius.", ["O: k²", "V: k³"]),
            ...list.map((x, i) => W(`Aussage ${i + 1}: ${x.ok ? "richtig" : "falsch"}`, `„${x.text}“ Das ist ${x.ok ? "richtig" : "falsch"}: ${x.why}`))]),
      ],
    };
  }
  if (level === 2) {
    const v = pick(rng, [{ t: "verdoppelt", k: 2 }, { t: "verdreifacht", k: 3 }, { t: "vervierfacht", k: 4 }, { t: "verfünffacht", k: 5 }, { t: "halbiert", k: 0.5 }, { t: "verneunfacht", k: 9 }, { t: "verzehnfacht", k: 10 }]);
    const r = pick(rng, [randInt(rng, 2, 40), d1(rng, 1.5, 12)]);
    const fac = Math.sqrt(v.k);
    return {
      steps: [sr(`Der Oberflächenfaktor ist ${f(v.k)}. Der Radiusfaktor ist die Zahl, deren Quadrat ${f(v.k)} ergibt.`, `Wie ändert sich der Radius? ${CALC} Runde den Faktor auf Hundertstel und den neuen Radius auf Zehntel. ${CARRY}`, [T(`Eine Kugel hat den Radius ${fu(r, "cm")}. Eine zweite Kugel hat eine ${v.k > 1 ? `${f(v.k)}-mal so große` : "halb so große"} Oberfläche.`),
        T("Der Radius wird mit dem Faktor ", rg(fac, 2, { wrong: [[v.k, "Das ist der Faktor der Oberfläche. Im O steht $r^2$."], [v.k / 2, "Die Wurzel ist nicht „durch 2“."]] }), " multipliziert.   Neuer Radius ≈ ",
          rg(r * fac, 1, { unit: "cm", alts: [r * roundTo(fac, 2)], wrong: [[r * v.k, "Der Radius ändert sich weniger stark als die Oberfläche."]] }))],
        `Die Kugel hat r = ${fu(r, "cm")}, die zweite Oberfläche ist ${v.k > 1 ? f(v.k) + "-mal so groß" : "halb so groß"}. Welche Rechnung führt zum Radiusfaktor?`,
        `Faktor √${f(v.k)} ≈ ${fr(fac, 2)}; neuer Radius = ${f(r)} cm · √${f(v.k)} ≈ ${fr(r * fac, 1)} cm`,
        [W("Zusammenhang", "Die Oberfläche hängt von r² ab: O = 4 · π · r². Wird r mit a multipliziert, wird die Oberfläche mit a² multipliziert.", ["O neu : O alt = a²"]),
          W("Faktor für r", `Die Oberfläche wird ${v.k > 1 ? `${f(v.k)}-mal so groß` : "halb so groß"}, also ist a² = ${f(v.k)}. Gesucht ist die Zahl, die mit sich selbst malgenommen ${f(v.k)} ergibt: die Wurzel.`, [`a² = ${f(v.k)}`, `a = √${f(v.k)} ≈ ${fr(fac, 2)}`]),
          W("Neuer Radius", "Den alten Radius mit a malnehmen (a im Taschenrechner ungerundet lassen).", [`r neu = ${f(r)} cm · ${fr(fac, 2)} ≈ ${fr(r * fac, 1)} cm`])])],
    };
  }
  const c = pick(rng, [
    { n: "Ein Wetterballon steigt auf und dehnt sich aus", ks: [8, 27, 50, 64, 100], o: [8, 15], u: "m²" },
    { n: "Eine Seifenblase wird weiter aufgepustet", ks: [8, 20, 27], o: [5, 30], u: "cm²" },
    { n: "Ein kugelförmiger Luftballon wird aufgeblasen", ks: [8, 20, 27, 50, 64], o: [1, 4], u: "dm²" },
    { n: "Ein Forschungsballon steigt in große Höhe", ks: [100, 125, 200, 500], o: [10, 20], u: "m²" },
    { n: "Eine Kaugummiblase wird aufgeblasen", ks: [8, 20, 27], o: [3, 12], u: "cm²" },
  ]);
  const k = pick(rng, c.ks);
  const rf = Math.cbrt(k), of = rf * rf;
  const O0 = c.u === "dm²" ? d1(rng, c.o[0], c.o[1]) : randInt(rng, c.o[0], c.o[1]);
  return {
    context: "ballon: " + c.n,
    steps: [sr(`Ziehe aus dem Volumenfaktor ${f(k)} die dritte Wurzel. Das ergibt den Radiusfaktor.`, `Wie ändern sich Radius und Oberfläche? ${CALC} Runde die Faktoren auf Hundertstel und die Oberfläche auf Zehntel. ${CARRY}`, [T(`${c.n}: Das Volumen wird ${f(k)}-mal so groß, die Form bleibt eine Kugel. Vorher betrug die Oberfläche ${fu(O0, c.u)}.`),
      T("Faktor für den Radius: ", rg(rf, 2, { wrong: [[k, "Das ist der Volumenfaktor. $V \\sim r^3$ – ziehe die dritte Wurzel."], [Math.sqrt(k), "$V \\sim r^3$ – du brauchst die dritte Wurzel."]] })),
      T("Faktor für die Oberfläche: ", rg(of, 2, { alts: [roundTo(rf, 2) ** 2], wrong: [[k, "Die Oberfläche wächst nicht so stark wie das Volumen."], [rf, "$O \\sim r^2$ – quadriere den Radiusfaktor."]] })),
      T("Neue Oberfläche ≈ ", rg(O0 * of, 1, { unit: c.u, alts: [O0 * roundTo(of, 2), O0 * roundTo(rf, 2) ** 2], wrong: [[O0 * k, "Die Oberfläche wächst mit dem Quadrat des Radiusfaktors, nicht mit dem Volumenfaktor."]] }))],
      `${c.n}: Das Volumen wird ${f(k)}-mal so groß, die Oberfläche war ${fu(O0, c.u)}. Wie kommst du zum Radiusfaktor?`,
      `Radius · ∛${f(k)} ≈ ${fr(rf, 2)}; Oberfläche · (∛${f(k)})² ≈ ${fr(of, 2)}; ${f(O0)} ${c.u} · (∛${f(k)})² ≈ ${fr(O0 * of, 1)} ${c.u}`,
      [W("Radius", "$V \\sim r^3$ → dritte Wurzel.", [`∛${f(k)} ≈ ${fr(rf, 2)}`]), W("Oberfläche", "$O \\sim r^2$ → Radiusfaktor quadrieren (ungerundet weiterrechnen).", [`(∛${f(k)})² ≈ ${fr(of, 2)}`, `${f(O0)} ${c.u} · (∛${f(k)})² ≈ ${fr(O0 * of, 1)} ${c.u}`])])],
  };
});

/** Querschnitt der Kuppel mit stark übertriebener Blechdicke: Halbring, Dicke als Maß am Fuß rechts (nur Anzeige) */
function blechDetail(thick: string): SketchContent {
  const R = 4, r = 3.3;
  const arc = (rad: number, a0: number, a1: number): Pt[] => Array.from({ length: 25 }, (_, i): Pt => { const a = ((a0 + ((a1 - a0) * i) / 24) * Math.PI) / 180; return [clean(R + rad * Math.cos(a)), clean(rad * Math.sin(a))]; });
  const outer = arc(R, 180, 0), inner = arc(r, 0, 180);
  return { t: "sketch", width: 2 * R, height: R, items: [
    { k: "poly", points: [...outer, ...inner], fill: "muted", color: "ink" },
    // Dicke am rechten Fuß, unterhalb des Rings
    { k: "dim", from: inner[0], to: outer[outer.length - 1], offset: -0.55, label: thick },
  ] };
}

const sphereWord = block("kugel-sachaufgaben", (level, rng) => {
  if (level === 1) {
    if (rng() < 0.2) {
      const body = pick(rng, [{ n: "des Mondes", r: 1737 }, { n: "des Mars", r: 3390 }, { n: "der Erde", r: 6371 }, { n: "des Merkurs", r: 2440 }, { n: "der Venus", r: 6052 },
        { n: "des Jupitermondes Ganymed", r: 2634 }, { n: "des Saturnmondes Titan", r: 2575 }, { n: "des Zwergplaneten Pluto", r: 1188 }, { n: "des Jupitermondes Europa", r: 1561 }]);
      const O = (4 * PI * body.r ** 2) / 1e6;
      return {
        context: "himmel",
        steps: [sr(`Quadriere den Radius ${f(body.r)} km: r² ≈ ${fr(body.r ** 2, 0)} km². Dann mal 4π und durch 1 000 000.`, `Wie groß ist die Oberfläche ${body.n}? ${CALC} Runde auf Zehntel.`, [T(`Näherungsweise ist der Himmelskörper eine Kugel mit dem Radius ${f(body.r)} km.`),
          T("O ≈ ", rg(O, 1, { pi: true, unit: "Mio. km²", wrong: [[(PI * body.r ** 2) / 1e6, "Das ist nur ein Kreis. Die Kugeloberfläche ist $4 \\cdot \\pi \\cdot r^2$."], [(4 * PI * (2 * body.r) ** 2) / 1e6, "Du hast den Durchmesser eingesetzt."], [4 * PI * body.r ** 2, "Das ist die Oberfläche in km². Gib sie in Millionen km² an: durch 1 000 000."]] }))],
          `Der Radius ist ${f(body.r)} km. Wie groß ist r², und mit welchem Faktor wird daraus die Oberfläche?`, `O = 4 · π · (${f(body.r)} km)² ≈ ${fr(O, 1)} Mio. km²`,
          [W("Formel", "Der Himmelskörper wird als Kugel gerechnet. Die Oberfläche einer Kugel ist vier Kreise mit dem Radius r.", ["O = 4 · π · r²"]),
            W("Einsetzen", `Setze r = ${f(body.r)} km ein.`, [`O = 4 · π · (${f(body.r)} km)²`, `O ≈ ${fr(4 * PI * body.r ** 2, 0)} km²`]),
            W("Umrechnen", "Die Zahl ist riesig. In Millionen km² (durch 1 000 000 teilen) ist sie übersichtlicher.", [`O ≈ ${fr(O, 1)} Mio. km²`])])],
      };
    }
    const ctx = pick(rng, [
      { what: "Ein kugelförmiger Gastank", d: [4, 12] }, { what: "Eine Betonkugel im Park", d: [1, 2.5] }, { what: "Eine Boje", d: [1, 2] },
      { what: "Der Kugeltank eines Wasserturms", d: [8, 16] }, { what: "Eine Kugel als Kunstwerk vor dem Rathaus", d: [2, 5] }, { what: "Ein Kugelspeicher im Industriegebiet", d: [10, 18] },
    ]);
    const d = d1(rng, ctx.d[0], ctx.d[1]);
    const e = randInt(rng, 6, 12), coats = pick(rng, [1, 2]);
    const r = d / 2, O = 4 * PI * r * r, paint = (O * coats) / e;
    return {
      context: "farbe: " + ctx.what,
      steps: [sr(`Halbiere den Durchmesser ${fu(d, "m")}: r = ${fu(r, "m")}. Rechne r² = ${fu(r * r, "m²")}.`, `Wie viel Farbe wird gebraucht? ${CALC} Runde auf Zehntel.`, [T(`${ctx.what} (Durchmesser ${fu(d, "m")}) wird ${coats === 2 ? "zweimal" : "einmal"} gestrichen. 1 Liter Farbe reicht für ${e} m².`),
        T("Oberfläche O ≈ ", rg(O, 1, { pi: true, unit: "m²", wrong: [[4 * PI * d * d, "In $O = 4 \\cdot \\pi \\cdot r^2$ steht der Radius."], [PI * r * r, "Die Kugeloberfläche ist $4 \\cdot \\pi \\cdot r^2$."]] })),
        T("Farbe ≈ ", rg(paint, 1, { pi: true, unit: "ℓ", alts: [(roundTo(O, 1) * coats) / e], wrong: [[(O * e) / coats, "Teile die Fläche durch die Reichweite eines Liters."], ...(coats === 2 ? [[O / e, "Es wird zweimal gestrichen."] as [number, string]] : [])] }))],
        `Der Durchmesser ist ${fu(d, "m")}, ein Liter reicht für ${e} m². Welchen Radius setzt du in 4 · π · r² ein?`,
        `r = ${fu(r, "m")}; O ≈ ${fr(O, 1)} m²; ${coats === 2 ? `2 · ${fr(O, 1)} m² : ${e} m²/ℓ` : `${fr(O, 1)} m² : ${e} m²/ℓ`} ≈ ${fr(paint, 1)} ℓ`,
        [W("Radius", "Angegeben ist der Durchmesser. In die Formel gehört der Radius, die Hälfte.", [`r = ${fu(d, "m")} : 2 = ${fu(r, "m")}`]),
          W("Oberfläche", "Gestrichen wird die ganze Außenfläche der Kugel.", [`O = 4 · π · ${pq(r, "m")}²`, `O ≈ ${fr(O, 1)} m²`]),
          ...(coats === 2 ? [W("Zweimal streichen", "Die Fläche wird zweimal gestrichen, also ist die Fläche, die Farbe braucht, doppelt so groß.", [`2 · ${fr(O, 1)} m² = ${fr(2 * roundTo(O, 1), 1)} m²`])] : []),
          W("Farbmenge", `1 Liter reicht für ${e} m². Wie oft passen ${e} m² in die Fläche? Teilen.`, [`${coats === 2 ? `2 · ${fr(O, 1)} m²` : `${fr(O, 1)} m²`} : ${e} m²/ℓ ≈ ${fr(paint, 1)} ℓ`])])],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, ["einer Sternwarte", "eines Planetariums", "eines Pavillons", "eines Kuppelzelts", "eines Gewächshauses", "eines Aussichtsturms", "einer Kapelle"]);
    const r = d1(rng, 2, 12), over = pick(rng, [5, 6, 8, 10, 12]);
    const M = 2 * PI * r * r, need = M * (1 + over / 100);
    return {
      context: "kuppel: " + ctx,
      steps: [sr(`Quadriere r = ${fu(r, "m")}: r² ≈ ${fr(r * r, 1)} m². Die Wölbung ist 2 · π · r².`, `Wie viel Material wird gebraucht? ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`Die Kuppel ${ctx} ist eine Halbkugel mit dem Radius ${fu(r, "m")}. Beim Decken überlappen sich die Bahnen; man rechnet ${over} % dazu.`), solidFig([hemiItem(3.2, { r: fu(r, "m") }, ["r"])]),
        T("Kuppelfläche ≈ ", rg(M, 1, { pi: true, unit: "m²", wrong: [[4 * PI * r * r, "Die Kuppel ist eine Halbkugel: die Hälfte der Kugeloberfläche."], [3 * PI * r * r, "Der Boden wird nicht gedeckt."]] })),
        T("mit Überlappung ≈ ", rg(need, 1, { pi: true, unit: "m²", alts: [roundTo(M, 1) * (1 + over / 100)], wrong: [[M * (over / 100), "Das sind nur die zusätzlichen Prozent. Gesucht ist alles zusammen."], [M + over, `${over} % sind nicht ${over} m².`]] }))],
        `Die Kuppel hat r = ${fu(r, "m")}, ${over} % kommen für Überlappung dazu. Welche Fläche der Halbkugel deckst du zuerst?`,
        `2 · π · ${pq(r, "m")}² ≈ ${fr(M, 1)} m²; ${fr(M, 1)} m² · ${f(1 + over / 100)} ≈ ${fr(need, 1)} m²`,
        [W("Kuppelfläche", "Die Kuppel ist eine Halbkugel. Gedeckt wird nur die Wölbung, der Boden nicht: die halbe Kugeloberfläche.", ["M = ½ · 4 · π · r² = 2 · π · r²", `M = 2 · π · ${pq(r, "m")}² ≈ ${fr(M, 1)} m²`]),
          W("Prozentfaktor", `${over} % kommen dazu. Das sind 100 % + ${over} % = ${100 + over} %, als Faktor ${f(1 + over / 100)}.`, [`${100 + over} % = ${f(1 + over / 100)}`]),
          W("Material", "Die Kuppelfläche mit dem Faktor malnehmen (ungerundete Fläche im Taschenrechner lassen).", [`${fr(M, 1)} m² · ${f(1 + over / 100)} ≈ ${fr(need, 1)} m²`])])],
    };
  }
  const mat = pick(rng, [{ n: "Kupferblech", rho: 8900 }, { n: "Zinkblech", rho: 7140 }, { n: "Aluminiumblech", rho: 2700 }, { n: "Stahlblech", rho: 7850 }, { n: "Bleiblech", rho: 11340 }]);
  const ctx = pick(rng, ["Kirchenkuppel", "Kuppel eines Observatoriums", "Kuppel eines Museums", "Kuppel eines Bahnhofs", "Kuppel eines Rathauses"]);
  const r = d1(rng, 2, 9), t = pick(rng, [0.6, 0.7, 0.8, 1, 1.2, 1.5, 2]);
  const A = 2 * PI * r * r, V = A * (t / 1000), mass = V * mat.rho;
  return {
    context: "blechdach: " + ctx,
    steps: [sr(`Rechne die Dicke ${fu(t, "mm")} in dm um: ${f(t / 100)} dm. Dann A = 2 · π · r².`, `Wie schwer ist das Blech? ${CALC} ${CARRY}`, [T(`Die ${ctx} (Halbkugel, Radius ${fu(r, "m")}) wird mit ${mat.n} gedeckt. Das Blech ist ${fu(t, "mm")} dick; die Dichte ist ${f(mat.rho)} kg/m³.`),
      // Kuppel und vergrößerter Blechrand nebeneinander (Bildreihe, am Handy untereinander, damit die Maße lesbar bleiben): die Kuppel bleibt so mittelgroß
      keyless<Content>({ t: "figrow", cols: 2, phoneCols: 1, items: [
        { content: { t: "solid3d", parts: [{ shape: "hemisphere", r, labels: { r: fu(r, "m") } }] }, label: "Kuppel" },
        { content: blechDetail(fu(t, "mm")), label: "Querschnitt, Blechdicke stark übertrieben" }] }),
      T("Fläche ≈ ", rg(A, 1, { pi: true, unit: "m²", wrong: [[4 * PI * r * r, "Die Kuppel ist eine Halbkugel."]] })),
      T("Blechvolumen ≈ ", rg(V * 1000, 1, { pi: true, unit: "dm³", alts: [roundTo(A, 1) * t], wrong: [[A * t * 10, "1 m² = 100 dm² und 1 mm = 0,01 dm."], [A * t * 1000, "Die Dicke ist in mm angegeben: 1 mm = 0,01 dm."]] })),
      T("Masse ≈ ", rg(mass, 0, { pi: true, unit: "kg", alts: [roundTo(V * 1000, 1) * mat.rho / 1000, roundTo(A, 1) * (t / 1000) * mat.rho], wrong: [[(V * 1000) / (mat.rho / 1000), "Masse = Dichte · Volumen."]] }))],
      `Die Kuppel hat r = ${fu(r, "m")}, das Blech ist ${fu(t, "mm")} dick. Rechne die Dicke zuerst in dm um, was ergibt das?`,
      `A = 2 · π · ${pq(r, "m")}² ≈ ${fr(A, 1)} m² = ${fr(A * 100, 0)} dm²; V = ${fr(A * 100, 0)} dm² · ${f(t / 100)} dm ≈ ${fr(V * 1000, 1)} dm³; m = ${f(mat.rho / 1000)} kg/dm³ · ${fr(V * 1000, 1)} dm³ ≈ ${fr(mass, 0)} kg`,
      [W("Fläche", "Halbe Kugeloberfläche.", [`A ≈ ${fr(A, 1)} m² = ${fr(A * 100, 0)} dm²`]), W("Volumen", "Dicke in dm umrechnen.", [`${f(t)} mm = ${f(t / 100)} dm`, `V ≈ ${fr(V * 1000, 1)} dm³`]), W("Masse", "m = ρ · V", [`${f(mat.rho)} kg/m³ = ${f(mat.rho / 1000)} kg/dm³`, `m ≈ ${fr(mass, 0)} kg`])])],
  };
});

const sphereCompare = block("kugel-vergleich-koerper", (level, rng) => {
  const r = pick(rng, [randInt(rng, 2, 15), d1(rng, 1.5, 6.5), half(rng, 2, 12)]);
  const RD = 2.6;
  const items: FigureItem[] = [cylItem(RD, 2 * RD, { r: fu(r, "cm"), h: level === 3 ? "h" : fu(2 * r, "cm") }, ["r"]), at(sphereItem(RD), [0, -RD])];
  if (level === 2) items.push(coneItem(RD, 2 * RD, {}, []));
  const fig = solidFig(level === 3 ? [cylItem(RD, 1.333 * RD, { r: fu(r, "cm"), h: "h" }, ["r"]), at(sphereItem(RD, { r: fu(r, "cm") }, ["r"]), [2 * RD + 3, -RD])] : items, 3);
  const Vz = PI * r * r * 2 * r, Vk = (4 / 3) * PI * r ** 3, Vc = Vz / 3;
  if (level === 1) {
    return {
      steps: [sr(`Der Zylinder ist so hoch wie der Kugeldurchmesser: h = 2 · ${fu(r, "cm")} = ${fu(2 * r, "cm")}. Rechne dann r² = ${fu(r * r, "cm²")}.`, `Berechne die Volumen. ${CALC} Runde auf Zehntel.`, [T(`Eine Kugel mit dem Radius ${fu(r, "cm")} passt genau in einen Zylinder (gleicher Radius, Höhe = Durchmesser).`), fig,
        T("Zylinder: V ≈ ", rg(Vz, 1, { pi: true, unit: "cm³", wrong: [[PI * r * r * r, "Die Höhe des Zylinders ist der Durchmesser 2r."]] })),
        T("Kugel: V ≈ ", rg(Vk, 1, { pi: true, unit: "cm³", wrong: [[PI * r ** 3, "Der Faktor ⁴⁄₃ fehlt."]] }))],
        `Kugel und Zylinder haben r = ${fu(r, "cm")}. Wie hoch ist der Zylinder, wenn die Kugel genau hineinpasst?`,
        `Zylinder: π · ${pq(r, "cm")}² · ${fu(2 * r, "cm")} ≈ ${fr(Vz, 1)} cm³; Kugel: ⁴⁄₃ · π · ${pq(r, "cm")}³ ≈ ${fr(Vk, 1)} cm³`,
        [W("Zylinderhöhe", "Die Kugel passt genau hinein. Sie berührt Boden und Deckel, deshalb ist der Zylinder so hoch wie die Kugel breit: Durchmesser = 2 · r.", [`h = 2 · ${fu(r, "cm")} = ${fu(2 * r, "cm")}`]),
          W("Zylinder", "Grundfläche (Kreis) mal Höhe.", [`V = π · ${pq(r, "cm")}² · ${fu(2 * r, "cm")}`, `V ≈ ${fr(Vz, 1)} cm³`]),
          W("Kugel", "Kugelformel mit demselben Radius.", [`V = ⁴⁄₃ · π · ${pq(r, "cm")}³`, `V ≈ ${fr(Vk, 1)} cm³`])]),
        sr(`Die Höhe ist 2 · ${fu(r, "cm")} = ${fu(2 * r, "cm")}. Setze in den Mantel ein: 2 · π · ${fu(r, "cm")} · ${fu(2 * r, "cm")}.`, `Vergleiche die Kugeloberfläche mit dem Mantel des Zylinders. ${CALC} Runde auf Zehntel.`, [fig,
          T("Kugeloberfläche ≈ ", rg(4 * PI * r * r, 1, { pi: true, unit: "cm²", wrong: [[PI * r * r, "Die Kugeloberfläche ist $4 \\cdot \\pi \\cdot r^2$."]] })),
          T("Zylindermantel ≈ ", rg(4 * PI * r * r, 1, { pi: true, unit: "cm²", wrong: [[2 * PI * r * r, "Die Höhe des Zylinders ist 2r: $M = 2 \\cdot \\pi \\cdot r \\cdot 2r$."], [6 * PI * r * r, "Nur der Mantel – ohne Boden und Deckel."]] })),
],
          `Die Kugel hat r = ${fu(r, "cm")}. Welche Höhe setzt du in den Zylindermantel 2 · π · r · h ein?`,
          `Kugel: 4 · π · ${pq(r, "cm")}² ≈ ${fr(4 * PI * r * r, 1)} cm²; Mantel: 2 · π · ${fu(r, "cm")} · ${fu(2 * r, "cm")} = 4 · π · ${pq(r, "cm")}² – genau gleich groß.`,
          [W("Kugeloberfläche", "Vier Kreise mit Radius r.", [`O = 4 · π · ${pq(r, "cm")}²`, `O ≈ ${fr(4 * PI * r * r, 1)} cm²`]),
            W("Zylindermantel", "Der Mantel ist ein Rechteck: Umfang mal Höhe. Die Höhe ist 2 · r. Boden und Deckel gehören nicht dazu.", [`M = 2 · π · ${fu(r, "cm")} · ${fu(2 * r, "cm")}`, `M ≈ ${fr(4 * PI * r * r, 1)} cm²`]),
            W("Vergleich", "Beide Flächen sind genau gleich groß. Das zeigt auch die Rechnung mit Buchstaben: 2 · π · r · 2r = 4 · π · r².", [`${fr(4 * PI * r * r, 1)} cm² = ${fr(4 * PI * r * r, 1)} cm²`])])],
    };
  }
  if (level === 2) {
    return {
      steps: [
        sr(`Zylinder und Kegel sind so hoch wie der Kugeldurchmesser: h = 2 · ${fu(r, "cm")} = ${fu(2 * r, "cm")}. Rechne r² = ${fu(r * r, "cm²")}.`, `Berechne die drei Volumen. ${CALC} Runde auf Zehntel.`, [T(`Zylinder, Kugel und Kegel haben den Radius ${fu(r, "cm")}; Zylinder und Kegel sind so hoch wie die Kugel (${fu(2 * r, "cm")}).`), fig,
          T("Zylinder ≈ ", rg(Vz, 1, { pi: true, unit: "cm³" })), T("Kugel ≈ ", rg(Vk, 1, { pi: true, unit: "cm³" })), T("Kegel ≈ ", rg(Vc, 1, { pi: true, unit: "cm³", wrong: [[Vz, "Beim Kegel fehlt der Faktor ⅓."]] }))],
          `Alle drei Körper haben r = ${fu(r, "cm")}. Welche Höhe haben Zylinder und Kegel?`, `${fr(Vz, 1)} cm³, ${fr(Vk, 1)} cm³, ${fr(Vc, 1)} cm³`,
          [W("Höhe", "Zylinder und Kegel sind so hoch wie die Kugel, also h = 2 · r.", [`h = 2 · ${fu(r, "cm")} = ${fu(2 * r, "cm")}`]),
            W("Zylinder", "Grundfläche mal Höhe.", [`V = π · ${pq(r, "cm")}² · ${fu(2 * r, "cm")} ≈ ${fr(Vz, 1)} cm³`]),
            W("Kugel", "Kugelformel.", [`V = ⁴⁄₃ · π · ${pq(r, "cm")}³ ≈ ${fr(Vk, 1)} cm³`]),
            W("Kegel", "Ein Drittel des Zylinders mit gleicher Grundfläche und Höhe.", [`V = ⅓ · π · ${pq(r, "cm")}² · ${fu(2 * r, "cm")} ≈ ${fr(Vc, 1)} cm³`])]),
        (() => {
          const order = shuffle(rng, [{ n: "Zylinder", v: 3 }, { n: "Kugel", v: 2 }, { n: "Kegel", v: 1 }]);
          const parts: Inline[] = [order.map((o) => o.n).join(" : ") + " = "];
          order.forEach((o, i) => { if (i) parts.push(" : "); parts.push(ex(o.v, { wrong: [[2 * o.v, "Kürze das Verhältnis vollständig."], [4 * o.v, "Kürze das Verhältnis vollständig."]] })); });
          return sr(`Mit der Höhe gleich dem doppelten Radius enthält jedes Volumen denselben Faktor π · r³. Klammere ihn aus, dann bleiben kleine ganze Zahlen.`, "In welchem Verhältnis stehen die Volumen? Gib kleinste ganze Zahlen an.", [T(...parts)],
            `Beginne mit ${order[0].n}: Wie groß ist ${order[0].n === "Kugel" ? "ihr Volumen mit r?" : "das Volumen mit h = 2 · r?"}`, `$2\\pi r^3 : \\frac{4}{3}\\pi r^3 : \\frac{2}{3}\\pi r^3 = 3 : 2 : 1$, hier in der Reihenfolge ${order.map((o) => o.n).join(" : ")} = ${order.map((o) => o.v).join(" : ")}`,
            [W("Volumen mit r", "Mit h = 2 · r lassen sich alle drei Volumen durch r³ und π ausdrücken.", ["Zylinder: π · r² · 2r = 2 · π · r³", "Kugel: ⁴⁄₃ · π · r³", "Kegel: ⅓ · π · r² · 2r = ⅔ · π · r³"]),
              W("Gemeinsamer Faktor", "In allen drei steht π · r³. Es bleibt das Verhältnis der Zahlen davor.", ["2 : ⁴⁄₃ : ⅔"]),
              W("Ganze Zahlen", "Mal 3, damit die Brüche verschwinden: 6 : 4 : 2. Dann durch 2 kürzen.", ["6 : 4 : 2 = 3 : 2 : 1"]),
              W("Zuordnen", "Der Zylinder ist 3, die Kugel 2, der Kegel 1. Die Zahlen in der Reihenfolge deiner Aufgabe:", [`${order.map((o) => o.n).join(" : ")} = ${order.map((o) => o.v).join(" : ")}`])]);
        })(),
      ],
    };
  }
  const h = (4 / 3) * r;
  const hm = m`h = \frac{${num(4, { decimal: true })}}{${num(3, { decimal: true })}} \cdot r`;
  hm.groups = [{ kind: "frac", num: 0, den: 1, value: [4, 3], reduce: "error" }];
  return {
    steps: [sr(`Teile beide Seiten durch $\\pi \\cdot r^2$. Links bleibt nur noch h, schreibe die neue Gleichung auf.`, `Der Zylinder hat denselben Radius und dasselbe Volumen wie die Kugel. Wie hoch ist er? ${CALC} Runde auf Zehntel.`, [T(`Kugel und Zylinder haben den Radius ${fu(r, "cm")}.`), fig,
      hm, T("h ≈ ", rg(h, 1, { unit: "cm", wrong: [[2 * r, "Dann hätte der Zylinder mehr Volumen als die Kugel."], [(3 / 4) * r, "Stelle $\\pi \\cdot r^2 \\cdot h = \\frac{4}{3} \\cdot \\pi \\cdot r^3$ nach h um."]] }))],
      `Kugel und Zylinder haben r = ${fu(r, "cm")}. Setze beide Volumen gleich, was kürzt sich auf beiden Seiten?`,
      `h = ⁴⁄₃ · r = ⁴⁄₃ · ${f(r)} cm ≈ ${fr(h, 1)} cm`,
      [W("Gleichsetzen", "Zylinder = Kugel.", ["$\\pi \\cdot r^2 \\cdot h = \\frac{4}{3} \\cdot \\pi \\cdot r^3$"]), W("Umstellen", "Durch $\\pi \\cdot r^2$ teilen.", [`h = ⁴⁄₃ · r ≈ ${fr(h, 1)} cm`])])],
  };
});

// ===========================================================================
// 5.9 Zusammengesetzte Körper

type Part = "cyl" | "cone" | "hemiTop" | "hemiBottom";
/** senkrecht gestapelter Rotationskörper (gleiche Achse): Teile von unten nach oben mit Zeichenmaßen */
function stack(parts: { kind: Part; r: number; h: number; labels?: { r?: string; h?: string; s?: string }; show?: ("h" | "r" | "s")[] }[]): FigureItem[] {
  const items: FigureItem[] = [];
  let y = 0;
  parts.forEach((p, i) => {
    const next = parts[i + 1];
    if (p.kind === "cyl") {
      const narrower = !!next && next.r < p.r - 1e-9;
      items.push(at(cylItem(p.r, p.h, p.labels ?? {}, p.show ?? [], !!next), [0, y]));
      if (narrower) {
        // hintere Hälfte des Deckkreises: nur hinter dem schmaleren Teil verdeckt, außen daneben sichtbar
        const ry = p.r * 0.35, cy = y - p.h, phi = (Math.acos(next.r / p.r) * 180) / PI;
        for (const [t0, t1] of [[180, 180 + phi], [360 - phi, 360]]) {
          const pts = Array.from({ length: 9 }, (_, k) => { const t = ((t0 + ((t1 - t0) * k) / 8) * PI) / 180; return [clean(p.r * Math.cos(t)), clean(cy + ry * Math.sin(t))] as Pt; });
          for (let k = 0; k < 8; k++) items.push({ k: "segment", from: pts[k], to: pts[k + 1] });
        }
      }
      y -= p.h;
    }
    if (p.kind === "cone") { items.push(at(coneItem(p.r, p.h, p.labels ?? {}, p.show ?? []), [0, y])); y -= p.h; }
    if (p.kind === "hemiTop") { items.push(at(hemiItem(p.r, p.labels ?? {}, p.show ?? []), [0, y])); y -= p.r; }
    if (p.kind === "hemiBottom") {
      // Kuppel nach unten als Bogen: den Rand (vorn sichtbar, hinten verdeckt) zeichnet das Teil darüber
      items.push({ k: "arc", center: [0, y], r: clean(p.r), from: 180, to: 360 });
      // Radius außen links an der Kuppel beschriften (die Radiuslinie läge im Rand des Teils darüber)
      if (p.labels?.r) items.push(textLeft([clean(-p.r * 0.9 - 0.3), clean(y + p.r * 0.55)], `r = ${p.labels.r}`));
    }
  });
  return items;
}

/** Kegel mit Spitze nach unten unter einem anderen Körper: nur die Mantellinien (den Rand zeichnet der obere Teil) */
function coneBelow(r: number, h: number): FigureItem[] {
  const ry = r * 0.35, p = h / ry;
  const tx = r * Math.sqrt(Math.max(0, 1 - 1 / (p * p))), ty = ry / p;
  return [{ k: "segment", from: [clean(-tx), clean(ty)], to: [0, clean(h)] }, { k: "segment", from: [clean(tx), clean(ty)], to: [0, clean(h)] }];
}

/** Würfel/Quader mit aufgesetzter Pyramide (konvex): a Breite, b Tiefe, c Höhe, hp Pyramidenhöhe */
function housePyramid(a: number, b: number, c: number, hp: number) {
  // Schrägbild entartet (Seitenkante der Pyramide in einer Flucht mit einer Würfelkante, z. B. hp ≈ a/2):
  // Pyramidenhöhe nur in der Zeichnung strecken/stauchen – so wenig wie möglich (Figuren-Prüfung wie im Selbsttest)
  const variants = [1, 1.1, 1 / 1.1, 1.2, 1 / 1.2, 1.3, 1 / 1.3, 1.45, 1 / 1.45].map((f) => houseRaw(a, b, c, hp * f));
  return variants.find((v) => !figureLint(solidFig(v.items)).some((issue) => issue.startsWith("Schrägbild"))) ?? variants[0];
}

function houseRaw(a: number, b: number, c: number, hp: number) {
  const v: V3[] = [[0, 0, 0], [a, 0, 0], [a, 0, b], [0, 0, b], [0, c, 0], [a, c, 0], [a, c, b], [0, c, b], [a / 2, c + hp, b / 2]];
  const faces = [[0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 8], [5, 6, 8], [6, 7, 8], [7, 4, 8]];
  return convexSolid(v, faces);
}

/** Quader (liegend: Breite a, Höhe c, Tiefe t) mit durchgehender Zylinderbohrung von vorn nach hinten */
function boredBlock(a: number, c: number, t: number, rb: number, cx = a / 2, cy = c / 2): { items: FigureItem[]; P: (v: V3) => Pt } {
  const s = prismSolid([[0, 0], [a, 0], [a, c], [0, c]], t, true);
  const front = s.P([cx, cy, 0]), back = s.P([cx, cy, t]);
  const d = rb / Math.SQRT2;
  const items: FigureItem[] = [...s.items,
    { k: "circle", center: front, r: clean(rb) },
    { k: "circle", center: back, r: clean(rb), dashed: true },
    { k: "segment", from: s.P([cx - d, cy + d, 0]), to: s.P([cx - d, cy + d, t]), dashed: true },
    { k: "segment", from: s.P([cx + d, cy - d, 0]), to: s.P([cx + d, cy - d, t]), dashed: true },
  ];
  return { items, P: s.P };
}

/** Quader mit halbzylindrischer Rinne oben (von vorn nach hinten), optional mit Bohrung darunter */
function groovedBlock(a: number, c: number, t: number, rg0: number, bore?: { r: number; cy: number }): { items: FigureItem[]; P: (v: V3) => Pt } {
  const cxy: Pt = [a / 2, c];
  const arc = arcPts(cxy, rg0, 0, -180, 16);
  const base: Pt[] = [[0, 0], [a, 0], [a, c], ...arc, [0, c]];
  const sil = 3 + silhouetteIndex(arc, cxy, -45);
  const s = roundPrism(base, t, [0, 1, 2, 3, 3 + arc.length - 1, 3 + arc.length, sil]);
  const items = [...s.items];
  if (bore) {
    const d = bore.r / Math.SQRT2, cx = a / 2;
    items.push({ k: "circle", center: s.P([cx, bore.cy, 0]), r: clean(bore.r) }, { k: "circle", center: s.P([cx, bore.cy, t]), r: clean(bore.r), dashed: true },
      { k: "segment", from: s.P([cx - d, bore.cy + d, 0]), to: s.P([cx - d, bore.cy + d, t]), dashed: true },
      { k: "segment", from: s.P([cx + d, bore.cy - d, 0]), to: s.P([cx + d, bore.cy - d, t]), dashed: true });
  }
  return { items, P: s.P };
}

/** Quader mit liegendem Halbzylinder obendrauf (Tank): Breite b, Quaderhöhe hq, Länge l nach hinten */
function tankShape(b: number, hq: number, l: number): { items: FigureItem[]; P: (v: V3) => Pt } {
  const cxy: Pt = [b / 2, hq];
  const arc = arcPts(cxy, b / 2, 0, 180, 16).slice(1, -1);
  const base: Pt[] = [[0, 0], [b, 0], [b, hq], ...arc, [0, hq]];
  const sil = 3 + silhouetteIndex(arc, cxy, 135);
  const s = roundPrism(base, l, [0, 1, 2, 3 + arc.length, sil]);
  return { items: [...s.items, { k: "segment", from: s.P([0, hq, 0]), to: s.P([b, hq, 0]), color: "muted", dashed: true }], P: s.P };
}

const PARTS = ["Zylinder", "Kegel", "Halbkugel", "Kugel", "Quader", "Würfel", "Pyramide", "Prisma mit dreieckiger Grundfläche", "Halbzylinder"];

const PART_WHY: Record<string, string> = {
  Zylinder: "Gerade Seitenwände und oben und unten je ein gleich großer Kreis: ein Zylinder.",
  Kegel: "Eine runde Grundfläche, von der die Seite spitz zu einem Punkt zuläuft: ein Kegel.",
  Halbkugel: "Rundlich gewölbt, auf der flachen Seite ein Kreis: eine halbe Kugel.",
  Kugel: "Rundum gleich gewölbt, ohne ebene Fläche: eine Kugel.",
  Quader: "Lauter Rechtecke, die Kanten sind verschieden lang: ein Quader.",
  "Würfel": "Lauter gleich große Quadrate, alle Kanten gleich lang: ein Würfel.",
  Pyramide: "Eine eckige Grundfläche, von der die Seiten spitz zu einem Punkt zulaufen: eine Pyramide.",
  "Prisma mit dreieckiger Grundfläche": "Zwei gleiche Dreiecke vorn und hinten, dazwischen Rechtecke: ein Prisma (hier das Dach).",
  Halbzylinder: "Der Zylinder ist längs durchgeschnitten: halbrund und von vorn nach hinten gleich: ein Halbzylinder.",
};

const compDecompose = block("koerperzus-zerlegen", (level, rng) => {
  const k = 0.9 + rng() * 0.5;
  let items: FigureItem[] = [];
  let correct: string[] = [];
  const what = pick(rng, ["Ein Werkstück aus Holz", "Ein Modell aus Pappe", "Ein Bauteil aus Kunststoff", "Ein Spielzeug", "Ein Werkstück aus Metall", "Ein Körper aus Knete"]);
  const r = 2 * k;
  if (level === 1) {
    const kind = pick(rng, ["cylCone", "cylHemi", "cubePyr", "house", "iceCream"]);
    if (kind === "cylCone") { items = stack([{ kind: "cyl", r, h: (3 + rng() * 3) * k }, { kind: "cone", r, h: (2 + rng() * 3) * k }]); correct = ["Zylinder", "Kegel"]; }
    if (kind === "cylHemi") { items = stack([{ kind: "cyl", r, h: (3 + rng() * 3) * k }, { kind: "hemiTop", r, h: r }]); correct = ["Zylinder", "Halbkugel"]; }
    if (kind === "cubePyr") { const a = 4 * k; items = housePyramid(a, a, a, (2 + rng() * 3) * k).items; correct = ["Würfel", "Pyramide"]; }
    if (kind === "house") {
      const w = 5 * k, roof = (1.5 + rng() * 1.5) * k, depth = (4 + rng() * 3) * k;
      // Dachschräge unter 45° fällt im Schrägbild mit den Tiefenkanten zusammen: Dachhöhe (ohne Maße) dann etwas ändern
      const houses = [1, 0.8, 1.25, 0.65, 1.45].map((f) => prismSolid(houseBase(w, 3.5 * k, roof * f), depth, true).items);
      items = houses.find((its) => !figureLint(solidFig(its)).some((issue) => issue.startsWith("Schrägbild"))) ?? houses[0];
      correct = ["Quader", "Prisma mit dreieckiger Grundfläche"];
    }
    if (kind === "iceCream") { items = [...coneBelow(r, (4 + rng() * 2) * k), hemiItem(r)]; correct = ["Kegel", "Halbkugel"]; }
  } else if (level === 2) {
    const kind = pick(rng, ["rocket", "tower", "silo", "capsule"]);
    const hz = (2.5 + rng() * 2.5) * k, hk = (2 + rng() * 2.5) * k;
    if (kind === "rocket") { items = stack([{ kind: "hemiBottom", r, h: r }, { kind: "cyl", r, h: hz }, { kind: "cone", r, h: hk }]); correct = ["Halbkugel", "Zylinder", "Kegel"]; }
    if (kind === "tower") { items = stack([{ kind: "cyl", r: r * 1.4, h: hz * 0.7 }, { kind: "cyl", r, h: hz }, { kind: "cone", r, h: hk }]); correct = ["Zylinder", "Kegel"]; }
    if (kind === "silo") { items = stack([{ kind: "cyl", r: r * 1.4, h: hz * 0.7 }, { kind: "cyl", r, h: hz }, { kind: "hemiTop", r, h: r }]); correct = ["Zylinder", "Halbkugel"]; }
    if (kind === "capsule") { items = stack([{ kind: "hemiBottom", r, h: r }, { kind: "cyl", r, h: hz }, { kind: "hemiTop", r, h: r }]); correct = ["Halbkugel", "Zylinder"]; }
  } else {
    const kind = pick(rng, ["bore", "cubeBore", "groove", "hemiHollow"]);
    if (kind === "bore") { items = boredBlock(6 * k, 4 * k, 4 * k, 1.1 * k).items; correct = ["Quader", "Zylinder"]; }
    if (kind === "cubeBore") { items = boredBlock(5 * k, 5 * k, 5 * k, 1.2 * k).items; correct = ["Würfel", "Zylinder"]; }
    if (kind === "groove") { items = groovedBlock(5 * k, 4 * k, 5 * k, 1.4 * k).items; correct = ["Quader", "Halbzylinder"]; }
    if (kind === "hemiHollow") {
      const a = 6 * k;
      items = [{ k: "cuboid", at: [0, 0], a, b: a, c: a }];
      const top: Pt = [a / 2 + a / 4, -a - a / 4];
      const rr = a / 4;
      const circle: Pt[] = Array.from({ length: 36 }, (_, i) => { const th = (i * 10 * PI) / 180; return [clean(top[0] + rr * Math.cos(th) + (rr * Math.sin(th)) / 2), clean(top[1] - (rr * Math.sin(th)) / 2)] as Pt; });
      items.push({ k: "polygon", points: circle });
      items.push({ k: "arc", center: top, r: clean(rr * 0.95), from: 180, to: 360, dashed: true });
      correct = ["Würfel", "Halbkugel"];
    }
  }
  const fig = solidFig(items, 1.6);
  // ein Würfel ist auch ein Quader: bei Würfeln „Quader“ nicht anbieten
  const others = PARTS.filter((p) => !correct.includes(p) && !(p === "Quader" && correct.includes("Würfel")));
  const shown = shuffle(rng, [...correct, ...sample(rng, others, 6 - correct.length)]);
  const msg = (p: string) =>
    p === "Kugel" && correct.includes("Halbkugel") ? "Es ist nur eine halbe Kugel."
      : p === "Zylinder" && correct.includes("Halbzylinder") ? "Herausgeschnitten ist nur ein halber Zylinder."
        : p === "Würfel" && correct.includes("Quader") ? "Die Kanten sind nicht alle gleich lang – das ist ein Quader."
            : "Diesen Körper findest du in der Zeichnung nicht.";
  const node = multiWith(rng, shown.map((p) => ({ option: p, correct: correct.includes(p), message: correct.includes(p) ? undefined : msg(p) })), true);
  return {
    context: "zerlegen: " + what,
    steps: [sr(level === 3 ? `Sieh dir die Aussparung an: Wie ist ihre Wand beschaffen, und welche Flächen begrenzen sie?` : `Welche Form haben die Seitenwände des untersten Teils, und wie sehen seine Flächen oben und unten aus?`, level === 3 ? "Aus welchem Körper ist der Restkörper entstanden, und welcher Körper wurde herausgeschnitten? Wähle beide." : "Aus welchen Grundkörpern besteht der Körper? Wähle alle Arten aus, die vorkommen.", [T(`${what}:`), fig, node],
      `${what}: ${level === 3 ? "Aus welcher Form wurde etwas herausgeschnitten, welche bildet das Loch?" : "Gehe von unten nach oben: Welche Form hat der unterste Teil?"}`,
      `Teilkörper: ${correct.join(" und ")}.`,
      level === 3
        ? [{ title: "Zeichnung ansehen", text: "Der Körper hat eine Aussparung (Bohrung, Rinne oder Mulde). Überlege: Wie sah der Körper vor dem Herausschneiden aus, und welche Form wurde herausgenommen?", show: [fig] },
          W("Ausgangskörper", `${PART_WHY[correct[0]]} Das ist der Körper, aus dem herausgeschnitten wurde.`, [`Ausgangskörper: ${correct[0]}`]),
          W("Herausgeschnitten", `${PART_WHY[correct[1]]} Diese Form fehlt jetzt im Körper.`, [`Herausgeschnitten: ${correct[1]}`])]
        : [{ title: "Von unten nach oben zerlegen", text: "Gehe die Zeichnung gedanklich von unten nach oben durch. Jede Stelle, an der sich die Form ändert, ist die Grenze zu einem neuen Teilkörper.", show: [fig] },
          ...correct.map((p, i) => W(`Teilkörper ${i + 1}: ${p}`, PART_WHY[p], [`Teilkörper ${i + 1} = ${p}`]))])],
  };
});

const compVolume = block("koerperzus-volumen", (level, rng) => {
  if (level === 1) {
    const a = randInt(rng, 3, 12), hp = randInt(rng, 2, Math.max(3, Math.round(1.5 * a)));
    const Vw = a ** 3, Vp = (a * a * hp) / 3;
    const eq = Number.isInteger(Vp) ? "=" : "≈";
    const k = scaleFor(Math.max(a * 1.5, a + hp), 7);
    const s = housePyramid(a * k, a * k, a * k, hp * k);
    const top = s.P([a * k / 2, a * k, a * k / 2]), apex = s.P([a * k / 2, a * k + hp * k, a * k / 2]);
    const items: FigureItem[] = [...s.items, { k: "segment", from: apex, to: top, color: "coral", dashed: true }, textLeft([apex[0] - 0.2, (apex[1] + top[1]) / 2], `h = ${fu(hp, "cm")}`),
      { k: "text", at: [s.P([a * k / 2, 0, 0])[0], s.P([0, 0, 0])[1] + 0.7], text: `a = ${fu(a, "cm")}` }];
    return {
      steps: [sr(`Rechne zuerst a · a = ${fu(a, "cm")} · ${fu(a, "cm")}. Damit bekommst du den Würfel (a³) und die Pyramide (⅓ · a² · h).`, `Berechne das Volumen des Körpers. ${CALC} Runde auf Zehntel.`, [T("Auf einem Würfel sitzt eine Pyramide mit derselben quadratischen Grundfläche."), solidFig(items, 3.6),
        T("Würfel: V = ", ex(Vw, { unit: "cm³", wrong: [[3 * a, "$a^3 = a \\cdot a \\cdot a$, nicht 3 · a."], [a * a, "Das ist nur die Grundfläche."]] })),
        T("Pyramide: V ≈ ", rg(Vp, 1, { unit: "cm³", wrong: [[a * a * hp, "Bei der Pyramide fehlt der Faktor ⅓."]] })),
        T("Gesamt: V ≈ ", rg(Vw + Vp, 1, { unit: "cm³", wrong: [[Vw + a * a * hp, "Bei der Pyramide fehlt der Faktor ⅓."], [Vw - Vp, "Die Pyramide sitzt obendrauf – addieren."]] }))],
        `Der Würfel hat a = ${fu(a, "cm")}, die Pyramide h = ${fu(hp, "cm")}. Welche zwei Volumen addierst du?`,
        `(${a} cm)³ = ${Vw} cm³; ⅓ · (${a} cm)² · ${hp} cm ${eq} ${eq === "=" ? f(Vp) : fr(Vp, 1)} cm³; zusammen ${eq} ${eq === "=" ? f(Vw + Vp) : fr(Vw + Vp, 1)} cm³`,
        [W("Würfel", "$a^3$", [`(${a} cm)³ = ${Vw} cm³`]), W("Pyramide", "$\\frac{1}{3} \\cdot G \\cdot h$", [`⅓ · ${a * a} cm² · ${hp} cm ${eq} ${eq === "=" ? f(Vp) : fr(Vp, 1)} cm³`]), { title: "Summe", text: "Addieren.", calc: [`${Vw} cm³ + ${eq === "=" ? f(Vp) : fr(Vp, 1)} cm³ ${eq} ${eq === "=" ? f(Vw + Vp) : fr(Vw + Vp, 1)} cm³`], show: [declutter(solidFig(items, 3.6))] }])],
    };
  }
  if (level === 2) {
    const c = pick(rng, [
      { n: "Eine Rakete aus Holz", r: [2, 4], hz: [8, 15], hk: [4, 8] }, { n: "Ein Schwimmer zum Angeln", r: [0.5, 1.2], hz: [2, 5], hk: [1.5, 4] },
      { n: "Eine Zeitkapsel", r: [4, 8], hz: [15, 30], hk: [5, 10] }, { n: "Ein Kreisel", r: [2, 3.5], hz: [1, 3], hk: [2, 4] },
      { n: "Eine Boje", r: [20, 40], hz: [20, 50], hk: [20, 40] }, { n: "Ein Senklot aus Messing", r: [1, 2], hz: [2, 4], hk: [2, 4] },
    ]);
    const small = c.r[1] <= 4;
    const pickV = (lo: number, hi: number) => (small ? d1(rng, lo, hi) : randInt(rng, lo, hi));
    const r = pickV(c.r[0], c.r[1]), hz = pickV(c.hz[0], c.hz[1]), hk = pickV(c.hk[0], c.hk[1]);
    const Vh = (2 / 3) * PI * r ** 3, Vz = PI * r * r * hz, Vk = (PI * r * r * hk) / 3, V = Vh + Vz + Vk;
    const k = scaleFor(r + hz + hk, 9);
    const items = stack([{ kind: "hemiBottom", r: r * k, h: r * k, labels: { r: fu(r, "cm") }, show: ["r"] }, { kind: "cyl", r: r * k, h: hz * k }, { kind: "cone", r: r * k, h: hk * k }]);
    items.push(...vDim(r * k + 1, -hz * k, 0, fu(hz, "cm"), 1), ...vDim(r * k + 1, -(hz + hk) * k, -hz * k, fu(hk, "cm"), 1));
    const ctx = c.n;
    return {
      context: "zus: " + ctx,
      steps: [sr(`Rechne zuerst r² = ${fu(r, "cm")} · ${fu(r, "cm")} = ${fu(r * r, "cm²")}. Dann Halbkugel, Zylinder und Kegel einzeln einsetzen.`, `Berechne die Teilvolumen und das Gesamtvolumen. ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`${ctx} besteht aus einer Halbkugel, einem Zylinder und einem Kegel (alle mit r = ${fu(r, "cm")}).`), solidFig(items, 3.4),
        T("Halbkugel ≈ ", rg(Vh, 1, { pi: true, unit: "cm³", wrong: [[(4 / 3) * PI * r ** 3, "Nur eine halbe Kugel."]] })),
        T("Zylinder ≈ ", rg(Vz, 1, { pi: true, unit: "cm³" })),
        T("Kegel ≈ ", rg(Vk, 1, { pi: true, unit: "cm³", wrong: [[PI * r * r * hk, "Beim Kegel fehlt der Faktor ⅓."]] })),
        T("Gesamt ≈ ", rg(V, 1, { pi: true, unit: "cm³", alts: [roundTo(Vh, 1) + roundTo(Vz, 1) + roundTo(Vk, 1)] }))],
        `${ctx} hat r = ${fu(r, "cm")}, Zylinderhöhe ${fu(hz, "cm")} und Kegelhöhe ${fu(hk, "cm")}. Welche drei Formeln brauchst du?`,
        `V = ⅔ · π · ${pq(r, "cm")}³ + π · ${pq(r, "cm")}² · ${fu(hz, "cm")} + ⅓ · π · ${pq(r, "cm")}² · ${fu(hk, "cm")} ≈ ${fr(V, 1)} cm³ (Teilwerte ≈ ${fr(Vh, 1)} cm³, ${fr(Vz, 1)} cm³, ${fr(Vk, 1)} cm³; ungerundet addiert)`,
        [W("Teile", "Halbkugel, Zylinder und Kegel mit demselben Radius r."), { title: "Summe", text: "Die drei Teilvolumen addieren.", show: [solidFig(items, 3.4)] }])],
    };
  }
  const ctx = pick(rng, ["Ein Getreidesilo", "Ein Wasserturm", "Ein Futtersilo", "Ein Turm mit Kegeldach", "Ein Streusalzsilo", "Ein Pelletsilo"]);
  const d = randInt(rng, 4, 10), hz = randInt(rng, 5, Math.max(6, Math.round(2.2 * d))), hk = randInt(rng, 2, Math.max(3, Math.round(0.8 * d)));
  const H = hz + hk, r = d / 2;
  const V = PI * r * r * hz + (PI * r * r * hk) / 3;
  const k = scaleFor(Math.max(d, H), 9);
  const items = stack([{ kind: "cyl", r: r * k, h: hz * k }, { kind: "cone", r: r * k, h: hk * k }]);
  items.push(...vDim(-r * k - 1.1, -H * k, 0, fu(H, "m"), -1), ...vDim(r * k + 1.1, -hz * k, 0, fu(hz, "m"), 1), ...hDim(0.35 * r * k + 1.4, -r * k, r * k, fu(d, "m")));
  return {
    context: "silo: " + ctx,
    steps: [sr(`Ziehe die Zylinderhöhe von der Gesamthöhe ab: ${fu(H, "m")} − ${fu(hz, "m")}. Der Radius ist die Hälfte des Durchmessers ${fu(d, "m")}.`, `Bestimme die fehlenden Maße aus der Zeichnung und berechne das Volumen. ${CALC} Runde auf Zehntel.`, [T(`${ctx} besteht aus einem Zylinder mit aufgesetztem Kegel.`), solidFig(items, 3.2, 2),
      T("Kegelhöhe = ", ex(hk, { unit: "m", wrong: [[H, "Das ist die Gesamthöhe. Zieh die Zylinderhöhe ab."], [H + hz, "Die Kegelhöhe ist der Unterschied der beiden Höhen."]] }), "   Radius = ", ex(r, { unit: "m", wrong: [[d, "Das ist der Durchmesser."]] })),
      T("Volumen ≈ ", rg(V, 1, { pi: true, unit: "m³", wrong: [[PI * r * r * H, "Das wäre ein Zylinder mit der ganzen Höhe. Oben sitzt ein Kegel."], [PI * d * d * hz + (PI * d * d * hk) / 3, "Rechne mit dem Radius, nicht mit dem Durchmesser."], [PI * r * r * hz + (PI * r * r * H) / 3, "Beim Kegel zählt nur seine eigene Höhe."]] }))],
      `${ctx} ist ${fu(H, "m")} hoch, der Zylinder ${fu(hz, "m")}. Wie bekommst du daraus die Kegelhöhe?`,
      `Kegelhöhe ${fu(H, "m")} − ${fu(hz, "m")} = ${fu(hk, "m")}, r = ${fu(r, "m")}; V = π · ${pq(r, "m")}² · ${fu(hz, "m")} + ⅓ · π · ${pq(r, "m")}² · ${fu(hk, "m")} ≈ ${fr(V, 1)} m³`,
      [W("Maße", "Aus der Zeichnung ablesen und rechnen.", [`h(Kegel) = ${fu(H, "m")} − ${fu(hz, "m")} = ${fu(hk, "m")}`, `r = ${fu(d, "m")} : 2 = ${fu(r, "m")}`]), W("Volumen", "Zylinder + Kegel", [`V = π · ${pq(r, "m")}² · ${fu(hz, "m")} + ⅓ · π · ${pq(r, "m")}² · ${fu(hk, "m")} ≈ ${fr(V, 1)} m³`])])],
  };
});

const compSurface = block("koerperzus-oberflaeche", (level, rng) => {
  if (level === 1) {
    const a = randInt(rng, 4, 20), r = randInt(rng, 1, Math.max(1, Math.floor(a / 4)));
    const U = pick(rng, ["cm", "cm", "dm", "mm", "m"]);
    const Ow = 6 * a * a, Oh = 3 * PI * r * r, G = PI * r * r, O = Ow + Oh - 2 * G;
    const k = scaleFor(a * 1.5, 7);
    const aD = a * k, rD = r * k;
    const topC: Pt = [aD / 2 + aD / 4, -aD - aD / 4];
    const items: FigureItem[] = [{ k: "cuboid", at: [0, 0], a: aD, b: aD, c: aD, labels: { a: fu(a, U) } }, at(hemiItem(rD, { r: fu(r, U) }, ["r"]), topC)];
    return {
      steps: [sr(`Rechne zuerst a² = ${fu(a, U)} · ${fu(a, U)} = ${fu(a * a, U + "²")}. Der Würfel hat 6 solche Flächen.`, `Berechne den Oberflächeninhalt. ${CALC} Runde auf Zehntel. ${CARRY}`, [T("Auf einem Würfel sitzt eine Halbkugel. Berechne erst die Oberflächen der Teile, dann ziehe die Berührungsflächen ab."), solidFig(items, 3),
        T("Würfel: O = ", ex(Ow, { unit: U + "²", wrong: [[4 * a * a, "Ein Würfel hat 6 Flächen."]] })),
        T("Halbkugel mit Grundkreis ≈ ", rg(Oh, 1, { pi: true, unit: U + "²", wrong: [[2 * PI * r * r, "Mit Grundkreis: $2 \\cdot \\pi \\cdot r^2 + \\pi \\cdot r^2$."]] })),
        T("Berührungskreis ≈ ", rg(G, 1, { pi: true, unit: U + "²" })),
        T("O = O(Würfel) + O(Halbkugel) − 2 · Kreis ≈ ", rg(O, 1, { unit: U + "²", alts: [Ow + roundTo(Oh, 1) - 2 * roundTo(G, 1)], wrong: [[Ow + Oh, "Die Berührungsfläche ist innen – beim Würfel und bei der Halbkugel ist sie weg."], [Ow + Oh - G, "Der Kreis fehlt zweimal: auf dem Würfel UND als Boden der Halbkugel."]] }))],
        `Der Würfel hat a = ${fu(a, U)}, die Halbkugel r = ${fu(r, U)}. Welche Kreisfläche liegt zwischen beiden innen?`,
        `O = 6a² + 3πr² − 2πr² = 6a² + πr² = ${fu(Ow, U + "²")} + π · ${pq(r, U)}² ≈ ${fr(O, 1)} ${U}²`,
        [{ title: "Teile", text: "Oberflächen einzeln.", calc: [`Würfel: 6 · ${pq(a, U)}² = ${Ow} ${U}²`, `Halbkugel: 3 · π · ${pq(r, U)}² ≈ ${fr(Oh, 1)} ${U}²`], show: [solidFig(items, 3)] }, W("Berührung", "Kreisfläche doppelt abziehen – mit ungerundeten Werten.", ["$O = 6a^2 + 3\\pi r^2 - 2\\pi r^2 = 6a^2 + \\pi r^2$", `O = ${fu(Ow, U + "²")} + π · ${pq(r, U)}² ≈ ${fr(O, 1)} ${U}²`])])],
    };
  }
  if (level === 2) {
    const r = randInt(rng, 2, 9), hz = randInt(rng, 3, 20), hk = randInt(rng, 3, 15);
    const s = Math.sqrt(r * r + hk * hk);
    const B = PI * r * r, Mz = 2 * PI * r * hz, Mk = PI * r * s, O = B + Mz + Mk;
    const k = scaleFor(Math.max(2 * r, hz + hk), 9);
    const items = stack([{ kind: "cyl", r: r * k, h: hz * k, labels: { r: fu(r, "cm") }, show: ["r"] }, { kind: "cone", r: r * k, h: hk * k }]);
    items.push(...vDim(r * k + 1, -hz * k, 0, fu(hz, "cm"), 1), ...vDim(r * k + 1, -(hz + hk) * k, -hz * k, fu(hk, "cm"), 1));
    return {
      steps: [sr(`r² = ${fu(r, "cm")} · ${fu(r, "cm")} = ${fu(r * r, "cm²")} und r · h = ${fu(r, "cm")} · ${fu(hz, "cm")} = ${fu(r * hz, "cm²")}.`, `Berechne den Oberflächeninhalt. ${CALC} Runde auf Zehntel. ${CARRY}`, [T("Auf einem Zylinder sitzt ein Kegel mit gleichem Radius."), solidFig(items, 3.2),
        T("Boden ≈ ", rg(B, 1, { pi: true, unit: "cm²" }), "   Zylindermantel ≈ ", rg(Mz, 1, { pi: true, unit: "cm²", wrong: [[PI * r * hz, "Der Zylindermantel ist $2 \\cdot \\pi \\cdot r \\cdot h$."]] })),
        T("Mantellinie s ≈ ", rg(s, 1, { unit: "cm" }), "   Kegelmantel ≈ ", rg(Mk, 1, { pi: true, unit: "cm²", alts: [PI * r * roundTo(s, 1)], wrong: [[PI * r * hk, "Im Kegelmantel steht s, nicht h."]] })),
        T("O ≈ ", rg(O, 1, { pi: true, unit: "cm²", alts: [roundTo(B, 1) + roundTo(Mz, 1) + roundTo(PI * r * roundTo(s, 1), 1)], wrong: [[O + 2 * B, "Deckel des Zylinders und Boden des Kegels liegen innen – nicht mitzählen."], [O + B, "Die Berührungsfläche liegt innen."]] }))],
        `Zylinderhöhe ${fu(hz, "cm")}, Kegelhöhe ${fu(hk, "cm")}, Radius r = ${fu(r, "cm")}. Welche Flächen sieht man von außen?`,
        `Boden ≈ ${fr(B, 1)} cm², Zylindermantel ≈ ${fr(Mz, 1)} cm², Kegelmantel ≈ ${fr(Mk, 1)} cm²; ungerundet addiert: O ≈ ${fr(O, 1)} cm²`,
        [{ title: "Außenflächen", text: "Boden, Zylindermantel, Kegelmantel.", calc: [`π · ${pq(r, "cm")}² ≈ ${fr(B, 1)} cm²`, `2 · π · ${fu(r, "cm")} · ${fu(hz, "cm")} ≈ ${fr(Mz, 1)} cm²`, `s ≈ ${fr(s, 1)} cm, π · ${fu(r, "cm")} · s ≈ ${fr(Mk, 1)} cm²`], show: [solidFig(items, 3.2)] }, W("Summe", "Addieren.", [`O ≈ ${fr(O, 1)} cm²`])])],
    };
  }
  const R = randInt(rng, 4, 10), r = R - randInt(rng, 1, Math.min(3, R - 2)), H1 = randInt(rng, 3, 12), H2 = randInt(rng, 3, 12);
  const topCone = rng() < 0.5;
  const hk = randInt(rng, 3, 10);
  const s = Math.sqrt(r * r + hk * hk);
  const bottom = PI * R * R, m1 = 2 * PI * R * H1, ring = PI * (R * R - r * r), m2 = 2 * PI * r * H2, topPart = topCone ? PI * r * s : 2 * PI * r * r;
  const O = bottom + m1 + ring + m2 + topPart;
  const k = scaleFor(Math.max(2 * R, H1 + H2 + (topCone ? hk : r)), 10);
  const items = stack([{ kind: "cyl", r: R * k, h: H1 * k, labels: { r: `R = ${fu(R, "cm")}` }, show: ["r"] }, { kind: "cyl", r: r * k, h: H2 * k }, topCone ? { kind: "cone", r: r * k, h: hk * k } : { kind: "hemiTop", r: r * k, h: r * k }]);
  items.push(...vDim(R * k + 1, -H1 * k, 0, fu(H1, "cm"), 1), ...vDim(R * k + 1, -(H1 + H2) * k, -H1 * k, fu(H2, "cm"), 1));
  if (topCone) items.push(...vDim(R * k + 1, -(H1 + H2 + hk) * k, -(H1 + H2) * k, fu(hk, "cm"), 1));
  items.push(textLeft([-r * k - 0.4, -(H1 + H2 / 2) * k], `r = ${fu(r, "cm")}`));
  return {
    steps: [sr(`R² = ${fu(R, "cm")} · ${fu(R, "cm")} = ${fu(R * R, "cm²")} und r² = ${fu(r, "cm")} · ${fu(r, "cm")} = ${fu(r * r, "cm²")}.`, `Berechne den Oberflächeninhalt. ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`Auf einem großen Zylinder sitzt ein schmalerer Zylinder, darauf ${topCone ? "ein Kegel" : "eine Halbkugel"}.`), solidFig(items, 4.2),
      T("sichtbarer Ring auf dem großen Zylinder ≈ ", rg(ring, 1, { pi: true, unit: "cm²", wrong: [[PI * (R - r) ** 2, "Der Ring ist großer Kreis minus kleiner Kreis: $\\pi \\cdot R^2 - \\pi \\cdot r^2$."], [PI * R * R, "Ein Teil des Deckels ist vom schmalen Zylinder bedeckt."]] })),
      T(topCone ? "Kegelmantel ≈ " : "Halbkugel (gewölbt) ≈ ", rg(topPart, 1, { pi: true, unit: "cm²", alts: topCone ? [PI * r * roundTo(s, 1)] : [], wrong: topCone ? [[PI * r * hk, "Im Kegelmantel steht s, nicht h."]] : [[4 * PI * r * r, "Nur die halbe Kugeloberfläche."], [3 * PI * r * r, "Die Grundfläche der Halbkugel liegt innen."]] })),
      T("O ≈ ", rg(O, 1, { pi: true, unit: "cm²", alts: [roundTo(bottom, 1) + roundTo(m1, 1) + roundTo(ring, 1) + roundTo(m2, 1) + roundTo(topPart, 1)], wrong: [[O + 4 * PI * r * r, "Du hast die vollen Oberflächen addiert. Die Berührungskreise liegen innen – außen bleibt vom Deckel nur der Ring."], [O - ring, "Der Ring auf dem großen Zylinder ist außen – er gehört dazu."]] }))],
      `Unten R = ${fu(R, "cm")}, oben r = ${fu(r, "cm")}. Welche Flächen liegen zwischen den Teilen innen?`,
      `Boden ≈ ${fr(bottom, 1)} cm², Mantel ≈ ${fr(m1, 1)} cm², Ring ≈ ${fr(ring, 1)} cm², Mantel ≈ ${fr(m2, 1)} cm², ${topCone ? "Kegelmantel" : "Halbkugel"} ≈ ${fr(topPart, 1)} cm²; ungerundet addiert: O ≈ ${fr(O, 1)} cm²`,
      [{ title: "Unten", text: "Boden und Mantel des großen Zylinders.", calc: [`π · ${pq(R, "cm")}² ≈ ${fr(bottom, 1)} cm²`, `2 · π · ${fu(R, "cm")} · ${fu(H1, "cm")} ≈ ${fr(m1, 1)} cm²`], show: [solidFig(items, 4.2)] }, W("Ring", "Deckel minus bedeckter Kreis.", [`π · (${pq(R, "cm")}² − ${pq(r, "cm")}²) ≈ ${fr(ring, 1)} cm²`]), W("Oben", "Mantel des schmalen Zylinders und die Spitze.", [`2 · π · ${fu(r, "cm")} · ${fu(H2, "cm")} ≈ ${fr(m2, 1)} cm²`, topCone ? `s = √(${pq(r, "cm")}² + ${pq(hk, "cm")}²) ≈ ${fr(s, 2)} cm; π · ${fu(r, "cm")} · s ≈ ${fr(topPart, 1)} cm²` : `2 · π · ${pq(r, "cm")}² ≈ ${fr(topPart, 1)} cm²`, `O ≈ ${fr(O, 1)} cm²`])])],
  };
});

const restVolume = block("restkoerper-volumen", (level, rng) => {
  if (level === 1) {
    const c = pick(rng, [
      { n: "Ein Abwasserrohr aus Beton", R: [15, 30], w: [3, 6], l: [100, 250] }, { n: "Ein Kupferrohr", R: [0.8, 1.5], w: [0.1, 0.2], l: [100, 300] },
      { n: "Ein Kunststoffrohr", R: [3, 8], w: [0.3, 0.8], l: [50, 200] }, { n: "Eine Papprolle", R: [2, 5], w: [0.2, 0.5], l: [20, 100] },
      { n: "Ein Stahlrohr", R: [2, 6], w: [0.3, 0.8], l: [100, 300] }, { n: "Ein Tonrohr für den Garten", R: [8, 15], w: [1, 2], l: [50, 100] },
    ]);
    const ctx = c.n;
    const R = c.R[1] <= 8 ? d1(rng, c.R[0], c.R[1]) : randInt(rng, c.R[0], c.R[1]);
    const w = d1(rng, c.w[0], c.w[1]), r = clean(R - w);
    const l = randInt(rng, c.l[0] / 10, c.l[1] / 10) * 10;
    const V = PI * (R * R - r * r) * l;
    const RD = 2.6, rD = (RD * r) / R;
    const circ = arcPts([0, 0], RD, 0, 360, 48).slice(0, -1);
    const s = roundPrism(circ, clean(Math.min(9, Math.max(2.5, (l / R) * RD * 0.2))), [silhouetteIndex(circ, [0, 0], 135), silhouetteIndex(circ, [0, 0], -45)]);
    const items: FigureItem[] = [...s.items, { k: "circle", center: s.P([0, 0, 0]), r: clean(rD) }];
    return {
      context: "rohr: " + ctx,
      steps: [sr(`Ziehe die Wanddicke vom Außenradius ab: ${fu(R, "cm")} − ${fu(w, "cm")}. Rechne dann R² = ${fu(R * R, "cm²")} und r² = ${fu(r * r, "cm²")}.`, `Wie viel Material steckt im Rohr? ${CALC} Runde auf Zehntel.`, [T(`${ctx} ist ${fu(l, "cm")} lang. Der Außenradius ist ${fu(R, "cm")}, die Wand ist ${fu(w, "cm")} dick.`), solidFig(items, 1.4),
        T("V ≈ ", rg(V, 1, { pi: true, unit: "cm³", wrong: [[PI * w * w * l, "Die Wanddicke ist kein Radius. Rechne großer Zylinder minus Hohlraum."], [PI * R * R * l, "Der Hohlraum muss abgezogen werden."], [PI * (R * R - (R - 2 * w) ** 2) * l, "Der Innenradius ist Außenradius minus eine Wanddicke."]] }))],
        `Außenradius ${fu(R, "cm")}, Wand ${fu(w, "cm")}, Länge ${fu(l, "cm")}. Welchen Radius hat der Hohlraum?`,
        `r = ${fu(R, "cm")} − ${fu(w, "cm")} = ${fu(r, "cm")}; V = π · (${pq(R, "cm")}² − ${pq(r, "cm")}²) · ${fu(l, "cm")} ≈ ${fr(V, 1)} cm³`,
        [W("Innenradius", "Außen minus Wand.", [`r = ${fu(R, "cm")} − ${fu(w, "cm")} = ${fu(r, "cm")}`]), { title: "Differenz", text: "Voller Zylinder minus Hohlraum.", calc: [`V = π · (${fu(R * R, "cm²")} − ${fu(r * r, "cm²")}) · ${fu(l, "cm")} ≈ ${fr(V, 1)} cm³`], show: [solidFig(items, 1.4)] }])],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 6, 20), c = randInt(rng, 4, 15), t = randInt(rng, 4, 20);
    const d = randInt(rng, 2, Math.min(a, c) - 2);
    const r = d / 2, V = a * c * t - PI * r * r * t;
    const k = scaleFor(Math.max(a, c, t * 0.7), 7);
    const b = boredBlock(a * k, c * k, t * k, r * k);
    const items: FigureItem[] = [...b.items, ...hDim(0.9, 0, a * k, fu(a, "cm")), ...vDim(-0.9, -c * k, 0, fu(c, "cm"), -1)];
    const back = b.P([a * k, 0, t * k]);
    items.push(textRight([back[0] - (t * k) / 4 + 0.2, back[1] + (t * k) / 4 + 0.1], fu(t, "cm")));
    return {
      steps: [sr(`Halbiere den Durchmesser ${fu(d, "cm")}: r = ${fu(r, "cm")}. Die Bohrung ist ein Zylinder mit r und der Länge ${fu(t, "cm")}.`, `Berechne das Volumen des Restkörpers. ${CALC} Runde auf Zehntel.`, [T(`Durch einen Quader geht von vorn nach hinten eine Bohrung mit dem Durchmesser ${fu(d, "cm")}.`), solidFig(items, 3.2),
        T("V ≈ ", rg(V, 1, { unit: "cm³", wrong: [[a * c * t - PI * d * d * t, "In $\\pi \\cdot r^2$ steht der Radius, nicht der Durchmesser."], [a * c * t, "Die Bohrung muss abgezogen werden."], [a * c * t - PI * r * r * c, "Die Bohrung ist so lang wie der Quader tief ist."]] }))],
        `Der Quader ist ${fu(a, "cm")} × ${fu(c, "cm")} × ${fu(t, "cm")}, die Bohrung hat d = ${fu(d, "cm")}. Welchen Radius ziehst du ab?`,
        `${fu(a, "cm")} · ${fu(c, "cm")} · ${fu(t, "cm")} − π · ${pq(r, "cm")}² · ${fu(t, "cm")} ≈ ${fr(V, 1)} cm³`,
        [W("Quader", "$a \\cdot b \\cdot c$", [`${fu(a, "cm")} · ${fu(c, "cm")} · ${fu(t, "cm")} = ${a * c * t} cm³`]), { title: "Bohrung", text: "Zylinder mit r = d : 2", calc: [`π · ${pq(r, "cm")}² · ${fu(t, "cm")} ≈ ${fr(PI * r * r * t, 1)} cm³`, `V ≈ ${a * c * t} cm³ − ${fr(PI * r * r * t, 1)} cm³ ≈ ${fr(V, 1)} cm³`], show: [solidFig(items, 3.2)] }])],
    };
  }
  const ctx = pick(rng, ["Holz", "Speckstein", "Ton", "Wachs", "Gips", "Styropor"]);
  const cube = rng() < 0.5;
  // Würfel: Abfall immer 1 − π/12 (Aha-Erkenntnis); Quader a × b × c (a < b): Kegelradius a : 2, Abfall ändert sich
  const a = cube ? randInt(rng, 4, 30) : randInt(rng, 4, 20);
  const b = cube ? a : a + randInt(rng, 2, 12);
  const c = cube ? a : randInt(rng, 5, 30);
  const Vw = a * b * c, Vp = Vw / 3, Vk = (PI * (a / 2) ** 2 * c) / 3;
  const waste = ((Vw - Vk) / Vw) * 100;
  const body = cube ? `einem Würfel aus ${ctx} (Kante ${fu(a, "cm")})` : `einem Quader aus ${ctx} (${a} cm × ${b} cm, ${c} cm hoch)`;
  const k = scaleFor(Math.max(a, b, c), 5);
  return {
    context: "rest: " + ctx,
    steps: [sr(`Rechne zuerst das Volumen des ${cube ? "Würfels" : "Quaders"}: ${fu(a, "cm")} · ${fu(b, "cm")} · ${fu(c, "cm")} = ${fu(Vw, "cm³")}. Die Pyramide hat davon ein Drittel.`, `Berechne die Volumen und den Abfall. ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`Aus ${body} wird zuerst die größte Pyramide mit derselben Grundfläche und Höhe herausgearbeitet. Aus der Pyramide wird dann der größte Kegel mit derselben Höhe gefertigt.`),
      // Quader mit eingeschriebener Pyramide und Kegel (3D, drehbar) statt des bloßen Quaders – zählt wie die alte Figur
      keyLike<Solid3Content>({ t: "solid3d", parts: [
        { shape: "cuboid", a: b, b: a, c, ghost: true, labels: cube ? { a: fu(a, "cm") } : { a: fu(b, "cm"), b: fu(a, "cm") } },
        // Pyramide in eigener Farbe (erster Restkörper), Kegel darin
        { shape: "pyramid", base: [[-b / 2, -a / 2], [b / 2, -a / 2], [b / 2, a / 2], [-b / 2, a / 2]], h: c, ghost: true, color: "accent", at: [0, 0, 0] },
        { shape: "cone", r: a / 2, h: c, color: "coral", at: [0, 0, 0] },
      // Quaderhöhe als Maßlinie links neben der vorderen linken Kante (außerhalb des Körpers)
      ], ...(cube ? {} : { dims: [{ from: [-b / 2 - a * 0.15, -a / 2, 0], to: [-b / 2 - a * 0.15, -a / 2, c], text: fu(c, "cm"), side: [-1, -0.4, 0] }] }) }, solidFig([{ k: "cuboid", at: [0, 0], a: clean(b * k), b: clean(a * k), c: clean(c * k), labels: cube ? { a: fu(a, "cm") } : { a: fu(b, "cm"), b: fu(a, "cm"), c: fu(c, "cm") } }], 2.4)),
      T("Pyramide ≈ ", rg(Vp, 1, { unit: "cm³", wrong: [[Vw, `Die Pyramide hat ein Drittel des ${cube ? "Würfel" : "Quader"}volumens.`]] })),
      T("Kegel ≈ ", rg(Vk, 1, { pi: true, unit: "cm³", wrong: [[(PI * a * a * c) / 3, `Der Kegel muss in die Grundfläche passen: r = ${f(a)} : 2.`], [(PI * (b / 2) ** 2 * c) / 3, "Der Kegel muss in die Grundfläche passen – die kürzere Seite bestimmt den Radius."], [PI * (a / 2) ** 2 * c, "Beim Kegel fehlt der Faktor ⅓."]] })),
      T("Abfall insgesamt ≈ ", rg(waste, 1, { unit: "%", alts: [((Vw - roundTo(Vk, 1)) / Vw) * 100], wrong: [[(Vk / Vw) * 100, "Das ist der Anteil, der übrig bleibt. Gesucht ist der Abfall."], [((Vw - Vp) / Vw) * 100, "Das ist nur der Abfall im ersten Schritt."]] }))],
      `${cube ? "Der Würfel hat die Kante " + fu(a, "cm") : "Der Quader hat die Grundfläche " + fu(a, "cm") + " × " + fu(b, "cm")}, die Höhe ist ${fu(c, "cm")}. Welche Seite bestimmt den Kegelradius?`,
      `V(Pyramide) = ⅓ · ${fu(Vw, "cm³")} ≈ ${fr(Vp, 1)} cm³; V(Kegel) = ⅓ · π · ${pq(a / 2, "cm")}² · ${fu(c, "cm")} ≈ ${fr(Vk, 1)} cm³; Abfall ≈ ${fr(waste, 1)} %${cube ? " (bei jedem Würfel gleich: 1 − π/12)" : ""}`,
      [W("Pyramide", "$\\frac{1}{3} \\cdot G \\cdot h$", [`⅓ · ${fu(Vw, "cm³")} ≈ ${fr(Vp, 1)} cm³`]), W("Kegel", `r = ${fu(a, "cm")} : 2, h = ${fu(c, "cm")}`, [`⅓ · π · ${pq(a / 2, "cm")}² · ${fu(c, "cm")} ≈ ${fr(Vk, 1)} cm³`]), W("Abfall", `(${cube ? "Würfel" : "Quader"} − Kegel) : ${cube ? "Würfel" : "Quader"}`, [`(${fu(Vw, "cm³")} − ${fr(Vk, 1)} cm³) : ${fu(Vw, "cm³")} ≈ ${fr(waste, 1)} %`])])],
  };
});

const restSurface = block("restkoerper-oberflaeche", (level, rng) => {
  if (level === 1) {
    const a = randInt(rng, 6, 20), c = randInt(rng, 4, 15), t = randInt(rng, 4, 20);
    const d = randInt(rng, 2, Math.min(a, c) - 2), r = d / 2;
    const Oq = 2 * (a * c + a * t + c * t), holes = 2 * PI * r * r, inner = 2 * PI * r * t, O = Oq - holes + inner;
    const k = scaleFor(Math.max(a, c, t * 0.7), 7);
    const b = boredBlock(a * k, c * k, t * k, r * k);
    const items: FigureItem[] = [...b.items, ...hDim(0.9, 0, a * k, fu(a, "cm")), ...vDim(-0.9, -c * k, 0, fu(c, "cm"), -1)];
    const back = b.P([a * k, 0, t * k]);
    items.push(textRight([back[0] - (t * k) / 4 + 0.2, back[1] + (t * k) / 4 + 0.1], fu(t, "cm")));
    return {
      steps: [sr(`Halbiere den Durchmesser ${fu(d, "cm")}: r = ${fu(r, "cm")}. Vorn und hinten fällt je ein Kreis weg: zusammen 2 · π · ${pq(r, "cm")}².`, `Berechne den Oberflächeninhalt des Restkörpers. ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`Durch den Quader geht eine Bohrung mit dem Durchmesser ${fu(d, "cm")} von vorn nach hinten.`), solidFig(items, 3.2),
        T("Quader: O = ", ex(Oq, { unit: "cm²", wrong: [[a * c * t, "Das ist das Volumen."], [a * c + a * t + c * t, "Jede Fläche kommt zweimal vor."]] })),
        T("zwei Kreise (Löcher) ≈ ", rg(holes, 1, { pi: true, unit: "cm²", wrong: [[PI * r * r, "Vorn UND hinten fehlt ein Kreis."]] })),
        T("Innenmantel der Bohrung ≈ ", rg(inner, 1, { pi: true, unit: "cm²", wrong: [[PI * r * t, "Der Mantel ist $2 \\cdot \\pi \\cdot r \\cdot h$."]] })),
        T("O ≈ ", rg(O, 1, { unit: "cm²", alts: [Oq - roundTo(holes, 1) + roundTo(inner, 1)], wrong: [[Oq - holes, "Durch die Bohrung kommt innen eine neue Fläche dazu: der Mantel."], [Oq + inner, "Vorn und hinten fehlen die Kreise der Löcher."]] }))],
        `Der Quader ist ${fu(a, "cm")} × ${fu(c, "cm")} × ${fu(t, "cm")}, die Bohrung hat d = ${fu(d, "cm")}. Welche Flächen fallen vorn und hinten weg?`,
        `O = ${fu(Oq, "cm²")} − 2 · π · ${pq(r, "cm")}² + 2 · π · ${fu(r, "cm")} · ${fu(t, "cm")} ≈ ${fr(O, 1)} cm²`,
        [{ title: "Bohrung", text: "Vorn und hinten fehlt je ein Kreis; innen kommt der Mantel dazu.", show: [solidFig(items, 3.2)] },
          { title: "Oberfläche", text: "Quader-Oberfläche anpassen.", calc: [`O = ${fu(Oq, "cm²")} − 2 · π · ${pq(r, "cm")}² + 2 · π · ${fu(r, "cm")} · ${fu(t, "cm")} ≈ ${fr(O, 1)} cm²`] }])],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 6, 20), r = randInt(rng, 1, Math.floor(a / 2) - 1);
    const O = 6 * a * a - PI * r * r - 2 * r * a + PI * r * a;
    const k = scaleFor(a, 5.5);
    const g = groovedBlock(a * k, a * k, a * k, r * k);
    const items: FigureItem[] = [...g.items, ...hDim(0.9, 0, a * k, fu(a, "cm"))];
    const rightTop = g.P([a * k / 2 + r * k, a * k, 0]);
    // r neben die Rinne: vorn rechts am Rand, sonst über dem hinteren Ende der Rinne (Figuren-Prüfung wie im Selbsttest)
    const backMid = g.P([a * k / 2, a * k, a * k]);
    const rLabels: FigureItem[] = [textRight([rightTop[0] + 0.1, rightTop[1] - 0.6], `r = ${fu(r, "cm")}`), { k: "text", at: [backMid[0], backMid[1] - 0.7], text: `r = ${fu(r, "cm")}` }];
    items.push(rLabels.find((lab) => figureLint(solidFig([...items, lab], 2.8)).length === 0) ?? rLabels[0]);
    return {
      steps: [sr(`Die Rinne ist ${fu(2 * r, "cm")} breit, der Streifen oben rechnet ${fu(2 * r, "cm")} · ${fu(a, "cm")}. Dazu kommen zwei Halbkreise.`, `Berechne den Oberflächeninhalt. ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`In einen Würfel (Kante ${fu(a, "cm")}) ist oben von vorn nach hinten eine halbzylindrische Rinne gefräst (Radius ${fu(r, "cm")}).`), solidFig(items, 2.8),
        T("weggefallen: zwei Halbkreise ≈ ", rg(PI * r * r, 1, { pi: true, unit: "cm²", wrong: [[2 * PI * r * r, "Zwei Halbkreise sind zusammen ein ganzer Kreis."]] }), " und der Streifen oben = ", ex(2 * r * a, { unit: "cm²", wrong: [[r * a, "Die Rinne ist 2r breit."]] })),
        T("neu: gewölbte Rinnenfläche ≈ ", rg(PI * r * a, 1, { pi: true, unit: "cm²", wrong: [[2 * PI * r * a, "Es ist nur ein halber Zylindermantel."]] })),
        T("O ≈ ", rg(O, 1, { unit: "cm²", alts: [6 * a * a - roundTo(PI * r * r, 1) - 2 * r * a + roundTo(PI * r * a, 1)], wrong: [[6 * a * a, "Die Rinne verändert die Oberfläche."], [6 * a * a - PI * r * r - 2 * r * a, "Die gewölbte Innenfläche der Rinne kommt dazu."]] }))],
        `Der Würfel hat a = ${fu(a, "cm")}, die Rinne r = ${fu(r, "cm")}. Welche Flächen verschwinden oben und an den Stirnseiten?`,
        `6 · ${pq(a, "cm")}² − π · ${pq(r, "cm")}² − 2 · ${fu(r, "cm")} · ${fu(a, "cm")} + π · ${fu(r, "cm")} · ${fu(a, "cm")} ≈ ${fr(O, 1)} cm²`,
        [W("Würfel", "$6 \\cdot a^2$", [`6 · ${pq(a, "cm")}² = ${6 * a * a} cm²`]), { title: "Weg", text: "Vorn/hinten je ein Halbkreis, oben ein Streifen $2r \\cdot a$.", calc: [`π · ${pq(r, "cm")}² ≈ ${fr(PI * r * r, 1)} cm²`, `2 · ${fu(r, "cm")} · ${fu(a, "cm")} = ${2 * r * a} cm²`], show: [solidFig(items, 2.8)] }, W("Neu", "Halber Zylindermantel.", [`π · ${fu(r, "cm")} · ${fu(a, "cm")} ≈ ${fr(PI * r * a, 1)} cm²`, `O ≈ ${fr(O, 1)} cm²`])])],
    };
  }
  const a = randInt(rng, 10, 20), c = randInt(rng, 8, 16), t = randInt(rng, 6, 20);
  const r2 = randInt(rng, 1, 3), r1 = pick(rng, [1, 1.5, 2]);
  const cy = (c - 2 * r2) / 2;
  if (cy - r1 < 1 || cy + r1 > c - r2 - 1 || t * (PI - 2) < PI * r2 + 1) return restSurface.generate(level, rng);
  const Oq = 2 * (a * c + a * t + c * t);
  const O = Oq - 2 * PI * r1 * r1 + 2 * PI * r1 * t - 2 * r2 * t - PI * r2 * r2 + PI * r2 * t;
  const k = scaleFor(Math.max(a, c, t * 0.7), 7);
  const g = groovedBlock(a * k, c * k, t * k, r2 * k, { r: r1 * k, cy: cy * k });
  const items: FigureItem[] = [...g.items, ...hDim(0.9, 0, a * k, fu(a, "cm")), ...vDim(-0.9, -c * k, 0, fu(c, "cm"), -1)];
  const back = g.P([a * k, 0, t * k]);
  items.push(textRight([back[0] - (t * k) / 4 + 0.2, back[1] + (t * k) / 4 + 0.1], fu(t, "cm")));
  return {
    steps: [sr(`Bohrung: r² = ${fu(r1, "cm")} · ${fu(r1, "cm")} = ${fu(r1 * r1, "cm²")}. Rinne: r² = ${fu(r2, "cm")} · ${fu(r2, "cm")} = ${fu(r2 * r2, "cm²")}.`, `Berechne den Oberflächeninhalt. ${CALC} Runde auf Zehntel. ${CARRY}`, [T(`Ein Quader hat oben eine halbzylindrische Rinne (Radius ${fu(r2, "cm")}) und darunter eine durchgehende Bohrung (Radius ${fu(r1, "cm")}), beide von vorn nach hinten.`), solidFig(items, 3.2),
      T("Quader: O = ", ex(Oq, { unit: "cm²" })),
      T("Bohrung: Änderung ≈ ", rg(2 * PI * r1 * t - 2 * PI * r1 * r1, 1, { unit: "cm²", wrong: [[2 * PI * r1 * t, "Vorn und hinten fehlen die Kreise."], [2 * PI * r1 * t + 2 * PI * r1 * r1, "Die Kreise fallen weg: abziehen, nicht addieren."]] }), ""),
      T("Rinne: Änderung ≈ ", rg(PI * r2 * t - 2 * r2 * t - PI * r2 * r2, 1, { unit: "cm²", wrong: [[PI * r2 * t, "Der Streifen oben und die beiden Halbkreise fallen weg."]] }), ""),
      T("O ≈ ", rg(O, 1, { unit: "cm²", alts: [Oq + roundTo(2 * PI * r1 * t - 2 * PI * r1 * r1, 1) + roundTo(PI * r2 * t - 2 * r2 * t - PI * r2 * r2, 1)], wrong: [[Oq, "Beide Aussparungen verändern die Oberfläche."]] }))],
      `Quader ${fu(a, "cm")} × ${fu(c, "cm")} × ${fu(t, "cm")}, Bohrung r = ${fu(r1, "cm")}, Rinne r = ${fu(r2, "cm")}. Welche Flächen kommen innen dazu?`,
      `${fu(Oq, "cm²")} + (2 · π · ${fu(r1, "cm")} · ${fu(t, "cm")} − 2 · π · ${pq(r1, "cm")}²) + (π · ${fu(r2, "cm")} · ${fu(t, "cm")} − 2 · ${fu(r2, "cm")} · ${fu(t, "cm")} − π · ${pq(r2, "cm")}²) ≈ ${fr(O, 1)} cm²`,
      [{ title: "Bohrung", text: "Zwei Kreise weg, Zylindermantel dazu.", calc: [`2 · π · ${fu(r1, "cm")} · ${fu(t, "cm")} − 2 · π · ${pq(r1, "cm")}² ≈ ${fr(2 * PI * r1 * t - 2 * PI * r1 * r1, 1)} cm²`], show: [solidFig(items, 3.2)] }, W("Rinne", "Streifen und zwei Halbkreise weg, halber Mantel dazu.", [`π · ${fu(r2, "cm")} · ${fu(t, "cm")} − 2 · ${fu(r2, "cm")} · ${fu(t, "cm")} − π · ${pq(r2, "cm")}² ≈ ${fr(PI * r2 * t - 2 * r2 * t - PI * r2 * r2, 1)} cm²`, `O ≈ ${fr(O, 1)} cm²`])])],
  };
});

/** Bild zu koerperzus-aussagen (nur Anzeige): Stufe 1 die beiden Teile zusammengesetzt, Stufe 2 Turm aus Zylinder und Kegel, Stufe 3 Würfel mit Bohrung */
function compPic(level: Level, intro: string): Content | null {
  const pic = (parts: Solid3Part[]): Content => keyless<Solid3Content>({ t: "solid3d", parts });
  if (level === 3) {
    const a = Number(/Kante (\d+)/.exec(intro)![1]), d = Number(/Durchmesser (\d+)/.exec(intro)![1]);
    return pic([{ shape: "cube", a, hole: { r: d / 2 }, labels: { a: `${a} cm`, d: `${d} cm` } }]);
  }
  if (level === 2) return pic([{ shape: "cylinder", r: 2, h: 3.5, hiddenEdges: false }, { shape: "cone", r: 2, h: 3, onTop: true, hiddenEdges: false }]);
  if (/^Ein Zylinder .* ein Kegel /.test(intro)) return pic([{ shape: "cylinder", r: 2, h: 3.5, hiddenEdges: false }, { shape: "cone", r: 2, h: 3, onTop: true, hiddenEdges: false }]);
  if (/^Ein Würfel .* eine Pyramide /.test(intro)) return pic([{ shape: "cube", a: 3, hiddenEdges: false }, { shape: "pyramid", base: { n: 4, a: 3 }, h: 2.4, onTop: true, hiddenEdges: false }]);
  if (/^Ein Zylinder .* eine Halbkugel /.test(intro)) return pic([{ shape: "cylinder", r: 2, h: 3.5, hiddenEdges: false }, { shape: "hemisphere", r: 2, onTop: true, hiddenEdges: false }]);
  if (/^Ein Quader .* ein Prisma /.test(intro)) return pic([{ shape: "cuboid", a: 4, b: 3, c: 2.5, hiddenEdges: false }, { shape: "polyhedron", verts: [[-2, -1.5, 0], [2, -1.5, 0], [2, 1.5, 0], [-2, 1.5, 0], [0, -1.5, 1.6], [0, 1.5, 1.6]], faces: [[0, 1, 2, 3], [0, 1, 4], [3, 2, 5], [0, 4, 5, 3], [1, 2, 5, 4]], onTop: true, hiddenEdges: false }]);
  return null;
}

const compStatements = block("koerperzus-aussagen", (level, rng) => {
  type St = { text: string; ok: boolean; why: string };
  let pool: St[] = [];
  let intro = "";
  let head: WorkedLine = { title: "Regel", text: "" };
  if (level === 1) {
    const V1 = randInt(rng, 40, 400), V2 = V1 - randInt(rng, 10, V1 - 15);
    const [n1, n2] = pick(rng, [["ein Zylinder", "ein Kegel"], ["ein Würfel", "eine Pyramide"], ["ein Zylinder", "eine Halbkugel"], ["ein Quader", "ein Prisma"], ["ein Kegel", "eine Halbkugel"]]);
    intro = `${n1[0].toUpperCase() + n1.slice(1)} (V = ${V1} cm³) und ${n2} (V = ${V2} cm³) werden lückenlos zu einem Körper zusammengesetzt.`;
    head = W("Regel für das Volumen", "Die Teile überlappen nicht und lassen keine Lücke. Das Volumen des ganzen Körpers ist deshalb genau die Summe der Teilvolumen, egal wie sie zusammengesetzt sind.", [`V = ${V1} cm³ + ${V2} cm³ = ${V1 + V2} cm³`]);
    pool = [
      { text: `Der Körper hat das Volumen ${V1 + V2} cm³.`, ok: true, why: "Beim Zusammensetzen addieren sich die Volumen." },
      { text: `Der Körper hat das Volumen ${V1 - V2} cm³.`, ok: false, why: "Nichts wird weggenommen – die Volumen werden addiert." },
      { text: "Das Volumen hängt davon ab, wie die Teile aufeinandergesetzt sind.", ok: false, why: "Das Volumen ist immer die Summe der Teilvolumen, egal in welcher Lage." },
      { text: "Der Körper hat ein größeres Volumen als jedes Teil allein.", ok: true, why: "Die Summe ist größer als jeder einzelne Summand." },
      { text: `Der Körper hat das Volumen ${V1} cm³, weil das kleinere Teil im größeren verschwindet.`, ok: false, why: "Die Teile überlappen nicht – beide Volumen zählen." },
      { text: "Zerlegt man einen Körper in Teile, ergeben die Teilvolumen zusammen das Gesamtvolumen.", ok: true, why: "Beim Zerlegen geht kein Volumen verloren." },
      { text: "Setzt man zwei gleiche Würfel aneinander, hat der neue Körper das doppelte Volumen.", ok: true, why: "Zweimal dasselbe Volumen." },
      { text: `Das Volumen des Körpers ist ${V1} · ${V2} cm³.`, ok: false, why: "Volumen werden addiert, nicht multipliziert." },
    ];
  } else if (level === 2) {
    const r = randInt(rng, 2, 6), hz = randInt(rng, 4, 12), hk = randInt(rng, 3, 10), a = randInt(rng, 2, 9);
    const Oz = roundTo(2 * PI * r * r + 2 * PI * r * hz, 1), Ok = roundTo(PI * r * r + PI * r * Math.sqrt(r * r + hk * hk), 1), G = roundTo(PI * r * r, 1);
    intro = `Ein Zylinder (O ≈ ${fr(Oz, 1)} cm²) und ein Kegel (O ≈ ${fr(Ok, 1)} cm²) mit demselben Radius werden zu einem Turm zusammengesetzt. Die Grundfläche ist jeweils ≈ ${fr(G, 1)} cm².`;
    head = W("Regel für die Oberfläche", "Dort, wo sich die Teile berühren, liegen die Flächen innen und gehören nicht mehr zur Oberfläche. Beim Turm sind das zwei Kreise: der Deckel des Zylinders und der Boden des Kegels.", [`O = ${fr(Oz, 1)} cm² + ${fr(Ok, 1)} cm² − 2 · ${fr(G, 1)} cm²`, `O ≈ ${fr(Oz + Ok - 2 * G, 1)} cm²`]);
    pool = [
      { text: `Die Oberfläche des Turms ist ≈ ${fr(Oz + Ok, 1)} cm².`, ok: false, why: "Die Berührungsflächen liegen innen und gehören nicht mehr zur Oberfläche." },
      { text: `Die Oberfläche des Turms ist ≈ ${fr(Oz + Ok - 2 * G, 1)} cm².`, ok: true, why: "Der Deckel des Zylinders und der Boden des Kegels sind innen: zweimal die Kreisfläche abziehen." },
      { text: `Die Oberfläche des Turms ist ≈ ${fr(Oz + Ok - G, 1)} cm².`, ok: false, why: "Es verschwinden zwei Kreise: der Deckel des Zylinders und der Boden des Kegels." },
      { text: "Das Volumen des Turms ist die Summe der beiden Volumen.", ok: true, why: "Volumen addieren sich beim Zusammensetzen." },
      { text: `Zwei gleiche Würfel (Kante ${a} cm) werden aneinandergesetzt. Die Oberfläche ist dann ${12 * a * a} cm².`, ok: false, why: `Zwei Flächen liegen innen: 12 · (${a} cm)² − 2 · (${a} cm)² = ${10 * a * a} cm².` },
      { text: `Zwei gleiche Würfel (Kante ${a} cm) werden aneinandergesetzt. Die Oberfläche ist dann ${10 * a * a} cm².`, ok: true, why: `12 Quadrate minus die 2 Berührungsflächen: 10 · (${a} cm)² = ${10 * a * a} cm².` },
      { text: "Die Oberfläche eines zusammengesetzten Körpers ist kleiner als die Summe der Teiloberflächen.", ok: true, why: "Die Berührungsflächen fallen weg." },
      { text: "Wie man die Teile zusammensetzt, ändert nichts an der Oberfläche.", ok: false, why: "Je größer die Berührungsfläche, desto mehr fällt weg." },
    ];
  } else {
    const a = randInt(rng, 5, 12), d = randInt(rng, 2, a - 2);
    intro = `Durch einen Würfel mit der Kante ${a} cm wird eine durchgehende Bohrung (Durchmesser ${d} cm) gebohrt.`;
    head = W("Was ändert sich beim Bohren?", "Das Volumen wird kleiner, denn Material fällt weg. Bei der Oberfläche fallen vorn und hinten zwei Kreise weg, dafür kommt innen der Mantel der Bohrung dazu. Du musst beide Veränderungen gegeneinander abwägen.", [`weg: 2 Kreise, 2 · π · (${fu(d / 2, "cm")})²`, `neu: Mantel, 2 · π · ${fu(d / 2, "cm")} · ${fu(a, "cm")}`]);
    pool = [
      { text: "Der Restkörper hat ein kleineres Volumen als der Würfel.", ok: true, why: "Material wird weggenommen." },
      { text: "Der Restkörper hat eine kleinere Oberfläche als der Würfel.", ok: false, why: "Zwei Kreise fallen weg, aber innen kommt der Mantel der Bohrung dazu – und der ist größer." },
      { text: "Beim Bohren fallen zwei Kreisflächen weg und ein Zylindermantel kommt dazu.", ok: true, why: "Vorn und hinten entsteht ein Loch; innen entsteht die Mantelfläche." },
      { text: "Volumen und Oberfläche werden beim Herausschneiden immer beide kleiner.", ok: false, why: "Das Volumen wird kleiner, die Oberfläche kann aber größer werden." },
      { text: "Schneidet man aus einer Würfelecke einen kleinen Würfel heraus, bleibt die Oberfläche gleich.", ok: true, why: "Drei Quadrate fallen weg, drei gleich große kommen innen dazu." },
      { text: "Schneidet man aus einer Würfelecke einen kleinen Würfel heraus, wird die Oberfläche kleiner.", ok: false, why: "Die drei weggefallenen Quadrate kommen innen genauso wieder dazu." },
      { text: "Ein nicht durchgehendes Bohrloch (Sackloch) vergrößert die Oberfläche.", ok: true, why: "Der Kreis der Öffnung fällt weg, kommt aber als Boden wieder dazu – der Mantel ist zusätzlich." },
      { text: "Sägt man eine Würfelecke schräg ab (kleine Pyramide), wird die Oberfläche kleiner.", ok: true, why: "Drei rechtwinklige Dreiecke fallen weg, dazu kommt nur ein kleineres Dreieck." },
      { text: "Ein Restkörper kann nie eine größere Oberfläche haben als der Ausgangskörper.", ok: false, why: "Eine Bohrung vergrößert die Oberfläche: Der Mantel ist größer als die zwei Kreise." },
    ];
  }
  const pic = compPic(level, intro);
  // beide spiegelbildlichen Würfel-Aussagen nie in derselben Aufgabe (die eine wäre die Antwort der anderen)
  const diceOf = (l: St[]) => l.filter((x) => /^Zwei gleiche Würfel/.test(x.text));
  const list = retry(() => sample(rng, pool, 3), (l) => l.some((x) => x.ok) && l.some((x) => !x.ok) && new Set(diceOf(l).map((x) => x.ok)).size < 2);
  const nums = (intro.match(/\d+(?:,\d+)?/g) ?? []).map((x) => Number(x.replace(",", ".")));
  const judge = sr(level === 1 ? `Beim Zusammensetzen addieren sich die Volumen: ${nums[0]} cm³ + ${nums[1]} cm³ = ${f(nums[0] + nums[1])} cm³. Prüfe damit jede Aussage, auch wenn sie die Summe nicht nennt.` : level === 2 ? `Die zwei Kreise, die sich berühren, sind zusammen 2 · ${f(nums[2])} cm² = ${f(2 * nums[2])} cm². Ziehe diese Fläche von der Summe der beiden Oberflächen ab.` : "Weggenommenes Material verkleinert das Volumen. Zähle bei der Oberfläche, welche Flächen verschwinden und welche neu entstehen, und vergleiche ihre Größe.", "Richtig oder falsch?", [T(intro), ...(pic ? [pic] : []), tbl([["Aussage"], ["richtig/falsch"]], list.map((x) => [[x.text], [{ ...sel(["richtig", "falsch"], x.ok ? 0 : 1), mistakes: [{ option: x.ok ? 1 : 0, message: x.why }] }]]))],
    `${level === 1 ? `Die Teile mit ${nums[0]} cm³ und ${nums[1]} cm³ überlappen nicht und lassen keine Lücke. Wie hängt das Volumen des ganzen Körpers von diesen beiden Werten ab?` : (level === 2 ? "Die Einleitung nennt die Oberflächen " + intro.match(/\d+(?:,\d+)?/g)!.slice(0, 2).join(" und ") + " cm². Welche Aussage passt dazu?" : "Der Würfel hat die Kante " + intro.match(/Kante (\d+)/)![1] + " cm. Prüfe jede Aussage einzeln: Welche Flächen fallen weg, welche kommen neu dazu, und wie groß sind sie?")}`,
    list.map((x) => `${x.ok ? "richtig" : "falsch"}: ${x.why}`).join(" "),
    [head, ...list.map((x, i) => W(`Aussage ${i + 1}: ${x.ok ? "richtig" : "falsch"}`, `„${x.text}“ Das ist ${x.ok ? "richtig" : "falsch"}: ${x.why}`))]);
  if (level !== 3) return { steps: [judge] };
  // Schritt 2 ohne zweites Bild: der Würfel mit Bohrung steht schon in Schritt 1 direkt darüber
  const a = Number(intro.match(/Kante (\d+)/)![1]), d = Number(intro.match(/Durchmesser (\d+)/)![1]), r = d / 2;
  const dO = 2 * PI * r * a - 2 * PI * r * r;
  return {
    steps: [judge,
      sr(`Der Mantel der Bohrung ist 2 · π · ${fu(r, "cm")} · ${fu(a, "cm")}. Davon ziehst du die zwei Kreise ab.`, `Um wie viel wird die Oberfläche durch die Bohrung größer? ${CALC} Runde auf Zehntel.`, [keyLike(T("Würfel und Bohrung wie in Schritt 1."), T(intro)), T("neue Oberfläche − alte Oberfläche ≈ ", rg(dO, 1, { pi: true, unit: "cm²", wrong: [[2 * PI * r * a, "Zieh noch die beiden Kreisflächen ab."], [2 * PI * r * r, "Das sind nur die Löcher – der Mantel kommt dazu."]] }))],
        `In Schritt 1 waren ${list.filter((x) => x.ok).length} von ${list.length} Aussagen richtig. Welche Fläche kommt beim Bohren innen dazu?`, `2 · π · ${fu(r, "cm")} · ${fu(a, "cm")} − 2 · π · ${pq(r, "cm")}² ≈ ${fr(dO, 1)} cm²`,
        [W("Neu dazu", `Innen entsteht die Mantelfläche der Bohrung: ein Zylindermantel mit r = ${fu(r, "cm")} (halber Durchmesser) und der Länge ${fu(a, "cm")} (so tief wie der Würfel).`, [`M = 2 · π · ${fu(r, "cm")} · ${fu(a, "cm")} ≈ ${fr(2 * PI * r * a, 1)} cm²`]),
          W("Weggefallen", "Vorn und hinten fehlt je ein Kreis mit r = " + fu(r, "cm") + ".", [`2 · π · ${pq(r, "cm")}² ≈ ${fr(2 * PI * r * r, 1)} cm²`]),
          W("Unterschied", "Neue Fläche minus weggefallene Fläche. Ein positives Ergebnis heißt: Die Oberfläche wird größer.", [`${fr(2 * PI * r * a, 1)} cm² − ${fr(2 * PI * r * r, 1)} cm² ≈ ${fr(dO, 1)} cm²`])])],
  };
});

const compWord = block("koerperzus-sachaufgaben", (level, rng) => {
  if (level === 1) {
    const c = pick(rng, [
      { n: "Eine Spielfigur aus Buchenholz", m: "Buchenholz", rho: 0.7 }, { n: "Ein Kreisel aus Ahornholz", m: "Ahornholz", rho: 0.65 }, { n: "Ein Senklot aus Messing", m: "Messing", rho: 8.5 },
      { n: "Eine Christbaumspitze aus Glas (massiv)", m: "Glas", rho: 2.5 }, { n: "Ein Bojen-Modell aus Kunststoff", m: "Kunststoff", rho: 1.2 }, { n: "Ein Anhänger aus Silber", m: "Silber", rho: 10.5 },
      { n: "Ein Angelgewicht aus Blei", m: "Blei", rho: 11.3 },
    ]);
    const ctx = c.n;
    const r = pick(rng, [0.8, 1, 1.2, 1.5, 2, 2.5, 3]), hk = pick(rng, [2, 2.5, 3, 3.5, 4, 5, 6].filter((x) => Math.abs(x - 2 * r) > 1e-9));
    const Vh = (2 / 3) * PI * r ** 3, Vk = (PI * r * r * hk) / 3, V = Vh + Vk;
    const k = scaleFor(r + hk, 7);
    const items = stack([{ kind: "hemiBottom", r: r * k, h: r * k, labels: { r: fu(r, "cm") }, show: ["r"] }, { kind: "cone", r: r * k, h: hk * k }]);
    items.push(...vDim(r * k + 1, -hk * k, 0, fu(hk, "cm"), 1));
    return {
      context: "figur: " + ctx,
      steps: [sr(`Rechne zuerst r³ = ${fu(r, "cm")} · ${fu(r, "cm")} · ${fu(r, "cm")} = ${fu(r ** 3, "cm³")}. Die Halbkugel nimmt davon ⅔ · π.`, `Wie groß sind Volumen und Masse? ${CALC} Runde die Volumen auf Hundertstel und die Masse auf Zehntel. ${CARRY}`, [T(`${ctx} besteht aus einer Halbkugel mit einem aufgesetzten Kegel. ${c.m} hat die Dichte ${f(c.rho)} g/cm³.`), solidFig(items, 3),
        T("Halbkugel ≈ ", rg(Vh, 2, { pi: true, unit: "cm³", wrong: [[(4 / 3) * PI * r ** 3, "Nur eine halbe Kugel."]] }), "   Kegel ≈ ", rg(Vk, 2, { pi: true, unit: "cm³", wrong: [[PI * r * r * hk, "Beim Kegel fehlt der Faktor ⅓."]] })),
        T("Gesamt ≈ ", rg(V, 2, { pi: true, unit: "cm³", alts: [roundTo(Vh, 2) + roundTo(Vk, 2)] })),
        T("Masse ≈ ", rg(V * c.rho, 1, { pi: true, unit: "g", alts: [roundTo(V, 2) * c.rho, (roundTo(Vh, 2) + roundTo(Vk, 2)) * c.rho], wrong: [[V / c.rho, "Masse = Dichte · Volumen – malnehmen."]] }))],
        `Halbkugel und Kegel haben r = ${fu(r, "cm")}, der Kegel ist ${fu(hk, "cm")} hoch. Welche zwei Volumen addierst du?`,
        `V = ⅔ · π · ${pq(r, "cm")}³ + ⅓ · π · ${pq(r, "cm")}² · ${fu(hk, "cm")} ≈ ${fr(V, 2)} cm³; m = ${f(c.rho)} g/cm³ · V ≈ ${fr(V * c.rho, 1)} g`,
        [{ title: "Teilkörper", text: "Die Figur besteht aus einer Halbkugel und einem Kegel mit demselben Radius r. Rechne jeden Teil einzeln und addiere.", show: [solidFig(items, 3)] },
          W("Halbkugel", "Die Hälfte des Kugelvolumens.", [`V = ⅔ · π · ${pq(r, "cm")}³ ≈ ${fr(Vh, 2)} cm³`]),
          W("Kegel", "Ein Drittel von Grundfläche mal Höhe.", [`V = ⅓ · π · ${pq(r, "cm")}² · ${fu(hk, "cm")} ≈ ${fr(Vk, 2)} cm³`]),
          W("Gesamtvolumen", "Beide Volumen addieren (ungerundete Werte im Taschenrechner).", [`V ≈ ${fr(Vh, 2)} cm³ + ${fr(Vk, 2)} cm³ ≈ ${fr(V, 2)} cm³`]),
          W("Masse", `Masse = Dichte mal Volumen. ${c.m} hat die Dichte ${f(c.rho)} g/cm³.`, [`m = ${f(c.rho)} g/cm³ · ${fr(V, 2)} cm³ ≈ ${fr(V * c.rho, 1)} g`])])],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, ["Ein Regenwassertank", "Ein Heizöltank", "Ein Wassertank auf einem Bauernhof", "Ein Löschwasserbehälter", "Ein Futtermitteltank", "Ein Frischwassertank im Wohnmobil"]);
    const small = ctx.includes("Wohnmobil");
    const b = small ? d1(rng, 0.4, 0.6) : d1(rng, 1, 2), hq = small ? d1(rng, 0.3, 0.5) : d1(rng, 0.8, 1.6), l = small ? d1(rng, 0.6, 1) : d1(rng, 2, 4);
    const Vq = b * hq * l, Vz = (PI * (b / 2) ** 2 * l) / 2, V = Vq + Vz;
    if ((2 / 3) * V > Vq) return compWord.generate(level, rng);
    const fill = ((2 / 3) * V) / (b * l);
    const k = scaleFor(Math.max(b, hq + b / 2, l * 0.6), 6);
    const tk = tankShape(b * k, hq * k, l * k);
    const items: FigureItem[] = [...tk.items, ...hDim(0.9, 0, b * k, fu(b, "m")), ...vDim(-0.9, -hq * k, 0, fu(hq, "m"), -1)];
    const back = tk.P([b * k, 0, l * k]);
    items.push(textRight([back[0] - (l * k) / 4 + 0.2, back[1] + (l * k) / 4 + 0.1], fu(l, "m")));
    return {
      context: "tank: " + ctx,
      steps: [sr(`Rechne zuerst den Quader: ${fu(b, "m")} · ${fu(hq, "m")} · ${fu(l, "m")}. Der halbe Zylinder hat den Radius ${fu(b / 2, "m")}.`, `Berechne das Volumen und die Füllhöhe. ${CALC} ${CARRY}`, [T(`${ctx} besteht aus einem Quader mit einem liegenden Halbzylinder obendrauf. Er ist zu zwei Dritteln gefüllt.`), solidFig(items, 3.2),
        T("Volumen ≈ ", rg(V, 2, { unit: "m³", wrong: [[Vq + PI * (b / 2) ** 2 * l, "Oben ist nur ein halber Zylinder."], [Vq + (PI * b * b * l) / 2, "Der Radius ist die halbe Breite."]] })),
        T("Füllung (⅔) ≈ ", rg((2 / 3) * V, 2, { unit: "m³", alts: [(2 / 3) * roundTo(V, 2)] })),
        T("Füllhöhe ≈ ", rg(fill * 100, 0, { unit: "cm", alts: [((2 / 3) * roundTo(V, 2) * 100) / (b * l), (roundTo((2 / 3) * V, 2) * 100) / (b * l)], wrong: [[(2 / 3) * (hq + b / 2) * 100, "Die Höhe ist nicht einfach ⅔ der Gesamthöhe – oben ist der Tank rund."]] }))],
        `Der Quader ist ${fu(b, "m")} breit, ${fu(hq, "m")} hoch und ${fu(l, "m")} lang. Reicht die Füllung bis in den runden Teil?`,
        `V = ${fu(b, "m")} · ${fu(hq, "m")} · ${fu(l, "m")} + ½ · π · ${pq(b / 2, "m")}² · ${fu(l, "m")} ≈ ${fr(V, 2)} m³; ⅔ davon ≈ ${fr((2 / 3) * V, 2)} m³; Höhe = ${fr((2 / 3) * V, 2)} m³ : (${fu(b, "m")} · ${fu(l, "m")}) ≈ ${fr(fill * 100, 0)} cm`,
        [W("Volumen", "Quader + halber Zylinder (r = halbe Breite).", [`≈ ${fr(V, 2)} m³`]), W("Füllung", "Zwei Drittel.", [`≈ ${fr((2 / 3) * V, 2)} m³`]), W("Füllhöhe", "Passt in den Quader-Teil: durch die Grundfläche teilen.", [`≈ ${fr(fill * 100, 0)} cm`])])],
    };
  }
  const ctx = pick(rng, ["Ein Schulgebäude", "Ein Jugendzentrum", "Ein Bürogebäude", "Ein Museum", "Ein Bahnhofsgebäude", "Ein Gemeindehaus", "Eine Bibliothek"]);
  const L = randInt(rng, 16, 40), B = randInt(rng, 8, 16), H = randInt(rng, 6, 12);
  const w = randInt(rng, 3, 6), hp = randInt(rng, 3, 4);
  const x1 = Math.round((L - w) / 2);
  const walls = 2 * (L * H - w * hp) + 2 * B * H, roof = L * B, passage = 2 * hp * B + w * B;
  const O = walls + roof + passage;
  const k = scaleFor(Math.max(L, H * 1.5, B), 9);
  const base: Pt[] = [[0, 0], [x1, 0], [x1, hp], [x1 + w, hp], [x1 + w, 0], [L, 0], [L, H], [0, H]].map(([u0, v0]) => [clean(u0 * k), clean(v0 * k)] as Pt);
  const s = prismSolid(base, B * k, true);
  const items: FigureItem[] = [...s.items, ...hDim(0.9, 0, L * k, fu(L, "m")), ...vDim(-0.9, -H * k, 0, fu(H, "m"), -1)];
  const back = s.P([L * k, 0, B * k]);
  items.push(textRight([back[0] - (B * k) / 4 + 0.2, back[1] + (B * k) / 4 + 0.1], fu(B, "m")));
  return {
    context: "gebaeude: " + ctx,
    steps: [sr(`Vorderwand: Länge · Höhe = ${fu(L, "m")} · ${fu(H, "m")} = ${L * H} m². Davon geht die Durchgangsöffnung ab: Breite · Höhe = ${fu(w, "m")} · ${fu(hp, "m")} = ${w * hp} m².`, "Berechne die Fläche, die gedämmt werden muss.", [
      T(`${ctx} ist ${L} m lang, ${B} m tief und ${H} m hoch. Unten führt ein ${w} m breiter und ${hp} m hoher Durchgang von vorn nach hinten hindurch. Gedämmt werden Außenwände, Dach sowie Wände und Decke des Durchgangs, nicht der Boden.`), solidFig(items, 3.2),
      T("Außenwände (ohne Durchgangsöffnungen) = ", ex(walls, { unit: "m²", wrong: [[2 * L * H + 2 * B * H, "Vorn und hinten fehlt jeweils die Öffnung des Durchgangs."], [L * H + B * H - w * hp, "Jede Wand kommt zweimal vor."]] })),
      T("Dach = ", ex(roof, { unit: "m²" }), "   Durchgang (2 Wände + Decke) = ", ex(passage, { unit: "m²", wrong: [[2 * hp * B, "Die Decke des Durchgangs fehlt noch."], [hp * B + w * B, "Der Durchgang hat zwei Seitenwände."]] })),
      T("Dämmfläche = ", ex(O, { unit: "m²", wrong: [[O + L * B - w * B, "Der Boden wird nicht gedämmt."], [walls + roof, "Die Flächen im Durchgang kommen dazu."]] }))],
      `${ctx} ist ${L} m lang, ${B} m tief und ${H} m hoch, der Durchgang ${w} m breit. Welche Flächen zählen außen mit?`,
      `Wände 2 · (${fu(L, "m")} · ${fu(H, "m")} − ${fu(w, "m")} · ${fu(hp, "m")}) + 2 · ${fu(B, "m")} · ${fu(H, "m")} = ${walls} m²; Dach ${fu(L, "m")} · ${fu(B, "m")} = ${roof} m²; Durchgang 2 · ${fu(hp, "m")} · ${fu(B, "m")} + ${fu(w, "m")} · ${fu(B, "m")} = ${passage} m²; zusammen ${O} m²`,
      [W("Wände", "Vorn und hinten mit Öffnung, dazu zwei Seiten.", [`2 · (${L * H} m² − ${w * hp} m²) + 2 · ${B * H} m² = ${walls} m²`]), W("Dach", "$L \\cdot B$", [`${fu(L, "m")} · ${fu(B, "m")} = ${roof} m²`]), W("Durchgang", "Zwei Seitenwände und die Decke.", [`2 · ${fu(hp, "m")} · ${fu(B, "m")} + ${fu(w, "m")} · ${fu(B, "m")} = ${passage} m²`, `Summe ${walls} m² + ${roof} m² + ${passage} m² = ${O} m²`])])],
  };
});

export const k10KegelKugelBlocks: BlockDef[] = [coneTerms, coneSlant, coneNetBlock, coneSurface, coneSurfaceBack, coneWord, coneSurfaceErr, coneVolume, coneVolumeBack, coneTable, coneChange, coneCompare, coneVolumeErr,
  sphereVolume, sphereRadius, sphereChange, sphereHollow, sphereMass, sphereVolumeErr,
  sphereSurface, sphereRadiusO, sphereTable, sphereSurfaceChange, sphereWord, sphereCompare,
  compDecompose, compVolume, compSurface, restVolume, restSurface, compStatements, compWord,
  // Figuren-Prüfung wie im Selbsttest: Beschriftungen verschieben, sonst neu würfeln (Aufgaben ohne Hinweise unverändert)
].map((d) => figChecked(d));
