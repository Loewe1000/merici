// Klasse 11 · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Ableitung und Differenzialrechnung.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Zahlenlücken mit Bedingung (accept, distinct),
// Auswahl mit gezielter Rückmeldung, Tabellen mit Lücken.
// Plan-Aufgaben 2 (Tangente von P aus), 3 (Graph-Zuordnung, gehört nach Kapitel 5) und 4 (f′ zeichnen) sind weggelassen.

import type { BlockDef, Level, Rng } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, randInt, retry, S, shuffle, tab, text, wl } from "./util-knobel-k11";
import { nz } from "./util-k8-k4";
import { at, derive, polyFn, polyTex, sub, trim, type Poly } from "./util-k11-poly";
import { polyText } from "./util-k11-k3b";

const r6 = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
const fmtP = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));

// ===========================================================================
// knobel-k11-gleichsteil: Gleiche Steigung, andere Stelle

function gleichsteil(level: Level, rng: Rng): Draft {
  let f: Poly, m: number, roots: number[];
  if (level === 1) {
    const r = retry(() => {
      const p = randInt(rng, 1, 4);
      const mm = nz(rng, -6, 24);
      const c = 3 * p * p - mm;
      return c !== 0 && c !== p * p && Math.abs(c) <= 15 ? { p, mm, c } : null;
    });
    const d = randInt(rng, -3, 3);
    f = trim([d, -r.c, 0, 1]);
    m = r.mm;
    roots = [-r.p, r.p];
  } else if (level === 2) {
    const r = retry(() => {
      const p = randInt(rng, -4, 2);
      const q = p + 2 * randInt(rng, 1, 3);
      if (q > 4 || p + q === 0) return null;
      const a = pick(rng, [1, 1, 2, -1]);
      const mm = nz(rng, -9, 12);
      const poly = trim([randInt(rng, -3, 3), 3 * a * p * q + mm, (-3 * a * (p + q)) / 2, a]);
      return Math.max(...poly.map(Math.abs)) <= 30 && at(poly, p) !== at(poly, q) ? { poly, mm, p, q } : null;
    });
    f = r.poly;
    m = r.mm;
    roots = [r.p, r.q];
  } else {
    const r = retry(() => {
      const p = randInt(rng, -4, 4), q = randInt(rng, -4, 4), s = -p - q;
      if (new Set([p, q, s]).size < 3 || Math.abs(s) > 4 || !(p < q && q < s)) return null;
      const mm = nz(rng, -8, 8);
      const e2 = p * q + p * s + q * s;
      const t3 = p * q * s;
      const poly = trim([randInt(rng, -3, 3), mm - 4 * t3, 2 * e2, 0, 1]);
      const vals = [p, q, s].map((x) => at(poly, x));
      return new Set(vals).size === 3 && Math.max(...poly.map(Math.abs)) <= 60 ? { poly, mm, rs: [p, q, s] } : null;
    });
    f = r.poly;
    m = r.mm;
    roots = r.rs;
  }
  const fp = derive(f);
  // Tangenten y = m·x + b: die Achsenabschnitte b = f(x) − m·x müssen paarweise verschieden sein
  const bs = roots.map((u) => at(f, u) - m * u);
  if (new Set(bs).size < roots.length) return gleichsteil(level, rng);
  const cond = `${polyFn(fp)} = ${m}`;
  const n = roots.length;
  const viol = (v: number) => Math.abs(at(fp, v) - m) > 1e-9;
  const g = trim(sub(fp, [m]));

  const gapFor = (u: number) => {
    const ms = [];
    if (viol(m)) ms.push(mr(m, "Das ist die gesuchte Steigung, keine Stelle. Gesucht ist die x-Koordinate, an der f′(x) diesen Wert hat.", 1));
    if (viol(-u)) ms.push(mr(-u, "Setze diese Zahl in f′ ein. Kommt die gesuchte Steigung heraus? Achte beim Lösen auf das Vorzeichen.", 2));
    if (level === 1 && viol(u * u) && u * u !== u) ms.push(mr(u * u, "Das ist x², nicht x. Ziehe noch die Wurzel.", 1));
    return num(u, { width: 3, decimal: false, accept: cond, distinct: "st", mistakes: ms });
  };

  const intro = `Der Graph von $f(x) = ${polyTex(f)}$ hat nicht nur an einer Stelle die Steigung ${fmt(m)}.`;
  const names = n === 2 ? ["erste Stelle x = ", "zweite Stelle x = "] : ["erste Stelle x = ", "zweite Stelle x = ", "dritte Stelle x = "];
  const solved = n === 2 ? `x = ${fmt(roots[0])} oder x = ${fmt(roots[1])}` : `x = ${fmt(roots[0])} oder x = ${fmt(roots[1])} oder x = ${fmt(roots[2])}`;
  const s1 = S(
    n === 2 ? `Finde zwei verschiedene Stellen, an denen der Graph von f die Steigung ${fmt(m)} hat.` : `Finde drei verschiedene Stellen, an denen der Graph von f die Steigung ${fmt(m)} hat.`,
    [text(intro), ...roots.map((u, i) => line(names[i], gapFor(u)))],
    "Die Steigung an der Stelle x ist f′(x). Gesucht sind Stellen, an denen f′(x) den gegebenen Wert hat.",
    n === 2
      ? "Bilde f′ und setze sie gleich der gegebenen Steigung. Die Gleichung kann zwei Lösungen haben."
      : "Bilde f′ und setze sie gleich der gegebenen Steigung. Probiere kleine ganze Zahlen aus, bis f′(x) stimmt.",
    [
      wl("Ableitung", "Die Steigung an der Stelle x ist f′(x). Zuerst bildest du die Ableitung von f, Summand für Summand.", undefined, [`f(x) = ${polyText(f)}`, `f′(x) = ${polyText(fp)}`]),
      wl("Gleichung", `Gleiche Steigung heißt f′(x) = ${fmt(m)}. Bringe alles auf eine Seite. Die Lösungen dieser Gleichung sind die gesuchten Stellen, es dürfen mehrere sein.`, undefined,
        [`${polyText(fp)} = ${fmt(m)}`, `${polyText(g)} = 0`, solved]),
      wl("Probe", `Setze jede Stelle in f′ ein. Kommt jedes Mal ${fmt(m)} heraus, hat der Graph dort dieselbe Steigung.`, undefined, roots.map((u) => `f′(${fmt(u)}) = ${fmt(at(fp, u))}`)),
    ],
  );

  const mt = fmt(m);
  const names2 = n === 2 ? ["erste Stelle", "zweite Stelle"] : ["erste Stelle", "zweite Stelle", "dritte Stelle"];
  const sB = S(
    `Alle Tangenten haben die Steigung ${mt}. Berechne ihre y-Achsenabschnitte.`,
    [text(`Die Tangente an der Stelle x hat die Form $y = ${mt}x + b$. Sie geht durch den Punkt (x | f(x)).`),
      ...roots.map((u, i) => line(`Bei x = ${fmt(u)} ist b = `, num(bs[i], { width: 5, signed: true, decimal: false, mistakes: [
        ...(at(f, u) !== bs[i] ? [mr(at(f, u), "Das ist der Funktionswert f(x), nicht der Achsenabschnitt. Ziehe noch m · x ab.", 0)] : []),
        ...(m * u !== bs[i] && m * u !== at(f, u) ? [mr(m * u, "Das ist m · x. Der Achsenabschnitt ist b = f(x) − m · x.", 0)] : []),
      ] })))],
    "Die Tangente geht durch (x | f(x)) und hat die Steigung m. Setze den Punkt in y = m · x + b ein.",
    "Stelle nach b um: b = f(x) − m · x. Berechne das für jede Stelle einzeln.",
    [wl("Achsenabschnitt", "Der Berührpunkt liegt auf der Tangente. Setzt du ihn in y = m · x + b ein, erhältst du b = f(x) − m · x.", undefined,
      roots.map((u, i) => `Für x = ${fmt(u)} ergibt sich b = ${fmt(at(f, u))} − ${fmtP(m)} · ${fmtP(u)} = ${fmt(bs[i])}`))],
  );
  const s2 = S(
    `Was gilt für die ${n === 2 ? "beiden" : "drei"} Tangenten?`,
    [text(`Alle haben die Steigung ${mt}. Ihre y-Achsenabschnitte hast du eben berechnet.`), pickOne(rng, "Sie sind parallel, aber nicht dieselbe Gerade.", [
      ["Sie sind dieselbe Gerade, nur mehrfach gezeichnet.", "Gleiche Steigung heißt nicht gleiche Gerade. Vergleiche die y-Achsenabschnitte aus dem letzten Schritt."],
      ["Sie sind nicht parallel, sondern schneiden sich.", "Geraden mit gleicher Steigung haben dieselbe Richtung. Sie schneiden sich nirgends."],
      ["Sie stehen genau senkrecht aufeinander.", `Senkrechte Geraden haben Steigungen, deren Produkt −1 ist. Hier haben alle die Steigung ${mt}.`],
    ], 0)],
    "Gleiche Steigung bestimmt die Richtung. Die y-Achsenabschnitte bestimmen die Lage.",
    "Haben zwei Geraden gleiche Steigung und verschiedene Achsenabschnitte, liegen sie nebeneinander.",
    [wl("Lage", "Gleiche Steigung heißt gleiche Richtung, also parallel. Die Achsenabschnitte sind verschieden, deshalb liegen die Geraden nebeneinander und sind nicht dieselbe Gerade.")],
  );
  void names2;
  return { steps: [s1, sB, s2] };
}

