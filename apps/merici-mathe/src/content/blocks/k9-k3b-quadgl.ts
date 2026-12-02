// Klasse 9 · Kapitel 3 Quadratische Gleichungen, 3.6–3.9 und Streifzug Ortslinie
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-9.md.
// Lösungsmengen im ganzen Teil gleich (lset/pset aus util-k9-k3b): zwei Felder, Minus- und Komma-Taste, Knopf „L = { }“ –
// die Felder verraten nicht, wie viele Lösungen es gibt. Zahlenlücken haben immer denselben Tastensatz (ng).

import type { BlockDef, ConstrContent, ConstrElem, Content, Inline, Level, Pt, Rng, Step, WorkedLine } from "../types";
import { chainTex, m, type TexArg } from "@schule/luecken/src/content/math";
import { correctCount } from "./util-common";
import {
  $, approx, gcd, cl, choiceFixed, choiceM, coin, de, dp, type Draft, facTex, factTex, fnLin, fnQuad, fnVertex, fromFact, fromVertex,
  isSq, linTex, lset, name9, ng, nz, pick, pset, quadTex, randInt, rd, retry, roots, sample, selM, shiftTex, shuffle, st, sumTex,
  tg, tn, tp, tx, qv, vertexTex, win,
} from "./util-k9-k3b";
import { texFixBlocks } from "./util-texfix";
import { constrCards } from "@schule/luecken/src/content/constr";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { rectangle } from "@schule/luecken/src/content/sketchkit";

const ALL: Level[] = [1, 2, 3];
const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });

/** x − d als TeX ohne Klammer */
const xm = (d: number, v = "x") => (cl(d) === 0 ? v : `${v} ${d > 0 ? "-" : "+"} ${tn(Math.abs(d))}`);
/** „L = {…}“ als Text für Lösungswege */
const lText = (vals: number[]) => (vals.length ? `L = { ${[...vals].sort((a, b) => a - b).map(de).join("; ")} }` : "L = { }");
const lTex = (vals: number[]) => (vals.length ? `L = \\{ ${[...vals].sort((a, b) => a - b).map(tn).join(";\\ ")} \\}` : "L = \\{\\ \\}");

// ===========================================================================
// 3.6 Einfache quadratische Gleichungen

// qgl-nullprodukt ---------------------------------------------------------------

function nullprodukt(level: Level, rng: Rng): Draft {
  if (level === 3 && coin(rng, 0.4)) {
    // Stolperstelle: Nur wenn rechts 0 steht und links ein Produkt, hilft der Satz vom Nullprodukt direkt.
    const a = nz(rng, -8, 8), b = retry(() => { const v = nz(rng, -8, 8); return v !== a ? v : null; });
    const c = randInt(rng, 2, 5), d = nz(rng, -7, 7);
    const k = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
    const nGood = correctCount(rng, 4, 1, 3);
    const good = shuffle(rng, [
      `${factTex(1, a, b)} = 0`,
      `${factTex(c, 0, d)} = 0`,
      `\\left(${sumTex([[2, "x"], [-(2 * a + 1), ""]])}\\right)${shiftTex(d)} = 0`,
    ]).slice(0, nGood);
    const bad = shuffle(rng, [
      { tex: `${factTex(1, a, b)} = ${k}`, message: "Rechts steht keine 0 – aus „Produkt = " + k + "“ folgt nicht, dass ein Faktor 0 ist." },
      { tex: `${shiftTex(a)} + ${shiftTex(b)} = 0`, message: "Das ist eine Summe, kein Produkt – der Satz vom Nullprodukt gilt nur für Produkte." },
      { tex: `${factTex(1, a, b)} - ${k} = 0`, message: "Links steht kein reines Produkt: Von dem Produkt wird noch " + k + " abgezogen." },
      { tex: `x^2 - ${k * k} = 0`, message: "Links steht kein Produkt – diese Gleichung löst man durch Wurzelziehen." },
    ]).slice(0, 4 - nGood);
    const items = shuffle(rng, [...good.map((tex) => ({ tex, ok: true, message: "" })), ...bad.map((b2) => ({ ...b2, ok: false }))]);
    const options = items.map((it) => `$${it.tex}$`);
    return {
      steps: [st(
        "Wähle alle Gleichungen, die du direkt mit dem Satz vom Nullprodukt lösen kannst.",
        [{
          t: "choice", multiple: true, options,
          answer: items.map((it, i) => (it.ok ? i : -1)).filter((i) => i >= 0),
          mistakes: items.map((it, i) => ({ it, i })).filter(({ it }) => !it.ok).map(({ it, i }) => ({ option: i, message: it.message })),
        }],
        "Der Satz sagt: Ein Produkt ist genau dann 0, wenn einer der Faktoren 0 ist. Was muss dafür links und rechts stehen?",
        "Direkt anwendbar ist der Satz nur, wenn links ein Produkt und rechts 0 steht.",
        [
          { title: "Bedingung", text: "Der Satz vom Nullprodukt braucht zwei Dinge: **links ein Produkt** und **rechts eine 0**." },
          { title: "Prüfen", text: items.map((it) => `${$(it.tex)}: ${it.ok ? "passt" : "passt nicht"}`).join(" · ") },
        ],
      )],
    };
  }
  let tex: string, sols: number[];
  let hint = "", hintRetry = "";
  const mistakes: { value: number; message: string }[] = [];
  const worked: WorkedLine[] = [];
  if (level === 1) {
    const a = nz(rng, -9, 9), b = retry(() => { const v = nz(rng, -9, 9); return v !== a && (a > 0 || v > 0 || coin(rng, 0.3)) ? v : null; });
    tex = `${factTex(1, a, b)} = 0`;
    sols = [a, b];
    for (const r of [a, b]) mistakes.push({ value: -r, message: `Aus ${$(`${xm(r)} = 0`)} folgt ${$(`x = ${tn(r)}`)}: Setz zur Probe ein – die Klammer muss 0 werden.` });
    worked.push(
      { title: "Satz vom Nullprodukt", text: "Ein Produkt ist 0, wenn einer der Faktoren 0 ist.", math: `${xm(a)} = 0 \\quad\\text{oder}\\quad ${xm(b)} = 0` },
      { title: "Lösen", text: "Jede der beiden einfachen Gleichungen lösen.", math: `x = ${tn(a)} \\quad\\text{oder}\\quad x = ${tn(b)}` },
    );
    hint = `In ${$(tex)} stehen zwei Klammern. Welche Klammer kannst du leicht auf 0 bringen?`;
    hintRetry = `In ${$(xm(a))} = 0 bringst du die Zahl ohne x auf die andere Seite. Mit der zweiten Klammer machst du es genauso.`;
  } else if (level === 2) {
    const k = pick(rng, [2, 3, 4, 5, -2, -3, 6, 0.5]);
    const r = nz(rng, -9, 9);
    tex = `${factTex(k, 0, r)} = 0`;
    sols = [0, r];
    mistakes.push({ value: k, message: `Der Faktor ${de(k)} ist nie 0 – er liefert keine Lösung.` }, { value: -r, message: `Setz zur Probe ein: Für welches x wird ${$(xm(r))} zu 0?` });
    worked.push(
      { title: "Faktoren", text: `Das Produkt hat drei Faktoren: ${de(k)}, ${$("x")} und ${$(shiftTex(r))}. Die Zahl ${de(k)} ist nie 0.`, math: `x = 0 \\quad\\text{oder}\\quad ${xm(r)} = 0` },
      { title: "Lösen", text: "Beide Fälle ergeben je eine Lösung.", math: `x = 0 \\quad\\text{oder}\\quad x = ${tn(r)}` },
    );
    hint = `In ${$(tex)} stehen der Faktor ${de(k)}x und die Klammer. Welche x-Werte machen den Term 0?`;
    hintRetry = `Setze jeden Faktor einzeln gleich 0: ${de(k)}x = 0 und ${$(shiftTex(r))} = 0.`;
  } else {
    const { p, q, r, s } = retry(() => {
      const p = pick(rng, [2, 4, 5]), q = nz(rng, -9, 9), r = pick(rng, [1, 2, 4, 5]), s = nz(rng, -9, 9);
      if (Number.isInteger(q / p) && Number.isInteger(s / r)) return null;
      if (gcd(p, q) > 1 || gcd(r, s) > 1) return null;
      if (Math.abs(q / p - -s / r) < 1e-9) return null;
      return { p, q, r, s };
    });
    const lin1 = sumTex([[p, "x"], [-q, ""]]), lin2 = sumTex([[r, "x"], [s, ""]]);
    tex = `\\left(${lin1}\\right)\\left(${lin2}\\right) = 0`;
    sols = [q / p, -s / r];
    mistakes.push(
      { value: q, message: `Aus ${$(`${lin1} = 0`)} folgt ${$(`${tn(p)}x = ${tn(q)}`)} – teile noch durch ${p}.` },
    );
    if (r !== 1) mistakes.push({ value: -s, message: `Teile auch in der zweiten Klammer noch durch ${r}.` });
    worked.push(
      { title: "Satz vom Nullprodukt", text: "Einer der beiden Faktoren muss 0 sein.", math: `${lin1} = 0 \\quad\\text{oder}\\quad ${lin2} = 0` },
      { title: "Lösen", text: "Jede lineare Gleichung umstellen und durch die Zahl vor x teilen.", math: `x = ${tn(q / p)} \\quad\\text{oder}\\quad x = ${tn(-s / r)}` },
    );
    hint = `In ${$(tex)} stehen zwei Klammern. Welche Klammer kannst du leicht auf 0 bringen?`;
    hintRetry = `Setze jede Klammer gleich 0: ${$(lin1)} = 0 und ${$(lin2)} = 0. Teile dann durch die Zahl vor x.`;
  }
  worked.push({ title: "Lösungsmenge", text: `${lText(sols)}` });
  return {
    steps: [st(
      "Löse die Gleichung mit dem Satz vom Nullprodukt.",
      [m`${tex}`, lset(sols, mistakes)],
      hint,
      `${$(tex)} ⇒ ${lText(sols)}`,
      worked,
      hintRetry,
    )],
  };
}

// qgl-ausklammern ---------------------------------------------------------------

function ausklammern(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const b = nz(rng, -35, 35);
    const eq = `${quadTex(1, b, 0)} = 0`;
    return {
      steps: [st(
        "Klammere x aus und gib die Lösungsmenge an.",
        [m`${eq}`, m`x \cdot \left(x + ${ng(b, { mistakes: [{ value: -b, message: "Beim Ausklammern bleibt das Vorzeichen erhalten: Multipliziere zur Probe wieder aus." }] })}\right) = 0`, lset([0, -b], [{ value: b, message: `Für welches x wird ${$(`x ${b < 0 ? "-" : "+"} ${Math.abs(b)}`)} zu 0? Setz zur Probe ein.` }])],
        `In ${$(eq)} steckt x in beiden Gliedern. Was bleibt nach dem Ausklammern in der Klammer?`,
        `${$(`x \\cdot ${shiftTex(-b)} = 0`)} ⇒ ${lText([0, -b])}`,
        [
          { title: "Ausklammern", text: `In ${$(`x^2`)} und ${$(`${tn(b)}x`)} steckt der Faktor ${$("x")}.`, math: `${quadTex(1, b, 0)} = x \\cdot ${shiftTex(-b)}` },
          { title: "Satz vom Nullprodukt", text: "Einer der Faktoren ist 0.", math: `x = 0 \\quad\\text{oder}\\quad ${xm(-b)} = 0 \\;\\Rightarrow\\; x = ${tn(-b)}` },
        ],
        `Teile ${$("x^2")} und ${$(`${tn(b)}x`)} jeweils durch x. Was bleibt in der Klammer?`,
      )],
    };
  }
  if (level === 2) {
    const a = pick(rng, [2, 3, 4, 5, 6, -2, -3, -4]);
    const k = nz(rng, -9, 9);
    const b = a * k;
    const eq = `${quadTex(a, b, 0)} = 0`;
    return {
      steps: [st(
        "Klammere so viel wie möglich aus und gib die Lösungsmenge an.",
        [m`${eq}`, m`${ng(a, { mistakes: [{ value: -a, message: "Achte auf das Vorzeichen vor x²." }] })}x \cdot \left(x + ${ng(k, { mistakes: [{ value: b, message: `Du hast ${de(a)}x ausgeklammert – dann wird auch ${de(b)}x durch ${de(a)}x geteilt.` }, { value: -k, message: "Multipliziere zur Probe wieder aus: Stimmt das Vorzeichen?" }] })}\right) = 0`,
          lset([0, -k], [{ value: k, message: "Setz zur Probe ein: Für welches x wird die Klammer 0?" }, { value: -b, message: `In der Klammer steht x + ${dp(k)} – nicht x + ${dp(b)}.` }])],
        `In ${$(eq)} steckt in beiden Gliedern mehr als nur x. Was kannst du deshalb vor die Klammer ziehen?`,
        `${$(`${tn(a)}x \\cdot ${shiftTex(-k)} = 0`)} ⇒ ${lText([0, -k])}`,
        [
          { title: "Ausklammern", text: `Beide Summanden enthalten ${$(`${tn(a)}x`)}.`, math: `${quadTex(a, b, 0)} = ${tn(a)}x \\cdot ${shiftTex(-k)}` },
          { title: "Satz vom Nullprodukt", text: `${de(a)} ist nie 0, also ist ${$("x = 0")} oder die Klammer 0.`, math: `x = 0 \\quad\\text{oder}\\quad x = ${tn(-k)}` },
        ],
        `Beide Glieder enthalten ${de(a)}x. Beim Ausklammern teilst du ${de(b)}x durch ${de(a)}x.`,
      )],
    };
  }
  // Stufe 3: a·x² = b·x – erst umstellen; Stolperstelle „durch x geteilt“
  const { a, b } = retry(() => {
    const a = pick(rng, [2, 4, 5]), b = nz(rng, -19, 19);
    return Number.isInteger(b / a) ? null : { a, b };
  });
  const sol = b / a;
  const nm = name9(rng);
  const chain = chainTex([
    { l: `${tn(a)}x^2`, r: `${tn(b)}x` },
    { l: m`${ng(a)}x^2 + ${ng(-b, { mistakes: [{ value: b, message: "Beim Hinüberbringen wechselt das Vorzeichen." }] })}x`, r: "0" },
    { l: m`x \cdot \left(${ng(a)}x + ${ng(-b, { mistakes: [{ value: b, message: "Beim Umstellen wechselt das Vorzeichen." }] })}\right)`, r: "0" },
  ]);
  const content: Content[] = [];
  if (coin(rng, 0.4)) {
    content.push(
      tx(`${nm} rechnet so: `, $(`${tn(a)}x^2 = ${tn(b)}x \\;\\vert : x \\;\\Rightarrow\\; ${tn(a)}x = ${tn(b)} \\;\\Rightarrow\\; x = ${tn(sol)}`), ". Was stimmt?"),
      choiceM(rng, "Beim Teilen durch ¤x¤ geht die Lösung ¤x = 0¤ verloren.", [
        { text: "Die Rechnung ist vollständig – es gibt nur diese eine Lösung.", message: `Setz x = 0 in ${$(`${tn(a)}x^2 = ${tn(b)}x`)} ein: Stimmt die Gleichung?` },
        { text: `Das Ergebnis muss ¤${tn(-sol)}¤ heißen.`, message: "Setz zur Probe ein – die Zahl selbst stimmt." },
        { text: `Man hätte zuerst durch ${a} teilen müssen.`, message: `Durch ${a} darf man teilen – das Problem ist ein anderer Rechenschritt.` },
      ]),
    );
  }
  content.push(chain, lset([0, sol], [{ value: -sol, message: "Setz zur Probe ein: Stimmt das Vorzeichen?" }, { value: b, message: `Teile noch durch ${a}.` }]));
  return {
    steps: [st(
      content.length > 2 ? "Beurteile die Rechnung. Bringe dann alles auf die linke Seite und löse durch Ausklammern." : "Bringe alles auf die linke Seite, klammere x aus und gib die Lösungsmenge an.",
      content,
      `Bringe ${de(b)}x nach links. Was haben ${de(a)}x² und ${de(b)}x gemeinsam?`,
      `${$(`x \\cdot \\left(${sumTex([[a, "x"], [-b, ""]])}\\right) = 0`)} ⇒ ${lText([0, sol])}`,
      [
        { title: "Auf eine Seite", text: `Ich ${b > 0 ? "subtrahiere" : "addiere"} ${$(`${tn(Math.abs(b))}x`)} auf beiden Seiten, rechts steht dann 0.`, math: `${sumTex([[a, "x^2"], [-b, "x"]])} = 0` },
        { title: "Ausklammern", text: "Beide Summanden enthalten x.", math: `x \\cdot \\left(${sumTex([[a, "x"], [-b, ""]])}\\right) = 0` },
        { title: "Nullprodukt", text: `x = 0 ist eine Lösung. Aus der Klammer folgt ${$(`${tn(a)}x = ${tn(b)}`)}, also x = ${de(sol)}.`, math: lTex([0, sol]) },
      ],
      `Auf beiden Seiten ${$(tn(Math.abs(b)) + "x")} ${b > 0 ? "subtrahieren" : "addieren"} bringt alles nach links. Danach steckt in beiden Gliedern der Faktor x.`,
    )],
  };
}

// qgl-scheitelform-loesen -------------------------------------------------------

const sqMist = (k: number) => [k * k, -k * k].map((value) => ({ value, message: `Zieh noch die Wurzel: Welche Zahl ergibt quadriert ${k * k}?` }));

function scheitelformLoesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const d = nz(rng, -6, 6), k = randInt(rng, 2, 9);
    const sols = [d - k, d + k];
    const accept = `x = ${k} or x = ${-k}`;
    return {
      steps: [st(
        "Ziehe die Wurzel und gib die Lösungsmenge an.",
        [
          m`${shiftTex(d)}^2 = ${k * k}`,
          m`${xm(d)} = ${ng(k, { accept, distinct: "w", mistakes: sqMist(k) })} \quad\text{oder}\quad ${xm(d)} = ${ng(-k, { accept, distinct: "w", mistakes: sqMist(k) })}`,
          lset(sols, [{ value: -d + k, message: `Aus ${$(`${xm(d)} = ${k}`)} folgt x = ${k} ${d > 0 ? "+" : "−"} ${Math.abs(d)}.` }, { value: -d - k, message: "Achte beim Umstellen auf das Vorzeichen der Zahl in der Klammer." }]),
        ],
        `Welche zwei Zahlen ergeben quadriert ${k * k}?`,
        `${$(`${xm(d)} = \\pm ${k}`)} ⇒ ${lText(sols)}`,
        [
          { title: "Wurzel ziehen", text: `Sowohl ${k} als auch −${k} ergeben quadriert ${k * k}.`, math: `${xm(d)} = ${k} \\quad\\text{oder}\\quad ${xm(d)} = -${k}` },
          { title: "Umstellen", text: `${d > 0 ? "Ich addiere" : "Ich subtrahiere"} ${Math.abs(d)} auf beiden Seiten.`, math: `x = ${tn(d + k)} \\quad\\text{oder}\\quad x = ${tn(d - k)}` },
        ],
        `Schreibe ${$(`${xm(d)} = \\sqrt{${k * k}}`)} und ${$(`${xm(d)} = -\\sqrt{${k * k}}`)}. Berechne dann die Wurzel und stelle beide Gleichungen um.`,
      )],
    };
  }
  const a = pick(rng, [2, 3, 4, 5, -2, -3, -1, 0.5]);
  const d = nz(rng, -6, 6);
  const variant = level === 2 ? "sq" : pick(rng, ["none", "none", "root", "root", "root"]);
  let r: number;
  if (variant === "sq") r = randInt(rng, 1, 6) ** 2;
  else if (variant === "none") r = -pick(rng, [1, 2, 3, 4, 5, 6, 8, 9]);
  else r = pick(rng, [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 18, 20, 27, 28]);
  const e = cl(-a * r);
  const eqTex = `${vertexTex(a, d, e)} = 0`;
  const lhs1 = `${facTex(a)}${shiftTex(d)}^2`;
  const row1 = ng(-e, { mistakes: [{ value: e, message: "Beim Hinüberbringen wechselt das Vorzeichen." }] });
  const row2 = ng(r, { mistakes: [{ value: -e, message: `Teile noch durch ${dp(a)}.` }, { value: -r, message: "Achte auf das Vorzeichen beim Teilen." }, { value: cl(-e - a), message: `Teilen heißt nicht subtrahieren: Teile durch ${dp(a)}.` }] });
  // Stufe 3: Rechenbefehle nicht vorgeben
  const chain = chainTex([
    { l: vertexTex(a, d, e), r: "0", ...(level === 2 ? { cmd: [e > 0 ? "-" : "+", tn(Math.abs(e))] as [string, string] } : {}) },
    { l: lhs1, r: row1, ...(level === 2 ? { cmd: [":", tp(a)] as [string, string] } : {}) },
    { l: `${shiftTex(d)}^2`, r: row2 },
  ]);
  const workedChain: WorkedLine[] = [
    { title: "Quadrat freistellen", text: `Ich bringe ${de(e)} auf die andere Seite und teile durch ${dp(a)}.`, math: chainTex([{ l: vertexTex(a, d, e), r: "0", cmd: [e > 0 ? "-" : "+", tn(Math.abs(e))] }, { l: lhs1, r: tn(-e), cmd: [":", tp(a)] }, { l: `${shiftTex(d)}^2`, r: tn(r) }]).tex },
  ];
  if (variant === "sq") {
    const k = Math.sqrt(r);
    const sols = [d - k, d + k];
    return {
      steps: [st(
        "Löse die Gleichung: Stelle das Quadrat frei und ziehe die Wurzel.",
        [chain, lset(sols, [{ value: -d + k, message: "Achte beim Umstellen auf das Vorzeichen der Zahl in der Klammer." }, { value: -d - k, message: "Achte beim Umstellen auf das Vorzeichen der Zahl in der Klammer." }])],
        `In ${$(eqTex)}: Bringe zuerst ${de(e)} auf die andere Seite. Durch welche Zahl teilst du dann?`,
        `${$(`${shiftTex(d)}^2 = ${tn(r)}`)} ⇒ ${$(`${xm(d)} = \\pm ${tn(k)}`)} ⇒ ${lText(sols)}`,
        [...workedChain, { title: "Wurzel ziehen", text: `${$(`${xm(d)} = ${tn(k)}`)} oder ${$(`${xm(d)} = -${tn(k)}`)}.`, math: `x = ${tn(d + k)} \\quad\\text{oder}\\quad x = ${tn(d - k)}` }],
        `Teile beide Seiten durch ${de(a)}; links bleibt dann das Quadrat allein. Danach ziehst du die Wurzel und beachtest beide Vorzeichen.`,
      )],
    };
  }
  // Stufe 3: erst bis zum Quadrat, dann (neuer Schritt) Lösungen – exakt und gerundet bzw. leere Menge
  const step1: Step = st(
    "Stelle das Quadrat frei.",
    [chain],
    `In ${$(`${shiftTex(d)}^2`)} steht das Quadrat. Wie bekommst du es allein auf eine Seite?`,
    `${$(`${shiftTex(d)}^2 = ${tn(r)}`)}`,
    workedChain,
    `Bringe zuerst ${de(e)} auf die andere Seite, dann teile durch ${dp(a)}. Danach steht das Quadrat allein.`,
  );
  if (variant === "none") {
    return {
      steps: [step1, st(
        "Gib die Lösungsmenge an.",
        [m`${eqTex}`, lset([], [], { round: 2 })],
        `Welches Vorzeichen hat ${$(`${shiftTex(d)}^2`)} immer? Wie viele Lösungen bleiben dann?`,
        `${$(`${shiftTex(d)}^2 = ${tn(r)}`)} – ein Quadrat ist nie negativ, also L = { }.`,
        [{ title: "Quadrat prüfen", text: `Rechts steht ${de(r)}. Ein Quadrat ist immer ≥ 0.` }, { title: "Ergebnis", text: "Keine Zahl erfüllt die Gleichung: **L = { }**." }],
        `Setz x = ${de(d)} ein: ${$(`\\left(${tp(d)} - ${tp(d)}\\right)^2 = 0`)}. Für jedes andere x wird das Quadrat größer, nie negativ.`,
      )],
    };
  }
  // nicht glatte Lösungen: exakt d ± k√s, dann gerundet
  let k = 1, s = r;
  for (let f = 5; f >= 2; f--) if (r % (f * f) === 0) { k = f; s = r / (f * f); break; }
  const sols = [d - Math.sqrt(r), d + Math.sqrt(r)];
  return {
    steps: [step1, st(
      "Gib die Lösungen exakt an, dann gerundet auf Hundertstel.",
      [
        m`${shiftTex(d)}^2 = ${tn(r)}`,
        {
          ...m`x_{1,2} = ${tn(d)} \pm ${ng(k)}\sqrt{${ng(s, { mistakes: [{ value: -e, message: "Unter die Wurzel gehört die rechte Seite nach dem Teilen." }] })}}`,
          groups: [{ kind: "root", coef: 0, rad: 1, value: [k, s] }],
        },
        lset(sols, [{ value: -d + Math.sqrt(r), message: "Achte beim Umstellen auf das Vorzeichen der Zahl in der Klammer." }, { value: -d - Math.sqrt(r), message: "Achte beim Umstellen auf das Vorzeichen der Zahl in der Klammer." }, { value: d + r, message: "Zieh noch die Wurzel." }], { round: 2 }),
      ],
      `Aus ${$(`${shiftTex(d)}^2 = ${tn(r)}`)} folgt ${$(`${xm(d)} = \\pm\\sqrt{${tn(r)}}`)}.`,
      `${$(`x = ${tn(d)} \\pm ${k === 1 ? "" : tn(k)}\\sqrt{${s}}`)} ⇒ x ≈ ${approx(sols[0])} oder x ≈ ${approx(sols[1])}`,
      [
        { title: "Wurzel ziehen", text: "Beide Vorzeichen beachten.", math: `${xm(d)} = \\pm\\sqrt{${tn(r)}}${k > 1 ? ` = \\pm ${k}\\sqrt{${s}}` : ""}` },
        { title: "Umstellen", text: `${d > 0 ? "Ich addiere" : "Ich subtrahiere"} ${Math.abs(d)}.`, math: `x = ${tn(d)} \\pm ${k === 1 ? "" : tn(k)}\\sqrt{${s}}` },
        { title: "Runden", text: `x ≈ ${approx(sols[0])} oder x ≈ ${approx(sols[1])}` },
      ],
      k > 1
        ? `Die größte Quadratzahl in ${tn(r)} ist ${tn(k * k)}: ${$(`\\sqrt{${tn(r)}} = ${tn(k)}\\sqrt{${tn(s)}}`)}. Wie lauten damit die beiden x-Werte?`
        : `Unter der Wurzel ${$(`\\sqrt{${tn(r)}}`)} steckt keine Quadratzahl. Wie lauten die beiden x-Werte?`,
    )],
  };
}

// qgl-grafisch ---------------------------------------------------------------

function grafisch(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kind = pick(rng, ["two", "two", "two", "two", "two", "two", "one", "none"]);
    const { a, b, c, sols } = retry(() => {
      const a = pick(rng, [1, -1, 0.5, -0.5, 1, -1]);
      if (kind === "two") {
        const r1 = randInt(rng, -6, 5), r2 = randInt(rng, r1 + 1, 6);
        const [A, B, C] = fromFact(a, r1, r2);
        const top = qv(A, B, C, (r1 + r2) / 2);
        if (Math.abs(top) > 7 || Math.abs(top) < 1 || Math.abs(C) > 8 || !Number.isInteger(C * 2)) return null;
        return { a: A, b: B, c: C, sols: [r1, r2] };
      }
      const d = randInt(rng, -4, 4), e = kind === "one" ? 0 : (a > 0 ? 1 : -1) * randInt(rng, 1, 3);
      const [A, B, C] = fromVertex(a, d, e);
      if (Math.abs(C) > 8 || !Number.isInteger(C * 2)) return null;
      return { a: A, b: B, c: C, sols: kind === "one" ? [d] : [] };
    });
    const plot = win(-7, 7, -8, 8, { graphs: [{ fn: fnQuad(a, b, c), label: "f" }] });
    return {
      steps: [st(
        "Lies die Lösungen der Gleichung am Graphen von f ab.",
        [m`${quadTex(a, b, c)} = 0`, tx("Der Graph zeigt ", $(`f(x) = ${quadTex(a, b, c)}`), "."), plot, lset(sols, [{ value: c, message: "Das ist der Schnittpunkt mit der y-Achse. Gesucht sind die Stellen, an denen f(x) = 0 ist." }], { tolerance: 0.2 })],
        `Im Bild steht ${$(quadTex(a, b, c))}. Welche Punkte des Graphen liegen auf der x-Achse?`,
        sols.length ? `Der Graph schneidet bzw. berührt die x-Achse bei ${sols.map(de).join(" und ")}: ${lText(sols)}` : "Der Graph trifft die x-Achse nicht: L = { }.",
        [
          { title: "Idee", text: "Die Lösungen von f(x) = 0 sind die Nullstellen: die x-Werte der Punkte, in denen der Graph die x-Achse schneidet oder berührt." },
          { title: "Ablesen", text: sols.length ? `Schnittstellen mit der x-Achse: ${sols.map(de).join(" und ")}.` : "Der Graph liegt ganz über bzw. ganz unter der x-Achse.", calc: [lText(sols)] },
        ],
      )],
    };
  }
  if (level === 2) {
    const a = pick(rng, [1, 1, -1, 0.5, -0.5]);
    const d = randInt(rng, -3, 3), k = randInt(rng, 1, 3);
    const e0 = randInt(rng, -4, 4);
    const cVal = cl(e0 + a * k * k);
    const e = e0;
    if (Math.abs(cVal) > 7 || cVal === 0) return grafisch(level, rng);
    const [A, B, C] = fromVertex(a, d, e);
    const fTex = quadTex(A, B, C);
    const sols = [d - k, d + k];
    const plot = win(-7, 7, -8, 8, { graphs: [{ fn: fnQuad(A, B, C), label: "f" }] });
    const plot2 = win(-7, 7, -8, 8, { graphs: [{ fn: fnQuad(A, B, C), label: "f" }], hlines: [{ y: cVal, label: `y = ${de(cVal)}`, color: "coral" }] });
    return {
      steps: [
        st(
          "Welche Gerade musst du mit dem Graphen von f schneiden, um die Gleichung zu lösen?",
          [m`${fTex} = ${tn(cVal)}`, tx("Der Graph zeigt ", $(`f(x) = ${fTex}`), "."), plot, choiceM(rng, `y = ${de(cVal)}`, [
            { text: "y = 0", message: "Die Nullstellen lösen f(x) = 0 – hier steht rechts aber nicht 0." },
            { text: `x = ${de(cVal)}`, message: "Die Gerade x = … ist senkrecht. Gesucht sind die Stellen, an denen f(x) einen bestimmten Wert hat." },
            { text: `y = ${de(-cVal)}`, message: "Achte auf das Vorzeichen der rechten Seite." },
          ].filter((w) => w.text !== `y = ${de(cVal)}`))],
          `Rechts steht die Zahl ${$(tn(cVal))}. Auf welcher Höhe verläuft die gesuchte Gerade?`,
          `f(x) = ${de(cVal)} bedeutet: Der Graph von f hat den y-Wert ${de(cVal)} – Schnitt mit der Geraden y = ${de(cVal)}.`,
          [
            { title: "Links lesen", text: `Links steht ${$(`f(x)`)}. Das ist der y-Wert des Graphen von f an der Stelle x.` },
            { title: "Rechts lesen", text: `Rechts steht die Zahl ${de(cVal)}. Gesucht sind also die x-Werte, bei denen der Graph von f genau die Höhe ${de(cVal)} hat.`, math: `f(x) = ${tn(cVal)}` },
            { title: "Gerade zeichnen", text: `Alle Punkte mit dem y-Wert ${de(cVal)} liegen auf der waagerechten Geraden y = ${de(cVal)}. Wo diese den Graphen schneidet, ist f(x) = ${de(cVal)}.`, show: [plot2] },
            { title: "Ergebnis", text: `Man schneidet den Graphen mit der Geraden y = ${de(cVal)}. Nicht y = 0: Das gilt nur, wenn rechts 0 steht.` },
          ],
        ),
        st(
          "Lies die Lösungen der Gleichung ab.",
          [m`${fTex} = ${tn(cVal)}`, plot2, lset(sols, [{ value: cVal, message: "Gesucht sind die x-Werte der Schnittpunkte, nicht ihr y-Wert." }, ...roots(A, B, C).map((v) => ({ value: rd(v, 1), message: "Das sind die Nullstellen. Gesucht sind die Schnittstellen mit der Geraden." }))], { tolerance: 0.2 })],
          `Die Gerade liegt auf der Höhe ${de(cVal)}. An welchen x-Werten trifft sie den Graphen?`,
          `Schnittstellen: x = ${de(d - k)} und x = ${de(d + k)} – ${lText(sols)}`,
          [
            { title: "Schnittpunkte", text: `Die Gerade y = ${de(cVal)} schneidet den Graphen in zwei Punkten.` },
            { title: "x-Werte ablesen", text: `x = ${de(d - k)} und x = ${de(d + k)}`, calc: [lText(sols)] },
          ],
        ),
      ],
    };
  }
  // Stufe 3: Anzahl der Lösungen von a(x − d)² + e = c für verschiedene c
  const a = pick(rng, [1, -1, 0.5, -0.5, 2, -2]);
  const d = randInt(rng, -3, 3), e = randInt(rng, -3, 3);
  const up = a > 0 ? 1 : -1;
  const cs = shuffle(rng, [
    coin(rng, 0.7) ? { c: e, n: 1 } : { c: e + up * 6, n: 2 },
    { c: e + up * randInt(rng, 1, 4), n: 2 },
    { c: e - up * randInt(rng, 1, 3), n: 0 },
    pick(rng, [{ c: e + up * 5, n: 2 }, { c: e - up * 4, n: 0 }]),
  ]).filter((item, i, list) => list.findIndex((o) => o.c === item.c) === i);
  const fTex = vertexTex(a, d, e);
  const plot = win(-7, 7, -8, 8, { graphs: [{ fn: fnVertex(a, d, e), label: "f" }] });
  return {
    steps: [st(
      "Wie viele Lösungen hat die Gleichung f(x) = c? Wähle für jedes c.",
      [tx("Der Graph zeigt ", $(`f(x) = ${fTex}`), "."), plot, {
        t: "table", head: [["Gleichung"], ["Anzahl der Lösungen"]],
        rows: cs.map(({ c, n }) => [[$(`${fTex} = ${tn(c)}`)], [selM(["0", "1", "2"], n, {
          0: "Denk dir die waagerechte Gerade y = " + de(c) + ": Trifft sie den Graphen?",
          1: "Genau eine Lösung gibt es nur, wenn die Gerade durch den Scheitel geht.",
          2: "Liegt die Gerade auf der Seite, zu der die Parabel geöffnet ist?",
        })]]),
      }],
      `Der Scheitel liegt bei y = ${de(e)}. Vergleiche jedes c mit ${de(e)}: kleiner, gleich oder größer, und was heißt das für die Anzahl der Lösungen?`,
      `Scheitel S(${de(d)} | ${de(e)}), Parabel nach ${a > 0 ? "oben" : "unten"} geöffnet: c = ${de(e)} → 1 Lösung, c ${a > 0 ? ">" : "<"} ${de(e)} → 2 Lösungen, sonst keine.`,
      [
        { title: "Scheitel", text: `Aus der Scheitelpunktform: S(${de(d)} | ${de(e)}). Die Parabel ist nach ${a > 0 ? "oben" : "unten"} geöffnet.` },
        { title: "Gerade y = c", text: `Geht die Gerade durch den Scheitel (c = ${de(e)}), berührt sie die Parabel: 1 Lösung. Liegt sie ${a > 0 ? "darüber" : "darunter"}, schneidet sie zweimal, sonst gar nicht.` },
      ],
    )],
  };
}

