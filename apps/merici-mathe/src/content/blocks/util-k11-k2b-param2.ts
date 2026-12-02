// Klasse 11 · Kapitel 2.5 Parametervariation, zweiter Teil: Parameter aus dem Graphen, Asymptoten/Startpunkt, Skizzieren durch
// Punkte setzen (Ersatz für das Kurvenziehen), Klassen erkennen, Regler. Siehe util-k11-k2b-param.ts für den ersten Teil.

import type { BlockDef, Content, GridPointGap, Level, Mistake, Pt, Rng, SelectGap, SliderGap } from "../types";
import {
  $, choice, CLS, coin, coord, DIRS, eqTex, FN, fnStr, ineq, mathC, mathOf, mk, num, pick, r6, randInt, retry, RELS, sample, shuffle, step, termTex, text, wl, t,
  type Cls, type ClsId, type Draft, type Win,
} from "./util-k11-k2b";
import { fTex, nz, shiftLine, W6 } from "./util-k11-k2b-param";

const ALL: Level[] = [1, 2, 3];
const blk = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });
const inWin6 = (p: Pt, w: Win = W6) => p[0] >= w.xMin && p[0] <= w.xMax && p[1] >= w.yMin && p[1] <= w.yMax;
const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
/** Zeile des Lösungswegs mit Rechenzeilen (Klartext, wird als Formel gesetzt) */
const wc = (title: string, text: string, ...calc: string[]) => wl(title, text, undefined, calc);
/** Klammerinhalt x − b als Klartext */
const argTxt = (b: number) => (b === 0 ? "x" : `x ${b > 0 ? "−" : "+"} ${Math.abs(b)}`);

// ===========================================================================
// paramvar-term-aus-graph

function ausGraph(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["g", "h", "k"]);
  if (level <= 2) {
    const cls = CLS[pick(rng, ["x2", "x3", "x4"] as ClsId[])];
    const n = cls.n;
    const { b, c } = retry(() => { const b = randInt(rng, -3, 3), c = randInt(rng, -3, 3); return b === 0 && c === 0 ? null : { b, c }; });
    const a = level === 1 ? 1 : pick(rng, [-1, 2, -2, 3, -3].filter((v) => inWin6([b + 1, c + v])));
    const sName = n % 2 === 1 ? "Symmetriepunkt" : "Scheitel";
    const P: Pt = [b + 1, c + a];
    const fig = coord(W6, { graphs: [{ fn: fnStr(cls), dashed: true, color: "muted", label: "f" }, { fn: fnStr(cls, a, b, c), label: name }], ...(level === 2 ? { points: [{ at: P, label: "P" }] } : {}) });
    const bM: Mistake[] = [mk(-b, "Lies die x-Koordinate mit Vorzeichen ab: Liegt S links von der y-Achse, ist sie negativ.", undefined, "s.vorzeichen"), ...(b !== c ? [mk(c, "Die x-Koordinate steht zuerst: Gehe erst waagerecht, dann senkrecht.", undefined, "s.vertauscht")] : [])];
    const cM: Mistake[] = [mk(-c, "Lies die y-Koordinate mit Vorzeichen ab: Liegt S unterhalb der x-Achse, ist sie negativ.", undefined, "s.vorzeichen"), ...(b !== c ? [mk(b, "Die y-Koordinate steht an zweiter Stelle: Wie hoch liegt S?", undefined, "s.vertauscht")] : [])];
    const sPt = mathOf(["S\\left(", num(b, { mistakes: bM }), "\\mid ", num(c, { mistakes: cM }), "\\right)"]);
    const steps = [
      step(`Lies den ${sName} S des Graphen von ${name} ab.`, [fig, sPt], `Der gestrichelte Graph ist f(x) = x^${n}. Wohin wandert sein Punkt (0 | 0)?`,
        `S(${t(b)} | ${t(c)})`, [wl(sName, `Der Graph von ${name} hat dieselbe Form wie f, aber der Punkt (0 | 0) liegt jetzt bei S(${t(b)} | ${t(c)}).`)]),
    ];
    if (level === 2) {
      steps.push(step("Bestimme den Faktor a mit dem Punkt P.", [fig, text("a = ", num(a, { mistakes: [mk(c + a, "Das ist die y-Koordinate von P. Ein Teil davon ist die Verschiebung um c.", "Du hast die y-Koordinate von P als a übernommen.", "a.y-wert", { row: 1, short: "Von der y-Koordinate von P noch c abziehen." }), mk(-a, "Liegt P über oder unter S? Das entscheidet über das Vorzeichen.", undefined, "a.vorzeichen")] }))],
        `P liegt 1 rechts von S, dort ist (x − b)^${n} gleich 1. Wie viel höher oder tiefer liegt P als S?`, `a = ${t(c + a)} − ${c < 0 ? `(${t(c)})` : t(c)} = ${t(a)}`, [
          wl("Stelle", `P liegt bei x = ${t(b + 1)}, also ist x − b = 1 und (x − b)^${n} = 1.`),
          wl("Faktor", `a · 1 ${c < 0 ? "−" : "+"} ${t(Math.abs(c))} = ${t(c + a)}, also a = ${t(a)}.`),
        ]));
    }
    steps.push(step("Gib die Funktionsgleichung an.", [
      fig, mathOf([`${name}(x) = `, num(a, { mistakes: level === 1 ? [] : [mk(-a, "Prüfe das Vorzeichen von a: Liegt der Graph oberhalb oder unterhalb des Symmetriepunkts S?", undefined, "a.vorzeichen")] }), `\\cdot (x - `, num(b, { mistakes: [mk(-b, `Steht der ${sName} bei x = ${t(b)}, ist b = ${t(b)}: (x − (${t(b)})) = (x ${b < 0 ? "+" : "−"} ${Math.abs(b)}).`, undefined, "b.vorzeichen")].filter(() => b !== 0) }), `)^{${n}} + `, num(c, { mistakes: [mk(-c, "Die Zahl am Ende ist die y-Koordinate von S.", undefined, "c.vorzeichen")].filter(() => c !== 0) })]),
    ], level === 2
      ? `b und c liest du am ${sName} ab, a hast du gerade aus P berechnet. Setze die drei Werte in den Term ein.`
      : `b und c liest du am ${sName} ab, a ist 1. Setze die Werte in den Term ein.`, `$${eqTex(name, cls, a, b, c)}$`, [
      wl("Bausteine", `S(${t(b)} | ${t(c)}) liefert b = ${t(b)} und c = ${t(c)}${level === 2 ? `; der Faktor ist a = ${t(a)}` : "; der Faktor ist a = 1"}.`),
      wl("Gleichung", `$${eqTex(name, cls, a, b, c)}$`),
    ]));
    return { steps };
  }
  // Stufe 3: Hyperbel a/(x − b)^k + c
  const cls = CLS[pick(rng, ["h1", "h2"] as ClsId[])];
  const { a, b, c } = retry(() => {
    const a = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const b = randInt(rng, -3, 3), c = randInt(rng, -3, 3);
    return inWin6([b + 1, c + a]) ? { a, b, c } : null;
  });
  const P: Pt = [b + 1, c + a];
  const fig = (asym: boolean) => coord(W6, { graphs: [{ fn: fnStr(cls), dashed: true, color: "muted", label: "f" }, { fn: fnStr(cls, a, b, c), label: name }], points: [{ at: P, label: "P" }], ...(asym ? { hlines: [{ y: c }], vlines: [{ x: b }] } : {}) });
  const exp = cls.id === "h1" ? 1 : 2;
  const pos = a > 0;
  const fb = mathOf([`${name}(x) = \\frac{`, num(a, { mistakes: [mk(c + a, "Das ist die y-Koordinate von P. Davon gehört c zur Verschiebung.", "Du hast die y-Koordinate von P als a übernommen.", "a.y-wert", { row: 2, short: "Von der y-Koordinate von P noch c abziehen." }), mk(-a, "Prüfe das Vorzeichen von a an der Lage der Äste.", undefined, "a.vorzeichen")] }), exp === 1 ? "}{x - " : "}{(x - ", num(b, { mistakes: [mk(-b, "Die senkrechte Asymptote liegt bei x = b.", undefined, "b.vorzeichen")].filter(() => b !== 0) }), exp === 1 ? "} + " : ")^{2}} + ", num(c, { mistakes: [mk(-c, "Die waagerechte Asymptote liegt bei y = c.", undefined, "c.vorzeichen")].filter(() => c !== 0) })]);
  const branchText = cls.id === "h1"
    ? pos ? "a > 0 (Äste rechts oben und links unten)" : "a < 0 (Äste rechts unten und links oben)"
    : pos ? "a > 0 (beide Äste oberhalb der waagerechten Asymptote)" : "a < 0 (beide Äste unterhalb der waagerechten Asymptote)";
  const opts = cls.id === "h1"
    ? ["a > 0 (Äste rechts oben und links unten)", "a < 0 (Äste rechts unten und links oben)"]
    : ["a > 0 (beide Äste oberhalb der waagerechten Asymptote)", "a < 0 (beide Äste unterhalb der waagerechten Asymptote)"];
  return {
    steps: [
      step("Lies die Asymptoten ab.", [fig(false), text("Senkrechte Asymptote: x = ", num(b, { mistakes: b !== c ? [mk(c, "Die senkrechte Linie liegt bei einem x-Wert.", undefined, "asym.vertauscht"), mk(-b, "Achte auf das Vorzeichen der x-Koordinate.", undefined, "asym.vorzeichen")] : [mk(-b, "Achte auf das Vorzeichen der x-Koordinate.", undefined, "asym.vorzeichen")].filter(() => b !== 0) }), ". Waagerechte Asymptote: y = ", num(c, { mistakes: b !== c ? [mk(b, "Die waagerechte Linie liegt bei einem y-Wert.", undefined, "asym.vertauscht")] : [] }), ".")],
        "Zu welcher senkrechten Linie kommt der Graph immer näher, ohne sie zu berühren? Welcher waagerechten Linie nähert er sich, wenn x sehr groß wird?", `x = ${t(b)}, y = ${t(c)}`, [
        { ...wc("Senkrechte Asymptote", `Die senkrechte gestrichelte Linie, der sich beide Äste nähern, liegt bei x = ${t(b)}. Dort wäre der Nenner 0, deshalb erreicht der Graph diese Stelle nie.`, `x = ${t(b)}`), show: [fig(true)] },
        wc("Waagerechte Asymptote", `Die waagerechte gestrichelte Linie liegt bei y = ${t(c)}. Für sehr große und sehr kleine x kommt der Graph ihr beliebig nah, ohne sie zu erreichen.`, `y = ${t(c)}`),
      ]),
      step("Bestimme das Vorzeichen von a.", [fig(true), choice(rng, opts[pos ? 0 : 1], [opts[pos ? 1 : 0]], {
        [opts[pos ? 1 : 0]]: cls.id === "h1" ? "Wo liegt der Ast rechts von der senkrechten Asymptote: über oder unter der waagerechten?" : "Liegen die Äste über oder unter der waagerechten Asymptote?",
      })], `Wie liegen die Äste zu den Geraden x = ${t(b)} und y = ${t(c)}?`, branchText, [
        wc("Lage der Äste ansehen", cls.id === "h1"
          ? `Die Ausgangsfunktion 1/x hat einen Ast rechts oberhalb und einen links unterhalb der Asymptoten. Bei negativem a ist es gespiegelt: rechts unterhalb und links oberhalb. Hier liegt der Ast rechts von x = ${t(b)} ${pos ? "oberhalb" : "unterhalb"} von y = ${t(c)}.`
          : `Die Ausgangsfunktion x^(−2) hat beide Äste oberhalb der waagerechten Asymptote. Bei negativem a ist alles gespiegelt: beide Äste liegen darunter. Hier liegen beide Äste ${pos ? "oberhalb" : "unterhalb"} von y = ${t(c)}.`),
        wc("Vorzeichen von a bestimmen", `Daraus folgt: ${branchText}.`, `a ${pos ? ">" : "<"} 0`),
      ]),
      step("Gib die Funktionsgleichung an.", [fig(true), fb], `Nimm den Punkt P: Wie weit liegt er bei (x − b)^${exp} = 1 von der waagerechten Asymptote entfernt?`,
        `${name}(x) = ${termTex(cls, a, b, c)}`.replace(/^(.*?) = (.*)$/, (_, l, r) => `$${l} = ${r}$`), [
          wl("Asymptoten", `x = ${t(b)} und y = ${t(c)} liefern b = ${t(b)}, c = ${t(c)}.`),
          wl("Vorzeichen", `a ${pos ? ">" : "<"} 0.`),
          wl("Faktor", `P liegt bei x − b = 1: a = ${t(c + a)} − ${c < 0 ? `(${t(c)})` : t(c)} = ${t(a)}.`),
        ]),
    ],
  };
}