// ===========================================================================
// knobel-k11-rakete: Rakete, steigt sie oder fällt sie?

type Stp = ReturnType<typeof S>;

const R_STEIGT = "Die Rakete steigt.";
const R_FAELLT = "Die Rakete fällt.";
const R_RUHT = "Die Höhe ändert sich nicht.";

/** Zuordnen: Wert von h′ zu einem Zeitpunkt, was die Rakete dort tut */
function zuordnenSchritt(rng: Rng, items: { t: number; w: number }[]): Stp {
  const left = shuffle(rng, items);
  const right = shuffle(rng, [R_STEIGT, R_FAELLT, R_RUHT]);
  const kind = (w: number) => (w > 0 ? R_STEIGT : w < 0 ? R_FAELLT : R_RUHT);
  const answer = left.map((it) => right.indexOf(kind(it.w)));
  const msg: Record<string, Record<string, string>> = {
    [R_STEIGT]: { [R_FAELLT]: "Prüfe das Vorzeichen: Ein negativer Wert von h′ heißt, dass die Höhe abnimmt.", [R_RUHT]: "Der Wert von h′ ist nicht null. Dann ändert sich die Höhe in diesem Moment." },
    [R_FAELLT]: { [R_STEIGT]: "Prüfe das Vorzeichen: Ein positiver Wert von h′ heißt, dass die Höhe zunimmt.", [R_RUHT]: "Der Wert von h′ ist nicht null. Dann ändert sich die Höhe in diesem Moment." },
    [R_RUHT]: { [R_STEIGT]: "Der Wert von h′ ist null. Dann nimmt die Höhe in diesem Moment weder zu noch ab.", [R_FAELLT]: "Der Wert von h′ ist null. Dann nimmt die Höhe in diesem Moment weder zu noch ab." },
  };
  const mistakes = left.flatMap((it, i) => right.map((r, j) => ({ it, i, r, j })).filter((x) => x.j !== answer[x.i]).map((x) => ({ left: x.i, right: x.j, message: msg[kind(x.it.w)][x.r], row: 0 })));
  return S(
    "Ordne zu: Was tut die Rakete zu dem Zeitpunkt?",
    [text("h′ ist die Änderungsrate der Höhe in Metern pro Sekunde."), { t: "match", left: left.map((it) => `h′(${fmt(it.t)}) = ${fmt(it.w)} m/s`), right, answer, mistakes }],
    "Das Vorzeichen von h′ sagt, ob die Höhe zunimmt oder abnimmt. Bei null ändert sie sich nicht.",
    "Positiver Wert: Die Höhe wächst. Negativer Wert: Die Höhe schrumpft. Null: Sie bleibt in diesem Moment gleich.",
    [wl("Vorzeichen von h′", "Ist h′ positiv, nimmt die Höhe zu und die Rakete steigt. Ist h′ negativ, nimmt die Höhe ab und sie fällt. Bei h′ = 0 ändert sich die Höhe in diesem Moment nicht.", undefined,
      left.map((it, i) => `Für h′(${fmt(it.t)}) = ${fmt(it.w)} gilt, dass ${right[answer[i]][0].toLowerCase()}${right[answer[i]].slice(1)}`))],
  );
}

