// Klasse 8 · Kapitel 6 Mehrstufige Zufallsexperimente
// 6.1 Baumdiagramme · 6.2 Wahrscheinlichkeiten bei Baumdiagrammen · 6.3 Sinnvoller Umgang mit Baumdiagrammen · Streifzug Bananensuche
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-8.md.
//
// Wahrscheinlichkeiten als Zähler/Nenner-Paare (Fr), Ergebnisse gekürzt (ungekürzt = Anmerkung). Baumdiagramme mit
// Lücken an Knoten/Ästen/Pfadenden und „Pfade antippen“; Formeln mit Bruch-Gruppen (MathContent.groups).
// Nicht gebaut: mstufig-simulation (braucht den mehrstufigen Zufallsgenerator, den es noch nicht gibt).

import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, PartColor, Rng, Step, WorkedLine } from "../types";
import { COLOR_NOUN, NAMES, P, draw, gcd as gcdN, joinOr, dgap, fmt, joinAnd, mistake, multiChoice, num, pick, randInt, range, sample, sel, shuffle, spread, step as baseStep, wheel, type Draft, type Sector } from "./util-f7-k6";
import {
  COLORS, fadd, factorial, fcomp, feq, fgap, fmul, fpow, fr, ft, fval, fx, mline, pathName, pathP, paths, pickIdx, pin, prodRange, stageTree, texF, treeC, tx, wf, wfs,
  dt, pt, type Fr, type MP, type PStyle, type TNode,
} from "./util-k8-k6";

/**
 * Gleiche Tasten für alle Felder eines Schritts: Hat eine Bruch-Gruppe die Minus-Taste (ohne `unsigned`, siehe
 * normalizeMathGroups) oder ein Feld Minus bzw. Komma, bekommen alle Zahlenfelder des Schritts diese Taste – damit der
 * Tastensatz nichts verrät. Meine Wahrscheinlichkeitsbrüche sind `unsigned` (mline), lösen also keine Minus-Taste aus.
 */
function uniformKeys(draft: Draft): Draft {
  for (const s of draft.steps) {
    const gaps: NumberGap[] = [];
    let groups = false;
    const walk = (x: unknown) => {
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (!x || typeof x !== "object") return;
      const o = x as Record<string, unknown>;
      if (o.gap === "number") gaps.push(o as unknown as NumberGap);
      if (o.t === "math" && Array.isArray(o.groups) && o.groups.some((g: { unsigned?: boolean }) => !g.unsigned)) groups = true;
      for (const [k, v] of Object.entries(o)) if (k !== "mistakes") walk(v);
    };
    walk(s.content);
    const signed = groups || gaps.some((g) => g.signed);
    const decimal = gaps.some((g) => g.decimal);
    for (const g of gaps) { if (signed) g.signed = true; if (decimal) g.decimal = true; }
  }
  return draft;
}
/** Schritt mit ausführlichem Lösungsweg (worked) als fünftem Argument */
const step = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step => {
  const s = baseStep(instruction, content, hint, explanation);
  if (worked?.length) s.worked = worked;
  return s;
};
/** Zeile des Lösungswegs */
const wl = (title: string, text: string, calc?: string[], show?: Content[]): WorkedLine => ({ title, text, ...(calc?.length ? { calc } : {}), ...(show?.length ? { show } : {}) });
/** Bruch als Klartext, ungekürzt und – falls anders – gekürzt: „6/36 = 1/6“ */
const fq = (n: number, d: number) => { const [rn, rd] = fr(n, d); return rn === n && rd === d ? `${n}/${d}` : `${n}/${d} = ${ft([rn, rd])}`; };
const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate: (level, rng) => uniformKeys(generate(level, rng)) });
/** Bruch als TeX, ungekürzt */
const fracTex = (n: number, d: number) => (d === 1 ? String(n) : `\\frac{${n}}{${d}}`);
/** „$2/4 = 1/2$“ bzw. „$3/5$“ (Bruch) */
const frChain2 = (n: number, d: number) => {
  const [rn, rd] = fr(n, d);
  return rn === n && rd === d ? `$${fracTex(n, d)}$` : `$${fracTex(n, d)} = ${fracTex(rn, rd)}$`;
};
/** Fehlerbruch mit Hinweisen an beiden Feldern – greift auch, wenn der falsche Bruch kein Vielfaches des richtigen Nenners ist */
const wfLoose = (p: Fr, message: string) => ({ ...wf(p, message), loose: { num: [mistake(p[0], message)], den: [mistake(p[1], message)] } });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const TIMES: Record<number, string> = { 1: "einmal", 2: "zweimal", 3: "dreimal", 4: "viermal", 5: "fünfmal" };

// ===========================================================================
// 6.1 Baumdiagramme
// ===========================================================================

// --- mstufig-zaehlen --------------------------------------------------------

interface ZStage { dat: string; pl: string; neu: string; ein: string }
interface ZCtx { ctx: string; frame: string; result: string; stages: [ZStage, ZStage, ZStage] }
const zs = (dat: string, pl: string, neu: string, ein: string): ZStage => ({ dat, pl, neu, ein });
const ZCTX: ZCtx[] = [
  { ctx: "mensa", frame: "Ein Menü in der Mensa besteht aus", result: "Menüs", stages: [zs("einer Vorspeise", "Vorspeisen", "eine weitere Vorspeise", "eine Vorspeise"), zs("einem Hauptgericht", "Hauptgerichte", "ein weiteres Hauptgericht", "ein Hauptgericht"), zs("einem Nachtisch", "Nachtische", "einen weiteren Nachtisch", "ein Nachtisch")] },
  { ctx: "kleidung", frame: "Ein Outfit für die Klassenfahrt besteht aus", result: "Outfits", stages: [zs("einem T-Shirt", "T-Shirts", "ein weiteres T-Shirt", "ein T-Shirt"), zs("einer Hose", "Hosen", "eine weitere Hose", "eine Hose"), zs("einer Jacke", "Jacken", "eine weitere Jacke", "eine Jacke")] },
  { ctx: "eis", frame: "Ein Eisbecher in der Eisdiele besteht aus", result: "Eisbecher", stages: [zs("einer Eissorte", "Eissorten", "eine weitere Eissorte", "eine Eissorte"), zs("einer Soße", "Soßen", "eine weitere Soße", "eine Soße"), zs("einem Topping", "Toppings", "ein weiteres Topping", "ein Topping")] },
  { ctx: "pizza", frame: "Eine Pizza im Imbiss besteht aus", result: "Pizzen", stages: [zs("einem Teig", "Teigsorten", "eine weitere Teigsorte", "eine Teigsorte"), zs("einer Soße", "Soßen", "eine weitere Soße", "eine Soße"), zs("einem Belag", "Beläge", "einen weiteren Belag", "ein Belag")] },
  { ctx: "fahrrad", frame: "Ein Fahrrad aus dem Online-Baukasten besteht aus", result: "Fahrräder", stages: [zs("einer Rahmenfarbe", "Rahmenfarben", "eine weitere Rahmenfarbe", "eine Rahmenfarbe"), zs("einem Sattel", "Sättel", "einen weiteren Sattel", "ein Sattel"), zs("einem Lenker", "Lenker", "einen weiteren Lenker", "ein Lenker")] },
  { ctx: "müsli", frame: "Ein Müsli am Frühstücksbuffet besteht aus", result: "Müslis", stages: [zs("einer Flockensorte", "Flockensorten", "eine weitere Flockensorte", "eine Flockensorte"), zs("einer Obstsorte", "Obstsorten", "eine weitere Obstsorte", "eine Obstsorte"), zs("einem Topping", "Toppings", "ein weiteres Topping", "ein Topping")] },
  { ctx: "burger", frame: "Ein Burger am Foodtruck besteht aus", result: "Burger", stages: [zs("einem Brötchen", "Brötchen", "ein weiteres Brötchen", "ein Brötchen"), zs("einem Patty", "Pattys", "ein weiteres Patty", "ein Patty"), zs("einer Soße", "Soßen", "eine weitere Soße", "eine Soße")] },
  { ctx: "trikot", frame: "Ein Trikot-Entwurf für die Schulmannschaft besteht aus", result: "Entwürfe", stages: [zs("einer Grundfarbe", "Grundfarben", "eine weitere Grundfarbe", "eine Grundfarbe"), zs("einem Muster", "Muster", "ein weiteres Muster", "ein Muster"), zs("einer Schriftart", "Schriftarten", "eine weitere Schriftart", "eine Schriftart")] },
  { ctx: "kino", frame: "Ein Kino-Angebot besteht aus", result: "Angebote", stages: [zs("einem Film", "Filme", "einen weiteren Film", "ein Film"), zs("einem Snack", "Snacks", "einen weiteren Snack", "ein Snack"), zs("einem Getränk", "Getränke", "ein weiteres Getränk", "ein Getränk")] },
];

const PROD_RULE = "Zu jeder Wahl auf der ersten Stufe passt jede Wahl auf der nächsten Stufe – also multiplizieren.";

/** Lösungsweg der Produktregel für Anzahlen n[0], n[1], … der Stufen */
function productWay(c: ZCtx, st: ZStage[], n: number[], total: number): WorkedLine[] {
  const lines: WorkedLine[] = [wl("Stufen erkennen", `${c.frame} ${joinAnd(st.map((s) => s.dat))}. Bei jedem Teil wird einmal gewählt – das sind ${n.length} Stufen. Notiere, wie viele Möglichkeiten es auf jeder Stufe gibt.`, st.map((s, i) => `${cap(s.pl)}: ${n[i]}`))];
  let run = n[0];
  for (let i = 1; i < n.length; i++) {
    const next = run * n[i];
    lines.push(wl(i === 1 ? "Zwei Stufen verbinden" : "Nächste Stufe dazu",
      i === 1 ? `Zu jeder der ${n[0]} Möglichkeiten der ersten Stufe passen alle ${n[1]} Möglichkeiten der zweiten Stufe. Die Anzahlen werden also multipliziert, nicht addiert.`
        : `Zu jeder der bisher ${run} Kombinationen passen alle ${n[i]} Möglichkeiten der nächsten Stufe (${st[i].pl}).`,
      [`${run} · ${n[i]} = ${next}`]));
    run = next;
  }
  lines.push(wl("Ergebnis", `Es gibt insgesamt ${total} ${c.result}.`, [`${n.join(" · ")} = ${total}`]));
  return lines;
}

const zaehlen = block("mstufig-zaehlen", (level, rng) => {
  const c = pick(rng, ZCTX);
  const k = level === 1 ? 2 : 3;
  const idx = level === 1 ? sample(rng, [0, 1, 2], 2).sort() : [0, 1, 2];
  const st = idx.map((i) => c.stages[i]);
  const n = st.map(() => randInt(rng, 2, level === 1 ? 5 : 6));
  const total = n.reduce((a, b) => a * b, 1);
  const intro = [P(`${c.frame} ${joinAnd(st.map((s) => s.dat))}. Zur Auswahl stehen ${joinAnd(st.map((s, i) => `${n[i]} ${s.pl}`))}.`)];
  const sumMsg = "Du hast addiert. " + PROD_RULE;
  if (level <= 2) {
    const parts: Inline[] = [];
    st.forEach((s, i) => { if (i) parts.push(" · "); parts.push(num(n[i], { unit: s.pl })); });
    parts.push(" = ", num(total, { width: 4, unit: c.result, mistakes: [mistake(n.reduce((a, b) => a + b, 0), sumMsg), ...(k === 3 ? [mistake(n[0] * n[1], "Du hast eine Stufe vergessen."), mistake(n[0] * n[2], "Du hast eine Stufe vergessen."), mistake(n[1] * n[2], "Du hast eine Stufe vergessen.")] : [])] }));
    const calcStep = step(`Berechne, wie viele verschiedene ${c.result} möglich sind.`, [P(...parts)],
      `Wie viele ${joinAnd(st.map((s) => s.pl))} stehen jeweils im Text? Welche Rechnung verbindet die ${k} Stufen?`,
      `${n.join(" · ")} = ${total} ${c.result}`, productWay(c, st, n, total));
    const steps: Step[] = [k === 3 ? { ...calcStep, hintRetry: `Zwei Stufen ergeben ${n[0]} · ${n[1]} = ${n[0] * n[1]} Kombinationen. Was rechnest du mit der dritten Stufe dazu?` } : calcStep];
    if (level === 2) {
      const right = "Jede Möglichkeit einer Stufe lässt sich mit jeder Möglichkeit der anderen Stufen kombinieren.";
      const opts = shuffle(rng, [
        { text: right, message: "" },
        { text: "Weil die Anzahl auf jeder Stufe um eins kleiner wird.", message: "Auf jeder Stufe bleiben hier alle Möglichkeiten erhalten – es wird nichts weggenommen." },
        { text: "Weil man die Möglichkeiten sonst doppelt zählt.", message: "Doppelt gezählt wird nichts: Jede Kombination entsteht genau einmal, wenn man Stufe für Stufe wählt." },
        { text: "Weil sich die Anzahlen zu einer Gesamtzahl addieren lassen.", message: "Addieren ergäbe nur die Summe der Möglichkeiten einer Stufe, nicht die Anzahl der Kombinationen." },
      ]);
      const options = opts.map((x) => x.text);
      const choice: Content = { t: "choice", options, answer: [options.indexOf(right)], mistakes: opts.flatMap((x, i) => (x.message ? [{ option: i, message: x.message }] : [])) };
      steps.unshift(step("Warum multipliziert man die Anzahlen der Stufen, obwohl es mehr Möglichkeiten werden?", [choice], `Lies die 4 Begründungen zu „${st[0].pl}“ und „${st[1].pl}“. Welche beschreibt, was bei den 2 Stufen mit ihren Möglichkeiten passiert?`, PROD_RULE, [
        wl("Ein Beispiel", `Nimm nur die ersten beiden Stufen: ${cap(st[0].pl)} (${n[0]} Möglichkeiten) und ${st[1].pl} (${n[1]} Möglichkeiten). Wähle zuerst eine Möglichkeit der ersten Stufe – zu ihr passt jede der ${n[1]} Möglichkeiten der zweiten Stufe.`, [`1 Wahl der ersten Stufe → ${n[1]} Kombinationen`]),
        wl("Für alle Wahlen", `Das gilt für jede der ${n[0]} Möglichkeiten der ersten Stufe. Man zählt also ${n[0]}-mal dieselbe Zahl ${n[1]} zusammen – und das ist die Malaufgabe.`, [`${Array(n[0]).fill(n[1]).join(" + ")} = ${n[0]} · ${n[1]} = ${n[0] * n[1]}`]),
        wl("Warum mehr, nicht weniger", "Mit jeder weiteren Stufe kommen neue Möglichkeiten dazu, die sich mit allen bisherigen kombinieren lassen. Darum wächst die Anzahl schnell – Addieren würde viel zu wenige Möglichkeiten zählen.")]));
    }
    return { context: c.ctx, intro, steps };
  }
  const s = randInt(rng, 0, 2);
  const add = n[s] < 3 || rng() < 0.6;
  const n2 = n.map((x, i) => (i === s ? x + (add ? 1 : -1) : x));
  const total2 = n2.reduce((a, b) => a * b, 1);
  const others = total / n[s];
  const diff = Math.abs(total2 - total);
  const change = add ? `Jetzt gibt es ${st[s].neu}.` : `${cap(st[s].ein)} fällt weg.`;
  const countStep = step(`Berechne die Anzahl der ${c.result} vorher und jetzt.`, [
      P("vorher: ", num(total, { width: 4, unit: c.result, mistakes: [mistake(n.reduce((a, b) => a + b, 0), sumMsg)] })),
      P("jetzt: ", num(total2, { width: 4, unit: c.result, mistakes: [mistake(total + (add ? 1 : -1), "Es ändert sich nicht nur eine Kombination. Rechne jetzt noch einmal mit der Produktregel.")] })),
      P(`Das sind `, num(diff, { width: 4, mistakes: [mistake(1, `Mit dieser Änderung ${add ? "kommen" : "fallen"} alle Kombinationen der anderen Stufen ${add ? "neu dazu" : "weg"} – nicht nur eine.`)] }), ` ${c.result} ${add ? "mehr" : "weniger"}.`),
    ], `Von den ${k} Stufen ändert sich „${st[s].pl}“. Wie wirkt sich das auf das Produkt der Anzahlen aus?`,
    `vorher ${n.join(" · ")} = ${total}; jetzt ${n2.join(" · ")} = ${total2}; Unterschied: ${n.filter((_, i) => i !== s).join(" · ")} = ${others} (Kombinationen der anderen Stufen)`, [
      wl("Vorher", `Zuerst die Anzahl vor der Änderung: Die Anzahlen der Stufen werden multipliziert (${st.map((x) => x.pl).join(", ")}).`, [`${n.join(" · ")} = ${total}`]),
      wl("Jetzt", `${change} Auf einer Stufe ändert sich die Anzahl von ${n[s]} auf ${n2[s]}, die anderen Stufen bleiben gleich.`, [`${n2.join(" · ")} = ${total2}`]),
      wl("Unterschied", `Der Unterschied ist der Betrag der Differenz. Er ist ${others}, weil ${add ? "zu den bisherigen Kombinationen" : "von den bisherigen Kombinationen"} jeweils die Kombinationen der anderen Stufen ${add ? "dazukommen" : "wegfallen"}: ${n.filter((_, i) => i !== s).join(" · ")} = ${others}.`, [`${Math.max(total, total2)} − ${Math.min(total, total2)} = ${diff}`]),
      wl("Ergebnis", `Es sind ${diff} ${c.result} ${add ? "mehr" : "weniger"} als vorher.`)]);
  return {
    context: c.ctx, intro: [...intro, P(change)],
    steps: [{ ...countStep, hintRetry: `Rechne zuerst vorher: ${n.join(" · ")}. Beim Ändern ${add ? "kommt" : "fällt"} bei „${st[s].pl}“ eine Möglichkeit ${add ? "dazu" : "weg"}.` }],
  };
});

// --- mstufig-baum-ergaenzen -------------------------------------------------

interface BE2 { ctx: string; intro: (name: string) => string; s1: string[]; s2: string[] }
const BE_TWO: BE2[] = [
  { ctx: "eis", intro: (n) => `${n} kauft ein Eis: in der Waffel oder im Becher, dazu eine Sorte: Vanille, Schoko oder Erdbeere.`, s1: ["Waffel", "Becher"], s2: ["Vanille", "Schoko", "Erdbeere"] },
  { ctx: "frühstück", intro: (n) => `${n} nimmt am Frühstücksbuffet ein Brötchen oder einen Toast und dazu Käse, Honig oder Marmelade.`, s1: ["Brötchen", "Toast"], s2: ["Käse", "Honig", "Marmelade"] },
  { ctx: "kiosk", intro: (n) => `Am Kiosk gibt es Saft, Tee oder Wasser, jeweils im kleinen oder großen Becher. ${n} wählt ein Getränk.`, s1: ["Saft", "Tee", "Wasser"], s2: ["klein", "groß"] },
  { ctx: "ag", intro: (n) => `${n} wählt eine AG am Montag oder am Donnerstag: Chor, Schach oder Theater.`, s1: ["Montag", "Donnerstag"], s2: ["Chor", "Schach", "Theater"] },
  { ctx: "münze", intro: (n) => `${n} wirft eine Münze zweimal.`, s1: ["Kopf", "Zahl"], s2: ["Kopf", "Zahl"] },
  { ctx: "glücksrad", intro: (n) => `${n} dreht ein Glücksrad mit den Farben Rot, Blau und Gelb zweimal.`, s1: ["rot", "blau", "gelb"], s2: ["rot", "blau", "gelb"] },
  { ctx: "ausflug", intro: (n) => `Die Klasse von ${n} fährt mit dem Bus oder der Bahn in den Zoo, ins Museum oder in den Harz.`, s1: ["Bus", "Bahn"], s2: ["Zoo", "Museum", "Harz"] },
  { ctx: "mensa", intro: (n) => `${n} nimmt in der Mensa Nudeln oder Reis und dazu Wasser, Saft oder Schorle.`, s1: ["Nudeln", "Reis"], s2: ["Wasser", "Saft", "Schorle"] },
  { ctx: "tetraeder", intro: (n) => `${n} wirft einen Tetraeder-Würfel mit den Zahlen 1 bis 4 und danach eine Münze.`, s1: ["1", "2", "3", "4"], s2: ["Kopf", "Zahl"] },
];

interface BE3 { ctx: string; intro: (name: string) => string; o: [string, string] }
const BE_THREE: BE3[] = [
  { ctx: "münze", intro: (n) => `${n} wirft eine Münze dreimal.`, o: ["Kopf", "Zahl"] },
  { ctx: "elfmeter", intro: (n) => `${n} schießt beim Training drei Elfmeter.`, o: ["Tor", "vorbei"] },
  { ctx: "ampel", intro: (n) => `Auf dem Schulweg kommt ${n} an drei Ampeln vorbei. Jede zeigt Rot oder Grün.`, o: ["rot", "grün"] },
  { ctx: "quiz", intro: (n) => `${n} rät bei drei Quizfragen die Antwort.`, o: ["richtig", "falsch"] },
  { ctx: "basketball", intro: (n) => `${n} wirft dreimal auf den Basketballkorb.`, o: ["Treffer", "daneben"] },
  { ctx: "urne", intro: (n) => `${n} zieht aus einem Beutel mit roten und blauen Kugeln dreimal eine Kugel und legt sie jedes Mal zurück.`, o: ["rot", "blau"] },
  { ctx: "würfel", intro: (n) => `${n} würfelt dreimal und notiert jeweils, ob die Augenzahl gerade oder ungerade ist.`, o: ["gerade", "ungerade"] },
];

interface BEo { ctx: string; intro: (names: string[], items: string[]) => string; items: (rng: Rng, k: number) => string[]; depth: (k: number) => number }
const BE_OHNE: BEo[] = [
  { ctx: "sprecher", intro: (_, it) => `${joinAnd(it)} losen aus, wer Klassensprecher und wer Vertreter wird.`, items: (rng, k) => sample(rng, NAMES, k), depth: () => 2 },
  { ctx: "kugeln", intro: (nm, it) => `In einer Tüte liegt je eine Kugel in den Farben ${joinAnd(it)}. ${nm[0]} zieht nacheinander zwei Kugeln ohne Zurücklegen.`, items: (rng, k) => sample(rng, ["rot", "blau", "grün", "gelb"], k), depth: () => 2 },
  { ctx: "staffel", intro: (_, it) => `${joinAnd(it)} laufen eine Staffel. Die Reihenfolge wird ausgelost.`, items: (rng) => sample(rng, NAMES, 3), depth: () => 3 },
  { ctx: "karten", intro: (nm, it) => `${nm[0]} legt aus den Buchstabenkarten ${joinAnd(it)} nacheinander zwei Karten in eine Reihe.`, items: (_, k) => ["A", "B", "C", "D"].slice(0, k), depth: () => 2 },
  { ctx: "vorlesen", intro: (_, it) => `Beim Vorlesewettbewerb sind ${joinAnd(it)} im Finale. Gelost wird, wer als Erstes und wer als Zweites liest.`, items: (rng, k) => sample(rng, NAMES, k), depth: () => 2 },
];

/** Knoten-Lücken wählen: je Verzweigung höchstens eine */
function chooseNodeGaps(rng: Rng, nodes: TNode[], count: number): Set<TNode> {
  const groups: TNode[][] = [];
  const walk = (list: TNode[]) => { groups.push(list); for (const n of list) if (n.children?.length) walk(n.children); };
  walk(nodes);
  const chosen = new Set<TNode>();
  for (const g of shuffle(rng, groups)) { if (chosen.size >= count) break; chosen.add(pick(rng, g)); }
  return chosen;
}

const baumErgaenzen = block("mstufig-baum-ergaenzen", (level, rng) => {
  const name = pick(rng, NAMES);
  let nodes: TNode[];
  let intro: string;
  let ctx: string;
  let optionsOf: (path: TNode[]) => string[];
  let pathCount: number;
  let wrongCount: Mistake[] = [];
  let expl: string;
  let rule: string;
  let countCalc: string;
  let countRetry: string | undefined;
  if (level === 1) {
    const c = pick(rng, BE_TWO);
    const s1 = rng() < 0.5 ? [...c.s1] : shuffle(rng, c.s1);
    const s2 = c.s2.join() === c.s1.join() ? s1 : shuffle(rng, c.s2);
    nodes = stageTree(2, (path) => (path.length === 0 ? s1 : s2).map((label) => ({ label, p: [1, 1] as Fr })));
    intro = c.intro(name); ctx = c.ctx;
    optionsOf = (path) => (path.length === 1 ? s1 : s2);
    pathCount = s1.length * s2.length;
    wrongCount = [mistake(s1.length + s2.length, "Du hast addiert. " + PROD_RULE)];
    expl = `An jeder Verzweigung der 2. Stufe stehen ${joinAnd(s2)}. ${s1.length} · ${s2.length} = ${pathCount} Pfade.`;
    rule = `Die 1. Stufe hat ${s1.length} Äste (${joinAnd(s1)}). An jedem davon beginnt die 2. Stufe – und dort stehen immer dieselben Möglichkeiten in derselben Reihenfolge: ${joinAnd(s2)}.`;
    countCalc = `${s1.length} · ${s2.length} = ${pathCount}`;
  } else if (level === 2 && rng() < 0.35) {
    // Münze zweimal, dann ein Glücksrad mit drei Farben: 2 · 2 · 3 Pfade
    const coin = rng() < 0.5 ? ["Kopf", "Zahl"] : ["Zahl", "Kopf"];
    const cols = shuffle(rng, ["rot", "blau", "gelb"]);
    nodes = stageTree(3, (path) => (path.length < 2 ? coin : cols).map((label) => ({ label, p: [1, 1] as Fr })));
    intro = `${name} wirft eine Münze zweimal und dreht danach ein Glücksrad mit den Farben Rot, Blau und Gelb.`; ctx = "münze-glücksrad";
    optionsOf = (path) => (path.length < 3 ? coin : cols);
    pathCount = 12;
    wrongCount = [mistake(7, "Du hast addiert. " + PROD_RULE), mistake(8, "Die 3. Stufe hat drei Möglichkeiten, nicht zwei.")];
    expl = `2 · 2 · 3 = 12 Pfade.`;
    rule = `Die Münze wird zweimal geworfen: An jeder Verzweigung der 1. und 2. Stufe stehen ${joinAnd(coin)}. Das Glücksrad der 3. Stufe hat drei Möglichkeiten: ${joinAnd(cols)}. Gleiche Stufen sehen an jeder Verzweigung gleich aus.`;
    countCalc = "2 · 2 · 3 = 12";
    countRetry = `Die ersten 2 Stufen ergeben 2 · 2 = 4 Kombinationen. Was kommt mit der dritten Stufe dazu?`;
  } else if (level === 2) {
    const c = pick(rng, BE_THREE);
    const o = rng() < 0.5 ? [...c.o] : [c.o[1], c.o[0]];
    nodes = stageTree(3, () => o.map((label) => ({ label, p: [1, 1] as Fr })));
    intro = c.intro(name); ctx = c.ctx;
    optionsOf = () => o;
    pathCount = 8;
    wrongCount = [mistake(6, "Du hast addiert. " + PROD_RULE)];
    expl = `An jeder Verzweigung stehen ${o[0]} und ${o[1]}. 2 · 2 · 2 = 8 Pfade.`;
    rule = `Bei jedem der drei Durchgänge gibt es dieselben zwei Möglichkeiten: ${o[0]} und ${o[1]}. Darum stehen an jeder Verzweigung dieselben zwei Äste in derselben Reihenfolge.`;
    countCalc = "2 · 2 · 2 = 8";
    countRetry = `Die ersten 2 Stufen ergeben 2 · 2 = 4 Kombinationen. Was kommt mit der dritten Stufe dazu?`;
  } else {
    const c = pick(rng, BE_OHNE);
    const k = c.ctx === "staffel" ? 3 : randInt(rng, 3, 4);
    const items = c.items(rng, k);
    const depth = c.depth(k);
    nodes = stageTree(depth, (path) => items.filter((x) => !path.some((n) => n.label === x)).map((label) => ({ label, p: [1, 1] as Fr })));
    intro = c.intro(sample(rng, NAMES.filter((x) => !items.includes(x)), 1), items); ctx = c.ctx;
    optionsOf = () => items;
    pathCount = prodRange(k, depth);
    wrongCount = [mistake(k ** depth, "Nach der ersten Wahl fällt eine Möglichkeit weg – auf der nächsten Stufe gibt es eine weniger.")];
    expl = `Auf jeder Stufe fällt schon Gewähltes weg: ${Array.from({ length: depth }, (_, i) => k - i).join(" · ")} = ${pathCount} Pfade.`;
    rule = `Es sind ${k} verschiedene Möglichkeiten (${joinAnd(items)}), und keine darf zweimal vorkommen. An jeder Verzweigung stehen deshalb alle außer denen, die auf dem Weg dorthin schon vorkamen.`;
    countCalc = `${Array.from({ length: depth }, (_, i) => k - i).join(" · ")} = ${pathCount}`;
    countRetry = depth === 2
      ? `Auf der ersten Stufe gibt es ${k} Möglichkeiten. Auf der zweiten fällt eine weg, es bleiben ${k - 1}.`
      : `Auf der ersten Stufe gibt es ${k} Möglichkeiten, auf der zweiten noch ${k - 1}. Was rechnest du mit der letzten Stufe dazu?`;
  }
  let gaps: Set<TNode>;
  if (level === 3) gaps = chooseNodeGaps(rng, nodes, randInt(rng, 3, 4));
  else {
    // eine ganze Verzweigung der letzten Stufe offen (nur über „gleiche Äste an jeder Verzweigung“ lösbar, nicht per Ausschluss),
    // dazu einzelne Lücken weiter vorn
    gaps = new Set<TNode>();
    const lastSets: TNode[][] = [];
    const walk = (list: TNode[]) => { if (list.every((n) => !n.children?.length)) lastSets.push(list); else for (const n of list) if (n.children?.length) walk(n.children); };
    walk(nodes);
    for (const n of pick(rng, lastSets)) gaps.add(n);
    if (rng() < 0.6) gaps.add(pick(rng, nodes));
    if (level === 2 && rng() < 0.6) gaps.add(pick(rng, pick(rng, nodes).children!));
  }
  const tree = treeC(nodes, {
    p: () => null,
    label: (path) => {
      const node = path[path.length - 1];
      if (!gaps.has(node)) return [node.label];
      const opts = optionsOf(path);
      return [sel(opts, opts.indexOf(node.label))];
    },
  });
  // „Pfade als Ergebnisse notieren“: Welches Ergebnis gehört zu Pfad k?
  const all = paths(nodes);
  const kIdx = randInt(rng, 1, all.length - 1);
  const names = all.map((p) => pathName(p, ", "));
  const others = shuffle(rng, names.filter((_, i) => i !== kIdx)).slice(0, 3);
  const opts = shuffle(rng, [names[kIdx], ...others]);
  const countStep = step("Ergänze die fehlenden Beschriftungen und gib die Anzahl der Pfade an.", [
        tree,
        P("Anzahl der Pfade: ", num(pathCount, { mistakes: wrongCount })),
      ], level === 3 ? `Zähle die Beschriftungen auf dem Weg zur Lücke. Welche der ${nodes.length} Möglichkeiten stehen dort schon?` : `An der ersten Verzweigung hängen ${nodes.length} Äste. Wie viele hängen an der nächsten, und in welcher Reihenfolge?`,
      expl, [
        wl("Regel erkennen", rule, undefined, [treeC(nodes, { p: () => null })]),
        wl("Lücken füllen", level === 3 ? "Gehe jede Lücke einzeln an: Welche Möglichkeiten stehen vom Start bis zu dieser Stelle schon auf dem Weg? Die fehlende Beschriftung ist eine der übrigen." : "Für jede Lücke schaust du, auf welcher Stufe sie liegt, und schreibst die Möglichkeit dieser Stufe hin, die an den Nachbar-Ästen noch fehlt – in derselben Reihenfolge wie dort."),
        wl("Pfade zählen", "Jeder Weg vom Start bis zum Ende ist ein Pfad. Ihre Anzahl ergibt sich, indem man die Äste pro Stufe multipliziert.", [countCalc]),
        wl("Ergebnis", `Der Baum hat ${pathCount} Pfade.`)]);
  return {
    context: ctx, intro: [P(intro)],
    steps: [
      countRetry ? { ...countStep, hintRetry: countRetry } : countStep,
      step(`Welches Ergebnis gehört zum ${kIdx + 1}. Pfad von oben?`, [
        treeC(nodes, { p: () => null }),
        { t: "choice", options: opts, answer: [opts.indexOf(names[kIdx])] },
      ], `Der ${kIdx + 1}. Pfad von oben: Welche Beschriftung steht an ihm zuerst und welche danach?`, `Der ${kIdx + 1}. Pfad: ${names[kIdx]}.`, [
        wl("Pfade durchzählen", `Die Pfade werden von oben nach unten gezählt. Der ${kIdx + 1}. Pfad ist der ${kIdx + 1}. Weg vom Start bis zu einem Ende.`, undefined, [treeC(nodes, { p: () => null })]),
        wl("Dem Pfad folgen", "Lies an jeder Verzweigung die Beschriftung des Astes, den dieser Pfad nimmt, und reihe sie von links nach rechts aneinander.", [names[kIdx]]),
        wl("Ergebnis", `Zum ${kIdx + 1}. Pfad gehört das Ergebnis „${names[kIdx]}“.`)]),
    ],
  };
});

// --- mstufig-pfade-zaehlen --------------------------------------------------

