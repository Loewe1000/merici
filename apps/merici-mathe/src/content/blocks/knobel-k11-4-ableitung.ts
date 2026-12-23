// Klasse 11 · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Ableitung und Differenzialrechnung.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Zahlenlücken mit Bedingung (accept, distinct),
// Auswahl mit gezielter Rückmeldung, Tabellen mit Lücken.
// Plan-Aufgaben 2 (Tangente von P aus), 3 (Graph-Zuordnung, gehört nach Kapitel 5) und 4 (f′ zeichnen) sind weggelassen.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickMany, randInt, retry, S, shuffle, tab, text, wl } from "./util-knobel-k11";
import { nz } from "./util-k8-k4";
import { at, derive, polyFn, polyTex, sub, trim, type Poly } from "./util-k11-poly";
import { polyCoord, polyText, polyWin } from "./util-k11-k3b";

const r6 = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
const fmtP = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));

// ===========================================================================
// knobel-k11-gleichsteil: Gleiche Steigung, andere Stelle

const tangente = (m: number, b: number) => ({ fn: `(${m})*x+(${b})`, dashed: true as const });
/** Steigung vor x: 1 → "", −1 → "−" */
const mx = (m: number) => (m === 1 ? "" : m === -1 ? "−" : fmt(m));
const plus = (v: number) => (v === 0 ? "" : v < 0 ? ` − ${fmt(-v)}` : ` + ${fmt(v)}`);

function gleichsteil(level: Level, rng: Rng): Draft {
  if (level === 3) return gleichsteilSpiegel(rng);
  let f: Poly, m: number, roots: number[];
  if (level === 1) {
    const r = retry(() => {
      const p = randInt(rng, 1, 4);
      const mm = nz(rng, -6, 24);
      const c = 3 * p * p - mm;
      return c !== 0 && c !== p * p && Math.abs(c) <= 15 ? { p, mm, c } : null;
    });
    const d = nz(rng, -3, 3);
    f = trim([d, -r.c, 0, 1]);
    m = r.mm;
    roots = [-r.p, r.p];
  } else {
    const r = retry(() => {
      const p = randInt(rng, -4, 2);
      const q = p + 2 * randInt(rng, 1, 3);
      if (q > 4 || p + q === 0 || p === 0 || q === 0) return null;
      const a = pick(rng, [1, 1, 2, -1]);
      const mm = nz(rng, -9, 12);
      const poly = trim([randInt(rng, -3, 3), 3 * a * p * q + mm, (-3 * a * (p + q)) / 2, a]);
      return Math.max(...poly.map(Math.abs)) <= 30 && at(poly, p) !== at(poly, q) ? { poly, mm, p, q } : null;
    });
    f = r.poly;
    m = r.mm;
    roots = [r.p, r.q];
  }
  const fp = derive(f);
  const bs = roots.map((u) => at(f, u) - m * u);
  if (bs[0] === bs[1]) return gleichsteil(level, rng);
  const [r1, r2] = roots;
  const b1 = bs[0];
  const cond = `${polyFn(fp)} = ${m}`;
  const viol = (v: number) => Math.abs(at(fp, v) - m) > 1e-9;
  const g = trim(sub(fp, [m]));
  const gapFor = (u: number) => {
    const ms = [];
    if (viol(m)) ms.push(mr(m, "Das ist die gesuchte Steigung, keine Stelle. Gesucht ist die x-Koordinate.", 1));
    if (viol(-u)) ms.push(mr(-u, "Setze diese Zahl in f′ ein. Kommt die gesuchte Steigung heraus?", 1));
    return num(u, { width: 3, decimal: false, accept: cond, distinct: "st", mistakes: ms });
  };
  const s1 = S(
    `Finde zwei verschiedene Stellen, an denen der Graph von f die Steigung ${fmt(m)} hat.`,
    [text(`Der Graph von $f(x) = ${polyTex(f)}$ hat nicht nur an einer Stelle die Steigung ${fmt(m)}.`), line("erste Stelle x = ", gapFor(r1)), line("zweite Stelle x = ", gapFor(r2))],
    "Die Steigung an der Stelle x ist f′(x). Gesucht sind Stellen, an denen f′(x) den gegebenen Wert hat.",
    "Bilde f′ und setze sie gleich der gegebenen Steigung.",
    [
      wl("Ableitung", "Die Steigung an der Stelle x ist f′(x).", undefined, [`f(x) = ${polyText(f)}`, `f′(x) = ${polyText(fp)}`]),
      wl("Gleichung", `Gleiche Steigung heißt f′(x) = ${fmt(m)}.`, undefined, [`${polyText(g)} = 0`, `x = ${fmt(r1)} oder x = ${fmt(r2)}`]),
    ],
  );
  const s2 = S(
    `Wo schneidet die erste Tangente die y-Achse?`,
    [text(`Die Tangente an der Stelle x = ${fmt(r1)} hat die Form $y = ${mx(m)}x + b$.`), line("b = ", num(b1, { width: 5, decimal: false, mistakes: [
      ...(at(f, r1) !== b1 ? [mr(at(f, r1), "Das ist der Funktionswert f(x). Ziehe noch m · x ab.", 0)] : []),
    ] }))],
    "Die Tangente geht durch den Punkt (x | f(x)).",
    "Setze den Berührpunkt in y = m · x + b ein und stelle nach b um.",
    [wl("Achsenabschnitt", "Der Berührpunkt liegt auf der Tangente, also gilt b = f(x) − m · x.", undefined, [`b = ${fmt(at(f, r1))} − ${fmtP(m)} · ${fmtP(r1)} = ${fmt(b1)}`])],
  );
  const s3 = zweiteTangente(level, rng);
  return { steps: [s1, s2, s3] };
}

