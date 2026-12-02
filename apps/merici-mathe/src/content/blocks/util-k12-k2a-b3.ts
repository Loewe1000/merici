// Jahrgang 12/13 · Kapitel 2.3 Verkettung von beliebigen Funktionen [eA] (Agent A).
// Blöcke: verknuepf-bilden, verknuepf-zerlegen, verknuepf-graphisch.
// Funktionen als Fx (util-k12-k2): Anzeige, Term-Feld-Lösung und Werte kommen aus demselben Objekt.

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  absInp, coin, coord, fx, fxFn, fxFnOf, fxInp, fxTex, fxVal, M, mcq, mcqMulti, mk, mn, num, pick, pAdd, pMul, qInp, qTex, randInt, retry, rq, sameFn, sample, shuffle, step, t, tOf, tPolyOf, text, wl,
  type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { clampRows, KEY_E, KEY_P, KEY_R, mathLine, slotMath, tf } from "./util-k12-k2a";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";

const ALL: Level[] = [1, 2, 3];
const EX = "\\mathrm{e}";
const pr = (p: number[]) => fx(tPolyOf(1, p));
/** u(v(x)) für Polynome */
const compose = (u: number[], v: number[]): number[] => u.reduceRight<number[]>((acc, c) => pAdd(pMul(acc, v), [c]), [0]);
const lines = (...rows: [string, Fx][]): Content[] => rows.map(([n, f]) => mathLine(`${n}(x)=${fxTex(f)}`));

// ===========================================================================
// verknuepf-bilden

const U1 = [[0, 0, 1], [0, 0, 0, 1], [-1, 0, 1], [1, 1], [2, 0, 1], [0, 0, 2], [0, 0, 3], [3, 0, 1], [-4, 0, 1], [1, 2]];
const V1 = [[2, 1], [-1, 2], [-3, 1], [6, 3], [5, -1], [4, 1], [-2, 1], [3, 2], [-5, 1], [-3, 3]];

function bildenL1(rng: Rng): Draft {
  const { u, v } = retry(() => {
    const uu = pick(rng, U1), vv = pick(rng, V1);
    return { u: uu, v: vv };
  });
  const fu = pr(u), fv = pr(v);
  const prod = pr(pMul(u, v));
  const quo = fx(tOf("pow", 1, v, { n: -1, m: u }));
  const sum = pr(pAdd(u, v));
  const comp = pr(compose(u, v));
  const zero = rq(-v[0] / v[1]);
  const uI = fxInp(fu), vI = fxInp(fv);
  const intro = lines(["u", fu], ["v", fv]);
  const s1 = step("Bilde (u · v)(x).", [...intro, slotMath("(u\\cdot v)(x)=\\slot{0}", [tf(fxInp(prod), KEY_P, [{ term: fxInp(sum), message: "Hier wird multipliziert, nicht addiert.", why: "(u · v)(x) bedeutet u(x) · v(x).", tag: "addiert statt multipliziert", short: "Produkt, nicht Summe.", row: 0 }, { term: fxInp(comp), message: "Hier wird nichts eingesetzt: Die beiden Funktionen werden multipliziert.", why: "Das Einsetzen von v in u wäre u(v(x)).", tag: "verkettet statt multipliziert", short: "Produkt u(x) · v(x).", row: 0 }])])],
  `Multipliziere ${M(fxTex(fu))} mit ${M(fxTex(fv))}: Wie lautet der zusammengefasste Term?`, `(u · v)(x) = ${mn(fxInp(prod))}.`, [wl("Produkt", "u(x) mal v(x), dann ausmultiplizieren.", `(u\\cdot v)(x)=\\left(${fxTex(fu)}\\right)\\left(${fxTex(fv)}\\right)=${fxTex(prod)}`)]);
  const wrongNoParen = v.filter((c) => c !== 0).length > 1 ? `${uI}/${vI}` : "";
  s1.hintRetry = `Schreibe zuerst beide Terme nebeneinander: ${M(`(u\\cdot v)(x)=\\left(${fxTex(fu)}\\right)\\left(${fxTex(fv)}\\right)`)}.`;
  const s2 = step("Bilde (u / v)(x).", [...intro, slotMath("\\left(\\frac{u}{v}\\right)(x)=\\slot{0}", [tf(fxInp(quo), KEY_P, [{ term: `(${vI})/(${uI})`, message: "Zähler und Nenner sind vertauscht.", why: "u steht im Zähler, v im Nenner.", tag: "Kehrwert", short: "u im Zähler, v im Nenner.", row: 0 }, ...(wrongNoParen ? [{ term: wrongNoParen, message: "Der Nenner ist v(x) als Ganzes.", why: "Ohne Klammern wird nur der erste Teil von v(x) zum Nenner.", tag: "Klammer fehlt", short: "Der ganze Term v(x) steht im Nenner.", row: 0 }] : [])])])],
  `Teile ${M(fxTex(fu))} durch ${M(fxTex(fv))}: Welcher Term entsteht?`, `(u / v)(x) = ${mn(fxInp(quo))}.`, [wl("Quotient", "u(x) durch v(x).", `\\left(\\frac{u}{v}\\right)(x)=\\frac{${fxTex(fu)}}{${fxTex(fv)}}`)]);
  const s3 = step("Für welches x ist (u / v)(x) nicht definiert?", [...intro, { t: "text", parts: ["x = ", num(zero, { signed: true, decimal: true, width: 4, mistakes: [mk(-zero, "Prüfe das Vorzeichen.", `Der Nenner v(x) = ${vI.replace(/-/g, "−")} wird null.`, "bild.nullstelle-vorzeichen", { tag: "Vorzeichen", row: 0 })] })] }], `Für welches x wird ${M(fxTex(fv))} null?`, `x = ${t(zero)}.`, [wl("Nenner null", "Ein Bruch ist nicht definiert, wenn der Nenner 0 ist.", `v(x)=0\\ \\Rightarrow\\ ${fxTex(fv)}=0\\ \\Rightarrow\\ x=${qTex(zero)}`)]);
  s3.hintRetry = `Setze den Nenner null: ${M(`${fxTex(fv)}=0`)}.`;
  return clampRows({ context: "bilden1", steps: [s1, s2, s3] });
}