interface PZCtx { ctx: string; intro: (n: string) => string; o: string[]; word: string[]; same: string; diff: string; numeric?: boolean }
const PZ2: PZCtx[] = [
  { ctx: "glücksrad", intro: (n) => `${n} dreht ein Glücksrad mit den Farben Rot, Blau und Gelb zweimal.`, o: ["rot", "blau", "gelb"], word: ["Rot", "Blau", "Gelb"], same: "zweimal dieselbe Farbe", diff: "zwei verschiedene Farben" },
  { ctx: "münze", intro: (n) => `${n} wirft eine Münze zweimal.`, o: ["Kopf", "Zahl"], word: ["Kopf", "Zahl"], same: "zweimal dieselbe Seite", diff: "zwei verschiedene Seiten" },
  { ctx: "zahlenrad", intro: (n) => `${n} dreht ein Glücksrad mit den Zahlen 1, 2 und 3 zweimal.`, o: ["1", "2", "3"], word: ["die 1", "die 2", "die 3"], same: "zweimal dieselbe Zahl", diff: "zwei verschiedene Zahlen", numeric: true },
  { ctx: "urne", intro: (n) => `${n} zieht aus einem Beutel mit roten, grünen und weißen Kugeln zweimal eine Kugel mit Zurücklegen.`, o: ["rot", "grün", "weiß"], word: ["Rot", "Grün", "Weiß"], same: "zweimal dieselbe Farbe", diff: "zwei verschiedene Farben" },
  { ctx: "ampel", intro: (n) => `${n} kommt an zwei Ampeln vorbei. Jede zeigt Rot, Gelb oder Grün.`, o: ["rot", "gelb", "grün"], word: ["Rot", "Gelb", "Grün"], same: "zweimal dieselbe Farbe", diff: "zwei verschiedene Farben" },
  { ctx: "sport", intro: (n) => `${n} lost für zwei Sportstunden je eine Sportart aus: Fußball, Hockey oder Tanzen.`, o: ["Fußball", "Hockey", "Tanzen"], word: ["Fußball", "Hockey", "Tanzen"], same: "zweimal dieselbe Sportart", diff: "zwei verschiedene Sportarten" },
];
interface PZ3 { ctx: string; intro: (n: string) => string; o: [string, string]; word: [string, string] }
const PZ3S: PZ3[] = [
  { ctx: "münze", intro: (n) => `${n} wirft eine Münze dreimal.`, o: ["Kopf", "Zahl"], word: ["Kopf", "Zahl"] },
  { ctx: "basketball", intro: (n) => `${n} wirft dreimal auf den Basketballkorb.`, o: ["Treffer", "daneben"], word: ["Treffer", "daneben"] },
  { ctx: "urne", intro: (n) => `${n} zieht aus einem Beutel mit roten und blauen Kugeln dreimal eine Kugel mit Zurücklegen.`, o: ["rot", "blau"], word: ["Rot", "Blau"] },
  { ctx: "elfmeter", intro: (n) => `${n} schießt drei Elfmeter.`, o: ["Tor", "vorbei"], word: ["Tor", "vorbei"] },
  { ctx: "würfel", intro: (n) => `${n} würfelt dreimal und notiert, ob die Augenzahl gerade oder ungerade ist.`, o: ["gerade", "ungerade"], word: ["gerade", "ungerade"] },
  { ctx: "quiz", intro: (n) => `${n} rät bei drei Quizfragen die Antwort.`, o: ["richtig", "falsch"], word: ["richtig", "falsch"] },
];

interface Ev { text: string; test: (p: number[]) => boolean; miss?: (p: number[]) => string | null }

/** Ereignisse für zweistufige Bäume mit Ergebnissen c.o */
function events2(c: PZCtx, t: number, level: Level): Ev[] {
  const W = c.word[t];
  const count = (p: number[]) => p.filter((x) => x === t).length;
  if (level === 3) return [
    { text: `mindestens einmal ${W}`, test: (p) => count(p) >= 1 },
    { text: `höchstens einmal ${W}`, test: (p) => count(p) <= 1, miss: (p) => (count(p) === 2 ? `Hier kommt ${W} zweimal vor.` : null) },
    { text: `nicht ${c.same}`, test: (p) => p[0] !== p[1] },
  ];
  const evs: Ev[] = [
    { text: `zuerst ${W}`, test: (p) => p[0] === t, miss: (p) => (p[1] === t ? `Hier kommt ${W} erst beim zweiten Mal.` : null) },
    { text: `beim zweiten Mal ${W}`, test: (p) => p[1] === t, miss: (p) => (p[0] === t ? `Hier kommt ${W} nur beim ersten Mal.` : null) },
    { text: `genau einmal ${W}`, test: (p) => count(p) === 1, miss: (p) => (count(p) === 2 ? `Hier kommt ${W} zweimal vor.` : null) },
    { text: `kein Mal ${W}`, test: (p) => count(p) === 0 },
    { text: c.same, test: (p) => p[0] === p[1] },
    { text: c.diff, test: (p) => p[0] !== p[1] },
  ];
  if (c.numeric) evs.push(
    { text: "die Summe der beiden Zahlen ist 4", test: (p) => p[0] + p[1] + 2 === 4 },
    { text: "die zweite Zahl ist größer als die erste", test: (p) => p[1] > p[0] },
  );
  return evs;
}

function events3(c: PZ3, t: number, level: Level): Ev[] {
  const W = c.word[t], V = c.word[1 - t];
  const count = (p: number[]) => p.filter((x) => x === t).length;
  if (level === 3) return [
    { text: `mindestens einmal ${W}`, test: (p) => count(p) >= 1 },
    { text: `höchstens einmal ${W}`, test: (p) => count(p) <= 1, miss: (p) => (count(p) >= 2 ? `Hier kommt ${W} ${count(p) === 2 ? "zweimal" : "dreimal"} vor.` : null) },
    { text: `mindestens zweimal ${W}`, test: (p) => count(p) >= 2, miss: (p) => (count(p) === 1 ? `Hier kommt ${W} nur einmal vor.` : null) },
    { text: "nicht dreimal dasselbe", test: (p) => !(p[0] === p[1] && p[1] === p[2]) },
  ];
  return [
    { text: `genau zweimal ${W}`, test: (p) => count(p) === 2, miss: (p) => (count(p) === 3 ? `Hier kommt ${W} dreimal vor – nicht genau zweimal.` : null) },
    { text: `genau einmal ${W}`, test: (p) => count(p) === 1, miss: (p) => (count(p) === 2 ? `Hier kommt ${W} zweimal vor.` : null) },
    { text: `beim zweiten Mal ${W}`, test: (p) => p[1] === t },
    { text: `zuerst ${W} und zuletzt ${V}`, test: (p) => p[0] === t && p[2] === 1 - t },
    { text: "dreimal dasselbe", test: (p) => p[0] === p[1] && p[1] === p[2] },
    { text: `kein Mal ${W}`, test: (p) => count(p) === 0 },
  ];
}

/** Erklärsatz zum Wortlaut eines Ereignisses */
function evMeaning(text: string): string {
  if (/mindestens/.test(text)) return "„Mindestens“ heißt: so oft oder noch öfter.";
  if (/höchstens/.test(text)) return "„Höchstens“ heißt: so oft oder seltener, auch gar nicht.";
  if (/genau/.test(text)) return "„Genau“ heißt: nicht mehr und nicht weniger.";
  if (/^nicht /.test(text)) return "„Nicht“ meint das Gegenteil: Alle Pfade, die zu dem anderen Ereignis gehören, scheiden aus.";
  if (/zuerst|beim zweiten/.test(text)) return "Es kommt auf die Reihenfolge an: Achte darauf, an welcher Stelle des Pfades das Ergebnis steht.";
  return "Lies den Wortlaut genau: Er sagt, was auf dem ganzen Pfad gelten muss.";
}

const pfadeZaehlen = block("mstufig-pfade-zaehlen", (level, rng) => {
  const name = pick(rng, NAMES);
  const use3 = level === 2 || (level === 3 && rng() < 0.6);
  let o: string[], intro: string, ctx: string, ev: Ev, depth: number;
  if (use3) {
    const c = pick(rng, PZ3S);
    o = c.o; intro = c.intro(name); ctx = c.ctx; depth = 3;
    ev = pick(rng, events3(c, randInt(rng, 0, 1), level));
  } else {
    const c = pick(rng, level === 3 ? PZ2.filter((x) => x.o.length === 3) : PZ2);
    o = c.o; intro = c.intro(name); ctx = c.ctx; depth = 2;
    ev = pick(rng, events2(c, randInt(rng, 0, c.o.length - 1), level));
  }
  const nodes = stageTree(depth, () => o.map((label, i) => ({ label, p: [1, 1] as Fr, key: String(i) })));
  const all = paths(nodes);
  const idx = (path: TNode[]) => path.map((n) => Number(n.key));
  const answer = all.map((p, i) => (ev.test(idx(p)) ? i : -1)).filter((i) => i >= 0);
  const pickMistakes = all.map((p, i) => ({ option: i, msg: ev.miss?.(idx(p)) ?? null })).filter((x) => x.msg && !answer.includes(x.option)).map((x) => ({ option: x.option, message: x.msg! }));
  const count = answer.length;
  const once = depth === 3 ? 3 : 2 * (o.length - 1);
  const miss: Mistake[] = [];
  if (level === 3 && /mindestens einmal/.test(ev.text)) {
    if (once === all.length - count) miss.push(mistake(once, "Nur „genau einmal“ gezählt – oder die übrigen Pfade? „Mindestens einmal“ heißt: einmal oder öfter."));
    else miss.push(mistake(once, "Das sind nur die Pfade mit „genau einmal“. „Mindestens einmal“ heißt: einmal oder öfter."));
  }
  miss.push(mistake(all.length - count, "Das sind die Pfade, die NICHT zum Ereignis gehören."));
  const posHint = /zuerst.*zuletzt/.test(ev.text) ? `„${ev.text}“: Welche Stelle zählt zuerst, welche zuletzt?`
    : /^zuerst |^beim zweiten Mal/.test(ev.text) ? `„${ev.text}“: An welcher Stelle des Pfades steht das?`
    : /mindestens|höchstens|genau|kein Mal/.test(ev.text) ? `„${ev.text}“: Wie viele Stellen des Pfades müssen das zeigen?`
    : /dasselbe|verschieden/.test(ev.text) ? `„${ev.text}“: Woran erkennst du das an den Stellen des Pfades?`
    : `„${ev.text}“: Welche 2 Stellen des Pfades vergleichst du?`;
  const pathStep = step(`Tippe alle Pfade zum Ereignis „${ev.text}“ an und gib ihre Anzahl an.`, [
      treeC(nodes, { p: () => null }, { pick: answer, pickMistakes }),
      P("Anzahl der Pfade: ", num(count, { mistakes: miss })),
    ], posHint,
    `Zum Ereignis ${count === 1 ? "gehört 1 Pfad" : `gehören ${count} Pfade`}: ${answer.map((i) => pathName(all[i])).join("; ")}.`, [
      wl("Ereignis lesen", `Gesucht sind alle Pfade, auf denen „${ev.text}“ zutrifft. ${evMeaning(ev.text)}`, undefined, [treeC(nodes, { p: () => null })]),
      wl("Jeden Pfad prüfen", "Gehe die Pfade von oben nach unten durch. Lies jeden Pfad von links nach rechts und frage: Trifft das Ereignis zu?", all.map((p, i) => `${pathName(p)}: ${answer.includes(i) ? "passt" : "passt nicht"}`)),
      wl("Zählen", "Zähle die passenden Pfade – das sind die, bei denen die Prüfung „passt“ ergeben hat.", [`Anzahl der Pfade: ${count}`])]);
  return {
    context: ctx, intro: [P(intro)],
    steps: [{ ...pathStep, hintRetry: `Beginne oben mit dem Pfad „${pathName(all[0], ", ")}“. Prüfe an ihm, ob „${ev.text}“ zutrifft.` }],
  };
});

// --- mstufig-ohne-wiederholung ----------------------------------------------

const POSTS: { ctx: string; a: string; b: string; intro: (names: string) => string }[] = [
  { ctx: "klasse", a: "Sprecher", b: "Vertreter", intro: (n) => `${n} kandidieren. Einer wird Klassensprecher, ein anderer Vertreter.` },
  { ctx: "mannschaft", a: "Kapitän", b: "Stellvertreter", intro: (n) => `In der Mannschaft wird aus ${n} ein Kapitän und ein Stellvertreter gelost.` },
  { ctx: "schülerzeitung", a: "Chefredaktion", b: "Layout", intro: (n) => `In der Schülerzeitung übernehmen zwei von ${n} die Chefredaktion und das Layout.` },
  { ctx: "schulfilm", a: "Kamera", b: "Ton", intro: (n) => `Für den Schulfilm sollen zwei von ${n} die Kamera und den Ton übernehmen.` },
  { ctx: "wettbewerb", a: "Platz 1", b: "Platz 2", intro: (n) => `Beim Kuchenwettbewerb treten ${n} an. Es gibt einen ersten und einen zweiten Platz.` },
  { ctx: "tischdienst", a: "Montag", b: "Dienstag", intro: (n) => `Der Tischdienst am Montag und am Dienstag wird unter ${n} ausgelost. Niemand macht zweimal Dienst.` },
];
const RACES: { ctx: string; intro: (n: number) => string; max?: number }[] = [
  { ctx: "sportfest", intro: (n) => `Beim Sportfest laufen ${n} Kinder im Finale über 50 m.`, max: 8 },
  { ctx: "schwimmen", intro: (n) => `Beim Schwimmwettkampf starten ${n} Kinder über 25 m.`, max: 8 },
  { ctx: "quiz", intro: (n) => `Beim Schulquiz treten ${n} Teams gegeneinander an.` },
  { ctx: "kuchen", intro: (n) => `Beim Kuchenwettbewerb des Schulfests stehen ${n} Kuchen zur Wahl.` },
  { ctx: "matheolympiade", intro: (n) => `Bei der Mathe-Olympiade der Schule sind ${n} Kinder im Finale.` },
  { ctx: "vorlesen", intro: (n) => `Beim Vorlesewettbewerb sind ${n} Kinder im Finale.` },
  { ctx: "tischtennis", intro: (n) => `Beim Tischtennisturnier sind noch ${n} Kinder dabei.` },
  { ctx: "kunst", intro: (n) => `Beim Plakatwettbewerb sind ${n} Plakate in der Endrunde.` },
];
const ORDERS: { ctx: string; intro: (n: number, name: string) => string; what: string }[] = [
  { ctx: "regal", intro: (n, nm) => `${nm} stellt ${n} verschiedene Bücher nebeneinander ins Regal.`, what: "Reihenfolgen der Bücher" },
  { ctx: "referate", intro: (n) => `In der Deutschstunde halten ${n} Kinder nacheinander ihr Referat.`, what: "Reihenfolgen der Referate" },
  { ctx: "playlist", intro: (n, nm) => `${nm} hat ${n} Lieblingslieder und stellt daraus eine Playlist zusammen, in der jedes Lied einmal vorkommt.`, what: "Reihenfolgen der Lieder" },
  { ctx: "fotos", intro: (n, nm) => `${nm} hängt ${n} Fotos in einer Reihe an die Wand.`, what: "Reihenfolgen der Fotos" },
  { ctx: "staffel", intro: (n) => `${n} Kinder laufen eine Staffel. Jedes läuft genau eine Runde.`, what: "Reihenfolgen der Läufer" },
];

const ohneWdh = block("mstufig-ohne-wiederholung", (level, rng) => {
  if (level === 1) {
    const c = pick(rng, POSTS);
    const k = randInt(rng, 3, 4);
    const names = sample(rng, NAMES, k);
    return {
      context: c.ctx, intro: [P(c.intro(joinAnd(names)))],
      steps: [step(`Wie viele Möglichkeiten gibt es für ${c.a} und ${c.b}? Ergänze.`, [
        P(`${c.a}: `, num(k), ` · ${c.b}: `, num(k - 1, { mistakes: [mistake(k, `Wer schon für „${c.a}“ gewählt ist, kommt für „${c.b}“ nicht mehr infrage.`)] }), " = ", num(k * (k - 1), { mistakes: [mistake(k * k, `Wer schon für „${c.a}“ gewählt ist, kommt für „${c.b}“ nicht mehr infrage.`), mistake(2 * k - 1, "Du hast addiert. " + PROD_RULE)] }), " Möglichkeiten"),
      ], `Für „${c.a}“ wird genau 1 Person gewählt. Wer kommt danach für „${c.b}“ nicht mehr infrage?`,
      `${k} · ${k - 1} = ${k * (k - 1)}`, [
        wl(`Wahl für „${c.a}“`, `Für „${c.a}“ kommt jedes der ${k} Kinder infrage.`, [`${k} Möglichkeiten`]),
        wl(`Wahl für „${c.b}“`, `Wer schon „${c.a}“ ist, kann nicht auch „${c.b}“ sein. Es bleiben ${k - 1} Kinder übrig – egal, wer „${c.a}“ geworden ist.`, [`${k - 1} Möglichkeiten`]),
        wl("Multiplizieren", "Zu jeder Wahl der ersten Stufe passen alle Wahlen der zweiten Stufe. Darum multiplizierst du.", [`${k} · ${k - 1} = ${k * (k - 1)}`]),
        wl("Ergebnis", `Es gibt ${k * (k - 1)} Möglichkeiten.`)])],
    };
  }
  if (level === 2) {
    const c = pick(rng, RACES);
    const n = randInt(rng, 6, c.max ?? 12);
    const res = n * (n - 1) * (n - 2);
    const name = pick(rng, NAMES);
    const triStep = step("Wie viele Möglichkeiten gibt es für die Plätze 1 bis 3? Ergänze.", [
        P(num(n), " · ", num(n - 1, { mistakes: [mistake(n, "Wer Platz 1 hat, kann nicht auch Platz 2 haben.")] }), " · ", num(n - 2, { mistakes: [mistake(n, "Zwei Plätze sind schon vergeben."), mistake(n - 1, "Zwei Plätze sind schon vergeben.")] }), " = ", num(res, { width: 4, mistakes: [mistake(n ** 3, "Jeder kann nur einen Platz belegen: Die Anzahl wird auf jeder Stufe kleiner."), mistake(3 * n, "Die Anzahlen der Stufen werden multipliziert, nicht mit 3.")] }), " Möglichkeiten"),
      ], `Für Platz 1 kommen alle ${n} infrage. Wie viele bleiben für Platz 2, wenn Platz 1 besetzt ist?`,
      `${n} · ${n - 1} · ${n - 2} = ${res}`, [
        wl("Platz 1", `Für Platz 1 kommt jedes der ${n} Teilnehmenden infrage.`, [`${n} Möglichkeiten`]),
        wl("Platz 2", `Wer Platz 1 hat, kann nicht auch Platz 2 haben. Es bleiben ${n - 1} Möglichkeiten.`, [`${n - 1} Möglichkeiten`]),
        wl("Platz 3", `Zwei Plätze sind vergeben, es bleiben ${n - 2} Möglichkeiten.`, [`${n - 2} Möglichkeiten`]),
        wl("Multiplizieren", "Zu jeder Wahl auf einer Stufe passen alle Wahlen der nächsten Stufe, deshalb multiplizierst du die Anzahlen.", [`${n} · ${n - 1} · ${n - 2} = ${res}`]),
        wl("Ergebnis", `Es gibt ${res} mögliche Siegertreppchen.`)]);
    return {
      context: c.ctx, intro: [P(c.intro(n) + ` Es gibt die Plätze 1, 2 und 3. ${name} überlegt, wie viele verschiedene Siegertreppchen möglich sind.`)],
      steps: [{ ...triStep, hintRetry: `Für Platz 2 bleibt eine Möglichkeit weniger. Was ergibt ${n} · (${n} − 1)?` }],
    };
  }
  if (rng() < 0.5) {
    const c = pick(rng, RACES.filter((x) => !x.max));
    const n = randInt(rng, 10, 25);
    const name = pick(rng, NAMES);
    const kind = pick(rng, ["gleich", "richtig", "richtig", "summe"] as const);
    const claim = kind === "gleich" ? n * n : kind === "richtig" ? n * (n - 1) : n + (n - 1);
    const claimText = kind === "gleich" ? `${n} · ${n} = ${claim}` : kind === "richtig" ? `${n} · ${n - 1} = ${claim}` : `${n} + ${n - 1} = ${claim}`;
    const checkStep = step(`Stimmt die Rechnung? Gib die richtige Anzahl an.`, [
        P(`Die Rechnung `, sel(["stimmt", "stimmt nicht"], kind === "richtig" ? 0 : 1)),
        P("Anzahl der Möglichkeiten: ", num(n * (n - 1), { width: 4, mistakes: [mistake(n * n, "Wer Platz 1 hat, kann nicht auch Platz 2 haben."), mistake(2 * n - 1, "Du hast addiert. " + PROD_RULE)] })),
      ], `Für Platz 1 kommen ${n} infrage. Wie viele bleiben für Platz 2 noch übrig?`,
      `${n} · ${n - 1} = ${n * (n - 1)}${kind === "gleich" ? ` – ${n} · ${n} zählt auch Fälle mit, in denen Platz 1 und Platz 2 doppelt vergeben sind.` : kind === "summe" ? " – die Anzahlen der Stufen werden multipliziert." : ""}`, [
        wl("Platz 1", `Für Platz 1 kommt jedes der ${n} Kinder infrage.`, [`${n} Möglichkeiten`]),
        wl("Platz 2", `Wer Platz 1 hat, kann nicht auch Platz 2 haben: Es bleiben ${n - 1} Möglichkeiten.`, [`${n - 1} Möglichkeiten`]),
        wl("Richtig rechnen", "Die Anzahlen der Stufen werden multipliziert.", [`${n} · ${n - 1} = ${n * (n - 1)}`]),
        wl("Rechnung von " + name + " prüfen", kind === "richtig" ? `${name} hat genau so gerechnet – die Rechnung stimmt.`
          : kind === "gleich" ? `${name} rechnet ${n} · ${n}. Dabei darf auch dasselbe Kind Platz 1 und Platz 2 bekommen – das geht nicht. Die Rechnung stimmt nicht.`
            : `${name} addiert. Die Möglichkeiten der Stufen müssen aber multipliziert werden, weil zu jeder Wahl auf Platz 1 alle Wahlen für Platz 2 passen. Die Rechnung stimmt nicht.`,
        [claimText]),
        wl("Ergebnis", `Es gibt ${n * (n - 1)} Möglichkeiten.`)]);
    return {
      context: c.ctx, intro: [P(c.intro(n) + ` ${name} rechnet für die Plätze 1 und 2: ${claimText} Möglichkeiten.`)],
      steps: [{ ...checkStep, hintRetry: `Für Platz 2 bleiben ${n - 1} Möglichkeiten. Wie viele Möglichkeiten ergeben sich für beide Plätze zusammen?` }],
    };
  }
  const c = pick(rng, ORDERS);
  const n = randInt(rng, 4, 6);
  const res = factorial(n);
  const orderStep = step(`Wie viele ${c.what} gibt es?`, [
      P("Anzahl: ", num(res, { width: 4, mistakes: [mistake(n ** n, "Jedes kommt nur einmal vor – die Anzahl wird auf jeder Stufe kleiner."), mistake(n * (n + 1) / 2, "Du hast addiert. " + PROD_RULE), mistake(n * n, "Es gibt mehr als zwei Stufen: für jeden Platz eine.")] })),
    ], `Für den ersten Platz kommen alle ${n} infrage. Wie viele sind es beim zweiten Platz noch?`,
    `${range(1, n).reverse().join(" · ")} = ${res}`, [
      wl("Erster Platz", `Für den ersten Platz kommt jedes der ${n} Dinge infrage.`, [`${n} Möglichkeiten`]),
      wl("Weitere Plätze", `Was schon einen Platz hat, kommt nicht noch einmal vor. Darum bleibt für jeden weiteren Platz eine Möglichkeit weniger: ${range(2, n).map((i) => n - i + 1).join(", ")}.`, [`${range(1, n).reverse().join(", ")} Möglichkeiten`]),
      wl("Multiplizieren", "Zu jeder Wahl auf einer Stufe passen alle Wahlen der nächsten Stufe: Die Anzahlen werden multipliziert.", [`${range(1, n).reverse().join(" · ")} = ${res}`]),
      wl("Ergebnis", `Es gibt ${res} verschiedene Reihenfolgen.`)]);
  return {
    context: c.ctx, intro: [P(c.intro(n, pick(rng, NAMES)))],
    steps: [{ ...orderStep, hintRetry: `Für Platz 2 bleiben ${n - 1} Möglichkeiten. Was rechnest du mit ${n} und ${n - 1}?` }],
  };
});

// --- mstufig-codes ----------------------------------------------------------

/** Begriffe je Schloss: Ring, Rädchen oder Drehrad (Mehrzahl, „Einstellung eines …“, „jedes …“, erste/zweite Stufe im Tipp) */
interface LockPart { whole: string; pl: string; of: string; each: string; first: string; second: string }
const RING: LockPart = { whole: "der Code", pl: "Ringe", of: "eines Rings", each: "jeder Ring", first: "den ersten Ring", second: "den zweiten" };
const RAEDCHEN: LockPart = { whole: "der Code", pl: "Rädchen", of: "eines Rädchens", each: "jedes Rädchen", first: "das erste Rädchen", second: "das zweite" };
const DREHRAD: LockPart = { whole: "der Code", pl: "Drehräder", of: "eines Drehrads", each: "jedes Drehrad", first: "das erste Drehrad", second: "das zweite" };
const STELLE: LockPart = { whole: "die Zahl", pl: "Stellen", of: "einer Stelle", each: "jede Stelle", first: "die erste Stelle", second: "die zweite" };
const LOCKS: { ctx: string; text: (name: string, k: number, sym: string) => string; unit: string; part: LockPart }[] = [
  { ctx: "fahrradschloss", text: (n, k, s) => `${n} hat ein Fahrradschloss mit ${k} Ringen. Jeder Ring hat ${s}.`, unit: "Codes", part: RING },
  { ctx: "koffer", text: (n, k, s) => `Der Koffer von ${n} hat ein Schloss mit ${k} Rädchen. Jedes Rädchen hat ${s}.`, unit: "Codes", part: RAEDCHEN },
  { ctx: "spind", text: (n, k, s) => `Der Spind von ${n} in der Schule hat ein Schloss mit ${k} Rädchen. Jedes Rädchen hat ${s}.`, unit: "Codes", part: RAEDCHEN },
  { ctx: "escape-room", text: (n, k, s) => `Im Escape-Room findet ${n} eine Truhe mit einem Schloss aus ${k} Rädchen. Jedes Rädchen hat ${s}.`, unit: "Codes", part: RAEDCHEN },
  { ctx: "geocache", text: (n, k, s) => `Beim Geocaching findet ${n} eine Box mit einem Schloss aus ${k} Rädchen. Jedes Rädchen hat ${s}.`, unit: "Codes", part: RAEDCHEN },
  { ctx: "tresor", text: (n, k, s) => `Im Hotelzimmer von ${n} steht ein kleiner Tresor mit ${k} Drehrädern. Jedes Rad hat ${s}.`, unit: "Codes", part: DREHRAD },
];
const SYMS: { text: string; n: number }[] = [
  { text: "die Ziffern 0 bis 9", n: 10 },
  { text: "die Ziffern 1 bis 6", n: 6 },
  { text: "die Buchstaben A bis E", n: 5 },
  { text: "die Ziffern 0 bis 7", n: 8 },
  { text: "die Ziffern 1 bis 9", n: 9 },
  { text: "die Buchstaben A bis F", n: 6 },
  { text: "die Ziffern 1 bis 4", n: 4 },
];

function countNumbers(digits: number[], k: number, rep: boolean, cond: (d: number[]) => boolean): number {
  let count = 0;
  const walk = (cur: number[], left: number[]) => {
    if (cur.length === k) { if (cond(cur)) count++; return; }
    for (let i = 0; i < left.length; i++) walk([...cur, left[i]], rep ? left : left.filter((_, j) => j !== i));
  };
  walk([], digits);
  return count;
}

/** Verstehens-Item: Warum sinkt die Anzahl der Möglichkeiten auf jeder Stufe? */
function warumWeniger(rng: Rng, part: LockPart): Content {
  const right = "Weil ein Zeichen schon verwendet wurde und nicht noch einmal vorkommen darf.";
  const opts = shuffle(rng, [
    { text: right, message: "" },
    { text: `Weil ${part.whole} weniger ${part.pl} bekommt.`, message: `Die Anzahl der ${part.pl} bleibt gleich – nur die Möglichkeiten je ${part.each.split(" ")[1]} werden weniger.` },
    { text: "Weil die Wahrscheinlichkeit für einen Treffer kleiner wird.", message: "Hier werden Möglichkeiten gezählt, nicht Wahrscheinlichkeiten." },
    { text: "Weil die Anzahlen der Stufen addiert werden.", message: "Die Anzahlen werden multipliziert; auf jeder Stufe gibt es eine Möglichkeit weniger." },
  ]);
  const options = opts.map((x) => x.text);
  return { t: "choice", options, answer: [options.indexOf(right)], mistakes: opts.flatMap((x, i) => (x.message ? [{ option: i, message: x.message }] : [])) };
}

/** Lösungsweg für Stufe 3 mit Stellen-Anzahlen bzw. Fallunterscheidung */
function codeWay(digits: number[], rep: boolean, cond: "keine" | "gerade" | "ungerade" | "fünf" | "größer", big: number, res: number): string {
  const n = digits.length;
  if (cond === "größer") {
    const h = big / 100;
    const firsts = digits.filter((d) => d > h);
    const rest = rep ? n * n : (n - 1) * (n - 2);
    const restText = rep ? `${n} · ${n}` : `${n - 1} · ${n - 2}`;
    const parts: string[] = [];
    let sum = 0;
    if (firsts.length) { parts.push(`${joinOr(firsts.map(String))} vorne: ${firsts.length} · ${restText} = ${firsts.length * rest}`); sum += firsts.length * rest; }
    if (digits.includes(h)) {
      if (rep) { parts.push(`${h} vorne: ${restText} = ${rest}, davon ist ${big} nicht größer als ${big} → ${rest - 1}`); sum += rest - 1; }
      else { parts.push(`${h} vorne: ${restText} = ${rest} (${big} ist nicht legbar, alle sind größer)`); sum += rest; }
    }
    return sum === res ? `${parts.join("; ")}${parts.length > 1 ? `; zusammen ${res}` : ""}` : `${res} Zahlen`;
  }
  if (cond === "keine") return rep ? `erste Stelle ohne 0: ${n - 1}, dann ${n} · ${n}: ${n - 1} · ${n} · ${n} = ${res}` : `erste Stelle ohne 0: ${n - 1}, dann ${n - 1} · ${n - 2}: ${n - 1} · ${n - 1} · ${n - 2} = ${res}`;
  const ok = (d: number) => (cond === "gerade" ? d % 2 === 0 : cond === "ungerade" ? d % 2 === 1 : d % 5 === 0);
  const lasts = digits.filter(ok);
  if (rep) return `letzte Stelle: ${lasts.join(", ")} (${lasts.length}), erste Stelle ohne 0: ${n - 1}, Mitte: ${n}. ${n - 1} · ${n} · ${lasts.length} = ${res}`;
  const zero = lasts.includes(0);
  const other = lasts.filter((d) => d !== 0).length;
  const parts: string[] = [];
  if (zero) parts.push(`endet auf 0: ${n - 1} · ${n - 2} = ${(n - 1) * (n - 2)}`);
  if (other) parts.push(`endet auf ${lasts.filter((d) => d !== 0).join(" oder ")}: ${other} · ${n - 2} · ${n - 2} = ${other * (n - 2) * (n - 2)}`);
  return `${parts.join("; ")}${parts.length > 1 ? `; zusammen ${res}` : ""}`;
}

/** Lösungsweg „Warum wird es auf jeder Stufe weniger?“ */
function fewerWay(first: string, second: string, n: number, k: number, thing: string): WorkedLine[] {
  return [
    wl("Ein Beispiel", `Angenommen, für ${first} ist schon ein ${thing} gewählt. Dieses ${thing} darf nicht noch einmal vorkommen – für ${second} steht es nicht mehr zur Verfügung.`, [`1. Stufe: ${n} Möglichkeiten`, `2. Stufe: ${n} − 1 = ${n - 1} Möglichkeiten`]),
    wl("Mit jeder Stufe weniger", `Mit jeder weiteren Stufe ist ein ${thing} mehr verbraucht. Darum wird die Anzahl der Möglichkeiten von Stufe zu Stufe um 1 kleiner.`, Array.from({ length: k }, (_, i) => `${i + 1}. Stufe: ${n - i} Möglichkeiten`)),
  ];
}
const orderWord = (i: number) => ["erste", "zweite", "dritte"][i];

