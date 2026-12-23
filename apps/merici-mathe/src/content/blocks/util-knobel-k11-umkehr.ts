// Hilfen für knobel-k11-umkehr (knobel-k11-2-funktionen.ts): Umkehren ohne zu rechnen. Punkte an y = x spiegeln,
// Umkehrbarkeit begründen (Auswahl), Einschränkung als Intervall, Term der Umkehrfunktion.

import type { GridPointGap, Level, Pt, Rng, Step } from "../types";
import { fmt, line, mr, num, pick, pickMany, pickOne, randInt, retry, S, shuffle, text, wl } from "./util-knobel-k11";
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


// ---------------------------------------------------------------------------
// Rätsel um die Zahlenmaschine: codieren, decodieren, selbst decodierend

function raetsel1(rng: Rng): Step[] {
  const p = retry(() => {
    const k = pick(rng, [1, 2, 3, 4, 5]), r = pick(rng, [-2, -1, 1, 2]);
    const c = -(r * r * r + (k - 1) * r);
    const f = (x: number) => x * x * x + k * x + c;
    const x0 = pick(rng, [-2, -1, 0, 1, 2]);
    const y0 = f(x0);
    // Ausgabe im Grafikfenster, damit man sie auch am Graphen ablesen kann
    if (x0 === r || y0 === x0 || Math.abs(y0) > 14 || Math.abs(c) > 12) return null;
    // zweite Frage: zweimal hintereinander codiert
    const a0 = pick(rng, [-2, -1, 0, 1, 2]);
    const a1 = f(a0), a2 = f(a1);
    if (a0 === r || a0 === x0 || Math.abs(a1) > 6 || Math.abs(a2) > 250 || a2 === y0) return null;
    return { k, r, c, x0, y0, a0, a1, a2 };
  });
  const { k, r, c, x0, y0, a0, a1, a2 } = p;
  const fTex = `f(x) = x^3 + ${k === 1 ? "" : k}x${c === 0 ? "" : c > 0 ? ` + ${c}` : ` - ${-c}`}`;
  const fn = `x^3+${k}*x+(${c})`;
  const bild = coord(W6, { graphs: [{ fn, label: "f" }] });
  const dec = S(`Die Maschine hat die Zahl ${t(y0)} ausgegeben. Welche Zahl wurde hineingesteckt?`,
    [text(`Eine Zahlenmaschine codiert jede Zahl x mit $${fTex}$. Der Decodierer f⁻¹ macht das rückgängig.`), coord({ xMin: -4, xMax: 4, yMin: -16, yMax: 16, yStep: 2 }, { graphs: [{ fn, label: "f" }] }), line(`f⁻¹(${t(y0)}) = `, num(x0, { width: 3, decimal: false, mistakes: [mr(y0, "Das ist die ausgegebene Zahl. Gesucht ist die Zahl, die hineinging.", 0), ...(1 / y0 !== x0 && y0 !== 0 ? [mr(1 / y0, "Der Decodierer ist kein Kehrwert. Er sucht die Eingabe zur Ausgabe.", 0)] : [])] }))],
    "Welches x liefert genau diese Ausgabe?",
    "Probiere kleine ganze Zahlen in f aus oder lies am Graphen ab.",
    [wl("Decodieren heißt suchen", `Gesucht ist das x mit f(x) = ${t(y0)}. Einsetzen zeigt, dass x = ${t(x0)} passt.`, undefined, [`f(${t(x0)}) = ${t(y0)}`])]);
  const same = S("Bei welcher Zahl geben Codierer und Decodierer dasselbe aus?",
    [text(`Gesucht ist eine ganze Zahl x mit f(x) = f⁻¹(x). Die Maschine ist $${fTex}$.`), bild, line("x = ", num(r, { width: 3, decimal: false, mistakes: [mr(-r, "Rechne f an dieser Stelle aus. Kommt die Zahl selbst heraus?", 1)] }))],
    "Wie hängen die Graphen von f und f⁻¹ zusammen? Wo können sie sich treffen?",
    "Die Graphen sind an der Geraden y = x gespiegelt. Bei welchen Punkten hat die Spiegelung keinen Einfluss?",
    [wl("Spiegelung", "Der Graph von f⁻¹ entsteht durch Spiegelung an y = x. Weil f immer steigt, treffen sich f und f⁻¹ nur auf dieser Geraden."),
      { ...wl("Gleichung", "Auf der Geraden y = x gilt f(x) = x. Probiere kleine ganze Zahlen.", undefined, [`x³${k === 1 ? "" : k === 2 ? " + x" : ` + ${k - 1}x`}${c === 0 ? "" : c > 0 ? ` + ${c}` : ` − ${-c}`} = 0`, `f(${t(r)}) = ${t(r)}`]), show: [coord(W6, { graphs: [{ fn, label: "f" }, AXIS] })] }]);
  const twice = S(`Zweimal codiert: Am Ende kam ${t(a2)} heraus. Mit welcher Zahl fing es an?`,
    [text(`Jemand steckt eine Zahl in die Maschine $${fTex}$ und das Ergebnis gleich noch einmal hinein.`), line("Startzahl: ", num(a0, { width: 3, decimal: false, mistakes: [mr(a1, "Das ist die Zahl nach dem ersten Durchlauf. Einmal musst du noch zurück.", 0)].filter((m) => m.value !== a0) }))],
    "Gehe rückwärts, einen Durchlauf nach dem anderen.",
    "Welche Zahl muss beim zweiten Durchlauf hineingegangen sein? Decodiere danach noch einmal.",
    [wl("Zweiten Durchlauf zurück", `Gesucht ist die Zahl, aus der ${t(a2)} wird.`, undefined, [`f(${t(a1)}) = ${t(a2)}`]),
      wl("Ersten Durchlauf zurück", `Nun ist die Zahl gesucht, aus der ${t(a1)} wird.`, undefined, [`f(${t(a0)}) = ${t(a1)}`])]);
  return [dec, same, twice];
}

