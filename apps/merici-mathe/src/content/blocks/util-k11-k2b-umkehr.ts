// Klasse 11 · Kapitel 2, Streifzug Umkehrfunktion (Blöcke umkehrfkt-*): Wertepaare tauschen, an y = x spiegeln, Einschränkung für die
// Umkehrbarkeit, Gleichung der Umkehrfunktion bestimmen. Umkehrfunktionen von Potenz- und Wurzelfunktionen schreibt das Kind im
// Formel-Baustein „a · x^(p/q)“ (Bruch-Gruppe für den Exponenten), lineare Umkehrfunktionen im Term-Feld.

import { chainTex, texNum } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, GridPointGap, Inline, Level, Pt, Rng } from "../types";
import {
  $, card, choice, coin, coord, FN, fmt, mathC, mathOf, mk, num, pick, Q, randInt, retry, sample, shuffle, step, text, wl, LETTERS,
  type Draft, type Win,
} from "./util-k11-k2b";

const ALL: Level[] = [1, 2, 3];
const blk = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });
const t = (v: number) => fmt(v);
const W6: Win = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
const inWin = (p: Pt) => p[0] >= -6 && p[0] <= 6 && p[1] >= -6 && p[1] <= 6;
const sup = (n: number) => String(n).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join("");
const tbl = (head: Inline[][], row: Inline[][]): Content => ({ t: "table", head, rows: [row], rowHeads: true });
const fr = (n: number, d: number): Inline => ({ frac: { num: n, den: d } });
/** Zahlenpaar als TeX */
const pairT = (x: number | string, y: number | string) => `(${typeof x === "number" ? texNum(x) : x} \\mid ${typeof y === "number" ? texNum(y) : y})`;
/** Quadrat-/n-te Wurzel als TeX */
const rootT = (n: number, arg: string) => (n === 2 ? `\\sqrt{${arg}}` : `\\sqrt[${n}]{${arg}}`);

// ===========================================================================
// umkehrfkt-wertepaare-spiegelung

