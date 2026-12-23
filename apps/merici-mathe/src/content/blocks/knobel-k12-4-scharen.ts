// Qualifikationsphase · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu abschnittsweise definierten
// Funktionen, Funktionenscharen und Regression. Siehe docs/plan-knobeln/KLASSE-11-13.md.
// Muster: erst vermuten (ohne Wertung), dann prüfen. Bilder: Koordinatensystem (auch zum Zeichnen und mit Regler), Bildreihe.

import type { BlockDef, Content, Level, Rng, WorkedLine } from "../types";
import {
  S, blk, fm, line, mr, num, pick, pickOne, pt, randInt, retry, shuffle, text, tab, tf, wl,
} from "./util-knobel-k12";

type Coord = Extract<Content, { t: "coord" }>;

/** Vermutung ohne Wertung: jede Wahl zählt, `shown` erscheint nur bei „Lösung zeigen“ */
const guess = (question: string, options: string[], shown: number, pic: Content[] = []) =>
  S(`Vermute zuerst: ${question}`, [...pic, { t: "choice", options, answer: [shown], free: true }],
    "Hier zählt jede Vermutung. Du prüfst sie gleich.", "Wähle, was du für richtig hältst.",
    [wl("Vermutung", "Jede Vermutung ist erlaubt. Die nächsten Schritte zeigen, was stimmt.")]);