function rakete(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const { T, u } = retry(() => {
      const TT = randInt(rng, 4, 9), uu = randInt(rng, 1, TT - 1);
      return { T: TT, u: uu };
    });
    const v = 5 * (T - u), h0 = 5 * u * T;
    const speed = -5 * (T + u);
    const hFn = `$h(t) = -5t^2 + ${v}t + ${h0}$`;
    const ms1 = [
      mr(-u, "Eine negative Zeit gibt es hier nicht: Die Rakete startet bei t = 0. Wähle die andere Lösung der Gleichung.", 0),
      mr(h0, "Das ist die Starthöhe h(0). Gesucht ist die Zeit, bei der die Höhe auf 0 sinkt.", 0),
    ];
    const ms2 = [
      mr(-speed, "Die Rakete fliegt beim Aufprall nach unten, die Höhe nimmt ab. Wie lautet dann das Vorzeichen von h′?", 2),
      mr(v, "Das ist h′(0), die Änderungsrate beim Start. Gesucht ist h′ zur Aufprallzeit.", 2),
    ];
    const s1 = S(
      "Wann schlägt die Rakete auf, und mit welcher Änderungsrate der Höhe?",
      [
        text(`Eine Rakete wird von einem Turm nach oben abgeschossen. Ihre Höhe in Metern nach $t$ Sekunden ist ${hFn}.`),
        line("Aufprall nach t = ", num(T, { width: 3, signed: true, decimal: false, mistakes: ms1 }), " s"),
        line("h′ zur Aufprallzeit = ", num(speed, { width: 4, signed: true, decimal: false, mistakes: ms2 }), " m/s"),
      ],
      "Beim Aufprall ist die Höhe 0. Für die Änderungsrate brauchst du die Ableitung von h.",
      "Löse h(t) = 0, eine der beiden Lösungen ist negativ. Leite dann h ab und setze die Aufprallzeit ein.",
      [
        wl("Aufprallzeit", "Am Boden ist die Höhe 0. Die Gleichung h(t) = 0 hat zwei Lösungen. Nur die positive Zeit gehört zur Aufgabe.", undefined, [`−5t² + ${v}t + ${h0} = 0`, `t = ${T} oder t = ${fmt(-u)}`]),
        wl("Ableitung", "Die Änderungsrate der Höhe ist die Ableitung h′(t), Summand für Summand.", undefined, [`h′(t) = −10t + ${v}`]),
        wl("Wert beim Aufprall", "Setze die Aufprallzeit in h′ ein. Das Ergebnis ist negativ, weil die Höhe abnimmt.", undefined, [`h′(${T}) = −10 · ${T} + ${v} = ${fmt(speed)}`]),
      ],
    );
    const aPos = v / 10 > 1 ? 1 : 0;
    return { steps: [s1, zuordnenSchritt(rng, [{ t: aPos, w: v - 10 * aPos }, { t: v / 10, w: 0 }, { t: T, w: speed }])] };
  }

  const v = pick(rng, [20, 30, 40, 50, 60]);
  const h0 = level === 1 ? randInt(rng, 2, 6) : randInt(rng, 2, 9);
  const ts = v / 10;
  const hAt = (t: number) => -5 * t * t + v * t + h0;
  const hFn = `$h(t) = -5t^2 + ${v}t + ${h0}$`;
  const base = `Eine Rakete steigt auf. Ihre Höhe in Metern nach $t$ Sekunden ist ${hFn}.`;
  const tMistakes = (row: number) => [
    mr(v, "Das ist h′(0), die Änderungsrate beim Start. Gesucht ist die Zeit t, bei der h′(t) = 0 wird.", row),
    mr(v / 5, "Prüfe die Ableitung von −5t²: Die Hochzahl 2 wird zum Faktor, aus −5t² wird −10t.", row),
  ];
  const wTs = wl("Ableitung gleich 0", "Gesucht ist die Zeit, bei der h′(t) = 0 gilt. Das ist eine Gleichung, die du nach t umstellst.", undefined, [`−10t + ${v} = 0`, `t = ${fmt(ts)}`]);
  const hMs = (a: number, w: number, row: number) => [
    mr(hAt(a), "Das ist die Höhe h(t), nicht ihre Änderungsrate. Setze in die Ableitung h′ ein.", row),
    ...(w < 0 ? [mr(-w, "Die Höhe nimmt zu dieser Zeit ab. Wie lautet dann das Vorzeichen der Änderungsrate?", row)] : []),
  ];

  if (level === 1) {
    const a = ts + randInt(rng, 1, 2);
    const w = v - 10 * a;
    const aPos = randInt(rng, 1, ts - 1);
    const s1 = S(
      "Untersuche die Änderungsrate der Höhe.",
      [
        text(base),
        text(`Die Änderungsrate der Höhe in Metern pro Sekunde ist die Ableitung $h'(t) = -10t + ${v}$.`),
        line("Es gilt h′(t) = 0 für t = ", num(ts, { width: 3, signed: true, decimal: true, mistakes: tMistakes(0) }), " s"),
        line(`Zum Zeitpunkt t = ${a} gilt h′(${a}) = `, num(w, { width: 4, signed: true, decimal: false, mistakes: hMs(a, w, 1) }), " m/s"),
      ],
      "Setze für die erste Lücke h′(t) gleich 0. Für die zweite setzt du die Zeit in h′ ein.",
      "Stelle −10t + v = 0 nach t um. In die zweite Lücke gehört ein Wert von h′, nicht von h.",
      [wTs, wl("Wert einsetzen", `Setze t = ${a} in h′ ein, nicht in h. Das Vorzeichen zeigt, ob die Höhe wächst oder abnimmt.`, undefined, [`h′(${a}) = −10 · ${a} + ${v} = ${fmt(w)}`])],
    );
    return { steps: [s1, zuordnenSchritt(rng, [{ t: aPos, w: v - 10 * aPos }, { t: ts, w: 0 }, { t: a, w }])] };
  }

  // Stufe 2: h′ selbst bilden
  const a1 = randInt(rng, 1, ts - 1);
  const a2 = ts + randInt(rng, 1, 2);
  const w1 = v - 10 * a1, w2 = v - 10 * a2;
  const s1 = S(
    "Bestimme die Änderungsrate der Höhe zu zwei Zeitpunkten.",
    [
      text(base),
      line(`h′(${a1}) = `, num(w1, { width: 4, signed: true, decimal: false, mistakes: hMs(a1, w1, 1) }), " m/s"),
      line(`h′(${a2}) = `, num(w2, { width: 4, signed: true, decimal: false, mistakes: hMs(a2, w2, 1) }), " m/s"),
    ],
    "Die Änderungsrate der Höhe ist die Ableitung von h. Leite zuerst h(t) ab und setze dann die Zeit ein.",
    "Bei −5t² wird aus der Hochzahl 2 der Faktor, aus vt wird v, die feste Zahl fällt weg.",
    [
      wl("Ableitung", "Leite h(t) Summand für Summand ab. Die Hochzahl 2 wird zum Faktor, ein Summand mit t wird zur Zahl, die feste Zahl fällt weg.", undefined, [`h(t) = −5t² + ${v}t + ${h0}`, `h′(t) = −10t + ${v}`]),
      wl("Werte einsetzen", "Setze die beiden Zeiten in h′ ein. Das Vorzeichen zeigt, ob die Höhe wächst oder abnimmt.", undefined,
        [`h′(${a1}) = −10 · ${a1} + ${v} = ${fmt(w1)}`, `h′(${a2}) = −10 · ${a2} + ${v} = ${fmt(w2)}`]),
    ],
  );
  const s2 = S(
    "Zu welchem Zeitpunkt ist die Änderungsrate gleich null?",
    [text("Zwischen den beiden Zeitpunkten hat h′ das Vorzeichen gewechselt."), line("h′(t) = 0 für t = ", num(ts, { width: 3, signed: true, decimal: true, mistakes: tMistakes(1) }), " s")],
    "Zwischen den beiden Zeitpunkten wechselt h′ das Vorzeichen. Wo ist h′ genau null?",
    "Setze die Ableitung gleich 0 und löse nach t. Du suchst eine Zeit, keine Höhe.",
    [wl("Vorzeichenwechsel", "Die Änderungsrate geht von positiv zu negativ. Dazwischen ist sie null.", undefined, [`h′(${a1}) > 0 und h′(${a2}) < 0`]), wTs],
  );
  return { steps: [s1, s2, zuordnenSchritt(rng, [{ t: a1, w: w1 }, { t: ts, w: 0 }, { t: a2, w: w2 }])] };
}

