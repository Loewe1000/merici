// Hilfen für knobel-k11-umkehr (knobel-k11-2-funktionen.ts): Umkehren ohne zu rechnen. Punkte an y = x spiegeln,
// Umkehrbarkeit begründen (Auswahl), Einschränkung als Intervall, Term der Umkehrfunktion.

import type { GridPointGap, Level, Pt, Rng, Step } from "../types";
import { fmt, line, mr, num, pick, pickOne, randInt, retry, S, text, wl } from "./util-knobel-k11";
import { coord, type Win } from "./util-k8-k4";

const W6: Win = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
const inWin = (p: Pt) => Math.abs(p[0]) <= 6 && Math.abs(p[1]) <= 6;
const t = (v: number) => fmt(v);
const nz = (rng: Rng, lo: number, hi: number): number => retry(() => { const v = randInt(rng, lo, hi); return v === 0 ? null : v; });
const AXIS = { fn: "x", dashed: true, color: "muted" as const, label: "y = x" };

/** Punkt setzen: gespiegelter Punkt mit Rückmeldung für typische Fehllagen */
function mirrorGap(label: string, P: Pt): GridPointGap {
  const Pi: Pt = [P[1], P[0]];
  const wrong: [Pt, string][] = [
    [P, "Das ist der Punkt selbst. Bei der Spiegelung an y = x werden x und y getauscht."],
    [[-P[1], -P[0]], "Dieser Punkt entsteht durch Spiegelung an y = −x, nicht an y = x."],
    [[-P[0], P[1]], "Das ist eine Spiegelung an der y-Achse. Die gestrichelte Gerade ist y = x."],
    [[P[0], -P[1]], "Das ist eine Spiegelung an der x-Achse. Die gestrichelte Gerade ist y = x."],
  ];
  const seen = new Set<string>();
  const mistakes = wrong.filter(([p]) => {
    const key = p.join("|");
    if (!inWin(p) || (p[0] === Pi[0] && p[1] === Pi[1]) || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(([at, message]) => ({ at, message, code: "spiegel.achse" }));
  return { gap: "gridpoint", label, answer: Pi, mistakes };
}

function umkehrStufe1(rng: Rng): Step[] {
  const p = retry(() => {
    const k = pick(rng, [1, 2, 3]), c = randInt(rng, -2, 2);
    const fa = c + 1 + k, fb = c - 1 - k; // f(1), f(−1)
    const askAt = pick(rng, [-1, 1]);
    const y0 = askAt === 1 ? fa : fb;
    if (Math.abs(y0) <= 1) return null;
    const other = askAt === 1 ? fb : fa, otherX = askAt === 1 ? -1 : 1;
    if (other === otherX) return null;
    return { k, c, fa, fb, askAt, y0 };
  });
  const { k, c, fa, fb, askAt, y0 } = p;
  const fn = `x^3+${k}*x+(${c})`;
  const marked: Pt = [askAt === 1 ? -1 : 1, askAt === 1 ? fb : fa];
  const A: Pt = marked;
  const figure1 = coord(W6, { graphs: [{ fn, label: "f" }, AXIS], points: [{ at: A, label: "A", place: "se" }], place: [mirrorGap("A′", A)] });
  const mirror = S("Spiegele den Punkt A an der gestrichelten Geraden y = x. A liegt auf dem Graphen von f.",
    [text("Der Graph der Umkehrfunktion entsteht durch Spiegelung des Graphen von f an der Geraden y = x. Es genügt, einzelne Punkte zu spiegeln."), figure1],
    `A hat die Koordinaten (${t(A[0])} | ${t(A[1])}). Welche dieser beiden Zahlen wird nach dem Spiegeln die x-Koordinate?`,
    "Beim Spiegeln an y = x tauschen x und y ihre Rollen. Das Vorzeichen bleibt, wie es ist.",
    [wl("Regel", "Beim Spiegeln an y = x werden die Koordinaten vertauscht: Aus dem x-Wert wird der y-Wert und umgekehrt."),
      wl("Punkt spiegeln", `A(${t(A[0])} | ${t(A[1])}) wird zu A′(${t(A[1])} | ${t(A[0])}). Dieser Punkt liegt auf dem Graphen der Umkehrfunktion.`)]);
  const inv = S(`Lies am Graphen von f ab: Für welches x gilt f(x) = ${t(y0)}?`,
    [text(`Gesucht ist die Zahl, die ${t(y0)} als Funktionswert hat. Das ist der Wert der Umkehrfunktion an der Stelle ${t(y0)}.`), coord(W6, { graphs: [{ fn, label: "f" }], hlines: [{ y: y0 }] }),
      line(`f⁻¹(${t(y0)}) = `, num(askAt, { width: 3, mistakes: [mr(y0, `Das ist der y-Wert, den du schon kennst. Gesucht ist der x-Wert, bei dem der Graph die Höhe ${t(y0)} hat.`, 0), mr(1 / y0, `Der Kehrwert von ${t(y0)} ist etwas anderes: Die Umkehrfunktion kehrt die Zuordnung um, nicht die Zahl.`, 1)] }))],
    `Gehe auf der y-Achse zur Höhe ${t(y0)} und dann waagerecht zum Graphen. Welche x-Stelle gehört zu diesem Punkt?`,
    "Die gestrichelte Linie zeigt die Höhe. Lies dort, wo sie den Graphen schneidet, die x-Koordinate ab.",
    [wl("Ablesen", `f⁻¹(${t(y0)}) ist die Stelle x, an der f den Wert ${t(y0)} annimmt. Die waagerechte Linie in der Höhe ${t(y0)} trifft den Graphen genau einmal, bei x = ${t(askAt)}.`),
      wl("Kein Kehrwert", `f⁻¹ ist keine Division. Gesucht ist nicht der Kehrwert ${y0 < 0 ? "−" : ""}1/${Math.abs(y0)} der Zahl, sondern die Stelle x, an der f den Wert ${t(y0)} annimmt.`)]);
  const correct = pick(rng, ["Waagerechte Geraden treffen den Graphen höchstens einmal. Darum gehört zu einem y-Wert nur ein x-Wert.", "Waagerechte Geraden schneiden den Graphen nie zweimal. Darum ist jedem y-Wert höchstens ein x-Wert zugeordnet."]);
  const why = S("Warum hat f auf ganz ℝ eine Umkehrfunktion?",
    [text("Der Graph von f steigt von links nach rechts immer weiter."), pickOne(rng, correct, [
      ["Der Graph ist eine zusammenhängende Kurve ohne Lücke und Sprung. Darum lässt sich die Funktion umkehren.", "Eine Parabel ist auch zusammenhängend und hat keine Umkehrfunktion. Prüfe mit waagerechten Geraden."],
      ["Die Funktion ist für alle reellen Zahlen x definiert. Darum hat sie eine Umkehrfunktion, die man angeben kann.", "Auch f(x) = x² ist für alle x definiert und lässt sich nicht umkehren. Wie oft trifft eine waagerechte Gerade den Graphen?"],
      ["Der Graph ist punktsymmetrisch zum Ursprung. Darum ist die Funktion umkehrbar, ohne dass man etwas prüft.", "Punktsymmetrie allein genügt nicht. Prüfe, wie oft eine waagerechte Gerade den Graphen trifft."],
    ], 0)],
    "Was muss für die Zuordnung von y-Werten zu x-Werten gelten, damit man sie umkehren kann?",
    "Zeichne waagerechte Geraden ein. Was fällt dir an ihren Schnittpunkten mit dem Graphen auf?",
    [wl("Eindeutig umkehrbar", "Eine Funktion lässt sich umkehren, wenn zu jedem y-Wert höchstens ein x-Wert gehört. Das prüft man mit waagerechten Geraden: Jede trifft den Graphen höchstens einmal.")]);
  return [mirror, inv, why];
}

function umkehrStufe2(rng: Rng): Step[] {
  const { d, e, s } = retry(() => {
    const d = nz(rng, -3, 3), e = randInt(rng, -3, 2), s = pick(rng, [-1, 1]);
    if (e === d || e + 4 === d + 2 * s) return null;
    const pts: Pt[] = [[d, e], [d + s, e + 1], [d + 2 * s, e + 4]];
    if (pts.some((q) => !inWin(q) || !inWin([q[1], q[0]]))) return null;
    return { d, e, s };
  });
  const fn = `(x-(${d}))^2+(${e})`;
  const fTex = `f(x) = (x ${d > 0 ? "-" : "+"} ${Math.abs(d)})^2 ${e === 0 ? "" : e > 0 ? `+ ${e}` : `- ${-e}`}`;
  const full = coord(W6, { graphs: [{ fn, label: "f" }], hlines: [{ y: e + 4 }] });
  const correct = `Die waagerechte Gerade y = ${t(e + 4)} schneidet den Graphen zweimal. Zu diesem y-Wert gehören zwei x-Werte.`;
  const why = S("Warum hat f auf ganz ℝ keine Umkehrfunktion?",
    [text(`Die Funktion ist $${fTex}$. Die gestrichelte Linie zeigt die Höhe y = ${t(e + 4)}.`), full, pickOne(rng, correct, [
      [`Der Graph ist nach oben geöffnet. Darum hat f nie eine Umkehrfunktion, auch nicht für die Höhe y = ${t(e + 4)}.`, "Diese Regel gibt es nicht. Wichtig ist, wie oft eine waagerechte Gerade den Graphen trifft."],
      [`Der Graph hat den Tiefpunkt S(${t(d)} | ${t(e)}). An der Stelle x = ${t(d)} ist die Funktion nicht definiert.`, "Am Tiefpunkt ist f ganz normal definiert. Wie viele x-Werte gehören zu y-Werten über dem Tiefpunkt?"],
      [`Der Graph geht nicht durch den Ursprung (0 | 0). Nur Funktionen durch den Ursprung haben eine Umkehrfunktion.`, "Das stimmt nicht: Es kommt darauf an, wie oft eine waagerechte Gerade den Graphen trifft."],
    ], 0)],
    "Betrachte eine waagerechte Linie über dem Tiefpunkt. Was passiert mit der Zuordnung von y zu x?",
    "Lies am Graphen ab, wo die gestrichelte Linie den Graphen schneidet. Wie viele Schnittpunkte siehst du?",
    [wl("Waagerechte Gerade", `Die Gerade y = ${t(e + 4)} schneidet den Graphen an zwei Stellen. Der y-Wert ${t(e + 4)} gehört also zu zwei x-Werten, und die Umkehrung wäre nicht eindeutig.`)]);
  // Ast
  const side = s === 1 ? "rechten" : "linken";
  const dom: [number, number] = s === 1 ? [d, 6] : [-6, d];
  const branch = (extra: Record<string, unknown> = {}) => ({ fn, domain: dom, label: "f", ...extra });
  const P: Pt[] = [[d, e], [d + s, e + 1], [d + 2 * s, e + 4]];
  const names = ["P", "Q", "R"];
  const place = P.map((q, i) => mirrorGap(`${names[i]}′`, q));
  const figure = coord(W6, { graphs: [branch(), AXIS], points: P.map((q, i) => ({ at: q, label: names[i], place: i === 0 ? "s" as const : "se" as const })), place });
  const mirror = S(`Wir betrachten nur den ${side} Ast von f, also x ${s === 1 ? "≥" : "≤"} ${t(d)}. Spiegele P, Q und R an y = x.`,
    [text("Auf einem Ast ist f umkehrbar. Der gespiegelte Ast ist dann der Graph der Umkehrfunktion."), figure],
    "Beim Spiegeln an y = x tauschen x und y ihre Rollen. Lies die Koordinaten von P, Q und R ab und vertausche sie.",
    `P hat die Koordinaten (${t(P[0][0])} | ${t(P[0][1])}). Welche Zahl wird nach dem Spiegeln die x-Koordinate?`,
    [wl("Regel", "Beim Spiegeln an y = x werden x und y vertauscht."),
      wl("Drei Punkte", `P(${t(P[0][0])} | ${t(P[0][1])}), Q(${t(P[1][0])} | ${t(P[1][1])}) und R(${t(P[2][0])} | ${t(P[2][1])}) werden zu P′(${t(P[0][1])} | ${t(P[0][0])}), Q′(${t(P[1][1])} | ${t(P[1][0])}) und R′(${t(P[2][1])} | ${t(P[2][0])}).`)]);
  const y1 = e + 4, x1 = d + 2 * s;
  const read = S(`Lies am gespiegelten Ast ab: Wie groß ist f⁻¹(${t(y1)})?`,
    [text(`Die Umkehrfunktion gehört zum ${side} Ast von f.`), line(`f⁻¹(${t(y1)}) = `, num(x1, { width: 3, mistakes: [mr(d - 2 * s, `Das wäre der Wert auf dem ${s === 1 ? "linken" : "rechten"} Ast. Für welchen Ast gilt die Umkehrfunktion hier?`, 1), mr(y1, `Das ist der y-Wert von f. Gesucht ist die Stelle x, an der f diesen Wert hat.`, 0)] }))],
    `Wo liegt R′ im Bild? Der Wert f⁻¹(${t(y1)}) ist der y-Wert von R′.`,
    `Auf dem ${side} Ast gehört zur Höhe ${t(y1)} genau ein x-Wert. Welcher?`,
    [wl("Am Ast ablesen", `f⁻¹(${t(y1)}) ist die Stelle auf dem ${side} Ast, an der f den Wert ${t(y1)} hat. Das ist der Punkt R mit x = ${t(x1)}.`),
      wl("Anderer Ast", `Auf dem ${s === 1 ? "linken" : "rechten"} Ast läge die Stelle ${t(d - 2 * s)}. Eine Umkehrfunktion kann aber nur einen der beiden Äste benutzen.`)]);
  return [why, mirror, read];
}

function umkehrStufe3(rng: Rng): Step[] {
  const { d, e } = retry(() => {
    const d = nz(rng, -3, 3), e = randInt(rng, -3, 3);
    return e === d ? null : { d, e };
  });
  const fn = `(x-(${d}))^2+(${e})`;
  const fTex = `f(x) = (x ${d > 0 ? "-" : "+"} ${Math.abs(d)})^2 ${e === 0 ? "" : e > 0 ? `+ ${e}` : `- ${-e}`}`;
  const graph = coord(W6, { graphs: [{ fn, label: "f" }] });
  const acceptMsg = "Bei diesem a ist f auf [a; ∞[ nicht umkehrbar, oder die Höhe der gesuchten Stelle gehört nicht zum Wertebereich.";
  const y1 = e + 4;
  const gap = (v: number) => num(v, { width: 3, decimal: false, accept: `x >= ${d} and x <= ${d + 2}`, distinct: "a", acceptMessage: acceptMsg });
  const many = S(`Nenne zwei verschiedene ganze Werte für a, bei denen f auf [a; ∞[ umkehrbar ist und f⁻¹(${t(y1)}) definiert ist.`,
    [text(`Die Funktion ist $${fTex}$. Die Umkehrfunktion ist nur an Stellen definiert, die f auf dem Intervall als Wert annimmt.`), graph, text("a = ", gap(d + 1), "  und  a = ", gap(d + 2))],
    "Wo liegt der Scheitel von f? Rechts davon trifft eine waagerechte Gerade den Graphen nie zweimal.",
    "Prüfe, ob rechts von deiner Grenze jede waagerechte Gerade den Graphen höchstens einmal trifft.",
    [wl("Scheitel als Grenze", `Links vom Scheitel x = ${t(d)} fällt der Graph, rechts davon steigt er. Ein Intervall [a; ∞[ darf also nicht über den Scheitel hinaus nach links reichen.`),
      wl("Wertebereich", `Auf [a; ∞[ beginnt der Wertebereich bei f(a). Die Höhe ${t(y1)} muss dazugehören, also f(a) ≤ ${t(y1)}. Das gilt für a bis ${t(d + 2)}.`, undefined, [`f(${t(d + 2)}) = ${t(4 + e)}`]),
      wl("Passende Werte", `Passend sind alle ganzen Zahlen von ${t(d)} bis ${t(d + 2)}, zum Beispiel ${t(d + 1)} und ${t(d + 2)}.`)]);
  const best = S("Für welchen Wert von a ist f auf [a; ∞[ umkehrbar und f⁻¹ an möglichst vielen Stellen definiert?",
    [text(`Der Definitionsbereich von f⁻¹ ist der Wertebereich von f auf [a; ∞[. Er soll so groß wie möglich sein. Funktion: $${fTex}$.`),
      line("a = ", num(d, { width: 3, decimal: false, mistakes: [
        mr(d + 1, `Mit a = ${t(d + 1)} ist f umkehrbar, aber der Wertebereich beginnt erst bei ${t(1 + e)}. Es geht mit einem tieferen Anfang.`, 1),
        mr(e, "Das ist die Höhe des tiefsten Punktes. Gesucht ist die x-Stelle, bei der er liegt.", 0),
      ].filter((m) => m.value !== d) }))],
    "Der Wertebereich beginnt bei f(a). Wann ist dieser Anfang so tief wie möglich?",
    "Auf [a; ∞[ steigt f, also ist f(a) der kleinste Wert. Wo ist f insgesamt am kleinsten?",
    [wl("Kleinster Wert", `Auf [a; ∞[ ist f(a) der kleinste Funktionswert. Der tiefste Punkt des ganzen Graphen ist der Scheitel (${t(d)} | ${t(e)}).`),
      wl("Größter Wertebereich", `Beginnt das Intervall im Scheitel, ist der Wertebereich [${t(e)}; ∞[ und damit so groß wie möglich. Also ist a = ${t(d)}.`)]);
  const P: Pt = [d, e];
  const startFig = coord(W6, { graphs: [{ fn, domain: [d, 6], label: "f" }, AXIS], points: [{ at: P, label: "S", place: "s" }], place: [mirrorGap("S′", P)] });
  const start = S("Der Graph von f⁻¹ beginnt im gespiegelten Anfangspunkt des Astes. Setze den Punkt S′.",
    [text(`Wir betrachten f auf [${t(d)}; ∞[. Der Ast beginnt im Scheitel S.`), startFig],
      "S liegt auf dem Ast. Der Graph von f⁻¹ entsteht durch Spiegelung an y = x.",
    `S hat die Koordinaten (${t(d)} | ${t(e)}). Welche Zahl wird nach dem Spiegeln die x-Koordinate?`,
    [wl("Anfangspunkt", "Der Ast von f beginnt im Scheitel S. Beim Spiegeln wird daraus der Anfangspunkt des Graphen von f⁻¹."),
      wl("Koordinaten tauschen", `S(${t(d)} | ${t(e)}) wird zu S′(${t(e)} | ${t(d)}). Der Graph von f⁻¹ beginnt also bei x = ${t(e)}, so wie es der Wertebereich [${t(e)}; ∞[ von f verlangt.`)]);
  return [many, best, start];
}

export function umkehrSteps(level: Level, rng: Rng): Step[] {
  return level === 1 ? umkehrStufe1(rng) : level === 2 ? umkehrStufe2(rng) : umkehrStufe3(rng);
}