/** Lösungsweg für Stufe 3 (dreistellige Zahlen mit Bedingung), Zahlen wie in codeWay */
function codeWorked(digits: number[], rep: boolean, cond: "keine" | "gerade" | "ungerade" | "fünf" | "größer", big: number, res: number): WorkedLine[] {
  const n = digits.length;
  const L: WorkedLine[] = [];
  const mult = (calc: string) => wl("Multiplizieren", "Die Möglichkeiten der Stellen werden multipliziert.", [calc]);
  if (cond === "keine") {
    L.push(wl("Erste Stelle", `Eine dreistellige Zahl beginnt nicht mit 0. Von den ${n} Ziffern bleiben ${n - 1} für die erste Stelle.`, [`erste Stelle: ${n - 1}`]));
    if (rep) {
      L.push(wl("Zweite und dritte Stelle", `Ziffern dürfen mehrfach vorkommen, auch die 0 ist erlaubt: Für jede dieser Stellen gibt es alle ${n} Ziffern.`, [`zweite Stelle: ${n}`, `dritte Stelle: ${n}`]));
      L.push(mult(`${n - 1} · ${n} · ${n} = ${res}`));
    } else {
      L.push(wl("Zweite Stelle", `Eine Ziffer ist schon verbraucht, aber die 0 ist jetzt erlaubt: Es bleiben ${n} − 1 = ${n - 1} Ziffern.`, [`zweite Stelle: ${n - 1}`]));
      L.push(wl("Dritte Stelle", `Zwei Ziffern sind schon verbraucht: Es bleiben ${n - 2} Ziffern.`, [`dritte Stelle: ${n - 2}`]));
      L.push(mult(`${n - 1} · ${n - 1} · ${n - 2} = ${res}`));
    }
    L.push(wl("Ergebnis", `Es gibt ${res} solche Zahlen.`));
    return L;
  }
  if (cond === "größer") {
    const h = big / 100;
    const firsts = digits.filter((d) => d > h);
    const rest = rep ? n * n : (n - 1) * (n - 2);
    const restText = rep ? `${n} · ${n}` : `${n - 1} · ${n - 2}`;
    L.push(wl("Bedingung verstehen", `Die Zahl soll größer als ${big} sein. Das hängt zuerst von der ersten Ziffer ab: Ist sie größer als ${h}, ist die Zahl auf jeden Fall größer als ${big}. Ist sie genau ${h}, kommt es auf die übrigen Ziffern an.`));
    const sums: number[] = [];
    if (firsts.length) {
      L.push(wl(`Erste Ziffer größer als ${h}`, `Dafür ${firsts.length === 1 ? "kommt 1 Ziffer" : `kommen ${firsts.length} Ziffern`} infrage (${joinAnd(firsts.map(String))}). Für die beiden anderen Stellen ${rep ? "darf jede Ziffer stehen" : "bleiben nach und nach weniger Ziffern übrig"}: ${restText} = ${rest}.`, [`${firsts.length} · ${restText} = ${firsts.length * rest}`]));
      sums.push(firsts.length * rest);
    }
    if (digits.includes(h)) {
      if (rep) { L.push(wl(`Erste Ziffer ${h}`, `Mit ${h} vorn gibt es ${restText} = ${rest} Zahlen. Nur ${big} selbst ist nicht größer als ${big}.`, [`${rest} − 1 = ${rest - 1}`])); sums.push(rest - 1); }
      else { L.push(wl(`Erste Ziffer ${h}`, `Mit ${h} vorn gibt es ${restText} = ${rest} Zahlen. ${big} selbst ist nicht legbar (die 0 gibt es nur einmal), also sind alle größer als ${big}.`, [`${restText} = ${rest}`])); sums.push(rest); }
    }
    if (sums.length > 1) L.push(wl("Addieren", "Die Fälle schließen sich aus (die erste Ziffer ist verschieden), deshalb addierst du.", [`${sums.join(" + ")} = ${res}`]));
    L.push(wl("Ergebnis", `Es gibt ${res} solche Zahlen.`));
    return L;
  }
  const ok = (d: number) => (cond === "gerade" ? d % 2 === 0 : cond === "ungerade" ? d % 2 === 1 : d % 5 === 0);
  const lasts = digits.filter(ok);
  const word = cond === "gerade" ? "gerade" : cond === "ungerade" ? "ungerade" : "durch 5 teilbar";
  L.push(wl("Mit der Bedingung beginnen", `Die Zahl soll ${word} sein. Das entscheidet allein die letzte Stelle. Beginne darum dort. Zugelassen sind: ${lasts.join(", ")} (${lasts.length} ${lasts.length === 1 ? "Ziffer" : "Ziffern"}).`, [`letzte Stelle: ${lasts.length}`]));
  if (rep) {
    L.push(wl("Erste Stelle", `Die erste Stelle darf nicht 0 sein: ${n - 1} Ziffern.`, [`erste Stelle: ${n - 1}`]));
    L.push(wl("Mittlere Stelle", `Ziffern dürfen mehrfach vorkommen: alle ${n} Ziffern sind erlaubt.`, [`mittlere Stelle: ${n}`]));
    L.push(mult(`${n - 1} · ${n} · ${lasts.length} = ${res}`));
  } else {
    const zero = lasts.includes(0);
    const other = lasts.filter((d) => d !== 0).length;
    L.push(wl("Fälle unterscheiden", zero ? "Weil keine Ziffer doppelt vorkommt und die erste Stelle nicht 0 sein darf, spielt die 0 eine Sonderrolle. Rechne zwei Fälle getrennt: Die Zahl endet auf 0, oder sie endet auf eine andere zugelassene Ziffer." : "Weil keine Ziffer doppelt vorkommt und die erste Stelle nicht 0 sein darf, rechnest du Stelle für Stelle: zuerst die letzte, dann die erste, dann die mittlere."));
    const sums: number[] = [];
    if (zero) {
      L.push(wl("Fall: endet auf 0", `Die 0 steht hinten. Für die erste Stelle bleiben ${n - 1} Ziffern, für die mittlere ${n - 2}.`, [`${n - 1} · ${n - 2} = ${(n - 1) * (n - 2)}`]));
      sums.push((n - 1) * (n - 2));
    }
    if (other) {
      L.push(wl(`Fall: endet auf ${lasts.filter((d) => d !== 0).join(" oder ")}`, `Für die letzte Stelle gibt es ${other} Möglichkeit${other > 1 ? "en" : ""}. Die erste Stelle darf weder 0 noch die letzte Ziffer sein: ${n - 2} Ziffern. Die mittlere Stelle darf alles Übrige sein (auch 0): ${n - 2} Ziffern.`, [`${other} · ${n - 2} · ${n - 2} = ${other * (n - 2) * (n - 2)}`]));
      sums.push(other * (n - 2) * (n - 2));
    }
    if (sums.length > 1) L.push(wl("Addieren", "Die beiden Fälle schließen sich aus, deshalb werden die Anzahlen addiert.", [`${sums.join(" + ")} = ${res}`]));
  }
  L.push(wl("Ergebnis", `Es gibt ${res} solche Zahlen.`));
  return L;
}

const codes = block("mstufig-codes", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const c = pick(rng, LOCKS);
    const s = pick(rng, SYMS);
    const k = 3;
    const total = s.n ** k;
    return {
      context: c.ctx, intro: [P(c.text(name, k, s.text))],
      steps: [{ ...step("Wie viele verschiedene Codes gibt es? Ergänze.", [
        P(num(s.n), " · ", num(s.n), " · ", num(s.n), " = ", num(total, { width: 4, mistakes: [mistake(3 * s.n, `Du hast addiert. Jede Einstellung ${c.part.of} passt zu jeder Einstellung der anderen – also multiplizieren.`), mistake(s.n * (s.n - 1) * (s.n - 2), "Beim Schloss darf ein Zeichen mehrfach vorkommen.")] }), " Codes"),
      ], `Wie viele Einstellungen hat ${c.part.each} (${s.text})? Wie viele ${c.part.pl} hat das Schloss?`, `${s.n} · ${s.n} · ${s.n} = ${total}`, [
        wl("Eine Stelle", `${cap(c.part.each)} hat ${s.n} Möglichkeiten (${s.text}).`, [`${s.n} Möglichkeiten`]),
        wl("Alle Stellen verbinden", `Zeichen dürfen mehrfach vorkommen. Zu jeder Einstellung ${c.part.of} passt jede Einstellung der anderen – deshalb werden die Anzahlen multipliziert, nicht addiert.`, [`${s.n} · ${s.n} · ${s.n} = ${total}`]),
        wl("Ergebnis", `Es gibt ${total} verschiedene Codes.`)]), hintRetry: `Die erste Lücke ist die Anzahl der Einstellungen ${c.part.of}. Für die weiteren ${c.part.pl} gilt dasselbe.` }],
    };
  }
  if (level === 2) {
    if (rng() < 0.5) {
      const c = pick(rng, LOCKS);
      const s = pick(rng, SYMS.filter((x) => x.n >= 5));
      const res = s.n * (s.n - 1) * (s.n - 2);
      return {
        context: c.ctx, intro: [P(c.text(name, 3, s.text) + ` ${name} wählt einen Code, in dem kein Zeichen doppelt vorkommt.`)],
        steps: [step("Warum wird die Anzahl der Möglichkeiten auf jeder Stufe kleiner?", [warumWeniger(rng, c.part)], `Lies die 4 Begründungen. Welche beschreibt, was mit einem schon gewählten Zeichen beim nächsten Schritt passiert?`, "Weil kein Zeichen doppelt vorkommen darf, fällt auf jeder Stufe ein Zeichen weg.", fewerWay(c.part.first, c.part.second, s.n, 3, "Zeichen")),
          { ...step("Wie viele solche Codes gibt es?", [
            P("Anzahl: ", num(res, { width: 4, mistakes: [mistake(s.n ** 3, "Kein Zeichen darf doppelt vorkommen – auf jeder Stufe gibt es eine Möglichkeit weniger."), mistake(3 * s.n - 3, "Du hast addiert. " + PROD_RULE)] }), " Codes"),
          ], `Für ${c.part.first} kommen ${s.text} infrage. Für ${c.part.second} ist genau 1 davon verbraucht: Wie viele bleiben?`,
          `${s.n} · ${s.n - 1} · ${s.n - 2} = ${res}`, [
            wl("Erste Stufe", `Für ${c.part.first} gibt es alle ${s.n} Zeichen (${s.text}).`, [`${s.n} Möglichkeiten`]),
            wl("Zweite Stufe", `Das erste Zeichen darf nicht noch einmal vorkommen: ${s.n - 1} Möglichkeiten.`, [`${s.n - 1} Möglichkeiten`]),
            wl("Dritte Stufe", `Zwei Zeichen sind schon verbraucht: ${s.n - 2} Möglichkeiten.`, [`${s.n - 2} Möglichkeiten`]),
            wl("Multiplizieren", "Zu jeder Wahl passen alle Wahlen der nächsten Stufe, die Anzahlen werden multipliziert.", [`${s.n} · ${s.n - 1} · ${s.n - 2} = ${res}`]),
            wl("Ergebnis", `Es gibt ${res} solche Codes.`)]), hintRetry: `Die ersten 2 Stufen ergeben ${s.n} · ${s.n - 1} = ${s.n * (s.n - 1)} Codes. Was kommt mit der dritten Stufe dazu?` }],
      };
    }
    const nCards = randInt(rng, 4, 6);
    const k = nCards >= 5 ? randInt(rng, 2, 3) : 3;
    const digits = sample(rng, range(1, 9), nCards).sort((a, b) => a - b);
    const res = prodRange(nCards, k);
    const ctx = pick(rng, ["ziffernkarten", "zahlenrätsel", "hausnummer"] as const);
    const text = ctx === "ziffernkarten" ? `${name} hat die Ziffernkarten ${joinAnd(digits.map(String))} und legt damit ${k === 2 ? "zweistellige" : "dreistellige"} Zahlen. Jede Karte gibt es nur einmal.`
      : ctx === "zahlenrätsel" ? `Für ein Zahlenrätsel bildet ${name} ${k === 2 ? "zweistellige" : "dreistellige"} Zahlen aus den Ziffern ${joinAnd(digits.map(String))}. Keine Ziffer darf doppelt vorkommen.`
        : `Aus den Metallziffern ${joinAnd(digits.map(String))} (je einmal vorhanden) soll eine ${k === 2 ? "zweistellige" : "dreistellige"} Hausnummer werden.`;
    return {
      context: ctx, intro: [P(text)],
      steps: [step("Warum wird die Anzahl der Möglichkeiten auf jeder Stufe kleiner?", [warumWeniger(rng, STELLE)], `Lies die 4 Begründungen. Welche beschreibt, was mit einer schon gewählten Ziffer beim nächsten Schritt passiert?`, "Weil keine Ziffer doppelt vorkommen darf, fällt auf jeder Stufe eine Ziffer weg.", fewerWay(STELLE.first, STELLE.second, nCards, k, "Ziffer")),
        { ...step("Wie viele verschiedene Zahlen sind möglich?", [
          P("Anzahl: ", num(res, { width: 4, mistakes: [mistake(nCards ** k, "Jede Ziffer gibt es nur einmal – auf jeder Stufe gibt es eine Möglichkeit weniger."), mistake(nCards * k, "Die Anzahlen der Stellen werden multipliziert, nicht mit der Stellenzahl.")] })),
        ], `Für die erste Stelle kommen alle ${nCards} Ziffernkarten infrage. Wie viele bleiben für die zweite?`,
        `${Array.from({ length: k }, (_, i) => nCards - i).join(" · ")} = ${res}`, [
          ...Array.from({ length: k }, (_, i) => wl(`${cap(orderWord(i))} Stelle`, i === 0 ? `Für die erste Stelle kommt jede der ${nCards} Ziffern infrage.` : `${i} Ziffer${i > 1 ? "n sind" : " ist"} schon verbraucht: ${nCards} − ${i} = ${nCards - i} Möglichkeiten.`, [`${nCards - i} Möglichkeiten`])),
          wl("Multiplizieren", "Zu jeder Wahl passen alle Wahlen der nächsten Stelle, die Anzahlen werden multipliziert.", [`${Array.from({ length: k }, (_, i) => nCards - i).join(" · ")} = ${res}`]),
          wl("Ergebnis", `Es sind ${res} verschiedene Zahlen möglich.`)]), hintRetry: k === 3 ? `Die ersten 2 Stellen ergeben ${nCards} · ${nCards - 1} = ${nCards * (nCards - 1)} Zahlen. Was kommt mit der dritten Stelle dazu?` : `Für die zweite Stelle bleiben ${nCards - 1} Ziffernkarten. Was rechnest du mit ${nCards} und ${nCards - 1}?` }],
    };
  }
  // Stufe 3: Bedingungen
  return draw(() => {
    const rep = rng() < 0.5;
    const nCards = randInt(rng, 4, 5);
    const digits = [0, ...sample(rng, range(1, 9), nCards - 1)].sort((a, b) => a - b);
    const cond = pick(rng, ["keine", "gerade", "ungerade", "fünf", "größer"] as const);
    const big = pick(rng, [300, 400, 500, 600]);
    const val = (d: number[]) => d[0] * 100 + d[1] * 10 + d[2];
    const extra = (d: number[]) => cond === "gerade" ? d[2] % 2 === 0 : cond === "ungerade" ? d[2] % 2 === 1 : cond === "fünf" ? d[2] % 5 === 0 : cond === "größer" ? val(d) > big : true;
    const res = countNumbers(digits, 3, rep, (d) => d[0] !== 0 && extra(d));
    const noLead = countNumbers(digits, 3, rep, extra);
    const noExtra = countNumbers(digits, 3, rep, (d) => d[0] !== 0);
    const condText = cond === "gerade" ? "gerade" : cond === "ungerade" ? "ungerade" : cond === "fünf" ? "durch 5 teilbar" : cond === "größer" ? `größer als ${big}` : "";
    const q = cond === "keine" ? "Wie viele dreistellige Zahlen sind möglich?" : `Wie viele dieser dreistelligen Zahlen sind ${condText}?`;
    const ctx = rep ? "zahlenschloss-ziffern" : "ziffernkarten";
    const text = rep ? `${name} bildet dreistellige Zahlen aus den Ziffern ${joinAnd(digits.map(String))}. Jede Ziffer darf mehrfach vorkommen.`
      : `${name} legt mit den Ziffernkarten ${joinAnd(digits.map(String))} dreistellige Zahlen. Jede Karte gibt es nur einmal.`;
    const miss: Mistake[] = [mistake(noLead, "Eine dreistellige Zahl beginnt nicht mit 0.")];
    if (cond !== "keine") miss.push(mistake(noExtra, `Du hast alle dreistelligen Zahlen gezählt. Gefragt sind nur die, die ${condText} sind.`));
    if (cond === "größer" && rep && digits.includes(big / 100)) miss.push(mistake(res + 1, `${big} selbst ist nicht größer als ${big}.`));
    const hintText = cond === "gerade" || cond === "ungerade" || cond === "fünf" ? `Welche der Ziffern ${joinAnd(digits.map(String))} dürfen ganz hinten stehen? Und welche nicht vorne?` : cond === "größer" ? `Die Zahl soll größer als ${big} sein. Welche Ziffern dürfen vorne stehen, damit das sicher klappt?` : `Vorne darf keine 0 stehen. Welche der Ziffern ${joinAnd(digits.map(String))} bleiben für die erste Stelle?`;
    const lastDigits = digits.filter((d) => (cond === "gerade" ? d % 2 === 0 : cond === "ungerade" ? d % 2 === 1 : d % 5 === 0));
    const h = big / 100;
    const firsts = digits.filter((d) => d > h);
    const restLasts = lastDigits.filter((d) => d !== 0);
    const lastText = joinOr(lastDigits.map(String));
    const lastCount = lastDigits.length === 1 ? "ist 1 Möglichkeit" : `sind ${lastDigits.length} Möglichkeiten`;
    const retry = cond === "keine"
      ? `Von den ${digits.length} Ziffern bleibt die 0 für vorne weg, also ${digits.length - 1} Möglichkeiten. Wie viele Stellen folgen noch?`
      : cond === "größer"
        ? firsts.length === 0
          ? `Keine Ziffer ist größer als ${h}. Mit ${h} vorne entscheidet der Rest der Zahl.`
          : digits.includes(h)
            ? `Mit ${joinOr(firsts.map(String))} vorne ist die Zahl sicher größer als ${big}. Prüfe auch ${h} vorne: Wird die Zahl dann größer als ${big}?`
            : `Mit ${joinOr(firsts.map(String))} vorne ist die Zahl sicher größer als ${big}. Wie viele Ziffern bleiben für die anderen Stellen?`
        : rep
          ? `Ganz hinten dürfen ${lastText} stehen, das ${lastCount}. Wie viele Ziffern bleiben für die erste Stelle ohne die 0?`
          : lastDigits.includes(0) && restLasts.length > 0
            ? `Ganz hinten dürfen ${lastText} stehen. Bei 0 bleiben ${digits.length - 1} Ziffern für die erste Stelle, bei ${joinOr(restLasts.map(String))} nur ${digits.length - 2}.`
            : lastDigits.includes(0)
              ? `Ganz hinten darf nur 0 stehen. Für die erste Stelle bleiben ${digits.length - 1} Ziffern.`
              : `Ganz hinten dürfen ${lastText} stehen. Für die erste Stelle bleiben ${digits.length - 2} Ziffern, denn 0 und die letzte Ziffer fallen weg.`;
    return {
      res, noLead, noExtra, cond, draft: {
        context: ctx, intro: [P(text)],
        steps: [{ ...step(q, [P("Anzahl: ", num(res, { mistakes: miss }))], hintText,
          codeWay(digits, rep, cond, big, res), codeWorked(digits, rep, cond, big, res)), hintRetry: retry }],
      } as Draft,
    };
  }, (x) => x.res >= 4 && x.res <= 120 && (x.cond === "größer" || x.res !== x.noLead) && (x.cond === "keine" || x.res !== x.noExtra)).draft;
});

// ===========================================================================
// 6.2 Wahrscheinlichkeiten bei Baumdiagrammen
// ===========================================================================

const WCOL: PartColor[] = ["green", "coral", "blue", "yellow", "purple"];
/** Glücksrad mit gleich großen Feldern: counts[i] Felder der Farbe cols[i] */
function wheelOf(rng: Rng, counts: number[], cols: PartColor[]): Content {
  const items = counts.flatMap((c, i) => Array.from({ length: c }, () => cols[i]));
  return wheel(spread(rng, items, (x) => x).map((color): Sector => ({ color })));
}
/** „3 rote Kugeln und eine blaue Kugel“ */
const balls = (items: [number, typeof COLORS[number]][], noun: [string, string] = ["Kugel", "Kugeln"]) =>
  joinAnd(items.map(([n, c]) => (n === 1 ? `eine ${c.adj} ${noun[0]}` : `${n} ${c.pl} ${noun[1]}`)));
const SUM1 = "An jeder Verzweigung ergeben die Wahrscheinlichkeiten zusammen 1.";

/** Fehlerhinweise für eine Anteil-Lücke a/n (Felder, Kugeln) */
const shareMiss = (a: number, n: number, whole: string) => wfs(
  wf([a, n - a], `Unten steht die Anzahl aller ${whole}, nicht die der anderen.`),
  wf([n, a], "Zähler und Nenner vertauscht? Oben steht die Anzahl der günstigen, unten die aller Möglichkeiten."),
);

// --- mstufig-aeste-beschriften ----------------------------------------------

/** dir: nach dem „guten“ ersten Ergebnis ist das gute zweite Ergebnis mindestens so wahrscheinlich; min: Mindestwert für das gute Ergebnis */
interface S1Ctx { ctx: string; intro: (n: string) => string; s1: string[]; s2: string[]; dir?: boolean; min?: number; /** gutes 2. Ergebnis nach den 1. Ergebnissen absteigend (leicht ≥ mittel ≥ schwer) */ desc?: boolean; /** Mindestwert nur für das gute 2. Ergebnis */ min2?: number }
const S1CTX: S1Ctx[] = [
  { ctx: "wetter", intro: () => "Das Baumdiagramm zeigt die Wettervorhersage für Samstag und Sonntag.", s1: ["Sonne", "Regen"], s2: ["Sonne", "Regen"] },
  { ctx: "freiwurf", intro: (n) => `${n} wirft zwei Freiwürfe. Wie gut der zweite Wurf gelingt, hängt vom ersten ab.`, s1: ["Treffer", "daneben"], s2: ["Treffer", "daneben"], dir: true, min: 0.5 },
  { ctx: "bus", intro: (n) => `${n} fährt mit dem Bus zum Bahnhof und will dort den Zug erreichen.`, s1: ["pünktlich", "zu spät"], s2: ["erreicht", "verpasst"], dir: true },
  { ctx: "tennis", intro: (n) => `Beim Tennis schlägt ${n} auf. Das Baumdiagramm zeigt, ob der Aufschlag gelingt und ob danach der Punkt gewonnen wird.`, s1: ["gut", "Fehler"], s2: ["Punkt", "kein Punkt"], dir: true },
  { ctx: "schulfest", intro: () => "Auf dem Schulfest dreht man zuerst ein Glücksrad. Je nach Farbe zieht man danach aus einer anderen Lostrommel.", s1: ["rot", "blau", "gelb"], s2: ["Gewinn", "Niete"] },
  { ctx: "quiz", intro: (n) => `Beim Quiz wird zuerst eine leichte, mittlere oder schwere Frage gezogen. Dann antwortet ${n} richtig oder falsch.`, s1: ["leicht", "mittel", "schwer"], s2: ["richtig", "falsch"], desc: true, min2: 0.5 },
  { ctx: "ampel", intro: (n) => `Auf dem Schulweg von ${n} stehen zwei Ampeln, die aufeinander abgestimmt sind.`, s1: ["grün", "rot"], s2: ["grün", "rot"], dir: true },
  { ctx: "schulweg", intro: (n) => `Das Baumdiagramm zeigt, wie ${n} zur Schule kommt und ob es pünktlich klappt.`, s1: ["Rad", "Bus", "zu Fuß"], s2: ["pünktlich", "zu spät"], min2: 0.5 },
];

/** k Wahrscheinlichkeiten, Summe 1: Dezimalzahlen (Zehntel bzw. Zwanzigstel) oder Brüche mit gemeinsamem Nenner */
function randomDist(rng: Rng, k: number, style: PStyle): Fr[] {
  const d = style === "dec" ? pick(rng, [10, 10, 20]) : pick(rng, [4, 5, 6, 8, 10, 12]);
  return draw(() => {
    const cuts = sample(rng, range(1, d - 1), k - 1).sort((a, b) => a - b);
    const parts = [...cuts, d].map((c, i) => c - (i ? cuts[i - 1] : 0));
    return parts.map((x) => fr(x, d));
  }, (ps) => ps.every((p) => p[0] > 0) && (k === 2 || new Set(ps.map(ft)).size >= 2));
}

const aesteBeschriften = block("mstufig-aeste-beschriften", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const cols = sample(rng, WCOL, 2);
    const [nA, aA, nB, aB] = draw(() => { const nA = randInt(rng, 3, 8), nB = randInt(rng, 3, 8); return [nA, randInt(rng, 1, nA - 1), nB, randInt(rng, 1, nB - 1)]; },
      ([nA, aA, nB, aB]) => aA * nB !== aB * nA && aA * 2 !== nA);
    const coinGaps = rng() < 0.5;
    const wheelNodes = (n: number, a: number): TNode[] => [{ label: COLOR_NOUN[cols[0]], p: [a, n], key: `${a}/${n}` }, { label: COLOR_NOUN[cols[1]], p: [n - a, n], key: `${n - a}/${n}` }];
    const nodes: TNode[] = [
      { label: "Kopf", p: [1, 2], children: wheelNodes(nA, aA) },
      { label: "Zahl", p: [1, 2], children: wheelNodes(nB, aB) },
    ];
    return {
      context: "münze-glücksrad",
      intro: [P(`${name} wirft eine Münze. Bei Kopf dreht ${name} danach Glücksrad A, bei Zahl Glücksrad B.`), P({ bold: "Glücksrad A" }), wheelOf(rng, [aA, nA - aA], cols), P({ bold: "Glücksrad B" }), wheelOf(rng, [aB, nB - aB], cols)],
      steps: [step("Trage die Wahrscheinlichkeiten an den Ästen ein.", [
        treeC(nodes, {
          p: (path) => {
            const node = path[path.length - 1];
            if (path.length === 1) return coinGaps ? [fgap([1, 2])] : pin(node.p);
            const [a, n] = node.p;
            const other = path[0].label === "Kopf" ? [aB, nB] : [aA, nA];
            const oa = node.label === COLOR_NOUN[cols[0]] ? other[0] : other[1] - other[0];
            return [fgap([a, n], wfs(wf([oa, other[1]], `Das passt zum anderen Glücksrad. Nach ${path[0].label} wird Glücksrad ${path[0].label === "Kopf" ? "A" : "B"} gedreht.`), shareMiss(a, n, "Felder")))];
          },
        }),
      ], "Nach Kopf und nach Zahl wird je ein anderes Glücksrad gedreht. Wie viele Felder hat dort die Farbe, wie viele hat das Rad?",
      `${coinGaps ? `Münze: je $${fracTex(1, 2)}$. ` : ""}Nach Kopf (Rad A): $${texF([aA, nA])}$ und $${texF([nA - aA, nA])}$; nach Zahl (Rad B): $${texF([aB, nB])}$ und $${texF([nB - aB, nB])}$.`, [
        wl("Aufbau lesen", "Die Münze entscheidet, welches Glücksrad gedreht wird. Die Äste der 2. Stufe gehören darum je nach Ast der 1. Stufe zu einem anderen Rad.", ["Kopf → Glücksrad A", "Zahl → Glücksrad B"]),
        wl("Münze", "Kopf und Zahl sind gleich wahrscheinlich. Die Wahrscheinlichkeiten an einer Verzweigung ergeben zusammen 1.", ["1/2 + 1/2 = 1"]),
        wl("Glücksrad A", `Zähle bei Rad A die Felder: Die Wahrscheinlichkeit einer Farbe ist die Zahl ihrer Felder geteilt durch die Zahl aller Felder (${nA}).`, [`${COLOR_NOUN[cols[0]]}: ${fq(aA, nA)}`, `${COLOR_NOUN[cols[1]]}: ${fq(nA - aA, nA)}`]),
        wl("Glücksrad B", `Ebenso bei Rad B mit ${nB} Feldern.`, [`${COLOR_NOUN[cols[0]]}: ${fq(aB, nB)}`, `${COLOR_NOUN[cols[1]]}: ${fq(nB - aB, nB)}`]),
        wl("Kontrolle", "An jeder Verzweigung ergeben die Äste zusammen 1.", [`${ft([aA, nA])} + ${ft([nA - aA, nA])} = 1`, `${ft([aB, nB])} + ${ft([nB - aB, nB])} = 1`], [treeC(nodes)])])],
    };
  }
  if (level === 2) {
    const cols = sample(rng, WCOL, 2);
    const n = randInt(rng, 4, 8);
    const a = draw(() => randInt(rng, 1, n - 1), (x) => 2 * x !== n);
    const labels = [COLOR_NOUN[cols[0]], COLOR_NOUN[cols[1]]];
    const nodes = stageTree(3, () => [{ label: labels[0], p: [a, n] as Fr }, { label: labels[1], p: [n - a, n] as Fr }]);
    // Verzweigungen: Start, zwei auf Stufe 2, vier auf Stufe 3 → Start + je eine zufällige der Stufen 2 und 3
    // Start und eine weitere Verzweigung (Stufe 2 oder 3) – die übrigen Äste bleiben unbeschriftet
    const other = rng() < 0.5 ? pick(rng, nodes) : pick(rng, pick(rng, nodes).children!);
    const gapParents = new Set<TNode | null>([null, other]);
    return {
      context: "glücksrad",
      intro: [P(`${name} dreht das Glücksrad dreimal.`), wheelOf(rng, [a, n - a], cols)],
      steps: [step("Trage an den Ästen mit Lücken die Wahrscheinlichkeiten ein.", [
        treeC(nodes, {
          p: (path) => {
            const parent = path.length === 1 ? null : path[path.length - 2];
            if (!gapParents.has(parent)) return null;
            const node = path[path.length - 1];
            return [fgap(node.p, shareMiss(node.p[0], n, "Felder"))];
          },
        }),
      ], "Das Rad hat bei allen 3 Drehungen dieselben Felder. Zähle die Felder der Farbe und alle Felder.",
      `Bei jeder Drehung: ${labels[0]} $${texF([a, n])}$, ${labels[1]} $${texF([n - a, n])}$ – an allen Verzweigungen gleich.`, [
        wl("Anteile ablesen", `Das Glücksrad hat ${n} gleich große Felder: ${a} davon sind ${labels[0]}, ${n - a} sind ${labels[1]}. Die Wahrscheinlichkeit einer Farbe ist die Zahl ihrer Felder geteilt durch ${n}.`, [`${labels[0]}: ${fq(a, n)}`, `${labels[1]}: ${fq(n - a, n)}`]),
        wl("Immer dasselbe Rad", "Es wird dreimal dasselbe Rad gedreht. Das Rad verändert sich nicht – deshalb stehen an allen Verzweigungen, egal was vorher kam, dieselben Wahrscheinlichkeiten in derselben Reihenfolge.", undefined, [treeC(nodes)]),
        wl("Kontrolle", "An jeder Verzweigung ergeben die Äste zusammen 1.", [`${ft([a, n])} + ${ft([n - a, n])} = 1`])])],
    };
  }
  const c = pick(rng, S1CTX);
  const style: PStyle = rng() < 0.5 ? "dec" : "frac";
  const { p1, p2 } = draw(() => ({ p1: randomDist(rng, c.s1.length, style), p2: c.s1.map(() => randomDist(rng, c.s2.length, style)) }), ({ p1, p2 }) => {
    if (c.dir && fval(p2[0][0]) < fval(p2[1][0])) return false;
    if (c.desc && p2.some((s, i) => i > 0 && fval(s[0]) > fval(p2[i - 1][0]))) return false;
    if (c.min2 !== undefined && (c.desc ? fval(p2[0][0]) < c.min2 : p2.some((s) => fval(s[0]) < c.min2!))) return false;
    if (c.min !== undefined && (fval(p1[0]) < c.min || p2.some((s) => fval(s[0]) < c.min!))) return false;
    return true;
  });
  const nodes: TNode[] = c.s1.map((label, i) => ({ label, p: p1[i], children: p2[i].map((p, j) => ({ label: c.s2[j], p })) }));
  const gapOf = new Map<TNode[], number>();
  const sets: TNode[][] = [nodes, ...nodes.map((x) => x.children!)];
  for (const s of sets) gapOf.set(s, randInt(rng, 0, s.length - 1));
  const isGap = (path: TNode[]) => { const set = path.length === 1 ? nodes : path[0].children!; return set.indexOf(path[path.length - 1]) === gapOf.get(set); };
  const way = sets.map((s) => { const g = gapOf.get(s)!; const given = s.filter((_, i) => i !== g).map((x) => (style === "dec" ? dt(x.p) : ft(x.p))); return `1 − ${given.join(" − ")} = ${style === "dec" ? dt(s[g].p) : ft(s[g].p)}`; });
  const exampleSet = sets[1];
  const exampleGap = gapOf.get(exampleSet)!;
  const exampleGiven = style === "dec" ? dt(exampleSet[1 - exampleGap].p) : ft(exampleSet[1 - exampleGap].p);
  return {
    context: c.ctx, intro: [P(c.intro(name))],
    steps: [step("Ergänze die fehlenden Wahrscheinlichkeiten.", [
      treeC(nodes, { style, p: (path) => { const node = path[path.length - 1]; return isGap(path) ? [style === "dec" ? dgap(fval(node.p)) : fgap(node.p)] : pin(node.p, style); } }),
    ], `Nach „${c.s1[0]}“ fehlt 1 Ast. Welche Zahl ergänzt ${exampleGiven} zu 1?`, `${SUM1} ${way.join("; ")}`, [
      wl("Regel", "An jeder Verzweigung ergeben die Wahrscheinlichkeiten der Äste zusammen 1, weil eines der Ergebnisse auf jeden Fall eintritt. Ein fehlender Ast ist also 1 minus die übrigen Äste.", undefined, [treeC(nodes, { style })]),
      ...sets.map((s, i) => wl(i === 0 ? "Verzweigung am Start" : `Verzweigung nach „${c.s1[i - 1]}“`, `Hier fehlt der Ast „${(i === 0 ? c.s1 : c.s2)[gapOf.get(s)!]}“. Rechne 1 minus die anderen Äste.`, [way[i]])),
      wl("Ergebnis", "Mit den berechneten Werten sind alle Verzweigungen vollständig.")])],
  };
});

// --- mstufig-pfadmultiplikation ---------------------------------------------

interface Exp2 { ctx: string; intro: Content[]; nodes: TNode[] }
/** zweistufige Versuche mit Brüchen */
function fracExperiment(rng: Rng, name: string): Exp2 {
  const kind = pick(rng, ["urne-mit", "urne-ohne", "rad", "münze-würfel", "zwei-beutel", "tetraeder"] as const);
  const [c1, c2] = sample(rng, COLORS.slice(0, 4), 2);
  if (kind === "urne-mit" || kind === "urne-ohne") {
    const r = randInt(rng, 2, 6), b = randInt(rng, 2, 6), n = r + b;
    const mit = kind === "urne-mit";
    return {
      ctx: kind, intro: [P(`In einem Beutel liegen ${r} ${c1.pl} und ${b} ${c2.pl} Kugeln. ${name} zieht zwei Kugeln nacheinander ${mit ? "mit" : "ohne"} Zurücklegen.`)],
      nodes: [c1.w, c2.w].map((label, i) => ({
        label, p: fr(i ? b : r, n),
        children: [c1.w, c2.w].map((l2, j) => ({ label: l2, p: mit ? fr(j ? b : r, n) : fr((j ? b : r) - (i === j ? 1 : 0), n - 1) })),
      })),
    };
  }
  if (kind === "rad") {
    const cols = sample(rng, WCOL, 2);
    const n = randInt(rng, 3, 8), a = randInt(rng, 1, n - 1);
    const L = [COLOR_NOUN[cols[0]], COLOR_NOUN[cols[1]]];
    return { ctx: "glücksrad", intro: [P(`${name} dreht das Glücksrad zweimal.`), wheelOf(rng, [a, n - a], cols)], nodes: stageTree(2, () => [{ label: L[0], p: fr(a, n) }, { label: L[1], p: fr(n - a, n) }]) };
  }
  if (kind === "münze-würfel") {
    const [t, f, p] = pick(rng, [["6", "keine 6", [1, 6]], ["gerade", "ungerade", [1, 2]], ["1 oder 2", "3 bis 6", [1, 3]]] as [string, string, Fr][]);
    return { ctx: kind, intro: [P(`${name} wirft eine Münze und würfelt danach mit einem Spielwürfel.`)], nodes: [{ label: "Kopf", p: [1, 2] }, { label: "Zahl", p: [1, 2] }].map((x) => ({ ...x, p: x.p as Fr, children: [{ label: t, p }, { label: f, p: fcomp(p) }] })) };
  }
  if (kind === "tetraeder") {
    const k = pick(rng, [4, 8]);
    return { ctx: kind, intro: [P(`${name} wirft ${k === 4 ? "einen Tetraeder-Würfel (Zahlen 1 bis 4)" : "einen Oktaeder-Würfel (Zahlen 1 bis 8)"} zweimal und achtet nur darauf, ob eine ${k} fällt.`)], nodes: stageTree(2, () => [{ label: String(k), p: fr(1, k) }, { label: `keine ${k}`, p: fr(k - 1, k) }]) };
  }
  const r1 = randInt(rng, 1, 5), b1 = randInt(rng, 1, 5), r2 = randInt(rng, 1, 5), b2 = randInt(rng, 1, 5);
  return {
    ctx: kind, intro: [P(`Beutel 1 enthält ${balls([[r1, c1], [b1, c2]])}, Beutel 2 enthält ${balls([[r2, c1], [b2, c2]])}. ${name} zieht aus jedem Beutel eine Kugel, erst aus Beutel 1, dann aus Beutel 2.`)],
    nodes: [c1.w, c2.w].map((label, i) => ({ label, p: fr(i ? b1 : r1, r1 + b1), children: [c1.w, c2.w].map((l2, j) => ({ label: l2, p: fr(j ? b2 : r2, r2 + b2) })) })),
  };
}

