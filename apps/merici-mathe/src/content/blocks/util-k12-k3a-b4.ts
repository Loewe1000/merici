// Jahrgang 12/13 · Streifzug „Analyse: Integral“ (Agent A): integral-riemann-arten, integral-stammfkt-existenz.
// Gemeinsame Blöcke (gA und eA): nur Rechtecksummen, Integrierbarkeit und Stammfunktion bei Sprüngen.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import { coin, fxFn, fxPoly, fxVal, mcq, mcqMulti, mk, num, pick, randInt, retry, rq, shuffle, step, t, text, tx, wl, type Draft, type Opt } from "./util-k12-k2";
import { al, fitWin, pwLine, pwSteps, pwPieces, stepsPoly, treppe, type Coord } from "./util-k12-k3a";

const ALL: Level[] = [1, 2, 3];
const r0 = (o: Opt): Opt => ({ row: 0, tag: "Aussage stimmt", short: "Diese Aussage stimmt.", ...o });
/** Schritt mit zweitem Tipp (nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });

// ===========================================================================
// integral-riemann-arten

function riemannArten(level: Level, rng: Rng): Draft {
  if (level === 1) return raL1(rng);
  if (level === 2) return raL2(rng);
  return raL3(rng);
}

/** Funktion (monoton steigend) für Rechtecksummen */
function incFn(rng: Rng): { fn: (x: number) => number; str: string; tex: string; a: number; b: number; n: number } {
  const k = randInt(rng, 0, 3);
  const b = pick(rng, [3, 4]);
  const poly = k === 0 ? [0, 0, 1] : k === 1 ? [1, 0, 0.5] : k === 2 ? [0, 0.5, 0.25] : [pick(rng, [1, 2]), 1];
  const f = fxPoly(poly);
  return { fn: (x) => fxVal(f, x), str: fxFn(f), tex: "", a: 0, b, n: pick(rng, [3, 4]) };
}

function card(g: { str: string; a: number; b: number; fn: (x: number) => number }, polys: NonNullable<Coord["polygons"]>): Content {
  const win = fitWin({ x0: g.a, x1: g.b, y0: 0, y1: g.fn(g.b) });
  return { t: "coord", ...win, graphs: [{ fn: g.str, domain: [g.a, g.b] }], polygons: polys.map((q) => ({ points: q.points, fill: false as const, hatch: "accent" as const, color: "accent" as const })) };
}

