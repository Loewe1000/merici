// Klasse 11 · Kapitel 3 Ganzrationale Funktionen (3.4–3.6, Streifzug Polynomdivision)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP3.md.
// Mehrschrittig: je Schritt eigene Prüfung, eigener Tipp, eigene typische Fehler. Kein Taschenrechner (außer ansatz-kubisch/-sachkontext).

import { keyLike, keyless, lgsTex } from "@schule/luecken/src/content/helpers";
import { arch, curveProfile, throwPath, type ThrowOpts } from "@schule/luecken/src/content/sketchkit";
import { m, texNum } from "@schule/luecken/src/content/math";

/** Klartext-Term („3x²“, „−2x“) als TeX für Lösungstexte */
const SUPS: Record<string, string> = { "²": "2", "³": "3", "⁴": "4", "⁵": "5" };
const texOf = (s: string) => s.replace(/−/g, "-").replace(/[²³⁴⁵]/g, (c) => `^${SUPS[c]}`);
import type { BlockDef, Content, Inline, MathContent, Mistake, Pt, Rng, SelectGap, SketchContent, SketchItem } from "../types";
import { multiChoice, quota } from "./util-common";
import { add, at, degree, divideLinear, fromRoots, mul, polyTex, scale, sub, trim, type Poly } from "./util-k11-poly";
import {
  blk, coin, eq, factorsInput, factorsText, fmt, fmtP, lf, linEqInput, linEqTex, linEqText,
  lm, lmPairs, mis, misSel, nn, pick, polyCoord, polyText, polyWin, pt, r6, randInt, retry, sample, sel, shuffle, step, sup, text, tf, WF, wl,
  type Draft, factoredTex, polyInput,
} from "./util-k11-k3b";

export const k11NullstellenBlocks: BlockDef[] = [];

// ---------------------------------------------------------------------------
// Sachskizzen (Phase 2): zählen nicht zum Fingerabdruck (keyless), ohne Koordinaten an Scheitel, Fußpunkt, Mess- und Landepunkt

/** Wurfbahn maßstäblich (Abwurf bei x = 0); flache Bahnen überhöht – das steht dann im Bild */
function wurfBahn(start: number, apex: [number, number], o: Omit<ThrowOpts, "size">): SketchContent {
  const [ax, ay] = apex, land = ax + Math.sqrt(ay / ((ay - start) / ax ** 2));
  const f = ay / land >= 0.3 ? 1 : Math.min(5, Math.ceil(0.45 / (ay / land)));
  const sk = throwPath({ ...o, size: { start: start * f, apex: [ax, ay * f] } });
  // Hinweis unter dem Boden links (oben rechts drängte er sich auf dem Handy an Messpunkte und Achse)
  return f === 1 ? sk : { ...sk, items: [...sk.items, { k: "text", at: [0.1, -0.4], text: `Höhe ${f}-fach überhöht`, place: "se", color: "muted" }] };
}
/** Wurfbahn h(x) = −a(x − p)(x − q) mit p < 0 < q, Abwurf bei x = 0 (Achsen ohne Zahlen) */
function wurfSkizze(a: number, p: number, q: number, o: { axes: [string, string]; start?: string | true; marks?: { x: number; label: string }[]; landing?: boolean }): Content {
  const sk = wurfBahn(r6(a * -p * q), [(p + q) / 2, a * ((q - p) / 2) ** 2], { axes: o.axes, start: o.start ?? true, landing: o.landing === false ? undefined : true, marks: o.marks });
  if (o.landing !== false) return keyless(sk);
  // Landepunkt gesucht: Bahn endet vor dem Boden (sonst ließe sich die Wurfweite mit dem Abstand der Messpunkte abmessen)
  const lastMark = Math.max(0, ...sk.items.map((it) => (it.k === "mark" ? it.at[0] : 0)));
  const items = sk.items.map((it): SketchItem => {
    if (it.k !== "curve" || !it.through || it.through.length !== 3) return it;
    const [[xs, ys], [xv, yv], [xl]] = it.through;
    // mindestens bis kurz hinter den letzten Messpunkt, höchstens bis 75 % des Abstiegs
    const ka = (yv - ys) / (xv - xs) ** 2, xEnd = Math.min(xl - 0.2, Math.max(lastMark + 0.3, Math.min(xv + (xl - xv) * 0.75, Math.max(xv + (xl - xv) * 0.6, lastMark + 0.6))));
    const through = Array.from({ length: 25 }, (_, i): Pt => { const x = xs + ((xEnd - xs) * i) / 24; return [x, yv - ka * (x - xv) ** 2]; });
    return { k: "curve", through, thick: true };
  });
  return keyless({ ...sk, items });
}
/** Parabelbogen (Brücke, Tunnel, Tor …): Breite und Höhe beschriftet, Achsen mit Ursprung in der Mitte; außerhalb des zeichenbaren Seitenverhältnisses mit Hinweis */
function bogenSkizze(bridge: boolean, span: number, rise: number, unit = "m"): Content {
  const r = (6.8 * rise) / span, scaled = r >= 0.9 && r <= 6;
  const sk = arch({ kind: bridge ? "bridge" : "hall", size: [span, rise], span: `${fmt(span)} ${unit}`, rise: `${fmt(rise)} ${unit}`, axes: "center", axisLabels: ["x", "y"], vertex: "S", foot: "F" });
  return keyless(scaled ? sk : { ...sk, items: [...sk.items, { k: "text", at: [0.2, sk.height - 0.1], text: "nicht maßstäblich", place: "se", color: "muted" }] });
}
/**
 * Zuschnitt a × b (a senkrecht, b waagerecht) flach von oben: Eckquadrate der Seite x schraffiert (werden abgeschnitten),
 * Faltlinien gestrichelt, außen die Gesamtmaße und die Restlängen b − 2x und a − 2x als Maßpfeile; x ohne Wert.
 */
function zuschnitt(a: number, b: number): Content {
  const s = 7 / Math.max(a, b), W = b * s, H = a * s, X = (Math.min(a, b) / 5) * s, o: Pt = [1.3, 1.3];
  const P = (x: number, y: number): Pt => [o[0] + x, o[1] + y];
  const corners: Pt[] = [P(0, 0), P(W - X, 0), P(W - X, H - X), P(0, H - X)];
  const items: SketchItem[] = [
    { k: "poly", points: [P(X, 0), P(W - X, 0), P(W - X, X), P(W, X), P(W, H - X), P(W - X, H - X), P(W - X, H), P(X, H), P(X, H - X), P(0, H - X), P(0, X), P(X, X)], fill: "g1" },
    ...corners.map((c): SketchItem => ({ k: "rect", at: c, w: X, h: X, hatch: "muted", dashed: true, color: "muted" })),
    { k: "rect", at: P(X, X), w: W - 2 * X, h: H - 2 * X, dashed: true, color: "muted" },
    { k: "dim", from: P(0, 0), to: P(W, 0), offset: -0.6, label: `${b} cm` },
    { k: "dim", from: P(0, H), to: P(0, 0), offset: -0.6, label: `${a} cm` },
    { k: "dim", from: P(X, H), to: P(W - X, H), offset: 0.5, label: `${b} − 2x`, side: "left" },
    { k: "dim", from: P(W, X), to: P(W, H - X), offset: -0.5, label: `${a} − 2x`, side: "right" },
    { k: "dim", from: P(W - X, H), to: P(W, H), offset: 0.5, label: "x", color: "coral" },
  ];
  return keyless({ t: "sketch", width: W + 2.6, height: H + 2.6, items });
}
/** Höhenprofil aus vier Messpunkten bei x = 0, 2, 4, 6 (Kurve durch die Punkte, Achsen ohne Zahlen, Punkte ohne Werte) */
function profilSkizze(ys: number[], from: string): Content {
  const top = Math.max(...ys);
  const pts = ys.map((y, i): Pt => [0.6 + i * 2 * 1.35, 0.6 + (y / top) * 4.4]);
  const sk: SketchContent = curveProfile({ through: pts, axes: ["x", "y"], marks: PN.map((label, at) => ({ at, label })) });
  const extra: SketchItem = { k: "text", at: [0.6, 0.6], text: from, place: "s" };
  return keyless({ ...sk, items: [...sk.items, extra] });
}

const FN = ["f", "g", "h", "p", "k"];
const tn = (v: number) => texNum(r6(v));
/** Polynom als Term-Feld-Antwort mit Dezimalzahlen (kein Bruch) */
const pin = (p: Poly) => polyInput(p, { frac: false });
const nz = (rng: Rng, lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v !== 0 ? v : null; });
/** Funktionsterm als Formel: f(x) = x² − 9 */
const fnMath = (name: string, p: Poly): MathContent => ({ t: "math", tex: `${name}(x) = ${polyTex(p, { frac: false })}` });
const fnMathTex = (name: string, tex: string): MathContent => ({ t: "math", tex: `${name}(x) = ${tex}` });
/** n verschiedene ganze Zahlen aus lo…hi (ohne die Werte in `not`) */
const distinctInts = (rng: Rng, n: number, lo: number, hi: number, not: number[] = []): number[] =>
  retry(() => { const xs = Array.from({ length: n }, () => randInt(rng, lo, hi)); return new Set(xs).size === n && xs.every((x) => !not.includes(x)) ? xs : null; });
/** (−x)^gerade als −x^gerade gerechnet: typischer Vorzeichenfehler beim Einsetzen negativer Zahlen */
function wrongNegEval(p: Poly, x: number): number {
  let v = 0;
  trim(p).forEach((c, i) => { v += c * (x < 0 && i > 0 && i % 2 === 0 ? -(Math.abs(x) ** i) : x ** i); });
  return r6(v);
}

// ===========================================================================
// 3.4 Nullstellen ganzrationaler Funktionen

// nullst-begriff ------------------------------------------------------------------

function begriffEinsetzen(name: string, p: Poly, c: number): { text: string; value: number } {
  const terms = trim(p).map((co, i) => [co, i] as [number, number]).filter(([co]) => co !== 0).reverse();
  const part = terms.map(([co, i], k) => {
    const pw = i === 0 ? "" : i === 1 ? fmtP(c) : `${fmtP(c)}${sup(i)}`;
    const abs = Math.abs(co);
    const body = i === 0 ? fmt(abs) : abs === 1 ? pw : `${fmt(abs)} · ${pw}`;
    return (co < 0 ? (k === 0 ? "−" : " − ") : k === 0 ? "" : " + ") + body;
  }).join("");
  return { text: `${name}(${fmt(c)}) = ${part} = ${fmt(at(p, c))}`, value: at(p, c) };
}

function begriffL1(rng: Rng): Draft {
  const name = pick(rng, FN);
  const [r1, r2] = distinctInts(rng, 2, -6, 6);
  const p = fromRoots([r1, r2]);
  const nRoots = coin(rng) ? 1 : 2;
  const roots = nRoots === 1 ? [pick(rng, [r1, r2])] : [r1, r2];
  const others = retry(() => { const xs = distinctInts(rng, 3 - nRoots, -7, 7, [r1, r2]); return xs; });
  const cands = shuffle(rng, [...roots, ...others]);
  const chosen = pick(rng, cands);
  const table: Content = {
    t: "table", head: [["x"], ...cands.map((c) => [fmt(c)] as Inline[])],
    rows: [[[`${name}(x)`], ...cands.map((c) => {
      const v = at(p, c);
      const ms: Mistake[] = [];
      const wrong = wrongNegEval(p, c);
      if (c < 0 && wrong !== v) ms.push(mis(wrong, "Setze die negative Zahl in Klammern ein: (−2)² ist +4.", "Beim Quadrieren einer negativen Zahl verschwindet das Minus: (−a)² = a². Du hast (−a)² wie −a² gerechnet.", "Setze die Zahl in Klammern ein und rechne erst die Potenz, dann das Übrige.", 0, "(−a)² = +a²."));
      return [nn(v, ms)] as Inline[];
    })]], rowHeads: true,
  };
  const isRoot = at(p, chosen) === 0;
  return {
    context: "nullst-begriff: einsetzen",
    steps: [
      { ...step(`Berechne ${name}(x) für die drei Zahlen.`, [fnMath(name, p), table],
        `Beginne mit x = ${fmt(cands[0])}: Rechne zuerst die Potenz, bei negativen Zahlen mit Klammer.`,
        cands.map((c) => begriffEinsetzen(name, p, c).text).join("; "),
        cands.map((c) => wl(`x = ${fmt(c)}`, `Setze ${fmt(c)} für x ein.`, undefined, [begriffEinsetzen(name, p, c).text]))),
        hintRetry: `Bei x = ${fmt(cands[0])} rechnest du zuerst ${fmtP(cands[0])}² = ${fmt(cands[0] ** 2)}. Danach kommen die übrigen Glieder von ${name} dazu.` },
      { ...step(`Ist ${fmt(chosen)} eine Nullstelle?`, [text(`Die Zahl ${fmt(chosen)} ist `, sel(["eine", "keine"], isRoot ? 0 : 1, [{ option: isRoot ? 1 : 0, message: isRoot ? "Schau auf deinen Funktionswert: Was kommt heraus?" : "Eine Nullstelle hat den Funktionswert 0. Was hast du herausbekommen?" }]), ` Nullstelle von ${name}.`)],
        `Setze ${fmt(chosen)} in ${name}(x) ein: Ist der Funktionswert 0?`,
        `${name}(${fmt(chosen)}) = ${fmt(at(p, chosen))}${isRoot ? " = 0: Nullstelle." : " ≠ 0: keine Nullstelle."}`,
        [wl("Funktionswert ansehen", `${name}(${fmt(chosen)}) = ${fmt(at(p, chosen))}`), wl("Entscheiden", isRoot ? "Der Funktionswert ist 0: Die Zahl ist eine Nullstelle." : "Der Funktionswert ist nicht 0: Die Zahl ist keine Nullstelle.")]),
        hintRetry: `Bei x = ${fmt(chosen)} beginnst du mit ${fmtP(chosen)}² = ${fmt(chosen ** 2)}. Addiere danach die übrigen Glieder dazu.` },
    ],
  };
}

function begriffL2(rng: Rng): Draft {
  const name = pick(rng, FN);
  const k = randInt(rng, 1, 3);
  const roots = coin(rng, 0.4) ? [-k, 0, k] : distinctInts(rng, 3, -3, 3);
  const a = pick(rng, [1, 1, -1]);
  const p = fromRoots(roots, a);
  const pool = Array.from({ length: 9 }, (_, i) => i - 4);
  const right = pool.filter((c) => at(p, c) === 0).map(fmt);
  const wrong = pool.filter((c) => at(p, c) !== 0).map(fmt);
  const mc = retry(() => multiChoice(rng, right, wrong, 4, { max: Math.min(3, right.length) }));
  const vals = mc.options.map((o) => Number(o.replace("−", "-").replace(",", ".")));
  const offered = mc.answer.map((i) => mc.options[i]);
  const missing = right.filter((r) => !offered.includes(r));
  mc.mistakes = mc.options.map((o, i) => ({ o, i, v: vals[i] })).filter(({ i }) => !mc.answer.includes(i)).map(({ i, v }) => ({
    option: i, message: `Setze ${fmt(v)} ein: Kommt 0 heraus?`,
    why: `Eine Zahl ist nur Nullstelle, wenn der Funktionswert genau 0 ist. Bei ${fmt(v)} ist ${name}(${fmt(v)}) = ${fmt(at(p, v))}.`,
    next: "Rechne den Funktionswert aus und vergleiche mit 0.", row: 0, short: `${name}(${fmt(v)}) ist nicht 0.`,
  }));
  return {
    context: "nullst-begriff: prüfen",
    steps: [{ ...step("Welche der Zahlen sind Nullstellen?", [fnMath(name, p), mc],
      `Setze ${mc.options[0]} ein: Kommt 0 heraus? Prüfe dann die nächste Zahl.`,
      `Von den angebotenen Zahlen sind ${offered.join("; ")} Nullstellen.` + (missing.length ? ` Weitere Nullstelle${missing.length > 1 ? "n" : ""} von ${name}: x = ${missing.join(", x = ")}.` : ""),
      vals.map((v) => wl(`x = ${fmt(v)}`, `${name}(${fmt(v)}) = ${fmt(at(p, v))}${at(p, v) === 0 ? " = 0 – Nullstelle" : " ≠ 0 – keine Nullstelle"}`))),
      hintRetry: `Setze zuerst ${mc.options[0]} ein: ${name}(${mc.options[0]}) = ${fmt(at(p, vals[0]))}. Ist dieser Wert die Null, gehört die Zahl dazu.` }],
  };
}

function begriffL3(rng: Rng): Draft {
  const [r, s] = distinctInts(rng, 2, -3, 3);
  const a = pick(rng, [1, -1]);
  const double = coin(rng) ? r : s, single = double === r ? s : r;
  const p = fromRoots([double, double, single], a);
  const win = polyWin([p], -4, 4, 10);
  return {
    context: "nullst-begriff: graph",
    steps: [step("Lies die Nullstellen am Graphen ab.", [polyCoord([p], win), lm([double, single], { fields: 4 })],
      `Suche im Fenster x = ${win.xMin} bis ${win.xMax}, y bis ${win.yMax} die Schnitt- und Berührstellen mit der x-Achse.`,
      `L = {${[double, single].sort((x, y) => x - y).map(fmt).join("; ")}}`,
      [wl("Schnittpunkte suchen", `Der Graph schneidet die x-Achse bei x = ${fmt(single)}.`), wl("Berührpunkte nicht vergessen", `Bei x = ${fmt(double)} berührt der Graph die x-Achse nur: auch das ist eine Nullstelle.`)])],
  };
}
k11NullstellenBlocks.push(blk("nullst-begriff", (level, rng) => (level === 1 ? begriffL1(rng) : level === 2 ? begriffL2(rng) : begriffL3(rng))));

// nullst-nullprodukt --------------------------------------------------------------

interface Fac { plus?: number; tex: string; roots: number[]; text: string; lin?: number; pq?: [number, number] }
const facX = (n = 1): Fac => ({ tex: n > 1 ? `x^{${n}}` : "x", roots: [0], text: "x" + (n > 1 ? sup(n) : "") });
const facLin = (r: number): Fac => ({ tex: r === 0 ? "x" : `(x${r > 0 ? "-" : "+"}${tn(Math.abs(r))})`, roots: [r], text: lf(r), ...(r !== 0 ? { lin: r } : {}) });
const facPQ = (p: number, q: number): Fac => ({ tex: `(${p === 1 ? "" : p}x${q < 0 ? "-" : "+"}${tn(Math.abs(q))})`, roots: [r6(-q / p)], text: `(${p === 1 ? "" : p}x ${q < 0 ? "−" : "+"} ${fmt(Math.abs(q))})`, pq: [p, q] });
const facSq = (k: number): Fac => ({ tex: `(x^{2}-${k * k})`, roots: [-k, k], text: `(x² − ${k * k})` });
const facPlus = (c: number): Fac => ({ plus: c, tex: `(x^{2}+${tn(c)})`, roots: [], text: `(x² + ${fmt(c)})` });
const prodTex = (a: number, facs: Fac[]) => (a === 1 ? "" : a === -1 ? "-" : tn(a)) + facs.map((f) => f.tex).join("");

/** typische falsche Lösungen bei Linearfaktoren: Vorzeichen, nicht durch den Faktor vor x geteilt */
function npMistakes(facs: Fac[]) {
  const ms: { value: number; message: string; why: string; next: string; row: number; short: string }[] = [];
  for (const f of facs.filter((g, i) => facs.findIndex((h) => h.tex === g.tex) === i)) {
    if (f.lin !== undefined) ms.push({ value: -f.lin, message: "Prüfe das Vorzeichen: Setze die Klammer gleich 0 und löse nach x.", why: "Ein Faktor (x + c) wird null für x = −c, ein Faktor (x − c) für x = c: Beim Umstellen wechselt das Vorzeichen.", next: "Schreibe „Klammer = 0“ auf und forme nach x um.", row: 1, short: "Aus x + c = 0 folgt x = −c." });
    if (f.plus !== undefined) for (const v of [Math.sqrt(f.plus), -Math.sqrt(f.plus)]) ms.push({ value: r6(v), message: `${f.text} = 0 hat keine Lösung, denn $x^2$ ist nie negativ.`, why: "Ein Quadrat ist nie kleiner als 0. Dann kann x² + c mit positivem c nie 0 werden.", next: "Prüfe, ob x² = −c eine Lösung haben kann.", row: 1, short: "x² + c = 0 hat keine Lösung." });
    if (f.pq) {
      const [p, q] = f.pq;
      ms.push({ value: r6(-q), message: "Du bist noch nicht fertig: Teile noch durch die Zahl vor x.", why: `Aus ${p}x + ${q < 0 ? "(" + fmt(q) + ")" : fmt(q)} = 0 folgt zunächst nur ${p}x = −(${fmt(q)}). Danach muss noch durch ${p} geteilt werden.`, next: "Teile beide Seiten durch die Zahl vor x.", row: 1, short: "Zum Schluss durch die Zahl vor x teilen." });
      ms.push({ value: r6(q / p), message: "Prüfe das Vorzeichen: Die Zahl wechselt beim Umstellen das Vorzeichen.", why: "Beim Umstellen von px + q = 0 nach x wandert q mit umgekehrtem Vorzeichen auf die andere Seite.", next: "Forme px + q = 0 Schritt für Schritt um.", row: 1, short: "px = −q, dann durch p teilen." });
    }
  }
  return ms;
}

function nullprodukt(rng: Rng, level: 1 | 2 | 3): { a: number; facs: Fac[] } {
  if (level === 1) {
    const t = randInt(rng, 0, 2);
    const r = nz(rng, -6, 6);
    if (t === 0) return { a: 1, facs: [facX(), facLin(r)] };
    if (t === 1) return { a: 1, facs: [facX(2), facLin(r)] };
    const s = retry(() => { const v = nz(rng, -6, 6); return v !== r ? v : null; });
    return { a: 1, facs: [facLin(r), facLin(s)] };
  }
  if (level === 2) {
    const t = randInt(rng, 0, 2);
    if (t === 0) { const d = pick(rng, [0.5, 1.5, 2.5, -0.5, -1.5, -2.5]); return { a: 1, facs: shuffle(rng, [facX(), facLin(d), facLin(nz(rng, -8, 8))]) }; }
    if (t === 1) {
      const k = randInt(rng, 2, 5);
      return { a: pick(rng, [2, 3, -1, -2]), facs: shuffle(rng, [facSq(k), facLin(pick(rng, [nz(rng, -6, 6), k, -k]))]) };
    }
    const v = retry(() => { const xs = [nz(rng, -6, 6), nz(rng, -6, 6), nz(rng, -6, 6)]; return new Set(xs).size === 3 ? xs : null; });
    return { a: pick(rng, [1, 1, -1, 2]), facs: shuffle(rng, v.map(facLin)) };
  }
  const t = randInt(rng, 0, 4);
  if (t === 0) return { a: pick(rng, [1, 1, -1, 2]), facs: [facX(2), facSq(randInt(rng, 2, 5))] };
  if (t === 1) {
    const pq = () => { const p = pick(rng, [2, 4, 5]); const q = p === 2 ? pick(rng, [1, 3, 5, -1, -3, 8, 6]) : p === 4 ? pick(rng, [1, 3, -1, -3]) : pick(rng, [1, 2, 3, 4, -1, -2, -3, -4]); return facPQ(p, q); };
    const f1 = pq();
    const f2 = retry(() => { const g = pq(); return g.roots[0] !== f1.roots[0] ? g : null; });
    const d = retry(() => { const v = pick(rng, [1.5, 2.5, 0.5, -1.5, -2.5, -0.5, 3, -3, 2, -2]); return v !== f1.roots[0] && v !== f2.roots[0] ? v : null; });
    return { a: 1, facs: shuffle(rng, [f1, f2, facLin(d)]) };
  }
  if (t === 2) return { a: 1, facs: shuffle(rng, [facPlus(pick(rng, [1, 4, 9, 2])), facLin(nz(rng, -6, 6))]) };
  if (t === 3) return { a: pick(rng, [1, -1]), facs: shuffle(rng, [facX(2), facLin(nz(rng, -5, 5)), facLin(nz(rng, -5, 5))]) };
  return { a: 1, facs: shuffle(rng, [facSq(randInt(rng, 2, 4)), facPlus(pick(rng, [1, 4, 9]))]) };
}

k11NullstellenBlocks.push(blk("nullst-nullprodukt", (level, rng) => {
  const name = pick(rng, FN);
  const { a, facs } = retry(() => { const v = nullprodukt(rng, level as 1 | 2 | 3); const rts = [...new Set(v.facs.flatMap((f) => f.roots))]; return rts.length >= 1 && rts.length <= 4 ? v : null; });
  const roots = [...new Set(facs.flatMap((f) => f.roots))];
  const prod = fnMathTex(name, prodTex(a, facs));
  const firstFac = facs.find((f) => f.lin !== undefined) ?? facs.find((f) => f.pq !== undefined) ?? facs.find((f) => f.plus !== undefined) ?? facs.find((f) => f.roots.length > 0) ?? facs[0];
  const retrySolve = firstFac.plus !== undefined
    ? `Setze zuerst ${firstFac.text} = 0: Diese Gleichung hat keine Lösung, denn eine Quadratzahl ist nie negativ. Prüfe dann die anderen Faktoren.`
    : firstFac.pq !== undefined
      ? `Setze zuerst ${firstFac.text} = 0. Stelle nach x um und teile zum Schluss durch ${firstFac.pq[0]}.`
      : firstFac.lin !== undefined
        ? `Setze zuerst ${firstFac.text} = 0. Bringe die Zahl darin mit umgekehrtem Vorzeichen auf die andere Seite.`
        : firstFac.roots.length > 0
          ? firstFac.roots[0] === 0
            ? `Der Faktor ${firstFac.text} wird bei x = 0 null. Prüfe danach den Faktor ${facs.filter((f) => f !== firstFac)[0].text}.`
            : `Aus ${firstFac.text} = 0 folgt x² = ${Math.abs(firstFac.roots[0]) ** 2}. Ziehe daraus die Wurzel und denke an beide Vorzeichen.`
          : `Setze zuerst ${firstFac.text} = 0: Dieser Faktor wird nur bei der Null null.`;
  const solve = { ...step(`Bestimme die Nullstellen von ${name}.`, [prod, lm(roots, { fields: 4, decimal: true, mistakes: npMistakes(facs) })],
    `Prüfe zuerst ${(facs.find((f) => /\d/.test(f.text)) ?? facs[0]).text}: Bei welchem x wird dieser Faktor 0?`,
    `Nullstellen: ${roots.map(fmt).join("; ")}`,
    [
      wl("Satz vom Nullprodukt", "Ein Produkt ist 0, wenn mindestens ein Faktor 0 ist.", undefined, [`${a === 1 ? "" : a === -1 ? "−" : `${fmt(a)} · `}${facs.map((f) => f.text).join(" · ")} = 0`]),
      wl("Jeden Faktor gleich 0 setzen", "Löse jede Klammer einzeln nach x.", undefined, facs.map((f) => f.roots.length ? `${f.text} = 0 → x = ${f.roots.map(fmt).join(" oder x = ")}` : `${f.text} = 0 hat keine Lösung ($x^2$ ist nie negativ)`)),
      wl("Lösungsmenge", `Jede Lösung nur einmal aufschreiben: L = {${roots.map(fmt).join("; ")}}`),
    ]), hintRetry: retrySolve };
  if (level === 1) {
    return {
      context: "nullst-nullprodukt",
      steps: [
        step("Ergänze den Satz.", [text("Ein Produkt ist 0, wenn ", sel(["mindestens ein", "alle", "kein"], 0, [
          { option: 1, message: "Es genügt schon ein Faktor, der 0 ist." },
          { option: 2, message: "Probiere 0 · 5: Das Produkt ist 0, obwohl ein Faktor 5 ist." },
        ]), " Faktor 0 ist.")],
        "Probiere 0 · 3 und 2 · 0. Was fällt an beiden Produkten auf?", "Ein Produkt ist 0, wenn mindestens ein Faktor 0 ist.",
        [wl("Beispiel", "0 · 7 = 0 und 3 · 0 = 0.", undefined, ["0 · 7 = 0"]), wl("Regel", "Sobald ein Faktor 0 ist, ist das ganze Produkt 0.")]),
        solve,
      ],
    };
  }
  return { context: "nullst-nullprodukt", steps: [solve] };
}));

// nullst-ausklammern --------------------------------------------------------------