// ===========================================================================
// paramvar-asymptote-startpunkt

const REL_IDX = { ge: 0, gt: 1, le: 2, lt: 3, ne: 4 };

/** Hinweise für falsch gewählte Relationen (ohne die Lösung zu verraten) */
function relMistakes(correct: number, ctx: "d-root" | "w-root" | "d-hyper" | "w-hyper"): NonNullable<SelectGap["mistakes"]> {
  const out: NonNullable<SelectGap["mistakes"]> = [];
  for (let o = 0; o < RELS.length; o++) {
    if (o === correct) continue;
    let message: string;
    if (ctx === "d-root") message = o === REL_IDX.gt ? "Ist an der Randstelle die Wurzel erlaubt? Unter der Wurzel darf 0 stehen." : o === REL_IDX.ne ? "Ausgeschlossen sind alle x, für die der Radikand negativ ist – nicht nur eine Stelle." : "Schau in die andere Richtung: Für welche x ist der Radikand nicht negativ?";
    else if (ctx === "w-root") message = o === REL_IDX.ne ? "Es fehlen viele Werte, nicht nur einer." : o === REL_IDX.gt || o === REL_IDX.lt ? "Der Startpunkt gehört zum Graphen: Sein y-Wert wird angenommen." : "Geht der Graph vom Startpunkt nach oben oder nach unten? Das hängt vom Vorzeichen von a ab.";
    else if (ctx === "d-hyper") message = "Bei einer Hyperbel fehlt nur die Polstelle: Alle anderen x dürfen eingesetzt werden.";
    else message = correct === REL_IDX.ne ? "Der Graph hat zwei Äste, die auf beiden Seiten der waagerechten Asymptote liegen: Nur der Wert der Asymptote wird nie angenommen." : o === REL_IDX.ne ? "Bei dieser Funktion liegen beide Äste auf derselben Seite der Asymptote." : o === REL_IDX.ge || o === REL_IDX.le ? "Die Asymptote wird nicht erreicht: Der Wert y = c kommt nie vor." : "Liegen die Äste über oder unter der waagerechten Asymptote?";
    out.push({ option: o, message });
  }
  return out;
}