function raL1(rng: Rng): Draft {
  const g = incFn(rng);
  const dx = (g.b - g.a) / g.n;
  const U = treppe(g.fn, g.a, g.b, g.n, "unter"), O = treppe(g.fn, g.a, g.b, g.n, "ober");
  // Riemann-Summe: Funktionswert an einer anderen Stelle (Mitte) des Teilintervalls
  const mid = Array.from({ length: g.n }, (_, i) => g.fn(g.a + (i + 0.5) * dx));
  const R = treppe((x) => mid[Math.min(g.n - 1, Math.floor((x - g.a) / dx + 1e-9))], g.a, g.b, g.n, "links").polys.map((p) => ({ ...p, fill: false as const, hatch: "ink" as const, color: "muted" as const }));
  const all = [{ name: "Untersumme", polys: U.polys }, { name: "Obersumme", polys: O.polys }, { name: "Riemann-Summe (Höhe in der Mitte)", polys: R }];
  const order = shuffle(rng, [0, 1, 2]);
  const rightCards = order.map((i) => card(g, all[i].polys));
  const right = ["Bild A", "Bild B", "Bild C"];
  const answer = [0, 1, 2].map((l) => order.indexOf(l));
  const intro: Content[] = [text(`Die Fläche unter dem Graphen von f wird mit ${g.n} gleich breiten Rechtecken angenähert. Die drei Bilder zeigen verschiedene Rechtecksummen.`)];
  const s1 = step("Ordne jede Summe dem passenden Bild zu.", [{
    t: "match", left: all.map((a) => a.name), right, rightCards, answer,
    mistakes: [{ left: 0, right: answer[1], message: "Bei der Untersumme liegen alle Rechtecke ganz unter dem Graphen.", why: "Du hast das Bild mit den Rechtecken über dem Graphen gewählt.", tag: "Unter und Ober vertauscht", short: "Untersumme: Rechtecke unter dem Graphen.", row: 0 }, { left: 1, right: answer[0], message: "Bei der Obersumme ragen die Rechtecke über den Graphen hinaus.", why: "Du hast das Bild mit den Rechtecken unter dem Graphen gewählt.", tag: "Unter und Ober vertauscht", short: "Obersumme: Rechtecke ragen über den Graphen.", row: 0 }],
  }], `Vergleiche in jedem Bild die Rechteckhöhen mit dem Graphen von $f$. Welches Bild liegt ganz darunter, welches darüber?`, "Unter dem Graphen: Untersumme; über dem Graphen: Obersumme; der Graph schneidet die Rechtecke: Riemann-Summe.",
    [wl("Lage der Rechtecke", "Die Untersumme liegt ganz unter dem Graphen, die Obersumme ragt über ihn hinaus; bei der Riemann-Summe mit Höhe in der Mitte schneidet der Graph die Rechtecke.", "U\\le R\\le O")]);
  const ask = coin(rng) ? "größten" : "kleinsten";
  const rightName = ask === "größten" ? "Obersumme" : "Untersumme";
  const s2 = step(`Welche der drei Summen hat den ${ask} Wert?`, [mcq(rng, { text: rightName }, [
    { text: ask === "größten" ? "Untersumme" : "Obersumme", message: ask === "größten" ? "Die Untersumme ist die kleinste der drei Summen." : "Die Obersumme ist die größte der drei Summen.", why: "Du hast die Summen vertauscht.", tag: "vertauscht", short: "Untersumme ≤ Riemann-Summe ≤ Obersumme.", row: 0 } as Opt,
    { text: "Riemann-Summe", message: "Die Riemann-Summe liegt zwischen Untersumme und Obersumme.", why: "Ihre Höhen sind weder die kleinsten noch die größten Werte.", tag: "Mitte gewählt", short: "Untersumme ≤ Riemann-Summe ≤ Obersumme.", row: 0 } as Opt,
  ], 3)], `Vergleiche die Höhen der Rechtecke in den drei Bildern bei x = ${t(g.a)} und x = ${t(g.b)}. Welche Summe hat die ${ask} Höhen?`, `Den ${ask} Wert hat die ${rightName}.`, [wl("Vergleich", "Jede Höhe der Untersumme ist höchstens so groß wie die der Riemann-Summe, diese höchstens so groß wie die der Obersumme.", "U\\le R\\le O")]);
  return { context: `ra1 ${g.str} n=${g.n}`, intro, steps: [s1, s2] };
}