k11NullstellenBlocks.push(blk("nullst-ausklammern", (level, rng) => {
  const name = pick(rng, FN);
  let a: number, k: number, restRoots: number[], rest: Poly;
  // f = a · x^k · Rest
  if (level === 1) {
    a = pick(rng, [1, 1, 2, -1, 3]); k = randInt(rng, 1, 2);
    const r = nz(rng, -6, 6); restRoots = [r]; rest = fromRoots([r]);
  } else if (level === 2) {
    a = pick(rng, [1, 1, 2, -1, 3]); k = randInt(rng, 1, 2);
    const [r, s] = retry(() => { const v = [nz(rng, -6, 6), nz(rng, -6, 6)]; return v[0] !== v[1] ? v : null; });
    restRoots = [r, s]; rest = fromRoots([r, s]);
  } else if (coin(rng)) {
    a = pick(rng, [1, -1, 2, -2, 3]); k = randInt(rng, 1, 2);
    const q = randInt(rng, 2, 5); restRoots = [-q, q]; rest = [-q * q, 0, 1];
  } else {
    a = pick(rng, [1, 2, -1]); k = randInt(rng, 1, 2);
    const c = pick(rng, [0.5, 1, 2, 4, 9, 3]); restRoots = []; rest = [c, 0, 1];
  }
  const xk: Poly = Array.from({ length: k + 1 }, (_, i) => (i === k ? 1 : 0));
  const p = mul(scale([1], a), mul(xk, rest));
  const roots = [0, ...restRoots];
  const restText = polyText(rest);
  const pre = a === 1 ? "" : a === -1 ? "-" : String(a);
  const answer = `${pre}x${k > 1 ? "^" + k : ""}(${pin(rest)})`;
  const wrongFactor = `${pre}x${k > 1 ? "^" + k : ""}(${pin(p)})`;
  const factorNote = `${a === 1 ? "" : a === -1 ? "−" : fmt(a)}x${k > 1 ? sup(k) : ""}`;
  const s1 = { ...step("Klammere so weit wie möglich aus.", [fnMath(name, p), { t: "text", parts: [`${name}(x) = `, tf(answer, { form: "factored", mistakes: [{ term: wrongFactor, message: "Beim Ausklammern teilst du jedes Glied durch den Faktor.", why: "Wenn du einen Faktor ausklammerst, muss in der Klammer jedes Glied durch diesen Faktor geteilt werden, sonst ändert sich der Term.", next: "Teile jedes Glied einzeln durch den ausgeklammerten Faktor.", row: 1, short: "Jedes Glied durch den Faktor teilen." }] })] }],
    `Schau die Glieder von ${polyText(p)} an: Welche Hochzahl von x kommt in allen vor?`,
    `${name}(x) = ${factorNote}(${restText})`,
    [wl("Gemeinsamen Faktor finden", `In jedem Glied steckt $${texOf(factorNote)}$.`), wl("Ausklammern", "Teile jedes Glied durch den Faktor und schreibe den Rest in die Klammer.", undefined, [`${name}(x) = ${factorNote}(${restText})`])]),
    hintRetry: `Ziehe aus jedem Glied ${factorNote} heraus. Aus dem ersten Glied wird dabei ${polyText(rest).split(" ")[0]}.` };
  const plusMs = restRoots.length === 0 ? [Math.sqrt(rest[0]), -Math.sqrt(rest[0])].map((v) => ({ value: r6(v), message: `Du hast $x^2 = ${fmt(rest[0])}$ statt $x^2 = -${fmt(rest[0])}$ gelöst: Quadrate sind nie negativ.`, why: "Ein Quadrat ist nie kleiner als 0. Deshalb hat x² + c mit positivem c keine Lösung.", next: "Prüfe, ob x² = −c eine Lösung haben kann.", row: 1, short: "x² + c = 0 hat keine Lösung." })) : [];
  const s2 = { ...step("Bestimme die Nullstellen.", [fnMath(name, p), lm(roots, { fields: 4, decimal: true, mistakes: plusMs })],
    restRoots.length === 0 ? "Beide Glieder enthalten x. Welchen Faktor setzt du zuerst gleich 0?" : `Vor der Klammer steht ${factorNote}. Welchen Faktor setzt du zuerst gleich 0?`,
    `Nullstellen: ${roots.map(fmt).join("; ")}`,
    [wl("Faktor vor der Klammer", `${factorNote} = 0 ergibt x = 0.`), wl("Klammer gleich 0", restRoots.length ? `${restText} = 0 ergibt x = ${restRoots.map(fmt).join(" oder x = ")}.` : `${restText} = 0 hat keine Lösung: $x^2$ ist nie negativ.`), wl("Lösungsmenge", `L = {${roots.map(fmt).join("; ")}}`)]),
    hintRetry: restRoots.length === 0
      ? `Der Faktor ${factorNote} wird bei x = 0 null. Prüfe danach die Klammer ${restText}: Kann sie null werden?`
      : `Der Faktor ${factorNote} wird bei der Null null. Setze danach die Klammer ${restText} gleich 0 und löse sie.` };
  if (level === 3) {
    const s3 = step("Warum ist x = 0 eine Nullstelle?", [text(`${name}(x) = ${factorNote}(${restText}). Warum ist x = 0 eine Nullstelle? `, sel(["Der ausgeklammerte Faktor ist bei x = 0 selbst 0.", "Jede ganzrationale Funktion hat bei x = 0 eine Nullstelle.", "Die Klammer wird bei x = 0 immer 0."], 0, [
      { option: 1, message: "Gegenbeispiel: $f(x) = x^2 + 1$ hat bei x = 0 den Wert 1.", why: "Nicht jede ganzrationale Funktion hat bei x = 0 eine Nullstelle.", next: "Setze x = 0 in den Term ein.", row: 0, short: "Nicht jede Funktion hat bei 0 eine Nullstelle." },
      { option: 2, message: "Nur wenn die Klammer bei x = 0 wirklich 0 ergibt.", why: "In der Klammer steht nicht unbedingt x: Bei x = 0 muss sie nicht 0 werden.", next: "Setze x = 0 in die Klammer ein.", row: 0, short: "Die Klammer ist bei x = 0 nicht immer 0." },
    ]), ".")],
      `Welcher Faktor in ${factorNote}(${restText}) wird bei x = 0 null?`,
      `Der Faktor ${factorNote} ist bei x = 0 null: Das Produkt ist 0.`,
      [wl("Nullprodukt", `Ein Produkt ist 0, wenn ein Faktor 0 ist. ${factorNote} wird für x = 0 null.`)]);
    return { context: "nullst-ausklammern", steps: [s1, s2, s3] };
  }
  return { context: "nullst-ausklammern", steps: [s1, s2] };
}));

// nullst-substitution -------------------------------------------------------------

k11NullstellenBlocks.push(blk("nullst-substitution", (level, rng) => {
  const squares = [1, 4, 9, 16, 25, 36];
  let zs: number[], a = 1;
  if (level === 1) zs = pick(rng, [[1, 4], [1, 9], [1, 16], [1, 25], [4, 9], [4, 16], [9, 16], [4, 25], [1, 36]]);
  else if (level === 2) zs = coin(rng) ? sample(rng, squares, 2) : sample(rng, [-1, -2, -3, -4, -5, -6, -8], 2);
  else { zs = retry(() => { const v = [pick(rng, [-4, -3, -2, -1, -5]), pick(rng, [1, 4, 9, 16])]; return v[0] + v[1] !== 0 ? v : null; }); a = pick(rng, [1, 2, 3, 1]); }
  zs = [...zs].sort((x, y) => x - y);
  const [z1, z2] = zs;
  const b = -a * (z1 + z2), c = a * z1 * z2;
  const xs = zs.flatMap((z) => (z > 0 ? [-Math.sqrt(z), Math.sqrt(z)] : [])).sort((x, y) => x - y).map(r6);
  const layout = level === 1 ? pick(rng, [0, 4, 5]) : randInt(rng, 0, 3);
  const name = pick(rng, FN);
  const pl = (cc: number[]) => polyTex(cc);
  const tex = [
    `${pl([c, 0, b, 0, a])} = 0`,
    `${pl([0, 0, b, 0, a])} = ${tn(-c)}`,
    `${pl([0, 0, 0, 0, a])} = ${pl([-c, 0, -b])}`,
    `${pl([c, 0, 0, 0, a])} = ${pl([0, 0, -b])}`,
    `${name}(x) = ${pl([c, 0, b, 0, a])}`,
    `0 = ${pl([c, 0, b, 0, a])}`,
  ][layout];
  const zPoly: Poly = [c, b, a];
  const zEq = `${polyInput(zPoly, { v: "z", frac: false })}=0`;
  const zText = `${polyText(zPoly).replace(/x/g, "z")} = 0`;
  const zTex = `${polyTex(zPoly, { v: "z" })} = 0`;
  const given: MathContent = { t: "math", tex };
  const s1 = { ...step(layout === 4 ? "Bestimme die Nullstellen von " + name + ". Substituiere z = x² und schreibe die Gleichung in z auf." : "Substituiere z = x² und schreibe die Gleichung in z auf.", [given, text("Gleichung in z: ", eq(zEq, { vars: ["z"] }))],
    `Setze z = x². Aus dem Glied mit ${fmt(b)}x² wird dann ${fmt(b)}z: Wie schreibst du x⁴?`,
    zText,
    [wl("Hochzahlen umschreiben", "x⁴ = (x²)². Mit z = x² wird daraus z².", undefined, ["x⁴ = (x²)² = z²", "x² = z"]), wl("Gleichung in z", zText)]),
    hintRetry: `Ersetze x² durch z: Aus ${fmt(b)}x² wird ${fmt(b)}z, aus x⁴ wird z².` };
  const zMis = [-z1, -z2].map((v) => ({ value: v, message: "Prüfe die Vorzeichen deiner Lösungen.", why: "Setzt du einen z-Wert mit falschem Vorzeichen ein, kommt nicht 0 heraus: Die Lösungen haben das umgekehrte Vorzeichen der Zahlen in den Linearfaktoren (z − z₁)(z − z₂).", next: "Setze deine z-Werte in die Gleichung ein: Kommt 0 heraus?", row: 0, short: "z-Wert durch Einsetzen prüfen." }));
  const s2 = { ...step("Löse die Gleichung in z.", [{ t: "math", tex: zTex }, lm(zs, { lead: "z =", fields: 2, mistakes: zMis })],
    `${a === 1 ? "" : `Teile ${zText} durch ${fmt(a)}. `}Welche zwei Zahlen ergeben addiert ${fmt(-b / a)} und multipliziert ${fmt(c / a)}?`,
    `z = ${zs.map(fmt).join(" oder z = ")}`,
    [wl("Quadratische Gleichung lösen", a === 1 ? `Die Gleichung ist schon in Normalform.` : `Erst durch ${fmt(a)} teilen, dann p-q-Formel.`), wl("Lösungen", `z = ${zs.map(fmt).join(" oder z = ")}`)]),
    hintRetry: a === 1
      ? `Die Gleichung steht schon in Normalform. Lies p = ${fmt(b / a)} und q = ${fmt(c / a)} ab und setze sie in die p-q-Formel ein.`
      : `Teile zuerst durch ${fmt(a)}: Dann steht ${polyText(scale(zPoly, 1 / a))} = 0. Setze p und q in die p-q-Formel ein.` };
  const zBack = zs.filter((z) => z > 0);
  const s3 = { ...step("Kehre zu x zurück und gib die Lösungsmenge an.", [{ t: "math", tex: `x^{2} = ${tn(z1)} \\quad\\text{oder}\\quad x^{2} = ${tn(z2)}` }, lm(xs, { fields: 4, mistakes: zs.filter((z) => !xs.includes(z)).map((z) => ({ value: z, message: "Das ist der z-Wert. Jetzt löst du x² = z.", why: "z war nur ein Hilfsbuchstabe für x². Gesucht sind die x-Werte, deren Quadrat gleich z ist.", next: "Ziehe aus jedem z-Wert die Wurzel. Denke an beide Vorzeichen.", row: 1, short: "x² = z, also x = ±√z." })) })],
    `Für welche der beiden Zahlen ${fmt(z1)} und ${fmt(z2)} hat x² = z eine Lösung?`,
    xs.length ? `L = {${xs.map(fmt).join("; ")}}` : "$L = \\{\\,\\}$",
    [wl("Rücksubstitution", `x² = ${fmt(z1)} bzw. x² = ${fmt(z2)}`), wl("Wurzel ziehen", zBack.length ? zBack.map((z) => `x² = ${fmt(z)} → x = ${fmt(Math.sqrt(z))} oder x = −${fmt(Math.sqrt(z))}`).join("; ") : "Kein Quadrat ist negativ: Es gibt keine Lösung."), ...(zs.some((z) => z < 0) ? [wl("Scheinlösung", `x² = ${fmt(zs.find((z) => z < 0)!)} hat keine Lösung, denn x² ist nie negativ.`)] : []), wl("Lösungsmenge", xs.length ? `L = {${xs.map(fmt).join("; ")}}` : "L = { }")]),
    hintRetry: xs.length === 0
      ? `Betrachte x² = ${fmt(z1)} und x² = ${fmt(z2)} getrennt. Prüfe bei jedem Wert zuerst, ob ein Quadrat diesen Wert annehmen kann.`
      : zBack.length === 1
        ? `Nur der positive z-Wert ${fmt(zBack[0])} liefert x-Werte. Ziehe daraus die Wurzel und denke an beide Vorzeichen.`
        : `Beide z-Werte ${fmt(z1)} und ${fmt(z2)} sind positiv: Jeder liefert zwei x-Werte mit verschiedenem Vorzeichen.` };
  return { context: "nullst-substitution", steps: [s1, s2, s3] };
}));

// nullst-verfahren-waehlen ---------------------------------------------------------

// 4 = Umstellen und Wurzel ziehen: richtig bei x² − c = 0 (kein Glied mit x). Vorher war dort die p-q-Formel verlangt
// (Rückmeldung Q-Phase, 03.12.2026: „Äquivalenzumformungen reichen aus“).
type Method = 0 | 1 | 2 | 3 | 4;
const METHODS = ["Satz vom Nullprodukt", "Ausklammern", "Substitution", "p-q-Formel", "Umstellen und Wurzel ziehen"];
const PQ_UMSTAENDLICH = "Das geht, ist aber umständlich. Ohne Glied mit x stellst du nach x² um und ziehst die Wurzel.";
const WRONG_START: Record<Method, Record<Method, string>> = {
  0: { 0: "", 1: "Der Term steht schon als Produkt von Klammern. Was gilt für ein Produkt, das 0 ist?", 2: "Ein Produkt muss nicht substituiert werden: Setze die Faktoren gleich 0.", 3: "Der Term ist schon ein Produkt: Setze die Faktoren einzeln gleich 0.", 4: "Der Term ist schon ein Produkt: Setze zuerst die Faktoren einzeln gleich 0." },
  1: { 0: "Der Term ist (noch) kein Produkt. Was steckt in jedem Glied?", 1: "", 2: "Substitution brauchst du bei x⁴ und x², hier kommen andere Hochzahlen vor.", 3: "Der Term hat kein Absolutglied. Was kannst du ausklammern?", 4: "In jedem Glied steckt x. Klammere zuerst aus, dann bleibt ein einfacherer Rest." },
  2: { 0: "Der Term ist kein Produkt, sondern eine Summe.", 1: "Der Term hat ein Absolutglied: Ausklammern von x geht nicht.", 2: "", 3: "Hier steht x⁴, nicht x². Ersetze erst x² durch einen neuen Buchstaben.", 4: "Hier stehen x⁴ und x². Umstellen allein reicht nicht, ersetze erst x² durch einen neuen Buchstaben." },
  3: { 0: "Der Term ist kein Produkt, sondern eine Summe.", 1: "Der Term hat ein Absolutglied: Ausklammern von x geht nicht.", 2: "Hier kommt nur x² vor. Eine Substitution ist nicht nötig.", 3: "", 4: "Der Term hat ein Glied mit x. Dann kannst du nicht einfach nach x² umstellen." },
  4: { 0: "Der Term ist kein Produkt, sondern eine Summe.", 1: "Der Term hat ein Absolutglied: Ausklammern von x geht nicht.", 2: "Hier kommt nur x² vor. Eine Substitution ist nicht nötig.", 3: PQ_UMSTAENDLICH, 4: "" },
};
const wrongRest = (m: Method, rest: Method, txt: string): string => ({
  0: `${txt} ist kein Produkt, sondern eine Summe.`,
  1: `${txt} hat ein Absolutglied: Ausklammern geht hier nicht.`,
  2: rest !== 2 ? `In ${txt} kommt kein x⁴ vor: Eine Substitution ist nicht nötig.` : "Substitution kennst du schon: Sie ist hier nicht mehr der nächste Schritt.",
  3: rest === 4 ? `${PQ_UMSTAENDLICH} In ${txt} fehlt das Glied mit x.` : `In ${txt} steht x⁴ statt x²: Die p-q-Formel passt erst nach einer Substitution.`,
  4: rest === 2 ? `In ${txt} stehen x⁴ und x². Ersetze erst x² durch einen neuen Buchstaben.` : `In ${txt} gibt es ein Glied mit x. Dann reicht Umstellen nicht.`,
} as Record<Method, string>)[m];
/** x² − r² = 0 durch Umstellen und Wurzelziehen */
const sqCalc = (r: number, v = "x"): string[] => [`${v}² = ${fmt(r * r)}`, `${v} = ${fmt(Math.abs(r))} oder ${v} = −${fmt(Math.abs(r))}`];

interface VTerm { restText?: string; tex: string; text: string; roots: number[]; start: Method; rest?: Method; calc: string[] }
const pqCalc = (r: number, s: number, v = "x"): string[] => {
  const p = -(r + s), q = r * s;
  return [`${v} = −${fmtP(p / 2)} ± √(${fmtP(p / 2)}² − ${fmtP(q)}) = ${fmt(-p / 2)} ± ${fmt(Math.abs(r - s) / 2)}`, `${v} = ${fmt(r)} oder ${v} = ${fmt(s)}`];
};
/** Lösungsweg-Zeilen zu f(x) = 0 für Quadratisch, Term ohne Absolutglied (Ausklammern) und Produkt/Substitution */
function solveLines(p: Poly, roots: number[]): string[] {
  const t = trim(p);
  const deg = degree(t);
  const lead = t[t.length - 1];
  const rts = [...new Set(roots)].sort((x, y) => x - y);
  const nonzero = rts.filter((r) => r !== 0);
  if (deg === 2) {
    const [r, s] = rts;
    return [...(lead !== 1 ? [`Durch ${fmt(lead)} teilen: ${polyText(scale(t, 1 / lead))} = 0`] : []), ...pqCalc(r, s)];
  }
  if (deg === 3 && t[0] === 0) {
    const rest = divideLinear(t, 0).quotient;
    const k = Math.abs(rts[rts.length - 1]);
    return [`x ausklammern: ${lead === 1 ? "" : lead === -1 ? "−" : fmt(lead)}x(${polyText(scale(rest, 1 / lead))}) = 0`, "x = 0 oder die Klammer = 0", ...(nonzero.length === 2 && nonzero[0] === -nonzero[1] ? [`x² = ${k * k} → x = ${k} oder x = −${k}`] : nonzero.length === 2 ? pqCalc(nonzero[0], nonzero[1]) : [`x = ${fmt(nonzero[0])}`])];
  }
  return [];
}
function vTerm(rng: Rng, kind: Method, level: number): VTerm {
  if (kind === 0) {
    if (level === 1) { const [a, b] = distinctInts(rng, 2, -6, 6, [0]); return { tex: `${factoredTex([a, b])} = 0`, text: `${factorsText([a, b])} = 0`, roots: [a, b], start: 0, calc: [`${lf(a)} = 0 oder ${lf(b)} = 0`, `x = ${fmt(a)} oder x = ${fmt(b)}`] }; }
    const k = randInt(rng, 2, 5);
    if (coin(rng)) return { tex: `x^{2}(x^{2}-${k * k}) = 0`, text: `x²(x² − ${k * k}) = 0`, roots: [-k, 0, k], start: 0, calc: [`x² = 0 oder x² − ${k * k} = 0`, `x = 0 oder x² = ${k * k}`, `x = 0 oder x = ${k} oder x = −${k}`] };
    const b = nz(rng, -6, 6);
    return { tex: `${factoredTex([b])}(x^{2}-${k * k}) = 0`, text: `${lf(b)}(x² − ${k * k}) = 0`, roots: [...new Set([-k, k, b])], start: 0, calc: [`${lf(b)} = 0 oder x² − ${k * k} = 0`, `x = ${fmt(b)} oder x² = ${k * k}`, `x = ${fmt(b)} oder x = ${k} oder x = −${k}`] };
  }
  if (kind === 1) {
    if (level === 1) { const a = pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]); const p = [0, 0, -a, 1]; return { tex: `${polyTex(p)} = 0`, text: `${polyText(p)} = 0`, roots: [0, a], start: 1, calc: [`x²(x ${a < 0 ? "+" : "−"} ${Math.abs(a)}) = 0`, `x² = 0 oder x ${a < 0 ? "+" : "−"} ${Math.abs(a)} = 0`, `x = 0 oder x = ${fmt(a)}`] }; }
    const k = randInt(rng, 2, 6);
    const c = pick(rng, [1, 2]);
    const p = scale([0, -k * k, 0, 1], c);
    return { tex: `${polyTex(p)} = 0`, text: `${polyText(p)} = 0`, roots: [-k, 0, k], start: 1, calc: [`${c === 1 ? "" : c}x(x² − ${k * k}) = 0`, `x = 0 oder x² = ${k * k}`, `x = 0 oder x = ${k} oder x = −${k}`] };
  }
  if (kind === 2) {
    const zs = level === 1 ? pick(rng, [[1, 4], [1, 9], [4, 9], [1, 16]]) : pick(rng, [[4, 9], [4, 16], [9, 16], [1, 25], [4, 25], [9, 4], [1, 36]]);
    const p: Poly = [zs[0] * zs[1], 0, -(zs[0] + zs[1]), 0, 1];
    return { tex: `${polyTex(p)} = 0`, text: `${polyText(p)} = 0`, roots: zs.flatMap((z) => [-Math.sqrt(z), Math.sqrt(z)]), start: 2, calc: [`z = x²: z² − ${zs[0] + zs[1]}z + ${zs[0] * zs[1]} = 0`, `z = ${zs[0]} oder z = ${zs[1]}`, `x² = ${zs[0]} oder x² = ${zs[1]}`, `x = ±${Math.sqrt(zs[0])} oder x = ±${Math.sqrt(zs[1])}`] };
  }
  const [r, s] = distinctInts(rng, 2, -6, 6, [0]);
  const p = fromRoots([r, s]);
  const sym = r === -s;
  return { tex: `${polyTex(p)} = 0`, text: `${polyText(p)} = 0`, roots: [r, s], start: sym ? 4 : 3, calc: sym ? sqCalc(r) : pqCalc(r, s) };
}

function vChain(rng: Rng): VTerm {
  const t = randInt(rng, 0, 2);
  if (t === 0) {
    const zs = pick(rng, [[1, 4], [1, 9], [4, 9], [1, 16], [4, 16], [9, 16]]);
    const a = pick(rng, [1, 1, 2, -1]);
    const p = scale([0, zs[0] * zs[1], 0, -(zs[0] + zs[1]), 0, 1], a);
    return { tex: `${polyTex(p)} = 0`, text: `${polyText(p)} = 0`, roots: [0, ...zs.flatMap((z) => [-Math.sqrt(z), Math.sqrt(z)])], start: 1, rest: 2,
      restText: `x⁴ − ${zs[0] + zs[1]}x² + ${zs[0] * zs[1]} = 0`, calc: [`${a === 1 ? "" : a === -1 ? "−" : a}x(x⁴ − ${zs[0] + zs[1]}x² + ${zs[0] * zs[1]}) = 0`, `x = 0 oder x⁴ − ${zs[0] + zs[1]}x² + ${zs[0] * zs[1]} = 0`, `z = x²: z = ${zs[0]} oder z = ${zs[1]}`, `x = 0 oder x = ±${Math.sqrt(zs[0])} oder x = ±${Math.sqrt(zs[1])}`] };
  }
  if (t === 1) {
    const [r, s] = distinctInts(rng, 2, -6, 6, [0]);
    const a = pick(rng, [1, 1, 2, -1]);
    const p = scale(mul([0, 1], fromRoots([r, s])), a);
    return { tex: `${polyTex(p)} = 0`, text: `${polyText(p)} = 0`, roots: [0, r, s], start: 1, rest: r === -s ? 4 : 3, restText: `${polyText(fromRoots([r, s]))} = 0`,
      calc: [`${a === 1 ? "" : a === -1 ? "−" : a}x(${polyText(fromRoots([r, s]))}) = 0`, "x = 0 oder die Klammer = 0", ...(r === -s ? sqCalc(r) : pqCalc(r, s))] };
  }
  const [r, s] = distinctInts(rng, 2, -6, 6, [0]);
  const d = retry(() => { const v = nz(rng, -5, 5); return v !== r && v !== s ? v : null; });
  const q = fromRoots([r, s]);
  return { tex: `(${polyTex(q)})${factoredTex([d])} = 0`, text: `(${polyText(q)})${lf(d)} = 0`, roots: [r, s, d], start: 0, rest: r === -s ? 4 : 3, restText: `${polyText(q)} = 0`,
    calc: [`${polyText(q)} = 0 oder ${lf(d)} = 0`, `x = ${fmt(d)} oder die erste Klammer = 0`, ...(r === -s ? sqCalc(r) : pqCalc(r, s))] };
}

k11NullstellenBlocks.push(blk("nullst-verfahren-waehlen", (level, rng) => {
  const t = level === 3 ? vChain(rng) : vTerm(rng, pick(rng, [0, 1, 2, 3] as Method[]), level);
  const roots = [...new Set(t.roots.map(r6))];
  const order = shuffle(rng, [0, 1, 2, 3, 4] as Method[]);
  const methodChoice = (right: Method, wrongMsg: (m: Method) => string) => ({
    t: "choice" as const, options: order.map((m) => METHODS[m]), answer: [order.indexOf(right)],
    mistakes: order.map((m, i) => ({ m, i })).filter(({ m }) => m !== right).map(({ m, i }) => ({ option: i, message: wrongMsg(m), why: "Ein Lösungsverfahren passt nur zu einer bestimmten Form des Terms. Die Form des Terms entscheidet, womit du startest.", next: "Schau dir den Term an: Ist er ein Produkt? Hat er ein Absolutglied? Welche Hochzahlen kommen vor?", row: 0, short: `${METHODS[m]} passt hier nicht.` })),
  });
  const given: MathContent = { t: "math", tex: t.tex };
  const solveWorked = [
    wl("Verfahren erkennen", t.rest === undefined ? `Hier passt: ${METHODS[t.start]}.` : `Zuerst ${METHODS[t.start]}, dann im Restterm ${METHODS[t.rest]}.`),
    wl("Gleichung lösen", "Schritt für Schritt:", undefined, t.calc),
    wl("Lösungsmenge", `L = {${roots.map(fmt).join("; ")}}`),
  ];
  const s1 = step("Womit startest du?", [given, methodChoice(t.start, (m) => WRONG_START[t.start][m])],
    `Steht in ${t.text} ein Produkt oder eine Summe? Gibt es ein Glied ohne x?`, `Start mit: ${METHODS[t.start]}`,
    [wl("Term ansehen", t.text), wl("Verfahren wählen", `Passend ist: ${METHODS[t.start]}.`)]);
  const lmStep = { ...step("Bestimme die Lösungsmenge.", [given, lm(roots, { fields: 5 })],
    t.rest !== undefined
      ? `Nach dem ersten Schritt bleibt ${t.restText}. Welche x-Werte liefert dieser Rest?`
      : t.start === 0
        ? `Was setzt du in ${t.text} zuerst gleich 0?`
        : t.start === 1
          ? `Was klammert du in ${t.text} zuerst aus?`
          : t.start === 2
            ? `Was setzt du in ${t.text} für x² ein?`
            : t.start === 4
              ? `Bringe in ${t.text} die Zahl auf die andere Seite. Welche Zahlen ergeben quadriert diesen Wert?`
              : `Welche Zahlen sind in ${t.text} p und q für die p-q-Formel?`, `L = {${roots.map(fmt).join("; ")}}`, solveWorked),
    hintRetry: t.start === 4
      ? `Beginne so: ${t.calc[0]}. Ziehe dann die Wurzel und denke an beide Vorzeichen.`
      : t.start === 3
      ? `Lies p = ${fmt(-(t.roots[0] + t.roots[1]))} und q = ${fmt(t.roots[0] * t.roots[1])} ab und setze beides in die p-q-Formel ein.`
      : t.start === 2
        ? `Beginne so: ${t.calc[0]}. Löse diese Gleichung zuerst in z.`
        : `Beginne so: ${t.calc[0]}. Setze danach jeden Faktor einzeln gleich 0.` };
  if (level < 3) return { context: "nullst-verfahren", steps: [s1, lmStep] };
  const s2 = step("Wie geht es im Restterm weiter?", [{ t: "math", tex: t.restText!.replace(/(.*) = 0$/, "$1 = 0").replace(/x⁴/g, "x^{4}").replace(/x²/g, "x^{2}").replace(/−/g, "-") } as MathContent, methodChoice(t.rest!, (m) => wrongRest(m, t.rest!, t.restText!.replace(/ = 0$/, "")))],
    `Nach dem ersten Schritt bleibt ${t.restText}. Welches Verfahren passt jetzt?`, `Weiter mit: ${METHODS[t.rest!]}`,
    [wl("Restterm ansehen", `Nach dem ersten Schritt bleibt: ${t.restText}`), wl("Verfahren wählen", `Passend ist: ${METHODS[t.rest!]}.`)]);
  return { context: "nullst-verfahren: kette", steps: [s1, s2, lmStep] };
}));