function bildenL2(rng: Rng): Draft {
  const equal = coin(rng, 0.3);
  let fu: Fx, fv: Fx, uv: Fx, vu: Fx;
  let uvLine: string, vuLine: string;
  if (equal) {
    const [p, q] = pick(rng, [[2, 3], [3, 2], [2, 4], [4, 2], [3, 4]] as [number, number][]);
    fu = pr(new Array(p).fill(0).concat([1]));
    fv = pr(new Array(q).fill(0).concat([1]));
    uv = pr(new Array(p * q).fill(0).concat([1]));
    vu = uv;
    uvLine = `\\left(x^{${q}}\\right)^{${p}}=x^{${p * q}}`;
    vuLine = `\\left(x^{${p}}\\right)^{${q}}=x^{${p * q}}`;
  } else {
    const r = retry(() => {
      const a = pick(rng, [1, 2, -1, 3]), b = pick(rng, [-3, -2, -1, 1, 2, 3]), n = pick(rng, [2, 3]);
      const c = pick(rng, [2, 3, -1, 0.5, 4]), d = pick(rng, [-3, -2, -1, 1, 2, 4]);
      const fu0 = fx(tOf("pow", 1, [b, a], { n }));
      const fv0 = pr([d, c]);
      const uv0 = fx(tOf("pow", 1, [a * d + b, a * c], { n }));
      const vu0 = fx(tOf("pow", c, [b, a], { n }), tPolyOf(1, [d]));
      return sameFn(fxFnOf(uv0), fxFnOf(vu0)) || a * d + b === 0 ? null : { fu0, fv0, uv0, vu0, a, b, n, c, d };
    });
    fu = r.fu0; fv = r.fv0; uv = r.uv0; vu = r.vu0;
    uvLine = "";
    vuLine = fxTex(vu);
  }
  const intro = lines(["u", fu], ["v", fv]);
  const keys = KEY_P;
  const uvSub = fxTex(fu).replace(/x/g, `\\left(${fxTex(fv)}\\right)`);
  const vuSub = fxTex(fv).replace(/x/g, `\\left(${fxTex(fu)}\\right)`);
  const s1 = step("Bilde u(v(x)).", [...intro, slotMath("u(v(x))=\\slot{0}", [tf(fxInp(uv), keys, [{ term: fxInp(vu), message: "Die Reihenfolge ist vertauscht.", why: "u(v(x)): Erst v, dann u – v(x) kommt in u hinein.", tag: "Reihenfolge vertauscht", short: "v(x) wird in u eingesetzt.", row: 0 }].filter(() => !equal))])],
  `In ${M(fxTex(fu))} ersetzt ${M(fxTex(fv))} das x: Wie lautet u(v(x))?`, `u(v(x)) = ${mn(fxInp(uv))}.`, [wl("Einsetzen", "v(x) ersetzt das x in u.", `u(v(x))=${equal ? uvLine : `u\\left(${fxTex(fv)}\\right)`}${equal ? "" : `=${fxTex(uv)}`}`)]);
  s1.hintRetry = `Setze für jedes x den ganzen Term ${M(fxTex(fv))} ein: ${M(`u(v(x))=${uvSub}`)}.`;
  const s2 = step("Bilde v(u(x)).", [...intro, slotMath("v(u(x))=\\slot{0}", [tf(fxInp(vu), keys, [{ term: fxInp(uv), message: "Die Reihenfolge ist vertauscht.", why: "v(u(x)): Erst u, dann v – u(x) kommt in v hinein.", tag: "Reihenfolge vertauscht", short: "u(x) wird in v eingesetzt.", row: 0 }].filter(() => !equal))])],
  `In ${M(fxTex(fv))} ersetzt ${M(fxTex(fu))} das x: Wie lautet v(u(x))?`, `v(u(x)) = ${mn(fxInp(vu))}.`, [wl("Einsetzen", "u(x) ersetzt das x in v.", `v(u(x))=${equal ? vuLine : `v\\left(${fxTex(fu)}\\right)=${fxTex(vu)}`}`)]);
  s2.hintRetry = `Setze für jedes x den ganzen Term ${M(fxTex(fu))} ein: ${M(`v(u(x))=${vuSub}`)}.`;
  const O = ["Die Terme sind gleich.", "Die Terme sind anders."];
  const s3 = step("Sind die beiden Verkettungen gleich?", [mathLine(`\\begin{aligned}u(v(x))&=${fxTex(uv)}\\\\ v(u(x))&=${fxTex(vu)}\\end{aligned}`), mcq(rng, equal ? O[0] : O[1], [equal ? O[1] : O[0]].map((x): Opt => ({ text: x, message: "Vergleiche die beiden Terme noch einmal.", why: "Verkettungen sind im Allgemeinen nicht vertauschbar – nur in Sonderfällen wie xᵖ und xᵠ.", tag: "Vergleich falsch", short: "Terme vergleichen.", row: 0 })), 2)], `Vergleiche die Ergebnisse aus Schritt 1 und 2 Glied für Glied: Stimmen alle Glieder überein?`, equal ? "Beide ergeben denselben Term." : "Die Terme sind verschieden.", [wl("Vergleich", equal ? "Beide Terme sind gleich." : "Die Terme unterscheiden sich; die Reihenfolge der Verkettung ist wichtig.")]);
  return clampRows({ context: `bilden2 ${equal}`, steps: [s1, s2, s3] });
}

interface Kontext {
  /** Name der ersten Größe (Variable x1), Einheit, Artikel/Nomen */
  v1: string; n1: string; u1: string; f1: string; // Variablenname, Nomen, Einheit
  n2: string; u2: string; fn2: string;            // Zwischengröße
  n3: string; u3: string; fn3: string;            // Zielgröße
  /** Artikel: Zwischengröße Akkusativ und Dativ, Zielgröße Akkusativ */
  a2: [string, string]; a3: string;
}