// qgl-numerisch ---------------------------------------------------------------

/** f(x) = (x − d)² − s mit nicht glatten Lösungen d ± √s */
function numFn(rng: Rng) {
  const d = randInt(rng, -3, 3);
  const s = pick(rng, [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23]);
  const [a, b, c] = fromVertex(1, d, -s);
  const f = (x: number) => qv(a, b, c, x);
  return { d, s, a, b, c, f, r1: d - Math.sqrt(s), r2: d + Math.sqrt(s) };
}

/** zwei Intervallgrenzen – Reihenfolge egal (accept + distinct) */
function between2(lo: number, hi: number, group: string, msg = "Wo genau wechselt f(x) das Vorzeichen?"): [ReturnType<typeof ng>, ReturnType<typeof ng>] {
  const accept = `x = ${cl(lo)} or x = ${cl(hi)}`;
  const mist = [{ value: cl(lo - (hi - lo)), message: msg }, { value: cl(hi + (hi - lo)), message: msg }];
  return [ng(lo, { accept, distinct: group, mistakes: mist }), ng(hi, { accept, distinct: group, mistakes: mist })];
}

function numerisch(level: Level, rng: Rng): Draft {
  const F = numFn(rng);
  const fTex = quadTex(F.a, F.b, F.c);
  const right = level === 3 || coin(rng);
  const root = right ? F.r2 : F.r1;
  const n = Math.floor(root);
  if (level === 1) {
    const xs = right ? [0, 1, 2, 3, 4, 5].map((i) => F.d + i) : [-5, -4, -3, -2, -1, 0].map((i) => F.d + i);
    return {
      steps: [st(
        "Grenze die Lösung, die im Bereich der Tabelle liegt, zwischen zwei ganzen Zahlen ein.",
        [m`f(x) = ${fTex}`, tx("Gesucht ist eine Lösung der Gleichung f(x) = 0."), { t: "table", rows: [[["x"], ...xs.map((x) => [de(x)])], [["f(x)"], ...xs.map((x) => [de(F.f(x))])]], rowHeads: true },
          ...[between2(n, n + 1, "i", "Wo wechselt f(x) das Vorzeichen? Schau auf die beiden Nachbarn.")].map(([g1, g2]) => tx("Die Lösung liegt zwischen x = ", g1, " und x = ", g2, "."))],
        `In der Tabelle stehen die x-Werte ab ${de(xs[0])}. Zwischen welchen zwei Nachbarn wechselt das Vorzeichen?`,
        `f(${de(n)}) = ${de(F.f(n))} und f(${de(n + 1)}) = ${de(F.f(n + 1))} haben verschiedene Vorzeichen – dazwischen liegt die Lösung.`,
        [
          { title: "Vorzeichenwechsel", text: "Zwischen einem negativen und einem positiven Funktionswert muss der Graph die x-Achse schneiden." },
          { title: "Ablesen", text: `f(${de(n)}) = ${de(F.f(n))}, f(${de(n + 1)}) = ${de(F.f(n + 1))}.` },
        ],
        `Beginne bei x = ${de(xs[0])}: Dort ist f(x) = ${de(F.f(xs[0]))}. Gehe dann Schritt für Schritt weiter, bis sich das Vorzeichen ändert.`,
      )],
    };
  }
  // Zehntel-Tabelle zwischen n und n + 1
  const tenth = Math.floor(root * 10) / 10;
  const xs = Array.from({ length: 11 }, (_, i) => cl(n + i / 10));
  // festes Lückenmuster (alle ungeraden Zehntel) – verrät nicht, wo der Vorzeichenwechsel liegt
  const gapIdx = new Set([1, 3, 5, 7, 9]);
  const table: Content = {
    t: "table", head: [["x"], ["f(x)"]],
    rows: xs.map((x, i) => [[de(x)], gapIdx.has(i) ? [ng(F.f(x), { mistakes: [{ value: -F.f(x), message: "Achte auf das Vorzeichen." }] })] : [de(F.f(x))]]),
  };
  const [lo, hi] = between2(tenth, cl(tenth + 0.1), "z");
  const x1 = xs[1];
  const sub1 = `${tp(x1)}^2${F.b === 0 ? "" : ` ${F.b < 0 ? "-" : "+"} ${tn(Math.abs(F.b))} \\cdot ${tp(x1)}`} ${F.c < 0 ? "-" : "+"} ${tn(Math.abs(F.c))}`;
  const refine: Step = st(
    "Berechne die fehlenden Werte und grenze die Lösung auf Zehntel ein.",
    [m`f(x) = ${fTex}`, table, tx("Die Lösung liegt zwischen x = ", lo, " und x = ", hi, ".")],
    `Rechne zuerst f(${de(xs[1])}) aus. Zwischen welchen zwei benachbarten x-Werten wechselt das Vorzeichen?`,
    `f(${de(tenth)}) = ${de(F.f(tenth))} und f(${de(tenth + 0.1)}) = ${de(F.f(tenth + 0.1))}: Die Lösung liegt zwischen ${de(tenth)} und ${de(tenth + 0.1)}.`,
    [
      { title: "Einsetzen", text: `Zum Beispiel f(${de(tenth)}) = ${$(`${tp(tenth)}^2${F.b === 0 ? "" : ` ${F.b < 0 ? "-" : "+"} ${tn(Math.abs(F.b))} \\cdot ${tp(tenth)}`} ${F.c < 0 ? "-" : "+"} ${tn(Math.abs(F.c))}`)} = ${de(F.f(tenth))}.` },
      { title: "Vorzeichenwechsel", text: `Zwischen ${de(tenth)} und ${de(tenth + 0.1)} wechselt f(x) das Vorzeichen.` },
    ],
    `Setz den ersten fehlenden Wert ein: f(${de(x1)}) = ${$(sub1)}. Rechne dann aus.`,
  );
  if (level === 2) return { intro: [tx("Die Gleichung ", $(`${fTex} = 0`), ` hat eine Lösung zwischen ${de(n)} und ${de(n + 1)}.`)], steps: [refine] };
  // Stufe 3: beide Lösungen – ganze Zahlen, dann Zehntel für die rechte Lösung, dann Symmetrie
  const ints = Array.from({ length: 11 }, (_, i) => F.d - 5 + i);
  const nl = Math.floor(F.r1);
  const step1: Step = st(
    "Grenze beide Lösungen zwischen ganzen Zahlen ein.",
    [m`f(x) = ${fTex}`, tx("Gesucht sind die Lösungen von f(x) = 0."), { t: "table", head: [["x"], ["f(x)"]], rows: ints.map((x) => [[de(x)], [de(F.f(x))]]) },
      ...[[between2(nl, nl + 1, "a"), between2(n, n + 1, "b")]].map(([[a1, a2], [b1, b2]]) => tx("Erste Lösung zwischen ", a1, " und ", a2, "; zweite Lösung zwischen ", b1, " und ", b2, "."))],
    `In der Tabelle stehen x-Werte von ${de(ints[0])} bis ${de(ints[10])}. An welchen zwei Stellen wechselt f(x) das Vorzeichen?`,
    `Vorzeichenwechsel zwischen ${de(nl)} und ${de(nl + 1)} sowie zwischen ${de(n)} und ${de(n + 1)}.`,
    [
      { title: "Idee", text: "Wo f(x) von negativ zu positiv (oder umgekehrt) wechselt, schneidet der Graph die x-Achse. Dort liegt eine Lösung von f(x) = 0." },
      { title: "Erster Wechsel", text: `Zwischen x = ${de(nl)} und x = ${de(nl + 1)} haben die Funktionswerte verschiedene Vorzeichen.`, calc: [`f(${de(nl)}) = ${de(F.f(nl))}`, `f(${de(nl + 1)}) = ${de(F.f(nl + 1))}`] },
      { title: "Zweiter Wechsel", text: `Ein zweites Mal wechselt das Vorzeichen zwischen x = ${de(n)} und x = ${de(n + 1)}. Eine Parabel hat höchstens zwei Lösungen.`, calc: [`f(${de(n)}) = ${de(F.f(n))}`, `f(${de(n + 1)}) = ${de(F.f(n + 1))}`] },
      { title: "Ergebnis", text: `Die erste Lösung liegt zwischen ${de(nl)} und ${de(nl + 1)}, die zweite zwischen ${de(n)} und ${de(n + 1)}.` },
    ],
    `Gehe die Tabelle von links nach rechts durch und vergleiche immer zwei Nachbarn. Wo hat f(x) plötzlich ein anderes Vorzeichen als beim Wert davor?`,
  );
  const lo2 = cl(2 * F.d - tenth - 0.1), hi2 = cl(2 * F.d - tenth);
  const step3: Step = st(
    `Die Parabel ist symmetrisch zur Geraden ¤x = ${tn(F.d)}¤. Grenze damit auch die erste Lösung auf Zehntel ein.`,
    [tx("Die zweite Lösung liegt zwischen ", de(tenth), " und ", de(tenth + 0.1), "."), ...[between2(lo2, hi2, "s", "Spiegle an der Symmetrieachse: gleicher Abstand zur Achse, nur auf der anderen Seite.")].map(([g1, g2]) => tx("Die erste Lösung liegt zwischen x = ", g1, " und x = ", g2, "."))],
    `Wie weit liegt die zweite Lösung rechts von ${de(F.d)}? Genauso weit links liegt die erste.`,
    `Abstand zur Achse: ${de(tenth - F.d)} bis ${de(tenth + 0.1 - F.d)}, also erste Lösung zwischen ${de(lo2)} und ${de(hi2)}.`,
    [
      { title: "Abstand zur Achse", text: `Die zweite Lösung liegt ${de(tenth - F.d)} bis ${de(tenth + 0.1 - F.d)} rechts von x = ${de(F.d)}.` },
      { title: "Spiegeln", text: `Die erste liegt genauso weit links: zwischen ${de(lo2)} und ${de(hi2)}.` },
    ],
    `Rechne dann ${$(`${tp(F.d)} - ${tp(cl(tenth - F.d))}`)} und ${$(`${tp(F.d)} - ${tp(cl(tenth + 0.1 - F.d))}`)}.`,
  );
  return { steps: [step1, refine, step3] };
}

// qgl-verfahren-einfach ---------------------------------------------------------

type SimpleEq = { tex: string; method: 0 | 1; sols: number[]; why: string; mistakes?: { value: number; message: string }[] };
const rootMist = (k: number) => [{ value: k * k, message: "Zieh noch die Wurzel." }, { value: -k * k, message: "Zieh noch die Wurzel." }];
const METHODS = ["Wurzelziehen", "Ausklammern"];

function simpleEq(rng: Rng, method: 0 | 1, reshape: boolean): SimpleEq {
  if (!reshape) {
    if (method === 0) {
      const k = randInt(rng, 1, 9);
      const v = randInt(rng, 0, 3);
      if (v === 0) return { tex: `x^2 = ${k * k}`, method, sols: [-k, k], why: "Es kommt nur x² vor.", mistakes: rootMist(k) };
      if (v === 1) { const a = pick(rng, k >= 7 ? [2] : [2, 3, 4, 5]); return { tex: `${a}x^2 - ${a * k * k} = 0`, method, sols: [-k, k], why: "Es kommt nur x² vor, kein x-Glied.", mistakes: [...rootMist(k), { value: a * k * k, message: `Teile zuerst durch ${a}.` }] }; }
      if (v === 2) { const d = nz(rng, -5, 5); return { tex: `${shiftTex(d)}^2 = ${k * k}`, method, sols: [d - k, d + k], why: "Links steht ein Quadrat, rechts eine Zahl.", mistakes: [-d - k, -d + k].map((value) => ({ value, message: "Achte beim Umstellen auf das Vorzeichen der Zahl in der Klammer." })) }; }
      const a = pick(rng, k >= 7 ? [2, 0.5] : [2, 3, 0.5]); return { tex: `${tn(a)}x^2 = ${tn(a * k * k)}`, method, sols: [-k, k], why: "Es kommt nur x² vor.", mistakes: rootMist(k) };
    }
    const b = nz(rng, -9, 9);
    const a = pick(rng, [1, 1, 2, 3, -1]);
    return { tex: `${quadTex(a, a * b, 0)} = 0`, method, sols: [0, -b], why: "Es gibt keine Zahl ohne x – man kann x ausklammern.", mistakes: [{ value: b, message: "Setz zur Probe ein: Für welches x wird die Klammer 0?" }] };
  }
  // erst umformen
  const t = randInt(rng, 0, 3);
  if (t === 0) {
    const b = nz(rng, -6, 6), e = nz(rng, -6, 6), c = randInt(rng, 1, 9);
    if (b === e) return simpleEq(rng, method, reshape);
    return { tex: `${quadTex(1, b, c)} = ${linTex(e, c)}`, method: 1, sols: [0, e - b], why: `Nach dem Umformen steht ${$(`${quadTex(1, b - e, 0)} = 0`)} da – ohne Zahl.`, mistakes: [{ value: b - e, message: "Setz zur Probe ein – achte auf das Vorzeichen." }] };
  }
  if (t === 1) {
    const k = randInt(rng, 1, 7), a = randInt(rng, 2, 4), c = randInt(rng, 1, 9);
    return { tex: `${a}x^2 + ${c} = x^2 + ${c + (a - 1) * k * k}`, method: 0, sols: [-k, k], why: `Nach dem Umformen steht ${$(`${a - 1 === 1 ? "" : a - 1}x^2 = ${(a - 1) * k * k}`)} da – nur x².` };
  }
  if (t === 2) {
    const k = randInt(rng, 1, 8), b = nz(rng, -6, 6);
    return { tex: `x${shiftTex(-b)} = ${linTex(b, k * k)}`, method: 0, sols: [-k, k], why: `Ausmultipliziert heben sich die x-Glieder weg: ${$(`x^2 = ${k * k}`)}.`, mistakes: [{ value: 0, message: "Rechts steht keine 0 – der Satz vom Nullprodukt hilft hier nicht. Erst ausmultiplizieren." }, { value: -b, message: "Rechts steht keine 0 – der Satz vom Nullprodukt hilft hier nicht. Erst ausmultiplizieren." }, ...rootMist(k)] };
  }
  const b = nz(rng, -6, 6), c = nz(rng, -6, 6);
  if (b === c) return simpleEq(rng, method, reshape);
  return { tex: `x${shiftTex(-b)} = ${linTex(c, 0)}`, method: 1, sols: [0, c - b], why: `Ausmultipliziert und sortiert: ${$(`${quadTex(1, b - c, 0)} = 0`)} – ohne Zahl.`, mistakes: [{ value: -b, message: "Rechts steht nicht 0 – erst alles auf eine Seite bringen, dann ausklammern." }] };
}

function verfahrenEinfach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const list = retry(() => {
      const l = [simpleEq(rng, 0, false), simpleEq(rng, 1, false), simpleEq(rng, coin(rng) ? 0 : 1, false), simpleEq(rng, coin(rng) ? 0 : 1, false)];
      return new Set(l.map((q) => q.tex)).size === l.length ? shuffle(rng, l) : null;
    });
    return {
      steps: [st(
        "Wähle zu jeder Gleichung das schnellste Verfahren.",
        [{ t: "table", head: [["Gleichung"], ["Verfahren"]], rows: list.map((q) => [[$(q.tex)], [selM(METHODS, q.method, q.method === 0 ? { 1: "Gibt es hier ein x-Glied zum Ausklammern? Achte auf die Zahl ohne x." } : { 0: "Hier steht ein x-Glied ohne Quadrat – Wurzelziehen allein reicht nicht." })]]) }],
        `Bei ${$(list[0].tex)} und ${$(list[1].tex)}: Wo fehlt die Zahl ohne x, wo kommt nur x² vor?`,
        list.map((q) => `${$(q.tex)}: ${METHODS[q.method]}`).join(" · "),
        list.map((q) => ({ text: `${$(q.tex)}: **${METHODS[q.method]}** – ${q.why}` })),
      )],
    };
  }
  const q = simpleEq(rng, coin(rng) ? 0 : 1, level === 3 && !coin(rng, 0.33));
  const wrongMsg = q.method === 0 ? "Gibt es hier ein x-Glied, das man ausklammern kann?" : "Hier gibt es ein x-Glied ohne Quadrat – Wurzelziehen allein reicht nicht.";
  const hintRetry = `Fasse in ${$(q.tex)} zusammen und sortiere. Steht danach nur ein Quadrat (x² oder eine Klammer im Quadrat) und eine Zahl, oder auch ein x-Glied ohne Quadrat?`;
  return {
    steps: [st(
      level === 3 ? "Forme wenn nötig um, wähle das Verfahren und löse die Gleichung." : "Wähle das schnellste Verfahren und löse die Gleichung.",
      [m`${q.tex}`, tx("Verfahren: ", selM(METHODS, q.method, { [1 - q.method]: wrongMsg })), lset(q.sols, q.mistakes ?? [])],
      level === 3
        ? `In ${$(q.tex)}: Forme zuerst um. Welche Glieder stehen dann auf der linken Seite?`
        : `In ${$(q.tex)}: Fehlt die Zahl ohne x, oder steht x nur als Quadrat?`,
      `${METHODS[q.method]}: ${lText(q.sols)}`,
      [
        { title: "Verfahren", text: `**${METHODS[q.method]}** – ${q.why}` },
        { title: "Lösen", text: q.method === 0 ? "Quadrat freistellen, Wurzel ziehen, beide Vorzeichen beachten." : "x ausklammern, dann den Satz vom Nullprodukt anwenden.", calc: [lText(q.sols)] },
      ],
      hintRetry,
    )],
  };
}

// ===========================================================================
// 3.7 p-q-Formel

/** Normalform-Daten */
function pqData(p: number, q: number) {
  const h = cl(p / 2), D = cl(h * h - q);
  const sols = D < 0 ? [] : D === 0 ? [-h] : [cl(-h - Math.sqrt(D)), cl(-h + Math.sqrt(D))];
  return { p: cl(p), q: cl(q), h, D, sols };
}
/** p, q aus zwei Lösungen */
const pqFromRoots = (r1: number, r2: number) => pqData(-(r1 + r2), r1 * r2);

/** „= 1,5“ bei exakten, „≈ 1,41“ bei gerundeten Werten */
const exactOr = (x: number) => (Number.isInteger(cl(x * 100)) ? `= ${de(x)}` : `≈ ${approx(x)}`);

/** Lösungsweg mit der p-q-Formel (Zeilen) */
function workedPq(p: number, q: number): WorkedLine[] {
  const { h, D, sols } = pqData(p, q);
  if (cl(p) === 0) {
    const out: WorkedLine[] = [{ title: "Kein x-Glied", text: `p = 0: Die Gleichung ist ${$(`x^2 = ${tn(-q)}`)} – Wurzel ziehen reicht.` }];
    out.push(D < 0 ? { title: "Ergebnis", text: "Ein Quadrat ist nie negativ: L = { }." } : { title: "Wurzel ziehen", text: D === 0 ? "x = 0" : `x ${Number.isInteger(cl(Math.sqrt(D) * 100)) ? "=" : "≈"} ±${Number.isInteger(cl(Math.sqrt(D) * 100)) ? de(Math.sqrt(D)) : `${approx(Math.sqrt(D))}`}` });
    return [{ title: "p und q", text: `p = 0, q = ${de(q)}.` }, ...out];
  }
  const lines: WorkedLine[] = [
    { title: "p und q", text: `In ${$(`${quadTex(1, p, q)} = 0`)} ist p = ${de(p)} und q = ${de(q)}.` },
    { title: "Einsetzen", text: "In die p-q-Formel einsetzen – p/2 mit Vorzeichen, q wird abgezogen.", math: `x_{1,2} = -${tp(h)} \\pm \\sqrt{${tp(h)}^2 - ${tp(q)}} = ${tn(-h)} \\pm \\sqrt{${tn(D)}}` },
  ];
  if (D < 0) lines.push({ title: "Diskriminante", text: `Unter der Wurzel steht ${de(D)} < 0: keine Lösung, L = { }.` });
  else lines.push({ title: "Lösungen", text: D === 0 ? `Die Wurzel ist 0: genau eine Lösung x = ${de(-h)}.` : `x₁ ${exactOr(sols[0])}, x₂ ${exactOr(sols[1])}` });
  return lines;
}

// pq-quadratische-ergaenzung ---------------------------------------------------

function pqErgaenzung(level: Level, rng: Rng): Draft {
  if (level === 3 && coin(rng, 0.3)) {
    // allgemeine Herleitung der p-q-Formel mit Termlücken (2 oder 3 von 4 Stellen sind Lücken)
    const vars = ["p", "q"];
    const open = sample(rng, [0, 1, 2, 3], coin(rng) ? 2 : 3);
    const G = (i: number, answer: string, shown: string, mistakes: { term: string; message: string }[] = []) =>
      (open.includes(i) ? tg(answer, { vars, fraction: true, mistakes, width: 9 }) : shown);
    const half = "\\frac{p}{2}", sq = "\\left(\\frac{p}{2}\\right)^2";
    const chain = chainTex([
      { l: "x^2 + px + q", r: "0", cmd: ["-", "q"] },
      { l: "x^2 + px", r: "-q", cmd: ["+", G(0, "(p/2)^2", sq, [{ term: "p^2", message: "Die Hälfte von p wird quadriert – nicht p selbst." }, { term: "p/2", message: "Quadriere die Hälfte von p noch." }])] },
      { l: m`\left(x + ${G(1, "p/2", half, [{ term: "p", message: "In der Klammer steht die Hälfte von p." }])}\right)^2`, r: G(2, "(p/2)^2-q", `${sq} - q`, [{ term: "(p/2)^2+q", message: "Rechts stand schon −q." }, { term: "-q", message: "Die Ergänzung kommt auf beiden Seiten dazu." }]) },
      { l: `x + ${half}`, r: `\\pm\\sqrt{${sq} - q}`, cmd: ["-", half] },
      { l: "x_{1,2}", r: m`${G(3, "-p/2", `-${half}`, [{ term: "p/2", message: "Beim Hinüberbringen wechselt das Vorzeichen." }])} \pm \sqrt{\left(\frac{p}{2}\right)^2 - q}` },
    ]);
    return {
      steps: [st(
        "Leite die p-q-Formel her: Ergänze die fehlenden Terme.",
        [chain],
        `Bei ${$("x^2 + px")} gehört das Quadrat der Hälfte von p dazu. Auf welcher Seite musst du es einsetzen?`,
        "Quadratische Ergänzung mit (p/2)² auf beiden Seiten, binomische Formel, Wurzel ziehen, p/2 abziehen.",
        [
          { title: "Ergänzen", text: "Zu x² + px gehört die Ergänzung (p/2)², dann steht links eine binomische Formel.", math: "x^2 + px + \\left(\\frac{p}{2}\\right)^2 = \\left(x + \\frac{p}{2}\\right)^2" },
          { title: "Auflösen", text: "Wurzel ziehen (beide Vorzeichen) und p/2 abziehen.", math: "x_{1,2} = -\\frac{p}{2} \\pm \\sqrt{\\left(\\frac{p}{2}\\right)^2 - q}" },
        ],
        `Addiere ${$("(p/2)^2")} auf beiden Seiten. Die linke Seite wird damit zum Quadrat einer Summe.`,
      )],
    };
  }
  const none = level === 3 && coin(rng, 0.4);
  const { p, q } = retry(() => {
    if (level === 3 && !none) {
      // ungerades p, gebrochenes q: Lösungen u + 0,5 und v + 0,5 (u + v gerade)
      const u = randInt(rng, -7, 6), v = randInt(rng, -7, 6);
      if (u === v || (u + v) % 2 !== 0 || u + v + 1 === 0) return null;
      return { p: -(u + v + 1), q: cl((u + 0.5) * (v + 0.5)) };
    }
    if (none) {
      const hh = nz(rng, -5, 5);
      const q = hh * hh + randInt(rng, 1, 12);
      return { p: 2 * hh, q };
    }
    const r1 = nz(rng, -12, 12), r2 = nz(rng, -12, 12);
    if (r1 === r2 || r1 + r2 === 0 || (level === 1 && (r1 + r2) % 2 !== 0) || (level === 2 && (r1 + r2) % 2 === 0)) return null;
    if (Math.abs(r1 + r2) > 16) return null;
    return { p: -(r1 + r2), q: r1 * r2 };
  });
  const { h, D, sols } = pqData(p, q);
  const h2 = cl(h * h);
  const sign = selM(["+", "−"], h >= 0 ? 0 : 1, { [h >= 0 ? 1 : 0]: `Multipliziere zur Probe aus: Das Vorzeichen in der Klammer ist dasselbe wie vor ${de(Math.abs(p))}x.` });
  const chain = chainTex([
    { l: quadTex(1, p, q), r: "0", cmd: [q > 0 ? "-" : "+", tn(Math.abs(q))] },
    { l: quadTex(1, p, 0), r: ng(-q, { mistakes: [{ value: q, message: "Beim Hinüberbringen wechselt das Vorzeichen." }] }), cmd: ["+", ng(h2, { mistakes: [{ value: Math.abs(h), message: "Quadriere die Hälfte noch." }, { value: p * p, message: `Erst halbieren: Die Hälfte von ${de(Math.abs(p))} quadrieren.` }, { value: Math.abs(p), message: `Die Ergänzung ist das Quadrat der Hälfte von ${de(Math.abs(p))}.` }] })] },
    { l: m`\left(x ${sign} ${ng(Math.abs(h), { mistakes: [{ value: h2, message: "In die Klammer gehört die Hälfte der Zahl vor x, nicht ihr Quadrat." }, { value: Math.abs(p), message: "In die Klammer gehört die Hälfte der Zahl vor x." }] })}\right)^2`, r: ng(D, { mistakes: [{ value: -q, message: "Die Ergänzung kommt auf beiden Seiten dazu." }, { value: q + h2, message: "Rechts stand schon −q – rechne damit weiter." }] }) },
  ]);
  const content: Content[] = [chain, lset(sols, sols.map((s) => ({ value: -s, message: "Achte beim Umstellen auf das Vorzeichen der Zahl in der Klammer." })))];
  const bin = `\\left(${xm(-h)}\\right)^2`;
  return {
    steps: [st(
      none ? "Löse mit quadratischer Ergänzung. Gib die Lösungsmenge an." : "Löse mit quadratischer Ergänzung und gib die Lösungsmenge an.",
      content,
      `Welche Zahl ergänzt du zu ${$(quadTex(1, p, 0))}, damit links ein Quadrat steht?`,
      `${$(`${bin} = ${tn(D)}`)} ⇒ ${lText(sols)}`,
      [
        { title: "Ergänzen", text: `Die Hälfte von ${de(p)} ist ${de(h)}, ihr Quadrat ${de(h2)}. Ich addiere ${de(h2)} auf beiden Seiten.`, math: `${quadTex(1, p, h2)} = ${tn(-q)} + ${tn(h2)}` },
        { title: "Binomische Formel", text: "Links steht jetzt ein Quadrat.", math: `${bin} = ${tn(D)}` },
        D < 0
          ? { title: "Wurzel?", text: `Ein Quadrat ist nie negativ – rechts steht ${de(D)}. Also L = { }.` }
          : { title: "Wurzel ziehen", text: `${$(`${xm(-h)} = \\pm ${tn(Math.sqrt(D))}`)}`, math: lTex(sols) },
      ],
      `Halbiere die Zahl vor x: ${de(p)} : 2. Quadriere das Ergebnis und addiere es auf beiden Seiten.`,
    )],
  };
}

// pq-normalform -----------------------------------------------------------------