interface DecCtx { ctx: string; o: [string, string]; ps: number[]; intro: (n: string, k: number) => string }
const DECCTX: DecCtx[] = [
  { ctx: "freiwurf", o: ["Treffer", "daneben"], ps: [0.6, 0.7, 0.8, 0.9, 0.5], intro: (n, k) => `${n} wirft ${k === 2 ? "zwei" : "drei"} Freiwürfe. Die Trefferwahrscheinlichkeit steht im Baumdiagramm.` },
  { ctx: "elfmeter", o: ["Tor", "gehalten"], ps: [0.7, 0.8, 0.9, 0.6], intro: (n, k) => `${n} schießt ${k === 2 ? "zwei" : "drei"} Elfmeter.` },
  { ctx: "bus", o: ["pünktlich", "verspätet"], ps: [0.8, 0.9, 0.7], intro: (n, k) => `${n} fährt an ${k === 2 ? "zwei" : "drei"} Tagen mit dem Bus zur Schule.` },
  { ctx: "samen", o: ["keimt", "keimt nicht"], ps: [0.6, 0.7, 0.8, 0.9], intro: (n, k) => `${n} sät ${k === 2 ? "zwei" : "drei"} Sonnenblumenkerne.` },
  { ctx: "regen", o: ["Regen", "trocken"], ps: [0.2, 0.3, 0.4], intro: (_, k) => `Das Baumdiagramm zeigt die Regenwahrscheinlichkeit für ${k === 2 ? "Samstag und Sonntag" : "Freitag, Samstag und Sonntag"}.` },
  { ctx: "ampel", o: ["grün", "rot"], ps: [0.4, 0.5, 0.6, 0.3], intro: (n, k) => `${n} fährt mit dem Rad an ${k === 2 ? "zwei" : "drei"} Ampeln vorbei.` },
  { ctx: "torwand", o: ["Treffer", "daneben"], ps: [0.2, 0.3, 0.4], intro: (n, k) => `${n} schießt beim Schulfest ${k === 2 ? "zweimal" : "dreimal"} auf die Torwand.` },
];
const dfr = (x: number): Fr => fr(Math.round(x * 100), 100);

const ORDER_MSG = "Schreib die Faktoren in der Reihenfolge des Pfades: zuerst der Ast der 1. Stufe.";
/** Wahrscheinlichkeiten desselben Ergebnisses an anderen Verzweigungen derselben Stufe (typischer Fehler: falscher Ast) */
function siblingsOf(nodes: TNode[], path: TNode[]): Fr[] {
  if (path.length < 2) return [];
  const last = path[path.length - 1];
  const own = last.p;
  const out: Fr[] = [];
  for (const p of paths(nodes)) {
    const node = p[path.length - 1];
    if (node && node.label === last.label && node !== last && !feq(node.p, own) && !out.some((f) => feq(f, node.p))) out.push(node.p);
  }
  return out;
}

const pfadMult = block("mstufig-pfadmultiplikation", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const e = fracExperiment(rng, name);
    const all = paths(e.nodes);
    const path = pick(rng, all);
    const [p1, p2] = path.map((x) => x.p);
    const res = fmul(p1, p2);
    // gleiche Brüche (5/7 · 5/7): „Zähler und Nenner addiert“ ergibt denselben Wert wie ein einzelner Faktor – (auch 35/49) ist dann kein Hinweis aufs Addieren
    const sameFactor = feq(p1, p2);
    const addMsg = sameFactor ? "Das ist nur ein Faktor. Multipliziere beide Brüche: Zähler mal Zähler, Nenner mal Nenner." : "Brüche multipliziert man: Zähler mal Zähler, Nenner mal Nenner – nicht addieren.";
    const miss = { ...wfs(wf([p1[0] + p2[0], p1[1] + p2[1]], addMsg), wf(fadd(p1, p2), "Entlang eines Pfades wird multipliziert, nicht addiert."), wf([p1[0] * p2[0], p1[1] + p2[1]], "Beim Multiplizieren von Brüchen werden auch die Nenner multipliziert.")), natural: p1[1] * p2[1] };
    const right = "Weil entlang eines Pfades beide Bedingungen gleichzeitig gelten – die Wahrscheinlichkeiten werden dann multipliziert.";
    const opts = shuffle(rng, [
      { text: right, message: "" },
      { text: "Weil die Astwahrscheinlichkeiten an einer Verzweigung zusammen 1 ergeben.", message: "Das gilt an einer Verzweigung – entlang eines Pfades nacheinander wird multipliziert." },
      { text: "Weil man sonst das Gegenereignis berechnen müsste.", message: "Das Gegenereignis hilft bei „mindestens einmal“ – hier geht es um einen einzelnen Pfad." },
      { text: "Weil Brüche nur multipliziert werden können.", message: "Brüche kann man auch addieren – beim Pfad kommt es auf das gleichzeitige Eintreten an." },
    ]);
    const options = opts.map((x) => x.text);
    const choice: Content = { t: "choice", options, answer: [options.indexOf(right)], mistakes: opts.flatMap((x, i) => (x.message ? [{ option: i, message: x.message }] : [])) };
    return {
      context: e.ctx, intro: e.intro,
      steps: [step("Warum addiert man die Astwahrscheinlichkeiten entlang eines Pfades nicht?", [choice], `Was bedeutet der Pfad „${pathName(path, ", ")}“: Treten die 2 Ergebnisse nacheinander oder gleichzeitig ein? Was folgt daraus für die Wahrscheinlichkeiten?`, "Entlang eines Pfades treten die Ergebnisse nacheinander ein – die Wahrscheinlichkeiten werden multipliziert.", [
          wl("Der Pfad bedeutet „und“", `Der Pfad „${pathName(path, ", ")}“ gilt nur, wenn beide Ergebnisse eintreten: erst „${path[0].label}“ und danach „${path[1].label}“.`),
          wl("Teil eines Teils", `Das erste Ergebnis tritt nur in ${ft(p1)} aller Fälle ein. Von diesen Fällen setzt sich nur der Anteil ${ft(p2)} bis zum Ende des Pfades fort. Ein Teil von einem Teil berechnet man mit „mal“.`, [`${ft(p1)} · ${ft(p2)} = ${ft(res)}`]),
          wl("Probe mit Addieren", `Addieren würde ${ft(fadd(p1, p2))} ergeben. Das ist mehr als jede der beiden Wahrscheinlichkeiten allein – aber der Pfad kann nicht wahrscheinlicher sein als sein erster Ast. Das Produkt ${ft(res)} ist dagegen kleiner als jeder Faktor, wie es sein muss.`)]),
        step(`Berechne die Wahrscheinlichkeit für „${pathName(path, ", ")}“ mit der Pfadregel. Schreibe die Faktoren in der Reihenfolge des Pfades.`, [
          treeC(e.nodes),
          mline([`P(${tx(pathName(path, ", "))}) = `, { fg: p1, ...wf(p2, ORDER_MSG) }, " \\cdot ", { fg: p2, ...wfs(wf(p1, ORDER_MSG), ...siblingsOf(e.nodes, path).map((f) => wf(f, `Nimm den Ast, der an „${path[0].label}“ hängt.`))) }, " = ", { fg: res, ...miss }]),
        ], `Der Pfad „${pathName(path, ", ")}“: Lies zuerst den Ast „${path[0].label}“, dann „${path[1].label}“. Was machst du mit den Zahlen an den 2 Ästen?`,
        `${ft(p1)} · ${ft(p2)} = ${ft(fmul(p1, p2))}`, [
          wl("Pfad ablesen", `Folge dem Pfad „${pathName(path, ", ")}“ vom Start bis zum Ende und notiere die Wahrscheinlichkeit an jedem Ast, in dieser Reihenfolge.`, [`1. Ast (${path[0].label}): ${ft(p1)}`, `2. Ast (${path[1].label}): ${ft(p2)}`], [treeC(e.nodes)]),
          wl("Multiplizieren", "Entlang eines Pfades wird multipliziert: Zähler mal Zähler, Nenner mal Nenner.", [`${ft(p1)} · ${ft(p2)} = ${fq(p1[0] * p2[0], p1[1] * p2[1])}`]),
          wl("Ergebnis", `Die Wahrscheinlichkeit für „${pathName(path, ", ")}“ ist ${ft(res)}.`)])],
    };
  }
  const k = level === 2 ? 2 : 3;
  const c = pick(rng, DECCTX);
  const p = pick(rng, c.ps);
  const dependent = level === 2 && rng() < 0.35 && c.ctx !== "regen";
  const q = dependent ? pick(rng, c.ps.filter((x) => x !== p).concat([Math.min(0.95, p + 0.1)])) : p;
  const nodes = stageTree(k, (pp) => {
    const pr = pp.length === 0 || !dependent ? p : pp[pp.length - 1].label === c.o[0] ? q : p;
    return [{ label: c.o[0], p: dfr(pr) }, { label: c.o[1], p: dfr(1 - pr) }];
  });
  const all = paths(nodes);
  const path = draw(() => pick(rng, all), (x) => level === 2 || x.some((n) => n.label === c.o[1]));
  const ps = path.map((x) => fval(x.p));
  const prod = ps.reduce((a, b) => a * b, 1);
  const intro = c.intro(name, k) + (dependent ? ` Nach „${c.o[0]}“ ändert sich die Wahrscheinlichkeit beim zweiten Mal.` : "");
  const label = `P(${tx(pathName(path, ", "))}) = `;
  const factors: MP[] = [];
  const r4 = (x: number) => Math.round(x * 1e4) / 1e4;
  ps.forEach((x, i) => {
    if (i) factors.push(" \\cdot ");
    const miss = [
      ...ps.filter((y) => r4(y) !== r4(x)).map((y) => mistake(r4(y), ORDER_MSG)),
      ...siblingsOf(nodes, path.slice(0, i + 1)).map((f) => mistake(r4(fval(f)), `Nimm den Ast, der an „${path[i - 1]?.label}“ hängt.`)),
    ];
    factors.push(dgap(x, { mistakes: miss }));
  });
  if (level === 2) {
    return {
      context: c.ctx, intro: [P(intro)],
      steps: [step(`Berechne die Wahrscheinlichkeit für „${pathName(path, ", ")}“. Schreibe die Faktoren in der Reihenfolge des Pfades.`, [
        treeC(nodes, { style: "dec" }),
        mline([label, ...factors, " = ", dgap(prod, { mistakes: [mistake(Math.round((ps[0] + ps[1]) * 100) / 100, "Entlang eines Pfades wird multipliziert, nicht addiert."), mistake(Math.round(ps[0] * ps[0] * 1e4) / 1e4, "Achte auf die Wahrscheinlichkeit am zweiten Ast.")] })]),
      ], `Der Pfad „${pathName(path, ", ")}“: Welche Zahlen stehen an den 2 Ästen „${path[0].label}“ und „${path[1].label}“?`,
      `${ps.map(fmt).join(" · ")} = ${fmt(Math.round(prod * 1e6) / 1e6)}`, [
        wl("Pfad ablesen", `Folge dem Pfad „${pathName(path, ", ")}“ vom Start bis zum Ende und notiere die Wahrscheinlichkeit an jedem Ast.${dependent ? ` Nach „${c.o[0]}“ gilt eine andere Wahrscheinlichkeit als nach „${c.o[1]}“ – nimm immer den Ast, der an dem Ergebnis davor hängt.` : ""}`, ps.map((x, i) => `${i + 1}. Ast (${path[i].label}): ${fmt(x)}`), [treeC(nodes, { style: "dec" })]),
        wl("Multiplizieren", "Entlang eines Pfades werden die Wahrscheinlichkeiten multipliziert, denn alle Ergebnisse müssen nacheinander eintreten.", [`${ps.map(fmt).join(" · ")} = ${fmt(Math.round(prod * 1e6) / 1e6)}`]),
        wl("Ergebnis", `Die Wahrscheinlichkeit für „${pathName(path, ", ")}“ ist ${fmt(Math.round(prod * 1e6) / 1e6)}.`)])],
    };
  }
  const pct100 = Math.round(prod * 1e5) / 1e3;
  return {
    context: c.ctx, intro: [P(intro)],
    steps: [{ ...step(`Berechne die Wahrscheinlichkeit für „${pathName(path, ", ")}“ in Prozent. Schreibe die Faktoren in der Reihenfolge des Pfades.`, [
      treeC(nodes, { style: "dec" }),
      mline([label, ...factors, " = ", num(pct100, { decimal: true, width: 5, mistakes: [mistake(Math.round(prod * 1e6) / 1e6, "Das ist die Dezimalzahl – gib das Ergebnis in Prozent an."), mistake(Math.round(ps.reduce((a, b) => a + b, 0) * 100 * 1e3) / 1e3, "Entlang eines Pfades wird multipliziert, nicht addiert.")] }), "\\,\\%"]),
    ], `Der Pfad hat 3 Äste: „${path[0].label}“, „${path[1].label}“, „${path[2].label}“. Was ergibt ihr Produkt, und wie rechnest du es in Prozent um?`,
    `${ps.map(fmt).join(" · ")} = ${fmt(Math.round(prod * 1e6) / 1e6)} = ${fmt(pct100)} %`, [
      wl("Pfad ablesen", `Folge dem Pfad „${pathName(path, ", ")}“ vom Start bis zum Ende und notiere die Wahrscheinlichkeit an jedem der drei Äste.`, ps.map((x, i) => `${i + 1}. Ast (${path[i].label}): ${fmt(x)}`), [treeC(nodes, { style: "dec" })]),
      wl("Multiplizieren", "Entlang eines Pfades werden die Wahrscheinlichkeiten multipliziert.", [`${ps.map(fmt).join(" · ")} = ${fmt(Math.round(prod * 1e6) / 1e6)}`]),
      wl("In Prozent umrechnen", "Prozent heißt „von hundert“. Du multiplizierst die Dezimalzahl mit 100 – das Komma wandert zwei Stellen nach rechts.", [`${fmt(Math.round(prod * 1e6) / 1e6)} = ${fmt(pct100)} %`]),
      wl("Ergebnis", `Die Wahrscheinlichkeit für „${pathName(path, ", ")}“ beträgt ${fmt(pct100)} %.`)]), hintRetry: `Zwei Äste ergeben ${fmt(ps[0])} · ${fmt(ps[1])} = ${fmt(Math.round(ps[0] * ps[1] * 1e4) / 1e4)}. Was kommt mit dem dritten Ast dazu?` }],
  };
});

// --- mstufig-pfadaddition ---------------------------------------------------

interface Bin { ctx: string; o: [string, string]; w: string; p: Fr; style: PStyle; intro: Content[] }
/** zweiwertige Versuche für drei Stufen */
function binExperiment(rng: Rng, name: string): Bin {
  const kind = pick(rng, ["urne", "rad", "würfel", "münze", "freiwurf", "samen", "elfmeter"] as const);
  if (kind === "urne") {
    const [c1, c2] = sample(rng, COLORS.slice(0, 4), 2);
    const r = randInt(rng, 1, 4), b = draw(() => randInt(rng, 1, 4), (x) => x !== r);
    return { ctx: kind, o: [c1.w, c2.w], w: cap(c1.w), p: fr(r, r + b), style: "frac", intro: [P(`In einem Beutel liegen ${balls([[r, c1], [b, c2]])}. ${name} zieht dreimal eine Kugel mit Zurücklegen.`)] };
  }
  if (kind === "rad") {
    const cols = sample(rng, WCOL, 2);
    const n = pick(rng, [3, 4, 5]), a = draw(() => randInt(rng, 1, n - 1), (x) => 2 * x !== n);
    return { ctx: "glücksrad", o: [COLOR_NOUN[cols[0]], COLOR_NOUN[cols[1]]], w: COLOR_NOUN[cols[0]], p: fr(a, n), style: "frac", intro: [P(`${name} dreht das Glücksrad dreimal.`), wheelOf(rng, [a, n - a], cols)] };
  }
  if (kind === "würfel") return { ctx: kind, o: ["6", "keine 6"], w: "eine 6", p: [1, 6], style: "frac", intro: [P(`${name} würfelt dreimal mit einem Spielwürfel.`)] };
  if (kind === "münze") return { ctx: kind, o: ["Kopf", "Zahl"], w: "Kopf", p: [1, 2], style: "frac", intro: [P(`${name} wirft eine Münze dreimal.`)] };
  const c = DECCTX.find((x) => x.ctx === kind)!;
  const p = pick(rng, c.ps.filter((x) => x !== 0.5));
  return { ctx: kind, o: c.o, w: c.o[0], p: dfr(p), style: "dec", intro: [P(c.intro(name, 3))] };
}

const pfadAdd = block("mstufig-pfadaddition", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const e = draw(() => fracExperiment(rng, name), (x) => x.ctx !== "münze-würfel");
    const all = paths(e.nodes);
    const [A, B] = [e.nodes[0].label, e.nodes[1].label];
    const same = rng() < 0.35;
    const ev = same ? "zweimal dasselbe Ergebnis" : `einmal ${A}, einmal ${B}`;
    const ans = all.map((p, i) => ((p[0].label === p[1].label) === same ? i : -1)).filter((i) => i >= 0);
    const D1 = all.map((p) => pathP(p)[1]).reduce((a, b) => (a * b) / gcdN(a, b), 1);
    const raw = (p: TNode[]): Fr => [Math.round(fval(pathP(p)) * D1), D1];
    const parts = ans.map((i) => raw(all[i]));
    const res = fadd(...parts);
    // Ergebnis ungekürzt mit dem gemeinsamen Nenner prüfen (raw): „nur ein Pfad“ greift genau bei „Eingabe = ein Summand“,
    // auch wenn beide Summanden gleich sind; gekürzte Eingaben mit richtigem Wert zählen über die Wertprüfung als richtig
    const onePath = "Das ist nur ein Pfad. Addiere die Wahrscheinlichkeiten aller Pfade zum Ereignis.";
    const MUL = "Die Pfadwahrscheinlichkeiten werden addiert, nicht multipliziert: erst jeden Pfad mit der Pfadregel berechnen, dann die Pfade addieren.";
    const sumRaw: Fr = [parts[0][0] + parts[1][0], D1];
    const mul = fmul(parts[0], parts[1]);
    const sumMiss = wfs(...parts.map((f) => wf(f, onePath)), wf([parts[0][0] + parts[1][0], parts[0][1] + parts[1][1]], "Bei gleichen Nennern addiert man nur die Zähler – der Nenner bleibt."), ...(!feq(mul, sumRaw) && !feq(mul, res) ? [wfLoose(mul, MUL)] : []));
    const rs = (f: Fr) => `${f[0]}/${f[1]}`;
    return {
      context: e.ctx, intro: e.intro,
      steps: [{ ...step(`Tippe die Pfade zum Ereignis „${ev}“ an und berechne die Wahrscheinlichkeit. Addiere von oben nach unten.`, [
        treeC(e.nodes, { end: (p) => [{ frac: { num: raw(p)[0], den: raw(p)[1] } }] }, { endHead: "P(Pfad)", pick: ans, pickMistakes: all.map((p, i) => ({ option: i, message: same ? `Auf diesem Pfad kommen zwei verschiedene Ergebnisse vor.` : `Auf diesem Pfad kommt zweimal ${p[0].label} vor.` })).filter((x) => !ans.includes(x.option)) }),
        mline([`P(${tx("E")}) = `, { fg: parts[0], raw: true, ...wf(parts[1], "Addiere von oben nach unten: zuerst der obere Pfad.") }, " + ", { fg: parts[1], raw: true, ...wf(parts[0], "Addiere von oben nach unten: zuerst der obere Pfad.") }, " = ", { fg: sumRaw, raw: true, ...sumMiss }]),
      ], `Zum Ereignis „${ev}“: Prüfe jeden der ${all.length} Pfade von oben nach unten. Welche passen?`,
      `${ans.map((i) => pathName(all[i])).join(" und ")}: ${rs(parts[0])} + ${rs(parts[1])} = ${rs(sumRaw)}${ft(res) !== rs(sumRaw) ? ` = ${ft(res)}` : ""}`, [
        wl("Passende Pfade finden", `Gesucht ist „${ev}“. Prüfe jeden Pfad von oben nach unten: Passt er zum Ereignis?`, all.map((p, i) => `${pathName(p)}: ${ans.includes(i) ? "passt" : "passt nicht"}`), [treeC(e.nodes, { end: (p) => [{ frac: { num: raw(p)[0], den: raw(p)[1] } }] }, { endHead: "P(Pfad)" })]),
        wl("Pfadwahrscheinlichkeiten", `Jeder passende Pfad wird mit der Pfadregel berechnet: Äste multiplizieren. Am Pfadende steht der Wert, hier auf den gemeinsamen Nenner ${D1} gebracht.`, ans.map((i, j) => `${ft(all[i][0].p)} · ${ft(all[i][1].p)} = ${rs(parts[j])}`)),
        wl("Pfade addieren", "Das Ereignis tritt ein, wenn der eine oder der andere passende Pfad eintritt. Die Wahrscheinlichkeiten dieser Pfade werden addiert. Bei gleichem Nenner addierst du nur die Zähler.", [`${rs(parts[0])} + ${rs(parts[1])} = ${rs(sumRaw)}${ft(res) !== rs(sumRaw) ? ` = ${ft(res)}` : ""}`]),
        wl("Ergebnis", `Die Wahrscheinlichkeit für „${ev}“ ist ${ft(res)}.`)]), hintRetry: `Beginne oben mit dem Pfad „${pathName(all[0], ", ")}“. Prüfe an ihm, ob „${ev}“ zutrifft.` }],
    };
  }
  if (level === 2) {
    const b = binExperiment(rng, name);
    const k = rng() < 0.6 ? 2 : 1;
    const flip = rng() < 0.5;
    const nodes = stageTree(3, () => { const o: TNode[] = [{ label: b.o[0], p: b.p }, { label: b.o[1], p: fcomp(b.p) }]; return flip ? o.reverse() : o; });
    const all = paths(nodes);
    const ans = all.map((p, i) => (p.filter((n) => n.label === b.o[0]).length === k ? i : -1)).filter((i) => i >= 0);
    const one = pathP(all[ans[0]]);
    const res = fmul(one, [3, 1]);
    const evText = `genau ${k === 2 ? "zweimal" : "einmal"} ${b.w}`;
    const content: Content[] = [treeC(nodes, { style: b.style }, { pick: ans })];
    // „nur zwei Äste multipliziert“: alle Produkte aus zwei der drei Äste des Pfades
    const ps3 = all[ans[0]].map((n) => n.p);
    const twos = [fmul(ps3[0], ps3[1]), fmul(ps3[0], ps3[2]), fmul(ps3[1], ps3[2])].filter((f, i, arr) => arr.findIndex((g) => feq(g, f)) === i && !feq(f, one));
    const TWO = "Ein Pfad hat drei Äste – multipliziere alle drei.";
    const MUL2 = "Die Pfadwahrscheinlichkeiten werden addiert, nicht multipliziert: erst einen Pfad mit der Pfadregel berechnen, dann die Pfade addieren.";
    const mul = fmul(one, one);
    const mulOk = !feq(mul, one) && !feq(mul, res);
    if (b.style === "frac") {
      content.push(mline([`P(${tx("ein Pfad")}) = `, { fg: one, ...wfs(...twos.map((f) => wf(f, TWO))) }]));
      content.push(mline([`P(${tx(evText)}) = `, { fg: res, ...wfs(wf(one, `Es gibt ${ans.length} solche Pfade – addiere ihre Wahrscheinlichkeiten.`), ...(mulOk ? [wfLoose(mul, MUL2)] : [])) }]));
    } else {
      content.push(mline([`P(${tx("ein Pfad")}) = `, dgap(fval(one), { mistakes: twos.map((f) => mistake(Math.round(fval(f) * 1e4) / 1e4, TWO)) })]));
      content.push(mline([`P(${tx(evText)}) = `, dgap(fval(res), { mistakes: [mistake(Math.round(fval(one) * 1e6) / 1e6, `Es gibt ${ans.length} solche Pfade – addiere ihre Wahrscheinlichkeiten.`), ...(mulOk ? [mistake(Math.round(fval(mul) * 1e6) / 1e6, MUL2)] : [])] })]));
    }
    const show = (f: Fr) => (b.style === "dec" ? dt(f) : ft(f));
    return {
      context: b.ctx, intro: b.intro,
      steps: [{ ...step(`Tippe die Pfade zu „${evText}“ an. Berechne die Wahrscheinlichkeit eines Pfades und des Ereignisses.`, content,
        `Auf jedem passenden Pfad steht ${b.w} an einer anderen der 3 Stellen. Welche Pfade sind das?`,
        `${ans.length} Pfade mit je ${all[ans[0]].map((n) => show(n.p)).join(" · ")} = ${show(one)}; zusammen ${ans.length} · ${show(one)} = ${show(res)}`, [
          wl("Passende Pfade", `Gesucht ist „${evText}“ bei drei Durchgängen. Auf jedem passenden Pfad kommt ${b.w} genau ${k === 2 ? "zweimal" : "einmal"} vor – nur an verschiedenen Stellen. Das sind ${ans.length} Pfade.`, ans.map((i) => pathName(all[i], ", ")), [treeC(nodes, { style: b.style })]),
          wl("Ein Pfad", `Entlang eines Pfades wird multipliziert. Alle ${ans.length} Pfade haben dieselben Faktoren, nur in anderer Reihenfolge – deshalb haben sie dieselbe Wahrscheinlichkeit.`, [`${all[ans[0]].map((n) => show(n.p)).join(" · ")} = ${show(one)}`]),
          wl("Pfade addieren", "Das Ereignis tritt ein, wenn einer dieser Pfade eintritt. Die Pfadwahrscheinlichkeiten werden addiert – bei lauter gleichen Summanden ist das Malnehmen.", [`${Array(ans.length).fill(show(one)).join(" + ")} = ${ans.length} · ${show(one)} = ${show(res)}`]),
          wl("Ergebnis", `P(${evText}) = ${show(res)}.`)]), hintRetry: `Der oberste Pfad ist „${pathName(all[0], ", ")}“. Passt er zu „${evText}“?` }],
    };
  }
  // Stufe 3: mindestens einmal, Kontrolle über die Gesamtsumme
  const three = rng() < 0.55;
  let nodes: TNode[], intro: Content[], ctx: string, target: string, W: string;
  if (three) {
    const b = draw(() => binExperiment(rng, name), (x) => x.style === "frac" && x.p[1] <= 5);
    const flip = rng() < 0.5;
    nodes = stageTree(3, () => { const o: TNode[] = [{ label: b.o[0], p: b.p }, { label: b.o[1], p: fcomp(b.p) }]; return flip ? o.reverse() : o; });
    intro = b.intro; ctx = b.ctx; target = b.o[0]; W = b.w;
  } else {
    const cols = sample(rng, WCOL, 3);
    const n = pick(rng, [4, 5, 6]);
    const counts = draw(() => { const a = randInt(rng, 1, n - 2), b = randInt(rng, 1, n - 1 - a); return [a, b, n - a - b]; }, (x) => x[2] >= 1);
    const L = cols.map((x) => COLOR_NOUN[x]);
    nodes = stageTree(2, () => L.map((label, i) => ({ label, p: fr(counts[i], n) })));
    const ti = randInt(rng, 0, 2);
    intro = [P(`${name} dreht das Glücksrad zweimal.`), wheelOf(rng, counts, cols)]; ctx = "glücksrad"; target = L[ti]; W = L[ti];
  }
  const all = paths(nodes);
  const lcm = (a: number, b: number): number => (a * b) / gcdN(a, b);
  const D = all.map((p) => pathP(p)[1]).reduce(lcm, 1);
  const rawOf = (p: TNode[]): Fr => [Math.round(fval(pathP(p)) * D), D];
  const ans = all.map((p, i) => (p.some((n) => n.label === target) ? i : -1)).filter((i) => i >= 0);
  const nevers = all.filter((p) => !p.some((n) => n.label === target));
  const pNever = fadd(...nevers.map(pathP));
  const res = fcomp(pNever);
  const exactOnce = fadd(...all.filter((p) => p.filter((n) => n.label === target).length === 1).map(pathP));
  const wrongMul = fcomp(fmul(...nevers.map((p) => pathP(p))));
  const MUL3 = "Die Pfade des Gegenereignisses werden addiert, nicht multipliziert.";
  return {
    context: ctx, intro,
    steps: [{ ...step(`Tippe alle Pfade zu „mindestens einmal ${W}“ an. Berechne die Wahrscheinlichkeit und kontrolliere mit dem Gegenereignis.`, [
      treeC(nodes, { end: (p) => [{ frac: { num: rawOf(p)[0], den: D } }] }, { endHead: "P(Pfad)", pick: ans, pickMistakes: nevers.map((p) => ({ option: all.indexOf(p), message: `Auf diesem Pfad kommt ${W} gar nicht vor.` })) }),
      mline([`P(${tx(`mindestens einmal ${W}`)}) = `, { fg: res, ...wfs(wf(exactOnce, "„Mindestens einmal“ heißt: einmal oder öfter."), ...(nevers.length >= 2 && !feq(wrongMul, res) && !feq(wrongMul, exactOnce) ? [wfLoose(wrongMul, MUL3)] : [])) }]),
      mline([`P(${tx(`kein Mal ${W}`)}) = `, { fg: pNever }]),
    ], `Welche Pfade hast du zum Ereignis „mindestens einmal ${W}“ angetippt? Welche Wahrscheinlichkeit steht an ihren Enden?`,
    `${ans.length} Pfade: ${ans.map((i) => rawOf(all[i])[0]).join(" + ")} = ${ans.reduce((a, i) => a + rawOf(all[i])[0], 0)}, also ${ans.reduce((a, i) => a + rawOf(all[i])[0], 0)}/${D}${ft(res) !== `${ans.reduce((a, i) => a + rawOf(all[i])[0], 0)}/${D}` ? ` = ${ft(res)}` : ""}. Kontrolle: ${ft(res)} + ${ft(pNever)} = 1`, [
      wl("Passende Pfade", `Gesucht ist „mindestens einmal ${W}“. Das gilt für jeden Pfad, auf dem ${W} wenigstens einmal vorkommt – ${nevers.length === 1 ? "nur ein Pfad scheidet aus" : `${nevers.length} Pfade scheiden aus`}.`, all.map((p, i) => `${pathName(p, ", ")}: ${ans.includes(i) ? "passt" : "passt nicht"}`), [treeC(nodes, { end: (p) => [{ frac: { num: rawOf(p)[0], den: D } }] }, { endHead: "P(Pfad)" })]),
      wl("Pfadwahrscheinlichkeiten", `Am Pfadende steht die Wahrscheinlichkeit des Pfades (Äste multipliziert), auf den gemeinsamen Nenner ${D} gebracht.`, ans.map((i) => `${pathName(all[i], ", ")}: ${all[i].map((x) => ft(x.p)).join(" · ")} = ${fq(rawOf(all[i])[0], D)}`)),
      wl("Pfade addieren", "Das Ereignis tritt ein, wenn einer der passenden Pfade eintritt: Die Pfadwahrscheinlichkeiten werden addiert (gleicher Nenner: nur die Zähler).", [`${ans.map((i) => rawOf(all[i])[0]).join(" + ")} = ${ans.reduce((a, i) => a + rawOf(all[i])[0], 0)}`, `${fq(ans.reduce((a, i) => a + rawOf(all[i])[0], 0), D)}`]),
      wl("Kontrolle mit dem Gegenereignis", `Das Gegenereignis „kein Mal ${W}“ besteht aus ${nevers.length === 1 ? "dem übrigen Pfad" : "den übrigen Pfaden"}. Zusammen mit dem Ereignis muss 1 herauskommen.`, [`P(kein Mal ${W}) = ${ft(pNever)}`, `${ft(res)} + ${ft(pNever)} = 1`]),
      wl("Ergebnis", `P(mindestens einmal ${W}) = ${ft(res)}.`)]), hintRetry: `Der oberste Pfad ist „${pathName(all[0], ", ")}“. Kommt ${W} darin vor?` }],
  };
});

// --- mstufig-zuruecklegen ---------------------------------------------------