function raL2(rng: Rng): Draft {
  const g = incFn(rng);
  // ungleiche Breiten: Teilung in n Stücke mit verschiedenen Breiten (Summe b − a), Höhe links
  const cuts = retry(() => {
    const widths = Array.from({ length: g.n }, () => randInt(rng, 1, 3));
    const sum = widths.reduce((s, v) => s + v, 0);
    return Math.abs(sum - (g.b - g.a) * 2) < 1e-9 && new Set(widths).size > 1 ? widths.map((w) => w / 2) : null;
  });
  const pos: number[] = [g.a];
  for (const w of cuts) pos.push(rq(pos[pos.length - 1] + w));
  const uneq = pos.slice(0, -1).map((x0, i) => { const h = g.fn(x0 + (pos[i + 1] - x0) * pick(rng, [0.5, 1])); return { points: [[x0, 0], [x0, h], [pos[i + 1], h], [pos[i + 1], 0]] as [number, number][], fill: false as const, hatch: "accent" as const, color: "accent" as const }; });
  const U = treppe(g.fn, g.a, g.b, g.n, "unter"), O = treppe(g.fn, g.a, g.b, g.n, "ober");
  const tf = pwSteps(rng, 3, 2, 3);
  const ymax = Math.max(...tf.map((q) => q[1]));
  const stepsCard: Content = { t: "coord", ...fitWin({ x0: 0, x1: tf[tf.length - 1][0], y0: 0, y1: ymax }), lines: [pwLine(tf)] };
  const cards: Content[] = [card(g, U.polys), card(g, O.polys), card(g, uneq), stepsCard];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const names = ["A", "B", "C", "D"];
  const rightIdx = order.indexOf(2);
  const wrongMsg = [
    { message: "Hier sind alle Rechtecke gleich breit: Das ist die Untersumme.", why: "Die Rechtecke haben gleiche Breite.", tag: "Untersumme gewählt" },
    { message: "Hier sind alle Rechtecke gleich breit: Das ist die Obersumme.", why: "Die Rechtecke haben gleiche Breite.", tag: "Obersumme gewählt" },
    null,
    { message: "Das ist der Graph einer Treppenfunktion, keine Rechtecksumme einer Funktion.", why: "Hier wird kein Graph angenähert.", tag: "Treppenfunktion" },
  ];
  const intro: Content[] = [text(`Die Fläche unter dem Graphen von f wird durch Rechtecke angenähert.`)];
  const s1 = step("Welches Bild zeigt eine Riemann-Summe mit verschieden breiten Rechtecken?", [{
    t: "choice", options: names, answer: [rightIdx], cards: order.map((i) => cards[i]),
    mistakes: order.flatMap((i, p) => (i === 2 ? [] : [{ option: p, message: wrongMsg[i]!.message, why: wrongMsg[i]!.why, tag: wrongMsg[i]!.tag, short: "Riemann-Summe: Breiten dürfen verschieden sein.", row: 0 }])),
  }], `Vergleiche die Breiten der Rechtecke in den vier Bildern. Wo sind sie nicht alle gleich?`, `${names[rightIdx]} zeigt verschieden breite Rechtecke.`, [wl("Breiten", "Nur im Bild mit verschieden breiten Rechtecken ist die Teilung nicht gleichmäßig: Das ist eine allgemeine Riemann-Summe.")]);
  const rightP: Opt[] = [
    { text: "Bei einer Riemann-Summe dürfen die Rechtecke verschieden breit sein.", message: "Doch: Die Teilung muss nicht gleichmäßig sein." },
    { text: "Jede Untersumme ist eine Riemann-Summe.", message: "Doch: Die Untersumme wählt in jedem Teilintervall einen Funktionswert." },
    { text: "Jede Treppenfunktion ist integrierbar.", message: "Doch: Die Fläche unter einer Treppenfunktion ist eine Summe von Rechtecken." },
  ];
  const wrongP: Opt[] = [
    { text: "Bei einer Riemann-Summe müssen alle Rechtecke gleich breit sein.", message: "Nur bei den Summen mit n gleichen Teilen. Allgemein dürfen die Breiten verschieden sein.", why: "Du hast die gleichmäßige Teilung als Pflicht gesehen.", tag: "gleiche Breiten", short: "Breiten dürfen verschieden sein." },
    { text: "Jede Treppenfunktion ist stetig.", message: "Eine Treppenfunktion springt: Sie ist nicht stetig.", why: "Die Stufen haben Sprünge.", tag: "Treppenfunktion stetig", short: "Treppenfunktion: Sprünge." },
    { text: "Eine Riemann-Summe verwendet immer den Funktionswert am linken Rand.", message: "Man darf einen beliebigen Funktionswert im Teilintervall wählen.", why: "Du hast eine Wahl für die einzige gehalten.", tag: "immer links", short: "Beliebiger Wert im Teilintervall." },
  ];
  const mc = mcqMulti(rng, rightP.map(r0), wrongP.map(r0), 4, 1, 3)!;
  const s2 = step("Welche Aussagen stimmen?", [mc], `Sind die Breiten bei einer Riemann-Summe vorgeschrieben? Prüfe Teilung und Höhenwahl.`, "Riemann-Summen erlauben beliebige Teilung und beliebige Höhe im Teilintervall.", [wl("Riemann-Summe", "Bei einer Riemann-Summe sind Teilung und Höhenwahl frei.")]);
  return { context: `ra2 ${g.str}`, intro, steps: [s1, s2] };
}