function pqNormalform(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { p, q } = retry(() => {
      const zero = randInt(rng, 0, 5);
      const p = zero === 0 ? 0 : nz(rng, -12, 12), q = zero === 1 ? 0 : nz(rng, -15, 15);
      return p < 0 || q < 0 ? { p, q } : null;
    });
    const eq = `${quadTex(1, p, q)} = 0`;
    return {
      steps: [st(
        "Lies p und q ab.",
        [m`${eq}`, m`p = ${ng(p, { mistakes: [{ value: -p, message: "p ist die Zahl vor x – mit ihrem Vorzeichen." }, { value: q, message: "p gehört zum x-Glied, q ist die Zahl ohne x." }] })},\qquad q = ${ng(q, { mistakes: [{ value: -q, message: "q ist die Zahl ohne x – mit ihrem Vorzeichen." }, { value: p, message: "q ist die Zahl ohne x." }] })}`],
        "Vergleiche mit x² + px + q = 0. Das Rechenzeichen vor einer Zahl gehört zu ihr.",
        `p = ${de(p)}, q = ${de(q)}`,
        [
          { title: "Vergleichen", text: "Normalform: x² + px + q = 0. Ein Minus davor heißt: die Zahl ist negativ.", math: `x^2 + ${tp(p)}x + ${tp(q)} = 0` },
          { title: "Ablesen", text: `p = ${de(p)}${p === 0 ? " (es gibt kein x-Glied)" : ""}, q = ${de(q)}${q === 0 ? " (es gibt keine Zahl ohne x)" : ""}` },
        ],
      )],
    };
  }
  let eqTex: string, p: number, q: number;
  let hintRetry3: string | undefined;
  const mistakesP: { value: number; message: string }[] = [], mistakesQ: { value: number; message: string }[] = [];
  const worked: WorkedLine[] = [];
  let leadA = 1;
  if (level === 2) {
    ({ p, q } = retry(() => {
      const p = pick(rng, [nz(rng, -9, 9), nz(rng, -9, 9) + 0.5]), q = pick(rng, [nz(rng, -12, 12), nz(rng, -8, 8) + 0.5]);
      return { p: cl(p), q: cl(q) };
    }));
    const a = retry(() => { const a = pick(rng, [2, 3, 4, 5, -1, -2, -3, 0.5]); return Number.isInteger(a * p) && Number.isInteger(a * q) ? a : null; });
    leadA = a;
    const b = cl(a * p), c = cl(a * q);
    eqTex = `${quadTex(a, b, c)} = 0`;
    mistakesP.push({ value: b, message: `Teile auch das x-Glied durch ${dp(a)}.` }, { value: -p, message: "Achte auf das Vorzeichen beim Teilen." });
    mistakesQ.push({ value: c, message: `Teile auch die Zahl ohne x durch ${dp(a)}.` }, { value: -q, message: "Achte auf das Vorzeichen beim Teilen." });
    worked.push(
      { title: "Durch a teilen", text: `Vor x² steht ${de(a)}. Ich teile jedes Glied durch ${dp(a)}.`, math: chainTex([{ l: quadTex(a, b, c), r: "0", cmd: [":", tp(a)] }, { l: quadTex(1, p, q), r: "0" }]).tex },
      { title: "Ablesen", text: `p = ${de(p)}, q = ${de(q)}` },
    );
  } else {
    const t = randInt(rng, 0, 3);
    if (t === 0) {
      const u = nz(rng, -6, 6), v = nz(rng, -6, 6), w = nz(rng, -5, 5), z = randInt(rng, -9, 9);
      p = u + v - w; q = u * v - z;
      eqTex = `${shiftTex(-u)}${shiftTex(-v)} = ${linTex(w, z)}`;
      mistakesP.push({ value: u + v + w, message: `Wird ${w === 1 ? "" : w === -1 ? "−" : de(w)}x auf die linke Seite gebracht, wechselt das Vorzeichen.` });
      mistakesQ.push({ value: u * v + z, message: "Achte beim Hinüberbringen der Zahl auf das Vorzeichen." }, { value: u + v - z, message: "Multipliziere die Klammern vollständig aus: Die Zahlen werden multipliziert." });
      worked.push({ title: "Ausmultiplizieren", text: "Klammern ausmultiplizieren, alles nach links bringen und sortieren.", math: chainTex([{ l: `${shiftTex(-u)}${shiftTex(-v)}`, r: linTex(w, z) }, { l: quadTex(1, u + v, u * v), r: linTex(w, z), cmd: ["-", `\\left(${linTex(w, z)}\\right)`] }, { l: quadTex(1, p, q), r: "0" }]).tex });
    } else if (t === 1) {
      const a = pick(rng, [2, 4, 5]), cc = 1;
      const lead = a + cc;
      const b = nz(rng, -12, 12), d = nz(rng, -15, 15);
      p = cl(b / a); q = cl(-d / a);
      eqTex = `${quadTex(lead, b, 0)} = ${quadTex(cc, 0, d)}`;
      hintRetry3 = `Ziehe auf beiden Seiten x² ab: ${tn(lead)}x² − x² = ${tn(a)}x². Bringe dann die Zahl nach links.`;
      mistakesP.push({ value: b, message: `Nach dem Sortieren steht ${de(a)}x² vorn – teile noch durch ${a}.` }, { value: cl(b / lead), message: `Fasse erst die x²-Glieder zusammen: ${lead}x² − x² = ${a}x².` });
      mistakesQ.push({ value: -d, message: `Teile auch die Zahl durch ${a}.` }, { value: cl(d / a), message: "Die Zahl wechselt beim Hinüberbringen das Vorzeichen." });
      worked.push({ title: "Sortieren", text: `Alles nach links: ${lead}x² − x² = ${a}x². Dann durch ${a} teilen.`, math: chainTex([{ l: quadTex(a, b, -d), r: "0", cmd: [":", tn(a)] }, { l: quadTex(1, p, q), r: "0" }]).tex });
    } else if (t === 2) {
      const u = nz(rng, -7, 7), v = nz(rng, -5, 5), w = nz(rng, -6, 6);
      p = u - v; q = v * w;
      if (p === 0) return pqNormalform(level, rng);
      eqTex = `x${shiftTex(-u)} = ${tn(v)}${shiftTex(w)}`;
      mistakesP.push({ value: u + v, message: `Bringst du ${v === 1 ? "" : v === -1 ? "−" : de(v)}x nach links, wechselt das Vorzeichen.` });
      mistakesQ.push({ value: -v * w, message: "Achte beim Hinüberbringen der Zahl auf das Vorzeichen." }, { value: w, message: `Multipliziere die rechte Klammer vollständig mit ${de(v)} aus.` });
      worked.push({ title: "Ausmultiplizieren", text: "Beide Seiten ausmultiplizieren, alles nach links bringen und zusammenfassen.", math: chainTex([{ l: quadTex(1, u, 0), r: linTex(v, -v * w) }, { l: quadTex(1, p, q), r: "0" }]).tex });
    } else {
      const u = nz(rng, -6, 6), v = nz(rng, -12, 12);
      eqTex = `2x${shiftTex(u)} = ${quadTex(1, 0, v)}`;
      // 2x² − 2ux = x² + v  →  x² − 2ux − v = 0
      p = -2 * u; q = -v;
      mistakesP.push({ value: -u, message: "Multipliziere die Klammer vollständig aus: 2x mal jedes Glied." });
      mistakesQ.push({ value: v, message: "Die Zahl wechselt beim Hinüberbringen das Vorzeichen." });
      worked.push({ title: "Ausmultiplizieren", text: "Links ausmultiplizieren, dann x² und die Zahl nach links bringen.", math: chainTex([{ l: quadTex(2, -2 * u, 0), r: quadTex(1, 0, v), cmd: ["-", `\\left(${quadTex(1, 0, v)}\\right)`] }, { l: quadTex(1, p, q), r: "0" }]).tex });
    }
  }
  const content: Content[] = [m`${eqTex}`, m`x^2 + ${ng(p, { mistakes: mistakesP })}x + ${ng(q, { mistakes: mistakesQ })} = 0`];
  if (level === 2) content.push(
    tx("Warum muss vor ¤x^2¤ eine 1 stehen?"),
    choiceM(rng, "Weil die p-q-Formel die Form ¤x^2 + px + q = 0¤ voraussetzt.", [
      { text: "Weil ¤x^2¤ sonst negativ wird.", message: "Nicht das Vorzeichen ist das Problem – die p-q-Formel ist auf die Normalform zugeschnitten." },
      { text: "Weil man sonst ¤q¤ nicht ablesen kann.", message: "Ohne Normalform wären auch p und q nicht direkt ablesbar." },
    ]),
  );
  const solLine = `${$(`${quadTex(1, p, q)} = 0`)}: p = ${de(p)}, q = ${de(q)}`;
  const hintRetry = level === 2
    ? `In ${$(eqTex)} steht vor x² die Zahl ${de(leadA)}. Teile jedes Glied durch ${dp(leadA)}.`
    : hintRetry3 ?? `In ${$(eqTex)} zuerst alles ausmultiplizieren. Bringe dann alle Glieder nach links und fasse zusammen.`;
  return {
    steps: [st(
      level === 2 ? "Bringe die Gleichung auf Normalform." : "Forme um und bringe die Gleichung auf Normalform.",
      content,
      level === 2
        ? `Vor x² steht in ${$(eqTex)} nicht 1. Durch welche Zahl teilst du alle Glieder?`
        : `In ${$(eqTex)} soll rechts 0 stehen. Welche Zahl steht dann vor x²?`,
      level === 2 ? `Die p-q-Formel gilt nur für die Normalform – deshalb teilst du zuerst durch die Zahl vor x². ${solLine}` : solLine,
      worked,
      hintRetry,
    )],
  };
}

// pq-diskriminante --------------------------------------------------------------

const ANZ = ["keine Lösung", "genau eine Lösung", "zwei Lösungen"];
const anzIndex = (D: number) => (D < 0 ? 0 : D === 0 ? 1 : 2);

function pqDiskriminante(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const v = randInt(rng, 0, 2);
    if (v === 2) {
      const a = pick(rng, [2, 3, 4, 5, -2]), mm = nz(rng, -8, 8);
      const b = 2 * a * mm, c = a * mm * mm;
      return {
        steps: [st(
          "Welche Zahl musst du für c einsetzen, damit die Gleichung genau eine Lösung hat?",
          [m`${tn(a)}x^2 ${b < 0 ? "-" : "+"} ${Math.abs(b)}x + c = 0`, m`c = ${ng(c, { mistakes: [{ value: mm * mm, message: `Du hast q gefunden – in der Normalform steht aber c : ${dp(a)}.` }, { value: b * b, message: "Erst auf Normalform bringen, dann p halbieren und quadrieren." }, { value: -c, message: "Achte auf das Vorzeichen." }] })}`],
          `Teile zuerst durch ${dp(a)}. Genau eine Lösung heißt D = 0.`,
          `Normalform: p = ${de(2 * mm)}, q = c : ${dp(a)}. D = ${de(mm * mm)} − c : ${dp(a)} = 0 ⇒ c = ${de(c)}`,
          [{ title: "Normalform", text: `Durch ${dp(a)} teilen.`, math: `x^2 ${2 * mm < 0 ? "-" : "+"} ${Math.abs(2 * mm)}x + \\frac{c}{${tn(a)}} = 0` }, { title: "D = 0", text: `${de(mm * mm)} − c : ${dp(a)} = 0`, math: `c = ${tp(a)} \\cdot ${mm * mm} = ${tn(c)}` }],
          `Nach dem Teilen durch ${dp(a)} ist p = ${de(2 * mm)}. Dann verlangst du D = 0.`,
        )],
      };
    }
    if (v === 1) {
      const p = nz(rng, -20, 20);
      const h = p / 2, q = cl(h * h);
      return {
        steps: [st(
          "Welche Zahl musst du für q einsetzen, damit die Gleichung genau eine Lösung hat?",
          [m`x^2 ${p < 0 ? "-" : "+"} ${tn(Math.abs(p))}x + q = 0`, m`q = ${ng(q, { mistakes: [{ value: Math.abs(h), message: "Genau eine Lösung heißt D = 0, also q = (p/2)² – quadriere noch." }, { value: p * p, message: "Erst p halbieren, dann quadrieren." }, { value: -q, message: "Aus (p/2)² − q = 0 folgt q = (p/2)²." }] })}`],
          "Genau eine Lösung gibt es, wenn die Diskriminante D = (p/2)² − q gleich 0 ist.",
          `D = ${$(`${tp(h)}^2 - q = 0`)} ⇒ q = ${de(q)}`,
          [{ title: "Bedingung", text: "Genau eine Lösung ⇔ D = 0.", math: `\\left(\\frac{${tn(p)}}{2}\\right)^2 - q = 0` }, { title: "Auflösen", text: `q = ${$(`${tp(h)}^2`)} = ${de(q)}` }],
          `Halbiere zuerst ${de(p)}: ${de(h)}. Quadriere dann ${de(h)}.`,
        )],
      };
    }
    const k = randInt(rng, 1, 12), q = k * k;
    return {
      steps: [st(
        "Für welche Werte von p hat die Gleichung genau eine Lösung?",
        [m`x^2 + px + ${q} = 0`, { ...lset([-2 * k, 2 * k], [{ value: k, message: "Aus (p/2)² = q folgt p/2 = ±√q – p ist doppelt so groß." }, { value: q, message: "Zieh die Wurzel und verdopple." }]), lead: "p ∈", noEmpty: true }],
        `D = (p/2)² − q = 0. Welche Zahlen ergeben quadriert ${de(q)}, und was heißt das für p?`,
        `(p/2)² = ${q} ⇒ p/2 = ±${k} ⇒ p = ±${2 * k}`,
        [{ title: "Bedingung", text: "Genau eine Lösung ⇔ D = 0.", math: `\\left(\\frac{p}{2}\\right)^2 = ${q}` }, { title: "Beide Vorzeichen", text: `p/2 = ${k} oder p/2 = −${k}, also p = ${2 * k} oder p = −${2 * k}.` }],
        `Ziehe die Wurzel aus ${de(q)}, das ergibt ${de(k)}. Für p verdoppelst du ${de(k)} und beachtest beide Vorzeichen.`,
      )],
    };
  }
  const kind = pick(rng, [0, 1, 2, 2, 0, 1, 2]);
  const { p, q } = retry(() => {
    const hh = level === 1 ? nz(rng, -6, 6) : pick(rng, [nz(rng, -6, 6), nz(rng, -5, 5) + 0.5]);
    const h = cl(hh), h2 = cl(h * h);
    const q = kind === 1 ? h2 : kind === 0 ? cl(h2 + randInt(rng, 1, 10)) : cl(h2 - randInt(rng, 1, 20));
    if (q === 0) return null;
    return { p: cl(2 * h), q };
  });
  const { h, D } = pqData(p, q);
  let eqTex = `${quadTex(1, p, q)} = 0`;
  const wrongD: { value: number; message: string }[] = [
    { value: cl(h * h + q), message: "q wird abgezogen: D = (p/2)² − q – achte auf das Vorzeichen von q." },
    { value: cl(p * p - q), message: "Erst halbieren, dann quadrieren: (p/2)²." },
    { value: cl(h - q), message: "Die Hälfte von p wird noch quadriert." },
  ];
  const worked: WorkedLine[] = [];
  let hintRetry = `Halbiere die Zahl vor x: ${de(h)}. Quadriere sie und ziehe die Zahl ohne x ab.`;
  if (level === 2) {
    const a = retry(() => { const a = pick(rng, [2, 3, 4, -2, -1, 0.5]); return Number.isInteger(a * p) && Number.isInteger(a * q) ? a : null; });
    eqTex = `${quadTex(a, a * p, a * q)} = 0`;
    const bh = cl((a * p) / 2);
    wrongD.push({ value: cl(bh * bh - a * q), message: `Bring die Gleichung zuerst auf Normalform: Teile durch ${dp(a)}.` });
    worked.push({ title: "Normalform", text: `Ich teile durch ${dp(a)}.`, math: `${quadTex(1, p, q)} = 0` });
    hintRetry = `Teile zuerst durch ${dp(a)}: p = ${de(p)}, q = ${de(q)}. Setze dann p/2 = ${de(h)} in D ein.`;
  }
  worked.push(
    { title: "Diskriminante", text: `p = ${de(p)}, q = ${de(q)}.`, math: `D = ${tp(h)}^2 - ${tp(q)} = ${tn(D)}` },
    { title: "Anzahl", text: `D ${D > 0 ? "> 0: zwei Lösungen" : D === 0 ? "= 0: genau eine Lösung" : "< 0: keine Lösung"}.` },
  );
  return {
    steps: [st(
      "Berechne die Diskriminante und entscheide, wie viele Lösungen die Gleichung hat.",
      [m`${eqTex}`, m`D = \left(\frac{p}{2}\right)^2 - q = ${ng(D, { mistakes: wrongD })}`, tx("Die Gleichung hat ", selM(ANZ, anzIndex(D), { 0: "Keine Lösung gibt es nur, wenn D negativ ist.", 1: "Genau eine Lösung gibt es nur bei D = 0.", 2: "Zwei Lösungen gibt es nur, wenn D positiv ist." }), ".")],
      level === 2
        ? `Teile alle Glieder von ${$(eqTex)} durch die Zahl vor x². Was steht dann vor x²?`
        : `In ${$(eqTex)}: Welche Zahl steht vor x, welche ohne x? Setze beide in D = (p/2)² − q ein.`,
      `D = ${$(`${tp(h)}^2 - ${tp(q)} = ${tn(D)}`)} → ${ANZ[anzIndex(D)]}`,
      worked,
      hintRetry,
    )],
  };
}

// pq-loesen -------------------------------------------------------------------

function pqLoesen(level: Level, rng: Rng): Draft {
  let p: number, q: number, a = 1;
  if (level === 1) {
    ({ p, q } = retry(() => {
      const r1 = nz(rng, -9, 9), r2 = nz(rng, -9, 9);
      if (r1 === r2 || (r1 + r2) % 2 !== 0 || r1 + r2 === 0) return null;
      return pqFromRoots(r1, r2);
    }));
  } else if (level === 2) {
    ({ p, q } = retry(() => {
      if (coin(rng, 0.2)) {
        // genau eine Lösung bzw. keine Lösung
        const hh = pick(rng, [nz(rng, -7, 7), nz(rng, -6, 6) + 0.5]);
        return { p: cl(2 * hh), q: coin(rng) ? cl(hh * hh) : cl(hh * hh + randInt(rng, 1, 9)) };
      }
      const r1 = nz(rng, -9, 12), r2 = nz(rng, -9, 12);
      const s = r1 + r2;
      if (r1 === r2 || s <= 0 || (s % 2 === 0 && coin(rng, 0.6))) return null;
      return pqFromRoots(r1, r2);
    }));
  } else {
    ({ p, q, a } = retry(() => {
      const a = pick(rng, [2, 5, -2, 0.5, -1, 10, 3]);
      const b = nz(rng, -12, 12), c = nz(rng, -15, 15);
      const p = cl(b / a), q = cl(c / a);
      // p/2 und D mit höchstens zwei Nachkommastellen (exakt eingebbar)
      if (!Number.isInteger(cl(p * 50)) || !Number.isInteger(cl(q * 100))) return null;
      const D = cl((p / 2) ** 2 - q);
      if (!Number.isInteger(cl(D * 100))) return null;
      if (D <= 0 && !coin(rng, 0.15)) return null;
      if (D === 0) return null;
      // Lösungen, die sich exakt angeben lassen, brauchen keine Rundung
      if (D > 0 && roots(1, p, q).every((x) => Number.isInteger(cl(x * 100)))) return null;
      return { p, q, a };
    }));
  }
  const { h, D, sols } = pqData(p, q);
  const round = level === 3 ? 2 : undefined;
  const content: Content[] = [];
  if (level === 3) content.push(
    tx("Was entscheidet bei der p-q-Formel über die Anzahl der Lösungen?"),
    choiceM(rng, "Der Term unter der Wurzel.", [
      { text: "Das Minus vor p/2.", message: "Das Minus verschiebt die Lösungen nur auf der Zahlengeraden – über ihre Anzahl entscheidet es nicht." },
      { text: "Das ±-Zeichen.", message: "Das ± erzeugt die zweite Lösung aus einer Wurzel. Ob es eine Wurzel gibt, entscheidet der Term darunter." },
    ]),
  );
  if (a !== 1) content.push(m`${quadTex(a, cl(a * p), cl(a * q))} = 0`, tx("Normalform:"), m`x^2 + ${ng(p, { mistakes: [{ value: cl(a * p), message: `Teile auch das x-Glied durch ${dp(a)}.` }] })}x + ${ng(q, { mistakes: [{ value: cl(a * q), message: `Teile auch die Zahl durch ${dp(a)}.` }] })} = 0`);
  else content.push(m`${quadTex(1, p, q)} = 0`);
  if (level === 1) content.push(m`p = ${ng(p, { mistakes: [{ value: -p, message: "p mit Vorzeichen ablesen." }] })},\qquad q = ${ng(q, { mistakes: [{ value: -q, message: "q mit Vorzeichen ablesen." }] })}`);
  content.push(m`x_{1,2} = -\left(${ng(h, { mistakes: [{ value: -h, message: "Setze p/2 mit Vorzeichen ein – das Minus steht schon vor der Klammer." }, { value: p, message: "Halbiere p." }] })}\right) \pm \sqrt{${ng(D, { mistakes: [{ value: cl(h * h + q), message: "q wird abgezogen – achte auf das Vorzeichen von q." }, { value: cl(p * p - q), message: "Unter die Wurzel gehört (p/2)², nicht p²." }, { value: cl(h - q), message: "Quadriere p/2 noch." }] })}}`);
  const wrongSols: { value: number; message: string }[] = [];
  const dq = cl(h * h + q);
  if (dq >= 0) for (const s of [-h - Math.sqrt(dq), -h + Math.sqrt(dq)]) wrongSols.push({ value: round ? rd(s, 2) : cl(s), message: "Unter der Wurzel: q wird abgezogen. Prüfe das Vorzeichen von q." });
  if (D >= 0) for (const s of sols) wrongSols.push({ value: round ? rd(-s, 2) : cl(-s), message: "Vor p/2 steht ein Minus: −(p/2). Achte auf das Vorzeichen." });
  content.push(lset(sols, wrongSols, round ? { round } : {}));
  const solLine = `${$(`x_{1,2} = ${tn(-h)} \\pm \\sqrt{${tn(D)}}`)} ⇒ ${D < 0 ? "L = { }" : round ? `x ≈ ${sols.map((s) => approx(s)).join(" oder x ≈ ")}` : lText(sols)}`;
  const hintRetry = a === -1
    ? `Vor x² steht nur ein Minus. Teile die Glieder durch diese negative Zahl und drehe dabei die Vorzeichen.`
    : a !== 1
      ? `Teile zuerst alle Glieder durch ${dp(a)}, dann steht vor x² nichts mehr. Setze danach p/2 mit Vorzeichen in die Formel ein.`
      : `In ${$(`${quadTex(1, p, q)} = 0`)} ist p = ${de(p)}. Bilde p : 2 und setze es mit Vorzeichen ein.`;
  return {
    steps: [st(
      level === 3 ? "Löse mit der p-q-Formel. Runde die Lösungen auf Hundertstel." : "Löse mit der p-q-Formel und gib die Lösungsmenge an.",
      content,
      a !== 1 ? "Zuerst durch die Zahl vor x² teilen. Dann p/2 mit Vorzeichen einsetzen." : "p/2 mit Vorzeichen in die Klammer, unter die Wurzel (p/2)² − q.",
      level === 3 ? `Der Term unter der Wurzel entscheidet über die Anzahl: Ist (p/2)² − q negativ, gibt es keine reelle Lösung. ${solLine}` : solLine,
      [...(a !== 1 ? [{ title: "Normalform", text: `Ich teile durch ${dp(a)}.`, math: `${quadTex(1, p, q)} = 0` }] : []), ...workedPq(p, q)],
      hintRetry,
    )],
  };
}

// pq-fehler -------------------------------------------------------------------

function pqFehler(level: Level, rng: Rng): Draft {
  const nm = name9(rng);
  const correct = rng() < 0.18;
  type Err = "none" | "signH" | "qSign" | "calc" | "notDiv" | "onlyP" | "sqrtNeg" | "dPlus";
  const kinds: Err[] = level === 1 ? ["signH", "qSign", "calc"] : level === 2 ? ["notDiv", "onlyP", "signH", "qSign"] : ["sqrtNeg", "qSign", "dPlus", "signH"];
  const err: Err = correct ? "none" : pick(rng, kinds);
  // Gleichung: Stufe 1 und 3 in Normalform (evtl. erst sortiert), Stufe 2 mit a ≠ 1
  const neg = (level === 3 && (err === "sqrtNeg" || (err === "none" && coin(rng, 0.4)))) || (level === 1 && (err === "none" || err === "signH") && coin(rng, 0.25));
  const { p, q } = retry(() => {
    if (neg) { const hh = nz(rng, -5, 5), k = randInt(rng, 1, 4); return { p: 2 * hh, q: hh * hh + k * k }; }
    const r1 = nz(rng, -9, 9), r2 = nz(rng, -9, 9);
    if (r1 === r2 || (r1 + r2) % 2 !== 0 || r1 + r2 === 0) return null;
    if (err === "qSign" && r1 * r2 > 0 && coin(rng)) return null;
    return { p: -(r1 + r2), q: r1 * r2 };
  });
  const a = level === 2 ? pick(rng, [2, 3, 4, 5, -2]) : 1;
  const sols = pqData(p, q).sols;
  type Row = { tex: string; wrong?: boolean; fix?: { l: TexArg; r: TexArg } };
  const rows: Row[] = [];
  let given: string;
  // Zeile(n) bis zur Normalform
  if (a !== 1) {
    given = `${quadTex(a, a * p, a * q)} = 0`;
    rows.push({ tex: given });
    if (err === "onlyP") rows.push({
      tex: `${quadTex(1, p, a * q)} = 0`, wrong: true,
      fix: { l: m`${quadTex(1, p, 0)} + ${ng(q, { mistakes: [{ value: a * q, message: `Beim Teilen durch ${dp(a)} muss auch die Zahl ohne x geteilt werden.` }] })}`, r: "0" },
    });
    else if (err !== "notDiv") rows.push({ tex: `${quadTex(1, p, q)} = 0` });
  } else if (coin(rng)) {
    given = `${quadTex(1, p, 0)} = ${tn(-q)}`;
    rows.push({ tex: `${quadTex(1, p, q)} = 0` });
  } else {
    given = `${quadTex(1, p, q)} = 0`;
    rows.push({ tex: given });
  }
  // abgelesene Werte (ggf. falsch)
  const pU = err === "notDiv" ? a * p : p;
  const qU = err === "notDiv" || err === "onlyP" ? a * q : err === "qSign" ? -q : q;
  const readWrong = err === "notDiv" || err === "qSign";
  rows.push({
    tex: `p = ${tn(pU)},\\quad q = ${tn(qU)}`, wrong: readWrong,
    ...(readWrong ? {
      fix: {
        l: "p",
        r: m`${ng(p, { mistakes: err === "notDiv" ? [{ value: a * p, message: `Vor x² steht ${de(a)} – erst durch ${dp(a)} teilen, dann p ablesen.` }] : [] })},\\quad q = ${ng(q, { mistakes: [{ value: err === "notDiv" ? a * q : -q, message: err === "notDiv" ? `Beim Teilen durch ${dp(a)} muss auch die Zahl ohne x geteilt werden.` : `q ist die Zahl ohne x mit ihrem Vorzeichen: q = ${de(q)}.` }] })}`,
      },
    } : {}),
  });
  const h = cl(pU / 2);
  const c0 = err === "signH" ? h : -h;
  const signWrong = err === "signH";
  rows.push({
    tex: `x_{1,2} = ${signWrong ? tn(h) : `-${tp(h)}`} \\pm \\sqrt{${tp(h)}^2 - ${tp(qU)}}`, wrong: signWrong,
    ...(signWrong ? { fix: { l: "x_{1,2}", r: m`${ng(-h, { mistakes: [{ value: h, message: `Vor p/2 gehört ein Minus: −p/2 = ${de(-h)}, nicht ${de(h)}.` }] })} \pm \sqrt{${tp(h)}^2 - ${tp(qU)}}` } } : {}),
  });
  const Dtrue = cl(h * h - qU);
  const Dshown = err === "dPlus" ? cl(h * h + Math.abs(qU)) : Dtrue;
  const plusWrong = err === "dPlus" && Dshown !== Dtrue;
  rows.push({
    tex: `x_{1,2} = ${tn(c0)} \\pm \\sqrt{${tn(Dshown)}}`, wrong: plusWrong,
    ...(plusWrong ? { fix: { l: "x_{1,2}", r: m`${tn(c0)} \pm \sqrt{${ng(Dtrue, { mistakes: [{ value: Dshown, message: `Unter der Wurzel wird q abgezogen: (p/2)² − q = ${de(Dtrue)}, nicht ${de(Dshown)}.` }] })}}` } } : {}),
  });
  let shownSols: number[] = [];
  if (Dshown < 0 && err !== "sqrtNeg") rows[rows.length - 1].tex += ` \\;\\Rightarrow\\; \\text{keine Lösung}`;
  else if (Dshown < 0) {
    const w = Math.sqrt(-Dshown);
    rows.push({
      tex: `x_{1,2} = ${tn(c0)} \\pm ${tn(w)}`, wrong: true,
      fix: { l: "x_{1,2}", r: m`${tn(c0)} \pm \sqrt{${ng(Dshown, { mistakes: [{ value: w, message: `Unter der Wurzel steht ${de(Dshown)}. Aus einer negativen Zahl kann man keine Wurzel ziehen.` }] })}}` },
    });
    shownSols = [c0 - w, c0 + w];
  } else if (isSq(Dshown)) {
    const w = Math.sqrt(Dshown);
    rows.push({ tex: `x_{1,2} = ${tn(c0)} \\pm ${tn(w)}` });
    shownSols = [c0 - w, c0 + w];
    if (err === "calc") {
      const slip = pick(rng, [-1, 1, 2]);
      rows.push({
        tex: `x_1 = ${tn(c0 - w)},\\quad x_2 = ${tn(c0 + w + slip)}`, wrong: true,
        fix: { l: `x_1 = ${tn(c0 - w)},\\quad x_2`, r: m`${ng(c0 + w, { mistakes: [{ value: c0 + w + slip, message: "Rechne x₂ nach." }] })}` },
      });
      shownSols = [c0 - w, c0 + w + slip];
    } else rows.push({ tex: `x_1 = ${tn(c0 - w)},\\quad x_2 = ${tn(c0 + w)}` });
  }
  // „dPlus“ ohne Wirkung (q = 0) oder Fehler ohne sichtbare Zeile: als fehlerfrei behandeln
  const wrongIdx = rows.findIndex((r) => r.wrong);
  const labels = [...rows.map((_, i) => `(${i + 1})`), "kein Fehler"];
  const answer = wrongIdx >= 0 ? wrongIdx : labels.length - 1;
  const why: Record<Err, string> = {
    none: "Alle Zeilen stimmen.",
    signH: `Vor p/2 gehört ein Minus: −p/2 = ${de(-h)}, nicht ${de(h)}.`,
    qSign: `q ist die Zahl ohne x mit ihrem Vorzeichen: q = ${de(q)}.`,
    calc: "Die letzte Rechnung stimmt nicht – rechne x₂ nach.",
    notDiv: `Vor x² steht ${de(a)}. Erst durch ${dp(a)} teilen, dann p und q ablesen.`,
    onlyP: `Beim Teilen durch ${dp(a)} muss auch die Zahl ohne x geteilt werden.`,
    sqrtNeg: `Unter der Wurzel steht ${de(Dshown)}. Aus einer negativen Zahl kann man keine Wurzel ziehen.`,
    dPlus: "Unter der Wurzel wird q abgezogen – achte auf das Vorzeichen.",
  };
  const e2 = wrongIdx >= 0 ? err : "none";
  const msgs = Object.fromEntries(labels.map((_, i) => [i,
    i === labels.length - 1 ? "Rechne jede Zeile nach – irgendwo steckt ein Fehler." : wrongIdx < 0 || i < wrongIdx ? "Diese Zeile stimmt – rechne sie nach." : "Hier wird mit einem Fehler aus einer früheren Zeile weitergerechnet."]));
  // Zeilen-Labels mischen (Antwortposition streuen); Hinweise auf die neuen Positionen umziehen
  const order = shuffle(rng, labels.map((_, i) => i));
  const shownLabels = order.map((i) => labels[i]);
  const shownAnswer = order.indexOf(answer);
  const shownMsgs = Object.fromEntries(order.map((orig, pos) => [pos, msgs[orig]]));
  const table = chainTex(rows.map((r, i) => ({ l: r.tex.includes("=") ? r.tex.split("=")[0] : r.tex, r: r.tex.includes("=") ? r.tex.split("=").slice(1).join("=") : "", label: `(${i + 1})` })), { align: "left" });
  const solMist = shownSols.filter((v) => !sols.some((s0) => Math.abs(s0 - v) < 1e-9)).map((value) => ({ value, message: "Das ist das Ergebnis mit dem Fehler – rechne ab der fehlerhaften Zeile neu." }));
  for (const s0 of sols) solMist.push({ value: -s0, message: "Vor p/2 steht ein Minus – achte auf das Vorzeichen." });
  const hasFix = wrongIdx >= 0 && rows[wrongIdx].fix !== undefined;
  const corrText: Record<Err, string> = {
    none: "",
    signH: `Richtig ist −p/2 = ${de(-h)}.`,
    qSign: `Richtig ist q = ${de(q)}.`,
    calc: `Richtig ist x₂ = ${de(c0 + Math.sqrt(Math.max(Dshown, 0)))}.`,
    notDiv: `Nach dem Teilen durch ${dp(a)}: p = ${de(p)}, q = ${de(q)}.`,
    onlyP: `Nach dem Teilen durch ${dp(a)}: q = ${de(q)}.`,
    sqrtNeg: `Unter der Wurzel steht ${de(Dshown)} < 0: keine Lösung.`,
    dPlus: `Unter der Wurzel steht ${de(Dtrue)}.`,
  };
  const at = (tex: string) => {
    const i = tex.indexOf("=");
    return i >= 0 ? { l: tex.slice(0, i), r: tex.slice(i + 1) } : { l: tex, r: "" };
  };
  const correction = chainTex(rows.map((row, i) => ({ ...(i === wrongIdx && row.fix ? row.fix : at(row.tex)), label: `(${i + 1})` })), { align: "left" });
  return {
    intro: [tx(`${nm} löst die Gleichung `, $(given), " so:"), table],
    steps: [
      st(
        "Tippe die Zeile an, in der der erste Fehler steckt – oder „kein Fehler“.",
        [choiceFixed(shownLabels, shownAnswer, shownMsgs)],
        `Vergleiche die Zeilen (1) bis (${rows.length}) mit der Normalform. Prüfe in jeder Zeile p, q und den Term unter der Wurzel.`,
        wrongIdx >= 0 ? `Fehler in Zeile (${wrongIdx + 1}): ${why[e2]}` : "Die Rechnung ist fehlerfrei.",
        [{ title: "Prüfen", text: wrongIdx >= 0 ? `Zeile (${wrongIdx + 1}): ${why[e2]}` : why.none }, { title: "Richtig", text: lText(sols) }],
      ),
      // ohne Fehler steht die Lösungsmenge schon da: nichts mehr selbst angeben
      ...(wrongIdx < 0 ? [] : [
        st(
          hasFix ? "Korrigiere genau die Zeile, in der der Fehler steckt." : "Gib die richtige Lösungsmenge an.",
          hasFix ? [correction] : [m`${given}`, lset(sols, solMist)],
          hasFix ? `In Zeile (${wrongIdx + 1}) steht eine Lücke. Setze die Werte aus der Zeile davor ein.` : "Die Rechnung stimmt. Übernimm das Ergebnis in die Lösungsmenge.",
          hasFix ? `${corrText[e2]} ${lText(sols)}` : lText(sols),
          hasFix ? [{ title: "Fehlerzeile", text: why[e2] }, ...workedPq(p, q)] : workedPq(p, q),
        ),
      ]),
    ],
  };
}