interface ZLCtx { ctx: string; modes: ("mit" | "ohne")[]; o: (c1: typeof COLORS[number], c2: typeof COLORS[number]) => [string, string]; intro: (r: number, b: number, name: string, mit: boolean, c1: typeof COLORS[number], c2: typeof COLORS[number]) => string; thing: string }
const ZLCTX: ZLCtx[] = [
  { ctx: "kugeln", modes: ["mit", "ohne"], thing: "Kugeln", o: (a, b) => [a.w, b.w], intro: (r, b, n, mit, c1, c2) => `In einem Beutel liegen ${r} ${c1.pl} und ${b} ${c2.pl} Kugeln. ${n} zieht zwei Kugeln nacheinander ${mit ? "und legt die erste vor dem zweiten Zug zurück" : "ohne Zurücklegen"}.` },
  { ctx: "karten", modes: ["mit", "ohne"], thing: "Karten", o: () => ["Stern", "Mond"], intro: (r, b, n, mit) => `Auf ${r} Karten ist ein Stern, auf ${b} Karten ein Mond. ${n} zieht verdeckt eine Karte, ${mit ? "steckt sie zurück, mischt" : "legt sie zur Seite"} und zieht noch eine.` },
  { ctx: "gummibärchen", modes: ["ohne"], thing: "Gummibärchen", o: () => ["rot", "grün"], intro: (r, b, n) => `In einer Tüte sind noch ${r} rote und ${b} grüne Gummibärchen. ${n} nimmt blind eins, isst es und nimmt dann noch eins.` },
  { ctx: "socken", modes: ["ohne"], thing: "Socken", o: () => ["schwarz", "weiß"], intro: (r, b, n) => `In der Schublade liegen ${r} schwarze und ${b} weiße einzelne Socken. ${n} zieht im Dunkeln nacheinander zwei heraus.` },
  { ctx: "murmeln", modes: ["mit"], thing: "Murmeln", o: (a, b) => [a.w, b.w], intro: (r, b, n, _, c1, c2) => `In einem Säckchen sind ${r} ${c1.pl} und ${b} ${c2.pl} Murmeln. ${n} zieht eine, notiert die Farbe, legt sie zurück und zieht wieder.` },
  { ctx: "stifte", modes: ["ohne"], thing: "Stifte", o: () => ["Bleistift", "Filzstift"], intro: (r, b, n) => `Im Mäppchen stecken ${r} Bleistifte und ${b} Filzstifte. ${n} nimmt ohne hinzusehen zwei Stifte nacheinander heraus.` },
];
const LOSE: { ctx: string; o: [string, string]; intro: (n: number, w: number) => string }[] = [
  { ctx: "losbude", o: ["Gewinn", "Niete"], intro: (n, w) => `In der Losbude sind noch ${n} Lose, davon ${w} Gewinne.` },
  { ctx: "tombola", o: ["Preis", "leer"], intro: (n, w) => `Bei der Tombola liegen noch ${n} Umschläge, in ${w} davon steckt ein Preis.` },
  { ctx: "joker", o: ["Joker", "andere Karte"], intro: (n, w) => `Ein Kartenstapel hat ${n} Karten, ${w} davon sind Joker. Gezogen wird verdeckt.` },
  { ctx: "murmeln", o: ["golden", "nicht golden"], intro: (n, w) => `In einem Säckchen sind ${n} Murmeln, ${w} davon golden.` },
];

const zuruecklegen = block("mstufig-zuruecklegen", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level <= 2) {
    const mit = level === 1;
    const c = pick(rng, ZLCTX.filter((x) => x.modes.includes(mit ? "mit" : "ohne")));
    const [c1, c2] = sample(rng, COLORS.slice(0, 4), 2);
    const r = randInt(rng, 2, 6), b = randInt(rng, 2, 6), n = r + b;
    const o = c.o(c1, c2);
    const cnt = [r, b];
    const nodes: TNode[] = o.map((label, i) => ({ label, p: fr(cnt[i], n), children: o.map((l2, j) => ({ label: l2, p: mit ? fr(cnt[j], n) : fr(cnt[j] - (i === j ? 1 : 0), n - 1) })) }));
    const gapMiss = (i: number, j: number) => {
      if (mit) return wfs(wf([cnt[j] - (i === j ? 1 : 0), n - 1], `Es wird zurückgelegt: Beim zweiten Zug sind wieder alle ${n} ${c.thing} da.`), wf([cnt[j], n - 1], `Es wird zurückgelegt: Beim zweiten Zug sind wieder alle ${n} ${c.thing} da.`));
      return wfs(wf([cnt[j], n], `Nach dem ersten Zug ${c.ctx === "gummibärchen" ? "ist eins weniger in der Tüte" : `sind nur noch ${n - 1} ${c.thing} da`}.`), wf([cnt[j], n - 1], i === j ? `Von „${o[j]}“ ist schon eins weg.` : `Von „${o[j]}“ ist noch keins weg – nur der Nenner ändert sich.`), wf([cnt[j] - 1, n], `Auch unten ändert sich etwas: Insgesamt sind nur noch ${n - 1} da.`));
    };
    return {
      context: c.ctx, intro: [P(c.intro(r, b, name, mit, c1, c2))],
      steps: [step("Trage die Wahrscheinlichkeiten der 2. Stufe ein.", [
        treeC(nodes, { p: (path) => { const node = path[path.length - 1]; if (path.length === 1) return pin(node.p); const i = nodes.indexOf(path[0]), j = path[0].children!.indexOf(node); return [fgap(node.p, { ...gapMiss(i, j), natural: mit ? n : n - 1 })]; } }),
      ], mit ? `Nach dem Zurücklegen ist alles wie am Anfang. Wie viele „${o[0]}“ und wie viele „${o[1]}“ liegen beim zweiten Zug im Beutel?` : `Vor dem ersten Zug liegen ${r} × „${o[0]}“ und ${b} × „${o[1]}“ im Beutel. Wie viele sind danach noch übrig?`,
      mit ? `Mit Zurücklegen bleibt alles gleich: ${o[0]} $${texF([r, n])}$, ${o[1]} $${texF([b, n])}$.`
        : `Nach „${o[0]}“: ${o[0]} ${frChain2(r - 1, n - 1)}, ${o[1]} ${frChain2(b, n - 1)}. Nach „${o[1]}“: ${o[0]} ${frChain2(r, n - 1)}, ${o[1]} ${frChain2(b - 1, n - 1)}.`, [
        wl("Anfangslage", `Am Anfang sind ${n} ${c.thing} da: ${r} × „${o[0]}“ und ${b} × „${o[1]}“. Daraus ergeben sich die Äste der 1. Stufe.`, [`${o[0]}: ${fq(r, n)}`, `${o[1]}: ${fq(b, n)}`]),
        ...(mit ? [
          wl("Zurücklegen", `Nach dem ersten Zug wird das Gezogene zurückgelegt und gemischt. Beim zweiten Zug ist wieder alles wie am Anfang: ${n} ${c.thing}, ${r} × „${o[0]}“, ${b} × „${o[1]}“. Das gilt nach jedem Ergebnis der 1. Stufe.`, [`${o[0]}: ${fq(r, n)}`, `${o[1]}: ${fq(b, n)}`]),
        ] : [
          wl(`Nach „${o[0]}“`, `Eins von „${o[0]}“ ist weg (nicht zurückgelegt). Es sind nur noch ${n - 1} ${c.thing} da, davon ${r - 1} × „${o[0]}“ und ${b} × „${o[1]}“.`, [`${o[0]}: ${fq(r - 1, n - 1)}`, `${o[1]}: ${fq(b, n - 1)}`]),
          wl(`Nach „${o[1]}“`, `Jetzt ist eins von „${o[1]}“ weg. Es sind nur noch ${n - 1} ${c.thing} da, davon ${r} × „${o[0]}“ und ${b - 1} × „${o[1]}“.`, [`${o[0]}: ${fq(r, n - 1)}`, `${o[1]}: ${fq(b - 1, n - 1)}`]),
        ]),
        wl("Kontrolle", "An jeder Verzweigung ergeben die Äste zusammen 1.", mit ? [`${ft([r, n])} + ${ft([b, n])} = 1`] : [`${ft([r - 1, n - 1])} + ${ft([b, n - 1])} = 1`, `${ft([r, n - 1])} + ${ft([b - 1, n - 1])} = 1`], [treeC(nodes)])])],
    };
  }
  const c = pick(rng, LOSE);
  const n = pick(rng, [6, 8, 10, 12, 15, 20]);
  const w = randInt(rng, 2, Math.min(5, n - 2));
  const ev = pick(rng, ["gg", "nn", "gn", "ng"] as const);
  const cnt = { g: w, n: n - w };
  const [a, b] = [ev[0] as "g" | "n", ev[1] as "g" | "n"];
  const mit = fmul(fr(cnt[a], n), fr(cnt[b], n));
  const ohne = fmul(fr(cnt[a], n), fr(cnt[b] - (a === b ? 1 : 0), n - 1));
  const evText = ev === "gg" ? `zweimal ${c.o[0]}` : ev === "nn" ? `zweimal ${c.o[1]}` : ev === "gn" ? `erst ${c.o[0]}, dann ${c.o[1]}` : `erst ${c.o[1]}, dann ${c.o[0]}`;
  const cmp = feq(mit, ohne) ? 2 : fval(ohne) > fval(mit) ? 0 : 1;
  const L = (x: "g" | "n") => (x === "g" ? c.o[0] : c.o[1]);
  return {
    context: c.ctx, intro: [P(c.intro(n, w) + ` Es wird zweimal gezogen. Vergleiche: mit Zurücklegen und ohne Zurücklegen.`)],
    steps: [step(`Berechne P(${evText}) für beide Fälle und vergleiche.`, [
      mline([`${tx("mit Zurücklegen: ")}P = `, { fg: mit, ...wf(ohne, "Das ist der Fall ohne Zurücklegen.") }]),
      mline([`${tx("ohne Zurücklegen: ")}P = `, { fg: ohne, ...wf(mit, "Ohne Zurücklegen ändert sich der zweite Ast: Beim zweiten Zug ist eins weniger da.") }]),
      P("Ohne Zurücklegen ist die Wahrscheinlichkeit ", sel(["größer", "kleiner", "gleich groß"], cmp), "."),
    ], `Vergleiche beide Fälle: ${n} Stück, davon ${w} „${c.o[0]}“. Was ändert sich beim zweiten Zug ohne Zurücklegen?`,
    `mit: $${fracTex(cnt[a], n)} \\cdot ${fracTex(cnt[b], n)} = ${texF(mit)}$; ohne: $${fracTex(cnt[a], n)} \\cdot ${fracTex(cnt[b] - (a === b ? 1 : 0), n - 1)} = ${texF(ohne)}$. ${cmp === 0 ? `Ohne Zurücklegen fehlt beim zweiten Zug ein Stück der Sorte „${L(a)}“ – der Anteil von „${L(b)}“ ist dann größer.` : `Ohne Zurücklegen fehlt beim zweiten Zug schon ein Stück der Sorte „${L(b)}“.`}`, [
      wl("Anteile", `Es sind ${n} Stück, ${w} davon „${c.o[0]}“ und ${n - w} „${c.o[1]}“. Gesucht ist ${evText}.`, [`${c.o[0]}: ${fq(w, n)}`, `${c.o[1]}: ${fq(n - w, n)}`]),
      wl("Mit Zurücklegen", "Es wird zurückgelegt, also ist der zweite Zug genauso wie der erste. Pfadregel: beide Äste multiplizieren.", [`${cnt[a]}/${n} · ${cnt[b]}/${n} = ${ft(mit)}`]),
      wl("Ohne Zurücklegen", `Beim zweiten Zug ist eins weniger da: nur noch ${n - 1} Stück${a === b ? `, und von „${L(a)}“ ist schon eins weg` : ""}. Pfadregel mit den neuen Anteilen:`, [`${cnt[a]}/${n} · ${cnt[b] - (a === b ? 1 : 0)}/${n - 1} = ${ft(ohne)}`]),
      wl("Vergleichen", `${cmp === 2 ? "Beide Wahrscheinlichkeiten sind gleich groß." : cmp === 0 ? `Ohne Zurücklegen fehlt beim zweiten Zug ein Stück der Sorte „${L(a)}“ – der Anteil von „${L(b)}“ ist dann größer.` : `Ohne Zurücklegen fehlt beim zweiten Zug schon ein Stück der Sorte „${L(b)}“.`} Vergleiche ${ft(ohne)} mit ${ft(mit)}.`, [`ohne ${cmp === 0 ? ">" : cmp === 1 ? "<" : "="} mit`])])],
  };
});

// --- mstufig-haeufigkeitsbaum -----------------------------------------------

interface Dev { phrase: string; o: [string, string]; p: Fr; show?: Content }
function device(rng: Rng, allowed: Fr[]): Dev {
  const opts: (() => Dev)[] = [
    () => ({ phrase: "eine Münze werfen", o: ["Kopf", "Zahl"], p: [1, 2] }),
    () => pick(rng, [
      { phrase: "würfeln (6 oder keine 6)", o: ["6", "keine 6"], p: [1, 6] },
      { phrase: "würfeln (gerade oder ungerade)", o: ["gerade", "ungerade"], p: [1, 2] },
      { phrase: "würfeln (Ergebnis „1 oder 2“ bzw. „3 bis 6“)", o: ["1 oder 2", "3 bis 6"], p: [1, 3] },
    ] as Dev[]),
    () => { const n = pick(rng, [4, 5, 10, 3, 6]); const a = randInt(rng, 1, n - 1); const cols = sample(rng, WCOL, 2); return { phrase: `ein Glücksrad drehen (${a === 1 ? "1 Feld" : `${a} Felder`} ${COLOR_NOUN[cols[0]]}, ${n - a === 1 ? "1 Feld" : `${n - a} Felder`} ${COLOR_NOUN[cols[1]]}, alle gleich groß)`, o: [COLOR_NOUN[cols[0]], COLOR_NOUN[cols[1]]], p: fr(a, n) }; },
    () => { const [c1, c2] = sample(rng, COLORS.slice(0, 4), 2); const n = pick(rng, [4, 5, 10, 3, 6]); const r = randInt(rng, 1, n - 1); return { phrase: `eine Kugel aus einem Beutel mit ${balls([[r, c1], [n - r, c2]]).replace(/eine (\S+)e Kugel/g, "einer $1en Kugel").replace(/(\d+) (\S+)e Kugeln/g, "$1 $2en Kugeln")} ziehen (mit Zurücklegen)`, o: [c1.w, c2.w], p: fr(r, n) }; },
  ];
  return draw(() => pick(rng, opts)(), (d) => allowed.some((a) => feq(a, d.p) || feq(a, fcomp(d.p))));
}

const haeufigkeitsbaum = block("mstufig-haeufigkeitsbaum", (level, rng) => {
  const N = level === 1 ? 100 : level === 2 ? 600 : pick(rng, [200, 300, 400, 600, 1000, 1200]);
  const allowed: Fr[] = level === 1 ? [[1, 2], [1, 4], [1, 5], [2, 5], [1, 10], [3, 10]] : level === 2 ? [[1, 2], [1, 3], [1, 6]] : [[1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [1, 6], [1, 10], [3, 10]];
  const { d1, d2 } = draw(() => ({ d1: device(rng, allowed), d2: device(rng, allowed) }), ({ d1, d2 }) => {
    const ok = (f: Fr) => Math.abs(N * fval(f) - Math.round(N * fval(f))) < 1e-9;
    return [d1.p, fcomp(d1.p)].every((a) => [d2.p, fcomp(d2.p)].every((b) => ok(fmul(a, b)))) && d1.p[1] * d2.p[1] > 4 && d1.phrase !== d2.phrase;
  });
  const nodes: TNode[] = d1.o.map((label, i) => ({ label, p: i ? fcomp(d1.p) : d1.p, children: d2.o.map((l2, j) => ({ label: l2, p: j ? fcomp(d2.p) : d2.p })) }));
  const cnt = (path: TNode[]) => Math.round(N * fval(pathP(path)));
  const intro = [P(`Ein Versuch: zuerst ${d1.phrase}, dann ${d2.phrase}. Der Versuch wird ${N}-mal durchgeführt.`)];
  const all = paths(nodes);
  if (level <= 2) {
    const target = pick(rng, all);
    const tree = treeC(nodes, {
      label: (path) => [`${path[path.length - 1].label}: `, num(cnt(path), { width: 4, mistakes: path.length === 2 ? [mistake(Math.round(N * fval(path[1].p)), `Die ${cnt(path.slice(0, 1))} Versuche mit „${path[0].label}“ werden weiter aufgeteilt – nicht alle ${N}.`)] : [mistake(N - cnt(path), "Das ist die Anzahl für den anderen Ast.")] })],
    }, { root: String(N) });
    return {
      context: `${d1.o[0]}-${d2.o[0]}`, intro,
      steps: [step("Trage die erwarteten Anzahlen ein.", [tree], `Der Versuch wird ${N}-mal durchgeführt. Wie viele Versuche gehören zum Ast „${d1.o[0]}“?`,
        `Stufe 1: $${fmt(N)} \\cdot ${texF(nodes[0].p)} = ${cnt([nodes[0]])}$ und $${fmt(N)} \\cdot ${texF(nodes[1].p)} = ${cnt([nodes[1]])}$; Stufe 2: jeweils diese Anzahl mal den Anteil am Ast.`, [
        wl("Start", `Der Versuch wird ${N}-mal durchgeführt. Die ${N} Versuche verteilen sich auf die Äste. Dazu rechnest du immer: Anzahl davor mal Anteil am Ast.`),
        wl("1. Stufe", `Für jeden Ast der 1. Stufe: ${N} mal der Anteil am Ast.`, nodes.map((nd) => `${nd.label}: ${fmt(N)} · ${ft(nd.p)} = ${cnt([nd])}`), [treeC(nodes, { label: (path) => (path.length === 1 ? [`${path[0].label}: ${cnt(path)}`] : [path[path.length - 1].label]), p: () => null }, { root: String(N) })]),
        wl("2. Stufe", "Die Versuche eines Astes werden weiter aufgeteilt, und zwar nur diese Versuche – nicht alle. Also: Anzahl am Ast mal Anteil am nächsten Ast.", all.map((p) => `${pathName(p)}: ${cnt(p.slice(0, 1))} · ${ft(p[1].p)} = ${cnt(p)}`)),
        wl("Kontrolle", "Die Anzahlen an den Enden ergeben zusammen wieder alle Versuche.", [`${all.map(cnt).join(" + ")} = ${N}`], [treeC(nodes, { label: (path) => [`${path[path.length - 1].label}: ${cnt(path)}`], p: () => null }, { root: String(N) })])]),
      step(`Gib den Anteil von „${pathName(target)}“ an allen Versuchen an.`, [
        treeC(nodes, { label: (path) => [`${path[path.length - 1].label}: ${cnt(path)}`] }, { root: String(N) }),
        mline([`${tx(`Anteil „${pathName(target)}“: `)}`, { fg: [cnt(target), N], ...wf(target[1].p, "Das ist nur der Anteil am zweiten Ast. Gesucht ist der Anteil an allen Versuchen.") }]),
      ], `Am Endknoten „${target.map((x) => x.label).join(", ")}“ steht die Anzahl. Teile sie durch die ${N} Versuche.`,
      `$${fmt(N)} \\cdot ${texF(target[0].p)} = ${cnt(target.slice(0, 1))}$; $${cnt(target.slice(0, 1))} \\cdot ${texF(target[1].p)} = ${cnt(target)}$. Anteil $\\frac{${cnt(target)}}{${N}} = ${texF(fr(cnt(target), N))} = ${texF(target[0].p)} \\cdot ${texF(target[1].p)}$ – genau die Pfadregel.`, [
        wl("Anzahl am Endknoten", `Am Ende des Pfades „${pathName(target)}“ stehen ${cnt(target)} der ${N} Versuche.`, [`${fmt(N)} · ${ft(target[0].p)} = ${cnt(target.slice(0, 1))}`, `${cnt(target.slice(0, 1))} · ${ft(target[1].p)} = ${cnt(target)}`]),
        wl("Anteil bilden", `Der Anteil an allen Versuchen ist die Anzahl am Endknoten geteilt durch alle ${N} Versuche.`, [`${fq(cnt(target), N)}`]),
        wl("Vergleich mit der Pfadregel", "Derselbe Anteil ergibt sich, wenn du die Anteile an den Ästen multiplizierst. Darum gilt die Pfadregel.", [`${ft(target[0].p)} · ${ft(target[1].p)} = ${ft(pathP(target))}`]),
        wl("Ergebnis", `Der Anteil von „${pathName(target)}“ ist ${ft(fr(cnt(target), N))}.`)])],
    };
  }
  // je ein Endknoten aus beiden Hauptästen (sonst wäre das Ereignis nur ein ganzer Ast)
  const ans = [all[randInt(rng, 0, 1)], all[2 + randInt(rng, 0, 1)]];
  const evText = `„${pathName(ans[0])}“ oder „${pathName(ans[1])}“`;
  const total = ans.reduce((a, p) => a + cnt(p), 0);
  const tree = treeC(nodes, {
    label: (path) => (path.length === 1 ? [`${path[0].label}: ${cnt(path)}`] : [`${path[1].label}: `, num(cnt(path), { width: 4, mistakes: [mistake(Math.round(N * fval(path[1].p)), `Die ${cnt(path.slice(0, 1))} Versuche mit „${path[0].label}“ werden weiter aufgeteilt – nicht alle ${N}.`)] })]),
  }, { root: String(N) });
  return {
    context: `${d1.o[0]}-${d2.o[0]}`, intro,
    steps: [{ ...step(`Ergänze die Anzahlen. Wie oft tritt das Ereignis ${evText} erwartungsgemäß ein?`, [
      tree,
      P("Anzahl: ", num(total, { width: 4, mistakes: [mistake(cnt(ans[0]), "Zum Ereignis gehören zwei Endknoten – addiere beide.")] })),
    ], `Von den ${N} Versuchen gehören 2 Endknoten zum Ereignis. Welche sind es?`, `${ans.map(cnt).join(" + ")} = ${total}`, [
      wl("1. Stufe", `Der Versuch wird ${N}-mal durchgeführt. Die Anzahl an jedem Ast der 1. Stufe ist ${N} mal der Anteil am Ast.`, nodes.map((nd) => `${nd.label}: ${fmt(N)} · ${ft(nd.p)} = ${cnt([nd])}`)),
      wl("2. Stufe", "Die Versuche eines Astes werden weiter aufgeteilt – nur diese Versuche, nicht alle: Anzahl am Ast mal Anteil am nächsten Ast.", all.map((p) => `${pathName(p)}: ${cnt(p.slice(0, 1))} · ${ft(p[1].p)} = ${cnt(p)}`), [treeC(nodes, { label: (path) => [`${path[path.length - 1].label}: ${cnt(path)}`], p: () => null }, { root: String(N) })]),
      wl("Endknoten des Ereignisses", `Zum Ereignis ${evText} gehören diese zwei Endknoten. Ihre Anzahlen werden addiert.`, [`${pathName(ans[0])}: ${cnt(ans[0])}`, `${pathName(ans[1])}: ${cnt(ans[1])}`, `${ans.map(cnt).join(" + ")} = ${total}`]),
      wl("Ergebnis", `Das Ereignis tritt erwartungsgemäß ${total}-mal ein.`)]), hintRetry: `Am Ast „${ans[0][0].label}“ stehen ${cnt(ans[0].slice(0, 1))} Versuche, nimm davon den Anteil ${ft(ans[0][1].p)} für „${ans[0][1].label}“. Mache dasselbe beim zweiten Ast und addiere beide Ergebnisse.` },
    { ...step("Gib den erwarteten Anteil an und vergleiche mit den Pfadregeln (Pfade von oben nach unten).", [
      treeC(nodes, { label: (path) => [`${path[path.length - 1].label}: ${cnt(path)}`] }, { root: String(N) }),
      mline([`${tx("erwarteter Anteil: ")}`, { fg: [total, N], ...wf(fadd(ans[0][1].p, ans[1][1].p), "Addiere die Anteile an allen Versuchen, nicht nur die der zweiten Äste.") }]),
      mline([`${tx("Pfadregeln: ")}`, { fg: ans[0][0].p }, " \\cdot ", { fg: ans[0][1].p }, " + ", { fg: ans[1][0].p }, " \\cdot ", { fg: ans[1][1].p }, " = ", { fg: fadd(...ans.map(pathP)) }]),
    ], `Teile die Anzahl des Ereignisses durch die ${N} Versuche. Welches Produkt liefern die 2 Pfade?`,
    `$${ans.map(cnt).join(" + ")} = ${total}$; $\\frac{${total}}{${N}} = ${texF(fr(total, N))}$. Pfadregeln: $${ans.map((p) => `${texF(p[0].p)} \\cdot ${texF(p[1].p)}`).join(" + ")} = ${texF(fadd(...ans.map(pathP)))}$. Der erwartete Anteil entspricht der relativen Häufigkeit bei sehr vielen Versuchen – also der Wahrscheinlichkeit.`, [
      wl("Erwarteter Anteil", `Anteil = Anzahl des Ereignisses geteilt durch alle ${N} Versuche.`, [`${fq(total, N)}`]),
      wl("Pfadregeln", "Jetzt noch einmal mit den Pfadregeln: Entlang jedes Pfades wird multipliziert, die beiden Pfade des Ereignisses werden addiert.", [`${ans.map((p) => `${ft(p[0].p)} · ${ft(p[1].p)}`).join(" + ")} = ${ans.map((p) => ft(pathP(p))).join(" + ")} = ${ft(fadd(...ans.map(pathP)))}`]),
      wl("Vergleich", `Beide Wege liefern ${ft(fr(total, N))}. Der erwartete Anteil entspricht auf lange Sicht der relativen Häufigkeit – also der Wahrscheinlichkeit.`)]), hintRetry: `Der Pfad „${pathName(ans[0], ", ")}“ hat den Anteil ${ft(ans[0][0].p)} · ${ft(ans[0][1].p)}. Was ergibt dieses Produkt, und was ergibt der zweite Pfad?` }],
  };
});

// --- mstufig-prognose -------------------------------------------------------

const PROG1: { ctx: string; text: (n: string) => string; ev: string; p: Fr; asPct?: boolean }[] = [
  { ctx: "münze", text: (n) => `${n} wirft zwei Münzen.`, ev: "zweimal Kopf", p: [1, 4] },
  { ctx: "würfel", text: (n) => `${n} würfelt mit zwei Würfeln.`, ev: "Pasch (zwei gleiche Augenzahlen)", p: [1, 6] },
  { ctx: "freiwurf", text: (n) => `${n} wirft zwei Freiwürfe und trifft jeden mit der Wahrscheinlichkeit 0,7.`, ev: "zwei Treffer", p: [49, 100], asPct: true },
  { ctx: "freiwurf", text: (n) => `${n} wirft zwei Freiwürfe und trifft jeden mit der Wahrscheinlichkeit 0,8.`, ev: "zwei Treffer", p: [64, 100], asPct: true },
  { ctx: "elfmeter", text: (n) => `${n} schießt zwei Elfmeter und trifft jeden mit der Wahrscheinlichkeit 0,9.`, ev: "kein Treffer", p: [1, 100], asPct: true },
  { ctx: "bus", text: () => "Ein Bus ist an jedem Tag mit der Wahrscheinlichkeit 0,8 pünktlich.", ev: "an zwei Tagen hintereinander pünktlich", p: [64, 100], asPct: true },
  { ctx: "glücksrad", text: (n) => `${n} dreht ein Glücksrad mit 5 gleichen Feldern (2 rot) zweimal.`, ev: "zweimal Rot", p: [4, 25] },
  { ctx: "urne", text: (n) => `${n} zieht aus einem Beutel mit 1 roten und 3 blauen Kugeln zweimal mit Zurücklegen.`, ev: "zweimal Blau", p: [9, 16] },
  { ctx: "samen", text: () => "Ein Samen keimt mit der Wahrscheinlichkeit 0,6. Es werden immer zwei Samen in einen Topf gesät.", ev: "beide keimen", p: [36, 100], asPct: true },
  { ctx: "regen", text: () => "Die Regenwahrscheinlichkeit ist an jedem Tag 30 %.", ev: "an zwei Tagen hintereinander Regen", p: [9, 100], asPct: true },
  { ctx: "münze", text: (n) => `${n} wirft drei Münzen.`, ev: "dreimal Zahl", p: [1, 8] },
  { ctx: "tetraeder", text: (n) => `${n} wirft zwei Tetraeder-Würfel (Zahlen 1 bis 4).`, ev: "zweimal die 4", p: [1, 16] },
];

const PROG2: { ctx: string; text: (n: string) => string; ev: string; factors: Fr[]; paths?: number }[] = [
  { ctx: "würfel", text: (n) => `${n} würfelt mit zwei Spielwürfeln.`, ev: "zwei Sechsen", factors: [[1, 6], [1, 6]] },
  { ctx: "würfel", text: (n) => `${n} würfelt mit zwei Spielwürfeln.`, ev: "erst eine 6, dann keine 6", factors: [[1, 6], [5, 6]] },
  { ctx: "würfel", text: (n) => `${n} würfelt zweimal.`, ev: "zweimal eine gerade Zahl", factors: [[1, 2], [1, 2]] },
  { ctx: "münze-würfel", text: (n) => `${n} wirft eine Münze und würfelt dann.`, ev: "Kopf und eine 6", factors: [[1, 2], [1, 6]] },
  { ctx: "münze-würfel", text: (n) => `${n} wirft eine Münze und würfelt dann.`, ev: "Zahl und eine Zahl unter 3", factors: [[1, 2], [1, 3]] },
  { ctx: "glücksrad", text: (n) => `${n} dreht ein Glücksrad mit drei gleich großen Feldern (rot, blau, gelb) zweimal.`, ev: "zweimal Rot", factors: [[1, 3], [1, 3]] },
  { ctx: "glücksrad", text: (n) => `${n} dreht ein Glücksrad mit drei gleich großen Feldern (rot, blau, gelb) zweimal.`, ev: "erst Rot, dann nicht Rot", factors: [[1, 3], [2, 3]] },
  { ctx: "tetraeder", text: (n) => `${n} wirft einen Tetraeder-Würfel (1 bis 4) und danach eine Münze.`, ev: "eine 1 und Kopf", factors: [[1, 4], [1, 2]] },
  { ctx: "rad-10", text: (n) => `${n} dreht zweimal ein Glücksrad mit 10 gleichen Feldern, 3 davon sind grün.`, ev: "zweimal Grün", factors: [[3, 10], [3, 10]] },
  { ctx: "urne", text: (n) => `${n} zieht aus einem Beutel mit 2 roten und 4 weißen Kugeln zweimal mit Zurücklegen.`, ev: "zweimal Rot", factors: [[1, 3], [1, 3]] },
  { ctx: "würfel", text: (n) => `${n} würfelt zweimal.`, ev: "erst eine 1, dann eine 2", factors: [[1, 6], [1, 6]] },
  { ctx: "würfel-münze", text: (n) => `${n} würfelt und wirft danach eine Münze.`, ev: "eine Zahl über 4, dann Münze: Zahl", factors: [[1, 3], [1, 2]] },
];

/** zweistufiger Versuch aus zwei zufälligen Geräten (Münze, Würfel-Ereignis, Glücksrad, Tetraeder) */
function prog2Random(rng: Rng): { ctx: string; text: (n: string) => string; ev: string; factors: Fr[] } {
  type D = { what: string; ev: string; p: Fr; key: string };
  const dev = (): D => {
    const k = pick(rng, ["münze", "würfel", "rad", "tetraeder"] as const);
    if (k === "münze") { const s = pick(rng, ["Kopf", "Zahl"]); return { key: k, what: "eine Münze werfen", ev: `Münze: ${s}`, p: [1, 2] }; }
    if (k === "würfel") {
      const e = pick(rng, [["eine 6", [1, 6]], ["eine gerade Zahl", [1, 2]], ["eine Zahl unter 3", [1, 3]], ["eine Zahl über 2", [2, 3]], ["keine 6", [5, 6]], ["eine 1", [1, 6]]] as [string, Fr][]);
      return { key: k, what: "würfeln", ev: e[0], p: e[1] };
    }
    if (k === "tetraeder") { const e = pick(rng, [["eine 4", [1, 4]], ["eine gerade Zahl", [1, 2]], ["keine 1", [3, 4]]] as [string, Fr][]); return { key: k, what: "einen Tetraeder-Würfel (1 bis 4) werfen", ev: e[0], p: e[1] }; }
    const nF = pick(rng, [3, 4, 5, 6, 8, 10]); const a = randInt(rng, 1, nF - 1); const col = pick(rng, ["Rot", "Blau", "Grün", "Gelb"]);
    return { key: k, what: `ein Glücksrad mit ${nF} gleich großen Feldern drehen (${a === 1 ? "eins" : a} davon ${col.toLowerCase()})`, ev: col, p: fr(a, nF) };
  };
  const [d1, d2] = draw(() => [dev(), dev()], ([x, y]) => x.what !== y.what || x.ev !== y.ev);
  const text = d1.what === d2.what ? (n: string) => `${n} will zweimal ${d1.what}.` : (n: string) => `${n} will erst ${d1.what} und dann ${d2.what}.`;
  return { ctx: `${d1.key}-${d2.key}`, text, ev: `erst ${d1.ev}, dann ${d2.ev}`, factors: [d1.p, d2.p] };
}

/** Begründung zu den Aussagen der Streuungs-Aufgabe */
function why(t: string): string {
  if (t.startsWith("Die relativen Häufigkeiten (Prozentwerte) der 500er")) return "Die Prozentwerte der langen Serien liegen enger beieinander als die der kurzen.";
  if (t.startsWith("Bei vielen Durchführungen")) return "Je mehr Durchführungen, desto näher liegt die relative Häufigkeit meist bei der Wahrscheinlichkeit.";
  if (t.startsWith("Bei 20 Durchführungen muss")) return "Der Zufall schwankt: Die Wahrscheinlichkeit sagt nur, was auf lange Sicht herauskommt, nicht was in einer kurzen Serie genau passiert.";
  if (t.startsWith("Die relativen Häufigkeiten (Prozentwerte) der 20er")) return "Es ist umgekehrt: Die kurzen Serien streuen stärker.";
  if (t.startsWith("Eine Serie mit 500")) return "Auch lange Serien weichen ein wenig ab, nur weniger als kurze.";
  return "Kurze Serien weichen oft stark ab, auch wenn die Wahrscheinlichkeit richtig berechnet ist.";
}

const prognose = block("mstufig-prognose", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const c = pick(rng, PROG1);
    const ns = [100, 200, 300, 400, 500, 600, 800, 1000, 1200, 1600, 2000].filter((n) => Number.isInteger(n * c.p[0] / c.p[1]));
    const n1 = ns.includes(100) ? pick(rng, [100, 100, 200].filter((x) => ns.includes(x))) : ns[0];
    const n2 = pick(rng, ns.filter((x) => x > n1));
    const pText = c.asPct ? pt(c.p) : ft(c.p);
    const e = (n: number) => n * c.p[0] / c.p[1];
    const miss = (n: number) => [mistake(n - e(n), "Das ist die Anzahl für das Gegenereignis."), mistake(Math.round(n / (c.p[0] / c.p[1])), "Multipliziere die Anzahl der Durchführungen mit der Wahrscheinlichkeit.")];
    return {
      context: c.ctx, intro: [P(`${c.text(name)} Die Wahrscheinlichkeit für „${c.ev}“ ist ${pText}.`)],
      steps: [step(`Wie oft erwartest du „${c.ev}“?`, [
        P(`bei ${fmt(n1)} Durchführungen: etwa `, num(e(n1), { width: 4, mistakes: miss(n1) }), "-mal"),
        P(`bei ${fmt(n2)} Durchführungen: etwa `, num(e(n2), { width: 4, mistakes: miss(n2) }), "-mal"),
      ], `Die Wahrscheinlichkeit ${pText} sagt, welcher Anteil der ${fmt(n1)} Durchführungen trifft. Wie kommst du von diesem Anteil auf die Anzahl?`,
      `${fmt(n1)} · ${pText} = ${fmt(e(n1))}; ${fmt(n2)} · ${pText} = ${fmt(e(n2))}`, [
        wl("Bedeutung der Wahrscheinlichkeit", `Die Wahrscheinlichkeit ${pText} sagt: Auf lange Sicht tritt „${c.ev}“ in diesem Anteil aller Durchführungen ein. Bei vielen Durchführungen erwartest du darum diesen Anteil der Durchführungen.`),
        wl("Erwartete Anzahl berechnen", "Erwartete Anzahl = Anzahl der Durchführungen mal Wahrscheinlichkeit.", [`${fmt(n1)} · ${pText} = ${fmt(e(n1))}`, `${fmt(n2)} · ${pText} = ${fmt(e(n2))}`]),
        wl("Ergebnis", `Bei ${fmt(n1)} Durchführungen erwartest du etwa ${fmt(e(n1))}-mal „${c.ev}“, bei ${fmt(n2)} Durchführungen etwa ${fmt(e(n2))}-mal. Der tatsächliche Wert kann ein wenig abweichen.`)])],
    };
  }
  if (level === 2) {
    const c = rng() < 0.3 ? pick(rng, PROG2) : prog2Random(rng);
    const p = fmul(...c.factors);
    const N = 360;
    const e = Math.round(N * fval(p) * 1e6) / 1e6;
    return {
      context: c.ctx, intro: [P(`${c.text(name)} Der Versuch wird ${N}-mal durchgeführt.`)],
      steps: [
        step(`Berechne P(${c.ev}).`, [
          mline([`P(${tx(c.ev)}) = `, { fg: p, ...wf(fadd(...c.factors), "Entlang eines Pfades wird multipliziert, nicht addiert.") }]),
        ], `Für „${c.ev}“ müssen 2 Stufen eintreten. Welche Wahrscheinlichkeit steht an jeder Stufe?`, `P = ${c.factors.map(ft).join(" · ")} = ${ft(p)}`, [
          wl("Pfad lesen", `„${c.ev}“ ist ein einziger Pfad im Baumdiagramm: Auf jeder Stufe muss das passende Ergebnis eintreten. Notiere die Wahrscheinlichkeit jeder Stufe.`, c.factors.map((f, i) => `${i + 1}. Stufe: ${ft(f)}`)),
          wl("Multiplizieren", "Entlang eines Pfades werden die Wahrscheinlichkeiten multipliziert.", [`${c.factors.map(ft).join(" · ")} = ${ft(p)}`]),
          wl("Ergebnis", `P(${c.ev}) = ${ft(p)}.`)]),
        step("Wie oft erwartest du das Ereignis bei 360 Versuchen? Runde auf Ganze.", [
          P(`P(${c.ev}) = ${ft(p)}. Erwartete Anzahl: etwa `, num(e, { round: 0, decimal: true, width: 4, mistakes: [mistake(Math.round(N * fval(c.factors[0])), "Du hast nur die erste Stufe berücksichtigt.")] }), "-mal"),
        ], `Bei 360 Versuchen und P(${c.ev}) = ${ft(p)}: Wie viele Treffer erwartest du?`, `360 · ${ft(p)} = ${fmt(e)}${Number.isInteger(e) ? "" : ` ≈ ${Math.round(e)}`}`, [
          wl("Erwartete Anzahl", `Auf lange Sicht tritt das Ereignis in dem Anteil ${ft(p)} aller Versuche ein. Bei ${N} Versuchen rechnest du Anzahl der Versuche mal Wahrscheinlichkeit.`, [`${N} · ${ft(p)} = ${fmt(e)}`]),
          wl("Runden", Number.isInteger(e) ? "Das Ergebnis ist schon eine ganze Zahl." : "Eine Anzahl ist eine ganze Zahl, deshalb rundest du auf Ganze.", Number.isInteger(e) ? undefined : [`${fmt(e)} ≈ ${Math.round(e)}`]),
          wl("Ergebnis", `Du erwartest das Ereignis etwa ${Math.round(e)}-mal.`)]),
      ],
    };
  }
  // Stufe 3: Streuung mehrerer Simulationen beurteilen
  const c = pick(rng, PROG1.filter((x) => fval(x.p) >= 0.1 && fval(x.p) <= 0.7 && Number.isInteger(500 * x.p[0] / x.p[1])));
  const p = fval(c.p);
  const series = draw(() => {
    const small = Array.from({ length: 4 }, () => { let k = 0; for (let i = 0; i < 20; i++) if (rng() < p) k++; return k; });
    const big = Array.from({ length: 4 }, () => { let k = 0; for (let i = 0; i < 500; i++) if (rng() < p) k++; return k; });
    return { small, big };
  }, ({ small, big }) => {
    const spread = (xs: number[], n: number) => (Math.max(...xs) - Math.min(...xs)) / n;
    return spread(small, 20) > 2 * spread(big, 500) && new Set(small).size >= 3 && !big.includes(500 * p);
  });
  const rel = (k: number, n: number) => `${k} (${fmt(Math.round((k / n) * 1000) / 10)} %)`;
  const TRUE = [
    "Die relativen Häufigkeiten (Prozentwerte) der 500er-Serien liegen näher beieinander als die der 20er-Serien.",
    `Bei vielen Durchführungen liegt die relative Häufigkeit meist nahe bei ${c.asPct ? pt(c.p) : ft(c.p)}.`,
  ];
  const FALSE = [
    Number.isInteger(20 * p) ? `Bei 20 Durchführungen muss genau ${fmt(20 * p)}-mal „${c.ev}“ herauskommen.` : "Bei 20 Durchführungen muss jede Serie dasselbe Ergebnis haben.",
    "Die relativen Häufigkeiten (Prozentwerte) der 20er-Serien streuen weniger als die der 500er-Serien.",
    `Eine Serie mit 500 Durchführungen trifft die Prognose immer genau.`,
    "Wenn eine Serie stark abweicht, ist die Wahrscheinlichkeit falsch berechnet.",
  ];
  const trues = sample(rng, TRUE, randInt(rng, 1, 2));
  const falses = sample(rng, FALSE, 4 - trues.length);
  return {
    context: c.ctx,
    intro: [P(`${c.text(name)} Die Wahrscheinlichkeit für „${c.ev}“ ist ${c.asPct ? pt(c.p) : ft(c.p)}. Die Tabelle zeigt die Ergebnisse einer Simulation mit vier Serien zu je 20 und zu je 500 Durchführungen.`),
      { t: "table", head: [["Serie"], ["20 Durchführungen"], ["500 Durchführungen"]], rows: [0, 1, 2, 3].map((i) => [[String(i + 1)], [rel(series.small[i], 20)], [rel(series.big[i], 500)]]) }],
    steps: [step("Wie oft erwartest du „" + c.ev + "“ bei 500 Durchführungen? Welche Aussagen stimmen?", [
      P("erwartet bei 500: etwa ", num(Math.round(500 * p), { width: 4 }), "-mal"),
      multiChoice(rng, trues, falses),
    ], `Vergleiche die Spannen der 20er- und der 500er-Serien. Wo liegen die Prozentwerte enger beieinander?`,
    `500 · ${c.asPct ? pt(c.p) : ft(c.p)} = ${fmt(500 * p)}. Die Prozentwerte der 20er-Serien streuen stark (${fmt(Math.min(...series.small) * 5)} % bis ${fmt(Math.max(...series.small) * 5)} %), die der 500er-Serien liegen alle nahe bei ${fmt(Math.round(p * 1000) / 10)} %. Je mehr Durchführungen, desto näher liegt die relative Häufigkeit meist bei der Wahrscheinlichkeit.`, [
      wl("Erwartete Anzahl", `Erwartete Anzahl = Anzahl der Durchführungen mal Wahrscheinlichkeit.`, [`500 · ${c.asPct ? pt(c.p) : ft(c.p)} = ${fmt(500 * p)}`]),
      wl("Streuung vergleichen", "Schau in der Tabelle, wie weit die Prozentwerte in jeder Spalte auseinanderliegen. Kurze Serien schwanken stark, lange Serien liegen nah beieinander und nah an der Wahrscheinlichkeit.", [`20 Durchführungen: ${fmt(Math.min(...series.small) * 5)} % bis ${fmt(Math.max(...series.small) * 5)} %`, `500 Durchführungen: ${fmt(Math.round((Math.min(...series.big) / 5) * 10) / 10)} % bis ${fmt(Math.round((Math.max(...series.big) / 5) * 10) / 10)} %`, `erwartet: ${fmt(Math.round(p * 1000) / 10)} %`]),
      ...[...trues.map((t) => [t, true] as const), ...falses.map((t) => [t, false] as const)].map(([t, ok]) => wl("Aussage prüfen", `„${t}“ – ${ok ? "stimmt." : "stimmt nicht."} ${why(t)}`)),
      wl("Ergebnis", `Bei 500 Durchführungen erwartest du etwa ${fmt(500 * p)}-mal „${c.ev}“. Richtig sind die Aussagen, die oben mit „stimmt.“ geprüft wurden.`)])],
  };
});