function wertepaare(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const xs = sample(rng, [-3, -2, -1, 1, 2, 3], 4).sort((p, q) => p - q);
    const ys = xs.map((x) => x ** 3);
    const { px, py } = retry(() => { const px = randInt(rng, -5, 5), py = randInt(rng, -5, 5); return px !== py && px !== 0 && py !== 0 ? { px, py } : null; });
    const P: Pt = [px, py];
    const Pi: Pt = [py, px];
    const mistakes: GridPointGap["mistakes"] = ([
      [[-px, -py], "Bei der Spiegelung an y = x bleibt das Vorzeichen, die Koordinaten werden nur getauscht."],
      [[px, -py], "Bei der Spiegelung an y = x werden x und y getauscht – nicht an der x-Achse gespiegelt."],
      [[-px, py], "Bei der Spiegelung an y = x werden x und y getauscht – nicht an der y-Achse gespiegelt."],
      [[-py, -px], "Dieser Punkt entsteht durch Spiegelung an y = −x, nicht an y = x."],
    ] as [Pt, string][]).filter(([p]) => inWin(p) && (p[0] !== Pi[0] || p[1] !== Pi[1]) && !(p[0] === px && p[1] === py)).map(([p, message]) => ({ at: p, message, code: "spiegel.achse" }));
    const gap: GridPointGap = { gap: "gridpoint", label: "P′", answer: Pi, mistakes };
    return {
      steps: [
        step("Bilde die Wertepaare der Umkehrfunktion.", [
          mathC(`${name}(x) = x^{3}`),
          tbl([["x"], ...xs.map((x) => [t(x)])], [[name + "(x)"], ...ys.map((y) => [t(y)])]),
          text("Für die Umkehrfunktion sind x und y vertauscht:"),
          tbl([["x"], ...ys.map((y) => [t(y)])], [[`${name}⁻¹(x)`], ...xs.map((x) => [num(x, { mistakes: [mk(-x, "Die Werte werden getauscht, sie ändern nicht das Vorzeichen.", undefined, "tausch.vorzeichen")] })])]),
        ], `Oben steht (${t(xs[0])} | ${t(ys[0])}). Unten steht ${t(ys[0])} schon als x-Wert: Welcher alte x-Wert wird dort zum Funktionswert?`, xs.map((x, i) => `(${t(ys[i])} | ${t(x)})`).join(", "), [
          wl("Wertepaare von f", `Aus der oberen Tabelle lese ich die Paare (x | ${name}(x)) ab.`, xs.map((x, i) => pairT(x, ys[i])).join(",\\; ")),
          wl("x und y tauschen", `Bei der Umkehrfunktion tauschen x und y ihre Rollen: Der Funktionswert von ${name} wird zum x-Wert, der x-Wert von ${name} zum Funktionswert. Die Vorzeichen bleiben dabei, wie sie sind.`, xs.map((x, i) => pairT(ys[i], x)).join(",\\; ")),
          wl("Tabelle ausfüllen", `Unter jedem neuen x-Wert steht der alte x-Wert: ${xs.map((x, i) => `${name}⁻¹(${t(ys[i])}) = ${t(x)}`).join("; ")}.`),
        ]),
        step(`Spiegele den Punkt P an der gestrichelten Geraden y = x.`, [coord(W6, { graphs: [{ fn: "x", dashed: true, color: "muted" }], points: [{ at: P, label: "P" }], place: [gap] })],
          `P hat x = ${t(px)} und y = ${t(py)}. Welche dieser beiden Zahlen wird nach dem Spiegeln die x-Koordinate?`, `P(${t(px)} | ${t(py)}) wird zu P′(${t(py)} | ${t(px)})`, [
            wl("Regel", "Spiegeln an y = x vertauscht die Koordinaten."),
            wl("Ergebnis", `P(${t(px)} | ${t(py)}) → P′(${t(py)} | ${t(px)})`),
          ]),
      ],
    };
  }
  if (level === 2) {
    const n = pick(rng, [2, 3, 4]);
    const xs = sample(rng, n === 4 ? [1, 2, 3] : [1, 2, 3, 4], 3).sort((p, q) => p - q);
    const ys = xs.map((x) => x ** n);
        const win = { xMin: 0, xMax: 4, yMin: 0, yMax: 4 };
    const mk3 = (fn: string): Content => card([{ fn: "x", dashed: true, color: "muted", domain: [0, 4] }, { fn, domain: [0, 4] }], {}, win);
    const fns = [`x^${n}`, `x^(1/${n})`, "0.5*x"];
    const pos = shuffle(rng, [0, 1, 2]);
    const cards: Content[] = [];
    fns.forEach((f, i) => { cards[pos[i]] = mk3(f); });
    const left = [$(`${name}(x) = x^{${n}}\\ (x \\ge 0)`), $(`\\text{Umkehrfunktion von } ${name}`)];
    const answer = [pos[0], pos[1]];
    return {
      steps: [
        step(`Bilde die Wertepaare der Umkehrfunktion von ${name}.`, [
          mathC(`${name}(x) = x^{${n}}\\quad (x \\ge 0)`),
          tbl([["x"], ...xs.map((x) => [t(x)])], [[name + "(x)"], ...ys.map((y) => [t(y)])]),
          tbl([["x"], ...ys.map((y) => [t(y)])], [[`${name}⁻¹(x)`], ...xs.map((x) => [num(x, { mistakes: [mk(1 / x, "Der Kehrwert ist etwas anderes: Bei der Umkehrfunktion tauschen nur x und y ihre Rollen.", undefined, "tausch.kehrwert")].filter((m) => Math.abs(m.value * 100 - Math.round(m.value * 100)) < 1e-9) })])]),
        ], `In der oberen Tabelle steht (${t(xs[0])} | ${t(ys[0])}). Welches Paar gehört in der unteren Tabelle dazu?`, xs.map((x, i) => `(${t(ys[i])} | ${t(x)})`).join(", "), [
          wl("Wertepaare von f", `Aus der oberen Tabelle lese ich die Paare (x | ${name}(x)) ab.`, xs.map((x, i) => pairT(x, ys[i])).join(",\\; ")),
          wl("x und y tauschen", `Bei der Umkehrfunktion tauschen x und y ihre Rollen. Es wird nicht der Kehrwert gebildet, sondern nur getauscht.`, xs.map((x, i) => pairT(ys[i], x)).join(",\\; ")),
          wl("Tabelle ausfüllen", `Unter jedem neuen x-Wert steht der alte x-Wert: ${xs.map((x, i) => `${name}⁻¹(${t(ys[i])}) = ${t(x)}`).join("; ")}.`),
        ]),
        step("Ordne zu (gestrichelt: y = x).", [{ t: "match", left, right: LETTERS.slice(0, 3), answer, rightCards: cards, mistakes: [
          { left: 0, right: pos[1], message: `Der Graph von ${name} erreicht die Höhe 4 schon bei x ≈ ${t(Math.round(4 ** (1 / n) * 10) / 10)}: Er ist steil und liegt oberhalb der gestrichelten Geraden.` },
          { left: 0, right: pos[2], message: `${name} ist keine Gerade: Der Graph krümmt sich.` },
          { left: 1, right: pos[0], message: `Die Umkehrfunktion entsteht durch Spiegeln des Graphen von ${name} an der gestrichelten Geraden: Wo landet der Punkt, der oberhalb der Geraden liegt?` },
          { left: 1, right: pos[2], message: "Der Graph der Umkehrfunktion entsteht durch Spiegeln an y = x, nicht durch eine andere Potenz." },
        ] }], `${name}(x) = x^${n} (x ≥ 0): Welcher Graph verlässt das Fenster früh, welcher steigt langsam?`, `${name} → ${LETTERS[pos[0]]}, Umkehrfunktion → ${LETTERS[pos[1]]}`, [
          { ...wl("Graph von f", `${name}(x) = x^${n} (x ≥ 0) steigt immer steiler und liegt rechts von x = 1 oberhalb der gestrichelten Geraden y = x. Das ist der Graph, der das Fenster früh nach oben verlässt.`, `${name}(x) = x^{${n}}`), show: [cards[pos[0]]] },
          { ...wl("An y = x spiegeln", `Die Umkehrfunktion entsteht, indem ich den Graphen von ${name} an der gestrichelten Geraden spiegele: x und y tauschen die Rollen. Aus dem steilen Graphen oberhalb von y = x wird ein flacher Graph unterhalb von y = x, der nur langsam steigt.`, `${name}^{-1}(x) = x^{\\frac{1}{${n}}}`), show: [cards[pos[1]]] },
          wl("Die dritte Karte", `Die Gerade auf dem dritten Kärtchen (${LETTERS[pos[2]]}) ist weder der Graph von ${name} noch der der Umkehrfunktion: Beide sind gekrümmt.`),
          wl("Zuordnung", `${name} gehört zu Kärtchen ${LETTERS[pos[0]]}, die Umkehrfunktion zu Kärtchen ${LETTERS[pos[1]]}.`),
        ]),
      ],
    };
  }
  // Stufe 3: Brüche
  const kind = pick(rng, [1, 2]);
  const xs = kind === 1 ? sample(rng, [2, 3, 4, 5, 8], 3).sort((p, q) => p - q) : sample(rng, [2, 3, 4], 3).sort((p, q) => p - q);
  const dens = xs.map((x) => x ** kind);
  const texts = ["P(2\\mid 2)", "Q(1\\mid 3)", "R(-1\\mid -1)", "S(3\\mid -3)", "T(0{,}5\\mid 0{,}5)", "U(2\\mid 4)", "V(-3\\mid -3)", "W(0\\mid 1)"];
  const pts = retry(() => { const s = sample(rng, texts, 5); const k = s.filter((x) => isFixed(x)).length; return k >= 1 && k <= 3 ? s : null; });
  const answer = pts.map((s, i) => (isFixed(s) ? i : -1)).filter((i) => i >= 0);
  return {
    steps: [
      step(`Bilde die Wertepaare der Umkehrfunktion von ${name}.`, [
        mathC(`${name}(x) = x^{-${kind}}\\quad (x > 0)`),
        tbl([["x"], ...xs.map((x) => [String(x)])], [[name + "(x)"], ...dens.map((d) => [fr(1, d)])]),
        tbl([["x"], ...dens.map((d) => [fr(1, d)])], [[`${name}⁻¹(x)`], ...xs.map((x) => [num(x, { mistakes: [mk(1 / x, "Der Kehrwert ist etwas anderes: Bei der Umkehrfunktion tauschen nur x und y ihre Rollen.", undefined, "tausch.kehrwert")].filter((m) => Math.abs(m.value * 100 - Math.round(m.value * 100)) < 1e-9) })])]),
      ], `In der oberen Tabelle steht (${xs[0]} | 1/${dens[0]}). Welches Paar gehört in der unteren Tabelle dazu?`, xs.map((x, i) => `(1/${dens[i]} | ${x})`).join(", "), [
        wl("Wertepaare von f", `Aus der oberen Tabelle lese ich die Paare (x | ${name}(x)) ab. Hier ist ${name}(x) = ${kind === 1 ? "1/x" : "1/x²"}.`, xs.map((x, i) => pairT(String(x), `\\frac{1}{${dens[i]}}`)).join(",\\; ")),
        wl("x und y tauschen", "Bei der Umkehrfunktion tauschen x und y ihre Rollen. Der Bruch wird zum x-Wert, die ganze Zahl zum Funktionswert.", xs.map((x, i) => pairT(`\\frac{1}{${dens[i]}}`, String(x))).join(",\\; ")),
        wl("Tabelle ausfüllen", `Unter jedem Bruch steht die ganze Zahl von vorher: ${xs.map((x, i) => `${name}⁻¹(1/${dens[i]}) = ${x}`).join("; ")}.`),
      ]),
      step("Welche Punkte bleiben beim Spiegeln an y = x unverändert?", [{
        t: "choice", options: pts.map((s) => $(s)), answer, multiple: true,
        mistakes: pts.map((s, i) => (isFixed(s) ? { option: i, message: "Bei diesem Punkt sind x und y gleich: Nach dem Tauschen ist er derselbe.", short: "x = y: Dieser Punkt liegt auf y = x und bleibt fest." } : { option: i, message: "Bei diesem Punkt sind x und y verschieden: Nach dem Tauschen liegt er woanders.", short: "x ≠ y: Der Punkt wandert auf die andere Seite von y = x." })),
      }], "Ein Punkt bleibt fest, wenn x − y = 0 ist. Welche Punkte liegen auf y = x?", pts.filter(isFixed).map((s) => `$${s}$`).join(", "), [
        wl("Bedingung", "Beim Spiegeln an y = x werden x und y vertauscht. Ein Punkt bleibt nur dann, wo er ist, wenn das Vertauschen nichts ändert – also wenn x und y gleich sind (er liegt dann auf der Geraden y = x)."),
        ...pts.map((s, i) => {
          const m = s.match(/\((.*)\\mid (.*)\)/);
          const fixed = isFixed(s);
          return wl(`Punkt ${i + 1}`, `${$(s)}: ${fixed ? "x und y sind gleich – der Punkt bleibt fest." : "x und y sind verschieden – nach dem Tauschen liegt er woanders."}`, m ? `${m[1]} ${fixed ? "=" : "\\neq"} ${m[2]}` : undefined);
        }),
        wl("Auswahl", `Fest bleiben: ${pts.filter(isFixed).map((s) => $(s)).join(", ")}.`),
      ]),
    ],
  };
}
/** Punkt „P(a \mid b)“ liegt auf y = x? */
function isFixed(tex: string): boolean {
  const m = tex.match(/\((.*)\\mid (.*)\)/);
  return !!m && m[1].trim() === m[2].trim();
}