const RA_TRUE: Opt[] = [
  { text: "Bei einer stetigen Funktion haben Untersummen und Obersummen für n → ∞ denselben Grenzwert.", message: "Doch: Das ist der Grund, warum der Flächeninhalt definiert werden kann." },
  { text: "Jede auf [a; b] stetige Funktion ist integrierbar.", message: "Doch: Stetige Funktionen sind auf abgeschlossenen Intervallen integrierbar." },
  { text: "Die Dirichlet-Funktion (1 für rationale, 0 für irrationale x) ist nicht integrierbar.", message: "Doch: Jede Untersumme ist 0 und jede Obersumme ist b − a." },
  { text: "Bei einer integrierbaren Funktion stimmt der Grenzwert aller Riemann-Summen mit dem Integral überein.", message: "Doch: Das ist die Definition des Integrals." },
];
const RA_FALSE: Opt[] = [
  { text: "Jede Funktion ist integrierbar.", message: "Die Dirichlet-Funktion ist ein Gegenbeispiel.", why: "Nicht jede Funktion hat einen Flächeninhalt im Sinne des Integrals.", tag: "alles integrierbar", short: "Dirichlet-Funktion: nicht integrierbar." },
  { text: "Bei der Dirichlet-Funktion haben Untersummen und Obersummen denselben Grenzwert.", message: "Jede Untersumme ist 0, jede Obersumme b − a: Die Grenzwerte sind verschieden.", why: "In jedem Teilintervall gibt es rationale und irrationale Zahlen.", tag: "gleicher Grenzwert", short: "Untersumme 0, Obersumme b − a." },
  { text: "Nur monotone Funktionen sind integrierbar.", message: "Auch jede stetige Funktion ist integrierbar, etwa sin(x).", why: "Monotonie ist nicht nötig.", tag: "nur monoton", short: "Stetig genügt." },
  { text: "Bei einer stetigen Funktion haben Untersumme und Obersumme für n → ∞ verschiedene Grenzwerte.", message: "Bei stetigen Funktionen werden beide Summen immer ähnlicher.", why: "Der Unterschied O − U geht gegen 0.", tag: "Grenzwerte verschieden", short: "O − U → 0." },
];

function raL3(rng: Rng): Draft {
  const intro: Content[] = [text("Es geht um Rechtecksummen und die Frage, wann ein Flächeninhalt unter einem Graphen definiert ist.")];
  const mc = mcqMulti(rng, RA_TRUE.map(r0), RA_FALSE.map(r0), 4, 1, 3)!;
  const s1 = step("Welche Aussagen stimmen?", [mc], `Prüfe, ob Untersummen und Obersummen gegen denselben Wert gehen. Was heißt integrierbar?`, "Stetige Funktionen sind integrierbar; bei der Dirichlet-Funktion gibt es keinen gemeinsamen Grenzwert.", [wl("Integrierbarkeit", "Eine Funktion heißt integrierbar, wenn Untersummen und Obersummen gegen denselben Grenzwert gehen.")]);
  const RT = "Jede Untersumme ist 0 und jede Obersumme ist 1: Die Grenzwerte sind verschieden.";
  const s2 = step("Warum ist die Dirichlet-Funktion auf [0; 1] nicht integrierbar?", [mcq(rng, { text: RT }, [
    { text: "Sie ist stetig, aber der Flächeninhalt unter ihrem Graphen ist zu groß, um ihn zu bestimmen.", message: "Die Dirichlet-Funktion ist an keiner Stelle stetig.", why: "Sie springt überall zwischen 0 und 1.", tag: "stetig behauptet", short: "Untersumme 0, Obersumme 1.", row: 0 } as Opt,
    { text: "Sie hat keine Nullstellen, und ohne Nullstellen gibt es keinen Flächeninhalt.", message: "Sie hat Nullstellen (alle irrationalen Zahlen); das ist nicht der Grund.", why: "Nullstellen spielen für die Integrierbarkeit keine Rolle.", tag: "falscher Grund", short: "Untersumme 0, Obersumme 1.", row: 0 } as Opt,
    { text: "Sie ist nur auf den rationalen Zahlen definiert, die Lücken bei den irrationalen fehlen.", message: "Sie ist auf ganz [0; 1] definiert: 1 bei rationalen, 0 bei irrationalen Zahlen.", why: "Die Definition umfasst alle reellen Zahlen.", tag: "falsche Definition", short: "Untersumme 0, Obersumme 1.", row: 0 } as Opt,
  ], 4)], `In jedem Teilintervall von [0; 1] gibt es rationale und irrationale Zahlen. Welche Werte nimmt die Dirichlet-Funktion dort an?`, RT,
    [wl("Unter- und Obersumme", "Der kleinste Funktionswert jedes Teilintervalls ist 0, der größte 1.", "U_{n}=0,\\quad O_{n}=1\\quad\\text{für jedes}\\ n")]);
  return { context: "ra3", intro, steps: [s1, s2] };
}