// pq-verfahren-waehlen ---------------------------------------------------------

const METHODS4 = ["Wurzelziehen", "Ausklammern", "Satz vom Nullprodukt", "p-q-Formel"];
type MEq = { tex: string; method: number; sols: number[]; why: string };

function methodEq(rng: Rng, method: number, reshape: boolean): MEq {
  if (reshape) {
    const t = randInt(rng, 0, 3);
    if (t === 0) {
      const { r1, r2 } = retry(() => { const r1 = randInt(rng, 1, 9), r2 = -randInt(rng, 1, 9); return r1 + r2 !== 0 ? { r1, r2 } : null; });
      const b = -(r1 + r2), c = r1 * r2;
      return { tex: `x${shiftTex(-b)} = ${-c}`, method: 3, sols: [r2, r1], why: `Ausmultipliziert: ${$(`${quadTex(1, b, c)} = 0`)} – alle drei Glieder sind da.` };
    }
    if (t === 1) {
      const k = randInt(rng, 2, 9), c = randInt(rng, 1, 20);
      return { tex: `x^2 + ${c} = ${k * k + c}`, method: 0, sols: [-k, k], why: `Umgeformt: ${$(`x^2 = ${k * k}`)}.` };
    }
    if (t === 2) {
      const a = pick(rng, [2, 3, 4]), b = nz(rng, -9, 9);
      return { tex: `${a}x^2 = ${tn(a * b)}x`, method: 1, sols: [0, b], why: `Umgeformt: ${$(`${quadTex(a, -a * b, 0)} = 0`)} – keine Zahl ohne x.` };
    }
    // (x + u)² = …  mit Lösungen r1, r2  → rechte Seite linear (mit x-Glied und Zahl, sonst wäre Wurzelziehen schneller)
    const { r1, r2, u } = retry(() => {
      const r1 = nz(rng, -7, 7), r2 = nz(rng, -7, 7), u = nz(rng, -4, 4);
      if (r1 === r2 || r1 + r2 === 0) return null;
      if (2 * u + (r1 + r2) === 0 || u * u - r1 * r2 === 0) return null;
      return { r1, r2, u };
    });
    const b = -(r1 + r2), c = r1 * r2;
    return { tex: `${shiftTex(-u)}^2 = ${linTex(2 * u - b, u * u - c)}`, method: 3, sols: [r1, r2].sort((x, y) => x - y), why: `Ausmultipliziert und sortiert: ${$(`${quadTex(1, b, c)} = 0`)}.` };
  }
  if (method === 0) {
    const k = randInt(rng, 1, 9);
    const d = nz(rng, -5, 5);
    return coin(rng)
      ? { tex: `x^2 - ${k * k} = 0`, method, sols: [-k, k], why: "Nur x² und eine Zahl." }
      : { tex: `${shiftTex(d)}^2 = ${k * k}`, method, sols: [d - k, d + k], why: "Links ein Quadrat, rechts eine Zahl." };
  }
  if (method === 1) {
    const a = pick(rng, [1, 2, 3, -1]), b = nz(rng, -9, 9);
    return { tex: `${quadTex(a, a * b, 0)} = 0`, method, sols: [0, -b], why: "Keine Zahl ohne x: x ausklammern." };
  }
  if (method === 2) {
    const r1 = nz(rng, -9, 9), r2 = retry(() => { const v = nz(rng, -9, 9); return v !== r1 ? v : null; });
    return { tex: `${factTex(1, r1, r2)} = 0`, method, sols: [r1, r2].sort((x, y) => x - y), why: "Links steht schon ein Produkt, rechts 0." };
  }
  const { r1, r2 } = retry(() => { const r1 = nz(rng, -9, 9), r2 = nz(rng, -9, 9); return r1 !== r2 && r1 + r2 !== 0 ? { r1, r2 } : null; });
  return { tex: `${quadTex(1, -(r1 + r2), r1 * r2)} = 0`, method: 3, sols: [r1, r2].sort((x, y) => x - y), why: "x², x-Glied und Zahl kommen vor." };
}

function methodSel(method: number) {
  const msg: Record<number, string> = {};
  for (let i = 0; i < 4; i++) {
    if (i === method) continue;
    msg[i] = i === 3 ? "Die p-q-Formel geht immer – hier gibt es aber einen schnelleren Weg." : i === 2 ? "Der Satz vom Nullprodukt braucht links ein Produkt und rechts 0." : i === 1 ? "Ausklammern hilft, wenn es keine Zahl ohne x gibt." : "Wurzelziehen passt, wenn x nur im Quadrat vorkommt.";
  }
  const sel = selM(METHODS4, method, msg);
  // p-q-Formel bei einfachen Gleichungen: richtig, aber nicht am schnellsten → Anmerkung
  if (method !== 3 && sel.mistakes) for (const mm of sel.mistakes) if (mm.option === 3) (mm as { remark?: boolean }).remark = true;
  return sel;
}

function pqVerfahren(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kinds = retry(() => { const ks = [0, 1, 2, 3].map(() => randInt(rng, 0, 3)); return new Set(ks).size >= 3 ? ks : null; });
    const list = kinds.map((k) => methodEq(rng, k, false));
    return {
      steps: [st(
        "Wähle zu jeder Gleichung das schnellste Verfahren.",
        [{ t: "table", head: [["Gleichung"], ["Verfahren"]], rows: list.map((e) => [[$(e.tex)], [methodSel(e.method)]]) }],
        `Bei ${$(list[0].tex)} und ${$(list[1].tex)}: Welche Glieder kommen vor, welche fehlen?`,
        list.map((e) => `${$(e.tex)}: ${METHODS4[e.method]}`).join(" · "),
        list.map((e) => ({ text: `${$(e.tex)}: **${METHODS4[e.method]}** – ${e.why}` })),
      )],
    };
  }
  const e = methodEq(rng, randInt(rng, 0, 3), level === 3);
  const hintRetry = e.method === 0 ? `In ${$(e.tex)} kommt x nur als Quadrat vor. Stelle das Quadrat frei und ziehe die Wurzel.`
    : e.method === 1 ? `In ${$(e.tex)} fehlt die Zahl ohne x. Bringe alles auf eine Seite und klammere x aus.`
      : e.method === 2 ? `In ${$(e.tex)} steht links schon ein Produkt und rechts 0. Ein Faktor muss 0 sein.`
        : level === 3 ? `In ${$(e.tex)} zuerst alles umformen und nach links bringen. Dann stehen x², x-Glied und Zahl da.`
          : `In ${$(e.tex)} kommen x², x-Glied und Zahl vor. Setze p und q in die p-q-Formel ein.`;
  return {
    steps: [st(
      level === 3 ? "Forme um, wähle das schnellste Verfahren und löse die Gleichung." : "Wähle das schnellste Verfahren und löse die Gleichung.",
      [m`${e.tex}`, tx("Verfahren: ", methodSel(e.method)), lset(e.sols)],
      level === 3
        ? `In ${$(e.tex)}: Forme um und sortiere. Welche Glieder stehen dann links?`
        : `In ${$(e.tex)}: Welche Glieder kommen vor, welche fehlen?`,
      `${METHODS4[e.method]}: ${lText(e.sols)}`,
      [{ title: "Verfahren", text: `**${METHODS4[e.method]}** – ${e.why}` }, { title: "Lösen", text: lText(e.sols) }],
      hintRetry,
    )],
  };
}

// pq-gleichung-bilden -----------------------------------------------------------

function pqBilden(level: Level, rng: Rng): Draft {
  if (level === 3) {
    if (coin(rng)) {
      const p = nz(rng, -10, 10), h2 = cl((p / 2) ** 2);
      const ex = Math.floor(h2) + randInt(rng, 1, 5);
      const hintRetry = `Rechne zuerst (p/2)²: ${$(`\\left(\\frac{${tn(p)}}{2}\\right)^2`)} = ${de(h2)}. Für keine Lösung muss q größer als ${de(h2)} sein.`;
      return {
        steps: [st(
          "Ergänze eine Zahl, sodass die Gleichung keine Lösung hat.",
          [m`x^2 ${p < 0 ? "-" : "+"} ${Math.abs(p)}x + ${ng(ex, { accept: `x > ${h2}`, mistakes: [{ value: h2, message: "Dann ist D = 0 – das gibt genau eine Lösung." }, { value: 0, message: "Mit q = 0 kann man x ausklammern – dann gibt es Lösungen." }, ...Array.from({ length: 30 }, (_, i) => Math.ceil(h2) - 1 - i).filter((v) => v !== 0 && v < h2).map((value) => ({ value, message: `Dann ist D > 0: zwei Lösungen. q muss größer als (p/2)² = ${de(h2)} sein.` }))] })} = 0`],
          "Keine Lösung gibt es, wenn D = (p/2)² − q negativ ist. Wie groß muss q dann sein?",
          `D = ${de(h2)} − q < 0 gilt für jedes q > ${de(h2)}, z. B. q = ${de(ex)}.`,
          [{ title: "Bedingung", text: "Keine Lösung ⇔ D < 0.", math: `\\left(\\frac{${tn(p)}}{2}\\right)^2 - q < 0 \\;\\Leftrightarrow\\; q > ${tn(h2)}` }, { title: "Beispiel", text: `q = ${de(ex)} (jede Zahl größer als ${de(h2)} passt)` }],
          hintRetry,
        )],
      };
    }
    const k = randInt(rng, 2, 7), q = k * k;
    const ex = retry(() => { const v = randInt(rng, -(2 * k - 1), 2 * k - 1); return v !== 0 || k === 1 ? v : null; });
    const hintRetry = `Mit q = ${de(q)} ist D = (p/2)² − ${de(q)}. Für keine Lösung muss (p/2)² kleiner als ${de(q)} sein.`;
    return {
      steps: [st(
        "Ergänze eine Zahl, sodass die Gleichung keine Lösung hat.",
        [m`x^2 + ${ng(ex, { accept: `x > ${-2 * k} and x < ${2 * k}`, mistakes: [{ value: 2 * k, message: "Dann ist D = 0 – das gibt genau eine Lösung." }, { value: -2 * k, message: "Dann ist D = 0 – das gibt genau eine Lösung." }, ...Array.from({ length: 20 }, (_, i) => 2 * k + 1 + i).flatMap((v) => [v, -v]).map((value) => ({ value, message: `Dann ist (p/2)² größer als ${q}: zwei Lösungen. p muss zwischen −${2 * k} und ${2 * k} liegen.` }))] })}x + ${q} = 0`],
        "Keine Lösung gibt es, wenn (p/2)² kleiner als q ist.",
        `(p/2)² < ${q} gilt für −${2 * k} < p < ${2 * k}, z. B. p = ${de(ex)}.`,
        [{ title: "Bedingung", text: "Keine Lösung ⇔ D < 0.", math: `\\left(\\frac{p}{2}\\right)^2 < ${q} \\;\\Leftrightarrow\\; -${2 * k} < p < ${2 * k}` }, { title: "Beispiel", text: `p = ${de(ex)}` }],
        hintRetry,
      )],
    };
  }
  const { r1, r2 } = retry(() => {
    if (level === 1) { const r1 = randInt(rng, 1, 12), r2 = randInt(rng, 1, 12); return r1 !== r2 ? { r1, r2 } : null; }
    if (coin(rng, 0.3)) { const r = nz(rng, -8, 8); return { r1: r, r2: r }; }
    const r1 = randInt(rng, 1, 9), r2 = -randInt(rng, 1, 9);
    return r1 + r2 !== 0 ? { r1, r2 } : null;
  });
  const p = -(r1 + r2), q = r1 * r2;
  const sols = r1 === r2 ? [r1] : [r1, r2];
  return {
    steps: [st(
      r1 === r2 ? `Gib eine Gleichung in Normalform an, die nur die Lösung ${de(r1)} hat.` : `Gib eine Gleichung in Normalform an, die genau die Lösungen ${de(Math.min(r1, r2))} und ${de(Math.max(r1, r2))} hat.`,
      [m`x^2 + ${ng(p, { mistakes: [{ value: r1 + r2, message: `Multipliziere ${$(factTex(1, r1, r2))} aus: Achte auf das Vorzeichen.` }, { value: r1 * r2, message: "Vor x steht die (negative) Summe der Lösungen, nicht ihr Produkt." }] })}x + ${ng(q, { mistakes: [{ value: -q, message: "Die Zahl ohne x ist das Produkt der Lösungen – achte auf das Vorzeichen." }, { value: r1 + r2, message: "Die Zahl ohne x ist das Produkt der Lösungen." }] })} = 0`],
      r1 === r2
        ? `Die Lösung ${de(r1)} steht im Text. Setze sie in (x − x₁)(x − x₂) mit x₁ = x₂ = ${de(r1)} ein.`
        : `Die Lösungen ${de(Math.min(r1, r2))} und ${de(Math.max(r1, r2))} stehen im Text. Setze sie in (x − x₁)(x − x₂) ein.`,
      `${$(`${factTex(1, r1, r2)} = ${quadTex(1, p, q)} = 0`)}`,
      [
        { title: "Produkt ansetzen", text: `Nach dem Satz vom Nullprodukt hat ${$(`${factTex(1, r1, r2)} = 0`)} genau diese Lösungen.` },
        { title: "Ausmultiplizieren", text: "Mit der binomischen Formel bzw. gliedweise.", math: `${factTex(1, r1, r2)} = ${quadTex(1, p, q)}` },
        { title: "Probe", text: `${lText(sols)}` },
      ],
    )],
  };
}

// pq-sachaufgabe --------------------------------------------------------------

type Sach = {
  ctx: string; xName: string; intro: string; eqTex: string; model: string; wrongModels: { equation: string; message: string }[];
  norm: [number, number]; ask: string; unit: string; answer: number; negMsg: string;
  extra?: { label: string; value: number; unit: string };
  /** weitere Fehlerhinweise für das Antwortfeld */
  ansMist?: { value: number; message: string }[];
  /** Lösungsweg „Gleichung aufstellen“: die Gedankenschritte vor der fertigen Gleichung */
  way: WorkedLine[];
  /** Sachskizze zur Einleitung (zählt nicht zum Fingerabdruck) */
  sketch?: Content;
  /** eigener S1-Tipp für Stufe 3, wenn der allgemeine Text nicht die Hürde trifft */
  hint3?: string;
};

function sachGen(rng: Rng, level: Level): Sach {
  const pool = level === 3 ? ["weg", "rahmen", "diagonale"] : ["zahlen", "zahlenD", "beet", "plakat", "quadrat", "pool", "handtuch"];
  const kind = pick(rng, pool);
  const nm = name9(rng);
  if (kind === "zahlen") {
    const n = randInt(rng, 4, 19);
    const P = n * (n + 1);
    return { ctx: "zahlenrätsel: aufeinanderfolgend", xName: "die kleinere Zahl", intro: `Das Produkt zweier aufeinanderfolgender natürlicher Zahlen ist ${P}.`, eqTex: `x(x + 1) = ${tn(P)}`, model: `x(x+1)=${P}`, wrongModels: [{ equation: `x+x+1=${P}`, message: "Das Produkt heißt: die Zahlen werden multipliziert." }, { equation: `x*x=${P}`, message: "Die zweite Zahl ist um 1 größer: x + 1." }, { equation: `x*x+1=${P}`, message: "Klammer vergessen: x · (x + 1)." }], way: [{ title: "Unbekannte", text: `Die kleinere Zahl nenne ich x. Die nächste natürliche Zahl ist um 1 größer, also x + 1.` }, { title: "Produkt", text: `Die beiden Zahlen werden multipliziert, und das Produkt ist ${P}: x · (x + 1) = ${P}.` }], norm: [1, -P], ask: "Kleinere Zahl:", unit: "", answer: n, negMsg: "Gesucht ist eine natürliche Zahl – negative Zahlen scheiden aus." };
  }
  if (kind === "zahlenD") {
    const n = randInt(rng, 3, 15), d = randInt(rng, 2, 7);
    const P = n * (n + d);
    return { ctx: "zahlenrätsel: differenz", xName: "die gedachte Zahl", intro: `${nm} denkt sich eine natürliche Zahl. Multipliziert man sie mit der um ${d} größeren Zahl, erhält man ${P}.`, eqTex: `x(x + ${d}) = ${tn(P)}`, model: `x(x+${d})=${P}`, wrongModels: [{ equation: `x+x+${d}=${P}`, message: "Die Zahlen werden multipliziert, nicht addiert." }, { equation: `x(x-${d})=${P}`, message: `Die zweite Zahl ist um ${d} größer.` }, { equation: `x*x+${d}=${P}`, message: `Klammer vergessen: x · (x + ${d}).` }], way: [{ title: "Unbekannte", text: `Die gedachte Zahl nenne ich x. Die um ${d} größere Zahl ist x + ${d}.` }, { title: "Produkt", text: `Die beiden Zahlen werden multipliziert, und das Produkt ist ${P}: x · (x + ${d}) = ${P}.` }], norm: [d, -P], ask: "Gedachte Zahl:", unit: "", answer: n, negMsg: "Gesucht ist eine natürliche Zahl – negative Zahlen scheiden aus." };
  }
  if (kind === "beet" || kind === "pool" || kind === "handtuch") {
    const cfg = kind === "beet" ? { w: [2, 9], d: [1, 5], u: "m", what: "Ein rechteckiges Gemüsebeet im Schulgarten", ctx: "garten: beet" }
      : kind === "pool" ? { w: [3, 8], d: [2, 6], u: "m", what: "Ein rechteckiges Planschbecken im Freibad", ctx: "freibad: becken" }
        : { w: [70, 100], d: [60, 100], u: "cm", what: "Ein rechteckiges Strandtuch", ctx: "urlaub: strandtuch" };
    const w = kind === "handtuch" ? 10 * randInt(rng, cfg.w[0] / 10, cfg.w[1] / 10) : randInt(rng, cfg.w[0], cfg.w[1]);
    const d = kind === "handtuch" ? 10 * randInt(rng, cfg.d[0] / 10, cfg.d[1] / 10) : randInt(rng, cfg.d[0], cfg.d[1]);
    const A = w * (w + d);
    return { ctx: cfg.ctx, xName: "die Breite", intro: `${cfg.what} ist ${d} ${cfg.u} länger als breit. Sein Flächeninhalt beträgt ${de(A)} ${cfg.u}².`, eqTex: `x(x + ${d}) = ${tn(A)}`, model: `x(x+${d})=${A}`, wrongModels: [{ equation: `2x+2(x+${d})=${A}`, message: "Das ist der Umfang – gegeben ist der Flächeninhalt." }, { equation: `x+x+${d}=${A}`, message: "Flächeninhalt = Länge mal Breite." }], way: [{ title: "Länge und Breite", text: `Die Breite nenne ich x. Die Länge ist ${d} ${cfg.u} größer, also x + ${d}.` }, { title: "Flächeninhalt", text: `Flächeninhalt = Länge mal Breite. Er beträgt ${de(A)} ${cfg.u}²: x · (x + ${d}) = ${de(A)}.` }], norm: [d, -A], ask: "Breite:", unit: cfg.u, answer: w, negMsg: "Eine Länge kann nicht negativ sein." };
  }
  if (kind === "plakat") {
    const w = 10 * randInt(rng, 3, 8), d = 10 * randInt(rng, 1, 4);
    const A = w * (w + d);
    return { ctx: "schule: plakat", xName: "die Breite", intro: `Ein Plakat für das Schulfest ist ${d} cm höher als breit und hat den Flächeninhalt ${de(A)} cm².`, eqTex: `x(x + ${d}) = ${tn(A)}`, model: `x(x+${d})=${A}`, wrongModels: [{ equation: `2x+2(x+${d})=${A}`, message: "Das ist der Umfang – gegeben ist der Flächeninhalt." }], way: [{ title: "Höhe und Breite", text: `Die Breite nenne ich x. Die Höhe ist ${d} cm größer, also x + ${d}.` }, { title: "Flächeninhalt", text: `Flächeninhalt = Höhe mal Breite. Er beträgt ${de(A)} cm²: x · (x + ${d}) = ${de(A)}.` }], norm: [d, -A], ask: "Breite:", unit: "cm", answer: w, negMsg: "Eine Länge kann nicht negativ sein." };
  }
  // quadrat vergrößern
  const s = randInt(rng, 1, 4), k = randInt(rng, 1, 3);
  const A = (s + k) ** 2;
  return { ctx: "garten: quadrat", xName: "die alte Seitenlänge", intro: `Ein quadratisches Kräuterbeet wird vergrößert: Jede Seite wird ${k} m länger. Danach ist das Beet ${A} m² groß.`, eqTex: `(x + ${k})^2 = ${tn(A)}`, model: `(x+${k})^2=${A}`, wrongModels: [{ equation: `x^2+${k}=${A}`, message: `Die Seite wird um ${k} m länger – das Quadrat der neuen Seite ist (x + ${k})².` }], way: [{ title: "Seitenlängen", text: `Die alte Seitenlänge nenne ich x. Jede Seite wird ${k} m länger, die neue Seitenlänge ist also x + ${k}.` }, { title: "Flächeninhalt", text: `Die Fläche eines Quadrats ist Seite mal Seite, also (neue Seite)². Sie beträgt jetzt ${A} m²: (x + ${k})² = ${A}.` }], norm: [2 * k, k * k - A], ask: "Alte Seitenlänge:", unit: "m", answer: s, negMsg: "Eine Länge kann nicht negativ sein." };
}

function sach3(rng: Rng): Sach {
  const kind = pick(rng, ["weg", "rahmen", "diagonale", "umfang"]);
  if (kind === "umfang") {
    const obj = pick(rng, [{ what: "Ein rechteckiger Schulgarten", u: "m", r: [4, 20] }, { what: "Ein rechteckiger Sandkasten", u: "m", r: [1, 5] }, { what: "Ein rechteckiges Gehege im Tierpark", u: "m", r: [5, 25] }, { what: "Ein rechteckiger Teppich", u: "cm", r: [8, 30], k: 10 }]);
    const sc = "k" in obj ? obj.k as number : 1;
    const b = sc * randInt(rng, obj.r[0], obj.r[1] - 2), l = sc * randInt(rng, b / sc + 1, obj.r[1]);
    const U = 2 * (b + l), A = b * l;
    return { ctx: "rechteck: umfang und fläche · " + obj.what, hint3: `Der Umfang ist ${de(U)} ${obj.u}. Was ergeben Breite und Länge zusammen, wenn die Breite x ist?`, xName: "die Breite", intro: `${obj.what} hat den Umfang ${de(U)} ${obj.u} und den Flächeninhalt ${de(A)} ${obj.u}².`, eqTex: `x(${tn(U / 2)} - x) = ${tn(A)}`, model: `x(${U / 2}-x)=${A}`, wrongModels: [{ equation: `x(${U}-x)=${A}`, message: "Breite und Länge zusammen ergeben den halben Umfang." }, { equation: `2x+2(${U / 2}-x)=${A}`, message: "Das ist der Umfang. Die Gleichung braucht den Flächeninhalt." }], way: [{ title: "Halber Umfang", text: `Der Umfang ist ${de(U)} ${obj.u}. Breite und Länge zusammen sind der halbe Umfang: ${de(U / 2)} ${obj.u}.`, math: `U = 2 \\cdot (b + l) \\Rightarrow b + l = ${tn(U / 2)}` }, { title: "Länge ausdrücken", text: `Die Breite nenne ich x. Dann ist die Länge ${de(U / 2)} − x.` }, { title: "Flächeninhalt", text: `Fläche = Länge mal Breite = ${de(A)} ${obj.u}²: x · (${de(U / 2)} − x) = ${de(A)}.` }], norm: [-U / 2, A], ask: "Breite (kürzere Seite):", unit: obj.u, answer: b, negMsg: "", extra: { label: "Länge:", value: l, unit: obj.u }, ansMist: [{ value: l, message: "Das ist die längere Seite. Die Breite ist die kürzere." }] };
  }
  if (kind === "weg") {
    const w = randInt(rng, 3, 10), d = randInt(rng, 1, 6), b = pick(rng, [1, 2]);
    const A = (w + 2 * b) * (w + d + 2 * b);
    return { ctx: "garten: weg", hint3: `Der Garten ist ${d} m länger als breit. Rundherum liegt ein ${b} m breiter Weg: Wie heißen Breite und Länge mit x?`, xName: "die Breite des Gartens", intro: `Ein rechteckiger Garten ist ${d} m länger als breit. Rundherum führt ein ${b} m breiter Weg. Garten und Weg zusammen bedecken ${A} m².`, eqTex: `(x + ${2 * b})(x + ${d + 2 * b}) = ${tn(A)}`, model: `(x+${2 * b})(x+${d + 2 * b})=${A}`, wrongModels: [{ equation: `(x+${b})(x+${d + b})=${A}`, message: "Der Weg liegt auf beiden Seiten. Die Breite wächst um zweimal die Wegbreite." }, { equation: `x(x+${d})=${A}`, message: "Die Fläche mit Weg ist größer als der Garten allein." }], way: [{ title: "Garten", text: `Die Breite des Gartens nenne ich x. Seine Länge ist ${d} m größer, also x + ${d}.` }, { title: "Mit Weg", text: `Der Weg liegt auf beiden Seiten, jede Länge wird also um 2 · ${b} = ${2 * b} m größer: Breite x + ${2 * b}, Länge x + ${d + 2 * b}.` }, { title: "Gesamtfläche", text: `Garten und Weg bedecken zusammen ${A} m². Das ist Länge mal Breite des großen Rechtecks.` }], norm: [d + 4 * b, (2 * b) * (d + 2 * b) - A], ask: "Breite des Gartens:", unit: "m", answer: w, negMsg: "Eine Breite kann nicht negativ sein.", extra: { label: "Länge des Gartens:", value: w + d, unit: "m" } };
  }
  if (kind === "rahmen") {
    const [a, b] = pick(rng, [[20, 30], [30, 40], [40, 50], [24, 30], [30, 45], [20, 25]]);
    const x = pick(rng, [2, 3, 4, 5]);
    const A = (a + 2 * x) * (b + 2 * x);
    return { ctx: "zimmer: bilderrahmen", hint3: `Das Foto ist ${a} cm breit und ${b} cm hoch. Der Rahmen liegt rundherum: Wie heißen Breite und Höhe mit Rahmenbreite x?`, xName: "die Breite des Rahmens", intro: `Ein Foto ist ${a} cm breit und ${b} cm hoch. Es bekommt einen Rahmen, der überall gleich breit ist. Foto und Rahmen zusammen haben den Flächeninhalt ${de(A)} cm².`, eqTex: `(${a} + 2x)(${b} + 2x) = ${tn(A)}`, model: `(${a}+2x)(${b}+2x)=${A}`, wrongModels: [{ equation: `(${a}+x)(${b}+x)=${A}`, message: "Der Rahmen liegt auf beiden Seiten. Jede Seite wächst um 2x." }], way: [{ title: "Rahmenbreite", text: `Die Breite des Rahmens nenne ich x.` }, { title: "Foto mit Rahmen", text: `Der Rahmen liegt auf beiden Seiten des Fotos, jede Länge wird also um 2x größer: Breite ${a} + 2x, Höhe ${b} + 2x.` }, { title: "Gesamtfläche", text: `Foto und Rahmen haben zusammen ${de(A)} cm². Das ist Breite mal Höhe des großen Rechtecks.` }], norm: [cl((2 * a + 2 * b) / 4), cl((a * b - A) / 4)], ask: "Breite des Rahmens:", unit: "cm", answer: x, negMsg: "Eine Breite kann nicht negativ sein." };
  }
  const obj = pick(rng, [
    { what: "Eine rechteckige Tischplatte", u: "dm", t: [[6, 8, 10], [5, 12, 13], [9, 12, 15], [12, 16, 20]] },
    { what: "Ein rechteckiges Kleinspielfeld", u: "m", t: [[12, 16, 20], [15, 20, 25], [20, 21, 29], [9, 40, 41], [15, 36, 39], [24, 32, 40]] },
    { what: "Ein rechteckiges Fenster", u: "dm", t: [[6, 8, 10], [8, 15, 17], [9, 12, 15], [12, 16, 20]] },
    { what: "Eine rechteckige Pinnwand", u: "cm", t: [[40, 42, 58], [60, 80, 100], [45, 60, 75], [50, 120, 130], [48, 64, 80], [60, 91, 109]] },
  ]);
  const [s1, s2, dd] = pick(rng, obj.t);
  const k = s2 - s1;
  return { ctx: "pythagoras: " + obj.what, hint3: `Die Länge ist ${k} ${obj.u} größer als die Breite, die Diagonale ${dd} ${obj.u} lang. Welcher Satz gilt im rechtwinkligen Dreieck?`, xName: "die Breite", intro: `${obj.what} ist ${k} ${obj.u} länger als breit. Die Diagonale ist ${dd} ${obj.u} lang.`, eqTex: `x^2 + (x + ${k})^2 = ${tn(dd * dd)}`, model: `x^2+(x+${k})^2=${dd * dd}`, wrongModels: [{ equation: `x^2+x^2+${k * k}=${dd * dd}`, message: `Binomische Formel: (x + ${k})² ist nicht x² + ${k * k}.` }, { equation: `x+x+${k}=${dd}`, message: "Satz des Pythagoras: Die Quadrate der Seiten ergeben das Quadrat der Diagonale." }], way: [{ title: "Länge und Breite", text: `Die Breite nenne ich x. Die Länge ist ${k} ${obj.u} größer, also x + ${k}.` }, { title: "Rechtwinkliges Dreieck", text: `Breite, Länge und Diagonale bilden ein rechtwinkliges Dreieck. Die Diagonale ist ${dd} ${obj.u} lang.` }, { title: "Satz des Pythagoras", text: `Summe der Quadrate der beiden Seiten = Quadrat der Diagonale: x² + (x + ${k})² = ${dd}² = ${dd * dd}.` }], norm: [k, cl((k * k - dd * dd) / 2)], ask: "Breite:", unit: obj.u, answer: s1, negMsg: "Eine Länge kann nicht negativ sein.", extra: { label: "Länge:", value: s2, unit: obj.u },
    // nicht maßstäblich (die Seitenverhältnisse wären die Lösung, daher etwa 1,7 : 1 – kein Tripel der Liste); keine Zahlen für x
    sketch: rectangle({ w: 5.8, h: 3.4, wLabel: `x + ${k} ${obj.u}`, hLabel: `x`, diagonal: `${dd} ${obj.u}`, diagonalRight: true }) };
}