const KONTEXTE: { key: string; make: (rng: Rng) => { k: Kontext; mid: Fx; out: Fx; compose: Fx; x0: number; midTex: string; outTex: string; compTex: string; sumTex?: string; midInner: string; res: number; frag: string; evTex: string } }[] = [
  { key: "beet", make: (rng) => {
    const a = pick(rng, [3, 4, 5, 6]), b = pick(rng, [20, 30, 40, 50]);
    const x0 = pick(rng, [4, 5, 6, 8, 10, 12]);
    return { k: { v1: "s", n1: "Seitenlänge", u1: "m", f1: "s", n2: "Fläche", u2: "m²", fn2: "A", n3: "Kosten", u3: "€", fn3: "K", a2: ["die", "der"], a3: "die" }, mid: pr([0, 0, 1]), out: pr([b, a]), compose: pr([b, 0, a]), x0,
      midTex: `A(s)=s^{2}`, outTex: `K(A)=${a}\\,\\tfrac{€}{\\text{m}^{2}}\\cdot A+${b}\\,€`, compTex: `K(s)=${a}\\,\\tfrac{€}{\\text{m}^{2}}\\cdot s^{2}+${b}\\,€`, midInner: "s", res: a * x0 * x0 + b,
      frag: `Ein quadratisches Beet hat die Seitenlänge s (in m). Der Rasen kostet ${a} € je m² plus ${b} € Anlieferung.`,
      evTex: `K(${x0})=${a}\\,\\tfrac{€}{\\text{m}^{2}}\\cdot(${x0}\\,\\text{m})^{2}+${b}\\,€=${a * x0 * x0}\\,€+${b}\\,€=${a * x0 * x0 + b}\\,€` };
  } },
  { key: "wuerfel", make: (rng) => {
    const [rho, mat] = pick(rng, [[2.7, "Aluminium"], [7.8, "Stahl"], [8.9, "Kupfer"], [2.5, "Glas"], [0.9, "Eis"]] as [number, string][]);
    const x0 = pick(rng, [2, 3, 4, 5, 6]);
    const res = rq(rho * x0 ** 3);
    return { k: { v1: "a", n1: "Kantenlänge", u1: "cm", f1: "a", n2: "Volumen", u2: "cm³", fn2: "V", n3: "Masse", u3: "g", fn3: "m", a2: ["das", "dem"], a3: "die" }, mid: pr([0, 0, 0, 1]), out: pr([0, rho]), compose: pr([0, 0, 0, rho]), x0,
      midTex: `V(a)=a^{3}`, outTex: `m(V)=${qTex(rho)}\\,\\tfrac{\\text{g}}{\\text{cm}^{3}}\\cdot V`, compTex: `m(a)=${qTex(rho)}\\,\\tfrac{\\text{g}}{\\text{cm}^{3}}\\cdot a^{3}`, midInner: "a", res,
      frag: `Ein Würfel aus ${mat} hat die Kantenlänge a (in cm). ${mat} hat die Dichte ${qInp(rho)} g je cm³.`,
      evTex: `m(${x0})=${qTex(rho)}\\,\\tfrac{\\text{g}}{\\text{cm}^{3}}\\cdot(${x0}\\,\\text{cm})^{3}=${qTex(rho)}\\,\\tfrac{\\text{g}}{\\text{cm}^{3}}\\cdot ${x0 ** 3}\\,\\text{cm}^{3}=${qTex(res)}\\,\\text{g}` };
  } },
  { key: "fahrt", make: (rng) => {
    const vv = pick(rng, [40, 50, 60, 80, 90]), a = pick(rng, [0.3, 0.5, 0.8, 1.2]), b = pick(rng, [5, 10, 15, 20]);
    const x0 = pick(rng, [2, 3, 4, 5]);
    const res = rq(a * vv * x0 + b);
    return { k: { v1: "t", n1: "Fahrzeit", u1: "h", f1: "t", n2: "Strecke", u2: "km", fn2: "s", n3: "Kosten", u3: "€", fn3: "K", a2: ["die", "der"], a3: "die" }, mid: pr([0, vv]), out: pr([b, a]), compose: pr([b, a * vv]), x0,
      midTex: `s(t)=${vv}\\,\\tfrac{\\text{km}}{\\text{h}}\\cdot t`, outTex: `K(s)=${qTex(a)}\\,\\tfrac{€}{\\text{km}}\\cdot s+${b}\\,€`, compTex: `K(t)=${qTex(a)}\\,\\tfrac{€}{\\text{km}}\\cdot ${vv}\\,\\tfrac{\\text{km}}{\\text{h}}\\cdot t+${b}\\,€`, sumTex: `K(t)=${qTex(rq(a * vv))}\\,\\tfrac{€}{\\text{h}}\\cdot t+${b}\\,€`, midInner: "t", res,
      frag: `Ein Auto fährt mit gleichbleibend ${vv} km/h. Die Fahrt kostet ${qInp(a)} € je km plus ${b} € Grundgebühr.`,
      evTex: `K(${x0})=${qTex(a)}\\,\\tfrac{€}{\\text{km}}\\cdot ${vv}\\,\\tfrac{\\text{km}}{\\text{h}}\\cdot ${x0}\\,\\text{h}+${b}\\,€=${qTex(rq(a * vv * x0))}\\,€+${b}\\,€=${qTex(res)}\\,€` };
  } },
  { key: "lack", make: (rng) => {
    const c = pick(rng, [20, 25, 30, 40]);
    const x0 = pick(rng, [2, 3, 4, 5]);
    return { k: { v1: "a", n1: "Kantenlänge", u1: "dm", f1: "a", n2: "Oberfläche", u2: "dm²", fn2: "O", n3: "Lackmenge", u3: "g", fn3: "m", a2: ["die", "der"], a3: "die" }, mid: pr([0, 0, 6]), out: pr([0, c]), compose: pr([0, 0, 6 * c]), x0,
      midTex: `O(a)=6\\cdot a^{2}`, outTex: `m(O)=${c}\\,\\tfrac{\\text{g}}{\\text{dm}^{2}}\\cdot O`, compTex: `m(a)=${c}\\,\\tfrac{\\text{g}}{\\text{dm}^{2}}\\cdot 6a^{2}`, sumTex: `m(a)=${6 * c}\\,\\tfrac{\\text{g}}{\\text{dm}^{2}}\\cdot a^{2}`, midInner: "a", res: 6 * c * x0 * x0,
      frag: `Ein Würfel mit der Kantenlänge a (in dm) wird rundum lackiert. Je dm² werden ${c} g Lack gebraucht.`,
      evTex: `m(${x0})=${c}\\,\\tfrac{\\text{g}}{\\text{dm}^{2}}\\cdot 6\\cdot(${x0}\\,\\text{dm})^{2}=${c}\\,\\tfrac{\\text{g}}{\\text{dm}^{2}}\\cdot ${6 * x0 * x0}\\,\\text{dm}^{2}=${6 * c * x0 * x0}\\,\\text{g}` };
  } },
  { key: "folie", make: (rng) => {
    const a = pick(rng, [6, 8, 9, 12]), b = pick(rng, [10, 15, 25]);
    const x0 = pick(rng, [3, 4, 5, 6, 7]);
    return { k: { v1: "s", n1: "Seitenlänge", u1: "m", f1: "s", n2: "Fläche", u2: "m²", fn2: "A", n3: "Preis", u3: "€", fn3: "P", a2: ["die", "der"], a3: "den" }, mid: pr([0, 0, 1]), out: pr([b, a]), compose: pr([b, 0, a]), x0,
      midTex: `A(s)=s^{2}`, outTex: `P(A)=${a}\\,\\tfrac{€}{\\text{m}^{2}}\\cdot A+${b}\\,€`, compTex: `P(s)=${a}\\,\\tfrac{€}{\\text{m}^{2}}\\cdot s^{2}+${b}\\,€`, midInner: "s", res: a * x0 * x0 + b,
      frag: `Ein quadratisches Schwimmbecken (Seitenlänge s in m) bekommt eine Abdeckfolie. Die Folie kostet ${a} € je m², dazu kommen ${b} € für den Zuschnitt.`,
      evTex: `P(${x0})=${a}\\,\\tfrac{€}{\\text{m}^{2}}\\cdot(${x0}\\,\\text{m})^{2}+${b}\\,€=${a * x0 * x0}\\,€+${b}\\,€=${a * x0 * x0 + b}\\,€` };
  } },
];