// ===========================================================================
// integral-stammfkt-existenz

function existenz(level: Level, rng: Rng): Draft {
  if (level === 1) return exL1(rng);
  if (level === 2) return exL2(rng);
  return exL3(rng);
}

/** Streckenzug f mit Sprung bei x = c (oder stetig) */
function jumpFn(rng: Rng, jump: boolean): { pw: [number, number][]; c: number; h0: number; h1: number } {
  const c = pick(rng, [-2, -1, 0, 1, 2, 3]);
  const h0 = randInt(rng, 1, 3), h1 = jump ? h0 + pick(rng, [1, 2]) : h0;
  const pw: [number, number][] = jump ? [[-3, h0], [c, h0], [c, h1], [4, h1]] : [[-3, h0], [c, h0], [4, h0 + pick(rng, [1, 2])]];
  return { pw, c, h0, h1 };
}

const R_STETIG = "f ist stetig, und jede auf ℝ stetige Funktion besitzt eine Stammfunktion.";
const R_SPRUNG = "f springt bei x = 1; eine Stammfunktion müsste dort einen Knick haben und wäre nicht differenzierbar.";

function exL1(rng: Rng): Draft {
  const jump = coin(rng);
  const { pw, c } = jumpFn(rng, jump);
  const win = fitWin({ x0: -3, x1: 4, y0: 0, y1: Math.max(...pw.map((q) => q[1])) });
  const intro: Content[] = [text(`Der Graph zeigt die Funktion f.`), { t: "coord", ...win, lines: [pwLine(pw, "f")], ...(jump ? { vlines: [{ x: c, label: "", color: "muted" as const }] } : {}) }];
  const s1 = step("Hat f auf ganz ℝ eine Stammfunktion?", [{ t: "choice", options: ["Ja", "Nein"], answer: [jump ? 1 : 0], mistakes: [{ option: jump ? 0 : 1, message: jump ? `f springt bei x = ${t(c)}: Dort hat f keine Stammfunktion.` : "Der Graph von f hat keinen Sprung: Stetige Funktionen haben eine Stammfunktion.", why: "Entscheidend ist, ob f an irgendeiner Stelle springt.", tag: "falsche Entscheidung", short: "Sprung: keine Stammfunktion.", row: 0 }] }],
    `Betrachte den Graphen von f zwischen x = −3 und x = 4. Gibt es eine Sprungstelle?`, jump ? "Nein: f springt." : "Ja: f ist stetig.", [wl("Stetigkeit", jump ? `Der Graph springt bei x = ${t(c)}.` : "Der Graph hängt ohne Lücke zusammen: f ist stetig.")]);
  const rightR = jump ? R_SPRUNG.replace("x = 1", `x = ${t(c)}`) : R_STETIG;
  const otherR = jump ? R_STETIG : R_SPRUNG.replace("x = 1", `x = ${t(c)}`);
  const s2 = step("Welche Begründung passt?", [mcq(rng, { text: rightR }, [
    { text: otherR, message: jump ? "Dieser Grund passt nicht: f ist nicht stetig." : "Der Graph von f springt nicht.", why: "Die Begründung gehört zu der anderen Art von Funktion.", tag: "Begründung passt nicht", short: "Sprung oder stetig prüfen.", row: 0 } as Opt,
    { text: "f hat Nullstellen, und deshalb kann es keine Stammfunktion dazu geben.", message: "Nullstellen verhindern keine Stammfunktion.", why: "Nullstellen spielen hier keine Rolle.", tag: "Nullstellen", short: "Sprung oder stetig prüfen.", row: 0 } as Opt,
  ], 3)], `Eine Stammfunktion F muss überall differenzierbar sein. Was passiert an einer Sprungstelle?`, rightR, [wl("Begründung", rightR)]);
  return { context: `ex1 ${jump ? "sprung" : "stetig"}`, intro, steps: [s1, s2] };
}