// ===========================================================================
// knobel-k11-betrag: Nicht differenzierbar?

const H = [0.1, 0.01];
const BEGRIFFE = "Eine Funktion heißt an einer Stelle differenzierbar, wenn die Differenzenquotienten von links und von rechts demselben Grenzwert zustreben. Stetig heißt, dass der Graph dort keinen Sprung und keine Lücke hat. Ein Knick ist ein Richtungswechsel ohne Sprung.";

function betrag(level: Level, rng: Rng): Draft {
  const mFor = () => pick(rng, [1, 2, 3, 4, 5, 0.5, 1.5, 2.5, -1, -2, -3, -4, -0.5, -1.5, 6, -5, -2.5, 3.5, -3.5, -6]);
  const sgn = (v: number) => (v < 0 ? "−" : "");
  const qMs = (m: number, h: number, row: number) => (h < 0
    ? [mr(m, "Für negatives h ist auch der Nenner h negativ. Dann kehrt sich das Vorzeichen des Quotienten um.", row)]
    : []);
  const hText = (h: number) => fmt(h);
  const terms = (m: number) => `${m === 1 ? "" : m === -1 ? "−" : fmt(m)}|x|`;
  const faktor = (m: number) => (m === 1 ? "" : m === -1 ? "−" : `${fmt(m)} · `);

  if (level <= 2) {
    const m = mFor();
    const diff = rng() < 0.5; // m·x|x| (differenzierbar) statt m|x| (Knick)
    const a = level === 1 ? 0 : pick(rng, [-3, -2, -1, 1, 2, 3]);
    const c = level === 1 ? 0 : pick(rng, [-2, -1, 1, 2]);
    const fa = c;
    const placeText = level === 1 ? "0" : fmt(a);
    const mP = m === 1 ? "" : m === -1 ? "−" : fmt(m);
    const inner = level === 1 ? "x" : `(x ${a < 0 ? "+" : "−"} ${Math.abs(a)})`;
    const abs = level === 1 ? "|x|" : `|x ${a < 0 ? "+" : "−"} ${Math.abs(a)}|`;
    const cTxt = level === 1 ? "" : ` ${c < 0 ? "−" : "+"} ${Math.abs(c)}`;
    const fx = `$f(x) = ${mP}${diff ? inner : ""}${abs}${cTxt}$`;
    const val = (h: number) => (diff ? m * h * Math.abs(h) : m * Math.abs(h)) + c;
    const quot = (h: number) => r6((val(h) - fa) / h);
    const hs = H.flatMap((h) => [h, -h]);
    const qMistakes = (h: number, row: number) => (quot(h) !== 0 && (diff || h < 0)
      ? [mr(-quot(h), diff ? `Prüfe das Vorzeichen: Im Zähler steht ${faktor(m)}h · |h|, im Nenner h. Das h kürzt sich weg.` : "Für negatives h ist auch der Nenner h negativ. Dann kehrt sich das Vorzeichen des Quotienten um.", row)]
      : []);
    const cols = level === 1 ? ["h", "Differenzenquotient"] : ["h", "f(" + placeText + " + h)", "Differenzenquotient"];
    const tableRows = hs.map((h) => level === 1
      ? [hText(h), [num(quot(h), { width: 6, signed: true, decimal: true, mistakes: qMistakes(h, 1) })]]
      : [hText(h), [num(r6(val(h)), { width: 6, signed: true, decimal: true, mistakes: [mr(fa, "Das ist f(" + placeText + "), der Wert an der Stelle selbst. Setze " + placeText + " + h ein.", 0)] })], [num(quot(h), { width: 6, signed: true, decimal: true, mistakes: qMistakes(h, 1) })]]);
    const s1 = S(
      level === 1 ? "Berechne die Differenzenquotienten von rechts und von links." : "Berechne zuerst f(" + placeText + " + h), dann die Differenzenquotienten von rechts und von links.",
      [
        text(BEGRIFFE),
        text(level === 1 ? `Für ${fx} ist der Differenzenquotient an der Stelle 0 gleich $\\frac{f(0+h)-f(0)}{h}$. Positive h liegen rechts von 0, negative links.`
          : `Für ${fx} ist der Differenzenquotient an der Stelle ${fmt(a)} gleich $\\frac{f(${a}+h)-f(${a})}{h}$. Positive h liegen rechts von ${fmt(a)}, negative links.`),
        tab(cols, tableRows),
      ],
      level === 1 ? "Setze h in f ein und ziehe f(0) ab. Teile dann durch h. Achte darauf, ob h negativ ist." : `Berechne f(${fmt(a)}) und f(${fmt(a)} + h). Teile die Differenz dann durch h.`,
      "Bei negativem h ist auch der Nenner negativ. Der Betrag im Zähler bleibt aber positiv.",
      [
        wl("Funktionswerte", level === 1 ? "Der Betrag macht |h| immer positiv. Bei x = 0 ist f(0) = 0." : `Setze ${fmt(a)} + h in f ein. An der Stelle selbst ist f(${fmt(a)}) = ${fmt(fa)}.`, undefined,
          hs.slice(0, 2).map((h) => `f(${placeText} + ${fmtP(h)}) = ${fmt(r6(val(h)))}`)),
        wl("Differenzenquotient", "Zähler und Nenner getrennt auswerten. Bei h < 0 ist der Nenner negativ, ein Betrag im Zähler aber nicht. Darum kann sich das Vorzeichen umkehren.", undefined,
          hs.map((h) => `Für h = ${fmt(h)} ergibt sich ${fmt(quot(h))}`)),
      ],
    );
    const steps = [s1];
    const lim = diff ? 0 : m;
    const limL = diff ? 0 : -m;
    if (level === 2) {
      steps.push(S(
        "Wohin gehen die Differenzenquotienten, wenn h gegen 0 geht?",
        [text("Die Quotienten für h = 0,1 und h = 0,01 zeigen die Richtung. Gib die Zahl an, der sie sich nähern."),
          line("Von rechts (h > 0) nähert sich der Quotient der Zahl ", num(lim, { width: 5, signed: true, decimal: true, })),
          line("Von links (h < 0) nähert sich der Quotient der Zahl ", num(limL, { width: 5, signed: true, decimal: true, mistakes: diff ? [] : [mr(m, "Von links ist h negativ, der Quotient hat das andere Vorzeichen. Schau die Werte für h = −0,1 und h = −0,01 an.", 0)] }))],
        "Schau, wie sich die Werte für kleiner werdendes h verändern. Welcher Zahl nähern sie sich?",
        diff ? "Wird h kleiner, werden die Quotienten kleiner. Welche Zahl wird beliebig genau erreicht?" : "Wird h kleiner, bleibt der Quotient auf einer Seite gleich. Der Grenzwert ist diese Zahl.",
        [wl("Grenzwerte", diff ? "Die Quotienten werden mit h immer kleiner und nähern sich von beiden Seiten der Zahl 0." : "Die Quotienten ändern sich nicht, wenn h kleiner wird. Der Grenzwert von rechts ist die Zahl der positiven h, von links die der negativen h.", undefined, [`Von rechts nähert sich der Quotient ${fmt(lim)}`, `Von links nähert sich der Quotient ${fmt(limL)}`])],
      ));
    }
    const A = "Nicht differenzierbar, denn die Grenzwerte links und rechts sind verschieden.";
    const B = "Differenzierbar, denn die Grenzwerte links und rechts sind beide gleich groß.";
    const C = `Differenzierbar, denn der Graph hat bei x = ${placeText} weder eine Lücke noch einen Sprung.`;
    const D = `Nicht differenzierbar, denn der Graph ist bei x = ${placeText} an dieser Stelle nicht stetig.`;
    const msgC = diff
      ? "Dass der Graph zusammenhängt, ist nur eine Bedingung. Entscheidend ist der Grenzwert der Differenzenquotienten. Vergleiche ihn von links und rechts."
      : `Dass der Graph zusammenhängt, genügt nicht. Er hat bei x = ${placeText} einen Knick, und dort gibt es keine eindeutige Tangente.`;
    const msgD = "Der Graph ist stetig, er hat keinen Sprung. Entscheidend ist, ob die Grenzwerte der Differenzenquotienten von links und rechts gleich sind.";
    const fazit = diff
      ? pickOne(rng, B, [[A, "Beide Grenzwerte sind gleich 0. Schau noch einmal die Werte für positive und negative h an."], [C, msgC], [D, msgD]], 0)
      : pickOne(rng, A, [[B, "Von rechts und links ergeben sich verschiedene Zahlen. Vergleiche die Vorzeichen deiner Werte."], [C, msgC], [D, msgD]], 0);
    steps.push(S(
      level === 1 ? "Ist f an der Stelle 0 differenzierbar?" : `Ist f an der Stelle ${fmt(a)} differenzierbar?`,
      [fazit],
      "Differenzierbar heißt: Der Differenzenquotient hat von links und von rechts denselben Grenzwert. Vergleiche deine beiden Werte.",
      "Gleiche Grenzwerte von beiden Seiten: eine eindeutige Steigung. Verschiedene Grenzwerte: keine Tangente.",
      [wl("Fazit", diff
        ? `Von rechts und von links nähert sich der Quotient der Zahl 0. Die Grenzwerte sind gleich, f ist an dieser Stelle differenzierbar und hat dort die Steigung 0.`
        : `Von rechts nähert sich der Quotient ${fmt(m)}, von links ${fmt(-m)}. Das sind zwei verschiedene Zahlen. Der Graph hat dort einen Knick, es gibt keine eindeutige Tangente, f ist an dieser Stelle nicht differenzierbar.`)],
    ));
    void sgn;
    return { steps };
  }

  // Stufe 3: zwei Funktionen vergleichen
  const m1 = mFor(), m2 = pick(rng, [1, 2, 3, -1, -2]);
  const swap = rng() < 0.5;
  const kink = (name: string) => `$${name}(x) = ${terms(m1)}$`;
  const smooth = (name: string) => `$${name}(x) = ${m2 === 1 ? "" : m2 === -1 ? "−" : fmt(m2)}x \\cdot |x|$`;
  const fKink = swap ? "g" : "f", fSmooth = swap ? "f" : "g";
  const mkTable = (kinkFn: boolean) => {
    const m = kinkFn ? m1 : m2;
    return tab(["h", "Differenzenquotient"], H.flatMap((h) => [h, -h]).map((h) => {
      const q = kinkFn ? (m * Math.abs(h)) / h : m * Math.abs(h);
      const ms = kinkFn
        ? qMs(m, h, 0)
        : [mr(-q, `Setze h in die Funktion ein: Im Zähler steht ${faktor(m)}h · |h|. Teile dann durch h. Prüfe das Vorzeichen.`, 0)];
      return [hText(h), [num(r6(q), { width: 6, signed: true, decimal: true, mistakes: ms })]];
    }));
  };
  const sHead = (name: string, fn: string, kinkFn: boolean, withIntro = false) => S(
    `Berechne die Differenzenquotienten von ${name} an der Stelle 0.`,
    [...(withIntro ? [text(BEGRIFFE)] : []), text(`Für ${fn} ist der Differenzenquotient an der Stelle 0 gleich $\\frac{${name}(0+h)-${name}(0)}{h}$. Es gilt ${name}(0) = 0.`), mkTable(kinkFn)],
    kinkFn ? "Setze h in die Funktion ein und teile durch h. Achte auf das Vorzeichen von h." : "Beim Einsetzen von h steht im Zähler h · |h|. Kürze mit dem Nenner h.",
    kinkFn ? "Bei negativem h ist der Nenner negativ, der Betrag im Zähler aber positiv." : "Der Betrag |h| ist immer positiv, und das Vorzeichen von h kürzt sich weg. Was bleibt übrig?",
    [
      wl("Einsetzen", kinkFn ? `Der Zähler ist ${name}(h) − ${name}(0) = ${terms(m1).replace("|x|", "|h|")}, der Nenner ist h. Bei h > 0 gilt |h| = h, bei h < 0 gilt |h| = −h.` : `Der Zähler ist ${name}(h) − ${name}(0) = ${m2 === 1 ? "" : m2 === -1 ? "−" : fmt(m2)}h · |h|, der Nenner ist h. Das h kürzt sich weg, es bleibt ${m2 === 1 ? "" : m2 === -1 ? "−" : fmt(m2)}|h|.`, undefined,
        H.flatMap((h) => [h, -h]).map((h) => `Für h = ${fmt(h)} ergibt sich ${fmt(r6(kinkFn ? (m1 * Math.abs(h)) / h : m2 * Math.abs(h)))}`)),
    ],
  );
  const s1 = sHead(fKink, kink(fKink), true, true);
  const s2 = sHead(fSmooth, smooth(fSmooth), false);
  const correct = `Nur ${fSmooth}, denn bei ${fSmooth} stimmen die Grenzwerte von links und rechts überein.`;
  const s3 = S(
    "Welche der beiden Funktionen ist an der Stelle 0 differenzierbar?",
    [pickOne(rng, correct, [
      [`Nur ${fKink}, denn bei ${fKink} stimmen die Grenzwerte von links und rechts überein.`, `Bei ${fKink} haben die Quotienten für positive und negative h verschiedene Vorzeichen. Dort sind die Grenzwerte verschieden.`],
      ["Beide, denn beide Graphen haben bei 0 keinen Sprung.", "Dass kein Sprung vorliegt, genügt nicht. Entscheidend ist, ob die Differenzenquotienten von links und von rechts denselben Grenzwert haben."],
      ["Keine, denn beide haben den Betrag in der Vorschrift.", "Der Betrag allein entscheidet nicht. Vergleiche die Differenzenquotienten beider Funktionen von links und von rechts."],
    ], 0)],
    "Vergleiche je Funktion die Werte von links und von rechts. Für die Ableitung muss es eine Zahl sein, der sich beide nähern.",
    "Bei einer Funktion haben die Quotienten für h > 0 und h < 0 verschiedene Vorzeichen, bei der anderen gehen sie beide gegen dieselbe Zahl.",
    [wl("Fazit", `Bei ${fKink} gehen die Quotienten von rechts gegen ${fmt(m1)}, von links gegen ${fmt(-m1)}: verschiedene Grenzwerte, nicht differenzierbar. Bei ${fSmooth} gehen beide Seiten gegen 0: derselbe Grenzwert, differenzierbar mit ${fSmooth}′(0) = 0.`)],
  );
  return { steps: [s1, s2, s3] };
}

export const knobelK11AbleitungBlocks: BlockDef[] = [
  block("knobel-k11-gleichsteil", gleichsteil),
  block("knobel-k11-rakete", rakete),
  block("knobel-k11-betrag", betrag),
];