/** Variablen im Text kursiv: „Kantenlänge a (in dm)“ → „Kantenlänge $a$ (in dm)“; Auswahl „Kantenlänge a“ → „Kantenlänge $a$“ */
const italVar = (t: string) => t.replace(/(länge) ([a-z])(?= \(?in )/g, (_m, w: string, v: string) => `${w} $${v}$`);
const italOpt = (t: string) => t.replace(/ ([A-Za-z])$/, (_m, v: string) => ` $${v}$`);
/** Auswahl mit kursiven Variablen in den Optionen; zählt wie die frühere Fassung */
const optItal = (ch: Content): Content => (ch.t === "choice" ? keyLike<Content>({ ...ch, options: ch.options.map(italOpt) }, ch) : ch);
/** Aufgabentext mit kursiven Variablen; zählt wie die frühere Fassung */
const fragNode = (frag: string): Content => keyLike<Content>({ t: "text", parts: [italVar(frag)] }, { t: "text", parts: [frag] });

function bildenL3(rng: Rng): Draft {
  const kt = pick(rng, KONTEXTE);
  const r = kt.make(rng);
  const k = r.k;
  const compFx = r.compose;
  const letter = k.v1;
  const keys = { ...KEY_P, vars: [letter] };
  const O: string[] = [`${k.n1} ${letter}`, `${k.n2} ${k.fn2}`, `${k.n3} ${k.fn3}`];
  const askKind = pick(rng, [0, 1, 2]);
  const askText = [
    "Welche Größe ist die innere Größe: Von welcher Größe hängt zuerst alles ab?",
    "Welche Größe kommt in beiden Formeln vor und verbindet sie?",
    "Welche Größe ist die Zielgröße, die am Ende berechnet wird?",
  ][askKind];
  const askTip = [
    `Welche Größe kannst du in ${M(r.midTex)} und ${M(r.outTex)} frei wählen, ohne eine andere Größe zu kennen? Von ihr hängen die anderen ab.`,
    `Welche Größe steht in ${M(r.midTex)} links und in ${M(r.outTex)} rechts?`,
    `Welche Größe steht in ${M(r.midTex)} und ${M(r.outTex)} nur vor dem Gleichheitszeichen, nie dahinter?`,
  ][askKind];
  const oneOf = (i: number): Opt => ({ text: O[i] });
  const wrongOf = (i: number): Opt => ({ text: O[i], message: "Das ist eine andere Größe in der Kette.", why: `Die Kette ist ${letter} → ${k.fn2} → ${k.fn3}.`, tag: "falsche Größe", short: "Kette: innen → Mitte → Ziel.", row: 0 });
  // Würfel-Kontexte: drehbarer Würfel mit Kante a (beim Lackieren alle sechs Seitenflächen markiert)
  // Lack: alle sechs Seitenflächen getönt, ohne Nummern (Nummern ließen sich mit den Auswahlnummern 1–3 verwechseln)
  const cube: Content[] = kt.key === "lack" || kt.key === "wuerfel" ? [keyless<Content>({ t: "solid3d", parts: [{ shape: "cube", a: 2, labels: { a: "a" }, ...(kt.key === "lack" ? { faceMarks: [0, 1, 2, 3, 4, 5] } : {}) }], view: { az: 28, el: 24 } })] : [];
  const s1 = step(askText, [fragNode(r.frag), ...cube, mathLine(r.midTex), mathLine(r.outTex), optItal(mcq(rng, oneOf(askKind), [0, 1, 2].filter((i) => i !== askKind).map(wrongOf), 3))], askTip, `Gesucht ist die Größe ${O[askKind]}.`, [wl("Reihenfolge", `Erst wird aus der ${k.n1} ${k.a2[0]} ${k.n2} berechnet, dann aus ${k.a2[1]} ${k.n2} ${k.a3} ${k.n3}.`, `${letter}\\ \\longrightarrow\\ ${k.fn2}\\ \\longrightarrow\\ ${k.fn3}`)]);
  const s2 = step(`Gib ${k.fn3}(${letter}) direkt an: Setze ${k.a2[0]} ${k.n2} in die Zielformel ein.`, [fragNode(r.frag), mathLine(r.midTex), mathLine(r.outTex), slotMath(`${k.fn3}(${letter})=\\slot{0}`, [tf(fxInp(compFx).replace(/x/g, letter), keys, [])])], `In ${M(r.outTex)} ersetzt ${M(r.midTex)} die Zwischengröße: Wie lautet ${k.fn3}(${letter})?`, `${k.fn3}(${letter}) = ${mn(fxInp(compFx).replace(/x/g, letter))}.`, [wl("Einsetzen", "Die innere Formel kommt für die Zwischengröße in die äußere Formel.", `\\begin{aligned}${r.midTex}\\\\${r.outTex}\\\\${r.compTex}\\end{aligned}`), wl("Zusammenfassen", "Die Zahlenfaktoren werden zusammengefasst, die Einheiten bleiben.", r.sumTex ?? r.compTex)]);
  s2.content[3] = slotMath(`${k.fn3}(${letter})=\\slot{0}`, [tf(fxInp(compFx).replace(/x/g, letter), keys, [])]);
  const s3 = step(`Berechne ${k.fn3}(${r.x0}): ${k.n3} für ${letter} = ${r.x0} ${k.u1}.`, [fragNode(r.frag), mathLine(r.compTex), { t: "text", parts: [`${k.fn3}(${r.x0}) = `, num(r.res, { signed: false, decimal: true, width: 5, unit: k.u3, mistakes: [mk(rq(fxVal(r.out, r.x0)), `Das ${k.n3 === "Kosten" ? "sind die" : `ist ${k.a3 === "den" ? "der" : k.a3}`} ${k.n3} für ${k.fn2} = ${r.x0} ${k.u2}, nicht für ${letter} = ${r.x0} ${k.u1}.`, `Du hast ${r.x0} als ${k.n2} genommen statt als ${k.n1}.`, "bild.innere-statt-aeussere", { tag: "falsche Größe eingesetzt", row: 0 })] })] }], `Mit ${M(r.midTex)} und ${M(r.outTex)}: Welchen Wert liefert ${k.fn3} bei ${letter} = ${r.x0} ${k.u1}?`, `${k.fn3}(${r.x0}) = ${t(r.res)} ${k.u3}.`, [wl("Einsetzen", `Der Wert ${r.x0} ${k.u1} kommt für ${letter} in die Formel.`, r.evTex)]);
  s3.hintRetry = `Setze ${letter} = ${t(r.x0)} in ${M(r.compTex)} ein.`;
  return clampRows({ context: `bilden3 ${kt.key}`, steps: [s1, s2, s3] });
}

function bilden(level: Level, rng: Rng): Draft { return level === 1 ? bildenL1(rng) : level === 2 ? bildenL2(rng) : bildenL3(rng); }

// ===========================================================================
// verknuepf-zerlegen

interface Decomp { vTex: string; uTex: string; v: (x: number) => number; u: (z: number) => number }
const dTex = (d: Decomp) => M(`v(x)=${d.vTex},\\ u(z)=${d.uTex}`);
const OUTERS: { key: string; apply: (arg: string, complex?: boolean) => string; u: (z: number) => number }[] = [
  { key: "sq", apply: (z, c) => (c ? `\\left(${z}\\right)^{2}` : `${z}^{2}`), u: (z) => z * z },
  { key: "cube", apply: (z, c) => (c ? `\\left(${z}\\right)^{3}` : `${z}^{3}`), u: (z) => z ** 3 },
  { key: "inv", apply: (z) => `\\frac{1}{${z}}`, u: (z) => 1 / z },
  { key: "sqrt", apply: (z) => `\\sqrt{${z}}`, u: (z) => Math.sqrt(z) },
  { key: "exp", apply: (z) => `${EX}^{${z}}`, u: (z) => Math.exp(z) },
  { key: "sin", apply: (z) => `\\sin\\left(${z}\\right)`, u: (z) => Math.sin(z) },
];
const INNERS: { key: string; tex: string; v: (x: number) => number }[] = [
  { key: "x2", tex: "x^{2}", v: (x) => x * x },
  { key: "ex", tex: `${EX}^{x}`, v: (x) => Math.exp(x) },
  { key: "x3", tex: "x^{3}", v: (x) => x ** 3 },
  { key: "x", tex: "x", v: (x) => x },
];

/** f(x) = U(w(x) + a) mit den Zerlegungen (w + a | U) und (w | U(z + a)) */
function zerlegFam(rng: Rng, level: Level) {
  const outerKeys = level === 3 ? ["sq", "cube", "inv", "sqrt"] : ["sq", "cube", "inv", "sqrt"];
  const ok = pick(rng, outerKeys);
  const wk = pick(rng, level === 3 ? ["x2", "ex", "x3"] : ["x2", "x"]);
  const o = OUTERS.find((x) => x.key === ok)!;
  const w = INNERS.find((x) => x.key === wk)!;
  const a = pick(rng, [1, 2, 3, -1, -2, -3, 4]);
  const aTex = a < 0 ? `${a}` : `+${a}`;
  const vTex = `${w.tex}${aTex}`;
  const f = (x: number) => o.u(w.v(x) + a);
  return { o, w, a, aTex, vTex, f };
}

function zerlegenL12(level: Level, rng: Rng): Draft {
  const nm = "f";
  // Stufe 1: (x + a)^n bzw. (x² + a)^n · Stufe 2: Kehrwert und Wurzel, innere Funktion x² + a, ax + b oder b − cx²
  const pickInner = (): { vTex: string; a: number; wTex: string } => {
    if (level === 1) {
      const kind = pick(rng, ["quad", "lin", "lin2"] as const);
      const a = pick(rng, [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
      if (kind === "lin2") { const k = pick(rng, [2, 3]); return { vTex: `${k}x${a < 0 ? a : "+" + a}`, a, wTex: `${k}x` }; }
      return kind === "quad" ? { vTex: `x^{2}${a < 0 ? a : "+" + a}`, a, wTex: "x^{2}" } : { vTex: `x${a < 0 ? a : "+" + a}`, a, wTex: "x" };
    }
    const kind = pick(rng, ["quad", "lin", "rev"] as const);
    if (kind === "quad") { const a = pick(rng, [-4, -1, 1, 2, 3, 5, -9]); return { vTex: `x^{2}${a < 0 ? a : "+" + a}`, a, wTex: "x^{2}" }; }
    if (kind === "lin") { const k = pick(rng, [2, 3, -1, 4, 5]), b = pick(rng, [-3, -2, -1, 1, 2, 5]); return { vTex: `${k === -1 ? "-" : k}x${b < 0 ? b : "+" + b}`, a: b, wTex: `${k === -1 ? "-" : k}x` }; }
    const k = pick(rng, [1, 2, 3]), c = pick(rng, [4, 5, 9, 2, 1]);
    return { vTex: `${c}-${k === 1 ? "" : k}x^{2}`, a: c, wTex: `-${k === 1 ? "" : k}x^{2}` };
  };
  const inner = pickInner();
  const okey = level === 1 ? pick(rng, ["sq", "cube"]) : pick(rng, ["inv", "sqrt", "inv", "sqrt", "cube"]);
  const o = OUTERS.find((x) => x.key === okey)!;
  const w = { tex: inner.wTex, key: inner.wTex };
  const a = inner.a;
  const vTex = inner.vTex;
  const fTex = o.apply(vTex, true);
  const place = o.key === "sqrt" ? "unter der Wurzel" : o.key === "inv" ? "im Nenner" : "in der Klammer";
  const vOpts: Opt[] = [
    { text: M(vTex.replace(/^x\^\{2\}/, "x^{2}")) },
  ];
  void vOpts;
  const wrongV: Opt[] = [
    { text: M(w.tex), message: `Alles ${place} gehört zur inneren Funktion – auch ${qTex(a)}.`, why: `Die Zahl ${qTex(a)} steht ${place} und wird mit x erst verrechnet.`, tag: "Konstante vergessen", short: `Der ganze Term ${place} ist v.`, row: 0 },
    { text: M(fTex), message: "Das ist die ganze Funktion, nicht die innere.", why: "Die innere Funktion ist nur der Teil, der in die äußere Funktion eingesetzt wird.", tag: "ganze Funktion", short: "Nur der Teil im Inneren.", row: 0 },
    { text: M("x"), message: "Die innere Funktion ist nicht allein x.", why: "Innen steht ein Term mit x.", tag: "nur x", short: "Der ganze Term im Inneren.", row: 0 },
  ];
  const s1 = step("Wie lautet die innere Funktion v(x)?", [mathLine(`${nm}(x)=${fTex}`), mcq(rng, M(vTex), wrongV, 4)], `In ${M(fTex)}: Welcher Teil ${place} wird zuerst berechnet?`, `v(x) = ${vTex.replace(/\{|\}/g, "").replace(/\^2/, "²").replace(/\^3/, "³").replace(/-/g, "−").replace("\\mathrm", "")}.`, [
    wl("Innere Funktion", `Zuerst wird der Term ${place} berechnet: Er ist die innere Funktion v.`, `${nm}(x)=${o.apply(`\\underbrace{${vTex}}_{v(x)}`, true)}`),
  ]);
  const wrongU: Opt[] = [
    { text: M(o.apply(`z${a < 0 ? a : "+" + a}`, true)), message: "Die Konstante gehört zur inneren Funktion, nicht zur äußeren.", why: `${qTex(a)} wurde schon in v(x) verrechnet.`, tag: "Konstante außen", short: "u(z) hängt nur von z ab.", row: 0 },
    { text: M("z"), message: "Die äußere Funktion macht noch etwas mit v(x).", why: `Es bleibt ${o.key === "sqrt" ? "die Wurzel" : o.key === "inv" ? "der Kehrwert" : "die Potenz"}.`, tag: "keine äußere Funktion", short: "Äußere Funktion bleibt.", row: 0 },
    { text: M(o.key === "sq" ? "z^{3}" : o.key === "cube" ? "z^{2}" : o.key === "inv" ? "z^{2}" : "z^{2}"), message: "Die äußere Funktion passt nicht zur Rechenart.", why: "Schau noch einmal, welche Rechnung zuletzt ausgeführt wird.", tag: "falsche äußere Funktion", short: o.key === "sq" ? "Zuletzt wird quadriert: u(z) = z²." : o.key === "cube" ? "Zuletzt wird hoch 3 gerechnet: u(z) = z³." : o.key === "inv" ? "Zuletzt wird der Kehrwert gebildet: u(z) = 1/z." : "Zuletzt wird die Wurzel gezogen: u(z) = √z.", row: 0 },
  ].filter((x) => x.text !== M(o.apply("z")));
  const s2 = step("Wie lautet die äußere Funktion u(z)?", [mathLine(`${nm}(x)=${fTex}`), mathLine(`v(x)=${vTex}`), mcq(rng, M(o.apply("z")), wrongU, 4)], `In ${M(fTex)}: Was passiert zuletzt mit dem Teil ${place}?`, `u(z) = ${mn(o.apply("z").replace(/\\frac\{1\}\{z\}/, "1/z").replace(/\\sqrt\{z\}/, "√z").replace(/\^\{(\d)\}/, "^$1"))}.`, [wl("Äußere Funktion", "Die äußere Funktion wird auf v(x) angewendet.", `u(z)=${o.apply("z")}`)]);
  return clampRows({ context: `zerl${level} ${o.key} ${w.key}`, steps: [s1, s2] });
}

function zerlegenL3(rng: Rng): Draft {
  const nm = "f";
  const pre = retry(() => {
    const fm = zerlegFam(rng, 3);
    if (fm.w.key === "x") return null;
    const x0 = pick(rng, fm.w.key === "ex" ? [0] : [1, 2, 3, -1, -2]);
    const y = fm.f(x0);
    if (!Number.isFinite(y) || Math.abs(y - Math.round(y * 100) / 100) > 1e-9 || Math.abs(y) > 500) return null;
    return { fam: fm, cand: { x0, y: Math.round(y * 100) / 100 } };
  });
  const fam = pre.fam;
  const { o, w, a, vTex } = fam;
  const fShow = o.apply(vTex, true);
  const zA = `z${a < 0 ? a : "+" + a}`;
  const right1: Decomp = { vTex, uTex: o.apply("z"), v: (x) => w.v(x) + a, u: o.u };
  const right2: Decomp = { vTex: w.tex, uTex: o.apply(zA, true), v: w.v, u: (z) => o.u(z + a) };
  const wrong1: Decomp = { vTex: w.tex, uTex: o.apply("z"), v: w.v, u: o.u };
  const wrong2: Decomp = { vTex, uTex: "z", v: (x) => w.v(x) + a, u: (z) => z };
  const wrong3: Decomp = { vTex: o.apply(w.tex, true), uTex: zA, v: (x) => o.u(w.v(x)), u: (z) => z + a };
  const check = (d: Decomp, eq: boolean) => [0.3, 0.6, 0.9, 1.2].every((x) => { const lhs = d.u(d.v(x)), rhs = fam.f(x); return !Number.isFinite(lhs) || !Number.isFinite(rhs) || (Math.abs(lhs - rhs) < 1e-9 * Math.max(1, Math.abs(rhs))) === eq; });
  const rights = [right1, right2].filter((d) => check(d, true));
  const wrongs = [wrong1, wrong2, wrong3].filter((d) => check(d, false));
  const mk2 = (d: Decomp, ok: boolean): Opt => (ok ? { text: dTex(d) } : { text: dTex(d), message: "Setze v(x) in u ein: Das ergibt nicht f(x).", why: "Bei einer richtigen Zerlegung gilt u(v(x)) = f(x).", tag: "Probe fehlt", short: "Probe: u(v(x)) bilden und mit f vergleichen.", row: 0 });
  const mc = mcqMulti(rng, rights.map((d) => mk2(d, true)), wrongs.map((d) => mk2(d, false)), 4, 1, Math.min(2, rights.length));
  const s1 = step("Welche Zerlegungen von f in die Form u(v(x)) sind richtig?", [mathLine(`${nm}(x)=${fShow}`), mc!], `Probe für ${M(fShow)}: Welche Zerlegung ergibt beim Einsetzen wieder f(x)?`, "Richtig ist, was zusammengesetzt f(x) ergibt.", [
    wl("Probe", "Für jede Zerlegung wird u(v(x)) gebildet und mit f(x) verglichen.", `u(v(x))=${o.apply(vTex, true)}=${nm}(x)`),
    wl("Ergebnis", mc!.answer.length > 1 ? "Beide markierten Zerlegungen sind richtig: Die Konstante gehört entweder zu v oder zu u." : "Nur die markierte Zerlegung ergibt bei der Probe u(v(x)) wieder f(x)."),
  ]);
  const cand = pre.cand;
  const s2 = step(`Berechne f(${t(cand.x0)}).`, [mathLine(`${nm}(x)=${fShow}`), { t: "text", parts: [`${nm}(${t(cand.x0)}) = `, num(cand.y, { signed: true, decimal: true, width: 5, mistakes: [mk(rq(w.v(cand.x0)), "Das ist erst v(x₀). Danach wird u angewendet.", "Du hast nur die innere Funktion ausgewertet.", "zerl.nur-innere", { tag: "nur innere Funktion", row: 0 })] })] }], `In ${M(fShow)} steht x = ${t(cand.x0)}: Welchen Wert hat zuerst der innere Term?`, `f(${t(cand.x0)}) = ${t(cand.y)}.`, [wl("Auswerten", "Erst die innere Funktion, dann die äußere.", `v(${qTex(cand.x0)})=${qTex(rq(w.v(cand.x0) + a))}\\ \\Rightarrow\\ f(${qTex(cand.x0)})=${qTex(cand.y)}`)]);
  s2.hintRetry = `Zuerst v(${t(cand.x0)}) berechnen: ${M(vTex.replace(/x/g, `(${qTex(cand.x0)})`))}.`;
  return clampRows({ context: `zerl3 ${o.key} ${w.key}`, steps: [s1, s2] });
}

function zerlegen(level: Level, rng: Rng): Draft { return level === 3 ? zerlegenL3(rng) : zerlegenL12(level, rng); }

// ===========================================================================
// verknuepf-graphisch

interface GF { fn: string; f: (x: number) => number; tex: string }
const lin = (m: number, b: number): GF => ({ fn: `(${m})*x+(${b})`, f: (x) => m * x + b, tex: `${m === 1 ? "" : m === -1 ? "-" : qTex(m)}x${b === 0 ? "" : b > 0 ? "+" + qTex(b) : qTex(b)}` });
const quad = (a: number, b: number, c: number): GF => ({ fn: `(${a})*x^2+(${b})*x+(${c})`, f: (x) => a * x * x + b * x + c, tex: `${a === 1 ? "" : a === -1 ? "-" : qTex(a)}x^{2}${b === 0 ? "" : b > 0 ? "+" + (b === 1 ? "" : qTex(b)) + "x" : (b === -1 ? "-" : qTex(b)) + "x"}${c === 0 ? "" : c > 0 ? "+" + qTex(c) : qTex(c)}` });

function graphL12(level: Level, rng: Rng): Draft {
  const res = retry(() => {
    const v = level === 1 ? lin(pick(rng, [1, 2, -1, -2, 0.5, -0.5]), pick(rng, [-2, -1, 0, 1, 2, 3])) : pick(rng, [quad(-0.25, 0, 3), quad(0.5, 0, -2), quad(1, 0, -3), quad(-0.5, 0, 4), quad(0.25, 0, -1)]);
    const u = pick(rng, [quad(1, 0, -2), quad(-1, 0, 3), lin(1, -1), lin(-1, 2), quad(0.5, 0, -1), lin(2, 1), lin(0.5, 1), quad(1, -1, -1)]);
    const x0 = pick(rng, [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
    const vx = v.f(x0);
    if (!Number.isInteger(vx) || Math.abs(vx) > 4) return null;
    const uvx = u.f(vx);
    if (!Number.isInteger(uvx) || Math.abs(uvx) > 4) return null;
    if (Math.abs(u.f(x0) - uvx) < 0.5) return null; // u(x0) soll sich von u(v(x0)) unterscheiden
    if (!Number.isInteger(u.f(x0)) && level === 1) { /* ok */ }
    // u(x0) liegt als Fehlerwert ohnehin im Raster oder nicht – egal
    return { u, v, x0, vx, uvx };
  });
  const { u, v, x0, vx, uvx } = res;
  const win = { xMin: -5, xMax: 5, yMin: -5, yMax: 5 };
  const g = coord(win, { graphs: [{ fn: u.fn, label: "u", color: "accent" }, { fn: v.fn, label: "v", color: "coral" }] });
  const mkm = (value: number, msg: string, why: string, code: string, tag: string) => mk(value, msg, why, code, { tag, row: 0 });
  const s1 = step(`Lies v(${t(x0)}) am Graphen von v ab.`, [g, { t: "text", parts: [`v(${t(x0)}) = `, num(vx, { signed: true, decimal: true, tolerance: 0.3, width: 4, mistakes: [mkm(rq(u.f(x0)), "Das ist der Wert des anderen Graphen.", "Du hast an u abgelesen statt an v.", "graph.falscher-graph", "falscher Graph")] })] }], `Am Graphen v bei x = ${t(x0)}: Welcher y-Wert gehört dazu?`, `v(${t(x0)}) = ${t(vx)}.`, [wl("Ablesen", `Am Graphen von v gehört zu x = ${t(x0)} der Wert ${t(vx)}.`, `v(${qTex(x0)})=${qTex(vx)}`)]);
  const s2 = step(`Lies jetzt u(v(${t(x0)})) ab.`, [g, { t: "text", parts: [`u(v(${t(x0)})) = `, num(uvx, { signed: true, decimal: true, tolerance: 0.3, width: 4, mistakes: [mkm(rq(u.f(x0)), `Das ist u(${t(x0)}). Eingesetzt wird v(${t(x0)}).`, "Du hast u an der Stelle x₀ abgelesen statt an der Stelle v(x₀).", "graph.u-an-x0", "u(x₀) statt u(v(x₀))"), mkm(vx, "Das ist v(x₀). Gesucht ist der Wert von u an dieser Stelle.", "Du hast nach dem ersten Ablesen aufgehört.", "graph.nur-v", "nur v abgelesen")] })] }], `Am Graphen u bei x = v(${t(x0)}) ablesen: Welcher y-Wert gehört dazu?`, `u(v(${t(x0)})) = ${t(uvx)}.`, [wl("Ablesen", `Bei x = ${t(vx)} hat der Graph von u den Wert ${t(uvx)}.`, `u(v(${qTex(x0)}))=u(${qTex(vx)})=${qTex(uvx)}`)]);
  if (vx !== uvx) s2.hintRetry = `v(${t(x0)}) = ${t(vx)}. Gehe mit diesem Wert auf der x-Achse zum Graphen u.`;
  return clampRows({ context: `graph${level}`, steps: [s1, s2] });}

function graphL3(rng: Rng): Draft {
  const res = retry(() => {
    const m = pick(rng, [0.5, 1, 2, -1, -0.5]);
    const xs = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const b = rq(-m * xs);
    if (Math.abs(b) > 4) return null;
    return { m, xs, b };
  });
  const { m, xs, b } = res;
  const vTex = lin(m, b).tex;
  const uvFx = fx(tOf("pow", 1, [b, m], { n: 2 }));
  const cands: { fx: Fx; ok: boolean; msg: string }[] = [
    { fx: uvFx, ok: true, msg: "" },
    { fx: fx(tOf("pow", m, [0, 1], { n: 2 }), tPolyOf(1, [b])), ok: false, msg: "Das ist v(u(x)): Erst quadrieren, dann v anwenden – die Reihenfolge ist anders." },
    { fx: fx(tOf("pow", 1, [-b, m], { n: 2 })), ok: false, msg: "Der Scheitel liegt an der falschen Seite: Die Nullstelle von v bestimmt ihn." },
    { fx: fx(tOf("pow", 1, [0, m], { n: 2 }), tPolyOf(1, [b])), ok: false, msg: "Hier wurde u(x) mit dem Faktor m in der Klammer und b außerhalb verrechnet – b steckt in der Klammer." },
  ].filter((c) => c.ok || !sameFn(fxFnOf(c.fx), fxFnOf(uvFx)));
  if (cands.length < 3) return graphL3(rng);
  const take = cands.slice(0, 4);
  const all = shuffle(rng, take);
  const win = (() => { const ys = [0, ...all.flatMap((c) => [-6, -3, 0, 3, 6].map((x) => fxVal(c.fx, x))).filter((y) => y <= 8 && y >= -8)]; return { xMin: -6, xMax: 6, yMin: Math.floor(Math.min(...ys)) - 1, yMax: Math.min(8, Math.ceil(Math.max(...ys)) + 1) }; })();
  const letters = ["A", "B", "C", "D"];
  const ch: Content = {
    t: "choice", options: letters.slice(0, all.length), answer: [all.findIndex((c) => c.ok)],
    cards: all.map((c) => coord(win, { graphs: [{ fn: fxFn(c.fx) }] })),
    mistakes: all.flatMap((c, i) => (c.ok ? [] : [{ option: i, message: c.msg, why: "Setze eine Stelle ein, an der v(x) = 0 ist: u(v(x)) ist dort 0.", tag: "falsche Verkettung", short: "Nullstelle von v prüfen.", row: 0 }])),
  };
  const s1 = step("Welche Skizze gehört zu u(v(x))?", [mathLine(`u(x)=x^{2}\\qquad v(x)=${vTex}`), ch], `In ${M(`v(x)=${vTex}`)}: Wo ist v(x) = 0, und was bedeutet das für u(v(x))?`, `Passend ist ${letters[all.findIndex((c) => c.ok)]}.`, [wl("u(v(x)) aufstellen", "u(x) = x² quadriert den Wert von v.", `u(v(x))=\\left(${vTex}\\right)^{2}`), wl("Wichtige Stelle", `Bei x = ${t(xs)} ist v(x) = 0, also u(v(x)) = 0: Dort liegt der Scheitel.`, `v(${qTex(xs)})=0\\ \\Rightarrow\\ u(v(${qTex(xs)}))=0`)]);
  const variant = pick(rng, ["grund", "scheitel", "achse"] as const);
  const vLine = mathLine(`u(x)=x^{2}\\qquad v(x)=${vTex}`);
  let s2;
  if (variant === "grund") {
    const right = "Dort ist v(x) = 0, und u(0) = 0 ist der kleinste Wert von u.";
    const wr: Opt[] = [
      { text: `Dort ist x = ${t(xs)}, und die Parabel u hat bei x = ${t(xs)} ihren Scheitel.`, message: "Der Scheitel von u liegt bei 0, nicht bei dieser Stelle.", why: "Das Quadrat u(z) = z² hat seinen Scheitel bei z = 0, also dort, wo v(x) = 0 ist.", tag: "Scheitel von u", short: "Scheitel dort, wo v(x) = 0.", row: 0 },
      { text: "Dort hat v seinen größten Wert, daher ist auch u(v(x)) dort am größten.", message: "v ist eine Gerade und hat kein Maximum.", why: "Es kommt darauf an, wo v(x) = 0 ist.", tag: "Maximum", short: "Nullstelle von v.", row: 0 },
      { text: "Dort schneidet v die y-Achse, und u ist an der Stelle null.", message: `Die y-Achse bedeutet x = 0, hier geht es um x = ${t(xs)}.`, why: "Gefragt ist, wo v(x) = 0 gilt.", tag: "y-Achse", short: "Nullstelle von v.", row: 0 },
    ];
    s2 = step(`Warum liegt der Scheitel von u(v(x)) bei x = ${t(xs)}?`, [vLine, mcq(rng, right, wr, 4)], `In ${M(`v(x)=${vTex}`)}: Wann wird das Quadrat am kleinsten?`, "v(x) = 0 und u(0) = 0.", [wl("Begründung", "u(z) = z² ist am kleinsten, wenn z = 0 ist. Das gilt für z = v(x), also bei der Nullstelle von v.", `v(x)=0\\ \\Rightarrow\\ x=${qTex(xs)}`)]);
  } else if (variant === "scheitel") {
    s2 = step("An welcher Stelle liegt der Scheitel von u(v(x))?", [vLine, { t: "text", parts: ["x = ", num(xs, { signed: true, decimal: true, width: 3, mistakes: [mk(b, "Das ist der y-Achsenabschnitt von v. Der Scheitel liegt dort, wo v(x) = 0 ist.", "Du hast die Zahl ohne x genommen.", "graph.scheitel-b", { tag: "b statt Nullstelle", row: 0 }), mk(-xs, "Prüfe das Vorzeichen: Löse v(x) = 0.", "Du hast das Vorzeichen vertauscht.", "graph.scheitel-vz", { tag: "Vorzeichen", row: 0 })].filter((x) => x.value !== xs) })] }], `In ${M(`v(x)=${vTex}`)}: Wann ist v(x) = 0?`, `x = ${t(xs)}.`, [wl("Nullstelle von v", "Der Scheitel liegt, wo das Quadrat 0 wird.", `v(x)=0\\ \\Rightarrow\\ ${vTex}=0\\ \\Rightarrow\\ x=${qTex(xs)}`)]);
  } else {
    s2 = step("Wie groß ist u(v(0)), also der y-Achsenabschnitt von u(v(x))?", [vLine, { t: "text", parts: ["u(v(0)) = ", num(rq(b * b), { signed: true, decimal: true, width: 4, mistakes: [mk(b, "Der Wert v(0) muss noch quadriert werden.", "Du hast nur v(0) berechnet.", "graph.nur-v0", { tag: "nicht quadriert", row: 0 })].filter((x) => x.value !== rq(b * b)) })] }], `Bei x = 0 liefert ${M(`v(x)=${vTex}`)} welchen Wert, und was ergibt das Quadrat?`, `u(v(0)) = ${t(rq(b * b))}.`, [wl("Auswerten", "v(0) = b, dann quadrieren.", `u(v(0))=\\left(${qTex(b)}\\right)^{2}=${qTex(rq(b * b))}`)]);
  }
  if (variant === "achse") s2.hintRetry = `Bei x = 0 ist v(0) = ${t(b)}. Diesen Wert jetzt quadrieren.`;
  return clampRows({ context: "graph3", steps: [s1, s2] });
}

function graphisch(level: Level, rng: Rng): Draft { return level === 3 ? graphL3(rng) : graphL12(level, rng); }

export const k12Verknuepf: BlockDef[] = [
  { id: "verknuepf-bilden", levels: ALL, generate: bilden },
  { id: "verknuepf-zerlegen", levels: ALL, generate: zerlegen },
  { id: "verknuepf-graphisch", levels: ALL, generate: graphisch },
];

void absInp; void randInt; void sample; void text; void KEY_E; void KEY_R; void num;
