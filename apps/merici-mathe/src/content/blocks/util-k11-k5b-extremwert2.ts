// Klasse 11 · Kapitel 5.7 Extremwertprobleme, Teil 2 (Blöcke extremwert-schachtel, extremwert-oberflaeche-koerper, extremwert-fehler-finden).

import type { BlockDef, Content, Inline, NumberGap, Rng, SelectGap, Step, TermGap } from "../types";
import { quota } from "./util-common";
import { at, blk, coin, derive, disp, fmt, lm, nn, pick, pin, polyTex, randInt, retry, shuffle, step, text, tf, trim, wl, wlShow, type Poly } from "./util-k11-k5";
import { firstDerivStep, fxV, numMist, pinV, polyTextV, selFixed, selShuf, tv } from "./util-k11-k5b";
import { PAPPEN, pappeFig, ein, der, akk, ctxBySize } from "./util-k11-k5b-extremwert";

export const extremwert2Blocks: BlockDef[] = [];

const mistT = (src: Poly, v: string): NonNullable<TermGap["mistakes"]> => [
  { term: pinV(trim(src.slice(1)), v), message: `Der Exponent wird zum Faktor vor ${v} – und der Exponent selbst wird um 1 kleiner.`, tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: `Du hast den Exponenten gesenkt, ihn aber nicht als Faktor vor ${v} geschrieben.`, row: 0 },
  { term: pinV(trim(src.map((c, i) => i * c)), v), message: "Der Exponent muss um 1 kleiner werden: aus x³ wird x².", tag: "Exponent nicht gesenkt", code: "k11.ableitung-exponent", why: "Du hast den Faktor gebildet, den Exponenten aber stehen lassen.", row: 0 },
];

// ===========================================================================
// 38. extremwert-schachtel

const schCtx = (rng: Rng, a: number, b: number): string => pick(rng, Math.min(a, b) < 30 ? ["Stiftebox", "Schmuckkästchen", "Geschenkbox"] : ["Pappschachtel", "Verpackung", "Bastelschachtel"]);

function schachtelHead(a: number, b: number, ctx: string): Content[] {
  return [text(`Aus einem rechteckigen Karton (${a} cm × ${b} cm) entsteht eine oben offene Schachtel (${ctx}): An jeder Ecke wird ein Quadrat der Seite x herausgeschnitten, dann werden die Seiten hochgeklappt. Das Volumen soll möglichst groß werden.`), pappeFig(a, b)];
}
const Vpoly = (a: number, b: number): Poly => trim([0, a * b, -2 * (a + b), 4]);

function schachtelOptions(rng: Rng, xs: string[], ans: number): { opts: string[]; ai: number } {
  const order = shuffle(rng, xs.map((_, i) => i));
  return { opts: order.map((i) => xs[i]), ai: order.indexOf(ans) };
}

function schachtel1(rng: Rng) {
  const p = pick(rng, PAPPEN.filter((q) => q.a <= 48)), flip = coin(rng);
  const a = flip ? p.b : p.a, b = flip ? p.a : p.b;
  const ctx = schCtx(rng, a, b);
  const V = Vpoly(a, b), d = derive(V);
  const head = schachtelHead(a, b, ctx);
  const x1 = p.x1, x2 = p.x2, lim = Math.min(a, b) / 2;
  const s1 = step("Bilde V′.", [...head, disp(`V(x)=${polyTex(V)}`), text("V′(x) = ", tv(pinV(d), "x", { mistakes: mistT(V, "x") }))], `V hat Grad ${V.length - 1}. Welcher Exponent wird beim Ableiten zum Faktor?`, `V′(x) = ${polyTextV(d, "x")}.`, [wlShow("Skizze", `Die Skizze zeigt den Karton (${a} cm × ${b} cm) mit den herausgeschnittenen Quadraten der Seite x.`, [pappeFig(a, b)]), wl("Ableiten", "Exponent als Faktor, Exponent um 1 kleiner.", fxV("V'", d, "x"))]);
  const s2 = step("Löse V′(x) = 0.", [disp(`V(x)=${polyTex(V)}\\qquad V'(x)=${polyTex(d)}`), lm([x1, x2], { lead: "x =", mistakes: [{ value: -x1, message: "Prüfe die Vorzeichen: Beide Lösungen sind positiv.", why: "Du hast das Vorzeichen der Lösung vertauscht.", next: "Setze die Lösung in V′ ein: Kommt 0 heraus?", code: "k11.nullfaktor" }] })],
    `V hat Grad ${V.length - 1}. Welcher Faktor steckt in allen Summanden von V′?`, `x = ${fmt(x1)} und x = ${fmt(x2)}.`, [wl("Teilen", `${polyTextV(d, "x")} = 0 durch 4: ${polyTextV(d.map((c) => c / 4), "x")} = 0.`), wl("Lösen", `x = ${fmt(x1)} oder x = ${fmt(x2)}.`)]);
  const { opts, ai } = schachtelOptions(rng, [`x = ${fmt(x1)}`, `x = ${fmt(x2)}`], 0);
  const s3 = step("Welche Lösung passt zur Schachtel?", [...head.slice(0, 1), text(`Lösungen: x = ${fmt(x1)} und x = ${fmt(x2)}.`), text("Die Schachtel hat die Höhe ", selFixed(opts, ai, (i) => `Bei ${opts[i]} wäre eine Seite der Grundfläche nicht mehr positiv: ${Math.min(a, b)} − 2 · ${opts[i].slice(4)} ist ${fmt(Math.min(a, b) - 2 * Number(opts[i].slice(4)))}.`, { tag: "zu groß", code: "k11.def-bereich" }), " cm.")],
    `Von jeder Seite werden zweimal x abgeschnitten: Wie groß darf x höchstens sein? Die kürzere Seite ist ${Math.min(a, b)} cm.`, `x = ${fmt(x1)}.`, [wl("Bereich", `0 < x < ${fmt(lim)}.`), wl("Schluss", `x = ${fmt(x1)} liegt darin, x = ${fmt(x2)} nicht.`)]);
  const Vm = at(V, x1);
  const s4 = step("Berechne das größte Volumen.", [text(`x = ${fmt(x1)} cm.`), text("V = ", nn(Vm, numMist(Vm, [[at(V, x2), `Die Lösung x = ${fmt(x2)} gehört nicht zur Schachtel.`, "Du hast die unzulässige Lösung eingesetzt.", `Setze x = ${fmt(x1)} ein.`, "k11.def-bereich"], [at(d, x1), "Das ist V′, nicht V.", "Du hast x in V′ eingesetzt.", "Setze x in V(x) ein.", "k11.f-statt-fs"]]), { unit: "cm³" }))],
    `Setze x = ${fmt(x1)} in V(x) ein.`, `V = ${fmt(Vm)} cm³.`, [wl("Einsetzen", `V(${fmt(x1)}) = ${fmt(x1)} cm · ${fmt(a - 2 * x1)} cm · ${fmt(b - 2 * x1)} cm = ${fmt(Vm)} cm³.`)]);
  return { context: "sch1-" + ctx, steps: [
    { ...s1, hintRetry: `${firstDerivStep(V)} Leite die übrigen Summanden genauso ab.` },
    { ...s2, hintRetry: `In V′(x) = ${polyTextV(d, "x")} = 0 sind die drei Zahlen ${fmt(d[2])}, ${fmt(d[1])} und ${fmt(d[0])}. Setze sie in die Lösungsformel ein.` },
    { ...s3, hintRetry: `Bei der kürzeren Seite ${Math.min(a, b)} cm wird 2x abgezogen. Sie ist 0, wenn x = ${fmt(lim)} ist.` },
    { ...s4, hintRetry: `Setze x = ${fmt(x1)} cm in V(x) = ${polyTextV(V, "x")} ein. Die Grundseiten sind dann ${fmt(a - 2 * x1)} cm und ${fmt(b - 2 * x1)} cm.` },
  ] };
}