// --- mstufig-fehler ---------------------------------------------------------

const fehler = block("mstufig-fehler", (level, rng) => {
  const name = pick(rng, NAMES);
  const [c1, c2] = sample(rng, COLORS.slice(0, 4), 2);
  const r = randInt(rng, 2, 6), b = draw(() => randInt(rng, 2, 6), (x) => x !== r), n = r + b;
  const cnt = [r, b];
  const L = [c1.w, c2.w];
  if (level === 1) {
    const mit = rng() < 0.6;
    const nodes: TNode[] = L.map((label, i) => ({ label, p: fr(cnt[i], n), children: L.map((l2, j) => ({ label: l2, p: mit ? fr(cnt[j], n) : fr(cnt[j] - (i === j ? 1 : 0), n - 1) })) }));
    // Fehler so wählen, dass die Astsumme an der Verzweigung sicher nicht 1 ist und der falsche Bruch kleiner als 1 bleibt
    const { where, set, bad, wp } = draw(() => {
      const where = randInt(rng, 0, 2); // 0 Start, 1 nach L0, 2 nach L1
      const set = where === 0 ? nodes : nodes[where - 1].children!;
      const bad = randInt(rng, 0, 1);
      const kind = pick(rng, ["copy", "den", "num"] as const);
      const right = set[bad].p, other = set[1 - bad].p;
      const wp: Fr = kind === "copy" ? other : kind === "den" ? [right[0], right[1] + 1] : [right[0] + 1, right[1]];
      return { where, set, bad, wp };
    }, (x) => !feq(fadd(x.wp, x.set[1 - x.bad].p), [1, 1]) && x.wp[0] < x.wp[1]);
    const shown = (path: TNode[]) => { const node = path[path.length - 1]; return set.indexOf(node) === bad && set.includes(node) ? [{ frac: { num: wp[0], den: wp[1] } } as Inline] : pin(node.p); };
    const options = ["am Start", `nach „${L[0]}“`, `nach „${L[1]}“`];
    return {
      context: mit ? "urne-mit" : "urne-ohne",
      intro: [P(`In einem Beutel liegen ${r} ${c1.pl} und ${b} ${c2.pl} Kugeln. ${name} zieht zweimal ${mit ? "mit" : "ohne"} Zurücklegen und zeichnet dieses Baumdiagramm.`), treeC(nodes, { p: shown })],
      steps: [
        step("An welcher Verzweigung steckt ein Fehler?", [{ t: "choice", options, answer: [where] }],
          `Prüfe am Start, nach „${L[0]}“ und nach „${L[1]}“: Ergeben die Äste jeweils 1?`,
          `${cap(options[where])}: Für „${set[bad].label}“ steht dort $${fracTex(wp[0], wp[1])}$ statt $${texF(set[bad].p)}$; die Äste ergeben zusammen $${texF(fadd(wp, set[1 - bad].p))}$ statt 1.`, [
            wl("Regel", "An jeder Verzweigung müssen die Äste zusammen 1 ergeben, denn eines der Ergebnisse tritt auf jeden Fall ein. Prüfe das an jeder Verzweigung des gezeichneten Baums.", undefined, [treeC(nodes, { p: shown })]),
            ...[nodes, nodes[0].children!, nodes[1].children!].map((s, i) => {
              const a = (set2: TNode[], j: number): Fr => (set2 === set && j === bad ? wp : set2[j].p);
              const sum = fadd(a(s, 0), a(s, 1));
              return wl(["Am Start", `Nach „${L[0]}“`, `Nach „${L[1]}“`][i], i === where ? "Hier stimmt die Summe nicht." : "Hier stimmt die Summe.", [`${ft(a(s, 0))} + ${ft(a(s, 1))} = ${ft(sum)}`]);
            }),
            wl("Ergebnis", `Der Fehler steckt ${options[where]}: Dort ergeben die Äste nicht 1.`)]),
        step(`Berichtige die Äste ${options[where]}.`, [
          treeC(nodes, { p: (path) => { const node = path[path.length - 1]; if (!set.includes(node)) return pin(node.p); const msg = `Das ist der Wert aus dem fehlerhaften Baum: ${mit ? `Es wird zurückgelegt, im Beutel sind wieder ${n} Kugeln.` : `Nach dem ersten Zug sind nur noch ${n - 1} Kugeln da.`}`; return [fgap(node.p, set.indexOf(node) === bad ? wf(wp, msg) : {})]; } }),
        ], where === 0 || mit ? `Zähle: ${r} × „${L[0]}“ und ${b} × „${L[1]}“. Wie viele Kugeln liegen insgesamt im Beutel?` : `Nach dem ersten Zug: Wie viele der ${n} Kugeln sind noch da, wie viele davon „${L[0]}“, wie viele „${L[1]}“?`,
        `${cap(options[where])}: ${L[0]} $${texF(set[0].p)}$, ${L[1]} $${texF(set[1].p)}$.`, [
          wl("Zählen", where === 0 || mit ? `Im Beutel liegen ${n} Kugeln: ${r} × ${L[0]} und ${b} × ${L[1]}.${where !== 0 ? " Es wird zurückgelegt, also liegen beim zweiten Zug wieder alle da." : ""}` : `Nach dem ersten Zug („${L[where - 1]}“) fehlt eine Kugel: Es liegen nur noch ${n - 1} Kugeln im Beutel, davon ${where === 1 ? r - 1 : r} × ${L[0]} und ${where === 2 ? b - 1 : b} × ${L[1]}.`, where === 0 || mit ? [`${L[0]}: ${r} von ${n}`, `${L[1]}: ${b} von ${n}`] : [`${L[0]}: ${where === 1 ? r - 1 : r} von ${n - 1}`, `${L[1]}: ${where === 2 ? b - 1 : b} von ${n - 1}`]),
          wl("Anteile bilden", "Die Wahrscheinlichkeit eines Astes ist die Zahl der passenden Kugeln geteilt durch die Zahl aller Kugeln, die dann noch im Beutel liegen.", [`${L[0]}: ${ft(set[0].p)}`, `${L[1]}: ${ft(set[1].p)}`]),
          wl("Kontrolle", "Die Äste müssen zusammen 1 ergeben.", [`${ft(set[0].p)} + ${ft(set[1].p)} = 1`], [treeC(nodes)])]),
      ],
    };
  }
  if (level === 2) {
    const good = (p: TNode[]) => pathP(p);
    const wrongFor = (kind: "sum" | "den", p: TNode[]): Fr => kind === "sum" ? fadd(p[0].p, p[1].p) : fr(p[0].p[0] * p[1].p[0], p[0].p[1] + p[1].p[1]);
    const { e, all, bad, wrongKind } = draw(() => {
      const e = fracExperiment(rng, name);
      const all = paths(e.nodes);
      return { e, all, bad: randInt(rng, 0, all.length - 1), wrongKind: pick(rng, ["sum", "sum", "den"] as const) };
    }, (x) => !feq(wrongFor(x.wrongKind, x.all[x.bad]), good(x.all[x.bad])));
    const wrongOf = (p: TNode[]) => wrongFor(wrongKind, p);
    const endShown = (p: TNode[]): Inline[] => { const f = all.findIndex((x) => x[0] === p[0] && x[1] === p[1]) === bad ? wrongOf(p) : good(p); return [fx(f)]; };
    const pickMistakes = all.map((p, i) => ({ option: i, message: `Rechne $${texF(pathP(p))}$ – dieser Pfad ist richtig gerechnet.` })).filter((x) => x.option !== bad);
    return {
      context: e.ctx, intro: [...e.intro, P(`${name} hat die Pfadwahrscheinlichkeiten ausgerechnet.`)],
      steps: [
        { ...step("Tippe den Pfad an, bei dem falsch gerechnet wurde.", [treeC(e.nodes, { end: endShown }, { endHead: "P(Pfad)", pick: [bad], pickMistakes })],
          `Prüfe die ${all.length} Pfadenden: Äste multiplizieren und mit dem Wert im Baum vergleichen.`,
          `Beim Pfad „${pathName(all[bad])}“ wurde ${wrongKind === "sum" ? "addiert statt multipliziert" : "der Nenner addiert statt multipliziert"}.`, [
            wl("Pfadregel anwenden", "Rechne jedes Pfadende selbst nach: Entlang eines Pfades werden die Wahrscheinlichkeiten multipliziert. Dann vergleichst du mit dem Wert im Baum.", all.map((p, i) => `${pathName(p)}: ${ft(p[0].p)} · ${ft(p[1].p)} = ${ft(good(p))}${i === bad ? ` – im Baum steht ${ft(wrongOf(p))}` : " – stimmt"}`), [treeC(e.nodes, { end: endShown }, { endHead: "P(Pfad)" })]),
            wl("Fehler benennen", wrongKind === "sum" ? `Beim Pfad „${pathName(all[bad])}“ wurden die beiden Brüche addiert, nicht multipliziert.` : `Beim Pfad „${pathName(all[bad])}“ wurde der Zähler multipliziert, der Nenner aber addiert. Beim Multiplizieren von Brüchen werden Zähler und Nenner multipliziert.`),
            wl("Ergebnis", `Falsch gerechnet wurde beim Pfad „${pathName(all[bad])}“.`)]), hintRetry: `Nimm dir das oberste Pfadende vor: Multipliziere seine beiden Äste. Stimmt das Ergebnis mit dem Wert im Baum überein?` },
        step(`Berechne die Wahrscheinlichkeit des Pfades „${pathName(all[bad])}“ richtig.`, [
          mline([`P(${tx(pathName(all[bad], ", "))}) = `, { fg: all[bad][0].p }, " \\cdot ", { fg: all[bad][1].p }, " = ", { fg: good(all[bad]), ...wf(wrongOf(all[bad]), "Das ist der Fehler aus dem Baum.") }]),
        ], `Am Pfad „${pathName(all[bad], ", ")}“: Welche 2 Wahrscheinlichkeiten stehen an den Ästen „${all[bad][0].label}“ und „${all[bad][1].label}“?`, `${ft(all[bad][0].p)} · ${ft(all[bad][1].p)} = ${ft(good(all[bad]))}`, [
          wl("Äste ablesen", `Der Pfad „${pathName(all[bad], ", ")}“ besteht aus zwei Ästen.`, [`1. Ast: ${ft(all[bad][0].p)}`, `2. Ast: ${ft(all[bad][1].p)}`]),
          wl("Multiplizieren", "Entlang des Pfades wird multipliziert: Zähler mal Zähler, Nenner mal Nenner.", [`${ft(all[bad][0].p)} · ${ft(all[bad][1].p)} = ${fq(all[bad][0].p[0] * all[bad][1].p[0], all[bad][0].p[1] * all[bad][1].p[1])}`]),
          wl("Ergebnis", `Die richtige Wahrscheinlichkeit ist ${ft(good(all[bad]))}, nicht ${ft(wrongOf(all[bad]))}.`)]),
      ],
    };
  }
  // Stufe 3: ohne Zurücklegen, aber zweite Stufe unverändert (bzw. umgekehrt)
  const ohne = rng() < 0.5;
  const correct: TNode[] = L.map((label, i) => ({ label, p: fr(cnt[i], n), children: L.map((l2, j) => ({ label: l2, p: ohne ? fr(cnt[j] - (i === j ? 1 : 0), n - 1) : fr(cnt[j], n) })) }));
  const wrongChild = (i: number, j: number): Fr => (ohne ? fr(cnt[j], n) : fr(cnt[j] - (i === j ? 1 : 0), n - 1));
  const shownTree = treeC(correct, { p: (path) => { const node = path[path.length - 1]; if (path.length === 1) return pin(node.p); const i = correct.indexOf(path[0]), j = path[0].children!.indexOf(node); return pin(wrongChild(i, j)); } });
  const right = ohne ? "Die 2. Stufe wurde nicht angepasst, obwohl nicht zurückgelegt wird." : "Die 2. Stufe wurde verändert, obwohl zurückgelegt wird.";
  const distractors: { text: string; message: string }[] = [
    { text: ohne ? "Die 2. Stufe wurde verändert, obwohl zurückgelegt wird." : "Die 2. Stufe wurde nicht angepasst, obwohl nicht zurückgelegt wird.", message: ohne ? "Umgekehrt: Der Baum verändert die 2. Stufe gerade nicht, und es wird nicht zurückgelegt." : "Umgekehrt: Der Baum verändert die 2. Stufe gerade, und es wird zurückgelegt." },
    { text: "An einer Verzweigung ergeben die Äste nicht 1.", message: "Prüfe die Summe an jeder Verzweigung – sie ergibt überall 1." },
    { text: "Die Äste der 1. Stufe passen nicht zum Beutel.", message: `Zähle die 1. Stufe nach: ${r} ${c1.pl} und ${b} ${c2.pl} – das passt zum Beutel.` },
  ];
  const shownChoices = shuffle(rng, [{ text: right, message: "" }, ...distractors]);
  const options = shownChoices.map((x) => x.text);
  const choice: Content = { t: "choice", options, answer: [options.indexOf(right)], mistakes: shownChoices.flatMap((x, i) => (x.message ? [{ option: i, message: x.message }] : [])) };
  return {
    context: ohne ? "urne-ohne" : "urne-mit",
    intro: [P(`In einem Beutel liegen ${r} ${c1.pl} und ${b} ${c2.pl} Kugeln. ${name} zieht zweimal ${ohne ? "ohne" : "mit"} Zurücklegen und zeichnet dieses Baumdiagramm.`), shownTree],
    steps: [
      step("Was ist falsch am Baumdiagramm?", [choice],
        `Es wird ${ohne ? "ohne" : "mit"} Zurücklegen gezogen. Wie viele der ${n} Kugeln liegen beim zweiten Zug im Beutel?`, right, [
          wl("Beutel am Anfang", `Es liegen ${n} Kugeln im Beutel: ${r} ${c1.pl} und ${b} ${c2.pl}. Die 1. Stufe des Baums passt dazu.`, [`${L[0]}: ${ft([r, n])}`, `${L[1]}: ${ft([b, n])}`]),
          wl("Beim zweiten Zug", ohne ? `Es wird nicht zurückgelegt. Beim zweiten Zug liegen darum nur noch ${n - 1} Kugeln im Beutel, und die Anteile hängen davon ab, was zuerst gezogen wurde. Im gezeichneten Baum steht aber an der 2. Stufe überall dasselbe wie am Anfang.` : `Es wird zurückgelegt. Beim zweiten Zug liegen darum wieder alle ${n} Kugeln im Beutel, die 2. Stufe müsste also an jeder Verzweigung dasselbe zeigen wie die 1. Stufe. Im gezeichneten Baum ändern sich die Anteile aber.`),
          wl("Ergebnis", right)]),
      step("Trage die richtigen Wahrscheinlichkeiten der 2. Stufe ein.", [
        treeC(correct, { p: (path) => { const node = path[path.length - 1]; if (path.length === 1) return pin(node.p); const i = correct.indexOf(path[0]), j = path[0].children!.indexOf(node); return [fgap(node.p, wf(wrongChild(i, j), "Das ist der Wert aus dem fehlerhaften Baum."))]; } }),
      ], ohne ? `Nach dem ersten Zug ist eine Kugel weniger im Beutel. Wie viele der ${n} Kugeln sind es dann von jeder Farbe?` : `Die Kugel wird zurückgelegt. Sind beim zweiten Zug wieder alle ${n} Kugeln da?`,
      ohne ? `Nach „${L[0]}“: $${fracTex(r - 1, n - 1)}$ und $${fracTex(b, n - 1)}$; nach „${L[1]}“: $${fracTex(r, n - 1)}$ und $${fracTex(b - 1, n - 1)}$.` : `Beide Male $${texF([r, n])}$ und $${texF([b, n])}$.`, ohne ? [
        wl(`Nach „${L[0]}“`, `Eine Kugel „${L[0]}“ ist weg: Es liegen noch ${n - 1} Kugeln im Beutel, davon ${r - 1} × ${L[0]} und ${b} × ${L[1]}.`, [`${L[0]}: ${fq(r - 1, n - 1)}`, `${L[1]}: ${fq(b, n - 1)}`]),
        wl(`Nach „${L[1]}“`, `Eine Kugel „${L[1]}“ ist weg: Es liegen noch ${n - 1} Kugeln im Beutel, davon ${r} × ${L[0]} und ${b - 1} × ${L[1]}.`, [`${L[0]}: ${fq(r, n - 1)}`, `${L[1]}: ${fq(b - 1, n - 1)}`]),
        wl("Kontrolle", "An jeder Verzweigung müssen die Äste zusammen 1 ergeben.", [`${ft([r - 1, n - 1])} + ${ft([b, n - 1])} = 1`, `${ft([r, n - 1])} + ${ft([b - 1, n - 1])} = 1`], [treeC(correct)])] : [
        wl("Zurückgelegt", `Die Kugel wird nach dem ersten Zug zurückgelegt. Beim zweiten Zug liegen wieder alle ${n} Kugeln im Beutel – unabhängig davon, was zuerst gezogen wurde.`, [`${L[0]}: ${fq(r, n)}`, `${L[1]}: ${fq(b, n)}`]),
        wl("Beide Verzweigungen gleich", "Darum stehen an beiden Verzweigungen der 2. Stufe dieselben Anteile wie an der 1. Stufe.", [`${ft([r, n])} + ${ft([b, n])} = 1`], [treeC(correct)])]),
    ],
  };
});

// ===========================================================================
// 6.3 Sinnvoller Umgang mit Baumdiagrammen
// ===========================================================================

interface Cat { ctx: string; device: string; hit: string; miss: string; p: Fr; show?: (rng: Rng) => Content }
/** Zusammenfassen: „Treffer / kein Treffer“ */
function dieCat(rng: Rng): Cat {
  const dice = pick(rng, [
    { n: 6, name: "einem Spielwürfel" }, { n: 6, name: "einem Spielwürfel" }, { n: 4, name: "einem Tetraeder-Würfel (1 bis 4)" }, { n: 8, name: "einem Oktaeder-Würfel (1 bis 8)" }, { n: 12, name: "einem Dodekaeder-Würfel (1 bis 12)" },
  ]);
  const n = dice.n;
  const opts: Cat[] = [
    { ctx: `w${n}-max`, device: dice.name, hit: String(n), miss: `keine ${n}`, p: fr(1, n) },
    { ctx: `w${n}-eins`, device: dice.name, hit: "1", miss: "keine 1", p: fr(1, n) },
  ];
  if (n >= 6) opts.push({ ctx: `w${n}-hoch`, device: dice.name, hit: `${n - 1} oder ${n}`, miss: `unter ${n - 1}`, p: fr(2, n) });
  if (n === 6 || n === 12) opts.push({ ctx: `w${n}-drei`, device: dice.name, hit: "durch 3 teilbar", miss: "nicht durch 3", p: fr(n / 3, n) });
  return pick(rng, opts);
}
function wheel10Cat(rng: Rng): Cat {
  const opts: { hit: string; miss: string; set: number[] }[] = [
    { hit: "größer als 7", miss: "höchstens 7", set: [8, 9, 10] },
    { hit: "größer als 6", miss: "höchstens 6", set: [7, 8, 9, 10] },
    { hit: "Primzahl", miss: "keine Primzahl", set: [2, 3, 5, 7] },
    { hit: "durch 3 teilbar", miss: "nicht durch 3", set: [3, 6, 9] },
    { hit: "durch 5 teilbar", miss: "nicht durch 5", set: [5, 10] },
    { hit: "kleiner als 3", miss: "mindestens 3", set: [1, 2] },
    { hit: "Quadratzahl", miss: "keine Quadratzahl", set: [1, 4, 9] },
    { hit: "einstellig", miss: "zweistellig", set: range(1, 9) },
  ];
  const o = pick(rng, opts);
  const cols = shuffle(rng, WCOL.slice(0, 4));
  return {
    ctx: `rad10-${o.hit}`, device: "ein Glücksrad mit den Zahlen 1 bis 10 (zehn gleich große Felder)", hit: o.hit, miss: o.miss, p: fr(o.set.length, 10),
    show: () => wheel(range(1, 10).map((k, i) => ({ color: cols[i % 4], label: String(k) }))),
  };
}

const verkuerzt = block("mstufig-verkuerzt", (level, rng) => {
  const name = pick(rng, NAMES);
  const c = level === 2 ? wheel10Cat(rng) : dieCat(rng);
  const verb = level === 2 ? "dreht" : "würfelt mit";
  const hitQ = `„${c.hit}“`;
  const times = level === 3 ? 3 : 2;
  const intro: Content[] = [P(`${name} ${verb} ${c.device} ${times === 2 ? "zweimal" : "dreimal"}. Es zählt nur: „${c.hit}“ oder „${c.miss}“.`)];
  if (c.show) intro.push(c.show(rng));
  const outs = (): TNode[] => [{ label: c.hit, p: c.p }, { label: c.miss, p: fcomp(c.p) }];
  const nodes = stageTree(times, outs);
  if (level <= 2) {
    const q = fcomp(c.p);
    const ev = pick(rng, [
      { text: `zweimal „${c.hit}“`, f: [c.p, c.p] },
      { text: `zweimal „${c.miss}“`, f: [q, q] },
      { text: `erst „${c.hit}“, dann „${c.miss}“`, f: [c.p, q] },
      { text: `erst „${c.miss}“, dann „${c.hit}“`, f: [q, c.p] },
    ]);
    const res = fmul(ev.f[0], ev.f[1]);
    const steps = [
      step("Beschrifte die Äste des verkürzten Baums für einen Durchgang.", [treeC(stageTree(1, outs), { p: (path) => [fgap(path[0].p)] })],
        `Wie viele der ${level === 2 ? "10 Felder" : "Seiten"} gehören zu „${c.hit}“?`, `${c.hit}: $${texF(c.p)}$, ${c.miss}: $${texF(q)}$`, [
        wl("Zusammenfassen", `Statt jedes Ergebnis einzeln zu zeichnen, fasst du zusammen: „${c.hit}“ und „${c.miss}“. So hat jeder Durchgang nur zwei Äste, und der Baum bleibt übersichtlich.`),
        wl("Günstige zählen", `Zähle, wie viele der ${level === 2 ? "10 Felder" : "möglichen Ergebnisse"} zu „${c.hit}“ gehören, und teile durch die Zahl aller Möglichkeiten. Das ist die Wahrscheinlichkeit für den ersten Ast.`, [`P(${c.hit}) = ${ft(c.p)}`]),
        wl("Gegenereignis", `Der zweite Ast „${c.miss}“ umfasst alles Übrige. Beide Äste ergeben zusammen 1.`, [`1 − ${ft(c.p)} = ${ft(q)}`], [treeC(stageTree(1, outs))])]),
      step(`Berechne P(${ev.text}).`, [
        treeC(nodes),
        mline([`P = `, { fg: ev.f[0] }, " \\cdot ", { fg: ev.f[1] }, " = ", { fg: res, ...wf(fadd(ev.f[0], ev.f[1]), "Entlang eines Pfades wird multipliziert, nicht addiert.") }]),
      ], `Der Pfad zu „${ev.text}“: Lies die Wahrscheinlichkeiten an den 2 Stufen ab.`, `${ft(ev.f[0])} · ${ft(ev.f[1])} = ${ft(res)}`, [
        wl("Pfad suchen", `Das Ereignis ${ev.text} ist ein einziger Pfad im verkürzten Baum. Folge ihm vom Start bis zum Ende und lies die Wahrscheinlichkeiten an den Ästen ab.`, [`1. Durchgang: ${ft(ev.f[0])}`, `2. Durchgang: ${ft(ev.f[1])}`], [treeC(nodes)]),
        wl("Multiplizieren", "Entlang eines Pfades wird multipliziert.", [`${ft(ev.f[0])} · ${ft(ev.f[1])} = ${ft(res)}`]),
        wl("Ergebnis", `P(${ev.text}) = ${ft(res)}.`)]),
    ];
    if (level === 2) {
      const right = `„${c.hit}“ und „${c.miss}“`;
      const opts = shuffle(rng, [
        { text: right, message: "" },
        { text: "gerade und ungerade", message: "Diese Aufteilung passt nicht zum verkürzten Baum – er unterscheidet Treffer und kein Treffer." },
        { text: "alle Zahlen von 1 bis 10 einzeln", message: "Dann hätte der Baum zehn Äste. Verkürzt heißt: zwei Ergebnisse zusammenfassen." },
        { text: "größer als 5 und höchstens 5", message: `Gefragt ist die Aufteilung „${c.hit}“ / „${c.miss}“ – eine andere Grenze hilft nicht.` },
      ]);
      const options = opts.map((x) => x.text);
      const choice: Content = { t: "choice", options, answer: [options.indexOf(right)], mistakes: opts.flatMap((x, i) => (x.message ? [{ option: i, message: x.message }] : [])) };
      steps.unshift(step("Welche Ergebnisse fasst der verkürzte Baum zusammen?", [choice], "Der verkürzte Baum hat 2 Äste. Welche Ergebnisse kommen in den einen, welche in den anderen?", `„${c.hit}“ und „${c.miss}“ decken zusammen alle Möglichkeiten ab.`, [
        wl("Was der Baum zusammenfasst", `Bei einem Durchgang interessiert dich nur: Trifft „${c.hit}“ zu oder nicht? Alle Ergebnisse, auf die das zutrifft, werden zu einem Ast zusammengefasst, alle anderen zum zweiten Ast.`),
        wl("Prüfen", `Jedes Ergebnis gehört zu genau einem der beiden Äste („${c.hit}“ oder „${c.miss}“), und zusammen sind es alle Möglichkeiten. Genau das zeichnet den verkürzten Baum aus.`, undefined, [treeC(stageTree(1, outs))])]));
    }
    return { context: c.ctx, intro, steps };
  }
  const all = paths(nodes);
  const hits = (p: TNode[]) => p.filter((x) => x.label === c.hit).length;
  const ev = pick(rng, [
    { text: `genau einmal ${hitQ}`, test: (p: TNode[]) => hits(p) === 1 },
    { text: `genau zweimal ${hitQ}`, test: (p: TNode[]) => hits(p) === 2 },
    { text: `mindestens zweimal ${hitQ}`, test: (p: TNode[]) => hits(p) >= 2 },
    { text: `höchstens einmal ${hitQ}`, test: (p: TNode[]) => hits(p) <= 1 },
  ]);
  const good = all.filter(ev.test);
  const same = good.every((p) => feq(pathP(p), pathP(good[0])));
  const res = fadd(...good.map(pathP));
  const one = pathP(good[0]);
  const probs: Content[] = same
    ? [mline([`P(${tx("ein Pfad")}) = `, { fg: one }]), mline([`P(${tx(ev.text)}) = `, { fg: res, ...wf(one, "Du hast nur einen Pfad genommen.") }])]
    : [mline([`P(${tx(ev.text)}) = `, { fg: res }])];
  return {
    context: c.ctx, intro,
    steps: [
      { ...step(`Wie viele Pfade des verkürzten Baums gehören zum Ereignis ${ev.text}?`, [
        treeC(nodes),
        P("Anzahl passender Pfade: ", num(good.length, { mistakes: [mistake(1, "Die Reihenfolge ist egal – es gibt mehrere passende Pfade."), ...(/mindestens zweimal/.test(ev.text) ? [mistake(3, "Das sind nur die Pfade mit „genau zweimal“. Dreimal gehört auch dazu.")] : [])] })),
      ], `Bei ${times} Durchgängen: An welchen Stellen kann ${hitQ} stehen?`, `${good.length} Pfade: ${good.map((p) => pathName(p)).join("; ")}`, [
        wl("Ereignis lesen", `Gesucht ist das Ereignis ${ev.text} bei ${times} Durchgängen. ${evMeaning(ev.text)}`),
        wl("Pfade prüfen", `Gehe alle Pfade des verkürzten Baums durch und zähle, wie oft ${hitQ} darauf vorkommt.`, all.map((p) => `${pathName(p)}: ${hits(p)}-mal – ${ev.test(p) ? "passt" : "passt nicht"}`), [treeC(nodes)]),
        wl("Zählen", `${good.length === 1 ? "Ein Pfad passt." : `${good.length} Pfade passen.`}`, [`Anzahl: ${good.length}`])]), hintRetry: `Beginne oben mit dem Pfad „${pathName(all[0], ", ")}“. Zähle, wie oft ${hitQ} darauf vorkommt.` },
      step(`Berechne P(${ev.text}).`, [treeC(nodes), ...probs],
        same ? `Ein passender Pfad hat die Faktoren ${good[0].map((x) => ft(x.p)).join(", ")}. Was rechnest du damit zuerst?` : `Berechne die ${good.length} Pfade einzeln mit der Pfadregel. Was machst du dann mit ihren Wahrscheinlichkeiten?`,
        same ? `${good.length} Pfade mit je ${good[0].map((x) => ft(x.p)).join(" · ")} = ${ft(one)}; ${good.length} · ${ft(one)} = ${ft(res)}`
          : `${good.map((p) => ft(pathP(p))).join(" + ")} = ${ft(res)}`,
        same ? [
          wl("Ein Pfad", `Entlang eines Pfades wird multipliziert. Alle ${good.length} passenden Pfade haben dieselben Faktoren, nur in anderer Reihenfolge, also dieselbe Wahrscheinlichkeit.`, [`${good[0].map((x) => ft(x.p)).join(" · ")} = ${ft(one)}`]),
          wl("Pfade addieren", "Das Ereignis tritt ein, wenn einer dieser Pfade eintritt: Die Pfadwahrscheinlichkeiten werden addiert. Gleiche Summanden fasst man zum Malnehmen zusammen.", [`${Array(good.length).fill(ft(one)).join(" + ")} = ${good.length} · ${ft(one)} = ${ft(res)}`]),
          wl("Ergebnis", `P(${ev.text}) = ${ft(res)}.`)] : [
          wl("Pfade berechnen", "Entlang jedes passenden Pfades wird multipliziert.", good.map((p) => `${pathName(p)}: ${p.map((x) => ft(x.p)).join(" · ")} = ${ft(pathP(p))}`)),
          wl("Pfade addieren", "Das Ereignis tritt ein, wenn einer dieser Pfade eintritt: Die Pfadwahrscheinlichkeiten werden addiert.", [`${good.map((p) => ft(pathP(p))).join(" + ")} = ${ft(res)}`]),
          wl("Ergebnis", `P(${ev.text}) = ${ft(res)}.`)]),
    ],
  };
});