function asymptote(level: Level, rng: Rng): Draft {
  const hyper = coin(rng);
  const id = pick(rng, hyper ? (["h1", "h2", "h3"] as ClsId[]) : (["sqrt", "root4"] as ClsId[]));
  const cls = CLS[id];
  const name = pick(rng, FN);
  const a = level < 3 ? 1 : pick(rng, [-1.5, -2, -1, 1.5, 2, 3, -3]);
  let b: number, c: number;
  if (level === 1) { b = 0; c = nz(rng, -4, 4); }
  else if (level === 2) { b = nz(rng, -4, 4); c = hyper ? pick(rng, [0, 0, nz(rng, -3, 3)]) : pick(rng, [0, nz(rng, -3, 3), nz(rng, -3, 3)]); }
  else { b = nz(rng, -4, 4); c = nz(rng, -4, 4); }
  const eq = mathC(eqTex(name, cls, a, b, c));
  const steps = [];
  if (level === 3) {
    steps.push(step(`Wird der Wert y = ${t(c)} von ${name} angenommen?`, [eq, choice(rng, hyper ? "Nein" : "Ja", [hyper ? "Ja" : "Nein"], {
      [hyper ? "Ja" : "Nein"]: hyper ? `Wie nah kommt der Graph an y = ${t(c)}? Erreicht er diese Gerade?` : `Der Startpunkt liegt auf dem Graphen: Welchen y-Wert hat er?`,
    })], hyper ? "Wo liegt die waagerechte Asymptote?" : "Wie groß ist der Funktionswert an der Startstelle?", hyper ? `Nein: y = ${t(c)} ist die waagerechte Asymptote.` : `Ja: Der Startpunkt hat den y-Wert ${t(c)}.`, hyper ? [
      wc("Waagerechte Asymptote finden", `Die Zahl am Ende des Terms ist c = ${t(c)}. Für sehr große und sehr kleine x kommt der Bruch beliebig nah an 0, der Funktionswert also beliebig nah an ${t(c)}.`, `y = ${t(c)}`),
      wc("Prüfen, ob y = c vorkommt", `Der Bruch ist nie genau 0, denn ein Bruch mit Zähler ${t(a)} ungleich 0 kann nicht 0 werden. Also ist ${name}(x) nie genau ${t(c)}. Die Antwort lautet Nein.`),
    ] : [
      wc("Startstelle finden", `Der Radikand ist 0 bei x = ${t(b)}. Dort beginnt der Graph.`, `${argTxt(b)} = 0`, `x = ${t(b)}`),
      wc("Funktionswert am Startpunkt", `Dort ist die Wurzel 0, es bleibt nur die Zahl am Ende: ${name}(${t(b)}) = ${t(c)}. Der Startpunkt gehört zum Graphen, der Wert y = ${t(c)} wird also angenommen. Die Antwort lautet Ja.`, `${name}(${t(b)}) = ${t(a)} · 0 ${c < 0 ? "−" : "+"} ${t(Math.abs(c))} = ${t(c)}`),
    ]));
  }
  if (hyper) {
    steps.push(step("Gib die Asymptoten an.", [eq, text("Senkrechte Asymptote: x = ", num(b, { mistakes: b !== 0 ? [mk(-b, "Bei welchem x wird der Nenner 0?", undefined, "asym.vorzeichen")] : [] }), ". Waagerechte Asymptote: y = ", num(c, { mistakes: c !== 0 ? [mk(-c, "Die Zahl am Ende gibt die waagerechte Asymptote an.", undefined, "asym.vorzeichen")] : [] }), ".")],
      "Wo darf man nicht einsetzen? Welchen Wert nähert sich der Bruch an?", `x = ${t(b)}, y = ${t(c)}`, [
        wl("Senkrecht", `Der Nenner wird 0 bei x = ${t(b)}.`), wl("Waagerecht", `Für große |x| geht der Bruch gegen 0, der Graph nähert sich y = ${t(c)}.`),
      ]));
    const wRel = id === "h2" ? (a > 0 ? REL_IDX.gt : REL_IDX.lt) : REL_IDX.ne;
    steps.push(step("Gib Definitionsmenge und Wertemenge an.", [
      eq,
      ineq("x", REL_IDX.ne, b, relMistakes(REL_IDX.ne, "d-hyper"), [mk(-b, "Die Polstelle ist die Stelle, an der der Nenner 0 wird.", undefined, "d.vorzeichen")].filter(() => b !== 0), "D:\\;\\,"),
      ineq("y", wRel, c, relMistakes(wRel, "w-hyper"), [mk(-c, "Der Wert der waagerechten Asymptote ist c.", undefined, "w.vorzeichen")].filter(() => c !== 0), "W:\\;\\,"),
    ], id === "h1"
      ? `Im Nenner steht ${argTxt(b)}. Was darf er nicht werden, und welchen y-Wert nimmt der Bruch nie an?`
      : `Im Nenner steht (${argTxt(b)})^${id === "h2" ? "2" : "3"}. Was darf er nicht werden, und liegen die Funktionswerte über oder unter der Asymptote?`,
    `D: x ≠ ${t(b)}; W: y ${RELS[wRel]} ${t(c)}`, [
      wl("D", `Ausgeschlossen ist die Polstelle x = ${t(b)}.`),
      wl("W", id === "h2" ? `Die Potenz (x − b)^(−2) ist immer positiv; mit a ${a > 0 ? ">" : "<"} 0 liegt der Graph ${a > 0 ? "oberhalb" : "unterhalb"} von y = ${t(c)}.` : `Der Wert y = ${t(c)} wird nie angenommen, alle anderen schon.`),
    ]));
  } else {
    steps.push(step("Gib den Startpunkt an.", [eq, mathOf(["S\\left(", num(b, { mistakes: b !== 0 ? [mk(-b, "Der Radikand wird 0 bei x = b. Prüfe das Vorzeichen.", undefined, "s.vorzeichen")] : [] }), "\\mid ", num(c, { mistakes: c !== 0 ? [mk(-c, "Die Zahl am Ende ist die y-Koordinate des Startpunkts.", undefined, "s.vorzeichen")] : [] }), "\\right)"])],
      "Bei welchem x steht unter der Wurzel 0? Welchen Funktionswert hat der Graph dort?", `S(${t(b)} | ${t(c)})`, [
        wl("x-Wert", `Der Radikand x ${b > 0 ? "−" : "+"} ${Math.abs(b)} ist 0 bei x = ${t(b)}.`), wl("y-Wert", `${name}(${t(b)}) = ${t(c)}.`),
      ]));
    const wRel = a > 0 ? REL_IDX.ge : REL_IDX.le;
    steps.push(step("Gib Definitionsmenge und Wertemenge an.", [
      eq,
      ineq("x", REL_IDX.ge, b, relMistakes(REL_IDX.ge, "d-root"), [mk(-b, "Der Radikand x − b darf nicht negativ sein. Wo ist er 0?", undefined, "d.vorzeichen")].filter(() => b !== 0), "D:\\;\\,"),
      ineq("y", wRel, c, relMistakes(wRel, "w-root"), [mk(-c, "Der Startpunkt gibt den kleinsten bzw. größten Funktionswert an.", undefined, "w.vorzeichen")].filter(() => c !== 0), "W:\\;\\,"),
    ], `Der Faktor ist a = ${t(a)}: Verläuft der Graph vom Startpunkt nach oben oder nach unten?`,
    `D: x ≥ ${t(b)}; W: y ${RELS[wRel]} ${t(c)}`, [
      wl("D", `Der Radikand x ${b > 0 ? "−" : "+"} ${Math.abs(b)} muss ≥ 0 sein: x ≥ ${t(b)}.`),
      wl("W", a > 0 ? `Die Wurzel ist ≥ 0 und a > 0: Der Startpunkt ist der kleinste Wert, y ≥ ${t(c)}.` : `Die Wurzel ist ≥ 0 und a < 0: Der Startpunkt ist der größte Wert, y ≤ ${t(c)}.`),
    ]));
  }
  return { steps };
}

// ===========================================================================
// paramvar-graph-skizzieren

type Plan = { cls: Cls; a: number; b: number; c: number; xs: number[]; names: string[]; hasS: boolean };
const val = (p: { cls: Cls; a: number; b: number; c: number }, x: number) => p.a * p.cls.ev(x - p.b) + p.c;

/** typische Fehllagen eines Punktes auf der Kurve (nur Gitterpunkte im Fenster, nicht die Lösung) */
function placeMistakes(p: Plan, x: number, answer: Pt): NonNullable<GridPointGap["mistakes"]> {
  const out: NonNullable<GridPointGap["mistakes"]> = [];
  const seen = new Set<string>([answer.join(",")]);
  const add = (at: Pt, message: string, code: string) => {
    if (!isInt(at[0]) || !isInt(at[1]) || !inWin6(at) || seen.has(at.join(","))) return;
    seen.add(at.join(","));
    out.push({ at, message, code });
  };
  const core = p.cls.ev(x - p.b);
  if (Number.isFinite(core)) {
    add([x, p.a * core], "Die Verschiebung nach oben oder unten fehlt noch.", "skizze.ohne-c");
    add([x, core + p.c], "Der Faktor a wirkt auf den Funktionswert – er fehlt hier.", "skizze.ohne-a");
    add([x, p.a * (core + p.c)], "Erst strecken oder spiegeln (mal a), dann verschieben (plus c).", "skizze.reihenfolge");
  }
  const core2 = p.cls.ev(x + p.b);
  if (p.b !== 0 && Number.isFinite(core2)) add([x, p.a * core2 + p.c], "Prüfe die Richtung der Verschiebung in x: Bei x − b ist der Wert an der Stelle x − b gefragt.", "skizze.x-richtung");
  add([answer[1], answer[0]], "x und y sind vertauscht: Zuerst kommt der x-Wert.", "skizze.vertauscht");
  return out;
}