// nullst-sachkontext ------------------------------------------------------------------

interface Wurf { key: string; intro: string; goal: string; land: string; unitName: string }
const WUERFE: Wurf[] = [
  { key: "ball", intro: "Ein Ball wird geworfen.", goal: "Der Ball landet, wenn", land: "Der Ball landet nach", unitName: "Ball" },
  { key: "kugel", intro: "Beim Kugelstoßen fliegt die Kugel.", goal: "Die Kugel landet, wenn", land: "Die Kugel landet nach", unitName: "Kugel" },
  { key: "wasser", intro: "Ein Gartenschlauch spritzt Wasser schräg nach oben.", goal: "Das Wasser trifft den Boden, wenn", land: "Das Wasser trifft den Boden nach", unitName: "Wasser" },
  { key: "pfeil", intro: "Ein Pfeil wird abgeschossen.", goal: "Der Pfeil trifft den Boden, wenn", land: "Der Pfeil trifft den Boden nach", unitName: "Pfeil" },
  { key: "golf", intro: "Ein Golfball wird abgeschlagen.", goal: "Der Golfball landet, wenn", land: "Der Golfball landet nach", unitName: "Golfball" },
  { key: "schnee", intro: "Ein Schneeball wird geworfen.", goal: "Der Schneeball landet, wenn", land: "Der Schneeball landet nach", unitName: "Schneeball" },
  { key: "speer", intro: "Beim Speerwurf fliegt der Speer.", goal: "Der Speer landet, wenn", land: "Der Speer landet nach", unitName: "Speer" },
];
interface Gewinn { key: string; intro: string }
const GEWINNE: Gewinn[] = [
  { key: "kerzen", intro: "Die Schüler-Firma verkauft selbst gegossene Kerzen." },
  { key: "muffins", intro: "Der Schulkiosk verkauft selbst gebackene Muffins." },
  { key: "armbaender", intro: "Auf dem Flohmarkt werden selbst geknüpfte Armbänder verkauft." },
  { key: "eis", intro: "Ein Eiswagen am See verkauft Eis am Stiel." },
  { key: "sticker", intro: "Der Verein verkauft Sticker-Hefte für die Vereinskasse." },
  { key: "kuchen", intro: "Beim Schulfest werden Kuchenstücke verkauft." },
  { key: "hefte", intro: "Die Schülerzeitung wird gedruckt und verkauft." },
];
const KISTEN: { name: string; stoff: string }[] = [
  { name: "Geschenkbox", stoff: "Pappe" }, { name: "Pralinenschachtel", stoff: "Karton" }, { name: "Werkzeugkiste", stoff: "Blech" }, { name: "Saatkiste", stoff: "Sperrholz" },
  { name: "Backform", stoff: "Blech" }, { name: "Futterkiste", stoff: "Blech" }, { name: "Bastelbox", stoff: "Pappe" },
];

k11NullstellenBlocks.push(blk("nullst-sachkontext", (level, rng) => {
  if (level === 1) {
    const w = pick(rng, WUERFE);
    const { a, p, q } = retry(() => {
      const a = pick(rng, [0.05, 0.1, 0.2, 0.25]);
      const p = -randInt(rng, 1, 4), q = randInt(rng, 6, 12);
      const y0 = r6(a * -p * q), peak = a * ((q - p) / 2) ** 2;
      return y0 >= 0.4 && y0 <= 3 && peak <= 9 && Math.abs(y0 * 100 - Math.round(y0 * 100)) < 1e-9 ? { a, p, q } : null;
    });
    const h = scale(fromRoots([p, q]), -a);
    const s1 = { ...step("Stelle die Gleichung auf.", [
      text(`${w.intro} Die Höhe h (in m) über dem Boden hängt von der Entfernung x (in m) ab:`), fnMath("h", h), wurfSkizze(a, p, q, { axes: ["x", "h"] }),
      text(`${w.goal} `, eq(`${pin(h)}=0`, { form: "model" }), ".")],
      `Beim Aufprall gilt h(x) = 0. Welche Gleichung mit ${polyText(h)} beschreibt die Landung?`, `${polyText(h)} = 0`,
      [wl("Bedingung", "Am Boden ist die Höhe 0: h(x) = 0."), wl("Gleichung", `${polyText(h)} = 0`)]) };
    const s2 = { ...step("Löse die Gleichung.", [fnMath("h", h), lm([p, q], { fields: 2, decimal: true })],
      `Vor x² steht ${fmt(-a)}. Durch welche Zahl teilst du, damit x² allein steht?`, `L = {${fmt(p)}; ${fmt(q)}}`,
      [wl("Normalform", "Teile durch den Faktor vor x²."), wl("Lösen", `x = ${fmt(p)} oder x = ${fmt(q)}`)]),
      hintRetry: `Teile zuerst durch ${fmt(-a)}: Dann steht ${polyText(scale(h, 1 / -a))} = 0. Löse diese Normalform.` };
    const s3 = { ...step("Beantworte die Frage.", [text(`${w.land} `, nn(q, [mis(p, "Eine Entfernung kann nicht negativ sein.", "Nur Lösungen, die zur Situation passen, beantworten die Frage. Eine negative Entfernung gibt es hier nicht.", "Prüfe, welche Lösung zum Sachzusammenhang passt.", 0, "Negative Entfernung: nicht sinnvoll.")], { unit: "m", width: 2 }), ".")],
      "Eine Lösung ist kleiner als 0. Darf eine Entfernung negativ sein?", `Nach ${fmt(q)} m.`,
      [wl("Lösungen prüfen", `x = ${fmt(p)} ist negativ: Das passt nicht zur Entfernung.`), wl("Antwort", `${w.land} ${fmt(q)} m.`)]),
      hintRetry: `Eine Entfernung kann nicht negativ sein. Welche der beiden Lösungen bleibt damit übrig?` };
    return { context: "nullst-sachkontext: " + w.key, steps: [s1, s2, s3] };
  }
  if (level === 2) {
    const g = pick(rng, GEWINNE);
    const { a, p, q } = retry(() => {
      const a = pick(rng, [1, 1, 0.5, 2]);
      const p = randInt(rng, 4, 16), q = randInt(rng, 20, 34);
      return a * ((q - p) / 2) ** 2 <= 200 && a * p * q <= 450 && p + q <= 44 && (q - p) % 2 === 0 ? { a, p, q } : null;
    });
    const G = scale(fromRoots([p, q]), -a);
    const s1 = { ...step("Stelle die Gleichung auf.", [
      text(`${g.intro} Der Gewinn G (in €) hängt von der Stückzahl x ab:`), fnMath("G", G),
      text("Weder Gewinn noch Verlust gibt es, wenn ", eq(`${pin(G)}=0`, { form: "model" }), ".")],
      `Kein Gewinn und kein Verlust heißt G(x) = 0. Welche Gleichung mit ${polyText(G)} ist das?`, `${polyText(G)} = 0`,
      [wl("Bedingung", "Kein Gewinn und kein Verlust: G(x) = 0."), wl("Gleichung", `${polyText(G)} = 0`)]) };
    const s2 = { ...step("Löse die Gleichung.", [fnMath("G", G), lm([p, q], { fields: 2, decimal: true })],
      `In G(x) steht vor x² ein Faktor ungleich 1. Was teilst du zuerst weg?`, `L = {${p}; ${q}}`,
      [wl("Normalform", "Teile durch den Faktor vor x²."), wl("Lösen", `x = ${p} oder x = ${q}`)]),
      hintRetry: `Teile zuerst durch ${fmt(-a)}: Dann steht ${polyText(scale(G, 1 / -a))} = 0. Löse diese Normalform.` };
    const s3 = { ...step("Beantworte die Frage.", [text("Es gibt Gewinn bei mehr als ", nn(p, [], { width: 2 }), " und weniger als ", nn(q, [], { width: 2 }), " Stück.")],
      `Die Parabel öffnet nach unten und hat 2 Nullstellen. Wo liegt der Scheitel?`, `Zwischen ${p} und ${q} Stück.`,
      [wl("Nullstellen deuten", "An den Nullstellen ist der Gewinn 0."), wl("Gewinnzone", `Dazwischen ist G positiv (nach unten geöffnete Parabel): zwischen ${p} und ${q} Stück.`)]),
      hintRetry: `Setze eine Stichprobe wie x = ${fmt((p + q) / 2)} in G(x) ein. Was bedeutet ein positiver Wert für die Lage der Gewinnzone?` };
    return { context: "nullst-sachkontext: gewinn " + g.key, steps: [s1, s2, s3] };
  }
  const box = pick(rng, KISTEN);
  const [a, b] = retry(() => { const v = sample(rng, [12, 16, 20, 24, 30], 2); return v.length === 2 && v[0] !== v[1] ? v : null; });
  const V = mul([0, 1], mul([a, -2], [b, -2]));
  const roots = [0, a / 2, b / 2];
  const lo = Math.min(a, b) / 2, hi = Math.max(a, b) / 2;
  const s1 = { ...step("Bestimme die Nullstellen von V.", [
    text(`Für eine ${box.name} wird aus einem rechteckigen Stück ${box.stoff} (${a} cm × ${b} cm) an jeder Ecke ein Quadrat mit der Seitenlänge x abgeschnitten und der Rand hochgeklappt. Das Volumen V (in cm³) ist`), zuschnitt(a, b), { t: "math", tex: `V(x) = x(${a}-2x)(${b}-2x)` }, lm(roots, { fields: 4, decimal: true })],
    `In V(x) = x(${a} − 2x)(${b} − 2x) stehen drei Faktoren. Welchen setzt du zuerst gleich 0?`, `L = {${roots.map(fmt).join("; ")}}`,
    [wl("Satz vom Nullprodukt", "Ein Faktor muss 0 sein.", undefined, [`x = 0`, `${a} − 2x = 0`, `${b} − 2x = 0`]), wl("Lösungen", `x = 0, x = ${fmt(a / 2)}, x = ${fmt(b / 2)}`)]),
    hintRetry: `Ein Produkt ist 0, wenn ein Faktor 0 ist. Setze x = 0, ${a} − 2x = 0 und ${b} − 2x = 0 jeweils einzeln an.` };
  // Bei x = Grenze bliebe keine Grundfläche: „weniger als“ statt „höchstens“ (zählt wie die frühere Fassung)
  const heightGap = nn(lo, [mis(hi, "Die kürzere Seite begrenzt die Höhe: Von ihr werden oben und unten je x abgeschnitten.", "An jeder Seite werden zweimal x abgeschnitten. Ist 2x so lang wie die kürzere Seite, bleibt von ihr nichts mehr übrig.", "Vergleiche beide Seiten: Welche ist zuerst aufgebraucht?", 0, "Die kürzere Seite ist zuerst aufgebraucht."), mis(0, "Bei 0 cm wird nichts hochgeklappt.", "x = 0 ist zwar eine Nullstelle, aber dann entsteht kein Behälter.", "Wähle die größte Höhe, bei der noch ein Behälter entsteht.", 1, "Null ist keine Höhe.")], { unit: "cm", width: 2 });
  const s2 = { ...step("Beantworte die Frage.", [keyLike(text(`Die ${box.name} muss weniger als `, heightGap, " hoch sein."), text(`Die ${box.name} kann höchstens `, heightGap, " hoch werden."))],
    `Von der kürzeren Seite werden 2x abgeschnitten. Bei welcher Höhe ist sie aufgebraucht?`, `Weniger als ${fmt(lo)} cm.`,
    [wl("Nullstellen deuten", `V = 0 bei x = 0, x = ${fmt(lo)} und x = ${fmt(hi)}.`), wl("Sinnvolle Höhe", `Bei x = ${fmt(lo)} ist die kürzere Seite (${Math.min(a, b)} cm) aufgebraucht: Es bleibt keine Grundfläche, das Volumen ist 0. Die Höhe muss also kleiner als ${fmt(lo)} cm sein.`)]),
    hintRetry: `Von der kürzeren Seite (${Math.min(a, b)} cm) verschwinden oben und unten je x. Bei 2x = ${Math.min(a, b)} ist sie aufgebraucht.` };
  void V;
  return { context: "nullst-sachkontext: kiste " + box.name, steps: [s1, s2] };
}));

// ===========================================================================
// 3.5 Linearfaktoren – Anzahl der Nullstellen

// linfak-vielfachheit ---------------------------------------------------------------

function multList(roots: number[], mults: number[]): number[] { return roots.flatMap((r, i) => Array(mults[i]).fill(r) as number[]); }

k11NullstellenBlocks.push(blk("linfak-vielfachheit", (level, rng) => {
  const name = pick(rng, FN);
  let mults: number[], a = 1;
  if (level === 1) { mults = [pick(rng, [2, 2, 1])]; a = pick(rng, [1, 1, 2, -1, 3, -2]); }
  else if (level === 2) { mults = pick(rng, [[2, 1], [1, 2], [2, 1], [1, 2], [2, 2]]); a = pick(rng, [1, 1, 2, -1]); }
  else { mults = pick(rng, [[2, 1, 2], [2, 2, 1], [1, 2, 2], [3, 1], [1, 3], [3, 2], [2, 3], [3, 1, 1], [1, 3, 1]]); a = pick(rng, [1, 1, -1, 2]); }
  const roots = distinctInts(rng, mults.length, -5, 5).sort((x, y) => x - y);
  const all = multList(roots, mults);
  const p = fromRoots(all, a);
  const fig = polyCoord([p], polyWin([p], Math.min(...roots) - 1, Math.max(...roots) + 1, 24));
  const tex = factoredTex(all, a);
  const rows = roots.map((r, i) => ({ r, m: mults[i] }));
  const signMis = roots.map((r) => ({ value: -r, message: "Prüfe die Vorzeichen in den Klammern.", why: "Ein Faktor (x + c) wird 0, wenn x = −c ist. Die Zahl in der Klammer hat das umgekehrte Vorzeichen der Nullstelle.", next: "Setze jede Klammer gleich 0 und löse nach x.", row: 0, short: "(x + c) hat die Nullstelle −c." }));
  const s1 = { ...step(`Bestimme die Nullstellen von ${name}.`, [fnMathTex(name, tex), lm(roots, { fields: 4, mistakes: signMis })],
    `Setze die Klammern in ${factorsText(all, a)} einzeln gleich 0. Welches x macht die erste Klammer 0?`,
    `Nullstellen: ${roots.map(fmt).join("; ")}`,
    [wl("Faktoren gleich 0 setzen", "Ein Faktor ist 0, wenn die Klammer 0 ist.", undefined, rows.map(({ r }) => `${lf(r)} = 0 → x = ${fmt(r)}`)), wl("Lösungsmenge", `L = {${roots.map(fmt).join("; ")}}`)]),
    hintRetry: `Der Faktor ${lf(roots[0])} steht ${mults[0] === 1 ? "einmal" : mults[0] === 2 ? "zweimal" : "dreimal"} da. Für die Nullstelle zählt nur die Klammer, löse ${lf(roots[0])} = 0.` };
  const parts: Inline[] = [];
  rows.forEach(({ r, m }, i) => {
    const berührt = m % 2 === 0;
    parts.push(`Bei x = ${fmt(r)} `);
    parts.push(sel(["schneidet", "berührt"], berührt ? 1 : 0, [misSel(berührt ? 0 : 1,
      berührt ? "Wie oft kommt der Faktor vor? Denke an (x − r)² ≥ 0." : "Der Faktor kommt ungerade oft vor. Wechselt das Vorzeichen?",
      berührt ? "Bei geradem Exponenten ändert der Faktor sein Vorzeichen nicht: Der Graph kommt von einer Seite und geht auf derselben Seite der x-Achse weiter." : "Bei ungeradem Exponenten ändert der Faktor sein Vorzeichen: Der Graph wechselt die Seite der x-Achse.",
      "Zähle, wie oft der Faktor in der Klammerschreibweise steht: gerade oder ungerade Zahl?", 1, berührt ? "Gerade Vielfachheit: berührt." : "Ungerade Vielfachheit: schneidet.")]));
    parts.push(i < rows.length - 1 ? " der Graph die x-Achse. " : " der Graph die x-Achse.");
  });
  const s2 = { ...step("Schneidet oder berührt der Graph die x-Achse?", [fnMathTex(name, tex), { t: "text", parts }],
    `Lies in ${factorsText(all, a)} die Hochzahlen an den Klammern: Was gilt bei gerader, was bei ungerader Hochzahl für den Graphen?`,
    rows.map(({ r, m }) => `x = ${fmt(r)}: ${m % 2 === 0 ? "berührt" : "schneidet"}`).join("; "),
    [wl("Vielfachheit ablesen", "Der Exponent am Faktor sagt, wie oft die Nullstelle vorkommt.", undefined, rows.map(({ r, m }) => `x = ${fmt(r)}: ${m}-fache Nullstelle`)), wl("Regel", "Ungerade Vielfachheit (1, 3, …): Der Graph schneidet die x-Achse. Gerade Vielfachheit (2, 4, …): Der Graph berührt sie nur.")],
    level > 1 ? [fig] : undefined),
    hintRetry: `Der Faktor zu x = ${fmt(rows[0].r)} steht ${rows[0].m === 1 ? "einmal" : rows[0].m === 2 ? "zweimal" : "dreimal"} da. Was bedeutet eine ${rows[0].m % 2 === 0 ? "gerade" : "ungerade"} Hochzahl für den Graphen?` };
  return { context: "linfak-vielfachheit", steps: [s1, s2] };
}));

// linfak-term-aufstellen -------------------------------------------------------------

k11NullstellenBlocks.push(blk("linfak-term-aufstellen", (level, rng) => {
  const name = pick(rng, FN);
  if (level === 1) {
    const [r1, r2] = retry(() => { const v = distinctInts(rng, 2, -6, 6, [0]); return Math.abs(v[0]) !== Math.abs(v[1]) ? v : null; });
    const facs = [-r1, r1, -r2, r2].map((c) => lf(-c)); // (x − r1) … Faktor zur Nullstelle r ist (x − r)
    const order = shuffle(rng, [0, 1, 2, 3]);
    const opts = order.map((i) => facs[i]);
    const right = (r: number) => opts.indexOf(lf(r));
    const wrongFor = (r: number) => opts.indexOf(lf(-r));
    const sf = (r: number): SelectGap => {
      const other = r === r1 ? r2 : r1;
      return sel(opts, right(r), [
        misSel(wrongFor(r), `Setze ${fmt(r)} in deinen Faktor ein: Kommt 0 heraus?`, "Ein Linearfaktor gehört zu einer Nullstelle, wenn er genau dort 0 wird. Bei deiner Wahl steht in der Klammer das falsche Vorzeichen.", "Setze die Nullstelle in den Faktor ein: Kommt 0 heraus?", 0, "Faktor und Nullstelle haben entgegengesetzte Vorzeichen in der Klammer."),
        misSel(opts.indexOf(lf(other)), `Das ist der Faktor zur Nullstelle ${fmt(other)}.`, `Setze ${fmt(r)} in deinen Faktor ein: Kommt 0 heraus?`, `Setze die gesuchte Nullstelle ${fmt(r)} in den Faktor ein.`, 0, `Der Faktor muss bei x = ${fmt(r)} null werden.`),
        misSel(opts.indexOf(lf(-other)), `Das ist der Faktor zur Nullstelle ${fmt(-other)}.`, `Setze ${fmt(r)} in deinen Faktor ein: Kommt 0 heraus?`, `Setze die gesuchte Nullstelle ${fmt(r)} in den Faktor ein.`, 0, `Der Faktor muss bei x = ${fmt(r)} null werden.`),
      ]);
    };
    const s1 = { ...step("Wähle den Linearfaktor zu jeder Nullstelle.", [text(`Zur Nullstelle ${fmt(r1)} gehört der Faktor `, sf(r1), "."), text(`Zur Nullstelle ${fmt(r2)} gehört der Faktor `, sf(r2), ".")],
      `Zur Nullstelle ${fmt(r1)}: Welche Zahl steht in der Klammer von (x − …), damit der Faktor bei ${fmt(r1)} null wird?`,
      `${lf(r1)} und ${lf(r2)}`,
      [wl("Faktor zur Nullstelle", "Zu einer Nullstelle r gehört der Faktor (x − r).", undefined, [`r = ${fmt(r1)}: ${lf(r1)}`, `r = ${fmt(r2)}: ${lf(r2)}`])]),
      hintRetry: `Bei x = ${fmt(r1)} wird die Klammer zu null. Das passiert, wenn darin die Gegenzahl von ${fmt(r1)} steht; prüfe das genauso für ${fmt(r2)}.` };
    const s2 = { ...step("Schreibe den Term als Produkt.", [text(`${name}(x) = `, tf(factorsInput([r1, r2]), { form: "linear-factors" }))],
      `Schreibe die Faktoren zu ${fmt(Math.min(r1, r2))} und ${fmt(Math.max(r1, r2))} nebeneinander. Multiplizieren brauchst du nicht.`, `${name}(x) = ${factorsText([r1, r2])}`,
      [wl("Faktoren multiplizieren", "Der Term hat beide Nullstellen, wenn beide Faktoren darin stehen.", undefined, [`${name}(x) = ${factorsText([r1, r2])}`])]),
      hintRetry: `Setze die erste Klammer ${lf(r1)} hin. Die zweite Klammer gehört zur Nullstelle ${fmt(r2)}, dazwischen steht ein Malpunkt.` };
    return { context: "linfak-term-aufstellen", steps: [s1, s2] };
  }
  let roots: number[], a = 1, desc: string;
  if (level === 2) {
    roots = coin(rng) ? [0, ...distinctInts(rng, 2, -6, 6, [0])] : distinctInts(rng, 3, -6, 6);
    roots = roots.sort((x, y) => x - y);
    desc = `Der Graph von ${name} hat die Nullstellen ${roots.map(fmt).join(", ")}.`;
  } else {
    a = pick(rng, [-2, -1, 2, 3, 0.5, -0.5, -3]);
    if (coin(rng)) { roots = distinctInts(rng, 2, -5, 5).sort((x, y) => x - y); desc = `${name} hat die Nullstellen ${fmt(roots[0])} und ${fmt(roots[1])}. Der Faktor vor den Klammern ist ${fmt(a)}.`; }
    else { const [d, e] = distinctInts(rng, 2, -5, 5); roots = [d, d, e]; desc = `${name} hat die doppelte Nullstelle ${fmt(d)} und die einfache Nullstelle ${fmt(e)}. Der Faktor vor den Klammern ist ${fmt(a)}.`; }
  }
  const ans = factorsInput(roots, a);
  const retryTerm = level === 2
    ? `Fange mit ${lf(roots[0])} an. Jede weitere Nullstelle bekommt ihre eigene Klammer.`
    : new Set(roots).size < roots.length
      ? `Beginne mit ${lf(roots[0])} und stelle ${fmt(a)} davor. Die doppelte Nullstelle bekommt ihre Klammer zweimal.`
      : `Beginne mit ${lf(roots[0])} und stelle ${fmt(a)} davor. Jede weitere Nullstelle bekommt ihre eigene Klammer.`;
  const s = { ...step("Schreibe den Term in Linearfaktorform.", [text(desc), text(`${name}(x) = `, tf(ans, { form: "linear-factors" }))],
    level === 2 ? `Die Nullstellen sind ${roots.map(fmt).join(", ")}. ${roots.includes(0) ? "Welche Klammer gehört zu 0, und welche Vorzeichen stehen in den anderen?" : "Welches Vorzeichen bekommt die Zahl in jeder Klammer?"}` : `Der Faktor ${fmt(a)} bleibt vor den Klammern. Welche Klammern gehören zu den Nullstellen ${roots.map(fmt).join(", ")}?`,
    `${name}(x) = ${factorsText(roots, a)}`,
    [wl("Faktoren bilden", "Zu jeder Nullstelle r gehört der Faktor (x − r).", undefined, [...new Set(roots)].map((r) => `r = ${fmt(r)}: ${lf(r)}`)), wl("Term aufschreiben", `${name}(x) = ${factorsText(roots, a)}`)]),
    hintRetry: retryTerm };
  return { context: "linfak-term-aufstellen", steps: [s] };
}));

// linfak-ausmultiplizieren ------------------------------------------------------------

k11NullstellenBlocks.push(blk("linfak-ausmultiplizieren", (level, rng) => {
  const name = pick(rng, FN);
  let roots: number[], a = 1;
  if (level === 1) roots = distinctInts(rng, 2, -5, 5, [0]);
  else if (level === 2) roots = distinctInts(rng, 3, -4, 4);
  else { const [d, e] = distinctInts(rng, 2, -3, 3); roots = [d, d, e]; a = pick(rng, [-2, 2, -1, 3, -3, 2]); }
  const p = fromRoots(roots, a);
  const deg = degree(p);
  const exps = level === 1 ? [] : [0, 1, 2].filter((k) => k < deg);
  const k = exps.length ? pick(rng, exps) : -1;
  const tex = factoredTex(roots, a);
  const ms: { term: string; message: string; why: string; next: string; row: number; short: string }[] = [];
  if (level === 3 && roots[0] !== 0) {
    const [d, e] = [roots[0], roots[2]];
    const wrong = scale(mul([d * d, 0, 1], [-e, 1]), a);
    const sgn = d < 0 ? "+" : "−";
    ms.push({ term: pin(wrong), message: `${lf(d)}² ist nicht x² + ${fmt(d * d)}. Schreibe die Klammer zweimal auf.`, why: `Beim Quadrieren einer Klammer entsteht ein Mischglied: (x ${sgn} ${fmt(Math.abs(d))})² = x² ${sgn} ${fmt(2 * Math.abs(d))}x + ${fmt(d * d)}.`, next: `Schreibe ${lf(d)}² als ${lf(d)}${lf(d)} und multipliziere beide Klammern aus.`, row: 0, short: `(x ${sgn} ${fmt(Math.abs(d))})² = x² ${sgn} ${fmt(2 * Math.abs(d))}x + ${fmt(d * d)}.` });
  }
  const neg = fromRoots(roots.map((r) => -r), a);
  ms.push({ term: pin(neg), message: "Achte auf die Vorzeichen: (x − 2) und (x + 2) sind verschieden.", why: "Die Zahl in der Klammer hat das Vorzeichen der Nullstelle umgekehrt. Beim Ausmultiplizieren kommt sie mit diesem Vorzeichen in den Term.", next: "Multipliziere Schritt für Schritt und achte bei jedem Produkt auf das Vorzeichen.", row: 0, short: "Vorzeichen beim Ausmultiplizieren prüfen." });
  const zero0 = roots[0] === 0, zero1 = roots[1] === 0;
  const retryMul = level === 1
    ? `Die beiden x-Glieder ergeben x². Danach multiplizierst du jedes Glied der ersten Klammer mit jedem der zweiten.`
    : zero0 && zero1
      ? `Der Faktor x² ist keine Klammer: Multipliziere jedes Glied von ${lf(roots[2])} mit x².`
      : zero0 || zero1
        ? `Der Faktor x wirkt wie eine Klammer: Multipliziere jedes Glied von ${lf(zero0 ? roots[1] : roots[0])} mit x.`
        : `Nimm zuerst ${lf(roots[0])} mal ${lf(roots[1])}: Die x-Glieder ergeben x², dazu kommen die Mischglieder.`;
  const s1 = { ...step("Multipliziere aus und fasse zusammen.", [fnMathTex(name, tex), text(`${name}(x) = `, tf(pin(p), { form: "combined", mistakes: ms }))],
    level === 1 ? `Nimm in ${tex} zuerst die beiden x-Glieder: Welches Produkt entsteht?` : `Multipliziere in ${a === 1 ? "" : fmt(a) + " · "}${factorsText(roots, 1)} zuerst zwei der ${roots.includes(0) ? "Faktoren" : "Klammern"} aus. Welche zwei wählst du?`,
    `${name}(x) = ${polyText(p)}`,
    [wl("Ausmultiplizieren", "Multipliziere Schritt für Schritt, bei drei Faktoren zuerst zwei Klammern.", undefined, [`${name}(x) = ${factorsText(roots, a)}`]), wl("Zusammenfassen", `${name}(x) = ${polyText(p)}`)]),
    hintRetry: retryMul };
  let s2;
  if (level === 1) {
    s2 = step("Gib den Grad an.", [text(`Der Grad von ${name} ist `, nn(deg, []), ".")],
      `Schau auf ${tex}: Welche Hochzahl hat das Glied mit dem höchsten x?`, `Grad ${deg}`, [wl("Höchste Hochzahl", `Im ausmultiplizierten Term ist ${name === "f" ? "x" : "x"}${sup(deg)} die höchste Potenz.`), wl("Grad", `Der Grad ist ${deg}.`)]);
  } else {
    const coef = p[k] ?? 0;
    const others = trim(p).map((c, i) => ({ c, i })).filter(({ c, i }) => i !== k && c !== 0 && c !== coef);
    const ms2 = others.slice(0, 2).map(({ c, i }) => mis(c, `Das ist der Koeffizient von ${i === 0 ? "x⁰ (Absolutglied)" : i === 1 ? "x" : "x" + sup(i)}. Gesucht ist ein anderer.`, "Der Koeffizient gehört zu genau einer Potenz von x: Er steht vor dem x mit dieser Hochzahl.", "Lies im ausmultiplizierten Term die Zahl vor der gesuchten Potenz ab.", 0, "Zahl vor der richtigen Potenz ablesen."));
    const lab = k === 0 ? "Das Absolutglied ist " : k === 1 ? "Der Koeffizient von x ist " : `Der Koeffizient von x${sup(k)} ist `;
    s2 = step("Lies einen Koeffizienten ab.", [text(`${lab}`, nn(coef, ms2), ".")],
      "Schau im ausmultiplizierten Term nach. Fehlt die Potenz, ist der Koeffizient 0.", `${lab}${fmt(coef)}`,
      [wl("Term ansehen", `${name}(x) = ${polyText(p)}`), wl("Koeffizient ablesen", `${lab}${fmt(coef)}${coef === 0 ? " (die Potenz fehlt)" : ""}.`)]);
  }
  const steps: Draft["steps"] = [s1];
  if (level === 2) {
    const uniq = [...new Set(roots)].sort((x, y) => x - y);
    steps.push(step("Welche Nullstellen hat dein ausmultiplizierter Term?", [fnMath(name, p), lm(roots, { fields: 4, decimal: true })],
      `Prüfe mit dem Term ${polyText(p)}: Für welche x-Werte wird er 0?`,
      `L = {${uniq.map(fmt).join("; ")}}`,
      uniq.map((r) => wl(`x = ${fmt(r)}`, `${name}(${fmt(r)}) = 0`, undefined, [begriffEinsetzen(name, p, r).text]))));
  }
  steps.push(s2);
  return { context: "linfak-ausmultiplizieren", steps };
}));

