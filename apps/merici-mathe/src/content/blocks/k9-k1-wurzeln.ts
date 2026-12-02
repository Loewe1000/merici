// Klasse 9 · Kapitel 1 Quadratwurzeln
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-9.md.
// Formate: Wurzel-Gruppe a·√b (Formel-Baustein, Normalform), Bruch-Gruppe, Rundungsvorgabe, Lösungsmengen-Feld, Auswahl im Text.
import type { BlockDef, Content, Level, MathContent, Rng, Step, WorkedLine } from "../types";
import { chainTex } from "@schule/luecken/src/content/math";
import { type Draft, gcd, sample } from "./util-f7-k7";
import { sortContent } from "./util-k1a";
import {
  blk, byLevel, choiceFixed, choiceMixed, cl, distinctN, fd, isSquare, mb, mt, num, pick, randInt, rd, sel, shuffle,
  splitRoot, stepW, text, tn, WF,
} from "./util-k9-k1";
import { texFixBlocks } from "./util-texfix";
import { keyless } from "@schule/luecken/src/content/helpers";
import { fall } from "@schule/luecken/src/content/sketchkit";

/**
 * Zahlenstrahl zum Einschachteln (F094): In der Aufgabe nur der leere Strahl mit den ganzen Zahlen (keine Marke für die
 * Wurzel – sie würde das Intervall verraten); im Lösungsweg das Intervall offen eingezeichnet, √a als sein Name.
 */
const rootStrahl = (as: number[]): Content => {
  const lo = Math.max(0, Math.min(...as.map((a) => Math.floor(Math.sqrt(a)))) - 1), hi = Math.max(...as.map((a) => Math.floor(Math.sqrt(a)))) + 2;
  return keyless({ t: "numberline", line: { start: lo, end: hi, step: 1, labelEvery: 1 } });
};
const r1 = (v: number) => Math.round(v * 10) / 10;
/** Intervall (offen) mit √a als Name, ohne Punkt für die Wurzel; die Grenzen sind beschriftet und liegen nicht am Rand */
const rootInterval = (x: number, from: number, to: number, unit: number): Content => ({
  t: "numberline",
  line: unit === 1 ? { start: Math.max(0, from - 2), end: to + 2, step: 1, labelEvery: 1 } : { start: Math.max(0, r1(from - 0.3)), end: r1(to + 0.3), step: 0.1, labelEvery: 0.1 },
  ranges: [{ from, to, openFrom: true, openTo: true, label: `√${fd(x)}` }],
});

/** Wurzel als TeX */
const sq = (x: number | string) => `\\sqrt{${typeof x === "number" ? tn(x) : x}}`;
/** Wurzel als $…$ für Texte */
const sqT = (x: number | string) => `$${sq(x)}$`;
/** a√b als TeX (1 weggelassen) */
const aRoot = (a: number, b: number) => (b === 1 ? tn(a) : `${a === 1 ? "" : a === -1 ? "-" : tn(a)}\\sqrt{${tn(b)}}`);
const fracT = (p: number, q: number) => `\\frac{${tn(p)}}{${tn(q)}}`;
const DEF = ["definiert", "nicht definiert"];
/** Zeile des Lösungswegs: Titel, Begründung, Rechnung(en) */
/** TeX-Wurzelterm → Klartext für Rechenzeilen */
const plainT = (t: string) => t.replace(/\{,\}/g, ",").replace(/\\sqrt\{([^{}]*)\}/g, (_m, x: string) => `√(${x})`).replace(/\\cdot/g, "·").replace(/\^2/g, "²").replace(/\^3/g, "³").replace(/ - /g, " − ").replace(/-(?=[\d(])/g, "−");
const nk = (d: number) => `${d} Nachkommastelle${d === 1 ? "" : "n"}`;
const wl = (title: string, text: string, ...calc: string[]): WorkedLine => ({ title, text, ...(calc.length ? { calc } : {}) });
/** gerundet mit fester Stellenzahl, deutsch (9,80) */
const fr = (x: number, d: number) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace(".", ",").replace("-", "−");

// ===========================================================================
// 1.1 Quadrieren und Wurzelziehen

// wurzel-quadrieren -----------------------------------------------------------------

function quadrieren1(_l: Level, rng: Rng): Draft {
  const ns = sample(rng, Array.from({ length: 20 }, (_, i) => i + 1), 3);
  const b = mb().t("\\begin{aligned}");
  ns.forEach((n, i) => {
    b.t(`${i ? "\\\\ " : ""}${n}^2 &= `).gap(num(n * n, { mistakes: [{ value: 2 * n, message: `${n}² heißt ${n} · ${n}, nicht ${n} · 2.` }] }));
  });
  b.t("\\end{aligned}");
  const n0 = ns[0], tens = n0 - (n0 % 10), ones = n0 % 10;
  const retry = n0 < 10 || ones === 0
    ? `Nimm ${n0} mit sich selbst mal: ${n0} · ${n0}.`
    : `Schreibe ${n0} als ${tens} + ${ones} und rechne ${n0} · ${tens} + ${n0} · ${ones}. Zähle beide Ergebnisse zusammen.`;
  return {
    steps: [{ ...stepW("Berechne die Quadratzahlen.", [b.done()], `Welches Produkt steht für ${ns[0]}²?`, ns.map((n) => `${n}² = ${n} · ${n} = ${n * n}`).join("; "),
      ns.map((n) => wl(`${n}² berechnen`, `Die kleine 2 oben heißt: Die Zahl ${n} steht zweimal als Faktor da. Also nimmst du ${n} mit sich selbst mal.`, `${n}² = ${n} · ${n} = ${n * n}`))), hintRetry: retry }],
  };
}

function quadrieren2(_l: Level, rng: Rng): Draft {
  const one = pick(rng, [randInt(rng, 2, 9), randInt(rng, 11, 25)].filter((k) => k % 10 !== 0)) / 10;
  const two = pick(rng, [randInt(rng, 1, 9), randInt(rng, 11, 15)]) / 100;
  const negK = randInt(rng, 3, 15);
  const neg = pick(rng, [-negK, -negK, -randInt(rng, 2, 9) / 10]);
  const items = shuffle(rng, [one, two, neg]);
  const b = mb().t("\\begin{aligned}");
  items.forEach((x, i) => {
    const ans = cl(x * x);
    const base = x < 0 ? `(${tn(x)})` : tn(x);
    const mistakes = [
      { value: -ans, message: "Minus mal Minus ergibt Plus – das Quadrat ist nie negativ." },
      { value: cl(ans * 10), message: "Zähle die Nachkommastellen: Beim Quadrieren verdoppelt sich ihre Anzahl." },
      { value: cl(ans / 10), message: "Zähle die Nachkommastellen: Beim Quadrieren verdoppelt sich ihre Anzahl." },
      { value: cl(2 * x), message: "Quadrieren heißt mit sich selbst malnehmen, nicht verdoppeln." },
    ].filter((mm) => (x < 0 || mm.value >= 0) && (Number.isInteger(x) ? !mm.message.startsWith("Zähle") : true));
    b.t(`${i ? "\\\\ " : ""}${base}^2 &= `).gap(num(ans, { decimal: true, signed: true, mistakes }));
  });
  b.t("\\end{aligned}");
  const decItem = items.find((x) => !Number.isInteger(x))!;
  const decAbs = Math.abs(decItem), decCount = (String(decAbs).split(".")[1] ?? "").length, decInt = Math.round(decAbs * 10 ** decCount);
  return {
    steps: [{ ...stepW("Berechne die Quadrate.", [b.done()], `Wie viele Nachkommastellen hat ${fd(Math.abs(items.find((x) => !Number.isInteger(x)) ?? items[0]))}? Das Quadrat bekommt doppelt so viele.`,
      items.map((x) => `${x < 0 ? `(${fd(x)})` : fd(x)}² = ${fd(x * x)}`).join("; "),
      items.flatMap((x) => {
        const base = x < 0 ? `(${fd(x)})` : fd(x);
        const ax = Math.abs(x);
        if (Number.isInteger(x)) {
          return [wl(`${base}² berechnen`, `Quadrieren heißt: ${base} mit sich selbst malnehmen. Minus mal Minus ergibt Plus, ein Quadrat ist also nie negativ.`, `${base}² = ${base} · ${base} = ${fd(x * x)}`)];
        }
        const dec = (String(ax).split(".")[1] ?? "").length;
        const noComma = Math.round(ax * 10 ** dec);
        return [
          wl(`${base}² ohne Komma`, `Rechne zuerst ohne Komma: ${fd(noComma)} · ${fd(noComma)}.`, `${fd(noComma)} · ${fd(noComma)} = ${fd(noComma * noComma)}`),
          wl("Komma setzen", `${fd(ax)} hat ${nk(dec)}, beim Quadrieren verdoppelt sich das auf ${2 * dec}. Das Ergebnis bekommt also ${nk(2 * dec)}${x < 0 ? " und ist positiv, weil Minus mal Minus Plus ergibt" : ""}.`, `${base}² = ${fd(x * x)}`),
        ];
      })), hintRetry: `Rechne ohne Komma: ${decInt} · ${decInt} = ${decInt * decInt}. Setze das Komma so, dass das Ergebnis ${2 * decCount} Nachkommastellen hat.` }],
  };
}

function quadrieren3(_l: Level, rng: Rng): Draft {
  // Bruch
  const [p, q] = (() => { for (;;) { const qq = randInt(rng, 2, 9), pp = randInt(rng, 1, 12); if (pp !== qq && gcd(pp, qq) === 1) return [pp, qq]; } })();
  const fneg = rng() < 0.4;
  const a = randInt(rng, 2, 12);
  const k = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const dec = pick(rng, [k / 100, k / 100, (10 + k) / 100, k / 1000]);
  const fr = mb().t(`\\left(${fneg ? "-" : ""}\\frac{${p}}{${q}}\\right)^2 = `).frac(p * p, q * q).done();
  const lines = mb().t("\\begin{aligned}")
    .t(`-${a}^2 &= `).gap(num(-a * a, { signed: true, decimal: true, mistakes: [{ value: a * a, message: `Ohne Klammer wird nur ${a} quadriert, das Minus bleibt davor: −(${a} · ${a}).` }] }))
    .t(` \\\\ (-${a})^2 &= `).gap(num(a * a, { mistakes: [{ value: -a * a, message: `Die Klammer gehört zur Basis: (−${a}) · (−${a}), und Minus mal Minus ergibt Plus.` }] }))
    .t(` \\\\ ${tn(dec)}^2 &= `).gap(num(dec * dec, { mistakes: [{ value: dec * dec * 10, message: "Zähle die Nachkommastellen: Beim Quadrieren verdoppelt sich ihre Anzahl." }, { value: dec * dec * 100, message: "Zähle die Nachkommastellen: Beim Quadrieren verdoppelt sich ihre Anzahl." }] }))
    .t("\\end{aligned}").done();
  const uk = randInt(rng, 2, 9);
  const decAbs = Math.abs(dec), decCount = (String(decAbs).split(".")[1] ?? "").length, decInt = Math.round(decAbs * 10 ** decCount);
  const tbl: Content = {
    t: "table", head: [["Aussage"], ["stimmt?"]],
    rows: [
      [[`$(-${uk})^2 = -${uk * uk}$`], [sel(WF, 1, { 0: `Die Klammer gehört zur Basis: (−${uk}) · (−${uk}) = ${uk * uk}.` })]],
      [[`$-${uk}^2 = -${uk * uk}$`], [sel(WF, 0, { 1: `Ohne Klammer wird nur ${uk} quadriert, das Minus bleibt.` })]],
    ],
  };
  return {
    steps: [
      { ...stepW("Berechne. Achte genau auf Klammern und Kommastellen.", [fr, lines],
        `Beim Bruch ${fneg ? "−" : ""}${p}/${q} quadrierst du Zähler und Nenner getrennt.${fneg ? " Was macht das Minus vor dem Bruch?" : " Welche Hochzahl bekommt jeder Teil?"}`,
        `(${fneg ? "−" : ""}${p}/${q})² = ${p * p}/${q * q}; −${a}² = −${a * a}; (−${a})² = ${a * a}; ${fd(dec)}² = ${fd(dec * dec)}`,
        [
          wl("Bruch quadrieren", `Beim Quadrieren eines Bruchs wird Zähler und Nenner einzeln quadriert.${fneg ? " Minus mal Minus ergibt Plus." : ""}`, `(${fneg ? "−" : ""}${p}/${q})² = ${p}² / ${q}² = ${p * p}/${q * q}`),
          wl(`−${a}² (ohne Klammer)`, `Ohne Klammer wird nur ${a} quadriert, das Minus bleibt davor stehen.`, `−${a}² = −(${a} · ${a}) = −${a * a}`),
          wl(`(−${a})² (mit Klammer)`, `Die Klammer gehört zur Basis: (−${a}) wird mit sich selbst malgenommen. Minus mal Minus ergibt Plus.`, `(−${a})² = (−${a}) · (−${a}) = ${a * a}`),
          wl(`${fd(dec)}² mit Komma`, `Zähle die Nachkommastellen: ${fd(dec)} hat ${nk((String(dec).split(".")[1] ?? "").length)}, das Quadrat hat doppelt so viele. Rechne ohne Komma und setze das Komma danach.`, `${fd(dec)}² = ${fd(dec * dec)}`),
        ]), hintRetry: `Rechne ohne Komma: ${decInt} · ${decInt} = ${decInt * decInt}. Setze das Komma so, dass das Ergebnis doppelt so viele Nachkommastellen hat.` },
      { ...stepW("Stimmt die Aussage?", [tbl], `Rechne (−${uk})² und −${uk}² getrennt aus. Vergleiche beide Ergebnisse mit den Aussagen.`,
        `(−${uk})² = ${uk * uk}, denn Minus mal Minus ergibt Plus; −${uk}² = −${uk * uk}, denn ohne Klammer wird nur ${uk} quadriert.`,
        [
          wl("Erste Aussage prüfen", `Die Klammer gehört zur Basis: (−${uk}) wird mit sich selbst malgenommen, und Minus mal Minus ergibt Plus. Die Aussage behauptet −${uk * uk}, das stimmt also nicht.`, `(−${uk})² = (−${uk}) · (−${uk}) = ${uk * uk}`, `${uk * uk} ≠ −${uk * uk} → falsch`),
          wl("Zweite Aussage prüfen", `Ohne Klammer wird nur ${uk} quadriert, das Minus bleibt davor stehen. Die Aussage stimmt also.`, `−${uk}² = −(${uk} · ${uk}) = −${uk * uk} → wahr`),
        ]), hintRetry: `Rechne −${uk} · ${uk} = −${uk * uk}. Ohne Klammer gehört das Minus nicht zur Basis.` },
    ],
  };
}

// wurzel-kopf -------------------------------------------------------------------------

function kopf1(_l: Level, rng: Rng): Draft {
  const ns = [randInt(rng, 1, 9), ...sample(rng, [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], 2)];
  const items = shuffle(rng, ns);
  const b = mb().t("\\begin{aligned}");
  items.forEach((n, i) => {
    b.t(`${i ? "\\\\ " : ""}${sq(n * n)} &= `).gap(num(n, { mistakes: n % 2 === 0 ? [{ value: n * n / 2, message: "Die Wurzel ist nicht die Hälfte: Welche Zahl mal sich selbst ergibt die Zahl unter der Wurzel?" }] : [] }));
  });
  b.t("\\end{aligned}");
  return { steps: [stepW("Zieh die Wurzeln im Kopf.", [b.done()], `Zerlege ${items[0] * items[0]} in zwei gleiche Faktoren. Die gesuchte Wurzel ist einer davon.`, items.map((n) => `√${n * n} = ${n}, weil ${n}² = ${n * n}`).join("; "),
    items.map((n) => wl(`√${n * n} ziehen`, `Gesucht ist die Zahl, die mit sich selbst malgenommen ${n * n} ergibt. Das ist ${n}, denn ${n} · ${n} = ${n * n}.`, `${n}² = ${n * n}`, `√${n * n} = ${n}`)))] };
}

function kopf2(_l: Level, rng: Rng): Draft {
  const make = (kind: number) => {
    const n = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15]);
    return kind === 0 ? n / 10 : kind === 1 ? n / 100 : n * 10;
  };
  const roots = distinctN(3, () => make(randInt(rng, 0, 2)));
  if (!roots.some((r) => r < 1)) roots[0] = make(0);
  const b = mb().t("\\begin{aligned}");
  roots.forEach((r, i) => {
    const R = cl(r * r);
    b.t(`${i ? "\\\\ " : ""}${sq(R)} &= `).gap(num(r, { decimal: true, mistakes: [
      { value: r * 10, message: `Prüfe durch Quadrieren: ${fd(r * 10)}² = ${fd(r * r * 100)}.` },
      { value: r / 10, message: `Prüfe durch Quadrieren: ${fd(r / 10)}² = ${fd(r * r / 100)}.` },
    ] }));
  });
  b.t("\\end{aligned}");
  const rItem = roots.find((r) => !Number.isInteger(r)) ?? roots[0];
  const rDec = (String(rItem).split(".")[1] ?? "").length;
  return { steps: [{ ...stepW("Zieh die Wurzeln im Kopf.", [b.done()], `Wie viele Nachkommastellen hat ${fd(cl((roots.find((r) => !Number.isInteger(r)) ?? roots[0]) ** 2))}? Wie viele bleiben für die Wurzel?`, roots.map((r) => `√${fd(r * r)} = ${fd(r)}, weil ${fd(r)}² = ${fd(r * r)}`).join("; "),
    roots.flatMap((r) => {
      const R = cl(r * r), dec = (String(r).split(".")[1] ?? "").length;
      if (dec === 0) {
        const m = r / 10;
        return [wl(`√${fd(R)} ziehen`, `${fd(R)} ist ${fd(m * m)} mal 100. Die Wurzel aus ${fd(m * m)} ist ${fd(m)}; weil 100 = 10², wird die Wurzel zehnmal so groß.`, `√${fd(m * m)} = ${fd(m)}`, `√${fd(R)} = ${fd(m)} · 10 = ${fd(r)}`)];
      }
      const nc = Math.round(r * 10 ** dec);
      return [wl(`√${fd(R)} ziehen`, `Das Quadrat hat doppelt so viele Nachkommastellen wie die Wurzel (${2 * dec} statt ${dec}). Ohne Komma ist es ${fd(Math.round(R * 10 ** (2 * dec)))} = ${nc}², also hat die Wurzel die Ziffern ${nc} mit ${nk(dec)}.`, `${nc}² = ${fd(nc * nc)}`, `√${fd(R)} = ${fd(r)}`)];
    })), hintRetry: `Die Zahl unter der Wurzel hat ${2 * rDec} Nachkommastellen, die Wurzel halb so viele: ${2 * rDec} : 2 = ${rDec}. Setze das Komma entsprechend.` }] };
}

function kopf3(_l: Level, rng: Rng): Draft {
  const [p, q] = (() => { for (;;) { const qq = randInt(rng, 3, 15), pp = randInt(rng, 1, qq - 1); if (gcd(pp, qq) === 1) return [pp, qq]; } })();
  const [a, c] = (() => { for (;;) { const cc = randInt(rng, 2, 7), aa = randInt(rng, cc + 1, 3 * cc); if (gcd(aa, cc) === 1) return [aa, cc]; } })();
  const whole = Math.floor((a * a) / (c * c)), rest = a * a - whole * c * c;
  const f1 = mb().t(`\\sqrt{\\frac{${p * p}}{${q * q}}} = `).frac(p, q).done();
  const f2 = mb().t(`\\sqrt{${whole}\\tfrac{${rest}}{${c * c}}} = `).frac(a, c).done();
  // Aussagen zu Dezimalzahlen: √r = w (wahr oder falsch)
  const stmt = (kind: number) => {
    const k = randInt(rng, 2, 9);
    if (kind === 0) return { r: k * k / 100, w: k / 10, ok: true };
    if (kind === 1) return { r: k * k / 10000, w: k / 100, ok: true };
    if (kind === 2) return { r: k * k / 10, w: k / 10, ok: false };
    return { r: k * k / 1000, w: k / 100, ok: false };
  };
  const u0 = rng();
  const kinds = u0 < 0.06 ? [0, 1, randInt(rng, 0, 1)] : u0 < 0.12 ? [2, 3, randInt(rng, 2, 3)] : [randInt(rng, 0, 1), randInt(rng, 2, 3), randInt(rng, 0, 3)];
  const pool = shuffle(rng, distinctN(3, () => stmt(kinds[0]), (x) => x.r).slice(0, 1)
    .concat(distinctN(1, () => stmt(kinds[1]), (x) => x.r))
    .concat(distinctN(1, () => stmt(kinds[2]), (x) => x.r)));
  if (new Set(pool.map((x) => x.r)).size < 3) pool[2] = { r: 0.0004, w: 0.02, ok: true };
  const w0 = pool[0].w;
  const w0Dec = (String(w0).split(".")[1] ?? "").length;
  const w0Int = Math.round(w0 * 10 ** w0Dec);
  const rows: Content = {
    t: "table", head: [["Aussage"], ["stimmt?"]],
    rows: pool.map(({ r, w, ok }) => [[`$${sq(cl(r))} = ${tn(cl(w))}$`], [sel(WF, ok ? 0 : 1, ok ? { 1: `Rechne nach: ${fd(w)}² = ${fd(w * w)}.` } : { 0: `Rechne nach: ${fd(w)}² = ${fd(w * w)} – nicht ${fd(r)}.` })]]),
  };
  return {
    steps: [
      { ...stepW("Zieh die Wurzeln. Schreibe das Ergebnis als Bruch.", [f1, f2], `Bei ${p * p}/${q * q} ziehst du die Wurzel aus Zähler und Nenner getrennt. Wie wird aus ${whole} ${rest}/${c * c} ein einziger Bruch?`,
        `√(${p * p}/${q * q}) = ${p}/${q}; ${whole} ${rest}/${c * c} = ${a * a}/${c * c}, also √(${a * a}/${c * c}) = ${a}/${c}`,
        [
          wl("Wurzel aus dem Bruch", `Bei einem Bruch ziehst du die Wurzel aus Zähler und Nenner einzeln. ${p * p} = ${p}² und ${q * q} = ${q}².`, `√(${p * p}/${q * q}) = √${p * p} / √${q * q} = ${p}/${q}`),
          wl("Gemischte Zahl als Bruch", `Eine gemischte Zahl schreibst du zuerst als Bruch: ${whole} ganze sind ${whole * c * c}/${c * c}, dazu kommen ${rest}/${c * c}.`, `${whole} ${rest}/${c * c} = ${whole * c * c}/${c * c} + ${rest}/${c * c} = ${a * a}/${c * c}`),
          wl("Wurzel ziehen", `Jetzt Zähler und Nenner einzeln: ${a * a} = ${a}² und ${c * c} = ${c}².`, `√(${a * a}/${c * c}) = ${a}/${c}`),
        ]), hintRetry: `Schreibe ${whole} ${rest}/${c * c} als Bruch: ${whole} · ${c * c} = ${whole * c * c}, dazu ${rest} ergibt ${a * a}/${c * c}. Ziehe dann Zähler und Nenner einzeln.` },
      { ...stepW("Stimmen die Aussagen?", [rows], `Rechne ${fd(pool[0].w)} · ${fd(pool[0].w)} und vergleiche mit ${fd(pool[0].r)}. Wie viele Nachkommastellen hat das Produkt?`,
        pool.map(({ r, w, ok }) => `${fd(w)}² = ${fd(w * w)}, also ist √${fd(r)} = ${fd(w)} ${ok ? "wahr" : "falsch"}`).join("; "),
        pool.map(({ r, w, ok }) => wl(`√${fd(r)} = ${fd(w)}?`, `Probe durch Quadrieren: ${fd(w)} hat ${nk((String(w).split(".")[1] ?? "").length)}, sein Quadrat doppelt so viele. ${ok ? `Es kommt ${fd(r)} heraus, die Aussage stimmt.` : `Es kommt ${fd(w * w)} heraus, nicht ${fd(r)}. Die Aussage stimmt nicht.`}`, `${fd(w)}² = ${fd(w * w)}`, `${fd(w * w)} ${ok ? "=" : "≠"} ${fd(r)} → ${ok ? "wahr" : "falsch"}`))), hintRetry: `Rechne ${fd(w0)} · ${fd(w0)} ohne Komma: ${w0Int} · ${w0Int} = ${w0Int * w0Int}, dann ${nk(2 * w0Dec)}. Vergleiche das Ergebnis mit der Zahl unter der Wurzel.` },
    ],
  };
}

// wurzel-zwischen ---------------------------------------------------------------------

function zwischenInt(rng: Rng, lo: number, hi: number, count: number): Draft {
  const as = distinctN(count, () => { for (;;) { const a = randInt(rng, lo, hi); if (!isSquare(a)) return a; } });
  const b = mb().t("\\begin{aligned}");
  as.forEach((a, i) => {
    const n = Math.floor(Math.sqrt(a));
    b.t(`${i ? "\\\\ " : ""}`).gap(num(n, { mistakes: [{ value: n * n, message: "Gesucht sind die natürlichen Zahlen neben der Wurzel, nicht die Quadratzahlen." }, { value: n - 1, message: `Es geht enger: Prüfe, ob ${n}² noch kleiner als ${a} ist.` }] }))
      .t(` &< ${sq(a)} < `).gap(num(n + 1, { mistakes: [{ value: (n + 1) ** 2, message: "Gesucht sind die natürlichen Zahlen neben der Wurzel, nicht die Quadratzahlen." }, { value: n + 2, message: `Es geht enger: Prüfe, ob ${n + 1}² schon größer als ${a} ist.` }] }));
  });
  b.t("\\end{aligned}");
  return {
    steps: [{ ...stepW("Zwischen welchen benachbarten natürlichen Zahlen liegt die Wurzel?", [rootStrahl(as), b.done()], `Zwischen welchen beiden Quadratzahlen liegt ${as[0]}? Zieh daraus die Wurzel für die Grenzen.`,
      as.map((a) => { const n = Math.floor(Math.sqrt(a)); return `${n}² = ${n * n} < ${a} < ${(n + 1) ** 2} = ${n + 1}², also ${n} < √${a} < ${n + 1}`; }).join("; "),
      as.flatMap((a) => {
        const n = Math.floor(Math.sqrt(a));
        return [
          wl(`Quadratzahlen um ${a}`, `Suche die Quadratzahl direkt unter ${a} und die direkt darüber. Probiere ${n}² und ${n + 1}².`, `${n}² = ${n * n} < ${a}`, `${n + 1}² = ${(n + 1) ** 2} > ${a}`),
          { ...wl(`√${a} einordnen`, `Wurzelziehen erhält die Reihenfolge: Weil ${n * n} < ${a} < ${(n + 1) ** 2} gilt, liegt √${a} zwischen √${n * n} = ${n} und √${(n + 1) ** 2} = ${n + 1}.`, `${n} < √${a} < ${n + 1}`), show: [rootInterval(a, n, n + 1, 1)] },
        ];
      })), hintRetry: `${as[0]} liegt zwischen ${Math.floor(Math.sqrt(as[0])) ** 2} und ${(Math.floor(Math.sqrt(as[0])) + 1) ** 2}. Ziehe aus beiden die Wurzel.` }],
  };
}

function zwischen3(_l: Level, rng: Rng): Draft {
  const a = (() => { for (;;) { const x = randInt(rng, 2, 99); if (!isSquare(x)) return x; } })();
  const small = pick(rng, [randInt(rng, 2, 9) / 10, randInt(rng, 11, 39) / 10, randInt(rng, 11, 99) / 100].filter((x) => !isSquare(Math.round(x * 100))));
  const items = shuffle(rng, [a, small]);
  const intItem = items.find((x) => Number.isInteger(x)) ?? items[0];
  const b = mb().t("\\begin{aligned}");
  items.forEach((x, i) => {
    const t = Math.floor(Math.sqrt(x) * 10) / 10;
    b.t(`${i ? "\\\\ " : ""}`).gap(num(t, { decimal: true, mistakes: [{ value: t - 0.1, message: `Es geht enger: Prüfe, ob ${fd(t)}² noch kleiner als ${fd(x)} ist.` }] }))
      .t(` &< ${sq(x)} < `).gap(num(t + 0.1, { decimal: true, mistakes: [{ value: t + 0.2, message: `Es geht enger: Prüfe, ob ${fd(t + 0.1)}² schon größer als ${fd(x)} ist.` }] }));
  });
  b.t("\\end{aligned}");
  return {
    steps: [{ ...stepW("Grenze die Wurzeln zwischen zwei benachbarten Zehnteln ein.", [b.done()], `Quadriere die Zehntel von klein nach groß. Halte an, sobald das Quadrat ${fd(items[0])} übersteigt.`,
      items.map((x) => { const t = Math.floor(Math.sqrt(x) * 10) / 10; return `${fr(t, 1)}² = ${fd(t * t)} < ${fd(x)} < ${fd((t + 0.1) ** 2)} = ${fr(t + 0.1, 1)}², also ${fr(t, 1)} < √${fd(x)} < ${fr(t + 0.1, 1)}`; }).join("; "),
      items.flatMap((x) => {
        const n = Math.floor(Math.sqrt(x)), t = Math.floor(Math.sqrt(x) * 10) / 10;
        return [
          wl(`√${fd(x)}: ganze Zahlen`, `Grenze zuerst zwischen ganzen Zahlen ein: Probiere ${n}² und ${n + 1}².`, `${n}² = ${n * n} < ${fd(x)} < ${(n + 1) ** 2} = ${n + 1}²`, `${n} < √${fd(x)} < ${n + 1}`),
          { ...wl(`√${fd(x)}: Zehntel`, `Quadriere jetzt Zehntel für Zehntel ab ${n}, bis das Quadrat größer als ${fd(x)} wird. Das Quadrat von ${fr(t, 1)} ist noch zu klein, das von ${fr(t + 0.1, 1)} schon zu groß.`, `${fr(t, 1)}² = ${fd(t * t)} < ${fd(x)}`, `${fr(t + 0.1, 1)}² = ${fd((t + 0.1) ** 2)} > ${fd(x)}`, `${fr(t, 1)} < √${fd(x)} < ${fr(t + 0.1, 1)}`), show: [rootInterval(x, Math.round(t * 10) / 10, Math.round((t + 0.1) * 10) / 10, 0.1)] },
        ];
      })), hintRetry: `${fd(intItem)} liegt zwischen ${Math.floor(Math.sqrt(intItem)) ** 2} und der nächsten Quadratzahl. Quadriere dann die Zehntel dazwischen.` }],
  };
}

// wurzel-ordnen -----------------------------------------------------------------------

function ordnen1(_l: Level, rng: Rng): Draft {
  const as = distinctN(4, () => randInt(rng, 2, 60));
  const s = sortContent(rng, as.map((a) => ({ text: sqT(a), key: a })), rng() < 0.6);
  const sorted = [...as].sort((x, y) => x - y);
  return { steps: [{ ...stepW("Ordne die Wurzeln der Größe nach.", [s], `Vergleiche die Zahlen unter den Wurzeln, nicht die Wurzeln selbst. Welche ist größer: ${as[0]} oder ${as[1]}?`,
    `Weil ${sorted.join(" < ")} ist und größere Radikanden größere Wurzeln ergeben, gilt ${sorted.map((a) => `√${a}`).join(" < ")}.`,
    [
      wl("Zahlen unter den Wurzeln ordnen", `Je größer die Zahl unter der Wurzel, desto größer die Wurzel. Du musst die Wurzeln nicht ausrechnen, es reicht, die Zahlen darunter zu ordnen.`, sorted.join(" < ")),
      wl("Zur Kontrolle ungefähr rechnen", "Die Näherungswerte bestätigen die Reihenfolge.", ...sorted.map((a) => `√${a} ≈ ${fr(Math.sqrt(a), 1)}`)),
      wl("Ergebnis", "Ersetze die Zahlen wieder durch ihre Wurzeln, die Reihenfolge bleibt.", sorted.map((a) => `√${a}`).join(" < ")),
    ]), hintRetry: `Vergleiche zuerst ${as[0]} und ${as[1]}: ${Math.min(as[0], as[1])} ist kleiner, also ist √${Math.min(as[0], as[1])} kleiner als √${Math.max(as[0], as[1])}. Vergleiche dann die nächsten beiden.` }] };
}