/** Zweite Tangente einer unbekannten Funktion g: nur Bild, erste Tangente und Symmetriepunkt, keine Funktionsgleichung */
function zweiteTangente(level: Level, rng: Rng): Step {
  const r = retry(() => {
    const a = pick(rng, level === 1 ? [1, -1] : [1, -1, 0.5]);
    const p = pick(rng, [1, 2]);
    const w = level === 1 ? 0 : pick(rng, [-2, -1, 1, 2]);
    const yw = nz(rng, -3, 3), m = nz(rng, -4, 4);
    // g(x) = a(x − w)³ + (m − 3ap²)(x − w) + yw hat bei w ± p die Steigung m
    const k = m - 3 * a * p * p;
    const g = trim([yw - k * w - a * w ** 3, k + 3 * a * w * w, -3 * a * w, a]);
    const mitte = yw - m * w;
    const side = pick(rng, [-1, 1]);
    const t1 = w + side * p;
    const c1 = at(g, t1) - m * t1;
    const c2 = 2 * mitte - c1;
    return Math.abs(c1) <= 16 && Math.abs(c2) <= 16 && c1 !== 0 && c1 !== c2 ? { g, m, w, yw, p, mitte, t1, c1, c2 } : null;
  });
  const { g, m, w, yw, p, mitte, t1, c1, c2 } = r;
  const win = polyWin([g], w - p - 2, w + p + 2, 30);
  const base = polyCoord([g], win, ["g"]);
  const points = [{ at: [w, yw] as [number, number], label: "W", place: "ne" as const }, { at: [t1, at(g, t1)] as [number, number], label: "B", place: "nw" as const }];
  const bild1: Content = { ...base, graphs: [...(base.graphs ?? []), tangente(m, c1)], points };
  const bild2: Content = { ...base, graphs: [...(base.graphs ?? []), tangente(m, c1), tangente(m, c2)], points };
  return S(
    "Neue Funktion, ohne Gleichung: Wo schneidet die zweite Tangente mit derselben Steigung die y-Achse?",
    [text(`Der Graph von g (dritter Grad) ist punktsymmetrisch zu W(${fmt(w)} | ${fmt(yw)}). Die Tangente in B ist $y = ${mx(m)}x ${c1 < 0 ? "-" : "+"} ${Math.abs(c1)}$.`), bild1,
      line("b = ", num(c2, { width: 5, decimal: true, mistakes: [
        mr(c1, "Die beiden Tangenten sind parallel, aber nicht dieselbe Gerade.", 0),
        ...(-c1 !== c2 ? [mr(-c1, "Die Mitte zwischen beiden liegt nicht bei null. Um welchen Punkt ist der Graph symmetrisch?", 0)] : []),
        ...(2 * yw - c1 !== c2 ? [mr(2 * yw - c1, "Die parallele Gerade durch W schneidet die y-Achse nicht in der Höhe von W.", 0)] : []),
      ] }))],
    "Was passiert mit der ersten Tangente, wenn man sie am Punkt W spiegelt?",
    "Lege zuerst die parallele Gerade durch W. Die beiden Tangenten liegen gleich weit darüber und darunter.",
    [wl("Mitte", "Die Spiegelung an W macht aus der ersten Tangente die zweite. Genau in der Mitte liegt die parallele Gerade durch W.", undefined, [`${fmt(yw)} − ${fmtP(m)} · ${fmtP(w)} = ${fmt(mitte)}`, `mittlere Gerade: y = ${mx(m)}x${plus(mitte)}`]),
      { ...wl("Zweite Tangente", "Von der Mitte aus gleich weit auf die andere Seite.", undefined, [`b = 2 · ${fmtP(mitte)} − ${fmtP(c1)} = ${fmt(c2)}`]), show: [bild2] }],
  );
}

