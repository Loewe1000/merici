// Jahrgang 12/13 · Kapitel 10 (Datei c): konfint-gleichungen-aufstellen, konfint-grenzen-berechnen, konfint-naeherungsformel (10.4).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (nur importieren), util-k12-k10c.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceOpts, fml, retry, selGap, tableOf, text, wl, mt, type MOpt } from "./util-k12-k8";
import { step } from "./util-k12-k9a";
import { cl } from "./util-k12-k2c";
import { Z_TABLE, betaOfTable, confApprox, confWilson } from "./util-k12-k10";
import { choiceBalPick, mis } from "./util-k12-k10a";
import { nfx as nf, KCTX, bT, conceptStep, ctxH, edgeAll, edge, grid, ivTex, kSample, pT, pX, r3, zT, zX, pick, sample, shuffle, selTable, type Concept, type Draft } from "./util-k12-k10c";

const dT = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", ",");
const dX = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", "{,}");
const ZS = Z_TABLE.map((r) => r.z);

// ===========================================================================
// konfint-gleichungen-aufstellen

interface EqP { n: number; h: number; z: number }
const sqrtTex = (p: string, n: string): string => `\\sqrt{\\frac{${p}\\,(1-${p})}{${n}}}`;
/** Gleichung der unteren (+) bzw. oberen (−) Grenze als TeX */
function eqTex(q: EqP, side: "lo" | "hi", opt: { slotMarks?: boolean } = {}): string {
  void opt;
  const s = side === "lo" ? "+" : "-";
  return `p${s}${zX(q.z)}\\cdot ${sqrtTex("p", String(q.n))}=${pX(q.h)}`;
}
const sideName = (s: "lo" | "hi"): string => (s === "lo" ? "untere Grenze p₁" : "obere Grenze p₂");
const sideTexName = (s: "lo" | "hi"): string => (s === "lo" ? "p_{1}" : "p_{2}");
const MSG_SIGN: Record<"lo" | "hi", string> = {
  lo: "Bei der unteren Grenze p₁ liegt h am oberen Rand des Prognoseintervalls von p₁: Der Radius wird zu p₁ addiert.",
  hi: "Bei der oberen Grenze p₂ liegt h am unteren Rand des Prognoseintervalls von p₂: Der Radius wird von p₂ subtrahiert.",
};
function gaParams(rng: Rng, c: (typeof KCTX)[number], zs: number[] = ZS): EqP {
  return { n: pick(rng, [80, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000]), h: ctxH(rng, c), z: pick(rng, zs) };
}
function gaFm(q: EqP, side: "lo" | "hi"): Content {
  const sign = selGap(["+", "−"], side === "lo" ? 0 : 1, { [side === "lo" ? 1 : 0]: MSG_SIGN[side] });
  const nGap = nf(q.n, { mistakes: [mis(Math.sqrt(q.n), "Hier steht √n statt n: Unter der Wurzel steht der Stichprobenumfang n.", "Der Bruch unter der Wurzel heißt p(1 − p) : n.", "Setze den Stichprobenumfang ein.")].filter((m) => Math.abs(m.value - q.n) > 1e-9) });
  const hGap = nf(q.h, { mistakes: [mis(cl(1 - q.h, 6), "Hier steht 1 − h statt h: Rechts steht die relative Häufigkeit h.", "h ist die relative Häufigkeit der Stichprobe.", "Setze die relative Häufigkeit ein.")].filter((m) => Math.abs(m.value - q.h) > 1e-9) });
  return fml(["p\\;", sign, `\\;${zX(q.z)}\\cdot\\sqrt{\\frac{p\\,(1-p)}{`, nGap, "}}=", hGap]);
}
function gaS1(rng: Rng): Draft {
  const c = pick(rng, KCTX);
  const q = gaParams(rng, c);
  const first: "lo" | "hi" = rng() < 0.5 ? "lo" : "hi";
  const x = Math.round(q.h * q.n);
  const q2 = { ...q, h: cl(x / q.n, 6) };
  const intro = text(`${kSample(c, q.n, x)} Die Grenzen des Konfidenzintervalls zum Niveau ${bT(betaOfTable(q.z))} (z = ${zT(q.z)}) sind die Lösungen zweier Gleichungen für p. Es gilt h = ${pT(q2.h)}.`);
  const mk = (side: "lo" | "hi"): ReturnType<typeof step> => ({
    ...step(`Ergänze die Gleichung für die ${sideName(side)}.`, [gaFm(q2, side)],
      side === "lo" ? `Liegt p₁ links oder rechts von h = ${pT(q2.h)}? Und wo liegt h im Prognoseintervall von p₁?` : `Liegt p₂ links oder rechts von h = ${pT(q2.h)}? Und wo liegt h im Prognoseintervall von p₂?`,
      `p ${side === "lo" ? "+" : "−"} z · √(p(1 − p) : n) = h`,
      [wl("Gleichung", `Für die ${sideName(side)} muss h am ${side === "lo" ? "oberen" : "unteren"} Rand des Prognoseintervalls von ${side === "lo" ? "p₁" : "p₂"} liegen.`, `${sideTexName(side)}:\\;${eqTex(q2, side)}`)]),
    hintRetry: `Berechne h = ${x} : ${q.n} = ${pT(q2.h)}. Setze diesen Wert rechts in die Gleichung ein und prüfe das Vorzeichen.`,
  });
  const order: ("lo" | "hi")[] = first === "lo" ? ["lo", "hi"] : ["hi", "lo"];
  return { intro: [intro], steps: order.map(mk), context: `gl 1 ${c.id} ${q.n} ${q2.h} ${q.z} ${first}` };
}
const WHY: Record<"lo" | "hi", { ok: string[]; bad: { t: string; msg: string }[] }> = {
  lo: {
    ok: ["Für die untere Grenze p₁ liegt h am oberen Rand des Prognoseintervalls von p₁.", "p₁ ist kleiner als h: Zu p₁ muss man den Radius addieren, um h zu erreichen.", "h ist die obere Intervallgrenze des Prognoseintervalls zu p₁, also gilt p₁ + Radius = h."],
    bad: [
      { t: "Für die untere Grenze p₁ liegt h am unteren Rand des Prognoseintervalls von p₁.", msg: "Läge h am unteren Rand, wäre p₁ größer als h. Das ist bei der unteren Grenze nicht so." },
      { t: "Bei der unteren Grenze wird immer abgezogen, denn die Grenze ist der kleinere Wert.", msg: "Es kommt nicht auf den Namen der Grenze an, sondern auf die Lage von h im Prognoseintervall." },
      { t: "Beim Konfidenzintervall wird für beide Grenzen derselbe Radius addiert.", msg: "Für die obere Grenze wird der Radius subtrahiert; die Vorzeichen unterscheiden sich." },
      { t: "p₁ ist größer als h, deshalb muss man den Radius abziehen.", msg: "Die untere Grenze p₁ liegt links von h, sie ist kleiner als h." },
    ],
  },
  hi: {
    ok: ["Für die obere Grenze p₂ liegt h am unteren Rand des Prognoseintervalls von p₂.", "p₂ ist größer als h: Von p₂ muss man den Radius abziehen, um h zu erreichen.", "h ist die untere Intervallgrenze des Prognoseintervalls zu p₂, also gilt p₂ − Radius = h."],
    bad: [
      { t: "Für die obere Grenze p₂ liegt h am oberen Rand des Prognoseintervalls von p₂.", msg: "Läge h am oberen Rand, wäre p₂ kleiner als h. Das ist bei der oberen Grenze nicht so." },
      { t: "Bei der oberen Grenze wird immer addiert, denn die Grenze ist der größere Wert.", msg: "Es kommt nicht auf den Namen der Grenze an, sondern auf die Lage von h im Prognoseintervall." },
      { t: "Beim Konfidenzintervall wird für beide Grenzen derselbe Radius subtrahiert.", msg: "Für die untere Grenze wird der Radius addiert; die Vorzeichen unterscheiden sich." },
      { t: "p₂ ist kleiner als h, deshalb muss man den Radius addieren.", msg: "Die obere Grenze p₂ liegt rechts von h, sie ist größer als h." },
    ],
  },
};
function gaS2(rng: Rng): Draft {
  const c = pick(rng, KCTX);
  const q0 = gaParams(rng, c, ZS.filter((v) => v > 1));
  const x = Math.round(q0.h * q0.n);
  const q = { ...q0, h: cl(x / q0.n, 6) };
  const side: "lo" | "hi" = rng() < 0.5 ? "lo" : "hi";
  const other: "lo" | "hi" = side === "lo" ? "hi" : "lo";
  const intro = text(`${kSample(c, q.n, x)} Gesucht ist das Konfidenzintervall zum Niveau ${bT(betaOfTable(q.z))} (z = ${zT(q.z)}).`);
  const right = eqTex(q, side);
  const hUnder = `p${side === "lo" ? "+" : "-"}${zX(q.z)}\\cdot\\sqrt{\\frac{${pX(q.h)}\\cdot ${pX(cl(1 - q.h, 6))}}{${q.n}}}=${pX(q.h)}`;
  const bads: MOpt[] = [
    { text: `$${eqTex(q, other)}$`, ok: false, msg: `Das Vorzeichen gehört zur ${other === "lo" ? "unteren" : "oberen"} Grenze.` },
    { text: `$${hUnder}$`, ok: false, msg: "Unter der Wurzel steht p, nicht h: Man sucht ja gerade das unbekannte p." },
    { text: `$p${side === "lo" ? "+" : "-"}\\sqrt{\\frac{p\\,(1-p)}{${q.n}}}=${pX(q.h)}$`, ok: false, msg: `Der Faktor z = ${zT(q.z)} fehlt.` },
    { text: `$${pX(q.h)}${side === "lo" ? "+" : "-"}${zX(q.z)}\\cdot\\sqrt{\\frac{p\\,(1-p)}{${q.n}}}=p$`, ok: false, msg: "Rechts steht h und links p, nicht umgekehrt: h ist gegeben, p wird gesucht." },
  ];
  const c1 = choiceBalPick(rng, { text: `$${right}$`, ok: true }, bads, 3);
  const s1 = { ...step(`Welche Gleichung liefert die ${side === "lo" ? "untere" : "obere"} Grenze p${side === "lo" ? "₁" : "₂"} des Konfidenzintervalls?`, [c1.content],
    `Berechne zuerst h = ${x} : ${q.n}. Liegt dieses h am oberen oder am unteren Rand des Prognoseintervalls?`, `p ${side === "lo" ? "+" : "−"} z · √(p(1 − p) : n) = h`,
    [wl("Gleichung", `Die ${sideName(side)} ist die Lösung der Gleichung:`, `${sideTexName(side)}:\\;${right}`)]), hintRetry: `Unter der Wurzel steht das gesuchte p, nicht h. Mit p = h wird die linke Seite bei der ${side === "lo" ? "unteren" : "oberen"} Grenze ${side === "lo" ? "größer" : "kleiner"} als h.` };
  const rw = choiceBalPick(rng, WHY[side].ok.map((t): MOpt => ({ text: t, ok: true })), WHY[side].bad.map((b): MOpt => ({ text: b.t, ok: false, msg: b.msg })), 3);
  const s2 = step(`Warum steht in der Gleichung für die ${side === "lo" ? "untere" : "obere"} Grenze ein ${side === "lo" ? "Plus" : "Minus"}?`, [rw.content],
    `Bei h = ${pT(q.h)} und z = ${zT(q.z)}: Welcher Rand des Prognoseintervalls gehört zur ${side === "lo" ? "unteren" : "oberen"} Grenze?`, rw.ok.text,
    [wl("Begründung", rw.ok.text)]);
  const eqRows = shuffle(rng, [{ side: "lo" as const }, { side: "hi" as const }]);
  const opts = shuffle(rng, ["untere Grenze", "obere Grenze"]);
  const nm = (sd: "lo" | "hi"): string => (sd === "lo" ? "untere Grenze" : "obere Grenze");
  const s3 = step("Ordne beide Gleichungen den Grenzen des Konfidenzintervalls zu.", [labelled(eqRows.map((r) => eqTex(q, r.side))), selTable(["Gleichung", "gehört zur …"], opts, eqRows.map((r, i) => ({ label: `(${i + 1})`, ans: opts.indexOf(nm(r.side)), msgs: { [opts.indexOf(nm(r.side === "lo" ? "hi" : "lo"))]: MSG_SIGN[r.side] } })))],
    `Bei h = ${pT(q.h)}: Welche der beiden Gleichungen liefert die kleinere Grenze?`, `+ → p₁, − → p₂`,
    [wl("Zuordnen", "Das Plus gehört zur unteren, das Minus zur oberen Grenze.", `\\begin{aligned}p_{1}:\\;&${eqTex(q, "lo")}\\\\ p_{2}:\\;&${eqTex(q, "hi")}\\end{aligned}`)]);
  return { intro: [intro], steps: [s1, s2, s3], context: `gl 2 ${c.id} ${q.n} ${q.h} ${q.z} ${side}` };
}
// Fehlersuche
type ErrKind = "hUnder" | "swap" | "noSqrt" | "sqrtN" | "noZ";
const ERR_NAME: Record<ErrKind, string> = { hUnder: "h unter der Wurzel", swap: "Vorzeichen vertauscht", noSqrt: "Wurzel fehlt", sqrtN: "Wurzel im Nenner", noZ: "z fehlt" };
/** nummerierte Gleichungen als eine Formel (linksbündig) */
const labelled = (eqs: string[]): Content => ({ t: "math", tex: `\\begin{aligned}${eqs.map((e, i) => `\\lbl{(${i + 1})} && ${e}`).join("\\\\ ")}\\end{aligned}`, align: "left" });
function eqErr(q: EqP, side: "lo" | "hi", e: ErrKind): string {
  const s = side === "lo" ? "+" : "-";
  const o = side === "lo" ? "-" : "+";
  const z = zX(q.z), h = pX(q.h);
  switch (e) {
    case "hUnder": return `p${s}${z}\\cdot\\sqrt{\\frac{${h}\\cdot ${pX(cl(1 - q.h, 6))}}{${q.n}}}=${h}`;
    case "swap": return `p${o}${z}\\cdot ${sqrtTex("p", String(q.n))}=${h}`;
    case "noSqrt": return `p${s}${z}\\cdot\\frac{p\\,(1-p)}{${q.n}}=${h}`;
    case "sqrtN": return `p${s}${z}\\cdot\\sqrt{\\frac{p\\,(1-p)}{\\sqrt{${q.n}}}}=${h}`;
    default: return `p${s}${sqrtTex("p", String(q.n))}=${h}`;
  }
}
/** richtige Schreibweisen derselben Gleichung */
function eqOk(q: EqP, side: "lo" | "hi", form: number): string {
  if (form === 0) return eqTex(q, side);
  return `${pX(q.h)}=p${side === "lo" ? "+" : "-"}${zX(q.z)}\\cdot ${sqrtTex("p", String(q.n))}`;
}
function gaS3(rng: Rng): Draft {
  const c = pick(rng, KCTX);
  const q0 = { n: pick(rng, [200, 250, 300, 400, 500, 600, 800]), h: ctxH(rng, c), z: pick(rng, ZS.filter((v) => v > 1)) };
  const q = { ...q0, h: cl(Math.round(q0.h * q0.n) / q0.n, 6) };
  const side: "lo" | "hi" = rng() < 0.5 ? "lo" : "hi";
  const kOk = pick(rng, [1, 2]);
  const errs = sample(rng, ["hUnder", "swap", "noSqrt", "sqrtN", "noZ"] as ErrKind[], 4 - kOk);
  const items = shuffle(rng, [...Array.from({ length: kOk }, (_, i) => ({ tex: eqOk(q, side, i), err: null as ErrKind | null })), ...errs.map((e) => ({ tex: eqErr(q, side, e), err: e as ErrKind | null }))]);
  const intro = text(`${kSample(c, q.n, Math.round(q.h * q.n))} Gesucht ist die ${sideName(side)} des Konfidenzintervalls zum Niveau ${bT(betaOfTable(q.z))} (z = ${zT(q.z)}). Vier Gleichungen sind aufgestellt worden.`);
  const bad = items.map((x, i) => ({ ...x, i })).filter((x) => x.err);
  const mistakesMulti = (): { option: number; message: string }[] => items.map((x, i) => (x.err ? null : { option: i, message: "Diese Gleichung ist richtig: Das Vorzeichen, die Wurzel und alle Größen stimmen." })).filter((m): m is { option: number; message: string } => !!m);
  const choice: Content = { t: "choice", options: items.map((x) => `$${x.tex}$`), answer: bad.map((x) => x.i), multiple: true, mistakes: mistakesMulti() };
  const s1 = step("Welche Gleichungen sind fehlerhaft? Wähle alle aus.", [choice],
    `Vergleiche bei n = ${q.n} und z = ${zT(q.z)} die vier Gleichungen: Vorzeichen, Wurzel, Größen unter der Wurzel, Faktor z.`, `${bad.length} fehlerhaft`,
    [wl("Prüfen", `Richtig ist die Gleichung für die ${sideName(side)}:`, `${sideTexName(side)}:\\;${eqTex(q, side)}`, items.map((x, i) => `Gleichung ${i + 1}: ${x.err ? ERR_NAME[x.err] : "richtig"}`))]);
  const errOpts = shuffle(rng, bad.map((x) => ERR_NAME[x.err!]).concat(sample(rng, (Object.keys(ERR_NAME) as ErrKind[]).filter((e) => !bad.some((x) => x.err === e)).map((e) => ERR_NAME[e]), Math.max(0, 3 - bad.length))));
  const s2 = { ...step("Welcher Fehler steckt in jeder fehlerhaften Gleichung?", [labelled(bad.map((x) => x.tex)), selTable(["Gleichung", "Fehler"], errOpts, bad.map((x, k) => ({ label: `(${k + 1})`, ans: errOpts.indexOf(ERR_NAME[x.err!]), msgs: Object.fromEntries(errOpts.map((o, j) => [j, `Prüfe in dieser Gleichung: „${o}“ – trifft das zu?`] as [number, string]).filter((_, j) => j !== errOpts.indexOf(ERR_NAME[x.err!]))) })))],
    `Vergleiche jede Gleichung mit der richtigen für n = ${q.n} und z = ${zT(q.z)}: Was ist anders?`, bad.map((x) => ERR_NAME[x.err!]).join("; "),
    [wl("Fehlerarten", "Jede Gleichung wird Teil für Teil mit der richtigen verglichen.", undefined, bad.map((x, k) => `Gleichung ${k + 1}: ${ERR_NAME[x.err!]}`))]), hintRetry: `Gleichung (1) hat den Fehler „${ERR_NAME[bad[0].err!]}“. Prüfe die nächste Gleichung genauso.` };
  void [chooseOpts, tableOf];
  return { intro: [intro], steps: [s1, s2], context: `gl 3 ${c.id} ${q.n} ${q.h} ${q.z} ${side} ${errs.join("")}` };
}
const chooseOpts = choiceOpts;
export const gleichungenBlock: BlockDef = blk("konfint-gleichungen-aufstellen", (level, rng) => (level === 1 ? gaS1(rng) : level === 2 ? gaS2(rng) : gaS3(rng)));