function ordnen2(_l: Level, rng: Rng): Draft {
  for (;;) {
    const rs = distinctN(2, () => { for (;;) { const a = randInt(rng, 2, 50); if (!isSquare(a)) return a; } });
    const dec = randInt(rng, 11, 69) / 10;
    const [fp, fq] = pick(rng, [[randInt(rng, 3, 15), 2], [randInt(rng, 4, 20), 3], [randInt(rng, 5, 27), 4]]);
    if (gcd(fp, fq) !== 1) continue;
    const items = [
      ...rs.map((a) => ({ text: sqT(a), key: Math.sqrt(a), show: `√${a}`, calc: `(√${a})² = ${a}` })),
      { text: fd(dec), key: dec, show: fd(dec), calc: `${fd(dec)}² = ${fd(rd(dec * dec, 2))}` },
      { text: `$${fracT(fp, fq)}$`, key: fp / fq, show: `${fp}/${fq}`, calc: `(${fp}/${fq})² = ${fp * fp}/${fq * fq} ≈ ${fr((fp * fp) / (fq * fq), 2)}` },
    ];
    const keys = items.map((i) => i.key).sort((x, y) => x - y);
    if (keys.some((k, i) => i > 0 && k - keys[i - 1] < 0.08)) continue;
    const asc = rng() < 0.6;
    const s = sortContent(rng, items.map(({ text: t, key }) => ({ text: t, key })), asc);
    const sorted = [...items].sort((x, y) => (asc ? x.key - y.key : y.key - x.key));
    return {
      steps: [{ ...stepW("Ordne die Zahlen der Größe nach.", [s], `Quadriere die Zahlen, damit du sie vergleichen kannst. Was ergibt ${fd(dec)}² und was (${fp}/${fq})²?`,
        sorted.map((i) => i.show).join(asc ? " < " : " > ") + " (Quadrate: " + sorted.map((i) => fd(rd(i.key * i.key, 2))).join("; ") + ")",
        [
          wl("Alle Zahlen quadrieren", "Die Wurzeln kannst du schlecht mit Brüchen und Dezimalzahlen vergleichen. Quadriere deshalb alle Zahlen: Bei positiven Zahlen bleibt die Reihenfolge beim Quadrieren gleich.", ...items.map((i) => i.calc)),
          wl("Quadrate ordnen", `Ordne die Quadrate ${asc ? "vom kleinsten zum größten" : "vom größten zum kleinsten"} Wert.`, sorted.map((i) => fd(rd(i.key * i.key, 2))).join(asc ? " < " : " > ")),
          wl("Ergebnis", "Setze die ursprünglichen Zahlen in dieser Reihenfolge ein.", sorted.map((i) => i.show).join(asc ? " < " : " > ")),
        ]), hintRetry: `Quadriere zuerst ${fd(dec)}: ${fd(dec)} · ${fd(dec)} = ${fd(dec * dec)}. Vergleiche das mit den Quadraten der anderen Zahlen.` }],
    };
  }
}

function ordnen3(_l: Level, rng: Rng): Draft {
  const small = rng() < 0.3;
  const a = small ? pick(rng, [0.2, 0.3, 0.5, 0.6, 0.7, 0.8, 1.5, 2, 2.5, 3]) : (() => { for (;;) { const x = randInt(rng, 5, 99); if (!isSquare(x)) return x; } })();
  const r = Math.sqrt(a);
  // Ausschnitt von drei Einheiten, zufällig verschoben (die Lage verrät die Ganzen nicht)
  const start = small ? 0 : Math.max(0, Math.floor(r) - randInt(rng, 0, 2)), end = small ? 2 : start + 3;
  const mistakes = [a, a / 2].filter((v) => v >= start && v <= end && Math.abs(v - r) > 0.25).map((v) => ({ value: v, message: v === a ? `Du hast ${fd(a)} markiert – gesucht ist die Wurzel daraus.` : "Die Wurzel ist nicht die Hälfte der Zahl." }));
  const line: Content = { t: "numberline", line: { start, end, step: 0.1, labelEvery: small ? 0.5 : 1 }, point: { gap: "point", answer: cl(r), tolerance: 0.1, ...(mistakes.length ? { mistakes } : {}) } };
  // Vergleich c1√b1 gegen c2√b2: meist „über Kreuz“ (größerer Vorfaktor, kleinerer Wert), manchmal gleich
  const cmp = distinctN(2, () => {
    const kind = rng();
    for (;;) {
      if (kind < 0.2) { const c1 = randInt(rng, 2, 5), b1 = pick(rng, [2, 3, 5, 6, 7]); return rng() < 0.5 ? [c1, b1, 1, c1 * c1 * b1] : [1, c1 * c1 * b1, c1, b1]; }
      const [b1, b2] = sample(rng, [2, 3, 5, 6, 7, 10], 2);
      const c1 = randInt(rng, 2, 7), c2 = randInt(rng, 2, 7);
      const v1 = c1 * c1 * b1, v2 = c2 * c2 * b2;
      if (v1 === v2 || c1 === c2) continue;
      const cross = (c1 > c2) !== (v1 > v2);
      if (kind < 0.75 ? cross : !cross) return [c1, b1, c2, b2];
    }
  }, (x) => x.join());
  const cmpText = cmp.map(([c1, b1, c2, b2]) => {
    const v1 = c1 * c1 * b1, v2 = c2 * c2 * b2;
    const ans = v1 < v2 ? 0 : v1 === v2 ? 1 : 2;
    const naive = c1 < c2 ? 0 : 2;
    const msgs: Record<number, string> = ans === 1 ? { 0: "Schreibe beide als eine Wurzel und vergleiche.", 2: "Schreibe beide als eine Wurzel und vergleiche." } : { 1: "Die beiden Zahlen sind verschieden – schreibe beide als eine Wurzel." };
    if (ans !== 1 && naive !== ans) msgs[naive] = "Vergleiche nicht nur die Zahlen vor der Wurzel: Schreibe beide als eine Wurzel.";
    return text(`$${aRoot(c1, b1)}$ `, sel(["<", "=", ">"], ans, msgs), ` $${aRoot(c2, b2)}$`);
  });
  const asOne = (c: number, b: number) => (c === 1 ? "" : `${c}√${b} = √(${c * c} · ${b}) = √${c * c * b}`);
  const firstPair: [number, number] = cmp[0][0] > 1 ? [cmp[0][0], cmp[0][1]] : [cmp[0][2], cmp[0][3]];
  return {
    steps: [
      { ...stepW(`Markiere ${sqT(a)} ungefähr auf der Zahlengeraden.`, [line], `Quadriere die ganzen Zahlen um ${fd(a)} und dann die Zehntel. Wo liegt ${fd(a)} dazwischen?`, `√${fd(a)} ≈ ${fr(r, 2)}`,
        (() => {
          const n = Math.floor(r), t = Math.floor(r * 10) / 10;
          const filled: Content = { t: "numberline", line: { start, end, step: 0.1, labelEvery: small ? 0.5 : 1 }, marks: [{ value: cl(r), label: `√${fd(a)}` }] };
          return [
            wl("Ganze Zahlen finden", `Suche die Quadratzahlen direkt um ${fd(a)}. Die Wurzel liegt zwischen den ganzen Zahlen ${n} und ${n + 1}.`, `${n}² = ${n * n} ≤ ${fd(a)} < ${(n + 1) ** 2} = ${n + 1}²`, `${n} ≤ √${fd(a)} < ${n + 1}`),
            wl("Auf Zehntel eingrenzen", `Quadriere Zehntel für Zehntel: ${fr(t, 1)}² ist noch kleiner als ${fd(a)}, ${fr(t + 0.1, 1)}² schon größer. Die Wurzel liegt also zwischen zwei benachbarten Strichen.`, `${fr(t, 1)}² = ${fd(t * t)} < ${fd(a)}`, `${fr(t + 0.1, 1)}² = ${fd((t + 0.1) ** 2)} > ${fd(a)}`),
            { title: "Auf der Zahlengeraden eintragen", text: `Zeichne die Marke ungefähr bei ${fr(r, 2)}, zwischen ${fr(t, 1)} und ${fr(t + 0.1, 1)}.`, calc: [`√${fd(a)} ≈ ${fr(r, 2)}`], show: [filled] },
          ];
        })()), hintRetry: `${fd(a)} liegt zwischen ${Math.floor(r) ** 2} und ${(Math.floor(r) + 1) ** 2}. Ziehe daraus die Wurzel, dann grenze auf Zehntel ein.` },
      { ...stepW("Setze <, = oder > ein.", cmpText, `Schreibe ${cmp[0][0] === 1 ? `√${cmp[0][1]}` : `${cmp[0][0]}√${cmp[0][1]}`} und ${cmp[0][2] === 1 ? `√${cmp[0][3]}` : `${cmp[0][2]}√${cmp[0][3]}`} als je eine Wurzel. Vergleiche dann die Zahlen darunter.`,
        cmp.map(([c1, b1, c2, b2]) => { const v1 = c1 * c1 * b1, v2 = c2 * c2 * b2, r = v1 < v2 ? "<" : v1 === v2 ? "=" : ">"; return `${[asOne(c1, b1), asOne(c2, b2)].filter(Boolean).join(", ")}; ${r === "=" ? "" : `√${v1} ${r} √${v2}, `}also ${aRoot(c1, b1).replace("\\sqrt{", "√").replace("}", "")} ${r} ${aRoot(c2, b2).replace("\\sqrt{", "√").replace("}", "")}`; }).join("; "),
        cmp.flatMap(([c1, b1, c2, b2]) => {
          const v1 = c1 * c1 * b1, v2 = c2 * c2 * b2, r = v1 < v2 ? "<" : v1 === v2 ? "=" : ">";
          const nm = (c: number, b: number) => (c === 1 ? `√${b}` : `${c}√${b}`);
          return [
            wl(`${nm(c1, b1)} und ${nm(c2, b2)} als eine Wurzel`, "Zahlen vor der Wurzel kannst du nicht einfach vergleichen. Schreibe sie als Wurzel: c = √(c²), dann kommt c² unter die Wurzel.", ...[c1 === 1 ? "" : `${nm(c1, b1)} = √(${c1}² · ${b1}) = √${v1}`, c2 === 1 ? "" : `${nm(c2, b2)} = √(${c2}² · ${b2}) = √${v2}`].filter(Boolean)),
            wl("Vergleichen", `Die größere Zahl unter der Wurzel gehört zur größeren Wurzel.${r === "=" ? " Hier sind beide Zahlen gleich." : ""}`, `${v1} ${r} ${v2}`, `${nm(c1, b1)} ${r} ${nm(c2, b2)}`),
          ];
        })), hintRetry: `Rechne ${firstPair[0]} · ${firstPair[0]} = ${firstPair[0] ** 2}. Schreibe dann ${firstPair[0]}√${firstPair[1]} als √(${firstPair[0] ** 2} · ${firstPair[1]}).` },
    ],
  };
}

// wurzel-definiert --------------------------------------------------------------------

function definiertTable(rows: { tex: string; ok: boolean; why: string }[]): Content {
  return {
    t: "table", head: [["Term"], ["Wurzel"]],
    rows: rows.map((r) => [[`$${r.tex}$`], [sel(DEF, r.ok ? 0 : 1, r.ok ? { 1: r.why } : { 0: r.why })]]),
  };
}

function definiert1(_l: Level, rng: Rng): Draft {
  const pool = distinctN(4, () => {
    const k = pick(rng, [4, 9, 16, 25, 2, 3, 5, 7, 10, 36, 49]);
    const kind = randInt(rng, 0, 4);
    if (kind <= 1) return { tex: sq(-k), ok: false, why: `Keine Zahl ergibt quadriert ${fd(-k)} – Quadrate sind nie negativ.`, v: -k };
    if (kind === 2) return { tex: sq(0), ok: true, why: "0 · 0 = 0 – die Wurzel aus 0 ist 0.", v: 0 };
    if (kind === 3) return { tex: sq(-k / 10), ok: false, why: "Unter der Wurzel steht eine negative Zahl.", v: -k / 10 };
    return { tex: sq(k), ok: true, why: "Unter der Wurzel steht eine positive Zahl.", v: k };
  }, (r) => r.tex);
  if (pool.every((r) => r.ok) || pool.every((r) => !r.ok)) {
    const v = pool[0].ok ? -randInt(rng, 11, 20) : randInt(rng, 11, 20);
    pool[3] = { tex: sq(v), ok: v > 0, why: v < 0 ? "Unter der Wurzel steht eine negative Zahl." : "Unter der Wurzel steht eine positive Zahl.", v };
  }
  const first = pool[0];
  const firstRetry = first.v < 0
    ? `Prüfe zuerst ${plainT(first.tex)}: Unter der Wurzel steht ${fd(first.v)}. Keine Zahl ergibt quadriert ${fd(first.v)}.`
    : first.v === 0
      ? `Prüfe zuerst ${plainT(first.tex)}: Unter der Wurzel steht 0. Rechne 0 · 0 = 0.`
      : `Prüfe zuerst ${plainT(first.tex)}: Unter der Wurzel steht ${fd(first.v)}, eine positive Zahl. Quadrate sind nie negativ.`;
  return { steps: [{ ...stepW("Ist die Wurzel definiert?", [definiertTable(pool)], `Nimm den ersten Term ${plainT(pool[0].tex)}: Steht unter der Wurzel eine negative Zahl?`, pool.map((r) => `$${r.tex}$: ${r.ok ? "definiert" : "nicht definiert"} – ${r.why}`).join(" "),
    pool.map((r, i) => wl(`Term ${i + 1} prüfen`, `Eine Quadratwurzel gibt es nur, wenn die Zahl unter der Wurzel nicht negativ ist, denn ein Quadrat ist nie negativ. ${r.why}`, `${plainT(r.tex)} ist ${r.ok ? "definiert" : "nicht definiert"}`))), hintRetry: firstRetry }] };
}

function definiert2(_l: Level, rng: Rng): Draft {
  const k = randInt(rng, 2, 9), m = randInt(rng, 2, 9);
  const opts = [
    { tex: sq(`(${-k})^2`), ok: true, why: `Erst quadrieren: (−${k})² = ${k * k} ist positiv.` },
    { tex: `-${sq(k * k)}`, ok: true, why: `Das Minus steht vor der Wurzel: −√${k * k} = −${k}.` },
    { tex: sq(`-(${-k})`), ok: true, why: `−(−${k}) = ${k} ist positiv.` },
    { tex: sq(`-${k}^2`), ok: false, why: `−${k}² = −${k * k}: Ohne Klammer wird nur ${k} quadriert, das Minus bleibt.` },
    { tex: `-${sq(-k * k)}`, ok: false, why: `Unter der Wurzel steht −${k * k}. Das Minus davor hilft nicht.` },
    { tex: sq(`(${-k})\\cdot(${-m})`), ok: true, why: `(−${k}) · (−${m}) = ${k * m} ist positiv.` },
    { tex: sq(`${k} - ${k + m}`), ok: false, why: `${k} − ${k + m} = −${m} ist negativ.` },
    { tex: sq(`${k + m} - ${k}`), ok: true, why: `${k + m} − ${k} = ${m} ist positiv.` },
    { tex: sq(`(${-k})^3`), ok: false, why: `(−${k})³ = −${k ** 3} ist negativ.` },
  ];
  let rows = sample(rng, opts, 4);
  if (rows.every((r) => r.ok)) rows = [...rows.slice(0, 3), pick(rng, opts.filter((o) => !o.ok))];
  if (rows.every((r) => !r.ok)) rows = [...rows.slice(0, 3), pick(rng, opts.filter((o) => o.ok))];
  return { steps: [stepW("Ist die Wurzel definiert? Berechne im Kopf zuerst, was unter der Wurzel steht.", [definiertTable(rows)], `Was steht unter der Wurzel bei ${plainT(rows[0].tex)}? Rechne den Term zuerst aus.`, rows.map((r) => r.why).join(" "),
    rows.map((r, i) => wl(`Term ${i + 1} prüfen`, `Rechne zuerst aus, was unter der Wurzel steht: Dort darf keine negative Zahl stehen. ${r.why}`, `${plainT(r.tex)} ist ${r.ok ? "definiert" : "nicht definiert"}`)))] };
}

function definiert3(_l: Level, rng: Rng): Draft {
  const c = randInt(rng, 1, 12);
  const kind = randInt(rng, 0, 3);
  const k = pick(rng, [2, 4, 5]), mm = (() => { for (;;) { const v = randInt(rng, 1, 20); if (v % k !== 0) return v; } })();
  const f = [
    { tex: sq(`x - ${c}`), acc: `x >= ${c}`, ex: c + randInt(rng, 1, 9), ask: "Kleinste Zahl:", best: c, cond: `x − ${c} ≥ 0, also x ≥ ${c}` },
    { tex: sq(`x + ${c}`), acc: `x >= ${-c}`, ex: -c + randInt(rng, 1, 9), ask: "Kleinste Zahl:", best: -c, cond: `x + ${c} ≥ 0, also x ≥ −${c}` },
    { tex: sq(`${c} - x`), acc: `x <= ${c}`, ex: c - randInt(rng, 1, 9), ask: "Größte Zahl:", best: c, cond: `${c} − x ≥ 0, also x ≤ ${c}` },
    { tex: sq(`${k}x - ${mm}`), acc: `${k}*x >= ${mm}`, ex: Math.ceil(mm / k) + randInt(rng, 1, 5), ask: "Kleinste Zahl:", best: cl(mm / k), cond: `${k}x − ${mm} ≥ 0, also x ≥ ${fd(mm / k)}` },
  ][kind];
  const bestGap = num(f.best, { signed: true, decimal: true, mistakes: [{ value: -f.best, message: "Achte auf das Vorzeichen: Setze deine Zahl ein – steht unter der Wurzel dann 0?" }] });
  return {
    steps: [{ ...stepW("Für welche Zahlen x ist die Wurzel definiert?", [
      mt(f.tex),
      text("Gib eine Zahl x an, für die die Wurzel definiert ist: x = ", num(f.ex, { signed: true, decimal: true, accept: f.acc })),
      text(`${f.ask} x = `, bestGap),
    ], `Welche Bedingung muss ${plainT(f.tex)} erfüllen? Der Term unter der Wurzel darf nicht negativ werden.`, f.cond, [
      wl("Bedingung aufstellen", "Die Wurzel ist nur definiert, wenn der Term unter der Wurzel nicht negativ ist, also größer oder gleich 0.", f.cond.split(", also")[0]),
      wl("Nach x auflösen", kind === 2 ? `Addiere auf beiden Seiten x. Dann steht ${c} ≥ x, also x ≤ ${c}.` : kind === 3 ? `Addiere auf beiden Seiten ${mm} und teile durch ${k}. Das Ungleichheitszeichen bleibt, weil ${k} positiv ist.` : kind === 1 ? `Subtrahiere auf beiden Seiten ${c}.` : `Addiere auf beiden Seiten ${c}.`, f.cond.split(", also ")[1]),
      wl("Zahlen angeben", `Jede Zahl, die diese Bedingung erfüllt, geht, zum Beispiel x = ${fd(f.ex)}. ${f.ask.replace(":", "")} ist die Grenze selbst: Dort steht unter der Wurzel genau 0, und √0 = 0 ist erlaubt.`, `x = ${fd(f.best)}`),
    ]), hintRetry: `Setze den Term unter der Wurzel ≥ 0: ${f.cond.split(", also")[0]}. Welche Grenze für x folgt daraus?` }],
  };
}

// wurzel-umkehr -----------------------------------------------------------------------

function umkehr1(_l: Level, rng: Rng): Draft {
  const vals = distinctN(3, () => pick(rng, [randInt(rng, 2, 30), randInt(rng, 2, 30), randInt(rng, 11, 99) / 10]));
  const b = mb().t("\\begin{aligned}");
  vals.forEach((a, i) => {
    const mistakes = [{ value: a * a, message: "Quadrieren hebt das Wurzelziehen auf – rechne nicht noch einmal hoch." }, { value: 2 * a, message: "Quadrieren heißt nicht verdoppeln." }];
    if (isSquare(a)) mistakes.push({ value: Math.sqrt(a), message: "Das ist nur die Wurzel – quadriere sie noch." });
    b.t(`${i ? "\\\\ " : ""}\\left(${sq(a)}\\right)^2 &= `).gap(num(a, { mistakes }));
  });
  b.t("\\end{aligned}");
  return { steps: [stepW("Berechne.", [b.done()], `Streiche bei $(√${fd(vals[0]).replace(",", "{,}")})^2$ Wurzelzeichen und Hochzahl. Was bleibt stehen?`, vals.map((a) => `(√${fd(a)})² = ${fd(a)}`).join("; "),
    vals.map((a) => wl(`(√${fd(a)})²`, `√${fd(a)} ist die Zahl, die quadriert ${fd(a)} ergibt. Quadrierst du sie wirklich, kommt also genau ${fd(a)} heraus. Quadrieren macht das Wurzelziehen rückgängig.`, `(√${fd(a)})² = ${fd(a)}`)))] };
}

function umkehr2(_l: Level, rng: Rng): Draft {
  const vals = distinctN(2, () => pick(rng, [randInt(rng, 2, 40), randInt(rng, 11, 99) / 10]));
  const n = pick(rng, [2, 3, 4, 10]);
  const b = mb().t("\\begin{aligned}");
  vals.forEach((a, i) => {
    b.t(`${i ? "\\\\ " : ""}${sq(`${tn(a)}^2`)} &= `).gap(num(a, { mistakes: [{ value: a * a, message: "Die Wurzel hebt das Quadrieren auf." }] }));
  });
  b.t(` \\\\ \\sqrt{${sq(n ** 4)}} &= `).gap(num(n, { mistakes: [{ value: n * n, message: "Das ist erst die innere Wurzel – zieh noch einmal die Wurzel." }] }));
  b.t("\\end{aligned}");
  return { steps: [{ ...stepW("Berechne.", [b.done()], `Was steht bei $√${n ** 4}$ unter der inneren Wurzel? Ziehe die Wurzeln von innen nach außen.`,
    [...vals.map((a) => `√(${fd(a)}²) = ${fd(a)}`), `√${n ** 4} = ${n * n}, √${n * n} = ${n}`].join("; "),
    [
      ...vals.map((a) => wl(`√(${fd(a)}²)`, `Unter der Wurzel steht ${fd(a)}². Die Wurzel sucht die positive Zahl, die quadriert ${fd(a)}² ergibt, und das ist ${fd(a)}. Wurzelziehen macht das Quadrieren rückgängig.`, `√(${fd(a)}²) = ${fd(a)}`)),
      wl("Innere Wurzel", `Bei zwei Wurzeln rechnest du von innen nach außen. Zuerst √${n ** 4}: Welche Zahl mit sich selbst malgenommen ergibt ${n ** 4}?`, `${n * n}² = ${n ** 4}`, `√${n ** 4} = ${n * n}`),
      wl("Äußere Wurzel", `Jetzt ist ${n * n} die Zahl unter der äußeren Wurzel.`, `√${n * n} = ${n}`, `√(√${n ** 4}) = ${n}`),
    ]), hintRetry: `Rechne bei $√${n ** 4}$ zuerst die innere Wurzel: ${n * n} · ${n * n} = ${n ** 4}. Ziehe dann noch einmal die Wurzel.` }] };
}

function umkehr3(_l: Level, rng: Rng): Draft {
  const a = randInt(rng, 2, 15), c = randInt(rng, 2, 15);
  const b = mb().t("\\begin{aligned}")
    .t(`${sq(`(${-a})^2`)} &= `).gap(num(a, { signed: true, mistakes: [{ value: -a, message: `Erst quadrieren: (−${a})² = ${a * a}. Die Wurzel daraus ist nie negativ.` }] }))
    .t(` \\\\ -${sq(`${c}^2`)} &= `).gap(num(-c, { signed: true, mistakes: [{ value: c, message: "Das Minus steht vor der Wurzel und bleibt stehen." }] }))
    .t("\\end{aligned}").done();
  const pool = [
    { s: "¤\\sqrt{x^2} = x¤ gilt für alle Zahlen ¤x¤.", ok: false, why: "Setze x = −3 ein: √((−3)²) = √9 = 3, nicht −3." },
    { s: "¤\\sqrt{x^2} = x¤ gilt für alle Zahlen ¤x \\ge 0¤.", ok: true, why: "Für x ≥ 0 heben sich Quadrieren und Wurzelziehen auf." },
    { s: "¤\\sqrt{x^2} = x¤ gilt nur für ¤x \\ge 0¤.", ok: true, why: "Für negative x ist √(x²) positiv, also nicht x: √((−5)²) = 5." },
    { s: "¤(\\sqrt{x})^2 = x¤ gilt für alle Zahlen ¤x \\ge 0¤.", ok: true, why: "Für x ≥ 0 ist √x definiert, und Quadrieren hebt die Wurzel auf." },
    { s: "¤(\\sqrt{x})^2 = x¤ gilt für alle Zahlen ¤x¤.", ok: false, why: "Für negative x ist √x gar nicht definiert." },
    { s: "¤\\sqrt{x^2} = -x¤ gilt für alle Zahlen ¤x \\le 0¤.", ok: true, why: "Für x = −3: √9 = 3 = −(−3). Für negative x ist −x positiv." },
    { s: "¤\\sqrt{(-x)^2} = -x¤ gilt für alle Zahlen ¤x \\ge 0¤.", ok: false, why: "Setze x = 3 ein: √((−3)²) = 3, aber −x = −3." },
  ];
  const st = sample(rng, pool, 2);
  if (st[0].ok === st[1].ok && rng() < 0.6) st[1] = pick(rng, pool.filter((p) => p.ok !== st[0].ok));
  if (st.includes(pool[1]) && st.includes(pool[2])) st[st.indexOf(pool[2])] = pick(rng, pool.filter((p) => p.ok && p !== pool[2] && !st.includes(p)));
  const tbl: Content = { t: "table", head: [["Aussage"], ["stimmt?"]], rows: st.map((p) => [[p.s], [sel(WF, p.ok ? 0 : 1, { [p.ok ? 1 : 0]: p.why })]]) };
  return {
    steps: [
      { ...stepW("Berechne.", [b], `Rechne zuerst (−${a})² aus, dann die Wurzel. Bei −√(${c}²) bleibt das Minus vor der Wurzel.`, `√((−${a})²) = √${a * a} = ${a}; −√(${c}²) = −${c}`,
        [
          wl("Erste Wurzel", `Rechne von innen nach außen. Erst quadrieren: Minus mal Minus ergibt Plus. Dann die Wurzel ziehen; sie ist nie negativ, also kommt nicht −${a} heraus.`, `(−${a})² = ${a * a}`, `√((−${a})²) = √${a * a} = ${a}`),
          wl("Zweite Wurzel", `Das Minus steht vor der Wurzel, es gehört nicht zur Zahl darunter. Ziehe also erst die Wurzel, setze dann das Minus davor.`, `√(${c}²) = ${c}`, `−√(${c}²) = −${c}`),
        ]), hintRetry: `Rechne zuerst (−${a}) · (−${a}) = ${a * a}. Ziehe daraus die Wurzel, dann setze das Minus bei −√(${c}²) davor.` },
      stepW("Stimmen die Aussagen?", [tbl], `Setze 3 und −3 in √(x²) ein. Stimmen dann beide Seiten der Aussage?`, st.map((p) => `${p.ok ? "wahr" : "falsch"}: ${p.why}`).join(" "),
        st.map((p, i) => wl(`Aussage ${i + 1} prüfen`, `Setze Zahlen ein (zum Beispiel 3 und −3) und prüfe, ob die Aussage in dem genannten Bereich immer stimmt. ${p.why} Die Aussage ist also ${p.ok ? "wahr" : "falsch"}.`))),
    ],
  };
}

// wurzel-seitenlaenge -----------------------------------------------------------------

interface SqCtx { what: string; unit: "mm" | "cm" | "dm" | "m"; lo: number; hi: number; ctx: string }
const SQ_CTX: SqCtx[] = [
  { what: "Eine quadratische Fliese", unit: "cm", lo: 10, hi: 40, ctx: "fliese" },
  { what: "Ein quadratisches Gemüsebeet", unit: "m", lo: 2, hi: 9, ctx: "beet" },
  { what: "Ein quadratisches Schachbrett", unit: "cm", lo: 30, hi: 50, ctx: "schach" },
  { what: "Ein quadratisches Foto", unit: "cm", lo: 9, hi: 30, ctx: "foto" },
  { what: "Eine quadratische Terrasse", unit: "m", lo: 3, hi: 8, ctx: "terrasse" },
  { what: "Ein quadratischer Notizzettel", unit: "cm", lo: 7, hi: 12, ctx: "zettel" },
  { what: "Eine quadratische Briefmarke", unit: "mm", lo: 20, hi: 40, ctx: "briefmarke" },
  { what: "Ein quadratisches Zelt", unit: "m", lo: 2, hi: 5, ctx: "zelt" },
  { what: "Ein quadratischer Spieltisch", unit: "dm", lo: 6, hi: 12, ctx: "tisch" },
  { what: "Ein quadratischer Kunstrasen im Garten", unit: "m", lo: 4, hi: 12, ctx: "rasen" },
];

/** Seitenlänge für Aufgaben ohne Taschenrechner: höchstens 20 oder ein glatter Zehner */
function easySide(rng: Rng, c: SqCtx): number {
  const cand: number[] = [];
  for (let v = c.lo; v <= c.hi; v++) if (v <= 20 || v % 10 === 0) cand.push(v);
  return pick(rng, cand);
}

function seite1(_l: Level, rng: Rng): Draft {
  const c = pick(rng, SQ_CTX);
  const s = easySide(rng, c);
  const A = s * s;
  return {
    context: c.ctx,
    steps: [{ ...stepW(`${c.what} hat den Flächeninhalt ${fd(A)} ${c.unit}². Wie lang ist eine Seite?`, [text("Seitenlänge: ", num(s, { unit: c.unit, mistakes: [
      { value: A / 4, message: "Du hast durch 4 geteilt – das passt zum Umfang, nicht zum Flächeninhalt." },
      { value: A / 2, message: "Die Seitenlänge ist nicht die Hälfte: A = s · s." },
    ] }))], `Für ein Quadrat gilt: Fläche = Seite · Seite. Welche Zahl ergibt mit sich selbst ${fd(A)}?`, `s = √(${fd(A)} ${c.unit}²) = ${s} ${c.unit}, weil ${s} · ${s} = ${fd(A)}`,
      [
        wl("Formel für das Quadrat", "Beim Quadrat sind beide Seiten gleich lang. Der Flächeninhalt ist Seite mal Seite.", `A = s · s = s²`, `${fd(A)} ${c.unit}² = s²`),
        wl("Wurzel ziehen", `Gesucht ist die Zahl, die mit sich selbst malgenommen ${fd(A)} ergibt. Das ist die Wurzel aus ${fd(A)}.`, `s = √(${fd(A)} ${c.unit}²) = ${s} ${c.unit}`),
        wl("Probe", "Quadriere die Seitenlänge, es muss wieder der Flächeninhalt herauskommen.", `${s} ${c.unit} · ${s} ${c.unit} = ${fd(A)} ${c.unit}²`),
      ]), hintRetry: `Rechne ${Math.max(1, s - 1)} · ${Math.max(1, s - 1)} = ${Math.max(1, s - 1) ** 2} und ${s + 1} · ${s + 1} = ${(s + 1) ** 2}. ${fd(A)} liegt dazwischen.` }],
  };
}