/** Zahl in einer Funktionsvorschrift (Klammern um Negatives) */
const n_ = (v: number): string => (v < 0 ? `(${v})` : String(v));
/** Summe von Gliedern [Zahl, Rest] als Eingabe-Term, z. B. terms([2, "x^2"], [-3, "x"], [1, ""]) */
const terms = (...t: [number, string][]): string => {
  let out = "";
  for (const [c, body] of t) {
    if (c === 0) continue;
    const abs = Math.abs(c);
    out += `${c < 0 ? "-" : out ? "+" : ""}${abs === 1 && body ? "" : String(abs)}${body}`;
  }
  return out || "0";
};
/** derselbe Term für die Anzeige */
const show = (t: string): string => t.replace(/\./g, ",").replace(/\^2/g, "²").replace(/\^3/g, "³").replace(/\^4/g, "⁴").replace(/-/g, "−").replace(/(?<=[^\s(^])([+−])(?=\S)/g, " $1 ");
/** (x − d) als Eingabe-Term */
const xm = (d: number): string => (d === 0 ? "x" : `(x${d < 0 ? "+" : "-"}${Math.abs(d)})`);
/** Parabel in Scheitelform a(x − d)² + e als Eingabe-Term */
const vertexTerm = (a: number, d: number, e: number): string => {
  const head = `${a === 1 ? "" : a === -1 ? "-" : a}${xm(d)}^2`;
  return e === 0 ? head : `${head}${e < 0 ? "-" : "+"}${Math.abs(e)}`;
};

/** Fenster mit höchstens etwa 20 Kästchen in y-Richtung */
function win(x0: number, x1: number, y0: number, y1: number): Pick<Coord, "xMin" | "xMax" | "yMin" | "yMax" | "yStep" | "yLabelEvery"> & { xMax: number; yMax: number } {
  const step = y1 - y0 <= 24 ? 1 : y1 - y0 <= 48 ? 2 : 5;
  const yMin = Math.floor(y0 / step) * step, yMax = Math.ceil(y1 / step) * step;
  return { xMin: x0, xMax: x1, yMin, yMax, ...(step > 1 ? { yStep: step } : {}), yLabelEvery: step * 2 };
}

// ===========================================================================
// knobel-qschar-knick [eA]: Glatter Übergang (Rutsche und Achterbahn)

function knick(level: Level, rng: Rng) {
  if (level === 1) {
    const [c, w] = pick(rng, [[0.25, 4], [0.25, 6], [0.5, 2], [0.5, 4], [0.5, 6], [1, 2], [1, 4]] as [number, number][]);
    const s = pick(rng, [-1, 0, 1, 2, 3]);
    const x0 = s - w, y0 = c * w * w, m = -2 * c * w, b = y0 - m * x0, z = s - w / 2;
    const fTerm = `${c === 1 ? "" : c}${xm(s)}^2`;
    const base: Coord = {
      t: "coord", ...win(x0 - 2, s + 3, -2, y0 + 3),
      graphs: [{ fn: `${c}*(x-${n_(s)})^2`, label: "f", domain: [x0 - 2, x0] }, { fn: `${c}*(x-${n_(s)})^2`, domain: [x0, s + 3], dashed: true }],
      points: [{ at: [x0, y0], label: "Ü", place: "ne" }, { at: [s, 0], label: "T", place: "s" }],
    };
    const intro = [text(`Eine Rutsche folgt links vom Punkt Ü der Parabel f(x) = ${show(fTerm)}. Ab Ü geht sie als gerades Stück weiter, ohne Sprung und ohne Knick. Der Boden ist die x-Achse, T ist der Scheitel der Parabel.`)];
    const s0 = guess("Wo erreicht das gerade Stück den Boden?",
      ["Genau unter dem Scheitel T.", "Genau in der Mitte zwischen Ü und T.", "Erst rechts vom Scheitel T."], 1, [base]);
    const s1 = S("Baue das gerade Stück: Setze zwei Punkte für die Gerade, die ohne Knick an die Rutsche anschließt.",
      [{ ...base, draw: [{ gap: "curve", kind: "line", answer: { m, b }, label: "g", snapY: 1 }] }],
      "Welche zwei Dinge müssen Parabel und Gerade im Punkt Ü gemeinsam haben, damit nichts springt und nichts knickt?",
      `Berechne, wie steil die Parabel bei x = ${fm(x0)} ist. Genau so steil läuft die Gerade weiter.`,
      [
        wl("Ohne Sprung", "Die Gerade beginnt im Punkt Ü.", undefined, [`f(${fm(x0)}) = ${fm(y0)}`]),
        wl("Ohne Knick", "Die Gerade hat in Ü dieselbe Steigung wie die Parabel.", undefined, [`f′(${fm(x0)}) = ${fm(m)}`]),
        wl("Gerade", "Aus Punkt und Steigung folgt die Gleichung.", undefined, [show(`g(x)=${terms([m, "x"], [b, ""])}`)]),
      ]);
    const s2 = S("An welcher Stelle x erreicht dein gerades Stück den Boden?",
      [line("x = ", num(z, [mr(s, "Unter dem Scheitel ist die Gerade schon unter dem Boden. Verfolge dein Stück bis zur x-Achse.", 1)].filter((v) => v.value !== z), { signed: true, width: 3 }))],
      "Am Boden ist die Höhe null. Wie weit muss man von Ü aus nach rechts, um die ganze Höhe zu verlieren?",
      `Von Ü aus geht es je Einheit nach rechts um ${fm(-m)} nach unten. Wie hoch liegt Ü?`,
      [
        wl("Höhe und Gefälle", `Ü liegt ${fm(y0)} hoch, die Gerade fällt je Einheit um ${fm(-m)}.`, undefined, [`${fm(y0)} : ${fm(-m)} = ${fm(w / 2)}`]),
        wl("Stelle", "Von Ü aus gehst du diese Strecke nach rechts.", undefined, [`x = ${fm(x0)} + ${fm(w / 2)} = ${fm(z)}`]),
        wl("Überraschung", `Das ist genau die Mitte zwischen Ü (bei x = ${fm(x0)}) und dem Scheitel (bei x = ${fm(s)}).`),
      ]);
    const s3 = S("Bei jeder Parabel dieser Art landet das gerade Stück in der Mitte, egal welche Zahl vor der Klammer steht. Warum?",
      [pickOne(rng, "Höhe und Gefälle in Ü wachsen beide mit derselben Zahl, also bleibt ihr Verhältnis gleich.", [
        ["Die Zahl vor der Klammer ändert nur die Höhe in Ü, das Gefälle der Parabel bleibt immer gleich.", "Leite die Parabel ab: Die Zahl vor der Klammer steht auch in der Steigung."],
        ["Die Zahl vor der Klammer schiebt die Parabel nur nach oben, ihre Form bleibt dabei gleich.", "Eine Zahl vor der Klammer streckt die Parabel. Verschieben würde eine Zahl, die addiert wird."],
      ])],
      "Schreibe mit der Zahl c vor der Klammer auf, wie hoch Ü liegt und wie steil es dort ist.",
      "Teile die Höhe in Ü durch das Gefälle. Was passiert mit c?",
      [wl("Allgemein", "Ist u der Abstand von Ü zum Scheitel, dann ist die Höhe c · u² und das Gefälle 2 · c · u.", undefined, ["(c · u²) : (2 · c · u) = u : 2"])]);
    return { intro, steps: [s0, s1, s2, s3] };
  }

  // Stufen 2 und 3: Berg f, Verbindungsstück g (Parabel) und Zielpunkt bzw. Zielgerade
  const g = retry(() => {
    const a1 = pick(rng, [0.25, 0.5, 1]), a2 = pick(rng, [0.5, 1]), w = randInt(rng, 2, 6), e = randInt(rng, 1, 3), p = randInt(rng, 1, 4), s = randInt(rng, -2, 1);
    const j = (a1 * w) / a2;
    if (!Number.isInteger(j) || j < 1 || j > 4 || p === j) return null;
    if (![a1 * w * w, a2 * j * j, a2 * p * p, 2 * a1 * w, 2 * a2 * p].every(Number.isInteger)) return null;
    const h = a1 * w * w + a2 * j * j + e;
    if (h > 20 || e + a2 * p * p > 20) return null;
    return { a1, a2, w, e, p, s, j, h };
  });
  const { a1, a2, w, e, p, s, j, h } = g;
  const x0 = s + w, d = x0 + j, x1 = d + p;
  const y0 = h - a1 * w * w, y1 = e + a2 * p * p, m0 = -2 * a1 * w, m1 = 2 * a2 * p;
  const fTerm = `${a1 === 1 ? "-" : `-${a1}`}${xm(s)}^2+${h}`;
  const gTerm = vertexTerm(a2, d, e);
  const lineTerm = terms([m1, "x"], [y1 - m1 * x1, ""]);
  const lineFn = `${m1}*x+${n_(y1 - m1 * x1)}`;
  const pic: Coord = {
    t: "coord", ...win(s - 3, x1 + 2, -2, Math.max(h, y1) + 2),
    graphs: [{ fn: `-${a1}*(x-${n_(s)})^2+${h}`, label: "f", domain: [s - 3, x0] }, ...(level === 3 ? [{ fn: lineFn, label: "h" }] : [])],
    points: [{ at: [x0, y0], label: "Ü", place: "ne" }, ...(level === 2 ? [{ at: [x1, y1] as [number, number], label: "Z", place: "nw" as const }] : [])],
  };
  const drawn: Content = { ...pic, draw: [{ gap: "curve", kind: "parabola", answer: { a: a2, d, e }, label: "g", snapY: Number.isInteger(a2) ? 1 : 0.5 }] };
  const gWorked: WorkedLine[] = [
    wl("Anschluss in Ü", "Ohne Sprung und ohne Knick heißt: gleiche Höhe und gleiche Steigung wie der Berg.", undefined, [`f(${fm(x0)}) = ${fm(y0)}`, `f′(${fm(x0)}) = ${fm(m0)}`]),
    wl("Ansatz", "So hat g in Ü schon die richtige Höhe und Steigung. Offen ist nur noch die Zahl k.", undefined, [`g(x) = ${fm(y0)} − ${fm(-m0)} · (x − ${pt(x0)}) + k · (x − ${pt(x0)})²`]),
  ];

  if (level === 2) {
    const intro = [text(`Eine Achterbahn folgt bis zum Punkt Ü dem Hügel f(x) = ${show(fTerm)}. Von Ü bis zum Punkt Z(${fm(x1)} | ${fm(y1)}) soll ein Stück einer zweiten Parabel g führen, ohne Knick in Ü.`)];
    const s0 = guess("Wo liegt der tiefste Punkt der Bahn zwischen Ü und Z?",
      ["Näher bei Ü als bei Z.", "Genau in der Mitte zwischen Ü und Z.", "Näher bei Z als bei Ü."], j < p ? 0 : 2, [pic]);
    const s1 = S("Baue das Stück: Setze den Scheitel und einen zweiten Punkt, sodass die Bahn ohne Knick durch Ü und Z führt.",
      [drawn],
      "Wie steil kommt der Wagen in Ü an? Die neue Parabel muss dort genauso steil sein und später Z treffen.",
      `Berechne f′(${fm(x0)}). Suche dann eine Parabel, die in Ü diese Steigung hat und durch Z geht.`,
      [...gWorked,
        wl("Ziel treffen", "Setze Z ein. Daraus folgt k.", undefined, [`${fm(y1)} = ${fm(y0)} − ${fm(-m0)} · ${fm(x1 - x0)} + k · ${fm(x1 - x0)}²`, `k = ${fm(a2)}`]),
        wl("Scheitelform", "Der Scheitel ist der tiefste Punkt.", undefined, [show(`g(x)=${gTerm}`)]),
      ]);
    const s2 = S("Gib die Gleichung deines Stücks an. Jede richtige Form zählt.",
      [text("g(x) = ", tf(gTerm, { vars: ["x"], powers: true }))],
      "Wo liegt der Scheitel deiner Parabel, und wie stark ist sie gestreckt?",
      "Nutze die Scheitelform. Den Streckfaktor bekommst du, wenn du den Punkt Z einsetzt.",
      [wl("Scheitel ablesen", "Der Scheitel deiner Parabel liegt im tiefsten Punkt.", undefined, [`S(${fm(d)} | ${fm(e)})`]),
        wl("Gleichung", "Mit dem Streckfaktor ergibt sich die Scheitelform.", undefined, [show(`g(x)=${gTerm}`)])]);
    const s3 = S("Warum genügt es nicht, dass das neue Stück durch Ü und Z geht?",
      [pickOne(rng, "Durch Ü und Z gehen viele Parabeln, nur eine davon hat in Ü die Steigung des Hügels.", [
        ["Durch Ü und Z geht genau eine Parabel, ihre Steigung in Ü passt aber meistens nicht dazu.", "Durch zwei Punkte sind Parabeln noch nicht festgelegt. Es gibt unendlich viele."],
        ["Die Parabel braucht in Z die Steigung 0. Sonst entsteht am anderen Ende Ü ein Knick.", "Die Steigung in Z spielt für den Übergang in Ü keine Rolle."],
      ])],
      "Eine Parabel hat drei freie Zahlen. Wie viele davon legen Ü und Z fest?",
      "Zähle die Bedingungen, die du benutzt hast: zwei Punkte und noch etwas.",
      [wl("Drei Bedingungen", "Eine Parabel braucht drei Bedingungen: Höhe in Ü, Steigung in Ü und den Punkt Z.")]);
    return { intro, steps: [s0, s1, s2, s3] };
  }

  const xi = (x0 + x1) / 2;
  const intro = [text(`Eine Achterbahn folgt bis zum Punkt Ü dem Hügel f(x) = ${show(fTerm)}. Weiter rechts steht schon die gerade Rampe h(x) = ${show(lineTerm)}. Ein Stück einer Parabel g soll beide ohne Knick verbinden.`)];
  const s0 = guess("Verlängere in Gedanken die Gerade und die Tangente in Ü, bis sie sich schneiden. Wo geht g dann in die Rampe über?",
    ["So weit rechts vom Schnittpunkt, wie Ü links davon liegt.", "Genau senkrecht unter oder über dem Schnittpunkt.", "Dort, wo die Rampe so hoch ist wie der Punkt Ü."], 0, [pic]);
  const s1 = S("Baue das Verbindungsstück: Setze Scheitel und zweiten Punkt. Die Parabel soll in Ü und an der Rampe ohne Knick anschließen.",
    [drawn],
    "An beiden Übergängen müssen Höhe und Steigung passen. Welche Steigung hat die Rampe, welche der Hügel in Ü?",
    `In Ü ist die Steigung ${fm(m0)}, an der Rampe ${fm(m1)}. Wo liegt der Scheitel, wenn sich die Steigung gleichmäßig ändert?`,
    [...gWorked,
      wl("Berühren", `g und h sollen nur eine gemeinsame Stelle haben. Dann hat die Gleichung g(x) = h(x) eine doppelte Lösung, und es folgt k = ${fm(a2)}.`, undefined, ["g(x) = h(x)"]),
      wl("Scheitelform", "Damit steht das Stück fest.", undefined, [show(`g(x)=${gTerm}`)]),
    ]);
  const s2 = S("An welcher Stelle geht dein Stück in die Rampe über?",
    [line("x = ", num(x1, [mr(xi, "Dort schneiden sich Rampe und Tangente. Die Parabel läuft an diesem Punkt noch vorbei.", 1)].filter((v) => v.value !== x1), { signed: true, width: 3 }))],
    "Am Übergang hat die Parabel dieselbe Steigung wie die Rampe.",
    "Setze die Ableitung deiner Parabel gleich der Steigung der Rampe.",
    [wl("Gleiche Steigung", "Die Ableitung von g ist gleich der Steigung der Rampe.", undefined, [`${fm(2 * a2)} · (x − ${pt(d)}) = ${fm(m1)}`, `x = ${fm(x1)}`]),
      wl("Schöne Regel", `Die Tangente in Ü und die Rampe schneiden sich bei x = ${fm(xi)}. Das ist genau die Mitte zwischen ${fm(x0)} und ${fm(x1)}.`)]);
  const s3 = S("Gib die Gleichung deines Stücks an. Jede richtige Form zählt.",
    [text("g(x) = ", tf(gTerm, { vars: ["x"], powers: true }))],
    "Wo liegt der Scheitel deiner Parabel, und wie stark ist sie gestreckt?",
    "Nutze die Scheitelform und prüfe deine Gleichung am Punkt Ü.",
    [wl("Gleichung", "Scheitel und Streckfaktor ergeben die Scheitelform.", undefined, [show(`g(x)=${gTerm}`)])]);
  return { intro, steps: [s0, s1, s2, s3] };
}

// ===========================================================================
// knobel-qschar-extrema [eA]: Für welche t gibt es Extrempunkte?

const REL = ["<", "≤", ">", "≥"];

function extrema(level: Level, rng: Rng) {
  const k = level === 2 ? pick(rng, [1, 2]) : pick(rng, [1, 2, -1, -2]);
  const c = level === 3 ? pick(rng, [-2, -1, 0, 1, 2]) : level === 2 ? pick(rng, [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]) : pick(rng, [-3, -2, -1, 0, 1, 2, 3]);
  const B = level === 1 ? 3 * k * k : level === 2 ? 3 * k : k * k;
  const fTex = level === 1
    ? `x^{3}${k < 0 ? "-" : "+"}${3 * Math.abs(k)}x^{2}+t\\,x`
    : level === 2 ? `x^{3}+t\\,x^{2}+${3 * k * k}x`
      : `3x^{4}${k < 0 ? "+" : "-"}${8 * Math.abs(k)}x^{3}+6t\\,x^{2}`;
  const tail = c === 0 ? "" : `${c < 0 ? "-" : "+"}${Math.abs(c)}`;
  const fn = level === 1 ? `x^3+${n_(3 * k)}*x^2+p*x+${n_(c)}` : level === 2 ? `x^3+p*x^2+${3 * k * k}*x+${n_(c)}` : `3*x^4+${n_(-8 * k)}*x^3+6*p*x^2+${n_(c)}`;
  const dTxt = level === 1 ? `3x² ${k < 0 ? "−" : "+"} ${6 * Math.abs(k)}x + t` : level === 2 ? `3x² + 2tx + ${3 * k * k}` : `12x³ ${k < 0 ? "+" : "−"} ${24 * Math.abs(k)}x² + 12tx`;
  const count = level === 3 ? "drei Extrempunkte" : "zwei Extrempunkte";
  const intro = [text(`Gegeben ist die Funktionenschar $f_t(x) = ${fTex}${tail}$ mit einer Zahl t. Je nach t hat der Graph unterschiedlich viele Extrempunkte.`)];

  const s0 = level === 1
    ? guess("Für welche t hat der Graph einen Hochpunkt und einen Tiefpunkt?", ["Nur für negative t.", "Auch für manche positive t, aber nicht für alle.", "Für jede Zahl t."], 1)
    : level === 2
      ? guess("Für welche t hat der Graph einen Hochpunkt und einen Tiefpunkt?", ["Nur für große positive t.", "Nur für t, die weit genug von 0 entfernt sind.", "Für jede Zahl t."], 1)
      : guess("Für welche t hat der Graph drei Extrempunkte?", ["Für alle t unter einer Grenze, vielleicht mit Ausnahmen.", "Für alle t über einer Grenze.", "Für jede Zahl t."], 0);

  // Fenster um die Stelle, an der sich Hoch- und Tiefpunkt an der Grenze treffen
  let window: ReturnType<typeof win>;
  if (level === 1) { const cy = c - k * k * k; window = win(-k - 4, -k + 4, cy - 18, cy + 18); }
  else if (level === 2) { window = win(-k - 4, k + 4, c - k * k * k - 10, c + k * k * k + 10); }
  else {
    const far = Math.abs(k) === 1 ? 3 : 4;
    window = win(k > 0 ? -2 : -far, k > 0 ? far : 2, c - (Math.abs(k) === 1 ? 4 : 8), c + (Math.abs(k) === 1 ? 10 : 24));
  }
  const slider = (instruction: string, answer: number, start: number, min: number, max: number, hintLow: string, hintHigh: string, worked: WorkedLine[]) =>
    S(instruction, [{ t: "coord", ...window, sliders: [{
      gap: "slider", fn, label: "t", graphLabel: "f", start, answer, min, max, step: level === 3 ? 0.5 : 1, tolerance: level === 3 ? 0.5 : 1, hintHigh, hintLow,
    }] }],
    "Bewege den Regler langsam und beobachte den Graphen. Wann werden die Buckel flach?",
    "An der Grenze hat der Graph für einen Moment eine waagerechte Stelle ohne Buckel.", worked);
  const watch = wl("Beobachten", "Die Buckel werden immer kleiner, bis sie in einer waagerechten Stelle verschwinden.");
  const border = (v: number) => wl("Grenze", `Das passiert bei t = ${fm(v)}. Ob der Grenzwert selbst noch dazugehört, zeigt erst die Rechnung.`);
  const sliderSteps = level === 1
    ? [slider("Finde die Grenze: Stelle den Regler so ein, dass Hochpunkt und Tiefpunkt gerade miteinander verschmelzen.", B, B - 6, B - 9, B + 5,
      "Hier sind die Buckel noch deutlich zu sehen.", "Hier ist die Kurve schon ohne Buckel, und das mit Abstand zur Grenze.", [watch, border(B)])]
    : level === 2
      ? [slider("Schiebe von t = 0 nach rechts. Stelle den Regler auf die Grenze, an der Buckel entstehen.", B, 0, 0, B + 5,
        "Die Grenze liegt weiter rechts.", "Hier sind die Buckel schon deutlich zu sehen.", [watch, border(B)]),
      S("Der Regler zeigt nur positive t. Sage voraus: Wo liegt die Grenze bei den negativen t, und warum?",
        [line("Zweite Grenze: t = ", num(-B, [mr(0, "Setze eine kleine negative Zahl für t ein. Hat die Ableitung dann zwei Nullstellen?", 1)], { signed: true, width: 3 })),
          pickOne(rng, "In der Bedingung für zwei Nullstellen steht t², und das ist für t und −t gleich groß.", [
            ["Für negative t biegt t · x² den Graphen nach unten, deshalb entstehen die Buckel schon früher.", "Ersetze in der Bedingung für zwei Nullstellen t durch −t. Ändert sich etwas?"],
            ["Für negative t ist die Ableitung an jeder Stelle positiv, deshalb gibt es dort keine zweite Grenze.", "Setze eine große negative Zahl für t ein und rechne die Zahl unter der Wurzel aus."],
          ])],
        "Schreibe auf, wann $f_t'(x) = 0$ zwei Lösungen hat. Was passiert, wenn du t durch −t ersetzt?",
        "Unter der Wurzel kommt t nur als Quadrat vor.",
        [wl("Symmetrie", "In der Bedingung steht nur t². Deshalb verhalten sich t und −t gleich.", undefined, [`4t² − ${36 * k * k} > 0`]),
          wl("Zweite Grenze", `Sie liegt bei t = ${fm(-B)}.`)]),
      S("An welcher Stelle x entstehen die Buckel? Schau bei beiden Grenzen nach.",
        [line(`Bei t = ${fm(B)} an der Stelle x = `, num(-k, [mr(k, "Prüfe das Vorzeichen: Setze die Grenze in die Ableitung ein.", 0)], { signed: true, width: 3 })),
          line(`Bei t = ${fm(-B)} an der Stelle x = `, num(k, [mr(-k, "Prüfe das Vorzeichen: Setze die Grenze in die Ableitung ein.", 1)], { signed: true, width: 3 }))],
        "An der Grenze hat die Ableitung genau eine Nullstelle. Wo ist sie?",
        "Setze die Grenze für t in $f_t'$ ein und schreibe die Ableitung als Quadrat.",
        [wl("Positive Grenze", "Die Ableitung ist ein Quadrat.", undefined, [`f_t′(x) = 3 · (x + ${k})²`, `x = ${fm(-k)}`]),
          wl("Negative Grenze", "Auch hier ist sie ein Quadrat.", undefined, [`f_t′(x) = 3 · (x − ${k})²`, `x = ${fm(k)}`])])]
      : [slider("Am Start gibt es nur einen Extrempunkt. Schiebe nach links, bis gerade neue Buckel entstehen wollen. Stelle den Regler auf diese Grenze.", B, B + 4, -2, B + 5,
        "Hier bist du schon ein Stück über die Grenze hinaus.", "Hier gibt es noch klar nur einen Extrempunkt.", [watch, border(B)]),
      S("An welcher Stelle x entstehen an dieser Grenze die neuen Buckel?",
        [line("x = ", num(k, [mr(0, "Dort liegt schon vorher ein Extrempunkt. Gesucht ist die andere Stelle.", 1), mr(-k, "Prüfe das Vorzeichen: Setze die Grenze in die Ableitung ein.", 1)], { signed: true, width: 3 }))],
        "Setze die Grenze für t in $f_t'$ ein. Welche Nullstelle kommt doppelt vor?",
        "Klammere 12x aus. Die Klammer lässt sich als Quadrat schreiben.",
        [wl("Grenze einsetzen", "Die Klammer wird zu einem Quadrat.", undefined, [`f_t′(x) = 12x · (x ${k < 0 ? "+" : "−"} ${Math.abs(k)})²`]),
          wl("Stelle", `Die doppelte Nullstelle liegt bei x = ${fm(k)}. Daneben entstehen die Buckel.`)])];

  const rel = (answer: number) => ({
    gap: "select" as const, options: REL, answer,
    mistakes: REL.map((_, i) => ({ option: i, message: i === answer + 1 ? "Prüfe t genau auf der Grenze: Wechselt $f_t'$ dort das Vorzeichen?" : "Setze eine Zahl aus diesem Bereich für t ein und prüfe, wie viele Extrempunkte es gibt." })).filter((x) => x.option !== answer),
  });
  const gap = (v: number, wrongs: ReturnType<typeof mr>[] = []) => num(v, wrongs.filter((x) => x.value !== v), { signed: true, width: 3 });
  const allWorked: WorkedLine[] = [
    wl("Ableitung", "Extrempunkte sind Nullstellen von $f_t'$ mit Vorzeichenwechsel.", undefined, [`f_t′(x) = ${dTxt}`]),
    ...(level === 3
      ? [wl("Ausklammern", "x = 0 ist immer eine Nullstelle. Die Klammer braucht zwei weitere Lösungen.", undefined, [`12x · (x² ${k < 0 ? "+" : "−"} ${2 * Math.abs(k)}x + t) = 0`]),
        wl("Klammer", "Zwei Lösungen gibt es, wenn die Zahl unter der Wurzel positiv ist.", undefined, [`${k * k} − t > 0`]),
        wl("Ausnahme", "Für t = 0 ist eine dieser Lösungen selbst 0. Dann gibt es nur einen Extrempunkt.")]
      : [wl("Zwei Lösungen", "Die quadratische Gleichung braucht zwei verschiedene Lösungen, also eine positive Zahl unter der Wurzel.", undefined,
        [level === 1 ? `${36 * k * k} − 12t > 0` : `4t² − ${36 * k * k} > 0`])]),
  ];
  const s2 = S(`Jetzt genau: Für welche Zahlen t insgesamt hat $f_t$ ${count}?${level === 2 ? " Die kleinere Grenze zuerst." : ""}`,
    [level === 1 ? line("Alle t mit t ", rel(0), " ", gap(B))
      : level === 2 ? line("Alle t mit t ", rel(0), " ", gap(-B, [mr(B, "Die kleinere Grenze ist negativ. Prüfe auch negative t.", 2)]), " oder t ", rel(2), " ", gap(B))
        : line("Alle t mit t ", rel(0), " ", gap(B), ", aber nicht t = ", gap(0))],
    level === 3 ? "Klammere aus $f_t'$ so viel wie möglich aus. Wann hat die Klammer zwei Lösungen, die beide nicht 0 sind?" : "Die Ableitung ist quadratisch in x. Wann hat sie zwei verschiedene Nullstellen?",
    level === 3 ? "Löse die Klammer mit der Lösungsformel und prüfe, wann eine Lösung genau 0 wird." : "Schau auf die Zahl unter der Wurzel in der Lösungsformel.",
    allWorked);
  const s3 = level === 3
    ? S("Warum bildet t = 0 eine Ausnahme?",
      [pickOne(rng, "Eine Lösung der Klammer fällt auf 0: Dort wechselt $f_t'$ das Vorzeichen nicht.", [
        ["Dann verschwindet x² aus $f_t$, und ohne x² gibt es nie mehr als einen Extrempunkt.", "Nicht das x² in $f_t$ entscheidet, sondern die Nullstellen von $f_t'$. Setze t = 0 ein."],
        ["Dann ist $f_t'$ an der Stelle 0 von 0 verschieden. Deshalb fehlt dort ein Extrempunkt.", "Setze x = 0 in $f_t'$ ein. Was kommt für jedes t heraus?"],
      ])],
      "Welche Lösungen hat $f_t'(x) = 0$ für t = 0? Zähle auch doppelte.",
      "Setze t = 0 in $f_t'$ ein und klammere aus.",
      [wl("t = 0", "Die Ableitung hat bei 0 eine doppelte Nullstelle, dort gibt es keinen Vorzeichenwechsel.", undefined, [`f_0′(x) = 12x² · (x ${k < 0 ? "+" : "−"} ${2 * Math.abs(k)})`])])
    : S(`Warum gehört t = ${fm(B)} selbst nicht dazu?`,
      [pickOne(rng, "$f_t'$ hat dort eine doppelte Nullstelle und wechselt das Vorzeichen nicht.", [
        ["$f_t'$ hat dort gar keine Nullstelle und bleibt deshalb an jeder Stelle positiv.", "Setze die Grenze ein: Die Ableitung hat noch eine Nullstelle."],
        ["$f_t''$ wird dort an einer Stelle 0. Dann kann es nirgends Extrempunkte geben.", "f″(x) = 0 verbietet kein Extremum: x⁴ hat bei 0 einen Tiefpunkt."],
      ])],
      "Setze die Grenze für t in $f_t'$ ein. Wie viele Lösungen hat die Gleichung?",
      "Versuche, die Ableitung als Quadrat zu schreiben.",
      [wl("An der Grenze", "Die Ableitung ist ein Quadrat und wird nie negativ.", undefined, [level === 1 ? `f_t′(x) = 3 · (x ${k < 0 ? "−" : "+"} ${Math.abs(k)})²` : `f_t′(x) = 3 · (x + ${k})²`])]);
  if (level !== 1) return { intro, steps: [s0, ...sliderSteps, s2, s3] };
  const s4 = S("Hochpunkt und Tiefpunkt wandern mit t. Welche Stelle x liegt trotzdem für jedes passende t genau in der Mitte zwischen ihnen?",
    [line("x = ", num(-k, [mr(k, "Prüfe das Vorzeichen: Setze ein passendes t ein und suche beide Stellen.", 1)], { signed: true, width: 3 }))],
    "Schreibe die beiden Nullstellen von $f_t'$ mit der Lösungsformel auf. Was steht vor der Wurzel?",
    "Die Mitte zweier Zahlen ist ihr Mittelwert. Was passiert dabei mit der Wurzel?",
    [wl("Lösungsformel", "Die beiden Stellen liegen gleich weit links und rechts von derselben Zahl. Nur der Abstand hängt von t ab.", undefined, [`x = ${fm(-k)} ± √(${k * k} − t : 3)`]),
      wl("Mitte", `Beim Mitteln fällt die Wurzel weg. Die Mitte liegt immer bei x = ${fm(-k)}.`)]);
  return { intro, steps: [s0, ...sliderSteps, s2, s3, s4] };
}

// ===========================================================================
// knobel-qschar-ortskurve [eA]: Alle Hochpunkte auf einer Kurve

/** Feuerwerk: Parabeln mit Gipfeln */
const fireworks = (gipfel: [number, number][], x0: number, x1: number, y0: number, y1: number): Coord => ({
  t: "coord", ...win(x0, x1, y0, y1),
  graphs: gipfel.map(([gx, gy]) => ({ fn: `-(x-${n_(gx)})^2+${n_(gy)}` })),
  dots: gipfel,
});

function ortskurve(level: Level, rng: Rng) {
  if (level === 3) {
    const g3 = retry(() => {
      const p = pick(rng, [2, 3]), m = pick(rng, [-2, -1, 1, 2]), r = pick(rng, [-2, -1, 1, 2, 3, 4]);
      const [a, b] = shuffle(rng, [-2, -1, 0, 1, 2]).slice(0, 2).sort((u, v) => u - v);
      const [t1, t2] = shuffle(rng, [-2, -1, 0, 1, 2]).slice(0, 2).sort((u, v) => u - v);
      if ((p * (t1 + t2) - m) % 2 !== 0) return null;
      const z = (p * (t1 + t2) - m) / 2, yz = p * p * t1 * t2 + r - z * z;
      if (Math.abs(z) > 7 || yz < -24 || yz > 20) return null;
      if ((z === p * a && yz === m * z + r) || (z === p * b && yz === m * z + r)) return null;
      return { p, m, r, a, b, t1, t2, z, yz };
    });
    const { p, m, r, a, b, t1, t2, z, yz } = g3;
    const gAt = (x: number) => m * x + r;
    const xP = p * a, xQ = p * b;
    const qTerm = terms([m * p, "t"], [r, ""]);
    const xs = [xP, xQ, z, 0], ys = [gAt(xP), gAt(xQ), yz, 0];
    const pic: Coord = {
      t: "coord", ...win(Math.min(...xs) - 2, Math.max(...xs) + 2, Math.min(...ys) - 3, Math.max(...ys) + 3),
      points: [{ at: [xP, gAt(xP)], label: "P" }, { at: [xQ, gAt(xQ)], label: "Q" }, { at: [z, yz], label: "Z" }],
    };
    const intro = [text(`Du programmierst ein Feuerwerk. Rakete t fliegt auf der Bahn $f_t(x) = -(x - ${p}t)^{2} + q(t)$. Die Gipfel aller Raketen sollen auf der Geraden durch P(${fm(xP)} | ${fm(gAt(xP))}) und Q(${fm(xQ)} | ${fm(gAt(xQ))}) liegen. Außerdem hängt ein Ballon im Punkt Z(${fm(z)} | ${fm(yz)}).`), pic];
    const s0 = guess("Wie muss q(t) von t abhängen, damit alle Gipfel auf einer Geraden liegen?",
      ["Linear, ohne t².", "Quadratisch, mit t².", "Gar nicht: q(t) ist immer dieselbe Zahl."], 0);
    const s1 = S("Wie muss q(t) lauten, damit jeder Gipfel auf der Geraden durch P und Q liegt?",
      [text("q(t) = ", tf(qTerm, { vars: ["t"], powers: true, mistakes: [
        { term: terms([m, "t"], [r, ""]), message: "Der Gipfel von Rakete t liegt nicht an der Stelle t. Wo liegt er?", why: "Die Stelle des Gipfels steht in der Klammer.", next: "Lies die x-Koordinate des Gipfels aus der Klammer ab.", row: 1 },
      ].filter((x) => x.term !== qTerm) }))],
      "Bestimme zuerst die Gerade durch P und Q. Wo liegt der Gipfel von Rakete t?",
      "Die x-Koordinate des Gipfels steht in der Klammer. Die Höhe liefert die Gerade an dieser Stelle.",
      [wl("Gerade", "Aus P und Q folgen Steigung und Achsenabschnitt.", undefined, [show(`g(x)=${terms([m, "x"], [r, ""])}`)]),
        wl("Auf der Geraden", "Die Höhe q(t) ist g an der Stelle des Gipfels.", undefined, [`q(t) = g(${p}t) = ${show(qTerm)}`])]);
    const s2 = S("Welche Rakete hat ihren Gipfel genau in P, welche in Q?",
      [line("In P: t = ", num(a, a === 0 ? [] : [mr(xP, "Das ist die Stelle. Gesucht ist die Nummer der Rakete.", 0)].filter((x) => x.value !== a), { signed: true, width: 3 })),
        line("In Q: t = ", num(b, b === 0 ? [] : [mr(xQ, "Das ist die Stelle. Gesucht ist die Nummer der Rakete.", 0)].filter((x) => x.value !== b), { signed: true, width: 3 }))],
      "Der Gipfel liegt dort, wo die Klammer null ist.",
      "Setze die x-Koordinate des Punktes gleich der Stelle des Gipfels und löse nach t auf.",
      [wl("Raketen", "Die Klammer wird null.", undefined, [`${p}t = ${fm(xP)}, also t = ${fm(a)}`, `${p}t = ${fm(xQ)}, also t = ${fm(b)}`])]);
    const s3 = guess("Wie viele Raketen fliegen durch den Ballon in Z?", ["Höchstens eine.", "Zwei verschiedene.", "Unendlich viele."], 1);
    const acc = `x = ${t1} or x = ${t2}`;
    const gapT = (v: number) => num(v, [], { accept: acc, distinct: "tz", acceptMessage: "Diese Rakete fliegt am Ballon vorbei. Setze Z in ihre Bahn ein.", signed: true, width: 3 });
    const s4 = S("Welche Raketen fliegen durch Z?",
      [line("t = ", gapT(t1), "   und   t = ", gapT(t2))],
      "Der Ballon muss nicht im Gipfel getroffen werden. Setze seine Koordinaten in die Bahn ein. Was ist jetzt unbekannt?",
      "Setze x und y von Z ein. Es entsteht eine quadratische Gleichung in t.",
      [wl("Einsetzen", "Der Punkt Z liegt auf der Bahn, unbekannt ist t.", undefined, [`${fm(yz)} = −(${fm(z)} − ${p}t)² + ${show(qTerm)}`]),
        wl("Lösen", "Die quadratische Gleichung hat zwei Lösungen: Zwei Raketen treffen den Ballon.", undefined, [`t = ${fm(t1)} oder t = ${fm(t2)}`])]);
    return { intro, steps: [s0, s1, s2, s3, s4] };
  }

  // Bahnen −x² + 2ktx + …: Gipfel bei x = kt, Ortskurve y = A(x + j)² + e mit A ungleich 1
  const [k, A] = pick(rng, [[2, 0.5], [-1, 2]] as [number, number][]);
  const j = k === 2 ? pick(rng, [-2, 0, 2]) : pick(rng, [-2, -1, 0, 1, 2]);
  const e = pick(rng, [-3, -2, -1, 0, 1, 2, 3]);
  const B = 2 * A * j, r = A * j * j + e, q = B * k, c2 = (A - 1) * k * k;
  const side = pick(rng, [1, -1]);
  // nur Raketen auf einer Seite des tiefsten Gipfels, der Scheitel der Ortskurve ist nie zu sehen
  const shown = [1, 2, 3].map((i) => -j + side * i * Math.abs(k));
  const gipfel = shown.map((x) => [x, A * (x + j) * (x + j) + e] as [number, number]);
  const ts = shown.map((x) => x / k).sort((a, b) => a - b);
  const part = (v: number, body: string) => (v === 0 ? "" : `${v < 0 ? "-" : "+"}${Math.abs(v) === 1 && body ? "" : Math.abs(v)}${body}`);
  const fTex = `-x^{2}${part(2 * k, "t\\,x")}${part(c2, "t^{2}")}${part(q, "t")}${part(r, "")}`;
  const orts = terms([A, "x^2"], [B, "x"], [r, ""]);
  const heightT = show(terms([A * k * k, "t^2"], [q, "t"], [r, ""]));
  const xs = [-j, ...shown];
  const pic = fireworks(gipfel, Math.min(...xs) - 3, Math.max(...xs) + 3, e - 4, Math.max(...gipfel.map((g) => g[1])) + 2);
  const intro = [text(`Ein Feuerwerk: Jede Rakete fliegt auf der Bahn $f_t(x) = ${fTex}$. Das Bild zeigt nur die Bahnen für t = ${fm(ts[0])}, ${fm(ts[1])} und ${fm(ts[2])} mit ihren Gipfeln.`)];
  const s0 = guess("Auf welcher Kurve liegen die Gipfel aller Raketen?",
    ["Auf einer Geraden.", "Auf einer Parabel, die nach oben geöffnet ist.", "Auf einer Parabel, die wie die Bahnen nach unten geöffnet ist."], 1, [pic]);
  const peakWorked = [
    wl("Gipfel", "Die Ableitung ist null.", undefined, [`−2x ${k < 0 ? "−" : "+"} ${2 * Math.abs(k)}t = 0`, `x = ${k < 0 ? "−t" : "2t"}`]),
    wl("Höhe", "Setze diese Stelle in $f_t$ ein.", undefined, [`y = ${heightT}`]),
    wl("Ohne t", `Ersetze t durch ${k < 0 ? "−x" : "x : 2"}.`, undefined, [`y = ${show(orts)}`]),
  ];
  const s1 = S("Zeichne die Kurve, auf der alle Gipfel liegen: Setze ihren Scheitel und einen zweiten Punkt.",
    [{ ...pic, draw: [{ gap: "curve", kind: "parabola", answer: { a: A, d: -j, e }, label: "k", snapY: Number.isInteger(A) ? 1 : 0.5 }] }],
    "Drei Gipfel allein zeigen die Kurve schwer. Wo liegt der Gipfel von Rakete t, für jedes t?",
    "Löse $f_t'(x) = 0$ und setze die Stelle in $f_t$ ein. Suche dann den Scheitel der Kurve.",
    [...peakWorked, wl("Scheitel", "Die Scheitelform zeigt den tiefsten Punkt der Kurve.", undefined, [show(`y = ${vertexTerm(A, -j, e)}`), `S(${fm(-j)} | ${fm(e)})`])]);
  const s2 = S("Gib die Gleichung dieser Kurve an. Sie enthält kein t.",
    [text("y = ", tf(orts, { vars: ["x"], powers: true }))],
    "Wo liegt der Gipfel von Rakete t? Schreibe x und y mit t auf und wirf t dann hinaus.",
    "Bestimme x mit $f_t'(x) = 0$, setze ein und ersetze t durch einen Ausdruck mit x.",
    peakWorked);
  let s3: ReturnType<typeof S>;
  if (level === 1) {
    const t = pick(rng, [10, 20]) * pick(rng, [1, -1]);
    const x = k * t, y = A * x * x + B * x + r;
    s3 = S(`Rakete ${fm(t)} ist weit außerhalb des Bildes. Wo liegt ihr Gipfel?`,
      [line("x = ", num(x, [mr(t, "Das ist die Nummer der Rakete. Ihr Gipfel liegt an einer anderen Stelle.", 0)], { signed: true, width: 4 })),
        line("Höhe = ", num(y, [], { signed: true, width: 4 }))],
      "Du musst nichts zeichnen. An welcher Stelle liegt der Gipfel von Rakete t?",
      "Bestimme zuerst die Stelle aus der Nummer. Die Höhe liefert die Gleichung deiner Kurve.",
      [wl("Stelle", "Die Stelle des Gipfels folgt aus der Nummer.", undefined, [`x = ${k} · ${pt(t)} = ${fm(x)}`]),
        wl("Höhe", "Der Gipfel liegt auf der Kurve aller Gipfel.", undefined, [`y = ${fm(A)} · ${pt(x)}²${B === 0 ? "" : ` ${B < 0 ? "−" : "+"} ${fm(Math.abs(B))} · ${pt(x)}`}${r === 0 ? "" : ` ${r < 0 ? "−" : "+"} ${fm(Math.abs(r))}`}`, `y = ${fm(y)}`])]);
  } else {
    // zweite Schar mit anderem Tempo, die dieselbe Gipfelkurve haben soll
    const m2 = pick(rng, k === 2 ? [4, -2] : [1, 2, -2]);
    const c = (A - 1) * m2 * m2, d2 = B * m2;
    const hTex = `-x^{2}${part(2 * m2, "s\\,x")}+u\\,s^{2}+v\\,s${part(r, "")}`;
    s3 = S(`Ein zweites Feuerwerk fliegt auf den Bahnen $h_s(x) = ${hTex}$. Welche Zahlen u und v braucht es, damit seine Gipfel auf derselben Kurve liegen?`,
      [line("u = ", num(c, [mr(A * m2 * m2, "Das ist die Zahl vor s² in der Gipfelhöhe. Beim Einsetzen der Gipfelstelle in die Bahn kommt noch etwas dazu.", 0)].filter((x) => x.value !== c), { signed: true, width: 4 })),
        line("v = ", num(d2, d2 === 0 ? [] : [mr(B, "Die Stelle des Gipfels hängt von der Nummer s ab. Setze sie in deine Kurve ein.", 1)].filter((x) => x.value !== d2), { signed: true, width: 4 }))],
      "Wo liegt der Gipfel von Rakete s des zweiten Feuerwerks? Wie hoch muss er dort sein?",
      "Berechne die Gipfelhöhe einmal aus der Bahn und einmal aus deiner Kurve. Vergleiche die Zahlen vor s² und vor s.",
      [wl("Gipfelstelle", "Die Ableitung ist null.", undefined, [m2 === 1 ? "x = s" : `x = ${m2} · s`]),
        wl("Höhe aus der Bahn", "Setze die Stelle ein.", undefined, [`y = ${show(terms([m2 * m2, "s^2"]))} + u · s² + v · s${r === 0 ? "" : ` ${r < 0 ? "−" : "+"} ${Math.abs(r)}`}`]),
        wl("Höhe aus der Kurve", "Der Gipfel soll auf deiner Kurve liegen.", undefined, [`y = ${show(terms([A * m2 * m2, "s^2"], [d2, "s"], [r, ""]))}`]),
        wl("Vergleich", "Beide Höhen stimmen für jedes s überein.", undefined, [`u = ${fm(c)}`, `v = ${fm(d2)}`])]);
    const n = pick(rng, [2, 3]) * pick(rng, [1, -1]);
    const tA = m2 * n, sB = k * n;
    const s4 = S(`Rakete t = ${fm(tA)} des ersten Feuerwerks und eine Rakete s des zweiten haben denselben Gipfel. Welche Nummer s ist das?`,
      [line("s = ", num(sB, [mr(tA, "Gleiche Nummer heißt nicht gleicher Gipfel. Wo liegt der Gipfel dieser Rakete?", 0)].filter((x) => x.value !== sB), { signed: true, width: 4 }))],
      "Beide Gipfel liegen auf derselben Kurve. Was muss dann gleich sein?",
      "Berechne die Gipfelstelle der ersten Rakete. Welche Nummer s hat dort ihren Gipfel?",
      [wl("Erste Rakete", "Ihre Gipfelstelle folgt aus der Nummer.", undefined, [`x = ${k} · ${pt(tA)} = ${fm(k * tA)}`]),
        wl("Zweite Rakete", "Sie braucht dieselbe Stelle.", undefined, [`${m2} · s = ${fm(k * tA)}`, `s = ${fm(sB)}`])]);
    return { intro, steps: [s0, s1, s2, s3, s4] };
  }
  return { intro, steps: [s0, s1, s2, s3] };
}

// ===========================================================================
// knobel-qschar-residuen: Welche Gerade lügt?

const QUAD = [7, 1, -3, -5, -5, -3, 1, 7];
const WAVE = [-7, 5, 7, 3, -3, -7, -5, 7];
const XS = [1, 2, 3, 4, 5, 6, 7, 8];

/** große Abweichungen ohne Muster (Zehntel), Summe 0 und Summe x · e = 0: die Regressionsgerade ändert sich nicht */
function noise(rng: Rng): number[] {
  return retry(() => {
    const es = Array.from({ length: 6 }, () => pick(rng, [-1, 1]) * randInt(rng, 6, 20));
    const s0 = es.reduce((a, b) => a + b, 0), s1 = es.reduce((a, b, i) => a + b * (i + 1), 0);
    const e8 = 7 * s0 - s1, e7 = -s0 - e8;
    const all = [...es, e7, e8];
    if (Math.abs(e7) > 20 || Math.abs(e8) > 20 || all.some((v) => Math.abs(v) < 3)) return null;
    if (Math.max(...all.map(Math.abs)) < 16 || all.reduce((a, v) => a + Math.abs(v), 0) < 90) return null;
    const changes = all.slice(1).filter((v, i) => v > 0 !== all[i] > 0).length;
    if (changes < 3) return null;
    // kein versteckter Bogen und keine Welle
    const corr = (pat: number[]) => Math.abs(all.reduce((a, v, i) => a + v * pat[i], 0)) / Math.sqrt(all.reduce((a, v) => a + v * v, 0) * pat.reduce((a, v) => a + v * v, 0));
    return corr(QUAD) < 0.4 && corr(WAVE) < 0.4 ? all : null;
  });
}

function residuen(level: Level, rng: Rng) {
  const sign = pick(rng, [1, -1]);
  const patterns = [
    { kind: "bogen", e: QUAD.map((v) => v * sign) },
    { kind: "wild", e: noise(rng) },
    level === 1 ? { kind: "bogen", e: QUAD.map((v) => -v * sign) } : { kind: "welle", e: WAVE.map((v) => v * sign) },
  ];
  const order = shuffle(rng, [0, 1, 2]);
  const sets = order.map((k, i) => {
    const m = pick(rng, [0.5, 1]), b = pick(rng, [3, 4]);
    // Stufe 3: Muster-Reihen mal klein, mal doppelt so groß (dann braucht ihr Plot dieselbe Achse wie die ungeordnete Reihe)
    const factor = level === 3 && patterns[k].kind !== "wild" ? pick(rng, [1, 2]) : 1;
    const e = patterns[k].e.map((v) => (v * factor) / 10);
    const ys = XS.map((x, n) => Math.round((m * x + b + e[n]) * 10) / 10);
    return { name: "ABC"[i], kind: patterns[k].kind, m, b, e, ys };
  });
  const lineTxt = (s: { m: number; b: number }) => `y = ${s.m === 1 ? "" : fm(s.m)}x + ${s.b}`;
  const scatter: Content = { t: "figrow", cols: 3, phoneCols: 1, items: sets.map((s) => ({
    label: `Messreihe ${s.name}`,
    content: { t: "coord", xMin: 0, xMax: 9, yMin: 0, yMax: 15, yLabelEvery: 5, graphs: [{ fn: `${s.m}*x+${s.b}` }], dots: XS.map((x, n) => [x, s.ys[n]] as [number, number]) },
  })) };
  const plotOrder = retry(() => { const o = shuffle(rng, [0, 1, 2]); return o.some((v, i) => v !== i) ? o : null; });
  const plots: Content = { t: "figrow", cols: 3, phoneCols: 1, items: plotOrder.map((si, i) => {
    const s = sets[si];
    // Stufe 3: jeder Plot richtet seinen Maßstab nach den eigenen Werten, auch winzige Abweichungen füllen das Bild
    const fine = level === 3 && s.e.every((v) => Math.abs(v) <= 0.8);
    const lim = fine ? 0.8 : 2.5, step = fine ? 0.2 : 0.5;
    return { label: `Plot ${i + 1}`, content: { t: "coord", xMin: 0, xMax: 9, yMin: -lim, yMax: lim, yStep: step, yLabelEvery: fine ? 0.4 : 1, dots: XS.map((x, n) => [x, s.e[n]] as [number, number]), hlines: [{ y: 0, solid: true }] } };
  }) };
  const intro = [text("Drei Messreihen, drei Regressionsgeraden. Eine davon beschreibt ihre Daten brauchbar, die anderen täuschen."), scatter,
    tab(["x", ...XS.map(String)], sets.map((s) => [`y in ${s.name}`, ...s.ys.map((v) => fm(v))])),
    text(`Die Geraden sind: A mit ${lineTxt(sets[0])}, B mit ${lineTxt(sets[1])}, C mit ${lineTxt(sets[2])}.`)];
  const good = sets.findIndex((s) => s.kind === "wild");
  const names = ["Messreihe A", "Messreihe B", "Messreihe C"];
  const s0 = guess("Welche Gerade passt am besten zu ihren Daten? Schau nur auf die Bilder oben.", names, good);

  // abgefragte Reihen zufällig aus allen drei, damit die Auswahl nichts verrät
  const calc = shuffle(rng, [0, 1, 2]).slice(0, level === 1 ? 1 : 2).sort((a, b) => a - b).map((i) => sets[i]);
  const rows = calc.map((s) => {
    const x = pick(rng, [1, 2, 4, 7, 8]);
    const soll = s.m * x + s.b;
    const res = Math.round((s.ys[x - 1] - soll) * 10) / 10;
    return { s, x, soll, res };
  });
  const s1 = S(`Berechne ${rows.length === 1 ? "ein Residuum" : "zwei Residuen"}: Messwert minus Wert der Geraden.`,
    rows.map(({ s, x, res }) => line(`Messreihe ${s.name} bei x = ${x}: `, num(res, [mr(-res, "Prüfe das Vorzeichen. Es ist Messwert minus Wert der Geraden.", 0)], { signed: true, decimal: true, width: 4 }))),
    "Setze x in die Gleichung der passenden Geraden ein und vergleiche mit dem Messwert aus der Tabelle.",
    "Berechne zuerst den Wert der Geraden an der Stelle. Ziehe ihn dann vom Messwert ab.",
    rows.map(({ s, x, soll, res }) => wl(`Messreihe ${s.name}`, "Das Residuum ist Messwert minus Wert der Geraden.", undefined, [`${fm(s.ys[x - 1])} − ${fm(soll)} = ${fm(res)}`])));
  const s2 = S(`Welcher Residuenplot gehört zu welcher Messreihe?${level === 3 ? " Achte auf die Achsen." : ""}`,
    [plots, ...sets.map((s, i) => line(`Messreihe ${s.name} gehört zu `, {
      gap: "select", options: ["Plot 1", "Plot 2", "Plot 3"], answer: plotOrder.indexOf(i),
      mistakes: [0, 1, 2].filter((o) => o !== plotOrder.indexOf(i)).map((o) => ({ option: o, message: `Vergleiche bei Messreihe ${s.name} für jedes x: Liegt der Punkt über oder unter der Geraden?` })),
    }))],
    "Ein Residuum ist positiv, wenn der Messpunkt über der Geraden liegt. Geh die x-Werte von links nach rechts durch.",
    "Notiere für eine Messreihe die Vorzeichen in einer Reihe und suche den Plot mit derselben Reihe.",
    [wl("Zuordnen", "Punkt über der Geraden heißt positives Residuum, Punkt darunter heißt negatives Residuum.", undefined, sets.map((s, i) => `Messreihe ${s.name}: Plot ${plotOrder.indexOf(i) + 1}`))]);
  const s3 = S("Welche Gerade ist wirklich ein brauchbares Modell?",
    [pickOne(rng, names[good], names.filter((_, i) => i !== good).map((n) => [n, "Sieh dir den Residuenplot an: Kannst du die Punkte mit einer glatten Kurve verbinden?"] as [string, string]))],
    "Ein gutes Modell lässt nur Zufall übrig. Welcher Plot sieht zufällig aus?",
    "Ordne jedem Plot ein Wort zu: Bogen, Welle oder ungeordnet.",
    [wl("Muster", "Zeigen die Residuen einen Bogen oder eine Welle, hat die Gerade etwas übersehen. Die Größe ist dabei zweitrangig.")]);
  const s4 = S("Warum ist gerade diese Gerade brauchbar?",
    [pickOne(rng, "Ihre Residuen sind zwar groß, streuen aber ohne erkennbares Muster um null.", [
      ["Ihre Residuen sind am kleinsten, deshalb liegen die Messpunkte am nächsten an der Geraden.", "Vergleiche die Größe der Residuen noch einmal und achte auf die Zahlen an den Achsen."],
      ["Nur bei ihr ist die Summe der Residuen 0. Die anderen Geraden sind falsch berechnet.", "Bei jeder Regressionsgeraden ist die Summe der Residuen null."],
      ["Nur bei ihr liegen Punkte über und unter der Geraden, bei den anderen nur auf einer Seite.", "Sieh dir die anderen Plots an: Auch dort gibt es beide Vorzeichen."],
    ])],
    "Vergleiche die Plots in zwei Punkten: Wie groß sind die Residuen, und wie sind sie verteilt?",
    "Welche Eigenschaft haben alle drei Plots? Die kann nicht der Grund sein.",
    [wl("Beurteilung", `Die Residuen von Messreihe ${sets[good].name} sind die größten, zeigen aber kein Muster. Die kleinen Residuen der anderen folgen einer Form: Dort passt eine andere Funktion besser.`)]);
  return { intro, steps: [s0, s1, s2, s3, s4] };
}

export const knobelK12ScharenBlocks: BlockDef[] = [
  blk("knobel-qschar-knick", knick as never),
  blk("knobel-qschar-extrema", extrema as never),
  blk("knobel-qschar-ortskurve", ortskurve as never),
  blk("knobel-qschar-residuen", residuen as never),
];
