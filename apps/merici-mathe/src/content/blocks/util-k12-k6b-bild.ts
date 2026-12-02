// Jahrgang 12/13 · Kapitel 6.3 (Datei k12-k6b): ebene-bild-achsenabschnitt, ebene-bild-aus-bild, ebene-bild-zuordnen.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.3.

import { cleanFig } from "./util-k12-k5s";
import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, texPl, texDot, texPt, texNormalForm, mt, mx, text, kgInput, tn, cl, pick, coin, step, space, ptLines,
  subV, mulV, dotV, crossV, isZeroV, retry, txtPl, planePiece, traces, type V3, type Wrong, type Pl, shuffle,
} from "./util-k12-k6";
import { nf, fr, frTex, mixChoice, D$, E_AX, AX, SUBS, pT, vT, dotRetry, type NFWrong } from "./util-k12-k6b";
import { multiOf } from "./util-k12-k6";

export const bildBlocks: BlockDef[] = [];
const reg = regIn(bildBlocks);
const gcd2 = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd2(b, a % b));
const lcm2 = (a: number, b: number): number => Math.abs(a * b) / gcd2(a, b);
const kgSame = (E: Pl) => ({ is: "sameAs" as const, n: [...E.n], d: E.d });
const fmN = (x: number): string => String(x).replace("-", "−").replace(".", ",");

/** Spurpunkt-Koordinaten s (null = Achse parallel zur Ebene), Hauptnenner m und Koeffizienten c mit E: c·x = m */
interface Tr { s: (number | null)[]; m: number; E: Pl }
function buildTr(s: (number | null)[]): Tr | null {
  const have = s.filter((x): x is number => x !== null);
  const fs = have.map((x) => fr(Math.round(x * 2), 2));
  const m = fs.reduce((a, f) => lcm2(a, Math.abs(f[0])), 1);
  const n: V3 = [0, 0, 0];
  s.forEach((x, i) => { if (x !== null) { n[i] = cl(m / x); } });
  if (n.some((c) => !Number.isInteger(c) || Math.abs(c) > 30) || m > 30 || m < 1) return null;
  return { s, m, E: { n, d: m } };
}
const sv = (rng: Rng, lo: number, hi: number, sign: boolean): number => {
  const v = lo + Math.floor(rng() * (hi - lo + 1));
  return sign && coin(rng) ? -v : v;
};
/** Spurpunkte: count = Zahl der Spurpunkte (2: eine Achse parallel), mixed = auch negative, half = auch Halbe */
function genTr(rng: Rng, o: { count: 2 | 3; mixed: boolean; half: boolean; max?: number }): Tr | null {
  const max = o.max ?? 5;
  const val = (): number => (o.half && coin(rng) ? (sv(rng, 1, max * 2 - 1, o.mixed) / 2) : sv(rng, 1, max, o.mixed));
  const s: (number | null)[] = [val(), val(), val()];
  if (o.count === 2) s[pick(rng, [0, 1, 2])] = null;
  const vals = s.filter((x): x is number => x !== null);
  if (o.mixed && vals.every((x) => x > 0)) return null;
  if (!o.mixed && vals.some((x) => x < 0)) return null;
  const abs = vals.map((x) => Math.abs(x));
  if (new Set(abs).size < 2 || Math.max(...abs) < 2) return null;
  if (o.half && !vals.some((x) => !Number.isInteger(x))) return null;
  if (!o.half && vals.some((x) => !Number.isInteger(x))) return null;
  return buildTr(s);
}
const trPts = (t: Tr): (V3 | null)[] => t.s.map((x, i) => (x === null ? null : (mulV(E_AX[i], x) as V3)));
const NAMES = ["S_{1}", "S_{2}", "S_{3}"];