function seite2(_l: Level, rng: Rng): Draft {
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    // Dezimalzahl, gleiche Einheit
    const c = pick(rng, SQ_CTX.filter((x) => x.unit === "m" || x.unit === "dm"));
    const s = (() => { for (;;) { const k = randInt(rng, c.lo * 10 + 1, c.hi * 10 - 1); if (k % 10 !== 0) return k / 10; } })();
    const A = cl(s * s);
    return {
      context: c.ctx,
      steps: [{ ...stepW(`${c.what} hat den Flächeninhalt ${fd(A)} ${c.unit}². Wie lang ist eine Seite?`, [text("Seitenlänge: ", num(s, { unit: c.unit, decimal: true, mistakes: [
        { value: s * 10, message: "Prüfe durch Quadrieren – achte auf die Nachkommastellen." }, { value: s / 10, message: "Prüfe durch Quadrieren – achte auf die Nachkommastellen." }, { value: A / 4, message: "Durch 4 teilen passt zum Umfang, nicht zum Flächeninhalt." },
      ] }))], `Ziehe die Wurzel aus ${fd(A)} ${c.unit}². Zähle die Nachkommastellen: Die Seite hat halb so viele wie ${fd(A)}.`, `s = √(${fd(A)} ${c.unit}²) = ${fd(s)} ${c.unit}, weil ${fd(s)}² = ${fd(A)}`,
      [
        wl("Formel für das Quadrat", "Beim Quadrat gilt: Flächeninhalt gleich Seite mal Seite.", `A = s²`, `s² = ${fd(A)} ${c.unit}²`),
        wl("Wurzel ziehen", `Rechne zuerst ohne Komma: ${fd(A)} hat ${nk((String(A).split(".")[1] ?? "").length)}, die Seite hat halb so viele, also ${nk((String(s).split(".")[1] ?? "").length)}. Welche Zahl mit sich selbst malgenommen ergibt ${fd(Math.round(A * 10 ** (2 * (String(s).split(".")[1] ?? "").length)))}? Das ist ${fd(Math.round(s * 10 ** (String(s).split(".")[1] ?? "").length))}.`, `s = √(${fd(A)} ${c.unit}²) = ${fd(s)} ${c.unit}`),
        wl("Probe", "Quadriere die Seitenlänge.", `${fd(s)} ${c.unit} · ${fd(s)} ${c.unit} = ${fd(A)} ${c.unit}²`),
      ]), hintRetry: `Rechne ${fd(r1(s - 0.1))} · ${fd(r1(s - 0.1))} = ${fd(cl(r1(s - 0.1) ** 2))} und ${fd(r1(s + 0.1))} · ${fd(r1(s + 0.1))} = ${fd(cl(r1(s + 0.1) ** 2))}. ${fd(A)} liegt dazwischen.` }],
    };
  }
  // Einheitenwechsel: m² → cm oder dm² → cm
  const big = kind === 1 ? "m" : "dm";
  const f = kind === 1 ? 100 : 10;
  const sCm = kind === 1 ? randInt(rng, 3, 9) * 10 : randInt(rng, 7, 15);
  const A = cl((sCm / f) ** 2);
  const c = kind === 1
    ? pick(rng, [{ what: "Eine quadratische Tischdecke", ctx: "decke" }, { what: "Ein quadratisches Kissen", ctx: "kissen" }, { what: "Eine quadratische Fußmatte", ctx: "matte" }, { what: "Ein quadratisches Poster", ctx: "poster" }])
    : pick(rng, [{ what: "Ein quadratischer Untersetzer", ctx: "deckel" }, { what: "Ein quadratischer Notizzettel", ctx: "zettel" }, { what: "Eine quadratische Keksform", ctx: "keks" }, { what: "Eine quadratische Mosaikfliese", ctx: "mosaik" }]);
  return {
    context: c.ctx,
    steps: [{ ...stepW(`${c.what} hat den Flächeninhalt ${fd(A)} ${big}². Wie lang ist eine Seite in cm?`, [text("Seitenlänge: ", num(sCm, { unit: "cm", decimal: true, mistakes: [
      { value: cl(sCm / f), message: `Das ist die Seitenlänge in ${big} – rechne noch in cm um.` },
      { value: rd(Math.sqrt(A * f), 1), message: `Flächeneinheiten: 1 ${big}² = ${fd(f * f)} cm², nicht ${f} cm².` },
    ] }))], `Ziehe die Wurzel aus ${fd(A)} ${big}² und rechne in cm um. 1 ${big}² sind ${fd(f * f)} cm².`,
    `s = √(${fd(A)} ${big}²) = ${fd(sCm / f)} ${big} = ${sCm} cm`,
    [
      wl("Wurzel ziehen", `Die Seite ist die Wurzel aus dem Flächeninhalt. Rechne ohne Einheiten: ${fd(A)} hat ${nk((String(A).split(".")[1] ?? "").length)}, die Seite also halb so viele.`, `s = √(${fd(A)} ${big}²) = ${fd(sCm / f)} ${big}`),
      wl("In cm umrechnen", `1 ${big} sind ${f} cm. Die Länge ${fd(sCm / f)} ${big} rechnest du mit ${f} mal.`, `${fd(sCm / f)} ${big} = ${fd(sCm / f)} · ${f} cm = ${sCm} cm`),
      wl("Probe", `Quadriere in cm: ${sCm} cm mal ${sCm} cm sind ${sCm * sCm} cm². Das sind ${fd(A)} ${big}², denn 1 ${big}² = ${fd(f * f)} cm².`, `${sCm} cm · ${sCm} cm = ${sCm * sCm} cm² = ${fd(A)} ${big}²`),
    ]), hintRetry: `Rechne zuerst in cm²: ${fd(A)} ${big}² = ${fd(A * f * f)} cm². Zieh daraus die Wurzel.` }],
  };
}

function seite3(_l: Level, rng: Rng): Draft {
  const kind = randInt(rng, 0, 2);
  if (kind < 2) {
    const s = randInt(rng, 3, 15);
    const k = pick(rng, [2, 2, 3, 5]);
    const word = k === 2 ? "doppelt" : k === 3 ? "dreimal" : "fünfmal";
    const r = s * Math.sqrt(k);
    return {
      context: "doppelt",
      steps: [{ ...stepW(`Ein Quadrat hat die Seitenlänge ${s} cm. Ein zweites Quadrat hat einen ${word} so großen Flächeninhalt. Berechne seine Seitenlänge auf mm genau.`,
        [text("Seitenlänge: ", num(r, { unit: "cm", round: 1, roundLabel: "auf mm genau", mistakes: [
          { value: k * s, message: `Die ${k === 2 ? "doppelte" : `${k}-fache`} Seite ergibt den ${k * k}-fachen Flächeninhalt.` },
          { value: k * s * s, message: "Das ist der Flächeninhalt – zieh noch die Wurzel." },
        ] }))],
        `Das zweite Quadrat hat ${k === 2 ? "doppelt" : word} so viel Flächeninhalt wie das erste (${s} cm · ${s} cm). Wie groß ist seine Fläche?`, `A = (${s} cm)² · ${k} = ${s * s} cm² · ${k} = ${k * s * s} cm², s = √(${k * s * s} cm²) ≈ ${fr(r, 1)} cm`,
        [
          wl("Fläche des ersten Quadrats", "Seite mal Seite.", `A₁ = ${s} cm · ${s} cm = ${s * s} cm²`),
          wl("Fläche des zweiten Quadrats", `Das zweite Quadrat hat einen ${word} so großen Flächeninhalt, also rechnest du ${k} mal.`, `A₂ = ${s * s} cm² · ${k} = ${k * s * s} cm²`),
          wl("Seitenlänge", `Die Seite ist die Wurzel aus dem Flächeninhalt. Nimm den Taschenrechner und runde auf mm, also auf eine Nachkommastelle.`, `s = √(${k * s * s} cm²) = ${fr(r, 4)} cm`, `s ≈ ${fr(r, 1)} cm`),
          wl("Kontrolle", `Die neue Seite ist nicht ${k}-mal so lang wie die alte: Wird die Seite ${k}-mal so lang, wird die Fläche ${k * k}-mal so groß. Hier ist die Fläche nur ${k}-mal so groß.`),
        ]), hintRetry: `Rechne zuerst die Fläche des ersten Quadrats: ${s} · ${s} = ${s * s} cm². Beim zweiten Quadrat kommt der Faktor ${k} dazu.` }],
    };
  }
  const c = pick(rng, SQ_CTX.filter((x) => x.unit === "cm" || x.unit === "m"));
  const A = (() => { for (;;) { const x = c.unit === "m" ? randInt(rng, c.lo * c.lo * 10, c.hi * c.hi * 10) / 10 : randInt(rng, c.lo * c.lo, c.hi * c.hi); if (!isSquare(Math.round(x * 100))) return x; } })();
  const d = c.unit === "m" ? 2 : 1;
  return {
    context: c.ctx,
    steps: [stepW(`${c.what} hat den Flächeninhalt ${fd(A)} ${c.unit}². Berechne die Seitenlänge ${c.unit === "m" ? "auf cm" : "auf mm"} genau.`,
      [text("Seitenlänge: ", num(Math.sqrt(A), { unit: c.unit, round: d, roundLabel: c.unit === "m" ? "auf cm genau" : "auf mm genau", mistakes: [{ value: rd(A / 4, d), message: "Durch 4 teilen passt zum Umfang, nicht zum Flächeninhalt." }] }))],
      `Ziehe die Wurzel aus ${fd(A)} ${c.unit}² mit dem Taschenrechner. Runde erst ganz am Ende auf ${d === 2 ? "zwei Stellen" : "eine Stelle"}.`, `s = √(${fd(A)} ${c.unit}²) ≈ ${fr(Math.sqrt(A), d)} ${c.unit}`,
      [
        wl("Formel für das Quadrat", "Flächeninhalt gleich Seite mal Seite, also ist die Seite die Wurzel aus dem Flächeninhalt.", `s = √A = √(${fd(A)} ${c.unit}²)`),
        wl("Mit dem Taschenrechner", "Tippe die Wurzel ein und runde erst am Ende, nicht schon zwischendurch.", `s = √(${fd(A)} ${c.unit}²) = ${fr(Math.sqrt(A), 4)} ${c.unit}`),
        wl("Runden", `Gefragt ist die Länge ${c.unit === "m" ? "auf cm" : "auf mm"} genau, also auf ${d === 2 ? "zwei" : "eine"} Nachkommastelle${d === 2 ? "n" : ""} in ${c.unit}. Schaue auf die Ziffer dahinter: ${fr(Math.sqrt(A), 4)}.`, `s ≈ ${fr(Math.sqrt(A), d)} ${c.unit}`),
      ])],
  };
}

// ===========================================================================
// 1.2 Quadratische Gleichungen der Form x² = a

/** Lösungsmenge von x² = a */
const solsOf = (a: number): number[] => (a < 0 ? [] : a === 0 ? [0] : [-cl(Math.sqrt(a)), cl(Math.sqrt(a))]);
const lText = (s: number[]) => (s.length ? `L = {${s.map(fd).join("; ")}}` : "L = { }");

function solset(a: number, extra: Partial<Extract<Content, { t: "solset" }>> = {}): Content {
  const s = solsOf(a);
  const r = Math.abs(Math.sqrt(Math.abs(a)));
  const mistakes = a > 0 ? [{ value: cl(a / 2), message: "Die Lösung ist nicht die Hälfte: Welche Zahl ergibt quadriert die rechte Seite?" }] : a < 0 ? [{ value: cl(r), message: "Keine Zahl ergibt quadriert eine negative Zahl." }, { value: -cl(r), message: "Keine Zahl ergibt quadriert eine negative Zahl." }] : [];
  const valid = mistakes.filter((mm) => !s.some((v) => Math.abs(v - mm.value) < 1e-9) && Number.isFinite(mm.value) && (Number.isInteger(mm.value) || extra.decimal || extra.round !== undefined));
  return { t: "solset", answer: s, signed: true, ...(valid.length ? { mistakes: valid } : {}), ...extra } as Content;
}

/** Lösungsweg zu „Gib die Lösungsmenge an“ für x² = a */
function solWorked(a: number): WorkedLine[] {
  if (a < 0) return [wl("Rechte Seite ansehen", `Rechts steht die negative Zahl ${fd(a)}. Eine Zahl mit sich selbst malgenommen ist nie negativ: Plus mal Plus ist Plus, Minus mal Minus ist auch Plus.`, `x² = ${fd(a)} < 0`), wl("Lösungsmenge", "Keine Zahl erfüllt die Gleichung, die Lösungsmenge ist leer.", "L = { }")];
  if (a === 0) return [wl("Rechte Seite ansehen", "Rechts steht 0. Nur 0 mit sich selbst malgenommen ergibt 0.", "0² = 0 · 0 = 0"), wl("Lösungsmenge", "Es gibt nur diese eine Lösung.", "L = {0}")];
  const r = cl(Math.sqrt(a));
  return [
    wl("Positive Lösung", `Gesucht ist die Zahl, die quadriert ${fd(a)} ergibt: die Wurzel aus ${fd(a)}.`, `x = √${fd(a)} = ${fd(r)}`, `${fd(r)}² = ${fd(a)}`),
    wl("Negative Lösung", "Auch die Gegenzahl ist eine Lösung, denn Minus mal Minus ergibt Plus.", `(−${fd(r)})² = ${fd(a)}`, `x = −${fd(r)}`),
    wl("Lösungsmenge", "Schreibe beide Lösungen in die Lösungsmenge.", lText(solsOf(a))),
  ];
}

function loesen1(_l: Level, rng: Rng): Draft {
  const ns = distinctN(2, () => randInt(rng, 1, 15));
  return {
    steps: ns.map((n, i) => ({ ...stepW(i ? "Und diese Gleichung?" : "Gib die Lösungsmenge an.", [mt(`x^2 = ${n * n}`), solset(n * n)],
      `Suche zu ${n * n} die positive und die negative Zahl mit diesem Quadrat.`, `x = ${n} oder x = −${n}, denn ${n}² = (−${n})² = ${n * n}; ${lText(solsOf(n * n))}`,
      [
        wl("Die positive Lösung", `Gesucht ist eine Zahl, die mit sich selbst malgenommen ${n * n} ergibt. Das ist die Wurzel aus ${n * n}.`, `x = √${n * n} = ${n}`, `${n}² = ${n} · ${n} = ${n * n}`),
        wl("Die negative Lösung", `Auch die Gegenzahl passt, denn Minus mal Minus ergibt Plus. Eine Gleichung x² = a mit a > 0 hat deshalb zwei Lösungen.`, `(−${n})² = (−${n}) · (−${n}) = ${n * n}`, `x = −${n}`),
        wl("Lösungsmenge", "Schreibe beide Lösungen in die Lösungsmenge.", lText(solsOf(n * n))),
      ]), hintRetry: `Rechne ${n - 1} · ${n - 1} = ${(n - 1) ** 2} und ${n + 1} · ${n + 1} = ${(n + 1) ** 2}. ${n * n} liegt dazwischen.` })),
  };
}

function loesen2(_l: Level, rng: Rng): Draft {
  const make = (): { tex: string; a: number; frac: boolean; fp?: number; fq?: number } => {
    const kind = randInt(rng, 0, 5);
    if (kind === 0) return { tex: "0", a: 0, frac: false };
    if (kind === 1) { const a = -pick(rng, [1, 4, 9, 16, 25, 36, 49, 2, 3, 10, 0.25]); return { tex: tn(a), a, frac: false }; }
    if (kind === 2) { const k = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 15]); const a = cl((k / 10) ** 2); return { tex: tn(a), a, frac: false }; }
    if (kind === 3) { const k = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]); const a = cl((k / 100) ** 2); return { tex: tn(a), a, frac: false }; }
    if (kind === 4) { const n = randInt(rng, 11, 20); return { tex: tn(n * n), a: n * n, frac: false }; }
    const [p, q] = pick(rng, [[1, 2], [3, 2], [5, 2], [7, 2], [1, 4], [3, 4], [5, 4], [7, 4], [9, 4], [1, 5], [2, 5], [3, 5], [4, 5], [6, 5], [7, 5], [9, 5]]);
    return { tex: fracT(p * p, q * q), a: cl((p / q) ** 2), frac: true, fp: p, fq: q };
  };
  const eqs = distinctN(2, make, (e) => e.tex);
  const w = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]);
  const wa = cl(w * w);
  const why = `Weil ${fd(w)}² = ${fd(wa)} und (−${fd(w)})² = ${fd(wa)}.`;
  const verify = { ...stepW(`Begründe, warum $x^2 = ${tn(wa)}$ zwei Lösungen hat.`, [
    choiceMixed(rng, why, [
      { text: `Weil ${fd(wa)} eine Dezimalzahl ist.`, message: `Quadriere ${fd(w)} – und denk an die negative Zahl.` },
      { text: "Weil die Wurzel immer positiv ist.", message: `Auch (−${fd(w)})² = ${fd(wa)}.` },
    ]),
  ], `Quadriere eine positive Zahl und ihre Gegenzahl. Ergibt sich beide Male ${fd(wa)}?`, why, [
    wl("Positive Zahl prüfen", `Quadriere ${fd(w)}.`, `${fd(w)}² = ${fd(wa)}`),
    wl("Negative Zahl prüfen", `Quadriere auch die Gegenzahl. Minus mal Minus ergibt Plus.`, `(−${fd(w)})² = ${fd(wa)}`),
    wl("Begründung", `Zwei verschiedene Zahlen ergeben quadriert ${fd(wa)}. Deshalb hat die Gleichung zwei Lösungen: ${fd(w)} und −${fd(w)}.`),
  ]), hintRetry: `Probe mit ${fd(w)}: ${fd(w)} · ${fd(w)} = ${fd(wa)}. Probiere genauso die Gegenzahl.` };
  return {
    steps: [...eqs.map((e, i) => stepW(i ? `Und diese Gleichung?${e.frac ? " (Lösungen als Dezimalzahlen)" : ""}` : `Gib die Lösungsmenge an${e.frac ? " (Lösungen als Dezimalzahlen)" : ""}.`,
      [mt(`x^2 = ${e.tex}`), solset(e.a, { decimal: true })],
      `Welche Zahlen ergeben quadriert ${fd(eqs[0].a)}? ${eqs[0].a < 0 ? "Kann ein Quadrat negativ werden?" : "Denk auch an die Gegenzahl."}`,
      e.a < 0 ? `Kein Quadrat ist negativ: L = { }` : e.a === 0 ? "Nur 0² = 0: L = {0}" : `${fd(Math.sqrt(e.a))}² = ${fd(e.a)}; ${lText(solsOf(e.a))}`,
      e.a < 0
        ? [
          wl("Rechte Seite ansehen", `Rechts steht die negative Zahl ${fd(e.a)}. Eine Zahl mit sich selbst malgenommen ist nie negativ: Plus mal Plus ist Plus, Minus mal Minus ist auch Plus.`, `x² = ${fd(e.a)} < 0`),
          wl("Lösungsmenge", "Keine Zahl erfüllt die Gleichung, die Lösungsmenge ist leer.", "L = { }"),
        ]
        : e.a === 0
          ? [
            wl("Rechte Seite ansehen", "Rechts steht 0. Nur 0 mit sich selbst malgenommen ergibt 0, bei jeder anderen Zahl kommt etwas Positives heraus.", "0² = 0 · 0 = 0"),
            wl("Lösungsmenge", "Es gibt nur diese eine Lösung, +0 und −0 sind dieselbe Zahl.", "L = {0}"),
          ]
          : [
            wl("Positive Lösung", `Gesucht ist die Zahl, die quadriert die rechte Seite ergibt: die Wurzel.${e.frac ? ` Bei einem Bruch ziehst du die Wurzel aus Zähler und Nenner einzeln und schreibst das Ergebnis als Dezimalzahl.` : Number.isInteger(e.a) ? "" : ` Achte bei Dezimalzahlen auf die Nachkommastellen: Das Quadrat hat doppelt so viele wie die Lösung.`}`,
              ...(e.frac ? [`x = √(${e.fp! ** 2}/${e.fq! ** 2}) = ${e.fp}/${e.fq} = ${fd(Math.sqrt(e.a))}`] : [`x = √${fd(e.a)} = ${fd(Math.sqrt(e.a))}`, `${fd(Math.sqrt(e.a))}² = ${fd(e.a)}`])),
            wl("Negative Lösung", "Auch die Gegenzahl ist eine Lösung, denn Minus mal Minus ergibt Plus.", `(−${fd(Math.sqrt(e.a))})² = ${fd(e.a)}`, `x = −${fd(Math.sqrt(e.a))}`),
            wl("Lösungsmenge", "Beide Lösungen gehören in die Lösungsmenge.", lText(solsOf(e.a))),
          ])), verify],
  };
}

function loesen3(_l: Level, rng: Rng): Draft {
  const [s0, k] = (() => { for (;;) { const ss = randInt(rng, 2, 6), kk = pick(rng, [2, 3, 5, 6, 7, 10, 11, 13]); if (ss * ss * kk <= 200) return [ss, kk]; } })();
  const e = s0 * s0 * k;
  // gerundete Aufgabe mit eigener Zahl (auch Dezimalzahlen)
  const a = (() => { for (;;) { const x = rng() < 0.7 ? randInt(rng, 2, 150) : randInt(rng, 11, 199) / 10; if (!isSquare(Math.round(x * 100)) && x !== e) return x; } })();
  const s = cl(Math.sqrt(a));
  return {
    steps: [
      { ...stepW("Löse die Gleichung. Runde die Lösungen auf Hundertstel.", [mt(`x^2 = ${tn(a)}`),
        { t: "solset", answer: [-s, s], signed: true, decimal: true, round: 2, mistakes: [{ value: cl(a / 2), message: "Die Lösung ist nicht die Hälfte – zieh die Wurzel." }] }],
      `Ziehe aus ${fd(a)} die Wurzel und nimm auch die Gegenzahl. Runde erst nach dem Wurzelziehen.`, `x = ±√${fd(a)} ≈ ±${fr(s, 2)}`,
        [
          wl("Wurzel ziehen", `x² = ${fd(a)} hat zwei Lösungen: die positive Wurzel und ihre Gegenzahl. Berechne die Wurzel mit dem Taschenrechner und runde erst am Ende.`, `√${fd(a)} = ${fr(s, 4)}`),
          wl("Runden", "Auf Hundertstel runden heißt: zwei Nachkommastellen, die dritte entscheidet.", `√${fd(a)} ≈ ${fr(s, 2)}`),
          wl("Beide Lösungen", "Die zweite Lösung ist die Gegenzahl.", `x₁ ≈ ${fr(s, 2)}`, `x₂ ≈ −${fr(s, 2)}`),
        ]), hintRetry: `Zwischen ${Math.floor(Math.sqrt(a))} · ${Math.floor(Math.sqrt(a))} = ${Math.floor(Math.sqrt(a)) ** 2} und ${Math.floor(Math.sqrt(a)) + 1} · ${Math.floor(Math.sqrt(a)) + 1} = ${(Math.floor(Math.sqrt(a)) + 1) ** 2} liegt ${fd(a)}. Zieh daraus die Wurzel und runde dann.` },
      { ...stepW("Gib die Lösungen dieser Gleichung exakt an: Zieh die Wurzel teilweise.", [mb().t(`x^2 = ${tn(e)} \\quad\\Rightarrow\\quad x = \\pm\\,`).root(s0, k).done()],
        `Zerlege ${e} in eine Quadratzahl mal einem Rest. Der Rest bleibt unter der Wurzel.`, `x = ±√${e} = ±√(${s0 * s0} · ${k}) = ±${s0}√${k}`,
        [
          wl("Wurzel ansetzen", `Die Lösungen sind ±√${e}. Exakt angeben heißt: nicht mit dem Taschenrechner runden, sondern die Wurzel teilweise ziehen.`, `x = ±√${e}`),
          wl("Quadratzahl abspalten", `Suche die größte Quadratzahl, die in ${e} steckt: ${e} = ${s0 * s0} · ${k}, und ${s0 * s0} = ${s0}².`, `√${e} = √(${s0 * s0} · ${k})`),
          wl("Wurzel teilweise ziehen", `Die Wurzel aus einem Produkt darf man faktorweise ziehen: √(${s0 * s0}) = ${s0}, √${k} bleibt stehen.`, `√(${s0 * s0} · ${k}) = √${s0 * s0} · √${k} = ${s0}√${k}`, `x = ±${s0}√${k}`),
        ]), hintRetry: `Zerlege ${e} in ${s0 * s0} · ${k}: ${s0} · ${s0} = ${s0 * s0}. Zieh aus dem Quadrat die Wurzel.` },
    ],
  };
}

// qgl-rein-umformen -------------------------------------------------------------------

const OPS = ["+", "−", "·", ":"];
const opSel = (op: string) => sel(OPS, OPS.indexOf(op), { [({ "+": 1, "−": 0, "·": 3, ":": 2 } as Record<string, number>)[op]]: "Prüfe das Rechenzeichen: Welche Rechnung macht rückgängig, was in der Gleichung steht?" });
const opTexOf = (op: string) => ({ "+": "+", "−": "-", "·": "\\cdot", ":": ":" } as Record<string, string>)[op];

/** Zeile einer Kette: links (TeX), rechts Zahl oder Lücke, Rechenbefehl (fest oder als Lücken) */
interface Row { l: string; r: number; cmd?: { op: string; amount: string; amountNum?: number; termAnswer?: string; fixed?: boolean }; given?: boolean }

function umformChain(rows: Row[], cmdGaps: boolean): MathContent {
  const b = mb().t("\\begin{aligned}");
  rows.forEach((row, i) => {
    b.t(`${i ? " \\\\ " : ""}${row.l} &= `);
    if (row.given) b.t(tn(row.r));
    else {
      const prev = rows[i - 1];
      const mistakes = [] as { value: number; message: string }[];
      if (prev?.cmd && prev.cmd.amountNum !== undefined) {
        const k = prev.cmd.amountNum;
        const wrong = prev.cmd.op === "−" ? prev.r + k : prev.cmd.op === "+" ? prev.r - k : prev.cmd.op === ":" ? prev.r * k : prev.r / k;
        mistakes.push({ value: cl(wrong), message: `Rechne auf der rechten Seite genau das, was hinter dem Strich steht.` });
        mistakes.push({ value: prev.r, message: "Wende die Umformung auf beide Seiten an." });
      }
      b.gap(num(row.r, { signed: true, mistakes: mistakes.filter((mm) => Number.isFinite(mm.value) && Number.isInteger(mm.value)) }));
    }
    b.t(" && ");
    if (row.cmd) {
      if (cmdGaps && !row.cmd.fixed) {
        b.t("\\class{mm-cmd}{\\vert\\enspace ").gap(opSel(row.cmd.op)).t("\\,");
        if (row.cmd.termAnswer) b.gap({ gap: "term", answer: row.cmd.termAnswer, vars: ["x"], width: 5, mistakes: [] });
        else b.gap(num(row.cmd.amountNum!, { signed: true }));
        b.t("}");
      } else b.t(`\\cmd{${opTexOf(row.cmd.op)}}{${row.cmd.amount}}`);
    }
  });
  b.t("\\end{aligned}");
  const out = b.done("left");
  // leere Fehlerlisten der Termlücken entfernen
  for (const s of out.slots ?? []) if (s.gap === "term" && !s.mistakes?.length) delete s.mistakes;
  return out;
}

function umformSteps(rows: Row[], cmdGaps: boolean, a: number, instr: string, hint: string, expl: string, worked: WorkedLine[], retry?: string): Step[] {
  const first = stepW(instr, [umformChain(rows, cmdGaps)], hint, expl.replace(/(?<![\p{L}\d])-(?=\d)/gu, "−").replace(/ - (?=\d)/g, " − "), worked);
  return [
    retry ? { ...first, hintRetry: retry } : first,
    stepW("Gib die Lösungsmenge an.", [solset(a)], a < 0 ? `x² = ${fd(a)}: Kann ein Quadrat negativ werden?` : `x² = ${fd(a)}: Welche zwei Zahlen ergeben quadriert ${fd(a)}?`, lText(solsOf(a)), solWorked(a)),
  ];
}
/** „x²“ mit Vorfaktor und Zahl dazu als Text */
const xq = (p: number) => (p === 1 ? "x²" : `${p}x²`);
const plusN = (b: number) => (b < 0 ? ` − ${fd(-b)}` : ` + ${fd(b)}`);

const rx = (x: number) => (x < 0 ? ` - ${tn(-x)}` : ` + ${tn(x)}`);

function umformen1(_l: Level, rng: Rng): Draft {
  const n = randInt(rng, 1, 12);
  const a = n * n;
  const b = (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, 30);
  const c = a + b;
  const rows: Row[] = [{ l: `x^2${rx(b)}`, r: c, given: true, cmd: { op: b > 0 ? "−" : "+", amount: tn(Math.abs(b)), amountNum: Math.abs(b) } }, { l: "x^2", r: a }];
  return {
    steps: umformSteps(rows, false, a, "Bring ¤x^2¤ allein auf eine Seite.", `Neben x² steht ${b > 0 ? `+ ${b}` : `− ${Math.abs(b)}`}. Welche Rechnung macht diesen Teil auf der linken Seite weg?`,
      `x² = ${fd(c)} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${fd(a)}`, [
        wl("Ziel festlegen", `x² soll allein auf einer Seite stehen. Dazu muss ${Math.abs(b)} von der linken Seite weg.`, `x²${plusN(b)} = ${fd(c)}`),
        wl("Umkehren", `${b > 0 ? "Addiert" : "Subtrahiert"} wurde ${Math.abs(b)}, also ${b > 0 ? "subtrahierst" : "addierst"} du auf beiden Seiten ${Math.abs(b)}. Beide Seiten müssen gleich behandelt werden.`, `x²${plusN(b)} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${fd(c)} ${b > 0 ? "−" : "+"} ${Math.abs(b)}`),
        wl("Ergebnis", "Links bleibt x², rechts rechnest du aus.", `x² = ${fd(c)} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${fd(a)}`),
      ], `${b > 0 ? "Subtrahiere" : "Addiere"} auf beiden Seiten ${Math.abs(b)}: Links bleibt x², rechts rechnest du ${fd(c)} ${b > 0 ? "−" : "+"} ${Math.abs(b)}.`),
  };
}

function umformen2(_l: Level, rng: Rng): Draft {
  const n = randInt(rng, 1, 10);
  const a = rng() < 0.1 ? -randInt(rng, 1, 9) : n * n;
  const p = randInt(rng, 2, 9);
  const two = rng() < 0.65;
  if (!two) {
    const rows: Row[] = [{ l: `${p}x^2`, r: p * a, given: true, cmd: { op: ":", amount: tn(p), amountNum: p } }, { l: "x^2", r: a }];
    return { steps: umformSteps(rows, true, a, "Wähle die Umformung und rechne die rechte Seite aus.", `Vor x² steht der Faktor ${p}. Mit welcher Rechnung bringst du ihn weg?`, `${p}x² = ${p * a} | : ${p} → x² = ${a}`.replace(/-(?=\d)/g, "−"), [
      wl("Ziel festlegen", `x² soll allein stehen. Jetzt steht ${p} mal x² da.`, `${p}x² = ${fd(p * a)}`),
      wl("Umkehren", `Mit ${p} wurde malgenommen, also teilst du beide Seiten durch ${p}. Teilen macht Malnehmen rückgängig.`, `${p}x² : ${p} = ${fd(p * a)} : ${p}`),
      wl("Ergebnis", "Links bleibt x², rechts rechnest du aus.", `x² = ${fd(p * a)} : ${p} = ${fd(a)}`),
    ], `Teile beide Seiten durch ${p}: Links bleibt x², rechts rechnest du ${fd(p * a)} : ${p}.`) };
  }
  const b = (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, 40);
  const c = p * a + b;
  const rows: Row[] = [
    { l: `${p}x^2${rx(b)}`, r: c, given: true, cmd: { op: b > 0 ? "−" : "+", amount: tn(Math.abs(b)), amountNum: Math.abs(b) } },
    { l: `${p}x^2`, r: p * a, cmd: { op: ":", amount: tn(p), amountNum: p } },
    { l: "x^2", r: a },
  ];
  return { steps: umformSteps(rows, true, a, "Wähle die Umformungen und rechne die rechte Seite aus.", `Links steht ${p}x² ${b > 0 ? "+" : "−"} ${Math.abs(b)}. Was bringst du zuerst auf die andere Seite?`,
    `${p}x² ${b > 0 ? "+" : "−"} ${Math.abs(b)} = ${c} | ${b > 0 ? "−" : "+"} ${Math.abs(b)} → ${p}x² = ${p * a} | : ${p} → x² = ${a}`.replace(/-(?=\d)/g, "−"), [
    wl("Zuerst die Zahl wegschaffen", `Die Reihenfolge ist wichtig: Zuerst muss ${Math.abs(b)} auf die andere Seite, dann kannst du durch ${p} teilen. ${b > 0 ? "Addiert" : "Subtrahiert"} wurde ${Math.abs(b)}, also ${b > 0 ? "subtrahierst" : "addierst"} du ${Math.abs(b)} auf beiden Seiten.`, `${p}x²${plusN(b)} = ${fd(c)}`, `${p}x²${plusN(b)} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${fd(c)} ${b > 0 ? "−" : "+"} ${Math.abs(b)}`, `${p}x² = ${fd(p * a)}`),
    wl("Dann durch den Faktor teilen", `Jetzt steht ${p} mal x² da. Mit ${p} wurde malgenommen, also teilst du beide Seiten durch ${p}.`, `${p}x² : ${p} = ${fd(p * a)} : ${p}`, `x² = ${fd(a)}`),
  ], `Zuerst ${b > 0 ? "subtrahierst" : "addierst"} du auf beiden Seiten ${Math.abs(b)}: Links bleibt ${p}x². Danach teilst du durch ${p}.`) };
}