// ===========================================================================
// konfint-grenzen-berechnen

const zTable = (): Content => tableOf([["Niveau β"], ["Faktor z"]], Z_TABLE.map((r) => [[`${txt(r.beta)} %`], [txt(r.z)]]));
const txt = (v: number): string => String(v).replace(".", ",");
interface GP { c: (typeof KCTX)[number]; n: number; x: number; h: number; z: number; w: { lo: number; hi: number }; a: { lo: number; hi: number } }
function gbParams(rng: Rng, minDev: number, nSet: number[]): GP {
  const c = pick(rng, KCTX);
  return retry(() => {
    const n = pick(rng, nSet);
    const h0 = ctxH(rng, c);
    const x = Math.round(h0 * n);
    const h = cl(x / n, 6);
    const z = pick(rng, ZS);
    const w = confWilson(h, n, z), a = confApprox(h, n, z);
    if (!edgeAll([w.lo, w.hi], 3)) return null;
    if (Math.abs(w.lo - a.lo) < minDev || Math.abs(w.hi - a.hi) < minDev) return null;
    if (w.lo < 0.02 || w.hi > 0.98) return null;
    return { c, n, x, h, z, w, a };
  });
}
function eqPair(g: GP): Content {
  return mt(`\\begin{aligned}p_{1}:&\\;p+${zX(g.z)}\\cdot ${sqrtTex("p", String(g.n))}=${pX(g.h)}\\\\ p_{2}:&\\;p-${zX(g.z)}\\cdot ${sqrtTex("p", String(g.n))}=${pX(g.h)}\\end{aligned}`);
}
function boundFields(g: GP, side: "lo" | "hi"): Content {
  const v = side === "lo" ? g.w.lo : g.w.hi, ap = side === "lo" ? g.a.lo : g.a.hi;
  const mk: Mistake[] = [mis(r3(ap), "Das ist die Näherungsformel h ± z · √(h(1 − h) : n). Hier sind die beiden Gleichungen zu lösen.", "Die Gleichung hat p unter der Wurzel; die Näherung ersetzt p durch h.", "Löse die Gleichung mit dem Gleichungslöser deines Geräts.")];
  return text(`${side === "lo" ? "p₁" : "p₂"} = `, nf(v, { round: 3, mistakes: mk }));
}
function boundWorked(g: GP, side: "lo" | "hi"): ReturnType<typeof wl> {
  const v = side === "lo" ? g.w.lo : g.w.hi;
  return wl(side === "lo" ? "Untere Grenze" : "Obere Grenze", `Der Gleichungslöser liefert die Lösung der Gleichung für ${side === "lo" ? "p₁" : "p₂"} (Startwert etwa h).`, `\\begin{aligned}${sideTexName(side)}:\\;&p${side === "lo" ? "+" : "-"}${zX(g.z)}\\cdot ${sqrtTex("p", String(g.n))}=${pX(g.h)}\\\\ &\\Rightarrow\\;${sideTexName(side)}\\approx ${dX(v, 3)}\\end{aligned}`);
}
function gbIntro(g: GP, z: boolean): Content {
  return text(`${kSample(g.c, g.n, g.x)} Das Konfidenzintervall wird zum Niveau ${bT(betaOfTable(g.z))} bestimmt${z ? " (z = " + zT(g.z) + ")" : ""}.`);
}
function zStep(g: GP, withTable: boolean): ReturnType<typeof step> {
  const wrong = [mis(betaOfTable(g.z), "Das ist das Niveau β. Gesucht ist der zugehörige Faktor z.", "Für β = 95,4 % gilt z = 2, für β = 95 % gilt z = 1,96.", "Schlage z zu diesem Niveau nach.")].filter((m) => Math.abs(m.value - g.z) > 1e-9);
  return step(`Welcher Faktor z gehört zum Niveau ${bT(betaOfTable(g.z))}?`, [text("z = ", nf(g.z, { mistakes: wrong }))],
    `Zum Niveau ${bT(betaOfTable(g.z))}: Welcher z-Wert steht in der Tabelle?`, zT(g.z), [wl("z wählen", `Zum Niveau ${bT(betaOfTable(g.z))} gehört z = ${zT(g.z)}.`)], withTable ? [zTable()] : undefined);
}
function gbS1(rng: Rng): Draft {
  const g = gbParams(rng, 0.002, [60, 80, 100, 150, 200, 250, 300, 400, 500, 600]);
  const intro = gbIntro(g, false);
  const s1 = zStep(g, true);
  const s2 = { ...step("Löse die Gleichung für die untere Grenze mit dem Gleichungslöser deines Geräts. Runde auf Tausendstel.", [eqPair(g), boundFields(g, "lo")],
    `Setze h = ${pT(g.h)} in die Gleichung mit n = ${g.n} ein. Welcher p-Wert liegt nahe bei h?`, `${dT(g.w.lo, 3)}`, [boundWorked(g, "lo")]), hintRetry: `Bei p = ${pT(g.h)} wäre p + Radius größer als ${pT(g.h)}. Die Lösung p₁ liegt deshalb unter h.` };
  const s3 = { ...step("Löse die Gleichung für die obere Grenze. Runde auf Tausendstel.", [eqPair(g), boundFields(g, "hi")],
    `Bei h = ${pT(g.h)}: Starte den Gleichungslöser mit p = ${pT(g.h)} in p − ${zT(g.z)} · √(p(1 − p) : ${g.n}) = ${pT(g.h)}.`, `${dT(g.w.hi, 3)}`, [boundWorked(g, "hi")]), hintRetry: `Bei p = ${pT(g.h)} wäre p − Radius kleiner als ${pT(g.h)}. Die Lösung p₂ liegt deshalb über h.` };
  return { intro: [intro], steps: [s1, s2, s3], context: `gb 1 ${g.c.id} ${g.n} ${g.h} ${g.z}` };
}
function gbS2(rng: Rng): Draft {
  const g = gbParams(rng, 0.003, [50, 60, 80, 100, 120, 150, 200, 300, 500]);
  const intro = gbIntro(g, false);
  const s1 = zStep(g, false);
  const s2 = { ...step("Bestimme die untere Grenze des Konfidenzintervalls. Runde auf Tausendstel.", [boundFields(g, "lo")],
    `Bei h = ${pT(g.h)}: Wird bei der unteren Grenze der Radius zu p addiert oder abgezogen?`, dT(g.w.lo, 3), [boundWorked(g, "lo")]), hintRetry: `Bei der unteren Grenze wird der Radius zu p addiert. Deshalb liegt p₁ unter h = ${pT(g.h)}.` };
  const s3 = { ...step("Bestimme die obere Grenze des Konfidenzintervalls. Runde auf Tausendstel.", [boundFields(g, "hi")],
    `Bei h = ${pT(g.h)}: Wird bei der oberen Grenze der Radius zu p addiert oder abgezogen?`, dT(g.w.hi, 3), [boundWorked(g, "hi")]), hintRetry: `Bei der oberen Grenze wird der Radius von p abgezogen. Deshalb liegt p₂ über h = ${pT(g.h)}.` };
  return { intro: [intro], steps: [s1, s2, s3], context: `gb 2 ${g.c.id} ${g.n} ${g.h} ${g.z}` };
}
function gbS3(rng: Rng): Draft {
  const g = gbParams(rng, 0.002, [150, 200, 260, 300, 400, 500, 800, 1000]);
  const lo = g.w.lo, hi = g.w.hi;
  const intro = text(`${kSample(g.c, g.n, g.x)} Das Niveau beträgt ${bT(betaOfTable(g.z))} (z = ${zT(g.z)}).`);
  const s1 = step("Bestimme das Konfidenzintervall für den Anteil in der Gesamtheit. Runde auf Tausendstel.", [text("von ", nf(lo, { round: 3, mistakes: [mis(r3(g.a.lo), "Das ist die Näherungsformel h ± z · √(h(1 − h) : n). Hier sind die beiden Gleichungen zu lösen.", "Die Gleichung hat p unter der Wurzel.", "Löse die Gleichung mit dem Gerät.")] }), " bis ", nf(hi, { round: 3, mistakes: [mis(r3(g.a.hi), "Das ist die Näherungsformel h ± z · √(h(1 − h) : n). Hier sind die beiden Gleichungen zu lösen.", "Die Gleichung hat p unter der Wurzel.", "Löse die Gleichung mit dem Gerät.")] }))],
    `Bei h = ${pT(g.h)} und z = ${zT(g.z)}: Welche beiden Gleichungen ergeben die Grenzen?`, `${dT(lo, 3)} bis ${dT(hi, 3)}`,
    [boundWorked(g, "lo"), boundWorked(g, "hi")]);
  const pc = (v: number) => `${dT(v * 100, 1)} %`;
  const okS: MOpt[] = [{ text: `In der Gesamtheit liegt der Anteil vermutlich zwischen ${pc(lo)} und ${pc(hi)}.`, ok: true }, { text: `Für die Gesamtheit sind Werte zwischen ${pc(lo)} und ${pc(hi)} plausibel.`, ok: true }, { text: `Werte von ${pc(lo)} bis ${pc(hi)} sind mit der Stichprobe verträglich.`, ok: true }];
  const badS: MOpt[] = [
    { text: `Zwischen ${pc(lo)} und ${pc(hi)} der befragten Personen haben in der Stichprobe zugestimmt.`, ok: false, msg: "In der Stichprobe ist der Anteil genau h. Das Intervall betrifft die Gesamtheit." },
    { text: `Die nächste Stichprobe ergibt sicher einen Anteil zwischen ${pc(lo)} und ${pc(hi)}.`, ok: false, msg: "Eine Aussage über die nächste Stichprobe macht das Prognoseintervall, nicht das Konfidenzintervall; und sicher ist nichts." },
    { text: `In der Gesamtheit liegt der Anteil sicher zwischen ${pc(lo)} und ${pc(hi)}.`, ok: false, msg: "Sicher ist das nicht: Das Intervall überdeckt den wahren Anteil nur mit der Sicherheitswahrscheinlichkeit." },
    { text: `Der Anteil in der Gesamtheit beträgt genau ${pc((lo + hi) / 2)}.`, ok: false, msg: "Das Intervall gibt einen Bereich an, keinen genauen Wert." },
    { text: `Jeder Wert außerhalb von ${pc(lo)} bis ${pc(hi)} ist für die Gesamtheit sicher unmöglich.`, ok: false, msg: "Auch Werte knapp außerhalb sind nicht sicher ausgeschlossen: Das Niveau ist kleiner als 100 %." },
  ];
  const c2 = choiceBalPick(rng, okS, badS, 3);
  const s2 = step("Welche Aussage über die Gesamtheit ist richtig formuliert?", [c2.content], `Bei ${g.n} befragten Personen: Sagt das Intervall etwas über die Stichprobe oder über die Gesamtheit?`, c2.ok.text,
    [wl("Deuten", "Das Konfidenzintervall sagt, welche Werte des Anteils in der Gesamtheit mit der Stichprobe verträglich sind.")]);
  // Symmetrieprobe
  const sym = retry(() => {
    const n = pick(rng, [200, 300, 400, 500, 800]);
    const h0 = cl(0.08 + Math.floor(rng() * 13) / 100, 2);
    const z = pick(rng, [1.64, 1.96, 2, 2.58]);
    const w0 = confWilson(h0, n, z);
    const w1 = confWilson(cl(1 - h0, 6), n, z);
    if (!edgeAll([w0.lo, w0.hi], 3) || !edge(w1.lo, 3)) return null;
    if (r3(1 - r3(w0.hi)) !== r3(w1.lo)) return null;
    return { n, h0, z, w0, w1 };
  });
  const s3 = { ...step(`Für n = ${sym.n} und z = ${zT(sym.z)} liefert das Gerät bei h = ${pT(sym.h0)} das Konfidenzintervall ${dT(r3(sym.w0.lo), 3)} bis ${dT(r3(sym.w0.hi), 3)}. Bestimme die untere Grenze für h = ${pT(cl(1 - sym.h0, 6))}.`,
    [text("untere Grenze = ", nf(r3(sym.w1.lo), { mistakes: [mis(r3(sym.w0.lo), "Das ist die untere Grenze zu h = " + pT(sym.h0) + ". Hier ist die Symmetrie am Wert 0,5 zu nutzen.", "Spiegelt man h an 0,5, spiegeln sich auch die Grenzen, und aus unten wird oben.", "Spiegle die obere Grenze am Wert 0,5.")] }))],
    `Bei h = ${pT(sym.h0)} und n = ${sym.n}: Wie hängen die Grenzen zu h und zu ${pT(cl(1 - sym.h0, 6))} zusammen?`, dT(r3(sym.w1.lo), 3),
    [wl("Symmetrie", "Spiegelt man h an 0,5, spiegelt sich das Intervall: Die untere Grenze zu 1 − h ist 1 minus die obere Grenze zu h.", `\\begin{aligned}p_{1}(1-h)&=1-p_{2}(h)\\\\ &=1-${dX(r3(sym.w0.hi), 3)}=${dX(r3(sym.w1.lo), 3)}\\end{aligned}`)]), hintRetry: `Die obere Grenze zu h = ${pT(sym.h0)} ist ${dT(r3(sym.w0.hi), 3)}. Spiegle sie an 0,5, also rechne 1 minus diesen Wert.` };
  void [ivTex, grid];
  return { intro: [intro], steps: [s1, s2, s3], context: `gb 3 ${g.c.id} ${g.n} ${g.h} ${g.z} ${sym.n} ${sym.h0}` };
}
export const grenzenBlock: BlockDef = blk("konfint-grenzen-berechnen", (level, rng) => (level === 1 ? gbS1(rng) : level === 2 ? gbS2(rng) : gbS3(rng)));