function schachtel2(rng: Rng) {
  const p = pick(rng, PAPPEN.filter((q) => q.a <= 48)), flip = coin(rng);
  const a = flip ? p.b : p.a, b = flip ? p.a : p.b;
  const ctx = schCtx(rng, a, b);
  const V = Vpoly(a, b), d = derive(V);
  const head = schachtelHead(a, b, ctx);
  const x1 = p.x1, x2 = p.x2, lim = Math.min(a, b) / 2;
  const s1 = step("Stelle die Volumenformel auf.", [...head, text("V(x) = ", tf(`x(${a}-2x)(${b}-2x)`, { mistakes: [
    { term: `x(${a}-x)(${b}-x)`, message: "An jeder Seite wird x zweimal abgeschnitten: Wie lang ist die Grundseite dann?", tag: "nur einmal x", code: "k11.nb-umstellen", why: "Du hast nur einmal x abgezogen." },
    { term: `(${a}-2x)(${b}-2x)`, message: "Das ist die Grundfläche. Das Volumen ist Grundfläche mal Höhe.", tag: "Höhe vergessen", code: "k11.zielgroesse-falsch", why: "Du hast die Höhe x nicht mit multipliziert." }], fraction: true }))],
    `Von ${a} cm und ${b} cm wird je 2x abgeschnitten; die Höhe ist x. Wie lautet V(x)?`, `V(x) = x(${a} − 2x)(${b} − 2x).`, [wlShow("Skizze", `Die Skizze zeigt den Karton (${a} cm × ${b} cm) mit den herausgeschnittenen Quadraten der Seite x.`, [pappeFig(a, b)]), wl("Grundfläche", `Länge ${a} − 2x, Breite ${b} − 2x.`), wl("Volumen", `V(x) = x(${a} − 2x)(${b} − 2x).`)]);
  const s2 = step("Bestimme den Definitionsbereich.", [...head.slice(0, 1), disp(`V(x)=x(${a}-2x)(${b}-2x)`), text("Es gilt 0 < x < ", nn(lim, numMist(lim, [[Math.min(a, b), "Von beiden Seiten werden x abgeschnitten: Die Seite muss größer als 2x bleiben.", "Du hast die ganze Seite genommen.", "Wann wird die kürzere Seite gleich 0?", "k11.def-bereich"], [Math.max(a, b) / 2, "Die kürzere Seite begrenzt x.", "Du hast die längere Seite genommen.", "Welche Seite wird zuerst 0?", "k11.def-bereich"]]), { unit: "cm" }))],
    `Von ${Math.min(a, b)} cm werden 2x abgeschnitten. Wann wird diese Seite gleich 0?`, `0 < x < ${fmt(lim)}.`, [wl("Bedingung", `${Math.min(a, b)} − 2x > 0 ergibt x < ${fmt(lim)}.`)]);
  const s3 = step("Löse V′(x) = 0.", [disp(`V(x)=${polyTex(V)}`), lm([x1, x2], { lead: "x =", mistakes: [{ value: -x1, message: "Prüfe die Vorzeichen: Beide Lösungen sind positiv.", why: "Du hast das Vorzeichen der Lösung vertauscht.", next: "Setze die Lösung in V′ ein: Kommt 0 heraus?", code: "k11.nullfaktor" }] })],
    `V hat Grad ${V.length - 1}. Welcher Faktor steckt in allen Summanden von V′?`, `x = ${fmt(x1)} und x = ${fmt(x2)}.`, [wl("Ableiten", `V′(x) = ${polyTextV(d, "x")}.`, fxV("V'", d, "x")), wl("Lösen", `x = ${fmt(x1)} oder x = ${fmt(x2)}.`)]);
  const { opts, ai } = schachtelOptions(rng, [`x = ${fmt(x1)}`, `x = ${fmt(x2)}`], 0);
  const s4 = step("Welche Lösung passt zur Schachtel?", [text(`Bereich: 0 < x < ${fmt(lim)}; Lösungen von V′(x) = 0: x = ${fmt(x1)} und x = ${fmt(x2)}.`), text("Die Schachtel hat die Höhe ", selFixed(opts, ai, () => `Diese Lösung liegt nicht im Bereich 0 < x < ${fmt(lim)}.`, { tag: "außerhalb", code: "k11.def-bereich" }), " cm.")],
    `Prüfe beide Lösungen am Bereich: Welche liegt zwischen 0 und ${fmt(lim)}?`, `x = ${fmt(x1)}.`, [wl("Bereich", `0 < x < ${fmt(lim)}: Nur x = ${fmt(x1)} liegt darin.`)]);
  const Vm = at(V, x1);
  const s5 = step("Berechne das größte Volumen.", [text(`x = ${fmt(x1)} cm.`), text("V = ", nn(Vm, numMist(Vm, [[at(V, x2), `Die Lösung x = ${fmt(x2)} gehört nicht zur Schachtel.`, "Du hast die unzulässige Lösung eingesetzt.", `Setze x = ${fmt(x1)} ein.`, "k11.def-bereich"], [at(d, x1), "Das ist V′, nicht V.", "Du hast x in V′ eingesetzt.", "Setze x in V(x) ein.", "k11.f-statt-fs"]]), { unit: "cm³" }))],
    `Setze x = ${fmt(x1)} in V(x) ein.`, `V = ${fmt(Vm)} cm³.`, [wl("Einsetzen", `V(${fmt(x1)}) = ${fmt(x1)} cm · ${fmt(a - 2 * x1)} cm · ${fmt(b - 2 * x1)} cm = ${fmt(Vm)} cm³.`)]);
  return { context: "sch2-" + ctx, steps: [
    { ...s1, hintRetry: `Von jeder Grundseite gehen an beiden Enden x ab. Die Seite mit ${a} cm ist dann ${a} − 2x lang; die andere rechnest du genauso.` },
    { ...s2, hintRetry: `Die kürzere Seite ist ${Math.min(a, b)} cm. Sie bleibt positiv, solange 2x kleiner als ${Math.min(a, b)} ist.` },
    { ...s3, hintRetry: `In V′(x) = ${polyTextV(d, "x")} = 0 sind die drei Zahlen ${fmt(d[2])}, ${fmt(d[1])} und ${fmt(d[0])}. Setze sie in die Lösungsformel ein.` },
    { ...s4, hintRetry: `Der Bereich endet bei x = ${fmt(lim)}. Prüfe, welche der beiden Lösungen kleiner ist.` },
    { ...s5, hintRetry: `Setze x = ${fmt(x1)} cm in V(x) = ${polyTextV(V, "x")} ein. Die Grundseiten sind dann ${fmt(a - 2 * x1)} cm und ${fmt(b - 2 * x1)} cm.` },
  ] };
}