// linfak-zerlegen -----------------------------------------------------------------

k11NullstellenBlocks.push(blk("linfak-zerlegen", (level, rng) => {
  const name = pick(rng, FN);
  const faktorWorked = (roots: number[], a: number, p: Poly) => [
    wl("Nullstellen bestimmen", `Löse ${name}(x) = 0.`, undefined, [...solveLines(p, roots), `L = {${[...new Set(roots)].sort((x, y) => x - y).map(fmt).join("; ")}}`]),
    wl("Linearfaktoren bilden", `Zu jeder Nullstelle r gehört der Faktor (x − r); der Faktor vor dem höchsten Glied bleibt davor.`, undefined, [`${name}(x) = ${factorsText(roots, a)}`]),
    ...(a !== 1 ? [wl("Kontrolle", `Der höchste Koeffizient von ${name} ist ${fmt(a)}: Er steht als Faktor vor den Klammern.`, undefined, [polyText(p)])] : []),
  ];
  const signMs = (roots: number[]) => [...new Set(roots)].map((r) => ({ value: -r, message: "Prüfe die Vorzeichen deiner Lösungen.", why: "Setze probeweise ein: Bei einer Nullstelle muss der Funktionswert 0 sein. Mit dem falschen Vorzeichen kommt nicht 0 heraus.", next: "Setze deine Zahl in den Term ein und rechne nach.", row: 0, short: "Durch Einsetzen prüfen." }));
  if (level <= 2) {
    let roots: number[], a = 1;
    if (level === 1) roots = distinctInts(rng, 2, -8, 8, [0]);
    else if (coin(rng)) { roots = distinctInts(rng, 2, -5, 5, [0]); a = pick(rng, [2, 3, -1, -2, 2]); }
    else { const k = randInt(rng, 2, 5); roots = coin(rng) ? [-k, 0, k] : [0, ...distinctInts(rng, 2, -5, 5, [0])]; a = pick(rng, [1, 1, 2, -1]); }
    roots = roots.sort((x, y) => x - y);
    const p = fromRoots(roots, a);
    const retryRoots = level === 1
      ? `Lies p = ${fmt(p[1])} und q = ${fmt(p[0])} ab. Setze beides in die p-q-Formel ein.`
      : p[0] === 0
        ? `Klammere x aus: Dann bleibt x · (${polyText(p.slice(1))}). Den quadratischen Faktor setzt du gleich null und löst ihn mit der p-q-Formel.`
        : `Teile durch ${fmt(a)}: Dann steht ${polyText(scale(p, 1 / a))} = 0. Lies p und q ab und setze sie ein.`;
    const s1 = { ...step(`Bestimme die Nullstellen von ${name}.`, [fnMath(name, p), lm(roots, { fields: 4, mistakes: signMs(roots) })],
      level === 1 ? `In ${polyText(p)} steht ${fmt(p[2])} vor x². Was teilst du vor der p-q-Formel weg?` : p[0] === 0 ? `In ${polyText(p)} fehlt das Glied ohne x. Welche Hochzahl von x steckt in jedem Glied?` : `In ${polyText(p)} steckt in allen Gliedern der Faktor ${fmt(a)}. Was steht nach dem Ausklammern in der Klammer?`, `L = {${roots.map(fmt).join("; ")}}`,
      [wl("Gleichung lösen", `Setze ${name}(x) = 0 und löse.`, undefined, [...solveLines(p, roots), `L = {${roots.map(fmt).join("; ")}}`])]),
      hintRetry: retryRoots };
    const s2 = { ...step("Zerlege den Term in Linearfaktoren.", [text(`${name}(x) = `, tf(factorsInput(roots, a), { form: "linear-factors" }))],
      `Die Nullstellen stehen in deiner Lösungsmenge. Welche Klammern gehören bei ${fmt(a)} vor dem höchsten Glied dazu?`, `${name}(x) = ${factorsText(roots, a)}`, faktorWorked(roots, a, p)),
      hintRetry: `Zu jeder Nullstelle r gehört (x − r). Beginne mit ${lf(roots[0])}; den Faktor ${fmt(a)} schreibst du davor.` };
    return { context: "linfak-zerlegen", steps: [s1, s2] };
  }
  const nein = coin(rng);
  let p: Poly, roots: number[], a = 1, rest: Poly | null = null, fullRoots: number[];
  if (!nein) {
    const zs = sample(rng, [1, 4, 9, 16], 2);
    a = pick(rng, [1, 1, 2, -1]);
    p = scale([zs[0] * zs[1], 0, -(zs[0] + zs[1]), 0, 1], a);
    roots = zs.flatMap((z) => [-Math.sqrt(z), Math.sqrt(z)]).sort((x, y) => x - y);
    fullRoots = roots;
  } else {
    const k = randInt(rng, 1, 3);
    const c = pick(rng, [1, 4, 9, 2]);
    rest = [c, 0, 1];
    p = mul([-k * k, 0, 1], rest);
    roots = [-k, k];
    fullRoots = roots;
  }
  const subWorked = nein
    ? [wl("Substitution", "z = x² macht aus der Gleichung eine quadratische Gleichung in z."), wl("Lösungen", `Nur ein z-Wert ist positiv und liefert x-Werte: ${roots.map(fmt).join("; ")}.`), wl("Lösungsmenge", `L = {${roots.map(fmt).join("; ")}}`)]
    : [wl("Substitution", "z = x² macht aus der Gleichung eine quadratische Gleichung in z."), wl("Lösungen", `Beide z-Werte sind positiv: vier x-Werte.`), wl("Lösungsmenge", `L = {${roots.map(fmt).join("; ")}}`)];
  const s1 = { ...step(`Bestimme die Nullstellen von ${name}.`, [fnMath(name, p), lm(roots, { fields: 4, mistakes: signMs(roots) })],
    `In ${polyText(p)} kommen nur x⁴ und x² vor. Was setzt du für x² ein?`, `L = {${roots.map(fmt).join("; ")}}`, subWorked),
    hintRetry: `Mit z = x² lautet die Gleichung ${polyText([p[0], p[2], p[4]]).replace(/x/g, "z")} = 0. Löse sie zuerst in z.` };
  const s2 = step("Lässt sich der Term vollständig in Linearfaktoren zerlegen?", [text("Vollständig zerlegbar: ", sel(["ja", "nein"], nein ? 1 : 0, [nein
    ? misSel(0, "Hat x² + c = 0 eine Lösung? Prüfe, ob ein Quadrat negativ sein kann.", "Ein Linearfaktor gehört nur zu einer Nullstelle. Der Faktor x² + c mit positivem c hat keine Nullstelle, also lässt er sich nicht weiter zerlegen.", "Vergleiche die Anzahl der Nullstellen mit dem Grad des Terms.", 0, "Weniger Nullstellen als der Grad: nicht vollständig zerlegbar.")
    : misSel(1, "Jede Nullstelle liefert einen Linearfaktor. Wie viele Nullstellen hast du, wie groß ist der Grad?", "Hat der Term so viele Nullstellen wie sein Grad, geht die Zerlegung vollständig auf.", "Vergleiche die Anzahl der Nullstellen mit dem Grad des Terms.", 0, "Anzahl der Nullstellen = Grad: vollständig zerlegbar.")]), ".")],
    `Der Term hat Grad ${degree(p)}. Wie viele Nullstellen hast du in der Lösungsmenge gefunden?`, nein ? "Nein: nur zwei Nullstellen bei Grad 4." : "Ja: vier Nullstellen bei Grad 4.",
    [wl("Anzahl vergleichen", `Der Term hat Grad 4 und ${roots.length} Nullstellen.`), wl("Entscheiden", nein ? "Es fehlen zwei Nullstellen: nicht vollständig zerlegbar." : "Es gibt vier Linearfaktoren: Die Zerlegung ist vollständig.")]);
  const full = { ...step("Zerlege den Term in Linearfaktoren.", [text(`${name}(x) = `, tf(factorsInput(fullRoots, nein ? 1 : a), { form: "linear-factors" }))],
    `Der Faktor ${fmt(nein ? 1 : a)} steht vor den Klammern. Welche Klammern gehören zu den gefundenen Nullstellen?`, `${name}(x) = ${factorsText(fullRoots, nein ? 1 : a)}`, faktorWorked(fullRoots, nein ? 1 : a, p)),
    hintRetry: `Beginne mit ${lf(fullRoots[0])}. Für jede weitere Nullstelle kommt eine eigene Klammer dazu, der Faktor ${fmt(nein ? 1 : a)} steht davor.` };
  const partial = { ...step("Zerlege so weit wie möglich.", [{ t: "math", tex: `${name}(x) = \\slot{0}\\cdot\\slot{1}`, slots: [tf(factorsInput(roots), { form: "linear-factors" }), tf(pin(rest ?? [1, 0, 1]))] }],
    `Der Term hat Grad ${degree(p)}. Welcher Faktor ohne Nullstelle bleibt stehen?`, `${name}(x) = ${factorsText(roots)}(${polyText(rest ?? [1, 0, 1])})`,
    [wl("Linearfaktoren", `Zu den Nullstellen ${roots.map(fmt).join(", ")} gehören die Faktoren ${factorsText(roots)}.`), wl("Restfaktor", `Der Rest ${polyText(rest ?? [1, 0, 1])} hat keine Nullstelle und bleibt stehen.`)]),
    hintRetry: `Beginne mit ${lf(roots[0])}. Der Faktor ohne Nullstelle hat die Hochzahl 2 und bleibt als zweiter Faktor stehen.` };
  // beide bedingten Schritte sind inhaltlich dieselbe (richtige) Zerlegung; nur einer wird gezeigt
  const last = nein ? partial : full;
  return { context: nein ? "linfak-zerlegen: nein" : "linfak-zerlegen: ja", steps: [s1, s2, { ...last, showIf: { step: 1, equals: [0] } }, { ...last, showIf: { step: 1, equals: [1] } }] };
}));

// linfak-anzahl-nullstellen ------------------------------------------------------------

interface Aussage { text: string; ok: boolean; why: string }
const isOdd = (n: number) => n % 2 === 1;
const listAnd = (xs: number[]) => (xs.length < 2 ? xs.map(fmt).join("") : `${xs.slice(0, -1).map(fmt).join(", ")} und ${fmt(xs[xs.length - 1])}`);

function trueAussagen(rng: Rng): (() => Aussage)[] {
  return [
    () => { const n = pick(rng, [3, 5, 7]); return { text: `Eine ganzrationale Funktion vom Grad ${n} hat mindestens eine Nullstelle.`, ok: true, why: "Bei ungeradem Grad zeigen die Enden des Graphen in verschiedene Richtungen: Der Graph muss die x-Achse schneiden." }; },
    () => { const n = pick(rng, [4, 5, 6]); const rts = sample(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5], n); return { text: `Eine Funktion vom Grad ${n} hat die Nullstellen ${listAnd(rts.sort((x, y) => x - y))}. Mehr Nullstellen sind nicht möglich.`, ok: true, why: `Der Grad ${n} erlaubt höchstens ${n} Nullstellen. Alle sind schon gefunden.` }; },
    () => { const a = randInt(rng, 1, 6); return { text: `Der Graph ist punktsymmetrisch zum Ursprung und ${a} ist eine Nullstelle. Dann ist auch ${fmt(-a)} eine Nullstelle.`, ok: true, why: "Punktsymmetrie: f(−x) = −f(x). Ist f(a) = 0, dann ist auch f(−a) = 0." }; },
    () => { const a = randInt(rng, 1, 6); return { text: `Der Graph ist achsensymmetrisch zur y-Achse und ${a} ist eine Nullstelle. Dann ist auch ${fmt(-a)} eine Nullstelle.`, ok: true, why: "Achsensymmetrie: f(−x) = f(x). Ist f(a) = 0, dann ist auch f(−a) = 0." }; },
    () => ({ text: "Ist der Graph punktsymmetrisch zum Ursprung, dann ist 0 eine Nullstelle.", ok: true, why: "Aus f(−0) = −f(0) folgt f(0) = 0." }),
    () => { const c = pick(rng, [1, 4, 9, 2, 5]); return { text: `Die Funktion f(x) = x⁴ + ${c} hat keine Nullstelle.`, ok: true, why: `x⁴ ist nie negativ, also ist x⁴ + ${c} immer größer als 0.` }; },
    () => { const n = pick(rng, [3, 4, 5]); return { text: `Eine Funktion vom Grad ${n} hat die Nullstelle 1. Sie hat höchstens ${n - 1} weitere Nullstellen.`, ok: true, why: `Höchstens ${n} Nullstellen insgesamt: eine ist schon da, also höchstens ${n - 1} weitere.` }; },
  ];
}
function falseAussagen(rng: Rng): (() => Aussage)[] {
  return [
    () => { const n = pick(rng, [3, 4, 5, 6]); return { text: `Jede ganzrationale Funktion vom Grad ${n} hat genau ${n} Nullstellen.`, ok: false, why: `Der Grad nennt nur die höchste mögliche Anzahl. ${isOdd(n) ? `x${sup(n)} hat nur die Nullstelle 0` : `x${sup(n)} + 1 hat keine Nullstelle`}.` }; },
    () => { const n = pick(rng, [2, 4, 6]); return { text: `Eine ganzrationale Funktion vom Grad ${n} hat immer mindestens eine Nullstelle.`, ok: false, why: `Bei geradem Grad kann der Graph ganz über der x-Achse verlaufen, z. B. x${sup(n)} + 1.` }; },
    () => { const n = pick(rng, [2, 3, 4]); return { text: `Eine Funktion vom Grad ${n} kann ${n + 1} Nullstellen haben.`, ok: false, why: `Ein Term vom Grad ${n} hat höchstens ${n} Nullstellen.` }; },
    () => { const n = pick(rng, [4, 5]); const rts = sample(rng, [-3, -2, -1, 1, 2, 3, 4], n - 1); return { text: `Eine Funktion vom Grad ${n} hat die Nullstellen ${listAnd(rts.sort((x, y) => x - y))}. Sie kann noch zwei weitere Nullstellen haben.`, ok: false, why: `Insgesamt sind höchstens ${n} Nullstellen möglich, ${n - 1} sind schon da: Es kann höchstens noch eine weitere geben.` }; },
    () => { const a = randInt(rng, 1, 6); return { text: `Der Graph ist achsensymmetrisch zur y-Achse und ${a} ist eine Nullstelle. Dann ist auch 0 eine Nullstelle.`, ok: false, why: `Aus der Symmetrie folgt nur: Auch ${fmt(-a)} ist Nullstelle. Über 0 sagt sie nichts.` }; },
    () => { const c = pick(rng, [1, 4, 9, 16]); return { text: `Die Funktion f(x) = x² + ${c} hat zwei Nullstellen.`, ok: false, why: `x² ist nie negativ, also ist x² + ${c} immer größer als 0: keine Nullstelle.` }; },
    () => { const n = pick(rng, [3, 4, 5]); return { text: `Eine Funktion vom Grad ${n} hat die Nullstelle 1. Sie hat dann mindestens eine weitere Nullstelle.`, ok: false, why: `Der Grad nennt nur die höchste mögliche Anzahl. Weitere Nullstellen müssen nicht existieren, z. B. bei ${n === 3 ? "(x − 1)(x² + 1)" : n === 4 ? "(x − 1)²(x² + 1)" : "(x − 1)(x² + 1)²"}.` }; },
  ];
}

k11NullstellenBlocks.push(blk("linfak-anzahl-nullstellen", (level, rng) => {
  const name = pick(rng, FN);
  if (level === 1) {
    if (coin(rng, 0.3)) {
      const n = randInt(rng, 3, 6);
      const k = randInt(rng, 1, n - 1);
      const rts = sample(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5], k).sort((x, y) => x - y);
      return { context: "linfak-anzahl: noch", steps: [{ ...step("Wie viele Nullstellen sind noch möglich?", [text(`${name} hat den Grad ${n} und ${k === 1 ? "die Nullstelle" : "die Nullstellen"} ${listAnd(rts)}. Es gibt höchstens noch `, nn(n - k, [mis(n, `Die ${k === 1 ? "bekannte Nullstelle zählt" : "bekannten Nullstellen zählen"} schon mit.`, "Der Grad nennt die höchste Zahl aller Nullstellen. Die schon gefundenen gehören dazu.", "Ziehe die schon bekannten Nullstellen ab.", 0, "Insgesamt höchstens n; bekannte abziehen.")], { width: 1 }), " weitere Nullstellen.")],
        `Der Grad ist ${n}, bekannt sind ${k}. Was ziehst du voneinander ab?`, `${n} − ${k} = ${n - k}`,
        [wl("Höchstens insgesamt", `Grad ${n}: höchstens ${n} Nullstellen.`), wl("Schon bekannt", `${k} ${k === 1 ? "Nullstelle ist" : "Nullstellen sind"} schon gefunden.`), wl("Rest", `${n} − ${k} = ${n - k}`)]),
        hintRetry: `Insgesamt sind bei Grad ${n} höchstens ${n} Nullstellen möglich. Davon kennst du schon ${k}.` }] };
    }
    const n = randInt(rng, 2, 5);
    const mn = isOdd(n) ? 1 : 0;
    const w = randInt(rng, 0, 2);
    const parts = (g1: Inline, g2: Inline): Inline[] => [
      [`Eine ganzrationale Funktion vom Grad ${n} hat mindestens `, g1, " und höchstens ", g2, " Nullstellen."],
      [`${name} ist ganzrational und hat den Grad ${n}. Die Anzahl der Nullstellen liegt zwischen mindestens `, g1, " und höchstens ", g2, "."],
      [`Wie viele Nullstellen kann ${name} vom Grad ${n} haben? Mindestens `, g1, ", höchstens ", g2, "."],
    ][w];
    const g1 = nn(mn, isOdd(n) ? [mis(0, "Bei ungeradem Grad kommen die Enden des Graphen von verschiedenen Seiten der x-Achse.", "Bei ungeradem Grad zeigt ein Ende nach oben, das andere nach unten. Dazwischen muss der Graph die x-Achse schneiden.", "Überlege, wohin die Enden des Graphen zeigen.", 0, "Ungerader Grad: mindestens eine Nullstelle.")] : [mis(1, `Denke an ${name}(x) = x${sup(n)} + 1: Hat sie eine Nullstelle?`, "Bei geradem Grad kann der Graph ganz über der x-Achse verlaufen.", "Suche ein Beispiel ohne Nullstelle.", 0, "Gerader Grad: es kann null Nullstellen geben.")], { width: 1 });
    const g2 = nn(n, [mis(n - 1, "Ein Term vom Grad n kann n Nullstellen haben, zum Beispiel (x − 1)(x − 2)(x − 3) bei Grad 3.", "Jede Nullstelle liefert einen Linearfaktor. Bei n Faktoren entsteht der Grad n.", "Schreibe ein Produkt mit möglichst vielen verschiedenen Linearfaktoren auf.", 0, "Höchstens so viele wie der Grad."), mis(n + 1, "Mehr Nullstellen als der Grad gibt es nie.", "Jeder Linearfaktor erhöht den Grad um 1: n + 1 Nullstellen hätten Grad n + 1.", "Schreibe ein Produkt mit möglichst vielen Linearfaktoren auf und zähle den Grad.", 0, "Höchstens so viele wie der Grad.")], { width: 1 });
    return { context: "linfak-anzahl: grad", steps: [{ ...step("Gib die kleinste und die größte mögliche Anzahl an.", [{ t: "text", parts: parts(g1, g2) }],
      `Der Grad ist ${n}. Wie viele Linearfaktoren passen höchstens hinein?`,
      `Mindestens ${mn}, höchstens ${n}.`,
      [wl("Höchstens", `Jede Nullstelle braucht einen Linearfaktor. Bei Grad ${n} passen höchstens ${n} Faktoren hinein.`), wl("Mindestens", isOdd(n) ? "Bei ungeradem Grad zeigen die Enden in entgegengesetzte Richtungen: mindestens eine Nullstelle." : `Bei geradem Grad kann der Graph die x-Achse verfehlen, z. B. x${sup(n)} + 1: mindestens 0.`)]),
      hintRetry: `Bei Grad ${n} passen höchstens ${n} Linearfaktoren hinein. Für die kleinste Anzahl zählt, ob ${n} gerade oder ungerade ist.` }] };
  }
  if (level === 2) {
    const n = randInt(rng, 4, 9);
    const mn = isOdd(n) ? 1 : 0;
    const even = !isOdd(n);
    const w2 = randInt(rng, 0, 2);
    const BEG = ["Bei geradem Grad zeigen beide Enden des Graphen in dieselbe Richtung: Er muss die x-Achse nicht erreichen.", "Bei ungeradem Grad zeigen die Enden in verschiedene Richtungen: Der Graph muss die x-Achse mindestens einmal schneiden.", "Der Grad nennt genau die Anzahl der Nullstellen."];
    const right = even ? 0 : 1;
    const order = shuffle(rng, [0, 1, 2]);
    const s1 = { ...step("Gib die kleinste und die größte mögliche Anzahl an.", [{ t: "text", parts: [[`${name} ist ganzrational vom Grad ${n}. Sie hat mindestens `, `Die Funktion ${name} hat den Grad ${n} und ist ganzrational. Ihre Anzahl an Nullstellen liegt zwischen mindestens `, `Für ${name} mit Grad ${n} gilt: Der Graph hat mindestens `][w2], nn(mn, isOdd(n) ? [mis(0, "Denke an die Enden des Graphen: Zeigen sie in dieselbe Richtung?", "Bei ungeradem Grad zeigt ein Ende nach oben, das andere nach unten.", "Überlege, wohin die Enden des Graphen zeigen.", 0, "Ungerader Grad: mindestens eine Nullstelle.")] : [mis(1, `Denke an x${sup(n)} + 1: Hat sie eine Nullstelle?`, "Bei geradem Grad kann der Graph ganz über der x-Achse verlaufen.", "Suche ein Beispiel ohne Nullstelle.", 0, "Gerader Grad: es kann null Nullstellen geben.")], { width: 1 }), " und höchstens ", nn(n, [mis(n - 1, "Ein Produkt aus n verschiedenen Linearfaktoren hat n Nullstellen.", "Jeder Linearfaktor liefert eine Nullstelle und erhöht den Grad um 1.", "Schreibe ein Produkt aus möglichst vielen Linearfaktoren auf.", 0, "Höchstens so viele wie der Grad.")], { width: 1 }), " Nullstellen."] }],
      `Der Grad ist ${n}. Wie viele Nullstellen sind mindestens, wie viele höchstens möglich?`, `Mindestens ${mn}, höchstens ${n}.`,
      [wl("Höchstens", `Grad ${n}: höchstens ${n} Linearfaktoren, also höchstens ${n} Nullstellen.`), wl("Mindestens", even ? `Gerader Grad: x${sup(n)} + 1 hat keine Nullstelle, also mindestens 0.` : "Ungerader Grad: die Enden zeigen in verschiedene Richtungen, also mindestens 1.")]),
      hintRetry: `Bei Grad ${n} passen höchstens ${n} Linearfaktoren hinein. Für die kleinste Anzahl zählt, ob ${n} gerade oder ungerade ist.` };
    const s2 = step("Wähle die passende Begründung für die kleinste Anzahl.", [{ t: "choice", options: order.map((i) => BEG[i]), answer: [order.indexOf(right)], mistakes: order.map((i, idx) => ({ i, idx })).filter(({ i }) => i !== right).map(({ i, idx }) => ({ option: idx, message: i === 2 ? "Der Grad nennt nur die höchste mögliche Anzahl." : "Das stimmt, gilt aber für den anderen Fall. Ist der Grad gerade oder ungerade?", why: i === 2 ? "Die Anzahl der Nullstellen hängt vom Term ab: x⁴ + 1 hat keine, (x − 1)(x − 2)(x − 3)(x − 4) hat vier." : "Die Begründung passt nur zu einem geraden bzw. nur zu einem ungeraden Grad.", next: `Prüfe, ob ${n} gerade oder ungerade ist.`, row: 0, short: "Gerade oder ungerade Hochzahl prüfen." })) }],
      `Ist der Grad durch 2 teilbar? Wohin zeigen dann die Enden des Graphen?`, BEG[right],
      [wl("Art des Grades", `${n} ist ${even ? "gerade" : "ungerade"}.`), wl("Begründung", BEG[right])]);
    return { context: "linfak-anzahl: begruendung", steps: [s1, s2] };
  }
  const right = quota(rng, 3, 0.45);
  const used = new Set<number>();
  const ts = trueAussagen(rng), fs = falseAussagen(rng);
  const items: Aussage[] = right.map((ok) => { const pool = ok ? ts : fs; const i = retry(() => { const k = randInt(rng, 0, pool.length - 1); return used.has((ok ? 0 : 100) + k) ? null : k; }); used.add((ok ? 0 : 100) + i); return pool[i](); });
  const parts = items.map((a) => text(a.text + " ", sel(WF, a.ok ? 0 : 1, [{ option: a.ok ? 1 : 0, message: a.why, why: a.why, next: "Nimm ein Beispiel oder denke an die Enden des Graphen.", row: 0, short: a.why } as never])));
  return { context: "linfak-anzahl: aussagen", steps: [step("Stimmt die Aussage?", parts,
    `Nimm die erste Aussage: Finde ein Beispiel, das sie bestätigt, oder eines, das sie widerlegt.`, items.map((a) => `${a.ok ? "wahr" : "falsch"}: ${a.why}`).join(" "),
    items.map((a, i) => wl(`Aussage ${i + 1}`, `${a.ok ? "Wahr" : "Falsch"}: ${a.why}`)))] };
}));

// linfak-graph-zuordnen --------------------------------------------------------------