// ===========================================================================
// konfint-naeherungsformel

const NI_N = [25, 100, 400, 1600];
const NI_H = [0.5, 0.2, 0.8, 0.1, 0.9];
function nfS1(rng: Rng): Draft {
  const c = pick(rng, KCTX.filter((k) => k.h[1] - k.h[0] >= 0.4));
  const { n, z, h } = retry(() => {
    const n0 = pick(rng, NI_N), z0 = pick(rng, [1, 2, 3]), h0 = pick(rng, NI_H);
    if (Math.abs(h0 * n0 - Math.round(h0 * n0)) > 1e-9) return null;
    return h0 - z0 * Math.sqrt((h0 * (1 - h0)) / n0) >= 0 && h0 + z0 * Math.sqrt((h0 * (1 - h0)) / n0) <= 1 ? { n: n0, z: z0, h: h0 } : null;
  });
  const r = cl(z * Math.sqrt((h * (1 - h)) / n), 6);
  const lo = cl(h - r, 6), hi = cl(h + r, 6);
  const x = Math.round(h * n);
  const intro = text(`${kSample(c, n, x)} Berechne das Konfidenzintervall mit der Näherungsformel h ± z · √(h(1 − h) : n) für z = ${zT(z)}.`);
  const s1 = { ...step("Berechne den Radius r = z · √(h(1 − h) : n).", [text("r = ", nf(r, { mistakes: [mis(cl(Math.sqrt((h * (1 - h)) / n), 6), "Das ist nur die Wurzel; der Faktor z fehlt noch.", "Der Radius ist z mal die Wurzel.", "Multipliziere mit z.")].filter((m) => z !== 1 && Math.abs(m.value - r) > 1e-9) }))],
    `Setze h = ${pT(h)}, n = ${n} und z = ${zT(z)} ein. Welche Wurzel bleibt dann zu ziehen?`, dT(r, 4),
    [wl("Radius", `Mit h = ${pT(h)}, n = ${n} und z = ${zT(z)}:`, `r=${zX(z)}\\cdot\\sqrt{\\frac{${pX(h)}\\cdot ${pX(cl(1 - h, 6))}}{${n}}}=${pX(r)}`)]), hintRetry: `Berechne zuerst h · (1 − h) : n = ${pT(h)} · ${pT(cl(1 - h, 6))} : ${n} = ${pT(cl((h * (1 - h)) / n, 6))}. Daraus die Wurzel, dann mal z = ${zT(z)}.` };
  const s2 = { ...step("Gib das Konfidenzintervall an: von … bis …", [text("von ", nf(lo), " bis ", nf(hi))], `Mit h = ${pT(h)}: Wie weit liegen die Grenzen unter und über h?`, `${dT(lo, 4)} bis ${dT(hi, 4)}`,
    [wl("Intervall", "Die Näherung ist symmetrisch um h.", `\\begin{aligned}h\\pm r&=\\bigl[${pX(h)}-${pX(r)}{;}\\,${pX(h)}+${pX(r)}\\bigr]\\\\ &=\\bigl[${pX(lo)}{;}\\,${pX(hi)}\\bigr]\\end{aligned}`)]), hintRetry: `Der Radius ist ${dT(r, 4)}. Ziehe ihn von h = ${pT(h)} ab und addiere ihn.` };
  const cs = nfConcept(rng, h, n, z);
  return { intro: [intro], steps: [s1, s2, conceptStep(rng, cs)], context: `nf 1 ${c.id} ${n} ${z} ${h}` };
}
function nfConcept(rng: Rng, h: number, n: number, z: number): Concept {
  const pool: Concept[] = [
    { q: "Was steht unter der Wurzel der Näherungsformel?", ok: ["$\\frac{h\\,(1-h)}{n}$"], bad: [{ t: "$\\frac{p\\,(1-p)}{n}$", msg: "p ist unbekannt. Die Näherung ersetzt es durch die bekannte relative Häufigkeit h." }, { t: "$\\frac{h\\,(1-h)}{\\sqrt{n}}$", msg: "Unter der Wurzel steht der Bruch mit n, nicht mit √n." }, { t: "$h\\,(1-h)\\cdot n$", msg: "n steht im Nenner: Mit größerem n wird das Intervall schmaler." }], hint: `Nach der Stichprobe kennst du h = ${pT(h)} und n = ${n}. Welche Größe steht in der Formel unter der Wurzel?`, why: "In der Näherung steht h statt p unter der Wurzel, denn h ist bekannt.", formula: "r=z\\cdot\\sqrt{\\frac{h\\,(1-h)}{n}}" },
    { q: "Wie steht die Näherung zu den Lösungen der beiden Gleichungen?", ok: ["Sie ersetzt p unter der Wurzel durch h und ist daher nur eine Näherung.", "Sie liefert fast dieselben Grenzen, weil h das unbekannte p ersetzt.", "Sie ist eine Näherung: Statt p steht in ihr die Größe h unter der Wurzel."], bad: [{ t: "Sie liefert immer genau dieselben Grenzen wie die beiden Gleichungen.", msg: "Die Gleichungen enthalten p unter der Wurzel, die Näherung h: Die Werte unterscheiden sich meist leicht." }, { t: "Sie ist die exakte Lösung und braucht deshalb keinen Gleichungslöser mehr.", msg: "Exakt sind nur die Lösungen der beiden Gleichungen." }, { t: "Sie liefert immer ein viel breiteres Intervall, bei jedem n und jedem h.", msg: "Die Abweichung ist meist klein, bei großem n kaum sichtbar." }, { t: "Sie gilt nur für h = 0,5 und darf sonst nicht benutzt werden.", msg: "Sie lässt sich für jedes h berechnen; sie ist nur nicht überall gleich genau." }], hint: `Vergleiche bei n = ${n} und z = ${zT(z)} die Formel mit den Gleichungen: Was steht jeweils unter der Wurzel?`, why: "Die Näherungsformel setzt h statt p unter die Wurzel; die Lösungen der Gleichungen sind etwas anders." },
    { q: `Wo liegt der Mittelpunkt des Intervalls, das die Näherungsformel liefert?`, ok: [`Bei h = ${pT(h)}, denn man rechnet h ± r.`, `Genau bei der relativen Häufigkeit h = ${pT(h)}.`], bad: [{ t: "Bei der unbekannten Wahrscheinlichkeit p.", msg: "p ist unbekannt und kann nicht in die Formel eingehen." }, { t: "Bei h + r, denn das ist die obere Grenze.", msg: "Die obere Grenze ist nicht der Mittelpunkt." }, { t: `Bei ${pT(cl(1 - h, 6))}, denn dort liegt das Gegenereignis.`, msg: "Die Formel rechnet h ± r, der Mittelpunkt ist h selbst." }], hint: `Von welchem Wert ${pT(h)} aus wird der Radius nach beiden Seiten abgetragen?`, why: "Die Näherung rechnet h ± r: Der Mittelpunkt ist h." },
  ];
  return pick(rng, pool);
}
function nfS2(rng: Rng): Draft {
  const g = retry(() => {
    const c = pick(rng, KCTX);
    const n = pick(rng, [100, 150, 200, 250, 300, 400, 500, 600]);
    const x = Math.round(ctxH(rng, c) * n);
    const h = cl(x / n, 6);
    const z = pick(rng, ZS);
    const a = confApprox(h, n, z), w = confWilson(h, n, z);
    if (!edge(a.r, 4) || !edgeAll([a.lo, a.hi, w.lo, w.hi], 3)) return null;
    if (r3(a.lo) === r3(w.lo)) return null;
    if (a.lo < 0.02 || a.hi > 0.98) return null;
    return { c, n, x, h, z, a, w };
  });
  const { c, n, x, h, z, a, w } = g;
  const r05 = z * 0.5 / Math.sqrt(n);
  const intro = text(`${kSample(c, n, x)} Das Niveau ist ${bT(betaOfTable(z))} (z = ${zT(z)}).`);
  const s1 = { ...step("Berechne den Radius r der Näherungsformel h ± z · √(h(1 − h) : n). Runde auf Zehntausendstel.", [text("r = ", nf(a.r, { round: 4, mistakes: [mis(r05, "Unter der Wurzel steht h(1 − h), nicht 0,25.", "Der Wert 0,25 = 0,5 · 0,5 gilt nur für h = 0,5.", "Setze h ein.")] }))],
    `Mit h = ${pT(h)} und n = ${n}: Wie groß ist h(1 − h) : n?`, dT(a.r, 4),
    [wl("Radius", `Mit h = ${pT(h)}, n = ${n} und z = ${zT(z)}:`, `r=${zX(z)}\\cdot\\sqrt{\\frac{${pX(h)}\\cdot ${pX(cl(1 - h, 6))}}{${n}}}\\approx ${dX(a.r, 4)}`)]), hintRetry: `Berechne zuerst h · (1 − h) : n = ${pT(h)} · ${pT(cl(1 - h, 6))} : ${n} = ${pT(cl((h * (1 - h)) / n, 6))}. Daraus die Wurzel, dann mal z = ${zT(z)}.` };
  const s2 = { ...step("Gib das Konfidenzintervall der Näherung an. Runde auf Tausendstel.", [text("von ", nf(a.lo, { round: 3, mistakes: [mis(r3(h - r05), "Unter der Wurzel steht h(1 − h), nicht 0,25.", "Der Wert 0,25 gilt nur für h = 0,5.", "Setze h in die Wurzel ein.")] }), " bis ", nf(a.hi, { round: 3, mistakes: [mis(r3(h + r05), "Unter der Wurzel steht h(1 − h), nicht 0,25.", "Der Wert 0,25 gilt nur für h = 0,5.", "Setze h in die Wurzel ein.")] }))],
    `Rechne zuerst h − r mit h = ${pT(h)}. Welchen Wert erhältst du?`, `${dT(a.lo, 3)} bis ${dT(a.hi, 3)}`,
    [wl("Intervall", "Radius vom Mittelpunkt h aus abtragen:", `h\\pm z\\cdot\\sqrt{\\frac{h\\,(1-h)}{n}}\\approx ${ivTex(a.lo, a.hi)}`)]), hintRetry: `Der Radius ist ${dT(a.r, 4)}. Ziehe ihn von h = ${pT(h)} ab und addiere ihn.` };
  const diff = cl(Math.abs(r3(a.lo) - r3(w.lo)), 3);
  const s3 = { ...step(`Die Lösung der Gleichungen (Gerät) ergibt die Grenzen ${dT(r3(w.lo), 3)} und ${dT(r3(w.hi), 3)}. Um wie viel unterscheiden sich die unteren Grenzen? Rechne mit den gerundeten Werten.`, [text("Unterschied = ", nf(diff))],
    `Die Lösung liefert ${dT(r3(w.lo), 3)}. Welche untere Grenze hat die Näherung aus Schritt 2?`, dT(diff, 3),
    [wl("Unterschied", "Die kleinere untere Grenze wird von der größeren abgezogen.", `\\bigl|${dX(r3(a.lo), 3)}-${dX(r3(w.lo), 3)}\\bigr|=${dX(diff, 3)}`)]), hintRetry: `Die untere Grenze der Näherung aus Schritt 2 ist ${dT(r3(a.lo), 3)}. Subtrahiere die kleinere der beiden unteren Grenzen von der größeren.` };
  return { intro: [intro], steps: [s1, s2, s3], context: `nf 2 ${c.id} ${n} ${h} ${z}` };
}
function nfS3(rng: Rng): Draft {
  const dev = (n: number, h: number, z: number): number => { const a = confApprox(h, n, z), w = confWilson(h, n, z); return Math.max(Math.abs(a.lo - w.lo), Math.abs(a.hi - w.hi)); };
  const g = retry(() => {
    const c = pick(rng, KCTX);
    const cands = [0.05, 0.06, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.75, 0.8, 0.85, 0.9, 0.92].filter((v) => v >= c.h[0] - 1e-9 && v <= c.h[1] + 1e-9);
    if (!cands.length) return null;
    const n = pick(rng, [30, 40, 50, 60, 80, 100, 120]);
    const h = pick(rng, cands);
    if (Math.abs(h * n - Math.round(h * n)) > 1e-9) return null;
    const z = pick(rng, [1.96, 2, 2.58]);
    const a = confApprox(h, n, z), w = confWilson(h, n, z);
    if (!edgeAll([a.lo, a.hi, w.lo, w.hi], 3) || a.lo < 0.005) return null;
    return { c, n, h, z, a, w };
  });
  const { c, n, h, z, a, w } = g;
  const side: "lo" | "hi" = rng() < 0.5 ? "lo" : "hi";
  const lo = Math.max(0, a.lo);
  void lo;
  const intro = text(`${kSample(c, n, Math.round(h * n))} Es gilt h = ${pT(h)}. Das Niveau ist ${bT(betaOfTable(z))} (z = ${zT(z)}). Die Gleichungen liefern am Gerät die Grenzen ${dT(r3(w.lo), 3)} und ${dT(r3(w.hi), 3)}.`);
  const s1 = { ...step("Berechne mit der Näherungsformel das Konfidenzintervall. Runde auf Tausendstel.", [text("von ", nf(a.lo, { round: 3 }), " bis ", nf(a.hi, { round: 3 }))],
    `Mit h = ${pT(h)} und n = ${n}: Wie groß ist der Radius bei z = ${zT(z)}?`, `${dT(a.lo, 3)} bis ${dT(a.hi, 3)}`,
    [wl("Näherung", "Radius vom Mittelpunkt h aus abtragen:", `h\\pm z\\cdot\\sqrt{\\frac{h\\,(1-h)}{n}}\\approx ${ivTex(a.lo, a.hi)}`)]), hintRetry: `Der Radius ist z · √(h(1 − h) : n) ≈ ${dT(a.r, 4)}. Trage ihn von h = ${pT(h)} nach unten und oben ab.` };
  const dd = cl(Math.abs((side === "lo" ? r3(a.lo) - r3(w.lo) : r3(a.hi) - r3(w.hi))), 3);
  const s2 = { ...step(`Um wie viel unterscheiden sich die ${side === "lo" ? "unteren" : "oberen"} Grenzen von Näherung und Gleichungen? Rechne mit den gerundeten Werten.`, [text("Unterschied = ", nf(dd))],
    `Bei n = ${n}: Welche der beiden ${side === "lo" ? "unteren" : "oberen"} Grenzen ist größer?`, dT(dd, 3),
    [wl("Unterschied", `Beide ${side === "lo" ? "unteren" : "oberen"} Grenzen werden verglichen.`, `\\bigl|${dX(side === "lo" ? r3(a.lo) : r3(a.hi), 3)}-${dX(side === "lo" ? r3(w.lo) : r3(w.hi), 3)}\\bigr|=${dX(dd, 3)}`)]), hintRetry: side === "lo" ? `Die untere Grenze der Näherung ist ${dT(r3(a.lo), 3)}, die der Gleichungen ${dT(r3(w.lo), 3)}. Subtrahiere die kleinere von der größeren.` : `Die obere Grenze der Näherung ist ${dT(r3(a.hi), 3)}, die der Gleichungen ${dT(r3(w.hi), 3)}. Subtrahiere die kleinere von der größeren.` };
  // Vergleich zweier Fälle
  const cmp = retry(() => {
    const mk = () => ({ n: pick(rng, [30, 50, 80, 150, 400, 1000, 2000]), h: pick(rng, [0.05, 0.1, 0.2, 0.3, 0.5]), z: pick(rng, [1.96, 2]) });
    const A = mk(), B = mk();
    const dA = dev(A.n, A.h, A.z), dB = dev(B.n, B.h, B.z);
    if (A.n === B.n && A.h === B.h) return null;
    if (Math.max(dA, dB) < 1.6 * Math.min(dA, dB) || Math.max(dA, dB) < 0.002) return null;
    return { A, B, dA, dB };
  });
  const better = cmp.dA < cmp.dB ? "A" : "B";
  const fmtCase = (t: { n: number; h: number; z: number }): string => `n = ${t.n}, h = ${pT(t.h)}`;
  const opts = ["Fall A", "Fall B"].map((t) => ({ t }));
  const s3 = { ...step(`Fall A: ${fmtCase(cmp.A)}. Fall B: ${fmtCase(cmp.B)}. In welchem Fall passen Näherung und exakte Grenzen besser zusammen?`,
    [choiceOpts(rng, opts.map((o): MOpt => ({ text: o.t, ok: o.t === `Fall ${better}`, msg: "Die Näherung ist gut bei großem n und h nicht zu nah an 0 oder 1. Prüfe n und h in beiden Fällen." })), false, true)],
    `n = ${cmp.A.n}, h = ${pT(cmp.A.h)} und n = ${cmp.B.n}, h = ${pT(cmp.B.h)}: Wo sind n · h und n · (1 − h) größer?`, `Fall ${better}`,
    [wl("Vergleich", "Die Näherung ist besser, wenn n größer ist und h weiter von 0 und 1 entfernt liegt.", undefined, [`Fall A: größte Abweichung der Grenzen ${dT(cmp.dA, 4)}`, `Fall B: größte Abweichung der Grenzen ${dT(cmp.dB, 4)}`])]), hintRetry: `Für Fall A ist n · h = ${pT(cl(cmp.A.n * cmp.A.h, 3))} und n · (1 − h) = ${pT(cl(cmp.A.n * (1 - cmp.A.h), 3))}. Vergleiche mit den Werten von Fall B.` };
  // Mehrfachauswahl: wo ist die Näherung gut
  const pairs = retry(() => {
    const cand: { n: number; h: number; good: boolean }[] = [];
    for (const [n, h] of sample(rng, [[400, 0.5], [30, 0.1], [2000, 0.3], [50, 0.05], [1000, 0.1], [100, 0.5], [40, 0.2], [600, 0.25], [25, 0.08], [1500, 0.04], [80, 0.15], [300, 0.5]] as [number, number][], 5)) {
      const d = dev(n, h, 1.96);
      if (d < 0.004) cand.push({ n, h, good: true });
      else if (d > 0.007) cand.push({ n, h, good: false });
      else return null;
    }
    const k = cand.filter((x) => x.good).length;
    return k >= 1 && k <= 3 ? cand : null;
  });
  const fmtP = (t: { n: number; h: number }): string => `n = ${t.n}, h = ${pT(t.h)}`;
  const s4 = step("Für z = 1,96: Bei welchen Werten liefert die Näherung Grenzen, die höchstens 0,004 von den exakten abweichen? Wähle alle aus.",
    [{ t: "choice", options: pairs.map(fmtP), answer: pairs.flatMap((t, i) => (t.good ? [i] : [])), multiple: true, mistakes: pairs.map((t, i) => { const m = Math.min(t.n * t.h, t.n * (1 - t.h)); return { option: i, message: t.good ? `Hier sind n · h und n · (1 − h) groß (der kleinere Wert ist ${pT(m)}): Die Näherung ist gut.` : `Hier ist der kleinere der Werte n · h und n · (1 − h) nur ${pT(m)}: Die Näherung weicht stärker ab.` }; }) }],
    `Nimm n = ${pairs[0].n} und h = ${pT(pairs[0].h)}: Wie groß sind n · h und n · (1 − h)?`, `${pairs.filter((t) => t.good).length} Werte`,
    [wl("Abweichung", "Die Näherung ist gut, wenn n · h und n · (1 − h) groß sind.", undefined, pairs.map((t) => `${fmtP(t)}: ${t.good ? "gut" : "ungenau"}`))]);
  return { intro: [intro], steps: [s1, s2, s3, s4], context: `nf 3 ${n} ${h} ${z} ${side} ${cmp.A.n}${cmp.B.n}` };
}
export const naeherungBlock: BlockDef = blk("konfint-naeherungsformel", (level, rng) => (level === 1 ? nfS1(rng) : level === 2 ? nfS2(rng) : nfS3(rng)));
void [selGap, text, mt];