function umformen3(_l: Level, rng: Rng): Draft {
  const n = randInt(rng, 1, 10);
  const a = n * n;
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    const q = randInt(rng, 1, 6), d = randInt(rng, 1, 5), p = q + d;
    const b = (() => { for (;;) { const v = (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, 30); if (d * a + v !== 0) return v; } })();
    // p x² + b = q x² + E  → d x² + b = E → d x² = E − b → x² = (E − b)/d = a  ⇒ E = d·a + b
    const E = d * a + b;
    const rows: Row[] = [
      { l: `${p}x^2${rx(b)}`, r: 0, given: true, cmd: { op: "−", amount: `${q === 1 ? "" : q}x^2`, termAnswer: `${q}x^2` } },
      { l: `${d === 1 ? "" : d}x^2${rx(b)}`, r: E, cmd: { op: b > 0 ? "−" : "+", amount: tn(Math.abs(b)), amountNum: Math.abs(b) } },
      ...(d === 1 ? [] : [{ l: `${d}x^2`, r: d * a, cmd: { op: ":", amount: tn(d), amountNum: d } } as Row]),
      { l: "x^2", r: a },
    ];
    // Zeile 0 hat rechts einen Term: eigene Darstellung
    const b0 = mb().t("\\begin{aligned}").t(`${p}x^2${rx(b)} &= ${q === 1 ? "" : q}x^2${rx(E)} && `);
    const chainRest = umformChain(rows.slice(1), true);
    b0.t("\\class{mm-cmd}{\\vert\\enspace ").gap(opSel("−")).t("\\,").gap({ gap: "term", answer: `${q}x^2`, vars: ["x"], width: 5, mistakes: [{ term: `${p}x^2`, message: "Bring die x²-Glieder auf eine Seite: Zieh das kleinere x²-Glied ab." }] }).t("}");
    // Rest anhängen (Lücken neu nummerieren)
    const restTex = chainRest.tex.replace(/^\\begin\{aligned\}/, "").replace(/\\end\{aligned\}$/, "");
    const offset = b0.slots.length;
    b0.tex += " \\\\ " + restTex.replace(/\\slot\{(\d+)\}/g, (_m, i: string) => `\\slot{${Number(i) + offset}}`);
    b0.slots.push(...(chainRest.slots ?? []));
    b0.t("\\end{aligned}");
    const content = b0.done("left");
    return {
      steps: [
        { ...stepW("Wähle die Umformungen und rechne die rechte Seite aus.", [content], `Auf beiden Seiten stehen x²-Glieder: ${p}x² und ${q === 1 ? "x²" : `${q}x²`}. Welches ziehst du ab?`,
          `${p}x² − ${q}x² = ${d}x²; ${d}x² = ${E} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${d * a}; x² = ${a}`, [
            wl("x²-Glieder sammeln", `Auf beiden Seiten stehen x²-Glieder. Bringe sie auf eine Seite: Subtrahiere ${xq(q)} auf beiden Seiten. Das kleinere Glied abzuziehen vermeidet Minuszeichen.`, `${xq(p)}${plusN(b)} = ${xq(q)}${plusN(E)}`, `${xq(p)}${plusN(b)} − ${xq(q)} = ${xq(q)}${plusN(E)} − ${xq(q)}`, `${xq(d)}${plusN(b)} = ${fd(E)}`),
            wl("Zahl auf die andere Seite", `Jetzt muss ${Math.abs(b)} von der linken Seite weg: ${b > 0 ? "Subtrahiere" : "Addiere"} ${Math.abs(b)} auf beiden Seiten.`, `${xq(d)}${plusN(b)} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${fd(E)} ${b > 0 ? "−" : "+"} ${Math.abs(b)}`, `${xq(d)} = ${fd(d * a)}`),
            ...(d === 1 ? [] : [wl("Durch den Faktor teilen", `Mit ${d} wurde x² malgenommen, also teilst du beide Seiten durch ${d}.`, `${xq(d)} : ${d} = ${fd(d * a)} : ${d}`)]),
            wl("Ergebnis", "Jetzt steht x² allein.", `x² = ${fd(a)}`),
          ]), hintRetry: `Subtrahiere ${xq(q)} auf beiden Seiten, dann bleibt links ${xq(d)}${plusN(b)}.` },
        stepW("Gib die Lösungsmenge an.", [solset(a)], a < 0 ? `x² = ${fd(a)}: Kann ein Quadrat negativ werden?` : `x² = ${fd(a)}: Welche zwei Zahlen ergeben quadriert ${fd(a)}?`, lText(solsOf(a)), solWorked(a)),
      ],
    };
  }
  if (kind === 1) {
    const k = pick(rng, [2, 3, 4, 5]);
    const m = a % k === 0 ? a / k : null;
    if (m === null) return umformen3(_l, rng);
    const b = (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, 20);
    const rows: Row[] = [
      { l: `\\frac{x^2}{${k}}${rx(b)}`, r: m + b, given: true, cmd: { op: b > 0 ? "−" : "+", amount: tn(Math.abs(b)), amountNum: Math.abs(b) } },
      { l: `\\frac{x^2}{${k}}`, r: m, cmd: { op: "·", amount: tn(k), amountNum: k } },
      { l: "x^2", r: a },
    ];
    return { steps: umformSteps(rows, true, a, "Wähle die Umformungen und rechne die rechte Seite aus.", `Links steht x²/${k} ${b > 0 ? "+" : "−"} ${Math.abs(b)}. Welche Rechnung macht zuerst das ${b > 0 ? "+" : "−"} ${Math.abs(b)} rückgängig, welche danach das Teilen durch ${k}?`,
      `x²/${k} = ${m + b} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${m}; x² = ${m} · ${k} = ${a}`, [
      wl("Zuerst die Zahl wegschaffen", `${b > 0 ? "Addiert" : "Subtrahiert"} wurde ${Math.abs(b)}, also ${b > 0 ? "subtrahierst" : "addierst"} du ${Math.abs(b)} auf beiden Seiten.`, `x²/${k}${plusN(b)} = ${fd(m + b)}`, `x²/${k} = ${fd(m + b)} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${fd(m)}`),
      wl("Den Bruch auflösen", `x² wurde durch ${k} geteilt. Das machst du rückgängig, indem du beide Seiten mit ${k} malnimmst.`, `x²/${k} · ${k} = ${fd(m)} · ${k}`, `x² = ${fd(a)}`),
    ], `Zuerst ${b > 0 ? "subtrahierst" : "addierst"} du ${Math.abs(b)} auf beiden Seiten: Links bleibt x²/${k}. Danach nimmst du beide Seiten mit ${k} mal.`) };
  }
  // b − x² = c → −x² = c − b → x² = b − c
  const bb = a + randInt(rng, 1, 30);
  const c = bb - a;
  const rows: Row[] = [
    { l: `${bb} - x^2`, r: c, given: true, cmd: { op: "−", amount: tn(bb), amountNum: bb } },
    { l: "-x^2", r: -a, cmd: { op: "·", amount: "(-1)", amountNum: -1, fixed: true } },
    { l: "x^2", r: a },
  ];
  return { steps: umformSteps(rows, true, a, "Wähle die Umformungen und rechne die rechte Seite aus.", `Links steht ${bb} − x². Was steht vor x², wenn du ${bb} auf die andere Seite bringst?`,
    `−x² = ${c} − ${bb} = −${a}; x² = ${a}`, [
    wl("Zahl auf die andere Seite", `Vor x² steht ein Minus, deshalb lass x² erst stehen und schaffe ${bb} weg: Subtrahiere ${bb} auf beiden Seiten.`, `${bb} − x² = ${c}`, `${bb} − x² − ${bb} = ${c} − ${bb}`, `−x² = ${fd(c - bb)}`),
    wl("Minus beseitigen", "−x² bedeutet (−1) · x². Mit (−1) malgenommen, kehrt sich jedes Vorzeichen um. Nimm beide Seiten mal (−1).", `−x² · (−1) = ${fd(c - bb)} · (−1)`, `x² = ${fd(a)}`),
  ], `Subtrahiere ${bb} auf beiden Seiten: Links bleibt −x², rechts rechnest du ${fd(c)} − ${bb}.`) };
}

// qgl-rein-anzahl ---------------------------------------------------------------------

const ANZ = ["keine Lösung", "genau eine Lösung", "zwei Lösungen"];
const anzOf = (a: number) => (a < 0 ? 0 : a === 0 ? 1 : 2);
const anzSel = (a: number) => {
  const ans = anzOf(a);
  const msgs: Record<number, string> = {};
  if (ans === 0) { msgs[2] = "Kann ein Quadrat negativ sein?"; msgs[1] = "Welche Zahl ergibt quadriert eine negative Zahl?"; }
  if (ans === 1) { msgs[2] = "Gibt es wirklich zwei verschiedene Zahlen mit dem Quadrat 0?"; msgs[0] = "Es gibt eine Zahl, deren Quadrat 0 ist."; }
  if (ans === 2) { msgs[1] = "Denk auch an die negative Zahl."; msgs[0] = "Die rechte Seite ist positiv – dazu gibt es passende Zahlen."; }
  return sel(ANZ, ans, msgs);
};

/** Zeile des Lösungswegs: Anzahl der Lösungen von x² = a (a ist die rechte Seite, wenn x² allein steht) */
function anzLine(a: number, title: string): WorkedLine {
  if (a < 0) return wl(title, `Rechts steht eine negative Zahl. Ein Quadrat ist nie negativ, weil Plus mal Plus und Minus mal Minus beides Plus ergibt. Also gibt es keine Lösung.`, `x² = ${fd(a)} < 0 → keine Lösung`);
  if (a === 0) return wl(title, "Rechts steht 0. Nur 0 selbst ergibt quadriert 0. Es gibt also genau eine Lösung.", "x² = 0 → x = 0");
  return wl(title, `Rechts steht eine positive Zahl. Die Wurzel daraus und ihre Gegenzahl ergeben beide quadriert ${fd(a)}. Es gibt zwei Lösungen.`, `x² = ${fd(a)} > 0 → x = √${fd(a)} oder x = −√${fd(a)}`);
}
const plainTex = (t: string) => t.replace(/x\^2/g, "x²").replace(/ - /g, " − ").replace(/-(?=\d)/g, "−").replace(/\\text\{ oder \}/g, " oder ").replace(/\\cdot/g, "·");

function anzahl1(_l: Level, rng: Rng): Draft {
  const make = (kind: number) => kind === 0 ? -randInt(rng, 1, 30) : kind === 1 ? 0 : kind === 2 ? pick(rng, [4, 9, 16, 25, 36, 49, 64, 81, 100]) : pick(rng, [2, 3, 5, 7, 10, 12, 15, 20]);
  const kinds = sample(rng, [0, 1, 2, 3], 3);
  const as = kinds.map(make);
  const tbl: Content = { t: "table", head: [["Gleichung"], ["Anzahl der Lösungen"]], rows: as.map((a) => [[`$x^2 = ${tn(a)}$`], [anzSel(a)]]) };
  return { steps: [{ ...stepW("Wie viele Lösungen hat die Gleichung? Rechne nicht aus.", [tbl], `Schau auf die rechte Seite von x² = ${fd(as[0])}. Ist sie positiv, null oder negativ?`, as.map((a) => `x² = ${fd(a)}: ${ANZ[anzOf(a)]}`).join("; "),
    as.map((a) => anzLine(a, `x² = ${fd(a)}`))) }] };
}

function disguise(rng: Rng, r: number): { tex: string; p: number; b: number; kind: number } {
  const p = randInt(rng, 1, 6);
  const b = (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, 20);
  const kind = randInt(rng, 0, 2);
  const px = p === 1 ? "x^2" : `${p}x^2`;
  if (kind === 0) return { tex: `${px}${rx(b)} = ${tn(p * r + b)}`, p, b, kind };
  if (kind === 1) return { tex: `${tn(p * r + b)} = ${px}${rx(b)}`, p, b, kind };
  return { tex: `${tn(b)} - ${px} = ${tn(b - p * r)}`, p, b, kind };
}

function anzahl2(_l: Level, rng: Rng): Draft {
  const kinds = (() => { for (;;) { const ks = [0, 1, 2].map(() => pick(rng, [0, 0, 1, 2, 2])); if (new Set(ks).size >= 2) return ks; } })();
  const rs = kinds.map((k) => (k === 0 ? -randInt(rng, 1, 9) : k === 1 ? 0 : randInt(rng, 1, 9)));
  const eqs = rs.map((r) => ({ ...disguise(rng, r), r }));
  const e0 = eqs[0];
  const firstRetry = e0.kind === 2
    ? `Bei ${plainTex(e0.tex)}: ${e0.b > 0 ? "Subtrahiere" : "Addiere"} ${fd(Math.abs(e0.b))} auf beiden Seiten, dann teile durch −${e0.p}.`
    : `${e0.kind === 1 ? "Vertausche zuerst die Seiten. " : ""}${e0.b > 0 ? "Subtrahiere" : "Addiere"} ${fd(Math.abs(e0.b))} auf beiden Seiten${e0.p !== 1 ? `, dann teile durch ${e0.p}` : ""}.`;
  const tbl: Content = { t: "table", head: [["Gleichung"], ["Anzahl der Lösungen"]], rows: eqs.map((e) => [[`$${e.tex}$`], [anzSel(e.r)]]) };
  return { steps: [{ ...stepW("Wie viele Lösungen hat die Gleichung? Bring dazu ¤x^2¤ allein auf eine Seite.", [tbl], `In der ersten Gleichung ${plainTex(eqs[0].tex)} steht ${xq(eqs[0].p)} nicht allein. Was bringst du zuerst weg?`,
    eqs.map((e) => `x² = ${fd(e.r)}: ${ANZ[anzOf(e.r)]}`).join("; "),
    eqs.flatMap((e) => {
      const { p, b, kind, r } = e;
      const rhs = p * r + b;
      const lines: WorkedLine[] = [];
      if (kind === 2) {
        lines.push(wl(`${plainTex(e.tex)}: Zahl wegschaffen`, `Auf der linken Seite steht ${fd(b)} − ${xq(p)}. Subtrahiere ${fd(b)} auf beiden Seiten, damit nur der x²-Teil bleibt.`, `${fd(b)} − ${xq(p)} ${b > 0 ? "−" : "+"} ${Math.abs(b)} = ${fd(b - p * r)} ${b > 0 ? "−" : "+"} ${Math.abs(b)}`, `−${xq(p)} = ${fd(-p * r)}`));
        lines.push(wl("Minus beseitigen", `Teile beide Seiten durch −${p}. Dabei wechselt das Vorzeichen der rechten Seite.`, `x² = ${fd(-p * r)} : (−${p}) = ${fd(r)}`));
      } else {
        lines.push(wl(`${plainTex(e.tex)}: Zahl wegschaffen`, `${kind === 1 ? "Die Gleichung ist nur seitenverkehrt aufgeschrieben, die Seiten dürfen vertauscht werden. " : ""}Neben ${xq(p)} steht ${fd(Math.abs(b))}. ${b > 0 ? "Subtrahiere" : "Addiere"} ${fd(Math.abs(b))} auf beiden Seiten.`, `${xq(p)}${plusN(b)} ${b > 0 ? "−" : "+"} ${fd(Math.abs(b))} = ${fd(rhs)} ${b > 0 ? "−" : "+"} ${fd(Math.abs(b))}`, `${xq(p)} = ${fd(p * r)}`));
        if (p !== 1) lines.push(wl("Durch den Faktor teilen", `Teile beide Seiten durch ${p}.`, `x² = ${fd(p * r)} : ${p} = ${fd(r)}`));
      }
      lines.push(anzLine(r, "Anzahl bestimmen"));
      return lines;
    })), hintRetry: firstRetry }] };
}

function anzahl3(_l: Level, rng: Rng): Draft {
  const k = randInt(rng, 1, 12);
  const kind = randInt(rng, 0, 2);
  // Bedingung „rechte Seite nach Umformen > 0“ in c
  const f = [
    { tex: `x^2 = c - ${k}`, two: `x > ${k}`, none: `x < ${k}`, one: k },
    { tex: `x^2 + ${k} = c`, two: `x > ${k}`, none: `x < ${k}`, one: k },
    { tex: `x^2 = ${k} - c`, two: `x < ${k}`, none: `x > ${k}`, one: k },
  ][kind];
  const exTwo = kind === 2 ? k - randInt(rng, 1, 9) : k + randInt(rng, 1, 9);
  const exNone = kind === 2 ? k + randInt(rng, 1, 9) : k - randInt(rng, 1, 9);
  const g = (answer: number, accept?: string) => num(answer, { signed: true, decimal: true, ...(accept ? { accept } : {}) });
  return {
    steps: [{ ...stepW("Gib für c je eine passende Zahl an.", [
      mt(f.tex),
      text("zwei Lösungen: c = ", g(exTwo, f.two)),
      text("genau eine Lösung: c = ", num(f.one, { signed: true, decimal: true, mistakes: [{ value: -f.one, message: "Setze ein: Steht dann rechts von x² genau 0?" }, { value: 0, message: "Setze c = 0 ein: Steht dann rechts von x² genau 0?" }] })),
      text("keine Lösung: c = ", g(exNone, f.none)),
    ], `Bei ${plainTex(f.tex)} hängt die Anzahl der Lösungen von c ab. Wann wird die rechte Seite positiv, null oder negativ?`, `${kind === 2 ? `x² = ${k} − c` : `x² = c − ${k}`}: zwei Lösungen für ${f.two.replace("x", "c")}, eine für c = ${k}, keine für ${f.none.replace("x", "c")}`,
      [
        wl("x² allein auf eine Seite", kind === 1 ? `Subtrahiere ${k} auf beiden Seiten, dann steht x² allein.` : "Hier steht x² schon allein.", ...(kind === 1 ? [`x² + ${k} = c`, `x² = c − ${k}`] : kind === 0 ? [`x² = c − ${k}`] : [`x² = ${k} − c`])),
        wl("Wann gibt es welche Anzahl?", "Es kommt nur auf die rechte Seite an: Ist sie positiv, gibt es zwei Lösungen, ist sie 0, genau eine, ist sie negativ, keine.", kind === 2 ? `${k} − c > 0 ⇔ c < ${k}` : `c − ${k} > 0 ⇔ c > ${k}`, kind === 2 ? `${k} − c = 0 ⇔ c = ${k}` : `c − ${k} = 0 ⇔ c = ${k}`, kind === 2 ? `${k} − c < 0 ⇔ c > ${k}` : `c − ${k} < 0 ⇔ c < ${k}`),
        wl("Zwei Lösungen", `Die rechte Seite muss positiv sein. Wähle c = ${fd(exTwo)} und prüfe es.`, kind === 2 ? `${k} − ${exTwo < 0 ? `(${fd(exTwo)})` : fd(exTwo)} = ${fd(k - exTwo)} > 0` : `${fd(exTwo)} − ${k} = ${fd(exTwo - k)} > 0`),
        wl("Genau eine Lösung", `Die rechte Seite muss genau 0 sein. Das passiert bei c = ${k}.`, `${kind === 2 ? `${k} − ${k}` : `${k} − ${k}`} = 0`),
        wl("Keine Lösung", `Die rechte Seite muss negativ sein. Wähle c = ${fd(exNone)} und prüfe es.`, kind === 2 ? `${k} − ${exNone < 0 ? `(${fd(exNone)})` : fd(exNone)} = ${fd(k - exNone)} < 0` : `${fd(exNone)} − ${k} = ${fd(exNone - k)} < 0`),
      ]), hintRetry: `${kind === 1 ? `Forme zu x² = c − ${k} um, dann gibt es ` : "Es gibt "}bei ${kind === 2 ? `${k} − c` : `c − ${k}`} > 0 zwei Lösungen, bei ${kind === 2 ? `${k} − c` : `c − ${k}`} = 0 genau eine und bei ${kind === 2 ? `${k} − c` : `c − ${k}`} < 0 keine. Löse jeweils nach c auf.` }],
  };
}

// qgl-rein-fehler ---------------------------------------------------------------------

type Fix =
  | { kind: "solset" }
  | { kind: "umform"; line: number; answer: number }
  | { kind: "wurzel"; line: number; pos: number; neg: number }
  | { kind: "negativ"; rhs: number; n: number };

interface Wrong { rows: [string, string][]; bad: number; a: number; why: string; hint: string; fix: Fix }

/** Einfachauswahl mit gemischten Optionen; die Hinweise ziehen mit. */
function choiceShuffled(rng: Rng, options: string[], answer: number, messages: Record<number, string> = {}): Content {
  const order = shuffle(rng, options.map((_, i) => i));
  const msgs: Record<number, string> = {};
  order.forEach((old, i) => { const message = messages[old]; if (message !== undefined) msgs[i] = message; });
  return choiceFixed(order.map((i) => options[i]), order.indexOf(answer), msgs);
}

function fehlerTask(rng: Rng, w: Wrong): Draft {
  const who = pick(rng, ["Ole", "Mia", "Jonas", "Lina", "Emil", "Greta", "Deniz", "Nele", "Can", "Ida"]);
  const tex = chainTex(w.rows.map(([l, r], i) => ({ l, r, label: `(${i + 1})` })), { align: "left" });
  const opts = [...w.rows.map((_, i) => `Zeile (${i + 1})`), "Kein Fehler"];
  const none = opts.length - 1;
  const answer = w.bad < 0 ? none : w.bad;
  const msgs: Record<number, string> = {};
  opts.forEach((_, i) => {
    if (i === none) msgs[i] = "Rechne jede Zeile nach – eine folgt nicht richtig aus der Zeile davor.";
    else if (w.bad < 0) msgs[i] = `Rechne Zeile (${i + 1}) noch einmal nach: Sie stimmt.`;
    else if (i < w.bad) msgs[i] = `Zeile (${i + 1}) ist noch richtig.`;
    else if (i > w.bad) msgs[i] = `In Zeile (${i + 1}) wurde folgerichtig weitergerechnet – der Fehler steckt davor.`;
  });
  const rt = w.a > 0 ? Math.round(Math.sqrt(w.a)) : 0;
  const solved: WorkedLine[] = [
    { title: "Gegeben", text: `Die Gleichung lautet $${w.rows[0][0]} = ${w.rows[0][1]}$.` },
    { title: "x² isolieren", text: `Bringe x² allein auf eine Seite: $x^2 = ${tn(w.a)}$.` },
    { title: "Wurzel ziehen", text: w.a > 0 ? `$x = ${rt}$ oder $x = −${rt}$, denn $${rt}^2 = (${tn(-rt)})^2 = ${tn(w.a)}$.` : w.a === 0 ? "Nur $0^2 = 0$, also $x = 0$." : "Kein Quadrat ist negativ – die Gleichung hat keine Lösung." },
    { title: "Lösungsmenge", text: w.bad < 0 ? `${lText(solsOf(w.a))} – alle Zeilen sind richtig.` : `${lText(solsOf(w.a))} – der erste Fehler steckt in Zeile (${w.bad + 1}).` },
  ];
  const fix = w.fix;
  let step2: Step;
  const prevRow = (line: number) => { const r = w.rows[line - 2]; return r ? `${plainTex(r[0])} = ${plainTex(r[1])}` : ""; };
  if (fix.kind === "solset") step2 = stepW("Gib die Lösungsmenge an.", [solset(w.a)], `${w.a < 0 ? "Rechts steht eine negative Zahl. Kann ein Quadrat negativ werden?" : w.a === 0 ? "Rechts steht 0. Welche Zahl ergibt quadriert 0?" : `Ziehe aus ${fd(w.a)} die Wurzel und nimm die Gegenzahl dazu.`}`, lText(solsOf(w.a)), solWorked(w.a));
  else if (fix.kind === "umform") step2 = stepW(`Korrigiere die falsche Zeile (${fix.line}).`, [text("¤x^2 =¤ ", num(fix.answer))], `Gehe von ${prevRow(fix.line)} aus: Was ergibt die rechte Seite?`, `Richtig ist $x^2 = ${tn(fix.answer)}$.`, [
    wl("Ausgangszeile ansehen", `Beginne bei der letzten richtigen Zeile (${fix.line - 1}) und überlege, welche Umformung als Nächstes kommt.`, prevRow(fix.line)),
    wl("Richtig umformen", `${w.why}`, `x² = ${fd(fix.answer)}`),
  ]);
  else if (fix.kind === "wurzel") step2 = stepW(`Korrigiere die falsche Zeile (${fix.line}).`, [text("¤x =¤ ", num(fix.pos, { signed: true }), " oder ¤x =¤ ", num(fix.neg, { signed: true }))], `Die Zeile davor liefert x². Welche 2 Zahlen ergeben quadriert diesen Wert?`, `Aus $x^2 = ${tn(w.a)}$ folgt $x = ${fix.pos}$ oder $x = −${fix.pos}$.`, [
    wl("Ausgangszeile ansehen", `In der Zeile davor steht x² allein. Zuerst muss die rechte Seite ausgerechnet sein, dann erst wird die Wurzel gezogen.`, `x² = ${fd(w.a)}`),
    wl("Wurzel ziehen", `Gesucht sind die Zahlen, die quadriert ${fd(w.a)} ergeben. Es sind zwei: die Wurzel und ihre Gegenzahl.`, `√${fd(w.a)} = ${fix.pos}`, `x = ${fix.pos} oder x = −${fix.pos}`),
    wl("Probe", "Quadriere beide Lösungen.", `${fix.pos}² = ${fd(w.a)}`, `(−${fix.pos})² = ${fd(w.a)}`),
  ]);
  else step2 = { ...stepW(`Wie geht es nach $x^2 = ${tn(fix.rhs)}$ richtig weiter?`, [choiceMixed(rng, "keine Lösung", [{ text: `¤x = ${fix.n}¤`, message: "Kein Quadrat ist negativ." }, { text: `¤x = -${fix.n}¤`, message: "Kein Quadrat ist negativ." }])], `Setze ${fix.n} und −${fix.n} ein. Was ergibt sich jeweils?`, "Kein Quadrat ist negativ – es gibt keine Lösung.", [
    wl("Rechte Seite ansehen", `Es steht x² = ${fd(fix.rhs)}, also soll ein Quadrat negativ sein. Probiere es mit der Zahl ${fix.n}: Das Quadrat von ${fix.n} und von −${fix.n} ist jeweils positiv.`, `${fix.n}² = ${fix.n * fix.n}`, `(−${fix.n})² = ${fix.n * fix.n}`),
    wl("Ergebnis", "Egal, welche Zahl du einsetzt: Ein Quadrat ist nie negativ. Die Gleichung hat keine Lösung.", "L = { }"),
  ]), hintRetry: `${fix.n} · ${fix.n} = ${fix.n * fix.n}, und auch (−${fix.n}) · (−${fix.n}) ergibt ${fix.n * fix.n}. Ein Quadrat ist nie negativ.` };
  return {
    intro: [text(`So hat ${who} die Gleichung gelöst:`), tex],
    steps: [
      stepW("In welcher Zeile steckt der erste Fehler?", [choiceShuffled(rng, opts, answer, msgs)], w.hint, w.why, solved),
      // ohne Fehler steht die Lösungsmenge schon da: nichts mehr selbst angeben
      ...(w.bad < 0 ? [] : [step2]),
    ],
  };
}

const lSet = (s: number[]) => (s.length ? `\\{${s.map(tn).join(";\\ ")}\\}` : "\\{\\,\\}");
const oder = (n: number) => `${tn(n)} \\text{ oder } x = ${tn(-n)}`;
/** etwa 40 % der Rechnungen sind fehlerfrei */
const CORRECT_SHARE = 0.4;

function fehler1(_l: Level, rng: Rng): Draft {
  const n = randInt(rng, 2, 12), a = n * n;
  const p = randInt(rng, 1, 5), b = (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, 20);
  const px = p === 1 ? "x^2" : `${p}x^2`;
  const start: [string, string] = [`${px}${rx(b)}`, tn(p * a + b)];
  const mid: [string, string][] = p === 1 ? [["x^2", tn(a)]] : [[px, tn(p * a)], ["x^2", tn(a)]];
  const u = rng();
  if (u < CORRECT_SHARE) {
    const rows: [string, string][] = [start, ...mid, ["x", oder(n)], ["L", lSet([-n, n])]];
    return fehlerTask(rng, { rows, bad: -1, a, fix: { kind: "solset" }, hint: `Rechne die Zeilen von oben nach unten nach: Folgt x² = ${a} aus der Zeile davor?`, why: `Alles richtig: Aus x² = ${a} folgt x = ${n} oder x = −${n}.` });
  }
  if (u < CORRECT_SHARE + 0.2) {
    // Umformungsfehler in Zeile (2): Zahl mit falschem Rechenzeichen auf die andere Seite gebracht
    const m = n + 2 * randInt(rng, 1, 3);
    const bb = (m * m - a) / 2, c = a + bb;
    const rows: [string, string][] = [[`x^2 + ${bb}`, tn(c)], ["x^2", tn(m * m)], ["x", oder(m)], ["L", lSet([-m, m])]];
    return fehlerTask(rng, { rows, bad: 1, a, fix: { kind: "umform", line: 2, answer: a }, hint: `In Zeile (1) steht x² + ${bb} = ${c}. Mit welcher Rechnung kommt x² allein?`, why: `Aus x² + ${bb} = ${c} folgt x² = ${c} − ${bb} = ${a}, nicht ${c} + ${bb} = ${m * m}.` });
  }
  const variant = randInt(rng, 0, 1);
  const rows: [string, string][] = variant === 0
    ? [start, ...mid, ["x", tn(n)], ["L", lSet([n])]]
    : [start, ...mid, ["x", oder(n)], ["L", lSet([n])]];
  const bad = variant === 0 ? rows.length - 2 : rows.length - 1;
  const fix: Fix = variant === 0 ? { kind: "wurzel", line: bad + 1, pos: n, neg: -n } : { kind: "solset" };
  return fehlerTask(rng, {
    rows, bad, a, fix,
    hint: `Rechne die letzten beiden Zeilen nach. Stehen dort beide Lösungen von x² = ${a}?`,
    why: `Aus x² = ${a} folgt x = ${n} oder x = −${n}, denn auch (−${n})² = ${a}. ${variant === 0 ? "In der Zeile mit x = " + n + " fehlt die negative Lösung." : "In der Lösungsmenge fehlt die negative Lösung."}`,
  });
}

function fehler2(_l: Level, rng: Rng): Draft {
  const kind = randInt(rng, 0, 2);
  const n = randInt(rng, 2, 9);
  const ok = rng() < CORRECT_SHARE;
  if (kind === 0) {
    const b = randInt(rng, n * n + 1, n * n + 30), c = b - n * n;
    if (ok) {
      const rows: [string, string][] = [[`x^2 + ${b}`, tn(c)], ["x^2", tn(-n * n)], ["L", lSet([])]];
      return fehlerTask(rng, { rows, bad: -1, a: -n * n, fix: { kind: "solset" }, hint: `In der letzten Zeile steht x² = ${fd(-n * n)}. Kann ein Quadrat negativ werden?`, why: `Alles richtig: Kein Quadrat ist negativ, also hat x² = −${n * n} keine Lösung.` });
    }
    const rows: [string, string][] = [[`x^2 + ${b}`, tn(c)], ["x^2", tn(-n * n)], ["x", tn(-n)], ["L", lSet([-n])]];
    return fehlerTask(rng, { rows, bad: 2, a: -n * n, fix: { kind: "negativ", rhs: -n * n, n }, hint: `Prüfe die Zeilen der Reihe nach: Folgt jede aus der vorherigen? Beachte, was bei x² = ${fd(-n * n)} überhaupt möglich ist.`, why: `(−${n})² = ${n * n}, nicht −${n * n}. Kein Quadrat ist negativ, also hat x² = −${n * n} keine Lösung.` });
  }
  if (kind === 1) {
    const p = randInt(rng, 2, 9), b = randInt(rng, 1, 20);
    const rows: [string, string][] = [[`${p}x^2 + ${b}`, tn(b)], [`${p}x^2`, "0"], ["x^2", "0"], ["L", lSet(ok ? [0] : [])]];
    return fehlerTask(rng, { rows, bad: ok ? -1 : 3, a: 0, fix: { kind: "solset" }, hint: "In der Gleichung steht x² = 0. Welche Zahl ergibt mit sich selbst 0?", why: ok ? "Alles richtig: 0² = 0, also L = {0}." : "0² = 0 – die Gleichung x² = 0 hat genau die Lösung 0." });
  }
  const m = 2 * randInt(rng, 2, 9), a = m * m, sub = randInt(rng, 1, 20);
  const xs = ok ? m : a / 2;
  const rows: [string, string][] = [[`x^2 - ${sub}`, tn(a - sub)], ["x^2", tn(a)], ["x", `${tn(xs)} \\text{ oder } x = ${tn(-xs)}`], ["L", lSet([-xs, xs])]];
  const fix: Fix = ok ? { kind: "solset" } : { kind: "wurzel", line: 3, pos: m, neg: -m };
  return fehlerTask(rng, { rows, bad: ok ? -1 : 2, a, fix, hint: `Quadriere ${fd(xs)} und vergleiche das Ergebnis mit ${a}.`, why: ok ? `Alles richtig: ${m}² = ${a}.` : `Die Wurzel ist nicht die Hälfte: ${fd(a / 2)}² = ${fd(a * a / 4)}. Richtig ist ${m}² = ${a}.` });
}