/** Stufe 3: Die zweite Stelle mit gleicher Steigung folgt aus der Symmetrie, ohne Gleichung */
function gleichsteilSpiegel(rng: Rng): Draft {
  const { f, w, x1, m } = retry(() => {
    const a = pick(rng, [1, -1, 2]);
    const w = nz(rng, -2, 2);
    const c = randInt(rng, -6, 6), d = randInt(rng, -3, 3);
    const x1 = w + pick(rng, [-1, 1]) * randInt(rng, 2, 4);
    const f: Poly = trim([d, c, -3 * a * w, a]);
    const m = at(derive(f), x1);
    return Math.abs(x1) <= 7 && Math.abs(m) <= 80 ? { f, w, x1, m } : null;
  });
  const fp = derive(f);
  const x2 = 2 * w - x1;
  const m0 = at(fp, w);
  const win = polyWin([f], Math.min(x1, x2) - 1, Math.max(x1, x2) + 1, 60);
  const bild = polyCoord([f], win, ["f"]);
  const s1 = S(
    `Bei x = ${fmt(x1)} hat der Graph die Steigung ${fmt(m)}. Wo hat er sie noch einmal?`,
    [text(`Gegeben ist $f(x) = ${polyTex(f)}$.`), bild, line("x = ", num(x2, { width: 3, decimal: false, mistakes: [
      ...(-x1 !== x2 ? [mr(-x1, "Die Symmetrie liegt nicht bei x = 0. Wo liegt die Wendestelle?", 0)] : []),
      mr(w, "Das ist die Wendestelle selbst. Die gesuchte Stelle liegt auf der anderen Seite.", 0),
    ].filter((v) => v.value !== x2) }))],
    "Welche Form hat der Graph von f′? Was weißt du über seine Symmetrie?",
    "f′ ist eine Parabel. Zwei Stellen mit gleichem Wert liegen spiegelbildlich zu ihrem Scheitel.",
    [wl("Parabel", "f′ ist eine Parabel. Ihr Scheitel liegt an der Wendestelle von f.", undefined, [`f′(x) = ${polyText(fp)}`, `Scheitelstelle x = ${fmt(w)}`]),
      wl("Spiegeln", "Gleiche Werte liegen spiegelbildlich zum Scheitel. Gehe von dort genauso weit auf die andere Seite.", undefined, [`x = 2 · ${fmtP(w)} − ${fmtP(x1)} = ${fmt(x2)}`])],
  );
  const s2 = S(
    "Für welche Steigung m gibt es genau eine Stelle?",
    [text(`Gemeint ist weiterhin $f(x) = ${polyTex(f)}$.`), line("m = ", num(m0, { width: 5, decimal: false, mistakes: [
      ...(at(f, w) !== m0 ? [mr(at(f, w), "Das ist der Funktionswert an dieser Stelle. Gesucht ist die Steigung.", 0)] : []),
      ...(w !== m0 ? [mr(w, "Das ist die Stelle. Gesucht ist die Steigung dort.", 0)] : []),
      ...(m !== m0 ? [mr(m, "Diese Steigung kommt an zwei Stellen vor, das hast du eben gesehen.", 0)] : []),
    ] }))],
    "Wann fallen die beiden Stellen zu einer zusammen?",
    "Wenn die beiden Stellen immer näher zusammenrücken, wo treffen sie sich?",
    [wl("Scheitelwert", "Nur im Scheitel der Parabel f′ gibt es den Wert ein einziges Mal.", undefined, [`f′(${fmt(w)}) = ${fmt(m0)}`])],
  );
  return { steps: [s1, s2] };
}

// ===========================================================================
// knobel-k11-rakete: Der Ball am Fenster