const r1 = (x: number) => Math.round(x * 10 + 1e-9) / 10;
function schachtel3(rng: Rng) {
  const cand = retry(() => {
    const a = randInt(rng, 14, 40), b = randInt(rng, 10, 30);
    if (Math.abs(a - b) < 2) return null;
    const D = a * a - a * b + b * b;
    const r = Math.sqrt(D);
    if (Number.isInteger(r)) return null;
    const x1 = ((a + b) - r) / 6, x2 = ((a + b) + r) / 6;
    const lim = Math.min(a, b) / 2;
    if (!(x1 > 0 && x1 < lim && x2 > lim)) return null;
    const tie = (x: number) => Math.abs(Math.abs(x * 10 - Math.trunc(x * 10)) - 0.5) < 0.04;
    if (tie(x1) || tie(x2)) return null;
    const V = Vpoly(a, b);
    if (Math.round(at(V, x1)) !== Math.round(at(V, r1(x1)))) return null;
    if (Math.abs(at(V, x1) - Math.trunc(at(V, x1)) - 0.5) < 0.05) return null;
    return { a, b, x1, x2, lim, V };
  });
  const { a, b, x1, x2, lim, V } = cand;
  const d = derive(V);
  const ctx = schCtx(rng, a, b);
  const head = schachtelHead(a, b, ctx);
  const s1 = step("Stelle die Volumenformel auf.", [...head, text("V(x) = ", tf(`x(${a}-2x)(${b}-2x)`, { mistakes: [
    { term: `x(${a}-x)(${b}-x)`, message: "An jeder Seite wird x zweimal abgeschnitten: Wie lang ist die Grundseite dann?", tag: "nur einmal x", code: "k11.nb-umstellen", why: "Du hast nur einmal x abgezogen." },
    { term: `(${a}-2x)(${b}-2x)`, message: "Das ist die Grundfläche. Das Volumen ist Grundfläche mal Höhe.", tag: "Höhe vergessen", code: "k11.zielgroesse-falsch", why: "Du hast die Höhe x nicht mit multipliziert." }], fraction: true }))],
    `Von ${a} cm und ${b} cm wird je 2x abgeschnitten; die Höhe ist x. Wie lautet V(x)?`, `V(x) = x(${a} − 2x)(${b} − 2x).`, [wlShow("Skizze", `Die Skizze zeigt den Karton (${a} cm × ${b} cm) mit den herausgeschnittenen Quadraten der Seite x.`, [pappeFig(a, b)]), wl("Grundfläche", `Länge ${a} − 2x, Breite ${b} − 2x.`), wl("Volumen", `V(x) = x(${a} − 2x)(${b} − 2x).`)]);
  const s2 = step("Bilde V′.", [disp(`V(x)=${polyTex(V)}`), text("V′(x) = ", tv(pinV(d), "x", { mistakes: mistT(V, "x") }))], `V hat Grad ${V.length - 1}. Welcher Exponent wird beim Ableiten zum Faktor?`, `V′(x) = ${polyTextV(d, "x")}.`, [wl("Ableiten", "Exponent als Faktor, Exponent um 1 kleiner.", fxV("V'", d, "x"))]);
  const s3 = step("Löse V′(x) = 0 auf Zehntel.", [disp(`V'(x)=${polyTex(d)}`), lm([x1, x2], { lead: "x =", round: 1, decimal: true, mistakes: [{ value: -x1, message: "Beide Lösungen sind positiv: Prüfe das Vorzeichen in der Lösungsformel.", why: "Du hast das Vorzeichen der Lösung vertauscht.", next: "Setze die Lösung in V′ ein: Kommt (fast) 0 heraus?", code: "k11.nullfaktor" }] })],
    `Welche Lösungsformel liefert x? Setze a, b und c aus ${polyTextV(d, "x")} = 0 ein.`, `x ≈ ${fmt(r1(x1))} und x ≈ ${fmt(r1(x2))}.`, [wl("Lösungsformel", `x = (${a + b} ± √${a * a - a * b + b * b}) / 6.`), wl("Ergebnis", `x₁ ≈ ${fmt(r1(x1))}, x₂ ≈ ${fmt(r1(x2))}.`)]);
  const { opts, ai } = schachtelOptions(rng, [fmt(r1(x1)), fmt(r1(x2))], 0);
  const s4 = step("Welche Lösung passt zur Schachtel?", [text(`Bereich: 0 < x < ${fmt(lim)}. Lösungen: x ≈ ${fmt(r1(x1))} und x ≈ ${fmt(r1(x2))}.`), text("Die Schachtel hat die Höhe ", selFixed(opts, ai, () => `Diese Lösung liegt nicht im Bereich 0 < x < ${fmt(lim)}.`, { tag: "außerhalb", code: "k11.def-bereich" }), " cm.")],
    `Der Bereich ist 0 < x < ${fmt(lim)}. Welche der beiden Lösungen liegt darin?`, `x ≈ ${fmt(r1(x1))}.`, [wl("Bereich", `0 < x < ${fmt(lim)}: Nur x ≈ ${fmt(r1(x1))} liegt darin.`)]);
  const Vm = at(V, x1);
  const s5 = step("Berechne das größte Volumen auf ganze cm³.", [text(`x ≈ ${fmt(r1(x1))} cm.`), text("V ≈ ", nn(Vm, numMist(Math.round(Vm), [[Math.round(at(V, x2)), `Die Lösung x ≈ ${fmt(r1(x2))} gehört nicht zur Schachtel.`, "Du hast die unzulässige Lösung eingesetzt.", "Setze die zulässige Lösung ein.", "k11.def-bereich"], [Math.round(at(d, x1)), "Das ist V′, nicht V.", "Du hast x in V′ eingesetzt.", "Setze x in V(x) ein.", "k11.f-statt-fs"]]), { unit: "cm³", round: 0 }))],
    `Setze x ≈ ${fmt(r1(x1))} in V(x) ein und runde auf ganze $\\text{cm}^3$.`, `V ≈ ${fmt(Math.round(Vm))} cm³.`, [wl("Einsetzen", `Mit dem ungerundeten x ≈ ${fmt(Math.round(x1 * 1000) / 1000)} cm: V ≈ ${fmt(Math.round(Vm * 10) / 10)} cm³.`), wl("Runden", `Auf ganze $\\text{cm}^3$: ${fmt(Math.round(Vm))} cm³.`)]);
  return { context: "sch3-" + ctx, steps: [
    { ...s1, hintRetry: `Von jeder Grundseite gehen an beiden Enden x ab. Die Seite mit ${a} cm ist dann ${a} − 2x lang; die andere rechnest du genauso.` },
    { ...s2, hintRetry: `${firstDerivStep(V)} Leite die übrigen Summanden genauso ab.` },
    { ...s3, hintRetry: `In V′(x) = ${polyTextV(d, "x")} = 0 sind die drei Zahlen ${fmt(d[2])}, ${fmt(d[1])} und ${fmt(d[0])}. Setze sie in die Lösungsformel ein.` },
    { ...s4, hintRetry: `Der Bereich endet bei x = ${fmt(lim)}. Prüfe, welche der beiden Lösungen darunter liegt.` },
    { ...s5, hintRetry: `Setze x ≈ ${fmt(r1(x1))} cm in V(x) ein. Die Grundseiten sind dann etwa ${fmt(r1(a - 2 * x1))} cm und ${fmt(r1(b - 2 * x1))} cm.` },
  ] };
}
extremwert2Blocks.push(blk("extremwert-schachtel", (level, rng) => (level === 1 ? schachtel1(rng) : level === 2 ? schachtel2(rng) : schachtel3(rng))));

// ===========================================================================
// 39. extremwert-oberflaeche-koerper

const OFFEN_CTX = ["Aquarium", "Sandkasten", "Regentonne", "Schachtel", "Kiste"];
const DECKEL_CTX = ["Verpackung", "Kiste", "Behälter", "Transportbox"];
/** passende Sachkontexte je Größe (Seite x in dm): kleine Körper Schachtel/Kiste, große Sandkasten/Regentonne */
const OFFEN_BY_X: Record<number, string[]> = { 2: ["Schachtel", "Kiste"], 3: ["Schachtel", "Stiftebox"], 4: ["Schachtel", "Kiste", "Aquarium"], 5: ["Aquarium", "Kiste"], 6: ["Aquarium", "Kiste"], 7: ["Aquarium", "Zisterne"], 8: ["Aquarium", "Regentonne", "Sandkasten"], 9: ["Regentonne", "Zisterne"], 10: ["Regentonne", "Sandkasten"], 12: ["Sandkasten", "Regentonne"], 14: ["Sandkasten", "Zisterne", "Futtertrog"] };
const quader = (labels: true | false | { a: string; b: string; c: string } = true, open = false): Content => ({ t: "figure", width: 12, height: 8, items: [{ k: "cuboid", at: [2.5, 2], a: 5, b: 5, c: 4, ...(labels ? { labels: labels === true ? { a: "x", b: "x", c: "h" } : labels } : {}), ...(open ? { open: true } : {}) }] });

/** Oberfläche offen: O = x² + 4V/x, V = x*³/2; Deckel: O = 2x² + 4V/x, V = x*³ */
function koerper(rng: Rng, lid: boolean, xs?: number[]) {
  const x0 = pick(rng, xs ?? (lid ? [2, 3, 4, 5, 6, 7, 8] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14]));
  const V = lid ? x0 ** 3 : (x0 ** 3) / 2;
  const O: (x: number) => number = (x) => (lid ? 2 : 1) * x * x + (4 * V) / x;
  return { x0, V, O, h: V / (x0 * x0), ctx: pick(rng, lid ? DECKEL_CTX : OFFEN_BY_X[x0] ?? OFFEN_CTX) };
}
const dimTxt = (lid: boolean, ctx: string, V: number, rng: Rng) => pick(rng, [
  `${ein(ctx)}${lid ? " mit Deckel" : " ohne Deckel"} hat eine quadratische Grundfläche (Seite x) und die Höhe h. Das Volumen beträgt ${fmt(V)} dm³. Die Oberfläche soll möglichst klein sein.`,
  `${ein(ctx)}${lid ? " mit Deckel" : " ohne Deckel"} mit dem Volumen ${fmt(V)} dm³ hat eine quadratische Grundfläche (Seite x) und die Höhe h. Es soll möglichst wenig Material verbraucht werden.`,
  `Für ${akk(ctx)}${lid ? " mit Deckel" : " ohne Deckel"} gilt: quadratische Grundfläche (Seite x), Höhe h, Volumen ${fmt(V)} dm³. Gesucht sind die Maße mit der kleinsten Oberfläche.`,
]);