const TRIPLES: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [15, 20, 25], [4, 3, 5], [8, 6, 10], [12, 5, 13], [15, 8, 17], [12, 9, 15], [16, 12, 20], [24, 7, 25], [20, 15, 25], [20, 21, 29], [21, 20, 29]];

function fehler3(_l: Level, rng: Rng): Draft {
  if (rng() < CORRECT_SHARE) {
    // fehlerfrei, auch ohne pythagoreisches Tripel
    const x = randInt(rng, 2, 15), d = randInt(rng, 2, 60), e = x * x + d;
    const rows: [string, string][] = [[`x^2 + ${d}`, tn(e)], ["x^2", `${e} - ${d}`], ["x^2", tn(x * x)], ["L", lSet([-x, x])]];
    return fehlerTask(rng, { rows, bad: -1, a: x * x, fix: { kind: "solset" }, hint: `Rechne die Zeilen nach: Steht vor dem Wurzelziehen x² = ${x * x} da?`, why: `Alles richtig: x² = ${e} − ${d} = ${x * x}, also x = ${x} oder x = −${x}.` });
  }
  const [x, b, c] = pick(rng, TRIPLES);
  const kind = randInt(rng, 0, 2);
  const wrongX = c - b;
  if (kind === 0) {
    const rows: [string, string][] = [[`x^2 + ${b * b}`, tn(c * c)], [`x + ${b}`, tn(c)], ["x", tn(wrongX)], ["L", lSet([wrongX])]];
    return fehlerTask(rng, { rows, bad: 1, a: x * x, fix: { kind: "umform", line: 2, answer: x * x }, hint: `Prüfe Zeile für Zeile: Wie kommt man aus x² + ${b * b} = ${c * c} zur nächsten Zeile? Welche Umformung ist erlaubt?`, why: `Aus x² + ${b * b} = ${c * c} folgt nicht x + ${b} = ${c}: Die Wurzel einer Summe ist nicht die Summe der Wurzeln. Richtig: x² = ${c * c} − ${b * b} = ${x * x}.` });
  }
  if (kind === 1) {
    const rows: [string, string][] = [["x^2", `${c * c} - ${b * b}`], ["x", `${c} - ${b}`], ["x", tn(wrongX)], ["L", lSet([wrongX])]];
    return fehlerTask(rng, { rows, bad: 1, a: x * x, fix: { kind: "wurzel", line: 2, pos: x, neg: -x }, hint: `Auf der rechten Seite steht ${c * c} − ${b * b}. Was ergibt das, bevor du die Wurzel ziehst?`, why: `√(${c * c} − ${b * b}) ist nicht ${c} − ${b}. Erst rechnen: x² = ${x * x}.` });
  }
  const rows: [string, string][] = [[`x^2 + ${b * b}`, tn(c * c)], ["x^2", `${c * c} - ${b * b}`], ["x", `${c} - ${b}`], ["L", lSet([wrongX])]];
  return fehlerTask(rng, { rows, bad: 2, a: x * x, fix: { kind: "wurzel", line: 3, pos: x, neg: -x }, hint: `Rechne zuerst ${c * c} − ${b * b} aus. Zieh danach die Wurzel.`, why: `√(${c * c} − ${b * b}) ist nicht ${c} − ${b}. Erst rechnen: x² = ${x * x}.` });
}

// qgl-rein-sachaufgabe ----------------------------------------------------------------

const SQ_SACH: SqCtx[] = [
  { what: "Ein quadratisches Grundstück", unit: "m", lo: 15, hi: 40, ctx: "grundstueck" },
  { what: "Ein quadratischer Raum", unit: "m", lo: 3, hi: 7, ctx: "raum" },
  { what: "Eine quadratische Tischplatte", unit: "dm", lo: 6, hi: 12, ctx: "tischplatte" },
  { what: "Eine quadratische Glasscheibe", unit: "cm", lo: 30, hi: 80, ctx: "glas" },
  { what: "Ein quadratischer Sandkasten", unit: "m", lo: 2, hi: 4, ctx: "sandkasten" },
  { what: "Eine quadratische Wiese", unit: "m", lo: 10, hi: 30, ctx: "wiese" },
  { what: "Ein quadratisches Sofakissen", unit: "cm", lo: 35, hi: 60, ctx: "kissen" },
  { what: "Eine quadratische Kachel", unit: "cm", lo: 10, hi: 30, ctx: "kachel" },
  { what: "Ein quadratisches Fenster", unit: "dm", lo: 5, hi: 15, ctx: "fenster" },
  { what: "Ein quadratisches Bild", unit: "cm", lo: 10, hi: 20, ctx: "bild" },
  { what: "Ein quadratischer Pool", unit: "m", lo: 3, hi: 8, ctx: "pool" },
  { what: "Ein quadratisches Blumenbeet", unit: "m", lo: 2, hi: 6, ctx: "blumenbeet" },
  { what: "Ein quadratisches Poster", unit: "cm", lo: 20, hi: 60, ctx: "poster" },
];

function sach1(_l: Level, rng: Rng): Draft {
  const c = pick(rng, SQ_SACH);
  const s = easySide(rng, c);
  const A = s * s;
  return {
    context: c.ctx,
    intro: [text(`${c.what} hat den Flächeninhalt ${fd(A)} ${c.unit}². Für die Seitenlänge ¤x¤ gilt ¤x^2 = ${tn(A)}¤.`)],
    steps: [
      stepW("Löse die Gleichung.", [mt(`x^2 = ${tn(A)}`), solset(A)], `Welche Zahl ergibt quadriert ${A}? Welche davon kann eine Länge sein?`, lText(solsOf(A)), solWorked(A)),
      { ...stepW("Wie lang ist eine Seite?", [text("Seitenlänge: ", num(s, { signed: true, unit: c.unit, mistakes: [{ value: -s, message: "Eine Länge ist nie negativ – diese Lösung passt nicht zur Situation." }] }))],
        `Eine Länge ist nicht negativ, deshalb fällt bei x² = ${A} eine Lösung weg. Welche bleibt?`, `Längen sind positiv, also ist die Seite ${s} ${c.unit} lang; −${s} passt nicht zur Situation.`, [
          wl("Beide Lösungen ansehen", `Die Gleichung hat zwei Lösungen: ${s} und −${s}. Doch nicht jede Lösung der Gleichung passt zur Aufgabe.`, `x = ${s}`, `x = −${s}`),
          wl("Zur Situation prüfen", `x ist die Seitenlänge, und eine Länge ist nie negativ. Also bleibt nur die positive Lösung.`, `x = ${s} ${c.unit}`),
          wl("Probe", "Setze in die Flächenformel ein.", `${s} ${c.unit} · ${s} ${c.unit} = ${fd(A)} ${c.unit}²`),
        ]), hintRetry: `Quadriere die positive Lösung: Sie muss ${fd(A)} ergeben. Die negative Lösung fällt weg, weil eine Länge nie negativ ist.` },
    ],
  };
}

const FALL: { t: string; lo: number; hi: number; ctx: string }[] = [
  { t: "Ein Apfel fällt vom Baum", lo: 5, hi: 12, ctx: "apfel" },
  { t: "Ein Schlüssel fällt vom Balkon", lo: 10, hi: 20, ctx: "balkon" },
  { t: "Ein Stein fällt von einer Brücke ins Wasser", lo: 15, hi: 30, ctx: "bruecke" },
  { t: "Eine Klippenspringerin springt von einer Klippe", lo: 15, hi: 28, ctx: "klippe" },
  { t: "Ein Ball fällt von einem Aussichtsturm", lo: 20, hi: 40, ctx: "turm" },
  { t: "Ein Kiesel fällt in einen Brunnenschacht", lo: 10, hi: 25, ctx: "brunnen" },
  { t: "Im Freizeitpark fällt eine Gondel im Freifallturm", lo: 20, hi: 35, ctx: "freifall" },
  { t: "Ein Tropfen fällt von der Dachrinne", lo: 7, hi: 15, ctx: "dach" },
  { t: "Ein Tannenzapfen fällt von einer hohen Fichte", lo: 10, hi: 22, ctx: "zapfen" },
];

/**
 * Sachskizze zum freien Fall (F093): Balkon bzw. Brücke, Fallstrecke maßstäblich mit ihrem Maß, die Zeit nur als t am Pfeil –
 * keine Gleichung, kein Ergebnis. Nur wo die Szene passt (Balkon, Brücke).
 */
function fallScene(ctx: string, s: number): Content[] {
  if (ctx !== "balkon" && ctx !== "bruecke") return [];
  return [keyless(fall({ scene: ctx === "balkon" ? "balcony" : "bridge", object: ctx === "balkon" ? "key" : "stone", height: `${fd(s)} m` }))];
}

function sach2(_l: Level, rng: Rng): Draft {
  const c = pick(rng, FALL);
  const t = randInt(rng, c.lo, c.hi) / 10;
  const s = cl(5 * t * t);
  return {
    context: c.ctx,
    intro: [text(`${c.t}: Die Fallstrecke beträgt ${fd(s)} m. Für die Fallzeit ¤t¤ (in s) gilt ungefähr ¤5 \\cdot t^2 = ${tn(s)}¤.`), ...fallScene(c.ctx, s)],
    steps: [stepW("Berechne die Fallzeit.", [
      mb().t(`5t^2 = ${tn(s)} \\quad\\Rightarrow\\quad t^2 = `).gap(num(t * t, { decimal: true, mistakes: [{ value: s * 5, message: "Teile durch 5, statt malzunehmen." }] })).done(),
      text("Fallzeit: t = ", num(t, { unit: "s", decimal: true, mistakes: [{ value: t * t, message: "Das ist t² – zieh noch die Wurzel." }, { value: -t, message: "Eine Zeit ist hier nicht negativ." }, { value: s / 10, message: "Teile durch 5 und zieh dann die Wurzel." }] })),
    ], `In 5t² = ${fd(s)} wird t² mit 5 malgenommen. Welche Rechnung stellt t² allein?`, `t² = ${fd(s)} : 5 = ${fd(t * t)} s²; t = √(${fd(t * t)} s²) = ${fd(t)} s (−${fd(t)} s passt nicht zur Zeit)`, [
      wl("t² allein stellen", `In der Gleichung wird ¤t^2¤ mit 5 malgenommen. Also teilst du beide Seiten durch 5.`, `5t² = ${fd(s)}`, `t² = ${fd(s)} : 5 = ${fd(t * t)}`),
      wl("Wurzel ziehen", `Die Gleichung hat zwei Lösungen, ${fd(t)} und −${fd(t)}. Eine Zeit ist hier nicht negativ, also gilt nur die positive Lösung.`, `t = √${fd(t * t)} = ${fd(t)}`, `t = ${fd(t)} s`),
      wl("Probe", "Setze die Zeit in die Formel ein.", `5 · ${fd(t)}² = 5 · ${fd(t * t)} = ${fd(s)}`),
    ])],
  };
}

const CIRC: { t: string; unit: "cm" | "m"; rlo: number; rhi: number; ctx: string }[] = [
  { t: "Eine runde Pizza", unit: "cm", rlo: 12, rhi: 20, ctx: "pizza" },
  { t: "Ein rundes Zifferblatt einer Bahnhofsuhr", unit: "cm", rlo: 20, rhi: 40, ctx: "uhr" },
  { t: "Ein runder Teller", unit: "cm", rlo: 10, rhi: 15, ctx: "teller" },
  { t: "Ein rundes Trampolin", unit: "m", rlo: 1.5, rhi: 2.5, ctx: "trampolin" },
  { t: "Ein rundes Planschbecken", unit: "m", rlo: 1, rhi: 2, ctx: "becken" },
  { t: "Die Mittelinsel eines Kreisverkehrs", unit: "m", rlo: 6, rhi: 15, ctx: "kreisverkehr" },
  { t: "Ein rundes Blumenbeet", unit: "m", rlo: 1, rhi: 3, ctx: "beet" },
  { t: "Eine runde Tischplatte", unit: "m", rlo: 0.4, rhi: 0.8, ctx: "tisch" },
  { t: "Ein runder Brunnen", unit: "m", rlo: 1.5, rhi: 4, ctx: "brunnen" },
];

function sach3(_l: Level, rng: Rng): Draft {
  const c = pick(rng, CIRC);
  const r0 = c.rlo + rng() * (c.rhi - c.rlo);
  const A = c.unit === "cm" ? Math.round(Math.PI * r0 * r0) : rd(Math.PI * r0 * r0, 1);
  const r = Math.sqrt(A / Math.PI);
  const d = c.unit === "cm" ? 1 : 2;
  return {
    context: c.ctx,
    intro: [text(`${c.t} hat den Flächeninhalt ${fd(A)} ${c.unit}².`)],
    steps: [{ ...stepW(`Berechne den Radius ${c.unit === "cm" ? "auf mm" : "auf cm"} genau.`, [
      mb().t(`\\pi \\cdot r^2 = ${tn(A)}`).done(),
      text("Radius: r ≈ ", num(r, { unit: c.unit, round: d, roundLabel: c.unit === "cm" ? "auf mm genau" : "auf cm genau", mistakes: [
        // Fehlerwerte gerundet wie die Eingabe (sonst greifen sie bei gerundeter Eingabe nicht)
        { value: rd(A / Math.PI, d), message: "Das ist r² – zieh noch die Wurzel." },
        { value: rd(Math.sqrt(A), d), message: "Teile zuerst durch π." },
        { value: rd(A / (2 * Math.PI), d), message: "Der Flächeninhalt ist π · r², nicht 2 · π · r." },
      ] })),
    ], `In π · r² = ${fd(A)} ${c.unit}² steht r² noch nicht allein. Mit welcher Rechnung bekommst du r² allein?`, `r² = ${fd(A)} ${c.unit}² : π ≈ ${fr(A / Math.PI, 2)} ${c.unit}²; r = √(${fr(A / Math.PI, 2)} ${c.unit}²) ≈ ${fr(r, d)} ${c.unit}`, [
      wl("Formel aufstellen", "Der Flächeninhalt eines Kreises ist π mal Radius mal Radius.", `π · r² = ${fd(A)} ${c.unit}²`),
      wl("r² allein stellen", "Mit π wurde malgenommen, also teilst du beide Seiten durch π. Rechne mit dem Taschenrechner und runde noch nicht.", `r² = ${fd(A)} ${c.unit}² : π = ${fr(A / Math.PI, 4)} ${c.unit}²`),
      wl("Wurzel ziehen", "Der Radius ist eine Länge, also nimmst du nur die positive Wurzel. Runde erst am Ende.", `r = √(${fr(A / Math.PI, 4)} ${c.unit}²) = ${fr(r, 4)} ${c.unit}`),
      wl("Runden", `Gefragt ist der Radius ${c.unit === "cm" ? "auf mm" : "auf cm"} genau, also ${d === 1 ? "eine" : "zwei"} Nachkommastelle${d === 1 ? "" : "n"} in ${c.unit}.`, `r ≈ ${fr(r, d)} ${c.unit}`),
    ]), hintRetry: `Teile ${fd(A)} durch π: ${fd(A)} : π ≈ ${fr(A / Math.PI, 2)}. Danach ziehst du die Wurzel und rundest.` }],
  };
}

export const k9Section1: BlockDef[] = [
  blk("wurzel-quadrieren", byLevel(quadrieren1, quadrieren2, quadrieren3)),
  blk("wurzel-kopf", byLevel(kopf1, kopf2, kopf3)),
  blk("wurzel-zwischen", byLevel((_l, rng) => zwischenInt(rng, 2, 99, 2), (_l, rng) => zwischenInt(rng, 101, 500, 2), zwischen3)),
  blk("wurzel-ordnen", byLevel(ordnen1, ordnen2, ordnen3)),
  blk("wurzel-definiert", byLevel(definiert1, definiert2, definiert3)),
  blk("wurzel-umkehr", byLevel(umkehr1, umkehr2, umkehr3)),
  blk("wurzel-seitenlaenge", byLevel(seite1, seite2, seite3)),
  blk("qgl-rein-loesen", byLevel(loesen1, loesen2, loesen3)),
  blk("qgl-rein-umformen", byLevel(umformen1, umformen2, umformen3)),
  blk("qgl-rein-anzahl", byLevel(anzahl1, anzahl2, anzahl3)),
  blk("qgl-rein-fehler", byLevel(fehler1, fehler2, fehler3)),
  blk("qgl-rein-sachaufgabe", byLevel(sach1, sach2, sach3)),
];

// ===========================================================================
// 1.3 Rechnen mit Quadratwurzeln

// wurzel-produkt ----------------------------------------------------------------------

/** √a ∘ √b = √☐ = ☐ */
function prodLine(lhs: string, rad: number, res: number, decimal: boolean, sumWrong?: number) {
  const b = mb().t(`${lhs} = \\sqrt{`).gap(num(rad, { decimal, mistakes: sumWrong === undefined ? [] : [{ value: sumWrong, message: "Beim Malnehmen werden die Zahlen unter der Wurzel malgenommen, nicht addiert." }] }))
    .t("} = ").gap(num(res, { decimal, mistakes: [{ value: rad, message: "Das ist die Zahl unter der Wurzel – zieh noch die Wurzel." }, ...(rad % 2 === 0 ? [{ value: rad / 2, message: "Die Wurzel ist nicht die Hälfte." }] : [])] }));
  return b.done();
}

function produkt1(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => {
    for (;;) {
      const k = pick(rng, [2, 3, 5, 6, 7, 10, 11]);
      const [p, q] = sample(rng, [1, 2, 3, 4], 2);
      if (k * p * q <= 20) return [k * p * p, k * q * q, k * p * q] as [number, number, number];
    }
  }, (x) => x.join());
  return {
    steps: [stepW("Fasse zu einer Wurzel zusammen und berechne.", items.map(([a, b, r]) => prodLine(`${sq(a)}\\cdot${sq(b)}`, a * b, r, false, a + b)),
      `Was ergibt ${items[0][0]} · ${items[0][1]}? Ist diese Zahl eine Quadratzahl?`, items.map(([a, b, r]) => `√${a} · √${b} = √(${a} · ${b}) = √${a * b} = ${r}`).join("; ") + " (Wurzelgesetz √a · √b = √(a · b))",
      items.flatMap(([a, b, r]) => [
        wl(`√${a} · √${b} zusammenfassen`, "Das Wurzelgesetz sagt: Zwei Wurzeln werden malgenommen, indem man die Zahlen unter der Wurzel malnimmt und eine gemeinsame Wurzel schreibt.", `√${a} · √${b} = √(${a} · ${b}) = √${a * b}`),
        wl(`√${a * b} ziehen`, `Jetzt ist die Zahl unter der Wurzel eine Quadratzahl, denn ${r} · ${r} = ${a * b}.`, `${r}² = ${a * b}`, `√${a * b} = ${r}`),
      ]))],
  };
}

function produkt2(_l: Level, rng: Rng): Draft {
  const quot = () => {
    const b = pick(rng, [2, 3, 5, 6, 7, 10, 11]), n = randInt(rng, 2, 9);
    const a = b * n * n;
    const lhs = rng() < 0.5 ? `${sq(a)} : ${sq(b)}` : `\\frac{${sq(a)}}{${sq(b)}}`;
    return { lhs, rad: n * n, res: n, show: `√${a} : √${b} = √${n * n} = ${n}`, dec: false, a: fd(a), b: String(b), op: ":", n };
  };
  const decP = () => {
    const [m, f] = pick(rng, [[2, 5], [5, 2], [1, 10]] as [number, number][]);
    const n = randInt(rng, 2, 9);
    const a = m / 10, b = f * n * n;
    return { lhs: `${sq(a)}\\cdot${sq(b)}`, rad: n * n, res: n, show: `√${fd(a)} · √${b} = √${n * n} = ${n}`, dec: true, a: fd(a), b: String(b), op: "·", n };
  };
  const items = distinctN(2, () => (rng() < 0.6 ? quot() : decP()), (x) => x.lhs);
  const decimal = items.some((i) => i.dec);
  return {
    steps: [stepW("Fasse zu einer Wurzel zusammen und berechne.", items.map((i) => prodLine(i.lhs, i.rad, i.res, decimal)),
      `Bei √${items[0].a} ${items[0].op} √${items[0].b} kommt ${items[0].op === ":" ? "der Quotient" : "das Produkt"} der Zahlen unter eine Wurzel. Welche Zahl steht dann unter der Wurzel?`, items.map((i) => i.show).join("; "),
      items.flatMap((i) => [
        wl(`√${i.a} ${i.op} √${i.b} zusammenfassen`, i.op === ":" ? "Auch beim Teilen gilt das Wurzelgesetz: Der Quotient der Zahlen kommt unter eine gemeinsame Wurzel." : "Beim Malnehmen kommt das Produkt der Zahlen unter eine gemeinsame Wurzel.", i.op === ":" ? `√${i.a} : √${i.b} = √(${i.a} : ${i.b}) = √${i.rad}` : `√${i.a} · √${i.b} = √(${i.a} · ${i.b}) = √${i.rad}`),
        wl(`√${i.rad} ziehen`, `Die Zahl unter der Wurzel ist eine Quadratzahl: ${i.n} · ${i.n} = ${i.rad}.`, `√${i.rad} = ${i.n}`),
      ]))],
  };
}

function produkt3(_l: Level, rng: Rng): Draft {
  const [k1, k2] = sample(rng, [2, 3, 5, 6, 7, 10], 2);
  const s = k1 * k2 <= 30 ? pick(rng, [1, 1, 2]) : 1;
  const k3 = k1 * k2 * s * s;
  const three = shuffle(rng, [k1, k2, k3]);
  const r3 = k1 * k2 * s;
  const [p, q] = (() => { for (;;) { const qq = randInt(rng, 2, 7), pp = randInt(rng, 1, qq - 1); if (gcd(pp, qq) === 1) return [pp, qq]; } })();
  const n = randInt(rng, 1, 4);
  const bb = p * q * n * n;
  const frLhs = rng() < 0.5 ? `\\sqrt{\\frac{${p}}{${q}}}\\cdot${sq(bb)}` : `${sq(bb)}\\cdot\\sqrt{\\frac{${p}}{${q}}}`;
  const zk = pick(rng, [2, 3, 5, 6, 7, 10]);
  const zr = (() => { for (;;) { const rr = pick(rng, [6, 8, 10, 12, 14, 15, 18, 20, 21, 24, 28, 30]); if ((rr * rr) % zk === 0) return rr; } })();
  const zx = (zr * zr) / zk;
  return {
    steps: [
      { ...stepW("Fasse zu einer Wurzel zusammen und berechne.", [
        prodLine(three.map((x) => sq(x)).join("\\cdot"), r3 * r3, r3, false, k1 + k2 + k3),
        prodLine(frLhs, p * p * n * n, p * n, false),
      ], `Bei √${three[0]} · √${three[1]} · √${three[2]} kommen alle drei Zahlen unter eine Wurzel. Beim Bruch geht es genauso: Beide Faktoren kommen unter eine Wurzel.`,
      `√${three.join(" · √")} = √${r3 * r3} = ${r3}; √(${p}/${q}) · √${bb} = √(${p} · ${bb} / ${q}) = √${p * p * n * n} = ${p * n}`,
      [
        wl("Drei Wurzeln zusammenfassen", "Das Wurzelgesetz gilt auch für mehr als zwei Faktoren: Alle Zahlen kommen unter eine gemeinsame Wurzel.", `√${three[0]} · √${three[1]} · √${three[2]} = √(${three[0]} · ${three[1]} · ${three[2]})`, `= √${three[0] * three[1] * three[2]}`),
        wl("Wurzel ziehen", `Das Produkt ist eine Quadratzahl: ${r3} · ${r3} = ${r3 * r3}.`, `√${r3 * r3} = ${r3}`),
        wl("Bruch: zusammenfassen", `Auch hier kommt alles unter eine Wurzel: Der Bruch ${p}/${q} wird mit ${bb} malgenommen.`, `√(${p}/${q}) · √${bb} = √(${p}/${q} · ${bb}) = √(${p} · ${bb} / ${q})`),
        wl("Bruch: kürzen", `Kürze vor dem Ausrechnen: ${bb} geteilt durch ${q} ist ${p * n * n}.`, `${p} · ${bb} / ${q} = ${p} · ${p * n * n} = ${p * p * n * n}`),
        wl("Bruch: Wurzel ziehen", `${p * p * n * n} ist eine Quadratzahl.`, `√${p * p * n * n} = ${p * n}`),
            ]), hintRetry: `Beim Bruch kannst du vor dem Ausrechnen kürzen: Rechne ${bb} : ${q}.` },
      { ...stepW("Ergänze die Zahl unter der Wurzel.", [
        mb().t(`\\sqrt{${zk}}\\cdot\\sqrt{`).gap(num(zx)).t(`} = ${zr}`).done(),
      ], `Rechts steht ${zr} ohne Wurzel. Als Wurzel welcher Zahl kannst du ${zr} schreiben?`, `√${zk} · √${zx} = √(${zk} · ${zx}) = √${zr * zr} = ${zr}`, [
        wl("Rechte Seite als Wurzel", `Schreibe ${zr} als Wurzel, damit auf beiden Seiten eine Wurzel steht: ${zr} = √(${zr}²).`, `${zr} = √${zr * zr}`),
        wl("Linke Seite zusammenfassen", "Links kommt das Produkt unter eine Wurzel.", `√${zk} · √${zx} = √(${zk} · ${zx})`),
        wl("Gesuchte Zahl berechnen", `Unter beiden Wurzeln muss dieselbe Zahl stehen: ${zk} mal die gesuchte Zahl ist ${zr * zr}. Die gesuchte Zahl erhältst du durch Teilen.`, `${zk} · x = ${zr * zr}`, `x = ${zr * zr} : ${zk} = ${zx}`),
      ]), hintRetry: `Quadriere die rechte Seite: ${zr} · ${zr} = ${zr * zr}. Das ist das Produkt beider Zahlen unter den Wurzeln, also ${zk} mal die gesuchte Zahl.` },
    ],
  };
}

// wurzel-trennen ----------------------------------------------------------------------

function trennen1(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2), (x) => x.join());
  const lines = items.map(([p, q]) => mb().t(`${sq(`${p * p}\\cdot ${q * q}`)} = `)
    .gap(num(p, { mistakes: [{ value: p * p, message: "Zieh aus jedem Faktor die Wurzel." }] })).t("\\cdot")
    .gap(num(q, { mistakes: [{ value: q * q, message: "Zieh aus jedem Faktor die Wurzel." }] })).t(" = ")
    .gap(num(p * q, { mistakes: [{ value: p * p * q * q, message: "Zieh die Wurzeln, bevor du malnimmst." }] })).done());
  return { steps: [stepW("Zieh die Wurzel aus jedem Faktor und rechne dann.", lines, `Unter der Wurzel steht das Produkt ${items[0][0] * items[0][0]} · ${items[0][1] * items[0][1]}. Welche Wurzel gehört zu jedem Faktor?`,
    items.map(([p, q]) => `√(${p * p} · ${q * q}) = √${p * p} · √${q * q} = ${p} · ${q} = ${p * q}`).join("; ") + " (Wurzelgesetz √(a · b) = √a · √b)",
    items.flatMap(([p, q]) => [
      wl("Wurzel trennen", "Das Wurzelgesetz sagt: Die Wurzel aus einem Produkt ist das Produkt der Wurzeln. Du darfst also jeden Faktor einzeln behandeln.", `√(${p * p} · ${q * q}) = √${p * p} · √${q * q}`),
      wl("Jede Wurzel ziehen", `${p * p} = ${p}² und ${q * q} = ${q}².`, `√${p * p} = ${p}`, `√${q * q} = ${q}`),
      wl("Multiplizieren", "Zum Schluss nimmst du die Ergebnisse mal.", `${p} · ${q} = ${p * q}`),
    ]))] };
}

function trennen2(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => { for (;;) { const q = randInt(rng, 2, 15), p = randInt(rng, 1, 15); if (p !== q && gcd(p, q) === 1) return [p, q]; } }, (x) => x.join());
  const lines = items.map(([p, q]) => mb().t(`\\sqrt{\\frac{${p * p}}{${q * q}}} = \\frac{`)
    .gap(num(p, { mistakes: [{ value: p * p, message: "Zieh auch aus dem Zähler die Wurzel." }] })).t("}{")
    .gap(num(q, { mistakes: [{ value: q * q, message: "Zieh auch aus dem Nenner die Wurzel." }] })).t("}").done());
  return { steps: [stepW("Zieh die Wurzel aus Zähler und Nenner einzeln.", lines, `Im Bruch unter der Wurzel stehen ${items[0][0] * items[0][0]} und ${items[0][1] * items[0][1]}. Welche Wurzeln haben diese beiden Zahlen?`, items.map(([p, q]) => `√(${p * p}/${q * q}) = √${p * p} / √${q * q} = ${p}/${q}`).join("; "),
    items.flatMap(([p, q]) => [
      wl("Wurzel trennen", "Das Wurzelgesetz gilt auch fürs Teilen: Die Wurzel aus einem Bruch ist die Wurzel aus dem Zähler geteilt durch die Wurzel aus dem Nenner.", `√(${p * p}/${q * q}) = √${p * p} / √${q * q}`),
      wl("Jede Wurzel ziehen", `${p * p} = ${p}² und ${q * q} = ${q}².`, `√${p * p} = ${p}`, `√${q * q} = ${q}`, `√(${p * p}/${q * q}) = ${p}/${q}`),
    ]))] };
}

function trennen3(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => { const p = pick(rng, [2, 3, 4, 5, 10]); for (;;) { const q = randInt(rng, 6, 15); if (q !== p && q % p !== 0) return [p, q]; } }, (x) => x.join());
  const lines = items.map(([p, q]) => mb().t(`${sq(p * p * q * q)} = \\sqrt{${p * p}\\cdot `)
    .gap(num(q * q, { mistakes: [{ value: q, message: `Welche Zahl ergibt mit ${p * p} malgenommen ${fd(p * p * q * q)}?` }] })).t(`} = ${p}\\cdot `)
    .gap(num(q, { mistakes: [{ value: q * q, message: "Zieh aus diesem Faktor noch die Wurzel." }] })).t(" = ")
    .gap(num(p * q)).done());
  const [p0, q0] = items[0];
  const stmts: Stmt[] = [
    { tex: `${sq(`${p0 * p0}\\cdot ${q0 * q0}`)} = ${sq(p0 * p0)}\\cdot ${q0 * q0}`, ok: false,
      why: `Auf der rechten Seite fehlt die Wurzel um ${p0 * p0}: ${p0} · ${q0 * q0} = ${p0 * q0 * q0} ≠ ${p0 * q0}.` },
    { tex: `${sq(`${p0 * p0}\\cdot ${q0 * q0}`)} = ${sq(p0 * p0)}\\cdot${sq(q0 * q0)}`, ok: true,
      why: `Beide Seiten ergeben ${p0 * q0}.` },
  ];
  return {
    steps: [
      stepW("Zerlege die Zahl unter der Wurzel und zieh die Wurzel.", lines, `In ${fd(items[0][0] * items[0][0] * items[0][1] * items[0][1])} stecken zwei Quadratzahlen. Zerlege die Zahl in ihre beiden quadratischen Faktoren.`,
        items.map(([p, q]) => `${fd(p * p * q * q)} = ${p * p} · ${q * q}, √${fd(p * p * q * q)} = ${p} · ${q} = ${p * q}`).join("; "),
        items.flatMap(([p, q]) => [
          wl("Zahl zerlegen", `Teile ${fd(p * p * q * q)} durch ${p * p}, um den zweiten Faktor zu finden. ${p * p} ist die Quadratzahl ${p}².`, `${fd(p * p * q * q)} : ${p * p} = ${q * q}`, `√${fd(p * p * q * q)} = √(${p * p} · ${q * q})`),
          wl("Wurzel ziehen", `Ziehe aus beiden Faktoren einzeln die Wurzel: ${p * p} = ${p}² und ${q * q} = ${q}².`, `√(${p * p} · ${q * q}) = ${p} · ${q} = ${p * q}`),
        ])),
      { ...stepW("Stimmen die Aussagen?", [stmtTable(stmts)], `Setze ${p0 * p0} und ${q0 * q0} in beide Aussagen ein und rechne links und rechts getrennt.`, stmts.map((r) => `${r.ok ? "wahr" : "falsch"}: ${r.why}`).join(" "), stmtWorked(stmts)), hintRetry: `Rechne die linke Seite aus: √(${p0 * p0} · ${q0 * q0}) = ${p0} · ${q0} = ${p0 * q0}. Vergleiche mit der rechten Seite.` },
    ],
  };
}