function pqSach(level: Level, rng: Rng): Draft {
  const S = level === 3 ? sach3(rng) : sachGen(rng, level);
  const sols = roots(1, S.norm[0], S.norm[1]);
  const neg = sols.find((s) => s < 0);
  const ansGap = ng(S.answer, { ...(S.unit ? { unit: S.unit } : {}), mistakes: [...(neg !== undefined ? [{ value: neg, message: S.negMsg }] : []), ...(S.ansMist ?? [])] });
  const steps: Step[] = [];
  const eqGap = { gap: "equation" as const, answer: S.model, form: "model" as const, vars: ["x"], width: 12, mistakes: S.wrongModels };
  const hintRetry = `In ${$(quadTex(1, S.norm[0], S.norm[1]))} = 0 ist p die Zahl vor x und q die Zahl ohne x. Setze p/2 ein.`;
  if (level === 1) {
    steps.push(st(
      "Löse die Gleichung und gib die gesuchte Größe an.",
      [tx(`Mit x für ${S.xName} gilt:`), m`${S.eqTex}`, lset(sols), tx(`${S.ask} `, ansGap)],
      `Bring ${$(S.eqTex)} auf die Normalform. Prüfe dann beide Lösungen an der Frage.`,
      `${$(`${quadTex(1, S.norm[0], S.norm[1])} = 0`)} ⇒ ${lText(sols)}; sinnvoll ist nur ${de(S.answer)}${S.unit ? " " + S.unit : ""}.`,
      [
        { title: "Normalform", text: "Ausmultiplizieren und alles auf eine Seite bringen.", math: `${quadTex(1, S.norm[0], S.norm[1])} = 0` },
        ...workedPq(S.norm[0], S.norm[1]).slice(1),
        { title: "Sinnvolle Lösung", text: `${neg !== undefined ? `${de(neg)} passt nicht: ${S.negMsg} ` : ""}Also ${de(S.answer)}${S.unit ? " " + S.unit : ""}.` },
      ],
      hintRetry,
    ));
  } else {
    steps.push(st(
      `Stelle eine Gleichung auf. Nimm x für ${S.xName}.`,
      [tx(eqGap)],
      level === 3
        ? (S.hint3 ?? `Im Text steht die Zahl ${(S.intro.match(/\d+(?:,\d+)?/) ?? [""])[0]}. Drücke alle Längen mit x aus und nutze beide Angaben.`)
        : `Im Text steht die Zahl ${(S.intro.match(/\d+(?:,\d+)?/) ?? [""])[0]}. Drücke beide Größen mit x aus, dann multipliziere sie.`,
      `${$(S.eqTex)}`,
      [...S.way, { title: "Gleichung", text: "Aus diesen Überlegungen entsteht die Gleichung.", math: S.eqTex }],
    ));
    steps.push(st(
      "Löse die Gleichung und gib die gesuchte Größe an.",
      [m`${S.eqTex}`, lset(sols), tx(`${S.ask} `, ansGap), ...(S.extra ? [tx(`${S.extra.label} `, ng(S.extra.value, { unit: S.extra.unit }))] : [])],
      `Bring ${$(S.eqTex)} auf die Normalform. Welche der Lösungen passt zur Situation?`,
      `${$(`${quadTex(1, S.norm[0], S.norm[1])} = 0`)} ⇒ ${lText(sols)}; sinnvoll: ${de(S.answer)}${S.unit ? " " + S.unit : ""}.`,
      [
        { title: "Normalform", text: "Ausmultiplizieren, alles auf eine Seite, durch die Zahl vor x² teilen.", math: `${quadTex(1, S.norm[0], S.norm[1])} = 0` },
        ...workedPq(S.norm[0], S.norm[1]).slice(1),
        { title: "Sinnvolle Lösung", text: `${neg !== undefined ? `${de(neg)} passt nicht: ${S.negMsg} ` : ""}Ergebnis – ${S.ask} ${de(S.answer)}${S.unit ? " " + S.unit : ""}${S.extra ? `, ${S.extra.label} ${de(S.extra.value)} ${S.extra.unit}` : ""}.` },
      ],
      hintRetry,
    ));
  }
  return { intro: [tx(S.intro), ...(S.sketch ? [keyless(S.sketch), keyless(tx("Skizze, nicht maßstäblich"))] : [])], steps, context: S.ctx };
}

// ===========================================================================
// 3.8 Optimierungsprobleme

const EXT = ["Maximum", "Minimum"];

// optim-scheitel-extremwert -------------------------------------------------------

function optimScheitel(level: Level, rng: Rng): Draft {
  const a = pick(rng, [1, -1, 2, -2, 0.5, -0.5, 3, -3]);
  let d: number, e: number, fTex: string;
  const mistX: { value: number; message: string }[] = [], mistY: { value: number; message: string }[] = [];
  const worked: WorkedLine[] = [];
  if (level === 1) {
    d = nz(rng, -8, 8); e = randInt(rng, -12, 12);
    fTex = vertexTex(a, d, e);
    mistX.push({ value: -d, message: `In ${$(shiftTex(d))} steckt die Stelle ${de(d)} – das Vorzeichen dreht sich um.` });
    mistY.push({ value: -e, message: "Der Extremwert ist die Zahl hinter der Klammer, mit ihrem Vorzeichen." });
    worked.push({ title: "Scheitel ablesen", text: `Aus ${$(`a(x - d)^2 + e`)}: S(${de(d)} | ${de(e)}).` });
  } else if (level === 2) {
    const r1 = nz(rng, -8, 8), r2 = retry(() => { const v = randInt(rng, -8, 8); return v !== r1 && (r1 + v) % 2 === 0 ? v : null; });
    d = (r1 + r2) / 2; e = qv(...fromFact(a, r1, r2), d);
    fTex = factTex(a, r1, r2);
    mistX.push({ value: -d, message: "Die Nullstellen sind die Zahlen, für die die Klammern 0 werden – achte auf die Vorzeichen." });
    mistY.push({ value: 0, message: "0 ist der Funktionswert an den Nullstellen. Setze die Mitte der Nullstellen ein." }, { value: -e, message: "Achte beim Einsetzen auf die Vorzeichen." });
    worked.push(
      { title: "Nullstellen", text: `f(x) = 0 für x = ${de(r1)} und x = ${de(r2)}.` },
      { title: "Mitte", text: "Der Scheitel liegt genau in der Mitte zwischen den Nullstellen.", math: `x_S = \\frac{${tn(r1)} + ${tp(r2)}}{2} = ${tn(d)}` },
      { title: "Einsetzen", text: `f(${de(d)}) = ${de(e)}` },
    );
  } else {
    d = nz(rng, -6, 6); e = randInt(rng, -10, 10);
    const [A, B, C] = fromVertex(a, d, e);
    fTex = quadTex(A, B, C);
    mistX.push({ value: -d, message: "Achte beim Ablesen aus der Klammer auf das Vorzeichen." }, { value: B, message: "Die Stelle ist nicht die Zahl vor x – forme mit quadratischer Ergänzung um." }, ...(a !== 1 ? [{ value: cl(-B / 2), message: `Erst ${de(a)} ausklammern, dann die Zahl vor x halbieren.` }] : []));
    mistY.push({ value: C, message: `${de(C)} ist der Funktionswert bei x = 0, nicht der Extremwert.` }, { value: -e, message: "Achte auf das Vorzeichen." });
    const inner = sumTex([[1, "x^2"], [-2 * d, "x"]]);
    const wrap = (t: string) => (a === 1 ? t : `${facTex(a)}\\left(${t}\\right)`);
    const cT = cl(C) === 0 ? "" : ` ${C < 0 ? "-" : "+"} ${tn(Math.abs(C))}`;
    worked.push(
      ...(a !== 1 ? [{ title: "Ausklammern", text: `Ich klammere ${de(a)} aus den beiden x-Gliedern aus.`, math: `f(x) = ${wrap(inner)}${cT}` }] : []),
      { title: "Ergänzen", text: `Die Hälfte von ${de(-2 * d)} ist ${de(-d)}; ich addiere und subtrahiere ${$(`${tp(-d)}^2`)}.`, math: `f(x) = ${wrap(`${inner} + ${tp(-d)}^2 - ${tp(-d)}^2`)}${cT}` },
      { title: "Zusammenfassen", text: "Binomische Formel, dann die übrigen Zahlen zusammenfassen.", math: `f(x) = ${wrap(`${shiftTex(d)}^2 - ${tn(d * d)}`)}${cT} = ${vertexTex(a, d, e)}` },
      { title: "Scheitel", text: `S(${de(d)} | ${de(e)})` },
    );
  }
  worked.push({ title: "Art", text: a < 0 ? `a = ${de(a)} < 0: nach unten geöffnet, also ein **Maximum**.` : `a = ${de(a)} > 0: nach oben geöffnet, also ein **Minimum**.` });
  return {
    steps: [st(
      "Bestimme die Art, die Stelle und den Wert des Extremums.",
      [m`f(x) = ${fTex}`, tx("f hat ein ", selM(EXT, a < 0 ? 0 : 1, { [a < 0 ? 1 : 0]: "Ist die Parabel nach oben oder nach unten geöffnet? Schau auf das Vorzeichen vor x²." }), " an der Stelle x = ", ng(d, { mistakes: mistX }), " mit dem Wert ", ng(e, { mistakes: mistY }), ".")],
      level === 1
        ? `In ${$(fTex)} steht vorn ${a < 0 ? "ein Minus" : "kein Minus"}. Öffnet die Parabel nach oben oder unten, und wo liest du Scheitelstelle und Scheitelwert ab?`
        : level === 2
          ? `In ${$(fTex)} stehen die Nullstellen in den Klammern. Welche x-Stelle liegt genau dazwischen?`
          : `In ${$(fTex)} stehen drei Glieder. Was ergänzt du, damit die ersten beiden ein Quadrat ergeben?`,
      `S(${de(d)} | ${de(e)}), ${a < 0 ? "Maximum" : "Minimum"} ${de(e)} bei x = ${de(d)}`,
      worked,
    )],
  };
}

// optim-zielfunktion --------------------------------------------------------------

function optimZiel(level: Level, rng: Rng): Draft {
  const tgx = (answer: string, mistakes: { term: string; message: string }[] = []) => tg(answer, { vars: ["x"], mistakes, width: 10 });
  if (level === 1) {
    const S = 2 * randInt(rng, 5, 50);
    const unit = pick(rng, ["cm", "m"]);
    if (coin(rng)) {
      return {
        intro: [tx(`Zwei Zahlen haben die Summe ${S}. Die erste Zahl heißt x.`)],
        context: "zahlen",
        steps: [st(
          "Gib die zweite Zahl und das Produkt der beiden Zahlen als Term an.",
          [tx("zweite Zahl: ", tgx(`${S}-x`, [{ term: `x-${S}`, message: `Beide zusammen ergeben ${S}: Wie viel fehlt x noch bis ${S}?` }, { term: `${S}+x`, message: `Die Summe soll ${S} sein – die zweite Zahl ist kleiner als ${S}.` }])),
            tx("Produkt: P(x) = ", tgx(`x(${S}-x)`, [{ term: `x+${S}-x`, message: "Das ist die Summe – gesucht ist das Produkt." }, { term: `${S}x`, message: "Multipliziere x mit der zweiten Zahl, nicht mit der Summe." }, { term: `x(x-${S})`, message: `Prüfe die zweite Zahl: Sie ist ${S} − x.` }]))],
          `Wenn die erste Zahl x ist: Was bleibt bis ${S} übrig?`,
          `zweite Zahl ${S} − x, P(x) = x · (${S} − x)`,
          [{ title: "Zweite Zahl", text: `Beide zusammen ergeben ${S}: zweite Zahl = ${S} − x.` }, { title: "Zielfunktion", text: "Produkt = erste Zahl mal zweite Zahl.", math: `P(x) = x \\cdot (${S} - x)` }],
        )],
      };
    }
    const U = 2 * S;
    const halfMsg = `Die beiden Seiten zusammen sind nur der halbe Umfang: ${S} − x.`;
    return {
      intro: [tx(`Ein Rechteck hat den Umfang ${U} ${unit}. Eine Seite ist x ${unit} lang.`)],
      context: "rechteck: umfang",
      steps: [st(
        "Gib die andere Seite und den Flächeninhalt als Term an.",
        [tx(`andere Seite (in ${unit}): `, tgx(`${S}-x`, [{ term: `${U}-x`, message: halfMsg }, { term: `${U}-2x`, message: "Das sind die beiden anderen Seiten zusammen – teile noch durch 2." }, { term: `x-${S}`, message: "Die andere Seite ist der halbe Umfang minus x." }])),
          tx("Flächeninhalt: A(x) = ", tgx(`x(${S}-x)`, [{ term: `x(${U}-x)`, message: halfMsg }, { term: `x+${S}-x`, message: "Das ist der halbe Umfang – der Flächeninhalt ist Seite mal Seite." }, { term: `${U}x`, message: "Multipliziere x mit der anderen Seite, nicht mit dem Umfang." }, { term: "x^2", message: "Die beiden Seiten sind nicht gleich lang: Die andere ist " + S + " − x." }]))],
        `Zwei benachbarte Seiten ergeben zusammen den halben Umfang, also ${S} ${unit}.`,
        `andere Seite ${S} − x, A(x) = x · (${S} − x)`,
        [{ title: "Andere Seite", text: `Umfang = 2 · (x + andere Seite) = ${U}, also andere Seite = ${S} − x.` }, { title: "Zielfunktion", text: "Flächeninhalt = Seite mal Seite.", math: `A(x) = x \\cdot (${S} - x)` }],
      )],
    };
  }
  if (level === 2) {
    const D = randInt(rng, 2, 25);
    const bigger = coin(rng);
    const ans = bigger ? `x(x+${D})` : `x(x-${D})`;
    const intro = coin(rng)
      ? `Zwei Zahlen unterscheiden sich um ${D}. Die ${bigger ? "kleinere" : "größere"} Zahl heißt x.`
      : `Eine Zahl ist um ${D} ${bigger ? "größer" : "kleiner"} als eine andere. Die andere Zahl heißt x.`;
    return {
      intro: [tx(intro)],
      context: "zahlen: differenz",
      steps: [st(
        "Gib das Produkt der beiden Zahlen als Term an.",
        [tx("P(x) = ", tgx(ans, [{ term: bigger ? `x(x-${D})` : `x(x+${D})`, message: `x ist die ${bigger ? "kleinere" : "größere"} Zahl – ist die andere größer oder kleiner?` }, { term: `x(${D}-x)`, message: `Die andere Zahl ist x ${bigger ? "+" : "−"} ${D}.` }, { term: `${D}x`, message: "Multipliziere x mit der anderen Zahl, nicht mit dem Unterschied." }]))],
        `x ist gegeben. Wie heißt die Zahl, die um ${D} ${bigger ? "größer" : "kleiner"} ist als x?`,
        `andere Zahl x ${bigger ? "+" : "−"} ${D}, P(x) = x · (x ${bigger ? "+" : "−"} ${D})`,
        [{ title: "Andere Zahl", text: `Sie ist um ${D} ${bigger ? "größer" : "kleiner"}: x ${bigger ? "+" : "−"} ${D}.` }, { title: "Zielfunktion", text: "Produkt der beiden Zahlen.", math: `P(x) = x \\cdot (x ${bigger ? "+" : "-"} ${D})` }],
      )],
    };
  }
  if (coin(rng)) {
    const S = pick(rng, [8, 10, 12, 14, 16, 20, 24, 30]);
    return {
      intro: [tx(`Zwei Zahlen haben die Summe ${S}. Die erste Zahl heißt x.`)],
      context: "zahlen: quadratsumme",
      steps: [st(
        "Gib die Summe der Quadrate der beiden Zahlen als Term an.",
        [tx("Q(x) = ", tgx(`x^2+(${S}-x)^2`, [{ term: `x^2+${S * S}-x^2`, message: `Binomische Formel: (${S} − x)² ist nicht ${S * S} − x².` }, { term: `x^2+${S * S}-${2 * S}x`, message: `Quadriere die ganze zweite Zahl: (${S} − x)² enthält auch x².` }, { term: `x^2+(x-${S})^2+2x`, message: "Quadriere die zweite Zahl einfach und addiere." }]))],
        `Die Summe ist ${S}. Wie heißt die zweite Zahl, wenn die erste x ist?`,
        `Q(x) = x² + (${S} − x)²`,
        [{ title: "Zweite Zahl", text: `${S} − x` }, { title: "Zielfunktion", text: "Summe der Quadrate.", math: `Q(x) = x^2 + (${S} - x)^2` }],
      )],
    };
  }
  const a = randInt(rng, 6, 20), b = randInt(rng, 3, a - 2);
  const unit = pick(rng, ["cm", "m", "dm"]);
  const longer = coin(rng);
  return {
    intro: [tx(`Ein Rechteck ist ${a} ${unit} lang und ${b} ${unit} breit. Die Länge wird um x ${unit} ${longer ? "verlängert" : "verkürzt"}, die Breite um x ${unit} ${longer ? "verkürzt" : "verlängert"}.`)],
    context: "rechteck: veränderte seiten",
    steps: [st(
      "Gib den Flächeninhalt A(x) des neuen Rechtecks als Term an.",
      [tx("A(x) = ", tgx(longer ? `(${a}+x)(${b}-x)` : `(${a}-x)(${b}+x)`, [
        { term: longer ? `(${a}-x)(${b}+x)` : `(${a}+x)(${b}-x)`, message: "Welche Seite wird länger, welche kürzer?" },
        { term: `${a * b}-x^2`, message: "Multipliziere die Klammern vollständig aus – oder lass sie stehen." },
        { term: longer ? `${a}+x+${b}-x` : `${a}-x+${b}+x`, message: "Der Flächeninhalt ist Länge mal Breite." },
      ]))],
      `Die Länge ist ${a} ${unit}, die Breite ${b} ${unit}. Wie heißt jede Seite nach der Änderung um x?`,
      `A(x) = (${a} ${longer ? "+" : "−"} x)(${b} ${longer ? "−" : "+"} x)`,
      [{ title: "Neue Seiten", text: `Länge ${a} ${longer ? "+" : "−"} x, Breite ${b} ${longer ? "−" : "+"} x.` }, { title: "Zielfunktion", text: "Flächeninhalt = Länge · Breite.", math: `A(x) = (${a} ${longer ? "+" : "-"} x)(${b} ${longer ? "-" : "+"} x)` }],
    )],
  };
}

// optim-rechteck ----------------------------------------------------------------

const FENCE = [
  { what: "Für ein Kaninchengehege", ctx: "tiere: kaninchen", L: [8, 24] },
  { what: "Für einen Hühnerauslauf", ctx: "tiere: hühner", L: [12, 40] },
  { what: "Für ein Gemüsebeet im Schulgarten", ctx: "garten: beet", L: [8, 24] },
  { what: "Für eine Ziegenweide", ctx: "tiere: ziegen", L: [40, 120] },
  { what: "Für einen Hundeauslauf", ctx: "tiere: hund", L: [20, 60] },
  { what: "Für ein Spielfeld beim Sportfest", ctx: "sport: spielfeld", L: [40, 120] },
  { what: "Für einen Zeltplatz im Ferienlager", ctx: "ferien: zeltplatz", L: [40, 100] },
];
const WALL = [
  { what: "Ein Kaninchengehege wird an eine Hauswand gebaut", edge: "Hauswand", zu: "zur Hauswand", ctx: "wand: kaninchen", L: [8, 24] },
  { what: "Ein Hühnerauslauf wird an eine Scheunenwand gebaut", edge: "Scheunenwand", zu: "zur Scheunenwand", ctx: "wand: hühner", L: [12, 40] },
  { what: "Ein Badebereich am Seeufer wird mit einer Bojenleine abgegrenzt; das Ufer braucht keine Leine", edge: "Ufer", zu: "zum Ufer", ctx: "wand: badesee", L: [40, 120] },
  { what: "Ein Beet wird an einer Gartenmauer angelegt", edge: "Mauer", zu: "zur Mauer", ctx: "wand: beet", L: [8, 24] },
  { what: "Eine Pferdekoppel wird an einem Bach eingezäunt; am Bach braucht sie keinen Zaun", edge: "Bach", zu: "zum Bach", ctx: "wand: koppel", L: [60, 200] },
  { what: "Ein Sitzbereich auf dem Schulhof wird an der Turnhallenwand abgesperrt", edge: "Turnhallenwand", zu: "zur Turnhallenwand", ctx: "wand: schulhof", L: [12, 40] },
];
/** gerade Zahl im Bereich */
const evenIn = (rng: Rng, [lo, hi]: number[], step = 2) => step * randInt(rng, Math.ceil(lo / step), Math.floor(hi / step));

function optimRechteck(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const W = pick(rng, WALL);
    const L = evenIn(rng, W.L);
    const x = L / 4, y = L / 2, A = cl(L * L / 8);
    const E = W.edge, Z = W.zu;
    const word = W.ctx.includes("badesee") ? "Bojenleine" : "Zaun";
    // Sachskizze: offene Seite am Bach/Ufer (Welle) bzw. an der Wand; die Seite parallel bleibt „?“ (nicht als L − 2x beschriften)
    // Seitenverhältnis bewusst NICHT 2 : 1 (das wäre genau das Optimum)
    const plan = rectangle({ w: 6.6, h: 2.2, fence: { open: "top", as: E === "Bach" || E === "Ufer" ? "stream" : "wall" }, hLabel: "x", hLabelRight: "x", wLabel: "?" });
    return {
      intro: [tx(`${W.what}. Es stehen ${L} m ${word} für die drei anderen Seiten zur Verfügung.`), keyless(plan), keyless(tx("Skizze, nicht maßstäblich"))],
      context: W.ctx,
      steps: [st(
        `Stelle den Flächeninhalt ¤A(x)¤ auf (¤x¤ = Seite senkrecht ${Z}) und bestimme das größte Rechteck.`,
        [tx("A(x) = ", tg(`x(${L}-2x)`, { vars: ["x"], width: 10, mistakes: [{ term: `x(${L / 2}-x)`, message: `${E === "Ufer" || E === "Bach" ? "Am " + E : "An der " + E} fehlt eine Seite: Es gibt zwei Seiten x und nur eine gegenüber.` }, { term: `x(${L}-x)`, message: "Es gibt zwei Seiten der Länge x." }, { term: "x^2", message: `Die Seiten sind verschieden lang: Die dritte Seite ist ${L} − 2x.` }] })),
          tx(`Seite senkrecht ${Z}: x = `, ng(x, { unit: "m", mistakes: [{ value: L / 2, message: "Die Mitte der Nullstellen 0 und " + L / 2 + " ist gesucht." }, ...(L % 3 === 0 ? [{ value: L / 3, message: "Drei gleich lange Seiten sind nicht die beste Wahl – rechne mit dem Scheitel." }] : [])] })),
          tx(`Seite parallel ${Z}: `, ng(y, { unit: "m", mistakes: [{ value: x, message: `Die Seite parallel ${Z} ist ${L} − 2x lang.` }] })),
          tx("größter Flächeninhalt: ", ng(A, { unit: "m²", mistakes: L % 3 === 0 ? [{ value: (L / 3) ** 2, message: "Das wäre bei drei gleich langen Seiten – nicht das Maximum." }] : [] }))],
        `Von den ${L} m gehen zwei Seiten x ab. Wie lang ist die dritte Seite, wenn x die senkrechte Seite ist?`,
        `A(x) = x(${L} − 2x), Scheitel bei x = ${de(x)}: ${de(x)} m × ${de(y)} m, A = ${de(A)} m²`,
        [
          { title: "Zielfunktion", text: `Zwei Seiten x, die dritte ${L} − 2x.`, math: `A(x) = x(${L} - 2x)` },
          { title: "Scheitel", text: `Nullstellen 0 und ${L / 2}, die Mitte ist ${de(x)}.`, math: `A(${tn(x)}) = ${tn(x)} \\cdot ${tn(y)} = ${tn(A)}` },
          { title: "Maximum", text: `Vor x² steht −2: Die Parabel ist nach unten geöffnet, der Scheitel ist der höchste Punkt. Wegen 0 < x < ${de(L / 2)} liegt er im sinnvollen Bereich.` },
        ],
      )],
    };
  }
  const F = pick(rng, FENCE);
  if (level === 1) {
    const L = evenIn(rng, [Math.max(F.L[0], 16), F.L[1]], 4); // Zaunlänge, x = L/4 ganzzahlig
    const h = L / 2, xm0 = L / 4;
    const s = xm0 >= 8 ? 2 : 1;
    // Fenster verschieben: Das Maximum steht nicht immer in der Mitte
    const off = retry(() => { const o = randInt(rng, -2, 2); return xm0 + (o - 2) * s > 0 && xm0 + (o + 2) * s < h ? o : null; });
    const xs = [-2, -1, 0, 1, 2].map((k) => xm0 + (k + off) * s);
    const gapCols = new Set(sample(rng, [0, 1, 2, 3, 4], 3));
    const rows: Inline[][][] = [
      [["Breite x in m"], ...xs.map((x) => [de(x)])],
      [["Länge in m"], ...xs.map((x, i) => (gapCols.has(i) ? [ng(h - x, { mistakes: [{ value: L - x, message: "Breite und Länge zusammen sind nur der halbe Zaun." }] })] : [de(h - x)]))],
      [["Fläche in m²"], ...xs.map((x, i) => (gapCols.has(i) ? [ng(x * (h - x), { mistakes: [{ value: 2 * x + 2 * (h - x), message: "Gesucht ist der Flächeninhalt, nicht der Umfang." }] })] : [de(x * (h - x))]))],
    ];
    return {
      intro: [tx(`${F.what} stehen ${L} m Zaun zur Verfügung. Das Rechteck soll möglichst groß werden.`)],
      context: F.ctx,
      steps: [st(
        "Fülle die Tabelle aus und gib die Maße des größten Rechtecks an.",
        [{ t: "table", rows, rowHeads: true }, tx("größter Flächeninhalt bei Breite ", ng(xm0, { unit: "m" }), " und Länge ", ng(h - xm0, { unit: "m" }), ": ", ng(xm0 * (h - xm0), { unit: "m²" }))],
        `Der Zaun ist ${L} m lang und umschließt vier Seiten. Was gilt dann für Breite plus Länge?`,
        `Länge = ${h} − Breite; größte Fläche bei ${de(xm0)} m × ${de(h - xm0)} m = ${de(xm0 * (h - xm0))} m² (ein Quadrat).`,
        [{ title: "Länge", text: `Der Zaun ist der Umfang: 2 · (Breite + Länge) = ${L}, also Länge = ${h} − Breite.` }, { title: "Maximum", text: `Der größte Wert steht bei x = ${de(xm0)} – das Rechteck ist ein Quadrat. Links und rechts davon werden die Werte kleiner.` }],
      )],
    };
  }
  const L = evenIn(rng, F.L);
  const h = L / 2, x = L / 4, A = cl(x * x);
  return {
    intro: [tx(`${F.what} stehen ${L} m Zaun zur Verfügung. Das Rechteck soll möglichst groß werden.`)],
    context: F.ctx,
    steps: [st(
      "Stelle den Flächeninhalt ¤A(x)¤ für die Breite ¤x¤ auf und bestimme das Maximum.",
      [tx("A(x) = ", tg(`x(${h}-x)`, { vars: ["x"], width: 10, mistakes: [{ term: `x(${L}-x)`, message: "Breite und Länge zusammen ergeben nur den halben Zaun." }, { term: `x(${L}-2x)`, message: "Es gibt zwei Breiten und zwei Längen: Länge = " + h + " − x." }] })),
        tx("größter Flächeninhalt bei x = ", ng(x, { unit: "m", mistakes: [{ value: h, message: "Das ist eine Nullstelle – der Scheitel liegt in der Mitte." }] }), ": A = ", ng(A, { unit: "m²", mistakes: [{ value: h * h, message: "Setze die Stelle des Scheitels in A(x) ein." }] }))],
      `Aus 2x + 2 · Länge = ${L} folgt die Länge. Der Scheitel liegt in der Mitte zwischen den Nullstellen.`,
      `A(x) = x(${h} − x), Nullstellen 0 und ${h}, Scheitel bei x = ${de(x)}, A = ${de(A)} m²`,
      [
        { title: "Zielfunktion", text: `Länge = ${h} − x.`, math: `A(x) = x(${h} - x)` },
        { title: "Scheitel", text: `Nullstellen 0 und ${h}, Mitte ${de(x)}.`, math: `A(${tn(x)}) = ${tn(x)} \\cdot ${tn(h - x)} = ${tn(A)}` },
        { title: "Maximum", text: `Vor x² steht −1: Die Parabel ist nach unten geöffnet, der Scheitel ist der höchste Punkt. Wegen 0 < x < ${de(h)} liegt er im sinnvollen Bereich.` },
      ],
    )],
  };
}

// optim-preis -------------------------------------------------------------------

const SHOPS = [
  { ctx: "schulfest: waffeln", intro: (p: string, n: number) => `Beim Schulfest werden Waffeln für ${p} verkauft; erwartet werden ${n} verkaufte Waffeln.`, item: "Waffeln", s: 0.1, k: [5, 10], m: [8, 14], p: [1, 3] },
  { ctx: "kino", intro: (p: string, n: number) => `Ein kleines Kino verkauft Karten für ${p}; im Schnitt kommen ${n} Gäste pro Vorstellung.`, item: "Karten", s: 0.5, k: [5, 10], m: [8, 14], p: [6, 12] },
  { ctx: "freibad", intro: (p: string, n: number) => `Ein Freibad verlangt ${p} Eintritt; an einem Sommertag kommen ${n} Gäste.`, item: "Eintrittskarten", s: 0.25, k: [20, 25], m: [12, 20], p: [3, 7] },
  { ctx: "fahrradverleih", intro: (p: string, n: number) => `Ein Fahrradverleih an der Nordsee verlangt ${p} pro Tag; im Schnitt werden ${n} Räder ausgeliehen.`, item: "Räder", s: 1, k: [2, 3], m: [8, 15], p: [12, 25] },
  { ctx: "schülerzeitung", intro: (p: string, n: number) => `Die Schülerzeitung kostet ${p}; verkauft werden ${n} Hefte.`, item: "Hefte", s: 0.1, k: [10, 15], m: [10, 16], p: [1, 3] },
  { ctx: "konzert", intro: (p: string, n: number) => `Die Schulband verkauft Konzertkarten für ${p}; erwartet werden ${n} Gäste.`, item: "Karten", s: 0.5, k: [10, 15], m: [8, 14], p: [5, 10] },
];
const m2 = (v: number) => cl(v).toFixed(2).replace(".", ",");
const eur = (v: number) => `${m2(v)} €`;