function obf1(rng: Rng) {
  const { x0, V, h, ctx } = koerper(rng, false);
  const head: Content[] = [text(dimTxt(false, ctx, V, rng)), quader(true, true)];
  const d4 = 4 * V;
  const O1 = `x²+${d4}/x`;
  const s1 = step("Bilde O′.", [...head, text(`Zielfunktion: O(x) = x² + ${fmt(d4)}/x.`), text("O′(x) = ", tv(`2x-${d4}/x²`, "x", { mistakes: [
    { term: `2x+${d4}/x²`, message: `Bei ${fmt(d4)}/x = ${fmt(d4)}x⁻¹ wird der Exponent −1 zu −2 und der Faktor ${fmt(d4)} wird negativ.`, tag: "Vorzeichen", code: "k11.ableitung-potenz", why: "Du hast das Vorzeichen beim Ableiten von x⁻¹ nicht beachtet." },
    { term: `2x-${d4}/x`, message: "Der Exponent von x im Nenner wird größer: aus 1/x wird 1/x².", tag: "Exponent nicht gesenkt", code: "k11.ableitung-exponent", why: "Du hast den Bruchterm nicht richtig abgeleitet." },
    { term: `2x+${d4}`, message: "Der Bruchterm verschwindet nicht beim Ableiten. Schreibe ihn als Potenz mit negativem Exponenten.", tag: "Bruch", code: "k11.ableitung-bruch", why: "Du hast den Bruchterm wie eine Konstante behandelt." }], fraction: true }))],
    `In O(x) = x² + ${fmt(d4)}/x: Welcher Exponent von x steht im Bruch?`, `O′(x) = 2x − ${fmt(d4)}/x².`, [wlShow("Skizze", "Der offene Körper hat die quadratische Grundfläche x · x und die Höhe h.", [quader(true, true)]), wl("Umschreiben", `${fmt(d4)}/x = ${fmt(d4)} · x⁻¹.`), wl("Ableiten", `O′(x) = 2x − ${fmt(d4)} · x⁻² = 2x − ${fmt(d4)}/x².`)]);
  const s2 = step("Löse O′(x) = 0.", [disp(`O'(x)=2x-\\frac{${d4}}{x^{2}}`), text("O′(x) = 0 ergibt x = ", nn(x0, numMist(x0, [[x0 ** 2, "Aus x³ = " + fmt(x0 ** 3) + " folgt x durch die dritte Wurzel.", "Du hast x² statt x angegeben.", "Ziehe die dritte Wurzel.", "k11.wurzel"], [(x0 ** 3) / 2, "Du musst noch die dritte Wurzel ziehen.", "Du hast x³ angegeben.", "Ziehe die dritte Wurzel.", "k11.wurzel"]]), { unit: "dm" }))],
    `In O′(x) = 2x − ${fmt(d4)}/x² = 0: Womit multiplizierst du die Gleichung?`, `x = ${fmt(x0)} dm.`, [wl("Umformen", `2x = ${fmt(d4)}/x² ergibt x³ = ${fmt(d4 / 2)}.`), wl("Dritte Wurzel", `x = ${fmt(x0)}.`)]);
  const s3 = step("Berechne die Höhe.", [text(`x = ${fmt(x0)} dm; x² · h = ${fmt(V)}.`), text("h = ", nn(h, numMist(h, [[x0, "Das Volumen ist Grundfläche mal Höhe: x² · h = " + fmt(V) + ".", "Du hast x als Höhe genommen.", "Stelle x² · h = V nach h um.", "k11.nb-umstellen"], [V / x0, "Teile durch die Grundfläche x², nicht durch x.", "Du hast nur durch x geteilt.", "Teile durch x².", "k11.nb-umstellen"]]), { unit: "dm" }))],
    `Bei x = ${fmt(x0)} dm: Was ergibt x², und wie groß ist dann h = ${fmt(V)}/x²?`, `h = ${fmt(h)} dm.`, [wl("Einsetzen", `h = ${fmt(V)} / ${fmt(x0 * x0)} = ${fmt(h)}.`)]);
  const Om = x0 * x0 + 4 * x0 * h;
  const s4 = step("Berechne die kleinste Oberfläche.", [text(`x = ${fmt(x0)} dm, h = ${fmt(h)} dm.`), text("O = ", nn(Om, numMist(Om, [[2 * x0 * x0 + 4 * x0 * h, "Der Körper hat keinen Deckel: Es gibt nur einen Boden.", "Du hast auch einen Deckel gezählt.", "Boden und vier Seitenflächen.", "k11.oberflaeche"], [x0 * x0, "Zur Oberfläche gehören auch die vier Seitenflächen.", "Du hast nur den Boden berechnet.", "Addiere die vier Seitenflächen.", "k11.oberflaeche"]]), { unit: "dm²" }))],
    `Bei x = ${fmt(x0)} dm und h = ${fmt(h)} dm: Was ergibt der Boden, was eine Seitenfläche?`, `O = ${fmt(Om)} dm².`, [wl("Teile", `Boden ${fmt(x0 * x0)}, vier Seiten je ${fmt(x0 * h)}.`), wl("Summe", `O = ${fmt(x0 * x0)} + 4 · ${fmt(x0 * h)} = ${fmt(Om)}.`)]);
  void O1;
  return { context: "obf1-" + ctx, steps: [
    { ...s1, hintRetry: `Schreibe ${fmt(d4)}/x als ${fmt(d4)} · x⁻¹. Beim Ableiten wird der Exponent −1 zu −2.` },
    { ...s2, hintRetry: `Multipliziere 2x − ${fmt(d4)}/x² = 0 mit x²: 2x³ = ${fmt(d4)}. Teile dann durch 2 und ziehe die dritte Wurzel.` },
    { ...s3, hintRetry: `Die Grundfläche ist x² = ${fmt(x0 * x0)} dm². Teile das Volumen ${fmt(V)} dm³ durch diese Grundfläche.` },
    { ...s4, hintRetry: `Der Boden allein hat ${fmt(x0 * x0)} dm², eine Seitenfläche ${fmt(x0 * h)} dm². Zähle einen Boden und vier Seiten zusammen.` },
  ] };
}