/** Schrägbild: Ebenenstück durch die Spurpunkte, Punkte S₁ … (beschriftet oder nicht) */
function sceneTr(t: Tr, labels: boolean): Coord3Content {
  const have = trPts(t).filter((p): p is V3 => !!p);
  const plane = planePiece(t.E, { color: "accent" });
  return space({
    ...(plane ? { planes: [plane] } : {}),
    points: trPts(t).map((p, i) => (p ? { at: p, ...(labels ? { label: `S${SUBS[i]}` } : {}) } : null)).filter((x): x is NonNullable<typeof x> => !!x),
    segments: have.length === 3 ? [[0, 1], [1, 2], [0, 2]].map(([a, b]) => ({ from: have[a], to: have[b] })) : have.length === 2 ? [{ from: have[0], to: have[1] }] : [],
  });
}

/** Achsenabschnittsgleichung mit Lücken im Nenner: x₁/☐ + x₂/☐ + … = 1 */
function fracInput(t: Tr, wrongs: (i: number) => NFWrong[]) {
  const f = mx();
  let first = true;
  t.s.forEach((x, i) => {
    if (x === null) return;
    f.t(`${first ? "" : "+"}\\frac{x_${i + 1}}{`).gap(nf(x, wrongs(i), { width: 3 })).t("}");
    first = false;
  });
  f.t("=1");
  return f.done("left");
}
const ptsGiven = (t: Tr): Content[] => ptLines(t.s.map((x, i) => (x === null ? null : [NAMES[i], mulV(E_AX[i], x) as V3])).filter((x): x is [string, V3] => !!x));
const fracWorked = (t: Tr) => {
  const have = t.s.map((x, i) => (x === null ? null : i)).filter((i): i is number => i !== null);
  const eq = `${have.map((i, k) => `${k ? "+" : ""}\\frac{x_${i + 1}}{${tn(t.s[i]!)}}`).join("")}=1`;
  return [
    W("Achsenabschnittsform", "Jeder Spurpunkt gibt einen Nenner: x_i durch die Koordinate des Spurpunkts.", eq),
    W("Mit dem Hauptnenner multiplizieren", `Die kleinste Zahl, durch die alle Nenner teilen, ist ${t.m}: Dann verschwinden alle Brüche.`, `\\begin{aligned}&${eq}\\\\&\\quad\\Big|\\cdot ${t.m}\\\\&\\Rightarrow\\ ${texPl(t.E, "")}\\end{aligned}`),
  ];
};

// ===========================================================================
// 8. ebene-bild-achsenabschnitt

/** Achsenabschnittsform als Formel: \frac{x_1}{3}+\frac{x_2}{4}=1 */
const achsTxt = (t: Tr): string => {
  const terms = t.s.map((x, i) => (x === null ? "" : `${x < 0 ? "-" : ""}\\frac{x_${i + 1}}{${tn(Math.abs(x))}}`)).filter(Boolean);
  return `$${terms.join("+")}=1$`;
};

function acGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  let t: Tr | null;
  let intro: Content[];
  let variant = "";
  if (level === 1) t = genTr(rng, { count: 3, mixed: false, half: false, max: 8 });
  else if (level === 2) t = genTr(rng, { count: 3, mixed: true, half: false });
  else {
    const r = rng();
    variant = r < 0.4 ? "par" : r < 0.6 ? "gerade" : "halb";
    t = variant === "halb" ? genTr(rng, { count: 3, mixed: coin(rng), half: true }) : genTr(rng, { count: 2, mixed: coin(rng), half: false });
  }
  if (!t) return null;
  if (level !== 2 && t.m < 4) return null;
  if (level === 2 && t.m >= Math.abs(t.s[0]!) * Math.abs(t.s[1]!) * Math.abs(t.s[2]!)) return null;
  const nTr = t.s.filter((x) => x !== null).length;
  const miss = t.s.findIndex((x) => x === null);
  const firstI = t.s.findIndex((x) => x !== null);
  const pts = ptsGiven(t);
  if (nTr === 3) intro = [text("Die Ebene E schneidet die Koordinatenachsen in den Spurpunkten:"), ...pts];
  else if (variant === "gerade") {
    const idx = t.s.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0);
    intro = [text(`Die Ebene E enthält die Gerade durch S${SUBS[idx[0]]} und S${SUBS[idx[1]]} in der ${AX[idx[0]]}${AX[idx[1]]}-Ebene und ist parallel zur ${AX[miss]}-Achse.`), ...pts];
  } else intro = [text(`Die Ebene E ist parallel zur ${AX[miss]}-Achse und schneidet die anderen Achsen in den Spurpunkten:`), ...pts];
  const sWrong = (i: number): NFWrong[] => {
    const ws: NFWrong[] = [[-t!.s[i]!, "Prüfe das Vorzeichen: Der Nenner ist die Koordinate des Spurpunkts, mit Vorzeichen.", "Lies die Koordinate am Spurpunkt ab und übernimm das Vorzeichen.", "Der Nenner hat dasselbe Vorzeichen wie die Koordinate des Spurpunkts.", "Vorzeichen", "Der Nenner ist die Koordinate des Spurpunkts, mit Vorzeichen.", "Koordinatenwert samt Vorzeichen eintragen."]];
    t!.s.forEach((x, j) => { if (j !== i && x !== null) ws.push([x, `Das ist die Koordinate des Spurpunkts S${SUBS[j]}; hier gehört der Wert von S${SUBS[i]} hin.`, "Jeder Summand gehört zu seiner Variablen: Zähler x_i, Nenner die Koordinate von S_i.", "Jede Koordinate kommt nur in ihrem eigenen Summanden vor.", "Spurpunkt vertauscht", "Summand x_i hat den Nenner der Koordinate von S_i.", "Ordne jedem Summanden seinen Spurpunkt zu."]); });
    return ws;
  };
  const acHint = nTr === 3 ? `Die Achsenabschnittsform hat 3 Summanden. Welche Koordinate von $S_1$ gehört in den Nenner des ersten?` : `Die Ebene ist parallel zur ${AX[miss]}-Achse. Welche zwei Spurpunkte sind eingezeichnet, und welcher gehört zum ersten Summanden $x_{${firstI + 1}}$?`;
  const s1 = { ...step("Trage die Nenner in die Achsenabschnittsform ein.", [...intro, fracInput(t, sWrong)], acHint, achsTxt(t), [W("Nenner", "Die Nenner sind die Koordinaten der Spurpunkte.", t.s.map((x, i) => (x === null ? "" : `S_{${i + 1}}\\colon\\ ${tn(x)}`)).filter(Boolean).join(",\\quad "))]) };
  const mWrong: NFWrong[] = [];
  const prod = t.s.reduce<number>((a, x) => (x === null ? a : a * Math.abs(x) * (Number.isInteger(x) ? 1 : 2)), 1);
  if (prod !== t.m) mWrong.push([prod, "Mit dem Produkt der Nenner geht es auch, aber die Zahlen werden unnötig groß: Gesucht ist die kleinste passende Zahl.", "Suche den kleinsten gemeinsamen Nenner der Nenner.", "Das Produkt ist ein gemeinsames Vielfaches, aber nicht das kleinste.", "Produkt statt Hauptnenner", "Hauptnenner = kleinstes gemeinsames Vielfaches der Nenner.", "Prüfe, ob eine kleinere Zahl durch alle Nenner teilbar ist."]);
  for (const k of [2, 3, 6, 4]) if (t.m % k === 0 && t.m / k > 1) mWrong.push([t.m / k, "Mit dieser Zahl verschwinden noch nicht alle Brüche.", "Multipliziere die Gleichung im Kopf mit der Zahl und prüfe jeden Nenner.", "Diese Zahl ist nicht durch jeden Nenner teilbar.", "kein Hauptnenner", "Durch den Hauptnenner lässt sich jeder Bruch kürzen.", "Prüfe die Zahl an jedem Nenner einzeln."]);
  const denTxt = t.s.filter((x): x is number => x !== null).map((x) => `$${tn(x)}$`).join(", ");
  const s2 = { ...step("Mit welcher kleinsten positiven ganzen Zahl multiplizierst du die Gleichung, damit kein Bruch mehr vorkommt?", [...intro, mx().t("\\text{Faktor}=").gap(nf(t.m, mWrong, { width: 3 })).done("left")], `Vergleiche die Nenner ${denTxt}: Welcher Faktor steckt in jedem von ihnen? Welche kleinste Zahl enthält ${nTr === 3 ? "alle drei" : "beide"}?`, `Faktor ${t.m}`, [
    W("Hauptnenner", `${t.m} ist durch jeden Nenner teilbar, und keine kleinere positive ganze Zahl ist es.`, `${t.s.filter((x) => x !== null).map((x) => (Number.isInteger(x!) ? tn(Math.abs(x!)) : frTex(fr(Math.round(Math.abs(x!) * 2), 2)))).join(",\\ ")}\\ \\Rightarrow\\ ${t.m}`),
  ]), hintRetry: `Der Faktor muss ein Vielfaches jedes Nenners sein. Prüfe zuerst, ob der größte Nenner alle anderen teilt.` };
  const s3 = { ...step("Gib die Koordinatengleichung von E an.", [...intro, kgInput(t.E, kgSame(t.E))], `Die Gleichung hat ${nTr} Summanden. Mit welchem Faktor aus Schritt 2 multiplizierst du sie?`, txtPl(t.E), fracWorked(t)), hintRetry: dotRetry(trPts(t)[firstI]!, `\\overrightarrow{OS_${firstI + 1}}`) };
  return { intro: [], steps: [s1, s2, s3], context: `ac${level}${variant}${nTr}` };
}
reg("ebene-bild-achsenabschnitt", (r) => acGen(r, 1), (r) => acGen(r, 2), (r) => acGen(r, 3));