k11NullstellenBlocks.push(blk("linfak-graph-zuordnen", (level, rng) => {
  if (level === 1) {
    const [r, s] = retry(() => { const v = [nz(rng, -7, 7), nz(rng, -7, 7)]; return Math.abs(v[0]) !== Math.abs(v[1]) ? v : null; });
    const terms = [[r, s], [-r, -s], [r, -s]].map((rts) => ({ rts, poly: fromRoots(rts) }));
    const right = shuffle(rng, terms.map((t) => polyText(t.poly)));
    const answer = terms.map((t) => right.indexOf(polyText(t.poly)));
    const mistakes = terms.flatMap((_t, i) => right.map((_, j) => ({ i, j })).filter(({ j }) => j !== answer[i]).map(({ j }) => ({ left: i, right: j, message: "Multipliziere aus und vergleiche, oder prüfe die Nullstellen.", why: "Die Nullstellen eines Produkts stehen mit umgekehrtem Vorzeichen in den Klammern. Setze Nullstellen ein: Der ausmultiplizierte Term muss dort 0 sein.", next: "Setze die Nullstellen des Produkts in die Polynomform ein.", row: 0, short: "Durch Einsetzen der Nullstellen prüfen." })));
    return { context: "linfak-graph: terme", steps: [{ ...step("Ordne jedem Produkt die ausmultiplizierte Form zu.", [{ t: "match", left: terms.map((t) => factorsText(t.rts)), right, answer, mistakes }],
      `Nimm ${factorsText(terms[0].rts)} und prüfe eine seiner Nullstellen in den Formen.`, terms.map((t) => `${factorsText(t.rts)} = ${polyText(t.poly)}`).join("; "),
      terms.map((t) => wl(factorsText(t.rts), `Ausmultiplizieren ergibt ${polyText(t.poly)}.`))),
      hintRetry: `Die Nullstellen von ${factorsText(terms[0].rts)} sind ${terms[0].rts.map(fmt).join(" und ")}. Setze eine davon in die Formen rechts ein.` }] };
  }
  let polys: Poly[], terms: string[], win: { x0: number; x1: number };
  let names: string[];
  let dbl = 0;
  if (level === 2) {
    const T = distinctInts(rng, 3, -3, 3).sort((x, y) => x - y);
    const T2 = retry(() => { const i = randInt(rng, 0, 2); const v = retry(() => { const z = randInt(rng, -3, 3); return T.includes(z) ? null : z; }); const u = [...T]; u[i] = v; return u.sort((x, y) => x - y); });
    const a3 = pick(rng, [1, -1]);
    const defs = [{ rts: T, a: 1 }, { rts: T, a: -1 }, { rts: T2, a: a3 }];
    polys = defs.map((d) => fromRoots(d.rts, d.a));
    terms = defs.map((d) => factorsText(d.rts, d.a));
    win = { x0: -4, x1: 4 };
  } else {
    const [r, s] = retry(() => { const v = distinctInts(rng, 2, -3, 3).sort((x, y) => x - y); return v[1] - v[0] >= 3 ? v : null; });
    const defs = [{ rts: [r, r, s], a: 1 }, { rts: [r, s, s], a: 1 }, { rts: [r, r, s], a: -1 }, { rts: [r, s, s], a: -1 }];
    polys = defs.map((d) => fromRoots(d.rts, d.a));
    terms = defs.map((d) => factorsText(d.rts, d.a));
    win = { x0: Math.min(r, s) - 1, x1: Math.max(r, s) + 1 };
    dbl = r;
  }
  const W = polyWin(polys, win.x0, win.x1, level === 2 ? 8 : 6);
  names = ["A", "B", "C", "D"].slice(0, polys.length);
  const order = shuffle(rng, polys.map((_, i) => i));
  const cards = order.map((i) => polyCoord([polys[i]], W));
  const answer = polys.map((_, i) => order.indexOf(i));
  const mistakes = polys.flatMap((_, i) => order.map((_k, j) => j).filter((j) => j !== answer[i]).map((j) => ({ left: i, right: j, message: level === 3 ? "Wo berührt der Graph die x-Achse? Bei welchem Faktor steht die Hochzahl 2?" : "Vergleiche die Nullstellen und das Verhalten am rechten Rand.", why: level === 3 ? "Eine doppelte Nullstelle erkennst du am Quadrat in der Klammer: Dort berührt der Graph die x-Achse nur. Das Vorzeichen des Vorfaktors entscheidet über den rechten Rand." : "Die Klammern verraten die Nullstellen; der Vorfaktor entscheidet, ob der Graph rechts nach oben oder nach unten geht.", next: "Lies zuerst die Nullstellen aus den Klammern ab und suche sie im Graphen.", row: 0, short: "Nullstellen und Vorzeichen des Vorfaktors prüfen." })));
  const retryGraph = level === 3
    ? `In ${terms[0]} kommt der Faktor ${lf(dbl)} doppelt vor. Bei x = ${fmt(dbl)} berührt der Graph die x-Achse nur und schneidet sie nicht.`
    : `Der Faktor vor den Klammern in ${terms[0]} ist 1, also positiv. Deshalb geht der Graph rechts nach oben.`;
  return { context: "linfak-graph: graphen", steps: [{ ...step("Ordne jedem Term den passenden Graphen zu.", [{ t: "match", left: terms, right: names.map((n) => n), answer, rightCards: cards, mistakes } as Content],
    level === 3 ? `In ${terms[0]} steht ein Faktor zweimal. Wo berührt der Graph die x-Achse nur, und wohin geht er am rechten Rand?` : `Vergleiche zuerst ${terms[0]} mit den Graphen: Welche Nullstellen hat dieser Term?`,
    terms.map((t, i) => `${t}: Graph ${names[answer[i]]}`).join("; "),
    terms.map((t) => wl(t, "Nullstellen aus den Klammern ablesen, Verhalten am Rand aus dem Vorfaktor."))),
    hintRetry: retryGraph },
  ] };
}));

// ===========================================================================
// 3.6 Ermitteln von Funktionsgleichungen

const LET = ["a", "b", "c", "d"];
/** Ansatz: Exponenten absteigend und die Buchstaben der Koeffizienten */
interface Ansatz { exps: number[]; letters: string[] }
const ansatzOf = (exps: number[], letters: string[]): Ansatz => ({ exps, letters });
const ansatzX = (an: Ansatz) => an.exps.map((e, i) => an.letters[i] + (e === 0 ? "" : e === 1 ? "x" : `x^{${e}}`)).join("+");
/** Koeffizienten der Gleichung für den Punkt (x | y) in der Reihenfolge der Buchstaben a, b, c, d (Buchstaben, die im Ansatz fehlen, bekommen 0) */
function pointCoefs(an: Ansatz, x: number): number[] {
  const out = [0, 0, 0, 0];
  an.letters.forEach((l, i) => { out[LET.indexOf(l)] = x ** an.exps[i]; });
  return out;
}
const eqOf = (coefs: number[], y: number) => linEqInput(coefs, y);
/** typische falsche Gleichungen zum Punkt: Vorzeichen bei negativem x, x und y vertauscht */
function pointMistakes(an: Ansatz, x: number, y: number) {
  const right = pointCoefs(an, x);
  const out: { equation: string; message: string; why: string; next: string; row: number; short: string }[] = [];
  const same = (c: number[], r: number) => c.every((v, i) => Math.abs(v - right[i]) < 1e-9) && r === y;
  if (x < 0) {
    const c = pointCoefs(an, -x);
    if (!same(c, y)) out.push({ equation: eqOf(c, y), message: "Achte auf das Vorzeichen: Bei ungeraden Hochzahlen bleibt das Minus von x.", why: `Beim Einsetzen von ${fmt(x)} in Klammern bleibt bei ungeraden Hochzahlen das Minus, bei geraden nicht.`, next: "Setze die negative Zahl in Klammern ein und rechne die Potenzen einzeln.", row: 1, short: "Negative Zahlen in Klammern einsetzen." });
  }
  if (Math.abs(y) > 0 && y !== x) {
    const c = pointCoefs(an, y);
    if (!same(c, x)) out.push({ equation: eqOf(c, x), message: "Der Punkt hat die Form (x | y): x wird eingesetzt, y steht rechts.", why: "Die erste Koordinate ist der x-Wert, die zweite der Funktionswert f(x). Du hast beide vertauscht.", next: "Setze die erste Koordinate für x ein, die zweite steht rechts vom Gleichheitszeichen.", row: 0, short: "x einsetzen, y steht rechts." });
  }
  return out.filter((m) => m.equation !== eqOf(right, y));
}
const pt1 = (x: number, y: number, name = "P") => pt(name, x, y);
const eqLine = (label: string, an: Ansatz, x: number, y: number, vars = LET.slice(0, 3), width?: number): Inline[] => [
  `${label}: `, eq(eqOf(pointCoefs(an, x), y), { vars, mistakes: pointMistakes(an, x, y), ...(width ? { width } : {}) }),
];
const eqWorked = (an: Ansatz, x: number, y: number, label = "Punkt einsetzen") => wl(label, `Setze x = ${fmt(x)} und y = ${fmt(y)} in den Ansatz ein.`, undefined, [`${an.exps.map((e, i) => `${an.letters[i]}${e === 0 ? "" : e === 1 ? " · " + fmtP(x) : " · " + fmtP(x) + sup(e)}`).join(" + ")} = ${fmt(y)}`, linEqText(pointCoefs(an, x), y)]);

// ansatz-punkt-gleichung -----------------------------------------------------------

k11NullstellenBlocks.push(blk("ansatz-punkt-gleichung", (level, rng) => {
  const name = pick(rng, FN);
  const head = (an: Ansatz): MathContent => ({ t: "math", tex: `${name}(x) = ${ansatzX(an)}` });
  if (level === 1) {
    const an = pick(rng, [ansatzOf([2, 1, 0], ["a", "b", "c"]), ansatzOf([2, 0], ["a", "c"]), ansatzOf([3, 1], ["a", "b"]), ansatzOf([2, 1], ["a", "b"]), ansatzOf([3, 0], ["a", "c"])]);
    const x = randInt(rng, 1, 4), y = randInt(rng, -9, 9);
    return { context: "ansatz-punkt: einfach", steps: [{ ...step("Stelle die Gleichung für den Punkt auf.", [head(an), text(`Der Graph von ${name} verläuft durch ${pt1(x, y)}.`), { t: "text", parts: eqLine("Gleichung", an, x, y) }],
      `Der Punkt ist (${fmt(x)} | ${fmt(y)}). Was setzt du für x ein, was bleibt rechts?`, linEqText(pointCoefs(an, x), y), [eqWorked(an, x, y), wl("Zusammenfassen", `Rechne die Potenzen aus: ${linEqText(pointCoefs(an, x), y)}`)]),
      hintRetry: `Bei x = ${fmt(x)} ergibt x${sup(an.exps[0])} den Wert ${fmt(x ** an.exps[0])}. Multipliziere diesen Wert mit dem Buchstaben davor.` }] };
  }
  if (level === 2) {
    const an = pick(rng, [ansatzOf([2, 1, 0], ["a", "b", "c"]), ansatzOf([2, 1, 0], ["a", "b", "c"]), ansatzOf([3, 1], ["a", "b"]), ansatzOf([3, 2, 0], ["a", "b", "c"])]);
    const [x1, x2] = distinctInts(rng, 2, -3, 3, [0]);
    const y1 = randInt(rng, -8, 8), y2 = randInt(rng, -8, 8);
    const sa = { ...step("Stelle die Gleichung für den ersten Punkt auf.", [head(an), text(`Der Graph von ${name} verläuft durch ${pt1(x1, y1, "P")} und ${pt1(x2, y2, "Q")}.`), { t: "text", parts: eqLine("P", an, x1, y1) }],
      `Setze beim Punkt P(${fmt(x1)} | ${fmt(y1)}) den x-Wert ein. Was steht rechts?`, linEqText(pointCoefs(an, x1), y1), [eqWorked(an, x1, y1), wl("Zusammenfassen", linEqText(pointCoefs(an, x1), y1))]),
      hintRetry: `Bei x = ${fmt(x1)} ergibt x${sup(an.exps[0])} den Wert ${fmt(x1 ** an.exps[0])}. Multipliziere diesen Wert mit dem Buchstaben davor.` };
    const sb = { ...step("Stelle die Gleichung für den zweiten Punkt auf.", [head(an), text(`Der Graph von ${name} verläuft durch ${pt1(x1, y1, "P")} und ${pt1(x2, y2, "Q")}.`), { t: "text", parts: eqLine("Q", an, x2, y2) }],
      `Setze beim Punkt Q(${fmt(x2)} | ${fmt(y2)}) den x-Wert ein. Was steht rechts?`, linEqText(pointCoefs(an, x2), y2), [eqWorked(an, x2, y2), wl("Zusammenfassen", linEqText(pointCoefs(an, x2), y2))]),
      hintRetry: `Bei x = ${fmt(x2)} ergibt x${sup(an.exps[0])} den Wert ${fmt(x2 ** an.exps[0])}. Multipliziere diesen Wert mit dem Buchstaben davor.` };
    return { context: "ansatz-punkt: zwei", steps: [sa, sb] };
  }
  const an = ansatzOf([3, 2, 1, 0], ["a", "b", "c", "d"]);
  type Cond = { text: string; x: number; y: number };
  const conds: Cond[] = [];
  const kinds = shuffle(rng, [0, 1, 2]).slice(0, 2);
  for (const k of kinds) {
    if (k === 0) { const r = nz(rng, -3, 3); conds.push({ text: `Der Graph von ${name} hat die Nullstelle ${fmt(r)}.`, x: r, y: 0 }); }
    else if (k === 1) { const x = nz(rng, -3, 3), y = randInt(rng, -8, 8); conds.push({ text: `Der Graph von ${name} verläuft durch ${pt1(x, y)}.`, x, y }); }
    else { const y = randInt(rng, -6, 6); conds.push({ text: `Der Graph von ${name} schneidet die y-Achse bei ${fmt(y)}.`, x: 0, y }); }
  }
  // gleiche x-Werte vermeiden
  if (conds[0].x === conds[1].x) conds[1] = { text: `Der Graph von ${name} verläuft durch ${pt1(conds[0].x === 3 ? -3 : 3, 2)}.`, x: conds[0].x === 3 ? -3 : 3, y: 2 };
  const vars4 = LET;
  const retryCond = (cnd: Cond) => cnd.x === 0
    ? `Bei x = 0 fallen alle Potenzen weg, übrig bleibt nur d.`
    : `Bei x = ${fmt(cnd.x)} ergibt x${sup(an.exps[0])} den Wert ${fmt(cnd.x ** an.exps[0])}. Multipliziere diesen Wert mit dem Buchstaben davor.`;
  const steps = conds.map((cnd, i) => ({ ...step(i === 0 ? "Übersetze die erste Bedingung in eine Gleichung." : "Übersetze die zweite Bedingung in eine Gleichung.", [head(an), text(cnd.text), { t: "text" as const, parts: eqLine("Gleichung", an, cnd.x, cnd.y, vars4) }],
    `Zur Bedingung ${i + 1}: Welcher Punkt (${fmt(cnd.x)} | ${fmt(cnd.y)}) gehört dazu, und was setzt du ein?`, linEqText(pointCoefs(an, cnd.x), cnd.y),
    [wl("Bedingung als Punkt", `${cnd.text.replace(/^Der Graph von \w /, "").replace(/\.$/, "")} heißt: Punkt (${fmt(cnd.x)} | ${fmt(cnd.y)}).`), eqWorked(an, cnd.x, cnd.y)]),
    hintRetry: retryCond(cnd) }));
  return { context: "ansatz-punkt: worte", steps };
}));

// ansatz-quadratisch -----------------------------------------------------------------

function qPoly(a: number, b: number, c: number): Poly { return [c, b, a]; }

k11NullstellenBlocks.push(blk("ansatz-quadratisch", (level, rng) => {
  const name = pick(rng, FN);
  let a: number, b: number, c: number, xs: number[];
  if (level === 1) {
    a = pick(rng, [1, 2, 3, -1, -2, -3, 1, 2]); b = 0; c = randInt(rng, -4, 6);
    xs = coin(rng, 0.6) ? [0, randInt(rng, 1, 3)] : (() => { const k1 = randInt(rng, 1, 2); return [coin(rng) ? k1 : -k1, randInt(rng, 2, 3) * (coin(rng) ? 1 : -1)]; })();
    if (new Set(xs.map((x) => Math.abs(x))).size < 2 && xs[0] !== 0) xs = [0, 2];
  } else if (level === 2) {
    a = pick(rng, [1, 2, 3, -1, -2, -3]); b = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]); c = nz(rng, -4, 5);
    xs = [0, ...distinctInts(rng, 2, -3, 3, [0])];
  } else {
    a = pick(rng, [1, 2, 3, -1, -2, -3]); b = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]); c = randInt(rng, -4, 5);
    const k = randInt(rng, 1, 3);
    const m = retry(() => { const v = randInt(rng, -3, 3); return v !== 0 && Math.abs(v) !== k ? v : null; });
    xs = [-k, k, m];
  }
  const f = qPoly(a, b, c);
  const ys = xs.map((x) => at(f, x));
  const names = ["A", "B", "C"];
  const pts = xs.map((x, i) => pt(names[i], x, ys[i]));
  const sym = level === 1;
  const an: Ansatz = sym ? ansatzOf([2, 0], ["a", "c"]) : ansatzOf([2, 1, 0], ["a", "b", "c"]);
  const intro = sym ? `Die Parabel ${name} ist symmetrisch zur y-Achse und verläuft durch ${pts.join(" und ")}.` : `Die Parabel ${name} verläuft durch ${pts.join(", ")}.`;
  const opts = ["ax² + c", "ax² + bx", "ax² + bx + c", "ax + b"];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const right = sym ? 0 : 2;
  const s1 = step("Wähle den passenden Ansatz.", [text(intro), { t: "choice", options: order.map((i) => opts[i]), answer: [order.indexOf(right)], mistakes: order.map((i, idx) => ({ i, idx })).filter(({ i }) => i !== right).map(({ i, idx }) => ({ option: idx, message: i === 3 ? "Eine Parabel hat ein x²-Glied." : sym ? "Welche Potenz fehlt bei einer Symmetrie zur y-Achse?" : "Eine allgemeine Parabel hat drei Koeffizienten a, b und c.", why: i === 3 ? "ax + b beschreibt eine Gerade." : sym ? "Bei Symmetrie zur y-Achse kommen nur gerade Hochzahlen vor: Das Glied mit x fehlt." : "Ohne Symmetrie brauchst du alle Glieder, sonst kann die Parabel nicht durch beliebige Punkte laufen.", next: sym ? "Welche Hochzahlen sind bei einer achsensymmetrischen Funktion erlaubt?" : "Schreibe die allgemeine Gleichung einer Parabel auf.", row: 0, short: "Der Ansatz muss zur Aufgabe passen." })) }],
    sym ? `Der Punkt (${fmt(xs[0])} | ${fmt(ys[0])}) liegt auf der Parabel. Welche Glieder braucht der Ansatz bei Achsensymmetrie?` : `Der Punkt (${fmt(xs[0])} | ${fmt(ys[0])}) liegt auf der Parabel. Wie viele Koeffizienten braucht der Ansatz?`, sym ? "$ax^2 + c$" : "$ax^2 + bx + c$",
    [wl("Ansatz wählen", sym ? "Symmetrie zur y-Achse: nur gerade Hochzahlen, also $ax^2 + c$." : "Ohne besondere Lage: $ax^2 + bx + c$.")]);
  const eqs = xs.map((x, i) => ({ x, y: ys[i], i }));
  const parts = eqs.flatMap(({ x, y, i }) => [{ t: "text" as const, parts: eqLine(`${names[i]}(${fmt(x)} | ${fmt(y)})`, an, x, y) }]);
  const retryEqs = xs[0] === 0
    ? `Bei x = 0 fallen die Glieder mit x weg. Übrig bleibt der Wert von c.`
    : `Bei x = ${fmt(xs[0])} ergibt x² den Wert ${fmt(xs[0] ** 2)}. Setze diesen Wert in den Ansatz ein.`;
  const s2 = { ...step(sym ? "Stelle die zwei Gleichungen auf." : "Stelle die drei Gleichungen auf.", [text(`$${name}(x) = ${ansatzX(an)}$`), ...parts],
    `Beginne mit dem Punkt (${fmt(xs[0])} | ${fmt(ys[0])}): Was ergibt sich beim Einsetzen?`, eqs.map(({ x, y }) => linEqText(pointCoefs(an, x), y)).join("; "),
    eqs.map(({ x, y }, i) => eqWorked(an, x, y, `Punkt ${names[i]}`))),
    hintRetry: retryEqs };
  const vals = [a, b, c];
  const nfm = (idx: number) => {
    const ms = vals.map((v, j) => ({ v, j })).filter(({ v, j }) => j !== idx && v !== vals[idx]).map(({ v, j }) => mis(v, `Das ist ${LET[j]}. Prüfe, welche Zahl zu ${LET[idx]} gehört.`, "Jeder Buchstabe gehört zu einer Potenz: a zu x², b zu x, c zu der Zahl ohne x.", "Setze einen Punkt in deine Lösung ein: Stimmt die Gleichung?", 0, "a, b und c nicht vertauschen."));
    if (idx === 1 && b !== 0) ms.push(mis(-b, "Prüfe das Vorzeichen von b.", "Ein falsches Vorzeichen fällt beim Einsetzen eines Punktes auf: Die Gleichung stimmt dann nicht.", "Setze einen Punkt in deine Lösung ein.", 0, "Vorzeichen durch Einsetzen prüfen."));
    return ms;
  };
  const sysWorked: string[] = [];
  if (!sym && xs[0] === 0) {
    const c0 = ys[0], x2 = xs[1], x3 = xs[2], y2 = ys[1], y3 = ys[2];
    sysWorked.push(`c = ${fmt(c0)} (Punkt auf der y-Achse)`);
    sysWorked.push(`Einsetzen: ${linEqText([x2 * x2, x2], y2 - c0, "ab")}; ${linEqText([x3 * x3, x3], y3 - c0, "ab")}`);
    sysWorked.push(`b eliminieren (I · (${fmt(x3)}) − II · (${fmt(x2)})): ${fmt(x2 * x2 * x3 - x3 * x3 * x2)}a = ${fmt((y2 - c0) * x3 - (y3 - c0) * x2)}`);
    sysWorked.push(`a = ${fmt(a)}, dann b = ${fmt(b)}`);
  } else if (!sym) {
    const [xA, xB, xC] = xs;
    const [yA, yB, yC] = ys;
    const u = (yA + yB) / 2;
    sysWorked.push(`Gleichungen zu A und B: ${linEqText([xA * xA, xA, 1], yA, "abc")}; ${linEqText([xB * xB, xB, 1], yB, "abc")}`);
    sysWorked.push(`B − A: ${fmt(2 * xB)}b = ${fmt(yB - yA)} → b = ${fmt(b)}`);
    sysWorked.push(`B + A: ${fmt(2 * xB * xB)}a + 2c = ${fmt(yA + yB)} → ${fmt(xB * xB)}a + c = ${fmt(u)}`);
    sysWorked.push(`Mit C: ${fmt(xC * xC)}a + ${fmt(xC)}b + c = ${fmt(yC)} → ${fmt(xC * xC - xB * xB)}a = ${fmt(yC - u - b * xC)}`);
    sysWorked.push(`a = ${fmt(a)}, c = ${fmt(c)}`);
  } else if (xs[0] === 0) {
    const c0 = ys[0], x1 = xs[1];
    sysWorked.push(`c = ${fmt(c0)} (Punkt auf der y-Achse)`);
    sysWorked.push(`${fmt(x1 * x1)}a + ${fmt(c0)} = ${fmt(ys[1])} → a = ${fmt(a)}`);
  } else {
    const [x1, x2] = xs;
    const [y1v, y2v] = ys;
    sysWorked.push(`Gleichungen: ${linEqText([x1 * x1, 1], y1v, "ac")}; ${linEqText([x2 * x2, 1], y2v, "ac")}`);
    sysWorked.push(`I − II: ${fmt(x1 * x1 - x2 * x2)}a = ${fmt(y1v - y2v)} → a = ${fmt(a)}`);
    sysWorked.push(`c = ${fmt(y1v)} − ${fmt(x1 * x1)} · (${fmt(a)}) = ${fmt(c)}`);
  }
  const retrySolve = sym
    ? xs[0] === 0
      ? `Der Punkt auf der y-Achse legt c fest. Setze diesen Wert in die Gleichung des anderen Punktes ein, dann bleibt eine Gleichung für a.`
      : `Subtrahiere die zweite Gleichung von der ersten: Das c fällt weg, übrig bleibt eine Gleichung für a.`
    : xs[0] === 0
      ? `Ziehe c von den y-Werten der Punkte B und C ab, dann bleiben zwei Gleichungen mit a und b.`
      : `Ziehe die Gleichung zu A von der zu B ab: Das c fällt weg. So bekommst du eine Gleichung mit a und b.`;
  const s3 = { ...step("Löse das Gleichungssystem.", [text("a = ", nn(a, nfm(0)), ",  b = ", nn(b, nfm(1)), ",  c = ", nn(c, nfm(2))), ],
    sym
      ? xs[0] === 0
        ? `Der Punkt auf der y-Achse liefert c. Was setzt du dann in die Gleichung des anderen Punktes ein?`
        : `Subtrahiere die Gleichungen zu den beiden Punkten: Welche Variable fällt weg?`
      : xs[0] === 0
        ? `In den beiden Gleichungen für a und b: Womit multiplizierst du eine, damit b beim Subtrahieren wegfällt?`
        : `Subtrahiere die Gleichungen zu A und B: Welche Variable fällt weg?`,
    `a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}`,
    [wl("Gleichungssystem", "Löse das Gleichungssystem Schritt für Schritt.", undefined, sysWorked), wl("Lösung", `a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}`)]),
    hintRetry: retrySolve };
  const tm = (p: Poly) => ({ term: pin(p), message: "Setze einen der Punkte ein: Stimmt die Gleichung?", why: "Der Term muss durch alle gegebenen Punkte laufen. Prüfe durch Einsetzen.", next: "Setze die x-Koordinate eines Punktes ein und vergleiche mit der y-Koordinate.", row: 0, short: "Probe mit einem Punkt." });
  const s4 = { ...step("Schreibe die Funktionsgleichung auf.", [text(`${name}(x) = `, tf(pin(f), { mistakes: [...(a !== b ? [tm(qPoly(b, a, c))] : []), ...(b !== 0 ? [tm(qPoly(a, -b, c))] : [])].filter((m) => m.term !== pin(f)) }))],
    `Setze a, b und c in ${name}(x) ein. Stimmt die Probe mit einem der gegebenen Punkte?`, `${name}(x) = ${polyText(f)}`,
    [wl("Einsetzen", `${name}(x) = ${polyText(f)}`), wl("Probe", `Setze x = ${fmt(xs[xs.length - 1])} in die gefundene Funktion ein.`, undefined, [`${name}(${fmt(xs[xs.length - 1])}) = ${fmt(a)} · (${fmt(xs[xs.length - 1])})² + ${fmt(b)} · (${fmt(xs[xs.length - 1])}) + ${fmt(c)} = ${fmt(ys[ys.length - 1])}`, `Der vorgegebene y-Wert ist ${fmt(ys[ys.length - 1])}: Die Lösung stimmt.`])]),
    hintRetry: sym
      ? `Schreibe als erstes a·x² und dahinter c. Zur Probe muss ${name}(${fmt(xs[0])}) = ${fmt(ys[0])} herauskommen.`
      : `Schreibe zuerst a·x², dann b·x, dann c. Zur Probe muss ${name}(${fmt(xs[0])}) = ${fmt(ys[0])} herauskommen.` };
  return { context: "ansatz-quadratisch", steps: [s1, s2, s3, s4] };
}));

// ansatz-nullstellenform ---------------------------------------------------------------

k11NullstellenBlocks.push(blk("ansatz-nullstellenform", (level, rng) => {
  const name = pick(rng, FN);
  let roots: number[], a: number, x0: number;
  const tryGen = () => {
    if (level === 1) { roots = distinctInts(rng, 2, -5, 5); a = pick(rng, [1, 2, 3, -1, -2, -3]); }
    else if (level === 2) { roots = [pick(rng, [0.5, -0.5, 1.5, -1.5]), nz(rng, -4, 4)]; a = pick(rng, [0.5, -0.5, 1, 2, -1]); }
    else if (coin(rng)) { roots = distinctInts(rng, 3, -3, 3); a = pick(rng, [-1, -2, -3, 2, 1]); }
    else { const [d, e] = distinctInts(rng, 2, -3, 3); roots = [d, d, e]; a = pick(rng, [-1, -2, 2, 1, 3]); }
    x0 = randInt(rng, -4, 4);
    const prod = at(fromRoots(roots), x0);
    const y = a * prod;
    if (roots.includes(x0) || Math.abs(prod) === 1 || Math.abs(prod) === 0 || Math.abs(y) > 45 || Math.abs(y * 10 - Math.round(y * 10)) > 1e-9) return null;
    return { roots: [...roots].sort((p, q) => p - q), a, x0, y: r6(y), prod };
  };
  const g = retry(tryGen);
  const { x0: px, y: py, prod } = g;
  const rts = g.roots, aa = g.a;
  const dbl = rts.find((r, i) => rts.indexOf(r) !== i);
  const aF = factorsText(rts).startsWith("x") ? `a · ${factorsText(rts)}` : `a${factorsText(rts)}`;
  const dec = level === 2;
  const ansA = `a${factorsInput(rts).replace(/^-/, "")}`;
  const setEq = `${String(r6(prod))}a=${String(r6(py))}`;
  const s1 = { ...step("Schreibe den Ansatz mit den Nullstellen auf.", [text(dbl === undefined ? `${name} hat die Nullstellen ${listAnd(rts)} und verläuft durch ${pt1(px, py)}.` : `${name} hat die doppelte Nullstelle ${fmt(dbl)} und die einfache Nullstelle ${fmt(rts.find((r) => r !== dbl)!)} und verläuft durch ${pt1(px, py)}.`), text(`${name}(x) = `, tf(ansA, { form: "linear-factors", vars: ["x", "a"] }))],
    `Aus den Nullstellen ${rts.map(fmt).join(", ")} werden Klammern. Was gehört als Faktor davor?`, `${name}(x) = ${aF}`,
    [wl("Faktoren bilden", "Zu jeder Nullstelle r gehört der Faktor (x − r).", undefined, [...new Set(rts)].map((r) => `r = ${fmt(r)}: ${lf(r)}`)), wl("Ansatz", `${name}(x) = ${aF}`)]),
    hintRetry: dbl === undefined
      ? `Beginne mit ${lf(rts[0])}. Für jede weitere Nullstelle kommt eine eigene Klammer dazu.`
      : `Beginne mit ${lf(dbl)}, diese Klammer kommt zweimal. Danach folgt die Klammer zur einfachen Nullstelle.` };
  const s2 = { ...step("Setze den Punkt ein.", [text(`${name}(x) = ${aF}`), text(`Mit x = ${fmt(px)} und ${name}(x) = ${fmt(py)}: `, eq(setEq, { vars: ["a"], form: "model" }))],
    `Der Punkt ist (${fmt(px)} | ${fmt(py)}). Welchen Wert hat das Produkt der Klammern bei x = ${fmt(px)}?`, `${fmt(prod)}a = ${fmt(py)}`,
    [wl("Punkt einsetzen", `Für x = ${fmt(px)}: ${rts.map((r) => (r === 0 ? `${fmtP(px)}` : `(${fmt(px)} ${r < 0 ? "+" : "−"} ${fmt(Math.abs(r))})`)).join(" · ")} · a = ${fmt(py)}`), wl("Zusammenfassen", `${fmt(prod)}a = ${fmt(py)}`)]),
    hintRetry: `Das Produkt der Klammern ergibt bei x = ${fmt(px)} den Wert ${fmt(prod)}. Rechts steht ${fmt(py)}.` };
  const s3 = step("Berechne a.", [text("a = ", nn(aa, [...(aa !== -aa ? [mis(-aa, "Prüfe das Vorzeichen bei der Division.", "Teilst du zwei Zahlen mit unterschiedlichem Vorzeichen, ist das Ergebnis negativ, sonst positiv.", "Setze a in die Gleichung ein: Stimmt sie?", 0, "Vorzeichen bei der Division prüfen.")] : [])], dec ? { decimal: true } : {}))],
    `Teile beide Seiten der Gleichung durch die Zahl vor a. Welches Vorzeichen bekommt a?`, `a = ${fmt(aa)}`,
    [wl("Durch die Zahl vor a teilen", `a = ${fmt(py)} : ${fmtP(prod)} = ${fmt(aa)}`)]);
  return { context: "ansatz-nullstellenform", steps: [s1, s2, s3] };
}));