// ===========================================================================
// umkehrfkt-einschraenkung

function einschraenkung(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const n = pick(rng, [2, 2, 2, 4, 6]);
    const k = pick(rng, n === 2 ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] : n === 4 ? [2, 3, 4] : [2]);
    const y0 = k ** n;
    return {
      steps: [
        step(`Löse ${name}(x) = ${y0}.`, [mathC(`${name}(x) = x^{${n}}`), { t: "solset", answer: [-k, k], fields: 2, signed: true, noEmpty: true, allLabel: false, mistakes: [{ value: y0 / n, message: `Setze prüfend ein: ${t(y0 / n)}${sup(n)} ist nicht ${y0}.` }] }],
          `Welche Zahlen ergeben mit sich selbst ${n === 2 ? "multipliziert" : "hoch 4"} die ${y0}? Es gibt mehr als eine.`, `x = ${k} oder x = ${t(-k)}`, [
            wl("Gleichung", `Ich suche alle x mit ${name}(x) = ${y0}, also alle Zahlen, deren ${n}. Potenz ${y0} ist.`, `x^{${n}} = ${y0}`),
            wl("Erste Lösung", `${k}${sup(n)} = ${y0}, also ist x = ${k} eine Lösung.`, `${k}^{${n}} = ${y0}`),
            wl("Zweite Lösung", `Bei geradem Exponenten ist das Vorzeichen egal: Minus mal Minus ergibt Plus. Also gilt auch (−${k})${sup(n)} = ${y0}.`, `(-${k})^{${n}} = ${y0}`),
            wl("Lösungsmenge", `Es gibt genau diese beiden Lösungen.`, `L = \\{-${k}; ${k}\\}`),
          ]),
        step(`Ist ${name} auf ganz ℝ umkehrbar?`, [choice(rng, "Nein, zu einem y-Wert gehören zwei x-Werte.", ["Ja, zu jedem y-Wert gehört genau ein x-Wert.", "Ja, weil der Graph symmetrisch ist."], {
          "Ja, zu jedem y-Wert gehört genau ein x-Wert.": `Schau auf deine Lösung: Zu y = ${y0} gehören ${k} und ${t(-k)}.`,
          "Ja, aber nur für positive x.": `Symmetrie ist gerade der Grund dafür, dass zu y = ${y0} zwei x-Werte gehören.`,
        })], `Setze ${k} und ${t(-k)} in ${name}(x) ein: Kommt bei beiden dasselbe heraus?`, "Nein: Der Funktionswert wird von zwei Zahlen angenommen.", [
          wl("Was Umkehrbarkeit verlangt", "Eine Funktion ist umkehrbar, wenn zu jedem y-Wert genau ein x-Wert gehört. Nur dann kann die Umkehrfunktion jedem y eindeutig ein x zuordnen."),
          wl("Prüfen am Beispiel", `Zu y = ${y0} gehören zwei x-Werte: ${k} und ${t(-k)} (siehe erste Aufgabe).`, `${name}(${k}) = ${name}(-${k}) = ${y0}`),
          wl("Ergebnis", `Die Umkehrfunktion müsste ${y0} gleichzeitig auf ${k} und auf ${t(-k)} abbilden – das geht nicht. ${name} ist auf ganz ℝ nicht umkehrbar.`),
        ]),
      ],
    };
  }
  if (level === 2) {
    const all = [2, 3, 4, 5, 6, 7];
    const ns = retry(() => { const s = sample(rng, all, 4).sort((p, q) => p - q); const odd = s.filter((v) => v % 2).length; return odd >= 1 && odd <= 3 ? s : null; });
    const answer = ns.map((n, i) => (n % 2 ? i : -1)).filter((i) => i >= 0);
    const n2 = pick(rng, [2, 4, 6]);
    const x0 = pick(rng, [2, 3]);
    return {
      steps: [
        step("Welche Funktionen sind auf ganz ℝ umkehrbar?", [{ t: "choice", options: ns.map((n) => $(`x^{${n}}`)), answer, multiple: true, mistakes: ns.map((n, i) => (n % 2 ? { option: i, message: "Bei ungeradem Exponenten gehört zu jedem Wert nur ein x: Diese Funktion ist umkehrbar." } : { option: i, message: `Bei geradem Exponenten haben x und −x denselben Wert, z. B. ${t(2)}${sup(n)} = (−2)${sup(n)}.` })) }],
          `Prüfe ${ns.map((n) => `x${sup(n)}`).join(", ")} mit x = 2 und x = −2: Sind die Funktionswerte jeweils gleich?`, ns.filter((n) => n % 2).map((n) => `x${sup(n)}`).join(", "), [
            wl("Prüfmethode", "Eine Funktion ist nicht umkehrbar, wenn zwei verschiedene x-Werte denselben Funktionswert haben. Ich prüfe, ob x und −x denselben Wert ergeben, z. B. mit x = 2."),
            ...ns.map((n) => wl(`Exponent ${n}`, n % 2 ? `${n} ist ungerade: (−2)${sup(n)} = ${(-2) ** n}, aber 2${sup(n)} = ${2 ** n}. Die Werte sind verschieden. Hier gehört zu jedem y nur ein x: umkehrbar.` : `${n} ist gerade: (−2)${sup(n)} = ${(-2) ** n} = 2${sup(n)}. x und −x haben denselben Wert: nicht umkehrbar.`, n % 2 ? `(-2)^{${n}} = ${(-2) ** n} \\neq ${2 ** n} = 2^{${n}}` : `(-2)^{${n}} = ${(-2) ** n} = 2^{${n}}`)),
            wl("Auswahl", `Umkehrbar sind die Funktionen mit ungeradem Exponenten: ${ns.filter((n) => n % 2).map((n) => `x${sup(n)}`).join(", ")}.`),
          ]),
        step(`Finde ein x ≠ ${x0} mit demselben Funktionswert wie bei x = ${x0}.`, [mathC(`${name}(x) = x^{${n2}}`), text(`${name}(${x0}) = ${name}(`, num(-x0, { mistakes: [mk(x0, `Das ist dieselbe Stelle. Gesucht ist eine andere Zahl mit demselben Funktionswert.`, undefined, "gleiche-stelle")] }), ")")],
          `Der Exponent ist ${n2}. Welche Zahl außer ${x0} ergibt hoch ${n2} dasselbe?`, `${name}(${t(-x0)}) = ${(-x0) ** n2} = ${name}(${x0})`, [
            wl("Funktionswert bei " + x0, `Zuerst berechne ich ${name}(${x0}).`, `${name}(${x0}) = ${x0}^{${n2}} = ${x0 ** n2}`),
            wl("Gegenzahl probieren", `Bei geradem Exponenten kommt für x und −x dasselbe heraus, weil Minus mal Minus Plus ergibt. Ich probiere x = ${t(-x0)}.`, `${name}(-${x0}) = (-${x0})^{${n2}} = ${x0 ** n2}`),
            wl("Ergebnis", `${name}(${t(-x0)}) = ${name}(${x0}) = ${x0 ** n2}. Gesucht ist also x = ${t(-x0)}.`),
          ]),
      ],
    };
  }
  // Stufe 3
  const m = pick(rng, [2, 4]);
  const c = pick(rng, [1, 2]);
  const opts = [
    { t: "x > 0", ok: true }, { t: "x < 0", ok: true }, { t: "x ≠ 0", ok: false }, { t: `x ≥ ${c}`, ok: true }, { t: `x ≤ −${c}`, ok: true },
    { t: `−${c} ≤ x ≤ ${c}, x ≠ 0`, ok: false }, { t: `|x| > ${c}`, ok: false },
  ];
  const picked = retry(() => { const s = sample(rng, opts, 5); const k = s.filter((x) => x.ok).length; return k >= 1 && k <= 3 && s.some((x) => !x.ok) ? s : null; });
  const answer = picked.map((s, i) => (s.ok ? i : -1)).filter((i) => i >= 0);
  const right = "Zu einem y-Wert gehören zwei x-Werte: x und −x.";
  return {
    steps: [
      step(`Für welche Einschränkungen ist ${name} umkehrbar?`, [mathC(`${name}(x) = x^{-${m}}\\quad (x \\ne 0)`), { t: "choice", options: picked.map((s) => s.t), answer, multiple: true, mistakes: picked.map((s, i) => (s.ok ? { option: i, message: "Fast: Auch diese Einschränkung ist umkehrbar – auf dieser Seite kommt jeder y-Wert nur einmal vor." } : { option: i, message: s.t === "x ≠ 0" ? "Das ist der ganze Definitionsbereich: Dort kommen x und −x beide vor." : "Hier kommen x-Werte mit verschiedenem Vorzeichen vor: x und −x haben denselben Funktionswert." })) }],
        `Der Exponent ist −${m}. Was gilt dann für x und −x?`, picked.filter((s) => s.ok).map((s) => s.t).join("; "), [
          wl("Warum ist die Funktion auf ℝ ∖ {0} nicht umkehrbar?", `Weil der Exponent −${m} gerade ist, gilt ${name}(−x) = ${name}(x): x und −x haben denselben Funktionswert.`, `${name}(-x) = (-x)^{-${m}} = x^{-${m}} = ${name}(x)`),
          wl("Was die Einschränkung leisten muss", "Sie darf nie gleichzeitig eine Zahl und ihre Gegenzahl enthalten. Dann kommt jeder y-Wert höchstens einmal vor."),
          ...picked.map((s, i) => wl(`Einschränkung ${i + 1}: ${s.t}`, s.ok ? "Hier sind nur positive (oder nur negative) Zahlen erlaubt. Ein x und sein Gegenwert −x kommen nie zusammen vor, also kommt jeder y-Wert nur einmal vor. Das ist erlaubt." : "Hier sind sowohl positive als auch negative Zahlen erlaubt. Mit einem x ist auch −x dabei, beide haben denselben Funktionswert: nicht erlaubt.")),
          wl("Auswahl", `Umkehrbar machen: ${picked.filter((s) => s.ok).map((s) => s.t).join("; ")}.`),
        ]),
      step(`Warum ist ${name} auf ℝ ∖ {0} nicht umkehrbar?`, [choice(rng, right, [`Weil ${name} bei x = 0 nicht definiert ist.`, "Weil der Graph eine Asymptote hat.", `Weil ${name} nur positive Werte annimmt.`], {
        [`Weil ${name} bei x = 0 nicht definiert ist.`]: "Das ist der Grund für ℝ ∖ {0}, nicht dafür, dass die Umkehrung fehlt.",
        "Weil der Graph eine Asymptote hat.": "Die Hyperbel x⁻¹ hat auch Asymptoten und ist auf ℝ ∖ {0} umkehrbar.",
        [`Weil ${name} nur positive Werte annimmt.`]: "Das schränkt nur die Wertemenge ein. Entscheidend ist, wie oft ein y-Wert vorkommt.",
      })], `Der Exponent −${m} ist gerade. Wie viele x-Werte liefern denselben Funktionswert?`, right, [
        wl("Beispiel", `Ich suche alle x mit ${name}(x) = 1/${2 ** m}. Für x = 2 gilt:`, `${name}(2) = 2^{-${m}} = \\frac{1}{2^{${m}}} = \\frac{1}{${2 ** m}}`),
        wl("Gegenzahl", `Für x = −2 kommt wegen des geraden Exponenten dasselbe heraus.`, `${name}(-2) = (-2)^{-${m}} = \\frac{1}{(-2)^{${m}}} = \\frac{1}{${2 ** m}}`),
        wl("Folgerung", `Zu y = 1/${2 ** m} gehören zwei x-Werte, 2 und −2. Eine Umkehrfunktion müsste einem y genau ein x zuordnen – das geht nicht. ${right}`),
      ]),
    ],
  };
}