function skizzieren(level: Level, rng: Rng): Draft {
  const name = "g";
  let plan: Plan;
  if (level === 1) {
    const cls = CLS[pick(rng, ["x2", "x4"] as ClsId[])];
    plan = retry(() => { const a = pick(rng, [-3, -2, -1, 1, 2, 3]), c = nz(rng, -4, 4); const p = { cls, a, b: 0, c, xs: [1, -1], names: ["A", "B"], hasS: true }; return inWin6([1, val(p, 1)]) ? p : null; });
  } else if (level === 2) {
    plan = retry(() => {
      const cls = CLS[pick(rng, ["x2", "x3", "x4", "sqrt", "sqrt"] as ClsId[])];
      const a = pick(rng, [1, -1, 2, -2]), b = nz(rng, -3, 3), c = randInt(rng, -3, 3);
      const xs = cls.kind === "root" ? [b + 1, b + 4] : [b + 1, b - 1];
      const p: Plan = { cls, a, b, c, xs, names: ["A", "B"], hasS: true };
      return xs.every((x) => inWin6([x, val(p, x)]) && isInt(val(p, x))) && inWin6([b, c]) ? p : null;
    });
  } else if (coin(rng, 0.65)) {
    // Hyperbel mit Asymptoten
    plan = retry(() => {
      const cls = CLS[pick(rng, ["h1", "h1", "h2"] as ClsId[])];
      const a = pick(rng, [2, -2, 4, -4, 1, -1]), b = randInt(rng, -2, 2), c = randInt(rng, -2, 2);
      const ds = [1, -1, 2, -2, 4, -4].filter((d) => isInt(a * cls.ev(d)) && inWin6([b + d, c + a * cls.ev(d)]));
      if (ds.length < 3) return null;
      const xs = sample(rng, ds, 3).map((d) => b + d).sort((p, q) => p - q);
      return { cls, a, b, c, xs, names: ["A", "B", "C"], hasS: false } as Plan;
    });
  } else {
    plan = retry(() => {
      const cls = CLS[pick(rng, ["sqrt", "sqrt", "x3"] as ClsId[])];
      const a = pick(rng, [2, -2, 3, -3]), b = randInt(rng, -3, 2), c = nz(rng, -3, 3);
      const xs = cls.kind === "root" ? [b + 1, b + 4] : [b + 1, b - 1];
      const p: Plan = { cls, a, b, c, xs, names: ["A", "B"], hasS: true };
      return xs.every((x) => inWin6([x, val(p, x)]) && isInt(val(p, x))) && inWin6([b, c]) && (p.cls.kind !== "root" || xs.every((x) => val(p, x) !== val({ ...p, a: 1 }, x))) ? p : null;
    });
  }
  const { cls, a, b, c, xs } = plan;
  const hyper = cls.kind === "hyper";
  const sName = cls.kind === "root" ? "Startpunkt" : cls.n % 2 === 1 ? "Symmetriepunkt" : "Scheitel";
  const eq = mathC(eqTex(name, cls, a, b, c));
  const gaps: GridPointGap[] = [];
  const answers: Pt[] = [];
  if (plan.hasS && level !== 1) { const S: Pt = [b, c]; gaps.push({ gap: "gridpoint", label: "S", answer: S, mistakes: [
    ...(b !== 0 ? [{ at: [-b, c] as Pt, message: "Prüfe die Richtung der Verschiebung in x: Bei x − b liegt der Punkt bei x = b.", code: "skizze.s-x" }] : []),
    ...(b !== c ? [{ at: [c, b] as Pt, message: "x und y sind vertauscht: Zuerst kommt der x-Wert.", code: "skizze.vertauscht" }] : []),
    ...(c !== 0 ? [{ at: [b, 0] as Pt, message: "Die Verschiebung nach oben oder unten fehlt noch.", code: "skizze.ohne-c" }] : []),
  ].filter((m) => inWin6(m.at) && isInt(m.at[0]) && isInt(m.at[1]) && (m.at[0] !== S[0] || m.at[1] !== S[1])) }); answers.push(S); }
  xs.forEach((x, i) => {
    const y = val(plan, x);
    const at: Pt = [x, Math.round(y * 1e6) / 1e6];
    gaps.push({ gap: "gridpoint", label: plan.names[i], answer: at, mistakes: placeMistakes(plan, x, at) });
    answers.push(at);
  });
  const fig = (place: boolean) => coord(W6, {
    graphs: [{ fn: fnStr(cls), dashed: true, color: "muted", label: "f" }],
    ...(hyper && place ? { hlines: [{ y: c }], vlines: [{ x: b }] } : {}),
    ...(place ? { place: gaps } : {}),
  });
  const steps = [];
  if (false) {
    steps.push(step(`Berechne die y-Koordinate von A (x = 1).`, [eq, text("g(1) = ", num(val(plan, 1), { mistakes: [mk(a * cls.ev(1), "Die Verschiebung um c fehlt.", undefined, "skizze.ohne-c"), mk(a * (1 + c), "Erst mal a, dann plus c.", undefined, "skizze.reihenfolge")].filter((x) => x.value !== val(plan, 1)) }))],
      "Setze x = 1 ein: Erst die Potenz, dann mal a, dann plus c.", `g(1) = ${t(val(plan, 1))}`));
  } else if (hyper) {
    steps.push(step("Gib die Asymptoten an.", [eq, text("Senkrechte Asymptote: x = ", num(b, { mistakes: b !== 0 ? [mk(-b, "Bei welchem x wird der Nenner 0?", undefined, "asym.vorzeichen")] : [] }), ". Waagerechte Asymptote: y = ", num(c, { mistakes: c !== 0 ? [mk(-c, "Die Zahl am Ende gibt die waagerechte Asymptote an.", undefined, "asym.vorzeichen")] : [] }), ".")],
      "Wo darf man nicht einsetzen? Welchen Wert nähert sich der Bruch an?", `x = ${t(b)}, y = ${t(c)}`, [
      wc("Senkrechte Asymptote", `Der Nenner wird 0, wenn der Klammerinhalt 0 ist. Dort darf man nicht einsetzen, der Graph hat an dieser Stelle eine senkrechte Asymptote.`, ...(b === 0 ? [`x = 0`] : [`${argTxt(b)} = 0`, `x = ${t(b)}`])),
      wc("Waagerechte Asymptote", `Für große |x| geht der Bruch gegen 0. Der Graph nähert sich der Geraden, die der Zahl am Ende entspricht.`, `y = ${t(c)}`),
    ]));
  } else {
    steps.push(step(`Gib den ${sName} S an.`, [eq, mathOf(["S\\left(", num(b, { mistakes: b !== 0 ? [mk(-b, "Bei x − b liegt der Punkt bei x = b.", undefined, "s.vorzeichen")] : [] }), "\\mid ", num(c, { mistakes: c !== 0 ? [mk(-c, "Die Zahl am Ende ist die y-Koordinate von S.", undefined, "s.vorzeichen")] : [] }), "\\right)"])],
      b === 0
        ? `Der besondere Punkt des gestrichelten Graphen liegt bei (0 | 0). Setze x = 0 in $${eqTex(name, cls, a, b, c)}$ ein: Welcher Teil des Terms bleibt übrig?`
        : `Beim gestrichelten Graphen liegt der besondere Punkt bei x = 0. Bei welchem x wird ${argTxt(b)} gleich 0?`, `S(${t(b)} | ${t(c)})`, [
      wc("x-Koordinate", `Beim gestrichelten Graphen liegt der Punkt bei x = 0, dort ist der Klammerinhalt 0. ${b === 0 ? "Hier steht in der Klammer nur x, es gibt keine Verschiebung in x-Richtung: Der Punkt bleibt bei x = 0." : `Beim verschobenen Graphen ist der Klammerinhalt ${argTxt(b)} gleich 0 bei x = ${t(b)}.`}`, ...(b === 0 ? [`x = 0`] : [`${argTxt(b)} = 0`, `x = ${t(b)}`])),
      wc("y-Koordinate", `Dort hat der Kern den Wert 0, also bleibt nach dem Strecken und Verschieben nur die Zahl am Ende.`, `${name}(${t(b)}) = ${t(a)} · 0 ${c < 0 ? "−" : "+"} ${t(Math.abs(c))} = ${t(c)}`),
      wc("Punkt angeben", `Der ${sName} ist der Punkt mit diesen Koordinaten.`, `S(${t(b)} | ${t(c)})`),
    ]));
  }
  const plist = plan.names.map((n, i) => `${n} (x = ${t(xs[i])})`);
  const pjoin = plist.length === 1 ? plist[0] : `${plist.slice(0, -1).join(", ")} und ${plist[plist.length - 1]}`;
  const inst = plan.hasS && level !== 1 ? `Setze S sowie ${pjoin} auf den Graphen von g.` : `Setze ${pjoin} auf den Graphen von g.`;
  steps.push(step(inst, [eq, fig(true)], `Vergleiche die x-Werte ${xs.join(", ")} mit der gestrichelten Kurve. Welche y-Werte gehören dazu?`,
    `${plan.hasS ? `S(${t(b)} | ${t(c)}), ` : ""}${plan.names.map((n, i) => `${n}(${t(xs[i])} | ${t(val(plan, xs[i]))})`).join(", ")}`, [
      ...(plan.hasS ? [wl(sName, `Der Punkt (0 | 0) des gestrichelten Graphen wandert nach S(${t(b)} | ${t(c)}).`)] : [wl("Asymptoten", `x = ${t(b)} und y = ${t(c)}.`)]),
      ...plan.names.map((n, i) => wl(n, `x = ${t(xs[i])}: g = ${t(a)} · f(${t(xs[i] - b)}) ${c < 0 ? "−" : "+"} ${t(Math.abs(c))} = ${t(val(plan, xs[i]))}`)),
      wl("Hinweis", "Erst strecken oder spiegeln (mal a), dann verschieben (plus c)."),
    ]));
  return { steps };
}