// wurzel-summe-regel ------------------------------------------------------------------

interface Stmt { tex: string; ok: boolean; why: string }
function stmtTable(rows: Stmt[]): Content {
  return { t: "table", head: [["Gleichung"], ["stimmt?"]], rows: rows.map((r) => [[`$${r.tex}$`], [sel(WF, r.ok ? 0 : 1, { [r.ok ? 1 : 0]: r.why })]]) };
}
function mixOk(rng: Rng, pool: Stmt[], n: number): Stmt[] {
  // in etwa 12 % der Aufgaben sind alle Aussagen wahr bzw. alle falsch (sonst verrät das Muster die letzte Zeile)
  if (rng() < 0.12) {
    const flag = rng() < 0.5;
    const same = pool.filter((x) => x.ok === flag);
    if (same.length >= n) return sample(rng, same, n);
  }
  for (;;) { const s = sample(rng, pool, n); if (s.some((x) => x.ok) && s.some((x) => !x.ok)) return s; }
}

/** Lösungsweg für „Stimmt die Aussage?“-Tabellen: je Aussage eine Zeile mit der Begründung */
function stmtWorked(rows: Stmt[], how = "Rechne beide Seiten einzeln aus und vergleiche."): WorkedLine[] {
  return rows.map((r, i) => wl(`Aussage ${i + 1} prüfen`, `${how} $${r.tex}$: ${r.why} Die Aussage ist also ${r.ok ? "wahr" : "falsch"}.`));
}

function regel1(_l: Level, rng: Rng): Draft {
  const [x, y, z] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 6, 10], [4, 3, 5], [12, 5, 13]]);
  const [p, q] = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 2);
  const pool: Stmt[] = [
    { tex: `${sq(x * x)} + ${sq(y * y)} = ${sq(z * z)}`, ok: false, why: `Links: ${x} + ${y} = ${x + y}, rechts: ${z}.` },
    { tex: `${sq(`${p * p}\\cdot ${q * q}`)} = ${sq(p * p)}\\cdot${sq(q * q)}`, ok: true, why: `Beide Seiten ergeben ${p * q}.` },
    { tex: `${sq(`\\frac{${p * p}}{${q * q}}`)} = \\frac{${sq(p * p)}}{${sq(q * q)}}`, ok: true, why: `Beide Seiten ergeben ${p / gcd(p, q)}/${q / gcd(p, q)}.` },
    { tex: `${sq(z * z)} - ${sq(y * y)} = ${sq(x * x)}`, ok: false, why: `Links: ${z} − ${y} = ${z - y}, rechts: ${x}.` },
    { tex: `${sq(`${p * p} + ${q * q}`)} = ${p} + ${q}`, ok: false, why: `Links steht √${p * p + q * q}, rechts ${p + q} – und ${p + q}² = ${(p + q) ** 2}.` },
    { tex: `${sq(p * p)}\\cdot${sq(q * q)} = ${p * q}`, ok: true, why: `${p} · ${q} = ${p * q}.` },
  ];
  const rows = mixOk(rng, pool, 3);
  return { steps: [stepW("Rechne beide Seiten aus. Stimmt die Gleichung?", [stmtTable(rows)], `Prüfe zuerst $${rows[0].tex}$: Rechne die linke Seite aus. Was kommt heraus?`, rows.map((r) => `${r.ok ? "wahr" : "falsch"}: ${r.why}`).join(" "), stmtWorked(rows))] };
}

function regel2(_l: Level, rng: Rng): Draft {
  const k = pick(rng, [2, 3, 5, 6, 7]), m = randInt(rng, 2, 4), c = randInt(rng, 2, 5);
  const km = k * m * m;
  const pool: Stmt[] = [
    { tex: `${sq(k)}\\cdot${sq(km)} = ${sq(k * km)}`, ok: true, why: `Beim Malnehmen darf man zusammenfassen: √${k * km} = ${k * m}.` },
    { tex: `${sq(k)} + ${sq(km)} = ${sq(k + km)}`, ok: false, why: "Beim Addieren darf man die Zahlen unter der Wurzel nicht addieren." },
    { tex: `${sq(k * km)} : ${sq(k)} = ${sq(km)}`, ok: true, why: `Beim Teilen darf man zusammenfassen: √(${k * km} : ${k}) = √${km}.` },
    { tex: `${sq(k)} + ${sq(k)} = ${sq(2 * k)}`, ok: false, why: `√${k} + √${k} = 2√${k} = √${4 * k}.` },
    { tex: `${sq(k)} + ${sq(k)} = 2${sq(k)}`, ok: true, why: `Gleichartige Wurzeln werden wie Variablen addiert.` },
    { tex: `${c}${sq(k)} = ${sq(c * c * k)}`, ok: true, why: `${c}√${k} = √${c * c} · √${k} = √${c * c * k}.` },
    { tex: `${c}${sq(k)} = ${sq(c * k)}`, ok: false, why: `Der Faktor ${c} muss quadriert unter die Wurzel: ${c}√${k} = √${c * c * k}.` },
    { tex: `${sq(km)} - ${sq(k)} = ${sq(km - k)}`, ok: false, why: "Beim Subtrahieren darf man die Zahlen unter der Wurzel nicht subtrahieren." },
  ];
  const rows = mixOk(rng, pool, 4);
  return { steps: [stepW("Stimmt die Gleichung?", [stmtTable(rows)], `Rechne die ${rows.length} Aussagen einzeln nach. Achte darauf, ob unter der Wurzel malgenommen oder addiert wird.`, rows.map((r) => `${r.ok ? "wahr" : "falsch"}: ${r.why}`).join(" "), stmtWorked(rows, "Zusammenfassen unter einer Wurzel geht beim Malnehmen und Teilen, beim Addieren und Subtrahieren nicht. Vergleiche beide Seiten."))] };
}

function regel3(_l: Level, rng: Rng): Draft {
  const [u, v] = pick(rng, [["a", "b"], ["x", "y"], ["p", "q"], ["m", "n"], ["r", "s"]]);
  const c = randInt(rng, 2, 9);
  const trueP: Stmt[] = [
    { tex: `\\sqrt{${u}\\cdot ${v}} = \\sqrt{${u}}\\cdot\\sqrt{${v}}`, ok: true, why: "Die Produktregel gilt für alle nicht negativen Zahlen." },
    { tex: `\\sqrt{${u}^2} = ${u}`, ok: true, why: `Für ${u} ≥ 0 heben sich Quadrieren und Wurzelziehen auf.` },
    { tex: `\\sqrt{${c * c}${u}} = ${c}\\sqrt{${u}}`, ok: true, why: `√(${c * c}${u}) = √${c * c} · √${u} = ${c}√${u}.` },
  ];
  const c2 = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== c));
  const falseSingle: Stmt[] = [
    { tex: `\\sqrt{${c2 * c2}${u}} = ${c2 * c2}\\sqrt{${u}}`, ok: false, why: `Aus ${c2 * c2} muss auch die Wurzel gezogen werden: ${c2}√${u}.` },
  ];
  // falsche Aussagen mit zwei Variablen; Schritt 2: alle Gegenbeispiele wählen (Anzahl wechselt)
  
  const SQS = [0, 1, 4, 9, 16, 25, 36, 49, 64, 81];
  const two = [
    { tex: `\\sqrt{${u}^2 + ${v}^2} = ${u} + ${v}`, vals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12], ordered: false,
      l: (p: number, q: number) => Math.sqrt(p * p + q * q), r: (p: number, q: number) => p + q,
      pl: (p: number, q: number) => [`√(${p}² + ${q}²) = √${p * p + q * q}`, `${p} + ${q}`] },
    { tex: `\\sqrt{${u} + ${v}} = \\sqrt{${u}} + \\sqrt{${v}}`, vals: SQS, ordered: false,
      l: (p: number, q: number) => Math.sqrt(p + q), r: (p: number, q: number) => Math.sqrt(p) + Math.sqrt(q),
      pl: (p: number, q: number) => [`√(${p} + ${q}) = √${p + q}`, `√${p} + √${q}`] },
    { tex: `\\sqrt{${u} - ${v}} = \\sqrt{${u}} - \\sqrt{${v}}`, vals: SQS, ordered: true,
      l: (p: number, q: number) => Math.sqrt(p - q), r: (p: number, q: number) => Math.sqrt(p) - Math.sqrt(q),
      pl: (p: number, q: number) => [`√(${p} − ${q}) = √${p - q}`, `√${p} − √${q}`] },
  ];
  const f = pick(rng, two);
  const isCounter = ([p, q]: number[]) => Math.abs(f.l(p, q) - f.r(p, q)) > 1e-9;
  const nRight = randInt(rng, 1, 3), nWrong = 4 - nRight;
  const makePair = (): number[] => { const p = pick(rng, f.vals), q = pick(rng, f.vals); return f.ordered && q > p ? [q, p] : [p, q]; };
  const makeNon = (): number[] => {
    const k = pick(rng, f.vals.filter((x) => x > 0));
    const kind = randInt(rng, 0, 2);
    if (f.ordered) return kind === 0 ? [k, 0] : kind === 1 ? [k, k] : [0, 0];
    return kind === 0 ? [0, k] : kind === 1 ? [k, 0] : [0, 0];
  };
  const pairs = (() => {
    for (;;) {
      const right = distinctN(nRight, () => { for (;;) { const pq = makePair(); if (isCounter(pq)) return pq; } }, (x) => x.join());
      const wrong = distinctN(nWrong, () => makeNon(), (x) => x.join());
      if (!wrong.some((w) => right.some((r) => r.join() === w.join()))) return shuffle(rng, [...right.map((r) => ({ pq: r, ok: true })), ...wrong.map((w) => ({ pq: w, ok: false }))]);
    }
  })();
  const label = ([p, q]: number[]) => `${u} = ${p}, ${v} = ${q}`;
  const side = (x: number) => (Math.abs(x - Math.round(x)) < 1e-9 ? fd(Math.round(x)) : `≈ ${fr(x, 2)}`);
  const choiceBox: Content = {
    t: "choice", multiple: true, options: pairs.map((x) => label(x.pq)),
    answer: pairs.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0),
    mistakes: pairs.map((x, i) => ({ option: i, message: x.ok ? "Es gibt noch weitere Gegenbeispiele – prüfe jedes Paar." : `${label(x.pq)}: Beide Seiten sind gleich – kein Gegenbeispiel.` })),
  };
  const [gp, gq] = f.ordered ? [4, 1] : [1, 1];
  const st: Stmt = { tex: f.tex, ok: false, why: `Setze ${u} = ${gp}, ${v} = ${gq} ein: links ≈ ${fr(f.l(gp, gq), 2)}, rechts ${fd(f.r(gp, gq))} – das ist verschieden.` };
  const rows = shuffle(rng, [st, ...sample(rng, [...trueP, ...falseSingle], 2)]);
  const cond = `Für alle Zahlen $${u}, ${v} \\ge 0$:`;
  return {
    steps: [
      { ...stepW(`Gilt die Gleichung für alle Zahlen ¤${u}, ${v} \\ge 0¤?`, [text(cond), stmtTable(rows)], `Setze ${u} = 4 und ${v} = 1 ein und rechne beide Seiten getrennt aus. Ein Gegenbeispiel genügt.`, rows.map((r) => `${r.ok ? "wahr" : "falsch"}: ${r.why}`).join(" "),
        stmtWorked(rows, "Eine Gleichung gilt nur dann für alle Zahlen, wenn sie für jede Wahl stimmt. Ein einziges Gegenbeispiel reicht, um sie zu widerlegen. Setze Zahlen ein.")), hintRetry: `Setze ${u} = ${gp} und ${v} = ${gq} ein: links ${side(f.l(gp, gq))}, rechts ${side(f.r(gp, gq))}. Vergleiche beide Seiten.` },
      { ...stepW(`Wähle alle Gegenbeispiele für $${f.tex}$${f.ordered ? ` (mit ¤${u} \\ge ${v}¤)` : ""}.`, [choiceBox],
        `Rechne bei jedem Paar links und rechts getrennt. Ist das Paar ${label(pairs[0].pq)} ein Gegenbeispiel?`,
        pairs.map((x) => `${label(x.pq)}: links ${side(f.l(x.pq[0], x.pq[1]))}, rechts ${side(f.r(x.pq[0], x.pq[1]))} – ${x.ok ? "Gegenbeispiel" : "kein Gegenbeispiel"}`).join("; "),
        pairs.map((x) => {
          const [pl, pr] = f.pl(x.pq[0], x.pq[1]);
          const lv = f.l(x.pq[0], x.pq[1]), rv = f.r(x.pq[0], x.pq[1]);
          return wl(label(x.pq), `Setze die Zahlen links und rechts ein. Ein Gegenbeispiel liegt vor, wenn beide Seiten verschieden sind. ${x.ok ? "Hier sind sie verschieden, das Paar ist ein Gegenbeispiel." : "Hier sind beide Seiten gleich, das Paar ist kein Gegenbeispiel."}`, `links: ${pl} = ${side(lv)}`, `rechts: ${pr} = ${side(rv)}`);
        })), hintRetry: `Rechne beim Paar ${label(pairs[0].pq)} die linke Seite aus: ${f.pl(pairs[0].pq[0], pairs[0].pq[1])[0]} = ${side(f.l(pairs[0].pq[0], pairs[0].pq[1]))}. Vergleiche mit rechts.` },
    ],
  };
}

// wurzel-teilweise --------------------------------------------------------------------

const rootLine = (lhs: string, a: number, b: number, extraTex = "") => mb().t(`${lhs} = `).root(a, b, {}, extraTex).done();

function teilweise1(_l: Level, rng: Rng): Draft {
  const items = distinctN(3, () => [pick(rng, [2, 3]), pick(rng, [2, 3, 5, 6, 7, 10, 11, 13])], (x) => x.join());
  return { steps: [{ ...stepW("Zieh die Wurzel teilweise.", items.map(([s, k]) => rootLine(sq(s * s * k), s, k)), `In ${items[0][0] * items[0][0] * items[0][1]} steckt eine Quadratzahl als Faktor. Welche?`, items.map(([s, k]) => `√${s * s * k} = √(${s * s} · ${k}) = ${s}√${k}`).join("; "),
    items.flatMap(([s, k]) => [
      wl("Quadratzahl abspalten", `Suche eine Quadratzahl, durch die ${s * s * k} teilbar ist: ${s * s} = ${s}² geht, und ${s * s * k} : ${s * s} = ${k}.`, `√${s * s * k} = √(${s * s} · ${k})`),
      wl("Teilweise Wurzel ziehen", `Die Wurzel aus einem Produkt darf man faktorweise ziehen. √${s * s} = ${s} kommt vor die Wurzel, √${k} bleibt stehen, weil ${k} keine Quadratzahl ist.`, `√(${s * s} · ${k}) = √${s * s} · √${k} = ${s}√${k}`),
    ])), hintRetry: `In ${items[0][0] * items[0][0] * items[0][1]} steckt die Quadratzahl ${items[0][0] * items[0][0]}, denn ${items[0][0]} · ${items[0][0]} = ${items[0][0] * items[0][0]}. Spalte sie ab und zieh daraus die Wurzel.` }] };
}

function teilweise2(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => { for (;;) { const s = pick(rng, [4, 5, 6, 7, 8, 10]), k = pick(rng, [2, 3, 5, 6, 7]); if (s * s * k <= 500) return [s, k]; } }, (x) => x.join());
  // Gegenrichtung: Faktor in die Wurzel ziehen
  const into = distinctN(2, () => [randInt(rng, 2, 6), pick(rng, [2, 3, 5, 6, 7, 10, 11])], (x) => x.join());
  const intoLines = into.map(([a, k]) => mb().t(`${a}\\sqrt{${k}} = \\sqrt{`).gap(num(a * a * k, { mistakes: [
    { value: a * k, message: `Der Faktor ${a} muss quadriert unter die Wurzel: ${a} = √${a * a}.` },
    { value: a + k, message: "Unter der Wurzel wird malgenommen, nicht addiert." },
    { value: a * a + k, message: "Unter der Wurzel wird malgenommen, nicht addiert." },
  ] })).t("}").done());
  const order = rng() < 0.5;
  const out = { ...stepW("Zieh die Wurzel so weit wie möglich teilweise.", items.map(([s, k]) => rootLine(sq(s * s * k), s, k)), `Welche größte Quadratzahl steckt als Faktor in ${items[0][0] * items[0][0] * items[0][1]}?`, items.map(([s, k]) => `√${s * s * k} = √(${s * s} · ${k}) = ${s}√${k}`).join("; "),
    items.flatMap(([s, k]) => [
      wl("Größte Quadratzahl suchen", `Suche die größte Quadratzahl, die in ${s * s * k} steckt: ${s * s} = ${s}² geht, und ${s * s * k} : ${s * s} = ${k}. Der Rest ${k} enthält keine Quadratzahl mehr, deshalb ist das die größte.`, `√${s * s * k} = √(${s * s} · ${k})`),
      wl("Teilweise Wurzel ziehen", `Ziehe aus dem Faktor ${s * s} die Wurzel: √${s * s} = ${s}. Der Rest bleibt unter der Wurzel.`, `√(${s * s} · ${k}) = √${s * s} · √${k} = ${s}√${k}`),
    ])), hintRetry: `In ${items[0][0] * items[0][0] * items[0][1]} steckt die Quadratzahl ${items[0][0] * items[0][0]}, denn ${items[0][0]} · ${items[0][0]} = ${items[0][0] * items[0][0]}. Der Rest ${items[0][1]} bleibt unter der Wurzel.` };
  const inn = { ...stepW("Zieh den Faktor in die Wurzel.", intoLines, `Der Faktor ${into[0][0]} steht vor der Wurzel. Als Wurzel welcher Zahl kannst du ${into[0][0]} schreiben?`, into.map(([a, k]) => `${a}√${k} = √${a * a} · √${k} = √(${a * a} · ${k}) = √${a * a * k}`).join("; "),
    into.flatMap(([a, k]) => [
      wl(`${a} als Wurzel schreiben`, `Die Zahl ${a} kannst du als Wurzel schreiben: ${a} · ${a} = ${a * a}, also ${a} = √${a * a}.`, `${a} = √${a * a}`),
      wl("Wurzeln zusammenfassen", `Jetzt stehen zwei Wurzeln, die malgenommen werden: Unter eine gemeinsame Wurzel kommt das Produkt.`, `${a}√${k} = √${a * a} · √${k} = √(${a * a} · ${k}) = √${a * a * k}`),
    ])), hintRetry: `${into[0][0]} · ${into[0][0]} = ${into[0][0] * into[0][0]}. Damit wird ${into[0][0]} zu √${into[0][0] * into[0][0]}, und beide Wurzeln kommen unter eine.` };
  return { steps: order ? [out, inn] : [inn, out] };
}

function teilweise3(_l: Level, rng: Rng): Draft {
  const v = pick(rng, ["a", "x", "b", "y"]);
  const s = randInt(rng, 2, 6), k = pick(rng, [2, 3, 5, 6, 7]);
  const varItem = rng() < 0.5
    ? { c: rootLine(`\\sqrt{${s * s * k}${v}}`, s, k, `\\,${v}`), e: `√(${s * s * k}${v}) = √${s * s} · √(${k}${v}) = ${s}√(${k}${v})`, isSq: false }
    : { c: mb().t(`\\sqrt{${s * s * k}${v}^2} = `).gap(num(s)).t(`${v}\\sqrt{`).gap(num(k)).t("}").done(), e: `√(${s * s * k}${v}²) = √(${s * s}${v}²) · √${k} = ${s}${v}√${k}`, isSq: true };
  if (varItem.c.slots && varItem.c.slots.length === 2 && !varItem.c.groups) {
    varItem.c.groups = [{ kind: "root", coef: 0, rad: 1, value: [s, k] }];
  }
  const q = randInt(rng, 2, 9);
  const t = rng() < 0.5 ? 1 : pick(rng, [2, 3].filter((x) => gcd(x, q) === 1).concat([1]));
  const k2 = pick(rng, [2, 3, 5, 6, 7].filter((x) => gcd(x, q) === 1));
  const fr = t === 1
    ? mb().t(`\\sqrt{\\frac{${k2}}{${q * q}}} = \\frac{\\sqrt{`).gap(num(k2)).t("}}{").gap(num(q, { mistakes: [{ value: q * q, message: "Zieh auch aus dem Nenner die Wurzel." }] })).t("}").done()
    : mb().t(`\\sqrt{\\frac{${t * t * k2}}{${q * q}}} = \\frac{`).root(t, k2).t("}{").gap(num(q, { mistakes: [{ value: q * q, message: "Zieh auch aus dem Nenner die Wurzel." }] })).t("}").done();
  return {
    steps: [stepW(`Zieh die Wurzeln so weit wie möglich teilweise (¤${v} \\ge 0¤).`, [varItem.c, fr], `Im ersten Term steckt ${s * s * k} als Zahlenfaktor. Welche Quadratzahl lässt sich daraus abspalten, und wie trennst du beim Bruch Zähler und Nenner?`,
      `${varItem.e}; √(${t * t * k2}/${q * q}) = √${t * t * k2} / √${q * q} = ${t === 1 ? "" : t}√${k2} / ${q}`,
      [
        wl("Quadrat abspalten", `Spalte die größte Quadratzahl ab. ${varItem.isSq ? `${s * s * k}${v}² = ${s * s}${v}² · ${k}, und ${s * s}${v}² = (${s}${v})².` : `${s * s * k} = ${s * s} · ${k}, und ${s * s} = ${s}².`}`, varItem.isSq ? `√(${s * s * k}${v}²) = √(${s * s}${v}² · ${k})` : `√(${s * s * k}${v}) = √(${s * s} · ${k}${v})`),
        wl("Teilweise Wurzel ziehen", varItem.isSq ? `Aus ${s * s}${v}² kannst du die Wurzel ziehen, denn ${v} ≥ 0: √(${s * s}${v}²) = ${s}${v}.` : `Aus ${s * s} kannst du die Wurzel ziehen: √${s * s} = ${s}. Die ${v} bleibt unter der Wurzel.`, varItem.isSq ? `√(${s * s}${v}² · ${k}) = ${s}${v}√${k}` : `√(${s * s} · ${k}${v}) = ${s}√(${k}${v})`),
        wl("Bruch: Zähler und Nenner trennen", `Bei einem Bruch ziehst du die Wurzel aus Zähler und Nenner einzeln. ${q * q} = ${q}².`, `√(${t * t * k2}/${q * q}) = √${t * t * k2} / √${q * q}`),
        wl("Bruch: Wurzeln ziehen", t === 1 ? `Im Nenner: √${q * q} = ${q}. Im Zähler steht ${k2}, das ist keine Quadratzahl und bleibt stehen.` : `Zähler: ${t * t * k2} = ${t * t} · ${k2}, also √${t * t * k2} = ${t}√${k2}. Nenner: √${q * q} = ${q}.`, t === 1 ? `√(${k2}/${q * q}) = √${k2} / ${q}` : `√(${t * t * k2}/${q * q}) = ${t}√${k2} / ${q}`),
      ])],
  };
}

// wurzel-zusammenfassen ---------------------------------------------------------------

/** a√b als Klartext (1 weggelassen) */
const aR = (a: number, b: number) => `${a === 1 ? "" : a === -1 ? "−" : fd(a)}√${b}`;
/** Summe/Differenz-Kette aus Vorfaktoren: "3 + 2 − 4" (erstes Glied ohne Vorzeichen, wenn positiv) */
const coChain = (cs: number[]) => cs.map((c, i) => (i === 0 ? fd(c) : c < 0 ? ` − ${fd(-c)}` : ` + ${fd(c)}`)).join("");
/** Terme a·√k mit Vorzeichen als Klartext */
const termChain = (cs: number[], k: number) => cs.map((c, i) => (i === 0 ? (c < 0 ? "−" : "") : c < 0 ? " − " : " + ") + aR(Math.abs(c), k)).join("");
const signed = (c: number, first: boolean) => (first ? (c < 0 ? "-" : "") : c < 0 ? " - " : " + ");

function zusammen1(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => {
    const k = pick(rng, [2, 3, 5, 6, 7, 10, 11]);
    const n = randInt(rng, 2, 3);
    for (;;) {
      const cs = Array.from({ length: n }, (_, i) => (i === 0 ? randInt(rng, 1, 9) : (rng() < 0.35 ? -1 : 1) * randInt(rng, 1, 9)));
      const sum = cs.reduce((x, y) => x + y, 0);
      if (sum >= 2) return { k, cs, sum };
    }
  }, (x) => x.k + ":" + x.cs.join());
  const tex = (it: { k: number; cs: number[] }) => it.cs.map((c, i) => `${signed(c, i === 0)}${Math.abs(c) === 1 ? "" : Math.abs(c)}\\sqrt{${it.k}}`).join("");
  return { steps: [{ ...stepW("Fasse zusammen.", items.map((it) => rootLine(tex(it), it.sum, it.k)), `Alle Glieder enthalten √${items[0].k}. Was tust du mit den Zahlen davor?`, items.map((it) => `${it.cs.join(" + ").replace(/\+ -/g, "− ")} = ${it.sum}, also ${it.sum}√${it.k}`).join("; "),
    items.flatMap((it) => [
      wl("Gleichartige Wurzeln erkennen", `Alle Glieder enthalten dieselbe Wurzel √${it.k}. Sie verhält sich wie eine Variable: drei x plus zwei x sind fünf x.`, `${termChain(it.cs, it.k)} = (${coChain(it.cs)})√${it.k}`),
      wl("Zahlen vor der Wurzel zusammenrechnen", "Fasse die Zahlen vor der Wurzel zusammen. Die Wurzel selbst bleibt unverändert.", `${coChain(it.cs)} = ${it.sum}`, `${termChain(it.cs, it.k)} = ${it.sum}√${it.k}`),
    ])), hintRetry: `Die Wurzel √${items[0].k} bleibt stehen. Rechne nur die Zahlen davor aus: ${coChain(items[0].cs)}.` }] };
}

function zusammen2(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => {
    const k = pick(rng, [2, 3, 5, 6, 7]);
    for (;;) {
      const s1 = randInt(rng, 1, 5), s2 = randInt(rng, 1, 5), c1 = pick(rng, [1, 1, 2, 3]), c2 = pick(rng, [1, 1, 2]);
      const sg = rng() < 0.35 ? -1 : 1;
      if (s1 === s2 || (s1 === 1 && s2 === 1)) continue;
      const sum = c1 * s1 + sg * c2 * s2;
      if (sum < 2 || s1 * s1 * k > 200 || s2 * s2 * k > 200) continue;
      return { k, s1, s2, c1, c2, sg, sum };
    }
  }, (x) => JSON.stringify(x));
  const tex = (i: typeof items[number]) => `${i.c1 === 1 ? "" : i.c1}\\sqrt{${i.s1 * i.s1 * i.k}} ${i.sg < 0 ? "-" : "+"} ${i.c2 === 1 ? "" : i.c2}\\sqrt{${i.s2 * i.s2 * i.k}}`;
  const first = items[0];
  const bigS = first.s1 > 1 ? first.s1 : first.s2;
  return {
    steps: [{ ...stepW("Zieh zuerst teilweise die Wurzel und fasse dann zusammen.", items.map((i) => rootLine(tex(i), i.sum, i.k)), `Unter den Wurzeln stehen ${items[0].s1 * items[0].s1 * items[0].k} und ${items[0].s2 * items[0].s2 * items[0].k}. Welche Quadratzahl steckt in jeder?`,
      items.map((i) => {
        const part = (c: number, s: number) => (s === 1 ? null : `${c === 1 ? "" : c}√${s * s * i.k} = ${c * s}√${i.k}`);
        const parts = [part(i.c1, i.s1), part(i.c2, i.s2)].filter(Boolean).join(", ");
        const co = (x: number) => (x === 1 ? "" : String(x));
        return `${parts}; ${co(i.c1 * i.s1)}√${i.k} ${i.sg < 0 ? "−" : "+"} ${co(i.c2 * i.s2)}√${i.k} = ${co(i.sum)}√${i.k}`;
      }).join("; "),
      items.flatMap((i) => {
        const lines: WorkedLine[] = [];
        const todo = [[i.c1, i.s1], [i.c2, i.s2]].filter(([, sx]) => sx !== 1);
        lines.push(wl("Teilweise Wurzel ziehen", "Solange unter den Wurzeln verschiedene Zahlen stehen, sind sie nicht gleichartig. Ziehe deshalb aus jeder teilweise die Wurzel: Spalte die Quadratzahl ab, ihre Wurzel kommt vor die Wurzel und wird mit dem Vorfaktor malgenommen.",
          ...todo.map(([c, sx]) => c === 1 ? `√${sx * sx * i.k} = √${sx * sx} · √${i.k} = ${aR(sx, i.k)}` : `${aR(c, sx * sx * i.k)} = ${c} · √${sx * sx} · √${i.k} = ${c} · ${sx}√${i.k} = ${aR(c * sx, i.k)}`)));
        lines.push(wl("Gleichartige Wurzeln zusammenfassen", `Jetzt steht in beiden Gliedern √${i.k}. Fasse die Zahlen vor der Wurzel zusammen.`, `${aR(i.c1 * i.s1, i.k)} ${i.sg < 0 ? "−" : "+"} ${aR(i.c2 * i.s2, i.k)} = (${i.c1 * i.s1} ${i.sg < 0 ? "−" : "+"} ${i.c2 * i.s2})√${i.k}`, `= ${aR(i.sum, i.k)}`));
        return lines;
      })), hintRetry: `In ${bigS * bigS * first.k} steckt ${bigS * bigS} = ${bigS}². Zieh daraus die Wurzel, dann fasse die gleichartigen Wurzeln zusammen.` }],
  };
}