// --- mstufig-teilbaum -------------------------------------------------------

const teilbaum = block("mstufig-teilbaum", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const v = pick(rng, [
      { ctx: "würfel", dev: "würfelt", times: [3, 4], hit: "6", miss: "keine 6", p: [1, 6] as Fr, ev: (k: number) => `jedes Mal eine 6 bei ${TIMES[k]} Würfeln` },
      { ctx: "münze", dev: "wirft eine Münze", times: [4, 5], hit: "Kopf", miss: "Zahl", p: [1, 2] as Fr, ev: (k: number) => `${TIMES[k]} Kopf` },
      { ctx: "tetraeder", dev: "wirft einen Tetraeder-Würfel (1 bis 4)", times: [3, 4], hit: "4", miss: "keine 4", p: [1, 4] as Fr, ev: (k: number) => `jedes Mal eine 4 bei ${TIMES[k]} Werfen` },
      { ctx: "glücksrad", dev: "dreht ein Glücksrad mit 5 gleichen Feldern (1 rot)", times: [3, 4], hit: "rot", miss: "nicht rot", p: [1, 5] as Fr, ev: (k: number) => `jedes Mal Rot bei ${TIMES[k]} Drehen` },
      { ctx: "würfel-nie", dev: "würfelt", times: [3, 4], hit: "keine 6", miss: "6", p: [5, 6] as Fr, ev: (k: number) => `keine einzige 6 bei ${TIMES[k]} Würfeln` },
    ]);
    const k = pick(rng, v.times);
    const target = Array.from({ length: k }, () => v.hit).join(", ");
    const others = shuffle(rng, range(0, k - 1)).slice(0, 3).map((pos) => Array.from({ length: k }, (_, i) => (i === pos ? v.miss : v.hit)).join(", "));
    const res = fpow(v.p, k);
    return {
      context: v.ctx, intro: [P(`${name} ${v.dev} ${TIMES[k]}.`)],
      steps: [step(`Welche Pfade brauchst du für „${v.ev(k)}“? Berechne dann die Wahrscheinlichkeit.`, [
        multiChoice(rng, [target], others),
        mline(["P = ", { fg: res, ...wf(fmul(v.p, [k, 1]), `Nicht ${TIMES[k]} addieren – entlang des Pfades wird multipliziert.`) }]),
      ], `Der Pfad „${target}“: Welche Wahrscheinlichkeit steht bei jedem der ${k} Durchgänge an „${v.hit}“?`,
      `Nur der Pfad ${target}: ${Array.from({ length: k }, () => ft(v.p)).join(" · ")} = ${ft(res)}`, [
        wl("Ereignis als Pfad", `„${v.ev(k)}“ bedeutet: bei jedem der ${k} Durchgänge kommt „${v.hit}“. Im ganzen Baum ist das nur ein Pfad. Alle anderen Pfade brauchst du nicht – du betrachtest nur diesen Teil des Baums (Teilbaum).`, [target]),
        wl("Äste ablesen", `Bei jedem Durchgang ist die Wahrscheinlichkeit für „${v.hit}“ gleich.`, [`P(${v.hit}) = ${ft(v.p)}`, `${k} Durchgänge → ${k} gleiche Faktoren`]),
        wl("Multiplizieren", "Entlang eines Pfades wird multipliziert. Nicht addieren: Das Ereignis verlangt, dass alle Durchgänge zugleich zutreffen.", [`${Array.from({ length: k }, () => ft(v.p)).join(" · ")} = ${ft(res)}`]),
        wl("Ergebnis", `P(${v.ev(k)}) = ${ft(res)}.`)])],
    };
  }
  if (level === 2) {
    const b = draw(() => binExperiment(rng, name), (x) => x.style === "frac");
    const all = paths(stageTree(3, () => [{ label: b.o[0], p: b.p }, { label: b.o[1], p: fcomp(b.p) }]));
    const names = all.map((p) => p.map((x) => x.label).join(", "));
    const k = pick(rng, [1, 2]);
    const good = all.filter((p) => p.filter((x) => x.label === b.o[0]).length === k);
    const res = fmul(pathP(good[0]), [3, 1]);
    const ev = `genau ${k === 1 ? "einmal" : "zweimal"} ${b.w}`;
    const bad = all.filter((p) => !good.includes(p));
    const choice = multiChoice(rng, good.map((p) => names[all.indexOf(p)]), sample(rng, bad, 3).map((p) => names[all.indexOf(p)]));
    return {
      context: b.ctx, intro: b.intro,
      steps: [step(`Wähle alle Ergebnisse, die zu „${ev}“ gehören. Berechne dann die Wahrscheinlichkeit.`, [
        choice,
        mline([`P(${tx(ev)}) = `, { fg: res, ...wf(pathP(good[0]), "Das ist nur ein Pfad – es gehören drei dazu.") }]),
      ], `Welche ${good.length} Pfade haben genau ${k === 1 ? "einmal" : "zweimal"} ${b.w}? Zähle sie in der Auswahl auf.`,
      `${good.map((p) => names[all.indexOf(p)]).join("; ")}: 3 · ${good[0].map((x) => ft(x.p)).join(" · ")} = ${ft(res)}`, [
        wl("Passende Pfade", `„${ev}“ bei drei Durchgängen: Auf diesen Pfaden kommt ${b.w} genau ${k === 1 ? "einmal" : "zweimal"} vor. Die anderen Pfade gehören nicht dazu und musst du nicht berechnen.`, good.map((p) => names[all.indexOf(p)])),
        wl("Ein Pfad", "Entlang eines Pfades wird multipliziert. Alle drei Pfade haben dieselben Faktoren, nur in anderer Reihenfolge, deshalb dieselbe Wahrscheinlichkeit.", [`${good[0].map((x) => ft(x.p)).join(" · ")} = ${ft(pathP(good[0]))}`]),
        wl("Pfade addieren", "Das Ereignis tritt ein, wenn einer der drei Pfade eintritt: Die Pfadwahrscheinlichkeiten werden addiert.", [`${Array(3).fill(ft(pathP(good[0]))).join(" + ")} = 3 · ${ft(pathP(good[0]))} = ${ft(res)}`]),
        wl("Ergebnis", `P(${ev}) = ${ft(res)}.`)])],
    };
  }
  const v = pick(rng, [
    { ctx: "würfel", dev: "würfelt", hit: "eine 6", p: [1, 6] as Fr, times: 3 },
    { ctx: "würfel", dev: "würfelt", hit: "eine 6", p: [1, 6] as Fr, times: 2 },
    { ctx: "münze", dev: "wirft eine Münze", hit: "Kopf", p: [1, 2] as Fr, times: 4 },
    { ctx: "tetraeder", dev: "wirft einen Tetraeder-Würfel (1 bis 4)", hit: "eine 4", p: [1, 4] as Fr, times: 3 },
    { ctx: "glücksrad", dev: "dreht ein Glücksrad mit 5 gleichen Feldern (2 grün)", hit: "Grün", p: [2, 5] as Fr, times: 3 },
    { ctx: "glücksrad", dev: "dreht ein Glücksrad mit 3 gleichen Feldern (1 gelb)", hit: "Gelb", p: [1, 3] as Fr, times: 3 },
  ]);
  const k = v.times;
  const q = fcomp(v.p);
  const most = rng() < 0.5;
  const ev = most ? (/^eine? /.test(v.hit) ? `mindestens ${v.hit}` : `mindestens einmal ${v.hit}`) : `höchstens ${TIMES[k - 1]} ${v.hit}`;
  const compl = most ? `kein Mal ${v.hit}` : `jedes Mal ${v.hit}`;
  const single = most ? `jedes Mal ${v.hit}` : `kein Mal ${v.hit}`;
  const pc = most ? fpow(q, k) : fpow(v.p, k);
  const res = fcomp(pc);
  const pathsNeeded = 2 ** k - 1;
  const right = `Über das Gegenereignis „${compl}“: 1 minus seine Wahrscheinlichkeit`;
  const ways = shuffle(rng, [right, `Alle ${pathsNeeded} Pfade von „${ev}“ addieren`, `Nur den Pfad „${single}“ berechnen`, `Die Einzelwahrscheinlichkeit ${TIMES[k]} addieren`]);
  return {
    context: v.ctx, intro: [P(`${name} ${v.dev} ${TIMES[k]}. Gesucht ist P(${ev}).`)],
    steps: [
      step("Welcher Weg ist am geschicktesten?", [
        { t: "choice", options: ways, answer: [ways.indexOf(right)], mistakes: [
          { option: ways.findIndex((w) => w.startsWith("Alle")), message: `Das geht, ist aber mühsam: ${pathsNeeded} Pfade. Das Gegenereignis hat nur einen Pfad.` },
          { option: ways.findIndex((w) => w.startsWith("Nur")), message: "Das ist nur einer der passenden Pfade." },
          { option: ways.findIndex((w) => w.startsWith("Die Einzel")), message: "Wahrscheinlichkeiten entlang eines Pfades werden multipliziert, nicht addiert." },
        ] },
      ], `Bei ${k} Durchgängen: Wie viele Pfade gehören zu „${ev}“? Wie viele zum Gegenteil?`, `„${ev}“ hat ${pathsNeeded} Pfade, das Gegenereignis „${compl}“ nur einen.`, [
        wl("Ereignis", `„${ev}“ bei ${k} Durchgängen trifft auf fast alle Pfade zu: Das sind ${pathsNeeded} von ${2 ** k} Pfaden. Alle zu berechnen und zu addieren wäre sehr mühsam.`, [`${2 ** k} Pfade insgesamt`, `${pathsNeeded} Pfade zum Ereignis`]),
        wl("Gegenereignis", `Das Gegenteil ist „${compl}“. Dazu gehört genau ein Pfad: Er ist schnell berechnet.`, [`1 Pfad zum Gegenereignis`]),
        wl("Entscheidung", `Darum rechnet man über das Gegenereignis: Die Wahrscheinlichkeiten von Ereignis und Gegenereignis ergeben zusammen 1.`, [`P(${ev}) = 1 − P(${compl})`])]),
      step(`Berechne P(${ev}) über das Gegenereignis.`, [
        mline([`P(${tx(ev)}) = 1 - `, { fg: pc, ...wf(most ? q : v.p, `„${compl}“ gilt für alle ${k} Durchgänge: ${TIMES[k]} multiplizieren.`) }, " = ", { fg: res }]),
      ], `Das Gegenereignis „${compl}“ ist 1 einziger Pfad. Was folgt daraus für P(${ev})?`,
      `P(${compl}) = ${Array.from({ length: k }, () => ft(most ? q : v.p)).join(" · ")} = ${ft(pc)}; 1 − ${ft(pc)} = ${ft(res)}`, [
        wl("Gegenereignis aufschreiben", `Das Gegenteil von „${ev}“ ist „${compl}“. Dazu gehört nur ein Pfad.`, [`P(${ev}) = 1 − P(${compl})`]),
        wl("Pfad berechnen", `Auf diesem Pfad kommt bei allen ${k} Durchgängen dasselbe Ergebnis vor. Die Wahrscheinlichkeit pro Durchgang ist ${ft(most ? q : v.p)}; entlang des Pfades wird multipliziert.`, [`${Array.from({ length: k }, () => ft(most ? q : v.p)).join(" · ")} = ${ft(pc)}`]),
        wl("Von 1 abziehen", "Ereignis und Gegenereignis ergeben zusammen 1.", [`1 − ${ft(pc)} = ${ft(res)}`]),
        wl("Ergebnis", `P(${ev}) = ${ft(res)}.`)]),
    ],
  };
});

// --- mstufig-gegenereignis --------------------------------------------------

interface GeCtx { ctx: string; intro: (n: string, k: number) => string; hit: string; p: Fr; style: PStyle }
const TIMES_N = (k: number) => (k === 2 ? "zweimal" : "dreimal");
const both = (k: number) => (k === 2 ? "beiden Durchgängen" : `allen ${k} Durchgängen`);
/** Kontexte für „mindestens einmal“ mit veränderlichen Zahlen */
function geCtx(rng: Rng): GeCtx {
  const kind = pick(rng, ["würfel", "münze", "tetraeder", "glücksrad", "urne", "freiwurf", "torwand", "regen", "bus"] as const);
  switch (kind) {
    case "würfel": { const z = randInt(rng, 1, 6); return { ctx: kind, intro: (n, k) => `${n} würfelt ${TIMES_N(k)} mit einem Spielwürfel.`, hit: `eine ${z}`, p: [1, 6], style: "frac" }; }
    case "münze": { const s = pick(rng, ["Kopf", "Zahl"]); return { ctx: kind, intro: (n, k) => `${n} wirft eine Münze ${TIMES_N(k)}.`, hit: s, p: [1, 2], style: "frac" }; }
    case "tetraeder": { const z = randInt(rng, 1, 4); return { ctx: kind, intro: (n, k) => `${n} wirft einen Tetraeder-Würfel (1 bis 4) ${TIMES_N(k)}.`, hit: `eine ${z}`, p: [1, 4], style: "frac" }; }
    case "glücksrad": {
      const nF = randInt(rng, 4, 10), a = randInt(rng, 1, nF - 1), col = pick(rng, ["blau", "grün", "gelb", "rot"]);
      return { ctx: kind, intro: (n, k) => `${n} dreht ${TIMES_N(k)} ein Glücksrad mit ${nF} gleich großen Feldern, ${a === 1 ? "eins" : a} davon ${col}.`, hit: cap(col), p: fr(a, nF), style: "frac" };
    }
    case "urne": {
      const r = randInt(rng, 1, 4), w = randInt(rng, 1, 4);
      return { ctx: kind, intro: (n, k) => `In einem Beutel sind ${r === 1 ? "eine rote Kugel" : `${r} rote Kugeln`} und ${w === 1 ? "eine weiße Kugel" : `${w} weiße Kugeln`}. ${n} zieht ${TIMES_N(k)} mit Zurücklegen.`, hit: "Rot", p: fr(r, r + w), style: "frac" };
    }
    case "freiwurf": { const q = pick(rng, [0.5, 0.6, 0.7, 0.8]); return { ctx: kind, intro: (n, k) => `${n} trifft einen Freiwurf mit der Wahrscheinlichkeit ${fmt(q)} und wirft ${TIMES_N(k)}.`, hit: "ein Treffer", p: dfr(q), style: "dec" }; }
    case "torwand": { const q = pick(rng, [0.1, 0.2, 0.3, 0.4]); return { ctx: kind, intro: (n, k) => `${n} trifft die Torwand mit der Wahrscheinlichkeit ${fmt(q)} und schießt ${TIMES_N(k)}.`, hit: "ein Treffer", p: dfr(q), style: "dec" }; }
    case "regen": { const q = pick(rng, [0.1, 0.2, 0.3, 0.4]); return { ctx: kind, intro: (_, k) => `An jedem Ferientag regnet es mit der Wahrscheinlichkeit ${fmt(q)}. Betrachtet werden ${k === 2 ? "zwei" : "drei"} Tage.`, hit: "Regen", p: dfr(q), style: "dec" }; }
    default: { const q = pick(rng, [0.1, 0.2, 0.3]); return { ctx: kind, intro: (n, k) => `Der Bus von ${n} ist mit der Wahrscheinlichkeit ${fmt(q)} verspätet. Betrachtet werden ${k === 2 ? "zwei" : "drei"} Schultage.`, hit: "eine Verspätung", p: dfr(q), style: "dec" }; }
  }
}
interface Lose3 { ctx: string; unit: string; hit: string; p: number; text: string }
/** Kontexte für „wie oft mindestens?“ – p aus einer kleinen Auswahl */
function lose3(rng: Rng): Lose3 {
  const kind = pick(rng, ["würfel", "tetraeder", "oktaeder", "torwand", "los", "elfmeter", "rad", "dreier"] as const);
  const q = (x: number) => fmt(x);
  switch (kind) {
    case "würfel": return { ctx: kind, unit: "Würfe", hit: "eine 6", p: 1 / 6, text: "Wie oft muss man mindestens würfeln, damit die Wahrscheinlichkeit für mindestens eine 6" };
    case "tetraeder": return { ctx: kind, unit: "Würfe", hit: "eine 4", p: 1 / 4, text: "Wie oft muss man einen Tetraeder-Würfel (1 bis 4) mindestens werfen, damit die Wahrscheinlichkeit für mindestens eine 4" };
    case "oktaeder": return { ctx: kind, unit: "Würfe", hit: "eine 8", p: 1 / 8, text: "Wie oft muss man einen Oktaeder-Würfel (1 bis 8) mindestens werfen, damit die Wahrscheinlichkeit für mindestens eine 8" };
    case "torwand": { const p = pick(rng, [0.2, 0.3, 0.4]); return { ctx: kind, unit: "Schüsse", hit: "ein Treffer", p, text: `Die Torwand wird bei jedem Schuss mit der Wahrscheinlichkeit ${q(p)} getroffen. Wie oft muss man mindestens schießen, damit die Wahrscheinlichkeit für mindestens einen Treffer` }; }
    case "los": { const k = pick(rng, [4, 5, 10]); return { ctx: kind, unit: "Lose", hit: "ein Gewinn", p: 1 / k, text: `In einer großen Lostrommel mit sehr vielen Losen gewinnt jedes ${k === 4 ? "vierte" : k === 5 ? "fünfte" : "zehnte"} Los. Wie viele Lose muss man mindestens ziehen, damit die Wahrscheinlichkeit für mindestens einen Gewinn` }; }
    case "elfmeter": { const p = pick(rng, [0.2, 0.25, 0.3]); return { ctx: kind, unit: "Elfmeter", hit: "ein gehaltener Elfmeter", p, text: `Ein Torwart hält jeden Elfmeter mit der Wahrscheinlichkeit ${q(p)}. Wie viele Elfmeter müssen mindestens auf ihn geschossen werden, damit die Wahrscheinlichkeit für mindestens einen gehaltenen` }; }
    case "rad": { const k = pick(rng, [5, 6, 8, 10]); return { ctx: kind, unit: "Drehungen", hit: "ein Hauptgewinn", p: 1 / k, text: `Ein Glücksrad hat ${k} gleich große Felder, eins davon ist der Hauptgewinn. Wie oft muss man mindestens drehen, damit die Wahrscheinlichkeit für mindestens einen Hauptgewinn` }; }
    default: { const p = pick(rng, [0.3, 0.35, 0.4]); return { ctx: kind, unit: "Würfe", hit: "ein Treffer", p, text: `Beim Basketball trifft ein Dreierwurf mit der Wahrscheinlichkeit ${q(p)}. Wie oft muss man mindestens werfen, damit die Wahrscheinlichkeit für mindestens einen Treffer` }; }
  }
}

const gegenereignis = block("mstufig-gegenereignis", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level <= 2) {
    const k = level === 1 ? 2 : 3;
    const c = geCtx(rng);
    const q = fcomp(c.p);
    const never = fpow(q, k);
    const res = fcomp(never);
    const atLeast = /^eine? /.test(c.hit) ? `mindestens ${c.hit}` : `mindestens einmal ${c.hit}`;
    const lhs = `P(${tx(atLeast)}) = 1 - `;
    const oneMsg = `„Kein Mal“ heißt: bei ${both(k)} nicht – multipliziere für jeden Durchgang.`;
    const allMsg = `Das ist P(jedes Mal ${c.hit}). Gebraucht wird P(kein Mal).`;
    const lin = fmul(c.p, [k, 1]);
    const addMsg = "So werden Einzelwahrscheinlichkeiten addiert. Rechne über das Gegenereignis: 1 − P(kein Mal).";
    const linOk = fval(lin) <= 1 && !feq(lin, res);
    const content = c.style === "frac"
      ? mline([lhs, { fg: never, ...wfs(wf(q, oneMsg), wf(fpow(c.p, k), allMsg)) }, " = ", { fg: res, ...(linOk ? wfLoose(lin, addMsg) : {}) }])
      : mline([lhs, dgap(fval(never), { mistakes: [mistake(Math.round(fval(q) * 1e6) / 1e6, oneMsg), mistake(Math.round(fval(fpow(c.p, k)) * 1e6) / 1e6, allMsg)] }), " = ", dgap(fval(res), { mistakes: linOk ? [mistake(Math.round(fval(lin) * 1e6) / 1e6, addMsg)] : [] })]);
    const sh = (f: Fr) => (c.style === "dec" ? dt(f) : ft(f));
    const steps = [step(`Berechne P(${atLeast}) mit dem Gegenereignis.`, [content],
      `Bei ${k} Durchgängen: Wie viele Pfade gehören zu „${atLeast}“? Wie viele zum Gegenteil?`,
      `P(kein Mal) = ${Array.from({ length: k }, () => sh(q)).join(" · ")} = ${sh(never)}; 1 − ${sh(never)} = ${sh(res)}`, [
        wl("Gegenereignis", `Das Gegenteil von „${atLeast}“ ist „kein Mal ${c.hit}“. Dazu gehört nur ein einziger Pfad: bei allen ${k} Durchgängen tritt es nicht ein. Den berechnest du und ziehst ihn von 1 ab.`),
        wl("Ein Durchgang", `Die Wahrscheinlichkeit, dass es bei einem Durchgang nicht eintritt, ist 1 minus die Wahrscheinlichkeit, dass es eintritt (${sh(c.p)}).`, [`1 − ${sh(c.p)} = ${sh(q)}`]),
        wl("Pfad „kein Mal“", `Entlang des Pfades wird multipliziert: ${k} gleiche Faktoren.`, [`${Array.from({ length: k }, () => sh(q)).join(" · ")} = ${sh(never)}`]),
        wl("Von 1 abziehen", "Ereignis und Gegenereignis ergeben zusammen 1.", [`1 − ${sh(never)} = ${sh(res)}`]),
        wl("Ergebnis", `${atLeast}: ${sh(res)}.`)])];
    if (level === 2) {
      const pathsNeeded = 2 ** k - 1;
      const right = `Über das Gegenereignis „kein Mal ${c.hit}“: 1 minus seine Wahrscheinlichkeit`;
      const ways = shuffle(rng, [
        right,
        `Alle ${pathsNeeded} Pfade von „${atLeast}“ addieren`,
        `Nur den Pfad „jedes Mal ${c.hit}“ berechnen`,
        `Die Einzelwahrscheinlichkeit ${TIMES[k]} addieren`,
      ]);
      const choice: Content = { t: "choice", options: ways, answer: [ways.indexOf(right)], mistakes: [
        { option: ways.findIndex((w) => w.startsWith("Alle")), message: `Das geht, ist aber mühsam: ${pathsNeeded} Pfade. Das Gegenereignis hat nur einen Pfad.` },
        { option: ways.findIndex((w) => w.startsWith("Nur")), message: `Das ist nur einer der vielen passenden Pfade – das Ereignis umfasst ${pathsNeeded} Pfade.` },
        { option: ways.findIndex((w) => w.startsWith("Die Einzel")), message: "Einzelwahrscheinlichkeiten werden nicht addiert – nutze das Gegenereignis." },
      ] };
      steps.unshift(step("Welcher Weg ist am geschicktesten?", [choice], `Bei 3 Durchgängen: Wie viele Pfade gehören zu „${atLeast}“? Wie viele zum Gegenteil?`, `„${atLeast}“ hat ${pathsNeeded} Pfade, das Gegenereignis „kein Mal ${c.hit}“ nur einen.`, [
        wl("Pfade zählen", `Bei ${k} Durchgängen hat der Baum ${2 ** k} Pfade. „${atLeast}“ trifft auf ${pathsNeeded} davon zu – alle bis auf einen.`, [`${2 ** k} Pfade insgesamt`, `${pathsNeeded} Pfade zum Ereignis`]),
        wl("Gegenereignis", `Das Gegenteil ist „kein Mal ${c.hit}“. Dazu gehört genau ein Pfad, der schnell zu berechnen ist.`, ["1 Pfad zum Gegenereignis"]),
        wl("Entscheidung", "Ereignis und Gegenereignis ergeben zusammen 1. Darum rechnest du 1 minus die Wahrscheinlichkeit des Gegenereignisses.", [`P(${atLeast}) = 1 − P(kein Mal ${c.hit})`])]));
    }
    return {
      context: c.ctx, intro: [P(c.intro(name, k))],
      steps,
    };
  }
  const { c, t, n } = draw(() => {
    const c = lose3(rng);
    const t = pick(rng, [0.5, 0.6, 0.75, 0.8, 0.9, 0.95]);
    let n = 1;
    while (1 - (1 - c.p) ** n <= t) n++;
    return { c, t, n };
  }, (x) => x.n <= 25 && x.n >= 2);
  const q = 1 - c.p;
  const pn = 1 - q ** n;
  const linear = Math.ceil(t / c.p);
  const pct1 = Math.round(c.p * 1000) / 10;
  return {
    context: c.ctx, intro: [P(`${c.text} über ${fmt(t * 100)} % liegt?`)],
    steps: [{ ...step("Gib die kleinste Anzahl an und die Wahrscheinlichkeit dafür (auf Zehntel-Prozent).", [
      P("mindestens ", num(n, { unit: c.unit, mistakes: [mistake(n - 1, `Bei ${n - 1} Durchgängen sind es erst ${fmt(Math.round((1 - q ** (n - 1)) * 1000) / 10)} % – noch nicht über ${fmt(t * 100)} %.`), ...(linear !== n ? [mistake(linear, "Wahrscheinlichkeiten darf man nicht einfach addieren. Rechne mit 1 − P(kein Mal).")] : [])] }), ""),
      P(`P(mindestens ${c.hit}) ≈ `, num(Math.round(pn * 1e8) / 1e6, { decimal: true, round: 1, unit: "%", width: 5 })),
    ], `Rechne für n = 1 und n = 2. Wie viele ${c.unit} fehlen dann noch bis über ${fmt(t * 100)} %?`,
    `n = ${n - 1}: 1 − ${fmt(Math.round(q * 1e4) / 1e4)}^${n - 1} ≈ ${fmt(Math.round((1 - q ** (n - 1)) * 1000) / 10)} %; n = ${n}: 1 − ${fmt(Math.round(q * 1e4) / 1e4)}^${n} ≈ ${fmt(Math.round(pn * 1000) / 10)} %`, [
      wl("Gegenereignis", `Das Gegenteil von „mindestens einmal ${c.hit}“ ist „kein Mal ${c.hit}“. Bei einem Durchgang tritt ${c.hit} nicht ein mit ${fmt(Math.round(q * 1e4) / 1e4)}. Bei n Durchgängen gilt: Entlang dieses einen Pfades wird n-mal multipliziert.`, [`P(kein Mal) = ${fmt(Math.round(q * 1e4) / 1e4)}^n`, `P(mindestens einmal) = 1 − ${fmt(Math.round(q * 1e4) / 1e4)}^n`]),
      wl("Probieren", `Jetzt probierst du mit dem Taschenrechner, ab welchem n die Wahrscheinlichkeit über ${fmt(t * 100)} % liegt. Beginne bei n = 1 und erhöhe n schrittweise.`, range(Math.max(1, n - 2), n).map((i) => `n = ${i}: 1 − ${fmt(Math.round(q * 1e4) / 1e4)}^${i} ≈ ${fmt(Math.round((1 - q ** i) * 1000) / 10)} %${1 - q ** i > t ? " – über " + fmt(t * 100) + " %" : " – noch nicht genug"}`)),
      wl("Ergebnis", `Erst bei n = ${n} liegt die Wahrscheinlichkeit über ${fmt(t * 100)} % (${fmt(Math.round(pn * 1000) / 10)} %). Du brauchst also mindestens ${n} ${c.unit}.`)]), hintRetry: n > 2 ? `Bei n = 1 sind es ${fmt(pct1)} %. Rechne für n = 2 mit 1 − ${fmt(Math.round(q * 1e4) / 1e4)}².` : `Bei n = 1 sind es ${fmt(pct1)} %. Prüfe, ob der nächste Durchgang schon über ${fmt(t * 100)} % liegt.` }],
  };
});

// --- mstufig-reihenfolge ----------------------------------------------------

const RF: { ctx: string; intro: (n: string, k: number) => string; what: string }[] = [
  { ctx: "jahreszahlen", intro: (n, k) => `${n} soll ${k} Erfindungen nach ihrem Alter ordnen, weiß es aber nicht und rät.`, what: "die richtige Reihenfolge" },
  { ctx: "tiere", intro: (n, k) => `${n} soll ${k} Tiere nach ihrem Gewicht ordnen und rät einfach.`, what: "die richtige Reihenfolge" },
  { ctx: "babyfotos", intro: (n, k) => `Bei der Abschlussfeier sollen ${k} Babyfotos ${k} Lehrkräften zugeordnet werden. ${n} rät.`, what: "die richtige Zuordnung" },
  { ctx: "städte", intro: (n, k) => `${n} soll ${k} Städte in Niedersachsen nach ihrer Einwohnerzahl ordnen und rät.`, what: "die richtige Reihenfolge" },
  { ctx: "songs", intro: (n, k) => `${n} soll die ${k} Lieder eines Albums in der richtigen Reihenfolge nennen und rät.`, what: "die richtige Reihenfolge" },
  { ctx: "rennen", intro: (n, k) => `${n} tippt vor einem Rennen mit ${k} Booten die Reihenfolge im Ziel – ohne Ahnung, also zufällig.`, what: "die richtige Reihenfolge" },
  { ctx: "lesekarten", intro: (n, k) => `${n} soll ${k} Textkarten zu einer Geschichte ordnen, hat den Text aber nicht gelesen und rät.`, what: "die richtige Reihenfolge" },
];