function obf2(rng: Rng) {
  const { x0, V, h, ctx } = koerper(rng, false);
  const head: Content[] = [text(dimTxt(false, ctx, V, rng)), quader(true, true)];
  const d4 = 4 * V;
  const s1 = step("Drücke h durch x aus.", [...head, text("h = ", tv(`${fmt(V)}/x²`, "x", { mistakes: [
    { term: `${fmt(V)}/x`, message: "Das Volumen ist Grundfläche mal Höhe: x² · h = V.", tag: "Grundfläche falsch", code: "k11.nb-umstellen", why: "Du hast die Grundfläche x statt x² genommen." },
    { term: `${fmt(V)}x²`, message: "Um h zu erhalten, musst du durch die Grundfläche teilen.", tag: "multipliziert", code: "k11.nb-umstellen", why: "Du hast mit x² multipliziert statt dividiert." }], fraction: true }))],
    `Das Volumen ist ${fmt(V)} dm³. Welche Grundfläche hat der Körper mit Seite x?`, `h = ${fmt(V)}/x².`, [wlShow("Skizze", "Der offene Körper hat die quadratische Grundfläche x · x und die Höhe h.", [quader(true, true)]), wl("Volumen", `x² · h = ${fmt(V)}.`), wl("Umstellen", `h = ${fmt(V)}/x².`)]);
  const s2 = step("Bilde die Zielfunktion.", [...head.slice(0, 1), text(`Boden x², vier Seitenflächen je x · h; h = ${fmt(V)}/x².`), text("O(x) = ", tv(`x²+${d4}/x`, "x", { mistakes: [
    { term: `x²+${2 * V}/x`, message: "Es gibt vier Seitenflächen, jede hat den Inhalt x · h.", tag: "zwei Seiten", code: "k11.nb-umstellen", why: "Du hast nur zwei Seitenflächen gezählt." },
    { term: `2x²+${d4}/x`, message: "Der Körper hat keinen Deckel: Es gibt nur einen Boden.", tag: "Deckel", code: "k11.oberflaeche", why: "Du hast Boden und Deckel gezählt." }], fraction: true }))],
    `Boden x², vier Seiten je x · h, V = ${fmt(V)} dm³. Was ergibt 4 · x · h?`, `O(x) = x² + ${fmt(d4)}/x.`, [wl("Teile", "Boden x², vier Seiten je x · h."), wl("Einsetzen", `4 · x · ${fmt(V)}/x² = ${fmt(d4)}/x.`)]);
  const s3 = step("Bilde O′.", [disp(`O(x)=x^{2}+\\frac{${d4}}{x}`), text("O′(x) = ", tv(`2x-${d4}/x²`, "x", { mistakes: [
    { term: `2x+${d4}/x²`, message: `Bei ${fmt(d4)}/x = ${fmt(d4)}x⁻¹ wird der Exponent −1 zu −2 und der Faktor wird negativ.`, tag: "Vorzeichen", code: "k11.ableitung-potenz", why: "Du hast das Vorzeichen beim Ableiten von x⁻¹ nicht beachtet." },
    { term: `2x-${d4}/x`, message: "Der Exponent im Nenner wird größer: aus 1/x wird 1/x².", tag: "Exponent nicht gesenkt", code: "k11.ableitung-exponent", why: "Du hast den Bruchterm nicht richtig abgeleitet." }], fraction: true }))],
    `In O(x) = x² + ${fmt(d4)}/x: Welcher Exponent von x steht im Bruch?`, `O′(x) = 2x − ${fmt(d4)}/x².`, [wl("Ableiten", `O′(x) = 2x − ${fmt(d4)} · x⁻² = 2x − ${fmt(d4)}/x².`)]);
  const s4 = step("Löse O′(x) = 0.", [disp(`O'(x)=2x-\\frac{${d4}}{x^{2}}`), text("O′(x) = 0 ergibt x = ", nn(x0, numMist(x0, [[x0 ** 2, "Aus x³ = " + fmt(x0 ** 3) + " folgt x durch die dritte Wurzel.", "Du hast x² statt x angegeben.", "Ziehe die dritte Wurzel.", "k11.wurzel"]]), { unit: "dm" }))],
    `In O′(x) = 2x − ${fmt(d4)}/x² = 0: Womit multiplizierst du die Gleichung?`, `x = ${fmt(x0)} dm.`, [wl("Umformen", `x³ = ${fmt(d4 / 2)}.`), wl("Dritte Wurzel", `x = ${fmt(x0)}.`)]);
  const s5 = step("Prüfe, ob es ein Minimum ist.", [disp(`O''(x)=2+\\frac{${2 * d4}}{x^{3}}`), text(`Bei x = ${fmt(x0)} ist O″(x) `, selShuf(rng, ["größer als 0", "kleiner als 0", "gleich 0"], 0, (o) => o === "gleich 0" ? "Setze x = " + fmt(x0) + " in O″ ein: Beide Summanden sind positiv." : "Beide Summanden von O″ sind bei x > 0 positiv.", { tag: "Vorzeichen", code: "k11.f2-vorzeichen" }), ", also ein ", selShuf(rng, ["Minimum", "Maximum", "keine Aussage"], 0, (o) => o === "keine Aussage" ? "O″ ist nicht 0, also liefert das Kriterium eine Aussage." : "O″ > 0 heißt Linkskurve, also Minimum.", { tag: "Art", code: "k11.art-vertauscht" }), ".")],
    "Setze x = " + fmt(x0) + " in O″ ein. Was sagt das Vorzeichen?", "O″ > 0: Minimum.", [wl("Zweite Ableitung", `O″(${fmt(x0)}) = 2 + ${fmt(2 * d4)}/${fmt(x0 ** 3)} = ${fmt(2 + (2 * d4) / x0 ** 3)} > 0.`), wl("Schluss", "O″ > 0 heißt Minimum.")]);
  const Om = x0 * x0 + 4 * x0 * h;
  const s6 = step("Gib Maße und Oberfläche an.", [text(`x = ${fmt(x0)} dm; h = ${fmt(V)}/x².`), text("x = ", nn(x0, numMist(x0, []), { unit: "dm" }), ", h = ", nn(h, numMist(h, [[x0, "Setze x in h = " + fmt(V) + "/x² ein.", "Du hast x noch einmal genommen.", "Rechne h aus.", "k11.nur-x"]]), { unit: "dm" }), ", O = ", nn(Om, numMist(Om, [[2 * x0 * x0 + 4 * x0 * h, "Es gibt keinen Deckel.", "Du hast auch einen Deckel gezählt.", "Boden und vier Seiten.", "k11.oberflaeche"]]), { unit: "dm²" }))],
    `Bei x = ${fmt(x0)} dm: Was ergibt h = ${fmt(V)}/x², und welche Flächen zählst du für O?`, `x = ${fmt(x0)} dm, h = ${fmt(h)} dm, O = ${fmt(Om)} dm².`, [wl("Höhe", `h = ${fmt(V)}/${fmt(x0 * x0)} = ${fmt(h)}.`), wl("Oberfläche", `O = ${fmt(x0 * x0)} + 4 · ${fmt(x0)} · ${fmt(h)} = ${fmt(Om)}.`)]);
  return { context: "obf2-" + ctx, steps: [
    { ...s1, hintRetry: `Das Volumen ist Grundfläche mal Höhe: x² · h = ${fmt(V)}. Teile beide Seiten durch x².` },
    { ...s2, hintRetry: `Der Boden ist x², dazu vier Seitenflächen je x · h. Setze h = ${fmt(V)}/x² ein und kürze ein x.` },
    { ...s3, hintRetry: `Aus x² wird 2x. Bei ${fmt(d4)}/x = ${fmt(d4)} · x⁻¹ wird der Exponent −1 zu −2.` },
    { ...s4, hintRetry: `Multipliziere 2x − ${fmt(d4)}/x² = 0 mit x²: 2x³ = ${fmt(d4)}. Ziehe dann die dritte Wurzel.` },
    { ...s5, hintRetry: `Setze x = ${fmt(x0)} dm in O″(x) = 2 + ${fmt(2 * d4)}/x³ ein. Prüfe dann das Vorzeichen der beiden Summanden.` },
    { ...s6, hintRetry: `Setze x = ${fmt(x0)} dm in h = ${fmt(V)}/x² ein. Danach zählst du Boden und vier Seiten für O.` },
  ] };
}