function optimPreis(level: Level, rng: Rng): Draft {
  const { S, k, m0, xs, p0 } = retry(() => {
    const S = pick(rng, SHOPS);
    const k = pick(rng, S.k.length === 2 ? [S.k[0], S.k[1]] : S.k);
    const m0 = randInt(rng, S.m[0], S.m[1]);
    const xs = randInt(rng, 1, level === 1 ? 3 : 5);
    const p0 = cl(S.s * (2 * xs + m0));
    return p0 >= S.p[0] && p0 <= S.p[1] ? { S, k, m0, xs, p0 } : null;
  });
  const s = S.s, n0 = k * m0;
  const price = (x: number) => cl(p0 - s * x), count = (x: number) => n0 + k * x, E = (x: number) => cl(price(x) * count(x));
  const intro = tx(`${S.intro(eur(p0), n0)} Eine Umfrage zeigt: Für jede Preissenkung um ${eur(s)} ${S.ctx === "fahrradverleih" ? `werden ${k} Räder mehr ausgeliehen` : `werden ${k} ${S.item} mehr verkauft`}.`);
  const Etex = `E(x) = (${tn(p0)} - ${tn(s)}x)(${n0} + ${k}x)`;
  if (level === 1) {
    const cols = [0, 1, 2, 3, 4];
    const gapCols = new Set(sample(rng, cols.slice(1), Math.min(3, cols.length - 1)));
    const rows: Inline[][][] = [
      [["Senkungen x"], ...cols.map((x) => [String(x)])],
      [["Preis in €"], ...cols.map((x) => (gapCols.has(x) ? [ng(price(x), { money: true })] : [m2(price(x))]))],
      [["verkauft"], ...cols.map((x) => (gapCols.has(x) ? [ng(count(x))] : [String(count(x))]))],
      [["Einnahmen in €"], ...cols.map((x) => (gapCols.has(x) ? [ng(E(x), { money: true, mistakes: [{ value: cl(price(x) + count(x)), message: "Einnahmen = Preis mal Anzahl." }] })] : [m2(E(x))]))],
    ];
    const hintRetry = `Setze x = 1 in beide Klammern ein: (${m2(p0)} − ${m2(s)}) · (${n0} + ${k}). Multipliziere dann.`;
    return {
      intro: [intro], context: S.ctx,
      steps: [st(
        "Fülle die Tabelle aus und gib den Preis mit den höchsten Einnahmen an.",
        [{ t: "table", rows, rowHeads: true }, tx("höchste Einnahmen beim Preis ", ng(price(xs), { money: true, unit: "€", mistakes: [{ value: p0, message: "Vergleiche die Einnahmen in der letzten Zeile." }] }))],
        `Der Preis startet bei ${eur(p0)}, verkauft werden ${n0}. Wie ändern sich beide bei einer Senkung um ${eur(s)}?`,
        `Größte Einnahmen ${eur(E(xs))} nach ${xs} ${xs === 1 ? "Senkung" : "Senkungen"}, also beim Preis ${eur(price(xs))}.`,
        [{ title: "Tabelle", text: `Preis = ${de(p0)} − ${de(s)} · x, Anzahl = ${n0} + ${k} · x, Einnahmen = Preis · Anzahl.` }, { title: "Maximum", text: `Die Einnahmen steigen bis x = ${xs} und fallen danach: Preis ${eur(price(xs))}.` }],
        hintRetry,
      )],
    };
  }
  const content: Content[] = [];
  const steps: Step[] = [];
  if (level === 3) {
    steps.push(st(
      "Stelle die Einnahmen E(x) bei x Preissenkungen als Term auf.",
      [tx("E(x) = ", tg(`(${p0}-${s}x)(${n0}+${k}x)`, { vars: ["x"], width: 14, mistakes: [{ term: `(${p0}+${s}x)(${n0}-${k}x)`, message: "Der Preis sinkt, die Anzahl steigt." }, { term: `${p0}*${n0}-${s}x+${k}x`, message: "Einnahmen = Preis mal Anzahl – beide hängen von x ab." }, { term: `(${p0}-${s}x)*${n0}+${k}x`, message: `Klammer vergessen: Der ganze Preis wird mit der ganzen Anzahl (${n0} + ${k}x) multipliziert.` }] }))],
      `Der Preis beginnt bei ${eur(p0)} und sinkt um ${eur(s)} je Senkung. Wie viele ${S.item} kommen bei x Senkungen dazu?`,
      $(Etex),
      [{ title: "Preis", text: `Nach x Senkungen: ${de(p0)} − ${s === 1 ? "" : `${de(s)} · `}x Euro.` }, { title: "Anzahl und Einnahmen", text: `Verkauft werden ${n0} + ${k === 1 ? "" : `${k} · `}x. Einnahmen = Preis · Anzahl.`, math: Etex }],
    ));
  } else content.push(m`${Etex}`, tx("¤x¤ = Anzahl der Preissenkungen um ", eur(s)));
  const r2 = cl(p0 / s), r1 = -m0;
  const hintRetry = `Die erste Klammer wird 0 bei x = ${de(r2)}, die zweite bei x = ${de(r1)}. Die Mitte dieser beiden Stellen liefert das Maximum.`;
  content.push(
    tx("größte Einnahmen bei x = ", ng(xs, { mistakes: [{ value: r2, message: "Das ist eine Nullstelle – dann wäre der Preis 0 €." }, { value: cl((r2 + m0) / 2), message: `Die andere Nullstelle ist negativ: ${de(r1)} – halbiere zwischen ${de(r1)} und ${de(r2)}.` }] })),
    tx("neuer Preis: ", ng(price(xs), { money: true, unit: "€" }), ", Einnahmen: ", ng(E(xs), { money: true, unit: "€" })),
  );
  steps.push(st(
    "Bestimme, bei wie vielen Senkungen die Einnahmen am größten sind.",
    level === 3 ? [m`${Etex}`, ...content] : content,
    `In ${$(Etex)} stehen zwei Klammern. Wo wird jede Klammer 0, und wo liegt die Mitte?`,
    `Nullstellen ${de(r1)} und ${de(r2)}, Mitte x = ${xs}: Preis ${eur(price(xs))}, E = ${eur(E(xs))}`,
    [
      { title: "Nullstellen", text: `${de(p0)} − ${de(s)}x = 0 bei x = ${de(r2)}; ${n0} + ${k}x = 0 bei x = ${de(r1)}.` },
      { title: "Scheitel", text: "In der Mitte der Nullstellen.", math: `x = \\frac{${tn(r1)} + ${tn(r2)}}{2} = ${xs}` },
      { title: "Maximum", text: `E(x) ist eine nach unten geöffnete Parabel (ausmultipliziert steht vor x² eine negative Zahl), also ist der Scheitel das Einnahmenmaximum. x = ${de(xs)} liegt zwischen den Nullstellen ${de(r1)} und ${de(r2)}.` },
      { title: "Einsetzen", text: `Preis ${eur(price(xs))}, verkauft ${count(xs)}, Einnahmen ${eur(E(xs))}.` },
    ],
    hintRetry,
  ));
  return { intro: [intro], context: S.ctx, steps };
}

// optim-flugbahn ----------------------------------------------------------------

type Flight = { ctx: string; intro: string; a: number; d: number; e: number; h0: number; unit: string };

function flight(rng: Rng): Flight {
  const t = randInt(rng, 0, 6);
  const mk = (ctx: string, intro: string, a: number, d: number, h0: number): Flight => ({ ctx, intro, a, d, e: cl(h0 - a * d * d), h0, unit: "m" });
  switch (t) {
    case 0: return mk("sport: kugelstoß", "Die Bahn einer gestoßenen Kugel", pick(rng, [-0.125, -0.1, -0.08]), pick(rng, [4, 5]), pick(rng, [1.8, 2, 2.2]));
    case 1: return mk("sport: fußball", "Die Flugbahn eines Balls beim Abstoß", pick(rng, [-0.02, -0.025, -0.01, -0.016]), pick(rng, [10, 15, 20, 25]), 0);
    case 2: return mk("park: springbrunnen", "Der Wasserstrahl eines Springbrunnens, der aus einer Düse über dem Becken kommt,", pick(rng, [-0.5, -1, -0.8, -0.4]), pick(rng, [1, 1.5, 2]), pick(rng, [0.5, 0.4, 0.6]));
    case 3: return mk("meer: delfin", "Der Sprung eines Delfins aus dem Wasser", pick(rng, [-0.5, -0.4, -1, -0.25]), pick(rng, [2, 2.5, 3]), 0);
    case 4: return mk("garten: schlauch", "Der Wasserstrahl aus einem Gartenschlauch", pick(rng, [-0.1, -0.2, -0.25]), pick(rng, [2, 3, 4]), pick(rng, [1, 0.8, 1.2]));
    case 5: return mk("sport: volleyball", "Die Flugbahn eines Volleyballs beim Aufschlag von unten", pick(rng, [-0.05, -0.04, -0.1]), pick(rng, [5, 6, 8]), pick(rng, [0.8, 1]));
    default: return mk("sport: golf", "Die Flugbahn eines Golfballs", pick(rng, [-0.004, -0.005, -0.008]), pick(rng, [40, 50, 25, 30]), 0);
  }
}

/** Schrittweite, sodass höchstens n Kästchen */
const niceStep = (range: number, n: number) => [0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 25, 50].find((s) => range / s <= n) ?? 100;

function optimFlug(level: Level, rng: Rng): Draft {
  const F = retry(() => {
    const f = flight(rng);
    if (!(f.e > f.h0 && f.e < 60)) return null;
    if (level === 3 && f.h0 === 0) return null;
    // realistisch: Volleyball kommt über das Netz (2,43 m bei 9 m), Delfin höchstens 4 m hoch
    if (f.ctx === "sport: volleyball" && qv(...fromVertex(f.a, f.d, f.e), 9) < 2.5) return null;
    if (f.ctx === "meer: delfin" && f.e > 4) return null;
    return f;
  });
  const W = cl(F.d + Math.sqrt(F.e / -F.a));
  const exactW = Number.isInteger(cl(W * 10));
  const xs = niceStep(W * 1.3, 24), ys = niceStep(F.e * 1.2, 14);
  const xMax = Math.ceil((W * 1.25) / xs) * xs, yMax = Math.ceil((F.e * 1.15) / ys) * ys;
  // Graph über die Landestelle hinaus (am Fensterrand y = 0 abgeschnitten) – verrät die Weite nicht durch sein Ende
  const plot = { ...win(0, xMax, 0, yMax), xStep: xs, yStep: ys, xLabelEvery: xs * (xMax / xs > 12 ? 2 : 1), yLabelEvery: ys * (yMax / ys > 8 ? 2 : 1), xLabel: "Entfernung x in m", yLabel: "Höhe in m", graphs: [{ fn: fnVertex(F.a, F.d, F.e), label: "h" }] };
  const hTex = `h(x) = ${vertexTex(F.a, F.d, F.e)}`;
  const intro = [tx(`${F.intro} lässt sich durch `, $(hTex), " beschreiben (x und h(x) in Metern)."), plot];
  if (level === 1) {
    return {
      intro, context: F.ctx,
      steps: [st(
        "Gib den höchsten Punkt der Bahn an.",
        [tx("höchster Punkt in der Entfernung ", ng(F.d, { unit: "m", mistakes: [{ value: -F.d, message: "Aus (x − d)² liest du d ab – das Vorzeichen dreht sich um." }, { value: F.e, message: "Die Entfernung steht in der Klammer, die Höhe dahinter." }] }), " in der Höhe ", ng(F.e, { unit: "m", mistakes: [{ value: F.h0, message: "Das ist die Höhe am Anfang (x = 0), nicht die größte Höhe." }, { value: F.d, message: "Die Höhe ist die Zahl hinter der Klammer." }] }))],
        `In ${$(hTex)} liest du aus der Klammer die Entfernung ab. Welche Zahl gibt die größte Höhe an?`,
        `Scheitel S(${de(F.d)} | ${de(F.e)}): ${de(F.e)} m hoch in ${de(F.d)} m Entfernung.`,
        [{ title: "Scheitel", text: "In h(x) = a(x − d)² + e ist S(d | e) der höchste Punkt (a < 0).", math: `S(${tn(F.d)} \\mid ${tn(F.e)})` }, { title: "Deuten", text: `In ${de(F.d)} m Entfernung ist die Höhe mit ${de(F.e)} m am größten.` }],
      )],
    };
  }
  const neg = cl(F.d - Math.sqrt(F.e / -F.a));
  const negMsg = neg === 0 ? "x = 0 ist der Startpunkt – gesucht ist die Landestelle." : "Die negative Lösung liegt vor dem Startpunkt – sie passt nicht.";
  const wT = `${exactW ? "=" : "≈"} ${exactW ? de(W) : approx(W, 1)}`;
  const negT = Number.isInteger(cl(neg * 10)) ? de(neg) : approx(neg, 1);
  if (level === 2) {
    const hintRetry = `Bringe zuerst ${de(F.e)} nach rechts und teile durch ${de(F.a)}: ${$(`${shiftTex(F.d)}^2 = ${tn(cl(F.e / -F.a))}`)}. Ziehe die Wurzel und wähle die Lösung hinter dem Start.`;
    return {
      intro, context: F.ctx,
      steps: [st(
        "Berechne die Weite: Wo trifft die Bahn auf den Boden bzw. die Wasseroberfläche? Runde auf Zehntel.",
        [tx("Weite: ", ng(W, { unit: "m", round: 1, mistakes: [{ value: neg, message: negMsg }, { value: 2 * F.d, message: "Die Bahn startet nicht auf der Höhe 0 – die Weite ist nicht das Doppelte der Scheitelstelle." }, { value: F.d, message: "Das ist die Stelle des höchsten Punkts." }] }))],
        `Setze h(x) = 0: Bringe ${$(tn(F.e))} nach rechts und teile durch ${$(tn(F.a))}. Welche zwei x-Werte erhältst du, und welcher ist die Landestelle?`,
        `${$(`${vertexTex(F.a, F.d, F.e)} = 0`)} ⇒ ${$(`${shiftTex(F.d)}^2 = ${tn(cl(F.e / -F.a))}`)} ⇒ x ${wT} (${neg === 0 ? "x = 0 ist der Start" : `die andere Lösung ${negT} passt nicht`})`,
        [
          { title: "Ansatz", text: "Am Landepunkt ist die Höhe 0.", math: `${vertexTex(F.a, F.d, F.e)} = 0` },
          { title: "Lösen", text: "Quadrat freistellen, Wurzel ziehen.", math: `x = ${tn(F.d)} \\pm \\sqrt{${tn(cl(F.e / -F.a))}}` },
          { title: "Deuten", text: `x ${wT} m; ${neg === 0 ? "x = 0 ist der Startpunkt." : `${negT} liegt vor dem Start und passt nicht.`}` },
        ],
        hintRetry,
      )],
    };
  }
  const hintRetry = `Für die Landestelle setzt du h(x) = 0: ${$(`${shiftTex(F.d)}^2 = ${tn(cl(F.e / -F.a))}`)}. Ziehe dann die Wurzel und rechne beide Möglichkeiten für x aus.`;
  return {
    intro, context: F.ctx,
    steps: [st(
      "Bestimme die Starthöhe und einen sinnvollen Definitionsbereich (runde auf Zehntel).",
      [tx("Starthöhe h(0) = ", ng(F.h0, { unit: "m", mistakes: [{ value: F.e, message: "Das ist die größte Höhe – gesucht ist die Höhe bei x = 0." }, { value: cl(F.a * F.d * F.d), message: "Rechne noch die Zahl hinter der Klammer dazu." }] })),
        tx("sinnvoll ist ", $("0 \\le x \\le"), " ", ng(W, { unit: "m", round: 1, mistakes: [{ value: neg, message: negMsg }, { value: 2 * F.d, message: "Die Bahn ist nur symmetrisch, wenn Start- und Landehöhe gleich sind." }] }))],
      `Setze x = 0 in ${$(hTex)} ein. Wo endet die Bahn?`,
      `h(0) = ${de(F.h0)} m; Nullstelle x ${wT}, also 0 ≤ x ≤ ${exactW ? de(W) : approx(W, 1)}`,
      [
        { title: "Starthöhe", text: "x = 0 einsetzen.", math: `h(0) = ${tn(F.a)} \\cdot ${tp(-F.d)}^2 + ${tn(F.e)} = ${tn(F.h0)}` },
        { title: "Ende der Bahn", text: "h(x) = 0 lösen, die positive Lösung nehmen.", math: `x = ${tn(F.d)} + \\sqrt{${tn(cl(F.e / -F.a))}} ${exactW ? "=" : "\\approx"} ${tn(rd(W, 1))}` },
        { title: "Definitionsbereich", text: `Vor dem Start (x < 0) und nach der Landung ist die Formel ohne Bedeutung: 0 ≤ x ≤ ${exactW ? de(W) : approx(W, 1)}.` },
      ],
      hintRetry,
    )],
  };
}

// ===========================================================================
// 3.9 Schnittpunkte

/** Gleichung in Normalform als Tipp-Schreibweise: x^2-3x+2=0 */
function normAns(p: number, q: number): string {
  const t = (v: number, s: string) => (cl(v) === 0 ? "" : `${v > 0 ? "+" : "-"}${Math.abs(cl(v)) === 1 && s ? "" : Math.abs(cl(v))}${s}`);
  return `x^2${t(p, "x")}${t(q, "")}=0`;
}

// parabel-schnitt-achsen ---------------------------------------------------------

function schnittAchsen(level: Level, rng: Rng): Draft {
  let fTex: string, A: number, B: number, C: number, sols: number[];
  const mistY: { value: number; message: string }[] = [], mistX: { value: number; message: string }[] = [];
  let round: number | undefined;
  let hintRetry: string | undefined;
  const worked: WorkedLine[] = [];
  if (level === 1) {
    const a = pick(rng, [1, -1, 2, -2, 0.5, 3, -3]);
    const r1 = nz(rng, -8, 8), r2 = retry(() => { const v = randInt(rng, -8, 8); return v !== r1 ? v : null; });
    fTex = factTex(a, r1, r2); [A, B, C] = fromFact(a, r1, r2); sols = [r1, r2];
    if (a !== 1) mistY.push({ value: r1 * r2, message: `Multipliziere auch mit dem Faktor ${de(a)}.` });
    mistY.push({ value: -C, message: "Setze x = 0 ein und achte auf die Vorzeichen." });
    worked.push({ title: "y-Achse", text: "x = 0 einsetzen.", math: `f(0) = ${tn(C)}` }, { title: "Nullstellen", text: "Satz vom Nullprodukt: Eine Klammer ist 0.", math: lTex(sols) });
  } else if (level === 2) {
    const a = pick(rng, [1, 1, -1, 2, -2]);
    const r1 = nz(rng, -7, 7), r2 = retry(() => { const v = randInt(rng, -7, 7); return v !== r1 && r1 + v !== 0 ? v : null; });
    [A, B, C] = fromFact(a, r1, r2); fTex = quadTex(A, B, C); sols = [r1, r2];
    mistY.push({ value: B, message: "Der y-Achsenabschnitt ist f(0) – die Zahl ohne x." });
    worked.push({ title: "y-Achse", text: "f(0) ist die Zahl ohne x.", math: `f(0) = ${tn(C)}` }, ...(a !== 1 ? [{ title: "Normalform", text: `f(x) = 0 durch ${dp(a)} teilen.`, math: `${quadTex(1, -(r1 + r2), r1 * r2)} = 0` }] : []), ...workedPq(-(r1 + r2), r1 * r2).slice(1));
    hintRetry = a !== 1
      ? `Teile ${$(fTex)} durch ${dp(a)}: ${$(quadTex(1, -(r1 + r2), r1 * r2))} = 0. Lies dann p und q ab.`
      : `In ${$(`${fTex} = 0`)} ist p = ${de(B)}, also −p/2 = ${de(cl(-B / 2))}. Setze das in die p-q-Formel ein.`;
  } else {
    round = 2;
    const a = pick(rng, [1, -1, 2, -2, 0.5, -0.5]);
    const d = nz(rng, -5, 5);
    const none = coin(rng, 0.2);
    const r = none ? -pick(rng, [1, 2, 3, 4, 6]) : pick(rng, [2, 3, 5, 6, 7, 8, 10, 11, 12, 13]);
    const e = cl(-a * r);
    fTex = vertexTex(a, d, e); [A, B, C] = fromVertex(a, d, e);
    sols = none ? [] : [d - Math.sqrt(r), d + Math.sqrt(r)];
    mistY.push({ value: e, message: "Das ist der y-Wert des Scheitels. Setze x = 0 ein." }, { value: cl(a * d * d - e), message: "Achte auf das Vorzeichen der Zahl hinter der Klammer." });
    if (!none) mistX.push({ value: rd(d + r, 2), message: "Zieh noch die Wurzel." }, { value: -d + Math.sqrt(r), message: "Achte beim Umstellen auf das Vorzeichen in der Klammer." }, { value: -d - Math.sqrt(r), message: "Achte beim Umstellen auf das Vorzeichen in der Klammer." });
    worked.push({ title: "y-Achse", text: "x = 0 einsetzen.", math: `f(0) = ${tn(C)}` }, { title: "Nullstellen", text: "Quadrat freistellen und Wurzel ziehen.", math: `${shiftTex(d)}^2 = ${tn(r)}` }, { title: "Ergebnis", text: none ? "Ein Quadrat ist nie negativ: keine Nullstellen." : `x ≈ ${approx(sols[0])} und x ≈ ${approx(sols[1])}` });
    hintRetry = `Bringe ${de(e)} auf die andere Seite und teile durch ${dp(a)}: ${$(`${shiftTex(d)}^2 = ${tn(r)}`)}. Was folgt daraus für die Nullstellen?`;
  }
  return {
    steps: [st(
      level === 3 ? "Bestimme die Schnittpunkte mit den Achsen. Runde die Nullstellen auf Hundertstel." : "Bestimme die Schnittpunkte des Graphen mit den Koordinatenachsen.",
      [m`f(x) = ${fTex}`, tx("Schnittpunkt mit der y-Achse:"), m`S_y\left(0 \mid ${ng(C, { mistakes: mistY })}\right)`, tx("Nullstellen (Lösungen von f(x) = 0):"), lset(sols, mistX, round ? { round } : {})],
      level === 1
        ? `Für die $y$-Achse setzt du x = 0 ein. Für die Nullstellen löst du ${$(fTex)} = 0: Welche Klammer wird 0?`
        : level === 2
          ? `Für die y-Achse setzt du x = 0 ein. Für die Nullstellen setzt du ${$(fTex)} = 0 in die p-q-Formel ein.`
          : `Für die y-Achse setzt du x = 0 ein. Für die Nullstellen stellst du ${$(fTex)} = 0 nach dem Quadrat frei.`,
      `S_y(0 | ${de(C)}), Nullstellen: ${sols.length ? [...sols].sort((u, w) => u - w).map((v) => (round ? approx(v) : de(v))).join(" und ") : "keine"}`,
      worked,
      hintRetry,
    )],
  };
}

// parabel-schnitt-ablesen --------------------------------------------------------

/** Parabel a(x − d)² + e und Gerade durch zwei ganzzahlige Parabelpunkte */
function pairGraph(rng: Rng, r = 5) {
  return retry(() => {
    const a = pick(rng, [1, -1, 0.5, -0.5]);
    const d = randInt(rng, -2, 2), e = randInt(rng, -4, 3) * (a > 0 ? 1 : -1);
    const x1 = randInt(rng, -4, 3), x2 = randInt(rng, x1 + 1, 4);
    const f = (x: number) => cl(a * (x - d) ** 2 + e);
    const [y1, y2] = [f(x1), f(x2)];
    if (![y1, y2].every((y) => Number.isInteger(y) && Math.abs(y) <= r)) return null;
    const mm = cl((y2 - y1) / (x2 - x1)), b = cl(y1 - mm * x1);
    if (!Number.isInteger(mm * 2) || !Number.isInteger(b * 2) || Math.abs(b) > r) return null;
    const [A, B, C] = fromVertex(a, d, e);
    if (!Number.isInteger(C * 2)) return null;
    return { a, d, e, A, B, C, mm, b, x1, x2, y1, y2 };
  });
}

function schnittAblesen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const kinds = shuffle(rng, [2, 1, 0]);
    const names = ["g", "h", "k"];
    const { a, d, e, lines } = retry(() => {
    const a = pick(rng, [1, -1, 0.5, -0.5]);
    const d = randInt(rng, -2, 2), e = randInt(rng, -2, 2);
    const f = (x: number) => a * (x - d) ** 2 + e;
    const tryLine = (n: number) => { for (let i = 0; i < 40; i++) { const l = oneLine(n); if (l) return l; } return null; };
    const oneLine = (n: number) => {
      const x0 = d + pick(rng, [-2, -1, 1, 2]);
      const mm = cl(2 * a * (x0 - d)), bt = cl(f(x0) - mm * x0);
      const shift = (a > 0 ? 1 : -1) * pick(rng, [1, 2]);
      const b = n === 1 ? bt : n === 2 ? cl(bt + shift) : cl(bt - shift);
      if (mm === 0 && b === 0) return null;
      // alle gemeinsamen Punkte gut sichtbar im Fenster
      const [A, B, C] = fromVertex(a, d, e);
      const xsHit = roots(A, B - mm, C - b);
      if (xsHit.some((x) => Math.abs(x) > 5.5 || Math.abs(mm * x + b) > 5.5)) return null;
      return { n, mm, b };
    };
    const lines = kinds.map(tryLine);
    return lines.every((l) => l) ? { a, d, e, lines: lines as { n: number; mm: number; b: number }[] } : null;
    });
    const plot = win(-6, 6, -6, 6, { graphs: [{ fn: fnVertex(a, d, e), label: "f" }, ...lines.map((l, i) => ({ fn: fnLin(l.mm, l.b), label: names[i], color: (["accent", "coral", "muted"] as const)[i] }))] });
    return {
      steps: [st(
        "Wie viele Lösungen hat jede Gleichung? Entscheide am Bild.",
        [plot, { t: "table", head: [["Gleichung"], ["Anzahl der Lösungen"]], rows: lines.map((l, i) => [[$(`f(x) = ${names[i]}(x)`)], [selM(["0", "1", "2"], l.n, { 0: "Hat die Gerade wirklich keinen Punkt mit der Parabel gemeinsam?", 1: "Eine Lösung gibt es nur, wenn die Gerade die Parabel berührt.", 2: "Schneidet die Gerade die Parabel wirklich zweimal?" })]]) }],
        "Trifft jede Gerade die Parabel zweimal, einmal oder gar nicht? Zähle für g, h und k die gemeinsamen Punkte.",
        lines.map((l, i) => `${names[i]}: ${l.n}`).join(", "),
        [{ title: "Idee", text: "Die Lösungen von f(x) = g(x) sind die x-Werte der gemeinsamen Punkte der beiden Graphen." }, { title: "Zählen", text: lines.map((l, i) => `${names[i]}: ${l.n === 2 ? "schneidet zweimal" : l.n === 1 ? "berührt" : "trifft nicht"}`).join(" · ") }],
      )],
    };
  }
  const G = pairGraph(rng);
  const eqTex = `${quadTex(G.A, G.B, G.C)} = ${linTex(G.mm, G.b)}`;
  const big = win(-6, 6, -6, 6, { graphs: [{ fn: fnQuad(G.A, G.B, G.C), label: "f" }, { fn: fnLin(G.mm, G.b), label: "g", color: "coral" }] });
  const readStep = (content: Content[]) => st(
    "Lies die Lösungen der Gleichung ab.",
    [...content, lset([G.x1, G.x2], [{ value: G.y1, message: "Gesucht sind die x-Werte der Schnittpunkte, nicht die y-Werte." }, { value: G.y2, message: "Gesucht sind die x-Werte der Schnittpunkte, nicht die y-Werte." }], { tolerance: 0.2 })],
    `Beide Graphen gehören zu ${$(eqTex)}. An welchen x-Werten sind ihre y-Werte gleich?`,
    `Schnittpunkte bei x = ${de(G.x1)} und x = ${de(G.x2)}: ${lText([G.x1, G.x2])}`,
    [{ title: "Idee", text: "Links steht der Term von f, rechts der von g. Lösungen sind die x-Werte der Schnittpunkte." }, { title: "Ablesen", text: `(${de(G.x1)} | ${de(G.y1)}) und (${de(G.x2)} | ${de(G.y2)}) – die x-Werte sind die Lösungen.` }],
  );
  if (level === 1) return { steps: [readStep([m`${eqTex}`, tx("Das Bild zeigt ", $(`f(x) = ${quadTex(G.A, G.B, G.C)}`), " und ", $(`g(x) = ${linTex(G.mm, G.b)}`), "."), big])] };
  // Stufe 2: Graphenpaar zuordnen, dann ablesen
  const card = (A: number, B: number, C: number, mm: number, b: number): Content => ({ ...win(-5, 5, -5, 5), xLabelEvery: 5, yLabelEvery: 5, graphs: [{ fn: fnQuad(A, B, C) }, { fn: fnLin(mm, b), color: "coral" }] });
  // Ablenker: jeweils genau ein Merkmal geändert, alle Karten verschieden
  const cands = [
    { k: [G.A, G.B, G.C, G.mm === 0 ? 1 : -G.mm, G.b], message: "Achte auf die Steigung der Geraden: Steigt oder fällt sie?" },
    { k: [G.A, G.B, G.C === 0 ? 2 : cl(-G.C), G.mm, G.b], message: "Prüfe den Schnittpunkt der Parabel mit der y-Achse." },
    { k: [G.A, G.B, G.C, G.mm, G.b === 0 ? 2 : cl(-G.b)], message: "Prüfe, wo die Gerade die y-Achse schneidet." },
    { k: [-G.A, -G.B, G.C, G.mm, G.b], message: "Ist die Parabel nach oben oder nach unten geöffnet?" },
  ];
  const seen = new Set([[G.A, G.B, G.C, G.mm, G.b].join()]);
  const wrong = shuffle(rng, cands).filter((c0) => (seen.has(c0.k.join()) ? false : (seen.add(c0.k.join()), true))).slice(0, 2)
    .map((c0) => ({ c: card(c0.k[0], c0.k[1], c0.k[2], c0.k[3], c0.k[4]), message: c0.message }));
  const items = shuffle(rng, [{ c: card(G.A, G.B, G.C, G.mm, G.b), ok: true, message: "" }, ...wrong.map((w) => ({ ...w, ok: false }))]);
  const names = ["A", "B", "C"];
  return {
    steps: [
      st(
        "Welches Bild gehört zur Gleichung?",
        [m`${eqTex}`, { t: "choice", options: names, answer: [items.findIndex((it) => it.ok)], cards: items.map((it) => it.c), mistakes: items.map((it, i) => ({ it, i })).filter(({ it }) => !it.ok).map(({ it, i }) => ({ option: i, message: it.message })) }],
        `In ${$(eqTex)} steht links ein Term mit x², rechts einer mit x. Vergleiche Öffnung, y-Achsenabschnitt und Steigung.`,
        `Parabel ${$(`y = ${quadTex(G.A, G.B, G.C)}`)} und Gerade ${$(`y = ${linTex(G.mm, G.b)}`)}.`,
        [
          { title: "Gleichung zerlegen", text: `Links steht ein Term mit x², das ist eine Parabel. Rechts steht ein Term mit x, das ist eine Gerade. Das Bild muss beide zeigen.`, math: `f(x) = ${quadTex(G.A, G.B, G.C)} \qquad g(x) = ${linTex(G.mm, G.b)}` },
          { title: "Parabel prüfen", text: `Die Zahl vor x² ist ${de(G.A)}, die Parabel ist also nach ${G.A > 0 ? "oben" : "unten"} geöffnet. Bei x = 0 hat sie den y-Wert ${de(G.C)}.`, calc: [`f(0) = ${de(G.C)}`] },
          { title: "Gerade prüfen", text: `Die Gerade hat die Steigung ${de(G.mm)}${G.mm > 0 ? " (sie steigt)" : G.mm < 0 ? " (sie fällt)" : " (sie ist waagerecht)"} und schneidet die y-Achse bei ${de(G.b)}.`, calc: [`g(0) = ${de(G.b)}`] },
          { title: "Ergebnis", text: `Bild ${names[items.findIndex((it) => it.ok)]} passt zu allen Merkmalen. Bei den anderen stimmt mindestens ein Merkmal nicht.`, show: [items.find((it) => it.ok)!.c] },
        ],
      ),
      readStep([m`${eqTex}`, big]),
    ],
  };
}

// parabel-schnitt-gerade ---------------------------------------------------------