// ===========================================================================
// paramvar-klasse-erkennen

const KLASSEN = ["Potenzfunktion (ganzzahliger Exponent ≥ 1)", "Wurzelfunktion (Bruchexponent)", "Hyperbel (negativer Exponent)", "Exponentialfunktion", "Sinusfunktion"];
const TERMS: Record<string, string[]> = {
  "Potenzfunktion (ganzzahliger Exponent ≥ 1)": ["x^{3}", "x^{4}", "x^{5}", "x^{2}"],
  "Wurzelfunktion (Bruchexponent)": ["\\sqrt{x}", "\\sqrt[3]{x}", "\\sqrt[4]{x}"],
  "Hyperbel (negativer Exponent)": ["\\frac{1}{x}", "x^{-2}", "\\frac{1}{x^{3}}"],
  Exponentialfunktion: ["2^{x}", "3^{x}", "0{,}5^{x}"],
  Sinusfunktion: ["\\sin(x)", "\\sin\\left(x\\right)"],
};
const PAR_CLS: { id: ClsId; cl: string }[] = [
  { id: "x2", cl: "Potenzfunktion (ganzzahliger Exponent ≥ 1)" }, { id: "x3", cl: "Potenzfunktion (ganzzahliger Exponent ≥ 1)" }, { id: "x4", cl: "Potenzfunktion (ganzzahliger Exponent ≥ 1)" },
  { id: "sqrt", cl: "Wurzelfunktion (Bruchexponent)" }, { id: "root4", cl: "Wurzelfunktion (Bruchexponent)" },
  { id: "h1", cl: "Hyperbel (negativer Exponent)" }, { id: "h2", cl: "Hyperbel (negativer Exponent)" },
  { id: "exp", cl: "Exponentialfunktion" }, { id: "sin", cl: "Sinusfunktion" },
];

/** Merkmal der Funktionsklassen für die Lösungswege */
const KLASSE_WHY: Record<string, string> = {
  "Potenzfunktion (ganzzahliger Exponent ≥ 1)": "x steht in der Basis, der Exponent ist eine feste ganze Zahl ab 1.",
  "Wurzelfunktion (Bruchexponent)": "x steht unter einer Wurzel (das ist ein Bruchexponent).",
  "Hyperbel (negativer Exponent)": "x steht im Nenner (das ist ein negativer Exponent).",
  Exponentialfunktion: "x steht im Exponenten, die Basis ist eine feste Zahl.",
  Sinusfunktion: "Der Term enthält sin: Es ist eine Sinusfunktion.",
};