function exL2(rng: Rng): Draft {
  const jump = coin(rng, 0.65);
  const c = pick(rng, [-2, -1, 0, 1, 2, 3]), k = pick(rng, [1, 2, 3]), h0 = pick(rng, [0, 1, 2]);
  // f: Sprung (h0 | h0 + k) bei c bzw. stetig f(x) = k·x
  const fpw: [number, number][] = jump ? [[-3, h0], [c, h0], [c, h0 + k], [4, h0 + k]] : [[-3, -3 * k], [4, 4 * k]];
  // Kandidat F: Sprung → F links mit Steigung h0, rechts mit Steigung h0 + k (Knick bei c); stetig → F = k x²/2
  const Fpts: [number, number][] = jump ? [[-3, 0], [c, h0 * (c + 3)], [4, h0 * (c + 3) + (h0 + k) * (4 - c)]] : Array.from({ length: 29 }, (_, i) => { const x = -3 + i * 0.25; return [x, (k * x * x) / 2] as [number, number]; });
  const yAll = [...fpw.map((q) => q[1]), ...Fpts.map((q) => q[1])];
  const win = fitWin({ x0: -3, x1: 4, y0: Math.min(...yAll), y1: Math.max(...yAll) });
  const intro: Content[] = [text("Gezeigt sind der Graph von f und der Graph einer Funktion F."), { t: "coord", ...win, lines: [pwLine(fpw, "f"), pwLine(Fpts, "F", { color: "coral" })] }];
  const s1 = step("Ist F eine Stammfunktion von f?", [{ t: "choice", options: ["Ja", "Nein"], answer: [jump ? 1 : 0], mistakes: [{ option: jump ? 0 : 1, message: jump ? `F hat bei x = ${t(c)} einen Knick: Dort ist F nicht differenzierbar.` : "F verläuft glatt, ihre Steigung stimmt überall mit f überein.", why: "Eine Stammfunktion muss überall differenzierbar sein, mit F′ = f.", tag: "falsche Entscheidung", short: "Knick: nicht differenzierbar.", row: 0 }] }],
    `Vergleiche an jeder Stelle die Steigung von F mit dem Wert von f. Hat F einen Knick?`, jump ? "Nein: F hat einen Knick." : "Ja: F ist glatt und F′ = f.", [wl("Knick oder glatt", jump ? `F hat bei x = ${t(c)} einen Knick: Die Steigung springt von ${t(h0)} auf ${t(h0 + k)}.` : "F ist überall glatt; die Steigung von F stimmt mit f überein.")]);
  const R1 = `F hat bei x = ${t(c)} einen Knick: Die Steigung springt, F ist dort nicht differenzierbar.`;
  const R2 = "F ist überall differenzierbar, und die Steigung von F stimmt mit f überein.";
  const right = jump ? R1 : R2;
  const s2 = step("Welche Begründung passt?", [mcq(rng, { text: right }, [
    { text: jump ? R2 : R1, message: jump ? "Der Graph von F hat bei x = " + t(c) + " einen Knick." : "Der Graph von F hat keinen Knick.", why: "Die Begründung gehört zu der anderen Art von Funktion.", tag: "Begründung passt nicht", short: "Knick prüfen.", row: 0 } as Opt,
    { text: "Der Graph von F steigt von links nach rechts und liegt überall oberhalb der x-Achse, also ist F eine Stammfunktion von f.", message: "Steigen allein genügt nicht: Die Steigung von F muss überall mit f übereinstimmen.", why: "Das Steigungsverhalten muss genau passen.", tag: "nur steigend", short: "F′ = f überall.", row: 0 } as Opt,
  ], 3)], `Stimmt die Steigung von F überall mit f überein? Prüfe auch die Stelle x = ${t(c)}.`, right, [wl("Begründung", right)]);
  return { context: `ex2 ${jump ? "knick" : "glatt"}`, intro, steps: [s1, s2] };
}