type SketchItems = Extract<Content, { t: "sketch" }>["items"];

/** Haus mit Fenster und Flugbahn; zeigt zwei Zeitpunkte, der höchste Punkt bleibt unbeschriftet */
function fensterBild(t1: number, t2: number): Content {
  const items: SketchItems = [
    { k: "ground", from: [0, 0], to: [20, 0] },
    { k: "line", from: [1, 6.68], to: [19, 6.68], color: "muted", dashed: true },
    { k: "text", at: [10, 5.9], text: "Höhe des Fensters" },
    { k: "curve", fn: "-0.12*(x-10)^2+10", domain: [1.5, 18.5], dashed: true },
    { k: "mark", at: [4.74, 6.68], label: `t = ${fmt(t1)} s`, place: "nw" },
    { k: "mark", at: [15.26, 6.68], label: `t = ${fmt(t2)} s`, place: "ne" },
    { k: "text", at: [10, 11], text: "höchster Punkt: t = ?" },
  ];
  return { t: "sketch", width: 20, height: 12, alt: `Ein Ball fliegt im Bogen an einem Fenster vorbei, zuerst aufwärts nach ${fmt(t1)} Sekunden, dann abwärts nach ${fmt(t2)} Sekunden.`, items };
}

function turmBild(T1: number, T2: number): Content {
  const items: SketchItems = [
    { k: "ground", from: [0, 0], to: [20, 0] },
    { k: "rect", at: [2, 0], w: 3, h: 6, fill: "muted" },
    { k: "curve", through: [[5, 6], [9, 10], [13, 6]], parabola: true, dashed: true },
    { k: "curve", through: [[13, 6], [14.6, 3.2], [16, 0]], dashed: true },
    { k: "mark", at: [5, 6], label: "t = 0 s", place: "nw" },
    { k: "mark", at: [13, 6], label: `t = ${fmt(T1)} s`, place: "ne" },
    { k: "mark", at: [16, 0], label: `t = ${fmt(T2)} s`, place: "ne" },
  ];
  return { t: "sketch", width: 20, height: 12, alt: `Ein Ball wird oben auf einem Turm hochgeworfen, ist nach ${fmt(T1)} Sekunden wieder auf Höhe der Turmspitze und trifft nach ${fmt(T2)} Sekunden auf den Boden.`, items };
}

const G_SATZ = "Für die Höhe h(t) gilt: Die Änderungsrate h′(t) nimmt jede Sekunde um 10 m/s ab.";