/** typische Fehler bei Schnittpunkten: beide x-Werte als ein Paar, y-Wert 0 */
function pointMist(pts: Pt[]): { value: Pt; message: string }[] {
  const out: { value: Pt; message: string }[] = [];
  if (pts.length === 2) out.push({ value: [pts[0][0], pts[1][0]], message: "Ein Punkt besteht aus einem x-Wert und dem zugehörigen y-Wert." });
  for (const [x, y] of pts) if (y !== 0) out.push({ value: [x, 0], message: "Setze den x-Wert noch in g(x) ein, um den y-Wert zu bekommen." });
  return out;
}

function schnittGerade(level: Level, rng: Rng): Draft {
  const kind = level < 3 ? 2 : pick(rng, [1, 1, 0, 0, 2]);
  const G = retry(() => {
    const a = level === 1 ? 1 : pick(rng, [1, 1, -1]);
    const d = level === 1 ? 0 : randInt(rng, -3, 3), e = level === 1 ? 0 : randInt(rng, -4, 4);
    if (level > 1 && d === 0 && e === 0) return null;
    let r1: number, r2: number, k = 0;
    if (kind === 2) { r1 = randInt(rng, level === 1 ? -6 : -4, level === 1 ? 5 : 3); r2 = randInt(rng, r1 + 1, level === 1 ? 6 : 4); }
    else { r1 = r2 = randInt(rng, -3, 3); if (kind === 0) k = randInt(rng, 1, 4); }
    // f − g = a·((x − r1)(x − r2) + k)
    const [A, B, C] = fromVertex(a, d, e);
    const mm = cl(B - a * -(r1 + r2)), b = cl(C - a * (r1 * r2 + k));
    if (Math.abs(mm) > (level === 1 ? 8 : 6) || Math.abs(b) > (level === 1 ? 20 : 12) || (mm === 0 && coin(rng))) return null;
    const pts: Pt[] = kind === 0 ? [] : [...new Set([r1, r2])].map((x) => [x, cl(mm * x + b)] as Pt);
    if (pts.some((p) => Math.abs(p[1]) > 36)) return null;
    return { a, d, e, A, B, C, mm, b, p: -(r1 + r2), q: r1 * r2 + k, pts };
  });
  const fTex = level === 1 ? "x^2" : vertexTex(G.a, G.d, G.e);
  const eqGap = { gap: "equation" as const, answer: normAns(G.p, G.q), form: "normal" as const, vars: ["x"], width: 12, mistakes: [
    { equation: normAns(G.p + 2 * G.mm * (G.a === 1 ? 1 : -1), G.q), message: "Beim Hinüberbringen des x-Glieds wechselt das Vorzeichen." },
    { equation: normAns(G.p, cl(G.q + 2 * G.b * (G.a === 1 ? 1 : -1))), message: "Beim Hinüberbringen der Zahl wechselt das Vorzeichen." },
  ].filter((mm) => mm.equation !== normAns(G.p, G.q)) };
  const D = cl((G.p / 2) ** 2 - G.q);
  const hintRetry = `In ${$(quadTex(1, G.p, G.q))} = 0 ist −p/2 = ${de(cl(-G.p / 2))}. Setze diese Zahl in die p-q-Formel ein.`;
  return {
    steps: [
      st(
        "Setze die Funktionsterme gleich und bringe die Gleichung auf Normalform.",
        [m`f(x) = ${fTex}, \qquad g(x) = ${linTex(G.mm, G.b)}`, m`${fTex} = ${linTex(G.mm, G.b)}`, tx("Normalform: ", eqGap)],
        level === 1
          ? `In ${$(fTex)} = ${$(linTex(G.mm, G.b))} soll auf einer Seite 0 stehen. Was musst du dafür auf beiden Seiten rechnen?`
          : `Löse in ${$(fTex)} = ${$(linTex(G.mm, G.b))} zuerst die Klammer mit der binomischen Formel auf, falls eine da ist. Bringe dann alles auf eine Seite.`,
        `${$(`${quadTex(1, G.p, G.q)} = 0`)}`,
        [{ title: "Gleichsetzen", text: "An den Schnittstellen haben beide Funktionen denselben Wert.", math: `${fTex} = ${linTex(G.mm, G.b)}` }, { title: "Normalform", text: "Alles auf eine Seite, zusammenfassen" + (G.a === -1 ? ", mit −1 multiplizieren." : "."), math: `${quadTex(1, G.p, G.q)} = 0` }],
      ),
      st(
        "Gib alle gemeinsamen Punkte von Parabel und Gerade an.",
        [m`${quadTex(1, G.p, G.q)} = 0`, { ...pset(G.pts, pointMist(G.pts)), lead: "Punkte:" }],
        G.pts.length === 0
          ? `Löse ${$(quadTex(1, G.p, G.q))} = 0 mit der p-q-Formel. Was steht unter der Wurzel?`
          : `Löse ${$(quadTex(1, G.p, G.q))} = 0 mit der p-q-Formel. Setze ${G.pts.length === 2 ? "die beiden x-Werte" : "den x-Wert"} dann in g(x) ein.`,
        G.pts.length ? G.pts.map((p) => `(${de(p[0])} | ${de(p[1])})`).join(", ") : `D = ${de(D)} < 0: keine gemeinsamen Punkte.`,
        [
          { title: "Diskriminante", text: `D = ${de(D)}: ${D > 0 ? "zwei Schnittpunkte" : D === 0 ? "ein Berührpunkt" : "keine gemeinsamen Punkte"}.` },
          ...(G.pts.length ? workedPq(G.p, G.q).slice(1) : []),
          ...(G.pts.length ? [{ title: "Punkte", text: "x-Werte in g(x) einsetzen.", calc: G.pts.map((p) => `g(${de(p[0])}) = ${de(p[1])} → (${de(p[0])} | ${de(p[1])})`) }] : []),
        ],
        hintRetry,
      ),
    ],
  };
}

// parabel-schnitt-parabeln --------------------------------------------------------

function schnittParabeln(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const S = retry(() => {
      const x0 = randInt(rng, -4, 4), b1 = randInt(rng, -6, 6), b2 = randInt(rng, -6, 6), c1 = randInt(rng, -8, 8);
      if (b1 === b2) return null;
      const c2 = c1 + (b1 - b2) * x0;
      const y0 = x0 * x0 + b1 * x0 + c1;
      if (Math.abs(c2) > 15 || Math.abs(y0) > 30) return null;
      return { x0, b1, b2, c1, c2, y0 };
    });
    const f = quadTex(1, S.b1, S.c1), g = quadTex(1, S.b2, S.c2);
    const lin = `${sumTex([[S.b1 - S.b2, "x"], [S.c1 - S.c2, ""]])} = 0`;
    return {
      steps: [
        st(
          "Setze gleich: ¤x^2¤ fällt weg. Löse die übrige lineare Gleichung.",
          [m`f(x) = ${f}, \qquad g(x) = ${g}`, m`x = ${ng(S.x0, { mistakes: [
            { value: -S.x0, message: "Beim Hinüberbringen wechselt das Vorzeichen – setz zur Probe in f und g ein." },
            ...(S.b1 + S.b2 !== 0 ? [{ value: cl(-(S.c1 - S.c2) / (S.b1 + S.b2)), message: "Die x-Glieder werden subtrahiert, nicht addiert." }] : []),
          ] })}`,
            tx("Was bedeutet es, dass ¤x^2¤ wegfällt?"),
            choiceM(rng, "Die Gleichung wird linear – es gibt höchstens einen Schnittpunkt.", [
              { text: "Die Parabeln sind gleich.", message: "Gleich sind nur die x²-Glieder – x-Glied und Zahl unterscheiden sich." },
              { text: "Es gibt keinen Schnittpunkt.", message: "Die lineare Gleichung liefert genau eine Schnittstelle – es gibt also einen Schnittpunkt." },
            ])],
          `In ${$(f)} und ${$(g)} steht auf beiden Seiten x². Was bleibt nach dem Gleichsetzen übrig?`,
          `Beide Parabeln haben dasselbe x²-Glied; beim Gleichsetzen bleibt eine lineare Gleichung. ${$(`${f} = ${g}`)} ⇒ ${$(lin)}`,
          [{ title: "Gleichsetzen", text: "x² steht auf beiden Seiten und fällt weg.", math: `${f} = ${g} \\;\\Rightarrow\\; ${lin}` }, { title: "Lösen", text: `x = ${de(S.x0)}` }],
        ),
        st(
          "Gib den Schnittpunkt der beiden Parabeln an.",
          [m`${lin}`, { ...pset([[S.x0, S.y0]], [{ value: [S.x0, 0], message: "Setze x noch in f(x) ein, um den y-Wert zu bekommen." }, { value: [S.x0, cl(S.y0 - 2 * S.x0 * S.x0)], message: "Rechne den y-Wert noch einmal nach: x² gehört mit dazu." }]), lead: "Punkte:" }],
          `In ${$(lin)} fehlt nur noch x. Setze diesen Wert in f(x) ein.`,
          `x = ${de(S.x0)}, f(${de(S.x0)}) = ${de(S.y0)}: (${de(S.x0)} | ${de(S.y0)})`,
          [{ title: "x-Wert", text: `${$(lin)} ⇒ x = ${de(S.x0)}` }, { title: "y-Wert", text: `f(${de(S.x0)}) = ${de(S.y0)}` }],
        ),
      ],
    };
  }
  const rounded = level === 3 && coin(rng, 0.4);
  // a₂ und k gleichverteilt vorab ziehen (nicht im retry, sonst werden „leichte“ Paare bevorzugt)
  const [a2, k] = retry(() => {
    const a2 = level === 2 ? pick(rng, [1, -1, 2]) : pick(rng, [0.5, -0.5, 1.5, 1, 2]);
    const k = level === 2 ? pick(rng, [1, -1, 2, -2, -3]) : pick(rng, [0.5, -0.5, 1.5, -1.5, 2, -1]);
    return cl(a2 + k) === 0 ? null : [a2, k];
  });
  const S = retry(() => {
    const a1 = cl(a2 + k);
    const b2 = randInt(rng, -4, 4), c2 = randInt(rng, -6, 6);
    let p: number, q: number, xs: number[];
    if (rounded) {
      p = randInt(rng, -4, 4); q = randInt(rng, -8, -1);
      xs = roots(1, p, q);
      if (isSq(Math.round(p * p - 4 * q))) return null;
    } else {
      const r1 = level === 2 ? randInt(rng, -4, 3) : randInt(rng, -8, 6) / 2, r2 = level === 2 ? randInt(rng, r1 + 1, 4) : randInt(rng, Math.ceil(2 * r1) + 1, 8) / 2;
      if (level === 3 && Number.isInteger(r1) && Number.isInteger(r2)) return null;
      p = -(r1 + r2); q = r1 * r2; xs = [r1, r2];
    }
    const b1 = cl(b2 + k * p), c1 = cl(c2 + k * q);
    if (Math.abs(b1) > 10 || Math.abs(c1) > 15 || !Number.isInteger(cl(c1 * 1000)) || !Number.isInteger(cl(b1 * 100))) return null;
    const g = (x: number) => cl(a2 * x * x + b2 * x + c2);
    const pts: Pt[] = xs.map((x) => [x, g(x)]);
    if (!rounded && pts.some((pt) => !Number.isInteger(cl(pt[1] * 1000)) || Math.abs(pt[1]) > 40)) return null;
    return { a1, b1, c1, a2, b2, c2, k, p, q, pts, xs };
  });
  const f = quadTex(S.a1, S.b1, S.c1), g = quadTex(S.a2, S.b2, S.c2);
  const diff = quadTex(S.k, cl(S.k * S.p), cl(S.k * S.q));
  const step1 = st(
    "Setze gleich und bringe die Gleichung auf Normalform.",
    [m`f(x) = ${f}, \qquad g(x) = ${g}`, tx("Normalform: ", { gap: "equation", answer: normAns(S.p, S.q), form: "normal", vars: ["x"], width: 12, mistakes: S.k === 1 ? [] : [{ equation: normAns(cl(S.k * S.p), cl(S.k * S.q)), message: `Teile noch durch ${dp(S.k)}, damit vor x² eine 1 steht.` }] })],
    `In ${$(f)} und ${$(g)} sind die Vorfaktoren vor x² verschieden. Was steht nach dem Gleichsetzen vor x²?`,
    S.k === 1 ? `${$(`${quadTex(1, S.p, S.q)} = 0`)}` : `${$(`${diff} = 0`)} ⇒ ${$(`${quadTex(1, S.p, S.q)} = 0`)}`,
    [{ title: "Gleichsetzen", text: "f(x) − g(x) = 0 zusammenfassen.", math: `${diff} = 0` }, ...(S.k === 1 ? [] : [{ title: "Normalform", text: `Durch ${dp(S.k)} teilen.`, math: `${quadTex(1, S.p, S.q)} = 0` }])],
  );
  const hintRetry = `In ${$(quadTex(1, S.p, S.q))} = 0 ist −p/2 = ${de(cl(-S.p / 2))}. Setze diese Zahl in die p-q-Formel ein.`;
  if (rounded) {
    return {
      steps: [step1, st(
        "Gib die x-Koordinaten der Schnittpunkte an, gerundet auf Hundertstel.",
        [m`${quadTex(1, S.p, S.q)} = 0`, lset(S.xs, S.xs.map((x) => ({ value: rd(-x, 2), message: "Vor p/2 steht ein Minus – achte auf das Vorzeichen." })), { round: 2 })],
        `Setze p und q aus ${$(quadTex(1, S.p, S.q))} in die p-q-Formel ein. Runde dann auf Hundertstel.`,
        `x ≈ ${S.xs.map((x) => approx(x)).join(" und x ≈ ")}`,
        workedPq(S.p, S.q),
        hintRetry,
      )],
    };
  }
  return {
    steps: [step1, st(
      "Gib die Schnittpunkte der beiden Parabeln an.",
      [m`${quadTex(1, S.p, S.q)} = 0`, { ...pset(S.pts), lead: "Punkte:" }],
      `In ${$(quadTex(1, S.p, S.q))} = 0 stehen p und q. Setze die Lösungen in g(x) ein.`,
      S.pts.map((pt) => `(${de(pt[0])} | ${de(pt[1])})`).join(", "),
      [...workedPq(S.p, S.q).slice(1), { title: "y-Werte", text: "In g(x) einsetzen.", calc: S.pts.map((pt) => `g(${de(pt[0])}) = ${de(pt[1])}`) }],
      hintRetry,
    )],
  };
}

// parabel-schnitt-anzahl ----------------------------------------------------------

const ANZ3 = ["zwei Schnittpunkte", "einen Berührpunkt", "keinen gemeinsamen Punkt"];

function schnittAnzahl(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const { b, c, mm } = retry(() => {
      const b = randInt(rng, -6, 6), c = randInt(rng, -6, 8), mm = randInt(rng, -4, 4);
      return (b - mm) % 2 === 0 && b !== mm ? { b, c, mm } : null;
    });
    const h = (b - mm) / 2, t = c - h * h;
    const hintRetry = `Halbiere zuerst die Zahl vor x: ${de(h)}. Bei Berührung ist D = 0, also ${$(`${tp(h)}^2`)} − (${de(c)} − t) = 0.`;
    return {
      steps: [st(
        "Für welches t berührt die Gerade g die Parabel?",
        [m`f(x) = ${quadTex(1, b, c)}, \qquad g(x) = ${mm === 0 ? "t" : `${sumTex([[mm, "x"]])} + t`}`, m`t = ${ng(t, { mistakes: [{ value: c + h * h, message: "Achte auf das Vorzeichen: D = (p/2)² − q = 0." }, { value: c - (b - mm) ** 2, message: "Halbiere p, bevor du quadrierst." }, { value: c, message: "Setze f(x) = g(x) und verlange D = 0." }] })}`],
        `Setze ${$(quadTex(1, b, c))} gleich g(x). Welche Bedingung muss D für eine Berührung erfüllen?`,
        `${$(`${quadTex(1, b - mm, c)} - t = 0`)}: D = ${de(h * h)} − (${de(c)} − t) = 0 ⇒ t = ${de(t)}`,
        [
          { title: "Gleichsetzen", text: "Alles auf eine Seite.", math: `x^2 ${b - mm < 0 ? "-" : "+"} ${Math.abs(b - mm)}x + (${tn(c)} - t) = 0` },
          { title: "D = 0", text: "Berühren heißt genau eine Lösung.", math: `${tp(h)}^2 - (${tn(c)} - t) = 0 \\;\\Rightarrow\\; t = ${tn(t)}` },
        ],
        hintRetry,
      )],
    };
  }
  const n = pick(rng, [0, 1, 2]);
  const { a, d, e, mm, b } = retry(() => {
    const a = pick(rng, [1, -1]);
    const d = randInt(rng, -3, 3), e = randInt(rng, -3, 3);
    const f = (x: number) => a * (x - d) ** 2 + e;
    const x0 = d + pick(rng, [-2, -1, 1, 2]);
    const mm = cl(2 * a * (x0 - d)), bt = cl(f(x0) - mm * x0);
    const shift = (a > 0 ? 1 : -1) * randInt(rng, 1, 3);
    const b = n === 1 ? bt : n === 0 ? cl(bt + shift) : cl(bt - shift);
    // Stufe 1 (am Bild): alle gemeinsamen Punkte deutlich im Fenster
    if (level === 1) {
      const [A0, B0, C0] = fromVertex(a, d, e);
      if (roots(A0, B0 - mm, C0 - b).some((x) => Math.abs(x) > 5.3 || Math.abs(mm * x + b) > 5.3)) return null;
      if (mm === 0 && b === 0) return null;
    }
    return { a, d, e, mm, b };
  });
  // n: Index in ANZ3 (0 = zwei, 1 = Berühren, 2 = keiner)
  const [A, B, C] = fromVertex(a, d, e);
  const p = cl((B - mm) / A), q = cl((C - b) / A), D = cl((p / 2) ** 2 - q);
  const msgs = { 0: "Zwei Schnittpunkte gibt es nur bei D > 0.", 1: "Ein Berührpunkt heißt D = 0.", 2: "Keinen gemeinsamen Punkt gibt es nur bei D < 0." };
  const hintRetry = A === 1
    ? `Bringe alles auf eine Seite: ${$(quadTex(1, p, q))} = 0. Lies dann p und q ab.`
    : `Bringe alles auf eine Seite und teile durch ${dp(A)}: ${$(quadTex(1, p, q))} = 0. Lies dann p und q ab.`;
  if (level === 1) {
    const plot = win(-6, 6, -6, 6, { graphs: [{ fn: fnVertex(a, d, e), label: "f" }, { fn: fnLin(mm, b), label: "g", color: "coral" }] });
    return {
      steps: [st(
        "Wie liegen Parabel und Gerade zueinander?",
        [plot, tx("f und g haben ", selM(ANZ3, n, { 0: "Schau genau hin: Kreuzt die Gerade die Parabel zweimal?", 1: "Berührt die Gerade die Parabel nur in einem Punkt?", 2: "Hat die Gerade wirklich keinen Punkt mit der Parabel gemeinsam?" }), ".")],
        "Im Bild treffen sich die Parabel f und die Gerade g. Wie viele Punkte haben beide gemeinsam?",
        `f und g haben ${ANZ3[n]}.`,
        [{ title: "Gemeinsame Punkte", text: ANZ3[n] }],
      )],
    };
  }
  return {
    steps: [st(
      "Bestimme mit der Diskriminante ¤D = \\left(\\frac{p}{2}\\right)^2 - q¤, wie die Gerade zur Parabel liegt.",
      [m`f(x) = ${quadTex(A, B, C)}, \qquad g(x) = ${linTex(mm, b)}`, tx("Setze gleich, bringe auf Normalform ", $(`x^2 + px + q = 0`), " und berechne:"), m`D = \left(\frac{p}{2}\right)^2 - q = ${ng(D, { mistakes: [{ value: cl((p / 2) ** 2 + q), message: "q wird abgezogen – achte auf das Vorzeichen von q." }, { value: cl(((B + mm) / A / 2) ** 2 - q), message: "Beim Hinüberbringen von g wechselt das Vorzeichen des x-Glieds." }, { value: cl(4 * D), message: "Das ist p² − 4q. Hier ist D = (p/2)² − q – teile noch durch 4." }] })}`, tx("f und g haben ", selM(ANZ3, n, msgs), ".")],
      `In ${$(quadTex(A, B, C))} und ${$(linTex(mm, b))} stehen die Terme. Was wird nach dem Gleichsetzen zu p und q?`,
      `${$(`${quadTex(1, p, q)} = 0`)}, D = ${de(D)} → ${ANZ3[n]}`,
      [
        { title: "Normalform", text: "Gleichsetzen, alles auf eine Seite" + (A === -1 ? ", mit −1 multiplizieren." : "."), math: `${quadTex(1, p, q)} = 0` },
        { title: "Diskriminante", text: `D ${D > 0 ? "> 0" : D === 0 ? "= 0" : "< 0"}: ${ANZ3[n]}.`, math: `D = ${tp(cl(p / 2))}^2 - ${tp(q)} = ${tn(D)}` },
      ],
      hintRetry,
    )],
  };
}

// parabel-schnitt-sachaufgabe -----------------------------------------------------

const ARCHES = [
  { ctx: "brücke", what: "Der Bogen einer Brücke", w: [10, 20, 25], H: [8, 10, 12, 15, 20], h: [0.3, 0.7], q: (h: number) => `Eine Fahrbahn verläuft in ${de(h)} m Höhe.` },
  { ctx: "tunnel", what: "Der Querschnitt einer Tunneleinfahrt", w: [4, 5, 8], H: [5, 6, 8], h: [3.2, 4], abs: true, q: (h: number) => `Ein Lkw ist ${de(h)} m hoch.` },
  { ctx: "halle", what: "Das Dach einer Sporthalle", w: [10, 20], H: [8, 10, 12], h: [2, 2.5], abs: true, q: (h: number) => `Unter dem Dach sollen ${de(h)} m hohe Geräteschränke stehen.` },
  { ctx: "stadttor", what: "Der Torbogen eines alten Stadttors", w: [4, 5], H: [4, 5, 6], h: [2.5, 3.5], abs: true, q: (h: number) => `Ein Festwagen ist ${de(h)} m hoch.` },
];

function schnittSach(level: Level, rng: Rng): Draft {
  if (level === 2 && coin(rng)) {
    // Ball am Hang: beide Schnittpunkte deuten
    const { X, mm, a, b } = retry(() => {
      const X = randInt(rng, 4, 12), mm = pick(rng, [0.1, 0.2, 0.25, 0.5]);
      const a = pick(rng, [-0.1, -0.2, -0.25, -0.5, -0.05]);
      const b = cl(mm - a * X);
      // höchstens etwa 5 m hoch
      return qv(a, b, 0, -b / (2 * a)) <= 5 ? { X, mm, a, b } : null;
    });
    const place = pick(rng, [
      { what: "Ein Ball wird an einem gleichmäßig ansteigenden Hang geworfen", ctx: "hang: ball", opts: ["die Abwurfstelle", "die Landestelle", "der höchste Punkt"], dist: "vom Abwurf bis zur Landung" },
      { what: "Ein Wasserstrahl kommt aus einer Düse am Fuß eines ansteigenden Rasenhangs", ctx: "hang: wasser", opts: ["die Düse", "die Auftreffstelle", "der höchste Punkt"], dist: "von der Düse bis zur Auftreffstelle" },
    ]);
    const hintRetry = `Klammere zuerst x aus: ${$(quadTex(a, cl(b - mm), 0))} = 0. Die zweite Stelle kommt aus dem Faktor in der Klammer.`;
    return {
      intro: [tx(`${place.what}. Die Bahn ist `, $(`f(x) = ${quadTex(a, b, 0)}`), ", der Hang ", $(`g(x) = ${tn(mm)}x`), " (alles in m)."), win(0, Math.ceil(X * 1.1), 0, Math.ceil(Math.max(mm * X * 1.3, qv(a, b, 0, -b / (2 * a)) * 1.2)), { graphs: [{ fn: fnQuad(a, b, 0), label: "f", domain: [0, cl(X * 1.08)] }, { fn: fnLin(mm, 0), label: "g", color: "muted" }] })],
      context: place.ctx,
      steps: [st(
        "Berechne die Schnittstellen und deute sie.",
        [lset([0, X], [{ value: cl((mm + b) / -a), message: "Beim Gleichsetzen: g(x) auf die andere Seite – Vorzeichen beachten." }]), tx("Die Schnittstelle ¤x = 0¤ ist ", selM(place.opts, 0, { 1: "Bei x = 0 beginnt die Bahn.", 2: "Der höchste Punkt ist der Scheitel, kein Schnittpunkt mit dem Hang." }), "."),
          tx(`Waagerechte Entfernung ${place.dist}: `, ng(X, { unit: "m", mistakes: [{ value: cl(-b / (2 * a)), message: "Das ist die Stelle des höchsten Punkts – gesucht ist die zweite Schnittstelle mit dem Hang." }, { value: cl(X / 2), message: "Das ist nur die halbe Entfernung – gesucht ist die zweite Schnittstelle." }] }))],
        `Setze ${$(quadTex(a, b, 0))} gleich ${$(linTex(mm, 0))}. Was lässt sich auf der einen Seite ausklammern?`,
        `${$(`${quadTex(a, cl(b - mm), 0)} = 0`)} ⇒ x = 0 oder x = ${de(X)}`,
        [{ title: "Gleichsetzen", text: "Alles auf eine Seite und x ausklammern.", math: `x\\left(${sumTex([[a, "x"], [cl(b - mm), ""]])}\\right) = 0` }, { title: "Deuten", text: `x = 0 ist ${place.opts[0]}, x = ${de(X)} ${place.opts[1]} am Hang.` }],
        hintRetry,
      )],
    };
  }
  const K = pick(rng, ARCHES);
  // a mit höchstens drei Nachkommastellen, Höhe h passend zum Kontext
  const { w2, H, a, h } = retry(() => {
    const w2 = pick(rng, K.w), H = pick(rng, K.H), a = cl(H / (w2 * w2));
    if (!Number.isInteger(cl(a * 1000))) return null;
    const h = K.abs ? cl(randInt(rng, K.h[0] * 10, K.h[1] * 10) / 10) : cl(pick(rng, [0.3, 0.4, 0.5, 0.6, 0.7]) * H);
    return h < H - 0.5 ? { w2, H, a, h } : null;
  });
  const x = cl(Math.sqrt((H - h) / a));
  const fTex = `${tn(-a)}x^2 + ${tn(H)}`;
  const intro = level === 3
    ? tx(`${K.what} ist unten ${de(2 * w2)} m breit und in der Mitte ${de(H)} m hoch. Die Form ist eine Parabel. ${K.q(h)}`)
    : tx(`${K.what} hat die Form der Parabel `, $(`f(x) = ${fTex}`), ` (x = Abstand von der Mitte in m). ${K.q(h)}`);
  const plot = { ...win(-Math.ceil(w2 * 1.2), Math.ceil(w2 * 1.2), 0, Math.ceil(H * 1.2)), xStep: w2 > 10 ? 5 : 1, yStep: H > 12 ? 2 : 1, xLabelEvery: w2 > 10 ? 10 : 2, yLabelEvery: H > 12 ? 4 : 2, graphs: [{ fn: `${-a}*x^2+${H}`, label: "f", domain: [-w2, w2] as [number, number] }], hlines: [{ y: h, label: `y = ${de(h)}`, color: "coral" as const }] };
  // Fenster auf das Raster bringen
  plot.xMin = -Math.ceil((w2 * 1.2) / plot.xStep) * plot.xStep; plot.xMax = -plot.xMin;
  plot.yMax = Math.ceil((H * 1.2) / plot.yStep) * plot.yStep;
  const steps: Step[] = [];
  if (level === 3) {
    const hintRetry = `Der Scheitel (0 | ${de(H)}) ergibt f(x) = a x² + ${de(H)}. Der Fußpunkt (${w2} | 0): ${$(`0 = a \\cdot ${w2}^2 + ${tn(H)}`)}.`;
    steps.push(st(
      "Stelle die Funktionsgleichung des Bogens auf (¤x¤ = Abstand von der Mitte).",
      [tx("f(x) = ", tg(`-${a}x^2+${H}`, { vars: ["x"], width: 12, mistakes: [{ term: `-${cl(H / (4 * w2 * w2))}x^2+${H}`, message: `Der Bogenfuß liegt bei x = ${w2}, nicht bei x = ${2 * w2}.` }, { term: `${a}x^2+${H}`, message: "Der Bogen ist nach unten geöffnet." }, { term: `-${cl(H / w2)}x^2+${H}`, message: `Setze den Fußpunkt (${w2} | 0) ein: 0 = a · ${w2}² + ${H}.` }] }))],
      `Der Scheitel liegt bei (0 | ${de(H)}). Setze einen Fußpunkt (${w2} | 0) in f(x) = a x² + ${de(H)} ein.`,
      `0 = a · ${w2}² + ${de(H)} ⇒ a = −${de(a)}, f(x) = ${de(-a)}x² + ${de(H)}`,
      [{ title: "Ansatz", text: `Scheitel in der Mitte oben: f(x) = a x² + ${de(H)}.` }, { title: "Fußpunkt", text: `f(${w2}) = 0.`, math: `0 = a \\cdot ${w2}^2 + ${tn(H)} \\;\\Rightarrow\\; a = ${tn(-a)}` }],
      hintRetry,
    ));
  }
  const hintRetry = `Bringe ${de(H)} auf die andere Seite: ${$(`${sumTex([[-a, "x^2"]])} = ${tn(h - H)}`)}. Teile dann durch ${dp(-a)} und ziehe die Wurzel.`;
  const want = level === 1 ? x : cl(2 * x);
  steps.push(st(
    level === 1
      ? `In welchem Abstand von der Mitte ist der Bogen genau ${de(h)} m hoch? Runde auf Zehntel.`
      : `Wie breit ist der Bogen in ${de(h)} m Höhe? Runde erst das Ergebnis auf Zehntel.`,
    [m`${fTex} = ${tn(h)}`, tx(level === 1 ? "Abstand von der Mitte: " : "Breite in dieser Höhe: ", ng(want, { unit: "m", round: 1, mistakes: [{ value: rd(level === 1 ? 2 * x : x, 1), message: level === 1 ? "Gefragt ist der Abstand von der Mitte, nicht die ganze Breite." : "Das ist nur der Abstand von der Mitte – die Breite reicht nach beiden Seiten." }, { value: rd((H - h) / a, 1), message: "Zieh noch die Wurzel." }, ...(level > 1 && cl(2 * rd(x, 1)) !== rd(2 * x, 1) ? [{ value: cl(2 * rd(x, 1)), message: "Runde erst am Ende: Verdopple das ungerundete x." }] : [])] }))],
    `Setze ${$(fTex)} = ${de(h)}. Welche beiden x-Werte lösen die Gleichung?`,
    `x² ${exactOr(cl((H - h) / a))} ⇒ x ≈ ±${approx(x, 1)}${level === 1 ? "" : `, Breite ≈ ${approx(2 * x, 1)} m`}`,
    [
      { title: "Gleichsetzen", text: "Bogen und waagerechte Linie in dieser Höhe schneiden.", math: `${fTex} = ${tn(h)} \\;\\Rightarrow\\; x^2 ${Number.isInteger(cl((H - h) / a * 100)) ? "=" : "\\approx"} ${tn(rd((H - h) / a, 2))}` },
      { title: "Lösungen", text: `x ≈ −${approx(x, 1)} und x ≈ ${approx(x, 1)}: links und rechts von der Mitte.` },
      { title: "Antwort", text: level === 1 ? `Abstand ≈ ${approx(x, 1)} m` : `Breite ≈ 2 · ${approx(x, 2)} ≈ ${approx(2 * x, 1)} m` },
    ],
    hintRetry,
  ));
  return { intro: [intro, plot], context: "bogen: " + K.ctx, steps };
}

// ===========================================================================
// Streifzug: Parabel als Ortslinie

/** Parabel mit Scheitel S(d | e) und Brennweite f (F über S, Leitlinie darunter; down = gespiegelt) */
function focusSetup(rng: Rng, fs: number[]) {
  const f = pick(rng, fs), d = randInt(rng, -3, 3), e = randInt(rng, -3, 2);
  return { f, d, e, F: [d, e + f] as Pt, ly: e - f };
}