function zusammen3(_l: Level, rng: Rng): Draft {
  for (;;) {
    const [k1, k2] = sample(rng, [2, 3, 5, 6, 7], 2).sort((x, y) => x - y);
    const terms: { k: number; s: number; sg: number }[] = [];
    for (const k of [k1, k2]) { const [s1, s2] = sample(rng, [1, 2, 3, 4], 2); terms.push({ k, s: s1, sg: rng() < 0.3 ? -1 : 1 }, { k, s: s2, sg: rng() < 0.3 ? -1 : 1 }); }
    const sum1 = terms.filter((t) => t.k === k1).reduce((a, t) => a + t.sg * t.s, 0);
    const sum2 = terms.filter((t) => t.k === k2).reduce((a, t) => a + t.sg * t.s, 0);
    if (sum1 < 2 || sum2 < 2 || terms.some((t) => t.s * t.s * t.k > 150)) continue;
    const order = shuffle(rng, terms);
    if (order[0].sg < 0) continue;
    const tex = order.map((t, i) => `${i === 0 ? "" : t.sg < 0 ? " - " : " + "}\\sqrt{${t.s * t.s * t.k}}`).join("");
    const big = order.filter((t) => t.s > 1);
    // Schritt 1: jede Wurzel einzeln teilweise ziehen; Schritt 2: zusammenfassen (Radikanden sind dann bekannt)
    const step1 = { ...stepW("Zieh aus jeder Wurzel teilweise die Wurzel.", big.map((t) => rootLine(sq(t.s * t.s * t.k), t.s, t.k)),
      `In ${big[0].s * big[0].s * big[0].k} steckt eine Quadratzahl als Faktor. Welche?`, big.map((t) => `√${t.s * t.s * t.k} = √(${t.s * t.s} · ${t.k}) = ${t.s}√${t.k}`).join("; "),
      big.map((t) => wl(`√${t.s * t.s * t.k} umformen`, `Spalte die Quadratzahl ab: ${t.s * t.s * t.k} = ${t.s * t.s} · ${t.k}. Die Wurzel aus ${t.s * t.s} ist ${t.s}.`, `√${t.s * t.s * t.k} = √(${t.s * t.s} · ${t.k}) = ${t.s}√${t.k}`))), hintRetry: `In ${big[0].s * big[0].s * big[0].k} steckt ${big[0].s * big[0].s} = ${big[0].s}². Zieh daraus die Wurzel, der Rest ${big[0].k} bleibt unter der Wurzel.` };
    const c = mb().t(`${tex} = `).gap(num(sum1)).t(`\\sqrt{${k1}} + `).gap(num(sum2)).t(`\\sqrt{${k2}}`).done();
    const step2 = { ...stepW("Fasse jetzt die gleichartigen Wurzeln zusammen.", [c], `Trenne die Glieder mit √${k1} von denen mit √${k2}. Welche Zahlen kannst du dann zusammenfassen?`,
      `${order.map((t, i) => `${i === 0 ? "" : t.sg < 0 ? " − " : " + "}${t.s === 1 ? "" : t.s}√${t.k}`).join("")} = ${sum1}√${k1} + ${sum2}√${k2}`,
      [
        wl("Ausgangsterm", "Nach dem teilweisen Wurzelziehen stehen nur noch die beiden Wurzelarten, √" + k1 + " und √" + k2 + ", da. Nur gleichartige Wurzeln darfst du zusammenfassen.", order.map((t, i) => `${i === 0 ? "" : t.sg < 0 ? " − " : " + "}${aR(t.s, t.k)}`).join("")),
        wl(`Wurzeln mit √${k1}`, `Fasse die Zahlen vor √${k1} zusammen.`, `${coChain(order.filter((t) => t.k === k1).map((t) => t.sg * t.s))} = ${sum1}`, `${sum1}√${k1}`),
        wl(`Wurzeln mit √${k2}`, `Fasse ebenso die Zahlen vor √${k2} zusammen.`, `${coChain(order.filter((t) => t.k === k2).map((t) => t.sg * t.s))} = ${sum2}`, `${sum2}√${k2}`),
        wl("Ergebnis", "Beide Gruppen bleiben getrennt, denn √" + k1 + " und √" + k2 + " sind nicht gleichartig.", `${sum1}√${k1} + ${sum2}√${k2}`),
      ]), hintRetry: `Rechne die Zahlen vor √${k1} zusammen: ${coChain(order.filter((t) => t.k === k1).map((t) => t.sg * t.s))}. Die Wurzel √${k1} bleibt stehen.` };
    const c1 = randInt(rng, 2, 5), c2 = randInt(rng, 2, 4);
    const checkRows: Stmt[] = [
      { tex: `${c1}${sq(k1)} + ${c2}${sq(k1)} = ${c1 + c2}${sq(k1)}`, ok: true, why: "Gleichartige Wurzeln werden wie gleichartige Glieder addiert." },
      { tex: `${c1}${sq(k1)} + ${c2}${sq(k1)} = ${c1 + c2}${sq(2 * k1)}`, ok: false, why: `Nur die Zahlen vor der Wurzel werden addiert; der Radikand bleibt ${k1}.` },
    ];
    const step3 = { ...stepW("Stimmt die Aussage?", [stmtTable(checkRows)], `In der Aussage stehen ${c1}√${k1} und ${c2}√${k1}. Was passiert mit den Zahlen davor, was mit ${k1} unter der Wurzel?`, checkRows.map((r) => `${r.ok ? "wahr" : "falsch"}: ${r.why}`).join(" "), stmtWorked(checkRows, "Nur die Zahlen vor der Wurzel werden zusammengefasst, die Wurzel bleibt gleich.")), hintRetry: `Addiere nur die Zahlen vor √${k1}: ${c1} + ${c2}, die Wurzel bleibt √${k1}. Vergleiche das Ergebnis mit der rechten Seite der Aussage.` };
    return { steps: [step1, step2, step3] };
  }
}

// wurzel-ausmultiplizieren ------------------------------------------------------------

/** p ± q√r mit Vorzeichen-Auswahl */
function pqr(lhs: string, p: number, q: number, r: number, pMistakes: { value: number; message: string }[] = []) {
  return mb().t(`${lhs} = `).gap(num(p, { signed: true, mistakes: pMistakes })).t("\\;").gap(sel(["+", "−"], q < 0 ? 1 : 0, { [q < 0 ? 0 : 1]: "Achte auf das Vorzeichen vor dem Wurzel-Glied." })).t("\\;").root(Math.abs(q), r).done();
}

function ausmult1(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => {
    const k = pick(rng, [2, 3, 5, 6, 7]), m = pick(rng, [1, 2, 2, 3, 3, 4]), c = randInt(rng, 2, 9), sg = rng() < 0.4 ? -1 : 1;
    return { k, m, c, sg, front: rng() < 0.7 };
  }, (x) => JSON.stringify(x));
  const lines = items.map((i) => {
    const inner = `\\sqrt{${i.k * i.m * i.m}} ${i.sg < 0 ? "-" : "+"} ${i.c}`;
    const lhs = i.front ? `\\sqrt{${i.k}}\\cdot\\left(${inner}\\right)` : `\\left(${inner}\\right)\\cdot\\sqrt{${i.k}}`;
    return pqr(lhs, i.k * i.m, i.sg * i.c, i.k, [{ value: i.k * i.k * i.m * i.m, message: `√${i.k} · √${i.k * i.m * i.m} = √${i.k * i.k * i.m * i.m} – zieh noch die Wurzel.` }]);
  });
  return { steps: [{ ...stepW("Multipliziere aus und vereinfache.", lines, `Vor der Klammer steht √${items[0].k}. Welches Glied der Klammer ergibt damit eine Zahl ohne Wurzel?`,
    items.map((i) => `√${i.k} · √${i.k * i.m * i.m} = √${i.k * i.k * i.m * i.m} = ${i.k * i.m} und √${i.k} · ${i.c} = ${i.c === 1 ? "" : i.c}√${i.k}, also ${i.k * i.m} ${i.sg < 0 ? "−" : "+"} ${i.c === 1 ? "" : i.c}√${i.k}`).join("; "),
    items.flatMap((i) => {
      const sg = i.sg < 0 ? "−" : "+";
      return [
        wl("Jedes Glied mit der Wurzel malnehmen", `Die Wurzel √${i.k} wird mit jedem Glied in der Klammer multipliziert (Distributivgesetz).`, `√${i.k} · (√${i.k * i.m * i.m} ${sg} ${i.c}) = √${i.k} · √${i.k * i.m * i.m} ${sg} √${i.k} · ${i.c}`),
        wl("Erstes Produkt", `Zwei Wurzeln werden malgenommen, indem man die Zahlen unter der Wurzel malnimmt. Das Ergebnis ist eine Quadratzahl: ${i.k * i.m} · ${i.k * i.m} = ${i.k * i.k * i.m * i.m}.`, `√${i.k} · √${i.k * i.m * i.m} = √${i.k * i.k * i.m * i.m} = ${i.k * i.m}`),
        wl("Zweites Produkt", `Das zweite Produkt lässt sich nicht weiter vereinfachen: Die Zahl ${i.c} wird einfach vor die Wurzel geschrieben.`, `√${i.k} · ${i.c} = ${aR(i.c, i.k)}`),
        wl("Ergebnis", "Setze beide Teile zusammen.", `${i.k * i.m} ${sg} ${i.c === 1 ? "" : i.c}√${i.k}`),
      ];
    })), hintRetry: `Multipliziere zuerst √${items[0].k} · √${items[0].k * items[0].m * items[0].m}: Unter die Wurzel kommt ${items[0].k} · ${items[0].k * items[0].m * items[0].m}. Diese Zahl ist eine Quadratzahl.` }] };
}

function ausmult2(_l: Level, rng: Rng): Draft {
  const items = distinctN(2, () => {
    for (;;) {
      const k = pick(rng, [2, 3, 5, 6, 7]), a = (rng() < 0.3 ? -1 : 1) * randInt(rng, 1, 6), b = (rng() < 0.3 ? -1 : 1) * randInt(rng, 1, 6);
      if (Math.abs(a + b) >= 2 && k + a * b !== 0) return { k, a, b };
    }
  }, (x) => JSON.stringify(x));
  const fac = (k: number, a: number) => `\\left(\\sqrt{${k}} ${a < 0 ? "-" : "+"} ${Math.abs(a)}\\right)`;
  const lines = items.map((i) => pqr(`${fac(i.k, i.a)}${fac(i.k, i.b)}`, i.k + i.a * i.b, i.a + i.b, i.k, [
    { value: i.a * i.b, message: `√${i.k} · √${i.k} = ${i.k} gehört auch zu den Zahlen.` },
    { value: i.k, message: `${i.a < 0 ? `(${fd(i.a)})` : fd(i.a)} · ${i.b < 0 ? `(${fd(i.b)})` : fd(i.b)} gehört auch zu den Zahlen.` },
  ]));
  return { steps: [{ ...stepW("Multipliziere die Klammern aus und fasse zusammen.", lines, `Bei (√${items[0].k} ${items[0].a < 0 ? "−" : "+"} ${Math.abs(items[0].a)})(√${items[0].k} ${items[0].b < 0 ? "−" : "+"} ${Math.abs(items[0].b)}) entstehen vier Produkte. Welche zwei ergeben Zahlen ohne Wurzel?`,
    items.map((i) => `Zahlen: ${i.k} + ${i.a * i.b < 0 ? `(${fd(i.a * i.b)})` : fd(i.a * i.b)} = ${fd(i.k + i.a * i.b)}; Wurzeln: (${fd(i.a)} + ${i.b < 0 ? `(${fd(i.b)})` : fd(i.b)})√${i.k} = ${fd(i.a + i.b)}√${i.k}`).join("; "),
    items.flatMap((i) => {
      const br = (x: number) => (x < 0 ? `(${fd(x)})` : fd(x));
      const sgn = (x: number) => (x < 0 ? "−" : "+");
      return [
        wl("Jedes Glied mit jedem malnehmen", "Multipliziere jedes Glied der ersten Klammer mit jedem Glied der zweiten Klammer. Das sind vier Produkte.", `(√${i.k} ${sgn(i.a)} ${Math.abs(i.a)})(√${i.k} ${sgn(i.b)} ${Math.abs(i.b)}) = √${i.k} · √${i.k} + √${i.k} · ${br(i.b)} + ${br(i.a)} · √${i.k} + ${br(i.a)} · ${br(i.b)}`),
        wl("Die vier Produkte ausrechnen", `√${i.k} · √${i.k} = ${i.k}, denn eine Wurzel mit sich selbst malgenommen ergibt die Zahl unter der Wurzel. Die anderen Produkte schreibst du mit dem Vorfaktor vor der Wurzel.`, `√${i.k} · √${i.k} = ${i.k}`, `√${i.k} · ${br(i.b)} = ${aR(i.b, i.k)}`, `${br(i.a)} · √${i.k} = ${aR(i.a, i.k)}`, `${br(i.a)} · ${br(i.b)} = ${fd(i.a * i.b)}`),
        wl("Zahlen zusammenfassen", "Die Zahlen ohne Wurzel gehören zusammen.", `${i.k} + ${br(i.a * i.b)} = ${fd(i.k + i.a * i.b)}`),
        wl("Wurzeln zusammenfassen", `Die Glieder mit √${i.k} sind gleichartig: Fasse die Zahlen davor zusammen.`, `${termChain([i.b, i.a], i.k)} = (${coChain([i.b, i.a])})√${i.k} = ${aR(i.a + i.b, i.k)}`),
        wl("Ergebnis", "Setze beide Teile zusammen.", `${fd(i.k + i.a * i.b)} ${sgn(i.a + i.b)} ${Math.abs(i.a + i.b) === 1 ? "" : Math.abs(i.a + i.b)}√${i.k}`),
      ];
    })), hintRetry: `√${items[0].k} · √${items[0].k} = ${items[0].k}, und ${items[0].a < 0 ? `(${fd(items[0].a)})` : fd(items[0].a)} · ${items[0].b < 0 ? `(${fd(items[0].b)})` : fd(items[0].b)} = ${fd(items[0].a * items[0].b)}. Diese beiden Zahlen gehören zusammen.` }] };
}

function ausmult3(_l: Level, rng: Rng): Draft {
  // (c ± √k)² bzw. (√a + √b)²
  let sqLine: Content, e1: string, w1: WorkedLine[], hint1: string;
  if (rng() < 0.6) {
    const c = randInt(rng, 1, 6), k = pick(rng, [2, 3, 5, 6, 7, 10]), sg = rng() < 0.5 ? -1 : 1;
    sqLine = pqr(`\\left(${c} ${sg < 0 ? "-" : "+"} \\sqrt{${k}}\\right)^2`, c * c + k, sg * 2 * c, k, [{ value: c * c + k * k, message: `(√${k})² = ${k}, nicht ${k * k}.` }, { value: c * c, message: `(√${k})² = ${k} gehört auch zu den Zahlen.` }]);
    e1 = `(${c} ${sg < 0 ? "−" : "+"} √${k})² = ${c * c} ${sg < 0 ? "−" : "+"} ${2 * c}√${k} + ${k} = ${c * c + k} ${sg < 0 ? "−" : "+"} ${2 * c}√${k}`;
    const m = sg < 0 ? "−" : "+";
    w1 = [
      wl("Binomische Formel anwenden", `Das ist eine binomische Formel (${sg < 0 ? "zweite" : "erste"}): (a ${m} b)² = a² ${m} 2ab + b². Hier ist a = ${c} und b = √${k}.`, `(${c} ${m} √${k})² = ${c}² ${m} 2 · ${c} · √${k} + (√${k})²`),
      wl("Die drei Glieder ausrechnen", `${c}² = ${c * c}. Das mittlere Glied ist 2 · ${c} = ${2 * c} mal √${k}. Und (√${k})² = ${k}, denn Quadrieren macht das Wurzelziehen rückgängig.`, `${c}² = ${c * c}`, `2 · ${c} · √${k} = ${2 * c}√${k}`, `(√${k})² = ${k}`),
      wl("Zahlen zusammenfassen", "Die beiden Zahlen ohne Wurzel werden addiert. Das Glied mit der Wurzel bleibt.", `${c * c} + ${k} = ${c * c + k}`, `${c * c + k} ${m} ${2 * c}√${k}`),
    ];
    hint1 = `Hier ist a = ${c} und b = √${k}: a² = ${c * c}, b² = ${k}, 2ab ist das mittlere Glied.`;
  } else {
    const [a, b] = (() => { for (;;) { const [x, y] = sample(rng, [2, 3, 5, 6, 7, 10, 12, 15], 2).sort((p, q) => p - q); if (!isSquare(x * y)) return [x, y]; } })();
    const [s, t] = splitRoot(a * b);
    sqLine = pqr(`\\left(\\sqrt{${a}} + \\sqrt{${b}}\\right)^2`, a + b, 2 * s, t, [{ value: a * b, message: `(√${a})² + (√${b})² = ${a} + ${b}.` }]);
    e1 = `(√${a} + √${b})² = ${a} + 2√${a * b} + ${b} = ${a + b} + ${2 * s === 1 ? "" : 2 * s}√${t}`;
    w1 = [
      wl("Binomische Formel anwenden", `Das ist die erste binomische Formel: (a + b)² = a² + 2ab + b². Hier ist a = √${a} und b = √${b}.`, `(√${a} + √${b})² = (√${a})² + 2 · √${a} · √${b} + (√${b})²`),
      wl("Die Glieder ausrechnen", `(√${a})² = ${a} und (√${b})² = ${b}, denn Quadrieren macht das Wurzelziehen rückgängig. Für das mittlere Glied fasst du die Wurzeln zusammen: √${a} · √${b} = √${a * b}.`, `(√${a})² = ${a}`, `(√${b})² = ${b}`, `2 · √${a} · √${b} = 2√${a * b}`),
      ...(s === 1 ? [] : [wl("Wurzel vereinfachen", `√${a * b} lässt sich teilweise ziehen: ${a * b} = ${s * s} · ${t}.`, `2√${a * b} = 2 · √(${s * s} · ${t}) = 2 · ${s}√${t} = ${2 * s}√${t}`)]),
      wl("Zahlen zusammenfassen", "Die Zahlen ohne Wurzel werden addiert.", `${a} + ${b} = ${a + b}`, `${a + b} + ${aR(2 * s, t)}`),
    ];
    hint1 = `Hier ist a = √${a} und b = √${b}: a² = ${a}, b² = ${b}, 2ab ist das mittlere Glied.`;
  }
  // dritte binomische Formel
  let bLine: Content, e2: string, w2: WorkedLine[];
  if (rng() < 0.5) {
    const [a, b] = sample(rng, [2, 3, 5, 6, 7, 10, 11, 13], 2);
    bLine = mb().t(`\\left(\\sqrt{${a}} - \\sqrt{${b}}\\right)\\left(\\sqrt{${a}} + \\sqrt{${b}}\\right) = `).gap(num(a - b, { signed: true, mistakes: [{ value: a + b, message: `Das mittlere Glied fällt weg, aber (√${a})² − (√${b})² hat ein Minus.` }] })).done();
    e2 = `(√${a})² − (√${b})² = ${a} − ${b} = ${fd(a - b)}`;
    w2 = [
      wl("Dritte binomische Formel", `Das passt zur dritten binomischen Formel: (a − b)(a + b) = a² − b². Hier ist a = √${a} und b = √${b}. Die gemischten Glieder fallen weg.`, `(√${a} − √${b})(√${a} + √${b}) = (√${a})² − (√${b})²`),
      wl("Quadrieren und rechnen", "Quadrieren macht das Wurzelziehen rückgängig.", `(√${a})² = ${a}`, `(√${b})² = ${b}`, `${a} − ${b} = ${fd(a - b)}`),
    ];
  } else {
    const c = randInt(rng, 2, 9), k = pick(rng, [2, 3, 5, 6, 7, 10, 11]);
    bLine = mb().t(`\\left(${c} + \\sqrt{${k}}\\right)\\left(${c} - \\sqrt{${k}}\\right) = `).gap(num(c * c - k, { signed: true, mistakes: [{ value: c * c + k, message: `3. binomische Formel: ${c}² − (√${k})².` }, { value: c * c - k * k, message: `(√${k})² = ${k}.` }] })).done();
    e2 = `${c}² − (√${k})² = ${c * c} − ${k} = ${fd(c * c - k)}`;
    w2 = [
      wl("Dritte binomische Formel", `Das passt zur dritten binomischen Formel: (a + b)(a − b) = a² − b². Hier ist a = ${c} und b = √${k}. Die gemischten Glieder fallen weg.`, `(${c} + √${k})(${c} − √${k}) = ${c}² − (√${k})²`),
      wl("Quadrieren und rechnen", "Quadrieren macht das Wurzelziehen rückgängig.", `${c}² = ${c * c}`, `(√${k})² = ${k}`, `${c * c} − ${k} = ${fd(c * c - k)}`),
    ];
  }
  const kc = pick(rng, [2, 3, 5, 6, 7, 10]), cc = randInt(rng, 2, 5);
  const rows: Stmt[] = [
    { tex: `\\left(\\sqrt{${kc}} + ${cc}\\right)^2 = ${kc} + ${cc * cc}`, ok: false, why: `Das mittlere Glied 2 · √${kc} · ${cc} = ${2 * cc}√${kc} fehlt.` },
    { tex: `\\left(\\sqrt{${kc}} + ${cc}\\right)^2 = ${kc + cc * cc} + ${2 * cc}\\sqrt{${kc}}`, ok: true, why: `${kc} + ${2 * cc}√${kc} + ${cc * cc} = ${kc + cc * cc} + ${2 * cc}√${kc}.` },
  ];
  return {
    steps: [
      { ...stepW("Wende die binomischen Formeln an und vereinfache.", [sqLine, bLine], `Welche Aufgabe ist ein Quadrat, welche eine Summe mal Differenz? Welche binomische Formel gehört jeweils dazu?`, `${e1}; ${e2}`,
        [...w1.map((l, i) => (i === 0 ? { ...l, title: `1. Aufgabe: ${l.title}` } : l)), ...w2.map((l, i) => (i === 0 ? { ...l, title: `2. Aufgabe: ${l.title}` } : l))]), hintRetry: hint1 },
      { ...stepW("Stimmt die Aussage?", [stmtTable(rows)], `Rechne bei beiden Aussagen (√${kc} + ${cc})² mit der binomischen Formel aus. Was ergibt das mittlere Glied?`, rows.map((r) => `${r.ok ? "wahr" : "falsch"}: ${r.why}`).join(" "),
        stmtWorked(rows, "Wende die erste binomische Formel an: (a + b)² = a² + 2ab + b². Das mittlere Glied 2ab darf nicht fehlen.")), hintRetry: `Rechne (√${kc} + ${cc})² aus: (√${kc})² + 2 · √${kc} · ${cc} + ${cc}². Fasse zusammen und vergleiche dann beide Aussagen.` },
    ],
  };
}

// wurzel-rechengesetz-begruenden ------------------------------------------------------

function sortFixed(rng: Rng, items: string[]): Content {
  // items in richtiger Reihenfolge → gemischt, nie schon richtig
  let order = shuffle(rng, items.map((_, i) => i));
  for (let i = 0; i < 20 && order.every((v, j) => v === j); i++) order = shuffle(rng, order);
  if (order.every((v, j) => v === j)) order = [...order].reverse();
  const shown = order.map((i) => items[i]);
  const answer = items.map((_, i) => order.indexOf(i));
  return { t: "sort", items: shown, answer, direction: "vom ersten zum letzten Schritt" };
}

function begr12(level: Level, rng: Rng): Draft {
  const [a, b] = (() => { for (;;) { const x = randInt(rng, 2, 15), y = randInt(rng, 2, 15); if (x !== y && !isSquare(x) && !isSquare(y)) return [x, y]; } })();
  const L = `\\sqrt{${a}}\\cdot\\sqrt{${b}}`;
  const cards = level === 1
    ? [
      `$(${L})^2 = (\\sqrt{${a}})^2\\cdot(\\sqrt{${b}})^2$`,
      `$(\\sqrt{${a}})^2\\cdot(\\sqrt{${b}})^2 = ${a}\\cdot ${b} = ${a * b}$`,
      `$${L}$ ist nicht negativ, also ist $${L} = \\sqrt{${a * b}}$.`,
    ]
    : [
      `$(${L})^2 = (\\sqrt{${a}})^2\\cdot(\\sqrt{${b}})^2$, denn ein Produkt wird quadriert, indem man jeden Faktor quadriert.`,
      `$(\\sqrt{${a}})^2\\cdot(\\sqrt{${b}})^2 = ${a}\\cdot ${b}$, denn Quadrieren hebt das Wurzelziehen auf.`,
      `Also ist $${L}$ eine Zahl, deren Quadrat $${a * b}$ ist.`,
      `Weil $${L}$ nicht negativ ist, gilt $${L} = \\sqrt{${a * b}}$.`,
    ];
  return {
    steps: [{ ...stepW(`Bring die Schritte der Begründung für $${L} = \\sqrt{${a * b}}$ in die richtige Reihenfolge.`, [sortFixed(rng, cards)],
      `Beginne bei √${a} · √${b}: Wie quadriert man dieses Produkt?`, "Erst quadrieren, dann die Wurzeln auflösen, zum Schluss: nicht negativ, also die Wurzel.", [
      wl("1. Die linke Seite quadrieren", `Du willst zeigen, dass √${a} · √${b} dasselbe ist wie √${a * b}. Dazu quadrierst du die linke Seite. Ein Produkt wird quadriert, indem man jeden Faktor einzeln quadriert.`, `(√${a} · √${b})² = (√${a})² · (√${b})²`),
      wl("2. Quadrieren hebt die Wurzel auf", `(√${a})² ist ${a}, denn quadriert man die Wurzel, kommt die Zahl unter der Wurzel heraus. Ebenso (√${b})² = ${b}.`, `(√${a})² · (√${b})² = ${a} · ${b} = ${a * b}`),
      ...(level === 1
        ? [wl("3. Schluss", `Das Quadrat von √${a} · √${b} ist also ${a * b}. Die Zahl ist nicht negativ, denn beide Wurzeln sind es. Nur √${a * b} ist die nicht negative Zahl, die quadriert ${a * b} ergibt.`, `√${a} · √${b} = √${a * b}`)]
        : [
          wl("3. Das Quadrat ist bekannt", `Das Quadrat der Zahl √${a} · √${b} ist ${a * b}. Es gibt zwei Zahlen mit diesem Quadrat, eine positive und eine negative.`, `x² = ${a * b}`),
          wl("4. Nicht negativ, also die Wurzel", `√${a} · √${b} ist nicht negativ, weil beide Faktoren es sind. Die nicht negative Zahl mit dem Quadrat ${a * b} ist die Wurzel aus ${a * b}.`, `√${a} · √${b} = √${a * b}`),
        ]),
    ]), hintRetry: `Beginne mit der linken Seite: (√${a} · √${b})² = (√${a})² · (√${b})².` }],
  };
}

function begr3(_l: Level, rng: Rng): Draft {
  const [u, v] = pick(rng, [["a", "b"], ["x", "y"], ["p", "q"], ["m", "n"], ["r", "s"], ["u", "w"], ["c", "d"], ["g", "h"]]);
  const Q = `\\frac{\\sqrt{${u}}}{\\sqrt{${v}}}`;
  const right = [
    rng() < 0.5 ? `Für $${u} \\ge 0$ und $${v} > 0$ sind beide Wurzeln definiert, und der Nenner ist nicht 0.` : `Voraussetzung: $${u} \\ge 0$ und $${v} > 0$, damit beide Wurzeln definiert sind und nicht durch 0 geteilt wird.`,
    `$\\left(${Q}\\right)^2 = \\frac{(\\sqrt{${u}})^2}{(\\sqrt{${v}})^2}$`,
    `$\\frac{(\\sqrt{${u}})^2}{(\\sqrt{${v}})^2} = \\frac{${u}}{${v}}$`,
    `Da $${Q}$ nicht negativ ist, gilt $${Q} = \\sqrt{\\frac{${u}}{${v}}}$.`,
  ];
  const wrongs = [
    `$\\left(${Q}\\right)^2 = \\frac{${u}^2}{${v}^2}$`,
    `$${Q} = \\sqrt{${u}} - \\sqrt{${v}}$`,
    `$\\frac{(\\sqrt{${u}})^2}{(\\sqrt{${v}})^2} = \\frac{2\\sqrt{${u}}}{2\\sqrt{${v}}}$`,
    `$${Q}$ ist negativ, wenn $${u} < ${v}$ ist.`,
    `$${Q} = \\sqrt{${u} - ${v}}$`,
    `$(\\sqrt{${u}})^2 = ${u}^2$`,
    `$\\sqrt{\\frac{${u}}{${v}}} = \\frac{${u}}{\\sqrt{${v}}}$`,
  ];
  const whys = [
    `(√${u})² ist ${u}, nicht ${u}². Beim Quadrieren hebt sich die Wurzel auf.`,
    `Eine Wurzel geteilt durch eine Wurzel ergibt einen Bruch, keine Differenz.`,
    `(√${u})² ist ${u}, nicht 2√${u}. Quadrieren hebt die Wurzel auf.`,
    `Der Quotient zweier nicht negativer Zahlen ist nie negativ, auch wenn ${u} < ${v} ist (dann ist er nur kleiner als 1).`,
    `Ein Quotient der Wurzeln ist keine Wurzel aus der Differenz. Beim Teilen entsteht ein Bruch.`,
    `(√${u})² ist ${u}, nicht ${u}². Quadrieren macht das Wurzelziehen rückgängig.`,
    `Auch aus dem Zähler muss die Wurzel gezogen werden: √(${u}/${v}) = √${u}/√${v}.`,
  ];
  const wi = randInt(rng, 0, wrongs.length - 1);
  const all = shuffle(rng, [...right, wrongs[wi]]);
  const bad = all.indexOf(wrongs[wi]);
  const msgs: Record<number, string> = {};
  all.forEach((c, i) => { if (i !== bad) msgs[i] = "Dieser Schritt stimmt und gehört zur Begründung."; void c; });
  const checkHints = [
    `Prüfe $(\\sqrt{${u}})^2$: Nimm √${u} mit sich selbst mal. Welche Zahl kommt heraus?`,
    `Prüfe, ob aus Teilen ein Minus wird: √${u} : √${v} ist ein Quotient. Schreibe ihn als Bruch.`,
    `Rechne $(\\sqrt{${u}})^2$ aus und setze das Ergebnis in den Zähler ein.`,
    `Prüfe das Vorzeichen: √${u} und √${v} sind beide positiv, auch wenn ${u} < ${v} ist. Was wird aus dem Bruch?`,
    `Ziehe auf der linken Seite die Wurzel aus Zähler und Nenner einzeln. Was steht dann im Zähler?`,
    `Rechne $(\\sqrt{${u}})^2$ aus: Nimm √${u} mit sich selbst mal. Was bleibt unter der Wurzel?`,
    `Ziehe aus ${u}/${v} die Wurzel: Zähler und Nenner einzeln. Was steht dann über dem Bruchstrich?`,
  ];
  return {
    steps: [
      { ...stepW(`Ein Kärtchen gehört nicht zur Begründung von $${Q} = \\sqrt{\\frac{${u}}{${v}}}$. Welches?`, [choiceFixed(all, bad, msgs)], `Gehe die ${all.length} Kärtchen einzeln durch: Stimmt jede Umformung?`, `Falsch ist: ${wrongs[wi]}`, [
        wl("Die richtigen Kärtchen erkennen", "Zur Begründung gehören vier Schritte: die Voraussetzung, das Quadrieren des Quotienten, das Auflösen der Wurzeln im Quadrat und der Schluss, dass der Quotient nicht negativ ist."),
        wl("Das falsche Kärtchen", `${whys[wi]} Deshalb gehört dieses Kärtchen nicht zur Begründung.`, `${["(√u/√v)² = u²/v²", "√u/√v = √u − √v", "(√u)²/(√v)² = 2√u/(2√v)", "√u/√v < 0 für u < v", "√u/√v = √(u − v)", "(√u)² = u²", "√(u/v) = u/√v"][wi].replace(/u/g, u).replace(/v/g, v)}`),
      ]), hintRetry: checkHints[wi] },
      { ...stepW("Bring die übrigen Schritte in die richtige Reihenfolge.", [sortFixed(rng, right)], `Die ${right.length} Schritte bauen aufeinander auf. Welcher muss zuerst kommen, damit die Wurzeln definiert sind?`, "Voraussetzung, linke Seite quadrieren, Wurzeln auflösen, nicht negativ – also die Wurzel aus dem Quotienten.", [
        wl("1. Voraussetzung", `Zuerst klärst du, wofür die Aussage gilt: ${u} ≥ 0, damit √${u} definiert ist, und ${v} > 0, damit √${v} definiert ist und nicht durch 0 geteilt wird.`, `${u} ≥ 0 und ${v} > 0`),
        wl("2. Den Quotienten quadrieren", `Wie beim Produkt quadrierst du die linke Seite. Ein Bruch wird quadriert, indem man Zähler und Nenner quadriert.`, `(√${u}/√${v})² = (√${u})² / (√${v})²`),
        wl("3. Wurzeln im Quadrat auflösen", `Quadrieren hebt das Wurzelziehen auf: (√${u})² = ${u} und (√${v})² = ${v}.`, `(√${u})² / (√${v})² = ${u}/${v}`),
        wl("4. Schluss", `Der Quotient √${u}/√${v} hat also das Quadrat ${u}/${v}. Er ist nicht negativ, weil Zähler und Nenner es sind. Nur die Wurzel aus ${u}/${v} ist die nicht negative Zahl mit diesem Quadrat.`, `√${u}/√${v} = √(${u}/${v})`),
      ]), hintRetry: `Beginne mit der Voraussetzung ${u} ≥ 0 und ${v} > 0.` },
    ],
  };
}