function obf3a(rng: Rng) {
  const { x0, V, h, ctx } = koerper(rng, true);
  const head: Content[] = [text(dimTxt(true, ctx, V, rng)), quader()];
  const d4 = 4 * V;
  const s1 = step("Bilde die Zielfunktion O(x).", [...head, text("O(x) = ", tv(`2x²+${d4}/x`, "x", { mistakes: [
    { term: `x²+${d4}/x`, message: "Der Körper hat einen Deckel: Boden und Deckel, also 2x².", tag: "Deckel vergessen", code: "k11.oberflaeche", why: "Du hast nur eine Grundfläche gezählt." },
    { term: `2x²+${2 * V}/x`, message: "Es gibt vier Seitenflächen, jede hat den Inhalt x · h.", tag: "zwei Seiten", code: "k11.nb-umstellen", why: "Du hast nur zwei Seitenflächen gezählt." },
    { term: `2x²+${d4}/x²`, message: "Bei x · h mit h = V/x² bleibt im Nenner nur x.", tag: "Potenz", code: "k11.nb-umstellen", why: "Du hast x · h falsch gekürzt." }], fraction: true }))],
    `Das Volumen ist ${fmt(V)} dm³. Welchen Term ergibt h = V/x² in der Oberfläche?`, `O(x) = 2x² + ${fmt(d4)}/x.`, [wlShow("Skizze", "Der Körper mit Deckel hat die quadratische Grundfläche x · x und die Höhe h.", [quader()]), wl("Höhe", `h = ${fmt(V)}/x².`), wl("Oberfläche", `O = 2x² + 4 · x · h = 2x² + ${fmt(d4)}/x.`)]);
  const s2 = step("Bilde O′.", [disp(`O(x)=2x^{2}+\\frac{${d4}}{x}`), text("O′(x) = ", tv(`4x-${d4}/x²`, "x", { mistakes: [
    { term: `4x+${d4}/x²`, message: `Bei ${fmt(d4)}/x = ${fmt(d4)}x⁻¹ wird der Exponent −1 zu −2 und der Faktor wird negativ.`, tag: "Vorzeichen", code: "k11.ableitung-potenz", why: "Du hast das Vorzeichen beim Ableiten von x⁻¹ nicht beachtet." },
    { term: `2x-${d4}/x²`, message: "Bei 2x² wird der Exponent zum Faktor: 2 · 2x = 4x.", tag: "Faktor vergessen", code: "k11.ableitung-potenz", why: "Du hast den Faktor bei 2x² nicht verdoppelt." }], fraction: true }))],
    `In O(x) = 2x² + ${fmt(d4)}/x: Welcher Exponent von x steht im Bruch?`, `O′(x) = 4x − ${fmt(d4)}/x².`, [wl("Ableiten", `O′(x) = 4x − ${fmt(d4)} · x⁻² = 4x − ${fmt(d4)}/x².`)]);
  const s3 = step("Löse O′(x) = 0.", [disp(`O'(x)=4x-\\frac{${d4}}{x^{2}}`), text("O′(x) = 0 ergibt x = ", nn(x0, numMist(x0, [[x0 ** 2, "Aus x³ = " + fmt(x0 ** 3) + " folgt x durch die dritte Wurzel.", "Du hast x² statt x angegeben.", "Ziehe die dritte Wurzel.", "k11.wurzel"]]), { unit: "dm" }))],
    `In O′(x) = 4x − ${fmt(d4)}/x² = 0: Womit multiplizierst du die Gleichung?`, `x = ${fmt(x0)} dm.`, [wl("Umformen", `4x³ = ${fmt(d4)}, also x³ = ${fmt(V)}.`), wl("Dritte Wurzel", `x = ${fmt(x0)}.`)]);
  const Om = 2 * x0 * x0 + 4 * x0 * h;
  const KIND = ["Würfel", "flacher Quader", "hoher Quader"];
  const s4 = step("Berechne die Höhe und beschreibe den Körper.", [text(`x = ${fmt(x0)} dm; x² · h = ${fmt(V)}.`), text("h = ", nn(h, numMist(h, [[V / x0, "Teile durch die Grundfläche x², nicht durch x.", "Du hast nur durch x geteilt.", "Teile durch x².", "k11.nb-umstellen"]]), { unit: "dm" }), ", der Körper ist also ein ", selShuf(rng, KIND, 0, (o) => (o === "flacher Quader" ? "Ein flacher Quader hätte eine kleinere Höhe als die Grundseite." : "Ein hoher Quader hätte eine größere Höhe als die Grundseite."), { tag: "Körperform", code: "k11.koerperform" }), ".")],
    `Bei x = ${fmt(x0)} dm: Was ergibt h = ${fmt(V)}/x², und wie lang ist die Grundseite?`, `h = ${fmt(h)} dm: Würfel.`, [wl("Höhe", `h = ${fmt(V)}/${fmt(x0 * x0)} = ${fmt(h)}.`), wl("Form", "h ist gleich x: alle Kanten gleich lang, ein Würfel.")]);
  const s5 = step("Berechne die kleinste Oberfläche.", [text(`x = ${fmt(x0)} dm, h = ${fmt(h)} dm.`), text("O = ", nn(Om, numMist(Om, [[x0 * x0 + 4 * x0 * h, "Der Körper hat auch einen Deckel.", "Du hast nur einen Boden gezählt.", "Boden und Deckel.", "k11.oberflaeche"], [2 * x0 * x0, "Zur Oberfläche gehören auch die vier Seitenflächen.", "Du hast nur Boden und Deckel berechnet.", "Addiere die vier Seitenflächen.", "k11.oberflaeche"]]), { unit: "dm²" }))],
    `Bei x = ${fmt(x0)} dm: Welche Flächen zählst du für Boden, Deckel und Seiten?`, `O = ${fmt(Om)} dm².`, [wl("Summe", `O = 2 · ${fmt(x0 * x0)} + 4 · ${fmt(x0)} · ${fmt(h)} = ${fmt(Om)}.`)]);
  return { context: "obf3-" + ctx, steps: [
    { ...s1, hintRetry: `Boden und Deckel sind je x², zusammen 2x². Die vier Seiten ergeben 4 · x · h, setze dort h = ${fmt(V)}/x² ein.` },
    { ...s2, hintRetry: `Aus 2x² wird 4x. Bei ${fmt(d4)}/x wird der Exponent −1 zu −2.` },
    { ...s3, hintRetry: `Multipliziere 4x − ${fmt(d4)}/x² = 0 mit x²: 4x³ = ${fmt(d4)}. Teile durch 4 und ziehe die dritte Wurzel.` },
    { ...s4, hintRetry: `Die Grundfläche ist x² = ${fmt(x0 * x0)} dm². Teile das Volumen ${fmt(V)} dm³ durch diese Grundfläche und vergleiche h mit x.` },
    { ...s5, hintRetry: `Boden und Deckel ergeben zusammen ${fmt(2 * x0 * x0)} dm². Eine Seitenfläche ist ${fmt(x0 * h)} dm², davon gibt es vier.` },
  ] };
}
/** Stufe 3, zweite Familie: Quader mit Deckel, Grundfläche x · 2x (h = 4x/3) */
function obf3b(rng: Rng) {
  const x0 = pick(rng, [3, 6]), V = (8 * x0 ** 3) / 3, h = V / (2 * x0 * x0), ctx = pick(rng, DECKEL_CTX);
  const head: Content[] = [text(`${ein(ctx)} mit Deckel hat eine rechteckige Grundfläche (Breite x, Länge 2x) und die Höhe h. Das Volumen beträgt ${fmt(V)} dm³. Die Oberfläche soll möglichst klein sein.`), quader({ a: "x", b: "2x", c: "h" })];
  const t3 = 3 * V;
  const s1 = step("Bilde die Zielfunktion O(x).", [...head, text("O(x) = ", tv(`4x²+${t3}/x`, "x", { mistakes: [
    { term: `2x²+${t3}/x`, message: "Boden und Deckel haben je den Inhalt x · 2x = 2x²: zusammen 4x².", tag: "Grundfläche", code: "k11.oberflaeche", why: "Du hast Boden und Deckel mit x² statt 2x² gezählt." },
    { term: `4x²+${2 * V}/x`, message: "Die vier Seitenflächen sind zweimal x · h und zweimal 2x · h: zusammen 6x · h.", tag: "Seiten", code: "k11.oberflaeche", why: "Du hast die Seitenflächen falsch gezählt." }], fraction: true }))],
    `Das Volumen ist ${fmt(V)} dm³. Welchen Term ergibt h = V/(2x²) in der Oberfläche?`, `O(x) = 4x² + ${fmt(t3)}/x.`, [wlShow("Skizze", "Der Körper mit Deckel hat die Grundfläche x · 2x und die Höhe h.", [quader({ a: "x", b: "2x", c: "h" })]), wl("Höhe", `h = ${fmt(V)}/(2x²).`), wl("Oberfläche", `O = 4x² + 6x · h = 4x² + ${fmt(t3)}/x.`)]);
  const s2 = step("Bilde O′.", [disp(`O(x)=4x^{2}+\\frac{${t3}}{x}`), text("O′(x) = ", tv(`8x-${t3}/x²`, "x", { mistakes: [
    { term: `8x+${t3}/x²`, message: `Bei ${fmt(t3)}/x = ${fmt(t3)}x⁻¹ wird der Exponent −1 zu −2 und der Faktor wird negativ.`, tag: "Vorzeichen", code: "k11.ableitung-potenz", why: "Du hast das Vorzeichen beim Ableiten von x⁻¹ nicht beachtet." }], fraction: true }))],
    `In O(x) = 4x² + ${fmt(t3)}/x: Welcher Exponent von x steht im Bruch?`, `O′(x) = 8x − ${fmt(t3)}/x².`, [wl("Ableiten", `O′(x) = 8x − ${fmt(t3)}/x².`)]);
  const s3 = step("Löse O′(x) = 0.", [disp(`O'(x)=8x-\\frac{${t3}}{x^{2}}`), text("O′(x) = 0 ergibt x = ", nn(x0, numMist(x0, [[x0 ** 3, "Ziehe noch die dritte Wurzel.", "Du hast x³ angegeben.", "Ziehe die dritte Wurzel.", "k11.wurzel"]]), { unit: "dm" }))],
    `In O′(x) = 8x − ${fmt(t3)}/x² = 0: Womit multiplizierst du die Gleichung?`, `x = ${fmt(x0)} dm.`, [wl("Umformen", `8x³ = ${fmt(t3)}, also x³ = ${fmt(t3 / 8)}.`), wl("Dritte Wurzel", `x = ${fmt(x0)}.`)]);
  const KIND2 = ["h ist kleiner als x", "h ist gleich x", "h ist größer als x"];
  const s4 = step("Berechne die Höhe und vergleiche sie mit x.", [text(`x = ${fmt(x0)} dm; 2x² · h = ${fmt(V)}.`), text("h = ", nn(h, numMist(h, [[V / x0, "Teile durch die Grundfläche 2x², nicht durch x.", "Du hast nur durch x geteilt.", "Teile durch 2x².", "k11.nb-umstellen"]]), { unit: "dm" }), ", also ", selShuf(rng, KIND2, 2, (o) => `Vergleiche h mit x = ${fmt(x0)}: ${o} stimmt nicht.`, { tag: "Vergleich", code: "k11.koerperform" }), ".")],
    `Bei x = ${fmt(x0)} dm: Was ergibt h = ${fmt(V)}/(2x²)? Ist h kleiner, gleich oder größer als x?`, `h = ${fmt(h)} dm: ${KIND2[2]}.`, [wl("Höhe", `h = ${fmt(V)}/${fmt(2 * x0 * x0)} = ${fmt(h)}.`)]);
  const Om = 4 * x0 * x0 + 6 * x0 * h;
  const s5 = step("Berechne die kleinste Oberfläche.", [text(`x = ${fmt(x0)} dm, h = ${fmt(h)} dm.`), text("O = ", nn(Om, numMist(Om, [[4 * x0 * x0, "Zur Oberfläche gehören auch die vier Seitenflächen.", "Du hast nur Boden und Deckel berechnet.", "Addiere die vier Seitenflächen.", "k11.oberflaeche"]]), { unit: "dm²" }))],
    `Bei x = ${fmt(x0)} dm: Welche Flächen zählst du für Boden, Deckel und Seiten?`, `O = ${fmt(Om)} dm².`, [wl("Summe", `O = 4 · ${fmt(x0 * x0)} + 6 · ${fmt(x0)} · ${fmt(h)} = ${fmt(Om)}.`)]);
  return { context: "obf3b-" + ctx, steps: [
    { ...s1, hintRetry: `Boden und Deckel haben je die Fläche 2x², zusammen 4x². Die vier Seiten ergeben 6x · h, setze h = ${fmt(V)}/(2x²) ein.` },
    { ...s2, hintRetry: `Aus 4x² wird 8x. Bei ${fmt(t3)}/x wird der Exponent −1 zu −2.` },
    { ...s3, hintRetry: `Multipliziere 8x − ${fmt(t3)}/x² = 0 mit x²: 8x³ = ${fmt(t3)}. Teile durch 8 und ziehe die dritte Wurzel.` },
    { ...s4, hintRetry: `Die Grundfläche ist 2x² = ${fmt(2 * x0 * x0)} dm². Teile das Volumen ${fmt(V)} dm³ durch diese Grundfläche.` },
    { ...s5, hintRetry: `Boden und Deckel ergeben zusammen ${fmt(4 * x0 * x0)} dm². Eine Seitenfläche ist ${fmt(x0 * h)} dm² oder ${fmt(2 * x0 * h)} dm², davon gibt es je zwei.` },
  ] };
}
function obf3(rng: Rng) { return coin(rng) ? obf3a(rng) : obf3b(rng); }
extremwert2Blocks.push(blk("extremwert-oberflaeche-koerper", (level, rng) => (level === 1 ? obf1(rng) : level === 2 ? obf2(rng) : obf3(rng))));

