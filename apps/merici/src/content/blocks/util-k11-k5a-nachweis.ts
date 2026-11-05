// Klasse 11 · Kapitel 5.3 Nachweis von Extremstellen (Blöcke extrem-zweite-ableitung-bilden, extrem-vzw-kriterium, extrem-f2-kriterium,
// extrem-nachweis-kubisch, extrem-nachweis-grad4, extrem-aus-ableitungsgraphen, extrem-fehler-finden).
// Ketten: jeder Schritt hat eigene Prüfung, eigenen Tipp, eigene typische Fehler; Folgeschritte zeigen das RICHTIGE Vorergebnis als Anzeige.

import type { BlockDef, Content, Inline, Mistake, Pt, Rng, SelectGap, Step } from "../types";
import { quota } from "./util-common";
import {
  ART3, M, add, analyse, antwortSatz, artGap, at, blk, choice, coin, derive, derivMistakes, disp, emptyVz, famB, famE4, famK, famS4, fmt, fromRoots, fxTex, graphCoord, gridWin,
  lm, lmPairs, mis, nn, pickGap, pin, plainTable, polyTex, polyText, pick, primes, ptTxt, randInt, retry, rootMist, scale, sign, step, text, tf, trim,
  vzTable, wl, type Poly, type Stelle,
} from "./util-k11-k5";
import { factoredTex } from "./util-k11-poly";

export const nachweisBlocks: BlockDef[] = [];
const SUB = "₁₂₃₄";

// ---------------------------------------------------------------------------
// gemeinsame Schritt-Bausteine

const nameOf = (n: number) => (n === 1 ? "f′" : n === 2 ? "f″" : "f‴");
const primeTex = (n: number) => primes("f", n);

/** „Bilde f′.“ / „Bilde f″.“ – Term-Feld mit typischen Ableitungsfehlern */
function deriveStep(src: Poly, n: number, given: Content[], o: { hint?: string } = {}): Step {
  const d = derive(src, n);
  return step(`Bilde ${nameOf(n)}.`, [...given, text(`${nameOf(n)}(x) = `, tf(pin(d), { mistakes: derivMistakes(src, n), fraction: true }))],
    o.hint ?? (n === 1 ? "Leite jeden Summanden einzeln ab." : "Leite das Ergebnis der vorigen Ableitung noch einmal ab."),
    `${nameOf(n)}(x) = ${polyText(d)}.`,
    [wl("Ableiten", n === 1 ? "Exponent als Faktor nach vorn, Exponent um 1 kleiner; ein Summand ohne x fällt weg." : "Noch einmal ableiten: dieselbe Regel auf die vorige Ableitung.", `${primeTex(n)}(x)=${polyTex(d)}`)]);
}

/** Zahlfeld für Funktionswerte mit den typischen Fehlern (Vorzeichen, falsche Funktion) */
function valMist(p: Poly, x0: number, others: { poly: Poly; name: string }[] = []): Mistake[] {
  const out: Mistake[] = [];
  const v = at(p, x0);
  if (x0 !== 0 && Math.abs(at(p, -x0) - v) > 1e-9) out.push(mis(at(p, -x0), "Achte beim Einsetzen auf das Vorzeichen: Negative Zahlen in Klammern setzen.", "Du hast mit dem Gegenwert der Stelle gerechnet.", "Setze genau die angegebene Stelle ein.", 0, undefined, "k11.vz-testwert"));
  const target = ["f″", "f′", "f"].find((n) => !others.some((o) => o.name === n)) ?? "f";
  for (const o of others) if (Math.abs(at(o.poly, x0) - v) > 1e-9) out.push(mis(at(o.poly, x0), `Du hast ${o.name}(${fmt(x0)}) berechnet. Gesucht ist ${target}(${fmt(x0)}).`, `Du hast in ${o.name} statt in ${target} eingesetzt.`, `Setze die Stelle in ${target} ein.`, 0, undefined, "k11.falsche-funktion"));
  return out;
}

/** Art nach f″-Kriterium: Hochpunkt (f″ < 0), Tiefpunkt (f″ > 0), keine Aussage (f″ = 0) – feste Optionen */
const F2OPT = ["Hochpunkt", "Tiefpunkt", "keine Aussage"];
function f2Gap(v: number): SelectGap {
  const ans = v < -1e-9 ? 0 : v > 1e-9 ? 1 : 2;
  const mistakes = [0, 1, 2].filter((i) => i !== ans).map((i) => ({
    option: i,
    message: ans === 2 ? "f″(x₀) = 0 sagt nichts: Mit diesem Kriterium kannst du hier nicht entscheiden." : i === 2 ? "Hier ist f″(x₀) ≠ 0, also liefert das Kriterium eine Aussage." : "f″ > 0 heißt Linkskurve, also Tiefpunkt; f″ < 0 heißt Rechtskurve, also Hochpunkt.",
    tag: ans === 2 ? "f″ = 0 missdeutet" : i === 2 ? "zu vorsichtig" : "Art vertauscht", code: ans === 2 ? "k11.f2-null-kein-extrem" : i === 2 ? "k11.f2-aussage" : "k11.art-vertauscht",
  }));
  return { gap: "select", options: F2OPT, answer: ans, mistakes };
}
const f2Word = (v: number) => (v < -1e-9 ? "Hochpunkt" : v > 1e-9 ? "Tiefpunkt" : "keine Aussage");