// ===========================================================================
// 9. ebene-bild-aus-bild

const ptW = (t: Tr, i: number): Wrong[] => {
  const x = t.s[i]!;
  const ws: Wrong[] = [{ v: mulV(E_AX[i], -x), message: "Prüfe die Richtung: Auf der Achse zählt nach vorn, rechts und oben positiv.", why: "Die Koordinatenachsen zählen vom Ursprung aus in die positive Richtung.", tag: "Richtung", short: "Vorzeichen am Schrägbild ablesen." }];
  [0, 1, 2].filter((j) => j !== i).forEach((j) => ws.push({ v: mulV(E_AX[j], x), message: `An der ${["ersten", "zweiten", "dritten"][j]} Stelle gehört 0: S${SUBS[i]} liegt auf der ${AX[i]}-Achse, nicht auf der ${AX[j]}-Achse.`, why: `Ein Punkt auf der ${AX[i]}-Achse hat nur an der ${AX[i]}-Stelle einen Wert; alle anderen Koordinaten sind 0.`, tag: "Achse verwechselt", short: `S${SUBS[i]} hat nur an der ${AX[i]}-Stelle einen Wert, sonst 0.` }));
  return ws;
};
function abGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  const t = level === 1 ? genTr(rng, { count: 3, mixed: false, half: false, max: 6 }) : level === 2 ? genTr(rng, { count: 3, mixed: true, half: false, max: 5 }) : genTr(rng, { count: 2, mixed: coin(rng), half: false, max: 4 });
  if (!t) return null;
  const scene0 = sceneTr(t, level !== 2);
  const scene = cleanFig(scene0);
  if (!scene) return null;
  const miss = t.s.findIndex((x) => x === null);
  const steps = [];
  const idx = [0, 1, 2].filter((i) => t.s[i] !== null);
  const head = text(level === 2 ? "Ein Ebenenstück schneidet die Koordinatenachsen in den markierten Punkten. Lies die Spurpunkte ab." : "Das Schrägbild zeigt ein Stück der Ebene E und ihre Spurpunkte.");
  if (level === 3) {
    const ch = mixChoice(rng, { text: `${AX[miss]}-Achse` }, [0, 1, 2].filter((i) => i !== miss).map((i) => ({ text: `${AX[i]}-Achse`, message: `Die Ebene schneidet die ${AX[i]}-Achse (der Punkt S${SUBS[i]} ist eingezeichnet): Sie kann nicht parallel dazu sein.` })));
    steps.push(step("Zu welcher Koordinatenachse ist die Ebene parallel?", [head, scene, ch], `Im Bild sind ${idx.length} Spurpunkte markiert. Welche Achse hat keinen?`, `${AX[miss]}-Achse`, [
      W("Parallele Achse", `Auf der ${AX[miss]}-Achse ist kein Spurpunkt markiert: Die Ebene verläuft parallel dazu.`, `E\\parallel x_{${miss + 1}}\\text{-Achse}`),
    ]));
  }
  {
    const nm = idx.map((i) => `S${SUBS[i]}`);
    const spNames = idx.map((i) => `$S_${i + 1}$`);
    const abHint = idx.length === 3 ? `Im Bild sind 3 Spurpunkte markiert. Wie viele Einheitsstriche zählst du bis $S_1$?` : `Im Bild sind ${idx.length} Spurpunkte markiert: ${spNames.join(" und ")}. Wie viele Einheitsstriche zählst du bis ${spNames[0]}?`;
    const cell = (m: ReturnType<typeof mx>, i: number) => m.pt(mulV(E_AX[i], t.s[i]!) as V3, { name: NAMES[i], wrongs: ptW(t, i) });
    const rows: Content[] = idx.length === 2 ? [cell(cell(mx(), idx[0]).t("\\qquad "), idx[1]).done()] : idx.map((i) => cell(mx(), i).done());
    steps.push(step(`Lies die Koordinaten der Spurpunkte ${nm.length === 2 ? nm.join(" und ") : `${nm.slice(0, -1).join(", ")} und ${nm[nm.length - 1]}`} ab.`, [head, scene, ...rows], abHint, idx.map((i) => pT(`S${SUBS[i]}`, mulV(E_AX[i], t.s[i]!))).join(", "), idx.map((i) =>
      W(`S${SUBS[i]}`, `S${SUBS[i]} liegt auf der ${AX[i]}-Achse bei ${fmN(t.s[i]!)}; die anderen Koordinaten sind 0.`, texPt(NAMES[i], mulV(E_AX[i], t.s[i]!))))));
  }
  steps.push({ ...step("Gib die Koordinatengleichung von E an.", [text("Die Spurpunkte hast du abgelesen."), ...ptsGiven(t), kgInput(t.E, kgSame(t.E))], `Die ${idx.length} Spurpunkte liefern die Achsenabschnittsform. Mit welchem Hauptnenner machst du die Brüche ganzzahlig?`, txtPl(t.E), fracWorked(t)), hintRetry: dotRetry(trPts(t)[idx[0]]!, `\\overrightarrow{OS_${idx[0] + 1}}`) });
  return { intro: [], steps, context: `ab${level}-${idx.length}` };
}
reg("ebene-bild-aus-bild", (r) => abGen(r, 1), (r) => abGen(r, 2), (r) => abGen(r, 3));