function ortsAbstand(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const P = focusSetup(rng, [1, 2, 3, 0.5, 1.5]);
    const plot = { ...win(-6, 6, -6, 6), yStep: P.f % 1 ? 0.5 : 1, yLabelEvery: 1, points: [{ at: P.F, label: "F" }], hlines: [{ y: P.ly, label: "l", solid: true }], vlines: [{ x: P.d, color: "muted" as const }], place: [{ gap: "gridpoint" as const, label: "S", answer: [P.d, P.e] as Pt, mistakes: [{ at: P.F, message: "F selbst hat den Abstand 0 zu F – aber nicht zu l." }, { at: [P.d, P.ly] as Pt, message: "Dieser Punkt liegt auf l – sein Abstand zu F ist aber nicht 0." }] }] };
    return {
      steps: [st(
        "Setze auf der gestrichelten Geraden den Punkt S, der von F und von der Geraden l gleich weit entfernt ist.",
        [plot],
        `F liegt bei (${de(P.F[0])} | ${de(P.F[1])}), l bei y = ${de(P.ly)}. Wo liegt der gesuchte Punkt dazwischen?`,
        `S liegt genau in der Mitte zwischen F und l: S(${de(P.d)} | ${de(P.e)}).`,
        [{ title: "Abstände", text: `F liegt ${de(2 * P.f)} ${2 * P.f === 1 ? "Einheit" : "Einheiten"} über l.` }, { title: "Mitte", text: `Der gesuchte Punkt ist die Mitte: je ${de(P.f)} ${P.f === 1 ? "Einheit" : "Einheiten"} von F und von l entfernt. Das ist der Scheitel der Parabel.` }],
      )],
    };
  }
  const P = focusSetup(rng, level === 2 ? [1, 2] : [1, 2, 0.5]);
  const onParab = P.f === 1 ? [[2, 1], [4, 4]] : P.f === 2 ? [[4, 2], [8, 8]] : [[2, 2], [4, 8]];
  if (level === 2) {
    const [dx, dy] = pick(rng, onParab.filter(([, y]) => y <= 4));
    const good = { x: P.d + pick(rng, [-1, 1]) * dx, y: P.e + dy };
    const cands = shuffle(rng, [[3, 4], [4, 3], [0, 5], [0, 3], [6, 8], [5, 0], [3, 0], [4, 0], [0, 4]].map(([ox, oy]) => ({ x: P.F[0] + pick(rng, [-1, 1]) * ox, y: P.F[1] + oy })))
      .filter((c) => Math.abs(Math.hypot(c.x - P.F[0], c.y - P.F[1]) - (c.y - P.ly)) > 1e-9 && Math.abs(c.x) <= 7 && c.y <= 8 && c.y > P.ly);
    const pts = shuffle(rng, [{ ...good, ok: true }, ...cands.slice(0, 2).map((c) => ({ ...c, ok: false }))]);
    const names = ["A", "B", "C"];
    const plot = { ...win(-8, 8, -6, 10), points: [{ at: P.F, label: "F" }, ...pts.map((p, i) => ({ at: [p.x, p.y] as Pt, label: names[i] }))], hlines: [{ y: P.ly, label: "l", solid: true }] };
    return {
      steps: [st(
        "Berechne für jeden Punkt die Abstände zu F und zu l. Welcher Punkt liegt auf der Parabel mit Brennpunkt F und Leitlinie l?",
        [plot, { t: "table", head: [["Punkt"], ["Abstand zu F"], ["Abstand zu l"]], rows: pts.map((p, i) => [[`${names[i]}(${de(p.x)} | ${de(p.y)})`], [ng(Math.hypot(p.x - P.F[0], p.y - P.F[1]), { mistakes: [{ value: Math.abs(p.x - P.F[0]) + Math.abs(p.y - P.F[1]), message: "Der Abstand ist die gerade Verbindung – rechne mit dem Satz des Pythagoras." }] })], [ng(p.y - P.ly, { mistakes: [{ value: p.y, message: `Der Abstand zu l wird von l aus gemessen: l liegt bei y = ${de(P.ly)}.` }] })]]) },
          choiceFixed(names, pts.findIndex((p) => p.ok), Object.fromEntries(pts.map((_, i) => [i, "Vergleiche die beiden Abstände in dieser Zeile."])))],
        `Beginne bei ${names[0]}(${de(pts[0].x)} | ${de(pts[0].y)}): Wie groß sind die Unterschiede der x- und y-Koordinaten zu F?`,
        `Nur für ${names[pts.findIndex((p) => p.ok)]} sind beide Abstände gleich (${de(dy + P.f)}).`,
        [
          { title: "Abstand zu F", text: "Koordinatendifferenzen bilden, dann Pythagoras.", calc: pts.map((p, i) => `${names[i]}: √(${dp(p.x - P.F[0])}² + ${dp(p.y - P.F[1])}²) = ${de(Math.hypot(p.x - P.F[0], p.y - P.F[1]))}`) },
          { title: "Abstand zu l", text: `Senkrecht bis zur Geraden y = ${de(P.ly)}.`, calc: pts.map((p, i) => `${names[i]}: ${de(p.y)} − ${dp(P.ly)} = ${de(p.y - P.ly)}`) },
        ],
      )],
    };
  }
  // Stufe 3: vier Parabelpunkte setzen
  const [[dx1, dy1], [dx2, dy2]] = onParab;
  if (Math.abs(P.d) + dx2 > 9) P.d = 0, P.F[0] = 0;
  const r1 = dy1 + P.f, r2 = dy2 + P.f;
  const yMax = Math.min(12, Math.ceil(P.e + dy2 + 1));
  const plot = {
    ...win(-10, 10, Math.floor(P.ly) - 1, Math.max(yMax, 4)), xLabelEvery: 2, yLabelEvery: 2,
    points: [{ at: P.F, label: "F" }], hlines: [{ y: P.ly, label: "l", solid: true }],
    place: [
      { gap: "gridpoint" as const, label: "A", answer: [P.d - dx1, P.e + dy1] as Pt, mistakes: [{ at: [P.d + dx1, P.e + dy1] as Pt, message: "A liegt links von der Symmetrieachse." }] },
      { gap: "gridpoint" as const, label: "B", answer: [P.d + dx1, P.e + dy1] as Pt, mistakes: [{ at: [P.d - dx1, P.e + dy1] as Pt, message: "B liegt rechts von der Symmetrieachse." }] },
      { gap: "gridpoint" as const, label: "C", answer: [P.d - dx2, P.e + dy2] as Pt, mistakes: [{ at: [P.d + dx2, P.e + dy2] as Pt, message: "C liegt links von der Symmetrieachse." }] },
      { gap: "gridpoint" as const, label: "D", answer: [P.d + dx2, P.e + dy2] as Pt, mistakes: [{ at: [P.d - dx2, P.e + dy2] as Pt, message: "D liegt rechts von der Symmetrieachse." }] },
    ],
  };
  return {
    steps: [st(
      `Setze Punkte, die von F und l gleich weit entfernt sind: A (links) und B (rechts) mit Abstand ${de(r1)} zu l, C (links) und D (rechts) mit Abstand ${de(r2)} zu l.`,
      [plot],
      `Der Abstand ${de(r1)} zu l legt die Höhe der Punkte A und B fest. Sie sollen von F auch ${de(r1)} entfernt sein: Wie weit liegen sie dann waagerecht von F?`,
      `A(${de(P.d - dx1)} | ${de(P.e + dy1)}), B(${de(P.d + dx1)} | ${de(P.e + dy1)}), C(${de(P.d - dx2)} | ${de(P.e + dy2)}), D(${de(P.d + dx2)} | ${de(P.e + dy2)})`,
      [
        { title: "Höhe", text: `Abstand ${de(r1)} zu l heißt y = ${de(P.ly)} + ${de(r1)} = ${de(P.e + dy1)}.` },
        { title: "Abstand zu F", text: `${dy1 - P.f === 0 ? "Die Punkte liegen auf gleicher Höhe wie F" : `Von F aus ${de(Math.abs(dy1 - P.f))} nach ${dy1 - P.f > 0 ? "oben" : "unten"}`}: waagerecht muss es ${de(dx1)} sein, denn ${de(dx1)}² + ${de(dy1 - P.f)}² = ${de(r1)}².` },
        { title: "Zweites Paar", text: `Genauso für Abstand ${de(r2)}: y = ${de(P.e + dy2)}, waagerecht ± ${de(dx2)}.` },
      ],
    )],
  };
}

/**
 * Konstruktion von Parabelpunkten (ortslinie-konstruieren, Stufe 1) für die Bildkarten: Parallele zu l im Abstand r, Kreis um F
 * mit r, Schnittpunkte, dasselbe mit einem zweiten Abstand, glatte Kurve durch die Punkte (fein unterteilte Strecken).
 */
function ortsDef(P: ReturnType<typeof focusSetup>, r: number): Pick<ConstrContent, "steps" | "given" | "axes"> {
  // zweiter Abstand nur im Bild (Karte „Andere Abstände“, ohne Zahl), deutlich größer als r (mindestens 4 mehr), damit
  // Parallele und Bogen sichtbar neben denen der Karte „Schnittpunkte“ liegen; mindestens 5 Einheiten über F, sonst liefe
  // die gestrichelte Parallele durch den Namen F rechts über dem Punkt (unter F wäre der Bogen winzig und kreuzte den Namen)
  const r2 = Math.max(r + 4, 2 * P.f + 5);
  const dx = (v: number) => Math.sqrt((v * v) - (v - 2 * P.f) * (v - 2 * P.f));
  const pair = (n: string, c: string): ConstrElem[] => [
    { k: "pt", id: `${n}L`, cut: [c, `p${n}`], pick: "left", label: `${n}₁`, labelAt: "nw" },
    { k: "pt", id: `${n}R`, cut: [c, `p${n}`], pick: "right", label: `${n}₂`, labelAt: "ne" },
  ];
  const par = (v: number, n: string): ConstrElem[] => [{ k: "pt", id: `H${n}`, at: [P.d, P.ly + v], dot: false }, { k: "line", id: `p${n}`, at: `H${n}`, parallelTo: "l", dashed: true }];
  // Bogen oben um F von etwas rechts unter dem rechten bis etwas links unter dem linken Schnittpunkt
  const circ = (v: number, n: string): ConstrElem => {
    const t = (Math.atan2(v - 2 * P.f, dx(v)) * 180) / Math.PI;
    return { k: "circle", id: `k${n}`, center: "F", r: v, arc: { from: t - 18, to: 180 - t + 18 } };
  };
  // Kurve: Parabel y = (x − d)² / (4f) + e zwischen den äußersten Punkten (etwas darüber hinaus)
  // Die Kurve läuft durch die konstruierten Punkte (sie stehen dann grau auf der Karte), dazwischen fein unterteilt.
  const w = Math.max(dx(r), dx(r2)) + 0.6, N = 32;
  // eigene, unbeschriftete Punkte auf der Kurve (nicht PL … QR): sonst stünden auf der Karte „Kurve“ die Namen P₁/Q₁ und
  // Q₂/P₂ grau übereinander und würden von der Kurve gekreuzt
  const own = [[P.d - dx(r), "cPL"], [P.d + dx(r), "cPR"], [P.d - dx(r2), "cQL"], [P.d + dx(r2), "cQR"]] as [number, string][];
  const ownPts: ConstrElem[] = [[P.d - dx(r), r, "cPL"], [P.d + dx(r), r, "cPR"], [P.d - dx(r2), r2, "cQL"], [P.d + dx(r2), r2, "cQR"]]
    .map(([x, v, id]) => ({ k: "pt", id: id as string, at: [x as number, P.ly + (v as number)] as Pt }));
  const fine = Array.from({ length: N + 1 }, (_, i): [number, string] => [P.d - w + (2 * w * i) / N, `c${i}`])
    .filter(([x]) => own.every(([o]) => Math.abs(o - x) > 0.15));
  const path = [...fine, ...own].sort((u, v) => u[0] - v[0]);
  const curvePts: ConstrElem[] = fine.map(([x, id]) => ({ k: "pt", id, at: [x, (x - P.d) ** 2 / (4 * P.f) + P.e] as Pt, dot: false }));
  // Kurve nur gestrichelt angedeutet (keine fertige Parabel); Karten ohne Gitterzahlen: nur F, l und die Konstruktionslinien
  // (jedes zweite Stück der fein unterteilten Kurve: wirkt gestrichelt, auch wo die Stücke kürzer als ein Strich sind)
  const curve: ConstrElem[] = path.slice(1).map(([, id], i): ConstrElem => ({ k: "seg", from: path[i][1], to: id })).filter((_, i) => i % 2 === 0);
  return {
    axes: false,
    given: [{ k: "pt", id: "F", at: P.F, label: "F", labelAt: "ne" }, { k: "pt", id: "L1", at: [P.d - 5, P.ly], dot: false }, { k: "pt", id: "L2", at: [P.d + 5, P.ly], dot: false }, { k: "line", id: "l", through: ["L1", "L2"], label: "l" }],
    steps: [
      // Bildunterschriften ohne Zahlen: Schritt 2 der Aufgabe fragt nach dem Radius
      { text: "Parallele zu l", add: par(r, "P") },
      { text: "Kreis um F", add: [circ(r, "P")] },
      { text: "Schnittpunkte markieren", add: pair("P", "kP") },
      { text: "Dasselbe mit anderem Abstand", add: [...par(r2, "Q"), circ(r2, "Q"), ...pair("Q", "kQ")] },
      { text: "Punkte zu einer Kurve verbinden", add: [...ownPts, ...curvePts, ...curve] },
    ],
  };
}

function ortsKonstruieren(level: Level, rng: Rng): Draft {
  const P = focusSetup(rng, [1, 2]);
  const opts = P.f === 1 ? [[2, 2], [5, 4], [10, 6]] : [[4, 4], [10, 8]];
  if (level === 1) {
    const [r] = pick(rng, opts);
    const items = [
      `Zeichne die Parallele zu l im Abstand ${de(r)} (die Gerade ¤y = ${tn(P.ly + r)}¤).`,
      `Zeichne den Kreis um F mit dem Radius ${de(r)}.`,
      "Markiere die beiden Schnittpunkte von Kreis und Parallele.",
      "Wiederhole das mit anderen Abständen.",
      "Verbinde alle Punkte zu einer glatten Kurve.",
    ];
    const order = [0, 1, 2, 3, 4];
    const shuffled = retry(() => { const s = shuffle(rng, order); return s.join() !== "0,1,2,3,4" && s.join() !== "1,0,2,3,4" ? s : null; });
    const sortNode: Content = { t: "sort", items: shuffled.map((i) => items[i]), answer: order.map((i) => shuffled.indexOf(i)), groups: [[shuffled.indexOf(0), shuffled.indexOf(1)]], direction: "erster Schritt oben" };
    // Bildkarten: jede Karte zeigt nur ihren Schritt (nie die fertige Konstruktion); Fingerabdruck wie die Textfassung
    const names = ["Parallele zu l", "Kreis um F", "Schnittpunkte", "Andere Abstände", "Kurve"];
    const cards = constrCards(ortsDef(P, r), shuffled);
    return {
      intro: [tx(`Gegeben sind F(${de(P.F[0])} | ${de(P.F[1])}) und die Leitlinie ¤l\\colon y = ${tn(P.ly)}¤.`)],
      steps: [st(
        "Bringe die Schritte in die richtige Reihenfolge, um Parabelpunkte zu konstruieren.",
        [keyLike({ ...sortNode, items: shuffled.map((i) => names[i]), cards } as Content, sortNode)],
        `Ein Parabelpunkt hat zu l und zu F denselben Abstand ${de(r)}. Welche Linie enthält alle Punkte mit Abstand ${de(r)} zu l, welche zu F?`,
        "Parallele im Abstand r und Kreis um F mit Radius r zeichnen (Reihenfolge egal), Schnittpunkte markieren, wiederholen, verbinden.",
        [{ title: "Idee", text: "Alle Punkte mit Abstand r zu l liegen auf einer Parallelen, alle mit Abstand r zu F auf einem Kreis." }, { title: "Schnitt", text: "Die Schnittpunkte haben zu beiden den Abstand r – das sind Parabelpunkte." }],
      ), st(
        `Mit welchem Kreis findest du die Parabelpunkte auf der Parallelen ¤y = ${tn(P.ly + r)}¤?`,
        [choiceM(rng, `Kreis um F mit Radius ${de(r)}`, [
          { text: `Kreis um F mit Radius ${de(r - 2 * P.f)}`, message: "Das ist der Abstand von F zur Parallelen. Der Radius muss gleich dem Abstand der Parallelen zu l sein." },
          { text: `Kreis um einen Punkt von l mit Radius ${de(r)}`, message: "Der Kreis gehört um den Brennpunkt F – der Abstand zu l steckt schon in der Parallelen." },
          { text: `Kreis um F mit Radius ${de(2 * P.f)}`, message: `${de(2 * P.f)} ist der Abstand von F zu l – er passt nur zu einer anderen Parallelen.` },
          { text: `Kreis um F mit Radius ${de(r + 2 * P.f)}`, message: "Der Radius ist genau der Abstand der Parallelen zu l – nicht mehr." },
        ].filter((w) => w.text !== `Kreis um F mit Radius ${de(r)}` && !w.text.endsWith("Radius 0") && !w.text.includes("Radius −")))],
        `Auf der Parallelen sind alle Punkte ${de(r)} von l entfernt. Welche Bedingung muss ein Parabelpunkt zusätzlich erfüllen?`,
        `Kreis um F mit Radius ${de(r)} – genauso groß wie der Abstand der Parallelen zu l.`,
        [
          { title: "Parabelpunkte", text: "Ein Parabelpunkt ist von F und von der Leitlinie l gleich weit entfernt." },
          { title: "Abstand zu l", text: `Die Parallele y = ${de(P.ly + r)} hat von l den Abstand ${de(r)}. Alle Punkte darauf sind ${de(r)} von l entfernt.`, calc: [`${de(P.ly + r)} − ${P.ly < 0 ? `(${de(P.ly)})` : de(P.ly)} = ${de(r)}`] },
          { title: "Abstand zu F", text: `Damit sie Parabelpunkte sind, müssen sie auch von F den Abstand ${de(r)} haben. Alle Punkte mit Abstand ${de(r)} von F liegen auf einem Kreis um F mit Radius ${de(r)}.` },
          { title: "Ergebnis", text: `Der Kreis um F mit Radius ${de(r)} schneidet die Parallele in den gesuchten Parabelpunkten.` },
        ],
      )],
    };
  }
  const chosen = level === 2 ? [pick(rng, opts)] : sample(rng, opts, 2).sort((u, v) => u[0] - v[0]);
  const lines = chosen.map(([r]) => ({ points: [[-10, P.ly + r], [10, P.ly + r]] as Pt[], dashed: true, color: "muted" as const, label: `y = ${de(P.ly + r)}` }));
  const compass = chosen.map(([r], i) => ({ gap: "circle" as const, center: P.F, r, label: chosen.length > 1 ? `${i + 1}. Kreis um F` : "Kreis um F" }));
  const place = chosen.flatMap(([r, dx], i) => {
    const y = P.ly + r;
    const L = String.fromCharCode(65 + 2 * i), R = String.fromCharCode(66 + 2 * i);
    return [
      { gap: "gridpoint" as const, label: L, answer: [P.d - dx, y] as Pt, tolerance: 0.3 },
      { gap: "gridpoint" as const, label: R, answer: [P.d + dx, y] as Pt, tolerance: 0.3 },
    ];
  });
  if (level === 3) place.push({ gap: "gridpoint" as const, label: "S", answer: [P.d, P.e] as Pt, tolerance: 0.3 });
  const yTop = Math.max(...chosen.map(([r]) => P.ly + r)) + 1;
  const plot = { ...win(-12, 12, Math.floor(P.ly) - 1, Math.min(Math.ceil(yTop), 29)), xLabelEvery: 2, yLabelEvery: 2, points: [{ at: P.F, label: "F" }], hlines: [{ y: P.ly, label: "l", solid: true }], lines, compass, place };
  return {
    steps: [st(
      level === 2
        ? "Die gestrichelte Gerade ist die Parallele zu l. Zeichne den passenden Kreis um F und setze die Parabelpunkte A (links) und B (rechts)."
        : "Zeichne zu beiden Parallelen den passenden Kreis um F. Setze A, B, C, D (links vor rechts) und den Scheitel S.",
      [plot],
      chosen.length === 1
        ? "Der Radius ist der Abstand der gestrichelten Parallelen zu l. Wie groß ist er?"
        : "Jeder Radius ist der Abstand einer gestrichelten Parallelen zu l. Wie groß ist er bei der unteren, wie bei der oberen?",
      chosen.map(([r, dx], i) => `Radius ${de(r)}: ${String.fromCharCode(65 + 2 * i)}(${de(P.d - dx)} | ${de(P.ly + r)}), ${String.fromCharCode(66 + 2 * i)}(${de(P.d + dx)} | ${de(P.ly + r)})`).join("; ") + (level === 3 ? `; S(${de(P.d)} | ${de(P.e)})` : ""),
      [
        { title: "Radius", text: chosen.map(([r]) => `Die Parallele y = ${de(P.ly + r)} hat von l den Abstand ${de(r)}.`).join(" ") },
        { title: "Schnittpunkte", text: "Kreis um F mit diesem Radius – die Schnittpunkte mit der Parallelen sind von F und l gleich weit entfernt." },
        ...(level === 3 ? [{ title: "Scheitel", text: `S liegt in der Mitte zwischen F und l: S(${de(P.d)} | ${de(P.e)}).` }] : []),
      ],
    )],
  };
}

/** Bruch als TeX: 1/8 → \frac{1}{8} */
const fracTex = (n: number, d: number) => (d === 1 ? tn(n) : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`);

function ortsGleichung(level: Level, rng: Rng): Draft {
  if (level === 3 && coin(rng)) {
    // realistisch: Empfänger vor der Schüssel, f/D zwischen 0,3 und 0,7
    const { D, t } = retry(() => {
      const D = pick(rng, [40, 50, 60, 80, 90, 100, 120]), t = randInt(rng, 3, 20);
      const ratio = (D * D) / 4 / (4 * t) / D;
      return ratio >= 0.3 && ratio <= 0.7 ? { D, t } : null;
    });
    const r = D / 2, f = (r * r) / (4 * t);
    const hintRetry = `Der Randpunkt (${r} | ${t}) liegt auf y = a x²: ${$(`${t} = a \\cdot ${r}^2`)}. Löse nach a und setze dann f = 1/(4a).`;
    return {
      intro: [tx(`Eine Satellitenschüssel hat ${D} cm Durchmesser und ist ${t} cm tief. Ihr Querschnitt ist eine Parabel mit dem Scheitel im Ursprung; der Empfänger muss im Brennpunkt sitzen.`)],
      context: "technik: satellitenschüssel",
      steps: [st(
        "Wie weit über dem Scheitel sitzt der Empfänger? Runde auf Zehntel.",
        [tx("Abstand des Brennpunkts vom Scheitel: ", ng(f, { unit: "cm", round: 1, mistakes: [{ value: rd(r * r / t, 1), message: "Aus y = a x² mit a = 1/(4f) folgt f = 1/(4a) – teile noch durch 4." }, { value: rd(r * r / 4, 1), message: "Setze den Randpunkt richtig ein: a = Tiefe : (halber Durchmesser)²." }] }))],
        `Der Rand liegt ${de(t)} cm über dem Scheitel. Setze dort x = ${de(D)} : 2 ein und bestimme a.`,
        `a = ${t}/${r * r}, f = 1/(4a) = ${r * r}/(4 · ${t}) ${Number.isInteger(cl(f * 10)) ? "=" : "≈"} ${approx(f, 1)} cm`,
        [{ title: "Faktor a", text: `Der Randpunkt (${r} | ${t}) liegt auf y = a x².`, math: `${t} = a \\cdot ${r}^2 \\;\\Rightarrow\\; a = \\frac{${t}}{${r * r}}` }, { title: "Brennpunkt", text: "a = 1/(4f), also f = 1/(4a).", math: `f = \\frac{${r * r}}{4 \\cdot ${t}} ${Number.isInteger(cl(f * 10)) ? "=" : "\\approx"} ${tn(rd(f, 1))}` }],
        hintRetry,
      )],
    };
  }
  const down = coin(rng, 0.3);
  const s = down ? -1 : 1;
  const d = randInt(rng, -4, 4), e = randInt(rng, -4, 4);
  if (level === 1) {
    const Fy = e + s * 0.25, ly = e - s * 0.25;
    return {
      steps: [st(
        "Gib die Gleichung der Parabel mit Brennpunkt F und Leitlinie l an.",
        [m`F\left(${tn(d)} \;\middle|\; ${tn(Fy)}\right), \qquad l\colon\ y = ${tn(ly)}`, m`y = ${ng(s, { mistakes: [{ value: -s, message: "Liegt F über oder unter l? Danach richtet sich die Öffnung." }, { value: 0.25, message: "Der Abstand von S zu F ist 1/4 – dann ist a = 1/(4 · 1/4)." }] })}\left(x - ${ng(d, { mistakes: [{ value: -d, message: "In (x − d) steht d mit umgekehrtem Vorzeichen – setze d selbst ein." }] })}\right)^2 + ${ng(e, { mistakes: [{ value: Fy, message: "Der Scheitel liegt in der Mitte zwischen F und l, nicht in F." }] })}`],
        `F liegt bei y = ${$(tn(Fy))}, l bei ${$(tn(ly))}. Wo liegt der Scheitel, und welchen Abstand hat er zu F?`,
        `S(${de(d)} | ${de(e)}), Abstand 1/4 ⇒ a = ${de(s)}: y = ${down ? "−" : ""}(x − ${dp(d)})² + ${dp(e)}, also ${$(`y = ${vertexTex(s, d, e)}`)}`,
        [{ title: "Scheitel", text: `Mitte zwischen F und l: S(${de(d)} | ${de(e)}).` }, { title: "Faktor a", text: `a = 1/(4f) mit f = 1/4 ergibt ${down ? "−1 (F liegt unter l, nach unten geöffnet)" : "1: die verschobene Normalparabel"}.` }],
      )],
    };
  }
  const table: [number, number][] = [[1, 8], [1, 2], [1, 1], [2, 1], [1, 16], [5, 4], [5, 2], [1, 20], [1, 40], [5, 8], [1, 10], [5, 16]];
  const [fn, fd] = pick(rng, table);
  const f = fn / fd, a = cl((s * fd) / (4 * fn));
  if (level === 2) {
    const Fy = cl(e + s * f), ly = cl(e - s * f);
    const hintRetry = `Verdopple f zweimal, also 4 · ${$(fracTex(fn, fd))} = ${de(cl(4 * f))}. Bilde dann den Kehrwert 1 : ${de(cl(4 * f))}.`;
    return {
      steps: [st(
        "Bestimme den Faktor ¤a¤ der Parabel ¤y = a(x - d)^2 + e¤ mit Brennpunkt F und Leitlinie l.",
        [m`F\left(${tn(d)} \;\middle|\; ${tn(Fy)}\right), \qquad l\colon\ y = ${tn(ly)}`, tx("Der Abstand vom Scheitel zu F ist ", $(`f = ${fracTex(fn, fd)}`), "."), m`a = ${ng(a, { mistakes: [{ value: cl(s * 4 * f), message: "Es ist a = 1/(4f) – der Kehrwert von 4f." }, { value: cl(s / f), message: "Vergiss die 4 nicht: a = 1/(4f)." }, { value: -a, message: "Liegt F über oder unter l? Danach richtet sich das Vorzeichen." }] })}`],
        `Der Abstand von S zu F ist ${$(`${fracTex(fn, fd)}`)}. Liegt F über oder unter l, und was heißt das für das Vorzeichen von a?`,
        `|a| = 1/(4 · ${fd === 1 ? fn : `${fn}/${fd}`}) = ${de(Math.abs(a))}; ${down ? "nach unten geöffnet, also a = " + de(a) : "nach oben geöffnet, also a = " + de(a)}`,
        [{ title: "Formel", text: "Für den Abstand f zwischen Scheitel und Brennpunkt gilt a = 1/(4f).", math: `a = \\frac{1}{4 \\cdot ${fracTex(fn, fd)}} = ${tn(Math.abs(a))}` }, { title: "Vorzeichen", text: down ? "F liegt unter l: nach unten geöffnet, a ist negativ." : "F liegt über l: nach oben geöffnet, a ist positiv." }],
        hintRetry,
      )],
    };
  }
  // Stufe 3: f aus a
  const aa = pick(rng, [0.5, 2, 0.25, 0.1, 0.125, 0.05, 4, 5, 1, 0.2, 2.5, 1.25, 0.4, 0.625, 10, 0.025]) * (coin(rng, 0.3) ? -1 : 1);
  const ff = cl(1 / (4 * aa));
  const hintRetry = `Nimm den Betrag von a: 4 · ${de(Math.abs(aa))} = ${de(cl(4 * Math.abs(aa)))}. Bilde dann den Kehrwert 1 : ${de(cl(4 * Math.abs(aa)))}.`;
  return {
    steps: [st(
      "Gib Brennpunkt und Leitlinie der Parabel an.",
      [m`y = ${tn(aa)}x^2`, m`F\left(0 \;\middle|\; ${ng(ff, { mistakes: [{ value: cl(4 * aa), message: "Aus a = 1/(4f) folgt f = 1/(4a)." }, { value: cl(1 / aa), message: "Vergiss die 4 nicht: f = 1/(4a)." }] })}\right), \qquad l\colon\ y = ${ng(-ff, { mistakes: [{ value: ff, message: "Die Leitlinie liegt auf der anderen Seite des Scheitels." }] })}`],
      `In ${$("f = 1/(4a)")} setzt du den Betrag von a ein. Auf welcher Seite des Scheitels liegt F?`,
      `Abstand f = 1/(4 · ${de(Math.abs(aa))}) = ${de(Math.abs(ff))}; ${aa < 0 ? "nach unten geöffnet: F liegt unter dem Scheitel" : "nach oben geöffnet: F liegt über dem Scheitel"}: F(0 | ${de(ff)}), l: y = ${de(-ff)}`,
      [{ title: "Abstand f", text: "Mit dem Betrag von a rechnen: f = 1/(4 · |a|).", math: `f = \\frac{1}{4 \\cdot ${tn(Math.abs(aa))}} = ${tn(Math.abs(ff))}` }, { title: "Öffnung", text: aa < 0 ? "a < 0: nach unten geöffnet – F liegt f unter dem Scheitel, l f darüber." : "a > 0: nach oben geöffnet – F liegt f über dem Scheitel, l f darunter.", calc: [`F(0 | ${de(ff)}), l: y = ${de(-ff)}`] }],
      hintRetry,
    )],
  };
}

// ===========================================================================

export const k9QuadGlBlocks: BlockDef[] = texFixBlocks([
  block("qgl-nullprodukt", nullprodukt),
  block("qgl-ausklammern", ausklammern),
  block("qgl-scheitelform-loesen", scheitelformLoesen),
  block("qgl-grafisch", grafisch),
  block("qgl-numerisch", numerisch),
  block("qgl-verfahren-einfach", verfahrenEinfach),
  block("pq-quadratische-ergaenzung", pqErgaenzung),
  block("pq-normalform", pqNormalform),
  block("pq-diskriminante", pqDiskriminante),
  block("pq-loesen", pqLoesen),
  block("pq-fehler", pqFehler),
  block("pq-verfahren-waehlen", pqVerfahren),
  block("pq-gleichung-bilden", pqBilden),
  block("pq-sachaufgabe", pqSach),
  block("optim-scheitel-extremwert", optimScheitel),
  block("optim-zielfunktion", optimZiel),
  block("optim-rechteck", optimRechteck),
  block("optim-preis", optimPreis),
  block("optim-flugbahn", optimFlug),
  block("parabel-schnitt-achsen", schnittAchsen),
  block("parabel-schnitt-ablesen", schnittAblesen),
  block("parabel-schnitt-gerade", schnittGerade),
  block("parabel-schnitt-parabeln", schnittParabeln),
  block("parabel-schnitt-anzahl", schnittAnzahl),
  block("parabel-schnitt-sachaufgabe", schnittSach),
  block("ortslinie-abstand", ortsAbstand),
  block("ortslinie-konstruieren", ortsKonstruieren),
  block("ortslinie-gleichung", ortsGleichung),
]);