/** Tabelle Stelle | f″(x) | Art (optional | y) mit Zahl- und Auswahlfeldern */
function artTable(f: Poly, xs: number[], o: { withY?: boolean; f2: Poly }): Content {
  const d1 = derive(f);
  const rows: Inline[][][] = xs.map((x) => {
    const v = at(o.f2, x);
    const cells: Inline[][] = [[`x = ${fmt(x)}`], [nn(v, valMist(o.f2, x, [{ poly: d1, name: "f′" }, { poly: f, name: "f" }]))], [f2Gap(v)]];
    if (o.withY) cells.push([nn(at(f, x), [
      ...(Math.abs(at(d1, x)) > 1e-9 || true ? [mis(at(d1, x), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs")] : []),
      mis(at(o.f2, x), "Den y-Wert berechnest du mit f, nicht mit f″.", "Du hast die Stelle in f″ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs"),
    ])]);
    return cells;
  });
  return plainTable(o.withY ? ["Stelle", "f″(x)", "Art", "y = f(x)"] : ["Stelle", "f″(x)", "Art"], rows);
}

function f2Worked(f2: Poly, xs: number[]) {
  return xs.map((x) => { const v = at(f2, x); return wl(`x = ${fmt(x)}`, `f″(${fmt(x)}) = ${fmt(v)}${v < -1e-9 ? " < 0: Hochpunkt" : v > 1e-9 ? " > 0: Tiefpunkt" : ": keine Aussage"}.`); });
}

const extrema = (f: Poly): Stelle[] => analyse(f).extrema;

// ===========================================================================
// 10. extrem-zweite-ableitung-bilden

function zweiteL1(rng: Rng) {
  const f = retry(() => {
    const deg3 = coin(rng, 0.8);
    const a = pick(rng, [1, -1, 2, -2, 3, -3]);
    const co = [randInt(rng, -6, 6), randInt(rng, -6, 6), randInt(rng, -6, 6)];
    const p: Poly = deg3 ? [co[0], co[1], co[2], a] : [co[0], co[1], a];
    return trim(p).filter((c) => c !== 0).length >= 3 ? p : null;
  });
  const d1 = derive(f), d2 = derive(f, 2);
  const x0 = randInt(rng, -3, 3);
  const g0: Content[] = [text(`Gegeben: ${M(fxTex("f", f))}`)];
  const s1 = deriveStep(f, 1, g0);
  const s2 = deriveStep(f, 2, [disp(`f'(x)=${polyTex(d1)}`)]);
  const v = at(d2, x0);
  const s3 = step(`Berechne f″(${fmt(x0)}).`, [disp(`f''(x)=${polyTex(d2)}`), text(`f″(${fmt(x0)}) = `, nn(v, valMist(d2, x0, [{ poly: d1, name: "f′" }, { poly: f, name: "f" }])))],
    "Setze die Stelle in f″ ein – nicht in f oder f′.", `f″(${fmt(x0)}) = ${fmt(v)}.`, [wl("Einsetzen", `In f″ ersetze ich x durch ${fmt(x0)}.`, undefined, [`f″(${fmt(x0)}) = ${fmt(v)}`])]);
  return { context: "zweite1", steps: [s1, s2, s3] };
}

function zweiteL2(rng: Rng) {
  const a = pick(rng, [1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6]), b = pick(rng, [1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6]), c = pick(rng, [1, 2, 3, 4, -1, -2, -3, -4]);
  const d = randInt(rng, -4, 4), e = randInt(rng, -4, 4);
  const f: Poly = [e, d, c / 2, b / 6, a / 12];
  const f2: Poly = [c, b, a], f3: Poly = [b, 2 * a];
  const mk2 = derivMistakes(f, 2);
  const s1 = step("Bilde f″.", [text(`Gegeben: ${M(fxTex("f", f))}`), text("f″(x) = ", tf(pin(f2), { mistakes: mk2, fraction: true }))],
    "Leite f zweimal ab. Die Brüche kürzen sich dabei.", `f″(x) = ${polyText(f2)}.`, [wl("Zweimal ableiten", "Erst f′, dann f″; die Faktoren 4, 3, 2 kürzen sich mit den Nennern.", `f''(x)=${polyTex(f2)}`)]);
  const s2 = step("Bilde f‴.", [disp(`f''(x)=${polyTex(f2)}`), text("f‴(x) = ", tf(pin(f3), { mistakes: derivMistakes(f, 3), fraction: true }))],
    "Leite f″ noch einmal ab.", `f‴(x) = ${polyText(f3)}.`, [wl("Noch einmal ableiten", "Dieselbe Regel auf f″.", `f'''(x)=${polyTex(f3)}`)]);
  return { context: "zweite2", steps: [s1, s2] };
}

function zweiteL3(rng: Rng) {
  const p = pick(rng, [1, 1, 2]), q = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), r = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
  const f: Poly = trim([q * r, p * r, q, p]);
  const d1 = derive(f), d2 = derive(f, 2);
  const lin = `${p === 1 ? "" : p}x${q > 0 ? " + " : " − "}${Math.abs(q)}`, quad = `x²${r > 0 ? " + " : " − "}${Math.abs(r)}`;
  const given = `f(x) = (${lin})(${quad})`;
  const s1 = step("Multipliziere aus.", [text(`Gegeben: ${given}`), text("f(x) = ", tf(pin(f), { form: "expanded", fraction: true, mistakes: [
    { term: pin(trim([q * r, 0, 0, p])), message: "Jeder Summand der ersten Klammer wird mit jedem der zweiten multipliziert.", tag: "nur Endglieder", code: "k11.ausmultiplizieren", why: "Du hast nur x mit x² und die Zahlen miteinander multipliziert." },
    { term: pin(trim([q * r, p * r, 0, p])), message: "Jeder Summand der ersten Klammer wird mit jedem der zweiten multipliziert: Es sind vier Produkte.", tag: "Produkt vergessen", code: "k11.ausmultiplizieren", why: "Ein Produkt fehlt." },
    { term: pin(trim([q * r, 0, q, p])), message: "Jeder Summand der ersten Klammer wird mit jedem der zweiten multipliziert: Es sind vier Produkte.", tag: "Produkt vergessen", code: "k11.ausmultiplizieren", why: "Ein Produkt fehlt." },
  ] }))], "Multipliziere jeden Summanden der ersten Klammer mit jedem der zweiten.", `f(x) = ${polyText(f)}.`,
    [wl("Vier Produkte", `${lin} mal ${quad}: ${p === 1 ? "" : p}x · x², ${p === 1 ? "" : p}x · (${fmt(r)}), ${fmt(q)} · x², ${fmt(q)} · (${fmt(r)}).`), wl("Zusammenfassen", `f(x) = ${polyText(f)}.`, `f(x)=${polyTex(f)}`)]);
  const s2 = deriveStep(f, 1, [disp(`f(x)=${polyTex(f)}`)]);
  const s3 = deriveStep(f, 2, [disp(`f'(x)=${polyTex(d1)}`)]);
  void d2;
  return { context: "zweite3", steps: [s1, s2, s3] };
}

nachweisBlocks.push(blk("extrem-zweite-ableitung-bilden", (level, rng) => (level === 1 ? zweiteL1(rng) : level === 2 ? zweiteL2(rng) : zweiteL3(rng))));

// ===========================================================================
// 11. extrem-vzw-kriterium

/** Vorzeichenwechsel von f′ bei x₀ → Art (H/T/S) */
const artIdx = (d1: Poly, x0: number) => { const l = sign(at(d1, x0 - 0.25)), r = sign(at(d1, x0 + 0.25)); return l > 0 && r < 0 ? 0 : l < 0 && r > 0 ? 1 : 2; };

function vzwL1(rng: Rng) {
  const k = pick(rng, [1, 2, 3, -1, -2, -3]);
  const p = randInt(rng, -4, 2), q = p + randInt(rng, 2, 5);
  if (q > 4) return vzwL1(rng);
  const x0 = coin(rng) ? p : q;
  const d1 = fromRoots([p, q], k);
  const fac = `f'(x)=${factoredTex([p, q], k)}`;
  const tl = x0 - 1, tr = x0 + 1;
  const vl = at(d1, tl), vr = at(d1, tr);
  const mv = (t: number): Mistake[] => [
    mis(-at(d1, t), "Achte auf die Vorzeichen in den Klammern: Zahl minus Nullstelle kann negativ sein.", "Du hast das Vorzeichen des Ergebnisses vertauscht.", "Rechne jede Klammer einzeln aus und multipliziere dann.", 0, undefined, "k11.vz-testwert"),
    mis(k * (t + p) * (t + q), "Die Klammern heißen (x − Stelle): Achte auf das Vorzeichen der Nullstellen.", "Du hast die Vorzeichen der Nullstellen umgedreht.", "Setze t in (x − a) ein: t − a.", 0, undefined, "k11.nullfaktor"),
  ];
  const s1 = step(`Berechne f′(${fmt(tl)}).`, [disp(fac), text(`Untersucht wird die Stelle x₀ = ${fmt(x0)}.`), text(`f′(${fmt(tl)}) = `, nn(vl, mv(tl)))],
    "Setze die Zahl in jede Klammer ein und multipliziere die Ergebnisse.", `f′(${fmt(tl)}) = ${fmt(vl)}.`, [wl("Einsetzen", `In jede Klammer ${fmt(tl)} einsetzen und mit dem Faktor multiplizieren.`, undefined, [`f′(${fmt(tl)}) = ${fmt(vl)}`])]);
  const s2 = step(`Berechne f′(${fmt(tr)}).`, [disp(fac), text(`Untersucht wird die Stelle x₀ = ${fmt(x0)}; links davon f′(${fmt(tl)}) = ${fmt(vl)}.`), text(`f′(${fmt(tr)}) = `, nn(vr, mv(tr)))],
    "Setze die Zahl in jede Klammer ein und multipliziere die Ergebnisse.", `f′(${fmt(tr)}) = ${fmt(vr)}.`, [wl("Einsetzen", `In jede Klammer ${fmt(tr)} einsetzen und mit dem Faktor multiplizieren.`, undefined, [`f′(${fmt(tr)}) = ${fmt(vr)}`])]);
  const ai = artIdx(d1, x0);
  const s3 = step("Was hat f bei x₀?", [text(`f′(${fmt(tl)}) = ${fmt(vl)}, f′(${fmt(tr)}) = ${fmt(vr)}.`), text(`Bei x₀ = ${fmt(x0)} hat f einen `, artGap(ART3, ai, { swapMsg: "Von + nach − heißt Hochpunkt, von − nach + heißt Tiefpunkt.", why: "Du hast die Art vertauscht." }), ".")],
    "Wechselt f′ das Vorzeichen? Von Plus nach Minus steigt der Graph und fällt dann.", `${ART3[ai]}.`,
    [wl("Vorzeichen", `Links ${vl > 0 ? "+" : "−"}, rechts ${vr > 0 ? "+" : "−"}.`), wl("Schluss", `${vl > 0 ? "Von + nach −" : "Von − nach +"}: ${ART3[ai]}.`)]);
  return { context: "vzw1", steps: [s1, s2, s3] };
}

function artRows(roots: number[], d1: Poly): Inline[][][] {
  return roots.map((x) => [[`x = ${fmt(x)}`], [artGap(ART3, artIdx(d1, x), { swapMsg: "Von + nach − heißt Hochpunkt, von − nach + heißt Tiefpunkt.", why: "Du hast die Art vertauscht.", nullMsg: artIdx(d1, x) === 2 ? "Wechselt f′ hier wirklich das Vorzeichen? Prüfe die beiden Nachbarbereiche." : "Hier wechselt f′ das Vorzeichen: Es liegt ein Extrempunkt vor." })]]);
}

function vzwL2(rng: Rng) {
  const k = famK(rng, { maxExt: 30 });
  const f = k.f, d1 = derive(f), roots = [k.p, k.q];
  const rowLabel = "f′(x)";
  const s1 = deriveStep(f, 1, [text(`Gegeben: ${M(fxTex("f", f))}. Mögliche Extremstellen: x₁ = ${fmt(k.p)}, x₂ = ${fmt(k.q)}.`)]);
  const vz = vzTable({ roots, rootCols: false, rows: [{ label: rowLabel, poly: d1, ask: true, msg: "Setze eine Zahl aus dem Bereich in f′ ein und achte auf das Vorzeichen." }] });
  const s2 = step("Bestimme das Vorzeichen von f′ in jedem Bereich.", [disp(`f'(x)=${polyTex(d1)}`), vz.content], "Setze für jeden Bereich eine Zahl in f′ ein.",
    "Vorzeichen: " + vz.signs[0].map((s) => (s > 0 ? "+" : s < 0 ? "−" : "0")).join(", ") + ".", vz.heads.map((h, j) => wl(h, `Testwert x = ${fmt(vz.tests[j])}: f′ ${vz.signs[0][j] > 0 ? "> 0" : vz.signs[0][j] < 0 ? "< 0" : "= 0"}.`)), [emptyVz(roots, [rowLabel], false)]);
  const vz2 = vzTable({ roots, rootCols: false, rows: [{ label: rowLabel, poly: d1, ask: false }] });
  const s3 = step("Bestimme die Art jeder Stelle.", [vz2.content, plainTable(["Stelle", "Art"], artRows(roots, d1))], "Von Plus nach Minus steigt der Graph und fällt dann.",
    roots.map((x) => `x = ${fmt(x)}: ${ART3[artIdx(d1, x)]}`).join("; ") + ".", roots.map((x) => wl(`x = ${fmt(x)}`, `Vorzeichenwechsel ${artIdx(d1, x) === 0 ? "+ → −" : artIdx(d1, x) === 1 ? "− → +" : "keiner"}: ${ART3[artIdx(d1, x)]}.`)));
  return { context: "vzw2", steps: [s1, s2, s3] };
}

function vzwL3(rng: Rng) {
  const [a, b] = retry(() => { const a = randInt(rng, -3, 3), b = randInt(rng, -3, 3); return a !== b ? [a, b] : null; });
  const k = pick(rng, [1, 1, 2, 0.5, -1]);
  const d1 = fromRoots([a, a, b], k);
  const roots = [a, b].sort((x, y) => x - y);
  const fac = `f'(x)=${factoredTex([a, a, b], k)}`;
  const lab = (r: number, pw: number) => (r === 0 ? (pw === 2 ? "x²" : "x") : `(x ${r > 0 ? "−" : "+"} ${fmt(Math.abs(r))})${pw === 2 ? "²" : ""}`);
  const rowsF = [{ label: lab(b, 1), poly: [-b, 1] as Poly, msg: "Setze eine Zahl aus dem Bereich ein: Ist der Faktor positiv oder negativ?" }, { label: lab(a, 2), poly: fromRoots([a, a]), msg: "Ein Quadrat ist nie negativ." }];
  const constRow = k !== 1 ? [{ label: fmt(k), poly: [k] as Poly, ask: false }] : [];
  const vz1 = vzTable({ roots, rootCols: false, rows: [...constRow, ...rowsF.map((r) => ({ ...r, ask: true }))] });
  const s1 = step("Bestimme das Vorzeichen jedes Faktors in jedem Bereich.", [disp(fac), vz1.content], "Setze für jeden Bereich eine Zahl in jeden Faktor ein. Ein Quadrat ist nie negativ.",
    [...constRow, ...rowsF].map((r, i) => `${r.label}: ${vz1.signs[i].map((s) => (s > 0 ? "+" : "−")).join(" ")}`).join("; ") + ".",
    vz1.heads.map((h, j) => wl(h, `Testwert x = ${fmt(vz1.tests[j])}: ${[...constRow, ...rowsF].map((r, i) => `${r.label} ${vz1.signs[i][j] > 0 ? "+" : "−"}`).join(", ")}.`)));
  const vz2 = vzTable({ roots, rootCols: false, rows: [...constRow, ...rowsF.map((r) => ({ ...r, ask: false })), { label: "f′(x)", poly: d1, ask: true, msg: "Minus mal Minus ergibt Plus. Zähle die Faktoren mit Minus." }] });
  const s2 = step("Bestimme das Vorzeichen von f′ in jedem Bereich.", [disp(fac), vz2.content], "Wie viele Faktoren sind in diesem Bereich negativ?",
    "f′: " + vz2.signs[vz2.signs.length - 1].map((s) => (s > 0 ? "+" : "−")).join(", ") + ".", vz2.heads.map((h, j) => wl(h, `Produkt ${vz2.signs[vz2.signs.length - 1][j] > 0 ? "positiv" : "negativ"}.`)));
  const s3 = step("Bestimme die Art jeder Stelle.", [disp(fac), text(`Vorzeichen von f′: ${vz2.signs[vz2.signs.length - 1].map((s) => (s > 0 ? "+" : "−")).join(", ")} (von links nach rechts).`), plainTable(["Stelle", "Art"], artRows(roots, d1))],
    "Wechselt f′ an der Stelle das Vorzeichen? Bei einem Quadratfaktor bleibt es gleich.", roots.map((x) => `x = ${fmt(x)}: ${ART3[artIdx(d1, x)]}`).join("; ") + ".",
    roots.map((x) => wl(`x = ${fmt(x)}`, artIdx(d1, x) === 2 ? "Vorzeichen bleibt gleich: Sattelpunkt, kein Extrempunkt." : `Vorzeichenwechsel ${artIdx(d1, x) === 0 ? "+ → −" : "− → +"}: ${ART3[artIdx(d1, x)]}.`)));
  return { context: "vzw3", steps: [s1, s2, s3] };
}

nachweisBlocks.push(blk("extrem-vzw-kriterium", (level, rng) => (level === 1 ? vzwL1(rng) : level === 2 ? vzwL2(rng) : vzwL3(rng))));

// ===========================================================================
// 12. extrem-f2-kriterium

const F2SENT = ["einen Hochpunkt", "einen Tiefpunkt", "keine Aussage"];
function f2SentGap(v: number): SelectGap {
  const g = f2Gap(v);
  return { ...g, options: F2SENT };
}

function f2L1(rng: Rng) {
  const k = famK(rng, { maxExt: 30 });
  const x0 = coin(rng) ? k.p : k.q;
  const f = k.f, d1 = derive(f), d2 = derive(f, 2);
  const given = [text(`Gegeben: ${M(fxTex("f", f))}. Es gilt f′(${fmt(x0)}) = 0.`)];
  const s1 = deriveStep(f, 2, given, { hint: "Leite zweimal ab. Du brauchst f″." });
  const v = at(d2, x0);
  const s2 = step(`Berechne f″(${fmt(x0)}).`, [disp(`f''(x)=${polyTex(d2)}`), text(`f″(${fmt(x0)}) = `, nn(v, valMist(d2, x0, [{ poly: d1, name: "f′" }, { poly: f, name: "f" }])))],
    "Setze die Stelle in f″ ein.", `f″(${fmt(x0)}) = ${fmt(v)}.`, [wl("Einsetzen", `f″(${fmt(x0)}) = ${fmt(v)}.`)]);
  const s3 = step("Was folgt für f?", [text(`f′(${fmt(x0)}) = 0 und f″(${fmt(x0)}) = ${fmt(v)}.`), text(`Bei x = ${fmt(x0)} hat f `, f2SentGap(v), ".")],
    "Was sagt ein positives bzw. negatives f″ über die Krümmung?", `${F2SENT[v < 0 ? 0 : 1]}.`, [wl("Kriterium", `f″(${fmt(x0)}) ${v < 0 ? "< 0: Rechtskurve, also Hochpunkt" : "> 0: Linkskurve, also Tiefpunkt"}.`)]);
  return { context: "f2-1", steps: [s1, s2, s3] };
}

function f2L2(rng: Rng) {
  const k = famK(rng, { maxExt: 30 });
  const f = k.f, d1 = derive(f), d2 = derive(f, 2), xs = [k.p, k.q];
  const s1 = deriveStep(f, 2, [text(`Gegeben: ${M(fxTex("f", f))}. Es gilt f′(${fmt(k.p)}) = 0 und f′(${fmt(k.q)}) = 0.`)], { hint: "Leite zweimal ab." });
  const vs = xs.map((x) => at(d2, x));
  const s2 = step("Berechne f″ an beiden Stellen.", [disp(`f''(x)=${polyTex(d2)}`), text(`f″(${fmt(xs[0])}) = `, nn(vs[0], valMist(d2, xs[0], [{ poly: d1, name: "f′" }, { poly: f, name: "f" }])), `   f″(${fmt(xs[1])}) = `, nn(vs[1], valMist(d2, xs[1], [{ poly: d1, name: "f′" }, { poly: f, name: "f" }])))],
    "Setze beide Stellen nacheinander in f″ ein.", `f″(${fmt(xs[0])}) = ${fmt(vs[0])}, f″(${fmt(xs[1])}) = ${fmt(vs[1])}.`, f2Worked(d2, xs));
  const s3 = step("Bestimme die Art jeder Stelle.", [text(`f″(${fmt(xs[0])}) = ${fmt(vs[0])}, f″(${fmt(xs[1])}) = ${fmt(vs[1])}.`), plainTable(["Stelle", "Art"], xs.map((x, i) => [[`x = ${fmt(x)}`], [f2Gap(vs[i])]]))],
    "Was sagt das Vorzeichen von f″ über die Krümmung?", xs.map((x, i) => `x = ${fmt(x)}: ${f2Word(vs[i])}`).join("; ") + ".", f2Worked(d2, xs));
  return { context: "f2-2", steps: [s1, s2, s3] };
}

function f2L3(rng: Rng) {
  const useX4 = coin(rng, 0.25);
  let f: Poly, xs: number[], dText: string;
  if (useX4) {
    const a = pick(rng, [1, -1, 2, -2]), c = randInt(rng, -4, 4);
    f = trim([c, 0, 0, 0, a]); xs = [0]; dText = "";
  } else { const s = famS4(rng); f = s.f; xs = [0, s.s].sort((x, y) => x - y); dText = ""; }
  const d1 = derive(f), d2 = derive(f, 2);
  void dText;
  const sNum = xs.find((x) => x !== 0);
  const given = [text(`Gegeben: ${M(fxTex("f", f))}. Mögliche Extremstellen: ${xs.map((x) => `x = ${fmt(x)}`).join(" und ")}.`)];
  const s1 = deriveStep(f, 2, given, { hint: "Leite zweimal ab." });
  const vs = xs.map((x) => at(d2, x));
  const gapsV: Inline[] = [];
  xs.forEach((x, i) => { gapsV.push(i === 0 ? `f″(${fmt(x)}) = ` : `   f″(${fmt(x)}) = `, nn(vs[i], valMist(d2, x, [{ poly: d1, name: "f′" }, { poly: f, name: "f" }]))); });
  const s2 = step("Berechne f″ an den Stellen.", [disp(`f''(x)=${polyTex(d2)}`), { t: "text", parts: gapsV }], "Setze jede Stelle in f″ ein.", xs.map((x, i) => `f″(${fmt(x)}) = ${fmt(vs[i])}`).join(", ") + ".", f2Worked(d2, xs));
  const s3 = step("Was sagt das f″-Kriterium an jeder Stelle?", [text(xs.map((x, i) => `f″(${fmt(x)}) = ${fmt(vs[i])}`).join(", ") + "."), plainTable(["Stelle", "Art"], xs.map((x, i) => [[`x = ${fmt(x)}`], [f2Gap(vs[i])]]))],
    "Bei f″ = 0 liefert das Kriterium keine Aussage.", xs.map((x, i) => `x = ${fmt(x)}: ${f2Word(vs[i])}`).join("; ") + ".", f2Worked(d2, xs));
  const x0 = 0;
  const stepW = Math.abs(sNum ?? 3) >= 2 ? 1 : 0.5;
  const tl = x0 - stepW, tr = x0 + stepW;
  const vl = at(d1, tl), vr = at(d1, tr);
  const ai = artIdx(d1, x0);
  const s4 = step("Entscheide an der Stelle ohne Aussage mit dem Vorzeichenwechsel von f′.", [text(`Bei x = ${fmt(x0)} ist f″ = 0.`), text(`f′(${fmt(tl)}) = `, nn(vl, valMist(d1, tl, [{ poly: d2, name: "f″" }])), `   f′(${fmt(tr)}) = `, nn(vr, valMist(d1, tr, [{ poly: d2, name: "f″" }])), `   Dort hat f einen `, artGap(ART3, ai, { swapMsg: "Von + nach − heißt Hochpunkt, von − nach + heißt Tiefpunkt.", why: "Du hast die Art vertauscht.", nullMsg: ai === 2 ? "Bleibt das Vorzeichen von f′ auf beiden Seiten gleich? Dann liegt kein Extrempunkt vor." : "f′ wechselt hier das Vorzeichen: Es liegt ein Extrempunkt vor." }), ".")],
    "Setze eine Zahl links und eine rechts von der Stelle in f′ ein. Wechselt das Vorzeichen?", `f′(${fmt(tl)}) = ${fmt(vl)}, f′(${fmt(tr)}) = ${fmt(vr)}: ${ART3[ai]}.`,
    [wl("Testwerte", `f′(${fmt(tl)}) = ${fmt(vl)}, f′(${fmt(tr)}) = ${fmt(vr)}.`), wl("Schluss", ai === 2 ? "Kein Vorzeichenwechsel: Sattelpunkt (kein Extrempunkt)." : `Vorzeichenwechsel ${ai === 0 ? "+ → −" : "− → +"}: ${ART3[ai]}.`)]);
  return { context: useX4 ? "f2-x4" : "f2-s4", steps: [s1, s2, s3, s4] };
}

nachweisBlocks.push(blk("extrem-f2-kriterium", (level, rng) => (level === 1 ? f2L1(rng) : level === 2 ? f2L2(rng) : f2L3(rng))));

// ===========================================================================
// 13. extrem-nachweis-kubisch

function ptSolset(pts: Pt[], mistakes: { value: Pt; message: string; why?: string; next?: string; code?: string }[] = []) {
  return lmPairs(pts, { lead: "", mistakes });
}

function kubischKette(rng: Rng, level: 1 | 2 | 3) {
  const frac = level > 1 && coin(rng, 0.12);
  const fam = frac ? famK(rng, { ks: [1, -1], maxDen: 3, maxExt: 25, intExt: true, dLo: -4, dHi: 4 }) : famK(rng, { ks: level === 1 ? [3, -3] : level === 2 ? [6, -6] : [3, -3, 6, -6], maxExt: 25 });
  const f = fam.f, d1 = derive(f), d2 = derive(f, 2), xs = [fam.p, fam.q];
  const ext = extrema(f);
  const fvals = xs.map((x) => at(f, x));
  const fText = M(fxTex("f", f));
  const cand = `x₁ = ${fmt(xs[0])}, x₂ = ${fmt(xs[1])}`;
  const steps: Step[] = [];
  const f2Table = (withY: boolean) => artTable(f, xs, { withY, f2: d2 });
  const satzStep = () => step("Formuliere das Ergebnis.", [text("Wähle den richtigen Antwortsatz."), antwortSatz(rng, ext)],
    "Ein Punkt hat zwei Koordinaten: zuerst x, dann y. Hochpunkt und Tiefpunkt nicht vertauschen.",
    `f hat ${ext.map((e) => `den ${e.kind === "H" ? "Hochpunkt" : "Tiefpunkt"} ${ptTxt(e.kind, e.x, e.y)}`).join(" und ")}.`,
    ext.map((e) => wl(e.kind === "H" ? "Hochpunkt" : "Tiefpunkt", `${ptTxt(e.kind, e.x, e.y)}: Stelle ${fmt(e.x)}, y-Wert ${fmt(e.y)}.`)));
  const yStep = () => step("Berechne die y-Werte.", [text(`${fText}; Extremstellen ${cand}.`), text(`f(${fmt(xs[0])}) = `, nn(fvals[0], [mis(at(d1, xs[0]), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs"), ...valMist(f, xs[0])]), `   f(${fmt(xs[1])}) = `, nn(fvals[1], [mis(at(d1, xs[1]), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs"), ...valMist(f, xs[1])]))],
    "Setze die Stelle in f ein, nicht in f′.", `f(${fmt(xs[0])}) = ${fmt(fvals[0])}, f(${fmt(xs[1])}) = ${fmt(fvals[1])}.`,
    xs.map((x, i) => wl(`x = ${fmt(x)}`, `f(${fmt(x)}) = ${fmt(fvals[i])}.`)));
  if (level === 1) {
    const g: Content[] = [text(`Gegeben: ${fText}, f′(x) = ${polyText(d1)}. Mögliche Extremstellen: ${cand}.`)];
    steps.push(deriveStep(f, 2, g, { hint: "Leite f′ noch einmal ab." }));
    steps.push(step("Bestimme die Art jeder Stelle mit f″.", [disp(`f''(x)=${polyTex(d2)}`), f2Table(false)], "Was verrät dir das Vorzeichen von f″ über die Krümmung an dieser Stelle?", xs.map((x) => `x = ${fmt(x)}: ${f2Word(at(d2, x))}`).join("; ") + ".", f2Worked(d2, xs)));
    steps.push(yStep());
    steps.push(satzStep());
  } else if (level === 2) {
    steps.push(deriveStep(f, 1, [text(`Untersuche ${fText} auf Extrempunkte.`)], { hint: "Leite jeden Summanden einzeln ab." }));
    steps.push(step("Löse f′(x) = 0.", [disp(`f'(x)=${polyTex(d1)}`), lm(xs, { lead: "x =", mistakes: rootMist(f, xs) })], d1[2] !== 0 ? "Ein Produkt ist 0, wenn ein Faktor 0 ist: Zerlege f′(x) in Linearfaktoren (x − x₁)(x − x₂)." : "Löse die Gleichung nach x.", `x = ${xs.map(fmt).join(", ")}.`,
      [wl("Gleichung", "f′ gleich null setzen.", `${polyTex(d1)}=0`), wl("Lösen", `x = ${xs.map(fmt).join(" und ")}.`)]));
    steps.push(deriveStep(f, 2, [disp(`f'(x)=${polyTex(d1)}`)], { hint: "Leite f′ noch einmal ab." }));
    steps.push(step("Bestimme die Art jeder Stelle mit f″.", [disp(`f''(x)=${polyTex(d2)}`), text(`Mögliche Extremstellen: ${cand}.`), f2Table(false)], "Was verrät dir das Vorzeichen von f″ über die Krümmung an dieser Stelle?", xs.map((x) => `x = ${fmt(x)}: ${f2Word(at(d2, x))}`).join("; ") + ".", f2Worked(d2, xs)));
    steps.push(yStep());
    steps.push(satzStep());
  } else {
    const t1 = step("Bilde f′ und f″.", [text(`Untersuche ${fText} auf Extrempunkte.`), text("f′(x) = ", tf(pin(d1), { mistakes: derivMistakes(f, 1), fraction: true }), "   f″(x) = ", tf(pin(d2), { mistakes: derivMistakes(f, 2), fraction: true }))],
      "Leite f ab und das Ergebnis noch einmal.", `f′(x) = ${polyText(d1)}, f″(x) = ${polyText(d2)}.`, [wl("Ableiten", "Zweimal ableiten.", `f'(x)=${polyTex(d1)}\\qquad f''(x)=${polyTex(d2)}`)]);
    steps.push(t1);
    steps.push(step("Bestimme die möglichen Extremstellen.", [disp(`f'(x)=${polyTex(d1)}`), lm(xs, { lead: "x =", mistakes: rootMist(f, xs) })], "Wo ist die Tangente waagerecht?", `x = ${xs.map(fmt).join(", ")}.`, [wl("Gleichung", "f′(x) = 0.", `${polyTex(d1)}=0`), wl("Lösen", `x = ${xs.map(fmt).join(" und ")}.`)]));
    steps.push(step("Untersuche jede Stelle.", [disp(`f''(x)=${polyTex(d2)}`), text(`Mögliche Extremstellen: ${cand}.`), f2Table(true)], "Was verrät dir das Vorzeichen von f″? Und mit welcher Funktion berechnest du den y-Wert?", xs.map((x) => `x = ${fmt(x)}: f″ = ${fmt(at(d2, x))}, ${f2Word(at(d2, x))}, y = ${fmt(at(f, x))}`).join("; ") + ".", xs.map((x) => wl(`x = ${fmt(x)}`, `f″(${fmt(x)}) = ${fmt(at(d2, x))}: ${f2Word(at(d2, x))}; f(${fmt(x)}) = ${fmt(at(f, x))}.`))));
    steps.push(satzStep());
  }
  return { context: "kubisch" + level, steps };
}

nachweisBlocks.push(blk("extrem-nachweis-kubisch", (level, rng) => kubischKette(rng, level)));

// ===========================================================================
// 14. extrem-nachweis-grad4

function ptMist(ext: Stelle[]) {
  return ext.flatMap((e) => (e.x !== e.y ? [{ value: [e.y, e.x] as Pt, message: "Zuerst kommt die x-Koordinate.", why: "Du hast x und y vertauscht.", next: "Schreibe (x | y).", code: "k11.xy-vertauscht" }] : []));
}

function grad4L1(rng: Rng) {
  const b = famB(rng, { maxDepth: 20 });
  const f = b.f, d1 = derive(f), d2 = derive(f, 2), xs = [-b.m, 0, b.m];
  const ext = extrema(f);
  const fText = M(fxTex("f", f));
  const s1 = step("Löse f′(x) = 0.", [text(`Gegeben: ${fText}, ${M(`f'(x)=${polyTex(d1)}`)}.`), lm(xs, { lead: "x =", mistakes: rootMist(f, xs) })], "Klammere x aus und löse die Gleichung in der Klammer.", `x = ${xs.map(fmt).join(", ")}.`,
    [wl("Ausklammern", "x ausklammern.", `${polyTex(d1)}=0`), wl("Lösen", `Die Lösungen sind x = ${xs.map(fmt).join(", ")}.`)]);
  const s2 = deriveStep(f, 2, [disp(`f'(x)=${polyTex(d1)}`), text(`Mögliche Extremstellen: x = ${xs.map(fmt).join(", ")}.`)], { hint: "Leite f′ noch einmal ab." });
  const s3 = step("Bestimme die Art jeder Stelle mit f″.", [disp(`f''(x)=${polyTex(d2)}`), artTable(f, xs, { f2: d2 })], "Was verrät dir das Vorzeichen von f″ über die Krümmung an dieser Stelle?", xs.map((x) => `x = ${fmt(x)}: ${f2Word(at(d2, x))}`).join("; ") + ".", f2Worked(d2, xs));
  const s4 = step("Gib die Extrempunkte an.", [text(`${fText}; Arten: ${xs.map((x) => `x = ${fmt(x)}: ${f2Word(at(d2, x))}`).join(", ")}.`), ptSolset(ext.map((e) => [e.x, e.y] as Pt), ptMist(ext))],
    "Den y-Wert berechnest du mit f.", ext.map((e) => ptTxt(e.kind, e.x, e.y)).join(", ") + ".", ext.map((e) => wl(ptTxt(e.kind, e.x, e.y), `f(${fmt(e.x)}) = ${fmt(e.y)}.`)));
  return { context: "b", steps: [s1, s2, s3, s4] };
}

function grad4L2(rng: Rng) {
  const x4 = coin(rng, 0.35);
  let f: Poly, sv = 0;
  if (x4) { const a = pick(rng, [1, -1, 2, -2]), c = randInt(rng, -4, 4); f = trim([c, 0, 0, 0, a]); }
  else { const s = famS4(rng); f = s.f; sv = s.s; }
  const d1 = derive(f), d2 = derive(f, 2), xs = x4 ? [0] : [0, sv].sort((x, y) => x - y);
  const ext = extrema(f);
  const fText = M(fxTex("f", f));
  const s1 = deriveStep(f, 1, [text(`Untersuche ${fText} auf Extrempunkte.`)]);
  const s2 = step("Löse f′(x) = 0.", [disp(`f'(x)=${polyTex(d1)}`), lm(xs, { lead: "x =", mistakes: rootMist(f, xs) })], x4 ? "Wie wird ein Produkt null? Welchen gemeinsamen Faktor enthalten alle Summanden?" : "Wie wird ein Produkt null? Welchen gemeinsamen Faktor kann man ausklammern?", `x = ${xs.map(fmt).join(", ")}.`,
    [wl("Ausklammern", "Den gemeinsamen Faktor ausklammern.", `${polyTex(d1)}=0`), wl("Lösen", `x = ${xs.map(fmt).join(" und ")}.`)]);
  const s3 = step("Bestimme die Art jeder Stelle mit f″.", [deriveLine(d2), text(`Mögliche Extremstellen: x = ${xs.map(fmt).join(", ")}.`), artTable(f, xs, { f2: d2 })], "Setze jede Stelle in f″ ein. Bei f″ = 0 sagt das Kriterium nichts.", xs.map((x) => `x = ${fmt(x)}: ${f2Word(at(d2, x))}`).join("; ") + ".", f2Worked(d2, xs));
  const tl = -(Math.abs(sv) >= 2 || x4 ? 1 : 0.5), tr = -tl;
  const vl = at(d1, tl), vr = at(d1, tr);
  const ai = artIdx(d1, 0);
  const s4 = step("Entscheide bei x = 0 mit dem Vorzeichenwechsel von f′.", [disp(`f'(x)=${polyTex(d1)}`), text("Bei x = 0 ist f″ = 0."), text(`f′(${fmt(tl)}) = `, nn(vl, valMist(d1, tl, [{ poly: d2, name: "f″" }])), `   f′(${fmt(tr)}) = `, nn(vr, valMist(d1, tr, [{ poly: d2, name: "f″" }])), "   Also liegt bei x = 0 ein ", artGap(ART3, ai, { swapMsg: "Von + nach − heißt Hochpunkt, von − nach + heißt Tiefpunkt.", why: "Du hast die Art vertauscht.", nullMsg: ai === 2 ? "Wechselt f′ das Vorzeichen? Hier bleibt es gleich: Es ist kein Extrempunkt." : "f′ wechselt hier das Vorzeichen: Es liegt ein Extrempunkt vor." }), ".")],
    "Setze eine Zahl links und eine rechts von 0 in f′ ein. Wechselt das Vorzeichen?", `f′(${fmt(tl)}) = ${fmt(vl)}, f′(${fmt(tr)}) = ${fmt(vr)}: ${ART3[ai]}.`,
    [wl("Testwerte", `f′(${fmt(tl)}) = ${fmt(vl)}, f′(${fmt(tr)}) = ${fmt(vr)}.`), wl("Schluss", ai === 2 ? "Kein Vorzeichenwechsel: Sattelpunkt." : `Vorzeichenwechsel ${ai === 0 ? "+ → −" : "− → +"}: ${ART3[ai]}.`)]);
  const sat = analyse(f).crit.find((c) => c.kind === "S");
  const s5 = step(x4 ? "Gib den Extrempunkt an." : "Gib den Extrempunkt an.", [text(`${fText}; ${x4 ? `bei x = 0: ${ART3[ai]}` : `bei x = ${fmt(sv)}: ${f2Word(at(d2, sv))}; bei x = 0: Sattelpunkt`}.`), ptSolset(ext.map((e) => [e.x, e.y] as Pt), [...ptMist(ext), ...(sat ? [{ value: [sat.x, sat.y] as Pt, message: "Bei x = 0 liegt nur ein Sattelpunkt, kein Extrempunkt.", why: "Der Sattelpunkt ist kein Hoch- oder Tiefpunkt.", next: "Gib nur die Punkte an, die Hoch- oder Tiefpunkte sind.", code: "k11.sattel-als-extrem" }] : [])])],
    "Den y-Wert berechnest du mit f.", ext.map((e) => ptTxt(e.kind, e.x, e.y)).join(", ") + ".", ext.map((e) => wl(ptTxt(e.kind, e.x, e.y), `f(${fmt(e.x)}) = ${fmt(e.y)}.`)));
  return { context: x4 ? "x4" : "s4", steps: [s1, s2, s3, s4, s5] };
}
const deriveLine = (d2: Poly): Content => disp(`f''(x)=${polyTex(d2)}`);

const WARUM = ["f′(x) = 0 hat nur die Lösung x = ", "f″(x) ist nie null.", "Der Graph ist achsensymmetrisch.", "Der Grad 4 erlaubt höchstens einen Extrempunkt."];
function grad4L3(rng: Rng) {
  const e = famE4(rng);
  const f = e.f, d1 = derive(f), d2 = derive(f, 2);
  const x0 = -e.m;
  const ext = extrema(f);
  const fText = M(fxTex("f", f));
  const s1 = deriveStep(f, 1, [text(`Untersuche ${fText} auf Extrempunkte.`)]);
  const s2 = step("Bestimme die möglichen Extremstellen.", [disp(`f'(x)=${polyTex(d1)}`), lm([x0], { lead: "x =", mistakes: [{ value: -x0, message: `Prüfe das Vorzeichen: (${fmt(x0)})³ = ${fmt(x0 ** 3)}, aber (${fmt(-x0)})³ = ${fmt((-x0) ** 3)}.`, why: "Du hast das Vorzeichen der dritten Wurzel vertauscht.", next: "Setze die Lösung in f′ ein: Kommt 0 heraus?", code: "k11.nullfaktor" }] })], "Stelle f′(x) = 0 nach x³ um. Welche Zahl hoch 3 ergibt genau das?", `x = ${fmt(x0)}.`,
    [wl("Umformen", "f′(x) = 0 nach x³ auflösen.", `${polyTex(d1)}=0`), wl("Dritte Wurzel", `x³ = ${fmt(-(e.m ** 3))} hat die Lösung x = ${fmt(x0)}.`)]);
  const s3 = step("Untersuche die Stelle.", [disp(`f''(x)=${polyTex(d2)}`), text(`Mögliche Extremstelle: x = ${fmt(x0)}.`), artTable(f, [x0], { withY: true, f2: d2 })], "Setze die Stelle in f″ ein, dann in f.", `f″(${fmt(x0)}) = ${fmt(at(d2, x0))}: ${f2Word(at(d2, x0))}; y = ${fmt(at(f, x0))}.`, [...f2Worked(d2, [x0]), wl("y-Wert", `f(${fmt(x0)}) = ${fmt(at(f, x0))}.`)]);
  const right = `${WARUM[0]}${fmt(x0)}.`;
  const c = choice(rng, right, [WARUM[1], WARUM[2], WARUM[3]], {
    [WARUM[1]]: `f″(x) = ${fmt(12 * e.a)}x² ist bei x = 0 null. Das sagt aber nichts über weitere Extrempunkte.`,
    [WARUM[2]]: "Das stimmt nicht: Der Graph hat keine Symmetrie, und Symmetrie allein erklärt die Extrempunkte nicht.",
    [WARUM[3]]: "Der Grad 4 erlaubt bis zu drei Extrempunkte. Entscheidend sind hier die Lösungen von f′(x) = 0.",
  });
  const s4 = step("Warum gibt es keinen weiteren Extrempunkt?", [text(`Der Graph von f hat genau den Extrempunkt ${ptTxt(ext[0].kind, ext[0].x, ext[0].y)}.`), c], "Wo können Extrempunkte höchstens liegen? Schau auf die Lösungen von f′(x) = 0.", `Weil ${right[0].toLowerCase()}${right.slice(1)}`,
    [wl("Notwendige Bedingung", "Extrempunkte liegen nur dort, wo f′(x) = 0 gilt."), wl("Schluss", `f′(x) = 0 hat nur die Lösung x = ${fmt(x0)}: Es gibt keinen weiteren Kandidaten.`)]);
  return { context: "e4", steps: [s1, s2, s3, s4] };
}

nachweisBlocks.push(blk("extrem-nachweis-grad4", (level, rng) => (level === 1 ? grad4L1(rng) : level === 2 ? grad4L2(rng) : grad4L3(rng))));

// ===========================================================================
// 15. extrem-aus-ableitungsgraphen

const EXTR3 = ["Hochpunkt", "Tiefpunkt", "keine Extremstelle"];

function ableitungGraphen(rng: Rng, level: 1 | 2 | 3) {
  let d1: Poly, d2: Poly;
  let roots: number[], kinds: number[]; // kinds: Index in EXTR3 je Wurzel
  if (level < 3) {
    const k = pick(rng, [0.5, -0.5, 1, -1, 0.25, -0.25]);
    const p = randInt(rng, -4, 2), q = p + randInt(rng, 2, 4);
    if (q > 4) return ableitungGraphen(rng, level);
    d1 = fromRoots([p, q], k); d2 = derive(d1);
    roots = [p, q]; kinds = [k > 0 ? 0 : 1, k > 0 ? 1 : 0];
  } else {
    const k = pick(rng, [0.25, -0.25, 0.5, -0.5]);
    const [a, b] = retry(() => { const a = randInt(rng, -4, 2), b = randInt(rng, -3, 3); return Math.abs(a - b) >= 2 ? [a, b] : null; });
    d1 = fromRoots([a, b, b], k); d2 = derive(d1);
    roots = [a, b].sort((x, y) => x - y);
    kinds = roots.map((r) => (r === b ? 2 : k > 0 ? 1 : 0));
    // f′ = k(x−a)(x−b)²: bei a einfacher Nullstelle: Vorzeichenwechsel von − nach + (k>0) ⇒ Tiefpunkt
    kinds = roots.map((r) => (r === b ? 2 : at(d1, a + 0.5) > 0 ? 1 : 0));
  }
  const [xLo, xHi] = [Math.min(-5, roots[0] - 1), Math.max(5, roots[roots.length - 1] + 1)];
  const win = gridWin([d1, ...(level === 2 ? [d2] : [])], xLo, xHi, { cap: 8 })!;
  const specs = [{ p: d1, label: "f′" }, ...(level === 2 ? [{ p: d2, label: "f″", dashed: true }] : [])];
  const g = graphCoord(specs, win);
  const vertexX = level < 3 ? (roots[0] + roots[1]) / 2 : null;
  const y0 = at(d1, 0);
  const s1Mist = [
    ...(vertexX !== null && !roots.includes(vertexX) ? [{ value: vertexX, message: "Das ist die Stelle, an der f′ selbst einen Extrempunkt hat. Gesucht sind die Nullstellen von f′.", why: "Du hast den Scheitel des gezeichneten Graphen genommen.", next: "Wo schneidet oder berührt der gezeichnete Graph die x-Achse?", code: "k11.f-statt-fs" }] : []),
    ...(!roots.includes(y0) && y0 !== 0 ? [{ value: y0, message: "Das ist der Schnittpunkt mit der y-Achse, nicht eine Nullstelle von f′.", why: "Du hast die Höhe bei x = 0 abgelesen.", next: "Suche die Punkte auf der x-Achse.", code: "k11.ablesen" }] : []),
  ];
  const s1 = step("Lies die Nullstellen von f′ am Graphen ab.", [g, { ...lm(roots, { lead: "x =", mistakes: s1Mist }) }], "Wo schneidet oder berührt der gezeichnete Graph die x-Achse? Der Graph zeigt f′, nicht f.",
    `x = ${roots.map(fmt).join(", ")}.`, [wl("Ablesen", `Der Graph von f′ trifft die x-Achse bei x = ${roots.map(fmt).join(" und ")}.`)]);
  const artRowsG: Inline[][][] = roots.map((r, i) => {
    const swap = level === 2 ? "Schau auf das Vorzeichen von f″ an dieser Stelle: f″ < 0 heißt Hochpunkt, f″ > 0 Tiefpunkt." : "Wechselt f′ von Plus nach Minus, ist es ein Hochpunkt; von Minus nach Plus ein Tiefpunkt.";
    return [[`x = ${fmt(r)}`], [{ gap: "select" as const, options: EXTR3, answer: kinds[i], mistakes: [0, 1, 2].filter((o) => o !== kinds[i]).map((o) => ({ option: o, message: kinds[i] === 2 ? "Berührt der Graph von f′ die x-Achse nur, ohne sie zu überschreiten? Dann wechselt f′ das Vorzeichen nicht." : o === 2 ? "Hier schneidet f′ die x-Achse und wechselt das Vorzeichen: Es liegt ein Extrempunkt vor." : swap, tag: "Art", code: kinds[i] === 2 ? "k11.null-gleich-extrem" : "k11.art-vertauscht" })) }]];
  });
  const s2 = step(level === 2 ? "Bestimme mit dem Vorzeichen von f″ die Art jeder Stelle." : "Was hat f an diesen Stellen?", [g, text(`Nullstellen von f′: ${roots.map((r, i) => `x${SUB[i]} = ${fmt(r)}`).join(", ")}.`), plainTable(["Stelle", "Art"], artRowsG)],
    level === 2 ? "Liegt der gestrichelte Graph (f″) an der Stelle über oder unter der x-Achse?" : "Wechselt der Graph von f′ an der Stelle das Vorzeichen? Von oben nach unten heißt: f wechselt von Steigen zu Fallen.",
    roots.map((r, i) => `x = ${fmt(r)}: ${EXTR3[kinds[i]]}`).join("; ") + ".",
    roots.map((r, i) => wl(`x = ${fmt(r)}`, kinds[i] === 2 ? "f′ berührt die x-Achse, wechselt das Vorzeichen aber nicht: keine Extremstelle." : level === 2 ? `f″(${fmt(r)}) ${kinds[i] === 0 ? "< 0: Hochpunkt" : "> 0: Tiefpunkt"}.` : `f′ wechselt von ${kinds[i] === 0 ? "+ nach −: Hochpunkt" : "− nach +: Tiefpunkt"}.`)));
  return { context: "ableitungsgraph" + level, steps: [s1, s2] };
}

nachweisBlocks.push(blk("extrem-aus-ableitungsgraphen", (level, rng) => ableitungGraphen(rng, level)));


// ===========================================================================
// 16. extrem-fehler-finden

interface Variant {
  intro: string;
  good: string[];
  bad: string[];
  faultLine: number;
  prefix: Inline[];
  gap: Inline;
  suffix?: Inline[];
  explain: string;
  hint3: string;
  why: string;
}

function fehlerKette(rng: Rng, v: Variant, ctx: string) {
  const right = quota(rng, 1, 0.4)[0];
  const lines = right ? v.good : v.bad;
  const show: Content[] = [text(v.intro), ...lines.map((l, i) => text(`(${i + 1}) ${l}`))];
  const s1 = step("Ist die Rechnung richtig?", [...show, { t: "choice", options: ["Die Rechnung ist richtig.", "Die Rechnung enthält einen Fehler."], answer: [right ? 0 : 1],
    mistakes: [{ option: right ? 1 : 0, message: right ? "Diese Rechnung stimmt. Prüfe noch einmal jede Zeile." : "Rechne Zeile für Zeile nach. Die Fehler sitzen oft bei den Vorzeichen und beim y-Wert.", tag: right ? "Fehler gesucht, wo keiner ist" : "Fehler übersehen", code: right ? "k11.fehler-zu-streng" : "k11.fehler-uebersehen" }] }],
    "Rechne jede Zeile selbst nach: Folgt sie aus der vorigen?", right ? "Die Rechnung ist richtig." : `Die Rechnung enthält einen Fehler in Zeile ${v.faultLine + 1}.`,
    lines.map((l, i) => wl(`Zeile ${i + 1}`, right || i !== v.faultLine ? `${l} – stimmt.` : `${l} – hier steckt der Fehler.`)));
  const s2: Step = { ...step("In welcher Zeile steckt der Fehler?", [...show, { t: "choice", options: lines.map((l, i) => `(${i + 1}) ${l}`), answer: [v.faultLine],
    mistakes: lines.map((_, i) => i).filter((i) => i !== v.faultLine).map((i) => ({ option: i, message: i === 0 ? "Zeile 1 stimmt. Rechne die anderen Zeilen nach." : `Zeile ${i + 1} folgt richtig aus der vorigen. Rechne die anderen Zeilen nach.`, tag: "falsche Zeile", code: "k11.fehler-zeile" })) }],
    "Prüfe die Zeilen nacheinander: Die erste, die nicht mehr stimmt, enthält den Fehler.", `Zeile ${v.faultLine + 1}.`, [wl("Fehlerzeile", `In Zeile ${v.faultLine + 1}: ${v.explain}`)]), showIf: { step: 0, equals: [1] } };
  const s3: Step = { ...step("Korrigiere die fehlerhafte Zeile.", [...show, { t: "text", parts: [...v.prefix, v.gap, ...(v.suffix ?? [])] }], v.hint3, v.explain, [wl("Richtig", v.explain)]), showIf: { step: 0, equals: [1] } };
  return { context: ctx, steps: [s1, s2, s3] };
}

const aTxt = (p: Poly) => polyText(p);

function fehlerL1(rng: Rng) {
  const variant = pick(rng, ["y", "stelle", "x", "art", "f1"]);
  const a = pick(rng, [1, -1, 2, -2]);
  const x0 = retry(() => { const x = randInt(rng, -3, 3); return x !== 0 || variant !== "x" ? x : null; });
  const e = randInt(rng, -6, 6);
  const f = add(scale(fromRoots([x0, x0]), a), [e]);
  const d1 = derive(f);
  const K = a > 0 ? "T" : "H";
  const kw = a > 0 ? "Tiefpunkt" : "Hochpunkt";
  const l3 = `f″(x) = ${fmt(2 * a)} ${a > 0 ? "> 0 ⇒ Tiefpunkt" : "< 0 ⇒ Hochpunkt"}`;
  const good = [`f′(x) = ${aTxt(d1)}`, `${aTxt(d1)} = 0 ⇒ x = ${fmt(x0)}`, l3, `Der ${kw} ist ${K}(${fmt(x0)} | ${fmt(e)}).`];
  const intro = `Gegeben: f(x) = ${aTxt(f)}. Gesucht ist der Extrempunkt.`;
  if (variant === "f1") {
    const wrong = trim(f.slice(1));
    const bad = [`f′(x) = ${aTxt(wrong)}`, good[1], good[2], good[3]];
    return fehlerKette(rng, { intro, good, bad, faultLine: 0, prefix: ["Zeile 1 richtig: f′(x) = "], gap: tf(pin(d1), { mistakes: derivMistakes(f, 1), fraction: true }), explain: `Die Ableitung ist falsch: Der Faktor aus dem Exponenten fehlt (f′(x) = ${aTxt(wrong)} statt f′(x) = ${aTxt(d1)}). Richtig: f′(x) = ${aTxt(d1)}.`, hint3: "Leite f noch einmal ab: Der Exponent wird zum Faktor.", why: "" }, "q-f1");
  }
  if (variant === "art") {
    const wrongK = a > 0 ? "H" : "T", wrongW = a > 0 ? "Hochpunkt" : "Tiefpunkt";
    const bad = [good[0], good[1], `f″(x) = ${fmt(2 * a)} ${a > 0 ? "> 0" : "< 0"} ⇒ ${wrongW}`, `Der ${wrongW} ist ${wrongK}(${fmt(x0)} | ${fmt(e)}).`];
    return fehlerKette(rng, { intro, good, bad, faultLine: 2, prefix: [`Bei x = ${fmt(x0)} hat f einen `], gap: artGap(ART3, a > 0 ? 1 : 0, { swapMsg: "f″ > 0 heißt Linkskurve, also Tiefpunkt; f″ < 0 heißt Rechtskurve, also Hochpunkt.", why: "Du hast die Art vertauscht." }), suffix: ["."], explain: `Die Art ist falsch: f″(${fmt(x0)}) = ${fmt(2 * a)} ${a > 0 ? "> 0 (Linkskurve), also Tiefpunkt" : "< 0 (Rechtskurve), also Hochpunkt"}; in Zeile 3 steht ${wrongW}. Richtig: f″(${fmt(x0)}) = ${fmt(2 * a)} ${a > 0 ? "> 0" : "< 0"} ⇒ ${kw}.`, hint3: "Was sagt das Vorzeichen von f″ über die Krümmung?", why: "" }, "q-art");
  }
  if (variant === "x") {
    const xw = -x0;
    const bad = [good[0], `${aTxt(d1)} = 0 ⇒ x = ${fmt(xw)}`, l3, `Der ${kw} ist ${K}(${fmt(xw)} | ${fmt(at(f, xw))}).`];
    return fehlerKette(rng, { intro, good, bad, faultLine: 1, prefix: ["Zeile 2 richtig: x = "], gap: nn(x0, [mis(xw, `Aus ${aTxt(d1)} = 0 folgt x = ${fmt(x0)}, nicht x = ${fmt(xw)}: Prüfe das Vorzeichen.`, "Du hast das Vorzeichen der Lösung vertauscht.", "Setze die Lösung in f′ ein: Kommt 0 heraus?", 0, undefined, "k11.nullfaktor")]), explain: `Das Vorzeichen der Lösung ist falsch: Aus ${aTxt(d1)} = 0 folgt x = ${fmt(x0)}, nicht x = ${fmt(xw)}. Richtig: x = ${fmt(x0)}.`, hint3: "Löse die Gleichung in Zeile 2 noch einmal.", why: "" }, "q-x");
  }
  if (variant === "stelle") {
    const bad = [good[0], good[1], good[2], `Der ${kw} hat die Stelle x = ${fmt(x0)}. Damit ist der Extrempunkt angegeben.`];
    return fehlerKette(rng, { intro, good, bad, faultLine: 3, prefix: [`Zeile 4 richtig: ${K}(${fmt(x0)} | `], gap: nn(e, [mis(at(d1, x0), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs")]), suffix: [")"], explain: `In Zeile 4 fehlt die y-Koordinate: Ein Punkt hat zwei Koordinaten. Richtig: ${K}(${fmt(x0)} | ${fmt(e)}).`, hint3: "Berechne noch f(x₀).", why: "" }, "q-stelle");
  }
  const dy = pick(rng, [-2, -1, 1, 2]);
  const bad = [good[0], good[1], good[2], `Der ${kw} ist ${K}(${fmt(x0)} | ${fmt(e + dy)}).`];
  return fehlerKette(rng, { intro, good, bad, faultLine: 3, prefix: [`Zeile 4 richtig: ${K}(${fmt(x0)} | `], gap: nn(e, [mis(e + dy, "Rechne f(x₀) noch einmal nach und achte auf die Vorzeichen.", "Du hast den y-Wert falsch berechnet.", "Setze x₀ vorsichtig in f ein.", 0, undefined, "k11.y-falsch"), mis(at(d1, x0), "Den y-Wert berechnest du mit f, nicht mit f′.", "Du hast die Stelle in f′ eingesetzt.", "Setze in f ein.", 0, undefined, "k11.y-in-fs")]), suffix: [")"], explain: `Der y-Wert ist falsch: f(${fmt(x0)}) = ${fmt(e)}, nicht ${fmt(e + dy)}. Richtig: ${K}(${fmt(x0)} | ${fmt(e)}).`, hint3: "Berechne f(x₀) noch einmal.", why: "" }, "q-y");
}

function fehlerL2(rng: Rng) {
  const k = famK(rng, { ks: [3, -3], maxExt: 25 });
  const f = k.f, d1 = derive(f), d2 = derive(f, 2), xs = [k.p, k.q];
  const intro = `Gegeben: f(x) = ${aTxt(f)}. Gesucht sind die Extrempunkte.`;
  const artLine = (p: Poly) => {
    const w = (x: number) => (at(p, x) < 0 ? "Hochpunkt" : "Tiefpunkt");
    return `f″(${fmt(xs[0])}) = ${fmt(at(p, xs[0]))} ⇒ ${w(xs[0])}, f″(${fmt(xs[1])}) = ${fmt(at(p, xs[1]))} ⇒ ${w(xs[1])}`;
  };
  const good = [`f′(x) = ${aTxt(d1)}`, `f′(x) = 0 ⇒ x₁ = ${fmt(xs[0])}, x₂ = ${fmt(xs[1])}`, `f″(x) = ${aTxt(d2)}`, artLine(d2)];
  // bei x₂ = 0 ließe sich die Lösung nicht per Vorzeichen verfälschen (−0 = 0) – dann keine „wurzel“-Variante
  const variant = pick(rng, xs[1] === 0 ? ["f2", "art"] : ["f2", "art", "wurzel"]);
  if (variant === "f2") {
    const w2 = pick(rng, [trim(d1.slice(1)), trim(d1.map((c, i) => i * c))].filter((p) => p.length && JSON.stringify(p) !== JSON.stringify(d2)));
    const bad = [good[0], good[1], `f″(x) = ${aTxt(w2)}`, artLine(w2)];
    return fehlerKette(rng, { intro, good, bad, faultLine: 2, prefix: ["Zeile 3 richtig: f″(x) = "], gap: tf(pin(d2), { mistakes: [{ term: pin(w2), message: "Leite f′ noch einmal ab: Exponent als Faktor, Exponent um 1 kleiner.", tag: "Ableitungsregel", code: "k11.ableitung-potenz" }], fraction: true }), explain: `Die zweite Ableitung ist falsch: f″(x) = ${aTxt(w2)} statt f″(x) = ${aTxt(d2)} (f′ noch einmal ableiten). Richtig: f″(x) = ${aTxt(d2)}.`, hint3: "Leite f′(x) noch einmal ab.", why: "" }, "k-f2");
  }
  if (variant === "art") {
    const ai = at(d2, xs[0]) < 0 ? 0 : 1;
    const art1 = ai === 0 ? "Hochpunkt" : "Tiefpunkt", wrong1 = ai === 0 ? "Tiefpunkt" : "Hochpunkt";
    const bad = [good[0], good[1], good[2], `f″(${fmt(xs[0])}) = ${fmt(at(d2, xs[0]))} ⇒ ${wrong1}`];
    return fehlerKette(rng, { intro, good, bad, faultLine: 3, prefix: [`Zeile 4 richtig: f″(${fmt(xs[0])}) = ${fmt(at(d2, xs[0]))} ⇒ `], gap: artGap(ART3, ai, { swapMsg: "f″ < 0 heißt Rechtskurve, also Hochpunkt; f″ > 0 heißt Tiefpunkt.", why: "Du hast die Art vertauscht." }), suffix: ["."], explain: `Die Art ist falsch: f″(${fmt(xs[0])}) = ${fmt(at(d2, xs[0]))} ${ai === 0 ? "< 0 (Rechtskurve), also Hochpunkt" : "> 0 (Linkskurve), also Tiefpunkt"} – in Zeile 4 steht ${wrong1}. Richtig: f″(${fmt(xs[0])}) = ${fmt(at(d2, xs[0]))} ⇒ ${art1}; bei x = ${fmt(xs[1])} gehört die andere Art dazu.`, hint3: "Was sagt das Vorzeichen von f″ über die Krümmung?", why: "" }, "k-art");
  }
  const wq = -xs[1];
  const bad = [good[0], `f′(x) = 0 ⇒ x₁ = ${fmt(xs[0])}, x₂ = ${fmt(wq)}`, good[2], `f″(${fmt(xs[0])}) = ${fmt(at(d2, xs[0]))} ⇒ ${at(d2, xs[0]) < 0 ? "Hochpunkt" : "Tiefpunkt"}, f″(${fmt(wq)}) = ${fmt(at(d2, wq))} ⇒ ${at(d2, wq) < 0 ? "Hochpunkt" : "Tiefpunkt"}`];
  return fehlerKette(rng, { intro, good, bad, faultLine: 1, prefix: ["Zeile 2 richtig: x₂ = "], gap: nn(xs[1], [mis(wq, "Aus x − a = 0 folgt x = a: Prüfe das Vorzeichen.", "Du hast das Vorzeichen der Lösung vertauscht.", "Setze die Lösung in f′ ein: Kommt 0 heraus?", 0, undefined, "k11.nullfaktor")]), explain: `Das Vorzeichen der zweiten Lösung ist falsch: f′(x) = 0 liefert x₂ = ${fmt(xs[1])}, nicht x₂ = ${fmt(wq)}. Richtig: x₁ = ${fmt(xs[0])}, x₂ = ${fmt(xs[1])}.`, hint3: "Löse f′(x) = 0 noch einmal und prüfe die zweite Lösung.", why: "" }, "k-wurzel");
}

function fehlerL3(rng: Rng) {
  const variant = pick(rng, ["f2null", "rand", "sattel", "f2wert"]);
  if (variant === "f2null") {
    const a = pick(rng, [1, -1, 2, -2]), c = randInt(rng, -4, 4);
    const f = trim([c, 0, 0, 0, a]);
    const d1 = derive(f), d2 = derive(f, 2);
    const intro = `Gegeben: f(x) = ${aTxt(f)}. Untersuche x = 0.`;
    const good = [`f′(x) = ${aTxt(d1)}`, `f′(x) = 0 ⇒ x = 0`, `f″(x) = ${aTxt(d2)}, f″(0) = 0`, `f′ wechselt bei 0 das Vorzeichen (${a > 0 ? "− nach +" : "+ nach −"}) ⇒ ${a > 0 ? "Tiefpunkt" : "Hochpunkt"}.`];
    const bad = [good[0], good[1], good[2], "Da f″(0) = 0 ist, hat f bei x = 0 keine Extremstelle."];
    return fehlerKette(rng, { intro, good, bad, faultLine: 3, prefix: ["Bei x = 0 hat f einen "], gap: pickGap(ART3, a > 0 ? 1 : 0, "f″(0) = 0 sagt nichts. Prüfe den Vorzeichenwechsel von f′.", { tag: "f″ = 0 missdeutet", code: "k11.f2-null-kein-extrem" }), suffix: ["."], explain: `Der Schluss ist falsch: f″(0) = 0 sagt nichts, aber f′ wechselt bei 0 das Vorzeichen (${a > 0 ? "− nach +" : "+ nach −"}), also liegt ein ${a > 0 ? "Tiefpunkt" : "Hochpunkt"} vor. Richtig: Der Vorzeichenwechsel von f′ entscheidet.`, hint3: "Was entscheidet, wenn f″ an der Stelle null ist?", why: "" }, "f2null");
  }
  if (variant === "f2wert") {
    const a = pick(rng, [1, -1, 2, -2]), c = randInt(rng, -4, 4);
    const f = trim([c, 0, 0, 0, a]);
    const d1 = derive(f), d2 = derive(f, 2);
    const intro = `Gegeben: f(x) = ${aTxt(f)}. Untersuche x = 0.`;
    const good = [`f′(x) = ${aTxt(d1)}`, "f′(x) = 0 ⇒ x = 0", `f″(x) = ${aTxt(d2)}, also f″(0) = 0`, `f′ wechselt bei 0 das Vorzeichen (${a > 0 ? "− nach +" : "+ nach −"}) ⇒ ${a > 0 ? "Tiefpunkt" : "Hochpunkt"}.`];
    const bad = [good[0], good[1], `f″(x) = ${aTxt(d2)}, also f″(0) = ${fmt(12 * a)}`, `f″(0) ${a > 0 ? "> 0 ⇒ Tiefpunkt" : "< 0 ⇒ Hochpunkt"}.`];
    return fehlerKette(rng, { intro, good, bad, faultLine: 2, prefix: [`Zeile 3 richtig: f″(0) = `], gap: nn(0, [mis(12 * a, "Setze x = 0 in f″ ein: Jeder Summand mit x wird 0.", "Du hast den Faktor vor x² als Funktionswert genommen.", "Setze die Zahl 0 für x ein und rechne.", 0, undefined, "k11.einsetzen")]), explain: `Der Wert ist falsch berechnet: Setzt man x = 0 in f″ ein, ist f″(0) = 0, nicht ${fmt(12 * a)}; das Kriterium liefert an dieser Stelle keine Aussage. Richtig: f″(0) = 0.`, hint3: "Setze x = 0 in f″ ein.", why: "" }, "f2wert");
  }
  if (variant === "sattel") {
    const s = coin(rng) ? 1 : -1, c = randInt(rng, -4, 4), a = pick(rng, [1, 2]);
    const f = trim([c, 0, 0, s * a]);
    const d1 = derive(f), d2 = derive(f, 2);
    const intro = `Gegeben: f(x) = ${aTxt(f)}. Untersuche x = 0.`;
    const good = [`f′(x) = ${aTxt(d1)}`, "f′(x) = 0 ⇒ x = 0", `f″(x) = ${aTxt(d2)}, f″(0) = 0`, "f′ wechselt bei 0 das Vorzeichen nicht ⇒ Sattelpunkt, kein Extrempunkt."];
    const bad = [good[0], good[1], good[2], "Weil f′(0) = 0 ist, hat f bei x = 0 einen Tiefpunkt."];
    return fehlerKette(rng, { intro, good, bad, faultLine: 3, prefix: ["Bei x = 0 hat f einen "], gap: pickGap(ART3, 2, "f′(0) = 0 reicht nicht. Wechselt f′ das Vorzeichen? Hier bleibt es gleich.", { tag: "f′ = 0 reicht nicht", code: "k11.null-gleich-extrem" }), suffix: ["."], explain: `Der Schluss ist falsch: Aus f′(0) = 0 folgt kein Tiefpunkt – f′(x) = ${fmt(3 * s * a)}x² ist links und rechts von 0 ${s > 0 ? "positiv" : "negativ"}, das Vorzeichen wechselt nicht. Richtig: Sattelpunkt, kein Extrempunkt.`, hint3: "Reicht f′(x₀) = 0 für einen Extrempunkt?", why: "" }, "sattel");
  }
  // Randwerte
  const t = retry(() => {
    const k = famK(rng, { ks: [3, -3, 6, -6], maxExt: 40 });
    const a = randInt(rng, -4, -1), b = randInt(rng, 2, 5);
    if ([k.p, k.q].some((x) => x === a || x === b)) return null;
    const cand = [k.p, k.q].filter((x) => x > a && x < b);
    if (cand.length !== 1) return null;
    const vals = [a, cand[0], b].map((x) => at(k.f, x));
    if (vals.some((v) => Math.abs(v) > 100)) return null;
    const mx = Math.max(...vals);
    if (vals.filter((v) => v === mx).length !== 1 || vals[1] === mx) return null;
    return { k, a, b, xi: cand[0], vals, mx };
  });
  const { k, a, b, xi, vals, mx } = t;
  const d1 = derive(k.f);
  const intro = `Gegeben: f(x) = ${aTxt(k.f)} auf [${fmt(a)}; ${fmt(b)}]. Gesucht ist der größte Funktionswert.`;
  const good = [`f′(x) = ${aTxt(d1)}`, `f′(x) = 0 ⇒ x = ${fmt(xi)} liegt im Intervall`, `f(${fmt(a)}) = ${fmt(vals[0])}, f(${fmt(xi)}) = ${fmt(vals[1])}, f(${fmt(b)}) = ${fmt(vals[2])}`, `Der größte Funktionswert auf [${fmt(a)}; ${fmt(b)}] ist ${fmt(mx)}.`];
  const bad = [good[0], good[1], good[2], `Der größte Funktionswert auf [${fmt(a)}; ${fmt(b)}] ist ${fmt(vals[1])}.`];
  if (coin(rng)) {
    const dv = pick(rng, [-2, -1, 1, 2]) * (Math.abs(vals[1]) > 5 ? 2 : 1);
    const bad2 = [good[0], good[1], `f(${fmt(a)}) = ${fmt(vals[0])}, f(${fmt(xi)}) = ${fmt(vals[1] + dv)}, f(${fmt(b)}) = ${fmt(vals[2])}`, good[3]];
    return fehlerKette(rng, { intro, good, bad: bad2, faultLine: 2, prefix: [`Zeile 3 richtig: f(${fmt(a)}) = ${fmt(vals[0])}, f(${fmt(xi)}) = `], gap: nn(vals[1], [mis(vals[1] + dv, `Rechne f(${fmt(xi)}) noch einmal nach und achte auf die Vorzeichen.`, "Du hast den Funktionswert falsch berechnet.", "Setze die Stelle vorsichtig in f ein.", 0, undefined, "k11.y-falsch")]), suffix: [`, f(${fmt(b)}) = ${fmt(vals[2])}.`], explain: `Der Funktionswert ist falsch: f(${fmt(xi)}) = ${fmt(vals[1])}, nicht ${fmt(vals[1] + dv)}. Richtig: ${good[2]}.`, hint3: "Berechne f an der inneren Stelle noch einmal.", why: "" }, "rand-wert");
  }
  return fehlerKette(rng, { intro, good, bad, faultLine: 3, prefix: [`Der größte Funktionswert auf [${fmt(a)}; ${fmt(b)}] ist `], gap: nn(mx, [mis(vals[1], "Vergleiche auch die Werte an den Rändern.", "Du hast nur den inneren Extrempunkt betrachtet.", "Der größte Wert der Tabelle ist gesucht.", 0, undefined, "k11.rand-vergessen")]), suffix: ["."], explain: `Der Randvergleich fehlt: f(${fmt(a)}) = ${fmt(vals[0])}, f(${fmt(xi)}) = ${fmt(vals[1])}, f(${fmt(b)}) = ${fmt(vals[2])}. Richtig: Der größte Wert ist ${fmt(mx)}, nicht ${fmt(vals[1])}.`, hint3: "Vergleiche alle drei Funktionswerte in Zeile 3.", why: "" }, "rand");
}

nachweisBlocks.push(blk("extrem-fehler-finden", (level, rng) => (level === 1 ? fehlerL1(rng) : level === 2 ? fehlerL2(rng) : fehlerL3(rng))));