// ===========================================================================
// Streifzug: Werte von Wurzeln bestimmen

const HEAD = [["Stufe"], ["untere Grenze"], ["Quadrat"], ["obere Grenze"], ["Quadrat"]];

function intervallRow(label: string, lo: number, step: number, a: number, gaps: boolean, decimal: boolean) {
  const hi = cl(lo + step);
  if (!gaps) return [[label], [fd(lo)], [fd(lo * lo)], [fd(hi)], [fd(hi * hi)]];
  return [[label],
    [num(lo, { decimal, mistakes: [{ value: lo - step, message: `Es geht enger: Prüfe, ob ${fd(lo)}² noch kleiner als ${fd(a)} ist.` }] })],
    [num(lo * lo, { decimal })],
    [num(hi, { decimal, mistakes: [{ value: hi + step, message: `Es geht enger: Prüfe, ob ${fd(hi)}² schon größer als ${fd(a)} ist.` }] })],
    [num(hi * hi, { decimal })]];
}

function intervall1(_l: Level, rng: Rng): Draft {
  const as = distinctN(2, () => { for (;;) { const x = randInt(rng, 2, 200); if (!isSquare(x)) return x; } });
  return {
    steps: [stepW("Grenze die Wurzeln zwischen zwei benachbarten natürlichen Zahlen ein und prüfe durch Quadrieren.", [{
      t: "table", head: [["Wurzel"], ["untere Grenze"], ["Quadrat"], ["obere Grenze"], ["Quadrat"]], rowHeads: true,
      rows: as.map((a) => { const n = Math.floor(Math.sqrt(a)); const r = intervallRow("", n, 1, a, true, false); r[0] = [sqT(a)]; return r; }),
    }], `Probiere bei ${as[0]} die Quadrate der natürlichen Zahlen durch. Wo wird das Quadrat größer als ${as[0]}?`,
    as.map((a) => { const n = Math.floor(Math.sqrt(a)); return `${n}² = ${n * n} < ${a} < ${(n + 1) ** 2} = ${n + 1}²`; }).join("; "),
    as.flatMap((a) => {
      const n = Math.floor(Math.sqrt(a));
      return [
        wl(`Untere Grenze für √${a}`, `Suche die größte natürliche Zahl, deren Quadrat noch kleiner als ${a} ist. Probiere ${n}.`, `${n}² = ${n * n} < ${a}`),
        wl(`Obere Grenze für √${a}`, `Die nächste natürliche Zahl, ${n + 1}, hat schon ein Quadrat über ${a}.`, `${n + 1}² = ${(n + 1) ** 2} > ${a}`, `${n} < √${a} < ${n + 1}`),
      ];
    }))],
  };
}

function intervall2(_l: Level, rng: Rng): Draft {
  const a = (() => { for (;;) { const x = randInt(rng, 2, 99); if (!isSquare(x)) return x; } })();
  const n = Math.floor(Math.sqrt(a)), t = Math.floor(Math.sqrt(a) * 10) / 10;
  return {
    steps: [stepW(`Grenze ${sqT(a)} durch Intervallschachtelung auf Zehntel ein.`, [{
      t: "table", head: HEAD, rowHeads: true, rows: [intervallRow("Einer", n, 1, a, true, true), intervallRow("Zehntel", t, 0.1, a, true, true)],
    }], `Quadriere die Zehntel ab der Einer-Grenze nacheinander. Wann übersteigt das Quadrat ${a}?`,
    `${n}² = ${n * n} < ${a} < ${(n + 1) ** 2}; ${fd(t)}² = ${fd(t * t)} < ${a} < ${fd((t + 0.1) ** 2)} = ${fd(t + 0.1)}²`, [
      wl("Stufe Einer", `Suche zuerst die natürlichen Zahlen, zwischen denen die Wurzel liegt: ${n}² ist kleiner als ${a}, ${n + 1}² größer.`, `${n}² = ${n * n} < ${a} < ${(n + 1) ** 2} = ${n + 1}²`, `${n} < √${a} < ${n + 1}`),
      wl("Stufe Zehntel", `Teile das Intervall in zehn gleich lange Stücke. Quadriere Zehntel für Zehntel ab ${n}, bis das Quadrat größer als ${a} wird. Die untere Grenze ist die letzte Zahl, deren Quadrat noch kleiner als ${a} ist.`, `${fd(t)}² = ${fd(t * t)} < ${a}`, `${fd(t + 0.1)}² = ${fd((t + 0.1) ** 2)} > ${a}`, `${fd(t)} < √${a} < ${fd(t + 0.1)}`),
    ])],
  };
}

function intervall3(_l: Level, rng: Rng): Draft {
  const a = (() => { for (;;) { const x = randInt(rng, 2, 99); if (!isSquare(x)) return x; } })();
  const r = Math.sqrt(a);
  const n = Math.floor(r), t = Math.floor(r * 10) / 10, h = Math.floor(r * 100) / 100;
  return {
    steps: [{ ...stepW(`Setze die Intervallschachtelung für ${sqT(a)} auf Hundertstel fort und runde dann auf Hundertstel.`, [
      { t: "table", head: HEAD, rowHeads: true, rows: [intervallRow("Einer", n, 1, a, false, true), intervallRow("Zehntel", t, 0.1, a, false, true), intervallRow("Hundertstel", h, 0.01, a, true, true)] },
      text(`${sqT(a)} ≈ `, num(r, { round: 2, mistakes: [{ value: h + 0.01, message: "Runde genau: Schau auf die dritte Nachkommastelle." }] })),
    ], `Quadriere die Hundertstel ab der Zehntel-Grenze nacheinander. Wann wird das Quadrat größer als ${a}?`,
    `${fd(h)}² = ${fd(h * h)} < ${a} < ${fd((h + 0.01) ** 2)} = ${fd(h + 0.01)}²; √${a} ≈ ${fr(r, 2)}`, [
      wl("Stufe Einer und Zehntel", "Die beiden ersten Stufen sind schon eingetragen: Die Wurzel liegt zwischen den Grenzen der Zehntel-Stufe.", `${n} < √${a} < ${n + 1}`, `${fd(t)} < √${a} < ${fd(cl(t + 0.1))}`),
      wl("Stufe Hundertstel", `Teile das Zehntel-Intervall in zehn Stücke und quadriere Hundertstel für Hundertstel (mit dem Taschenrechner), bis das Quadrat größer als ${a} ist.`, `${fd(h)}² = ${fd(h * h)} < ${a}`, `${fd(cl(h + 0.01))}² = ${fd((h + 0.01) ** 2)} > ${a}`, `${fd(h)} < √${a} < ${fd(cl(h + 0.01))}`),
      wl("Auf Hundertstel runden", `Zum Runden prüfst du die Mitte des Intervalls ${fd(cl(h + 0.005))}. Ist ihr Quadrat ${(h + 0.005) ** 2 < a ? "kleiner" : "größer"} als ${a}, liegt die Wurzel ${(h + 0.005) ** 2 < a ? "über" : "unter"} der Mitte und wird zu ${(h + 0.005) ** 2 < a ? `der oberen Grenze ${fd(cl(h + 0.01))}` : `der unteren Grenze ${fd(h)}`} gerundet.`, `${fd(cl(h + 0.005))}² = ${fd(rd((h + 0.005) ** 2, 6))} ${(h + 0.005) ** 2 < a ? "<" : ">"} ${a}`, `√${a} ≈ ${fr(r, 2)}`),
    ]), hintRetry: `Beginne bei der Zehntel-Grenze ${fd(t)}: ${fd(t)}² = ${fd(t * t)} < ${a}. Quadriere dann die Hundertstel.` }],
  };
}

const NONSQ = [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30];

function naeherung1(_l: Level, rng: Rng): Draft {
  const [k, d, w] = (() => { for (;;) { const kk = pick(rng, NONSQ), dd = pick(rng, [2, 2, 3]), ww = rd(Math.sqrt(kk), dd); if ((fd(ww).split(",")[1] ?? "").length === dd) return [kk, dd, ww]; } })();
  const w2 = cl(w * w, 8);
  const wInt = Math.round(w * 10 ** d);
  const cmpAns = w2 < k ? 0 : 2;
  const st = rng() < 0.5
    ? { s: `${fd(w)} ist ein Näherungswert für $\\sqrt{${k}}$.`, ok: true }
    : { s: `$\\sqrt{${k}}$ ist genau ${fd(w)}.`, ok: false };
  return {
    steps: [
      { ...stepW(`Quadriere den Näherungswert ${fd(w)} für $\\sqrt{${k}}$.`, [mb().t(`${tn(w)}^2 = `).gap(num(w2, { mistakes: [{ value: w * 2, message: "Quadrieren heißt mit sich selbst malnehmen." }, { value: k, message: `Tippe genau: ${fd(w)} · ${fd(w)} hat ${2 * d} Nachkommastellen.` }] })).done(),
        text(`¤${tn(w)}^2¤ ist `, sel(["kleiner als", "gleich", "größer als"], cmpAns, { 1: "Vergleiche alle Nachkommastellen." }), ` ${k}.`)],
      `Quadriere ${fd(w)} genau, mit allen Nachkommastellen. Vergleiche das Ergebnis mit ${k}.`, `${fd(w)}² = ${fd(w2)} ${cmpAns === 0 ? "<" : ">"} ${k}`, [
        wl("Näherungswert quadrieren", `Tippe ${fd(w)} genau in den Taschenrechner ein und nimm es mit sich selbst mal. Das Ergebnis hat ${nk(2 * d)}, weil ${fd(w)} ${nk(d)} hat.`, `${fd(w)}² = ${fd(w2)}`),
        wl("Mit der Zahl unter der Wurzel vergleichen", `Wäre ${fd(w)} genau √${k}, käme beim Quadrieren genau ${k} heraus. Hier kommt ${fd(w2)} heraus, das ist ${cmpAns === 0 ? "kleiner" : "größer"} als ${k}.`, `${fd(w2)} ${cmpAns === 0 ? "<" : ">"} ${k}`),
        wl("Schluss", `${fd(w)} ist nur ein Näherungswert: ${cmpAns === 0 ? "Er ist ein bisschen zu klein" : "Er ist ein bisschen zu groß"}, aber sehr nah an √${k}.`),
      ]), hintRetry: `Schreibe ${fd(w)} als ${wInt}/${10 ** d}. Dann ist ${fd(w)}² = ${wInt}²/${10 ** (2 * d)}, rechne ${wInt} · ${wInt} aus.` },
      stepW("Stimmt die Aussage?", [text(st.s + " ", sel(WF, st.ok ? 0 : 1, { [st.ok ? 1 : 0]: st.ok ? "Ein Näherungswert muss nicht genau stimmen – er liegt nur nah dran." : `${fd(w)}² ergibt nicht genau ${k}.` }))],
        `Das Quadrat von ${fd(w)} ist nicht genau ${k}. Darf ein Näherungswert trotzdem nah an √${k} liegen?`, st.ok ? `${fd(w)} liegt nah an √${k}, ist aber nicht genau.` : `Wegen ${fd(w)}² = ${fd(w2)} ≠ ${k} ist √${k} nicht genau ${fd(w)}.`, [
        wl("Ergebnis des Quadrierens nutzen", `Aus der ersten Aufgabe weißt du: ${fd(w)}² = ${fd(w2)}. Das ist nicht genau ${k}, aber sehr nah dran.`, `${fd(w)}² = ${fd(w2)} ≠ ${k}`),
        wl("Aussage beurteilen", st.ok ? `Ein Näherungswert muss nicht genau stimmen, er soll nur nah an der Wurzel liegen. Die Aussage „${fd(w)} ist ein Näherungswert“ stimmt also.` : `Weil ${fd(w)}² nicht genau ${k} ergibt, ist √${k} nicht genau ${fd(w)}. Die Aussage stimmt nicht.`),
      ]),
    ],
  };
}

function naeherung2(_l: Level, rng: Rng): Draft {
  const k = pick(rng, NONSQ);
  const r = Math.sqrt(k);
  const digits = 10 - String(Math.floor(r)).length;
  const disp = r.toFixed(digits);
  const lo3 = Math.floor(r * 1000) / 1000;
  const pool: Stmt[] = [
    { tex: `Die Anzeige ist der genaue Wert von $\\sqrt{${k}}$.`, ok: false, why: `√${k} hat unendlich viele Nachkommastellen – der Taschenrechner zeigt nur einen gerundeten Wert.` },
    { tex: `$\\sqrt{${k}}$ hat unendlich viele Nachkommastellen.`, ok: true, why: `${k} ist keine Quadratzahl, deshalb bricht √${k} nie ab.` },
    { tex: "Die Anzeige ist ein gerundeter Wert.", ok: true, why: "Der Taschenrechner hat nur Platz für 10 Ziffern." },
    { tex: `Quadriert man die Anzeige genau, erhält man genau ${k}.`, ok: false, why: "Der angezeigte Wert ist gerundet, sein Quadrat weicht ein kleines bisschen ab." },
    { tex: `$\\sqrt{${k}}$ liegt zwischen ${fd(lo3)} und ${fd(cl(lo3 + 0.001))}.`, ok: true, why: `${fd(lo3)}² < ${k} < ${fd(cl(lo3 + 0.001))}².` },
    { tex: `Die Nachkommastellen von $\\sqrt{${k}}$ wiederholen sich irgendwann periodisch.`, ok: false, why: `√${k} ist weder abbrechend noch periodisch.` },
  ];
  const rows = mixOk(rng, pool, 3);
  return {
    steps: [stepW("Stimmen die Aussagen?", [text(`Der Taschenrechner zeigt für $\\sqrt{${k}}$ die Anzeige ${disp.replace(".", ",")}.`), {
      t: "table", head: [["Aussage"], ["stimmt?"]], rows: rows.map((x) => [[x.tex], [sel(WF, x.ok ? 0 : 1, { [x.ok ? 1 : 0]: x.why })]]),
    }], `Vergleiche die angezeigten Ziffern mit ${k}. Ist ${k} eine Quadratzahl?`, rows.map((x) => `${x.ok ? "wahr" : "falsch"}: ${x.why}`).join(" "),
      rows.map((x, i) => wl(`Aussage ${i + 1} prüfen`, `${i === 0 ? `Der Taschenrechner zeigt nur etwa 10 Ziffern an. ${k} ist keine Quadratzahl, deshalb hat √${k} unendlich viele Nachkommastellen, die sich nicht wiederholen. ` : ""}${x.tex.startsWith("$") ? x.tex : `„${x.tex}“`} ${x.why} Die Aussage ist also ${x.ok ? "wahr" : "falsch"}.`)))],
  };
}

function naeherung3(_l: Level, rng: Rng): Draft {
  const k = pick(rng, NONSQ);
  const q = pick(rng, [16, 25, 36, 49, 64, 81, 121, 144]);
  const S = [
    { h: `Ist ${k} eine Quadratzahl? Was heißt das für die Nachkommastellen von √${k}?`, s: `Die Intervallschachtelung für $\\sqrt{${k}}$ endet irgendwann mit dem genauen Wert.`, ok: false,
      reason: `$\\sqrt{${k}}$ hat unendlich viele Nachkommastellen, die sich nicht periodisch wiederholen.`,
      wrong: ["Der Taschenrechner zeigt nur zehn Ziffern an.", "Die Intervalle werden mit jeder Stufe größer.", "Man rechnet bei der Schachtelung nur mit ganzen Zahlen."], fb: "Denk an die Nachkommastellen einer Wurzel, die keine natürliche Zahl ist." },
    { h: `Ist ${q} eine Quadratzahl? Was ist dann √${q}, und braucht man noch weitere Stufen?`, s: `Die Intervallschachtelung für $\\sqrt{${q}}$ endet nach der ersten Stufe.`, ok: true,
      reason: `$\\sqrt{${q}}$ ist eine natürliche Zahl – sie ist selbst schon eine Grenze.`,
      wrong: ["Jede Intervallschachtelung endet nach einer Stufe.", "Die Zahl unter der Wurzel ist größer als 10.", "Man rechnet nur mit ganzen Zahlen."], fb: `Ist ${q} eine Quadratzahl?` },
    { h: `Wie lang ist das Intervall bei Einern, wie lang bei Zehnteln? Vergleiche die beiden Längen.`, s: "Mit jeder Stufe wird das Intervall zehnmal so kurz.", ok: true,
      reason: "Man teilt das Intervall in zehn gleich lange Teile: erst Einer, dann Zehntel, dann Hundertstel …",
      wrong: ["Man halbiert das Intervall in jeder Stufe.", "Die untere Grenze wird jedes Mal verdoppelt.", "Die Intervalle bleiben gleich lang, sie werden nur verschoben."], fb: "Vergleiche die Länge der Intervalle: von Einern zu Zehnteln zu Hundertsteln." },
    { h: `Ist ${k} eine Quadratzahl? Kann √${k} dann eine abbrechende Dezimalzahl sein?`, s: `Wenn man lange genug rechnet, kennt man $\\sqrt{${k}}$ als abbrechende Dezimalzahl.`, ok: false,
      reason: `$\\sqrt{${k}}$ hat unendlich viele Nachkommastellen, die sich nicht periodisch wiederholen.`,
      wrong: ["Der Taschenrechner zeigt nur zehn Ziffern an.", "Man darf höchstens bis auf Hundertstel rechnen.", "Die Intervalle werden mit jeder Stufe größer."], fb: "Denk an die Nachkommastellen einer Wurzel, die keine natürliche Zahl ist." },
    { h: `Was weißt du nach der Zehntel-Stufe über die erste Nachkommastelle von √${k}? Und nach der Hundertstel-Stufe über die zweite?`, s: `Jede Stufe liefert eine weitere sichere Nachkommastelle von $\\sqrt{${k}}$.`, ok: true,
      reason: "Die Wurzel liegt zwischen den Grenzen; die untere Grenze liefert die Ziffern bis zu dieser Stelle.",
      wrong: ["Die Wurzel ist immer genau die Mitte des Intervalls.", "Die obere Grenze ist immer der genaue Wert.", "Der Taschenrechner rundet immer auf."], fb: "Was weißt du nach der Zehntel-Stufe sicher über die erste Nachkommastelle?" },
  ];
  const s = pick(rng, S);
  return {
    steps: [
      stepW("Stimmt die Aussage?", [text(s.s + " ", sel(WF, s.ok ? 0 : 1, { [s.ok ? 1 : 0]: s.fb }))], s.h, `${s.ok ? "Die Aussage stimmt" : "Die Aussage stimmt nicht"}: ${s.reason}`, [
        wl("Aussage verstehen", `Die Aussage lautet: ${s.s} Bei einer Intervallschachtelung gibt man in jeder Stufe eine Stelle mehr an: erst Einer, dann Zehntel, dann Hundertstel. Das Intervall wird dabei in jeder Stufe auf ein Zehntel der Länge verkürzt.`),
        wl("Aussage prüfen", `${s.reason} Die Aussage ist also ${s.ok ? "wahr" : "falsch"}.`),
      ]),
      stepW("Welche Begründung passt?", [choiceMixed(rng, s.reason, s.wrong.map((w) => ({ text: w, message: "Das stimmt nicht oder begründet die Aussage nicht." })))], `Von den ${s.wrong.length + 1} Begründungen erklärt nur eine die Aussage selbst. Prüfe, worauf sich jede bezieht.`, s.reason, [
        wl("Anforderung an die Begründung", `Eine passende Begründung erklärt, warum die Aussage ${s.ok ? "stimmt" : "nicht stimmt"}. Ein Satz, der nur etwas anderes feststellt, zählt nicht.`),
        wl("Richtige Begründung", `${s.reason}`),
      ]),
    ],
  };
}

// wurzel-heron ------------------------------------------------------------------------

function heron1(_l: Level, rng: Rng): Draft {
  for (;;) {
    const a = randInt(rng, 5, 99);
    if (isSquare(a)) continue;
    const divs = [1, 2, 4, 5].filter((d) => d * d < a && Math.abs((a / d) * 100 - Math.round((a / d) * 100)) < 1e-9);
    const x = pick(rng, divs);
    const y = cl(a / x), mean = cl((x + y) / 2);
    const ctx = pick(rng, ["Rechteck", "rechteckiges Beet"]);
    return {
      steps: [stepW(`Ein ${ctx} hat den Flächeninhalt ${a} m² und die Seite ${fd(x)} m. Berechne die andere Seite und den Mittelwert der beiden Seiten.`, [{
        t: "table", head: [["Seite x"], [`andere Seite ${a} : x`], ["Mittelwert"]],
        rows: [[[`${fd(x)}`], [num(y, { unit: "m", mistakes: [{ value: a - x, message: "Die andere Seite ist a : x, nicht a − x." }] })], [num(mean, { unit: "m", mistakes: [{ value: x + y, message: "Teile die Summe noch durch 2." }] })]]],
      }], `Die eine Seite ist ${fd(x)} m. Welche Rechnung liefert aus ${a} m² die andere Seite?`, `${a} : ${fd(x)} = ${fd(y)}; (${fd(x)} + ${fd(y)}) : 2 = ${fd(mean)} (zum Vergleich: √${a} ≈ ${fr(Math.sqrt(a), 2)})`, [
        wl("Andere Seite berechnen", `Rechteck: Seite mal Seite ist der Flächeninhalt. Wenn die eine Seite ${fd(x)} m lang ist, rechnest du die andere durch Teilen aus.`, `${a} m² : ${fd(x)} m = ${fd(y)} m`, `Probe: ${fd(x)} m · ${fd(y)} m = ${a} m²`),
        wl("Mittelwert bilden", "Der Mittelwert ist die Summe der beiden Seiten geteilt durch 2. Er liegt genau zwischen den beiden Seiten und ist ein besserer Schätzwert für √" + a + " als jede einzelne Seite.", `(${fd(x)} m + ${fd(y)} m) : 2 = ${fd(x + y)} m : 2 = ${fd(mean)} m`),
      ])],
    };
  }
}

function heron2(_l: Level, rng: Rng): Draft {
  for (;;) {
    const a = randInt(rng, 3, 60);
    if (isSquare(a)) continue;
    let x = rng() < 0.5 ? 1 : Math.floor(Math.sqrt(a)) + (rng() < 0.5 ? 1 : 0);
    if (x === 0) x = 1;
    const rows: { x: number; y: number; m: number }[] = [];
    let ok = true;
    for (let i = 0; i < 3; i++) {
      const yExact = a / x;
      const y = rd(yExact, 3);
      const m1 = rd((x + y) / 2, 3), m2 = rd((x + yExact) / 2, 3);
      if (m1 !== m2) { ok = false; break; }
      rows.push({ x, y: yExact, m: (x + y) / 2 });
      x = m1;
    }
    if (!ok) continue;
    return {
      steps: [stepW(`Nähere $\\sqrt{${a}}$ mit dem Heron-Verfahren an. Runde alle Werte auf Tausendstel.`, [{
        t: "table", head: [["Schritt"], ["Seite ¤x¤"], ["¤a \\mathbin{:} x¤"], ["Mittelwert"]], rowHeads: true,
        rows: rows.map((r, i) => [[String(i + 1)], [i === 0 ? fd(r.x) : num(r.x, { decimal: true })], [num(r.y, { round: 3 })], [num(r.m, { round: 3, mistakes: [{ value: r.x + rd(r.y, 3), message: "Teile die Summe noch durch 2." }] })]]),
      }], `Die Spalte ${a} : x ist schon benannt. Welche Rechnung ergibt den Mittelwert aus x und ${a} : x?`,
      rows.map((r, i) => `${i + 1}: ${a} : ${fd(rd(r.x, 3))} ≈ ${fr(r.y, 3)}, Mittelwert ≈ ${fr(r.m, 3)}`).join("; ") + `; √${a} ≈ ${fr(Math.sqrt(a), 3)}`, [
        wl("Das Verfahren", `Starte mit einer Seite x. Die andere Seite ist ${a} : x, denn Seite mal Seite soll ${a} ergeben. Der Mittelwert der beiden Seiten ist die neue Seite x für den nächsten Schritt. So kommen die Seiten der Wurzel immer näher.`),
        ...rows.map((r, i) => wl(`Schritt ${i + 1}`, i === 0 ? `Starte mit x = ${fd(r.x)}.` : `Der Mittelwert aus Schritt ${i} ist die neue Seite x = ${fr(r.x, 3)}.`, `${a} : ${fd(rd(r.x, 3))} ≈ ${fr(r.y, 3)}`, `(${fd(rd(r.x, 3))} + ${fr(r.y, 3)}) : 2 ≈ ${fr(r.m, 3)}`)),
        wl("Ergebnis", `Zum Vergleich: √${a} ≈ ${fr(Math.sqrt(a), 3)}. Schon nach wenigen Schritten liegt der Mittelwert nah dran.`, `√${a} ≈ ${fr(Math.sqrt(a), 3)}`),
      ])],
    };
  }
}

function heronSteps(a: number, x0: number): number {
  const want = rd(Math.sqrt(a), 3);
  let x = x0;
  for (let i = 1; i < 30; i++) { x = (x + a / x) / 2; if (rd(x, 3) === want) return i; }
  return 30;
}

/** kein Schritt liegt auf einer Rundungsgrenze zur dritten Nachkommastelle */
function heronRoundSafe(a: number): boolean {
  const starts = [1, Math.floor(Math.sqrt(a)), Math.ceil(Math.sqrt(a)), Math.round(a / 4), Math.round(a / 3), Math.round(a / 2)];
  for (const s0 of starts) {
    if (s0 <= 0) continue;
    let x = s0;
    for (let i = 1; i < 30; i++) {
      x = (x + a / x) / 2;
      if (Math.abs(((x * 1000) % 1) - 0.5) < 1e-3) return false;
    }
  }
  return true;
}

function heron3(_l: Level, rng: Rng): Draft {
  for (;;) {
    const a = randInt(rng, 10, 200);
    if (isSquare(a)) continue;
    const n = Math.floor(Math.sqrt(a));
    if (a - n * n === (n + 1) ** 2 - a) continue;
    if (!heronRoundSafe(a)) continue;
    const near = a - n * n <= (n + 1) ** 2 - a ? n : n + 1;
    const s1 = heronSteps(a, 1), sn = heronSteps(a, near);
    if (rd((near + a / near) / 2, 3) === rd(Math.sqrt(a), 3)) continue;
    // zweiter Vergleich: ein mittlerer Startwert (ändert die Antwort von Aufgabe zu Aufgabe)
    const mids = [Math.round(a / 4), Math.round(a / 3), Math.round(a / 2), near + 3, Math.max(2, near - 3)].filter((v) => v !== 1 && v !== near && v > 0 && heronSteps(a, v) > sn);
    if (!mids.length) continue;
    const mid = pick(rng, mids);
    const sm = heronSteps(a, mid);
    return {
      steps: [
        { ...stepW(`Wähle für $\\sqrt{${a}}$ einen guten Startwert: eine natürliche Zahl, deren Quadrat möglichst nah an ${a} liegt.`, [text("Startwert x = ", num(near, { mistakes: [{ value: near === n ? n + 1 : n, message: "Vergleiche die Abstände der beiden Quadratzahlen zu " + a + "." }, { value: Math.round(a / 2), message: "Die Hälfte ist meist weit weg – welche Quadratzahl liegt nah?" }] }))],
          `Welche Quadratzahlen liegen direkt unter und über ${a}?`, `${n}² = ${n * n} und ${n + 1}² = ${(n + 1) ** 2}; näher an ${a} liegt ${near}² = ${near * near}.`, [
          wl("Quadratzahlen um die Zahl suchen", `Suche die Quadratzahlen direkt unter und direkt über ${a}.`, `${n}² = ${n * n} < ${a} < ${(n + 1) ** 2} = ${n + 1}²`),
          wl("Abstände vergleichen", `Der Startwert soll möglichst nah an √${a} liegen, also muss sein Quadrat möglichst nah an ${a} liegen. Vergleiche die Abstände.`, `${a} − ${n * n} = ${a - n * n}`, `${(n + 1) ** 2} − ${a} = ${(n + 1) ** 2 - a}`),
          wl("Startwert wählen", `Der kleinere Abstand gehört zu ${near}. Das ist der gute Startwert.`, `x = ${near}`),
        ]), hintRetry: `Vergleiche den Abstand von ${a} zu ${n * n} mit dem zu ${(n + 1) ** 2}. Der kleinere gehört zum besseren Startwert.` },
        { ...stepW(`Rechne mit dem Heron-Verfahren: Nach wie vielen Schritten stimmt der Mittelwert auf drei Nachkommastellen gerundet mit $\\sqrt{${a}}$ ≈ ${fr(Math.sqrt(a), 3)} überein?`, [
          text("mit Startwert 1: ", num(s1, { unit: "Schritte", mistakes: [{ value: s1 + 1, message: "Zähle nur die Schritte, in denen du einen Mittelwert berechnest." }, { value: s1 - 1, message: "Zähle nur die Schritte, in denen du einen Mittelwert berechnest." }] })),
          text(`mit Startwert ${mid}: `, num(sm, { unit: "Schritte", mistakes: [{ value: sm + 1, message: "Zähle nur die Schritte, in denen du einen Mittelwert berechnest." }] })),
        ], `Ein Schritt: x und ${a} : x berechnen, Mittelwert bilden. Rechne mit den ungerundeten Werten weiter und runde nur zum Vergleichen.`,
        `Startwert 1: ${s1} Schritte; Startwert ${mid}: ${sm} Schritte; mit dem guten Startwert ${near} wären es nur ${sn} – ein guter Startwert spart Arbeit.`, [
          wl("Ein Schritt des Verfahrens", `Ein Schritt heißt: ${a} : x rechnen und den Mittelwert von x und ${a} : x bilden. Dieser Mittelwert ist das neue x. Rechne mit den ungerundeten Werten weiter und runde nur, um mit ${fr(Math.sqrt(a), 3)} zu vergleichen.`, `(x + ${a} : x) : 2`),
          wl("Startwert 1", `Mit x = 1 startest du weit weg von √${a}. Die Mittelwerte nähern sich Schritt für Schritt, bis der Wert auf drei Nachkommastellen gerundet ${fr(Math.sqrt(a), 3)} ist. Das dauert ${s1} Schritte. Der erste Schritt sieht so aus:`, `(1 + ${a} : 1) : 2 = ${fr((1 + a) / 2, 3)}`, `√${a} ≈ ${fr(Math.sqrt(a), 3)}`),
          wl(`Startwert ${mid}`, `Mit x = ${mid} startest du näher an √${a}, aber noch nicht so nah wie mit dem guten Startwert ${near}. Nach ${sm} Schritten stimmt der Wert. Der erste Schritt sieht so aus:`, `(${mid} + ${a} : ${mid}) : 2 = ${fr((mid + a / mid) / 2, 3)}`, `√${a} ≈ ${fr(Math.sqrt(a), 3)}`),
          wl("Fazit", `Mit dem guten Startwert ${near} wären es nur ${sn} Schritte. Je näher der Startwert an √${a} liegt, desto weniger Schritte brauchst du.`),
        ]), hintRetry: `Rechne den ersten Schritt mit Startwert 1: (1 + ${a}) : 2 = ${fr((1 + a) / 2, 3)}. Danach wiederholst du den Schritt mit diesem Mittelwert.` },
      ],
    };
  }
}

export const k9Section3: BlockDef[] = [
  blk("wurzel-produkt", byLevel(produkt1, produkt2, produkt3)),
  blk("wurzel-trennen", byLevel(trennen1, trennen2, trennen3)),
  blk("wurzel-summe-regel", byLevel(regel1, regel2, regel3)),
  blk("wurzel-teilweise", byLevel(teilweise1, teilweise2, teilweise3)),
  blk("wurzel-zusammenfassen", byLevel(zusammen1, zusammen2, zusammen3)),
  blk("wurzel-ausmultiplizieren", byLevel(ausmult1, ausmult2, ausmult3)),
  blk("wurzel-rechengesetz-begruenden", byLevel(begr12, begr12, begr3)),
  blk("wurzel-intervall", byLevel(intervall1, intervall2, intervall3)),
  blk("wurzel-naeherung-beurteilen", byLevel(naeherung1, naeherung2, naeherung3)),
  blk("wurzel-heron", byLevel(heron1, heron2, heron3)),
];


export const k9WurzelnBlocks: BlockDef[] = texFixBlocks([...k9Section1, ...k9Section3]);