function rakete(level: Level, rng: Rng): Draft {
  if (level === 3) return turm(rng);
  const t1 = randInt(rng, 1, 4);
  const dt = randInt(rng, 2, 7);
  const t2 = t1 + dt;
  const top = t1 + dt / 2;
  const v1 = 5 * dt;
  const bild = fensterBild(t1, t2);
  const s1 = S(
    "Wann ist der Ball ganz oben?",
    [text(`Ein Ball wird hochgeworfen. Nach ${fmt(t1)} s fliegt er aufwärts am Fenster vorbei, nach ${fmt(t2)} s fliegt er abwärts wieder an derselben Stelle vorbei.`), bild,
      line("Nach ", num(top, { width: 3, signed: false, unit: "s", mistakes: [
        mr(dt / 2, "Das ist die halbe Zeit zwischen den beiden Vorbeiflügen. Wann begann diese Zeit?", 0),
        mr(t1 + t2, "Das ist die Summe der beiden Zeiten. Der höchste Punkt liegt dazwischen.", 0),
      ] }))],
    "Was haben Aufstieg und Abstieg am Fenster gemeinsam?",
    "Aufstieg und Abstieg sind spiegelbildlich. Wo liegt die Mitte?",
    [wl("Spiegelung", "Die Flugbahn ist eine Parabel. Gleiche Höhen liegen spiegelbildlich zum höchsten Punkt.", undefined, [`(${fmt(t1)} + ${fmt(t2)}) : 2 = ${fmt(top)}`])],
  );
  const steps: Step[] = [s1];
  if (level === 2) {
    steps.push(S(
      `Wie groß ist die Änderungsrate der Höhe beim ersten Vorbeiflug, also h′(${fmt(t1)})?`,
      [text(G_SATZ), bild, line(`h′(${fmt(t1)}) = `, num(v1, { width: 3, unit: "m/s", mistakes: [
        mr(10 * dt, "Von oben bis zum Fenster vergeht nur die halbe Zeit.", 0),
        mr(-v1, "Beim ersten Mal steigt der Ball. Welches Vorzeichen hat die Änderungsrate dann?", 0),
      ] }))],
      "Welchen Wert hat die Änderungsrate ganz oben?",
      "Von h′ beim Fenster bis zum höchsten Punkt sinkt der Wert auf 0. Wie viele Sekunden dauert das?",
      [wl("Ganz oben", "Ganz oben ist die Änderungsrate 0.", undefined, [`h′(${fmt(top)}) = 0`]),
        wl("Zurückrechnen", "Jede Sekunde nimmt h′ um 10 m/s ab. Vom Fenster bis oben vergehen so viele Sekunden.", undefined, [`h′(${fmt(t1)}) = 10 · ${fmt(dt / 2)} = ${fmt(v1)}`])],
    ));
  }
  if (level === 1) {
    const th = top + dt / 4;
    steps.push(S(
      `Wann ist die Änderungsrate h′(t) = ${fmt(-v1 / 2)} m/s?`,
      [text(`Beim ersten Vorbeiflug ist h′(${fmt(t1)}) = ${fmt(v1)} m/s. h′ nimmt gleichmäßig ab, jede Sekunde um gleich viel.`), bild,
        line("Nach ", num(th, { width: 4, signed: false, unit: "s", mistakes: [
          mr(top - dt / 4, "Dort steigt der Ball noch. Gesucht ist eine negative Änderungsrate.", 0),
          mr(t2, "Dort ist h′ genauso groß wie beim ersten Vorbeiflug, nur negativ. Gesucht ist die Hälfte davon.", 1),
          mr(dt / 4, "So lange dauert es ab dem höchsten Punkt. Gesucht ist der Zeitpunkt ab dem Wurf.", 1),
        ] }))],
      "Welchen Wert hat h′ ganz oben, und wie lange braucht h′ vom ersten Vorbeiflug bis dahin?",
      "Gesucht ist halb so viel wie beim ersten Vorbeiflug, mit Minus. Wie lange nach dem höchsten Punkt ist das erreicht?",
      [wl("Ganz oben", "Ganz oben ist h′ gleich 0. Bis dahin ist h′ um den ganzen Startwert am Fenster gesunken.", undefined, [`h′(${fmt(top)}) = 0`]),
        wl("Halb so viel", "Halb so viel Änderung braucht halb so viel Zeit, gerechnet ab dem höchsten Punkt.", undefined, [`${fmt(top)} + ${fmt(dt / 2)} : 2 = ${fmt(th)}`])],
    ));
    return { steps };
  }
  steps.push(S(
    `Wie groß ist die Änderungsrate h′(${fmt(t2)}) beim zweiten Vorbeiflug?`,
    [text("Nutze, was du gerade berechnet hast."), bild, line(`h′(${fmt(t2)}) = `, num(-v1, { width: 3, unit: "m/s", mistakes: [
      mr(v1, "Jetzt fliegt der Ball nach unten. Die Höhe nimmt ab.", 0),
      mr(0, "Am Fenster ist der Ball nicht am höchsten Punkt, er bewegt sich noch.", 0),
    ] }))],
    "Schau dir die beiden Punkte im Bild an. Wie steil ist die Bahn jeweils?",
    "Die Bahn ist spiegelbildlich. Beim zweiten Mal ist sie genauso steil, aber in welche Richtung?",
    [wl("Spiegelung", "Beim Abstieg ist der Graph genauso steil wie beim Aufstieg, nur fällt er. Die Änderungsrate hat denselben Betrag mit umgekehrtem Vorzeichen.", undefined, [`h′(${fmt(t2)}) = −h′(${fmt(t1)}) = ${fmt(-v1)}`])],
  ));
  return { steps };
}