// ===========================================================================
// 40. extremwert-fehler-finden

interface Var { intro: string; good: string[]; bad: string[]; faultLine: number; prefix: Inline[]; gap: Inline; suffix?: Inline[]; explain: string; hint3: string; retry?: string }

function fehlerKette(rng: Rng, v: Var, ctx: string) {
  const right = quota(rng, 1, 0.4)[0];
  const lines = right ? v.good : v.bad;
  const show: Content[] = [text(v.intro), ...lines.map((l, i) => text(`(${i + 1}) ${l}`))];
  const s1 = step("Ist die Rechnung richtig?", [...show, { t: "choice", options: ["Die Rechnung ist richtig.", "Die Rechnung enthält einen Fehler."], answer: [right ? 0 : 1],
    mistakes: [{ option: right ? 1 : 0, message: right ? "Diese Rechnung stimmt. Prüfe noch einmal jede Zeile." : "Rechne Zeile für Zeile nach. Häufige Fehler: Nebenbedingung, Zielfunktion, Bereich.", tag: right ? "Fehler gesucht, wo keiner ist" : "Fehler übersehen", code: right ? "k11.fehler-zu-streng" : "k11.fehler-uebersehen" }] }],
    `Die Rechnung hat ${lines.length} Zeilen. Folgt jede Zeile aus der vorigen?`, right ? "Die Rechnung ist richtig." : `Die Rechnung enthält einen Fehler in Zeile ${v.faultLine + 1}.`,
    lines.map((l, i) => wl(`Zeile ${i + 1}`, right || i !== v.faultLine ? `${l} – stimmt.` : `${l} – hier steckt der Fehler.`)));
  const s2: Step = { ...step("In welcher Zeile steckt der Fehler?", [...show, { t: "choice", options: lines.map((l, i) => `(${i + 1}) ${l}`), answer: [v.faultLine],
    mistakes: lines.map((_, i) => i).filter((i) => i !== v.faultLine).map((i) => ({ option: i, message: `Zeile ${i + 1} folgt richtig aus der vorigen. Rechne die anderen Zeilen nach.`, tag: "falsche Zeile", code: "k11.fehler-zeile" })) }],
    `Prüfe Zeile für Zeile: Wo passt die Rechnung nicht mehr?`, `Zeile ${v.faultLine + 1}.`, [wl("Fehlerzeile", `In Zeile ${v.faultLine + 1}: ${v.explain}`)]), showIf: { step: 0, equals: [1] } };
  const s3: Step = { ...step("Korrigiere die fehlerhafte Zeile.", [...show, { t: "text", parts: [...v.prefix, v.gap, ...(v.suffix ?? [])] }], v.hint3, v.explain, [wl("Richtig", v.explain)]), ...(v.retry ? { hintRetry: v.retry } : {}), showIf: { step: 0, equals: [1] } };
  return { context: ctx, steps: [s1, s2, s3] };
}

const nnu = (answer: number, m: Parameters<typeof numMist>[1], unit = ""): NumberGap => nn(answer, numMist(answer, m), unit ? { unit } : {});

function fehlerL1(rng: Rng) {
  const L = pick(rng, [40, 60, 80, 100, 120, 160, 48, 72]), x0 = L / 4, y0 = L / 2;
  const variant = pick(rng, ["y", "vz"]);
  const ctx = ctxBySize(rng, L);
  const intro = `${ein(ctx)} liegt an einer Mauer und wird an den drei anderen Seiten mit ${L} m Zaun begrenzt. Gesucht ist der größte Flächeninhalt.`;
  const good = [`y = ${L} − 2x`, `A(x) = x(${L} − 2x) = ${L}x − 2x²`, `A′(x) = ${L} − 4x = 0 ⇒ x = ${fmt(x0)}`, `Antwort: ${der(ctx)} ${ctx} ist ${fmt(x0)} m breit und ${fmt(y0)} m lang.`];
  if (variant === "y") {
    const bad = [good[0], good[1], good[2], `Antwort: ${der(ctx)} ${ctx} ist ${fmt(x0)} m breit und ${fmt(x0)} m lang.`];
    return fehlerKette(rng, { intro, good, bad, faultLine: 3, prefix: [`Zeile 4 richtig: ${der(ctx)} ${ctx} ist ${fmt(x0)} m breit und `], gap: nnu(y0, [[x0, "Die zweite Seite y berechnest du mit der Nebenbedingung y = " + L + " − 2x.", "Du hast x noch einmal als Länge genommen.", "Setze x in y = " + L + " − 2x ein.", "k11.nur-x"]], "m"), suffix: [" lang."], explain: `Die Länge ist falsch: y = ${L} − 2 · ${fmt(x0)} = ${fmt(y0)} m, nicht ${fmt(x0)} m. Richtig: ${der(ctx)} ${ctx} ist ${fmt(x0)} m breit und ${fmt(y0)} m lang.`, hint3: `Mit x = ${fmt(x0)} m und ${L} m Zaun: Was ergibt y = ${L} − 2x?` }, "fe1-y");
  }
  const bad = [good[0], good[1], `A′(x) = ${L} − 4x = 0 ⇒ x = ${fmt(-x0)}`, `Antwort: ${der(ctx)} ${ctx} ist ${fmt(-x0)} m breit und ${fmt(L + 2 * x0)} m lang.`];
  return fehlerKette(rng, { intro, good, bad, faultLine: 2, prefix: ["Zeile 3 richtig: x = "], gap: nnu(x0, [[-x0, "Aus " + L + " − 4x = 0 folgt 4x = " + L + ": Prüfe das Vorzeichen.", "Du hast das Vorzeichen der Lösung vertauscht.", "Setze die Lösung in A′ ein.", "k11.nullfaktor"]]), explain: `Das Vorzeichen der Lösung ist falsch: ${L} − 4x = 0 ergibt x = ${fmt(x0)}, nicht x = ${fmt(-x0)}. Richtig: x = ${fmt(x0)}.`, hint3: `In Zeile 3 steht ${L} − 4x = 0. Welche Lösung hat diese Gleichung?` }, "fe1-vz");
}