// Wertekoeffizienten nach Buchstaben (a, b, c, d) als Zahlfelder mit Verwechslungs-Fehlern
function coefFields(vals: number[], letters: string[], opts: { decimal?: boolean; signMis?: boolean } = {}): Inline[] {
  const out: Inline[] = [];
  vals.forEach((v, idx) => {
    const ms: Mistake[] = vals.map((w, j) => ({ w, j })).filter(({ w, j }) => j !== idx && w !== v).map(({ w, j }) => mis(w, `Das ist ${letters[j]}. Prüfe, welche Zahl zu ${letters[idx]} gehört.`, "Jeder Buchstabe gehört zu einer Potenz von x: a zur höchsten, dann b, c, d. Die Zahl zu einem anderen Buchstaben passt hier nicht.", "Setze einen Punkt in deine Lösung ein: Stimmt die Gleichung?", 0, "Buchstaben und Zahlen nicht vertauschen."));
    if (opts.signMis !== false && v !== 0 && !ms.some((m) => m.value === -v)) ms.push(mis(-v, `Prüfe das Vorzeichen von ${letters[idx]}.`, "Ein falsches Vorzeichen fällt beim Einsetzen eines Punktes auf: Die Gleichung stimmt dann nicht.", "Setze einen Punkt in deine Lösung ein.", 0, "Vorzeichen durch Einsetzen prüfen."));
    out.push(`${idx ? ",  " : ""}${letters[idx]} = `, nn(v, ms, opts.decimal ? { decimal: true } : {}));
  });
  return out;
}

// ansatz-symmetrie-verhalten -----------------------------------------------------------

k11NullstellenBlocks.push(blk("ansatz-symmetrie-verhalten", (level, rng) => {
  const name = pick(rng, FN);
  if (level === 1) {
    const { a, b, c, xs } = retry(() => {
      const a = pick(rng, [1, 2, -1, -2]), b = nz(rng, -6, 6), c = randInt(rng, -3, 5);
      const xs = shuffle(rng, [0, (coin(rng) ? 1 : -1), (coin(rng) ? 2 : -2)]);
      return Math.abs(16 * a + 4 * b + c) <= 40 ? { a, b, c, xs } : null;
    });
    const f: Poly = [c, 0, b, 0, a];
    const pts = xs.map((x, i) => pt(["A", "B", "C"][i], x, at(f, x)));
    const opts = ["ax⁴ + bx³ + cx² + dx + e", "ax⁴ + bx² + c", "ax⁴ + c", "ax³ + bx"];
    const order = shuffle(rng, [0, 1, 2, 3]);
    const msgs = ["Achsensymmetrisch: Welche Potenzen fehlen? Mit weniger Koeffizienten wird die Rechnung kürzer.", "", "Mit nur zwei Koeffizienten passt nicht jede achsensymmetrische Kurve durch drei Punkte.", "Dieser Ansatz ist punktsymmetrisch (nur ungerade Hochzahlen)."];
    const whys = ["Bei Achsensymmetrie zur y-Achse gilt f(−x) = f(x): Die Glieder mit ungeraden Hochzahlen fallen weg.", "", "Drei Punkte legen drei Koeffizienten fest. Mit nur a und c fehlt dir ein Parameter.", "Ungerade Hochzahlen gehören zur Punktsymmetrie zum Ursprung, nicht zur Achsensymmetrie."];
    const s1 = step("Wähle den Ansatz.", [text(`Der Graph von ${name} ist achsensymmetrisch zur y-Achse, ${name} hat den Grad 4 und der Graph verläuft durch ${pts.join(", ")}.`), { t: "choice", options: order.map((i) => opts[i]), answer: [order.indexOf(1)], mistakes: order.map((i, idx) => ({ i, idx })).filter(({ i }) => i !== 1).map(({ i, idx }) => ({ option: idx, message: msgs[i], why: whys[i], next: "Welche Hochzahlen kommen bei Achsensymmetrie zur y-Achse vor?", row: 0, short: "Achsensymmetrie: nur gerade Hochzahlen." })) }],
      `Der Graph ist achsensymmetrisch und geht durch ${pts[0]}. Welche Hochzahlen kommen dann vor?`, "$ax^4 + bx^2 + c$", [wl("Symmetrie nutzen", "Achsensymmetrie zur y-Achse: f(−x) = f(x). Nur gerade Hochzahlen bleiben."), wl("Ansatz", "$f(x) = ax^4 + bx^2 + c$")]);
    const an = ansatzOf([4, 2, 0], ["a", "b", "c"]);
    const s2 = { ...step("Bestimme a, b und c.", [text(`$${name}(x) = ${ansatzX(an)}$`), { t: "text", parts: coefFields([a, b, c], ["a", "b", "c"]) }],
      `Welchen Wert hat c beim Punkt auf der y-Achse? Welche zwei Gleichungen für a und b bleiben dann übrig?`, `a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}`,
      [...xs.map((x) => eqWorked(an, x, at(f, x), `Punkt x = ${fmt(x)}`)), wl("Lösen", "Erst c ablesen, dann das System für a und b lösen.", undefined, [`a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}`]), wl("Funktion", `${name}(x) = ${polyText(f)}`)]),
      hintRetry: `Beim Punkt auf der y-Achse ist x null. Dann bleibt nur c übrig; setze diesen Wert in die anderen beiden Gleichungen ein.` };
    return { context: "ansatz-symmetrie: gerade", steps: [s1, s2] };
  }
  if (level === 2) {
    const { a, b, xs } = retry(() => {
      const a = pick(rng, [1, 2, 3, -1, -2, -3]), b = nz(rng, -6, 6);
      const xs = [coin(rng) ? 1 : -1, pick(rng, [2, -2, 3, -3])];
      return { a, b, xs };
    });
    const f: Poly = [0, b, 0, a];
    const an = ansatzOf([3, 1], ["a", "b"]);
    const pts = xs.map((x, i) => pt(["B", "C"][i], x, at(f, x)));
    const opts = ["ax³ + bx² + cx + d", "ax³ + bx", "ax³ + c", "ax² + bx"];
    const order = shuffle(rng, [0, 1, 2, 3]);
    const msgs = ["Punktsymmetrie zum Ursprung: Welche Potenzen fallen weg?", "", "Mit nur einem Koeffizienten passt nicht jede punktsymmetrische Kurve durch zwei Punkte.", "Dieser Ansatz ist kein Term dritten Grades."];
    const whys = ["Bei Punktsymmetrie zum Ursprung gilt f(−x) = −f(x): Nur ungerade Hochzahlen bleiben.", "", "Zwei Punkte legen zwei Koeffizienten fest. Mit nur a und c (c ohne x) verlierst du die ungerade Struktur.", "Der Grad ist 3: Die höchste Hochzahl muss 3 sein."];
    const s1 = step("Wähle den Ansatz.", [text(`Der Graph von ${name} ist punktsymmetrisch zum Ursprung, ${name} hat den Grad 3 und der Graph verläuft durch ${pts.join(" und ")}.`), { t: "choice", options: order.map((i) => opts[i]), answer: [order.indexOf(1)], mistakes: order.map((i, idx) => ({ i, idx })).filter(({ i }) => i !== 1).map(({ i, idx }) => ({ option: idx, message: msgs[i], why: whys[i], next: "Welche Hochzahlen kommen bei Punktsymmetrie zum Ursprung vor?", row: 0, short: "Punktsymmetrie: nur ungerade Hochzahlen." })) }],
      `Der Graph ist punktsymmetrisch und geht durch ${pts[0]}. Welche Hochzahlen bleiben im Ansatz?`, "$ax^3 + bx$", [wl("Symmetrie nutzen", "Punktsymmetrie zum Ursprung: f(−x) = −f(x). Nur ungerade Hochzahlen bleiben."), wl("Ansatz", "$f(x) = ax^3 + bx$")]);
    const s2 = { ...step("Stelle die Gleichungen für B und C auf.", [text(`$${name}(x) = ${ansatzX(an)}$`), { t: "text", parts: eqLine(`B(${fmt(xs[0])} | ${fmt(at(f, xs[0]))})`, an, xs[0], at(f, xs[0]), ["a", "b"]) }, { t: "text", parts: eqLine(`C(${fmt(xs[1])} | ${fmt(at(f, xs[1]))})`, an, xs[1], at(f, xs[1]), ["a", "b"]) }],
      `Setze den Punkt ${pts[0]} in $${ansatzX(an)}$ ein. Was steht rechts?`, xs.map((x) => linEqText(pointCoefs(an, x), at(f, x))).join("; "), xs.map((x, i) => eqWorked(an, x, at(f, x), `Punkt ${["B", "C"][i]}`))),
      hintRetry: `Bei x = ${fmt(xs[0])} ergibt x³ den Wert ${fmt(xs[0] ** 3)}. Diesen Wert multiplizierst du mit a, dazu kommt b·x.` };
    const s3 = { ...step("Löse das Gleichungssystem.", [text(`$${name}(x) = ${ansatzX(an)}$`), { t: "text", parts: coefFields([a, b], ["a", "b"]) }],
      `Die Gleichungen zu den beiden Punkten stehen schon da. Welche Variable formst du in $${ansatzX(an)}$ zuerst um?`, `a = ${fmt(a)}, b = ${fmt(b)}`,
      [wl("Gleichungssystem", "Zwei Gleichungen, zwei Unbekannte.", undefined, xs.map((x) => linEqText(pointCoefs(an, x), at(f, x)))), wl("Lösung", `a = ${fmt(a)}, b = ${fmt(b)}`)]),
      hintRetry: `Teile die Gleichung zu B durch ihren x-Wert. Dann steht links a · x² + b und rechts der y-Wert geteilt durch x.` };
    return { context: "ansatz-symmetrie: ungerade", steps: [s1, s2, s3] };
  }
  const [p, q] = sample(rng, [1, 2, 3, 4], 2).sort((x, y) => x - y);
  const roots = [-q, -p, 0, p, q];
  const a = pick(rng, [1, -1, 2, -2]);
  const f = fromRoots(roots, a);
  const x0 = retry(() => { const v = nz(rng, -5, 5); return !roots.includes(v) && Math.abs(at(f, v)) <= 300 ? v : null; });
  const given = [coin(rng) ? p : -p, coin(rng) ? q : -q];
  const s1 = { ...step("Gib alle fünf Nullstellen an.", [text(`${name} ist eine ganzrationale Funktion 5. Grades. Ihr Graph ist punktsymmetrisch zum Ursprung und hat genau fünf verschiedene Nullstellen; bekannt sind x = ${fmt(given[0])} und x = ${fmt(given[1])}. Er verläuft durch ${pt1(x0, at(f, x0))}.`), lm(roots, { fields: 5 })],
    `Bekannt sind x = ${fmt(given[0])} und x = ${fmt(given[1])}. Welche Nullstellen folgen daraus aus der Punktsymmetrie?`, `L = {${roots.map(fmt).join("; ")}}`,
    [wl("Gegenzahlen", `Zu ${fmt(given[0])} gehört ${fmt(-given[0])}, zu ${fmt(given[1])} gehört ${fmt(-given[1])}.`), wl("Null", "Bei Punktsymmetrie zum Ursprung ist f(0) = 0: Auch 0 ist Nullstelle."), wl("Fünf Nullstellen", `L = {${roots.map(fmt).join("; ")}}`)]),
    hintRetry: `Zu x = ${fmt(given[0])} gehört auch ${fmt(-given[0])}. Prüfe das genauso für die zweite bekannte Nullstelle und denke an den Ursprung.` };
  const prodAt = at(fromRoots(roots), x0);
  const s2 = { ...step("Bestimme a.", [{ t: "math", tex: `${name}(x) = a\\cdot x\\left(x^{2}-${p * p}\\right)\\left(x^{2}-${q * q}\\right)` }, text(`Mit ${name}(${fmt(x0)}) = ${fmt(at(f, x0))}: a = `, nn(a, [mis(-a, "Prüfe das Vorzeichen: Rechne das Produkt der Klammern für den Punkt sorgfältig aus.", "Das Vorzeichen des Produkts entscheidet über das Vorzeichen von a.", "Setze a in den Ansatz ein: Kommt der y-Wert des Punktes heraus?", 0, "Vorzeichen des Produkts prüfen.")]))],
    `Der Punkt ist (${fmt(x0)} | ${fmt(at(f, x0))}). Welches Produkt der Klammern entsteht bei x = ${fmt(x0)}?`, `a = ${fmt(a)}`,
    [wl("Punkt einsetzen", `${name}(${fmt(x0)}) = a · ${fmtP(x0)} · (${fmt(x0 * x0)} − ${p * p}) · (${fmt(x0 * x0)} − ${q * q}) = ${fmt(at(f, x0))}`), wl("Produkt ausrechnen", `${fmt(prodAt)} · a = ${fmt(at(f, x0))}`), wl("a berechnen", `a = ${fmt(at(f, x0))} : ${fmtP(prodAt)} = ${fmt(a)}`)]),
    hintRetry: `Das Produkt der Klammern ergibt ${fmt(prodAt)}. Teile den y-Wert ${fmt(at(f, x0))} durch diese Zahl.` };
  const s3 = { ...step("Multipliziere aus.", [text(`${name}(x) = `, tf(pin(f), { form: "combined" }))],
    `Multipliziere zuerst die 2 Klammern aus. Wohin wandert der Faktor a?`, `${name}(x) = ${polyText(f)}`,
    [wl("Klammern multiplizieren", `(x² − ${p * p})(x² − ${q * q}) = ${polyText(fromRoots([-q, -p, p, q]))}`), wl("Mit a·x multiplizieren", `${name}(x) = ${polyText(f)}`)]),
    hintRetry: `Multipliziere zuerst die beiden Klammern, dabei ergibt x² · x² den Term x⁴. Danach multiplizierst du das Ergebnis mit a·x.` };
  return { context: "ansatz-symmetrie: grad5", steps: [s1, s2, s3] };
}));

// ansatz-kubisch -------------------------------------------------------------------------

const leftTex = (coefs: number[], letters = LET): string => {
  let left = "";
  coefs.forEach((c, i) => { if (c === 0) return; const abs = Math.abs(c); left += (c < 0 ? "-" : left ? "+" : "") + (abs === 1 ? "" : tn(abs)) + letters[i]; });
  return left || "0";
};
const PN = ["A", "B", "C", "D"];

k11NullstellenBlocks.push(blk("ansatz-kubisch", (level, rng) => {
  const name = pick(rng, FN);
  const an = ansatzOf([3, 2, 1, 0], ["a", "b", "c", "d"]);
  let f: Poly, conds: { x: number; y: number; word: string }[];
  const half = (lo: number, hi: number) => randInt(rng, lo * 2, hi * 2) / 2;
  if (level === 1) {
    f = [randInt(rng, -5, 5), randInt(rng, -4, 4), randInt(rng, -4, 4), pick(rng, [1, 2, -1, -2])];
    conds = [0, 1, -1, 2].map((x) => ({ x, y: at(f, x), word: "" }));
  } else if (level === 2) {
    f = [half(-2, 4), half(-3, 3), half(-2, 2), pick(rng, [0.5, -0.5, 1, -1, 1.5, -1.5])];
    const xs = coin(rng) ? [0, ...sample(rng, [-2, -1, 1, 2, 3], 3)] : sample(rng, [-2, -1, 1, 2, 3], 4);
    conds = xs.map((x) => ({ x, y: at(f, x), word: "" }));
  } else {
    const roots = retry(() => { const v = distinctInts(rng, 3, -3, 3); return v.includes(0) ? null : v; });
    const ak = pick(rng, [1, -1, 2, -2, 0.5]);
    f = fromRoots(roots, ak);
    const r0 = roots[0];
    const xs = retry(() => { const v = sample(rng, [-4, -3, -2, -1, 1, 2, 3, 4], 2); return v.some((x) => roots.includes(x)) || v.some((x) => Math.abs(at(f, x)) > 80 || Math.abs(at(f, x) * 2 - Math.round(at(f, x) * 2)) > 1e-9) ? null : v; });
    conds = [{ x: r0, y: 0, word: `Der Graph hat die Nullstelle ${fmt(r0)}.` }, { x: 0, y: at(f, 0), word: `Er schneidet die y-Achse bei ${fmt(at(f, 0))}.` }, { x: xs[0], y: at(f, xs[0]), word: "" }, { x: xs[1], y: at(f, xs[1]), word: "" }];
    conds[2].word = `Er verläuft durch ${pt1(xs[0], at(f, xs[0]), "P")} und ${pt1(xs[1], at(f, xs[1]), "Q")}.`;
  }
  const dec = level > 1;
  const introText = level === 3 ? `Die Funktion ${name} dritten Grades hat diese Eigenschaften. ${conds.map((c) => c.word).filter(Boolean).join(" ")}` : `Der Graph der Funktion ${name} dritten Grades verläuft durch ${conds.map((c, i) => pt(PN[i], c.x, c.y)).join(", ")}.`;
  const parts = conds.map((c, i) => ({ t: "text" as const, parts: eqLine(level === 3 ? `Bedingung ${i + 1}` : pt(PN[i], c.x, c.y), an, c.x, c.y, LET) }));
  const retryEqK = conds[0].x === 0
    ? `Bei x = 0 fallen alle Potenzen weg, übrig bleibt nur das Glied mit d.`
    : `Bei x = ${fmt(conds[0].x)} ergibt x³ den Wert ${fmt(conds[0].x ** 3)}. Setze ihn in den Ansatz ein.`;
  const s1 = { ...step("Stelle die vier Gleichungen auf.", [text(`$${name}(x) = ${ansatzX(an)}$`), text(introText), ...parts],
    `Bedingung 1 gehört zum Punkt (${fmt(conds[0].x)} | ${fmt(conds[0].y)}). Was setzt du in den Ansatz ein?`,
    conds.map((c) => linEqText(pointCoefs(an, c.x), c.y)).join("; "), conds.map((c, i) => eqWorked(an, c.x, c.y, `Bedingung ${i + 1}`))),
    hintRetry: retryEqK };
  if (level === 1) {
    const [d, c, b, a] = [f[0], f[1], f[2], f[3]];
    const [yA, yB, yC, yD] = conds.map((q) => q.y);
    const S = yB + yC;
    const twoB = S - 2 * d;
    const diff = yB - yC;
    const halfDiff = diff / 2;
    const t = yD - 4 * b - d;
    const sixA = t - diff;
    const s2 = { ...step("Lies d aus der Gleichung zu A ab.", [text("Setze x = 0 in den Ansatz ein: Alle Potenzen von x werden 0. Dann bleibt:"), m`d = ${nn(yA)}`],
      `Der Punkt A liegt bei x = 0. Welches Glied des Ansatzes bleibt allein übrig?`,
      `d = ${fmt(yA)}.`,
      [wl("x = 0 einsetzen", "Bei x = 0 bleibt nur d übrig.", undefined, [`d = ${fmt(yA)}`])]),
      hintRetry: `Bei x = 0 fallen alle Potenzen weg, übrig bleibt d. Rechts steht der y-Wert des Punktes A.` };
    const s3 = { ...step("Addiere die Gleichungen zu B und C.", [
      text(`Gleichungen II und III: $${linEqTex(pointCoefs(an, 1), yB)}$ und $${linEqTex(pointCoefs(an, -1), yC)}$`),
      m`\text{II}+\text{III}:\quad 2b+2d = ${nn(S)} \qquad b = ${nn(b, [mis(twoB, "Halbiere die Gleichung noch.", "Du hast die Summe der Gleichungen noch nicht halbiert: b steht doppelt in der Gleichung.", "Halbiere beide Seiten der Gleichung.", 1, "Nach dem Addieren noch halbieren."), mis(-b, "Prüfe das Vorzeichen von b.", "Ein falsches Vorzeichen fällt beim Einsetzen eines Punktes auf.", "Setze deine Lösung in eine der Gleichungen ein.", 1, "Vorzeichen durch Einsetzen prüfen.")])}`],
      `Addiere die Gleichungen II und III: Welche Glieder heben sich auf, und was bleibt stehen?`,
      `2b + 2d = ${fmt(S)}, also 2b = ${fmt(twoB)} und b = ${fmt(b)}.`,
      [wl("Gleichungen addieren", "a und c heben sich beim Addieren auf.", undefined, [`II: ${leftTex(pointCoefs(an, 1))} = ${fmt(yB)}`, `III: ${leftTex(pointCoefs(an, -1))} = ${fmt(yC)}`, `II + III: 2b + 2d = ${fmt(S)}`]), wl("Nach b umstellen", `2b = ${fmt(twoB)}`, undefined, [`b = ${fmt(b)}`])]),
      hintRetry: `Addiere II und III: Die Glieder mit a und mit c heben sich auf. Übrig bleibt eine Gleichung mit 2b und 2d.` };
    const s4 = { ...step("Subtrahiere Gleichung III von Gleichung II.", [
      m`\text{II}-\text{III}:\quad 2a+2c = ${nn(diff)} \qquad a+c = ${nn(halfDiff, [mis(diff, "Halbiere die Gleichung noch.", "Aus der Summe der Gleichungen folgt das Doppelte von a + c: Du musst noch halbieren.", "Halbiere beide Seiten der Gleichung.", 1, "Nach dem Subtrahieren noch halbieren.")])}`],
      `Subtrahiere III von II: Welche Glieder heben sich auf, und was bleibt stehen?`,
      `2a + 2c = ${fmt(diff)}, also a + c = ${fmt(halfDiff)}.`,
      [wl("Gleichungen subtrahieren", "b und d heben sich beim Subtrahieren auf.", undefined, [`II: ${leftTex(pointCoefs(an, 1))} = ${fmt(yB)}`, `III: ${leftTex(pointCoefs(an, -1))} = ${fmt(yC)}`, `II − III: 2a + 2c = ${fmt(diff)}`]), wl("Durch 2 teilen", `a + c = ${fmt(halfDiff)}`)]),
      hintRetry: `Subtrahiere III von II: Die Glieder mit b und mit d heben sich auf. Übrig bleibt eine Gleichung mit 2a und 2c, die du halbierst.` };
    const s5 = { ...step(`Setze b und d in die Gleichung zu D(2 | ${fmt(yD)}) ein.`, [
      m`8a+4b+2c+d = ${fmt(yD)} \quad\Rightarrow\quad 8a+2c = ${nn(t, [mis(yD, "Ziehe 4b und d ab.", `4b + d = 4 · (${fmt(b)}) + (${fmt(d)}) = ${fmt(4 * b + d)}. Ziehe das von ${fmt(yD)} ab.`, "Setze b und d ein und stelle nach 8a + 2c um.", 0, "4b und d abziehen."), mis(yD - 4 * b, "Das d fehlt noch.", "Ziehe neben 4b auch d ab.", "Setze b und d ein.", 0, "b und d einsetzen.")])}`],
      `Setze b und d in die Gleichung zu D(2 | ${fmt(yD)}) ein. Was bleibt für a und c?`,
      `8a + 2c = ${fmt(t)}.`,
      [wl("Einsetzen", `4 · (${fmt(b)}) + (${fmt(d)}) = ${fmt(4 * b + d)}`, undefined, [`8a + 2c = ${fmt(yD)} − (${fmt(4 * b + d)}) = ${fmt(t)}`])]),
      hintRetry: `Setze b = ${fmt(b)} und d = ${fmt(d)} ein und ziehe 4b + d von ${fmt(yD)} ab. Übrig bleibt 8a + 2c.` };
    const s6 = { ...step("Bestimme a und c.", [
      text(`Es gilt $8a + 2c = ${t}$ und $2a + 2c = ${diff}$.`),
      m`6a = ${nn(sixA, [mis(t, "Subtrahiere die Gleichung mit a + c.", `Ziehe von 8a + 2c = ${fmt(t)} die Gleichung 2a + 2c = ${fmt(diff)} ab.`, "Subtrahiere die zweite Gleichung von der ersten.", 0, "2a + 2c abziehen.")])} \qquad a = ${nn(a, [mis(c, "Das ist c. Prüfe, welche Zahl zu a gehört.", "a und c nicht vertauschen.", "Setze einen Punkt in deine Lösung ein.", 0, "a und c nicht vertauschen."), mis(-a, "Prüfe das Vorzeichen von a.", "Ein falsches Vorzeichen fällt beim Einsetzen eines Punktes auf.", "Setze einen Punkt in deine Lösung ein.", 0, "Vorzeichen prüfen.")])} \qquad c = ${nn(c, [mis(a, "Das ist a. Prüfe, welche Zahl zu c gehört.", "a und c nicht vertauschen.", "Setze einen Punkt in deine Lösung ein.", 1, "a und c nicht vertauschen."), mis(-c, "Prüfe das Vorzeichen von c.", "Ein falsches Vorzeichen fällt beim Einsetzen eines Punktes auf.", "Setze einen Punkt in deine Lösung ein.", 1, "Vorzeichen prüfen.")])}`],
      `Ziehe von 8a + 2c = ${fmt(t)} die Gleichung 2a + 2c = ${fmt(diff)} ab. Was bleibt für a?`,
      `6a = ${fmt(sixA)}, also a = ${fmt(a)} und c = ${fmt(c)}.`,
      [wl("Gleichungen subtrahieren", "8a + 2c minus (2a + 2c) ergibt 6a.", undefined, [`6a = ${fmt(t)} − (${fmt(diff)}) = ${fmt(sixA)}`, `a = ${fmt(a)}`]), wl("c bestimmen", `c = ${fmt(halfDiff)} − (${fmt(a)})`, undefined, [`c = ${fmt(c)}`])]),
      hintRetry: `Ziehe 2a + 2c = ${fmt(diff)} von 8a + 2c = ${fmt(t)} ab. Übrig bleibt 6a, daraus bekommst du a.` };
    const s7 = { ...step("Schreibe die Funktionsgleichung auf.", [text(`$${name}(x) = ${ansatzX(an)}$`), text(`${name}(x) = `, tf(pin(f), { form: "combined" }))],
      `Setze deine vier Werte in $${ansatzX(an)}$ ein. Stimmt die Probe mit einem der gegebenen Punkte?`, `${name}(x) = ${polyText(f)}`,
      [wl("Einsetzen", "a, b, c und d in den Ansatz einsetzen.", undefined, [`${name}(x) = ${polyText(f)}`]), wl("Probe", "Setze x = 2 in die gefundene Funktion ein und vergleiche mit dem vorgegebenen y-Wert.", undefined, [`${name}(2) = ${fmtP(a)} · 8 + ${fmtP(b)} · 4 + ${fmtP(c)} · 2 + ${fmtP(d)} = ${fmt(yD)}`, `D(2 | ${fmt(yD)}) liegt auf dem Graphen.`])]),
      hintRetry: `Beginne mit a·x³, dann folgen b·x², c·x und d. Zur Probe muss ${name}(2) = ${fmt(yD)} herauskommen.` };
    return { context: "ansatz-kubisch", steps: [s1, s2, s3, s4, s5, s6, s7] };
  }
  const rows = conds.map((c, i) => ({ name: ["I", "II", "III", "IV"][i], l: leftTex(pointCoefs(an, c.x)), r: c.y }));
  const s2 = { ...step("Löse das Gleichungssystem.", [lgsTex(rows), { t: "text", parts: coefFields([f[3], f[2], f[1], f[0]], LET, { decimal: dec }) }],
    `Nimm die erste der vier Gleichungen: Welcher Punkt gehört dazu?`,
    `a = ${fmt(f[3])}, b = ${fmt(f[2])}, c = ${fmt(f[1])}, d = ${fmt(f[0])}`,
    [wl("Gleichungssystem", "Vier Gleichungen, vier Unbekannte.", undefined, conds.map((c) => linEqText(pointCoefs(an, c.x), c.y))), wl("Lösung", `a = ${fmt(f[3])}, b = ${fmt(f[2])}, c = ${fmt(f[1])}, d = ${fmt(f[0])}`), wl("Probe", `Setze x = ${fmt(conds[conds.length - 1].x)} in die gefundene Funktion ein: ${name}(${fmt(conds[conds.length - 1].x)}) = ${fmt(conds[conds.length - 1].y)}. Das ist der vorgegebene y-Wert.`)]),
    hintRetry: `Subtrahiere die erste Gleichung von der zweiten: Das d fällt weg. So bekommst du eine Gleichung mit a, b und c.` };
  return { context: "ansatz-kubisch", steps: [s1, s2] };
}));