function raetsel2(rng: Rng): Step[] {
  const { d, e } = retry(() => {
    const d = nz(rng, -3, 3), e = randInt(rng, -3, 2);
    return e === d || Math.abs(d + 2) > 6 || Math.abs(d - 2) > 6 ? null : { d, e };
  });
  const y1 = e + 4;
  const fn = `(x-(${d}))^2+(${e})`;
  const fTex = `f(x) = (x ${d > 0 ? "-" : "+"} ${Math.abs(d)})^2 ${e === 0 ? "" : e > 0 ? `+ ${e}` : `- ${-e}`}`;
  const cond = `x = ${d - 2} or x = ${d + 2}`;
  const gap = (v: number) => num(v, { width: 3, decimal: false, accept: cond, distinct: "c", acceptMessage: "Bei dieser Zahl kommt nicht die gesuchte Ausgabe heraus. Setze sie ein." });
  const crack = S(`Die Maschine gibt ${t(y1)} aus. Welche Zahlen könnten hineingesteckt worden sein?`,
    [text(`Die Maschine codiert mit $${fTex}$. Gib beide Möglichkeiten an.`), coord(W6, { graphs: [{ fn, label: "f" }] }), text("x = ", gap(d - 2), "  oder  x = ", gap(d + 2))],
    "Löse die Gleichung, die die Ausgabe vorgibt. Wie viele Lösungen gibt es?",
    "Die Klammer im Quadrat darf positiv oder negativ sein.",
    [wl("Zwei Eingaben", `Zum Wert ${t(y1)} gehören zwei Stellen. Der Decodierer wüsste nicht, welche er nehmen soll.`, undefined, [`f(${t(d - 2)}) = ${t(y1)}`, `f(${t(d + 2)}) = ${t(y1)}`])]);
  const m = pick(rng, [1, 3]);
  const y2 = e + m * m;
  const range = S(`Erlaubt sind nur Eingaben x ≥ a. Wie klein und wie groß darf a sein, wenn ${t(y2)} noch als Ausgabe vorkommen soll?`,
    [text(`Maschine: $${fTex}$. Außerdem soll jede Ausgabe eindeutig decodierbar sein.`),
      text("a geht von ", num(d, { width: 3, decimal: false, mistakes: [mr(d - m, "Ab dieser Grenze kommen manche Ausgaben doppelt vor.", 0), mr(e, "Das ist die kleinste Ausgabe. a ist eine Eingabe.", 0)].filter((v) => v.value !== d) }),
        " bis ", num(d + m, { width: 3, decimal: false, mistakes: [mr(d - m, "Auch diese Eingabe liefert die Ausgabe. Mit dieser Grenze sind aber Ausgaben doppelt.", 1), mr(y2, "Das ist die Ausgabe. a ist eine Eingabe.", 1)].filter((v) => v.value !== d + m) }), ".")],
    "Zwei Bedingungen: keine Ausgabe doppelt, und die verlangte Ausgabe muss noch dabei sein.",
    "Wo kehrt der Graph um? Und welche Eingabe rechts davon liefert die verlangte Ausgabe?",
    [wl("Eindeutig", `Links vom Scheitel fällt der Graph, rechts davon steigt er. Also darf a nicht kleiner als ${t(d)} sein.`, undefined, [`a ≥ ${t(d)}`]),
      wl("Ausgabe erhalten", `Rechts vom Scheitel gehört ${t(y2)} zur Eingabe ${t(d + m)}. Diese Eingabe muss erlaubt bleiben.`, undefined, [`f(${t(d + m)}) = ${t(y2)}`, `a ≤ ${t(d + m)}`])]);
  const P: Pt[] = [[d, e], [d + 1, e + 1], [d + 2, e + 4]].filter((q) => inWin(q as Pt) && inWin([q[1], q[0]])) as Pt[];
  const names = ["P", "Q", "R"];
  const mirror = S("So sieht der Decodierer aus: Spiegle die markierten Punkte an y = x.",
    [text(`Die Maschine arbeitet nur noch mit x ≥ ${t(d)}.`), coord(W6, { graphs: [{ fn, domain: [d, 6], label: "f" }, AXIS], points: P.map((q, i) => ({ at: q, label: names[i] })), place: P.map((q, i) => mirrorGap(`${names[i]}′`, q)) })],
    "Beim Decodieren tauschen Eingabe und Ausgabe ihre Rollen.",
    "Vertausche bei jedem Punkt die beiden Koordinaten.",
    [wl("Tauschen", "Der Graph des Decodierers ist der Graph von f an y = x gespiegelt. Aus (x | y) wird (y | x).")]);
  return [crack, range, mirror];
}