function exL3(rng: Rng): Draft {
  const pw = pwSteps(rng, pick(rng, [3, 4]), 3, 4);
  const W = pw[pw.length - 1][0];
  const ymax = Math.max(...pw.map((q) => q[1]));
  const win = fitWin({ x0: 0, x1: W, y0: 0, y1: ymax });
  const pieces = pwPieces(pw);
  const total = rq(pieces.reduce((s, p) => s + p.area, 0));
  const intro: Content[] = [text("Der Graph zeigt eine Treppenfunktion f."), { t: "coord", ...win, lines: [pwLine(pw, "f")], polygons: stepsPoly(pieces, { label: false }) }];
  const rightP: Opt[] = [
    { text: "f ist integrierbar: Die Fläche ist eine Summe von Rechtecken.", message: "Doch: Die Fläche unter einer Treppenfunktion ist die Summe der Rechtecke." },
    { text: "f hat Sprünge und daher keine Stammfunktion.", message: "Doch: An den Sprüngen wäre eine Stammfunktion nicht differenzierbar." },
  ];
  const wrongP: Opt[] = [
    { text: "f hat eine Stammfunktion, weil f integrierbar ist.", message: "Integrierbar und Stammfunktion sind verschiedene Eigenschaften: Sprünge verhindern die Stammfunktion.", why: "Du hast Integrierbarkeit mit Stammfunktion gleichgesetzt.", tag: "gleichgesetzt", short: "Integrierbar ≠ Stammfunktion.", row: 0 },
    { text: "f ist stetig.", message: "f springt an den Stufen: f ist nicht stetig.", why: "Der Graph ist nicht zusammenhängend.", tag: "stetig behauptet", short: "Stufen = Sprünge.", row: 0 },
    { text: "Die Fläche unter dem Graphen lässt sich nicht berechnen.", message: "Die Fläche ist die Summe der Rechtecke.", why: "Die Rechtecke sind gegeben.", tag: "nicht berechenbar", short: "Rechtecke addieren.", row: 0 },
  ];
  const mc = mcqMulti(rng, rightP.map(r0), wrongP, 4, 1, 2)!;
  const s1 = step("Welche Aussagen stimmen?", [mc], `Die Treppenfunktion hat Sprünge. Was folgt daraus für eine Stammfunktion, was für die Fläche auf [0; ${t(W)}]?`, "Eine Treppenfunktion ist integrierbar, hat aber keine Stammfunktion.", [wl("Integrierbar, aber keine Stammfunktion", "Rechtecksummen existieren; an den Sprüngen kann aber keine differenzierbare Funktion F mit F′ = f existieren.")]);
  const vals = pieces.map((p) => rq(p.area));
  const s2 = step(`Berechne $\\int_{0}^{${tx(W)}}f(x)\\,\\mathrm{d}x$ mit Hilfe der Rechtecke.`, [{ t: "text", parts: [`Wert: `, num(total, { decimal: true, signed: false, width: 5, mistakes: [mk(rq(pieces.reduce((s, p) => s + p.y0, 0)), "Addiere die Inhalte der Rechtecke, nicht nur die Höhen.", "Du hast nur die Höhen addiert.", "ex.hoehen", { tag: "Höhen addiert", rule: "Jede Stufe trägt ihren Rechteckinhalt (Breite · Höhe) bei.", next: "Multipliziere jede Höhe mit der Stufenbreite und addiere.", row: 0, short: "Breite mal Höhe je Stufe." })] })] }],
    `Es sind ${pieces.length} Stufen. Welche Breite und Höhe hat die erste?`, `Wert: ${t(total)}.`, [wl("Rechtecke", "Jede Stufe ist ein Rechteck; die Inhalte werden addiert.", al([`\\int_{0}^{${tx(W)}}f(x)\\,\\mathrm{d}x&=${vals.map((v) => tx(v)).join("+")}`, `&=${tx(total)}`]))]);
  const first = pieces[0];
  const s2r = hr(s2, `Die erste Stufe ist ${t(rq(first.x1 - first.x0))} breit und ${t(first.y1)} hoch; sie trägt ${t(rq(first.area))}. Addiere die übrigen Stufen dazu.`);
  return { context: "ex3", intro, steps: [s1, s2r] };
}

export const k12K3aPart4: BlockDef[] = [
  { id: "integral-riemann-arten", levels: ALL, generate: riemannArten },
  { id: "integral-stammfkt-existenz", levels: ALL, generate: existenz },
];