// ansatz-graph-punkte --------------------------------------------------------------------

k11NullstellenBlocks.push(blk("ansatz-graph-punkte", (level, rng) => {
  const name = pick(rng, FN);
  let f: Poly, reads: number[], an: Ansatz;
  let a = 1, b = 0, c = 0;
  if (level === 1) {
    a = pick(rng, [1, -1, 0.5, -0.5, 2, -2]); c = randInt(rng, -3, 3); f = [c, 0, a]; reads = [0, 2]; an = ansatzOf([2, 0], ["a", "c"]);
  } else if (level === 2) {
    ({ a, b } = retry(() => { const aa = pick(rng, [1, -1, 1, -1, 0.5, -0.5]); const bb = Number.isInteger(aa) ? randInt(rng, -4, 4) : pick(rng, [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5]); return bb !== 0 && Math.abs(8 * aa + 2 * bb) <= 8 && Math.abs(aa + bb) <= 8 ? { a: aa, b: bb } : null; }));
    f = [0, b, 0, a]; reads = [1, 2]; an = ansatzOf([3, 1], ["a", "b"]);
  } else {
    ({ a, b, c } = retry(() => { const aa = pick(rng, [1, -1]); const bb = randInt(rng, -5, 5); const cc = randInt(rng, -2, 3); return bb !== 0 && Math.abs(16 * aa + 4 * bb + cc) <= 10 ? { a: aa, b: bb, c: cc } : null; }));
    f = [c, 0, b, 0, a]; reads = [0, 1, 2]; an = ansatzOf([4, 2, 0], ["a", "b", "c"]);
  }
  const win = polyWin([f], -3, 3, level === 2 ? 9 : 12, 1);
  const vals = reads.map((x) => at(f, x));
  const readParts: Inline[] = [];
  reads.forEach((x, i) => { readParts.push(`${i ? ",  " : ""}${name}(${fmt(x)}) = `, nn(vals[i], [])); });
  const s1 = step("Lies Funktionswerte am Graphen ab.", [text(`Der Graph gehört zu $${name}(x) = ${ansatzX(an)}$.`), polyCoord([f], win), { t: "text", parts: readParts }],
    `Lies bei x = ${fmt(reads[0])} den Funktionswert am Graphen ab. Wo liegt der Punkt auf einer Gitterkreuzung?`, reads.map((x, i) => `${name}(${fmt(x)}) = ${fmt(vals[i])}`).join(", "),
    reads.map((x, i) => wl(`x = ${fmt(x)}`, `Gehe bei x = ${fmt(x)} senkrecht zum Graphen und lies die Höhe ab: ${fmt(vals[i])}.`)));
  const swap = level === 1 ? [c, 0, a] : level === 2 ? [0, a, 0, b] : [b, 0, c, 0, a];
  const tms = [swap, level === 3 ? [c, 0, a, 0, b] : []].filter((p) => p.length && pin(p) !== pin(f)).map((p) => ({ term: pin(p), message: "Setze x = 1 ein und vergleiche mit dem Graphen.", why: "Die Koeffizienten gehören zu bestimmten Potenzen. Vertauschte Koeffizienten ergeben einen anderen Graphen.", next: "Setze einen abgelesenen Punkt in deinen Term ein: Stimmt der Wert?", row: 0, short: "Probe mit einem abgelesenen Punkt." }));
  const s2 = { ...step("Bestimme die Funktionsgleichung.", [text(`${name}(x) = `, tf(pin(f), { mistakes: tms }))],
    `Setze den Punkt bei x = ${fmt(reads[0])} in den Ansatz ein: Welche Gleichung entsteht?`, `${name}(x) = ${polyText(f)}`,
    [...reads.map((x, i) => eqWorked(an, x, vals[i], `Punkt x = ${fmt(x)}`)), wl("Lösen", "Löse das Gleichungssystem.", undefined, [`${name}(x) = ${polyText(f)}`])]),
    hintRetry: `Setze den Punkt bei x = ${fmt(reads[0])} ein: ${name}(${fmt(reads[0])}) = ${fmt(vals[0])}. Daraus bekommst du die erste Gleichung.` };
  return { context: "ansatz-graph: " + (level === 1 ? "parabel" : level === 2 ? "kubisch" : "quartisch"), steps: [s1, s2] };
}));

// ansatz-sachkontext -----------------------------------------------------------------------

interface Bogen { key: string; intro: string; what: string }
const BOGEN: Bogen[] = [
  { key: "bruecke", intro: "Der Bogen einer Brücke hat die Form einer Parabel. Die Fahrbahn ist die x-Achse, der Ursprung liegt in der Mitte der Fahrbahn.", what: "Der Bogen" },
  { key: "tunnel", intro: "Ein Tunnel hat einen parabelförmigen Querschnitt. Die Straße ist die x-Achse, der Ursprung liegt in der Mitte der Straße.", what: "Der Tunnel" },
  { key: "tor", intro: "Ein Torbogen ist parabelförmig. Der Boden ist die x-Achse, der Ursprung liegt in der Mitte des Tores.", what: "Das Tor" },
  { key: "gewaechshaus", intro: "Der Querschnitt eines Gewächshauses ist eine Parabel. Der Boden ist die x-Achse, der Ursprung liegt in der Mitte.", what: "Das Gewächshaus" },
  { key: "durchfahrt", intro: "Die Durchfahrt im Stadttor ist parabelförmig. Die Straße ist die x-Achse, der Ursprung liegt in der Mitte der Straße.", what: "Die Durchfahrt" },
  { key: "halle", intro: "Das Dach einer Halle hat einen parabelförmigen Querschnitt. Der Hallenboden ist die x-Achse, der Ursprung liegt in der Mitte.", what: "Die Halle" },
];
interface Profil { key: string; intro: string; q: string; unit: number; /** Bezugspunkt bei x = 0 (Name in der Skizze) */ from: string }
const PROFILE: Profil[] = [
  { key: "seilbahn", intro: "Die Höhe des Seils einer Seilbahn über dem Talgrund wurde an vier Stellen gemessen (x in 100 m Entfernung von der Talstation, y in m).", q: "Das Seil ist bei x = ", unit: 100, from: "Talstation" },
  { key: "radweg", intro: "Die Höhe eines Radwegs über dem Meeresspiegel wurde an vier Stellen gemessen (x in 100 m vom Start, y in m).", q: "Der Radweg liegt bei x = ", unit: 100, from: "Start" },
  { key: "wanderweg", intro: "Die Höhe eines Wanderwegs wurde an vier Stellen gemessen (x in 100 m vom Parkplatz, y in m über dem Meeresspiegel).", q: "Der Weg liegt bei x = ", unit: 100, from: "Parkplatz" },
  { key: "achterbahn", intro: "Die Höhe der Schiene einer Achterbahn über dem Boden wurde an vier Stellen gemessen (x in 10 m vom Start, y in m).", q: "Die Schiene liegt bei x = ", unit: 10, from: "Start" },
  { key: "bahn", intro: "Die Höhe eines Bahngleises über dem Meeresspiegel wurde an vier Stellen gemessen (x in 100 m vom Bahnhof, y in m).", q: "Das Gleis liegt bei x = ", unit: 100, from: "Bahnhof" },
  { key: "piste", intro: "Die Höhe einer Skipiste über dem Talgrund wurde an vier Stellen gemessen (x in 100 m vom Start, y in m).", q: "Die Piste liegt bei x = ", unit: 100, from: "Start" },
];

k11NullstellenBlocks.push(blk("ansatz-sachkontext", (level, rng) => {
  if (level === 1) {
    const bg = pick(rng, BOGEN);
    const [bb, h] = pick(rng, [[3, 4.5], [4, 4], [4, 8], [5, 5], [5, 10], [6, 9], [2, 1], [2, 3], [10, 5], [10, 10], [5, 2.5], [5, 7.5], [2, 2], [8, 16], [10, 7.5], [3, 2.25], [4, 2], [6, 4.5]].filter(([bb, h]) => Math.abs(h / (bb * bb) * 1000 - Math.round(h / (bb * bb) * 1000)) < 1e-9 && Math.abs(h / (bb * bb) * 100 - Math.round(h / (bb * bb) * 100)) < 1e-9));
    const a = r6(h / (bb * bb));
    const f: Poly = [h, 0, -a];
    const xq = pick(rng, Array.from({ length: bb - 1 }, (_, i) => i + 1).filter((v) => v * v * a * 100 === Math.round(v * v * a * 100)));
    const hq = at(f, xq);
    const s1 = { ...step("Lege das Koordinatensystem fest.", [text(`${bg.intro} ${bg.what} ist ${2 * bb} m breit und ${fmt(h)} m hoch.`), bogenSkizze(bg.key === "bruecke", 2 * bb, h), text("Der höchste Punkt ist S(0 | ", nn(h, [mis(2 * bb, "Die Höhe ist die zweite Koordinate des höchsten Punktes.", "Die Zahl $2b$ ist die Breite, nicht die Höhe.", "Lies in der Aufgabe: Was ist die Höhe?", 0, "Höhe und Breite nicht verwechseln.")], { decimal: true }), "), der rechte Fußpunkt ist F(", nn(bb, [mis(2 * bb, "Die Mitte liegt im Ursprung: Der Fußpunkt liegt nur die halbe Breite von der Mitte entfernt.", "Die Gesamtbreite verteilt sich auf beide Seiten des Ursprungs.", "Teile die Breite durch 2.", 0, "Halbe Breite vom Ursprung.")], { decimal: true }), " | 0).")],
      `Der Bogen ist ${2 * bb} m breit und ${fmt(h)} m hoch. Wie verteilt sich das auf die beiden Seiten von x = 0?`, `S(0 | ${fmt(h)}), F(${bb} | 0)`,
      [wl("Scheitel", `Der höchste Punkt liegt über dem Ursprung in der Höhe ${fmt(h)}: S(0 | ${fmt(h)}).`), wl("Fußpunkt", `Die Breite ${2 * bb} m verteilt sich auf beide Seiten: Der rechte Fußpunkt ist F(${bb} | 0).`)]),
      hintRetry: `Der höchste Punkt liegt in der Mitte: S(0 | ${fmt(h)}). Der rechte Fußpunkt liegt eine halbe Breite rechts davon.` };
    const tms = [{ term: pin([h, 0, a]), message: "Der Bogen ist nach oben gewölbt: Was heißt das für das Vorzeichen von a?", why: "Ein Bogen, der oben am höchsten ist, gehört zu einer nach unten geöffneten Parabel. Dann ist a negativ.", next: "Setze S und F in den Ansatz ein und prüfe die Vorzeichen.", row: 1, short: "Nach unten geöffnet: a < 0." }, { term: pin([0, 0, -a]), message: "Setze S(0 | h) ein: Stimmt die Gleichung?", why: "Der höchste Punkt muss auf der Parabel liegen: Der Wert bei x = 0 ist die Höhe.", next: "Setze x = 0 ein und vergleiche mit der Höhe.", row: 0, short: "Der Scheitel liegt auf der Parabel." }];
    const s2 = { ...step("Bestimme die Funktionsgleichung.", [text(`$f(x) = ax^{2}+c$ mit S(0 | ${fmt(h)}) und F(${bb} | 0).`), text("f(x) = ", tf(pin(f), { mistakes: tms }))],
      `S(0 | ${fmt(h)}) gibt c. Setze dann F(${bb} | 0) ein: Was folgt für a?`, `f(x) = ${polyText(f)}`,
      [wl("Scheitel einsetzen", `S(0 | ${fmt(h)}): c = ${fmt(h)}`), wl("Fußpunkt einsetzen", `F(${bb} | 0): a · ${bb}² + ${fmt(h)} = 0 → a = ${fmt(-a)}`), wl("Funktion", `f(x) = ${polyText(f)}`)]),
      hintRetry: `Bei x = 0 liefert S(0 | ${fmt(h)}) den Wert c = ${fmt(h)}. Bei F(${bb} | 0) bleibt ${fmt(bb)}² · a + ${fmt(h)} = 0.` };
    const s3 = { ...step("Beantworte die Frage.", [text(`In ${fmt(xq)} m Entfernung von der Mitte ist ${bg.what[0].toLowerCase()}${bg.what.slice(1)} `, nn(hq, [mis(h, "Das ist die Höhe in der Mitte. Gefragt ist die Höhe an einer anderen Stelle.", "Die Höhe hängt von x ab: Setze die Entfernung für x in f ein.", "Berechne f(x) für die gegebene Entfernung.", 0, "f(x) an der gefragten Stelle berechnen.")], { unit: "m", decimal: true }), " hoch.")],
      `Setze x = ${fmt(xq)} in f(x) ein. Welchen Wert liefert der Term?`, `f(${fmt(xq)}) = ${fmt(hq)}`,
      [wl("Einsetzen", `f(${fmt(xq)}) = ${fmt(-a)} · ${fmt(xq)}² + ${fmt(h)} = ${fmt(hq)}`), wl("Ergebnis", `${bg.what} ist dort ${fmt(hq)} m hoch.`)]),
      hintRetry: `Der Term mit x² ergibt bei x = ${fmt(xq)} den Wert ${fmt(-a * xq * xq)}. Addiere danach die Höhe ${fmt(h)}.` };
    return { context: "ansatz-sach: bogen " + bg.key, steps: [s1, s2, s3] };
  }
  if (level === 2) {
    const w = pick(rng, WUERFE);
    const { a, p, q, m } = retry(() => {
      const a = pick(rng, [0.05, 0.1, 0.2, 0.25]);
      const p = -randInt(rng, 1, 4), q = randInt(rng, 6, 12), m = pick(rng, [2, 3, 4]);
      const y0 = r6(a * -p * q), peak = a * ((q - p) / 2) ** 2;
      return y0 >= 0.4 && y0 <= 3 && peak <= 9 && 2 * m < q && Math.abs(y0 * 100 - Math.round(y0 * 100)) < 1e-9 ? { a, p, q, m } : null;
    });
    const f = scale(fromRoots([p, q]), -a);
    const an = ansatzOf([2, 1, 0], ["a", "b", "c"]);
    const xs = [0, m, 2 * m];
    const ys = xs.map((x) => r6(at(f, x)));
    const pts = xs.map((x, i) => pt(["A", "B", "C"][i], x, ys[i]));
    const intro = `${w.intro} Gemessen wurden (x waagerechte Entfernung in m, y Höhe in m): ${pts.join(", ")}.`;
    const s1 = { ...step("Stelle die drei Gleichungen auf.", [text(intro), wurfSkizze(a, p, q, { axes: ["x", "y"], start: "A", marks: [{ x: m, label: "B" }, { x: 2 * m, label: "C" }], landing: false }), text("$f(x) = ax^{2}+bx+c$"), ...xs.map((x, i) => ({ t: "text" as const, parts: eqLine(pt(["A", "B", "C"][i], x, ys[i]), an, x, ys[i]).map((pp) => pp) }))],
      `Beginne mit A(${fmt(xs[0])} | ${fmt(ys[0])}). Welche Gleichung ergibt dieser Punkt?`, xs.map((x, i) => linEqText(pointCoefs(an, x), ys[i])).join("; "), xs.map((x, i) => eqWorked(an, x, ys[i], `Punkt ${["A", "B", "C"][i]}`))),
      hintRetry: `Beginne mit A(0 | ${fmt(ys[0])}): Bei x = 0 bleibt nur c übrig. Danach folgen die Glieder mit x und x².` };
    const s2 = { ...step("Löse das Gleichungssystem.", [text("$f(x) = ax^{2}+bx+c$"), { t: "text", parts: coefFields([f[2], f[1], f[0]], ["a", "b", "c"], { decimal: true }) }],
      `A(0 | ${fmt(ys[0])}) liefert c. Was folgt daraus für die Gleichungen zu B und C?`, `a = ${fmt(f[2])}, b = ${fmt(f[1])}, c = ${fmt(f[0])}`,
      [wl("c ablesen", `Der Punkt A liegt auf der y-Achse: c = ${fmt(ys[0])}.`), wl("System lösen", "Mit c bleiben zwei Gleichungen für a und b.", undefined, xs.slice(1).map((x, i) => linEqText(pointCoefs(an, x), ys[i + 1]))), wl("Lösung", `a = ${fmt(f[2])}, b = ${fmt(f[1])}, c = ${fmt(f[0])}`)]),
      hintRetry: `A liegt auf der y-Achse: Seine y-Koordinate ist c. Ziehe c von ${fmt(ys[1])} und ${fmt(ys[2])} ab.` };
    const s3 = step("Beantworte die Frage.", [text(`${w.land} `, nn(q, [mis(p, "Eine Entfernung kann nicht negativ sein.", "Nur Lösungen, die zur Situation passen, beantworten die Frage.", "Löse f(x) = 0 und prüfe, welche Lösung zur Situation passt.", 0, "Negative Entfernung: nicht sinnvoll.")], { unit: "m", decimal: true }), ".")],
      "Am Boden ist die Höhe 0. Welche Lösung von f(x) = 0 beschreibt den Auftreffpunkt?", `${fmt(q)} m`,
      [wl("Gleichung", `${polyText(f)} = 0`), wl("Lösungen", `x = ${fmt(p)} oder x = ${fmt(q)}`), wl("Antwort", `${w.land} ${fmt(q)} m.`)]);
    return { context: "ansatz-sach: wurf " + w.key, steps: [s1, s2, s3] };
  }
  const pr = pick(rng, PROFILE);
  const { f, xq } = retry(() => {
    const ff: Poly = [randInt(rng, 15, 45), randInt(rng, -20, 55) / 10, randInt(rng, -15, 15) / 10, pick(rng, [0.1, -0.1, 0.05, -0.05])];
    const xqq = pick(rng, [1, 3, 5]);
    const fine = [0, 2, 4, 6, xqq].every((x) => { const v = at(ff, x); return v >= 4 && v <= 80 && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9; });
    const coefsOk = ff.every((cc) => Math.abs(cc * 10 - Math.round(cc * 10)) < 1e-9 || Math.abs(cc * 100 - Math.round(cc * 100)) < 1e-9);
    return fine && coefsOk && ff[2] !== 0 && ff[1] !== 0 ? { f: ff, xq: xqq } : null;
  });
  const xs = [0, 2, 4, 6];
  const ys = xs.map((x) => r6(at(f, x)));
  const an = ansatzOf([3, 2, 1, 0], ["a", "b", "c", "d"]);
  const fld = coefFields([f[3], f[2], f[1], f[0]], LET, { decimal: true });
  const s1 = { ...step("Stelle die vier Gleichungen auf.", [text(`${pr.intro} Messwerte: ${xs.map((x, i) => pt(PN[i], x, ys[i])).join(", ")}. Ansatz:`), profilSkizze(ys, pr.from), { t: "math", tex: "f(x) = ax^{3}+bx^{2}+cx+d" }, ...xs.map((x, i) => ({ t: "text" as const, parts: eqLine(pt(PN[i], x, ys[i]), an, x, ys[i], LET, 12) }))],
    `Beginne mit Messpunkt A(${fmt(xs[0])} | ${fmt(ys[0])}). Welche Gleichung ergibt er?`, xs.map((x, i) => linEqText(pointCoefs(an, x), ys[i])).join("; "), xs.map((x, i) => eqWorked(an, x, ys[i], `Messpunkt ${PN[i]}`))),
    hintRetry: `Bei A(0 | ${fmt(ys[0])}) fallen alle Potenzen weg, übrig bleibt nur d. Danach folgen die Glieder mit x, x² und x³.` };
  const s2 = { ...step("Löse das Gleichungssystem.", [lgsTex(xs.map((x, i) => ({ name: ["I", "II", "III", "IV"][i], l: leftTex(pointCoefs(an, x)), r: ys[i] }))), { t: "text", parts: fld }],
    `Beginne mit dem Punkt A(${fmt(xs[0])} | ${fmt(ys[0])}) und setze in den Ansatz ein. Welche vier Gleichungen entstehen?`, `a = ${fmt(f[3])}, b = ${fmt(f[2])}, c = ${fmt(f[1])}, d = ${fmt(f[0])}`,
    [wl("Gleichungssystem", "Vier Gleichungen, vier Unbekannte.", undefined, xs.map((x, i) => linEqText(pointCoefs(an, x), ys[i]))), wl("Lösung", `a = ${fmt(f[3])}, b = ${fmt(f[2])}, c = ${fmt(f[1])}, d = ${fmt(f[0])}`)]),
    hintRetry: `d = ${fmt(ys[0])} kennst du aus A. Ziehe diesen Wert von den y-Werten der Punkte B, C und D ab.` };
  const val = r6(at(f, xq));
  const s3 = { ...step("Sage einen Wert vorher.", [text(`${pr.q}${xq} (${xq * pr.unit} m entfernt) ungefähr `, nn(val, [mis(ys[xs.findIndex((x) => x > xq) - 1] ?? ys[0], "Das ist ein gemessener Wert. Gefragt ist der Wert an einer anderen Stelle.", "Die Messwerte stehen an den Stellen 0, 2, 4 und 6. Dazwischen musst du f(x) berechnen.", "Setze die gefragte Stelle in f(x) ein.", 0, "f an der gefragten Stelle berechnen.")], { unit: "m", decimal: true }), " hoch.")],
    `Setze x = ${fmt(xq)} in f(x) ein. Welchen Wert liefert der Taschenrechner?`, `f(${xq}) = ${fmt(val)}`,
    [wl("Einsetzen", `f(${xq}) = ${fmt(f[3])} · ${xq}³ + ${fmtP(f[2])} · ${xq}² + ${fmtP(f[1])} · ${xq} + ${fmt(f[0])}`), wl("Ergebnis", `f(${xq}) = ${fmt(val)} m`)]),
    hintRetry: `Setze x = ${fmt(xq)} ein: ${fmt(f[3])} · ${fmt(xq)}³ ergibt den ersten Teil, dazu kommen die kleineren Potenzen.` };
  return { context: "ansatz-sach: profil " + pr.key, steps: [s1, s2, s3] };
}));

// ===========================================================================
// Streifzug: Polynomdivision

const tauSigned = (n: number) => { let c = 0; for (let d = 1; d <= Math.abs(n); d++) if (Math.abs(n) % d === 0) c++; return c; };
const divisorsOf = (n: number) => { const out: number[] = []; for (let d = 1; d <= Math.abs(n); d++) if (Math.abs(n) % d === 0) out.push(d); return out; };
const acceptAny = (rs: number[]) => rs.map((r) => `x = ${r}`).join(" or ");

// polydiv-nullstelle-raten -----------------------------------------------------------------

k11NullstellenBlocks.push(blk("polydiv-nullstelle-raten", (level, rng) => {
  const name = pick(rng, FN);
  if (level === 1) {
    const cands = [1, -1, 2, -2];
    const { roots, p } = retry(() => {
      const rs = distinctInts(rng, 3, -4, 4, [0]);
      const poly = fromRoots(rs);
      return rs.some((r) => cands.includes(r)) && Math.abs(poly[0]) <= 24 && poly.every((cc) => Math.abs(cc) <= 30) ? { roots: rs, p: poly } : null;
    });
    const order = shuffle(rng, cands);
    const good = order.filter((c) => roots.includes(c));
    const table: Content = {
      t: "table", head: [["x"], ...order.map((c) => [fmt(c)] as Inline[])],
      rows: [[[`${name}(x)`], ...order.map((c) => {
        const v = at(p, c);
        const w = wrongNegEval(p, c);
        return [nn(v, c < 0 && w !== v ? [mis(w, "Setze die negative Zahl in Klammern ein: (−1)³ = −1 und (−1)² = 1.", "Ungerade Hochzahlen behalten das Minus, gerade Hochzahlen nicht. Du hast bei einer geraden Hochzahl das Minus behalten.", "Rechne die Potenzen einzeln, mit der Zahl in Klammern.", 0, "(−a)² = +a², (−a)³ = −a³.")] : [])] as Inline[];
      })]], rowHeads: true,
    };
    const s1 = { ...step("Berechne die Funktionswerte.", [fnMath(name, p), table],
      `Beginne mit x = ${fmt(order[0])}: Welchen Wert hat ${name}(x)?`, order.map((c) => `${name}(${fmt(c)}) = ${fmt(at(p, c))}`).join("; "),
      order.map((c) => wl(`x = ${fmt(c)}`, `Setze ${fmt(c)} für x ein.`, undefined, [begriffEinsetzen(name, p, c).text]))),
      hintRetry: `Setze x = ${fmt(order[0])} in ${name}(x) ein. Beginne mit der höchsten Potenz x³, dann folgen die kleineren Glieder.` };
    const s2 = step("Nenne eine Nullstelle.", [text("Eine Nullstelle ist x = ", nn(good[0], [], { accept: acceptAny(good) }), ".")],
      `Schau in die Tabelle: Bei welchem x steht der Funktionswert 0?`, `x = ${good.map(fmt).join(" oder x = ")}`,
      [wl("Funktionswerte ansehen", `Der Funktionswert ist 0 bei x = ${good.map(fmt).join(" und x = ")}.`), wl("Nullstelle", "Eine dieser Zahlen ist eine Nullstelle.")]);
    return { context: "polydiv-raten: tabelle", steps: [s1, s2] };
  }
  if (level === 2) {
    const { roots, p } = retry(() => {
      const rs = distinctInts(rng, 3, -6, 6, [0]);
      const poly = fromRoots(rs);
      const a0 = Math.abs(poly[0]);
      return a0 >= 4 && a0 <= 36 && tauSigned(a0) >= 3 && poly.every((cc) => Math.abs(cc) <= 60) ? { roots: rs, p: poly } : null;
    });
    const a0 = Math.abs(p[0]);
    const divs = divisorsOf(a0).flatMap((d) => [d, -d]);
    const nonDivs = Array.from({ length: 17 }, (_, i) => i - 8).filter((v) => v !== 0 && a0 % Math.abs(v) !== 0);
    const mc = retry(() => multiChoice(rng, divs.map(fmt), nonDivs.map(fmt), 6, { max: 4 }));
    mc.mistakes = mc.options.map((o, i) => ({ o, i })).filter(({ i }) => !mc.answer.includes(i)).map(({ o, i }) => ({ option: i, message: `Teilt ${o.replace("−", "")} das Absolutglied ${fmt(p[0])}?`, why: "Bei einem Term mit Leitkoeffizient 1 sind ganzzahlige Nullstellen immer Teiler des Absolutglieds.", next: "Prüfe, ob das Absolutglied ohne Rest durch die Zahl teilbar ist.", row: 0, short: "Keine Teiler des Absolutglieds." }));
    const s1 = step("Welche Zahlen kommen als ganzzahlige Nullstellen in Frage?", [fnMath(name, p), mc],
      `Das Absolutglied ist ${fmt(p[0])}. Welche der angebotenen Zahlen teilen ${fmt(Math.abs(p[0]))} ohne Rest?`, `Teiler von ${a0}: ${divs.map(fmt).join("; ")}`,
      [wl("Absolutglied", `Das Absolutglied ist ${fmt(p[0])}.`), wl("Teiler", `Die Teiler von ${a0} sind ${divisorsOf(a0).join(", ")}, dazu ihre Gegenzahlen.`), wl("Kandidaten", "Nur diese Zahlen kommen als ganzzahlige Nullstellen in Frage.")]);
    const s2 = { ...step("Finde eine Nullstelle.", [fnMath(name, p), text("Eine ganzzahlige Nullstelle ist x = ", nn(roots[0], [], { accept: acceptAny(roots) }), ".")],
      `Probiere die Teiler von ${fmt(a0)} der Reihe nach, positive und negative. Bei welchem kommt 0 heraus?`, `x = ${roots.map(fmt).join(" oder x = ")}`,
      [wl("Kandidaten einsetzen", "Probiere die Teiler des Absolutglieds der Reihe nach.", undefined, divs.slice(0, 6).map((c) => `${name}(${fmt(c)}) = ${fmt(at(p, c))}`)), wl("Nullstelle", `Der Funktionswert ist 0 bei x = ${roots.map(fmt).join(", x = ")}.`)]),
      hintRetry: `Beginne beim kleinsten positiven Teiler des Absolutglieds ${fmt(p[0])}. Setze ihn ein und rechne den Funktionswert aus, dann nimmst du den nächsten Teiler.` };
    return { context: "polydiv-raten: teiler", steps: [s1, s2] };
  }
  const { roots, p } = retry(() => {
    const rs = distinctInts(rng, 4, -6, 6, [0]);
    const poly = fromRoots(rs);
    const a0 = Math.abs(poly[0]);
    return a0 <= 36 && tauSigned(a0) >= 3 && poly.every((cc) => Math.abs(cc) <= 60) ? { roots: rs, p: poly } : null;
  });
  const s = { ...step("Finde eine ganzzahlige Nullstelle.", [fnMath(name, p), text("Eine ganzzahlige Nullstelle ist x = ", nn(roots[0], [], { accept: acceptAny(roots) }), ".")],
    `Teste die Teiler des Absolutglieds ${fmt(p[0])}, mit beiden Vorzeichen. Fange bei den kleinen Zahlen an.`, `x = ${roots.map(fmt).join(" oder x = ")}`,
    [wl("Kandidaten", `Das Absolutglied ist ${fmt(p[0])}. Ganzzahlige Nullstellen teilen es.`), wl("Einsetzen", "Setze die Kandidaten der Reihe nach ein.", undefined, divisorsOf(p[0]).slice(0, 4).flatMap((d) => [d, -d]).map((c) => `${name}(${fmt(c)}) = ${fmt(at(p, c))}`)), wl("Nullstelle", `Nullstellen sind ${roots.map(fmt).join("; ")}.`)]),
    hintRetry: `Beginne beim kleinsten positiven Teiler des Absolutglieds ${fmt(p[0])}. Setze ihn ein und rechne den Funktionswert aus, dann nimmst du den nächsten Teiler.` };
  return { context: "polydiv-raten: grad4", steps: [s] };
}));