// ===========================================================================
// umkehrfkt-gleichung-bestimmen

/** ganzzahlig oder dezimal als TeX-Bruch */
const fracTex = (n: number, d: number) => (d === 1 ? String(n) : `\\frac{${Math.abs(n)}}{${d}}`);

function linTex(mn: number, md: number, b: number, v = "x"): string {
  const a = Math.abs(mn);
  const coef = mn === md ? "" : a === md ? "-" : `${mn < 0 ? "-" : ""}${fracTex(a, md)}`;
  const body = `${coef}${v}`.replace(/^-$/, `-${v}`);
  return `${body}${b === 0 ? "" : b > 0 ? ` + ${b}` : ` - ${Math.abs(b)}`}`;
}

function gleichung(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  const inv = `${name}^{-1}`;
  // --- lineare Funktionen (Stufen 1 und 2) und Potenzen
  const kind = level === 1 ? pick(rng, ["lin", "lin", "pow"] as const) : level === 2 ? pick(rng, ["lin", "root", "neg"] as const) : "coef";
  if (kind === "lin") {
    const slopes: [number, number][] = level === 1 ? [[2, 1], [3, 1], [4, 1], [-2, 1], [-3, 1]] : [[-2, 1], [1, 2], [1, 3], [-1, 2], [-1, 3], [2, 3], [3, 2], [-2, 3], [-3, 2], [1, 4]];
    const [mn, md] = pick(rng, slopes);
    const b = pick(rng, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6]);
    const k = retry(() => { const v = randInt(rng, -4, 6); return v === 0 ? null : v; });
    const x0 = md * k;
    const y0 = (mn * x0) / md + b;
    const m = mn / md;
    const fTex = `${name}(x) = ${linTex(mn, md, b)}`;
    const swapped = `x = ${linTex(mn, md, b, "y")}`;
    const right = $(swapped);
    const wrong = [$(`y = ${linTex(mn, md, b, "x")}`), $(`x = ${linTex(mn, md, -b, "y")}`), $(`y = \\frac{1}{${linTex(mn, md, b)}}`)].filter((w, i, arr) => w !== right && arr.indexOf(w) === i);
    const termAnswer = `(x${b < 0 ? "+" : "-"}${Math.abs(b)})${mn === 1 && md === 1 ? "" : md === 1 ? `/(${mn})` : `*${md}/(${mn})`}`;
    const altBad = `${mn}x${md === 1 ? "" : `/${md}`}${b >= 0 ? "+" : ""}${b}`;
    const mTxt = `${mn < 0 ? "−" : ""}${Math.abs(mn)}${md === 1 ? "" : `/${md}`}`;
    return {
      steps: [
        step("Tausche x und y.", [mathC(fTex), choice(rng, right, wrong, {
          [wrong[0]]: "x und y müssen ihre Plätze tauschen: Links steht jetzt x.",
          ...(wrong[1] ? { [wrong[1]]: "Nur x und y tauschen, sonst bleibt alles gleich – auch das Vorzeichen von b." } : {}),
          ...(wrong[2] ? { [wrong[2]]: "Der Kehrwert 1/f(x) ist etwas anderes als die Umkehrfunktion." } : {}),
        })], `Schreibe ${name}(x) als y = ${linTex(mn, md, b)}. Welche zwei Buchstaben tauschen dann ihre Plätze?`, `x = ${linTex(mn, md, b, "y").replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "$1/$2").replace(/-/g, "−")}`, [
          wl("Funktion als Gleichung", `Ich schreibe ${name}(x) als y.`, `y = ${linTex(mn, md, b)}`),
          wl("x und y tauschen", "Für die Umkehrfunktion tauschen x und y ihre Rollen. Alles andere bleibt unverändert, auch alle Vorzeichen.", swapped),
        ]),
        { ...step("Löse nach y auf.", [mathC(swapped), text(`${name}⁻¹(x) = `, { gap: "term", answer: termAnswer, vars: ["x"], fraction: true, mistakes: [
          { term: altBad, message: "Das ist wieder f selbst. Löse die Gleichung x = … nach y auf.", code: "umkehr.nicht-aufgeloest" },
          { term: `(x${b < 0 ? "-" : "+"}${Math.abs(b)})${mn === 1 && md === 1 ? "" : md === 1 ? `/(${mn})` : `*${md}/(${mn})`}`, message: "Prüfe das Vorzeichen bei b: Um auf y zu kommen, rechnest du die Gegenoperation.", code: "umkehr.vorzeichen" },
          { term: `1/(${altBad})`, message: "1/f(x) ist der Kehrwert, nicht die Umkehrfunktion.", code: "umkehr.kehrwert" },
        ] })],
          `In $x = ${linTex(mn, md, b, "y")}$ steht b = ${t(b)}. Womit bringst du b auf die andere Seite?`, `${name}⁻¹(x) = (x ${b < 0 ? "+" : "−"} ${Math.abs(b)}) : ${mTxt.includes("/") ? `(${mTxt})` : mTxt}`, [
            wl("b weg", `x ${b < 0 ? "+" : "−"} ${Math.abs(b)} = ${mTxt}·y`),
            wl("Durch die Steigung", `y = (x ${b < 0 ? "+" : "−"} ${Math.abs(b)}) : ${mTxt.includes("/") ? `(${mTxt})` : mTxt}`),
          ]), hintRetry: `Bringe b auf die andere Seite: x ${b < 0 ? "+" : "−"} ${Math.abs(b)} = ${mTxt}·y. Was machst du dann mit dem Faktor ${mTxt}?` },
        { ...step(`Berechne ${name}⁻¹(${t(y0)}).`, [text(`${name}⁻¹(${t(y0)}) = `, num(x0, { mistakes: [mk(Math.round(((y0 + b) / m) * 1e6) / 1e6, "Erst b abziehen bzw. addieren, dann durch die Steigung.", undefined, "probe.vorzeichen")] }))],
          `Die Umkehrfunktion ist ${name}⁻¹(x) = (x ${b < 0 ? "+" : "−"} ${Math.abs(b)}) : ${mTxt.includes("/") ? `(${mTxt})` : mTxt}. Was rechnest du zuerst mit ${t(y0)}?`, `${name}⁻¹(${t(y0)}) = ${t(x0)}; Probe: ${name}(${t(x0)}) = ${t(y0)}`, (() => {
          const slope = mn === md ? "1" : `${mn < 0 ? "-" : ""}${fracTex(Math.abs(mn), md)}`;
          const slopeP = mn < 0 ? `\\left(${slope}\\right)` : slope;
          const br = y0 - b;
          return [
            wl("In die Umkehrfunktion einsetzen", `Die Umkehrfunktion heißt ${name}⁻¹(x) = (x ${b < 0 ? "+" : "−"} ${Math.abs(b)}) : ${mn / md < 0 ? "(" : ""}${mTxt}${mn / md < 0 ? ")" : ""}. Ich setze ${t(y0)} ein.`, `${inv}(${texNum(y0)}) = (${texNum(y0)} ${b < 0 ? "+" : "-"} ${Math.abs(b)}) : ${slopeP}`),
            wl("Klammer ausrechnen und teilen", `Erst die Klammer, dann durch die Steigung teilen.`, `(${texNum(y0)} ${b < 0 ? "+" : "-"} ${Math.abs(b)}) : ${slopeP} = ${texNum(br)} : ${slopeP} = ${texNum(x0)}`),
            wl("Probe mit f", `Ich setze ${t(x0)} in ${name}(x) ein. Es muss wieder ${t(y0)} herauskommen.`, `${name}(${texNum(x0)}) = ${slopeP} \\cdot ${x0 < 0 ? `(${texNum(x0)})` : texNum(x0)} ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${texNum(y0)}`),
          ];
          })()), hintRetry: `Setze ${t(y0)} in die Klammer ein: Sie ergibt ${t(y0 - b)}. Was machst du dann mit dieser Zahl?` },
      ],
    };
  }
  if (kind === "pow" || kind === "root" || kind === "neg") {
    const n = pick(rng, [2, 3, 4]);
    // pow: f = x^n (x ≥ 0) → x^(1/n); root: f = x^(1/n) → x^n; neg: f = x^(−n) (x > 0) → x^(−1/n)
    const fx = kind === "pow" ? `x^{${n}}\\ (x \\ge 0)` : kind === "root" ? `x^{\\frac{1}{${n}}}` : `x^{-${n}}\\ (x > 0)`;
    const swapTex = kind === "pow" ? `x = y^{${n}}` : kind === "root" ? `x = y^{\\frac{1}{${n}}}` : `x = y^{-${n}}`;
    const wrongTex = kind === "pow" ? [`y = x^{${n}}`, `x = \\frac{1}{y^{${n}}}`, `y = \\frac{1}{x^{${n}}}`]
      : kind === "root" ? [`y = x^{\\frac{1}{${n}}}`, `x = y^{-\\frac{1}{${n}}}`, `y = x^{${n}}`]
      : [`y = x^{-${n}}`, `x = y^{${n}}`, `y = x^{${n}}`];
    const wrongMsg = kind === "pow"
      ? ["Hier wurde nichts getauscht: Links muss jetzt x stehen.", "Nur x und y tauschen – nicht zusätzlich den Kehrwert bilden.", "x und y müssen ihre Plätze tauschen, und links steht dann x."]
      : kind === "root"
        ? ["Hier wurde nichts getauscht: Links muss jetzt x stehen.", "Beim Tauschen bleibt der Exponent unverändert – das Vorzeichen ändert sich nicht.", "Das wäre schon die Umkehrfunktion, nicht der Tausch: Erst x und y tauschen."]
        : ["Hier wurde nichts getauscht: Links muss jetzt x stehen.", "Beim Tauschen bleibt der Exponent unverändert – auch das Vorzeichen.", "x und y müssen ihre Plätze tauschen, und der Exponent bleibt dabei unverändert."];
    const invDom = kind === "neg" ? " \\quad (x > 0)" : " \\quad (x \\ge 0)";
    const invFb = kind === "pow" ? mathOf([`${inv}(x) = x^{`, { frac: Q(1, n) }, "}", invDom])
      : kind === "root" ? mathOf([`${inv}(x) = x^{`, num(n, { signed: false, decimal: false, width: 1 }), "}", invDom])
      : mathOf([`${inv}(x) = x^{`, { frac: Q(-1, n) }, "}", invDom]);
    const invText = (kind === "pow" ? `${inv}(x) = x^{\\frac{1}{${n}}}` : kind === "root" ? `${inv}(x) = x^{${n}}` : `${inv}(x) = x^{-\\frac{1}{${n}}}`) + (kind === "neg" ? "\\ (x > 0)" : "\\ (x \\ge 0)");
    const k = pick(rng, kind === "root" ? [2, 3, 4, 5].filter((v) => v ** n <= 300) : [2, 3, 4, 5].filter((v) => v ** n <= 300));
    // Probe: pow: f⁻¹(k^n) = k; root: f⁻¹(k) = k^n; neg: f⁻¹(1/k^n) = k
    const arg = kind === "pow" ? String(k ** n) : kind === "root" ? String(k) : `1/${k ** n}`;
    const res = kind === "root" ? k ** n : k;
    const right = $(swapTex);
    return {
      steps: [
        step("Tausche x und y.", [mathC(`${name}(x) = ${fx}`), choice(rng, right, wrongTex.map((w) => $(w)), Object.fromEntries(wrongTex.map((w, i) => [$(w), wrongMsg[i]])))],
          `In $y = ${fx}$ stehen x und y. Was tauschst du für die Umkehrfunktion?`, `$${swapTex}$`, [
          wl("Funktion als Gleichung", `Ich schreibe ${name}(x) als y.`, `y = ${fx}`),
          wl("x und y tauschen", "Für die Umkehrfunktion tauschen x und y ihre Rollen. Der Exponent und alles andere bleiben unverändert – es wird auch nicht der Kehrwert gebildet.", swapTex),
        ]),
        step("Gib die Umkehrfunktion an.", [mathC(swapTex), invFb],
          `Der Exponent ist ${kind === "neg" ? `−${n}` : kind === "root" ? `1/${n}` : n}. Womit machst du ihn rückgängig?`,
          `$${invText}$`, [wl("Potenzgesetz", "(yᵃ)^(1/a) = y: Beide Seiten mit dem Kehrwert des Exponenten potenzieren.")]),
        step(`Berechne ${name}⁻¹(${arg}).`, [text(`${name}⁻¹(${arg}) = `, num(res, { mistakes: kind === "root" ? [mk(k / n, `Die Umkehrung von x^(1/${n}) ist die ${n}. Potenz, keine Division.`, undefined, "probe.potenz")].filter((m) => Math.abs(m.value * 100 - Math.round(m.value * 100)) < 1e-9) : [mk(k ** n, `Die Umkehrfunktion zieht hier eine Wurzel, sie potenziert nicht.`, undefined, "probe.potenz")].filter((m) => m.value !== res) }))],
          `Setze ${arg} in die Umkehrfunktion ein. Probe: ${name}(Ergebnis) muss wieder ${arg} sein.`, `${name}⁻¹(${arg}) = ${t(res)}; Probe: ${name}(${t(res)}) = ${arg}`, (() => {
          const argTex = kind === "neg" ? `\\frac{1}{${k ** n}}` : String(arg);
          if (kind === "pow") return [
            wl("In die Umkehrfunktion einsetzen", `Die Umkehrfunktion ist ${name}⁻¹(x) = x^(1/${n}). Ich setze ${arg} ein.`, `${inv}(${arg}) = ${arg}^{\\frac{1}{${n}}}`),
            wl("Wurzel ziehen", `Der Exponent 1/${n} bedeutet: die ${n}. Wurzel ziehen. ${arg} = ${k}${sup(n)}, also ist die Wurzel ${k}.`, `${arg}^{\\frac{1}{${n}}} = ${rootT(n, arg)} = ${k}`),
            wl("Probe", `${name}(${k}) = ${k}${sup(n)} = ${arg}. Das passt.`, `${name}(${k}) = ${k}^{${n}} = ${arg}`),
          ];
          if (kind === "root") return [
            wl("In die Umkehrfunktion einsetzen", `Die Umkehrfunktion ist ${name}⁻¹(x) = x^${n}. Ich setze ${arg} ein.`, `${inv}(${arg}) = ${arg}^{${n}}`),
            wl("Potenz ausrechnen", `${arg}${sup(n)} = ${res}.`, `${arg}^{${n}} = ${res}`),
            wl("Probe", `${name}(${res}) = ${res}^(1/${n}) = ${k}. Das passt, denn ${k}${sup(n)} = ${res}.`, `${name}(${res}) = ${res}^{\\frac{1}{${n}}} = ${rootT(n, String(res))} = ${k}`),
          ];
          return [
            wl("In die Umkehrfunktion einsetzen", `Die Umkehrfunktion ist ${name}⁻¹(x) = x^(−1/${n}). Ich setze 1/${k ** n} ein.`, `${inv}\\left(${argTex}\\right) = \\left(${argTex}\\right)^{-\\frac{1}{${n}}}`),
            wl("Negativen Exponenten auflösen", "Ein negativer Exponent bedeutet den Kehrwert: (1/q)^(−a) = q^a.", `\\left(\\frac{1}{${k ** n}}\\right)^{-\\frac{1}{${n}}} = ${k ** n}^{\\frac{1}{${n}}} = ${rootT(n, String(k ** n))} = ${k}`),
            wl("Probe", `${name}(${k}) = ${k}^(−${n}) = 1/${k}${sup(n)} = 1/${k ** n}. Das passt.`, `${name}(${k}) = ${k}^{-${n}} = \\frac{1}{${k ** n}}`),
          ];
        })()),
      ],
    };
  }
  // Stufe 3: c · x^n (x ≥ 0) → a · x^(1/n)
  const { n, ai } = retry(() => {
    const n = pick(rng, [2, 3, 4]);
    const ai = pick(rng, [2, 3, 0.5, 0.25, 5, 2]);
    const cinv = ai ** n;
    return cinv <= 2000 && Math.abs(cinv * 1000 - Math.round(cinv * 1000)) < 1e-6 && !(ai === 5 && n > 2) && !(ai === 0.25 && n > 2) ? { n, ai } : null;
  });
  const cInv = ai ** n;
  const cTex = ai > 1 ? `\\frac{1}{${cInv}}` : String(Math.round((1 / cInv) * 1e6) / 1e6).replace(".", "{,}");
  const mm = retry(() => { const v = randInt(rng, 1, 10); return v ** n <= 1000 ? v : null; });
  const k = Math.round(ai * mm * 1e6) / 1e6;
  const y0 = mm ** n;
  return {
    steps: [
      step("Löse y = c · xⁿ nach xⁿ auf.", [mathC(`${name}(x) = ${cTex}\\,x^{${n}}\\quad (x \\ge 0)`), mathOf([`x^{${n}} = `, num(cInv, { mistakes: [mk(1 / cInv, "Um x^n allein zu haben, teilst du durch c – das ist der Kehrwert von c.", undefined, "umkehr.c"), ...(ai !== 1 ? [] : [])].filter((x) => Number.isFinite(x.value) && Math.abs(x.value * 100 - Math.round(x.value * 100)) < 1e-9) }), "\\cdot y"])],
        `Teile y durch ${ai > 1 ? `1/${cInv}` : cTex.replace("{,}", ",")}. Wie schreibst du das als Faktor vor y?`, `x^${n} = ${t(cInv)} · y`, [
          wl("Seiten tauschen und durch c teilen", `Ich schreibe die Gleichung mit c · x${sup(n)} links. Um x${sup(n)} allein zu haben, ${ai > 1 ? `multipliziere ich mit ${cInv}, denn c = 1/${cInv}` : `teile ich durch c = ${cTex.replace("{,}", ",")}`}.`, chainTex([{ l: `${cTex}\\,x^{${n}}`, r: "y", cmd: [ai > 1 ? "\\cdot" : ":", ai > 1 ? texNum(cInv) : cTex] }, { l: `x^{${n}}`, r: `${texNum(cInv)}\\cdot y` }]).tex),
        ]),
      step("Gib die Umkehrfunktion an.", [mathC(`x^{${n}} = ${t(cInv).replace(",", "{,}")}\\cdot y`), mathOf([`${inv}(x) = `, num(ai, { mistakes: [mk(cInv, `Dieser Faktor steht unter der ${n}. Wurzel: Ziehe sie auch aus ${t(cInv)}.`, undefined, "umkehr.wurzel")] }), "\\cdot x^{", { frac: Q(1, n) }, "} \\quad (x \\ge 0)"])],
        `Der Exponent ist ${n}. Welche Wurzel ziehst du auf beiden Seiten?`, `${inv.replace("^{-1}", "⁻¹")}(x) = ${t(ai)} · x^(1/${n}) für x ≥ 0`, [
          wl("Wurzel ziehen", `x = ⁿ√(${t(cInv)} · y) = ⁿ√${t(cInv)} · y^(1/${n})`), wl("Ergebnis", `ⁿ√${t(cInv)} = ${t(ai)}`),
          wl("Definitionsmenge", "Die Umkehrfunktion ist für x ≥ 0 definiert: Nur dort ist y = c · xⁿ umkehrbar."),
        ]),
      { ...step(`Berechne ${name}⁻¹(${t(y0)}).`, [text(`${name}⁻¹(${t(y0)}) = `, num(k, { mistakes: [mk(Math.round(ai * y0 * 1000) / 1000, `Der Exponent 1/${n} zieht eine Wurzel, er multipliziert nicht.`, undefined, "probe.wurzel")] }))],
        `Setze ${t(y0)} in die Umkehrfunktion ein. Probe: ${name}(Ergebnis) = ${t(y0)}.`, `${name}⁻¹(${t(y0)}) = ${t(k)}; Probe: ${name}(${t(k)}) = ${t(y0)}`, [
        wl("In die Umkehrfunktion einsetzen", `Die Umkehrfunktion ist ${name}⁻¹(x) = ${t(ai)} · x^(1/${n}). Ich setze ${t(y0)} ein.`, `${inv}(${texNum(y0)}) = ${texNum(ai)}\\cdot ${texNum(y0)}^{\\frac{1}{${n}}}`),
        wl("Wurzel ziehen", `Der Exponent 1/${n} bedeutet: die ${n}. Wurzel ziehen. ${t(y0)} = ${mm}${sup(n)}, also ist die Wurzel ${mm}.`, `${texNum(y0)}^{\\frac{1}{${n}}} = ${rootT(n, texNum(y0))} = ${mm}`),
        wl("Mit dem Faktor multiplizieren", `Jetzt noch mit ${t(ai)} multiplizieren.`, `${texNum(ai)}\\cdot ${mm} = ${texNum(k)}`),
        wl("Probe mit f", `Ich setze ${t(k)} in ${name}(x) = ${cTex.replace(/\\frac\{1\}\{(\d+)\}/, "1/$1").replace("{,}", ",")} · x${sup(n)} ein. Es muss wieder ${t(y0)} herauskommen.`, `${name}(${texNum(k)}) = ${cTex}\\cdot ${texNum(k)}^{${n}} = ${texNum(y0)}`),
      ]), hintRetry: `Ziehe zuerst die ${n === 2 ? "Quadratwurzel" : n === 3 ? "dritte Wurzel" : "vierte Wurzel"} aus ${t(y0)}. Welchen Wert bekommst du?` },
    ],
  };
}

export const umkehrBlocks: BlockDef[] = [
  blk("umkehrfkt-wertepaare-spiegelung", wertepaare),
  blk("umkehrfkt-einschraenkung", einschraenkung),
  blk("umkehrfkt-gleichung-bestimmen", gleichung),
];
void coin;