function klasseErkennen(level: Level, rng: Rng): Draft {
  const names = shuffle(rng, FN);
  if (level === 1) {
    const cls4 = retry(() => { const s = sample(rng, KLASSEN, 4); return s.includes("Exponentialfunktion") ? s : null; });
    const items = cls4.map((k) => pick(rng, TERMS[k]));
    const left = items.map((tx, i) => $(`${names[i]}(x) = ${tx}`));
    const right = KLASSEN;
    const answer = cls4.map((k) => right.indexOf(k));
    const ei = cls4.indexOf("Exponentialfunktion");
    const order = shuffle(rng, items.map((_, i) => i));
    return {
      steps: [
        { ...step("Bei welcher Funktion steht die Variable im Exponenten?", [{
          t: "choice", options: order.map((i) => left[i]), answer: [order.indexOf(ei)],
          mistakes: order.map((i, o) => (i === ei ? null : { option: o, message: cls4[i] === "Sinusfunktion" ? "sin(x) ist eine Sinusfunktion: x steht im Argument, nicht im Exponenten." : "Hier steht die Variable in der Basis, der Exponent ist eine feste Zahl." })).filter((m): m is { option: number; message: string } => !!m),
        }], `Prüfe alle vier Terme: Wo steht das x jeweils, unten in der Basis oder oben im Exponenten?`, `$${left[ei]}$ hat x im Exponenten: Exponentialfunktion.`,
          items.map((tx, i) => wl(`${names[i]}(x) prüfen`, `$${names[i]}(x) = ${tx}$: ${cls4[i] === "Exponentialfunktion" ? "x steht im Exponenten, also oben rechts neben einer festen Basis. Das ist die gesuchte Funktion." : cls4[i] === "Sinusfunktion" ? "x steht im sin, nicht im Exponenten." : "x steht in der Basis oder unter der Wurzel, der Exponent ist eine feste Zahl."}`))), hintRetry: "Vergleiche a^x mit x^a: Bei a^x steht x im Exponenten, bei x^a in der Basis." },
        step("Ordne jeder Funktion ihre Klasse zu.", [{
          t: "match", left, right, answer,
          mistakes: cls4.flatMap((_, i) => right.map((__, j) => (j === answer[i] ? null : { left: i, right: j, message: j === 2 ? "Bei einer Hyperbel steht x im Nenner (negativer Exponent)." : j === 1 ? "Bei einer Wurzelfunktion steht x unter einer Wurzel." : j === 3 ? "Bei einer Exponentialfunktion steht x im Exponenten." : j === 4 ? "Eine Sinusfunktion erkennst du am sin." : "Bei einer Potenzfunktion steht x in der Basis mit einem ganzzahligen Exponenten ≥ 1." })).filter((m): m is { left: number; right: number; message: string } => !!m)),
        }], "Wo steht das x? Unter der Wurzel, im Nenner, im Exponenten oder in der Basis?", left.map((l, i) => `${l} → ${right[answer[i]]}`).join("; "),
          items.map((tx, i) => wl(`${names[i]}(x) zuordnen`, `$${names[i]}(x) = ${tx}$: ${KLASSE_WHY[cls4[i]]} Das ist eine ${cls4[i].split(" (")[0]}.`))),
      ],
    };
  }
  if (level === 2) {
    const { id, cl } = pick(rng, PAR_CLS);
    const cls = CLS[id];
    const a = pick(rng, [1, -1, 2, -2, 0.5, 3, -0.5]);
    const b = cls.kind === "exp" ? 0 : cls.kind === "sin" ? nz(rng, -3, 3) : nz(rng, -3, 3);
    const c = randInt(rng, -3, 3);
    const base = id === "exp" ? "f(x) = 2^{x}" : fTex("f", cls);
    const wrong = KLASSEN.filter((k) => k !== cl);
    const bM: Mistake[] = b !== 0 ? [mk(-b, "In x − b ist eine Verschiebung nach links ein negatives b.", undefined, "b.vorzeichen")] : [];
    const cM: Mistake[] = c !== 0 ? [mk(-c, "Die Zahl am Ende wird zum Funktionswert addiert.", undefined, "c.vorzeichen")] : [];
    return {
      steps: [
        step("Welche Funktionsklasse liegt vor?", [mathC(eqTex("g", cls, a, b, c)), choice(rng, cl, wrong, {
          ...(cl !== "Exponentialfunktion" ? { Exponentialfunktion: "Bei einer Exponentialfunktion steht x im Exponenten." } : {}),
          ...(cl === "Exponentialfunktion" ? { "Potenzfunktion (ganzzahliger Exponent ≥ 1)": "Bei einer Potenzfunktion steht x in der Basis, hier steht es im Exponenten." } : {}),
          ...(cl !== "Wurzelfunktion (Bruchexponent)" ? { "Wurzelfunktion (Bruchexponent)": "Bei einer Wurzelfunktion steht x unter der Wurzel." } : {}),
          ...(cl !== "Hyperbel (negativer Exponent)" ? { "Hyperbel (negativer Exponent)": "Bei einer Hyperbel steht x im Nenner (negativer Exponent)." } : {}),
        })], `Vergleiche den Kern mit $${base}$: Wo steht x dort?`, `${cl}`, [
          wl("Verschiebung und Streckung weglassen", `In $${eqTex("g", cls, a, b, c)}$ ändern der Faktor ${t(a)}, die Verschiebung b und die Zahl c nur die Lage und die Form, nicht die Klasse. Entscheidend ist der Kern $${cls.core("x")}$.`),
          wl("Klasse bestimmen", `${KLASSE_WHY[cl]} Also ist es eine ${cl.split(" (")[0]}.`),
        ]),
        step("Lies die Parameter a, b und c ab.", [
          mathC(base),
          mathC(eqTex("g", cls, a, b, c)),
          mathOf([`g(x) = `, num(a, { mistakes: [a === 1 ? mk(-1, "Steht kein Minus vor der Funktion, ist a positiv.", undefined, "a.vorzeichen") : mk(-a, "Prüfe das Vorzeichen von a.", undefined, "a.vorzeichen")] }), "\\cdot f(x - ", num(b, { mistakes: bM }), ") + ", num(c, { mistakes: cM })]),
        ], `Lies von außen nach innen: Was steht vor $${eqTex("g", cls, a, b, c)}$, was in der Klammer, was am Ende?`, `a = ${t(a)}, b = ${t(b)}, c = ${t(c)}`, [
          wl("Faktor", `a = ${t(a)}`), wl("x-Richtung", b === 0 ? "Keine Verschiebung: b = 0." : `x ${b > 0 ? "−" : "+"} ${Math.abs(b)} = x − (${t(b)}): b = ${t(b)}`), wl("y-Richtung", `c = ${t(c)}`),
        ]),
      ],
    };
  }
  // Stufe 3: 2^(x − b) als a · 2^x, Abgrenzung
  const { a, bb, aa } = retry(() => {
    const a = pick(rng, [0.5, 2, 3, 4, 8]);
    const bb = pick(rng, [1, 2, 3, -1, -2]);
    const aa = Math.round(a * 2 ** -bb * 1e6) / 1e6;
    return Math.abs(aa * 1000 - Math.round(aa * 1000)) < 1e-6 && aa !== a ? { a, bb, aa } : null;
  });
  const c = nz(rng, -3, 3);
  const ex = ["2^{x}", "3^{x-1}", "0{,}5^{x}", "x^{2}", "x^{3}", "x^{-2}", "\\sqrt{x}", "\\sin(x)"];
  const isExp = (s: string) => /^[0-9{},]+\^\{x/.test(s);
  const pickedTerms = retry(() => { const s = sample(rng, ex, 5); const k = s.filter(isExp).length; return k >= 1 && k <= 3 ? s : null; });
  const multi: Extract<Content, { t: "choice" }> = {
    t: "choice", options: pickedTerms.map((s) => $(s)), answer: pickedTerms.map((s, i) => (isExp(s) ? i : -1)).filter((i) => i >= 0), multiple: true,
    mistakes: pickedTerms.map((s, i) => (isExp(s) ? { option: i, message: "Hier steht x im Exponenten: Das ist eine Exponentialfunktion." } : { option: i, message: "Hier steht x in der Basis (bzw. unter der Wurzel, im sin): keine Exponentialfunktion." })),
  };
  return {
    steps: [
      { ...step("Schreibe als a · 2ˣ + c.", [
        mathC(`g(x) = ${a === 1 ? "" : `${a % 1 ? String(a).replace(".", "{,}") : a}\\cdot `}2^{x${bb > 0 ? "-" : "+"}${Math.abs(bb)}} ${c < 0 ? "-" : "+"} ${Math.abs(c)}`),
        mathOf(["g(x) = ", num(aa, { mistakes: [mk(a, `2^(x ${bb > 0 ? "−" : "+"} ${Math.abs(bb)}) ändert den Faktor: Schreibe 2^(x − b) = 2^x · 2^(−b).`, undefined, "exp.faktor-vergessen"), mk(Math.round(a * 2 ** bb * 1e6) / 1e6, "Bei 2^(x − b) ist der Faktor 2^(−b), nicht 2^b.", undefined, "exp.vorzeichen")] }), "\\cdot 2^{x} + ", num(c)]),
      ], `In g(x) steht 2 hoch x ${bb > 0 ? "−" : "+"} ${Math.abs(bb)}. Wie trennst du das in 2^x mal eine Zahl?`, `2^(x ${bb > 0 ? "−" : "+"} ${Math.abs(bb)}) = 2^x · 2^(${t(-bb)}): a = ${t(a)} · 2^(${t(-bb)}) = ${t(aa)}`, [
        wl("Potenzgesetz", `2^(x − b) = 2^x · 2^(−b), hier b = ${t(bb)}.`), wl("Faktor", `a = ${t(a)} · ${t(Math.round(2 ** -bb * 1e6) / 1e6)} = ${t(aa)}`),
      ]), hintRetry: `Trenne die Potenz zuerst: 2^(x ${bb > 0 ? "−" : "+"} ${Math.abs(bb)}) = 2^x · 2^(${t(-bb)}). Der Faktor 2^(${t(-bb)}) ist eine feste Zahl.` },
      step("Wähle alle Exponentialfunktionen.", [multi], "Vergleiche 2^x mit x^2: Wo steht x jeweils?", pickedTerms.filter(isExp).join(", "),
        pickedTerms.map((sx, i) => wl(`Term ${i + 1} prüfen`, `$${sx}$: ${isExp(sx) ? "x steht im Exponenten, die Basis ist eine feste Zahl. Das ist eine Exponentialfunktion." : "x steht in der Basis, unter der Wurzel oder im sin, der Exponent ist keine Variable. Das ist keine Exponentialfunktion."}`))),
    ],
  };
}

// ===========================================================================
// paramvar-regler

/** Kern der Funktionsklasse als Klartext an der Stelle u */
const coreAt = (cid: ClsId, u: number | string) => (cid === "x2" ? `${u}²` : cid === "x3" ? `${u}³` : cid === "sqrt" ? `√${u}` : cid === "h1" ? `1/${u}` : `${u}`);

function regler(level: Level, rng: Rng): Draft {
  const name = "f";
  if (level === 1) {
    const cid = pick(rng, ["x2", "x3", "sqrt", "h1"] as ClsId[]);
    const cls = CLS[cid];
    const x1s = cid === "sqrt" ? [1, 4] : cid === "h1" ? [1, 2] : cid === "x2" ? [1, 2] : [1];
    const { a, x1 } = retry(() => {
      const a = pick(rng, [-3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1.5, 2, 2.5, 3]);
      const x1 = pick(rng, x1s);
      const y = a * cls.ev(x1);
      return Math.abs(y) <= 8 && isInt(y * 2) ? { a, x1 } : null;
    });
    const y1 = a * cls.ev(x1);
    const win: Win = cid === "sqrt" ? { xMin: -1, xMax: 9, yMin: -8, yMax: 8, yStep: 2 } : { xMin: -4, xMax: 4, yMin: -8, yMax: 8, yStep: 2 };
    const fnP = cid === "x2" ? "p*x^2" : cid === "x3" ? "p*x^3" : cid === "sqrt" ? "p*sqrt(x)" : "p/x";
    const slider: SliderGap = { gap: "slider", fn: fnP, min: -3, max: 3, step: 0.5, start: a === 1 ? -1 : 1, answer: a, label: "a", graphLabel: name, hintHigh: "Der Graph liegt noch zu weit oben.", hintLow: "Der Graph liegt noch zu weit unten.",
      mistakes: [{ value: -a, message: "Der Graph liegt auf der anderen Seite der x-Achse – achte auf das Vorzeichen." }] };
    const wrongEff = ["Der Graph wird nur nach oben verschoben.", "Die Form bleibt gleich, nur die Lage ändert sich.", "Der Graph wird an der y-Achse gespiegelt."];
    const mirrored = a < 0;
    const fac = Math.abs(a);
    const right = fac > 1
      ? `Der Graph wird in y-Richtung gestreckt${mirrored ? " und an der x-Achse gespiegelt" : ""}.`
      : fac < 1
        ? `Der Graph wird in y-Richtung gestaucht${mirrored ? " und an der x-Achse gespiegelt" : ""}.`
        : "Der Graph wird an der x-Achse gespiegelt; gestreckt oder gestaucht wird er nicht.";
    return {
      steps: [
        { ...step("Stell den Regler a so ein, dass der Graph durch P geht.", [mathC(`${name}(x) = a \\cdot ${cls.core("x")}`), coord(win, { points: [{ at: [x1, y1], label: "P" }], sliders: [slider] })],
          `P(${t(x1)} | ${t(y1)}): Setze x = ${t(x1)} in ${name}(x) = a · ${coreAt(cid, "x")} ein. Welche Gleichung für a entsteht?`, `a = ${t(a)}: ${name}(${t(x1)}) = ${t(a)} · ${t(cls.ev(x1))} = ${t(y1)}`, [
          wc("Punkt ablesen", `Der Graph soll durch P(${t(x1)} | ${t(y1)}) gehen. Das heißt: Bei x = ${t(x1)} muss der Funktionswert ${t(y1)} sein.`, `${name}(${t(x1)}) = ${t(y1)}`),
          wc("In die Funktion einsetzen", `Setze x = ${t(x1)} in ${name}(x) = a · ${coreAt(cid, "x")} ein.`, `${t(y1)} = a · ${coreAt(cid, t(x1))}`, `${t(y1)} = a · ${t(cls.ev(x1))}`),
          wc("a ausrechnen", `Teile beide Seiten durch ${t(cls.ev(x1))}.`, `a = ${t(y1)} : ${t(cls.ev(x1))} = ${t(a)}`),
          wc("Regler einstellen", `Stelle den Regler auf a = ${t(a)}. Probe: Der Graph geht dann durch P.`),
        ]), ...(Math.abs(cls.ev(x1) - 1) > 1e-9 && t(cls.ev(x1)) !== t(a) ? { hintRetry: `Bei x = ${t(x1)} ist ${coreAt(cid, t(x1))} = ${t(cls.ev(x1))}. Löse dann ${t(cls.ev(x1))} · a = ${t(y1)} nach a auf.` } : {}) },
        step("Was bewirkt der Faktor a?", [choice(rng, right, wrongEff, { [wrongEff[0]]: "Verschieben würde man mit einer Zahl am Ende (+ c). Hier wird der Funktionswert multipliziert.", [wrongEff[1]]: fac === 1 ? "Die Steilheit ändert sich nicht – aber a = −1 spiegelt an der x-Achse." : "Beim Verändern des Reglers ändert sich die Steilheit des Graphen.", [wrongEff[2]]: "Die Spiegelung an der y-Achse würde x durch −x ersetzen." })],
          "Was passiert mit einem Funktionswert, wenn du ihn mit a malnimmst?", right, [
          wc("Funktionswerte vergleichen", `Bei x = ${t(x1)} hat der Kern ${coreAt(cid, "x")} den Wert ${t(cls.ev(x1))}. Mit dem Faktor a = ${t(a)} wird dieser Wert mit ${t(a)} malgenommen.`, `${t(cls.ev(x1))} · ${a < 0 ? `(${t(a)})` : t(a)} = ${t(y1)}`),
          wc("Wirkung beschreiben", `${fac > 1 ? `Der Betrag ${t(fac)} ist größer als 1: Alle Funktionswerte werden betragsmäßig größer, der Graph wird in y-Richtung gestreckt.` : fac < 1 ? `Der Betrag ${t(fac)} ist kleiner als 1: Alle Funktionswerte werden betragsmäßig kleiner, der Graph wird in y-Richtung gestaucht.` : "Der Betrag ist 1: Die Größe der Funktionswerte ändert sich nicht."} ${mirrored ? "Das Minuszeichen vertauscht außerdem oben und unten: Der Graph wird an der x-Achse gespiegelt." : "Das Vorzeichen bleibt, der Graph wird nicht gespiegelt."}`),
        ]),
      ],
    };
  }
  if (level === 2) {
    const cid = pick(rng, ["x2", "x3", "x4", "x5", "sqrt", "root4", "h1"] as ClsId[]);
    const cls = CLS[cid];
    const b = nz(rng, -4, 4);
    const fnP = cid === "x2" ? "(x-p)^2" : cid === "x3" ? "(x-p)^3" : cid === "x4" ? "(x-p)^4" : cid === "x5" ? "(x-p)^5" : cid === "root4" ? "(x-p)^(1/4)" : cid === "sqrt" ? "sqrt(x-p)" : "1/(x-p)";
    const onGraph = cid === "h1" || (cid !== "x2" && cid !== "x4" && coin(rng));
    const mark: { at: Pt; label: string } = onGraph ? { at: [b + 1, 1], label: "P" } : { at: [b, 0], label: cid === "x3" ? "S" : "S" };
    const goal = onGraph ? "durch P geht" : cid === "sqrt" || cid === "root4" ? "bei S beginnt" : cid === "x3" || cid === "x5" ? "den Symmetriepunkt S hat" : "den Scheitel bei S hat";
    const win: Win = { xMin: -6, xMax: 6, yMin: -4, yMax: 4 };
    const slider: SliderGap = { gap: "slider", fn: fnP, min: -5, max: 5, step: 1, start: 0, answer: b, label: "b", graphLabel: name, hintHigh: "Der Graph liegt noch zu weit rechts.", hintLow: "Der Graph liegt noch zu weit links.",
      mistakes: [{ value: -b, message: "Der Graph liegt in der falschen Richtung: Nach rechts verschieben heißt, b größer zu machen." }] };
    return {
      steps: [
        step(`Stell den Regler b so ein, dass der Graph ${goal}.`, [mathC(`${name}(x) = ${cls.core("x-b")}`), coord(win, { points: [mark], sliders: [slider] })],
          onGraph
            ? `${mark.label} liegt bei (${t(mark.at[0])} | ${t(mark.at[1])}). Welchen Wert muss der Klammerinhalt x − b bei diesem Punkt haben?`
            : `${mark.label} liegt bei (${t(mark.at[0])} | ${t(mark.at[1])}). Bei welchem x wird der Klammerinhalt x − b gleich 0?`, `b = ${t(b)}`, onGraph ? [
            wc("Punkt ablesen", `Der Graph soll durch P(${t(b + 1)} | 1) gehen. Bei x = ${t(b + 1)} muss der Funktionswert 1 sein.`, `${name}(${t(b + 1)}) = 1`),
            wc("Klammerinhalt bestimmen", `Der Kern hat den Wert 1, wenn der Klammerinhalt x − b gleich 1 ist (denn 1 hoch irgendetwas, die Wurzel aus 1 und 1/1 sind alle 1).`, `x − b = 1`),
            wc("b ausrechnen", `Setze x = ${t(b + 1)} ein.`, `${t(b + 1)} − b = 1`, `b = ${t(b + 1)} − 1 = ${t(b)}`),
          ] : [
            wc("Punkt ablesen", `S(${t(b)} | 0) ist der Punkt, bei dem der Kern den Wert 0 hat. Das passiert, wenn der Klammerinhalt x − b gleich 0 ist.`, `x − b = 0`),
            wc("b ausrechnen", `Die Stelle x = ${t(b)} von S in die Klammer einsetzen.`, `${t(b)} − b = 0`, `b = ${t(b)}`),
          ]),
        step("Beschreibe die Verschiebung.", [mathC(`${name}(x) = ${cls.core("x-b")}`), shiftLine(`Der Graph wurde gegenüber dem Start (b = 0) um `, Math.abs(b), b > 0 ? 3 : 2, "x")], `Vergleiche den besonderen Punkt des Kerns mit x = 0: Liegt er links oder rechts davon?`, `b = ${t(b)}: um ${Math.abs(b)} nach ${b > 0 ? "rechts" : "links"}`, [
          wc("Klammerinhalt gleich 0 setzen", `Beim Start (b = 0) liegt der besondere Punkt bei x = 0, denn dort ist der Klammerinhalt 0. Mit b = ${t(b)} ist der Klammerinhalt ${argTxt(b)} und wird 0 bei x = ${t(b)}.`, `${argTxt(b)} = 0`, `x = ${t(b)}`),
          wc("Verschiebung beschreiben", `Der besondere Punkt ist von x = 0 nach x = ${t(b)} gewandert, also um ${Math.abs(b)} nach ${b > 0 ? "rechts" : "links"}. Ein positives b schiebt nach rechts, ein negatives nach links.`),
        ]),
      ],
    };
  }
  // Stufe 3: zwei Regler nacheinander
  const cid = pick(rng, ["sqrt", "x2", "h1"] as ClsId[]);
  const cls = CLS[cid];
  const x1 = cid === "sqrt" ? 4 : cid === "x2" ? 2 : 2, x2 = cid === "sqrt" ? 9 : cid === "x2" ? 3 : 4;
  const { a1, c0, y2, c2 } = retry(() => {
    const a1 = pick(rng, [-2, -1, 1, 2, 3, 0.5, -0.5]), c0 = pick(rng, [-2, -1, 1, 2]);
    const y2 = pick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, -5.5, -4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5]);
    const c2 = r6(y2 - a1 * cls.ev(x2));
    const y1 = a1 * cls.ev(x1) + c0;
    return Math.abs(y1) <= 6 && Math.abs(c2) <= 4 && isInt(y1 * 2) && isInt(c2 * 2) && c2 !== 0 ? { a1, c0, y2, c2 } : null;
  });
  const y1 = a1 * cls.ev(x1) + c0;
  const coreFn = cid === "sqrt" ? "sqrt(x)" : cid === "x2" ? "x^2" : "1/x";
  const win: Win = cid === "sqrt" ? { xMin: -1, xMax: 9, yMin: -8, yMax: 8, yStep: 2 } : cid === "x2" ? { xMin: -4, xMax: 4, yMin: -8, yMax: 8, yStep: 2 } : { xMin: -1, xMax: 7, yMin: -6, yMax: 6, yStep: 2 };
  const s1: SliderGap = { gap: "slider", fn: `p*${coreFn}+(${c0})`, min: -3, max: 3, step: 0.5, start: a1 === 1 ? -1 : 1, answer: a1, label: "a", graphLabel: name, hintHigh: "Der Graph liegt noch zu weit oben.", hintLow: "Der Graph liegt noch zu weit unten.", mistakes: [{ value: -a1, message: "Achte auf das Vorzeichen von a: Liegt der Graph über oder unter der Verschiebungslinie?" }] };
  const s2: SliderGap = { gap: "slider", fn: `(${a1})*${coreFn}+p`, min: -4, max: 4, step: 0.5, start: c2 > 0 ? -1 : 1, answer: c2, label: "c", graphLabel: name, hintHigh: "Der Graph liegt noch zu weit oben.", hintLow: "Der Graph liegt noch zu weit unten.", mistakes: [{ value: -c2, message: "Die Verschiebung geht in die andere Richtung: Positives c schiebt nach oben." }] };
  return {
    steps: [
      { ...step(`Stell den Regler a so ein, dass der Graph durch P geht (c = ${t(c0)} ist fest).`, [mathC(`${name}(x) = a \\cdot ${cls.core("x")} ${c0 < 0 ? "-" : "+"} ${Math.abs(c0)}`), coord(win, { points: [{ at: [x1, y1], label: "P" }], sliders: [s1] })],
        `P liegt bei (${t(x1)} | ${t(y1)}). Welcher Faktor a führt durch P?`, `a = ${t(a1)}`, [
        wc("Punkt ablesen", `Der Graph soll durch P(${t(x1)} | ${t(y1)}) gehen, die Verschiebung c = ${t(c0)} ist fest.`, `${name}(${t(x1)}) = ${t(y1)}`),
        wc("Einsetzen", `Setze x = ${t(x1)} und c = ${t(c0)} in ${name}(x) = a · ${coreAt(cid, "x")} ${c0 < 0 ? "−" : "+"} ${Math.abs(c0)} ein.`, `${t(y1)} = a · ${t(cls.ev(x1))} ${c0 < 0 ? "−" : "+"} ${Math.abs(c0)}`),
        wc("a ausrechnen", `Bringe zuerst die Zahl ${Math.abs(c0)} auf die andere Seite, dann teile durch ${t(cls.ev(x1))}.`, `a · ${t(cls.ev(x1))} = ${t(y1)} ${c0 < 0 ? "+" : "−"} ${Math.abs(c0)} = ${t(y1 - c0)}`, `a = ${t(y1 - c0)} : ${t(cls.ev(x1))} = ${t(a1)}`),
      ]), hintRetry: `Bei x = ${t(x1)} ist ${coreAt(cid, t(x1))} = ${t(cls.ev(x1))}. Bringe zuerst c = ${t(c0)} auf die andere Seite: ${t(y1)} ${c0 < 0 ? "+" : "−"} ${Math.abs(c0)} = ${t(y1 - c0)}.` },
      { ...step(`Stell den Regler c so ein, dass der Graph durch Q geht (a = ${t(a1)} ist fest).`, [mathC(`${name}(x) = ${t(a1).replace("−", "-")}\\cdot ${cls.core("x")} + c`), coord(win, { points: [{ at: [x2, y2], label: "Q" }], sliders: [s2] })],
        `Q liegt bei (${t(x2)} | ${t(y2)}). Welchen Abstand hat Q von ${t(a1)} mal ${cls.fn("x")} an dieser Stelle?`, `c = ${t(c2)}`, [
        wc("Punkt ablesen", `Der Graph soll durch Q(${t(x2)} | ${t(y2)}) gehen, a = ${t(a1)} ist fest.`, `${name}(${t(x2)}) = ${t(y2)}`),
        wc("Einsetzen", `Setze x = ${t(x2)} und a = ${t(a1)} ein.`, `${t(y2)} = ${t(a1)} · ${t(cls.ev(x2))} + c`),
        wc("c ausrechnen", `Rechne zuerst das Produkt aus, dann ziehst du es von ${t(y2)} ab.`, `${t(a1)} · ${t(cls.ev(x2))} = ${t(a1 * cls.ev(x2))}`, `c = ${t(y2)} − ${a1 * cls.ev(x2) < 0 ? `(${t(a1 * cls.ev(x2))})` : t(a1 * cls.ev(x2))} = ${t(c2)}`),
      ]), ...(t(a1 * cls.ev(x2)) !== t(c2) ? { hintRetry: `Rechne zuerst a mal den Kern: ${t(a1)} · ${t(cls.ev(x2))} = ${t(a1 * cls.ev(x2))}. Was musst du dann mit ${t(y2)} machen?` } : {}) },
    ],
  };
}

export const paramBlocksB: BlockDef[] = [
  blk("paramvar-term-aus-graph", ausGraph),
  blk("paramvar-asymptote-startpunkt", asymptote),
  blk("paramvar-graph-skizzieren", skizzieren),
  blk("paramvar-klasse-erkennen", klasseErkennen),
  blk("paramvar-regler", regler),
];
void DIRS; void shuffle; void coin; void text;