// ===========================================================================
// 10. ebene-bild-zuordnen

function eqOpt(E: Pl): string { return D$(texPl(E, "")); }
function zuGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  const t = level === 1 ? genTr(rng, { count: 3, mixed: false, half: false, max: 6 }) : level === 2 ? genTr(rng, { count: 3, mixed: true, half: false, max: 5 }) : genTr(rng, { count: 2, mixed: coin(rng), half: false, max: 4 });
  if (!t) return null;
  const scene0 = sceneTr(t, true);
  const scene = cleanFig(scene0);
  if (!scene) return null;
  const E = t.E;
  const have = [0, 1, 2].filter((i) => t.s[i] !== null);
  const cand = new Map<string, { E: Pl; msg: string }>();
  const add = (e: Pl, msg: string) => { const k = JSON.stringify(e); if (k !== JSON.stringify(E) && !cand.has(k) && e.n.some((x) => x !== 0)) cand.set(k, { E: e, msg }); };
  // Koeffizienten vertauscht (Achsen verwechselt)
  if (have.length === 3) {
    const [a, b] = pick(rng, [[0, 1], [1, 2], [0, 2]] as [number, number][]);
    const n = [...E.n] as V3; [n[a], n[b]] = [n[b], n[a]];
    add({ n, d: E.d }, `Dann läge der Spurpunkt auf der ${AX[a]}-Achse bei ${fmN(E.d / n[a])}; im Bild liegt er bei ${fmN(t.s[a]!)}.`);
  }
  // Spurpunkt-Koordinaten als Koeffizienten (Verwechslung Achsenabschnitt/Koeffizient)
  if (have.length === 3 && t.s.every((x) => x !== null)) {
    const n = t.s.map((x) => x as number) as V3;
    const d2 = lcm2(lcm2(Math.abs(n[0]), Math.abs(n[1])), Math.abs(n[2]));
    add({ n, d: d2 }, "Die Spurpunkte sind die Koordinaten, an denen die Ebene die Achsen schneidet – sie stehen nicht als Koeffizienten vor x₁, x₂, x₃.");
  }
  // Vorzeichen eines Koeffizienten
  const k = pick(rng, have);
  { const n = [...E.n] as V3; n[k] = -n[k]; add({ n, d: E.d }, `Dann läge der Spurpunkt auf der ${AX[k]}-Achse auf der anderen Seite des Ursprungs: bei ${fmN(-t.s[k]!)}.`); }
  // d halbiert/verdoppelt, wenn alle Koeffizienten gerade bzw. d verändern
  { const j = pick(rng, have.filter((x) => x !== k).length ? have.filter((x) => x !== k) : have);
    const d2 = E.d % 2 === 0 ? E.d / 2 : E.d * 2;
    add({ n: E.n, d: d2 }, `Dann läge der Spurpunkt auf der ${AX[j]}-Achse bei ${fmN(d2 / E.n[j])}, nicht bei ${fmN(t.s[j]!)}.`); }
  // Vorzeichen von d
  add({ n: E.n, d: -E.d }, "Dann lägen alle Spurpunkte auf der anderen Seite des Ursprungs.");
  // Koeffizient 0 ergänzt/entfernt
  if (have.length === 2) { const n = [...E.n] as V3; n[t.s.findIndex((x) => x === null)] = pick(rng, [1, -1, 2]); add({ n, d: E.d }, `Dann gäbe es einen Spurpunkt auf der ${AX[t.s.findIndex((x) => x === null)]}-Achse; im Bild fehlt er.`); }
  const wr = shuffle(rng, [...cand.values()]);
  if (level < 3) {
    if (wr.length < 3) return null;
    const ch = mixChoice(rng, { text: eqOpt(E) }, wr.slice(0, 3).map((w) => ({ text: eqOpt(w.E), message: w.msg, why: "Jeder abgelesene Spurpunkt muss die Gleichung erfüllen.", tag: "Spurpunkt passt nicht", rule: "Ein Spurpunkt S_i liegt auf der i-Achse und erfüllt n · x = d.", short: "Probe mit jedem Spurpunkt machen." })));
    return { intro: [], steps: [step("Welche Gleichung gehört zum Ebenenstück im Bild?", [text("Das Schrägbild zeigt ein Stück der Ebene E. Die Punkte S₁, S₂, S₃ liegen auf den Achsen."), scene, ch], "Setze jeden abgelesenen Spurpunkt in die Gleichungen ein. Bei welcher gehen alle 3 Proben auf?", txtPl(E), [
      W("Spurpunkte ablesen", "Zähle an den Achsen.", t.s.map((x, i) => (x === null ? "" : `S_{${i + 1}}\\colon\\ ${tn(x)}`)).filter(Boolean).join(",\\quad ")),
      W("Probe", "Jeder Spurpunkt erfüllt die Gleichung.", `\\begin{aligned}${have.map((i) => `S_{${i + 1}}\\colon\\ &${texDot(E.n, mulV(E_AX[i], t.s[i]!))}=${tn(E.d)}`).join("\\\\")}\\end{aligned}`),
    ])], context: `zu${level}` };
  }
  // Stufe 3: verschiedene Formen, Mehrfachauswahl
  const S = have.map((i) => mulV(E_AX[i], t.s[i]!) as V3);
  const P0 = S[0];
  const eNorm = (q: V3, n: readonly number[]) => D$(texNormalForm(q, n, { name: "E" }));
  const rA = { text: eqOpt(E), message: "Diese Koordinatengleichung beschreibt die Ebene im Bild: Beide Spurpunkte erfüllen sie.", why: "Setzt man einen Spurpunkt ein, geht die Gleichung auf.", short: "Beide Spurpunkte erfüllen diese Gleichung." };
  const rB = { text: eNorm(P0, E.n), message: "Diese Normalengleichung beschreibt die Ebene im Bild: Der Stützpunkt liegt in der Ebene und n steht senkrecht darauf.", why: "Der Stützvektor ist ein Spurpunkt der Ebene, der Normalenvektor passt zur Koordinatengleichung.", short: "Stützpunkt und Normalenvektor passen zur Ebene." };
  const bothRight = rng() < 0.25;
  const rights = bothRight ? [rA, rB] : [coin(rng) ? rA : rB];
  const wrongs: { text: string; message: string; why?: string; short?: string }[] = [];
  const addW = (txt: string, message: string, why?: string, short?: string) => { if (!rights.some((r) => r.text === txt) && !wrongs.some((w) => w.text === txt)) wrongs.push({ text: txt, message, why, short }); };
  for (const w of wr) {
    const sameN = isZeroV(crossV(w.E.n, E.n));
    if (!sameN && coin(rng)) addW(eNorm(S[S.length - 1], w.E.n), "Der Normalenvektor dieser Gleichung gehört zu einer anderen Ebene: Er steht nicht senkrecht auf der Ebene im Bild.", "Der Normalenvektor muss zur abgelesenen Ebene passen (bis auf einen Faktor).", "Vergleiche die Koeffizienten mit den abgelesenen Spurpunkten.");
    else addW(eqOpt(w.E), w.msg, "Jeder abgelesene Spurpunkt muss die Gleichung erfüllen.", "Probe mit jedem Spurpunkt machen.");
  }
  const off = P0.map((x) => x + 1) as unknown as V3;
  if (Math.abs(dotV(E.n, off) - E.d) > 1e-9) addW(eNorm(off, E.n), "Dieser Stützpunkt liegt nicht in der Ebene im Bild: Setze seine Koordinaten in die Koordinatengleichung ein.", "Der Stützvektor einer Normalengleichung muss ein Punkt der Ebene sein.", "Einen abgelesenen Spurpunkt als Stützpunkt wählen.");
  const picked = wrongs.slice(0, 5 - rights.length);
  if (picked.length < 5 - rights.length) return null;
  const ch = multiOf(rng, rights, picked);
  const miss = t.s.findIndex((x) => x === null);
  return { intro: [], steps: [step("Welche Gleichungen beschreiben das Ebenenstück im Bild?", [text(`Das Schrägbild zeigt ein Stück einer Ebene E; sie schneidet zwei Koordinatenachsen. Mehrere Antworten können richtig sein.`), scene, ch], `Setze die 2 abgelesenen Spurpunkte ein. Die Ebene schneidet die $x_${miss + 1}$-Achse nicht: Was bedeutet das für den Koeffizienten von $x_${miss + 1}$?`, txtPl(E), [
    W("Spurpunkte ablesen", `Die ${AX[miss]}-Achse wird nicht geschnitten.`, t.s.map((x, i) => (x === null ? "" : `S_{${i + 1}}\\colon\\ ${tn(x)}`)).filter(Boolean).join(",\\quad ")),
    W("Koordinatengleichung der Ebene", "Aus den beiden Spurpunkten (Achsenabschnittsform).", texPl(E)),
  ])], context: `zu3-${rights.length}` };
}
reg("ebene-bild-zuordnen", (r) => zuGen(r, 1), (r) => zuGen(r, 2), (r) => zuGen(r, 3));
void retry; void subV; void crossV; void isZeroV; void mt; void traces; void vT;