// polydiv-durchfuehren ------------------------------------------------------------------------

interface DivStep { t: Poly; rest: Poly; before: Poly }
/** Polynomdivision durch (x − a) schrittweise: Quotientenglied t, Rest davor und danach */
function divSteps(f: Poly, a: number): { steps: DivStep[]; quotient: Poly; rest: number } {
  const steps: DivStep[] = [];
  let R = trim(f);
  const n = degree(R);
  for (let i = 0; i < n; i++) {
    const m = degree(R);
    const c = R[m];
    const t: Poly = Array.from({ length: m }, (_, j) => (j === m - 1 ? c : 0));
    const nr = sub(R, mul(t, [-a, 1]));
    steps.push({ t, rest: nr, before: R });
    R = nr;
  }
  const { quotient, rest } = divideLinear(f, a);
  return { steps, quotient, rest };
}
const divLine = (before: Poly, t: Poly, a: number, nr: Poly) => `${polyText(before)} − (${polyText(mul(t, [-a, 1]))}) = ${polyText(nr)}`;

k11NullstellenBlocks.push(blk("polydiv-durchfuehren", (level, rng) => {
  let a: number, Q: Poly;
  const nzc = () => nz(rng, -6, 6);
  if (level === 1) { a = pick(rng, [1, 2, 3]); Q = [nzc(), nzc(), 1]; }
  else if (level === 2) { a = pick(rng, [-1, -2, -3]); Q = [nzc(), nzc(), pick(rng, [1, 1, 2, -1])]; }
  else {
    ({ a, Q } = retry(() => {
      const aa = pick(rng, [3, -3, 2, -2]);
      const q = [nzc(), nzc(), nzc(), pick(rng, [1, 1, 2])];
      const f = mul([-aa, 1], q);
      return f.slice(1, 4).some((cc) => cc === 0) && Math.abs(f[0]) <= 60 && f.every((cc) => Math.abs(cc) <= 40) ? { a: aa, Q: q } : null;
    }));
  }
  const f = mul([-a, 1], Q);
  const { steps: ds, quotient } = divSteps(f, a);
  const divTex = `(${polyTex(f, { frac: false })}) : (${polyTex([-a, 1])})`;
  const hdr = `Dividiere durch (${polyText([-a, 1])}).`;
  const stepsOut = ds.map((d, i) => {
    const soFar = ds.slice(0, i).reduce<Poly>((acc, x) => add(acc, x.t), [0]);
    const wrongAdd = add(d.before, mul(d.t, [-a, 1]));
    const wrongPart = sub(d.before, mul(d.t, [0, 1]));
    const tShift = mul(d.t, [0, 1]);
    const last = i === ds.length - 1;
    const restMs = [
      { term: pin(wrongAdd), message: "Das Produkt wird abgezogen, nicht addiert.", why: "Beim Dividieren subtrahierst du das Produkt aus Quotientenglied und Divisor vom bisherigen Rest: Jedes Vorzeichen in der Klammer wechselt.", next: "Multipliziere das Quotientenglied mit dem ganzen Divisor und ziehe das Ergebnis ab.", row: 1, short: "Produkt abziehen: Vorzeichen wechseln." },
      { term: pin(wrongPart), message: "Multipliziere das Quotientenglied mit beiden Gliedern des Divisors.", why: "Der Divisor hat zwei Glieder. Das Quotientenglied muss mit beiden multipliziert werden, bevor du abziehst.", next: "Bilde das Produkt aus dem Quotientenglied und (x − a) vollständig.", row: 1, short: "Mit beiden Gliedern des Divisors multiplizieren." },
    ].filter((m) => m.term !== pin(d.rest));
    const tMs = [{ term: pin(tShift), message: "Teile die höchste Potenz des Rests durch x.", why: "Das Quotientenglied entsteht aus dem höchsten Glied des Rests geteilt durch x: Die Hochzahl wird um 1 kleiner.", next: "Teile das höchste Glied des bisherigen Rests durch x.", row: 0, short: "Höchstes Glied durch x teilen." }].filter((m) => m.term !== pin(d.t));
    return { ...step(i === 0 ? hdr + " Gib das nächste Glied des Quotienten und den neuen Rest an." : `Teile weiter durch (${polyText([-a, 1])}): nächstes Glied und neuer Rest.`,
      [i === 0 ? { t: "math" as const, tex: divTex } : text(`Rest bisher: ${polyText(d.before)}`), ...(i ? [text(`Quotient bisher: ${polyText(soFar)}`)] : []),
        { t: "text", parts: ["Nächstes Glied im Quotienten: ", tf(pin(d.t), { mistakes: tMs, form: "combined" })] },
        { t: "text", parts: ["Neuer Rest: ", tf(last ? "0" : pin(d.rest), { mistakes: last ? [] : restMs })] }],
      `Welches Glied in ${polyText(d.before)} hat die höchste Hochzahl? Teile es durch x.`,
      `Glied $${polyTex(d.t)}$, Rest $${polyTex(d.rest)}$`,
      [wl("Höchstes Glied teilen", `${polyText(d.before).split(" ")[0]} : x = ${polyText(d.t)}`), wl("Produkt abziehen", `${polyText(d.t)} · (${polyText([-a, 1])}) = ${polyText(mul(d.t, [-a, 1]))}`, undefined, [divLine(d.before, d.t, a, d.rest)]), wl("Neuer Rest", `Rest: $${polyTex(d.rest)}$`)]),
      hintRetry: `Teile das höchste Glied durch x und ziehe dann das Produkt mit (${polyText([-a, 1])}) ab. Jedes Vorzeichen wechselt.` };
  });
  const finalStep = { ...step("Schreibe das Ergebnis der Division auf.", [{ t: "math", tex: divTex }, { t: "text", parts: ["Quotient: ", tf(pin(quotient), { form: "combined", mistakes: [{ term: pin(mul(quotient, [-a, 1])), message: "Das ist die Ausgangsfunktion, nicht der Quotient.", why: "Der Quotient ist das, was du durch die Division erhältst: Er hat einen kleineren Grad als f.", next: "Lies die Glieder des Quotienten aus den Schritten ab.", row: 0, short: "Quotient = gesammelte Quotientenglieder." }].filter((m) => m.term !== pin(quotient)) })] }, { t: "text", parts: ["Rest: ", nn(0, [])] }],
    `Die Quotientenglieder stehen in den Schritten 1 bis ${ds.length}. In welcher Reihenfolge schreibst du sie auf, und was machst du mit dem Rest?`, `Quotient ${polyText(quotient)}, Rest 0`,
    [wl("Quotientenglieder sammeln", ds.map((d) => polyText(d.t)).join(" + ").replace(/\+ −/g, "− ")), wl("Rest", "Der letzte Rest ist 0: Die Division geht auf."), wl("Probe", `(${polyText([-a, 1])}) · (${polyText(quotient)}) = ${polyText(f)}`)]),
    hintRetry: `Die Glieder aus den Schritten ergeben von links nach rechts den Quotienten. Zur Probe rechnest du (${polyText([-a, 1])}) mal deinen Quotienten.` };
  const gradStep = step("Warum hat der Quotient einen um 1 kleineren Grad als f?", [text(`Grad von f: ${degree(f)}. Grad des Quotienten: ${degree(quotient)}. Warum ist der Quotient um 1 kleiner? `, sel(["Weil durch einen Term vom Grad 1 geteilt wird: Der Grad des Divisors wird abgezogen.", "Weil der Rest 0 ist.", "Weil die Koeffizienten kleiner werden."], 0, [
    { option: 1, message: "Der Rest sagt nur, ob die Division aufgeht.", why: "Der Rest 0 ist das Ergebnis der Division, nicht die Ursache für den Grad.", next: "Schau auf den Divisor: Welchen Grad hat er?", row: 0, short: "Der Divisor (x − a) hat den Grad 1." },
    { option: 2, message: "Die Koeffizienten ändern sich unabhängig vom Grad.", why: "Der Grad folgt aus den Hochzahlen, nicht aus den Zahlen davor.", next: "Vergleiche die höchste Hochzahl von f und vom Quotienten.", row: 0, short: "Der Grad folgt aus den Hochzahlen." },
  ]), ".")],
    `Der Divisor ist (x ${a < 0 ? "+" : "−"} ${Math.abs(a)}): Welchen Grad hat er?`, `Der Divisor (x − a) hat den Grad 1: ${degree(quotient)} = ${degree(f)} − 1.`,
    [wl("Gradregel", "Division durch einen Term vom Grad 1 senkt den Grad um 1.")]);
  return { context: "polydiv-durchfuehren", steps: [...stepsOut, finalStep, gradStep] };
}));

// polydiv-nullstellen -----------------------------------------------------------------------------

function quotientMistakes(f: Poly, r: number) {
  const q = divideLinear(f, r).quotient;
  const wrongDiv = divideLinear(f, -r).quotient;
  const flip = [...q]; flip[0] = -flip[0];
  return [
    { term: pin(wrongDiv), message: "Multipliziere zur Probe (x − a) · (dein Quotient): Kommt f heraus?", why: "Die Nullstelle a gehört zum Divisor (x − a): Das Vorzeichen in der Klammer ist umgekehrt zur Nullstelle.", next: "Prüfe, durch welchen Linearfaktor du dividieren musst.", row: 0, short: "Divisor (x − a) mit der Nullstelle a." },
    { term: pin(flip), message: "Multipliziere zur Probe (x − a) · (dein Quotient): Kommt f heraus?", why: "Beim Subtrahieren im Divisionsschema wechseln alle Vorzeichen in der Klammer. Ein Vorzeichenfehler verfälscht den Quotienten.", next: "Multipliziere zur Probe Divisor und Quotient aus.", row: 1, short: "Vorzeichen beim Subtrahieren prüfen." },
  ].filter((m) => m.term !== pin(q));
}
const divWorked = (name: string, f: Poly, r: number) => {
  const { steps, quotient } = divSteps(f, r);
  return [wl("Divisor aufstellen", `Zur Nullstelle ${fmt(r)} gehört der Linearfaktor (${polyText([-r, 1])}).`), wl("Polynomdivision", `(${polyText(f)}) : (${polyText([-r, 1])})`, undefined, steps.map((d) => divLine(d.before, d.t, r, d.rest))), wl("Quotient", `${name}(x) = (${polyText([-r, 1])})(${polyText(quotient)})`)];
};

k11NullstellenBlocks.push(blk("polydiv-nullstellen", (level, rng) => {
  const name = pick(rng, FN);
  const lmFor = (rs: number[]) => lm(rs, { fields: 4 });
  if (level === 1) {
    const { rs, f } = retry(() => { const v = distinctInts(rng, 3, -6, 6, [0]); const p = fromRoots(v); return p.every((cc) => Math.abs(cc) <= 40) ? { rs: v, f: p } : null; });
    const x1 = pick(rng, rs);
    const q = divideLinear(f, x1).quotient;
    const s1 = { ...step(`Dividiere durch (${polyText([-x1, 1])}).`, [fnMath(name, f), text(`${name} hat die Nullstelle x₁ = ${fmt(x1)}.`), { t: "text", parts: [`${name}(x) : (${polyText([-x1, 1])}) = `, tf(pin(q), { form: "combined", mistakes: quotientMistakes(f, x1) })] }],
      `Starte mit dem höchsten Glied von ${polyText(f)} geteilt durch x. Welches Quotientenglied entsteht zuerst?`, `Quotient ${polyText(q)}`, divWorked(name, f, x1)),
      hintRetry: `Teile das höchste Glied durch x und ziehe dann das Produkt mit (${polyText([-x1, 1])}) ab. Jedes Vorzeichen wechselt.` };
    const s2 = { ...step("Bestimme alle Nullstellen.", [fnMath(name, f), text(`${name}(x) = (${polyText([-x1, 1])}) · (${polyText(q)})`), lmFor(rs)],
      `Setze den Quotienten ${polyText(q)} gleich 0. Welche Nullstellen kennst du schon?`, `L = {${[...rs].sort((p, r) => p - r).map(fmt).join("; ")}}`,
      [wl("Quotient gleich 0", `${polyText(q)} = 0`, undefined, solveLines(q, rs.filter((r) => r !== x1))), wl("Alle Nullstellen", `L = {${[...rs].sort((p, r) => p - r).map(fmt).join("; ")}}`)]),
      hintRetry: `Im Quotienten ist p = ${fmt(q[1])} und q = ${fmt(q[0])}. Setze beides in die p-q-Formel ein.` };
    return { context: "polydiv-nullstellen: gegeben", steps: [s1, s2] };
  }
  if (level === 2) {
    const { rs, f, r1 } = retry(() => {
      const v = distinctInts(rng, 3, -6, 6, [0]);
      const p = fromRoots(v);
      const pos = v.filter((x) => x > 0);
      return pos.length >= 1 && p.every((cc) => Math.abs(cc) <= 40) && Math.abs(p[0]) <= 36 ? { rs: v, f: p, r1: Math.min(...pos) } : null;
    });
    const q = divideLinear(f, r1).quotient;
    const s1 = { ...step("Finde die kleinste positive ganzzahlige Nullstelle.", [fnMath(name, f), text("Die kleinste positive ganzzahlige Nullstelle ist x₁ = ", nn(r1, []), ".")],
      `Probiere die positiven Teiler des Absolutglieds ${fmt(f[0])} der Reihe nach.`, `x₁ = ${fmt(r1)}`,
      [wl("Kandidaten", `Positive Teiler von ${Math.abs(f[0])}: ${divisorsOf(f[0]).join(", ")}.`), wl("Einsetzen", "Setze die Kandidaten der Reihe nach ein, bis 0 herauskommt.", undefined, divisorsOf(f[0]).filter((d) => d <= r1).map((d) => `${name}(${d}) = ${fmt(at(f, d))}`))]),
      hintRetry: `Beginne beim kleinsten positiven Teiler des Absolutglieds ${fmt(f[0])} und rechne seinen Funktionswert aus. Ist er nicht 0, gehst du zum nächsten Teiler.` };
    const s2 = { ...step(`Dividiere durch (${polyText([-r1, 1])}).`, [fnMath(name, f), { t: "text", parts: [`${name}(x) : (${polyText([-r1, 1])}) = `, tf(pin(q), { form: "combined", mistakes: quotientMistakes(f, r1) })] }],
      `Teile ${polyText(f)} durch (x − x₁). Welches Quotientenglied entsteht zuerst?`, `Quotient ${polyText(q)}`, divWorked(name, f, r1)),
      hintRetry: `Teile das höchste Glied durch x und ziehe dann das Produkt mit (${polyText([-r1, 1])}) ab. Jedes Vorzeichen wechselt.` };
    const s3 = { ...step("Bestimme alle Nullstellen.", [fnMath(name, f), lmFor(rs)],
      `Der Quotient ${polyText(q)} ist quadratisch. Welche zwei Zahlen ergeben addiert ${fmt(-q[1])} und multipliziert ${fmt(q[0])}?`, `L = {${[...rs].sort((p, r) => p - r).map(fmt).join("; ")}}`,
      [wl("Quotient gleich 0", `${polyText(q)} = 0`, undefined, solveLines(q, rs.filter((r) => r !== r1))), wl("Alle Nullstellen", `L = {${[...rs].sort((p, r) => p - r).map(fmt).join("; ")}}`)]),
      hintRetry: `Der Quotient liefert p = ${fmt(q[1])} und q = ${fmt(q[0])}. Halbiere p zu ${fmt(q[1] / 2)} und setze es dann in die p-q-Formel ein.` };
    return { context: "polydiv-nullstellen: raten", steps: [s1, s2, s3] };
  }
  const variantA = coin(rng);
  let rs: number[], f: Poly, c = 0;
  ({ rs, f, c } = retry(() => {
    if (variantA) {
      const v = distinctInts(rng, 2, -4, 4, [0]);
      const cc = pick(rng, [1, 4, 9, 2, 5]);
      const p = mul(fromRoots(v), [cc, 0, 1]);
      return v.some((x) => x > 0) && p.every((k) => Math.abs(k) <= 60) ? { rs: v, f: p, c: cc } : null;
    }
    const v = distinctInts(rng, 4, -5, 5, [0]);
    const p = fromRoots(v);
    return v.some((x) => x > 0) && p.every((k) => Math.abs(k) <= 60) && Math.abs(p[0]) <= 100 ? { rs: v, f: p, c: 0 } : null;
  }));
  const pos = rs.filter((x) => x > 0);
  const r1 = Math.min(...pos);
  const q1 = divideLinear(f, r1).quotient;
  const rest1 = rs.filter((x) => x !== r1);
  const r2 = Math.min(...rest1);
  const q2 = divideLinear(q1, r2).quotient;
  const s1 = { ...step("Finde die kleinste positive ganzzahlige Nullstelle.", [fnMath(name, f), text("Die kleinste positive ganzzahlige Nullstelle ist x₁ = ", nn(r1, []), ".")],
    `Probiere die positiven Teiler des Absolutglieds ${fmt(f[0])} der Reihe nach.`, `x₁ = ${fmt(r1)}`,
    [wl("Kandidaten", `Positive Teiler von ${Math.abs(f[0])}: ${divisorsOf(f[0]).join(", ")}.`), wl("Einsetzen", "Setze die Kandidaten der Reihe nach ein.", undefined, divisorsOf(f[0]).filter((d) => d <= r1).map((d) => `${name}(${d}) = ${fmt(at(f, d))}`))]),
    hintRetry: `Beginne beim kleinsten positiven Teiler des Absolutglieds ${fmt(f[0])} und rechne seinen Funktionswert aus. Ist er nicht 0, gehst du zum nächsten Teiler.` };
  const s2 = { ...step(`Dividiere durch (${polyText([-r1, 1])}).`, [fnMath(name, f), { t: "text", parts: [`${name}(x) : (${polyText([-r1, 1])}) = `, tf(pin(q1), { form: "combined", mistakes: quotientMistakes(f, r1) })] }],
      `Teile ${polyText(f)} durch (x − x₁). Welches Quotientenglied entsteht zuerst?`, `Quotient ${polyText(q1)}`, divWorked(name, f, r1)),
      hintRetry: `Teile das höchste Glied durch x und ziehe dann das Produkt mit (${polyText([-r1, 1])}) ab. Jedes Vorzeichen wechselt.` };
  const probe = [...divisorsOf(q1[0]), ...divisorsOf(q1[0]).map((d) => -d)]
    .map((d) => ({ d, v: at(q1, d) }))
    .find(({ v }) => Math.abs(v) > 1e-9 && Math.abs(v - r2) > 1e-9);
  const s3 = { ...step("Finde die kleinste ganzzahlige Nullstelle des Quotienten.", [fnMath("q", q1), text("Die kleinste ganzzahlige Nullstelle des Quotienten ist x₂ = ", nn(r2, []), ".")],
    `Ganzzahlige Nullstellen teilen das Absolutglied, sobald der Leitkoeffizient 1 ist. Probiere die Teiler von ${fmt(q1[0])}, positive und negative, der Reihe nach.`, `x₂ = ${fmt(r2)}`,
    [wl("Kandidaten", `Teiler von ${Math.abs(q1[0])}: ${divisorsOf(q1[0]).join(", ")}, dazu die Gegenzahlen.`), wl("Einsetzen", `q(${fmt(r2)}) = ${fmt(at(q1, r2))}: Nullstelle.`)]),
    hintRetry: probe
      ? `Setze ${fmt(probe.d)} ein: q(${fmt(probe.d)}) = ${fmt(probe.v)}. Der Wert ist nicht 0, also probierst du den nächsten Teiler.`
      : `Probiere die Teiler des Absolutglieds der Reihe nach weiter, bis der Funktionswert 0 ergibt.` };
  const s4 = { ...step(`Dividiere den Quotienten durch (${polyText([-r2, 1])}).`, [fnMath("q", q1), { t: "text", parts: [`q(x) : (${polyText([-r2, 1])}) = `, tf(pin(q2), { form: "combined", mistakes: quotientMistakes(q1, r2) })] }],
    `Teile ${polyText(q1)} durch (x − x₂). Welches Quotientenglied entsteht zuerst?`, `Quotient ${polyText(q2)}`, divWorked("q", q1, r2)),
    hintRetry: `Teile das höchste Glied durch x und ziehe dann das Produkt mit (${polyText([-r2, 1])}) ab. Jedes Vorzeichen wechselt.` };
  const s5 = { ...step("Bestimme alle Nullstellen.", [fnMath(name, f), text(`${name}(x) = (${polyText([-r1, 1])})(${polyText([-r2, 1])})(${polyText(q2)})`), lmFor(rs)],
    `Setze den letzten Faktor ${polyText(q2)} gleich 0. Wie viele Lösungen hat er?`, `L = {${[...rs].sort((p, r) => p - r).map(fmt).join("; ")}}`,
    [wl("Letzter Faktor", `${polyText(q2)} = 0`, undefined, variantA ? [`x² = ${fmt(-c)}: keine Lösung`] : solveLines(q2, rs.filter((r) => r !== r1 && r !== r2))), wl("Alle Nullstellen", `L = {${[...rs].sort((p, r) => p - r).map(fmt).join("; ")}}`)]),
    hintRetry: variantA ? `Betrachte den letzten Faktor ${polyText(q2)} = 0: Kann x² einen negativen Wert annehmen?` : `Der letzte Faktor ${polyText(q2)} ist quadratisch. Seine zwei Nullstellen bekommst du mit der p-q-Formel oder durch Faktorisieren.` };
  return { context: "polydiv-nullstellen: " + (variantA ? "eine-rest" : "vier"), steps: [s1, s2, s3, s4, s5] };
}));

// nullst-schnittpunkte ------------------------------------------------------------------------
// Gleichungs-Feld mit Potenz-Taste (EquationGap.powers).

const schnittpunkte = blk("nullst-schnittpunkte", (level, rng) => {
  const [nf, ng] = sample(rng, FN, 2);
  let f: Poly, g: Poly, xs: number[];
  if (level === 1) {
    const [r, s] = retry(() => { const a = nz(rng, -4, 4), b = nz(rng, -4, 4); return a !== b ? [a, b] : null; });
    f = pick(rng, [[0, 0, 1], [0, 0, 1], [-1, 0, 1], [1, 0, 1], [2, 0, 1]]);
    g = sub(f, fromRoots([r, s]));
    xs = [r, s];
  } else if (level === 2) {
    const { r, s, a } = retry(() => { const r = nz(rng, -4, 4), s = nz(rng, -4, 4), a = pick(rng, [1, 1, -1, 2]); return r !== s && Math.abs(a * r * r * r) <= 100 && Math.abs(a * s * s * s) <= 100 ? { r, s, a } : null; });
    f = scale([0, 0, 0, 1], a);
    g = sub(f, scale(fromRoots([0, r, s]), a));
    xs = [0, r, s];
  } else {
    const [z1, z2] = sample(rng, [1, 4, 9], 2);
    const m = pick(rng, [0, 1, 2]);
    const ws = [-Math.sqrt(z1), Math.sqrt(z1), -Math.sqrt(z2), Math.sqrt(z2)];
    f = [0, 0, -m, 0, 1];
    g = sub(f, fromRoots(ws));
    xs = ws;
  }
  const d = sub(f, g);
  const pts = xs.map((x) => [x, r6(at(g, x))] as [number, number]);
  const gap = eq(`${pin(d)}=0`, level === 1 ? { form: "normal" } : {});
  const s1 = { ...step("Setze die Funktionsterme gleich und bringe alles auf eine Seite.", [{ t: "math", tex: `${nf}(x) = ${polyTex(f, { frac: false })}\\qquad ${ng}(x) = ${polyTex(g, { frac: false })}` }, text("Gleichung: ", { ...gap, powers: true })],
    `Bei Schnittpunkten gilt ${nf}(x) = ${ng}(x). Welche Gleichung entsteht, wenn rechts 0 steht?`, `${polyText(d)} = 0`,
    [wl("Gleichsetzen", `${nf}(x) = ${ng}(x)`), wl("Auf null umformen", `${polyText(d)} = 0`)]),
    hintRetry: `Bilde ${nf}(x) − ${ng}(x). Ziehe jedes Glied von ${ng} von ${nf} ab und beachte die Vorzeichen.` };
  const s2 = { ...step("Löse die Gleichung.", [{ t: "math", tex: `${polyTex(d)} = 0` }, lm(xs, { fields: 4 })],
    level === 1 ? `In ${polyText(d)} = 0 stehen die Werte für p und q. Welche Vorzeichen setzt du in die p-q-Formel?` : level === 2 ? `In ${polyText(d)} = 0 fehlt das Glied ohne x. Was klammert du zuerst aus?` : `In ${polyText(d)} = 0 kommen nur x⁴ und x² vor. Was setzt du für x² ein?`, `L = {${[...xs].sort((p, q) => p - q).map(fmt).join("; ")}}`,
    [wl("Gleichung lösen", `${polyText(d)} = 0`, undefined, level === 3 ? [`z = x²: ${polyText([d[0], d[2], d[4]]).replace(/x/g, "z")} = 0`, `x² = ${[...new Set(xs.map((x) => x * x))].sort((p, q) => p - q).join(" oder x² = ")}`] : solveLines(d, xs)), wl("Lösungsmenge", `L = {${[...xs].sort((p, q) => p - q).map(fmt).join("; ")}}`)]),
    hintRetry: level === 1 ? `In ${polyText(d)} = 0 ist p = ${fmt(d[1])} und q = ${fmt(d[0])}. Setze beides mit Vorzeichen in die p-q-Formel ein.` : level === 2 ? `Schreibe ${polyText(d)} = x · (${polyText(d.slice(1))}). Die Klammer setzt du gleich 0 und löst sie.` : `Mit z = x² lautet die Gleichung ${polyText([d[0], d[2], d[4]]).replace(/x/g, "z")} = 0. Löse sie zuerst in z.` };
  const gd = g.reduce((acc, cc, i) => (Math.abs(cc) > 1e-12 ? i : acc), 0);
  const s3 = { ...step("Bestimme die Schnittpunkte.", [{ t: "math", tex: `${ng}(x) = ${polyTex(g, { frac: false })}` }, lmPairs(pts, { mistakes: pts.map(([x]) => ({ value: [x, 0] as [number, number], message: `Setze x in ${nf} oder in ${ng} ein, nicht in die Differenz.`, why: "Die Differenz ist an den Schnittstellen 0, sie liefert aber nicht die Höhe der Schnittpunkte. Die y-Werte kommen aus einem der beiden Terme.", next: `Setze jede Lösung in ${nf} oder in ${ng} ein.`, row: 0, short: `y-Wert aus ${nf} oder ${ng}, nicht aus der Differenz.` })) })],
    `Setze x = ${fmt(xs[0])} in ${ng}(x) = ${polyText(g)} ein. Welchen y-Wert liefert das?`, pts.map(([x, y]) => `(${fmt(x)} | ${fmt(y)})`).join("; "),
    [wl("y-Werte", `Setze jede Lösung in einen der Terme ein.`, undefined, pts.map(([x, y]) => `${ng}(${fmt(x)}) = ${fmt(y)}`)), wl("Schnittpunkte", pts.map(([x, y]) => `(${fmt(x)} | ${fmt(y)})`).join("; "))]),
    hintRetry: xs[0] === 0 ? `Bei x = 0 fallen alle Terme mit x weg, übrig bleibt das konstante Glied von ${ng}(x). Setze die anderen Lösungen genauso ein.` : `Bei x = ${fmt(xs[0])} ergibt ${fmt(g[gd])} · (${fmt(xs[0])})${gd === 1 ? "" : sup(gd)} den Wert ${fmt(g[gd] * xs[0] ** gd)}. Addiere dann die übrigen Glieder dazu.` };
  return { context: "nullst-schnittpunkte", steps: [s1, s2, s3] };
});
k11NullstellenBlocks.push(schnittpunkte);