/** Stufe 3: Wurf vom Turm */
function turm(rng: Rng): Draft {
  const T1 = randInt(rng, 2, 6);
  const T2 = T1 + randInt(rng, 1, 4);
  const v0 = 5 * T1, vEnd = v0 - 10 * T2, H = 5 * T2 * (T2 - T1);
  const bild = turmBild(T1, T2);
  const intro = text(`Ein Ball wird oben auf einem Turm senkrecht hochgeworfen. Nach ${fmt(T1)} s ist er wieder auf Höhe der Turmspitze, nach ${fmt(T2)} s trifft er auf den Boden. ${G_SATZ}`);
  const s1 = S(
    "Mit welcher Änderungsrate startet der Ball?",
    [bild, line("h′(0) = ", num(v0, { width: 3, unit: "m/s", mistakes: [mr(10 * T1, "Nach der halben Zeit ist der Ball ganz oben, dort ist h′ gleich 0.", 0)] }))],
    "Wann ist der Ball ganz oben, und was ist h′ dort?",
    "Der Aufstieg dauert halb so lange wie Hin und Zurück bis zur Turmhöhe.",
    [wl("Höchster Punkt", "Auf gleicher Höhe liegen die Zeiten spiegelbildlich. Oben ist h′ gleich 0.", undefined, [`h′(${fmt(T1 / 2)}) = 0`]),
      wl("Zurückrechnen", "Bis oben sinkt h′ jede Sekunde um 10 m/s.", undefined, [`h′(0) = 10 · ${fmt(T1 / 2)} = ${fmt(v0)}`])],
  );
  const s2 = S(
    "Mit welcher Änderungsrate der Höhe trifft der Ball auf den Boden?",
    [text("Du kennst jetzt h′(0)."), bild, line(`h′(${fmt(T2)}) = `, num(vEnd, { width: 3, unit: "m/s", mistakes: [mr(-vEnd, "Beim Aufprall fliegt der Ball nach unten.", 0), mr(-v0, "So schnell ist er nur auf Höhe der Turmspitze. Danach fällt er weiter.", 0)] }))],
    "Wie verändert sich h′ vom Start bis zum Aufprall?",
    "Vom Start an vergehen so viele Sekunden, und jede nimmt 10 m/s weg.",
    [wl("Aufprall", "Von h′(0) wird jede Sekunde 10 abgezogen.", undefined, [`h′(${fmt(T2)}) = ${fmt(v0)} − 10 · ${fmt(T2)} = ${fmt(vEnd)}`])],
  );
  const s3 = S(
    "Wie hoch ist der Turm?",
    [text(`Die Höhe ist $h(t) = -5t^2 + ${v0}t + H$. Am Boden ist sie 0.`), bild, line("H = ", num(H, { width: 4, signed: false, unit: "m", mistakes: [mr(5 * T2 * T2, "Der Ball startet mit Schwung nach oben. Das fehlt in deiner Rechnung.", 0)] }))],
    "Zu welchem Zeitpunkt kennst du die Höhe?",
    "Setze den Aufprallzeitpunkt in h(t) ein und setze das Ergebnis gleich 0.",
    [wl("Gleichung", "Beim Aufprall ist h gleich 0.", undefined, [`−5 · ${fmt(T2 * T2)} + ${fmt(v0)} · ${fmt(T2)} + H = 0`, `H = ${fmt(H)}`])],
  );
  return { intro: [intro], steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-k11-betrag: Unter der Lupe

interface Lupe { tex: string; fn: string; knick: boolean; why: string }

function lupeItems(level: Level, rng: Rng): { knick: Lupe[]; glatt: Lupe[] } {
  const s = pick(rng, [1, 2, 3]);
  const m = pick(rng, [2, 3, 4]);
  const K = (tex: string, fn: string, why: string): Lupe => ({ tex, fn, knick: true, why });
  const G = (tex: string, fn: string, why: string): Lupe => ({ tex, fn, knick: false, why });
  if (level === 1) return {
    knick: [
      K(`${m}|x|`, `${m}*abs(x)`, "Links von 0 ist die Steigung negativ, rechts positiv. Beim Zoomen bleibt die Spitze."),
      K(`|x - ${s}|`, `abs(x-${s})`, `Bei x = ${s} springt die Steigung von −1 auf 1. Das ist ein Knick.`),
      K(`|x| + x`, "abs(x)+x", "Links von 0 ist der Wert 0, rechts 2x. Die Steigung springt von 0 auf 2."),
    ],
    glatt: [
      G(`x \\cdot |x|`, "x*abs(x)", "Bei 0 sind beide Steigungen 0. Trotz Betrag ist der Graph glatt."),
      G(`|x|^{2}`, "x^2", "Das Quadrat macht den Betrag überflüssig: |x|² ist x²."),
      G(`${m}x \\cdot |x|`, `${m}*x*abs(x)`, "Bei 0 sind beide Steigungen 0, auch mit Faktor."),
    ],
  };
  if (level === 2) return {
    knick: [
      K(`|x^{2} - ${s * s}|`, `abs(x^2-${s * s})`, `Bei x = ${s} und x = −${s} wird die Parabel nach oben geklappt. Dort entstehen Knicke.`),
      K(`x \\cdot |x| - |x|`, "x*abs(x)-abs(x)", "Nahe 0 verhält sich der Term wie −|x|. Das ist ein Knick."),
      K(`|x + ${s}| - |x - ${s}|`, `abs(x+${s})-abs(x-${s})`, "Die Steigung springt von 0 auf 2 und wieder auf 0."),
    ],
    glatt: [
      G(`(x - ${s}) \\cdot |x - ${s}|`, `(x-${s})*abs(x-${s})`, `An der Stelle ${s} sind beide Steigungen 0.`),
      G(`|x^{2} + ${s}|`, `x^2+${s}`, "Der Inhalt ist immer positiv. Der Betrag ändert nichts."),
      G(`x^{2} \\cdot |x|`, "x^2*abs(x)", "Bei 0 sind beide Steigungen 0."),
    ],
  };
  return {
    knick: [
      K(`x \\cdot |x - ${s}|`, `x*abs(x-${s})`, `Bei x = ${s} ist der Faktor x nicht 0. Der Knick des Betrags bleibt.`),
      K(`|x^{3} - ${s === 1 ? "" : s * s}x|`, `abs(x^3-${s * s}*x)`, "Überall, wo der Inhalt das Vorzeichen wechselt, wird umgeklappt und es entsteht eine Spitze."),
      K(`(x - ${s})^{2} \\cdot |x|`, `(x-${s})^2*abs(x)`, "Bei 0 ist der erste Faktor nicht 0. Der Knick des Betrags bleibt."),
    ],
    glatt: [
      G(`|x^{3}|`, "abs(x^3)", "An der Stelle 0 ist die Steigung von beiden Seiten 0."),
      G(`(x^{2} - ${s * s}) \\cdot |x^{2} - ${s * s}|`, `(x^2-${s * s})*abs(x^2-${s * s})`, "An den Vorzeichenwechseln sind beide Steigungen 0, der Faktor vor dem Betrag wird dort auch 0."),
      G(`x^{3} \\cdot |x|`, "x^3*abs(x)", "Bei 0 sind beide Steigungen 0."),
    ],
  };
}

function betrag(level: Level, rng: Rng): Draft {
  const pool = lupeItems(level, rng);
  const nk = randInt(rng, 1, 3);
  const items = shuffle(rng, [...shuffle(rng, pool.knick).slice(0, nk), ...shuffle(rng, pool.glatt).slice(0, 4 - nk)]);
  const label = (it: Lupe) => `$${it.tex}$`;
  const by = new Map(items.map((it) => [label(it), it]));
  const sel = pickMany(rng, items.filter((i) => i.knick).map(label), items.filter((i) => !i.knick).map(label), (o, missed) => {
    const it = by.get(o)!;
    return missed ? "Mindestens einen Knick hast du übersehen. Prüfe, wo im Betrag das Vorzeichen wechselt." : `Bei ${it.tex.includes("|") ? "diesem Term" : "diesem"} irrst du dich. Setze Werte links und rechts der kritischen Stelle ein.`;
  }, 0);
  const options = sel.t === "choice" ? sel.options : [];
  if (sel.t === "choice") sel.mistakes = sel.mistakes?.map((mm) => ({ ...mm, row: mm.option }));
  const bildVon = (it: Lupe): Content => ({ t: "coord", xMin: -4, xMax: 4, yMin: -10, yMax: 10, yStep: 2, graphs: [{ fn: it.fn, label: "f" }] });
  const s1 = S(
    "Unter der Lupe: Welche Graphen haben irgendwo einen Knick?",
    [text("Zoomst du an eine glatte Stelle heran, sieht der Graph wie eine Gerade aus. An einem Knick bleibt die Ecke. Wähle alle Funktionen mit Knick."), sel],
    "Ein Betrag macht nicht immer eine Ecke. Was passiert an der Stelle, an der sein Inhalt das Vorzeichen wechselt?",
    "Vergleiche die Steigung kurz links und kurz rechts dieser Stelle.",
    options.map((o) => { const it = by.get(o)!; return { ...wl(it.knick ? "Knick" : "Glatt", it.why, `f(x) = ${it.tex}`), show: [bildVon(it)] }; }),
  );
  // Beleg am Differenzenquotienten: die beiden Kandidaten bei 0
  const m = pick(rng, [2, 3, 4, 5]);
  const H = [0.1, -0.1];
  const tableRows = H.map((h) => [fmt(h), [num(r6(m * h * Math.abs(h) / h), { width: 5, mistakes: [mr(-r6(m * Math.abs(h)), "Im Zähler steht h · |h|, im Nenner h. Das h kürzt sich weg.", 0)] })], [num(r6((m * Math.abs(h)) / h), { width: 5, mistakes: h < 0 ? [mr(m, "Bei negativem h ist der Nenner negativ, der Betrag im Zähler aber nicht.", 0)] : [] })]]);
  const s2 = S(
    "Belege es mit Zahlen: Berechne die Steigungen der Sekanten ab x = 0.",
    [text(`Vergleiche $g(x) = ${m}x \\cdot |x|$ und $k(x) = ${m}|x|$. Gesucht ist jeweils der Differenzenquotient $\\frac{g(h) - g(0)}{h}$ beziehungsweise $\\frac{k(h) - k(0)}{h}$.`), tab(["h", "Wert für g", "Wert für k"], tableRows as never)],
    "Setze h ein und teile durch h. Achte auf das Vorzeichen von h.",
    "Der Betrag ist immer positiv, der Nenner h nicht.",
    [wl("Sekanten", "Bei g nähern sich beide Seiten derselben Zahl 0. Bei k bleiben rechts und links verschiedene Zahlen.", undefined, H.map((h) => `h = ${fmt(h)}: g liefert ${fmt(r6(m * Math.abs(h)))}, k liefert ${fmt(r6((m * Math.abs(h)) / h))}`))],
  );
  // Bauaufgabe
  const c = pick(rng, [1, 2, 3, 4]) * pick(rng, level === 3 ? [1] : [1, -1]);
  let s3;
  if (level === 3) {
    const cond = `x = ${c} or x = ${-c}`;
    const gap = (v: number) => num(v, { width: 3, decimal: false, accept: cond, distinct: "a", acceptMessage: "Mit diesem a bleiben zwei Knicke. Bei welcher Stelle verschwindet einer?" });
    s3 = S(
      "Baue eine Funktion mit genau einem Knick.",
      [text(`Gegeben ist $f(x) = (x - a) \\cdot |x^{2} - ${c * c}|$. Für welche zwei Werte von a hat f nur noch einen Knick?`), text("a = ", gap(c), "  oder  a = ", gap(-c))],
      "Wo liegen die Knicke des Betrags? Was macht ein Faktor, der dort 0 ist?",
      "Ein Faktor, der an einer Knickstelle 0 wird, glättet sie.",
      [wl("Knickstellen", `Der Betrag knickt bei x = ${fmt(c)} und x = ${fmt(-c)}.`), wl("Glätten", "Wird der Faktor (x − a) an einer dieser Stellen 0, verschwindet dort der Knick. Der andere bleibt.", undefined, [`a = ${fmt(c)} oder a = ${fmt(-c)}`])],
    );
  } else {
    s3 = S(
      "Baue eine glatte Funktion.",
      [text(`Gegeben ist $f(x) = (x - a) \\cdot |x ${c > 0 ? "-" : "+"} ${Math.abs(c)}|$. Für welches a hat der Graph keinen Knick?`), line("a = ", num(c, { width: 3, decimal: false, mistakes: [mr(-c, "Wo wechselt der Inhalt des Betrags das Vorzeichen? Achte auf das Vorzeichen.", 1), mr(0, "Mit a = 0 bleibt die Ecke an der Knickstelle des Betrags.", 1)].filter((v) => v.value !== c) }))],
      "Wo knickt der Betrag? Was macht ein Faktor, der dort 0 ist?",
      "Vergleiche mit x · |x|: Was haben Faktor und Betrag gemeinsam?",
      [wl("Knickstelle", `Der Betrag knickt bei x = ${fmt(c)}.`), wl("Glätten", "Wird der Faktor dort ebenfalls 0, entsteht die glatte Form x · |x|, nur verschoben.", undefined, [`a = ${fmt(c)}`])],
    );
  }
  return { steps: [s1, s2, s3] };
}

export const knobelK11AbleitungBlocks: BlockDef[] = [
  block("knobel-k11-gleichsteil", gleichsteil),
  block("knobel-k11-rakete", rakete),
  block("knobel-k11-betrag", betrag),
];