const reihenfolge = block("mstufig-reihenfolge", (level, rng) => {
  const name = pick(rng, NAMES);
  const c = pick(rng, RF);
  if (level <= 2) {
    const k = level === 1 ? randInt(rng, 3, 4) : randInt(rng, 5, 6);
    const total = factorial(k);
    const content: Content[] = [];
    if (level === 1) {
      const parts: Inline[] = ["Anzahl der Reihenfolgen: "];
      range(1, k).reverse().forEach((f, i) => { if (i) parts.push(" · "); parts.push(num(f, i ? { mistakes: [mistake(f + 1, "Ein Platz ist schon vergeben – eine Möglichkeit weniger.")] } : {})); });
      parts.push(" = ", num(total, { mistakes: [mistake(k * k, "Jedes kommt nur einmal vor – auf jeder Stufe eine Möglichkeit weniger."), mistake(k ** k, "Jedes kommt nur einmal vor – auf jeder Stufe eine Möglichkeit weniger.")] }));
      content.push(P(...parts));
    }
    else content.push(P("Anzahl der Reihenfolgen: ", num(total, { width: 4, mistakes: [mistake(k ** k, "Jedes kommt nur einmal vor – auf jeder Stufe eine Möglichkeit weniger."), mistake((k * (k + 1)) / 2, "Du hast addiert. " + PROD_RULE)] })));
    return {
      context: c.ctx, intro: [P(c.intro(name, k))],
      steps: [
        { ...step("Wie viele Reihenfolgen gibt es?", content, `Für den ersten Platz gibt es ${k} Möglichkeiten. Wie viele bleiben für den zweiten?`, `${range(1, k).reverse().join(" · ")} = ${total}`, [
          wl("Erster Platz", `Für den ersten Platz kommt jedes der ${k} Dinge infrage.`, [`${k} Möglichkeiten`]),
          wl("Weitere Plätze", `Was schon einen Platz hat, kommt nicht noch einmal vor. Für jeden weiteren Platz gibt es eine Möglichkeit weniger.`, [`${range(1, k).reverse().join(", ")} Möglichkeiten`]),
          wl("Multiplizieren", "Zu jeder Wahl passen alle Wahlen der nächsten Stufe: Die Anzahlen werden multipliziert.", [`${range(1, k).reverse().join(" · ")} = ${total}`]),
          wl("Ergebnis", `Es gibt ${total} verschiedene Reihenfolgen.`)]), hintRetry: level === 1 ? `Der zweite Platz hat eine Möglichkeit weniger. Was ergibt ${k} mal die Anzahl für den zweiten Platz?` : `Für den zweiten Platz bleiben ${k - 1} Möglichkeiten. Was ergibt ${k} · ${k - 1}?` },
        step(`Wie wahrscheinlich ist es, ${c.what} zu raten?`, [
          mline([`P(${tx(c.what)}) = `, { fg: [1, total], ...wf([1, k], "Das wäre nur die Wahrscheinlichkeit, den ersten Platz richtig zu raten.") }]),
        ], "Jede Reihenfolge ist gleich wahrscheinlich, genau 1 davon stimmt. Wie groß ist die Wahrscheinlichkeit?", `Nur eine von ${total} ist richtig: P = 1/${total}`, [
          wl("Günstige und mögliche", `Beim Raten ist jede der ${total} Reihenfolgen gleich wahrscheinlich. Nur eine davon ist ${c.what === "die richtige Zuordnung" ? "die richtige Zuordnung" : "die richtige Reihenfolge"}.`, [`günstig: 1`, `möglich: ${total}`]),
          wl("Wahrscheinlichkeit", "Wahrscheinlichkeit = günstige Möglichkeiten geteilt durch alle Möglichkeiten. Die Zahl der Möglichkeiten hast du im Schritt davor berechnet.", [`P = 1/${total}`]),
          wl("Ergebnis", `Die Wahrscheinlichkeit, ${c.what} zu raten, ist 1/${total}.`)]),
      ],
    };
  }
  const k = randInt(rng, 5, 8);
  const res: Fr = [1, k * (k - 1)];
  const ctx2 = pick(rng, [
    { ctx: "rennen", text: `Bei einem Rennen starten ${k} Boote. ${name} tippt zufällig, welches Erster und welches Zweiter wird.` },
    { ctx: "wettbewerb", text: `Beim Plakatwettbewerb sind ${k} Plakate in der Endrunde. ${name} rät, welches Platz 1 und welches Platz 2 bekommt.` },
    { ctx: "sportfest", text: `Beim Sportfest laufen ${k} Kinder im Finale. ${name} tippt zufällig auf den Sieger und den Zweiten.` },
    { ctx: "quiz", text: `Bei einer Quizfrage sollen ${k} Ereignisse nach der Zeit geordnet werden. ${name} rät, nur die ersten beiden Plätze zählen.` },
  ]);
  return {
    context: ctx2.ctx, intro: [P(ctx2.text)],
    steps: [{ ...step("Wie wahrscheinlich ist es, dass die ersten beiden Plätze richtig sind?", [
      mline(["P = ", { fg: [1, k], ...wf([2, k], "Platz 1 und Platz 2 müssen beide stimmen – multiplizieren, nicht addieren.") }, " \\cdot ", { fg: [1, k - 1], ...wf([1, k], "Für Platz 2 kommt einer weniger infrage.") }, " = ", { fg: res, ...wfs(wf([1, k * k], "Für Platz 2 kommt einer weniger infrage."), wf([1, factorial(k)], "Gefragt sind nur die ersten beiden Plätze, nicht die ganze Reihenfolge.")) }]),
    ], `Für Platz 1 kommen ${k} infrage. Wie viele bleiben für Platz 2?`,
    `1/${k} · 1/${k - 1} = 1/${k * (k - 1)}`, [
      wl("Platz 1", `Beim zufälligen Tippen ist jedes der ${k} gleich wahrscheinlich. Die Wahrscheinlichkeit, dass Platz 1 stimmt, ist 1 von ${k}.`, [`P(Platz 1 richtig) = 1/${k}`]),
      wl("Platz 2", `Ist Platz 1 richtig, bleiben noch ${k - 1} zur Auswahl. Dann stimmt Platz 2 mit der Wahrscheinlichkeit 1 von ${k - 1}.`, [`P(Platz 2 richtig) = 1/${k - 1}`]),
      wl("Multiplizieren", "Beide Plätze müssen stimmen, und zwar nacheinander. Entlang des Pfades wird multipliziert.", [`1/${k} · 1/${k - 1} = 1/${k * (k - 1)}`]),
      wl("Ergebnis", `Die Wahrscheinlichkeit ist 1/${k * (k - 1)}.`)]), hintRetry: `Für Platz 1 ist die Wahrscheinlichkeit 1/${k}, für Platz 2 bleiben ${k - 1} Möglichkeiten, also 1/${k - 1}. Multipliziere beide Wahrscheinlichkeiten.` }],
  };
});

// ===========================================================================
// Streifzug: Bananensuche
// ===========================================================================

const BANANA_RULE = "Beim Spiel „Bananensuche“ liegen Bananen auf Inseln mit den Nummern 0, 1, 2, … Man würfelt mit zwei Würfeln und bildet die Differenz der Augenzahlen (größere minus kleinere). Von der Insel mit dieser Nummer darf man eine Banane nehmen.";

interface Die { name: string; pl: string; faces: number[] }
const D6: Die = { name: "Spielwürfel", pl: "Spielwürfeln", faces: [1, 2, 3, 4, 5, 6] };
const D4: Die = { name: "Tetraeder-Würfel (1 bis 4)", pl: "Tetraeder-Würfeln (1 bis 4)", faces: [1, 2, 3, 4] };
const special = (f: number[]): Die => ({ name: `Würfel mit den Augen ${f.join(", ")}`, pl: `Würfeln mit den Augen ${f.join(", ")}`, faces: f });
const SPECIAL: Die[] = [
  D4, D6,
  special([1, 1, 2, 2, 3, 3]), special([4, 4, 5, 5, 6, 6]), special([2, 2, 4, 4, 6, 6]), special([1, 1, 1, 6, 6, 6]), special([1, 1, 1, 2, 2, 2]),
];
const diffCounts = (a: Die, b: Die, op: "diff" | "sum" = "diff") => {
  const m = new Map<number, number>();
  for (const x of a.faces) for (const y of b.faces) { const v = op === "diff" ? Math.abs(x - y) : x + y; m.set(v, (m.get(v) ?? 0) + 1); }
  return m;
};

/** Paare (Würfel 1 und Würfel 2) mit Differenz bzw. Summe d, als Text */
function pairsWith(a: Die, b: Die, op: "diff" | "sum", d: number): string {
  const m = new Map<string, number>();
  for (const x of a.faces) for (const y of b.faces) if ((op === "diff" ? Math.abs(x - y) : x + y) === d) m.set(`${x}|${y}`, (m.get(`${x}|${y}`) ?? 0) + 1);
  return [...m].map(([k, c]) => (c > 1 ? `${k} (${c}-mal)` : k)).join(", ");
}

/** Ergebnistabelle mit Lücken */
function resultTable(rng: Rng, a: Die, b: Die, op: "diff" | "sum", gapCount: number): Content {
  return resultTableAt(a, b, op, new Set(pickIdx(rng, a.faces.length * b.faces.length, gapCount)));
}
function resultTableAt(a: Die, b: Die, op: "diff" | "sum", gaps: Set<number>): Content {
  return {
    t: "table", rowHeads: true,
    head: [[op === "diff" ? "Differenz" : "Summe"], ...b.faces.map((f) => [String(f)] as Inline[])],
    rows: a.faces.map((x, i) => [[String(x)], ...b.faces.map((y, j): Inline[] => {
      const v = op === "diff" ? Math.abs(x - y) : x + y;
      const idx = i * b.faces.length + j;
      return gaps.has(idx) ? [num(v)] : [String(v)];
    })]),
  };
}

const bananenDiff = block("bananen-differenzen", (level, rng) => {
  const op = level === 3 ? "sum" : "diff";
  const counts = diffCounts(D6, D6, op);
  const values = [...counts.keys()].sort((a, b) => a - b);
  const intro = [P(level === 3 ? "Beim Bananenspiel wird eine Variante getestet: Statt der Differenz zählt die Augensumme der beiden Spielwürfel." : BANANA_RULE + " Gewürfelt wird mit zwei Spielwürfeln.")];
  const table = resultTable(rng, D6, D6, op, level === 1 ? randInt(rng, 5, 7) : randInt(rng, 9, 12));
  const word = op === "diff" ? "Differenz" : "Summe";
  if (level === 1) {
    const d = pick(rng, values);
    return {
      context: "würfel", intro,
      steps: [{ ...step(`Ergänze die Tabelle. Wie oft kommt die ${word} ${d} vor?`, [
        table,
        P(`Die ${word} ${d} kommt `, num(counts.get(d)!, { mistakes: [mistake(1, "Zähle in der ganzen Tabelle – die Differenz kommt öfter vor.")] }), "-mal vor."),
      ], `Bilde in jedem Feld die Differenz: größere Augenzahl minus kleinere. Wie oft ergibt sich ${d}?`,
      `Die ${word} ${d} steht ${counts.get(d)}-mal in der Tabelle.`, [
        wl("Differenz bilden", "Jedes Feld gehört zu einem Paar aus Zeilen- und Spaltenzahl. Du bildest die Differenz: immer die größere Augenzahl minus die kleinere, damit nichts Negatives entsteht.", ["Zeile 4, Spalte 1: 4 − 1 = 3", "Zeile 2, Spalte 5: 5 − 2 = 3", "gleiche Zahlen: 3 − 3 = 0"], [resultTableAt(D6, D6, op, new Set())]),
        wl(`Die ${word} ${d} zählen`, `Suche in der ganzen Tabelle alle Felder mit der ${word} ${d}. Alle Paare, die das ergeben (Würfel 1 | Würfel 2):`, [pairsWith(D6, D6, op, d), `Anzahl: ${counts.get(d)}`]),
        wl("Ergebnis", `Die ${word} ${d} kommt ${counts.get(d)}-mal vor.`)]), hintRetry: `Zeile 6, Spalte ${6 - d}: Rechne 6 − ${6 - d}. Solche Felder zählst du.` }],
    };
  }
  const ds = sample(rng, values, 2).sort((a, b) => a - b);
  return {
    context: "würfel", intro,
    steps: [{ ...step("Ergänze die Tabelle.", [table], op === "diff" ? "Bilde in jedem Feld größere minus kleinere Augenzahl. Bei gleichen Augen ist das Ergebnis 0." : "Addiere in jedem Feld Zeilen- und Spaltenkopf. Zeile 1 und Spalte 1 ergeben 2.", "Die Tabelle enthält alle 36 Paare.", [
      wl(op === "diff" ? "Differenz bilden" : "Summe bilden", op === "diff" ? "Jedes Feld gehört zu einem Paar aus Zeilen- und Spaltenzahl. Du bildest die Differenz: immer die größere Augenzahl minus die kleinere." : "Jedes Feld gehört zu einem Paar aus Zeilen- und Spaltenzahl. Du addierst beide Augenzahlen.", op === "diff" ? ["Zeile 4, Spalte 1: 4 − 1 = 3", "gleiche Zahlen: 3 − 3 = 0"] : ["Zeile 4, Spalte 1: 4 + 1 = 5", "Zeile 6, Spalte 6: 6 + 6 = 12"]),
      wl("Tabelle füllen", "So füllst du alle leeren Felder. Die ganze Tabelle hat 6 · 6 = 36 Felder – alle 36 Paare kommen vor.", undefined, [resultTableAt(D6, D6, op, new Set())])]), hintRetry: op === "diff" ? `Zeile 6, Spalte 2: Rechne 6 − 2. So bildest du jedes Feld.` : `Zeile 6, Spalte 2: Rechne 6 + 2. So bildest du jedes Feld.` },
      step("Gib die Wahrscheinlichkeiten an.", [
      resultTableAt(D6, D6, op, new Set()),
      ...ds.map((d) => mline([`P(${tx(`${word} ${d}`)}) = `, { fg: fr(counts.get(d)!, 36), ...wfs(wf([counts.get(d)!, 6], "Es gibt 36 gleich wahrscheinliche Felder, nicht 6."), wf([1, values.length], `Die ${values.length} ${word === "Differenz" ? "Differenzen" : "Summen"} sind nicht gleich wahrscheinlich.`)) }])),
    ], `Wie viele Felder haben die ${word} ${ds[0]}? Durch welche Zahl teilst du?`,
    ds.map((d) => `${word} ${d}: ${counts.get(d)}/36${ft(fr(counts.get(d)!, 36)) !== `${counts.get(d)}/36` ? ` = ${ft(fr(counts.get(d)!, 36))}` : ""}`).join("; "), [
      wl("Alle Möglichkeiten", "Jedes der 36 Felder ist gleich wahrscheinlich, denn jede Augenzahl des einen Würfels trifft mit jeder des anderen zusammen. Der Nenner ist also 36.", ["6 · 6 = 36"], [resultTableAt(D6, D6, op, new Set())]),
      ...ds.map((d) => wl(`${word} ${d}`, `Zähle die Felder mit der ${word} ${d} (Würfel 1 | Würfel 2): ${pairsWith(D6, D6, op, d)}.`, [`P(${word} ${d}) = ${counts.get(d)}/36${ft(fr(counts.get(d)!, 36)) !== `${counts.get(d)}/36` ? ` = ${ft(fr(counts.get(d)!, 36))}` : ""}`])),
      wl("Ergebnis", `Nicht alle ${word === "Differenz" ? "Differenzen" : "Summen"} sind gleich wahrscheinlich – sie kommen unterschiedlich oft in der Tabelle vor.`)])],
  };
});

/** gerundete Verteilung von N Bananen auf die Differenzen */
function fairSplit(counts: Map<number, number>, total: number, N: number): number[] | null {
  const keys = [...counts.keys()].sort((a, b) => a - b);
  const exact = keys.map((k) => (N * counts.get(k)!) / total);
  if (exact.some((x) => Math.abs(x - Math.floor(x) - 0.5) < 1e-9)) return null;
  const r = exact.map((x) => Math.round(x));
  return r.reduce((a, b) => a + b, 0) === N ? r : null;
}
const DICEPAIRS: { a: Die; b: Die; text: string }[] = [
  { a: D6, b: D6, text: "zwei Spielwürfeln" },
  { a: D4, b: D4, text: "zwei Tetraeder-Würfeln (1 bis 4)" },
  { a: D4, b: D6, text: "einem Tetraeder-Würfel (1 bis 4) und einem Spielwürfel" },
];
const dev = (xs: number[], ex: number[]) => xs.reduce((a, x, i) => a + Math.abs(x - ex[i]), 0);

const bananenVerteilung = block("bananen-verteilung", (level, rng) => {
  const name = pick(rng, NAMES);
  const { dp, N, fair, keys, total, counts } = draw(() => {
    const dp = pick(rng, level === 3 ? DICEPAIRS.slice(0, 1) : DICEPAIRS);
    const counts = diffCounts(dp.a, dp.b);
    const total = dp.a.faces.length * dp.b.faces.length;
    const N = pick(rng, [12, 16, 18, 24, 30, 36]);
    return { dp, N, counts, total, keys: [...counts.keys()].sort((a, b) => a - b), fair: fairSplit(counts, total, N) };
  }, (x) => x.fair !== null && x.fair.every((v) => v >= 0));
  const f = fair!;
  const ex = keys.map((k) => (N * counts.get(k)!) / total);
  const intro = [P(`${BANANA_RULE} ${name} spielt mit ${dp.text} und verteilt ${N} Bananen auf die Inseln ${keys[0]} bis ${keys[keys.length - 1]}.`)];
  if (level === 1) {
    const uniform = draw(() => { const base = Math.floor(N / keys.length); const r = keys.map(() => base); let rest = N - base * keys.length; const order = shuffle(rng, keys.map((_, i) => i)); for (const i of order) { if (!rest) break; r[i]++; rest--; } return r; }, () => true);
    const reversed = [...f].reverse();
    const lopsided = draw(() => { const r = [...f]; const i = randInt(rng, 0, r.length - 1), j = randInt(rng, 0, r.length - 1); const m = Math.min(r[i], randInt(rng, 1, 3)); r[i] -= m; r[j] += m; return r; }, (r) => dev(r, ex) > dev(f, ex) + 1 && r.join() !== reversed.join() && r.join() !== uniform.join());
    const cands = [f, uniform, reversed, lopsided].filter((r, i, arr) => arr.findIndex((x) => x.join() === r.join()) === i).slice(0, 3);
    const order = shuffle(rng, cands.map((_, i) => i));
    const letters = ["A", "B", "C"];
    const best = order.indexOf(0);
    return {
      context: dp.text, intro,
      steps: [step("Welche Verteilung passt am besten zu den Wahrscheinlichkeiten?", [
        { t: "table", rowHeads: true, head: [["Insel"], ...keys.map((k) => [String(k)] as Inline[])], rows: order.map((ci, li) => [[letters[li]], ...cands[ci].map((v) => [String(v)] as Inline[])]) },
        { t: "choice", options: letters.slice(0, cands.length), answer: [best] },
      ], `Zähle für Insel ${keys[0]}, bei wie vielen Würfelpaaren die Differenz ${keys[0]} vorkommt. Wo muss dann viel liegen?`,
      `Erwartet: ${keys.map((k, i) => `Insel ${k}: ${N} · ${counts.get(k)}/${total} ≈ ${fmt(Math.round(ex[i] * 10) / 10)}`).join("; ")}. Am nächsten dran ist ${letters[best]}.`, [
        wl("Wahrscheinlichkeiten", `Bestimme für jede Insel, bei wie vielen der ${total} Würfelpaare die Differenz dort herauskommt. Dieser Bruch ist die Wahrscheinlichkeit.`, keys.map((k) => `Insel ${k}: ${fq(counts.get(k)!, total)}`)),
        wl("Erwartete Bananen", `Auf jeder Insel sollen so viele Bananen liegen, wie man bei ${N} Bananen anteilig erwartet: ${N} mal die Wahrscheinlichkeit.`, keys.map((k, i) => `Insel ${k}: ${N} · ${ft(fr(counts.get(k)!, total))} ${Number.isInteger(ex[i]) ? "=" : "≈"} ${fmt(Math.round(ex[i] * 10) / 10)}`), [{ t: "table", rowHeads: true, head: [["Insel"], ...keys.map((k) => [String(k)] as Inline[])], rows: [[["erwartet"], ...ex.map((x) => [fmt(Math.round(x * 10) / 10)] as Inline[])]] }]),
        wl("Vergleichen", "Wähle die Verteilung, die diesen erwarteten Zahlen am nächsten kommt: viele Bananen auf häufigen Inseln, wenige auf seltenen."),
        wl("Ergebnis", `Am besten passt Verteilung ${letters[best]}.`)])],
    };
  }
  if (level === 2) {
    return {
      context: dp.text, intro,
      steps: [step("Verteile die Bananen passend zu den Wahrscheinlichkeiten. Runde auf ganze Bananen.", [
        { t: "table", rowHeads: true, head: [["Insel"], ...keys.map((k) => [String(k)] as Inline[])], rows: [[["Bananen"], ...keys.map((_, i) => [num(f[i], { mistakes: Number.isInteger(ex[i]) ? [] : [mistake(Math.floor(ex[i]) === f[i] ? f[i] + 1 : f[i] - 1, `Hier ergibt sich ${fmt(Math.round(ex[i] * 100) / 100)} – runde richtig.`)] })] as Inline[])]] },
      ], `Bestimme für jede Insel den Anteil der passenden Würfelpaare. Wie viele der ${N} Bananen entfallen dann auf die Insel?`,
      keys.map((k, i) => `Insel ${k}: ${N} · ${counts.get(k)}/${total} ${Number.isInteger(ex[i]) ? "=" : "≈"} ${fmt(Math.round(ex[i] * 100) / 100)} → ${f[i]}`).join("; "), [
        wl("Wahrscheinlichkeiten", `Zähle für jede Insel, bei wie vielen der ${total} Würfelpaare die Differenz dort herauskommt.`, keys.map((k) => `Insel ${k}: ${fq(counts.get(k)!, total)}`)),
        wl("Bananen berechnen", `Von den ${N} Bananen soll auf jede Insel so viel kommen, wie ihrer Wahrscheinlichkeit entspricht: ${N} mal die Wahrscheinlichkeit.`, keys.map((k, i) => `Insel ${k}: ${N} · ${counts.get(k)}/${total} ${Number.isInteger(ex[i]) ? "=" : "≈"} ${fmt(Math.round(ex[i] * 100) / 100)}`)),
        wl("Runden", "Man kann nur ganze Bananen legen. Runde jeden Wert auf die nächste ganze Zahl.", keys.map((k, i) => `Insel ${k}: ${f[i]}`)),
        wl("Kontrolle", `Zusammen müssen es wieder ${N} Bananen sein.`, [`${f.join(" + ")} = ${N}`])])],
    };
  }
  // Stufe 3: einen Spielverlauf mit vorgegebenen Würfen durchspielen und zwei Verteilungen vergleichen
  const { thrown, A, B, gotA, gotB } = draw(() => {
    const probs = keys.map((k) => counts.get(k)! / total);
    const T = 20;
    const thrown = keys.map(() => 0);
    for (let i = 0; i < T; i++) { let u = rng(); let j = 0; while (j < probs.length - 1 && u >= probs[j]) { u -= probs[j]; j++; } thrown[j]++; }
    const base = Math.floor(N / keys.length);
    const even = keys.map((_, i) => base + (i < N - base * keys.length ? 1 : 0));
    const swap = rng() < 0.5;
    const A = swap ? even : f, B = swap ? f : even;
    const got = (d: number[]) => d.reduce((a, x, i) => a + Math.min(x, thrown[i]), 0);
    return { thrown, A, B, gotA: got(A), gotB: got(B) };
  }, (x) => x.gotA !== x.gotB);
  const better = gotA > gotB ? 0 : 1;
  return {
    context: dp.text,
    intro: [P(`${BANANA_RULE} Liegt auf der Insel keine Banane mehr, geht man leer aus. Auf den Inseln 0 bis 5 liegen ${N} Bananen. Zwei Verteilungen werden verglichen. In 20 Würfen kamen die Differenzen so oft:`),
      { t: "table", rowHeads: true, head: [["Insel"], ...keys.map((k) => [String(k)] as Inline[])], rows: [[["Würfe"], ...thrown.map((v) => [String(v)] as Inline[])], [["Verteilung A"], ...A.map((v) => [String(v)] as Inline[])], [["Verteilung B"], ...B.map((v) => [String(v)] as Inline[])]] }],
    steps: [{ ...step("Wie viele Bananen hätte man mit diesen Würfen jeweils eingesammelt? Welche Verteilung war besser?", [
      P("Verteilung A: ", num(gotA, { mistakes: [mistake(20, "Liegt auf einer Insel keine Banane mehr, geht man leer aus.")] }), " Bananen"),
      P("Verteilung B: ", num(gotB, { mistakes: [mistake(20, "Liegt auf einer Insel keine Banane mehr, geht man leer aus.")] }), " Bananen"),
      P("In diesem Spiel war ", sel(["Verteilung A", "Verteilung B"], better), " besser."),
    ], `Schau dir Insel ${keys[0]} an: Wie oft wurde sie getroffen (${thrown[0]}-mal), und wie viele Bananen liegen dort? Was begrenzt, wie viele du einsammelst?`,
    `A: ${A.map((a, i) => Math.min(a, thrown[i])).join(" + ")} = ${gotA}; B: ${B.map((b, i) => Math.min(b, thrown[i])).join(" + ")} = ${gotB}.`, [
      wl("Regel", "Jedes Mal, wenn eine Differenz gewürfelt wird, darf man von dieser Insel eine Banane nehmen – aber nur, solange dort noch eine liegt. Auf einer Insel bekommt man also höchstens so viele Bananen, wie dort liegen, und höchstens so viele, wie die Differenz gewürfelt wurde.", ["Bananen = kleinere der beiden Zahlen (liegen | gewürfelt)"]),
      wl("Verteilung A", "Vergleiche auf jeder Insel die Bananen mit den Würfen und nimm die kleinere Zahl.", keys.map((k, i) => `Insel ${k}: ${A[i]} Bananen, ${thrown[i]}-mal gewürfelt → ${Math.min(A[i], thrown[i])}`).concat(`Summe: ${A.map((a, i) => Math.min(a, thrown[i])).join(" + ")} = ${gotA}`)),
      wl("Verteilung B", "Genauso mit Verteilung B.", keys.map((k, i) => `Insel ${k}: ${B[i]} Bananen, ${thrown[i]}-mal gewürfelt → ${Math.min(B[i], thrown[i])}`).concat(`Summe: ${B.map((b, i) => Math.min(b, thrown[i])).join(" + ")} = ${gotB}`)),
      wl("Vergleichen", `Verteilung ${better === 0 ? "A" : "B"} brachte mehr Bananen (${Math.max(gotA, gotB)} gegen ${Math.min(gotA, gotB)}), war in diesem Spiel also besser.`)]), hintRetry: `Auf Insel 0 liegen in A ${A[0]} Bananen, gewürfelt wurden ${thrown[0]}. Nimm die kleinere der beiden Zahlen und mache das auch mit Verteilung B.` }],
  };
});

const bananenVarianten = block("bananen-varianten", (level, rng) => {
  const name = pick(rng, NAMES);
  if (level <= 2) {
    const [a, b] = level === 1 ? [D4, D4] : rng() < 0.5 ? [D4, D6] : [D6, D4];
    const counts = diffCounts(a, b);
    const total = a.faces.length * b.faces.length;
    const keys = [...counts.keys()].sort((x, y) => x - y);
    const d = pick(rng, keys);
    const table = resultTable(rng, a, b, "diff", level === 1 ? randInt(rng, 4, 6) : randInt(rng, 6, 9));
    return {
      context: level === 1 ? "tetraeder" : "tetraeder-würfel",
      intro: [P(`${BANANA_RULE} ${name} spielt eine Variante mit ${level === 1 ? "zwei Tetraeder-Würfeln (1 bis 4)" : "einem Tetraeder-Würfel (1 bis 4) und einem Spielwürfel"}.`)],
      steps: [{ ...step("Ergänze die Tabelle der Differenzen.", [table], "Ziehe in jedem Feld die kleinere Augenzahl von der größeren ab. Bei gleichen Augen ist das Ergebnis 0.", "Die Tabelle enthält alle Paare aus beiden Würfeln.", [
        wl("Paare bilden", `Die Zeilen gehören zu ${a === D4 && level === 1 ? "dem ersten Tetraeder-Würfel" : "dem ersten Würfel"}, die Spalten zum zweiten. Jedes Feld steht für ein Paar aus einer Augenzahl der Zeile und einer der Spalte.`),
        wl("Differenz bilden", "In jedes Feld schreibst du die Differenz der beiden Augenzahlen: immer die größere minus die kleinere.", [`Zeile ${a.faces[a.faces.length - 1]}, Spalte ${b.faces[0]}: ${Math.abs(a.faces[a.faces.length - 1] - b.faces[0])}`, `gleiche Zahlen: Differenz 0`], [resultTableAt(a, b, "diff", new Set())])]), hintRetry: `Zeile 2, Spalte 3: Rechne 3 − 2. So bildest du jedes Feld.` },
        step(`Wie wahrscheinlich ist die Differenz ${d}?`, [
        resultTableAt(a, b, "diff", new Set()),
        mline([`P(${tx(`Differenz ${d}`)}) = `, { fg: fr(counts.get(d)!, total), ...wfs(wf([counts.get(d)!, 36], `Mit diesen Würfeln gibt es nur ${total} Felder in der Tabelle.`), wf([1, keys.length], "Die Differenzen sind nicht gleich wahrscheinlich.")) }]),
      ], `Wie viele Felder hat die Tabelle? Wie oft steht dort die ${d}?`,
      `${total} gleich wahrscheinliche Paare; Differenz ${d} kommt ${counts.get(d)}-mal vor: ${counts.get(d)}/${total}${ft(fr(counts.get(d)!, total)) !== `${counts.get(d)}/${total}` ? ` = ${ft(fr(counts.get(d)!, total))}` : ""}.`, [
        wl("Alle Möglichkeiten", `Die Tabelle hat ${a.faces.length} · ${b.faces.length} = ${total} Felder. Jedes ist gleich wahrscheinlich, deshalb ist der Nenner ${total}.`, [`${a.faces.length} · ${b.faces.length} = ${total}`], [resultTableAt(a, b, "diff", new Set())]),
        wl(`Differenz ${d} zählen`, `Zähle die Felder mit der Differenz ${d} (Würfel 1 | Würfel 2): ${pairsWith(a, b, "diff", d)}.`, [`Anzahl: ${counts.get(d)}`]),
        wl("Wahrscheinlichkeit", "Wahrscheinlichkeit = Anzahl der passenden Felder geteilt durch alle Felder.", [`P(Differenz ${d}) = ${fq(counts.get(d)!, total)}`])])],
    };
  }
  const { a, b, counts } = draw(() => {
    const a = pick(rng, SPECIAL), b = pick(rng, SPECIAL);
    return { a, b, counts: diffCounts(a, b) };
  }, (x) => range(0, 5).some((d) => !x.counts.has(d)) && range(0, 5).some((d) => x.counts.has(d)));
  const impossible = range(0, 5).filter((d) => !counts.has(d));
  const possible = range(0, 5).filter((d) => counts.has(d));
  const total = a.faces.length * b.faces.length;
  const d = pick(rng, possible);
  const same = a === b;
  return {
    context: `${a.name}/${b.name}`,
    intro: [P(`${BANANA_RULE} Es gibt die Inseln 0 bis 5. ${name} würfelt ${same ? `mit zwei ${a.pl}` : `mit einem ${a.name} und einem ${b.name}`}.`)],
    steps: [{ ...step("Auf welchen Inseln kann man nie eine Banane bekommen? Gib auch eine Wahrscheinlichkeit an.", [
      multiChoice(rng, impossible.map((x) => `Insel ${x}`), possible.map((x) => `Insel ${x}`)),
      mline([`P(${tx(`Differenz ${d}`)}) = `, { fg: fr(counts.get(d)!, total) }]),
    ], `Die Würfel zeigen ${[...new Set(a.faces)].join(", ")} und ${[...new Set(b.faces)].join(", ")}. Welche Differenzen sind damit möglich?`,
    `Mögliche Differenzen: ${possible.join(", ")}; nie: ${impossible.join(", ")}. Differenz ${d}: ${counts.get(d)} von ${total} Paaren = ${ft(fr(counts.get(d)!, total))}.`, [
      wl("Mögliche Augenzahlen", `Prüfe, welche Augenzahlen die Würfel zeigen können: ${same ? `Beide Würfel zeigen ${[...new Set(a.faces)].join(", ")}` : `Würfel 1 zeigt ${[...new Set(a.faces)].join(", ")}, Würfel 2 zeigt ${[...new Set(b.faces)].join(", ")}`}. Manche Augenzahlen stehen mehrfach auf dem Würfel – dann sind die Paare mit dieser Zahl häufiger.`),
      wl("Mögliche Differenzen", "Bilde alle möglichen Differenzen (größere minus kleinere Augenzahl) aus je einer Zahl des einen und des anderen Würfels. Nur diese Differenzen können überhaupt vorkommen.", [`mögliche Differenzen: ${possible.join(", ")}`]),
      wl("Unmögliche Inseln", "Auf den Inseln, deren Nummer nicht als Differenz vorkommen kann, bekommt man nie eine Banane.", [`nie: ${impossible.map((x) => `Insel ${x}`).join(", ")}`]),
      wl(`Differenz ${d}`, `Zähle die Paare mit der Differenz ${d} (Würfel 1 | Würfel 2): ${pairsWith(a, b, "diff", d)}. Es gibt ${a.faces.length} · ${b.faces.length} = ${total} Paare insgesamt.`, [`P(Differenz ${d}) = ${fq(counts.get(d)!, total)}`])]), hintRetry: `Mit ${a.faces[0]} und ${b.faces[b.faces.length - 1]} ergibt sich die Differenz ${Math.abs(a.faces[0] - b.faces[b.faces.length - 1])}. Prüfe so alle Paare.` }],
  };
});

// ===========================================================================
// Export
// ===========================================================================

export const k8ZufallBlocks: BlockDef[] = [
  zaehlen, baumErgaenzen, pfadeZaehlen, ohneWdh, codes,
  aesteBeschriften, pfadMult, pfadAdd, zuruecklegen, haeufigkeitsbaum, prognose, fehler,
  verkuerzt, teilbaum, gegenereignis, reihenfolge,
  bananenDiff, bananenVerteilung, bananenVarianten,
];