function fehlerL2(rng: Rng) {
  const L = pick(rng, [40, 60, 80, 100, 120, 160, 48, 72]), x0 = L / 4;
  const variant = pick(rng, ["zwei", "nb"]);
  const ctx = ctxBySize(rng, L);
  const intro = `${ein(ctx)} liegt an einer Mauer und wird an den drei anderen Seiten mit ${L} m Zaun begrenzt. Gesucht ist der größte Flächeninhalt.`;
  const good = [`2x + y = ${L}, also y = ${L} − 2x`, `A = x · y = x(${L} − 2x) = ${L}x − 2x²`, `A′(x) = ${L} − 4x = 0 ⇒ x = ${fmt(x0)}`, `y = ${fmt(L / 2)}, A = ${fmt((L * L) / 8)} m²`];
  if (variant === "zwei") {
    const bad = [good[0], `A = x · y ⇒ A′ = y + x`, `y + x = 0 ⇒ y = −x`, `Keine sinnvolle Lösung.`];
    const A: Poly = [0, L, -2];
    return fehlerKette(rng, { intro, good, bad, faultLine: 1, prefix: ["Zeile 2 richtig: A(x) = "], gap: tv(pinV(A), "x", { mistakes: [{ term: "xy", message: "In der Zielfunktion darf nur noch eine Variable vorkommen. Setze die Nebenbedingung ein.", tag: "zwei Variablen", code: "k11.nb-fehlt", why: "Du hast y nicht ersetzt." }, { term: `x(${L}-x)`, message: "Zähle alle Zaunstücke: Wie oft kommt x vor?", tag: "falsche Nebenbedingung", code: "k11.nb-umstellen", why: "Du hast y = " + L + " − x eingesetzt." }], fraction: true }), explain: `Die Zielfunktion ist falsch: A = x · y wurde direkt abgeleitet (A′ = y + x), ohne y zu ersetzen. Erst y = ${L} − 2x einsetzen, dann ableiten: A(x) = ${polyTextV(A, "x")}.`, hint3: `Mit y = ${L} − 2x: Welchen Term ergibt A = x · y?` }, "fe2-zwei");
  }
  const bad = [`x + y = ${L}, also y = ${L} − x`, `A = x · y = x(${L} − x) = ${L}x − x²`, `A′(x) = ${L} − 2x = 0 ⇒ x = ${fmt(L / 2)}`, `y = ${fmt(L / 2)}, A = ${fmt((L * L) / 4)} m²`];
  const yT = pinV([L, -2]);
  return fehlerKette(rng, { intro, good, bad, faultLine: 0, prefix: ["Zeile 1 richtig: y = "], gap: tv(yT, "x", { mistakes: [{ term: `${L}-x`, message: "Zähle alle Zaunstücke: Wie oft kommt x vor?", tag: "x nur einmal", code: "k11.nb-umstellen", why: "Du hast nur ein Stück der Länge x gezählt." }], fraction: true }), explain: `Die Nebenbedingung ist falsch: Es gibt zwei Seiten der Länge x und eine der Länge y, nicht x + y = ${L}. Richtig: 2x + y = ${L}, also y = ${L} − 2x.`, hint3: `Der Zaun ist ${L} m lang. Wie viele Stücke der Länge x gibt es?` }, "fe2-nb");
}

function fehlerL3(rng: Rng) {
  if (coin(rng)) {
    const k = pick(rng, [2, 3, 4, 5, 6]), c = 3 * k * k, b = pick(rng, Array.from({ length: k - 1 }, (_, i) => i + 1));
    const A: Poly = [0, c, 0, -1], d = derive(A);
    const intro = `Ein Rechteck liegt unter der Parabel y = ${polyTextV([c, 0, -1], "x")}, die linke untere Ecke ist O(0 | 0). Es darf höchstens ${b} m breit sein. Gesucht ist der größte Flächeninhalt.`;
    const good = [`A(x) = x(${c} − x²) = ${polyTextV(A, "x")}, 0 ≤ x ≤ ${b}`, `A′(x) = ${polyTextV(d, "x")} = 0 ⇒ x = ${k} (liegt nicht im Bereich)`, `Randwerte: A(0) = 0, A(${b}) = ${fmt(at(A, b))}`, `Der größte Flächeninhalt ist ${fmt(at(A, b))} m² bei x = ${b} m.`];
    if (coin(rng)) {
      const bad = [good[0], good[1], good[2], `Der größte Flächeninhalt ist ${fmt(at(A, k))} m² bei x = ${k} m.`];
      return fehlerKette(rng, { intro, good, bad, faultLine: 3, prefix: [`Zeile 4 richtig: Der größte Flächeninhalt ist `], gap: nnu(at(A, b), [[at(A, k), `x = ${k} liegt nicht im Bereich 0 ≤ x ≤ ${b}. Prüfe die Randwerte.`, "Du hast die Extremstelle außerhalb des Bereichs benutzt.", "Vergleiche die Randwerte.", "k11.rand-vergessen"]], "m²"), suffix: [` bei x = ${b} m.`], explain: `Der Wert an der Extremstelle x = ${k} wird benutzt, obwohl sie nicht im Bereich 0 ≤ x ≤ ${b} liegt. Am rechten Rand gilt A(${b}) = ${fmt(at(A, b))}. Richtig: Der größte Flächeninhalt ist ${fmt(at(A, b))} m² bei x = ${b} m.`, hint3: `Die Extremstelle x = ${k} liegt nicht im Bereich 0 ≤ x ≤ ${b}. Welche Ränder musst du prüfen?` }, "fe3-rand");
    }
    const bad = [good[0], good[1], `Randwerte: A(0) = 0, A(${b}) = ${fmt(at(A, k))}`, `Der größte Flächeninhalt ist ${fmt(at(A, k))} m² bei x = ${b} m.`];
    return fehlerKette(rng, { intro, good, bad, faultLine: 2, prefix: [`Zeile 3 richtig: A(${b}) = `], gap: nnu(at(A, b), [[at(A, k), `x = ${k} liegt nicht im Bereich: Setze den rechten Rand x = ${b} ein.`, "Du hast den Wert an der Extremstelle genommen.", `Setze x = ${b} in A(x) ein.`, "k11.rand-vergessen"]], "m²"), explain: `Der Randwert ist falsch: A(${b}) = ${fmt(at(A, b))}, nicht ${fmt(at(A, k))}; x = ${k} ist die Extremstelle, liegt aber außerhalb des Bereichs. Richtig: A(${b}) = ${fmt(at(A, b))}.`, hint3: `Der Bereich endet bei x = ${b} m. Setze diesen Rand in A(x) = ${polyTextV(A, "x")} ein.` }, "fe3-randwert");
  }
  const x0 = pick(rng, [2, 4, 6, 8, 10]), V = (x0 ** 3) / 2, d4 = 4 * V;
  const fctx = pick(rng, OFFEN_BY_X[x0]);
  const intro = `${ein(fctx)} ohne Deckel hat eine quadratische Grundfläche (Seite x) und die Höhe h. Das Volumen beträgt ${fmt(V)} dm³. Die Oberfläche soll möglichst klein sein.`;
  const good = [`x² · h = ${fmt(V)}, also h = ${fmt(V)}/x²`, `O(x) = x² + 4 · x · h = x² + ${fmt(d4)}/x`, `O′(x) = 2x − ${fmt(d4)}/x² = 0 ⇒ x = ${x0}`, `x = ${x0} dm, h = ${fmt(V / (x0 * x0))} dm`];
  if (coin(rng)) {
    const bad = [`x² · h = ${fmt(V)}, also h = ${fmt(V)}/x`, `O(x) = x² + 4 · x · h = x² + ${fmt(4 * V)}`, `O′(x) = 2x = 0 ⇒ x = 0`, `Keine sinnvolle Lösung.`];
    return fehlerKette(rng, { intro, good, bad, faultLine: 0, prefix: ["Zeile 1 richtig: h = "], gap: tv(`${fmt(V)}/x²`, "x", { mistakes: [{ term: `${fmt(V)}/x`, message: "Das Volumen ist Grundfläche mal Höhe: x² · h = V.", tag: "Grundfläche falsch", code: "k11.nb-umstellen", why: "Du hast die Grundfläche x statt x² genommen." }], fraction: true }), explain: `Die Umstellung ist falsch: x² · h = ${fmt(V)} (Grundfläche x², nicht x) ergibt h = ${fmt(V)}/x², nicht h = ${fmt(V)}/x. Richtig: h = ${fmt(V)}/x².`, hint3: `Das Volumen ist ${fmt(V)} dm³. Welche Grundfläche gehört zur Seite x?` }, "fe3-nb");
  }
  const bad = [good[0], `O(x) = x² + 4 · x · h = x² + ${fmt(4 * V)}`, `O′(x) = 2x = 0 ⇒ x = 0`, `Keine sinnvolle Lösung.`];
  return fehlerKette(rng, { intro, good, bad, faultLine: 1, prefix: ["Zeile 2 richtig: O(x) = "], gap: tv(`x²+${d4}/x`, "x", { mistakes: [{ term: `x²+${fmt(4 * V)}`, message: "Setze h = V/x² ein: 4 · x · h ergibt 4V/x, nicht 4V.", tag: "h nicht eingesetzt", code: "k11.nb-umstellen", why: "Du hast h nicht durch V/x² ersetzt." }], fraction: true }), explain: `h wurde nicht eingesetzt: 4 · x · h mit h = ${fmt(V)}/x² ergibt ${fmt(d4)}/x, nicht ${fmt(4 * V)}. Richtig: O(x) = x² + ${fmt(d4)}/x.`, hint3: `Bei h = ${fmt(V)}/x²: Was ergibt 4 · x · h?`, retry: `Setze h = ${fmt(V)}/x² in 4 · x · h ein und schreibe das Produkt als einen Bruch. Ein x kürzt sich gegen x².` }, "fe3-einsetzen");
}
extremwert2Blocks.push(blk("extremwert-fehler-finden", (level, rng) => (level === 1 ? fehlerL1(rng) : level === 2 ? fehlerL2(rng) : fehlerL3(rng))));

export type { SelectGap };
void lm; void pin; void coin; void randInt; void fxV;