function raetsel3(rng: Rng): Step[] {
  const { d, s } = retry(() => {
    const d = nz(rng, -4, 4), s = randInt(rng, 1, 5);
    return s === Math.abs(d) ? null : { d, s };
  });
  const q = s * s - d * d; // f(x) = (d·x + q)/(x − d) lässt d ± s fest
  const n = pick(rng, [3, 4, 5, 6, 8]), c = pick(rng, [1, 2, 3]), m = pick(rng, [2, 3, 5]);
  type Masch = { tex: string; ok: boolean; why: string };
  const self: Masch[] = [
    { tex: `f(x) = ${n} - x`, ok: true, why: `Aus x wird ${n} − x, und daraus wird ${n} − (${n} − x) = x.` },
    { tex: `f(x) = \\frac{${n}}{x}`, ok: true, why: `Zweimal ${n} geteilt durch die Zahl ergibt wieder die Startzahl.` },
    { tex: `f(x) = ${c} + \\frac{${n}}{x - ${c}}`, ok: true, why: `Nach dem ersten Durchlauf ist f(x) − ${c} = ${n} : (x − ${c}). Der zweite Durchlauf dreht das wieder um.` },
    { tex: `f(x) = -x - ${n}`, ok: true, why: `Aus x wird −x − ${n}, und daraus wird x + ${n} − ${n} = x.` },
  ];
  const other: Masch[] = [
    { tex: `f(x) = x - ${n}`, ok: false, why: `Zweimal wird ${n} abgezogen. Man landet bei x − ${2 * n}.` },
    { tex: `f(x) = ${m}x`, ok: false, why: `Zweimal mal ${m} ergibt ${m * m}x.` },
    { tex: `f(x) = \\frac{${n}}{x} + ${c}`, ok: false, why: "Setze eine Zahl zweimal nacheinander ein. Sie kommt nicht zurück." },
    { tex: `f(x) = \\frac{${n}}{x - ${c}}`, ok: false, why: "Setze eine Zahl zweimal nacheinander ein. Sie kommt nicht zurück." },
    { tex: `f(x) = ${m}x - ${n}`, ok: false, why: `Vor x steht nach zwei Durchläufen ${m * m}, nicht 1.` },
  ];
  const nOk = pick(rng, [2, 3]);
  const shown = [...shuffle(rng, self).slice(0, nOk), ...shuffle(rng, other).slice(0, 5 - nOk)];
  const by = new Map(shown.map((v) => [`$${v.tex}$`, v]));
  const choice = pickMany(rng, shown.filter((v) => v.ok).map((v) => `$${v.tex}$`), shown.filter((v) => !v.ok).map((v) => `$${v.tex}$`),
    (_, missed) => (missed ? "Du hast eine passende Maschine übersehen. Teste jede mit einer Zahl zweimal nacheinander." : "Stecke eine Zahl hinein und das Ergebnis noch einmal. Kommt die Startzahl zurück?"), 0);
  if (choice.t === "choice") choice.mistakes = choice.mistakes?.map((v) => ({ ...v, row: v.option }));
  const options = choice.t === "choice" ? choice.options : [];
  const lin = S("Welche Maschinen decodieren sich selbst?",
    [text("Zweimal hintereinander durch dieselbe Maschine, und die Startzahl ist wieder da. Wähle alle passenden."), choice],
    "Teste jede Maschine mit einer Zahl. Gehe dann mit dem Ergebnis noch einmal hinein.",
    "Ein einzelner Test kann täuschen. Rechne f(f(x)) mit x aus.",
    options.map((o) => { const v = by.get(o)!; return wl(v.ok ? "Passt" : "Passt nicht", v.why, v.tex); }));
  const nenner = `x ${d > 0 ? "−" : "+"} ${Math.abs(d)}`;
  const zaehlerQ = `${q < 0 ? "−" : "+"} ${Math.abs(q)}`;
  const box = S("Welche Zahl gehört in die Lücke, damit sich auch diese Maschine selbst decodiert?",
    [text(`Die Maschine rechnet f(x) = (□ · x ${zaehlerQ}) : (${nenner}). Wähle die Zahl für □ so, dass f(f(x)) = x ist.`), line("□ = ", num(d, { width: 3, decimal: false, mistakes: [mr(-d, "Setze zur Probe x = 0 ein und dann das Ergebnis noch einmal. Kommt 0 heraus?", 1)] }))],
    "Teste mit x = 0: Was kommt zweimal hintereinander heraus?",
    "Stecke 0 hinein, das Ergebnis wieder hinein und setze die Ausgabe gleich 0.",
    [wl("Test mit 0", "Aus 0 wird eine Zahl. Steckt man sie wieder hinein, soll 0 herauskommen. Dann muss der Zähler 0 sein."),
      wl("Lücke", "Das gilt nur, wenn die Zahl vor x zum Nenner passt.", undefined, [`□ = ${t(d)}`])]);
  const fix = (v: number) => num(v, { width: 3, decimal: false, accept: `x = ${d + s} or x = ${d - s}`, distinct: "fx", acceptMessage: "Diese Zahl bleibt nicht gleich. Setze sie ein." });
  const same = S("Welche beiden Zahlen lässt diese Maschine unverändert?",
    [text(`Die Maschine rechnet f(x) = (${t(d)} · x ${zaehlerQ}) : (${nenner}).`), text("x = ", fix(d - s), "  und  x = ", fix(d + s))],
    "Unverändert heißt f(x) = x. Stelle die Gleichung auf.",
    "Multipliziere mit dem Nenner und löse die quadratische Gleichung.",
    [wl("Gleichung", "Setze f(x) gleich x und multipliziere mit dem Nenner.", undefined, [`x · (${nenner}) = ${d === 1 ? "" : d === -1 ? "−" : t(d)}x ${zaehlerQ}`, `(x ${d > 0 ? "−" : "+"} ${Math.abs(d)})² = ${s * s}`]),
      wl("Lösen", "Zieh die Wurzel. Es gibt eine Lösung mit plus und eine mit minus.", undefined, [`x = ${t(d - s)} oder x = ${t(d + s)}`])]);
  return [lin, box, same];
}

export function umkehrRaetselSteps(level: Level, rng: Rng): Step[] {
  return level === 1 ? raetsel1(rng) : level === 2 ? raetsel2(rng) : raetsel3(rng);
}
